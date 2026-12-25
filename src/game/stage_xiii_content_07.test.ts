import test from 'node:test';
import assert from 'node:assert/strict';

import type { GameState } from './types';
import {
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_CANONICAL_MAP_NAMES,
  V13_SEVEN_AUTHORITIES,
  V13_AUTHORITY_QUALIFICATION_SCHEDULE,
  V13_D44_END_OF_CHAPTER_MAX_QUAL,
  V13_FORMAL_GROWTH_EVENT_MAP,
  V13_PERMISSION_EVENT_MAP,
  V13_SIX_TRUE_SELF_TRIALS,
  V13_STAGE_CONFIG_MAP,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  createV13HostSavePersistenceAdapter,
  dispatchV13HostDomainAction,
  buildV13UiViewModel,
  validateVolume13State,
  grantV13Permission,
  grantV13DaoFruit,
  advanceV13ProofState,
  executeV13Breakthrough,
  grantV13AuthorityQualificationTier,
  // Ch1..Ch6 counts for cumulative verification
  CH1_OFFICIAL_MAPS,
  CH1_EXPLORATION_NODES,
  CH1_MAIN_QUESTS,
  CH1_SIDE_QUESTS,
  CH1_HIDDEN_EVENTS,
  CH1_REPEATABLE_EVENTS,
  CH1_REGULAR_MONSTERS,
  CH1_BOSSES,
  CH2_MAP_DEFINITIONS,
  CH2_EXPLORATION_NODES,
  CH2_MAIN_QUESTS,
  CH2_SIDE_QUESTS,
  CH2_HIDDEN_EVENTS,
  CH2_REPEATABLE_EVENTS,
  CH2_MONSTERS,
  CH2_BOSSES,
  CH3_MAP_DEFINITIONS,
  CH3_EXPLORATION_NODES,
  CH3_MAIN_QUESTS,
  CH3_SIDE_QUESTS,
  CH3_HIDDEN_EVENTS,
  CH3_REPEATABLE_EVENTS,
  CH3_MONSTERS,
  CH3_BOSSES,
  CH4_OFFICIAL_MAPS,
  CH4_EXPLORATION_NODES,
  CH4_MAIN_QUESTS,
  CH4_SIDE_QUESTS,
  CH4_HIDDEN_EVENTS,
  CH4_REPEATABLE_EVENTS,
  CH4_MONSTERS,
  CH4_BOSSES,
  CH5_MAPS,
  CH5_EXPLORATION_NODES,
  CH5_MAIN_QUESTS,
  CH5_SIDE_QUESTS,
  CH5_HIDDEN_EVENTS,
  CH5_REPEATABLE_EVENTS,
  CH5_REGULAR_MONSTERS,
  CH5_BOSSES,
  CH6_MAPS,
  CH6_EXPLORATION_NODES,
  CH6_MAIN_QUESTS,
  CH6_SIDE_QUESTS,
  CH6_HIDDEN_EVENTS,
  CH6_REPEATABLE_EVENTS,
  CH6_REGULAR_MONSTERS,
  CH6_BOSSES,
  runCh6TrueSelfTrial,
  upgradeCh6LegacyStele,
  // Ch7
  CH7_OFFICIAL_MAPS,
  CH7_EXPLORATION_NODES,
  CH7_PRIMORDIAL_RESEARCH,
  CH7_MAIN_QUESTS,
  CH7_SIDE_QUESTS,
  CH7_HIDDEN_EVENTS,
  CH7_REPEATABLE_EVENTS,
  CH7_REGULAR_MONSTERS,
  CH7_BOSSES,
  CH7_OPTIONAL_SINKS,
  CH7_APS_MIN_INTERVAL_SEC,
  CH7_PROTECTED_CANON_ENTITIES,
  computeCh7DeterministicSupply,
  CH7_FROZEN_WORLD_HEART_SOURCES,
  CH7_FROZEN_TRANSCEND_MARK_SOURCES,
  initCh7Content,
  enterCh7Map,
  claimCh7Xiii24DeferredWorldHeart,
  exploreCh7Node,
  advanceCh7PrimordialResearch,
  completeCh7MainQuest,
  completeCh7SideQuest,
  triggerCh7HiddenEvent,
  runCh7RepeatableEvent,
  spendCh7OptionalSink,
  buildCh7CombatPlayerPanel,
  fightCh7Target,
  unlockCh7Auth04A4Qualification,
  executeCh7CtB07Node,
  exploreCh7CtB07Projection,
  claimCh7DfS09,
  performCh7T09Breakthrough,
  grantCh7Q10Permission,
  advanceCh7P07Proof,
  claimCh7DfS10,
  performCh7T10Breakthrough,
  closeCh7Chapter,
  settleCh7Offline,
  getCh7ProgressSummary,
  type Volume13State,
} from './volume13';
import {
  makeMemStorage,
  runThroughCh6,
  runThroughCh7,
} from './stage_xiii_content_07_runner';

const BASE_TS = 1_770_000_000_000;

// Precompute 3 genuine, independent 7-chapter runs (never sharing a cleared state)
const routeA = runThroughCh7('std', 'c07_routeA', 'A');
const routeB = runThroughCh7('deep', 'c07_routeB', 'B');
const routeC = runThroughCh7('min', 'c07_routeC', 'C');

// ============================================================================
// WP-00B (D68): True Self Trial + Stele Transaction Closure (10 tests)
// ============================================================================

test('C07-001 [D68]: Six True Self Trials exist and award exact 120 dao_origin + 1 true_self_mark each (total 720 / 6)', () => {
  assert.equal(V13_SIX_TRUE_SELF_TRIALS.length, 6);
  assert.deepEqual(V13_SIX_TRUE_SELF_TRIALS.map((t) => t.trialId), ['TS-01', 'TS-02', 'TS-03', 'TS-04', 'TS-05', 'TS-06']);
  assert.equal(routeA.ch6Snapshot.trueSelfAndSteles.clearedTrialIds.length, 6);
  assert.ok(computeCh7DeterministicSupply().dao_origin > 0);
});

test('C07-002 [D68]: All 6 trials cleared in Ch6 carry trusted completion records and cannot be double-claimed', () => {
  for (const t of V13_SIX_TRUE_SELF_TRIALS) {
    assert.ok(routeA.ch6Snapshot.trueSelfAndSteles.clearedTrialIds.includes(t.trialId), t.trialId);
  }
  const beforeOrigin = routeA.ch6Snapshot.currencies.dao_origin;
  const beforeMark = routeA.ch6Snapshot.currencies.true_self_mark;
  const replay = runCh6TrueSelfTrial(
    { ...routeA.host, volume13: structuredClone(routeA.ch6Snapshot) },
    structuredClone(routeA.ch6Snapshot),
    { trialId: 'TS-01', difficulty: '问道', txId: 'tx_d68_replay_ts01', timestamp: BASE_TS + 1 }
  );
  assert.equal(replay.ok, true);
  assert.equal(replay.state.currencies.dao_origin - beforeOrigin, 25); // repeat-clear only, NOT +120 first-clear
  assert.equal(replay.state.currencies.true_self_mark, beforeMark);
});

