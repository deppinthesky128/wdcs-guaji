# Stage XII-BATCH3-INTEGRATION-AUDIT-01｜第十二卷 Batch3 全批次跨系统集成终审报告

> **审计性质**：`READ-ONLY INTEGRATION AUDIT`（严格只读跨批次集成终审；未修改任何源码、测试、配置、依赖、存档、历史报告或 CSV）  
> **最终裁定**：**`CONDITIONAL PASS`**（`P0 = 0`、`P1 = 0`、`P2 = 1`、`P3 = 3`；核心规则、跨批次数据流与生产构建全部闭环通过，零新增测试失败，存在不阻断核心闭环的既有 P2/P3 与环境限制并逐项披露）

---

## 一、Git 固定基线、分支与工作区状态

| 核验项 | 预期固定基线 | 实测值 | 状态 |
|---|---|---|---|
| 仓库 | `https://github.com/deppinthesky128/wdcs-guaji` | `deppinthesky128/wdcs-guaji` | 一致 |
| Batch3 最新测试分支 | `test/xii-batch3-3a4-4-r3-r1` | `origin/test/xii-batch3-3a4-4-r3-r1` | 一致 |
| 固定 HEAD | `f3a97a757e701801cc870b61392933217adda9d6` | `f3a97a757e701801cc870b61392933217adda9d6` | 一致 |
| 源码修复基线 | `c01c04c52ff31a75ead5dbd263bcbdd217cfecf0` | `c01c04c52ff31a75ead5dbd263bcbdd217cfecf0` | 一致 |
| 3A4-4-R3 固定父提交 | `50f84a79094c5bef3661348dbb59ec250c96b87d` | `50f84a79094c5bef3661348dbb59ec250c96b87d` | 一致 |
| `main` 基线 | `c795116671eca35e4986c8c38813f89dac7d8079` | `c795116671eca35e4986c8c38813f89dac7d8079` | 一致（未修改、未合并） |
| 原主工作区状态 | 保持干净（不得污染） | `/home/antigravity/deppinthesky128/wdcs-guaji` 处于 `main`（`nothing to commit, working tree clean`） | 合规 |
| 独立审计 worktree 与分支 | `test/xii-batch3-integration-audit-01`（起点 `f3a97a7`） | `/home/antigravity/wdcs-batch3-audit`（`test/xii-batch3-integration-audit-01`） | 合规 |
| 运行环境 | Node.js >= 20.12（推荐 22 LTS） | `Linux x86_64 (Ubuntu 24.04)` / `Node.js v22.23.5` / `npm 12.2.2` | 合规 |

---

## 二、3A1–3A4 各阶段交付物清单及状态

| 子批次 | 分支 / 交付文档 | 核心工程目标与落地内容 | 核验状态 |
|---|---|---|---|
| **3A1 & 3A1-R1** | `test/xii-batch3-3a1`<br>`Stage-XII-BATCH3-3A1.md`<br>`Stage-XII-BATCH3-3A1-R1.md` | 72 项道痕一次性来源（总计 150）与三条研究自然成长链；封闭 `setV12DaoTraceInsight` / `setV12ResearchTrackProgress` 生产覆写；收敛 Boss 胜利内部凭证 `recordV12DaoTraceSourceInternal` / `recordV12ResearchSourceInternal`；校验自然材料供给；隔离测试夹具至 `src/game/testHelpers/v12TestHelpers.ts`。 | **PASS**（7/7 专项通过） |
| **3A2 / 3A2-R1 / 3A2-R2** | `test/xii-batch3-3a2` → `3a2-r1` → `3a2-r2`<br>`Stage-XII-BATCH3-3A2.md`<br>`Stage-XII-BATCH3-3A2-R1.md`<br>`Stage-XII-BATCH3-3A2-R2.md` | P0–P10 单向权限状态机与 5 张集中鉴权表；封闭 `setV12AuthorityLevel`；顶层独立研究交易凭证账本 `GameState.v12ResearchTransactions`（与 `ModPackSaveBucket.v12ResearchTransactions`）；`advanceV12ResearchTrack` 原子扣材快照+回滚；`resolveVerifiedV12AuthorityEvidence` 忽略原始 `researchActionCounts` 并仅凭连号合法凭证校准。 | **PASS**（29/29 专项通过） |
| **3A3-1 / 3A3-2 / 3A3-2-R1** | `test/xii-batch3-3a3-1` → `3a3-2` → `3a3-2-r1`<br>`Stage-XII-BATCH3-3A3-1.md`<br>`Stage-XII-BATCH3-3A3-2.md`<br>`Stage-XII-BATCH3-3A3-2-R1.md` | 禁止 `XII-24` 与 `v12_boss_plateau_consciousness` 离线代打/首帧残留；十祖「压制 / 复活观察 / 永久终止」三态解耦与顶层 `v12AncestorVictoryEvents`；`evaluateV12ShatterOriginReadiness` 11 项硬条件拆分 `readyForAltarTrigger` / `readyForFinalBoss` / `ready`；真结局 `shatter_origin` 优先于冲突坏标记；`seal_darkness → shatter_origin` 单向升级与不可逆；铜棺之主 OR 解锁（仅授挑战资格）。 | **PASS**（69/69 专项通过） |
| **3A4-1 / 1-R1 / 2 / 2-R1 / 3 / 3-R1 / 4-R1 / 4-R3 / 4-R3-R1 / BUILD-VERIFY-01** | `test/xii-batch3-3a4-1` → `...` → `3a4-4-r3-r1`<br>`Stage-XII-BATCH3-3A4-DESIGN-01` + `R1`–`R16`<br>`Stage-XII-BATCH3-3A4-4-R3-R1-BUILD-VERIFY-01.md` | R16 权威坏结局判定（Step 0–7 & Priority 1–4B）；私有 `commitV12OnlineCorruption100Lock` 唯一在线 100 通道；`checkGlobalSaveWriteAccess` / `checkGlobalStateMutationAllowed` 全游 V1–V12 全局只读门禁与 `App.tsx` 两阶段提交；`terminalLock` 优先 + `primary` 回退；`calculateAndApplyOfflineProgress` 窗口幂等（离线封顶 60、永不坏结局）与 `advanceGame` 首帧去重；`appLifecycle.ts` 隐藏停表与卸载锚点保护；R29 13 阶被动抗蚀 `0.10 + 0.05×order` 与 `0.85` 总上限；锁定档读档/导出/跨槽导入/道树只读视图零变异；Node 22 生产构建补验通过。 | **PASS**（47/47 专项 + Node 22 构建通过） |

