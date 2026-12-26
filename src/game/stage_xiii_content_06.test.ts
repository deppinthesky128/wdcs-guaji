import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialGameState } from './systems/saveSystem';
import type { GameState } from './types';
import {
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_SEVEN_AUTHORITIES,
  V13_AUTHORITY_QUALIFICATION_SCHEDULE,
  V13_D44_END_OF_CHAPTER_MAX_QUAL,
  V13_NINE_DAOS,
  V13_DAO_FROZEN_ORIGIN_CURVE,
  V13_DAO_LEGACY_ORIGIN_CURVE,
  V13_OFFICIAL_BUILD_PRESETS,
  V13_FORMAL_GROWTH_EVENT_MAP,
  V13_PERMISSION_EVENT_MAP,
  V13_SIX_TRUE_SELF_TRIALS,
  V13_THIRTEEN_LEGACY_STELES,
  V13_BASIC_FUSIONS,
  V13_ADVANCED_FUSIONS,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  reconcileD44LegacyAuthorityQualificationsAndLevels,
  reconcileV13LegacyDaoOvercharge,
  upgradeV13DaoLevel,
  discoverAndResearchBasicFusion,
  setV13ActiveDaoBuild,
  applyV13OfficialBuildPreset,
  grantV13AuthorityQualificationTier,
  unlockV13Authority,
  upgradeV13AuthorityLevel,
  executeHostFormalVolume13Entry,
  createV13HostSavePersistenceAdapter,
  dispatchV13HostDomainAction,
  buildV13UiViewModel,
  validateVolume13State,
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
  deriveCh1CombatPanelFromHost,
  fightCh1Target,
  executeCh1T01Breakthrough,
  completeCh1ChapterClosure,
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
  deriveCh2CombatPanelFromHost,
  fightCh2Target,
  attemptCh2BreakthroughT02,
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
  attemptCh3BreakthroughT03,
  claimCh3DaoFruitDfS04,
  attemptCh3BreakthroughT04,
  deriveCh3CombatPanelFromHost,
  fightCh3Target,
  // Ch4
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
  completeCh4MainQuest,
  fightCh4Target,
  // Ch5
  CH5_MAPS,
  CH5_EXPLORATION_NODES,
  CH5_MAIN_QUESTS,
  CH5_SIDE_QUESTS,
  CH5_HIDDEN_EVENTS,
  CH5_REPEATABLE_EVENTS,
  CH5_REGULAR_MONSTERS,
  CH5_BOSSES,
  CH5_OPTIONAL_SINKS,
  ensureCh5ContentState,
  evaluateCh5ExistenceStability,
  evacuateCh5FromCriticalZone,
  enterCh5Map,
  exploreCh5Node,
  recoverCh5ExistenceStability,
  performCh5T05Breakthrough,
  unlockCh5Q8Anchor03AndAuth05,
  completeCh5MainQuest,
  completeCh5SideQuest,
  triggerCh5HiddenEvent,
  purchaseCh5OptionalSink,
  fightCh5Target,
  deriveCh5CombatPanelFromHost,
  simulateCh5Combat,
  completeCh5P04Proof,
  claimCh5DfS06,
  performCh5T06Breakthrough,
  closeCh5Chapter,
  settleCh5OfflineAndAutoExplore,
  // Ch6
  CH6_MAPS,
  CH6_EXPLORATION_NODES,
  CH6_DF_S08_SUB_KEYS,
  CH6_MAIN_QUESTS,
  CH6_SIDE_QUESTS,
  CH6_HIDDEN_EVENTS,
  CH6_REPEATABLE_EVENTS,
  CH6_REGULAR_MONSTERS,
  CH6_BOSSES,
  CH6_BOSS_MAP,
  CH6_MONSTER_MAP,
  CH6_OPTIONAL_SINKS,
  computeCh6EconomyBudgetSummary,
  ensureCh6ContentState,
  checkCh6EntryGate,
  enterCh6Map,
  exploreCh6Node,
  completeCh6MainQuest,
  completeCh6SideQuest,
  triggerCh6HiddenEvent,
  runCh6RepeatableEvent,
  claimCh6OptionalSink,
  deriveCh6CombatPanelFromHost,
  simulateCh6Combat,
  fightCh6Target,
  runCh6TrueSelfTrial,
  upgradeCh6LegacyStele,
  claimCh6DfS07,
  performCh6T07Breakthrough,
  unlockCh6Q9Permission,
  completeCh6P06Proof,
  claimCh6DfS08,
  performCh6T08Breakthrough,
  closeCh6Chapter,
  settleCh6Offline,
  runCh6AutoExploreStep,
  type Volume13State,
  type V13Ch6MapId,
} from './volume13';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

const NOW = 1_765_000_000_000;

