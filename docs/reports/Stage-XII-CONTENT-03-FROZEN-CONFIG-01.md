# Stage XII-CONTENT-03-FROZEN-CONFIG-01｜正式内容配置与生产基线对齐

- 项目：《武道长生录》
- 执行 Agent：WorkBuddy DeepSeek-V4-Flash
- 总策划及最终裁决：GPT
- 阶段性质：正式配置冻结（配置设计资产交付，**不修改业务源码/生产配置/测试/存档结构/历史报告**）
- 基线：生产 `test/xii-content-02-final-fix-01@b9359344324360bea2540999bd36997567984f71`；审查 `audit/xii-content-03-audit-01@8ba2c920cc084e92c19363409cf8cef6a9b349e5`；目标分支 `test/xii-content-03-frozen-config-01`

---

## 1. 结论与交付摘要

**配置冻结完成（PASS，自检 21/21 通过）。** 以审计基线 `8ba2c92` 建立独立分支，按 GPT DESIGN-01/02/03 与最新 FROZEN-CONFIG 裁决（GPT 裁决优先于 Gemini 候选）生成 17 类机器可读正式配置 + 1 份自检报告：

| 项目 | 结果 |
|---|---|
| 探索节点 | **90** = 原有 7 + 新增 83（主线 34 / 支线 26 / 隐藏 16 / 重复 14）；每图 11/13/14/14/12/13/13 |
| 主线深化 | 7 条原任务保留（ID/原目标/原奖励/奖励功法不变），按 DESIGN-03 在主目标后追加新探索/击杀/机关目标 |
| 独立支线 | **14** 条，每条 1 件唯一遗物（14 件全部归属 14 支线） |
| 多阶段机关 | **9 座 / 32 阶段**，逐阶段含题干、4 选项、正确答案、证据来源、错答提示、成功反馈、阶段旗标 |
| 隐藏事件 | **16** 项（历史见证 6 / 先贤遗痕 4 / 原初物质秘闻 3 / 战斗机制秘闻 3），确定性发现、无随机门槛 |
| 重复探索 | **14** 节点（时间/冷却/首次奖励/重复奖励/独立冷却），其中 3 处为持续 L2 来源 |
| 外围有限复生 | 5 类对象冻结参数（含 0.4/0.5/1.5/2.0s 重凝、25/40/45/35/30% 回生、R0–R4 准备度）；公共引擎最小扩展范围明确 |
| 十凶机制 | 10/10 逐位独立机制冻结表 + 候选配置 + 待 GPT 冻结字段（仅天凤沿用现有2阶段并新增涅槃恢复） |
| 安澜双战 | 安澜仙帝 / 祭道·安澜保留生产对象、阈值、属性、3600s 刷新；祭道安澜新增再生盾 8%HP/8s/最多2次、裂界矛+6%×5层 |
| L2 经济 | 总需求 **199** 不变；一次性 **16 份**（原有 2 + 新增 14，XII-14/15/16 = 6/4/6）；持续 3 节点理论 16.36 / 18.95 / 20.57 份/小时 |
| 净蚀 | 【静心调息】-15 / 600s 冷却（替换原免费无限 -40）；保留清源稳神丹 -40、净世莲心露 -65、抗蚀上限 0.85 |
| 奖励预算 | 新增一次性铜钱 **236,000,000**，逐来源账本 108 行（101 行计入新预算 + 7 行旧节点原奖励保留）；分桶 146,000,000 / 18,000,000 / 42,000,000 / 30,000,000 全部守恒 |
| 收藏与称号 | 14 件唯一遗物、3 项收藏成就（8M/10M/12M）、2 个零属性纪念称号（万古见证者、断界问道者），含 TITLE_CATALOG/unlockedTitles/旧档补发/六槽位规划 |
| 新增权威成长 | 权威道痕 **0**（保持 72条/150点）、研究百分比 **0%**、永久属性 **0**；CONTENT-02 58 项奖励零改动 |
| 依赖图 | 203 节点 / 520 硬依赖边 / 36 可选准备削弱边；**0 环**；零支线主线路线、零古地府路线、旧档不重锁、坏结局只读、XII-17 真实入口链均通过自检 |
| 仍需 GPT 裁决 | 13 组字段（触发时机/倍率/计数/准备效果/新怪正式 ID/候选材料分配等，均有具体候选值，不阻塞交付） |

**未启动 IMPL-0**。停止于配置交付节点。

---

## 2. 输入材料与裁决优先级

完整读取并交叉核对：

1. **GPT DESIGN-01**：世界观（第四篇万古祭劫 / 第五篇堕道断界）、7图定位、90节点规模、2+4+4十凶分布、14遗物+2称号两套收藏、复生/净蚀/L2方向。
2. **GPT DESIGN-02**：初始复生/十凶/安澜/净蚀/L2机制初案与公共引擎扩展方向。
3. **GPT DESIGN-03**：90节点表、14支线+14遗物、9机关32阶段（含每题正确顺序）、16隐藏四分类、14重复配置（时长/冷却）、剧情原创文本、进化路线与经济边界。
4. **Gemini BALANCE-01 交付包**（`stage-xii-content-03-balance-01-package.zip`，11 文件 = 报告 + 7 CSV + 3 JSON）：合法成长 G0–G5 理论面板、复生/十凶/安澜模型、L2 供需、净蚀矩阵、探索预算、候选机制配置、依赖图、问题登记。**仅作参考**，其与 GPT 裁决冲突处全部按 GPT 裁决覆盖（见 reconciliation §conflictResolutions，例如九幽獓采用 3%×10 层、打神石保留防御镇封、真龙不采用侵蚀、天凤恢复涅槃恢复、麒麟保留回血、九叶九重剑意、14 遗物全归 14 支线）。
5. **GPT FROZEN-CONFIG 全文**（复生正式参数、十凶首版机制与准备、安澜冻结、L2 16 份与小时产量、236M 铜钱分桶、静心调息 -15/600s 等）。
6. **CONTENT-02-FINAL-FIX-01 合法成长证据**：`corrected-growth-route.json` / `corrected-growth-provenance.json` / `corrected-g2-30seeds-summary.json`。G0 严格区分四极 Boss 前 P1 与领奖后 P2。
7. **生产注册表**：`src/game/data/volume12WorldData.ts`（地图、节点、任务、怪物、物品、配方、采集、权限/界内阈值）、`combatSystem.ts`（有效刷新时间）。

> 材料完整性：**无缺失**。三份设计稿与 GPT 裁决全文位于附件会话 `规划第十二卷世界观 (15) (1).md`，Gemini 包已解包核对 11 个文件。

