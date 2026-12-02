# Stage 18.6-B0-R2｜R2-01 重开与重置路径先保护后替换事务整改报告

- **实际基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`
- **对应 R1 问题**：`R1-ISSUE-01`（P1 必须修复）
- **修改文件与关键函数**：
  - `src/game/systems/saveSystem.ts`（SHA-256 `25cc1907...`）：`performProtectedResetTransaction`、`inspectSaveBackup`、`inspectAndLoadSaveFromStorage`、`recoverSaveFromBackup`、`trySaveGameToStorage`、`guardedSaveGameToStorage`、`getFullPreRecoveryRawPayload`、`isSaveResetTransactionInProgress`
  - `src/App.tsx`（SHA-256 `9d80f4c3...`）：`executeProtectedReset`、`handleStartNew`、`handleResetAndStart`、`handleOverwriteCorruptedWithNew`、`onResetSave`、`persistIfFormal`

## 1. 修改前问题

B0 原 `handleResetAndStart`、`handleOverwriteCorruptedWithNew` 与 `onResetSave` 在调用 `guardedSaveGameToStorage(fresh, ...)` 之前直接执行 `clearSavedGame(...)`：
1. 若新建保存因浏览器存储配额满、写入异常或回读校验失败而中止，旧主档与滚动备份已被不可逆删除。
2. 放弃异常存档时未先把完整异常原始载荷保存至恢复保护键 `SAVE_PRE_RECOVERY_BACKUP_KEY`，且随后因 `prevRaw === null` 在 `trySaveGameToStorage` 覆写了尚可用的 `SAVE_BACKUP_STORAGE_KEY`。

## 2. 修改后行为与平台限制声明

> **平台原子性说明**：浏览器 `localStorage` 为同步键值存储，**不具备**跨多键原生数据库级 ACID 事务。本实现不宣称底层跨键原子性，而是通过**内存全验证 -> 完整快照先落盘并回读 -> 事务日志登记 -> 主档覆写校验及失败回滚 -> 启动中断检测恢复**构成可证明的先保护后替换（Protect-Before-Replace）安全边界。

### 关键事务步骤（`performProtectedResetTransaction`）
1. **重入与并发防竞争**：模块级 `activeResetTxId`（与 `App.tsx` `resetInFlightRef`）拦截重复重开请求，且在事务期间使 `guardedSaveGameToStorage` 立即以 `guard_blocked_reset_transaction_in_progress` 熔断一切自动/手动/周期保存竞态。
2. **内存建档预检**：在未写任何存储键前完成 `createInitialGameState`、宠物 BigInt/等级域检验、序列化、ChaCha20+HMAC 加密与 `inspectRawSavePayload` 反解自检。
3. **旧档/旧备完整快照与回读校验**：
   - 若存在当前 `SAVE_STORAGE_KEY`（包含超长异常损坏原始载荷），先完整写入 `SAVE_PRE_RECOVERY_BACKUP_KEY`（不截断）并回读一致；
   - 若存在 `SAVE_BACKUP_STORAGE_KEY`，先完整写入 `SAVE_RESET_BACKUP_ARCHIVE_KEY` 并回读一致；
   - 任意快照失败或回读不一致**立即中止**，旧主档与备份零触碰。
4. **登记未完成事务日志（`SAVE_RESET_TX_KEY`）**：记录 `{ txId, mode, phase: 'SNAPSHOT_READY', targetSaveId, ... }` 并回读验证。
5. **写入新主档 + 回读 + 全字段身份核验**：写 `SAVE_STORAGE_KEY`，验证回读字符串完全相等且 `inspectRawSavePayload` 解析后 `saveId`、`playerName`、`realmIndex` 精确吻合；任一失败执行 `rollbackPrimary()` 恢复原 `SAVE_STORAGE_KEY` 返回 `{ ok: false, rolledBack, oldSavePreserved }`。
6. **提交后备份整备与日志清理**：仅当新主档验证通过后更新 `SAVE_BACKUP_STORAGE_KEY`；若 `mode === 'abandon_corrupted'`，**故意保留** `SAVE_PRE_RECOVERY_BACKUP_KEY`（完整损坏原载荷）与 `SAVE_RESET_BACKUP_ARCHIVE_KEY`（旧有效备份档案）以备后续回溯，并清除 `SAVE_RESET_TX_KEY`。

### 中断刷新 / 崩溃启动识别（`inspectAndLoadSaveFromStorage` & `recoverSaveFromBackup`）
- 启动阶段只读检查 `SAVE_RESET_TX_KEY`：若检测上次事务卡在 `SNAPSHOT_READY` 且 `SAVE_STORAGE_KEY` 缺失或异常，`inspectSaveBackup()` 按 `SAVE_BACKUP_STORAGE_KEY -> SAVE_RESET_BACKUP_ARCHIVE_KEY -> SAVE_PRE_RECOVERY_BACKUP_KEY` 查找可恢复保护快照，返回 `RECOVERY_REQUIRED` 或异常告警并保留零写入不变量；恢复成功时清理失效 `SAVE_RESET_TX_KEY`。

## 3. 测试与故障注入结果（`stage18_6b0_save_safety.test.ts`）

| 测试 / 故障注入场景 | 验证用例 | 实测结果 |
| --- | --- | --- |
| 新档写入失败 / `localStorage` 配额不足 | `R2-01`（场景 3：`failOnKeys: SAVE_STORAGE_KEY`） | PASS（`ok: false, oldSavePreserved: true`，原 `SAVE_STORAGE_KEY`、`SAVE_BACKUP_STORAGE_KEY`、`SAVE_PRE_RECOVERY_BACKUP_KEY` 全部完好） |
| 快照写入失败 / 快照回读被破坏 | `R2-01`（场景 1 & 2：`failOnKeys` / `corruptReadbackOnKeys` on `SAVE_PRE_RECOVERY_BACKUP_KEY`） | PASS（提前中止，未触动主档和备份） |
| 自动保存 & 重复点击重开竞态 | `R2-01`（场景 4：`onSetItem` 钩子并发调用 `guardedSaveGameToStorage` 与二次 `performProtectedResetTransaction`） | PASS（双双被 `blockedByGuard: true` / `reset_transaction_already_in_progress` 熔断） |
| 放弃损坏档完整载荷保留（>2500 字符） | `R2-01`（场景 5：`abandon_corrupted`） | PASS（`getFullPreRecoveryRawPayload()` 完整等于原长损坏串且保留 `SAVE_RESET_BACKUP_ARCHIVE_KEY`） |
| 事务中途刷新 / 崩溃恢复 | `R2-01`（场景 6：残留 `SNAPSHOT_READY` + 缺失主档） | PASS（只读启动识别 `RECOVERY_REQUIRED`，`recoverSaveFromBackup()` 无损还原并清理 TX 日志） |
| 主档 & 恢复回读破坏回滚 | `9.5`（场景 2、3、4：`corruptReadbackOnKeys`） | PASS（主写与恢复回读异常均失败并安全保护历史版本） |

## 4. 未验证事项与残余风险

- **未验证事项**：真实多标签页浏览器中 `onBeforeUnload` 强杀标签瞬间的实际 Chrome/Firefox I/O 中断未以真浏览器 E2E 复测，当前以 `MockStorage` + 残留 TX 崩溃态恢复模拟覆盖。
- **残余风险**：若浏览器分配给当前域名的总存储配额在未完成交易前已彻底耗尽至连 `SAVE_PRE_RECOVERY_BACKUP_KEY` 快照都无法写入，事务会安全中止拒绝重开（此时用户仍可先通过「导出完整异常原始载荷」或「从本地备份恢复」处理，不会破坏任何既有数据）。