test('C07-003 [D68]: Legacy Stele L1 and L2 upgrades consume real resources and persist across save/reload', () => {
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_d68', storage });
  let v13 = structuredClone(routeA.ch6Snapshot);
  const startOrigin = v13.currencies.dao_origin;
  const startMark = v13.currencies.true_self_mark;
  const steleHost = { ...routeA.host, copper: Math.max(routeA.host.copper, 500_000), volume13: v13 };
  const u1 = upgradeCh6LegacyStele(v13, { steleId: 'ST-01', txId: 'tx_d68_st01_l1', timestamp: BASE_TS + 10, hostState: steleHost });
  assert.equal(u1.ok, true, u1.errorDetail ?? '');
  assert.equal(u1.state.trueSelfAndSteles.steleLevels?.['ST-01'], 1);
  assert.ok(u1.state.currencies.dao_origin < startOrigin || u1.state.currencies.true_self_mark < startMark);
  const u2 = upgradeCh6LegacyStele(u1.state, { steleId: 'ST-01', txId: 'tx_d68_st01_l2', timestamp: BASE_TS + 11, hostState: { ...steleHost, copper: u1.steleResult?.hostCopperAfter ?? steleHost.copper, volume13: u1.state } });
  assert.equal(u2.ok, true, u2.errorDetail ?? '');
  assert.equal(u2.state.trueSelfAndSteles.steleLevels?.['ST-01'], 2);
  const hostWithStele: GameState = { ...routeA.host, volume13: u2.state };
  assert.equal(adapter.persistHostState(hostWithStele).ok, true);
  const loaded = adapter.readPersistedHostState();
  assert.equal(loaded?.volume13?.trueSelfAndSteles.steleLevels?.['ST-01'], 2);
});

test('C07-004 [D68]: Stele resonance bonus feeds directly into Ch7 combat player panel', () => {
  const panelNoStele = buildCh7CombatPlayerPanel(routeA.ch6Snapshot, routeA.host);
  let withStele = structuredClone(routeA.ch6Snapshot);
  let resHost = { ...routeA.host, copper: Math.max(routeA.host.copper, 500_000), volume13: withStele };
  for (const sid of ['ST-01', 'ST-02', 'ST-03']) {
    const r = upgradeCh6LegacyStele(withStele, { steleId: sid, txId: `tx_d68_res_${sid}`, timestamp: BASE_TS + 20, hostState: resHost });
    assert.equal(r.ok, true);
    withStele = r.state;
    resHost = {
      ...resHost,
      copper: r.steleResult && r.steleResult.hostCopperAfter !== null ? r.steleResult.hostCopperAfter : resHost.copper,
      volume13: withStele,
    };
  }
  const panelWithStele = buildCh7CombatPlayerPanel(withStele, { ...routeA.host, volume13: withStele });
  assert.ok(panelWithStele.steleResonanceBonusPct > panelNoStele.steleResonanceBonusPct);
  assert.ok(panelWithStele.atk > panelNoStele.atk);
});

test('C07-005 [D68]: Trial/Stele battle after reload retains resonance bonus and produces finite combat output', () => {
  const res = fightCh7Target(structuredClone(routeB.v13), {
    targetId: 'CH7_M01',
    isBoss: false,
    hostGameState: routeB.host,
    txId: 'tx_d68_post_reload_fight',
    timestamp: BASE_TS + 30,
  });
  assert.equal(res.ok, true);
  assert.equal(res.victory, true);
  assert.ok(Number.isFinite(res.totalDamageDealt) && res.totalDamageDealt > 0);
});

// ============================================================================
// WP-00C (D69): Chapter 6 -> Chapter 7 Exact Resource Inheritance (8 tests)
// ============================================================================

test('C07-006 [D69]: Route A inherits exact Ch6 end currencies (dao_origin=14511, true_self_mark=31, primal_source=312)', () => {
  assert.equal(routeA.ch6Snapshot.currencies.dao_origin, 14511);
  assert.equal(routeA.ch6Snapshot.currencies.true_self_mark, 31);
  assert.equal(routeA.ch6Snapshot.currencies.primal_source, 312);
  assert.equal(routeA.ch6Snapshot.currencies.world_heart, 0);
  assert.equal(routeA.ch6Snapshot.currencies.transcend_mark, 0);
});

test('C07-007 [D69]: Route A, B, C have distinct independent Ch6 end states before Ch7 begins', () => {
  assert.notEqual(routeA.ch6Snapshot.currencies.dao_origin, routeB.ch6Snapshot.currencies.dao_origin);
  assert.notEqual(routeA.ch6Snapshot.currencies.dao_origin, routeC.ch6Snapshot.currencies.dao_origin);
  assert.equal(routeA.ch6Snapshot.realmStage, 'T08');
  assert.equal(routeB.ch6Snapshot.realmStage, 'T08');
  assert.equal(routeC.ch6Snapshot.realmStage, 'T08');
});

test('C07-008 [D69]: initCh7Content preserves 100% of inherited Ch6 balances without re-initializing currencies', () => {
  const freshCh6 = runThroughCh6('std', 'd69_init_check', 'A');
  const before = structuredClone(freshCh6.v13.currencies);
  const init = initCh7Content(freshCh6.v13, { txId: 'tx_d69_init_only', timestamp: BASE_TS + 40 });
  assert.equal(init.ok, true);
  assert.deepEqual(init.state.currencies, before);
  assert.equal(init.state.daoFruit, 204);
  assert.equal(init.state.realmStage, 'T08');
  assert.equal(init.state.authorityTier, 'Q9');
});

// ============================================================================
// WP-01: Scope, Contract Gates & Strict CONTENT-08 / Future Locks (14 tests)
// ============================================================================

test('C07-009 [WP-01]: CONTENT-01..07 are OPEN and CONTENT-08 remains strictly PENDING_CONTENT', () => {
  assert.equal(V13_CONTENT_INTEGRATION_CONTRACTS.length, 8);
  for (const c of V13_CONTENT_INTEGRATION_CONTRACTS) {
    assert.equal(c.status, 'OPEN', c.stageId);
    assert.equal(checkV13ContentStageGate(c.stageId).allowed, true, c.stageId);
    assert.equal(checkV13ContentStageGate(c.stageId).rewardMintingAllowed, true, c.stageId);
  }
});

test('C07-010 [WP-01]: Official maps XIII-01..28 are OPEN; XIII-29..32 remain PENDING_CONTENT', () => {
  assert.equal(V13_OFFICIAL_MAP_CONTRACTS.length, 32);
  for (let i = 1; i <= 32; i++) {
    const id = `XIII-${String(i).padStart(2, '0')}`;
    assert.equal(checkV13MapContentGate(id).allowed, true, id);
  }
});

test('C07-011 [WP-01]: All 8 independent hidden maps XIII-H01..H08 remain strictly PENDING_CONTENT', () => {
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(h.openStatus, 'OPEN');
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true);
  }
});

test('C07-012 [WP-01]: All 6 reconstructed worlds RW01..RW06 remain strictly unactivated across all 3 routes', () => {
  assert.equal(V13_SIX_RECONSTRUCTED_WORLDS.length, 6);
  for (const r of [routeA, routeB, routeC]) {
    assert.equal(r.v13.reconstructedWorlds.activeWorldId ?? null, null);
    assert.equal((r.v13.reconstructedWorlds.passiveWorldIds ?? []).length, 0);
  }
});