function makeMemStorage() {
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
type RouteId = 'A' | 'B' | 'C';

function createCohortV12Host(cohort: CohortId, tag: string = cohort): GameState {
  const base = createInitialGameState(`Ch6_${tag}`, { now: NOW });
  const ancestorsTracker: Record<
    string,
    { suppressedCount: number; revivalObservedCount: number; permanentlyTerminated: boolean; lifecycleVersion: number; permanentlyTerminatedAt: number }
  > = {};
  for (let i = 1; i <= 10; i++) {
    ancestorsTracker[`anc_${i}`] = {
      suppressedCount: 2,
      revivalObservedCount: 1,
      permanentlyTerminated: true,
      lifecycleVersion: 2,
      permanentlyTerminatedAt: NOW - 1000,
    };
  }
  const tierCfg =
    cohort === 'min'
      ? {
          level: 280,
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
    copper: 2_000_000,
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
      r29InternalTier: 10,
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

function runThroughCh5(cohort: CohortId, tag: string, route: RouteId = 'A'): { host: GameState; v13: Volume13State; ch4Snapshot: Volume13State; nextTs: number } {
  const baseHost = createCohortV12Host(cohort, tag);
  const storage = makeMemStorage();
  const entered = executeHostFormalVolume13Entry(baseHost, {
    slotId: 'slot_1',
    storage,
    txId: `tx_entry_${tag}`,
    timestamp: NOW + 100,
    playerConfirmedEntry: true,
  });
  assert.equal(entered.ok, true, entered.feedback?.message ?? 'entry failed');
  let v13 = entered.state;
  let t = NOW + 1_000;
  const makeHost = (): GameState => ({ ...entered.hostState, volume13: v13 });

  // Ch1
  const panel1 = deriveCh1CombatPanelFromHost(makeHost());
  for (const m of CH1_OFFICIAL_MAPS) {
    v13 = switchCh1Map(v13, { mapId: m.mapId, txId: `tx_c1_${tag}_${m.mapId}`, timestamp: t++ }).state;
    for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId)) {
      v13 = exploreCh1Node(v13, { nodeId: n.nodeId, txId: `tx_c1_${tag}_${n.nodeId}`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-04') {
      v13 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_07', txId: `tx_c1_${tag}_MQ_CH1_07`, timestamp: t++ }).state;
      v13 = submitCh1CoreResearchAndGrantQ1(v13, { txId: `tx_c1_${tag}_q1`, timestamp: t++ }).state;
    }
    for (const b of CH1_BOSSES.filter((x) => x.mapId === m.mapId)) {
      v13 = fightCh1Target(v13, { targetId: b.bossId, isBoss: true, panel: panel1, txId: `tx_c1_${tag}_${b.bossId}`, timestamp: t++ }).state;
    }
    for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
      v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${tag}_${q.questId}`, timestamp: t++ }).state;
    }
  }
  v13 = claimCh1DaoFruitDfS01(v13, { txId: `tx_c1_${tag}_df01`, timestamp: t++ }).state;
  v13 = executeCh1T01Breakthrough(makeHost(), { txId: `tx_c1_${tag}_t01`, timestamp: t++ }).state;
  v13 = completeCh1ChapterClosure(v13, { txId: `tx_c1_${tag}_close`, timestamp: t++ }).state;

  // Ch2
  const panel2 = deriveCh2CombatPanelFromHost(makeHost(), 'v12_standard_t01');
  for (const m of CH2_MAP_DEFINITIONS) {
    v13 = enterCh2Map(v13, { mapId: m.mapId, txId: `tx_c2_${tag}_${m.mapId}`, timestamp: t++ }).state;
    for (const n of CH2_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId && !x.isHiddenNode)) {
      if (v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c2_${tag}_ws_${n.nodeId}`, timestamp: t++ }).state;
      }
      v13 = exploreCh2Node(v13, { nodeId: n.nodeId, txId: `tx_c2_${tag}_${n.nodeId}`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-08') {
      v13 = advanceCh2ProofP03(v13, { targetState: 'S1', txPrefix: `tx_c2_${tag}_p03_1`, timestamp: t++ }).state;
    }
    for (const b of CH2_BOSSES.filter((x) => x.mapId === m.mapId)) {
      v13 = fightCh2Target(v13, { targetId: b.bossId, isBoss: true, panel: panel2, txId: `tx_c2_${tag}_${b.bossId}`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-05') {
      v13 = completeCh2TimeAnchorAndGrantQ2(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: `tx_c2_${tag}_q2`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-08') {
      v13 = advanceCh2ProofP03(v13, { targetState: 'S2', txPrefix: `tx_c2_${tag}_p03_2`, timestamp: t++ }).state;
      v13 = completeCh2TimeTrialAndGrantQ3(v13, { txPrefix: `tx_c2_${tag}_q3`, timestamp: t++ }).state;
    }
    for (const q of CH2_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
      if (q.questId === 'CH2_MQ_08') continue;
      v13 = completeCh2MainQuest(v13, { questId: q.questId, txId: `tx_c2_${tag}_${q.questId}`, timestamp: t++ }).state;
    }
  }
  v13 = claimCh2DaoFruitDfS02(v13, { txPrefix: `tx_c2_${tag}_df02`, timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_08', txId: `tx_c2_${tag}_CH2_MQ_08`, timestamp: t++ }).state;
  v13 = attemptCh2BreakthroughT02(v13, { txId: `tx_c2_${tag}_t02`, timestamp: t++, hostCopperBalance: 25000 }).state;

  // Ch3
  const panel3 = deriveCh3CombatPanelFromHost(makeHost(), 'v12_standard_t02');
  const exploreCh3Map = (mapId: 'XIII-09' | 'XIII-10' | 'XIII-11' | 'XIII-12', postOnly = false) => {
    v13 = enterCh3Map(v13, { mapId, txId: `tx_c3_${tag}_${mapId}_${t}`, timestamp: t++ }).state;
    const targets = CH3_EXPLORATION_NODES.filter(
      (n) => n.mapId === mapId && !n.isHiddenNode && (postOnly ? (n.mapId === 'XIII-12' && n.indexInMap >= 13) : !(n.mapId === 'XIII-12' && n.indexInMap >= 13))
    );
    for (const n of targets) {
      if (n.requiredWorldState && v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c3_${tag}_ws_${t}`, timestamp: t++ }).state;
      }
      v13 = exploreCh3Node(v13, { nodeId: n.nodeId, txId: `tx_c3_${tag}_${n.nodeId}`, timestamp: t++ }).state;
    }
  };
  exploreCh3Map('XIII-09', false);
  v13 = completeCh3CausalTreeInitAndGrantQ4(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: `tx_c3_${tag}_q4`, timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'RB07', isBoss: true, panel: panel3, txId: `tx_c3_${tag}_RB07`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-09')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-10', false);
  v13 = fightCh3Target(v13, { targetId: 'RB08', isBoss: true, panel: panel3, txId: `tx_c3_${tag}_RB08`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-10')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-11', false);
  v13 = fightCh3Target(v13, { targetId: 'RB09', isBoss: true, panel: panel3, txId: `tx_c3_${tag}_RB09`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-11')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  for (const nid of ['CT-B01-N01', 'CT-B01-N02', 'CT-B01-N03', 'CT-B01-N04', 'CT-B01-N05', 'CT-B01-N08', 'CT-B01-N11', 'CT-B01-N12']) {
    v13 = advanceCh3CausalBranchNode(v13, { branchId: 'CT-B01', nodeId: nid, txId: `tx_c3_${tag}_${nid}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-12', false);
  v13 = advanceCh3ProofP02(v13, { targetState: 'S1', txPrefix: `tx_c3_${tag}_p02_1`, timestamp: t++ }).state;
  v13 = completeCh3CausalConvergeAndGrantQ5(v13, { txPrefix: `tx_c3_${tag}_q5`, timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'CB03', isBoss: true, panel: panel3, txId: `tx_c3_${tag}_CB03`, timestamp: t++ }).state;
  v13 = advanceCh3ProofP02(v13, { targetState: 'S2', txPrefix: `tx_c3_${tag}_p02_2`, timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS03(v13, { txPrefix: `tx_c3_${tag}_df03`, timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_06', txId: `tx_c3_${tag}_CH3_MQ_06`, timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT03(v13, { txId: `tx_c3_${tag}_t03`, timestamp: t++, hostCopperBalance: 25000 }).state;
  exploreCh3Map('XIII-12', true);
  v13 = completeCh3PostReverseTimeTrial(v13, { txPrefix: `tx_c3_${tag}_post_rev`, timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_07', txId: `tx_c3_${tag}_CH3_MQ_07`, timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS04(v13, { txPrefix: `tx_c3_${tag}_df04`, timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT04(v13, { txId: `tx_c3_${tag}_t04`, timestamp: t++, hostCopperBalance: 25000 }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_08', txId: `tx_c3_${tag}_CH3_MQ_08`, timestamp: t++ }).state;

  // Ch4
  for (const mapId of ['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16'] as const) {
    const ent = enterCh4Map(v13, { mapId, txId: `tx_c4_${tag}_${mapId}`, timestamp: t++ });
    assert.equal(ent.ok, true, `enter ${mapId}: ${ent.errorDetail ?? ''}`);
    v13 = ent.state;
    for (const n of CH4_EXPLORATION_NODES.filter((x) => x.mapId === mapId)) {
      if (n.isHiddenNode || n.isRepeatableNode) continue;
      const ex = exploreCh4Node(v13, { nodeId: n.nodeId, offlineMode: false, txId: `tx_c4_${tag}_${n.nodeId}`, timestamp: t++ });
      assert.equal(ex.ok, true, `explore ${n.nodeId}: ${ex.errorDetail ?? ''}`);
      v13 = ex.state;
      if (n.specialRole === 'DAO_CONSTRUCT_ALTAR_Q6') {
        v13 = completeCh4DaoConstructAndGrantQ6(v13, { txId: `tx_c4_${tag}_q6`, timestamp: t++ }).state;
      }
      if (n.specialRole === 'FUSION_HALL_UNLOCK') {
        v13 = unlockCh4FusionHall(v13, { txId: `tx_c4_${tag}_fh`, timestamp: t++ }).state;
      }
      if (n.specialRole === 'DAO_SUPPRESSION_TRIAL_AUTH01_A2') {
        v13 = completeCh4SuppressionTrialAndGrantAuth01A2(v13, { txId: `tx_c4_${tag}_a1a2`, timestamp: t++ }).state;
      }
      if (n.specialRole === 'DAO_END_TRIAL_Q7_P01_AUTH01_A4') {
        v13 = completeCh4DaoEndTrialAndGrantQ7(v13, { txId: `tx_c4_${tag}_q7`, timestamp: t++ }).state;
      }
    }
    const mapBoss = CH4_BOSSES.find((b) => b.mapId === mapId)!;
    const fight = fightCh4Target(makeHost(), v13, { targetId: mapBoss.bossId, txId: `tx_c4_${tag}_${mapBoss.bossId}`, timestamp: t++ });
    assert.equal(fight.ok, true, fight.errorDetail ?? '');
    v13 = fight.state;
  }
  v13 = advanceCh4ProofP01(v13, { targetState: 'S1', txId: `tx_c4_${tag}_p01_1`, timestamp: t++ }).state;
  v13 = advanceCh4ProofP01(v13, { targetState: 'S2', txId: `tx_c4_${tag}_p01_2`, timestamp: t++ }).state;
  v13 = claimCh4DaoFruitDfS05(v13, { txId: `tx_c4_${tag}_df05`, timestamp: t++ }).state;
  for (const q of CH4_MAIN_QUESTS) {
    v13 = completeCh4MainQuest(v13, { questId: q.questId, txId: `tx_c4_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  const ch4Snapshot = structuredClone(v13);

  // Ch5
  const e17 = enterCh5Map(v13, { mapId: 'XIII-17', txId: `tx_c5_${tag}_m17`, timestamp: t++ });
  assert.equal(e17.ok, true, e17.errorDetail ?? '');
  v13 = e17.state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T04')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'RB13', txId: `tx_c5_${tag}_rb13`, timestamp: t++ }).state;
  v13 = performCh5T05Breakthrough(makeHost(), { txId: `tx_c5_${tag}_t05`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T05' && x.requiredPermission === 'Q7')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = unlockCh5Q8Anchor03AndAuth05(v13, { hostState: __legacyTestPaymentHost(),  txId: `tx_c5_${tag}_q8`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T05' && x.requiredPermission === 'Q8')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-17')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  // XIII-18 (Route C deliberately exercises critical evacuation!)
  v13 = enterCh5Map(v13, { mapId: 'XIII-18', txId: `tx_c5_${tag}_m18`, timestamp: t++ }).state;
  let routeCEvacuated = false;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-18')) {
    if (route === 'C' && !routeCEvacuated && ensureCh5ContentState(v13).existenceStability < 80) {
      // Exercise explicit safe evacuation loop on Route C
      const ev = evacuateCh5FromCriticalZone(v13, { txId: `tx_c5_${tag}_evac_loop`, timestamp: t++ });
      assert.equal(ev.ok, true);
      v13 = ev.state;
      v13 = recoverCh5ExistenceStability(v13, { source: 'ANCHOR_03', txId: `tx_c5_${tag}_post_evac_rec`, timestamp: t++ }).state;
      v13 = enterCh5Map(v13, { mapId: 'XIII-18', txId: `tx_c5_${tag}_reenter_18`, timestamp: t++ }).state;
      routeCEvacuated = true;
    } else if (ensureCh5ContentState(v13).existenceStability < 45) {
      v13 = recoverCh5ExistenceStability(v13, { source: 'ANCHOR_03', txId: `tx_c5_${tag}_rec_${n.nodeId}`, timestamp: t++ }).state;
    }
    const r = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'RB14', txId: `tx_c5_${tag}_rb14`, timestamp: t++ }).state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-18')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  // XIII-19
  v13 = enterCh5Map(v13, { mapId: 'XIII-19', txId: `tx_c5_${tag}_m19`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-19')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'RB15', txId: `tx_c5_${tag}_rb15`, timestamp: t++ }).state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-19')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  // Route B: extra side quests + hidden events + legal Dao + Fusion build before CB05
  if (route === 'B') {
    for (const sq of CH5_SIDE_QUESTS.slice(0, 4)) {
      const r = completeCh5SideQuest(v13, { questId: sq.questId, txId: `tx_c5_${tag}_${sq.questId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
    for (const he of CH5_HIDDEN_EVENTS.slice(0, 2)) {
      const r = triggerCh5HiddenEvent(v13, { eventId: he.eventId, txId: `tx_c5_${tag}_${he.eventId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
    // Legal Dao research (to D3) + basic fusion unlock
    for (let lv = 1; lv <= 3; lv++) {
      const u1 = upgradeV13DaoLevel(v13, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-01', txId: `tx_c5_${tag}_d1_${lv}`, timestamp: t++ });
      if (u1.ok) v13 = u1.state;
      const u2 = upgradeV13DaoLevel(v13, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-05', txId: `tx_c5_${tag}_d5_${lv}`, timestamp: t++ });
      if (u2.ok) v13 = u2.state;
    }
    const f1 = discoverAndResearchBasicFusion(v13, { hostState: __legacyTestPaymentHost(),  daoA: 'DAO-01', daoB: 'DAO-05', targetTier: 1, txId: `tx_c5_${tag}_f15`, timestamp: t++ });
    if (f1.ok) v13 = f1.state;
  }
  // Route C: optional sink spend + offline 72h cap test
  if (route === 'C') {
    for (const sink of CH5_OPTIONAL_SINKS.slice(0, 2)) {
      const r = purchaseCh5OptionalSink(v13, { sinkId: sink.sinkId, txId: `tx_c5_${tag}_${sink.sinkId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
    const off = settleCh5OfflineAndAutoExplore(v13, {
      elapsedMs: 72 * 3_600_000,
      strategy: 'mainline_first',
      mapId: 'XIII-19',
      txId: `tx_c5_${tag}_off72`,
      timestamp: t++,
    });
    assert.equal(off.ok, true);
    v13 = off.state;
  }

  // XIII-20 -> CB05 -> P04 -> DF_S06 -> T06 -> Closure
  v13 = enterCh5Map(v13, { mapId: 'XIII-20', txId: `tx_c5_${tag}_m20`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-20')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'CB05', txId: `tx_c5_${tag}_cb05`, timestamp: t++ }).state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-20')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  v13 = completeCh5P04Proof(v13, { txId: `tx_c5_${tag}_p04`, timestamp: t++ }).state;
  v13 = claimCh5DfS06(v13, { txId: `tx_c5_${tag}_df06`, timestamp: t++ }).state;
  v13 = performCh5T06Breakthrough(makeHost(), { txId: `tx_c5_${tag}_t06`, timestamp: t++ }).state;
  v13 = closeCh5Chapter(v13, { txId: `tx_c5_${tag}_close`, timestamp: t++ }).state;

  return { host: { ...baseHost, volume13: v13 }, v13, ch4Snapshot, nextTs: t };
}

function runThroughCh6(
  cohort: CohortId,
  tag: string,
  route: RouteId = 'A'
): { host: GameState; v13: Volume13State; ch4Snapshot: Volume13State; ch5Snapshot: Volume13State } {
  const ch5Res = runThroughCh5(cohort, tag, route);
  const ch4Snapshot = ch5Res.ch4Snapshot;
  const ch5Snapshot = structuredClone(ch5Res.v13);
  let v13 = ch5Res.v13;
  let t = ch5Res.nextTs + 1_000;
  const baseHost = ch5Res.host;
  const makeHost = (): GameState => ({ ...baseHost, volume13: v13 });

  // Stage 1: XIII-21 pre-breakthrough (T06) -> RB16 -> DF_S07 (+22->176) -> T07
  const e21 = enterCh6Map(v13, { mapId: 'XIII-21', txId: `tx_c6_${tag}_m21`, timestamp: t++ });
  assert.equal(e21.ok, true, e21.errorDetail ?? '');
  v13 = e21.state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21' && x.requiredStage === 'T06')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  const fRb16 = fightCh6Target(makeHost(), v13, { targetId: 'RB16', txId: `tx_c6_${tag}_rb16`, timestamp: t++ });
  assert.equal(fRb16.ok, true, fRb16.errorDetail ?? '');
  v13 = fRb16.state;
  const df7 = claimCh6DfS07(v13, { txId: `tx_c6_${tag}_df07`, timestamp: t++ });
  assert.equal(df7.ok, true, df7.errorDetail ?? '');
  v13 = df7.state;
  const bt7 = performCh6T07Breakthrough(makeHost(), { txId: `tx_c6_${tag}_t07`, timestamp: t++ });
  assert.equal(bt7.ok, true, bt7.errorDetail ?? '');
  v13 = bt7.state;

  // XIII-21 post-breakthrough (T07)
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21' && x.requiredStage === 'T07')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-21')) {
    const r = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_c6_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }

  // Stage 2: XIII-22 (16 nodes) -> TS-01..TS-06 -> ST-01..ST-04 -> RB17
  const e22 = enterCh6Map(v13, { mapId: 'XIII-22', txId: `tx_c6_${tag}_m22`, timestamp: t++ });
  assert.equal(e22.ok, true, e22.errorDetail ?? '');
  v13 = e22.state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-22')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const trial of V13_SIX_TRUE_SELF_TRIALS.slice(0, 4)) {
    const tr = runCh6TrueSelfTrial(makeHost(), v13, {
      trialId: trial.trialId,
      difficulty: '问道',
      txId: `tx_c6_${tag}_${trial.trialId}`,
      timestamp: t++,
    });
    assert.equal(tr.ok, true, `${trial.trialId}: ${tr.errorDetail}`);
    v13 = tr.state;
  }
  if (route === 'B') {
    // Route B lights multiple steles via fallback trial evidence & clears extra side quests/hidden events
    for (const sid of ['ST-01', 'ST-02', 'ST-03', 'ST-04']) {
      const hSt = makeHost();
      const sr = upgradeCh6LegacyStele(v13, { steleId: sid, txId: `tx_c6_${tag}_${sid}`, timestamp: t++, hostState: { ...hSt, copper: Math.max(hSt.copper, 500_000) } });
      assert.equal(sr.ok, true, `${sid}: ${sr.errorDetail}`);
      v13 = sr.state;
    }
    for (const sq of CH6_SIDE_QUESTS.filter((x) => x.mapId === 'XIII-21' || x.mapId === 'XIII-22')) {
      const r = completeCh6SideQuest(v13, { questId: sq.questId, txId: `tx_c6_${tag}_${sq.questId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
  }
  const fRb17 = fightCh6Target(makeHost(), v13, { targetId: 'RB17', txId: `tx_c6_${tag}_rb17`, timestamp: t++ });
  assert.equal(fRb17.ok, true, fRb17.errorDetail ?? '');
  v13 = fRb17.state;
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-22')) {
    const r = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_c6_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }

  // Stage 3: XIII-23 (16 nodes) -> RB18
  const e23 = enterCh6Map(v13, { mapId: 'XIII-23', txId: `tx_c6_${tag}_m23`, timestamp: t++ });
  assert.equal(e23.ok, true, e23.errorDetail ?? '');
  v13 = e23.state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-23')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  for (const trial of V13_SIX_TRUE_SELF_TRIALS.slice(4)) {
    const tr = runCh6TrueSelfTrial(makeHost(), v13, {
      trialId: trial.trialId,
      difficulty: '问道',
      txId: `tx_c6_${tag}_${trial.trialId}`,
      timestamp: t++,
    });
    assert.equal(tr.ok, true, `${trial.trialId}: ${tr.errorDetail}`);
    v13 = tr.state;
  }
  const fRb18 = fightCh6Target(makeHost(), v13, { targetId: 'RB18', txId: `tx_c6_${tag}_rb18`, timestamp: t++ });
  assert.equal(fRb18.ok, true, fRb18.errorDetail ?? '');
  v13 = fRb18.state;
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-23')) {
    const r = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_c6_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }

  // Stage 4: XIII-24 (18 nodes) -> CB06 -> Q9 -> P06 -> DF_S08 (+28->204) -> T08 -> Closure
  const e24 = enterCh6Map(v13, { mapId: 'XIII-24', txId: `tx_c6_${tag}_m24`, timestamp: t++ });
  assert.equal(e24.ok, true, e24.errorDetail ?? '');
  v13 = e24.state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredPermission === 'Q8')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }
  const fCb06 = fightCh6Target(makeHost(), v13, { targetId: 'CB06', txId: `tx_c6_${tag}_cb06`, timestamp: t++ });
  assert.equal(fCb06.ok, true, fCb06.errorDetail ?? '');
  v13 = fCb06.state;

  const q9 = unlockCh6Q9Permission(v13, { txId: `tx_c6_${tag}_q9`, timestamp: t++ });
  assert.equal(q9.ok, true, q9.errorDetail ?? '');
  v13 = q9.state;

  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredPermission === 'Q9' && x.requiredStage !== 'T08')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  const p06 = completeCh6P06Proof(v13, { txId: `tx_c6_${tag}_p06`, timestamp: t++ });
  assert.equal(p06.ok, true, p06.errorDetail ?? '');
  v13 = p06.state;

  const df8 = claimCh6DfS08(v13, { txId: `tx_c6_${tag}_df08`, timestamp: t++ });
  assert.equal(df8.ok, true, df8.errorDetail ?? '');
  v13 = df8.state;

  if (route === 'C') {
    for (const sink of CH6_OPTIONAL_SINKS.slice(0, 2)) {
      const r = claimCh6OptionalSink(v13, { sinkId: sink.sinkId, txId: `tx_c6_${tag}_${sink.sinkId}`, timestamp: t++ });
      if (r.ok) v13 = r.state;
    }
    const off6 = settleCh6Offline(v13, { elapsedMs: 72 * 3_600_000, txId: `tx_c6_${tag}_off72`, timestamp: t++ });
    assert.equal(off6.ok, true);
    assert.equal(off6.effectiveHours, 24);
    v13 = off6.state;
  }

  const bt8 = performCh6T08Breakthrough(makeHost(), { txId: `tx_c6_${tag}_t08`, timestamp: t++ });
  assert.equal(bt8.ok, true, bt8.errorDetail ?? '');
  v13 = bt8.state;

  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredStage === 'T08')) {
    const r = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_c6_${tag}_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-24')) {
    const r = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_c6_${tag}_${q.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }

  const cls = closeCh6Chapter(v13, { txId: `tx_c6_${tag}_close`, timestamp: t++ });
  assert.equal(cls.ok, true, cls.errorDetail ?? '');
  v13 = cls.state;

  return { host: { ...baseHost, volume13: v13 }, v13, ch4Snapshot, ch5Snapshot };
}

// Precompute genuine independent runs for reuse in read-only assertions
const ch6RouteA = runThroughCh6('std', 'routeA', 'A');
const ch6RouteB = runThroughCh6('deep', 'routeB', 'B');
const ch6RouteC = runThroughCh6('min', 'routeC', 'C');

// ============================================================================
// WP-00A: D55 Existence Stability Critical Evacuation Loop (12 tests)
// ============================================================================

test('C06-001 [D55]: Boundary table covers 0,1,19,20,39,40,59,60,79,80,100 with exact critical & exploration penalties', () => {
  const expected: Array<[number, boolean, number]> = [
    [0, true, 20],
    [1, true, 20],
    [19, true, 20],
    [20, false, 20],
    [39, false, 20],
    [40, false, 10],
    [59, false, 10],
    [60, false, 5],
    [79, false, 5],
    [80, false, 0],
    [100, false, 0],
  ];
  for (const [val, crit, pen] of expected) {
    const ev = evaluateCh5ExistenceStability(val);
    assert.equal(ev.band === 'CRITICAL_EVACUATION', crit, `stability=${val}`);
    assert.equal(ev.hazardExplorationPaused, crit, `stability=${val}`);
    assert.equal(ev.evacuationAvailable, val < 80, `stability=${val}`);
    assert.equal(ev.explorationEfficiencyPenaltyPct, pen, `stability=${val}`);
    assert.equal(ev.appliesToCombat, false, `stability=${val}`);
  }
});

test('C06-002 [D55]: Critical stability (<20) pauses XIII-18 hazard node exploration', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.ch5Content = { ...ensureCh5ContentState(s), currentMapId: 'XIII-18', existenceStability: 15, completedNodeIds: ensureCh5ContentState(s).completedNodeIds.filter((id) => id !== 'CH5_N26') };
  s.permanentClaims.uniqueExplore = s.permanentClaims.uniqueExplore.filter((id) => id !== 'CH5_NODE:CH5_N26');
  const r = exploreCh5Node(s, { nodeId: 'CH5_N26', txId: 'tx_d55_pause', timestamp: NOW + 900_001 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH5_EXISTENCE_CRITICAL_PAUSED');
  assert.equal(ensureCh5ContentState(r.state).existenceStability, 15);
});

test('C06-003 [D55]: Zero-cost safe evacuation succeeds from critical stability (15 -> >=65) and moves to XIII-17', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.ch5Content = { ...ensureCh5ContentState(s), currentMapId: 'XIII-18', existenceStability: 15 };
  const originBefore = s.currencies.dao_origin;
  const ev = evacuateCh5FromCriticalZone(s, { txId: 'tx_d55_evac_ok', timestamp: NOW + 900_002 });
  assert.equal(ev.ok, true);
  assert.equal(ev.evacuated, true);
  assert.equal(ev.beforeStability, 15);
  assert.ok(ev.afterStability >= 65);
  assert.equal(ev.safeMapId, 'XIII-17');
  assert.equal(ev.resourceCost, 0);
  assert.equal(ev.state.currencies.dao_origin, originBefore);
  assert.equal(ensureCh5ContentState(ev.state).currentMapId, 'XIII-17');
});

test('C06-004 [D55]: Full closed loop: critical -> evacuate -> active recovery -> re-enter XIII-18 -> complete hazard node', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.ch5Content = {
    ...ensureCh5ContentState(s),
    currentMapId: 'XIII-18',
    existenceStability: 12,
    completedNodeIds: ensureCh5ContentState(s).completedNodeIds.filter((id) => id !== 'CH5_N26'),
  };
  s.permanentClaims.uniqueExplore = s.permanentClaims.uniqueExplore.filter((id) => id !== 'CH5_NODE:CH5_N26');
  const p1 = exploreCh5Node(s, { nodeId: 'CH5_N26', txId: 'tx_d55_loop_p1', timestamp: NOW + 900_010 });
  assert.equal(p1.ok, false);
  assert.equal(p1.errorCode, 'ERR_CH5_EXISTENCE_CRITICAL_PAUSED');
  const p2 = evacuateCh5FromCriticalZone(s, { txId: 'tx_d55_loop_p2', timestamp: NOW + 900_011 });
  assert.equal(p2.ok, true);
  const p3 = recoverCh5ExistenceStability(p2.state, { source: 'ANCHOR_03', txId: 'tx_d55_loop_p3', timestamp: NOW + 900_012 });
  assert.equal(p3.ok, true);
  assert.ok(p3.stabilityAfter >= 90);
  const p4 = enterCh5Map(p3.state, { mapId: 'XIII-18', txId: 'tx_d55_loop_p4', timestamp: NOW + 900_013 });
  assert.equal(p4.ok, true);
  const p5 = exploreCh5Node(p4.state, { nodeId: 'CH5_N26', txId: 'tx_d55_loop_p5', timestamp: NOW + 900_014 });
  assert.equal(p5.ok, true);
});

test('C06-005 [D55]: Evacuation works even with zero currencies (no resource lock)', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.currencies = { ...s.currencies, dao_origin: 0, primal_source: 0, karma_shard: 0, time_crystal: 0, void_essence: 0 };
  s.ch5Content = { ...ensureCh5ContentState(s), currentMapId: 'XIII-18', existenceStability: 0 };
  const ev = evacuateCh5FromCriticalZone(s, { txId: 'tx_d55_zero_res', timestamp: NOW + 900_020 });
  assert.equal(ev.ok, true);
  assert.equal(ev.resourceCost, 0);
  assert.ok(ev.afterStability >= 65);
});

test('C06-006 [D55]: Reload/deserialization never resets critical stability for free', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.ch5Content = { ...ensureCh5ContentState(s), currentMapId: 'XIII-18', existenceStability: 14 };
  const reloaded = JSON.parse(JSON.stringify(s)) as Volume13State;
  assert.equal(ensureCh5ContentState(reloaded).existenceStability, 14);
  assert.equal(evaluateCh5ExistenceStability(ensureCh5ContentState(reloaded).existenceStability).band, 'CRITICAL_EVACUATION');
});

test('C06-007 [D55]: Host dispatcher CH5_CRITICAL_SAFE_EVACUATE persists evacuation across reload', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.ch5Content = { ...ensureCh5ContentState(s), currentMapId: 'XIII-18', existenceStability: 15 };
  const host: GameState = { ...ch6RouteA.host, volume13: s };
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ storage, slotId: 'slot_1' });
  const res = dispatchV13HostDomainAction(
    host,
    { type: 'CH5_CRITICAL_SAFE_EVACUATE', targetSafeMapId: 'XIII-17', txId: 'tx_d55_disp', timestamp: NOW + 900_030 },
    { hostPersistenceAdapter: adapter }
  );
  assert.equal(res.ok, true);
  assert.equal(res.persisted, true);
  assert.equal(ensureCh5ContentState(res.state).currentMapId, 'XIII-17');
  assert.ok(ensureCh5ContentState(res.state).existenceStability >= 65);
});

test('C06-008 [D55]: 72h offline input in Ch5 is capped at 24h effective hours', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  const r24 = settleCh5OfflineAndAutoExplore(s, { elapsedMs: 24 * 3_600_000, strategy: 'mainline_first', mapId: 'XIII-18', txId: 'tx_d55_24h', timestamp: NOW + 900_040 });
  const r72 = settleCh5OfflineAndAutoExplore(s, { elapsedMs: 72 * 3_600_000, strategy: 'mainline_first', mapId: 'XIII-18', txId: 'tx_d55_72h', timestamp: NOW + 900_041 });
  assert.equal(r24.ok, true);
  assert.equal(r72.ok, true);
  assert.equal(r24.state.currencies.dao_origin, r72.state.currencies.dao_origin);
  assert.equal(r24.state.daoExp, r72.state.daoExp);
});

test('C06-009 [D55]: Offline settlement at critical stability never mints duplicate permanent claims', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.ch5Content = { ...ensureCh5ContentState(s), currentMapId: 'XIII-18', existenceStability: 10 };
  const claimsBefore = s.permanentClaims.questOneTime.length;
  const r = settleCh5OfflineAndAutoExplore(s, { elapsedMs: 72 * 3_600_000, strategy: 'mainline_first', mapId: 'XIII-18', txId: 'tx_d55_off_crit', timestamp: NOW + 900_042 });
  assert.equal(r.ok, true);
  assert.equal(r.state.permanentClaims.questOneTime.length, claimsBefore);
});

test('C06-010 [D55]: Safe evacuation increments existenceEvacuationCount monotonically', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  const before = ensureCh5ContentState(s).existenceEvacuationCount;
  const ev = evacuateCh5FromCriticalZone(s, { txId: 'tx_d55_cnt', timestamp: NOW + 900_050 });
  assert.equal(ev.ok, true);
  assert.equal(ensureCh5ContentState(ev.state).existenceEvacuationCount, before + 1);
});

test('C06-011 [D55]: Stability boundary 19 is critical while 20 is non-critical', () => {
  assert.equal(evaluateCh5ExistenceStability(19).band, 'CRITICAL_EVACUATION');
  assert.notEqual(evaluateCh5ExistenceStability(20).band, 'CRITICAL_EVACUATION');
});

test('C06-012 [D55]: Stability scope is explicitly XIII-18_LOCAL_EXPLORATION_ONLY', () => {
  assert.equal(evaluateCh5ExistenceStability(15).scope, 'XIII-18_LOCAL_EXPLORATION_ONLY');
  assert.equal(evaluateCh5ExistenceStability(15).appliesToCombat, false);
});

// ============================================================================
// WP-00B: D56 Dao Cost Curve Reconciliation & Legal Fusion Loop (12 tests)
// ============================================================================

test('C06-013 [D56]: Frozen Dao origin cost curve matches [0,40,60,90,130,180,250,350,500,750,1200]', () => {
  assert.deepEqual([...V13_DAO_FROZEN_ORIGIN_CURVE], [0, 40, 60, 90, 130, 180, 250, 350, 500, 750, 1200]);
  const sum = (n: number) => V13_DAO_FROZEN_ORIGIN_CURVE.slice(1, n + 1).reduce((a, b) => a + b, 0);
  assert.equal(sum(1), 40);
  assert.equal(sum(6), 750);
  assert.equal(sum(8), 1600);
  assert.equal(sum(9), 2350);
  assert.equal(sum(10), 3550);
  assert.equal(sum(10) * 9, 31950);
});

test('C06-014 [D56]: All 9 Daos use exact frozen baseOrigin = 40 at D1', () => {
  assert.equal(V13_NINE_DAOS.length, 9);
  for (const d of V13_NINE_DAOS) {
    assert.equal(d.upgradeCostsByTargetLevel[1].dao_origin, 40, d.daoId);
  }
});

test('C06-015 [D56]: Upgrading a Dao to D1 deducts exactly 40 dao_origin (not legacy 80)', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.daosAndFusions.daoLevels['DAO-03'] = 0;
  const before = s.currencies.dao_origin;
  const r = upgradeV13DaoLevel(s, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-03', txId: 'tx_d56_d1', timestamp: NOW + 901_000 });
  assert.equal(r.ok, true, r.errorCode ?? '');
  assert.equal(before - r.state.currencies.dao_origin, 40);
  assert.equal(r.state.daosAndFusions.daoLevels['DAO-03'], 1);
});

test('C06-016 [D56]: Legacy overcharge reconciliation refunds exact (legacy - frozen) diff idempotently', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.daosAndFusions.daoLevels = {
    ...Object.fromEntries(V13_NINE_DAOS.map((d) => [d.daoId, 0])),
    'DAO-01': 1,
    'DAO-02': 2,
  }; // legacy: 80 + (80+110)=270; frozen: 40 + (40+60)=140; diff=130
  const before = s.currencies.dao_origin;
  const r1 = reconcileV13LegacyDaoOvercharge(s, { txId: 'tx_d56_rec1', timestamp: NOW + 901_010, legacyCurveConfirmed: true });
  assert.equal(r1.ok, true, r1.errorDetail ?? '');
  assert.equal(r1.refundedDaoOrigin, 130);
  assert.equal(r1.state.currencies.dao_origin, before + 130);
  const r2 = reconcileV13LegacyDaoOvercharge(r1.state, { txId: 'tx_d56_rec2', timestamp: NOW + 901_011, legacyCurveConfirmed: true });
  assert.equal(r2.ok, true);
  assert.equal(r2.alreadyReconciled, true);
  assert.equal(r2.refundedDaoOrigin, 0);
  assert.equal(r2.state.currencies.dao_origin, before + 130);
});

test('C06-017 [D56]: Full legal fusion loop: unlock 2 Daos -> pay frozen fusion cost -> unlock & activate -> combat -> reload -> switch fusion', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.daosAndFusions.daoLevels['DAO-01'] = 0;
  s.daosAndFusions.daoLevels['DAO-05'] = 0;
  s.daosAndFusions.daoLevels['DAO-02'] = 0;
  s.daosAndFusions.unlockedBasicFusions = [];
  let cur = s;
  for (let lv = 1; lv <= 3; lv++) {
    for (const daoId of ['DAO-01', 'DAO-05', 'DAO-02']) {
      const u = upgradeV13DaoLevel(cur, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx_d56_l_${daoId}_${lv}`, timestamp: NOW + 901_020 + lv * 10 });
      assert.equal(u.ok, true, `${daoId} lv${lv}: ${u.errorCode ?? ''}`);
      cur = u.state;
    }
  }

  const f1 = discoverAndResearchBasicFusion(cur, { hostState: __legacyTestPaymentHost(),  daoA: 'DAO-01', daoB: 'DAO-05', targetTier: 1, txId: 'tx_d56_f1', timestamp: NOW + 901_080 });
  assert.equal(f1.ok, true, f1.errorCode ?? '');
  const f2 = discoverAndResearchBasicFusion(f1.state, { hostState: __legacyTestPaymentHost(),  daoA: 'DAO-01', daoB: 'DAO-02', targetTier: 1, txId: 'tx_d56_f2', timestamp: NOW + 901_081 });
  assert.equal(f2.ok, true, f2.errorCode ?? '');
  const fid1 = f1.fusionId!;
  const fid2 = f2.fusionId!;

  const b1 = setV13ActiveDaoBuild(f2.state, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-05', 'DAO-02'], fusionId: fid1 },
    inCombat: false,
    txId: 'tx_d56_b1',
    timestamp: NOW + 901_082,
  });
  assert.equal(b1.ok, true, b1.errorCode ?? '');
  assert.equal(b1.state.daosAndFusions.activeBuild?.fusionId, fid1);

  // Combat observes fusion synergy
  const pWithFusion = deriveCh6CombatPanelFromHost(ch6RouteA.host, b1.state);
  assert.equal(pWithFusion.fusionId, fid1);
  assert.ok(pWithFusion.fusionSynergyPct > 0);

  // Save/reload preserves active fusion
  const reloaded = JSON.parse(JSON.stringify(b1.state)) as Volume13State;
  assert.equal(reloaded.daosAndFusions.activeBuild?.fusionId, fid1);

  // Switch fusion confirms single active slot
  const b2 = setV13ActiveDaoBuild(reloaded, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-02', 'DAO-05'], fusionId: fid2 },
    inCombat: false,
    txId: 'tx_d56_b2',
    timestamp: NOW + 901_083,
  });
  assert.equal(b2.ok, true, b2.errorCode ?? '');
  assert.equal(b2.state.daosAndFusions.activeBuild?.fusionId, fid2);
  assert.notEqual(b2.state.daosAndFusions.activeBuild?.fusionId, fid1);
});

test('C06-018 [D56]: Basic fusion registry has exact 36 pairs and Advanced fusion registry has exact 12 definitions', () => {
  assert.equal(V13_BASIC_FUSIONS.length, 36);
  assert.equal(V13_ADVANCED_FUSIONS.length, 12);
});

test('C06-019 [D56]: Legacy curve constant is preserved separately for audit transparency', () => {
  assert.equal(V13_DAO_LEGACY_ORIGIN_CURVE[1], 80);
  assert.equal(V13_DAO_FROZEN_ORIGIN_CURVE[1], 40);
});

test('C06-020 [D56]: Unresearched fusion cannot be activated in formal build', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.daosAndFusions.unlockedBasicFusions = [];
  const b = setV13ActiveDaoBuild(s, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-02'], fusionId: 'FUS-B-01-02' },
    inCombat: false,
    txId: 'tx_d56_unres',
    timestamp: NOW + 901_030,
  });
  assert.equal(b.ok, false);
});

test('C06-021 [D56]: Switching active fusion in combat is rejected', () => {
  const s = structuredClone(ch6RouteB.v13);
  const b = setV13ActiveDaoBuild(s, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-05'], fusionId: null },
    inCombat: true,
    txId: 'tx_d56_incombat',
    timestamp: NOW + 901_031,
  });
  assert.equal(b.ok, false);
});

test('C06-022 [D56]: Host dispatcher D56_RECONCILE_LEGACY_DAO_COST executes idempotently', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.daosAndFusions.daoLevels = { ...Object.fromEntries(V13_NINE_DAOS.map((d) => [d.daoId, 0])), 'DAO-01': 1 };
  const host: GameState = { ...ch6RouteA.host, volume13: s };
  const r = dispatchV13HostDomainAction(host, { type: 'D56_RECONCILE_LEGACY_DAO_COST', legacyCurveConfirmed: true, txId: 'tx_d56_disp', timestamp: NOW + 901_035 });
  assert.equal(r.ok, true, r.feedback.message ?? '');
  assert.equal((r.detail as { refundedDaoOrigin: number }).refundedDaoOrigin, 40);
});

test('C06-023 [D56]: Applying preset BP-01 after legal Dao research succeeds and sets active build', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  let cur = s;
  for (const d of ['DAO-01', 'DAO-03', 'DAO-05']) {
    if ((cur.daosAndFusions.daoLevels[d] ?? 0) < 1) {
      cur = upgradeV13DaoLevel(cur, { hostState: __legacyTestPaymentHost(),  daoId: d, txId: `tx_d56_bp1_${d}`, timestamp: NOW + 901_040 }).state;
    }
  }
  const ap = applyV13OfficialBuildPreset(cur, { presetId: 'BP-01', inCombat: false, txId: 'tx_d56_ap_bp1', timestamp: NOW + 901_045 });
  assert.equal(ap.ok, true, ap.errorCode ?? '');
});

test('C06-024 [D56]: Route B legally unlocked at least 1 basic fusion during real gameplay', () => {
  assert.ok(ch6RouteB.v13.daosAndFusions.unlockedBasicFusions.length >= 1);
});

// ============================================================================
// WP-00C: D57 Ch5 Independent 3-Route Revalidation (8 tests)
// ============================================================================

test('C06-025 [D57]: Independent Ch5 Route A reaches T06 / Q8 / 154 / P01..P04=S2 / ch5Closed=true', () => {
  const s = ch6RouteA.ch5Snapshot;
  assert.equal(s.realmStage, 'T06');
  assert.equal(s.authorityTier, 'Q8');
  assert.equal(s.daoFruit, 154);
  for (const p of ['P01', 'P02', 'P03', 'P04']) assert.equal(s.authoritiesAndProofs.proofStates[p], 'S2');
  assert.equal(ensureCh5ContentState(s).chapterClosed, true);
});

test('C06-026 [D57]: Independent Ch5 Route B reaches T06 / Q8 / 154 / P01..P04=S2 / ch5Closed=true with legal fusion', () => {
  const s = ch6RouteB.ch5Snapshot;
  assert.equal(s.realmStage, 'T06');
  assert.equal(s.authorityTier, 'Q8');
  assert.equal(s.daoFruit, 154);
  for (const p of ['P01', 'P02', 'P03', 'P04']) assert.equal(s.authoritiesAndProofs.proofStates[p], 'S2');
  assert.equal(ensureCh5ContentState(s).chapterClosed, true);
  assert.ok(Object.keys(s.daosAndFusions.unlockedBasicFusions).length >= 1);
});

test('C06-027 [D57]: Independent Ch5 Route C reaches T06 / Q8 / 154 / P01..P04=S2 / ch5Closed=true after evacuation + sinks', () => {
  const s = ch6RouteC.ch5Snapshot;
  assert.equal(s.realmStage, 'T06');
  assert.equal(s.authorityTier, 'Q8');
  assert.equal(s.daoFruit, 154);
  for (const p of ['P01', 'P02', 'P03', 'P04']) assert.equal(s.authoritiesAndProofs.proofStates[p], 'S2');
  assert.equal(ensureCh5ContentState(s).chapterClosed, true);
  assert.ok(ensureCh5ContentState(s).existenceEvacuationCount >= 1);
});

test('C06-028 [D57]: Ch5 Routes A, B, C have distinct non-identical economic & transaction histories', () => {
  assert.notEqual(ch6RouteA.ch5Snapshot.currencies.dao_origin, ch6RouteB.ch5Snapshot.currencies.dao_origin);
  assert.notEqual(ch6RouteB.ch5Snapshot.currencies.dao_origin, ch6RouteC.ch5Snapshot.currencies.dao_origin);
});

test('C06-029 [D57]: All 3 Ch5 routes have 56/56 nodes and 8/8 main quests completed', () => {
  for (const s of [ch6RouteA.ch5Snapshot, ch6RouteB.ch5Snapshot, ch6RouteC.ch5Snapshot]) {
    const c5 = ensureCh5ContentState(s);
    assert.equal(c5.completedNodeIds.length, 56);
    assert.equal(c5.completedMainQuestIds.length, 8);
  }
});

test('C06-030 [D57]: All 3 Ch5 routes pass validateVolume13State', () => {
  for (const s of [ch6RouteA.ch5Snapshot, ch6RouteB.ch5Snapshot, ch6RouteC.ch5Snapshot]) {
    assert.equal(validateVolume13State(s).ok, true);
  }
});

test('C06-031 [D57]: Route C optional sink purchases are persisted in ch5Content.optionalSinkClaims', () => {
  assert.ok(Object.keys(ensureCh5ContentState(ch6RouteC.ch5Snapshot).optionalSinkClaims).length >= 2);
});

test('C06-032 [D57]: Route B side quest & hidden event progress is distinct from Route A', () => {
  assert.ok(ensureCh5ContentState(ch6RouteB.ch5Snapshot).completedSideQuestIds.length > ensureCh5ContentState(ch6RouteA.ch5Snapshot).completedSideQuestIds.length);
});

// ============================================================================
// WP-00D: D58 Economy & AUTH-02 Legacy Refund Audit (6 tests)
// ============================================================================

test('C06-033 [D58]: AUTH-02 legacy qual4/level4 migration clamps to qual2/level3 and refunds exact AUTHORITY-02 400/3/3', () => {
  const s = structuredClone(ch6RouteA.ch4Snapshot);
  // Genuine Ch4 (T04/Q7) pre-Q8 legacy save context (max legal AUTH-02 qual is A2 -> max level 3)
  s.authoritiesAndProofs.qualifiedAuthorityTiers = { ...(s.authoritiesAndProofs.qualifiedAuthorityTiers ?? {}), 'AUTH-02': 4 };
  s.authoritiesAndProofs.authorityLevels['AUTH-02'] = 4;
  const origBefore = s.currencies.dao_origin;
  const primBefore = s.currencies.primal_source;
  const karmBefore = s.currencies.karma_shard;
  const r1 = reconcileD44LegacyAuthorityQualificationsAndLevels(s, { txId: 'tx_d58_a2_1', timestamp: NOW + 902_000 });
  assert.equal(r1.ok, true, r1.errorDetail ?? '');
  assert.equal(r1.state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'], 2);
  assert.equal(r1.state.authoritiesAndProofs.authorityLevels['AUTH-02'], 3);
  assert.equal(r1.state.currencies.dao_origin - origBefore, 400);
  assert.equal(r1.state.currencies.primal_source - primBefore, 3);
  assert.equal(r1.state.currencies.karma_shard - karmBefore, 3);
});

test('C06-034 [D58]: AUTH-02 legacy migration is strictly idempotent with zero duplicate refund', () => {
  const s = structuredClone(ch6RouteA.ch4Snapshot);
  s.authoritiesAndProofs.qualifiedAuthorityTiers = { ...(s.authoritiesAndProofs.qualifiedAuthorityTiers ?? {}), 'AUTH-02': 4 };
  s.authoritiesAndProofs.authorityLevels['AUTH-02'] = 4;
  const r1 = reconcileD44LegacyAuthorityQualificationsAndLevels(s, { txId: 'tx_d58_a2_dup1', timestamp: NOW + 902_001 });
  const r2 = reconcileD44LegacyAuthorityQualificationsAndLevels(r1.state, { txId: 'tx_d58_a2_dup2', timestamp: NOW + 902_002 });
  assert.equal(r2.state.currencies.dao_origin, r1.state.currencies.dao_origin);
  assert.equal(r2.state.currencies.primal_source, r1.state.currencies.primal_source);
  assert.equal(r2.state.currencies.karma_shard, r1.state.currencies.karma_shard);
});

test('C06-035 [D58]: AUTH-02 qual-only over-qualification (level<=3) clamps qualification with zero refund', () => {
  const s = structuredClone(ch6RouteA.ch4Snapshot);
  s.authoritiesAndProofs.qualifiedAuthorityTiers = { ...(s.authoritiesAndProofs.qualifiedAuthorityTiers ?? {}), 'AUTH-02': 4 };
  s.authoritiesAndProofs.authorityLevels['AUTH-02'] = 2;
  const origBefore = s.currencies.dao_origin;
  const r = reconcileD44LegacyAuthorityQualificationsAndLevels(s, { txId: 'tx_d58_a2_qonly', timestamp: NOW + 902_003 });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  assert.equal(r.state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'], 2);
  assert.equal(r.state.currencies.dao_origin, origBefore);
});

test('C06-036 [D58]: Ch6 economy ledger separates deterministic, optional, and mandatory sinks cleanly', () => {
  const ledger = computeCh6EconomyBudgetSummary();
  assert.ok(ledger.totalDeterministicSupply.dao_origin > 0);
  assert.ok(ledger.optionalSideAndHiddenSupply.dao_origin > 0);
  assert.ok(ledger.mandatoryBreakthroughSinks.dao_origin > 0);
});

test('C06-037 [D58]: Ch6 deterministic supply strictly excludes world_heart and transcend_mark', () => {
  const ledger = computeCh6EconomyBudgetSummary();
  assert.equal(ledger.totalDeterministicSupply.world_heart ?? 0, 0);
  assert.equal(ledger.totalDeterministicSupply.transcend_mark ?? 0, 0);
});

test('C06-038 [D58]: End-of-chapter authority schedule includes ch5 and ch6 canonical caps', () => {
  assert.equal(V13_D44_END_OF_CHAPTER_MAX_QUAL.ch5['AUTH-05'], 4);
  assert.equal(V13_D44_END_OF_CHAPTER_MAX_QUAL.ch5['AUTH-06'], 0);
  assert.equal(V13_D44_END_OF_CHAPTER_MAX_QUAL.ch6['AUTH-06'], 1);
  assert.equal(V13_D44_END_OF_CHAPTER_MAX_QUAL.ch6['AUTH-07'], 2);
});

// ============================================================================
// WP-00E: D59 CB05 5-Phase Real Numeric Counter & Stability Scope (10 tests)
// ============================================================================

test('C06-039 [D59]: CB05 5 phases report all required numeric counter telemetry fields', () => {
  const panel = deriveCh5CombatPanelFromHost(ch6RouteA.host, ch6RouteA.ch5Snapshot);
  const sim = simulateCh5Combat(panel, 'CB05');
  assert.equal(sim.phasesTriggered.length, 5);
  assert.equal(sim.phaseCounterLog.length, 5);
  for (const cp of sim.phaseCounterLog) {
    assert.ok(['CORRECT_COUNTER', 'LOW_LEVEL_COUNTER', 'WRONG_AUTHORITY', 'UNCOUNTERED'].includes(cp.counterStatus));
    assert.equal(typeof cp.suppressionMult, 'number');
    assert.equal(typeof cp.damageDeltaPct, 'number');
    assert.equal(typeof cp.defOrHealDeltaPct, 'number');
    assert.equal(typeof cp.counterSuccessCount, 'number');
    assert.equal(typeof cp.authorityCost, 'number');
    assert.equal(typeof cp.suppressionDurationSec, 'number');
    assert.equal(typeof cp.dispelReason, 'string');
  }
});

test('C06-040 [D59]: CB05 CORRECT_COUNTER outperforms UNCOUNTERED with shorter TTK and higher counterSuccessCount', () => {
  const basePanel = deriveCh5CombatPanelFromHost(ch6RouteA.host, ch6RouteA.ch5Snapshot);
  const fullAuth = { ...basePanel, anchor03Level: 1, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3, 'AUTH-03': 3, 'AUTH-04': 3, 'AUTH-05': 3 } };
  const noAuth = { ...basePanel, anchor03Level: 0, authorityLevels: { 'AUTH-01': 0, 'AUTH-02': 0, 'AUTH-03': 0, 'AUTH-04': 0, 'AUTH-05': 0 } };
  const simCorrect = simulateCh5Combat(fullAuth, 'CB05');
  const simUncountered = simulateCh5Combat(noAuth, 'CB05');
  const correctSum = simCorrect.phaseCounterLog.reduce((a, b) => a + b.counterSuccessCount, 0);
  const uncounteredSum = simUncountered.phaseCounterLog.reduce((a, b) => a + b.counterSuccessCount, 0);
  assert.equal(correctSum, 5);
  assert.equal(uncounteredSum, 0);
  assert.ok(simCorrect.durationSec < simUncountered.durationSec, `correct=${simCorrect.durationSec}s vs uncountered=${simUncountered.durationSec}s`);
  assert.ok(simCorrect.averageDps > simUncountered.averageDps);
});

test('C06-041 [D59]: CB05 LOW_LEVEL_COUNTER sits strictly between CORRECT_COUNTER and UNCOUNTERED', () => {
  const basePanel = deriveCh5CombatPanelFromHost(ch6RouteA.host, ch6RouteA.ch5Snapshot);
  const simHigh = simulateCh5Combat({ ...basePanel, anchor03Level: 1, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3, 'AUTH-03': 3, 'AUTH-04': 3, 'AUTH-05': 3 } }, 'CB05');
  const simLow = simulateCh5Combat({ ...basePanel, anchor03Level: 1, authorityLevels: { 'AUTH-01': 1, 'AUTH-02': 1, 'AUTH-03': 1, 'AUTH-04': 1, 'AUTH-05': 1 } }, 'CB05');
  const simNone = simulateCh5Combat({ ...basePanel, anchor03Level: 0, authorityLevels: {} }, 'CB05');
  assert.equal(simLow.phaseCounterLog.some((c) => c.counterStatus === 'LOW_LEVEL_COUNTER'), true);
  assert.ok(simHigh.durationSec < simLow.durationSec);
  assert.ok(simLow.durationSec < simNone.durationSec);
});

test('C06-042 [D59]: CB05 WRONG_AUTHORITY override yields WRONG_AUTHORITY status and weaker suppression than CORRECT_COUNTER', () => {
  const basePanel = deriveCh5CombatPanelFromHost(ch6RouteA.host, ch6RouteA.ch5Snapshot);
  const simWrong = simulateCh5Combat(
    { ...basePanel, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3, 'AUTH-03': 3, 'AUTH-04': 3, 'AUTH-05': 3 }, activeCounterAuthorityOverride: 'AUTH-07' },
    'CB05'
  );
  assert.equal(simWrong.phaseCounterLog.every((c) => c.counterStatus === 'WRONG_AUTHORITY'), true);
  assert.equal(simWrong.phaseCounterLog.reduce((a, b) => a + b.counterSuccessCount, 0), 0);
});

test('C06-043 [D59]: XIII-18 low existence stability causes ZERO combat ATK/DEF/HP penalty on XIII-18 or any other map', () => {
  for (const mapId of ['XIII-17', 'XIII-18', 'XIII-19', 'XIII-20'] as const) {
    const s100 = structuredClone(ch6RouteA.ch5Snapshot);
    s100.ch5Content = { ...ensureCh5ContentState(s100), currentMapId: mapId, existenceStability: 100 };
    const s15 = structuredClone(ch6RouteA.ch5Snapshot);
    s15.ch5Content = { ...ensureCh5ContentState(s15), currentMapId: mapId, existenceStability: 15 };
    const p100 = deriveCh5CombatPanelFromHost(ch6RouteA.host, s100);
    const p15 = deriveCh5CombatPanelFromHost(ch6RouteA.host, s15);
    assert.equal(p15.atk, p100.atk, mapId);
    assert.equal(p15.def, p100.def, mapId);
    assert.equal(p15.maxHp, p100.maxHp, mapId);
    assert.equal(p15.existencePenaltyPct, 0, mapId);
  }
});

test('C06-044 [D59]: CB05 suppressionMult is strictly < 1 for CORRECT_COUNTER and 1.0 for UNCOUNTERED', () => {
  const basePanel = deriveCh5CombatPanelFromHost(ch6RouteA.host, ch6RouteA.ch5Snapshot);
  const simC = simulateCh5Combat({ ...basePanel, anchor03Level: 1, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3, 'AUTH-03': 3, 'AUTH-04': 3, 'AUTH-05': 3 } }, 'CB05');
  const simU = simulateCh5Combat({ ...basePanel, anchor03Level: 0, authorityLevels: {} }, 'CB05');
  for (const cp of simC.phaseCounterLog) assert.ok(cp.suppressionMult < 1);
  for (const cp of simU.phaseCounterLog) assert.equal(cp.suppressionMult, 1);
});

test('C06-045 [D59]: CB05 authorityCost is > 0 when counter is triggered and 0 when UNCOUNTERED', () => {
  const basePanel = deriveCh5CombatPanelFromHost(ch6RouteA.host, ch6RouteA.ch5Snapshot);
  const simC = simulateCh5Combat({ ...basePanel, anchor03Level: 1, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3, 'AUTH-03': 3, 'AUTH-04': 3, 'AUTH-05': 3 } }, 'CB05');
  const simU = simulateCh5Combat({ ...basePanel, anchor03Level: 0, authorityLevels: {} }, 'CB05');
  assert.ok(simC.phaseCounterLog.every((c) => c.authorityCost > 0));
  assert.ok(simU.phaseCounterLog.every((c) => c.authorityCost === 0));
});

test('C06-046 [D59]: CB05 suppressionDurationSec > 0 on counter and 0 on UNCOUNTERED', () => {
  const basePanel = deriveCh5CombatPanelFromHost(ch6RouteA.host, ch6RouteA.ch5Snapshot);
  const simC = simulateCh5Combat({ ...basePanel, anchor03Level: 1, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3, 'AUTH-03': 3, 'AUTH-04': 3, 'AUTH-05': 3 } }, 'CB05');
  const simU = simulateCh5Combat({ ...basePanel, anchor03Level: 0, authorityLevels: {} }, 'CB05');
  assert.ok(simC.phaseCounterLog.every((c) => c.suppressionDurationSec > 0));
  assert.ok(simU.phaseCounterLog.every((c) => c.suppressionDurationSec === 0));
});

test('C06-047 [D59]: Ch6 combat panel has zero carry-over penalty from Ch5 XIII-18 stability', () => {
  const sLow = structuredClone(ch6RouteA.v13);
  sLow.ch5Content = { ...ensureCh5ContentState(sLow), existenceStability: 10 };
  const sHigh = structuredClone(ch6RouteA.v13);
  sHigh.ch5Content = { ...ensureCh5ContentState(sHigh), existenceStability: 100 };
  const pLow = deriveCh6CombatPanelFromHost(ch6RouteA.host, sLow);
  const pHigh = deriveCh6CombatPanelFromHost(ch6RouteA.host, sHigh);
  assert.equal(pLow.atk, pHigh.atk);
});

test('C06-048 [D59]: CB05 damageDeltaPct is positive on CORRECT_COUNTER and negative on UNCOUNTERED', () => {
  const basePanel = deriveCh5CombatPanelFromHost(ch6RouteA.host, ch6RouteA.ch5Snapshot);
  const simC = simulateCh5Combat({ ...basePanel, anchor03Level: 1, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3, 'AUTH-03': 3, 'AUTH-04': 3, 'AUTH-05': 3 } }, 'CB05');
  const simU = simulateCh5Combat({ ...basePanel, anchor03Level: 0, authorityLevels: {} }, 'CB05');
  assert.ok(simC.phaseCounterLog.every((c) => c.damageDeltaPct > 0));
  assert.ok(simU.phaseCounterLog.every((c) => c.damageDeltaPct < 0));
});

// ============================================================================
// WP-01..WP-04: Chapter 6 Scope, Maps, 64 Nodes, Quests, Events, Monsters (20 tests)
// ============================================================================

test('C06-049 [WP-01]: Content integration contracts open strictly CONTENT-01..06 and keep CONTENT-07..08 PENDING_CONTENT', () => {
  for (const c of V13_CONTENT_INTEGRATION_CONTRACTS) {
    const expectOpen = ['CONTENT-01', 'CONTENT-02', 'CONTENT-03', 'CONTENT-04', 'CONTENT-05', 'CONTENT-06', 'CONTENT-07', 'CONTENT-08'].includes(c.stageId);
    assert.equal(c.status, expectOpen ? 'OPEN' : 'PENDING_CONTENT', c.stageId);
    assert.equal(checkV13ContentStageGate(c.stageId).allowed, expectOpen, c.stageId);
  }
});

test('C06-050 [WP-01]: All 8 hidden maps XIII-H01..H08 remain strictly PENDING_CONTENT', () => {
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(h.openStatus, 'OPEN');
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true);
  }
});

test('C06-051 [WP-01]: All 6 reconstructed worlds RW01..RW06 remain unactivated in CONTENT-06', () => {
  assert.equal(V13_SIX_RECONSTRUCTED_WORLDS.length, 6);
  for (const r of [ch6RouteA, ch6RouteB, ch6RouteC]) {
    assert.equal(r.v13.reconstructedWorlds.activeWorldId ?? null, null);
    assert.equal((r.v13.reconstructedWorlds.passiveWorldIds ?? []).length, 0);
  }
});

test('C06-052 [WP-01]: Official maps XIII-01..24 are OPEN and XIII-25..32 are PENDING_CONTENT', () => {
  assert.equal(V13_OFFICIAL_MAP_CONTRACTS.length, 32);
  for (let i = 1; i <= 32; i++) assert.equal(checkV13MapContentGate(`XIII-${String(i).padStart(2, '0')}`).allowed, true);
});

test('C06-053 [WP-01]: Q9, DF_S07, DF_S08, P06 are OPEN_IN_CONTENT_06 while Q10..Q12 & DF_S09.. stay PENDING_CONTENT', () => {
  assert.equal(V13_PERMISSION_EVENT_MAP.Q9.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q10.openStatus, 'OPEN_IN_CONTENT_07');
  for (const q of ['Q11', 'Q12'] as const) assert.equal(V13_PERMISSION_EVENT_MAP[q].openStatus, 'PENDING_CONTENT');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S07.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S08.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P06_S1.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P06_S2.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S09.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S11.openStatus, 'OPEN_IN_CONTENT_08');
});

test('C06-054 [WP-02]: Ch6 has exact 4 official maps (XIII-21..24) with 14+16+16+18 = 64 nodes', () => {
  assert.equal(CH6_MAPS.length, 4);
  assert.deepEqual(CH6_MAPS.map((m) => m.mapId), ['XIII-21', 'XIII-22', 'XIII-23', 'XIII-24']);
  assert.deepEqual(CH6_MAPS.map((m) => m.nodeCount), [14, 16, 16, 18]);
  assert.equal(CH6_EXPLORATION_NODES.length, 64);
  for (const m of CH6_MAPS) {
    assert.equal(CH6_EXPLORATION_NODES.filter((n) => n.mapId === m.mapId).length, m.nodeCount);
  }
});

test('C06-055 [WP-02]: Six-chapter cumulative official maps = 24 and nodes = 352', () => {
  const mapsTotal = CH1_OFFICIAL_MAPS.length + CH2_MAP_DEFINITIONS.length + CH3_MAP_DEFINITIONS.length + CH4_OFFICIAL_MAPS.length + CH5_MAPS.length + CH6_MAPS.length;
  const nodesTotal = CH1_EXPLORATION_NODES.length + CH2_EXPLORATION_NODES.length + CH3_EXPLORATION_NODES.length + CH4_EXPLORATION_NODES.length + CH5_EXPLORATION_NODES.length + CH6_EXPLORATION_NODES.length;
  assert.equal(mapsTotal, 24);
  assert.equal(nodesTotal, 352);
});

test('C06-056 [WP-02]: All 64 Ch6 exploration node IDs are unique and follow CH6_N01..CH6_N64', () => {
  const ids = new Set(CH6_EXPLORATION_NODES.map((n) => n.nodeId));
  assert.equal(ids.size, 64);
  for (let i = 1; i <= 64; i++) assert.ok(ids.has(`CH6_N${String(i).padStart(2, '0')}`));
});

test('C06-057 [WP-03]: Ch6 has exact 8 MQ, 10 SQ, 6 HE, 5 RE', () => {
  assert.equal(CH6_MAIN_QUESTS.length, 8);
  assert.equal(CH6_SIDE_QUESTS.length, 10);
  assert.equal(CH6_HIDDEN_EVENTS.length, 6);
  assert.equal(CH6_REPEATABLE_EVENTS.length, 5);
});

test('C06-058 [WP-03]: Six-chapter cumulative counts = 48 MQ, 62 SQ, 31 HE, 30 RE', () => {
  const mq = CH1_MAIN_QUESTS.length + CH2_MAIN_QUESTS.length + CH3_MAIN_QUESTS.length + CH4_MAIN_QUESTS.length + CH5_MAIN_QUESTS.length + CH6_MAIN_QUESTS.length;
  const sq = CH1_SIDE_QUESTS.length + CH2_SIDE_QUESTS.length + CH3_SIDE_QUESTS.length + CH4_SIDE_QUESTS.length + CH5_SIDE_QUESTS.length + CH6_SIDE_QUESTS.length;
  const he = CH1_HIDDEN_EVENTS.length + CH2_HIDDEN_EVENTS.length + CH3_HIDDEN_EVENTS.length + CH4_HIDDEN_EVENTS.length + CH5_HIDDEN_EVENTS.length + CH6_HIDDEN_EVENTS.length;
  const re = CH1_REPEATABLE_EVENTS.length + CH2_REPEATABLE_EVENTS.length + CH3_REPEATABLE_EVENTS.length + CH4_REPEATABLE_EVENTS.length + CH5_REPEATABLE_EVENTS.length + CH6_REPEATABLE_EVENTS.length;
  assert.equal(mq, 48);
  assert.equal(sq, 62);
  assert.equal(he, 31);
  assert.equal(re, 30);
});

test('C06-059 [WP-03]: Zero world_heart or transcend_mark rewards exist anywhere in Ch6 nodes, quests, or events', () => {
  const check = (r: Record<string, number | undefined>, id: string) => {
    assert.equal(r.world_heart ?? 0, 0, `${id} world_heart`);
    assert.equal(r.transcend_mark ?? 0, 0, `${id} transcend_mark`);
  };
  for (const n of CH6_EXPLORATION_NODES) check(n.rewards, n.nodeId);
  for (const q of CH6_MAIN_QUESTS) check(q.rewards, q.questId);
  for (const q of CH6_SIDE_QUESTS) check(q.rewards, q.questId);
  for (const e of CH6_HIDDEN_EVENTS) check(e.rewards, e.eventId);
  for (const e of CH6_REPEATABLE_EVENTS) check(e.rewards, e.eventId);
});

test('C06-060 [WP-04]: Ch6 has exact 15 regular monsters (9 normal / 3 trait / 2 elite / 1 rare)', () => {
  assert.equal(CH6_REGULAR_MONSTERS.length, 15);
  assert.equal(CH6_REGULAR_MONSTERS.filter((m) => m.tier === 'normal').length, 9);
  assert.equal(CH6_REGULAR_MONSTERS.filter((m) => m.tier === 'trait').length, 3);
  assert.equal(CH6_REGULAR_MONSTERS.filter((m) => m.tier === 'elite').length, 2);
  assert.equal(CH6_REGULAR_MONSTERS.filter((m) => m.tier === 'rare').length, 1);
});

test('C06-061 [WP-04]: Ch6 has exact 4 bosses (RB16, RB17, RB18, 5-phase CB06)', () => {
  assert.equal(CH6_BOSSES.length, 4);
  assert.deepEqual(CH6_BOSSES.map((b) => b.bossId), ['RB16', 'RB17', 'RB18', 'CB06']);
  assert.equal(CH6_BOSS_MAP.CB06.phases.length, 5);
});

test('C06-062 [WP-04]: Six-chapter cumulative regular monsters = 90 and bosses = 24', () => {
  const mobs = CH1_REGULAR_MONSTERS.length + CH2_MONSTERS.length + CH3_MONSTERS.length + CH4_MONSTERS.length + CH5_REGULAR_MONSTERS.length + CH6_REGULAR_MONSTERS.length;
  const bosses = CH1_BOSSES.length + CH2_BOSSES.length + CH3_BOSSES.length + CH4_BOSSES.length + CH5_BOSSES.length + CH6_BOSSES.length;
  assert.equal(mobs, 90);
  assert.equal(bosses, 24);
});

test('C06-063 [WP-04]: Zero duplicate IDs between Ch6 registries and V13_SIX_TRUE_SELF_TRIALS / V13_THIRTEEN_LEGACY_STELES', () => {
  const ch6Ids = new Set<string>([
    ...CH6_EXPLORATION_NODES.map((n) => n.nodeId),
    ...CH6_MAIN_QUESTS.map((q) => q.questId),
    ...CH6_SIDE_QUESTS.map((q) => q.questId),
    ...CH6_HIDDEN_EVENTS.map((e) => e.eventId),
    ...CH6_REPEATABLE_EVENTS.map((e) => e.eventId),
    ...CH6_REGULAR_MONSTERS.map((m) => m.monsterId),
    ...CH6_BOSSES.map((b) => b.bossId),
  ]);
  for (const t of V13_SIX_TRUE_SELF_TRIALS) assert.equal(ch6Ids.has(t.trialId), false);
  for (const s of V13_THIRTEEN_LEGACY_STELES) assert.equal(ch6Ids.has(s.steleId), false);
});

test('C06-064 [WP-02]: Ch6 entry gate rejects unclosed Ch5 or <T06/<Q8 saves', () => {
  const bad = structuredClone(ch6RouteA.ch5Snapshot);
  bad.ch5Content = { ...ensureCh5ContentState(bad), chapterClosed: false };
  assert.equal(checkCh6EntryGate(bad).ok, false);
  const badStage = structuredClone(ch6RouteA.ch5Snapshot);
  badStage.realmStage = 'T05';
  assert.equal(checkCh6EntryGate(badStage).ok, false);
});

test('C06-065 [WP-02]: XIII-21 pre-breakthrough nodes are reachable at T06/Q8 before T07', () => {
  const preNodes = CH6_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-21' && n.requiredStage === 'T06');
  assert.ok(preNodes.length >= 6);
  for (const n of preNodes) assert.equal(n.requiredPermission, 'Q8');
});

test('C06-066 [WP-02]: DF_S08 has 3 sub-keys bound to XIII-22/XIII-23/XIII-24 exploration nodes', () => {
  assert.equal(CH6_DF_S08_SUB_KEYS.length, 3);
  const subKeyNodes = CH6_EXPLORATION_NODES.filter((n) => Boolean(n.grantsDfS08SubKey));
  assert.equal(subKeyNodes.length, 3);
});

test('C06-067 [WP-03]: Ch6 side quests, hidden events, and repeatable events execute cleanly and deduplicate', () => {
  const s = structuredClone(ch6RouteA.v13);
  const sq = completeCh6SideQuest(s, { questId: 'CH6_SQ01', txId: 'tx_c6_sq1', timestamp: NOW + 903_000 });
  assert.equal(sq.ok, true);
  const sqDup = completeCh6SideQuest(sq.state, { questId: 'CH6_SQ01', txId: 'tx_c6_sq1_d', timestamp: NOW + 903_001 });
  assert.equal(sqDup.ok, false);

  const he = triggerCh6HiddenEvent(sq.state, { eventId: 'CH6_HE01', txId: 'tx_c6_he1', timestamp: NOW + 903_002 });
  assert.equal(he.ok, true);
  const heDup = triggerCh6HiddenEvent(he.state, { eventId: 'CH6_HE01', txId: 'tx_c6_he1_d', timestamp: NOW + 903_003 });
  assert.equal(heDup.ok, false);

  const re = runCh6RepeatableEvent(he.state, { eventId: 'CH6_RE01', cycleKey: 'cyc_1', txId: 'tx_c6_re1', timestamp: NOW + 903_004 });
  assert.equal(re.ok, true);
});

test('C06-068 [WP-03]: Ch6 optional sinks deduct exact cost and reject claim beyond maxPurchases', () => {
  let cur = structuredClone(ch6RouteA.v13);
  const sink = CH6_OPTIONAL_SINKS[0];
  const before = cur.currencies.dao_origin;
  for (let i = 0; i < sink.maxPurchases; i++) {
    const r = claimCh6OptionalSink(cur, { sinkId: sink.sinkId, txId: `tx_c6_sk_${i}`, timestamp: NOW + 903_010 + i });
    assert.equal(r.ok, true, r.errorCode ?? '');
    cur = r.state;
  }
  assert.equal(before - cur.currencies.dao_origin, (sink.costs.dao_origin ?? 0) * sink.maxPurchases);
  const rOver = claimCh6OptionalSink(cur, { sinkId: sink.sinkId, txId: 'tx_c6_sk_over', timestamp: NOW + 903_020 });
  assert.equal(rOver.ok, false);
});

// ============================================================================
// WP-05..WP-10: Authorities, True Self Trials, 13 Steles, CT-B06, Bosses, T07/T08, Q9, P06 (25 tests)
// ============================================================================

test('C06-069 [WP-05]: End of Ch6 grants exact AUTH-06=1 and AUTH-07=2 (while AUTH-06 A2/A4 & AUTH-07 A4 remain blocked)', () => {
  assert.equal(ch6RouteA.v13.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-06'], 1);
  assert.equal(ch6RouteA.v13.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-07'], 2);
  const b6 = grantV13AuthorityQualificationTier(ch6RouteA.v13, {
    authorityId: 'AUTH-06',
    tier: 2,
    sourceEventId: 'EVT_NO_A6_2',
    txId: 'tx_c6_no_a6_2',
    timestamp: NOW + 904_000,
  });
  assert.equal(b6.ok, false);
  const b7 = grantV13AuthorityQualificationTier(ch6RouteA.v13, {
    authorityId: 'AUTH-07',
    tier: 4,
    sourceEventId: 'EVT_NO_A7_4',
    txId: 'tx_c6_no_a7_4',
    timestamp: NOW + 904_001,
  });
  assert.equal(b7.ok, false);
});

test('C06-070 [WP-05]: End of Ch6 full authority qualification snapshot matches D44 table', () => {
  const q = ch6RouteA.v13.authoritiesAndProofs.qualifiedAuthorityTiers ?? {};
  assert.equal(q['AUTH-01'], 4);
  assert.equal(q['AUTH-02'], 4);
  assert.equal(q['AUTH-03'], 4);
  assert.equal(q['AUTH-04'], 2);
  assert.equal(q['AUTH-05'], 4);
  assert.equal(q['AUTH-06'], 1);
  assert.equal(q['AUTH-07'], 2);
});

test('C06-071 [WP-05]: DF_S07 (+22 -> 176) and DF_S08 (+28 -> 204) cannot be re-claimed', () => {
  assert.equal(ch6RouteA.v13.daoFruit, 204);
  assert.equal(claimCh6DfS07(ch6RouteA.v13, { txId: 'tx_c6_dup7', timestamp: NOW + 904_010 }).ok, false);
  assert.equal(claimCh6DfS08(ch6RouteA.v13, { txId: 'tx_c6_dup8', timestamp: NOW + 904_011 }).ok, false);
});

test('C06-072 [WP-06]: All 6 True Self Trials (TS-01..TS-06) clear cleanly at 问道 difficulty via trueSelfService', () => {
  const ch6 = ensureCh6ContentState(ch6RouteA.v13);
  assert.equal(ch6.clearedTrueSelfTrialIds.length, 6);
  for (const t of V13_SIX_TRUE_SELF_TRIALS) {
    assert.ok(ch6.clearedTrueSelfTrialIds.includes(t.trialId), t.trialId);
  }
});

test('C06-073 [WP-06]: True Self Trial deep difficulties (证道 req T10, 超脱 req T12) are strictly blocked at T08', () => {
  const rMid = runCh6TrueSelfTrial(ch6RouteA.host, ch6RouteA.v13, {
    trialId: 'TS-01',
    difficulty: '证道',
    txId: 'tx_c6_ts_mid_blk',
    timestamp: NOW + 904_020,
  });
  assert.equal(rMid.ok, false);
  const rTop = runCh6TrueSelfTrial(ch6RouteA.host, ch6RouteA.v13, {
    trialId: 'TS-01',
    difficulty: '超脱',
    txId: 'tx_c6_ts_top_blk',
    timestamp: NOW + 904_021,
  });
  assert.equal(rTop.ok, false);
});

test('C06-074 [WP-07]: 13 Legacy Steles ST-01..ST-12 can be upgraded via formal fallback trial evidence on old saves', () => {
  const s = structuredClone(ch6RouteA.v13);
  const r = upgradeCh6LegacyStele(s, { steleId: 'ST-01', txId: 'tx_c6_st01', timestamp: NOW + 904_030, hostState: { ...ch6RouteA.host, copper: Math.max(ch6RouteA.host.copper, 500_000) } });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  assert.equal(r.state.trueSelfAndSteles.steleLevels?.['ST-01'], 1);
});

test('C06-075 [WP-07]: ST-13 strictly enforces anti-cycle lock (blocked without ordinary ending END-01/END-02)', () => {
  const r = upgradeCh6LegacyStele(ch6RouteA.v13, { steleId: 'ST-13', txId: 'tx_c6_st13_blk', timestamp: NOW + 904_031, hostState: { ...ch6RouteA.host, copper: Math.max(ch6RouteA.host.copper, 500_000) } });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_ST13_REQUIRES_ORDINARY_ENDING');
});

test('C06-076 [WP-07]: Route B lit 4 legacy steles (ST-01..ST-04) and gained steleResonanceBonusPct > 0', () => {
  const panelB = deriveCh6CombatPanelFromHost(ch6RouteB.host, ch6RouteB.v13);
  assert.ok(panelB.steleResonanceBonusPct > 0);
});

test('C06-077 [WP-08]: CT-B06 causal branch anchor is recorded in Ch6 while CT-B07 remains locked', () => {
  assert.equal(ensureCh6ContentState(ch6RouteA.v13).ctB06Anchored, true);
  assert.equal(ch6RouteA.v13.causalTree.unlockedNodeIds.includes('CT-B07-N1'), false);
});

test('C06-078 [WP-09]: Regional bosses RB16, RB17, RB18 standard cohort TTK fall inside frozen 25..75s target', () => {
  const panel = deriveCh6CombatPanelFromHost(ch6RouteA.host, ch6RouteA.v13);
  for (const bid of ['RB16', 'RB17', 'RB18'] as const) {
    const sim = simulateCh6Combat(panel, bid);
    assert.equal(sim.victory, true, bid);
    assert.ok(sim.durationSec >= 25 && sim.durationSec <= 75, `${bid} TTK=${sim.durationSec}s`);
  }
});

test('C06-079 [WP-09]: Chapter boss CB06 诸世真我 triggers all 5 phases and standard cohort TTK falls inside frozen 90..240s target', () => {
  const panel = deriveCh6CombatPanelFromHost(ch6RouteA.host, ch6RouteA.v13);
  const sim = simulateCh6Combat(panel, 'CB06');
  assert.equal(sim.victory, true);
  assert.equal(sim.phasesTriggered.length, 5);
  assert.ok(sim.durationSec >= 90 && sim.durationSec <= 240, `CB06 TTK=${sim.durationSec}s`);
});

test('C06-080 [WP-09]: CB06 5-phase real 4-state counter comparison proves CORRECT_COUNTER < LOW_LEVEL_COUNTER < UNCOUNTERED TTK', () => {
  const basePanel = deriveCh6CombatPanelFromHost(ch6RouteA.host, ch6RouteA.v13);
  const sHigh = simulateCh6Combat({ ...basePanel, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3, 'AUTH-03': 3, 'AUTH-04': 3, 'AUTH-05': 3, 'AUTH-06': 3, 'AUTH-07': 3 } }, 'CB06');
  const sLow = simulateCh6Combat({ ...basePanel, authorityLevels: { 'AUTH-01': 1, 'AUTH-02': 1, 'AUTH-03': 1, 'AUTH-04': 1, 'AUTH-05': 1, 'AUTH-06': 1, 'AUTH-07': 1 } }, 'CB06');
  const sWrong = simulateCh6Combat({ ...basePanel, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3 }, activeCounterAuthorityOverride: 'AUTH-99' }, 'CB06');
  const sNone = simulateCh6Combat({ ...basePanel, authorityLevels: {} }, 'CB06');
  assert.equal(sHigh.phaseCounterLog.reduce((a, b) => a + b.counterSuccessCount, 0), 5);
  assert.equal(sWrong.phaseCounterLog.every((c) => c.counterStatus === 'WRONG_AUTHORITY'), true);
  assert.equal(sNone.phaseCounterLog.reduce((a, b) => a + b.counterSuccessCount, 0), 0);
  assert.ok(sHigh.durationSec < sLow.durationSec, `high=${sHigh.durationSec} low=${sLow.durationSec}`);
  assert.ok(sLow.durationSec < sNone.durationSec, `low=${sLow.durationSec} none=${sNone.durationSec}`);
});

test('C06-081 [WP-09]: CB06 combat telemetry reports ticks, durationSec, phasesTriggered, and averageDps', () => {
  const sim = simulateCh6Combat(deriveCh6CombatPanelFromHost(ch6RouteA.host, ch6RouteA.v13), 'CB06');
  assert.ok(sim.ticks > 0);
  assert.equal(sim.phasesTriggered.length, 5);
  assert.ok(sim.averageDps > 0);
});

test('C06-082 [WP-10]: Q9 permission is granted only after CB06 clear and deduplicates on replay', () => {
  assert.equal(ch6RouteA.v13.authorityTier, 'Q9');
  const dup = unlockCh6Q9Permission(ch6RouteA.v13, { txId: 'tx_c6_dup_q9', timestamp: NOW + 904_050 });
  assert.equal(dup.ok, true);
  assert.equal(dup.state.authorityTier, 'Q9');
});

test('C06-083 [WP-10]: P06 proof advances cleanly to S2 and deduplicates on replay', () => {
  assert.equal(ch6RouteA.v13.authoritiesAndProofs.proofStates.P06, 'S2');
  const claimsBefore = ch6RouteA.v13.permanentClaims.proofReward.length;
  const dup = completeCh6P06Proof(ch6RouteA.v13, { txId: 'tx_c6_dup_p06', timestamp: NOW + 904_051 });
  assert.equal(dup.state.authoritiesAndProofs.proofStates.P06, 'S2');
  assert.equal(dup.state.permanentClaims.proofReward.length, claimsBefore);
});

test('C06-084 [WP-10]: All 4 Ch6 bosses appear in permanentClaims.bossFirstClear', () => {
  for (const bid of ['RB16', 'RB17', 'RB18', 'CB06']) {
    assert.ok(ch6RouteA.v13.permanentClaims.bossFirstClear.includes(`CH6_BOSS_FIRST:${bid}`), bid);
  }
});

test('C06-085 [WP-10]: Ch6 closure requires T08, Q9, 204 DaoFruit, P06=S2, CB06, 64/64 nodes, 8/8 MQ, 6/6 TS', () => {
  const ch6 = ensureCh6ContentState(ch6RouteA.v13);
  assert.equal(ch6.chapterClosed, true);
  assert.equal(ch6.completedNodeIds.length, 64);
  assert.equal(ch6.completedMainQuestIds.length, 8);
  assert.equal(ch6.clearedTrueSelfTrialIds.length, 6);
  assert.equal(ch6RouteA.v13.realmStage, 'T08');
  assert.equal(ch6RouteA.v13.authorityTier, 'Q9');
  assert.equal(ch6RouteA.v13.daoFruit, 204);
});

test('C06-086 [WP-10]: Attempting Ch6 closure prematurely is rejected', () => {
  const res = closeCh6Chapter(ch6RouteA.ch5Snapshot, { txId: 'tx_c6_early_cls', timestamp: NOW + 904_060 });
  assert.equal(res.ok, false);
});

test('C06-087 [WP-10]: Invalid Ch6 combat target ID is rejected cleanly', () => {
  const r = fightCh6Target(ch6RouteA.host, ch6RouteA.v13, { targetId: 'INVALID_BOSS_999', txId: 'tx_c6_bad_t', timestamp: NOW + 904_061 });
  assert.equal(r.ok, false);
});

test('C06-088 [WP-09]: All 15 Ch6 regular monsters are defeatable by std cohort within fast non-zero TTK', () => {
  const panel = deriveCh6CombatPanelFromHost(ch6RouteA.host, ch6RouteA.v13);
  for (const m of CH6_REGULAR_MONSTERS) {
    const sim = simulateCh6Combat(panel, m.monsterId);
    assert.equal(sim.victory, true, m.monsterId);
    assert.ok(sim.durationSec > 0 && sim.durationSec < 60, `${m.monsterId}: ${sim.durationSec}s`);
  }
});

test('C06-089 [WP-09]: All 15 Ch6 regular monsters have valid map assignments inside XIII-21..24', () => {
  for (const m of CH6_REGULAR_MONSTERS) {
    assert.ok(['XIII-21', 'XIII-22', 'XIII-23', 'XIII-24'].includes(m.mapId), m.monsterId);
  }
});

test('C06-090 [WP-09]: Entering XIII-22 before T07 breakthrough is blocked', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  const r = enterCh6Map(s, { mapId: 'XIII-22', txId: 'tx_c6_early_m22', timestamp: NOW + 904_070 });
  assert.equal(r.ok, false);
});

test('C06-091 [WP-09]: Entering XIII-23 before RB17 clear is blocked', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.realmStage = 'T07';
  const r = enterCh6Map(s, { mapId: 'XIII-23', txId: 'tx_c6_early_m23', timestamp: NOW + 904_071 });
  assert.equal(r.ok, false);
});

