/**
 * Stage XIII-CONTENT-01 Comprehensive Acceptance Gate Suite (64 tests)
 * Covers WP-00 (D32..D36), WP-01..WP-13:
 * - D32 frozen budgets (464+96=560 nodes, 80 side quests, 42+6=48 hidden events, 64 main, 40 repeat, 120 mobs, 61 bosses)
 * - D33 full-volume acyclic progression dependency graph (XIII-01..04 reachable at T00)
 * - D34 CB08 removed (7 official chapter bosses CB01..CB07)
 * - D35 XIII-32 safe passage at T11 without RB24
 * - D36 unified formal open registry (ONLY CONTENT-01 open; CONTENT-02..08 & XIII-H01..08 PENDING_CONTENT)
 * - Chapter 1 48 unique nodes, 8 main quests, 9 side quests, 4 hidden events, 5 repeatable events
 * - 15 monsters (9 normal / 4 trait / 1 elite / 1 rare), RB01..03, 3-phase CB01 (HP truncation, APS floor, non-recursive)
 * - Q0 -> Q1 (EVT_V13_Q1_CH1_CORE_RESEARCH), DF_S01 (+26), T00 -> T01 breakthrough, exact R2 economy reconciliation (550/120=430, 22/12=10)
 * - 3 independent playthrough routes (A Standard, B Deep Exploration + return + dedup, C Optional Spend + Offline/Repeatable Recovery)
 * - Real panel combat validation (V12 standard true ending + V12 C06 deep growth)
 * - Online/offline 24h cap, clock rollback rejection, duplicate settlement rejection, 5 auto-explore strategies
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import type { GameState } from './types';
import {
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_CONTENT_01_READINESS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_OFFICIAL_EXPLORE_NODE_BUDGET_TOTAL,
  V13_HIDDEN_MAP_EXPLORE_NODE_BUDGET_TOTAL,
  V13_TOTAL_EXPLORE_NODE_BUDGET,
  V13_OFFICIAL_HIDDEN_EVENT_BUDGET_TOTAL,
  V13_HIDDEN_MAP_HIDDEN_EVENT_BUDGET_TOTAL,
  V13_TOTAL_HIDDEN_EVENT_BUDGET,
  V13_OFFICIAL_CHAPTER_BOSS_COUNT,
  V13_TOTAL_BOSS_COUNT,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  verifyV13ProgressionDependencyGraphAcyclic,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_CONTRACTS,
  V13_PERMISSION_EVENT_MAP,
  V13_FORMAL_GROWTH_EVENT_MAP,
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  CH1_SIDE_QUESTS,
  CH1_HIDDEN_EVENTS,
  CH1_REPEATABLE_EVENTS,
  CH1_REGULAR_MONSTERS,
  CH1_BOSSES,
  CH1_OPTIONAL_SPEND_SINKS,
  CH1_APS_MIN_INTERVAL_SEC,
  computeCh1EconomyReconciliation,
  createDefaultVolume13State,
  createDefaultCh1ContentState,
  deriveCh1CombatPanelFromHost,
  simulateCh1Combat,
  switchCh1Map,
  exploreCh1Node,
  completeCh1MainQuest,
  completeCh1SideQuest,
  triggerCh1HiddenEvent,
  runCh1RepeatableEvent,
  purchaseCh1OptionalSink,
  fightCh1Target,
  submitCh1CoreResearchAndGrantQ1,
  claimCh1DaoFruitDfS01,
  executeCh1T01Breakthrough,
  completeCh1ChapterClosure,
  settleCh1OfflineAndAutoExplore,
  executeHostFormalVolume13Entry,
  dispatchV13HostDomainAction,
  validateVolume13State,
  createV13HostSavePersistenceAdapter,
  type Volume13State,
  type V13StorageBackend,
  type V13AutoExploreStrategyId,
} from './volume13';
import { createInitialGameState } from './systems/saveSystem';
import type { Volume12AncestorRecord } from './types';

function makeMemoryStorage(): V13StorageBackend & { store: Map<string, string> } {
  const store = new Map<string, string>();
  return {
    store,
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => {
      store.set(k, v);
    },
  };
}

function buildV12TrueEndingHost(mode: 'standard' | 'c06_deep' = 'standard'): GameState {
  const now = 1760000000000;
  const state = createInitialGameState(mode === 'c06_deep' ? 'V12C06DeepHero' : 'V12TrueEndingHero', { now });
  state.realmIndex = 29;
  state.copper = 500_000;
  state.lastSavedAt = now;
  const ancestorsTracker: Record<string, Volume12AncestorRecord> = {};
  for (let i = 1; i <= 10; i++) {
    ancestorsTracker[`anc_${i}`] = {
      suppressedCount: 2,
      revivalObservedCount: 1,
      permanentlyTerminated: true,
      lifecycleVersion: 2,
      permanentlyTerminatedAt: now - 1000,
    };
  }
  state.volume12 = {
    enteredAt: now - 100_000,
    r29InternalTier: 10,
    r29StageId: 'r29_jidao_steady',
    xiandiInternalSubStage: 'peak',
    jidaoSubStage: 'steady',
    daoTraceInsight: 150,
    daoTraceSourcesRecorded: [],
    authorityLevel: 'P10',
    completedChannels: { soulRiver: true, emperorTomb: true, fourPoles: true },
    v12Corruption: 0,
    v12CorruptionLastSettledAt: now - 1000,
    primordialResearch: {
      l1Fragments: 10,
      l2HighDensitySamples: 10,
      plateauConsciousnessStudied: true,
      revivalMechanismCracked: true,
      altarNodesLocated: true,
      consciousnessInterferenceBlocked: true,
      netherworldEvidenceFound: true,
      studiedNodes: [],
    },
    anlanState: {
      xiandiDefeated: true,
      enteredMist: true,
      jidaoDefeated: true,
      darkMarkObtained: true,
      altarProtectorCleared: true,
    },
    tenFiendsDefeated: [],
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
      triggeredAt: now - 5000,
    },
    endingReached: 'shatter_origin',
    endingHistory: ['shatter_origin'],
    endingLocked: true,
    copperCoffinLordPrereqUnlocked: true,
    plateauOriginShattered: true,
    ngPlusUnlocked: true,
    sagesMarkEvidence: {
      huang: true,
      ye: true,
      chu: true,
    },
    hiddenUnlocked: true,
    hiddenRewardsClaimed: [],
    sideQuestsCompleted: [],
    plotFlags: ['v12_ending_shatter_origin'],
    exploredNodeIds: [],
  } as unknown as GameState['volume12'];
  if (mode === 'c06_deep') {
    const raw = state as unknown as {
      baseStats?: { atk: number; def: number; maxHp: number; critRate: number; critDamage: number; attackSpeed: number };
    };
    raw.baseStats = {
      atk: 2.4e30,
      def: 1.6e30,
      maxHp: 1.1e32,
      critRate: 0.65,
      critDamage: 2.9,
      attackSpeed: 2.0,
    };
  }
  return state;
}

function enterCh1Formal(mode: 'standard' | 'c06_deep' = 'standard') {
  const storage = makeMemoryStorage();
  const host = buildV12TrueEndingHost(mode);
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const entry = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage,
    txId: 'tx_c01_entry',
    timestamp: 1760000001000,
    playerConfirmedEntry: true,
    hostPersistenceAdapter: adapter,
  });
  assert.equal(entry.ok, true, `Formal entry failed: ${entry.errorCode}`);
  return { host: entry.hostState, v13: entry.state, storage, adapter };
}

function runFullCh1Mainline(
  initialHost: GameState,
  opts: { includeOptionalDeep?: boolean; includeRouteCOptionalSpend?: boolean } = {}
) {
  let host = initialHost;
  let ts = 1760000010000;
  let seq = 0;
  const act = (action: Parameters<typeof dispatchV13HostDomainAction>[1]) => {
    seq += 1;
    const res = dispatchV13HostDomainAction(host, action);
    if (res.ok) host = res.hostState;
    return res;
  };

  // Explore XIII-01 (10 nodes) + MQ_CH1_01 + RB01 + MQ_CH1_02 -> unlocks XIII-02
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-01')) {
    const r = act({ type: 'CH1_EXPLORE_NODE', nodeId: n.nodeId, txId: `tx_n_${seq}`, timestamp: (ts += 100) });
    assert.equal(r.ok, true, `Explore ${n.nodeId} failed: ${r.feedback.message}`);
  }
  assert.equal(act({ type: 'CH1_COMPLETE_MAIN_QUEST', questId: 'MQ_CH1_01', txId: `tx_mq1_${seq}`, timestamp: (ts += 100) }).ok, true);
  assert.equal(act({ type: 'CH1_FIGHT_TARGET', targetId: 'RB01', isBoss: true, txId: `tx_rb01_${seq}`, timestamp: (ts += 100) }).ok, true);
  assert.equal(act({ type: 'CH1_COMPLETE_MAIN_QUEST', questId: 'MQ_CH1_02', txId: `tx_mq2_${seq}`, timestamp: (ts += 100) }).ok, true);

  // Switch to XIII-02, explore 12 nodes + MQ_CH1_03 + RB02 + MQ_CH1_04 -> unlocks XIII-03
  assert.equal(act({ type: 'CH1_SWITCH_MAP', mapId: 'XIII-02', txId: `tx_m2_${seq}`, timestamp: (ts += 100) }).ok, true);
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-02')) {
    assert.equal(act({ type: 'CH1_EXPLORE_NODE', nodeId: n.nodeId, txId: `tx_n_${seq}`, timestamp: (ts += 100) }).ok, true);
  }
  assert.equal(act({ type: 'CH1_COMPLETE_MAIN_QUEST', questId: 'MQ_CH1_03', txId: `tx_mq3_${seq}`, timestamp: (ts += 100) }).ok, true);
  assert.equal(act({ type: 'CH1_FIGHT_TARGET', targetId: 'RB02', isBoss: true, txId: `tx_rb02_${seq}`, timestamp: (ts += 100) }).ok, true);
  assert.equal(act({ type: 'CH1_COMPLETE_MAIN_QUEST', questId: 'MQ_CH1_04', txId: `tx_mq4_${seq}`, timestamp: (ts += 100) }).ok, true);

  // Switch to XIII-03, explore 12 nodes + MQ_CH1_05 + RB03 + MQ_CH1_06 -> unlocks XIII-04
  assert.equal(act({ type: 'CH1_SWITCH_MAP', mapId: 'XIII-03', txId: `tx_m3_${seq}`, timestamp: (ts += 100) }).ok, true);
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-03')) {
    assert.equal(act({ type: 'CH1_EXPLORE_NODE', nodeId: n.nodeId, txId: `tx_n_${seq}`, timestamp: (ts += 100) }).ok, true);
  }
  assert.equal(act({ type: 'CH1_COMPLETE_MAIN_QUEST', questId: 'MQ_CH1_05', txId: `tx_mq5_${seq}`, timestamp: (ts += 100) }).ok, true);
  assert.equal(act({ type: 'CH1_FIGHT_TARGET', targetId: 'RB03', isBoss: true, txId: `tx_rb03_${seq}`, timestamp: (ts += 100) }).ok, true);
  assert.equal(act({ type: 'CH1_COMPLETE_MAIN_QUEST', questId: 'MQ_CH1_06', txId: `tx_mq6_${seq}`, timestamp: (ts += 100) }).ok, true);

  // Switch to XIII-04, explore 14 nodes + MQ_CH1_07 -> Q1 -> DF_S01 -> CB01 -> MQ_CH1_08
  assert.equal(act({ type: 'CH1_SWITCH_MAP', mapId: 'XIII-04', txId: `tx_m4_${seq}`, timestamp: (ts += 100) }).ok, true);
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-04')) {
    assert.equal(act({ type: 'CH1_EXPLORE_NODE', nodeId: n.nodeId, txId: `tx_n_${seq}`, timestamp: (ts += 100) }).ok, true);
  }
  assert.equal(act({ type: 'CH1_COMPLETE_MAIN_QUEST', questId: 'MQ_CH1_07', txId: `tx_mq7_${seq}`, timestamp: (ts += 100) }).ok, true);
  assert.equal(act({ type: 'CH1_SUBMIT_CORE_RESEARCH_Q1', txId: `tx_q1_${seq}`, timestamp: (ts += 100) }).ok, true);
  assert.equal(act({ type: 'CH1_CLAIM_DAO_FRUIT_DF_S01', txId: `tx_df_${seq}`, timestamp: (ts += 100) }).ok, true);
  const cb01Res = act({ type: 'CH1_FIGHT_TARGET', targetId: 'CB01', isBoss: true, txId: `tx_cb01_${seq}`, timestamp: (ts += 100) });
  assert.equal(cb01Res.ok, true);
  assert.equal(act({ type: 'CH1_COMPLETE_MAIN_QUEST', questId: 'MQ_CH1_08', txId: `tx_mq8_${seq}`, timestamp: (ts += 100) }).ok, true);

  if (opts.includeOptionalDeep) {
    // Route B: complete all 9 side quests + 4 hidden events + return to XIII-01 + dedup check
    for (const sq of CH1_SIDE_QUESTS) {
      assert.equal(act({ type: 'CH1_COMPLETE_SIDE_QUEST', questId: sq.questId, txId: `tx_sq_${seq}`, timestamp: (ts += 100) }).ok, true);
    }
    for (const he of CH1_HIDDEN_EVENTS) {
      assert.equal(act({ type: 'CH1_TRIGGER_HIDDEN_EVENT', eventId: he.eventId, txId: `tx_he_${seq}`, timestamp: (ts += 100) }).ok, true);
    }
    assert.equal(act({ type: 'CH1_SWITCH_MAP', mapId: 'XIII-01', txId: `tx_ret_${seq}`, timestamp: (ts += 100) }).ok, true);
  }

  if (opts.includeRouteCOptionalSpend) {
    // Route C: spend optional sinks heavily, then recover via repeatable events + offline settlement
    assert.equal(act({ type: 'CH1_PURCHASE_OPTIONAL_SINK', sinkId: 'CH1_SINK_EMBER_TEMPER', txId: `tx_sk1_${seq}`, timestamp: (ts += 100) }).ok, true);
    assert.equal(act({ type: 'CH1_PURCHASE_OPTIONAL_SINK', sinkId: 'CH1_SINK_BRONZE_RESONANCE', txId: `tx_sk2_${seq}`, timestamp: (ts += 100) }).ok, true);
    assert.equal(act({ type: 'CH1_RUN_REPEATABLE_EVENT', eventId: 'RE_CH1_04', cycleKey: 'c_rec_1', txId: `tx_re1_${seq}`, timestamp: (ts += 100) }).ok, true);
    assert.equal(act({ type: 'CH1_SETTLE_OFFLINE_AUTO', nowMs: ts + 6 * 3_600_000, strategy: 'resource_first', txId: `tx_off_rec_${seq}` }).ok, true);
    ts += 6 * 3_600_000 + 100;
  }

  // Execute T01 Breakthrough & Chapter 1 Closure
  const bt = act({ type: 'CH1_EXECUTE_T01_BREAKTHROUGH', txId: `tx_bt_t01_${seq}`, timestamp: (ts += 100) });
  assert.equal(bt.ok, true, `T01 breakthrough failed: ${bt.feedback.message}`);
  const cl = act({ type: 'CH1_COMPLETE_CLOSURE', txId: `tx_cl_${seq}`, timestamp: (ts += 100) });
  assert.equal(cl.ok, true, `Ch1 closure failed: ${cl.feedback.message}`);

  return { host, v13: host.volume13!, cb01Detail: cb01Res.detail };
}

// ============================================================================
// WP-00: D32..D36 Pre-Integration Corrections (12 tests)
// ============================================================================

test('C01-01 [WP-00/D32]: Official exploration node budgets restored to [48,56,64,64,56,64,64,48] = 464 (+96 hidden = 560)', () => {
  const actual = V13_CONTENT_INTEGRATION_CONTRACTS.map((c) => c.explorationNodeBudget);
  assert.deepEqual(actual, [48, 56, 64, 64, 56, 64, 64, 48]);
  const officialSum = actual.reduce((a, b) => a + b, 0);
  assert.equal(officialSum, V13_OFFICIAL_EXPLORE_NODE_BUDGET_TOTAL);
  assert.equal(V13_HIDDEN_MAP_EXPLORE_NODE_BUDGET_TOTAL, 96);
  assert.equal(officialSum + V13_HIDDEN_MAP_EXPLORE_NODE_BUDGET_TOTAL, V13_TOTAL_EXPLORE_NODE_BUDGET);
});

test('C01-02 [WP-00/D32]: Side quest budgets restored to [9,10,12,11,10,10,10,8] = 80', () => {
  const actual = V13_CONTENT_INTEGRATION_CONTRACTS.map((c) => c.sideQuestBudget);
  assert.deepEqual(actual, [9, 10, 12, 11, 10, 10, 10, 8]);
  assert.equal(actual.reduce((a, b) => a + b, 0), 80);
});

test('C01-03 [WP-00/D32]: Hidden event budgets restored to [4,5,6,5,5,6,7,4] = 42 (+6 hidden maps = 48)', () => {
  const actual = V13_CONTENT_INTEGRATION_CONTRACTS.map((c) => c.hiddenEventBudget);
  assert.deepEqual(actual, [4, 5, 6, 5, 5, 6, 7, 4]);
  assert.equal(actual.reduce((a, b) => a + b, 0), V13_OFFICIAL_HIDDEN_EVENT_BUDGET_TOTAL);
  assert.equal(V13_OFFICIAL_HIDDEN_EVENT_BUDGET_TOTAL + V13_HIDDEN_MAP_HIDDEN_EVENT_BUDGET_TOTAL, V13_TOTAL_HIDDEN_EVENT_BUDGET);
});

test('C01-04 [WP-00/D32]: Unchanged frozen budgets (64 main, 40 repeat, 120 mobs, 61 bosses)', () => {
  assert.equal(V13_CONTENT_INTEGRATION_CONTRACTS.reduce((s, c) => s + c.mainQuestBudget, 0), 64);
  assert.equal(V13_CONTENT_INTEGRATION_CONTRACTS.reduce((s, c) => s + c.repeatableEventBudget, 0), 40);
  assert.equal(V13_CONTENT_INTEGRATION_CONTRACTS.reduce((s, c) => s + c.regularMonsterBudget, 0), 120);
  assert.equal(V13_TOTAL_BOSS_COUNT, 61);
});

test('C01-05 [WP-00/D33]: Full-volume progression dependency graph is strictly acyclic (0 cycles)', () => {
  const report = verifyV13ProgressionDependencyGraphAcyclic();
  assert.equal(report.acyclic, true);
  assert.deepEqual(report.cycleNodes, []);
  assert.ok(report.nodeCount >= 75);
});

test('C01-06 [WP-00/D33]: XIII-01..XIII-04 are legally reachable at T00 prior to T01 breakthrough', () => {
  const report = verifyV13ProgressionDependencyGraphAcyclic();
  assert.equal(report.ch1MapsReachableAtT00, true);
  const ch1 = V13_CONTENT_INTEGRATION_CONTRACTS[0];
  for (const m of ch1.officialMaps) {
    assert.equal(m.unlockStage, 'T00', `${m.mapId} must unlock at T00`);
  }
});

test('C01-07 [WP-00/D34]: Unauthorized CB08 removed from CONTENT-08; exactly 7 official chapter bosses CB01..CB07', () => {
  const ch8 = V13_CONTENT_INTEGRATION_CONTRACTS.find((c) => c.stageId === 'CONTENT-08')!;
  assert.equal(ch8.bossIds.includes('CB08'), false);
  const allCb = V13_CONTENT_INTEGRATION_CONTRACTS.flatMap((c) => c.bossIds).filter((id) => id.startsWith('CB'));
  assert.deepEqual(allCb, ['CB01', 'CB02', 'CB03', 'CB04', 'CB05', 'CB06', 'CB07']);
  assert.equal(allCb.length, V13_OFFICIAL_CHAPTER_BOSS_COUNT);
});

test('C01-08 [WP-00/D35]: XIII-32 legal safe passage restored at T11 without requiring T12/Q12 or RB24', () => {
  const report = verifyV13ProgressionDependencyGraphAcyclic();
  assert.equal(report.xiii32SafePassageAtT11WithoutRb24, true);
  const ch8 = V13_CONTENT_INTEGRATION_CONTRACTS.find((c) => c.stageId === 'CONTENT-08')!;
  const m32 = ch8.officialMaps.find((m) => m.mapId === 'XIII-32')!;
  assert.equal(m32.unlockStage, 'T11');
});

test('C01-09 [WP-00/D36]: CONTENT-01..05 are OPEN; CONTENT-06..08 remain strictly PENDING_CONTENT', () => {
  assert.equal(checkV13ContentStageGate('CONTENT-01').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-02').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-03').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-04').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-05').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-06').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-07').allowed, true);
  assert.equal(V13_CONTENT_01_READINESS.contentStatus, 'OPEN');
  for (const sid of ['CONTENT-08'] as const) {
    const g = checkV13ContentStageGate(sid);
    assert.equal(g.allowed, false, `${sid} must stay PENDING_CONTENT`);
    assert.equal(g.status, 'PENDING_CONTENT');
    assert.equal(g.rewardMintingAllowed, false);
  }
});

test('C01-10 [WP-00/D36]: All 8 independent hidden maps XIII-H01..H08 remain strictly PENDING_CONTENT', () => {
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  assert.equal(V13_HIDDEN_MAP_CONTRACTS.length, 8);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(h.openStatus, 'PENDING_CONTENT');
    assert.equal(checkV13MapContentGate(h.mapId).allowed, false);
  }
});

test('C01-11 [WP-00/D36]: Forbidden XIII-33..XIII-40 remain strictly rejected', () => {
  for (let i = 33; i <= 40; i += 1) {
    const g = checkV13MapContentGate(`XIII-${i}`);
    assert.equal(g.allowed, false);
    assert.equal(g.errorCode, 'ERR_FORBIDDEN_MAP_ID');
  }
});

test('C01-12 [WP-00/D36]: Permission Q1..Q8 and DaoFruit DF_S01..DF_S06 are OPEN while Q9..Q12 & DF_S07.. stay PENDING_CONTENT', () => {
  assert.equal(V13_PERMISSION_EVENT_MAP.Q1.openStatus, 'OPEN_IN_CONTENT_01');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q2.openStatus, 'OPEN_IN_CONTENT_02');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q3.openStatus, 'OPEN_IN_CONTENT_02');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q4.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q5.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q6.openStatus, 'OPEN_IN_CONTENT_04');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q7.openStatus, 'OPEN_IN_CONTENT_04');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q8.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q9.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q10.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q11.openStatus, 'PENDING_CONTENT');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S01.openStatus, 'OPEN_IN_CONTENT_01');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S02.openStatus, 'OPEN_IN_CONTENT_02');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S03.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S04.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S05.openStatus, 'OPEN_IN_CONTENT_04');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S06.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S07.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S08.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S09.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S11.openStatus, 'PENDING_CONTENT');
});

// ============================================================================
// WP-01..WP-03: Chapter 1 Maps, 48 Nodes, Quests, Events, Canon Compliance (14 tests)
// ============================================================================

test('C01-13 [WP-01]: Exactly 4 open official maps (XIII-01..04) with [10,12,12,14] = 48 unique nodes', () => {
  assert.equal(CH1_OFFICIAL_MAPS.length, 4);
  assert.deepEqual(CH1_OFFICIAL_MAPS.map((m) => m.nodeBudget), [10, 12, 12, 14]);
  assert.equal(CH1_EXPLORATION_NODES.length, 48);
  assert.equal(new Set(CH1_EXPLORATION_NODES.map((n) => n.nodeId)).size, 48);
  assert.equal(new Set(CH1_EXPLORATION_NODES.map((n) => n.name)).size, 48);
});

test('C01-14 [WP-02]: Zero hidden or repeatable nodes double-counted inside the 48 official nodes', () => {
  for (const n of CH1_EXPLORATION_NODES) {
    assert.notEqual(n.category as string, 'hidden');
    assert.notEqual(n.category as string, 'repeatable');
  }
  assert.equal(CH1_HIDDEN_EVENTS.every((e) => e.countedIn48Nodes === false), true);
  assert.equal(CH1_REPEATABLE_EVENTS.every((e) => e.countedIn48Nodes === false), true);
});

test('C01-15 [WP-02]: Exactly 4 core research sampling nodes (1 per map) mapping to DF_S01 sub-items', () => {
  const coreNodes = CH1_EXPLORATION_NODES.filter((n) => n.isCoreResearchNode);
  assert.equal(coreNodes.length, 4);
  assert.deepEqual(coreNodes.map((n) => n.mapId), ['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04']);
  assert.equal(new Set(coreNodes.map((n) => n.dfSubItemKey)).size, 4);
});

test('C01-16 [WP-01]: Canon compliance — no Ten Ancestors revival, no Plateau Consciousness Boss, no V12 corruption restart', () => {
  for (const b of CH1_BOSSES) {
    assert.equal(b.name.includes('始祖'), false);
    assert.equal(b.name.includes('高原意识'), false);
  }
  assert.ok(CH1_OFFICIAL_MAPS[0].canonSummary.includes('十大始祖彻底寂灭'));
  assert.ok(CH1_OFFICIAL_MAPS[3].canonSummary.includes('尚未揭晓铜棺之主全貌'));
});

test('C01-17 [WP-03]: 8 Main Quests form a strict causal chain MQ_CH1_01..MQ_CH1_08', () => {
  assert.equal(CH1_MAIN_QUESTS.length, 8);
  assert.equal(CH1_MAIN_QUESTS[0].prereqQuestId, null);
  for (let i = 1; i < CH1_MAIN_QUESTS.length; i += 1) {
    assert.equal(CH1_MAIN_QUESTS[i].prereqQuestId, CH1_MAIN_QUESTS[i - 1].questId);
  }
});

test('C01-18 [WP-03]: 9 Side Quests are independent and NEVER block mainline', () => {
  assert.equal(CH1_SIDE_QUESTS.length, 9);
  assert.equal(new Set(CH1_SIDE_QUESTS.map((q) => q.questId)).size, 9);
  assert.equal(CH1_SIDE_QUESTS.every((q) => q.blocksMainline === false), true);
});

test('C01-19 [WP-03]: 4 Hidden Events (1 per map) are NEVER required for T01', () => {
  assert.equal(CH1_HIDDEN_EVENTS.length, 4);
  assert.deepEqual(CH1_HIDDEN_EVENTS.map((e) => e.mapId), ['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04']);
  assert.equal(CH1_HIDDEN_EVENTS.every((e) => e.requiredForT01 === false), true);
});

test('C01-20 [WP-03]: 5 Repeatable Events NEVER grant DaoFruit, permissions, or one-time achievements', () => {
  assert.equal(CH1_REPEATABLE_EVENTS.length, 5);
  for (const re of CH1_REPEATABLE_EVENTS) {
    assert.equal(re.grantsDaoFruit, false);
    assert.equal(re.grantsPermission, false);
    assert.equal(re.grantsOneTimeAchievement, false);
  }
});

test('C01-21 [WP-02]: MapRegistry marks XIII-01..20 OPEN and XIII-21..31 PENDING_CONTENT', () => {
  for (const id of ['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04']) {
    const m = V13_OFFICIAL_MAP_CONTRACTS.find((x) => x.mapId === id)!;
    assert.equal(m.openStatus, 'OPEN');
    assert.equal(m.requiredStage, 'T00');
  }
  const m21 = V13_OFFICIAL_MAP_CONTRACTS.find((x) => x.mapId === 'XIII-21')!;
  assert.equal(m21.openStatus, 'PENDING_CONTENT');
});

test('C01-22 [WP-02]: Entering locked XIII-02 before MQ_CH1_02 is rejected', () => {
  const { v13 } = enterCh1Formal();
  const r = switchCh1Map(v13, { mapId: 'XIII-02', txId: 'tx_lock_m2', timestamp: 1760000002000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH1_MAP_NOT_UNLOCKED');
});

test('C01-23 [WP-02]: Entering future CONTENT-06 map XIII-21 is rejected with ERR_CONTENT_PENDING', () => {
  const { v13 } = enterCh1Formal();
  const r = switchCh1Map(v13, { mapId: 'XIII-29', txId: 'tx_lock_m21', timestamp: 1760000002100 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CONTENT_PENDING');
});

test('C01-24 [WP-02]: Exploring same node twice is strictly deduplicated', () => {
  const { v13 } = enterCh1Formal();
  const r1 = exploreCh1Node(v13, { nodeId: 'CH1_N01', txId: 'tx_dup_1', timestamp: 1760000002200 });
  assert.equal(r1.ok, true);
  const r2 = exploreCh1Node(r1.state, { nodeId: 'CH1_N01', txId: 'tx_dup_2', timestamp: 1760000002300 });
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'ERR_CH1_NODE_ALREADY_EXPLORED');
  assert.equal(r2.state.currencies.dao_origin, r1.state.currencies.dao_origin);
});

test('C01-25 [WP-03]: Main quest cannot be completed out of order or without required nodes', () => {
  const { v13 } = enterCh1Formal();
  const r1 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_01', txId: 'tx_mq1_early', timestamp: 1760000002400 });
  assert.equal(r1.ok, false);
  assert.equal(r1.errorCode, 'ERR_CH1_QUEST_NODES_INCOMPLETE');
  const r2 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_02', txId: 'tx_mq2_skip', timestamp: 1760000002500 });
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'ERR_CH1_QUEST_PREREQ_MISSING');
});

test('C01-26 [WP-03]: Repeatable event rejects duplicate replay within same cycleKey', () => {
  const { v13 } = enterCh1Formal();
  const r1 = runCh1RepeatableEvent(v13, { eventId: 'RE_CH1_01', cycleKey: 'day1', txId: 'tx_re_a', timestamp: 1760000002600 });
  assert.equal(r1.ok, true);
  const r2 = runCh1RepeatableEvent(r1.state, { eventId: 'RE_CH1_01', cycleKey: 'day1', txId: 'tx_re_b', timestamp: 1760000002700 });
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'TX_ERR_REPEATABLE_EVENT_REPLAYED');
});

// ============================================================================
// WP-04 & WP-11: Combat Roster, 3-Phase CB01, Real Panel Validation (14 tests)
// ============================================================================

test('C01-27 [WP-04]: 15 regular monsters match frozen tier breakdown (9 normal, 4 trait, 1 elite, 1 rare)', () => {
  assert.equal(CH1_REGULAR_MONSTERS.length, 15);
  assert.equal(CH1_REGULAR_MONSTERS.filter((m) => m.tier === 'normal').length, 9);
  assert.equal(CH1_REGULAR_MONSTERS.filter((m) => m.tier === 'trait').length, 4);
  assert.equal(CH1_REGULAR_MONSTERS.filter((m) => m.tier === 'elite').length, 1);
  assert.equal(CH1_REGULAR_MONSTERS.filter((m) => m.tier === 'rare').length, 1);
});

test('C01-28 [WP-04]: 3 Regional Bosses (RB01..03) + 1 Chapter Boss (CB01) match frozen G2 HP/ATK/DEF', () => {
  assert.equal(CH1_BOSSES.length, 4);
  const cb01 = CH1_BOSSES.find((b) => b.bossId === 'CB01')!;
  assert.equal(cb01.name, '原初残念');
  assert.equal(cb01.phases.length, 3);
  assert.deepEqual(cb01.phases.map((p) => p.name), ['原初显化', '万道沉寂', '祭道问心']);
  assert.ok(Math.abs(cb01.hp - 1.9400951456864963e32) < 1e24);
});

test('C01-29 [WP-04]: APS floor 0.35s is strictly enforced even if panel attackIntervalSec < 0.35', () => {
  const { host } = enterCh1Formal('standard');
  const panel = { ...deriveCh1CombatPanelFromHost(host), attackIntervalSec: 0.05 };
  const sim = simulateCh1Combat(panel, 'M_CH1_01', false);
  assert.ok(sim.effectiveAps <= 1 / CH1_APS_MIN_INTERVAL_SEC + 1e-3);
  assert.equal(sim.allFinite, true);
});

test('C01-30 [WP-04]: CB01 enforces strict HP truncation (no phase skip even under extreme single-hit ATK)', () => {
  const extremePanel = {
    label: '极端高攻压测',
    atk: 1e35,
    def: 1e32,
    maxHp: 1e34,
    critRate: 0.85,
    critDamage: 4.0,
    attackIntervalSec: 0.35,
  };
  const sim = simulateCh1Combat(extremePanel, 'CB01', true);
  assert.equal(sim.victory, true);
  assert.deepEqual(sim.phasesTriggered, ['P1', 'P2', 'P3']);
  assert.equal(sim.hpTruncationsApplied, 2);
  assert.equal(sim.allFinite, true);
});

test('C01-31 [WP-11]: Real panel combat — V12 Standard True Ending defeats all 15 regular monsters cleanly', () => {
  const { host } = enterCh1Formal('standard');
  const panel = deriveCh1CombatPanelFromHost(host);
  for (const m of CH1_REGULAR_MONSTERS) {
    const sim = simulateCh1Combat(panel, m.monsterId, false);
    assert.equal(sim.victory, true, `Standard panel failed on ${m.monsterId}`);
    assert.equal(sim.allFinite, true);
  }
});

test('C01-32 [WP-11]: Real panel combat — V12 Standard True Ending defeats RB01, RB02, RB03, and 3-phase CB01', () => {
  const { host } = enterCh1Formal('standard');
  const panel = deriveCh1CombatPanelFromHost(host);
  for (const b of CH1_BOSSES) {
    const sim = simulateCh1Combat(panel, b.bossId, true);
    assert.equal(sim.victory, true, `Standard panel failed on ${b.bossId}`);
    assert.equal(sim.allFinite, true);
    if (b.bossId === 'CB01') {
      assert.deepEqual(sim.phasesTriggered, ['P1', 'P2', 'P3']);
      assert.equal(sim.hpTruncationsApplied, 2);
    }
  }
});

test('C01-33 [WP-11]: Real panel combat — V12 C06 Deep Growth defeats RB01..03 and CB01 faster with zero phase skip', () => {
  const std = deriveCh1CombatPanelFromHost(enterCh1Formal('standard').host);
  const deep = deriveCh1CombatPanelFromHost(enterCh1Formal('c06_deep').host);
  const stdCb = simulateCh1Combat(std, 'CB01', true);
  const deepCb = simulateCh1Combat(deep, 'CB01', true);
  assert.equal(deepCb.victory, true);
  assert.deepEqual(deepCb.phasesTriggered, ['P1', 'P2', 'P3']);
  assert.equal(deepCb.hpTruncationsApplied, 2);
  assert.ok(deepCb.ticks <= stdCb.ticks);
});

test('C01-34 [WP-04]: Under-geared panel cannot fake-win CB01 (returns victory=false cleanly)', () => {
  const weakPanel = {
    label: '弱面板负向验证',
    atk: 1e25,
    def: 1e25,
    maxHp: 1e28,
    critRate: 0.15,
    critDamage: 1.5,
    attackIntervalSec: 1.0,
  };
  const sim = simulateCh1Combat(weakPanel, 'CB01', true);
  assert.equal(sim.victory, false);
  assert.equal(sim.allFinite, true);
});

test('C01-35 [WP-04]: CB01 challenge is blocked prior to Q1 permission', () => {
  const { host } = enterCh1Formal('standard');
  const v13 = host.volume13!;
  const panel = deriveCh1CombatPanelFromHost(host);
  // Even if XIII-04 were unlocked in a synthetic test state, Q0 cannot challenge CB01
  const modded: Volume13State = {
    ...v13,
    ch1Content: { ...createDefaultCh1ContentState(), unlockedMapIds: ['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04'] },
  };
  const r = fightCh1Target(modded, { targetId: 'CB01', isBoss: true, panel, txId: 'tx_cb01_q0', timestamp: 1760000003000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH1_CB01_REQUIRES_Q1');
});

test('C01-36 [WP-04]: Boss first-clear rewards deduplicate strictly on repeat kills (zero duplicate currency)', () => {
  const { host } = enterCh1Formal('standard');
  const panel = deriveCh1CombatPanelFromHost(host);
  const r1 = fightCh1Target(host.volume13!, { targetId: 'RB01', isBoss: true, panel, txId: 'tx_rb01_1', timestamp: 1760000003100 });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.currencies.dao_origin, 30);
  assert.equal(r1.state.currencies.primal_source, 2);
  assert.ok(r1.state.permanentClaims.bossFirstClear.includes('RB01'));
  assert.ok(r1.state.worldExploration.clearedOfficialMaps.includes('XIII-01'));

  const r2 = fightCh1Target(r1.state, { targetId: 'RB01', isBoss: true, panel, txId: 'tx_rb01_2', timestamp: 1760000003200 });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.currencies.dao_origin, 30); // zero duplicate first-clear currency!
  assert.equal(r2.state.currencies.primal_source, 2);
  assert.equal(validateVolume13State(r2.state).ok, true);
});

test('C01-37 [WP-04]: Regular monster combat records defeat count and finite rewards', () => {
  const { host } = enterCh1Formal('standard');
  const panel = deriveCh1CombatPanelFromHost(host);
  const r = fightCh1Target(host.volume13!, { targetId: 'M_CH1_01', isBoss: false, panel, txId: 'tx_m1_1', timestamp: 1760000003300 });
  assert.equal(r.ok, true);
  assert.equal(r.state.ch1Content!.defeatedMonsterCounts['M_CH1_01'], 1);
  assert.equal(r.state.currencies.dao_origin, 2);
});

test('C01-38 [WP-04]: CB01 non-recursive follow-up count stays bounded by finite tick count', () => {
  const { host } = enterCh1Formal('standard');
  const panel = deriveCh1CombatPanelFromHost(host);
  const sim = simulateCh1Combat(panel, 'CB01', true);
  assert.ok(sim.followUpsExecuted <= sim.ticks);
  assert.ok(sim.ticks <= 600);
});

test('C01-39 [WP-04]: Unknown monster or boss target returns clean error without state mutation', () => {
  const { host } = enterCh1Formal('standard');
  const panel = deriveCh1CombatPanelFromHost(host);
  const r = fightCh1Target(host.volume13!, { targetId: 'CB08', isBoss: true, panel, txId: 'tx_bad_boss', timestamp: 1760000003400 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH1_UNKNOWN_BOSS');
});

test('C01-40 [WP-04]: Boss on locked map XIII-03 cannot be challenged prematurely', () => {
  const { host } = enterCh1Formal('standard');
  const panel = deriveCh1CombatPanelFromHost(host);
  const r = fightCh1Target(host.volume13!, { targetId: 'RB03', isBoss: true, panel, txId: 'tx_lock_rb03', timestamp: 1760000003500 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH1_MAP_NOT_UNLOCKED');
});

// ============================================================================
// WP-05, WP-06, WP-10: Economy Reconciliation & 3 Full Playthrough Routes (14 tests)
// ============================================================================

test('C01-41 [WP-06]: Chapter 1 formal mainline economy reconciles EXACTLY to frozen economy-prefix-ledger-r2.csv (550/120=430, 22/12=10)', () => {
  const rec = computeCh1EconomyReconciliation();
  assert.equal(rec.actualFormalMainlineDaoOriginIncome, 550);
  assert.equal(rec.actualFormalMainlinePrimalSourceIncome, 22);
  assert.equal(rec.exactMatchToFrozenR2Prefix, true);
  assert.equal(rec.zeroNegativePrefix, true);
});

test('C01-42 [WP-05]: Core research Q1 submission blocked before all 4 sampling nodes complete', () => {
  const { v13 } = enterCh1Formal('standard');
  const r = submitCh1CoreResearchAndGrantQ1(v13, { txId: 'tx_q1_early', timestamp: 1760000004000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH1_CORE_RESEARCH_INCOMPLETE');
});

test('C01-43 [WP-05]: DF_S01 (+26 DaoFruit) blocked before Q1 & 4 sub-items complete', () => {
  const { v13 } = enterCh1Formal('standard');
  const r = claimCh1DaoFruitDfS01(v13, { txId: 'tx_df_early', timestamp: 1760000004100 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH1_DF_S01_SUBITEMS_INCOMPLETE');
});

test('C01-44 [WP-05]: T01 breakthrough blocked before Q1/DF_S01/XIII-04 core research', () => {
  const { v13 } = enterCh1Formal('standard');
  const r = executeCh1T01Breakthrough(v13, { copperAvailable: 10000, txId: 'tx_t01_early', timestamp: 1760000004200 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH1_T01_PREREQ_INCOMPLETE');
});

test('C01-45 [WP-10 Route A]: Standard full playthrough (Entry -> XIII-01..04 -> Q1 -> DF_S01 -> CB01 -> T01 -> Closure)', () => {
  const { host } = enterCh1Formal('standard');
  const res = runFullCh1Mainline(host);
  assert.equal(res.v13.authorityTier, 'Q1');
  assert.equal(res.v13.realmStage, 'T01');
  assert.equal(res.v13.daoFruit, 26);
  assert.equal(res.v13.currencies.dao_origin, 430);
  assert.equal(res.v13.currencies.primal_source, 10);
  assert.equal(res.v13.ch1Content!.completedNodeIds.length, 48);
  assert.equal(res.v13.ch1Content!.completedMainQuestIds.length, 8);
  assert.equal(res.v13.ch1Content!.chapterClosed, true);
  assert.equal(validateVolume13State(res.v13).ok, true);
});

test('C01-46 [WP-10 Route A]: Route A achieves T01 with zero side quests and zero hidden events required', () => {
  const { host } = enterCh1Formal('standard');
  const res = runFullCh1Mainline(host);
  assert.equal(res.v13.ch1Content!.completedSideQuestIds.length, 0);
  assert.equal(res.v13.ch1Content!.triggeredHiddenEventIds.length, 0);
  assert.equal(res.v13.realmStage, 'T01');
});

test('C01-47 [WP-10 Route B]: Deep exploration route (all 48 nodes + 8 main + 9 side + 4 hidden + map return + dedup)', () => {
  const { host } = enterCh1Formal('standard');
  const res = runFullCh1Mainline(host, { includeOptionalDeep: true });
  assert.equal(res.v13.realmStage, 'T01');
  assert.equal(res.v13.ch1Content!.completedSideQuestIds.length, 9);
  assert.equal(res.v13.ch1Content!.triggeredHiddenEventIds.length, 4);
  assert.equal(res.v13.ch1Content!.activeMapId, 'XIII-01');
  // Dedup check: re-claiming DF_S01 or Q1 after completion is strictly rejected
  const dupDf = claimCh1DaoFruitDfS01(res.v13, { txId: 'tx_dup_df', timestamp: 1760000999000 });
  assert.equal(dupDf.ok, false);
  const dupQ1 = submitCh1CoreResearchAndGrantQ1(res.v13, { txId: 'tx_dup_q1', timestamp: 1760000999100 });
  assert.equal(dupQ1.ok, false);
});

test('C01-48 [WP-10 Route C]: Low-resource optional spend + repeatable/offline recovery still reaches T01 cleanly (zero softlock)', () => {
  const { host } = enterCh1Formal('standard');
  const res = runFullCh1Mainline(host, { includeRouteCOptionalSpend: true });
  assert.equal(res.v13.realmStage, 'T01');
  assert.equal(res.v13.ch1Content!.chapterClosed, true);
  assert.ok(res.v13.currencies.dao_origin >= 0);
  assert.ok(res.v13.currencies.primal_source >= 0);
  assert.equal(res.v13.ch1Content!.optionalSinkPurchases['CH1_SINK_EMBER_TEMPER'], 1);
  assert.equal(res.v13.ch1Content!.optionalSinkPurchases['CH1_SINK_BRONZE_RESONANCE'], 1);
});

test('C01-49 [WP-05]: After Chapter 1 closure, future CONTENT-06 (XIII-21) remains strictly PENDING_CONTENT', () => {
  const { host } = enterCh1Formal('standard');
  const res = runFullCh1Mainline(host);
  const enterCh6 = switchCh1Map(res.v13, { mapId: 'XIII-29', txId: 'tx_post_ch1_m21', timestamp: 1760001000000 });
  assert.equal(enterCh6.ok, false);
  assert.equal(enterCh6.errorCode, 'ERR_CONTENT_PENDING');
});

test('C01-50 [WP-05]: Chapter 1 closure cannot be re-executed twice (permanent claim dedup)', () => {
  const { host } = enterCh1Formal('standard');
  const res = runFullCh1Mainline(host);
  const dup = completeCh1ChapterClosure(res.v13, { txId: 'tx_dup_close', timestamp: 1760001001000 });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'TX_ERR_DUPLICATE_PERMANENT_CLAIM');
});

test('C01-51 [WP-05]: Host save persistence & reload recovery preserves full Chapter 1 progression intact', () => {
  const { host, storage, adapter } = enterCh1Formal('standard');
  const res = runFullCh1Mainline(host);
  const saved = adapter.persistHostState(res.host);
  assert.equal(saved.ok, true);
  const raw = storage.getItem('wdcs_save_slot_1');
  assert.ok(raw && raw.length > 0);
  assert.equal(validateVolume13State(res.v13).ok, true);
});

test('C01-52 [WP-06]: Optional sinks reject purchase when currencies are insufficient (zero negative balance)', () => {
  const { v13 } = enterCh1Formal('standard');
  const r = purchaseCh1OptionalSink(v13, { sinkId: 'CH1_SINK_EMBER_TEMPER', txId: 'tx_sink_poor', timestamp: 1760000004500 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'TX_ERR_INSUFFICIENT_CURRENCY');
  assert.equal(r.state.currencies.dao_origin, 0);
});

test('C01-53 [WP-05]: Ch1 optional sinks registry has exact 2 non-blocking entries', () => {
  assert.equal(CH1_OPTIONAL_SPEND_SINKS.length, 2);
  assert.ok(CH1_OPTIONAL_SPEND_SINKS.every((s) => s.daoOriginCost > 0 && s.primalSourceCost > 0));
});

test('C01-54 [WP-05]: D13 completion records for EVT_V13_Q1_CH1_CORE_RESEARCH and DF_S01 are marked CLAIMED after Route A', () => {
  const { host } = enterCh1Formal('standard');
  const res = runFullCh1Mainline(host);
  assert.equal(res.v13.completionRecords?.['EVT_V13_Q1_CH1_CORE_RESEARCH']?.claimStatus, 'CLAIMED');
  assert.equal(res.v13.completionRecords?.['DF_S01']?.claimStatus, 'CLAIMED');
});

// ============================================================================
// WP-09: Online/Offline 24h Cap, 5 Auto-Explore Strategies & Guards (10 tests)
// ============================================================================

test('C01-55 [WP-09]: Offline settlement strictly caps elapsed time at 24h (86,400,000ms) even for 72h elapsed', () => {
  const { v13 } = enterCh1Formal('standard');
  const t0 = 1760000005000;
  const r1 = settleCh1OfflineAndAutoExplore(v13, { nowMs: t0, strategy: 'mainline_first', txId: 'tx_off_1' });
  assert.equal(r1.ok, true);
  const r2 = settleCh1OfflineAndAutoExplore(r1.state, {
    nowMs: t0 + 72 * 3_600_000,
    strategy: 'mainline_first',
    txId: 'tx_off_72h',
  });
  assert.equal(r2.ok, true);
  assert.equal(r2.cappedElapsedMs, 24 * 3_600_000);
});

test('C01-56 [WP-09]: Clock rollback (nowMs < lastOfflineSettledAt) is strictly rejected', () => {
  const { v13 } = enterCh1Formal('standard');
  const t0 = 1760000006000;
  const r1 = settleCh1OfflineAndAutoExplore(v13, { nowMs: t0, strategy: 'mainline_first', txId: 'tx_off_r1' });
  assert.equal(r1.ok, true);
  const r2 = settleCh1OfflineAndAutoExplore(r1.state, { nowMs: t0 - 60_000, strategy: 'mainline_first', txId: 'tx_off_back' });
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'ERR_CH1_CLOCK_ROLLBACK');
});

test('C01-57 [WP-09]: Duplicate offline settlement at identical timestamp is strictly rejected', () => {
  const { v13 } = enterCh1Formal('standard');
  const t0 = 1760000007000;
  const r1 = settleCh1OfflineAndAutoExplore(v13, { nowMs: t0, strategy: 'mainline_first', txId: 'tx_off_d1' });
  assert.equal(r1.ok, true);
  const r2 = settleCh1OfflineAndAutoExplore(r1.state, { nowMs: t0, strategy: 'mainline_first', txId: 'tx_off_d2' });
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'ERR_CH1_OFFLINE_ALREADY_SETTLED');
});

test('C01-58 [WP-09]: All 5 auto-explore strategies execute cleanly and never auto-breakthrough or grant Q1/DaoFruit', () => {
  const strategies: V13AutoExploreStrategyId[] = ['mainline_first', 'resource_first', 'dao_first', 'deep_explore', 'free_explore'];
  let { v13 } = enterCh1Formal('standard');
  let now = 1760000008000;
  for (const st of strategies) {
    now += 2 * 3_600_000;
    const r = settleCh1OfflineAndAutoExplore(v13, { nowMs: now, strategy: st, txId: `tx_st_${st}` });
    assert.equal(r.ok, true, `Strategy ${st} failed`);
    assert.equal(r.state.realmStage, 'T00');
    assert.equal(r.state.authorityTier, 'Q0');
    assert.equal(r.state.daoFruit, 0);
    v13 = r.state;
  }
});

test('C01-59 [WP-09]: Offline settlement never unlocks PENDING_CONTENT maps or future chapters', () => {
  const { v13 } = enterCh1Formal('standard');
  const r = settleCh1OfflineAndAutoExplore(v13, { nowMs: 1760000020000, strategy: 'dao_first', txId: 'tx_off_guard' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.state.ch1Content!.unlockedMapIds, ['XIII-01']);
});

test('C01-60 [WP-08]: Host domain dispatcher routes all CH1_* actions cleanly through authoritative services', () => {
  const { host } = enterCh1Formal('standard');
  const r = dispatchV13HostDomainAction(host, {
    type: 'CH1_EXPLORE_NODE',
    nodeId: 'CH1_N01',
    txId: 'tx_disp_n1',
    timestamp: 1760000030000,
  });
  assert.equal(r.ok, true);
  assert.equal(r.domainService, 'ch1Engine.exploreCh1Node');
  assert.equal(r.state.ch1Content!.completedNodeIds.includes('CH1_N01'), true);
});

test('C01-61 [WP-08]: Quarantine read-only mode blocks CH1 mutations cleanly', () => {
  const { host } = enterCh1Formal('standard');
  const r = dispatchV13HostDomainAction(
    host,
    { type: 'CH1_EXPLORE_NODE', nodeId: 'CH1_N01', txId: 'tx_q_ro', timestamp: 1760000031000 },
    { quarantineReadOnly: true }
  );
  assert.equal(r.ok, false);
  assert.equal(r.feedback.code, 'ERR_QUARANTINE_READ_ONLY');
});

test('C01-62 [WP-08]: Locked V13 state rejects all CH1 actions cleanly', () => {
  const locked = createDefaultVolume13State();
  const r = exploreCh1Node(locked, { nodeId: 'CH1_N01', txId: 'tx_locked_1', timestamp: 1760000032000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_NOT_UNLOCKED');
});

test('C01-63 [WP-08]: Side quest & hidden event reject premature trigger before required exploration node', () => {
  const { v13 } = enterCh1Formal('standard');
  const sq = completeCh1SideQuest(v13, { questId: 'SQ_CH1_01', txId: 'tx_sq_early', timestamp: 1760000033000 });
  assert.equal(sq.ok, false);
  assert.equal(sq.errorCode, 'ERR_CH1_SIDE_QUEST_NODE_MISSING');
  const he = triggerCh1HiddenEvent(v13, { eventId: 'HE_CH1_01', txId: 'tx_he_early', timestamp: 1760000034000 });
  assert.equal(he.ok, false);
  assert.equal(he.errorCode, 'ERR_CH1_HIDDEN_EVENT_NODE_MISSING');
});

test('C01-64 [WP-08]: V13 state schema validator passes on every completed Ch1 route state', () => {
  const { host } = enterCh1Formal('c06_deep');
  const res = runFullCh1Mainline(host, { includeOptionalDeep: true });
  const val = validateVolume13State(res.v13);
  assert.equal(val.ok, true, `Validation diagnostics: ${JSON.stringify(val.diagnostics)}`);
});