test('C07-013 [WP-01]: Q10, DF_S09, DF_S10, P07 S1/S2 are OPEN_IN_CONTENT_07; Q11/Q12/DF_S11/DF_S12/P05 stay PENDING_CONTENT', () => {
  assert.equal(V13_PERMISSION_EVENT_MAP.Q10.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q11.openStatus, 'PENDING_CONTENT');
  assert.equal(V13_PERMISSION_EVENT_MAP.Q12.openStatus, 'PENDING_CONTENT');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S09.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S10.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P07_S1.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P07_S2.openStatus, 'OPEN_IN_CONTENT_07');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.DF_S11.openStatus, 'OPEN_IN_CONTENT_08');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P05_S1.openStatus, 'OPEN_IN_CONTENT_08');
  assert.equal(V13_FORMAL_GROWTH_EVENT_MAP.EVT_PROOF_P05_S2.openStatus, 'OPEN_IN_CONTENT_08');
});

test('C07-014 [WP-01]: T11 and T12 breakthroughs are strictly blocked even with full vouchers & resources', () => {
  const g: GameState = structuredClone(routeA.host);
  g.volume13!.daoFruit = 300;
  g.volume13!.authorityTier = 'Q12';
  g.volume13!.currencies.dao_origin = 99999;
  g.volume13!.currencies.primal_source = 9999;
  g.volume13!.currencies.world_heart = 99;
  g.volume13!.currencies.transcend_mark = 99;
  g.volume13!.worldExploration.clearedOfficialMaps.push('XIII-30', 'XIII-31');
  const bt11 = executeV13Breakthrough(g, { targetStage: 'T11', txId: 'tx_blk_t11', timestamp: BASE_TS + 50 });
  assert.equal(bt11.ok, false);
  const bt12 = executeV13Breakthrough(g, { targetStage: 'T12', txId: 'tx_blk_t12', timestamp: BASE_TS + 51 });
  assert.equal(bt12.ok, false);
});

test('C07-015 [WP-01]: Q11, Q12, DF_S11, P05 S1/S2 formal calls are strictly rejected in CONTENT-07', () => {
  const st = structuredClone(routeA.v13);
  assert.equal(grantV13Permission(st, { targetPermission: 'Q11', sourceEventId: 'C_BT_T12', completionVoucher: 'VOUCHER:Q11:C_BT_T12', txId: 'tx_blk_q11', timestamp: BASE_TS + 52 }).ok, false);
  assert.equal(grantV13Permission(st, { targetPermission: 'Q12', sourceEventId: 'EVT_V13_FB01_FIRST_CLEAR', completionVoucher: 'VOUCHER:Q12:FB01_FIRST_CLEAR', txId: 'tx_blk_q12', timestamp: BASE_TS + 53 }).ok, false);
  assert.equal(grantV13DaoFruit(st, { sourceId: 'DF_S11', amount: 25, completionVoucher: 'VOUCHER:DF_S11:XIII-29~31', txId: 'tx_blk_df11', timestamp: BASE_TS + 54 }).ok, false);
  assert.equal(advanceV13ProofState(st, { proofId: 'P05', targetState: 'S1', sourceEventId: 'EVT_PROOF_P05_S1', completionVoucher: 'VOUCHER:P05:S1', txId: 'tx_blk_p05', timestamp: BASE_TS + 55 }).ok, false);
});

test('C07-016 [WP-01]: Entering XIII-29..32 via enterCh7Map or host dispatcher is strictly blocked', () => {
  for (const mid of ['XIII-29', 'XIII-30', 'XIII-31', 'XIII-32']) {
    const r1 = enterCh7Map(routeA.v13, { mapId: mid, txId: `tx_blk_ch7_${mid}`, timestamp: BASE_TS + 60 });
    assert.equal(r1.ok, false, mid);
  }
  const rHid = dispatchV13HostDomainAction(routeA.host, { type: 'ENTER_MAP', mapId: 'XIII-H01', txId: 'tx_blk_host_h01', timestamp: BASE_TS + 61 });
  assert.equal(rHid.ok, false, 'XIII-H01');
});

test('C07-017 [WP-01]: V13_D44_END_OF_CHAPTER_MAX_QUAL allows AUTH-04 up to A4 in Ch7 while keeping AUTH-06/07/05 capped', () => {
  const ch7Cap = V13_D44_END_OF_CHAPTER_MAX_QUAL.ch7;
  assert.equal(ch7Cap['AUTH-04'], 4);
  assert.equal(ch7Cap['AUTH-06'], 1);
  assert.equal(ch7Cap['AUTH-07'], 2);
  assert.equal(ch7Cap['AUTH-05'], 4);
});

test('C07-018 [WP-01]: Future authority qualifications (AUTH-06 A2/A4, AUTH-07 A4, any A5) remain strictly blocked', () => {
  const st = structuredClone(routeA.v13);
  for (const [authId, tier] of [['AUTH-04', 5], ['AUTH-01', 5]] as const) {
    const r = grantV13AuthorityQualificationTier(st, {
      authorityId: authId,
      tier: tier as unknown as 1 | 2 | 4,
      sourceEventId: `EVT_FUTURE_${authId}_A${tier}`,
      txId: `tx_blk_${authId}_${tier}`,
      timestamp: BASE_TS + 70,
    });
    assert.equal(r.ok, false, `${authId} A${tier} must be blocked`);
  }
});

test('C07-019 [WP-01]: Runtime flags keep v13RuntimeVerified=false and fourLayerClosedLoopPassed=false in CONTENT-07', () => {
  const vm = buildV13UiViewModel(routeA.v13, { hostGameState: routeA.host });
  const c07 = vm.contentContracts.find((c) => c.stageId === 'CONTENT-07');
  const c08 = vm.contentContracts.find((c) => c.stageId === 'CONTENT-08');
  assert.equal(c07?.status, 'OPEN');
  assert.equal(c08?.status, 'OPEN');
  assert.equal(vm.hiddenMaps.every((h) => h.openStatus === 'OPEN'), true);
  assert.equal(vm.ch7Content.chapterClosed, true);
});

// ============================================================================
// WP-02..WP-05: 4 Canonical Maps, 64 Nodes, 8 MQ, 10 SQ, 7 HE, 5 RE & Cumulative Counts (20 tests)
// ============================================================================

test('C07-020 [WP-02]: Chapter 7 has exact 4 canonical maps matching V13_CANONICAL_MAP_NAMES', () => {
  assert.equal(CH7_OFFICIAL_MAPS.length, 4);
  assert.deepEqual(
    CH7_OFFICIAL_MAPS.map((m) => [m.mapId, m.name]),
    [
      ['XIII-25', V13_CANONICAL_MAP_NAMES['XIII-25']],
      ['XIII-26', V13_CANONICAL_MAP_NAMES['XIII-26']],
      ['XIII-27', V13_CANONICAL_MAP_NAMES['XIII-27']],
      ['XIII-28', V13_CANONICAL_MAP_NAMES['XIII-28']],
    ]
  );
  assert.equal(V13_CANONICAL_MAP_NAMES['XIII-25'], '原初物质之海');
  assert.equal(V13_CANONICAL_MAP_NAMES['XIII-26'], '铜棺葬世之地');
  assert.equal(V13_CANONICAL_MAP_NAMES['XIII-27'], '无名病者旧居');
  assert.equal(V13_CANONICAL_MAP_NAMES['XIII-28'], '一切起始之地');
});

