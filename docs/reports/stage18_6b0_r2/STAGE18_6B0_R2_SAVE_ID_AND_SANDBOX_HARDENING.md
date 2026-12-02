# Stage 18.6-B0-R2｜R2-03 expectedSaveId 严格拒写与 R2-04 沙盒密文复用校验报告

- **实际基线 SHA**：`49fb9201f3ebbdb4ba87d5659b3810e000e8901c`
- **对应 R1 问题**：`R1-ISSUE-04`（P2）、`R1-ISSUE-05`（P2）
- **修改文件与 SHA-256**：
  - `src/game/systems/saveSystem.ts`（`25cc1907910af7ad0afdf6bfa6d9143269da92a783cc65ab4ada6c36b9613ee5`）：`guardedSaveGameToStorage`
  - `src/game/systems/cdkAndDiagnosticsSystem.ts`（`9e4528e73efb6df601929aceed596d59cb52b93c6da08a21158bf5a1fdd5a960`）：`inspectSandboxBackupRaw`、`hasSandboxBackup`、`saveSandboxBackup`、`restoreSandboxBackup`

## 1. R2-03：`expectedSaveId` Fail-Closed 加固（`saveSystem.ts`）

- **修改前问题**：`if (!context.allowSaveIdChange && context.expectedSaveId && state.saveId !== context.expectedSaveId)` 在 `loadStatus === 'VALID'` 但 `expectedSaveId` 为 `null` / `undefined` / 空串时跳过身份验证。
- **修改后行为**：当 `!context.allowSaveIdChange` 时，强制要求 `typeof context.expectedSaveId === 'string' && context.expectedSaveId.trim().length > 0` 且 `state.saveId === context.expectedSaveId`；任何缺失、`null`、`undefined`、空白串或不一致均返回 `{ ok: false, blockedByGuard: true, reason: 'guard_blocked_missing_expected_save_id' | 'guard_blocked_save_id_mismatch:...' }`。
- **测试矩阵验证**（`stage18_6b0_save_safety.test.ts` 用例 `9.1`, `9.4`, `R2-02`）：
  - `VALID + 正确 saveId` -> 写入成功；
  - `VALID + null` -> 拦截（`blockedByGuard: true`）；
  - `VALID + undefined` -> 拦截（`blockedByGuard: true`）；
  - `VALID + '   '` -> 拦截（`blockedByGuard: true`）；
  - `VALID + 错误 saveId` -> 拦截（`blockedByGuard: true`）；
  - 非 `VALID` 态 / 新档授权 / 导入授权 / 恢复授权均按约定受控流转。

## 2. R2-04：开发者沙盒备份复用严格校验（`cdkAndDiagnosticsSystem.ts`）

- **修改前问题**：`saveSandboxBackup` 在看到同 `sourceSaveId` 时未校对 `payload` 密文有效性即提前返回 `{ ok: true }`；不同 `sourceSaveId` 遗留备份则无阻拦覆写。
- **修改后行为**：
  1. 提取统一检验证明器 `inspectSandboxBackupRaw(raw)`：严格校对 `kind === 'wdcs_dev_sandbox_backup'`、`backupVersion === 2`、非空 `sourceSaveId`、`isEncryptedSaveToken(payload)`、`decryptSavePayload(payload)`（HMAC 验签）、`parseSaveJson(dec.plainJson)` 完整存档规范化，以及内层 `restored.saveId === envelope.sourceSaveId`。
  2. `saveSandboxBackup(state)`：
     - 若 `DEV_BACKUP_STORAGE_KEY` 为空：序列化加密写 v2 信封并执行回读验证（回读失配则清理并返回 `{ ok: false }`）。
     - 若键已存在且为同 `saveId` 合法 v2 信封或合法同 `saveId` 旧明文：全量验证通过方准复用 `{ ok: true }`；
     - 若为同 `saveId` 损坏密文/错误版本/解密失败/篡改内容/内外 ID 冲突或不同 `saveId` 既有备份：**严格 fail-closed 返回 `{ ok: false, reason }`，绝不静默复用且不覆盖已有键**（`App.tsx` 据此禁止进入沙盒并提示）。
  3. 仅兼容读取历史合法旧存档（仍过完整 `parseSaveJson` 验证，不含原始对象强转），绝不写入未加密旧格式。

- **验证用例结果**（`stage18_6b0_save_safety.test.ts` 用例 `9.6` 全部 10 个子步骤）：
  - 正常同 `saveId` 有效密文复用 PASS；
  - 同 `saveId` 密文/MAC 篡改拒绝复用 & 拒绝恢复 PASS；
  - 不同 `saveId` 冲突拒覆盖 & 拒跨档恢复 PASS；
  - 不支持信封版本 `backupVersion: 99` 拒绝 PASS；
  - 合法 MAC 包裹非法非存档 JSON 拒绝 PASS；
  - 合法 MAC 包裹不同内部 `saveId` 存档拒绝 PASS；
  - 畸形 JSON 不影响正式档正常读写 PASS；
  - 历史合法明文向后兼容迁移恢复 PASS。

## 3. 残余风险

- 仅存在一种场景需要知悉：若用户此前曾在旧会话强退留下未恢复的另一角色沙盒备份，`saveSandboxBackup` 会因防覆盖保护提示 `save_id_conflict` 并拒绝覆写，需通过退出原档沙盒或诊断清理后重进（有意为之的数据保护设计，避免静默覆盖唯一可用沙盒前备份）。
