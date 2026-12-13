# Stage XII-CONTENT-01｜古地府 H01–H04 支线解耦与主线替代路径设计冻结报告（R1 修订版）

> **任务编号**：`XII-CONTENT-01-DESIGN-01` → `XII-CONTENT-01-DESIGN-R1`（第一轮审查意见修订）  
> **任务性质**：纯只读设计、方案冻结修订（**零源码、零测试、零配置、零 CSV、零存档、零历史报告修改**）  
> **源码基线**：`test/xii-batch4-d-e`（实际核验远端与本地基线 HEAD 为 `5d0fa7ca2a71edda2b7c89c8357273db51bb2a16`，无后续新提交）  
> **原设计提交**：`56c37d73b8e0c100bfbdd5b6bbb61f0a5a643fd2`（分支 `test/xii-content-01-design-01`）  
> **独立修订分支**：`test/xii-content-01-design-r1`（父提交：`56c37d73b8e0c100bfbdd5b6bbb61f0a5a643fd2`）  
> **`main` 保护状态**：`c795116671eca35e4986c8c38813f89dac7d8079`（完全未动、未合并、未创建 PR）

---

## 1. Git 基线核验与实际读取依据

### 1.1 Git 基线核验结果

| 核验项 | 实际值 | 核验状态 |
|---|---|---|
| 目标仓库 | `deppinthesky128/wdcs-guaji` | 已核验 |
| 源码基线分支 / SHA | `origin/test/xii-batch4-d-e` / `5d0fa7ca2a71edda2b7c89c8357273db51bb2a16` | 一致 |
| 原设计分支 / 父提交 | `test/xii-content-01-design-01` / `56c37d73b8e0c100bfbdd5b6bbb61f0a5a643fd2` | 已核验 |
| `main` / `origin/main` | `c795116671eca35e4986c8c38813f89dac7d8079` | 完全隔离未动 |
| 独立设计工作区 | `/home/antigravity/deppinthesky128/wdcs-guaji-design-01` | 同一工作区切换修订分支 |
| 独立修订分支 | `test/xii-content-01-design-r1` | 以 `56c37d73b8e0c100bfbdd5b6bbb61f0a5a643fd2` 为父提交 |
| 唯一修改交付文件 | `docs/reports/Stage-XII-CONTENT-01-DESIGN-01.md` | 本文件 |

### 1.2 实际读取的源码、测试与历史报告

- **核心源码**：
  - `src/game/data/volume12WorldData.ts`（`L290-350, L450-835` R29 内部 13 阶与先贤印记；`L1380-1744` 第六/七篇与古地府地图；`L1745-2520` NPC/物品/采集/配方；`L2530-2960, L3260-3455` 怪物/Boss 掉落与冷却；`L4475-5610` 节点/任务/线索/成就；`L5610-6737` 72 道痕表/三研究表/旧档迁移表/`P0–P10`/核心三层/古地府五阶段/三槽九印刻）
  - `src/game/data/explorationData.ts`（`L1380-1410` `EXPLORATION_NODES` / `EXPLORATION_NODE_MAP` / `getMapExplorationNodes` 统一聚合导出）
  - `src/game/data/skills.ts`（`L1590-1610` `CRAFTING_RECIPES` 统一聚合导出）
  - `src/game/systems/volume12System.ts`（`L1-2000` Batch4-C 权威推导、印刻校验、三研究账本与 `P0–P10` 鉴权；`L2880-4550` 结局/状态归一化、`cloneVolume12State`、`enterVolume12`；`L4700-5600` 证据提取、`reconcileV12AuthorityProgress`、`checkV12OperationAuthority`、`checkV12RecipeAuthority`、`VOLUME12_NODES.find`；`L5850-7825` 突破、侵蚀、`evaluateV12ShatterOriginReadiness`、`checkV12CopperCoffinLordUnlock`、`triggerAltarFinalBattle`、`resolveVolume12Ending`、`syncVolume12Progress`；`L7890-9300` 道痕溢出账本、研究双真源、探索/任务/Boss 结算、`L9045` 节点引用与共鸣；`L10600-10988` 概览只读投影与 `L10788` `allV12Recipes` 聚合）
  - `src/game/systems/v12ScalingMath.ts`（`L1-417` `M_realm/M_gear/M_sys/M_panel` 计算与上限）
  - `src/game/systems/explorationSystem.ts`（`L720-900` 奖励与 `skipV12StatSnapshotBonus`；`L1160-1938` 对话、计时观摩、在线/离线 `tickExplorationTimers`、谜题校验）
  - `src/game/systems/questSystem.ts`（`L320-415` `syncUnlockedMaps`；`L1085-1210` `canAcceptQuest` 与 `autoOfferMainQuests`；`L1495-1640` `claimQuestReward`）
  - `src/game/systems/offlineSystem.ts`（`L1-450, L760-780, L1400-1771` 离线战斗/采集/炼丹/探索计时/侵蚀/`syncVolume12Progress` 调用）
  - `src/components/Volume12View.tsx`（`L300-620, L900-1750` 终端态势、古地府与核心三层面板、道痕/研究/印刻/五件关键装备 UI）
- **核心测试与辅助器**：
  - `src/game/testHelpers/v12TestHelpers.ts`（`L250-520` `testPrepareV12AuthorityEvidenceUpTo`）
  - `src/game/stage_xii_batch4_c.test.ts`（`L1-769` `C-01` ~ `C-08`）
  - `src/game/stage_xii_batch3_3a1.test.ts`（`L275-470, L580-780` 72 来源/三研究/R29 推进测试）
  - `src/game/stage_xii_batch3_3a2_r2.test.ts`（`L90-190` 研究反造假与自然上限断言）
  - `src/game/stage_xii_batch4_d_a.test.ts`（`L615-675` `D-A-13/14` 72 来源精确总和 150 与 19 项基线物品不变量）
  - `src/game/stage_xii_map_01.test.ts`（`L431-814` 基线长度/结局/离线/存档迁移断言）
  - `src/game/stage_xi17_explore_stat_reward.test.ts`（`L60-120` `node_v12_*` 元数据 `randomStatBonusPct === 0.01` 不变量）
- **历史报告**：`docs/reports/Stage-XII-BATCH4-C.md`（`L1-244`）、`docs/reports/Stage-XII-BATCH4-FINAL-CONTENT-AUDIT-01.md`（前序审查基线）。

---

## 2. 第一工作包：当前古地府与 P7 权限调用链及强制门槛全清单

### 2.1 当前强制依赖调用链

```
主线第六篇 (XII-18/19 L1 -> P6 -> XII-20/21)
   │
   ├─[硬锁1] node_v12_m21_deep_vein_cross_verify & node_v12_m21_severed_vein_topology
   │         requiredFlags 含 'flag_v12_netherworld_returned_to_core' (volume12WorldData.ts:4806, 4820)
   │
   ├─[硬锁2] checkV12OperationAuthority('exploration_node', 'node_v12_m21_deep_vein_cross_verify' | 'severed_vein')
   │         强制校验 overview.netherworld.coreReturnVerified === true (volume12System.ts:5262-5278)
   │         └─ tickExplorationTimers (explorationSystem.ts:1308-1318) 在线/离线均先验 checkV12OperationAuthority + isNodePrereqMet
   │
   ├─[硬锁3] resolveVerifiedBatch4CCoreAndNetherworld (volume12System.ts:541-561)
   │         coreReturnVerified = h04Ok && l1AnomalyOk && nodes.has('node_v12_h04_netherworld_core_conduit')
   │         l2CrossVerifyOk = deepNodesOk && coreReturnVerified && nodes.has('node_v12_m21_deep_vein_cross_verify')
   │         layer2Completed = l2CrossVerifyOk  ──▶ layer3Completed = layer2Completed && m21_severed
   │
   ├─[硬锁4] evaluateV12AuthorityTierEvidence('P7') (volume12System.ts:1748-1799) & p7PrereqOk (L1381-1401)
   │         ├─ 强制要求 h04Returned (h01..h04 全节点 + 解谜 + 镇魂帝 + 归流节点)
   │         ├─ 强制要求 l2CrossVerified (内含 h04Returned)
   │         └─ 强制要求 revivalPct >= 60%（无 H01–H04 时主线前六篇最高仅 45%，物理无法达标）
   │
   ├─[硬锁5] P7 门控阻断下游主线与终局
   │         ├─ canTravelVolume12Map('xii_m22') / P8 / P9 / P10 (volume12System.ts:4515, 6166-6168)
   │         ├─ advanceV12ResearchTrack('act_res_pri_l2_deep_synthesis' | 'act_res_rev_final_cut' | 'act_res_con_final_synthesis') (L1498-1531)
   │         ├─ q_v12_ch6_05_severed_vein_survey prereqQuestIds 含 q_v12_h04_core_return (volume12WorldData.ts:5340-5342)
   │         └─ C03_AUTHORITY_P10 / C04_DAO_TRACE_150 / C07_RESEARCH_REVIVAL_100 (evaluateV12ShatterOriginReadiness L6717-6886)
   │
   └─[硬锁6] 共鸣第三槽位 slot_combat（破源祭道槽）硬锁
             VOLUME12_RESONANCE_SLOTS['slot_combat'].requiresCoreReturnVerified = true (volume12WorldData.ts:6554)
             └─ evaluateResonanceSlotUnlockFromContext (volume12System.ts:830-832) 锁死整槽，连主线印刻【断脉裂穹印】【刹那锚源印】都无法装备
```

### 2.2 全部 H04 强制门槛清单（共 8 项，逐项明确分类与处理动作）

