# Stage XII-CONTENT-03-AUDIT-01｜高原外围及缓冲地带内容与系统只读盘点

- 项目：《武道长生录》
- 执行 Agent：WorkBuddy DeepSeek-V4-Flash
- 总策划 / 最终设计负责人：GPT
- 审查性质：**只读审计（Read-Only Audit）**，不修改业务源码、配置、既有测试及历史报告
- 审查范围：XII-10 灰雾边境 ～ XII-16 祭道断界山（7 张地图），并附带 XII-17 始祖沉眠门庭（核心入口）作为依赖参照
- 机器可读目录：`docs/reports/Stage-XII-CONTENT-03-AUDIT-01-data/`

---

## 1. 审查结论

**只读审计完成：无 P0 缺陷；登记 4 项 P1 设计/机制缺口与 8 项 P2 事项，均不阻断现有主线；业务源码零改动。**

| 项目 | 结论 |
|---|---|
| 七图正式注册 | 7 张地图全部存在并可进入（权限 P2/P3），七图共 7 个主线观测节点、7 条主线任务、16 个怪物（2 普通 / 1 精英 / 13 Boss）、10 位十凶、3 个可用采集点 |
| 内容纵深 | **0 项 A 级**；3 B（XII-14/15/16）、2 C（XII-10/12）、2 D（XII-11/13）。七图**无支线任务、无隐藏事件、无机关谜题、无重复探索节点、无遗物收藏** |
| 外围复生机制 | **不存在实际生效的“击杀后重组复生”玩法**。普通怪/精英怪仅常规重生计时；13 个 Boss 中仅 3 个有可执行 `phases`（天凤、安澜仙帝、祭道安澜），且无一实现死亡复活 |
| 十凶与安澜 | 十凶 10/10 完整（#01 九幽獓 ～ #10 九叶剑草），但**仅天凤有阶段定义**，其余 9 位仅 `v12MechanismTag` 描述文本（生产代码无读取点）；安澜仙帝与祭道安澜各 2 阶段可由通用引擎执行；`v12MechanismTag` 文本所述“不朽盾再生/裂界矛/不灭遗痕”等未实现 |
| L2 原初样本供需 | 累计需求 **199**（R29 突破 177 + 研究动作 22）；一次性供给仅 **2**（XII-14 节点）。其余全部来自 Boss 反复击杀（有效重生 60/90 分钟）与 1 个低概率普通怪。**非循环锁死，但 P9（祭道初成）起形成显著时间门槛** |
| 权限与成长依赖 | P2 ～ P8 门槛全部可由前置主线满足，**无一强制依赖古地府、支线、隐藏、收藏或重复探索**；权威道痕总量仍为 150 且可由主线集齐；P9/P10 需研究 75%/90%、道痕 130/150 与 L2，链条闭合但依赖重刷 |
| 侵蚀与净蚀 | 侵蚀参数、抗蚀上限 0.85、离线封顶 60、丹药（-40/-65，在线消耗）正常；**“免费静心净蚀 (-40)”漏洞仍存在**：无消耗、无冷却、无权限限制，可连续将侵蚀清零（实测 85→45→5→0，背包不变） |
| 公共引擎复用 | 通用多阶段引擎、周期回血、周期压制、重复探索、多阶段机关、隐藏事件、任务追认、唯一遗物/收藏、零属性称号、侵蚀/离线结算等**全部可数据驱动复用**；仅“死亡触发复生次数/掉落门控”与“十凶标签机制”需要 GPT 设计并在引擎内新增最小字段 |
| 业务源码零改动 | 是。仅新增 `tools/audit-xii-cont-03.mjs` 与 `docs/reports/Stage-XII-CONTENT-03-AUDIT-01-data/`，`src/` 下零变更 |

---

## 2. Git 固定基线

| 项目 | 值 |
|---|---|
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 固定父分支 | `test/xii-content-02-final-fix-01` |
| 固定父提交 | `b9359344324360bea2540999bd36997567984f71` |
| 固定父 Tree | `c658ffa8e54e89b87525c3bc07c4139f607f3e67` |
| 目标审计分支 | `audit/xii-content-03-audit-01` |
| main 保护基线 | `c795116671eca35e4986c8c38813f89dac7d8079`（实施后未变） |
| 工作区 | `R:/wdcs/xii-audit-01`（由父仓库独立克隆，`core.autocrlf=false`） |
| 工具链 | Node `v22.23.4`、npm `10.9.9`、TypeScript `7.0.2`、Vite `8.4.3`、tsx `4.23.16` |
| 依赖方式 | Junction 联接既有共享 `node_modules`（与父工作区、CONTENT-02 各阶段同环境），未修改 `package.json` / lock 文件 |

基线核验记录：`git ls-remote` 返回父分支 `b935934…`、main `c795116…`；本地父工作区 HEAD/Tree 与之一致且干净；新工作区从固定提交创建，初始 `git status --short` 为空。

---

## 3. 七图内容完整清点

### 3.1 地图总览（正式注册）

| 地图 ID | 编号 | 名称 | 归属 | 角色 | 最低权限 | 侵蚀/分 | 进入条件 | 前置地图 |
|---|---|---|---|---|---|---:|---|---|
| `xii_m10_grey_fog_border` | XII-10 | 灰雾边境 | `v12_plateau_periphery` | periphery | **P2** | 2.2 | R29 + 三通道完成旗标 | m03 / m06 / m09 |
| `xii_m11_eternal_sacrifice_war_plain` | XII-11 | 万古祭战原 | `v12_plateau_periphery` | periphery | **P2** | 2.5 | 完成 `q_v12_ch4_01_grey_fog` | m10 |
| `xii_m12_era_samsara_sea` | XII-12 | 纪元轮回海 | `v12_plateau_periphery` | periphery | **P2** | 2.9 | 完成 `q_v12_ch4_02_war_plain` | m11 |
| `xii_m13_huang_solitary_battle_ruins` | XII-13 | 荒帝独战遗址 | `v12_plateau_periphery` | periphery | **P2** | 3.2 | 完成 `q_v12_ch4_03_samsara_sea` | m12 |
| `xii_m14_ominous_infection_plain` | XII-14 | 不祥侵染原 | `v12_plateau_buffer` | buffer | **P3** | 3.6 | 完成 `q_v12_ch4_04_huang_projection` + `flag_v12_ch4_periphery_complete` | m13 |
| `xii_m15_ten_fiends_corruption_domain` | XII-15 | 十凶堕化域 | `v12_plateau_buffer` | buffer | **P3** | 4.0 | 完成 `q_v12_ch5_01_infection_plain` | m14 |
| `xii_m16_jidao_severed_mountain` | XII-16 | 祭道断界山 | `v12_plateau_buffer` | buffer | **P3** | 4.5 | 完成 `q_v12_ch5_02_ten_fiends_domain` | m15 |
| `xii_m17_ancestor_slumber_gate`（参照） | XII-17 | 始祖沉眠门庭 | `v12_plateau_buffer` | buffer | **P4** | 4.8 | 完成 `q_v12_ch5_03_anlan_severed_mt` + `flag_v12_ten_fiends_all_cleared` + `flag_v12_jidao_anlan_defeated` | m16 |

来源：`src/game/data/volume12WorldData.ts:1126-1386`（`VOLUME12_MAPS`），`VOLUME12_MAP_MIN_AUTHORITY` 同文件 6220-6250 行。

### 3.2 逐图内容明细

