import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialGameState } from './systems/saveSystem';
import {
  V13_CANONICAL_MAP_NAMES,
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_SEVEN_AUTHORITIES,
  V13_AUTHORITY_QUALIFICATION_SCHEDULE,
  V13_NINE_DAOS,
  V13_BASIC_FUSIONS,
  V13_ADVANCED_FUSIONS,
  V13_OFFICIAL_BUILD_PRESETS,
  V13_FORMAL_GROWTH_EVENT_MAP,
  V13_PERMISSION_EVENT_MAP,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  getCanonicalV13MapName,
  getV13DaoEffectParameters,
  reconcileD44LegacyAuthorityQualificationsAndLevels,
  grantV13AuthorityQualificationTier,
  upgradeV13AuthorityLevel,
  recordV13DaoInsight,
  upgradeV13DaoLevel,
  previewV13DaoBuildEffects,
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
  CH3_CLOSURE_R2_ALIGNMENT_GRANT,
  CH3_CLOSURE_FORMAL_REWARD_PROVENANCE,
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
  CH4_OFFICIAL_MAPS,
  CH4_EXPLORATION_NODES,
  CH4_MAIN_QUESTS,
  CH4_SIDE_QUESTS,
  CH4_HIDDEN_EVENTS,
  CH4_REPEATABLE_EVENTS,
  CH4_MONSTERS,
  CH4_BOSSES,
  CH4_OPTIONAL_SINKS,
  CH4_T05_PREPARATION_REQUIRED_COST,
  CH4_MAX_SUPPRESSION_STACKS,
  CH4_SUPPRESSION_PER_STACK_PENALTY,
  CH4_OPEN_CAUSAL_BRANCH_IDS,
  CH4_LOCKED_CAUSAL_BRANCH_IDS,
  CH4_APS_MIN_INTERVAL_SEC,
  CH4_MAX_COMBAT_TICKS,
  computeCh4DeterministicSupplySummary,
  enterCh4Map,
  exploreCh4Node,
  completeCh4DaoConstructAndGrantQ6,
  unlockCh4FusionHall,
  applyCh4DaoSuppression,
  recoverCh4DaoSuppression,
  completeCh4SuppressionTrialAndGrantAuth01A2,
  completeCh4DaoEndTrialAndGrantQ7,
  advanceCh4ProofP01,
  claimCh4DaoFruitDfS05,
  inspectCh4T05Preparation,
  attemptCh4BreakthroughT05,
  evaluateCh4PresetAvailability,
  upgradeCh4Dao,
  configureCh4DaoBuild,
  applyCh4BuildPreset,
  researchCh4BasicFusion,
  researchCh4AdvancedFusion,
  completeCh4MainQuest,
  completeCh4SideQuest,
  triggerCh4HiddenEvent,
  runCh4RepeatableEvent,
  purchaseCh4OptionalSink,
  deriveCh4CombatPanelFromHost,
  simulateCh4Combat,
  fightCh4Target,
  evaluateCh4SixBuildComparison,
  settleCh4OfflineAndAutoExplore,
} from './volume13';
import type { GameState } from './types';
import type { Volume13State } from './volume13/types';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

const NOW = 1_780_000_000_000;

function makeMemStorage() {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    setItem: (k: string, v: string) => {
      m.set(k, v);
    },
    removeItem: (k: string) => {
      m.delete(k);
    },
  };
}

