# Stage XII-CONTENT-03-IMPL-A 实施与验证交付报告

> 阶段代号：`Stage XII-CONTENT-03-IMPL-A`（诡异高原外围七图探索、任务、机关与隐藏玩法正式实施）
> 目标仓库：`deppinthesky128/wdcs-guaji`
> 实施分支：`test/xii-content-03-impl-a`
> 权威依据：`Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1` 冻结配置 Pack（`29c2e2aa263fc177d973f9033dc7c59284a3a48b`）与 `Stage XII-CONTENT-03-IMPL-0`（`36554d0cb8759705364144befab415ea93275003`）

---

## 五态边界总览（强制口径区分）

| 资产集合 | 已注册 | 已接线（运行时系统） | 已激活（当前可实际执行） | 已实际运行验证 | 等待 IMPL-B / IMPL-C 激活 |
| --- | --- | --- | --- | --- | --- |
| 探索节点（共 90 个） | 90/90 | 90/90（7 旧留存 + 83 新适配） | **87/90**（7 旧 + 80 新非持续 L2 节点） | **A01–A07 / A14–A22 / A25–A26** 已运行通过 | **3 个持续 L2 节点**（`14-10`、`15-12`、`16-12` → `IMPL-C`） |
| 混合奖励节点 L2 分量（14 个） | 14/14 | 14/14（`c03SettledSources` 分项登记） | 普通铜钱/L1/丹药/旗标 **已激活**；L2 发放 **未激活** | **A25–A27** 验证 `pendingL2Qty=1, l2Settled=false` | **14 份一次性 L2 发放**（→ `IMPL-C`） |
| 主线任务深化（7 主线 / 51 目标） | 7/7、51/51 | 7 主线原逻辑 + 51 目标快照/UI 追踪 | 22 原目标 + 28 外围探索/机关目标 **已激活** | **A08–A11 / A28** 已验证 | **1 项追加击杀目标**（`ch4_04` `v12_boss_ancestor_remnant_shadow` → `IMPL-B`） |
| 独立支线任务（S01–S14） | 14/14 | 14/14（`questSystem` / `modSystem`） | 普通铜钱/材料/旗标 **已激活**；遗物图鉴 **未激活** | **A12–A13 / A27** 全 14 条运行通过 | **14 件收藏遗物、3 成就、2 零属性称号**（→ `IMPL-C`） |
| 机关解谜（9 机关 / 32 阶段） | 9/9、32/32 | 9/9（`submitPuzzleAttempt` / UI 工作台） | **9/9 全开放**（`P05` 独立结算 2M + 材料；另 8 座合并宿主结算） | **A14–A19** 全 32 阶段通过 | **`P08/P09` 实际战斗削弱效果**（旗标可获，数值削弱 → `IMPL-B/C`） |
| 隐藏事件（16 个） | 16/16 | 16/16（`isHiddenNodeRevealed` 确定性门槛） | **16/16 全开放**（零随机） | **A20** 全 16 项通过 | 无 |
| 重复探索节点（14 个） | 14/14 | 14/14（`startTimedExploration` / `settleTimedRepeat` / `cancelTimedExploration`） | **11 个非 L2 重复节点开放** | **A21–A22** 通过 | **3 个持续 L2 节点**（`14-10`、`15-12`、`16-12` → `IMPL-C`） |
| 外围新 Boss / 有限复生 / 十凶 / 安澜 / 静心调息 | 已注册 | 仅配置查询与锁定守卫 | **0 项提前开放**（完全锁定隔离） | **A23–A24 / T04–T06 / T18** 通过 | 新 Boss・有限复生・堕化十凶（`IMPL-B`）；祭道安澜・静心调息（`IMPL-C`） |

> 严正声明：90 个配置节点虽已完成生产注册与运行层映射，但其中 `14-10`、`15-12`、`16-12` 共 3 个持续 L2 产出节点在 IMPL-A 保持严格未激活状态（`A22` 已验证）；14 个含 L2 的一次性节点仅发放铜钱/非 L2 材料/旗标并在 `c03SettledSources` 记账 `pendingL2Qty=1`，未提前发放任何 `mat_v12_primordial_l2_sample`。

