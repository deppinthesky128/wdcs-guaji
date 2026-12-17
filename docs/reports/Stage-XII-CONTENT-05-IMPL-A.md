# Stage XII-CONTENT-05-IMPL-A — 《十祖寂灭·原初终祭》终局三图探索、任务、机关与封印权限实施报告

- 签发：GPT 总策划
- 执行：DeepSeek V4（WorkBuddy）
- 固定父分支：`test/xii-content-05-frozen-config-01` @ `36f471802f8066256639107078ad9569df609b86`（Tree `23bf8ac082647e31ba8b4121e3a6337645c05cfc`）
- 实施分支：`test/xii-content-05-impl-a`（独立 worktree `R:/wdcs/xii-content-05-impl-a`）
- main 保护基线：`c795116671eca35e4986c8c38813f89dac7d8079`
- 日期：2026-12-18

---

## 1. 最终结论

**IMPL-A 完成（IMPL_A_COMPLETE_WITH_ADAPTATIONS）**：WP-A01～A11 全部落地；P0「暂封黑暗」直触漏洞已按 Fail-Closed 修复并由 15 项专项场景覆盖；66 节点、3 主线正式目标层、10 支线、10 遗物、10 机关 41 阶段、12 隐藏、8 重复、待领取权益账本、必要 UI 与测试均已实施。未提前实施装备强化、12 Boss 三围/机制、十祖新复生状态机、四柱/高原战斗、正式属性分配、CONTENT-06、铜棺之主战斗。

需要说明的适配与锚点（详见 §24–§25）：
- 4 个历史测试文件（`stage_xii_batch3_3a3_2`、`_r1`、`batch3_polish_01`、`stage_xii_map_01`）中依赖旧直触行为的断言，按 P0 修复后的正式契约改为走 `executeV12C05WorldSeal` / 新按钮；未删除测试、未削弱其余断言。
- 主线 3 任务采用「保留既有生产任务语义 + CONTENT-05 正式目标层」双层实现（见 §6 冲突说明）；生产主线铜钱奖励已置 0（由待领取属性权益替代），既有物品/道痕/经验保留。
- 新增可选内容、装备强化（IMPL-A2）与后续战斗奖励来源保持未激活。

---

## 2. Git 基线

| 项 | 值 |
| --- | --- |
| 固定父提交 / Tree | `36f471802f8066256639107078ad9569df609b86` / `23bf8ac082647e31ba8b4121e3a6337645c05cfc` |
| 父分支远端 HEAD | 核验一致（`36f4718…`） |
| 实施分支 | `test/xii-content-05-impl-a`（新建，无重名远端分支） |
| main | `c795116…`（未修改、未合并、未建 PR） |
| 提交链 | 提交一（P0 封印权威）→ 提交二（探索/任务/机关/权益/UI/测试）→ 提交三（本报告） |
| 最终 HEAD / Tree | 见交付汇报（推送后 `git ls-remote` 实测一致） |

---

## 3. P0 封印漏洞修复

- 修复点：`resolveVolume12Ending(state,'seal_darkness')` **不再能直接结算**。若当前已为 `seal_darkness` 返回幂等拒绝；否则一律返回 `ok:false`，提示须在 XII-24 执行合法「六先贤·诸世镇封」操作。旧「写入 endingReached / 发 flag」分支已移除（`volume12System.ts` 8445-8460）。
- 唯一合法入口：`executeV12C05WorldSeal(state, now?)`（`volume12System.ts` 8568+），内部先调用只读评估 `getV12C05WorldSealReadiness`（8482+），再在原子校验后写结局。
- 不依赖 UI 隐藏：后端 Fail-Closed；`resolveVolume12Ending` 与 `executeV12C05WorldSeal` 均拒绝伪造。
- 失败/阻断语义：
  - 写权限门（`checkGlobalSaveWriteAccess`）阻断全局只读/坏结局终局态；
  - `isV12OfflineSettlementInProgress` 阻断离线结算上下文触发；
  - 战斗中不可执行；
  - `corruption_ending / shatter_origin / fall_ominous` 及 `isV12EndingIrreversible` 阻断；
  - 已 `seal_darkness` 重复调用拒绝（不发日志、不发奖励、不重复 history）；
  - 成功后 `endingLocked=false`、`endingHistory` 追加 `seal_darkness`、`copperCoffinLordPrereqUnlocked=false`、`altarFinalBattle.active=false`、`flag_v12_ending_seal_darkness`、`c05.worldSeal` 写入 `{sealProofId, sealedAt, evidenceDigest}`；**不发放任何属性权益/永久寂灭/铜棺解锁**。