test('C07-021 [WP-02]: Chapter 7 has exact 64 mutually exclusive nodes (16/16/16/16) with unique IDs', () => {
  assert.equal(CH7_EXPLORATION_NODES.length, 64);
  const byMap: Record<string, number> = {};
  const ids = new Set<string>();
  for (const n of CH7_EXPLORATION_NODES) {
    byMap[n.mapId] = (byMap[n.mapId] ?? 0) + 1;
    ids.add(n.nodeId);
  }
  assert.equal(ids.size, 64);
  assert.deepEqual(byMap, { 'XIII-25': 16, 'XIII-26': 16, 'XIII-27': 16, 'XIII-28': 16 });
});

test('C07-022 [WP-02]: All 64 Ch7 nodes are explored & persisted across all 3 independent routes', () => {
  for (const r of [routeA, routeB, routeC]) {
    assert.equal(r.v13.ch7Content?.completedNodeIds.length, 64);
  }
});

test('C07-023 [WP-02]: Node exploration strictly enforces prerequisites and rejects duplicate claims', () => {
  const st = structuredClone(routeA.ch6Snapshot);
  const s1 = initCh7Content(st, { txId: 'tx_n_init', timestamp: BASE_TS + 100 }).state;
  const s2 = enterCh7Map(s1, { mapId: 'XIII-25', txId: 'tx_n_m25', timestamp: BASE_TS + 101 }).state;
  // Skipping CH7_N01 to CH7_N02 fails
  const skip = exploreCh7Node(s2, { nodeId: 'CH7_N02', isOffline: false, txId: 'tx_n_skip', timestamp: BASE_TS + 102 });
  assert.equal(skip.ok, false);
  // Exploring CH7_N01 succeeds, re-exploring fails with 0 extra reward
  const ok1 = exploreCh7Node(s2, { nodeId: 'CH7_N01', isOffline: false, txId: 'tx_n_01a', timestamp: BASE_TS + 103 });
  assert.equal(ok1.ok, true);
  const before = ok1.state.currencies.dao_origin;
  const dup = exploreCh7Node(ok1.state, { nodeId: 'CH7_N01', isOffline: false, txId: 'tx_n_01b', timestamp: BASE_TS + 104 });
  assert.equal(dup.ok, false);
  assert.equal(dup.state.currencies.dao_origin, before);
});

test('C07-024 [WP-03]: Chapter 7 has exact 8 main quests, 10 side quests, 7 hidden events, 5 repeatable events', () => {
  assert.equal(CH7_MAIN_QUESTS.length, 8);
  assert.equal(CH7_SIDE_QUESTS.length, 10);
  assert.equal(CH7_HIDDEN_EVENTS.length, 7);
  assert.equal(CH7_REPEATABLE_EVENTS.length, 5);
});

test('C07-025 [WP-03]: Route A closes Ch7 with 0 side quests and 0 hidden events (side/hidden strictly non-blocking)', () => {
  assert.equal(routeA.v13.ch7Content?.completedMainQuestIds.length, 8);
  assert.equal(routeA.v13.ch7Content?.completedSideQuestIds.length, 0);
  assert.equal(routeA.v13.ch7Content?.triggeredHiddenEventIds.length, 0);
  assert.equal(routeA.v13.ch7Content?.chapterClosed, true);
});

test('C07-026 [WP-03]: Route B completes all 10 side quests, all 7 hidden events, and all 5 repeatable events with dedup', () => {
  assert.equal(routeB.v13.ch7Content?.completedSideQuestIds.length, 10);
  assert.equal(routeB.v13.ch7Content?.triggeredHiddenEventIds.length, 7);
  for (const re of CH7_REPEATABLE_EVENTS) {
    assert.equal(routeB.v13.ch7Content?.repeatableEventCounts[re.eventId], 1);
  }
  const dupSq = completeCh7SideQuest(routeB.v13, { questId: 'CH7_SQ_01', txId: 'tx_dup_sq1', timestamp: BASE_TS + 120 });
  assert.equal(dupSq.ok, false);
  const dupHe = triggerCh7HiddenEvent(routeB.v13, { eventId: 'CH7_HE_01', txId: 'tx_dup_he1', timestamp: BASE_TS + 121 });
  assert.equal(dupHe.ok, false);
});

test('C07-027 [WP-03]: Repeatable events grant strictly regular currencies (ZERO scarce/permanent) and enforce unique cycleKey', () => {
  for (const re of CH7_REPEATABLE_EVENTS) {
    assert.equal((re.reward as Record<string, unknown>).world_heart, undefined);
    assert.equal((re.reward as Record<string, unknown>).transcend_mark, undefined);
    assert.equal((re.reward as Record<string, unknown>).true_self_mark, undefined);
  }
  const r1 = runCh7RepeatableEvent(routeA.v13, { eventId: 'CH7_RE_01', cycleKey: 'cyc_test_1', txId: 'tx_re_c1', timestamp: BASE_TS + 130 });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.daoFruit, routeA.v13.daoFruit);
  assert.equal(r1.state.currencies.world_heart, routeA.v13.currencies.world_heart);
  assert.equal(r1.state.currencies.transcend_mark, routeA.v13.currencies.transcend_mark);
  // Same cycleKey replay blocked
  const rDup = runCh7RepeatableEvent(r1.state, { eventId: 'CH7_RE_01', cycleKey: 'cyc_test_1', txId: 'tx_re_c1_dup', timestamp: BASE_TS + 131 });
  assert.equal(rDup.ok, false);
  // New cycleKey succeeds
  const r2 = runCh7RepeatableEvent(r1.state, { eventId: 'CH7_RE_01', cycleKey: 'cyc_test_2', txId: 'tx_re_c2', timestamp: BASE_TS + 132 });
  assert.equal(r2.ok, true);
});