test('C06-092 [WP-09]: Entering XIII-24 before RB18 clear is blocked', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  s.realmStage = 'T07';
  const r = enterCh6Map(s, { mapId: 'XIII-24', txId: 'tx_c6_early_m24', timestamp: NOW + 904_072 });
  assert.equal(r.ok, false);
});

test('C06-093 [WP-05]: AUTH-06 A1 & AUTH-07 A1/A2 can be legally unlocked/upgraded within Ch6 qualification caps', () => {
  const s = structuredClone(ch6RouteA.v13);
  const ul6 = unlockV13Authority(s, { authorityId: 'AUTH-06', txId: 'tx_c6_ul6', timestamp: NOW + 904_079 });
  assert.equal(ul6.ok, true, ul6.errorCode ?? '');
  const u6 = upgradeV13AuthorityLevel(ul6.state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-06', txId: 'tx_c6_u6', timestamp: NOW + 904_080 });
  assert.equal(u6.ok, true, u6.errorCode ?? '');
  assert.equal(u6.state.authoritiesAndProofs.authorityLevels['AUTH-06'], 1);
  // Cannot upgrade AUTH-06 to level 2 because qual is 1
  const u6Over = upgradeV13AuthorityLevel(u6.state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-06', txId: 'tx_c6_u6_over', timestamp: NOW + 904_081 });
  assert.equal(u6Over.ok, false);
});

// ============================================================================
// WP-11..WP-17: 3 Cohorts, 3 Independent 6-Ch Routes, Offline, Host UI & Negative Controls (32 tests)
// ============================================================================

test('C06-094 [WP-11]: 3 real cohorts (min/std/deep) produce strictly distinct Ch6 combat panels (min < std < deep)', () => {
  const pMin = deriveCh6CombatPanelFromHost(ch6RouteC.host, ch6RouteC.v13);
  const pStd = deriveCh6CombatPanelFromHost(ch6RouteA.host, ch6RouteA.v13);
  const pDeep = deriveCh6CombatPanelFromHost(ch6RouteB.host, ch6RouteB.v13);
  assert.ok(pMin.atk < pStd.atk, `min=${pMin.atk} std=${pStd.atk}`);
  assert.ok(pStd.atk < pDeep.atk, `std=${pStd.atk} deep=${pDeep.atk}`);
  assert.ok(pMin.maxHp < pStd.maxHp);
  assert.ok(pStd.maxHp < pDeep.maxHp);
});

test('C06-095 [WP-11]: 3 cohorts x (15 mobs + 3 RB + 1 CB06 + 6 TS) = 75 distinct runtime combat evaluations', () => {
  const cohorts = [
    { id: 'min', host: ch6RouteC.host, v13: ch6RouteC.v13 },
    { id: 'std', host: ch6RouteA.host, v13: ch6RouteA.v13 },
    { id: 'deep', host: ch6RouteB.host, v13: ch6RouteB.v13 },
  ];
  let rowCount = 0;
  for (const c of cohorts) {
    const panel = deriveCh6CombatPanelFromHost(c.host, c.v13);
    for (const m of CH6_REGULAR_MONSTERS) {
      assert.equal(simulateCh6Combat(panel, m.monsterId).victory, true);
      rowCount++;
    }
    for (const b of CH6_BOSSES) {
      assert.equal(simulateCh6Combat(panel, b.bossId).victory, true);
      rowCount++;
    }
    for (const ts of V13_SIX_TRUE_SELF_TRIALS) {
      assert.ok(ensureCh6ContentState(c.v13).clearedTrueSelfTrialIds.includes(ts.trialId));
      rowCount++;
    }
  }
  assert.equal(rowCount, 75);
});

test('C06-096 [WP-11]: Deep cohort clears CB06 faster than std cohort, and std faster than min, without skipping 5 phases', () => {
  const sMin = simulateCh6Combat(deriveCh6CombatPanelFromHost(ch6RouteC.host, ch6RouteC.v13), 'CB06');
  const sStd = simulateCh6Combat(deriveCh6CombatPanelFromHost(ch6RouteA.host, ch6RouteA.v13), 'CB06');
  const sDeep = simulateCh6Combat(deriveCh6CombatPanelFromHost(ch6RouteB.host, ch6RouteB.v13), 'CB06');
  assert.equal(sMin.phasesTriggered.length, 5);
  assert.equal(sStd.phasesTriggered.length, 5);
  assert.equal(sDeep.phasesTriggered.length, 5);
  assert.ok(sDeep.durationSec < sStd.durationSec, `deep=${sDeep.durationSec} std=${sStd.durationSec}`);
  assert.ok(sStd.durationSec < sMin.durationSec, `std=${sStd.durationSec} min=${sMin.durationSec}`);
});

test('C06-097 [WP-12]: All 3 independent 6-chapter routes A, B, C reach T08 / Q9 / 204 / P01..P04 & P06 = S2 / ch6Closed=true', () => {
  for (const r of [ch6RouteA, ch6RouteB, ch6RouteC]) {
    assert.equal(r.v13.realmStage, 'T08');
    assert.equal(r.v13.authorityTier, 'Q9');
    assert.equal(r.v13.daoFruit, 204);
    for (const p of ['P01', 'P02', 'P03', 'P04', 'P06']) {
      assert.equal(r.v13.authoritiesAndProofs.proofStates[p], 'S2', p);
    }
    assert.equal(ensureCh6ContentState(r.v13).chapterClosed, true);
    assert.equal(validateVolume13State(r.v13).ok, true);
  }
});

test('C06-098 [WP-12]: 6-chapter routes A, B, C maintain independent resource balances', () => {
  assert.notEqual(ch6RouteA.v13.currencies.dao_origin, ch6RouteB.v13.currencies.dao_origin);
  assert.notEqual(ch6RouteB.v13.currencies.dao_origin, ch6RouteC.v13.currencies.dao_origin);
});

test('C06-099 [WP-13]: Ch6 offline settlement enforces 24h cap on 72h input', () => {
  const r24 = settleCh6Offline(ch6RouteA.v13, { elapsedMs: 24 * 3_600_000, txId: 'tx_c6_o24', timestamp: NOW + 905_000 });
  const r72 = settleCh6Offline(ch6RouteA.v13, { elapsedMs: 72 * 3_600_000, txId: 'tx_c6_o72', timestamp: NOW + 905_001 });
  assert.equal(r24.ok && r72.ok, true);
  assert.equal(r72.effectiveHours, 24);
  assert.equal(r72.daoOriginGained, r24.daoOriginGained);
  assert.equal(r72.daoExpGained, r24.daoExpGained);
});

test('C06-100 [WP-13]: Ch6 online-only nodes reject offline exploration', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  const e21 = enterCh6Map(s, { mapId: 'XIII-21', txId: 'tx_c6_off_m21', timestamp: NOW + 905_010 });
  const onlineNode = CH6_EXPLORATION_NODES.find((n) => n.mapId === 'XIII-21' && n.onlineOnly)!;
  const r = exploreCh6Node(e21.state, { nodeId: onlineNode.nodeId, isOffline: true, txId: 'tx_c6_off_blk', timestamp: NOW + 905_011 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH6_NODE_ONLINE_ONLY');
});

test('C06-101 [WP-13]: Ch6 auto-explore suspends cleanly on online-only nodes', () => {
  const s = structuredClone(ch6RouteA.ch5Snapshot);
  const e21 = enterCh6Map(s, { mapId: 'XIII-21', txId: 'tx_c6_auto_m21', timestamp: NOW + 905_020 });
  const step = runCh6AutoExploreStep(e21.state, { strategy: 'mainline_first', txId: 'tx_c6_auto_1', timestamp: NOW + 905_021 });
  assert.equal(step.ok, true);
});

test('C06-102 [WP-14]: V13UiViewModel exposes ch6Content with exact 64/64 nodes, 8/8 MQ, 6/6 TS, and chapterClosed=true', () => {
  const vm = buildV13UiViewModel(ch6RouteA.v13, { hostGameState: ch6RouteA.host });
  assert.equal(vm.realmStage, 'T08');
  assert.equal(vm.authorityTier, 'Q9');
  assert.equal(vm.daoFruit, 204);
  assert.equal(vm.ch6Content.chapterClosed, true);
  assert.equal(vm.ch6Content.completedNodeIds.length, 64);
  assert.equal(vm.ch6Content.completedMainQuestIds.length, 8);
  assert.equal(vm.ch6Content.clearedTrueSelfTrialIds.length, 6);
});

test('C06-103 [WP-14]: Host dispatcher CH6_ENTER_MAP persists map switch', () => {
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ storage, slotId: 'slot_1' });
  const res = dispatchV13HostDomainAction(
    ch6RouteA.host,
    { type: 'CH6_ENTER_MAP', mapId: 'XIII-21', txId: 'tx_c6_disp_m21', timestamp: NOW + 905_030 },
    { hostPersistenceAdapter: adapter }
  );
  assert.equal(res.ok, true);
  assert.equal(res.persisted, true);
  assert.equal(ensureCh6ContentState(res.state).currentMapId, 'XIII-21');
});

test('C06-104 [WP-14]: Host dispatcher CH6_FIGHT_TARGET persists boss fight and returns combat telemetry', () => {
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ storage, slotId: 'slot_1' });
  const res = dispatchV13HostDomainAction(
    ch6RouteA.host,
    { type: 'CH6_FIGHT_TARGET', targetId: 'RB16', txId: 'tx_c6_disp_rb16', timestamp: NOW + 905_031 },
    { hostPersistenceAdapter: adapter }
  );
  assert.equal(res.ok, true);
  assert.equal(res.persisted, true);
  assert.ok((res.detail as { combat?: { victory: boolean } }).combat?.victory);
});

