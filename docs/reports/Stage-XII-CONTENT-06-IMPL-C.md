# Stage XII-CONTENT-06-IMPL-C 阶段交付与核验报告

## 1. 阶段结论与双提交基线

- **最终裁决**：`PASS_WITH_ANCHORS`（IMPL-C 全部核心玩法、原子事务、三世真实证据链、铜棺只读准备快照、极简可用 UI 与 R1 冻结勘误均已完成并验证；保留对历史未修改阶段门禁测试的预期演进差异说明与 SSR 静态渲染边界声明）
- **目标仓库与分支**：`deppinthesky128/wdcs-guaji` · `test/xii-content-06-impl-c`
- **固定父提交 / Tree**：`69f48f45c2f2bc0ba36131928503b4d66bbadacb` / `5d95239a1433922e92147fefc6930f74a8db44f7`
- **受保护 `main` 基线**：`c795116671eca35e4986c8c38813f89dac7d8079`（全程未触碰、未合并、未建 PR、未强推）
- **Commit 1（R1 冻结经济勘误）**：
  - Commit SHA：`b6f759541ed6865f77f999f0a39763a380d4a136`
  - Tree SHA：`16909df920f197f49423a9743b41b0f77f23f880`
  - 关联报告：`docs/reports/Stage-XII-CONTENT-06-FROZEN-CONFIG-01-R1.md`
  - 校验证据：`docs/design/volume12/content06/amendments/03-material-economy-validation-r1.json`（SHA-256：`bfc194c6a1a70fe4cfcba429851130df82a0a31cd716f957c71410ee3c1c7c02`，160,000 次真实 `settleV12C06CombatVictory` 生产结算样本 + 5-seed 面板矩阵）
- **Commit 2（本阶段 IMPL-C 正式实施）**：`feat(v12): implement content06 material exchange and three-era preparation`

## 2. 模块开关与阶段边界守卫（WP-C00 ~ WP-C02）

- `V12_C06_MODULE_WIRING` 严格维持 **7 `true` / 5 `false`**：
  - **已开启（7）**：`foundationAndSave`、`mapAndStory`、`purificationIdle`、`purificationBattle`、`regionBoss`、`materialExchange`、`threeEraInvestigation`
  - **保持关闭（5）**：`copperCoffinChallenge`、`terminalEquipment`、`beyondPillCap`、`achievementBackfill`、`ui`
- `REALMS.length === 30` 保持不变；C06 100,000 点一次性预算分区中铜棺 24,000 点与成就 10,000 点（合计 34,000 点）保持封存未提前发放。
- 严格未修改原 40 份冻结配置、121 份上游设计资产、C04/C05 冻结配置、历史测试与 IMPL-B 报告。

## 3. 万道归源终局材料转换与原子资源事务（WP-C03 ~ WP-C13）

- **6 条配方严格对齐 `21-origin-refinement-recipe-config.json`**：
  - 3 条主链单向合成：`rec_c06_essence_to_shard`（5:1）、`rec_c06_shard_to_law`（4:1）、`rec_c06_law_to_wandao`（4:1）
  - 3 条历史材料可选兑换：`rec_c06_legacy_residue_to_essence`（1:10）、`rec_c06_legacy_ash_to_shard`（5:1）、`rec_c06_legacy_spark_to_wandao`（10:1）
- **DAG 零套利校验**：`verifyV12C06OriginRefinementGraphAcyclic()` 证明全图无环（`acyclic: true`、`zeroArbitrage: true`、`recipeCount: 6`、`protectedItemZeroTouch: true`）。
- **单入口原子事务 (`executeV12C06OriginRefinement`)**：
  - 支持 `1 / 10 / 100 / custom / max` 五种批量模式，预览与执行 100% 数值一致；非法输入（`NaN` / `Infinity` / 浮点 / `<= 0` / 整数溢出 / 未知配方）全部 fail-closed 且零背包变更。
  - **事务幂等**：`txId` 写入 `volume12.c06.refinementTxHistory`（上限 200 条），重放同 `txId` 返回 `IDEMPOTENT_REPLAY` 且零重复扣减/发放。
  - **满包腾槽原子性与回滚**：满包时若输入整组扣尽腾出 1 格或产出已在包内堆叠则原子成功；否则返回 `INVENTORY_FULL_ROLLBACK` 并保持背包零变化。
  - **永久保护锁**：`item_v12_netherworld_broken_seal` 列入 `V12_C06_PERMANENTLY_PROTECTED_ITEM_IDS`，禁止被任何兑换配方消耗。
  - **隔离边界**：坏结局/非真结局、战斗中（`COMBAT_ACTIVITY_FORBIDDEN`）、离线来源（`OFFLINE_FORBIDDEN`）、未启用 `perfect_zhetian` Mod（`MOD_DISABLED`）均 fail-closed。