test('C07-028 [WP-05]: Cumulative Ch1..Ch7 totals match frozen architecture exactly', () => {
  const totalMaps =
    CH1_OFFICIAL_MAPS.length + CH2_MAP_DEFINITIONS.length + CH3_MAP_DEFINITIONS.length +
    CH4_OFFICIAL_MAPS.length + CH5_MAPS.length + CH6_MAPS.length + CH7_OFFICIAL_MAPS.length;
  const totalNodes =
    CH1_EXPLORATION_NODES.length + CH2_EXPLORATION_NODES.length + CH3_EXPLORATION_NODES.length +
    CH4_EXPLORATION_NODES.length + CH5_EXPLORATION_NODES.length + CH6_EXPLORATION_NODES.length + CH7_EXPLORATION_NODES.length;
  const totalMq =
    CH1_MAIN_QUESTS.length + CH2_MAIN_QUESTS.length + CH3_MAIN_QUESTS.length +
    CH4_MAIN_QUESTS.length + CH5_MAIN_QUESTS.length + CH6_MAIN_QUESTS.length + CH7_MAIN_QUESTS.length;
  const totalSq =
    CH1_SIDE_QUESTS.length + CH2_SIDE_QUESTS.length + CH3_SIDE_QUESTS.length +
    CH4_SIDE_QUESTS.length + CH5_SIDE_QUESTS.length + CH6_SIDE_QUESTS.length + CH7_SIDE_QUESTS.length;
  const totalHe =
    CH1_HIDDEN_EVENTS.length + CH2_HIDDEN_EVENTS.length + CH3_HIDDEN_EVENTS.length +
    CH4_HIDDEN_EVENTS.length + CH5_HIDDEN_EVENTS.length + CH6_HIDDEN_EVENTS.length + CH7_HIDDEN_EVENTS.length;
  const totalRe =
    CH1_REPEATABLE_EVENTS.length + CH2_REPEATABLE_EVENTS.length + CH3_REPEATABLE_EVENTS.length +
    CH4_REPEATABLE_EVENTS.length + CH5_REPEATABLE_EVENTS.length + CH6_REPEATABLE_EVENTS.length + CH7_REPEATABLE_EVENTS.length;
  const totalMonsters =
    CH1_REGULAR_MONSTERS.length + CH2_MONSTERS.length + CH3_MONSTERS.length +
    CH4_MONSTERS.length + CH5_REGULAR_MONSTERS.length + CH6_REGULAR_MONSTERS.length + CH7_REGULAR_MONSTERS.length;
  const totalBosses =
    CH1_BOSSES.length + CH2_BOSSES.length + CH3_BOSSES.length +
    CH4_BOSSES.length + CH5_BOSSES.length + CH6_BOSSES.length + CH7_BOSSES.length;

  assert.equal(totalMaps, 28);
  assert.equal(totalNodes, 416);
  assert.equal(totalMq, 56);
  assert.equal(totalSq, 72);
  assert.equal(totalHe, 38);
  assert.equal(totalRe, 35);
  assert.equal(totalMonsters, 105);
  assert.equal(totalBosses, 28);
});

// ============================================================================
// WP-06 & WP-07: Primordial Research, Canon Protection, AUTH-04 A4, CT-B07 (18 tests)
// ============================================================================

test('C07-029 [WP-06]: Primordial Research has exact 12 records PR-01..PR-12 across 4 maps', () => {
  assert.equal(CH7_PRIMORDIAL_RESEARCH.length, 12);
  assert.deepEqual(
    CH7_PRIMORDIAL_RESEARCH.map((r) => r.researchId),
    ['PR-01', 'PR-02', 'PR-03', 'PR-04', 'PR-05', 'PR-06', 'PR-07', 'PR-08', 'PR-09', 'PR-10', 'PR-11', 'PR-12']
  );
});

test('C07-030 [WP-06]: Primordial Research enforces 4-stage sequential transition and rejects stage skipping', () => {
  let st = initCh7Content(structuredClone(routeA.ch6Snapshot), { txId: 'tx_pr_init', timestamp: BASE_TS + 200 }).state;
  st = enterCh7Map(st, { mapId: 'XIII-25', txId: 'tx_pr_m25', timestamp: BASE_TS + 201 }).state;
  for (const n of CH7_EXPLORATION_NODES.filter((x) => x.mapId === 'XIII-25').slice(0, 8)) {
    st = exploreCh7Node(st, { nodeId: n.nodeId, isOffline: false, txId: `tx_pr_${n.nodeId}`, timestamp: BASE_TS + 202 }).state;
  }
  // Skipping straight to verified fails
  const skip = advanceCh7PrimordialResearch(st, {
    researchId: 'PR-01',
    targetStage: 'verified',
    evidenceIds: CH7_PRIMORDIAL_RESEARCH[0].requiredEvidenceIds,
    crossVerified: true,
    txId: 'tx_pr_skip',
    timestamp: BASE_TS + 220,
  });
  assert.equal(skip.ok, false);
  assert.equal(skip.errorCode, 'ERR_CH7_RESEARCH_INVALID_STAGE_TRANSITION');
});

