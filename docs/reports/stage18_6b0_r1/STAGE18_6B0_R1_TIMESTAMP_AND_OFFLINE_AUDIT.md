# Stage 18.6-B0-R1｜lastSavedAt 与离线收益时间链专项审计（Timestamp & Offline Audit）

- **审查基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（本地未提交工作区：`saveSystem.ts` SHA-256 `4a4e857b...`，`App.tsx` SHA-256 `1ee9895e...`）
- **核心审查文件**：`src/game/systems/saveSystem.ts`、`src/App.tsx`、`src/game/systems/offlineSystem.ts`、`src/game/systems/characterAppearanceSystem.ts`

---

## 1. 完整时间链源码调用路径

```
[启动挂载] App() -> useMemo(inspectAndLoadSaveFromStorage(Date.now()))        [App.tsx:410]
  ├─ inspectSaveBackup() -> storage.getItem(SAVE_BACKUP_STORAGE_KEY)          [saveSystem.ts:696]
  ├─ storage.getItem(SAVE_STORAGE_KEY)                                        [saveSystem.ts:774]
  ├─ inspectRawSavePayload(raw) -> decryptSavePayload -> parsePlainSaveJsonDetailed [674-687]
  │    └─ preservedLastSavedAt = data.lastSavedAt (保持原时间戳不变)            [saveSystem.ts:444-471]
  └─ elapsedSec = Math.max(0, (now - parsed.lastSavedAt) / 1000)              [saveSystem.ts:828-831]
       └─ pendingOfflineSecRef.current = elapsedSec                            [App.tsx:473-475]

[标题页停留] shellState === 'title'                                           [App.tsx:450]
  └─ 10s 定时器/退出保存 Effect 均因 shellState !== 'playing' 直接返回          [App.tsx:563, 588]

[点击继续修行] handleContinue()                                               [App.tsx:696-707]
  └─ 若 saveLoadStatusRef === 'VALID' 且 lastSavedAt > 0：
       pendingOfflineSecRef = Math.max(pendingOfflineSecRef, (now - lastSavedAt)/1000)
  └─ setShellState('playing')

[进入 playing 后] useEffect([shellState, persistIfFormal])                    [App.tsx:544-559]
  ├─ 若 pendingOfflineSecRef >= 10：
  │    ├─ pendingOfflineSecRef = 0                                             [App.tsx:547]
  │    └─ setGameState(prev => { calculateAndApplyOfflineProgress(next, elapsed); persistIfFormal(next); }) [548-557]
  └─ persistIfFormal -> guardedSaveGameToStorage -> trySaveGameToStorage -> toSave.lastSavedAt = now [saveSystem.ts:939]

[运行中写盘] 10s 定时 / beforeunload / pagehide / visibilitychange(hidden) / onManualSave / PauseModal.onReturnTitle
  └─ 全部调用 persistIfFormal(...) -> guardedSaveGameToStorage -> 更新磁盘 lastSavedAt = Date.now()
```

---

## 2. 逐条必答问题核验（A–I）

