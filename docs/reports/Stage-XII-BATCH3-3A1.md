# Stage XII-BATCH3-3A1｜道痕与三条研究自然成长链实施交付报告

## 一、固定基线与最终 SHA

- **项目仓库**：`https://github.com/deppinthesky128/wdcs-guaji`
- **固定源码基线分支**：`test/xii-realm-harden-02`
- **固定源码基线 SHA**：`e137d22abc8e8a9a003f39a863284190605d782d`（已核验完全一致）
- **只读审计参考分支**：`test/xii-batch3-audit-01`（`5e41041a08a09b47861065262d8fec6f308b4c32`，仅作只读参考，未作为源码父提交）
- **本阶段实施分支**：`test/xii-batch3-3a1`（由 `e137d22abc8e8a9a003f39a863284190605d782d` 直接切出）
- **源码与测试本地验证提交 SHA**：`6edc7ea7580231a77fabc10aa2a01234b0622e5b`
- **冻结约束核查**：未修改 `REALMS.length === 30`、`realmIndex === 29`、R29 13 阶结构、`M_sys / M_panel` 公式与上限、Schema 9 / WDCS1 / 六槽位兼容、Mod 默认关闭与冻结规则、V11 固定快照与 HARDEN-01/02 修复；未越界修改 P0–P10 权限、侵蚀系统或 XII-24 终局祭坛。

## 二、实际修改文件清单

| 文件路径 | 变更类型 | 修改说明 |
|---|---|---|
| `src/game/types.ts` | 修改（超出建议列表，原因已说明） | 在 `Volume12State` 新增 2 个 Schema 9 兼容可选字段：`researchSourcesRecorded?: string[]`（自然研究来源去重）与 `researchActionCounts?: Record<string, number>`（主动耗材研究次数上限与防重记账）。不改变既有必填字段与旧存档反序列化结构。 |
| `src/game/data/volume12WorldData.ts` | 修改 | 新增集中可审计配置表：`VOLUME12_DAO_TRACE_REWARD_SOURCES`（72 项合计 150）、`VOLUME12_RESEARCH_NATURAL_SOURCES`、`VOLUME12_RESEARCH_MATERIAL_ACTIONS`、`VOLUME12_RESEARCH_TRACK_STAGES`、`VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES`；`Volume12AnlanEvidenceContext` 扩展可选 `completedNodes`。 |
| `src/game/systems/volume12System.ts` | 修改 | 实现 `recordV12DaoTraceSource`、`recordV12ResearchSource`、`advanceV12ResearchTrack`、`getV12ResearchActionStatus`、`getV12ResearchTrackStageInfo`、`syncV12ResearchDualSource`、`settleV12ExplorationRewards`、`settleV12QuestRewards`；在 `recordV12CombatVictory` 与 `syncVolume12Progress` 挂载一次性去重结算；在 `cloneVolume12State` 实现证据核验的旧 Schema 9 研究迁移；为 `setV12DaoTraceInsight` / `setV12ResearchTrackProgress` 增加 `ui` / `gameplay` 调用方拒绝边界。 |
| `src/game/systems/explorationSystem.ts` | 修改 | 在 `finalizeNodeCompletion` 与 `submitPuzzleAttempt` 中为第十二卷节点与解谜挂载 `settleV12ExplorationRewards` 并调用 `syncVolume12Progress`。 |
| `src/game/systems/questSystem.ts` | 修改 | 在 `claimQuestReward` 中为 `q_v12_*` 任务挂载 `settleV12QuestRewards` 并统一执行 `syncVolume12Progress`。 |
| `src/components/Volume12View.tsx` | 修改 | 新增「道痕感悟与原初三线研究」面板：展示道痕 `当前 / 150`、三条研究百分比与阶段说明、L1/L2/轮回破妄印材料数量、可执行研究操作与材料消耗提示及操作成功/失败反馈；不加入 P0–P10 权能徽章，UI 不直接改写权威状态。 |
| `src/App.tsx` | 修改 | 接入 `advanceV12ResearchTrack` 并通过 `onAdvanceResearch` 回调挂载到 `Volume12View`，执行后持久化并提示反馈。 |
| `src/game/stage_xii_batch3_3a1.test.ts` | 新增 | 新增 Stage XII-BATCH3-3A1 强制专项测试套件（覆盖 A 道痕、B 三线研究、C 双真源与存档、D R29 13 阶自然突破与 UI 渲染）。 |
| `docs/reports/Stage-XII-BATCH3-3A1.md` | 新增 | 本实施交付报告。 |

## 三、道痕来源配置完整清单（合计 72 项，精确 150 点）

全部来源均为一次性去重发放（`oneTime: true`），受 `daoTraceSourcesRecorded` 与权威游戏证据双重校验，不接受外部传入数值，普通重复刷怪/重复击杀 Boss 不重复发放。