| 地图 | 主线节点 | 主线任务 | 支线/隐藏/重复/机关 | 普通怪 | 精英 | Boss | 十凶 | 可用采集 | 其他 |
|---|---:|---|---|---:|---:|---:|---:|---|---|
| XII-10 | 1（`node_v12_m10_grey_fog_observation`，观测 2s，铜钱 1.5M + `flag_v12_m10_fog_observed`） | `q_v12_ch4_01_grey_fog` | 0/0/0/0 | 1 `v12_mob_grey_fog_trooper` | 0 | 0 | 0 | `gather_v12_grey_fog_wood`（伐木 98，驱雾灵木 1-2） | NPC `npc_v12_plateau_envoy`（接任务 + 商店：清源稳神丹 5,000,000 铜钱 / 净世莲心露 800 灵石） |
| XII-11 | 1（`node_v12_m11_sacrifice_cycle_audit`，`flag_v12_m11_cycle_verified`） | `q_v12_ch4_02_war_plain` | 0/0/0/0 | 0 | 1 `v12_elite_reviving_xianwang` | 0 | 0 | **无**（地图声明 `gatheringIds` 为 m10 的动作） | — |
| XII-12 | 1（`node_v12_m12_yefan_henren_and_diguan`，给叶凡·狠人/帝关石昊两枚先贤印记） | `q_v12_ch4_03_samsara_sea`（奖励功法 `tech_eternal_immortality`） | 0/0/0/0 | 0 | 0 | 1 `v12_boss_periphery_war_emperor`（无阶段） | 0 | `gather_v12_spirit_herb`（草药 100，镇魂清心草 1-2） | — |
| XII-13 | 1（`node_v12_m13_huang_solitary_projection`，给荒天帝先贤印记） | `q_v12_ch4_04_huang_projection`（奖励功法 `tech_tahua_free_method` + `flag_v12_ch4_periphery_complete`） | 0/0/0/0 | **0** | 0 | **0** | 0 | 无 | 全图无怪物、无采集 |
| XII-14 | 1（`node_v12_m14_isolation_sampling`，给 L2×2） | `q_v12_ch5_01_infection_plain`（九幽獓+打神石） | 0/0/0/0 | 1 `v12_mob_corrupted_fiend_beast` | 0 | 2：`v12_boss_fiend_nine_nether`、`v12_boss_fiend_god_stone`（均无阶段） | 2 | `gather_v12_demon_core_hunt`（狩猎 105，十凶残骨 1-2）；声明中的 `gather_v12_spirit_herb` 实为 m12 动作 | — |
| XII-15 | 1（`node_v12_m15_fiend_dao_analysis`） | `q_v12_ch5_02_ten_fiends_domain`（四凶） | 0/0/0/0 | 0 | 0 | 4：天角蚁、鲲鹏、真龙、天凤（**仅天凤有 2 阶段**） | 4 | **无**（声明的 `gather_v12_demon_core_hunt` 实为 m14 动作） | — |
| XII-16 | 1（`node_v12_m16_anlan_mist_record`） | `q_v12_ch5_03_anlan_severed_mt`（四凶 + 安澜两阶段） | 0/0/0/0 | 0 | 0 | 6：麒麟、雷帝、蛄、九叶剑草（无阶段）+ 安澜仙帝（2 阶段）+ 祭道安澜（2 阶段） | 4 | 无 | 无采集点 |
| XII-17（参照） | 1（`node_v12_m17_unseal_core_gate`） | `q_v12_ch5_04_slumber_gate`（+`flag_v12_ch5_buffer_complete`） | 0/0/0/0 | 0 | 0 | 0 | 0 | 无 | 指向核心入口，本阶段不展开 |

**七图汇总（不含 XII-17）**：节点 7、任务 7、Boss 13、普通怪 2、精英 1、十凶 10、机关 0、支线/隐藏/重复节点 0、遗物 0、收藏成就 0、可用采集动作 3 个（m10/m12/m14）、NPC 1、地图级一次性道痕来源 61 点。

### 3.3 物品、配方与成就

- `VOLUME12_ITEMS` 共 **19** 项：9 材料（沉魂砂、葬土玄铁、沉星地脉金、驱雾灵木、十凶扭曲道骨、万帝黑金、L1 碎片、L2 样本、轮回破妄印）、1 灵草（镇魂清心草）、2 丹药（清源稳神丹、净世莲心露）、7 装备（V12-T1 武器/战甲、T2 戟/披风、T3 剑/铠/靴）。
- `VOLUME12_RECIPES` 共 7 条：其中 **6 条**涉及外围可得材料（草药/驱雾灵木/十凶残骨）——`craft_v12_clear_origin_elixir`（P0，净蚀丹：草药×2+沉魂砂×2）、`craft_v12_pure_lotus_dew`（P2，净世莲心露：草药×3+L1×2）、`craft_v12_h_mingxin_lotus_pill`（P5，草药×2+沉魂砂×4）、`craft_v12_t2_ten_fiends_halberd`（P3：十凶残骨×8+驱雾灵木×6）、`craft_v12_t3_jidao_origin_sword`（P5：万帝黑金×10+十凶残骨×6）、`craft_v12_t3_void_step_greaves`（P5：万帝黑金×8+驱雾灵木×6）。**T2 披风 `eq_v12_t2_fiends_guard_cloak` 无锻造配方**，来源仅为 `q_v12_ch5_02` 主线奖励与天凤 25% 掉落。**所有配方均不消耗 L2**。
- `VOLUME12_ACHIEVEMENTS` 共 4 项，其中与外围直接相关的是 `ach_v12_ten_fiends_and_anlan`（平定十位十凶并击败一/二阶段安澜）。
- **重要口径说明**：地图 `specialResources` 为**说明性文本字段**（如 “灰雾凝晶”“万古战骨金”“涅槃清灰露”“半步祭道初阶锻材”等），多数名称**未在物品牌（`ITEMS`）注册**，不能视为已实装物品掉落；仅有已注册物品（驱雾灵木、镇魂清心草、L2、十凶残骨、清源稳神丹/净世莲心露、T1/T2 装备）有真实来源。

### 3.4 采集声明与实际可用性不一致（P2，非阻断）

| 地图 | 地图 `gatheringIds` 声明 | 动作实际 `reqMapId` | 实际当前图可用？ |
|---|---|---|---|
| XII-11 | `gather_v12_grey_fog_wood` | `xii_m10_grey_fog_border` | 否（仅在 m10 可执行） |
| XII-14 | `gather_v12_spirit_herb` | `xii_m12_era_samsara_sea` | 否（仅在 m12 可执行） |
| XII-15 | `gather_v12_demon_core_hunt` | `xii_m14_ominous_infection_plain` | 否（仅在 m14 可执行） |

（`VOLUME12_GATHERING_ACTIONS` 采集动作的可用地图由动作自身 `reqMapId` 决定，见 `volume12WorldData.ts:2193-2295`；地图 `gatheringIds` 与动作定义不一致时为陈旧/说明性配置。）

### 3.5 确切状态分级（按任务要求区分）

| 状态 | 具体对象 |
|---|---|
| 已注册且可执行 | 8 张地图（m10-m17）；7 个主线节点（`timed_observation`）；7 条主线任务（ch4_01~04、ch5_01~03）；全部 16 个怪物（可进入战斗）；3 个采集动作（地图实可用）；6 条涉及外围可得材料的配方；商店 2 条目；成就 `ach_v12_ten_fiends_and_anlan`；**3 个多阶段 Boss（天凤、安澜仙帝、祭道安澜）的 2 阶段机制** |
| 已注册但无实际玩法 | 13 个 Boss 中 **10 个无 `phases`**（祭战诡异仙帝 + 除天凤外 9 位十凶）；13 个 Boss 的 `v12MechanismTag` 描述全部**未被执行** |
| 只有文本 | 外围“诡异生灵倒下后借灰雾重组复生”仅存在地图描述/节点叙述（`volume12WorldData.ts:1142`、m10 节点 `narrative`）；`v12_elite_reviving_xianwang` 名称/描述暗示“复生”但无任何复生机制字段 |
| 只有机制标签 | 十凶 9/10 与祭战诡异仙帝的 `v12MechanismTag`；十凶宣示的“杀戮叠层/陨石镇压/极力崩星/阴阳暗暴/腐朽龙威/祥瑞反转/寂灭黑雷/错乱光阴/斩道邪剑/赤锋矛与不朽盾态势切换/不朽盾再生+裂界矛印记+不灭遗痕” |
| 只有候选设计 | `specialResources` 中未注册名称；`regionTheme`/`specialRuleSummary` 中宣称的“十凶试炼”“堕化十凶武装”“安澜遗痕”等玩法描述 |
| 完全缺失 | 支线任务、隐藏事件、机关谜题、重复探索、遗物收藏、地图内支线 NPC、任务对话、XII-13 的怪物/采集、XII-16 的采集点、十凶独立机制、外围复生引擎语义 |

---

## 4. 现有剧情及历史关系

**权威口径**：本轮以生产注册表（`VOLUME12_MAPS` / `VOLUME12_QUESTS` / `VOLUME12_NODES` / `VOLUME12_NPCS` / `VOLUME12_ITEMS` / `VOLUME12_ACHIEVEMENTS`）为准。仓库内未检索到独立针对 XII-10～XII-16 的正式策划草案；历史批次的若干设计/报告仅将该区域作为“后续范围”提及，**不得作为正式剧情依据**。以下均为**已注册正式文本**的归纳，不含任何自行补写。

### 4.1 主线剧情时间线（XII-10 → XII-17）