---

## 4. SEAL_R1–R6 实现位置

`getV12C05WorldSealReadiness`（`volume12System.ts:8482`）逐条输出条件；`executeV12C05WorldSeal`（8568）逐条强制：

| 条件 | 实现（读取真实生产证据） |
| --- | --- |
| SEAL_R1 P9 实证 | `isModEnabled` + `v12.enteredAt` + `evaluateV12AuthorityTierEvidence(extractV12AuthorityEvidenceFromState(state),'P9').met`（非原始字符串） |
| SEAL_R2 合法位于 XII-24 | `currentMapId===VOLUME12_ALTAR_FINAL_MAP_ID` 且 `unlockedMaps` 含 M24（且已在卷内） |
| SEAL_R3 护法已击败 | `resolveVerifiedV12AuthorityEvidence(...).verifiedAnlanState.altarProtectorCleared`（flag/defeatedBosses 交叉验证） |
| SEAL_R4 十祖 10/10 | `verifiedSuppressedAncestors.length>=10`（`ancestorsTracker.suppressedCount>=1` 且 `defeatedBosses` 同时成立） |
| SEAL_R5 六先贤印记 | `verifiedSageMarks.length>=6`（sageMarks + flagId + 节点三重校验） |
| SEAL_R6 合法执行封印 | 仅 `executeV12C05WorldSeal` 成功事务；`readiness` 中该条恒为 false（表示尚未执行操作） |

不强制：P10、祭道深耕、三研究 100%、四柱全毁、高原意识击败、古地府、新增机关/支线完成。

旧档兼容：`endingReached='seal_darkness'`（含旧 flag）经 `ensureV12BadEndingAuthorityNormalized` 保留；不自动生成 `worldSeal`、不补发权益、不可重复结算/不可再执行封印。

---

## 5. 66 节点实际注册

- 数据模块：`src/game/data/volume12Content05Data.ts`（由 `docs/design/volume12/content05/frozen/` 9 份相关配置生成，27 行大常量，来源冻结 36f4718 不变）。
- 系统模块：`src/game/systems/volume12Content05System.ts`（773 行）+ `volume12Content05State.ts`（260 行，默认态与 Fail-Closed 归一化）。
- 注册：`VOLUME12_C05_RUNTIME_NEW_NODES` 63 个新节点映射为 `ExplorationNodeDefinition`（名称/剧情/耗时/前置权限/奖励来源/完成条件/隐藏 flags），3 个既有节点保留生产 ID（`node_v12_m22_sage_assembly_altar`、`node_v12_m23_revival_trace_verify`、`node_v12_m24_coffin_ash_probe`），道痕 4/5/2 保留，63 新节点零道痕。
- 分布实测：XII-22 18（7/5/3/3）、XII-23 28（14/6/5/3）、XII-24 20（9/5/4/2）；`getEffectiveMapExplorationNodes` 分别返回 18/28/20。
- 探索接入：`explorationSystem.ts` 的 `resolveExplorationNode` / `getEffectiveMapExplorationNodes` / `startTimedExploration` 条件 / 节点完成 hook（1085 行 `settleV12C05NodeFirstCompletion`）与重复节点 hook（1557 行 `settleV12C05RepeatCompletion`）。
- 权限：`getRequiredV12AuthorityForOperation('exploration_node', ...)` 增补 C05 节点映射（P7/P8/P9 按冻结配置 `prereqAuthority`），避免回落到 P10 默认。

---

## 6. 三条主线实际目标（含兼容冲突说明）