---

## 1. Git 基线、最终 HEAD 及 Tree

| 项 | 值 |
| --- | --- |
| 目标仓库 | `deppinthesky128/wdcs-guaji` |
| 父分支 | `test/xii-content-03-impl-0` |
| 固定父提交 | `36554d0cb8759705364144befab415ea93275003` |
| 固定父 Tree | `a593a70d11500e17f0c33423c7cc85f4a4cda3ae` |
| 正式配置冻结提交 | `29c2e2aa263fc177d973f9033dc7c59284a3a48b` |
| 保护基线 `main` | `c795116671eca35e4986c8c38813f89dac7d8079`（未修改、未合并、未创建 PR） |
| 实施分支 | `test/xii-content-03-impl-a` |
| 源码/UI/测试提交 SHA | `3565b2733bf530a54039d89be21d57bb5a851e86` |
| 源码/UI/测试 Tree | `80ec4c28d7bb48f877fbde4df88891a6bc303336` |
| 报告提交 HEAD / Tree | 紧随源码提交追加 `docs/reports/Stage-XII-CONTENT-03-IMPL-A.md` 并推送至 `origin/test/xii-content-03-impl-a` |

### 修改与新增文件索引

- **修改文件（10 个）**：
  1. `src/game/types.ts` — 扩展 `PuzzleStageConfig.successFeedback` / `evidenceNote`；扩展 `Volume12C03SideQuestEntry.pendingRelicId` 与 `Volume12C03SettledSourceRecord` 分项状态字段（`normalSettled`、`l2Settled`、`pendingL2Qty`、`relicSettled`、`pendingRelicId`）。
  2. `src/game/systems/volume12System.ts` — 更新 `sanitizeVolume12C03StateFields`（合法性归一化 Schema 9 新增分项结算/待领遗物字段）及 `getRequiredV12AuthorityForOperation`（解析 C03 探索节点、机关、支线权能 `P2/P3/P4`）。
  3. `src/game/systems/volume12Content03System.ts` — 更新 `CURRENT_ACTIVE_STAGES` 为包含 `'IMPL-A'`；增加 `VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS`、`isV12C03NodeActivatedInImplA`、`getV12C03ChapterMetaByMapId`、`getV12C03HiddenEventByNodeId`、`VOLUME12_C03_RUNTIME_NEW_NODES`（83 个）、`VOLUME12_C03_RUNTIME_PUZZLES`（9 个）；升级 E3 `tryTriggerV12C03RewardSettlement` 为按已激活来源幂等授权并登记 `pendingL2Qty` / `pendingRelicId`。
  4. `src/game/systems/explorationSystem.ts` — 新增并导出 `resolveExplorationNode`、`resolveExplorationPuzzle`、`resolveLinkedNodeForPuzzle`、`getEffectiveMapExplorationNodes`、`getEffectiveMapPuzzles`、`cancelTimedExploration`；全面接线 83 个新节点、C03 确定性隐藏显现规则、扩展非 L2 `repeatItems`（新增 `mat_v12_grey_fog_wood`、`herb_v12_soul_calming_grass`、`mat_v12_fiend_bone_shard`）、`settleTimedRepeat`（首通奖励及 `completedAt + cooldownSec * 1000`）、`submitPuzzleAttempt`（支持全部 9 机关 32 阶段、`P05` 独立结算与 8 宿主合并隔离）及 `14-10/15-12/16-12` IMPL-C 门禁。
  5. `src/game/systems/appActionTransaction.ts` — 切用 `resolveExplorationNode` 使 C03 节点事务与自动寻路完整兼容。
  6. `src/game/systems/modSystem.ts` — 导出 `VOLUME12_C03_RUNTIME_SIDE_QUESTS` 并在进入第十二卷后纳入 `getVisibleQuests`。
  7. `src/game/systems/questSystem.ts` — 接入 `resolveQuestDef`、`VOLUME12_C03_RUNTIME_SIDE_QUESTS`、支线前置探索校验、进度同步、`c03SideQuests` 状态镜像、`claimQuestReward` E3 单次防重发结算及明确阻断 C03 支线在 IMPL-C 前提前调用 `grantUniqueV12Relic`。
  8. `src/components/ExplorationView.tsx` — 接入 7 张外围地图 90 节点展示、正式章节标题横幅、`P05` 独立入口、本图独立支线快捷栏、`打开机关工作台`按钮、stage 证据说明、计时角标、准备旗标提示以及 `14-10/15-12/16-12` 非可点击 IMPL-C 锁定标识。
  9. `src/components/ProgressionViews.tsx` — 在任务面板呈现 7 主线 51 目标外围深化追踪（显式标注 `v12_boss_ancestor_remnant_shadow` 为 `待 IMPL-B 激活 · 不阻塞主线`）及 C03 支线待激活遗物说明。
  10. `src/game/stage_xii_content_03_impl_0.test.ts` — 对齐 `T06` 当前构筑阶段声明（`IMPL-A` 为真，`IMPL-B/C` 与 `14-10` 等持续 L2 节点仍严格关闭）。