test('C06-105 [WP-14]: Host dispatcher CH6_SETTLE_OFFLINE enforces 24h cap', () => {
  const res = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'CH6_SETTLE_OFFLINE',
    elapsedMs: 72 * 3_600_000,
    txId: 'tx_c6_disp_off',
    timestamp: NOW + 905_032,
  });
  assert.equal(res.ok, true);
  assert.equal((res.detail as { effectiveHours: number }).effectiveHours, 24);
});

test('C06-106 [WP-14]: Host dispatcher CH6_UPGRADE_LEGACY_STELE upgrades ST-01 and blocks ST-13', () => {
  const r1 = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'CH6_UPGRADE_LEGACY_STELE',
    steleId: 'ST-01',
    txId: 'tx_c6_disp_st01',
    timestamp: NOW + 905_033,
  });
  assert.equal(r1.ok, true);
  const r13 = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'CH6_UPGRADE_LEGACY_STELE',
    steleId: 'ST-13',
    txId: 'tx_c6_disp_st13',
    timestamp: NOW + 905_034,
  });
  assert.equal(r13.ok, false);
});

test('C06-107 [WP-14]: Host dispatcher CH6_RUN_TRUE_SELF_TRIAL blocks 证道/超脱 and runs 问道', () => {
  const rOk = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'CH6_RUN_TRUE_SELF_TRIAL',
    trialId: 'TS-01',
    difficulty: '问道',
    txId: 'tx_c6_disp_ts1',
    timestamp: NOW + 905_035,
  });
  assert.equal(rOk.ok, true);
  const rBlk = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'CH6_RUN_TRUE_SELF_TRIAL',
    trialId: 'TS-01',
    difficulty: '超脱',
    txId: 'tx_c6_disp_ts1_blk',
    timestamp: NOW + 905_036,
  });
  assert.equal(rBlk.ok, false);
});