---

## 3. CFG-A｜生产注册对齐（`production-id-reconciliation.json`）

### 3.1 7 地图 / 7 旧节点 / 7 主线任务（全部保留）

| 地图 | 代码 | 最低权限 | 旧节点（保留原 ID 与奖励） | 主线任务（保留原奖励） |
|---|---|---:|---|---|
| `xii_m10_grey_fog_border` | XII-10 | P2 | `node_v12_m10_grey_fog_observation`（1.5M + `flag_v12_m10_fog_observed` + 0.01 随机属性%） | `q_v12_ch4_01_grey_fog`（9M + `eq_v12_t1_grey_mist_armor`） |
| `xii_m11_eternal_sacrifice_war_plain` | XII-11 | P2 | `node_v12_m11_sacrifice_cycle_audit`（1.5M + `flag_v12_m11_cycle_verified`） | `q_v12_ch4_02_war_plain`（10M + 驱雾灵木×4） |
| `xii_m12_era_samsara_sea` | XII-12 | P2 | `node_v12_m12_yefan_henren_and_diguan`（1.5M + 叶凡·狠人/帝关石昊两印 + `flag_v12_m12_projection_viewed`） | `q_v12_ch4_03_samsara_sea`（12M + `tech_eternal_immortality` + 净世莲心露×1） |
| `xii_m13_huang_solitary_battle_ruins` | XII-13 | P2 | `node_v12_m13_huang_solitary_projection`（1.5M + `flag_v12_sage_huang_mark` + `flag_v12_m13_huang_viewed`） | `q_v12_ch4_04_huang_projection`（15M + `tech_tahua_free_method` + `flag_v12_ch4_periphery_complete`） |
| `xii_m14_ominous_infection_plain` | XII-14 | P3 | 原有 `node_v12_m14_isolation_sampling`（1.5M + **L2×2** + `flag_v12_m14_l2_sampled`） | `q_v12_ch5_01_infection_plain`（18M + 十凶残骨×5） |
| `xii_m15_ten_fiends_corruption_domain` | XII-15 | P3 | 原有 `node_v12_m15_fiend_dao_analysis`（1.5M + `flag_v12_m15_fiends_analyzed`） | `q_v12_ch5_02_ten_fiends_domain`（25M + `eq_v12_t2_fiends_guard_cloak`） |
| `xii_m16_jidao_severed_mountain` | XII-16 | P3 | 原有 `node_v12_m16_anlan_mist_record`（1.5M + `flag_v12_m16_anlan_archived`） | `q_v12_ch5_03_anlan_severed_mt`（40M + `flag_v12_ten_fiends_all_cleared` + `flag_v12_ch5_anlan_done`） |

- 旧节点原奖励合计铜钱 10,500,000（不计入 236M 新预算）；全部旧节点配置逐字段与生产比对通过（`checks.legacyNodesPreserved`）。
- 原 7 主线任务的原目标、原奖励、原依赖均保留（原目标 22 个 + 追加目标 29 个，不删除不改索引）。

### 3.2 现有怪物 / 十凶 / 安澜 / 阶段阈值

- **16 个现有怪物**（2 普通、1 精英、13 Boss）逐项登记于 reconciliation（ID、名称、地图、等级、HP/ATK/DEF/攻速/无视防御/暴击减伤、respawnSec、有效刷新、掉落、机制标签、是否十凶、权限）。
- **十凶 10/10**：`v12_boss_fiend_nine_nether`（九幽獓, m14）、`v12_boss_fiend_god_stone`（打神石, m14）、`v12_boss_fiend_horned_ant`（天角蚁, m15）、`v12_boss_fiend_kunpeng`（鲲鹏, m15）、`v12_boss_fiend_true_dragon`（真龙, m15）、`v12_boss_fiend_heavenly_phoenix`（天凤, m15）、`v12_boss_fiend_qilin`（麒麟, m16）、`v12_boss_fiend_thunder_emperor`（雷帝, m16）、`v12_boss_fiend_gu`（蛄, m16）、`v12_boss_fiend_nine_leaf_grass`（九叶剑草, m16）。分布 **2+4+4**。Boss 最低权限：前三组 6 位 P3（m14/m15 地图权限 P3），后四位 P4（m16 地图 P3，但 Boss 级别需 P4）。
- **安澜两个真实注册 ID**：`v12_boss_anlan_xiandi`（P3，P1 `dmgReductionBonus 0.35`；P2 `hpThresholdPct 0.5` + lock + `atkMult 1.25`）；`v12_boss_anlan_jidao`（P4，`prereqBossId=anlan_xiandi`，`requiredPlotFlags=[flag_v12_anlan_p1_defeated]`；P1 `shieldHpRatio 0.15`；P2 `hpThresholdPct 0.55` + lock + `atkMult 1.3`）。均 `respawnSec=2400 → 有效刷新 3600s`，掉落 L2 1-2 / 2-4；`v12_boss_anlan_altar_protector`（XII-22/P7）保持独立不动。
- **天凤生产阶段**：P1 黑羽焚宙（阈值 1）；P2 不祥涅槃·黑炎重生（阈值 0.35、锁血、盾 0.20、atkMult 1.2、攻速 ×1.2）。本阶段只在其上追加“一次 20% 最大HP 涅槃恢复”，**不覆盖原阶段**。
- **P2–P5 权限依赖**（`evaluateV12AuthorityTierEvidence`）：P2 = 三通道完整贯通 + 道痕≥15；P3 = `flag_v12_ch4_periphery_complete` + m13 节点 + 战帝击败 + 道痕≥40；P4 = 十凶≥6 + 仙帝安澜击败 + m14/m15 旧节点 + 道痕≥55；P5 = 十凶 10/10 + 祭道安澜击败 + `flag_v12_ch5_buffer_complete` + 原 `node_v12_m17_unseal_core_gate`（生产ID）+ 道痕≥80。配置化后的 90 节点与主线追加目标均不改变这些证据条件。
- **采集声明不一致**（仍记录为 P2）：m11 声明 `gather_v12_grey_fog_wood`（`reqMapId=m10`）、m14 声明 `gather_v12_spirit_herb`（`reqMapId=m12`）、m15 声明 `gather_v12_demon_core_hunt`（`reqMapId=m14`）；本配置不将其作为奖励来源，仅保留节点说明性描述。
- **注册物品/配方**：19 件 `VOLUME12_ITEMS`、7 条 `VOLUME12_RECIPES`（全部逐条核验，**无 L2 消耗**）；新增奖励仅使用已有注册物品 + 14 件新遗物 ID。