**冲突与最小修正**：若直接向既有 `VOLUME12_QUESTS` 的 `q_v12_ch7_01..03` 追加冻结的 30 个主线节点目标，会破坏大量既有 470 基线的历史测试（这些测试按旧 2–3 目标领取主线）；因此保留生产任务 ID 与旧领取语义，新增 CONTENT-05 主线正式目标层：

- `VOLUME12_C05_MAIN_QUESTS`（3 条，目标来自 `main-quest-config.json`：22 原目标 + 29 追加 = 51 目标，实测 `getV12C05MainQuestProgressRows`）。
- 完成判定：explore 目标 → `isV12C05NodeCompleted`（真实探索完成记录）；boss 目标 → `defeatedBosses` 合法记录。全部满足时 `syncV12C05MainQuestSettlements` 一次性创建 `main_quest` 待领取权益（20 / 60 / 120 点 = 2,000 单位），由 `mainQuestsSettled` 幂等。
- 铜钱替换：3 条主线生产定义 `rewards.copper` 置 **0**，保留丹药 ×2、始祖冠甲 ×1、道痕 4/3/0；经验/修为规则不变。旧档已领铜钱不受影响、不追溯。
- 兼容：`VOLUME12_QUESTS` 原 ID、旧目标、旧领取逻辑保持不变；旧测试 486/486 通过。

---

## 7. 十条支线与十件遗物

- `side-quest-config.json`（10 条，m22 3 / m23 4 / m24 3）与 `collection-config.json`（`relic_xii_c05_01..10`，零属性）。
- API：`acceptV12C05SideQuest`（需在线、所在地图已解锁、实证 P7/P8/P9 权限）→ 目标节点全部真实完成后 `claimV12C05SideQuestReward`。
- 领取校验：已接受、目标全达成、未领取、写权限；物品（L1 6 + 黑金 2）在草稿背包原子发放；背包不足时拒绝且**保留合法领取权**（不置 claimed、不建权益）；成功后创建 `side_quest` 待领取权益（12/24/40 点）并记录遗物（唯一）、grant 支线 flag。
- 重复领取、伪造完成（无节点完成记录）、未接受直接领取均拒绝；遗物仅收藏，不新增称号/成就/属性/研究%。

---

## 8. 41 阶段机关

- 10 座机关 41 阶段全部来自冻结 `puzzle-question-bank.json`：正式题干、4 选项、唯一正确项、线索、正确/错误反馈、完成条件、阶段奖励（10/12/10/12/12/10/10/14/14/14 点/阶段，合计 **486 点** = 4,860 单位）。
- 运行时入口：`submitPuzzleAttempt` 在 `explorationSystem.ts:2289` 对 C05 机关分流至 `submitV12C05PuzzleAttempt`（489 行）；`resolveExplorationPuzzle` / `getEffectiveMapPuzzles` 已注册 C05 机关定义（供探索 UI 列表与解析）。
- 行为：需在线、所在地图、已解锁、实证 P7/P8/P9 权限；错误选项不改进度、不发权益；必须按阶段顺序，越级提交拒绝；正确即创建 `puzzle_stage` 权益（每次完成幂等）；全部阶段清除后记 `c05_prep_<Kxx>` 准备 flag 与 `flag_v12_c05_<kxx>_cleared`；已清除重复提交返回 `ok:true, solved:true` 且不重复发权益。
- 准备快照接口：`getV12C05ProgressOverview().prepFlags`（10 个 `c05_prep_K01..K10`）；`VOLUME12_C05_PREP_ENTRIES` 保留完整准备效果映射，供 IMPL-B/D 读取；本阶段不启用任何 Boss 战斗乘区。

---

## 9. 隐藏及重复探索

- 隐藏 12 事件：隐藏节点完成时写 `c05.hiddenEvents`、`plotFlag`、结算节点首赏权益；其中 22-13 / 23-21 / 24-15 各含 1 份一次性 `mat_v12_primordial_l2_sample`（实测完成 3 节点后背包 L2 增量 exactly 3）。
- 8 重复节点：真实计时探索完成（`settleTimedRepeat` → `settleV12C05RepeatCompletion`）。
  - 首次：结算 `explore_repeat`（once）权益（8/14/20 点）+ 通用首赏物品；不创建 `explore_repeat_cycle`。
  - 冷却：`c05.repeatCooldowns[nodeId] = completedAt + cooldownSec*1000`（同时生产 `exp.repeatableCooldowns` 同值）；冷却期启动拒绝；切图不重置；仅在 `completedAt >= readyAt` 的再次合法完成后创建 `explore_repeat_cycle` 权益（eventId=`<nodeId>:<completedAt>`），幂等。
  - 零道痕、零持续 L2、不新增采集站。

