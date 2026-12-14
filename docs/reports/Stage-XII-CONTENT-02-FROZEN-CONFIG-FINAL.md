# Stage XII-CONTENT-02-FROZEN-CONFIG-FINAL｜三条主通道正式实施规格

正式源码 d75c18c37bfea6ca071676e7a2ace07f96566efb，设计截止 af43cbd2c30169155594cd7d5ab2b245e09adb1c。以下参数固定，历史允许范围仅作溯源。IMPL-0 仅实现公共能力。正式注册分三篇进行。

## 1. 全局红线与 GPT 结构裁决冻结清单

1. **硬红线不变**：`REALMS.length === 30`、R29 内部十三阶、Schema 9 与六槽位、`WDCS1`、`24 主线 + 4 古地府` 地图数、`P0–P10` 权限机、`72` 条道痕（总额 `150`）、三研究 `100%` 上限、抗蚀上限 `0.85`、`M_gear <= 12.5`、`M_panel <= 6075`、既有环境乘区封底、古地府可选支线、`C01–C11` 真结局与坏结局只读锁、既有怪物基础三围均零改动。
2. **机关与道痕裁决**：完整保留既有 `puz_v12_soul_counterflow_array`、`puz_v12_four_poles_chains`、`dao_puz_m03`、`dao_puz_m09`；新增 `puz_v12_m02_jiuqu_return_array`（3 阶）、`puz_v12_m05_three_coffin_seal`（3 阶）、`puz_v12_m08_four_poles_coord_array`（4 阶），前三篇共 **5 套机关、12 个解谜阶段**；新增内容零道痕、零研究%。
3. **补充冻结规则 D01–D04**：
   - **D01**：葬坑守棺仙帝首次降至 `1%` 锁血后，在 `1%` 基础上**增加** `35% × reviveMult` 最大生命（完成机关+枢纽后增加 `18.2%`），`invulnerableSec = 0`，高额溢出伤害绝不跳过复苏或提前发奖。
   - **D02**：`state.volume12.xiiRelics` 为 9 件遗物唯一权威账本，零背包格位占用、不可售弃、严禁双份奖励。
   - **D03**：所有新增公共字段均设为可选，未配置时 100% 向后兼容，零影响前十一卷。
   - **D04**：V11 收藏成就漏发仅登记工程锚点，不在本轮修复。

---

## 地图与通关条件

共同要求 perfect_zhetian、仙人、R29。三入口同步，三道全部完成后方可进入 XII-10。各图环境系数 1。主线保留原 ID、目标、奖励及已领奖状态。首图仅深化引导。其余六图增加指定探索目标。接取与领奖分开，既有探索可追认，已领奖旧档可回补新节点。支线线索仅提示解法，不作硬锁。

| 地图 | ID | 前置 | 侵蚀/min | 采集 |
| --- | --- | --- | --- | --- |
| XII-01 万魂渡口 | xii_m01_wan_hun_ferry | flag_v12_entered_plateau_routes | 0.8 | gather_v12_soul_sand |
| XII-02 九曲沉魂河 | xii_m02_jiu_qu_soul_river | q_v12_ch1_01_wan_hun_ferry | 1 | gather_v12_soul_sand |
| XII-03 逆流古阵渊 | xii_m03_counterflow_abyss | q_v12_ch1_02_jiu_qu_river | 1.2 | 无 |
| XII-04 葬帝荒原 | xii_m04_emperor_burial_waste | flag_v12_entered_plateau_routes | 1.1 | gather_v12_burial_iron |
| XII-05 万帝沉眠陵 | xii_m05_myriad_emperor_mausoleum | q_v12_ch2_01_burial_waste | 1.3 | gather_v12_burial_iron |
| XII-06 黑棺献祭窟 | xii_m06_black_coffin_sacrifice_cavern | q_v12_ch2_02_emperor_mausoleum | 1.5 | 无 |
| XII-07 东极沉星土 | xii_m07_east_pole_sunken_star | flag_v12_entered_plateau_routes | 1.4 | gather_v12_star_vein_gold |
| XII-08 四极断界原 | xii_m08_four_poles_broken_plain | q_v12_ch3_01_east_pole | 1.6 | gather_v12_star_vein_gold |
| XII-09 镇狱天柱渊 | xii_m09_prison_pillar_abyss | q_v12_ch3_02_four_poles_plain | 1.8 | 无 |

| 主线 | NPC | 前置任务 | 原目标 | 追加目标 | 原奖励 |
| --- | --- | --- | --- | --- | --- |
| q_v12_ch1_01_wan_hun_ferry 第十二卷·魂河渡口初探 | npc_v12_ferry_watcher | 无 | explore node_v12_m01_ferry_anomaly ×1、kill v12_mob_soul_river_spirit ×2 | 无 | `{"copper":3000000,"items":[{"itemId":"mat_v12_soul_sand","count":3}]}` |
| q_v12_ch1_02_jiu_qu_river 九曲沉魂·无始断后遗痕 | npc_v12_ferry_watcher | q_v12_ch1_01_wan_hun_ferry | explore node_v12_m02_wushi_sword_trace ×1、kill v12_elite_soul_ferry_envoy ×1 | node_v12_m02_jiuqu_return_array | `{"copper":4000000,"items":[{"itemId":"pill_v12_clear_origin_elixir","count":1}]}` |
| q_v12_ch1_03_counterflow_abyss 魂河终局·击破逆流古阵 | npc_v12_ferry_watcher | q_v12_ch1_02_jiu_qu_river | explore node_v12_m03_counterflow_array ×1、boss v12_boss_soul_river_emperor ×1 | node_v12_m03_array_control_hub | `{"copper":6000000,"techniqueId":"tech_immortal_sutra","plotFlags":["flag_v12_ch1_channel_complete"]}` |
| q_v12_ch2_01_burial_waste 第十二卷·葬帝荒原勘测 | npc_v12_ferry_watcher | 无 | explore node_v12_m04_tomb_survey ×1、kill v12_mob_tomb_corpse_puppet ×2 | 无 | `{"copper":3500000,"items":[{"itemId":"mat_v12_burial_iron","count":3}]}` |
| q_v12_ch2_02_emperor_mausoleum 万帝沉眠·识破帝陵幻梦 | npc_v12_ferry_watcher | q_v12_ch2_01_burial_waste | explore node_v12_m05_illusion_guard ×1、kill v12_elite_tomb_corpse_king ×1 | node_v12_m05_three_coffin_seal | `{"copper":4500000,"items":[{"itemId":"pill_v12_clear_origin_elixir","count":1}]}` |
| q_v12_ch2_03_coffin_cavern 葬坑终局·段德留话与守棺战 | npc_v12_duande_remnant | q_v12_ch2_02_emperor_mausoleum | explore node_v12_m06_duande_counsel ×1、boss v12_boss_tomb_coffin_emperor ×1 | node_v12_m06_revival_altar_hub | `{"copper":7000000,"plotFlags":["flag_v12_ch2_channel_complete"]}` |
| q_v12_ch3_01_east_pole 第十二卷·东极沉星地脉 | npc_v12_ferry_watcher | 无 | explore node_v12_m07_east_pole_flow ×1、kill v12_mob_pole_vein_puppet ×2 | 无 | `{"copper":4000000,"items":[{"itemId":"mat_v12_star_vein_gold","count":3}]}` |
| q_v12_ch3_02_four_poles_plain 四极断界·纪元大祭预警 | npc_v12_ferry_watcher | q_v12_ch3_01_east_pole | explore node_v12_m08_epoch_warning ×1、kill v12_elite_pole_ominous_dao ×1 | node_v12_m08_four_poles_coord_array | `{"copper":5500000,"items":[{"itemId":"pill_v12_clear_origin_elixir","count":1}]}` |
| q_v12_ch3_03_prison_pillar 四极终局·斩链开高原裂隙 | npc_v12_ferry_watcher | q_v12_ch3_02_four_poles_plain | explore node_v12_m09_sever_four_chains ×1、boss v12_boss_four_poles_emperor ×1 | node_v12_m09_four_poles_law_hub | `{"copper":8000000,"plotFlags":["flag_v12_ch3_channel_complete"]}` |

## 探索登记表（9 复用，45 新增）

地图必须已开放且身处当地。每个节点均以 completedNodes 中的自身 ID 记录首次完成。flags 或 plotFlags 列出额外旗标。除 E 类外均无冷却及重复奖励。非定时交互无读条；谜题与对话在线主动完成。定时探索仅单次收尾。旧节点保留原有随机加成及可选古地府线索。每条既有节点道痕 1 点，研究栏空即无研究。机关奖励与同名新节点共用一次结算。XII-01 三选一共享完成记录与奖励。

| 资源简称 | 沉魂砂 | 葬土玄铁 | 沉星地脉金 | L1 | 清源稳神丹 | 净世莲心露 |
| --- | --- | --- | --- | --- | --- | --- |
| 物品 ID | mat_v12_soul_sand | mat_v12_burial_iron | mat_v12_star_vein_gold | mat_v12_primordial_l1_fragment | pill_v12_clear_origin_elixir | pill_v12_pure_lotus_dew |

### XII-01 万魂渡口 · xii_m01_wan_hun_ferry

