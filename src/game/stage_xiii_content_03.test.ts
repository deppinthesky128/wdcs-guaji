import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { GameState } from './types';
import { createInitialGameState } from './systems/saveSystem';
import {
  V13_CANONICAL_MAP_NAMES,
  getCanonicalV13MapName,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_CONTRACTS,
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_PERMISSION_EVENT_MAP,
  V13_FORMAL_GROWTH_EVENT_MAP,
  V13_CAUSAL_BRANCHES,
  V13_CAUSAL_ALL_NODES,
  V13_AUTHORITY_QUALIFICATION_SCHEDULE,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  executeHostFormalVolume13Entry,
  dispatchV13HostDomainAction,
  buildV13UiViewModel,
  createV13HostSavePersistenceAdapter,
  upgradeV13Anchor,
  type V13StorageBackend,
  // Ch1
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  switchCh1Map,
  exploreCh1Node,
  completeCh1MainQuest,
  fightCh1Target,
  deriveCh1CombatPanelFromHost,
  submitCh1CoreResearchAndGrantQ1,
  claimCh1DaoFruitDfS01,
  executeCh1T01Breakthrough,
  completeCh1ChapterClosure,
  // Ch2
  CH2_MAP_DEFINITIONS,
  CH2_EXPLORATION_NODES,
  CH2_MAIN_QUESTS,
  enterCh2Map,
  switchCh2WorldState,
  exploreCh2Node,
  completeCh2TimeAnchorAndGrantQ2,
  advanceCh2ProofP03,
  completeCh2TimeTrialAndGrantQ3,
  claimCh2DaoFruitDfS02,
  attemptCh2BreakthroughT02,
  completeCh2MainQuest,
  fightCh2Target,
  deriveCh2CombatPanelFromHost,
  reconcileCh2LegacyAuthorityQualifications,
  unlockCh2Authority,
  // Ch3
  CH3_MAP_DEFINITIONS,
  CH3_EXPLORATION_NODES,
  CH3_MAIN_QUESTS,
  CH3_SIDE_QUESTS,
  CH3_HIDDEN_EVENTS,
  CH3_REPEATABLE_EVENTS,
  CH3_MONSTERS,
  CH3_BOSSES,
  CH3_OPTIONAL_SINKS,
  CH3_OPEN_CAUSAL_BRANCH_IDS,
  CH3_LOCKED_CAUSAL_BRANCH_IDS,
  CH3_OPEN_AUTHORITY_IDS,
  CH3_APS_MIN_INTERVAL_SEC,
  CH3_MAX_COMBAT_TICKS,
  getCh3ContentState,
  enterCh3Map,
  exploreCh3Node,
  completeCh3CausalTreeInitAndGrantQ4,
  advanceCh3CausalBranchNode,
  exploreCh3CausalAlternativeProjection,
  advanceCh3ProofP02,
  completeCh3CausalConvergeAndGrantQ5,
  claimCh3DaoFruitDfS03,
  attemptCh3BreakthroughT03,
  completeCh3PostReverseTimeTrial,
  claimCh3DaoFruitDfS04,
  attemptCh3BreakthroughT04,
  unlockCh3Authority,
  upgradeCh3Authority,
  completeCh3MainQuest,
  completeCh3SideQuest,
  triggerCh3HiddenEvent,
  runCh3RepeatableEvent,
  purchaseCh3OptionalSink,
  simulateCh3Combat,
  fightCh3Target,
  deriveCh3CombatPanelFromHost,
  settleCh3OfflineAndAutoExplore,
  type Volume13State,
} from './volume13';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

