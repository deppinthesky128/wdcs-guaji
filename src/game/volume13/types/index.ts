/**
 * Volume 13《超脱诸世》— Authoritative Production Types & Contracts (Stage XIII-IMPL-0-R1)
 */

export const V13_SCHEMA_VERSION = 1 as const;
export const V13_HOST_EXPECTED_SAVE_VERSION = 2 as const;
export const V13_HOST_EXPECTED_MAX_SLOTS = 6 as const;
export const V13_HOST_EXPECTED_REALMS_LENGTH = 30 as const;
export const V13_TX_REPLAY_LOG_LIMIT = 16 as const;
export const V13_SETTLED_CYCLE_WINDOW_LIMIT = 32 as const;
export const V13_MAX_ACTIVE_WORLDS = 1 as const;
export const V13_MAX_PASSIVE_WORLDS = 3 as const; // D10
export const V13_WORLD_WAREHOUSE_CAP_HOURS = 72 as const; // D10
export const V13_MAX_PRIMARY_RINGS = 2 as const; // D03
export const V13_MAX_ACTIVE_LEGACY_ASCENSIONS = 5 as const; // D04
export const V13_DOMAIN_MAX_LEVEL = 5 as const; // D11 (L0 locked, L1..L5 growth)

export type V13StorageCategory =
  | 'PERMANENT_AUTHORITATIVE'
  | 'REBUILDABLE_DERIVED'
  | 'COMBAT_TRANSIENT'
  | 'UI_PREFERENCE';

export type V13ContentAvailabilityStatus =
  | 'UNKNOWN_ID'
  | 'FROZEN_UNOPENED_PLACEHOLDER'
  | 'OPEN_PLAYABLE';

export type V13RealmStage =
  | 'T00' | 'T01' | 'T02' | 'T03' | 'T04' | 'T05' | 'T06'
  | 'T07' | 'T08' | 'T09' | 'T10' | 'T11' | 'T12';

export type V13PermissionLevel =
  | 'Q0' | 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'Q5' | 'Q6'
  | 'Q7' | 'Q8' | 'Q9' | 'Q10' | 'Q11' | 'Q12';

export const V13_REALM_STAGES: readonly V13RealmStage[] = [
  'T00', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06',
  'T07', 'T08', 'T09', 'T10', 'T11', 'T12',
] as const;

export const V13_PERMISSION_LEVELS: readonly V13PermissionLevel[] = [
  'Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6',
  'Q7', 'Q8', 'Q9', 'Q10', 'Q11', 'Q12',
] as const;

export const V13_STAGE_REQUIRED_PERMISSION: Readonly<Record<V13RealmStage, V13PermissionLevel>> = {
  T00: 'Q0',
  T01: 'Q1',
  T02: 'Q3',
  T03: 'Q5',
  T04: 'Q5',
  T05: 'Q7',
  T06: 'Q8',
  T07: 'Q8',
  T08: 'Q9',
  T09: 'Q9',
  T10: 'Q10',
  T11: 'Q10',
  T12: 'Q10',
} as const;

export type V13CurrencyKey =
  | 'dao_origin'
  | 'primal_source'
  | 'time_crystal'
  | 'karma_shard'
  | 'void_essence'
  | 'true_self_mark'
  | 'world_heart'
  | 'transcend_mark';

export const V13_CURRENCY_KEYS: readonly V13CurrencyKey[] = [
  'dao_origin',
  'primal_source',
  'time_crystal',
  'karma_shard',
  'void_essence',
  'true_self_mark',
  'world_heart',
  'transcend_mark',
] as const;

export type V13Currencies = Record<V13CurrencyKey, number>;

export type V13ProofState = 'S0' | 'S1' | 'S2' | 'S3';
export type V13AuthorityLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type V13DaoLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type V13DomainLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type V13WorldStateMode = 'present' | 'past' | 'future' | 'void';
export type V13WorldCompletionStage = 'WS0' | 'WS1' | 'WS2' | 'WS3' | 'WS4' | 'WS5';
export type V13WorldEvolutionLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
export type V13EndingId = 'END-01' | 'END-02' | 'END-03' | 'eternal_guardian' | 'transcend_all_worlds' | 'eternal_longevity';
export type V13HostRingSlot = 'ring1' | 'ring2' | 'ring3' | 'ring4' | 'ring5' | 'ring6';

export type V13AnchorLevel = 0 | 1 | 2 | 3 | 4 | 5;
export type V13CausalBranchStage = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type V13FusionResearchTier = 0 | 1 | 2 | 3; // 0=NONE, 1=初悟(D3), 2=精通(D5), 3=圆满(D8)
export type V13ExploreNodeCategory =
  | 'regular'
  | 'echo'
  | 'fate'
  | 'dao'
  | 'void'
  | 'mechanism'
  | 'hidden'
  | 'repeatable';
export type V13AutoExploreStrategyId =
  | 'mainline_first'
  | 'resource_first'
  | 'dao_first'
  | 'deep_explore'
  | 'free_explore';

export interface V13ActiveDaoBuild {
  primaryDaoId: string | null;
  secondaryDaoIds: string[];
  fusionId: string | null;
}

export type V13CompletionSourceSystem =
  | 'ENTRY_SERVICE'
  | 'EXPLORATION_ENGINE'
  | 'WORLD_STATE_ENGINE'
  | 'CAUSAL_TREE_ENGINE'
  | 'DAO_ENGINE'
  | 'FUSION_ENGINE'
  | 'AUTHORITY_ENGINE'
  | 'REALM_SERVICE'
  | 'TRIAL_COMBAT_FUTURE'
  | 'ISOLATED_TEST_FIXTURE';

