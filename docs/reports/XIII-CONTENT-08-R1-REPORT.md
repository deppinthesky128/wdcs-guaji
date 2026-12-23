# 《武道长生录》第十三卷·Stage XIII-CONTENT-08-R1 复验报告

> **阶段名称**：Stage XIII-CONTENT-08-R1 — 第十三卷终局成长、战斗平衡、双结局及主线任务完整性复验  
> **正式授权**：`GPTVerdict = CONDITIONAL_ACCEPTANCE` · `AuthorizedScope = CONTENT_08_R1_ONLY`  
> **处理范围**：仅关闭 `D83～D90`（`WP-00`～`WP-14`），不重建已合法完成内容，不启动 `CONTENT-09`、`CONTENT-10` 与 `FINAL`  
> **全局状态声明**：`v13RuntimeVerified = false` · `fourLayerClosedLoopPassed = false` · `fullEightChapterContinuousPureUiPlaythroughStatus = PENDING_FINAL_ACCEPTANCE`

---

## 1. Git 固定基线与范围边界

| 项目 | 固定值 |
| --- | --- |
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 固定父分支 | `origin/test/xiii-content-08` |
| 固定父 Commit | `8fea9be80fa4038c7516f28f84c49622fb47636b` |
| 固定父 Tree | `655dc7392028ea851aaa92426e00e757a3d929d1` |
| 生产基线 | `cdd3e45d1823ddfdbcb846e757aca241f2489aa6` |
| 本阶段工作分支 | `test/xiii-content-08-r1` |
| 历史冻结资产与 `content-08` 报告/审计 | 零改动、完整保留 |
| 未授权范围封锁 | 8 张隐藏地图（`XIII-H01..H08`）封锁；6 个重构世界（`RW01..RW06`）未激活；`eternal_longevity` 隐藏结局封锁 |

---

## 2. WP-00 历史失败证据复现与根因定位

在保留 `docs/audits/volume13/content-08/` 原始失败证据不动的前提下，已完整复现全部 5 项历史冲突（详见 `docs/audits/volume13/content-08-r1/wp00-failure-reproduction.json`）：

1. **D83（`three-playthrough-results.json` & `ending-eligibility-and-selection-results.json`）**：历史脚本调用 `runThroughCh8` 时漏传第 3 参数 `'A'`，导致 `if (route === 'A')` 落入 `else`（执行了 FB01 与真结局），而顶层 `allPassed`/`passed` 仍被硬编码为 `true`。
2. **D84（`browser-playthrough-results.json`）**：T12 突破前严格遵循 `WH=16/TM=40`（消耗 `8/34`，余 `8/6`）；浏览器中超脱印记 `6 → 12 → 16` 来源于 T12 后冻结的终局奖励（FB01 首通 `+6`、`transcend_all_worlds` 结局 `+4`；`eternal_guardian` 结局 `+2` 形成 `6 → 8`），此前缺少四阶段守恒对账。
3. **D85（`t12-atomic-breakthrough-verification.json`）**：历史审计脚本读取了不存在的嵌套道果路径，导致 `daoFruitAfter === 300` 失败。
4. **D86/D87（`ch8-combat-telemetry.json`）**：`RB22`/`RB23` 生命值偏低（TTK 22.6s / 20.4s，`activeCombatSec = 1.4s`），常规怪未纳入遥测（`regularMonsterCount = 0`）；`buildCh8Fb01CombatProfile` 中 `2.4 * hostAtkFactor` 放大过度。
5. **D88（`browser-playthrough-results.json`）**：`V13WorldsAtlasPage.tsx` 缺少 `CH8_MAIN_QUESTS` 交互按钮导致浏览器主线 `0/8`，`stage_xiii_content_08_runner.ts` 仅在 Route B 推进主线，且 `ch8Engine.ts` 的 `P05_S2_DONE` 未兼容已升至 `S3` 的证明状态。

---

## 3. 最小化生产代码修复清单

- `src/game/volume13/content/ch8/ch8CombatData.ts`：校准 `RB22`（`62,000,000`）、`RB23`（`125,000,000`）、`RB24`（`155,000,000`）与 15 种常规怪 `M106..M120` 血量参数。
- `src/game/volume13/content/ch8/ch8Engine.ts`：修复 `P05_S2_DONE`（允许 `S2 || S3`），校准 `buildCh8Fb01CombatProfile` 档位与宿主攻防系数使 6 官方流派 × G6/G7 全部落入 `420..660s`。
- `src/components/volume13/pages/V13WorldsAtlasPage.tsx`：补充 `data-testid="v13-ch8-main-quests"` 及 `CH8-MQ-01..08` 正式主线推进按钮，并统一 `万古守望者 / 万古长生` 规范名称。
- `src/game/stage_xiii_content_08_runner.ts`：强制校验 `route` 参数（非法/缺省直接抛错），在 Route A/B/C 三条路线完整接入 `8/8` 正式主线且严守 Route A 零 FB01/Q12/E072/超脱真经依赖。
- `src/game/volume13/validation/v13Content08R1AcceptanceAggregator.ts`（经 `src/game/volume13/index.ts` 导出）：实现全局失败闭环验收聚合器 `evaluateContent08R1GlobalAcceptance`，严禁手工置 `true`，任一必选子项为 `false`/`null`/`undefined`/越界即整体失败。
- `src/game/stage_xiii_content_08_r1.test.ts`（纳入 `package.json` `test:v13-gates`）：新增 **112 项**专项门禁测试，覆盖 D83–D90 全部正向与负向对照。

---

## 4. D83～D90 逐项复验结果