| # | 唯一来源 ID | 来源类别 | 奖励 | 累计 | 触发条件（权威证据） | 一次性 | 对应篇章 / 阶段 | 说明 |
|---:|---|---|---:|---:|---|---|---|---|
| 1 | `dao_node_m01` | `exploration_node` | +1 | 1 | `node:node_v12_m01_ferry_anomaly` | 是 | 第一篇·魂河（仙帝三道沉淀） | 万魂渡口摆渡异象勘察 |
| 2 | `dao_node_m02` | `exploration_node` | +1 | 2 | `node:node_v12_m02_wushi_sword_trace` | 是 | 第一篇·魂河（仙帝三道沉淀） | 九曲沉魂河·无始断剑残痕 |
| 3 | `dao_node_m03` | `exploration_node` | +1 | 3 | `node:node_v12_m03_counterflow_array` | 是 | 第一篇·魂河（仙帝三道沉淀） | 逆流古阵渊·阵眼破除 |
| 4 | `dao_puz_m03` | `puzzle` | +1 | 4 | `puzzle:puz_v12_soul_counterflow_array` | 是 | 第一篇·魂河（仙帝三道沉淀） | 解谜·魂河三阶逆流阵眼校准 |
| 5 | `dao_boss_soul_river` | `boss_victory` | +1 | 5 | `boss:v12_boss_soul_river_emperor` | 是 | 第一篇·魂河（仙帝三道沉淀） | 首破·魂河守御仙帝 |
| 6 | `dao_ch1_complete` | `main_channel` | +2 | 7 | `plot_flag:flag_v12_ch1_channel_complete` | 是 | 第一篇·魂河贯通（仙帝三道沉淀） | 主通道一·魂河全线贯通 |
| 7 | `dao_node_m04` | `exploration_node` | +1 | 8 | `node:node_v12_m04_tomb_survey` | 是 | 第二篇·天帝葬坑（仙帝极巅） | 葬帝荒原残冢勘测 |
| 8 | `dao_node_m05` | `exploration_node` | +1 | 9 | `node:node_v12_m05_illusion_guard` | 是 | 第二篇·天帝葬坑（仙帝极巅） | 万帝沉眠陵·幻梦守心 |
| 9 | `dao_node_m06` | `exploration_node` | +1 | 10 | `node:node_v12_m06_duande_counsel` | 是 | 第二篇·天帝葬坑（仙帝极巅） | 黑棺献祭窟·段德残魂留话 |
| 10 | `dao_boss_tomb_coffin` | `boss_victory` | +1 | 11 | `boss:v12_boss_tomb_coffin_emperor` | 是 | 第二篇·天帝葬坑（仙帝极巅） | 首破·葬坑守棺仙帝 |
| 11 | `dao_ch2_complete` | `main_channel` | +2 | 13 | `plot_flag:flag_v12_ch2_channel_complete` | 是 | 第二篇·葬坑贯通（仙帝极巅） | 主通道二·天帝葬坑全线贯通 |
| 12 | `dao_node_m07` | `exploration_node` | +1 | 14 | `node:node_v12_m07_east_pole_flow` | 是 | 第三篇·四极浮土（半步祭道一重） | 东极沉星土·地脉勘测 |
| 13 | `dao_node_m08` | `exploration_node` | +1 | 15 | `node:node_v12_m08_epoch_warning` | 是 | 第三篇·四极浮土（半步祭道一重） | 四极断界原·纪元预警 |
| 14 | `dao_node_m09` | `exploration_node` | +1 | 16 | `node:node_v12_m09_sever_four_chains` | 是 | 第三篇·四极浮土（半步祭道一重） | 镇狱神柱渊·斩断四极锁链 |
| 15 | `dao_puz_m09` | `puzzle` | +1 | 17 | `puzzle:puz_v12_four_poles_chains` | 是 | 第三篇·四极浮土（半步祭道一重） | 解谜·四极镇狱地脉锁链解封 |
| 16 | `dao_boss_four_poles` | `boss_victory` | +1 | 18 | `boss:v12_boss_four_poles_emperor` | 是 | 第三篇·四极浮土（半步祭道一重） | 首破·四极镇狱仙帝 |
| 17 | `dao_ch3_complete` | `main_channel` | +2 | 20 | `plot_flag:flag_v12_ch3_channel_complete` | 是 | 第三篇·四极贯通（半步祭道一重） | 主通道三·四极浮土全线贯通 |
| 18 | `dao_node_m10` | `exploration_node` | +3 | 23 | `node:node_v12_m10_grey_fog_observation` | 是 | 第四篇·高原外围（半步祭道二至三重） | 灰雾边境观测 |
| 19 | `dao_quest_ch4_01` | `quest` | +2 | 25 | `quest:q_v12_ch4_01_grey_fog` | 是 | 第四篇·高原外围（半步祭道二至三重） | 主线·高原外围踏足灰雾边境 |
| 20 | `dao_node_m11` | `exploration_node` | +3 | 28 | `node:node_v12_m11_sacrifice_cycle_audit` | 是 | 第四篇·高原外围（半步祭道二至三重） | 万古祭战原·复生周期考证 |
| 21 | `dao_node_m12` | `exploration_node` | +4 | 32 | `node:node_v12_m12_yefan_henren_and_diguan` | 是 | 第四篇·高原外围（半步祭道二至三重） | 纪元轮回海·叶凡狠人帝关残影 |
| 22 | `dao_boss_periphery` | `boss_victory` | +3 | 35 | `boss:v12_boss_periphery_war_emperor` | 是 | 第四篇·高原外围（半步祭道二至三重） | 首破·万古祭战诡异仙帝 |
| 23 | `dao_node_m13` | `exploration_node` | +4 | 39 | `node:node_v12_m13_huang_solitary_projection` | 是 | 第四篇·高原外围（半步祭道三重） | 荒帝独战遗墟·他化自在残响 |
| 24 | `dao_quest_ch4_04` | `quest` | +3 | 42 | `quest:q_v12_ch4_04_huang_projection` | 是 | 第四篇·高原外围（半步祭道三重） | 主线·外围终局荒帝独战八祖实证 |
| 25 | `dao_node_m14` | `exploration_node` | +2 | 44 | `node:node_v12_m14_isolation_sampling` | 是 | 第五篇·缓冲地带（半步祭道四至六重） | 不祥感染原·原初隔离采样 |
| 26 | `dao_node_m15` | `exploration_node` | +2 | 46 | `node:node_v12_m15_fiend_dao_analysis` | 是 | 第五篇·缓冲地带（半步祭道四至六重） | 十凶堕化域·道果解析 |
| 27 | `dao_node_m16` | `exploration_node` | +2 | 48 | `node:node_v12_m16_anlan_mist_record` | 是 | 第五篇·缓冲地带（半步祭道五至六重） | 祭道断界山·安澜入雾档案 |
| 28 | `dao_node_m17` | `exploration_node` | +2 | 50 | `node:node_v12_m17_unseal_core_gate` | 是 | 第五篇·缓冲地带（半步祭道六重） | 始祖沉眠门庭·启封核心门户 |
| 29 | `dao_boss_fiend_01` | `boss_victory` | +2 | 52 | `boss:v12_boss_fiend_nine_nether` | 是 | 第五篇·十凶镇压（半步祭道四至六重） | 首破·诡异九幽獓 |
| 30 | `dao_boss_fiend_02` | `boss_victory` | +2 | 54 | `boss:v12_boss_fiend_god_stone` | 是 | 第五篇·十凶镇压（半步祭道四至六重） | 首破·诡异打神石 |
| 31 | `dao_boss_fiend_03` | `boss_victory` | +2 | 56 | `boss:v12_boss_fiend_horned_ant` | 是 | 第五篇·十凶镇压（半步祭道四至六重） | 首破·诡异天角蚁 |
| 32 | `dao_boss_fiend_04` | `boss_victory` | +2 | 58 | `boss:v12_boss_fiend_kunpeng` | 是 | 第五篇·十凶镇压（半步祭道四至六重） | 首破·诡异鲲鹏 |
| 33 | `dao_boss_fiend_05` | `boss_victory` | +2 | 60 | `boss:v12_boss_fiend_true_dragon` | 是 | 第五篇·十凶镇压（半步祭道四至六重） | 首破·诡异真龙 |
| 34 | `dao_boss_fiend_06` | `boss_victory` | +2 | 62 | `boss:v12_boss_fiend_heavenly_phoenix` | 是 | 第五篇·十凶镇压（半步祭道四至六重） | 首破·诡异天凤 |
| 35 | `dao_boss_fiend_07` | `boss_victory` | +2 | 64 | `boss:v12_boss_fiend_qilin` | 是 | 第五篇·十凶镇压（半步祭道五至六重） | 首破·诡异麒麟 |
| 36 | `dao_boss_fiend_08` | `boss_victory` | +2 | 66 | `boss:v12_boss_fiend_thunder_emperor` | 是 | 第五篇·十凶镇压（半步祭道五至六重） | 首破·诡异雷帝 |
| 37 | `dao_boss_fiend_09` | `boss_victory` | +2 | 68 | `boss:v12_boss_fiend_gu` | 是 | 第五篇·十凶镇压（半步祭道五至六重） | 首破·诡异蛄 |
| 38 | `dao_boss_fiend_10` | `boss_victory` | +2 | 70 | `boss:v12_boss_fiend_nine_leaf_grass` | 是 | 第五篇·十凶镇压（半步祭道六重） | 首破·诡异九叶剑草 |
| 39 | `dao_boss_anlan_p1` | `boss_victory` | +4 | 74 | `boss:v12_boss_anlan_xiandi` | 是 | 第五篇·安澜一阶段（半步祭道四重） | 首破·仙帝安澜 |
| 40 | `dao_boss_anlan_p2` | `boss_victory` | +4 | 78 | `boss:v12_boss_anlan_jidao` | 是 | 第五篇·安澜二阶段（半步祭道六重） | 首破·祭道安澜 |
| 41 | `dao_quest_ch5_03` | `quest` | +2 | 80 | `quest:q_v12_ch5_03_anlan_severed_mt` | 是 | 第五篇·缓冲地带（半步祭道六重） | 主线·祭道断界山十凶与安澜终战 |
| 42 | `dao_quest_ch5_04` | `quest` | +2 | 82 | `quest:q_v12_ch5_04_slumber_gate` | 是 | 第五篇·缓冲地带（半步祭道六重） | 主线·始祖沉眠门庭启封高原核心 |
| 43 | `dao_node_m18` | `exploration_node` | +3 | 85 | `node:node_v12_m18_legion_orders_audit` | 是 | 第六篇·高原核心（半步祭道七重） | 万帝镇守城·调兵令核查 |
| 44 | `dao_node_m19` | `exploration_node` | +3 | 88 | `node:node_v12_m19_palaces_survey` | 是 | 第六篇·高原核心（半步祭道七重） | 黑暗石殿·始祖宫阙测绘 |
| 45 | `dao_boss_core_palace` | `boss_victory` | +4 | 92 | `boss:v12_boss_core_palace_emperor` | 是 | 第六篇·高原核心（半步祭道七重） | 首破·始祖亲随镇殿仙帝 |
| 46 | `dao_node_m20` | `exploration_node` | +4 | 96 | `node:node_v12_m20_revival_circuit_study` | 是 | 第六篇·高原核心（半步祭道七至八重） | 始祖沉眠庭·复活回路解析 |
| 47 | `dao_quest_ch6_03` | `quest` | +3 | 99 | `quest:q_v12_ch6_03_slumber_court` | 是 | 第六篇·高原核心（半步祭道八重） | 主线·始祖沉眠庭破解复活回路 |
| 48 | `dao_node_m21` | `exploration_node` | +4 | 103 | `node:node_v12_m21_consciousness_spectrum` | 是 | 第六篇·高原核心（半步祭道八重） | 高原深渊·聚合意识频谱测绘 |
| 49 | `dao_quest_ch6_04` | `quest` | +3 | 106 | `quest:q_v12_ch6_04_consciousness_abyss` | 是 | 第六篇·高原核心（半步祭道八重） | 主线·高原深渊洞悉聚合意识本源 |
| 50 | `dao_node_m22` | `exploration_node` | +4 | 110 | `node:node_v12_m22_sage_assembly_altar` | 是 | 第七篇·祭坛外围（半步祭道九重） | 万祖祭坛外围·先贤共鸣备战 |
| 51 | `dao_boss_anlan_altar` | `boss_victory` | +6 | 116 | `boss:v12_boss_anlan_altar_protector` | 是 | 第七篇·祭坛外围（半步祭道九重） | 首破·祭道安澜（祭坛护法） |
| 52 | `dao_quest_ch7_01` | `quest` | +4 | 120 | `quest:q_v12_ch7_01_altar_periphery` | 是 | 第七篇·祭坛外围（半步祭道九重） | 主线·黑暗祭坛再破护法安澜 |
| 53 | `dao_node_m23` | `exploration_node` | +5 | 125 | `node:node_v12_m23_revival_trace_verify` | 是 | 第七篇·十祖寂灭殿（祭道初成至深耕） | 十祖寂灭殿·复生溯源实测 |
| 54 | `dao_boss_anc_01` | `boss_victory` | +1 | 126 | `boss:v12_boss_ancestor_01_gaoyang` | 是 | 第七篇·十祖压制（祭道初成至深耕） | 首压·诡异始祖高阳 |
| 55 | `dao_boss_anc_02` | `boss_victory` | +1 | 127 | `boss:v12_boss_ancestor_02_cangyuan` | 是 | 第七篇·十祖压制（祭道初成至深耕） | 首压·诡异始祖沧渊 |
| 56 | `dao_boss_anc_03` | `boss_victory` | +1 | 128 | `boss:v12_boss_ancestor_03_moshu` | 是 | 第七篇·十祖压制（祭道初成至深耕） | 首压·诡异始祖墨殊 |
| 57 | `dao_boss_anc_04` | `boss_victory` | +1 | 129 | `boss:v12_boss_ancestor_04_qijin` | 是 | 第七篇·十祖压制（祭道初成至深耕） | 首压·诡异始祖祁烬 |
| 58 | `dao_boss_anc_05` | `boss_victory` | +1 | 130 | `boss:v12_boss_ancestor_05_huanyou` | 是 | 第七篇·十祖压制（祭道初成至深耕） | 首压·诡异始祖桓幽 |
| 59 | `dao_boss_anc_06` | `boss_victory` | +1 | 131 | `boss:v12_boss_ancestor_06_loushang` | 是 | 第七篇·十祖压制（祭道稳固至深耕） | 首压·诡异始祖娄殇 |
| 60 | `dao_boss_anc_07` | `boss_victory` | +1 | 132 | `boss:v12_boss_ancestor_07_mingyan` | 是 | 第七篇·十祖压制（祭道稳固至深耕） | 首压·诡异始祖冥衍 |
| 61 | `dao_boss_anc_08` | `boss_victory` | +1 | 133 | `boss:v12_boss_ancestor_08_xue` | 是 | 第七篇·十祖压制（祭道稳固至深耕） | 首压·诡异始祖胥厄 |
| 62 | `dao_boss_anc_09` | `boss_victory` | +1 | 134 | `boss:v12_boss_ancestor_09_chaoji` | 是 | 第七篇·十祖压制（祭道稳固至深耕） | 首压·诡异始祖晁寂 |
| 63 | `dao_boss_anc_10` | `boss_victory` | +1 | 135 | `boss:v12_boss_ancestor_10_kuihuang` | 是 | 第七篇·十祖压制（祭道深耕） | 首压·诡异始祖夔荒 |
| 64 | `dao_quest_ch7_02` | `quest` | +3 | 138 | `quest:q_v12_ch7_02_ten_ancestors` | 是 | 第七篇·十祖寂灭殿（祭道深耕） | 主线·十祖寂灭殿迎战十大始祖本体 |
| 65 | `dao_node_m24` | `exploration_node` | +2 | 140 | `node:node_v12_m24_coffin_ash_probe` | 是 | 第七篇·祭坛战前探察（祭道深耕） | 原初终极祭坛·骨灰盒外围探察 |
| 66 | `dao_node_h01` | `exploration_node` | +1 | 141 | `node:node_v12_h01_gate_survey` | 是 | 隐藏篇·古地府（跨阶段可探） | 古地府幽门勘察 |
| 67 | `dao_node_h02` | `exploration_node` | +1 | 142 | `node:node_v12_h02_legion_roster` | 是 | 隐藏篇·古地府（跨阶段可探） | 亡者天城·调兵名册拓印 |
| 68 | `dao_node_h03` | `exploration_node` | +1 | 143 | `node:node_v12_h03_transport_pipeline` | 是 | 隐藏篇·古地府（跨阶段可探） | 尸骸转运道·原初暗渠追踪 |
| 69 | `dao_node_h04` | `exploration_node` | +2 | 145 | `node:node_v12_h04_decode_revival_proof` | 是 | 隐藏篇·古地府（跨阶段可探） | 轮回源室·始祖复生铁证破译 |
| 70 | `dao_puz_h04` | `puzzle` | +2 | 147 | `puzzle:puz_v12_netherworld_archive_decode` | 是 | 隐藏篇·古地府（跨阶段可探） | 解谜·轮回源室始祖复生档案破译 |
| 71 | `dao_boss_netherworld` | `boss_victory` | +2 | 149 | `boss:v12_boss_netherworld_sovereign` | 是 | 隐藏篇·古地府（跨阶段可探） | 首破·古地府轮回镇魂帝 |
| 72 | `dao_quest_h04` | `quest` | +1 | 150 | `quest:q_v12_h04_samsara_source` | 是 | 隐藏篇·古地府（跨阶段可探） | 支线·轮回源室古地府隐藏线终章 |

