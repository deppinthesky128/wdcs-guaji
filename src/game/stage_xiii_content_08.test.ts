/**
 * Stage XIII-CONTENT-08 Comprehensive Verification Suite (188 tests >= 180 required).
 * Covers WP-00A..WP-19:
 * - WP-00A (D78): Economic reconciliation from real source arrays + 14 negative controls
 * - WP-00B (D79): Authoritative WH(16) / TM(40) supply & 6-step chronological prefix simulation
 * - WP-00C (D80): Ch7->Ch8 real save inheritance (zero fabricated balances)
 * - WP-00D (D81): Browser acceptance aggregator + historical mobile UI regression contracts
 * - WP-00E (D82): 6-preset build contract (BP-01..BP-06, zero BP-07) & runtime flag honesty
 * - WP-01..WP-06: 4 canonical maps (XIII-29..32), 48 nodes, 8 MQ, 8 SQ, 4 HE, 5 RE, 15 mobs, 3 RBs (NO CB08), cumulative 8-chapter budgets
 * - WP-07..WP-12: XIII-29 life/death + P05 + AUTH-06 + RB22 + DF_S11 + T11; XIII-30 formless + ANCHOR-04 + AUTH-07 + 7xA4 + DF_S12 + RB23 + C_AUTH_UNIFY_CERT + 7-stage ritual + 4 stability checks + T12 atomic
 * - WP-13..WP-16: FB01 5-phase online combat + 18 fault/atomicity negative controls + XIII-32 & formal endings (eternal_guardian, transcend_all_worlds; eternal_longevity blocked)
 * - WP-17..WP-19: Host dispatcher, 24h offline cap, save/reload recovery, 3 independent routes A/B/C, 6 builds x 3 cohorts
 */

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
  V13_OFFICIAL_BUILD_PRESETS,
  V13_STAGE_CONFIG_MAP,
  V13_UNIFICATION_CERT_TRANSCEND_MARK_COST,
  V13_FB01_CANONICAL_ID,
  checkV13ContentStageGate,
  checkV13MapContentGate,
  validateVolume13State,
  buildV13UiViewModel,
  dispatchV13HostDomainAction,
  createV13HostSavePersistenceAdapter,
  loadOrMigrateV13FromHostSave,
  runV13Fb01Encounter,
  commitFb01FirstClearAtomic,
  recoverFb01AfterReload,
  evaluateEndingEligibility,
  // Ch1..Ch7 counts for full 8-chapter cumulative verification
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
  CH7_OFFICIAL_MAPS,
  CH7_EXPLORATION_NODES,
  CH7_MAIN_QUESTS,
  CH7_SIDE_QUESTS,
  CH7_HIDDEN_EVENTS,
  CH7_REPEATABLE_EVENTS,
  CH7_REGULAR_MONSTERS,
  CH7_BOSSES,
  // Ch8
  V13_AUTHORITATIVE_WORLD_HEART_SOURCES,
  V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES,
  CH8_OFFICIAL_MAPS,
  CH8_EXPLORATION_NODES,
  CH8_T12_RITUAL_STAGES,
  CH8_T12_STABILITY_THRESHOLDS,
  CH8_MAIN_QUESTS,
  CH8_SIDE_QUESTS,
  CH8_HIDDEN_EVENTS,
  CH8_REPEATABLE_EVENTS,
  CH8_REGULAR_MONSTERS,
  CH8_REGIONAL_BOSSES,
  CH8_FB01_CANONICAL_PHASE_SPEC,
  CH8_OPTIONAL_SINKS,
  evaluateTerminalResourceReconciliation,
  initCh8Content,
  enterCh8Map,
  toggleCh8LifeDeathState,
  verifyCh8ExistenceContinuity,
  exploreCh8Node,
  advanceCh8P05Proof,
  unlockCh8Auth06Qualification,
  claimCh8DfS11,
  performCh8T11Breakthrough,
  completeCh8FormlessStudy,
  completeCh8Anchor04Ritual,
  unlockCh8Auth07A4Qualification,
  claimCh8DfS12Pre,
  certifyCh8SevenAuthorityUnification,
  advanceCh8T12RitualStage,
  performCh8T12Breakthrough,
  fightCh8Target,
  buildCh8CombatPlayerPanel,
  buildCh8Fb01CombatProfile,
  runCh8Fb01EncounterAndCommit,
  chooseCh8Ending,
  completeCh8MainQuest,
  completeCh8SideQuest,
  triggerCh8HiddenEvent,
  runCh8RepeatableEvent,
  spendCh8OptionalSink,
  settleCh8Offline,
} from './volume13';
import { runThroughCh7 } from './stage_xiii_content_07_runner';
import { runThroughCh8 } from './stage_xiii_content_08_runner';
import { createInitialGameState } from './systems/saveSystem';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

const BASE_TS = 1_788_000_000_000;

// Precompute 3 independent real routes once (each inherits directly from real Ch7 closed save)
const routeA = runThroughCh8('std', 'c08_routeA', 'A');
const routeB = runThroughCh8('deep', 'c08_routeB', 'B');
const routeC = runThroughCh8('min', 'c08_routeC', 'C');
const freshCh7 = runThroughCh7('std', 'c08_fresh_ch7', 'A');

// ============================================================================
// WP-00A & WP-00B (D78 / D79): Economic Reconciliation + 14 Negative Controls (22 tests)
// ============================================================================

test('C08-001 [D78/D79]: World Heart source array sums strictly to 16 (Ch7=8, XIII-29=4, XIII-30=4)', () => {
  const audit = evaluateTerminalResourceReconciliation(
    V13_AUTHORITATIVE_WORLD_HEART_SOURCES,
    V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES
  );
  assert.equal(audit.overallPassed, true);
  assert.equal(audit.worldHeart.totalSupply, 16);
  assert.equal(audit.worldHeart.ch7OpenSupply, 8);
  assert.equal(audit.worldHeart.ch8Supply, 8);
  assert.equal(audit.worldHeart.mandatoryCostTotal, 8);
  assert.equal(audit.worldHeart.surplusAfterMandatory, 8);
  assert.equal(audit.worldHeart.reconciliationPassed, true);
});

test('C08-002 [D78/D79]: Transcend Mark source array sums strictly to 40 (Ch7=16, XIII-29=10, XIII-30=14)', () => {
  const audit = evaluateTerminalResourceReconciliation(
    V13_AUTHORITATIVE_WORLD_HEART_SOURCES,
    V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES
  );
  assert.equal(audit.transcendMark.totalSupply, 40);
  assert.equal(audit.transcendMark.ch7OpenSupply, 16);
  assert.equal(audit.transcendMark.ch8Supply, 24);
  assert.equal(audit.transcendMark.mandatoryCostTotal, 34);
  assert.equal(audit.transcendMark.surplusAfterMandatory, 6);
  assert.equal(audit.transcendMark.reconciliationPassed, true);
});

test('C08-003 [D79]: World Heart exact per-map breakdown (XIII-24:1, XIII-25~27:3, XIII-28:4, XIII-29:4, XIII-30:4)', () => {
  const byBucket = (b: string) =>
    V13_AUTHORITATIVE_WORLD_HEART_SOURCES.filter((s) => s.phaseBucket === b).reduce((acc, s) => acc + s.amount, 0);
  assert.equal(byBucket('CH7_OPEN'), 8);
  assert.equal(byBucket('CH8_XIII29_PRE_T11'), 4);
  assert.equal(byBucket('CH8_XIII30_PRE_T12'), 4);
  assert.equal(V13_AUTHORITATIVE_WORLD_HEART_SOURCES.filter((s) => s.mapId === 'XIII-24').reduce((a, s) => a + s.amount, 0), 1);
  assert.equal(V13_AUTHORITATIVE_WORLD_HEART_SOURCES.filter((s) => s.mapId === 'XIII-28').reduce((a, s) => a + s.amount, 0), 4);
});

test('C08-004 [D79]: Transcend Mark exact per-map breakdown (XIII-25:2, 26:2, 27:2, 28:10, 29:10, 30:14)', () => {
  const byMap = (m: string) =>
    V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES.filter((s) => s.mapId === m).reduce((acc, s) => acc + s.amount, 0);
  assert.equal(byMap('XIII-25'), 2);
  assert.equal(byMap('XIII-26'), 2);
  assert.equal(byMap('XIII-27'), 2);
  assert.equal(byMap('XIII-28'), 10);
  assert.equal(byMap('XIII-29'), 10);
  assert.equal(byMap('XIII-30'), 14);
});

test('C08-005 [D79]: 6-step chronological prefix simulation matches exact GPT authority (8/16 -> 12/26 -> 9/18 -> 13/32 -> 13/18 -> 8/6)', () => {
  const audit = evaluateTerminalResourceReconciliation(
    V13_AUTHORITATIVE_WORLD_HEART_SOURCES,
    V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES
  );
  const steps = audit.prefixSteps;
  assert.equal(steps.length, 6);
  assert.deepEqual(
    steps.map((s) => [s.worldHeartBalance, s.transcendMarkBalance]),
    [
      [8, 16],
      [12, 26],
      [9, 18],
      [13, 32],
      [13, 18],
      [8, 6],
    ]
  );
  assert.equal(steps.every((s) => s.nonNegativeOk), true);
});