| 编号 | 问题 | 实测结论 | 源码证据与说明 |
| --- | --- | --- | --- |
| A | 标题页读取存档时，是否真的没有任何 `localStorage` 写入？ | **已确认（是）** | `App.tsx:410` 调用 `inspectAndLoadSaveFromStorage(Date.now())`，`saveSystem.ts:690-843` 全路径仅有 `storage.getItem`，无任何 `setItem`/`removeItem`；`TitleScreen` 渲染期间所有持久化 Effect（`588-633`）均受 `if (shellState !== 'playing') return;` 拦截。 |
| B | `inspectAndLoadSaveFromStorage` 是否存在间接调用写入函数的路径？ | **已确认（否）** | 仅调用 `inspectSaveBackup()`、`getStorageOrNull()`、`inspectRawSavePayload()`、`parsePlainSaveJsonDetailed()` 及只读 `sync*` 同步函数，全链路无存储写副作用。 |
| C | `lastSavedAt` 是否可能在离线收益计算之前被覆盖？ | **未发现覆写（异常路径外安全）** | 读取阶段保留原始 `data.lastSavedAt`（`saveSystem.ts:444-471`）；点击「继续修行」到 Effect 结算之间无保存调用；唯一例外为导入旧密文或离线结算后的内存 Ref 同步滞后（见 `R1-ISSUE-02`）。 |
| D | 玩家停留标题页较长时间，离线时间是否仍然正确？ | **已确认（是）** | `handleContinue()`（`App.tsx:701-704`）会用 `(Date.now() - latestStateRef.current.lastSavedAt) / 1000` 与挂载时 `pendingOfflineSecRef` 取最大值，完整计入标题页等待时长。 |
| E | 进入游戏后，离线收益是否只结算一次？ | **常规下一次，异常保存失败后存在重复风险（P1）** | 见下方 **R1-ISSUE-02**：在 `PauseModal -> 返回标题` 时若离场写盘失败且先前内存 `gameState.lastSavedAt` 未更新，再次「继续修行」可能基于内存旧 `lastSavedAt` 重复计算。 |
| F | 离线收益结算完成后，保存时间是否按正确顺序更新？ | **磁盘顺序正确，内存 State 未同步** | `App.tsx:550` 先算收益再调用 `persistIfFormal(next)`，并在 `trySaveGameToStorage`（`saveSystem.ts:939`）赋 `toSave.lastSavedAt = now`。但 `next` 本身 `lastSavedAt` 未更新，返回 React state 后被 `App.tsx:531` 覆盖回旧值（`R1-ISSUE-02`）。 |
| G | 页面刷新或关闭时，是否存在绕过上述顺序的保存路径？ | **无绕过路径** | `beforeunload`、`pagehide`、`visibilitychange(hidden)` 与 10s 定时均统一调用 `persistIfFormal(latestStateRef.current)`，且仅在 `shellState === 'playing'` 注册；异常状态在标题页不会触发写盘。 |
| H | 如果离线结算失败，是否可能出现时间戳已更新但收益没有完整结算的状态？ | **不会** | `App.tsx:550-555` 为同步顺序：`persistIfFormal(next)` 在 `calculateAndApplyOfflineProgress(next, elapsed)` 返回后才执行；若前者抛错，不会进入持久化写盘。 |
| I | 如果保存失败，内存中的时间戳与持久化时间戳是否可能产生不一致，并影响下次离线收益？ | **存在内存-磁盘不一致（P1）** | 若第 555 行成功写入磁盘 `now` 而第 556 行返回的 `next` 未同步 `lastSavedAt = res.updatedLastSavedAt`，一旦后续 `PauseModal.onReturnTitle` 保存失败，内存留存旧 `T0` 而磁盘已为 `now`；另 `handleImportJson`（`App.tsx:1087-1089`）也有相同内存陈旧问题。 |

---

## 3. 发现的问题与风险分级

### R1-ISSUE-02（P1 — 高优先建议修复）
- **问题描述**：`persistIfFormal`、`handleStartNew`、`handleImportJson` 与 `onResetSave` 在持久化成功后仅修正了 `latestStateRef.current`，却将未同步 `lastSavedAt` 的对象提交给 `setGameState(...)`；下一次 React 渲染触发 `App.tsx:531`（`latestStateRef.current = gameState;`）时，`latestStateRef.current.lastSavedAt` 被覆写回过期时间戳。
- **源码证据**：`src/App.tsx:494-496`、`530-531`、`548-557`、`690-691`、`1087-1089`、`3773-3778`；另 `characterAppearanceSystem.ts:298, 388` 会在切 Mod 时重置内存中 `state.lastSavedAt = Date.now()`（显式操作）。
- **复现条件**：
  1. 玩家在「设置」导入一份 N 天前导出的加密存档（`res.state.lastSavedAt` 为历史旧时间戳），第 1073 行写盘已更新磁盘为 `now`，但 `gameState.lastSavedAt` 仍为 N 天前；
  2. 或玩家完成启动离线结算（第 555 行磁盘已更新 `now`，`gameState.lastSavedAt` 仍为 `T0`）；
  3. 之后进入 `PauseModal -> 返回标题` 且当次离场写盘因存储满/受阻失败；此时在标题页再次点击「继续修行」，`handleContinue()`（第 701 行）读取被第 531 行刷回旧值的 `latestStateRef.current.lastSavedAt`，重复发放离线收益。
- **是否影响数据安全**：不影响存档损坏覆盖，但可能导致离线收益状态一致性偏差（重复发放或 Mod 切换后归零）。
- **是否需要修复**：**需要修复（P1）**。在向 `setGameState` 提交新状态前应同步赋新 `lastSavedAt`（不可变拷贝更新 `lastSavedAt: res.updatedLastSavedAt`）。

### R1-ISSUE-03（P2 — 中优先工程规范风险）
- **问题描述**：`App.tsx:548-557` 离线结算 Effect 与多处 `mutateGame`（如 `1054-1057`、`1643-1695`）在 `setGameState(prev => ...)` 纯更新器函数体内直接调用 `persistIfFormal`（触发 `localStorage.setItem`、`setSaveLoadStatus`、`showToast`）与 `setOfflineReport`。
- **源码证据**：`src/main.tsx:5` 当前未启用 `<StrictMode>`，故单次挂载未双倍运行；但属于 React 更新器副作用反模式，一旦未来启用 `StrictMode` 或并发重放将导致双次落盘与竞态风险。
- **是否影响数据安全**：当前生产环境未实发双写，但对后续架构演化具中风险。
- **是否需要修复**：**建议修复（P2）**。
