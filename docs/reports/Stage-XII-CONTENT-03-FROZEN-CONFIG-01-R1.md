# Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1 最终配置收敛与验证报告

## 0. 执行结论与交付边界声明

- **任务目标**：依据 GPT `Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1` 最新最终裁决，将 `Stage XII-CONTENT-03-FROZEN-CONFIG-01` 的全部 13 组待裁决事项（`C03-PEND-01` ~ `C03-PEND-13`）转化为正式、确定、无残留候选/未决字段、可直接交付 IMPL 实施的配置资产；完成新怪物 `v12_boss_ancestor_remnant_shadow` 剩余基础属性与常规掉落校准；消除十凶及安澜旧 `v12MechanismTag` 与正式机制的冲突并同步生成 HUD 文案与测试矩阵。
- **范围约束遵守**：
  - 未修改任何业务源码（`src/**` 零变更）、`package.json`、测试文件或历史报告 `docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01.md`。
  - 未启动 IMPL-0，未合并 `main`，未创建 PR，未强推。
  - 保留 CONTENT-02 全部 58 项资产不变，保持 90 节点、7 主线、14 支线、9 机关 32 阶段、16 隐藏、14 重复节点、14 遗物、3 成就、2 称号，保持 236,000,000 新增铜钱、L1×141、L2×14、丹药×24 预算，保持 Schema 9 与 `REALMS.length === 30`，保持主线与古地府/独立支线解耦，保持 XII-17 真实入口条件与 P0–P10 权限体系。
- **验证性质声明**：本报告中的 33 项自动校验及生成器两次执行字节级一致性对比均为**配置生成与静态结构验证（Config Validation）**，**不得**被描述为业务运行时（`src/` 运行态）测试已经通过；第 6 节如实列出了尚需在 IMPL-0/A/B/C 落地源码修改与运行态测试的项目。

---

## 1. 13 组 GPT 裁决落盘对照表

> 审计追溯记录位于 `docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/pending-gpt-decisions.json`（`status: "ALL_CLOSED_FROZEN_R1"`, `pendingCount: 0`, `resolvedCount: 13`, `blocking: false`）。正式实施配置中已全部消除 `pendingFields` / `pendingGptFields` / `candidate*` / `proposedStateField` / `NOT_YET_REGISTERED` 等未决字段。

| 编号 | 裁决域 | 原候选值 / 待决摘要 | GPT 最终裁决与依据 | 落盘目标文件 | 状态 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `C03-PEND-01` | 节点时长 | main=3s（关键节点4s），side=4s，hidden=3s，repeat 按 DESIGN-03 | 普通主线 3s；关键剧情 4s（`10-04`、`11-04`、`12-04`、`13-05`、`13-06`、`16-03`、`16-05` 共 7 个）；支线 4s（26 个）；隐藏 3s（16 个）；重复节点保持 DESIGN-03（14 个：20s~50s）；7 旧节点保持 2s。 | `map-node-manifest.json`, `repeatable-node-config.json`, `hidden-event-config.json` | `RESOLVED_FROZEN` |
| `C03-PEND-02` | 主线任务 | 7 条原主线追加全量 DESIGN-03 目标，`ch4_04` 新增始祖残力道影击杀 1 次 | 保留 7 条原主线、22 项原目标及原奖励，追加 29 项新目标；批准 `q_v12_ch4_04_huang_projection` 新增 `kill: v12_boss_ancestor_remnant_shadow ×1`；旧档已完成/已领奖任务不回锁。 | `main-quest-config.json`, `progression-dependency-graph.json` | `RESOLVED_FROZEN` |
| `C03-PEND-03` | 始祖残力道影 | `v12_boss_ancestor_remnant_shadow`；初稿隐藏率偏低（0.95/0.12/0.30/0.30），掉落未定 | 正式 ID `v12_boss_ancestor_remnant_shadow`，XII-13，Lv337，HP `2.1e26`，ATK `7.4e24`，DEF `4.4e24`，攻速 1.25，有效刷新 3600s（raw `2400s`），第 4 类有限复生（1 次/35% HP/1.5s）；非十大始祖本体；禁掉 L2 与新专属材料；已完成校准（`hitRate 0.99 / dodgeRate 0.26 / ignoreDefRate 0.56 / ignoreDodgeRate 0.52 / critDmgReduction 0.58`，普通掉落驱雾灵木 5-9、L1 2-4、清源稳神丹 75% 1）。 | `peripheral-revival-config.json`, `production-id-reconciliation.json`, `main-quest-config.json`, `progression-dependency-graph.json` | `RESOLVED_FROZEN` |
| `C03-PEND-04` | 有限复生 | R0–R4 最高档、重凝停攻侵蚀继续、不重置阶段/护盾/计数 | R0–R4 取最高已解锁档（不逐档叠乘），适用于全 5 类有限复生对象；重凝期间双方停攻、侵蚀继续；不重置阶段、护盾、计数与复生次数；最终击杀前不结算奖励/经验/任务/击杀记录；十凶及安澜隔离不得接入。 | `peripheral-revival-config.json`, `ten-fiends-mechanism-config.json`, `anlan-mechanism-config.json` | `RESOLVED_FROZEN` |
| `C03-PEND-05` | 十凶正式机制 | 各 Boss `pendingGptFields` 多项分支待裁 | 保留生产 2+4+4 分布、生产 ID、基础属性与掉落；全部 10 位十凶正式机制、统一有效攻击定义、小数保精度、特攻不插攻/叠层、专属准备仅作用于机制增量逐条冻结；同步更新 `formalMechanismTag`、`hudDisplayText` 与测试矩阵，消除旧 `v12MechanismTag` 冲突。 | `ten-fiends-mechanism-config.json`, `puzzle-question-bank.json`, `implementation-test-matrix.json`, `production-id-reconciliation.json` | `RESOLVED_FROZEN` |
| `C03-PEND-06` | 安澜双战 | 再生盾 P1/P2/首检 8s/跳过规则、裂界矛印记叠层与乘算方式 | 保留双生产 ID、原阶段阈值、基础属性及 3600s 有效刷新；祭道安澜再生盾 8% 最大 HP（开战 8s 首检、每 8s 检查，P1/P2 均可用，最多成功 2 次，已有盾跳过不耗次/不覆盖/不刷新/不叠加）；裂界矛印记由 Boss 有效攻击累积（+6%/层，最多 5 层），`phaseAtkMult * (1 + 0.06 * 层数)`，转阶段保留、战后清除。 | `anlan-mechanism-config.json`, `implementation-test-matrix.json` | `RESOLVED_FROZEN` |
| `C03-PEND-07` | P05 独立结算 | P05 独立 2M+材料 vs `14-02` 旧奖励兼容 | P05 独立结算 2,000,000 铜钱及配置材料（L1×2、堕骨×2、清心草×1）；旧节点 `14-02` 原 1,500,000 铜钱、L2×2 及原旗标不变；旧档完成态不回锁、不重复发奖。 | `puzzle-question-bank.json`, `map-node-manifest.json`, `reward-source-ledger.csv` | `RESOLVED_FROZEN` |
| `C03-PEND-08` | L2 分配 | 14 新增 vs 16 含旧；持续产量冷却起算与时薪口径 | 批准新增 14 份落点（主线 `14-03/14-04/15-02/15-05/16-04/16-05`、支线 `14-06/15-09/16-06/16-09`、隐藏 `14-08/15-10/16-10/16-11` 各 1 份）；明确区分新增分布 `4/4/6`（14 份）与含 `14-02` 旧奖励总分布 `6/4/6`（16 份）；3 持续节点保持原值，明确冷却自 `completedAt + cooldownSec * 1000` 起算，统一核对理论时薪 `16.36 / 18.95 / 20.57` 份/h；全卷 199 需求不变。 | `l2-resource-config.json`, `repeatable-node-config.json`, `config-validation-report.json` | `RESOLVED_FROZEN` |
| `C03-PEND-09` | 静心调息 | `proposedStateField`：`state.volume12.calmBreathReadyAtMs` 等 | 正式定为 `state.volume12.calmBreathReadyAtMs`；净蚀 15、冷却 600s，仅合法在线非战斗状态可用；0 侵蚀拒绝且不耗冷却；坏结局只读态、终局独立战斗态及禁止主动操作态不可用；不得通过离线结算触发。 | `purification-config.json`, `implementation-test-matrix.json` | `RESOLVED_FROZEN` |
| `C03-PEND-10` | 材料奖励 | `reward-source-ledger.csv` L1×141、L2×14、丹药×24 及区域材料 | 批准现有材料与丹药分配；全部使用既有已注册物品 ID，不得新增未注册物品、不得突破已冻结预算。 | `reward-source-ledger.csv`, `map-node-manifest.json`, `side-quest-config.json`, `hidden-event-config.json` | `RESOLVED_FROZEN` |
| `C03-PEND-11` | 收藏资产 | `relic_xii_c03_01..14`、`ach_v12_c03_*`、`title_v12_c03_*` | 批准 ID、账本字段 `state.volume12.c03Relics` / `c03CollectionAchievements` 及既有称号注册体系；称号零永久属性；旧档仅追认权益、不重复发奖。 | `collection-relic-title-config.json`, `side-quest-config.json`, `reward-source-ledger.csv` | `RESOLVED_FROZEN` |
| `C03-PEND-12` | 文本命名 | 7 章正式标题与 14 支线标题定稿 | 批准 `XII-10 灰雾之下`、`XII-11 万古皆祭`、`XII-12 纪元轮回`、`XII-13 荒帝断源`、`XII-14 原初隔离`、`XII-15 十凶堕化`、`XII-16 祭道断界` 及当前 14 支线标题与既有剧情文本。 | `map-node-manifest.json`, `main-quest-config.json`, `side-quest-config.json`, `puzzle-question-bank.json`, `hidden-event-config.json` | `RESOLVED_FROZEN` |
| `C03-PEND-13` | P08/P09 准备 | P08/P09 准备倍率及完成记录解耦 | P08 仅对已取得的 XII-16 四凶专属准备参数再 `×0.80`，不自动授予对应准备旗标；P09 使仙帝安澜 P2 `1.25→1.20`、祭道安澜再生盾 `8%→6.4%`、裂界矛印记 `6%→4.5%`（满层 `22.5%`）；机关完成记录（`flag_v12_c03_puz_p08_cleared` / `p09_cleared`）与可选削弱效果（`flag_v12_c03_prep_m16_four_fiends` / `flag_v12_c03_prep_anlan`）分别表达，不额外引入主线硬锁。 | `puzzle-question-bank.json`, `ten-fiends-mechanism-config.json`, `anlan-mechanism-config.json`, `progression-dependency-graph.json` | `RESOLVED_FROZEN` |