| 顺序 | 地图 | 正式文本要点（摘要） | 关键旗标 / 奖励 |
|---|---|---|---|
| 1 | XII-10 灰雾边境 | 三通道贯通后踏步高原外缘；体感原初灰雾（R=2.2/min）；“普通击杀在外围无法根除复活循环”；先贤遗音碑灵驻留，经营净蚀丹与净世莲心露 | `flag_v12_m10_fog_observed`；主线奖励 9,000,000 铜钱 + `eq_v12_t1_grey_mist_armor`；节点 +`flag_v12_netherworld_clue` 不在本图 |
| 2 | XII-11 万古祭战原 | 历代黑暗大祭留下的血战焦原；考证大祭周期；击败“复生诡异仙王” | `flag_v12_m11_cycle_verified`；主线奖励 10,000,000 + 驱雾灵木×4 |
| 3 | XII-12 纪元轮回海 | 大祭轮回投影出叶凡、狠人、帝关石昊的残影；逆乱时空残影不干涉主线大势；迎战“万古祭战诡异仙帝”（`v12_boss_periphery_war_emperor`，onDefeat `flag_v12_ch4_war_emperor_defeated`） | `flag_v12_sage_yefan_henren_mark`、`flag_v12_sage_diguan_shihao_mark`、`flag_v12_m12_projection_viewed`；主线奖励 12,000,000 + 功法 `tech_eternal_immortality` + 净世莲心露×1（**细则：该功法由 XII-12 主线合法授予，属三通道全部完成后的外围阶段，非三通道前置功法**） |
| 4 | XII-13 荒帝独战遗址 | 荒天帝独战八大始祖的百万年投影；他化自在剑意遗留；了解“断源”为唯一破局；开启高原缓冲地带 | `flag_v12_sage_huang_mark`、`flag_v12_m13_huang_viewed`；`q_v12_ch4_04` 奖励 15,000,000 + 功法 `tech_tahua_free_method` + `flag_v12_ch4_periphery_complete` |
| 5 | XII-14 不祥侵染原 | 缓冲入口，灰雾骤然浓稠；高浓原初碎片隔离采样；首批堕化十凶（九幽獓、打神石） | `flag_v12_m14_l2_sampled`；`q_v12_ch5_01` 奖励 18,000,000 + 十凶残骨×5 |
| 6 | XII-15 十凶堕化域 | 原初碎片压垮大道法则，四座堕化道坛（天角蚁、鲲鹏、真龙、天凤）；“唯有破其独立机制方可胜之”（文本设定 vs 实装：仅天凤有 2 阶段） | `flag_v12_m15_fiends_analyzed`；`q_v12_ch5_02` 奖励 25,000,000 + `eq_v12_t2_fiends_guard_cloak` |
| 7 | XII-16 祭道断界山 | 通向核心的最后断界天险；麒麟、雷帝、蛄、九叶剑草镇山；异域仙帝安澜持赤锋矛/不朽盾独立迎敌；败后投身原初灰雾蜕变为【祭道·安澜】 | `flag_v12_m16_anlan_archived`（节点）、`flag_v12_ten_fiends_all_cleared`、`flag_v12_ch5_anlan_done`（q ch5_03 奖励 40,000,000）；首破安澜仙帝 → `flag_v12_anlan_p1_defeated` / `flag_v12_anlan_entered_mist`（Boss onDefeat + 代码）；首破祭道安澜 → `flag_v12_jidao_anlan_defeated` / `flag_v12_anlan_dark_mark` |
| 8 | XII-17 始祖沉眠门庭（核心入口） | 核验全部十凶档案与安澜留印，推开暗门即是高原核心；可随时进退 | `q_v12_ch5_04` 奖励 45,000,000 + `flag_v12_ch5_buffer_complete` |

### 4.2 剧情要素归属

| 要素 | 归属判定（基于正式注册） |
|---|---|
| 黑暗大祭 | 正式：m11 主线描述“历代黑暗大祭兵戈残痕”、m11 节点“大祭周期考证”、`res_rev_m11_cycle_audit` 研究标签 |
| 纪元轮回 / 叶凡·狠人·帝关石昊 | 正式：m12 地图描述 / 节点 / 先贤印记；不篡改原著主线大势（文本自述） |
| 荒帝独战八祖遗址 | 正式：m13 地图描述 / 节点；仅史诗投影，不要求玩家替代荒帝完成历史战役（与任务书一致） |
| 诡异生灵复生 | **半文本**：m10 地图/节点叙述称“倒下后可借灰雾重组复生”，但无机制实现（P1-01）；正式机制仅存在于三通道守关 Boss 的“阶段回血/复苏”与十祖终局账本 |
| 十凶堕化 | **文本+数据**：十凶 10/10 已注册为 Boss，名称/标题（#01~#10）与描述完整；机制大多未实装 |
| 祭道·安澜 | **正式且可执行**：`v12_boss_anlan_xiandi` / `v12_boss_anlan_jidao` 各 2 阶段；`v12_boss_anlan_altar_protector` 存在于 XII-22（P7 护法，无阶段） |
| 高原外围 / 缓冲地带 | 正式：`regionGroup=v12_plateau_periphery`（XII-10~13）与 `v12_plateau_buffer`（XII-14~17） |
| 高原核心入口 | 正式：XII-17 `xii_m17_ancestor_slumber_gate` 与 `q_v12_ch5_04`；核心 XII-18+ 不在本次范围 |
| 历史设计草案 | **未发现独立的 XII-10~17 正式草案**；`Stage-XII-CONTENT-02-DESIGN-02.md` 只覆盖三主通道（XII-01~09）。旧批次文档中作为范围提及不作为正式设定 |

---

## 5. 外围复生实际状态（AUDIT-C）

数据：`revival-mechanism-audit.json`

### 5.1 实际状态

| 对象 | 是否存在复生 | 实际行为 |
|---|---|---|
| 普通怪（`v12_mob_grey_fog_trooper`、`v12_mob_corrupted_fiend_beast`） | 否 | 常规刷新，无 `phases`，无复生字段 |
| 精英（`v12_elite_reviving_xianwang`“复生诡异仙王”） | **否**（名称造成误解） | 无 `phases`、无 `v12MechanismTag`；常规重生冷却 `getEffectiveRespawnSec` = 300s |
| Boss（13 个） | **无死亡复活** | 12 个无 `phases`；3 个有 `phases`（天凤/安澜仙帝/祭道安澜），其中天凤 2 阶段“黑炎重生”是 35% 血量的二段形态（20% 护盾 + 攻速/攻击×1.2），不是击杀后复生；安澜两个 Boss 各 2 阶段（一阶段护盾/35% 减伤 + 50% 锁血；二阶段 15% 盾 + 55% 锁血） |
| 三通道守关 Boss 复苏先例 | 存在（仅三通道） | `v12_boss_tomb_coffin_emperor` 阶段 2：`hpThresholdPct=0.01` + `lockHpAtThreshold` + `onEnterHealRatio=0.35`，由 `applyDamageWithPhaseLocks` 实现“锁 1% → 回血至 36%”；复苏次数记录于 `channelTotals.revivals` |

### 5.2 引擎能力与缺口

- **可直接复用**：`bossPhaseEngine.ts` 的 `phases[]` 支持 `hpThresholdPct` 锁血、`shieldHpRatio`、`invulnerableSec`、`dmgReductionBonus`、`onEnterHealRatio`（≤0.35）、`periodicHeal`、`playerOutputDebuff`、`skills`、`onEnterNarrative`；`isMultiPhaseMonster` 对**任意**定义了 `phases` 的怪物生效，在线（`combatSystem`）与离线（`simulateOfflineMultiPhaseBossEncounter`）共用。**锁血阶段不触发击杀结算**（`combatSystem.ts:1654` 起仅在 HP 归零后结算掉落/记录/任务），因此复用不会提前发奖。
- **需要新能力（如 GPT 要求“真复生”）**：
  1. 独立“致死瞬间改为复生”语义（当前只能用 1% 锁血 + 阶段回血模拟，敌人从未真正到 0）；
  2. 独立 `reviveCount / maxRevive` 与“复生耗尽才掉落”门控；
  3. 跨战斗持久化复生次数（当前 `bossPhaseState` 每次开战由 `initBossPhaseRuntimeState` 重建）；
  4. `channelTotals` 仅在阶段含 `periodicHeal` 或 `playerOutputDebuff` 时初始化（`bossPhaseEngine.ts:63-66`），纯复生 Boss 不会得到 `revivals` 计数。
- **隔离性**：十祖复生账本（`v12.ancestorsTracker`、`v12AncestorVictoryEvents`、`revivalObservedCount`）仅由 `recordV12CombatVictory` 针对 `VOLUME12_ANCESTOR_BOSS_IDS` 与终局事件维护，与外围怪物/阶段运行时完全分离；外围 16 个怪物不包含任何始祖 ID。
- **结论**：外围三图的“复生”当前是**世界观文本**，不是可玩机制。若 CONTENT-03 需要落地，优先方案为：复用阶段引擎以“锁血 + `onEnterHealRatio`（单次）”实现；若要求“多次复生/死亡后再起”，须经 GPT 批准在公共引擎新增最小字段（不得污染十祖账本）。

