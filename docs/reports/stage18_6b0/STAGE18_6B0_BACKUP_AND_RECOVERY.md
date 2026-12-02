# Stage 18.6-B0｜正式存档滚动备份与恢复机制报告（Backup & Recovery）

## 1. 本地存储键设计（向后兼容单存档架构）

| 存储键名 | 常量名 | 角色定位 |
| --- | --- | --- |
| `wudao_changshenglu_save_v1` | `SAVE_STORAGE_KEY` | 正式主存档（仍保持现有 `WDCS1.` ChaCha20+HMAC 加密与导出兼容） |
| `wudao_changshenglu_save_backup_v1` | `SAVE_BACKUP_STORAGE_KEY` | 最近一次已验证完整的正式原档滚动备份（保存原始可校验载荷） |
| `wudao_changshenglu_save_pre_recovery_v1` | `SAVE_PRE_RECOVERY_BACKUP_KEY` | 从备份恢复覆盖损坏主档前的现场快照，支持故障追溯 |

## 2. 安全写入与回读校验协议（`trySaveGameToStorage`）

1. **写入前自检与反转验证**：生成加密载荷 `nextPayload` 后，立即调用 `inspectRawSavePayload(nextPayload)` 验证其可完全解密且符合 `GameState` 结构与约束（含宠物 `BigInt` 经验上限与等级域检查），未通过自检则直接终止写入。
2. **先备份再覆写**：
   - 当原主档 `prevRaw !== null` 且校验有效、并与 `nextPayload` 不同时：首先将 `prevRaw` 原样写入 `SAVE_BACKUP_STORAGE_KEY` 并执行 `storage.getItem(SAVE_BACKUP_STORAGE_KEY) === prevRaw` 回读一致性校验。
   - **备份失败即中止**：若备份写入抛出异常（如磁盘/配额满）或回读不匹配，立即返回 `{ ok: false }`，**严禁继续覆写 `SAVE_STORAGE_KEY`**。
3. **主档写入与回读校验**：
   - 写回 `SAVE_STORAGE_KEY` 并强制回读校验 `storage.getItem(SAVE_STORAGE_KEY) === nextPayload`。
   - 若本次为首次建档（`prevRaw === null`），先写入并校验 `SAVE_STORAGE_KEY`（同时确保首个插入键保持为 `SAVE_STORAGE_KEY`，完全兼容已有测试断言），随后再补写初始 `SAVE_BACKUP_STORAGE_KEY` 副本。
4. **主档写入中断恢复保证**：若在更新备份为上一版本 `S2` 后写入新主档 `S3` 失败，`SAVE_BACKUP_STORAGE_KEY` 已可靠保留了最近一个有效版本 `S2`。

## 3. 恢复流程 `recoverSaveFromBackup(now = Date.now())`

1. 只读校验 `inspectSaveBackup()`；若备份缺失或校验未通过，立即失败返回并不修改任何键值。
2. 若当前存在与备份内容不同的原主档数据（例如断电破坏的损坏载荷），尝试预先将其保全至 `SAVE_PRE_RECOVERY_BACKUP_KEY`（即使受存储空间限制无法写预恢复快照，也不阻塞主恢复路径）。
3. 将经过验签的完整备份写回 `SAVE_STORAGE_KEY`，并执行回读一致校验与二次 `inspectRawSavePayload` 结构解析校验。
4. 保持备份中记录的原始 `lastSavedAt` 不变（仅在玩家从 `TitleScreen` 点击「从本地备份恢复」后继续游戏时再结算离线进度）。
5. **幂等与异常处理**：在 `stage18_6b0_save_safety.test.ts` 第 `9.5` 项中验证了 `S1 -> S2` 滚动备份、备份写失败中止保护、主档写失败下备份保留 `S2`、缺失主档触发 `RECOVERY_REQUIRED`、损坏主档快照保存与连续两次幂等恢复，以及损坏备份拒绝恢复且不破坏现状等全部场景。
