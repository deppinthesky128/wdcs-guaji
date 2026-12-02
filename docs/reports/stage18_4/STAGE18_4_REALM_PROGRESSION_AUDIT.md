# Stage 18.4｜R00–R29 全境界进程审计报告（Realm Progression Audit）

- **权威数据源**：[`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts)、[`realmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts)、[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts)、[`skills.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/skills.ts)
- **证据等级**：静态配置核验 `E1` + 系统联动/合法路径回归 `E3/E4`

---

## 一、R00–R29 全境界索引与配置审计表

核验结论：`REALMS` 共 **30 个境界**，索引 `0` 至 `29` **严格连续、无跳跃、无重复**。所有突破材料（`requiredItems`）、试炼首领（`trialBossId`）与 Mod 古迹探索门控（[`MOD_REALM_EXPLORATION_GATES`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L95-L110)）均引用有效 ID。

| 索引 | ID | 境界全称 | 阶段 | 突破修为需求 | 修为倍率 | 突破材料 | 试炼首领 (所在图/最低境) | Mod 探索门控 (所在图最低境) | 解锁新图 (`bonuses` / `minRealm`) | 功法/戒孔 | 进程状态 |
|---:|---|---|---|---|---:|---|---|---|---|---|---|
| R00 | `mortal_body_1` | 淬体境·一重 | mortal | 120 | - | 无 | 无 | 无 | `novice_village`, `bamboo_forest` | 2 / 2 | 正常 |
| R01 | `mortal_body_3` | 淬体境·三重 | mortal | 360 | 3.00× | `herb_blood_grass`×3 | 无 | 无 | `blackwind_camp` (R1) | 2 / 2 | 正常（注：Mod 战斗过难） |
| R02 | `mortal_body_6` | 淬体境·六重 | mortal | 850 | 2.36× | `pill_body_temper`×1 | 无 | 无 | `qingfeng_town`, `mountain_mine` (R2) | 3 / 2 | 正常（注：Mod 战斗过难） |
| R03 | `mortal_body_9` | 淬体境·九重圆满 | mortal | 1,800 | 2.12× | `pill_body_temper`×2 | `bandit_chief` (`blackwind_camp`/R1) | 无 | 无新图 | 3 / 3 | 数值卡点（Mod ON 试炼首领 7.33M HP） |
| R04 | `mortal_bone_1` | 锻骨境·初期 | mortal | 3,400 | 1.89× | `pill_bone_marrow`×1 | 无 | 无 | `stone_valley` (R4) | 4 / 3 | 正常（注：Mod 战斗过难） |
| R05 | `mortal_bone_9` | 锻骨境·圆满 | mortal | 6,200 | 1.82× | `pill_bone_marrow`×2 | `mine_guardian` (`mountain_mine`/R2) | 无 | 无新图 | 4 / 3 | 数值卡点（Mod ON 试炼首领 15.87M HP） |
| R06 | `mortal_meridian` | 通脉境·圆满 | mortal | 11,000 | 1.77× | `pill_meridian_open`×2 | 无 | 无 | `crimson_mountain` (R6) | 5 / 4 | 正常 |
| R07 | `mortal_houtian` | 后天境·圆满 | mortal | 20,000 | 1.82× | `pill_meridian_open`×3 | `stone_golem_king` (`stone_valley`/R4) | 无 | 无新图 | 5 / 4 | 仅数值提升 |
| R08 | `mortal_xiantian` | 先天境·圆满 | mortal | 36,000 | 1.80× | `pill_xiantian`×2 | 无 | 无 | 无新图 | 6 / 5 | 仅数值提升 |
| R09 | `mortal_gangqi` | 凝罡境·圆满 | mortal | 65,000 | 1.81× | `pill_xiantian`×3 | 无 | 无 | 无新图 | 6 / 5 | 仅数值提升 |
| R10 | `mortal_grandmaster` | 武道宗师 | mortal | 115,000 | 1.77× | `pill_heaven_mortal`×1 | 无 | 无 | 无新图 | 7 / 5 | 仅数值提升（无本境新图/无 R11 装备） |
| R11 | `mortal_great_grandmaster` | 武道大宗师 | mortal | 190,000 | 1.65× | `pill_heaven_mortal`×2 | 无 | 无 | 无新图 | 7 / 6 | 缺少新图与本境专属装备 |
| R12 | `mortal_celestial` | 武道天人·极境 | mortal | 320,000 | 1.68× | `pill_spirit_awaken`×1 | `crimson_demon_lord` (`crimson_mountain`/R6) | 无 | 无新图 | 8 / 6 | 破武前夕试炼；缺少本境专属装备 |
| R13 | `immortal_qi_1` | 炼气期·一层 | immortal | 550,000 | 1.72× | `pill_foundation`×1 | 无 | 无 | `spirit_mist_peaks` (缺 `minRealm`!), `stone_village` (R13) | 8 / 6 | **重大校准倒挂**（`spirit_mist_peaks` 被算作 R00） |
| R14 | `immortal_foundation` | 筑基期·初期 | immortal | 1.20M | 2.18× | `pill_golden_core`×1 | 无 | 无 | `great_wilderness` (R14) | 9 / 6 | 正常 |
| R15 | `immortal_golden_core` | 金丹期·初期 | immortal | 3.00M | 2.50× | 无 | 无 | `stone_village` (R13) | 无新图 | 10 / 6 | 依赖前境探索与大荒过渡 |
| R16 | `immortal_nascent_soul` | 元婴期·初期 | immortal | 8.00M | 2.67× | 无 | 无 | `great_wilderness` (R14) | `baiduan_mountain` (R16, 按 R17 校准) | 10 / 6 | **百断山提前至此**；缺少 R16 专属装备 |
| R17 | `immortal_deity_trans` | 化神期·初期 | immortal | 24.00M | 3.00× | `pill_deity_trans`×1 | `void_spirit_sovereign` (`great_wilderness`/R14) | `baiduan_mountain` (R16) | `kunpeng_nest` (R17, 按 R18 校准) | 10 / 6 | **`kunpeng_nest` 36× 战力倒挂**；缺少 R17 装备 |
| R18 | `immortal_void_refine` | 炼虚期·初期 | immortal | 75.00M | 3.13× | `pill_void_refine`×1 | 无 | `kunpeng_nest` (R17) | 北海4层+八域前4域 (`region_huang..cang`) | 10 / 6 | **第二卷+八域入口主力阶段** |
| R19 | `immortal_body_merge` | 合体期·初期 | immortal | 240.00M | 3.20× | `pill_body_merge`×1 | `kunpeng_remnant` (`baiduan_mountain`/R16) | `region_huang` (R18) | `three_thousand_provinces`, 八域后4域, 上界诸图 | 11 / 6 | 正常 |
| R20 | `immortal_mahayana` | 大乘期·初期 | immortal | 780.00M | 3.25× | `pill_mahayana`×1 | 无 | `upper_ascension_gate` (R19) | `xiangu_layer1..2`, `v5_xiangu_remnants_valley` | 11 / 6 | 正常 |
| R21 | `immortal_tribulation` | 渡劫期·圆满 | immortal | 2.60B | 3.33× | `pill_tribulation`×1 | `xiangu_war_remnant` (`three_thousand_provinces`/R19) | `xiangu_layer1_outer` (R20) | `imperial_pass` (R21), V5/V6 多图 | 12 / 6 | 正常 |
| R22 | `ascend_true_immortal` | 真仙 | immortal | 15.00B | 5.77× | `pill_true_immortal`×1 | `exotic_supreme_projection` (`imperial_pass`/R21) | `v5_imperial_pass_citadel` (R21) | V7 全7图 + V8 仙域前2图 (R22) | 12 / 6 | Mod 自由切换最后境界 |
| R23 | `ascend_golden_immortal` | 金仙 | immortal | 90.00B | 6.00× | `pill_golden_immortal`×1 | 无 | `v6_exotic_border_wastes` (R21) | `zhetian_forbidden_zones` (R23), V8 多数图, V9 前3图 | 12 / 6 | Mod 状态永久冻结触发点 |
| R24 | `ascend_taiyi_immortal` | 太乙金仙 | immortal | 630.00B | 7.00× | `pill_taiyi_immortal`×1 | `anlan_projection` (`imperial_pass`/R21) | `v7_imperial_frontline_camp` (R22) | `sea_of_realms` (R24), `v9_frag_mirror_ruins` | 13 / 6 | 正常 |
| R25 | `ascend_daluo_immortal` | 大罗金仙 | immortal | 5.04T | 8.00× | `pill_daluo_immortal`×1 | 无 | `v8_id_reception_land` (R22) | `v9_frag_oblivion_battlefield`, `v9_guiding_palace_hub` | 13 / 6 | 正常 |
| R26 | `ascend_immortal_venerable` | 仙尊 | immortal | 45.36T | 9.00× | `pill_immortal_venerable`×1 | `forbidden_zone_shadow` (`zhetian_forbidden_zones`/R23) | `v9_sea_initial_channel` (R23) | `endgame_xianzun_domain` (R26), `v9_dark_tide_waters` | 14 / 6 | 纯首领刷取起点 |
| R27 | `ascend_immortal_king` | 仙王 | immortal | 544.32T | 12.00× | `pill_immortal_king`×1 | `sea_king_remnant` (`sea_of_realms`/R24) | `v9_guiding_palace_hub` (R25) | `endgame_xianwang_domain`, V10 全图, **V11 全图** | 14 / 6 | 战力跨度开始急剧放大（11,765× 怪 HP） |
| R28 | `ascend_quasi_emperor` | 准仙帝 | immortal | 8,164.80T | 15.00× | `pill_quasi_emperor`×1 | `dark_quasi_emperor_echo` (`sea_of_realms`/R24) | `v10_dam_landing_anchor` (R27) | `endgame_quasidi_domain` (R28) | 15 / 6 | 怪物暴涨 `954,545×` HP |
| R29 | `ascend_immortal_emperor` | 仙帝 | immortal | 1e18 | 122.48× | `pill_immortal_emperor`×1 | `corpse_emperor_remnant` (`sea_of_realms`/R24) + **999×3 分类首领** + 全技能99 + 10 EX+++ + 1 UEX | 无 | `endgame_xiandi_domain` (R29) + 祭道/祭道之上 | 16 / 6 | **999×3 需 2,997 次手动操作（P1）** |

---

## 二、突破条件可达性与循环依赖核查

### 2.1 依赖图与无环验证（E1 / E4）
对 R00 → R29 每一步突破（`realmIndex - 1 -> realmIndex`）进行静态图遍历：
1. **试炼首领（`trialBossId`）**：全部 11 场试炼首领所在地图的 `minRealmIndex` 均严格 `<= realmIndex - 1`（例如 R03 试炼首领在 R01 图、R17 在 R14 图、R19 在 R16 图、R29 在 R24 图），**不存在循环依赖**。
2. **Mod 探索门控（`MOD_REALM_EXPLORATION_GATES[15..28]`）**：R15→`stone_village`(R13)、R16→`great_wilderness`(R14)、R17→`baiduan_mountain`(R16)、R18→`kunpeng_nest`(R17)、R19→`region_huang`(R18) … R28→`v10_dam_landing_anchor`(R27)，每项探索地图的 `minRealmIndex` 均严格 `<= realmIndex - 1`，且前置主线探索节点均可完成，**无循环锁死**。
3. **突破灵材（`requiredItems`）**：所有 27 种需求道具均可在 `<= realmIndex - 1` 的采集点、工坊配方、怪物掉落或商店中获取；其中 `pill_xiantian`（R08/R09）无怪物掉落但可通过 `alch_xiantian`（炼药 Lv.26）合成，属于合法多源闭环。

### 2.2 R29 三类首领 999 门槛复核（E1 / E2）
经核查 [`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts#L823-L827) 与 [`checkBreakthroughRequirements`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts#L380-L396)：
- **配置准确无误**：`requiredBossCategoryKills: { xianzun: 999, xianwang: 999, quasidi: 999 }`，并无回退到 `99,999`。
- **独立判定验证**：`realmSystem.ts:381-395` 遍历对象条目，对 `xianzun`、`xianwang`、`quasidi` 各自独立校验 `cur >= 999`（三者必须同时达标，非合计 999）。单元测试 `B35-R2-02` 已覆盖 `998/999/1000` 边界。
- **可达性与体验风险（P1）**：虽然逻辑与真实测试脚本（`B35-R2-04` 通过推进 `529,396s` 时钟模拟 99 波击杀）均证明 **逻辑上可达**，但在真实前端操作中：
  - 每个终局首领的有效重生冷却为 `5,400s`（90 分钟 @ 1×）；
  - `combatSystem.ts:1244` 与 `offlineSystem.ts:326` 在击杀 `respawnSec >= 60` 目标后会强制中止挂机；
  - 玩家无法在离线或在线挂机状态下自动轮刷 10 位首领，必须 **手动启动 2,997 次战斗** 且累计等待至少 `148.5 小时`（1×）或 `14.85 小时`（10× 在线挂着窗口）。

---

## 三、境界成长连续性与断层量化分析

1. **属性增益平滑区（R01–R21）**：
   - R01–R13：每境修为需求增长 `1.65×–2.36×`，境界基础 ATK/HP 增幅 `1.48×–2.50×`，过渡非常均匀。
   - R14–R21：每境修为需求增长 `2.18×–3.33×`，境界 ATK/HP 增幅 `1.70×–2.44×`。
2. **高阶仙道放大区（R22–R29）**：
   - R22–R26：修为需求呈 `5.77× → 6× → 7× → 8× → 9×` 递增，境界属性与 `cultivationMult` 同步放大（`3.75× → 5.79×`）。
   - **R27–R29 断崖**：修为在 R28→R29 跳跃 **`122.48×`**（`8.16e15 → 1e18`），境界属性亦同步跳跃 `127×`；但 **怪物数值在 R26→R29 却发生了 `10^4×–10^6×` 的超非线性暴涨**（详见 [STAGE18_4_COMBAT_AUDIT.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_4/STAGE18_4_COMBAT_AUDIT.md)），导致境界本身赋予的基础属性被完全边缘化，战力几乎完全被单件终局装备与高重功法垄断。
3. **空档期与反馈缺失境界**：
   - **R07–R12**：连续 6 个凡人高阶境界无任何新地图解锁（`crimson_mountain` 在 R06 解锁后一直用到 R12 破武入道）；其中 R11、R12 无本境新装备产出。
   - **R16、R17**：分别作为“百断山提前入口”和“鲲鹏巢入口”，却 **没有任何 `reqRealmIndex === 16` 或 `17` 的专属装备** 承接过渡，放大了玩家面对 R17/R18 校准怪物的挫败感。
