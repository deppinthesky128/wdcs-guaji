/**
 * Volume 13《超脱诸世》— Authoritative Production Types & Contracts (Stage XIII-IMPL-0)
 *
 * Strictly bound to:
 * - FROZEN-01 (fa6a2d354f2d542f8866f44c137d1aca802332a9)
 * - FROZEN-01-R1 (a9292be7493f20d2c33f9c92823fffab305841df)
 * - IMPL-0 Authority Overlay (D09..D12)
 */

export const V13_SCHEMA_VERSION = 1 as const;
export const V13_HOST_EXPECTED_SAVE_VERSION = 2 as const;
export const V13_HOST_EXPECTED_MAX_SLOTS = 6 as const;
export const V13_HOST_EXPECTED_REALMS_LENGTH = 30 as const;
export const V13_TX_REPLAY_LOG_LIMIT = 512 as const;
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

/** D12: Required permission level for each T01..T12 breakthrough */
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
export type V13AuthorityLevel = 0 | 1 | 2 | 3 | 4 | 5; // A0..A5
export type V13DaoLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10; // D0..D10
export type V13DomainLevel = 0 | 1 | 2 | 3 | 4 | 5; // D11: L0 locked, L1..L5 growth
export type V13WorldStateMode = 'present' | 'past' | 'future' | 'void';
export type V13WorldCompletionStage = 'WS0' | 'WS1' | 'WS2' | 'WS3' | 'WS4' | 'WS5'; // D10
export type V13WorldEvolutionLevel = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10; // D10: WL0..WL10
export type V13EndingId = 'END-01' | 'END-02' | 'END-03';
export type V13HostRingSlot = 'ring1' | 'ring2' | 'ring3' | 'ring4' | 'ring5' | 'ring6';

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
  worldEvolutionLevel: V13WorldEvolutionLevel; // D10 & D11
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
  warehouseCapHours: number; // D10: 72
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
  /** D11: explicit unified first-clear lookup mirror (authoritatively synced with bossFirstClear) */
  firstClearClaims: string[];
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
}

export interface V13CorruptionDiagnostic {
  code: string;
  field: string;
  severity: 'FATAL_QUARANTINE' | 'WARNING_REBUILT';
  message: string;
}

export interface V13QuarantineRecord {
  quarantined: boolean;
  reason: string | null;
  preserveRawPayload: unknown;
  diagnostics: V13CorruptionDiagnostic[];
  blockUnsafeWriteback: boolean;
}

/**
 * Complete Volume 13 Persistent Namespace (attached as optional `volume13?: Volume13State` on GameState).
 * Covers all 19 domains + D09/D10/D11/D12 authoritative fields with zero duplicate authorities.
 */