| 缺陷项 | 核心复验指标 | 实测结果 | 审计证据 |
| --- | --- | --- | --- |
| **D83** | Route A 独立守望者路线（不打 FB01、无 Q12/E072/超脱真经）+ Route B 真结局 + Route C 独立回收 | Route A：`T12/Q11/300/eternal_guardian/0 FB01/8/8 MQ/WH8/TM8`；Route B：`T12/Q12/300/transcend_all_worlds/FB01/48节点/8/8 MQ/WH8/TM16`；Route C 独立通过；`eternal_longevity` 封锁 | `three-playthrough-results.json`、`ending-eligibility-and-selection-results.json`、`guardian-route-save-diff.json` |
| **D84** | 四阶段经济守恒与 D15 可选账本 | Ch7 期末 `WH8/TM16` → T12 前权威总供 `WH16/TM40`（强制消耗 `8/34`）→ T12 后三路线一致 `WH8/TM6` → FB01 首通 `+6 TM`（`12`）→ 守望者 `+2 TM`（`8`）/ 真结局 `+4 TM`（`16`）；前缀零负值；D15 `97/159` 对齐 | `world-heart-source-reconciliation.json`、`transcend-mark-source-reconciliation.json`、`four-phase-economy-conservation.json`、`terminal-resource-prefix-simulation.csv`、`terminal-resource-source-ledger.csv` |
| **D85** | T12 原子突破与 14 项负向对照 | `ritual 7/7`、`T12/Q11`、`daoFruitAfter = 300`、`7×S3`、`WH=8/TM=6`、`REALMS.length = 30`（无 T13/R30/R31）；14/14 负向对照全过 | `t12-atomic-breakthrough-verification.json` |
| **D86** | FB01 五阶段 6 官方流派 × G6/G7 + 16 项故障对照 | 12/12 场在线战斗全部 5 阶段通关，耗时 **`464s ~ 620s`**（严格落入 `420..660s`）；16/16 故障/离线/非 XIII-31/写盘异常负向对照全过 | `fb01-five-phase-and-builds-results.json`、`fb01-p5-energy-and-lifecycle-results.json`、`fb01-fault-negative-controls.json`、`combat-matrix-2562-results.json` |
| **D87** | RB22/RB23/RB24 + 15 种常规怪 × 3 档位（54 场真实战斗） | 9 场区域 Boss 战斗 TTK **`29.4s ~ 51.5s`**（目标 `25..75s`），最小 `activeCombatSec = 12.4s`（`>= 10s`）；45 场常规怪战斗 TTK **`2.0s ~ 5.4s`**（目标 `2..24s`），`regularMonsterCount = 15` | `ch8-combat-telemetry.json` |
| **D88** | 第八篇 8/8 正式主线推进（三路线 + 浏览器桌面/移动端） | Route A/B/C 全部 `8/8`；Chromium Desktop 1440×900 & Mobile 390×844 守望者与真结局 4 条完整流程全部达到 `主线 8/8` 且刷新持久 | `main-quest-progression-verification.json`、`browser-playthrough-results.json` |
| **D89** | 全局验收聚合器与 21 项负向对照 | 实跑聚合结果 `allPassed = true`（`16/16` 全过）；21/21 负向对照全过，任一子项失真立即置 `false` | `global-acceptance-aggregator-results.json`、`acceptance-result.json` |
| **D90** | 构建、TS、全量回归、移动端历史 UI 与 6 视口响应式 | 全部通过；桌面/移动端 4 流程 + 历史移动端 6 页签 + 6 视口零横向溢出、零控制台/页面错误，产出 29 张真实截图 | `browser-playthrough-results.json`、`historical-mobile-ui-regression.json`、`responsive-five-viewport-results.json`、`browser-screenshots-manifest.json` |

---

## 5. 构建与全量回归汇总

| 检查项 | 命令 | 结果 |
| --- | --- | --- |
| 生产构建 | `npm run build` | **PASS**（`2005 modules`） |
| TypeScript 类型检查 | `npx tsc --noEmit` | **PASS**（总计 `147` 项历史基线错误，第十三卷源码新增错误 `0`） |
| 第十三卷全部门禁 | `npm run test:v13-gates` | **1,686 / 1,686 PASS**（含新增 `112` 项 R1 门禁） |
| 存档安全回归 | `npm run test:save-safety` | **17 / 17 PASS** |
| 历史基线回归 | `npm run test:historical-baselines` | **1 / 1 PASS** |
| 第十二卷封版前检 | `node --import tsx --test src/game/stage_xii_closure_precheck.test.ts` | **6 / 6 PASS** |
| 当前门禁全量 | `npm run test:current-gates` | **281 / 300**（严格持平基线） |
| 全量 `npm test` | `npm test` | **368 / 405**（严格持平基线） |

---

## 6. 交付资产清点

- **审计目录**：`docs/audits/volume13/content-08-r1/`
  - 顶层规范审计文件：**36 份**（含 `acceptance-result.json`、`risk-register.json`、`artifact-manifest.json` 等）
  - 独立可复现存档：`saves/` 下 **6 份**（覆盖 Ch7 期末继承、T11、T12/Q11、Route A 守望者、Route B 真结局、Route C 回收）
  - 真实浏览器截图：`screenshots/` 下 **29 张**
  - 资产清单：`artifact-manifest.json` 登记 **70 份**非自身文件 SHA-256（`selfHashExcluded = true`）
- **正式报告**：`docs/reports/XIII-CONTENT-08-R1-REPORT.md`

本阶段严格限定在 `CONTENT_08_R1_ONLY`，现已满足提交至 `origin/test/xiii-content-08-r1` 并移交总策划验收的条件。