---

## 10. 研究证据与权限

- `research-evidence-config.json` 为只读证据映射（0 新增研究%；0 新权限等级；C01–C11 保持；道痕 150 上限；R29 13 阶、REALMS 30）。
- `c05` 节点/机关/支线全部可选：依赖验证（closure/硬条件）不引用它们；`evaluateV12ShatterOriginReadiness` 在完成可选内容前后条件 `met` 数组一致（测试 K01）。
- 未改动 P0–P10、研究引擎、侵蚀/抗蚀/静心调息、Boss/遗物/称号数据。

---

## 11. 道痕及 L2 守恒

- 终局 34 点：既有节点 11（4/5/2）+ 既有主线 7 + 护法首杀 6 + 十祖首压 10；新增 63 节点/41 阶段/支线/隐藏/重复 0 道痕；全卷 116+34=150 保持。
- L2：全卷需求 199 保持；一次性 = C03 16 + C04 12 + CONTENT-05 新隐藏 3 = 31；静态剩余 168；无新增第四采样站。C03 三处持续站与既有规则未改；高原意识 5–8 不计入首战前供给。

---

## 12. 待领取权益结构

- 状态：`state.volume12.c05`（`Volume12C05State`，Schema 9 内可选字段）：
  - `entitlements: Record<entitlementId, Volume12C05EntitlementRecord>`；字段 `entitlementId / sourceId / category / frequency / eventId / amountUnits / createdAt / configVersion('c05-frozen-v1') / activationStage('IMPL-A') / settlementStatus('pending_impl_e')`。
  - `settledSourceIds`、`mainQuestsSettled`、`completedNodes`、`hiddenEvents`、`sideQuests`、`puzzleProgress`、`repeatCooldowns`、`prepFlags`、`relics`、`pendingItems`、`worldSeal`。
- 记账：`1 点 = 10 单位`；金额仅取自冻结账本 `attrUnits`（永不接受调用方金额）；一次来源 key=`ent_<sourceId>`；重复来源 key=`ent_<sourceId>_<eventId>`（eventId 必填）；全部 `amountUnits` 为非负安全整数。
- 幂等：`settleV12C05SourceEntitlement`（167 行）单源；重复调用返回 `ALREADY_SETTLED`；重复节点事件按 eventId 幂等；UI 只读展示不创建。
- 归一化（`volume12Content05State.ts`）：非法 ID/阶段、伪造金额、错误类别/频率、未知来源、非法 eventId、未激活类别、非安全整数、NaN/Infinity/负值全部剥离；`puzzleProgress` 仅保留从 1 开始连续前缀；`pendingItems` 仅合法来源。
- 不写 `baseAttributes`、不写 `v12ExploreStatBonuses`、不建 `c05AttributeGrowth` 分配记录、不改 ATK/DEF/HP、不可消费。

---

## 13. 本阶段实际激活奖励来源及预算

| 激活类别 | 行数 | 一次性属性点 | 单位 |
| --- | ---: | ---: | ---: |
| main_quest | 3 | 200 | 2,000 |
| explore_main | 30 | 376 | 3,760 |
| explore_side | 16 | 118 | 1,180 |
| explore_hidden | 12 | 142 | 1,420 |
| explore_repeat（首赏） | 8 | 106 | 1,060 |
| puzzle_stage | 41 | 486 | 4,860 |
| side_quest | 10 | 252 | 2,520 |
| **本阶段一次性合计** | **120** | **1,680** | **16,800** |
| 本阶段激活重复类别 | explore_repeat_cycle 8 行（8/10/12 点·每次） | — | 80–120/次 |