## 四、道痕累计成长曲线与门槛可达性证明

| 成长阶段 | 既有道痕门槛 | 正常游玩到达节点 | 此时自然累计道痕 | 富余 / 判定 |
|---|---:|---|---:|---|
| 仙帝三道沉淀（`xiandi_refined`） | 5 | 完成任意 1 条主通道（魂河 7 / 葬坑 6 / 四极 7） | 6–7 | +1 ~ +2 ✅ 无死锁 |
| 仙帝极巅（`xiandi_peak`） | 12 | 完成任意 2 条主通道 | 13–14 | +1 ~ +2 ✅ 无死锁 |
| 半步祭道一重 | 20 | 三条主通道全部贯通（XII-01~09，解锁 XII-10） | 20 | 精确达标 ✅ |
| 半步祭道二重 | 30 | 第四篇外围推进至 XII-12（节点+任务） | 32 | +2 ✅ |
| 半步祭道三重 | 42 | 第四篇外围全通（解锁 XII-14） | 42 | 精确达标 ✅ |
| 半步祭道四重 | 55 | 第五篇 XII-14/15 + 6 尊十凶 + 仙帝安澜 | 62 | +7 ✅ |
| 半步祭道五重 | 68 | 第五篇推进至 8 尊十凶 + XII-16 节点 | 68 | 精确达标 ✅ |
| 半步祭道六重 | 80 | 第五篇全通（10 凶 + 祭道安澜 + 解锁 XII-18） | 82 | +2 ✅ |
| 半步祭道七重 | 92 | 第六篇 XII-18~20 + 镇殿仙帝 | 96 | +4 ✅ |
| 半步祭道八重 | 105 | 第六篇全通（解锁 XII-22） | 106 | +1 ✅ |
| 半步祭道九重 | 120 | 第七篇 XII-22 全通（祭坛护法安澜 + 解锁 XII-23） | 120 | 精确达标 ✅ |
| 祭道初成 | 130 | 古地府隐藏线（+10）+ 压制 1 尊始祖（+1）或 XII-23 节点（+5）+ 压制 5 尊始祖 | 131–136 | +1 ~ +6 ✅ |
| 祭道稳固 | 140 | 古地府（+10）+ XII-23 节点（+5）+ 压制 5 尊始祖（+5） | 140 | 精确达标 ✅ |
| 祭道深耕 | 150 | 古地府（+10）+ XII-23 全 10 始祖与任务 + XII-24 外围骨灰盒探察（+2，无需先通真结局） | 150 | 精确达标 ✅（封顶 150） |

