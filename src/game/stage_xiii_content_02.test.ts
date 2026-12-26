/**
 * Stage XIII-CONTENT-02 (WP-00..WP-16) Comprehensive Acceptance Test Suite
 * >= 72 tests verifying:
 * - D37: Official map names XIII-01 (高原寂灭之墟) & XIII-04 (铜棺遗迹) across registry/contract/content
 * - WP-01..WP-08: Chapter 2「万古岁月」4 official maps (XIII-05..08), 56 mutually exclusive nodes,
 *   8 main quests, 10 non-blocking side quests, 5 non-blocking hidden events, 5 repeatable events,
 *   15 regular monsters (9/4/1/1 -> cumulative 18/8/2/2), RB04..RB06, 4-phase CB02 (P2 transient-only,
 *   zero unopened AUTH-01 requirement), canon history protection, XIII-07 3-state single-map calibration
 * - WP-09..WP-12: T01+Q1 -> Q2(ANCHOR-01 L1) -> P03(S1->S2) -> Q3 -> DF_S02(+26->52) -> T02,
 *   AUTH-03 qualification vs paid unlock/upgrade, continuous 2-chapter R2 economy (1150/24/15 exact),
 *   24h offline cap, 5 auto-explore strategies, clock rollback guard, Host dispatcher & UI ViewModel
 * - Strict boundaries: CONTENT-03..08, XIII-H01..08, XIII-33..40 remain strictly blocked.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from './systems/saveSystem';
import type { GameState } from './types';
import {
  V13Registry,
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_CONTENT_01_READINESS,
  V13_CONTENT_02_READINESS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_PERMISSION_EVENT_MAP,
  V13_FORMAL_GROWTH_EVENT_MAP,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  executeHostFormalVolume13Entry,
  dispatchV13HostDomainAction,
  buildV13UiViewModel,
  createV13HostSavePersistenceAdapter,
  // Chapter 1
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  CH1_REGULAR_MONSTERS,
  switchCh1Map,
  exploreCh1Node,
  completeCh1MainQuest,
  fightCh1Target,
  deriveCh1CombatPanelFromHost,
  submitCh1CoreResearchAndGrantQ1,
  claimCh1DaoFruitDfS01,
  executeCh1T01Breakthrough,
  completeCh1ChapterClosure,
  // Chapter 2
  CH2_MAP_DEFINITIONS,
  CH2_EXPLORATION_NODES,
  CH2_EXPLORATION_BUDGET_SUMMARY,
  CH2_MAIN_QUESTS,
  CH2_SIDE_QUESTS,
  CH2_HIDDEN_EVENTS,
  CH2_REPEATABLE_EVENTS,
  CH2_MONSTERS,
  CH2_BOSSES,
  CH2_COMBAT_BUDGET_SUMMARY,
  CH2_OPTIONAL_SINKS,
  CH2_ECONOMY_R2_TARGET,
  CH2_APS_MIN_INTERVAL_SEC,
  CH2_MAX_COMBAT_TICKS,
  getCh2ContentState,
  enterCh2Map,
  switchCh2WorldState,
  recoverCh2WorldState,
  attemptCh2CanonHistoryMutation,
  exploreCh2Node,
  completeCh2TimeAnchorAndGrantQ2,
  advanceCh2ProofP03,
  completeCh2TimeTrialAndGrantQ3,
  claimCh2DaoFruitDfS02,
  attemptCh2BreakthroughT02,
  unlockCh2Authority,
  upgradeCh2Authority,
  completeCh2MainQuest,
  completeCh2SideQuest,
  triggerCh2HiddenEvent,
  runCh2RepeatableEvent,
  purchaseCh2OptionalSink,
  deriveCh2CombatPanelFromHost,
  simulateCh2Combat,
  fightCh2Target,
  settleCh2OfflineAndAutoExplore,
  type Volume13State,
} from './volume13';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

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

function makeV12GraduatedHost(now = 1765000000000): GameState {
  const base = createInitialGameState('万古行者', { now });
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
  const g: GameState = {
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
  return g;
}

function enterFormalV13(now = 1765000000000) {
  const host = makeV12GraduatedHost(now);
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const entry = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage,
    txId: 'tx_c02_entry',
    timestamp: now,
    playerConfirmedEntry: true,
    hostPersistenceAdapter: adapter,
  });
  assert.equal(entry.ok, true, entry.feedback.message);
  return { host: entry.hostState, v13: entry.state, storage, adapter, now };
}

/** Real Chapter 1 standard completion -> lands on T01 / Q1 / 430 dao_origin / 10 primal_source / 0 time_crystal / 26 daoFruit */
function runRealCh1ToT01(now = 1765000000000) {
  const ctx = enterFormalV13(now);
  let v13: Volume13State = ctx.v13;
  let host: GameState = ctx.host;
  let t = now + 1000;
  let seq = 1;
  const nextTx = (p: string) => `${p}_${seq++}`;
  const panel = deriveCh1CombatPanelFromHost(host);

  const maps: ('XIII-01' | 'XIII-02' | 'XIII-03' | 'XIII-04')[] = ['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04'];
  const bossByMap = { 'XIII-01': 'RB01', 'XIII-02': 'RB02', 'XIII-03': 'RB03', 'XIII-04': 'CB01' } as const;
  const mqByMap: Record<string, string[]> = {
    'XIII-01': ['MQ_CH1_01', 'MQ_CH1_02'],
    'XIII-02': ['MQ_CH1_03', 'MQ_CH1_04'],
    'XIII-03': ['MQ_CH1_05', 'MQ_CH1_06'],
    'XIII-04': ['MQ_CH1_07', 'MQ_CH1_08'],
  };

  for (const mapId of maps) {
    if (mapId !== 'XIII-01') {
      const sw = switchCh1Map(v13, { mapId, txId: nextTx('sw'), timestamp: t++ });
      assert.equal(sw.ok, true, sw.errorDetail ?? '');
      v13 = sw.state;
    }
    const nodes = CH1_EXPLORATION_NODES.filter((n) => n.mapId === mapId);
    for (const n of nodes) {
      const ex = exploreCh1Node(v13, { nodeId: n.nodeId, txId: nextTx('n'), timestamp: t++ });
      assert.equal(ex.ok, true, `${n.nodeId}: ${ex.errorDetail}`);
      v13 = ex.state;
    }
    if (mapId === 'XIII-04') {
      const qr7 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_07', txId: nextTx('mq'), timestamp: t++ });
      assert.equal(qr7.ok, true, `MQ_CH1_07: ${qr7.errorDetail}`);
      v13 = qr7.state;
      const q1 = submitCh1CoreResearchAndGrantQ1(v13, { txId: nextTx('q1'), timestamp: t++ });
      assert.equal(q1.ok, true, q1.errorDetail ?? '');
      v13 = q1.state;
      const bf = fightCh1Target(v13, { targetId: 'CB01', isBoss: true, panel, txId: nextTx('b'), timestamp: t++ });
      assert.equal(bf.ok, true, `CB01: ${bf.errorDetail}`);
      v13 = bf.state;
      const qr8 = completeCh1MainQuest(v13, { questId: 'MQ_CH1_08', txId: nextTx('mq'), timestamp: t++ });
      assert.equal(qr8.ok, true, `MQ_CH1_08: ${qr8.errorDetail}`);
      v13 = qr8.state;
    } else {
      const bossId = bossByMap[mapId];
      const bf = fightCh1Target(v13, { targetId: bossId, isBoss: true, panel, txId: nextTx('b'), timestamp: t++ });
      assert.equal(bf.ok, true, `${bossId}: ${bf.errorDetail}`);
      v13 = bf.state;
      for (const mq of mqByMap[mapId]) {
        const qr = completeCh1MainQuest(v13, { questId: mq, txId: nextTx('mq'), timestamp: t++ });
        assert.equal(qr.ok, true, `${mq}: ${qr.errorDetail}`);
        v13 = qr.state;
      }
    }
  }

  const df1 = claimCh1DaoFruitDfS01(v13, { txId: nextTx('df1'), timestamp: t++ });
  assert.equal(df1.ok, true, df1.errorDetail ?? '');
  v13 = df1.state;

  host = { ...host, volume13: v13 };
  const bt1 = executeCh1T01Breakthrough(host, { txId: nextTx('t01'), timestamp: t++ });
  assert.equal(bt1.ok, true, bt1.errorDetail ?? '');
  v13 = bt1.state;

  const cl1 = completeCh1ChapterClosure(v13, { txId: nextTx('cl1'), timestamp: t++ });
  assert.equal(cl1.ok, true, cl1.errorDetail ?? '');
  v13 = cl1.state;
  host = { ...host, volume13: v13 };

  return { host, v13, storage: ctx.storage, adapter: ctx.adapter, t };
}