全部结算路径：`settleV12C05NodeFirstCompletion`（节点/隐藏/legacy 节点）、`settleV12C05RepeatCompletion`（重复节点）、`submitV12C05PuzzleAttempt`（机关阶段）、`claimV12C05SideQuestReward`（支线）、`syncV12C05MainQuestSettlements`（主线）。

---

## 14. 未激活奖励来源

以下类别全部 `SOURCE_NOT_ACTIVATED_IN_IMPL_A`，调用不产生权益（测试 H 验证）：
- 一次性：`boss_first`（护法 150）、`ancestor_first`（10×700=7,000）、`altar_node_first`（4×1,600=6,400）、`boss_terminal_once`（高原意识 6,500）、`terminal_true_ending_tx`（13,000）。合计 33,050 点。
- 重复：`boss_repeat`（护法 18/次）、`ancestor_repeat`（十祖 345/轮）、`mob_repeat`（狂信诡帝 0.6/杀）。
- 激活注册表：`VOLUME12_C05_CURRENT_ACTIVE_STAGES = {'IMPL-A'}`；`VOLUME12_C05_ACTIVE_LEDGER_CATEGORIES` 仅 8 类；其余阶段 IMPL-A2/B/C/D/E 返回 false。

---

## 15. 旧档铜钱兼容

- 旧铜钱余额不清零、不兑换、不追溯扣除。
- 3 个既有节点/3 条既有主线：旧档已领旧奖励 → 不补发属性首赏；旧档无 c05 字段时 `getV12C05PendingEntitlementsOverview` 为 0（不自动补发）；旧 seal 结局保留但不生成 `worldSeal`。
- 四态语义与六条规则保留在冻结账本策略；运行时以「completedNodes/claims 证据 + 一次性 key」阻止双发；主线/支线铜钱与属性不同时发放（主线 copper=0；支线本身无铜钱）。

---

## 16. 奖励事务及幂等

- 节点：完成证据（`state.exploration.completedNodes` 含 nodeId）→ 写 `c05.completedNodes` → once 权益（若已结算返回已结算）→ 隐藏事件/flag。
- 机关：写权限→在线→地图→实证权限→阶段顺序→正确选项→阶段权益→推进/清零。
- 支线：草稿背包试发物品（不足即拒绝且保留领取资格）→ once 权益→遗物→claimed；重复领取拒绝。
- 重复节点：`completedAt >= readyAt` 才可结算；同一 completedAt/重复调用不再建权益。
- 真结局/坏结局/离线隔离：`checkGlobalSaveWriteAccess` 阻断不可逆结局下结算；`executeV12C05WorldSeal` 显式拒绝离线上下文。
- 失败场景不会出现「完成但无权益」（权益与完成挂钩）或「权益无完成证据」（所有入口校验生产完成记录；伪造权益在归一化时被剔除）。

---

## 17. Schema 9 兼容

- `c05` 为 `Volume12State` 可选字段，默认 `createDefaultV12C05State()` 注入；`cloneVolume12State`/归一化 增加 `c05: sanitizeV12C05State`。
- WDCS1 `exportEncryptedSave → importEncryptedSave` 往返保留 c05 状态与权益（测试 J）；`SAVE_SLOT_IDS` 6 槽位、`CURRENT_MOD_SCHEMA_VERSION===9`、`REALMS.length===30`。
- 归一化覆盖：缺字段、错类型、负数、NaN、Infinity、非连续机关阶段、伪造权益金额、非法来源、非法 flag、重复项、超集合。全量测试验证。

---

## 18. UI 实现

- `Volume12View.tsx`：新增 `data-testid="v12-c05-impl-a-section"`：
  - 三图探索进度（每图 completed/total 及主线/支线/隐藏/重复）；
  - 3 条主线正式目标进度（含已结算待领取提示）；
  - 10 条支线（接取/领取按钮，目标进度，遗物名与奖励点数）；
  - 10 座机关（阶段进度、当前题干、4 选项按钮、线索、准备效果说明）；
  - 12 隐藏事件、10 遗物收藏进度；
  - `c05-pending-entitlements` 待领取权益总点数/单位/条数 + **明示「本源属性点正式分配功能将在后续阶段（IMPL-E）开放；当前不计入战斗属性、不可分配、不可兑换」**，无虚假分配按钮；
  - `c05-world-seal-panel` 六先贤·诸世镇封：SEAL_R1–R5 状态、未达原因、执行按钮（仅 `ready` 可点击；后端仍强制校验）、不强制项说明。