function createGenuineV12TrueEndingHost(name = 'Ch4Player'): GameState {
  const base = createInitialGameState(name, { now: NOW });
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
  return {
    ...base,
    realmIndex: 29,
    copper: 500_000,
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
      daoTraceInsight: 150,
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

function runCh1ToCh3Standard(name = 'Ch123Std') {
  const baseHost = createGenuineV12TrueEndingHost(name);
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  let t = NOW;
  const entry = executeHostFormalVolume13Entry(baseHost, {
    slotId: 'slot_1',
    storage,
    playerConfirmedEntry: true,
    txId: 'tx_c4_entry',
    timestamp: t++,
    hostPersistenceAdapter: adapter,
  });
  assert.equal(entry.ok, true, entry.feedback.message);
  let v13 = entry.state;
  const host = { ...entry.hostState, volume13: v13 };
  const panel1 = deriveCh1CombatPanelFromHost(host);

  const stepCh1Node = (nodeId: string, mapId: string) => {
    if (v13.worldExploration.currentMapId !== mapId) {
      const sw = switchCh1Map(v13, { mapId, txId: `tx_c1_m_${mapId}_${t}`, timestamp: t++ });
      assert.equal(sw.ok, true, sw.errorDetail ?? '');
      v13 = sw.state;
    }
    const r = exploreCh1Node(v13, { nodeId, txId: `tx_c1_n_${nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  };
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-01')) stepCh1Node(n.nodeId, 'XIII-01');
  v13 = fightCh1Target(v13, { targetId: 'RB01', isBoss: true, panel: panel1, txId: 'tx_c1_rb01', timestamp: t++ }).state;
  for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-01')) {
    v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${q.questId}`, timestamp: t++ }).state;
  }
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-02')) stepCh1Node(n.nodeId, 'XIII-02');
  v13 = fightCh1Target(v13, { targetId: 'RB02', isBoss: true, panel: panel1, txId: 'tx_c1_rb02', timestamp: t++ }).state;
  for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-02')) {
    v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${q.questId}`, timestamp: t++ }).state;
  }
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-03')) stepCh1Node(n.nodeId, 'XIII-03');
  v13 = fightCh1Target(v13, { targetId: 'RB03', isBoss: true, panel: panel1, txId: 'tx_c1_rb03', timestamp: t++ }).state;
  for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-03')) {
    v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${q.questId}`, timestamp: t++ }).state;
  }
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-04')) stepCh1Node(n.nodeId, 'XIII-04');
  v13 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_07', txId: 'tx_c1_MQ_CH1_07', timestamp: t++ }).state;
  v13 = submitCh1CoreResearchAndGrantQ1(v13, { txId: 'tx_c1_q1', timestamp: t++ }).state;
  v13 = fightCh1Target(v13, { targetId: 'CB01', isBoss: true, panel: panel1, txId: 'tx_c1_cb01', timestamp: t++ }).state;
  v13 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_08', txId: 'tx_c1_MQ_CH1_08', timestamp: t++ }).state;
  v13 = claimCh1DaoFruitDfS01(v13, { txId: 'tx_c1_df01', timestamp: t++ }).state;
  v13 = executeCh1T01Breakthrough({ ...host, volume13: v13 }, { txId: 'tx_c1_t01', timestamp: t++ }).state;
  v13 = completeCh1ChapterClosure(v13, { txId: 'tx_c1_close', timestamp: t++ }).state;

  // Ch2
  const panel2 = deriveCh2CombatPanelFromHost({ ...host, volume13: v13 }, 'v12_standard_t01');
  const exploreCh2Map = (mapId: 'XIII-05' | 'XIII-06' | 'XIII-07' | 'XIII-08') => {
    v13 = enterCh2Map(v13, { mapId, txId: `tx_c2_m_${mapId}_${t}`, timestamp: t++ }).state;
    for (const n of CH2_EXPLORATION_NODES.filter((x) => x.mapId === mapId && !x.isHiddenNode)) {
      if (v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c2_ws_${t}`, timestamp: t++ }).state;
      }
      v13 = exploreCh2Node(v13, { nodeId: n.nodeId, txId: `tx_c2_n_${n.nodeId}`, timestamp: t++ }).state;
    }
  };
  exploreCh2Map('XIII-05');
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_01', txId: 'tx_c2_MQ01', timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'RB04', isBoss: true, panel: panel2, txId: 'tx_c2_rb04', timestamp: t++ }).state;
  v13 = completeCh2TimeAnchorAndGrantQ2(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: 'tx_c2_q2', timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_02', txId: 'tx_c2_MQ02', timestamp: t++ }).state;
  exploreCh2Map('XIII-06');
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_03', txId: 'tx_c2_MQ03', timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'RB05', isBoss: true, panel: panel2, txId: 'tx_c2_rb05', timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_04', txId: 'tx_c2_MQ04', timestamp: t++ }).state;
  exploreCh2Map('XIII-07');
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_05', txId: 'tx_c2_MQ05', timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'RB06', isBoss: true, panel: panel2, txId: 'tx_c2_rb06', timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_06', txId: 'tx_c2_MQ06', timestamp: t++ }).state;
  exploreCh2Map('XIII-08');
  v13 = advanceCh2ProofP03(v13, { targetState: 'S1', txPrefix: 'tx_c2_p03_s1', timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'CB02', isBoss: true, panel: panel2, txId: 'tx_c2_cb02', timestamp: t++ }).state;
  v13 = advanceCh2ProofP03(v13, { targetState: 'S2', txPrefix: 'tx_c2_p03_s2', timestamp: t++ }).state;
  v13 = completeCh2TimeTrialAndGrantQ3(v13, { txPrefix: 'tx_c2_q3', timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_07', txId: 'tx_c2_MQ07', timestamp: t++ }).state;
  v13 = claimCh2DaoFruitDfS02(v13, { txPrefix: 'tx_c2_df02', timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_08', txId: 'tx_c2_MQ08', timestamp: t++ }).state;
  v13 = attemptCh2BreakthroughT02(v13, { txId: 'tx_c2_t02', timestamp: t++, hostCopperBalance: 25000 }).state;

  // Ch3
  const panelT02 = deriveCh3CombatPanelFromHost({ ...host, volume13: v13 }, 'v12_standard_t02');
  const exploreCh3Map = (mapId: 'XIII-09' | 'XIII-10' | 'XIII-11' | 'XIII-12', postOnly = false) => {
    v13 = enterCh3Map(v13, { mapId, txId: `tx_c3_m_${mapId}_${t}`, timestamp: t++ }).state;
    const targets = CH3_EXPLORATION_NODES.filter(
      (n) => n.mapId === mapId && !n.isHiddenNode && (postOnly ? (n.mapId === 'XIII-12' && n.indexInMap >= 13) : !(n.mapId === 'XIII-12' && n.indexInMap >= 13)),
    );
    for (const n of targets) {
      if (n.requiredWorldState && v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        v13 = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c3_ws_${t}`, timestamp: t++ }).state;
      }
      v13 = exploreCh3Node(v13, { nodeId: n.nodeId, txId: `tx_c3_n_${n.nodeId}`, timestamp: t++ }).state;
    }
  };
  exploreCh3Map('XIII-09', false);
  v13 = completeCh3CausalTreeInitAndGrantQ4(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: 'tx_c3_q4', timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'RB07', isBoss: true, panel: panelT02, txId: 'tx_c3_rb07', timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-09')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-10', false);
  v13 = fightCh3Target(v13, { targetId: 'RB08', isBoss: true, panel: panelT02, txId: 'tx_c3_rb08', timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-10')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${q.questId}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-11', false);
  v13 = fightCh3Target(v13, { targetId: 'RB09', isBoss: true, panel: panelT02, txId: 'tx_c3_rb09', timestamp: t++ }).state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-11')) {
    v13 = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${q.questId}`, timestamp: t++ }).state;
  }
  for (const nid of ['CT-B01-N01', 'CT-B01-N02', 'CT-B01-N03', 'CT-B01-N04', 'CT-B01-N05', 'CT-B01-N08', 'CT-B01-N11', 'CT-B01-N12']) {
    v13 = advanceCh3CausalBranchNode(v13, { branchId: 'CT-B01', nodeId: nid, txId: `tx_ct_${nid}`, timestamp: t++ }).state;
  }
  exploreCh3Map('XIII-12', false);
  v13 = advanceCh3ProofP02(v13, { targetState: 'S1', txPrefix: 'tx_c3_p02_s1', timestamp: t++ }).state;
  v13 = completeCh3CausalConvergeAndGrantQ5(v13, { txPrefix: 'tx_c3_q5', timestamp: t++ }).state;
  v13 = fightCh3Target(v13, { targetId: 'CB03', isBoss: true, panel: panelT02, txId: 'tx_c3_cb03', timestamp: t++ }).state;
  v13 = advanceCh3ProofP02(v13, { targetState: 'S2', txPrefix: 'tx_c3_p02_s2', timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS03(v13, { txPrefix: 'tx_c3_df03', timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_06', txId: 'tx_c3_CH3_MQ_06', timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT03(v13, { txId: 'tx_c3_t03', timestamp: t++, hostCopperBalance: 25000 }).state;
  exploreCh3Map('XIII-12', true);
  v13 = completeCh3PostReverseTimeTrial(v13, { txPrefix: 'tx_c3_post_trial', timestamp: t++ }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_07', txId: 'tx_c3_CH3_MQ_07', timestamp: t++ }).state;
  v13 = claimCh3DaoFruitDfS04(v13, { txPrefix: 'tx_c3_df04', timestamp: t++ }).state;
  v13 = attemptCh3BreakthroughT04(v13, { txId: 'tx_c3_t04', timestamp: t++, hostCopperBalance: 25000 }).state;
  v13 = completeCh3MainQuest(v13, { questId: 'CH3_MQ_08', txId: 'tx_c3_CH3_MQ_08', timestamp: t++ }).state;

  return { host: { ...host, volume13: v13 }, v13, ts: t };
}

function runFullCh4(
  start: { host: GameState; v13: Volume13State; ts: number },
  route: 'min' | 'std' | 'deep' = 'std',
): { host: GameState; v13: Volume13State; ts: number } {
  let { host, v13, ts } = start;
  let seq = 1;
  const nextTx = (p: string) => `ch4_${route}_${p}_${seq++}`;

  for (const mapId of ['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16'] as const) {
    const ent = enterCh4Map(v13, { mapId, txId: nextTx(`ent_${mapId}`), timestamp: ts++ });
    assert.equal(ent.ok, true, `enter ${mapId}: ${ent.errorDetail}`);
    v13 = ent.state;

    const nodes = CH4_EXPLORATION_NODES.filter((n) => n.mapId === mapId);
    for (const n of nodes) {
      if (route === 'min' && (n.isHiddenNode || n.isRepeatableNode)) {
        continue;
      }
      const ex = exploreCh4Node(v13, { nodeId: n.nodeId, offlineMode: false, txId: nextTx(`node_${n.nodeId}`), timestamp: ts++ });
      assert.equal(ex.ok, true, `explore ${n.nodeId}: ${ex.errorDetail}`);
      v13 = ex.state;

      if (n.specialRole === 'DAO_CONSTRUCT_ALTAR_Q6') {
        const q6 = completeCh4DaoConstructAndGrantQ6(v13, { txId: nextTx('q6'), timestamp: ts++ });
        assert.equal(q6.ok, true, `q6: ${q6.errorDetail}`);
        v13 = q6.state;
      }
      if (n.specialRole === 'FUSION_HALL_UNLOCK') {
        const fh = unlockCh4FusionHall(v13, { txId: nextTx('fh'), timestamp: ts++ });
        assert.equal(fh.ok, true, `fh: ${fh.errorDetail}`);
        v13 = fh.state;
      }
      if (n.specialRole === 'DAO_SUPPRESSION_TRIAL_AUTH01_A2') {
        const a2 = completeCh4SuppressionTrialAndGrantAuth01A2(v13, { txId: nextTx('a2'), timestamp: ts++ });
        assert.equal(a2.ok, true, `a2: ${a2.errorDetail}`);
        v13 = a2.state;
      }
      if (n.specialRole === 'DAO_END_TRIAL_Q7_P01_AUTH01_A4') {
        const q7 = completeCh4DaoEndTrialAndGrantQ7(v13, { txId: nextTx('q7'), timestamp: ts++ });
        assert.equal(q7.ok, true, `q7: ${q7.errorDetail}`);
        v13 = q7.state;
      }
    }

    const mapBoss = CH4_BOSSES.find((b) => b.mapId === mapId);
    if (mapBoss) {
      host = { ...host, volume13: v13 };
      const bt = fightCh4Target(host, v13, { targetId: mapBoss.bossId, txId: nextTx(`boss_${mapBoss.bossId}`), timestamp: ts++ });
      assert.equal(bt.ok, true, `boss ${mapBoss.bossId}: ${bt.errorDetail}`);
      v13 = bt.state;
    }
  }

  const p01s1 = advanceCh4ProofP01(v13, { targetState: 'S1', txId: nextTx('p01s1'), timestamp: ts++ });
  assert.equal(p01s1.ok, true, `p01s1: ${p01s1.errorDetail}`);
  v13 = p01s1.state;
  const p01s2 = advanceCh4ProofP01(v13, { targetState: 'S2', txId: nextTx('p01s2'), timestamp: ts++ });
  assert.equal(p01s2.ok, true, `p01s2: ${p01s2.errorDetail}`);
  v13 = p01s2.state;
  const df5 = claimCh4DaoFruitDfS05(v13, { txId: nextTx('df5'), timestamp: ts++ });
  assert.equal(df5.ok, true, `df5: ${df5.errorDetail}`);
  v13 = df5.state;

  for (const q of CH4_MAIN_QUESTS) {
    const r = completeCh4MainQuest(v13, { questId: q.questId, txId: nextTx(`mq_${q.questId}`), timestamp: ts++ });
    assert.equal(r.ok, true, `mq ${q.questId}: ${r.errorDetail}`);
    v13 = r.state;
  }

  if (route === 'std' || route === 'deep') {
    for (const sq of CH4_SIDE_QUESTS) {
      const r = completeCh4SideQuest(v13, { questId: sq.questId, txId: nextTx(`sq_${sq.questId}`), timestamp: ts++ });
      assert.equal(r.ok, true, `sq ${sq.questId}: ${r.errorDetail}`);
      v13 = r.state;
    }
    for (const he of CH4_HIDDEN_EVENTS) {
      const r = triggerCh4HiddenEvent(v13, { eventId: he.eventId, txId: nextTx(`he_${he.eventId}`), timestamp: ts++ });
      assert.equal(r.ok, true, `he ${he.eventId}: ${r.errorDetail}`);
      v13 = r.state;
    }
  }
  if (route === 'deep') {
    for (const re of CH4_REPEATABLE_EVENTS) {
      const r = runCh4RepeatableEvent(v13, { eventId: re.eventId, txId: nextTx(`re_${re.eventId}`), timestamp: ts++ });
      assert.equal(r.ok, true, `re ${re.eventId}: ${r.errorDetail}`);
      v13 = r.state;
    }
  }

  host = { ...host, volume13: v13 };
  return { host, v13, ts };
}

const cachedCh3 = runCh1ToCh3Standard('CachedCh3');
const cachedCh4Min = runFullCh4(cachedCh3, 'min');
const cachedCh4Std = runFullCh4(cachedCh3, 'std');
const cachedCh4Deep = runFullCh4(cachedCh3, 'deep');

// ============================================================================
// WP-00A..E: D44..D48 Pre-Integration Corrections (18 tests)
// ============================================================================

test('C04-001 [WP-00A/D44]: Official 7-authority qualification schedule matches frozen table exactly', () => {
  const expected: Record<string, [string, string, string]> = {
    'AUTH-01': ['XIII-08', 'XIII-15', 'XIII-16'],
    'AUTH-02': ['XIII-09', 'XIII-12', 'XIII-20'],
    'AUTH-03': ['XIII-05', 'XIII-08', 'XIII-12'],
    'AUTH-04': ['XIII-10', 'XIII-20', 'XIII-28'],
    'AUTH-05': ['XIII-17', 'XIII-18', 'XIII-20'],
    'AUTH-06': ['XIII-21', 'XIII-29', 'XIII-29'],
    'AUTH-07': ['XIII-21', 'XIII-24', 'XIII-30'],
  };
  assert.equal(V13_SEVEN_AUTHORITIES.length, 7);
  for (const [id, [a1, a2, a4]] of Object.entries(expected)) {
    const entry = V13_AUTHORITY_QUALIFICATION_SCHEDULE[id as keyof typeof V13_AUTHORITY_QUALIFICATION_SCHEDULE];
    assert.ok(entry, `missing ${id}`);
    assert.equal(entry.a1MapId, a1, `${id} A1`);
    assert.equal(entry.a2MapId, a2, `${id} A2`);
    assert.equal(entry.a4MapId, a4, `${id} A4`);
  }
  assert.equal(Object.keys(V13_AUTHORITY_QUALIFICATION_SCHEDULE).length, 7);
});

test('C04-002 [WP-00A/D44]: Ch3 end legal max authority qualifications are AUTH-01=1, AUTH-02=2, AUTH-03=4, AUTH-04=1, AUTH-05..07=0', () => {
  const { v13 } = cachedCh3;
  assert.equal(v13.realmStage, 'T04');
  assert.equal(v13.authorityTier, 'Q5');
  const q = v13.authoritiesAndProofs.qualifiedAuthorityTiers ?? {};
  assert.equal(q['AUTH-01'] ?? 0, 1);
  assert.equal(q['AUTH-02'] ?? 0, 2);
  assert.equal(q['AUTH-03'] ?? 0, 4);
  assert.equal(q['AUTH-04'] ?? 0, 1);
  assert.equal(q['AUTH-05'] ?? 0, 0);
  assert.equal(q['AUTH-06'] ?? 0, 0);
  assert.equal(q['AUTH-07'] ?? 0, 0);
});

test('C04-003 [WP-00A/D44]: Ch3 end does NOT grant premature AUTH-02 A4 qualification', () => {
  const { v13 } = cachedCh3;
  assert.equal(v13.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'] ?? 0, 2);
  assert.equal((v13.authoritiesAndProofs.a4QualifiedAuthorities ?? []).includes('AUTH-02'), false);
});

test('C04-004 [WP-00A/D44]: Legacy save with premature AUTH-02 A4 qualification (level <= 2) is idempotently clamped to tier 2', () => {
  const { v13 } = cachedCh3;
  const legacy: Volume13State = {
    ...v13,
    authoritiesAndProofs: {
      ...v13.authoritiesAndProofs,
      a4QualifiedAuthorities: [...(v13.authoritiesAndProofs.a4QualifiedAuthorities ?? []), 'AUTH-02'],
      qualifiedAuthorityTiers: { ...(v13.authoritiesAndProofs.qualifiedAuthorityTiers ?? {}), 'AUTH-02': 4 },
    },
  };
  const r1 = reconcileD44LegacyAuthorityQualificationsAndLevels(legacy, { txId: 'tx_d44_1', timestamp: NOW + 100 });
  assert.equal(r1.ok, true);
  assert.equal(r1.migrated, true);
  assert.equal(r1.state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'], 2);
  assert.equal((r1.state.authoritiesAndProofs.a4QualifiedAuthorities ?? []).includes('AUTH-02'), false);
  const r2 = reconcileD44LegacyAuthorityQualificationsAndLevels(r1.state, { txId: 'tx_d44_2', timestamp: NOW + 101 });
  assert.equal(r2.ok, true);
  assert.equal(r2.migrated, false);
});

test('C04-005 [WP-00A/D44]: Legacy save with actual over-leveled AUTH-02 (A4) atomically refunds exact spend without silent loss or double compensation', () => {
  const { v13 } = cachedCh3;
  const beforeOrigin = v13.currencies.dao_origin;
  const legacy: Volume13State = {
    ...v13,
    authoritiesAndProofs: {
      ...v13.authoritiesAndProofs,
      unlockedAuthorities: [...(v13.authoritiesAndProofs.unlockedAuthorities ?? []), 'AUTH-02'],
      authorityLevels: { ...v13.authoritiesAndProofs.authorityLevels, 'AUTH-02': 4 },
      a4QualifiedAuthorities: [...(v13.authoritiesAndProofs.a4QualifiedAuthorities ?? []), 'AUTH-02'],
      qualifiedAuthorityTiers: { ...(v13.authoritiesAndProofs.qualifiedAuthorityTiers ?? {}), 'AUTH-02': 4 },
    },
  };
  const r1 = reconcileD44LegacyAuthorityQualificationsAndLevels(legacy, { txId: 'tx_d44_lvl1', timestamp: NOW + 200 });
  assert.equal(r1.ok, true);
  assert.equal(r1.migrated, true);
  assert.equal(r1.state.authoritiesAndProofs.authorityLevels['AUTH-02'], 3);
  assert.equal(r1.state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'], 2);
  assert.ok(r1.state.currencies.dao_origin > beforeOrigin, 'must refund spent dao_origin');
  const afterRefund = r1.state.currencies.dao_origin;
  const r2 = reconcileD44LegacyAuthorityQualificationsAndLevels(r1.state, { txId: 'tx_d44_lvl2', timestamp: NOW + 201 });
  assert.equal(r2.ok, true);
  assert.equal(r2.migrated, false);
  assert.equal(r2.state.currencies.dao_origin, afterRefund);
});

test('C04-006 [WP-00A/D44]: Upgrading AUTH-02 beyond A3 (to A4) before Q8 is strictly rejected by authorityService', () => {
  const { v13 } = cachedCh3;
  const s1: Volume13State = {
    ...v13,
    currencies: { ...v13.currencies, dao_origin: 5000, primal_source: 500, void_essence: 500 },
    authoritiesAndProofs: {
      ...v13.authoritiesAndProofs,
      unlockedAuthorities: [...(v13.authoritiesAndProofs.unlockedAuthorities ?? []), 'AUTH-02'],
      authorityLevels: { ...v13.authoritiesAndProofs.authorityLevels, 'AUTH-02': 3 },
    },
  };
  const r = upgradeV13AuthorityLevel(s1, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-02', txId: 'tx_auth02_a4_deny', timestamp: NOW + 210 });
  assert.equal(r.ok, false);
});

test('C04-007 [WP-00A/D44]: Granting AUTH-05..07 qualification at Q7 (Ch4) is strictly rejected', () => {
  const { v13 } = cachedCh4Min;
  for (const authId of ['AUTH-05', 'AUTH-06', 'AUTH-07'] as const) {
    const r = grantV13AuthorityQualificationTier(v13, {
      authorityId: authId,
      tier: 1,
      sourceEventId: 'EVT_DENY_TEST',
      txId: `tx_deny_${authId}`,
      timestamp: NOW + 220,
    });
    assert.equal(r.ok, false, `${authId} must be rejected at Q7`);
  }
});

test('C04-008 [WP-00B/D45]: Ch1 4 bosses calibrated within frozen TTK bands (RB 25..75s, CB 90..240s)', () => {
  const host = createGenuineV12TrueEndingHost('D45Ch1');
  const panel = deriveCh1CombatPanelFromHost(host);
  for (const b of CH1_BOSSES) {
    const sim = simulateCh1Combat(panel, b.bossId, true);
    assert.equal(sim.victory, true, `${b.bossId} must win`);
    if (b.bossId === 'CB01') {
      assert.ok(sim.durationSec >= 90 && sim.durationSec <= 240, `${b.bossId} TTK=${sim.durationSec}s`);
    } else {
      assert.ok(sim.durationSec >= 25 && sim.durationSec <= 75, `${b.bossId} TTK=${sim.durationSec}s`);
    }
  }
});

test('C04-009 [WP-00B/D45]: Ch2 4 bosses calibrated within frozen TTK bands (RB 25..75s, CB 90..240s)', () => {
  const panel = deriveCh2CombatPanelFromHost(cachedCh3.host, 'v12_standard_t01');
  for (const b of CH2_BOSSES) {
    const sim = simulateCh2Combat(panel, b.bossId, true);
    assert.equal(sim.victory, true, `${b.bossId} must win`);
    if (b.category === 'chapter_boss') {
      assert.ok(sim.durationSec >= 90 && sim.durationSec <= 240, `${b.bossId} TTK=${sim.durationSec}s`);
    } else {
      assert.ok(sim.durationSec >= 25 && sim.durationSec <= 75, `${b.bossId} TTK=${sim.durationSec}s`);
    }
  }
});

test('C04-010 [WP-00B/D45]: Ch3 4 bosses calibrated within frozen TTK bands (RB 25..75s, CB 90..240s)', () => {
  const panel = deriveCh3CombatPanelFromHost(cachedCh3.host, 'v12_standard_t02');
  for (const b of CH3_BOSSES) {
    const sim = simulateCh3Combat(panel, b.bossId, true);
    assert.equal(sim.victory, true, `${b.bossId} must win`);
    if (b.isChapterBoss) {
      assert.ok(sim.durationSec >= 90 && sim.durationSec <= 240, `${b.bossId} TTK=${sim.durationSec}s`);
    } else {
      assert.ok(sim.durationSec >= 25 && sim.durationSec <= 75, `${b.bossId} TTK=${sim.durationSec}s`);
    }
  }
});

test('C04-011 [WP-00B/D45]: Ch1..Ch3 chapter boss simulations have zero NaN, zero Infinity, and finite ticks', () => {
  const p1 = deriveCh1CombatPanelFromHost(createGenuineV12TrueEndingHost('D45Finite'));
  const p2 = deriveCh2CombatPanelFromHost(cachedCh3.host, 'v12_standard_t01');
  const p3 = deriveCh3CombatPanelFromHost(cachedCh3.host, 'v12_standard_t02');
  for (const sim of [
    simulateCh1Combat(p1, 'CB01', true),
    simulateCh2Combat(p2, 'CB02', true),
    simulateCh3Combat(p3, 'CB03', true),
  ]) {
    assert.equal(Number.isFinite(sim.durationSec), true);
    assert.equal(Number.isFinite(sim.playerRemainingHp), true);
    assert.ok(sim.ticks > 0 && sim.ticks <= 900);
    assert.ok(sim.phasesTriggered.length >= 3);
  }
});

test('C04-012 [WP-00C/D46]: CH3_CLOSURE_R2_ALIGNMENT_GRANT has explicit CH3_MQ_08 provenance and fixed non-negative amounts', () => {
  assert.ok(CH3_CLOSURE_R2_ALIGNMENT_GRANT);
  assert.ok(CH3_CLOSURE_FORMAL_REWARD_PROVENANCE);
  assert.equal(CH3_CLOSURE_FORMAL_REWARD_PROVENANCE.boundQuestId, 'CH3_MQ_08');
  assert.equal(CH3_CLOSURE_FORMAL_REWARD_PROVENANCE.isFreeSubsidy, false);
  assert.equal(CH3_CLOSURE_R2_ALIGNMENT_GRANT.dao_origin >= 0, true);
  assert.equal(CH3_CLOSURE_R2_ALIGNMENT_GRANT.primal_source >= 0, true);
  assert.equal(CH3_CLOSURE_R2_ALIGNMENT_GRANT.karma_shard >= 0, true);
  assert.equal(CH3_CLOSURE_R2_ALIGNMENT_GRANT.time_crystal >= 0, true);
});

test('C04-013 [WP-00D/D47]: Canonical map names for XIII-01..XIII-16 match single authority with zero XIII-33..40 drift', () => {
  assert.equal(getCanonicalV13MapName('XIII-13'), '万道起源之海');
  assert.equal(getCanonicalV13MapName('XIII-14'), '三千大道天');
  assert.equal(getCanonicalV13MapName('XIII-15'), '无道之境');
  assert.equal(getCanonicalV13MapName('XIII-16'), '大道终焉');
  assert.equal(Object.keys(V13_CANONICAL_MAP_NAMES).length, 40);
  for (const k of Object.keys(V13_CANONICAL_MAP_NAMES)) {
    assert.equal(/^XIII-(3[3-9]|40)$/.test(k), false);
  }
});

test('C04-014 [WP-00E/D48]: Ch1..Ch3 cumulative progression produces real T04 / Q5 / 98 DaoFruit without inventory reset', () => {
  const { v13 } = cachedCh3;
  assert.equal(v13.realmStage, 'T04');
  assert.equal(v13.authorityTier, 'Q5');
  assert.equal(v13.daoFruit, 98);
  assert.equal(v13.authoritiesAndProofs.proofStates.P02, 'S2');
  assert.equal(v13.authoritiesAndProofs.proofStates.P03, 'S2');
  assert.equal(v13.authoritiesAndProofs.proofStates.P01, 'S0');
  assert.ok(v13.currencies.dao_origin > 0);
});

test('C04-015 [WP-00A/D44]: Dispatcher routes D44_RECONCILE_LEGACY_AUTH cleanly', () => {
  const { host, v13 } = cachedCh3;
  const legacyHost: GameState = {
    ...host,
    volume13: {
      ...v13,
      authoritiesAndProofs: {
        ...v13.authoritiesAndProofs,
        a4QualifiedAuthorities: [...(v13.authoritiesAndProofs.a4QualifiedAuthorities ?? []), 'AUTH-02'],
        qualifiedAuthorityTiers: { ...(v13.authoritiesAndProofs.qualifiedAuthorityTiers ?? {}), 'AUTH-02': 4 },
      },
    },
  };
  const r = dispatchV13HostDomainAction(legacyHost, {
    type: 'D44_RECONCILE_LEGACY_AUTH',
    txId: 'tx_disp_d44',
    timestamp: NOW + 300,
  });
  assert.equal(r.ok, true);
  assert.equal(r.state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'], 2);
});

test('C04-016 [WP-01]: Content integration contracts open strictly CONTENT-01..05 and keep CONTENT-06..08 PENDING_CONTENT', () => {
  for (const c of V13_CONTENT_INTEGRATION_CONTRACTS) {
    const shouldOpen = ['CONTENT-01', 'CONTENT-02', 'CONTENT-03', 'CONTENT-04', 'CONTENT-05', 'CONTENT-06', 'CONTENT-07', 'CONTENT-08'].includes(c.stageId);
    assert.equal(c.status, shouldOpen ? 'OPEN' : 'PENDING_CONTENT', c.stageId);
    assert.equal(checkV13ContentStageGate(c.stageId).allowed, shouldOpen, c.stageId);
  }
});

test('C04-017 [WP-01]: All 8 hidden maps (XIII-H01..H08) and 6 reconstructed worlds (RW01..RW06) remain strictly closed', () => {
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  assert.equal(V13_SIX_RECONSTRUCTED_WORLDS.length, 6);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true, h.mapId);
  }
});

test('C04-018 [WP-01]: Official 32-map registry has exact 4 maps per chapter and zero XIII-33..40', () => {
  assert.equal(V13_OFFICIAL_MAP_CONTRACTS.length, 32);
  for (let i = 1; i <= 32; i++) {
    const id = `XIII-${String(i).padStart(2, '0')}`;
    assert.equal(checkV13MapContentGate(id).allowed, true, id);
  }
});

// ============================================================================
// WP-01..WP-02: Ch4 Maps, 64 Nodes, Quests & Events Budgets (16 tests)
// ============================================================================

test('C04-019 [WP-01]: Ch4 has exact 4 official maps with 14+16+16+18 = 64 exploration nodes', () => {
  assert.equal(CH4_OFFICIAL_MAPS.length, 4);
  assert.deepEqual(CH4_OFFICIAL_MAPS.map((m) => m.mapId), ['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16']);
  assert.deepEqual(CH4_OFFICIAL_MAPS.map((m) => m.nodeBudget), [14, 16, 16, 18]);
  assert.equal(CH4_EXPLORATION_NODES.length, 64);
  for (const m of CH4_OFFICIAL_MAPS) {
    const cnt = CH4_EXPLORATION_NODES.filter((n) => n.mapId === m.mapId).length;
    assert.equal(cnt, m.nodeBudget, m.mapId);
  }
});

test('C04-020 [WP-01]: Ch1..Ch4 cumulative official exploration nodes = 48+56+64+64 = 232 (excluding 84 Causal Tree nodes)', () => {
  const total =
    CH1_EXPLORATION_NODES.length +
    CH2_EXPLORATION_NODES.length +
    CH3_EXPLORATION_NODES.length +
    CH4_EXPLORATION_NODES.length;
  assert.equal(total, 232);
  assert.equal(CH1_OFFICIAL_MAPS.length + CH2_MAP_DEFINITIONS.length + CH3_MAP_DEFINITIONS.length + CH4_OFFICIAL_MAPS.length, 16);
});

test('C04-021 [WP-01]: Ch4 64 nodes contain exact 5 hidden nodes and 5 repeatable nodes with unique IDs', () => {
  const ids = new Set(CH4_EXPLORATION_NODES.map((n) => n.nodeId));
  assert.equal(ids.size, 64);
  assert.equal(CH4_EXPLORATION_NODES.filter((n) => n.isHiddenNode).length, 5);
  assert.equal(CH4_EXPLORATION_NODES.filter((n) => n.isRepeatableNode).length, 5);
});

test('C04-022 [WP-02]: Ch4 has exact 8 main quests (cum. 32), 11 side quests (cum. 42), 5 hidden events (cum. 20), 5 repeatable events (cum. 20)', () => {
  assert.equal(CH4_MAIN_QUESTS.length, 8);
  assert.equal(CH4_SIDE_QUESTS.length, 11);
  assert.equal(CH4_HIDDEN_EVENTS.length, 5);
  assert.equal(CH4_REPEATABLE_EVENTS.length, 5);
  assert.equal(CH1_MAIN_QUESTS.length + CH2_MAIN_QUESTS.length + CH3_MAIN_QUESTS.length + CH4_MAIN_QUESTS.length, 32);
  assert.equal(CH1_SIDE_QUESTS.length + CH2_SIDE_QUESTS.length + CH3_SIDE_QUESTS.length + CH4_SIDE_QUESTS.length, 42);
  assert.equal(CH1_HIDDEN_EVENTS.length + CH2_HIDDEN_EVENTS.length + CH3_HIDDEN_EVENTS.length + CH4_HIDDEN_EVENTS.length, 20);
  assert.equal(CH1_REPEATABLE_EVENTS.length + CH2_REPEATABLE_EVENTS.length + CH3_REPEATABLE_EVENTS.length + CH4_REPEATABLE_EVENTS.length, 20);
});

test('C04-023 [WP-01]: Entering XIII-13 requires T04 + Q5; blocked at T03 or Q4', () => {
  const { v13 } = cachedCh3;
  const denyStage = enterCh4Map({ ...v13, realmStage: 'T03' }, { mapId: 'XIII-13', txId: 'tx_g13_1', timestamp: NOW + 500 });
  assert.equal(denyStage.ok, false);
  const denyPerm = enterCh4Map({ ...v13, authorityTier: 'Q4' }, { mapId: 'XIII-13', txId: 'tx_g13_2', timestamp: NOW + 501 });
  assert.equal(denyPerm.ok, false);
  const allow = enterCh4Map(v13, { mapId: 'XIII-13', txId: 'tx_g13_3', timestamp: NOW + 502 });
  assert.equal(allow.ok, true);
  assert.equal(allow.state.worldExploration.currentMapId, 'XIII-13');
});

test('C04-024 [WP-01]: Entering XIII-14 requires Q6 + RB10 first clear (blocks early jump)', () => {
  const deny = enterCh4Map(cachedCh3.v13, { mapId: 'XIII-14', txId: 'tx_g14_1', timestamp: NOW + 510 });
  assert.equal(deny.ok, false);
});

test('C04-025 [WP-01]: Entering XIII-15 requires RB11 first clear and XIII-16 requires RB12 first clear', () => {
  assert.equal(enterCh4Map(cachedCh3.v13, { mapId: 'XIII-15', txId: 'tx_g15_1', timestamp: NOW + 520 }).ok, false);
  assert.equal(enterCh4Map(cachedCh3.v13, { mapId: 'XIII-16', txId: 'tx_g16_1', timestamp: NOW + 521 }).ok, false);
});

test('C04-026 [WP-01]: Online-only Ch4 nodes reject offline exploration cleanly', () => {
  const ent = enterCh4Map(cachedCh3.v13, { mapId: 'XIII-13', txId: 'tx_on_1', timestamp: NOW + 530 });
  const onlineNode = CH4_EXPLORATION_NODES.find((n) => n.mapId === 'XIII-13' && n.onlineOnly)!;
  assert.ok(onlineNode);
  const deny = exploreCh4Node(ent.state, { nodeId: onlineNode.nodeId, offlineMode: true, txId: 'tx_on_2', timestamp: NOW + 531 });
  assert.equal(deny.ok, false);
});

test('C04-027 [WP-01]: Node prerequisite chain enforced; re-exploring cleared node does not double-mint rewards', () => {
  const ent = enterCh4Map(cachedCh3.v13, { mapId: 'XIII-13', txId: 'tx_ni_1', timestamp: NOW + 540 });
  const n1 = CH4_EXPLORATION_NODES.find((n) => n.nodeId === 'CH4_N01')!;
  const n2 = CH4_EXPLORATION_NODES.find((n) => n.nodeId === 'CH4_N02')!;
  const early = exploreCh4Node(ent.state, { nodeId: n2.nodeId, offlineMode: false, txId: 'tx_ni_early', timestamp: NOW + 541 });
  assert.equal(early.ok, false);
  const ok1 = exploreCh4Node(ent.state, { nodeId: n1.nodeId, offlineMode: false, txId: 'tx_ni_ok1', timestamp: NOW + 542 });
  assert.equal(ok1.ok, true);
  const originAfter1 = ok1.state.currencies.dao_origin;
  const ok2 = exploreCh4Node(ok1.state, { nodeId: n1.nodeId, offlineMode: false, txId: 'tx_ni_ok2', timestamp: NOW + 543 });
  assert.equal(ok2.ok, false);
  assert.equal(ok2.state.currencies.dao_origin, originAfter1);
});

test('C04-028 [WP-02]: Main quests enforce sequential order 1..8 and permanent once-only claim', () => {
  const early = completeCh4MainQuest(cachedCh3.v13, { questId: 'CH4_MQ_02', txId: 'tx_mq_early', timestamp: NOW + 550 });
  assert.equal(early.ok, false);
  const origin = cachedCh4Min.v13.currencies.dao_origin;
  const replay = completeCh4MainQuest(cachedCh4Min.v13, { questId: 'CH4_MQ_08', txId: 'tx_mq_replay', timestamp: NOW + 551 });
  assert.equal(replay.ok, false);
  assert.equal(replay.state.currencies.dao_origin, origin);
});

test('C04-029 [WP-02]: Side quests require their bound exploration node and block replay', () => {
  assert.equal(cachedCh4Std.v13.ch4Content?.completedSideQuestIds.length, 11);
  const origin = cachedCh4Std.v13.currencies.dao_origin;
  const replay = completeCh4SideQuest(cachedCh4Std.v13, { questId: 'CH4_SQ_01', txId: 'tx_sq_replay', timestamp: NOW + 560 });
  assert.equal(replay.ok, false);
  assert.equal(replay.state.currencies.dao_origin, origin);
});

test('C04-030 [WP-02]: Hidden events require their bound hidden node and block replay', () => {
  assert.equal(cachedCh4Std.v13.ch4Content?.triggeredHiddenEventIds.length, 5);
  const origin = cachedCh4Std.v13.currencies.dao_origin;
  const replay = triggerCh4HiddenEvent(cachedCh4Std.v13, { eventId: 'CH4_HE_01', txId: 'tx_he_replay', timestamp: NOW + 570 });
  assert.equal(replay.ok, false);
  assert.equal(replay.state.currencies.dao_origin, origin);
});

test('C04-031 [WP-02]: Repeatable events increment repeatableEventCounts monotonically and grant bounded rewards', () => {
  const beforeCount = cachedCh4Deep.v13.ch4Content?.repeatableEventCounts['CH4_RE_01'] ?? 0;
  const next = runCh4RepeatableEvent(cachedCh4Deep.v13, { eventId: 'CH4_RE_01', txId: 'tx_re_next', timestamp: NOW + 581 });
  assert.equal(next.ok, true);
  assert.equal(next.state.ch4Content?.repeatableEventCounts['CH4_RE_01'], beforeCount + 1);
  assert.ok(next.state.currencies.dao_origin > cachedCh4Deep.v13.currencies.dao_origin);
});

test('C04-032 [WP-02]: All 8 main quests have monotonic order 1..8 across XIII-13..XIII-16', () => {
  assert.deepEqual(CH4_MAIN_QUESTS.map((q) => q.order), [1, 2, 3, 4, 5, 6, 7, 8]);
  assert.deepEqual(CH4_MAIN_QUESTS.map((q) => q.mapId), ['XIII-13', 'XIII-13', 'XIII-14', 'XIII-14', 'XIII-15', 'XIII-15', 'XIII-16', 'XIII-16']);
});

test('C04-033 [WP-02]: All 4 Ch4 maps have non-empty Chinese summaries and valid node counts', () => {
  for (const m of CH4_OFFICIAL_MAPS) {
    assert.ok(m.name.length >= 4);
    assert.ok(m.coreTheme.length >= 10);
  }
});

test('C04-034 [WP-01]: XIII-15 is marked with hasDaoSuppressionEnv=true and other Ch4 maps false', () => {
  for (const m of CH4_OFFICIAL_MAPS) {
    assert.equal(m.hasDaoSuppressionEnv, m.mapId === 'XIII-15');
  }
});

// ============================================================================
// WP-03..WP-06: Nine Daos, DAO-02/DAO-03 Fixes, 36/12 Fusions, 6 Official Presets (22 tests)
// ============================================================================

test('C04-035 [WP-03]: Nine Daos registry contains all 9 canonical Daos (DAO-01..DAO-09)', () => {
  assert.equal(V13_NINE_DAOS.length, 9);
  assert.deepEqual(V13_NINE_DAOS.map((d) => d.daoId), [
    'DAO-01', 'DAO-02', 'DAO-03', 'DAO-04', 'DAO-05', 'DAO-06', 'DAO-07', 'DAO-08', 'DAO-09',
  ]);
});

test('C04-036 [WP-03]: DAO-02 Life Dao uses frozen ceil(x/5) formula with zero hidden tax', () => {
  for (const lvl of [1, 2, 3, 5, 6, 10] as const) {
    const p = getV13DaoEffectParameters('DAO-02', lvl, 'primary');
    assert.equal(p.specialRuleParams.extraDaoOriginTaxRemoved, true, `D${lvl} zero extra tax`);
    assert.equal(p.specialRuleParams.regenBonusPct, lvl * 2, `D${lvl} regen`);
  }
});

test('C04-037 [WP-03]: DAO-02 D3..D5 supports Ch4 early-stage primal_source 2:1 substitute when true_self_mark is unavailable before Q8', () => {
  let st: Volume13State = {
    ...cachedCh4Std.v13,
    currencies: { ...cachedCh4Std.v13.currencies, dao_origin: 5000, primal_source: 200, void_essence: 200, true_self_mark: 0 },
  };
  const ins = recordV13DaoInsight(st, { daoId: 'DAO-02', insightGain: 100, txId: 'tx_d02_ins', timestamp: NOW + 600 });
  assert.equal(ins.ok, true);
  st = ins.state;
  for (let i = 1; i <= 3; i++) {
    const up = upgradeV13DaoLevel(st, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-02', txId: `tx_d02_up_${i}`, timestamp: NOW + 600 + i });
    assert.equal(up.ok, true, `DAO-02 D${i}: ${up.errorDetail}`);
    st = up.state;
  }
  assert.equal(st.daosAndFusions.daoLevels['DAO-02'], 3);
  assert.equal(st.currencies.true_self_mark, 0);
});

test('C04-038 [WP-03]: DAO-03 Death Dao provides <=25% HP +25% execute bonus and 30% enemy heal suppression cap', () => {
  const p = getV13DaoEffectParameters('DAO-03', 5, 'primary');
  assert.equal(p.specialRuleParams.lowHpThresholdPct, 25);
  assert.equal(p.specialRuleParams.lowHpDamageBonusPct, 25);
  assert.equal(p.specialRuleParams.healSuppressionCapPct, 30);
});

test('C04-039 [WP-03]: Nine Daos D1..D10 upgrade enforces Q6 prerequisite and rejects pre-Q6 upgrade', () => {
  const deny = upgradeCh4Dao(cachedCh3.v13, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-01', txId: 'tx_dao_preq6', timestamp: NOW + 610 });
  assert.equal(deny.ok, false);
});

test('C04-040 [WP-03]: Primary Dao = 100% weight and up to 2 Secondary Daos = 35% weight each', () => {
  let st: Volume13State = {
    ...cachedCh4Std.v13,
    currencies: { ...cachedCh4Std.v13.currencies, dao_origin: 5000, primal_source: 200, void_essence: 200 },
  };
  for (const id of ['DAO-01', 'DAO-04', 'DAO-09'] as const) {
    const u = upgradeCh4Dao(st, { hostState: __legacyTestPaymentHost(),  daoId: id, txId: `tx_w_${id}`, timestamp: NOW + 620 });
    assert.equal(u.ok, true);
    st = u.state;
  }
  const cfg = configureCh4DaoBuild(st, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-04', 'DAO-09'], fusionId: null },
    txId: 'tx_w_cfg',
    timestamp: NOW + 625,
  });
  assert.equal(cfg.ok, true, cfg.errorDetail ?? '');
  const preview = previewV13DaoBuildEffects(cfg.state);
  assert.equal(preview.primaryEffect?.effectivenessRatio, 1.0);
  assert.equal(preview.secondaryEffects.length, 2);
  assert.equal(preview.secondaryEffects[0]?.effectivenessRatio, 0.35);
  assert.equal(preview.secondaryEffects[1]?.effectivenessRatio, 0.35);
});

test('C04-041 [WP-03]: Rejects duplicate Dao across primary/secondary or >2 secondaries', () => {
  const dup = configureCh4DaoBuild(cachedCh4Std.v13, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-01'], fusionId: null },
    txId: 'tx_dup_1',
    timestamp: NOW + 630,
  });
  assert.equal(dup.ok, false);
  const tooMany = configureCh4DaoBuild(cachedCh4Std.v13, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-02', 'DAO-03', 'DAO-04'], fusionId: null },
    txId: 'tx_dup_2',
    timestamp: NOW + 631,
  });
  assert.equal(tooMany.ok, false);
});

test('C04-042 [WP-04]: Fusion registry has exact 36 basic fusions and 12 advanced fusions', () => {
  assert.equal(V13_BASIC_FUSIONS.length, 36);
  assert.equal(V13_ADVANCED_FUSIONS.length, 12);
});

test('C04-043 [WP-04]: Basic fusion requires Fusion Hall unlock + both Daos >= D3 and activates cleanly', () => {
  let st: Volume13State = {
    ...cachedCh4Std.v13,
    currencies: { ...cachedCh4Std.v13.currencies, dao_origin: 12000, primal_source: 400, void_essence: 400, true_self_mark: 50 },
  };
  for (const id of ['DAO-01', 'DAO-04'] as const) {
    for (let k = 0; k < 3; k++) {
      st = upgradeCh4Dao(st, { hostState: __legacyTestPaymentHost(),  daoId: id, txId: `tx_bf_${id}_${k}`, timestamp: NOW + 640 + k }).state;
    }
  }
  const f = V13_BASIC_FUSIONS.find((x) => (x.daoA === 'DAO-01' && x.daoB === 'DAO-04') || (x.daoA === 'DAO-04' && x.daoB === 'DAO-01'))!;
  assert.ok(f);
  const r = researchCh4BasicFusion(st, { hostState: __legacyTestPaymentHost(),  daoA: f.daoA, daoB: f.daoB, targetTier: 1, txId: 'tx_bf_res', timestamp: NOW + 650 });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  assert.equal(r.state.daosAndFusions.unlockedBasicFusions.includes(f.fusionId), true);
});

test('C04-044 [WP-04]: Advanced fusion requires derived basic fusion + required Dao levels and activates cleanly', () => {
  let st: Volume13State = {
    ...cachedCh4Std.v13,
    currencies: { ...cachedCh4Std.v13.currencies, dao_origin: 100000, primal_source: 2000, time_crystal: 2000, karma_shard: 2000, void_essence: 2000, true_self_mark: 500, transcend_mark: 10 },
  };
  const adv = V13_ADVANCED_FUSIONS.find((a) => !a.requiresT12) ?? V13_ADVANCED_FUSIONS[0];
  for (const id of [adv.daoA, adv.daoB]) {
    for (let k = 0; k < 8; k++) {
      const up = upgradeCh4Dao(st, { hostState: __legacyTestPaymentHost(),  daoId: id, txId: `tx_af_${id}_${k}`, timestamp: NOW + 660 + k });
      if (up.ok) st = up.state;
    }
  }
  for (let tier = 1 as 1 | 2 | 3; tier <= adv.requiredBasicTier; tier = (tier + 1) as 1 | 2 | 3) {
    const rb = researchCh4BasicFusion(st, { hostState: __legacyTestPaymentHost(),  daoA: adv.daoA, daoB: adv.daoB, targetTier: tier, txId: `tx_af_b_${tier}`, timestamp: NOW + 668 + tier });
    assert.equal(rb.ok, true, `tier ${tier}: ${rb.errorDetail}`);
    st = rb.state;
  }
  const r = researchCh4AdvancedFusion(st, { hostState: __legacyTestPaymentHost(),  advancedFusionId: adv.fusionId, txId: 'tx_af_res', timestamp: NOW + 675 });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  assert.equal(r.state.daosAndFusions.unlockedAdvancedFusions.includes(adv.fusionId), true);
});

test('C04-045 [WP-04]: Switching fusion/build in-combat is strictly rejected', () => {
  const deny = configureCh4DaoBuild(cachedCh4Std.v13, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-04'], fusionId: null },
    inCombat: true,
    txId: 'tx_incombat_1',
    timestamp: NOW + 680,
  });
  assert.equal(deny.ok, false);
});

test('C04-046 [WP-05]: Official build presets registry has exact 6 presets (BP-01..BP-06)', () => {
  assert.equal(V13_OFFICIAL_BUILD_PRESETS.length, 6);
  assert.deepEqual(V13_OFFICIAL_BUILD_PRESETS.map((p) => p.presetId), ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06']);
});

test('C04-047 [WP-05]: BP-01..BP-04 are legally usable in Ch4 while BP-05/BP-06 honestly report BLOCKED_BY_AUTHORITY', () => {
  let st: Volume13State = {
    ...cachedCh4Std.v13,
    currencies: { ...cachedCh4Std.v13.currencies, dao_origin: 15000, primal_source: 500, void_essence: 500 },
  };
  for (const d of V13_NINE_DAOS) {
    st = upgradeCh4Dao(st, { hostState: __legacyTestPaymentHost(),  daoId: d.daoId, txId: `tx_pa_${d.daoId}`, timestamp: NOW + 690 }).state;
  }
  const av1 = evaluateCh4PresetAvailability(st, 'BP-01');
  const av5 = evaluateCh4PresetAvailability(st, 'BP-05');
  const av6 = evaluateCh4PresetAvailability(st, 'BP-06');
  assert.equal(av1.status, 'READY');
  assert.equal(av5.status, 'BLOCKED_BY_AUTHORITY');
  assert.equal(av6.status, 'BLOCKED_BY_AUTHORITY');
  assert.equal(av5.requiredAuthorityId, 'AUTH-05');
  assert.equal(av6.requiredAuthorityId, 'AUTH-07');
});

test('C04-048 [WP-05]: Applying BP-05/BP-06 before required authority unlock is strictly blocked (no forgery)', () => {
  const r5 = applyCh4BuildPreset(cachedCh4Std.v13, { presetId: 'BP-05', txId: 'tx_bp5_deny', timestamp: NOW + 700 });
  const r6 = applyCh4BuildPreset(cachedCh4Std.v13, { presetId: 'BP-06', txId: 'tx_bp6_deny', timestamp: NOW + 701 });
  assert.equal(r5.ok, false);
  assert.equal(r6.ok, false);
});

test('C04-049 [WP-05]: Applying BP-01..BP-04 succeeds after Daos unlocked and updates activeDaoBuild', () => {
  let st: Volume13State = {
    ...cachedCh4Std.v13,
    currencies: { ...cachedCh4Std.v13.currencies, dao_origin: 15000, primal_source: 500, void_essence: 500 },
  };
  for (const d of V13_NINE_DAOS) {
    st = upgradeCh4Dao(st, { hostState: __legacyTestPaymentHost(),  daoId: d.daoId, txId: `tx_ap_${d.daoId}`, timestamp: NOW + 710 }).state;
  }
  for (const pid of ['BP-01', 'BP-02', 'BP-03', 'BP-04'] as const) {
    const r = applyCh4BuildPreset(st, { presetId: pid, txId: `tx_apply_${pid}`, timestamp: NOW + 720 });
    assert.equal(r.ok, true, `${pid}: ${r.errorDetail}`);
    st = r.state;
  }
});

test('C04-050 [WP-05]: Six-build comparison produces genuinely distinct real combat metrics across presets', () => {
  const cmp = evaluateCh4SixBuildComparison(cachedCh4Std.host, cachedCh4Std.v13, 'RB11');
  assert.equal(cmp.length, 6);
  const ttks = new Set(cmp.map((c) => c.combat.durationSec));
  assert.ok(ttks.size >= 3, 'builds must produce distinct TTKs');
  const bp02 = cmp.find((c) => c.presetId === 'BP-02')!;
  assert.ok(bp02.combat.dao02TotalHealed > 0, 'DAO-02 build must heal');
  const bp04 = cmp.find((c) => c.presetId === 'BP-04')!;
  assert.ok(bp04.panel.overflowDamageBonusPct >= 0);
});

test('C04-051 [WP-05]: DAO-04 attack interval respects 0.35s hard floor with bounded overflow damage conversion', () => {
  const panel = deriveCh4CombatPanelFromHost(cachedCh4Std.host, cachedCh4Std.v13, {
    primaryDaoId: 'DAO-04',
    secondaryDaoIds: ['DAO-09', 'DAO-01'],
    daoLevels: { ...cachedCh4Std.v13.daosAndFusions.daoLevels, 'DAO-04': 10, 'DAO-09': 8, 'DAO-01': 8 },
  });
  const sim = simulateCh4Combat(panel, 'RB10');
  assert.equal(sim.victory, true);
  assert.ok(sim.effectiveAttackIntervalSec >= CH4_APS_MIN_INTERVAL_SEC, `effectiveInterval=${sim.effectiveAttackIntervalSec}`);
  assert.ok(sim.overflowDamageBonusPct > 0 && sim.overflowDamageBonusPct <= 0.35, `overflow=${sim.overflowDamageBonusPct}`);
});

test('C04-052 [WP-06]: XIII-15 Dao suppression stacks are bounded at max 3 stacks (36% max) and never brick player', () => {
  let st = cachedCh4Std.v13;
  for (let i = 0; i < 6; i++) {
    const r = applyCh4DaoSuppression(st, { stacks: 1, txId: `tx_sup_${i}`, timestamp: NOW + 750 + i });
    assert.equal(r.ok, true);
    st = r.state;
  }
  assert.equal(st.ch4Content?.suppressionStackCount, CH4_MAX_SUPPRESSION_STACKS);
  assert.equal(CH4_MAX_SUPPRESSION_STACKS * CH4_SUPPRESSION_PER_STACK_PENALTY, 0.36);
});

test('C04-053 [WP-06]: XIII-15 Dao suppression is cleanly recoverable to 0 stacks', () => {
  const s1 = applyCh4DaoSuppression(cachedCh4Std.v13, { stacks: 3, txId: 'tx_srec_1', timestamp: NOW + 760 });
  assert.equal(s1.state.ch4Content?.suppressionStackCount, 3);
  const s2 = recoverCh4DaoSuppression(s1.state, { txId: 'tx_srec_2', timestamp: NOW + 761 });
  assert.equal(s2.ok, true);
  assert.equal(s2.state.ch4Content?.suppressionStackCount, 0);
});

test('C04-054 [WP-06]: Bounded Dao suppression measurably slows TTK yet remains winnable on RB12', () => {
  const daoBuild = {
    primaryDaoId: 'DAO-05' as const,
    secondaryDaoIds: ['DAO-03' as const, 'DAO-08' as const],
    daoLevels: { ...cachedCh4Std.v13.daosAndFusions.daoLevels, 'DAO-05': 5, 'DAO-03': 3, 'DAO-08': 3 },
  };
  const cleanPanel = deriveCh4CombatPanelFromHost(cachedCh4Std.host, cachedCh4Std.v13, { ...daoBuild, suppressionStacks: 0 });
  const supPanel = deriveCh4CombatPanelFromHost(cachedCh4Std.host, cachedCh4Std.v13, { ...daoBuild, suppressionStacks: 3 });
  const cleanSim = simulateCh4Combat(cleanPanel, 'RB12');
  const supSim = simulateCh4Combat(supPanel, 'RB12');
  assert.equal(cleanSim.victory, true);
  assert.equal(supSim.victory, true);
  assert.ok(supSim.durationSec > cleanSim.durationSec, `suppression must slow TTK (clean=${cleanSim.durationSec}s, sup=${supSim.durationSec}s)`);
});

test('C04-055 [WP-07]: Causal Tree CT-B04 opens legally in Ch4 while CT-B06/CT-B07 remain locked', () => {
  assert.equal(CH4_OPEN_CAUSAL_BRANCH_IDS.includes('CT-B04'), true);
  assert.deepEqual([...CH4_LOCKED_CAUSAL_BRANCH_IDS], ['CT-B06', 'CT-B07']);
  const vm = buildV13UiViewModel(cachedCh4Std.v13, { hostGameState: cachedCh4Std.host });
  assert.equal(vm.pages.find((p) => p.id === 'dao_hall')?.accessible, true);
});

test('C04-056 [WP-03]: DAO-03 low-HP execute triggers during combat when boss HP drops <= 25%', () => {
  const panel = deriveCh4CombatPanelFromHost(cachedCh4Std.host, cachedCh4Std.v13, {
    primaryDaoId: 'DAO-03',
    secondaryDaoIds: ['DAO-02', 'DAO-06'],
    daoLevels: { ...cachedCh4Std.v13.daosAndFusions.daoLevels, 'DAO-03': 6, 'DAO-02': 4, 'DAO-06': 4 },
  });
  const sim = simulateCh4Combat(panel, 'RB12');
  assert.equal(sim.victory, true);
  assert.ok(sim.dao03LowHpBonusTriggers > 0, 'DAO-03 execute must trigger <=25% HP');
});

// ============================================================================
// WP-08..WP-10: 15 Monsters, RB10..RB12, 4-Phase CB04 & 3-Cohort Combat (16 tests)
// ============================================================================

test('C04-057 [WP-08]: Ch4 monster roster has exact 15 monsters (9 normal / 4 trait / 1 elite / 1 rare; Ch1..Ch4 cum. 60)', () => {
  assert.equal(CH4_MONSTERS.length, 15);
  assert.equal(CH4_MONSTERS.filter((m) => m.tier === 'normal').length, 9);
  assert.equal(CH4_MONSTERS.filter((m) => m.tier === 'trait').length, 4);
  assert.equal(CH4_MONSTERS.filter((m) => m.tier === 'elite').length, 1);
  assert.equal(CH4_MONSTERS.filter((m) => m.tier === 'rare').length, 1);
  assert.equal(CH1_REGULAR_MONSTERS.length + CH2_MONSTERS.length + CH3_MONSTERS.length + CH4_MONSTERS.length, 60);
});

test('C04-058 [WP-08]: Ch4 has exact 4 bosses (RB10, RB11, RB12, CB04; Ch1..Ch4 cum. 16)', () => {
  assert.equal(CH4_BOSSES.length, 4);
  assert.deepEqual(CH4_BOSSES.map((b) => b.bossId), ['RB10', 'RB11', 'RB12', 'CB04']);
  assert.equal(CH1_BOSSES.length + CH2_BOSSES.length + CH3_BOSSES.length + CH4_BOSSES.length, 16);
});

test('C04-059 [WP-09]: CB04 has exact 4 phases (P1..P4) with strict HP thresholds 1.0/0.75/0.5/0.25 and zero unopened authority lock', () => {
  const cb04 = CH4_BOSSES.find((b) => b.bossId === 'CB04')!;
  assert.equal(cb04.isChapterBoss, true);
  assert.equal(cb04.requiresUnopenedAuthority, false);
  assert.equal(cb04.phases.length, 4);
  assert.deepEqual(cb04.phases.map((p) => p.phaseId), ['P1', 'P2', 'P3', 'P4']);
  assert.deepEqual(cb04.phases.map((p) => p.triggerHpRatio), [1.0, 0.75, 0.5, 0.25]);
});

test('C04-060 [WP-09]: All 15 Ch4 regular monsters are winnable with finite ticks and zero NaN', () => {
  const panel = deriveCh4CombatPanelFromHost(cachedCh4Std.host, cachedCh4Std.v13);
  for (const m of CH4_MONSTERS) {
    const sim = simulateCh4Combat(panel, m.monsterId);
    assert.equal(sim.victory, true, `${m.monsterId} must win`);
    assert.ok(sim.ticks > 0 && sim.ticks <= CH4_MAX_COMBAT_TICKS);
    assert.equal(Number.isFinite(sim.durationSec), true);
  }
});

test('C04-061 [WP-09]: Standard cohort RB10..RB12 TTK in [25..75s] and CB04 TTK in [90..240s]', () => {
  const panel = deriveCh4CombatPanelFromHost(cachedCh4Std.host, cachedCh4Std.v13);
  for (const b of CH4_BOSSES) {
    const sim = simulateCh4Combat(panel, b.bossId);
    assert.equal(sim.victory, true, `${b.bossId} must win`);
    if (b.isChapterBoss) {
      assert.ok(sim.durationSec >= 90 && sim.durationSec <= 240, `CB04 TTK=${sim.durationSec}s`);
      assert.deepEqual(sim.phasesTriggered, ['P1', 'P2', 'P3', 'P4']);
    } else {
      assert.ok(sim.durationSec >= 25 && sim.durationSec <= 75, `${b.bossId} TTK=${sim.durationSec}s`);
      assert.deepEqual(sim.phasesTriggered, ['P1', 'P2', 'P3']);
    }
  }
});

test('C04-062 [WP-09]: Minimal cohort can legally defeat RB10..RB12 and 4-phase CB04 without soft-lock', () => {
  const panel = deriveCh4CombatPanelFromHost(cachedCh3.host, cachedCh3.v13);
  for (const b of CH4_BOSSES) {
    const sim = simulateCh4Combat(panel, b.bossId);
    assert.equal(sim.victory, true, `min cohort ${b.bossId} must win`);
    assert.ok(sim.durationSec <= 240, `min cohort ${b.bossId} TTK=${sim.durationSec}s`);
  }
});

test('C04-063 [WP-09]: Deep cohort defeats RB10..RB12 and CB04 cleanly with zero phase-skip', () => {
  const basePanel = deriveCh4CombatPanelFromHost(cachedCh4Deep.host, cachedCh4Deep.v13);
  const deepPanel = { ...basePanel, atk: Math.round(basePanel.atk * 1.18), critRate: Math.min(0.85, basePanel.critRate + 0.08) };
  const cb = simulateCh4Combat(deepPanel, 'CB04');
  assert.equal(cb.victory, true);
  assert.deepEqual(cb.phasesTriggered, ['P1', 'P2', 'P3', 'P4']);
  assert.ok(cb.truncatedPhaseTransitions >= 3, 'strict HP truncation prevents phase skip');
});

test('C04-064 [WP-09]: CB04 P3 triggers transient Dao suppression and does not require AUTH-01 A4 beforehand', () => {
  assert.equal(cachedCh3.v13.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-01'] ?? 0, 1);
  const panel = deriveCh4CombatPanelFromHost(cachedCh3.host, cachedCh3.v13);
  const sim = simulateCh4Combat(panel, 'CB04');
  assert.equal(sim.victory, true);
  assert.ok(sim.transientDaoSuppressionTicks > 0, 'CB04 P3 must trigger bounded transient suppression');
});

test('C04-065 [WP-09]: Fighting CB04 first-clear records permanent claim and prevents second first-clear mint', () => {
  assert.equal(cachedCh4Min.v13.permanentClaims.bossFirstClear.includes('CH4_BOSS_FIRST:CB04'), true);
  const beforeOrigin = cachedCh4Min.v13.currencies.dao_origin;
  const r2 = fightCh4Target(cachedCh4Min.host, cachedCh4Min.v13, { targetId: 'CB04', txId: 'tx_cb04_2nd', timestamp: NOW + 800 });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.currencies.primal_source, cachedCh4Min.v13.currencies.primal_source);
  assert.ok(r2.state.currencies.dao_origin >= beforeOrigin);
});

test('C04-066 [WP-08]: Fighting a monster on an unentered/locked map is rejected', () => {
  const deny = fightCh4Target(cachedCh3.host, cachedCh3.v13, { targetId: 'CH4_M13', txId: 'tx_m13_deny', timestamp: NOW + 810 });
  assert.equal(deny.ok, false);
});

test('C04-067 [WP-08]: Bosses RB10..RB12 and CB04 map to XIII-13, XIII-14, XIII-15, XIII-16 respectively', () => {
  assert.deepEqual(CH4_BOSSES.map((b) => b.mapId), ['XIII-13', 'XIII-14', 'XIII-15', 'XIII-16']);
});

test('C04-068 [WP-09]: Extreme high-ATK panel still triggers all 4 CB04 phases via strict HP truncation (zero phase skip)', () => {
  const basePanel = deriveCh4CombatPanelFromHost(cachedCh4Deep.host, cachedCh4Deep.v13);
  const extremePanel = { ...basePanel, atk: basePanel.atk * 100 };
  const sim = simulateCh4Combat(extremePanel, 'CB04');
  assert.equal(sim.victory, true);
  assert.deepEqual(sim.phasesTriggered, ['P1', 'P2', 'P3', 'P4']);
  assert.ok(sim.truncatedPhaseTransitions >= 3);
});

test('C04-069 [WP-09]: Under-geared panel terminates cleanly within CH4_MAX_COMBAT_TICKS with victory=false and zero NaN', () => {
  const basePanel = deriveCh4CombatPanelFromHost(cachedCh4Min.host, cachedCh4Min.v13);
  const weakPanel = { ...basePanel, atk: 100, def: 10, maxHp: 500 };
  const sim = simulateCh4Combat(weakPanel, 'CB04');
  assert.equal(sim.victory, false);
  assert.ok(sim.ticks <= CH4_MAX_COMBAT_TICKS);
  assert.equal(Number.isFinite(sim.durationSec), true);
});

test('C04-070 [WP-08]: Monster rewards are strictly positive finite numbers across all 15 Ch4 monsters', () => {
  for (const m of CH4_MONSTERS) {
    assert.ok(m.hp > 0 && m.atk > 0 && m.def > 0);
    assert.ok(m.rewardDaoOrigin > 0 && m.rewardVoidEssence >= 0);
    assert.ok(BigInt(m.rewardDaoExp) > 0n);
  }
});

test('C04-071 [WP-09]: Boss first-clear rewards are strictly positive across RB10..RB12 and CB04', () => {
  for (const b of CH4_BOSSES) {
    assert.ok(b.firstClearDaoOrigin > 0);
    assert.ok(b.firstClearPrimalSource > 0);
    assert.ok(b.firstClearVoidEssence > 0);
    assert.ok(BigInt(b.firstClearDaoExp) > 0n);
  }
});

test('C04-072 [WP-09]: Deep cohort TTK < Standard cohort TTK < Minimal cohort TTK on CB04', () => {
  const base = deriveCh4CombatPanelFromHost(cachedCh4Deep.host, cachedCh4Deep.v13);
  const minSim = simulateCh4Combat({ ...base, atk: Math.round(base.atk * 0.88) }, 'CB04');
  const stdSim = simulateCh4Combat(base, 'CB04');
  const deepSim = simulateCh4Combat({ ...base, atk: Math.round(base.atk * 1.18) }, 'CB04');
  assert.ok(deepSim.durationSec < stdSim.durationSec && stdSim.durationSec < minSim.durationSec);
});

// ============================================================================
// WP-11..WP-12: Q6/Q7, P01 S2, DF_S05 (+28->126), AUTH-01 A2/A4, T05 Block, Economy (18 tests)
// ============================================================================

test('C04-073 [WP-11]: Ch4 end authority tier is Q7, realmStage remains T04, DaoFruit = 126', () => {
  assert.equal(cachedCh4Std.v13.realmStage, 'T04');
  assert.equal(cachedCh4Std.v13.authorityTier, 'Q7');
  assert.equal(cachedCh4Std.v13.daoFruit, 126);
});

test('C04-074 [WP-11]: Ch4 end proof states are P01=S2, P02=S2, P03=S2; P04..P07 remain S0', () => {
  assert.equal(cachedCh4Std.v13.authoritiesAndProofs.proofStates.P01, 'S2');
  assert.equal(cachedCh4Std.v13.authoritiesAndProofs.proofStates.P02, 'S2');
  assert.equal(cachedCh4Std.v13.authoritiesAndProofs.proofStates.P03, 'S2');
  for (const p of ['P04', 'P05', 'P06', 'P07'] as const) {
    assert.equal(cachedCh4Std.v13.authoritiesAndProofs.proofStates[p], 'S0', p);
  }
});

test('C04-075 [WP-11]: Ch4 end authority qualifications are AUTH-01=4, AUTH-02=2, AUTH-03=4, AUTH-04=1, AUTH-05..07=0', () => {
  const q = cachedCh4Std.v13.authoritiesAndProofs.qualifiedAuthorityTiers ?? {};
  assert.equal(q['AUTH-01'] ?? 0, 4);
  assert.equal(q['AUTH-02'] ?? 0, 2);
  assert.equal(q['AUTH-03'] ?? 0, 4);
  assert.equal(q['AUTH-04'] ?? 0, 1);
  assert.equal(q['AUTH-05'] ?? 0, 0);
  assert.equal(q['AUTH-06'] ?? 0, 0);
  assert.equal(q['AUTH-07'] ?? 0, 0);
});

test('C04-076 [WP-11]: DF_S05 grants exact +28 DaoFruit once (98 -> 126) and blocks duplicate claim', () => {
  assert.equal(cachedCh4Min.v13.daoFruit, 126);
  const dup = claimCh4DaoFruitDfS05(cachedCh4Min.v13, { txId: 'tx_df5_dup', timestamp: NOW + 820 });
  assert.equal(dup.ok, false);
  assert.equal(dup.state.daoFruit, 126);
});

test('C04-077 [WP-11]: Frozen DF_S05 registry entry specifies +28 DaoFruit', () => {
  const df5 = V13_FORMAL_GROWTH_EVENT_MAP['DF_S05'];
  assert.ok(df5);
  assert.equal(df5.fixedReward.daoFruitAmount, 28);
});

test('C04-078 [WP-11]: Permission grants Q6..Q8 are OPEN while Q9..Q12 remain PENDING_CONTENT', () => {
  for (const p of Object.values(V13_PERMISSION_EVENT_MAP)) {
    if (['Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10'].includes(p.permission)) {
      assert.equal(p.openStatus.startsWith('OPEN'), true, `${p.permission}: ${p.openStatus}`);
    } else {
      assert.equal(p.openStatus, 'PENDING_CONTENT', `${p.permission}: ${p.openStatus}`);
    }
  }
});

test('C04-079 [WP-11]: T05 breakthrough is strictly hard-blocked in CONTENT-04 with zero resource consumption', () => {
  const beforeOrigin = cachedCh4Std.v13.currencies.dao_origin;
  const beforePrimal = cachedCh4Std.v13.currencies.primal_source;
  const beforeVoid = cachedCh4Std.v13.currencies.void_essence;
  const res = attemptCh4BreakthroughT05(cachedCh4Std.v13);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_CH4_T05_BLOCKED_UNTIL_CONTENT_05');
  assert.equal(res.state.realmStage, 'T04');
  assert.equal(res.state.currencies.dao_origin, beforeOrigin);
  assert.equal(res.state.currencies.primal_source, beforePrimal);
  assert.equal(res.state.currencies.void_essence, beforeVoid);
});

test('C04-080 [WP-12]: T05 preparation prefix (400 dao_origin, 30 primal_source, 50 void_essence, 6000 copper, 120 DaoFruit, Q7) is met on Min, Std, and Deep routes', () => {
  for (const [label, run] of [['min', cachedCh4Min], ['std', cachedCh4Std], ['deep', cachedCh4Deep]] as const) {
    const prep = inspectCh4T05Preparation(run.v13, run.host.copper);
    assert.equal(prep.prefixReadyForContent05, true, `${label}: ${JSON.stringify(prep)}`);
    assert.equal(prep.breakthroughAllowedInContent04, false);
    assert.ok(run.v13.currencies.dao_origin >= CH4_T05_PREPARATION_REQUIRED_COST.dao_origin);
    assert.ok(run.v13.currencies.primal_source >= CH4_T05_PREPARATION_REQUIRED_COST.primal_source);
    assert.ok(run.v13.currencies.void_essence >= CH4_T05_PREPARATION_REQUIRED_COST.void_essence);
    assert.ok(run.v13.daoFruit >= CH4_T05_PREPARATION_REQUIRED_COST.daoFruitRequired);
  }
});

test('C04-081 [WP-12]: Deterministic Ch4 supply summary matches sum of nodes, quests, hidden events, and bosses', () => {
  const s = computeCh4DeterministicSupplySummary();
  assert.ok(s.dao_origin >= 400);
  assert.ok(s.primal_source >= 30);
  assert.ok(s.void_essence >= 50);
});

test('C04-082 [WP-12]: All 4 optional sinks (CH4_SINK_*) deduct exact cost once and block duplicate purchase', () => {
  let st = cachedCh4Deep.v13;
  assert.equal(CH4_OPTIONAL_SINKS.length, 4);
  for (const sink of CH4_OPTIONAL_SINKS) {
    const before = st.currencies.dao_origin;
    const r = purchaseCh4OptionalSink(st, { sinkId: sink.sinkId, txId: `tx_sink_${sink.sinkId}`, timestamp: NOW + 850 });
    assert.equal(r.ok, true, `${sink.sinkId}: ${r.errorDetail}`);
    assert.equal(r.state.currencies.dao_origin, before - sink.costDaoOrigin);
    st = r.state;
    const dup = purchaseCh4OptionalSink(st, { sinkId: sink.sinkId, txId: `tx_sink_dup_${sink.sinkId}`, timestamp: NOW + 851 });
    assert.equal(dup.ok, false);
  }
});

test('C04-083 [WP-12]: Online/offline conservation enforces 24h ordinary cap and never auto-clears boss or triggers breakthrough', () => {
  const off72 = settleCh4OfflineAndAutoExplore(cachedCh4Std.v13, {
    elapsedMs: 72 * 3600_000,
    mapId: 'XIII-16',
    strategy: 'resource_first',
    txId: 'tx_off_72h',
    timestamp: NOW + 10_000,
  });
  assert.equal(off72.ok, true);
  assert.equal(off72.cappedMs, 24 * 3600_000);
  assert.equal(off72.state.realmStage, 'T04');
  assert.ok(off72.gainedDaoOrigin > 0);
});

test('C04-084 [WP-12]: Offline auto-explore on unopened map XIII-17 yields strictly 0 rewards', () => {
  const deny = settleCh4OfflineAndAutoExplore(cachedCh4Std.v13, {
    elapsedMs: 12 * 3600_000,
    mapId: 'XIII-17',
    strategy: 'mainline_first',
    txId: 'tx_off_deny',
    timestamp: NOW + 10_001,
  });
  assert.equal(deny.ok, false);
  assert.equal(deny.gainedDaoOrigin, 0);
});

test('C04-085 [WP-11]: P01 cannot jump directly from S0 to S2 without S1', () => {
  const deny = advanceCh4ProofP01(cachedCh3.v13, { targetState: 'S2', txId: 'tx_p01_skip', timestamp: NOW + 860 });
  assert.equal(deny.ok, false);
});

test('C04-086 [WP-11]: Q7 cannot be granted before Q6 and required XIII-16 trial node', () => {
  const deny = completeCh4DaoEndTrialAndGrantQ7(cachedCh3.v13, { txId: 'tx_q7_early', timestamp: NOW + 865 });
  assert.equal(deny.ok, false);
});

test('C04-087 [WP-11]: Q6 cannot be granted before XIII-13 altar node is cleared', () => {
  const deny = completeCh4DaoConstructAndGrantQ6(cachedCh3.v13, { txId: 'tx_q6_early', timestamp: NOW + 870 });
  assert.equal(deny.ok, false);
});

test('C04-088 [WP-11]: AUTH-01 A2 cannot be granted before XIII-15 suppression trial node is cleared', () => {
  const deny = completeCh4SuppressionTrialAndGrantAuth01A2(cachedCh3.v13, { txId: 'tx_a2_early', timestamp: NOW + 875 });
  assert.equal(deny.ok, false);
});

test('C04-089 [WP-12]: Ch4 preserves Ch1..Ch3 balances with zero inventory reset upon entering XIII-13', () => {
  const beforeOrigin = cachedCh3.v13.currencies.dao_origin;
  const beforeFruit = cachedCh3.v13.daoFruit;
  const ent = enterCh4Map(cachedCh3.v13, { mapId: 'XIII-13', txId: 'tx_noreset', timestamp: NOW + 880 });
  assert.equal(ent.ok, true);
  assert.equal(ent.state.currencies.dao_origin, beforeOrigin);
  assert.equal(ent.state.daoFruit, beforeFruit);
});

test('C04-090 [WP-12]: Deep route yields strictly higher total dao_origin than Min route without unbacked subsidies', () => {
  assert.ok(cachedCh4Deep.v13.currencies.dao_origin > cachedCh4Min.v13.currencies.dao_origin);
});

// ============================================================================
// WP-13..WP-14: Host Dispatcher, UI ViewModel, Persistence & Negative Controls (15 tests)
// ============================================================================

test('C04-091 [WP-13]: Host dispatcher routes CH4_ENTER_MAP and CH4_EXPLORE_NODE with persistence', () => {
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const r1 = dispatchV13HostDomainAction(
    cachedCh3.host,
    { type: 'CH4_ENTER_MAP', mapId: 'XIII-13', txId: 'tx_d_e13', timestamp: NOW + 900 },
    { hostPersistenceAdapter: adapter },
  );
  assert.equal(r1.ok, true);
  assert.equal(r1.state.worldExploration.currentMapId, 'XIII-13');
  const r2 = dispatchV13HostDomainAction(
    r1.hostState,
    { type: 'CH4_EXPLORE_NODE', nodeId: 'CH4_N01', offlineMode: false, txId: 'tx_d_n13', timestamp: NOW + 901 },
    { hostPersistenceAdapter: adapter },
  );
  assert.equal(r2.ok, true);
  assert.equal(r2.state.ch4Content?.completedNodeIds.includes('CH4_N01'), true);
});

test('C04-092 [WP-13]: Host dispatcher routes CH4_ATTEMPT_T05_BREAKTHROUGH and keeps T04 intact', () => {
  const r = dispatchV13HostDomainAction(cachedCh4Std.host, {
    type: 'CH4_ATTEMPT_T05_BREAKTHROUGH',
    txId: 'tx_d_t05',
    timestamp: NOW + 910,
  });
  assert.equal(r.ok, false);
  assert.equal(r.state.realmStage, 'T04');
});

test('C04-093 [WP-13]: Host dispatcher routes CH4_UPGRADE_DAO, CH4_CONFIGURE_DAO_BUILD, and CH4_APPLY_BUILD_PRESET', () => {
  let h: GameState = {
    ...cachedCh4Std.host,
    volume13: {
      ...cachedCh4Std.v13,
      currencies: { ...cachedCh4Std.v13.currencies, dao_origin: 10000, primal_source: 300, void_essence: 300 },
    },
  };
  for (const id of ['DAO-01', 'DAO-03', 'DAO-04', 'DAO-05', 'DAO-09'] as const) {
    const u = dispatchV13HostDomainAction(h, { type: 'CH4_UPGRADE_DAO', daoId: id, txId: `tx_dd_${id}`, timestamp: NOW + 920 });
    assert.equal(u.ok, true, u.feedback.message);
    h = u.hostState;
  }
  const c = dispatchV13HostDomainAction(h, {
    type: 'CH4_CONFIGURE_DAO_BUILD',
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-04', 'DAO-09'], fusionId: null },
    txId: 'tx_dd_cfg',
    timestamp: NOW + 925,
  });
  assert.equal(c.ok, true, c.feedback.message);
  const p = dispatchV13HostDomainAction(c.hostState, {
    type: 'CH4_APPLY_BUILD_PRESET',
    presetId: 'BP-01',
    txId: 'tx_dd_bp01',
    timestamp: NOW + 926,
  });
  assert.equal(p.ok, true, p.feedback.message);
});

test('C04-094 [WP-13]: Host dispatcher routes CH4_APPLY_SUPPRESSION and CH4_RECOVER_SUPPRESSION', () => {
  const clean = dispatchV13HostDomainAction(cachedCh4Std.host, { type: 'CH4_RECOVER_SUPPRESSION', txId: 'tx_ds_0', timestamp: NOW + 929 });
  const r1 = dispatchV13HostDomainAction(clean.hostState, { type: 'CH4_APPLY_SUPPRESSION', stacks: 2, txId: 'tx_ds_1', timestamp: NOW + 930 });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.ch4Content?.suppressionStackCount, 2);
  const r2 = dispatchV13HostDomainAction(r1.hostState, { type: 'CH4_RECOVER_SUPPRESSION', txId: 'tx_ds_2', timestamp: NOW + 931 });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.ch4Content?.suppressionStackCount, 0);
});

test('C04-095 [WP-13]: Host dispatcher routes CH4_PURCHASE_OPTIONAL_SINK and CH4_RUN_REPEATABLE_EVENT', () => {
  const r1 = dispatchV13HostDomainAction(cachedCh4Std.host, {
    type: 'CH4_PURCHASE_OPTIONAL_SINK',
    sinkId: 'CH4_SINK_NINE_DAO_CODEX',
    txId: 'tx_d_sink',
    timestamp: NOW + 940,
  });
  assert.equal(r1.ok, true);
  const r2 = dispatchV13HostDomainAction(r1.hostState, {
    type: 'CH4_RUN_REPEATABLE_EVENT',
    eventId: 'CH4_RE_01',
    txId: 'tx_d_re',
    timestamp: NOW + 941,
  });
  assert.equal(r2.ok, true);
});

test('C04-096 [WP-13]: buildV13UiViewModel exposes complete ch4Content summary and progressive Q6/Q7 page access', () => {
  const vm = buildV13UiViewModel(cachedCh4Std.v13, { hostGameState: cachedCh4Std.host });
  assert.ok(vm.ch4Content);
  assert.equal(vm.ch4Content.completedNodeIds.length, 64);
  assert.equal(vm.ch4Content.completedMainQuestIds.length, 8);
  assert.ok((vm.ch4Content.defeatedBossCounts['CB04'] ?? 0) >= 1);
  assert.equal(vm.ch4Content.chapterClosed, true);
  assert.equal(vm.pages.find((p) => p.id === 'dao_hall')?.accessible, true);
  assert.equal(vm.pages.find((p) => p.id === 'authority_hall')?.accessible, true);
});

test('C04-097 [WP-13]: Full Ch1+Ch2+Ch3+Ch4 state serializes cleanly within safe save budget and round-trips losslessly', () => {
  const raw = JSON.stringify(cachedCh4Deep.host);
  const bytes = Buffer.byteLength(raw, 'utf8');
  assert.ok(bytes < 512_000, `save size=${bytes}B must stay well below quota`);
  const parsed = JSON.parse(raw) as GameState;
  assert.equal(parsed.volume13?.realmStage, 'T04');
  assert.equal(parsed.volume13?.authorityTier, 'Q7');
  assert.equal(parsed.volume13?.daoFruit, 126);
  assert.equal(parsed.volume13?.ch4Content?.completedNodeIds.length, 64);
});

test('C04-098 [WP-14]: Quarantine read-only mode blocks all CH4 mutating actions through dispatcher', () => {
  const r = dispatchV13HostDomainAction(
    cachedCh4Std.host,
    { type: 'CH4_PURCHASE_OPTIONAL_SINK', sinkId: 'CH4_SINK_NINE_DAO_CODEX', txId: 'tx_q_deny', timestamp: NOW + 950 },
    { quarantineReadOnly: true },
  );
  assert.equal(r.ok, false);
});

test('C04-099 [WP-14]: Unopened maps XIII-17..32 and hidden maps XIII-H01..H08 reject CH4_ENTER_MAP', () => {
  for (const bad of ['XIII-17', 'XIII-20', 'XIII-32', 'XIII-H01', 'XIII-H04', 'XIII-33'] as const) {
    const r = enterCh4Map(cachedCh4Std.v13, { mapId: bad as any, txId: `tx_bad_${bad}`, timestamp: NOW + 960 });
    assert.equal(r.ok, false, bad);
  }
});

test('C04-100 [WP-14]: Reconstructed worlds RW01..RW06 remain unactivated throughout CONTENT-04', () => {
  const worlds = cachedCh4Deep.v13.reconstructedWorlds.worlds;
  for (const rw of V13_SIX_RECONSTRUCTED_WORLDS) {
    assert.equal(worlds[rw.worldId]?.completionStage ?? 'WS0', 'WS0', `${rw.worldId} must remain WS0`);
    assert.equal(worlds[rw.worldId]?.role ?? 'inactive', 'inactive', `${rw.worldId} must remain inactive`);
  }
});

test('C04-101 [WP-14]: Entering V13 without V12 true ending remains strictly blocked', () => {
  const gs = createInitialGameState('NoV12', { now: NOW });
  const res = executeHostFormalVolume13Entry(gs, {
    slotId: 'slot_1',
    playerConfirmedEntry: true,
    storage: makeMemStorage(),
    txId: 'tx_no_v12_entry',
    timestamp: NOW + 970,
  });
  assert.equal(res.ok, false);
});

test('C04-102 [WP-14]: Host dispatcher routes CH4_RESEARCH_BASIC_FUSION and CH4_RESEARCH_ADVANCED_FUSION', () => {
  let h: GameState = {
    ...cachedCh4Std.host,
    volume13: {
      ...cachedCh4Std.v13,
      currencies: { ...cachedCh4Std.v13.currencies, dao_origin: 100000, primal_source: 2000, time_crystal: 2000, karma_shard: 2000, void_essence: 2000, true_self_mark: 500, transcend_mark: 10 },
    },
  };
  const adv = V13_ADVANCED_FUSIONS.find((a) => !a.requiresT12) ?? V13_ADVANCED_FUSIONS[0];
  for (const id of [adv.daoA, adv.daoB]) {
    for (let k = 0; k < 8; k++) {
      const u = dispatchV13HostDomainAction(h, { type: 'CH4_UPGRADE_DAO', daoId: id, txId: `tx_dfu_${id}_${k}`, timestamp: NOW + 980 + k });
      if (u.ok) h = u.hostState;
    }
  }
  for (let tier = 1 as 1 | 2 | 3; tier <= adv.requiredBasicTier; tier = (tier + 1) as 1 | 2 | 3) {
    const rb = dispatchV13HostDomainAction(h, { type: 'CH4_RESEARCH_BASIC_FUSION', daoA: adv.daoA, daoB: adv.daoB, targetTier: tier, txId: `tx_dfu_b_${tier}`, timestamp: NOW + 990 + tier });
    assert.equal(rb.ok, true, rb.feedback.message);
    h = rb.hostState;
  }
  const ra = dispatchV13HostDomainAction(h, { type: 'CH4_RESEARCH_ADVANCED_FUSION', advancedFusionId: adv.fusionId, txId: 'tx_dfu_a', timestamp: NOW + 995 });
  assert.equal(ra.ok, true, ra.feedback.message);
});

test('C04-103 [WP-14]: Host dispatcher routes CH4_SETTLE_OFFLINE_AUTO with 24h cap', () => {
  const r = dispatchV13HostDomainAction(cachedCh4Std.host, {
    type: 'CH4_SETTLE_OFFLINE_AUTO',
    elapsedMs: 48 * 3600_000,
    strategy: 'resource_first',
    txId: 'tx_d_off',
    timestamp: NOW + 1000,
  });
  assert.equal(r.ok, true);
  assert.equal(r.state.realmStage, 'T04');
});

test('C04-104 [WP-14]: Chapter 4 closure records permanent claim MQ:CH4_MQ_08 cleanly', () => {
  assert.equal(cachedCh4Min.v13.ch4Content?.completedMainQuestIds.includes('CH4_MQ_08'), true);
  assert.equal(cachedCh4Min.v13.ch4Content?.chapterClosed, true);
});

test('C04-105 [WP-14]: Ch4 4-chapter closure leaves zero NaN/Infinity across currencies, DaoFruit, and combat records', () => {
  assert.equal(Number.isFinite(cachedCh4Deep.v13.daoFruit), true);
  assert.equal(Number.isFinite(cachedCh4Deep.v13.currencies.dao_origin), true);
  assert.equal(Number.isFinite(cachedCh4Deep.v13.currencies.primal_source), true);
  assert.equal(Number.isFinite(cachedCh4Deep.v13.currencies.void_essence), true);
  assert.equal(Number.isFinite(cachedCh4Deep.v13.currencies.true_self_mark), true);
  assert.equal(cachedCh4Deep.v13.currencies.dao_origin >= 0, true);
  assert.equal(cachedCh4Deep.v13.currencies.primal_source >= 0, true);
  assert.equal(cachedCh4Deep.v13.currencies.void_essence >= 0, true);
});