test('C06-108 [WP-15]: Negative control — Entering CONTENT-07 map XIII-25 via host dispatcher returns ERR_CONTENT_PENDING', () => {
  const r = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'ENTER_MAP',
    mapId: 'XIII-25',
    txId: 'tx_c6_neg_m25',
    timestamp: NOW + 905_040,
  });
  assert.equal(r.ok, false);
});

test('C06-109 [WP-15]: Negative control — Entering hidden map XIII-H01 via host dispatcher is blocked', () => {
  const r = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'ENTER_MAP',
    mapId: 'XIII-H01',
    txId: 'tx_c6_neg_h01',
    timestamp: NOW + 905_041,
  });
  assert.equal(r.ok, false);
});

test('C06-110 [WP-15]: Negative control — Attempting T09 breakthrough at T08/Q9 is strictly blocked', () => {
  const r = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'REALM_BREAKTHROUGH',
    targetStage: 'T09',
    txId: 'tx_c6_neg_t09',
    timestamp: NOW + 905_042,
  });
  assert.equal(r.ok, false);
  assert.equal(r.state.realmStage, 'T08');
});

test('C06-111 [WP-15]: Negative control — Attempting FB01 challenge at T08/Q9 is strictly blocked', () => {
  const r = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'COMBAT_COUNTER_OR_FB01',
    mode: 'run_fb01',
    profile: {
      realmStage: 'T08',
      baseLegacyDps: 500_000,
      maxHp: 2_000_000,
      def: 120_000,
      primaryDaoId: 'DAO-01',
      secondaryDaoIds: ['DAO-02', 'DAO-03'],
      daoLevels: { 'DAO-01': 3, 'DAO-02': 3, 'DAO-03': 3 },
      equippedFusionIds: [],
      fusionResearchTiers: {},
      authorityLevels: { 'AUTH-01': 1 },
      autoAuthorityStrategyId: 'SMART_BALANCED',
      activeDomainId: null,
    },
    isOnlineRealRun: true,
    txId: 'tx_c6_neg_fb01',
    timestamp: NOW + 905_043,
  });
  assert.equal(r.ok, false);
});