- **新增文件（2 个）**：
  1. `src/game/stage_xii_content_03_impl_a.test.ts` — 覆盖 `A01–A34` 的全量真实运行时验收套件。
  2. `docs/reports/Stage-XII-CONTENT-03-IMPL-A.md` — 本阶段交付报告。

---

## 2. 七图 90 节点实际接入情况

`EXPLORATION_NODES` 原静态集合保持 79 个 V12 节点不变（确保既有关卡及跨卷总数回归断言零冲突），运行时通过 `getEffectiveMapExplorationNodes(mapId)`、`resolveExplorationNode(nodeId)` 与 `getMapExplorationStatus(state, mapId)` 统一合并 `EXPLORATION_NODES` 与 `VOLUME12_C03_RUNTIME_NEW_NODES`（83 个）。

| 地图章节 | Map ID | 权能 | 总节点 | 旧节点（留存） | 新节点 | 主线 (A) | 支线 (B) | 隐藏 (C) | 重复 (D) | 运行状态 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| XII-10 灰雾之下 | `xii_m10_grey_fog_border` | P2 | 11 | 1 (`10-01`) | 10 | 4 | 3 | 2 | 2 | 11/11 已激活 |
| XII-11 万古皆祭 | `xii_m11_eternal_sacrifice_war_plain` | P2 | 13 | 1 (`11-01`) | 12 | 5 | 4 | 2 | 2 | 13/13 已激活 |
| XII-12 纪元轮回 | `xii_m12_era_samsara_sea` | P2 | 14 | 1 (`12-02`) | 13 | 5 | 5 | 2 | 2 | 14/14 已激活 |
| XII-13 荒帝断源 | `xii_m13_huang_solitary_battle_ruins` | P2 | 14 | 1 (`13-01`) | 13 | 6 | 3 | 3 | 2 | 14/14 已激活 |
| XII-14 原初隔离 | `xii_m14_ominous_infection_plain` | P3 | 12 | 1 (`14-02`) | 11 | 5 | 3 | 2 | 2 | 11 激活 + **1 延迟** (`14-10`) |
| XII-15 十凶堕化 | `xii_m15_ten_fiends_corruption_domain` | P3 | 13 | 1 (`15-01`) | 12 | 5 | 4 | 2 | 2 | 12 激活 + **1 延迟** (`15-12`) |
| XII-16 祭道断界 | `xii_m16_jidao_severed_mountain` | P3 | 13 | 1 (`16-01`) | 12 | 4 | 4 | 3 | 2 | 12 激活 + **1 延迟** (`16-12`) |
| **合计** | **7 张外围图** | P2/P3 | **90** | **7** | **83** | **34** | **26** | **16** | **14** | **87 已激活 / 3 待 IMPL-C** |