### 3.3 合法成长样本口径

| 样本 | 面板 ATK / DEF / MaxHP | 状态 | 分类 |
|---|---|---|---|
| **G0** | 6.5165e23 / 7.4232e23 / 9.6575e24 | **进入四极守关 Boss 前：P1**（ch1/ch2 claimed、ch3 `active [1,0,1]`、Boss 未败、m10 未解锁、currentMap=m09）→ **击败领奖后：P2**（三通道旗标/三 Boss 旗标齐、m10 解锁且真实进入 m10；遗物 0、支线 0、古地府 0） | **生产实测快照**（CONTENT-02-FINAL-FIX-01，单种子 20261214） |
| G1 | 1.6090e24 / 3.5682e24 / 4.0368e25 | P2，半步祭道一重 | **理论成长参考**（Gemini Python 模型，非本仓库生产实测） |
| G2 | 2.7582e24 / 6.1167e24 / 6.9202e25 | P3，半步二重 | 理论参考 |
| G3 | 8.6763e24 / 4.5535e25 / 4.7080e26 | P3，半步三重 | 理论参考 |
| G4 | 2.4257e25 / 5.3502e25 / 5.4927e26 | P3，半步三重极限 | 理论参考 |
| G5 | 7.2830e25 / 1.6064e26 / 1.6492e27 | P4，半步五重 | 理论参考 |

> G1–G5 明确标注为**理论成长参考**，不得在生产实测或 IMPL 验收中宣称 30/30 生产通关。G0 的 P1/P2 分界已写入 `production-id-reconciliation.json.legalGrowthSamples.G0.states`。

---

## 4. CFG-B｜90 节点完整配置（`map-node-manifest.json`）

| 地图 | 总数 | 主线 | 支线 | 隐藏 | 重复 | 旧节点 |
|---|---:|---:|---:|---:|---:|---:|
| XII-10 灰雾边境 | 11 | 4 | 3 | 2 | 2 | 1 |
| XII-11 万古祭战原 | 13 | 5 | 4 | 2 | 2 | 1 |
| XII-12 纪元轮回海 | 14 | 5 | 4 | 3 | 2 | 1 |
| XII-13 荒帝独战遗址 | 14 | 6 | 4 | 3 | 1 | 1 |
| XII-14 不祥侵染原 | 12 | 4 | 3 | 2 | 3 | 1 |
| XII-15 十凶堕化域 | 13 | 5 | 4 | 2 | 2 | 1 |
| XII-16 祭道断界山 | 13 | 5 | 4 | 2 | 2 | 1 |
| **合计** | **90** | **34** | **26** | **16** | **14** | **7** |

每节点均含：唯一 `nodeId`、显示名（旧节点保留原显示名 + `designName`）、`mapId`、类型、前置条件（`requiredMapId`/`minAuthority`/`requiredNodes`/`requiredFlags`）、探索秒数、首次奖励、重复奖励与冷却、关联任务、关联机关、剧情文本、`mechanismPrep` 准备旗标、旧节点兼容策略。

- **命名与映射**：新增 83 个节点使用 `node_v12_m{10..16}_{语义词}` 唯一 ID（无与生产/三通道碰撞）。7 旧节点按设计顺序自然落位：10-01 灰雾渡界台←旧观察节点、11-01 万古祭战碑林←旧周期考证、12-02 帝关旧影←旧叶凡/帝关节点、13-01 独战断界碑←旧荒帝投影、14-02 原初污染源←旧隔离采样、15-01 十凶堕化门庭←旧道坛解析、16-01 断界山门←旧安澜档案。
- **时长**：旧节点 2s 不变；新主线 3s（关键剧情/机关节点 4s：10-04、11-04、12-04、13-05、13-06、16-03、16-05）、支线 4s、隐藏 3s；重复节点严格按 DESIGN-03（20/25/25/30/30/35/40/40/30/35/45/40/50/45s，冷却 90/120/120/150/150/180/180/180/120/150/240/180/300/240s）。时长属 B 级首版参数（`pending-gpt-decisions` C03-PEND-01）。
- **旧档兼容**：旧节点保留 ID/原奖励/原旗标/已完成状态；新节点无旧档状态；主线新增目标不回滚已领奖；支线通过生产追认逻辑识别已完成节点。

---

## 5. CFG-C｜任务、机关及隐藏/支线/重复配置

### 5.1 7 条深化主线（`main-quest-config.json`）

| 主线任务 ID | 原目标数 | 追加目标（全部追加在原目标之后） |
|---|---:|---|
| `q_v12_ch4_01_grey_fog` | 2 | 10-02 无名巡守遗营、10-03 灰雾重生地、10-04 断源观测碑（P01） |
| `q_v12_ch4_02_war_plain` | 2 | 11-02 残破文明遗城、11-03 断裂祭祀古阵、11-04 大祭纪年碑（P02）、11-05 不灭尸骸战场 |
| `q_v12_ch4_03_samsara_sea` | 2 | 12-01 纪元轮回渡口、12-03 天帝残响、12-04 纪元重构古阵（P03）、12-05 万古祭战帝影 |
| `q_v12_ch4_04_huang_projection` | 1 | 13-02 万古剑痕、13-03 始祖残力侵染区、13-04 他化道影台、13-05 断源推演古阵（P04）、13-06 荒帝遗音 + 击杀 `v12_boss_ancestor_remnant_shadow`（始祖残力道影候选名） |
| `q_v12_ch5_01_infection_plain` | 3 | 14-01 不祥侵染边界、14-03 九幽杀域、14-04 万法镇封台 + 机关 P05（`puzzle` 目标类型，生产已支持） |
| `q_v12_ch5_02_ten_fiends_domain` | 5 | 15-02 极力崩星道坛、15-03 阴阳轮转道坛、15-04 腐朽龙威道坛、15-05 黑炎涅槃道坛 |
| `q_v12_ch5_03_anlan_severed_mt` | 7 | 16-02 逆瑞寂雷双坛、16-03 光阴斩道双坛（P08）、16-04 赤锋不朽战台、16-05 祭道断界之巅（P09） |

- 原奖励全部保留、无新增主线任务奖励（预算中主线奖励不变）；追加目标仅探索/击杀/机关，不要求任何支线/隐藏/重复/收藏/古地府。
- 章节标题（原创/候选，见 PEND-12）：灰雾之下 / 万古皆祭 / 纪元轮回 / 荒帝断源 / 原初隔离 / 十凶堕化 / 祭道断界。

### 5.2 14 条独立支线（`side-quest-config.json`）与 14 件遗物

