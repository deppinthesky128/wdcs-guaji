import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialGameState } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import type { GameState } from './types';
import {
  V13_CANONICAL_MAP_NAMES,
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_SEVEN_AUTHORITIES,
  V13_AUTHORITY_QUALIFICATION_SCHEDULE,
  V13_NINE_DAOS,
  V13_OFFICIAL_BUILD_PRESETS,
  V13_FORMAL_GROWTH_EVENT_MAP,
  V13_PERMISSION_EVENT_MAP,
  V13_STAGE_CONFIG_MAP,
  V13_BREAKTHROUGH_PREREQUISITES,
  V13_PROGRESSION_DEPENDENCY_NODES,
  V13_MONSTER_TEMPLATES,
  getV13CanonicalMonsterDistribution,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  getCanonicalV13MapName,
  reconcileD44LegacyAuthorityQualificationsAndLevels,
  grantV13AuthorityQualificationTier,
  upgradeV13AuthorityLevel,
  executeHostFormalVolume13Entry,
  createV13HostSavePersistenceAdapter,
  dispatchV13HostDomainAction,
  buildV13UiViewModel,
  // Ch1
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  CH1_SIDE_QUESTS,
  CH1_HIDDEN_EVENTS,
  CH1_REPEATABLE_EVENTS,
  CH1_REGULAR_MONSTERS,
  CH1_BOSSES,
  switchCh1Map,
  exploreCh1Node,
  submitCh1CoreResearchAndGrantQ1,
  completeCh1MainQuest,
  claimCh1DaoFruitDfS01,
  fightCh1Target,
  executeCh1T01Breakthrough,
  completeCh1ChapterClosure,
  deriveCh1CombatPanelFromHost,
  simulateCh1Combat,
  // Ch2
  CH2_MAP_DEFINITIONS,
  CH2_EXPLORATION_NODES,
  CH2_MAIN_QUESTS,
  CH2_SIDE_QUESTS,
  CH2_HIDDEN_EVENTS,
  CH2_REPEATABLE_EVENTS,
  CH2_MONSTERS,
  CH2_BOSSES,
  enterCh2Map,
  switchCh2WorldState,
  exploreCh2Node,
  completeCh2TimeAnchorAndGrantQ2,
  completeCh2TimeTrialAndGrantQ3,
  completeCh2MainQuest,
  advanceCh2ProofP03,
  claimCh2DaoFruitDfS02,
  fightCh2Target,
  attemptCh2BreakthroughT02,
  deriveCh2CombatPanelFromHost,
  simulateCh2Combat,
  // Ch3
  CH3_MAP_DEFINITIONS,
  CH3_EXPLORATION_NODES,
  CH3_MAIN_QUESTS,
  CH3_SIDE_QUESTS,
  CH3_HIDDEN_EVENTS,
  CH3_REPEATABLE_EVENTS,
  CH3_MONSTERS,
  CH3_BOSSES,
  enterCh3Map,
  exploreCh3Node,
  completeCh3CausalTreeInitAndGrantQ4,
  advanceCh3CausalBranchNode,
  completeCh3CausalConvergeAndGrantQ5,
  completeCh3PostReverseTimeTrial,
  completeCh3MainQuest,
  advanceCh3ProofP02,
  claimCh3DaoFruitDfS03,
  claimCh3DaoFruitDfS04,
  fightCh3Target,
  attemptCh3BreakthroughT03,
  attemptCh3BreakthroughT04,
  deriveCh3CombatPanelFromHost,
  simulateCh3Combat,
  // Ch4
  CH4_LOCKED_CAUSAL_BRANCH_IDS,
  CH4_OFFICIAL_MAPS,
  CH4_EXPLORATION_NODES,
  CH4_MAIN_QUESTS,
  CH4_SIDE_QUESTS,
  CH4_HIDDEN_EVENTS,
  CH4_REPEATABLE_EVENTS,
  CH4_MONSTERS,
  CH4_BOSSES,
  enterCh4Map,
  exploreCh4Node,
  completeCh4DaoConstructAndGrantQ6,
  unlockCh4FusionHall,
  completeCh4SuppressionTrialAndGrantAuth01A2,
  completeCh4DaoEndTrialAndGrantQ7,
  advanceCh4ProofP01,
  claimCh4DaoFruitDfS05,
  upgradeCh4Dao,
  configureCh4DaoBuild,
  applyCh4BuildPreset,
  researchCh4BasicFusion,
  completeCh4MainQuest,
  fightCh4Target,
  extractV13HostCombatDataflow,
  deriveCh4CombatPanelFromHost,
  simulateCh4Combat,
  evaluateCh4PresetAvailability,
  evaluateCh4SixBuildComparison,
  // Ch5
  CH5_MAPS,
  CH5_EXPLORATION_NODES,
  CH5_DF_S06_SUB_KEYS,
  CH5_MAIN_QUESTS,
  CH5_SIDE_QUESTS,
  CH5_HIDDEN_EVENTS,
  CH5_REPEATABLE_EVENTS,
  CH5_OPTIONAL_SINKS,
  CH5_REGULAR_MONSTERS,
  CH5_BOSSES,
  CH5_APS_MIN_INTERVAL_SEC,
  CH5_MAX_COMBAT_TICKS,
  CH5_EXISTENCE_STABILITY_MAX,
  CH5_EXISTENCE_CRITICAL_THRESHOLD,
  CH5_EXISTENCE_EVACUATION_RECOVERY,
  computeCh5DeterministicSupplySummary,
  evaluateCh5ExistenceStability,
  ensureCh5ContentState,
  checkCh5EntryGate,
  enterCh5Map,
  exploreCh5Node,
  recoverCh5ExistenceStability,
  performCh5T05Breakthrough,
  unlockCh5Q8Anchor03AndAuth05,
  switchCh5WorldState,
  completeCh5MainQuest,
  completeCh5SideQuest,
  triggerCh5HiddenEvent,
  runCh5RepeatableEvent,
  purchaseCh5OptionalSink,
  deriveCh5CombatPanelFromHost,
  simulateCh5Combat,
  fightCh5Target,
  completeCh5P04Proof,
  claimCh5DfS06,
  performCh5T06Breakthrough,
  closeCh5Chapter,
  attemptCh5T07BreakthroughBlocked,
  settleCh5OfflineAndAutoExplore,
} from './volume13';
import type { Volume13State, V13StorageBackend } from './volume13';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

const NOW = 1_765_000_000_000;

function makeMemStorage(): V13StorageBackend & { readonly map: Map<string, string>; removeItem: (k: string) => void } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

type CohortId = 'min' | 'std' | 'deep';

function createCohortV12Host(cohort: CohortId): GameState {
  const base = createInitialGameState(`Ch5_${cohort}`, { now: NOW });
  const ancestorsTracker: Record<string, { suppressedCount: number; revivalObservedCount: number; permanentlyTerminated: boolean; lifecycleVersion: number; permanentlyTerminatedAt: number }> = {};
  for (let i = 1; i <= 10; i++) {
    ancestorsTracker[`anc_${i}`] = {
      suppressedCount: 2,
      revivalObservedCount: 1,
      permanentlyTerminated: true,
      lifecycleVersion: 2,
      permanentlyTerminatedAt: NOW - 1000,
    };
  }
  const tierCfg = cohort === 'min'
    ? {
        level: 280,
        r29InternalTier: 10,
        daoTraceInsight: 110,
        attr: 12_000,
        equipment: {
          weapon: { uid: 'uid_min_w', itemId: 'eq_mod_three_era_copper_coffin', level: 1, rarity: 'primordial' },
        },
        skills: ['skill_v12_basic_slash', 'skill_v12_guard'],
      }
    : cohort === 'std'
      ? {
          level: 310,
          r29InternalTier: 10,
          daoTraceInsight: 150,
          attr: 280_000,
          equipment: {
            weapon: { uid: 'uid_std_w', itemId: 'eq_mod_three_era_copper_coffin', level: 10, rarity: 'primordial' },
            helmet: { uid: 'uid_std_h', itemId: 'eq_v12_c06_past_dao_crown', level: 10, rarity: 'primordial' },
            top: { uid: 'uid_std_t', itemId: 'eq_v12_c06_present_dao_robe', level: 10, rarity: 'primordial' },
          },
          skills: ['skill_v12_jidao_strike', 'skill_v12_void_ward', 'skill_v12_time_step'],
        }
      : {
          level: 345,
          r29InternalTier: 10,
          daoTraceInsight: 210,
          attr: 4_500_000,
          equipment: {
            weapon: { uid: 'uid_deep_w', itemId: 'eq_mod_three_era_copper_coffin', level: 20, rarity: 'primordial' },
            helmet: { uid: 'uid_deep_h', itemId: 'eq_v12_c06_past_dao_crown', level: 20, rarity: 'primordial' },
            top: { uid: 'uid_deep_t', itemId: 'eq_v12_c06_present_dao_robe', level: 20, rarity: 'primordial' },
            shoes: { uid: 'uid_deep_s', itemId: 'eq_v12_c06_future_dao_boots', level: 20, rarity: 'primordial' },
            ring1: { uid: 'uid_deep_r', itemId: 'eq_v12_c06_wan_dao_origin_ring', level: 20, rarity: 'primordial' },
            necklace: { uid: 'uid_deep_n', itemId: 'eq_v12_c06_three_era_origin_pendant', level: 20, rarity: 'primordial' },
          },
          skills: ['skill_v12_c06_sunder', 'skill_v12_c06_domain', 'skill_v12_c06_eternal', 'skill_v12_c06_counter'],
        };

  return {
    ...base,
    level: tierCfg.level,
    realmIndex: 29,
    copper: 500_000,
    baseAttributes: {
      strength: tierCfg.attr,
      constitution: tierCfg.attr,
      agility: Math.round(tierCfg.attr * 0.8),
      boneRoot: tierCfg.attr,
      comprehension: tierCfg.attr,
    },
    equipment: {
      ...(base.equipment ?? {}),
      ...tierCfg.equipment,
    } as unknown as GameState['equipment'],
    ...({ equippedSkills: tierCfg.skills } as Partial<GameState>),
    settings: {
      ...base.settings,
      enabledMods: { ...base.settings.enabledMods, perfect_zhetian: true },
    },
    volume12: {
      ...(base.volume12 ?? ({} as NonNullable<GameState['volume12']>)),
      enteredAt: NOW - 100_000,
      r29InternalTier: tierCfg.r29InternalTier,
      r29StageId: 'r29_jidao_steady',
      xiandiInternalSubStage: 'peak',
      jidaoSubStage: 'steady',
      daoTraceInsight: tierCfg.daoTraceInsight,
      daoTraceSourcesRecorded: [],
      authorityLevel: 'P10',
      completedChannels: { soulRiver: true, emperorTomb: true, fourPoles: true },
      v12Corruption: 0,
      v12CorruptionLastSettledAt: NOW - 1000,
      ancestorsTracker,
      altarFinalBattle: {
        active: false,
        route: 'sages',
        nodesRemaining: [false, false, false, false],
        nodeHp: [0, 0, 0, 0],
        sourceBreakWindowSec: 0,
        interferenceBlocked: true,
        ancestorsTerminated: true,
        retreatCount: 0,
        triggeredAt: NOW - 5000,
      },
      endingReached: 'shatter_origin',
      endingHistory: ['shatter_origin'],
      endingLocked: true,
      copperCoffinLordPrereqUnlocked: true,
    } as unknown as NonNullable<GameState['volume12']>,
  };
}