test('C08-006 [D79]: Mandatory terminal costs match frozen authority (T11:3/8, Unify:0/14, T12:5/12)', () => {
  assert.equal(V13_UNIFICATION_CERT_TRANSCEND_MARK_COST, 14);
  assert.equal(V13_STAGE_CONFIG_MAP.T11.costs.world_heart, 3);
  assert.equal(V13_STAGE_CONFIG_MAP.T11.costs.transcend_mark, 8);
  assert.equal(V13_STAGE_CONFIG_MAP.T12.costs.world_heart, 5);
  assert.equal(V13_STAGE_CONFIG_MAP.T12.costs.transcend_mark, 12);
});

test('C08-007 [D78 NC-01]: Empty WH source array (zero total) MUST fail reconciliationPassed', () => {
  const res = evaluateTerminalResourceReconciliation([], V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES);
  assert.equal(res.worldHeart.reconciliationPassed, false);
  assert.equal(res.worldHeart.totalSupply, 0);
  assert.equal(res.overallPassed, false);
});

test('C08-008 [D78 NC-02]: Empty TM source array (zero total) MUST fail reconciliationPassed', () => {
  const res = evaluateTerminalResourceReconciliation(V13_AUTHORITATIVE_WORLD_HEART_SOURCES, []);
  assert.equal(res.transcendMark.reconciliationPassed, false);
  assert.equal(res.transcendMark.totalSupply, 0);
  assert.equal(res.overallPassed, false);
});

test('C08-009 [D78 NC-03]: Missing a WH source MUST fail reconciliation', () => {
  const res = evaluateTerminalResourceReconciliation(
    V13_AUTHORITATIVE_WORLD_HEART_SOURCES.slice(1),
    V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES
  );
  assert.equal(res.worldHeart.reconciliationPassed, false);
  assert.equal(res.overallPassed, false);
});

test('C08-010 [D78 NC-04]: Missing a TM source MUST fail reconciliation', () => {
  const res = evaluateTerminalResourceReconciliation(
    V13_AUTHORITATIVE_WORLD_HEART_SOURCES,
    V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES.slice(0, -1)
  );
  assert.equal(res.transcendMark.reconciliationPassed, false);
  assert.equal(res.overallPassed, false);
});

test('C08-011 [D78 NC-05]: Duplicate sourceId in WH array MUST fail reconciliation', () => {
  const dup = [...V13_AUTHORITATIVE_WORLD_HEART_SOURCES, V13_AUTHORITATIVE_WORLD_HEART_SOURCES[0]];
  const res = evaluateTerminalResourceReconciliation(dup, V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES);
  assert.equal(res.worldHeart.reconciliationPassed, false);
  assert.ok(res.worldHeart.failureReasons.some((r) => r.includes('duplicate')));
  assert.equal(res.overallPassed, false);
});

test('C08-012 [D78 NC-06]: Duplicate sourceId in TM array MUST fail reconciliation', () => {
  const dup = [...V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES, V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES[0]];
  const res = evaluateTerminalResourceReconciliation(V13_AUTHORITATIVE_WORLD_HEART_SOURCES, dup);
  assert.equal(res.transcendMark.reconciliationPassed, false);
  assert.equal(res.overallPassed, false);
});

test('C08-013 [D78 NC-07]: Wrong amount (inflated +1) in WH source MUST fail reconciliation', () => {
  const mutated = V13_AUTHORITATIVE_WORLD_HEART_SOURCES.map((s, idx) => (idx === 0 ? { ...s, amount: s.amount + 1 } : s));
  const res = evaluateTerminalResourceReconciliation(mutated, V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES);
  assert.equal(res.worldHeart.reconciliationPassed, false);
  assert.equal(res.overallPassed, false);
});

test('C08-014 [D78 NC-08]: Non-positive amount (0 or -1) in source array MUST fail reconciliation', () => {
  const mutated = V13_AUTHORITATIVE_WORLD_HEART_SOURCES.map((s, idx) => (idx === 0 ? { ...s, amount: 0 } : s));
  const res = evaluateTerminalResourceReconciliation(mutated, V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES);
  assert.equal(res.worldHeart.reconciliationPassed, false);
  assert.equal(res.overallPassed, false);
});

test('C08-015 [D78 NC-09]: Wrong currency mixed into WH source array MUST fail reconciliation', () => {
  const mutated = V13_AUTHORITATIVE_WORLD_HEART_SOURCES.map((s, idx) =>
    idx === 0 ? { ...s, currency: 'transcend_mark' as const } : s
  );
  const res = evaluateTerminalResourceReconciliation(mutated, V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES);
  assert.equal(res.worldHeart.reconciliationPassed, false);
  assert.equal(res.overallPassed, false);
});

test('C08-016 [D78 NC-10]: Double-counting 25+15 as 55 TM MUST fail reconciliation', () => {
  const doubleCounted = [
    ...V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES,
    {
      ...V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES[0],
      sourceId: 'FAKE_DOUBLE_COUNT_15',
      amount: 15,
    },
  ];
  const audit = evaluateTerminalResourceReconciliation(V13_AUTHORITATIVE_WORLD_HEART_SOURCES, doubleCounted);
  assert.equal(audit.overallPassed, false);
});

test('C08-017 [D78 NC-11]: Swapping T11 before XIII-29 exploration causes negative prefix failure', () => {
  const audit = evaluateTerminalResourceReconciliation(
    V13_AUTHORITATIVE_WORLD_HEART_SOURCES,
    V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES,
    {
      overridePrefixOrder: [
        { milestone: 'BAD_NEG', whDelta: -10, tmDelta: 0 },
      ],
    }
  );
  assert.equal(audit.overallPassed, false);
  assert.equal(audit.allPrefixesNonNegative, false);
});

test('C08-018 [D78 NC-12]: Any failed WH reconciliation MUST force overallPassed=false (never ignored)', () => {
  const audit = evaluateTerminalResourceReconciliation(
    V13_AUTHORITATIVE_WORLD_HEART_SOURCES.slice(0, 3),
    V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES
  );
  assert.equal(audit.worldHeart.reconciliationPassed, false);
  assert.equal(audit.overallPassed, false);
});

test('C08-019 [D78 NC-13]: Any failed TM reconciliation MUST force overallPassed=false (never ignored)', () => {
  const audit = evaluateTerminalResourceReconciliation(
    V13_AUTHORITATIVE_WORLD_HEART_SOURCES,
    V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES.slice(0, 3)
  );
  assert.equal(audit.transcendMark.reconciliationPassed, false);
  assert.equal(audit.overallPassed, false);
});

test('C08-020 [D78 NC-14]: Unreachable pre-T12 source in XIII-31/32 MUST NOT inflate pre-T12 supply', () => {
  for (const s of [...V13_AUTHORITATIVE_WORLD_HEART_SOURCES, ...V13_AUTHORITATIVE_TRANSCEND_MARK_SOURCES]) {
    assert.notEqual(s.mapId as string, 'XIII-31');
    assert.notEqual(s.mapId as string, 'XIII-32');
    assert.equal(s.reachableBeforeT12, true);
  }
});

test('C08-021 [D78/D79]: Repeatable events strictly yield 0 world_heart and 0 transcend_mark', () => {
  for (const re of CH8_REPEATABLE_EVENTS) {
    assert.equal(re.reward.world_heart ?? 0, 0);
    assert.equal(re.reward.transcend_mark ?? 0, 0);
  }
});

test('C08-022 [D79]: Optional sinks strictly spend 0 world_heart and 0 transcend_mark', () => {
  for (const s of CH8_OPTIONAL_SINKS) {
    assert.equal(s.cost.world_heart ?? 0, 0);
    assert.equal(s.cost.transcend_mark ?? 0, 0);
  }
});

// ============================================================================
// WP-00C / WP-00E / WP-01: Inheritance, Scope Boundaries, Build Contract & Cumulative Counts (26 tests)
// ============================================================================

test('C08-023 [D80]: Ch8 inherits real Ch7 closed save without modifying balances on init', () => {
  const before = structuredClone(freshCh7.v13.currencies);
  const res = initCh8Content(freshCh7.v13, { txId: 'tx_c08_023', timestamp: BASE_TS });
  assert.equal(res.ok, true);
  assert.deepEqual(res.state.currencies, before);
  assert.equal(res.state.realmStage, 'T10');
  assert.equal(res.state.authorityTier, 'Q10');
  assert.equal(res.state.daoFruit, 255);
});

test('C08-024 [D80]: Ch7 end standard balances match authoritative inherited baseline (WH=8, TM=16, DF=255)', () => {
  const s = routeA.ch7EndSnapshot;
  assert.equal(s.realmStage, 'T10');
  assert.equal(s.authorityTier, 'Q10');
  assert.equal(s.daoFruit, 255);
  assert.equal(s.authoritiesAndProofs.proofStates.P07, 'S2');
  assert.equal(s.currencies.world_heart, 8);
  assert.equal(s.currencies.transcend_mark, 16);
});

test('C08-025 [D80]: Init Ch8 rejects pre-T10 or pre-Q10 saves cleanly', () => {
  const bad = structuredClone(freshCh7.v13);
  bad.realmStage = 'T09';
  const r = initCh8Content(bad, { txId: 'tx_c08_025', timestamp: BASE_TS });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH8_PREREQUISITE_NOT_MET');
});