| 节点 | 类型 | 前置任务和旗标 | 操作及耗时 | 判定 | 首次奖励及完成旗标 | 重复及冷却（秒） | 任务 / 机关 / Boss | 道痕 / 研究 | 剧情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| node_v12_m01_ferry_anomaly 渡口魂流观测 | old 主线 | q_v12_ch1_01_wan_hun_ferry | timed_observation / 2s | 观测完毕 | `{"copper":1500000,"items":[{"itemId":"mat_v12_soul_sand","count":2}],"plotFlags":["flag_v12_m01_ferry_checked","flag_v12_netherworld_clue_found"],"cultivationXp":0,"randomStatBonusPct":0.01}` | 无 | q_v12_ch1_01_wan_hun_ferry / 无 / 无 | dao_node_m01 / 无 | 黑雾倒吸渡口残魂，流向直指河底深处。 |
| node_v12_m01_abandoned_ferry 无主古渡船 | C 支线 | flag_v12_m01_ferry_checked | timed_observation / 4s | 勘查渡船 | `{"copper":800000,"mat_v12_soul_sand":2,"flags":["flag_v12_m01_ferry_boat_inspected"]}` | 无 | q_v12_side_m01_unreturned_ferry / 无 / 无 | 无 / 无 | 船舷刻满失踪摆渡人的焦急记号。 |
| node_v12_m01_lost_soul_lantern 失落的引魂灯 | C 支线 | q_v12_side_m01_unreturned_ferry,flag_v12_m01_ferry_boat_inspected | timed_observation / 5s | 修复灯芯 | `{"copper":1000000,"mat_v12_soul_sand":2,"flags":["flag_v12_m01_lantern_repaired"]}` | 无 | q_v12_side_m01_unreturned_ferry / 无 / 无 | 无 / 无 | 灯火重燃，照出被强行牵引的亡魂轨迹。 |
| node_v12_m01_ferryman_soul_imprint 渡者遗留的魂印 | C 支线(补) | q_v12_side_m01_unreturned_ferry,flag_v12_m01_lantern_repaired | investigate / 即时 | 读取遗言 | `{"copper":1200000,"flags":["flag_v12_m01_ferryman_testament"]}` | 无 | q_v12_side_m01_unreturned_ferry / 机关线索A / 无 | 无 / 无 | 渡者临终留印：魂河并非归墟，而是转运通道。 |
| node_v12_m01_nameless_remnant 无名残魂 | D 隐藏 | flag_v12_m01_ferry_checked | npc_dialogue（3分支） / 即时 | 任选安抚/询问/静观 | `{"copper":1500000,"mat_v12_soul_sand":3,"flags":["flag_v12_hid_m01_homeland_done"]}` | 无 | 独立隐藏 / 无 / 无 | 无 / 无 | 隐藏事件《仍记得故乡的人》，三分支均不锁遗物。 |
| node_v12_m01_soul_sand_shoal 沉魂砂浅滩 | E 可重复 | flag_v12_m01_ferry_checked | timed_observation / 15s (CD 60s) | 完成采集 | `{"copper":800000,"mat_v12_soul_sand":3}` | `{"durationSec":15,"cooldownSec":60,"copper":350000,"material":"mat_v12_soul_sand","qty":[2,3],"L1Chance":0}` | 无 / 无 / 无 | 无 / 无 | 潮汐退去后显露的沉魂砂沉积浅滩。 |

### XII-02 九曲沉魂河 · xii_m02_jiu_qu_soul_river

| 节点 | 类型 | 前置任务和旗标 | 操作及耗时 | 判定 | 首次奖励及完成旗标 | 重复及冷却（秒） | 任务 / 机关 / Boss | 道痕 / 研究 | 剧情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| node_v12_m02_wushi_sword_trace 九曲魂流观测（无始剑痕） | old 主线 | q_v12_ch1_02_jiu_qu_river | timed_observation / 2s | 观测完毕 | `{"copper":1500000,"plotFlags":["flag_v12_sage_wushi_mark","flag_v12_m02_flow_verified"],"cultivationXp":0,"randomStatBonusPct":0.01}` | 无 | q_v12_ch1_02_jiu_qu_river / 机关线索B / 无 | dao_node_m02 / 无 | 河道九折处残存古帝剑痕，勉强挡住部分逆流。 |
| node_v12_m02_jiuqu_return_array 沉魂回流阵 | A 主线(机) | q_v12_ch1_02_jiu_qu_river,flag_v12_m02_flow_verified | puzzle_trial / 多阶在线 | 破3阶段机关 | `{"copper":2000000,"mat_v12_soul_sand":3,"flags":["flag_v12_puz_m02_jiuqu_cleared"]}` | 无 | q_v12_ch1_02_jiu_qu_river(深化) / puz_v12_m02_jiuqu_return_array / 魂河Boss削弱 | 无 / 无 | 校准引魂/沉魂/逆流三阵眼，削弱守关护盾。 |
| node_v12_m02_epoch_echo_stone 纪元残响石 | C 支线 | flag_v12_m02_flow_verified | timed_observation / 5s | 录存残响 | `{"copper":1000000,"mat_v12_soul_sand":2,"flags":["flag_v12_m02_epoch_echo_logged"]}` | 无 | q_v12_side_m02_forgotten_epoch / 机关线索C / 无 | 无 / 无 | 残响石内封存着三个不同纪元的失魂呼救。 |
| node_v12_m02_three_epoch_flow_compare 三纪元魂流对照 | C 支线(补) | q_v12_side_m02_forgotten_epoch,flag_v12_m02_epoch_echo_logged | timed_observation / 6s | 完成对照 | `{"copper":1200000,"mat_v12_primordial_l1_fragment":1,"flags":["flag_v12_m02_epoch_flow_compared"]}` | 无 | q_v12_side_m02_forgotten_epoch / 无 / 无 | 无 / 无 | 对比三纪元流向，证实收割周期高度一致。 |
| node_v12_m02_counterflow_islet 逆流孤岛 | D 隐藏 | flag_v12_puz_m02_jiuqu_cleared | investigate / 即时 | 登岛探查 | `{"copper":1600000,"mat_v12_soul_sand":3,"flags":["flag_v12_hid_m02_islet_done"]}` | 无 | 独立隐藏 / 无 / 无 | 无 / 无 | 孤岛阵碑刻着前代修士抵御魂流消解的短诗。 |
| node_v12_m02_remnant_cluster 残魂凝聚区 | E 可重复 | flag_v12_m02_flow_verified | timed_observation / 18s (CD 75s) | 采集残砂 | `{"copper":900000,"mat_v12_soul_sand":3}` | `{"durationSec":18,"cooldownSec":75,"copper":450000,"material":"mat_v12_soul_sand","qty":[2,3],"L1Chance":0.12}` | 无 / 无 / 无 | 无 / 无 | 九曲回旋处积聚的浓密魂砂与微弱污染碎屑。 |

### XII-03 逆流古阵渊 · xii_m03_counterflow_abyss

| 节点 | 类型 | 前置任务和旗标 | 操作及耗时 | 判定 | 首次奖励及完成旗标 | 重复及冷却（秒） | 任务 / 机关 / Boss | 道痕 / 研究 | 剧情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| node_v12_m03_counterflow_array 逆流古阵观测 | old 主线 | q_v12_ch1_03_counterflow_abyss | puzzle_trial（既有单阶） / 在线 | 破既有单阶阵 | `{"copper":1500000,"plotFlags":["flag_v12_m03_array_cleared"],"cultivationXp":0,"randomStatBonusPct":0.01}` | 无 | q_v12_ch1_03_counterflow_abyss / puz_v12_soul_counterflow_array / 无 | dao_node_m03 / 无 | 既有逆流古阵渊主阵眼观测与破解。 |
| node_v12_m03_array_control_hub 古阵控制枢纽 | B 主线 | q_v12_ch1_03_counterflow_abyss,flag_v12_m03_array_cleared | timed_observation / 6s | 切断分流枢纽 | `{"copper":1800000,"mat_v12_soul_sand":3,"flags":["flag_v12_m03_hub_suppressed"]}` | 无 | q_v12_ch1_03_counterflow_abyss(深化) / 无 / 魂河Boss削弱 | 无 / 无 | 强行压制古阵渊中枢，削弱守御仙帝万魂护盾。 |
| node_v12_m03_soul_stele_shard 镇魂碑残片 | C 支线 | flag_v12_m03_array_cleared | timed_observation / 5s | 收集碑片 | `{"copper":1100000,"mat_v12_soul_sand":2,"flags":["flag_v12_m03_stele_shard_found"]}` | 无 | q_v12_side_m03_upstream_walker / 无 / 战前准备前置 | 无 / 无 | 残碑铭文记载了稳固神魂抵抗侵袭的法门。 |
| node_v12_m03_walker_final_record 逆行者的最终记录 | C 支线(补) | q_v12_side_m03_upstream_walker,flag_v12_m03_stele_shard_found | investigate / 即时 | 破译遗录 | `{"copper":1400000,"mat_v12_primordial_l1_fragment":1,"flags":["flag_v12_m03_walker_record_read"]}` | 无 | q_v12_side_m03_upstream_walker / 无 / 魂河Boss支线削弱 | 无 / 无 | 古代逆行者止步于古阵渊前，留下破盾要点。 |
| node_v12_m03_abyss_upstream_walker 深渊中的逆行者 | D 隐藏 | flag_v12_m03_hub_suppressed | npc_dialogue / 即时 | 与残影对话 | `{"copper":1800000,"pill_v12_clear_origin_elixir":1,"flags":["flag_v12_hid_m03_walker_done"]}` | 无 | 独立隐藏 / 无 / 无 | 无 / 无 | 深渊边沿一缕不灭残影向后来者致意。 |
| node_v12_m03_array_rune_residue 魂河阵纹残留 | E 可重复 | flag_v12_m03_array_cleared | timed_observation / 20s (CD 90s) | 收集阵屑 | `{"copper":1000000,"mat_v12_soul_sand":3}` | `{"durationSec":20,"cooldownSec":90,"copper":550000,"material":"mat_v12_soul_sand","qty":3,"L1Chance":0.18}` | 无 / 无 / 无 | 无 / 无 | 古阵溃散后不断析出的沉魂砂与阵纹微屑。 |

### XII-04 葬帝荒原 · xii_m04_emperor_burial_waste

