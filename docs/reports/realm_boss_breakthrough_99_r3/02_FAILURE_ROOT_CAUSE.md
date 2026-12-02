# Stage 18.7-R3｜13 项测试失败逐项取证与归因分类

> 证据来源：R3 在完全隔离副本 `/tmp/r3-isolated-audit` 实测执行 `npm test`（`370 tests -> 356 pass / 14 fail`，耗时 `64404.36 ms`）+ 只读 `tsx` 诊断探针实测 `runStage18_3b1_V2RealProgression` 停机快照。

---

## 1. 失败分布动态核实

| 测试文件 | 本次 R3 实测失败数 | 归属类别（§4.3） | 与 Stage 18.7 99 杀机制关系 |
|---|---:|---|---|
| [stage18_3b1_v2.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2.test.ts) | 6 | **A**（4 项直接 / 2 项前置级联） | 由 `runStage18_3b1_V2RealProgression` 未在 R22 击杀至 99 次所致 |
| [stage18_3b3_5_final_acceptance.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_final_acceptance.test.ts) | 1 | **A** | 同上，调用 `runStage18_3b1_V2RealProgression` 停留在 R22 |
| [stage18_3b3_5_r1_1_evidence_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_1_evidence_audit.test.ts) | 2 | **A** + **F** | `R1.1-01` 为 **A**；`R1.1-02` 为 **F**（前序套件写残 CSV 账本导致行数 `441 !== 443`） |
| [stage18_3b3_5_r1_real_progression.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r1_real_progression.test.ts) | 3 | **A** + **F** | `R1-02`/`R1-03` 为 **A**；`R1-01` 为 **F**（`STAGE18_3B3_5_REALM_BUILD_MATRIX.csv` 被前序失败写残为 `0 !== 72`） |
| [stage18_3b3_5_r2_realm_breakthrough.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_5_r2_realm_breakthrough.test.ts) | 1 | **A** | `B35-R2-04` 调用同上推演器停在 R22 |
| **小计（`R2-NEW-01`）** | **13** | **A (11) / F (2 CSV 级联)** | **0 项为生产死锁或类别 G 缺陷** |
| [stage18_3b3_2_r1_audit.test.ts](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b3_2_r1_audit.test.ts) | 1 | **F**（既有测试环境问题 `R2-HIST-01`） | 完全无关（详见 `07_R2_HIST_LOCALSTORAGE.md`） |

---

## 2. 13 项失败逐项取证表

探针实测 `runStage18_3b1_V2RealProgression` 停机时刻通用状态快照：`realmIndex = 22`、`level = 965`、`bossCategoryKills.zhenxian = 43`（其余 9 分类为 `0`）、`blockedOrNotes = ['Breakthrough R22->R23 blocked: ["需累计击败 99 次真仙级首领"]', 'Q-Boss end_quasidi_1 FAILED in online combat at 0s']`。