---

## 6. 十凶及祭道·安澜机制实际状态（AUDIT-D）

数据：`ten-fiends-and-anlan-audit.json`、`monster-mechanism-inventory.json`

### 6.1 十凶逐项（`VOLUME12_TEN_FIEND_IDS`，10/10 齐全，序号与标题一致）

| # | 正式 ID | 名称 | 地图 | 等级 | HP | ATK | DEF | 攻速 | 阶段数 | 机制标签（`v12MechanismTag`） | 实际执行 | 掉落 | 任务引用 |
|---:|---|---|---|---:|---:|---:|---:|---:|---:|---|---|---|---|
| 01 | `v12_boss_fiend_nine_nether` | 诡异·九幽獓 | XII-14 | 335 | 3.0e26 | 6.2e24 | 3.5e24 | 1.32 | 0 | 杀戮叠层：每 8s 叠加血煞狂躁 | 仅文本 | 十凶残骨 4-6 | ch5_01 |
| 02 | `v12_boss_fiend_god_stone` | 诡异·打神石 | XII-14 | 336 | 3.3e26 | 6.5e24 | 4.1e24 | 1.15 | 0 | 陨石镇压：每 12s 不祥陨石压制攻速 | 仅文本 | 十凶残骨 4-7 | ch5_01 |
| 03 | `v12_boss_fiend_horned_ant` | 诡异·天角蚁 | XII-15 | 338 | 3.6e26 | 7.0e24 | 4.0e24 | 1.25 | 0 | 极力崩星：每第 4 击无视额外 15% 防御 | 仅文本 | 十凶残骨 5-8 | ch5_02 |
| 04 | `v12_boss_fiend_kunpeng` | 诡异·鲲鹏 | XII-15 | 339 | 4.2e26 | 8.0e24 | 4.6e24 | 1.38 | 0 | 阴阳暗暴：阴守/阳伐切换 | 仅文本 | 十凶残骨 5-8 | ch5_02 |
| 05 | `v12_boss_fiend_true_dragon` | 诡异·真龙 | XII-15 | 340 | 4.8e26 | 9.0e24 | 5.2e24 | 1.30 | 0 | 腐朽龙威：龙血侵蚀累加 | 仅文本 | 十凶残骨 6-9 | ch5_02 |
| 06 | `v12_boss_fiend_heavenly_phoenix` | 诡异·天凤 | XII-15 | 341 | 5.4e26 | 9.8e24 | 5.6e24 | 1.34 | **2** | 不祥涅槃：黑炎重生二段形态 | **可执行**（P2：35% 锁血、20% 护盾、ATK×1.2、攻速×1.2） | 十凶残骨 6-10；25% `eq_v12_t2_fiends_guard_cloak`×1 | ch5_02 |
| 07 | `v12_boss_fiend_qilin` | 诡异·麒麟 | XII-16 | 342 | 6.2e26 | 1.12e25 | 6.4e24 | 1.30 | 0 | 祥瑞反转：赐福转黑盾 | 仅文本 | 十凶残骨 7-10 | ch5_03 |
| 08 | `v12_boss_fiend_thunder_emperor` | 诡异·雷帝 | XII-16 | 343 | 6.8e26 | 1.22e25 | 6.9e24 | 1.40 | 0 | 寂灭黑雷：每 10s 三道黑雷麻痹 | 仅文本 | 十凶残骨 7-10 | ch5_03 |
| 09 | `v12_boss_fiend_gu` | 诡异·蛄 | XII-16 | 344 | 7.4e26 | 1.28e25 | 7.3e24 | 1.38 | 0 | 错乱光阴：周期倒流伤势 | 仅文本 | 十凶残骨 8-12 | ch5_03 |
| 10 | `v12_boss_fiend_nine_leaf_grass` | 诡异·九叶剑草 | XII-16 | 345 | 8.0e26 | 1.35e25 | 7.8e24 | 1.45 | 0 | 斩道邪剑：暴击削弱防御 | 仅文本 | 十凶残骨 8-12；30% `eq_v12_t2_ten_fiends_halberd`×1 | ch5_03 |

补充：十凶全部 `isV12PlateauEntity=true`，`bossCategory=xiandi`，`bossRealmLabel=仙帝巅峰 / 半步祭道`，`respawnSec=2400`（有效重生 3600s）。`VOLUME12_BOSS_MIN_AUTHORITY`：九幽獓/打神石/天角蚁/鲲鹏/真龙/天凤 = **P3**；麒麟/雷帝/蛄/九叶剑草 = **P4**。十凶击败后由 `recordV12CombatVictory` 写入 `v12.tenFiendsDefeated`，集齐 10 个授予 `flag_v12_ten_fiends_all_cleared`。十凶每位均为一次性权威道痕 +2（`dao_boss_fiend_01..10`，共 20 点）。

**身份设定**：十凶 = 被不祥原初物质侵染而堕化的太古凶灵（九幽獓、打神石、天角蚁、鲲鹏、真龙、天凤、麒麟、雷帝、蛄、九叶剑草）；数据中未出现玩家顶替、改写十凶本体/堕化投影身份的内容，数量完整无缺位，无自造替代对象。

### 6.2 祭道·安澜及再战关系

| 对象 | ID | 地图 / 权限 | 等级 / HP / ATK / DEF / 攻速 | 阶段（可执行） | 击败旗标 | 掉落 |
|---|---|---|---|---|---|---|
| 仙帝·安澜（一阶段） | `v12_boss_anlan_xiandi` | XII-16 / P3 | 346 / 9.5e26 / 1.45e25 / 8.2e24 / 1.38 | 2：P1 `dmgReductionBonus 0.35`；P2 50% 锁血、ATK×1.25，进入语“赤锋矛，不朽盾…” | `flag_v12_anlan_p1_defeated`、`flag_v12_anlan_entered_mist`（onDefeat + `recordV12CombatVictory`） | L2 ×1-2（100%） |
| 祭道·安澜（二阶段） | `v12_boss_anlan_jidao` | XII-16 / **P4**（`prereqBossId=anlan_xiandi`，`requiredPlotFlags=[flag_v12_anlan_p1_defeated]`） | 348 / 2.1e27 / 2.85e25 / 1.6e25 / 1.45 | 2：P1 15% 护盾；P2 55% 锁血、ATK×1.3，进入语“高原不灭，我便不灭” | `flag_v12_jidao_anlan_defeated`、`flag_v12_anlan_dark_mark`（onDefeat + 代码） | L2 ×2-4（100%）；权威道痕 `dao_boss_anlan_p2` +4；研究 `res_pri_anlan_jidao` 原初 +5% |
| 安澜（祭坛护法，XII-22） | `v12_boss_anlan_altar_protector` | XII-22 / P7 | 见生产注册（无 `phases`） | **0（无阶段）** | `flag_v12_altar_anlan_cleared`（代码） | L2 ×3-5（100%）；道痕 `dao_boss_anlan_altar` +6 |

- **两阶段实际切换**：安澜仙帝在 50% 进入“赤锋矛绝伐”；祭道安澜在进入时 15% 护盾、55% 进入“裂界矛/祭道之威”——均由通用多阶段引擎按 `hpThresholdPct` + `lockHpAtThreshold` 执行，未跳过阶段（P0 安全由引擎语义保证，本阶段未重新做专用战斗压测）。
- **研究/权限**：首破安澜仙帝/祭道安澜各提供权威道痕 4 点；祭道安澜提供原初研究 +5%；P4 需要“击退仙帝安澜”，P5 需要“祭道安澜已镇压 + 十凶 10/10 + 第五篇完成”。**没有额外“权限奖励”型道具**；P 级由 `evaluateV12AuthorityTierEvidence` 从旗标/击败记录/道痕/研究/印记动态推演，不由 Boss 直接发放。
- **L2 样本来源**：祭道安澜首杀/每次击杀均掉 2-4 L2（可重复），是 P9 之前的主要 L2 供给之一。
- **刷新/重复挑战**：`respawnSec=2400` → 有效重生 3600s（60 分钟）；每次击败均按 `drops` 掉落（无一次性标记），可重复刷取。
- **与 XII-22 护法的关系**：`v12_boss_anlan_altar_protector` 是独立注册条目（位于 XII-22 万祖祭坛外围，P7，无阶段），与 m16 安澜二阶段之间**仅有叙事/旗标联系**（m16 节点描述“转作祭坛护法”），代码中**没有**从 m16 到 m22 的运行时联动或复用关系。
- **核心入口关系**：XII-17 解锁要求 `flag_v12_ten_fiends_all_cleared` + `flag_v12_jidao_anlan_defeated` + `q_v12_ch5_03` 完成；`q_v12_ch5_04` 完成授予 `flag_v12_ch5_buffer_complete`。因此十凶 10/10 与安澜两阶段为**进入核心入口的强制主线前置**。