---

## 2. 所有新增或修改的配置字段

本次 R1 收敛同步更新了生成器源码（`tools/xii-cont-03-frozen/meta.mjs`、`puzzles.mjs`、`build.mjs`）及 14 个输出配置文件（共 17 个文件），确保重复执行生成器不会再产生旧候选值或未决字段：

### 2.1 生成器输入与脚本层 (`tools/xii-cont-03-frozen/`)
1. `tools/xii-cont-03-frozen/puzzles.mjs`
   - 修正 `P08` 第 1 阶段错误提及「护体黑盾」的文本，统一为「周期回血并在低血时转为十息周期、六息持续的输出压制」；`P08` 第 2 阶段文案明确为 55% 锁血后先即时爆发 4 秒再 4 秒蓄积/4 秒爆发循环。
   - 新增 `optionalPrepMitigation` 正式结构于 `P08`（`mode: "enhance_existing_prep_only"`, `multiplierOnAcquiredFiendPrep: 0.8`, `autoGrantsIndividualFiendFlags: false`, `requiredIndividualFlags: [...]`, `doesNotGateMainline: true`）与 `P09`（`mode: "direct_optional_mitigation"`, `effects.anlanXiandi.phase2AtkMult`, `effects.anlanJidao.{regenShieldHpRatio, riftSpearMarkAtkPctPerLayer, riftSpearMarkMaxLayersAtkMult}`, `doesNotGateMainline: true`）。
2. `tools/xii-cont-03-frozen/meta.mjs`
   - 收敛 `PREP_FLAGS`（移除「待裁决」备注，保留 `flag_v12_c03_prep_fiend_01..10`、`flag_v12_c03_prep_m16_four_fiends`、`flag_v12_c03_prep_anlan` 与 `flag_v12_c03_revival_prep_r1..r4`）。
   - 新增并出口正式怪物完整校准对象 `ANCESTOR_REMNANT_SHADOW_FORMAL`（含基础属性、隐藏战斗率、掉落、非十祖隔离声明 `ancestorIsolation`、禁止 L2/新专属材料约束 `dropConstraints`、参照校准依据 `calibrationBasis`）。
   - 更新 `REVIVAL_CONFIG`：移除原 `classes[3].candidateStats`、`classes[3].candidateDropNote` 及 `classes[*].pendingFields`；新增 `recondenseSemantics`、`formalRuntime`（含 `state.combat.revivalState`、`applyLethalRevival`、仅最终击杀结算门控），`countIsolation.formalNewMonsterIds: ["v12_boss_ancestor_remnant_shadow"]`。
   - 新增 `TEN_FIENDS_COMMON_RULES`（`effectiveAttackDefinition`、`decimalAccumulationRule`、`specialAttackRule`、`prepScopeRule`、`revivalIsolationRule`、`p08Rule`）。
   - 升级 `TEN_FIENDS_FROZEN`：移除全部 `candidate` / `pendingGptFields` 字段；逐个新增 `formalMechanismTag`、`hudDisplayText`、`legacyProductionMechanismTag`、`formalMechanism`（确定化全部 10 位十凶机制与专属准备/P08 组合数值）。
   - 升级 `ANLAN_FROZEN`：移除 `pendingGptFields`；新增 `effectiveAttackDefinition`、`hudCopySyncPolicy`，为双形态各自增加 `formalMechanismTag`、`hudDisplayText`、`formalMechanism`、`formalPrepEffect`（P09 数值）。
   - 升级 `PURIFY_CONFIG`：移除 `pendingFields` 及 `proposedStateField`；`calmBreath.cooldownPersistence.stateField` 正式冻结为 `"state.volume12.calmBreathReadyAtMs"`，新增 `forbiddenInEndgameFinalBattle: true`、`forbiddenWhenManualActionsBlocked: true`、`schemaVersion: 9`。