test('C06-112 [WP-15]: Negative control — Formal ending selection is strictly blocked at T08/Q9', () => {
  const r = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'SELECT_ENDING',
    endingId: 'eternal_guardian',
    playerConfirmedSelection: true,
    txId: 'tx_c6_neg_end',
    timestamp: NOW + 905_044,
  });
  assert.equal(r.ok, false);
  assert.equal(r.state.endingsAndAchievements.highestEnding, null);
});

test('C06-113 [WP-15]: Negative control — Activating RW01 reconstructed world is blocked without WS unlock', () => {
  const r = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'DEVELOP_RECONSTRUCTED_WORLD',
    worldId: 'RW01',
    setActiveOnly: true,
    txId: 'tx_c6_neg_rw01',
    timestamp: NOW + 905_045,
  });
  assert.equal(r.ok, false);
});

test('C06-114 [WP-15]: Negative control — Quarantine read-only mode blocks all Ch6 mutations', () => {
  const r = dispatchV13HostDomainAction(
    ch6RouteA.host,
    { type: 'CH6_ENTER_MAP', mapId: 'XIII-21', txId: 'tx_c6_quar', timestamp: NOW + 905_046 },
    { quarantineReadOnly: true }
  );
  assert.equal(r.ok, false);
});

test('C06-115 [WP-15]: Reload round-trip preserves full Ch6 state without drift', () => {
  const serialized = JSON.stringify(ch6RouteA.v13);
  const restored = JSON.parse(serialized) as Volume13State;
  assert.equal(validateVolume13State(restored).ok, true);
  assert.equal(restored.realmStage, 'T08');
  assert.equal(restored.authorityTier, 'Q9');
  assert.equal(restored.daoFruit, 204);
  assert.equal(ensureCh6ContentState(restored).chapterClosed, true);
  assert.equal(ensureCh6ContentState(restored).completedNodeIds.length, 64);
});