/**
 * WP-00 (D13): Authoritative completion record stored in Volume13State.
 * Merely knowing a completionVoucher string is NEVER sufficient for formal reward/growth claims.
 */
export interface V13CompletionRecord {
  eventId: string;
  completionId: string;
  sourceSystem: V13CompletionSourceSystem;
  sourceContentId: string;
  completionStatus: 'COMPLETED' | 'VERIFIED';
  prereqsSatisfied: boolean;
  txId: string;
  saveRevision: number;
  claimStatus: 'UNCLAIMED' | 'CLAIMED';
  openStatus: 'OPEN' | 'PENDING_CONTENT';
  recordedAt: number;
  claimedAt?: number;
  claimedTxId?: string;
  fixtureIssued?: boolean;
}


export interface V13BreakthroughRecord {
  stage: V13RealmStage;
  txId: string;
  atTimestamp: number;
  permissionAtBreakthrough: V13PermissionLevel;
}

export interface V13BuildPreset {
  id: string;
  name: string;
  daoIds: string[];
  activeDomainId: string | null;
  primaryRingSlots: V13HostRingSlot[];
}

export interface V13WorldEntryState {
  worldId: string;
  completionStage: V13WorldCompletionStage;
  worldEvolutionLevel: V13WorldEvolutionLevel;
  role: 'inactive' | 'active' | 'passive';
  fiveDimMetrics: {
    spiritDensity: number;
    lawStability: number;
    timeFlow: number;
    karmaHarmony: number;
    originResonance: number;
  };
}

export interface V13WorldSettlementState {
  warehouseCapHours: number;
  accumulatedHours: number;
  lastSettledAt: number | null;
  pendingRewards: Partial<V13Currencies>;
}

export type V13PermanentClaimCategory =
  | 'uniqueExplore'
  | 'questOneTime'
  | 'proofReward'
  | 'breakthroughReward'
  | 'bossFirstClear'
  | 'steleReward'
  | 'endingReward'
  | 'worldFirstReconstruct'
  | 'authUnifyCert';

export interface V13PermanentClaimsLedger {
  uniqueExplore: string[];
  questOneTime: string[];
  proofReward: string[];
  breakthroughReward: string[];
  bossFirstClear: string[];
  steleReward: string[];
  endingReward: string[];
  worldFirstReconstruct: string[];
  authUnifyCert: boolean;
  firstClearClaims: string[];
}

/**
 * WP-05 (P1-03): Compact long-term repeatable event replay protection,
 * completely independent of the 512-entry txReplayLog ring buffer.
 */
export interface V13ClosedCycleHighWater {
  scheme: string;
  major: number;
  minor: number;
  key: string;
}

export interface V13RepeatableReplayGuard {
  monotonicSeqBySource: Record<string, number>;
  settledCyclesBySource: Record<string, string[]>;
  settledTimeBoundaryBySource: Record<string, number>;
  completedTaskInstances: Record<string, string[]>;
  /** D217: O(1) closed-cycle high-water mark per source so historical cycles are permanently rejected without unbounded key arrays */
  closedCycleHighWaterBySource?: Record<string, V13ClosedCycleHighWater>;
}

/**
 * WP-03 (P1-01): Tracks an ambiguous COMMIT_UNKNOWN transaction so blind retry is blocked
 * until explicit read-confirm or recovery resolves it.
 */
export interface V13PendingCommitGuard {
  txId: string;
  expectedRevision: number;
  actionType: string;
  recordedAt: number;
}

export interface V13TxReplayLogEntry {
  txId: string;
  actionType: string;
  timestamp: number;
  outcome: 'COMMITTED' | 'REJECTED';
}

export interface V13CombatTransientState {
  activeBossId: string | null;
  fb01AttemptInstanceId: string | null;
  fb01Phase: number | null;
  fb01Paused: boolean;
  tempClearedAuthorityCount: number;
  activeDomainAuraTicks: number;
}

export interface V13UiPreferencesState {
  selectedAutoExploreStrategy: string;
  activePanelTab: string;
  selectedPresetId: string | null;
  collapsedSections: string[];
  /** D221-B: Optional player-selected auto-authority combat strategy */
  autoAuthorityStrategyId?:
    | 'SMART_BALANCED'
    | 'EXTREME_OFFENSE'
    | 'ETERNAL_DEFENSE'
    | 'CAUSAL_COUNTER'
    | 'TIME_STABILITY'
    | 'CUSTOM';
}

export interface V13CorruptionDiagnostic {
  code: string;
  field: string;
  severity: 'FATAL_QUARANTINE' | 'WARNING_REBUILT';
  message: string;
}

export interface V13Ch1ContentState {
  unlockedMapIds: ('XIII-01' | 'XIII-02' | 'XIII-03' | 'XIII-04')[];
  activeMapId: 'XIII-01' | 'XIII-02' | 'XIII-03' | 'XIII-04';
  completedNodeIds: string[];
  completedMainQuestIds: string[];
  completedSideQuestIds: string[];
  triggeredHiddenEventIds: string[];
  repeatableEventCounts: Record<string, number>;
  defeatedMonsterCounts: Record<string, number>;
  defeatedBossCounts: Record<string, number>;
  optionalSinkPurchases: Record<string, number>;
  coreResearchCompleted: boolean;
  dfS01SubItemsCompleted: string[];
  chapterClosed: boolean;
  lastOfflineSettledAt: number;
  lastAutoExploreStrategy: V13AutoExploreStrategyId;
  recentLogs: string[];
}