| 编号 | 位置与代码锚点 | 当前逻辑内容 | 属性判定 | 处理方案 |
|---|---|---|---|---|
| **G-01** | `volume12System.ts:1752-1789` (`evaluateV12AuthorityTierEvidence` `'P7'`) | 强制 `h04Returned` 与 `l2CrossVerified`（含 `h04Returned`）才授予 `P7` | 支线完成凭证误充当主线硬锁 | **移除**对 `h04Returned` 依赖；`l2CrossVerified` 仅验主线 L1+L2（`m19_anomaly`+`m20`+`m21`）+ `node_v12_m21_deep_vein_cross_verify` |
| **G-02** | `volume12System.ts:1381-1401` (`resolveVerifiedV12AuthorityEvidence` `p7PrereqOk`) | 强制 `netherworldCoreReturnedOk` 才验证 `P7` 主动研究流水（3 项终阶合成） | 隐性底层硬锁（仅改 G-01 会导致此处拦截高阶研究！） | **移除** `netherworldCoreReturnedOk`；仅以主线 `p6PrereqOk` + 主线核心 L2 节点 + `con≥75 / pri≥20 / rev≥60 / dao≥103` 判定 `p7PrereqOk` |
| **G-03** | `volume12System.ts:532-561` (`resolveVerifiedBatch4CCoreAndNetherworld`) | `layer2Completed`（`l2CrossVerifyOk`）依赖 `coreReturnVerified`，进而连带锁死 `layer3Completed` | 核心层级状态机被支线绑架 | **彻底解耦**：`l2CrossVerifyOk` 与 `coreReturnVerified` 完全平行独立；`coreReturnVerified` 只写入 `netherworldDarkLine`，不再阻塞 `layer2Completed` / `layer3Completed` |
| **G-04** | `volume12System.ts:5262-5278` (`checkV12OperationAuthority`) | 在线/离线访问 `node_v12_m21_deep_vein_cross_verify` 与 `severed_vein_topology` 时强检 `coreReturnVerified` | 重复强制检查（在线与离线计时器双双受阻） | **移除**此处对 `overview.netherworld.coreReturnVerified` 的检查；改为分别要求主线核心前置（`L1+m20+m21_spectrum` / `L2+P7`） |
| **G-05** | `volume12WorldData.ts:4806, 4820`（两项 `m21` 核心节点 `requiredFlags`） | `node_v12_m21_deep_vein_cross_verify` 与 `severed_vein_topology` 均含 `flag_v12_netherworld_returned_to_core` | 数据层硬锁（影响 `isNodePrereqMet` 与离线 `tickExplorationTimers`） | 从两节点 `requiredFlags` **移除** `flag_v12_netherworld_returned_to_core`，保留 `flag_v12_core_l1_anomaly_calibrated` / `flag_v12_core_l2_cross_verified` 等主线旗标 |
| **G-06** | `volume12WorldData.ts:5340-5342`（`q_v12_ch6_05_severed_vein_survey`） | `prereqQuestIds` 含 `q_v12_h04_core_return` 且 `requiredPlotFlags` 含 `flag_v12_netherworld_returned_to_core` | 任务层硬锁（`canAcceptQuest` 与 `autoOfferMainQuests` 无法接取 L3 任务） | **移除** `q_v12_h04_core_return` 与 `flag_v12_netherworld_returned_to_core`，保留 `q_v12_ch6_04_consciousness_abyss` 与 `flag_v12_core_l2_cross_verified` |
| **G-07** | `volume12WorldData.ts:6549-6556` & `volume12System.ts:830-832`（`slot_combat`） | `slot_combat` 槽位设置 `requiresCoreReturnVerified: true` | **隐性主线战斗门槛**：锁死全部 3 枚终局战斗印刻（含主线印刻） | **移除** `slot_combat.requiresCoreReturnVerified`（仅保留 `dao≥103, P7, layer2Completed`）；保留槽内专属印刻 `insc_cmb_ancestor_counter`（`镇祖定岳印`）的 `requiresCoreReturnVerified: true` |
| **G-08** | `volume12WorldData.ts:5747-5823`（复活研究 40%）；`L5703-5711`（道痕 10 点） | 复活研究 40% 与道痕 10/150 绑定在 H01–H04 | 资源与数值隐性硬门槛（锁死 `P7/P9/P10/r29_jidao_deep/C04/C07`） | 分别在**工作包二**与**工作包三**建立非古地府完整替代路径与总量恒定重分配 |

### 2.3 在线/离线一致性、UI 一致性与非强锁保留项确认

- **主线必要条件 vs 古地府凭证明确划分**：
  - **主线必要条件（`P7` 及之后）**：`P6`、`XII-18/19` L1 四节点与镇殿仙帝、`XII-20/21` 主线节点与第六篇主线任务（`q_v12_ch6_03/04`）、主线 L2 深度调查与互证、三研究（`75%/20%/60%`）、道痕（`≥103`）；进入 `XII-22~24` 仍须对应主线、六先贤印记（均在主线 `XII-02/06/09/12/13`）、十凶、双阶段安澜、十祖与 `XII-24` 手动破源。
  - **仅属古地府支线凭证（绝不阻塞主线）**：`h01To04Done`、`archiveDecoded`、`sovereignDefeated`、`coreReturnVerified`、`flag_v12_netherworld_evidence_verified`、`flag_v12_netherworld_returned_to_core`、`ev_netherworld_h04_revival_origin`、`ev_netherworld_core_return_sync`、`item_v12_netherworld_broken_seal`。
- **在线 vs 离线与 UI 一致性核查**：
  - 当前 `canTravelVolume12Map`（在线）、`offlineSystem.ts:321, 643, 900`（离线采集与战斗）、`tickExplorationTimers`（`explorationSystem.ts:1308-1318`，在线与离线共用）均统一调用 `checkV12OperationAuthority` 与 `isNodePrereqMet`，不存在离线绕过 P7 的漏洞；**反之**，如果只改 `Volume12View.tsx` 隐藏 UI 提示而不改 `G-01`~`G-07`，在线和离线计时器均会继续拦截。
  - **必须同步修改的 UI 文案与徽标**（`src/components/Volume12View.tsx:444-595`、`volume12WorldData.ts:6085-6093, 6237, 6305-6306, 6362`）：将 `P6→P7实证暗线`、`成为解锁 P7 断脉区域的关键凭证` 改为 `可选高价值暗线（归流可加速研究并解锁秘戒/镇祖印，不阻塞 P7 与终局）`；UI 卡片条件显示须直接复用 `getV12CoreAndNetherworldOverview` 与 `evaluateV12AuthorityTierEvidence`，禁止前端自造校验条件。
  - **保留不变的古地府自身门槛**：`XII-H01~H03` 仍需 `P1`，`XII-H04` 仍需 `P5`，`q_v12_h04_core_return` 归流仍需 `P6` + L1 校准完成（确保古地府支线自身的推进秩序与 `C-03` 中“孤立 H04 不越权晋升 P6/P7/P8”规则依然成立）。

---

## 3. 第二工作包：研究证据与复活机制研究替代路径设计

### 3.1 当前三轨研究来源核查与结算一致性审计

1. **当前各轨构成与古地府占比（核自 `volume12WorldData.ts:5732-5848`）**：
   - **高原意识研究（`consciousnessPct`）**：自然来源 7 项（全为主线：`m10:10% + m13:15% + m18:15% + m19:15% + m21:15% + q_ch6_04:15% + m24:10%`）= `95%` + 主动动作 `act_res_con_final_synthesis`（`5%`）= **`100%`**（古地府贡献 = **`0%`**，第六篇结束已达 `85% >= 75%`）。
   - **原初本质研究（`primordialPct`）**：自然来源 3 项（全为主线：`m05:5% + m14:10% + anlan_jidao:5%`）= `20%` + 主动动作 3 项（`L1×6:30% + L2×5:40% + L2深析×2:10%`）= `80%`，合计 **`100%`**（古地府贡献 = **`0%`**；唯一受阻原因仅是 `p7PrereqOk` 被 `h04Returned` 间接锁死，解耦 `G-02` 后即全线畅通）。
   - **复活机制研究（`revivalPct`）**：
     - 现有主线来源仅 **`60%`**（自然 `55%`：`m06:5% + m11:10% + m20_circuit:15% + q_ch6_03:15% + m23_trace:10%`；主动 `5%`：`act_res_rev_final_cut`），**且第六篇结束仅 `45%`**（距 `P7 ≥ 60%` 缺 **15%**，距 `P9 ≥ 75%` 缺 **20%**，距 `P10 ≥ 90%` 缺 **35%**，距 `C07 = 100%` 缺 **40%**）。
     - 现有古地府占 **`40%`**（自然 `30%`：`h01:5% + h03:5% + h04:10% + puz_h04:10%`；主动 `10%`：`act_res_rev_seal_analysis` 消耗 1 枚 `轮回破妄印`）。
2. **在线/离线结算与防重复核查**：
   - `recordV12ResearchSourceInternal`（`volume12System.ts:8189-8298`）通过 `researchSourcesRecorded` 白名单去重并调用 `verifyV12TriggerEvidence` 核验世界触发证据；主动研究 `advanceV12ResearchTrack`（`L8449-8745`）通过 `v12ResearchTransactions`（含 `runIndex` 单调连续性、扣料差额及 `codex.items` 校验）防重放、防伪造；`tickExplorationTimers`（离线/在线共用）在结束后统一调用 `settleV12ExplorationRewards`。**不存在离线双算，但旧档补录新增自然源须在 `syncVolume12Progress` 做幂等扫描**。

### 3.2 非古地府完整替代路径设计方案（`revivalPct` 独立闭环）

为使未探索 H01–H04 的玩家通过独立探索行为、核心首领战实证与可控耗材推演取得完整 100% 复活研究，**不新增免费 NPC、不复制古地府任务与《轮回破妄印》掉落、不加重 `L2` 样本既有 P1 稀缺冲突**，设计如下 4 项主线替代来源（合计精确补充 **`+40%`**）：

1. **Boss 凭证 ① · `res_rev_boss_core_palace`（`+5%`｜主线 `XII-19`）**
   - **当前状态**：`v12_boss_core_palace_emperor` 首杀仅给 4 点道痕与靴子掉落，对复活研究贡献 0%。
   - **设计目标与调整方案**：在 `VOLUME12_RESEARCH_NATURAL_SOURCES` 新增 `res_rev_boss_core_palace`（`triggerType: 'boss'`, `triggerTargetId: 'v12_boss_core_palace_emperor'`, `pctGain: 5`, `phase: 'mid_analysis'`）。剧情定位为“击破黑暗石殿始祖亲随镇殿仙帝后，解析其残躯向沉眠古棺回灌灰雾的供能符纹秘钥”。
   - **资源数值 / 影响范围 / 风险 / 验收**：`+5%` 复活研究，0 额外材料；仅新增 1 条静态来源并在 `settleV12BossVictoryRewards` 自动记账；风险在于旧测试 `3A1-C` 曾断言 `revivalPct === 95`，需同步预期；验收：`XII-19` 首胜后主线复活进度由 `15% -> 20%`。

2. **独立探索节点 · `node_v12_m20_coffin_reunion_dissection` + `res_rev_m20_coffin_dissect`（`+15%`｜主线 `XII-20`）**
   - **当前状态**：`XII-20 始祖沉眠之庭` 为 0 怪 0 谜题的 D 级图，仅有 1 个 2s 节点 `node_v12_m20_revival_circuit_study`。
   - **设计目标与调整方案**：在 `XII-20` 新增主线深度实地剖解节点 `node_v12_m20_coffin_reunion_dissection`（标题：`始祖沉眠庭 · 十棺原初输液脉管与骨灰重聚剖解`；`category: 'main'`；`actionType: 'timed_observation'`，`observationDurationSec: 25`；`requiredAuthority: 'P6'`；`requiredNodes: ['node_v12_m20_revival_circuit_study']`；`skipV12StatSnapshotBonus: true`，`rewards.copper: 0`，`rewards.randomStatBonusPct: 0.01` 兼容 XI.17 元数据不变量，授予旗标 `flag_v12_m20_coffin_dissected`）。在 `VOLUME12_RESEARCH_NATURAL_SOURCES` 绑定 `res_rev_m20_coffin_dissect`（`+15%`）。
   - **剧情解释与投入平衡**：不借古地府暗渠档案，直接在高原腹地古棺阵中顶着 `R=5.8/min` 高压侵蚀耗时 25s 实地拆解“残骸—原初输液管—骨灰凝核”三段重聚结构；时间与侵蚀风险代价对等古地府跨图探索。
   - **风险与验收**：该节点直接纳入权威探索节点注册表 **`VOLUME12_NODES`**（`33 -> 34`，从而由 `EXPLORATION_NODES`、`EXPLORATION_NODE_MAP`、`getMapExplorationNodes` 及 `volume12System.ts` 统一消费），并在实施阶段同步更新 `stage_xii_map_01.test.ts` 的历史长度断言；完成 `XII-20` 全部主线后，路线 A 在 `P6 -> P7` 节点前复活研究达到 `5+10+5+15+15+15 = 65% >= 60%`（满足 `P7`）。

3. **Boss 凭证 ② · `res_rev_anc_first_revival`（`+5%`｜主线 `XII-23`）**
   - **当前状态**：`XII-23` 迎战高阳等十祖本就是“击退后目击灰雾重聚”的核心剧情，但十祖首胜对复活研究贡献 0%。
   - **设计目标与调整方案**：新增 `res_rev_anc_first_revival`（`triggerType: 'boss'`, `triggerTargetId: 'v12_boss_ancestor_01_gaoyang'`, `pctGain: 5`, `phase: 'late_research'`；因 `q_v12_ch7_02_ten_ancestors` 首个必打目标即高阳，天然必经）。
   - **资源数值与验收**：搭配原有 `node_v12_m23_revival_trace_verify`（`+10%`），路线 A 于 `XII-23` 升至 `65 + 5 + 10 = 80% >= 75%`，顺利满足 **`P9`** 与 **`r29_jidao_initial`** 门槛。

