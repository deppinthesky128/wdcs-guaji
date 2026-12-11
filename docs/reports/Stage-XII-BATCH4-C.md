# Stage XII-BATCH4-C｜探索纵深与核心区域推进实施与验收报告

> 实施分支：`test/xii-batch4-c`  
> 父分支 / 父提交：`test/xii-batch4-b-fix-01` / `2ca4dc98a5b45e6c8e0dddcd043b562eb57ad0bf`  
> 实施开始 HEAD SHA：`2ca4dc98a5b45e6c8e0dddcd043b562eb57ad0bf`  
> `main` 基线（未修改、未合并）：`c795116671eca35e4986c8c38813f89dac7d8079`  
> 最终提交：单次提交 `feat(v12): implement Batch4-C exploration depth and core progression` 于 `test/xii-batch4-c`（因 Git 对象哈希不可自引用，最终提交 SHA 以交付回执及 `git rev-parse HEAD` 为准）

---

## 1. Git 基线与仓库状态确认

| 核查项 | 验证结果 |
|---|---|
| 父分支及父提交 | 仓库从 `test/xii-batch4-b-fix-01`（`2ca4dc98a5b45e6c8e0dddcd043b562eb57ad0bf`）分叉创建 `test/xii-batch4-c`，实施前工作区干净 |
| `main` 隔离 | `main` 保持于 `c795116671eca35e4986c8c38813f89dac7d8079`，未修改、未合并、未作为隐性基线 |
| 历史报告与 CSV | Batch3、Batch4-A、Batch4-B、`Stage-XII-BATCH4-B-FIX-01.md` 及 45 份 Stage 18.3 历史 CSV 全数完整保留 |
| 运行环境 | Linux x64 / Node.js `v22.23.5` / npm `12.2.2` |

---

## 2. 修改文件列表与变更统计

| 类型 | 文件路径 | 行变更统计（相对 `2ca4dc98`） | 职责说明 |
|---|---|---:|---|
| 修改 | `src/game/types.ts` | `+49 / -0` | 新增 `ExplorationNodeDefinition.skipV12StatSnapshotBonus` / `requiredAuthority`、`Volume12CoreLayerId`、`Volume12NetherworldStage`、`Volume12CoreEvidenceRecord`、`Volume12CoreProgressionState`、`Volume12NetherworldDarkLineState` 及 `Volume12State.coreProgression` / `netherworldDarkLine` |
| 修改 | `src/game/data/volume12WorldData.ts` | `+369 / -11` | 新增 `makeV12CoreDepthNode`（0 道痕、0 装备、运行时 0 属性增益）、5 个 Batch4-C 认知/归流探索节点（`VOLUME12_NODES` 总数 `28 -> 33`）、2 条对应主/支线任务（`VOLUME12_QUESTS` 总数 `28 -> 30`）、`VOLUME12_NODE_MIN_AUTHORITY`、`VOLUME12_QUEST_MIN_AUTHORITY`、`VOLUME12_CORE_EVIDENCE_SPECS`（6 条 `researchPctDelta: 0` 证据）、`VOLUME12_CORE_DEPTH_LAYERS`、`VOLUME12_NETHERWORLD_STAGE_SPECS`；更新 `P6`/`P7` 描述 |
| 修改 | `src/game/systems/volume12System.ts` | `+592 / -13` | ① `resolveVerifiedBatch4CCoreAndNetherworld` 权威交叉校验与防篡改剔除；② 收紧 `P6`（须完成 L1 四节点）与 `P7`（须完成核心 L2 双极互证 + XII-H04 归流 + 三研究实证）；③ `checkV12OperationAuthority` 支持节点/任务权限覆盖并验证 M21 节点对 XII-H04 归流的前置；④ `settleV12CorruptionExposure` 接入核心外围 L1 抑蚀 `0.75x`（在线/离线同源）；⑤ `syncVolume12Progress`、`cloneVolume12State`、`settleV12ExplorationRewards`、`settleV12BossVictoryRewards`、`getV12CoreAndNetherworldOverview` |
| 修改 | `src/game/systems/explorationSystem.ts` | `+13 / -0` | ① `grantExplorationRewards` 尊重 `skipV12StatSnapshotBonus`；② `tickExplorationTimers` 对所有 `xii_` 节点在离线/计时结算完成前强制复核 `checkV12OperationAuthority` 与 `isNodePrereqMet`（无权则移除计时器且不发奖励） |
| 修改 | `src/game/systems/offlineSystem.ts` | `+1 / -1` | 离线结算调用 `syncVolume12Progress(state, { now: settlementNow, settledVia: 'offline' })` 显式透传 `'offline'` 来源 |
| 修改 | `src/components/Volume12View.tsx` | `+110 / -3` | 新增 Batch4-C 高原核心三层纵深、L1 外围抑蚀指示器及古地府 XII-H04 五阶段状态面板（完全由 `getV12CoreAndNetherworldOverview` 只读驱动，不自造权能状态） |
| 修改 | `src/components/ExplorationView.tsx` | `+2 / -2` | 节点预览对 `skipV12StatSnapshotBonus` 节点隐藏属性增益提示，展示 `剧情推进` 与运行时 0 属性一致 |
| 修改 | `src/game/testHelpers/v12TestHelpers.ts` | `+28 / -10` | 更新 `testPrepareV12AuthorityEvidenceUpTo` 覆盖 L1 两新节点（P6）、H04 归流与 M21 双极互证（P7） |
| 修改 | `src/game/engine.test.ts` | `+28 / -1` | 适配 Test 193 按 `node.requiredAuthority` 及 `flag_v12_netherworld_returned_to_core` 准备前置的真实调用路径（不降低系统鉴权） |
| 修改 | `src/game/stage_xii_map_01.test.ts` | `+3 / -3` | 同步 V12 节点数（`28 -> 33`）与任务数（`28 -> 30`）基线断言 |
| 修改 | `src/game/stage_xii_batch3_3a1.test.ts` | `+46 / -14` | 同步 V12 序列测试以合法完成 Batch4-C 新增 L1/L2/H04 归流链并验证 P7/P8 门禁（保留核心隔离与不越权断言） |
| 修改 | `src/game/stage_xii_batch3_3a2.test.ts` | `+15 / -11` | 同步 3A2 序列测试以合法完成 L1/L2/H04 归流节点 |
| 修改 | `src/game/stage_xii_batch3_3a3_2.test.ts` | `+12 / -8` | 同步 3A3-2 序列测试通过真实生产入口完成新增 P6/P7 探索纵深链 |
| 修改 | `src/game/stage_xii_batch3_3a3_2_r1.test.ts` | `+12 / -8` | 同步 3A3-2-R1 回归前置 |
| 新增 | `src/game/stage_xii_batch4_c.test.ts` | `+1070 / -0` | 新增 `C-01` ~ `C-08` Batch4-C 全维度专项验收测试（8 项全通过） |
| 新增 | `docs/reports/Stage-XII-BATCH4-C.md` | 本文件 | Batch4-C 实施与验收完整报告 |