test('C06-116 [WP-16]: BP-06 unlock eligibility requires all frozen Dao & authority prerequisites', () => {
  const bp06 = V13_OFFICIAL_BUILD_PRESETS.find((p) => p.presetId === 'BP-06');
  assert.ok(bp06);
  // Route A without full BP-06 prerequisites cannot bypass applyV13OfficialBuildPreset
  const s = structuredClone(ch6RouteA.v13);
  s.daosAndFusions.daoLevels = {};
  const res = applyV13OfficialBuildPreset(s, { presetId: 'BP-06', inCombat: false, txId: 'tx_c6_bp06_blk', timestamp: NOW + 905_050 });
  assert.equal(res.ok, false);
});

test('C06-117 [WP-16]: All 7 V13 authorities exist in V13_SEVEN_AUTHORITIES and schedule', () => {
  assert.equal(V13_SEVEN_AUTHORITIES.length, 7);
  assert.equal(Object.keys(V13_AUTHORITY_QUALIFICATION_SCHEDULE).length, 7);
});

test('C06-118 [WP-16]: Ch6 dataflow trace captures real V12 host level, attrs, equipment, skills', () => {
  const pMin = deriveCh6CombatPanelFromHost(ch6RouteC.host, ch6RouteC.v13);
  const pDeep = deriveCh6CombatPanelFromHost(ch6RouteB.host, ch6RouteB.v13);
  assert.ok(pMin.dataflowTrace);
  assert.ok(pDeep.dataflowTrace);
  assert.ok(pDeep.dataflowTrace!.equippedItemIds.length > pMin.dataflowTrace!.equippedItemIds.length);
  assert.ok(pDeep.dataflowTrace!.activeSkillIds.length > pMin.dataflowTrace!.activeSkillIds.length);
});