4. **主线耗材研究动作 · `act_res_rev_ancestor_ash_decode`（`3 runs × 5% = +15%`｜主线 `XII-23`）**
   - **当前状态**：路线 A 在 `XII-23` 达到 `80%` 后，距 `r29_jidao_steady`（85%）、`act_res_rev_final_cut` 前置（85%）、`P10`（90%）与真结局（100%）尚差 `15%`（外加现有 `act_res_rev_final_cut` `5%`）。
   - **设计目标与调整方案**：在 `VOLUME12_RESEARCH_MATERIAL_ACTIONS` 新增主动研究动作 `act_res_rev_ancestor_ash_decode`（`名称：逆推十祖源灰重聚纹路`；`track: 'revival'`；`requiredAuthority: 'P8'`；`minTrackPct: 60`；`requiredCompletedNodeId: 'node_v12_m20_revival_circuit_study'`；`pctGainPerRun: 5`；`maxRuns: 3`；**单次消耗：`mat_v12_core_black_gold × 4` + `mat_v12_primordial_l1_fragment × 5`**，3 次共消耗 `12 × 万帝黑金 + 15 × L1 污染碎片`）。
   - **合理性与边界校验**：
     - 使用玩家在 `XII-18/19` 与前序章节稳定产出的 `万帝黑金` 与 `L1 碎片`，**严禁额外增加 `mat_v12_primordial_l2_sample` 消耗**（恪守第九部分“不在本批次恶化或修改 L2 样本问题”约束）。
     - 在 `resolveVerifiedV12AuthorityEvidence`（`L1519-1532`）纳入连续交易流水验证：`ashRuns = takeContiguousTxs('act_res_rev_ancestor_ash_decode', p8PrereqOk && revAfterSeal >= 60)`，`revBeforeFinal = revAfterSeal + ashRuns * 5`；之后若达到 `85%`，解锁原有 `act_res_rev_final_cut`（`+5%`），总计精确抵达 `80 + 15 + 5 = 100%`！
     - 而探索过古地府的玩家（路线 B）因提前从 H01–H04 获得 `30% + 10% = 40%`，可**完全跳过这 `3` 次 `act_res_rev_ancestor_ash_decode` 与 `1` 次 `act_res_rev_final_cut`**（节省明细见 3.3（三）），真正体现“古地府提供研究效率与材料减负优势”。

### 3.3 解耦前后研究百分比完整来源矩阵与统计口径（逐项追溯到节点/逻辑）

#### （一）改造前 vs 改造后三轨结构与研究池口径对照

| 研究轨道 | 改造前构成 | 改造前古地府依存 | 调整后主线来源总池（纯主线 / 路线 A） | 古地府额外来源 | 古地府完成后两路线总毛池（路线 B 潜在池） | 实际研究进度上限 |
|---|---|---|---|---|---|---|
| **高原意识研究** (`consciousnessPct`) | 自然 `95%` + 主动 `5%` = `100%` | `0%`（无直接依赖） | 自然 `95%` + 主动 `5%` = **`100%`** | `0%` | `100%` | **`100%`**（硬封顶） |
| **原初本质研究** (`primordialPct`) | 自然 `20%` + 主动 `80%` = `100%` | `0%`（仅被 P7 间接卡死） | 自然 `20%` + 主动 `80%` = **`100%`** | `0%` | `100%` | **`100%`**（硬封顶） |
| **复活机制研究** (`revivalPct`) | 主线 `60%`（自然 `55%`+主动 `5%`）+ 古地府 `40%` = `100%` | **40% 硬锁**（必做 H01–H04） | **自然 `80%` + 主动 `20%` = `100%`** | **`40%`**（自然 `30%` + 主动 `10%`） | **合计毛池 `140%`**（自然 `110%` + 主动 `30%`） | **`100%`**（`Math.min(100, ...)` 硬封顶） |

#### （二）复活机制研究来源分区统计（R1-04 统一统计口径校验）

| 统计分类口径 | 自然研究来源 | 主动研究来源 | 分类小计 | 说明 |
|---|---|---|---:|---|
| **① 原有主线研究来源** | `m06 (5%)` + `m11 (10%)` + `m20_circuit (15%)` + `q_ch6_03 (15%)` + `m23_trace (10%)` = **`55%`** | `act_res_rev_final_cut (1×5%)` = **`5%`** | **`60%`** | 全部保留；仅按主线顺序推进至 `XII-23` 仍可触发 |
| **② 新增主线替代研究来源** | `boss_core_palace (5%)` + `m20_coffin_dissect (15%)` + `anc_first_revival (5%)` = **`+25%`** | `act_res_rev_ancestor_ash_decode (3×5%)` = **`+15%`** | **`+40%`** | 彻底填平古地府缺口，不改原门槛与材料单价 |
| **③ 调整后主线来源总池（①+②）** | `55% + 25%` = **`80%`** | `5% + 15%` = **`20%`** | **`100%`** | 路线 A 完整获取精确达成 `100%`（`<= 100%`） |
| **④ 古地府专属研究来源** | `h01 (5%)` + `h03 (5%)` + `h04_decode (10%)` + `puz_h04 (10%)` = **`30%`** | `act_res_rev_seal_analysis (1×10%)` = **`10%`** | **`40%`** | 独立可选支线提前池；`P5` 可率先获取 |
| **⑤ 古地府完成后总毛池（③+④）** | `80% + 30%` = **`110%`** | `20% + 10%` = **`30%`** | **`140%`** | 双线来源理论并集总池，非玩家可见进度值 |
| **⑥ 实际研究进度上限** | — | — | **`100%`** | `normalizeV12ResearchPct` 与校验链强制 `Math.min(100, ...)`，达到即停扣材动作 |

#### （三）路线 B 材料节省与动作次数/单次成本逐项核对

| 主动研究动作 ID | 所在轨与前提 | 单次增幅 | 动作上限次数 | 单次材料成本 | 路线 A 执行次数与总耗材 | 路线 B 跳过原因与实省明细 |
|---|---|---:|---:|---|---|---|
| **`act_res_rev_ancestor_ash_decode`**（新增） | `revival` / `P8` / `>=60%` | `+5%` | `3` 次（共 `+15%`） | **`mat_v12_core_black_gold × 4` + `mat_v12_primordial_l1_fragment × 5`** | 执行 **`3` 次** → 消耗 **`12 枚万帝黑金 + 15 枚 L1 碎片`** | 路线 B 在 `P5` 先拿古地府 `40%` 后，完成第六篇主线自然源（`50%`）已达 `90% >= 85%`，至 `XII-23` 完成 `anc_first_revival(+5%)` 与 `m23_trace(+10%)` 后自然池即达 `100%`；可跳过全部 `3` 次 → **精确节省 `12 枚万帝黑金 + 15 枚 L1 碎片`** |
| **`act_res_rev_final_cut`**（既有，`volume12WorldData.ts:5825-5835`） | `revival` / `P7` / `>=85%` | `+5%` | `1` 次（共 `+5%`） | **`mat_v12_primordial_l2_sample × 2`** | 执行 **`1` 次** → 消耗 **`2 枚 L2 样本`** | 若路线 B 先走至 `XII-23` 自然来源累计 `>= 100%`（古地府 `40%` + 主线自然 `65%` ≥ `100%`），则 `getV12ResearchActionStatus` 因已满 `100%` 自动锁止并免除该动作 → **精确节省 `2 枚 L2 样本`** |
| **省料总结校验** | — | `+20%` | `4` 次动作 | — | 路线 A 合计需耗：`12 黑金 + 15 L1 + 2 L2` | **路线 B 至高整额节省：`3×4 = 12 枚万帝黑金`、`3×5 = 15 枚 L1 碎片`、`1×2 = 2 枚 L2 样本`**；不改变任何既有研究门槛、单次材料成本或 `100%` 上限 |

#### （四）解耦后全量研究来源明细矩阵（含 `revivalPct` 全部来源）

| 来源 ID | 地图 / 节点 / 触发目标 | 研究类型 | 百分比 | 是否主线必需 | 是否可重复 | 设计状态 |
|---|---|---|---:|---|---|---|
| `res_con_m10_fog_obs` | `XII-10` / `node_v12_m10_grey_fog_observation` | 高原意识 (`consciousness`) | `10%` | 是 | 否（一次性） | 保留 |
| `res_con_m13_huang_proj` | `XII-13` / `node_v12_m13_huang_solitary_projection` | 高原意识 (`consciousness`) | `15%` | 是 | 否 | 保留 |
| `res_con_m18_legion_audit` | `XII-18` / `node_v12_m18_legion_orders_audit` | 高原意识 (`consciousness`) | `15%` | 是 | 否 | 保留 |
| `res_con_m19_palaces_survey` | `XII-19` / `node_v12_m19_palaces_survey` | 高原意识 (`consciousness`) | `15%` | 是 | 否 | 保留 |
| `res_con_m21_spectrum` | `XII-21` / `node_v12_m21_consciousness_spectrum` | 高原意识 (`consciousness`) | `15%` | 是 | 否 | 保留 |
| `res_con_q_ch6_04` | `XII-21` / `q_v12_ch6_04_consciousness_abyss` | 高原意识 (`consciousness`) | `15%` | 是 | 否 | 保留 |
| `res_con_m24_coffin_probe` | `XII-24` / `node_v12_m24_coffin_ash_probe` | 高原意识 (`consciousness`) | `10%` | 是 | 否 | 保留 |
| `act_res_con_final_synthesis` | 主动研究（`P7`, `>=85%`, `2×L2`） | 高原意识 (`consciousness`) | `5%` | 是 | 限 1 次 | 保留 |
| **高原意识小计** | — | — | **100%** | — | — | **A/B 均精准 100%** |
| `res_pri_m05_illusion` | `XII-05` / `node_v12_m05_illusion_guard` | 原初本质 (`primordial`) | `5%` | 是 | 否 | 保留 |
| `res_pri_m14_sampling` | `XII-14` / `node_v12_m14_isolation_sampling` | 原初本质 (`primordial`) | `10%` | 是 | 否 | 保留 |
| `res_pri_anlan_jidao` | `XII-16` / `v12_boss_anlan_jidao` | 原初本质 (`primordial`) | `5%` | 是 | 否（首胜） | 保留 |
| `act_res_pri_l1_analysis` | 主动研究（`P1`, `3×L1`/次） | 原初本质 (`primordial`) | `6×5%=30%` | 是 | 限 6 次 | 保留 |
| `act_res_pri_l2_analysis` | 主动研究（`P3`, `>=30%`, `2×L2`/次） | 原初本质 (`primordial`) | `5×8%=40%` | 是 | 限 5 次 | 保留 |
| `act_res_pri_l2_deep_synthesis` | 主动研究（`P7`, `>=85%`, `4×L2`/次） | 原初本质 (`primordial`) | `2×5%=10%` | 是 | 限 2 次 | 保留（P7 解耦后畅通） |
| **原初本质小计** | — | — | **100%** | — | — | **A/B 均精准 100%** |
| `res_rev_m06_duande` | `XII-06` / `node_v12_m06_duande_counsel` | 复活机制 (`revival`) | `5%` | 是 | 否 | 保留 |
| `res_rev_m11_cycle_audit` | `XII-11` / `node_v12_m11_sacrifice_cycle_audit` | 复活机制 (`revival`) | `10%` | 是 | 否 | 保留 |
| `res_rev_boss_core_palace` | `XII-19` / `v12_boss_core_palace_emperor` | 复活机制 (`revival`) | `5%` | 路线 A 必需 | 否（首胜） | **新增主线凭证** |
| `res_rev_m20_circuit` | `XII-20` / `node_v12_m20_revival_circuit_study` | 复活机制 (`revival`) | `15%` | 是 | 否 | 保留 |
| `res_rev_q_ch6_03` | `XII-20` / `q_v12_ch6_03_slumber_court` | 复活机制 (`revival`) | `15%` | 是 | 否 | 保留 |
| `res_rev_m20_coffin_dissect` | `XII-20` / `node_v12_m20_coffin_reunion_dissection` | 复活机制 (`revival`) | `15%` | 路线 A 必需（P7 前达 65%） | 否（25s） | **新增主线替代节点** |
| `res_rev_m23_trace` | `XII-23` / `node_v12_m23_revival_trace_verify` | 复活机制 (`revival`) | `10%` | 是 | 否 | 保留 |
| `res_rev_anc_first_revival` | `XII-23` / `v12_boss_ancestor_01_gaoyang` | 复活机制 (`revival`) | `5%` | 路线 A 必需（P9 前达 80%） | 否（首胜） | **新增主线凭证** |
| `act_res_rev_ancestor_ash_decode` | 主动研究（`P8`, `>=60%`, `4黑金+5L1`/次） | 复活机制 (`revival`) | `3×5%=15%` | 路线 A 必需（达 95%） | 限 3 次 | **新增主线主动动作** |
| `act_res_rev_final_cut` | 主动研究（`P7`, `>=85%`, `2×L2`/次） | 复活机制 (`revival`) | `5%` | 路线 A 必需（达 100%） | 限 1 次 | 保留 |
| `res_rev_h01_gate` | `XII-H01` / `node_v12_h01_gate_survey` | 复活机制 (`revival`) | `5%` | **否（古地府加速）** | 否 | 保留 |
| `res_rev_h03_pipeline` | `XII-H03` / `node_v12_h03_transport_pipeline` | 复活机制 (`revival`) | `5%` | **否（古地府加速）** | 否 | 保留 |
| `res_rev_h04_decode` | `XII-H04` / `node_v12_h04_decode_revival_proof` | 复活机制 (`revival`) | `10%` | **否（古地府加速）** | 否 | 保留 |
| `res_rev_puz_netherworld` | `XII-H04` / `puz_v12_netherworld_archive_decode` | 复活机制 (`revival`) | `10%` | **否（古地府加速）** | 否 | 保留 |
| `act_res_rev_seal_analysis` | 主动研究（`P5`, `1×轮回破妄印`/次） | 复活机制 (`revival`) | `10%` | **否（古地府加速）** | 限 1 次 | 保留 |
| **复活机制合计** | — | — | **路线 A=100% / 路线 B 池 140% 封顶 100%** | — | — | **`Math.min(100, ...)` 硬封顶** |