3. `tools/xii-cont-03-frozen/build.mjs`
   - 升级生成逻辑输出全部 R1 正式字段、固定确定性时间戳 `FROZEN_R1_TIMESTAMP = "2026-12-16T06:20:00.000Z"`、新增 12 项 R1 专项校验规则并先行输出 `progression-dependency-graph.json` 避免自检循环引用。

### 2.2 正式配置数据层 (`docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/`)
| 文件名 | 新增 / 修改 / 删除字段摘要 |
| :--- | :--- |
| `map-node-manifest.json` | `meta.source` 更新为 `FROZEN-CONFIG-01-R1`；新增 `meta.note` 说明时长/章名/P05/L2 已全收敛；`nodes` 全 90 节点含 7 关键主线 4s 时长及正式章名（无未决字段）。 |
| `puzzle-question-bank.json` | 更新 `meta.stage` 为 `FROZEN-CONFIG-01-R1`；每个机关新增 `decoupledPrepPolicy` 与 `optionalPrepMitigation`（P08/P09 含精确参数）；更新 P08 第 1/2 阶段文案消除「护体黑盾」冲突。 |
| `peripheral-revival-config.json` | 移除原 `pendingFields`/`candidateStats`/`candidateDropNote`；新增 `recondenseSemantics`、`formalRuntime`、`newRegisteredMonster`（完整校准后的 `v12_boss_ancestor_remnant_shadow`）、`classes[3].formalBaseStats` / `formalCalibratedStats`、`countIsolation.formalNewMonsterIds`。 |
| `ten-fiends-mechanism-config.json` | 移除全部 `pendingGptFields` 与 `candidate`；新增 `commonRules`、`hudCopySyncPolicy`；10 位十凶各自新增 `formalMechanismTag`、`hudDisplayText`、`legacyMechanismTagAudit`、`formalMechanism`、`frozenPrepEffect`（含 #07~#10 的 P08 组合倍率）。 |
| `anlan-mechanism-config.json` | 移除全部 `pendingGptFields`；新增 `effectiveAttackDefinition`、`hudCopySyncPolicy`、`entryDependencies.p09Decoupling`；双安澜各自新增 `formalMechanismTag`、`hudDisplayText`、`formalMechanism`、`formalPrepEffect`、`legacyMechanismTagAudit`。 |
| `l2-resource-config.json` | `supply.oneTime` 新增 `newByMap`（`14:4, 15:4, 16:6`）、`legacyByMap`（`14:2`）、`totalByMapIncludingLegacy`（`14:6, 15:4, 16:6`）、`distributionSummary`、`expected`；`supply.continuous` 新增 `cooldownStartRule`、`hourlyYieldFormula`、`combinedThreeNodesSerialSumPerHour: 55.88`，节点条目统一增加 `avgL2PerRun`、`effectiveCycleSec`、`cooldownStartRule`、`runsPerHourSerial`、`perHourSerial`、`perHourRange`。 |
| `repeatable-node-config.json` | `reuse` 新增 `cooldownStartRule`、`hourlyYieldFormula`；全 14 个可重复节点新增 `effectiveCycleSec`、`runsPerHourSerial`、`cooldownStartRule`、`l2PerHourSerial`（L2 节点另有 `avgL2PerRun`、`l2PerHourRange`）。 |
| `purification-config.json` | `calmBreath.activation` 新增 `forbiddenInEndgameFinalBattle: true`、`forbiddenWhenManualActionsBlocked: true`；`cooldownPersistence` 将 `proposedStateField` 收敛为正式 `stateField: "state.volume12.calmBreathReadyAtMs"` 并补充 `schemaVersion: 9`（移除 `pendingFields`）。 |
| `collection-relic-title-config.json` | `titlePlan.titles[*]` 与 `titlePlan.titleSystem.catalogEntries[*]` 的 `equippedBonuses`/`passiveBonuses` 保持 `{}`，移除旧版「待确认」/「候选」字样说明，收敛为正式零属性纪念称号说明；`collections.stateField` / `syncFunction` 明确 `c03CollectionAchievements` 与旧档仅追认权益不重复发奖。 |
| `production-id-reconciliation.json` | `gitBaseline` 新增 `parentFrozenConfig`（`53dbc5fb0bcb08329f7f9849afd31f9ff779d5b0`）与 `targetBranch`（`test/xii-content-03-frozen-config-01-r1`）；新增 `newFormalMonsters`（含 `v12_boss_ancestor_remnant_shadow`）；`productionMonsters` 新增 `formalMechanismTagReplacement` 与 `legacyTagConflictsWithR1` 审计对照；`existingL2.repeatDesign` 对齐 `effectiveCycleSec` / `runsPerHourSerial` / `perHourSerial`。 |
| `progression-dependency-graph.json` | 更新 `meta.source` 为 R1；图节点使用 `ANCESTOR_REMNANT_SHADOW_FORMAL.name`；`findings[3]` (`DEP-C03-04`) 新增 P08/P09 完成记录与可选削弱解耦说明；`requiredChecks` 包含 31 项结构校验结果快照。 |
| `implementation-test-matrix.json` | 升级为 `stage: "Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1"`；将 `IMPL-0`、`IMPL-A`、`IMPL-B`、`IMPL-C` 全部测试用例对齐 13 项裁决终值（`v12_boss_ancestor_remnant_shadow` 校准参数、`calmBreathReadyAtMs`、十凶全部正式数值与 HUD 替换、安澜再生盾与印记、P08/P09 生效边界、L2 理论时薪等）。 |
| `pending-gpt-decisions.json` | 转为已闭环历史审计账本：`status: "ALL_CLOSED_FROZEN_R1"`, `pendingCount: 0`, `resolvedCount: 13`，全 13 项均为 `status: "RESOLVED_FROZEN", blocking: false` 且保留 `historicalCandidate`、`gptRuling`、`rulingBasis`。 |
| `config-validation-report.json` | 升级为 `stage: "Stage XII-CONTENT-03-FROZEN-CONFIG-01-R1"`，记录全部 33 项自动校验结果（21 原项 + 12 R1 专项）、17 份资产 SHA-256 摘要及零失败汇总。 |

---

## 3. 新怪物 `v12_boss_ancestor_remnant_shadow` 最终完整属性与掉落校准依据

### 3.1 生产同地图与参照对象核查
- 在生产代码 `src/game/data/volume12WorldData.ts` 中，`XII-13`（`xii_m13_huang_solitary_battle_ruins`）当前 **0 个已注册怪物**（同地图无直接参照物）。
- 因此严格依据同属第四篇外围前置 Boss、同体量独立仙帝 Boss、第五篇入口首凶以及外围常规掉落模板完成其余必要属性与掉落校准：

