# Stage XII-CONTENT-04-AUDIT-01 审查交付报告
## 诡异高原核心五图（XII-17 ~ XII-21）生产基线与内容设计输入审查

> **审查性质**：只读工程与内容设计输入审查（Read-Only Baseline Audit），零生产源码改动、零冻结配置变更、零历史测试或历史报告改动。  
> **主题方向（GPT 授权）**：《万帝归寂·高原有灵》（`XII-17` 叩问高原 → `XII-18` 万帝归寂 → `XII-19` 十殿溯源 → `XII-20` 古棺不灭 → `XII-21` 高原有灵）。  
> **机器可读基线目录**：[`docs/design/volume12/content04/baseline/`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/map-production-inventory.json)（8 份 JSON，全量从当前生产代码提取）。

---

## 1. Git 固定基线与交付资产清单

| 项目 | 值 |
| --- | --- |
| 仓库 | `deppinthesky128/wdcs-guaji` |
| 固定父分支 | `audit/xii-content-03-final` |
| 固定父提交（HEAD） | `cd2b7ba162d281efdc45995042bf84290e9ce6b7` |
| 固定父 Tree | `5efcc036361f34f39491c2e1a4dfefd5c010571c` |
| 新审查分支 | `audit/xii-content-04-baseline-01` |
| `main` 保护基线（未修改/未合并） | `c795116671eca35e4986c8c38813f89dac7d8079` |
| 审查报告 | [`Stage-XII-CONTENT-04-AUDIT-01.md`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/reports/Stage-XII-CONTENT-04-AUDIT-01.md) |
| 机器可读审查资产目录 | `docs/design/volume12/content04/baseline/`（共 8 份 JSON：<br>1. [`map-production-inventory.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/map-production-inventory.json)<br>2. [`monster-production-inventory.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/monster-production-inventory.json)<br>3. [`quest-production-inventory.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/quest-production-inventory.json)<br>4. [`research-authority-matrix.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/research-authority-matrix.json)<br>5. [`resource-economy-baseline.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/resource-economy-baseline.json)<br>6. [`progression-dependency-graph.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/progression-dependency-graph.json)<br>7. [`runtime-reuse-matrix.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/runtime-reuse-matrix.json)<br>8. [`content-gap-matrix.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/content-gap-matrix.json)） |

---

## 2. 核心五图生产资产总表（`AUDIT-01-A`）

