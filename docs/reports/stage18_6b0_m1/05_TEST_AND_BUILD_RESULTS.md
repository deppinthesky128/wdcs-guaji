# Stage 18.6-B0-M1｜测试与构建验证结果

## 1. 测试范围与 CSV 保护说明

执行前检索确认 14 个历史测试文件包含 `writeFile` 或 `.csv` 写入行为（已按保护条例严格跳过），其余 9 个零 CSV 覆写测试套件确认安全后分阶段完整执行：
1. `src/game/engine.test.ts`
2. `src/game/globalBalance.test.ts`
3. `src/game/stage18_3a.test.ts`
4. `src/game/stage18_3b1.test.ts`
5. `src/game/stage18_3b1_mod_realm_lock.test.ts`
6. `src/game/stage18_3b1_v2_1_r1_1_1.test.ts`
7. `src/game/stage18_5b.test.ts`
8. `src/game/stage18_6b0_save_safety.test.ts`
9. `src/game/stage18Audit.test.ts`

---

## 2. 阶段一：源码分支提交后验证（`feature/stage18-6b0-save-safety` @ `0f886fa`）

- **`npm run lint`（`tsc --noEmit`）**：PASS（exit 0）。
- **`npm run build`（`vite build`）**：PASS（exit 0，1770 modules，耗时 `2.33s`，产物 `dist/assets/index-DU4yzFbR.js` 等构建成功）。
- **专项测试 `node --import tsx --test src/game/stage18_6b0_save_safety.test.ts`**：`# tests 9 / # suites 1 / # pass 9 / # fail 0 / # cancelled 0 / # skipped 0`（耗时 `2376.33 ms`）。
- **9 套非 CSV 安全回归套件合并执行**：`# tests 299 / # suites 1 / # pass 299 / # fail 0 / # cancelled 0 / # skipped 0`（291 顶层条目，耗时 `19821.13 ms`）。

---

## 3. 阶段二：合入 `main` 后最终回归（`main` @ `1b8d234`）

- **`npm run lint`（`tsc --noEmit`）**：PASS（exit 0）。
- **`npm run build`（`vite build`）**：PASS（exit 0，1770 modules，耗时 `2.14s`）。
- **专项测试 `node --import tsx --test src/game/stage18_6b0_save_safety.test.ts`**：`# tests 9 / # suites 1 / # pass 9 / # fail 0 / # cancelled 0 / # skipped 0`（耗时 `1081.18 ms`）。
- **9 套非 CSV 安全回归套件合并执行**：`# tests 299 / # suites 1 / # pass 299 / # fail 0 / # cancelled 0 / # skipped 0`（291 顶层条目，耗时 `18248.29 ms`）。

所有安全关键机制（只读检视、损坏存档熔断、统一经由 `guardedSaveGameToStorage` 写入、重置事务快照与回滚、`lastConfirmedSaveRef` 状态同步、`expectedSaveId` fail-closed、沙盒备份密文复用校验、异常诊断导出、Enter/Space 对齐、原版兼容性、Mod 境界冻结及宠物 BigInt 序列化）均回归通过，未引入任何六槽位开发代码。