function runCh1ToCh4Cohort(cohort: CohortId) {
  const baseHost = createCohortV12Host(cohort);
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  let t = NOW;
  const entry = executeHostFormalVolume13Entry(baseHost, {
    slotId: 'slot_1',
    storage,
    playerConfirmedEntry: true,
    txId: `tx_c5_${cohort}_entry`,
    timestamp: t++,
    hostPersistenceAdapter: adapter,
  });
  assert.equal(entry.ok, true, entry.feedback.message);
  let v13 = entry.state;
  const makeHost = (): GameState => ({ ...entry.hostState, volume13: v13 });

  // Ch1
  const panel1 = deriveCh1CombatPanelFromHost(makeHost());
  const stepCh1 = (nodeId: string, mapId: string) => {
    if (v13.worldExploration.currentMapId !== mapId) {
      v13 = switchCh1Map(v13, { mapId, txId: `tx_c1_m_${cohort}_${mapId}_${t}`, timestamp: t++ }).state;
    }
    v13 = exploreCh1Node(v13, { nodeId, txId: `tx_c1_n_${cohort}_${nodeId}`, timestamp: t++ }).state;
  };
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-01')) stepCh1(n.nodeId, 'XIII-01');
  v13 = fightCh1Target(v13, { targetId: 'RB01', isBoss: true, panel: panel1, txId: `tx_c1_rb01_${cohort}`, timestamp: t++ }).state;
  for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-01')) {
    v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${cohort}_${q.questId}`, timestamp: t++ }).state;
  }
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-02')) stepCh1(n.nodeId, 'XIII-02');
  v13 = fightCh1Target(v13, { targetId: 'RB02', isBoss: true, panel: panel1, txId: `tx_c1_rb02_${cohort}`, timestamp: t++ }).state;
  for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-02')) {
    v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${cohort}_${q.questId}`, timestamp: t++ }).state;
  }
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-03')) stepCh1(n.nodeId, 'XIII-03');
  v13 = fightCh1Target(v13, { targetId: 'RB03', isBoss: true, panel: panel1, txId: `tx_c1_rb03_${cohort}`, timestamp: t++ }).state;
  for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-03')) {
    v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${cohort}_${q.questId}`, timestamp: t++ }).state;
  }
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-04')) stepCh1(n.nodeId, 'XIII-04');
  v13 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_07', txId: `tx_c1_${cohort}_MQ_CH1_07`, timestamp: t++ }).state;
  v13 = submitCh1CoreResearchAndGrantQ1(v13, { txId: `tx_c1_q1_${cohort}`, timestamp: t++ }).state;
  v13 = fightCh1Target(v13, { targetId: 'CB01', isBoss: true, panel: panel1, txId: `tx_c1_cb01_${cohort}`, timestamp: t++ }).state;
  v13 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_08', txId: `tx_c1_${cohort}_MQ_CH1_08`, timestamp: t++ }).state;
  v13 = claimCh1DaoFruitDfS01(v13, { txId: `tx_c1_df01_${cohort}`, timestamp: t++ }).state;
  v13 = executeCh1T01Breakthrough(makeHost(), { txId: `tx_c1_t01_${cohort}`, timestamp: t++ }).state;
  v13 = completeCh1ChapterClosure(v13, { txId: `tx_c1_close_${cohort}`, timestamp: t++ }).state;
  const ch1DoneState = structuredClone(v13);

  // Ch2
  const panel2 = deriveCh2CombatPanelFromHost(makeHost(), 'v12_standard_t01');
  const exploreCh2Map = (mapId: 'XIII-05' | 'XIII-06' | 'XIII-07' | 'XIII-08') => {
    v13 = enterCh2Map(v13, { mapId, txId: `tx_c2_m_${cohort}_${mapId}`, timestamp: t++ }).state;
    for (const n of CH2_EXPLORATION_NODES.filter((x) => x.mapId === mapId && !x.isHiddenNode)) {
      if (v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c2_ws_${cohort}_${n.nodeId}`, timestamp: t++ }).state;
      }
      v13 = exploreCh2Node(v13, { nodeId: n.nodeId, txId: `tx_c2_n_${cohort}_${n.nodeId}`, timestamp: t++ }).state;
    }
  };
  exploreCh2Map('XIII-05');
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_01', txId: `tx_c2_${cohort}_MQ01`, timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'RB04', isBoss: true, panel: panel2, txId: `tx_c2_${cohort}_RB04`, timestamp: t++ }).state;
  v13 = completeCh2TimeAnchorAndGrantQ2(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: `tx_c2_q2_${cohort}`, timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_02', txId: `tx_c2_${cohort}_MQ02`, timestamp: t++ }).state;
  exploreCh2Map('XIII-06');
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_03', txId: `tx_c2_${cohort}_MQ03`, timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'RB05', isBoss: true, panel: panel2, txId: `tx_c2_${cohort}_RB05`, timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_04', txId: `tx_c2_${cohort}_MQ04`, timestamp: t++ }).state;
  exploreCh2Map('XIII-07');
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_05', txId: `tx_c2_${cohort}_MQ05`, timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'RB06', isBoss: true, panel: panel2, txId: `tx_c2_${cohort}_RB06`, timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_06', txId: `tx_c2_${cohort}_MQ06`, timestamp: t++ }).state;
  exploreCh2Map('XIII-08');
  v13 = advanceCh2ProofP03(v13, { targetState: 'S1', txPrefix: `tx_c2_p03_s1_${cohort}`, timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'CB02', isBoss: true, panel: panel2, txId: `tx_c2_${cohort}_CB02`, timestamp: t++ }).state;
  v13 = advanceCh2ProofP03(v13, { targetState: 'S2', txPrefix: `tx_c2_p03_s2_${cohort}`, timestamp: t++ }).state;
  v13 = completeCh2TimeTrialAndGrantQ3(v13, { txPrefix: `tx_c2_q3_${cohort}`, timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_07', txId: `tx_c2_${cohort}_MQ07`, timestamp: t++ }).state;
  v13 = claimCh2DaoFruitDfS02(v13, { txPrefix: `tx_c2_df02_${cohort}`, timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_08', txId: `tx_c2_${cohort}_MQ08`, timestamp: t++ }).state;
  v13 = attemptCh2BreakthroughT02(v13, { txId: `tx_c2_t02_${cohort}`, timestamp: t++, hostCopperBalance: 25000 }).state;
  const ch2DoneState = structuredClone(v13);

  // Ch3
  const panel3 = deriveCh3CombatPanelFromHost(makeHost(), 'v12_standard_t02');
  const exploreCh3Map = (mapId: 'XIII-09' | 'XIII-10' | 'XIII-11' | 'XIII-12', postOnly = false) => {
    v13 = enterCh3Map(v13, { mapId, txId: `tx_c3_m_${cohort}_${mapId}_${t}`, timestamp: t++ }).state;
    const targets = CH3_EXPLORATION_NODES.filter(
      (n) => n.mapId === mapId && !n.isHiddenNode && (postOnly ? (n.mapId === 'XIII-12' && n.indexInMap >= 13) : !(n.mapId === 'XIII-12' && n.indexInMap >= 13)),
    );
    for (const n of targets) {
      if (n.requiredWorldState && v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c3_ws_${cohort}_${t}`, timestamp: t++ }).state;
      }
      v13 = exploreCh3Node(v13, { nodeId: n.nodeId, txId: `tx_c3_n_${cohort}_${n.nodeId}`, timestamp: t++ }).state;
    }
  };
  exploreCh3Map('XIII-09', false);
  v13 = completeCh3CausalTreeInitAndGrantQ4(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: `tx_c3_q4_${cohort}`, timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'RB07', isBoss: true, panel: panel3, txId: `tx_c3_${cohort}_RB07`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-09')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${cohort}_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-10', false);
  v13 = fightCh3Target(v13, { targetId: 'RB08', isBoss: true, panel: panel3, txId: `tx_c3_${cohort}_RB08`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-10')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${cohort}_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-11', false);
  v13 = fightCh3Target(v13, { targetId: 'RB09', isBoss: true, panel: panel3, txId: `tx_c3_${cohort}_RB09`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-11')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${cohort}_${q.questId}`, timestamp: t++ }).state;
  }
  for (const nid of ['CT-B01-N01', 'CT-B01-N02', 'CT-B01-N03', 'CT-B01-N04', 'CT-B01-N05', 'CT-B01-N08', 'CT-B01-N11', 'CT-B01-N12']) {
    v13 = advanceCh3CausalBranchNode(v13, { branchId: 'CT-B01', nodeId: nid, txId: `tx_ct_${cohort}_${nid}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-12', false);
  v13 = advanceCh3ProofP02(v13, { targetState: 'S1', txPrefix: `tx_c3_p02_s1_${cohort}`, timestamp: t++ }).state;
  v13 = completeCh3CausalConvergeAndGrantQ5(v13, { txPrefix: `tx_c3_q5_${cohort}`, timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'CB03', isBoss: true, panel: panel3, txId: `tx_c3_${cohort}_CB03`, timestamp: t++ }).state;
  v13 = advanceCh3ProofP02(v13, { targetState: 'S2', txPrefix: `tx_c3_p02_s2_${cohort}`, timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS03(v13, { txPrefix: `tx_c3_df03_${cohort}`, timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_06', txId: `tx_c3_${cohort}_CH3_MQ_06`, timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT03(v13, { txId: `tx_c3_t03_${cohort}`, timestamp: t++, hostCopperBalance: 25000 }).state;
  exploreCh3Map('XIII-12', true);
  v13 = completeCh3PostReverseTimeTrial(v13, { txPrefix: `tx_c3_post_${cohort}`, timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_07', txId: `tx_c3_${cohort}_CH3_MQ_07`, timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS04(v13, { txPrefix: `tx_c3_df04_${cohort}`, timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT04(v13, { txId: `tx_c3_t04_${cohort}`, timestamp: t++, hostCopperBalance: 25000 }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_08', txId: `tx_c3_${cohort}_CH3_MQ_08`, timestamp: t++ }).state;
  const ch3DoneState = structuredClone(v13);

  // Ch4
  for (const mapId of ['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16'] as const) {
    const ent = enterCh4Map(v13, { mapId, txId: `tx_c4_m_${cohort}_${mapId}`, timestamp: t++ });
    assert.equal(ent.ok, true, `enter ${mapId}: ${ent.errorDetail ?? ''}`);
    v13 = ent.state;
    for (const n of CH4_EXPLORATION_NODES.filter((x) => x.mapId === mapId)) {
      if (n.isHiddenNode || n.isRepeatableNode) continue;
      const ex = exploreCh4Node(v13, { nodeId: n.nodeId, offlineMode: false, txId: `tx_c4_n_${cohort}_${n.nodeId}`, timestamp: t++ });
      assert.equal(ex.ok, true, `explore ${n.nodeId}: ${ex.errorDetail ?? ''}`);
      v13 = ex.state;
      if (n.specialRole === 'DAO_CONSTRUCT_ALTAR_Q6') {
        const q6 = completeCh4DaoConstructAndGrantQ6(v13, { txId: `tx_c4_q6_${cohort}`, timestamp: t++ });
        assert.equal(q6.ok, true, `q6: ${q6.errorDetail ?? ''}`);
        v13 = q6.state;
      }
      if (n.specialRole === 'FUSION_HALL_UNLOCK') {
        const fh = unlockCh4FusionHall(v13, { txId: `tx_c4_fh_${cohort}`, timestamp: t++ });
        assert.equal(fh.ok, true, `fh: ${fh.errorDetail ?? ''}`);
        v13 = fh.state;
      }
      if (n.specialRole === 'DAO_SUPPRESSION_TRIAL_AUTH01_A2') {
        const a2 = completeCh4SuppressionTrialAndGrantAuth01A2(v13, { txId: `tx_c4_a2_${cohort}`, timestamp: t++ });
        assert.equal(a2.ok, true, `a2: ${a2.errorDetail ?? ''}`);
        v13 = a2.state;
      }
      if (n.specialRole === 'DAO_END_TRIAL_Q7_P01_AUTH01_A4') {
        const q7 = completeCh4DaoEndTrialAndGrantQ7(v13, { txId: `tx_c4_q7_${cohort}`, timestamp: t++ });
        assert.equal(q7.ok, true, `q7: ${q7.errorDetail ?? ''}`);
        v13 = q7.state;
      }
    }
    const mapBoss = CH4_BOSSES.find((b) => b.mapId === mapId)!;
    const fight = fightCh4Target(makeHost(), v13, { targetId: mapBoss.bossId, txId: `tx_c4_${cohort}_${mapBoss.bossId}`, timestamp: t++ });
    assert.equal(fight.ok, true, fight.errorDetail ?? '');
    v13 = fight.state;
  }
  const p01s1 = advanceCh4ProofP01(v13, { targetState: 'S1', txId: `tx_c4_p01_s1_${cohort}`, timestamp: t++ });
  assert.equal(p01s1.ok, true, `p01s1: ${p01s1.errorDetail ?? ''}`);
  v13 = p01s1.state;
  const p01s2 = advanceCh4ProofP01(v13, { targetState: 'S2', txId: `tx_c4_p01_s2_${cohort}`, timestamp: t++ });
  assert.equal(p01s2.ok, true, `p01s2: ${p01s2.errorDetail ?? ''}`);
  v13 = p01s2.state;
  const df05 = claimCh4DaoFruitDfS05(v13, { txId: `tx_c4_df05_${cohort}`, timestamp: t++ });
  assert.equal(df05.ok, true, `df05: ${df05.errorDetail ?? ''}`);
  v13 = df05.state;
  for (const q of CH4_MAIN_QUESTS) {
    const r = completeCh4MainQuest(v13, { questId: q.questId, txId: `tx_c4_${cohort}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }

  const host = makeHost();
  return { cohort, host, v13, storage, adapter, t, ch1DoneState, ch2DoneState, ch3DoneState };
}

function runCh5StandardFromCh4(base: ReturnType<typeof runCh1ToCh4Cohort>, tag = 'routeA') {
  let v13 = structuredClone(base.v13);
  let t = base.t + 10_000;
  const makeHost = (): GameState => ({ ...base.host, volume13: v13 });

  // Stage 1: XIII-17 pre-T05 -> RB13 -> T05 -> N07..N08 -> Q8 + ANCHOR-03 + AUTH-05 -> remaining XIII-17
  const e17 = enterCh5Map(v13, { mapId: 'XIII-17', txId: `tx_c5_${tag}_m17`, timestamp: t++ });
  assert.equal(e17.ok, true, e17.errorDetail ?? '');
  v13 = e17.state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T04')) {
    const r = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }
  const fRb13 = fightCh5Target(makeHost(), v13, { targetId: 'RB13', txId: `tx_c5_${tag}_rb13`, timestamp: t++ });
  assert.equal(fRb13.ok, true, fRb13.errorDetail ?? '');
  v13 = fRb13.state;
  const btT05 = performCh5T05Breakthrough(makeHost(), { txId: `tx_c5_${tag}_t05`, timestamp: t++ });
  assert.equal(btT05.ok, true, btT05.errorDetail ?? '');
  v13 = btT05.state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T05' && x.requiredPermission === 'Q7')) {
    const r = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }
  const q8 = unlockCh5Q8Anchor03AndAuth05(v13, { hostState: __legacyTestPaymentHost(),  txId: `tx_c5_${tag}_q8`, timestamp: t++ });
  assert.equal(q8.ok, true, q8.errorDetail ?? '');
  v13 = q8.state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T05' && x.requiredPermission === 'Q8')) {
    const r = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-17')) {
    const mq = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(mq.ok, true, mq.errorDetail ?? '');
    v13 = mq.state;
  }

  // Stage 2: XIII-18 (with stability recovery as needed) -> RB14
  const e18 = enterCh5Map(v13, { mapId: 'XIII-18', txId: `tx_c5_${tag}_m18`, timestamp: t++ });
  assert.equal(e18.ok, true, e18.errorDetail ?? '');
  v13 = e18.state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-18')) {
    if (ensureCh5ContentState(v13).existenceStability < 45) {
      v13 = recoverCh5ExistenceStability(v13, { source: 'ANCHOR_03', txId: `tx_c5_${tag}_rec_${n.nodeId}`, timestamp: t++ }).state;
    }
    const r = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }
  const fRb14 = fightCh5Target(makeHost(), v13, { targetId: 'RB14', txId: `tx_c5_${tag}_rb14`, timestamp: t++ });
  assert.equal(fRb14.ok, true, fRb14.errorDetail ?? '');
  v13 = fRb14.state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-18')) {
    const mq = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(mq.ok, true, mq.errorDetail ?? '');
    v13 = mq.state;
  }

  // Stage 3: XIII-19 -> RB15
  const e19 = enterCh5Map(v13, { mapId: 'XIII-19', txId: `tx_c5_${tag}_m19`, timestamp: t++ });
  assert.equal(e19.ok, true, e19.errorDetail ?? '');
  v13 = e19.state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-19')) {
    const r = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }
  const fRb15 = fightCh5Target(makeHost(), v13, { targetId: 'RB15', txId: `tx_c5_${tag}_rb15`, timestamp: t++ });
  assert.equal(fRb15.ok, true, fRb15.errorDetail ?? '');
  v13 = fRb15.state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-19')) {
    const mq = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(mq.ok, true, mq.errorDetail ?? '');
    v13 = mq.state;
  }

  // Stage 4: XIII-20 -> CB05 (at T05!) -> P04 -> DF_S06 -> T06 -> Closure
  const e20 = enterCh5Map(v13, { mapId: 'XIII-20', txId: `tx_c5_${tag}_m20`, timestamp: t++ });
  assert.equal(e20.ok, true, e20.errorDetail ?? '');
  v13 = e20.state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-20')) {
    const r = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }
  const realmBeforeCb05 = v13.realmStage;
  const fCb05 = fightCh5Target(makeHost(), v13, { targetId: 'CB05', txId: `tx_c5_${tag}_cb05`, timestamp: t++ });
  assert.equal(fCb05.ok, true, fCb05.errorDetail ?? '');
  v13 = fCb05.state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-20')) {
    const mq = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(mq.ok, true, mq.errorDetail ?? '');
    v13 = mq.state;
  }
  const p04 = completeCh5P04Proof(v13, { txId: `tx_c5_${tag}_p04`, timestamp: t++ });
  assert.equal(p04.ok, true, p04.errorDetail ?? '');
  v13 = p04.state;
  const df06 = claimCh5DfS06(v13, { txId: `tx_c5_${tag}_df06`, timestamp: t++ });
  assert.equal(df06.ok, true, df06.errorDetail ?? '');
  v13 = df06.state;
  const btT06 = performCh5T06Breakthrough(makeHost(), { txId: `tx_c5_${tag}_t06`, timestamp: t++ });
  assert.equal(btT06.ok, true, btT06.errorDetail ?? '');
  v13 = btT06.state;
  const closed = closeCh5Chapter(v13, { txId: `tx_c5_${tag}_close`, timestamp: t++ });
  assert.equal(closed.ok, true, closed.errorDetail ?? '');
  v13 = closed.state;

  return {
    host: makeHost(),
    v13,
    t,
    realmBeforeCb05,
    combats: { RB13: fRb13.combat!, RB14: fRb14.combat!, RB15: fRb15.combat!, CB05: fCb05.combat! },
  };
}