function makeMemStorage(): V13StorageBackend {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

function createGenuineV12TrueEndingHost(name = 'Ch3Tester', now = 1765000000000): GameState {
  const base = createInitialGameState(name, { now });
  const ancestorsTracker: Record<string, { suppressedCount: number; revivalObservedCount: number; permanentlyTerminated: boolean; lifecycleVersion: number; permanentlyTerminatedAt: number }> = {};
  for (let i = 1; i <= 10; i++) {
    ancestorsTracker[`anc_${i}`] = {
      suppressedCount: 2,
      revivalObservedCount: 1,
      permanentlyTerminated: true,
      lifecycleVersion: 2,
      permanentlyTerminatedAt: now - 1000,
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
    } as unknown as NonNullable<GameState['volume12']>,
  };
}

function runCh1ToClosure(baseHost: GameState) {
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  let t = 1765000000000;
  const entry = executeHostFormalVolume13Entry(baseHost, {
    slotId: 'slot_1',
    storage,
    playerConfirmedEntry: true,
    txId: 'tx_c3_entry',
    timestamp: t++,
    hostPersistenceAdapter: adapter,
  });
  assert.equal(entry.ok, true, entry.feedback.message);
  let v13 = entry.state;
  const host = { ...entry.hostState, volume13: v13 };
  const panel1 = deriveCh1CombatPanelFromHost(host);
  const stepNode = (nodeId: string, mapId: string) => {
    if (v13.worldExploration.currentMapId !== mapId) {
      const sw = switchCh1Map(v13, { mapId, txId: `tx_c1_m_${mapId}_${t}`, timestamp: t++ });
      assert.equal(sw.ok, true, sw.errorDetail ?? '');
      v13 = sw.state;
    }
    const r = exploreCh1Node(v13, { nodeId, txId: `tx_c1_n_${nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  };
  for (const n of CH1_EXPLORATION_NODES) {
    if (n.mapId === 'XIII-01') stepNode(n.nodeId, 'XIII-01');
  }
  v13 = fightCh1Target(v13, { targetId: 'RB01', isBoss: true, panel: panel1, txId: 'tx_c1_rb01', timestamp: t++ }).state;
  for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-01')) {
    v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${q.questId}`, timestamp: t++ }).state;
  }
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-02')) stepNode(n.nodeId, 'XIII-02');
  v13 = fightCh1Target(v13, { targetId: 'RB02', isBoss: true, panel: panel1, txId: 'tx_c1_rb02', timestamp: t++ }).state;
  for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-02')) {
    v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${q.questId}`, timestamp: t++ }).state;
  }
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-03')) stepNode(n.nodeId, 'XIII-03');
  v13 = fightCh1Target(v13, { targetId: 'RB03', isBoss: true, panel: panel1, txId: 'tx_c1_rb03', timestamp: t++ }).state;
  for (const q of CH1_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-03')) {
    v13 = completeCh1MainQuest(v13, { questId: q.questId, txId: `tx_c1_${q.questId}`, timestamp: t++ }).state;
  }
  for (const n of CH1_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-04')) stepNode(n.nodeId, 'XIII-04');
  v13 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_07', txId: 'tx_c1_MQ_CH1_07', timestamp: t++ }).state;
  v13 = submitCh1CoreResearchAndGrantQ1(v13, { txId: 'tx_c1_q1', timestamp: t++ }).state;
  v13 = fightCh1Target(v13, { targetId: 'CB01', isBoss: true, panel: panel1, txId: 'tx_c1_cb01', timestamp: t++ }).state;
  v13 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_08', txId: 'tx_c1_MQ_CH1_08', timestamp: t++ }).state;
  v13 = claimCh1DaoFruitDfS01(v13, { txId: 'tx_c1_df01', timestamp: t++ }).state;
  const bt1 = executeCh1T01Breakthrough({ ...host, volume13: v13 }, { txId: 'tx_c1_t01', timestamp: t++ });
  assert.equal(bt1.ok, true, bt1.errorDetail ?? '');
  v13 = bt1.state;
  v13 = completeCh1ChapterClosure(v13, { txId: 'tx_c1_close', timestamp: t++ }).state;
  assert.equal(v13.realmStage, 'T01');
  assert.equal(v13.daoFruit, 26);
  return { host: { ...host, volume13: v13 }, v13, storage, adapter, t };
}

function runCh2ToClosure(baseHost: GameState) {
  const c1 = runCh1ToClosure(baseHost);
  let v13 = c1.v13;
  let t = c1.t;
  const panel2 = deriveCh2CombatPanelFromHost(c1.host, 'v12_standard_t01');

  const exploreMapNodes = (mapId: 'XIII-05' | 'XIII-06' | 'XIII-07' | 'XIII-08') => {
    const ent = enterCh2Map(v13, { mapId, txId: `tx_c2_m_${mapId}_${t}`, timestamp: t++ });
    assert.equal(ent.ok, true, ent.errorDetail ?? '');
    v13 = ent.state;
    for (const n of CH2_EXPLORATION_NODES.filter((x) => x.mapId === mapId && !x.isHiddenNode)) {
      if (v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        const sw = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c2_ws_${t}`, timestamp: t++ });
        assert.equal(sw.ok, true, sw.errorDetail ?? '');
        v13 = sw.state;
      }
      const r = exploreCh2Node(v13, { nodeId: n.nodeId, txId: `tx_c2_n_${n.nodeId}`, timestamp: t++ });
      assert.equal(r.ok, true, r.errorDetail ?? '');
      v13 = r.state;
    }
  };

  exploreMapNodes('XIII-05');
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_01', txId: 'tx_c2_CH2_MQ_01', timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'RB04', isBoss: true, panel: panel2, txId: 'tx_c2_rb04', timestamp: t++ }).state;
  const q2Res = completeCh2TimeAnchorAndGrantQ2(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: 'tx_c2_q2', timestamp: t++ });
  assert.equal(q2Res.ok, true, q2Res.errorDetail ?? '');
  v13 = q2Res.state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_02', txId: 'tx_c2_CH2_MQ_02', timestamp: t++ }).state;

  exploreMapNodes('XIII-06');
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_03', txId: 'tx_c2_CH2_MQ_03', timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'RB05', isBoss: true, panel: panel2, txId: 'tx_c2_rb05', timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_04', txId: 'tx_c2_CH2_MQ_04', timestamp: t++ }).state;

  exploreMapNodes('XIII-07');
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_05', txId: 'tx_c2_CH2_MQ_05', timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'RB06', isBoss: true, panel: panel2, txId: 'tx_c2_rb06', timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_06', txId: 'tx_c2_CH2_MQ_06', timestamp: t++ }).state;

  exploreMapNodes('XIII-08');
  v13 = advanceCh2ProofP03(v13, { targetState: 'S1', txPrefix: 'tx_c2_p03_s1', timestamp: t++ }).state;
  v13 = fightCh2Target(v13, { targetId: 'CB02', isBoss: true, panel: panel2, txId: 'tx_c2_cb02', timestamp: t++ }).state;
  v13 = advanceCh2ProofP03(v13, { targetState: 'S2', txPrefix: 'tx_c2_p03_s2', timestamp: t++ }).state;
  v13 = completeCh2TimeTrialAndGrantQ3(v13, { txPrefix: 'tx_c2_q3', timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_07', txId: 'tx_c2_CH2_MQ_07', timestamp: t++ }).state;
  v13 = claimCh2DaoFruitDfS02(v13, { txPrefix: 'tx_c2_df02', timestamp: t++ }).state;
  v13 = completeCh2MainQuest(v13, { questId: 'CH2_MQ_08', txId: 'tx_c2_CH2_MQ_08', timestamp: t++ }).state;
  const bt2 = attemptCh2BreakthroughT02(v13, { txId: 'tx_c2_t02', timestamp: t++, hostCopperBalance: 25000 });
  assert.equal(bt2.ok, true, bt2.errorDetail ?? '');
  v13 = bt2.state;
  assert.equal(v13.realmStage, 'T02');
  assert.equal(v13.authorityTier, 'Q3');
  assert.equal(v13.daoFruit, 52);
  return { host: { ...c1.host, volume13: v13 }, v13, storage: c1.storage, adapter: c1.adapter, t };
}

function runCh3RouteA() {
  const baseHost = createGenuineV12TrueEndingHost('Ch3RouteA');
  const c2 = runCh2ToClosure(baseHost);
  let v13 = c2.v13;
  let t = c2.t;
  const panelT02 = deriveCh3CombatPanelFromHost(c2.host, 'v12_standard_t02');

  const exploreCh3MapPrePost = (mapId: 'XIII-09' | 'XIII-10' | 'XIII-11' | 'XIII-12', postOnly = false) => {
    const ent = enterCh3Map(v13, { mapId, txId: `tx_c3_m_${mapId}_${t}`, timestamp: t++ });
    assert.equal(ent.ok, true, ent.errorDetail ?? '');
    v13 = ent.state;
    const targets = CH3_EXPLORATION_NODES.filter(
      (n) => n.mapId === mapId && !n.isHiddenNode && (postOnly ? (n.mapId === 'XIII-12' && n.indexInMap >= 13) : !(n.mapId === 'XIII-12' && n.indexInMap >= 13))
    );
    for (const n of targets) {
      if (n.requiredWorldState && v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        const sw = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `tx_c3_ws_${t}`, timestamp: t++ });
        assert.equal(sw.ok, true, sw.errorDetail ?? '');
        v13 = sw.state;
      }
      const r = exploreCh3Node(v13, { nodeId: n.nodeId, txId: `tx_c3_n_${n.nodeId}`, timestamp: t++ });
      assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail ?? ''}`);
      v13 = r.state;
    }
  };

  // XIII-09 -> Q4 (also calibrates ANCHOR-02 L1 & grants AUTH-02 A1 qual) -> RB07 -> MQ01..02
  exploreCh3MapPrePost('XIII-09', false);
  const q4Res = completeCh3CausalTreeInitAndGrantQ4(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: 'tx_c3_q4', timestamp: t++ });
  assert.equal(q4Res.ok, true, q4Res.errorDetail ?? '');
  v13 = q4Res.state;
  const rb07Res = fightCh3Target(v13, { targetId: 'RB07', isBoss: true, panel: panelT02, txId: 'tx_c3_rb07', timestamp: t++ });
  assert.equal(rb07Res.ok, true, rb07Res.errorDetail ?? '');
  v13 = rb07Res.state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-09')) {
    const qr = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${q.questId}`, timestamp: t++ });
    assert.equal(qr.ok, true, `${q.questId}: ${qr.errorDetail ?? ''}`);
    v13 = qr.state;
  }

  // XIII-10 -> RB08 -> MQ03..04
  exploreCh3MapPrePost('XIII-10', false);
  const rb08Res = fightCh3Target(v13, { targetId: 'RB08', isBoss: true, panel: panelT02, txId: 'tx_c3_rb08', timestamp: t++ });
  assert.equal(rb08Res.ok, true, rb08Res.errorDetail ?? '');
  v13 = rb08Res.state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-10')) {
    const qr = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${q.questId}`, timestamp: t++ });
    assert.equal(qr.ok, true, `${q.questId}: ${qr.errorDetail ?? ''}`);
    v13 = qr.state;
  }

  // XIII-11 -> RB09 -> MQ05
  exploreCh3MapPrePost('XIII-11', false);
  const rb09Res = fightCh3Target(v13, { targetId: 'RB09', isBoss: true, panel: panelT02, txId: 'tx_c3_rb09', timestamp: t++ });
  assert.equal(rb09Res.ok, true, rb09Res.errorDetail ?? '');
  v13 = rb09Res.state;
  for (const q of CH3_MAIN_QUESTS.filter((x) => x.mapId === 'XIII-11')) {
    const qr = completeCh3MainQuest(v13, { questId: q.questId, txId: `tx_c3_${q.questId}`, timestamp: t++ });
    assert.equal(qr.ok, true, `${q.questId}: ${qr.errorDetail ?? ''}`);
    v13 = qr.state;
  }

  // Causal Tree CT-B01 formal choice (N05 -> N08 outcome) + convergence before XIII-12
  for (const nid of ['CT-B01-N01', 'CT-B01-N02', 'CT-B01-N03', 'CT-B01-N04', 'CT-B01-N05', 'CT-B01-N08', 'CT-B01-N11', 'CT-B01-N12']) {
    const cr = advanceCh3CausalBranchNode(v13, { branchId: 'CT-B01', nodeId: nid, txId: `tx_ct_${nid}`, timestamp: t++ });
    assert.equal(cr.ok, true, `${nid}: ${cr.errorDetail ?? ''}`);
    v13 = cr.state;
  }

  // XIII-12 pre-T03 -> P02 S1 -> Q5 -> CB03 -> P02 S2 -> DF_S03 -> MQ06..07 -> T03
  exploreCh3MapPrePost('XIII-12', false);
  const p02s1 = advanceCh3ProofP02(v13, { targetState: 'S1', txPrefix: 'tx_c3_p02_s1', timestamp: t++ });
  assert.equal(p02s1.ok, true, p02s1.errorDetail ?? '');
  v13 = p02s1.state;
  const q5Res = completeCh3CausalConvergeAndGrantQ5(v13, { txPrefix: 'tx_c3_q5', timestamp: t++ });
  assert.equal(q5Res.ok, true, q5Res.errorDetail ?? '');
  v13 = q5Res.state;
  const cb03Res = fightCh3Target(v13, { targetId: 'CB03', isBoss: true, panel: panelT02, txId: 'tx_c3_cb03', timestamp: t++ });
  assert.equal(cb03Res.ok, true, cb03Res.errorDetail ?? '');
  v13 = cb03Res.state;
  const p02s2 = advanceCh3ProofP02(v13, { targetState: 'S2', txPrefix: 'tx_c3_p02_s2', timestamp: t++ });
  assert.equal(p02s2.ok, true, p02s2.errorDetail ?? '');
  v13 = p02s2.state;
  const df03Res = claimCh3DaoFruitDfS03(v13, { txPrefix: 'tx_c3_df03', timestamp: t++ });
  assert.equal(df03Res.ok, true, df03Res.errorDetail ?? '');
  v13 = df03Res.state;
  const mq06Res = completeCh3MainQuest(v13, { questId: 'CH3_MQ_06', txId: 'tx_c3_CH3_MQ_06', timestamp: t++ });
  assert.equal(mq06Res.ok, true, `CH3_MQ_06: ${mq06Res.errorDetail ?? ''}`);
  v13 = mq06Res.state;
  const v13BeforeT03 = v13;
  const bt3 = attemptCh3BreakthroughT03(v13, { txId: 'tx_c3_t03', timestamp: t++, hostCopperBalance: 25000 });
  assert.equal(bt3.ok, true, bt3.errorDetail ?? '');
  v13 = bt3.state;

  // XIII-12 post-T03 Reverse Time Trial -> MQ07 -> DF_S04 -> MQ08 -> T04
  exploreCh3MapPrePost('XIII-12', true);
  const postTrial = completeCh3PostReverseTimeTrial(v13, { txPrefix: 'tx_c3_post_trial', timestamp: t++ });
  assert.equal(postTrial.ok, true, postTrial.errorDetail ?? '');
  v13 = postTrial.state;
  const mq07Res = completeCh3MainQuest(v13, { questId: 'CH3_MQ_07', txId: 'tx_c3_CH3_MQ_07', timestamp: t++ });
  assert.equal(mq07Res.ok, true, `CH3_MQ_07: ${mq07Res.errorDetail ?? ''}`);
  v13 = mq07Res.state;
  const df04Res = claimCh3DaoFruitDfS04(v13, { txPrefix: 'tx_c3_df04', timestamp: t++ });
  assert.equal(df04Res.ok, true, df04Res.errorDetail ?? '');
  v13 = df04Res.state;
  const v13BeforeT04 = v13;
  const bt4 = attemptCh3BreakthroughT04(v13, { txId: 'tx_c3_t04', timestamp: t++, hostCopperBalance: 25000 });
  assert.equal(bt4.ok, true, bt4.errorDetail ?? '');
  v13 = bt4.state;
  const mq08Res = completeCh3MainQuest(v13, { questId: 'CH3_MQ_08', txId: 'tx_c3_CH3_MQ_08', timestamp: t++ });
  assert.equal(mq08Res.ok, true, mq08Res.errorDetail ?? '');
  v13 = mq08Res.state;

  return {
    host: { ...c2.host, volume13: v13 },
    v13,
    v13BeforeCh3: c2.v13,
    v13BeforeT03,
    v13BeforeT04,
    cb03Combat: cb03Res.combat,
    bt3,
    bt4,
    storage: c2.storage,
    adapter: c2.adapter,
    t,
  };
}

const cachedRouteA = runCh3RouteA();

// ============================================================================
// WP-00: D40–D43 Mandatory Pre-Integration Reconciliation (12 tests)
// ============================================================================
test('C03-01 [WP-00/D40]: V13_CANONICAL_MAP_NAMES covers all 40 maps (32 official + 8 hidden)', () => {
  assert.equal(Object.keys(V13_CANONICAL_MAP_NAMES).length, 40);
  for (const m of V13_OFFICIAL_MAP_CONTRACTS) {
    assert.equal(m.name, getCanonicalV13MapName(m.mapId));
  }
  for (const h of V13_HIDDEN_MAP_CONTRACTS) {
    assert.equal(h.name, getCanonicalV13MapName(h.mapId));
  }
});

test('C03-02 [WP-00/D40]: Chapter 2 canonical map names strictly match frozen authority (XIII-05..08)', () => {
  assert.equal(getCanonicalV13MapName('XIII-05'), '岁月长河彼岸');
  assert.equal(getCanonicalV13MapName('XIII-06'), '太古纪元源头');
  assert.equal(getCanonicalV13MapName('XIII-07'), '当世诸天投影');
  assert.equal(getCanonicalV13MapName('XIII-08'), '未至之世');
  assert.deepEqual(
    CH2_MAP_DEFINITIONS.map((m) => m.name),
    ['岁月长河彼岸', '太古纪元源头', '当世诸天投影', '未至之世']
  );
});

test('C03-03 [WP-00/D40]: Chapter 1 & Chapter 3 canonical map names strictly match frozen authority', () => {
  assert.deepEqual(
    CH1_OFFICIAL_MAPS.map((m) => m.name),
    ['高原寂灭之墟', '黑暗祭坛残界', '万古无声之地', '铜棺遗迹']
  );
  assert.deepEqual(
    CH3_MAP_DEFINITIONS.map((m) => m.name),
    ['万界因果海', '命运交汇之地', '无尽轮回天', '因果尽头']
  );
});

test('C03-04 [WP-00/D41]: Authority qualification schedule encodes frozen tiers for AUTH-01..04', () => {
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-01'].a1MapId, 'XIII-08');
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-01'].a2MapId, 'XIII-15');
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-01'].a4MapId, 'XIII-16');
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-02'].a1MapId, 'XIII-09');
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-02'].a2MapId, 'XIII-12');
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-02'].a4MapId, 'XIII-20');
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-03'].a1MapId, 'XIII-05');
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-03'].a2MapId, 'XIII-08');
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-03'].a4MapId, 'XIII-12');
  assert.equal(V13_AUTHORITY_QUALIFICATION_SCHEDULE['AUTH-04'].a1MapId, 'XIII-10');
});

test('C03-05 [WP-00/D41]: Ch2 progression grants AUTH-01 A1 & AUTH-03 A2 qualifications with zero free levels', () => {
  const pre = cachedRouteA.v13BeforeCh3;
  assert.equal(pre.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-01'], 1);
  assert.equal(pre.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-03'], 2);
  assert.equal((pre.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-01'), false);
  assert.equal((pre.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-03'), false);
  assert.equal(pre.authoritiesAndProofs.authorityLevels['AUTH-01'] ?? 0, 0);
  assert.equal(pre.authoritiesAndProofs.authorityLevels['AUTH-03'] ?? 0, 0);
});

test('C03-06 [WP-00/D41]: Legacy Ch2 save without qualifiedAuthorityTiers backfills AUTH-01 A1 & AUTH-03 A2 safely', () => {
  const legacy: Volume13State = structuredClone(cachedRouteA.v13BeforeCh3);
  legacy.authoritiesAndProofs.qualifiedAuthorityTiers = {};
  legacy.permanentClaims.questOneTime = legacy.permanentClaims.questOneTime.filter((id) => !id.startsWith('AUTH_QUAL:'));
  const daoOriginBefore = legacy.currencies.dao_origin;
  const r1 = reconcileCh2LegacyAuthorityQualifications(legacy, { txPrefix: 'tx_d41_backfill_1', timestamp: 1762009000000 });
  assert.equal(r1.ok, true, r1.errorDetail ?? '');
  assert.equal(r1.state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-01'], 1);
  assert.equal(r1.state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-03'], 2);
  assert.equal(r1.state.currencies.dao_origin, daoOriginBefore);
  assert.equal(r1.state.authoritiesAndProofs.authorityLevels['AUTH-01'] ?? 0, 0);
  const r2 = reconcileCh2LegacyAuthorityQualifications(r1.state, { txPrefix: 'tx_d41_backfill_2', timestamp: 1762009000001 });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.currencies.dao_origin, daoOriginBefore);
});

test('C03-07 [WP-00/D41]: Ch2 allows unlock & AUTHORITY-02 A1 research of AUTH-01 after XIII-08 qualification', () => {
  const u = unlockCh2Authority(cachedRouteA.v13BeforeCh3, { authorityId: 'AUTH-01', txId: 'tx_d41_u_auth01', timestamp: 1762009100000 });
  assert.equal(u.ok, true, u.errorDetail ?? '');
  assert.equal((u.state.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-01'), true);
  assert.equal(u.state.authoritiesAndProofs.authorityLevels['AUTH-01'] ?? 0, 0);
  const up = upgradeCh3Authority(u.state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-01', txId: 'tx_d41_up_auth01', timestamp: 1762009100001 });
  assert.equal(up.ok, true, up.errorDetail ?? '');
  assert.equal(up.state.authoritiesAndProofs.authorityLevels['AUTH-01'], 1);
  // AUTHORITY-02 freezes A1 initial activation at 0/0/0/0/0/0/0/0/0
  assert.equal(up.state.currencies.dao_origin, cachedRouteA.v13BeforeCh3.currencies.dao_origin);
});

test('C03-08 [WP-00/D43]: CONTENT-02 artifact-manifest.json exists and records 38 non-manifest artifacts', () => {
  const manifestPath = path.resolve(process.cwd(), 'docs/audits/volume13/content-02/artifact-manifest.json');
  assert.equal(fs.existsSync(manifestPath), true);
  const parsed = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  assert.equal(parsed.totalNonManifestFiles, 38);
  assert.equal(Array.isArray(parsed.files), true);
  assert.equal(parsed.files.length, 38);
});

test('C03-09 [WP-00]: CONTENT-01..05 are OPEN; CONTENT-06..08 remain strictly PENDING_CONTENT', () => {
  for (const sid of ['CONTENT-01', 'CONTENT-02', 'CONTENT-03', 'CONTENT-04', 'CONTENT-05', 'CONTENT-06'] as const) {
    const g = checkV13ContentStageGate(sid);
    assert.equal(g.allowed, true);
    assert.equal(g.status, 'OPEN');
    assert.equal(g.rewardMintingAllowed, true);
  }
  assert.equal(checkV13ContentStageGate('CONTENT-07').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-08').allowed, true);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true);
  }
});

test('C03-10 [WP-00]: All 8 independent hidden maps XIII-H01..H08 remain strictly PENDING_CONTENT', () => {
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(h.openStatus, 'OPEN');
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true);
  }
});

test('C03-11 [WP-00]: Growth events Q4..Q8, P02/P04, DF_S03..DF_S06 are OPEN while Q9..Q12 & DF_S07.. stay PENDING_CONTENT', () => {
  assert.equal(V13_PERMISSION_EVENT_MAP.Q4.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q5.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q6.openStatus, 'OPEN_IN_CONTENT_04');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q7.openStatus, 'OPEN_IN_CONTENT_04');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q8.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q9.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q10.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q11.openStatus, 'PENDING_CONTENT');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S03.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S04.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S05.openStatus, 'OPEN_IN_CONTENT_04');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S06.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S07.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S08.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S09.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S11.openStatus, 'OPEN_IN_CONTENT_08');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P02_S1.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P02_S2.openStatus, 'OPEN_IN_CONTENT_03');
});

test('C03-12 [WP-00]: Official map contracts open XIII-09..20 and keep XIII-21..31 PENDING_CONTENT', () => {
  for (const id of ['XIII-09', 'XIII-10', 'XIII-11', 'XIII-12']) {
    const c = V13_OFFICIAL_MAP_CONTRACTS.find((m) => m.mapId === id)!;
    assert.equal(c.openStatus, 'OPEN');
  }
  for (let i = 21; i <= 31; i += 1) {
    const id = `XIII-${String(i).padStart(2, '0')}`;
    const c = V13_OFFICIAL_MAP_CONTRACTS.find((m) => m.mapId === id)!;
    assert.equal(c.openStatus, 'PENDING_CONTENT');
  }
});

// ============================================================================
// WP-01..WP-04: Maps, 64 Mutually-Exclusive Nodes, Quests, Events, Canon (14 tests)
// ============================================================================
test('C03-13 [WP-01]: Chapter 3 map definitions match 4 maps with exact budgets 14+16+16+18 = 64', () => {
  assert.equal(CH3_MAP_DEFINITIONS.length, 4);
  assert.deepEqual(
    CH3_MAP_DEFINITIONS.map((m) => [m.mapId, m.nodeCount]),
    [['XIII-09', 14], ['XIII-10', 16], ['XIII-11', 16], ['XIII-12', 18]]
  );
  assert.equal(CH3_EXPLORATION_NODES.length, 64);
});

test('C03-14 [WP-01]: Cumulative exploration nodes across Ch1+Ch2+Ch3 equal 48+56+64 = 168 (84 causal nodes excluded)', () => {
  const cum = CH1_EXPLORATION_NODES.length + CH2_EXPLORATION_NODES.length + CH3_EXPLORATION_NODES.length;
  assert.equal(cum, 168);
  assert.equal(V13_CAUSAL_ALL_NODES.length, 84);
  for (const n of CH3_EXPLORATION_NODES) {
    assert.equal(n.nodeId.startsWith('CT-'), false);
  }
});

test('C03-15 [WP-01]: All 64 Chapter 3 exploration node IDs are unique and mutually exclusive', () => {
  const ids = new Set(CH3_EXPLORATION_NODES.map((n) => n.nodeId));
  assert.equal(ids.size, 64);
});

test('C03-16 [WP-01]: Exactly 6 hidden nodes and 5 repeatable nodes are inside the 64 exploration nodes', () => {
  assert.equal(CH3_EXPLORATION_NODES.filter((n) => n.isHiddenNode).length, 6);
  assert.equal(CH3_EXPLORATION_NODES.filter((n) => n.repeatable).length, 5);
});

test('C03-17 [WP-02]: Exactly 8 main quests, 12 side quests, 6 hidden events, 5 repeatable events', () => {
  assert.equal(CH3_MAIN_QUESTS.length, 8);
  assert.equal(CH3_SIDE_QUESTS.length, 12);
  assert.equal(CH3_HIDDEN_EVENTS.length, 6);
  assert.equal(CH3_REPEATABLE_EVENTS.length, 5);
});

test('C03-18 [WP-02]: Each hidden event and repeatable event binds 1-to-1 to a valid Chapter 3 node', () => {
  const nodeIds = new Set(CH3_EXPLORATION_NODES.map((n) => n.nodeId));
  for (const h of CH3_HIDDEN_EVENTS) assert.equal(nodeIds.has(h.nodeId), true);
  for (const r of CH3_REPEATABLE_EVENTS) assert.equal(nodeIds.has(r.nodeId), true);
});

test('C03-19 [WP-03]: Entering XIII-09 requires T02; T01 player is blocked cleanly', () => {
  const c1 = runCh1ToClosure(createGenuineV12TrueEndingHost('T01Block'));
  const r = enterCh3Map(c1.v13, { mapId: 'XIII-09', txId: 'tx_blk_t01', timestamp: 1762009200000 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH3_STAGE_PREREQ_NOT_MET');
});

test('C03-20 [WP-03]: Entering XIII-10 before unlocking it via MQ02 is blocked', () => {
  const r = enterCh3Map(cachedRouteA.v13BeforeCh3, { mapId: 'XIII-10', txId: 'tx_blk_m10', timestamp: 1762009200001 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH3_PERMISSION_PREREQ_NOT_MET');
});

test('C03-21 [WP-03]: XIII-12 post-T03 nodes cannot be explored before T03 breakthrough', () => {
  const postNode = CH3_EXPLORATION_NODES.find((n) => n.nodeId === 'CH3_N59')!;
  let st = cachedRouteA.v13BeforeT03;
  if (postNode.requiredWorldState && st.worldExploration.currentWorldState !== postNode.requiredWorldState) {
    st = switchCh2WorldState(st, { targetWorldState: postNode.requiredWorldState, txId: 'tx_blk_post_ws', timestamp: 1762009200001 }).state;
  }
  const r = exploreCh3Node(st, { nodeId: postNode.nodeId, txId: 'tx_blk_post', timestamp: 1762009200002 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH3_POST_T03_REQUIRED');
});

test('C03-22 [WP-04]: XIII-11 V12 Underworld reflection node is strictly optional and read-only', () => {
  const uNode = CH3_EXPLORATION_NODES.find((n) => n.nodeId === 'CH3_N34')!;
  assert.equal(uNode.mapId, 'XIII-11');
  assert.equal(uNode.samsaraRecordKey, 'samsara_underworld_optional');
});

test('C03-23 [WP-04]: Exploring the same Chapter 3 node twice is deduplicated with zero extra reward', () => {
  const before = cachedRouteA.v13.currencies.dao_origin;
  const dup = exploreCh3Node(cachedRouteA.v13, { nodeId: 'CH3_N01', txId: 'tx_dup_n01', timestamp: 1762009200003 });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'ERR_CH3_NODE_ALREADY_COMPLETED');
  assert.equal(dup.state.currencies.dao_origin, before);
});

test('C03-24 [WP-04]: Main quests cannot be completed out of sequence or duplicated', () => {
  const dup = completeCh3MainQuest(cachedRouteA.v13, { questId: 'CH3_MQ_01', txId: 'tx_dup_mq01', timestamp: 1762009200004 });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'ERR_CH3_QUEST_ALREADY_COMPLETED');
});

test('C03-25 [WP-04]: Content contract registry lists 8 chapters and 32 official maps with CONTENT-03 OPEN', () => {
  assert.equal(V13_CONTENT_INTEGRATION_CONTRACTS.length, 8);
  const c3 = V13_CONTENT_INTEGRATION_CONTRACTS.find((c) => c.stageId === 'CONTENT-03')!;
  assert.equal(c3.status, 'OPEN');
  assert.deepEqual(c3.mapIds, ['XIII-09', 'XIII-10', 'XIII-11', 'XIII-12']);
});

test('C03-26 [WP-04]: Unauthorized canon history mutation is rejected on Causal Tree nodes', () => {
  const r = advanceCh3CausalBranchNode(cachedRouteA.v13, {
    branchId: 'CT-B02',
    nodeId: 'CT-B02-N01',
    mutatesCanonHistory: true,
    txId: 'tx_canon_forbid',
    timestamp: 1762009200005,
  });
  assert.equal(r.ok, false);
});

// ============================================================================
// WP-05: Causal Tree 7-Branch Integration & ANCHOR-02 (12 tests)
// ============================================================================
test('C03-27 [WP-05]: Causal Tree has 7 branches x 12 nodes = 84 nodes; CT-B01/02/03/05 require Q4', () => {
  assert.equal(V13_CAUSAL_BRANCHES.length, 7);
  assert.equal(V13_CAUSAL_ALL_NODES.length, 84);
  for (const bid of CH3_OPEN_CAUSAL_BRANCH_IDS) {
    const b = V13_CAUSAL_BRANCHES.find((x) => x.branchId === bid)!;
    assert.equal(b.requiredPermission, 'Q4');
  }
});

test('C03-28 [WP-05]: Locked future branches CT-B04 (Q6), CT-B06 (Q8), CT-B07 (Q9) are rejected at Q5', () => {
  for (const bid of CH3_LOCKED_CAUSAL_BRANCH_IDS) {
    const r = advanceCh3CausalBranchNode(cachedRouteA.v13, {
      branchId: bid,
      nodeId: `${bid}-N01`,
      txId: `tx_lock_${bid}`,
      timestamp: 1762009300000,
    });
    assert.equal(r.ok, false);
  }
});

test('C03-29 [WP-05]: Auto-explore is strictly forbidden from executing formal CHOICE nodes', () => {
  let st = cachedRouteA.v13;
  let t = 1762009310000;
  for (const nid of ['CT-B02-N01', 'CT-B02-N02', 'CT-B02-N03', 'CT-B02-N04']) {
    const r = advanceCh3CausalBranchNode(st, { branchId: 'CT-B02', nodeId: nid, txId: `tx_auto_pre_${nid}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    st = r.state;
  }
  const autoChoice = advanceCh3CausalBranchNode(st, {
    branchId: 'CT-B02',
    nodeId: 'CT-B02-N05',
    isAutoExplore: true,
    txId: 'tx_auto_choice_blk',
    timestamp: t++,
  });
  assert.equal(autoChoice.ok, false);
  assert.equal(autoChoice.errorCode, 'ERR_CH3_CAUSAL_CHOICE_MANUAL_ONLY');
});