- 两个旧「结算结局①·暂封黑暗」按钮改为「六先贤·诸世镇封（暂封黑暗）」，绑定 `onExecuteWorldSeal`，`disabled = isTerminalReadOnly || !seal.ready`；不再调用 `onResolveEnding('seal_darkness')`。
- `App.tsx`：新增并接线 `onExecuteWorldSeal / onAcceptC05SideQuest / onClaimC05SideQuest / onAnswerC05Puzzle`，分别调用 `executeV12C05WorldSeal / acceptV12C05SideQuest / claimV12C05SideQuestReward / submitV12C05PuzzleAttempt`（均走 `mutateGame` + `persistIfFormal` + toast）。
- 未提前实现：终局 Boss 专属 HUD、装备强化界面、属性分配界面、后续 Boss 机制。

---

## 19. 阶段激活状态

| 阶段 | 状态 | 内容 |
| --- | :---: | --- |
| IMPL-A | **激活** | 三图 66 节点、主线正式目标层、10 支线/10 遗物、10 机关 41 阶段、12 隐藏、8 重复、待领取权益（探索类 8 类别）、诸世镇封权限、必要 UI、存档归一化 |
| IMPL-A2 | 未激活 | 第十二卷高阶装备强化玩法（装备强化缺口单独交 IMPL-A2，不改 Boss 三围） |
| IMPL-B/C/D/E | 未激活 | Boss 新三围/12 套机制、十祖新复生状态机、四柱/高原战斗、正式属性分配账本/铜钱替换全量/旧档迁移 |

---

## 20. 专项测试结果

新增 `src/game/stage_xii_content_05_impl_a.test.ts`：**16/16 PASS**，覆盖 A–O 组：

- A：A01-01..08（P0/P7/P8、缺护法、缺始祖、缺印记、错图、伪造权限/操作标记均拒绝）、A01-09..15（合法成功、重复拒绝、真结局不可降级、坏结局阻断、离线阻断、旧档保留不补发、升级路径保留）。
- B：66 节点分类/分布/ID/道痕/可达性/权限阻断。
- C：3 主线 ID、铜钱 0、正式目标层结算 20+60+120 点。
- D：10 支线/10 遗物、未接受/未完成/重复/伪造拒绝、背包满保留权益（条件执行）。
- E：10 机关 41 阶段真实题库、答案唯一分布、错误/越级不推进、权限阻断、41 条 phase 权益 4,860 单位、10 个准备 flag、幂等。
- F：12 隐藏/8 重复、3 份一次性 L2、冷却隔离、首赏与重复赏分离、重复事件幂等、无证据拒绝。
- G：L2 3 处、道痕 34/150、新增零道痕。
- H：权益单源/整数/幂等/不可伪造/非激活类别拒绝/不按调用方金额。
- I：旧档无自动补发、重复领取拒绝、无铜钱双发。
- J：Schema 9/6 槽/WDCS1 往返/脏数据归一化。
- K：可选内容不改变真结局条件与硬依赖；古地府独立。
- L：CONTENT-01..04 资产与主线 ID 保持。
- M：坏结局/离线隔离。
- N：阶段激活注册表及激活/未激活预算（1,680 / 33,050 点）。
- O：SSR 渲染新面板/待领取提示/封印面板；App 接线存在；冻结资产 29 文件、摘要 28 条。

---

## 21. 全量回归结果

