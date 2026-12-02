# 06｜全仓存储写入路径覆盖率与隔离审计（Storage Write Path Audit）

- **检索范围**：`src/` 下全部非测试源码（`--glob '!*.test.ts'`）
- **检索关键词**：`localStorage`、`storage.(getItem|setItem|removeItem|clear)`、`wudao_changshenglu_`、`SAVE_STORAGE_KEY`、`SAVE_BACKUP_STORAGE_KEY`、`SAVE_PRE_RECOVERY_BACKUP_KEY`、`SAVE_RESET_TX_KEY`、`SAVE_RESET_BACKUP_ARCHIVE_KEY`、`DEV_BACKUP_STORAGE_KEY`、`saveGameToStorage`、`trySaveGameToStorage`、`guardedSaveGameToStorage`、`performProtectedResetTransaction`、`clearSavedGame`、`saveSandboxBackup`、`restoreSandboxBackup`、`clearSandboxBackup`

---

## 一、全仓直接写入点清单（Direct Storage Mutators）

经全局源码扫描确认，整个 `src/` 非测试源码中 **仅有两个模块** 直接调用 `localStorage` / `storage.setItem` / `removeItem`，不存在任何第三个隐蔽写入点：

### 模块 A：`src/game/systems/saveSystem.ts`（正式存档模块）

| 函数 | 目标存储键 | 调用条件与前置校验 | 调用链来源 |
| --- | --- | --- | --- |
| `createRawSaveBackup` | `SAVE_BACKUP_STORAGE_KEY` (`setItem`) | 仅限对合法原始载荷执行写后回读一致校验 | 仅导出接口，未在自动流程无校验直写 |
| `recoverSaveFromBackup` | `SAVE_PRE_RECOVERY_BACKUP_KEY` (`setItem`)<br>`SAVE_STORAGE_KEY` (`setItem`/`removeItem` 回滚)<br>`SAVE_RESET_TX_KEY` (`removeItem`) | 先经 `inspectSaveBackup` 解密与完整结构体解析校验；写 `SAVE_STORAGE_KEY` 后强制回读一致并二检 `inspectRawSavePayload`，失败走 `rollbackPrimary()` | `App.tsx:793` (`handleRecoverBackup`) |
| `trySaveGameToStorage` | `SAVE_BACKUP_STORAGE_KEY` (`setItem`)<br>`SAVE_STORAGE_KEY` (`setItem`/`removeItem` 回滚)<br>`SAVE_RESET_TX_KEY` (`removeItem`) | 宠物 BigInt/等级域校验 -> 序列化加密自检 -> 检查原有主档不异常 -> 先备份旧档并回读通过 -> 写主档并回读验证，失败回滚 | 仅经由 `guardedSaveGameToStorage` 或向后兼容导出封装 `saveGameToStorage` |
| `performProtectedResetTransaction` | `SAVE_PRE_RECOVERY_BACKUP_KEY`、`SAVE_RESET_BACKUP_ARCHIVE_KEY`、`SAVE_RESET_TX_KEY`、`SAVE_STORAGE_KEY`、`SAVE_BACKUP_STORAGE_KEY` | 先内存建档与完整反解验校 -> 完整旧主/旧备快照先写并回读 -> `SNAPSHOT_READY` 登记 -> 新主档写+回读+身份三项校验（失败回滚）-> 后置切备 | `App.tsx:755` (`executeProtectedReset`：新建/正常重置/放弃异常档/设置重置) |
| `guardedSaveGameToStorage` | 委派 `trySaveGameToStorage` | **统一熔断器**：校验 `activeResetTxId === null`、`!isSandboxMode`、`loadStatus === 'VALID' \| 'NEW_INITIALIZED'`、`gameStateInitialized !== false`、核心骨架字段及强制 `expectedSaveId` 非空与匹配 | `App.tsx:503` (`persistIfFormal`)、`App.tsx:1176` (`handleImportJson`) |
| `clearSavedGame` | `removeItem`（主/备/事务键） | 工具函数 | 全局扫描确认非测试 `src/` **零调用** |

> 特别确认：非测试 `src/` 中 **没有任何文件** 直接调用 `saveGameToStorage` 或 `trySaveGameToStorage`（所有 UI 写入 100% 经过 `guardedSaveGameToStorage` 或 `performProtectedResetTransaction`）。

### 模块 B：`src/game/systems/cdkAndDiagnosticsSystem.ts`（开发者隔离沙盒备份模块）

| 函数 | 目标存储键 | 保护措施与调用来源 |
| --- | --- | --- |
| `saveSandboxBackup` | `DEV_BACKUP_STORAGE_KEY` (`setItem`/`removeItem`) | 若键已存在需经 `inspectSandboxBackupRaw` 验证同 `saveId`+v2+`WDCS1.`+HMAC+`parseSaveJson`+内层 ID 一致方准复用，其余异常或冲突一律 fail-closed；新建写后执行回读一致校验；Called by `App.tsx:1811` (`handleEnterSandbox`) |
| `restoreSandboxBackup` | `DEV_BACKUP_STORAGE_KEY` (`removeItem`) | 经 `inspectSandboxBackupRaw` 解密与完整解析并核对 `expectedSaveId` 后方删除并仅返回内存 `GameState`；**不写正式存档键**；Called by `App.tsx:1827` (`handleExitSandbox`) |
| `clearSandboxBackup` | `DEV_BACKUP_STORAGE_KEY` (`removeItem`) | 隔离清理函数 |

---

## 二、隔离结论

1. 正式存档模块 **0 处**读取或写入 `DEV_BACKUP_STORAGE_KEY`。
2. 开发者沙盒模块 **0 处**读取或写入 `SAVE_STORAGE_KEY` / `SAVE_BACKUP_STORAGE_KEY` / `SAVE_PRE_RECOVERY_BACKUP_KEY` / `SAVE_RESET_TX_KEY` / `SAVE_RESET_BACKUP_ARCHIVE_KEY`。
3. 正式存档写入熔断器覆写覆盖率：**100%**（无任何绕过路径）。