时长校验（PEND-01，见测试 `A04`）：
- 普通主线节点：3 秒；7 个关键剧情节点（`10-04`、`11-04`、`12-04` `node_v12_m12_epoch_reconstruction_array`、`13-05`、`13-06`、`16-03`、`16-05`）：4 秒。
- 支线节点：4 秒；隐藏节点：3 秒；重复节点与 7 个旧节点严格沿用各自冻结时长。

---

## 3. 已激活与未激活节点逐项统计

- **已激活（共 87 个）**：
  - **7 个旧生产节点**：`node_v12_m10_grey_fog_observation`、`node_v12_m11_sacrifice_cycle_audit`、`node_v12_m12_yefan_henren_and_diguan`、`node_v12_m13_huang_solitary_projection`、`node_v12_m14_isolation_sampling`（原 150 万铜钱 + L2×2 不变）、`node_v12_m15_fiend_dao_analysis`、`node_v12_m16_anlan_mist_record`。
  - **80 个新增已激活节点**：包括全部 27 个新增主线节点、26 个支线节点、16 个隐藏事件节点以及 11 个非 L2 重复节点。
- **尚未激活 / 明确锁定至 IMPL-C（共 3 个）**：
  - `node_v12_m14_isolation_sampling_station`（`14-10`，原初样本隔离监测站，L2 持续产出）
  - `node_v12_m15_ten_fiends_dao_residue`（`15-12`，十凶真血残道采集点，L2 持续产出）
  - `node_v12_m16_jidao_severing_primordial_source`（`16-12`，祭道断界原初源泉，L2 持续产出）
  - **延迟原因**：持续 L2 资源经济结算归口 `IMPL-C` 统一激活；依据需求第九章/第六工作包，严禁让玩家执行尚无 L2 产出的空跑或提前发放 `mat_v12_primordial_l2_sample`。

---

## 4. 7 主线及 51 目标接入情况

- 正式章节标题均已按 `PEND-12` 接入 UI：
  `XII-10 灰雾之下`、`XII-11 万古皆祭`、`XII-12 纪元轮回`、`XII-13 荒帝断源`、`XII-14 原初隔离`、`XII-15 十凶堕化`、`XII-16 祭道断界`。
- 7 条既有主线原任务结构与奖励完全保留（`22` 原目标），并在 `getV12C03MainQuestProgressSnapshot` 与 `ProgressionViews.tsx` 接入全量 `51` 目标对照追踪（`A08` 实测 `22 + 29 = 51`）：
  - `q_v12_ch4_01_grey_fog`（2 原 + 3 追加 = 5）
  - `q_v12_ch4_02_war_plain`（2 原 + 4 追加 = 6）
  - `q_v12_ch4_03_samsara_sea`（2 原 + 4 追加 = 6）
  - `q_v12_ch4_04_huang_projection`（1 原 + 6 追加 = 7，含 `v12_boss_ancestor_remnant_shadow` 击杀 1 次目标）
  - `q_v12_ch5_01_infection_plain`（3 原 + 4 追加 = 7）
  - `q_v12_ch5_02_ten_fiends_domain`（5 原 + 4 追加 = 9）
  - `q_v12_ch5_03_anlan_severed_mt`（7 原 + 4 追加 = 11）
- **兼容策略**：`ch4_04` 新增始祖残力道影击杀目标标记为 `blockedStage: 'IMPL-B'`，在 IMPL-A 期间不伪造击杀、不使已完成旧档回锁，亦不阻塞现有生产主线与 XII-17 入口条件（`A09` / `A10` / `A28` 验证）。

---

## 5. 14 支线实际运行情况