export interface V13Ch2ContentState {
  unlockedMapIds: ('XIII-05' | 'XIII-06' | 'XIII-07' | 'XIII-08')[];
  activeMapId: 'XIII-05' | 'XIII-06' | 'XIII-07' | 'XIII-08';
  completedNodeIds: string[];
  completedMainQuestIds: string[];
  completedSideQuestIds: string[];
  triggeredHiddenEventIds: string[];
  repeatableEventCounts: Record<string, number>;
  defeatedMonsterCounts: Record<string, number>;
  defeatedBossCounts: Record<string, number>;
  optionalSinkPurchases: Record<string, number>;
  anchorResearchStepsCompleted: ('present_coord' | 'temporal_drift' | 'return_anchor')[];
  echoCluesCollected: ('clue_primordial_stele' | 'clue_broken_chronicle' | 'clue_false_mirage' | 'clue_branch_seed')[];
  echoClassesIdentified: ('real_history' | 'history_projection' | 'independent_branch' | 'false_echo')[];
  xiii07StatesCalibrated: ('present' | 'past' | 'future')[];
  futureTrialStepsCompleted: ('observe_branches' | 'stabilize_echo' | 'temporal_trial')[];
  dfS02SubItemsCompleted: string[];
  auth03Qualified: boolean;
  auth01A1Qualified?: boolean;
  chapterClosed: boolean;
  lastOfflineSettledAt: number;
  lastAutoExploreStrategy: V13AutoExploreStrategyId;
  recentLogs: string[];
}

export interface V13Ch3ContentState {
  unlockedMapIds: ('XIII-09' | 'XIII-10' | 'XIII-11' | 'XIII-12')[];
  activeMapId: 'XIII-09' | 'XIII-10' | 'XIII-11' | 'XIII-12';
  completedNodeIds: string[];
  completedMainQuestIds: string[];
  completedSideQuestIds: string[];
  triggeredHiddenEventIds: string[];
  repeatableEventCounts: Record<string, number>;
  defeatedMonsterCounts: Record<string, number>;
  defeatedBossCounts: Record<string, number>;
  optionalSinkPurchases: Record<string, number>;
  causalTreeUnlockedInCh3: boolean;
  causalAnchorCalibrated: boolean;
  destinyIntersectionsResolved: string[];
  samsaraArchiveReadV12Underworld: boolean;
  samsaraRecordsResolved: string[];
  causalConvergeTrialCompleted: boolean;
  postReverseTimeTrialCompleted: boolean;
  dfS03SubItemsCompleted: string[];
  dfS04SubItemsCompleted: string[];
  chapterClosed: boolean;
  lastOfflineSettledAt: number;
  lastAutoExploreStrategy: V13AutoExploreStrategyId;
  recentLogs: string[];
}

export interface V13Ch4ContentState {
  unlockedMapIds: ('XIII-13' | 'XIII-14' | 'XIII-15' | 'XIII-16')[];
  activeMapId: 'XIII-13' | 'XIII-14' | 'XIII-15' | 'XIII-16';
  completedNodeIds: string[];
  completedMainQuestIds: string[];
  completedSideQuestIds: string[];
  triggeredHiddenEventIds: string[];
  repeatableEventCounts: Record<string, number>;
  defeatedMonsterCounts: Record<string, number>;
  defeatedBossCounts: Record<string, number>;
  optionalSinkPurchases: Record<string, number>;
  daoConstructInitialized: boolean;
  fusionSystemUnlockedInCh4: boolean;
  suppressionStackCount: number;
  suppressionRecoveredCount: number;
  daoEndTrialCompleted: boolean;
  dfS05SubItemsCompleted: string[];
  t05PrepChecked: boolean;
  chapterClosed: boolean;
  lastOfflineSettledAt: number;
  lastAutoExploreStrategy: V13AutoExploreStrategyId;
  recentLogs: string[];
}

export interface V13Ch5ContentState {
  entered: boolean;
  currentMapId: 'XIII-17' | 'XIII-18' | 'XIII-19' | 'XIII-20';
  unlockedMapIds: ('XIII-17' | 'XIII-18' | 'XIII-19' | 'XIII-20')[];
  completedNodeIds: string[];
  activeMainQuestId: string | null;
  completedMainQuestIds: string[];
  completedSideQuestIds: string[];
  triggeredHiddenEventIds: string[];
  repeatableEventCounts: Record<string, number>;
  defeatedMonsterCounts: Record<string, number>;
  defeatedBossCounts: Record<string, number>;
  /** Local Existence Stability (0..100, initial 100) for XIII-18 无量虚无海 hazard exploration */
  existenceStability: number;
  existenceEvacuationCount: number;
  existenceMinObserved: number;
  t05Completed: boolean;
  t06Completed: boolean;
  q8Unlocked: boolean;
  anchor03Unlocked: boolean;
  p04Completed: boolean;
  dfS06Claimed: boolean;
  auth05Unlocked: boolean;
  auth05A2Qualified: boolean;
  auth05A4Qualified: boolean;
  auth02A4Qualified: boolean;
  auth04A2Qualified: boolean;
  chapterClosed: boolean;
  chapterClosedAt: number | null;
  /** World reconstruction theoretical notes collected in XIII-19 (zero RW01..RW06 activation) */
  reconstructionTheoryNotes: string[];
  optionalSinkClaims: Record<string, number>;
  lastOfflineSettledAt: number | null;
  lastAutoExploreStrategy: V13AutoExploreStrategyId;
  recentLogs: string[];
}