依据 [`volume12WorldData.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L1355-L1518)、[`volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L4834-L4869) 及 [`explorationSystem.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/explorationSystem.ts#L103-L113)，当前核心五图全部资产**已注册、已接线、已激活且可实际运行**：

| 地图 ID / 编号 / 正式名 | 等级 / 境界 / 推荐战力 | 权限 & 侵蚀 | 进入条件（`unlockCondition`） | 探索节点（共 10 个） | 主线任务（共 6 条 / 8 目标） | 怪物 / 采集 / 支线·隐藏·机关·重复 | 核心研究证据 & UI 入口 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `xii_m17_ancestor_slumber_gate`<br>`XII-17 始祖沉眠门庭`<br>（注：现属 `v12_plateau_buffer`） | `Lv/danger 178`<br>`R29 (immortal)`<br>`2.2e25` | **P4**<br>`R=4.8/min`<br>`envMult=1.0` | `q_v12_ch5_03_anlan_severed_mt` 完成 + `flag_v12_ten_fiends_all_cleared` + `flag_v12_jidao_anlan_defeated` + `xii_m16` | **1**：`node_v12_m17_unseal_core_gate`（2s，1.5M 铜钱，`flag_v12_m17_core_gate_opened`） | **1**：`q_v12_ch5_04_slumber_gate`（1 目标：探索 `m17_unseal_core_gate`，赏 45M + `flag_v12_ch5_buffer_complete`） | 怪 `0` / 采 `0` / 支线 `0` / 隐藏 `0` / 机关 `0` / 重复 `0` | 证据 `0`（仅道痕 `4`）；无 `Volume12View` 快捷按钮，需从全局地图 / `ExplorationView` 进入（下同） |
| `xii_m18_myriad_emperor_bastion`<br>`XII-18 万帝镇守城`<br>（`v12_plateau_core`） | `danger 180`<br>`R29`<br>`4.5e25` | **P5**<br>`R=5.0/min`<br>`envMult=1.0` | `q_v12_ch5_04_slumber_gate` 完成 + `xii_m17`（允许自由往返外围/缓冲/古地府） | **2**：<br>① `node_v12_m18_legion_orders_audit`（2s，1.5M）<br>② `node_v12_m18_perimeter_seal_telemetry`（**P5**, 15s, 0铜钱，`flag_v12_core_l1_seal_mapped`） | **1**：`q_v12_ch6_01_bastion`（2 目标：探索 `m18_legion_orders_audit` + 击杀 `v12_mob_core_legion_xianwang` ×2，赏 50M + `mat_v12_core_black_gold` ×5） | 普通怪 **1**：`v12_mob_core_legion_xianwang`<br>采集 **1**：`gather_v12_core_black_gold`<br>支/隐/机/重 `0/0/0/0` | 核心证据 `ev_core_l1_seal_matrix`；`Volume12View` 核心三层面板只读展示进度 |
| `xii_m19_dark_stone_palaces`<br>`XII-19 黑暗石殿群`<br>（`v12_plateau_core`） | `danger 181`<br>`R29`<br>`6.8e25` | **P5**<br>`R=5.4/min`<br>`envMult=1.0` | `q_v12_ch6_01_bastion` 完成 + `xii_m18`（支持自由往返） | **2**：<br>① `node_v12_m19_palaces_survey`（2s，1.5M）<br>② `node_v12_m19_palace_anomaly_array`（**P5**, 18s, 0铜钱，`flag_v12_core_l1_anomaly_calibrated`） | **1**：`q_v12_ch6_02_stone_palaces`（2 目标：探索 `m19_palaces_survey` + 击败 `v12_boss_core_palace_emperor` ×1，赏 65M + `eq_v12_t3_void_step_greaves` ×1） | **Boss 仅 1**：`v12_boss_core_palace_emperor`（**无 10 位独立亲随！**）<br>采集声明共用 `gather_v12_core_black_gold`（`reqMapId=xii_m18`）<br>支/隐/机/重 `0/0/0/0` | 核心证据 `ev_core_l1_anomaly_vector`；`CombatView` 战斗入口可用，HUD 无核心专属栏 |
| `xii_m20_ancestor_slumber_court`<br>`XII-20 始祖沉眠之庭`<br>（`v12_plateau_core`） | `danger 182`<br>`R29`<br>`9.2e25` | **P6**<br>`R=5.8/min`<br>`envMult=1.0` | `q_v12_ch6_02_stone_palaces` 完成 + `xii_m19`（支持自由往返） | **2**：<br>① `node_v12_m20_revival_circuit_study`（2s，1.5M）<br>② `node_v12_m20_coffin_reunion_dissection`（**P6**, 25s, 0铜钱，`flag_v12_m20_coffin_dissected`） | **1**：`q_v12_ch6_03_slumber_court`（1 目标：探索 `m20_revival_circuit_study`，赏 80M + `flag_v12_revival_research_done`） | 怪 `0` / 采 `0` / 支线 `0` / 隐藏 `0` / 机关 `0` / 重复 `0` | 核心外围 L2 研究自然源：+15% (`circuit`) +15% (`q_ch6_03`) +15% (`coffin_dissect`) 均归 `revival` |
| `xii_m21_plateau_consciousness_abyss`<br>`XII-21 高原意识深渊`<br>（`v12_plateau_core`） | `danger 183`<br>`R29`<br>`1.2e26` | **P6**（断脉节点 **P7**）<br>`R=6.2/min` | `q_v12_ch6_03_slumber_court` 完成 + `xii_m20`（支持自由往返） | **3**：<br>① `node_v12_m21_consciousness_spectrum`（2s，1.5M）<br>② `node_v12_m21_deep_vein_cross_verify`（**P6**, 20s, 0铜钱）<br>③ `node_v12_m21_severed_vein_topology`（**P7**, 25s, 0铜钱） | **2**：<br>① `q_v12_ch6_04_consciousness_abyss`（1 目标，`m21_consciousness_spectrum`，赏 100M + `flag_v12_ch6_core_complete`）<br>② `q_v12_ch6_05_severed_vein_survey`（**P7**，1 目标，`m21_severed_vein_topology`，0铜钱，授 `flag_v12_core_l3_survey_archived`） | 怪 `0` / 采 `0` / 支线 `0` / 隐藏 `0` / 机关 `0` / 重复 `0` | 证据 `ev_core_l2_deep_cross_verify` & `ev_core_l3_severed_vein_map`；意识自然源 +30%（`m21` +15%, `ch6_04` +15%） |

**退出与自由往返规则**：`canTravelVolume12Map`（[`volume12System.ts:4834`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L4834)）与 `MAPS[id].v12AllowFreeReturn: true`（XII-18 ~ XII-24）允许核心五图随时自由返回外围、缓冲地带及古地府；**唯一阻断离开**的情况是玩家在 `XII-24` 主动开启 `altarFinalBattle.active === true` 或进入坏结局全局只读态（`endingLocked`）。另：`Volume12View.tsx` [`L446-L510`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx#L446-L510) 仅提供主通道 1–3 与古地府跳转按钮，**核心五图未在 Volume12View 内置直达按钮**（仅 `v12-core-depth-panel` 显示只读清单，实际切换地图走全局地图选择 → `handleTravelMap`）。

---

## 3. 十殿亲随完整生产矩阵（`AUDIT-01-B`）

### 3.1 关键生产事实差异结论

- **当前生产基线不存在 10 位独立「十殿亲随」怪物！**
- `XII-19 黑暗石殿群` 内仅注册了 **1 名 Boss**：`v12_boss_core_palace_emperor`（「始祖亲随镇殿仙帝」，称号：`第六篇·十殿亲随仙帝统帅`）。
- 原规划「高阳至夔荒」十位存在均作为 **十大始祖本体 (`v12_boss_ancestor_01..10`)** 注册在 **`XII-23 十祖寂灭殿`**（`v12BossCategory: 'v12_ancestor'`、`excludeFromBossCategory: true`、P8 权限），严禁与 `XII-19` 亲随混同。

### 3.2 核心五图现存全部怪物 + 后续终局参考表

详见 [`monster-production-inventory.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/monster-production-inventory.json)：