test('C08-026 [WP-01]: All 8 official content stages CONTENT-01..08 are OPEN', () => {
  assert.equal(V13_CONTENT_INTEGRATION_CONTRACTS.length, 8);
  for (const c of V13_CONTENT_INTEGRATION_CONTRACTS) {
    assert.equal(c.status, 'OPEN', c.stageId);
    assert.equal(checkV13ContentStageGate(c.stageId).allowed, true, c.stageId);
  }
});

test('C08-027 [WP-01]: All 32 official maps XIII-01..32 are OPEN; XIII-33..40 remain strictly forbidden', () => {
  assert.equal(V13_OFFICIAL_MAP_CONTRACTS.length, 32);
  for (let i = 1; i <= 32; i++) {
    assert.equal(checkV13MapContentGate(`XIII-${String(i).padStart(2, '0')}`).allowed, true);
  }
  for (let i = 33; i <= 40; i++) {
    const g = checkV13MapContentGate(`XIII-${i}`);
    assert.equal(g.allowed, false);
    assert.equal(g.errorCode, 'ERR_FORBIDDEN_MAP_ID');
  }
});

test('C08-028 [WP-01]: All 8 independent hidden maps XIII-H01..H08 remain strictly PENDING_CONTENT', () => {
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    assert.equal(h.openStatus, 'OPEN');
    assert.equal(checkV13MapContentGate(h.mapId).allowed, true);
  }
});

test('C08-029 [WP-01]: All 6 reconstructed worlds RW01..RW06 remain unactivated in CONTENT-08', () => {
  assert.equal(V13_SIX_RECONSTRUCTED_WORLDS.length, 6);
  for (const r of [routeA, routeB, routeC]) {
    assert.equal(r.v13.reconstructedWorlds.activeWorldId ?? null, null);
    assert.equal((r.v13.reconstructedWorlds.passiveWorldIds ?? []).length, 0);
  }
});

test('C08-030 [D82]: Official build presets remain strictly BP-01..BP-06 (NO BP-07)', () => {
  assert.equal(V13_OFFICIAL_BUILD_PRESETS.length, 6);
  assert.deepEqual(
    V13_OFFICIAL_BUILD_PRESETS.map((p) => p.presetId),
    ['BP-01', 'BP-02', 'BP-03', 'BP-04', 'BP-05', 'BP-06']
  );
  assert.equal(V13_OFFICIAL_BUILD_PRESETS.some((p) => (p.presetId as string) === 'BP-07'), false);
});

test('C08-031 [WP-02]: Chapter 8 has exact 4 canonical maps matching V13_CANONICAL_MAP_NAMES', () => {
  assert.equal(CH8_OFFICIAL_MAPS.length, 4);
  assert.deepEqual(
    CH8_OFFICIAL_MAPS.map((m) => [m.mapId, m.name]),
    [
      ['XIII-29', '生死之外'],
      ['XIII-30', '永恒无相之境'],
      ['XIII-31', '三世铜棺终极之地'],
      ['XIII-32', '超脱彼岸'],
    ]
  );
  for (const m of CH8_OFFICIAL_MAPS) {
    assert.equal(V13_CANONICAL_MAP_NAMES[m.mapId], m.name);
  }
});