| # | 测试名 & 位置 | 首次失败调用 & 条件 | 失败时境界 / `zhenxian` 击杀 | 预期 vs 实际行为 | 分类 | 是否99杀机制引起 / 是否有更早历史问题 |
|---|---|---|---|---|---|---|
| 1 | `Tasks A & B` (`stage18_3b1_v2.test.ts:1:1789`) | `fullRun.r27Eligibility.r27Legal === true` | R22 / `43` | 预期推演至 P0 (R27) `r27Legal: true`；实际因 R22->R23 被拦，停在 `realmIndex = 22` 致 `r27Legal: false` | **A** | 是；无更早问题（`budget=4296, leaked=0`） |
| 2 | `Task C` (`stage18_3b1_v2.test.ts:1:2581`) | `fullRun.blockedOrNotes.length === 0` (`attemptRealmBreakthrough` R22->R23) | R22 / `43` | 预期零阻断推演至 P1 (R28)；实际触发 `checkBreakthroughRequirements` 被 `"需累计击败 99 次真仙级首领"` 拦截后级联 Q-Boss 败北 (`2 !== 0`) | **A** | 是；无更早问题 |
| 3 | `Task D` (`stage18_3b1_v2.test.ts:1:3649`) | `fullRun.stages.P2.sect.currentSectId === 'sect_taixu_immortal'` | R22 / `43` | 预期 P2 加入仙门（需较高境界与推进）；实际因 P1 停在 R22 导致未入仙门 (`null`) | **A** | 是（级联自 #2） |
| 4 | `Task E` (`stage18_3b1_v2.test.ts:1:4897`) | `fullRun.craftedB12Count === 3` | R22 / `43` | 预期于 P2 (R28) 锻造 3 件 R28 装备；实际停在 R22 锻造数为 `0` | **A** | 是（级联自 #2） |
| 5 | `Tasks F & G` (`stage18_3b1_v2.test.ts:1:5932`) | `qPassedCount === 10` | R22 / `43` | 预期 P7 连胜 10 位准仙帝；实际 R22 战力直面 `end_quasidi_1` 战败中断 (`1 !== 10` 行计数) | **A** | 是（级联自 #2） |
| 6 | `Tasks H & I` (`stage18_3b1_v2.test.ts:1:7038`) | `parityRows.length === 10` | R22 / `43` | 预期输出 10 个 Q-Boss 在线/离线对照；实际仅测完 Q1 即退出 (`1 !== 10`) | **A** | 是（级联自 #2） |
| 7 | `B35-PHASE5` (`stage18_3b3_5_final_acceptance.test.ts:1:23054`) | `assert.equal(v2Run.blockedOrNotes.length, 0)` | R22 / `43` | 同 #2，`v2Run` 停在 R22，`blockedOrNotes.length === 2` | **A** | 是；连带导致该测试未能写完后续全量矩阵 |
| 8 | `B35-R1.1-01` (`stage18_3b3_5_r1_1_evidence_audit.test.ts:88`) | `assert.equal(v2Run.blockedOrNotes.length, 0)` | R22 / `43` | 同 #2，`v2Run` 在 `L1517` 停在 R22 (`2 !== 0`) | **A** | 是 |
| 9 | `B35-R1.1-02` (`stage18_3b3_5_r1_1_evidence_audit.test.ts:288`) | 对比 `STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv` 与 `R1_LEGITIMACY_MATRIX.csv` 行数 | 静态读 CSV（无角色） | 预期从 R1 遗留 ledger 行数 `443` 一致；实际前序测试写入残缺 CSV 导致 `441 !== 443` | **F** | 由 #10/#12 等测试失败半途写出残缺 CSV 引发的测试顺序耦合 |
| 10 | `B35-R1-01` (`stage18_3b3_5_r1_real_progression.test.ts:572`) | 校验 `STAGE18_3B3_5_REALM_BUILD_MATRIX.csv` 基础 72 行 | 静态读 CSV（无角色） | 预期存在 72 行基准；实际 #7 (`final_acceptance.test.ts`) 早期写空矩阵为 `0 !== 72` | **F** | 历史 CSV 单文件读写共享耦合问题 |
| 11 | `B35-R1-02` (`stage18_3b3_5_r1_real_progression.test.ts:902`) | `attemptRealmBreakthrough(state, rng)`（独立真游推演 R00->R27） | R22 / 仅顺手试炼1次 | 预期真游连破至 R27；实际 R22->R23 被合法拦截：`Genuine breakthrough R22->R23 blocked: 需累计击败 99 次真仙级首领` | **A** | 是（独立推进循环同样只打 1 次试炼Boss，未刷 99 次） |
| 12 | `B35-R1-03` (`stage18_3b3_5_r1_real_progression.test.ts:1011`) | `assert.equal(v2Run.blockedOrNotes.length, 0)` | R22 / `43` | 同 #2 (`2 !== 0`) | **A** | 是 |
| 13 | `B35-R2-04` (`stage18_3b3_5_r2_realm_breakthrough.test.ts:654`) | `assert.equal(v2Run.blockedOrNotes.length, 0)` | R22 / `43` | 同 #2 (`2 !== 0`)，导致未能进入后续 P7->R29 `999x3` 推演 | **A** | 是（已在 R2 报告中记作 `R2-NEW-01`） |

---

## 3. 归因总结

- 13 项失败中：**11 项直接属于类别 A（旧推演器未按新规则累计 99 次真仙击杀即尝试破境并触发级联败北），2 项属于类别 F（前序测试失败导致共享历史 CSV 被写残引发断言行号错位）**。
- **类别 B / C / D / E / G 均为 0 项**：分类解析、击杀计数、Boss 可达性、冷却、离线结算及存档迁移无任何故障。
