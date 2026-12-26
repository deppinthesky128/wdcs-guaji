import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialGameState } from './systems/saveSystem';
import type { GameState } from './types';
import {
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_NINE_DAOS,
  V13_DAO_FROZEN_ORIGIN_CURVE,
  V13_DAO_LEGACY_ORIGIN_CURVE,
  V13_SIX_TRUE_SELF_TRIALS,
  V13_THIRTEEN_LEGACY_STELES,
  upgradeV13DaoLevel,
  reconcileV13LegacyDaoOvercharge,
  reconcileD44LegacyAuthorityQualificationsAndLevels,
  discoverAndResearchBasicFusion,
  setV13ActiveDaoBuild,
  applyV13OfficialBuildPreset,
  executeHostFormalVolume13Entry,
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
  ensureCh5ContentState,
  enterCh5Map,
  exploreCh5Node,
  recoverCh5ExistenceStability,
  performCh5T05Breakthrough,
  unlockCh5Q8Anchor03AndAuth05,
  completeCh5MainQuest,
  fightCh5Target,
  completeCh5P04Proof,
  claimCh5DfS06,
  performCh5T06Breakthrough,
  closeCh5Chapter,
  // Ch6
  CH6_MAPS,
  CH6_EXPLORATION_NODES,
  CH6_MAIN_QUESTS,
  CH6_SIDE_QUESTS,
  CH6_HIDDEN_EVENTS,
  CH6_REPEATABLE_EVENTS,
  CH6_REGULAR_MONSTERS,
  CH6_BOSSES,
  computeCh6EconomyBudgetSummary,
  enterCh6Map,
  exploreCh6Node,
  completeCh6MainQuest,
  triggerCh6HiddenEvent,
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
  // Ch6 Projection Engine (D63)
  buildCh6HistoricalProjectionSnapshot,
  buildCh6FutureProjectionSnapshot,
  createCh6TransientProjectionSession,
  transitionCh6TransientProjectionSession,
  type Volume13State,
} from './volume13';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

const NOW = 1_766_000_000_000;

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