## 4. 三世溯源实证、只读准备快照与锚点闭环（WP-C14 ~ WP-C23）

- **关闭 `C06-IB-A05`**：由 Commit 1（`v12.c06.frozen.1.0.1`）关闭，状态 `CLOSED_BY_FROZEN_AMENDMENT_R1`（`EX-01~04` 战斗时薪 85/70/60/50、纯伯努利 0/1 掉落、挂机 20/15/12/10 不变）。
- **关闭 `C06-I0-A01` 三世证据子项**：`threeEraProofs` 改为仅由真实证据链派生（`past/present/future` 要求对应地图访问 + 终末探索节点 + 主线任务 + 4 阶机关全部完成；`convergence` 要求 `EX-Q07` + `EX-05` + 三世剧情完成），直接伪造孤立布尔值会被 `reconcileV12C06SaveNormalization` 强制清零。
- **修复跨槽位读档时序缺陷**：在 `sanitizeV12C06State` 中仅当调用方传入真实 `ctx.defeatedBosses` 上下文时才校验 `boss_defeat` 任务目标，避免 `migrateGameState` 第一阶段误清 `EX-Q02~Q08`，并由随后的 `reconcileV12C06SaveNormalization` 以完整 `state.defeatedBosses` 严格复核。
- **关闭 `C06-IB-A06`**：在 IMPL-C 中解耦 `EX-Q08` 剧情与到达 `EX-B01`（`map_v12_c06_exb01_copper_coffin_arena`）的完成条件，所有 `3! = 6` 种 `EX-Q04/05/06 -> EX-Q07 -> EX-Q08` 排列均可闭环完成，且绝不伪造任何 `copperCoffin.tierFirstCleared` 记录或发放铜棺 24,000 点奖励。
- **三世倍率与不可变准备快照**：`computeV12C06ThreeEraMultipliers` 覆盖全部 `2^4 = 16` 种组合掩码（`0..15`），严格使用相对乘区（`0.75 / 0.75 / 0.80 / 0.85`）；`buildV12C06CopperCoffinPrepSnapshot` 生成深度冻结快照并附带 FNV-1a 签名，`validateV12C06CopperCoffinPrepSnapshot` 检出任何倍率或签名篡改。
- **无冠甲 + 无古地府 5-seed 路线**：在 `D5` 面板 5 组种子下均完整通关主链材料升级、四项三世实证、`EX-Q08` 与有效准备快照（`combinationMask === 15`）。

## 5. 极简可用 UI 与核验声明（WP-C24 ~ WP-C26）

- 在 `Volume12C06StoryPanel.tsx`、`Volume12View.tsx` 与 `App.tsx` 中新增极简可用 **「万道归源 (6配方)」** 与 **「三世调查与准备」** 子页签及 `onExecuteC06Refinement` 回调，并更新后续阶段关闭模块提示（显式标注 IMPL-D / IMPL-E 仍保持关闭）。
- **UI 验证边界声明**：本次 UI 验证通过 `react-dom/server` `renderToStaticMarkup` 完成静态 SSR 标记核验（确认双子页签、6 条配方测试 ID、永久保护锁提示、组合掩码与快照签名均正确渲染），**未执行真实浏览器交互测试**，不将其标注为真实浏览器验证。

## 6. 测试、构建与历史阶段门禁差异说明

- `src/game/stage_xii_content_06_impl_c.test.ts`：**9/9 PASS**（静态 `assert.*` 160 条，循环展开后有效运行时断言 > 450 条）
- `src/game/stage_xii_content_06_material_economy_r1.test.ts`：**5/5 PASS**
- `src/game/stage_xii_content_06_impl_b.test.ts`（历史只读测试，禁止修改）：**8/10 PASS**；仅有的 2 处失败为 IMPL-C 预期阶段演进差异：
  1. `WP-B01/B02`（第 305 行）：历史测试断言 `materialExchange === false`，IMPL-C 已按任务书正式开启为 `true`。
  2. `WP-B14/B15`（第 789 行）：历史测试断言 `EX-Q08` 受 `copperCoffinChallenge` 阻断，IMPL-C 已按 `C06-IB-A06` 正式解耦放行。
- `npm run build`（`vite build`）：**PASS**；`tsc --noEmit` 在本次全部新增/修改文件上 **0 错误**（仅余未修改的历史 `stage_xii_content_06_impl_b.test.ts` 既有类型告警）。
- **重生间隔勘误留痕**：R1 勘误保持 `02-material-drop-authority-r1.json` 与 `15-residual-enemy-registry.json` 的精确 `respawnSec` 一致性，无修改敌人战斗属性或区域首领数值。