| 字段 / 指标 | `v12_boss_periphery_war_emperor` (XII-12 前序) | `v12_boss_netherworld_sovereign` (XII-H04 同级) | `v12_boss_fiend_nine_nether` (XII-14 后继首凶) | **校准后 `v12_boss_ancestor_remnant_shadow` (XII-13)** | 校准依据 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `level` | 330 | 332 | 335 | **337** | GPT裁决固定 |
| `hp` | `1.4e26` | `2.4e26` | `3.0e26` | **`2.1e26`** | GPT裁决固定（配合1次35%复生等效约 `2.835e26`） |
| `atk` | `3.4e24` | `6.5e24` | `6.2e24` | **`7.4e24`** | GPT裁决固定 |
| `def` | `1.9e24` | `3.8e24` | `3.5e24` | **`4.4e24`** | GPT裁决固定 |
| `attackSpeed` | `1.25` | `1.28` | `1.32` | **`1.25`** | GPT裁决固定 |
| `hitRate` | `0.99` | `0.99` | `0.99` | **`0.99`** | 生产 XII-10~16 Boss 统一为 `0.99`（修正初稿 `0.95`） |
| `dodgeRate` | `0.25` | `0.26` | `0.28` | **`0.26`** | 介于 `0.25`（战帝）~ `0.28`（九幽獓），对齐镇魂帝（修正初稿 `0.12`） |
| `ignoreDefRate` | `0.55` | `0.56` | `0.57` | **`0.56`** | `0.55` ~ `0.57` 线性中值，对齐镇魂帝（修正初稿 `0.30`） |
| `ignoreDodgeRate` | `0.50` | `0.52` | `0.54` | **`0.52`** | `0.50` ~ `0.54` 线性中值，对齐镇魂帝 |
| `critDmgReduction` | `0.58` | `0.58` | `0.59` | **`0.58`** | 对齐战帝与镇魂帝 `0.58`（修正初稿 `0.30`） |
| `respawnSec` → 有效刷新 | `2400` → `3600s` | `2400` → `3600s` | `2400` → `3600s` | **`2400` → `3600s`** | 生产 `combatSystem.getEffectiveRespawnSec` 对 `tier==='boss'` 且 `>600` 按 `Math.round(base * 1.5)` 计算得 `3600s` |
| `xpReward` / `cultivationReward` | `3.5e20` / `7.0e21` | `5.0e20` / `1.0e22` | `8.0e20` / `1.5e22` | **`4.5e20` / `9.0e21`** | 介于战帝与镇魂帝之间，平滑承接 P2 外围收官与 ch4_04 击杀目标 |
| `copperReward` | `[32M, 50M]` | `[40M, 60M]` | `[45M, 70M]` | **`[38,000,000, 58,000,000]`** | 介于战帝与镇魂帝之间；属日常 Boss 击杀掉落，与 236M 一次性探索预算严格隔离 |
| `spiritStoneChance` | `1.0` | `1.0` | `1.0` | **`1.0`** | 与外围仙帝级 Boss 一致 |

### 3.2 其余注册字段、隔离边界与常规掉落配置
- **基础归属字段**：
  - `id`: `"v12_boss_ancestor_remnant_shadow"`, `name`: `"始祖残力道影"`, `tier`: `"boss"`, `mapId`: `"xii_m13_huang_solitary_battle_ruins"`, `minAuthority`: `"P2"`, `element`: `"earth"`, `modId`: `"perfect_zhetian"`, `isV12PlateauEntity`: `true`, `onDefeatPlotFlags`: `[]`。
  - `revivalClassId`: `"revival_class_04_ancestor_shadow"`（第 4 类有限复生：`maxRevivals: 1`, `healRatio: 0.35`, `recondenseSec: 1.5`, `effectiveHpMultiplier: 1.35`）。
  - `bossCategory`: `"xiandi"`，`v12BossCategory`: `null`（明确不属于十大始祖本体，不得计入十祖击杀 `ancestorsTracker` / `v12AncestorVictoryEvents`、永久破源 `suppressedAncestors` 及任何终局权限）。
- **常规掉落（参照 `v12_boss_periphery_war_emperor` 与 `v12_boss_soul_river_emperor`）**：
  1. `mat_v12_grey_fog_wood`（驱雾灵木）：`chance: 1.0`, `minQty: 5`, `maxQty: 9`（略高于战帝 `4–8`）。
  2. `mat_v12_primordial_l1_fragment`（低浓度原初物质碎片 L1）：`chance: 1.0`, `minQty: 2`, `maxQty: 4`（对齐魂河帝 `2–4`；受 3600s 有效刷新限制每小时最多 ~3 份，不冲击 XII-10~13 采集与重复探索经济）。
  3. `pill_v12_clear_origin_elixir`（清源稳神丹）：`chance: 0.75`, `minQty: 1`, `maxQty: 1`（对齐外围普通净蚀丹药掉落率，不新增未注册物品）。
- **硬性禁掉声明**：严禁掉落 `mat_v12_primordial_l2_sample`（L2），严禁新增任何专属材料，且不突破已冻结的 236,000,000 一次性铜钱/L1×141/L2×14/丹药×24 预算。

---

## 4. 十凶及安澜最终机制总表

### 4.1 公共机制与 HUD 冲突清理规则
- **统一有效攻击定义**：Boss 主动攻击事件实际造成正数玩家生命伤害；多段攻击按一次事件计数；闪避、零伤害、反伤、环境侵蚀不计入。
- **小数精度与特殊攻击规则**：小数积累保留精度，不逐次向上取整；特殊攻击（如重击、斩道攻击）替换当次正常攻击并作用于当次正常攻击结算基准，不额外插入攻击事件，不重复产生叠层。
- **专属准备作用域**：所有准备倍率仅作用于指定机制增量部分，不直接乘算 Boss 基础面板；`鲲鹏` 准备增量不提前取整；`雷帝` 爆发 15% 降防固定不受准备削弱。
- **复生系统隔离**：十凶及安澜独立机制（含 `天凤` 破盾单次涅槃恢复）不得接入通用有限复生系统；保留生产 2+4+4 分布、生产 ID、基础属性、掉落与 3600s 有效刷新。
- **旧 `v12MechanismTag` 冲突清单与替换策略**：生产库 10 位十凶及双安澜的旧 `v12MechanismTag`（如九幽獓旧写「每8s叠加+高闪避克制」、打神石旧写「每12s陨石压制攻速」、鲲鹏旧写「阴守反伤高闪」、真龙旧写「龙血侵蚀」、麒麟旧写「护体黑盾」、雷帝旧写「每10s三道黑雷附麻痹」、九叶剑草旧写「暴击削弱防御」等）已在 `ten-fiends-mechanism-config.json`、`anlan-mechanism-config.json` 与 `production-id-reconciliation.json` 中逐条标记为 `deprecated_conflict_to_replace_in_impl` / `sync_hud_copy_in_impl`，并提供确定化 `formalMechanismTag` 与 `hudDisplayText` 由 IMPL 阶段同步替换源码文案与 HUD 展示。