---

## 7. L2 原初样本完整供需账本（AUDIT-E）

数据：`l2-resource-supply-demand.csv`、`l2-resource-analysis-raw.json`；物品定义 `volume12WorldData.ts:1889`（`mat_v12_primordial_l2_sample`，“高浓度原初物质样本（L2）”，`stackable:true`，`sellPrice 9,000,000`）。

### 7.1 消耗（累计 199）

**（1）R29 内部突破（177）** — `VOLUME12_R29_STAGE_BREAKTHROUGH_REQS`

| 阶段 | 最低权限 | L2 消耗 | 其它并行条件 |
|---|---|---:|---|
| 半步祭道四重 `r29_half_jidao_4` | P4 | 2 | 道痕≥55、十凶≥6、已败安澜仙帝 |
| 半步祭道五重 `r29_half_jidao_5` | P4 | 4 | 道痕≥68、十凶≥8 |
| 半步祭道六重 `r29_half_jidao_6` | P5 | 6 | 道痕≥80、十凶10、已败祭道安澜、已解锁 m18 |
| 半步祭道七重 `r29_half_jidao_7` | P6 | 10 | 道痕≥92、印记≥2、已解锁 m20 |
| 半步祭道八重 `r29_half_jidao_8` | P7 | 15 | 道痕≥105、印记≥4、已解锁 m22 |
| 半步祭道九重 `r29_half_jidao_9` | P8 | 20 | 道痕≥120、护法已清、已解锁 m23 |
| 祭道初成 `r29_jidao_initial` | P9 | 30 | 道痕≥130、始祖≥1、三研究≥75% |
| 祭道稳固 `r29_jidao_steady` | P9 | 40 | 道痕≥140、始祖≥5、三研究≥85% |
| 祭道深耕 `r29_jidao_deep` | P10 | 50 | 道痕150、始祖10、印记6、三研究≥90% |
| **合计** | | **177** | |

（前置的 `xiandi_refined`/`xiandi_peak`/`half_jidao_1/2/3` 只消耗 L1 碎片共 36，不耗 L2。）

**（2）研究主动动作（22）** — `VOLUME12_RESEARCH_MATERIAL_ACTIONS`

| 动作 | 路线 | 单次 L2 | 次数 | 小计 | 权限 | 门槛 |
|---|---|---:|---:|---:|---|---|
| `act_res_pri_l2_analysis` 析解 L2 原初样本 | 原初 | 2 | 5 | 10 | P3 | 当前≥30% |
| `act_res_pri_l2_deep_synthesis` 终局前原初本质总成 | 原初 | 4 | 2 | 8 | P7 | 当前≥85% |
| `act_res_rev_final_cut` 推演终局断供斩链 | 复活 | 2 | 1 | 2 | P7 | 当前≥85% + 完成 m20 回路节点 |
| `act_res_con_final_synthesis` 推演意识阻断协议 | 意识 | 2 | 1 | 2 | P7 | 当前≥85% + 完成 m21 频谱节点 |
| **合计** | | | | **22** | | |

**总计需求：177 + 22 = 199 份 L2**。除上述外，`VOLUME12_RECIPES` 7 条配方均不消耗 L2（已逐条核验），无装备强化/其他系统消耗。

### 7.2 供给（当前生产注册的全部 L2 来源）

| 来源 | 类型 | 位置 / 权限 | 单次产出 | 概率 | 有效重生 | 备注 |
|---|---|---|---|---:|---:|---|
| 一次性节点 `node_v12_m14_isolation_sampling` | 探索/一次性 | XII-14 / P3 | **2** | 100% | — | 唯一非战斗一次性来源（`makeV12SurveyNode` opts `items`） |
| `v12_boss_anlan_xiandi` | Boss 击杀 | XII-16 / P3 | **1–2** | 100% | 3600s | `respawnSec 2400 ×1.5` |
| `v12_boss_anlan_jidao` | Boss 击杀 | XII-16 / P4 | **2–4** | 100% | 3600s | 需先败安澜仙帝；亦给道痕+4、研究+5% |
| `v12_boss_anlan_altar_protector` | Boss 击杀 | XII-22 / P7 | **3–5** | 100% | 3600s | 需 P7 前置（祭道初阶尚未开放） |
| `v12_boss_plateau_consciousness` | Boss 击杀 | XII-24 / P10 | **5–8** | 100% | 5400s | 在线专属终局 Boss；必须在祭坛终局战流程内 |
| `v12_mob_altar_zealot_emperor` | 普通怪掉落 | XII-22 / P7 | 1 | 40% | 普通刷新 | 期望 0.4/杀，低效补充 |

**核验结论**：
1. **无循环锁死**：史实“XII-22 之前供给不足”在配置口径下确实成立——P3～P8 阶段唯一稳定来源为安澜仙帝（1-2/60min）与祭道安澜（2-4/60min），一次性仅 2 份。但 P3→P4 的“半步四重”所需 2 份恰好由 m14 节点一次性满足；**P3～P8 的权限门槛均不要求额外 L2 消耗**（仅 P7 研究门槛原初 20% 可由 m05 5 + m14 10 + 祭道安澜 5 达成），所以不存在“必须刷 L2 才能进 P7/P8”的硬门。
2. **P9 起出现时间门槛**：P9 要求三研究 ≥75%（原初 75% 需 20 自然 + 30 L1 + 4 次 L2 解析 = 需 **8 L2**）且“祭道初成”额外需 **30 L2**；P10 及深耕累计需 199。按不刷新的首次掉落（2+1~2+2~4+3~5 ≈ 8~13 份）仅够 P9 研究门槛、远不够祭道初成 30 份，须反复击杀安澜/护法（每轮 60 分钟重生）或高原意识（90 分钟）。**属于可预期的重度重复刷取，不是硬性不可达**。
3. **P9 前供给不足以“顺利”突破**：若玩家不做 P7 的 m22 护法与重复击杀，仅靠首杀链（m14 2 + 安澜仙帝 1-2 + 祭道安澜 2-4 = 5-8 份）刚好够/不够 P9 的 8 份研究需求（最坏 5 份不足），这是**“XII-22 之前供给不足”在现配置下的真实体现**。建议 GPT 在 CONTENT-03 设计阶段决定是否增加新来源。
4. 其它材料：L1 碎片（研究 6×3=18 + 突破 36 + 复活/终局动作 20+ 等）来源为三通道/外围精英与探索、采集稀有掉落，未纳入本次全量供需；清源稳神丹（m12/m14 草药 + m01/m02 沉魂砂，P0 可炼 + m10 商店 5,000,000 铜钱）与净世莲心露（P2 配方草药×3 + L1×2 + 商店 800 灵石）供给自洽；抗蚀功法（`tech_immortal_sutra`/`tech_eternal_immortality`/`tech_tahua_free_method`）分别来自原有/ ch4_03 / ch4_04 正式主线，属于外围阶段可得，不构成循环。

---

## 8. 权限、境界、研究依赖（AUDIT-F）

数据：`progression-dependency-graph.json`、`l2-resource-supply-demand.csv`；源码：`evaluateV12AuthorityTierEvidence`（`volume12System.ts:1094` 起）、`VOLUME12_AUTHORITY_SPECS`（`volume12WorldData.ts:6035-6215`）。

### 8.1 权限阶段与门槛（P2 → P10）

