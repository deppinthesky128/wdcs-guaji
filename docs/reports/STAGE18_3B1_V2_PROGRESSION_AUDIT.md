# Stage 18.3-B-1-V2 真实成长事件链审计报告（Progression Audit）

## 一、审计范围与方法

本报告逐阶段审计 [`runStage18_3b1_V2RealProgression`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/stage18_3b1_v2_runner.ts) 的完整运行事件流（`EV_0001`–`EV_9655`，共 **9,655** 条事件与 **21,146** 条资源台账记录），核对每一环节调用的正式系统入口、资源来源、前向防泄漏门禁以及状态哈希迁移。

---

## 二、阶段-系统入口与事件链核对

### 2.1 `PRE_P0 -> P0`（R00–R27 原版合法毕业基线）
- **起点构建**：通过 `createInitialGameState()` 从 `R00` 起步（确定性 `Date.now` + `Mulberry32` RNG），经由 `startCombatActivity`/`tickCombat`、`offlineSystem.calculateAndApplyOfflineProgress`、`startGatheringActivity`、`startCraftingActivity`、`attemptRealmBreakthrough` 逐境突破至 `R27:仙王`。
- **R26->R27 合法战力构建**：在 `R25+` 阶段完成原版功法、技能（`qiBreathing`、`fiveElements`、`defense`、`footwork` 及生活五艺 Lv.90+）与原版天赋感悟 100%，击败试炼首领 `sea_king_remnant` 后晋升 R27，再通过 `toggleModPack(state, 'perfect_zhetian', true)` 启用独立 Mod，确立 `P0` 快照。
- **`P0` 合法性核查（Test 258）**：
  - 境界：`R27:仙王`（`realmIndex=27`），等级 `34,682`
  - 属性点：`allocatedPoints=108,327`、`legalBudgetAtR27=108,327`、`unallocatedPoints=0`
  - 已击败首领：`12`、天赋：`176`、称号：`0`、宗门：`none(0)`、鲲鹏：`0`、任务剧情标记：`22`
  - 零泄漏：`leakedR28Items=[]`、`leakedR28Bosses=[]`、`leakedR28Talents=[]`

### 2.2 `P0 -> P1`（第一至十卷系统线 + 跨海渡坝 + R28 突破）
按游戏正式系统依赖序完成：
1. **V1–V3 主线任务与地图全探索（含支线/隐藏）**：`crimson_mountain`（`q_mod_v1_0_relic`）-> `stone_village`（`q_mod_v1_1_shicun`）-> `great_wilderness`（`q_mod_v1_2_wilderness`）-> `baiduan_mountain`（`q_mod_v1_3_baiduan`）-> `kunpeng_nest`（`q_mod_v1_4_kunpeng`）-> `beihai_outer`（`q_mod_v2_1_beihai_outer`）-> `kunpeng_outer_nest` / `kunpeng_outer_hall`（`q_mod_v2_2_outer_nest_and_hall`）-> `kunpeng_core_zone` -> 身法试炼 `startKunpengAgilityTrial` / `submitKunpengAgilityWave`（5 波）+ `kunpeng_trial_sanctum`（`q_mod_v2_3_inheritance_trial`）-> `syncTenFiendsProgress`（鲲鹏升至 **2 阶**）-> 八域（荒/火/石/苍/青/雷/魔/玄，`q_r3_region_*_main`）。
2. **V3–V4 上界线**：`enterVirtualGodRealm` + 试炼与天骄切磋 -> `enterUpperRealm` -> 推进十三州/书院/仙古四层探索与主线任务（`upper_ascension_gate` 至 `xiangu_layer4_core`）-> 天才竞争与天角蚁试炼 -> `enrollCelestialAcademy` 正式入学 -> `ACADEMY_QUESTS`。
3. **V5–V7 边荒与异域线**：`enterNineHeavens`（战阵修复、帝关通行资格、原始帝城 6 阶）-> `enterExoticRealmPrelude` -> 破解 `v6_sky_abyss_rift` 谜题并完成跨越天渊 7 步 -> 祖地/帝族外围考据 + 安澜/俞陀 6 阶段身份揭示 + 异域古器 7 阶段 -> `enterBorderWar`（9 项战争任务、罪州 4 步、双王真实身份确认、6 章推进）。
4. **V8–V10 仙域界海渡坝线**：`enterImmortalDomain`（6 大法则、先完成仙域试炼与 1–3 章推进再进入葬土分支 `enterBurialGroundBranch`、生死印记、仙器修复、长生古路 5 段取界海坐标）-> `enterSeaOfRealms`（将锻造/炼器/炼丹/烹饪/炼药练至 Lv.65、渡舟升至 5 阶、分章打通航道/碎片/修复 4 座接引古殿/黑暗防护研究 4 阶/补稳度完成 3 阶段堤坝风暴外围观测）-> `enterVolume10Prelude`（补足舟稳度逐一完成 7 步跨越堤坝，点亮 `flag_v10_dam_step_7_anchored` 与 `node_v10_dam_anchor`）。
5. **R27 -> R28 正式突破**：完成 `v10_dam_landing_anchor` 探索、`pill_quasi_emperor` 与试炼首领前置，通过 `attemptRealmBreakthrough` 突破至 `R28:准仙帝`（`P1`：`lv=35,496`，`talents=293`，`titles=17`，`kp=2`，`questFlags=314`）。