| 节点 | 类型 | 前置任务和旗标 | 操作及耗时 | 判定 | 首次奖励及完成旗标 | 重复及冷却（秒） | 任务 / 机关 / Boss | 道痕 / 研究 | 剧情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| node_v12_m04_tomb_survey 帝尸异常调查 | old 主线 | q_v12_ch2_01_burial_waste | timed_observation / 2s | 调查完毕 | `{"copper":1500000,"items":[{"itemId":"mat_v12_burial_iron","count":2}],"plotFlags":["flag_v12_m04_tomb_surveyed","flag_v12_netherworld_clue_found"],"cultivationXp":0,"randomStatBonusPct":0.01}` | 无 | q_v12_ch2_01_burial_waste / 无 / 无 | dao_node_m04 / 无 | 荒原帝尸并未自然腐朽，反而呈现被收容转化迹象。 |
| node_v12_m04_nameless_tomb_stele 无名葬碑 | C 支线 | flag_v12_m04_tomb_surveyed | timed_observation / 4s | 拓印残碑 | `{"copper":900000,"mat_v12_burial_iron":2,"flags":["flag_v12_m04_stele_rubbed"]}` | 无 | q_v12_side_m04_nameless_emperor / 无 / 无 | 无 / 无 | 残碑刻意抹去了帝号，仅留守土不退四字。 |
| node_v12_m04_emperor_bone_deposit 帝骨沉积区 | C 支线 | q_v12_side_m04_nameless_emperor,flag_v12_m04_stele_rubbed | timed_observation / 5s | 鉴别遗骨 | `{"copper":1100000,"mat_v12_burial_iron":2,"flags":["flag_v12_m04_bones_identified"]}` | 无 | q_v12_side_m04_nameless_emperor / 机关线索A / 无 | 无 / 无 | 辨识原创古帝战甲与断戟，确认为自封防堕者。 |
| node_v12_m04_ancient_war_scars 古代帝战残痕 | C 支线(补) | q_v12_side_m04_nameless_emperor,flag_v12_m04_bones_identified | investigate / 即时 | 还原生平 | `{"copper":1300000,"flags":["flag_v12_m04_emperor_life_restored"]}` | 无 | q_v12_side_m04_nameless_emperor / 无 / 无 | 无 / 无 | 拼合无名古帝生平，明确葬坑实为收容转化场。 |
| node_v12_m04_untainted_remains 未被侵染的遗骸 | D 隐藏 | flag_v12_m04_tomb_surveyed | npc_dialogue / 即时 | 礼敬遗骸 | `{"copper":1600000,"mat_v12_burial_iron":3,"flags":["flag_v12_hid_m04_untainted_done"]}` | 无 | 独立隐藏 / 无 / 无 | 无 / 无 | 一具以纯粹道火自焚防侵染的原创无名古帝遗骸。 |
| node_v12_m04_burial_soil_stratum 葬土沉积层 | E 可重复 | flag_v12_m04_tomb_surveyed | timed_observation / 15s (CD 60s) | 采集玄铁 | `{"copper":900000,"mat_v12_burial_iron":3}` | `{"durationSec":15,"cooldownSec":60,"copper":400000,"material":"mat_v12_burial_iron","qty":[2,3],"L1Chance":0}` | 无 / 无 / 无 | 无 / 无 | 帝血浸染亿万年而成的葬土玄铁浅层矿脉。 |

### XII-05 万帝沉眠陵 · xii_m05_myriad_emperor_mausoleum

| 节点 | 类型 | 前置任务和旗标 | 操作及耗时 | 判定 | 首次奖励及完成旗标 | 重复及冷却（秒） | 任务 / 机关 / Boss | 道痕 / 研究 | 剧情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| node_v12_m05_illusion_guard 沉眠古棺调查 | old 主线 | q_v12_ch2_02_emperor_mausoleum | timed_observation / 2s | 调查完毕 | `{"copper":1500000,"plotFlags":["flag_v12_m05_illusion_resisted"],"cultivationXp":0,"randomStatBonusPct":0.01}` | 无 | q_v12_ch2_02_emperor_mausoleum / 机关线索B / 无 | dao_node_m05 / res_pri_m05_illusion | 探查万帝沉眠陵棺群，辨别三类截然不同的古棺状态。 |
| node_v12_m05_three_coffin_seal 三棺封印阵 | A 主线(机) | q_v12_ch2_02_emperor_mausoleum,flag_v12_m05_illusion_resisted | puzzle_trial / 多阶在线 | 破3阶段机关 | `{"copper":2200000,"mat_v12_burial_iron":3,"flags":["flag_v12_puz_m05_coffins_sealed"]}` | 无 | q_v12_ch2_02_emperor_mausoleum(深化) / puz_v12_m05_three_coffin_seal / 葬坑Boss削弱 | 无 / 无 | 依证据分别处置寂灭/回生/黑祭三棺，削弱守棺复苏。 |
| node_v12_m05_coffin_eulogy 古棺祭文 | C 支线 | flag_v12_m05_illusion_resisted | timed_observation / 5s | 译读祭文 | `{"copper":1100000,"mat_v12_burial_iron":2,"flags":["flag_v12_m05_eulogy_decoded"]}` | 无 | q_v12_side_m05_last_voice_in_coffin / 机关线索C / 无 | 无 / 无 | 祭文揭露部分古棺并非自然入殓，而是被外力封存。 |
| node_v12_m05_mausoleum_seal_log 沉眠陵封棺记录 | C 支线(补) | q_v12_side_m05_last_voice_in_coffin,flag_v12_m05_eulogy_decoded | timed_observation / 6s | 核对封棺录 | `{"copper":1300000,"mat_v12_primordial_l1_fragment":1,"flags":["flag_v12_m05_seal_log_checked"]}` | 无 | q_v12_side_m05_last_voice_in_coffin / 无 / 无 | 无 / 无 | 封棺录标明了三类古棺的正确压制与断流手法。 |
| node_v12_m05_sealed_emperor_will 被封存的帝念 | D 隐藏 | flag_v12_puz_m05_coffins_sealed | npc_dialogue / 即时 | 承接帝念 | `{"copper":1700000,"mat_v12_burial_iron":3,"flags":["flag_v12_hid_m05_will_done"]}` | 无 | 独立隐藏 / 无 / 无 | 无 / 无 | 一缕清醒帝念警示黑棺窟的回生祭阵尚未停歇。 |
| node_v12_m05_coffin_periphery 沉眠棺群外围 | E 可重复 | flag_v12_m05_illusion_resisted | timed_observation / 18s (CD 75s) | 采集外围材 | `{"copper":1000000,"mat_v12_burial_iron":3}` | `{"durationSec":18,"cooldownSec":75,"copper":500000,"material":"mat_v12_burial_iron","qty":[2,3],"L1Chance":0.12}` | 无 / 无 / 无 | 无 / 无 | 棺群外围剥落的封棺铁屑与微弱污染尘埃。 |

### XII-06 黑棺献祭窟 · xii_m06_black_coffin_sacrifice_cavern

| 节点 | 类型 | 前置任务和旗标 | 操作及耗时 | 判定 | 首次奖励及完成旗标 | 重复及冷却（秒） | 任务 / 机关 / Boss | 道痕 / 研究 | 剧情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| node_v12_m06_duande_counsel 黑棺献祭阵（段德示警） | old 主线 | q_v12_ch2_03_coffin_cavern | npc_dialogue / 即时 | 与段德残影对话 | `{"copper":1500000,"plotFlags":["flag_v12_sage_duande_mark","flag_v12_m06_altar_broken"],"cultivationXp":0,"randomStatBonusPct":0.01}` | 无 | q_v12_ch2_03_coffin_cavern / 无 / 无 | dao_node_m06 / res_rev_m06_duande | 段德残影点破黑棺献祭窟正在抽取帝尸余温。 |
| node_v12_m06_revival_altar_hub 回生祭阵枢纽 | B 主线 | q_v12_ch2_03_coffin_cavern,flag_v12_m06_altar_broken | timed_observation / 6s | 阻断回生脉 | `{"copper":2000000,"mat_v12_burial_iron":3,"flags":["flag_v12_m06_revival_hub_cut"]}` | 无 | q_v12_ch2_03_coffin_cavern(深化) / 无 / 葬坑Boss削弱 | 无 / 无 | 斩断祭阵外围输液支脉，削弱守棺仙帝回生比例。 |
| node_v12_m06_emperor_seal_ruins 帝尸封禁遗迹 | C 支线 | flag_v12_m06_altar_broken | timed_observation / 5s | 查勘封禁阵 | `{"copper":1200000,"mat_v12_burial_iron":2,"flags":["flag_v12_m06_seal_ruins_checked"]}` | 无 | q_v12_side_m06_beyond_black_coffin / 无 / 战前准备前置 | 无 / 无 | 封禁遗迹显示多具古棺的能量被定向抽离。 |
| node_v12_m06_altar_power_outflow 祭阵力量去向 | C 支线(补) | q_v12_side_m06_beyond_black_coffin,flag_v12_m06_seal_ruins_checked | investigate / 即时 | 追踪去向 | `{"copper":1500000,"mat_v12_primordial_l1_fragment":1,"flags":["flag_v12_m06_outflow_traced"]}` | 无 | q_v12_side_m06_beyond_black_coffin / 无 / 葬坑Boss支线削弱 | 无 / 无 | 确认力量流向未知深处，并掌握压制局部回生的诀窍。 |
| node_v12_m06_empty_coffin_outside 祭阵之外的空棺 | D 隐藏 | flag_v12_m06_revival_hub_cut | investigate / 即时 | 查验空棺 | `{"copper":1900000,"pill_v12_clear_origin_elixir":1,"flags":["flag_v12_hid_m06_empty_coffin_done"]}` | 无 | 独立隐藏 / 无 / 无 | 无 / 无 | 一口完好无损却早已空置的古棺，内壁刻有外移坐标。 |
| node_v12_m06_black_coffin_residue 黑棺残留物 | E 可重复 | flag_v12_m06_altar_broken | timed_observation / 20s (CD 90s) | 收集残铁 | `{"copper":1100000,"mat_v12_burial_iron":3}` | `{"durationSec":20,"cooldownSec":90,"copper":600000,"material":"mat_v12_burial_iron","qty":3,"L1Chance":0.18}` | 无 / 无 / 无 | 无 / 无 | 献祭窟边缘凝结的葬土玄铁块与黑雾碎屑。 |

### XII-07 东极沉星土 · xii_m07_east_pole_sunken_star