export interface V13Ch6ContentState {
  entered: boolean;
  currentMapId: 'XIII-21' | 'XIII-22' | 'XIII-23' | 'XIII-24';
  unlockedMapIds: ('XIII-21' | 'XIII-22' | 'XIII-23' | 'XIII-24')[];
  completedNodeIds: string[];
  activeMainQuestId: string | null;
  completedMainQuestIds: string[];
  completedSideQuestIds: string[];
  triggeredHiddenEventIds: string[];
  repeatableEventCounts: Record<string, number>;
  defeatedMonsterCounts: Record<string, number>;
  defeatedBossCounts: Record<string, number>;
  unlockedTrueSelfTrialIds: string[];
  clearedTrueSelfTrialIds: string[];
  steleFallbackVerifiedVolumes: number[];
  t07Completed: boolean;
  t08Completed: boolean;
  q9Unlocked: boolean;
  p06Completed: boolean;
  dfS07Claimed: boolean;
  dfS08Claimed: boolean;
  auth06A1Qualified: boolean;
  auth07A1Qualified: boolean;
  auth07A2Qualified: boolean;
  ctB06Anchored: boolean;
  chapterClosed: boolean;
  chapterClosedAt: number | null;
  optionalSinkClaims: Record<string, number>;
  lastOfflineSettledAt: number | null;
  lastAutoExploreStrategy: V13AutoExploreStrategyId;
  recentLogs: string[];
}

export type V13PrimordialResearchStage =
  | 'undiscovered'
  | 'evidence_collected'
  | 'analyzed'
  | 'verified';

export type V13PrimordialEchoClassification =
  | 'real_history_record'
  | 'historical_echo'
  | 'memory_projection'
  | 'false_echo';

export interface V13PrimordialResearchEntryState {
  researchId: string;
  stage: V13PrimordialResearchStage;
  evidenceIds: string[];
  crossVerified: boolean;
  classification: V13PrimordialEchoClassification;
  rewardClaimed: boolean;
  completionId: string | null;
  updatedAt: number | null;
}

export interface V13Ch7ContentState {
  initialized: boolean;
  currentMapId: 'XIII-25' | 'XIII-26' | 'XIII-27' | 'XIII-28';
  unlockedMapIds: ('XIII-25' | 'XIII-26' | 'XIII-27' | 'XIII-28')[];
  completedNodeIds: string[];
  completedMainQuestIds: string[];
  completedSideQuestIds: string[];
  triggeredHiddenEventIds: string[];
  repeatableEventCounts: Record<string, number>;
  primordialResearch: Record<string, V13PrimordialResearchEntryState>;
  crossVerifiedEvidenceIds: string[];
  clearedMonsterIds: string[];
  clearedBossIds: string[];
  xiii24DeferredWorldHeartClaimed: boolean;
  auth04A4Qualified: boolean;
  ctB07FormalChoiceId: string | null;
  ctB07ProjectionExploredIds: string[];
  dfS09Claimed: boolean;
  dfS10Claimed: boolean;
  t09Completed: boolean;
  t10Completed: boolean;
  q10Unlocked: boolean;
  p07Completed: boolean;
  chapterClosed: boolean;
  chapterClosedAt: number | null;
  optionalSinkClaims: Record<string, number>;
  lastOfflineSettledAt: number | null;
  lastAutoExploreStrategy: V13AutoExploreStrategyId;
  recentLogs: string[];
}

export interface V13Ch8ContentState {
  initialized: boolean;
  currentMapId: 'XIII-29' | 'XIII-30' | 'XIII-31' | 'XIII-32';
  unlockedMapIds: ('XIII-29' | 'XIII-30' | 'XIII-31' | 'XIII-32')[];
  lifeDeathState: 'LIFE' | 'DEATH';
  existenceContinuityVerified: boolean;
  completedNodeIds: string[];
  completedMainQuestIds: string[];
  completedSideQuestIds: string[];
  triggeredHiddenEventIds: string[];
  repeatableEventCounts: Record<string, number>;
  clearedMonsterIds: string[];
  clearedBossIds: string[];
  p05Completed: boolean;
  auth06A2Qualified: boolean;
  auth06A4Qualified: boolean;
  dfS11Claimed: boolean;
  t11Completed: boolean;
  formlessStudyDone: boolean;
  anchor04Completed: boolean;
  auth07A4Qualified: boolean;
  dfS12PreClaimed: boolean;
  rb23Cleared: boolean;
  unificationCertCompleted: boolean;
  t12StabilityChecks: {
    existenceStability: number;
    causalStability: number;
    anchorStability: number;
    proofResonanceStability: number;
  };
  t12RitualCompletedStages: string[];
  t12Completed: boolean;
  a5EligibilityOpened: boolean;
  fb01Cleared: boolean;
  e072Granted: boolean;
  transcendScriptureGranted: boolean;
  rb24OptionalCleared: boolean;
  xiii32Arrived: boolean;
  selectedEndingId: V13EndingId | null;
  chapterClosed: boolean;
  chapterClosedAt: number | null;
  optionalSinkClaims: Record<string, number>;
  lastOfflineSettledAt: number | null;
  lastAutoExploreStrategy: V13AutoExploreStrategyId;
  recentLogs: string[];
}

export type V13HiddenMapId =
  | 'XIII-H01'
  | 'XIII-H02'
  | 'XIII-H03'
  | 'XIII-H04'
  | 'XIII-H05'
  | 'XIII-H06'
  | 'XIII-H07'
  | 'XIII-H08';

export interface V13Ch9HiddenContentState {
  initialized: boolean;
  activeHiddenMapId: V13HiddenMapId | null;
  unlockedHiddenMapIds: V13HiddenMapId[];
  clearedHiddenMapIds: V13HiddenMapId[];
  completedHiddenNodeIds: string[];
  completedHiddenQuestChainIds: string[];
  triggeredHiddenMapEventIds: string[];
  clearedHiddenBossIds: string[];
  emperorInheritances: {
    huangCompleted: boolean;
    yeCompleted: boolean;
    chuCompleted: boolean;
    triEmperorResonanceCompleted: boolean;
  };
  primordialHiddenResearch: {
    stoneJarSecretCompleted: boolean;
    copperCoffinDreamCompleted: boolean;
    namelessHometownCompleted: boolean;
  };
  longevityHallPreconditionUnlocked: boolean;
  optionalSinkClaims: Record<string, number>;
  lastOfflineSettledAt: number | null;
  recentLogs: string[];
}