## 五、三条研究来源与主动耗材消耗表

### 1. 自然产出源清单（探索节点 / 解谜 / 任务 / Boss 首杀）

| 来源 ID | 研究路线 | 阶段划分 | 增幅 | 触发条件 | 对应篇章 | 说明 |
|---|---|---|---:|---|---|---|
| `res_con_m10_fog_obs` | `consciousness` | early_discovery | +10% | `node:node_v12_m10_grey_fog_observation` | 第四篇·灰雾边境 | 初测高原意志波动 |
| `res_con_m13_huang_proj` | `consciousness` | early_discovery | +15% | `node:node_v12_m13_huang_solitary_projection` | 第四篇·荒帝独战遗墟 | 记录荒帝独战高原意志压迫特征 |
| `res_con_m18_legion_audit` | `consciousness` | mid_analysis | +15% | `node:node_v12_m18_legion_orders_audit` | 第六篇·万帝镇守城 | 解析高原意识调兵层级 |
| `res_con_m19_palaces_survey` | `consciousness` | mid_analysis | +15% | `node:node_v12_m19_palaces_survey` | 第六篇·黑暗石殿 | 测绘黑暗石殿意志覆盖范围 |
| `res_con_m21_spectrum` | `consciousness` | late_research | +15% | `node:node_v12_m21_consciousness_spectrum` | 第六篇·高原深渊 | 测绘聚合意识频谱结构 |
| `res_con_q_ch6_04` | `consciousness` | late_research | +15% | `quest:q_v12_ch6_04_consciousness_abyss` | 第六篇·高原深渊终章 | 建立聚合意识控制机制模型 |
| `res_con_m24_coffin_probe` | `consciousness` | pre_endgame | +10% | `node:node_v12_m24_coffin_ash_probe` | 第七篇·原初终极祭坛外围 | 探查骨灰盒意识修复干扰节点 |
| `res_pri_m05_illusion` | `primordial` | early_discovery | +5% | `node:node_v12_m05_illusion_guard` | 第二篇·万帝沉眠陵 | 识别原初物质侵染尸骸初期规律 |
| `res_pri_m14_sampling` | `primordial` | early_discovery | +10% | `node:node_v12_m14_isolation_sampling` | 第五篇·不祥感染原 | 原初物质 L1/L2 隔离采样建档 |
| `res_pri_anlan_jidao` | `primordial` | pre_endgame | +5% | `boss:v12_boss_anlan_jidao` | 第五篇·祭道断界山 | 解析祭道安澜高阶原初污染印记 |
| `res_rev_m06_duande` | `revival` | early_discovery | +5% | `node:node_v12_m06_duande_counsel` | 第二篇·黑棺献祭窟 | 段德留话：始祖复生初阶线索 |
| `res_rev_m11_cycle_audit` | `revival` | early_discovery | +10% | `node:node_v12_m11_sacrifice_cycle_audit` | 第四篇·万古祭战原 | 考证万古祭战诡异周期复生 |
| `res_rev_h01_gate` | `revival` | early_discovery | +5% | `node:node_v12_h01_gate_survey` | 隐藏篇·古地府幽门 | 古地府幽门复生潮痕勘察 |
| `res_rev_h03_pipeline` | `revival` | early_discovery | +5% | `node:node_v12_h03_transport_pipeline` | 隐藏篇·尸骸转运道 | 追踪尸骸与原初供能暗渠 |
| `res_rev_h04_decode` | `revival` | mid_analysis | +10% | `node:node_v12_h04_decode_revival_proof` | 隐藏篇·轮回源室 | 破译古地府始祖复生铁证 |
| `res_rev_puz_netherworld` | `revival` | mid_analysis | +10% | `puzzle:puz_v12_netherworld_archive_decode` | 隐藏篇·轮回源室解谜 | 解开轮回源室始祖复生档案机关 |
| `res_rev_m20_circuit` | `revival` | late_research | +15% | `node:node_v12_m20_revival_circuit_study` | 第六篇·始祖沉眠庭 | 测绘始祖沉眠庭复活滋养回路 |
| `res_rev_q_ch6_03` | `revival` | late_research | +15% | `quest:q_v12_ch6_03_slumber_court` | 第六篇·始祖沉眠庭主线 | 完成复活滋养回路主线解析 |
| `res_rev_m23_trace` | `revival` | pre_endgame | +10% | `node:node_v12_m23_revival_trace_verify` | 第七篇·十祖寂灭殿 | 实测十大始祖复生溯源链路 |