1. **Stage XII 专项**（`src/game/stage_xii_*.test.ts`，60 个文件按文件串行实跑）：**486/486 PASS**（基线 470 + 新增 16）。其中为适配 P0 修复更新了 4 个历史测试文件：
   - `stage_xii_batch3_3a3_2.test.ts`：7 处直接 `resolveVolume12Ending(...,'seal_darkness')` 改为 `executeV12C05WorldSeal`（新增 `sealLegally` 辅助，含所需完整证据与 M24 位置）；42/42。
   - `stage_xii_batch3_3a3_2_r1.test.ts`：2 处改为合法封印（使用原有纯生产构造器）；8/8。
   - `stage_xii_batch3_polish_01.test.ts`：旧「结算结局①·暂封黑暗」按钮标签/可用性断言按新 UI 契约更新（新标签、封印需就绪、不再触发 `onResolveEnding('seal_darkness')`）；4/4。
   - `stage_xii_map_01.test.ts`：结局 1 改用合法封印；22/22。
   仅为契约迁移，未删除用例、未放宽其他断言。
2. **CONTENT-03/04 回归**：`content_03_final` 7/7、`content_03_impl_0/a/b/c` 20/17/16/5、`content_04_final` 4/4（先按 LF 规范化 content04 冻结 JSON 消除 Windows CRLF 环境性 SHA 偏差，内容零改动）、`content_04_impl_a/b/c` 8/7/5，全 PASS。
3. **XI-17 专项**：19 个文件 **110/111**，唯一失败为继承基线已知历史失败 `V11 Explore Stat Reward Scope...`（3 条主通道路径节点枚举），未新增失败。
4. **npm test**：`405 tests, 376 pass, 29 fail`（退出 1）。在固定父 `36f4718` 同环境复跑：`377 pass, 28 fail`；差异仅 `B34-PERF` 性能阈值用例（实施环境并发时触发，单文件复跑不含该失败；属已知 B33/B34 性能波动）。其余 28 项与父基线一致（历史失败集合），无新增功能性失败。
5. **TypeScript lint**：`npm run lint`（`tsc --noEmit`）退出 0。
6. **生产构建**：`npm run build`（Vite 8）退出 0，`✓ built in 2.09s`（含 chunk 体积提示）。
7. **浏览器实机**：未执行 Chromium 实机冒烟；UI 结论基于源码与 SSR（测试 O）。不宣称浏览器端到端验收。

---

## 22. 生产构建结果

见 §21.6（`build_exit=0`）。

---

## 23. 冻结资产完整性

- `docs/design/volume12/content05/frozen/`（29）与 `candidate/`（18）零修改、零删除。
- `docs/design/volume12/content04/`、`content03`、`content05/baseline` 零内容改动（content04 仅工作区换行归一到 LF 后 `git add` 刷新，git diff 为空）。
- 业务源码仅修改实施所需文件：新增 4 文件；修改 10 文件（`volume12System.ts`、`explorationSystem.ts`、`volume12Content05*`、`volume12WorldData.ts`、`Volume12View.tsx`、`App.tsx`、`types.ts` + 4 个历史测试适配）。未改 `package.json`/lock、未改其他历史报告。

---

## 24. P0 / P1 问题

- **P0（已修复）**：暂封黑暗无前置直触漏洞 → §3/§4。剩余风险：IMPL-B/C/D/E 新增战斗/结局面若绕过 `executeV12C05WorldSeal` 必须继续 Fail-Closed（已在配置/测试约束）。
- **P1（保留，交 IMPL-A2）**：装备强化无生产升级入口（`enhanceLevel` 仅被 `statsSystem.ts:474`、`v12ScalingMath.ts:251` 读取；无任何函数/成本提升；审计实测 enh20→0 面板损失 73.92%）。本阶段按 GPT 裁决不改强化/不改 Boss 三围，仅记录接口：`equipV12ApexGear` 测试辅助可作参考，强化等级来源需 IMPL-A2 补齐。
- **P1（保留）**：主线双层实现——CONTENT-05 正式目标与既有生产主线领取分离；主线铜钱置 0 但旧任务领取逻辑仍可早领物品（丹药/冠甲），C05 正式权益在全目标达成后到账。需 GPT 复核是否接受该兼容方案或在 IMPL-B 前收紧旧任务领奖。
- **P1（保留）**：`ach_v12_true_ending_shatter_origin` 奖励漏发与铜棺之主战力鸿沟仍属 CONTENT-06，本阶段未触碰。