| 支线 | 地图 | 名称 | 节点 | 唯一遗物（ID/名称） |
|---|---|---|---|---|
| S01 `q_v12_side_m10_unreturned_warden` | XII-10 | 未归的巡守者 | 10-05,10-06 | `relic_xii_c03_01_nameless_warden_token` / 无名巡守令 |
| S02 `q_v12_side_m10_fog_obsession` | XII-10 | 灰雾中的旧日执念 | 10-07 | `relic_xii_c03_02_fog_memory_crystal` / 灰雾残忆晶 |
| S03 `q_v12_side_m11_forgotten_civilization` | XII-11 | 被遗忘的文明 | 11-06,11-07 | `relic_xii_c03_03_eternal_civ_scroll` / 万古文明残卷 |
| S04 `q_v12_side_m11_last_banner` | XII-11 | 最后一面战旗 | 11-08,11-09 | `relic_xii_c03_04_undying_war_banner` / 不灭祭战旗 |
| S05 `q_v12_side_m12_samsara_traveler` | XII-12 | 轮回海中的旅人 | 12-06,12-07 | `relic_xii_c03_05_epoch_boat_shard` / 纪元古舟残片 |
| S06 `q_v12_side_m12_undying_epoch_lamp` | XII-12 | 不曾熄灭的纪元 | 12-08,12-09 | `relic_xii_c03_06_eternal_lantern_wick` / 万古长明灯芯 |
| S07 `q_v12_side_m13_eternal_sole_walker` | XII-13 | 独战万古 | 13-07,13-08 | `relic_xii_c03_07_huang_battle_mark_rubbing` / 荒帝战痕拓印 |
| S08 `q_v12_side_m13_unfinished_origin_way` | XII-13 | 未完成的断源之路 | 13-09,13-10 | `relic_xii_c03_08_origin_sever_deduction_scroll` / 断源推演残卷 |
| S09 `q_v12_side_m14_purifier_last_wish` | XII-14 | 净蚀者的遗愿 | 14-05,14-06 | `relic_xii_c03_09_clear_origin_jade` / 清源古玉 |
| S10 `q_v12_side_m14_primordial_mystery` | XII-14 | 原初物质之谜 | 14-07 | `relic_xii_c03_10_sealed_primordial_crystal` / 封存原初晶核 |
| S11 `q_v12_side_m15_extreme_yin_yang` | XII-15 | 极力与阴阳 | 15-06,15-07 | `relic_xii_c03_11_extreme_dual_dao_seal` / 极境双道印 |
| S12 `q_v12_side_m15_dragon_phoenix_secret` | XII-15 | 龙凤不灭之秘 | 15-08,15-09 | `relic_xii_c03_12_dragon_phoenix_nirvana_mark` / 龙凤涅槃残纹 |
| S13 `q_v12_side_m16_time_silence` | XII-16 | 光阴与寂灭 | 16-07,16-08 | `relic_xii_c03_13_eternal_time_engraving` / 万古光阴刻印 |
| S14 `q_v12_side_m16_jidao_severing_proof` | XII-16 | 祭道断界之证 | 16-06,16-09 | `relic_xii_c03_14_undying_severing_stele` / 不朽断界残碑 |

每支线均含 `acceptConditions`（地图开放 + 最低权限 + 地图解锁旗标；不依赖其他支线）、`objectives`（探索节点）、`completionConditions`、`claimConditions`（完成/未领奖/未拥有遗物）、`legacyRecognition`（先探后接自动追认、已领不重复、遗物只发一次）、奖励（铜钱 3,000,000 + 遗物 + L1×2或3 + 净蚀丹药×1）。支线不强依赖彼此或古地府，不阻塞主线。

### 5.3 9 座多阶段机关（32 阶段，`puzzle-question-bank.json`）

| 机关 | ID | 地图 | 阶段 | 宿主节点/结算 | 核心推演顺序 |
|---|---|---:|---:|---|---|
| P01 | `puz_v12_m10_fog_reflow_observation` | XII-10 | 3 | 10-04 断源观测碑 / 合并单次结算 | 肉身崩解→灰雾回流→道则重凝 |
| P02 | `puz_v12_m11_great_sacrifice_chronicle` | XII-11 | 4 | 11-04 大祭纪年碑 / 合并 | 文明繁盛→黑暗降临→万灵凋零→本源归流 |
| P03 | `puz_v12_m12_epoch_reconstruction_array` | XII-12 | 4 | 12-04 纪元重构古阵 / 合并 | 获取残响→确认历史→拼接因果→恢复记录 |
| P04 | `puz_v12_m13_origin_sever_deduction_array` | XII-13 | 4 | 13-05 断源推演古阵 / 合并 | 击溃肉身→压制大道→阻断回流→理解断源 |
| P05 | `puz_v12_m14_primordial_isolation_array` | XII-14 | 3 | 旧节点 14-02 前置门 + 独立结算 2M | 定位污染→封锁扩散→稳定提取 |
| P06 | `puz_v12_m15_yin_yang_reversal_array` | XII-15 | 3 | 15-07 阴阳逆转古阵 / 合并 | 识别太阴→识别太阳→阴阳归衡 |
| P07 | `puz_v12_m15_dragon_phoenix_resonance` | XII-15 | 3 | 15-09 涅槃古巢 / 合并 | 识别龙威→识别涅槃→分离侵染 |
| P08 | `puz_v12_m16_time_silence_deduction` | XII-16 | 4 | 16-03 光阴斩道双坛 / 合并 | 辨识逆瑞→观测雷劫→固定光阴→破解剑意 |
| P09 | `puz_v12_m16_jidao_severing_array` | XII-16 | 4 | 16-05 祭道断界之巅 / 合并 | 观测不朽盾→辨识赤锋矛→解析祭道力量→推演断界 |

- 每阶段含：`stageId`、`stageIndex`、`title`、`prompt`、4 个选项（A–D，正确答案位置轮换）、`answerOptionId`、`evidenceSource.nodeId/evidenceNote`、`wrongFeedback`、`successFeedback`、`stageFlag`。
- 答错仅提示，不扣材料/道魂/侵蚀、不推进阶段；不可跳阶段/跨图提交/离线自动完成；阶段进度随 WDCS1 持久化。所有证据节点均在宿主前置闭包或宿主本身内（自检 `puzzleEvidenceReachable=PASS`），无后置地图依赖，主线机关不依赖支线内容。
- **结算同源处理**：8 座宿主节点机关（P01–P04、P06–P09 中合并的 8 座）与宿主节点**合并为单次结算**（节点奖励内含机关 2M，账本 `mergedPuzzleId` 标记），不另发一份；P05 在旧节点 14-02 处单独结算 2M，不改旧节点原奖励（见 §7 与待裁决 C03-PEND-07）。