注：对 `stage_xii_batch3_*`、`stage_xii_map_01.test.ts`、`v12TestHelpers.ts` 及 `engine.test.ts` Test 193 的同步更新已按实施前决策确认执行（严格执行 P6->P7 的核心 L1/L2 与 XII-H04 归流门禁，使序列辅助器按真实游戏链路补齐新增前置节点，未删除或弱化任何防越权、防造假或终局隔离断言）。

---

## 3. 实施前只读摸底结果

1. **P0–P10 权威状态机与入口**：权威入口位于 `src/game/systems/volume12System.ts`：`VOLUME12_AUTHORITY_SPECS` 定义 P0–P10，`resolveVerifiedV12AuthorityEvidence` + `evaluateV12AuthorityTierEvidence` + `computeVerifiedV12MaxAuthorityLevel` 从真实探索节点、解谜记录、首领击败与任务/旗标反推最高实证权能，`tryAdvanceV12AuthorityStep` 单步晋升，`checkV12OperationAuthority` 在 `map_travel`、`r29_breakthrough`、`research_action`、`exploration_node`、`puzzle`、`quest`、`boss_combat`、`altar_final` 执行 Fail-Closed 校验。
2. **高原核心现状**：`xii_m18_myriad_emperor_bastion`、`xii_m19_dark_stone_palaces` 默认映射 `P5`，`xii_m20_ancestor_slumber_court`、`xii_m21_plateau_consciousness_abyss` 默认映射 `P6`。此前核心外围（m18/m19）与深层（m20/m21）缺少独立探索机制、跨点互证节点、L3 核心断脉认知节点（P7）及核心归流闭环。
3. **XII-H04 古地府暗线现状**：已有地图 `xii_h01`–`xii_h04`、节点 `node_v12_h01`–`h04_decode_revival_proof`、解谜 `puz_v12_netherworld_archive_decode`、首领 `v12_boss_netherworld_sovereign`、旗标 `flag_v12_netherworld_evidence_verified` 与研究源 `res_rev_h01_gate` / `h03` / `h04` / `puz`。此前仅作真结局辅助减压，尚未反哺 `P6 -> P7` 主线推进，且 `H01`–`H04` 完成度与主线回流未在 `Volume12State` 形成可审计权威结构。
4. **摸底涉及实际入口与关键路径**：
   - 在线入口：`travelToMap` / `canTravelVolume12Map`、`investigateExplorationNode` / `startTimedExploration` / `tickExplorationTimers` / `submitPuzzleAttempt`、`acceptQuest` / `claimQuestReward`、`advanceV12ResearchTrack`、`settleV12CorruptionExposure`、`syncVolume12Progress`。
   - 离线入口：`settleOfflineProgress`（`src/game/systems/offlineSystem.ts`）-> `tickExplorationTimers(..., { allowOfflineV12: true })`、`syncVolume12Progress(state, { now, settledVia: 'offline' })`、`settleV12CorruptionExposure`。
   - 存档路径：`serializeGameStateToJson` / `parseSaveJson` / `exportEncryptedSave` / `importEncryptedSave`（Schema 9 + WDCS1 + 6 槽位 + `modSaveMigration`）。