| 怪物 ID / 名称 | 地图 / 类型 | 等级 / 权限 | HP / ATK / DEF / 攻速 | 命中/闪避/忽视防御/忽视闪避/暴伤减免 | 阶段 / 机制标签（**是否实读**） | 掉落 / 铜钱 / XP / 修为 | 刷新（原始 → 实际） & 关联 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `v12_mob_core_legion_xianwang`<br>军团诡异仙王 | `XII-18`<br>`normal` | `Lv338`<br>`P5` | `2.5e26` / `2.2e25` / `1.3e25` / `1.25` | `hit 0.99` / `dodge 0.25`（其他未设） | `phases=[]`<br>`v12MechanismTag=null`<br>描述「受高原意识光环增幅」**未实现** | `mat_v12_core_black_gold`（75%，1–2）<br>`20M–30M` / `4e20` / `8e21` | 无冷却<br>任务 `q_v12_ch6_01_bastion`（需 2 次）<br>机制 `targetOrder=2` |
| `v12_boss_core_palace_emperor`<br>始祖亲随镇殿仙帝 | `XII-19`<br>`boss` | `Lv352`<br>`P5` | `8.0e27` / `9.5e25` / `5.2e25` / `1.45` | `hit 0.99` / `dodge 0.35`<br>`ignoreDef 0.64` / `ignoreDodge 0.62` / `critDmgRed 0.62` | `phases=[]`（零阶段！）<br>`v12MechanismTag`：「承载始祖局部道则护卫石殿，未破意识干预前获 20% 增幅」<br>**运行时完全未读取！** | `mat_v12_core_black_gold`（100%，6–10）+ `eq_v12_t3_void_step_greaves`（25%，1）<br>`260M–380M` / `1.2e22` / `2.5e23` | `3600s` → `getEffectiveRespawnSec` = **`5400s`（90 分钟）**<br>授 `flag_v12_ch6_palace_guard_cleared`<br>任务 `q_v12_ch6_02_stone_palaces`（×1）<br>道痕 `dao_boss_core_palace`（+4）<br>研究 `res_rev_boss_core_palace`（`revival +5%`）<br>`bossCategory='xiandi'`，`v12BossCategory=undefined`，不入 `ancestorsTracker` |
| *对比参照：`XII-22` 护法安澜*<br>`v12_boss_anlan_altar_protector` | `XII-22`<br>`boss` | `Lv350`<br>`P7` | `2.1e27` / `2.85e25` / `1.6e25` / `1.48` | — | `phases=[]` | L2 样本 3–5 | `2400s` → **`3600s`** |
| *对比参照：`XII-23` 十祖 #01–#10*<br>`v12_boss_ancestor_01..10` | `XII-23`<br>`boss` | `Lv355–365`<br>**`P8`** | `5.5e28..3.2e29` / `6.8e26..2.8e27` / `3.8e26..1.55e27` / `1.5–1.66` | `ignoreDef 0.65+` | 每尊 `3` 阶段；`v12BossCategory='v12_ancestor'`；`excludeFromBossCategory=true` | `drops=[]`<br>`500M–750M`+ / `5e22`+ | `3600s` → **`5400s`**；专属记入 `ancestorsTracker`（绝不污染 `XII-19`） |

**重要隔离确认**：若 GPT 在 `XII-19` 正式新增 10 位独立石殿亲随，**必须**沿用 `v12_boss_core_palace_emperor` 同款隔离约定：`v12BossCategory` 不得设为 `'v12_ancestor'`，不得写入 `v12.ancestorsTracker` 或 `v12AncestorVictoryEvents`，且数值区间建议严守在 **`Lv346–Lv354`、`HP ~1.0e27–1.0e28`** 以平滑衔接 `XII-16`（安澜）与 `XII-23`（Lv355 高阳 `5.5e28`）。

---

## 4. 镇守城与古棺资产审查（`AUDIT-01-C`）

### 4.1 `XII-17`、`XII-18`、`XII-20` 生产现状与核心三层机制

1. **核心封锁机制（`Batch4-C`：`VOLUME12_CORE_DEPTH_LAYERS`）**：
   - **第一层·核心外围（P5，XII-18 & XII-19）**：完成全部 4 个核心外围节点（`m18_legion_orders_audit` + `m18_perimeter_seal_telemetry`[15s, P5] + `m19_palaces_survey` + `m19_palace_anomaly_array`[18s, P5]）后，自动归档 [`ev_core_l1_seal_matrix`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L6311) 与 `ev_core_l1_anomaly_vector`，实时激活 `coreProgression.envSuppressionActive = true`（[`evaluateV12CorruptionEnvMultiplier`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L6564-L6570) 对 `XII-18`/`XII-19` 乘以 **`×0.75`** 环境侵蚀折减）。
   - **第二层·核心深层（P6，XII-20 & XII-21）**：要求 `L1` 完成 + `m20_revival_circuit_study` + `m21_consciousness_spectrum` + `m21_deep_vein_cross_verify`[20s, P6]，归档 `ev_core_l2_deep_cross_verify` 并推进 `P6→P7`。
   - **第三层·核心断脉区域（P7，XII-21）**：要求 `L2` 完成 + `m21_severed_vein_topology`[25s, P7]，授予 `flag_v12_core_l3_severed_vein_mapped`（解锁第 9 枚道痕印刻 `insc_cmb_jidao_pierce`）与 `ev_core_l3_severed_vein_map`，严格止步于破网前夕，不提前授 `P8`。
2. **沉眠之庭（`XII-20`）古棺资产**：
   - 已有 2 节点：`node_v12_m20_revival_circuit_study`（2s，产出 `flag_v12_revival_mechanism_cracked`、`dao_node_m20` +4、`res_rev_m20_circuit` +15%）与 `node_v12_m20_coffin_reunion_dissection`（25s，P6，0 铜钱，产出 `flag_v12_m20_coffin_dissected`、`dao_node_m20_dissect` +3、`res_rev_m20_coffin_dissect` +15%）。
   - 已有主动研究入口：[`act_res_rev_ancestor_ash_decode`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L5919)（「逆推十祖源灰重聚纹路」，但目前绑定 **P8**，故在 XII-20 当下不可执行，须至 XII-23 前开放）及 `act_res_rev_final_cut`（P7，需复活 ≥85%，耗时 2 L2）。
   - 现存古棺无独立战斗单位、无 4 阶段分层研究开关、无“暂时切断局部供能/观察重凝”的可交互机关。
