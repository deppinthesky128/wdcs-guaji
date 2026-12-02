# Stage 18.6-B0-R2｜R2-02 lastSavedAt 内存状态一致性与纯更新器整改报告

- **实际基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`
- **对应 R1 问题**：`R1-ISSUE-02`（P1 必须修复）、`R1-ISSUE-03`（P2 同步彻底处理）
- **修改文件与关键函数**：`src/App.tsx`（SHA-256 `9d80f4c348fd033203bf83745692d65c24b2973904730df5952fbc443b3068b4`）中的 `persistIfFormal`、`applyStateAction`、`mutateGame`、`executeProtectedReset`、`handleContinue`、`handleImportJson`、`handleImportDaoPreset`、离线结算 Effect、10Hz 主模拟循环 Effect、`visibilitychange` 后台切回逻辑、`handleBreakthrough`~`handleToggleModPack`、`handleSandboxAction`。

## 1. 修改前问题

1. **时间戳回滚风险（`R1-ISSUE-02`）**：`persistIfFormal` 与 `handleImportJson` 写盘成功后仅修改了 `latestStateRef.current.lastSavedAt`，提交给 `setGameState(...)` 的 state 对象仍保有旧时间戳；下一帧渲染执行 `latestStateRef.current = gameState` 时会将 Ref 刷回过期 `lastSavedAt`。若随后离场存盘受阻，再度「继续修行」可能触发重复离线结算。
2. **React State Updater 副作用（`R1-ISSUE-03`）**：`App.tsx` 内 24 处 `setGameState((prev) => ...)` 更新器内部直接调用 `persistIfFormal`（执行 `localStorage.setItem`、`setSaveLoadStatus`、`showToast`）、修改 `latestStateRef.current` 或触发声音与弹窗 State。

## 2. 修改后行为与核心不变量

- **单源一致同步规则**：
  - 新增 `lastConfirmedSaveRef = useRef<{ saveId: string; lastSavedAt: number } | null>`，仅在 `guardedSaveGameToStorage` 返回 `{ ok: true, updatedLastSavedAt }` 后更新；若写入失败则保持旧 `lastSavedAt` 不动。
  - 在 `applyStateAction`、离线结算 Effect、`visibilitychange` 返回、`handleImportJson`、`handleImportDaoPreset` 及 `executeProtectedReset` 中，先执行持久化获取 `res.updatedLastSavedAt`，生成带新时间戳的 `committed` 对象后**同步写入** `latestStateRef.current` 与 `setGameState(committed)`，消除渲染回滚。
  - 在 `persistIfFormal`（周期保存 / 手动保存 / 隐藏保存，`syncReactState !== false`）写盘成功后同步提交纯三元状态同步更新 `setGameState(prev => prev.saveId === st.saveId && prev.lastSavedAt < res.updatedLastSavedAt ? { ...prev, lastSavedAt: res.updatedLastSavedAt } : prev)`；同时 10Hz 定时与 `applyStateAction` 均以 `lastConfirmedSaveRef` 下限兜底，防止短时竞态把时间戳拉回旧值。
  - `handleContinue()` 基于 `Math.max(latestStateRef.current.lastSavedAt, lastConfirmedSaveRef.current.lastSavedAt)` 核对经过时长。
- **全面清除 React Updater 副作用**：
  - 将 `mutateGame`、10Hz 模拟循环、离线结算 Effect、`visibilitychange` 返回及全部 20 余处业务 Handler 全部改为基于 `latestStateRef.current` 的同步单次拷贝与纯提交（`applyStateAction` / `cloneStateForSandbox`），经 `rg -n "setGameState\(\(prev\)" src/App.tsx` 验证全文件仅剩第 522 行纯无副作用时间戳同步。

## 3. 验证结果与未验证事项

- **自动化验证**：
  - `rg -n "setGameState\(\(prev\)" src/App.tsx`：全文件唯一剩余为纯无副作用三元比较表达式（第 522 行）。
  - `stage18_6b0_save_safety.test.ts` 用例 `9.2`（读档零写保 24h 时间戳 + 结算持久化后零二次结算）与 `R2-02 & R2-05`（导入 72h 前密文产生更新时间戳并拒绝重复离线结算）均通过。
  - `npm run lint` & `npm run build` 退出码 `0`。
- **未验证事项（诚实边界说明）**：React `<StrictMode>` 双挂载在真实浏览器 DOM 上的定时器联动未在无头浏览器里实跑（已通过全面移除 updater 副作用确保架构免疫重复执行）。