### 4.2 十凶最终机制明细表（含专属准备与 P08 叠加）
| # | 怪物 ID（地图 / 权限） | 正式机制与数值 | 旧 `v12MechanismTag` 冲突清理（→ `formalMechanismTag`） | 专属准备（单独） | P08（`flag_v12_c03_prep_m16_four_fiends`）生效规则与终值 |
| :-: | :--- | :--- | :--- | :--- | :--- |
| 01 | `v12_boss_fiend_nine_nether` (`XII-14`, P3) | Boss 有效攻击每次+1 层（攻击+3%），最多 10 层；满层触发 6s 杀域（玩家输出压制 25%）；杀域期不叠层、结束清层、下次有效攻击重计。 | 替换「每8s叠加/高闪避打断」→ **「血煞狂躁：有效攻击叠层（+3%×10），满10层触发6s杀域压制输出25%」** | `×0.70` 压制强度 → 杀域输出压制 `17.5%` | 不适用（仅限 XII-16 四凶） |
| 02 | `v12_boss_fiend_god_stone` (`XII-14`, P3) | 首次 8s 触发防御压制 20% 持续 5s（初始周期 8s，破盾后周期 12s，无额外闪避/打断判定）；50% 锁血，25% 最大 HP 护盾，护盾期间额外减伤 15%。 | 替换「每12s不祥陨石压制攻速」→ **「万法镇封：8s/12s防御压制20%（5s）；50%锁血25%护盾及额外减伤15%」** | `×0.75` 降防与护盾 → 降防 `15%`、护盾 `18.75%`（额外减伤 15% 与周期不变） | 不适用 |
| 03 | `v12_boss_fiend_horned_ant` (`XII-15`, P3) | 每次有效攻击+1 层（攻击+6%），满 5 层后下一击替换为 `1.35×` 重击并清层；30% HP 以下积累 `×1.5`（小数保精度），不新增锁血；重击作用于正常攻击基准、不插攻不叠层。 | 替换「每第4击额外15%无视防御」→ **「极力崩星：有效攻击叠层（+6%×5），满层下一击1.35×重击；30%血以下1.5×叠层」** | `×0.75` 每层攻击增益 → `+4.5%/层`（`1.35×` 重击不变） | 不适用 |
| 04 | `v12_boss_fiend_kunpeng` (`XII-15`, P3) | 开战进入太阴；太阴 8s（减伤 30%）/ 太阳 8s（攻击+30%、攻速+15%）；互斥切换不重置普攻与阶段计时；增量不提前取整。 | 替换「阴守反伤高闪与阳伐高破甲」→ **「阴阳暗暴：8s太阴（减伤30%）/ 8s太阳（攻击+30%、攻速+15%）互斥轮转」** | `×0.75` 增量部分 → 太阴减伤 `22.5%`、太阳攻击 `+22.5%`、攻速 `+11.25%` | 不适用 |
| 05 | `v12_boss_fiend_true_dragon` (`XII-15`, P3) | `t=0` 起 12s 周期、持续 6s 龙威压制输出 25%；60% 锁血生成 20% 最大 HP 护盾；25% 锁血进入狂暴（攻击 `×1.25`、攻速 `×1.15`），不新增回血与重复护盾。 | 替换「龙血侵蚀累加侵蚀值」→ **「腐朽龙威：12s/6s龙威压制输出25%；60%护盾20%；25%狂暴（攻击×1.25、攻速×1.15）」** | `×0.75` 压制与盾量 → 输出压制 `18.75%`、护盾 `15%` | 不适用 |
| 06 | `v12_boss_fiend_heavenly_phoenix` (`XII-15`, P3) | 保留原 35% 锁血、20% 护盾及二阶段 `atkMult=1.2, attackSpeedMult=1.2`；护盾耗尽瞬间恢复 20% 最大 HP，单场 1 次，不超最大 HP，不增独立形态、不计入通用复生。 | 替换「触发黑炎重生二段形态」→ **「不祥涅槃：35%锁血20%护盾（攻击/攻速×1.2）；破盾瞬间单次恢复20%最大HP」** | `×0.75` 涅槃回血 → 恢复 `15%` 最大 HP | 不适用 |
| 07 | `v12_boss_fiend_qilin` (`XII-16`, P4) | 首次满 10s 后恢复 2.5% 最大 HP，之后每 10s 一次；40% 锁血停止回血，立即进入 10s 周期、持续 6s 的 20% 玩家输出压制。 | 替换「正向赐福转化为护体黑盾」→ **「祥瑞反转：每10s回血2.5%；40%锁血停回血并立即转入10s/6s压制输出20%」** | `×0.60` 周期回血 → `1.5%` | 仅在已取得 `#07` 专属准备后生效（`×0.80`）：合计 `×0.48`，周期回血 **`1.2%`**；未取得专属准备不自动授予。 |
| 08 | `v12_boss_fiend_thunder_emperor` (`XII-16`, P4) | 第一阶段不触发雷劫；55% 锁血后**立即进入首次 4s 爆发**，此后 4s 蓄积 / 4s 爆发循环；爆发攻击 `+40%`、玩家防御压制 `15%`，攻速不变；防御压制不受准备倍率影响。 | 替换「每10s降三道黑雷劫附麻痹」→ **「寂灭黑雷：一阶段无雷劫；55%锁血即刻爆发4s并进入4s蓄/4s爆循环（攻+40%、降防15%）」** | `×0.70` 攻击增量 → `+28%`（`×1.28`），降防 `15%` 不变 | 仅在已取得 `#08` 专属准备后生效（`×0.80`）：合计 `×0.56`，攻击 **`+22.4%` (`×1.224`)**，降防仍为 **`15%`**。 |
| 09 | `v12_boss_fiend_gu` (`XII-16`, P4) | 首次跨越 60%、25% 阈值按顺序各触发 1 次生命回溯（单场最多 2 次，每次上限 15% 最大 HP）；**不允许致死伤害跳过回溯**，不清除减益，不回滚其他状态。 | 替换「周期倒流伤势（他化自在压制）」→ **「错乱光阴：60%与25%阈值各触发一次生命回溯（每次上限15%最大HP，禁致死跳过）」** | `×0.60` 回溯上限 → `9%` 最大 HP | 仅在已取得 `#09` 专属准备后生效（`×0.80`）：合计 `×0.48`，回溯上限 **`7.2%`** 最大 HP。 |
| 10 | `v12_boss_fiend_nine_leaf_grass` (`XII-16`, P4) | 每次有效攻击+1 层剑意，满 9 层后下一击替换为 `1.5×` 斩道攻击并附 20% 输出压制 4s、清层；30% 锁血后攻击 `×1.15`、积累 `×1.5`；小数保精度，斩道不插攻不叠层。 | 替换「暴击削弱防御（不灭经抵御）」→ **「斩道邪剑：9层剑意下一击1.5×斩道附20%压制4s；30%锁血攻击×1.15、叠层×1.5」** | `×0.75` 斩道增量与压制 → `1.375×` / `15%`（P2 `×1.15` 不变） | 仅在已取得 `#10` 专属准备后生效（`×0.80`）：合计 `×0.60`，斩道 **`1.30×`**、输出压制 **`12%`**（P2 `×1.15` 不变）。 |

