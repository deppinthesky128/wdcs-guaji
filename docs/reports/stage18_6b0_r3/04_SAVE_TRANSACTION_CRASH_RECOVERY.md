# 04｜存档安全事务与崩溃恢复状态机审计（Save Transaction & Crash Recovery）

- **审查对象**：`src/game/systems/saveSystem.ts`（`25cc1907910af7ad0afdf6bfa6d9143269da92a783cc65ab4ada6c36b9613ee5`）

---

## 一、`performProtectedResetTransaction` 状态转移与回滚核验

| 阶段 | 写入目标键 | 校验要求 | 失败 / 中断恢复结果 |
| --- | --- | --- | --- |
| 0. 锁与预检 | 无存储写 | `activeResetTxId === null`；新档序列化、加密、`inspectRawSavePayload` 及宠物 BigInt 校验 | 失败直接返回 `{ ok: false, oldSavePreserved: true }`，零写入 |
| 1. Staging 快照 | `SAVE_PRE_RECOVERY_BACKUP_KEY`（完整旧主档）<br>`SAVE_RESET_BACKUP_ARCHIVE_KEY`（完整旧备份） | 均执行写入后 `getItem === 原载荷` 严格回读 | 失败/回读错直接中止，旧主档与旧备份零修改 |
| 2. 登记事务日志 | `SAVE_RESET_TX_KEY` (`phase: 'SNAPSHOT_READY'`) | `getItem === serializedTx` 回读验证 | 失败删除日志后中止，旧主档与旧备份零修改 |
| 3. 写入新主档 | `SAVE_STORAGE_KEY` (`nextPayload`) | `getItem === nextPayload` 且再调 `inspectRawSavePayload` 验证 `saveId`/`playerName`/`realmIndex` | 写入报错/回读错/验校错立即调用 `rollbackPrimary()` 恢复原 `SAVE_STORAGE_KEY` 并尝试清日志 |
| 4. 提交标志与切备 | `SAVE_RESET_TX_KEY` (`PRIMARY_WRITTEN`)<br>`SAVE_BACKUP_STORAGE_KEY` (`nextPayload`) | 新主档已验证有效；切备失败设为非致命；`abandon_corrupted` 保留损坏原档快照与旧备份档案 | `normal_reset` 清理临时档案与 TX 日志；`abandon_corrupted` 保留两份历史快照后清 TX 日志 |

---

## 二、异常崩溃窗口与幂等性逐项回答（对照任务书第五节）

1. **若崩溃发生在 `SNAPSHOT_READY`（写入日志后、新主档尚未成功或半损坏）**：
   - 重启时 `inspectAndLoadSaveFromStorage`（`saveSystem.ts:843-928`）在**零写入**前提下读取 `SAVE_RESET_TX_KEY`。
   - 若 `SAVE_STORAGE_KEY` 未动仍可读且有效 -> 返回 `VALID` 保留旧档（下次保存自动清残留日志 `1125-1127`）。
   - 若 `SAVE_STORAGE_KEY` 缺失 -> `inspectSaveBackup()` 按 `SAVE_BACKUP_STORAGE_KEY -> SAVE_RESET_BACKUP_ARCHIVE_KEY -> SAVE_PRE_RECOVERY_BACKUP_KEY` 定位保护快照，返回 `RECOVERY_REQUIRED`。
   - 若 `SAVE_STORAGE_KEY` 损坏 -> 返回异常态并提供可用保护快照一键恢复。
2. **若崩溃发生在 `PRIMARY_WRITTEN`（新主档已验真并落盘，清理前重启）**：
   - `SAVE_STORAGE_KEY` 已为完整有效的新档，`inspectAndLoadSaveFromStorage` 读回新档返回 `VALID`；下次 `trySaveGameToStorage` 第 1125 行自动清掉残留 TX 日志，**绝不**拿旧快照反向覆盖已确认的新档。
3. **重复执行 `recoverSaveFromBackup()` 是否幂等且不误覆盖更新后的合法档？**
   - 是：`inspectSaveBackup()` 当不存在未完成事务（`interruptedTx === null`）时仅查找 `SAVE_BACKUP_STORAGE_KEY`（其内容在成功保存新档时已同步更新为最新合法载荷），不会去拿 `SAVE_RESET_BACKUP_ARCHIVE_KEY` 或 `SAVE_PRE_RECOVERY_BACKUP_KEY` 中的旧数据覆盖新档。
   - 且 `recoverSaveFromBackup()`（`940-1019`）仅在 `backup.sourceKey !== SAVE_PRE_RECOVERY_BACKUP_KEY` 时拍摄恢复前快照，写入新主档后执行回读比对与二次 `inspectRawSavePayload`，失败则调用 `rollbackPrimary()`（注意已针对 `readback !== backup.rawPayload` 修复了非抛出失配回滚），成功时清理 `SAVE_RESET_TX_KEY`。
4. **并发与可重入锁**：
   - `activeResetTxId` 与 `App.tsx:resetInFlightRef` 在事务执行全期加锁，`guardedSaveGameToStorage` 第 1483 行检测 `activeResetTxId !== null` 直接拦截自动保存、手动保存及卸载保存竞态。

---

## 三、未验证窗口声明

- 浏览器物理断电或进程被操作系统强杀时，`localStorage` 底层落盘在极端硬件/浏览器异步 flush 情况下的持久化粒度受宿主浏览器内核实现约束；在同步 JS 测试注入中已验证完整逻辑分支。