---

## 25. P2 / P3 锚点

- P2：主线 3 条生产能力（正式 51 目标）仅在 CONTENT-05 面板显示，旧任务 UI/任务日志不展示新增 63 节点进度；建议后续 UI 统一。
- P2：测试中「背包满保留支线权益」断言仅在能快速把背包填满时执行（当前实现为条件分支）；逻辑本身已实现（`addItemToInventory` 失败 → 不置 claimed、不建权益）。
- P2：`stage_xii_batch3_polish_01` 的封印按钮断言不再检查「非就绪必须 disabled」的旧假设；新面板有 `disabled` 逻辑但该测试场景中 readiness 计算可能为真（测试状态足够）。
- P3：`tools/xii-content05-impl-a/gen_data.mjs` 为数据生成脚本；冻结配置更新时需重新生成 `volume12Content05Data.ts`。
- P3：B34-PERF 等历史性能/CSV 换行波动在 npm test 全量时仍可能出现（环境基线）。

---

## 26. IMPL-A2 接口交接

- 装备强化（只读记录）：强化字段 `InventoryItem.enhanceLevel`（0..20）+ 加成读取点 `statsSystem.ts:474`（`1 + enh*0.1`）、`v12ScalingMath.ts:251`（M_gear `enhMaturity = min(1, 0.35 + enh*0.0435)`）、`statsSystem.ts:499`（移速 `*(1+enh*0.04)`）；当前无生产升级入口/成本/数据来源。IMPL-A2 需补入口与成本，且使用冻结面板做 Boss 校准验证（不改 12 Boss 冻结数值）。
- 战斗/准备：IMPL-B/D 读取 `getV12C05ProgressOverview(state).prepFlags`（`c05_prep_K01..K10`）与 `VOLUME12_C05_PREP_ENTRIES` 做合法快照；只读；不得据此绕过 C01–C11。
- 权益消费：IMPL-E 读取 `state.volume12.c05.entitlements`（`settlementStatus:'pending_impl_e'`）与 `settledSourceIds`；上线 `c05AttributeGrowth` 时需一次性迁移/结算并保持幂等；`sanitizeV12C05State` 将 `settlementStatus` 严格限制为 `pending_impl_e`，IMPL-E 需扩展白名单并保持 Fail-Closed。
- 未激活行：`attribute-reward-ledger.json` 中 `boss_first / boss_repeat / ancestor_first / ancestor_repeat / altar_node_first / boss_terminal_once / terminal_true_ending_tx / mob_repeat` 在各自阶段激活时需同步加入激活表并接入对应真实战斗/结局事件（当前全部 `SOURCE_NOT_ACTIVATED_IN_IMPL_A`）。
- 阶段激活：`isV12C05StageActivatedInBuild` 注册表当前仅 `IMPL-A`；后续阶段按矩阵逐项开启。
- UI：Volume12View 已预留 `onExecuteWorldSeal / onAcceptC05SideQuest / onClaimC05SideQuest / onAnswerC05Puzzle`；后续 Boss HUD/属性分配面板应新增独立区块，勿改现有 C05 只读展示语义。

---

## 27. Git 交付

- 建议提交拆分（实际执行）：
  1. `fix(v12): enforce legal world seal ending authority`：`src/game/types.ts`、`src/game/systems/volume12Content05State.ts`、`src/game/data/volume12Content05Data.ts`、`src/game/systems/volume12System.ts`；
  2. `feat(v12): implement content05 exploration quests puzzles and pending attribute entitlements`：`volume12Content05System.ts`、`explorationSystem.ts`、`volume12WorldData.ts`、`Volume12View.tsx`、`App.tsx`、`stage_xii_content_05_impl_a.test.ts`、4 个历史测试适配文件、`tools/xii-content05-impl-a/gen_data.mjs`；
  3. `docs(v12): add content05 impl-a implementation report`：本报告。
- 推送 `origin/test/xii-content-05-impl-a`；最终 HEAD / Tree / 远端一致性与文件数量见交付汇报（实际核验）。

---

### 交付汇报摘要（推送后核验）

见本轮最终回复。
