# Stage XII-BATCH3-3A2｜P0–P10 权限状态机与关键操作鉴权实施交付报告

## 一、固定基线与分支说明

- **项目仓库**：`https://github.com/deppinthesky128/wdcs-guaji`
- **固定上游源码基线**：`test/xii-batch3-3a1 @ c1d88fb07d5ffccdf50e5f5b5720d70c1198b6bd`
- **本阶段实施分支**：`test/xii-batch3-3a2`（直接由 `c1d88fb07d5ffccdf50e5f5b5720d70c1198b6bd` 切出）
- **主线保护约束**：严禁合并 `main`；未触碰任何既有的历史 Stage 18.x 测试 CSV 输出文件
- **冻结约束核查**：
  - 保留 `REALMS.length === 30`、`realmIndex === 29`、R29 内部 13 阶结构与仙帝三阶内部蜕变；
  - 保留 3A1 已冻结的道痕 72 项来源（合计 150）、三条研究自然成长链及 75% / 85% / 90% 保留规则；
  - 保留 `M_realm × M_gear × M_sys`、V11 固定基准快照、`η_mech`、Schema 9、WDCS1、6 槽位及 Mod 默认关闭与冻结规则；
  - 仅建立祭坛权限查询接口（`checkV12AltarAuthority` / `checkV12OperationAuthority(state, 'altar_final')`），未提前改动 Batch 3B/Batch 4 功能。

---

## 二、实际变更文件清单