- 全部 14 条独立支线（`S01–S14`）已通过 `VOLUME12_C03_RUNTIME_SIDE_QUESTS`、`modSystem.getVisibleQuests` 与 `questSystem` 接入：
  - 接取前置：`acceptConditions.requiredNodes`、`acceptConditions.requiredPlotFlags` 与所属地图/权能均受 `canAcceptQuest` 与 `getQuestAcceptLockHint` 严格校验。
  - 运行同步：`acceptQuest`、`notifyQuestEvent`、`syncQuestProgress`、`claimQuestReward` 实时同步至 `state.quests` 与 `state.volume12.c03SideQuests`。
  - 解耦与防重复：`A12/A13` 实测全部 14 条支线零阻塞主线，领奖后 `claimQuestReward` 二次调用拒绝，且普通支线奖励已通过 `tryTriggerV12C03RewardSettlement(..., { commit: true, payRewards: false })` 记账。
  - **收藏边界**：`questSystem.ts` 在 `claimQuestReward` 对 C03 支线显式跳过 `grantUniqueV12Relic`，改为在 `c03SideQuests[id].pendingRelicId` 与 `c03SettledSources[id].pendingRelicId` 记录应得遗物 ID，待 IMPL-C 统一开放遗物/成就/称号图鉴激活（`A27` 验证 14 件遗物均未提前发放）。

---

## 6. 9 机关 32 阶段实际运行情况

全部 9 座机关共计 32 个正式阶段通过 `VOLUME12_C03_RUNTIME_PUZZLES` 与 `submitPuzzleAttempt` 运行验证通过（`A14–A19`）：
- **前置证据与顺序**：必须位于机关所属地图（在线态）、满足 `requiredNodes`、`requiredFlags` 与权限，方能推演当前阶段；错答返回配置化 `wrongFeedback`，增加 `attempts` 但绝不重置已解阶段 `stageFlag` 或扣减已有资源；已解锁宿主节点与机关防循环死锁。
- **8 座合并结算机关（`P01–P04`、`P06–P09`）**：解谜通关授予 `completionFlag`（及 `P08`/`P09` 可选战前准备旗标），不产生任何独立铜钱/物品奖励；随后宿主节点开放其 4 秒计时观摩，完成宿主节点时才一次性发放合并预算奖励，不出现第二次发奖。
- **1 座独立结算机关 `P05`（`puz_v12_m14_primordial_isolation_array`）**：解谜完成直接通过 E3 守卫结算 2,000,000 铜钱 + `mat_v12_grey_fog_wood×3`、`mat_v12_primordial_l1_fragment×2`、`pill_v12_pure_lotus_dew×1`；不影响、不阻塞也不改写旧节点 `14-02`（`node_v12_m14_isolation_sampling`）既有完成态或 150 万铜钱 + L2×2 奖励。
- **`P08/P09` 准备旗标隔离**：`P08`（`flag_v12_c03_prep_m16_four_fiends`）与 `P09`（`flag_v12_c03_prep_anlan`）各自落盘 `plotFlags` 与 `state.volume12.c03PrepFlags`；`P08` 绝不自动授予 `fiend07`–`fiend10` 四支线单独准备旗标（`A19` 验证），实际战斗削弱倍率留待 `IMPL-B/C`。

---

## 7. 16 隐藏事件实际运行情况

- 全部 16 项隐藏事件已接入 `explorationSystem.ts` (`isHiddenNodeRevealed`)：
  - **无额外 AB 全清锁**：隐藏节点 `requireMapABComplete = false`，严格按 `HIDDEN_EVENT_BY_NODE_ID` 的 `requiredNodes` 与 `requiredFlags` 判定，无任何随机概率门禁（`randomGateProbability = 0`）。
  - **不可伪造与防重**：未达前置仅进入地图时全数处于隐匿不可启动态；达成前置并完成 3 秒探索后一次性写入 `exp.completedNodes`、`v12.c03CompletedNodes`、`v12.c03HiddenEventsCompleted`、`c03PrepFlags` 与 `c03SettledSources`，二次触发被拒绝（`A20` 全 16 项实测通过）。

---

## 8. 14 重复节点生命周期与激活情况