### 2.3 `P1 -> P2`（R28 Q1 战前正式系统补全与 B1-2 锻造）
- **宗门**：`questSystem.joinSect('sect_taixu_immortal')` 并通过 `doSectContributionTask` 将贡献刷至 `3,155`（>= 3000 达最高太虚道尊加成）。
- **宠物**：通过击败 `crimson_demon_lord` 获得并用官方入口激活 `pet_flame_qilin`（`Lv.1 / stageTier=1`，无虚构升级）。
- **鲲鹏第 3–4 阶与第 5 阶封印核查**：完成身法/羽毛/仙金采集，经 `advanceKunpengStage` 进阶至第 **4 阶**；调用 `checkKunpengNextStage` 与 `advanceKunpengStage` 验证第 5 阶严格拒绝进阶（`canAdvance=false`）。
- **称号系统**：经 V3–V10 正式兑换商店领取，总计解锁 **23** 枚合法称号，并通过 `titlesSystem.equipTitle()` 装备最优战斗称号。
- **B1-2 准仙帝三件套在线锻造与 R29 门禁验证**：见第三节。
- **战前终局清理与全技能/天赋齐备**：装备 B1-2 三件套后击败 `forbidden_zone_shadow`、`end_xianzun_1..10` 与 `end_xianwang_1..10`，补全各战斗/生活技能及历史线索，`P2` 收敛至 `lv=1,972,296`、`talents=340`。

---

## 三、B1-2 装备锻造来源追踪矩阵

依据 [`STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv)：

| 装备 ID | 名称 | 配方 ID | 炼器等级(前/需) | 核心材料来源与首次获取阶段 | 锻造入口 | 结果与穿戴 |
|---|---|---|---:|---|---|---|
| `eq_quasidi_abyss_halberd` | 渊海劫光战戟 | `forge_quasidi_abyss_halberd` | 99 / 42 | `mat_quasidi_origin_stone@P2`（`hunt_quasidi_origin_beast`）、`mat_xianwang_crown_jade@PRE_P0`、`mat_dark_origin@PRE_P0` | `engine.startCraftingActivity+advanceGame` | `SUCCESS`，穿戴于 `P2`（`weapon`） |
| `eq_quasidi_astral_armor` | 渊海星穹道甲 | `forge_quasidi_astral_armor` | 99 / 43 | 同上三材按配方数量扣减 | `engine.startCraftingActivity+advanceGame` | `SUCCESS`，穿戴于 `P2`（`top`） |
| `eq_quasidi_void_greaves` | 踏渊星纹战靴 | `forge_quasidi_void_greaves` | 99 / 44 | 同上三材按配方数量扣减 | `engine.startCraftingActivity+advanceGame` | `SUCCESS`，穿戴于 `P2`（`shoes`） |

- **负向穿戴门禁**：`R29_WEAR_GATE_CHECK` 在 `realmIndex=28` 时尝试通过 `equipInventoryItem` 穿戴 `reqRealmIndex >= 29` 装备，正式逻辑准确阻断返回失败。

---

## 四、Q1–Q10 连续通关与事件清零总结

- 在完整 `P1 -> P2 -> Q1..Q10` 正式路径下，**非 `PRE_P0` 失败事件数为 `0`**。
- 10 尊准仙帝终局首领按 `Q1 -> Q2 -> ... -> Q10` 逐个通过前置门禁检验并一次性在线/离线双胜利，全流程资源台账（`STAGE18_3B1_V2_RESOURCE_LEDGER.csv`）达 **21,146** 条无断链。