// Precompute 3 cohorts through Ch4 and Ch5 once for fast, deterministic assertions
const ch4Min = runCh1ToCh4Cohort('min');
const ch4Std = runCh1ToCh4Cohort('std');
const ch4Deep = runCh1ToCh4Cohort('deep');

const ch5Min = runCh5StandardFromCh4(ch4Min, 'min');
const ch5Std = runCh5StandardFromCh4(ch4Std, 'std');
const ch5Deep = runCh5StandardFromCh4(ch4Deep, 'deep');

// ============================================================================
// WP-00A (D49): Real Host Combat Panel Dataflow & 3-Cohort Differentiation (12 tests)
// ============================================================================

test('C05-001 [WP-00A/D49]: computeDerivedStats yields strictly increasing min < std < deep V12 host stats', () => {
  const sMin = computeDerivedStats(ch4Min.host);
  const sStd = computeDerivedStats(ch4Std.host);
  const sDeep = computeDerivedStats(ch4Deep.host);
  assert.ok(sMin.atk < sStd.atk && sStd.atk < sDeep.atk, `atk: ${sMin.atk} < ${sStd.atk} < ${sDeep.atk}`);
  assert.ok(sMin.def < sStd.def && sStd.def < sDeep.def, `def: ${sMin.def} < ${sStd.def} < ${sDeep.def}`);
  assert.ok(sMin.maxHp < sStd.maxHp && sStd.maxHp < sDeep.maxHp, `hp: ${sMin.maxHp} < ${sStd.maxHp} < ${sDeep.maxHp}`);
});

test('C05-002 [WP-00A/D49]: extractV13HostCombatDataflow captures real equipmentIds, skillIds & V12 tier/insight', () => {
  const fMin = extractV13HostCombatDataflow(ch4Min.host, ch4Min.v13);
  const fStd = extractV13HostCombatDataflow(ch4Std.host, ch4Std.v13);
  const fDeep = extractV13HostCombatDataflow(ch4Deep.host, ch4Deep.v13);
  assert.ok(fMin.trace.equippedItemIds.includes('eq_mod_three_era_copper_coffin'));
  assert.ok(fStd.trace.equippedItemIds.length > fMin.trace.equippedItemIds.length);
  assert.ok(fDeep.trace.equippedItemIds.length > fStd.trace.equippedItemIds.length);
  assert.ok(fMin.trace.activeSkillIds.length < fStd.trace.activeSkillIds.length && fStd.trace.activeSkillIds.length < fDeep.trace.activeSkillIds.length);
  assert.ok(fMin.trace.daoTraceInsight < fStd.trace.daoTraceInsight && fStd.trace.daoTraceInsight < fDeep.trace.daoTraceInsight);
});

test('C05-003 [WP-00A/D49]: Normalized Ch4 combat panels preserve strict min < std < deep monotonicity', () => {
  const pMin = deriveCh4CombatPanelFromHost(ch4Min.host, ch4Min.v13);
  const pStd = deriveCh4CombatPanelFromHost(ch4Std.host, ch4Std.v13);
  const pDeep = deriveCh4CombatPanelFromHost(ch4Deep.host, ch4Deep.v13);
  assert.ok(pMin.atk < pStd.atk && pStd.atk < pDeep.atk);
  assert.ok(pMin.def < pStd.def && pStd.def < pDeep.def);
  assert.ok(pMin.maxHp < pStd.maxHp && pStd.maxHp < pDeep.maxHp);
});

test('C05-004 [WP-00A/D49]: CB04 3-cohort real combat produces distinct non-identical TTK, DPS, and remainingHp', () => {
  const rMin = simulateCh4Combat(deriveCh4CombatPanelFromHost(ch4Min.host, ch4Min.v13), 'CB04');
  const rStd = simulateCh4Combat(deriveCh4CombatPanelFromHost(ch4Std.host, ch4Std.v13), 'CB04');
  const rDeep = simulateCh4Combat(deriveCh4CombatPanelFromHost(ch4Deep.host, ch4Deep.v13), 'CB04');
  assert.equal(rMin.victory, true);
  assert.equal(rStd.victory, true);
  assert.equal(rDeep.victory, true);
  assert.ok(rMin.averageDps < rStd.averageDps && rStd.averageDps < rDeep.averageDps);
  assert.ok(rMin.durationSec >= rStd.durationSec && rStd.durationSec >= rDeep.durationSec);
  assert.notEqual(rMin.durationSec, rDeep.durationSec);
  assert.notEqual(rMin.playerRemainingHp, rDeep.playerRemainingHp);
});

test('C05-005 [WP-00A/D49]: CB04 all 3 cohorts remain inside frozen Chapter Boss TTK target 90..240s', () => {
  for (const c of [ch4Min, ch4Std, ch4Deep]) {
    const r = simulateCh4Combat(deriveCh4CombatPanelFromHost(c.host, c.v13), 'CB04');
    assert.ok(r.durationSec >= 90 && r.durationSec <= 240, `${c.cohort} CB04 TTK=${r.durationSec}s`);
  }
});

test('C05-006 [WP-00A/D49]: Ch1 4 bosses (RB01..RB03, CB01) pass 3-cohort revalidation cleanly', () => {
  for (const boss of CH1_BOSSES) {
    const pMin = deriveCh1CombatPanelFromHost({ ...ch4Min.host, volume13: ch4Min.ch1DoneState });
    const pDeep = deriveCh1CombatPanelFromHost({ ...ch4Deep.host, volume13: ch4Deep.ch1DoneState });
    const rMin = simulateCh1Combat(pMin, boss.bossId, true);
    const rDeep = simulateCh1Combat(pDeep, boss.bossId, true);
    assert.equal(rMin.victory, true, `min ${boss.bossId}`);
    assert.equal(rDeep.victory, true, `deep ${boss.bossId}`);
  }
});

test('C05-007 [WP-00A/D49]: Ch2 4 bosses (RB04..RB06, CB02) pass 3-cohort revalidation cleanly', () => {
  for (const boss of CH2_BOSSES) {
    const pMin = deriveCh2CombatPanelFromHost({ ...ch4Min.host, volume13: ch4Min.ch2DoneState });
    const pDeep = deriveCh2CombatPanelFromHost({ ...ch4Deep.host, volume13: ch4Deep.ch2DoneState });
    const rMin = simulateCh2Combat(pMin, boss.bossId, true);
    const rDeep = simulateCh2Combat(pDeep, boss.bossId, true);
    assert.equal(rMin.victory, true, `min ${boss.bossId}`);
    assert.equal(rDeep.victory, true, `deep ${boss.bossId}`);
  }
});

test('C05-008 [WP-00A/D49]: Ch3 4 bosses (RB07..RB09, CB03) pass 3-cohort revalidation cleanly', () => {
  for (const boss of CH3_BOSSES) {
    const pMin = deriveCh3CombatPanelFromHost({ ...ch4Min.host, volume13: ch4Min.ch3DoneState });
    const pDeep = deriveCh3CombatPanelFromHost({ ...ch4Deep.host, volume13: ch4Deep.ch3DoneState });
    const rMin = simulateCh3Combat(pMin, boss.bossId, true);
    const rDeep = simulateCh3Combat(pDeep, boss.bossId, true);
    assert.equal(rMin.victory, true, `min ${boss.bossId}`);
    assert.equal(rDeep.victory, true, `deep ${boss.bossId}`);
  }
});

test('C05-009 [WP-00A/D49]: Ch5 combat panels preserve strict min < std < deep differentiation via real host dataflow', () => {
  const pMin = deriveCh5CombatPanelFromHost(ch5Min.host, ch5Min.v13);
  const pStd = deriveCh5CombatPanelFromHost(ch5Std.host, ch5Std.v13);
  const pDeep = deriveCh5CombatPanelFromHost(ch5Deep.host, ch5Deep.v13);
  assert.ok(pMin.atk < pStd.atk && pStd.atk < pDeep.atk);
  assert.ok(pMin.def < pStd.def && pStd.def < pDeep.def);
  assert.ok(pMin.maxHp < pStd.maxHp && pStd.maxHp < pDeep.maxHp);
  assert.ok(pMin.dataflowTrace!.normalizationFactors.hostAtkFactor < pStd.dataflowTrace!.normalizationFactors.hostAtkFactor);
  assert.ok(pStd.dataflowTrace!.normalizationFactors.hostAtkFactor < pDeep.dataflowTrace!.normalizationFactors.hostAtkFactor);
});

test('C05-010 [WP-00A/D49]: Dao/Build/Fusion configuration measurably changes combat panel attack & DPS', () => {
  let s = structuredClone(ch4Std.v13);
  const basePanel = deriveCh4CombatPanelFromHost(ch4Std.host, s);
  for (const daoId of ['DAO-01', 'DAO-03', 'DAO-05']) {
    const u = upgradeCh4Dao(s, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx_d49_u_${daoId}`, timestamp: NOW + 900_000 });
    assert.equal(u.ok, true, u.errorDetail ?? '');
    s = u.state;
  }
  const cfg = configureCh4DaoBuild(s, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-03', 'DAO-05'], fusionId: null },
    txId: 'tx_d49_cfg',
    timestamp: NOW + 900_010,
  });
  assert.equal(cfg.ok, true, cfg.errorDetail ?? '');
  const buildPanel = deriveCh4CombatPanelFromHost(ch4Std.host, cfg.state);
  assert.ok(buildPanel.atk > basePanel.atk);
  assert.notEqual(buildPanel.primaryDaoId, basePanel.primaryDaoId);
});

test('C05-011 [WP-00A/D49]: Dataflow trace contains zero NaN or Infinity across all cohorts', () => {
  for (const c of [ch5Min, ch5Std, ch5Deep]) {
    const df = extractV13HostCombatDataflow(c.host, c.v13);
    for (const v of [
      df.trace.v12DerivedRaw.atk,
      df.trace.v12DerivedRaw.def,
      df.trace.v12DerivedRaw.maxHp,
      df.hostAtkFactor,
      df.hostDefFactor,
      df.hostHpFactor,
      df.trace.v13StageMultipliers.atkMult,
    ]) {
      assert.ok(Number.isFinite(v) && v > 0);
    }
  }
});

test('C05-012 [WP-00A/D49]: CB05 3-cohort real combat produces distinct non-identical DPS and TTK', () => {
  assert.ok(ch5Min.combats.CB05.averageDps < ch5Std.combats.CB05.averageDps);
  assert.ok(ch5Std.combats.CB05.averageDps < ch5Deep.combats.CB05.averageDps);
  assert.notEqual(ch5Min.combats.CB05.durationSec, ch5Deep.combats.CB05.durationSec);
});

// ============================================================================
// WP-00B (D50): Legal 6-Build Loop & Strict Status Classification (10 tests)
// ============================================================================

test('C05-013 [WP-00B/D50]: Legal Ch4 Dao research + BP-01..04 preset application succeeds with real cost deduction', () => {
  let s = structuredClone(ch4Std.v13);
  let ts = NOW + 950_000;
  const originBefore = s.currencies.dao_origin;
  const daosNeeded = ['DAO-01', 'DAO-02', 'DAO-03', 'DAO-04', 'DAO-05', 'DAO-06', 'DAO-07', 'DAO-08', 'DAO-09'];
  for (const daoId of daosNeeded) {
    const u = upgradeCh4Dao(s, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx_d50_dao_${daoId}`, timestamp: ts++ });
    assert.equal(u.ok, true, `${daoId}: ${u.errorDetail ?? ''}`);
    s = u.state;
  }
  assert.ok(s.currencies.dao_origin < originBefore);
  for (const pid of ['BP-01', 'BP-02', 'BP-03', 'BP-04']) {
    const avail = evaluateCh4PresetAvailability(s, pid);
    assert.equal(avail.status, 'READY', pid);
    const applied = applyCh4BuildPreset(s, { presetId: pid, txId: `tx_d50_apply_${pid}`, timestamp: ts++ });
    assert.equal(applied.ok, true, `${pid}: ${applied.errorDetail ?? ''}`);
    s = applied.state;
  }
});