| 权限 | 授予条件（生产判定） | 解锁内容 | 对 L2/道痕/研究要求 |
|---|---|---|---|
| P2 外围越界 | 三条主通道均验证（旗标+节点+Boss）+ 道痕≥15 | m10-m13 通行、半步一重 | 无 L2；道痕≥15（三通道 20 点自然满足） |
| P3 古史印证 | `flag_v12_ch4_periphery_complete`、m13 节点、`v12_boss_periphery_war_emperor` 击败、道痕≥40 | m14-m16 通行、半步二/三重、L2 解析动作 | 无 L2；第四篇道痕 23（20+23=43≥40） |
| P4 十凶试锋 | 十凶≥6、安澜仙帝击败、m14/m15 节点、道痕≥55 | 祭道安澜（P4 Boss）、十凶后四位、半步四/五重 | 无 L2；P4 时可得道痕 43（通道 20 + 第四篇 23）+ m14/15 节点 4 + 6 凶 12 + 2 任务 = **61 ≥ 55** |
| P5 轮回调查/核心准入 | 十凶10、祭道安澜、`flag_v12_ch5_buffer_complete`、m17 节点、道痕≥80 | m17（P4）、m18/m19 通行、半步六重、古地府 H04 | 无 L2；全部第五篇道痕 42（累计 85≥80） |
| P6 复活机制解析 | m18/19 四节点 + `v12_boss_core_palace_emperor` + 道痕≥90 | m20/m21 通行、半步七重 | 无 L2；核心前段道痕 12（85+12=97≥90） |
| P7 核心断脉/祭坛外围 | m20/m21 全节点 + 双极互证 + 第六篇通关 + 意识≥75/原初≥20/复活≥60 + 道痕≥103 + **m20 复活回路与 m21 频谱节点** | m22 通行、半步八重、研究终阶动作（L2 合成） | **原初 20 可由自然 20（m05 5+m14 10+祭道安澜 5）达成，无需 L2**；道痕 116≥103 |
| P8 六印会盟 | m22 节点、祭坛护法安澜击败、6 枚先贤印记、道痕≥120 | m23 十祖殿堂、半步九重 | 无 L2；六印均由三通道+外围主线获得（m02/m06/m09/m12×2/m13）；道痕 130≥120 |
| P9 祭道初阶准入 | 始祖≥1、三研究≥75%、道痕≥130 | m24 通行、祭道初成/稳固 | 原初 75 需 8 L2（见 §7）；道痕刚好 130 |
| P10 破源统御 | 始祖10、m23/m24 节点、三研究≥90%、道痕150 | 祭道深耕、终局祭坛破源查询 | 原初 90 需 10 L2（+深层总成再 8）；道痕正好 150 |

### 8.2 瓶颈与循环判定

- **无权限循环**：P2→P8 的证据链（地图→任务→Boss→旗标→道痕/印记）按拓扑序逐级可得；`evaluateV12AuthorityTierEvidence` 的检查项均能在下级权限内完成。
- **道痕账本闭合**：`VOLUME12_DAO_TRACE_REWARD_SOURCES` 72 条合计 **150**（脚本实测），不含历史古地府 7 条（10 点，仅用于旧档兼容）；P8 需 120（实得 130）、P9 需 130（实得 130，需全收核心/缓冲/外围主线的全部道痕源）、P10 需 150（实得 150）。**无任何一条要求古地府或可选内容**。
- **古地府非依赖**：复活研究自然源主线部分合计 80（P7 前 65 ≥ 60）；古地府 4 条研究源（共 30%）与 L1/L2 研究动作均非门槛必需。P5 只是"开放" H04 通行，不要求完成；`netherworldEvidenceFound` 的旧档迁移规则仅为旧档保底解释。
- **可选内容非依赖**：无任何 P 级要求支线/隐藏/收藏/重复探索/遗物；XII-17 只要求主线十凶与安澜。
- **潜在紧张点**：P9 道痕 130 恰好等于 P8 完成后的全收集值（必须拿齐 m10-m22 全部主线道痕源），P10 道痕 150 同样要求全部收齐（含 m23 m24 与 10 位始祖首压各 +1）。若有玩家借由跳过任何主线节点（例如未完成 m13 观测节点）将少 4 点导致卡在 P8/P9，因此这些节点虽标为“主线节点”却是门槛必做——建议 CONTENT-03 明确其为必收。
- **研究可达性**（不依赖 H）：意识自然源 m10 10 + m13 15 + m18 15 + m19 15 + m21 15 + q_ch6_04 15 + m24 10 = 95；原初自然 20 + L1 动作 30 + L2 动作 40 + 深析 10 = 100；复活自然（主线）80 + 祖灰解析 15 + 终局斩链 5 = 100。**三条均可达 100**，但原初 75/90 与复活 85/90 依赖 P7+ 动作与 L2/黑金/L1。

---

## 9. 侵蚀及净蚀系统（AUDIT-G）

数据：`corrosion-and-purification-audit.json`；源码：`volume12System.ts:154-156/6241-6483`。

### 9.1 现有侵蚀机制

| 项 | 实际实现 |
|---|---|
| 在线侵蚀 | `settleV12CorruptionExposure(state, elapsedSec, mapId, {isOffline:false, now})`：`delta = elapsedSec/60 × ratePerMin × (1 − resist) × envMult`，clamp 至 `[0,100]`；`nextVal ≥ 100` 且无 `shatter_origin` 时经 `commitV12OnlineCorruption100Lock` 触发全局只读坏结局（`corruption_ending`） |
| 离线侵蚀 | 同一函数 `isOffline:true`：硬封顶 `V12_CORRUPTION_OFFLINE_CAP = 60`，不可能离线触发坏结局；离线结算不自动服用净蚀丹 |
| 地图参数 | 七图 `v12CorruptionRatePerMin` = 2.2 / 2.5 / 2.9 / 3.2 / 3.6 / 4.0 / 4.5（m10→m16），`v12CorruptionEnvMult` 均为 1.0；m17 = 4.8 |
| 环境乘区 | `evaluateV12CorruptionEnvMultiplier`：L1 封网（m18/19 四节点）0.75；铭文 `insc_cor_amber_seal`（核心/祭坛/h04）0.82；腰带 `eq_v12_t2_samsara_purify_belt` 0.90；戒指 `eq_v12_t2_nether_account_ring`（H/m20/m21）0.92；**封底 0.55** |
| 抗蚀 | 被动（R29 规范阶段 `passiveCorruptionResist`）+ 主动（`tech_immortal_sutra`/`tech_v10_origin_stele_sutra` +0.25；`tech_eternal_immortality` 或 `flag_v12_sage_diguan_shihao_mark` +0.25；`tech_tahua_free_method` 或 `flag_v12_sage_huang_mark` +0.20；`plateauConsciousnessStudied` +0.05），**上限 0.85** |
| 净蚀丹药 | `useV12PurificationPill`：清源稳神丹 −40（配方 P0：草药×2+沉魂砂×2；商店 5,000,000 铜钱）、净世莲心露 −65（配方 P2：草药×3+L1×2；商店 800 灵石）；**必须先扣除背包物品**，离线结算中拒绝，尊重全局只读写门控；`insc_cor_elixir_echo` 铭文额外 −8 侵蚀 |
| 研究/侵蚀联动 | 仅以 `plateauConsciousnessStudied` 提供 0.05 抗蚀；侵蚀本身不写入研究进度 |
| 坏结局保护 | 在线 100 触发只读锁（`commitV12OnlineCorruption100Lock`）；`checkGlobalSaveWriteAccess` 在所有写路径（研究、净蚀、任务、探索、离线结算等）前置校验；旧档/负值/超界值由 `sanitizeV12CorruptionValue` 归一 |

### 9.2 “免费静心净蚀 (-40)”漏洞复核（仍存在）

| 项 | 结果 |
|---|---|
| 函数 | `purifyV12CorruptionSafely(state, amount = 40, now?)`（`volume12System.ts:6485-6514`） |
| 调用点 | `src/App.tsx:4482-4489` 的 `onPurifyCorruption` 直接调用 `purifyV12CorruptionSafely(d, 40)` |
| 界面 | `Volume12View.tsx:925-934` 按钮“免费静心净蚀 (-40)”，仅在终局只读时禁用 |
| 实质校验 | 只有全局写门控、Mod 启用、`amount` 合法数；**不扣物品、不设冷却、无权限/地图限制、无每日次数** |
| 最小复现（本次只读探针） | 初始 `v12Corruption=85`，连续三次调用 → `45 → 5 → 0`（`ok=true`），`inventoryUnchanged=true`；`v12` 中无任何冷却字段变化；同时尝试 `useV12PurificationPill` 无物品时正确拒绝（“背包中缺少【清源稳神丹】”） |
| 影响 | 在线侵蚀压力可被无限点击清零，使净蚀丹药/抗蚀功法/环境乘区的设计价值被绕过；**不涉及存档/权限/奖励安全**，不阻断主线 |
| 处置 | 按任务书仅记录、不修复；列入 P1 交由 GPT 决定是否收紧（如冷却/消耗/次数上限/移除按钮），并由后续授权批次实施 |

### 9.3 可复用探索能力在本范围的落地情况