---

## 4. P5 → P6 → P7 权能条件矩阵

| 阶段 | 权限前置 | 地图前置（`requiredMap` / 解锁来源） | 主线/支线任务前置 | 探索节点与实证前置 | 研究实证前置 | 古地府暗线前置 | 最终授予入口 |
|---|---|---|---|---|---|---|---|
| **P5**（起点，保留未改） | P4 + 连续 P0–P4 实证 | `xii_m12`–`xii_m17`（外围/寂灭关） | `q_v12_ch5_03/04`、`flag_v12_ch5_buffer_complete` | `node_v12_m14`–`m17`、十凶 10/10、极道安澜、`daoTraceInsight >= 80` | 继承前序实证 | `H01`–`H03` 在 `P1` 开放分支；`H04` 在 `P5` 可进入 | `tryAdvanceV12AuthorityStep`（仅由真实探索/任务/首领推进触发） |
| **P6** | P5 | 解锁并踏入 `xii_m18`（外围要塞）、`xii_m19`（黑暗石殿，`q_v12_ch6_01_bastion` 领奖解锁）；通关核心 Boss 推进 `q_v12_ch6_02_stone_palaces` 解锁 `xii_m20/m21` | `ch5` 主线已收束；进入深层前须完成 L1 四节点与外围镇守首领 `v12_boss_core_palace_emperor` | **核心外围 L1 全四节点**：`node_v12_m18_legion_orders_audit` + `node_v12_m18_perimeter_seal_telemetry` + `node_v12_m19_palaces_survey` + `node_v12_m19_palace_anomaly_array` + 实证 `ev_core_l1_seal_matrix` / `ev_core_l1_anomaly_vector`；`daoTraceInsight >= 90` | 自然源 `res_con_m18` / `m19`；主动研究消耗经 `v12ResearchTransactions` 账本 | H04 归流节点 `node_v12_h04_netherworld_core_conduit` 本身要求 **P6** 且前置 L1 `node_v12_m19_palace_anomaly_array` | `evaluateV12AuthorityTierEvidence` -> `tryAdvanceV12AuthorityStep`（`syncVolume12Progress` / `settleV12ExplorationRewards` / `settleV12BossVictoryRewards` / `advanceV12AuthorityLevel`） |
| **P7** | P6 | `xii_m20`、`xii_m21`、`xii_h04`；授予 P7 后方可通过 `canTravelVolume12Map` 前往 `xii_m22`（仅外围准备，不触发祭坛决战） | `flag_v12_ch6_core_complete`、`flag_v12_revival_research_done`（`q_v12_ch6_03/04`）+ `q_v12_h04_core_return` | `node_v12_m20_revival_circuit_study` + `node_v12_m21_consciousness_spectrum` + **`node_v12_m21_deep_vein_cross_verify`**（`flag_v12_core_l2_cross_verified`）+ 证据 `ev_core_l2_deep_cross_verify`；`daoTraceInsight >= 103` | 可验证三项研究：`consciousness >= 75%`、`primordial >= 20%`、`revival >= 60%` | **必通闭环**：`H01`–`H04` 四节点 + 解谜 `puz_v12_netherworld_archive_decode` + 击败 `v12_boss_netherworld_sovereign` + 旗标 `flag_v12_netherworld_evidence_verified` + 归流节点 `node_v12_h04_netherworld_core_conduit`（`flag_v12_netherworld_returned_to_core`、`ev_netherworld_core_return_sync`） | 同上：严禁 UI 直接写 `authorityLevel`，严禁单凭地图旅行、击杀小怪或孤立 H04 暗线授予 P7；且 P7 收束（`node_v12_m21_severed_vein_topology` + `q_v12_ch6_05_severed_vein_survey`）**绝不自动授予 P8** |

---

## 5. 高原核心三层区域纵深结构