> **防越界与防浪费精确核算**：
> 1. `normalizeV12ResearchPct`（`volume12System.ts:922-931`）与 `resolveVerifiedV12AuthorityEvidence`（`L1532, 1554`）均对三轨强制执行 `Math.min(100, ...)` 封顶，任何来源组合永远无法超过 `100%`。
> 2. `getV12ResearchActionStatus`（`L8379`）在 `curPct >= 100` 时返回 `canExecute: false`（`该研究路线已达 100%`），确保路线 B 玩家一旦借古地府来源率先达到 `100%`，系统自动锁止无需再做的耗材动作，绝不让玩家误扣黑金、L1 或 L2 材料。
> 3. 若玩家卡在 `95%` 时执行 `+10%` 动作（如 `act_res_rev_seal_analysis`），`expectedAfter = Math.min(100, 95 + 10) = 100`，`pctDelta = 5`，既有交易校验逻辑（`L1422-1431`）已原生精确支持。

---

## 4. 第三工作包：72 道痕来源解耦与 150 上限守恒设计

### 4.1 现有 72 道痕来源、分布与消耗全量核算

- **现有构成（核自 `VOLUME12_DAO_TRACE_REWARD_SOURCES`, `volume12WorldData.ts:5623-5712`）**：
  - 总来源条数：**`72` 条**；总额定点数：**`150` 点**；运行上限：**`150`**（`VOLUME12_DAO_TRACE_MAX = 150`）。
  - 消耗机制：全卷共 3 槽 9 枚共鸣印刻，**道痕消耗严格为 `0`**（`VOLUME12_RESONANCE_SLOTS` 门槛分别为 `30 / 70 / 103`；9 枚印刻门槛介于 `30 ~ 120`），外加 R29 内部阶段门槛（最高 `r29_jidao_deep >= 150`）与 `P1–P10` 门槛（最高 `P10 >= 150`）及终局 `C04_DAO_TRACE_150`。
  - **关键缺口**：主线 1–7 篇 65 条来源合计仅 **`140` 点**；古地府 7 条来源占 **`10` 点**。跳过古地府最高停留在 **`140 / 150`**，永久卡死 `P10`、`r29_jidao_deep` 与 `C04_DAO_TRACE_150`。
- **关键既定测试红线（不可破坏）**：
  - `stage_xii_batch3_3a1.test.ts:159-160`、`stage_xii_batch4_d_a.test.ts:622-624` 与 `stage_xii_batch4_c.test.ts:748-752` 均严格断言：`VOLUME12_DAO_TRACE_REWARD_SOURCES.length === 72` 且 `reduce((a,s) => a + s.amount, 0) === 150`。
  - 因此严禁新增第 73 条或将总配置池膨胀至 `160`；**必须在维持 `72 条 / 总和精确 150` 不变的前提下，将 7 条古地府道痕槽位（10 点）无净增地重分配到主线 1–7 篇既有/新增关键节点与任务上，并通过只读历史兼容白名单保护已取得旧 H 道痕的老存档**。

### 4.2 72 来源按篇章总账与 10 点净零重分配对照表

#### （一）原始 72 来源 vs 解耦后 72 来源汇总矩阵

| 篇章 / 范围 | 原始条数 | 原始点数 | 原始累计 | 调整后条数 | 调整后点数 | 调整后累计 | 净变化 |
|---|---:|---:|---:|---:|---:|---:|---:|
| 第一篇 · 魂河 (`XII-01~03`) | 6 | 7 | 7 | 6 | 7 | 7 | `0` |
| 第二篇 · 天帝葬坑 (`XII-04~06`) | 5 | 6 | 13 | 5 | 6 | 13 | `0` |
| 第三篇 · 四极浮土 (`XII-07~09`) | 6 | 7 | 20 | 6 | 7 | 20 | `0` |
| 第四篇 · 高原外围 (`XII-10~13`) | 7 | 22 | 42 | **8** | **23** | **43** | **`+1 条 / +1 点`** |
| 第五篇 · 高原缓冲 (`XII-14~17`) | 18 | 40 | 82 | **20** | **42** | **85** | **`+2 条 / +2 点`** |
| 第六篇 · 高原核心 (`XII-18~21`) | 7 | 24 | 106 | **11** | **31** | **116** | **`+4 条 / +7 点`** |
| 第七篇 · 黑暗祭坛 (`XII-22~24`) | 16 | 34 | 140 | 16 | 34 | **150** | `0` |
| 隐藏篇 · 古地府 (`XII-H01~H04`) | **7** | **10** | 150 | **0** | **0** | — | **`-7 条 / -10 点`** |
| **全卷正式白名单总计** | **72** | **150** | **150** | **72** | **150** | **150** | **净变化 0（条数 72 / 总和 150 守恒）** |

> 注：`XII-24` 节点 `dao_node_m24` (`+2`) 位于 `XII-24` 战前探察（`P9` 即可进入完成），与 `XII-23` 共同达成精确 `150`；所有 `150` 点均在 `P10` 与 `r29_jidao_deep` 及 `triggerAltarFinalBattle` **之前**合法集齐。

#### （二）重分配明细（原始 7 条 `-10` → 调整后 7 条 `+10`，其余 65 条主线来源原封不动）

| 原古地府来源 ID（移出正式 72 表，迁入只读兼容表） | 原点数 | 目标地图 | 替代主线来源 ID（写入正式 72 表） | 触发类型与目标 ID | 新点数 | 所在篇章 |
|---|---:|---|---|---|---:|---|
| `dao_node_h01` | `-1` | `xii_h01` | `dao_quest_ch4_03` | `quest` / `q_v12_ch4_03_samsara_sea` | `+1` | 第四篇 `XII-12`（轮回海投影主线） |
| `dao_node_h02` | `-1` | `xii_h02` | `dao_quest_ch5_01` | `quest` / `q_v12_ch5_01_infection_plain` | `+1` | 第五篇 `XII-14`（首批十凶主线） |
| `dao_node_h03` | `-1` | `xii_h03` | `dao_quest_ch5_02` | `quest` / `q_v12_ch5_02_ten_fiends_domain` | `+1` | 第五篇 `XII-15`（十凶中段主线） |
| `dao_node_h04` | `-2` | `xii_h04` | `dao_quest_ch6_01` | `quest` / `q_v12_ch6_01_bastion` | `+1` | 第六篇 `XII-18`（万帝镇守城主线） |
| `dao_puz_h04` | `-2` | `xii_h04` | `dao_quest_ch6_02` | `quest` / `q_v12_ch6_02_stone_palaces` | `+1` | 第六篇 `XII-19`（黑暗石殿群主线） |
| `dao_boss_netherworld` | `-2` | `xii_h04` | `dao_node_m20_dissect` | `node` / `node_v12_m20_coffin_reunion_dissection` | `+3` | 第六篇 `XII-20`（古棺复活回路深剖） |
| `dao_quest_h04` | `-1` | `xii_h04` | `dao_quest_ch6_05` | `quest` / `q_v12_ch6_05_severed_vein_survey` | `+2` | 第六篇 `XII-21`（P7 断脉定标主线） |
| **合计移除** | **`-10`** | — | **合计分配** | — | **`+10`** | **净变化：`+10 - 10 = 0`** |

> 说明：`node_v12_m18_perimeter_seal_telemetry` 与 `node_v12_m19_palace_anomaly_array` 故意维持 **0 道痕**，以保留既有测试 `stage_xii_batch4_c.test.ts:344`（`C-02`）中“Batch4-C 认知节点 0 道痕”的精确断言不被破坏。

#### （三）各权能/境界阶段道痕门槛与新分配可达性校验

| 阶段节点 | 需求道痕 | 路线 A 此时累计道痕 | 路线 B（新档）累计道痕 | 校验结果 |
|---|---:|---:|---:|---|
| `P1` / `xiandi_refined` | `5` | `7` | `7` | 充裕通过 |
| `xiandi_peak` / `P2` / `r29_half_jidao_1` | `12 / 15 / 20` | `20` | `20` | 精准通过 |
| `P3` / `r29_half_jidao_2` / `r29_half_jidao_3` | `40 / 30 / 42` | `43` | `43` | 精准通过 |
| `P4` / `r29_half_jidao_4` / `r29_half_jidao_5` | `55 / 55 / 68` | `43..85` | `43..85` | 精准通过 |
| `P5` / `r29_half_jidao_6` | `80 / 80` | `85` | `85` | 充裕通过 |
| `P6` / `r29_half_jidao_7` | `90 / 92` | `97` | `97` | 充裕通过 |
| `P7` / `slot_combat` / `r29_half_jidao_8` | `103 / 103 / 105` | `114`（P7 L3 后 `116`） | `114`（P7 L3 后 `116`） | 充裕通过 |
| `P8` / `r29_half_jidao_9` | `120 / 120` | `130` | `130` | 充裕通过 |
| `P9` / `r29_jidao_initial` | `130 / 130` | `130 + 1+ 5 + 3 = 139` | `130 + 1 + 5 + 3 = 139` | 充裕通过 |
| `r29_jidao_steady` / `r29_jidao_deep` / `P10` / `C04` | `140 / 150 / 150 / 150` | **`150`** | **`150`** | **全满达标、零超限** |