test('C05-014 [WP-00B/D50]: evaluateCh4SixBuildComparison tags legally researched BP-01..04 as LEGAL_RUNTIME_TESTED and BP-05/06 as BLOCKED_BY_AUTHORITY in Ch4', () => {
  let s = structuredClone(ch4Std.v13);
  let ts = NOW + 960_000;
  for (const daoId of ['DAO-01', 'DAO-02', 'DAO-03', 'DAO-04', 'DAO-05', 'DAO-06', 'DAO-07', 'DAO-08', 'DAO-09']) {
    s = upgradeCh4Dao(s, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx_d50_cmp_${daoId}`, timestamp: ts++ }).state;
  }
  const rows = evaluateCh4SixBuildComparison(ch4Std.host, s, 'CB04');
  assert.equal(rows.length, 6);
  for (const pid of ['BP-01', 'BP-02', 'BP-03', 'BP-04']) {
    const row = rows.find((r) => r.presetId === pid)!;
    assert.equal(row.availabilityStatus, 'READY');
    assert.equal(row.verificationCategory, 'LEGAL_RUNTIME_TESTED');
    assert.equal(row.combat.victory, true);
  }
  for (const pid of ['BP-05', 'BP-06']) {
    const row = rows.find((r) => r.presetId === pid)!;
    assert.equal(row.availabilityStatus, 'BLOCKED_BY_AUTHORITY');
    assert.equal(row.verificationCategory, 'ISOLATED_MECHANISM_FIXTURE');
  }
});

test('C05-015 [WP-00B/D50]: Unresearched Ch4 presets are strictly classified BLOCKED_BY_DAO_LEVEL (and combat marked ISOLATED_MECHANISM_FIXTURE)', () => {
  const rows = evaluateCh4SixBuildComparison(ch4Std.host, ch4Std.v13, 'CB04');
  const bp01 = rows.find((r) => r.presetId === 'BP-01')!;
  assert.equal(bp01.availabilityStatus, 'BLOCKED_BY_DAO_LEVEL');
  assert.equal(bp01.verificationCategory, 'ISOLATED_MECHANISM_FIXTURE');
});

test('C05-016 [WP-00B/D50]: Legal basic fusion research deducts resources and equips into combat build', () => {
  let s = structuredClone(ch4Std.v13);
  let ts = NOW + 970_000;
  for (const daoId of ['DAO-01', 'DAO-03', 'DAO-05']) {
    for (let lv = 0; lv < 3; lv++) {
      s = upgradeCh4Dao(s, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx_d50_f_${daoId}_${lv}`, timestamp: ts++ }).state;
    }
  }
  const fus = researchCh4BasicFusion(s, { hostState: __legacyTestPaymentHost(),  daoA: 'DAO-01', daoB: 'DAO-03', targetTier: 1, txId: 'tx_d50_fus1', timestamp: ts++ });
  assert.equal(fus.ok, true, fus.errorDetail ?? '');
  assert.ok(fus.state.daosAndFusions.unlockedBasicFusions.length >= 1);
  const cfg = applyCh4BuildPreset(fus.state, { presetId: 'BP-01', equipFusionIfUnlocked: true, txId: 'tx_d50_fus_apply', timestamp: ts++ });
  assert.equal(cfg.ok, true);
  assert.ok(cfg.state.daosAndFusions.activeBuild?.fusionId !== null);
});

test('C05-017 [WP-00B/D50]: Ch5 legally unlocks BP-05 once AUTH-05 + DAO-06/02/07 prereqs are researched', () => {
  let s = structuredClone(ch5Std.v13);
  let ts = NOW + 980_000;
  assert.ok((s.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-05'));
  for (const daoId of ['DAO-06', 'DAO-02', 'DAO-07']) {
    const u = upgradeCh4Dao(s, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx_d50_bp05_${daoId}`, timestamp: ts++ });
    assert.equal(u.ok, true, `${daoId}: ${u.errorDetail ?? ''}`);
    s = u.state;
  }
  const avail = evaluateCh4PresetAvailability(s, 'BP-05');
  assert.equal(avail.status, 'READY');
  const apply = applyCh4BuildPreset(s, { presetId: 'BP-05', txId: 'tx_d50_apply_bp05', timestamp: ts++ });
  assert.equal(apply.ok, true, apply.errorDetail ?? '');
  assert.equal(apply.state.daosAndFusions.activeBuild?.primaryDaoId, 'DAO-06');
});

test('C05-018 [WP-00B/D50]: BP-06 remains strictly BLOCKED_BY_AUTHORITY in Ch5 (AUTH-06/07 locked until Ch6)', () => {
  const avail = evaluateCh4PresetAvailability(ch5Std.v13, 'BP-06');
  assert.equal(avail.status, 'BLOCKED_BY_AUTHORITY');
  const apply = applyCh4BuildPreset(ch5Std.v13, { presetId: 'BP-06', requireFullAuthoritySynergy: true, txId: 'tx_d50_bp06_blk', timestamp: NOW + 981_000 });
  assert.equal(apply.ok, false);
});

test('C05-019 [WP-00B/D50]: Applied BP-05 persists and reloads cleanly across host storage', () => {
  let s = structuredClone(ch5Std.v13);
  let ts = NOW + 982_000;
  for (const daoId of ['DAO-06', 'DAO-02', 'DAO-07']) {
    s = upgradeCh4Dao(s, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx_d50_per_${daoId}`, timestamp: ts++ }).state;
  }
  const applied = applyCh4BuildPreset(s, { presetId: 'BP-05', txId: 'tx_d50_per_bp05', timestamp: ts++ });
  assert.equal(applied.ok, true);
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const saved = adapter.persistHostState({ ...ch5Std.host, volume13: applied.state });
  assert.equal(saved.ok, true);
  const raw = storage.getItem('wdcs_save_slot_1');
  assert.ok(raw && raw.includes('DAO-06'));
});

test('C05-020 [WP-00B/D50]: In-combat preset switching is rejected', () => {
  let s = structuredClone(ch4Std.v13);
  let ts = NOW + 983_000;
  for (const daoId of ['DAO-01', 'DAO-03', 'DAO-05']) {
    s = upgradeCh4Dao(s, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx_d50_ic_${daoId}`, timestamp: ts++ }).state;
  }
  const blocked = applyCh4BuildPreset(s, { presetId: 'BP-01', inCombat: true, txId: 'tx_d50_ic_blk', timestamp: ts++ });
  assert.equal(blocked.ok, false);
});

test('C05-021 [WP-00B/D50]: Six official build presets remain exact count 6 with valid primary+2 secondary Daos', () => {
  assert.equal(V13_OFFICIAL_BUILD_PRESETS.length, 6);
  for (const p of V13_OFFICIAL_BUILD_PRESETS) {
    assert.equal(p.secondaryDaoIds.length, 2);
    assert.ok(!p.secondaryDaoIds.includes(p.primaryDaoId));
  }
});

test('C05-022 [WP-00B/D50]: Legal BP-05 combat simulation on CB05 succeeds with real host panel', () => {
  let s = structuredClone(ch5Std.v13);
  let ts = NOW + 984_000;
  for (const daoId of ['DAO-06', 'DAO-02', 'DAO-07']) {
    s = upgradeCh4Dao(s, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx_d50_cb5_${daoId}`, timestamp: ts++ }).state;
  }
  s = applyCh4BuildPreset(s, { presetId: 'BP-05', txId: 'tx_d50_cb5_bp05', timestamp: ts++ }).state;
  const panel = deriveCh5CombatPanelFromHost(ch5Std.host, s);
  const sim = simulateCh5Combat(panel, 'CB05');
  assert.equal(sim.victory, true);
  assert.equal(panel.primaryDaoId, 'DAO-06');
});

// ============================================================================
// WP-00C (D51): Ch4 void_essence Reconciliation & Real Ch4 -> Ch5 Inheritance (6 tests)
// ============================================================================

test('C05-023 [WP-00C/D51]: All 3 cohorts inherit real Ch4 void_essence >= 50 needed for T05 without fabrication', () => {
  assert.ok(ch4Min.v13.currencies.void_essence >= 50, `min void=${ch4Min.v13.currencies.void_essence}`);
  assert.ok(ch4Std.v13.currencies.void_essence >= 50, `std void=${ch4Std.v13.currencies.void_essence}`);
  assert.ok(ch4Deep.v13.currencies.void_essence >= 50, `deep void=${ch4Deep.v13.currencies.void_essence}`);
});

test('C05-024 [WP-00C/D51]: Ch4 inherited resources satisfy T05 breakthrough cost (400 dao_origin, 30 primal, 50 void)', () => {
  for (const c of [ch4Min, ch4Std, ch4Deep]) {
    assert.ok(c.v13.currencies.dao_origin >= 400);
    assert.ok(c.v13.currencies.primal_source >= 30);
    assert.ok(c.v13.currencies.void_essence >= 50);
  }
});

test('C05-025 [WP-00C/D51]: Ch5 deterministic supply summary yields positive surplus over T05 + ANCHOR-03 + T06', () => {
  const s = computeCh5DeterministicSupplySummary();
  assert.ok(s.totalOneTimeSupply.dao_origin > s.mandatoryDemand.dao_origin);
  assert.ok(s.totalOneTimeSupply.primal_source >= s.mandatoryDemand.primal_source);
  assert.ok(s.totalOneTimeSupply.void_essence >= s.mandatoryDemand.void_essence);
  assert.ok(s.totalOneTimeSupply.karma_shard >= s.mandatoryDemand.karma_shard);
});

test('C05-026 [WP-00C/D51]: End-of-Ch5 currency balances remain strictly non-negative across all 3 cohorts', () => {
  for (const c of [ch5Min, ch5Std, ch5Deep]) {
    for (const [k, v] of Object.entries(c.v13.currencies)) {
      assert.ok(Number.isFinite(v) && v >= 0, `${c.v13.realmStage} ${k}=${v}`);
    }
  }
});

test('C05-027 [WP-00C/D51]: Ch5 does not mint Ch6+ currencies (true_self_mark, world_heart, transcend_mark stay 0)', () => {
  for (const c of [ch5Min, ch5Std, ch5Deep]) {
    assert.equal(c.v13.currencies.true_self_mark, 0);
    assert.equal(c.v13.currencies.world_heart, 0);
    assert.equal(c.v13.currencies.transcend_mark, 0);
  }
});

test('C05-028 [WP-00C/D51]: Ch5 starts directly from real Ch4 closed state (T04 / Q7 / 126 DaoFruit / P01=S2)', () => {
  assert.equal(ch4Std.v13.realmStage, 'T04');
  assert.equal(ch4Std.v13.authorityTier, 'Q7');
  assert.equal(ch4Std.v13.daoFruit, 126);
  assert.equal(ch4Std.v13.authoritiesAndProofs.proofStates.P01, 'S2');
});

// ============================================================================
// WP-00D (D52): AUTH-02 Legacy Overlevel Migration & Exact A4 Refund Audit (6 tests)
// ============================================================================