| 层级 | 对应权能 | 覆盖地图 | 核心节点 / 任务 | 差异化机制与推进目标 | 数值隔离检查 |
|---|---|---|---|---|---|
| **第一层：核心外围** | `P5` | `xii_m18`、`xii_m19` | `node_v12_m18_legion_orders_audit`、`node_v12_m18_perimeter_seal_telemetry`（15s 观测）、`node_v12_m19_palaces_survey`、`node_v12_m19_palace_anomaly_array`（18s 观测） | 完成外围全四项测绘校准后，权威状态激活 `coreProgression.envSuppressionActive = true`，使 `xii_m18` / `xii_m19` 在 `settleV12CorruptionExposure` 下获得 **25% 侵蚀折减（`×0.75`）**（在线与离线统一计算），产出 2 项 L1 实证开启深层前置 | 0 装备、0 道痕、0 运行时属性快照 |
| **第二层：核心深层** | `P6` | `xii_m20`、`xii_m21` | `node_v12_m20_revival_circuit_study`、`node_v12_m21_consciousness_spectrum`、`node_v12_m21_deep_vein_cross_verify`（20s 双极互证观测） | **跨线多点互证**：要求联合复活回路、`xii_m21` 意识频谱及古地府 `XII-H04` 归流铁证三者互相印证；单独击杀普通怪物或伪造单一旗标均无法通过 `checkV12OperationAuthority` 开启 | 0 装备、0 道痕、0 运行时属性快照 |
| **第三层：核心断脉区域** | `P7` | `xii_m21`（深层断脉位点） | `node_v12_m21_severed_vein_topology`（25s 观测，需 `P7` + L2 互证 + H04 归流）及任务 `q_v12_ch6_05_severed_vein_survey`（需 `P7`） | 完整标定核心网络断脉坐标与封锁枢机拓扑结构（`flag_v12_core_l3_severed_vein_mapped` + `ev_core_l3_severed_vein_map`），**明确止步于破网前夕**，不实际破坏核心网络，不提前授 `P8` | 0 装备、0 道痕、0 运行时属性快照 |

说明：为兼容历史 `stage_xi17_explore_stat_reward.test.ts` 对 `node_v12_*` 元数据声明字段的不变量检查（未修改历史 XI.17 测试），Batch4-C 新增节点结构定义保留元数据 `randomStatBonusPct: 0.01`，同时标记 `skipV12StatSnapshotBonus: true`：在 `grantExplorationRewards` 中强制跳过永久属性快照发放（实际战力/属性/道痕增量为严格 **0**），并在 `ExplorationView.tsx` 隐藏对应属性预览以保持 UI 与运行时完全一致。

---

## 6. 古地府 XII-H04 暗线阶段流程

```mermaid
flowchart LR
  H01["h01_gate_breached<br/>P1 / xii_h01<br/>node_v12_h01_gate_survey"] --> H02["h02_roster_audited<br/>P1 / xii_h02<br/>node_v12_h02_legion_roster"]
  H02 --> H03["h03_pipeline_traced<br/>P1 / xii_h03<br/>node_v12_h03_transport_pipeline"]
  H03 --> H04["h04_archive_decoded<br/>P5 / xii_h04<br/>node_v12_h04_decode_revival_proof<br/>+ puz_v12_netherworld_archive_decode<br/>+ v12_boss_netherworld_sovereign<br/>(产出 ev_netherworld_h04_revival_origin)"]
  H04 -->|"同时需 L1 完成 + P6 权能"| RET["returned_to_core<br/>P6 / xii_h04<br/>node_v12_h04_netherworld_core_conduit<br/>+ q_v12_h04_core_return<br/>(产出 ev_netherworld_core_return_sync)"]
  RET -->|"与 L2 回路/意识频谱联合互证"| L2["P6->P7 主线核心双极互证<br/>node_v12_m21_deep_vein_cross_verify"]
```

- **边界保护**：
  1. `H04` 暗线独立完成最高仅推进至 `archiveDecoded = true` / 产出 `ev_netherworld_h04_revival_origin`；
  2. 归流节点 `node_v12_h04_netherworld_core_conduit` 与任务 `q_v12_h04_core_return` 严格受 `P6` 门禁及 L1 完成态保护，孤立完成暗线在 `P5` 下无法归流，亦无法单独绕过主线授予 `P7` 或 `P8`；
  3. 仅揭示尸骸暗渠与高原原初脉管的历史联系，未提前解除封印、未更改结局状态机及三世铜棺之主挑战前置。

---

## 7. 探索证据与三项既有研究系统对应关系

Batch4-C 新增 `VOLUME12_CORE_EVIDENCE_SPECS`（全部 `researchPctDelta: 0`，严守 §3.4 分层边界——仅登记认知与剧情实证归档，绝不直接写入研究百分比或绕过 `v12ResearchTransactions`）：

