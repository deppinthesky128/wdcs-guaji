# Stage 18.7-R3｜`R2-HIST-01`（`stage18_3b3_2_r1_audit` `localStorage_unavailable`）独立只读分析

## 1. 现象与源码证据定位

- **失败测试**：[stage18_3b3_2_r1_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_audit.test.ts#L394-L406)（Subtest `R1-02 & R1-03: Unified MAX_SAFE_INTEGER level domain...`）
- **报错信息**：
  ```
  Expected values to be strictly equal:
  + 'localStorage_unavailable'
  - 'pet_level_exceeds_max_safe_domain'
  ```
- **直接原因（[saveSystem.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/saveSystem.ts#L1037-L1056)）**：
  1. `trySaveGameToStorage` 在 Stage 18.6-B0 单存档安全加固后，首行先调用 `getStorageOrNull()`；在 Node.js 22 测试运行器中，若该测试文件未注入 `globalThis.localStorage`，`getStorageOrNull()` 直接返回 `null`，函数提前返回 `{ ok: false, reason: 'localStorage_unavailable' }`（`L1041-L1045`）。
  2. 因此执行流根本未到达第 `1052–1056` 行的 `validatePetOwnedLevelsPersistence` 校验。

---

## 2. 五项专项分析回答（严格只读）

1. **测试是否依赖浏览器 `localStorage`？**—— 是。该子测试通过 `trySaveGameToStorage(unsanitizedSaveState)` 测持久化拦截路径，其函数执行依赖 `globalThis.localStorage` 存在且可写入。
2. **是否已有安全的测试 mock 或注入方式？**—— 有。同仓库其他存档安全测试（如 [stage18_6b0_save_safety.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_6b0_save_safety.test.ts) 与 [stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts#L420-L440)）均采用在独立 `test` 作用域内用 `try ... finally` 安装局部内存 `Storage` mock，用后还原 `prevStorage`，**无需污染全局环境或修改生产 B0 `getStorageOrNull` 安全校验**。
3. **为什么该测试在当前 Node 环境未完成兼容？**—— 在 `Stage 18.3-B3.2` 编写时，旧版 `trySaveGameToStorage` 先验证宠物等级溢界、再获取 `localStorage`；Stage 18.6-B0 引入单存档严格持久化锁时调整了检查优先级，但 `stage18_3b3_2_r1_audit.test.ts` 未补齐局部变量级 `localStorage` mock。
4. **是否与 R22–R28 Boss 突破机制相关？**—— **100% 无关**。既不涉及 `BossCategory`，也不受 R2 测试契约整改影响。
5. **是否需要独立阶段处理？**—— **建议单独作为测试环境兼容性修复单处理**（或纳入后期历史测试整理窗口），只需在 `stage18_3b3_2_r1_audit.test.ts` 该测试用例内局部 `try/finally` mock 内存 `Storage`，**严禁改动生产存档系统**或通过全局永久伪造 `localStorage` 绕过 B0 检查。