| 文件路径 | 变更类型 | 修改说明 |
|---|---|---|
| `src/game/types.ts` | 修改 | 新增 `Volume12AuthorityOperationDomain`、`Volume12AuthorityTransitionRecord` 及 `Volume12State.authorityHistory`（Schema 9 可选兼容字段）。 |
| `src/game/data/volume12WorldData.ts` | 修改 | 完善 `VOLUME12_AUTHORITY_ORDER`、`VOLUME12_AUTHORITY_SPECS`（P0–P10 完整规格表）及 5 张集中鉴权表：`VOLUME12_MAP_MIN_AUTHORITY`、`VOLUME12_R29_BREAKTHROUGH_MIN_AUTHORITY`、`VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY`、`VOLUME12_BOSS_MIN_AUTHORITY`、`VOLUME12_ALTAR_FINAL_MIN_AUTHORITY`。 |
| `src/game/systems/volume12System.ts` | 修改 | 封闭生产环境 `setV12AuthorityLevel`；实现连续证据校验器 `evaluateV12AuthorityTierEvidence` / `computeVerifiedV12MaxAuthorityLevel`、单向状态机 `advanceV12AuthorityLevel` / `checkV12NextAuthorityUnlock`、存档纠偏 `reconcileV12AuthorityProgress` / `cloneVolume12State`、集中运行时鉴权 `checkV12OperationAuthority` / `checkV12AltarAuthority` / `getV12AuthorityOverview`，并接入旅行、R29 突破、研究动作与收益结算。 |
| `src/game/systems/explorationSystem.ts` | 修改 | 在 `isNodePrereqMet`、`interactNpcForExploration`、`startTimedExploration`、`investigateExplorationNode`、`submitPuzzleAttempt` 中对 `xii_` 节点与解谜统一执行 `checkV12OperationAuthority` Fail-Closed 拦截（失败零副作用）。 |
| `src/game/systems/questSystem.ts` | 修改 | 在 `getQuestAcceptLockHint`、`canAcceptQuest`、`interactNpcForQuest`、`claimQuestReward` 中对 `q_v12_` 任务执行 `checkV12OperationAuthority` Fail-Closed 鉴权。 |
| `src/game/systems/combatSystem.ts` | 修改 | 在 `startCombatActivity` 中先于 `checkBossAvailability` 对第十二卷地图与首领执行 `map_travel` + `boss_combat` 运行时权限拦截（失败零消耗、零进入战斗）。 |
| `src/game/systems/offlineSystem.ts` | 修改 | 在离线采集与离线战斗结算中对齐执行 `checkV12OperationAuthority`（`map_travel` / `boss_combat`）Fail-Closed 鉴权。 |
| `src/game/systems/saveSystem.ts` | 修改 | 在反序列化/归一化路径向 `cloneVolume12State` 透传 `completedNodes` 实证上下文，配合 `plotFlags` 与 `defeatedBosses` 完成跨重启连续权限校验。 |
| `src/game/systems/modSaveMigration.ts` | 修改 | 在 Schema 迁移、Mod 存档桶归档与恢复流程透传 `completedNodes` 上下文并触发权威 Fail-Closed 校准，防止旧存档或 Mod 切换伪造高权能。 |
| `src/game/systems/characterAppearanceSystem.ts` | 修改 | 在外观快照保存/恢复路径向 `cloneVolume12State` 透传 `completedNodes`，确保 Mod OFF→ON 与角色外观恢复的一致性。 |
| `src/App.tsx` | 修改 | 在 `handleInvestigateNode`、`handleNpcExplorationAction`、`handleTalkQuestNpc`、`handleStartTimedExploration` 的 UI 自动切图前增加 `canTravelVolume12Map` 守卫，避免越权重定向与状态污染。 |
| `src/components/Volume12View.tsx` | 修改 | 新增只读 `v12-authority-panel` 面板：展示当前权能等级、P0–P10 全阶梯总览、已授予权限能力、下一级未满足证据清单及受限操作原因提示；零一键解锁/绕过按钮，且不出现任何越权或“权能徽章”字样。 |
| `src/game/testHelpers/v12TestHelpers.ts` | 修改 | 新增仅限测试使用的 `testSetV12AuthorityLevel` 与 `testPrepareV12AuthorityEvidenceUpTo` 夹具构建器；全仓库校验确认生产源码零导入 `testHelpers`。 |
| `src/game/stage_xii_map_01.test.ts` | 修改（测试夹具） | 为高阶地图穿行/Boss/计时节点测试补充合法权限前置夹具。 |
| `src/game/stage_xii_realm_implement_01_b1.test.ts` | 修改（测试夹具） | 验证生产 `setV12AuthorityLevel` 已锁定，边界测试切至 `testSetV12AuthorityLevel` 与 `testPrepareV12AuthorityEvidenceUpTo`。 |
| `src/game/stage_xii_realm_implement_01_b2.test.ts` | 修改（测试夹具） | 为 R29 突破至 `jidao_deep` 及外围/断界山战斗测试补充对应权限前置证据。 |
| `src/game/stage_xii_realm_harden_01.test.ts` | 修改（测试夹具） | 为 `grantV12AllMapAndResearchPrereqs` 等辅助路径补充对应 P3/P6/P9/P10 权限证据。 |
| `src/game/stage_xii_batch3_3a1.test.ts` | 修改（测试夹具） | 按地图权能顺序编排 `3A1` 专项流程测试，补充 `testPrepareV12AuthorityEvidenceUpTo` 以满足运行时鉴权（不削弱任何原断言）。 |
| `src/game/engine.test.ts` | 修改（测试夹具） | 为 `Stage 15 Test 193`（全节点闭环）与 `Test 194`（全任务闭环）中的 `node_v12_*` / `q_v12_*` 迭代项修正 R29 合法索引 `realmIndex = 29` 并补充相应权能前置。 |
| `src/game/stage_xii_batch3_3a2.test.ts` | 新增 | 新增 Batch 3-3A2 专项测试套件（`3A2-A-01`、`3A2-B-01`、`3A2-B-02`、`3A2-C-01`、`3A2-D-01`）。 |
| `docs/reports/Stage-XII-BATCH3-3A2.md` | 新增 | 本实施交付报告。 |

---

## 三、P0–P10 权限规格完整总表

配置权威源：`src/game/data/volume12WorldData.ts`（`VOLUME12_AUTHORITY_ORDER`、`VOLUME12_AUTHORITY_SPECS`）。

