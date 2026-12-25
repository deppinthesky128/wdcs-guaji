import {
  V13_SCHEMA_VERSION,
  V13_WORLD_WAREHOUSE_CAP_HOURS,
  type Volume13State,
  type V13CombatTransientState,
  type V13UiPreferencesState,
  type V13Currencies,
  type V13DaoLevel,
  type V13AuthorityLevel,
  type V13ProofState,
  type V13DomainLevel,
  type V13WorldEntryState,
} from '../types';
import { V13Registry } from '../registry';

export function createZeroCurrencies(): V13Currencies {
  return {
    dao_origin: 0,
    primal_source: 0,
    time_crystal: 0,
    karma_shard: 0,
    void_essence: 0,
    true_self_mark: 0,
    world_heart: 0,
    transcend_mark: 0,
  };
}

export function createFreshCombatTransient(): V13CombatTransientState {
  return {
    activeBossId: null,
    fb01AttemptInstanceId: null,
    fb01Phase: null,
    fb01Paused: false,
    tempClearedAuthorityCount: 0,
    activeDomainAuraTicks: 0,
  };
}

export function createDefaultUiPreferences(): V13UiPreferencesState {
  return {
    selectedAutoExploreStrategy: 'balanced',
    activePanelTab: 'overview',
    selectedPresetId: null,
    collapsedSections: [],
  };
}

/**
 * Factory producing a completely isolated, unshared default Volume13State.
 * Always starts with unlocked=false; loading new code NEVER auto-activates V13.
 */
export function createDefaultVolume13State(): Volume13State {
  const daoLevels: Record<string, V13DaoLevel> = {};
  for (const d of V13Registry.daos) daoLevels[d.id] = 0;

  const authorityLevels: Record<string, V13AuthorityLevel> = {};
  for (const a of V13Registry.authorities) authorityLevels[a.id] = 0;

  const proofStates: Record<string, V13ProofState> = {};
  for (const p of V13Registry.proofs) proofStates[p.id] = 'S0';

  const domainLevels: Record<string, V13DomainLevel> = {};
  for (const dom of V13Registry.domains) domainLevels[dom.id] = 0;

  const unlockedResonances: Record<string, number> = {};
  for (const s of V13Registry.legacySteles) unlockedResonances[s.id] = 0;

  const worlds: Record<string, V13WorldEntryState> = {};
  for (const w of V13Registry.worlds) {
    worlds[w.id] = {
      worldId: w.id,
      completionStage: 'WS0',
      worldEvolutionLevel: 0,
      role: 'inactive',
      fiveDimMetrics: {
        spiritDensity: 0,
        lawStability: 0,
        timeFlow: 0,
        karmaHarmony: 0,
        originResonance: 0,
      },
    };
  }

  return {
    schemaVersion: V13_SCHEMA_VERSION,
    stateRevision: 0,
    unlocked: false,
    realmStage: 'T00',
    authorityTier: 'Q0',
    daoExp: '0',
    daoExpReserve: '0',
    daoFruit: 0,
    breakthroughHistory: [],
    currencies: createZeroCurrencies(),
    permanentClaims: {
      uniqueExplore: [],
      questOneTime: [],
      proofReward: [],
      breakthroughReward: [],
      bossFirstClear: [],
      steleReward: [],
      endingReward: [],
      worldFirstReconstruct: [],
      authUnifyCert: false,
      firstClearClaims: [],
    },
    repeatableReplayGuard: {
      monotonicSeqBySource: {},
      settledCyclesBySource: {},
      settledTimeBoundaryBySource: {},
      completedTaskInstances: {},
    },
    completionRecords: {},
    pendingCommitGuard: null,
    txReplayLog: [],
    daosAndFusions: {
      daoLevels,
      daoExpMap: {},
      daoInsights: {},
      clearedDaoTrials: [],
      unlockedBasicFusions: [],
      basicFusionLevels: {},
      unlockedAdvancedFusions: [],
      activeBuild: { primaryDaoId: null, secondaryDaoIds: [], fusionId: null },
      buildPresets: [],
    },
    authoritiesAndProofs: {
      authorityLevels,
      unlockedAuthorities: [],
      a4QualifiedAuthorities: [],
      proofStates,
      unificationCertCompleted: false,
    },
    domainsState: {
      domainLevels,
      activeDomainId: null,
    },
    worldExploration: {
      currentMapId: 'XIII-32',
      currentWorldState: 'present',
      unlockedAnchors: [],
      anchorLevels: { 'ANCHOR-01': 0, 'ANCHOR-02': 0, 'ANCHOR-03': 0, 'ANCHOR-04': 0 },
      clearedOfficialMaps: [],
      clearedHiddenMaps: [],
      exploredNodeIds: [],
      discoveredHiddenNodeIds: [],
      repeatableNodeCounts: {},
      automationStatus: 'IDLE',
      pendingOnlineEventId: null,
    },
    causalTree: {
      unlockedNodeIds: [],
      branchStages: {
        'CT-B01': 0,
        'CT-B02': 0,
        'CT-B03': 0,
        'CT-B04': 0,
        'CT-B05': 0,
        'CT-B06': 0,
        'CT-B07': 0,
      },
      formalChoices: {},
      projectionExploredChoices: {},
      claimedInheritances: [],
    },
    trueSelfAndSteles: {
      clearedTrialIds: [],
      unlockedResonances,
    },
    reconstructedWorlds: {
      worlds,
      worldSettlementState: {
        warehouseCapHours: V13_WORLD_WAREHOUSE_CAP_HOURS,
        accumulatedHours: 0,
        lastSettledAt: null,
        pendingRewards: {},
      },
    },
    ringPolicyAndLegacyAscension: {
      activeV13PrimaryRingSlots: [],
      ascendedLegacyIds: [],
      activeLegacyAscensionIds: [],
      unlockedMainResonanceSlotIds: [],
      mainResonanceSlotAssignments: {},
    },
    techniquesAndSkills: {
      techniqueLevels: {},
      skillLevels: {},
      worldExclusiveUnlockedIds: [],
    },
    economicAuthorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
    economicPaymentLedger: [],
    endingsAndAchievements: {
      endingHistory: [],
      highestEnding: null,
      unlockedAchievements: [],
    },
    combatTransient: createFreshCombatTransient(),
    uiPreferences: createDefaultUiPreferences(),
  };
}

export function cloneVolume13State(state: Volume13State): Volume13State {
  return JSON.parse(JSON.stringify(state)) as Volume13State;
}
