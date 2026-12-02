# Stage 18.5-A｜全量地图（123 张）境界元数据与一致性审计报告

- **权威数据源**：[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts)、[`globalBalanceData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts)、[`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts)
- **证据等级**：全量静态遍历与图有向无环（DAG）验证 `E1` + 运行时同步检查 `E3`

---

## 一、全局一致性统计汇总（123 张地图）

| 核查项目 | 实测统计 | 一致性判定与说明 |
|---|---:|---|
| 已注册地图总数 | **123** | 全部纳管，无遗漏未索引地图 |
| 前置地图循环依赖（Cycles） | **0** | 123 节点有向图严格无环（DAG） |
| 引用不存在前置地图 ID | **0** | 所有 `prereqMapIds` 均指向有效地图 |
| 前置地图境界倒挂（`prereq.min > map.min`） | **0** | `8e3fea4` 后跨卷衔接全部单调递增 |
| `recommendedRealmIndex < minRealmIndex` 倒挂 | **0** | 全图推荐境界均 `>=` 最低进入境界 |
| 缺少 `recommendedRealmIndex` | **0** | 全部 123 图均显式定义推荐境界 |
| 缺少 `minRealmIndex` | **3** | `novice_village`（安全区）、`bamboo_forest`（新手 R00 图）、**`spirit_mist_peaks`（R13 图缺字段引发 P1 校准失误）** |
| 实际校准境界 `!= minRealmIndex`（非 V11） | **2** | `baiduan_mountain`（进16/校17，**合规保留**）；`kunpeng_nest`（进17/校18，**P1 衔接断崖**） |
| UI 显示一致性（[`WorldMapView.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/WorldMapView.tsx) / [`ExplorationView.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/ExplorationView.tsx)） | **一致** | 动态读取 `getDisplayMap`、`recommendedRealmIndex`、`minRealmIndex` 与 `requiredExplorationMapId` |

---

## 二、缺少 `minRealmIndex` 地图的三分类甄别（依据 5.2 规则）