| CONTENT-02 公共能力 | 在 XII-10~16 的实装情况 | CONTENT-03 复用条件 |
|---|---|---|
| 多阶段机关（`VOLUME12_PUZZLES`） | **0 个**（6 个既有机关均属三通道/古地府） | 数据驱动，新增 `puzzle` 即可（需配阶段、答案、错答反馈、阶段旗标） |
| 重复探索节点（`repeatable/cooldownSec`） | **0 个** | 同上；XII-10~16 的观测节点均为一次性 |
| 隐藏事件（`category:'hidden'`） | **0 个** | 复用 `npc_dialogue`/`encounterReplies`/`requiredFlags` |
| 任务追认（先探后接） | 引擎可用，但本范围全为主线直线任务 | 可直接复用；建议显式填写前置 |
| 唯一遗物 / 收藏成就 / 零属性纪念称号 | **外围 0 件**（9 件均在三通道） | 若新增需先由 GPT 决定是否扩展 `channelCollections` 或新分组 |
| Boss 阶段 / 周期机制 | 3 个 Boss 有 2 阶段（天凤、安澜仙帝、祭道安澜），无周期回血/输出压制 | 可直接在 `phases` 配置；通道衰减函数当前仅识别三守关 Boss |

---

## 10. 可复用公共引擎能力（判断与边界）

数据：`reusable-engine-capabilities.json`

| 能力 | 生产入口 / 文件 | CONTENT-03 复用判断 |
|---|---|---|
| 通用多阶段 Boss 引擎 | `bossPhaseEngine.ts`：`isMultiPhaseMonster`/`initBossPhaseRuntimeState`/`applyDamageWithPhaseLocks`/`advanceBossMechanics`/`tickBossPhaseTimers`/`simulateOfflineMultiPhaseBossEncounter`；由 `combatSystem.ts` 调度 | **可直接复用**（数据驱动）。仅识别 `phases[]`；`v12MechanismTag` 不参与运行。需要“十凶风格”的普攻叠层/周期麻痹/反伤/回血等，须写进 `phases` 或由 GPT 授权新增少量引擎字段 |
| 锁血 + 阶段回血（复苏） | `applyDamageWithPhaseLocks`（1% 锁血 + `onEnterHealRatio≤0.35`） | 可模拟“一次性复生”；**真正的“死亡后强制复活/多次复生”需新增字段**；不得改动十祖账本 |
| 周期回血 / 周期输出压制 | `advanceBossMechanics`（`periodicHeal`）、`applyDamageWithPhaseLocks`（`playerOutputDebuff`，支持 `activeWhileShieldOnly`/`startImmediately`） | 可直接复用；非通道 Boss 无衰减乘区（若有削弱需求需扩展 `evaluateV12ChannelBossAttenuation`） |
| Boss 重生冷却 | `combatSystem.getEffectiveRespawnSec`（elite raw0→300s；boss 2400→3600s；3600→5400s） | 可直接复用；外围 13 Boss 现全部 2400→3600s |
| 任务追认 / 探索 / 机关 / 隐藏事件 | `questSystem.ts` / `explorationSystem.ts` | 数据驱动复用；外围暂无这些内容，属设计补充 |
| 唯一遗物与收藏成就、零属性称号 | `volume12System.ts`：`xiiRelics`、`channelCollections`、`syncV12CollectionAchievements`、`syncV12CollectionTitle` | 若 CONTENT-03 设新收藏分组，需先由 GPT 设计与新 ID；不得改 9 件/4 成就/58 来源；零属性称号同前缀模式可复用 |
| 侵蚀/净蚀/离线结算 | `settleV12CorruptionExposure`、`useV12PurificationPill`、`purifyV12CorruptionSafely`、`offlineSystem` | 继续复用；**免费净蚀漏洞（P1-03）**需授权后决定处置 |
| 成长/道痕/研究权威账本 | `resolveVerifiedV12AuthorityEvidence`、`VOLUME12_R29_STAGE_BREAKTHROUGH_REQS`、`VOLUME12_DAO_TRACE_REWARD_SOURCES`(150)、`VOLUME12_RESEARCH_*` | 不得新增权威道痕/研究百分比/永久属性来源；若加 L2 来源须经 GPT 数值审批，否则触碰资源曲线 |

**复用边界**：本阶段不新修引擎；以上结论为静态源码审查。

---

## 11. 七图内容成熟度（AUDIT-H）

数据：`content-maturity-matrix.csv`

| 地图 | 成熟度 | 实际生产内容（摘要） | 可直接复用能力 | 需深化 / 缺失 | 工程依赖 / 潜在阻断 |
|---|---|---|---|---|---|
| XII-10 灰雾边境 | **C** | 1 主线节点、1 任务、1 普通怪、NPC（任务+商店）、伐木采集 | 探索/任务/商店/采集/侵蚀 | 无 Boss、无独特机制；复生仅文本 | 无硬阻断；需 GPT 设计节点扩容与复生玩法 |
| XII-11 万古祭战原 | **D** | 1 节点、1 任务、1 精英（无机制）、无可用采集 | 主线/普通战斗 | 过渡图；缺可用采集、缺 Boss/机制 | 地图声明采集动作指向 m10（P2-01） |
| XII-12 纪元轮回海 | **C** | 1 节点（两枚先贤印记）、1 任务（奖励 `tech_eternal_immortality`）、1 无阶段 Boss、采草 | 最强剧情节点（叶凡/狠人/石昊投影）；先贤印记来源 | Boss 无阶段/无机制；无支线/隐藏 | 无硬阻断；建议为祭战诡异仙帝设计机制 |
| XII-13 荒帝独战遗址 | **D** | 1 节点（荒帝印记 + 他化投影）、1 任务（`tech_tahua_free_method` + `flag_v12_ch4_periphery_complete`）；**0 怪物、0 采集** | 主线叙事与解锁门 | 战斗与探索玩法完全缺失 | 无硬阻断；但内容体量最小，需补战斗/采集/机关 |
| XII-14 不祥侵染原 | **B** | 1 节点（**L2×2** 一次性）、1 任务、1 普通怪、2 十凶 Boss（tag-only）、狩猎采集（道骨） | 唯一 L2 一次性来源、十凶入口、狩猎采集 | 十凶机制未实装；无支线/隐藏/重复 | L2 总量不足（P1-04）；十凶身份需保留 |
| XII-15 十凶堕化域 | **B** | 1 节点、1 任务、4 十凶 Boss（仅天凤 2 阶段）、无可用采集 | 天凤可执行引擎阶段；4 凶基础数值完整 | 3/4 凶 tag-only；无采集（声明指向 m14）；无支线/机关 | 同上 |
| XII-16 祭道断界山 | **B** | 1 节点、1 任务（ch5_03，reward 40M + 双旗标）、4 十凶（tag-only）、安澜仙帝（2 阶段）、祭道安澜（2 阶段，L2 2-4）、无采集 | 安澜两阶段可执行；L2 主要重复来源；P4→P5 关键门 | 四凶 tag-only；安澜机制文本未完全实现；无采集；无支线/隐藏 | 圣地消耗 L2 的重复刷取点 |

评级口径：A=剧情/探索/战斗/成长/奖励完整闭环；B=有完整主线与部分独占机制/独特产出但纵深不足；C=基础地图/任务/怪物/探索配置、缺独特玩法；D=主要过渡/解锁/占位。**分布：A=0、B=3、C=2、D=2。**

适合交由 GPT 继续设计的事项：复生语义与实现方式（引擎是否扩展）、十凶逐位机制、外围支线/隐藏/重复/机关配置规模、L2 新增来源、净蚀按钮处置、XII-13/11 内容补全、安澜“转作护法”是否机制化、剧情文本扩写（NPC 对话与任务简报）。

---

## 12. P0 / P1 / P2 问题清单

数据：`issue-register.json`。**P0 = 0**（无权限绕过、无奖励复制、无存档损坏风险、无坏结局只读失效、无主线不可推进）。