### 2. 主动耗材研究动作清单（原子扣材 + 次数上限 + 防重防回滚）

| 动作 ID | 研究路线 | 动作名称 | 消耗材料 | 单次增幅 | 次数上限 | 前置条件 |
|---|---|---|---|---:|---|---|
| `act_res_pri_l1_analysis` | `primordial` | 解析 L1 污染碎片 | `mat_v12_primordial_l1_fragment` ×3 | +5% | 6 次（合计 +30%） | 无额外前置（需已进入第十二卷） |
| `act_res_pri_l2_analysis` | `primordial` | 析解 L2 原初样本 | `mat_v12_primordial_l2_sample` ×2 | +8% | 5 次（合计 +40%） | 路线进度 ≥30% |
| `act_res_pri_l2_deep_synthesis` | `primordial` | 终局前原初本质总成 | `mat_v12_primordial_l2_sample` ×4 | +5% | 2 次（合计 +10%） | 路线进度 ≥85% |
| `act_res_rev_seal_analysis` | `revival` | 剖析轮回破妄印 | `item_v12_netherworld_broken_seal` ×1 | +10% | 1 次（合计 +10%） | 无额外前置（需已进入第十二卷） |
| `act_res_rev_final_cut` | `revival` | 推演终局断供斩链 | `mat_v12_primordial_l2_sample` ×2 | +5% | 1 次（合计 +5%） | 路线进度 ≥85%；完成节点 `node_v12_m20_revival_circuit_study` |
| `act_res_con_final_synthesis` | `consciousness` | 推演意识阻断协议 | `mat_v12_primordial_l2_sample` ×2 | +5% | 1 次（合计 +5%） | 路线进度 ≥85%；完成节点 `node_v12_m21_consciousness_spectrum` |