#### （四）旧档道痕零丢失与 150 防超限机制

- 新增只读历史兼容映射 **`VOLUME12_LEGACY_H_DAO_COMPAT_MAP`**（独立于 `VOLUME12_DAO_TRACE_REWARD_SOURCES` 72 条正式数组，含 `dao_node_h01..dao_quest_h04` 共 7 个历史 ID）。
- **`recordV12DaoTraceSource`** 仅检索 `VOLUME12_DAO_TRACE_SOURCE_MAP`（72 条主线表），新流程完成 H01–H04 **不再发放道痕**。
- **`resolveVerifiedV12AuthorityEvidence`** 对 `input.daoTraceSourcesRecorded` 中已合法记录并经 `isV12WorldTriggerVerified` 核验通过的历史 H 源 ID，查阅 `VOLUME12_DAO_TRACE_SOURCE_MAP[id] ?? VOLUME12_LEGACY_H_DAO_COMPAT_MAP[id]`，保证老存档的旧 H 道痕 **1 点都不扣减**。
- 当老存档后续补领主线重分配的 7 项来源导致总分超过 `150` 时，既有 `recordV12DaoTraceSourceInternal`（`volume12System.ts:8038-8122`）自动将道痕封顶在 **`150`**，并将超额部分（至多 `10` 点）单向写入 `daoTraceOverflowSourcesRecorded` 并转化为 **`mat_v12_dao_trace_residue`（余痕精魄）**，绝不突破 150 上限。

---

## 5. 第四工作包：古地府 H01–H04 专属奖励重新定位清单

解耦后，古地府必须是一条**“绝对可选、但探完明显更顺、收益真实且不坏规则”**的高价值隐藏探索支线。设计 5 类核心专属收益：

| 奖励模块 | 获取阶段 / 节点 | 具体数值与机制定位 | 是否主线必需 | 边界校验（`Mgear/Resist/C01–C11`） |
|---|---|---|---|---|
| **1. 复兴研究大幅提效（40% 先发池）** | `H01` (`+5%`), `H03` (`+5%`), `H04` 节点 (`+10%`), `H04` 谜题 (`+10%`), `剖析轮回破妄印` (`+10%`) | 在 `P5` 阶段即可先手将 `revivalPct` 推进 `+40%`，**直接省去后续 `XII-23` 3 轮主动耗材研究（省 `12×万帝黑金 + 15×L1`）与/或 `act_res_rev_final_cut`（省 `2×L2`）** | 否 | 严格受 `<= 100%` 封顶；不突破研究总上限 |
| **2. 独家支线炼丹配方：《幽冥定魂清露》** (`craft_v12_h_mingxin_lotus_pill`) | 完成 `q_v12_h04_samsara_source` 后解锁（`flag_v12_netherworld_evidence_found`） | 丹道 `Lv.95`、`P5` 可炼制（`durationSec: 7.5s`）：消耗 **`mat_v12_soul_sand × 4 + herb_v12_soul_calming_grass × 2`** 产出既有 **`pill_v12_pure_lotus_dew × 1`**（-65 侵蚀圣露），**完全省去常规配方所需的 2 枚 `L1 污染碎片`** | 否 | 直接纳入统一权威配方表 **`VOLUME12_RECIPES`**（`6 -> 7`，并由 `CRAFTING_RECIPES` 与 `allV12Recipes` 统一聚合）；仅产出既有常规丹药，不破 `0.85` 抗蚀上限 |
| **3. 专属秘戒：`V12-T2·幽冥归流戒`** (`eq_v12_t2_nether_account_ring`) | `XII-H04` 归流（`P6 + coreReturnVerified`）解锁锻造 | 保持 `T2` 属性（自动入 `ring2/5/6` 安全空槽），在 `H01~H04` 与 `XII-20/21` 环境侵蚀 **`×0.92`**、战斗机制减伤 **`-0.05`** | 否 | 已验证路线 A 靠 4 件 T3 + 其他 T2 已达 `M_gear = 12.5` 封顶，不阻塞成长 |
| **4. 两枚古地府专属强力共鸣印刻** | ① `幽冥定盘印` (`slot_explore`, `flag_v12_netherworld_chain_complete`)<br>② `镇祖定岳印` (`slot_combat`, `coreReturnVerified`) | ① 在 `H01~H04` 与 `M18~M21` 非 Boss 战 `offenseMult +0.10`<br>② 在 `XII-23` 十祖本体战削弱始祖护盾减伤/回血效能 **`15%`**（全卷唯一十祖机制削弱印刻！） | 否 | 主线槽位 `slot_combat` 已解除 `coreReturnVerified` 硬锁，路线 A 仍可自由使用 `断脉裂穹印`/`刹那锚源印` |
| **5. 独家调查档案、资源减负与归流实体回馈** | `H01~H04` 各节点 + 镇魂帝 + `q_v12_h04_core_return` | ① **`轮回破妄印` 改为仅由 `puz_v12_netherworld_archive_decode` 唯一发放 1 枚**（消除三处重复发放导致 2 枚带词条卡死背包的非阻断 Bug）；<br>② `H01`~`H04` 各节点维持既有 `1%` 随机属性快照 + 累计 `6,000,000` 铜钱；<br>③ **`v12_boss_netherworld_sovereign`**（`P5` 可刷，40m 冷却）补齐 **100% 掉 `2–3` 枚 L1 碎片** + 原 90% 净世莲心露；<br>④ **`q_v12_h04_core_return`**：由原 `copper: 0` 补充为 **`30,000,000` 铜钱 + `pill_v12_pure_lotus_dew × 2` + `mat_v12_dao_trace_residue × 3`**；<br>⑤ 保留独立成就 `ach_v12_netherworld_archive` + 解锁深度档案与十祖复生情报线索 | 否 | ① `mat_v12_dao_trace_residue × 3` 不增加任何道痕点数、非关键锻材；② 仅补 L1 与常规净蚀露，绝不越界送 `L2` 或终局凭证 |

> **核心定位兑现**：路线 B 通过提前 40% 复活研究 + 省 12 黑金 / 15 L1 / 2 L2 + 省 L1 炼净世莲心露 + `幽冥归流戒` 核心减蚀 + `镇祖定岳印` 十祖战 **15% 护盾回血削弱**，获得巨大战备、资源与战术优势；但路线 A 凭借主线积累同样 100% 通关且难度合理可控。

### 5.1 古地府资源经济核算（镇魂帝重复挑战与《幽冥定魂清露》平衡性论证）

为验证新增收益不制造“无限刷取”或破坏后期主线材料价值，逐项核定全卷源码数值如下：

1. **镇魂帝重复挑战的理论 `L1` 碎片产出（`v12_boss_netherworld_sovereign`, `volume12WorldData.ts:2895-2927`）**：
   - **刷新周期与击杀上限**：`respawnSec: 2400`（`40 分钟/次`），理论节奏上限为 **`1.5 次/小时`**、每日 24 小时连续满转上限为 **`36 次/天`**（实测不含战斗耗时）。
   - **每小时理论 `L1` 产出**：按 `chance: 1.0, minQty: 2, maxQty: 3`（单次期望 **`2.5 枚`**），理论每小时期望产出 = `1.5 × 2.5 = 3.75 枚/小时`（区间 `3.0 ~ 4.5 枚/小时`，单小时整次为 1–2 杀即 `2–6` 枚）。
   - **每日连续挑战理论产出**：`36 次/天 × [2, 3]` = **`72 ~ 108 枚/天`**（期望 **`90 枚/天`**）。
   - **与既有主线同阶获取率对照**：
     - **`XII-03` 守关仙帝 (`v12_boss_soul_river_emperor`)**：`P1` 即开启，`respawnSec: 1800`（`30 分钟` = `2 次/小时`、`48 次/天`），100% 掉 `2–4 枚`（期望 `3.0` 枚/次）→ **`6.0 枚/小时`**、**`144 枚/天`**（`96~192 枚/天`）；
     - **主线三采集副产**（`gather_v12_soul_sand` 6.0s×0.18、`gather_v12_burial_iron` 6.2s×0.20、`gather_v12_star_vein_gold` 6.5s×0.22）：如 `XII-07` 每小时 `553.8 次 × 0.22 ≈ 121.8 枚/小时`（约 **`2,924 枚/天`**，搭配 `玄渊析矿印` 更高）；
     - **日常精英刷取**（如 `XII-11` 复生诡异仙王，无 40 分钟长冷却，每次 `0.8 × 2.5 = 2.0 枚/杀`）。
     - **结论**：镇魂帝的 `3.75 枚/小时`（`90 枚/天`）不仅低于早先 `P1` 即可刷的 `XII-03` Boss（`6.0 枚/小时`），更仅为常规挂机采集副产的 **~3%**，绝非高爆率无限刷坑点，只提供通关 `H04` 时的稳定保底补给。
2. **新配方《幽冥定魂清露》材料成本与采集来源全链核算**：
   - **单次材料成本与工时**：消耗 **`mat_v12_soul_sand × 4` + `herb_v12_soul_calming_grass × 2`**（`L1` 消耗为 **`0`**，`durationSec: 7.5s`），产出 `pill_v12_pure_lotus_dew × 1`（`-65` 侵蚀）。对比主线常规配方 `craft_v12_pure_lotus_dew`（`herb × 3 + L1 × 2`, `6.0s`），新配方用 **`+4 枚沉魂砂`** 置换 **`-2 枚 L1 碎片 - 1 株镇魂草`** 且炼制单耗时增加 `1.5s`。
   - **沉魂砂（`mat_v12_soul_sand`）来源与效率**：
     - 采集：`gather_v12_soul_sand`（`XII-01 万魂渡口`，`fishing Lv.90`，`6.0s/次`，产出 `[1, 2]` 均值 `1.5 枚/次`，附 `0.18` 掉 `L1`）→ **`600 次/小时 × 1.5 = 900 枚/小时`**（`21,600 枚/天`）；单次配方所需 `4 枚` 约合 **`16.0s`** 采集工时。
     - 怪物：`XII-01`（`0.9 枚/杀`）、`XII-02`（`2.125 枚/杀`）、`XII-H01`（`0.975 枚/杀`）。
   - **镇魂清心草（`herb_v12_soul_calming_grass`）来源与效率**：
     - 采集：`gather_v12_spirit_herb`（`XII-12 纪元轮回海`，`herbalism Lv.100`，`7.0s/次`，产出 `[1, 2]` 均值 `1.5 株/次`）→ **`514.3 次/小时 × 1.5 = 771.4 株/小时`**（`18,514 株/天`）；单次配方所需 `2 株` 约合 **`9.33s`** 采集工时。
     - **关键卡口**：`XII-H01~H04` **均不产出镇魂清心草**，玩家仍必须先突破至主线第四篇 `XII-12` 才可采集该核心草药。
   - **自给全链效率对照**：新配方自采自炼单瓶耗时 `16.0s(砂) + 9.33s(草) + 7.5s(炼) = 32.83s`（极限 **`~109.7 瓶/小时`**），对比常规配方按采集副产拿 `L1`（`~59.1s/2枚` + `14s(3草)` + `6s(炼) ≈ 79.1s`，极限 `~45.5 瓶/小时`；若靠 `L1` 存货仅算采草+炼丹则为 `20s/瓶`、`180 瓶/小时`）——新配方合理提升了全流程净蚀补给舒适度，而未脱离采集循环。
