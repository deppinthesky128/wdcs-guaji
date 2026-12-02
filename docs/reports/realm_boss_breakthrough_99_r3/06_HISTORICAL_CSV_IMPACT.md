# Stage 18.7-R3｜历史 Stage 18.3 CSV 与基准兼容性审计

> 约束声明：本报告全程只读，**未改写或删除**任何历史 `STAGE18_3*.csv`（全仓共 45 份，主工作区 SHA-256 全部 100% 保持完整）。

---

## 1. 全量 45 份 `STAGE18_3*.csv` 及隔离实测被改写 17 份 CSV 分类

在 R3 隔离全量运行 `npm test` 期间，共观察到 **17** 份 CSV 在副本中被测试运行器重新写盘。结合源码生成器分析，将 45 份历史 CSV 归为四类：

### 类型一：由 `stage18_3b1_v2_runner.ts` 或 `stage18_3b3_5` 推演直接生成且涉及 R22–R29 时间线（本次规则失效组，共 13 份，隔离测试中 12 份被改写/破坏）

| 文件名 | 生成测试来源 | 覆盖境界范围 | 本次新 99 杀门槛下结论有效性判断 |
|---|---|---|---|
| `STAGE18_3B1_V2_PROGRESSION_EVENTS.csv` | `stage18_3b1_v2.test.ts` (`v2_runner`) | R00–R28 | **已失效**：卡在 R22->R23（43/99），事件流截断 |
| `STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv` | `stage18_3b1_v2.test.ts` (`v2_runner`) | P0–P7 (R27–R28) | **已失效**：P0..P7 快照全停留在 `realmIndex = 22` |
| `STAGE18_3B1_V2_RESOURCE_LEDGER.csv` | `stage18_3b1_v2.test.ts` (`v2_runner`) | R00–R28 | **已失效**：后段资源统计缺失 |
| `STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv` | `stage18_3b1_v2.test.ts` (`v2_runner`) | P2 (R28) | **已失效**：B1-2 R28 装备锻造 `0/3` |
| `STAGE18_3B1_V2_BOSS_RESULTS.csv` | `stage18_3b1_v2.test.ts` (`v2_runner`) | Q1–Q10 | **已失效**：仅运行 Q1 即中止 |
| `STAGE18_3B1_V2_ONLINE_OFFLINE_OUTCOME_PARITY.csv` | `stage18_3b1_v2.test.ts` (`v2_runner`) | Q1–Q10 | **已失效**：仅 `1/10` |
| `STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv` | `stage18_3b1_v2.test.ts` (`v2_runner`) | R00–R28 | **已失效**：同上被截断 |
| `STAGE18_3B3_5_REALM_BUILD_MATRIX.csv` | `stage18_3b3_5_final_acceptance.test.ts` | R23–R29 | **隔离运行被写空（`0 !== 72`）**：R00–R21无关，R23–R28缺少99杀条件列，且被 R1 测试强制期望 72 原行 |
| `STAGE18_3B3_5_TEST_MATRIX.csv` | `stage18_3b3_5_final_acceptance.test.ts` | B35 验收汇总 | **已失效**：因 `B35-PHASE5` 失败记录 Fail 状态 |
| `STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv` | `stage18_3b3_5_r1_real_progression.test.ts` | R00–R29 | **已失效**：R1-02/R1-03 停在 R22（缺99杀模拟） |
| `STAGE18_3B3_5_R1_BUILD_MATRIX.csv` | `stage18_3b3_5_r1_real_progression.test.ts` | R23–R29 | **已失效**：同上导致衍生记录残缺 |
| `STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv` | `stage18_3b3_5_r1_real_progression.test.ts` | R00–R29 | **已失效（缺失 R22–R27 真仙~仙王 99 杀流水）**：行数仅 `441 !== 443` |
| `STAGE18_3B3_5_R2_REAL_KILL_LEDGER.csv` | `stage18_3b3_5_r2_realm_breakthrough.test.ts` | P7(R28)->R29 999x3 | **未写完整**：因前置调用旧 V2 Runner (`B35-R2-04`) 在 R22 失败，仅产出 0 条 R29 流水 |

*(注：另有 `STAGE18_3B3_5_PET_GROWTH_MATRIX.csv`, `STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.csv`, `STAGE18_3B3_5_R1_1_LEGITIMACY_MATRIX.csv` 因前置失败未执行到该行写入，在孤立测试期间保持原值未变。)*

### 类型二：仅因运行时基准时间戳/耗时波动而被重写的独立数值测试（测试本身仍 PASS 且有效，隔离中改写 5 份）

`STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv`、`STAGE18_3B3_1_PRECISION_PERF_RESULTS.csv`、`STAGE18_3B3_2_CATCHUP_PERF_RESULTS.csv`、`STAGE18_3B3_2_R1_1_SOLVER_BOUND_TESTS.csv`、`STAGE18_3B3_2_R1_ALGO_FEASIBILITY_BENCH.csv`（涵盖随机一致性与 BigInt 宠物数学解算性能，与 Boss 突破门槛无关；旧数据成立，重写只是因为测试脚本副作用自带导出）。

### 类型三：历史只读静态/独立数值基准 CSV（未在 `npm test` 中改写且历史结论成立，共 27 份）

包括 `STAGE18_3B_TTK_MATRIX.csv`、`STAGE18_3B_MATERIAL_DEPENDENCY.csv`、`STAGE18_3B1_EQUIPMENT_MATERIAL_FLOW.csv`、`STAGE18_3B1_R28_BOSS_MATRIX.csv`、`STAGE18_3B2*.csv`、`STAGE18_3B3_3*.csv`、`STAGE18_3B3_4*.csv` 及 `R1_1` 等静态基准：其中涉及 **R00–R21** 或单点 **BigInt 宠物算法** 者结论 100% 保持成立。

---

## 2. 回答 Section 8 八项关键问题与版本化保留建议

1. **是否需要删除或覆盖历史 CSV？—— 严禁删除/直接覆盖**。旧 CSV 真实记录了 Stage 18.3 / B-3-5 当时的游戏数值快照与验证结论，其原始 SHA-256 必须封存保留。
2. **哪些 CSV 的结论在新规则下不再覆盖完整流程？**—— 所有依赖从 `R00 -> R28` 自动破境的 13 份推演输出 CSV（类型一）。而只涉及 **R00–R21** 与单点数学公式（宠物 BigInt、装备依赖、TTK）的 CSV 未受本质影响。
3. **版本化保留方案（若用户批准后续重建基准）**：
   - 将 45 份现存 `docs/reports/STAGE18_3*.csv`（及本批 SHA-256 清单）归档/冻结为 **Stage 18.3–18.6 只读历史基线**（禁止现有单元测试继续在默认 `npm test` 中无条件覆写生产报告目录）。
   - 新一代兼容 R22–R28 99 杀与 R29 999×3 的新版推进基准（如采取方案 B 或 C），应输出至新目录 `docs/reports/benchmarks_stage18_7/` 或系统临时/构建目录（带明确版本号后缀 `_v2_boss99.csv`），并在文件头部记录推演器版本、规则版本（`Stage 18.7 R22-R28=99, R29=999x3`）、虚拟冷却成本参数及运行时间戳。
   - **如果不重写历史数据如何补足可信度？**—— 可通过方案 C：冻结历史 CSV 仅做只读结构/基准核查，另在独立测试中补全 `R22–R29` 分段真实合法推进实测，并在 R3/验收文档中附上历史 CSV 的版本效力说明即可。