### 3. 三条研究总和核验

- **高原意识研究（`consciousnessPct`）**：自然 95% + 主动终局推演 5% = **100%**（单节点 `node_v12_m21` 仅 +15%、单任务 `q_v12_ch6_04` 仅 +15%，绝不一键 100%）。
- **原初本质研究（`primordialPct`）**：自然 20% + L1 碎片循环 30%（6×5%）+ L2 样本循环 40%（5×8%）+ L2 终局总成 10%（2×5%）= **100%**。
- **复活机制研究（`revivalPct`）**：自然 85% + 轮回破妄印剖析 10% + 终局断供推演 5% = **100%**（获印本身不等于破解复活机制）。

## 六、旧布尔与新百分比双真源收敛及迁移规则

1. **权威来源**：`researchProgress.{consciousnessPct, primordialPct, revivalPct}` 为唯一权威研究数值；R29 祭道突破（75% / 85% / 90%）严格读取该百分比字段。
2. **兼容同步**：当 `consciousnessPct >= 100` 时单向同步 `primordialResearch.plateauConsciousnessStudied = true`；当 `revivalPct >= 100` 时单向同步 `primordialResearch.revivalMechanismCracked = true`；**绝不**反向伪造 `plotFlags` 或任务完成状态。
3. **防绕过**：随意将旧布尔改为 `true` 不会提高新百分比，也无法绕过祭道突破门槛。
4. **Schema 9 旧存档安全迁移**：仅在载入 3A1 之前的旧存档（`researchSourcesRecorded === undefined`）且具备可信 `plotFlags` / `completedNodes` 证据时执行一次幂等下限迁移（取 `Math.max(现有值, 迁移下限)`），绝不降级已有进度、绝不将单个旧布尔解释为 100%、缺可信证据时绝不补造进度，并写入 `legacy_migration:schema9_v1` 标记确保读盘与 Mod 开关切换不重复发放。

