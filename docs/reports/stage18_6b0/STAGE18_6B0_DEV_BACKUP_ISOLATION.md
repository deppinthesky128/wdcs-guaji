# Stage 18.6-B0｜开发者沙盒备份安全与隔离加固报告（Dev Backup Isolation）

## 1. 改造前缺陷诊断

改造前 `src/game/systems/cdkAndDiagnosticsSystem.ts` 中的沙盒备份逻辑存在四项风险：
1. **全局单例明文存储**：`DEV_BACKUP_STORAGE_KEY`（`wudao_changshenglu_dev_sandbox_backup_v1`）直接以明文 JSON 存入 `localStorage`，未加密亦无 HMAC 防篡改。
2. **缺少 `sourceSaveId` 绑定校验**：不同存档之间残留的沙盒备份仅靠全局键值存在与否判重；既可能阻止新存档生成备份，也可能跨档恢复污染当前角色。
3. **危险的裸反序列化兜底**：`restoreSandboxBackup` 原逻辑为 `parseSaveJson(raw) ?? (JSON.parse(raw) as GameState)`——若备份损坏为任意非法对象，会绕过合法性校验直接强转为 `GameState` 返回。
4. **`App.tsx` 退出沙盒未传预期存档标识**：`handleEnterSandbox` / `handleExitSandbox` 未核对沙盒进入时的正式 `saveId` 归属。

## 2. 安全加固方案

### 2.1 `DevSandboxBackupEnvelope` v2 加密信封与 `sourceSaveId` 绑定（`cdkAndDiagnosticsSystem.ts`）

```ts
export interface DevSandboxBackupEnvelope {
  kind: 'wdcs_dev_sandbox_backup';
  backupVersion: 2;
  sourceSaveId: string;
  createdAt: number;
  payload: string; // encryptSavePayload(serializeGameStateToJson(state))
}
```

- **`saveSandboxBackup(state)`**：
  - 将正式态序列化并以 `WDCS1.` ChaCha20+HMAC 加密后封装为 v2 信封并绑定 `sourceSaveId: state.saveId`；写入后立即执行回读一致校验并返回 `{ ok, reason }`。
  - 若 `DEV_BACKUP_STORAGE_KEY` 中已存在同 `sourceSaveId` 的有效备份（重复点击进入沙盒场景），保持首次原备份不变；若存在的是其他 `sourceSaveId` 的陈旧残留或已损坏内容，则以当前正式 `state` 安全覆盖并锁定为当前 `state.saveId`。
- **`restoreSandboxBackup(expectedSaveId?: string)`**：
  - 支持读取新格式 v2 加密信封与历史明文/密文旧备份（向后兼容）。
  - 若携带 `expectedSaveId` 且信封/备份的 `sourceSaveId !== expectedSaveId`：**严格拒绝恢复并原样保留键值，不执行删除或覆盖**。
  - 对解密或旧版字符串统一只经由 `parseSaveJson` 执行完整字段与迁移校验；彻底删除危险的 `(JSON.parse(raw) as GameState)` 裸强转兜底。
  - 仅在解密、校验及 `sourceSaveId` 一致性全部通过后，才清理 `DEV_BACKUP_STORAGE_KEY` 并返回恢复状态。
- 新增只读检查辅助 `hasSandboxBackup(expectedSaveId?: string)` 与清理函数 `clearSandboxBackup()`。

### 2.2 沙盒与正式存档强隔离（`saveSystem.ts` / `App.tsx`）

- **读写路径零交叉**：`cdkAndDiagnosticsSystem.ts` 不引用 `SAVE_STORAGE_KEY`、`SAVE_BACKUP_STORAGE_KEY` 或 `SAVE_PRE_RECOVERY_BACKUP_KEY`；正式加载与备份恢复函数（`inspectAndLoadSaveFromStorage`、`inspectSaveBackup`、`recoverSaveFromBackup`）亦绝不读取 `DEV_BACKUP_STORAGE_KEY`。
- **`App.tsx` 沙盒守卫**：`handleEnterSandbox` 校验 `saveSandboxBackup` 返回成功后再切换 `isSandboxMode = true` 并记录 `sandboxOriginSaveIdRef`；`guardedSaveGameToStorage` 在 `isSandboxMode === true` 时熔断一切正式槽位写入；`handleExitSandbox` 传递目标 `saveId` 给 `restoreSandboxBackup` 完成精准归属恢复。

## 3. 验证结果

`src/game/stage18_6b0_save_safety.test.ts` 第 `9.6` 项验证：
- 加密信封不包含明文角色名，包含 `"kind":"wdcs_dev_sandbox_backup"` 与 `"sourceSaveId"`。
- 跨存档 ID 恢复被拦截（返回 `null`）且不破坏任何键；篡改或构造任意非存档对象被彻底拒绝且不影响 `SAVE_STORAGE_KEY` 正常读取；匹配 `saveId` 与合法历史明文旧备份均可安全恢复。