1. **`novice_village`（青溪新手村）**：`type: 'safe'`、`recommendedRealmIndex: 0`、`0 怪` —— 属于 **有意设计的初始安全枢纽（INFO）**，校准返回 0 无任何副作用。
2. **`bamboo_forest`（青竹山林）**：`stage: 'mortal'`、`recommendedRealmIndex: 0`、`REALMS[0].bonuses.unlockMaps` —— 属于 **默认 R00 开局地图（INFO）**，`minRealmIndex ?? 0` 恰好等于真实的 R00。
3. **`spirit_mist_peaks`（灵雾山脉）**：`stage: 'immortal'`、`recommendedRealmIndex: 13`、`unlockCondition: { requireImmortal: true }` —— 属于 **真正缺少必要境界元数据的实质缺陷（P1）**。虽解锁被 `requireImmortal: true` 保护未提前开放，但 [`getMapCalibrationRealmIndex`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/globalBalanceData.ts#L131) 读得 `0`（R00）引发 Mod 数值倒挂 46×（详见 [STAGE18_5A_R13_SPIRIT_MIST_REVIEW.md](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/stage18_5a/STAGE18_5A_R13_SPIRIT_MIST_REVIEW.md)）。

---

## 三、全量 123 张地图元数据索引清单一览表

> 说明：
> - `questPrerequisites` 列记主关联接引/前置任务或对应地图推进任务（`-` 表示主要通过境界/探索/剧情标记链解锁）；
> - `unlockMechanism` 综合标注境界、剧情旗标（`plotFlags`）、探索全清门控（`exp:`）、时代（`era:`）或 Mod 归属；
> - 全表字段取值均来自 `MAPS` 与 `getMapCalibrationRealmIndex` 源码直采（证据等级 `E1`）。

### 3.1 基础原版、Mod 第一卷至第四卷地图（39 张）

| `mapId` | `displayName` | `minR` | `recR` | `calR` | `prereqMapIds` | `questPrerequisites` | `unlockMechanism` | 证据/状态 |
|---|---|---:|---:|---:|---|---|---|---|
| `novice_village` | 青溪新手村 | 未设(`0`) | 0 | 0 | - | - | `REALMS[0]` 初始安全区 (vanilla) | E1 / INFO |
| `bamboo_forest` | 青竹山林 | 未设(`0`) | 0 | 0 | - | - | `REALMS[0]` 初始野外图 (vanilla) | E1 / INFO |
| `blackwind_camp` | 黑风寨 | 1 | 1 | 1 | - | `q_main_2` 后阶 | `minR:1` + `REALMS[1]` (vanilla) | E1 / 正常 |
| `qingfeng_town` | 清风镇 | 2 | 2 | 2 | - | - | `minR:2` + `REALMS[2]` 安全区 (vanilla) | E1 / 正常 |
| `mountain_mine` | 山间矿洞 | 2 | 2 | 2 | - | - | `minR:2` + `REALMS[2]` (vanilla) | E1 / 正常 |
| `stone_valley` | 乱石谷 | 4 | 4 | 4 | - | - | `minR:4` + `REALMS[4]` (vanilla) | E1 / 正常 |
| `crimson_mountain` | 赤焰山 | 6 | 6 | 6 | - | - | `minR:6` + `REALMS[6]` (vanilla) | E1 / 正常 |
| `spirit_mist_peaks` | 灵雾山脉 | **未设** | 13 | **0 (!)** | - | `q_main_5` 后阶 | `requireImmortal:true` + `REALMS[13]` (vanilla) | **E1 / P1 校准异常** |
| `stone_village` | 石村 | 13 | 13 | 13 | `crimson_mountain` | `q_mod_v1_0_relic` | `minR:13` + `immortal` + `flag_v1_relic_resonance` (`mod`) | E1 / 正常 |
| `great_wilderness` | 洪荒灵原 | 14 | 14 | 14 | `stone_village` | `q_mod_v1_1_shicun` | `minR:14` + `immortal` (vanilla/Mod共建) | E1 / 正常 |
| `baiduan_mountain` | 万断古山 | 16 | 17 | **17** | `great_wilderness` | `q_mod_v1_2` 后阶 | `minR:16` + `exp:great_wilderness` + `REALMS[16]` | E1 / PASS(保留17) |
| `kunpeng_nest` | 北海·鲲鹏巢 | 17 | 18 | **18** | `baiduan_mountain` | `q_mod_v1_3_baiduan` | `minR:17` + `exp:baiduan_mountain` + `flag_v1_northsea_chart` (`mod`) | **E1 / P1 R17vsR18** |
| `three_thousand_provinces` | 九州仙墟 | 19 | 19 | 19 | `baiduan_mountain` | - | `minR:19` + `immortal` + `REALMS[19]` (vanilla) | E1 / 正常 |
| `imperial_pass` | 天穹雄关 | 21 | 21 | 21 | `three_thousand_provinces` | - | `minR:21` + `immortal` (vanilla) | E1 / 正常 |
| `zhetian_forbidden_zones` | 北斗古星渊 | 23 | 23 | 23 | `imperial_pass` | - | `minR:23` + `immortal` (vanilla) | E1 / 正常 |
| `sea_of_realms` | 无尽仙海·终极古域 | 24 | 24 | 24 | `imperial_pass` | - | `minR:24` + `immortal` (vanilla) | E1 / 正常 |
| `beihai_outer` | 北海外围·沧溟海域 | 18 | 18 | 18 | `kunpeng_nest` | `q_mod_v1_4_kunpeng` | `minR:18` + `exp:kunpeng_nest` + `flag_v1_kunpeng_qualified` (`mod`) | E1 / 正常 |
| `kunpeng_outer_nest` | 鲲鹏巢外围·羽纹秘境 | 18 | 18 | 18 | `beihai_outer` | `q_mod_v2_1_beihai_outer` | `minR:18` + `exp:beihai_outer` + `flag_v2_beihai_outer_cleared` (`mod`) | E1 / 正常 |
| `kunpeng_outer_hall` | 鲲鹏巢外殿·阴阳古殿 | 18 | 18 | 18 | `kunpeng_outer_nest` | - | `minR:18` + `exp:kunpeng_outer_nest` + `flag_v2_outer_nest_cleared` (`mod`) | E1 / 正常 |
| `kunpeng_core_zone` | 鲲鹏巢核心区域·太古圣坛 | 18 | 18 | 18 | `kunpeng_outer_hall` | `q_mod_v2_2_outer_nest_and_hall` | `minR:18` + `exp:kunpeng_outer_hall` + `flag_v2_outer_hall_cleared` (`mod`) | E1 / 正常 |
| `kunpeng_trial_sanctum` | 鲲鹏传承试炼·九万里道台 | 18 | 18 | 18 | `kunpeng_core_zone` | - | `minR:18` + `exp:kunpeng_core_zone` + `flag_v2_core_qualified` (`mod`) | E1 / 正常 |
| `region_huang` | 下界八域·荒域古境 | 18 | 18 | 18 | `kunpeng_trial_sanctum` | `q_mod_v2_3_inheritance_trial` | `minR:18` + `flag_v2_kunpeng_trial_cleared` (`mod`) | E1 / 正常 |
| `region_huo` | 下界八域·火域焚桑 | 18 | 18 | 18 | `region_huang` | `q_r3_region_huang_main` | `minR:18` + `flag_r3_huang_cleared` (`mod`) | E1 / 正常 |
| `region_shi` | 下界八域·石域皇脉 | 18 | 19 | 18 | `region_huo` | `q_r3_region_huo_main` | `minR:18` + `flag_r3_huo_cleared` (`mod`) | E1 / 正常 |
| `region_cang` | 下界八域·沧域溟海 | 18 | 19 | 18 | `region_shi` | `q_r3_region_shi_main` | `minR:18` + `flag_r3_shi_cleared` (`mod`) | E1 / 正常 |
| `region_qing` | 下界八域·青域道林 | 19 | 20 | 19 | `region_cang` | `q_r3_region_cang_main` | `minR:19` + `flag_r3_cang_cleared` (`mod`) | E1 / 正常 |
| `region_lei` | 下界八域·雷域紫渊 | 19 | 20 | 19 | `region_qing` | `q_r3_region_qing_main` | `minR:19` + `flag_r3_qing_cleared` (`mod`) | E1 / 正常 |
| `region_mo` | 下界八域·魔域幽土 | 19 | 20 | 19 | `region_lei` | `q_r3_region_lei_main` | `minR:19` + `flag_r3_lei_cleared` (`mod`) | E1 / 正常 |
| `region_xuan` | 下界八域·玄域太墟 | 19 | 20 | 19 | `region_mo` | `q_r3_region_mo_main` | `minR:19` + `flag_r3_mo_cleared` (`mod`) | E1 / 正常 |
| `upper_ascension_gate` | 三千道州·上界接引古殿 | 19 | 19 | 19 | `region_xuan` | `q_r3_region_xuan_main` | `minR:19` + `flag_v4_upper_realm_entered` (`mod`) | E1 / 正常 |
| `prov_fire_state` | 三千道州·火州赤渊 | 19 | 19 | 19 | `upper_ascension_gate` | `quest_v4_upper_ascension_gate` | `minR:19` + `flag_v4_gate_cleared` (`mod`) | E1 / 正常 |
| `prov_stone_state` | 三千道州·石州太古矿域 | 19 | 19 | 19 | `prov_fire_state` | `quest_v4_prov_fire_state` | `minR:19` + `flag_v4_prov_fire_cleared` (`mod`) | E1 / 正常 |
| `prov_herb_state` | 三千道州·青药灵州 | 19 | 19 | 19 | `prov_stone_state` | `quest_v4_prov_stone_state` | `minR:19` + `flag_v4_prov_stone_cleared` (`mod`) | E1 / 正常 |
| `prov_clan_state` | 三千道州·玄穹古世州 | 20 | 20 | 20 | `prov_herb_state` | `quest_v4_prov_herb_state` | `minR:20` + `flag_v4_prov_herb_cleared` (`mod`) | E1 / 正常 |
| `prov_beast_state` | 三千道州·太古万兽州 | 20 | 20 | 20 | `prov_clan_state` | `quest_v4_prov_clan_state` | `minR:20` + `flag_v4_prov_clan_cleared` (`mod`) | E1 / 正常 |
| `prov_battle_state` | 三千道州·残剑古战州 | 20 | 20 | 20 | `prov_beast_state` | `quest_v4_prov_beast_state` | `minR:20` + `flag_v4_prov_beast_cleared` (`mod`) | E1 / 正常 |
| `prov_sin_celestial` | 三千道州·罪州仙古门户 | 20 | 20 | 20 | `prov_battle_state` | `quest_v4_prov_battle_state` | `minR:20` + `flag_v4_prov_battle_cleared` (`mod`) | E1 / 正常 |
| `upper_celestial_academy` | 三千道州·天神书院外山 | 20 | 20 | 20 | `prov_sin_celestial` | `quest_v4_prov_sin_celestial` | `minR:20` + `flag_v4_prov_sin_cleared` (`mod`) | E1 / 正常 |
| `xiangu_layer1_outer` | 仙古遗地·第一层：外围遗迹 | 20 | 20 | 20 | `prov_sin_celestial` | `quest_v4_prov_sin_celestial` | `minR:20` + `flag_v4_prov_sin_cleared` (`mod`) | E1 / 正常 |

### 3.2 第四卷后段至第十一卷与终局地图（84 张）

| `mapId` | `displayName` | `minR` | `recR` | `calR` | `prereqMapIds` | `questPrerequisites` | `unlockMechanism` | 证据/状态 |
|---|---|---:|---:|---:|---|---|---|---|
| `xiangu_layer2_battlefield` | 仙古遗地·第二层：古代战场 | 20 | 20 | 20 | `xiangu_layer1_outer` | `quest_v4_xiangu_layer1_outer` | `minR:20` + `flag_v4_xiangu_l1_cleared` (`mod`) | E1 / 正常 |
| `xiangu_layer3_inheritance` | 仙古遗地·第三层：传承区域 | 21 | 21 | 21 | `xiangu_layer2_battlefield` | `quest_v4_xiangu_layer2_battlefield` | `minR:21` + `flag_v4_xiangu_l2_cleared` (`mod`) | E1 / 正常 |
| `xiangu_layer4_core` | 仙古遗地·第四层：核心遗迹 | 21 | 21 | 21 | `xiangu_layer3_inheritance` | `quest_v4_xiangu_layer3_inheritance` | `minR:21` + `flag_v4_xiangu_l3_cleared` (`mod`) | E1 / 正常 |
| `v5_xiangu_remnants_valley` | 九天十地·仙古遗民谷 | 20 | 21 | 20 | `xiangu_layer1_outer` | - | `minR:20` + `flag_v5_entered` (`mod`) | E1 / 正常 |
| `v5_borderland_outskirts` | 边荒·外围荒原 | 21 | 21 | 21 | `v5_xiangu_remnants_valley` | - | `minR:21` + `flag_v5_entered` (`mod`) | E1 / 正常 |
| `v5_ancient_battlefield` | 边荒·太古古战场 | 21 | 22 | 21 | `v5_borderland_outskirts` | - | `minR:21` + `flag_v5_entered` (`mod`) | E1 / 正常 |
| `v5_ancient_frontline` | 边荒·古代阵线 | 21 | 22 | 21 | `v5_ancient_battlefield` | - | `minR:21` + `flag_v5_entered` (`mod`) | E1 / 正常 |
| `v5_borderland_ruins` | 边荒·深处古遗迹 | 21 | 22 | 21 | `v5_ancient_frontline` | - | `minR:21` + `flag_v5_entered` (`mod`) | E1 / 正常 |
| `v5_imperial_pass_citadel` | 九天十地·帝关 | 21 | 22 | 21 | `v5_borderland_ruins` | `q_v5_main_2_borderland_march` | `minR:21` + `flag_v5_imperial_pass_permit` (`mod`) | E1 / 正常 |
| `v5_original_imperial_city_ruins` | 原始帝城·外围古遗迹 | 21 | 22 | 21 | `v5_imperial_pass_citadel` | `q_v5_main_3_imperial_pass_oic` | `minR:21` + `flag_v5_oic_route_found` (`mod`) | E1 / 正常 |
| `v6_sky_abyss_rift` | 天渊·跨界古裂隙 | 21 | 22 | 21 | `v5_original_imperial_city_ruins` | - | `minR:21` + `flag_v6_entered` (`mod`) | E1 / 正常 |
| `v6_exotic_border_wastes` | 异域·边境荒原 | 21 | 22 | 21 | `v6_sky_abyss_rift` | - | `minR:21` + `flag_v6_exotic_border_reached` (`mod`) | E1 / 正常 |
| `v6_vassal_settlement` | 异域·黑砂集（附庸族群聚落） | 21 | 22 | 21 | `v6_exotic_border_wastes` | - | `minR:21` + `flag_v6_exotic_border_reached` (`mod`) | E1 / 正常 |
| `v6_exotic_ancient_battlefield` | 异域·仙古遗战原 | 21 | 23 | 21 | `v6_exotic_border_wastes` | - | `minR:21` + `flag_v6_exotic_border_reached` (`mod`) | E1 / 正常 |
| `v6_immortal_vein_mountains` | 异域·不朽灵脉山脉 | 22 | 23 | 22 | `v6_vassal_settlement` | - | `minR:22` + `flag_v6_exotic_border_reached` (`mod`) | E1 / 正常 |
| `v6_royal_outer_domain` | 异域·王族外围疆域 | 22 | 23 | 22 | `v6_immortal_vein_mountains` | - | `minR:22` + `flag_v6_exotic_border_reached` (`mod`) | E1 / 正常 |
| `v6_royal_ancestral_ruins` | 异域·王族祖地遗迹 | 22 | 23 | 22 | `v6_royal_outer_domain` | - | `minR:22` + `flag_v6_royal_domain_qualified` (`mod`) | E1 / 正常 |
| `v6_imperial_archive_outer` | 异域·帝族历史封存区（外围） | 22 | 24 | 22 | `v6_royal_ancestral_ruins` | - | `minR:22` + `flag_v6_royal_archive_found` (`mod`) | E1 / 正常 |
| `v7_imperial_frontline_camp` | 帝关·前线大营 | 22 | 23 | 22 | `v6_imperial_archive_outer` | - | `minR:22` + `flag_v7_entered` (`mod`) | E1 / 正常 |
| `v7_border_defense_line` | 边荒·铁血防御阵线 | 22 | 23 | 22 | `v7_imperial_frontline_camp` | - | `minR:22` + `flag_v7_entered` (`mod`) | E1 / 正常 |
| `v7_barrier_breach_zone` | 边荒·界壁破损裂域 | 22 | 23 | 22 | `v7_border_defense_line` | - | `minR:22` + `flag_v7_entered` (`mod`) | E1 / 正常 |
| `v7_supply_convoy_corridor` | 边荒·战备补给通道 | 22 | 23 | 22 | `v7_barrier_breach_zone` | - | `minR:22` + `flag_v7_ch2_skirmish_active` (`mod`) | E1 / 正常 |
| `v7_deep_ancient_battlefield` | 边荒·古战场深处 | 22 | 24 | 22 | `v7_supply_convoy_corridor` | - | `minR:22` + `flag_v7_ch2_skirmish_active` (`mod`) | E1 / 正常 |
| `v7_exotic_forward_front` | 异域·前沿战争据点 | 22 | 24 | 22 | `v7_deep_ancient_battlefield` | - | `minR:22` + `flag_v7_ch3_crisis_active` (`mod`) | E1 / 正常 |
| `v7_sin_province_crisis_front` | 罪州·烽火外围战区 | 22 | 24 | 22 | `v7_exotic_forward_front` | - | `minR:22` + `flag_v7_ch4_sin_province_active` (`mod`) | E1 / 正常 |
| `v7_post_war_relic_expanse` | 边荒·战后古战遗迹 | 22 | 24 | 22 | `v7_sin_province_crisis_front` | - | `minR:22` + `flag_v7_ch5_king_shadows_active` (`mod`) | E1 / 正常 |
| `v8_id_reception_land` | [游戏原创扩展] 仙域·接引古地 | 22 | 24 | 22 | `v7_post_war_relic_expanse` | - | `minR:22` + `flag_v8_entered` (`mod`) | E1 / 正常 |
| `v8_id_outer_mountains` | [游戏原创扩展] 仙域·外围仙山 | 22 | 24 | 22 | `v8_id_reception_land` | - | `minR:22` + `flag_v8_entered` (`mod`) | E1 / 正常 |
| `v8_id_ancient_city` | [游戏原创扩展] 仙域·古老仙城 | 22 | 24 | 22 | `v8_id_outer_mountains` | - | `minR:22` + `flag_v8_entered` (`mod`) | E1 / 正常 |
| `v8_id_elixir_mountains` | [游戏原创扩展] 仙域·仙药山脉 | 23 | 24 | 23 | `v8_id_ancient_city` | - | `minR:23` + `flag_v8_ch2_orthodox_active` (`mod`) | E1 / 正常 |
| `v8_id_xiangu_relics` | [游戏原创扩展] 仙域·仙古遗迹 | 23 | 24 | 23 | `v8_id_elixir_mountains` | - | `minR:23` + `flag_v8_ch2_orthodox_active` (`mod`) | E1 / 正常 |
| `v8_id_ruined_king_dao_field` | [游戏原创扩展] 仙域·残破仙王道场 | 23 | 25 | 23 | `v8_id_xiangu_relics` | - | `minR:23` + `flag_v8_ch2_orthodox_active` (`mod`) | E1 / 正常 |
| `v8_id_ancient_battlefield` | [游戏原创扩展] 仙域·古战场 | 23 | 25 | 23 | `v8_id_ruined_king_dao_field` | - | `minR:23` + `flag_v8_ch2_orthodox_active` (`mod`) | E1 / 正常 |
| `v8_id_longevity_palace_outer` | [游戏原创扩展] 仙域·长生古殿外围 | 23 | 25 | 23 | `v8_id_ancient_battlefield` | - | `minR:23` + `flag_v8_ch2_orthodox_active` (`mod`) | E1 / 正常 |
| `v8_bg_outer_wastes` | [游戏原创扩展] 葬土·外围冥原 | 23 | 24 | 23 | `v8_id_xiangu_relics` | - | `minR:23` + `flag_v8_ch3_burial_active` (`mod`) | E1 / 正常 |
| `v8_bg_ancient_tombs` | [游戏原创扩展] 葬土·古老葬区 | 23 | 24 | 23 | `v8_bg_outer_wastes` | - | `minR:23` + `flag_v8_ch3_burial_active` (`mod`) | E1 / 正常 |
| `v8_bg_myriad_earth_vein` | [游戏原创扩展] 葬土·万物土矿脉 | 23 | 24 | 23 | `v8_bg_ancient_tombs` | - | `minR:23` + `flag_v8_ch3_burial_active` (`mod`) | E1 / 正常 |
| `v8_bg_burial_settlement` | [游戏原创扩展] 葬土·葬族聚落 | 23 | 24 | 23 | `v8_bg_myriad_earth_vein` | - | `minR:23` + `flag_v8_ch3_burial_active` (`mod`) | E1 / 正常 |
| `v8_bg_ancient_burial_field` | [游戏原创扩展] 葬土·古葬战场 | 23 | 25 | 23 | `v8_bg_burial_settlement` | - | `minR:23` + `flag_v8_ch3_burial_active` (`mod`) | E1 / 正常 |
| `v8_bg_primeval_sepulcher` | [游戏原创扩展] 葬土·远古葬地 | 23 | 25 | 23 | `v8_bg_ancient_burial_field` | - | `minR:23` + `flag_v8_ch3_burial_active` (`mod`) | E1 / 正常 |
| `v8_bg_burial_king_outer` | [游戏原创扩展] 葬土·葬王遗迹外围 | 23 | 25 | 23 | `v8_bg_primeval_sepulcher` | - | `minR:23` + `flag_v8_ch3_burial_active` (`mod`) | E1 / 正常 |
| `v8_bg_samsara_realm` | [游戏原创扩展] 葬土·生死轮回秘境 | 23 | 25 | 23 | `v8_bg_burial_king_outer` | - | `minR:23` + `flag_v8_ch3_burial_active` (`mod`) | E1 / 正常 |
| `v8_longevity_ancient_road` | [游戏原创扩展] 长生古路·前段 | 23 | 25 | 23 | `v8_id_longevity_palace_outer, v8_bg_samsara_realm` | - | `minR:23` + `flag_v8_longevity_road_unlocked` (`mod`) | E1 / 正常 |
| `v9_sea_harbor_prep` | [游戏原创扩展] 界海·远航渡口筹备港 | 23 | 23 | 23 | - | - | `minR:23` + `flag_v9_sea_of_realms_coords` (`mod`) | E1 / 正常 |
| `v9_sea_initial_channel` | 界海·初始航道与古老岛礁 | 23 | 23 | 23 | - | - | `minR:23` + `flag_v9_ch1_harbor_ready` (`mod`) | E1 / 正常 |
| `v9_frag_time_loop` | [游戏原创扩展] 界海·岁月回环残界 | 23 | 23 | 23 | - | - | `minR:23` + `flag_v9_ch2_first_voyage` (`mod`) | E1 / 正常 |
| `v9_frag_floating_isles` | [游戏原创扩展] 界海·浮陆残界 | 23 | 23 | 23 | - | - | `minR:23` + `flag_v9_ch2_first_voyage` (`mod`) | E1 / 正常 |
| `v9_frag_withered_law` | [游戏原创扩展] 界海·枯法废界 | 24 | 24 | 24 | - | - | `minR:24` + `flag_v9_ch2_first_voyage` (`mod`) | E1 / 正常 |
| `v9_frag_myriad_garden` | [游戏原创扩展] 界海·万灵遗园 | 24 | 24 | 24 | - | - | `minR:24` + `flag_v9_ch3_fragments_explored` (`mod`) | E1 / 正常 |
| `v9_frag_mirror_ruins` | [游戏原创扩展] 界海·镜海遗墟 | 24 | 24 | 24 | - | - | `minR:24` + `flag_v9_ch3_fragments_explored` (`mod`) | E1 / 正常 |
| `v9_frag_oblivion_battlefield` | [游戏原创扩展] 界海·寂灭战场 | 25 | 25 | 25 | - | - | `minR:25` + `flag_v9_ch3_fragments_explored` (`mod`) | E1 / 正常 |
| `v9_guiding_palace_hub` | 界海·接引古殿群 | 25 | 25 | 25 | - | - | `minR:25` + `flag_v9_ch4_palaces_restored` (`mod`) | E1 / 正常 |
| `v9_dark_tide_waters` | 界海·黑暗潮汐海域 | 26 | 26 | 26 | - | - | `minR:26` + `flag_v9_ch5_dark_tide_weathered` (`mod`) | E1 / 正常 |
| `v9_dam_frontier_overlook` | 界海·堤坝前沿远眺域 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v9_ch6_dam_overlooked` (`mod`) | E1 / 正常 |
| `v10_dam_landing_anchor` | [游戏原创扩展] 堤坝彼岸·登陆锚点营 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_dam_step_7_anchored` (`mod`) | E1 / 正常 |
| `v10_dam_corpse_belt` | 堤坝彼岸·古老尸骸带 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch1_dam_crossed` (`mod`) | E1 / 正常 |
| `v10_dam_weapon_graveyard` | [游戏原创扩展] 堤坝彼岸·仙道兵器残骸区 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch1_dam_crossed` (`mod`) | E1 / 正常 |
| `v10_dam_storm_edge` | [游戏原创扩展] 堤坝彼岸·黑暗风暴边缘 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch2_corpse_belt` (`mod`) | E1 / 正常 |
| `v10_dam_carving_ruins` | [游戏补充视角] 堤坝彼岸·堤坝历史刻痕区 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch2_corpse_belt` (`mod`) | E1 / 正常 |
| `v10_dark_outskirts` | [游戏原创扩展] 黑暗之地·灰暗荒原外围 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch3_dark_land` (`mod`) | E1 / 正常 |
| `v10_dark_ancient_battlefield` | [游戏补充视角] 黑暗之地·远古黑暗战场 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch3_dark_land` (`mod`) | E1 / 正常 |
| `v10_dark_law_rift` | [游戏原创扩展] 黑暗之地·黑暗法则裂谷 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch3_dark_land` (`mod`) | E1 / 正常 |
| `v10_dark_deep_palaces` | 黑暗之地·深层接引古殿群 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch4_deep_palaces` (`mod`) | E1 / 正常 |
| `v10_ual_outer_mountains` | 终极古地·外围远古石山 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch5_ultimate_land` (`mod`) | E1 / 正常 |
| `v10_ual_history_stele_forest` | [游戏补充视角] 终极古地·古史碑林 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ch5_ultimate_land` (`mod`) | E1 / 正常 |
| `v10_ual_dark_barrier` | 终极古地·终极黑暗屏障外沿 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ual_layer_4` (`mod`，0怪观测) | E1 / P3 |
| `v10_ual_above_heavens_overlook` | [游戏补充视角] 终极古地·上苍通道远眺台 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v10_ual_layer_5` (`mod`，0怪观测) | E1 / P3 |
| `v11_above_sanctuary_anchor` | 上苍·白玉锚界台 | 27 | 27 | 27 | - | - | `minR:27` + `flag_v11_above_heavens_coords` 安全枢纽 (`mod`) | E1 / 独立体系 |
| `v11_outer_mist_border` | 苍穹外沿·灰雾界廊 | 27 | 27 | 27 | `v11_above_sanctuary_anchor` | - | `minR:27` + 5T-1000T 独立V11体系 (`mod`) | E1 / 独立体系 |
| `v11_broken_sky_steppe` | 碎穹古原·残道荒台 | 27 | 27 | 27 | `v11_outer_mist_border` | - | `minR:27` + `flag_v11_purified_outer_mist` (`mod`) | E1 / 独立体系 |
| `v11_ashen_blood_river` | 灰血长河·枯骨渡口 | 27 | 27 | 27 | `v11_broken_sky_steppe` | - | `minR:27` + `flag_v11_purified_broken_sky` (`mod`) | E1 / 独立体系 |
| `v11_fallen_banner_ridge` | 折旗古岭·先驱遗垒 | 27 | 27 | 27 | `v11_ashen_blood_river` | - | `minR:27` + `flag_v11_purified_ashen_river` (`mod`) | E1 / 独立体系 |
| `v11_mirror_rift_canyon` | 映渊裂谷·虚实断层 | 27 | 27 | 27 | `v11_fallen_banner_ridge` | - | `minR:27` + `flag_v11_purified_fallen_banner` (`mod`) | E1 / 独立体系 |
| `v11_eerie_stele_sanctum` | 厄碑残殿·断代铭廊 | 27 | 28 | 27 | `v11_mirror_rift_canyon` | - | `minR:27` + `flag_v11_purified_mirror_rift` (`mod`) | E1 / 独立体系 |
| `v11_pale_fire_altar` | 苍炎祭坛·焚源古炉 | 27 | 28 | 27 | `v11_eerie_stele_sanctum` | - | `minR:27` + `flag_v11_purified_eerie_stele` (`mod`) | E1 / 独立体系 |
| `v11_source_mist_corridor` | 源雾长廊·蚀界重门 | 27 | 28 | 27 | `v11_pale_fire_altar` | - | `minR:27` + `flag_v11_purified_pale_fire` (`mod`) | E1 / 独立体系 |
| `v11_reflection_seal_domain` | 源头映照外域·封源古坛 | 27 | 28 | 27 | `v11_source_mist_corridor` | - | `minR:27` + `flag_v11_purified_source_corridor` (`mod`) | E1 / 独立体系 |
| `v11_gap_beginningless` | 无始无终之隙（隐藏挑战） | 27 | 29 | 27 | `v11_reflection_seal_domain` | - | `minR:27` + 三重隐藏线索旗标 (`mod`) | E1 / 独立体系 |
| `endgame_xianzun_domain` | 诡异仙尊厄域 | 26 | 26 | 26 | - | - | `minR:26` 纯首领禁域 (vanilla+Mod校准) | E1 / 正常 |
| `endgame_xianwang_domain` | 诡异仙王古渊 | 27 | 27 | 27 | - | - | `minR:27` 纯首领禁域 (vanilla+Mod校准) | E1 / 正常 |
| `endgame_quasidi_domain` | 诡异道祖黑域 | 28 | 28 | 28 | - | - | `minR:28` 纯首领禁域 (vanilla+Mod校准) | E1 / 正常 |
| `endgame_xiandi_domain` | 诡异仙帝荒墟 | 29 | 29 | 29 | - | - | `minR:29` 纯首领禁域 (vanilla+Mod校准) | E1 / 正常 |
| `endgame_jidao_domain` | 高原祭道厄土 | 29 | 29 | `jidao` | - | - | `minR:29` 独立祭道梯级 (vanilla+Mod独立校准) | E1 / 正常 |
| `endgame_beyond_jidao_domain` | 超脱祭道源海 | 29 | 29 | `beyond` | - | - | `minR:29` 独立祭道之上梯级 (vanilla+Mod独立校准) | E1 / 正常 |