export interface V13QuarantineRecord {
  quarantined: boolean;
  reason: string | null;
  preserveRawPayload: unknown;
  diagnostics: V13CorruptionDiagnostic[];
  blockUnsafeWriteback: boolean;
}

export interface Volume13State {
  schemaVersion: number;
  stateRevision: number;
  unlocked: boolean;
  realmStage: V13RealmStage;
  authorityTier: V13PermissionLevel;
  daoExp: string;
  daoExpReserve: string;
  daoFruit: number;
  breakthroughHistory: V13BreakthroughRecord[];
  currencies: V13Currencies;
  permanentClaims: V13PermanentClaimsLedger;
  repeatableReplayGuard: V13RepeatableReplayGuard;
  /** WP-04 (P1-02): Exact millisecond-weighted remainder accumulator (denominator 3_600_000) for segmented settlement conservation */
  settlementRemainders?: Record<string, number>;
  /** WP-00 (D13): Permanent authoritative event completion ledger */
  completionRecords?: Record<string, V13CompletionRecord>;
  pendingCommitGuard: V13PendingCommitGuard | null;
  txReplayLog: V13TxReplayLogEntry[];
  daosAndFusions: {
    daoLevels: Record<string, V13DaoLevel>;
    daoExpMap?: Record<string, number>;
    daoInsights?: Record<string, number>;
    clearedDaoTrials?: string[];
    unlockedBasicFusions: string[];
    basicFusionLevels?: Record<string, V13FusionResearchTier>;
    unlockedAdvancedFusions: string[];
    activeBuild?: V13ActiveDaoBuild;
    buildPresets: V13BuildPreset[];
  };
  authoritiesAndProofs: {
    authorityLevels: Record<string, V13AuthorityLevel>;
    unlockedAuthorities?: string[];
    a4QualifiedAuthorities?: string[];
    qualifiedAuthorityTiers?: Record<string, 0 | 1 | 2 | 4>;
    proofStates: Record<string, V13ProofState>;
    unificationCertCompleted: boolean;
  };
  domainsState: {
    domainLevels: Record<string, V13DomainLevel>;
    activeDomainId: string | null;
  };
  worldExploration: {
    currentMapId?: string;
    currentWorldState: V13WorldStateMode;
    unlockedAnchors: string[];
    anchorLevels?: Record<string, V13AnchorLevel>;
    clearedOfficialMaps: string[];
    clearedHiddenMaps: string[];
    exploredNodeIds: string[];
    discoveredHiddenNodeIds?: string[];
    repeatableNodeCounts?: Record<string, number>;
    automationStatus?: 'IDLE' | 'RUNNING' | 'WAITING_ONLINE_ACTION';
    pendingOnlineEventId?: string | null;
  };
  causalTree: {
    unlockedNodeIds: string[];
    branchStages?: Record<string, V13CausalBranchStage>;
    formalChoices?: Record<string, string>;
    projectionExploredChoices?: Record<string, string[]>;
    claimedInheritances?: string[];
  };
  trueSelfAndSteles: {
    clearedTrialIds: string[];
    unlockedResonances: Record<string, number>;
    trialProgress?: Record<string, V13TrueSelfTrialProgress>;
    trueSelfStability?: number;
    steleLevels?: Record<string, V13SteleLevel>;
    steleEvidences?: Record<string, V13SteleEvidenceRecord>;
  };
  reconstructedWorlds: {
    worlds: Record<string, V13WorldEntryState>;
    worldSettlementState: V13WorldSettlementState;
    activeWorldId?: string | null;
    passiveWorldIds?: string[];
    worldIndicators?: Record<string, V13WorldFiveIndicators>;
    worldCursors?: Record<string, V13PerWorldSettlementCursor>;
    worldBossClearedIds?: string[];
    claimedWorldTechniqueIds?: string[];
    permanentActionRewardKeys?: string[];
    /** D122/D124: Worlds whose formal startup cost has been paid (RW06 paid lifts V13_ORIGIN_RECONSTRUCTION_RESERVE) */
    worldStartupPaidIds?: string[];
    /** D125: Verifiable world payment records for atomic overpayment refund & auditability */
    worldPaymentLedger?: V13WorldPaymentRecord[];
    /** D125: Idempotent economic migration record (never claws back underpayments; marks LEGACY_COMPAT_EXEMPTION) */
    economicMigrationRecord?: V13EconomicMigrationRecord;
  };
  ringPolicyAndLegacyAscension: {
    activeV13PrimaryRingSlots: V13HostRingSlot[];
    ascendedLegacyIds: string[];
    activeLegacyAscensionIds: string[];
    ascensionTiers?: Record<string, 'H1' | 'H2' | 'H3' | 'H4'>;
    transferredSlotMap?: Record<string, string>;
    /** WP-05 / D188 (Option 4A): Permanently unlocked main resonance slots (RES_SLOT_1..RES_SLOT_5, max 5) */
    unlockedMainResonanceSlotIds?: ('RES_SLOT_1' | 'RES_SLOT_2' | 'RES_SLOT_3' | 'RES_SLOT_4' | 'RES_SLOT_5')[];
    /** WP-05 / D188 (Option 4A): Slot -> whitelisted ascended legacy itemId mapping (free swap, zero refund) */
    mainResonanceSlotAssignments?: Partial<
      Record<'RES_SLOT_1' | 'RES_SLOT_2' | 'RES_SLOT_3' | 'RES_SLOT_4' | 'RES_SLOT_5', string | null>
    >;
  };
  /** WP-04 / D187: Multi-level formal state for 36 techniques (0..5) and 27 skills (0..10) */
  techniquesAndSkills?: {
    techniqueLevels: Record<string, number>;
    skillLevels: Record<string, number>;
    learnedTechniqueIds?: string[];
    unlockedSkillIds?: string[];
    worldExclusiveUnlockedIds?: string[];
  };
  /** D202: Real V13 crafted/owned equipment registry mutated atomically by craftV13Equipment */
  craftedEquipmentIds?: string[];
  /** WP-01 / D184: Formal economic authority version stamp */
  economicAuthorityVersion?: 'XIII-ECONOMY-AUTHORITY-02';
  /** WP-02 / D185 / D199-A / D201: Bounded recent full traceable 9-resource formal payment ledger window */
  economicPaymentLedger?: V13FormalPaymentLedgerEntry[];
  /** D199-A / D201: Bounded finite canonical permanent growth payment proof index (never evicted by window compaction) */
  economicPaymentProofIndex?: Record<string, V13PermanentPaymentProofEntry>;
  /** D199-A / D201: Archived historical ledger summary preserving totals and earliest tx range */
  economicArchivedLedgerSummary?: V13ArchivedLedgerSummary;
  /** D201: O(1) persistent monotonic watermark for legitimate repeatable payment deduplication */
  economicRepeatableWatermark?: V13RepeatablePaymentWatermark;
  /** @deprecated Legacy field retained read-only for backward compatibility; D201 never appends unbounded IDs */
  economicCommittedTxIds?: string[];
  /** D199-A / D201: Trusted refund receipts preventing double-refund before or after compaction */
  economicTrustedRefundReceipts?: Record<string, V13TrustedRefundReceipt>;
  /** WP-06 / D189: Idempotent XIII-ECONOMY-AUTHORITY-02 migration & trusted refund record */
  economicAuthorityMigrationRecord?: V13EconomicAuthorityMigrationRecord;
  endingsAndAchievements: {
    endingHistory: V13EndingId[];
    highestEnding: V13EndingId | null;
    unlockedAchievements: string[];
    grantedTitles?: string[];
    horizontalGrowth?: V13HorizontalGrowthMetrics;
    /** D93: Cumulative transcend_mark tier granted across endings (Guardian=2, True=4, Longevity=6; never claws back legacy excess) */
    endingRewardCumulativeTranscendMark?: number;
    legacyExcessEndingRewardPreserved?: boolean;
    legacyExcessEndingRewardAmount?: number;
  };
  combatTransient: V13CombatTransientState;
  uiPreferences: V13UiPreferencesState;
  ch1Content?: V13Ch1ContentState;
  ch2Content?: V13Ch2ContentState;
  ch3Content?: V13Ch3ContentState;
  ch4Content?: V13Ch4ContentState;
  ch5Content?: V13Ch5ContentState;
  ch6Content?: V13Ch6ContentState;
  ch7Content?: V13Ch7ContentState;
  ch8Content?: V13Ch8ContentState;
  ch9HiddenContent?: V13Ch9HiddenContentState;
  quarantine?: V13QuarantineRecord;
}