| 等级 | 称号 | 核心授权范围 | 前置等级 | 可验证权威证据 | 拒绝提示（`denialReason`） |
|---|---|---|---|---|---|
| `P0` | 基础观测权能 | 开启第十二卷《诡异高原》；通行探索三条并行主通道（`XII-01~09`）及通道谜题/主线；保持 `R29.0` 仙帝初踏观测态 | `null` | 启用《完美遮天》Mod 且达到 `realmIndex === 29` 并正式踏入第十二卷（`enteredAt`） | 需先启用《完美遮天》Mod、登临 R29 仙帝境并正式开启第十二卷。 |
| `P1` | 通道破封权能 | R29 内部蜕变（`仙帝三道沉淀`、`仙帝极巅·半步临界`）；原初研究主动动作 `act_res_pri_l1_analysis`；古地府浅中层（`XII-H01~H03`） | `P0` | 至少完成 1 条主通道主线并击败对应通道镇守首领，且 `daoTraceInsight >= 5` | 权限不足（需 P1 通道破封权能）：请先在三条主通道中任一贯通并击败镇守首领、道痕 ≥ 5。 |
| `P2` | 外围越界权能 | 通行探索高原外围（`XII-10~13`）及主线任务/节点；突破 `r29_half_jidao_1`（半步祭道一重） | `P1` | 三条主通道（魂河/天帝葬坑/四极浮土）全数贯通且三名镇守首领全部击败，`daoTraceInsight >= 15` | 权限不足（需 P2 外围越界权能）：须先贯通魂河/天帝葬坑/四极浮土全部三条通道，道痕 ≥ 15。 |
| `P3` | 古史印证权能 | 通行探索缓冲地带前段（`XII-14~16`）、前六名十凶与仙帝安澜；突破半步二/三重；研究动作 `act_res_pri_l2_analysis` | `P2` | 完成 `XII-13` 荒影节点、击败外围战帝首领、完成第四篇外围主线，且 `daoTraceInsight >= 40` | 权限不足（需 P3 古史印证权能）：须完成高原外围（XII-10~13）全部主线、击败战帝且道痕 ≥ 40。 |
| `P4` | 十凶试锋权能 | 迎战祭道安澜与后四名十凶；通行 `XII-17` 祖庭沉眠门户；突破半步四/五重 | `P3` | 击败至少 6 位十凶、击退仙帝安澜、完成 `XII-14/15` 采样解析节点，且 `daoTraceInsight >= 55` | 权限不足（需 P4 十凶试锋权能）：须先击败 ≥6 位十凶、击退仙帝态安澜、完成采样分析且道痕 ≥ 55。 |
| `P5` | 轮回调查与核心准入权能 | 通行探索 `XII-H04` 轮回源室与 `XII-18~19` 高原核心前段；主动研究 `act_res_rev_seal_analysis`；突破半步六重 | `P4` | 十凶全部肃清（10/10）、击退祭道安澜、完成 `XII-17` 门户启封，且 `daoTraceInsight >= 80` | 权限不足（需 P5 轮回调查与核心准入权能）：须完成十凶全部镇压、击退祭道安澜与第五篇缓冲主线。 |
| `P6` | 复活机制解析权能 | 通行探索高原核心深段（`XII-20~21`）测绘复活回路与意识频谱；突破半步七重 | `P5` | 完成 `XII-18/19` 核心探查节点、击败核心古殿首领 `v12_boss_core_palace_emperor`，且 `daoTraceInsight >= 90` | 权限不足（需 P6 复活机制解析权能）：须完成核心外殿节点探查、击败核心古殿之主且道痕 ≥ 90。 |
| `P7` | 高原意识谱测与祭坛外围权能 | 开放三路线深阶合成动作（`act_res_pri_l2_deep_synthesis` / `act_res_rev_final_cut` / `act_res_con_final_synthesis`）；通行 `XII-22` 祭坛外围；突破半步八重 | `P6` | 完成 `XII-20/21` 核心节点与第六篇主线、意识研究 `consciousnessPct >= 75` 且 `daoTraceInsight >= 103` | 权限不足（需 P7 祭坛外围权能）：须完成核心深段（XII-20/21）测绘、意识研究 ≥ 75% 且道痕 ≥ 103。 |
| `P8` | 六印会盟与十祖殿堂权能 | 通行探索 `XII-23` 十祖遗忘殿堂并直面十大始祖；突破半步九重 | `P7` | 完成 `XII-22` 圣贤会盟节点、击败护法安澜、集齐 6 枚圣贤印记，且 `daoTraceInsight >= 120` | 权限不足（需 P8 十祖殿堂权能）：须完成祭坛外围会盟、击败护法安澜、集齐 6 枚圣贤印记且道痕 ≥ 120。 |
| `P9` | 祭道初阶与终极祭坛准入权能 | 突破 `r29_jidao_initial` / `r29_jidao_steady`；通行探索 `XII-24` 原初终极祭坛并探查铜棺余烬节点 | `P8` | 至少镇压 1 位十大始祖、三项研究均 `>= 75%`，且 `daoTraceInsight >= 130` | 权限不足（需 P9 终极祭坛准入权能）：须镇压至少 1 位始祖、三项研究均 ≥ 75% 且道痕 ≥ 130。 |
| `P10` | 终极祭坛与破源统御权能 | 突破 R29 终阶 `r29_jidao_deep`（祭道深耕）；满足 `XII-24` 原初终极祭坛 `altar_final` 查询校验接口 | `P9` | 十位始祖全数镇压（10/10）、完成 `XII-23/24` 核心探索、三项研究均 `>= 90%`，且 `daoTraceInsight >= 150` | 权限不足（需 P10 终极破源统御权能）：须十祖全数镇压、完成 XII-23/24 探查、三项研究均 ≥ 90% 且道痕达 150。 |

