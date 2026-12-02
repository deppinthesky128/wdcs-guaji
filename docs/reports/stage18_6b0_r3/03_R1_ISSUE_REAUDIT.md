# 03｜R1 审查问题逐项源码复核报告（R1 Issue Re-Audit）

- **基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`

## 一、复核总表

| R1 编号 | 原始等级 | 独立源码复核结论 | 自动化测试证据 | 浏览器实机状态 |
| --- | --- | --- | --- | --- |
| `R1-ISSUE-01` | P1 | **通过（已彻底修复）** | `R2-01` + `9.5` PASS | 尚未实机验证（Mock 覆盖完整崩溃态） |
| `R1-ISSUE-02` | P1 | **通过（已彻底修复）** | `9.2` + `R2-02 & R2-05` PASS | 尚未实机验证 |
| `R1-ISSUE-03` | P2 | **通过（已彻底修复）** | `rg` + `lint` + 299 测试 PASS | 尚未启用 `StrictMode` 实机验证 |
| `R1-ISSUE-04` | P2 | **通过（已严格 fail-closed）** | `9.4` 含 3 组空/错 `expectedSaveId` PASS | — |
| `R1-ISSUE-05` | P2 | **通过（已全量复验）** | `9.6` 10 子项 PASS | — |
| `R1-ISSUE-06` | P2 | **通过（已分离完整导出并修复 `Space` 键）** | `R2-02 & R2-05` SSR + 键盘矩阵 PASS | Blob 弹窗与动态点击尚未实机验证 |
| `R1-ISSUE-07` | 测试 | **通过（Node 环境能覆盖的关键缺口均已补齐）** | `9/9` PASS | 明确区分 SSR/Mock 与真实浏览器边界 |

---

## 二、逐项深度审计依据

### 1. `R1-ISSUE-01`（P1）— 重开/重置事务与损坏快照
- **调用入口统一性**：`App.tsx:742-789` 定义 `executeProtectedReset` 并接管 `handleStartNew`、`handleResetAndStart`、`handleOverwriteCorruptedWithNew`，`App.tsx:3851` `onResetSave` 亦直接调用 `executeProtectedReset('无名少侠', 'normal_reset', 'title')`。经全局搜索 `clearSavedGame` 在全部非测试 `src/` 中零调用方。
- **核心事务检查（`saveSystem.ts:1163-1477`）**：
  1. 内存完成 `createInitialGameState`、宠物 BigInt/等级域校验、序列化、ChaCha20+HMAC 加密与 `inspectRawSavePayload` 反解验真（1190–1250 行）后才读旧键。
  2. 先将完整未截断 `prevPrimary`（含损坏原档）写入 `SAVE_PRE_RECOVERY_BACKUP_KEY` 并回读相等，再将 `prevBackup` 写入 `SAVE_RESET_BACKUP_ARCHIVE_KEY` 并回读相等（1256–1304 行）；任意失败直接中止，原主档及原备份零触碰。
  3. 写入并回读 `SAVE_RESET_TX_KEY`（`phase: 'SNAPSHOT_READY'`，1306–1339 行），写入失败亦不破坏原主/原备。
  4. 写入新主档 `SAVE_STORAGE_KEY`，验证回读字符串完全相等且再次 `inspectRawSavePayload` 验证 `saveId`/`playerName`/`realmIndex`（1357–1400 行）；失败走 `rollbackPrimary()` 恢复旧 `SAVE_STORAGE_KEY`（1343–1352 行）。
  5. 新主档确认可恢复后更新至 `PRIMARY_WRITTEN`（1403 行），随后切备并在 `abandon_corrupted` 模式下保留 `SAVE_PRE_RECOVERY_BACKUP_KEY` 与 `SAVE_RESET_BACKUP_ARCHIVE_KEY`（1411–1445 行）。
- **结论**：`R1-ISSUE-01` 已彻底闭环（详见 `04_SAVE_TRANSACTION_CRASH_RECOVERY.md`）。

### 2. `R1-ISSUE-02`（P1）— `lastSavedAt` 内存状态一致性
- **源码依据**：`App.tsx:477-484` 初始化 `lastConfirmedSaveRef`，`persistIfFormal`（494–539 行）、`applyStateAction`（561–588 行）、启动离线结算 Effect（599–620 行）、10Hz 主模拟循环（622–653 行）、`visibilitychange` 切回（673–685 行）、`executeProtectedReset`（764–778 行）、`handleRecoverBackup`（812–830 行）、`handleImportJson`（1166–1197 行）、`handleImportDaoPreset`（1390–1405 行）均做到：**仅当持久化返回值 `ok: true` 时**将 `res.updatedLastSavedAt` 同步进 `lastConfirmedSaveRef`、`latestStateRef.current` 与提交至 React `gameState` 的对象；写入失败时不推进任何内存或存储时间戳。
- **渲染一致性**：下一帧 `App.tsx:559`（`latestStateRef.current = gameState`）读到的 `gameState.lastSavedAt` 已与 `lastConfirmedSaveRef` 严格同步，消除了旧时间戳回滚缺陷。

### 3. `R1-ISSUE-03`（P2）— `setGameState` 更新器副作用
- **源码依据**：执行 `rg -n "setGameState\(\(prev\)" src/App.tsx` 验证全文件共 4,024 行代码内**仅存 1 处**：`App.tsx:522`（`prev.saveId === st.saveId && prev.lastSavedAt < res.updatedLastSavedAt ? { ...prev, lastSavedAt: res.updatedLastSavedAt } : prev`），属于零 I/O、零 Ref 突变、零嵌套 `setState` 的纯三元同步表达式。其余全部 23 处原更新器副作用（含 `mutateGame`、10Hz tick、`handleBreakthrough`..`handleToggleModPack`、`handleSandboxAction`）均已迁移至同步单次克隆路径，从结构上兼容未来开启 React `StrictMode`。

### 4. `R1-ISSUE-04`（P2）— `expectedSaveId` fail-closed 拦截
- **源码依据**：`saveSystem.ts:1519-1528`：当 `!context.allowSaveIdChange` 时，若 `typeof context.expectedSaveId !== 'string' || !context.expectedSaveId.trim()` 返回 `guard_blocked_missing_expected_save_id`；若 `state.saveId !== context.expectedSaveId` 返回 `guard_blocked_save_id_mismatch`；叠加 `activeResetTxId !== null` 并发事务互斥（1483–1486 行），所有非法/缺失/失配写盘均 fail-closed 拒写。

### 5. `R1-ISSUE-05`（P2）— 沙盒备份密文复用与隔离校验
- **源码依据**：`cdkAndDiagnosticsSystem.ts:231-315` `inspectSandboxBackupRaw` 对 JSON 对象执行版本（`backupVersion === 2`）、`sourceSaveId`、密文前缀 `isEncryptedSaveToken`、HMAC+ChaCha20 `decryptSavePayload`、`parseSaveJson` 与内层 `restored.saveId === srcId` 全量检查。`saveSandboxBackup`（348–416 行）仅当检查结果为同 `saveId` 合法条目方准复用 `{ ok: true }`；对同 `saveId` 损坏密文、错版本、错内部 ID 或不同 `saveId` 既有未消费备份均 fail-closed 返回 `{ ok: false }` 且绝不覆盖；且全文件不引用任何正式存档存储键。

### 6. `R1-ISSUE-06`（P2）— 诊断全量导出与 `TitleScreen` 快捷键对齐
- **源码依据**：
  - `App.tsx:839-842` 传完整 `rawSavePayload={initialInspection.rawPayload}` 与截断 `rawSaveSnippet`（240 字符）。
  - `TitleScreen.tsx:45-68, 352-415` 用 `buildDiagnosticRawInfo` 严格将「诊断截断预览（仅展示前 X / 总 Y 字符，非完整存档）」与按钮「导出完整异常原始载荷」（复制完整字符串并尝试触发 `Blob` 文件下载）分离，`catch` 包裹非 DOM 测试环境降级。
  - `TitleScreen.tsx:12-43` `resolveTitleScreenKeyAction` 确保异常状态 `!confirmCorruptedReset` 下 `Enter`/`Space` 一律返回 `none`；进入二次确认后 `Enter` 与输入框外 `Space` 一致返回 `overwrite_corrupted`；正常档确认覆写态下 `Enter` 与 `Space` 一致返回 `reset_and_start`（不再错落 `onStartNew`）。