### 5.4 16 项隐藏事件（`hidden-event-config.json`）

- 与 16 个隐藏节点一一对应：历史见证 6（10-08、11-10、11-11、12-10、12-11、13-12）、先贤遗痕 4（10-09、12-12、13-11、13-13）、原初物质秘闻 3（14-08、14-09、15-11）、战斗机制秘闻 3（15-10、16-10、16-11）。
- 每项含 `eventId`、`nodeId`、分类、确定性发现（`randomGateProbability: 0`）、前置节点、原创回应文本、分类效果旗标、一次性奖励、完成旗标；无永久错过事件，不影响主线。

### 5.5 14 个重复节点（`repeatable-node-config.json`）

- 严格沿用 DESIGN-03 时间/冷却；首次奖励 1.5M 铜钱 + 区域材料×1（不含 L2）；重复奖励按节点配置（铜钱 200k–500k + 产物），L2 三节点：`14-10` 1份/40s/180s、`15-12` 1–2份/45s/240s、`16-12` 2份/50s/300s；冷却从合法完成时开始；复用 CONTENT-02 冷却/存档持久化/离线只结算已启动探索；禁止切图/时间模拟/存档归一化绕过。

---

## 6. CFG-D｜战斗机制配置

### 6.1 外围有限复生（`peripheral-revival-config.json`）

| 类 | 怪物 ID | 名称 | 图 | 复生次数 | 回生最大HP% | 重凝秒 | 有效总生命倍率 |
|---:|---|---|---|---:|---:|---:|---:|
| 01 | `v12_mob_grey_fog_trooper` | 灰雾诡卒 | XII-10 | 1 | 25% | **0.4** | 1.25 |
| 02 | `v12_elite_reviving_xianwang` | 复生诡异仙王 | XII-11 | 2 | 40% | **1.5** | 1.80 |
| 03 | `v12_boss_periphery_war_emperor` | 万古祭战诡异仙帝 | XII-12 | 2 | 45% | **2.0** | 1.90 |
| 04 | `v12_boss_ancestor_remnant_shadow`（新增，待冻结） | 始祖残力道影 | XII-13 | 1 | 35% | **1.5** | 1.35 |
| 05 | `v12_mob_corrupted_fiend_beast` | 不祥侵染兽 | XII-14 | 1 | 30% | **0.5** | 1.30 |

- **准备度**：R0 1.00/次数0；R1 0.85/0；R2 0.70/0；R3 0.70/-1；R4 0.50/-1（次数最低 0；取累计最高档）。来源：节点 10-04(R1)、11-04(R2)、12-04(R3)、13-05(R4)。**不允许提前使用后续地图准备旗标**。
- **冻结引擎规则**：致死复生优先于最终结算；单次高伤至多消耗 1 次复生；重凝期间暂停双方攻击但区域侵蚀继续；复生不重置已触发阶段/护盾/机制计数/唯一事件；复生期间无任何击杀收益；最终死亡仅结算一次；撤退重开重置本场；在线离线同一状态机；十祖账本完全隔离；不采用 `reviveResetPhases`。
- 十凶、安澜、XII-22 护法及三通道守关 Boss 明确排除在复生系统之外（天凤涅槃不与之叠加）。
- 新增 `v12_boss_ancestor_remnant_shadow`（始祖残力道影）暂定候选三围 Level337 / HP 2.1e26 / ATK 7.4e24 / DEF 4.4e24 / 攻速 1.25 / respawn 2400s / 最低权限 P2，正式 ID、三围、掉落待 GPT 冻结（PEND-03）。

### 6.2 十凶（`ten-fiends-mechanism-config.json`）

| # | 名称 | 冻结首版机制（GPT） | 准备效果 | 机制执行 |
|---:|---|---|---|---|
| 01 | 九幽獓 | 每次有效攻击叠层 +3%，上限10层；满层6秒杀域，输出压制25%；开战即计数 | 杀域压制×0.70 | 需叠层计数能力 |
| 02 | 打神石 | 8秒周期防御压制20%持续5秒；25%最大HP护盾；50%锁血 | 压制/护盾×0.75 | 周期防御压制（新字段）+阶段盾复用 |
| 03 | 天角蚁 | 极力5层，每层ATK+6%；满层重击1.35倍；30%以下积累加快 | 攻击增益×0.75 | 叠层计数 |
| 04 | 鲲鹏 | 阴阳各8秒；太阴减伤30%，太阳ATK+30%、攻速+15%；开战太阴 | 形态增益×0.75 | 周期互斥形态（新字段） |
| 05 | 真龙 | 12秒周期6秒龙威，输出压制25%；20%最大HP护盾；60%与25%锁血 | 压制/护盾×0.75 | 周期压制复用 + 两阶段盾/锁血 |
| 06 | 天凤 | 保留既有35%锁血/20%护盾；一次20%最大HP涅槃恢复；必触发一次 | 涅槃恢复×0.75 | 既有2阶段 + 护盾击破一次性回复 |
| 07 | 麒麟 | 10秒恢复2.5%最大HP；40%以下停止回血转输出压制；40%锁血 | 回血量×0.60 | periodicHeal复用 + 阶段压制 |
| 08 | 雷帝 | 8秒周期（前4蓄积/后4爆发）；攻击+40%、防御压制15%；55%锁血后首次雷劫 | 雷劫攻击增益×0.70 | 周期蓄积/爆发（新字段）+阶段锁血 |
| 09 | 蛄 | 最多2次生命回溯，每次上限15%最大HP；60%、25%阈值触发 | 单次回溯上限×0.60 | 有限生命回溯（新字段） |
| 10 | 九叶剑草 | 九重剑意满层斩道；30%以下加速积累；30%锁血→九剑归一 | 斩道伤害/压制×0.75 | 叠层计数 + 阶段锁血 |

每位均附：生产基础属性/掉落/标签、现有阶段定义、详细 `candidateConfig`（触发时机/倍率/计数/删除与保留项）、`pendingGptFields`、可复用 vs 引擎最小新增能力。**10/10 独立机制不做白板 Boss，也不建十套独立战斗系统**；不统一 15% 单次伤害上限、不设最低战斗时长。准备旗标来源节点见 §4；P08/P09 另给 m16 四凶/安澜候选准备旗标（见 PEND-13）。

### 6.3 安澜（`anlan-mechanism-config.json`）

