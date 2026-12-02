# Stage 18.7-R2｜隔离完整回归与构建验证结果

## 1. 安全测试范围审查与执行环境

- 检查 `package.json` `"test"` 脚本及全仓 23 个 `.test.ts` 文件后确认：
  - **9 个零文件写入测试文件**可在主工作区安全直跑（`engine.test.ts`、`globalBalance.test.ts`、`stage18Audit.test.ts`、`stage18_3a.test.ts`、`stage18_3b1.test.ts`、`stage18_3b1_mod_realm_lock.test.ts`、`stage18_3b1_v2_1_r1_1_1.test.ts`、`stage18_5b.test.ts`、`stage18_6b0_save_safety.test.ts`）。
  - **14 个 CSV 写入类测试文件**会在运行时写盘覆写 `docs/reports/STAGE18_3*.csv`，严禁在主工作区运行。
- 因此本阶段在**主工作区**仅执行 `lint`、`build` 与上述 **9 套无写入测试**，并另外建立**完整隔离工作区副本 `/tmp/r2-isolated-after`**，在其中对全部 21 个测试套件执行了真实 `npm test`。测试完毕后已确认隔离区共改写了 17 个副本 CSV，并彻底删除了临时工作区，**主工作区未受任何污染**。

---

## 2. 本次实测结果明细（严格实测，未沿用历史数字）

| 执行环境 | 检查项 | Suites | Tests | PASS | FAIL | Cancelled / Skipped / Todo | 耗时 | 结果 |
|---|---|---|---|---|---|---|---|---|
| 主工作区 | `npm run lint` (`tsc --noEmit`) | — | — | — | 0 | — | — | **PASS** |
| 主工作区 | `npm run build` (`vite build`) | — | — | 1771 modules | 0 | — | `3.48s` | **PASS** |
| 主工作区 | 9 套无写入测试套件 | 1 | 304 | **304** | **0** | 0 / 0 / 0 | `25551.87 ms` | **PASS** |
| 隔离副本 | `stage18_3b3_5_r2_realm_breakthrough.test.ts` 整改前基线 | 0 | 4 | 1 (`B35-R2-02`) | 3 (`01, 03, 04`) | 0 / 0 / 0 | `3794.50 ms` | 参考对照 |
| 隔离副本 | `stage18_3b3_5_r2_realm_breakthrough.test.ts` **整改后单跑** | 0 | 4 | **3 (`B35-R2-01, 02, 03`)** | **1 (`B35-R2-04`)** | 0 / 0 / 0 | `2673.62 ms` | 目标断言全通 |
| 隔离副本 | `npm test`（`package.json` 全部 21 文件）**整改前** | 0 | 370 | 354 | 16 | 0 / 0 / 0 | `60735.31 ms` | 参考对照 |
| 隔离副本 | `npm test`（`package.json` 全部 21 文件）**整改后** | 0 | 370 | **356** | **14** | 0 / 0 / 0 | `72792.82 ms` | **FAIL（见下节归因）** |

---

## 3. 隔离全量 `npm test` 全部 14 项失败逐一归因

### 3.1 新发现阻塞机制兼容问题：`R2-NEW-01`（13 项失败，非本次 R2 整改引起，系 Stage 18.7 规则升级与 Stage 18.3 顺序推演器未适配所致）

由于 Stage 18.7 为 `R22 -> R23` 等高阶突破新增了“累计击杀 99 次真仙级等对应境界首领”前置条件，而历史自动化顺序推演器未执行 99 次刷榜，导致在 `R22 -> R23` 突破点提前退出循环（提示 `Breakthrough R22->R23 blocked: ["需累计击败 99 次真仙级首领"]`）：

1. [stage18_3b1_v2.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2.test.ts)（6 项）：`Tasks A & B`、`Task C`、`Task D`、`Task E`、`Tasks F & G`、`Tasks H & I` —— 全因调用 [stage18_3b1_v2_runner.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts#L1517) 停在 `R22` 产生级联失败。
2. [stage18_3b3_5_final_acceptance.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_final_acceptance.test.ts)（1 项）：`B35-PHASE5` —— 调用同上推演器，`blockedOrNotes.length === 2 !== 0`。
3. [stage18_3b3_5_r1_1_evidence_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts)（2 项）：`B35-R1.1-01`（`2 !== 0`）与 `B35-R1.1-02`（`441 !== 443` 受前序失败影响）。
4. [stage18_3b3_5_r1_real_progression.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts)（3 项）：`B35-R1-01`（受前面 `final_acceptance` 失败写空矩阵影响 `0 !== 72`）、`B35-R1-02`（自身推进在 `L902` 明确报错 `Genuine breakthrough R22->R23 blocked: 需累计击败 99 次真仙级首领`）、`B35-R1-03`（同上推演器 `2 !== 0`）。
5. [stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts#L654)（1 项）：`B35-R2-04` —— 同理在 `v2Run.blockedOrNotes.length`（新行号 `654`）处卡死在 `R22 -> R23`。

> [!NOTE]
> 为严守“不扩大范围清理历史推演框架、不改写 17 份 Stage 18.3 基准 CSV 数据账本”的 R2 红线，上述推演器尚未在 R2 擅自改写，作为新发现问题 `R2-NEW-01` 提交人工决策。

### 3.2 前期遗留环境差异：`R2-HIST-01`（1 项失败，与 R22–R28 机制完全无关）

- [stage18_3b3_2_r1_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_audit.test.ts#L402-L405)（`R1-02 & R1-03`）：在未 mock `globalThis.localStorage` 的 Node 环境下调用 `trySaveGameToStorage` 时，Stage 18.6-B0 引入的可用性前置检查先返回 `'localStorage_unavailable'`，导致期待 `'pet_level_exceeds_max_safe_domain'` 的历史断言失败。与本次 R2 整改及十分类机制无任何因果关系。