---

## 四、单向权限状态机与防跳级机制

1. **生产设置接口封闭**：`setV12AuthorityLevel` 在生产代码中无条件返回 `{ ok: false, reason: '权威权限等级已由受控单向状态机接管，禁止直接修改。' }`，不会改动 `authorityLevel`。
2. **连续证据评估（`computeVerifiedV12MaxAuthorityLevel`）**：必须严格按 `P1 -> P2 -> ... -> P10` 顺序连续验证每一级的 `evaluateV12AuthorityTierEvidence`。任一前置阶梯存在缺口时立即停止，后续阶梯即使单点满足也不允许越级认领。
3. **单步推进与 `P10` 幂等**：
   - `advanceV12AuthorityLevel(state, now)` 与内部触发器 `tryAdvanceV12AuthorityStep` 每次最多向前推进 `+1` 级（例如 `P0 -> P1`）；
   - 若同时满足多级条件，需显式多次递进确认，彻底杜绝单次事件跳级；
   - 抵达 `P10` 后再次调用 `advanceV12AuthorityLevel` 返回 `{ ok: true, advanced: false, currentLevel: 'P10' }`，保持幂等且拒绝任何回退；
   - 在 `settleV12ExplorationRewards`、`settleV12QuestRewards`、`recordV12CombatVictory`、`advanceV12ResearchTrack` 与 `syncVolume12Progress` 后仅触发受控单步检查与对齐。
4. **审计日志（`authorityHistory`）**：每次合法晋升（`advance`）与存档纠偏降格（`fail_closed_reconcile`）均记录 `{ from, to, reason, trigger, timestamp }`（保留最近 32 条）。

---

## 五、集中式运行时鉴权矩阵（Fail-Closed 零副作用）

所有关键入口均汇聚至 `checkV12OperationAuthority(state, domain, targetId?)` 与 `getRequiredV12AuthorityForOperation(domain, targetId)`：