- **安澜仙帝**：保留生产两阶段（P1 35%减伤守势 / P2 50%锁血·赤锋矛 ATK×1.25）、属性与 3600s 刷新；无新增字段；候选准备（flag_v12_c03_prep_anlan）仅在 pending 中给值，未覆盖生产。
- **祭道·安澜**：保留生产两阶段（P1 15%护盾 / P2 55%锁血 ATK×1.3）与基础属性、掉落（L2 2-4）、前置（`prereqBossId=anlan_xiandi` + `flag_v12_anlan_p1_defeated`）；新增冻结：**不朽盾再生 8% 最大HP、8秒周期、每场最多2次**，仅在对应阶段、当前护盾耗尽且冷却满足时生成，不与现有盾叠加；**裂界矛印记每层攻击+6%、上限5层，首次印记于进入P2触发，后续每次有效攻击+1层**；不引入统一伤害上限；不改 XII-22 护法安澜（仅“不灭遗痕”叙事衔接）。
- 待冻结细项：再生盾允许阶段/首延迟/转阶段重置、印记累积主体与乘算层级、准备精确效果（PEND-06）。

---

## 7. CFG-E｜L2 与净蚀（`l2-resource-config.json` / `purification-config.json`）

### 7.1 L2 供需（需求 199 不变）

- 需求：`r29_half_jidao_4..9` 2/4/6/10/15/20 + `r29_jidao_initial/steady/deep` 30/40/50 = **177**；研究主动动作 10+8+2+2 = **22**；配方 0；合计 **199**。
- 一次性 **16**（原有 2 + 新增 14）：XII-14 **6**（旧14-02 2 + 14-03 + 14-04 + 14-06 + 14-08）；XII-15 **4**（15-02 + 15-05 + 15-09 + 15-10）；XII-16 **6**（16-04 + 16-05 + 16-06 + 16-09 + 16-10 + 16-11）；XII-10~13 **0**。
- 持续 3 节点（理论串行；冷却从合法完成时开始）：

| 节点 | 图 | 单次 | 探索s | 冷却s | 理论小时产量 |
|---|---|---:|---:|---:|---:|
| `node_v12_m14_isolation_sampling_station` | XII-14 | 1 | 40 | 180 | 16.36 |
| `node_v12_m15_ten_fiends_dao_residue` | XII-15 | 1–2（均值1.5） | 45 | 240 | 18.95 |
| `node_v12_m16_jidao_severing_primordial_source` | XII-16 | 2 | 50 | 300 | 20.57 |

- 前置：P05 完成为 14-10 持续采样的必要门；三节点需各自地图开放（P3/P3/P3）。原有安澜/护法/高原意识/祭坛狂信诡帝 Boss 掉落保留但不计入当前阶段可达性证明（`countedAsCurrentStageSupply=false`）。
- 验收口径：首个持续来源 XII-14 ✓；来源循环依赖 0、古地府依赖 0、收藏依赖 0；无 3.32h 固定通关时长目标。

### 7.2 净蚀

| 方式 | 效果 | 消耗 | 限制 |
|---|---:|---|---|
| 静心调息 `act_v12_c03_calm_breath` | **−15** | 无 | **600s 冷却**；仅合法在线第十二卷状态；侵蚀为0时拒绝且不消耗/不启动冷却；坏结局只读拒绝；离线禁用；切图/导入/重开不重置；六槽位隔离 |
| 清源稳神丹 | −40 | 消耗1 | 沿用生产接口与配方（P0 可炼 + 商店） |
| 净世莲心露 | −65 | 消耗1 | 沿用生产接口 |

- 候选持久化字段 `state.volume12.calmBreathReadyAtMs`（Schema 9 兼容的可选字段）；保留 0.85 抗蚀上限、离线 60 封顶、在线 100 坏结局；目标在 IMPL-0 替换原 `purifyV12CorruptionSafely(40)` 免费无限漏洞。

---

## 8. CFG-F｜奖励与收藏账本（`reward-source-ledger.csv` / `collection-relic-title-config.json`）

### 8.1 新增一次性铜钱预算（逐来源 108 行账本，逐项在 CSV）

| 分桶 | 来源数 | 预算/实际（铜钱） | 拆分 |
|---|---:|---:|---|
| 新增主线节点 | 27（含 6 个合并机关宿主） | 54,000,000 | 2M/节点（宿主另含机关桶 2M×6） |
| 支线节点 | 26（含 2 个合并机关宿主） | 39,000,000 | 1.5M/节点（宿主另含机关桶 2M×2） |
| 隐藏节点 | 16 | 32,000,000 | 2M/节点 |
| 重复节点首次奖励 | 14 | 21,000,000 | 1.5M/节点（不含 L2） |
| 独立支线任务 | 14 | 42,000,000 | 3M/支线 |
| 多阶段机关 | 9 | 18,000,000 | 2M/机关（8 合并入宿主 + P05 独立） |
| 收藏成就 | 3 | 30,000,000 | 8M + 10M + 12M |
| **合计** | — | **236,000,000** | 分桶校验 146,000,000 + 18,000,000 + 42,000,000 + 30,000,000 |

- 旧节点原奖励不计入新增预算，保留 10,500,000 铜钱（+ 旧 L2×2 等）。
- 新预算账本内还含：**L1×141、L2×14、净蚀/区域材料按节点、丹药×24（14 支线 + 10 隐藏）**；全部使用既有注册物品 ID（`mat_v12_grey_fog_wood` 驱雾灵木、`mat_v12_fiend_bone_shard` 十凶扭曲道骨、`herb_v12_soul_calming_grass` 镇魂清心草、`mat_v12_primordial_l1/l2`、清源稳神丹、净世莲心露），**无未注册物品**。
- CSV 列：`settlementSourceId, category, mapId, name, legacyExisting, inNewBudget, copper, bucketNodeCopper, bucketPuzzleCopper, bucketQuestCopper, bucketAchievementCopper, l1Qty, l2Qty, regionMaterialId/Qty, purifyMaterialId/Qty, pillId/Qty, relicId, titleId, flagRewards, mergedPuzzleId, repeatCopper, repeatL1/L2/RegionQty, cooldownSec, durationSec, itemsJson, notes`。
- **同源合并**：8 座合并机关宿主节点在账本中只有一行 `settlementSourceId=宿主节点`，`bucketPuzzleCopper=2,000,000` 且 `mergedPuzzleId` 标注，无独立机关行；`settlementSourceId` 全表唯一；P05 独立一行。自检 `mergedPuzzleNoDoublePay=PASS`。

### 8.2 收藏、遗物与零属性称号