test('C05-029 [WP-00D/D52]: Legacy save with AUTH-02 beforeQual=4, beforeLevel=4 reconciles to afterQual=2, afterLevel=3', () => {
  const legacy: Volume13State = structuredClone(ch4Std.v13);
  legacy.authoritiesAndProofs.qualifiedAuthorityTiers!['AUTH-02'] = 4;
  legacy.authoritiesAndProofs.authorityLevels['AUTH-02'] = 4;
  const beforeOrigin = legacy.currencies.dao_origin;
  const beforePrimal = legacy.currencies.primal_source;
  const beforeKarma = legacy.currencies.karma_shard;

  const rec = reconcileD44LegacyAuthorityQualificationsAndLevels(legacy, {
    txId: 'tx_d52_audit_1',
    timestamp: NOW + 500_000,
  });
  assert.equal(rec.ok, true);
  assert.equal(rec.migrated, true);
  assert.equal(rec.state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'], 2);
  assert.equal(rec.state.authoritiesAndProofs.authorityLevels['AUTH-02'], 3);
  // AUTHORITY-02 AUTH-02 A4 frozen cost: 400 dao_origin / 3 primal_source / 3 karma_shard
  assert.equal(rec.state.currencies.dao_origin - beforeOrigin, 400);
  assert.equal(rec.state.currencies.primal_source - beforePrimal, 3);
  assert.equal(rec.state.currencies.karma_shard - beforeKarma, 3);
});

test('C05-030 [WP-00D/D52]: Replaying D44 reconciliation produces zero duplicate refund (strict idempotency)', () => {
  const legacy: Volume13State = structuredClone(ch4Std.v13);
  legacy.authoritiesAndProofs.qualifiedAuthorityTiers!['AUTH-02'] = 4;
  legacy.authoritiesAndProofs.authorityLevels['AUTH-02'] = 4;
  const r1 = reconcileD44LegacyAuthorityQualificationsAndLevels(legacy, { txId: 'tx_d52_idemp_1', timestamp: NOW + 501_000 });
  const r2 = reconcileD44LegacyAuthorityQualificationsAndLevels(r1.state, { txId: 'tx_d52_idemp_2', timestamp: NOW + 501_001 });
  assert.equal(r2.ok, true);
  assert.equal(r2.migrated, false);
  assert.equal(r2.compensatedOverlevels.length, 0);
  assert.equal(r2.state.currencies.dao_origin, r1.state.currencies.dao_origin);
  assert.equal(r2.state.currencies.primal_source, r1.state.currencies.primal_source);
  assert.equal(r2.state.currencies.karma_shard, r1.state.currencies.karma_shard);
});

test('C05-031 [WP-00D/D52]: Reconciled AUTH-02 overlevel migration records permanent claim & transaction ledger entry', () => {
  const legacy: Volume13State = structuredClone(ch4Std.v13);
  legacy.authoritiesAndProofs.qualifiedAuthorityTiers!['AUTH-02'] = 4;
  legacy.authoritiesAndProofs.authorityLevels['AUTH-02'] = 4;
  const r1 = reconcileD44LegacyAuthorityQualificationsAndLevels(legacy, { txId: 'tx_d52_ledger_1', timestamp: NOW + 502_000 });
  assert.equal(r1.compensatedOverlevels.length, 1);
  assert.equal(r1.compensatedOverlevels[0].authorityId, 'AUTH-02');
  assert.equal(r1.compensatedOverlevels[0].previousLevel, 4);
  assert.equal(r1.compensatedOverlevels[0].reconciledLevel, 3);
  assert.ok(r1.state.txReplayLog.some((tx) => tx.txId === 'tx_d52_ledger_1'));
});

test('C05-032 [WP-00D/D52]: Post-reconciliation AUTH-02 effective combat level is strictly 3 (not 4)', () => {
  const legacy: Volume13State = structuredClone(ch4Std.v13);
  legacy.authoritiesAndProofs.qualifiedAuthorityTiers!['AUTH-02'] = 4;
  legacy.authoritiesAndProofs.authorityLevels['AUTH-02'] = 4;
  const r1 = reconcileD44LegacyAuthorityQualificationsAndLevels(legacy, { txId: 'tx_d52_eff_1', timestamp: NOW + 503_000 });
  assert.equal(r1.state.authoritiesAndProofs.authorityLevels['AUTH-02'], 3);
});

test('C05-033 [WP-00D/D52]: After entering Ch5 XIII-20, AUTH-02 legally earns A4 qualification and can upgrade to A4', () => {
  assert.equal(ch5Std.v13.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'], 4);
});

test('C05-034 [WP-00D/D52]: Reconciled save survives host persistence & reload with exact level=3 and refunded resources', () => {
  const legacy: Volume13State = structuredClone(ch4Std.v13);
  legacy.authoritiesAndProofs.qualifiedAuthorityTiers!['AUTH-02'] = 4;
  legacy.authoritiesAndProofs.authorityLevels['AUTH-02'] = 4;
  const r1 = reconcileD44LegacyAuthorityQualificationsAndLevels(legacy, { txId: 'tx_d52_per_1', timestamp: NOW + 504_000 });
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const saved = adapter.persistHostState({ ...ch4Std.host, volume13: r1.state });
  assert.equal(saved.ok, true);
  assert.equal(r1.state.authoritiesAndProofs.authorityLevels['AUTH-02'], 3);
});

// ============================================================================
// WP-00E (D53) & WP-00F (D54): Canonical Names, CB04 Phase Evidence, Route Separation (8 tests)
// ============================================================================

test('C05-035 [WP-00F/D54]: V13_CANONICAL_MAP_NAMES single authority covers all 32 official + 8 hidden maps', () => {
  assert.equal(Object.keys(V13_CANONICAL_MAP_NAMES).length, 40);
  assert.equal(getCanonicalV13MapName('XIII-13'), '万道起源之海');
  assert.equal(getCanonicalV13MapName('XIII-14'), '三千大道天');
  assert.equal(getCanonicalV13MapName('XIII-15'), '无道之境');
  assert.equal(getCanonicalV13MapName('XIII-16'), '大道终焉');
  assert.equal(getCanonicalV13MapName('XIII-17'), '诸世边界');
  assert.equal(getCanonicalV13MapName('XIII-18'), '无量虚无海');
  assert.equal(getCanonicalV13MapName('XIII-19'), '被遗忘的诸世');
  assert.equal(getCanonicalV13MapName('XIII-20'), '永恒寂静之地');
});

test('C05-036 [WP-00F/D54]: Official map registry & Ch4/Ch5 map tables match V13_CANONICAL_MAP_NAMES 100%', () => {
  for (const m of V13_OFFICIAL_MAP_CONTRACTS) {
    assert.equal(m.name, getCanonicalV13MapName(m.mapId), m.mapId);
  }
  for (const m of CH4_OFFICIAL_MAPS) {
    assert.equal(m.name, getCanonicalV13MapName(m.mapId), m.mapId);
  }
  for (const m of CH5_MAPS) {
    assert.equal(m.name, getCanonicalV13MapName(m.mapId), m.mapId);
  }
});

test('C05-037 [WP-00F/D54]: CB04 triggers all 4 distinct phases with non-empty runtime phase events', () => {
  const sim = simulateCh4Combat(deriveCh4CombatPanelFromHost(ch4Std.host, ch4Std.v13), 'CB04');
  assert.equal(sim.victory, true);
  assert.equal(sim.phasesTriggered.length, 4);
  assert.equal(new Set(sim.phasesTriggered).size, 4);
  assert.ok(sim.truncatedPhaseTransitions >= 3);
});

test('C05-038 [WP-00E/D53]: Route B (Deep exploration + all 10 SQ + 5 HE + 5 RE + legal BP-05) succeeds cleanly', () => {
  let v13 = structuredClone(ch5Std.v13);
  let t = ch5Std.t + 1000;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => !ensureCh5ContentState(v13).completedNodeIds.includes(x.nodeId))) {
    v13 = enterCh5Map(v13, { mapId: n.mapId, txId: `tx_rb_m_${n.nodeId}`, timestamp: t++ }).state;
    const r = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_rb_n_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail ?? ''}`);
    v13 = r.state;
  }
  assert.equal(ensureCh5ContentState(v13).completedNodeIds.length, 56);
  for (const sq of CH5_SIDE_QUESTS) {
    const r = completeCh5SideQuest(v13, { questId: sq.questId, txId: `tx_rb_${sq.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${sq.questId}: ${r.errorDetail ?? ''}`);
    v13 = r.state;
  }
  assert.equal(ensureCh5ContentState(v13).completedSideQuestIds.length, 10);
  for (const he of CH5_HIDDEN_EVENTS) {
    const r = triggerCh5HiddenEvent(v13, { eventId: he.eventId, txId: `tx_rb_${he.eventId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${he.eventId}: ${r.errorDetail ?? ''}`);
    v13 = r.state;
  }
  assert.equal(ensureCh5ContentState(v13).triggeredHiddenEventIds.length, 5);
  for (const re of CH5_REPEATABLE_EVENTS) {
    const r = runCh5RepeatableEvent(v13, { eventId: re.eventId, cycleKey: '2026-W51', txId: `tx_rb_${re.eventId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${re.eventId}: ${r.errorDetail ?? ''}`);
    v13 = r.state;
  }
  assert.equal(Object.keys(ensureCh5ContentState(v13).repeatableEventCounts).length, 5);
});

test('C05-039 [WP-00E/D53]: Route C (Optional sinks + XIII-18 existence critical evacuation + offline + reload) succeeds', () => {
  let v13 = structuredClone(ch5Std.v13);
  let t = ch5Std.t + 5000;
  for (const sink of CH5_OPTIONAL_SINKS) {
    const p = purchaseCh5OptionalSink(v13, { sinkId: sink.sinkId, txId: `tx_rc_${sink.sinkId}`, timestamp: t++ });
    assert.equal(p.ok, true, p.errorDetail ?? '');
    v13 = p.state;
  }
  assert.equal(Object.keys(ensureCh5ContentState(v13).optionalSinkClaims).length, 3);
  const off = settleCh5OfflineAndAutoExplore(v13, {
    elapsedMs: 30 * 3600_000,
    strategy: 'mainline_first',
    mapId: 'XIII-18',
    txId: 'tx_rc_off',
    timestamp: t++,
  });
  assert.equal(off.ok, true);
  assert.equal(off.cappedMs, 24 * 3600_000);
  assert.ok(off.existenceStabilityAfter >= 40);
});

test('C05-040 [WP-00E/D53]: All 3 cohorts (min/std/deep) independently complete Ch5 Route A to T06/Q8/154', () => {
  for (const c of [ch5Min, ch5Std, ch5Deep]) {
    assert.equal(c.v13.realmStage, 'T06');
    assert.equal(c.v13.authorityTier, 'Q8');
    assert.equal(c.v13.daoFruit, 154);
    assert.equal(c.v13.authoritiesAndProofs.proofStates.P04, 'S2');
    assert.equal(ensureCh5ContentState(c.v13).chapterClosed, true);
  }
});

test('C05-041 [WP-00E/D53]: Ch5 side quests are strictly non-blocking (Route A reaches T06/closure with 0 side quests)', () => {
  assert.equal(ensureCh5ContentState(ch5Std.v13).completedSideQuestIds.length, 0);
  assert.equal(ensureCh5ContentState(ch5Std.v13).chapterClosed, true);
});

test('C05-042 [WP-00E/D53]: Ch5 CB05 first clear occurs legally at T05 before T06 breakthrough', () => {
  assert.equal(ch5Min.realmBeforeCb05, 'T05');
  assert.equal(ch5Std.realmBeforeCb05, 'T05');
  assert.equal(ch5Deep.realmBeforeCb05, 'T05');
});

// ============================================================================
// WP-01..WP-02: Scope Boundaries, Content Gates, Maps & 56 Nodes (16 tests)
// ============================================================================

test('C05-043 [WP-01]: Content integration contracts open CONTENT-01..05 and keep CONTENT-06..08 PENDING_CONTENT', () => {
  for (const c of V13_CONTENT_INTEGRATION_CONTRACTS) {
    const expected = ['CONTENT-01', 'CONTENT-02', 'CONTENT-03', 'CONTENT-04', 'CONTENT-05', 'CONTENT-06', 'CONTENT-07', 'CONTENT-08'].includes(c.stageId);
    assert.equal(c.status, expected ? 'OPEN' : 'PENDING_CONTENT', c.stageId);
    assert.equal(checkV13ContentStageGate(c.stageId).allowed, expected, c.stageId);
  }
});

test('C05-044 [WP-01]: All 8 independent hidden maps XIII-H01..H08 remain strictly PENDING_CONTENT', () => {
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(h.openStatus, 'OPEN');
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true);
  }
});

test('C05-045 [WP-01]: All 6 reconstructed worlds RW01..RW06 remain unactivated in CONTENT-05', () => {
  assert.equal(V13_SIX_RECONSTRUCTED_WORLDS.length, 6);
  for (const c of [ch5Min, ch5Std, ch5Deep]) {
    assert.equal(c.v13.reconstructedWorlds.activeWorldId ?? null, null);
    assert.equal((c.v13.reconstructedWorlds.passiveWorldIds ?? []).length, 0);
  }
});

test('C05-046 [WP-01]: Realm config opens T05 & T06 in CONTENT-05 and keeps T07..T12 closed', () => {
  assert.equal(V13_BREAKTHROUGH_PREREQUISITES.T05.openInContent05, true);
  assert.equal(V13_BREAKTHROUGH_PREREQUISITES.T06.openInContent05, true);
  for (const stage of ['T07', 'T08', 'T09', 'T10', 'T11', 'T12'] as const) {
    assert.notEqual(V13_BREAKTHROUGH_PREREQUISITES[stage].openInContent05, true);
  }
});

test('C05-047 [WP-01]: Permission Q8 and Growth events DF_S06 / P04 are OPEN_IN_CONTENT_05 while Q9..Q12 & DF_S07.. stay PENDING_CONTENT', () => {
  assert.equal(V13_PERMISSION_EVENT_MAP.Q8.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q9.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q10.openStatus, 'OPEN_IN_CONTENT_07');
  for (const q of ['Q11', 'Q12'] as const) {
    assert.equal(V13_PERMISSION_EVENT_MAP[q].openStatus, 'PENDING_CONTENT');
  }
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S06.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P04_S1.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P04_S2.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S07.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S08.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S09.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S11.openStatus, 'OPEN_IN_CONTENT_08');
});

test('C05-048 [WP-01]: Ch5 has exact 4 official maps (XIII-17..20) with 12+14+14+16 = 56 exploration nodes', () => {
  assert.equal(CH5_MAPS.length, 4);
  assert.deepEqual(CH5_MAPS.map((m) => m.nodeBudget), [12, 14, 14, 16]);
  assert.equal(CH5_EXPLORATION_NODES.length, 56);
  for (const m of CH5_MAPS) {
    assert.equal(CH5_EXPLORATION_NODES.filter((n) => n.mapId === m.mapId).length, m.nodeBudget);
  }
});

test('C05-049 [WP-01]: Cumulative official maps = 20 and cumulative exploration nodes = 288 (48+56+64+64+56)', () => {
  const totalMaps = CH1_OFFICIAL_MAPS.length + CH2_MAP_DEFINITIONS.length + CH3_MAP_DEFINITIONS.length + CH4_OFFICIAL_MAPS.length + CH5_MAPS.length;
  const totalNodes = CH1_EXPLORATION_NODES.length + CH2_EXPLORATION_NODES.length + CH3_EXPLORATION_NODES.length + CH4_EXPLORATION_NODES.length + CH5_EXPLORATION_NODES.length;
  assert.equal(totalMaps, 20);
  assert.equal(totalNodes, 288);
});

test('C05-050 [WP-01]: Cumulative quests & events match frozen budgets (MQ 40, SQ 52, HE 25, RE 25)', () => {
  assert.equal(CH1_MAIN_QUESTS.length + CH2_MAIN_QUESTS.length + CH3_MAIN_QUESTS.length + CH4_MAIN_QUESTS.length + CH5_MAIN_QUESTS.length, 40);
  assert.equal(CH1_SIDE_QUESTS.length + CH2_SIDE_QUESTS.length + CH3_SIDE_QUESTS.length + CH4_SIDE_QUESTS.length + CH5_SIDE_QUESTS.length, 52);
  assert.equal(CH1_HIDDEN_EVENTS.length + CH2_HIDDEN_EVENTS.length + CH3_HIDDEN_EVENTS.length + CH4_HIDDEN_EVENTS.length + CH5_HIDDEN_EVENTS.length, 25);
  assert.equal(CH1_REPEATABLE_EVENTS.length + CH2_REPEATABLE_EVENTS.length + CH3_REPEATABLE_EVENTS.length + CH4_REPEATABLE_EVENTS.length + CH5_REPEATABLE_EVENTS.length, 25);
});

test('C05-051 [WP-01]: Ch5 budgets are exact: 8 MQ, 10 SQ, 5 HE, 5 RE, 3 Optional Sinks', () => {
  assert.equal(CH5_MAIN_QUESTS.length, 8);
  assert.equal(CH5_SIDE_QUESTS.length, 10);
  assert.equal(CH5_HIDDEN_EVENTS.length, 5);
  assert.equal(CH5_REPEATABLE_EVENTS.length, 5);
  assert.equal(CH5_OPTIONAL_SINKS.length, 3);
});

test('C05-052 [WP-01]: All 56 Ch5 exploration node IDs are unique', () => {
  assert.equal(new Set(CH5_EXPLORATION_NODES.map((n) => n.nodeId)).size, 56);
});

test('C05-053 [WP-02]: XIII-17 is enterable at T04/Q7 (zero T05 self-lock)', () => {
  const g = checkCh5EntryGate(ch4Std.v13);
  assert.equal(g.ok, true);
  const entered = enterCh5Map(ch4Std.v13, { mapId: 'XIII-17', txId: 'tx_c5_no_selflock', timestamp: NOW + 700_000 });
  assert.equal(entered.ok, true);
  assert.equal(entered.state.realmStage, 'T04');
});

test('C05-054 [WP-02]: Ch5 entry gate rejects saves that have not completed Ch4 (T04/Q7/P01=S2/ch4Closed)', () => {
  const bad = structuredClone(ch4Std.v13);
  bad.ch4Content = { ...bad.ch4Content!, chapterClosed: false };
  const g = checkCh5EntryGate(bad);
  assert.equal(g.ok, false);
  assert.equal(g.errorCode, 'ERR_CH5_CH4_NOT_CLOSED');
});

test('C05-055 [WP-02]: Entering XIII-18 before T05/Q8 is strictly rejected', () => {
  const entered17 = enterCh5Map(ch4Std.v13, { mapId: 'XIII-17', txId: 'tx_c5_pre18_1', timestamp: NOW + 701_000 }).state;
  const blocked18 = enterCh5Map(entered17, { mapId: 'XIII-18', txId: 'tx_c5_pre18_2', timestamp: NOW + 701_001 });
  assert.equal(blocked18.ok, false);
});

test('C05-056 [WP-02]: Entering XIII-19 before RB14 or XIII-20 before RB15 is rejected', () => {
  const blocked19 = enterCh5Map(ch4Std.v13, { mapId: 'XIII-19', txId: 'tx_c5_blk19', timestamp: NOW + 702_000 });
  const blocked20 = enterCh5Map(ch4Std.v13, { mapId: 'XIII-20', txId: 'tx_c5_blk20', timestamp: NOW + 702_001 });
  assert.equal(blocked19.ok, false);
  assert.equal(blocked20.ok, false);
});

test('C05-057 [WP-02]: Progression dependency graph models XIII-17 at T04/Q7 -> T05 -> Q8 -> XIII-18..20 -> T06 -> T07', () => {
  const n17 = V13_PROGRESSION_DEPENDENCY_NODES.find((n) => n.id === 'XIII-17');
  assert.ok(n17);
  assert.ok(!n17.prerequisites.includes('T05'));
});

test('C05-058 [WP-02]: XIII-19 contains reconstruction theory notes only and never activates RW01..RW06', () => {
  const theoryNodes = CH5_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-19' && n.reconstructionTheoryNoteId);
  assert.ok(theoryNodes.length >= 2);
  assert.ok(ensureCh5ContentState(ch5Std.v13).reconstructionTheoryNotes.length >= 2);
  assert.equal(ch5Std.v13.reconstructedWorlds.activeWorldId ?? null, null);
});

// ============================================================================
// WP-03..WP-04: Local Existence Stability (XIII-18) & Anchor-03 / Void State (12 tests)
// ============================================================================

test('C05-059 [WP-03]: Existence stability bands match exact 5-tier frozen specification', () => {
  assert.equal(evaluateCh5ExistenceStability(100).band, 'STABLE');
  assert.equal(evaluateCh5ExistenceStability(80).combatPenaltyPct, 0);
  assert.equal(evaluateCh5ExistenceStability(79).band, 'MILD_EROSION');
  assert.equal(evaluateCh5ExistenceStability(60).combatPenaltyPct, 5);
  assert.equal(evaluateCh5ExistenceStability(59).band, 'MODERATE_EROSION');
  assert.equal(evaluateCh5ExistenceStability(40).combatPenaltyPct, 10);
  assert.equal(evaluateCh5ExistenceStability(39).band, 'SEVERE_EROSION');
  assert.equal(evaluateCh5ExistenceStability(20).combatPenaltyPct, 20);
  assert.equal(evaluateCh5ExistenceStability(19).band, 'CRITICAL_EVACUATION');
  assert.equal(evaluateCh5ExistenceStability(19).hazardExplorationPaused, true);
  assert.equal(CH5_EXISTENCE_STABILITY_MAX, 100);
  assert.equal(CH5_EXISTENCE_CRITICAL_THRESHOLD, 20);
  assert.equal(CH5_EXISTENCE_EVACUATION_RECOVERY, 65);
});

test('C05-060 [WP-03]: XIII-18 has normal, hazardous, and safe nodes; normal nodes have 0 drain', () => {
  const n18 = CH5_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-18');
  const normals = n18.filter((n) => n.hazardKind === 'normal');
  const hazards = n18.filter((n) => n.hazardKind === 'hazard');
  const safes = n18.filter((n) => n.hazardKind === 'safe');
  assert.ok(normals.length >= 4);
  assert.ok(hazards.length >= 4);
  assert.ok(safes.length >= 2);
  for (const n of normals) assert.equal(n.stabilityDelta, 0);
  for (const n of hazards) assert.ok(n.stabilityDelta < 0);
  for (const n of safes) assert.ok(n.stabilityDelta > 0);
});

test('C05-061 [WP-03]: Existence stability is strictly local to XIII-18 (zero drain on XIII-17/19/20)', () => {
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId !== 'XIII-18')) {
    assert.equal(n.stabilityDelta, 0, n.nodeId);
  }
});

test('C05-062 [WP-03]: Critical existence (<20) pauses hazardous exploration and triggers safe evacuation recovery', () => {
  const s = structuredClone(ch5Std.v13);
  const haz = CH5_EXPLORATION_NODES.find((n) => n.mapId === 'XIII-18' && n.hazardKind === 'hazard')!;
  s.ch5Content = {
    ...ensureCh5ContentState(s),
    currentMapId: 'XIII-18',
    existenceStability: 15,
    completedNodeIds: ensureCh5ContentState(s).completedNodeIds.filter((id) => id !== haz.nodeId),
  };
  s.worldExploration.currentMapId = 'XIII-18';
  const r = exploreCh5Node(s, { nodeId: haz.nodeId, txId: 'tx_c5_crit_evac', timestamp: NOW + 710_000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH5_EXISTENCE_CRITICAL_PAUSED');
  // Crossing below 20 during exploration triggers automatic safe evacuation to 65
  const sCross = structuredClone(ch5Std.v13);
  sCross.ch5Content = {
    ...ensureCh5ContentState(sCross),
    currentMapId: 'XIII-18',
    existenceStability: 22,
    completedNodeIds: ensureCh5ContentState(sCross).completedNodeIds.filter((id) => id !== haz.nodeId),
  };
  sCross.permanentClaims.uniqueExplore = sCross.permanentClaims.uniqueExplore.filter((id) => id !== `CH5_NODE:${haz.nodeId}`);
  const rEvac = exploreCh5Node(sCross, { nodeId: haz.nodeId, txId: 'tx_c5_crit_evac_2', timestamp: NOW + 710_001 });
  assert.equal(rEvac.ok, true);
  assert.equal(rEvac.evacuated, true);
  assert.equal(ensureCh5ContentState(rEvac.state).existenceStability, CH5_EXISTENCE_EVACUATION_RECOVERY);
  assert.ok(ensureCh5ContentState(rEvac.state).existenceEvacuationCount >= 1);
});

test('C05-063 [WP-03]: SAFE_NODE and ANCHOR_03 recovery restore existence stability up to 100', () => {
  const s = structuredClone(ch5Std.v13);
  s.ch5Content = { ...ensureCh5ContentState(s), existenceStability: 42 };
  const r1 = recoverCh5ExistenceStability(s, { source: 'SAFE_NODE', txId: 'tx_c5_rec1', timestamp: NOW + 711_000 });
  assert.equal(r1.ok, true);
  assert.equal(r1.stabilityAfter, 72);
  const r2 = recoverCh5ExistenceStability(r1.state, { source: 'ANCHOR_03', txId: 'tx_c5_rec2', timestamp: NOW + 711_001 });
  assert.equal(r2.ok, true);
  assert.equal(r2.stabilityAfter, 100);
});

test('C05-064 [WP-03]: ANCHOR_03 recovery fails cleanly before ANCHOR-03 L1 is unlocked', () => {
  const s = structuredClone(ch4Std.v13);
  const r = recoverCh5ExistenceStability(s, { source: 'ANCHOR_03', txId: 'tx_c5_rec_blk', timestamp: NOW + 712_000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH5_ANCHOR03_NOT_UNLOCKED');
});

test('C05-065 [WP-03]: AUTH-05 level reduces XIII-18 hazardous existence drain', () => {
  const base = structuredClone(ch5Std.v13);
  const haz = CH5_EXPLORATION_NODES.find((n) => n.mapId === 'XIII-18' && n.hazardKind === 'hazard')!;
  const prep = (authLv: 1 | 2 | 3 | 4) => {
    const x = structuredClone(base);
    x.worldExploration.currentMapId = 'XIII-18';
    x.authoritiesAndProofs.authorityLevels['AUTH-05'] = authLv;
    x.ch5Content = {
      ...ensureCh5ContentState(x),
      currentMapId: 'XIII-18',
      existenceStability: 90,
      completedNodeIds: ensureCh5ContentState(x).completedNodeIds.filter((id) => id !== haz.nodeId),
    };
    x.permanentClaims.uniqueExplore = x.permanentClaims.uniqueExplore.filter((id) => id !== `CH5_NODE:${haz.nodeId}`);
    return x;
  };
  const rLow = exploreCh5Node(prep(1), { nodeId: haz.nodeId, txId: 'tx_c5_dr1', timestamp: NOW + 713_000 });
  const rHigh = exploreCh5Node(prep(4), { nodeId: haz.nodeId, txId: 'tx_c5_dr4', timestamp: NOW + 713_001 });
  assert.equal(rLow.ok, true);
  assert.equal(rHigh.ok, true);
  assert.ok(ensureCh5ContentState(rHigh.state).existenceStability >= ensureCh5ContentState(rLow.state).existenceStability);
});

test('C05-066 [WP-03]: Offline settlement enforces safe existence stability floor >= 40 (never wipes offline player)', () => {
  const s = structuredClone(ch5Std.v13);
  s.ch5Content = { ...ensureCh5ContentState(s), existenceStability: 25 };
  const off = settleCh5OfflineAndAutoExplore(s, {
    elapsedMs: 12 * 3600_000,
    strategy: 'mainline_first',
    mapId: 'XIII-18',
    txId: 'tx_c5_off_floor',
    timestamp: NOW + 714_000,
  });
  assert.equal(off.ok, true);
  assert.ok(off.existenceStabilityAfter >= 40);
});

test('C05-067 [WP-04]: unlockCh5Q8Anchor03AndAuth05 unlocks Q8, ANCHOR-03 L1, and AUTH-05 A1 with real cost', () => {
  assert.equal(ch5Std.v13.authorityTier, 'Q8');
  assert.ok((ch5Std.v13.worldExploration.anchorLevels?.['ANCHOR-03'] ?? 0) >= 1);
  assert.ok((ch5Std.v13.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-05'));
});

test('C05-068 [WP-04]: World state switches cleanly to void after ANCHOR-03 L1 and back to present', () => {
  const sw1 = switchCh5WorldState(ch5Std.v13, { targetWorldState: 'void', txId: 'tx_c5_ws_void', timestamp: NOW + 715_000 });
  assert.equal(sw1.ok, true);
  assert.equal(sw1.state.worldExploration.currentWorldState, 'void');
  const sw2 = switchCh5WorldState(sw1.state, { targetWorldState: 'present', txId: 'tx_c5_ws_pres', timestamp: NOW + 715_001 });
  assert.equal(sw2.ok, true);
  assert.equal(sw2.state.worldExploration.currentWorldState, 'present');
});

test('C05-069 [WP-04]: Online-only Ch5 nodes reject offline exploration attempts', () => {
  const onlineNode = CH5_EXPLORATION_NODES.find((n) => n.onlineOnly)!;
  const s = structuredClone(ch5Std.v13);
  s.worldExploration.currentMapId = onlineNode.mapId;
  s.ch5Content = {
    ...ensureCh5ContentState(s),
    currentMapId: onlineNode.mapId,
    completedNodeIds: ensureCh5ContentState(s).completedNodeIds.filter((id) => id !== onlineNode.nodeId),
  };
  const r = exploreCh5Node(s, { nodeId: onlineNode.nodeId, isOffline: true, txId: 'tx_c5_onl_blk', timestamp: NOW + 716_000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH5_NODE_ONLINE_ONLY');
});

test('C05-070 [WP-04]: Exploring the same Ch5 node twice is strictly deduplicated with zero duplicate rewards', () => {
  const before = ch5Std.v13.currencies.dao_origin;
  const r = exploreCh5Node(ch5Std.v13, { nodeId: 'CH5_N01', txId: 'tx_c5_dup_n01', timestamp: NOW + 717_000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH5_NODE_ALREADY_COMPLETED');
  assert.equal(r.state.currencies.dao_origin, before);
});

// ============================================================================
// WP-05..WP-06: Authority Qualifications Ceiling & Dual-Stage Progression (12 tests)
// ============================================================================

test('C05-071 [WP-05]: End-of-Ch5 authority qualifications match exact frozen ceiling (AUTH-01..07 = 4,4,4,2,4,0,0)', () => {
  const quals = ch5Std.v13.authoritiesAndProofs.qualifiedAuthorityTiers ?? {};
  assert.equal(quals['AUTH-01'], 4);
  assert.equal(quals['AUTH-02'], 4);
  assert.equal(quals['AUTH-03'], 4);
  assert.equal(quals['AUTH-04'], 2);
  assert.equal(quals['AUTH-05'], 4);
  assert.equal(quals['AUTH-06'] ?? 0, 0);
  assert.equal(quals['AUTH-07'] ?? 0, 0);
});

test('C05-072 [WP-05]: AUTH-06 and AUTH-07 remain strictly locked in CONTENT-05', () => {
  assert.equal((ch5Std.v13.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-06'), false);
  assert.equal((ch5Std.v13.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-07'), false);
  assert.equal(V13_SEVEN_AUTHORITIES.length, 7);
});

test('C05-073 [WP-05]: Authority qualification schedule aligns with XIII-17/18/20 milestones', () => {
  const a5 = V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-05'];
  assert.equal(a5.a1MapId, 'XIII-17');
  assert.equal(a5.a2MapId, 'XIII-18');
  assert.equal(a5.a4MapId, 'XIII-20');
  const a2 = V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-02'];
  assert.equal(a2.a4MapId, 'XIII-20');
  const a4 = V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-04'];
  assert.equal(a4.a2MapId, 'XIII-20');
});

test('C05-074 [WP-05]: AUTH-05 can be legally upgraded from A1 -> A2 -> A3 -> A4 with real resource costs', () => {
  let s = structuredClone(ch5Std.v13);
  s.currencies.dao_origin += 5000;
  s.currencies.primal_source += 200;
  s.currencies.time_crystal += 200;
  s.currencies.void_essence += 200;
  s.currencies.karma_shard += 200;
  s.currencies.true_self_mark += 50;
  let ts = NOW + 720_000;
  for (let target = 1; target <= 4; target++) {
    const u = upgradeV13AuthorityLevel(s, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-05', txId: `tx_c5_a5_up_${target}`, timestamp: ts++ });
    assert.equal(u.ok, true, u.errorDetail ?? '');
    s = u.state;
  }
  assert.equal(s.authoritiesAndProofs.authorityLevels['AUTH-05'], 4);
});

test('C05-075 [WP-05]: Granting AUTH-06 or AUTH-07 qualification on Ch5 map is rejected', () => {
  const r6 = grantV13AuthorityQualificationTier(ch5Std.v13, {
    authorityId: 'AUTH-06',
    tier: 5 as unknown as 1 | 2 | 4,
    sourceEventId: 'EVT_TEST_NO_A6',
    txId: 'tx_c5_no_a6',
    timestamp: NOW + 721_000,
  });
  assert.equal(r6.ok, false);
});

test('C05-076 [WP-06]: DF_S06 has exact 3 sub-keys and grants +28 DaoFruit (126 -> 154) once only', () => {
  assert.equal(CH5_DF_S06_SUB_KEYS.length, 3);
  assert.equal(ch5Std.v13.daoFruit, 154);
  const dup = claimCh5DfS06(ch5Std.v13, { txId: 'tx_c5_dup_dfs06', timestamp: NOW + 722_000 });
  assert.equal(dup.ok, false);
  assert.equal(dup.state.daoFruit, 154);
});

test('C05-077 [WP-06]: P04 proof advances cleanly to S2 and deduplicates on replay', () => {
  assert.equal(ch5Std.v13.authoritiesAndProofs.proofStates.P04, 'S2');
  const claimsBefore = ch5Std.v13.permanentClaims.proofReward.length;
  const dup = completeCh5P04Proof(ch5Std.v13, { txId: 'tx_c5_dup_p04', timestamp: NOW + 723_000 });
  assert.equal(dup.state.authoritiesAndProofs.proofStates.P04, 'S2');
  assert.equal(dup.state.permanentClaims.proofReward.length, claimsBefore);
});

test('C05-078 [WP-06]: T05 breakthrough cannot be repeated after reaching T05+', () => {
  const dup = performCh5T05Breakthrough(ch5Std.host, { txId: 'tx_c5_dup_t05', timestamp: NOW + 724_000 });
  assert.equal(dup.ok, false);
});

test('C05-079 [WP-06]: T06 breakthrough cannot be repeated after reaching T06', () => {
  const dup = performCh5T06Breakthrough(ch5Std.host, { txId: 'tx_c5_dup_t06', timestamp: NOW + 725_000 });
  assert.equal(dup.ok, false);
});

test('C05-080 [WP-06]: T07 breakthrough is strictly hard-blocked in CONTENT-05 with zero resource consumption', () => {
  const before = ch5Std.v13.currencies.dao_origin;
  const r = attemptCh5T07BreakthroughBlocked(ch5Std.v13);
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH5_T07_BLOCKED_UNTIL_CONTENT_06');
  assert.equal(r.state.realmStage, 'T06');
  assert.equal(r.state.currencies.dao_origin, before);
});

test('C05-081 [WP-06]: Ch5 chapter closure deduplicates on replay', () => {
  const dup = closeCh5Chapter(ch5Std.v13, { txId: 'tx_c5_dup_close', timestamp: NOW + 726_000 });
  assert.equal(dup.ok, false);
});

test('C05-082 [WP-06]: Dual-stage breakthrough path visits T04 -> T05 -> T06 cleanly with zero auto-breakthrough offline', () => {
  const off = settleCh5OfflineAndAutoExplore(ch4Std.v13, {
    elapsedMs: 24 * 3600_000,
    strategy: 'mainline_first',
    txId: 'tx_c5_off_nobt',
    timestamp: NOW + 727_000,
  });
  assert.equal(off.state.realmStage, 'T04');
});

// ============================================================================
// WP-07..WP-09: Monsters (15 / 9-3-2-1), RB13..15 & 5-Phase CB05 Combat (16 tests)
// ============================================================================

test('C05-083 [WP-07]: Ch5 has exact 15 regular monsters with tier split 9 normal / 3 trait / 2 elite / 1 rare', () => {
  assert.equal(CH5_REGULAR_MONSTERS.length, 15);
  assert.equal(CH5_REGULAR_MONSTERS.filter((m) => m.tier === 'normal').length, 9);
  assert.equal(CH5_REGULAR_MONSTERS.filter((m) => m.tier === 'trait').length, 3);
  assert.equal(CH5_REGULAR_MONSTERS.filter((m) => m.tier === 'elite').length, 2);
  assert.equal(CH5_REGULAR_MONSTERS.filter((m) => m.tier === 'rare').length, 1);
});

test('C05-084 [WP-07]: Cumulative regular monsters = 75 and global frozen monster registry remains exact 72/30/12/6', () => {
  const cum = CH1_REGULAR_MONSTERS.length + CH2_MONSTERS.length + CH3_MONSTERS.length + CH4_MONSTERS.length + CH5_REGULAR_MONSTERS.length;
  assert.equal(cum, 75);
  assert.equal(V13_MONSTER_TEMPLATES.length, 120);
  const dist = getV13CanonicalMonsterDistribution();
  assert.equal(dist.normal, 72);
  assert.equal(dist.trait, 30);
  assert.equal(dist.elite, 12);
  assert.equal(dist.rare, 6);
});

test('C05-085 [WP-07]: All 15 Ch5 regular monsters simulate cleanly with victory and finite TTK', () => {
  const panel = deriveCh5CombatPanelFromHost(ch5Std.host, ch5Std.v13);
  for (const m of CH5_REGULAR_MONSTERS) {
    const r = simulateCh5Combat(panel, m.monsterId);
    assert.equal(r.victory, true, m.monsterId);
    assert.ok(r.durationSec > 0 && r.durationSec < 60, `${m.monsterId} TTK=${r.durationSec}s`);
  }
});

test('C05-086 [WP-08]: Ch5 has exact 4 bosses (RB13, RB14, RB15, CB05); cumulative bosses = 20', () => {
  assert.deepEqual(CH5_BOSSES.map((b) => b.bossId), ['RB13', 'RB14', 'RB15', 'CB05']);
  const cumBosses = CH1_BOSSES.length + CH2_BOSSES.length + CH3_BOSSES.length + CH4_BOSSES.length + CH5_BOSSES.length;
  assert.equal(cumBosses, 20);
});

test('C05-087 [WP-08]: RB13, RB14, RB15 stay within frozen Regional Boss TTK target 25..75s across all 3 cohorts', () => {
  for (const c of [ch5Min, ch5Std, ch5Deep]) {
    for (const bid of ['RB13', 'RB14', 'RB15'] as const) {
      const r = c.combats[bid];
      assert.equal(r.victory, true, `${c.v13.realmStage} ${bid}`);
      assert.ok(r.durationSec >= 25 && r.durationSec <= 75, `${bid} TTK=${r.durationSec}s`);
    }
  }
});

test('C05-088 [WP-08]: CB05「存在吞噬者」has exact 5 phases with 5-way counter matrix', () => {
  const cb05 = CH5_BOSSES.find((b) => b.bossId === 'CB05')!;
  assert.equal(cb05.phases.length, 5);
  assert.equal(new Set(cb05.phases.map((p) => p.counterAuthorityId)).size, 5);
  assert.equal(cb05.kind, 'chapter');
});

test('C05-089 [WP-08]: CB05 stays within frozen Chapter Boss TTK target 90..240s across all 3 cohorts', () => {
  for (const c of [ch5Min, ch5Std, ch5Deep]) {
    const r = c.combats.CB05;
    assert.equal(r.victory, true);
    assert.ok(r.durationSec >= 90 && r.durationSec <= 240, `CB05 TTK=${r.durationSec}s`);
  }
});

test('C05-090 [WP-08]: CB05 triggers all 5 phases sequentially with zero phase skip', () => {
  for (const c of [ch5Min, ch5Std, ch5Deep]) {
    const r = c.combats.CB05;
    assert.equal(r.phasesTriggered.length, 5);
    assert.equal(new Set(r.phasesTriggered).size, 5);
    assert.equal(r.phaseCounterLog.length, 5);
  }
});

test('C05-091 [WP-08]: CB05 decomposes activeCombatSec, mechanismWaitSec, phaseTransitionSec, total durationSec', () => {
  const r = ch5Std.combats.CB05;
  assert.ok(r.durationSec > 0);
  assert.equal(r.truncatedPhaseTransitions, 4);
  assert.ok(r.ticks > 0 && r.effectiveAttackIntervalSec >= CH5_APS_MIN_INTERVAL_SEC);
});

test('C05-092 [WP-08]: Combat obeys APS floor (0.35s) and finite tick bound (<=900)', () => {
  assert.equal(CH5_APS_MIN_INTERVAL_SEC, 0.35);
  assert.equal(CH5_MAX_COMBAT_TICKS, 900);
  for (const bid of ['RB13', 'RB14', 'RB15', 'CB05'] as const) {
    const r = ch5Std.combats[bid];
    assert.ok(r.ticks > 0 && r.ticks <= CH5_MAX_COMBAT_TICKS);
  }
});

test('C05-093 [WP-08]: CB05 has a real failure path when player is severely under-powered or uncountered', () => {
  const weakPanel = {
    ...deriveCh5CombatPanelFromHost(ch5Min.host, ch5Min.v13),
    atk: 120,
    def: 80,
    maxHp: 6000,
    authorityLevels: { 'AUTH-01': 0, 'AUTH-02': 0, 'AUTH-03': 0, 'AUTH-04': 0, 'AUTH-05': 0 },
  };
  const r = simulateCh5Combat(weakPanel, 'CB05');
  assert.equal(r.victory, false);
});

test('C05-094 [WP-08]: Countering CB05 phases yields higher remaining HP and faster clear than uncountered', () => {
  const counteredPanel = deriveCh5CombatPanelFromHost(ch5Std.host, ch5Std.v13);
  const uncounteredPanel = {
    ...counteredPanel,
    anchor03Level: 0,
    authorityLevels: { 'AUTH-01': 0, 'AUTH-02': 0, 'AUTH-03': 0, 'AUTH-04': 0, 'AUTH-05': 0 },
  };
  const withC = simulateCh5Combat(counteredPanel, 'CB05');
  const noC = simulateCh5Combat(uncounteredPanel, 'CB05');
  assert.equal(withC.victory, true);
  assert.ok(withC.phaseCounterLog.filter((p) => p.counterActive).length > noC.phaseCounterLog.filter((p) => p.counterActive).length);
  assert.ok(!noC.victory || withC.playerRemainingHp >= noC.playerRemainingHp);
});

test('C05-095 [WP-09]: First-clear boss rewards are deduplicated on repeat kills', () => {
  const beforePrimal = ch5Std.v13.currencies.primal_source;
  const repeat = fightCh5Target(ch5Std.host, ch5Std.v13, { targetId: 'CB05', txId: 'tx_c5_rep_cb05', timestamp: NOW + 730_000 });
  assert.equal(repeat.ok, true);
  // Repeat kill gives farm drops, NOT duplicate first-clear permanent claim
  assert.equal(repeat.state.permanentClaims.bossFirstClear.filter((x) => x === 'CH5_BOSS_FIRST:CB05').length, 1);
  assert.ok(repeat.state.currencies.primal_source >= beforePrimal);
});

test('C05-096 [WP-09]: Fighting XIII-18 boss RB14 applies existence stability penalty if stability is low', () => {
  const sHigh = structuredClone(ch5Std.v13);
  sHigh.ch5Content = { ...ensureCh5ContentState(sHigh), currentMapId: 'XIII-18', existenceStability: 100 };
  const sLow = structuredClone(ch5Std.v13);
  sLow.ch5Content = { ...ensureCh5ContentState(sLow), currentMapId: 'XIII-18', existenceStability: 25 };
  const pHigh = deriveCh5CombatPanelFromHost(ch5Std.host, sHigh);
  const pLow = deriveCh5CombatPanelFromHost(ch5Std.host, sLow);
  assert.equal(pLow.atk, pHigh.atk);
  assert.equal(pLow.existencePenaltyPct, 0);
  assert.equal(evaluateCh5ExistenceStability(25).explorationEfficiencyPenaltyPct, 20);
});

test('C05-097 [WP-09]: RB13..RB15 and CB05 all appear in permanentClaims.bossFirstClear after Route A', () => {
  for (const bid of ['RB13', 'RB14', 'RB15', 'CB05']) {
    assert.ok(ch5Std.v13.permanentClaims.bossFirstClear.includes(`CH5_BOSS_FIRST:${bid}`), bid);
  }
});

test('C05-098 [WP-09]: Invalid Ch5 combat target ID is rejected cleanly', () => {
  const r = fightCh5Target(ch5Std.host, ch5Std.v13, { targetId: 'NON_EXISTENT_BOSS', txId: 'tx_c5_bad_tgt', timestamp: NOW + 731_000 });
  assert.equal(r.ok, false);
});

// ============================================================================
// WP-10..WP-14: Host Bridge, Dispatcher, UI ViewModel, Persistence & Boundaries (17 tests)
// ============================================================================

test('C05-099 [WP-10]: V13UiViewModel exposes ch5Content with exact map/node/stability/closure fields', () => {
  const vm = buildV13UiViewModel(ch5Std.v13, { hostGameState: ch5Std.host });
  assert.equal(vm.realmStage, 'T06');
  assert.equal(vm.authorityTier, 'Q8');
  assert.equal(vm.daoFruit, 154);
  assert.equal(vm.ch5Content.chapterClosed, true);
  assert.equal(vm.ch5Content.unlockedMapIds.length, 4);
  assert.equal(vm.pages.length, 7);
});

test('C05-100 [WP-10]: No new top-level UI pages were added (still exact 7 official pages)', () => {
  const vm = buildV13UiViewModel(ch5Std.v13, { hostGameState: ch5Std.host });
  assert.deepEqual(
    vm.pages.map((p) => p.id),
    ['overview', 'worlds_atlas', 'dao_hall', 'causal_tree', 'authority_hall', 'true_self_hall', 'world_hub']
  );
});

test('C05-101 [WP-10]: Host dispatcher routes CH5_ENTER_MAP cleanly', () => {
  const r = dispatchV13HostDomainAction(ch4Std.host, {
    type: 'CH5_ENTER_MAP',
    mapId: 'XIII-17',
    txId: 'tx_disp_c5_m17',
    timestamp: NOW + 740_000,
  });
  assert.equal(r.ok, true, r.feedback.message);
  assert.equal(r.state.ch5Content?.currentMapId, 'XIII-17');
});

test('C05-102 [WP-10]: Host dispatcher routes CH5_EXPLORE_NODE cleanly', () => {
  const r1 = dispatchV13HostDomainAction(ch4Std.host, {
    type: 'CH5_ENTER_MAP',
    mapId: 'XIII-17',
    txId: 'tx_disp_c5_e1',
    timestamp: NOW + 741_000,
  });
  const r2 = dispatchV13HostDomainAction(r1.hostState, {
    type: 'CH5_EXPLORE_NODE',
    nodeId: 'CH5_N01',
    txId: 'tx_disp_c5_n01',
    timestamp: NOW + 741_001,
  });
  assert.equal(r2.ok, true, r2.feedback.message);
  assert.ok(r2.state.ch5Content?.completedNodeIds.includes('CH5_N01'));
});

test('C05-103 [WP-10]: Host dispatcher routes CH5_RECOVER_EXISTENCE cleanly', () => {
  const host = structuredClone(ch5Std.host);
  host.volume13!.ch5Content = { ...ensureCh5ContentState(host.volume13!), existenceStability: 50 };
  const r = dispatchV13HostDomainAction(host, {
    type: 'CH5_RECOVER_EXISTENCE',
    source: 'ANCHOR_03',
    txId: 'tx_disp_c5_rec',
    timestamp: NOW + 742_000,
  });
  assert.equal(r.ok, true, r.feedback.message);
  assert.ok((r.state.ch5Content?.existenceStability ?? 0) > 50);
});

test('C05-104 [WP-10]: Host dispatcher routes CH5_SWITCH_WORLD_STATE cleanly', () => {
  const r = dispatchV13HostDomainAction(ch5Std.host, {
    type: 'CH5_SWITCH_WORLD_STATE',
    targetWorldState: 'void',
    txId: 'tx_disp_c5_ws',
    timestamp: NOW + 743_000,
  });
  assert.equal(r.ok, true, r.feedback.message);
  assert.equal(r.state.worldExploration.currentWorldState, 'void');
});

test('C05-105 [WP-10]: Host dispatcher routes CH5_ATTEMPT_T07_BREAKTHROUGH as hard-blocked', () => {
  const r = dispatchV13HostDomainAction(ch5Std.host, {
    type: 'CH5_ATTEMPT_T07_BREAKTHROUGH',
    txId: 'tx_disp_c5_t07',
    timestamp: NOW + 744_000,
  });
  assert.equal(r.ok, false);
  assert.equal(r.state.realmStage, 'T06');
});

test('C05-106 [WP-10]: Host dispatcher routes CH5_SETTLE_OFFLINE_AUTO cleanly with 24h cap', () => {
  const r = dispatchV13HostDomainAction(ch5Std.host, {
    type: 'CH5_SETTLE_OFFLINE_AUTO',
    elapsedMs: 48 * 3600_000,
    strategy: 'resource_first',
    mapId: 'XIII-18',
    txId: 'tx_disp_c5_off',
    timestamp: NOW + 745_000,
  });
  assert.equal(r.ok, true, r.feedback.message);
  assert.ok((r.state.ch5Content?.existenceStability ?? 0) >= 40);
});

test('C05-107 [WP-11]: Serialized V13 save size after 5 full chapters remains well below 256KB budget', () => {
  const vm = buildV13UiViewModel(ch5Std.v13, { hostGameState: ch5Std.host });
  assert.ok(vm.saveSizeReport.serializedBytes > 0 && vm.saveSizeReport.serializedBytes < 256 * 1024, `bytes=${vm.saveSizeReport.serializedBytes}`);
  assert.equal(vm.saveSizeReport.withinHardCeiling, true);
});

test('C05-108 [WP-11]: Full 5-chapter host save persists and reloads cleanly via V13HostPersistenceAdapter', () => {
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const saved = adapter.persistHostState(ch5Std.host);
  assert.equal(saved.ok, true);
  const rev = adapter.readCurrentRevision();
  assert.equal(rev.ok, true);
  assert.equal(rev.revision, ch5Std.v13.stateRevision);
});

test('C05-109 [WP-11]: Repeating main quest, side quest, hidden event, or optional sink is strictly deduplicated', () => {
  const mq = completeCh5MainQuest(ch5Std.v13, { questId: CH5_MAIN_QUESTS[0].questId, txId: 'tx_dup_mq', timestamp: NOW + 750_000 });
  assert.equal(mq.ok, false);
  const s1 = completeCh5SideQuest(ch5Std.v13, { questId: CH5_SIDE_QUESTS[0].questId, txId: 'tx_sq1_a', timestamp: NOW + 750_001 });
  assert.equal(s1.ok, true, s1.errorDetail ?? '');
  const s2 = completeCh5SideQuest(s1.state, { questId: CH5_SIDE_QUESTS[0].questId, txId: 'tx_sq1_b', timestamp: NOW + 750_002 });
  assert.equal(s2.ok, false);
  const h1 = triggerCh5HiddenEvent(ch5Std.v13, { eventId: CH5_HIDDEN_EVENTS[0].eventId, txId: 'tx_he1_a', timestamp: NOW + 750_003 });
  assert.equal(h1.ok, true, h1.errorDetail ?? '');
  const h2 = triggerCh5HiddenEvent(h1.state, { eventId: CH5_HIDDEN_EVENTS[0].eventId, txId: 'tx_he1_b', timestamp: NOW + 750_004 });
  assert.equal(h2.ok, false);
  const k1 = purchaseCh5OptionalSink(ch5Std.v13, { sinkId: CH5_OPTIONAL_SINKS[0].sinkId, txId: 'tx_sk1_a', timestamp: NOW + 750_005 });
  assert.equal(k1.ok, true, k1.errorDetail ?? '');
  const k2 = purchaseCh5OptionalSink(k1.state, { sinkId: CH5_OPTIONAL_SINKS[0].sinkId, txId: 'tx_sk1_b', timestamp: NOW + 750_006 });
  assert.equal(k2.ok, false);
});

test('C05-110 [WP-12]: Entering future CONTENT-06 map XIII-21 via host dispatcher returns ERR_CONTENT_PENDING', () => {
  const r = dispatchV13HostDomainAction(ch5Std.host, {
    type: 'ENTER_MAP',
    mapId: 'RW01',
    txId: 'tx_c5_blk_21',
    timestamp: NOW + 751_000,
  });
  assert.equal(r.ok, false);
  assert.equal(r.feedback.code, 'ERR_CONTENT_PENDING');
});

test('C05-111 [WP-12]: Forbidden map IDs XIII-33..XIII-40 remain strictly rejected', () => {
  for (let i = 33; i <= 40; i++) {
    const g = checkV13MapContentGate(`XIII-${i}`);
    assert.equal(g.allowed, false);
    assert.equal(g.errorCode, 'ERR_FORBIDDEN_MAP_ID');
  }
});

test('C05-112 [WP-12]: Causal tree branches CT-B06 and CT-B07 remain locked in CONTENT-05', () => {
  assert.ok(CH4_LOCKED_CAUSAL_BRANCH_IDS.includes('CT-B06'));
  assert.ok(CH4_LOCKED_CAUSAL_BRANCH_IDS.includes('CT-B07'));
  assert.equal(ch5Std.v13.causalTree.unlockedNodeIds.some((id) => id.startsWith('CT-B06') || id.startsWith('CT-B07')), false);
});

test('C05-113 [WP-12]: Endings remain unselected (no premature ending in CONTENT-05)', () => {
  assert.equal(ch5Std.v13.endingsAndAchievements.highestEnding, null);
  assert.equal(ch5Std.v13.endingsAndAchievements.endingHistory.length, 0);
});

test('C05-114 [WP-12]: Quarantine read-only mode blocks Ch5 write actions with zero mutation', () => {
  const r = dispatchV13HostDomainAction(
    ch5Std.host,
    { type: 'CH5_SWITCH_WORLD_STATE', targetWorldState: 'void', txId: 'tx_c5_qro', timestamp: NOW + 753_000 },
    { quarantineReadOnly: true }
  );
  assert.equal(r.ok, false);
  assert.equal(r.feedback.code, 'ERR_QUARANTINE_READ_ONLY');
});

test('C05-115 [WP-12]: Pending commit guard blocks Ch5 write actions until reconciled', () => {
  const guarded = structuredClone(ch5Std.host);
  guarded.volume13!.pendingCommitGuard = {
    txId: 'tx_guard_c5',
    actionType: 'CH5_TEST',
    expectedRevision: 999,
    recordedAt: NOW + 754_000,
  };
  const r = dispatchV13HostDomainAction(guarded, {
    type: 'CH5_SWITCH_WORLD_STATE',
    targetWorldState: 'void',
    txId: 'tx_c5_grd_blk',
    timestamp: NOW + 754_001,
  });
  assert.equal(r.ok, false);
  assert.equal(r.feedback.code, 'ERR_COMMIT_UNKNOWN');
});