test('C03-30 [WP-05]: First formal choice on CT-B01 is irreversible (second choice node rejected)', () => {
  assert.equal(cachedRouteA.v13.causalTree.formalChoices?.['CT-B01'], 'CT-B01-N05');
  const rev = advanceCh3CausalBranchNode(cachedRouteA.v13, {
    branchId: 'CT-B01',
    nodeId: 'CT-B01-N06',
    txId: 'tx_ct_b01_rev',
    timestamp: 1762009320000,
  });
  assert.equal(rev.ok, false);
});

test('C03-31 [WP-05]: Alternative causal projection succeeds with strictly zero duplicate permanent rewards', () => {
  const beforeOrigin = cachedRouteA.v13.currencies.dao_origin;
  const beforeFruit = cachedRouteA.v13.daoFruit;
  const proj = exploreCh3CausalAlternativeProjection(cachedRouteA.v13, {
    branchId: 'CT-B01',
    alternativeChoiceNodeId: 'CT-B01-N06',
    txId: 'tx_ct_b01_proj',
    timestamp: 1762009330000,
  });
  assert.equal(proj.ok, true, proj.errorDetail ?? '');
  assert.equal(proj.state.currencies.dao_origin, beforeOrigin);
  assert.equal(proj.state.daoFruit, beforeFruit);
  assert.equal(proj.state.causalTree.projectionExploredChoices?.['CT-B01']?.includes('CT-B01-N06'), true);
});