- 14 件遗物只由 14 条独立支线首次领奖发放，写入新账本 `state.volume12.c03Relics`（只增不改；不占背包、不出售、不丢弃、不可重复）；原 `xiiRelics` 九件与 `ach_v12_*` 四项完全不动。
- 3 项收藏成就：`ach_v12_c03_epoch_all_sacrificed`【万古皆祭】（外围8件，8M，授【万古见证者】）、`ach_v12_c03_dao_unyielding`【大道不屈】（缓冲6件，10M，授【断界问道者】）、`ach_v12_c03_eternal_severing_record`【万古断界录】（全部14件，12M，无称号）。
- 2 个零属性称号：`title_v12_c03_eternal_witness`【万古见证者】、`title_v12_c03_severing_seeker`【断界问道者】，`equippedBonuses:{}`、被动属性 0、不触发称号数量类通用加成。
- 规划：`TITLE_CATALOG` 注册（按名/按ID兼容）、`combatBuild.unlockedTitles` 写入、现有 `equipTitle/unequip` 佩戴/取消/切换、不自动替换当前佩戴；同步函数 `syncV12C03CollectionTitles` 幂等补权益（成就已结算但缺称号时只补权益不重复发铜钱）；已领奖旧档不回滚；坏结局只读/Mod 未启用/写门控拒绝时不补写；六槽位隔离、WDCS1 往返保持；复用现有称号图鉴 UI，不新建称号系统。
- 守恒：新增权威道痕 0、研究百分比 0、永久属性 0；CONTENT-02 58 项（铜钱 165,500,000、9 遗物、4 成就、三道溯源者、150 道痕账本）逐项不变。

---

## 9. CFG-G｜依赖图与验收（`progression-dependency-graph.json` / `implementation-test-matrix.json`）

- 图规模：**203 节点 / 520 硬依赖边 / 36 可选准备削弱边**（准备旗标→Boss 为可选削弱，不参与循环判定）；Kahn 拓扑排序 **0 环**。
- 自检 21 项全部 PASS（`config-validation-report.json`）：90/34/26/16/14/7/83 节点计数、唯一 ID、7 旧节点原奖励逐字段一致、7 支线×14 遗物一一对应且仅支线发放、32 阶段/9 机关完整、题证据全部位于宿主前置闭包（含 P05 仅需 14-01）、奖励分桶与总额守恒、L2 一次性 16 与需求 199、L2 无 XII-10~13 泄漏、无未注册物品/成长来源、结算 ID 唯一、合并机关不重复、零支线主线路线、零古地府路线、十凶/安澜合法前置、XII-17 入口条件、3 成就/2 零属性称号。
- 关键链：P2（三通道完成）→ m10~13 主线（4 任务/新增节点/唯一新怪始祖残力道影）→ P3 → m14~16 十凶（P3 1-6，P4 7-10）与安澜（P3 仙帝→P4 祭道）→ ch5_03 → P4 → XII-17（`flag_v12_ten_fiends_all_cleared` + `flag_v12_jidao_anlan_defeated` + ch5_03 + P4）。无任何环节要求支线/隐藏/重复/收藏/古地府。
- P05：14-01 完成 → P05 完成 → 旧节点 14-02（门）& 14-03 / 14-10（需 P05 旗标）；14-10 为 XII-14 首个持续 L2 来源。
- 后续实施拆分：
  - **IMPL-0**：外围有限复生公共状态机 + 十凶/安澜机制最小扩展（叠层、周期形态、蓄力/爆发、生命回溯、护盾击破回血）、静心调息替换免费净蚀、c03Relics/成就/称号结算、Schema 9 兼容字段、旧档/坏结局/Mod/六槽位规则。
  - **IMPL-A（XII-10~12）**：38 节点（11/13/14）、P01–P03（11 阶段）、S01–S06 6 遗物、7 隐藏、6 重复、3 主线深化（追加目标数 3/4/4）。
  - **IMPL-B（XII-13~14）**：26 节点（14/12）、P04–P05（7 阶段）、S07–S10 4 遗物、5 隐藏、4 重复、2 主线、新怪/复生 cd、R4 准备、L2 6 份与持续采样。
  - **IMPL-C（XII-15~16）**：26 节点（13/13）、P06–P09（14 阶段）、S11–S14 4 遗物、4 隐藏、4 重复、2 主线、十凶 #03–#10 机制、安澜双战深化、XII-17 入口复验。

---

## 10. 交付文件清单（`docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/`，18 文件）

1. `map-node-manifest.json`（90 节点 + 7 地图 + 汇总）
2. `main-quest-config.json`（7 条深化主线：原目标 + 追加目标 + 保留奖励 + 旧档策略）
3. `side-quest-config.json`（14 支线 + 14 遗物/追认/领奖/奖励）
4. `hidden-event-config.json`（16 隐藏事件 6/4/3/3）
5. `puzzle-question-bank.json`（9 机关 32 阶段完整题库）
6. `repeatable-node-config.json`（14 重复节点 + 3 处 L2 持续点）
7. `peripheral-revival-config.json`（5 类复生 + R0–R4 + 引擎规则 + 隔离）
8. `ten-fiends-mechanism-config.json`（10 十凶逐位机制/候选/待冻结）
9. `anlan-mechanism-config.json`（安澜仙帝 / 祭道安澜 / XII-22 隔离）
10. `l2-resource-config.json`（199 需求 / 16 一次性 / 3 持续 / 产量 / 规则）
11. `purification-config.json`（静心调息 -15/600s + 原丹药/上限/接口审计）
12. `reward-source-ledger.csv`（108 行逐来源账本，含重复列/遗物/称号/旗标/合并标记）
13. `collection-relic-title-config.json`（14 遗物 / 3 成就 / 2 零属性称号 / TITLE_CATALOG 与旧档补发）
14. `progression-dependency-graph.json`（203 节点 / 520 硬边 / 36 可选边 / 0 环）
15. `production-id-reconciliation.json`（CFG-A 全量对照 + G0/G1–G5 + 冲突裁决）
16. `implementation-test-matrix.json`（IMPL-0 / A / B / C 范围与测试项）
17. `pending-gpt-decisions.json`（13 组待裁决字段，均含候选值）
18. `config-validation-report.json`（额外：21 项自检结果 + 账本汇总）

新增只读工具（不修改业务源码）：`tools/xii-cont-03-frozen/nodes.mjs`、`puzzles.mjs`、`meta.mjs`、`build.mjs`（可重跑：`node --import tsx tools/xii-cont-03-frozen/build.mjs`）。

---