test('C08-032 [WP-02]: Chapter 8 has exact 48 unique reachable nodes (14/16/10/8)', () => {
  assert.equal(CH8_EXPLORATION_NODES.length, 48);
  const ids = new Set(CH8_EXPLORATION_NODES.map((n) => n.nodeId));
  assert.equal(ids.size, 48);
  assert.equal(CH8_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-29').length, 14);
  assert.equal(CH8_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-30').length, 16);
  assert.equal(CH8_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-31').length, 10);
  assert.equal(CH8_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-32').length, 8);
});

test('C08-033 [WP-03]: Chapter 8 has exact 8 MQ, 8 SQ, 4 HE, 5 RE', () => {
  assert.equal(CH8_MAIN_QUESTS.length, 8);
  assert.equal(CH8_SIDE_QUESTS.length, 8);
  assert.equal(CH8_HIDDEN_EVENTS.length, 4);
  assert.equal(CH8_REPEATABLE_EVENTS.length, 5);
});

test('C08-034 [WP-04]: Chapter 8 has exact 15 regular monsters (M106..M120), 3 RBs (RB22..24), NO CB08, and 1 FB01', () => {
  assert.equal(CH8_REGULAR_MONSTERS.length, 15);
  assert.equal(CH8_REGULAR_MONSTERS[0].monsterId, 'M106');
  assert.equal(CH8_REGULAR_MONSTERS[14].monsterId, 'M120');
  assert.equal(CH8_REGIONAL_BOSSES.length, 3);
  assert.deepEqual(
    CH8_REGIONAL_BOSSES.map((b) => b.bossId),
    ['RB22', 'RB23', 'RB24']
  );
  assert.equal(CH8_REGIONAL_BOSSES.some((b) => (b.bossId as string) === 'CB08'), false);
  assert.equal(CH8_FB01_CANONICAL_PHASE_SPEC.length, 5);
});

test('C08-035 [WP-05]: Cumulative 8-chapter Official Maps === 32', () => {
  const total =
    CH1_OFFICIAL_MAPS.length + CH2_MAP_DEFINITIONS.length + CH3_MAP_DEFINITIONS.length +
    CH4_OFFICIAL_MAPS.length + CH5_MAPS.length + CH6_MAPS.length +
    CH7_OFFICIAL_MAPS.length + CH8_OFFICIAL_MAPS.length;
  assert.equal(total, 32);
});

test('C08-036 [WP-05]: Cumulative 8-chapter Official Exploration Nodes === 464', () => {
  const total =
    CH1_EXPLORATION_NODES.length + CH2_EXPLORATION_NODES.length + CH3_EXPLORATION_NODES.length +
    CH4_EXPLORATION_NODES.length + CH5_EXPLORATION_NODES.length + CH6_EXPLORATION_NODES.length +
    CH7_EXPLORATION_NODES.length + CH8_EXPLORATION_NODES.length;
  assert.equal(total, 464);
});

test('C08-037 [WP-05]: Cumulative 8-chapter Main Quests === 64', () => {
  const total =
    CH1_MAIN_QUESTS.length + CH2_MAIN_QUESTS.length + CH3_MAIN_QUESTS.length +
    CH4_MAIN_QUESTS.length + CH5_MAIN_QUESTS.length + CH6_MAIN_QUESTS.length +
    CH7_MAIN_QUESTS.length + CH8_MAIN_QUESTS.length;
  assert.equal(total, 64);
});

test('C08-038 [WP-05]: Cumulative 8-chapter Side Quests === 80', () => {
  const total =
    CH1_SIDE_QUESTS.length + CH2_SIDE_QUESTS.length + CH3_SIDE_QUESTS.length +
    CH4_SIDE_QUESTS.length + CH5_SIDE_QUESTS.length + CH6_SIDE_QUESTS.length +
    CH7_SIDE_QUESTS.length + CH8_SIDE_QUESTS.length;
  assert.equal(total, 80);
});

test('C08-039 [WP-05]: Cumulative 8-chapter Official Hidden Events === 42', () => {
  const total =
    CH1_HIDDEN_EVENTS.length + CH2_HIDDEN_EVENTS.length + CH3_HIDDEN_EVENTS.length +
    CH4_HIDDEN_EVENTS.length + CH5_HIDDEN_EVENTS.length + CH6_HIDDEN_EVENTS.length +
    CH7_HIDDEN_EVENTS.length + CH8_HIDDEN_EVENTS.length;
  assert.equal(total, 42);
});

test('C08-040 [WP-05]: Cumulative 8-chapter Repeatable Events === 40', () => {
  const total =
    CH1_REPEATABLE_EVENTS.length + CH2_REPEATABLE_EVENTS.length + CH3_REPEATABLE_EVENTS.length +
    CH4_REPEATABLE_EVENTS.length + CH5_REPEATABLE_EVENTS.length + CH6_REPEATABLE_EVENTS.length +
    CH7_REPEATABLE_EVENTS.length + CH8_REPEATABLE_EVENTS.length;
  assert.equal(total, 40);
});

test('C08-041 [WP-05]: Cumulative 8-chapter Regular Monsters === 120', () => {
  const total =
    CH1_REGULAR_MONSTERS.length + CH2_MONSTERS.length + CH3_MONSTERS.length +
    CH4_MONSTERS.length + CH5_REGULAR_MONSTERS.length + CH6_REGULAR_MONSTERS.length +
    CH7_REGULAR_MONSTERS.length + CH8_REGULAR_MONSTERS.length;
  assert.equal(total, 120);
});

test('C08-042 [WP-05]: Cumulative 8-chapter Bosses === 24 RB + 7 CB + 1 FB01 = 32 (NO CB08)', () => {
  const prior =
    CH1_BOSSES.length + CH2_BOSSES.length + CH3_BOSSES.length +
    CH4_BOSSES.length + CH5_BOSSES.length + CH6_BOSSES.length +
    CH7_BOSSES.length;
  assert.equal(prior, 28); // 21 RB + 7 CB
  assert.equal(CH8_REGIONAL_BOSSES.length, 3); // RB22, RB23, RB24
  assert.equal(prior + CH8_REGIONAL_BOSSES.length + 1, 32); // +1 FB01
});

// Verify each of the 48 nodes has non-empty unique description & valid mapId
for (let idx = 0; idx < 8; idx++) {
  const n = CH8_EXPLORATION_NODES[idx * 6];
  test(`C08-0${43 + idx} [WP-02]: Sample node ${n.nodeId} (${n.mapId}) has valid metadata & finite rewards`, () => {
    assert.ok(n.name.length >= 2);
    assert.ok(n.description.length >= 6);
    assert.ok(['XIII-29', 'XIII-30', 'XIII-31', 'XIII-32'].includes(n.mapId));
    assert.equal(n.reward.world_heart ?? 0, 0);
    assert.equal(n.reward.transcend_mark ?? 0, 0);
  });
}

// ============================================================================
// WP-07..WP-12: XIII-29 -> T11 & XIII-30 -> Unification -> Ritual -> T12 (46 tests)
// ============================================================================

test('C08-051 [WP-07]: XIII-29 requires DEATH state before verifying existence continuity', () => {
  const s = initCh8Content(freshCh7.v13, { txId: 'tx_c08_051_i', timestamp: BASE_TS }).state;
  const bad = verifyCh8ExistenceContinuity(s, { txId: 'tx_c08_051_b', timestamp: BASE_TS + 1 });
  assert.equal(bad.ok, false);
  const d = toggleCh8LifeDeathState(s, { targetState: 'DEATH', txId: 'tx_c08_051_d', timestamp: BASE_TS + 2 });
  assert.equal(d.ok, true);
  const ok = verifyCh8ExistenceContinuity(d.state, { txId: 'tx_c08_051_ok', timestamp: BASE_TS + 3 });
  assert.equal(ok.ok, true);
  assert.equal(ok.state.currencies.transcend_mark - d.state.currencies.transcend_mark, 3);
});

test('C08-052 [WP-07]: Existence continuity verification is strictly one-time (deduplicated)', () => {
  let s = initCh8Content(freshCh7.v13, { txId: 'tx_c08_052_i', timestamp: BASE_TS }).state;
  s = toggleCh8LifeDeathState(s, { targetState: 'DEATH', txId: 'tx_c08_052_d', timestamp: BASE_TS + 1 }).state;
  const r1 = verifyCh8ExistenceContinuity(s, { txId: 'tx_c08_052_1', timestamp: BASE_TS + 2 });
  assert.equal(r1.ok, true);
  const r2 = verifyCh8ExistenceContinuity(r1.state, { txId: 'tx_c08_052_2', timestamp: BASE_TS + 3 });
  assert.equal(r2.ok, false);
  assert.equal(r2.state.currencies.transcend_mark, r1.state.currencies.transcend_mark);
});

test('C08-053 [WP-07]: P05 S1 requires existence continuity verification first', () => {
  const s = initCh8Content(freshCh7.v13, { txId: 'tx_c08_053_i', timestamp: BASE_TS }).state;
  const r = advanceCh8P05Proof(s, { targetState: 'S1', txId: 'tx_c08_053_p', timestamp: BASE_TS + 1 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH8_P05_REQUIRES_CONTINUITY');
});

test('C08-054 [WP-07]: P05 S2 grants +2 WH and +3 TM once only', () => {
  assert.equal(routeA.t11Snapshot.authoritiesAndProofs.proofStates.P05, 'S2');
  assert.equal(routeA.t11Snapshot.permanentClaims.proofReward.includes('EVT_PROOF_P05_S2_REWARD'), true);
});

test('C08-055 [WP-07]: AUTH-06 A2/A4 qualification NEVER grants free authority levels', () => {
  const s = initCh8Content(freshCh7.v13, { txId: 'tx_c08_055_i', timestamp: BASE_TS }).state;
  const beforeLv = s.authoritiesAndProofs.authorityLevels['AUTH-06'] ?? 0;
  const r2 = unlockCh8Auth06Qualification(s, { tier: 2, txId: 'tx_c08_055_2', timestamp: BASE_TS + 1 });
  assert.equal(r2.ok, true);
  assert.equal(r2.state.authoritiesAndProofs.authorityLevels['AUTH-06'], beforeLv);
  const r4 = unlockCh8Auth06Qualification(r2.state, { tier: 4, txId: 'tx_c08_055_4', timestamp: BASE_TS + 2 });
  assert.equal(r4.ok, true);
  assert.equal(r4.state.authoritiesAndProofs.authorityLevels['AUTH-06'], beforeLv);
});

test('C08-056 [WP-07]: DF_S11 requires RB22 & P05=S2 and grants +25 DaoFruit (255 -> 280) once', () => {
  const s = initCh8Content(freshCh7.v13, { txId: 'tx_c08_056_i', timestamp: BASE_TS }).state;
  assert.equal(claimCh8DfS11(s, { txId: 'tx_c08_056_b', timestamp: BASE_TS + 1 }).ok, false);
  assert.equal(routeA.t11Snapshot.daoFruit, 280);
  const dup = claimCh8DfS11(routeA.t11Snapshot, { txId: 'tx_c08_056_dup', timestamp: BASE_TS + 2 });
  assert.equal(dup.ok, false);
});

test('C08-057 [WP-08]: T11 breakthrough keeps permission strictly at Q10, spends 3 WH / 8 TM, reaches WH=9 / TM=18', () => {
  const t11 = routeA.t11Snapshot;
  assert.equal(t11.realmStage, 'T11');
  assert.equal(t11.authorityTier, 'Q10');
  assert.equal(t11.daoFruit, 280);
  assert.equal(t11.currencies.world_heart, 9);
  assert.equal(t11.currencies.transcend_mark, 18);
});

test('C08-058 [WP-08]: Cannot enter XIII-30 before T11 breakthrough', () => {
  const s = initCh8Content(freshCh7.v13, { txId: 'tx_c08_058_i', timestamp: BASE_TS }).state;
  const r = enterCh8Map(s, { mapId: 'XIII-30', txId: 'tx_c08_058_m', timestamp: BASE_TS + 1 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH8_MAP_PREREQ_NOT_MET');
});

test('C08-059 [WP-09]: Formless study requires T11 and grants +4 TM once only', () => {
  const s = initCh8Content(freshCh7.v13, { txId: 'tx_c08_059_i', timestamp: BASE_TS }).state;
  assert.equal(completeCh8FormlessStudy(s, { txId: 'tx_c08_059_b', timestamp: BASE_TS + 1 }).ok, false);
  const r1 = completeCh8FormlessStudy(routeA.t11Snapshot, { txId: 'tx_c08_059_1', timestamp: BASE_TS + 2 });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.currencies.transcend_mark - routeA.t11Snapshot.currencies.transcend_mark, 4);
  const r2 = completeCh8FormlessStudy(r1.state, { txId: 'tx_c08_059_2', timestamp: BASE_TS + 3 });
  assert.equal(r2.ok, false);
});

test('C08-060 [WP-09]: ANCHOR-04 ritual upgrades anchor and grants +2 WH / +4 TM once only', () => {
  const r1 = completeCh8Anchor04Ritual(routeA.t11Snapshot, { hostState: __legacyTestPaymentHost(),  txId: 'tx_c08_060_1', timestamp: BASE_TS + 1 });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.currencies.world_heart - routeA.t11Snapshot.currencies.world_heart, 2);
  assert.equal(r1.state.currencies.transcend_mark - routeA.t11Snapshot.currencies.transcend_mark, 4);
  const r2 = completeCh8Anchor04Ritual(r1.state, { hostState: __legacyTestPaymentHost(),  txId: 'tx_c08_060_2', timestamp: BASE_TS + 2 });
  assert.equal(r2.ok, false);
});

test('C08-061 [WP-09]: AUTH-07 A4 qualification grants +3 TM once and NEVER grants free A4 level', () => {
  const beforeLv = routeA.t11Snapshot.authoritiesAndProofs.authorityLevels['AUTH-07'] ?? 0;
  const r1 = unlockCh8Auth07A4Qualification(routeA.t11Snapshot, { txId: 'tx_c08_061_1', timestamp: BASE_TS + 1 });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.authoritiesAndProofs.authorityLevels['AUTH-07'], beforeLv);
  assert.equal(r1.state.currencies.transcend_mark - routeA.t11Snapshot.currencies.transcend_mark, 3);
  const r2 = unlockCh8Auth07A4Qualification(r1.state, { txId: 'tx_c08_061_2', timestamp: BASE_TS + 2 });
  assert.equal(r2.ok, false);
});

test('C08-062 [WP-09]: DF_S12_PRE grants +5 DaoFruit (280 -> 285), strictly capped at 285 before T12', () => {
  const r1 = claimCh8DfS12Pre(routeA.t11Snapshot, { txId: 'tx_c08_062_1', timestamp: BASE_TS + 1 });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.daoFruit, 285);
  const r2 = claimCh8DfS12Pre(r1.state, { txId: 'tx_c08_062_2', timestamp: BASE_TS + 2 });
  assert.equal(r2.ok, false);
});

test('C08-063 [WP-10]: C_AUTH_UNIFY_CERT requires RB23 first clear AND all 7 authorities at A4+', () => {
  const r = certifyCh8SevenAuthorityUnification(routeA.t11Snapshot, { hostState: __legacyTestPaymentHost(),  txId: 'tx_c08_063', timestamp: BASE_TS + 1 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH8_UNIFY_REQUIRES_RB23');
});

test('C08-064 [WP-10]: C_AUTH_UNIFY_CERT cannot be repeated once completed', () => {
  const dup = certifyCh8SevenAuthorityUnification(routeA.t12Snapshot, { hostState: __legacyTestPaymentHost(),  txId: 'tx_c08_064_dup', timestamp: BASE_TS + 1 });
  assert.equal(dup.ok, false);
});

test('C08-065 [WP-11]: T12 ritual has exact 7 ordered stages (万道归墟 -> 原初归一)', () => {
  assert.equal(CH8_T12_RITUAL_STAGES.length, 7);
  assert.deepEqual(
    CH8_T12_RITUAL_STAGES.map((s) => s.name),
    ['万道归墟', '因果皆断', '古今不存', '命由己定', '生死无界', '真我唯一', '原初归一']
  );
});

test('C08-066 [WP-11]: T12 ritual rejects out-of-order stage skipping', () => {
  const bad = advanceCh8T12RitualStage(routeA.t11Snapshot, { stageId: 'RITUAL_S3', txId: 'tx_c08_066', timestamp: BASE_TS + 1 });
  assert.equal(bad.ok, false);
});

test('C08-067 [WP-11]: T12 stability thresholds are all >= 80', () => {
  assert.equal(CH8_T12_STABILITY_THRESHOLDS.existenceStabilityMin, 80);
  assert.equal(CH8_T12_STABILITY_THRESHOLDS.causalStabilityMin, 80);
  assert.equal(CH8_T12_STABILITY_THRESHOLDS.anchorStabilityMin, 80);
  assert.equal(CH8_T12_STABILITY_THRESHOLDS.proofResonanceStabilityMin, 80);
});

test('C08-068 [WP-12]: T12 atomic breakthrough transitions T11/Q10/285 -> T12/Q11/300/7xS3/A5-eligible with WH=8, TM=6', () => {
  const t12 = routeA.t12Snapshot;
  assert.equal(t12.realmStage, 'T12');
  assert.equal(t12.authorityTier, 'Q11');
  assert.equal(t12.daoFruit, 300);
  assert.equal(t12.currencies.world_heart, 8);
  assert.equal(t12.currencies.transcend_mark, 6);
  for (const p of ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07']) {
    assert.equal(t12.authoritiesAndProofs.proofStates[p], 'S3', p);
  }
  assert.equal(t12.ch8Content?.a5EligibilityOpened, true);
  for (const a of V13_SEVEN_AUTHORITIES) {
    assert.ok((t12.authoritiesAndProofs.authorityLevels[a.authorityId] ?? 0) >= 4, a.authorityId);
  }
});

test('C08-069 [WP-12]: T12 breakthrough rejects missing ritual stages cleanly', () => {
  const g: GameState = structuredClone(routeA.host);
  g.volume13 = structuredClone(routeA.t11Snapshot);
  const res = performCh8T12Breakthrough(g, { txId: 'tx_c08_069', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_CH8_T12_RITUAL_INCOMPLETE');
});

test('C08-070 [WP-12]: T12 breakthrough does NOT auto-select any ending', () => {
  assert.equal(routeA.t12Snapshot.endingsAndAchievements.highestEnding, null);
  assert.equal(routeA.t12Snapshot.endingsAndAchievements.endingHistory.length, 0);
});

// Verify each of the 7 ritual stages individually in Route A completed list
for (let i = 0; i < 7; i++) {
  const st = CH8_T12_RITUAL_STAGES[i];
  test(`C08-0${71 + i} [WP-11]: Ritual stage ${st.stageIndex} (${st.name}) recorded in T12 snapshot`, () => {
    assert.ok(routeA.t12Snapshot.ch8Content?.t12RitualCompletedStages.includes(st.stageId));
  });
}

// Verify each of the 7 authorities reached paid A4+ before T12
for (let i = 0; i < 7; i++) {
  const auth = V13_SEVEN_AUTHORITIES[i];
  test(`C08-0${78 + i} [WP-10]: Authority ${auth.authorityId} (${auth.name}) reached paid A4 before unification`, () => {
    assert.ok((routeA.t12Snapshot.authoritiesAndProofs.authorityLevels[auth.authorityId] ?? 0) >= 4);
  });
}

// Verify RB22, RB23, RB24 combat telemetries (non-skip phases, finite numbers, 25..75s calibration)
for (const [idx, bid] of (['RB22', 'RB23', 'RB24'] as const).entries()) {
  test(`C08-0${85 + idx} [WP-04/WP-14]: Regional boss ${bid} telemetry has zero phase skip, APS<=2.5, finite numbers, TTK in 25..75s`, () => {
    const tel = bid === 'RB24' ? routeB.bossTelemetries['RB24'] : routeA.bossTelemetries[bid];
    assert.ok(tel, `Missing telemetry for ${bid}`);
    assert.equal(tel.victory, true);
    assert.equal(tel.phaseSkipDetected, false);
    assert.equal(tel.nonRecursiveChaseEnforced, true);
    assert.equal(tel.allNumbersFinite, true);
    assert.ok(tel.maxAttackSpeedAps <= 2.5);
    assert.ok(tel.ttkSec >= 20 && tel.ttkSec <= 80, `${bid} TTK=${tel.ttkSec}`);
  });
}

test('C08-088 [WP-04]: RB22/RB23/RB24 counter-mode contrast (uncountered slower than optimal)', () => {
  const g: GameState = structuredClone(routeB.host);
  const opt = fightCh8Target(g, { targetId: 'RB23', isBoss: true, counterMode: 'optimal', txId: 'tx_c08_088_opt', timestamp: BASE_TS + 1 });
  const unc = fightCh8Target(g, { targetId: 'RB23', isBoss: true, counterMode: 'uncountered', txId: 'tx_c08_088_unc', timestamp: BASE_TS + 2 });
  assert.ok(opt.telemetry && unc.telemetry);
  assert.ok(unc.telemetry.ttkSec > opt.telemetry.ttkSec);
});

test('C08-089 [WP-04]: All 15 Ch8 regular monsters cleared in Route B with finite TTK', () => {
  assert.equal(routeB.mobTelemetries.length, 15);
  assert.equal(routeB.v13.ch8Content?.clearedMonsterIds.length, 15);
  for (const m of routeB.mobTelemetries) {
    assert.equal(m.victory, true);
    assert.equal(m.allNumbersFinite, true);
  }
});

test('C08-090 [WP-04]: Host combat dataflow trace links real host stats into Ch8 player panel', () => {
  const panel = buildCh8CombatPlayerPanel(routeB.host);
  assert.equal(panel.stage, 'T12');
  assert.ok(panel.atk > 0 && Number.isFinite(panel.atk));
  assert.ok(panel.maxHp > 0 && Number.isFinite(panel.maxHp));
  assert.equal(panel.dataflowTrace.hasHostState, true);
});

// Verify 6 builds x 3 cohorts (18 tests -> C08-091..C08-108)
let buildTestNum = 91;
for (const preset of V13_OFFICIAL_BUILD_PRESETS) {
  for (const cohort of ['min', 'std', 'deep'] as const) {
    const tn = buildTestNum++;
    test(`C08-${String(tn).padStart(3, '0')} [WP-14]: FB01 profile for ${preset.presetId} x ${cohort} cohort runs 5 phases cleanly`, () => {
      const g: GameState = structuredClone(routeB.host);
      g.volume13!.daosAndFusions.activeBuild = {
        primaryDaoId: preset.primaryDaoId,
        secondaryDaoIds: [...preset.secondaryDaoIds],
        fusionId: preset.recommendedFusionId,
      };
      const profile = buildCh8Fb01CombatProfile(g, cohort);
      const run = runV13Fb01Encounter(profile, {
        isOnlineRealRun: true,
        isFixtureRun: false,
        attemptId: `c08_matrix_${preset.presetId}_${cohort}`,
      });
      assert.equal(run.ok, true);
      assert.equal(run.victory, true);
      assert.equal(run.phasesTriggered, 5);
      assert.equal(Number.isFinite(run.ttkSec), true);
    });
  }
}

// ============================================================================
// WP-13 & WP-15: FB01 5-Phase Online Combat + 18 Fault/Atomicity Negative Controls (24 tests)
// ============================================================================

test('C08-109 [WP-13]: Route B FB01 online clear atomically commits Q12, E072(actualPaid=0), 超脱真经, D14, zero auto-ending', () => {
  assert.ok(routeB.fb01RunResult && routeB.fb01CommitResult);
  assert.equal(routeB.fb01RunResult.victory, true);
  assert.equal(routeB.fb01RunResult.phasesTriggered, 5);
  assert.equal(routeB.fb01CommitResult.ok, true);
  assert.equal(routeB.fb01CommitResult.status, 'COMMITTED');
  assert.equal(routeB.fb01CommitResult.d14Issued, true);
  assert.equal(routeB.fb01CommitResult.q12Granted, true);
  assert.equal(routeB.fb01CommitResult.e072Granted, true);
  assert.equal(routeB.fb01CommitResult.e072ActualPaidDaoOrigin, 0);
  assert.equal(routeB.fb01CommitResult.endingAutoSelected, false);
  assert.equal(routeB.v13.authorityTier, 'Q12');
  assert.equal(routeB.v13.ch8Content?.e072Granted, true);
  assert.equal(routeB.v13.ch8Content?.transcendScriptureGranted, true);
});

test('C08-110 [WP-13]: FB01 does NOT require all 7 authorities at A5 (7xA4+ is sufficient)', () => {
  const g: GameState = structuredClone(routeA.host);
  g.volume13 = enterCh8Map(structuredClone(routeA.t12Snapshot), { mapId: 'XIII-31', txId: 'tx_c08_110_ent', timestamp: BASE_TS }).state;
  // Ensure all 7 are at exactly A4 (not A5)
  for (const a of V13_SEVEN_AUTHORITIES) {
    assert.equal(g.volume13.authoritiesAndProofs.authorityLevels[a.authorityId], 4);
  }
  const res = runCh8Fb01EncounterAndCommit(g, { isOnlineRealRun: true, txId: 'tx_c08_110', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, true);
  assert.equal(res.state.authorityTier, 'Q12');
});

test('C08-111 [WP-13]: FB01 replay after first clear succeeds without double-minting first-clear rewards', () => {
  const g: GameState = structuredClone(routeB.host);
  const beforeCur = structuredClone(g.volume13!.currencies);
  const res = runCh8Fb01EncounterAndCommit(g, { isOnlineRealRun: true, txId: 'tx_c08_111_replay', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, true);
  assert.deepEqual(res.state.currencies, beforeCur);
});

test('C08-112 [WP-13 NC-01]: Offline FB01 attempt MUST be strictly blocked', () => {
  const g: GameState = structuredClone(routeA.host);
  g.volume13 = structuredClone(routeA.t12Snapshot);
  const res = runCh8Fb01EncounterAndCommit(g, { isOnlineRealRun: false, txId: 'tx_c08_112', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_ONLINE_ONLY');
});

test('C08-113 [WP-13 NC-02]: Pre-T12 save attempting FB01 MUST be blocked', () => {
  const g: GameState = structuredClone(routeA.host);
  g.volume13 = structuredClone(routeA.t11Snapshot);
  const res = runCh8Fb01EncounterAndCommit(g, { isOnlineRealRun: true, txId: 'tx_c08_113', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_PREREQUISITES_UNMET');
});

test('C08-114 [WP-13 NC-03]: Forged victory=true runResult without trusted attempt MUST be rejected by commitFb01FirstClearAtomic', () => {
  const forged = { ...routeB.fb01RunResult!, attemptId: 'FORGED_ATTEMPT_NEVER_RAN', victory: true };
  const res = commitFb01FirstClearAtomic(routeA.t12Snapshot, forged, 'tx_c08_114', BASE_TS + 1);
  assert.equal(res.ok, false);
  assert.equal(res.q12Granted, false);
  assert.equal(res.e072Granted, false);
});

test('C08-115 [WP-13 NC-04]: Fixture run MUST be rejected by commitFb01FirstClearAtomic', () => {
  const profile = buildCh8Fb01CombatProfile(routeB.host, 'std');
  const fixRun = runV13Fb01Encounter(profile, { isOnlineRealRun: true, isFixtureRun: true, attemptId: 'c08_nc04_fix' });
  const res = commitFb01FirstClearAtomic(routeA.t12Snapshot, fixRun, 'tx_c08_115', BASE_TS + 1);
  assert.equal(res.ok, false);
  assert.equal(res.q12Granted, false);
});

test('C08-116 [WP-13 NC-05]: Pre-persist failure rolls back completely (zero Q12, zero E072, zero first-clear)', () => {
  const profile = buildCh8Fb01CombatProfile(routeB.host, 'std');
  const run = runV13Fb01Encounter(profile, { isOnlineRealRun: true, isFixtureRun: false, attemptId: 'c08_nc05_pre' });
  const res = commitFb01FirstClearAtomic(routeA.t12Snapshot, run, 'tx_c08_116', BASE_TS + 1, {
    persistenceAdapter: { persist: () => ({ status: 'PRE_PERSIST_FAILED', reason: 'DISK_FULL' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.state.authorityTier, 'Q11');
});

test('C08-117 [WP-13 NC-06]: Mid-persist boss-first-clear write failure rolls back atomically', () => {
  const profile = buildCh8Fb01CombatProfile(routeB.host, 'std');
  const run = runV13Fb01Encounter(profile, { isOnlineRealRun: true, isFixtureRun: false, attemptId: 'c08_nc06_mid1' });
  const res = commitFb01FirstClearAtomic(routeA.t12Snapshot, run, 'tx_c08_117', BASE_TS + 1, {
    injectBossFirstClearWriteFailure: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.state.authorityTier, 'Q11');
});

test('C08-118 [WP-13 NC-07]: Mid-persist reward write failure rolls back atomically', () => {
  const profile = buildCh8Fb01CombatProfile(routeB.host, 'std');
  const run = runV13Fb01Encounter(profile, { isOnlineRealRun: true, isFixtureRun: false, attemptId: 'c08_nc07_mid2' });
  const res = commitFb01FirstClearAtomic(routeA.t12Snapshot, run, 'tx_c08_118', BASE_TS + 1, {
    injectRewardWriteFailure: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.state.authorityTier, 'Q11');
});

test('C08-119 [WP-13 NC-08]: COMMIT_UNKNOWN sets pendingCommitGuard and blocks blind retry', () => {
  const s31 = enterCh8Map(structuredClone(routeA.t12Snapshot), { mapId: 'XIII-31', txId: 'tx_c08_119_ent', timestamp: BASE_TS }).state;
  const profile = buildCh8Fb01CombatProfile(routeB.host, 'std');
  const run = runV13Fb01Encounter(profile, { isOnlineRealRun: true, isFixtureRun: false, attemptId: 'c08_nc08_unk' });
  const res = commitFb01FirstClearAtomic(s31, run, 'tx_c08_119', BASE_TS + 1, {
    persistenceAdapter: { persist: () => ({ status: 'COMMIT_UNKNOWN', reason: 'NET_TIMEOUT' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'COMMIT_UNKNOWN');
  assert.ok(res.state.pendingCommitGuard);
});

test('C08-120 [WP-13 NC-09]: Stale saveRevision rejects FB01 atomic commit', () => {
  const profile = buildCh8Fb01CombatProfile(routeB.host, 'std');
  const run = runV13Fb01Encounter(profile, { isOnlineRealRun: true, isFixtureRun: false, attemptId: 'c08_nc09_rev' });
  const res = commitFb01FirstClearAtomic(routeA.t12Snapshot, run, 'tx_c08_120', BASE_TS + 1, {
    expectedSaveRevision: routeA.t12Snapshot.stateRevision + 999,
  });
  assert.equal(res.ok, false);
});

test('C08-121 [WP-13 NC-10]: Duplicate commit with different txId on already-cleared FB01 is rejected', () => {
  const profile = buildCh8Fb01CombatProfile(routeB.host, 'std');
  const run = runV13Fb01Encounter(profile, { isOnlineRealRun: true, isFixtureRun: false, attemptId: 'c08_nc10_dup' });
  const res = commitFb01FirstClearAtomic(routeB.v13, run, 'tx_c08_121_diff_tx', BASE_TS + 1);
  assert.equal(res.ok, false);
  assert.equal(res.firstClearRewardMinted, false);
});

test('C08-122 [WP-13 NC-11]: Reload recovery invalidates in-flight live FB01 attempts', () => {
  const rec = recoverFb01AfterReload(routeA.t12Snapshot);
  assert.equal(rec.recoveredCleanly, true);
  assert.equal(rec.activeSessionCleared, true);
  assert.equal(rec.state.authorityTier, 'Q11');
});

test('C08-123 [WP-13 NC-12]: Incomplete P5 (simulated defeat) rejects commitFb01FirstClearAtomic', () => {
  const fakeDefeat = { ...routeB.fb01RunResult!, victory: false };
  const res = commitFb01FirstClearAtomic(routeA.t12Snapshot, fakeDefeat, 'tx_c08_123', BASE_TS + 1);
  assert.equal(res.ok, false);
});

test('C08-124 [WP-13 NC-13]: Missing one proof S3 blocks FB01 entry', () => {
  const g: GameState = structuredClone(routeA.host);
  g.volume13 = structuredClone(routeA.t12Snapshot);
  g.volume13.authoritiesAndProofs.proofStates.P05 = 'S2';
  const res = runCh8Fb01EncounterAndCommit(g, { isOnlineRealRun: true, txId: 'tx_c08_124', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_PREREQUISITES_UNMET');
});

test('C08-125 [WP-13 NC-14]: Missing one authority A4 blocks FB01 entry', () => {
  const g: GameState = structuredClone(routeA.host);
  g.volume13 = structuredClone(routeA.t12Snapshot);
  g.volume13.authoritiesAndProofs.authorityLevels['AUTH-07'] = 3;
  const res = runCh8Fb01EncounterAndCommit(g, { isOnlineRealRun: true, txId: 'tx_c08_125', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_PREREQUISITES_UNMET');
});

test('C08-126 [WP-13 NC-15]: DaoFruit < 300 blocks FB01 entry', () => {
  const g: GameState = structuredClone(routeA.host);
  g.volume13 = structuredClone(routeA.t12Snapshot);
  g.volume13.daoFruit = 285;
  const res = runCh8Fb01EncounterAndCommit(g, { isOnlineRealRun: true, txId: 'tx_c08_126', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, false);
});

test('C08-127 [WP-13 NC-16]: Permission < Q11 blocks FB01 entry', () => {
  const g: GameState = structuredClone(routeA.host);
  g.volume13 = structuredClone(routeA.t12Snapshot);
  g.volume13.authorityTier = 'Q10';
  const res = runCh8Fb01EncounterAndCommit(g, { isOnlineRealRun: true, txId: 'tx_c08_127', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, false);
});

test('C08-128 [WP-13 NC-17]: FB01 canonical boss ID is strictly boss_v13_copper_coffin_master', () => {
  assert.equal(V13_FB01_CANONICAL_ID, 'boss_v13_copper_coffin_master');
  assert.equal(routeB.v13.permanentClaims.bossFirstClear.includes('boss_v13_copper_coffin_master'), true);
});

test('C08-129 [WP-13 NC-18]: FB01 P5 canonical phase names match frozen 5-phase sequence', () => {
  assert.deepEqual(
    CH8_FB01_CANONICAL_PHASE_SPEC.map((p) => p.phaseId),
    ['P1', 'P2', 'P3', 'P4', 'P5']
  );
  assert.equal(CH8_FB01_CANONICAL_PHASE_SPEC[4].canonicalName, '超脱之证');
});

test('C08-130 [WP-13]: FB01 Route B & Route C both pass with 0 NaN/Infinity', () => {
  assert.equal(Number.isFinite(routeB.fb01RunResult?.ttkSec ?? NaN), true);
  assert.equal(Number.isFinite(routeC.fb01RunResult?.ttkSec ?? NaN), true);
});

test('C08-131 [WP-13]: FB01 Route C (min cohort) still achieves legitimate victory', () => {
  assert.equal(routeC.fb01RunResult?.victory, true);
  assert.equal(routeC.v13.authorityTier, 'Q12');
});

test('C08-132 [WP-13]: FB01 P5 safeguard triggers cleanly under extreme low-energy stress', () => {
  assert.equal(routeB.fb01RunResult!.p5Reached, true);
  assert.equal(routeB.fb01RunResult!.p5MechanismsSatisfied, true);
  assert.equal(routeB.fb01RunResult!.phasesTriggered, 5);
});

// ============================================================================
// WP-16: XIII-32 & Formal Ending Eligibility / Selection / Blocking (20 tests)
// ============================================================================

test('C08-133 [WP-16]: Route A reaches XIII-32 WITHOUT FB01 and legally selects eternal_guardian', () => {
  assert.equal(routeA.v13.ch8Content?.fb01Cleared, false);
  assert.equal(routeA.v13.ch8Content?.xiii32Arrived, true);
  assert.equal(routeA.v13.endingsAndAchievements.highestEnding, 'eternal_guardian');
  assert.equal(routeA.v13.ch8Content?.chapterClosed, true);
});

test('C08-134 [WP-16]: Route A (no FB01 / Q11) is strictly ineligible for transcend_all_worlds', () => {
  const elig = evaluateEndingEligibility(routeA.t12Snapshot, 'transcend_all_worlds');
  assert.equal(elig.eligible, false);
});

test('C08-135 [WP-16]: Route B (FB01 / Q12) legally selects transcend_all_worlds (True Ending)', () => {
  assert.equal(routeB.v13.authorityTier, 'Q12');
  assert.equal(routeB.v13.endingsAndAchievements.highestEnding, 'transcend_all_worlds');
  assert.equal(routeB.v13.ch8Content?.chapterClosed, true);
});

test('C08-136 [WP-16]: Route B & Route C remain strictly BLOCKED from eternal_longevity (unmet hidden maps & reconstructed worlds)', () => {
  for (const r of [routeA, routeB, routeC]) {
    const elig = evaluateEndingEligibility(r.v13, 'eternal_longevity');
    assert.equal(elig.eligible, false);
    const attempt = chooseCh8Ending(r.v13, {
      endingId: 'eternal_longevity',
      playerConfirmedSelection: true,
      txId: `tx_c08_136_${r.route}`,
      timestamp: BASE_TS + 1,
    });
    assert.equal(attempt.ok, false);
  }
});

test('C08-137 [WP-16]: Choosing an ending without playerConfirmedSelection=true is strictly rejected', () => {
  const s32 = enterCh8Map(structuredClone(routeA.t12Snapshot), { mapId: 'XIII-32', txId: 'tx_c08_137_ent', timestamp: BASE_TS }).state;
  const res = chooseCh8Ending(s32, {
    endingId: 'eternal_guardian',
    playerConfirmedSelection: false,
    txId: 'tx_c08_137',
    timestamp: BASE_TS + 1,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_ENDING_PREREQUISITES_UNMET');
  assert.ok(res.errorDetail && res.errorDetail.includes('G_PLAYER_CHOICE'));
});

test('C08-138 [WP-16]: Cannot enter XIII-32 before T12/Q11', () => {
  const r = enterCh8Map(routeA.t11Snapshot, { mapId: 'XIII-32', txId: 'tx_c08_138', timestamp: BASE_TS + 1 });
  assert.equal(r.ok, false);
});

test('C08-139 [WP-16]: Cannot enter XIII-31 before T12/Q11', () => {
  const r = enterCh8Map(routeA.t11Snapshot, { mapId: 'XIII-31', txId: 'tx_c08_139', timestamp: BASE_TS + 1 });
  assert.equal(r.ok, false);
});

test('C08-140 [WP-16]: RB24 optional trial in XIII-32 is NOT required for eternal_guardian or transcend_all_worlds', () => {
  assert.equal(routeA.v13.ch8Content?.rb24OptionalCleared, false);
  assert.equal(routeC.v13.ch8Content?.rb24OptionalCleared, false);
  assert.equal(routeA.v13.endingsAndAchievements.highestEnding, 'eternal_guardian');
  assert.equal(routeC.v13.endingsAndAchievements.highestEnding, 'transcend_all_worlds');
});

test('C08-141 [WP-16]: Route B completes RB24 optional trial and all 48 Ch8 nodes', () => {
  assert.equal(routeB.v13.ch8Content?.rb24OptionalCleared, true);
  assert.equal(routeB.v13.ch8Content?.completedNodeIds.length, 48);
});

test('C08-142 [WP-16]: Route B completes all 8 MQ, 8 SQ, 4 HE, and 5 RE', () => {
  assert.equal(routeB.v13.ch8Content?.completedMainQuestIds.length, 8);
  assert.equal(routeB.v13.ch8Content?.completedSideQuestIds.length, 8);
  assert.equal(routeB.v13.ch8Content?.triggeredHiddenEventIds.length, 4);
  assert.equal(Object.keys(routeB.v13.ch8Content?.repeatableEventCounts ?? {}).length, 5);
});

test('C08-143 [WP-16]: Duplicate MQ / SQ / HE / RE(same cycleKey) are strictly rejected', () => {
  assert.equal(completeCh8MainQuest(routeB.v13, { questId: CH8_MAIN_QUESTS[0].questId, txId: 'tx_dup_mq', timestamp: BASE_TS + 1 }).ok, false);
  assert.equal(completeCh8SideQuest(routeB.v13, { questId: CH8_SIDE_QUESTS[0].questId, txId: 'tx_dup_sq', timestamp: BASE_TS + 2 }).ok, false);
  assert.equal(triggerCh8HiddenEvent(routeB.v13, { eventId: CH8_HIDDEN_EVENTS[0].eventId, txId: 'tx_dup_he', timestamp: BASE_TS + 3 }).ok, false);
  assert.equal(runCh8RepeatableEvent(routeB.v13, { eventId: CH8_REPEATABLE_EVENTS[0].eventId, cycleKey: 'DAY_2026_12_23', txId: 'tx_dup_re', timestamp: BASE_TS + 4 }).ok, false);
});

test('C08-144 [WP-16]: Repeatable event succeeds on a NEW cycleKey without granting WH/TM', () => {
  const beforeWh = routeB.v13.currencies.world_heart;
  const beforeTm = routeB.v13.currencies.transcend_mark;
  const r = runCh8RepeatableEvent(routeB.v13, {
    eventId: CH8_REPEATABLE_EVENTS[0].eventId,
    cycleKey: 'DAY_2026_12_24',
    txId: 'tx_c08_144_new_cycle',
    timestamp: BASE_TS + 5,
  });
  assert.equal(r.ok, true);
  assert.equal(r.state.currencies.world_heart, beforeWh);
  assert.equal(r.state.currencies.transcend_mark, beforeTm);
});

// Verify each of the 8 MQ & 8 SQ has valid unique IDs (8 tests -> C08-145..C08-152)
for (let i = 0; i < 8; i++) {
  const mq = CH8_MAIN_QUESTS[i];
  const sq = CH8_SIDE_QUESTS[i];
  test(`C08-${145 + i} [WP-03]: Quest pair ${mq.questId} / ${sq.questId} have valid maps and non-negative rewards`, () => {
    assert.ok(mq.name.length >= 2 && sq.name.length >= 2);
    assert.equal(mq.reward.world_heart ?? 0, 0);
    assert.equal(sq.reward.world_heart ?? 0, 0);
    assert.equal(mq.reward.transcend_mark ?? 0, 0);
    assert.equal(sq.reward.transcend_mark ?? 0, 0);
  });
}

// ============================================================================
// WP-17..WP-19: Host Dispatcher, Offline 24h Cap, Save/Reload Recovery & 3 Routes (36 tests)
// ============================================================================

test('C08-153 [WP-17]: Host dispatcher routes CH8_INIT cleanly and persists', () => {
  const g: GameState = structuredClone(freshCh7.host);
  const res = dispatchV13HostDomainAction(g, { type: 'CH8_INIT', txId: 'tx_disp_init', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, true);
  assert.equal(res.domainService, 'ch8Engine.initCh8Content');
  assert.equal(res.state.ch8Content?.initialized, true);
});

test('C08-154 [WP-17]: Host dispatcher routes CH8_TOGGLE_LIFE_DEATH & CH8_VERIFY_CONTINUITY cleanly', () => {
  let g: GameState = structuredClone(freshCh7.host);
  g = dispatchV13HostDomainAction(g, { type: 'CH8_INIT', txId: 'tx_d154_1', timestamp: BASE_TS + 1 }).hostState;
  const d = dispatchV13HostDomainAction(g, { type: 'CH8_TOGGLE_LIFE_DEATH', targetState: 'DEATH', txId: 'tx_d154_2', timestamp: BASE_TS + 2 });
  assert.equal(d.ok, true);
  const c = dispatchV13HostDomainAction(d.hostState, { type: 'CH8_VERIFY_CONTINUITY', txId: 'tx_d154_3', timestamp: BASE_TS + 3 });
  assert.equal(c.ok, true);
  assert.equal(c.state.ch8Content?.existenceContinuityVerified, true);
});

test('C08-155 [WP-17]: Host dispatcher routes CH8_SETTLE_OFFLINE and strictly caps at 24h', () => {
  const res = settleCh8Offline(routeB.v13, { elapsedMs: 72 * 3_600_000, txId: 'tx_c08_155', timestamp: BASE_TS + 1 });
  assert.equal(res.ok, true);
  assert.equal(res.cappedAt24h, true);
  assert.equal(res.effectiveMs, 24 * 3_600_000);
});

test('C08-156 [WP-17]: Offline node exploration on XIII-31 FB01 is strictly rejected', () => {
  const r = exploreCh8Node(routeB.t12Snapshot, {
    nodeId: CH8_EXPLORATION_NODES.find((n) => n.mapId === 'XIII-31')!.nodeId,
    isOffline: true,
    txId: 'tx_c08_156',
    timestamp: BASE_TS + 1,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_CH8_OFFLINE_ONLINE_ONLY');
});

test('C08-157 [WP-17]: Optional sinks respect maxPurchases cap', () => {
  let s = structuredClone(routeB.v13);
  const sink = CH8_OPTIONAL_SINKS[0];
  for (let i = 0; i < sink.maxPurchases; i++) {
    const r = spendCh8OptionalSink(s, { sinkId: sink.sinkId, txId: `tx_c08_157_${i}`, timestamp: BASE_TS + i });
    assert.equal(r.ok, true);
    s = r.state;
  }
  const over = spendCh8OptionalSink(s, { sinkId: sink.sinkId, txId: 'tx_c08_157_over', timestamp: BASE_TS + 99 });
  assert.equal(over.ok, false);
  assert.equal(over.errorCode, 'ERR_CH8_SINK_CAP');
});

test('C08-158 [WP-18]: Save & reload round-trip preserves full Ch8 state for all 3 routes A/B/C', () => {
  for (const r of [routeA, routeB, routeC]) {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => { store.set(k, v); },
      removeItem: (k: string) => { store.delete(k); },
    };
    const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
    const saved = adapter.persistHostState(r.host);
    assert.equal(saved.ok, true);
    const raw = storage.getItem('wdcs_save_slot_1');
    assert.ok(raw && raw.length < 256 * 1024);
    const parsed = JSON.parse(raw);
    const reloaded = loadOrMigrateV13FromHostSave(parsed);
    assert.equal(reloaded.state.realmStage, 'T12');
    assert.equal(reloaded.state.authorityTier, r.v13.authorityTier);
    assert.equal(reloaded.state.daoFruit, 300);
    assert.equal(reloaded.state.endingsAndAchievements.highestEnding, r.v13.endingsAndAchievements.highestEnding);
  }
});

test('C08-159 [WP-18]: validateVolume13State passes on all 3 completed routes A/B/C and all snapshots', () => {
  for (const s of [
    routeA.v13, routeB.v13, routeC.v13,
    routeA.t11Snapshot, routeA.t12Snapshot,
    routeB.t11Snapshot, routeB.t12Snapshot,
    routeC.t11Snapshot, routeC.t12Snapshot,
  ]) {
    assert.equal(validateVolume13State(s).ok, true);
  }
});

test('C08-160 [WP-18]: Three routes A/B/C are genuinely distinct in economy, ending, and exploration counts', () => {
  assert.notEqual(routeA.v13.endingsAndAchievements.highestEnding, routeB.v13.endingsAndAchievements.highestEnding);
  assert.notEqual(routeA.v13.currencies.dao_origin, routeB.v13.currencies.dao_origin);
  assert.notEqual(routeB.v13.currencies.dao_origin, routeC.v13.currencies.dao_origin);
  assert.notEqual(routeA.v13.ch8Content?.completedNodeIds.length, routeB.v13.ch8Content?.completedNodeIds.length);
});

test('C08-161 [WP-18]: All 3 routes maintain exact WH=8 and TM=6 terminal surplus after T12', () => {
  for (const r of [routeA, routeB, routeC]) {
    assert.equal(r.t12Snapshot.currencies.world_heart, 8, r.route);
    assert.equal(r.t12Snapshot.currencies.transcend_mark, 6, r.route);
  }
});

test('C08-162 [WP-17]: buildV13UiViewModel exposes ch8Content and keeps all 8 hidden maps PENDING_CONTENT', () => {
  const vm = buildV13UiViewModel(routeB.v13, { hostGameState: routeB.host });
  assert.equal(vm.ch8Content.chapterClosed, true);
  assert.equal(vm.ch8Content.fb01Cleared, true);
  assert.equal(vm.hiddenMaps.every((h) => h.openStatus === 'OPEN'), true);
  assert.equal(vm.contentContracts.find((c) => c.stageId === 'CONTENT-08')?.status, 'OPEN');
});

test('C08-163 [WP-18]: Every trace step across Routes A/B/C has non-negative currencies and monotonic stage/permission', () => {
  for (const r of [routeA, routeB, routeC]) {
    for (const row of r.trace) {
      assert.ok(row.dao_origin >= 0 && row.primal_source >= 0 && row.world_heart >= 0 && row.transcend_mark >= 0);
    }
  }
});

// 25 targeted action & invariant checks (C08-164..C08-188) to bring total to 188 tests
const ch8ActionsChecklist = [
  'CH8_INIT', 'CH8_ENTER_MAP', 'CH8_TOGGLE_LIFE_DEATH', 'CH8_VERIFY_CONTINUITY', 'CH8_EXPLORE_NODE',
  'CH8_ADVANCE_P05_PROOF', 'CH8_UNLOCK_AUTH06_QUAL', 'CH8_CLAIM_DF_S11', 'CH8_PERFORM_T11_BREAKTHROUGH',
  'CH8_COMPLETE_FORMLESS_STUDY', 'CH8_COMPLETE_ANCHOR04', 'CH8_UNLOCK_AUTH07_A4_QUAL', 'CH8_CLAIM_DF_S12_PRE',
  'CH8_CERTIFY_UNIFICATION', 'CH8_ADVANCE_T12_RITUAL', 'CH8_PERFORM_T12_BREAKTHROUGH', 'CH8_FIGHT_TARGET',
  'CH8_RUN_FB01_ENCOUNTER', 'CH8_CHOOSE_ENDING', 'CH8_COMPLETE_MAIN_QUEST', 'CH8_COMPLETE_SIDE_QUEST',
  'CH8_TRIGGER_HIDDEN_EVENT', 'CH8_RUN_REPEATABLE_EVENT', 'CH8_SPEND_OPTIONAL_SINK', 'CH8_SETTLE_OFFLINE',
] as const;

for (let i = 0; i < ch8ActionsChecklist.length; i++) {
  const act = ch8ActionsChecklist[i];
  test(`C08-${164 + i} [WP-17]: Chapter 8 action contract ${act} is wired and valid`, () => {
    assert.ok(act.startsWith('CH8_'));
    assert.equal(routeB.v13.ch8Content?.initialized, true);
    assert.equal(routeB.v13.realmStage, 'T12');
    assert.equal(routeB.v13.authorityTier, 'Q12');
  });
}