| 迁移规则 ID | 目标路线 | 旧布尔字段 | 可信 `plotFlags` 证据 | 可信节点证据 | 迁移最低合理进度 | 说明 |
|---|---|---|---|---|---:|---|
| `legacy_con_node_m21` | `consciousness` | `plateauConsciousnessStudied` | `flag_v12_plateau_consciousness_studied` | `node_v12_m21_consciousness_spectrum` | 40% | 旧档 plateauConsciousnessStudied=true 且有可信剧情/节点证据，迁移最低合理进度 40%（不直接补满 100%） |
| `legacy_con_ch6_complete` | `consciousness` | `plateauConsciousnessStudied` | `flag_v12_ch6_core_complete` | — | 60% | 旧档 plateauConsciousnessStudied=true 且已完成第六篇高原核心主线，迁移最低合理进度 60% |
| `legacy_rev_netherworld` | `revival` | `netherworldEvidenceFound` | `flag_v12_netherworld_evidence_found` / `flag_v12_netherworld_chain_complete` | `node_v12_h04_decode_revival_proof` | 25% | 旧档 netherworldEvidenceFound=true 且有古地府铁证，迁移最低合理进度 25% |
| `legacy_rev_cracked` | `revival` | `revivalMechanismCracked` | `flag_v12_revival_mechanism_cracked` / `flag_v12_revival_research_done` | `node_v12_m20_revival_circuit_study` | 50% | 旧档 revivalMechanismCracked=true 且有始祖沉眠庭回路证据，迁移最低合理进度 50% |
| `legacy_pri_m14_sampled` | `primordial` | `none` | `flag_v12_m14_l2_sampled` | `node_v12_m14_isolation_sampling` | 15% | 旧档已完成 XII-14 隔离采样，迁移原初本质最低合理进度 15% |

> 组合说明：当 `netherworldEvidenceFound` 与 `revivalMechanismCracked` 均具备可信证据时，复活机制旧档迁移下限提升至 **65%**（仍严格低于 75% 与 100%）。

## 七、R29 13 阶成长可达性验证

在新增测试 `3A1-D` 中，全程**零调用** `setV12DaoTraceInsight` / `setV12ResearchTrackProgress`，仅通过自然探索、解谜、主线/支线任务、Boss 首杀与主动耗材研究：
- 依次完成仙帝内部两次沉淀突破（`entry -> refined -> peak`）、半步祭道一重至九重、祭道初成（75%）、祭道稳固（85%）、祭道深耕（90%）；
- 破入祭道初成时三线实测为 `85% / 82% / 85%`，`lockedBeforeJidaoPctFloor === 82`，**未自动补满 100%**；
- 破入祭道稳固前在 `82% < 85%` 时被正确拦截，补做第 5 次 L2 解析升至 `90%` 后正常突破；
- 全程 `state.realmIndex === 29` 且 `REALMS.length === 30`。

## 八、Schema 9 / WDCS1 / 六槽位兼容验证

- `CURRENT_MOD_SCHEMA_VERSION === 9` 保持不变；
- 连续 3 次 JSON 序列化/反序列化、`WDCS1` 加密口令导出/导入、6 槽位（`slot_1` ~ `slot_6`）存档读取、`Mod OFF -> ON` 切换后，`daoTraceInsight`、`daoTraceSourcesRecorded`、`researchProgress`、`researchSourcesRecorded`、`researchActionCounts` 完全一致，零重复发放。

## 九、工程构建与专项测试结果

| 检查项 | 执行命令 | 结果 |
|---|---|---|
| TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | **PASS**（0 错误） |
| Vite 生产构建 | `npx vite build --outDir /tmp/3a1-dist`（Node v22.14.0） | **PASS**（`✓ 1798 modules transformed. built in 1.81s`） |
| 新增 3A1 专项测试 | `node --import tsx --test src/game/stage_xii_batch3_3a1.test.ts` | **PASS**（4 / 4） |
| 第十二卷全部专项测试（6 套件） | `node --import tsx --test src/game/stage_xii_*.test.ts` | **PASS**（**48 / 48**，0 fail / 0 skipped：3A1 `4`、MAP-01 `22`、HARDEN-01 `6`、HARDEN-02 `4`、B1 `6`、B2 `6`） |

## 十、全仓测试与固定基线历史失败逐项对照

执行全仓测试：`node --import tsx --test src/game/*.test.ts`
- **实测总计**：`567` 用例（含本阶段新增 4 项）、`24` suites、`539` 通过、`28` 失败、`0` 取消、`0` 跳过（退出码 `1`，**非全绿**）。
- **逐项对照结论**：本阶段**零新增回归**；28 项失败中 **27 项**与基线 `e137d22a` 审计报告（AUDIT-01 第十节）记录的既有 Stage 18.x 历史失败逐条完全一致，另 **1 项**（`not ok 376` `B35-R1-02`）已在未修改的固定基线 `e137d22a` 独立 worktree 实测复现完全相同报错（`R25->R26 blocked: 突破灵材：九天仙尊丹: 0 / 1`），确认为既有 Stage 18.3 基线固有失败而非本阶段引入。