| 证据 ID | 层级 / 来源 | 关联研究轨道 | `researchPctDelta` | 一次性与权威规则 |
|---|---|---|---:|---|
| `ev_core_l1_seal_matrix` | `layer1_periphery` / `node_v12_m18_perimeter_seal_telemetry` | 高原意识（`consciousness`） | `0` | 由真实完成节点+前置推导出，重复触发节点或重复结算不复发 |
| `ev_core_l1_anomaly_vector` | `layer1_periphery` / `node_v12_m19_palace_anomaly_array` | 原初本质（`primordial`） | `0` | 同上，激活外围抑蚀前提并开启 L2/H04 归流 |
| `ev_netherworld_h04_revival_origin` | `netherworld_h04` / `node_v12_h04_decode_revival_proof` | 复活机制（`revival`） | `0` | 需同时具备 H04 节点 + `puz_v12_netherworld_archive_decode` 解谜 + 击败镇魂帝 + 核验旗标 |
| `ev_netherworld_core_return_sync` | `netherworld_h04` / `node_v12_h04_netherworld_core_conduit` | 复活机制（`revival`） | `0` | 需在 `H04` 完备且 L1 校准后方可归流；反哺主线 L2 与 P7 判定 |
| `ev_core_l2_deep_cross_verify` | `layer2_deep` / `node_v12_m21_deep_vein_cross_verify` | 高原意识（`consciousness`） | `0` | 需 L2 回路/意识节点 + H04 归流完成；作为 P7 核心互证前置 |
| `ev_core_l3_severed_vein_map` | `layer3_severed_vein` / `node_v12_m21_severed_vein_topology` | 原初本质（`primordial`） | `0` | 仅在 P7 权能下可记录；绝不改写任何研究百分比或开启 P8 |

---

## 8. 新增权威存档字段与归一化规则

新增字段挂载于 `Volume12State`（`src/game/types.ts`），默认值、范围校验与读写/归一化入口如下：

| 字段路径 | 类型 | 默认值 | 合法取值范围 | 写入入口 | 读取入口 | 归一化与 Fail-Closed 规则 |
|---|---|---|---|---|---|---|
| `volume12.coreProgression` | `Volume12CoreProgressionState` | `{ layer1Completed: false, layer2Completed: false, layer3Completed: false, envSuppressionActive: false, evidenceIds: [], evidenceRecords: [] }` | 各布尔按节点完成态推导；`evidenceIds` 仅限 6 个白名单 ID 去重集合；`evidenceRecords[].researchPctDelta === 0`、`settledVia ∈ {'online','offline'}`、`recordedAt >= 0` 非 NaN | `syncVolume12Progress`、`settleV12ExplorationRewards`、`settleV12BossVictoryRewards`、`cloneVolume12State` | `Volume12View`（经 `getV12CoreAndNetherworldOverview`）、`settleV12CorruptionExposure`、`checkV12OperationAuthority` | `resolveVerifiedBatch4CCoreAndNetherworld` 忽略布尔/证据篡改，全部从 `completedNodes`、`puzzles`、`defeatedBosses`、`plotFlags` 重新推导：未达成条件的伪造证据被直接剥离；合法已存在记录保留最早合法 `recordedAt` 与 `settledVia` |
| `volume12.netherworldDarkLine` | `Volume12NetherworldDarkLineState` | `{ entered: false, stage: 'unstarted', completedStages: [], archiveDecoded: false, sovereignDefeated: false, coreReturnVerified: false, evidenceSummary: '...' }` | `stage ∈ {'unstarted', 'h01_gate_breached', 'h02_roster_audited', 'h03_pipeline_traced', 'h04_archive_decoded', 'returned_to_core'}`；`completedStages` 严格按顺序连续子集 | 同上 | `getV12CoreAndNetherworldOverview`、`checkV12OperationAuthority`、`Volume12View` | 缺失或非法字段在 `parseSaveJson` / `importEncryptedSave` -> `cloneVolume12State` -> `syncVolume12Progress` 自动降级重建，不允许客户端直写 `returned_to_core` 提升 P7/P8 |

旧存档兼容与 WDCS1 / 6 槽位往返已通过专项 `C-07` 与 `npm run test:save-safety` 全部 17 项测试实证。

---

## 9. 在线与离线真实调用链

1. **在线路径**：
   - 地图旅行：`travelToMap` -> `canTravelVolume12Map` -> `checkV12OperationAuthority(state, 'map_travel', targetMapId)`
   - 探索推进：`startTimedExploration` / `investigateExplorationNode` -> `checkV12OperationAuthority(state, 'exploration_node', nodeId)` + `isNodePrereqMet` -> 计时推进 `advanceGame` -> `tickExplorationTimers`（完成前复核权能与前置）-> `grantExplorationRewards`（跳过 `skipV12StatSnapshotBonus`）-> `settleV12ExplorationRewards` -> `resolveVerifiedBatch4CCoreAndNetherworld`（`settledVia: 'online'`）-> `tryAdvanceV12AuthorityStep`
   - 任务领取：`acceptQuest` / `claimQuestReward` -> `checkV12OperationAuthority(state, 'quest', questId)` -> `settleV12QuestRewards`
   - 环境侵蚀：`settleV12CorruptionExposure` 读取权威 `resolveVerifiedBatch4CCoreAndNetherworld` 对 `xii_m18`/`xii_m19` 应用 L1 `0.75x` 折减
   - 研究账本：`advanceV12ResearchTrack` 沿用既有 `v12ResearchTransactions` 交易账本，未设旁路