| 操作域（`domain`） | 接入位置 | 规则来源 | 拒绝行为 |
|---|---|---|---|
| `map_travel` | `volume12System.canTravelVolume12Map`、`App.tsx` 自动跳转守卫 | `VOLUME12_MAP_MIN_AUTHORITY`（全 28 张地图） | 禁止切图并保持 `currentMapId` 不变 |
| `r29_breakthrough` | `checkV12R29InternalBreakthrough` → `attemptV12R29InternalBreakthrough` | `VOLUME12_R29_BREAKTHROUGH_MIN_AUTHORITY`（全部 14 个跃迁节点） | 阻止突破、不改阶位、不扣消耗 |
| `research_action` | `getV12ResearchActionStatus` → `advanceV12ResearchTrack` | `VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY`（全部 6 项耗材动作） | 拒绝研究、零消耗材料、不增研究百分比与次数 |
| `exploration_node` | `explorationSystem.ts`：`isNodePrereqMet`、`investigateExplorationNode`、`startTimedExploration`、`interactNpcForExploration` | 节点所属地图对应最低权能（及 `P0` 基线） | 拒绝调查/计次/对话、不记录节点完成与奖励 |
| `puzzle` | `explorationSystem.ts`：`submitPuzzleAttempt` | 解谜对应地图最低权能（如 `puz_v12_netherworld_archive_decode` 须 `P5`） | 拒绝提交、不更新解谜状态与奖励 |
| `quest` | `questSystem.ts`：`canAcceptQuest`、`getQuestAcceptLockHint`、`interactNpcForQuest`、`claimQuestReward` | `q_v12_*` 绑定地图与目标 Boss 权能门槛 | 拒绝接取/领奖、不发放奖励 |
| `boss_combat` | `combatSystem.ts`：`startCombatActivity`（先于 `checkBossAvailability`）；`offlineSystem.ts`：离线采集/战斗 | `VOLUME12_MAP_MIN_AUTHORITY` + `VOLUME12_BOSS_MIN_AUTHORITY` | 在线零进入战斗；离线零计算第十二卷越权地图/Boss 收益 |
| `altar_final` | `checkV12AltarAuthority(state)` / `checkV12OperationAuthority(state, 'altar_final')` | `VOLUME12_ALTAR_FINAL_MIN_AUTHORITY`（`P10`） | 仅提供预留权限查询接口，待 Batch 4 祭坛状态机接入 |

---

## 六、存档、迁移与 Mod 切换 Fail-Closed 一致性

1. **`cloneVolume12State` 与 `reconcileV12AuthorityProgress`**：
   - 在反序列化或构建运行时副本时接收外部 `evidence`（`completedNodes`、`plotFlags`、`defeatedBosses`）叠加当前 `tenFiendsDefeated`、`anlanState`、`ancestorsTracker`、`sageMarks`、`daoTraceInsight` 与 `researchProgress`，重新计算连续最大可信权能 `verifiedMax`；
   - 若读档或内存中存在无实证支撑的虚高权能（如直接改写 JSON 为 `P8`/`P10` 但缺少前置节点/通道/Boss 击杀/道痕），立即 Fail-Closed 压回实际可信上限并写入 `fail_closed_reconcile` 审计日志。
2. **全链路上下文透传**：
   - `saveSystem.ts`（读档解析与快照归一）、`modSaveMigration.ts`（Schema 迁移与 Mod 存档桶归档/恢复）以及 `characterAppearanceSystem.ts`（外观快照还原）均统一传入 `completedNodes`，确保合法进度在 Mod OFF↔ON、JSON/WDCS1 导入导出与 6 槽位切换后不误伤、不降级，同时篡改态一律被钳制。

---

## 七、UI 展示与生产隔离验证

- **只读权限面板（`src/components/Volume12View.tsx`）**：
  - 渲染 `v12-authority-panel`，明确展示当前权能等级与称号、P0–P10 全阶梯解锁/锁定状态、当前已授予权限能力、下一等级未满足条件清单及受限操作说明；
  - 不存在任何直接升权/一键解锁按钮，亦不包含“权能徽章”等误导性文案。
- **`testHelpers` 严格隔离验证**：
  - 全仓检索 `rg -n "v12TestHelpers|testHelpers" src/` 仅命中 `*.test.ts` 文件（8 个测试文件），零生产代码导入。

---

## 八、合规历史测试夹具迁移逐项披露

因本阶段正式在探索、任务、战斗、研究与 R29 突破入口启用真实 Fail-Closed 权限门控，部分早期测试夹具曾直接跳过前置章直接测试后续章节节点/Boss/突破。所有调整均仅补齐合法前置证据或规范化夹具步骤，**零削弱任何原有断言**：