### 4.3 安澜双战最终机制与 P09 准备表
| 首领 ID（地图 / 权限） | 保留生产基线 | R1 正式机制 | P09 可选削弱 (`flag_v12_c03_prep_anlan`) | HUD / 标签替换 |
| :--- | :--- | :--- | :--- | :--- |
| `v12_boss_anlan_xiandi` (`XII-16`, P3) | Lv346 / `9.5e26` HP / `1.45e25` ATK / 3600s 有效刷新；P1 35% 减伤；P2 50% 锁血 `atkMult=1.25`；掉 L2 1–2 | 两阶段基础逻辑与阈值完全保留。 | P2 攻击倍率 `1.25 → 1.20`（独立于完成记录 `flag_v12_c03_puz_p09_cleared`，不构成主线硬锁） | `不朽盾守（35%减伤）→ 50%锁血赤锋矛（攻击×1.25；P09准备→×1.20）` |
| `v12_boss_anlan_jidao` (`XII-16`, P4, 前置 `v12_boss_anlan_xiandi`) | Lv348 / `2.1e27` HP / `2.85e25` ATK / 3600s 有效刷新；P1 15% 盾；P2 55% 锁血 `atkMult=1.30`；掉 L2 2–4 | **再生盾**：`8%` 最大 HP，开战 8s 首检、之后每 8s 检查，P1/P2 均可触发，单场最多成功 2 次；**已有盾时跳过本次生成，不耗次、不覆盖、不刷新、不叠加**。<br>**裂界矛印记**：Boss 有效攻击每次+1 层，每层攻击 `+6%`，最多 5 层（`×1.30`）；`finalAtk = baseAtk * phaseAtkMult * (1 + atkBonusPctPerLayer * layers)`；转阶段保留、战后清除。<br>不接入通用有限复生，不动 XII-22 护法安澜。 | **再生盾**：`8% → 6.4%` 最大 HP。<br>**裂界矛印记**：每层 `6% → 4.5%`（满层 `1.30 → 1.225` / `+22.5%`）。 | `原初再生盾（8%HP/8s/限2次）+ 裂界矛印记（有效攻击+6%×5，乘算阶段倍率）` |

---

## 5. 资源经济及奖励账本核验

### 5.1 一次性铜钱与物品总账本 (`reward-source-ledger.csv`)
- **总行数**：108 行（101 行计入新增预算 + 7 个旧节点保护行）。
- **新增一次性铜钱总计**：**`236,000,000`**（分桶严格守恒）：
  - **节点桶（Node Bucket）**：`146,000,000`（主线节点 `66,000,000` + 支线节点 `43,000,000` + 隐藏节点 `32,000,000` + 重复首通 `21,000,000` - 8 座合并机关归属的 `16,000,000` = `146,000,000`）
  - **机关桶（Puzzle Bucket）**：`18,000,000`（P01~P04、P06~P09 共 8 座与宿主节点合并结算各 2M = `16,000,000`；P05 独立结算 = `2,000,000`；无双倍发放，`settlementSourceId` 全唯一）
  - **支线任务桶（Side Quest Bucket）**：`42,000,000`（14 条支线任务各 `3,000,000`）
  - **收藏成就桶（Achievement Bucket）**：`30,000,000`（`8,000,000` + `10,000,000` + `12,000,000`）
- **旧节点保留**：7 个既有生产节点（`10-01/11-01/12-01/13-01/14-02/15-01/16-01`）保留 `10,500,000` 铜钱、`14-02` 的 L2×2 及全部原旗标/奖励，旧档已完成不回锁不重发。
- **新增物品与材料总额**（全部使用生产既有注册 ID，无未注册物品）：
  - `mat_v12_primordial_l1_fragment`（L1）：**`141`**
  - `mat_v12_primordial_l2_sample`（L2）：新增 **`14`**（加旧节点 `14-02` 保留 `2` 份 = 总 **`16`** 份）
  - 净蚀丹药合计 **`24`**（`pill_v12_clear_origin_elixir` = **`11`** + `pill_v12_pure_lotus_dew` = **`13`**）
  - 其他常规材料：`mat_v12_grey_fog_wood` = `56`、`herb_v12_soul_calming_grass` = `51`、`mat_v12_fiend_bone_shard` = `45`
- **权威道痕 / 研究 / 永久属性**：新增权威道痕 = `0`（保持 72 条 150 点）、新增研究百分比 = `0%`、新增永久属性 = `0`、CONTENT-02 58 项保持不变。

### 5.2 L2 一次性分配与持续产出时薪核验
- **一次性 L2 分布严格区分两套口径**：
  - **R1 新增一次性 14 份（`4 / 4 / 6`）**：
    - 主线（6）：`14-03`、`14-04`、`15-02`、`15-05`、`16-04`、`16-05` 各 1 份
    - 支线（4）：`14-06`、`15-09`、`16-06`、`16-09` 各 1 份
    - 隐藏（4）：`14-08`、`15-10`、`16-10`、`16-11` 各 1 份
    - 地图合计：`XII-14 = 4`、`XII-15 = 4`、`XII-16 = 6`（`XII-10~13 = 0`）
  - **含 XII-14 旧奖励总计 16 份（`6 / 4 / 6`）**：计入 `node_v12_m14_isolation_sampling` (`14-02`) 保留的 2 份后，地图分布为 `XII-14 = 6`、`XII-15 = 4`、`XII-16 = 6`。
  - **全卷 L2 总需求**：**`199` 份不变**（半步四重~祭道深耕突破消耗 `177` + 4 项研究消耗 `22` = `199`，7 条配方 L2 消耗均为 `0`）。
- **持续产出冷却起算规则与理论时薪复核**：
  - 生产规则对齐（`src/game/systems/explorationSystem.ts` `settleTimedRepeat`）：`cd[node.id] = completedAt + node.cooldownSec! * 1000`，即**冷却自合法探索完成并结算奖励时起算**，单节点连续串联周期 = `durationSec + cooldownSec`，理论每小时产量公式 = `3600 / (durationSec + cooldownSec) * avgL2PerRun`：

| 节点编号 | 节点 ID | 每次 L2（均值） | 探索耗时 | 冷却 | 有效周期 | 起算规则 | 理论每小时轮数 | 理论时薪（均值 / 区间） |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `14-10` | `node_v12_m14_isolation_sampling_station` | 1 (`1.0`) | 40s | 180s | 220s | `completedAt + 180000` | `16.3636` | **`16.36` /h** (`[16.36, 16.36]`) |
| `15-12` | `node_v12_m15_ten_fiends_dao_residue` | 1–2 (`1.5`) | 45s | 240s | 285s | `completedAt + 240000` | `12.6316` | **`18.95` /h** (`[12.63, 25.26]`) |
| `16-12` | `node_v12_m16_jidao_severing_primordial_source` | 2 (`2.0`) | 50s | 300s | 350s | `completedAt + 300000` | `10.2857` | **`20.57` /h** (`[20.57, 20.57]`) |
| 合计口径 | — | — | — | — | — | 同口径报告与配置完全一致 | — | 三节点分别理论值算数和 `55.88/h` |