3. **全卷 `L1`、沉魂砂与镇魂草的主要消耗总账（核自 `volume12WorldData.ts:485-535, 2294-2514, 5781-5848`）**：
   - **R29 前期突破刚性总耗**：`xiandi_refined(2)` + `xiandi_peak(4)` + `r29_half_jidao_1(5)` + `r29_half_jidao_2(10)` + `r29_half_jidao_3(15)` = **`36 枚 L1`**（自 `r29_half_jidao_4` 至 `r29_jidao_deep` 全部改耗 `L2` 样本，共计 `177 份 L2`）；
   - **主动研究 `L1` 总耗**：`act_res_pri_l1_analysis`（`6 × 3 = 18 枚 L1`）+ 新增 `act_res_rev_ancestor_ash_decode`（路线 A 需 `3 × 5 = 15 枚 L1`；路线 B 可免除）= **`33 枚 L1`（路线 A）/ `18 枚 L1`（路线 B）**。即全卷结构性 `L1` 刚性需求仅 **`69 枚`（路线 A）/ `54 枚`（路线 B）**！
   - **装备制作消耗**：全卷 11 件可锻造装备 **`L1` 消耗为 `0 枚`**；`mat_v12_soul_sand` 仅一次性消耗 `6`（`T1 剑`）+ `8`（`幽冥归流戒`，路线 B）= 至多 `14 枚`；`herb_v12_soul_calming_grass` 仅一次性消耗 `6 株`（`T2 束心带`）。
   - **其他丹药消耗**：基础净蚀丹 `craft_v12_clear_origin_elixir`（`-40` 侵蚀）消耗 `2 镇魂草 + 2 沉魂砂`（`0 L1`）；高阶常规配方 `craft_v12_pure_lotus_dew`（`-65` 侵蚀）消耗 `3 镇魂草 + 2 L1`。
4. **经济影响综合判定（第 6、7 问结论）**：
   - **不形成恶意无限刷取/低成本破坏主线循环**：镇魂帝 `3.75 枚/小时` 低于早先 `XII-03` Boss 且受 40 分钟长冷却约束；新配方仍受 `XII-12` 主线草药供给制约，且产出物 `pill_v12_pure_lotus_dew` 仅作用于不祥侵蚀清零（`v12Corruption >= 0`），不突破 `0.85` 抗蚀上限、不转化修为/战力/道痕，也无法反向拆解或换取 `L2`。
   - **不影响后续主线长期成长与核心材料价值**：全卷结构性 `L1` 缺口仅 `54–69 枚`，玩家进入 `XII-14` 后真正决定中后期突破节奏与终局准备的核心硬通货是 **`mat_v12_primordial_l2_sample`（刚性需求 `199 份`）与 `mat_v12_core_black_gold`（装备/研究）**。新配方反而是为中后期本会大量冗余积压的 `mat_v12_soul_sand` 开辟专属消耗出口，在零破坏后期材料价值的前提下兑现古地府高价值续航回报。

---

## 6. 第五工作包：路线 A（零古地府）vs 路线 B（完整古地府）全维度对照

| 对照维度 | 路线 A：完全不探索古地府（不解锁 H01–H04） | 路线 B：完整探索古地府（H01–H04 + 归流） | 是否越权/破限检查 |
|---|---|---|---|
| **地图解锁** | 解锁主线 24 张正式图（`XII-01 ~ XII-24`），`XII-H01~H04` 全程保持未解锁/未入内 | 解锁全部 28 张图（含 `XII-H01 ~ XII-H04`） | 路线 A 正常打通 `XII-24`；路线 B 不提前开 `XII-22~24` |
| **核心三层推进** | 正常完成 L1 (`XII-18/19`) → L2 (`XII-20/21` + `m20_coffin_dissect` + `deep_vein_cross_verify`) → L3 (`severed_vein_topology`) | 完成 L1 + 可选 `H04` 归流核心 + L2 + L3，界面额外显示“双线互证就绪” | 路线 A `coreProgression` 3 层全部 `true` |
| **P7 权能授予** | 完成第六篇 L1/L2 主线 + 道痕 `114 >= 103` + 研究 `85%/20%/65%` → **正常获 `P7`** | 同左基础 + 复活研究先手更早达标 → **正常获 `P7`** | 路线 B 单通 H04 在 P5 下绝不提前授 P6/P7 |
| **复活研究进度与池口径** | 调整后主线总池（自然 `80%` + 主动 `20%`）= **`100%`** | 主线池 `100%` + 古地府 `40%` = 理论总毛池 **`140%`**，按 `Math.min(100, ...)` **实际封顶 `100%`**（至高省 `12黑金 + 15 L1 + 2 L2`） | 均精确 ≤ `100%`，零超限、零不改成本降门槛 |
| **意识 / 原初研究** | `100% / 100%` | `100% / 100%` | 完全一致 |
| **道痕总量（`P10 / C04`）** | 主线 72 项全量来源精确 **`150 / 150`**（Ch6 末 `116`，`XII-22` 末 `130`，`XII-23/24探` `150`） | 主线 72 项来源精确 **`150 / 150`**（H01–H04 为 0 新道痕；老档有兼容保护并转溢出精魄） | 均严格 = `150` |
| **R29 内部 13 阶突破** | 严格遵循 `VOLUME12_R29_CANONICAL_STAGES` 内部 13 阶（`1 + 9 + 3`）突破至 `r29_jidao_deep`（`M_realm = 300.0`） | 同左 | 境界与 13 阶结构 0 改变 |
| **共鸣槽位与印刻** | **3 槽全解锁**（`slot_combat` 不再锁 H04）；可装备 8 枚非 H 印刻（含 `断脉裂穹印`、`刹那锚源印`） | **3 槽全解锁**；可用全部 9 枚印刻（额外专享 `幽冥定盘印` + **`镇祖定岳印` 十祖 15% 削弱**） | 无印刻槽位硬死角 |
| **关键装备与 `M_gear`** | 4 件 T3 + 3 件 T2（缺幽冥归流戒）→ 仍达 **`M_gear = 12.5` 上限** | 全部 5 件关键装（含 **幽冥归流戒** 核心减蚀 `×0.92` & 减伤 `-0.05`）→ **`M_gear = 12.5`** | 未改 `M_gear` 12.5 上限 |
| **抗蚀与丹药补给** | 正常炼制 `清源稳神丹`、`净世莲心露`（需 L1），全抗蚀最高 `0.85` | 同上 `0.85` 上限 + 解锁 **《幽冥定魂清露》免 L1 配方** + 镇魂帝稳定产出 L1/莲心露 | 抗蚀函数与 `0.85` 封顶 0 改变 |
| **XII-24 与真结局** | 满足 `C01–C11` 全部 11 项条件 → 路线 A/B 破源窗 → 手动在线击败高原意识 → **触发 `shatter_origin`** | 额外携带 `镇祖定岳印` 轻松压制十祖 + 更高丹药续航 → **触发 `shatter_origin`**（绝不绕过任何条件） | 均遵守手动触发与在线禁代打 |

---

## 7. 第六工作包：10 项旧存档兼容性场景与在线/离线一致性设计

### 7.1 10 项核心边界与兼容性场景审查

1. **场景 1 · 旧存档已经完成 `H04`（含已归流或未归流）**：
   - `cloneVolume12State` 与 `resolveVerifiedBatch4CCoreAndNetherworld` 完整保留 `netherworldDarkLine`、`coreReturnVerified`、`archiveDecoded`、`sovereignDefeated`、`轮回破妄印`、已造/已穿 `幽冥归流戒`、`镇祖定岳印`、`幽冥定盘印` 及 `ach_v12_netherworld_archive`，**零重置、零损失**。
2. **场景 2 · 旧存档已经解锁 `P6` 但未完成 `H04`**：
   - 读取存档或触发 `syncVolume12Progress` 后，`authorityLevel === 'P6'` 完全合法保持不变；玩家直接在 `XII-20` 开启新节点 `node_v12_m20_coffin_reunion_dissection`，完成后完成 `m21_deep_vein_cross_verify` 即刻合法晋升 **`P7`**，不再要求回头做古地府。
3. **场景 3 · 旧存档已完成复活研究部分进度（含 Schema 9 旧布尔与 Batch3-3A1 百分比）**：
   - 保留 `VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES`（`legacy_rev_netherworld = 25%`, `legacy_rev_cracked = 50%`）。
   - 在 `LEGACY_RULE_OVERLAP_NATURAL_SOURCES.legacy_rev_cracked` 不将尚未完成的新节点 `res_rev_m20_coffin_dissect` 预划归为“与旧档重叠而剥夺”，使老玩家补做 `node_v12_m20_coffin_reunion_dissection` 时可合法正常获得 `+15%`，并通过 `Math.min(100, ...)` 确保永不突破 `100%`；同时保持“旧进度只升不降（`Math.max` 保底）”与单向流水校验。
4. **场景 4 · 旧存档已经取得部分古地府道痕（如已获 `dao_node_h01..h03` 等 1–10 点）**：
   - `resolveVerifiedV12AuthorityEvidence` 通过 `VOLUME12_LEGACY_H_DAO_COMPAT_MAP` 承认旧档 `daoTraceSourcesRecorded` 中已录且经世界触发验证的 `dao_node_h01..dao_quest_h04`，老存档一分道痕不丢；当老存档后续再触发重分配的 7 条新主线道痕源导致累计超过 `150` 时，超出部分自动进入 `daoTraceOverflowSourcesRecorded` 并单向产出 `余痕精魄`，总道痕严格封顶 `150`。
5. **场景 5 · 旧存档已进入高原外围（`P2~P4`，已领过 `q_v12_ch4_03` / `ch5_01` / `ch5_02`）**：
   - 在 `syncVolume12Progress`（`L7758-7769`）新增**一次性幂等回填扫描**：检测 7 项新分配主线道痕源与 `res_rev_boss_core_palace` / `res_rev_anc_first_revival` —— 若旧档的 `quests[id].status === 'claimed'` 或 `defeatedBosses` 已包含对应目标且尚未登记该源 ID，自动调用 `recordV12DaoTraceSource(..., { settledVia, now })` 与 `recordV12ResearchSource(...)` 幂等补记（已记录者白名单跳过，绝不重复）。
6. **场景 6 · 旧存档已经进入高原核心（`P5~P6`）**：
   - 幂等回填自动补齐已完成的 `q_v12_ch6_01` / `ch6_02` / `v12_boss_core_palace_emperor` 对应的道痕与 +5% 复活研究；可无缝在 `XII-20` 解锁推进 `node_v12_m20_coffin_reunion_dissection` 并直达 `P7`。
7. **场景 7 · 旧存档已经达到 `P7`**：
   - 新版 `P7` 条件为原 `P7` 条件去掉 `h04Returned` 的严格真子集，故所有已达 `P7` 老存档 100% 继续满足 `evaluateV12AuthorityTierEvidence('P7')`，绝不发生 `fail_closed_reconcile` 意外降级。
8. **场景 8 · 在线探索与离线结算交替**：
   - 无论玩家在线启动 `node_v12_m20_coffin_reunion_dissection`（25s）后切离线，还是离线跨 24h 边界返回，均通过 `tickExplorationTimers` -> `checkV12OperationAuthority` & `isNodePrereqMet` -> `finalizeNodeCompletion` -> `settleV12ExplorationRewards` -> `syncVolume12Progress(..., { settledVia })` 同一通道结算，`daoTraceInsight`、`researchProgress` 与 `coreProgression.evidenceRecords[].settledVia` 严格一致。