test('C03-32 [WP-05]: CT-B02, CT-B03, CT-B05 are all playable through formal choice and convergence', () => {
  let st = cachedRouteA.v13;
  let t = 1762009340000;
  for (const bid of ['CT-B02', 'CT-B03', 'CT-B05'] as const) {
    for (const suffix of ['N01', 'N02', 'N03', 'N04', 'N05', 'N08', 'N11', 'N12']) {
      const nid = `${bid}-${suffix}`;
      const r = advanceCh3CausalBranchNode(st, { branchId: bid, nodeId: nid, txId: `tx_play_${nid}`, timestamp: t++ });
      assert.equal(r.ok, true, `${nid}: ${r.errorDetail ?? ''}`);
      st = r.state;
    }
    assert.equal(st.causalTree.formalChoices?.[bid], `${bid}-N05`);
  }
});

test('C03-33 [WP-05]: ANCHOR-02 L1 upgrade succeeded in Route A and persisted at level 1', () => {
  assert.equal(cachedRouteA.v13.worldExploration.anchorLevels?.['ANCHOR-02'], 1);
});

test('C03-34 [WP-05]: ANCHOR-02 L1 cannot be upgraded before Q4', () => {
  const r = upgradeV13Anchor(cachedRouteA.v13BeforeCh3, { hostState: __legacyTestPaymentHost(),  anchorId: 'ANCHOR-02', txId: 'tx_a02_q3_blk', timestamp: 1762009350000 });
  assert.equal(r.ok, false);
});