| 节点 | 类型 | 前置任务和旗标 | 操作及耗时 | 判定 | 首次奖励及完成旗标 | 重复及冷却（秒） | 任务 / 机关 / Boss | 道痕 / 研究 | 剧情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| node_v12_m07_east_pole_flow 东极法则观测 | old 主线 | q_v12_ch3_01_east_pole | timed_observation / 2s | 观测完毕 | `{"copper":1500000,"items":[{"itemId":"mat_v12_star_vein_gold","count":2}],"plotFlags":["flag_v12_m07_east_mapped"],"cultivationXp":0,"randomStatBonusPct":0.01}` | 无 | q_v12_ch3_01_east_pole / 无 / 无 | dao_node_m07 / 无 | 东极浮土星辰法则呈人工锚定特征，牵引周天坐标。 |
| node_v12_m07_sunken_star_ruins 沉星遗迹 | C 支线 | flag_v12_m07_east_mapped | timed_observation / 4s | 勘测遗迹 | `{"copper":1000000,"mat_v12_star_vein_gold":2,"flags":["flag_v12_m07_star_ruins_checked"]}` | 无 | q_v12_side_m07_unfalling_star / 无 / 无 | 无 / 无 | 遗迹星轨铭文记录着浮土被改作空间锚的始末。 |
| node_v12_m07_ancient_boundary_stele 古代定界碑 | C 支线 | q_v12_side_m07_unfalling_star,flag_v12_m07_star_ruins_checked | timed_observation / 5s | 校对碑文 | `{"copper":1200000,"mat_v12_star_vein_gold":2,"flags":["flag_v12_m07_boundary_stele_read"]}` | 无 | q_v12_side_m07_unfalling_star / 机关线索A / 无 | 无 / 无 | 定界碑标注了“东极定位”的原始基准方位。 |
| node_v12_m07_star_rune_restore 沉星阵纹复原 | C 支线(补) | q_v12_side_m07_unfalling_star,flag_v12_m07_boundary_stele_read | investigate / 即时 | 复原阵纹 | `{"copper":1400000,"flags":["flag_v12_m07_star_rune_restored"]}` | 无 | q_v12_side_m07_unfalling_star / 无 / 无 | 无 / 无 | 复原沉星古纹，确认东极锚点曾用来抵御空间崩塌。 |
| node_v12_m07_immovable_star 不动之星 | D 隐藏 | flag_v12_m07_east_mapped | investigate / 即时 | 观测星核 | `{"copper":1700000,"mat_v12_star_vein_gold":3,"flags":["flag_v12_hid_m07_star_done"]}` | 无 | 独立隐藏 / 无 / 无 | 无 / 无 | 唯一抗拒牵引的微光星核，记录着远古定界誓言。 |
| node_v12_m07_sunken_star_ore 沉星矿层 | E 可重复 | flag_v12_m07_east_mapped | timed_observation / 15s (CD 60s) | 采集星金 | `{"copper":1000000,"mat_v12_star_vein_gold":3}` | `{"durationSec":15,"cooldownSec":60,"copper":450000,"material":"mat_v12_star_vein_gold","qty":[2,3],"L1Chance":0}` | 无 / 无 / 无 | 无 / 无 | 沉星碎裂处析出的高纯度沉星地脉金矿层。 |

### XII-08 四极断界原 · xii_m08_four_poles_broken_plain

| 节点 | 类型 | 前置任务和旗标 | 操作及耗时 | 判定 | 首次奖励及完成旗标 | 重复及冷却（秒） | 任务 / 机关 / Boss | 道痕 / 研究 | 剧情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| node_v12_m08_epoch_warning 断界坐标调查 | old 主线 | q_v12_ch3_02_four_poles_plain | timed_observation / 2s | 调查完毕 | `{"copper":1500000,"plotFlags":["flag_v12_m08_warning_seen"],"cultivationXp":0,"randomStatBonusPct":0.01}` | 无 | q_v12_ch3_02_four_poles_plain / 机关线索B / 无 | dao_node_m08 / 无 | 断界原空间裂谷密布，四极坐标呈系统性偏移。 |
| node_v12_m08_four_poles_coord_array 四极坐标阵 | A 主线(机) | q_v12_ch3_02_four_poles_plain,flag_v12_m08_warning_seen | puzzle_trial / 4阶在线 | 破4阶段机关 | `{"copper":2500000,"mat_v12_star_vein_gold":3,"flags":["flag_v12_puz_m08_coords_calibrated"]}` | 无 | q_v12_ch3_02_four_poles_plain(深化) / puz_v12_m08_four_poles_coord_array / 四极Boss削弱 | 无 / 无 | 依次校准东/南/西/北四极阵位，削弱镇狱仙帝压制。 |
| node_v12_m08_shattered_boundary_stele 破碎界碑 | C 支线 | flag_v12_m08_warning_seen | timed_observation / 5s | 拼合界碑 | `{"copper":1200000,"mat_v12_star_vein_gold":2,"flags":["flag_v12_m08_broken_stele_read"]}` | 无 | q_v12_side_m08_beyond_broken_plain / 机关线索C / 无 | 无 / 无 | 碎碑记载着南极维系与西极阻隔的古老刻度。 |
| node_v12_m08_lost_realm_coords 失落界域坐标 | C 支线(补) | q_v12_side_m08_beyond_broken_plain,flag_v12_m08_broken_stele_read | timed_observation / 6s | 推演坐标 | `{"copper":1400000,"mat_v12_primordial_l1_fragment":1,"flags":["flag_v12_m08_lost_coords_mapped"]}` | 无 | q_v12_side_m08_beyond_broken_plain / 无 / 无 | 无 / 无 | 还原断界彼端失落古界残存坐标，证实外围空间被重编。 |
| node_v12_m08_rift_interlayer_ruins 夹层中的遗迹 | D 隐藏 | flag_v12_puz_m08_coords_calibrated | investigate / 即时 | 探查夹层 | `{"copper":1800000,"mat_v12_star_vein_gold":3,"flags":["flag_v12_hid_m08_interlayer_done"]}` | 无 | 独立隐藏 / 无 / 无 | 无 / 无 | 空间夹层封存着一块未受污染的古界星图碎片。 |
| node_v12_m08_domain_rift 界域裂隙 | E 可重复 | flag_v12_m08_warning_seen | timed_observation / 18s (CD 75s) | 采集裂隙材 | `{"copper":1100000,"mat_v12_star_vein_gold":3}` | `{"durationSec":18,"cooldownSec":75,"copper":550000,"material":"mat_v12_star_vein_gold","qty":[2,3],"L1Chance":0.12}` | 无 / 无 / 无 | 无 / 无 | 裂隙边缘周期性喷吐的地脉金砂与空间碎屑。 |

### XII-09 镇狱天柱渊 · xii_m09_prison_pillar_abyss

| 节点 | 类型 | 前置任务和旗标 | 操作及耗时 | 判定 | 首次奖励及完成旗标 | 重复及冷却（秒） | 任务 / 机关 / Boss | 道痕 / 研究 | 剧情 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| node_v12_m09_sever_four_chains 天柱镇锁调查 | old 主线 | q_v12_ch3_03_prison_pillar | puzzle_trial（既有单阶） / 在线 | 破既有单阶锁 | `{"copper":1500000,"plotFlags":["flag_v12_sage_four_poles_mark","flag_v12_m09_chains_cut"],"cultivationXp":0,"randomStatBonusPct":0.01}` | 无 | q_v12_ch3_03_prison_pillar / puz_v12_four_poles_chains / 无 | dao_node_m09 / 无 | 既有镇狱天柱渊主锁链解封与调查。 |
| node_v12_m09_four_poles_law_hub 四极法则枢纽 | B 主线 | q_v12_ch3_03_prison_pillar,flag_v12_m09_chains_cut | timed_observation / 6s | 泄压法则枢纽 | `{"copper":2200000,"mat_v12_star_vein_gold":3,"flags":["flag_v12_m09_law_hub_vented"]}` | 无 | q_v12_ch3_03_prison_pillar(深化) / 无 / 四极Boss削弱 | 无 / 无 | 卸载天柱核心法则压制，削弱守关Boss护界减伤。 |
| node_v12_m09_pillar_rune_carving 天柱阵纹遗刻 | C 支线 | flag_v12_m09_chains_cut | timed_observation / 5s | 临摹阵纹 | `{"copper":1300000,"mat_v12_star_vein_gold":2,"flags":["flag_v12_m09_pillar_carving_read"]}` | 无 | q_v12_side_m09_pillar_end_coords / 无 / 战前准备前置 | 无 / 无 | 天柱底部的古老遗刻记录着四极合流的几何法门。 |
| node_v12_m09_pillar_seal_history 天柱镇锁历史记录 | C 支线(补) | q_v12_side_m09_pillar_end_coords,flag_v12_m09_pillar_carving_read | investigate / 即时 | 归档历史 | `{"copper":1600000,"mat_v12_primordial_l1_fragment":1,"flags":["flag_v12_m09_seal_history_logged"]}` | 无 | q_v12_side_m09_pillar_end_coords / 无 / 四极Boss支线削弱 | 无 / 无 | 查明四极原本用于定界，后被外力改作三道门户。 |
| node_v12_m09_coords_beyond_poles 四极之外的坐标 | D 隐藏 | flag_v12_m09_law_hub_vented | investigate / 即时 | 解析远方坐标 | `{"copper":2000000,"pill_v12_clear_origin_elixir":1,"flags":["flag_v12_hid_m09_beyond_done"]}` | 无 | 独立隐藏 / 无 / 无 | 无 / 无 | 四极坐标之外出现一处灰雾边境的微弱共振点。 |
| node_v12_m09_pillar_law_residue 天柱法则残片 | E 可重复 | flag_v12_m09_chains_cut | timed_observation / 20s (CD 90s) | 采集法则屑 | `{"copper":1200000,"mat_v12_star_vein_gold":3}` | `{"durationSec":20,"cooldownSec":90,"copper":650000,"material":"mat_v12_star_vein_gold","qty":3,"L1Chance":0.18}` | 无 / 无 / 无 | 无 / 无 | 天柱锁链松动后周期落下的地脉金与微弱污染碎屑。 |

## 九项独立支线、遗物与成就

支线触发节点可先探后接，已满足目标按节点记录追认。支线 claimed 后不重发。每件遗物由对应支线唯一发放，仅记 xiiRelics（itemId、code、channel、acquiredAt、sourceId）。成就按权威收藏集合同步，奖励与 xiiCollectionAchievements 的 unlockedAt、rewarded 同步提交。称号三道溯源者严格零属性、零乘区。