3. **仅存文本描述而未实际接线的机制**：
   - `v12_mob_core_legion_xianwang` 描述「受高原意识光环增幅」：**未接线**（无光环增益或破解前后的差异）。
   - `v12_boss_core_palace_emperor.v12MechanismTag`「未破意识干预前获 20% 增幅」：**未接线**（`evaluateV12CombatMechFactor` 未针对 `flag_v12_consciousness_interference_blocked` 做 ±20% 分支）。
   - `XII-18` 镇守阵仅体现于 `m18_perimeter_seal_telemetry` 文本，无阵地战、多阵眼联动或削弱效果。
4. **可直接扩展 vs 需新增最小运行能力分界**：
   - **可直接扩展**：`VOLUME12_NODES` / 仿 C03 冻表探索节点、[`VOLUME12_CORE_EVIDENCE_SPECS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L6309) 证据条目、[`VOLUME12_QUESTS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L5304-L5417) 既有主线追加目标、[`VOLUME12_MONSTERS`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12WorldData.ts#L2545) 怪物注册表。
   - **需新增最小运行能力**：`XII-18` 镇守阵联动压制与军团意识光环增幅、`XII-19` `v12_boss_core_palace_emperor` 未破意识 +20% 切换开关与十殿亲随 10 套差异化战斗机制、`XII-20` 四层古棺分阶研究与局部短暂断供观测状态、以及 `XII-21` 意识波谱干扰及局部投影校验。

---

## 5. 高原意识与三系研究审查（`AUDIT-01-D`）

完整矩阵见 [`research-authority-matrix.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/research-authority-matrix.json)。

### 5.1 生产命名差异提醒（重要！）
- 策划书第六节提及“复活机制研究 / 意识波谱研究 / 净蚀链研究”；**生产源码中实际注册且硬绑定的三条百分比研究轨是**：
  1. `consciousness` → `researchProgress.consciousnessPct`（**高原意识研究**，`0..100`）
  2. `primordial` → `researchProgress.primordialPct`（**原初本质研究**，`0..100`）
  3. `revival` → `researchProgress.revivalPct`（**复活机制研究**，`0..100`）
- 生产环境**没有**第四条名为「净蚀链研究」的百分比进度条；原初污染分析由 `primordialPct` 承担，净蚀抑蚀机制由 `coreProgression.envSuppressionActive`（`-25%`）、抗蚀上限 `0.85` 与 `Calm Breath`（`-15/600s`）承担。**CONTENT-04 策划不得新增第四条平行研究轨道**，应将净蚀链研究/证据并入现有 `primordial` 或 `consciousness` 节点/证据体系。

### 5.2 三轨来源结构、上限与真实性校验
- **上下限与双真源防伪**：每条研究严格 `[0, 100]`，`setV12ResearchTrackProgress` 已永久封死（返回 `ok: false`）。[`resolveVerifiedV12AuthorityEvidence`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1234-L1603)（Fail-Closed）对自然源重验 `completedNodes`/`solvedPuzzleIds`/`claimedQuestIds`/`defeatedBosses`，对主动耗材动作逐条验算 `state.v12ResearchTransactions` 流水连续性（`runIndex`、`codexItems`、前值差额、材料前后差、防重复 `txId`）。旧档布尔迁移规则见 `VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES`（最高仅迁移 40%/60%/25%/50%/15% 保底，绝不直接置满 100%）。
- **三轨当前配比（主线 vs 古地府）**：
  1. `consciousness`：**自然 `95%`**（`m10:10 + m13:15 + m18:15 + m19:15 + m21:15 + ch6_04:15` = **`85%`** 至 XII-21；另 **`m24_coffin_probe: 10%`** 留给终局） + **主动 `5%`**（`act_res_con_final_synthesis`，P7 & ≥85%，耗 2 L2） = `100%`。
  2. `primordial`：**自然 `20%`**（`m05:5 + m14:10 + anlan_jidao:5`；**XII-17~21 当前自然贡献 = 0%**） + **主动 `80%`**（`L1` 6×5%=30% [18 L1]；`L2` 5×8%=40% [10 L2]；`L2_deep` 2×5%=10% [8 L2, P7]） = `100%`。
  3. `revival`：**主线自然 `80%`**（P6 前止于 `m06:5 + m11:10 + core_palace:5 + m20_circuit:15 + q_ch6_03:15 + m20_coffin_dissect:15` = **`65%`**；另有 `m23_trace:10 + anc_01:5` = `15%` 留给 XII-23） + **主线主动 `20%`**（`ash_decode` 3×5%=15% [P8, ≥60%, 12 黑金+15 L1]；`final_cut` 5% [P7, ≥85%, 2 L2]） = `100%`；外加 **古地府可选加速池 `+40%`**（H01~H04 自然 30% + 破妄印 10%），双线严格封顶 `100%`。
- **关键工程观察**：
  - 由于主线到 `XII-21` 在不碰 `XII-22~24` 时自然复活研究正好为 `65%`（其中 `m20_coffin_dissect` 占最后 `15%`，否则仅 `50% < P7 所需的 60%`），而 `consciousness` 至 `XII-21` 为 `85%`、`primordial` 在 `P7` 可用 `act_res_pri_l2_deep_synthesis` 升至 `100%`：
  - **禁止把真结局 100% 条件提前开放完结**：`m24_coffin_probe`（意识+10% 含 `flag_v12_consciousness_interference_blocked`）、`m23_trace`（复活+10%）、`anc_01`（+5%）及 `P8` 的 `act_res_rev_ancestor_ash_decode` 必须继续留给 **CONTENT-05（XII-22~24）**。CONTENT-04 可以安全扩展 `ev_core_*` 类质证证据、四层古棺研究事件，或在不打破 `P7 / P9(75%) / P10(90%)` 与 `100%` 总配比前提下微调核心研究来源（若增新自然百分比，需同步平衡总池 `=100%`）。

---

## 6. P4 至 P10 权限关系矩阵

依据 [`evaluateV12AuthorityTierEvidence`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12System.ts#L1612-L1898)：

| 权能 | 门槛地图 / 操作 | 核心硬凭证要求（全部可验证） | 道痕最低 | 研究最低（意/原/复） |
| --- | --- | --- | ---: | --- |
| **P4** | `XII-17`、半步 4–5 重、后四位十凶、祭道安澜 | 十凶 ≥6 + 仙帝安澜 + `m14_isolation_sampling` + `m15_fiend_dao_analysis` | `55` | - |
| **P5** | `XII-18`、`XII-19`、`XII-H04`、破妄印研究、半步 6 重 | 十凶 **10/10** + **祭道安澜** + `flag_v12_ch5_buffer_complete`（`ch5_04`）+ `node_v12_m17_unseal_core_gate` | `80` | - |
| **P6** | `XII-20`、`XII-21`、古地府核心并网、`coffin_dissect`、半步 7 重 | **核心外围 4 节点全清**（含非任务目标 `m18_perimeter_seal_telemetry`、`m19_palace_anomaly_array`）+ 击杀 `v12_boss_core_palace_emperor` | `90` | - |
| **P7** | **核心断脉节点 `m21_severed_vein_topology`**、`ch6_05`、`XII-22`、三线深阶合成、护法安澜、半步 8 重 | `m20_revival_circuit_study` + `m21_consciousness_spectrum` + `m21_deep_vein_cross_verify` + `flag_v12_ch6_core_complete`（`ch6_04`）+ `flag_v12_revival_research_done` | `103` | **`75% / 20% / 60%`** |
| **P8** | `XII-23`、十大始祖本体、`ash_decode`、半步 9 重 | `m22_sage_assembly_altar` + 护法安澜 + **6 枚实证先贤印记** | `120` | （保留自 P7） |
| **P9** | `XII-24`、祭道初成/稳固 | 实证镇压至少 **1 尊始祖** | `130` | **`75% / 75% / 75%`** |
| **P10** | `XII-24 终局战`、高原意识、祭道深耕 | **10/10 始祖压制** + `m23_revival_trace_verify` + `m24_coffin_ash_probe` | `150` | **`90% / 90% / 90%`** |

> **关键发现**：`m18_perimeter_seal_telemetry`（P5）、`m19_palace_anomaly_array`（P5）、`m20_coffin_reunion_dissection`（P6）与 `m21_deep_vein_cross_verify`（P6）**均不在当前 `ch6_01..04` 任务目标列表内**，却为晋升 `P6`/`P7` 的**强制实证凭证**；而 `q_v12_ch6_05_severed_vein_survey`（P7）反而不阻塞 `XII-22` 准入。CONTENT-04 策划扩充目标时应在 UI 与任务目标中将 L1/L2 核心必经节点显性化，减少隐性卡关。

---

## 7. 资源与成长需求基线（`AUDIT-01-E`）

详见 [`resource-economy-baseline.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/resource-economy-baseline.json)。

1. **R29 内部 13 阶倍率与抗蚀曲线**（`VOLUME12_R29_CANONICAL_STAGES`）：
   - `XII-17` 预期 `半步五~六重`（`M_realm = 19.0 → 31.0`，被动抗蚀 `0.35–0.40`）；
   - `XII-18~19`（P5）对应 `半步六~七重`（`31.0 → 50.0`，抗蚀 `0.40–0.45`）；
   - `XII-20~21`（P6~P7）对应 `半步七~八重`（`50.0 → 80.0`，抗蚀 `0.45–0.50`）；
   - `XII-22~24` 跨越 `半步九重 (128.0)` 至 `祭道深耕 (300.0)`（最高被动抗蚀 `0.70`）。
2. **全卷材料预算与零循环依赖核验**：
   - `L2 原初样本` 总需 **`199` 份**（R29 突破 **`177`** + 科研 **`22`** + 配方 **`0`**），其中核心阶段对应 `半步 6~8 重` 共需 `6+10+15 = 31` 份 L2，经 `CONTENT-03` 16 份一次性 + 3 处连续采样站（`14-10`: `16.36/h`、`15-12`: `18.95/h`、`16-12`: `20.57/h`）稳定供应，**无新循环依赖**。
   - `L1 碎片` 总需 **`60` 份**（R29 `42` + 科研 `18`）。
   - `万帝黑金 (mat_v12_core_black_gold)`：核心 T3 装备打造及 P8 研究共计需求 **`59` 份**（`ch6_01` 赏 `5` + `XII-18` `gather_v12_core_black_gold` 7.5s 产 `1–2` + `v12_mob_core_legion_xianwang` 75% 产 `1–2` + `v12_boss_core_palace_emperor` 100% 产 `6–10`），来源充沛。**小缺陷锚点**：`XII-19` 声明 `gatheringIds: ['gather_v12_core_black_gold']` 但该采集动作 `reqMapId` 为 `'xii_m18_myriad_emperor_bastion'`（因 `checkV12GatheringAccess` 只校 `unlockedMaps` 不校 `currentMapId` 仍能开采，策划阶段可明确是否保留共用或增设 `XII-19` 专属采集动作）。
3. **道痕容量零余量警报（高优先级策划输入）**：
   - `VOLUME12_DAO_TRACE_MAX === 150` 已 **100% 分配完毕，无任何未分配余量**：Ch1–3（`20`）+ Ch4（`23`）+ Ch5_14-16（`38`）+ **Core XII-17~21（`35`）** + Ch7 XII-22~24（`34`） = **`150`**。
   - **因此**：`CONTENT-04` 在 `XII-17~21` 新增的 76+ 探索节点、支线、机关、隐藏或十殿亲随，**不得在未重排总表的情况下凭空追加新的 `daoTraceRewardSource`**（若产生超 150 溢出，虽可通过 `mat_v12_dao_trace_residue` 单向转化避免报错，但若需维持 150 精准门限阶梯，应保持既有核心 `35` 点道痕来源不动）。
4. **核心环境侵蚀矩阵**：基础速率 `4.8` → `5.0` → `5.4` → `5.8` → `6.2/min`。P5 `L1` 完成后 `XII-18/19` 获得 `×0.75`，叠加「镇渊滤雾印」（`×0.82`）、「净世束心带」（`×0.90`）、「幽冥归流戒」（`XII-20/21` `×0.92`），最低硬封底 **`0.55×`**；配合抗蚀（最高 `0.85`）、净蚀丹（`-40` / `-65`）与静心调息（`-15` / `600s`），在抗蚀 `0.85` 下实测最高地图 `XII-21` 最坏侵蚀流速仅 `6.2 × 0.15 × 1.0 = 0.93/min`，生存容错充裕。

---

## 8. `CONTENT-03` 运行能力复用评估（`AUDIT-01-F`）

逐项分类汇总（详表见 [`runtime-reuse-matrix.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/runtime-reuse-matrix.json)）：

| 等级 | 含义 | 对应 `CONTENT-03` 能力清单与复用边界 |
| :---: | --- | --- |
| **A** | 可直接复用 | 1. [`volume12Content03Data.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/data/volume12Content03Data.ts) 强类型只读冻表代码结构（平行仿建 `volume12Content04Data.ts`）；<br>2. 探索节点基础定时器与前置驱动（`getEffectiveMapExplorationNodes`、`startTimedExploration`、`tickExplorationTimers`）；<br>3. 主线任务保留原目标+追加新目标及不回锁兼容模式（`questSystem.ts`）；<br>4. 多阶段战斗引擎及破盾开关（[`bossPhaseEngine.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/bossPhaseEngine.ts)）。 |
| **B** | 需小范围通用化 | 1. `volume12Content03System.ts` 资产查询与分阶段开关 → 抽离独立 `c04*` 状态键与启停表；<br>2. 独立支线（`questSystem.ts` 目前硬查 `VOLUME12_C03_SIDE_QUEST_MAP`）；<br>3. 多阶段机关（现硬写 `c03PuzzleProgress`）；<br>4. 隐藏事件（`finalizeNodeCompletion` 挂钩点）；<br>5. 重复节点冷却（`c03RepeatCooldowns`）；<br>6. `settlementSourceId` 账本及延迟补领框架（建立独立 `c04SettledSources`）；<br>7. 遗物/成就/称号（`TITLE_CATALOG` 直接扩展；图鉴状态需分域扩展）；<br>8. 战斗 HUD [`getV12C03CombatHudSnapshot`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/game/systems/volume12C03CombatMech.ts)（目前仅限十凶/安澜/外围复生白名单，需泛化以兼容十殿亲随与镇守阵）；<br>9. 周期机制、有效攻击、小数叠层与开战准备快照（`volume12C03CombatMech.ts` 最适合通用化改造后驱动十殿亲随 10 套机制）。 |
| **C** | 需新增核心专用能力 | 1. `XII-18` 镇守阵联动压制与军团意识光环（及 `v12_boss_core_palace_emperor` 未破意识 +20% 开关）；<br>2. `XII-19` 十殿各自道统触发器；<br>3. `XII-20` 四层古棺分阶调查与“局部短暂断供观测”状态；<br>4. `XII-21` 意识波谱干扰与局部投影挑战机制（严守不提前触发 `XII-24`）。 |
| **D** | 不适合复用 | **外围 5 类有限复生 (R0–R4)**：按 GPT 方向核心五图不再大面积复制外围重凝，避免玩法同质化（仅个别殿如轮灭殿可独立实现特定轮回机制，不可混入 `VOLUME12_C03_REVIVAL_CLASS_MAP`）。 |

---

## 9. 核心五图真实生产依赖图（`AUDIT-01-G`）

完整有向边数据见 [`progression-dependency-graph.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/progression-dependency-graph.json)：

```mermaid
flowchart TD
  P4["P4 权能 + 十凶全清 + 祭道安澜 + ch5_03"] -->|"authority_gate + mainline_hard"| M17["XII-17 始祖沉眠门庭 (1 节点 / ch5_04)"]
  M17 -->|"mainline_hard + dao>=80"| P5["P5 核心准入权能"]
  P5 --> M18["XII-18 万帝镇守城 (ch6_01 + 遥测 L1)"]
  M18 --> M19["XII-19 黑暗石殿群 (ch6_02 + 矢谱 L1 + 镇殿仙帝)"]
  M18 --> L1["Core L1 闭环 (XII-18/19 抑蚀 ×0.75)"]
  M19 --> L1
  L1 -->|"authority_gate + dao>=90"| P6["P6 复活研究权能"]
  P6 --> M20["XII-20 沉眠之庭 (ch6_03 + 古棺剖解 +15% revival)"]
  M20 --> M21["XII-21 意识深渊 (ch6_04 + 双极互证 L2)"]
  H01["可选: 古地府 XII-H01~H04 (revival +40% / 归流戒)"] -.->|"optional_acceleration (零硬锁)"| P6
  M21 -->|"research(75/20/60) + dao>=103"| P7["P7 核心断脉权能 & XII-22 黑暗祭坛外围"]
  P7 --> CH605["ch6_05 断脉定标 (解锁断脉裂穹印, 不卡 XII-22)"]
  L2S["C03 L2 供给 (16 一次性 + 3 采样站)"] -.->|"resource_dependency"| M21
```

**已核实五项底层安全不变量**：
1. 古地府（`XII-H01..H04`）完全不阻塞 `P6`/`P7`/`XII-22`；
2. 核心五图支持随时自由往返外围、缓冲地带及古地府；
3. 不存在任何 L2 / 黑金资源循环死锁；
4. `CONTENT-04` 无法提前触发真结局（缺 `P8/P9/P10`、十祖、`XII-24` 4 本源节点）；
5. 无法在 `XII-19`/`XII-20` 永久终结十大始祖或破坏祭坛本源。

---

## 10. 核心五图当前内容评级与缺口诊断（`AUDIT-01-H`）

对照 [`content-gap-matrix.json`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/content-gap-matrix.json) 与 GPT 初步规划目标（共 `86` 节点：`12 / 16 / 24 / 16 / 18`）：

| 地图 | 现行评级 | 现有内容（节点/任务/怪/研究） | 对照 86 目标缺口 | 主要内容缺口与建议定位 |
| --- | :---: | --- | ---: | :--- |
| `XII-17 始祖沉眠门庭` | **D** | `1` 节点 / `1` 主线 / `0` 怪 / `0` 证据 | `1 → 12`（差 `+11`） | 极度单薄，仅 2 秒过门点击；缺少核心秩序揭示、门庭守卫/验证机制与「三重秩序验证」机关，且当前 `regionGroup` 尚挂在 `buffer` 篇须理顺叙事交接 |
| `XII-18 万帝镇守城` | **C** | `2` 节点 / `1` 主线 / `1` 普通怪 / `L1` 遥测 | `2 → 16`（差 `+14`） | 有基础采矿、2 节点与 1 普通怪，但缺镇守阵地战、黑暗帝军精英/Boss、支线/隐藏/重复资源回收，以及光环机制实装 |
| `XII-19 黑暗石殿群` | **C** | `2` 节点 / `1` 主线 / `1` Boss / `L1` 矢谱 | `2 → 24`（差 `+22`） | **全盘核心最大落差**：名义「十殿」但无 10 位独立亲随，仅 `v12_boss_core_palace_emperor` 单体白板 Boss（+20% 标签未实装）；须补齐 10 殿独立探索与差异化 Boss/亲随战 |
| `XII-20 始祖沉眠之庭` | **C** | `2` 节点 / `1` 主线 / `0` 怪 / 2 复活源 | `2 → 16`（差 `+14`） | 有复活回路与深剖 2 节点支撑主线逻辑，但 `0` 战斗、`0` 古棺四层渐进交互与短暂断供观测机制，玩法呈现仍偏“纯读条点节点” |
| `XII-21 高原意识深渊` | **C** | `3` 节点 / `2` 主线 / `0` 怪 / 2 深渊源 | `3 → 18`（差 `+15`） | 承担核心深层互证、断脉定标与 85% 意识研究，是 P6→P7 核心门闩，但零敌对意识体/局部投影挑战及深渊环境波动交互玩法 |
| **合计** | **1 D + 4 C** | **`10` 节点 / `6` 主线 / `2` 怪 / 全部支线·机关·隐藏·重复 = `0`** | **`10 → 86`（差 `+76`）** | 外围已达 `7 A`（90 节点），核心五图仍停留在早期的骨架期（10 节点、2 怪），急需 GPT 冻结细节 |

---

## 11. 生产 ID 冲突与保留红线清单

后续 `CONTENT-04` 详细设计与编码阶段必须严格保留，**严禁改名、覆盖、重定义或删改**：
1. **现有 10 探索节点 ID**（`node_v12_m17_*` ~ `node_v12_m21_*`）、**6 主线任务 ID**（`q_v12_ch5_04_slumber_gate`、`q_v12_ch6_01..05`）、**4 核心实证 ID**（`ev_core_*`）及其全部 `plotFlags`（`flag_v12_core_l1_*`、`l2_*`、`l3_*`、`flag_v12_revival_*`、`flag_v12_ch6_*`）。
2. **现有 2 核心怪物 ID**（`v12_mob_core_legion_xianwang`、`v12_boss_core_palace_emperor`）与 1 核心采集 ID（`gather_v12_core_black_gold`）。
3. **十祖本体与终局命名空间隔离**：`v12_boss_ancestor_01..10` 与 `ancestorsTracker`（专属 `XII-23`）、`endgameBossData.ts` 的 `JIDAO_TIER`、`VOLUME12_C03_*`（90 外围节点/108 账本/14 遗物/3 成就/2 称号）及 `Schema 9` / `REALMS.length === 30` / `P0–P10`。

---

## 12. 需 GPT 裁决的核心设计事项（供策划定稿）

为避免实施阶段出现语义冲突或数值越界，提请 GPT 在 `CONTENT-04-DESIGN` / `FROZEN-CONFIG` 阶段明确裁决以下 8 组事项：

1. **PEND-C04-01（XII-19 十殿亲随与现有 `v12_boss_core_palace_emperor` 关系）**：
   - 保留 `v12_boss_core_palace_emperor` 为「十殿统帅（P5→P6 门卫）」并**新增 10 位独立石殿亲随 Boss**（例如 `Lv346–Lv354`，HP `1.2e27–1.1e28`），还是调整主线 `q_v12_ch6_02` 击杀要求与 `20% 未破意识增幅` 机制？
2. **PEND-C04-02（86 节点初步体量及分类分配冻结）**：
   - 确认 `XII-17(12) / XII-18(16) / XII-19(24) / XII-20(16) / XII-21(18)` 的主线（含 10 既有节点）、支线、机关、隐藏、重复具体数量及探索耗时/冷却周期。
   - 建议审查微调参考：`XII-17` 仅作为入关序章节点多为 `8–10` 即可，多出配额可倾注于 `XII-20` 或 `XII-21` 的研究/深渊玩法；由 GPT 最终定夺。
3. **PEND-C04-03（第三研究轨道术语收敛）**：
   - 明确「净蚀链研究」在生产环境下直接并入既有的 `primordial`（原初本质研究）/`coreProgression.envSuppressionActive`，不新增第四条 `%` 进度条，且不突破现有三轨 `100%` 与 `P7 (75/20/60)` / `P9 (75)` / `P10 (90)` 门槛。
4. **PEND-C04-04（核心五图自然研究增量分配）**：
   - 是否允许在核心五图追加极少量可选自然研究加值（需严格不越过各自留给 `XII-22~24` 的 `100%` 余量：意识在 `XII-21` 最多仅留 `5%~15%` 空间且绝不能提前完成 `flag_v12_consciousness_interference_blocked`），还是新增节点只产出 `ev_core_*` 质证证据与研究材料，保持既有百分比配比完全冻结？
5. **PEND-C04-05（道痕 150 已满下的节点奖励预算）**：
   - 明确核心五图新增 76 个节点**不新增 `daoTrace` 点数**（维持全卷 `150` 及核心 `35` 分配），改以一次性铜钱、万帝黑金、`L1`、净蚀丹药及核心有限量 `L2` 样本为冻结经济预算，严防提前爆表进入溢出或破坏 P5–P10 步长。
6. **PEND-C04-06（核心专属战斗与探索新机制规格）**：
   - 冻结 `XII-17` 三重秩序验证题库、`XII-18` 镇守阵/帝军联动削弱（及「军团意识光环」数值化）、`XII-19` 十殿亲随 10 套机制参数、`XII-20` 四层古棺研究+局部短暂断供观测状态、以及 `XII-21` 高原意识局部投影 Boss/环境波动参数。
7. **PEND-C04-07（`gather_v12_core_black_gold` 与重复产出平衡）**：
   - 明确 `XII-19` 是继续复用 `XII-18` 的 `gather_v12_core_black_gold` 还是各自独立；以及 `XII-18~21` 是否增设新的低频 L2 或高阶材料重复回收点（不得冲击 `199` 需求模型或贬值 C03 三处采样站）。
8. **PEND-C04-08（UI 入口补全与核心收藏体系范围）**：
   - 是否在 [`Volume12View.tsx`](file:///home/antigravity/deppinthesky128/wdcs-guaji/src/components/Volume12View.tsx) 增设 `XII-17 ~ XII-21` 直达快捷卡片与核心研究面板细节，以及 `CONTENT-04` 是否继续配置独立支线遗物/成就/零属性纪念称号。

---

## 13. 建议后续实施工作包路线（参考，待 GPT 冻结启动）

1. **Stage XII-CONTENT-04-FROZEN-CONFIG-01**：GPT 完成上述 8 组事项裁决，产出核心五图 R1 级冻结 JSON 资产（不触源码）。
2. **Stage XII-CONTENT-04-IMPL-0**：建立 `volume12Content04Data.ts`、`volume12Content04System.ts`、通用化支线/机关/重复/账本接口、Schema 9 安全 `c04*` 状态字段，预注册新增怪物（如十殿亲随）并严格隔离至对应 IMPL 阶段激活。
3. **Stage XII-CONTENT-04-IMPL-A**：落地 `XII-17 ~ XII-21` 全部探索节点、6 主线扩展目标、独立支线、机关题库、隐藏事件、重复探索与探索期 UI 接线（战斗核心暂保持隔离）。
4. **Stage XII-CONTENT-04-IMPL-B**：落地 `XII-18` 镇守阵联动、`XII-19` 十殿亲随 10 套差异化战斗机制、`XII-20` 古棺干扰观测、`XII-21` 意识局部投影与通用化战斗机制 HUD。
5. **Stage XII-CONTENT-04-IMPL-C & FINAL**：全量经济预算、核心收藏/称号（若批复）、核心完整游玩链路验证、老档不回锁与 `XII-22~24`（`CONTENT-05`）边界只读集中验收。

---

> **审查交付声明**：当前分支 [`audit/xii-content-04-baseline-01`](file:///home/antigravity/deppinthesky128/wdcs-guaji) 已严格核验仅新增本报告与 [`docs/design/volume12/content04/baseline/`](file:///home/antigravity/deppinthesky128/wdcs-guaji/docs/design/volume12/content04/baseline/map-production-inventory.json) 下 8 份机器可读审查 JSON，未修改任何生产源码、既有冻结配置、历史测试或 `main` 分支。停止于 `AUDIT-01` 交付节点，等待 GPT 审查并冻结 `CONTENT-04` 正式设计参数。