---

## 三、冻结设计规则逐项合规矩阵

| 冻结维度 | 冻结要求 | 代码实证位置 | 核验结论 |
|---|---|---|---|
| **3.1 基础架构** | `REALMS.length === 30`，V12 始终位于 `realmIndex === 29` 内部，R29 13 阶（仙帝 3 子阶 + 半步九重 + 祭道初成/稳固/深耕） | [`realms.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/data/realms.ts#L55-L849)、[`volume12WorldData.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/data/volume12WorldData.ts#L289-L302)、[`volume12System.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/volume12System.ts#L4905) | **PASS** |
| **3.1 存档与 Mod** | Schema 9、WDCS1（ChaCha20+HMAC-SHA256）、6 槽位兼容；`perfect_zhetian` 默认关闭，`realmIndex <= 22` 可切换、`> 22` 永久冻结 | [`modSystem.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/modSystem.ts#L71-L97,L156-L329)、[`modSaveMigration.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/modSaveMigration.ts#L22)、[`saveSystem.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/saveSystem.ts#L115-L199) | **PASS** |
| **3.1 V11 隔离** | V11 奖励、数值（`v11BaselineSnapshot` / `xiExploreStatBonuses`）不复利放大、不污染 V12 独立成长状态 | [`statsSystem.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/statsSystem.ts#L1044-L1175)、[`v11CorruptionSystem.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/v11CorruptionSystem.ts#L22-L84) | **PASS** |
| **3.2 权限与来源** | P0–P10 权威连续实证；道痕 0–150；三研究 0–100%；交易账本防伪；直接设值生产入口全封闭；生产代码零引用 `testHelpers` | [`volume12System.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/volume12System.ts#L516-L1178,L3692-L3957,L6243-L6820) | **PASS** |
| **3.2 祭坛与十祖** | XII-24 祭坛遵守 11 项冻结条件；最终击杀玩家主动完成；节点破坏不等于击败十祖；十祖独立 `v12_ancestor` 不与 `JIDAO_TIER` 混用 | [`volume12System.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/volume12System.ts#L4398-L4413,L5361-L5824)、[`combatSystem.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/combatSystem.ts#L150-L170,L515-L638,L1394-L1407) | **PASS**（见 `P3-03` 注记：`v12BossCategoryKills` 未写入计数但不影响隔离与主流程） |
| **3.3 终局与坏结局** | `corruption_ending` 全局 V1–V12 只读（App+领域+存储闭环）；允许查看/导出/切槽/建新档；`seal_darkness → shatter_origin` 单向升级；`corruption_ending`/`shatter_origin` 不可逆；保留 `aboveHeavensSealed`、`ultimateCoreDeepSealed`、`playerReplacesShiHaoFinalBattle:false` | [`volume12System.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/volume12System.ts#L2687-L2884,L5826-L5946)、[`saveSystem.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/saveSystem.ts#L1143-L1152)、[`aboveHeavensSystem.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/aboveHeavensSystem.ts#L1828-L1871) | **PASS** |
| **3.4 侵蚀与 D04** | R29 13 阶被动 `0.10 + 0.05×order`（0..12），总抗蚀先加后封顶 `0.85`，在线/离线同源；在线 100 不可逆坏结局；离线封顶 `60`、`>=60` 保持原值、永不坏结局；V11 抗蚀上限 `0.50` 与 D04 `OfflineReport` 延期不变 | [`volume12WorldData.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/data/volume12WorldData.ts#L289-L452)、[`volume12System.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/volume12System.ts#L4959-L5129)、[`types.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/types.ts#L1047-L1071) | **PASS** |

---

## 四、状态权威来源矩阵（唯一权威来源 — 派生 — 持久化 — 消费入口）

| 核心状态 | 唯一权威来源 | 派生 / 校准来源 | 持久化位置 | 主要消费入口 | 漂移 / 多源风险 |
|---|---|---|---|---|---|
| **R29 内部阶段** | `volume12.r29StageId` + `r29InternalTier` + `xiandiInternalSubStage` + `jidaoSubStage` | `resolveStructuredV12R29Stage`（异常 `r29StageId` 拒绝降级为 `tier_only`，退回基础态） | `state.volume12` / `modSaves.perfect_zhetian.volume12` | `evaluateV12RealmMultiplier`、`getV12PassiveRealmResistance`、`checkV12R29InternalBreakthrough`、`Volume12View` | 无（全线统一调用 `getCanonicalV12R29StageInfo` / `resolveV12CanonicalStageDef`） |
| **被动抗蚀** | `VOLUME12_R29_CANONICAL_STAGES[order].passiveCorruptionResist` | `getV12PassiveRealmResistance`（四门禁：`perfect_zhetian` + `realmIndex===29` + `stage==='immortal'` + `enteredAt>0` + `resolutionOk`） | **不持久化**（零独立字段，运行时只读计算） | `getV12CorruptionResistance`、`Volume12View` | 无 |
| **主动抗蚀** | 四互斥槽位（功法/印记/节点等） | `getV12ActiveCorruptionResistance` | 从既有技能/节点/旗标实时派生 | `getV12CorruptionResistance`、`Volume12View` | 无 |
| **当前侵蚀值** | `volume12.v12Corruption`（在线由 `settleV12CorruptionExposure` 结算，离线封顶 60） | `sanitizeV12CorruptionValue`、`v12CorruptionLastSettledAt` 水位线 | `state.volume12` / `modSaves.perfect_zhetian.volume12` | `tickGame`、`calculateAndApplyOfflineProgress`、`purifyV12CorruptionSafely`、`resolveV12AuthoritativeEndingState` | 无 |
| **道痕（0–150）** | `volume12.daoTraceSourcesRecorded` ∩ `isV12WorldTriggerVerified`（无显式数组旧档由可验证世界触发器保守回填） | `resolveVerifiedV12AuthorityEvidence.verifiedDaoTraceInsight` | `state.volume12` / `modSaves.perfect_zhetian.volume12` | `evaluateV12SysMultiplier`、`checkV12NextAuthorityUnlock`、`checkV12R29InternalBreakthrough`、`evaluateV12ShatterOriginReadiness` | 无（`setV12DaoTraceInsight` 生产已全封） |
| **三条研究进度（0–100%）** | 自然来源 `researchSourcesRecorded`（含经 `computeCorroboratedLegacyResearchSummary` 核验的旧档）+ 合法交易凭证 `v12ResearchTransactions` | `resolveVerifiedV12AuthorityEvidence.verifiedResearchProgress` | `volume12.researchProgress` + `researchSourcesRecorded` + 顶层 `v12ResearchTransactions` | `reconcileV12AuthorityProgress`、`checkV12R29InternalBreakthrough`、`evaluateV12ShatterOriginReadiness` | 无（`setV12ResearchTrackProgress` 生产已全封） |
| **研究交易凭证** | `GameState.v12ResearchTransactions`（唯一写入入口 `advanceV12ResearchTrack`） | `resolveVerifiedV12AuthorityEvidence`（去重、连号 `1..k`、单调时间戳、材料与 `codex.items` 校验）校准并覆盖 `volume12.researchActionCounts` | `GameState.v12ResearchTransactions` & `ModPackSaveBucket.v12ResearchTransactions` | `getV12ResearchActionStatus`、`advanceV12ResearchTrack`、`reconcileV12AuthorityProgress`、`cloneVolume12State` | 无（`researchActionCounts` 不再被独立信任） |
| **P0–P10 权限** | 世界/战斗/研究/道痕连续实证推导 `computeVerifiedV12MaxAuthorityLevel` + 单向跃迁 `advanceV12AuthorityLevel` | `reconcileV12AuthorityProgress`（Fail-Closed 裁剪越权级别） | `volume12.authorityLevel` + `authorityHistory` | `checkV12OperationAuthority`（`map_travel`/`boss_combat`/`r29_breakthrough`/`research_action`/`altar_final`） | 无（`setV12AuthorityLevel` 生产已全封） |
| **祭坛准入** | `evaluateV12ShatterOriginReadiness(state)` 拆分：`readyForAltarTrigger`（C01–C10 + 十祖 10/10）与 `readyForFinalBoss`（+ 4 节点） | `checkV12AltarAuthority`（P10） | 世界/战斗/研究/节点实时证据派生 | `triggerAltarFinalBattle`、`attackAltarSourceNode`、`checkBossAvailability`、`startCombatActivity`、`tickCombat`、`handleMonsterDefeated` | 无 |
| **十祖击败记录** | `defeatedBosses` ∩ `codex.monsters` ∩ `GameState.v12AncestorVictoryEvents`（在线/离线唯一直写 `recordV12CombatVictory`） | `sanitizeV12AltarAndAncestors`（三态分离：`suppressedCount` / `revivalObservedCount` / `permanentlyTerminated`） | `state.defeatedBosses`、`state.codex.monsters`、`state.v12AncestorVictoryEvents`、`volume12.ancestorsTracker` | `evaluateV12ShatterOriginReadiness`、`resolveVolume12Ending` | 无（注：`v12BossCategoryKills` 属未消费预留字段，见 P3-03） |
| **结局状态** | `resolveV12AuthoritativeEndingState`（Step 0 → Step 7，Priority 1–4B）结合 `badEndingEvidence` 与完整实证 | `ensureV12BadEndingAuthorityNormalized`、`reconcileV12AuthorityProgress` | `volume12.endingReached`、`endingHistory`、`endingLocked`、`badEndingEvidence`、`authorityConflictReason`、Slot `terminalLock` | `resolveVolume12Ending`、`checkGlobalSaveWriteAccess`、`loadSaveSlot`、`exportEncryptedSave` | 无 |
| **全局只读状态** | `ensureV12BadEndingAuthorityNormalized(state, now).isGlobalReadOnly` | `checkGlobalSaveWriteAccess` / `checkGlobalStateMutationAllowed` | 槽位 `terminalLock` 键 + 主/备/恢复归档 6 副本（含内存 `TERMINAL_LOCKED` 态） | `App.tsx` 主循环与 `applyStateAction`、各领域系统写接口、`saveSystem.ts`、`DaoTreeView.tsx` | 无 |
| **铜棺之主挑战前置** | `checkV12CopperCoffinLordUnlock(state)`（分支 A：全清 `BEYOND_JIDAO_TIER`；分支 B：`shatter_origin` 且 11 条件实证完备） | 实时评估，不直接信任孤立 `copperCoffinLordPrereqUnlocked` 布尔字段 | `volume12.copperCoffinLordPrereqUnlocked`（派生同步）+ `defeatedBosses` + `endingReached` | `checkBossAvailability`、`startCombatActivity`、`getBreakthroughBossSourcesForCategory`、`Volume12View` | 无 |

---

## 五、跨批次依赖与调用链图

```mermaid
flowchart LR
  subgraph L1["采集/探索/任务/战斗真实入口"]
    EXP["explorationSystem.ts<br/>finalizeNodeCompletion / submitPuzzleAttempt"]
    QST["questSystem.ts<br/>claimQuestReward"]
    CMB["combatSystem.ts / offlineSystem.ts<br/>handleMonsterDefeated / offline kills"]
    ACT["volume12System.ts<br/>advanceV12ResearchTrack"]
  end

  subgraph L2["3A1–3A2 权威凭证与权能汇聚"]
    SRC["recordV12DaoTraceSource / ResearchSource<br/>(内部私有参数传递真实Boss凭证)"]
    TX["GameState.v12ResearchTransactions<br/>(顶层原子扣材交易账本)"]
    EV["resolveVerifiedV12AuthorityEvidence<br/>(忽略原始计数 · 交叉核验)"]
    AUTH["reconcileV12AuthorityProgress<br/>P0–P10 单向状态机 & 权威裁决"]
  end

  subgraph L3["3A3 终局准入与双线结局"]
    RDY["evaluateV12ShatterOriginReadiness<br/>readyForAltarTrigger / readyForFinalBoss / ready"]
    ALT["triggerAltarFinalBattle -> attackAltarSourceNode<br/>-> 在线击杀 v12_boss_plateau_consciousness"]
    END["resolveVolume12Ending<br/>(seal_darkness -> shatter_origin / Copper Coffin OR)"]
  end

  subgraph L4["3A4 侵蚀、持久化与全局只读闭环"]
    COR["settleV12CorruptionExposure<br/>在线100唯一commitV12OnlineCorruption100Lock / 离线封顶60"]
    GATE["ensureV12BadEndingAuthorityNormalized<br/>checkGlobalSaveWriteAccess / checkGlobalStateMutationAllowed"]
    SAV["saveSystem.ts & DaoTreeView.tsx<br/>terminalLock + primary回退 + 锁定档daoTree零归一化保真"]
  end

  EXP --> SRC
  QST --> SRC
  CMB --> SRC
  ACT --> TX
  SRC --> EV
  TX --> EV
  EV --> AUTH
  AUTH --> RDY
  RDY --> ALT
  ALT --> END
  CMB --> COR
  COR --> GATE
  GATE --> SAV
  GATE --> EXP
  GATE --> QST
  GATE --> ACT
  GATE --> ALT
```

---

## 六、在线/离线一致性核查

1. **统一时钟与防 `Date.now()` 污染**：对 `volume12System.ts`、`engine.ts`、`offlineSystem.ts`、`saveSystem.ts`、`modSaveMigration.ts`、`leaderboardSystem.ts`、`combatSystem.ts`、`characterAppearanceSystem.ts`、`cdkAndDiagnosticsSystem.ts` 9 个核心模块扫描 `Date.now(`，命中 **0 处**。
2. **统一时间水位线与同毫秒首帧去重**：
   - `calculateAndApplyOfflineProgress`（[`offlineSystem.ts:128-152,1202-1225`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/offlineSystem.ts#L128-L152)）基于显式 `windowStartAt` 与 `offlineMeta.lastSettledAt` 裁剪已结算窗口，再按 `v12CorruptionLastSettledAt` 仅结算未消费 V12 暴露段。
   - `advanceGame` / `tickGame`（[`engine.ts:288-300,375-401`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/engine.ts#L288-L300)）在 `wall_clock` 模式下扣减至 `options.now <= v12CorruptionLastSettledAt` 时 `v12Dt = 0`，彻底杜绝离线结算同毫秒首帧双算。
   - `appLifecycle.ts` + `App.tsx`（[`App.tsx:982-1119`](file:///home/antigravity/wdcs-batch3-audit/src/App.tsx#L982-L1119)）保证切后台停表、隐藏锚定 `lastSavedAt`、隐藏态卸载不吞时长、切回 `>= 10s` 结算。
3. **离线 Boss、研究与侵蚀硬边界**：
   - `isV12OnlineOnlyEndgameTarget` 在 `offlineSystem.ts`（L452–457, L1139, L1192）、`bossPhaseEngine.ts`（L253）与 `combatSystem.ts` 四层阻断 `XII-24` 与 `v12_boss_plateau_consciousness` 离线代打。
   - 普通始祖离线合法击杀通过 `v12_kill_offline_...` 唯一 `victoryEventId` 进入 `recordV12CombatVictory`，绝不越权置 `permanentlyTerminated = true` 且绝不改写 `v12CorruptionLastSettledAt`。
   - 在线/离线共用 `getV12CorruptionResistance`（`0.10 + 0.05×order` 被动 + 主动，先加后封顶 `0.85`）；离线封顶 `60`、`>=60` 保持原值、永不触发坏结局；在线达 `100` 经私有 `commitV12OnlineCorruption100Lock` 立即锁入只读终局。

---

## 七、存档闭环与全局只读终局核查

1. **全链路存档保真与防洗白**：
   - 新档 `createInitialGameState` 初始化 `v12ResearchTransactions: []`、`v12AncestorVictoryEvents: []`、`enabledMods.perfect_zhetian: false`。
   - `parsePlainSaveJsonDetailed`（[`saveSystem.ts:1051-1177`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/saveSystem.ts#L1051-L1177)）先构建 `clonePersistedDaoTree` 原样拷贝并执行 `ensureV12BadEndingAuthorityNormalized`；若 `isGlobalReadOnly === true`，跳过一切境界/Mod/标题/榜单/道树归一化，缺失 `daoTree` 时显式删除防止 fallback 注入，存在时原样保留。
   - `Mod` 停用/启用与 `Schema 9` 迁移（[`modSaveMigration.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/modSaveMigration.ts#L447-L528)、[`characterAppearanceSystem.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/characterAppearanceSystem.ts#L452-L481)）完整透传 `v12ResearchTransactions`、`v12AncestorVictoryEvents`、`codexItems`、`completedNodes`、`solvedPuzzleIds`、`claimedQuestIds`。
   - 坏结局槽位 `terminalLock` 优先写盘 + `primary` 受保护回退，且 `inspectBadEndingProtectionWithKeys` 扫描 6 副本拦截原地覆盖/恢复/重开，仅允许查看、只读导出、切至其他槽位或新建独立槽位。
2. **R3-R1 道树只读与全局门禁闭环**：
   - `daoTreeSystem.ts` 对 `ensureDaoTreeState`、`ensureDaoTreePresets`、`syncDaoTreePointsForRealm`、`canUnlockDaoNode`、`canRefundDaoNode` 及 6 个公开写入口全部接入 `checkGlobalStateMutationAllowed`；`DaoTreeView.tsx` 渲染期按锁定态使用 `createReadOnlyDaoTreeView`（绝不注入 465 点、不清理节点、不重算 `spentPoints`、不重建 `presets`）。
   - `App.tsx` 所有状态提交点（`applyStateAction`、`handleImportDaoPreset`、`handleRedeemCdk`、`handleEnterSandbox`）均在克隆前前置校验 `checkGlobalSaveWriteAccess`；`explorationSystem.ts` 与 `questSystem.ts` 全部公开写 API（含 V1–V11 NPC 交互、探索计时器、经验与任务事件）均已内置 `checkGlobalStateMutationAllowed`。

---

## 八、P0 / P1 / P2 / P3 问题清单与既知遗留项逐项核验

### P0（阻塞级）
- **0 项**。

### P1（严重缺陷）
- **0 项**。（原 `3A4-4-AUDIT-01` 检出的 `P1-01` 已由 `3A4-4-R1`、`3A4-4-R3` 及 `3A4-4-R3-R1` 完整闭环关闭并经本次复核与实测确认。）

### P2（中等问题，非阻断）
- **`3A4-4-P2-01`（既有遗留，本次复核确认仍存在，非阻断）**：
  - **现状**：
    1. [`Volume12View.tsx`](file:///home/antigravity/wdcs-batch3-audit/src/components/Volume12View.tsx#L406-L426,L773-L826) 中的净蚀按钮（L406–426）与 XII-24 祭坛撤回/结局按钮（L773–826）尚未根据 `checkGlobalSaveWriteAccess` 添加 HTML `disabled` 视觉禁用态；
    2. [`TitleScreen.tsx`](file:///home/antigravity/wdcs-batch3-audit/src/components/TitleScreen.tsx#L690-L716) 旧版单槽兼容分支（`!isSixSlotMode`）仍保留「重开江湖」按钮（生产六槽位模式 L986–996 已对终局锁定槽位隐藏该按钮）。
  - **是否违反冻结规则**：**否**。实际点击净蚀/结局按钮会被 [`App.tsx`](file:///home/antigravity/wdcs-batch3-audit/src/App.tsx#L4464-L4505) `mutateGame` / `applyStateAction` 及 `volume12System.ts` 门禁严格拦截；旧版单槽重开亦受 [`performProtectedResetTransactionWithKeys`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/saveSystem.ts#L2777-L2784) 硬拦截。
  - **影响与是否阻断**：仅影响锁定态 UI 按钮视觉反馈，不造成状态篡改或存档洗白，**不阻断** Batch3 整体验收；建议列为可选 UI 收尾项。

### P3（低影响 / 已知边界，非阻断）
1. **`3A4-4-P3-01`（既有遗留，本次复核确认仍存在，非阻断）**：
   - **现状**：[`App.tsx:983`](file:///home/antigravity/wdcs-batch3-audit/src/App.tsx#L983) 仅在 `shellState === 'playing'` 时挂载自动保存与 `visibilitychange` / `pagehide` / `beforeunload` 监听；玩家在 `'paused'` 态直接切后台或关页时，沿用暂停前最后一次有效保存 `lastSavedAt`。
   - **定级与结论**：不违反冻结规则，**P3**，不阻断，无需单独阻断性收尾。
2. **`D04` 延期项（按既定决策维持延后，0 偏差）**：
   - **现状**：[`OfflineReport`](file:///home/antigravity/wdcs-batch3-audit/src/game/types.ts#L1047-L1071) 与 [`OfflineReportModal`](file:///home/antigravity/wdcs-batch3-audit/src/components/Modals.tsx#L10) 未新增第十二卷侵蚀摘要字段，仅保留 `v11CorruptionSummary`。
   - **定级与结论**：严格遵守 D04 延期决策，**不阻断**。
3. **`P3-03`（本次跨批次审计新登记低影响观察项，非阻断）**：
   - **现状**：[`Volume12State.v12BossCategoryKills`](file:///home/antigravity/wdcs-batch3-audit/src/game/types.ts#L3987) 与 [`resolveVolume12BossCategory`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/volume12System.ts#L4398-L4413) 已定义（十祖映射为 `'v12_ancestor'`），但 [`recordV12CombatVictory`](file:///home/antigravity/wdcs-batch3-audit/src/game/systems/volume12System.ts#L5215-L5325) 未实际累加 `v12.v12BossCategoryKills`，且 [`volume12WorldData.ts`](file:///home/antigravity/wdcs-batch3-audit/src/game/data/volume12WorldData.ts#L3175-L3469) 十祖配置项未显式书写 `v12BossCategory: 'v12_ancestor'`（其 `bossCategory: 'jidao'` 供通用 `bossCategorySystem.ts` 掉落与分类统计使用）。全仓生产代码零消费 `v12BossCategoryKills`，十祖独立 ID `v12_boss_ancestor_*` 与 `JIDAO_TIER`（`jidao_1..10`）完全隔离，无任何状态或权限错误。
   - **定级与结论**：**P3**，不违反关键隔离规则，**不阻断** Batch3 验收，可在后续统计展示批次按需接通。

### 工程环境风险（非阻断，如实披露）
- **无锁文件与 Node 22 `--legacy-peer-deps` 安装限制**：仓库未提交 `package-lock.json`（无法执行 `npm ci`）；在 Node.js `v22.23.5` + npm `12.2.2` 下，`npm install --no-package-lock` 因 `vite@8.4.2`（`peerOptional esbuild@"^0.27.0 || ^0.28.0"`）与根 `package.json` `"esbuild": "^0.25.0"` 冲突报错 `ERESOLVE`；使用 `npm install --no-package-lock --legacy-peer-deps`（不修改 `package.json`、不生成锁文件）可干净安装并完成生产构建与全部测试。建议在后续工程维护批次补齐锁文件或对齐 `esbuild` 版本声明。

---

## 九、本次实测验证结果汇总（`HEAD = f3a97a7`）

| 验证项 | 实际执行命令 | 退出码 | 通过数 | 失败数 | 备注 |
|---|---|---:|---:|---:|---|
| TypeScript 类型检查 | `npm run lint`（`tsc --noEmit`） | `0` | — | `0` | 0 类型错误 |
| 生产打包构建 | `npm run build`（`vite build`，Node `v22.23.5`） | `0` | — | `0` | `1800 modules`，`5.48s` 生成完整 `dist/` |
| 3A1 专项 | `node --import tsx --test src/game/stage_xii_batch3_3a1.test.ts` | `0` | `7` | `0` | 1 suite |
| 3A2 全套专项 | `node --import tsx --test src/game/stage_xii_batch3_3a2*.test.ts` | `0` | `29` | `0` | 3 suites（`3a2` + `3a2_r1` + `3a2_r2`） |
| 3A3 全套专项 | `node --import tsx --test src/game/stage_xii_batch3_3a3_*.test.ts` | `0` | `69` | `0` | 3 suites（`3a3_1` + `3a3_2` + `3a3_2_r1`） |
| 3A4 全套专项 | `node --import tsx --test src/game/stage_xii_batch3_3a4*.test.ts` | `0` | `47` | `0` | 7 suites（`3a4` + `4_r1` + `4_r3` + `4_r3_r1`） |
| 第十二卷全套专项 | `node --import tsx --test src/game/stage_xii_*.test.ts` | `0` | `196` | `0` | 16 文件 / 19 suites |
| 第十一卷 XI.17 全套专项 | `node --import tsx --test src/game/stage_xi17_*.test.ts` | `0` | `111` | `0` | 19 文件 / 28 suites |
| 存档安全套件 | `npm run test:save-safety` | `0` | `17` | `0` | 2 suites |
| 历史基线守卫 | `npm run test:historical-baselines` | `0` | `1` | `0` | 45 份 Stage 18.3 CSV 只读完整 |
| 生产隔离静态扫描 | `! rg -n "testHelpers\|v12TestHelpers" src/components src/App.tsx src/game/systems src/game/data` | `0` | — | `0` | 0 命中 |
| 核心确定性时钟扫描 | `! rg -n "Date\.now\(" src/game/systems/{9 core files}.ts` | `0` | — | `0` | 0 命中 |
| 全仓测试（`f3a97a7`） | `npm test` | `1` | `378` | `27` | 共 405 项，逐项对照见第十节 |
| 全仓测试（固定父基线 `50f84a7`） | `npm test` | `1` | `378` | `27` | 与 `f3a97a7` 逐项 0 差异 |

---

## 十、`npm test` 固定历史基线逐项差异对照

使用 `diff -u` 将目标分支 `f3a97a757e701801cc870b61392933217adda9d6` 与固定父提交 `50f84a79094c5bef3661348dbb59ec250c96b87d`（同在 Node `v22.23.5` 下实跑）的全部 `405` 项 `ok` / `not ok` 行逐项对比：

- **对比结论**：`DIFF_50f84a7_VS_f3a97a7=0` — **405 项结果逐项完全一致（0 项新增失败，0 项新增差异）**。
- **27 项既有历史失败集合**（全为 Stage 18.1–18.3 与 `R4-GATE-06` 既定基线失败）：
  1. `not ok 243 - Ascension Gear Chain 4: Guaranteed 1 boss marrow drop across all 8 tiers (Online & Offline) & zero drop in Vanilla`
  2. `not ok 262 - Stage 18.1 Test 7: R28/R29 Proposal A Craftable Transition Closure Unlocks Endgame Loop With Bosses Untouched`
  3. `not ok 264 - Stage 18.2 Test 9: All 7 Craftable Items & 6 Core Materials Have Genuine Pre-Boss Non-Circular Accessibility`
  4. `not ok 265 - Stage 18.2 Test 10: Step-by-Step R28->R29->Jidao->Beyond Progression & Honest Offline/Parity Recording`
  5. `not ok 266 - Stage 18.2 Test 11: Endgame Growth Headroom Simulation, V11-R2 Integrity & Future Bottleneck Audit`
  6. `not ok 271 - Stage 18.3-A P1 Test 4: Discrete Attack Timing, Opening Skill Burst, Tie-Break & R17/R28/R29/Beyond Parity`
  7. `not ok 275 - Stage 18.3-B-1 B1-1 Test 3: Post-R29 Multi-Tick Real Combat & Online/Offline Parity Under Scheme B`
  8. `not ok 276 - Stage 18.3-B-1 B1-2 Test 4: R28 New Craftable Armor Recipes, Pre-Boss Material Sources & Zero Future Gear Leak`
  9. `not ok 277 - Stage 18.3-B-1 B1-2 Test 5: R28 Armor Carries Primary Survival Duty, Eliminates One-Shot, Normal-Hit Penetrates & Zero 0HP Heal`
  10. `not ok 278 - Stage 18.3-B-1 B1-2 Test 6: 4-Tier Pure Real-Reachable R28 Progression, R29 Uncompressed Headroom & Legacy Save Compatibility`
  11. `not ok 279 - Stage 18.3-B-1 Supplement Test 7: Full 48-Case Pure Real-Reachable R28 Q1/Q10 Matrix + Separated Simulated Stress Headroom`
  12. `not ok 293 - Stage 18.3-B-1-V2 (Task C): P1 completes V1-V10 systems + Dam Crossing + R28 breakthrough legitimately`
  13. `not ok 294 - Stage 18.3-B-1-V2 (Task D): P2 unlocks Sect >=3000, Pet Lv.1 active, Kunpeng Stage 4 (Stage 5 sealed), and V3-V10 Titles via official entries`
  14. `not ok 296 - Stage 18.3-B-1-V2 (Tasks F & G): Q1 -> Q10 sequential unlock gates pass strictly and all 10 Q-Bosses are defeated legitimately`
  15. `not ok 297 - Stage 18.3-B-1-V2 (Tasks H & I): Online vs Offline OutcomeParity matches 10/10, ProcessParity honestly distinguishes OUTCOME_ONLY, and 7 CSVs export cleanly`
  16. `not ok 306 - V2.1 Independent Same-Seed Online vs Offline RNG Matrix + Q1-Q10 Non-Regression + R00 Calibration Wall`
  17. `not ok 311 - R1-LEDGER-01 & R1-LEDGER-02: End-to-end Resource Event Ledger closure & exact material/currency conservation`
  18. `not ok 339 - B32-PARITY-01: Online vs Offline identical player XP + active pet XP + multi-pet catch-up parity`
  19. `not ok 353 - B33-T8: R23-R29 combat balance regression across builds, tiers, online/offline TTK & R28 opening gear invariants`
  20. `not ok 358 - B34-T4: Online combat kills (regular, beyond_dao_1/4/10, copper_coffin_lord, no-pet, invalid activePetId & dup guard)`
  21. `not ok 359 - B34-T5 & T6: Offline settlement & 100% Online/Offline exact parity across ALL 11 R29 special bosses`
  22. `not ok 365 - B35-PHASE5: Chronological V2 pipeline (historical-stage18.3) + R23-R29 reachable progression, boss gradient & special boundaries`
  23. `not ok 366 - B35-PHASE6: Combined Online vs Offline 7-metric parity (regular, catchup, R29, Copper Coffin)`
  24. `not ok 369 - B35-R1.1-01: Audit R29 skill bridge & bossCategoryKills bridge exact before/after diff (Case A, historical-stage18.3)`
  25. `not ok 374 - B35-R1-03: Genuine R28 Q1..Q10, honest R28->R29 99999 gate, & R29 beyond_dao_1..10 + Copper Coffin online/offline & 3 styles`
  26. `not ok 378 - B35-R2-04: Genuine Lv.1->P7(R28)->999x3 real boss kills (respecting 5400s cooldown)->official R29 breakthrough->Endgame/Mod/Canon/V11`
  27. `not ok 388 - R4-GATE-06: Honest non-mutating combat viability audit documents Vanilla R25 fallback wall vs Mod R23-R27 passability`

---

## 十一、Batch3 整体验收裁定与最小化可选后续收尾范围

- **Batch3 整体验收裁定**：**`CONDITIONAL PASS`**
  - 全部第十二卷冻结核心规则通过；
  - `0` P0、`0` P1；
  - 3A1–3A4 跨批次状态权威来源、在线/离线等价性、六槽位与 WDCS1 存档闭环及全局只读规则完整自洽；
  - Node.js `v22.23.5` 生产构建成功且零新增测试失败；
  - 仅余不阻断核心安全与功能闭环的既有 `3A4-4-P2-01`（UI 视觉禁用态与旧版单槽重开按钮）、`3A4-4-P3-01`、`P3-03` 及无锁文件安装限制。
- **建议的最小化可选后续收尾阶段**（如团队决定在合入 `main` 前清空全部 P2 与工程风险，可设立单一窄范围收尾批次 `Stage XII-BATCH3-POLISH-01`；若按 `CONDITIONAL PASS` 放行，则可直接进入 Batch 4 或合并评审）：
  1. **仅限 UI 视觉对齐（关闭 `3A4-4-P2-01`）**：在 `src/components/Volume12View.tsx` 为净蚀/祭坛/结局按钮基于 `checkGlobalSaveWriteAccess` 补齐 `disabled` 禁用态；在 `src/components/TitleScreen.tsx` 旧版单槽兼容分支同步隐藏终端锁定态「重开江湖」按钮（不改动任何领域规则与测试断言基线）；
  2. **可选工程依赖固化**：生成或对齐 `package-lock.json` / `esbuild` 依赖声明以消除 Node 22 下的 `--legacy-peer-deps` 要求；
  3. **可选统计接入（`P3-03`）**：在 `recordV12CombatVictory` 按需接入 `resolveVolume12BossCategory` 累加 `v12.v12BossCategoryKills`。
  - **严格禁止越界**：该收尾批次不得修改任何 R16 规则、权限门槛、研究账本、抗蚀数值、D04 延期决策或 `Stage 18.x` 基线。
