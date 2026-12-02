# Stage 18.6-B0｜损坏存档拦截与自动保存熔断保护报告（Corruption & Auto-Save Protection）

## 1. 改造前高危隐患

1. **静默回退空白新档**：过去读取异常（JSON 截断、HMAC 验签失败、版本号不兼容、结构缺失、迁移报错）时，`loadGameFromStorage()` 统一返回 `null`，`App.tsx` 直接回退 `createInitialGameState('无名少侠')`；同时一旦进入 `'playing'` 或 10 秒定时器/退出事件触发，就会调用 `saveGameToStorage` 将空白新档永久覆写到 `wudao_changshenglu_save_v1`。
2. **`?autostart=1` 与键盘快捷键旁路**：异常存档下若携带 `?autostart=1` 直接进入 `'playing'` 或误触快捷键，仍存在绕过标题页风险。
3. **保存反馈失真**：`ProgressionViews.tsx` 中「立即保存」按钮忽略写入/拦截结果，固定展示成功提示。

## 2. 状态机与熔断护栏实现

### 2.1 `SaveLoadStatus` 显式状态机（`src/game/systems/saveSystem.ts`）

定义完备状态枚举：
- `NOT_CHECKED` / `LOADING`
- `VALID` / `NEW_INITIALIZED` / `MISSING`
- `CORRUPTED`（空字符串、截断 JSON、非对象、缺核心字段或越界 `realmIndex`）
- `DECRYPT_FAILED`（`WDCS1.` 密文/HMAC-SHA256 验签失败或格式损坏）
- `UNSUPPORTED_VERSION`（存档版本号高于 `CURRENT_SAVE_VERSION = 2` 或加密信封版本不支持）
- `MIGRATION_FAILED`（旧版存档如 `version = 1` 在规范化/迁移过程中抛错）
- `RECOVERY_REQUIRED`（主存档缺失，但本地 `SAVE_BACKUP_STORAGE_KEY` 存在合法完整备份）

`inspectAndLoadSaveFromStorage()` 对异常状态一律返回 `{ state: null, rawDataPresent, rawPayload, errorReason, backup }`，**绝不**静默创建 `'无名少侠'` 替代并返回为合法读档。

### 2.2 统一写入熔断器 `guardedSaveGameToStorage`（`src/game/systems/saveSystem.ts`）

所有正式写入均须经过 `guardedSaveGameToStorage(state, context)`，以下任一条件直接拒绝（`blockedByGuard: true`）且绝不触发 `storage.setItem`：
1. `context.isSandboxMode === true`
2. `context.loadStatus` 为 `NOT_CHECKED` 或 `LOADING`
3. `context.loadStatus` 非 `VALID` 且非 `NEW_INITIALIZED`（拦截所有 `MISSING`/`CORRUPTED`/`DECRYPT_FAILED`/`UNSUPPORTED_VERSION`/`MIGRATION_FAILED`/`RECOVERY_REQUIRED`）
4. `context.gameStateInitialized === false`
5. `state` 核心骨架字段（`saveId`、`playerName`、有限 `realmIndex`、`skills`、`baseAttributes`）异常
6. 非明确切换存档动作（`!context.allowSaveIdChange`）下出现 `expectedSaveId` 与 `state.saveId` 不一致

同时，`trySaveGameToStorage` 底层亦增加防误覆盖锁：当原 `SAVE_STORAGE_KEY` 存在且本身已异常时，除非显式传入 `{ allowOverwriteAbnormal: true }`，否则直接返回 `{ ok: false }` 并保留异常原档字节。

### 2.3 全链路 UI 与生命周期锁定（`src/App.tsx` / `src/components/TitleScreen.tsx` / `src/components/ProgressionViews.tsx`）

- **`App.tsx`**：即使携带 `?autostart=1`，若 `initialIsAbnormal === true` 仍强制停留在 `shellState = 'title'`；所有自动保存定时器（10s）、`beforeunload`、`pagehide`、`visibilitychange`、离线结算、导入与手动保存均经由 `persistIfFormal` 或授权路径传入 `guardedSaveGameToStorage`。
- **`TitleScreen.tsx`**：检测到异常状态时隐藏「继续修行」，锁定 `Enter`/`Space` 快捷入局键，展示异常告警卡片，并提供备份恢复、原始诊断数据复制及二次确认后的显式「确认放弃原档并开启新档」。
- **`ProgressionViews.tsx`**：读取 `onManualSave()` 返回值 `{ ok, message }` 并真实渲染拦截或失败原因。

## 3. 验证结果

`src/game/stage18_6b0_save_safety.test.ts` 第 `9.3`（7 类损坏/篡改/高版本/旧版迁移异常样本）与第 `9.4`（9 类熔断边界 + 底层写保护）全部通过，原始损坏字节全程保持 100% 未修改。