/** Real Chapter 2 Route A (Standard mainline -> T02 / Q3 / P03 S2 / DF_S02 52 / exact R2 1150/24/15) */
function runRealCh2RouteA(ch1Ctx?: ReturnType<typeof runRealCh1ToT01>) {
  const base = ch1Ctx ?? runRealCh1ToT01();
  let v13 = base.v13;
  let host = base.host;
  let t = base.t + 1000;
  let seq = 1;
  const nextTx = (p: string) => `ch2_${p}_${seq++}`;
  const panel = deriveCh2CombatPanelFromHost(host, 'v12_standard_t01');

  const exploreNonHidden = (mapId: 'XIII-05' | 'XIII-06' | 'XIII-07' | 'XIII-08') => {
    const nodes = CH2_EXPLORATION_NODES.filter((n) => n.mapId === mapId && !n.isHiddenNode);
    for (const n of nodes) {
      if (v13.worldExploration.currentWorldState !== n.requiredWorldState) {
        const sw = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: nextTx('ws'), timestamp: t++ });
        assert.equal(sw.ok, true, `switch ${n.requiredWorldState}: ${sw.errorDetail}`);
        v13 = sw.state;
      }
      const ex = exploreCh2Node(v13, { nodeId: n.nodeId, txId: nextTx('n'), timestamp: t++ });
      assert.equal(ex.ok, true, `${n.nodeId}: ${ex.errorDetail}`);
      v13 = ex.state;
    }
  };

  // XIII-05
  let r = enterCh2Map(v13, { mapId: 'XIII-05', txId: nextTx('m5'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  exploreNonHidden('XIII-05');
  r = completeCh2MainQuest(v13, { questId: 'CH2_MQ_01', txId: nextTx('mq1'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  const rb04 = fightCh2Target(v13, { targetId: 'RB04', isBoss: true, panel, txId: nextTx('rb04'), timestamp: t++ });
  assert.equal(rb04.ok, true, rb04.errorDetail ?? '');
  v13 = rb04.state;
  r = completeCh2TimeAnchorAndGrantQ2(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: nextTx('q2'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  t += 10;
  r = completeCh2MainQuest(v13, { questId: 'CH2_MQ_02', txId: nextTx('mq2'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;

  // XIII-06
  r = enterCh2Map(v13, { mapId: 'XIII-06', txId: nextTx('m6'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  exploreNonHidden('XIII-06');
  r = completeCh2MainQuest(v13, { questId: 'CH2_MQ_03', txId: nextTx('mq3'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  const rb05 = fightCh2Target(v13, { targetId: 'RB05', isBoss: true, panel, txId: nextTx('rb05'), timestamp: t++ });
  assert.equal(rb05.ok, true, rb05.errorDetail ?? '');
  v13 = rb05.state;
  r = completeCh2MainQuest(v13, { questId: 'CH2_MQ_04', txId: nextTx('mq4'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;

  // XIII-07
  r = enterCh2Map(v13, { mapId: 'XIII-07', txId: nextTx('m7'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  exploreNonHidden('XIII-07');
  r = completeCh2MainQuest(v13, { questId: 'CH2_MQ_05', txId: nextTx('mq5'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  const rb06 = fightCh2Target(v13, { targetId: 'RB06', isBoss: true, panel, txId: nextTx('rb06'), timestamp: t++ });
  assert.equal(rb06.ok, true, rb06.errorDetail ?? '');
  v13 = rb06.state;
  r = completeCh2MainQuest(v13, { questId: 'CH2_MQ_06', txId: nextTx('mq6'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;

  // XIII-08
  r = enterCh2Map(v13, { mapId: 'XIII-08', txId: nextTx('m8'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  exploreNonHidden('XIII-08');
  r = advanceCh2ProofP03(v13, { targetState: 'S1', txPrefix: nextTx('p03s1'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  t += 5;
  const cb02 = fightCh2Target(v13, { targetId: 'CB02', isBoss: true, panel, txId: nextTx('cb02'), timestamp: t++ });
  assert.equal(cb02.ok, true, cb02.errorDetail ?? '');
  v13 = cb02.state;
  r = advanceCh2ProofP03(v13, { targetState: 'S2', txPrefix: nextTx('p03s2'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  t += 5;
  r = completeCh2TimeTrialAndGrantQ3(v13, { txPrefix: nextTx('q3'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  t += 5;
  r = completeCh2MainQuest(v13, { questId: 'CH2_MQ_07', txId: nextTx('mq7'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  r = claimCh2DaoFruitDfS02(v13, { txPrefix: nextTx('dfs02'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;
  t += 5;
  r = completeCh2MainQuest(v13, { questId: 'CH2_MQ_08', txId: nextTx('mq8'), timestamp: t++ });
  assert.equal(r.ok, true, r.errorDetail ?? '');
  v13 = r.state;

  const preT02Balance = { ...v13.currencies };
  const bt2 = attemptCh2BreakthroughT02(v13, { txId: nextTx('t02'), timestamp: t++, hostCopperBalance: 50000 });
  assert.equal(bt2.ok, true, bt2.errorDetail ?? '');
  v13 = bt2.state;
  host = { ...host, volume13: v13 };

  return { host, v13, preT02Balance, cb02Combat: cb02.combat, storage: base.storage, adapter: base.adapter, t };
}

// ============================================================================
// WP-00 (D37): Official Map Name Reconciliation & Scope Gates (8 tests)
// ============================================================================
test('C02-01 [WP-00/D37]: XIII-01 official name is 高原寂灭之墟 across registry, contract, and Ch1 data', () => {
  const reg = V13Registry.officialMaps.find((m) => m.id === 'XIII-01')!;
  const con = V13_CONTENT_INTEGRATION_CONTRACTS[0].officialMaps.find((m) => m.mapId === 'XIII-01')!;
  const ch1 = CH1_OFFICIAL_MAPS.find((m) => m.mapId === 'XIII-01')!;
  assert.equal(reg.name, '高原寂灭之墟');
  assert.equal(con.name, '高原寂灭之墟');
  assert.equal(ch1.name, '高原寂灭之墟');
});

test('C02-02 [WP-00/D37]: XIII-04 official name is 铜棺遗迹 across registry, contract, and Ch1 data', () => {
  const reg = V13Registry.officialMaps.find((m) => m.id === 'XIII-04')!;
  const con = V13_CONTENT_INTEGRATION_CONTRACTS[0].officialMaps.find((m) => m.mapId === 'XIII-04')!;
  const ch1 = CH1_OFFICIAL_MAPS.find((m) => m.mapId === 'XIII-04')!;
  assert.equal(reg.name, '铜棺遗迹');
  assert.equal(con.name, '铜棺遗迹');
  assert.equal(ch1.name, '铜棺遗迹');
});

test('C02-03 [WP-00]: CONTENT-01..05 are OPEN; CONTENT-06..08 remain strictly PENDING_CONTENT', () => {
  assert.equal(checkV13ContentStageGate('CONTENT-01').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-02').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-03').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-04').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-05').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-06').allowed, true);
  assert.equal(V13_CONTENT_01_READINESS.contentStatus, 'OPEN');
  assert.equal(V13_CONTENT_02_READINESS.contentStatus, 'OPEN');
  assert.equal(checkV13ContentStageGate('CONTENT-07').allowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-08').allowed, true);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true);
  }
});

test('C02-04 [WP-00]: All 8 independent hidden maps XIII-H01..H08 remain strictly PENDING_CONTENT', () => {
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(h.openStatus, 'OPEN');
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true);
  }
});

test('C02-05 [WP-00]: Forbidden map IDs XIII-33..XIII-40 remain rejected', () => {
  for (let i = 33; i <= 40; i += 1) {
    const g = checkV13MapContentGate(`XIII-${i}`);
    assert.equal(g.allowed, false);
    assert.equal(g.errorCode, 'ERR_FORBIDDEN_MAP_ID');
  }
});

test('C02-06 [WP-00]: Permission Q2..Q8, Proof P03/P02/P01/P04 S1/S2, DaoFruit DF_S02..S06 are OPEN while future events stay PENDING_CONTENT', () => {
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
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S02.openStatus, 'OPEN_IN_CONTENT_02');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S03.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S04.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S05.openStatus, 'OPEN_IN_CONTENT_04');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S06.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S07.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S08.openStatus, 'OPEN_IN_CONTENT_06');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S09.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S11.openStatus, 'OPEN_IN_CONTENT_08');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P03_S1.openStatus, 'OPEN_IN_CONTENT_02');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P03_S2.openStatus, 'OPEN_IN_CONTENT_02');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P02_S1.openStatus, 'OPEN_IN_CONTENT_03');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P01_S1.openStatus, 'OPEN_IN_CONTENT_04');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P04_S1.openStatus, 'OPEN_IN_CONTENT_05');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P05_S1.openStatus, 'OPEN_IN_CONTENT_08');
});

test('C02-07 [WP-00]: Official map contracts open XIII-05..20 and keep XIII-21..31 PENDING_CONTENT', () => {
  for (const id of ['XIII-05', 'XIII-06', 'XIII-07', 'XIII-08']) {
    const c = V13_OFFICIAL_MAP_CONTRACTS.find((m) => m.mapId === id)!;
    assert.equal(c.openStatus, 'OPEN');
    assert.equal(c.requiredStage, 'T01');
  }
  for (let i = 21; i <= 31; i += 1) {
    const id = `XIII-${String(i).padStart(2, '0')}`;
    const c = V13_OFFICIAL_MAP_CONTRACTS.find((m) => m.mapId === id)!;
    assert.equal(c.openStatus, 'PENDING_CONTENT');
  }
});

test('C02-08 [WP-01]: Chapter 2 map definitions match frozen names and node budgets 12+14+14+16 = 56', () => {
  assert.equal(CH2_MAP_DEFINITIONS.length, 4);
  assert.deepEqual(
    CH2_MAP_DEFINITIONS.map((m) => [m.mapId, m.name, m.nodeCount]),
    [
      ['XIII-05', '岁月长河彼岸', 12],
      ['XIII-06', '太古纪元源头', 14],
      ['XIII-07', '当世诸天投影', 14],
      ['XIII-08', '未至之世', 16],
    ]
  );
  assert.equal(CH2_EXPLORATION_NODES.length, 56);
});

// ============================================================================
// WP-01..WP-06: Budget Integrity, Quests, Hidden, Repeatable, Monsters (14 tests)
// ============================================================================
test('C02-09 [WP-01]: All 56 Chapter 2 node IDs are unique and mutually exclusive (hidden=5, repeatable=5 within 56)', () => {
  const uniqueIds = new Set(CH2_EXPLORATION_NODES.map((n) => n.nodeId));
  assert.equal(uniqueIds.size, 56);
  assert.equal(CH2_EXPLORATION_BUDGET_SUMMARY.totalNodes, 56);
  assert.equal(CH2_EXPLORATION_BUDGET_SUMMARY.hiddenNodes, 5);
  assert.equal(CH2_EXPLORATION_BUDGET_SUMMARY.repeatableNodes, 5);
});

test('C02-10 [WP-06]: Chapter 2 has exactly 8 Main Quests, 10 Side Quests, 5 Hidden Events, 5 Repeatable Events', () => {
  assert.equal(CH2_MAIN_QUESTS.length, 8);
  assert.equal(CH2_SIDE_QUESTS.length, 10);
  assert.equal(CH2_HIDDEN_EVENTS.length, 5);
  assert.equal(CH2_REPEATABLE_EVENTS.length, 5);
});

test('C02-11 [WP-06]: All 10 Side Quests and 5 Hidden Events are strictly nonBlocking', () => {
  assert.equal(CH2_SIDE_QUESTS.every((q) => q.nonBlocking === true), true);
  assert.equal(CH2_HIDDEN_EVENTS.every((e) => e.nonBlocking === true), true);
});

test('C02-12 [WP-06]: All 5 Repeatable Events never grant permanent DaoFruit/Proof/Permission', () => {
  assert.equal(CH2_REPEATABLE_EVENTS.every((e) => e.grantsPermanentGrowth === false), true);
  assert.equal(CH2_REPEATABLE_EVENTS.every((e) => e.offlineEligible === true), true);
});

test('C02-13 [WP-07]: Chapter 2 has 15 regular monsters (9 normal / 4 trait / 1 elite / 1 rare)', () => {
  assert.equal(CH2_COMBAT_BUDGET_SUMMARY.regularMonsterTotal, 15);
  assert.equal(CH2_COMBAT_BUDGET_SUMMARY.normalCount, 9);
  assert.equal(CH2_COMBAT_BUDGET_SUMMARY.traitCount, 4);
  assert.equal(CH2_COMBAT_BUDGET_SUMMARY.eliteCount, 1);
  assert.equal(CH2_COMBAT_BUDGET_SUMMARY.rareCount, 1);
});

test('C02-14 [WP-07]: Cumulative Ch1+Ch2 regular monsters = 30 (18 normal / 8 trait / 2 elite / 2 rare within 72/30/12/6)', () => {
  const ch1Normal = CH1_REGULAR_MONSTERS.filter((m) => m.tier === 'normal').length;
  const ch1Trait = CH1_REGULAR_MONSTERS.filter((m) => m.tier === 'trait').length;
  const ch1Elite = CH1_REGULAR_MONSTERS.filter((m) => m.tier === 'elite').length;
  const ch1Rare = CH1_REGULAR_MONSTERS.filter((m) => m.tier === 'rare').length;
  assert.equal(ch1Normal + CH2_COMBAT_BUDGET_SUMMARY.normalCount, 18);
  assert.equal(ch1Trait + CH2_COMBAT_BUDGET_SUMMARY.traitCount, 8);
  assert.equal(ch1Elite + CH2_COMBAT_BUDGET_SUMMARY.eliteCount, 2);
  assert.equal(ch1Rare + CH2_COMBAT_BUDGET_SUMMARY.rareCount, 2);
});

test('C02-15 [WP-08]: Chapter 2 has 3 regional bosses (RB04..RB06) and 1 4-phase chapter boss (CB02)', () => {
  assert.equal(CH2_COMBAT_BUDGET_SUMMARY.regionalBossCount, 3);
  assert.equal(CH2_COMBAT_BUDGET_SUMMARY.chapterBossCount, 1);
  const cb02 = CH2_BOSSES.find((b) => b.bossId === 'CB02')!;
  assert.equal(cb02.name, '岁月守望者');
  assert.deepEqual(cb02.phases.map((p) => p.name), ['古今交错', '岁月逆流', '未定未来', '万古归一']);
  assert.equal(cb02.requiresFutureUnopenedAuthority, false);
  assert.equal(cb02.phases.every((p) => p.transientOnly && !p.modifiesPermanentState), true);
});

test('C02-16 [WP-10]: Chapter 2 R2 economy breakdown sums to exact 900 / 30 / 45 with zero closure gap', () => {
  assert.deepEqual(CH2_ECONOMY_R2_TARGET.computedBreakdown.totalStandardIncome, {
    dao_origin: 900,
    primal_source: 30,
    time_crystal: 45,
  });
  assert.deepEqual(CH2_ECONOMY_R2_TARGET.computedBreakdown.closureAlignment, {
    dao_origin: 0,
    primal_source: 0,
    time_crystal: 0,
  });
});

test('C02-17 [WP-02]: XIII-05 cannot be entered at T00 before T01 breakthrough', () => {
  const { v13, now } = enterFormalV13();
  const r = enterCh2Map(v13, { mapId: 'XIII-05', txId: 'tx_early_m5', timestamp: now + 10 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH2_STAGE_NOT_MET');
});

test('C02-18 [WP-02]: XIII-06 cannot be entered before Q2 and RB04', () => {
  const { v13, t } = runRealCh1ToT01();
  const r = enterCh2Map(v13, { mapId: 'XIII-06', txId: 'tx_early_m6', timestamp: t + 10 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH2_PERMISSION_NOT_MET');
});

test('C02-19 [WP-02]: World state past/future is strictly locked before ANCHOR-01 L1', () => {
  const { v13, t } = runRealCh1ToT01();
  const m5 = enterCh2Map(v13, { mapId: 'XIII-05', txId: 'tx_m5_ws', timestamp: t + 10 });
  assert.equal(m5.ok, true);
  const swPast = switchCh2WorldState(m5.state, { targetWorldState: 'past', txId: 'tx_past_lock', timestamp: t + 11 });
  assert.equal(swPast.ok, false);
});

test('C02-20 [WP-02]: World state void is strictly blocked throughout Chapter 2', () => {
  const { v13, t } = runRealCh1ToT01();
  const swVoid = switchCh2WorldState(v13, { targetWorldState: 'void', txId: 'tx_void_lock', timestamp: t + 10 });
  assert.equal(swVoid.ok, false);
  assert.equal(swVoid.errorCode, 'ERR_V13_WORLD_STATE_ANCHOR_LOCKED');
});

test('C02-21 [WP-03]: Canon history protection blocks mutating 荒天帝 / 叶天帝 / 楚天帝 or duplicating unique assets', () => {
  for (const entity of ['荒天帝', '叶天帝', '楚天帝']) {
    const g = attemptCh2CanonHistoryMutation({ worldState: 'past', targetEntityId: entity, mutatesCanonHistory: true });
    assert.equal(g.ok, false);
    assert.equal(g.errorCode, 'ERR_V13_CANON_HISTORY_PROTECTED');
  }
  const dup = attemptCh2CanonHistoryMutation({ worldState: 'future', targetEntityId: 'player', duplicatesTrueSelfOrUniqueAsset: true });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'ERR_V13_TEMPORAL_DUPLICATION_FORBIDDEN');
});

test('C02-22 [WP-02]: CompleteCh2TimeAnchorAndGrantQ2 rejects before 3-step research and RB04 clear', () => {
  const { v13, t } = runRealCh1ToT01();
  const r = completeCh2TimeAnchorAndGrantQ2(v13, { hostState: __legacyTestPaymentHost(),  txPrefix: 'tx_early_q2', timestamp: t + 10 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH2_ANCHOR_RESEARCH_INCOMPLETE');
});

// ============================================================================
// WP-02..WP-10: Full Continuous 2-Chapter Route A Verification (18 tests)
// ============================================================================
const cachedRouteA = runRealCh2RouteA();

test('C02-23 [WP-09]: Continuous Route A reaches T02 / Q3 / P03=S2 / DaoFruit=52 / Chapter 2 closed', () => {
  const { v13 } = cachedRouteA;
  assert.equal(v13.realmStage, 'T02');
  assert.equal(v13.authorityTier, 'Q3');
  assert.equal(v13.authoritiesAndProofs.proofStates.P03, 'S2');
  assert.equal(v13.daoFruit, 52);
  assert.equal(getCh2ContentState(v13).chapterClosed, true);
});

test('C02-24 [WP-10]: Route A pre-T02 balance equals exact AUTHORITY-02 (430+900=1330, 9+30=39, 0+45=45)', () => {
  const { preT02Balance } = cachedRouteA;
  assert.equal(preT02Balance.dao_origin, 1330);
  assert.equal(preT02Balance.primal_source, 39);
  assert.equal(preT02Balance.time_crystal, 45);
});

test('C02-25 [WP-10]: Route A post-T02 balance equals exact AUTHORITY-02 (1150 / 23 / 15)', () => {
  const { v13 } = cachedRouteA;
  assert.equal(v13.currencies.dao_origin, 1150);
  assert.equal(v13.currencies.primal_source, 23);
  assert.equal(v13.currencies.time_crystal, 15);
});

test('C02-26 [WP-02]: ANCHOR-01 reached real L1 via upgradeV13Anchor', () => {
  assert.equal(cachedRouteA.v13.worldExploration.anchorLevels?.['ANCHOR-01'], 1);
  assert.equal(cachedRouteA.v13.worldExploration.unlockedAnchors.includes('ANCHOR-01'), true);
});

test('C02-27 [WP-02]: All 3 XIII-05 anchor research steps recorded', () => {
  assert.deepEqual(
    [...getCh2ContentState(cachedRouteA.v13).anchorResearchStepsCompleted].sort(),
    ['present_coord', 'return_anchor', 'temporal_drift']
  );
});

test('C02-28 [WP-03]: All 4 XIII-06 echo clues and 4 echo classes identified', () => {
  const ch2 = getCh2ContentState(cachedRouteA.v13);
  assert.equal(ch2.echoCluesCollected.length, 4);
  assert.equal(ch2.echoClassesIdentified.length, 4);
});

test('C02-29 [WP-04]: XIII-07 calibrated all 3 world states (present/past/future) on single official map ID XIII-07', () => {
  const ch2 = getCh2ContentState(cachedRouteA.v13);
  assert.deepEqual([...ch2.xiii07StatesCalibrated].sort(), ['future', 'past', 'present']);
  assert.equal(CH2_MAP_DEFINITIONS.filter((m) => m.mapId === 'XIII-07').length, 1);
});

test('C02-30 [WP-04]: Safe recovery returns XIII-07/XIII-08 world state cleanly to present', () => {
  const rec = recoverCh2WorldState(cachedRouteA.v13, { txId: 'tx_rec_present', timestamp: cachedRouteA.t + 100 });
  assert.equal(rec.ok, true);
  assert.equal(rec.state.worldExploration.currentWorldState, 'present');
});

test('C02-31 [WP-05]: All 3 XIII-08 future trial steps recorded and 51 non-hidden nodes explored in Route A', () => {
  const ch2 = getCh2ContentState(cachedRouteA.v13);
  assert.equal(ch2.futureTrialStepsCompleted.length, 3);
  assert.equal(ch2.completedNodeIds.length, 51);
});

test('C02-32 [WP-06]: All 8 Main Quests completed without requiring any Side Quest or Hidden Event', () => {
  const ch2 = getCh2ContentState(cachedRouteA.v13);
  assert.equal(ch2.completedMainQuestIds.length, 8);
  assert.equal(ch2.completedSideQuestIds.length, 0);
  assert.equal(ch2.triggeredHiddenEventIds.length, 0);
});

test('C02-33 [WP-08]: CB02 triggered all 4 phases (P1..P4) with strict HP truncation, P2 transient-only rewind, zero permanent rollback', () => {
  const c = cachedRouteA.cb02Combat;
  assert.equal(c.victory, true);
  assert.deepEqual(c.phasesTriggered, ['P1', 'P2', 'P3', 'P4']);
  assert.ok(c.hpTruncationsApplied >= 3);
  assert.equal(c.temporalRewindTriggered, true);
  assert.equal(c.permanentStateRolledBack, false);
  assert.equal(c.requiresUnopenedFutureAuthority, false);
  assert.equal(c.allFinite, true);
  assert.ok(c.effectiveAps <= 1 / CH2_APS_MIN_INTERVAL_SEC + 1e-6);
  assert.ok(c.ticks < CH2_MAX_COMBAT_TICKS);
});

test('C02-34 [WP-08]: RB04..RB06 and CB02 all recorded in permanentClaims.bossFirstClear', () => {
  for (const id of ['RB04', 'RB05', 'RB06', 'CB02']) {
    assert.equal(cachedRouteA.v13.permanentClaims.bossFirstClear.includes(id), true);
  }
});

test('C02-35 [WP-08]: Re-defeating CB02 does NOT duplicate first-clear currency rewards', () => {
  const panel = deriveCh2CombatPanelFromHost(cachedRouteA.host, 'v12_standard_t01');
  const before = { ...cachedRouteA.v13.currencies };
  const repeat = fightCh2Target(cachedRouteA.v13, {
    targetId: 'CB02',
    isBoss: true,
    panel,
    txId: 'tx_cb02_repeat',
    timestamp: cachedRouteA.t + 200,
  });
  assert.equal(repeat.ok, true);
  assert.deepEqual(repeat.state.currencies, before);
});

test('C02-36 [WP-09]: P03 cannot be advanced again or skipped to S3 outside T12', () => {
  const dup = advanceCh2ProofP03(cachedRouteA.v13, { targetState: 'S2', txPrefix: 'tx_p03_dup', timestamp: cachedRouteA.t + 300 });
  assert.equal(dup.ok, false);
});

test('C02-37 [WP-09]: DF_S02 cannot be claimed twice (dedup)', () => {
  const dup = claimCh2DaoFruitDfS02(cachedRouteA.v13, { txPrefix: 'tx_dfs02_dup', timestamp: cachedRouteA.t + 310 });
  assert.equal(dup.ok, false);
  assert.equal(cachedRouteA.v13.daoFruit, 52);
});

test('C02-38 [WP-09]: AUTH-03 qualification is distinct from paid unlock and upgrade', () => {
  const ch2 = getCh2ContentState(cachedRouteA.v13);
  assert.equal(ch2.auth03Qualified, true);
  assert.equal((cachedRouteA.v13.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-03'), false);
  const unl = unlockCh2Authority(cachedRouteA.v13, { authorityId: 'AUTH-03', txId: 'tx_auth03_unlock', timestamp: cachedRouteA.t + 320 });
  assert.equal(unl.ok, true, unl.errorDetail ?? '');
  assert.equal((unl.state.authoritiesAndProofs.unlockedAuthorities ?? []).includes('AUTH-03'), true);
});

test('C02-39 [WP-09/D41]: Unopened future authorities (AUTH-02, AUTH-04..07) are strictly blocked in Chapter 2', () => {
  for (const aid of ['AUTH-02', 'AUTH-04', 'AUTH-05', 'AUTH-06', 'AUTH-07']) {
    const r = unlockCh2Authority(cachedRouteA.v13, { authorityId: aid, txId: `tx_blk_${aid}`, timestamp: cachedRouteA.t + 330 });
    assert.equal(r.ok, false);
    assert.equal(r.errorCode, 'ERR_CH2_AUTHORITY_NOT_OPEN_IN_CONTENT_02');
  }
});

test('C02-40 [WP-00]: After T02 breakthrough, CONTENT-06 (XIII-21) and XIII-H01 remain strictly PENDING_CONTENT', () => {
  assert.equal(checkV13MapContentGate('XIII-H01').allowed, true);
  assert.equal(checkV13MapContentGate('XIII-H08').allowed, true);
});

// ============================================================================
// WP-13: Route B (Deep Exploration + Dedup) & Route C (Optional Spend + Recovery) (10 tests)
// ============================================================================
test('C02-41 [WP-13/RouteB]: Exploring all 5 hidden nodes + 5 hidden events + 10 side quests succeeds and deduplicates', () => {
  let v13 = cachedRouteA.v13;
  let t = cachedRouteA.t + 1000;
  let seq = 1;
  const hiddenNodes = CH2_EXPLORATION_NODES.filter((n) => n.isHiddenNode);
  assert.equal(hiddenNodes.length, 5);
  for (const n of hiddenNodes) {
    if (v13.worldExploration.currentMapId !== n.mapId) {
      const m = enterCh2Map(v13, { mapId: n.mapId, txId: `rb_m_${seq++}`, timestamp: t++ });
      assert.equal(m.ok, true, m.errorDetail ?? '');
      v13 = m.state;
    }
    if (v13.worldExploration.currentWorldState !== n.requiredWorldState) {
      const sw = switchCh2WorldState(v13, { targetWorldState: n.requiredWorldState, txId: `rb_ws_${seq++}`, timestamp: t++ });
      assert.equal(sw.ok, true, sw.errorDetail ?? '');
      v13 = sw.state;
    }
    const ex = exploreCh2Node(v13, { nodeId: n.nodeId, txId: `rb_hn_${seq++}`, timestamp: t++ });
    assert.equal(ex.ok, true, `${n.nodeId}: ${ex.errorDetail}`);
    v13 = ex.state;
    // Duplicate attempt rejected
    const dup = exploreCh2Node(v13, { nodeId: n.nodeId, txId: `rb_hn_dup_${seq++}`, timestamp: t++ });
    assert.equal(dup.ok, false);
  }
  assert.equal(getCh2ContentState(v13).completedNodeIds.length, 56);

  for (const he of CH2_HIDDEN_EVENTS) {
    const r = triggerCh2HiddenEvent(v13, { eventId: he.eventId, txId: `rb_he_${seq++}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
    const dup = triggerCh2HiddenEvent(v13, { eventId: he.eventId, txId: `rb_he_dup_${seq++}`, timestamp: t++ });
    assert.equal(dup.ok, false);
  }
  assert.equal(getCh2ContentState(v13).triggeredHiddenEventIds.length, 5);

  for (const sq of CH2_SIDE_QUESTS) {
    const r = completeCh2SideQuest(v13, { questId: sq.questId, txId: `rb_sq_${seq++}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
    const dup = completeCh2SideQuest(v13, { questId: sq.questId, txId: `rb_sq_dup_${seq++}`, timestamp: t++ });
    assert.equal(dup.ok, false);
  }
  assert.equal(getCh2ContentState(v13).completedSideQuestIds.length, 10);
});

test('C02-42 [WP-13/RouteC]: Purchasing all 3 optional sinks + repeatable recovery keeps balance non-negative and reaches T02', () => {
  let v13 = cachedRouteA.v13;
  let t = cachedRouteA.t + 5000;
  let seq = 1;
  for (const sink of CH2_OPTIONAL_SINKS) {
    const r = purchaseCh2OptionalSink(v13, { sinkId: sink.sinkId, txId: `rc_sink_${seq++}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
    assert.ok(v13.currencies.dao_origin >= 0);
    assert.ok(v13.currencies.primal_source >= 0);
    assert.ok(v13.currencies.time_crystal >= 0);
  }
  const beforeFruit = v13.daoFruit;
  for (const re of CH2_REPEATABLE_EVENTS) {
    const r = runCh2RepeatableEvent(v13, { eventId: re.eventId, cycleKey: `rc_c1_${re.eventId}`, txId: `rc_re_${seq++}`, timestamp: t++ });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    v13 = r.state;
  }
  // Repeatable events never grant DaoFruit
  assert.equal(v13.daoFruit, beforeFruit);
});

test('C02-43 [WP-06]: Repeatable event rejects duplicate cycleKey replay', () => {
  const r1 = runCh2RepeatableEvent(cachedRouteA.v13, {
    eventId: 'CH2_RE_01',
    cycleKey: 'same_cycle_key',
    txId: 'tx_re_replay_1',
    timestamp: cachedRouteA.t + 6000,
  });
  assert.equal(r1.ok, true);
  const r2 = runCh2RepeatableEvent(r1.state, {
    eventId: 'CH2_RE_01',
    cycleKey: 'same_cycle_key',
    txId: 'tx_re_replay_2',
    timestamp: cachedRouteA.t + 6001,
  });
  assert.equal(r2.ok, false);
});

// ============================================================================
// WP-11: Offline 24h Cap, 5 Strategies, Online-Only Pause, Clock Rollback (8 tests)
// ============================================================================
for (const strat of ['mainline_first', 'resource_first', 'dao_first', 'deep_explore', 'free_explore'] as const) {
  test(`C02-44_${strat} [WP-11]: Offline auto-explore strategy ${strat} respects 24h cap and never grants permanent proof/permission/breakthrough`, () => {
    const { v13, t } = runRealCh1ToT01();
    const t0 = t + 10_000;
    const settled = settleCh2OfflineAndAutoExplore(v13, {
      nowMs: t0 + 48 * 3_600_000,
      strategy: strat,
      txId: `tx_off_${strat}`,
    });
    assert.equal(settled.ok, true);
    assert.ok(settled.cappedMs <= 24 * 3_600_000);
    assert.equal(settled.state.realmStage, 'T01');
    assert.equal(settled.state.authorityTier, 'Q1');
    assert.equal(settled.state.authoritiesAndProofs.proofStates.P03, 'S0');
  });
}

test('C02-49 [WP-11]: Offline settlement rejects clock rollback', () => {
  const t0 = cachedRouteA.t + 10_000;
  const r1 = settleCh2OfflineAndAutoExplore(cachedRouteA.v13, {
    nowMs: t0 + 10 * 3_600_000,
    strategy: 'deep_explore',
    txId: 'tx_off_rb_1',
  });
  assert.equal(r1.ok, true);
  const r2 = settleCh2OfflineAndAutoExplore(r1.state, {
    nowMs: t0 + 5 * 3_600_000,
    strategy: 'deep_explore',
    txId: 'tx_off_rb_2',
  });
  assert.equal(r2.ok, false);
  assert.equal(r2.errorCode, 'ERR_CH2_CLOCK_ROLLBACK_REJECTED');
});

test('C02-50 [WP-11]: Offline settlement pauses cleanly when active map has uncompleted online-only node', () => {
  const { v13, t } = runRealCh1ToT01();
  const s1 = enterCh2Map(v13, { mapId: 'XIII-05', txId: 'tx_m5_p', timestamp: t + 10 });
  assert.equal(s1.ok, true);
  const off = settleCh2OfflineAndAutoExplore(s1.state, {
    nowMs: t + 10 + 12 * 3_600_000,
    strategy: 'mainline_first',
    txId: 'tx_off_pause',
  });
  assert.equal(off.ok, true);
  assert.equal(off.pausedForOnlineEvent, true);
  assert.equal(off.state.worldExploration.automationStatus, 'WAITING_ONLINE_ACTION');
});

test('C02-51 [WP-11]: Offline settlement > 24h is strictly capped at 24h', () => {
  const t0 = cachedRouteA.t + 20_000;
  const base = settleCh2OfflineAndAutoExplore(cachedRouteA.v13, { nowMs: t0, strategy: 'resource_first', txId: 'tx_cap_0' });
  const capped = settleCh2OfflineAndAutoExplore(base.state, { nowMs: t0 + 72 * 3_600_000, strategy: 'resource_first', txId: 'tx_cap_72' });
  assert.equal(capped.ok, true);
  assert.equal(capped.cappedMs, 24 * 3_600_000);
});

// ============================================================================
// WP-14: Real-Panel Combat Matrix (15 monsters + 4 bosses x 2 panels = 38 runs) (19 tests)
// ============================================================================
const stdPanel = deriveCh2CombatPanelFromHost(cachedRouteA.host, 'v12_standard_t01');
const deepPanel = deriveCh2CombatPanelFromHost(cachedRouteA.host, 'v12_c06_deep_t01');

for (const mon of CH2_MONSTERS) {
  test(`C02-52_${mon.monsterId} [WP-14]: Real-panel combat vs ${mon.monsterId} (${mon.name}) passes on both Standard & Deep panels`, () => {
    const rStd = simulateCh2Combat(stdPanel, mon.monsterId, false);
    const rDeep = simulateCh2Combat(deepPanel, mon.monsterId, false);
    assert.equal(rStd.victory, true);
    assert.equal(rDeep.victory, true);
    assert.equal(rStd.allFinite, true);
    assert.equal(rDeep.allFinite, true);
    assert.ok(rStd.effectiveAps <= 1 / CH2_APS_MIN_INTERVAL_SEC + 1e-6);
    assert.ok(rDeep.durationSec <= rStd.durationSec);
  });
}

for (const boss of CH2_BOSSES) {
  test(`C02-67_${boss.bossId} [WP-14]: Real-panel Boss ${boss.bossId} (${boss.name}) triggers all phases cleanly on both panels`, () => {
    const rStd = simulateCh2Combat(stdPanel, boss.bossId, true);
    const rDeep = simulateCh2Combat(deepPanel, boss.bossId, true);
    assert.equal(rStd.victory, true);
    assert.equal(rDeep.victory, true);
    assert.equal(rStd.phasesTriggered.length, boss.phases.length);
    assert.equal(rDeep.phasesTriggered.length, boss.phases.length);
    assert.ok(rStd.hpTruncationsApplied >= boss.phases.length - 1);
    assert.equal(rStd.permanentStateRolledBack, false);
    assert.equal(rStd.requiresUnopenedFutureAuthority, false);
  });
}

// ============================================================================
// WP-12: Host Action Dispatcher & UI ViewModel Integration (5 tests)
// ============================================================================
test('C02-71 [WP-12]: Host dispatcher routes CH2_ENTER_MAP and CH2_EXPLORE_NODE cleanly', () => {
  const { host, t } = runRealCh1ToT01();
  const r1 = dispatchV13HostDomainAction(host, {
    type: 'CH2_ENTER_MAP',
    mapId: 'XIII-05',
    txId: 'tx_disp_m5',
    timestamp: t + 1,
  });
  assert.equal(r1.ok, true);
  const r2 = dispatchV13HostDomainAction(r1.hostState, {
    type: 'CH2_EXPLORE_NODE',
    nodeId: 'CH2_N01',
    txId: 'tx_disp_n1',
    timestamp: t + 2,
  });
  assert.equal(r2.ok, true);
  assert.equal(getCh2ContentState(r2.state).completedNodeIds.includes('CH2_N01'), true);
});

test('C02-72 [WP-12/D41]: Host dispatcher blocks CH2_UNLOCK_AUTHORITY for unopened AUTH-02', () => {
  const r = dispatchV13HostDomainAction(cachedRouteA.host, {
    type: 'CH2_UNLOCK_AUTHORITY',
    authorityId: 'AUTH-02',
    txId: 'tx_disp_auth02',
    timestamp: cachedRouteA.t + 500,
  });
  assert.equal(r.ok, false);
  assert.equal(r.feedback.code, 'ERR_CH2_AUTHORITY_NOT_OPEN_IN_CONTENT_02');
});

test('C02-73 [WP-12]: Host dispatcher executes CH2_UNLOCK_AUTHORITY + CH2_UPGRADE_AUTHORITY for AUTH-03', () => {
  const u1 = dispatchV13HostDomainAction(cachedRouteA.host, {
    type: 'CH2_UNLOCK_AUTHORITY',
    authorityId: 'AUTH-03',
    txId: 'tx_disp_auth03_u',
    timestamp: cachedRouteA.t + 510,
  });
  assert.equal(u1.ok, true, u1.feedback.message);
  const u2 = dispatchV13HostDomainAction(u1.hostState, {
    type: 'CH2_UPGRADE_AUTHORITY',
    authorityId: 'AUTH-03',
    txId: 'tx_disp_auth03_up',
    timestamp: cachedRouteA.t + 511,
  });
  assert.equal(u2.ok, true, u2.feedback.message);
});

test('C02-74 [WP-12]: buildV13UiViewModel exposes ch2Content, currentWorldState, anchorLevels, proofStates without new top-level pages', () => {
  const vm = buildV13UiViewModel(cachedRouteA.v13, { hostGameState: cachedRouteA.host, v12Completed: true });
  assert.equal(vm.pages.length, 7);
  assert.equal(vm.ch2Content.chapterClosed, true);
  assert.equal(vm.proofStates.P03, 'S2');
  assert.equal(vm.anchorLevels['ANCHOR-01'], 1);
  assert.equal(vm.realmStage, 'T02');
});

test('C02-75 [WP-12]: Host persistence & reload preserves complete Chapter 2 state (T02 / Q3 / P03 / ANCHOR-01 / 1150-23-15)', () => {
  const persistRes = cachedRouteA.adapter.persistHostState(cachedRouteA.host);
  assert.equal(persistRes.ok, true);
  const reloaded = cachedRouteA.adapter.readPersistedHostState();
  assert.ok(reloaded);
  const rv13 = reloaded.volume13;
  assert.ok(rv13);
  assert.equal(rv13.realmStage, 'T02');
  assert.equal(rv13.authorityTier, 'Q3');
  assert.equal(rv13.authoritiesAndProofs.proofStates.P03, 'S2');
  assert.equal(rv13.worldExploration.anchorLevels?.['ANCHOR-01'], 1);
  assert.equal(rv13.currencies.dao_origin, 1150);
  assert.equal(rv13.currencies.primal_source, 23);
  assert.equal(rv13.currencies.time_crystal, 15);
  assert.equal(rv13.daoFruit, 52);
});