9. **场景 9 · H 地图重复进入、重复调查、重复领取奖励**：
   - 节点全部非 `repeatable`（`completedNodes` 拦截二次完成）；谜题受 `prog.solved` 拦截；`VOLUME12_LEGACY_H_DAO_COMPAT_MAP` 仅认已记录 ID 且永远不开放写入新发放；研究受 `researchSourcesRecorded` 去重；`v12_boss_netherworld_sovereign` 重刷只掉常规战利品，不重复给成就/破妄印/研究/道痕。
10. **场景 10 · 古地府支线未完成但主线已完成（`shatter_origin` 真结局后回头补探）**：
    - 经核查 `resolveV12AuthoritativeEndingState`（`volume12System.ts:2923-2940`）：达成真结局 `shatter_origin` 后状态为 `status: 'PLAYABLE'`、`endingLocked: true`、`isGlobalReadOnly: false`（仅 `corruption_ending` 坏结局或证据冲突为 `isGlobalReadOnly: true`）。
    - 因此，真结局后玩家仍可自由触发古地府 `XII-H01~H04`、解谜、击败镇魂帝、获取归流秘戒与支线成就，**不会改写 `endingReached === 'shatter_origin'`，也不会解锁任何坏结局或超上限能力**；若玩家处于 `corruption_ending` 全局只读态，则 `checkGlobalSaveWriteAccess` 一视同仁锁定写操作。

### 7.2 在线/离线一致性设计规范

| 子系统 | 在线入口 | 离线入口 | 一致性保证方案 |
|---|---|---|---|
| **P7 权能晋升** | `advanceV12AuthorityLevel` / `tryAdvanceV12AuthorityStep` | `syncVolume12Progress(..., { settledVia: 'offline' })` | 统一调用 `evaluateV12AuthorityTierEvidence`（不含 `h04Returned`）与 `reconcileV12AuthorityProgress` |
| **新增 `m20` 剖解节点** | `startTimedExploration` + `advanceGame` → `tickExplorationTimers` | `calculateAndApplyOfflineProgress` → `tickExplorationTimers` | 共用 `checkV12OperationAuthority`、`isNodePrereqMet`、`getV12ExplorationSpeedMultiplier`、`settleV12ExplorationRewards` |
| **复活研究新增源** | `recordV12BossVictory` / `settleV12ExplorationRewards` | `offlineSystem.ts:1585` / `tickExplorationTimers` | 均通过白名单去重 + `syncVolume12Progress` 幂等补记；`act_res_rev_ancestor_ash_decode` 限在线消费材料（与其余 6 项主动研究一致） |
| **道痕 72 源 & 溢出** | `settleV12ExplorationRewards` / `settleV12QuestRewards` / `settleV12BossVictoryRewards` | `tickExplorationTimers` / `syncVolume12Progress(..., { settledVia: 'offline' })` | `settledVia` 完整透传至 `daoTraceOverflowSourcesRecorded`，老档兼容表在双端一致校验 |
| **H01~H04 归流奖励** | `claimQuestReward('q_v12_h04_core_return')` | `syncVolume12Progress(..., { settledVia: 'offline' })` | 在线领奖放行 `copper/pills/residue`；`coreReturnVerified` 双端只从世界记录重算，禁止离线自造 |

---

## 8. 设计边界校验、影响范围与风险清单

### 8.1 禁止改动红线逐项复核（100% 遵守）

- **不修改 R00–R29 30 境与 R29 内部 13 阶结构**：`REALMS.length === 30` 与已冻结的 `VOLUME12_R29_CANONICAL_STAGES`（`1 + 9 + 3 = 13` 阶，含既定 `xiandi_refined`/`xiandi_peak` 前置过渡校验）0 变动，不新增 R30/R31。
- **不新增 R30/R31**：0 新增。
- **不修改抗蚀函数及 `0.85` 总上限**：`V12_CORRUPTION_RESIST_CAP = 0.85` 与公式 0 变动（古地府仅允许用《沉魂砂》替代 L1 制作既有常规 `pill_v12_pure_lotus_dew`）。
- **不修改 72 道痕来源数量与 150 上限**：正式表严格保留 `72 条 / 总和 150 / 上限 150`。
- **不降低最终成长成本、不修改 11 项祭坛条件、不修改终局状态机**：`C01–C11`、`seal_darkness → shatter_origin` 单向升级、35s/20s 窗口、十祖分类、在线击败高原意识、不替代石昊最终战及任何顶级人物真身全部原封未动。
- **不在本批次顺手处理无关议题**：`mat_v12_primordial_l2_sample` 总体产出节奏（199 份 P1 问题）、十祖战斗机制差异化、免费 `-40` 净蚀按钮重构、祭坛 HUD 合并均明确保留给后续 `XII-CONTENT-02~07` 独立批次，不在本次混合改动。

### 8.2 正式内容注册表统一原则与实施影响清单（R1-02 修订冻结）

#### （一）正式内容注册表统一原则（废除旁路分区规避）