| 任务 | 名称与地图 | 触发 | 目标 | 遗物 | 奖励 |
| --- | --- | --- | --- | --- | --- |
| q_v12_side_m01_unreturned_ferry | 《无人归来的渡口》（XII-01） | 地图面板/调查 node_v12_m01_abandoned_ferry 触发；前置 flag_v12_m01_ferry_checked | 1. 勘查无主古渡船 → 2. 修复失落引魂灯 → 3. 读取渡者遗留魂印 | XII-C01 【残缺引魂灯】 | `{"copper":3000000,"mat_v12_soul_sand":4,"relic":"relic_xii_c01_broken_soul_lantern"}` |
| q_v12_side_m02_forgotten_epoch | 《被遗忘的纪元》（XII-02） | 调查 node_v12_m02_epoch_echo_stone 触发；前置 flag_v12_m02_flow_verified | 1. 录存纪元残响石 → 2. 完成三纪元魂流对照 | XII-C02 【九曲魂纹石】 | `{"copper":3500000,"mat_v12_soul_sand":4,"mat_v12_primordial_l1_fragment":1,"relic":"relic_xii_c02_jiuqu_soul_stone"}` |
| q_v12_side_m03_upstream_walker | 《逆流而上的人》（XII-03） | 调查 node_v12_m03_soul_stele_shard 触发；前置 flag_v12_m03_array_cleared | 1. 收集镇魂碑残片 → 2. 破译逆行者的最终记录 | XII-C03 【逆流镇魂碑】 | `{"copper":4000000,"pill_v12_clear_origin_elixir":1,"flags":["flag_v12_prep_soul_river_ready"],"relic":"relic_xii_c03_counterflow_stele"}` |
| q_v12_side_m04_nameless_emperor | 《没有名字的帝者》（XII-04） | 调查 node_v12_m04_nameless_tomb_stele 触发；前置 flag_v12_m04_tomb_surveyed | 1. 拓印无名葬碑 → 2. 鉴别帝骨沉积区 → 3. 还原古代帝战残痕 | XII-C04 【无名帝碑拓片】 | `{"copper":3500000,"mat_v12_burial_iron":4,"relic":"relic_xii_c04_nameless_emperor_rubbing"}` |
| q_v12_side_m05_last_voice_in_coffin | 《棺中最后的声音》（XII-05） | 调查 node_v12_m05_coffin_eulogy 触发；前置 flag_v12_m05_illusion_resisted | 1. 译读古棺祭文 → 2. 核对沉眠陵封棺记录 | XII-C05 【沉眠古棺祭文】 | `{"copper":4000000,"mat_v12_burial_iron":4,"mat_v12_primordial_l1_fragment":1,"relic":"relic_xii_c05_slumber_coffin_eulogy"}` |
| q_v12_side_m06_beyond_black_coffin | 《黑棺之外》（XII-06） | 调查 node_v12_m06_emperor_seal_ruins 触发；前置 flag_v12_m06_altar_broken | 1. 查勘帝尸封禁遗迹 → 2. 追踪祭阵力量去向 | XII-C06 【黑棺封禁残印】 | `{"copper":4500000,"pill_v12_clear_origin_elixir":1,"flags":["flag_v12_prep_tomb_coffin_ready"],"relic":"relic_xii_c06_black_coffin_seal_shard"}` |
| q_v12_side_m07_unfalling_star | 《永不坠落的星辰》（XII-07） | 调查 node_v12_m07_sunken_star_ruins 触发；前置 flag_v12_m07_east_mapped | 1. 勘测沉星遗迹 → 2. 校对古代定界碑 → 3. 复原沉星阵纹 | XII-C07 【东极定界石】 | `{"copper":4000000,"mat_v12_star_vein_gold":4,"relic":"relic_xii_c07_east_pole_boundary_stone"}` |
| q_v12_side_m08_beyond_broken_plain | 《断界之外》（XII-08） | 调查 node_v12_m08_shattered_boundary_stele 触发；前置 flag_v12_m08_warning_seen | 1. 拼合破碎界碑 → 2. 推演失落界域坐标 | XII-C08 【断界古碑残片】 | `{"copper":4500000,"mat_v12_star_vein_gold":4,"mat_v12_primordial_l1_fragment":1,"relic":"relic_xii_c08_broken_plain_stele_shard"}` |
| q_v12_side_m09_pillar_end_coords | 《天柱尽头的坐标》（XII-09） | 调查 node_v12_m09_pillar_rune_carving 触发；前置 flag_v12_m09_chains_cut | 1. 临摹天柱阵纹遗刻 → 2. 归档天柱镇锁历史记录 | XII-C09 【四极天柱阵图】 | `{"copper":5000000,"pill_v12_clear_origin_elixir":1,"flags":["flag_v12_prep_four_poles_ready"],"relic":"relic_xii_c09_four_poles_pillar_chart"}` |

| 成就 ID | 成就名称 | 达成条件 | 真实发放奖励（不增全局独立乘区） | 幂等与旧档补领 |
| --- | --- | --- | --- | --- |
| `ach_v12_soul_river_seeker` | 魂河寻迹者 | 集齐 `XII-C01 ~ XII-C03` | 1,000 万铜 + 沉魂砂×10 + 清源稳神丹×2 | `rewarded: true` 防复领；旧档补齐遗物自动触发 |
| `ach_v12_tomb_guardian` | 万帝守墓人 | 集齐 `XII-C04 ~ XII-C06` | 1,200 万铜 + 葬土玄铁×10 + 清源稳神丹×2 | 同上 |
| `ach_v12_four_poles_anchor` | 四极定界者 | 集齐 `XII-C07 ~ XII-C09` | 1,500 万铜 + 沉星地脉金×10 + 清源稳神丹×2 | 同上 |
| `ach_v12_three_channels_origin` | 三道溯源者 | 集齐 `XII-C01 ~ XII-C09`（全 9 件） | 3,000 万铜 + L1碎片×10 + 净世莲心露×2 + 专属称号【三道溯源者】（纯荣誉零乘区） | 同上 |

---

## 保留单阶机关和独立原奖励

魂河三阶逆流阵眼校准 · dao_puz_m03

`{"id":"puz_v12_soul_counterflow_array","mapId":"xii_m03_counterflow_abyss","title":"魂河三阶逆流阵眼校准","type":"array","category":"main","description":"识别魂河底层输送诸天灵性至高原的逆流节点，逐层切断阵纹连接。","clueNotes":["【碑纹】“先封下流残灯，再断中枢漩涡，终锁上游逆泉。”"],"hints":["循碑纹自下流逆溯阵眼。","沉魂下流节点是全阵第一阶供能开关。","选择“沉魂下流残灯枢”即可关闭首环逆流。"],"stages":[{"mode":"select","prompt":"择出应当优先关闭的逆流源枢顺序第一环：","options":[{"id":"ferry_lantern","label":"沉魂下流残灯枢"},{"id":"altar_main","label":"伪祭坛虚像"},{"id":"blood_vortex","label":"外围水雾"}],"solution":["ferry_lantern"]}],"rewards":{"copper":3000000,"items":[{"itemId":"mat_v12_soul_sand","count":3}],"plotFlags":["flag_v12_soul_counterflow_broken"]},"modId":"perfect_zhetian"}`

四极镇狱地脉锁链解封 · dao_puz_m09

`{"id":"puz_v12_four_poles_chains","mapId":"xii_m09_prison_pillar_abyss","title":"四极镇狱地脉锁链解封","type":"mechanism","category":"main","description":"四根地脉巨柱同频抽取诸天精气，须按四极方位同步震断其锁链共鸣。","clueNotes":["【地脉密录】“四方同时断流，空间裂隙方能对准高原外围。”"],"hints":["单点破柱会触发四极互补回充。","须令四极地脉锁链在同一瞬息同频震断。","选择“四极同步镇断印”。"],"stages":[{"mode":"select","prompt":"启动四极共振锁链截断印契：","options":[{"id":"four_pole_sync","label":"四极同步镇断印"},{"id":"single_east","label":"单点东极强破"},{"id":"reverse_fog","label":"引灰雾倒灌"}],"solution":["four_pole_sync"]}],"rewards":{"copper":5000000,"items":[{"itemId":"mat_v12_star_vein_gold","count":3}],"plotFlags":["flag_v12_four_poles_chains_cut"]},"modId":"perfect_zhetian"}`

### 6.1 机关一：【九曲回流阵】（`puz_v12_m02_jiuqu_return_array`，XII-02，3 阶段）
- **绑定节点**：`node_v12_m02_jiuqu_return_array`
- **全部完成奖励**：200 万铜 + 沉魂砂×3 + `flag_v12_puz_m02_jiuqu_cleared`（联动：魂河守御仙帝万魂护体护盾系数与魂河侵袭降效显著削弱）。
- **重试与持久化**：答错仅返提示不扣血、不重置当前阶段；切图/重登保持 `currentStage`；`solved === true` 后幂等拦截。

| 阶段 ID | 阵眼 | 线索来源 | 题面与可选项 | 正确答案与推导依据 | 错误反馈 | 阶段旗标 |
| --- | --- | --- | --- | --- | --- | --- |
| `stg_jiuqu_1_guide` | 引魂阵眼 | `node_v12_m01_ferry_anomaly` + `node_v12_m02_wushi_sword_trace` | 判定神魂进入魂河的主牵引方向：A.顺流东归 / B.河底倒吸聚拢 / C.散逸虚空 / D.直冲天穹 | **B（河底倒吸聚拢）**；由渡口黑雾倒吸观测与无始剑痕阻截方向直接推导 | “阵纹轻震：渡口观测显示残魂并非顺流散逸，请重审渡口记录。” | `flag_v12_puz_m02_s1` |
| `stg_jiuqu_2_sink` | 沉魂阵眼 | `node_v12_m02_wushi_sword_trace` + `node_v12_m02_epoch_echo_stone` | 判定亡魂记忆开始消解的关键河段：A.渡口浅滩 / B.九曲回旋暗涡 / C.上游清泉 / D.岸边荒碑 | **B（九曲回旋暗涡）**；九曲剑痕处与残响石均指明记忆在九曲暗涡处被剥离 | “魂雾未散：记忆并非在渡口即刻消亡，请留意九曲回旋处的线索。” | `flag_v12_puz_m02_s2` |
| `stg_jiuqu_3_reverse` | 逆流阵眼 | `node_v12_m01_ferryman_soul_imprint` + 前两阶线索 | 判定经消解后的纯净神魂最终转运方向：A.原地消散 / B.返还诸天 / C.沿逆流古阵渊向深处输送 / D.沉入渡口砂层 | **C（沿逆流古阵渊向深处输送）**；三纪元失魂流向与渡者遗言共同指向古阵渊深处 | “阵眼反震：魂河并非终点，请结合逆流方向确认最终输送通道。” | `flag_v12_puz_m02_s3` |