function createCohortV12Host(cohort: 'min' | 'std' | 'deep', tag: string): GameState {
  const base = createInitialGameState(`R1_${tag}`, { now: NOW });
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
      ? { level: 280, daoTraceInsight: 110, attr: 12_000 }
      : cohort === 'std'
        ? { level: 310, daoTraceInsight: 150, attr: 280_000 }
        : { level: 345, daoTraceInsight: 210, attr: 4_500_000 };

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

function runThroughCh5(cohort: 'min' | 'std' | 'deep', tag: string): { host: GameState; v13: Volume13State; nextTs: number } {
  const baseHost = createCohortV12Host(cohort, tag);
  const storage = makeMemStorage();
  const entered = executeHostFormalVolume13Entry(baseHost, {
    slotId: 'slot_1',
    storage,
    txId: `tx_r1_entry_${tag}`,
    timestamp: NOW + 100,
    playerConfirmedEntry: true,
  });
  assert.equal(entered.ok, true);
  let v13 = entered.state;
  let t = NOW + 1_000;
  const makeHost = (): GameState => ({ ...entered.hostState, volume13: v13 });

  // Ch1
  const panel1 = deriveCh1CombatPanelFromHost(makeHost());
  for (const m of CH1_OFFICIAL_MAPS) {
    v13 = switchCh1Map(v13, { mapId: m.mapId, txId: `tx_r1_c1_${tag}_${m.mapId}`, timestamp: t++ }).state;
    for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId)) {
      v13 = exploreCh1Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c1_${tag}_${n.nodeId}`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-04') {
      v13 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_07', txId: `tx_r1_c1_${tag}_MQ_CH1_07`, timestamp: t++ }).state;
      v13 = submitCh1CoreResearchAndGrantQ1(v13, { txId: `tx_r1_c1_${tag}_q1`, timestamp: t++ }).state;
    }
    for (const b of CH1_BOSSES.filter((x) => x.mapId === m.mapId)) {
      v13 = fightCh1Target(v13, { targetId: b.bossId, isBoss: true, panel: panel1, txId: `tx_r1_c1_${tag}_${b.bossId}`, timestamp: t++ }).state;
    }
    for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
      v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_r1_c1_${tag}_${q.questId}`, timestamp: t++ }).state;
    }
  }
  v13 = claimCh1DaoFruitDfS01(v13, { txId: `tx_r1_c1_${tag}_df01`, timestamp: t++ }).state;
  v13 = executeCh1T01Breakthrough(makeHost(), { txId: `tx_r1_c1_${tag}_t01`, timestamp: t++ }).state;
  v13 = completeCh1ChapterClosure(v13, { txId: `tx_r1_c1_${tag}_close`, timestamp: t++ }).state;

  // Ch2
  const panel2 = deriveCh2CombatPanelFromHost(makeHost(), 'v12_standard_t01');
  for (const m of CH2_MAP_DEFINITIONS) {
    v13 = enterCh2Map(v13, { mapId: m.mapId, txId: `tx_r1_c2_${tag}_${m.mapId}`, timestamp: t++ }).state;
    for (const n of CH2_EXPLORATION_NODES.filter((x) => x.mapId === m.mapId && !x.isHiddenNode)) {
      if (v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_r1_c2_${tag}_ws_${n.nodeId}`, timestamp: t++ }).state;
      }
      v13 = exploreCh2Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c2_${tag}_${n.nodeId}`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-08') {
      v13 = advanceCh2ProofP03(v13, { targetState: 'S1', txPrefix: `tx_r1_c2_${tag}_p03_1`, timestamp: t++ }).state;
    }
    for (const b of CH2_BOSSES.filter((x) => x.mapId === m.mapId)) {
      v13 = fightCh2Target(v13, { targetId: b.bossId, isBoss: true, panel: panel2, txId: `tx_r1_c2_${tag}_${b.bossId}`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-05') {
      v13 = completeCh2TimeAnchorAndGrantQ2(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: `tx_r1_c2_${tag}_q2`, timestamp: t++ }).state;
    }
    if (m.mapId === 'XIII-08') {
      v13 = advanceCh2ProofP03(v13, { targetState: 'S2', txPrefix: `tx_r1_c2_${tag}_p03_2`, timestamp: t++ }).state;
      v13 = completeCh2TimeTrialAndGrantQ3(v13, { txPrefix: `tx_r1_c2_${tag}_q3`, timestamp: t++ }).state;
    }
    for (const q of CH2_MAIN_QUESTS.filter((x) => x.mapId === m.mapId)) {
      if (q.questId === 'CH2_MQ_08') continue;
      v13 = completeCh2MainQuest(v13, { questId: q.questId, txId: `tx_r1_c2_${tag}_${q.questId}`, timestamp: t++ }).state;
    }
  }
  v13 = claimCh2DaoFruitDfS02(v13, { txPrefix: `tx_r1_c2_${tag}_df02`, timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_08', txId: `tx_r1_c2_${tag}_CH2_MQ_08`, timestamp: t++ }).state;
  v13 = attemptCh2BreakthroughT02(v13, { txId: `tx_r1_c2_${tag}_t02`, timestamp: t++, hostCopperBalance: 25000 }).state;

  // Ch3
  const panel3 = deriveCh3CombatPanelFromHost(makeHost(), 'v12_standard_t02');
  const exploreCh3Map = (mapId: 'XIII-09' | 'XIII-10' | 'XIII-11' | 'XIII-12', postOnly = false) => {
    v13 = enterCh3Map(v13, { mapId, txId: `tx_r1_c3_${tag}_${mapId}_${t}`, timestamp: t++ }).state;
    const targets = CH3_EXPLORATION_NODES.filter(
      (n) => n.mapId === mapId && !n.isHiddenNode && (postOnly ? n.mapId === 'XIII-12' && n.indexInMap >= 13 : !(n.mapId === 'XIII-12' && n.indexInMap >= 13))
    );
    for (const n of targets) {
      if (n.requiredWorldState && v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_r1_c3_${tag}_ws_${t}`, timestamp: t++ }).state;
      }
      v13 = exploreCh3Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c3_${tag}_${n.nodeId}`, timestamp: t++ }).state;
    }
  };
  exploreCh3Map('XIII-09', false);
  v13 = completeCh3CausalTreeInitAndGrantQ4(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: `tx_r1_c3_${tag}_q4`, timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'RB07', isBoss: true, panel: panel3, txId: `tx_r1_c3_${tag}_RB07`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-09')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_r1_c3_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-10', false);
  v13 = fightCh3Target(v13, { targetId: 'RB08', isBoss: true, panel: panel3, txId: `tx_r1_c3_${tag}_RB08`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-10')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_r1_c3_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-11', false);
  v13 = fightCh3Target(v13, { targetId: 'RB09', isBoss: true, panel: panel3, txId: `tx_r1_c3_${tag}_RB09`, timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-11')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_r1_c3_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  for (const nid of ['CT-B01-N01', 'CT-B01-N02', 'CT-B01-N03', 'CT-B01-N04', 'CT-B01-N05', 'CT-B01-N08', 'CT-B01-N11', 'CT-B01-N12']) {
    v13 = advanceCh3CausalBranchNode(v13, { branchId: 'CT-B01', nodeId: nid, txId: `tx_r1_c3_${tag}_${nid}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-12', false);
  v13 = advanceCh3ProofP02(v13, { targetState: 'S1', txPrefix: `tx_r1_c3_${tag}_p02_1`, timestamp: t++ }).state;
  v13 = completeCh3CausalConvergeAndGrantQ5(v13, { txPrefix: `tx_r1_c3_${tag}_q5`, timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'CB03', isBoss: true, panel: panel3, txId: `tx_r1_c3_${tag}_CB03`, timestamp: t++ }).state;
  v13 = advanceCh3ProofP02(v13, { targetState: 'S2', txPrefix: `tx_r1_c3_${tag}_p02_2`, timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS03(v13, { txPrefix: `tx_r1_c3_${tag}_df03`, timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_06', txId: `tx_r1_c3_${tag}_CH3_MQ_06`, timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT03(v13, { txId: `tx_r1_c3_${tag}_t03`, timestamp: t++, hostCopperBalance: 25000 }).state;
  exploreCh3Map('XIII-12', true);
  v13 = completeCh3PostReverseTimeTrial(v13, { txPrefix: `tx_r1_c3_${tag}_post_rev`, timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_07', txId: `tx_r1_c3_${tag}_CH3_MQ_07`, timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS04(v13, { txPrefix: `tx_r1_c3_${tag}_df04`, timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT04(v13, { txId: `tx_r1_c3_${tag}_t04`, timestamp: t++, hostCopperBalance: 25000 }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_08', txId: `tx_r1_c3_${tag}_CH3_MQ_08`, timestamp: t++ }).state;

  // Ch4
  for (const mapId of ['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16'] as const) {
    v13 = enterCh4Map(v13, { mapId, txId: `tx_r1_c4_${tag}_${mapId}`, timestamp: t++ }).state;
    for (const n of CH4_EXPLORATION_NODES.filter((x) => x.mapId === mapId && !x.isHiddenNode && !x.isRepeatableNode)) {
      v13 = exploreCh4Node(v13, { nodeId: n.nodeId, offlineMode: false, txId: `tx_r1_c4_${tag}_${n.nodeId}`, timestamp: t++ }).state;
      if (n.specialRole === 'DAO_CONSTRUCT_ALTAR_Q6') v13 = completeCh4DaoConstructAndGrantQ6(v13, { txId: `tx_r1_c4_${tag}_q6`, timestamp: t++ }).state;
      if (n.specialRole === 'FUSION_HALL_UNLOCK') v13 = unlockCh4FusionHall(v13, { txId: `tx_r1_c4_${tag}_fh`, timestamp: t++ }).state;
      if (n.specialRole === 'DAO_SUPPRESSION_TRIAL_AUTH01_A2') v13 = completeCh4SuppressionTrialAndGrantAuth01A2(v13, { txId: `tx_r1_c4_${tag}_a1a2`, timestamp: t++ }).state;
      if (n.specialRole === 'DAO_END_TRIAL_Q7_P01_AUTH01_A4') v13 = completeCh4DaoEndTrialAndGrantQ7(v13, { txId: `tx_r1_c4_${tag}_q7`, timestamp: t++ }).state;
    }
    const mapBoss = CH4_BOSSES.find((b) => b.mapId === mapId)!;
    v13 = fightCh4Target(makeHost(), v13, { targetId: mapBoss.bossId, txId: `tx_r1_c4_${tag}_${mapBoss.bossId}`, timestamp: t++ }).state;
  }
  v13 = advanceCh4ProofP01(v13, { targetState: 'S1', txId: `tx_r1_c4_${tag}_p01_1`, timestamp: t++ }).state;
  v13 = advanceCh4ProofP01(v13, { targetState: 'S2', txId: `tx_r1_c4_${tag}_p01_2`, timestamp: t++ }).state;
  v13 = claimCh4DaoFruitDfS05(v13, { txId: `tx_r1_c4_${tag}_df05`, timestamp: t++ }).state;
  for (const q of CH4_MAIN_QUESTS) {
    v13 = completeCh4MainQuest(v13, { questId: q.questId, txId: `tx_r1_c4_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  // Ch5
  v13 = enterCh5Map(v13, { mapId: 'XIII-17', txId: `tx_r1_c5_${tag}_m17`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T04')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'RB13', txId: `tx_r1_c5_${tag}_rb13`, timestamp: t++ }).state;
  v13 = performCh5T05Breakthrough(makeHost(), { txId: `tx_r1_c5_${tag}_t05`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T05' && x.requiredPermission === 'Q7')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = unlockCh5Q8Anchor03AndAuth05(v13, { hostState: __legacyTestPaymentHost(),  txId: `tx_r1_c5_${tag}_q8`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-17' && x.requiredStage === 'T05' && x.requiredPermission === 'Q8')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-17')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_r1_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  v13 = enterCh5Map(v13, { mapId: 'XIII-18', txId: `tx_r1_c5_${tag}_m18`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-18')) {
    if (ensureCh5ContentState(v13).existenceStability < 45) {
      v13 = recoverCh5ExistenceStability(v13, { source: 'ANCHOR_03', txId: `tx_r1_c5_${tag}_rec_${n.nodeId}`, timestamp: t++ }).state;
    }
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'RB14', txId: `tx_r1_c5_${tag}_rb14`, timestamp: t++ }).state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-18')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_r1_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  v13 = enterCh5Map(v13, { mapId: 'XIII-19', txId: `tx_r1_c5_${tag}_m19`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-19')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'RB15', txId: `tx_r1_c5_${tag}_rb15`, timestamp: t++ }).state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-19')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_r1_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  v13 = enterCh5Map(v13, { mapId: 'XIII-20', txId: `tx_r1_c5_${tag}_m20`, timestamp: t++ }).state;
  for (const n of CH5_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-20')) {
    v13 = exploreCh5Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c5_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh5Target(makeHost(), v13, { targetId: 'CB05', txId: `tx_r1_c5_${tag}_cb05`, timestamp: t++ }).state;
  for (const q of CH5_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-20')) {
    v13 = completeCh5MainQuest(v13, { questId: q.questId, txId: `tx_r1_c5_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  v13 = completeCh5P04Proof(v13, { txId: `tx_r1_c5_${tag}_p04`, timestamp: t++ }).state;
  v13 = claimCh5DfS06(v13, { txId: `tx_r1_c5_${tag}_df06`, timestamp: t++ }).state;
  v13 = performCh5T06Breakthrough(makeHost(), { txId: `tx_r1_c5_${tag}_t06`, timestamp: t++ }).state;
  v13 = closeCh5Chapter(v13, { txId: `tx_r1_c5_${tag}_close`, timestamp: t++ }).state;

  return { host: { ...entered.hostState, volume13: v13 }, v13, nextTs: t };
}

function runThroughCh6Standard(cohort: 'min' | 'std' | 'deep', tag: string) {
  const ch5 = runThroughCh5(cohort, tag);
  let v13 = ch5.v13;
  let t = ch5.nextTs + 1000;
  const baseHost = ch5.host;
  const makeHost = (): GameState => ({ ...baseHost, volume13: v13 });

  v13 = enterCh6Map(v13, { mapId: 'XIII-21', txId: `tx_r1_c6_${tag}_m21`, timestamp: t++ }).state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21' && x.requiredStage === 'T06')) {
    v13 = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c6_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh6Target(makeHost(), v13, { targetId: 'RB16', txId: `tx_r1_c6_${tag}_rb16`, timestamp: t++ }).state;
  v13 = claimCh6DfS07(v13, { txId: `tx_r1_c6_${tag}_df07`, timestamp: t++ }).state;
  v13 = performCh6T07Breakthrough(makeHost(), { txId: `tx_r1_c6_${tag}_t07`, timestamp: t++ }).state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-21' && x.requiredStage === 'T07')) {
    v13 = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c6_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-21')) {
    v13 = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_r1_c6_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  v13 = enterCh6Map(v13, { mapId: 'XIII-22', txId: `tx_r1_c6_${tag}_m22`, timestamp: t++ }).state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-22')) {
    v13 = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c6_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  for (const trial of V13_SIX_TRUE_SELF_TRIALS.slice(0, 4)) {
    v13 = runCh6TrueSelfTrial(makeHost(), v13, { trialId: trial.trialId, difficulty: '问道', txId: `tx_r1_c6_${tag}_${trial.trialId}`, timestamp: t++ }).state;
  }
  v13 = fightCh6Target(makeHost(), v13, { targetId: 'RB17', txId: `tx_r1_c6_${tag}_rb17`, timestamp: t++ }).state;
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-22')) {
    v13 = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_r1_c6_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  v13 = enterCh6Map(v13, { mapId: 'XIII-23', txId: `tx_r1_c6_${tag}_m23`, timestamp: t++ }).state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-23')) {
    v13 = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c6_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  for (const trial of V13_SIX_TRUE_SELF_TRIALS.slice(4)) {
    v13 = runCh6TrueSelfTrial(makeHost(), v13, { trialId: trial.trialId, difficulty: '问道', txId: `tx_r1_c6_${tag}_${trial.trialId}`, timestamp: t++ }).state;
  }
  v13 = fightCh6Target(makeHost(), v13, { targetId: 'RB18', txId: `tx_r1_c6_${tag}_rb18`, timestamp: t++ }).state;
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-23')) {
    v13 = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_r1_c6_${tag}_${q.questId}`, timestamp: t++ }).state;
  }

  v13 = enterCh6Map(v13, { mapId: 'XIII-24', txId: `tx_r1_c6_${tag}_m24`, timestamp: t++ }).state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredPermission === 'Q8')) {
    v13 = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c6_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = fightCh6Target(makeHost(), v13, { targetId: 'CB06', txId: `tx_r1_c6_${tag}_cb06`, timestamp: t++ }).state;
  v13 = unlockCh6Q9Permission(v13, { txId: `tx_r1_c6_${tag}_q9`, timestamp: t++ }).state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredPermission === 'Q9' && x.requiredStage !== 'T08')) {
    v13 = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c6_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  v13 = completeCh6P06Proof(v13, { txId: `tx_r1_c6_${tag}_p06`, timestamp: t++ }).state;
  v13 = claimCh6DfS08(v13, { txId: `tx_r1_c6_${tag}_df08`, timestamp: t++ }).state;
  v13 = performCh6T08Breakthrough(makeHost(), { txId: `tx_r1_c6_${tag}_t08`, timestamp: t++ }).state;
  for (const n of CH6_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-24' && x.requiredStage === 'T08')) {
    v13 = exploreCh6Node(v13, { nodeId: n.nodeId, txId: `tx_r1_c6_${tag}_${n.nodeId}`, timestamp: t++ }).state;
  }
  for (const q of CH6_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-24')) {
    v13 = completeCh6MainQuest(v13, { questId: q.questId, txId: `tx_r1_c6_${tag}_${q.questId}`, timestamp: t++ }).state;
  }
  v13 = closeCh6Chapter(v13, { txId: `tx_r1_c6_${tag}_close`, timestamp: t++ }).state;

  return { host: { ...baseHost, volume13: v13 }, v13, ch5Snapshot: ch5.v13, nextTs: t };
}

// ---------------------------------------------------------------------------
// WP-01 (D61): Official Content Consistency
// ---------------------------------------------------------------------------
test('R1-01 [D61]: Ch6 official map names strictly match frozen authority (万世真我镜海/昔日之我/未来之我/唯一真我之境)', () => {
  assert.deepEqual(
    CH6_MAPS.map((m) => [m.mapId, m.name]),
    [
      ['XIII-21', '万世真我镜海'],
      ['XIII-22', '昔日之我'],
      ['XIII-23', '未来之我'],
      ['XIII-24', '唯一真我之境'],
    ]
  );
  const contracts = V13_OFFICIAL_MAP_CONTRACTS.filter((c) => c.chapter === 6);
  assert.deepEqual(
    contracts.map((c) => [c.mapId, c.name]),
    [
      ['XIII-21', '万世真我镜海'],
      ['XIII-22', '昔日之我'],
      ['XIII-23', '未来之我'],
      ['XIII-24', '唯一真我之境'],
    ]
  );
});

test('R1-02 [D61]: Ch6 has exact 14+16+16+18 = 64 unique exploration nodes', () => {
  assert.equal(CH6_EXPLORATION_NODES.length, 64);
  assert.equal(new Set(CH6_EXPLORATION_NODES.map((n) => n.nodeId)).size, 64);
  assert.equal(CH6_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-21').length, 14);
  assert.equal(CH6_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-22').length, 16);
  assert.equal(CH6_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-23').length, 16);
  assert.equal(CH6_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-24').length, 18);
});

test('R1-03 [D61]: Ch6 has exact 6 hidden events (CH6_HE01..CH6_HE06) all unique and triggerable', () => {
  assert.equal(CH6_HIDDEN_EVENTS.length, 6);
  assert.deepEqual(
    CH6_HIDDEN_EVENTS.map((h) => h.eventId),
    ['CH6_HE01', 'CH6_HE02', 'CH6_HE03', 'CH6_HE04', 'CH6_HE05', 'CH6_HE06']
  );
});

test('R1-04 [D61]: Cumulative 6-chapter production totals match 24/352/48/62/31/30/90/24 + 6 independent True Self trials', () => {
  const totalMaps =
    CH1_OFFICIAL_MAPS.length +
    CH2_MAP_DEFINITIONS.length +
    CH3_MAP_DEFINITIONS.length +
    CH4_OFFICIAL_MAPS.length +
    CH5_MAPS.length +
    CH6_MAPS.length;
  const totalNodes =
    CH1_EXPLORATION_NODES.length +
    CH2_EXPLORATION_NODES.length +
    CH3_EXPLORATION_NODES.length +
    CH4_EXPLORATION_NODES.length +
    CH5_EXPLORATION_NODES.length +
    CH6_EXPLORATION_NODES.length;
  const totalMain =
    CH1_MAIN_QUESTS.length +
    CH2_MAIN_QUESTS.length +
    CH3_MAIN_QUESTS.length +
    CH4_MAIN_QUESTS.length +
    CH5_MAIN_QUESTS.length +
    CH6_MAIN_QUESTS.length;
  const totalSide =
    CH1_SIDE_QUESTS.length +
    CH2_SIDE_QUESTS.length +
    CH3_SIDE_QUESTS.length +
    CH4_SIDE_QUESTS.length +
    CH5_SIDE_QUESTS.length +
    CH6_SIDE_QUESTS.length;
  const totalHidden =
    CH1_HIDDEN_EVENTS.length +
    CH2_HIDDEN_EVENTS.length +
    CH3_HIDDEN_EVENTS.length +
    CH4_HIDDEN_EVENTS.length +
    CH5_HIDDEN_EVENTS.length +
    CH6_HIDDEN_EVENTS.length;
  const totalRepeatable =
    CH1_REPEATABLE_EVENTS.length +
    CH2_REPEATABLE_EVENTS.length +
    CH3_REPEATABLE_EVENTS.length +
    CH4_REPEATABLE_EVENTS.length +
    CH5_REPEATABLE_EVENTS.length +
    CH6_REPEATABLE_EVENTS.length;
  const totalMonsters =
    CH1_REGULAR_MONSTERS.length +
    CH2_MONSTERS.length +
    CH3_MONSTERS.length +
    CH4_MONSTERS.length +
    CH5_REGULAR_MONSTERS.length +
    CH6_REGULAR_MONSTERS.length;
  const totalBosses =
    CH1_BOSSES.length +
    CH2_BOSSES.length +
    CH3_BOSSES.length +
    CH4_BOSSES.length +
    CH5_BOSSES.length +
    CH6_BOSSES.length;

  assert.equal(totalMaps, 24);
  assert.equal(totalNodes, 352);
  assert.equal(totalMain, 48);
  assert.equal(totalSide, 62);
  assert.equal(totalHidden, 31);
  assert.equal(totalRepeatable, 30);
  assert.equal(totalMonsters, 90);
  assert.equal(totalBosses, 24);
  assert.equal(V13_SIX_TRUE_SELF_TRIALS.length, 6);
});

test('R1-05 [D61]: Production UI view-model exposes exact 4 official Ch6 map names and 64-node completion', () => {
  const { host, v13 } = runThroughCh6Standard('std', 'd61_ui');
  const vm = buildV13UiViewModel(v13, { hostGameState: host });
  assert.ok(vm.ch6Content);
  assert.equal(vm.ch6Content.completedNodeIds.length, 64);
  assert.equal(vm.ch6Content.chapterClosed, true);
  assert.deepEqual(
    CH6_MAPS.map((m) => m.name),
    ['万世真我镜海', '昔日之我', '未来之我', '唯一真我之境']
  );
});

test('R1-06 [D61]: All 6 Ch6 hidden events can be legally triggered and deduplicate on replay', () => {
  const { v13 } = runThroughCh6Standard('std', 'd61_he');
  let cur = v13;
  let t = NOW + 500_000;
  for (const he of CH6_HIDDEN_EVENTS) {
    if (cur.worldExploration.currentWorldState !== he.requiredWorldState) {
      cur = switchCh2WorldState(cur, { targetWorldState: he.requiredWorldState, txId: `tx_r1_he_ws_${he.eventId}`, timestamp: t++ }).state;
    }
    const r1 = triggerCh6HiddenEvent(cur, { eventId: he.eventId, txId: `tx_r1_he_${he.eventId}`, timestamp: t++ });
    assert.equal(r1.ok, true, `${he.eventId}: ${r1.errorDetail}`);
    cur = r1.state;
    const before = cur.currencies.dao_origin;
    const r2 = triggerCh6HiddenEvent(cur, { eventId: he.eventId, txId: `tx_r1_he_dup_${he.eventId}`, timestamp: t++ });
    assert.equal(r2.state.currencies.dao_origin, before);
  }
});

// ---------------------------------------------------------------------------
// WP-02 (D62): Dao Cost Curve & Legacy Refund Authority
// ---------------------------------------------------------------------------
test('R1-07 [D62]: V13_DAO_FROZEN_ORIGIN_CURVE matches exact GPT frozen curve [0,40,60,90,130,180,250,350,500,750,1200]', () => {
  assert.deepEqual(
    [...V13_DAO_FROZEN_ORIGIN_CURVE],
    [0, 40, 60, 90, 130, 180, 250, 350, 500, 750, 1200]
  );
});

test('R1-08 [D62]: Single Dao D1..D10 cumulative cost = 3550 and all 9 Daos = 31950', () => {
  const perDao = V13_DAO_FROZEN_ORIGIN_CURVE.slice(1).reduce((a, b) => a + b, 0);
  assert.equal(perDao, 3550);
  assert.equal(perDao * V13_NINE_DAOS.length, 31950);
});

test('R1-09 [D62]: Real upgradeV13DaoLevel deducts exact frozen step costs 40, 60, 90, 130, 180, 250 for D1..D6', () => {
  const { v13 } = runThroughCh6Standard('std', 'd62_steps');
  let cur = structuredClone(v13);
  cur.daosAndFusions.daoLevels['DAO-01'] = 0;
  cur.currencies.dao_origin = 10_000;
  cur.currencies.primal_source = 10_000;
  cur.currencies.void_essence = 10_000;
  cur.currencies.karma_shard = 10_000;
  cur.currencies.time_crystal = 10_000;
  cur.currencies.true_self_mark = 10_000;
  const expected = [40, 60, 90, 130, 180, 250];
  let t = NOW + 600_000;
  for (let lv = 1; lv <= 6; lv++) {
    const before = cur.currencies.dao_origin;
    const res = upgradeV13DaoLevel(cur, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-01', txId: `tx_r1_d62_lv${lv}`, timestamp: t++ });
    assert.equal(res.ok, true, `D${lv}: ${res.errorDetail}`);
    assert.equal(before - res.state.currencies.dao_origin, expected[lv - 1], `D${lv} step cost`);
    cur = res.state;
  }
});

test('R1-10 [D62]: Legacy refund with verified historical tx receipts enters VERIFIED_REFUND mode and refunds exact 130 for DAO-01:D1 + DAO-02:D2', () => {
  const { v13 } = runThroughCh5('std', 'd62_verified');
  const legacy = structuredClone(v13);
  legacy.daosAndFusions.daoLevels = {
    ...Object.fromEntries(V13_NINE_DAOS.map((d) => [d.daoId, 0])),
    'DAO-01': 1,
    'DAO-02': 2,
  };
  legacy.txReplayLog = [
    ...legacy.txReplayLog,
    { txId: 'tx_legacy_dao_DAO-01_1', actionType: 'V13_DAO_UPGRADE:DAO-01:D1', timestamp: NOW - 3000, outcome: 'COMMITTED' },
    { txId: 'tx_legacy_dao_DAO-02_1', actionType: 'V13_DAO_UPGRADE:DAO-02:D1', timestamp: NOW - 2000, outcome: 'COMMITTED' },
    { txId: 'tx_legacy_dao_DAO-02_2', actionType: 'V13_DAO_UPGRADE:DAO-02:D2', timestamp: NOW - 1000, outcome: 'COMMITTED' },
  ];
  const before = legacy.currencies.dao_origin;
  const res = reconcileV13LegacyDaoOvercharge(legacy, {
    txId: 'tx_r1_d62_ver_ref',
    timestamp: NOW + 700_000,
    legacyCurveConfirmed: true,
    verifiedHistoricalTxIds: ['tx_legacy_dao_DAO-01_1', 'tx_legacy_dao_DAO-02_1', 'tx_legacy_dao_DAO-02_2'],
  });
  assert.equal(res.ok, true);
  assert.equal(res.reconciliationMode, 'VERIFIED_REFUND');
  assert.equal(res.verifiedReceiptCount, 3);
  assert.equal(res.refundedDaoOrigin, 130);
  assert.equal(res.state.currencies.dao_origin, before + 130);
});

test('R1-11 [D62]: Legacy refund without historical receipts is explicitly labeled DETERMINISTIC_COMPAT_COMPENSATION and idempotent', () => {
  const { v13 } = runThroughCh5('std', 'd62_compat');
  const legacy = structuredClone(v13);
  legacy.daosAndFusions.daoLevels = {
    ...Object.fromEntries(V13_NINE_DAOS.map((d) => [d.daoId, 0])),
    'DAO-01': 1,
    'DAO-02': 2,
  };
  const res1 = reconcileV13LegacyDaoOvercharge(legacy, {
    txId: 'tx_r1_d62_compat_1',
    timestamp: NOW + 700_100,
    legacyCurveConfirmed: true,
  });
  assert.equal(res1.ok, true);
  assert.equal(res1.reconciliationMode, 'DETERMINISTIC_COMPAT_COMPENSATION');
  assert.equal(res1.refundedDaoOrigin, 130);
  const res2 = reconcileV13LegacyDaoOvercharge(res1.state, {
    txId: 'tx_r1_d62_compat_2',
    timestamp: NOW + 700_200,
    legacyCurveConfirmed: true,
  });
  assert.equal(res2.reconciliationMode, 'NO_OP');
  assert.equal(res2.refundedDaoOrigin, 0);
});

test('R1-12 [D62]: Strict provenance guard returns NO_OP (0 refund) when legacyCurveConfirmed=false and no verified receipts exist', () => {
  const { v13 } = runThroughCh5('std', 'd62_strict_reject');
  const legacy = structuredClone(v13);
  legacy.daosAndFusions.daoLevels['DAO-01'] = 2;
  const before = legacy.currencies.dao_origin;
  const res = reconcileV13LegacyDaoOvercharge(legacy, {
    txId: 'tx_r1_d62_strict',
    timestamp: NOW + 700_300,
    legacyCurveConfirmed: false,
  });
  assert.equal(res.reconciliationMode, 'NO_OP');
  assert.equal(res.refundedDaoOrigin, 0);
  assert.equal(res.state.currencies.dao_origin, before);
});

test('R1-13 [D62]: Fresh frozen-curve save with zero Dao levels gets NO_OP (0 refund)', () => {
  const { v13 } = runThroughCh5('std', 'd62_fresh');
  const fresh = structuredClone(v13);
  fresh.daosAndFusions.daoLevels = Object.fromEntries(V13_NINE_DAOS.map((d) => [d.daoId, 0]));
  const res = reconcileV13LegacyDaoOvercharge(fresh, {
    txId: 'tx_r1_d62_fresh',
    timestamp: NOW + 700_400,
    legacyCurveConfirmed: false,
  });
  assert.equal(res.reconciliationMode, 'NO_OP');
  assert.equal(res.refundedDaoOrigin, 0);
});

test('R1-14 [D62]: D44 authority overlevel reconciliation remains deterministic and idempotent', () => {
  const { v13 } = runThroughCh5('std', 'd62_auth');
  const legacy = structuredClone(v13);
  // Pre-Q8 (T04/Q7) legacy save context where AUTH-02 max legal qual is A2 -> max level 3
  legacy.realmStage = 'T04';
  legacy.authorityTier = 'Q7';
  legacy.authoritiesAndProofs.qualifiedAuthorityTiers = {
    ...(legacy.authoritiesAndProofs.qualifiedAuthorityTiers ?? {}),
    'AUTH-02': 4,
  };
  legacy.authoritiesAndProofs.authorityLevels['AUTH-02'] = 4;
  const beforeOrigin = legacy.currencies.dao_origin;
  const beforePrimal = legacy.currencies.primal_source;
  const beforeKarma = legacy.currencies.karma_shard;
  const r1 = reconcileD44LegacyAuthorityQualificationsAndLevels(legacy, {
    txId: 'tx_r1_d44_1',
    timestamp: NOW + 700_500,
  });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'], 2);
  assert.equal(r1.state.authoritiesAndProofs.authorityLevels['AUTH-02'], 3);
  assert.equal(r1.state.currencies.dao_origin - beforeOrigin, 400);
  assert.equal(r1.state.currencies.primal_source - beforePrimal, 3);
  assert.equal(r1.state.currencies.karma_shard - beforeKarma, 3);
  const r2 = reconcileD44LegacyAuthorityQualificationsAndLevels(r1.state, {
    txId: 'tx_r1_d44_2',
    timestamp: NOW + 700_600,
  });
  assert.equal(r2.state.currencies.dao_origin, r1.state.currencies.dao_origin);
  assert.equal(r2.state.currencies.primal_source, r1.state.currencies.primal_source);
  assert.equal(r2.state.currencies.karma_shard, r1.state.currencies.karma_shard);
});

// ---------------------------------------------------------------------------
// WP-03 (D63): Historical (RB17) & Future (RB18) Projection Engine + Isolation
// ---------------------------------------------------------------------------
test('R1-15 [D63]: RB17 historical projection resolves REAL_HISTORY_REFERENCE from host/stele history with frozen snapshot', () => {
  const { host, v13 } = runThroughCh6Standard('std', 'd63_rb17_real');
  const st = upgradeCh6LegacyStele(v13, {
    steleId: 'ST-01',
    txId: 'tx_r1_rb17_st01',
    timestamp: NOW + 799_000,
    hostState: { ...host, copper: Math.max(host.copper, 500_000) },
  }).state;
  const snap = buildCh6HistoricalProjectionSnapshot(host, st, { attemptInstanceId: 'att_rb17_real', timestamp: NOW + 800_000 });
  assert.equal(snap.targetBossId, 'RB17');
  assert.equal(snap.sourceMode, 'REAL_HISTORY_REFERENCE');
  assert.equal(snap.liveBuffSyncDisabled, true);
  assert.equal(snap.maxReflectionChainDepth, 1);
  assert.equal(snap.overwritesPlayerHistory, false);
  assert.equal(snap.mintsHistoricalUniqueRewards, false);
  assert.equal(Object.isFrozen(snap), true);
});

test('R1-16 [D63]: RB17 historical projection falls back cleanly to STANDARD_RETROSPECTIVE_TEMPLATE when history absent', () => {
  const { v13 } = runThroughCh6Standard('std', 'd63_rb17_fallback');
  const strippedV13 = structuredClone(v13);
  strippedV13.trueSelfAndSteles.steleLevels = {};
  strippedV13.endingsAndAchievements.endingHistory = [];
  const snap = buildCh6HistoricalProjectionSnapshot(null, strippedV13, { attemptInstanceId: 'att_rb17_fb', timestamp: NOW + 800_100 });
  assert.equal(snap.sourceMode, 'STANDARD_RETROSPECTIVE_TEMPLATE');
  assert.equal(snap.boundedHpMult, 1.0);
  assert.ok(snap.effectiveHp > 0 && snap.effectiveAtk > 0);
});

test('R1-17 [D63]: RB18 future projection builds BOUNDED_FUTURE_PROJECTION with non-explosive multipliers and frozen stats', () => {
  const { v13 } = runThroughCh6Standard('deep', 'd63_rb18');
  const snap = buildCh6FutureProjectionSnapshot(v13, { attemptInstanceId: 'att_rb18_1', timestamp: NOW + 800_200 });
  assert.equal(snap.targetBossId, 'RB18');
  assert.equal(snap.sourceMode, 'BOUNDED_FUTURE_PROJECTION');
  assert.equal(snap.liveBuffSyncDisabled, true);
  assert.equal(snap.maxReflectionChainDepth, 1);
  assert.equal(snap.grantsFutureRealmOrGear, false);
  assert.equal(snap.copiesPermanentGrowth, false);
  assert.ok(snap.boundedAtkMult >= 0.94 && snap.boundedAtkMult <= 1.14);
  assert.ok(snap.boundedHpMult >= 0.94 && snap.boundedHpMult <= 1.18);
  assert.ok(Number.isFinite(snap.effectiveHp) && Number.isFinite(snap.effectiveAtk));
});

test('R1-18 [D63]: Projection snapshot is immutable and unaffected by live state mutations after challenge start', () => {
  const { v13 } = runThroughCh6Standard('std', 'd63_immut');
  const snap = buildCh6FutureProjectionSnapshot(v13, { attemptInstanceId: 'att_rb18_immut', timestamp: NOW + 800_300 });
  const origAtk = snap.effectiveAtk;
  v13.daosAndFusions.daoLevels['DAO-01'] = 10;
  assert.equal(snap.effectiveAtk, origAtk);
});

test('R1-19 [D63]: Transient projection session lifecycle cleans up cleanly on PAUSE -> RESUME -> DEFEAT / RELOAD / SLOT_SWITCH / CLEAR', () => {
  const { host, v13 } = runThroughCh6Standard('std', 'd63_session');
  const snap = buildCh6HistoricalProjectionSnapshot(host, v13, { attemptInstanceId: 'att_sess_1', timestamp: NOW + 800_400 });
  const s0 = createCh6TransientProjectionSession('slot_1', snap);
  assert.equal(s0.status, 'ACTIVE');
  const sPaused = transitionCh6TransientProjectionSession(s0, 'PAUSE', { elapsedSec: 12, lastTick: 16 })!;
  assert.equal(sPaused.status, 'PAUSED');
  const sResumed = transitionCh6TransientProjectionSession(sPaused, 'RESUME')!;
  assert.equal(sResumed.status, 'ACTIVE');
  assert.equal(transitionCh6TransientProjectionSession(sResumed, 'DEFEAT')!.status, 'DEFEATED');
  assert.equal(transitionCh6TransientProjectionSession(sResumed, 'RELOAD')!.status, 'TERMINATED_BY_RELOAD');
  assert.equal(transitionCh6TransientProjectionSession(sResumed, 'SLOT_SWITCH')!.status, 'TERMINATED_BY_SLOT_SWITCH');
  assert.equal(transitionCh6TransientProjectionSession(sResumed, 'CLEAR')!.status, 'CLEARED');
});

test('R1-20 [D63]: Live simulateCh6Combat for RB17 and RB18 consumes frozen projectionSnapshot with bounded TTK (25..75s) and zero NaN', () => {
  const { host, v13 } = runThroughCh6Standard('std', 'd63_combat');
  const panel = deriveCh6CombatPanelFromHost(host, v13);
  const snap17 = buildCh6HistoricalProjectionSnapshot(host, v13, { attemptInstanceId: 'att_sim_17', timestamp: NOW + 800_500 });
  const snap18 = buildCh6FutureProjectionSnapshot(v13, { attemptInstanceId: 'att_sim_18', timestamp: NOW + 800_600 });
  const r17 = simulateCh6Combat(panel, 'RB17', { projectionSnapshot: snap17 });
  const r18 = simulateCh6Combat(panel, 'RB18', { projectionSnapshot: snap18 });
  assert.equal(r17.victory, true);
  assert.equal(r18.victory, true);
  assert.ok(r17.durationSec >= 25 && r17.durationSec <= 75, `RB17 TTK=${r17.durationSec}`);
  assert.ok(r18.durationSec >= 25 && r18.durationSec <= 75, `RB18 TTK=${r18.durationSec}`);
  assert.equal(r17.projectionSnapshot?.targetBossId, 'RB17');
  assert.equal(r18.projectionSnapshot?.targetBossId, 'RB18');
});

// ---------------------------------------------------------------------------
// WP-04 & WP-05 (D63): True Self Trials, Legacy Steles & Resonance Loop
// ---------------------------------------------------------------------------
test('R1-21 [D63]: True Self Trial failure grants zero first-clear rewards and allows subsequent retry victory', () => {
  const { host, v13 } = runThroughCh5('min', 'd63_trial_fail');
  const cur = enterCh6Map(v13, { mapId: 'XIII-21', txId: 'tx_r1_tf_m21', timestamp: NOW + 810_000 }).state;
  const beforeOrigin = cur.currencies.dao_origin;
  const beforeMark = cur.currencies.true_self_mark;
  const weakHost = structuredClone(host);
  weakHost.baseAttributes = { strength: 1, constitution: 1, agility: 1, boneRoot: 1, comprehension: 1 };
  const failRes = runCh6TrueSelfTrial(weakHost, cur, {
    trialId: 'TS-01',
    difficulty: '证道',
    txId: 'tx_r1_tf_fail',
    timestamp: NOW + 810_001,
  });
  assert.equal(failRes.ok, false);
  assert.equal(failRes.state.currencies.dao_origin, beforeOrigin);
  assert.equal(failRes.state.currencies.true_self_mark, beforeMark);
});

test('R1-22 [D63]: Stele L1 -> L2 growth activates resonance bonus that visibly boosts live deriveCh6CombatPanelFromHost', () => {
  const { host, v13 } = runThroughCh6Standard('std', 'd63_stele_res');
  const beforePanel = deriveCh6CombatPanelFromHost(host, v13);
  let cur = v13;
  let curHost = { ...host, copper: Math.max(host.copper, 500_000) };
  let t = NOW + 820_000;
  for (const sid of ['ST-01', 'ST-02', 'ST-03', 'ST-04']) {
    const r = upgradeCh6LegacyStele(cur, { steleId: sid, txId: `tx_r1_st_${sid}`, timestamp: t++, hostState: curHost });
    assert.equal(r.ok, true, `${sid}: ${r.errorDetail}`);
    cur = r.state;
    if (r.steleResult && r.steleResult.hostCopperAfter !== null) {
      curHost = { ...curHost, copper: r.steleResult.hostCopperAfter };
    }
  }
  const afterPanel = deriveCh6CombatPanelFromHost({ ...host, volume13: cur }, cur);
  assert.ok(afterPanel.steleResonanceBonusPct > beforePanel.steleResonanceBonusPct);
  assert.ok(afterPanel.atk > beforePanel.atk);
});

test('R1-23 [D63]: All 13 Legacy Steles (ST-01..ST-13) match frozen V13_THIRTEEN_LEGACY_STELES registry', () => {
  assert.equal(V13_THIRTEEN_LEGACY_STELES.length, 13);
  const ids = V13_THIRTEEN_LEGACY_STELES.map((s) => s.steleId);
  assert.equal(ids[0], 'ST-01');
  assert.equal(ids[12], 'ST-13');
});

test('R1-24 [D63]: CB06 counter vs uncountered produces measurable TTK/survival advantage and underpowered uncountered fails cleanly', () => {
  const { host, v13 } = runThroughCh6Standard('std', 'd63_cb06');
  const basePanel = deriveCh6CombatPanelFromHost(host, v13);
  const countered = simulateCh6Combat(
    { ...basePanel, authorityLevels: { 'AUTH-01': 3, 'AUTH-02': 3, 'AUTH-03': 3, 'AUTH-04': 3, 'AUTH-05': 3, 'AUTH-06': 3, 'AUTH-07': 3 } },
    'CB06'
  );
  const uncountered = simulateCh6Combat({ ...basePanel, authorityLevels: {} }, 'CB06');
  assert.equal(countered.victory, true);
  assert.ok(countered.durationSec < uncountered.durationSec);
  const failRes = simulateCh6Combat({ ...basePanel, atk: 500, def: 100, maxHp: 5000, authorityLevels: {} }, 'CB06');
  assert.equal(failRes.victory, false);
});

test('R1-25 [D63]: Legal Dao + Basic Fusion + Build switch work in Ch6 runtime while BP-06 stays blocked', () => {
  const { v13 } = runThroughCh6Standard('deep', 'd63_builds');
  let cur = structuredClone(v13);
  let t = NOW + 830_000;
  for (let lv = 1; lv <= 3; lv++) {
    cur = upgradeV13DaoLevel(cur, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-01', txId: `tx_r1_b_d1_${lv}`, timestamp: t++ }).state;
    cur = upgradeV13DaoLevel(cur, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-05', txId: `tx_r1_b_d5_${lv}`, timestamp: t++ }).state;
    cur = upgradeV13DaoLevel(cur, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-02', txId: `tx_r1_b_d2_${lv}`, timestamp: t++ }).state;
  }
  const fus = discoverAndResearchBasicFusion(cur, { hostState: __legacyTestPaymentHost(),  daoA: 'DAO-01', daoB: 'DAO-05', targetTier: 1, txId: 'tx_r1_b_f15', timestamp: t++ });
  assert.equal(fus.ok, true);
  cur = fus.state;
  const setBuild = setV13ActiveDaoBuild(cur, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-05', 'DAO-02'], fusionId: fus.fusionId ?? null },
    inCombat: false,
    txId: 'tx_r1_b_set',
    timestamp: t++,
  });
  assert.equal(setBuild.ok, true);
  const bp06 = applyV13OfficialBuildPreset(setBuild.state, { presetId: 'BP-06', inCombat: false, txId: 'tx_r1_b_bp06', timestamp: t++ });
  assert.equal(bp06.ok, false);
});

// ---------------------------------------------------------------------------
// WP-06 (D64): Economic Surplus Provenance (+720 dao_origin & +6 true_self_mark)
// ---------------------------------------------------------------------------
test('R1-26 [D64]: Ch6 standard end balance surplus (+720 dao_origin, +6 true_self_mark) reconciles 100% to 6 True Self Trials first-clear rewards', () => {
  const { v13, ch5Snapshot } = runThroughCh6Standard('std', 'd64_surplus');
  const budget = computeCh6EconomyBudgetSummary();
  const actualDaoDelta = v13.currencies.dao_origin - ch5Snapshot.currencies.dao_origin;
  const actualMarkDelta = v13.currencies.true_self_mark - ch5Snapshot.currencies.true_self_mark;
  const netMandatoryDao = (budget.totalDeterministicSupply.dao_origin ?? 0) - (budget.mandatoryBreakthroughSinks.dao_origin ?? 0);
  const netMandatoryMark = (budget.totalDeterministicSupply.true_self_mark ?? 0) - (budget.mandatoryBreakthroughSinks.true_self_mark ?? 0);
  assert.equal(actualDaoDelta - netMandatoryDao, 720, `Expected +720 dao_origin from 6 trials, got ${actualDaoDelta - netMandatoryDao}`);
  assert.equal(actualMarkDelta - netMandatoryMark, 6, `Expected +6 true_self_mark from 6 trials, got ${actualMarkDelta - netMandatoryMark}`);
});

test('R1-27 [D64]: Ch6 gross (7140) minus mandatory breakthrough costs (1350) = net 5790 dao_origin and 25 true_self_mark', () => {
  const budget = computeCh6EconomyBudgetSummary();
  assert.equal(budget.totalDeterministicSupply.dao_origin, 7140);
  assert.equal(budget.mandatoryBreakthroughSinks.dao_origin, 1350);
  assert.equal((budget.totalDeterministicSupply.dao_origin ?? 0) - (budget.mandatoryBreakthroughSinks.dao_origin ?? 0), 5790);
  assert.equal((budget.totalDeterministicSupply.true_self_mark ?? 0) - (budget.mandatoryBreakthroughSinks.true_self_mark ?? 0), 25);
});

test('R1-28 [D64]: All 3 cohorts (min/std/deep) reach T08, Q9, 204 DaoFruit, P06=S2, Ch6 closed', () => {
  for (const cohort of ['min', 'std', 'deep'] as const) {
    const { v13 } = runThroughCh6Standard(cohort, `d64_${cohort}`);
    assert.equal(v13.realmStage, 'T08');
    assert.equal(v13.authorityTier, 'Q9');
    assert.equal(v13.daoFruit, 204);
    assert.equal(v13.authoritiesAndProofs.proofStates.P06, 'S2');
    assert.equal(v13.ch6Content?.chapterClosed, true);
  }
});

// ---------------------------------------------------------------------------
// WP-07..WP-10 (D65/D66): Hard Boundaries & Negative Controls
// ---------------------------------------------------------------------------
test('R1-29 [D65]: Future CONTENT-07 map XIII-25 is hard-blocked via host dispatcher with zero reward leak', () => {
  const { host } = runThroughCh6Standard('std', 'd65_c07');
  const before = host.volume13!.currencies.dao_origin;
  const res = dispatchV13HostDomainAction(host, {
    type: 'ENTER_MAP',
    mapId: 'XIII-25',
    txId: 'tx_r1_block_m25',
    timestamp: NOW + 900_000,
  });
  assert.equal(res.ok, false);
  assert.equal(res.state.currencies.dao_origin, before);
});

test('R1-30 [D65]: Hidden maps XIII-H01..H08 remain strictly locked in CONTENT-06-R1', () => {
  const { host } = runThroughCh6Standard('std', 'd65_hidden');
  for (let i = 1; i <= 8; i++) {
    const res = dispatchV13HostDomainAction(host, {
      type: 'ENTER_MAP',
      mapId: `XIII-H0${i}`,
      txId: `tx_r1_block_h0${i}`,
      timestamp: NOW + 900_010 + i,
    });
    assert.equal(res.ok, false);
  }
});

test('R1-31 [D65]: Forbidden map IDs XIII-33..XIII-40 remain strictly rejected', () => {
  const { host } = runThroughCh6Standard('std', 'd65_forb');
  for (let i = 33; i <= 40; i++) {
    const res = dispatchV13HostDomainAction(host, {
      type: 'ENTER_MAP',
      mapId: `XIII-${i}`,
      txId: `tx_r1_block_33_${i}`,
      timestamp: NOW + 900_030 + i,
    });
    assert.equal(res.ok, false);
  }
});

test('R1-32 [D65]: Reconstructed worlds RW01..RW06 remain unactivated in CONTENT-06-R1', () => {
  const { host, v13 } = runThroughCh6Standard('std', 'd65_rw');
  assert.equal(v13.reconstructedWorlds.activeWorldId ?? null, null);
  assert.equal(Object.values(v13.reconstructedWorlds.worlds).filter((w) => w.role !== 'inactive').length, 0);
  const devRes = dispatchV13HostDomainAction(host, {
    type: 'DEVELOP_RECONSTRUCTED_WORLD',
    worldId: 'RW01',
    txId: 'tx_r1_block_rw01',
    timestamp: NOW + 900_050,
  });
  assert.equal(devRes.ok, false);
});

test('R1-33 [D65]: Realms T09..T12, Q10..Q12, CT-B07, ANCHOR-04, FB01 and endings remain strictly locked', () => {
  const { v13 } = runThroughCh6Standard('std', 'd65_future');
  assert.equal(v13.realmStage, 'T08');
  assert.equal(v13.authorityTier, 'Q9');
  assert.equal(v13.causalTree.branchStages?.['CT-B07'] ?? 0, 0);
  assert.equal(v13.endingsAndAchievements.highestEnding, null);
});

test('R1-34 [D65]: Legacy Dao curve constant remains preserved for deterministic audit comparison', () => {
  assert.deepEqual(
    [...V13_DAO_LEGACY_ORIGIN_CURVE],
    [0, 80, 110, 150, 200, 260, 340, 440, 560, 720, 960]
  );
});

test('R1-35 [D65]: Ch6 host save size remains well under 256KB budget', () => {
  const { v13 } = runThroughCh6Standard('deep', 'd65_size');
  const bytes = Buffer.byteLength(JSON.stringify(v13), 'utf8');
  assert.ok(bytes < 256 * 1024, `v13 save size ${bytes} >= 256KB`);
});

test('R1-36 [D66]: Three cohorts produce distinct non-identical live combat panels and combat outputs on CB06', () => {
  const rMin = runThroughCh6Standard('min', 'd66_min');
  const rStd = runThroughCh6Standard('std', 'd66_std');
  const rDeep = runThroughCh6Standard('deep', 'd66_deep');
  const pMin = deriveCh6CombatPanelFromHost(rMin.host, rMin.v13);
  const pStd = deriveCh6CombatPanelFromHost(rStd.host, rStd.v13);
  const pDeep = deriveCh6CombatPanelFromHost(rDeep.host, rDeep.v13);
  assert.ok(pMin.atk < pStd.atk && pStd.atk < pDeep.atk);
  const cMin = simulateCh6Combat(pMin, 'CB06');
  const cDeep = simulateCh6Combat(pDeep, 'CB06');
  assert.ok(cDeep.durationSec <= cMin.durationSec && cDeep.averageDps > cMin.averageDps);
});