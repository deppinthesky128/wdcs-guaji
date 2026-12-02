# Stage 18.6-B0-R1｜DEV_BACKUP_STORAGE_KEY 安全与隔离审计（Dev Backup Security Audit）

- **审查基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`（`cdkAndDiagnosticsSystem.ts` SHA-256 `b3a3245e64ef1af9966b89f28380ffae814be1358565c9f0aa59f4ac1cfd8ce`）
- **核心审查位置**：`src/game/systems/cdkAndDiagnosticsSystem.ts:67, 200-348`、`src/App.tsx:1714-1748`、`src/game/systems/saveSystem.ts`

---

## 1. 十项安全与隔离必答题核验（Section 9）

| 编号 | 审查问题 | 实测结论 | 源码证据与分析 |
| --- | --- | --- | --- |
| 1 | 开发者备份是否与正式存档写入路径彻底隔离？ | **是** | 全局检索确认 `cdkAndDiagnosticsSystem.ts` 零引用 `SAVE_STORAGE_KEY`、`SAVE_BACKUP_STORAGE_KEY`、`SAVE_PRE_RECOVERY_BACKUP_KEY`；且 `App.tsx` 进入沙盒时设置 `isSandboxRef.current = true`，使 `guardedSaveGameToStorage` 熔断一切正式写盘。 |
| 2 | 正式存档读取失败时是否可能自动回退到开发者备份？ | **否** | `inspectAndLoadSaveFromStorage`、`inspectSaveBackup` 与 `recoverSaveFromBackup` 仅读取 `SAVE_STORAGE_KEY` / `SAVE_BACKUP_STORAGE_KEY`，绝不读取 `DEV_BACKUP_STORAGE_KEY`。 |
| 3 | 开发者备份能否未经验证覆盖正式存档？ | **否（正式库不直接写入，沙盒仅回退至内存态）** | `restoreSandboxBackup`（`305-348`）经 `decryptSavePayload`（HMAC 验签）与 `parseSaveJson`（`parsePlainSaveJsonDetailed` 全量校验）通过后仅返回内存 `GameState`；不直接写 `SAVE_STORAGE_KEY`。 |
| 4 | `sourceSaveId` 是否真正参与身份校验？ | **是（传参时严格校验；无参直调与复用读前略松）** | v2 信封 `317-319` 与 `328-330` 同时校验 `expectedSaveId` 与 `restored.saveId === envelope.sourceSaveId`，且 `App.tsx:1733-1734` 传入 `sandboxOriginSaveIdRef ?? expectedSaveIdRef`。见下 **`R1-ISSUE-05`**。 |
| 5 | 是否存在跨存档或跨 Mod 状态的备份误用？ | **v2 信封下跨存档被拒；旧明文在无参直调时存在边缘缺口** | 传入 `expectedSaveId` 时不论 v2 信封（`317`）还是旧版明文（`340`）均阻断跨 `saveId` 恢复；同档跨 Mod 状态在沙盒内属于临时内存实验并在退出沙盒时丢弃、还原进入前完整存档含原 Mod 冻结/封存状态。 |
| 6 | v2 信封是否经过完整性校验？ | **外层元数据无独立 MAC，内层 `payload` 经过 ChaCha20+HMAC 校验且与内层 `restored.saveId` 交叉对比** | `320-330`：攻击者即使篡改外层 `sourceSaveId`，若无合法匹配该 `saveId` 且含有效 HMAC 的 `WDCS1.` 密文，第 328 行 `restored.saveId !== envelope.sourceSaveId` 仍会拦截。 |
| 7 | 加密失败、解密失败时是否安全退出？ | **是** | `saveSandboxBackup`（`297-302`）捕获序列化/加密异常返回 `{ ok: false }`，`App.tsx:1719-1721` 阻止进入沙盒；`restoreSandboxBackup`（`320-347`）解密/解析失败返回 `null` 且不删除备份键。 |
| 8 | 旧版明文备份是否仍然存在兼容风险？ | **存在中等风险（`R1-ISSUE-05`）** | 已消除危险的 `(JSON.parse(raw) as GameState)` 强转兜底，所有旧版字符串均强制通过 `parseSaveJson` 检验。但因旧版明文缺少 HMAC，无法防本机恶意篡改；若 `restoreSandboxBackup()` 被无参调用将绕过 `expectedSaveId`。 |
| 9 | 开发环境和正式环境的行为是否存在差异？ | **无环境分支差异** | 沙盒密钥、加密及校验逻辑在开发与生产构建完全一致（仅靠游戏内兑换 `DEV_CDK_CODE` 解锁 UI 入口）。 |
| 10 | 是否存在其他模块绕过该封装直接读写开发者备份键？ | **无** | `rg` 全仓检索 `DEV_BACKUP_STORAGE_KEY` 及字面量 `wudao_changshenglu_dev_sandbox_backup_v1` 仅存在于 `cdkAndDiagnosticsSystem.ts` 与 `stage18_6b0_save_safety.test.ts`。 |

---

## 2. 发现的问题与建议修复（R1-ISSUE-05）

- **问题编号**：`R1-ISSUE-05`（**P2**）
- **源码证据**：
  1. `cdkAndDiagnosticsSystem.ts:268-280`：`saveSandboxBackup(state)` 在检测到 `existingRaw` 属于同 `sourceSaveId` 时，仅凭 `envCheck.envelope.sourceSaveId === state.saveId` 即提前返回 `{ ok: true }`，**未验证其 `payload` 是否能通过 `decryptSavePayload`**。若旧沙盒备份此前已损坏，`App.tsx:1718` 误以为备份成功而允许进入沙盒，退出时恢复失败。
  2. 同位置若发现的是**不同** `sourceSaveId` 的旧残留，当前策略直接覆盖之；虽保障了当前角色可备份，但无审计提示。
  3. `cdkAndDiagnosticsSystem.ts:336-344`：旧版明文兼容无加密 MAC 保护。
- **是否影响数据安全**：不影响正式存储键 `SAVE_STORAGE_KEY`，但可能导致同 `saveId` 损坏沙盒备份场景下进入沙盒误判备份有效（退出时需从磁盘原正式档重新载入或失去当次内存未保存变更）。
- **是否需要修复**：**建议修复（P2）**——在 `saveSandboxBackup` 返回复用成功前补充 `decryptSavePayload(envCheck.envelope.payload).ok` 与一致性检验。