## 11. 配置核验结果

- JSON 解析：17 个 JSON 文件均通过 JSON.parse；CSV 108 数据行 + 表头，字段数一致。
- 唯一性：90 nodeId、83 新节点、9 puzzleId、32 stageId、14 sideQuestId、16 eventId、14 relicId、3 achievementId、2 titleId、108 settlementSourceId **全部唯一**。
- 引用完整性：所有节点前置节点 ID、机关宿主/证据节点、支线节点、成就遗物 ID 均存在；隐藏事件 → 节点一一对应；准备旗标来源节点存在。
- 数量守恒：90 = 7+83 = 34+26+16+14；每图 11/13/14/14/12/13/13；9 机关 = 3+4+4+4+3+3+3+4+4 = 32 阶段；隐藏 6+4+3+3=16；14 支线×1 遗物=14。
- 铜钱守恒：分桶 146M / 18M / 42M / 30M = **236M**；旧节点保留 10.5M 不入新预算。
- L2：199 需求；一次性 16（旧 2 + 新 14）；分图 0/0/0/0/6/4/6；持续 3 节点 16.36/18.95/20.57 份/h；配方 0 消耗。
- 依赖：Kahn 0 环；零支线主线、零古地府、旧档兼容、坏结局/Mod 隔离关键检查全部 true。
- `git diff --check` 通过（提交前复核）；**未运行全量 npm test**（任务书明确无需重复执行），未改动 `src/`、`package.json`、既有测试与历史报告。
- 待裁决：13 组字段均在 `pending-gpt-decisions.json`，均给出候选配置且不阻塞 IMPL 启动；建议 GPT 在授权 IMPL-0 前确认（尤其 PEND-03 新怪正式 ID/属性、PEND-07 P05 与旧节点14-02结算关系、PEND-05/06 十凶/安澜细节数值）。

---

## 12. 仍需 GPT 裁决的具体字段

| 编号 | 领域 | 字段 | 候选 |
|---|---|---|---|
| C03-PEND-01 | CFG-B | 新节点探索时长 | main 3s（关键4s）/ side 4s / hidden 3s（重复按 DESIGN-03） |
| C03-PEND-02 | CFG-C | 7 主线追加目标细节 | 已按 DESIGN-03 节点全量追加；ch4_04 追加击杀始祖残力道影1次 |
| C03-PEND-03 | CFG-D | 始祖残力道影 monsterId/三围/等级/掉落/刷新 | `v12_boss_ancestor_remnant_shadow`；Lv337 HP2.1e26 ATK7.4e24 DEF4.4e24 攻速1.25 respawn2400；掉落待定 |
| C03-PEND-04 | CFG-D | 复生准备 R 档适用对象/重凝/减伤细节 | R 累计最高档；适用全部 5 类；重凝停攻 Continue 侵蚀；不重置阶段/计数 |
| C03-PEND-05 | CFG-D | 十凶机制细项（各凶 pendingFields 合并） | 见 `ten-fiends-mechanism-config.json`（九幽獓/打神石/天角蚁/鲲鹏/真龙/天凤/麒麟/雷帝/蛄/九叶剑草逐项候选） |
| C03-PEND-06 | CFG-D | 安澜再生盾阶段与首次延迟、印记主体/乘算、安澜准备 | 再生盾 P1/P2 可触发、首8s；印记每层+6%乘于phaseAtkMult；准备见候选 |
| C03-PEND-07 | CFG-C | P05 独立2M vs 旧节点14-02 原奖励 | P05 独立结算2M+材料；旧节点原奖励1.5M+L2×2 完全不变；旧档不重锁 |
| C03-PEND-08 | CFG-E | 14 份新增 L2 具体落点 | main:14-03,14-04,15-02,15-05,16-04,16-05；side:14-06,15-09,16-06,16-09；hidden:14-08,15-10,16-10,16-11 |
| C03-PEND-09 | CFG-E | 静心调息字段/允许地图/冷却 | `state.volume12.calmBreathReadyAtMs`；全第十二卷合法在线；600s；0侵蚀不耗冷却 |
| C03-PEND-10 | CFG-F | 各来源 L1/区域材料/净蚀材料/丹药具体数量 | 见 `reward-source-ledger.csv`（L1×141、L2×14、丹药24 等） |
| C03-PEND-11 | CFG-F | 新遗物/成就/称号 ID 与账本字段 | `relic_xii_c03_01..14` / `ach_v12_c03_*` / `title_v12_c03_*` / `c03Relics`、`c03CollectionAchievements` |
| C03-PEND-12 | CFG-C | 7 章标题与 14 支线名文案定稿 | 见 §5 / `side-quest-config.json` |
| C03-PEND-13 | CFG-D/G | P08/P09 准备精确倍率与范围 | P08：m16 四凶准备再×0.80；P09：仙帝P2 ATK×0.96→1.20、祭道盾×0.80 与印记×0.75 |

---

## 13. Git 固定基线与交付

| 项目 | 值 |
|---|---|
| 仓库 / 目标分支 | `deppinthesky128/wdcs-guaji` / `test/xii-content-03-frozen-config-01` |
| 审查基线（父提交） | `8ba2c920cc084e92c19363409cf8cef6a9b349e5`（Tree `b4e5b472baebddebe739033c192c0bcd4b425c15`） |
| 生产基线 | `b9359344324360bea2540999bd36997567984f71`（Tree `c658ffa8e54e89b87525c3bc07c4139f607f3e67`，本分支历史祖先） |
| 新增内容 | 数据目录 18 文件 + `tools/xii-cont-03-frozen/` 4 脚本 + 本报告；业务源码/配置/测试零改动 |
| main | 实施前后保持 `c795116671eca35e4986c8c38813f89dac7d8079` |
| 最终 HEAD / Tree / 提交链 | 见交付回执（本报告提交后无业务源码变更；未创建 PR、未合并 main、未强推） |

**停机确认**：本阶段仅交付配置设计资产；**未启动 IMPL-0**、未修改业务源码、未改 main、未创建 PR、未强推。等待 GPT 审阅正式配置与待裁决字段后授权 IMPL-0。

---

*附件/引用来源：`docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/`（18 文件）；`docs/reports/Stage-XII-CONTENT-03-AUDIT-01.md` + 12 数据；`docs/reports/Stage-XII-CONTENT-02-FINAL-FIX-01-data/`；Gemini `stage-xii-content-03-balance-01-package.zip`（11 文件）；附件会话 `规划第十二卷世界观 (15) (1).md`（DESIGN-01/02/03 与 FROZEN-CONFIG 全文）。*
