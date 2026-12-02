# Stage 18.6-B0｜读档时间戳误写与离线收益蒸发修复报告（Save Timestamp Fix）

## 1. 修复前风险链路与根因

在 Stage 18.6 审计中发现原有单存档加载路径存在读取副作用 risk：
- `src/game/systems/saveSystem.ts` 的 `parsePlainSaveJson` / `loadGameFromStorage` 链条如在读取/合并过程中发生规范化或下游意外写入，或在 Title 阶段被生命周期触发写回，会直接用 `Date.now()` 覆盖存档中的 `lastSavedAt`。
- 一旦启动读取阶段覆写了 `lastSavedAt`，用户停留在标题页或刷新页面后再点击「继续修行」，离线时长 `(now - lastSavedAt) / 1000` 会坍缩至 0，导致离线挂机收益彻底蒸发；同时 `App.tsx` 的 `initialLoaded` 启动与 `handleContinue` 交互之间缺乏统一的时间戳只读不变量验证。

## 2. 修复方案与核心不变量

### 2.1 读取与检测绝对只读（`src/game/systems/saveSystem.ts`）

- 在 `parsePlainSaveJsonDetailed` 中显式保留原始持久化时间戳 `preservedLastSavedAt`：仅当原始 `lastSavedAt` 缺失或非有限正数时才使用 `fallback.lastSavedAt`。
- 新增 `inspectAndLoadSaveFromStorage(now = Date.now()): SaveLoadInspectionResult` 与 `inspectSaveBackup(): SaveBackupInspection`：全路径仅调用 `storage.getItem`，**严禁**调用 `storage.setItem`、`removeItem` 或 `clear`。
- `loadGameFromStorage()` 改为直接委派给只读函数 `inspectAndLoadSaveFromStorage(Date.now())`，仅在 `status === 'VALID'` 时返回 `{ state, elapsedSec }`，保留完整原始 `state.lastSavedAt`。

### 2.2 离线结算时机与统一保存门控（`src/App.tsx`）

1. **启动与标题页**：`App` 挂载时仅通过 `useMemo(() => inspectAndLoadSaveFromStorage(Date.now()), [])` 执行只读检测；在用户停留在 `shellState === 'title'` 期间，不会触发任何 10 秒定时器，也不会修改 `lastSavedAt`。
2. **点击「继续修行」（`handleContinue`）**：在进入 `'playing'` 前校验 `saveLoadStatusRef` 合法，并基于保留的 `latestStateRef.current.lastSavedAt` 重新计算自存档至真正进入游戏时刻的实际经过秒数，确保停留在标题页期间的离线时长同样不丢失。
3. **进入 `'playing'` 结算离线后更新时间戳**：`App.tsx` 的 `shellState === 'playing'` `useEffect` 调用 `calculateAndApplyOfflineProgress(next, elapsed)` 发放离线收益，随后调用 `persistIfFormal(next)`；仅在正式写入验证通过后更新存储中的 `lastSavedAt` 与内存引用 `latestStateRef.current.lastSavedAt`，彻底消除刷新重复领取或收益蒸发问题。
4. **切出与暂停返回写回**：新增 `pagehide` 与既有 `beforeunload`、`visibilitychange` 协同；`PauseModal.onReturnTitle` 改为传 `latestStateRef.current` 给 `persistIfFormal`，确保离场时间戳精确落盘。

## 3. 专项验证结果

见 `src/game/stage18_6b0_save_safety.test.ts` 第 `9.2` 项测试：
- 构造 24 小时前（`t0` vs `now24h = t0 + 86_400_000`）合法存档并模拟两次连续标题页检测、一次 `loadGameFromStorage` 与一次 `inspectSaveBackup`：断言期间 Mock Storage 的 `setItem`/`removeItem`/`clear` 调用次数严格为 `0`，存储原始密文字节流 100% 不变，两次 `elapsedSec` 均精准为 `86400` 秒，`state.lastSavedAt === t0`。
- 执行 `calculateAndApplyOfflineProgress` 并通过 `guardedSaveGameToStorage` 正式写回后，再次检测 `elapsedSec < 5`，确认无重复结算。