- **生命周期与冷却规则**：统一采用 `completedAt + cooldownSec * 1000`，依赖项目权威墙钟校验函数 `readTrustedV12OnlineWallClockNowMs()`（无独立墙钟）；未完成时调用 `cancelTimedExploration` 或切换地图/停止活动只清空计时器，零奖励、零冷却；仅在完成计时当刻开始计算冷却，读取地图状态/切换地图不重置冷却。
- **`repeatItems` 白名单扩展**：在原有 4 项基础上仅新增 `mat_v12_grey_fog_wood`、`herb_v12_soul_calming_grass`、`mat_v12_fiend_bone_shard` 三类外围常规材料，`mat_v12_primordial_l2_sample` 严禁进入白名单。
- **激活情况**：
  - **11 个非 L2 重复节点已激活**：`10-10`、`10-11`、`11-12`、`11-13`、`12-13`、`12-14`、`13-13`、`13-14`、`14-11`、`15-13`、`16-13`。首通结算 `firstReward`（含首通旗标），冷却期满后续次结算 `repeatReward`（`A21` 实测）。
  - **3 个持续 L2 节点未激活**：`14-10`、`15-12`、`16-12`（已在 UI、`startTimedExploration`、`investigateExplorationNode`、`isNodePrereqMet`、`tickExplorationTimers` 与 `tryTriggerV12C03RewardSettlement` 六端全链路阻塞，等待 `IMPL-C`）。

---

## 9. 已发放及延迟结算的奖励来源

`VOLUME12_C03_REWARD_LEDGER` 总计 **108 条来源**：
- **7 条旧生产节点（`inNewBudget: false`）**：沿用既有生产结算路径与既有奖励（含 `14-02` 原 150 万铜钱 + L2×2）。
- **101 条新增预算来源（`inNewBudget: true`，总预算 236,000,000 铜钱 / L1=141 / L2=14 / 丹药=24 / 遗物=14）**：
  - **IMPL-A 已开放（铜钱/普通材料/丹药/旗标部分）**：全部 80 个新增已激活探索节点 + `P05` 独立解谜 + 14 条独立支线常规奖励（共计 **95 条**已可正常领取；其中 14 个含 L2 节点与 14 条含遗物支线通过 **分项权益记录** 安全处理）。
  - **混合奖励安全分项策略（Section IX.D）**：对于同时含常规奖励与 IMPL-C 资产的来源（即 **14 个一次性 L2 节点** 与 **14 条独立支线**），系统在 `c03SettledSources[id]` 中独立维护 `normalSettled: true` 与 `l2Settled: false / pendingL2Qty: 1` 或 `relicSettled: false / pendingRelicId`。运行时剥离 `mat_v12_primordial_l2_sample` 且不提前发放遗物/成就/称号，杜绝“跳过 L2 却整单封口丢权益”或“二次领取重复发铜钱”（`A25`、`A27` 验证）。
  - **整体延迟至 IMPL-C 的来源**：3 个持续 L2 产出节点（`14-10`、`15-12`、`16-12`）、3 项收藏成就（`ach_v12_c03_*`）、2 个纪念称号（`title_v12_c03_*`）、14 份一次性 L2 样本及 14 件遗物实体收录权益（另加 6 条账本中属 `ch5_03` / 成就类行）。

---

## 10. 旧档兼容及防重复结算验证

- **Schema 9 保持**：`CURRENT_MOD_SCHEMA_VERSION === 9`、`REALMS.length === 30`、`P0–P10` 权能体系及既有突破规则完全未变（`A33`、`T13`、`T14`）。
- **旧档迁移安全**：缺失 `c03*` 字段的 Schema 9 旧档自动安全归一化为零态；已完成主线 `q_v12_ch4_01..q_v12_ch5_03` 与 7 个旧探索节点不回锁、不重复发奖、不伪造追加完成态或准备旗标（`A03`、`A09`、`T07–T09`）。
- **六存档槽位与 WDCS1**：`trySaveGameToSlot` / `loadSaveSlot` / `exportEncryptedSave` / `importEncryptedSave` 完整往返保留并隔离全部 `c03*` 字段（`A29`、`T10–T11`）。
- **坏结局终局只读保护**：`corruption_ending` 只读存档尝试探索、交答机关、接取支线或触发结算均被严格拒绝（`A30`、`T12`）。

