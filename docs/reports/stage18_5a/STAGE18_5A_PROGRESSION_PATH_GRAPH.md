# Stage 18.5-A｜真实合法成长路径与地图依赖图报告（Progression Path Graph）

- **核心依据**：[`realms.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/realms.ts)、[`maps.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/maps.ts)、[`realmSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/realmSystem.ts)、[`questSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/questSystem.ts)、[`pityAndSupplySystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/pityAndSupplySystem.ts)
- **关键分辨原则**：
  - **状态 A（合法压力/时间积累期）**：玩家当前战力暂时不足以越战某些怪/首领，但仍可安全挂机获得经验、属性点、装备与突破资源，等待积累足够后突破。
  - **状态 B（高优先进程阻断）**：没有任何合法成长路径能获取前置材料、地图或完成必要任务。

---

## 一、核心依赖同步链路验证（E1 / E3）

1. **`syncUnlockedMaps` 联动闭环**：突破边界（`attemptRealmBreakthrough`）、完成任务领奖（`claimQuestReward`）、离线结算与载入存档时，均触发 `syncUnlockedMaps` → `autoOfferMainQuests` → `syncQuestProgress`。
2. **`canAcceptQuest` 与 `plotFlags` 持久化**：主线序列与区域解锁旗标全量写入存档结构并伴随 `syncAllWorldLore`，重登不丢步。
3. **材料闭环审计**：全库 `162` 项所需材料中 **`0 项 unreachable_error`**，所有破境材料与任务要求均严格存在 `<= 当前境界` 的采集/制作/掉落源。

---

## 二、五大真实玩家主干成长路径全量图

```mermaid
flowchart LR
  P1["Path 1: R00-R06 基础期<br/>bamboo_forest -> blackwind_camp -> mountain_mine -> stone_valley"] --> P2["Path 2: R06-R12 凡人高阶<br/>crimson_mountain & 全技能/装备强化"]
  P2 --> P3["Path 3: R12-R18 入道前期<br/>spirit_mist_peaks(R13) -> stone_village(R13) -> great_wilderness(R14)"]
  P3 --> P4["Path 4: R16 百断山<br/>great_wilderness 5主线 -> baiduan_mountain(R16)"]
  P4 --> P5["Path 5: R17-R18 鲲鹏入八域<br/>kunpeng_nest(R17) -> beihai_outer..trial_sanctum(R18) -> 八域(R18/R19)"]
```

### 路径 1：R00 至 R06（淬体一重 → 锻骨圆满 → 通脉圆满）
- **进入条件**：初始新档默认 Vanilla（`perfect_zhetian: false`）起步，自由属性点 5，人物 Lv.1（`R00`）。
- **主要成长资源**：
  - 安全刷怪源：`wild_rabbit`（55 HP，Mod ON/OFF 均不放大，稳定提供人物 XP、修为、铜钱并累计 15 杀触发收服 `pet_bamboo_hound`）；
  - 五路采集（全 Mod 独立）：`gather_blood_grass`（止血草）、`mine_copper` / `mine_iron`、`chop_bamboo` / `chop_pine`、`hunt_small_game`、`fish_clear_stream`。
- **关键地图**：`novice_village`（安全区）→ `bamboo_forest`（R00）→ `blackwind_camp`（R01）→ `qingfeng_town` / `mountain_mine`（R02）→ `stone_valley`（R04）。
- **关键任务**：`q_main_1_first_weapon` → `q_main_2_bamboo_hunt` → `q_main_3_realm_break` → `q_main_4_bandit_chief`（兼支线 `q_side_gather_craft`）。
- **突破材料来源**：
  - `R0→R1`：`herb_blood_grass` ×3（采集 `gather_blood_grass` Lv.1）；
  - `R1→R2`：`pill_body_temper` ×1（炼丹或掉落）+ `mining >= 5, herbalism >= 5`；
  - `R2→R3`：`pill_body_temper` ×2 + `trialBossId: bandit_chief`（黑风寨）；
  - `R3→R4`：`pill_bone_marrow` ×1 + `woodcutting >= 10, hunting >= 10`；
  - `R4→R5`：`pill_bone_marrow` ×2 + `trialBossId: mine_guardian`（山间矿洞）；
  - `R5→R6`：`pill_meridian_open` ×2 + `fishing >= 15, mining >= 15`。
- **下一阶段解锁**：R06 解锁 `crimson_mountain`（赤焰山）。
- **阻断判定**：**无任何 B 类进程阻断**。原版全流程极顺滑；即使玩家提前主动打开 Mod，可通过“状态 A”机制挂机野兔 + 采集制作 + 道树/技能/等级积累后挑战首领，或暂时切回原版，绝不死锁。

### 路径 2：R06 至 R12（通脉圆满 → 先天 → 凝罡 → 武道天人·极境）
- **进入条件**：达到 `R06`（`crimson_mountain` 解锁）。
- **主要成长资源**：采矿 `mine_xuan_iron` / `mine_spirit_jade`、采药 `gather_fire_lotus`、打坐修为积累、功法突破（最多可装备至 8 门功法 / 6 戒槽）、装备强化。
- **关键地图**：R06–R12 主活动区围绕 `crimson_mountain` 展开，无新图解锁；突破 R12 后触发 `q_main_5_immortal_path` 并可夺得 `pet_flame_qilin`（击败 `crimson_demon_lord`）。
- **关键任务**：`q_main_5_immortal_path`。
- **突破材料来源**：`pill_meridian_open`（R07 + `stone_golem_king`）→ `pill_xiantian`（R08/R09，通过 `alch_xiantian` 炼制，`herbalism/woodcutting >= 20`）→ `pill_heaven_mortal`（R10/R11，`hunting/fishing >= 25`）→ `pill_spirit_awaken` ×1 + `crimson_demon_lord`（R12 破武试炼）。
- **下一阶段解锁**：R13 突破时 `stage` 晋升 `'immortal'`，开启 `spirit_mist_peaks` 与 Mod 第一卷序章 `stone_village`。
- **阻断判定**：**无 B 类阻断**（属于典型的状态 A：在赤焰山长期积累生活/战斗技能与装备，冲刺武道天人）。

### 路径 3：R12 至 R18（炼气期 → 筑基 → 金丹 → 元婴 → 化神 → 炼虚前期衔接）
- **进入条件**：突破至 `R13`（`stage = 'immortal'`，灵根觉醒）。
- **主要成长资源**：仙道修为率跃迁、`ore_spirit_jade`、`herb_immortal_medicine`、`mat_wilderness_bone`、`mat_primordial_blood` 与太古大荒装备。
- **关键地图**：
  - `spirit_mist_peaks`（R13，需注意 Mod ON 下校准偏弱 `P1 / ISSUE-02`，不妨碍推进）；
  - Mod 开启下 `stone_village`（R13，`flag_v1_relic_resonance`）→ `great_wilderness`（R14，洪荒灵原）→ `baiduan_mountain`（R16）→ `kunpeng_nest`（R17）。
- **关键任务**：`q_mod_v1_0_relic` → `q_mod_v1_1_shicun` → `q_mod_v1_2_wilderness` → `q_mod_v1_3_baiduan`。
- **突破材料来源**：
  - `R13`: `pill_foundation` ×1；`R14`: `pill_golden_core` ×1 + `mining/herbalism >= 30`；
  - `R15`/`R16`: 无突破丹药门槛（分别仅受 Mod 探索 `stone_village` 与 `great_wilderness` + 生活技能 `>= 36` 制约）；
  - `R17`: `pill_deity_trans` ×1 + `void_spirit_sovereign`（大荒首领，在 R16 地图已解锁之前即可在 R14 大荒打到）+ `baiduan_mountain` 探索完成；
  - `R18`: `pill_void_refine` ×1 + `mining/herbalism >= 45` + `kunpeng_nest` 探索完成。
- **阻断判定**：`spirit_mist_peaks` 偏弱（`P1`，属异常顺滑）；R17 鲲鹏巢面临 `ISSUE-03` 的 R18 数值压迫（Mod ON 高难需靠防秒道树或 R22 前切原版过渡，无永久死锁）。

### 路径 4：R16 百断山独立解锁路径
- **前置链路**：`stone_village` 全探索 + `R14` 进 `great_wilderness` -> 完成洪荒灵原全部 5 条 `main` 节点（`node_gw_enter_trail` ~ `node_gw_sovereign_trial`）-> 达到 `R16 元婴期·初期`（`REALMS[16].bonuses.unlockMaps` + `syncUnlockedMaps`）-> **即时解锁 `baiduan_mountain`**。
- **地图内成长与出口**：内部保留 **R17 校准基准**；完成 `baiduan_mountain` 全部探索与 `puz_bd_*` 后获 `flag_v1_northsea_chart`，同时解锁 `MOD_REALM_EXPLORATION_GATES[17]`（支撑 R16→R17 破境）与下阶 `kunpeng_nest` 剧情前提。
- **阻断判定**：**完全畅通（0 阻断 / PASS）**。

### 路径 5：R18 鲲鹏巢至下界八域路径
- **前置链路**：达 `R17` 且持 `flag_v1_northsea_chart` + 完成 `baiduan_mountain` -> 解锁 `kunpeng_nest`（完成 4 主线获 `flag_v1_kunpeng_qualified`）-> 突破至 **`R18 炼虚期·初期`** -> 串联解锁第二卷全图：
  `beihai_outer` (R18) → `kunpeng_outer_nest` (R18) → `kunpeng_outer_hall` (R18) → `kunpeng_core_zone` (R18) → `kunpeng_trial_sanctum` (R18) + 任务 `q_mod_v2_1` → `q_mod_v2_2` → `q_mod_v2_3`（终章）获 `flag_v2_kunpeng_trial_cleared`
  -> **正式开启下界八域入口**：`region_huang`（R18）→ `region_huo`（R18）→ `region_shi` / `region_cang`（minR 18 / 推荐 19）→ 突破 **R19 合体期** 后开启 `region_qing` / `lei` / `mo` / `xuan`（minR 19 / 推荐 20）→ 衔接 `upper_ascension_gate`（R19 上界）。
- **阻断判定**：主链全部畅通无 R19 隐藏锁死；唯一注意点为前缀门控 `kunpeng_nest` 在 R17 下遇 Mod R18 校准高墙（状态 A→需道树堆叠或切换原版策略，列入 `Stage 18.5-B` 调优）。