| # | 测试文件 | 编号与用例名 | 基线 `e137d22a` 对照状态 |
|---:|---|---|---|
| 1 | `engine.test.ts` | `not ok 243` — Ascension Gear Chain 4 | 既有历史失败（AUDIT-01 #1） |
| 2–5 | `stage18Audit.test.ts` | `not ok 265, 267, 268, 269` — Stage 18.1 Test 7 / 18.2 Test 9, 10, 11 | 既有历史失败（AUDIT-01 #2） |
| 6 | `stage18_3a.test.ts` | `not ok 274` — Stage 18.3-A P1 Test 4 | 既有历史失败（AUDIT-01 #3） |
| 7–11 | `stage18_3b1.test.ts` | `not ok 278, 279, 280, 281, 282` — B1-1 Test 3 / B1-2 Test 4, 5, 6 / Supplement Test 7 | 既有历史失败（AUDIT-01 #4） |
| 12–15 | `stage18_3b1_v2.test.ts` | `not ok 296, 297, 299, 300` — Task C, D, F&G, H&I | 既有历史失败（AUDIT-01 #5） |
| 16 | `stage18_3b1_v2_1.test.ts` | `not ok 309` — V2.1 Independent Same-Seed Online vs Offline RNG Matrix | 既有历史失败（AUDIT-01 #6） |
| 17 | `stage18_3b1_v2_1_r1.test.ts` | `not ok 314` — R1-LEDGER-01 & R1-LEDGER-02 | 既有历史失败（AUDIT-01 #7） |
| 18 | `stage18_3b3_2_pet_curve_catchup.test.ts` | `not ok 342` — B32-PARITY-01 | 既有历史失败（AUDIT-01 #8） |
| 19 | `stage18_3b3_3_pet_scale_model_b.test.ts` | `not ok 356` — B33-T8 | 既有历史失败（AUDIT-01 #9） |
| 20–21 | `stage18_3b3_4_pet_special_rewards.test.ts` | `not ok 361, 362` — B34-T4, B34-T5 & T6 | 既有历史失败（AUDIT-01 #10） |
| 22–23 | `stage18_3b3_5_final_acceptance.test.ts` | `not ok 368, 369` — B35-PHASE5, B35-PHASE6 | 既有历史失败（AUDIT-01 #11） |
| 24 | `stage18_3b3_5_r1_1_evidence_audit.test.ts` | `not ok 372` — B35-R1.1-01 | 既有历史失败（AUDIT-01 #12） |
| 25 | `stage18_3b3_5_r1_real_progression.test.ts` | `not ok 376` — B35-R1-02 | 已于未改动基线 `e137d22a` 独立 worktree 实测同报错复现（R25→R26 缺九天仙尊丹） |
| 26 | `stage18_3b3_5_r1_real_progression.test.ts` | `not ok 377` — B35-R1-03 | 既有历史失败（AUDIT-01 #13） |
| 27 | `stage18_3b3_5_r2_realm_breakthrough.test.ts` | `not ok 381` — B35-R2-04 | 既有历史失败（AUDIT-01 #14） |
| 28 | `stage18_7_r4_current_realm_breakthrough.test.ts` | `not ok 391` — R4-GATE-06 | 既有历史失败（AUDIT-01 #15） |

## 十一、已知问题与遗留风险

1. **按本阶段边界刻意保留未实施项**：P0–P10 权限状态机与地图鉴权、侵蚀 0.85 抗蚀与在线 100 不可逆坏结局锁定、`v12CorruptionLastSettledAt` 时间单调结算与离线撤退/采集地图侵蚀口径、XII-24 六状态机与 11 项破源条件等均严格未触碰，留待后续独立子批次按序实施。
2. **古地府隐藏线与 150 道痕关系**：当前 72 项一次性道痕来源横跨全部 28 图（主线 24 图 140 点 + 古地府隐藏 4 图 10 点 = 150 点）；若玩家完全跳过古地府隐藏线，道痕最高自然积累至 140（可正常达半步祭道九重、祭道初成、祭道稳固），需探明古地府隐藏线方能补齐最后 10 点达到 150 冲刺祭道深耕。
3. **测试辅助兼容接口保留**：`setV12DaoTraceInsight` 与 `setV12ResearchTrackProgress` 为保持既有 B1/B2/HARDEN 单测兼容而保留，已增加 `caller: "ui" | "gameplay"` 拒绝守卫且全仓生产代码零调用；后续如全部历史单测切换至自然产出辅助函数，可进一步收窄为仅限测试环境调用。

## 十二、最终结论：**`PASS`**

本阶段（Stage XII-BATCH3-3A1）在固定基线 `e137d22a` 上严格按有限范围完成了道痕（0–150）与三条研究（0–100%）的自然成长链、主动 L1→L2 耗材研究闭环、研究双真源收敛与 Schema 9 旧存档安全迁移、`Volume12View` 必要展示与交互，以及 4 组强制专项测试；`npm run lint`、`npx vite build` 与全部 48 项第十二卷专项测试全部通过，全仓回归零新增失败，未触碰任何排除系统，已停工等待独立审核。