export interface Volume13State {
  // Domain 1: Schema version (PERMANENT_AUTHORITATIVE)
  schemaVersion: number;
  // Domain 2: Activation flag (PERMANENT_AUTHORITATIVE)
  unlocked: boolean;
  // Domain 3: Realm stage T00..T12 (PERMANENT_AUTHORITATIVE)
  realmStage: V13RealmStage;
  // Domain 4: Authority/Permission tier Q0..Q12 (PERMANENT_AUTHORITATIVE)
  authorityTier: V13PermissionLevel;
  // Domain 5: Dao experience & reserve (PERMANENT_AUTHORITATIVE, D11)
  daoExp: string; // BigInt decimal string
  daoExpReserve: string; // D11: BigInt decimal string
  daoFruit: number; // D11: 0..300 (285 pre-T12, 300 on T12 atomic breakthrough)
  breakthroughHistory: V13BreakthroughRecord[]; // D11
  // Domain 6: 8 V13 currencies (PERMANENT_AUTHORITATIVE)
  currencies: V13Currencies;
  // Domain 7: Permanent claims ledger (PERMANENT_AUTHORITATIVE, NEVER truncated)
  permanentClaims: V13PermanentClaimsLedger;
  // Domain 8: Bounded recent tx replay log (REBUILDABLE_DERIVED, max 512)
  txReplayLog: V13TxReplayLogEntry[];
  // Domain 9: 9 Daos & 36+12 Fusions & Build Presets (PERMANENT_AUTHORITATIVE, D11)
  daosAndFusions: {
    daoLevels: Record<string, V13DaoLevel>;
    unlockedBasicFusions: string[];
    unlockedAdvancedFusions: string[];
    buildPresets: V13BuildPreset[]; // D11
  };
  // Domain 10: 7 Authorities & 7 Proofs (PERMANENT_AUTHORITATIVE)
  authoritiesAndProofs: {
    authorityLevels: Record<string, V13AuthorityLevel>;
    proofStates: Record<string, V13ProofState>;
    unificationCertCompleted: boolean;
  };
  // Domain 11: 3 Domains L0..L5 (PERMANENT_AUTHORITATIVE, D11)
  domainsState: {
    domainLevels: Record<string, V13DomainLevel>;
    activeDomainId: string | null;
  };
  // Domain 12: World exploration (PERMANENT_AUTHORITATIVE)
  worldExploration: {
    currentWorldState: V13WorldStateMode;
    unlockedAnchors: string[];
    clearedOfficialMaps: string[];
    clearedHiddenMaps: string[];
    exploredNodeIds: string[];
  };
  // Domain 13: Causal tree 7x12=84 nodes (PERMANENT_AUTHORITATIVE)
  causalTree: {
    unlockedNodeIds: string[];
  };
  // Domain 14: True-self trials & 13 Legacy Steles (PERMANENT_AUTHORITATIVE)
  trueSelfAndSteles: {
    clearedTrialIds: string[];
    unlockedResonances: Record<string, number>;
  };
  // Domain 15: 6 Reconstructed Worlds (PERMANENT_AUTHORITATIVE, D10 & D11)
  reconstructedWorlds: {
    worlds: Record<string, V13WorldEntryState>;
    worldSettlementState: V13WorldSettlementState; // D10 & D11
  };
  // Domain 16: Ring Policy & V12 Legacy Ascension (PERMANENT_AUTHORITATIVE)
  ringPolicyAndLegacyAscension: {
    activeV13PrimaryRingSlots: V13HostRingSlot[];
    ascendedLegacyIds: string[];
    activeLegacyAscensionIds: string[];
  };
  // Domain 17: Endings & Achievements (PERMANENT_AUTHORITATIVE, D11)
  endingsAndAchievements: {
    endingHistory: V13EndingId[]; // D11
    highestEnding: V13EndingId | null; // D11
    unlockedAchievements: string[];
  };
  // Domain 18: Combat Transient (COMBAT_TRANSIENT — safe reset on load)
  combatTransient: V13CombatTransientState;
  // Domain 19: UI Preferences (UI_PREFERENCE — safe default rebuild)
  uiPreferences: V13UiPreferencesState;
  // Optional quarantine metadata when permanent corruption is isolated (never overwrites raw player data)
  quarantine?: V13QuarantineRecord;
}

/**
 * Repeatable event identity contract (WP-07):
 * Distinguishes one-time permanent claims from repeatable gameplay cycles (e.g., daily/cycle/instance runs).
 */
export interface V13RepeatableEventIdentity {
  eventType: string;
  cycleKey: string; // e.g., "run_001", "day_20261220"
  repeatable: true;
}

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
  repeatableEvent?: V13RepeatableEventIdentity;
  /** Optional deterministic state mutation applied ONLY after all preconditions pass */
  applyStateMutation?: (draft: Volume13State) => void;
}

export type V13TxErrorCode =
  | 'TX_ERR_QUARANTINED_STATE'
  | 'TX_ERR_DUPLICATE_TX_ID'
  | 'TX_ERR_DUPLICATE_PERMANENT_CLAIM'
  | 'TX_ERR_INSUFFICIENT_PERMISSION'
  | 'TX_ERR_INSUFFICIENT_STAGE'
  | 'TX_ERR_INSUFFICIENT_CURRENCY'
  | 'TX_ERR_INVALID_COST_OR_REWARD'
  | 'TX_ERR_MUTATION_THREW'
  | 'TX_ERR_CANDIDATE_VALIDATION_FAILED'
  | 'TX_ERR_PERSISTENCE_FAILED'
  | 'TX_ERR_BUDGET_PLACEHOLDER_FORBIDDEN';

export interface V13TransactionResult {
  ok: boolean;
  txId: string;
  errorCode: V13TxErrorCode | null;
  errorDetail: string | null;
  state: Volume13State;
  rolledBack: boolean;
  persisted: boolean;
  atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST';
}

export interface V13PersistenceAdapter {
  persist: (candidate: Volume13State) => { ok: boolean; error?: string };
}