export type V13RepeatableEventMode = 'unique_cycle' | 'monotonic_seq' | 'time_range' | 'task_instance';

export interface V13RepeatableEventIdentity {
  eventType: string;
  cycleKey: string;
  repeatable: true;
  mode?: V13RepeatableEventMode;
  seq?: number;
  windowStartMs?: number;
  windowEndMs?: number;
  instanceId?: string;
}

export type V13TxAuthorizationGrant =
  | 'GRANT_STAGE_BREAKTHROUGH'
  | 'GRANT_PERMISSION_UPGRADE'
  | 'GRANT_DAO_FRUIT_ADVANCE'
  | 'GRANT_PROOF_UPGRADE'
  | 'GRANT_ENDING_RECORD'
  | 'GRANT_AUTH_UNIFY_CERT'
  | 'GRANT_V13_FORMAL_ENTRY'
  | 'GRANT_DAO_EXP_SETTLE'
  | 'GRANT_COMPLETION_RECORD'
  | 'GRANT_EXPLORATION_PROGRESS'
  | 'GRANT_WORLD_STATE_CHANGE'
  | 'GRANT_CAUSAL_ADVANCE'
  | 'GRANT_DAO_ADVANCE'
  | 'GRANT_FUSION_RESEARCH'
  | 'GRANT_AUTHORITY_ADVANCE'
  | 'GRANT_BUILD_UPDATE';

export interface V13TransactionRequest {
  txId: string;
  actionType: string;
  timestamp: number;
  requiredPermission?: V13PermissionLevel;
  requiredStage?: V13RealmStage;
  costs?: Partial<V13Currencies>;
  rewards?: Partial<V13Currencies>;
  permanentClaim?: {
    category: V13PermanentClaimCategory;
    claimId: string;
  };
  /** D221-C: Optional atomic companion permanent claims validated and committed in the same transaction */
  additionalPermanentClaims?: readonly {
    category: V13PermanentClaimCategory;
    claimId: string;
  }[];
  repeatableEvent?: V13RepeatableEventIdentity;
  /** Explicit authorization grants required for privileged permanent transitions */
  authorizations?: V13TxAuthorizationGrant[];
  /** Caller channel classification for WP-00 F01 boundary enforcement */
  callerChannel?: 'PRODUCTION_DOMAIN_SERVICE' | 'UI' | 'IMPORT' | 'PLAYER' | 'TEST_FIXTURE';
  /** Explicit test-fixture isolation flag; production callers MUST NOT set this */
  allowBudgetPlaceholderFixture?: boolean;
  /** Expected stateRevision for optimistic concurrency / stale-snapshot detection */
  expectedStateRevision?: number;
  applyStateMutation?: (draft: Volume13State) => void;
}