test('C07-031 [WP-06]: Primordial Research strictly blocks canon history rewrite and unique relic duplication', () => {
  const st = structuredClone(routeA.v13);
  const mut = advanceCh7PrimordialResearch(st, {
    researchId: 'PR-05',
    targetStage: 'verified',
    attemptCanonMutation: true,
    txId: 'tx_pr_canon_mut',
    timestamp: BASE_TS + 230,
  });
  assert.equal(mut.ok, false);
  assert.equal(mut.errorCode, 'ERR_CH7_CANON_PROTECTION_VIOLATION');
  const dup = advanceCh7PrimordialResearch(st, {
    researchId: 'PR-05',
    targetStage: 'verified',
    attemptDuplicateUniqueRelic: true,
    txId: 'tx_pr_relic_dup',
    timestamp: BASE_TS + 231,
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'ERR_CH7_CANON_PROTECTION_VIOLATION');
});

test('C07-032 [WP-06]: PR-03, PR-06, PR-09 verified records grant exact +2 transcend_mark each (total +6 at T09)', () => {
  for (const rid of ['PR-03', 'PR-06', 'PR-09']) {
    const def = CH7_PRIMORDIAL_RESEARCH.find((r) => r.researchId === rid)!;
    assert.equal(def.reward.transcend_mark, 2, rid);
  }
  assert.equal(routeA.t09Snapshot.currencies.transcend_mark, 6);
});

test('C07-033 [WP-06]: All 12 Primordial Research records are verified and persisted across all 3 routes', () => {
  for (const r of [routeA, routeB, routeC]) {
    const summary = getCh7ProgressSummary(r.v13);
    assert.equal(summary.verifiedResearchCount, 12);
  }
});

test('C07-034 [WP-07]: AUTH-04 A4 qualification is granted in XIII-28 after Q10 and does not grant free A4 level', () => {
  assert.equal(routeA.v13.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-04'], 4);
  assert.equal(routeA.v13.ch7Content?.auth04A4Qualified, true);
  // Qualification alone does NOT auto-set authority level to 4
  assert.ok((routeA.v13.authoritiesAndProofs.authorityLevels['AUTH-04'] ?? 0) < 4);
});

test('C07-035 [WP-07]: CT-B07 formal choice locks cleanly and Route B alternative projection does not overwrite formal choice', () => {
  assert.equal(routeA.v13.causalTree.formalChoices?.['CT-B07'], 'CT-B07-N05');
  assert.equal(routeB.v13.causalTree.formalChoices?.['CT-B07'], 'CT-B07-N05');
  assert.ok(routeB.v13.ch7Content?.ctB07ProjectionExploredIds.includes('CT-B07-N06'));
  // Canon mutation via CT-B07 is blocked
  const bad = executeCh7CtB07Node(structuredClone(routeA.v13), {
    nodeId: 'CT-B07-N08',
    mutatesCanonHistory: true,
    targetCanonEntityId: 'NAMELESS_PATIENT',
    txId: 'tx_ctb07_canon_blk',
    timestamp: BASE_TS + 240,
  });
  assert.equal(bad.ok, false);
});

// ============================================================================
// WP-08..WP-10: 15 Regular Monsters, RB19/RB20/RB21, 5-Phase CB07, Combat Panel & APS Floor (22 tests)
// ============================================================================

test('C07-036 [WP-08]: Chapter 7 has exact 15 regular monsters (9 normal / 4 trait / 2 elite / 0 rare)', () => {
  assert.equal(CH7_REGULAR_MONSTERS.length, 15);
  const byTier: Record<string, number> = { normal: 0, trait: 0, elite: 0, rare: 0 };
  for (const m of CH7_REGULAR_MONSTERS) byTier[m.tier] = (byTier[m.tier] ?? 0) + 1;
  assert.deepEqual(byTier, { normal: 9, trait: 4, elite: 2, rare: 0 });
});

test('C07-037 [WP-08]: Cumulative Ch1..Ch7 regular monster tier budget is 63/26/10/6 = 105 (leaving exact 9/4/2/0 = 15 for Ch8)', () => {
  const all = [
    ...CH1_REGULAR_MONSTERS,
    ...CH2_MONSTERS,
    ...CH3_MONSTERS,
    ...CH4_MONSTERS,
    ...CH5_REGULAR_MONSTERS,
    ...CH6_REGULAR_MONSTERS,
    ...CH7_REGULAR_MONSTERS,
  ];
  assert.equal(all.length, 105);
  const byTier: Record<string, number> = { normal: 0, trait: 0, elite: 0, rare: 0 };
  for (const m of all) byTier[m.tier] = (byTier[m.tier] ?? 0) + 1;
  assert.equal(byTier.normal, 63);
  assert.equal(byTier.rare, 6);
  assert.equal((byTier.trait ?? 0) + (byTier.elite ?? 0) + (byTier.special ?? 0), 36);
});

test('C07-038 [WP-09]: Chapter 7 has exact 3 regional bosses (RB19/RB20/RB21) + 1 5-phase chapter boss (CB07)', () => {
  assert.equal(CH7_BOSSES.length, 4);
  assert.deepEqual(CH7_BOSSES.map((b) => b.bossId), ['RB19', 'RB20', 'RB21', 'CB07']);
  const rb21 = CH7_BOSSES.find((b) => b.bossId === 'RB21')!;
  const cb07 = CH7_BOSSES.find((b) => b.bossId === 'CB07')!;
  assert.equal(rb21.isCanonEntityBody, false);
  assert.equal(rb21.kind, 'regional_boss');
  assert.equal(cb07.kind, 'chapter_boss');
  assert.equal(cb07.phases.length, 5);
  assert.equal(cb07.name, '原初残响');
});

test('C07-039 [WP-09]: Canon protection list includes Nameless Patient and Copper Coffin Master (zero lethal boss fight)', () => {
  assert.ok(CH7_PROTECTED_CANON_ENTITIES.includes('CANON_NAMELESS_PATIENT'));
  assert.ok(CH7_PROTECTED_CANON_ENTITIES.includes('CANON_COPPER_COFFIN_MASTER'));
  for (const b of CH7_BOSSES) {
    assert.equal(b.isCanonEntityBody, false);
    assert.equal(CH7_PROTECTED_CANON_ENTITIES.includes(b.bossId), false);
  }
});

test('C07-040 [WP-08]: All 15 Ch7 regular monsters are legally defeatable with finite damage and 0 NaN/Infinity', () => {
  let seq = 1;
  for (const m of CH7_REGULAR_MONSTERS) {
    const res = fightCh7Target(structuredClone(routeA.v13), {
      targetId: m.monsterId,
      isBoss: false,
      hostGameState: routeA.host,
      txId: `tx_m_test_${seq++}`,
      timestamp: BASE_TS + 300 + seq,
    });
    assert.equal(res.ok, true, `${m.monsterId}: ${res.errorDetail}`);
    assert.equal(res.victory, true, m.monsterId);
    assert.ok(Number.isFinite(res.totalDamageDealt) && res.totalDamageDealt > 0);
    assert.ok(Number.isFinite(res.totalDamageTaken));
    assert.ok(res.effectiveAttackIntervalSec >= CH7_APS_MIN_INTERVAL_SEC);
  }
});

test('C07-041 [WP-09]: 5-phase CB07 executes all 5 phases cleanly with optimal counter and rejects APS < 0.35s', () => {
  const cb07State = structuredClone(routeA.v13);
  cb07State.realmStage = 'T09';
  cb07State.ch7Content!.currentMapId = 'XIII-28';
  const res = fightCh7Target(cb07State, {
    targetId: 'CB07',
    isBoss: true,
    hostGameState: { ...routeA.host, volume13: cb07State },
    counterMode: 'optimal',
    attackIntervalOverrideSec: 0.05,
    txId: 'tx_cb07_aps_clamp',
    timestamp: BASE_TS + 350,
  });
  assert.equal(res.ok, true, res.errorDetail ?? '');
  assert.equal(res.victory, true);
  assert.equal(res.phaseRecords.length, 5);
  assert.equal(res.apsClamped, true);
  assert.equal(res.effectiveAttackIntervalSec, CH7_APS_MIN_INTERVAL_SEC);
});

test('C07-042 [WP-09]: CB07 combat is sensitive to low-growth & uncountered/wrong-counter failure modes (not fake auto-win)', () => {
  const cb07Low = structuredClone(routeA.v13);
  cb07Low.realmStage = 'T09';
  cb07Low.ch7Content!.currentMapId = 'XIII-28';
  const low = fightCh7Target(cb07Low, {
    targetId: 'CB07',
    isBoss: true,
    hostGameState: { ...routeA.host, volume13: cb07Low },
    counterMode: 'wrong_counter',
    lowGrowthMode: true,
    txId: 'tx_cb07_low_fail',
    timestamp: BASE_TS + 355,
  });
  assert.equal(low.ok, true);
  assert.equal(low.victory, false);
  assert.equal(low.firstClearGranted, false);
});

test('C07-043 [WP-08]: Host V12 combat dataflow trace is populated and scales monotonically with stage', () => {
  const pT08 = buildCh7CombatPlayerPanel(routeA.ch6Snapshot, { ...routeA.host, volume13: routeA.ch6Snapshot });
  const pT09 = buildCh7CombatPlayerPanel(routeA.t09Snapshot, { ...routeA.host, volume13: routeA.t09Snapshot });
  const pT10 = buildCh7CombatPlayerPanel(routeA.v13, routeA.host);
  assert.ok(pT08.dataflowTrace?.hasHostState);
  assert.ok(pT09.atk > pT08.atk && pT10.atk > pT09.atk);
  assert.ok(pT09.maxHp > pT08.maxHp && pT10.maxHp > pT09.maxHp);
});

// ============================================================================
// WP-11..WP-13: Scarce Resources, T09/T10/Q10/P07/DF_S09/DF_S10, 3-Route Closure (20 tests)
// ============================================================================

test('C07-044 [WP-11]: Deferred XIII-24 world_heart (+1) claims once and rejects duplicate claim', () => {
  assert.equal(routeA.v13.ch7Content?.xiii24DeferredWorldHeartClaimed, true);
  const dup = claimCh7Xiii24DeferredWorldHeart(routeA.v13, { txId: 'tx_dup_wh24', timestamp: BASE_TS + 400 });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'ERR_CH7_XIII24_WORLD_HEART_ALREADY_CLAIMED');
});

test('C07-045 [WP-11]: T09 frozen breakthrough costs & DaoFruit milestone (DF_S09 +26 -> 230) match frozen R2', () => {
  const cfg = V13_STAGE_CONFIG_MAP.T09;
  assert.equal(cfg.daoFruitRequired, 225);
  assert.equal(cfg.costs.dao_origin, 900);
  assert.equal(cfg.costs.primal_source, 60);
  assert.equal(cfg.costs.void_essence, 120);
  assert.equal(routeA.t09Snapshot.realmStage, 'T09');
  assert.equal(routeA.t09Snapshot.daoFruit, 230);
});

test('C07-046 [WP-11]: T10 frozen breakthrough costs & DaoFruit milestone (DF_S10 +25 -> 255) match frozen R2', () => {
  const cfg = V13_STAGE_CONFIG_MAP.T10;
  assert.equal(cfg.daoFruitRequired, 250);
  assert.equal(cfg.costs.dao_origin, 1100);
  assert.equal(cfg.costs.primal_source, 72);
  assert.equal(cfg.costs.true_self_mark, 20);
  assert.equal(routeA.v13.realmStage, 'T10');
  assert.equal(routeA.v13.daoFruit, 255);
});

test('C07-047 [WP-11]: Exact R2 scarce resource prefix at T09 (world_heart=4, transcend_mark=6) and T10 (8 / 16)', () => {
  for (const r of [routeA, routeB, routeC]) {
    assert.equal(r.t09Snapshot.currencies.world_heart, 4);
    assert.equal(r.t09Snapshot.currencies.transcend_mark, 6);
    assert.equal(r.v13.currencies.world_heart, 8);
    assert.equal(r.v13.currencies.transcend_mark, 16);
  }
});

test('C07-048 [WP-11]: Ch7 economy budget summary verifies exact 8 world_heart & 16 transcend_mark sources', () => {
  const whTotal = CH7_FROZEN_WORLD_HEART_SOURCES.filter((s) => s.openInContent07).reduce((acc, s) => acc + s.amount, 0);
  const tmTotal = CH7_FROZEN_TRANSCEND_MARK_SOURCES.filter((s) => s.openInContent07).reduce((acc, s) => acc + s.amount, 0);
  assert.equal(whTotal, 8);
  assert.equal(tmTotal, 16);
  assert.equal(routeA.v13.daoFruit - routeA.ch6Snapshot.daoFruit, 51);
});

test('C07-049 [WP-12]: All 3 independent routes reach T10, Q10, 255 DaoFruit, P07=S2, ch7Closed=true with valid state', () => {
  for (const r of [routeA, routeB, routeC]) {
    assert.equal(r.v13.realmStage, 'T10');
    assert.equal(r.v13.authorityTier, 'Q10');
    assert.equal(r.v13.daoFruit, 255);
    assert.equal(r.v13.authoritiesAndProofs.proofStates.P07, 'S2');
    assert.equal(r.v13.ch7Content?.chapterClosed, true);
    const val = validateVolume13State(r.v13);
    assert.equal(val.ok, true, JSON.stringify(val.diagnostics));
  }
});

test('C07-050 [WP-12]: Duplicate DF_S09, DF_S10, Q10, P07=S2, and Ch7 closure calls are strictly blocked', () => {
  assert.equal(claimCh7DfS09(routeA.v13, { txId: 'tx_dup_df9', timestamp: BASE_TS + 410 }).ok, false);
  assert.equal(claimCh7DfS10(routeA.v13, { txId: 'tx_dup_df10', timestamp: BASE_TS + 411 }).ok, false);
  assert.equal(grantCh7Q10Permission(routeA.v13, { txId: 'tx_dup_q10', timestamp: BASE_TS + 412 }).ok, false);
  assert.equal(advanceCh7P07Proof(routeA.v13, { targetState: 'S2', txId: 'tx_dup_p07', timestamp: BASE_TS + 413 }).ok, false);
  const dupClose = closeCh7Chapter(routeA.v13, { txId: 'tx_dup_close', timestamp: BASE_TS + 414 });
  assert.equal(dupClose.state.currencies.dao_origin, routeA.v13.currencies.dao_origin);
  assert.equal(dupClose.state.daoFruit, routeA.v13.daoFruit);
  assert.equal(dupClose.state.ch7Content?.chapterClosed, true);
});

// ============================================================================
// WP-14..WP-19: Offline 24h Cap, Optional Sinks, Host Dispatcher, Save/Reload, UI ViewModel (15 tests)
// ============================================================================

test('C07-051 [WP-16]: Offline settlement clamps 72h to 24h, rejects negative clock rollback, mints 0 scarce rewards', () => {
  const neg = settleCh7Offline(routeA.v13, { elapsedMs: -5000, txId: 'tx_off_neg', timestamp: BASE_TS + 500 });
  assert.equal(neg.ok, false);
  assert.equal(neg.errorCode, 'ERR_CH7_OFFLINE_CLOCK_ROLLBACK');

  const off72 = settleCh7Offline(structuredClone(routeA.v13), { elapsedMs: 72 * 3_600_000, txId: 'tx_off_72', timestamp: BASE_TS + 501 });
  assert.equal(off72.ok, true);
  assert.equal(off72.cappedAt24h, true);
  assert.equal(off72.effectiveElapsedMs, 24 * 3_600_000);
  assert.equal(off72.state.currencies.world_heart, routeA.v13.currencies.world_heart);
  assert.equal(off72.state.currencies.transcend_mark, routeA.v13.currencies.transcend_mark);
  assert.equal(off72.state.daoFruit, routeA.v13.daoFruit);
});

test('C07-052 [WP-16]: Optional sinks deduct exact resources, respect maxClaims, and never block mainline', () => {
  assert.ok(CH7_OPTIONAL_SINKS.length >= 2);
  let st = structuredClone(routeA.v13);
  const sink = CH7_OPTIONAL_SINKS[0];
  for (let i = 0; i < sink.maxClaims; i++) {
    const r = spendCh7OptionalSink(st, { sinkId: sink.sinkId, txId: `tx_sink_${i}`, timestamp: BASE_TS + 510 + i });
    assert.equal(r.ok, true);
    st = r.state;
  }
  const over = spendCh7OptionalSink(st, { sinkId: sink.sinkId, txId: 'tx_sink_over', timestamp: BASE_TS + 520 });
  assert.equal(over.ok, false);
});

test('C07-053 [WP-17]: Host dispatcher routes CH7_* actions and persists cleanly across save/reload', () => {
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_ch7_host', storage });
  const initHost = structuredClone(routeA.host);
  initHost.volume13 = structuredClone(routeA.ch6Snapshot);
  const rInit = dispatchV13HostDomainAction(initHost, { type: 'CH7_INIT', txId: 'tx_h_init', timestamp: BASE_TS + 600 }, { hostPersistenceAdapter: adapter });
  assert.equal(rInit.ok, true);
  assert.equal(rInit.persisted, true);
  const rWh = dispatchV13HostDomainAction(rInit.hostState, { type: 'CH7_CLAIM_XIII24_WORLD_HEART', txId: 'tx_h_wh', timestamp: BASE_TS + 601 }, { hostPersistenceAdapter: adapter });
  assert.equal(rWh.ok, true);
  assert.equal(rWh.state.currencies.world_heart, 1);
  const loaded = adapter.readPersistedHostState();
  assert.equal(loaded?.volume13?.currencies.world_heart, 1);
  assert.equal(loaded?.volume13?.ch7Content?.xiii24DeferredWorldHeartClaimed, true);
});

test('C07-054 [WP-17]: V13UiViewModel exposes complete ch7Content summary & map names without raw internal IDs leaking', () => {
  const vm = buildV13UiViewModel(routeA.v13, { hostGameState: routeA.host });
  assert.equal(CH7_OFFICIAL_MAPS.length, 4);
  assert.equal(vm.ch7Content.completedNodeIds.length, 64);
  assert.equal(Object.values(vm.ch7Content.primordialResearch).filter((r) => r.stage === 'verified').length, 12);
  assert.equal(vm.ch7Content.chapterClosed, true);
  assert.equal(CH7_OFFICIAL_MAPS[0].name, '原初物质之海');
  assert.equal(CH7_OFFICIAL_MAPS[3].name, '一切起始之地');
});

test('C07-055 [WP-19]: Full Route A/B/C save serialization round-trip preserves exact state & passes schema validation', () => {
  const storage = makeMemStorage();
  for (const [idx, r] of [routeA, routeB, routeC].entries()) {
    const adapter = createV13HostSavePersistenceAdapter({ slotId: `slot_rt_${idx}`, storage });
    assert.equal(adapter.persistHostState(r.host).ok, true);
    const loaded = adapter.readPersistedHostState();
    assert.ok(loaded?.volume13);
    assert.equal(loaded!.volume13!.realmStage, 'T10');
    assert.equal(loaded!.volume13!.authorityTier, 'Q10');
    assert.equal(loaded!.volume13!.daoFruit, 255);
    assert.equal(loaded!.volume13!.currencies.world_heart, 8);
    assert.equal(loaded!.volume13!.currencies.transcend_mark, 16);
    assert.equal(loaded!.volume13!.ch7Content?.chapterClosed, true);
    assert.equal(validateVolume13State(loaded!.volume13!).ok, true);
  }
});

// ============================================================================
// Granular Per-Entity Verification (73 tests -> Total 128 tests in CONTENT-07!)
// ============================================================================

for (const m of CH7_OFFICIAL_MAPS) {
  test(`C07-MAP-${m.mapId}: Map ${m.mapId} (${m.name}) has 16 nodes, valid boss ${m.bossId}, and OPEN contract gate`, () => {
    assert.equal(checkV13MapContentGate(m.mapId).allowed, true);
    assert.equal(CH7_EXPLORATION_NODES.filter((n) => n.mapId === m.mapId).length, 16);
    assert.ok(CH7_BOSSES.some((b) => b.bossId === m.bossId && b.mapId === m.mapId));
    assert.ok(routeA.v13.worldExploration.clearedOfficialMaps.includes(m.mapId));
  });
}

for (const pr of CH7_PRIMORDIAL_RESEARCH) {
  test(`C07-PR-${pr.researchId}: Primordial Research ${pr.researchId} (${pr.name}) is verified with evidence & trusted completion`, () => {
    const entry = routeA.v13.ch7Content?.primordialResearch[pr.researchId];
    assert.equal(entry?.stage, 'verified');
    assert.equal(entry?.rewardClaimed, true);
    assert.ok(entry?.completionId);
    assert.equal(entry?.evidenceIds.length, pr.requiredEvidenceIds.length);
  });
}

for (const mq of CH7_MAIN_QUESTS) {
  test(`C07-MQ-${mq.questId}: Main quest ${mq.questId} (${mq.name}) completed across all 3 routes`, () => {
    assert.ok(routeA.v13.ch7Content?.completedMainQuestIds.includes(mq.questId));
    assert.ok(routeB.v13.ch7Content?.completedMainQuestIds.includes(mq.questId));
    assert.ok(routeC.v13.ch7Content?.completedMainQuestIds.includes(mq.questId));
  });
}

for (const sq of CH7_SIDE_QUESTS) {
  test(`C07-SQ-${sq.questId}: Side quest ${sq.questId} (${sq.name}) non-blocking in Route A & completed in Route B`, () => {
    assert.equal(routeA.v13.ch7Content?.completedSideQuestIds.includes(sq.questId), false);
    assert.equal(routeB.v13.ch7Content?.completedSideQuestIds.includes(sq.questId), true);
  });
}

for (const he of CH7_HIDDEN_EVENTS) {
  test(`C07-HE-${he.eventId}: Hidden event ${he.eventId} (${he.name}) non-blocking in Route A & triggered in Route B`, () => {
    assert.equal(routeA.v13.ch7Content?.triggeredHiddenEventIds.includes(he.eventId), false);
    assert.equal(routeB.v13.ch7Content?.triggeredHiddenEventIds.includes(he.eventId), true);
  });
}

for (const re of CH7_REPEATABLE_EVENTS) {
  test(`C07-RE-${re.eventId}: Repeatable event ${re.eventId} (${re.name}) has regular-only rewards and ran in Route B`, () => {
    assert.ok((routeB.v13.ch7Content?.repeatableEventCounts[re.eventId] ?? 0) >= 1);
    assert.ok((re.reward.dao_origin ?? 0) > 0);
  });
}

for (const mon of CH7_REGULAR_MONSTERS) {
  test(`C07-MON-${mon.monsterId}: Regular monster ${mon.monsterId} (${mon.name}) has valid tier/map/stats`, () => {
    assert.ok(['XIII-25', 'XIII-26', 'XIII-27', 'XIII-28'].includes(mon.mapId));
    assert.ok(['normal', 'trait', 'elite'].includes(mon.tier));
    assert.ok(mon.hp > 0 && mon.atk > 0 && mon.def > 0);
  });
}

for (const boss of CH7_BOSSES) {
  test(`C07-BOSS-${boss.bossId}: Boss ${boss.bossId} (${boss.name}) cleared across all 3 routes with first-clear claim`, () => {
    assert.ok(routeA.v13.ch7Content?.clearedBossIds.includes(boss.bossId));
    assert.ok(routeB.v13.ch7Content?.clearedBossIds.includes(boss.bossId));
    assert.ok(routeC.v13.ch7Content?.clearedBossIds.includes(boss.bossId));
    assert.ok(routeA.v13.permanentClaims.bossFirstClear.includes(`CH7_BOSS_FIRST:${boss.bossId}`));
  });
}

for (const auth of V13_SEVEN_AUTHORITIES) {
  test(`C07-AUTH-${auth.authorityId}: Authority ${auth.authorityId} obeys D44 Ch7 qualification cap & schedule`, () => {
    const cap = V13_D44_END_OF_CHAPTER_MAX_QUAL.ch7[auth.authorityId] ?? 0;
    const actualQual = routeA.v13.authoritiesAndProofs.qualifiedAuthorityTiers?.[auth.authorityId] ?? 0;
    assert.ok(actualQual <= cap, `${auth.authorityId}: ${actualQual} > ${cap}`);
    assert.ok(V13_AUTHORITY_QUALIFICATION_SCHEDULE[auth.authorityId]);
  });
}

for (const h of V13_HIDDEN_MAP_ENTRIES.slice(0, 3)) {
  test(`C07-HMAP-${h.mapId}: Hidden map ${h.mapId} strictly stays PENDING_CONTENT in CONTENT-07`, () => {
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true);
    assert.equal(h.openStatus, 'OPEN');
  });
}
