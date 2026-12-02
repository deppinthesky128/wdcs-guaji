# Stage 18.6-B0-R1｜主存档滚动备份与恢复机制专项审计（Backup & Recovery Audit）

- **审查基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`
- **重点审查对象**：`src/game/systems/saveSystem.ts:690-1009`、`src/components/TitleScreen.tsx`、`src/App.tsx:719-757`

---

## 1. 主存档安全写入顺序逐行核验（Section 8.1）

对照任务书要求核查 `trySaveGameToStorage`（`saveSystem.ts:910-1010`）执行路径：

| 预期步骤 | 实际代码与行号 | 一致性核查 |
| --- | --- | --- |
| 1. 前置域检验 & 加密与写前自检 | `920-953`：检查宠物 BigInt/等级域、序列化、`encryptSavePayload`、调用 `inspectRawSavePayload(nextPayload)` | **严格前置**（写入自检不过绝不触碰存储） |
| 2. 读取现有主存档并校验 | `955-962`：读取 `prevRaw = storage.getItem(SAVE_STORAGE_KEY)`，调用 `inspectRawSavePayload(prevRaw)`；若原档存在且异常、且未设 `allowOverwriteAbnormal`，直接拒绝返回 | **通过** |
| 3. 保留原有效载荷并先写入备份 | `963-979`：仅当 `prevInsp.ok && prevRaw !== nextPayload` 时，`storage.setItem(SAVE_BACKUP_STORAGE_KEY, prevRaw)` | **先备后写严格成立** |
| 4. 回读并校验备份 | `967-978`：回读 `storage.getItem(SAVE_BACKUP_STORAGE_KEY) !== prevRaw` 立即中止；写入异常时中止主档覆写并返回 `{ ok: false }` | **注意**：此处对 `prevRaw` 使用字符串严格相等回读，且前步第 958 行已完成 `inspectRawSavePayload(prevRaw)` 完整性校验 |
| 5. 备份成功后覆写主存档 | `982`：`storage.setItem(SAVE_STORAGE_KEY, nextPayload)` | **仅在备份校验成功后到达** |
| 6. 回读并确认主档写入结果 | `983-987`：验证 `storage.getItem(SAVE_STORAGE_KEY) === nextPayload`，不一致返回失败 | **通过** |
| 7. 全部成功才报告成功 | `999-1000`：更新 `lastSaveFailureReason = null` 返回 `{ ok: true, updatedLastSavedAt: now, backupUpdated }` | **通过** |

### 边界条件逐项确认
- **备份写入失败 / 配额不足**：第 972–978 行捕获并中止，主存档 `prevRaw` 保持完好；若回读不一致（`967`），同样中止不覆写主档。
- **主存档写入失败（备份已更新后）**：`SAVE_BACKUP_STORAGE_KEY` 已保存上一完整有效载荷 `prevRaw`，未丢失可恢复历史版本；注意若写入部分损坏后抛错，`SAVE_BACKUP_STORAGE_KEY` 依然安全。
- **主档与备份同时损坏**：`inspectAndLoadSaveFromStorage` 标记 `CORRUPTED`/`DECRYPT_FAILED` 并显示 `backup.valid === false`，不回退空白新档；`recoverSaveFromBackup` 校验 `backup.valid` 不过立即返回失败（`852-859`）。

---

## 2. 首次空库建档安全性边界分析（Section 8.2）

- **源码实现**（`saveSystem.ts:989-997`）：当 `prevRaw === null` 时，先写主档 `SAVE_STORAGE_KEY` 并执行第 983–987 行回读校验；确认主档成功后再尝试 `storage.setItem(SAVE_BACKUP_STORAGE_KEY, nextPayload)`（`try/catch` 吞掉次要备份写失败）。
- **设计合理性评估**：
  1. 兼容了既有回归测试 `stage18_3b3_5_final_acceptance.test.ts:1381-1387` 对空存储首次插入首键为 `SAVE_STORAGE_KEY` 的断言；
  2. 首次主档写失败时第 984–986 或 1001–1008 行正确返回失败；
  3. 若首次主档成功但备份写失败，`backupUpdated` 返回 `false`，系统仍正常运行并在下一次自动/手动保存（此时 `prevRaw !== null`）自然走滚动备份第 963 行补齐 `SAVE_BACKUP_STORAGE_KEY`；
  4. **已发现风险隐患**：若 `SAVE_STORAGE_KEY` 因用户点击 `handleOverwriteCorruptedWithNew` 被预先清除（`App.tsx:715`），则 `prevRaw === null` 会导致第 992 行将空白新档覆盖原有的合法 `SAVE_BACKUP_STORAGE_KEY`（归入 **`R1-ISSUE-01`**）。

---

## 3. 备份恢复逻辑与 UI 操作保护审计（Section 8.3 & Section 10）

### 3.1 `recoverSaveFromBackup` 核验（`saveSystem.ts:845-908`）
- **恢复前主档快照**：`861-868` 若 `prevPrimary !== null && prevPrimary !== backup.rawPayload` 先尝试写 `SAVE_PRE_RECOVERY_BACKUP_KEY`（受空间限制时非致命降级）。
- **恢复源完整性**：`851-859` 经 `inspectSaveBackup()` 完整解密、结构校验及版本号核对。
- **回读与二次全量校验**：`871-880` 写入后验证回读字节一致，并重新调用 `inspectRawSavePayload(readback)` 确认可恢复可读。
- **失败回滚**：`892-903` 写入异常处理尝试将 `SAVE_STORAGE_KEY` 回滚回 `prevPrimary`。
- **并发与时间戳保留**：标题页期间无自动保存定时器，不会与恢复竞争；第 880–885 行保持备份内原有 `lastSavedAt` 不变，用于后续继续修行时的精确离线核算。

### 3.2 UI 恢复/诊断交互发现的问题（Section 10）

| 问题编号 | 等级 | 源码证据与影响 | 是否影响数据安全 | 是否需要修复 |
| --- | --- | --- | --- | --- |
| `R1-ISSUE-06` | **P2** | 1) `App.tsx:747-749` 将 `rawSaveSnippet` 截断为 `slice(0, 1200)` 供 `TitleScreen.tsx:261-275`「复制原始数据备份」使用，真实密文通常 >1200 字符导致导出不可恢复；<br>2) `TitleScreen.tsx:64-70` 在 `hasSave && confirmNew`（确认覆盖正常档界面）下按 `Space` 错调 `onStartNew` 而非 `onResetAndStart`。 | 影响异常应急导出完整度与按键语义一致性 | **建议修复（P2）** |

- 正向确认点：`TitleScreen.tsx:49-53` 在 `isAbnormalSave` 下彻底禁用 `Enter`/`Space`；隐藏「继续修行」；明确提示原档已锁定未覆写；`ProgressionViews.tsx:844-857` 已精准展示 `onManualSave()` 失败/拦截反馈；`confirmCorruptedReset` 存在显式二次确认（除前置清理顺序 `R1-ISSUE-01` 外 UI 门控有效）。