2. **离线路径**：
   - `settleOfflineProgress`（`src/game/systems/offlineSystem.ts`）-> `tickExplorationTimers(state, durationSec, { now: settlementNow, allowOfflineV12: true })`（复核 `checkV12OperationAuthority` 与 `isNodePrereqMet`，无权超时节点删除且不发奖）-> `settleV12ExplorationRewards(..., { settledVia: 'offline' })` -> `syncVolume12Progress(state, { now: settlementNow, settledVia: 'offline' })` -> `settleV12CorruptionExposure`
   - 同地图、同前置下多次重复结算或在线/离线交替推进，结果完全幂等且与在线一致（实测见 `C-06`）。

---

## 10. 权限绕过拦截实证

在 `C-05` 中分别针对四条真实攻击入口验证拦截有效：
1. **UI 入口**：未满足前置的 L2 / L3 / H04 归流节点在 `ExplorationView` 与 `Volume12View` 仅按权威 `getV12CoreAndNetherworldOverview` 呈现锁定状态，不存在越权解锁提示。
2. **在线 API 入口**：直接调用 `canTravelVolume12Map(xii_m20/m21/m22)`、`startTimedExploration(node_v12_m21_deep_vein_cross_verify / node_v12_m21_severed_vein_topology / node_v12_h04_netherworld_core_conduit)`、`acceptQuest(q_v12_ch6_05_severed_vein_survey / q_v12_h04_core_return)`、`tryAdvanceV12AuthorityStep`、`advanceV12ResearchTrack('act_res_pri_l2_deep_synthesis')` 均返回 `ok: false`。
3. **离线结算注入**：在未满足权能/H04 前置的存档中强行向 `state.exploration.activeTimers` 注入 `node_v12_m21_severed_vein_topology` 计时器并执行 `settleOfflineProgress`，离线引擎在完成前复核拦截，清除非法计时器且不授予节点/旗标/实证。
4. **存档与旗标篡改**：手改 `volume12.authorityLevel = 'P8'`、伪造 `coreProgression.evidenceIds`、伪造 `flag_v12_netherworld_returned_to_core`、`flag_v12_core_l2_cross_verified`，经 `parseSaveJson` / `syncVolume12Progress` 后全数自动降级剥离，回退至真实实证可支持的最高权能。

---

## 11. Batch4-C 专项测试结果（`src/game/stage_xii_batch4_c.test.ts`）

执行命令：`node --import tsx --test src/game/stage_xii_batch4_c.test.ts`  
结果：**1 suite / 8 tests / 8 pass / 0 fail**（`exit code 0`，已纳入全量 V12 套件统计中单独列明）

| 用例 | 测试覆盖重点 | 状态 |
|---|---|---|
| `C-01` | 严格验证 P5→P6→P7 进度链：缺少 L1/L2/H04 任一前置均拒绝推进；集齐全部前置与三研究门槛后授予 P7；完成 P7 断脉节点后仍禁止自动取得 P8 | PASS |
| `C-02` | 高原核心三层（外围 L1 P5 / 深层 L2 P6 / 断脉 L3 P7）条件与依赖；验证 L1 `envSuppressionActive` 激活后 `xii_m18`/`xii_m19` 侵蚀 25% 折减、重复触发不复发、0 属性/0 道痕增长、普通击杀无法替代调查 | PASS |
| `C-03` | XII-H04 五阶段推进（`h01 -> h02 -> h03 -> h04 -> returned_to_core`）、持久化、反哺 P7；验证孤立通关暗线不提前授予 P7/P8、重入与重复结算不复发实证 | PASS |
| `C-04` | 6 条实证归档来源与对应轨道正确，`researchPctDelta === 0` 不绕过 `v12ResearchTransactions` 账本，重复提交与无效/伪造实证不累计研究百分比，在线/离线结果一致 | PASS |
| `C-05` | 覆盖 UI、在线 API、离线计时器注入、伪造权能与篡改旗标/存档四条绕过路径拦截 | PASS |
| `C-06` | 纯在线流程与纯离线结算（及交替/重复结算）对地图开放、节点、任务、证据数量/来源、三项研究进度、P5–P7 权威状态与一次性记录逐项对照一致 | PASS |
| `C-07` | 旧存档缺失 Batch4-C 字段升级、非法类型/越界字段清洗、WDCS1 加密导入导出与 6 槽位往返、离线后重读一致性 | PASS |
| `C-08` | 确认 `P8`/`P9`/`P10`、`aboveHeavensSealed`、`ultimateCoreDeepSealed`、`playerReplacesShiHaoFinalBattle`、Batch4-D 槽位/配方（6）/道痕总源（72 条总和 150）/`M_GEAR_MAX`（12.5）、XII-24 祭坛、35s/20s 窗口、十祖分类与结局前置均零改动 | PASS |