### 6.2 机关二：【三棺封印阵】（`puz_v12_m05_three_coffin_seal`，XII-05，3 阶段）
- **绑定节点**：`node_v12_m05_three_coffin_seal`
- **全部完成奖励**：220 万铜 + 葬土玄铁×3 + `flag_v12_puz_m05_coffins_sealed`（联动：葬坑守棺仙帝黑棺回生回复比例与一阶段回复效率显著削弱）。
- **错误与安全保护**：答错仅返针对性提示并允许原阶段重试（**不触发强制不可退出战斗，绝不触发不可逆坏结局**，避免重复刷取额外掉落）。

| 阶段 ID | 对应古棺 | 线索来源 | 题面与可选项 | 正确答案与推导依据 | 错误反馈 | 阶段旗标 |
| --- | --- | --- | --- | --- | --- | --- |
| `stg_coffin_1_silent` | 寂灭之棺 | `node_v12_m05_illusion_guard` + `node_v12_m04_emperor_bone_deposit` | 面对毫无生机、完全沉寂的寂灭之棺应如何处置：A.强行开棺 / B.保持原状加固封存 / C.引流灌注 / D.焚毁棺椁 | **B（保持原状加固封存）**；沉眠陵调查表明寂灭之棺处于安全沉寂态，扰动反生异变 | “棺盖微颤：完全沉寂的古棺不宜强行破坏或扰动，请重审沉眠陵调查。” | `flag_v12_puz_m05_s1` |
| `stg_coffin_2_revive` | 回生之棺 | `node_v12_m05_illusion_guard` + `node_v12_m05_coffin_eulogy` | 面对周期性搏动、吸纳地脉生机的回生之棺应如何处置：A.置之不理 / B.加速供能 / C.阻断生命回流脉络 / D.移至荒原 | **C（阻断生命回流脉络）**；古棺祭文指出周期复苏依赖外部生命回流，断流即可止息 | “脉动未止：仅靠静观无法阻止周期性复苏，须针对其生命回流下手。” | `flag_v12_puz_m05_s2` |
| `stg_coffin_3_sacrifice` | 黑祭之棺 | `node_v12_m05_coffin_eulogy` + `node_v12_m05_mausoleum_seal_log` | 面对持续向外输送黑暗波动的黑祭之棺应如何处置：A.切断对外祭祀连接 / B.封入寂灭之棺 / C.保留外输通道 / D.转移至渡口 | **A（切断对外祭祀连接）**；封棺录与祭文确认黑祭之棺正充当外部献祭节点，必须断链 | “黑雾反涌：该棺正向外部持续输送力量，请切断其祭祀连接。” | `flag_v12_puz_m05_s3` |

### 6.3 机关三：【四极坐标阵】（`puz_v12_m08_four_poles_coord_array`，XII-08，4 阶段）
- **绑定节点**：`node_v12_m08_four_poles_coord_array`
- **全部完成奖励**：250 万铜 + 沉星地脉金×3 + `flag_v12_puz_m08_coords_calibrated`（联动：四极镇狱仙帝四极镇压降效幅度与天柱护界减伤显著削弱）。
- **分次持久化**：每完成 1 极即刻推进 `prog.currentStage` 并写盘，允许玩家分 4 次离线/切图后继续校准，绝不要求连续高频点击。

| 阶段 ID | 阵位 | 线索来源 | 题面与可选项 | 正确答案与推导依据 | 错误反馈 | 阶段旗标 |
| --- | --- | --- | --- | --- | --- | --- |
| `stg_poles_1_east` | 东极阵位 | `node_v12_m07_east_pole_flow` + `node_v12_m07_ancient_boundary_stele` | 校准东极阵位的核心职能：A.定位空间基准 / B.切断通道 / C.吸收神魂 / D.引爆裂隙 | **A（定位空间基准）**；东极法则观测与定界碑明确东极司职空间定位 | “星轨偏移：东极沉星土的核心在于确立空间基准，请重审东极线索。” | `flag_v12_puz_m08_s1` |
| `stg_poles_2_south` | 南极阵位 | `node_v12_m08_epoch_warning` + `node_v12_m08_shattered_boundary_stele` | 校准南极阵位的核心职能：A.空间坍缩 / B.维系界域稳定 / C.反转方向 / D.封存帝尸 | **B（维系界域稳定）**；破碎界碑记载南极负责维系断界两侧的法则平衡 | “南极失衡：请依据破碎界碑中关于南极维系职能的刻度重新校准。” | `flag_v12_puz_m08_s2` |
| `stg_poles_3_west` | 西极阵位 | `node_v12_m08_shattered_boundary_stele` + `node_v12_m08_lost_realm_coords` | 校准西极阵位的核心职能：A.完全敞开 / B.阻隔外部空间乱流 / C.指引残魂 / D.加速侵蚀 | **B（阻隔外部空间乱流）**；碎碑与失落坐标证实西极用于阻隔断层乱流侵入 | “乱流倒灌：西极阵位应承担阻隔职能，请重审界碑残片。” | `flag_v12_puz_m08_s3` |
| `stg_poles_4_north` | 北极阵位 | 前三阶汇总 + `node_v12_m08_epoch_warning` | 校准北极阵位的核心职能：A.归流汇总三道坐标 / B.彻底毁灭浮土 / C.封锁渡口 / D.断开东极 | **A（归流汇总三道坐标）**；四极联动最终由北极完成归流指向天柱渊 | “坐标未合：北极须承担归流汇总之责，方可与天柱渊共振。” | `flag_v12_puz_m08_s4` |

---

## 守关实体与击杀奖励

`{"id":"v12_boss_soul_river_emperor","name":"魂河守御仙帝","title":"第一篇·魂河守关仙帝（仙帝初期）","tier":"boss","mapId":"xii_m03_counterflow_abyss","level":315,"hp":6e+24,"atk":2.5e+23,"def":1.5e+23,"attackSpeed":1.15,"hitRate":0.99,"dodgeRate":0.22,"ignoreDefRate":0.5,"ignoreDodgeRate":0.45,"critDmgReduction":0.55,"respawnSec":1800,"bossCategory":"xiandi","bossRealmLabel":"仙帝初期","element":"water","xpReward":50000000000000000000,"cultivationReward":1e+21,"copperReward":[12000000,20000000],"spiritStoneChance":1,"drops":[{"itemId":"mat_v12_primordial_l1_fragment","chance":1,"minQty":2,"maxQty":4},{"itemId":"pill_v12_clear_origin_elixir","chance":0.75,"minQty":1,"maxQty":2}],"onDefeatPlotFlags":["flag_v12_ch1_boss_defeated"],"description":"镇守魂河逆流古阵渊的诡异仙帝，驱使轮回黑潮阻断来者。","modId":"perfect_zhetian","isV12PlateauEntity":true}`

`{"id":"v12_boss_tomb_coffin_emperor","name":"葬坑守棺仙帝","title":"第二篇·天帝葬坑守关仙帝（仙帝中期）","tier":"boss","mapId":"xii_m06_black_coffin_sacrifice_cavern","level":320,"hp":1.3e+25,"atk":4.4e+23,"def":2.6e+23,"attackSpeed":1.18,"hitRate":0.99,"dodgeRate":0.22,"ignoreDefRate":0.52,"ignoreDodgeRate":0.48,"critDmgReduction":0.56,"respawnSec":1800,"bossCategory":"xiandi","bossRealmLabel":"仙帝中期","element":"earth","xpReward":80000000000000000000,"cultivationReward":1.6e+21,"copperReward":[18000000,28000000],"spiritStoneChance":1,"drops":[{"itemId":"mat_v12_burial_iron","chance":1,"minQty":4,"maxQty":6},{"itemId":"pill_v12_clear_origin_elixir","chance":0.85,"minQty":1,"maxQty":2}],"onDefeatPlotFlags":["flag_v12_ch2_boss_defeated"],"description":"镇守黑棺献祭窟的葬坑守棺仙帝，擅借万帝陵棺椁重重布防。","modId":"perfect_zhetian","isV12PlateauEntity":true}`

`{"id":"v12_boss_four_poles_emperor","name":"四极镇狱仙帝","title":"第三篇·四极浮土守关仙帝（仙帝后期）","tier":"boss","mapId":"xii_m09_prison_pillar_abyss","level":325,"hp":2.8e+25,"atk":7.8e+23,"def":4.5e+23,"attackSpeed":1.22,"hitRate":0.99,"dodgeRate":0.24,"ignoreDefRate":0.54,"ignoreDodgeRate":0.5,"critDmgReduction":0.57,"respawnSec":1800,"bossCategory":"xiandi","bossRealmLabel":"仙帝后期","element":"metal","xpReward":150000000000000000000,"cultivationReward":3e+21,"copperReward":[25000000,40000000],"spiritStoneChance":1,"drops":[{"itemId":"mat_v12_star_vein_gold","chance":1,"minQty":4,"maxQty":7},{"itemId":"eq_v12_t1_soul_river_blade","chance":0.3,"minQty":1,"maxQty":1}],"onDefeatPlotFlags":["flag_v12_ch3_boss_defeated"],"description":"守御四极天柱与空间封锁的诡异仙帝，三主通道最后一关。","modId":"perfect_zhetian","isV12PlateauEntity":true}`

## 3. 三个守关仙帝完整冻结参数

### 3.1 魂河守御仙帝（`v12_boss_soul_river_emperor`，`v12MechanismTag: 'v12_mech_soul_river_convergence'`）
- **基础属性（保持原值）**：Lv315，`HP 6.0e24 / ATK 2.5e23 / DEF 1.5e23 / Spd 1.15 / ignoreDef 0.50 / critDmgRed 0.55`。
- **周期窗口口径**：`startImmediately = true`（`t = 0` 开启首窗），跨 P1→P2 保持 `mechElapsedSec` 连续不重置；P2 护盾破除后或进入 P3 后侵袭解除。