export type V13TxOutcomeStatus = 'COMMITTED' | 'REJECTED' | 'ROLLED_BACK' | 'COMMIT_UNKNOWN';
export type V13PersistenceMode = 'IN_MEMORY_ONLY' | 'PERSISTENCE_VERIFIED' | 'COMMIT_UNKNOWN';

export type V13TxErrorCode =
  | 'TX_ERR_QUARANTINED_STATE'
  | 'TX_ERR_INVALID_ORIGINAL_STATE'
  | 'TX_ERR_PENDING_COMMIT_UNKNOWN'
  | 'TX_ERR_STALE_SNAPSHOT_CONFLICT'
  | 'TX_ERR_DUPLICATE_TX_ID'
  | 'TX_ERR_DUPLICATE_PERMANENT_CLAIM'
  | 'TX_ERR_REPEATABLE_EVENT_REPLAYED'
  | 'TX_ERR_REPEATABLE_CLOCK_ROLLBACK'
  | 'TX_ERR_INSUFFICIENT_PERMISSION'
  | 'TX_ERR_INSUFFICIENT_STAGE'
  | 'TX_ERR_INSUFFICIENT_CURRENCY'
  | 'TX_ERR_INVALID_COST_OR_REWARD'
  | 'TX_ERR_MUTATION_THREW'
  | 'TX_ERR_CANDIDATE_VALIDATION_FAILED'
  | 'TX_ERR_TRANSITION_INVARIANT_VIOLATION'
  | 'TX_ERR_PERSISTENCE_FAILED'
  | 'TX_ERR_PERSISTENCE_OUTCOME_UNKNOWN'
  | 'TX_ERR_BUDGET_PLACEHOLDER_FORBIDDEN'
  | 'TX_ERR_UNAUTHORIZED_CALLER_CHANNEL'
  | 'ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE';

export interface V13TransactionResult {
  ok: boolean;
  status: V13TxOutcomeStatus;
  persistenceMode: V13PersistenceMode;
  txId: string;
  errorCode: V13TxErrorCode | null;
  errorDetail: string | null;
  state: Volume13State;
  rolledBack: boolean;
  persisted: boolean;
  atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST';
}

export interface V13PersistResponse {
  ok: boolean;
  error?: string;
  /** True when write may have already reached storage before failing/throwing */
  writeAttempted?: boolean;
  /** Optional explicit ambiguous flag */
  outcomeUnknown?: boolean;
}

export interface V13PersistenceAdapter {
  /** Optional pre-write revision read for stale-snapshot conflict detection */
  readCurrentRevision?: () => { ok: boolean; revision?: number; error?: string };
  /** D205: Optional pre-write host snapshot check (saveSlotId, host saveVersion, v13 stateRevision) */
  readCurrentHostSnapshot?: () => {
    ok: boolean;
    slotId?: string;
    saveSlotId?: string;
    hostRevision?: number;
    hostVersion?: number;
    v13Revision?: number;
    copper?: number;
    error?: string;
  };
  /** Single-record atomic write (Volume13State only; legacy fallback) */
  persist: (candidate: Volume13State) => V13PersistResponse;
  /** D205: Unified atomic host+V13 commit unit (copper + volume13 + slot + revisions + ledger together) */
  persistHostState?: (candidateHost: unknown) => V13PersistResponse;
  /** Optional post-failure confirmation read for COMMIT_UNKNOWN recovery */
  confirmCommitted?: (txId: string) => { ok: boolean; committed?: boolean; state?: Volume13State; error?: string };
}


export type V13TrueSelfDifficulty = '问道' | '证道' | '超脱';

export interface V13TrueSelfTrialProgress {
  trialId: string;
  clearedDifficulties: V13TrueSelfDifficulty[];
  repeatClears: number;
  lastClearedAt: number | null;
  lastCompletionId: string | null;
}

export type V13SteleLevel = 0 | 1 | 2 | 3 | 4;

export type V13HistoricalEvidenceSource =
  | 'TRUSTED_HISTORY_RECORD'
  | 'VERIFIABLE_CURRENT_ACHIEVEMENT'
  | 'FALLBACK_INVESTIGATION_TRIAL';

export interface V13SteleEvidenceRecord {
  steleId: string;
  source: V13HistoricalEvidenceSource;
  evidenceId: string;
  verifiedAt: number;
  isFallback: boolean;
}

export interface V13WorldFiveIndicators {
  stability: number;      // 世界稳定度 0..100
  prosperity: number;     // 文明繁荣度 0..100
  daoIntegrity: number;   // 大道完整度 0..100
  causalOrder: number;    // 因果稳定度 0..100
  lifeEvolution: number;  // 生命演化度 0..100
}

export const V13_SAVE_CANDIDATE_TARGET_BYTES = 20 * 1024; // 20KB D26 candidate budget target
export const V13_SAVE_HARD_CEILING_BYTES = 256 * 1024; // 256KB D26 hard technical ceiling

export const V13_HOST_EQUIPMENT_SLOT_IDS = Object.freeze([
  'helmet',
  'necklace',
  'earring',
  'eyewear',
  'medal',
  'belt',
  'ring1',
  'ring2',
  'ring3',
  'ring4',
  'ring5',
  'ring6',
  'top',
  'bottom',
  'shoes',
  'gloves',
  'cloak',
  'shoulder',
  'weapon',
] as const);

export type V13HostEquipmentSlotId = (typeof V13_HOST_EQUIPMENT_SLOT_IDS)[number];

export interface V13PerWorldSettlementCursor {
  lastSettledAt: number;
  accumulatedHours: number;
  remainderMs: number;
  remainderMsByCurrency?: Partial<Record<keyof V13Currencies, number>>;
  warehousePending: Partial<V13Currencies>;
}