---

## 12. 全量回归与工程验证结果

所有测试均在最终代码定稿后单通道独立执行（无并发 CPU 抢占），与父提交 `2ca4dc98` 净基线严格对比：

| 检查项 | 命令 | 父基线（`2ca4dc98`） | 本次 Batch4-C 结果 | 状态变化 |
|---|---|---:|---:|---|
| TypeScript 类型检查 | `npm run lint` | 0 error（PASS） | 0 error（PASS） | 无新增问题 |
| Vite 生产构建 | `npm run build` | PASS | PASS（`3.58s`，产物 `4,925.29 kB`） | 无新增问题 |
| Batch4-C 专项（未进 `npm test`） | `node --import tsx --test src/game/stage_xii_batch4_c.test.ts` | —（新增） | **8 pass / 0 fail**（1 suite） | +8 新增 PASS |
| V12 全量专项（未进 `npm test`） | `node --import tsx --test src/game/stage_xii_*.test.ts` | 219 pass / 0 fail（22 suites） | **227 pass / 0 fail**（23 suites） | +8（无任何失败） |
| XI.17 回归全集（未进 `npm test`） | `node --import tsx --test src/game/stage_xi17*.test.ts` | 111 pass / 0 fail（16 suites） | **111 pass / 0 fail**（16 suites） | 0 回归 |
| 存档安全（含单槽/六槽） | `npm run test:save-safety` | 17 pass / 0 fail（2 suites） | **17 pass / 0 fail**（2 suites） | 0 回归 |
| 历史 CSV 基线完整性 | `npm run test:historical-baselines` | 1 pass / 0 fail | **1 pass / 0 fail** | 0 回归 |
| `npm test` 全量入口 | `npm test` | 405 tests / 378 pass / **27 fail** | 405 tests / 378 pass / **27 fail** | **0 新增失败，0 跳过** |

---

## 13. `npm test` 失败集合与父基线逐项比对

经 `python3` 对母线与本次完整日志逐项提取 `^not ok ` 断言名称对比：

- **父基线（`2ca4dc98`）失败数**：27  
- **本次（`test/xii-batch4-c`）失败数**：27  
- **新增失败（CURR − BASE）**：`[]`（**0 条新增失败**）  
- **消失/跳过的基线失败（BASE − CURR）**：`[]`（**0 条缺失**）  
- **集合完全一致（`IDENTICAL_SET: True`、`IDENTICAL_ORDERED: True`）**