| 参数键 | 单位 | 冻结值 | 允许范围 | 公式与说明 |
| --- | :-: | :-: | :-: | --- |
| `p1.hpThresholdPct` | 比例 | `1.00` | 固定 `1.00` | 开战进入【魂河侵袭】 |
| `p1/p2.playerOutputDebuff` | 秒/比例 | `cycle=10.0, dur=5.0, drop=0.24` | `10~14 / 4~6 / 0.18~0.28` | `outputMult = 1 - 0.24 * debuffMult`；P2 设 `activeWhileShieldOnly: true` |
| `p2.hpThresholdPct` | 比例 | `0.60` | `0.55 ~ 0.65` | `lockHpAtThreshold: true` 进入【万魂护体】 |
| `p2.shieldHpRatio` | 比例 | `0.40` | `0.30 ~ 0.45` | `shieldHp = round(6.0e24 * 0.40 * shieldMult)` |
| `p2.atkMult` | 倍率 | `1.10` | `1.05 ~ 1.12` | — |
| `p3.hpThresholdPct` / `atkMult` | 比例/倍率 | `0.25` / `1.22` | `0.20~0.30` / `1.18~1.26` | 破盾后进入【逆流反噬】，`dmgReductionBonus = 0` |

### 3.2 葬坑守棺仙帝（`v12_boss_tomb_coffin_emperor`，`v12MechanismTag: 'v12_mech_tomb_coffin_revival'`）
- **基础属性（保持原值）**：Lv320，`HP 1.3e25 / ATK 4.4e23 / DEF 2.6e23 / Spd 1.18 / ignoreDef 0.52 / critDmgRed 0.56`。
- **周期回血与单次复苏口径**：周期回血经完整 `10.0s` 后首次触发（`t = 10s, 20s...`），进 P2 即止；首次触底 `1%` 锁血后**增加** `maxHp * min(0.35, 0.35 * reviveMult)`（S0 增加 `35%` 至 `36%`，S2 增加 `18.2%` 至 `19.2%`），限 1 次、`invulnerableSec = 0`。

| 参数键 | 单位 | 冻结值 | 允许范围 | 公式与说明 |
| --- | :-: | :-: | :-: | --- |
| `p1.hpThresholdPct` | 比例 | `1.00` | 固定 `1.00` | 开战进入【葬灭帝躯】 |
| `p1.dmgReductionBonus` | 比例 | `0.24` | `0.18 ~ 0.28` | `effDmg = raw * (1 - 0.24 * dmgReductionMult)` |
| `p1.periodicHeal` | 秒/比例 | `cycle=10.0, hpRatio=0.025` | `8~12 / 0.015~0.030` | `heal = round(1.3e25 * 0.025 * periodicHealMult)` |
| `p2.hpThresholdPct` | 比例 | `0.01` | 固定 `0.01` | 首次触底 `1%` 锁血（D01 高伤不可跳过、不提前发奖） |
| `p2.onEnterHealRatio` | 比例 | `0.35` | `0.25 ~ 0.35` | 贴合 `bossPhaseEngine.ts:190` `0.35` 上限；`invulnerableSec = 0` |
| `p2.atkMult` | 倍率 | `1.14` | `1.08 ~ 1.18` | 复苏期正常受伤，零污染 `tenAncestors` |
| `p3.hpThresholdPct` / `atkMult` | 比例/倍率 | `0.15` / `1.20` | `0.10~0.20` / `1.15~1.24` | 复苏后二次降至 `15%` 进【回生断绝】，`HP = 0` 唯一发奖 |

### 3.3 四极镇狱仙帝（`v12_boss_four_poles_emperor`，`v12MechanismTag: 'v12_mech_four_poles_suppression'`）
- **基础属性（保持原值）**：Lv325，`HP 2.8e25 / ATK 7.8e23 / DEF 4.5e23 / Spd 1.22 / ignoreDef 0.54 / critDmgRed 0.57`（保持原生 `targetOrder = 2`）。
- **周期窗口口径**：`startImmediately = true`（`t = 0` 首窗），跨阶段连续计时，P3 降幅减半，零永久静态属性乘区。

| 参数键 | 单位 | 冻结值 | 允许范围 | 公式与说明 |
| --- | :-: | :-: | :-: | --- |
| `p1/p2.playerOutputDebuff` | 秒/比例 | `cycle=12.0, dur=6.0, drop=0.24` | `10~16 / 4~7 / 0.18~0.28` | `effDur = max(3.0, 6.0 * debuffDurationMult)` |
| `p2.hpThresholdPct` | 比例 | `0.65` | `0.60 ~ 0.70` | 锁血进【天柱护界】 |
| `p2.dmgReductionBonus` | 比例 | `0.38` | `0.28 ~ 0.42` | `effDmg = raw * (1 - 0.38 * dmgReductionMult)` |
| `p2.shieldHpRatio` / `atkMult` | 比例/倍率 | `0.16` / `1.12` | `0.12~0.20` / `1.08~1.16` | 薄层护盾 `4.48e24` |
| `p3.hpThresholdPct` / `atkMult` | 比例/倍率 | `0.25` / `1.24` | `0.20~0.30` / `1.18~1.28` | 进【法则崩解】：`dmgReductionBonus = 0`，镇压 `drop = 0.12` |

---

## 4. 机制削弱旗标映射与叠加封底（`evaluateV12ChannelBossAttenuation`）

| Boss ID | 旗标 ID | 来源 | 修正项与系数（允许范围） | 乘算封底 |
| --- | --- | :-: | --- | :-: |
| `v12_boss_soul_river_emperor` | `flag_v12_puz_m02_jiuqu_cleared` | 主线机关 | `shieldMult ×0.70 (0.60~0.80)`, `debuffMult ×0.55 (0.45~0.65)` | `shield>=0.45, debuff>=0.30` |
| `v12_boss_soul_river_emperor` | `flag_v12_m03_hub_suppressed` | 主线枢纽 | `shieldMult ×0.85 (0.80~0.90)` | 同上 |
| `v12_boss_soul_river_emperor` | `flag_v12_prep_soul_river_ready` | 可选支线 | `debuffMult ×0.70 (0.65~0.80)` | 同上 |
| `v12_boss_tomb_coffin_emperor` | `flag_v12_puz_m05_coffins_sealed` | 主线机关 | `reviveMult ×0.65 (0.55~0.75)`, `periodicHealMult ×0.55 (0.45~0.65)` | `revive>=0.45, periodic>=0.40` |
| `v12_boss_tomb_coffin_emperor` | `flag_v12_m06_revival_hub_cut` | 主线枢纽 | `reviveMult ×0.80 (0.75~0.85)`（叠加 `0.52`，复苏 `+18.2%`） | 同上 |
| `v12_boss_tomb_coffin_emperor` | `flag_v12_prep_tomb_coffin_ready` | 可选支线 | `dmgReductionMult ×0.65 (0.60~0.75)` | `dmgRed>=0.50` |
| `v12_boss_four_poles_emperor` | `flag_v12_puz_m08_coords_calibrated` | 主线机关 | `debuffMult ×0.60 (0.50~0.70)`, `dmgReductionMult ×0.70 (0.60~0.80)` | `debuff>=0.35, dmgRed>=0.45` |
| `v12_boss_four_poles_emperor` | `flag_v12_m09_law_hub_vented` | 主线枢纽 | `dmgReductionMult ×0.80 (0.75~0.85)` | 同上 |
| `v12_boss_four_poles_emperor` | `flag_v12_prep_four_poles_ready` | 可选支线 | `debuffDurationMult ×0.70 (0.65~0.80)` | `duration >= 3.0s` |

---

## 5. 九个可重复探索节点配置（含冷却语义冻结）

- **冷却语义**：探索成功完成发奖时刻写入独立 `repeatableCooldowns[nodeId] = now + cooldownSec * 1000`；取消/切图不发奖不刷冷却；`getV12ExplorationSpeedMultiplier` 仅缩 `durationSec` 不缩 `cooldownSec`；支持离线自然冷却但不支持离线自动循环；严禁产出道痕/研究/遗物/Boss 凭证/成就/L2 消耗。

| 节点 ID | 地图 | `durationSec` | `cooldownSec` | 首次奖励 `rewards` | 重复奖励 `repeatRewards`（含 L1 概率） |
| --- | :-: | :-: | :-: | --- | --- |
| `node_v12_m01_soul_sand_shoal` | XII-01 | `15` | `60` | `80万` 铜 + `mat_v12_soul_sand ×3` | `35万` 铜 + `mat_v12_soul_sand ×[2,3]` |
| `node_v12_m02_remnant_cluster` | XII-02 | `18` | `75` | `90万` 铜 + `mat_v12_soul_sand ×3` | `45万` 铜 + `mat_v12_soul_sand ×[2,3]` + `L1 (12%)` |
| `node_v12_m03_array_rune_residue` | XII-03 | `20` | `90` | `100万` 铜 + `mat_v12_soul_sand ×3` | `55万` 铜 + `mat_v12_soul_sand ×3` + `L1 (18%)` |
| `node_v12_m04_burial_soil_stratum` | XII-04 | `15` | `60` | `90万` 铜 + `mat_v12_burial_iron ×3` | `40万` 铜 + `mat_v12_burial_iron ×[2,3]` |
| `node_v12_m05_coffin_periphery` | XII-05 | `18` | `75` | `100万` 铜 + `mat_v12_burial_iron ×3` | `50万` 铜 + `mat_v12_burial_iron ×[2,3]` + `L1 (12%)` |
| `node_v12_m06_black_coffin_residue` | XII-06 | `20` | `90` | `110万` 铜 + `mat_v12_burial_iron ×3` | `60万` 铜 + `mat_v12_burial_iron ×3` + `L1 (18%)` |
| `node_v12_m07_sunken_star_ore` | XII-07 | `15` | `60` | `100万` 铜 + `mat_v12_star_vein_gold ×3` | `45万` 铜 + `mat_v12_star_vein_gold ×[2,3]` |
| `node_v12_m08_domain_rift` | XII-08 | `18` | `75` | `110万` 铜 + `mat_v12_star_vein_gold ×3` | `55万` 铜 + `mat_v12_star_vein_gold ×[2,3]` + `L1 (12%)` |
| `node_v12_m09_pillar_law_residue` | XII-09 | `20` | `90` | `120万` 铜 + `mat_v12_star_vein_gold ×3` | `65万` 铜 + `mat_v12_star_vein_gold ×3` + `L1 (18%)` |

---