export interface V13HorizontalGrowthMetrics {
  daoMastery: number;         // 大道造诣
  authorityMastery: number;   // 权能造诣
  worldExperience: number;    // 诸世阅历
  reconstructionMerit: number;// 重构功绩
  longevityFoundation: number;// 长生底蕴
}

export interface V13WorldPaymentRecord {
  readonly txId: string;
  readonly worldId: string;
  readonly kind: 'WORLD_STARTUP' | 'WORLD_DEV_ACTION' | 'WORLD_EVOLUTION';
  readonly targetWl?: number;
  readonly paidCurrencies: Readonly<Partial<V13Currencies>>;
  readonly copperFeePaid?: number;
  readonly timestamp: number;
  readonly verifiable: true;
}

export interface V13EconomicMigrationRecord {
  readonly version: 'D125_CONTENT_10_R1_V1';
  readonly migratedAt: number;
  readonly migrationTxId: string;
  readonly refundedCurrencies: Readonly<Partial<V13Currencies>>;
  readonly legacyCompatExemptionWorlds: readonly string[];
  readonly exemptionCode: 'NONE' | 'LEGACY_COMPAT_EXEMPTION';
  readonly verifiablePaymentRecordCount: number;
  readonly refundReason: string;
}

export interface V13All9BalancesSnapshot {
  readonly dao_origin: number;
  readonly primal_source: number;
  readonly time_crystal: number;
  readonly karma_shard: number;
  readonly void_essence: number;
  readonly true_self_mark: number;
  readonly world_heart: number;
  readonly transcend_mark: number;
  readonly copper: number;
}

export interface V13FormalPaymentLedgerEntry {
  readonly transactionId: string;
  readonly actionId: string;
  readonly productionConfigId: string;
  readonly authorityVersion: 'XIII-ECONOMY-AUTHORITY-02';
  readonly fromLevel: number | string;
  readonly targetLevel: number | string;
  readonly costAll9: V13All9BalancesSnapshot;
  readonly balanceBefore: V13All9BalancesSnapshot;
  readonly balanceAfter: V13All9BalancesSnapshot;
  readonly timestampMs: number;
  readonly callChain: string;
  readonly saveSlotId: string;
  readonly stateRevision: number;
}

export type V13PermanentProofKind =
  | 'canonical'
  | 'non_standard'
  | 'dao02_substitution'
  | 'historical_price'
  | 'free_entitlement'
  | 'trusted_overcharge'
  | 'batch_step';

export interface V13PermanentPaymentProofEntry {
  readonly transactionId: string;
  /** D222: Compact immutable authority version code ('A02' = 'XIII-ECONOMY-AUTHORITY-02') for canonical compressed proofs */
  readonly av?: 'A02' | string;
  /** D222: Distinguishes standard canonical payments from non-standard payments whose actual costVec9 MUST be preserved */
  readonly proofKind?: V13PermanentProofKind;
  readonly costVec9?: readonly [number, number, number, number, number, number, number, number, number];
  readonly timestampMs?: number;
  readonly stateRevision?: number;
  /** Optional legacy/verbose fields retained for backward compatibility with R1 saves */
  readonly proofKey?: string;
  readonly actionId?: string;
  readonly productionConfigId?: string;
  readonly fromLevel?: number | string;
  readonly targetLevel?: number | string;
  readonly costAll9?: V13All9BalancesSnapshot;
  readonly authorityVersion?: 'XIII-ECONOMY-AUTHORITY-02' | string;
}

export interface V13ArchivedLedgerSummary {
  readonly archivedCount: number;
  readonly firstArchivedAtMs: number | null;
  readonly lastArchivedAtMs: number | null;
  readonly firstArchivedTxId: string | null;
  readonly lastArchivedTxId: string | null;
  readonly archivedCostTotalsAll9: V13All9BalancesSnapshot;
}

export interface V13RepeatablePaymentWatermark {
  readonly lastSequenceId: number;
  readonly totalCommittedCount: number;
  readonly lastTransactionId: string | null;
  readonly lastTimestampMs: number | null;
  /** Bounded recent repeatable txIds (max 64) for O(1) memory protection */
  readonly recentTransactionIds?: readonly string[];
}

export interface V13TrustedRefundReceipt {
  readonly originalTransactionId: string;
  readonly refundTxId: string;
  readonly refundedAtMs: number;
  readonly refundedAll9: V13All9BalancesSnapshot;
  readonly reason: string;
  readonly productionConfigId?: string;
  readonly fromLevel?: number | string;
  readonly targetLevel?: number | string;
  readonly originalCostAll9?: V13All9BalancesSnapshot;
}

export interface V13EconomicAuthorityMigrationRecord {
  readonly authorityVersion: 'XIII-ECONOMY-AUTHORITY-02';
  readonly migrationVersion: 'AUTHORITY_02_MIGRATION_V1';
  readonly migratedAt: number;
  readonly migrationTxId: string;
  readonly migratedTechniqueCount: number;
  readonly migratedSkillCount: number;
  readonly migratedMainResonanceSlotCount: number;
  readonly d125AlreadySettledPreserved: boolean;
  readonly refundedCurrencies: Readonly<Partial<V13Currencies>>;
  readonly refundedCopper: number;
  readonly refundTxIdsDeduplicated: readonly string[];
  readonly refundReason:
    | 'NO_VERIFIABLE_OVERCHARGE_OR_DUPLICATE'
    | 'VERIFIABLE_DUPLICATE_OR_D125_OVERPAYMENT_REFUNDED'
    | 'D125_ALREADY_SETTLED_ZERO_REPEAT_REFUND';
  readonly rejectedPriceDropRefundClaims: number;
}
