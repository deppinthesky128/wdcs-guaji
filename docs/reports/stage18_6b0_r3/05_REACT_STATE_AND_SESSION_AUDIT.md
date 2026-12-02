# 05｜React 会话生命周期与状态一致性审计（React State & Session Audit）

- **审查对象**：`src/App.tsx`（`9d80f4c348fd033203bf83745692d65c24b2973904730df5952fbc443b3068b4`）、`src/main.tsx`

---

## 一、核心状态引用关系与更新顺序时序审查

### 1. 会话状态与身份守卫变量
- `saveLoadStatus` / `saveLoadStatusRef`（`433-435`）：`useMemo(() => inspectAndLoadSaveFromStorage(Date.now()), [])` 初始化。异常状态下（`CORRUPTED`、`DECRYPT_FAILED`、`UNSUPPORTED_VERSION`、`MIGRATION_FAILED`、`RECOVERY_REQUIRED`）即使 `?autostart=1` 仍强制处于 `shellState = 'title'`（`449-451`）。
- `expectedSaveId` / `expectedSaveIdRef`（`437-447`）：仅在 `'VALID'`（读档/导入/恢复/重开成功）或 `'MISSING' + autostart` 时设为真实 `saveId`。
- `lastConfirmedSaveRef`（`477-484`）：记录 `{ saveId, lastSavedAt }`，严格仅当 `guardedSaveGameToStorage` 或 `performProtectedResetTransaction` 返回成功时更新。
- `latestStateRef`（`557-558`）：每次渲染同步 `gameState`，且所有 `applyStateAction` / `mutateGame` / 10Hz 定时 / 重开 / 导入均在同一同步微任务内更新 `latestStateRef.current` 与 `setGameState`。

### 2. 六类关键流程时序校验（对应 R1-ISSUE-02 与第七节）

```
(1) 正常定期/手动保存：
    persistIfFormal(st)
      -> guardedSaveGameToStorage(st)
      -> [ok=true]: 更新 lastConfirmedSaveRef -> 更新 latestStateRef.lastSavedAt -> 纯 setGameState 同步 updatedLastSavedAt
      -> [ok=false]: 不更新 lastConfirmedSaveRef / 不更新 state.lastSavedAt / 限频警告 Toast & ProgressionViews 错误文案

(2) 启动进入游戏离线结算（App.tsx:599-620）：
    shellState === 'playing' 且 pendingOfflineSecRef >= 10
      -> 清 pendingOfflineSecRef = 0
      -> clone latestStateRef -> calculateAndApplyOfflineProgress(next, elapsed)
      -> persistIfFormal(next, { syncReactState: false })
      -> committed = saveRes.ok ? { ...next, lastSavedAt: saveRes.updatedLastSavedAt } : next
      -> latestStateRef.current = committed; setGameState(committed)

(3) 加密 JSON 导入（App.tsx:1166-1197）：
    importEncryptedSave(raw) -> guardedSaveGameToStorage(res.state, { allowSaveIdChange: true })
      -> [ok=false]: 不切换状态、不改 expectedSaveId、返回错误提示
      -> [ok=true]: 更新 saveLoadStatus='VALID', expectedSaveId=res.state.saveId, lastConfirmedSaveRef,
                    committedState={ ...res.state, lastSavedAt: saveRes.updatedLastSavedAt } -> 同步 Ref & State

(4) 自动保存（10s）与重置事务并发：
    10Hz tick (627行): if (resetInFlightRef.current) return;
    persistIfFormal (496行): if (resetInFlightRef.current) return blockedByGuard;
    guardedSaveGameToStorage (1483行): if (activeResetTxId !== null) return blockedByGuard;
    -> 三重锁保证重置期间任何自动/生命周期写盘零机会插入

(5) 标题页返回与二次继续修行：
    PauseModal.onReturnTitle (3928行) -> persistIfFormal(latestStateRef.current) -> setShellState('title')
    handleContinue (791-806行) -> 读取 Math.max(latestStateRef.lastSavedAt, lastConfirmedSaveRef.lastSavedAt)
    -> 确保使用真实最后已确认时间戳，不会因渲染同步偏差重复发放离线收益

(6) 沙盒进出边界：
    handleEnterSandbox (1808-1823) -> saveSandboxBackup 验成功 -> sandboxOriginSaveIdRef = originState.saveId -> isSandboxRef = true
    -> 沙盒内一切写盘被 guardedSaveGameToStorage 拦截 -> handleExitSandbox 传入 targetSaveId 精确还原
```

---

## 二、七大 Session / 并发检查问题逐条核定

| 检查项 | 审计结论 | 证据 |
| --- | --- | --- |
| 1. 组件卸载时是否有旧会话继续写盘？ | 不会 | `App.tsx` 为根节点 SPA；`useEffect` 清理定时器及 `beforeunload`/`pagehide`/`visibilitychange` 监听（687–694 行）；不存在延迟异步 timer 跨越卸载写入 `localStorage`。 |
| 2. 异步回调是否可能跨越会话边界？ | 不会 | `localStorage` 写盘及状态动作均为同步执行；所有写入强校 `expectedSaveIdRef === state.saveId`。 |
| 3. 旧 `saveId` 是否可能覆盖新 `saveId`？ | 不可能 | `!allowSaveIdChange` 下强制校验 `expectedSaveId`；切换角色（新建/重置/导入/恢复）原子更新 `expectedSaveIdRef`。 |
| 4. Ref 与 State 是否可能在不同渲染周期不一致？ | 无时间戳回滚冲突 | 写盘后以相同 `updatedLastSavedAt` 同步进 State，且 10Hz tick / `applyStateAction` 均有 `lastConfirmedSaveRef` 下限校准（仅 P3 观察项 `R3-OBS-01`：`handleEnterSandbox` 第 1820 行沙盒 clones 在下帧同步，无风险）。 |
| 5. `StrictMode` 下是否存在重复执行问题？ | 架构兼容 | `src/main.tsx` 当前未包裹 `StrictMode`；即使未来启用，经 `rg` 验证全 `App.tsx` 唯一留存的 `setGameState(prev => ...)`（522 行）已无任何 I/O 或 Ref 副作用。 |
| 6. 页面隐藏、切标签、返回标题是否可能重复扣算或误覆盖？ | 不会 | 隐藏仅落盘不扣离线，返回时仅在隐藏 `>= 10s` 时按实计时长算一次并同步 `updatedLastSavedAt`。 |
| 7. 写盘失败后 UI 是否准确反映失败状态？ | 准确 | `ProgressionViews.tsx:844-857` 与 `TitleScreen.tsx:480-507` 均读取 `{ ok, message }` 并展示真实失败原因；`persistIfFormal` 在非守卫阻断写入失败时触发 30 秒节流提示 Toast。 |