### 5.3 收藏资产与静心调息确认
- **14 件遗物**（`relic_xii_c03_01` ~ `relic_xii_c03_14`）：严格由 14 条独立支线任务首次领奖一一对应发放，写入 `state.volume12.c03Relics`，旧档仅追认权益、不重发奖励；与原 `xiiRelics` 隔离。
- **3 项成就**（`ach_v12_c03_epoch_all_sacrificed` 8M、`ach_v12_c03_dao_unyielding` 10M、`ach_v12_c03_eternal_severing_record` 12M）：写入 `state.volume12.c03CollectionAchievements`（共 `30,000,000`）。
- **2 项称号**（`title_v12_c03_eternal_witness` 万古见证者、`title_v12_c03_severing_seeker` 断界问道者）：接入既有 `TITLE_CATALOG` / `unlockedTitles`，`equippedBonuses: {}`、`passiveBonuses: {}`（严格零永久属性）。
- **静心调息**：状态字段 `state.volume12.calmBreathReadyAtMs`（Schema 9 可选兼容字段），净蚀 15、冷却 600s，仅合法在线非战斗状态可用，0 侵蚀拒绝且不耗冷却，坏结局只读态、终局独立战斗态及禁止主动操作态不可用，禁止离线结算触发。

---

## 6. 配置验证结果与生产差异如实清单

> 以下结果均由配置生成器 `npx tsx tools/xii-cont-03-frozen/build.mjs` 直接读取生产静态数据表与冻结配置生成校验；**属于静态配置验证，不等同于 IMPL 阶段业务源码与运行时单测已通过**。

### 6.1 33 项配置校验汇总（`config-validation-report.json`: `PASS`, 33/33, `failed: 0`）
- **原 21 项基础检验（全部 PASS）**：
  - `zeroSideMainlineRoute` / `zeroNetherworldRoute` / `firstContinuousL2Source` / `l2OneTimeBudget` / `noL2OutsideBuffer` / `tenFiendsPrereq` / `anlanPrereq` / `xii17Entry` / `legacyNodesPreserved` / `noUnauthorizedProgressionRewards` / `puzzleIntegrity`（9 机关 32 阶段） / `puzzleEvidenceReachable` / `sideQuestIntegrity` / `relicsOnlyFromSideQuests` / `collectionTitles` / `manifestCounts`（90 节点） / `rewardConservation`（236M 四桶守恒） / `mergedPuzzleNoDoublePay` / `duplicateSettlementIds`（108 行全唯一） / `uniqueNodeAndEntityIds` / `dependencyGraph`（203 节点、520 硬边 + 36 可选边、Kahn 拓扑无环）。
- **新增 12 项 R1 专项复核（全部 PASS）**：
  1. `all13DecisionsClosed`：13 项裁决 `resolvedCount=13`, `pendingCount=0`。
  2. `tenFiendsMechanismIntegrity`：10 位十凶 2+4+4 分布、全部机制与 10 项旧 HUD 冲突替换记录齐备。
  3. `thunderEmperorPhaseConsistency`：雷帝一阶段无雷劫，55% 锁血即刻进入 4s 爆发并循环 4s 蓄/4s 爆，攻速不变，15% 降防不受准备影响（`×1.40` / 专属 `×1.28` / 含 P08 `×1.224`）。
  4. `guThresholdRewindSemantics`：60%/25% 顺序回溯，单场最多 2 次，每次上限 15%（专属 9% / 含 P08 7.2%），禁止致死跳过，不清减益、不回滚其他状态。
  5. `anlanShieldConflictCheck`：祭道安澜再生盾 8% 最大 HP（8s 首检/8s 周期/P1&P2 最多 2 次，有盾跳过不耗次不叠加/刷新/覆盖）与裂界矛印记（+6%×5，乘算于 `phaseAtkMult`）。
  6. `p08P09PrepScopeCheck`：P08 仅对已取得 XII-16 四凶专属准备再 `×0.80` 且不自动授旗；P09 精准确认仙帝 `1.25→1.20`、祭道再生盾 `8%→6.4%`、印记 `6%→4.5%`（满层 `22.5%`），均与完成记录分离表达。
  7. `l2NewVsTotalDistributionCheck`：新增 `4/4/6` 与含旧 `6/4/6` 口径、节点探索时长、22 原+29 追加主线目标、`ch4_04` 击杀目标、`calmBreathReadyAtMs` 全部吻合。
  8. `continuousL2HourlyYieldCheck`：3 持续节点按 `completedAt + cooldownSec * 1000` 起算与 `16.36 / 18.95 / 20.57` 份/h 全一致。
  9. `newMonsterCalibrationCheck`：`v12_boss_ancestor_remnant_shadow` 全属性、隐藏率、3600s 有效刷新与非 L2 普通掉落校准完成。
  10. `implTestMatrixCoverageCheck`：20 项关键验收标识符在 `implementation-test-matrix.json` 100% 覆盖（`missingTokens: []`）。
  11. `unresolvedFieldScan`：对全部 16 份正式实施文件（15 JSON + 1 CSV）扫描 `pendingGptFields|pendingFields|candidate|proposedStateField|NOT_YET_REGISTERED|TBD|待GPT|待冻结|待定|候选|首版`，命中数为 **0**。
  12. `generatorConsistencyDigest`：17 份主要交付件 SHA-256 摘要固定化。

### 6.2 生成器重复执行一致性实测
连续执行两次 `npx tsx tools/xii-cont-03-frozen/build.mjs` 并对输出目录 `docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/` 全部 18 个文件执行 `sha256sum` 全量比对：`diff -u` 差异为 **0 行（18/18 文件字节级完全一致）**。

### 6.3 尚无法在配置阶段通过生产源码证实（待 IMPL-0/A/B/C 落地与单测）的事项
由于本阶段严格冻结禁止修改 `src/**`，以下接口在当前生产代码库中尚未创建或尚未替换，将在后续 IMPL 阶段正式接入并通过源码运行态单测验证：
1. 新怪物 ID `v12_boss_ancestor_remnant_shadow` 尚未写入 `src/game/data/volume12WorldData.ts` 的 `VOLUME12_MONSTERS`（`XII-13` 生产列表当前为 0 怪物）。
2. 状态字段 `state.volume12.calmBreathReadyAtMs`、`state.volume12.c03Relics`、`state.volume12.c03CollectionAchievements` 及函数 `act_v12_c03_calm_breath`（替代 `purifyV12CorruptionSafely(40)`）、`syncV12C03CollectionAchievements` 尚未写入 `src/game/types.ts` 与 `src/game/systems/volume12System.ts`。
3. 外围通用有限复生状态机 `applyLethalRevival`、十凶 10 条专属机制钩子与 `formalMechanismTag`、安澜再生盾与裂界矛印记钩子、以及 83 个新节点 / 9 机关 / 14 支线 / 29 主线追加目标 / 14 遗物 / 3 成就 / 2 称号尚未写入 `src/`。
4. 现有 `src/game/data/volume12WorldData.ts` 中十凶与安澜的 `v12MechanismTag` 文本仍为旧版（已在 R1 配置审计字段标注，待 IMPL-B/C 按 `formalMechanismTag` 同步替换）。

---

## 7. IMPL-0 / A / B / C 实施输入文件清单

- **生成器源码（可随时复用验证确定性）**：
  - `tools/xii-cont-03-frozen/build.mjs`
  - `tools/xii-cont-03-frozen/nodes.mjs`
  - `tools/xii-cont-03-frozen/puzzles.mjs`
  - `tools/xii-cont-03-frozen/meta.mjs`