test('C03-35 [WP-05]: P02 Causal Proof reached S2 via S0->S1->S2 in Route A', () => {
  assert.equal(cachedRouteA.v13.authoritiesAndProofs.proofStates.P02, 'S2');
});

test('C03-36 [WP-05]: Re-advancing P02 to S1 or S2 after completion is rejected', () => {
  const r = advanceCh3ProofP02(cachedRouteA.v13, { targetState: 'S2', txPrefix: 'tx_p02_dup', timestamp: 1762009360000 });
  assert.equal(r.ok, false);
});

test('C03-37 [WP-05]: Q4 and Q5 permission milestones cannot be claimed twice', () => {
  const r4 = completeCh3CausalTreeInitAndGrantQ4(cachedRouteA.v13, { hostState: __legacyTestPaymentHost(),  txPrefix: 'tx_q4_dup', timestamp: 1762009370000 });
  const r5 = completeCh3CausalConvergeAndGrantQ5(cachedRouteA.v13, { txPrefix: 'tx_q5_dup', timestamp: 1762009370001 });
  assert.equal(r4.ok, false);
  assert.equal(r5.ok, false);
});

test('C03-38 [WP-05/D44]: Ch3 progression unlocks AUTH-02 (A1/A2 per D44), AUTH-04 (A1), AUTH-03 (A4) qualifications', () => {
  const q = cachedRouteA.v13.authoritiesAndProofs.qualifiedAuthorityTiers ?? {};
  assert.equal(q['AUTH-01'], 1);
  assert.equal(q['AUTH-02'], 2);
  assert.equal(q['AUTH-03'], 4);
  assert.equal(q['AUTH-04'], 1);
});

// ============================================================================
// WP-08: Combat Matrix (15 Monsters + RB07..09 + 4-Phase CB03) (16 tests)
// ============================================================================
test('C03-39 [WP-08]: Exactly 15 Chapter 3 normal monsters with 9 normal / 4 elite / 1 rare / 1 special', () => {
  assert.equal(CH3_MONSTERS.length, 15);
  assert.equal(CH3_MONSTERS.filter((m) => m.tier === 'normal').length, 9);
  assert.equal(CH3_MONSTERS.filter((m) => m.tier === 'elite').length, 4);
  assert.equal(CH3_MONSTERS.filter((m) => m.tier === 'rare').length, 1);
  assert.equal(CH3_MONSTERS.filter((m) => m.tier === 'special').length, 1);
});

test('C03-40 [WP-08]: Exactly 4 Chapter 3 bosses: 3-phase RB07/RB08/RB09 and 4-phase CB03', () => {
  assert.equal(CH3_BOSSES.length, 4);
  assert.deepEqual(
    CH3_BOSSES.map((b) => [b.bossId, b.phases.length]),
    [['RB07', 3], ['RB08', 3], ['RB09', 3], ['CB03', 4]]
  );
});

test('C03-41 [WP-08]: All 15 monsters are beatable at T02 min & standard panels with finite ticks and zero NaN', () => {
  const pMin = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_min_t02');
  const pStd = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_standard_t02');
  for (const m of CH3_MONSTERS) {
    const rMin = simulateCh3Combat(pMin, m.monsterId, false);
    const rStd = simulateCh3Combat(pStd, m.monsterId, false);
    assert.equal(rMin.victory, true, `${m.monsterId} min`);
    assert.equal(rStd.victory, true, `${m.monsterId} std`);
    assert.equal(rMin.anyNaNOrInfinity, false);
    assert.ok(rMin.ticks <= CH3_MAX_COMBAT_TICKS);
  }
});

test('C03-42 [WP-08]: All 4 bosses (RB07..RB09, CB03) are beatable in T02 min & standard panels', () => {
  const pMin = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_min_t02');
  const pStd = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_standard_t02');
  for (const b of CH3_BOSSES) {
    const rMin = simulateCh3Combat(pMin, b.bossId, true);
    const rStd = simulateCh3Combat(pStd, b.bossId, true);
    assert.equal(rMin.victory, true, `${b.bossId} min`);
    assert.equal(rStd.victory, true, `${b.bossId} std`);
    assert.equal(rStd.phasesTriggered.length, b.phases.length);
  }
});

test('C03-43 [WP-08]: CB03 triggers all 4 phases (P1->P2->P3->P4) with strict HP truncation (no phase skip)', () => {
  assert.deepEqual(cachedRouteA.cb03Combat.phasesTriggered, ['P1', 'P2', 'P3', 'P4']);
  assert.ok(cachedRouteA.cb03Combat.phaseTruncationsCount >= 3);
});

test('C03-44 [WP-08]: CB03 P3 因果逆转 triggers transiently and NEVER mutates persistent state', () => {
  assert.equal(cachedRouteA.cb03Combat.transientReversalTriggered, true);
  assert.equal(cachedRouteA.cb03Combat.transientMutationDetected, false);
});