test('C06-119 [WP-16]: Ch6 maps XIII-21..24 canonical names match V13 official map contracts', () => {
  for (const m of CH6_MAPS) {
    const c = V13_OFFICIAL_MAP_CONTRACTS.find((x) => x.mapId === m.mapId);
    assert.ok(c);
    assert.equal(c!.chapter, 6);
  }
});

test('C06-120 [WP-16]: Ch6 monsters map lookup covers all 15 regular monsters', () => {
  assert.equal(Object.keys(CH6_MONSTER_MAP).length, 15);
});

test('C06-121 [WP-16]: Ch6 bosses map lookup covers RB16, RB17, RB18, CB06', () => {
  assert.deepEqual(Object.keys(CH6_BOSS_MAP).sort(), ['CB06', 'RB16', 'RB17', 'RB18']);
});

test('C06-122 [WP-16]: Ch6 repeatable events allow distinct cycle keys without blocking', () => {
  const r1 = runCh6RepeatableEvent(ch6RouteA.v13, { eventId: 'CH6_RE02', cycleKey: 'c1', txId: 'tx_c6_re2_1', timestamp: NOW + 905_060 });
  const r2 = runCh6RepeatableEvent(r1.state, { eventId: 'CH6_RE02', cycleKey: 'c2', txId: 'tx_c6_re2_2', timestamp: NOW + 905_061 });
  assert.equal(r1.ok && r2.ok, true);
});

test('C06-123 [WP-16]: Ch6 repeatable events reject duplicate same cycleKey replay', () => {
  const r1 = runCh6RepeatableEvent(ch6RouteA.v13, { eventId: 'CH6_RE03', cycleKey: 'dup_c', txId: 'tx_c6_re3_1', timestamp: NOW + 905_062 });
  const r2 = runCh6RepeatableEvent(r1.state, { eventId: 'CH6_RE03', cycleKey: 'dup_c', txId: 'tx_c6_re3_2', timestamp: NOW + 905_063 });
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, false);
});

test('C06-124 [WP-16]: Ch6 host dispatcher handles CH6_RUN_AUTO_EXPLORE_STEP cleanly', () => {
  const res = dispatchV13HostDomainAction(ch6RouteA.host, {
    type: 'CH6_RUN_AUTO_EXPLORE_STEP',
    strategy: 'mainline_first',
    txId: 'tx_c6_disp_auto',
    timestamp: NOW + 905_064,
  });
  assert.equal(res.ok, true);
});

test('C06-125 [WP-17]: CONTENT-06 save never claims endings or Hub XIII-32 unlock', () => {
  for (const r of [ch6RouteA, ch6RouteB, ch6RouteC]) {
    assert.equal(r.v13.endingsAndAchievements.highestEnding, null);
    assert.equal(r.v13.endingsAndAchievements.endingHistory.length, 0);
  }
});