1. **原设计纠偏**：初稿曾建议以独立旁路导出（`VOLUME12_CONTENT01_EXTRA_NODES` / `VOLUME12_NETHERWORLD_BONUS_RECIPES`）仅合并至外层全局表以规避 `stage_xii_map_01.test.ts` 的 `33` / `6` 长度断言。**核实源码后证实该做法存在系统分裂隐患**：
   - [`volume12System.ts`](file:///home/antigravity/deppinthesky128/wdcs-guaji-design-01/src/game/systems/volume12System.ts#L5168)（`checkV12OperationAuthority` `L5168`）与 [`volume12System.ts:9045`](file:///home/antigravity/deppinthesky128/wdcs-guaji-design-01/src/game/systems/volume12System.ts#L9045)（`getV12CoreAndNetherworldOverview`）直接查询 **`VOLUME12_NODES`**（而非 `EXPLORATION_NODES`）；若新节点不在 `VOLUME12_NODES` 中，`checkV12OperationAuthority` 对 `node_v12_m20_coffin_reunion_dissection` 将落入默认 `P10` 兜底而锁死 `P6` 玩家！
   - [`volume12System.ts:10788-10791`](file:///home/antigravity/deppinthesky128/wdcs-guaji-design-01/src/game/systems/volume12System.ts#L10788-L10791) 直接聚合 `VOLUME12_RECIPES` 构建第十二卷配方台账；若旁路配方未接入则台账统计与材料引导缺失。
2. **统一原则与预期新数量**：
   - 新增正式主线探索节点 `node_v12_m20_coffin_reunion_dissection` **直接注册入唯一权威表 `VOLUME12_NODES`**（预期长度 `33 -> 34`）。
   - 新增正式配方 `craft_v12_h_mingxin_lotus_pill` **直接注册入唯一权威表 `VOLUME12_RECIPES`**（预期长度 `6 -> 7`）。
   - 原 `VOLUME12_NODES.length === 33` 与 `VOLUME12_RECIPES.length === 6` **不再作为必须保持的游戏不变量**；实施批次应直接更新 `stage_xii_map_01.test.ts:767, 769` 为实际注册表数量（预期分别为 `7` 与 `34`，最终以实际注册表结构为准；`stage_xi17_p2f3_c1_civ_tier_relics.test.ts:624` 的 `607 + VOLUME12_NODES.length` 亦天然自动兼容）。
   - **单一真实来源消费者全链路验证**（确保全端无盲区）：

| 正式内容类型 | 唯一权威聚合表 | 已核实全量消费系统与入口 | 一致性保证 |
|---|---|---|---|
| **探索节点** (`VOLUME12_NODES` → `34`) | `VOLUME12_NODES`（`volume12WorldData.ts`）→ 全局 `EXPLORATION_NODES` / `EXPLORATION_NODE_MAP` / `getMapExplorationNodes`（`explorationData.ts:1396-1405`） | ① **权能与核心概览**：`volume12System.ts:5168, 9045`（直接读 `VOLUME12_NODES`）；<br>② **地图索引 & UI**：`ExplorationView.tsx:412`、`DeveloperDiagnosticsView.tsx:142,184`；<br>③ **在线探索**：`explorationSystem.ts:401-1938`；<br>④ **离线探索结算**：`offlineSystem.ts` → `tickExplorationTimers`（`explorationSystem.ts:1303`）；<br>⑤ **任务/奖励/天赋**：`questSystem.ts:247,367,1678`、`settleV12ExplorationRewards`、`talentsSystem.ts` | 新增节点同时存在于 `VOLUME12_NODES` 与 `EXPLORATION_NODE_MAP`，任何消费者绝无找不到节点的分裂状态 |
| **炼丹/锻造配方** (`VOLUME12_RECIPES` → `7`) | `VOLUME12_RECIPES`（`volume12WorldData.ts`）→ 全局 `CRAFTING_RECIPES`（`skills.ts:1606`）& `allV12Recipes`（`volume12System.ts:10789`） | ① **在线炼丹/工坊**：`engine.ts:168,1129`、`realmSystem.ts:167`；<br>② **离线炼丹挂机**：`offlineSystem.ts:766`（读 `CRAFTING_RECIPES`）；<br>③ **UI 与侧边栏**：`RightSidebar.tsx:62`、`Volume12View.tsx`、`getV12GatheringLedgerOverview`（`volume12System.ts:10788`）；<br>④ **解锁/防伪/补给**：`modSystem.ts:617`、`pityAndSupplySystem.ts:258,377,651`、`idleSimulatorSystem.ts:143`、`checkV12RecipeAuthority` | 在线、离线、V12 材料台账与侧边栏读取完全一致的配方权威集 |

#### （二）实施阶段预计影响文件清单与风险缓解

| 预计受影响文件 | 影响类型 | 风险说明与缓解措施 |
|---|---|---|
| `src/game/data/volume12WorldData.ts` | 数据调整 | ① `72` 道痕数组替换 7 条 H 项并新增导出 `VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES`；② 新增 `node_v12_m20_coffin_reunion_dissection`（`skipV12StatSnapshotBonus: true` + `randomStatBonusPct: 0.01`）**直接注册入 `VOLUME12_NODES`**（`33 -> 34`）；③ 新增 `craft_v12_h_mingxin_lotus_pill`**直接注册入 `VOLUME12_RECIPES`**（`6 -> 7`）；④ 新增 3 条 `revival` 自然源 + 1 条主动研究动作 `act_res_rev_ancestor_ash_decode`；⑤ 移除 `m21` 两节点、`q_v12_ch6_05`、`slot_combat` 对 H04/归流的强制要求；⑥ 仅保留 `puz_v12_netherworld_archive_decode` **唯一发放 1 枚** `轮回破妄印`，移除 `v12_boss_netherworld_sovereign` 与 `q_v12_h04_samsara_source` 重复发放。 |
| `src/game/systems/volume12System.ts` | 核心系统解耦 | 修改 `resolveVerifiedBatch4CCoreAndNetherworld`、`resolveVerifiedV12AuthorityEvidence`、`evaluateV12AuthorityTierEvidence('P7')`、`checkV12OperationAuthority`、`syncVolume12Progress` 幂等回填。**高风险点**：必须保证既有防伪造（如伪造 `authorityLevel`、无凭证交易、孤立 H04 跳级 P7）拦截率 100% 不退化。 |
| `src/components/Volume12View.tsx` | UI 文案与徽标同步 | 更新第 4 栏“暗线·古地府”标签与 Batch4-C 面板说明文字，保持所有 `data-testid` 兼容既有 SSR 测试。 |
| 既有测试适配清单（实施批次同步范围） | 测试对齐 | ① `stage_xii_batch4_c.test.ts`：`C-01` L292 原本断言“无 H04 必拒 P7”、`C-05` L550-555 部分断言需更新为“无 H04 但完成主线 L2 即可达 P7；未完成主线 L1/L2 依然拒 P7；孤立 H04 仍不能跳 P7/P8”；② `stage_xii_batch3_3a1.test.ts`：`3A1-C` L740 原本 `revivalPct === 95` 因 `boss_core_palace` 新增 `+5%` 将变为 `100`；③ `stage_xii_map_01.test.ts`：更新 L767 `VOLUME12_RECIPES.length`（预期 `7`）与 L769 `VOLUME12_NODES.length`（预期 `34`），反映真实权威注册表内容。 |

---

## 9. 验收测试用例矩阵（17 项核心用例及预期结果）

| 用例编号 | 测试场景 | 前置 / 操作步骤 | 预期结果（验收标准） |
|---|---|---|---|
| **TC-01** | **未完成 H04 正常取得 `P7`** | `P6` 主线存档（`unlockedMaps` 不含任何 `xii_h*`），完成 `m20_circuit`、`q_ch6_03`、`m20_coffin_dissect`、`m21_spectrum`、`q_ch6_04`、`m21_deep_vein_cross_verify`，运行 `advanceV12AuthorityLevel` | `currentLevel === 'P7'`；`coreProgression.layer2Completed === true`；`canTravelVolume12Map('xii_m22').ok === true` |
| **TC-02** | **未解锁任何 H 地图正常通关主线** | 从 `enteredAt` 新建 R29 档，全程从未调用 `flag_v12_netherworld_clue_found` 或解锁任何 `xii_h01~h04`，完整推进 Ch1–Ch7 主线 | 顺利解锁 `XII-01 ~ XII-24`，无任何任务（含 `q_v12_ch6_05`）、节点、探索槽 (`slot_combat`) 阻塞 |
| **TC-03** | **未探索古地府完成 100% 复活研究** | 路线 A 玩家完成主线 `m06/m11/boss_core_palace/m20_circuit/q_ch6_03/m20_dissect/m23_trace/anc_01`（`80%`），再执行 `ancestor_ash_decode ×3`（`+15%`）与 `final_cut ×1`（`+5%`） | `revivalPct` 精确递增 `5→15→20→35→50→65→75→80→95→100%`，`C07_RESEARCH_REVIVAL_100.met === true` |
| **TC-04** | **未探索古地府满足 150 道痕与全部 R29/终局需求** | 路线 A 玩家集齐 Ch1–Ch7 全部 72 项主线道痕源并完成 `m24_probe` | `daoTraceInsight === 150`；`r29_jidao_deep`、`P10` 与 `C04_DAO_TRACE_150` 全部通过 |
| **TC-05** | **未探索古地府满足原有真结局全部 11 项条件（完整 C11 闭环）** | 路线 A 全程零古地府探索：<br>① 满足 `C01–C10`（R29、祭道深耕、P10、150 道痕、三研 100%、十凶 10/10、安澜双阶+暗印+护道、6 先贤印记）；<br>② 十位始祖全部取得有效压制实证，达 **`10/10`**；<br>③ 前往 `XII-24` 并由玩家主动调用 `triggerAltarFinalBattle(s, 'sages' \| 'force')` 激活终局战；<br>④ 依既有破源窗口规则击碎四枚祭坛本源节点（`nodesRemaining` 为 `[false,false,false,false]` 且获得 `flag_v12_altar_origin_shattered`）；<br>⑤ 在在线终局战斗击败 `v12_boss_plateau_consciousness`；<br>⑥ 验证 `battle.tenAncestorsDefeatedInFinal === true` 与 `battle.playerDeliveredFinalShatter === true`；<br>⑦ 调用 `resolveVolume12Ending(s, 'shatter_origin')` | ① 返回 `ok: true, ending: 'shatter_origin'`，且 `endingLocked === true`；<br>② `evaluateV12ShatterOriginReadiness(s).ready === true`（`C01–C11` 无一删减降槛）；<br>③ **`copperCoffinLordPrereqUnlocked === true`** 且 `checkV12CopperCoffinLordUnlock(s).unlockedViaV12TrueEnding === true`（正式解锁【三世铜棺之主】挑战前置）；<br>④ `s.realmIndex === 29`（未自动突破至祭道之上，亦未改变终局状态机） |
| **TC-06** | **完成 H04 后全部专属奖励正常发放** | 路线 B 玩家完成 `H01–H04` + 谜题 + 镇魂帝 + 归流核心，执行 `claimQuestReward('q_v12_h04_core_return')` | 获 `3000万铜钱 + 净世莲心露×2 + 余痕精魄×3`、仅 1 枚 `轮回破妄印`、可炼《幽冥定魂清露》与《幽冥归流戒》、可装 `镇祖定岳印` |
| **TC-07** | **H 地图奖励不可重复领取** | 对已完成的 `node_v12_h01~h04`、`puz_v12_netherworld`、`q_v12_h01~h04_core_return` 再次调用调查/解谜/结算/领奖 | 均返回 `ok: false`（幂等拦截），铜钱、物品、研究百分比均不再增长 |
| **TC-08** | **H 地图研究与主线研究不重复计数且严格封顶 100%** | 路线 B 先拿满古地府 `40%` 复活研究，再推进主线至全部主线复活源（双线毛池 `140%`） | `revivalPct === 100`（`<= 100`）；`getV12ResearchActionStatus` 拒绝在 `100%` 时继续扣材执行动作 |
| **TC-09** | **道痕总量不超原设计（72 条 / 150 上限）** | 遍历配置表并模拟路线 A、路线 B 与老档跨期全领取 | `VOLUME12_DAO_TRACE_REWARD_SOURCES.length === 72`，配置和 `=== 150`，运行时 `daoTraceInsight <= 150` |
| **TC-10** | **孤立 H04 仍不能跳级授 P7/P8** | 在 `P5` 下不完成 Core L1/L2 仅全通 `H01–H04` | `netherworldDarkLine.stage === 'h04_archive_decoded'`，`coreReturnVerified === false`，`authorityLevel` 仍维持 `P5` |
| **TC-11** | **旧存档 H 研究与部分进度不丢失（场景 1/3）** | 构造含历史 `res_rev_h01/h03/h04/puz_netherworld` 与 `Schema 9` 布尔的旧档，执行 `parseSaveJson` + `syncVolume12Progress` | 原有复活研究进度（如 `40%`/`65%`）完整保留，`coreReturnVerified` 与装备/印刻零丢失 |
| **TC-12** | **旧存档已获古地府道痕不丢失且溢出合法转化（场景 4/5/6）** | 构造含 `dao_node_h01..dao_quest_h04`（10 点）且总道痕 `145` 的旧档，加载后补做新重分配主线来源（`+10`） | 旧 10 点经兼容表完整保留；补领后道痕停在 `150`，多余 `5` 点合法记录于 `daoTraceOverflowSourcesRecorded` 并产出 `余痕精魄×5` |
| **TC-13** | **旧档 P6 未做 H04 自动接续升级 P7（场景 2）** | 构造原 `P6`（0 H 进度）旧档，在 `XII-20/21` 完成 `m20_coffin_dissect` 与 `deep_vein_cross_verify` | 无痛晋升 `P7` 并打开 `XII-22` 与 `slot_combat` |
| **TC-14** | **在线探索与离线结算严格一致** | 孪生 `P6` 档分别在线 `advanceGame(25s)` 与离线 `calculateAndApplyOfflineProgress(25s)` 完成 `node_v12_m20_coffin_reunion_dissection` | 节点状态、道痕、`revivalPct`、`coreProgression`、`P7` 晋升及地图解锁完全一致；伪造定时器注入仍被离线拦截 |
| **TC-15** | **真结局后回头补探古地府兼容（场景 10）** | 路线 A 达成 `shatter_origin` 后，前往 `XII-H01~H04` 推进并完成归流 | 全程可正常完成拿奖；`endingReached` 保持 `shatter_origin` 且 `endingLocked === true` |
| **TC-16** | **不影响 `XII-24` 手动触发与终局只读锁** | 在路线 A 下测试未手动 `triggerAltarFinalBattle` 前自动挂机 `XII-24`，及测试 `corruption_ending` 全局只读态访问 H 图 | 离线/自动挂机严禁触发或击败高原意识；`corruption_ending` 下所有 H 图写入操作返回 `allowed: false` |
| **TC-17** | **不影响 R29 成长、抗蚀 0.85 上限与 Mgear 12.5** | 检查 `REALMS.length`、`R29` 内部 13 阶倍率、抗蚀上限与 `V12-T2·幽冥归流戒` 穿戴后 `M_gear` | `REALMS.length === 30`，`R29` 内部 13 阶不变，`M_realm <= 300`，`M_gear <= 12.5`，`M_sys <= 1.62`，`M_panel <= 6075`，`resist <= 0.85` |

---

## 10. 待确认源码事实与无法核实事项

1. **待实施阶段实测确认**：
   - `stage_xii_batch3_3a1.test.ts:363` 已明确在解决 `puz_v12_netherworld_archive_decode` 后直接推进 `act_res_rev_seal_analysis`。本方案冻结为：**仅由谜题 `puz_v12_netherworld_archive_decode` 唯一发放 1 枚 `轮回破妄印`**，移除 `v12_boss_netherworld_sovereign` 与 `q_v12_h04_samsara_source` 的重复发放；实施时仅需确认全部界面与任务提示文本不存在“打镇魂帝必掉宝印”的误导表述即可。
   - `stage_xii_batch3_3a1.test.ts:740` 在模拟全流程后检查 `revivalPct === 95`，因本方案向 `v12_boss_core_palace_emperor` 分配 `+5%` 复活研究且 `3A1-C` 途经该 Boss，预计该行断言将变为 `100`，实施批次需在 `3A1-C` 中同步更新预期（或结合 `C-01/C-05`、`stage_xii_map_01` 注册表长度 `34/7` 一并更新测试断言，确保核心与非古地府闭环测试通过）。
2. **无法在只读设计阶段核实的外部事项**：
   - 本阶段未执行任何代码改动或运行时修改后测试运行，全部可行性与数值闭合基于对 `5d0fa7ca2a71edda2b7c89c8357273db51bb2a16` 基线源码的逐行审读与脚本统计推演；具体运行时零回归需在后续获批实施 `XII-CONTENT-01` 时通过完整单测实证。
   - 后续 `XII-CONTENT-02~07`（如 `余痕精魄` 在后期试炼中的消耗方式、古地府 `XII-H02/H03` 独立怪物与采矿填充、`L2` 样本 199 份供给再平衡）不在本冻结设计范围，需在后续对应设计任务书另行冻结。

---

## 11. 只读与 Git 合规声明

- **零非报告变更**：未修改任何游戏源码（`src/**`）、未修改任何测试（`src/**/*.test.ts`）、未修改任何配置（`package.json` 等）、未修改任何存档数据、CSV 文件或既有历史报告。
- **Git 保护确认**：`main` 与 `origin/main` 维持 `c795116671eca35e4986c8c38813f89dac7d8079` 原封未动；未执行任何合并；未创建任何 Pull Request。
- **唯一变更交付**：`docs/reports/Stage-XII-CONTENT-01-DESIGN-01.md`（于独立修订分支 `test/xii-content-01-design-r1` 修订提交，父提交：`56c37d73b8e0c100bfbdd5b6bbb61f0a5a643fd2`）。