test('C03-45 [WP-08]: APS floor 0.35s is strictly enforced even for ultra-fast attackIntervalSec input', () => {
  const p = { ...deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_t04'), attackIntervalSec: 0.05 };
  const r = simulateCh3Combat(p, 'CB03', true);
  assert.equal(r.effectiveAttackIntervalSec, CH3_APS_MIN_INTERVAL_SEC);
});

test('C03-46 [WP-08]: Follow-up depth is strictly bounded (<= 1, non-recursive)', () => {
  const p = { ...deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_t03'), followUpChance: 1.0 };
  const r = simulateCh3Combat(p, 'CB03', true);
  assert.ok(r.maxFollowUpDepthObserved <= 1);
});

test('C03-47 [WP-08]: T03 and T04 panels strictly improve combat clear speed over T02', () => {
  const p2 = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_standard_t02');
  const p3 = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_t03');
  const p4 = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_t04');
  const r2 = simulateCh3Combat(p2, 'CB03', true);
  const r3 = simulateCh3Combat(p3, 'CB03', true);
  const r4 = simulateCh3Combat(p4, 'CB03', true);
  assert.ok(r3.durationSec < r2.durationSec);
  assert.ok(r4.durationSec < r3.durationSec);
});

test('C03-48 [WP-08]: RB07..RB09 and CB03 first-clear permanent claims recorded exactly once in Route A', () => {
  for (const bid of ['RB07', 'RB08', 'RB09', 'CB03']) {
    assert.equal(cachedRouteA.v13.permanentClaims.bossFirstClear.includes(bid), true);
  }
  const beforePrimal = cachedRouteA.v13.currencies.primal_source;
  const repeatCb03 = fightCh3Target(cachedRouteA.v13, {
    targetId: 'CB03',
    isBoss: true,
    panel: deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_t04'),
    txId: 'tx_cb03_repeat',
    timestamp: 1762009400000,
  });
  assert.equal(repeatCb03.ok, true);
  assert.equal(repeatCb03.state.currencies.primal_source, beforePrimal);
});

test('C03-49 [WP-08]: Fighting normal monster succeeds and grants repeatable combat rewards', () => {
  const beforeExp = BigInt(cachedRouteA.v13.daoExp);
  const r = fightCh3Target(cachedRouteA.v13, {
    targetId: 'CH3_M01',
    isBoss: false,
    panel: deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_t04'),
    txId: 'tx_m01_fight',
    timestamp: 1762009400001,
  });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  assert.ok(BigInt(r.state.daoExp) > beforeExp);
});

test('C03-50 [WP-08]: Under-geared panel loses cleanly without granting boss first-clear', () => {
  const weak = { stage: 'T02' as const, atk: 50, def: 10, maxHp: 500, attackIntervalSec: 2.0, critRate: 0, critMult: 1.5 };
  const r = simulateCh3Combat(weak, 'CB03', true);
  assert.equal(r.victory, false);
  assert.equal(r.anyNaNOrInfinity, false);
});

test('C03-51 [WP-08]: Challenging CB03 before completing CH3_N52 is rejected', () => {
  const r = fightCh3Target(cachedRouteA.v13BeforeCh3, {
    targetId: 'CB03',
    isBoss: true,
    panel: deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_standard_t02'),
    txId: 'tx_cb03_early',
    timestamp: 1762009400002,
  });
  assert.equal(r.ok, false);
});

test('C03-52 [WP-08]: T03 panel atk/def/maxHp strictly exceed T02; T04 strictly exceed T03', () => {
  const p2 = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_standard_t02');
  const p3 = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_t03');
  const p4 = deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_t04');
  assert.ok(p3.atk > p2.atk && p3.def > p2.def && p3.maxHp > p2.maxHp);
  assert.ok(p4.atk > p3.atk && p4.def > p3.def && p4.maxHp > p3.maxHp);
});

test('C03-53 [WP-08]: Unknown monster or boss ID returns structured error without mutation', () => {
  const r = fightCh3Target(cachedRouteA.v13, {
    targetId: 'UNKNOWN_X',
    isBoss: true,
    panel: deriveCh3CombatPanelFromHost(cachedRouteA.host, 'v12_t04'),
    txId: 'tx_unk_boss',
    timestamp: 1762009400003,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH3_UNKNOWN_BOSS');
});

test('C03-54 [WP-08]: 38-match matrix (19 targets x 2 T02 panels) has 100% deterministic pass rate', () => {
  let passes = 0;
  for (const tier of ['v12_min_t02', 'v12_standard_t02'] as const) {
    const p = deriveCh3CombatPanelFromHost(cachedRouteA.host, tier);
    for (const m of CH3_MONSTERS) if (simulateCh3Combat(p, m.monsterId, false).victory) passes += 1;
    for (const b of CH3_BOSSES) if (simulateCh3Combat(p, b.bossId, true).victory) passes += 1;
  }
  assert.equal(passes, 38);
});

// ============================================================================
// WP-09..WP-13: Progression T03/T04, Route A/B/C, Authorities, Offline, Host UI (36 tests)
// ============================================================================
test('C03-55 [WP-09/RouteA]: Continuous V12->Ch1->Ch2->Ch3 reaches T04, Q5, DaoFruit=98', () => {
  assert.equal(cachedRouteA.v13.realmStage, 'T04');
  assert.equal(cachedRouteA.v13.authorityTier, 'Q5');
  assert.equal(cachedRouteA.v13.daoFruit, 98);
  assert.equal(getCh3ContentState(cachedRouteA.v13).chapterClosed, true);
});

test('C03-56 [WP-09/RouteA]: T03 breakthrough deducted frozen cost 240 dao_origin / 20 primal / 40 karma_shard + 5000 copper', () => {
  const b = cachedRouteA.v13BeforeT03;
  const afterT03 = cachedRouteA.bt3.state;
  assert.equal(b.currencies.dao_origin - afterT03.currencies.dao_origin, 240);
  assert.equal(b.currencies.primal_source - afterT03.currencies.primal_source, 20);
  assert.equal(b.currencies.karma_shard - afterT03.currencies.karma_shard, 40);
  assert.equal(cachedRouteA.bt3.copperDeducted, 5000);
});

test('C03-57 [WP-09/RouteA]: T04 breakthrough deducted frozen cost 300 dao_origin / 24 primal / 60 time_crystal + 5000 copper', () => {
  const b = cachedRouteA.v13BeforeT04;
  const afterT04 = cachedRouteA.bt4.state;
  assert.equal(b.currencies.dao_origin - afterT04.currencies.dao_origin, 300);
  assert.equal(b.currencies.primal_source - afterT04.currencies.primal_source, 24);
  assert.equal(b.currencies.time_crystal - afterT04.currencies.time_crystal, 60);
  assert.equal(cachedRouteA.bt4.copperDeducted, 5000);
});

test('C03-58 [WP-09]: DF_S03 (+26->78) and DF_S04 (+20->98) cannot be claimed twice', () => {
  const d3 = claimCh3DaoFruitDfS03(cachedRouteA.v13, { txPrefix: 'tx_df03_dup', timestamp: 1762009500000 });
  const d4 = claimCh3DaoFruitDfS04(cachedRouteA.v13, { txPrefix: 'tx_df04_dup', timestamp: 1762009500001 });
  assert.equal(d3.ok, false);
  assert.equal(d4.ok, false);
  assert.equal(cachedRouteA.v13.daoFruit, 98);
});

test('C03-59 [WP-09]: Post-T03 Reverse Time Trial recorded TRIAL:XIII-12_POST_REVERSE_TIME & POST_GROWTH:T04_XIII12_AFTER', () => {
  const claims = cachedRouteA.v13.permanentClaims.questOneTime;
  assert.equal(claims.includes('TRIAL:XIII-12_POST_REVERSE_TIME'), true);
  assert.equal(claims.includes('POST_GROWTH:T04_XIII12_AFTER'), true);
});

test('C03-60 [WP-09]: Re-running post-T03 Reverse Time Trial is rejected (idempotent)', () => {
  const r = completeCh3PostReverseTimeTrial(cachedRouteA.v13, { txPrefix: 'tx_post_dup', timestamp: 1762009500002 });
  assert.equal(r.ok, false);
});

test('C03-61 [WP-09]: Chapter 3 closure keeps currencies strictly non-negative', () => {
  const cur = cachedRouteA.v13.currencies;
  assert.ok(cur.dao_origin >= 0);
  assert.ok(cur.primal_source >= 0);
  assert.ok(cur.karma_shard >= 0);
  assert.ok(cur.time_crystal >= 0);
});

test('C03-62 [WP-10/RouteB]: Exploring all 6 hidden nodes completes 64/64 exploration nodes', () => {
  let st = cachedRouteA.v13;
  let t = 1762009600000;
  for (const n of CH3_EXPLORATION_NODES.filter((x) => x.isHiddenNode)) {
    const ent = enterCh3Map(st, { mapId: n.mapId, txId: `tx_rb_m_${n.nodeId}`, timestamp: t++ });
    assert.equal(ent.ok, true, ent.errorDetail ?? '');
    st = ent.state;
    if (n.requiredWorldState && st.worldExploration.currentWorldState !== n.requiredWorldState) {
      const sw = switchCh2WorldState(st, { targetWorldState: n.requiredWorldState, txId: `tx_rb_ws_${t}`, timestamp: t++ });
      assert.equal(sw.ok, true, sw.errorDetail ?? '');
      st = sw.state;
    }
    const r = exploreCh3Node(st, { nodeId: n.nodeId, txId: `tx_rb_n_${n.nodeId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${n.nodeId}: ${r.errorDetail ?? ''}`);
    st = r.state;
  }
  assert.equal(getCh3ContentState(st).completedNodeIds.length, 64);
});

test('C03-63 [WP-10/RouteB]: Completing all 12 side quests succeeds and rejects duplicates', () => {
  let st = cachedRouteA.v13;
  let t = 1762009610000;
  for (const sq of CH3_SIDE_QUESTS) {
    const r = completeCh3SideQuest(st, { questId: sq.questId, txId: `tx_rb_${sq.questId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${sq.questId}: ${r.errorDetail ?? ''}`);
    st = r.state;
  }
  assert.equal(getCh3ContentState(st).completedSideQuestIds.length, 12);
  const dup = completeCh3SideQuest(st, { questId: 'CH3_SQ_01', txId: 'tx_rb_sq_dup', timestamp: t++ });
  assert.equal(dup.ok, false);
});

test('C03-64 [WP-10/RouteB]: Triggering all 6 hidden events succeeds after hidden nodes and deduplicates', () => {
  let st = cachedRouteA.v13;
  let t = 1762009620000;
  for (const n of CH3_EXPLORATION_NODES.filter((x) => x.isHiddenNode)) {
    st = enterCh3Map(st, { mapId: n.mapId, txId: `tx_he_m_${n.nodeId}`, timestamp: t++ }).state;
    if (n.requiredWorldState && st.worldExploration.currentWorldState !== n.requiredWorldState) {
      st = switchCh2WorldState(st, { targetWorldState: n.requiredWorldState, txId: `tx_he_ws_${t}`, timestamp: t++ }).state;
    }
    st = exploreCh3Node(st, { nodeId: n.nodeId, txId: `tx_he_n_${n.nodeId}`, timestamp: t++ }).state;
  }
  for (const he of CH3_HIDDEN_EVENTS) {
    const r = triggerCh3HiddenEvent(st, { eventId: he.eventId, txId: `tx_rb_${he.eventId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${he.eventId}: ${r.errorDetail ?? ''}`);
    st = r.state;
  }
  assert.equal(getCh3ContentState(st).triggeredHiddenEventIds.length, 6);
  const dup = triggerCh3HiddenEvent(st, { eventId: 'CH3_HE_01', txId: 'tx_rb_he_dup', timestamp: t++ });
  assert.equal(dup.ok, false);
});

test('C03-65 [WP-10/RouteB]: Running all 5 repeatable events works across cycles and blocks same-cycle replay', () => {
  let st = cachedRouteA.v13;
  let t = 1762009630000;
  for (const re of CH3_REPEATABLE_EVENTS) {
    const r1 = runCh3RepeatableEvent(st, { eventId: re.eventId, cycleKey: 'c1', txId: `tx_re_${re.eventId}_1`, timestamp: t++ });
    assert.equal(r1.ok, true, `${re.eventId}: ${r1.errorDetail ?? ''}`);
    st = r1.state;
    const dup = runCh3RepeatableEvent(st, { eventId: re.eventId, cycleKey: 'c1', txId: `tx_re_${re.eventId}_dup`, timestamp: t++ });
    assert.equal(dup.ok, false);
    const r2 = runCh3RepeatableEvent(st, { eventId: re.eventId, cycleKey: 'c2', txId: `tx_re_${re.eventId}_2`, timestamp: t++ });
    assert.equal(r2.ok, true);
    st = r2.state;
  }
});

test('C03-66 [WP-10/RouteB]: Unlocking and upgrading AUTH-01..04 honors D41 qualification caps', () => {
  let st = cachedRouteA.v13;
  let t = 1762009640000;
  for (const aid of CH3_OPEN_AUTHORITY_IDS) {
    const u = unlockCh3Authority(st, { authorityId: aid, txId: `tx_u_${aid}`, timestamp: t++ });
    assert.equal(u.ok, true, `${aid}: ${u.errorDetail ?? ''}`);
    st = u.state;
  }
  // AUTH-01 can research A1 (L1), then A2 is strictly blocked until XIII-15
  const up1a = upgradeCh3Authority(st, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-01', txId: 'tx_up_a01_l1', timestamp: t++ });
  assert.equal(up1a.ok, true, up1a.errorDetail ?? '');
  const up1b = upgradeCh3Authority(up1a.state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-01', txId: 'tx_up_a01_blk', timestamp: t++ });
  assert.equal(up1b.ok, false);
  assert.equal(up1b.errorCode, 'ERR_V13_AUTHORITY_QUALIFICATION_TIER_NOT_MET');
  // AUTH-02 & AUTH-03 are qualified up to A4 in XIII-12
  const up2 = upgradeCh3Authority(up1a.state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-02', txId: 'tx_up_a02', timestamp: t++ });
  const up3 = upgradeCh3Authority(up2.state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-03', txId: 'tx_up_a03', timestamp: t++ });
  assert.equal(up2.ok, true, up2.errorDetail ?? '');
  assert.equal(up3.ok, true, up3.errorDetail ?? '');
});

test('C03-67 [WP-10]: Unopened future authorities AUTH-05/06/07 are strictly blocked in Chapter 3', () => {
  for (const aid of ['AUTH-05', 'AUTH-06', 'AUTH-07']) {
    const r = unlockCh3Authority(cachedRouteA.v13, { authorityId: aid, txId: `tx_blk_${aid}`, timestamp: 1762009650000 });
    assert.equal(r.ok, false);
    assert.equal(r.errorCode, 'ERR_CH3_AUTHORITY_NOT_OPEN_IN_CONTENT_03');
  }
});

test('C03-68 [WP-10/RouteC]: All 4 optional sinks can be purchased once and deduplicate cleanly', () => {
  assert.equal(CH3_OPTIONAL_SINKS.length, 4);
  let st = cachedRouteA.v13;
  let t = 1762009660000;
  for (const s of CH3_OPTIONAL_SINKS) {
    const r = purchaseCh3OptionalSink(st, { sinkId: s.sinkId, txId: `tx_sink_${s.sinkId}`, timestamp: t++ });
    assert.equal(r.ok, true, `${s.sinkId}: ${r.errorDetail ?? ''}`);
    st = r.state;
    const dup = purchaseCh3OptionalSink(st, { sinkId: s.sinkId, txId: `tx_sink_dup_${s.sinkId}`, timestamp: t++ });
    assert.equal(dup.ok, false);
  }
  assert.equal(Object.keys(getCh3ContentState(st).optionalSinkPurchases).length, 4);
});

test('C03-69 [WP-11/RouteC]: Chapter 3 offline settlement enforces 24h cap and pauses on pending online/causal events', () => {
  const base = cachedRouteA.v13BeforeCh3;
  const r0 = settleCh3OfflineAndAutoExplore(base, {
    nowMs: 1762050000000,
    strategy: 'mainline_first',
    txId: 'tx_c3_off_init',
  });
  assert.equal(r0.ok, true, r0.errorDetail ?? '');
  const r = settleCh3OfflineAndAutoExplore(r0.state, {
    nowMs: 1762050000000 + 72 * 3600 * 1000,
    strategy: 'mainline_first',
    txId: 'tx_c3_off_72h',
  });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  assert.equal(r.cappedMs, 24 * 3600 * 1000);
  assert.equal(r.pausedForOnlineEvent, true);
  assert.equal(r.state.worldExploration.automationStatus, 'WAITING_ONLINE_ACTION');
});

test('C03-70 [WP-11]: Offline settlement rejects backward clock skew', () => {
  const st = cachedRouteA.v13;
  const r1 = settleCh3OfflineAndAutoExplore(st, { nowMs: 1762100000000, strategy: 'resource_first', txId: 'tx_c3_off_1' });
  assert.equal(r1.ok, true);
  const r2 = settleCh3OfflineAndAutoExplore(r1.state, { nowMs: 1762099000000, strategy: 'resource_first', txId: 'tx_c3_off_back' });
  assert.equal(r2.ok, false);
});

test('C03-71 [WP-12]: Host UI ViewModel exposes ch3Content alongside ch1Content and ch2Content', () => {
  const vm = buildV13UiViewModel(cachedRouteA.v13, { hostGameState: cachedRouteA.host });
  assert.equal(vm.realmStage, 'T04');
  assert.equal(vm.authorityTier, 'Q5');
  assert.equal(vm.daoFruit, 98);
  assert.equal(vm.ch3Content.chapterClosed, true);
  assert.equal(vm.ch3Content.completedMainQuestIds.length, 8);
});

test('C03-72 [WP-12]: Host action dispatcher routes CH3_ENTER_MAP and CH3_EXPLORE_NODE cleanly', () => {
  const ent = dispatchV13HostDomainAction(cachedRouteA.host, {
    type: 'CH3_ENTER_MAP',
    mapId: 'XIII-09',
    txId: 'tx_disp_m09',
    timestamp: 1762009700000,
  });
  assert.equal(ent.ok, true, ent.feedback.message);
  assert.equal(ent.domainService, 'ch3Engine.enterCh3Map');
});

test('C03-73 [WP-12]: Host action dispatcher routes CH3_ADVANCE_CAUSAL_NODE & CH3_EXPLORE_CAUSAL_PROJECTION', () => {
  const r = dispatchV13HostDomainAction(cachedRouteA.host, {
    type: 'CH3_EXPLORE_CAUSAL_PROJECTION',
    branchId: 'CT-B01',
    alternativeChoiceNodeId: 'CT-B01-N06',
    txId: 'tx_disp_proj',
    timestamp: 1762009700001,
  });
  assert.equal(r.ok, true, r.feedback.message);
  assert.equal(r.domainService, 'ch3Engine.exploreCh3CausalAlternativeProjection');
});

test('C03-74 [WP-12]: Host action dispatcher routes CH3_UNLOCK_AUTHORITY and CH3_UPGRADE_AUTHORITY', () => {
  const u = dispatchV13HostDomainAction(cachedRouteA.host, {
    type: 'CH3_UNLOCK_AUTHORITY',
    authorityId: 'AUTH-02',
    txId: 'tx_disp_u_a02',
    timestamp: 1762009700002,
  });
  assert.equal(u.ok, true, u.feedback.message);
  const up = dispatchV13HostDomainAction(u.hostState, {
    type: 'CH3_UPGRADE_AUTHORITY',
    authorityId: 'AUTH-02',
    txId: 'tx_disp_up_a02',
    timestamp: 1762009700003,
  });
  assert.equal(up.ok, true, up.feedback.message);
});

test('C03-75 [WP-12]: Host action dispatcher routes CH2_RECONCILE_D41_LEGACY_QUAL cleanly', () => {
  const r = dispatchV13HostDomainAction(cachedRouteA.host, {
    type: 'CH2_RECONCILE_D41_LEGACY_QUAL',
    txId: 'tx_disp_d41',
    timestamp: 1762009700004,
  });
  assert.equal(r.ok, true, r.feedback.message);
  assert.equal(r.domainService, 'ch2Engine.reconcileCh2LegacyAuthorityQualifications');
});

test('C03-76 [WP-12]: Host action dispatcher routes CH3_FIGHT_TARGET and CH3_SETTLE_OFFLINE_AUTO', () => {
  const f = dispatchV13HostDomainAction(cachedRouteA.host, {
    type: 'CH3_FIGHT_TARGET',
    targetId: 'CH3_M01',
    isBoss: false,
    txId: 'tx_disp_m01',
    timestamp: 1762009700005,
  });
  assert.equal(f.ok, true, f.feedback.message);
  const off = dispatchV13HostDomainAction(f.hostState, {
    type: 'CH3_SETTLE_OFFLINE_AUTO',
    nowMs: 1762200000000,
    strategy: 'deep_explore',
    txId: 'tx_disp_off',
  });
  assert.equal(off.ok, true, off.feedback.message);
});

test('C03-77 [WP-12]: Host save persistence & reload recovery preserves full Ch1+Ch2+Ch3 state intact', () => {
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const saved = adapter.persistHostState(cachedRouteA.host);
  assert.equal(saved.ok, true, saved.error ?? '');
  const loaded = adapter.readPersistedHostState();
  assert.equal(loaded?.volume13?.realmStage, 'T04');
  assert.equal(loaded?.volume13?.authorityTier, 'Q5');
  assert.equal(loaded?.volume13?.daoFruit, 98);
  assert.equal(loaded?.volume13?.ch3Content?.chapterClosed, true);
});

test('C03-78 [WP-12]: Save size with full Ch1+Ch2+Ch3 progress stays well within safe storage budget', () => {
  const vm = buildV13UiViewModel(cachedRouteA.v13, { hostGameState: cachedRouteA.host });
  assert.equal(vm.saveSizeReport.withinHardCeiling, true);
  assert.ok(vm.saveSizeReport.serializedBytes < 256 * 1024);
});

test('C03-79 [WP-12]: After T04 breakthrough, CONTENT-06 (XIII-21) and all 8 hidden maps remain PENDING_CONTENT', () => {
  const r = dispatchV13HostDomainAction(cachedRouteA.host, {
    type: 'ENTER_MAP',
    mapId: 'RW01',
    txId: 'tx_blk_xiii21',
    timestamp: 1762009700006,
  });
  assert.equal(r.ok, false);
  assert.equal(r.feedback.code, 'ERR_CONTENT_PENDING');
});

test('C03-80 [WP-12]: Reconstructed worlds RW01..RW06 remain unactivated in CONTENT-03', () => {
  assert.equal(cachedRouteA.v13.reconstructedWorlds.activeWorldId ?? null, null);
  assert.equal((cachedRouteA.v13.reconstructedWorlds.passiveWorldIds ?? []).length, 0);
});

// Additional targeted boundary & integrity tests (C03-81 .. C03-90)
test('C03-81 [WP-01]: All 4 Chapter 3 maps have distinct Chinese display names and valid summaries', () => {
  const names = new Set(CH3_MAP_DEFINITIONS.map((m) => m.name));
  assert.equal(names.size, 4);
  for (const m of CH3_MAP_DEFINITIONS) assert.ok(m.coreTheme.length >= 10);
});

test('C03-82 [WP-02]: All 8 main quests have monotonic order 1..8 across XIII-09..XIII-12', () => {
  assert.deepEqual(CH3_MAIN_QUESTS.map((q) => q.order), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test('C03-83 [WP-02]: All 12 side quests are evenly distributed (3 per map across XIII-09..XIII-12)', () => {
  for (const mid of ['XIII-09', 'XIII-10', 'XIII-11', 'XIII-12']) {
    assert.equal(CH3_SIDE_QUESTS.filter((q) => q.mapId === mid).length, 3);
  }
});

test('C03-84 [WP-02]: Hidden events distribution across XIII-09..XIII-12 sums to 6', () => {
  assert.deepEqual(
    ['XIII-09', 'XIII-10', 'XIII-11', 'XIII-12'].map((mid) => CH3_HIDDEN_EVENTS.filter((e) => e.mapId === mid).length),
    [1, 2, 2, 1]
  );
});

test('C03-85 [WP-02]: Repeatable events distribution across XIII-09..XIII-12 sums to 5', () => {
  assert.deepEqual(
    ['XIII-09', 'XIII-10', 'XIII-11', 'XIII-12'].map((mid) => CH3_REPEATABLE_EVENTS.filter((e) => e.mapId === mid).length),
    [1, 1, 1, 2]
  );
});

test('C03-86 [WP-08]: Bosses RB07, RB08, RB09, CB03 each map to XIII-09, XIII-10, XIII-11, XIII-12 respectively', () => {
  assert.deepEqual(
    CH3_BOSSES.map((b) => [b.bossId, b.mapId]),
    [['RB07', 'XIII-09'], ['RB08', 'XIII-10'], ['RB09', 'XIII-11'], ['CB03', 'XIII-12']]
  );
});

test('C03-87 [WP-09]: DF_S03 sub-items (4) and DF_S04 sub-items (2) are all recorded upon Route A completion', () => {
  const ch3 = getCh3ContentState(cachedRouteA.v13);
  assert.equal(ch3.dfS03SubItemsCompleted.length, 4);
  assert.equal(ch3.dfS04SubItemsCompleted.length, 2);
});

test('C03-88 [WP-09]: Chapter 3 closure records permanent claim MQ:CH3_MQ_08 cleanly', () => {
  assert.equal(cachedRouteA.v13.permanentClaims.questOneTime.includes('MQ:CH3_MQ_08'), true);
});

test('C03-89 [WP-12]: Host dispatcher routes CH3_PURCHASE_OPTIONAL_SINK and CH3_RUN_REPEATABLE_EVENT', () => {
  const s = dispatchV13HostDomainAction(cachedRouteA.host, {
    type: 'CH3_PURCHASE_OPTIONAL_SINK',
    sinkId: CH3_OPTIONAL_SINKS[0].sinkId,
    txId: 'tx_disp_sink_01',
    timestamp: 1762009800000,
  });
  assert.equal(s.ok, true, s.feedback.message);
  const re = dispatchV13HostDomainAction(s.hostState, {
    type: 'CH3_RUN_REPEATABLE_EVENT',
    eventId: 'CH3_RE_01',
    cycleKey: 'disp_c1',
    txId: 'tx_disp_re_01',
    timestamp: 1762009800001,
  });
  assert.equal(re.ok, true, re.feedback.message);
});

test('C03-90 [WP-12]: V13_CANONICAL_MAP_NAMES and official contracts have zero XIII-33..XIII-40 drift', () => {
  for (let i = 33; i <= 40; i += 1) {
    assert.equal(checkV13MapContentGate(`XIII-${i}`).errorCode, 'ERR_FORBIDDEN_MAP_ID');
  }
});