---

## 11. 必要 UI 接线及实际操作路径

- **地图探索面板（`ExplorationView.tsx` -> `第十二卷` 页签）**：
  1. 选择 `XII-10`–`XII-16` 任一已解锁地图后，顶部渲染 `c03-chapter-banner-{mapId}` 正式章节标题、全节点进度统计及已取得的战前准备旗标数。
  2. 在 `XII-14` (`xii_m14_ominous_infection_plain`) 显示独立 `P05` 原初隔离法阵入口按钮（`open-puzzle-p05`）。
  3. 本图专属独立支线区可直接在探索页签查看、接取并领取已达成支线奖励，未激活遗物标注 `待 IMPL-C 激活`。
  4. A/B/C/D 四类节点清晰分区：含解谜节点点击 `打开机关工作台` 进入阶段作答与 `evidenceNote` 查看；解锁后点击 `开启静心观摩`（3s/4s）或重复采集，支持 `取消调查`；`14-10`/`15-12`/`16-12` 仅呈现不可点击的 `待 IMPL-C 激活` 提示。
- **任务面板（`ProgressionViews.tsx` -> `江湖任务` 页签）**：
  - 7 条主线任务卡片内嵌 `c03-main-tracker-{questId}` 深化目标追踪条（22 原目标 + 29 追加目标对照），并对 `v12_boss_ancestor_remnant_shadow` 显式标注 `待 IMPL-B 激活 · 不阻塞主线`。
  - 14 条独立支线完整显示前置提示、进度、奖励预览与待激活遗物权益说明。
- **严格隔离的 UI 边界**：未实现任何十凶/安澜新机制战斗 HUD、未新增收藏图鉴页面、未替换现有净蚀/静心调息入口。

---

## 12. IMPL-B / IMPL-C 剩余依赖清单

1. **待 `IMPL-B`（战斗系统与外围 Boss 阶段）**：
   - 解锁 `v12_boss_ancestor_remnant_shadow`（始祖残力道影，第 4 类有限复生：最多 1 次、35% MaxHP、重凝 1.5s）并激活 `ch4_04` 最后 1 项击杀目标。
   - 接入 5 类外围对象通用有限复生及 `R0–R4` 最高已解锁档准备减幅（重凝期间暂停双方攻击、侵蚀继续、终局前不早算奖励）。
   - 接入十凶堕化 10 套差异化机制（统一有效攻击判定、精准小数累加）与 `P08`（×0.80 乘算已获四凶准备）。
   - 接入 `P01–P04`/`P06–P08`/隐藏事件已记录 `c03PrepFlags` 的实际战斗减幅/机制效果。
2. **待 `IMPL-C`（L2 持续经济、安澜双战、静心调息与收藏闭环）**：
   - 激活 `14-10`、`15-12`、`16-12` 三处持续 L2 产出节点（恢复冷却及正常 L2 掉落）。
   - 统一兑现已记录 `pendingL2Qty` 的 14 份一次性 L2 样本与 `pendingRelicId` 的 14 件收藏遗物实体。
   - 激活 3 项收藏成就（`ach_v12_c03_*`）与 2 个零属性称号（`万古见证者`、`断界问道者`）完整解锁及图鉴 UI。
   - 接入仙帝安澜/祭道安澜（再生盾、裂界矛印记、`P09` 削弱）及 `静心调息`（`calmBreathReadyAtMs`、净蚀 15、冷却 600s）UI 与操作入口。
   - 收束全卷 51 项主线目标强制校验与 `XII-17` 终局闭环，并按工程锚点实测始祖残力道影单位时间铜钱/修为产出平衡。

---

## 13. 专项测试及回归实际结果