- **正式实施配置包（18 个文件，位于 `docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/`）**：
  1. `map-node-manifest.json`（SHA-256: `e2cf17c7fcaf62353ff39efbb80b707aa8dfc5c42ee8af9c7425c144a2f27301`）— 7 章 90 节点清单、时长、章名、依赖（IMPL-A/B/C）
  2. `main-quest-config.json`（SHA-256: `a009c2f0b61acf2df0a17584d71d85915f4d10e72f53eb6a6149aefe941e0de6`）— 7 主线 22 原+29 追加目标（含 ch4_04 击杀）（IMPL-A/B/C）
  3. `side-quest-config.json`（SHA-256: `8960c1c63db32291314cfde9d6e1717078ee473d605308c70d8b8ea61a5ba377`）— 14 支线与唯一遗物映射（IMPL-A/B/C）
  4. `puzzle-question-bank.json`（SHA-256: `44881052afedda14ab6058233fc3ae06ea308fe743768e62469520e5bf6ea632`）— 9 机关 32 阶段题库、P05 独立结算、P08/P09 可选削弱（IMPL-A/B/C）
  5. `hidden-event-config.json`（SHA-256: `9aa3a57aad86c66fb3afa609cdfdeb87c83917f4b98155eff2c910f98b23b94b`）— 16 隐藏事件与无随机发现门控（IMPL-A/B/C）
  6. `repeatable-node-config.json`（SHA-256: `6108ebc4042feac74e79dd1436451c11f47eee3655be66cfaa2d2cef28851c46`）— 14 重复节点冷却起算与周期产量（IMPL-A/B/C）
  7. `peripheral-revival-config.json`（SHA-256: `aa72f5dc1e945f8365316f4594e47b984566797199589da31bbac460df8c4973`）— 5 类有限复生、R0–R4 状态机与 `v12_boss_ancestor_remnant_shadow` 注册全参数（IMPL-0/A/B）
  8. `ten-fiends-mechanism-config.json`（SHA-256: `c747e6fadaa2422a49d0a24ecae2e563aafec2f5b9a49b5bcabd3a61b555af92`）— 十凶全机制、HUD 替换文本、P08 生效范围与数值（IMPL-0/B/C）
  9. `anlan-mechanism-config.json`（SHA-256: `b9971aaae22f58b94008b89a70c7475d31f5b2e5985d6ab252b44d4d6973a20f`）— 安澜双战、再生盾、裂界矛印记与 P09 数值（IMPL-0/C）
  10. `l2-resource-config.json`（SHA-256: `7f96e878ffb6587783014595edd5b2cd23965466430af65e87dbad14dd7ebf92`）— L2 新增 14/含旧 16 口径、持续产量时薪与 199 需求表（IMPL-B/C）
  11. `purification-config.json`（SHA-256: `6ffcb44b5cc576b8251faedf761394fc4da30fb13e4c41d886b5ded476b6790d`）— 静心调息 `calmBreathReadyAtMs` 与丹药配置（IMPL-0）
  12. `collection-relic-title-config.json`（SHA-256: `007ea39a052629fab0ffe93febae64924a9cc838e554967c82fde40b916a73d8`）— 14 遗物、3 成就、2 零属性称号注册规格（IMPL-0/A/B/C）
  13. `reward-source-ledger.csv`（SHA-256: `8f349eacb1bb7366a927afaee3a290185680f37f0b35be1022d01326d491ad3e`）— 108 行唯一结算来源账本（IMPL-0/A/B/C）
  14. `progression-dependency-graph.json`（SHA-256: `9763909a32b0fda45be9a2b41109c018e4f940dcf47e4efd9c3344d1e4bcc64f`）— 203 节点 Kahn 拓扑 DAG 与可选准备边（IMPL-0/A/B/C）
  15. `production-id-reconciliation.json`（SHA-256: `ec27516c70b2f75115cfaf067ee5a485a3a06036b77ae278c4429ec1953a4bce`）— 生产库对照与旧标签替换清单（IMPL-0/B/C）
  16. `implementation-test-matrix.json`（SHA-256: `c84fc327076073cd97362d13751f2bada951c66354ea7855cc0b910acd3de9c1`）— IMPL-0/A/B/C 分阶段必过测试门槛矩阵
  17. `pending-gpt-decisions.json`（SHA-256: `d98a21e22770cb9bf6a04e07234ec84f57c149b7f01e2a669be5d28e515a7572`）— 13 项裁决已闭环审计追溯记录（仅审计参考）
  18. `config-validation-report.json`（SHA-256: `62a987e71cf2b1d8d910a2e72a7ae373a6f457649ebc75609df37a36a897f56c`）— 33 项自动校验完整报告

---

## 8. Git 基线、提交与变更文件清单

- **仓库**：`deppinthesky128/wdcs-guaji`
- **`main` 保持不变**：`c795116671eca35e4986c8c38813f89dac7d8079`
- **固定父分支与父提交**：`test/xii-content-03-frozen-config-01` @ `53dbc5fb0bcb08329f7f9849afd31f9ff779d5b0`
- **工作分支**：`test/xii-content-03-frozen-config-01-r1`
- **配置收敛资产提交**：`5f1f2f58238d84a5b723d8540a5a0b56d2c94bf7`（Tree: `b5c9e9c292466266c28c1f3267d04a3225c9cae2`）
- **本报告交付提交**：紧接提交本报告 `docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-R1.md`，最终 `HEAD` 与 `Tree` 见推送后交付摘要（不覆盖历史报告、不改动 `src/`）。
- **相对父提交 `53dbc5fb0bcb08329f7f9849afd31f9ff779d5b0` 全部变更文件（共 18 个）**：
  - `M tools/xii-cont-03-frozen/build.mjs`
  - `M tools/xii-cont-03-frozen/meta.mjs`
  - `M tools/xii-cont-03-frozen/puzzles.mjs`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/anlan-mechanism-config.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/collection-relic-title-config.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/config-validation-report.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/implementation-test-matrix.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/l2-resource-config.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/map-node-manifest.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/pending-gpt-decisions.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/peripheral-revival-config.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/production-id-reconciliation.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/progression-dependency-graph.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/purification-config.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/puzzle-question-bank.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/repeatable-node-config.json`
  - `M docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-data/ten-fiends-mechanism-config.json`
  - `A docs/reports/Stage-XII-CONTENT-03-FROZEN-CONFIG-01-R1.md`

---

## 9. 阻断项声明

- **零配置阻断项（ZERO_CONFIG_BLOCKERS）**：Stage XII-CONTENT-03-FROZEN-CONFIG-01 的全部 13 组 GPT 待裁决事项已 100% 收敛为确定实施配置，新怪物校准与常规掉落定稿，十凶/安澜旧标签冲突清理方案与 HUD 文案定稿，正式实施配置扫描零未决字段，33 项静态配置验证全部通过且生成器双次执行字节一致。
- 当前已正式停止于最终配置冻结交付节点（`origin/test/xii-content-03-frozen-config-01-r1`），等待 GPT 最终验收后按清单启动 IMPL-0。