## 新增一次性奖励（A 机关、B 枢纽、C 支线探索、D 隐藏、E 重复节点首次、F 支线任务、G 成就）

| 组 | 条目 | 铜 | 沉魂砂 | 葬土玄铁 | 沉星地脉金 | L1 | 清源稳神丹 | 净世莲心露 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| A | 3 | 6700000 | 3 | 3 | 3 | 0 | 0 | 0 |
| B | 3 | 6000000 | 3 | 3 | 3 | 0 | 0 | 0 |
| C | 21 | 25200000 | 8 | 8 | 8 | 6 | 0 | 0 |
| D | 9 | 15600000 | 6 | 6 | 6 | 0 | 3 | 0 |
| E | 9 | 9000000 | 9 | 9 | 9 | 0 | 0 | 0 |
| F | 9 | 36000000 | 8 | 8 | 8 | 3 | 3 | 0 |
| G | 4 | 67000000 | 10 | 10 | 10 | 10 | 6 | 2 |
| 总计 | 58 | 165500000 | 47 | 47 | 47 | 19 | 12 | 2 |

额外合计为 9 件遗物、3 个准备旗标、1 个荣誉称号。新增永久属性、道痕与研究均为零。

## 11. DESIGN-K｜旧档兼容与主线保护（K1 ~ K6）

| 场景 | 兼容判定与保护策略 |
| --- | --- |
| **K1. 全新进入第十二卷** | 正常走完 9 地图、54 节点、3 套多阶段机关、3 套守关 Boss 机制与可选 9 支线/9 遗物/4 成就。 |
| **K2. 已完成部分三通道** | 完整保留已完成任务、节点、权限与 Boss 凭证；已 `claimed` 的旧主线不回退，仅对尚未完成的新目标/未击败守关 Boss 生效。 |
| **K3. 已完成三通道并入高原外围** | 既有 `flag_v12_ch1/2/3_channel_complete` 与 `XII-10` 解锁资格永久保留，**绝不因新增机关重新锁图或降权**；区分“历史主线通行资格（已获）”与“新机关实际完成/领奖状态（未完成，可随时回补）”。 |
| **K4. 已达 P10 或完成真结局** | 保持既有终局成果与不可逆状态；允许在可游玩规则下返回三通道补做 9 支线、9 隐藏、3 新机关与 9 遗物/4 成就，绝不重新要求重做前三篇主线。 |
| **K5. 已触发侵蚀坏结局** | 所有新增机关、支线、可重复节点、遗物授予与成就同步入口**全部强制经过 `checkGlobalSaveWriteAccess`**，严禁借新玩法绕过全局只读锁。 |
| **K6. 古地府历史兼容存档** | 完整保持 `XII-CONTENT-01` 已验收的 7 条历史 H 道痕兼容、单向溢出账本、研究进度与古地府可选支线定位，绝不恢复古地府强制主线依赖；绝不伪造新机关完成记录、遗物或成就账本。 |

---

## 14. 验收测试矩阵设计（TC-01 ~ TC-30，仅设计不写测试源码）

| 用例 | 测试前置与输入 | 正式业务入口 | 预期结果与反向断言 | 旧档/在离线 |
| --- | --- | --- | --- | :-: |
| TC-01 | 全新 R29 满足入卷条件 | `enterVolume12` | 同时解锁 `XII-01/04/07`；反向：`XII-02/05/08/10` 均未解锁 | 否 / 在线 |
| TC-02 | 零旁路依次完成各图主线 | `claimQuestReward` + `canTravelVolume12Map` | 9 张主线图按链逐一解锁；反向：未完成前置禁止传送 | 否 / 在线 |
| TC-03 | 3 组存档分别按 魂→葬→极 / 葬→极→魂 / 极→魂→葬 推进 | 正式探索+任务+战斗 | 三种顺序均正常贯通；反向：无隐藏顺序锁死 | 否 / 在线 |
| TC-04 | 仅完成 2 条通道 | `canTravelVolume12Map('xii_m10_grey_fog_border')` | 拒绝进入 `XII-10`；反向：`unlockedMaps` 不含 `XII-10` | 否 / 在线 |
| TC-05 | 3 条通道全部完成 | `advanceV12AuthorityLevel` + `canTravelVolume12Map('xii_m10')` | 晋升 `P2` 并正常进入 `XII-10` | 否 / 在线 |
| TC-06 | 9 项独立支线各自满足触发旗标 | `acceptQuest` + 探索 + `claimQuestReward` | 全部可接取、完成、领奖并获对应遗物；反向：不可重复接取/领奖 | 否 / 在线 |
| TC-07 | 全程 0 项新增支线 | 全主线推进至 `XII-10` | 正常完成三通道并晋升 `P2`；反向：主线不依赖任何支线旗标 | 否 / 在线 |
| TC-08 | 9 个隐藏事件（含 `XII-01` 三分支） | `interactNpcForExploration` / `investigateExplorationNode` | 全部可发现并允许后期补做；反向：任选分支均不锁核心遗物 | 否 / 在线 |
| TC-09 | 9 个可重复节点连续触发 2 次以上 | `startTimedExploration` + `advanceGame` | 首次发 `rewards`，冷却后重复发 `repeatRewards`；反向：冷却内拦截，零道痕/研究/遗物重复 | 否 / 在线 |
| TC-10 | `XII-02` 九曲回流阵 3 阶段 | `submitPuzzleAttempt` | 3 阶依次推进并授 `flag_v12_puz_m02_jiuqu_cleared`；反向：离线不自动破解 | 否 / 在线 |
| TC-11 | `XII-05` 三棺封印阵 3 阶段 | `submitPuzzleAttempt` | 3 阶依次推进并授 `flag_v12_puz_m05_coffins_sealed`；反向：错选不触发坏结局 | 否 / 在线 |
| TC-12 | `XII-08` 四极坐标阵 4 阶段（穿插切图+存读档） | `submitPuzzleAttempt` + `serialize/parseSaveJson` | 分次完成 4 阶持久化不丢失；反向：完成后再提交幂等不复发奖励 | 否 / 在线 |
| TC-13 | 3 套机关故意答错后重试 | `submitPuzzleAttempt` | 答错返回提示、不重置阶段、允许重试至通关 | 否 / 在线 |
| TC-14 | 魂河守御仙帝（无削弱 vs 全削弱） | `startCombatActivity` + `tickCombat` | 触发魂河侵袭、万魂护体护盾与逆流反噬；削弱后护盾/降效按公式降低 | 否 / 在离线 |
| TC-15 | 葬坑守棺仙帝完整击杀 | `startCombatActivity` + `tickCombat` | 仅复苏 1 次，复苏期可受伤；反向：首次 1% 锁血不发掉落/任务/道痕，零污染始祖账本 | 否 / 在离线 |
| TC-16 | 四极镇狱仙帝（无削弱 vs 全削弱） | `startCombatActivity` + `tickCombat` | 周期四极镇压与天柱护界减伤生效，削弱后数值下降 | 否 / 在离线 |
| TC-17 | 对比非守关怪、十凶与十大始祖战斗 | `startCombatActivity` + `tickCombat` | 3 套机制仅作用于对应守关仙帝；反向：零跨图/跨怪泄漏 | 否 / 在线 |
| TC-18 | 超高战力单次暴击超出 Boss 满血 | `tickCombat` | 仍停在阶段锁血阈值触发护盾/1 次复苏，不可跳过阶段 | 否 / 在线 |
| TC-19 | 校准后仙帝常驻战力样本自动挂机 | `tickCombat` / `simulateOfflineMultiPhaseBossEncounter` | 无手动点击可正常结束战斗（胜或安全撤回，无死循环） | 否 / 在离线 |
| TC-20 | 同存档分别跑在线与离线讨伐三守关 Boss | `tickCombat` vs `calculateAndApplyOfflineProgress` | 阶段数、护盾/复苏/减伤规则、胜负趋势与单次击杀结算一致 | 否 / **在离线** |
| TC-21 | 战斗中切图退出、战败、重开与刷新 | `stopActivityIfLeavingCombatMap` + `startCombatActivity` | `bossPhaseState` 彻底重置，重开从阶段 1 开始 | 否 / 在线 |
| TC-22 | 获取 9 件遗物并尝试出售/重复授予 | `grantUniqueV12Relic` + `sellInventoryItem` | `xiiRelics` 唯一记录、不占背包格；反向：重复授予无效、禁止售弃 | 否 / 在线 |
| TC-23 | 集齐各 3 件与全 9 件遗物 + 3 次重复同步 | `syncV12CollectionAchievements` | 4 项成就真实到账铜币/物品/称号；反向：重复同步零复发 | 否 / 在线 |
| TC-24 | 已通三通道且解锁 `XII-10` 的旧档（K3） | `parseSaveJson` + `syncVolume12Progress` | `XII-10` 与 `P2+` 保持解锁，不伪造新机关完成记录 | **旧档** / 在线 |
| TC-25 | P10 与 `shatter_origin` 真结局旧档（K4） | 补做支线/隐藏/机关/遗物 | 正常补齐收藏与成就；反向：终局保持锁定不降级 | **旧档** / 在线 |
| TC-26 | `corruption_ending` 坏结局旧档（K5） | 尝试新机关/支线/可重复探索/领成就 | 全部被 `checkGlobalSaveWriteAccess` 拦截，状态零变更 | **旧档** / 在线 |
| TC-27 | 零古地府主线全流程回归 | `stage_xii_content_01_route_verify.test.ts` | 仍可零 H 达 P10、150 道痕、100%×3 研究与真结局 | 否 / 在线 |
| TC-28 | 全卷道痕核验 | `VOLUME12_DAO_TRACE_REWARD_SOURCES` | 长度严格 `72`、总和严格 `150`、旧 H 迁移幂等不变 | **旧档** / 在线 |
| TC-29 | 全卷三研究来源核验 | `VOLUME12_RESEARCH_PROGRESS_SOURCES` | 权威来源与 100% 封顶不变，新内容零研究增量 | 否 / 在线 |
| TC-30 | 全局数值与存档结构回归 | `REALMS` / `V12_CORRUPTION_RESIST_CAP` / `test:save-safety` | `REALMS.length===30`、抗蚀 `<=0.85`、`M_gear<=12.5`、`M_panel<=6075`、Schema 9/六槽位全过 | **旧档** / 在离线 |

---