| ID | 级别 | 领域 | 摘要 | 证据 / 位置 | 是否阻断 |
|---|---|---|---|---|---|
| C3-AUDIT-P1-01 | P1 | AUDIT-C 复生 | 地图/节点文字称“诡异生灵倒下后可借灰雾重组复生”，但 m10~m16 无任何实际复生实现（仅描述；精英名“复生诡异仙王”无字段） | `volume12WorldData.ts:1142`；`v12_elite_reviving_xianwang.phases=undefined`；`revival-mechanism-audit.json` | 否 |
| C3-AUDIT-P1-02 | P1 | AUDIT-D 十凶 | 10 十凶仅天凤有 `phases`（2 阶段）；其余 9 位仅 `v12MechanismTag` 文本，生产代码无读取点 | `monster-mechanism-inventory.json` / `ten-fiends-and-anlan-audit.json`；`grep v12MechanismTag` 仅类型/数据/测试 | 否 |
| C3-AUDIT-P1-03 | P1 | AUDIT-G 净蚀 | “免费静心净蚀 (-40)”无消耗/无冷却/无权限，可无限清空侵蚀 | `volume12System.ts:6485`、`App.tsx:4482`、`Volume12View.tsx:925`；实测 85→45→5→0，背包不变 | 否 |
| C3-AUDIT-P1-04 | P1 | AUDIT-E L2 | L2 需求 199（突破 177 + 研究 22），一次性仅 2；P9（30 L2）起必须重复击杀（有效重生 60/90 分钟） | `l2-resource-supply-demand.csv`；`getEffectiveRespawnSec` | 否 |
| C3-AUDIT-P2-01 | P2 | AUDIT-A 采集 | m11/m14/m15 的 `gatheringIds` 声明动作的 `reqMapId` 指向别图，当前图不可用 | `volume12WorldData.ts` map defs vs `VOLUME12_GATHERING_ACTIONS` | 否 |
| C3-AUDIT-P2-02 | P2 | AUDIT-A 密度 | XII-13 无怪物；七图每图仅 1 节点；无支线/隐藏/机关/重复；成熟度 0A/3B/2C/2D | `map-content-inventory.json` | 否 |
| C3-AUDIT-P2-03 | P2 | AUDIT-A 采集 | m13/m16/m17 无采集点，m11/m15 声明不可用 | 同上 | 否 |
| C3-AUDIT-P2-04 | P2 | AUDIT-A 文案 | 主线任务无对话/无完成语；NPC 仅一句 greeting；剧本文本单薄 | `quest-and-story-inventory.json` | 否 |
| C3-AUDIT-P2-05 | P2 | AUDIT-A 注释 | 道痕表章节注释小计与逐条合计不一致（第四篇 22 vs 23 等），实际合计 150 正确 | `volume12WorldData.ts:5681+` | 否 |
| C3-AUDIT-P2-06 | P2 | AUDIT-D 安澜 | 安澜机制文本“不朽盾再生/裂界矛印记/不灭遗痕”未实现；m22 护法为独立 Boss（无阶段），无运行时联动 | `ten-fiends-and-anlan-audit.json` | 否 |
| C3-AUDIT-P2-07 | P2 | AUDIT-D 验证 | 天凤/安澜两阶段虽可由引擎执行，但 CONTENT-02 专项未覆盖其战斗行为 | 测试检索仅数据存在性断言 | 否 |
| C3-AUDIT-P2-08 | P2 | AUDIT-A 说明性资源 | 地图 `specialResources` 中多数名称（灰雾凝晶、万古战骨金、大祭纪年残碑、涅槃清灰露、断界寂雷晶、安澜黑暗印记等）未在 `ITEMS` 注册，仅为说明性文本 | `VOLUME12_MAPS.*.specialResources` vs 19 项 `VOLUME12_ITEMS` | 否 |
| C3-AUDIT-INFO-01 | INFO | AUDIT-A | 外围无既有支线/机关/隐藏/重复（设计空白） | 同上 | 否 |
| C3-AUDIT-INFO-02 | INFO | AUDIT-D | 十凶 10/10 完整、序号 #01~#10 一致，无缺位/自造替代 | `ten-fiends-and-anlan-audit.json` | 否 |

---

## 13. 需要 GPT 制定的设计决策（面向 CONTENT-03）

1. **外围复生语义**：是采用“一次性锁血+阶段回血”（可立即复用引擎，零改码），还是要求“死亡触发复生/多次复生/复生耗尽才掉落”（需小幅扩展 `bossPhaseEngine`，需批准）；同时冻结复生次数、复生血量比例、期间掉落门控与离线行为。
2. **十凶逐位机制**：9 位仅文本的十凶是否需要全部实现（建议以 `phases` 数据配置为主，个别引入新字段：受击计数/周期麻痹/回血/倒流/破甲），并确认不改变已注册的基础属性与身份设定。
3. **免费净蚀按钮**：是否加冷却/消耗/次数上限/权限门槛，或改成仅消耗丹药/材料；需给出数值口径（不改动现有 40/65 丹药与 2.2–4.8 侵蚀速率，除非明确批准）。
4. **L2 供给**：是否为 XII-13/14/15/16 增设一次性或稳定 L2 来源 / 缩短 60 分钟重生 / 降低后期 L2 消耗；需数值审批并同步冻结文档。
5. **内容深度规模**：七图是否补支线、隐藏事件、重复节点、机关、区域收藏/遗物；数量与奖励需按 CONTENT-03 冻结配置另行制定（不得触碰 58 项奖励）。
6. **XII-11 / XII-13 内容补全**：XII-13 无怪物无采集、XII-11 仅 1 无机制精英；需要补的战斗/采集/玩法设计。
7. **安澜再战关系**：XII-16 祭道安澜与 XII-22 护法安澜是否设计为同一实体的再战（含护法化形态机制），还是保持两独立 Boss 并给出叙事衔接。
8. **采集声明一致性**：修正 m11/m15/m14 的 `gatheringIds` 还是改成动作级展示。
9. **物品/文本映射**：`specialResources` 中未注册的名称（灰雾凝晶、万古战骨金、涅槃清灰露等）是否物化为新道具或从文本中移除。
10. **剧情与对话扩写**：NPC 对话、主线简报、任务完成语、地图剧情段落的扩写与历史关系明确（不改变已注册旗标与流程）。
11. **XII-17 是否深化**：当前仅 1 节点 + 1 任务 + 锁定 core，是否作为 CONTENT-03 的独立玩法/机关节点。
12. **机制末日与权限预算**：P9/P10 对道痕 130/150 恰好等于全收集要求，是否通过合理增源或维持全收集必达的设计立场；以及是否需保持“无新增权威道痕”的冻结红线（当前 150 已满）。

---

## 14. 业务源码零改动证明

- `git status --short`（提交前）：仅新增 `tools/audit-xii-cont-03.mjs` 与 `docs/reports/Stage-XII-CONTENT-03-AUDIT-01-data/`。
- `git diff --stat b935934..HEAD -- src package.json package-lock.json`：**为空**（无业务源码/配置/测试/锁文件变更）。
- 未修改 `docs/reports` 下任何历史报告与旧数据（父提交内已有文件零差异）。
- 未运行会覆盖历史 CSV 的测试（`npm test`、`verify-*` 等均未执行）；本次仅执行只读提取脚本与一次只读内存探针（`purifyV12CorruptionSafely` 复现，未落盘存档）。
- 所有机器可读结果均由 `tools/audit-xii-cont-03.mjs` 从生产注册表 `volume12WorldData.ts`、`combatSystem.ts` 等只读导入生成。

---

## 15. Git 交付及停机确认

| 项目 | 值 |
|---|---|
| 分支 | `audit/xii-content-03-audit-01` |
| 固定父提交 | `b9359344324360bea2540999bd36997567984f71` |
| 固定父 Tree | `c658ffa8e54e89b87525c3bc07c4139f607f3e67` |
| 审计资产提交（内容） | 见本分支提交链（`tools/audit-xii-cont-03.mjs` + `Stage-XII-CONTENT-03-AUDIT-01-data/` 12 份文件 + 本报告） |
| 最终 HEAD / Tree | 提交后由 `git rev-parse HEAD HEAD^{tree}` 回填（发布于交付回执） |
| 提交链 | `b935934` → `c3-audit-01`（审计脚本与数据）→ `docs`（本报告） |
| main 状态 | 实施前后均为 `c795116671eca35e4986c8c38813f89dac7d8079`（未改动） |
| 远端分支与 Compare | `https://github.com/deppinthesky128/wdcs-guaji/tree/audit/xii-content-03-audit-01` / `…/compare/b9359344…audit/xii-content-03-audit-01` |
| 工作区 | 干净（提交后 `git status --short` 为空） |

**停机确认**：未修改 main、未创建 PR、未强制推送、未重写历史、未启动 DESIGN-01、未修改任何业务源码、未新增/删除测试、未启动 CONTENT-03。审计到此停止，等待 GPT 依据本报告制定 CONTENT-03 完整世界观与玩法设计。

---

### 附：机器可读结果（`docs/reports/Stage-XII-CONTENT-03-AUDIT-01-data/`）

- `map-content-inventory.json`
- `quest-and-story-inventory.json`
- `monster-mechanism-inventory.json`
- `revival-mechanism-audit.json`
- `ten-fiends-and-anlan-audit.json`
- `l2-resource-supply-demand.csv`（另附中间明细 `l2-resource-analysis-raw.json`）
- `progression-dependency-graph.json`
- `corrosion-and-purification-audit.json`
- `content-maturity-matrix.csv`
- `reusable-engine-capabilities.json`
- `issue-register.json`