1. **`src/game/stage_xii_map_01.test.ts`**：为涉及高阶地图穿行（`P6`/`P9`）、终极祭坛战斗（`P9`）与高原外围定时节点（`P2`）的四处测试补充 `testPrepareV12AuthorityEvidenceUpTo`。
2. **`src/game/stage_xii_realm_implement_01_b1.test.ts`**：更新 `B1-TEST-03`/`05` 对已封闭的 `setV12AuthorityLevel` 进行拒绝验证，并使用测试专用 `testSetV12AuthorityLevel` 与 `testPrepareV12AuthorityEvidenceUpTo('P9')` 覆盖序列化边界。
3. **`src/game/stage_xii_realm_implement_01_b2.test.ts`**：为全 13 阶突破链补充 `P9`/`P10` 前置证据，为外围和断界山战斗对照用例补充 `P3` 权限前置。
4. **`src/game/stage_xii_realm_harden_01.test.ts`**：在 `grantV12AllMapAndResearchPrereqs`、`advanceV12ToDeepJidao` 及十凶/圣贤印记校验场景按需补齐 `P3`/`P6`/`P9`/`P10` 权限实证（保留既有更高研究与道痕参数）。
5. **`src/game/stage_xii_batch3_3a1.test.ts`**：按章序与地图权能顺序编排 `3A1-A`、`3A1-B`、`3A1-C`、`3A1-R1` 中跨章节自然源调用顺序，并在对应段落前通过 `testPrepareV12AuthorityEvidenceUpTo` 补齐合法权能前置，全部 7 项测试与原断言 100% 保留。
6. **`src/game/engine.test.ts`**：在 `Stage 15 Test 193`（607 V1–V11 + 28 V12 节点闭环）与 `Test 194`（128 V1–V11 + 28 V12 任务闭环）中，为第十二卷节点与任务分支修正旧夹具的越界 `realmIndex = 30 -> 29`、初始化 `enteredAt` 并注入对应 `VOLUME12_MAP_MIN_AUTHORITY` / `P10` 权限前置（V1–V11 测试路径完全不变）。

---

## 九、验证与回归测试结果

以下为最终代码提交前的实测结果（报告写入后已再次完整校验 `lint`、`vite build`、7 个 V12 套件、`stage_xi17_*` 及全仓 `npm test` 基线对比）：

| 检查项 | 命令 | 结果 |
|---|---|---|
| TypeScript 类型检查 | `npm run lint` (`tsc --noEmit`) | 退出码 `0`（零错误） |
| 前端打包构建 | `npx vite build` | 退出码 `0`（构建成功） |
| 第十二卷全系列 7 个专项套件 | `npx tsx --test src/game/stage_xii_map_01.test.ts src/game/stage_xii_realm_implement_01_b1.test.ts src/game/stage_xii_realm_implement_01_b2.test.ts src/game/stage_xii_realm_harden_01.test.ts src/game/stage_xii_realm_harden_02.test.ts src/game/stage_xii_batch3_3a1.test.ts src/game/stage_xii_batch3_3a2.test.ts` | `7` 个套件、`56` 项测试：`56` 通过、`0` 失败 |
| 第十一卷专项回归组 | `npx tsx --test src/game/stage_xi17_*.test.ts` | `16` 个套件、`111` 项测试：`111` 通过、`0` 失败 |
| 全仓 `npm test` 基线对照（`c1d88fb` vs 3A2） | 上游基线 `c1d88fb` 与 3A2 各自执行 `npm test` 并对 `^not ok ` 执行 `diff -u` | 上游基线：`405` 项，`378` 通过、`27` 失败（均为既有 Stage 18.x 数值/合成/平衡历史失败）；<br>3A2 终版：`405` 项，`378` 通过、`27` 失败（与基线失败列表逐行对比 `diff` 为空，零新增回归） |

---

## 十、未实施范围声明（严格守界）

以下内容均有意保留至后续批次，不在本阶段实施范围内：

- Batch 3B 侵蚀系统深改（0.85 阈值、100 失控坏结局、净世丹交互改版）；
- Batch 4 `XII-24` 终极祭坛 11 项破源条件状态机与铜棺之主挑战实装（本次仅完成 `checkV12AltarAuthority` / `checkV12OperationAuthority(state, 'altar_final')` 权限预留查询接口）；
- 十大始祖复活战斗机制重做与终局多结局结算逻辑扩展。