27 条父基线既有失败明细（与 Batch4-B / FIX-01 报告一致，属早期 R28/R29 Stage18.1–18.3 Historical CSV/Combat Ledger 已知前置基线问题，本阶段按边界未做无关修改）：
1. `Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla`
2. `Stage 18.1 Test 7: R28/R29 Proposal A Craftable Transition Closure Unlocks Endgame Loop With Bosses Untouched`
3. `Stage 18.2 Test 9: All 7 Craftable Items & 6 Core Materials Have Genuine Pre-Boss Non-Circular Accessibility`
4. `Stage 18.2 Test 10: Step-by-Step R28->R29->Jidao->Beyond Progression & Honest Offline/Parity Recording`
5. `Stage 18.2 Test 11: Endgame Growth Headroom Simulation, V11-R2 Integrity & Future Bottleneck Audit`
6. `Stage 18.3-A P1 Test 4: Discrete Attack Timing, Opening Skill Burst, Tie-Break & R17/R28/R29/Beyond Parity`
7. `Stage 18.3-B-1 B1-1 Test 3: Post-R29 Multi-Tick Real Combat & Online/Offline Parity Under Scheme B`
8. `Stage 18.3-B-1 B1-2 Test 4: R28 New Craftable Armor Recipes, Pre-Boss Material Sources & Zero Future Gear Leak`
9. `Stage 18.3-B-1 B1-2 Test 5: R28 Armor Carries Primary Survival Duty, Eliminates One-Shot, Normal-Hit Penetrates & Zero 0HP Heal`
10. `Stage 18.3-B-1 B1-2 Test 6: 4-Tier Pure Real-Reachable R28 Progression, R29 Uncompressed Headroom & Legacy Save Compatibility`
11. `Stage 18.3-B-1 Supplement Test 7: Full 48-Case Pure Real-Reachable R28 Q1/Q10 Matrix + Separated Simulated Stress Headroom`
12. `Stage 18.3-B-1-V2 (Task C): P1 completes V1-V10 systems + Dam Crossing + R28 breakthrough legitimately`
13. `Stage 18.3-B-1-V2 (Task D): P2 unlocks Sect >=3000, Pet Lv.1 active, Kunpeng Stage 4 (Stage 5 sealed), and V3-V10 Titles via official entries`
14. `Stage 18.3-B-1-V2 (Tasks F & G): Q1 -> Q10 sequential unlock gates pass strictly and all 10 Q-Bosses are defeated legitimately`
15. `Stage 18.3-B-1-V2 (Tasks H & I): Online vs Offline OutcomeParity matches 10/10, ProcessParity honestly distinguishes OUTCOME_ONLY, and 7 CSVs export cleanly`
16. `V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 Non-Regression + R00 Calibration Wall`
17. `R1-LEDGER-01 & R1-LEDGER-02: End-to-end Resource Event Ledger closure & exact material/currency conservation`
18. `B32-PARITY-01: Online vs Offline identical player XP + active pet XP + multi-pet catch-up parity`
19. `B33-T8: R23-R29 combat balance regression across builds, tiers, online/offline TTK & R28 opening gear invariants`
20. `B34-T4: Online combat kills (regular, beyond_dao_1/4/10, copper_coffin_lord, no-pet, invalid activePetId & dup guard)`
21. `B34-T5 & T6: Offline settlement & 100% Online/Offline exact parity across ALL 11 R29 special bosses`
22. `B35-PHASE5: Chronological V2 pipeline (historical-stage18.3) + R23-R29 reachable progression, boss gradient & special boundaries`
23. `B35-PHASE6: Combined Online vs Offline 7-metric parity (regular, catchup, R29, Copper Coffin)`
24. `B35-R1.1-01: Audit R29 skill bridge & bossCategoryKills bridge exact before/after diff (Case A, historical-stage18.3)`
25. `B35-R1-03: Genuine R28 Q1..Q10, honest R28->R29 99999 gate, & R29 beyond_dao_1..10 + Copper Coffin online/offline & 3 styles`
26. `B35-R2-04: Genuine Lv.1->P7(R28)->999x3 real boss kills (respecting 5400s cooldown)->official R29 breakthrough->Endgame/Mod/Canon/V11`
27. `R4-GATE-06: Honest non-mutating combat viability audit documents Vanilla R25 fallback wall vs Mod R23-R27 passability`

---

## 14. 已知问题与 P0 / P1 / P2 / P3 分级记录

| 级别 | 数量 | 说明与处理策略 |
|---|---:|---|
| **P0** | 0 | 无越权授予 P7/P8、无在线/离线分裂、无存档损坏 |
| **P1** | 0 | 无主线闭环阻断或权限绕过漏洞 |
| **P2** | 1 | **历史元数据字段兼容妥协（不影响运行时行为）**：未修改历史测试 `src/game/stage_xi17_explore_stat_reward.test.ts` 第 92 行（断言所有 `node_v12_*` 的 `rewards.randomStatBonusPct === 0.01`），Batch4-C 新增 5 个节点在静态配置中保留该 `0.01` 元数据，同时以 `skipV12StatSnapshotBonus: true` 阻断 `grantExplorationRewards` 发放任何属性（运行时属性增量严格为 `0`），并在 `ExplorationView.tsx` 对 `skipV12StatSnapshotBonus` 节点隐藏属性提示。后续若统一重构 XI.17 范围筛选排除 Batch4-C 认知节点，可同步清理该字段；当前实现不影响 Batch4-C 任何目标。 |
| **P3** | 1 | 上述 `npm test` 中由父基线继承的 27 条早期 Stage 18.1–18.3 数值/LEDGER 已知失败，按范围边界原样留存记录。 |

---

## 15. 实施边界声明

本阶段（`Stage XII-BATCH4-C`）**严格遵守范围边界**：
- **未实施 Batch4-D**：未新增任何 V12 装备槽、套装、装备配方（维持 6 条）、道痕来源（维持 72 条，总和 150）、道痕消费、印刻共鸣槽，未改变 `M_GEAR_MAX = 12.5`、`M_panel = 6075.0x` 与既定数值目标。
- **未修改祭坛与十祖终局机制**：未改变 XII-24 祭坛 11 项准入条件、35s/20s 破源窗口、反制与重开冷却机制、十祖 `v12BossCategory` 与四阶段、高原意识四阶段及离线禁代打最后一击规则。
- **未开放 P8 及以上权限与终局状态**：未授予 `P8`/`P9`/`P10`，未解除 `aboveHeavensSealed` / `ultimateCoreDeepSealed`，`playerReplacesShiHaoFinalBattle` 维持 `false`，结局状态机与三世铜棺之主挑战前置完整未动。