| 测试范围 | 执行命令 | 实测结果 | 详细说明 |
| --- | --- | --- | --- |
| IMPL-A 专项 + IMPL-0 基线 | `node --import tsx --test src/game/stage_xii_content_03_impl_a.test.ts src/game/stage_xii_content_03_impl_0.test.ts` | **37/37 全通过（2 suites, fail=0）** | 覆盖 `T01–T20`（20 项）与 `A01–A34` 真实运行时用例（17 个测试块），零跳过、零失败 |
| V12 + V11 回归 | `node --import tsx --test src/game/stage_xii_*.test.ts src/game/stage_xi17_*.test.ts` | **529 tests / 58 suites：528 通过，1 失败** | 唯一失败为既有历史观测项 `V11 Explore Stat Reward Scope`（`stage_xi17_explore_stat_reward.test.ts:94`，V12 旧节点未改），第十二卷全量零新增回归 |
| 全量 `npm test` | `npm test`（独立单跑） | **405 tests：378 通过，27 失败** | 27 项失败与 `Stage-XII-CONTENT-03-IMPL-0` 记录的 `stage18*` 历史基线完全一致，零新增失败、零 `B33-PERF` 波动：具体为 `#243, #262, #264, #265, #266, #271, #275, #276, #277, #278, #279, #293, #294, #296, #297, #306, #311, #339, #353, #358, #359, #365, #366, #369, #374, #378, #388` |
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | **退出码 0（0 错误）** | 全项目源码及测试类型完整通过 |
| 补丁卫生检查 | `git diff --check` | **退出码 0（无空白/换行瑕疵）** | 全部变更文件符合规范 |

---

## 14. 双 Node 构建结果

| Node 版本 | 执行命令 | 构建结果 | 产物与耗时 |
| --- | --- | --- | --- |
| Node `v22.23.5`（默认） | `npm run build` (`vite build`) | **通过（exit 0）** | 1807 modules，耗时 `3.07s`，产包 `dist/assets/index-B9G5P7bY.js` (5,413.44 kB) |
| Node `v20.20.2`（NVM） | `PATH=/opt/nvm/versions/node/v20.20.2/bin:$PATH npm run build` | **通过（exit 0）** | 1807 modules，耗时 `2.48s`，产包 `dist/assets/index-B9G5P7bY.js` (5,413.44 kB) |

---

## 15. 历史工程锚点及新增阻断项

- **历史既有锚点（未在本阶段篡改，按要求记录）**：
  1. `V11 Explore Stat Reward Scope`（`stage_xi17_explore_stat_reward.test.ts:94`）：既有用例断言 V12 节点附带 `randomStatBonusPct: 0.01`。
  2. 全量 `npm test` 既有的 27 项 `stage18*` 历史失败集合（与本阶段前基线逐项一致）。
  3. IMPL-0 既定经济平衡锚点：始祖残力道影可重复战斗单次铜钱 `38M–58M` 的单位时间经济与 `3600s` 有效刷新收益比留待 `IMPL-B/C` 实测评估。
- **本阶段新增阻断项声明**：**零阻断项（Zero Blockers）**。
  - 所有 CONTENT-02 58 项资产、`REALMS.length === 30`、`Schema 9`、`P0–P10` 权能、古地府独立副线、全卷 L2 总需求 `199` 与新增铜钱预算 `236,000,000` 均严格守恒未越界。

---

## 16. 阶段最终验收结论

- **结论**：`Stage XII-CONTENT-03-IMPL-A` 已完成全部 7 项工作包（`IMPL-A-1` ~ `IMPL-A-7`）的源码接入、最小必要 UI 接线、34 项运行时专项测试与双版本生产构建验证，且严格守住 `IMPL-B` / `IMPL-C` 未实施边界。
- **下一步**：交付物已推送至 `origin/test/xii-content-03-impl-a`，停止于 IMPL-A 交付节点，等待 GPT 策划验收与 IMPL-B 授权；未自行启动 IMPL-B，未创建 PR，未合并 `main`。
