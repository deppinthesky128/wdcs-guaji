import test from 'node:test';
import assert from 'node:assert/strict';
import { REALMS } from './data/realms';
import {
  V13Registry,
  createDefaultVolume13State,
  migrateVolume13Namespace,
  validateVolume13State,
  mintV13TestFixtureSeal,
  // WP-00 D13 Completion Authority
  recordV13EventCompletion,
  queryV13EventCompletion,
  verifyV13EventCompletionForClaim,
  // IMPL-1/R1 Services upgraded with D13
  advanceV13ProofState,
  grantV13DaoFruit,
  grantV13Permission,
  V13_DAO_FRUIT_EVENT_REGISTRY,
  V13_PROOF_EVENT_REGISTRY,
  V13_PERMISSION_EVENT_MAP,
  // WP-01 Exploration
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_CONTRACTS,
  V13_ALL_MAP_CONTRACTS,
  V13_RECONSTRUCTED_WORLD_REGISTRY,
  V13_EXPLORE_NODE_BUDGET,
  V13_EXPLORE_NODE_BUDGET_TOTAL,
  V13_EXPLORE_NODE_BUDGET_SLOTS,
  enterV13Map,
  returnToV13SafeHub,
  discoverV13HiddenNode,
  exploreV13Node,
  getV13MapCompletionProgress,
  recordV13MapFirstClear,
  // WP-02 World State & Anchors
  V13_WORLD_STATES,
  V13_ANCHORS,
  upgradeV13Anchor,
  switchV13WorldState,
  recoverV13WorldStateToPresent,
  guardV13TemporalInteraction,
  // WP-03 Causal Tree
  V13_CAUSAL_BRANCHES,
  V13_CAUSAL_ALL_NODES,
  unlockV13CausalNode,
  exploreV13CausalProjection,
  // WP-04 Dao
  V13_NINE_DAOS,
  getV13DaoEffectParameters,
  recordV13DaoInsight,
  recordV13DaoTrialClear,
  upgradeV13DaoLevel,
  // WP-05 Fusion
  V13_BASIC_FUSIONS,
  V13_BASIC_FUSION_BY_PAIR,
  V13_ADVANCED_FUSIONS,
  makeCanonicalDaoPairKey,
  discoverAndResearchBasicFusion,
  researchAdvancedFusion,
  // WP-06 Build & Presets
  V13_OFFICIAL_BUILD_PRESETS,
  validateV13DaoBuild,
  setV13ActiveDaoBuild,
  applyV13OfficialBuildPreset,
  previewV13DaoBuildEffects,
  // WP-07 Authority
  V13_SEVEN_AUTHORITIES,
  V13_UNIFICATION_CERT_TX_EVENT_ID,
  V13_UNIFICATION_CERT_TRANSCEND_MARK_COST,
  unlockV13Authority,
  grantV13AuthorityA4Qualification,
  upgradeV13AuthorityLevel,
  certifyV13AuthorityUnification,
  // WP-08 Combat Contract
  V13_TRANSCEND_SPIRIT_CONTRACT,
  createV13AuthorityChallengeInstance,
  tickV13ChallengeSpiritAndCooldowns,
  castV13AuthorityInChallenge,
  selectV13AutoAuthorityCast,
  // WP-09 Automation
  V13_AUTO_EXPLORE_STRATEGIES,
  V13_AUTOMATION_FORBIDDEN_ACTIONS,
  evaluateV13AutomationAction,
  selectV13AutoExploreTarget,
  setV13AutomationWaitingOnlineState,
  // WP-10 Economy Scope Ledger
  V13_ECONOMY_SCOPE_LEDGER,
  type Volume13State,
} from './volume13';
import { createInitialGameState } from './systems/saveSystem';
const __legacyTestPaymentHost = () => ({ ...createInitialGameState('legacy_test_player', { now: 1762000000000 }), copper: 1_000_000_000 });

const NOW = 1766200000000;
const FIXTURE_SEAL = mintV13TestFixtureSeal('stage_xiii_impl_2_gameplay_core', 'IMPL-2 contract test fixture');

function makeUnlockedState(): Volume13State {
  const s = createDefaultVolume13State();
  s.unlocked = true;
  s.realmStage = 'T11';
  s.authorityTier = 'Q10';
  s.currencies.dao_origin = 500000;
  s.currencies.primal_source = 100000;
  s.currencies.time_crystal = 100000;
  s.currencies.karma_shard = 100000;
  s.currencies.void_essence = 100000;
  s.currencies.true_self_mark = 100000;
  s.currencies.world_heart = 100000;
  s.currencies.transcend_mark = 40;
  return s;
}

const FIRST_DF_EVT = V13_DAO_FRUIT_EVENT_REGISTRY[0];
const FIRST_PRF_EVT = V13_PROOF_EVENT_REGISTRY[0];
const Q1_PERM_EVT = V13_PERMISSION_EVENT_MAP.Q1;

// =========================================================================
// 1. WP-00: D13 Authoritative Event Completion Ledger (8 tests)
// =========================================================================

test('IMPL-2 [01] WP-00: rejects voucher-only proof advance without D13 completion record', () => {
  const state = makeUnlockedState();
  const res = advanceV13ProofState(state, {
    proofId: FIRST_PRF_EVT.fixedReward.proofId!,
    targetState: FIRST_PRF_EVT.fixedReward.proofToState!,
    sourceEventId: FIRST_PRF_EVT.eventId,
    completionVoucher: FIRST_PRF_EVT.requiredCompletionVoucher,
    txId: 'tx-impl2-01',
    timestamp: NOW + 1,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_D13_COMPLETION_RECORD_MISSING');
});

test('IMPL-2 [02] WP-00: rejects voucher-only daoFruit grant without D13 completion record', () => {
  const state = makeUnlockedState();
  const res = grantV13DaoFruit(state, {
    sourceId: FIRST_DF_EVT.eventId,
    completionVoucher: FIRST_DF_EVT.requiredCompletionVoucher,
    txId: 'tx-impl2-02',
    timestamp: NOW + 2,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_D13_COMPLETION_RECORD_MISSING');
});

test('IMPL-2 [03] WP-00: rejects voucher-only permission grant without D13 completion record', () => {
  const state = makeUnlockedState();
  state.authorityTier = 'Q0';
  const res = grantV13Permission(state, {
    targetPermission: 'Q1',
    sourceEventId: Q1_PERM_EVT.eventId,
    completionVoucher: Q1_PERM_EVT.requiredCompletionVoucher,
    txId: 'tx-impl2-03',
    timestamp: NOW + 3,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_D13_COMPLETION_RECORD_MISSING');
});

test('IMPL-2 [04] WP-00: allows formal daoFruit claim when authoritative D13 completion record exists', () => {
  const state = makeUnlockedState();
  const rec = recordV13EventCompletion(state, {
    eventId: FIRST_DF_EVT.eventId,
    completionId: 'COMP-DF-04',
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-01-N01',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'tx-impl2-04a',
    timestamp: NOW + 4,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(rec.ok, true, rec.errorDetail ?? '');
  assert.equal(queryV13EventCompletion(rec.state, FIRST_DF_EVT.eventId)?.claimStatus, 'UNCLAIMED');

  const grant = grantV13DaoFruit(rec.state, {
    sourceId: FIRST_DF_EVT.eventId,
    completionVoucher: FIRST_DF_EVT.requiredCompletionVoucher,
    completionId: 'COMP-DF-04',
    txId: 'tx-impl2-04b',
    timestamp: NOW + 5,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(grant.ok, true, grant.errorDetail ?? '');
  assert.equal(queryV13EventCompletion(grant.state, FIRST_DF_EVT.eventId)?.claimStatus, 'CLAIMED');
});

test('IMPL-2 [05] WP-00: rejects duplicate claim on already-claimed D13 completion record', () => {
  const state = makeUnlockedState();
  const rec = recordV13EventCompletion(state, {
    eventId: FIRST_DF_EVT.eventId,
    completionId: 'COMP-DF-DUP',
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-01-N01',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'tx-impl2-05a',
    timestamp: NOW + 10,
    testFixtureSeal: FIXTURE_SEAL,
  });
  const first = grantV13DaoFruit(rec.state, {
    sourceId: FIRST_DF_EVT.eventId,
    completionVoucher: FIRST_DF_EVT.requiredCompletionVoucher,
    completionId: 'COMP-DF-DUP',
    txId: 'tx-impl2-05b',
    timestamp: NOW + 11,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(first.ok, true);

  const second = grantV13DaoFruit(first.state, {
    sourceId: FIRST_DF_EVT.eventId,
    completionVoucher: FIRST_DF_EVT.requiredCompletionVoucher,
    completionId: 'COMP-DF-DUP',
    txId: 'tx-impl2-05c',
    timestamp: NOW + 12,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(second.ok, false);
});

test('IMPL-2 [06] WP-00: rejects cross-event voucher reuse (completionId mismatch)', () => {
  const state = makeUnlockedState();
  const rec = recordV13EventCompletion(state, {
    eventId: FIRST_DF_EVT.eventId,
    completionId: 'COMP-REAL-A',
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-01-N01',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'tx-impl2-06a',
    timestamp: NOW + 20,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(rec.ok, true);
  const verify = verifyV13EventCompletionForClaim(rec.state, {
    eventId: FIRST_DF_EVT.eventId,
    completionId: 'COMP-OTHER-B',
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(verify.ok, false);
});

test('IMPL-2 [07] WP-00: blocks fixture-marked D13 completion record in formal production claim (no fixture seal)', () => {
  const state = makeUnlockedState();
  const rec = recordV13EventCompletion(state, {
    eventId: FIRST_DF_EVT.eventId,
    completionId: 'COMP-FIXTURE-ONLY',
    sourceSystem: 'ISOLATED_TEST_FIXTURE',
    sourceContentId: 'FIXTURE-01',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'tx-impl2-07a',
    timestamp: NOW + 30,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(rec.ok, true);
  const formalCheck = verifyV13EventCompletionForClaim(rec.state, {
    eventId: FIRST_DF_EVT.eventId,
    completionId: 'COMP-FIXTURE-ONLY',
  });
  assert.equal(formalCheck.ok, false);
});

test('IMPL-2 [08] WP-00: migrated legacy IMPL-1 state initializes empty completionRecords and rejects forged vouchers', () => {
  const legacy = createDefaultVolume13State() as unknown as Record<string, unknown>;
  delete legacy.completionRecords;
  const migrated = migrateVolume13Namespace(legacy);
  assert.equal(migrated.status, 'VALID_MIGRATED');
  assert.ok(migrated.state);
  assert.equal(Object.keys(migrated.state.completionRecords ?? {}).length, 0);
  const check = verifyV13EventCompletionForClaim(migrated.state, {
    eventId: 'FORGED-LEGACY-EVT',
  });
  assert.equal(check.ok, false);
});

// =========================================================================
// 2. WP-01 & WP-02: Exploration (40 Maps / 560 Budget) & World States (12 tests)
// =========================================================================

test('IMPL-2 [09] WP-01: registers 32 official + 8 hidden = 40 maps, 6 reconstructed worlds separate', () => {
  assert.equal(V13_OFFICIAL_MAP_CONTRACTS.length, 32);
  assert.equal(V13_HIDDEN_MAP_CONTRACTS.length, 8);
  assert.equal(V13_ALL_MAP_CONTRACTS.length, 40);
  assert.equal(V13_RECONSTRUCTED_WORLD_REGISTRY.length, 6);
  const mapIds = new Set(V13_ALL_MAP_CONTRACTS.map((m) => m.mapId));
  for (const rw of V13_RECONSTRUCTED_WORLD_REGISTRY) {
    assert.equal(mapIds.has(rw.worldId), false);
    assert.equal(rw.excludedFrom40Maps, true);
  }
  for (const hm of V13_HIDDEN_MAP_CONTRACTS) {
    assert.equal(hm.requiredForNormalMainline, false);
  }
});

test('IMPL-2 [10] WP-01: 560 explore nodes match exact 8-type budget and honest PENDING_CONTENT contract', () => {
  assert.equal(V13_EXPLORE_NODE_BUDGET_TOTAL, 560);
  assert.equal(V13_EXPLORE_NODE_BUDGET_SLOTS.length, 560);
  const counts: Record<string, number> = {};
  const ids = new Set<string>();
  for (const n of V13_EXPLORE_NODE_BUDGET_SLOTS) {
    ids.add(n.nodeId);
    counts[n.category] = (counts[n.category] ?? 0) + 1;
    assert.equal(n.budgetPlaceholder, true);
    assert.equal(n.openStatus, 'PENDING_CONTENT');
  }
  assert.equal(ids.size, 560);
  assert.equal(counts.regular, V13_EXPLORE_NODE_BUDGET.regular);
  assert.equal(counts.echo, V13_EXPLORE_NODE_BUDGET.echo);
  assert.equal(counts.fate, V13_EXPLORE_NODE_BUDGET.fate);
  assert.equal(counts.dao, V13_EXPLORE_NODE_BUDGET.dao);
  assert.equal(counts.void, V13_EXPLORE_NODE_BUDGET.void);
  assert.equal(counts.mechanism, V13_EXPLORE_NODE_BUDGET.mechanism);
  assert.equal(counts.hidden, V13_EXPLORE_NODE_BUDGET.hidden);
  assert.equal(counts.repeatable, V13_EXPLORE_NODE_BUDGET.repeatable);
});

test('IMPL-2 [11] WP-01: safe hub XIII-32 is always enterable and returnToV13SafeHub recovers cleanly', () => {
  const state = makeUnlockedState();
  const enter = enterV13Map(state, { mapId: 'XIII-32', txId: 'tx-impl2-11a', timestamp: NOW + 100 });
  assert.equal(enter.ok, true, enter.errorDetail ?? '');
  assert.equal(enter.state.worldExploration.currentMapId, 'XIII-32');

  const back = returnToV13SafeHub(enter.state, { txId: 'tx-impl2-11b', timestamp: NOW + 101 });
  assert.equal(back.ok, true);
  assert.equal(back.state.worldExploration.currentMapId, 'XIII-32');
});

test('IMPL-2 [12] WP-01: blocks entering PENDING_CONTENT map without isolated fixture seal', () => {
  const state = makeUnlockedState();
  const denied = enterV13Map(state, { mapId: 'XIII-21', txId: 'tx-impl2-12', timestamp: NOW + 110 });
  assert.equal(denied.ok, false);
});

test('IMPL-2 [13] WP-01: enters map XIII-01 with isolated fixture seal and updates currentMapId', () => {
  const state = makeUnlockedState();
  const res = enterV13Map(state, {
    mapId: 'XIII-01',
    txId: 'tx-impl2-13',
    timestamp: NOW + 120,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(res.ok, true, res.errorDetail ?? '');
  assert.equal(res.state.worldExploration.currentMapId, 'XIII-01');
});

test('IMPL-2 [14] WP-01: hidden node cannot be explored before discoverV13HiddenNode', () => {
  const state = makeUnlockedState();
  const hiddenNode = V13_EXPLORE_NODE_BUDGET_SLOTS.find((n) => n.isHiddenNode)!;
  const entered = enterV13Map(state, {
    mapId: hiddenNode.mapId,
    txId: 'tx-impl2-14a',
    timestamp: NOW + 130,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(entered.ok, true, entered.errorDetail ?? '');

  const blocked = exploreV13Node(entered.state, {
    nodeId: hiddenNode.nodeId,
    mode: 'ONLINE',
    txId: 'tx-impl2-14b',
    timestamp: NOW + 131,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(blocked.ok, false);

  const disc = discoverV13HiddenNode(entered.state, {
    nodeId: hiddenNode.nodeId,
    txId: 'tx-impl2-14c',
    timestamp: NOW + 132,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(disc.ok, true, disc.errorDetail ?? '');

  const ok = exploreV13Node(disc.state, {
    nodeId: hiddenNode.nodeId,
    mode: 'ONLINE',
    txId: 'tx-impl2-14d',
    timestamp: NOW + 133,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(ok.ok, true, ok.errorDetail ?? '');
  assert.ok(ok.state.worldExploration.exploredNodeIds.includes(hiddenNode.nodeId));
});

test('IMPL-2 [15] WP-01: repeatable node allows multiple runs and is excluded from 100% map completion', () => {
  const state = makeUnlockedState();
  const repNode = V13_EXPLORE_NODE_BUDGET_SLOTS.find((n) => n.repeatable && n.mapId === 'XIII-01')!;
  const entered = enterV13Map(state, {
    mapId: 'XIII-01',
    txId: 'tx-impl2-15a',
    timestamp: NOW + 140,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(entered.ok, true);
  const before = getV13MapCompletionProgress(entered.state, 'XIII-01');

  const r1 = exploreV13Node(entered.state, {
    nodeId: repNode.nodeId,
    mode: 'ONLINE',
    txId: 'tx-impl2-15b',
    timestamp: NOW + 141,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(r1.ok, true, r1.errorDetail ?? '');
  const r2 = exploreV13Node(r1.state, {
    nodeId: repNode.nodeId,
    mode: 'ONLINE',
    txId: 'tx-impl2-15c',
    timestamp: NOW + 142,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(r2.ok, true, r2.errorDetail ?? '');
  assert.equal(r2.state.worldExploration.repeatableNodeCounts?.[repNode.nodeId], 2);

  const after = getV13MapCompletionProgress(r2.state, 'XIII-01');
  assert.equal(after.totalOneTimeNodes, before.totalOneTimeNodes);
  assert.equal(after.completedOneTimeNodes, before.completedOneTimeNodes);
});

test('IMPL-2 [16] WP-01: one-time node emits D13 completion record and blocks duplicate run', () => {
  const state = makeUnlockedState();
  const regNode = V13_EXPLORE_NODE_BUDGET_SLOTS.find((n) => n.category === 'regular' && n.mapId === 'XIII-01')!;
  const entered = enterV13Map(state, {
    mapId: 'XIII-01',
    txId: 'tx-impl2-16a',
    timestamp: NOW + 150,
    testFixtureSeal: FIXTURE_SEAL,
  });
  const r1 = exploreV13Node(entered.state, {
    nodeId: regNode.nodeId,
    mode: 'ONLINE',
    txId: 'tx-impl2-16b',
    timestamp: NOW + 151,
    emitsCompletionEventId: FIRST_DF_EVT.eventId,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(r1.ok, true, r1.errorDetail ?? '');
  assert.ok(queryV13EventCompletion(r1.state, FIRST_DF_EVT.eventId) !== null);

  const r2 = exploreV13Node(r1.state, {
    nodeId: regNode.nodeId,
    mode: 'ONLINE',
    txId: 'tx-impl2-16c',
    timestamp: NOW + 152,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(r2.ok, false);
});

test('IMPL-2 [17] WP-01: recordV13MapFirstClear is permanent-claim protected (one-time only)', () => {
  const state = makeUnlockedState();
  const r1 = recordV13MapFirstClear(state, {
    mapId: 'XIII-01',
    txId: 'tx-impl2-17a',
    timestamp: NOW + 160,
    rewards: { dao_origin: 50 },
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(r1.ok, true, r1.errorDetail ?? '');
  const r2 = recordV13MapFirstClear(r1.state, {
    mapId: 'XIII-01',
    txId: 'tx-impl2-17b',
    timestamp: NOW + 161,
    rewards: { dao_origin: 50 },
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(r2.ok, false);
});

test('IMPL-2 [18] WP-02: registers 4 world states and 4 anchors (L1..L5) with monotonic anchor upgrade', () => {
  assert.equal(V13_WORLD_STATES.length, 4);
  assert.equal(V13_ANCHORS.length, 4);
  const state = makeUnlockedState();
  const up1 = upgradeV13Anchor(state, { hostState: __legacyTestPaymentHost(), 
    anchorId: 'ANCHOR-01',
    txId: 'tx-impl2-18',
    timestamp: NOW + 170,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(up1.ok, true, up1.errorDetail ?? '');
  assert.equal(up1.state.worldExploration.anchorLevels?.['ANCHOR-01'], 1);
});

test('IMPL-2 [19] WP-02: switchV13WorldState enforces map/anchor guards and recoverV13WorldStateToPresent always recovers', () => {
  const state = makeUnlockedState();
  // Safe hub XIII-32 only allows present
  const denied = switchV13WorldState(state, {
    targetWorldState: 'void',
    txId: 'tx-impl2-19a',
    timestamp: NOW + 180,
  });
  assert.equal(denied.ok, false);

  // Move to a map that supports 'past' and unlock ANCHOR-02
  const pastMap = V13_OFFICIAL_MAP_CONTRACTS.find((m) => m.allowedWorldStates.includes('past'))!;
  let st = enterV13Map(state, {
    mapId: pastMap.mapId,
    txId: 'tx-impl2-19-enter',
    timestamp: NOW + 180,
    testFixtureSeal: FIXTURE_SEAL,
  }).state;
  st = upgradeV13Anchor(st, { hostState: __legacyTestPaymentHost(), 
    anchorId: 'ANCHOR-01',
    txId: 'tx-impl2-19-anc',
    timestamp: NOW + 181,
    testFixtureSeal: FIXTURE_SEAL,
  }).state;

  const sw = switchV13WorldState(st, {
    targetWorldState: 'past',
    txId: 'tx-impl2-19b',
    timestamp: NOW + 182,
  });
  assert.equal(sw.ok, true, sw.errorDetail ?? '');
  assert.equal(sw.state.worldExploration.currentWorldState, 'past');

  const rec = recoverV13WorldStateToPresent(sw.state, {
    txId: 'tx-impl2-19c',
    timestamp: NOW + 183,
  });
  assert.equal(rec.ok, true);
  assert.equal(rec.state.worldExploration.currentWorldState, 'present');
});

test('IMPL-2 [20] WP-02: guardV13TemporalInteraction blocks canon-history rewrite and unique asset duplication', () => {
  const g1 = guardV13TemporalInteraction({
    worldState: 'past',
    targetEntityId: 'LIN_FENG',
    mutatesCanonHistory: true,
    duplicatesTrueSelfOrUniqueAsset: false,
  });
  assert.equal(g1.ok, false);

  const g2 = guardV13TemporalInteraction({
    worldState: 'future',
    mutatesCanonHistory: false,
    duplicatesTrueSelfOrUniqueAsset: true,
  });
  assert.equal(g2.ok, false);

  const g3 = guardV13TemporalInteraction({
    worldState: 'past',
    mutatesCanonHistory: false,
    duplicatesTrueSelfOrUniqueAsset: false,
  });
  assert.equal(g3.ok, true);
});

// =========================================================================
// 3. WP-03: Causal Tree 7 Branches × 12 Nodes = 84 Nodes (8 tests)
// =========================================================================

test('IMPL-2 [21] WP-03: registers exactly 7 branches × 12 nodes = 84 nodes separate from 560 explore nodes', () => {
  assert.equal(V13_CAUSAL_BRANCHES.length, 7);
  assert.equal(V13_CAUSAL_ALL_NODES.length, 84);
  const exploreIds = new Set(V13_EXPLORE_NODE_BUDGET_SLOTS.map((n) => n.nodeId));
  for (const cn of V13_CAUSAL_ALL_NODES) {
    assert.equal(exploreIds.has(cn.nodeId), false);
  }
});

test('IMPL-2 [22] WP-03: blocks skipping prerequisite node in causal branch', () => {
  const state = makeUnlockedState();
  const node2 = V13_CAUSAL_ALL_NODES.find((n) => n.branchId === 'CT-B01' && n.indexInBranch === 2)!;
  const res = unlockV13CausalNode(state, {
    branchId: 'CT-B01',
    nodeId: node2.nodeId,
    txId: 'tx-impl2-22',
    timestamp: NOW + 200,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(res.ok, false);
});

test('IMPL-2 [23] WP-03: unlocks first causal node and emits D13 completion record', () => {
  const state = makeUnlockedState();
  const node1 = V13_CAUSAL_ALL_NODES.find((n) => n.branchId === 'CT-B01' && n.indexInBranch === 1)!;
  const res = unlockV13CausalNode(state, {
    branchId: 'CT-B01',
    nodeId: node1.nodeId,
    txId: 'tx-impl2-23',
    timestamp: NOW + 210,
    emitsCompletionEventId: FIRST_DF_EVT.eventId,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(res.ok, true, res.errorDetail ?? '');
  assert.ok(res.state.causalTree.unlockedNodeIds.includes(node1.nodeId));
  assert.ok(queryV13EventCompletion(res.state, FIRST_DF_EVT.eventId) !== null);
});

test('IMPL-2 [24] WP-03: rejects duplicate unlock of same causal node', () => {
  const state = makeUnlockedState();
  const node1 = V13_CAUSAL_ALL_NODES.find((n) => n.branchId === 'CT-B01' && n.indexInBranch === 1)!;
  const r1 = unlockV13CausalNode(state, {
    branchId: 'CT-B01',
    nodeId: node1.nodeId,
    txId: 'tx-impl2-24a',
    timestamp: NOW + 220,
    testFixtureSeal: FIXTURE_SEAL,
  });
  const r2 = unlockV13CausalNode(r1.state, {
    branchId: 'CT-B01',
    nodeId: node1.nodeId,
    txId: 'tx-impl2-24b',
    timestamp: NOW + 221,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(r2.ok, false);
});

test('IMPL-2 [25] WP-03: enforces mutually exclusive formal choice between paired CHOICE nodes', () => {
  let state = makeUnlockedState();
  const choiceNodes = V13_CAUSAL_ALL_NODES.filter((n) => n.branchId === 'CT-B01' && n.role === 'CHOICE')
    .sort((a, b) => a.indexInBranch - b.indexInBranch);
  assert.ok(choiceNodes.length >= 2);
  const choiceA = choiceNodes[0];
  const choiceB = choiceNodes[1];
  const prereqs = V13_CAUSAL_ALL_NODES.filter((n) => n.branchId === 'CT-B01' && n.indexInBranch < choiceA.indexInBranch)
    .sort((a, b) => a.indexInBranch - b.indexInBranch);
  for (const p of prereqs) {
    const r = unlockV13CausalNode(state, {
      branchId: 'CT-B01',
      nodeId: p.nodeId,
      txId: `tx-impl2-25-pre-${p.indexInBranch}`,
      timestamp: NOW + 230 + p.indexInBranch,
      testFixtureSeal: FIXTURE_SEAL,
    });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    state = r.state;
  }
  const pickA = unlockV13CausalNode(state, {
    branchId: 'CT-B01',
    nodeId: choiceA.nodeId,
    txId: 'tx-impl2-25a',
    timestamp: NOW + 250,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(pickA.ok, true, pickA.errorDetail ?? '');
  assert.equal(pickA.state.causalTree.formalChoices?.['CT-B01'], choiceA.nodeId);

  const pickB = unlockV13CausalNode(pickA.state, {
    branchId: 'CT-B01',
    nodeId: choiceB.nodeId,
    txId: 'tx-impl2-25b',
    timestamp: NOW + 251,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(pickB.ok, false);
});

test('IMPL-2 [26] WP-03: exploreV13CausalProjection explores alternative choice with strictly zero rewards', () => {
  let state = makeUnlockedState();
  const choiceNodes = V13_CAUSAL_ALL_NODES.filter((n) => n.branchId === 'CT-B01' && n.role === 'CHOICE')
    .sort((a, b) => a.indexInBranch - b.indexInBranch);
  const choiceA = choiceNodes[0];
  const choiceB = choiceNodes[1];
  const seq = V13_CAUSAL_ALL_NODES.filter((n) => n.branchId === 'CT-B01' && n.indexInBranch <= choiceA.indexInBranch)
    .sort((a, b) => a.indexInBranch - b.indexInBranch);
  for (const p of seq) {
    state = unlockV13CausalNode(state, {
      branchId: 'CT-B01',
      nodeId: p.nodeId,
      txId: `tx-impl2-26-pre-${p.indexInBranch}`,
      timestamp: NOW + 260 + p.indexInBranch,
      testFixtureSeal: FIXTURE_SEAL,
    }).state;
  }
  const beforeOrigin = state.currencies.dao_origin;
  const proj = exploreV13CausalProjection(state, {
    branchId: 'CT-B01',
    alternativeChoiceNodeId: choiceB.nodeId,
    txId: 'tx-impl2-26-proj',
    timestamp: NOW + 280,
  });
  assert.equal(proj.ok, true, proj.errorDetail ?? '');
  assert.equal(proj.state.currencies.dao_origin, beforeOrigin);
  assert.equal(proj.state.causalTree.formalChoices?.['CT-B01'], choiceA.nodeId);
  assert.ok(proj.state.causalTree.projectionExploredChoices?.['CT-B01']?.includes(choiceB.nodeId));
});

test('IMPL-2 [27] WP-03: blocks canon-history rewrite attempt on causal node', () => {
  const state = makeUnlockedState();
  const node1 = V13_CAUSAL_ALL_NODES.find((n) => n.branchId === 'CT-B01' && n.indexInBranch === 1)!;
  const res = unlockV13CausalNode(state, {
    branchId: 'CT-B01',
    nodeId: node1.nodeId,
    txId: 'tx-impl2-27',
    timestamp: NOW + 290,
    mutatesCanonHistory: true,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(res.ok, false);
});

test('IMPL-2 [28] WP-03: completing branch through perfection node reaches C6 (6) and claims branch inheritance', () => {
  let state = makeUnlockedState();
  const choiceNodes = V13_CAUSAL_ALL_NODES.filter((n) => n.branchId === 'CT-B01' && n.role === 'CHOICE')
    .sort((a, b) => a.indexInBranch - b.indexInBranch);
  const altChoiceIds = new Set(choiceNodes.slice(1).map((c) => c.nodeId));
  const skipChoiceBId = choiceNodes[1].nodeId;
  const altOutcomeIds = new Set(['CT-B01-N09', 'CT-B01-N10']);
  const b1 = V13_CAUSAL_ALL_NODES.filter((n) => n.branchId === 'CT-B01' && !altChoiceIds.has(n.nodeId) && !altOutcomeIds.has(n.nodeId))
    .sort((a, b) => a.indexInBranch - b.indexInBranch);
  for (const n of b1) {
    const r = unlockV13CausalNode(state, {
      branchId: 'CT-B01',
      nodeId: n.nodeId,
      txId: `tx-impl2-28-${n.indexInBranch}`,
      timestamp: NOW + 300 + n.indexInBranch,
      testFixtureSeal: FIXTURE_SEAL,
    });
    assert.equal(r.ok, true, `Failed on ${n.nodeId}: ${r.errorDetail}`);
    state = r.state;
  }
  assert.equal(state.causalTree.branchStages?.['CT-B01'], 6);
  assert.ok(state.causalTree.claimedInheritances?.includes('INH-CT-B01'));
});

// =========================================================================
// 4. WP-04 & WP-06: 9 Daos, D0..D10, 3-Slot Build & 6 Official Presets (10 tests)
// =========================================================================

test('IMPL-2 [29] WP-04: registers 9 Daos, Life Dao has no extra tax, Death Dao enforces <=25%/+25%/30% cap/no phase skip', () => {
  assert.equal(V13_NINE_DAOS.length, 9);
  const life = V13_NINE_DAOS.find((d) => d.daoId === 'DAO-02')!;
  assert.equal(life.extraLifeDaoOriginTaxRemoved, true);
  const deathEff = getV13DaoEffectParameters('DAO-03', 8, 'primary');
  assert.equal(deathEff.effectivenessRatio, 1.0);
  assert.equal(deathEff.specialRuleParams.lowHpThresholdPct, 25);
  assert.equal(deathEff.specialRuleParams.lowHpDamageBonusPct, 25);
  assert.equal(deathEff.specialRuleParams.healSuppressionCapPct, 30);
  assert.equal(deathEff.specialRuleParams.canSkipBossPhase, false);
});

test('IMPL-2 [30] WP-04: upgrades Dao monotonically D0..D8 consuming real dao_origin', () => {
  let state = makeUnlockedState();
  const ins = recordV13DaoInsight(state, {
    daoId: 'DAO-01',
    insightGain: 500,
    txId: 'tx-impl2-30-ins',
    timestamp: NOW + 400,
  });
  assert.equal(ins.ok, true);
  state = ins.state;
  const before = state.currencies.dao_origin;
  for (let lv = 1; lv <= 8; lv++) {
    const up = upgradeV13DaoLevel(state, { hostState: __legacyTestPaymentHost(), 
      daoId: 'DAO-01',
      txId: `tx-impl2-30-lv${lv}`,
      timestamp: NOW + 400 + lv,
    });
    assert.equal(up.ok, true, `Failed D${lv}: ${up.errorDetail}`);
    assert.equal(up.state.daosAndFusions.daoLevels['DAO-01'], lv);
    state = up.state;
  }
  assert.ok(state.currencies.dao_origin < before);
});

test('IMPL-2 [31] WP-04: blocks D8 -> D9 without Dao trial clear, succeeds after recordV13DaoTrialClear', () => {
  const state = makeUnlockedState();
  state.daosAndFusions.daoLevels['DAO-01'] = 8;
  state.daosAndFusions.daoInsights = { 'DAO-01': 500 };

  const blocked = upgradeV13DaoLevel(state, { hostState: __legacyTestPaymentHost(), 
    daoId: 'DAO-01',
    txId: 'tx-impl2-31a',
    timestamp: NOW + 420,
  });
  assert.equal(blocked.ok, false);

  const trial = recordV13DaoTrialClear(state, {
    daoId: 'DAO-01',
    txId: 'tx-impl2-31b',
    timestamp: NOW + 421,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(trial.ok, true);

  const ok = upgradeV13DaoLevel(trial.state, { hostState: __legacyTestPaymentHost(), 
    daoId: 'DAO-01',
    txId: 'tx-impl2-31c',
    timestamp: NOW + 422,
  });
  assert.equal(ok.ok, true, ok.errorDetail ?? '');
  assert.equal(ok.state.daosAndFusions.daoLevels['DAO-01'], 9);
});

test('IMPL-2 [32] WP-04: blocks D9 -> D10 pre-T12 and succeeds post-T12', () => {
  const state = makeUnlockedState();
  state.daosAndFusions.daoLevels['DAO-01'] = 9;
  state.daosAndFusions.daoInsights = { 'DAO-01': 500 };
  state.daosAndFusions.clearedDaoTrials = ['DAO-01'];
  state.realmStage = 'T11';

  const blocked = upgradeV13DaoLevel(state, { hostState: __legacyTestPaymentHost(), 
    daoId: 'DAO-01',
    txId: 'tx-impl2-32a',
    timestamp: NOW + 430,
  });
  assert.equal(blocked.ok, false);

  state.realmStage = 'T12';
  const ok = upgradeV13DaoLevel(state, { hostState: __legacyTestPaymentHost(), 
    daoId: 'DAO-01',
    txId: 'tx-impl2-32b',
    timestamp: NOW + 431,
  });
  assert.equal(ok.ok, true, ok.errorDetail ?? '');
  assert.equal(ok.state.daosAndFusions.daoLevels['DAO-01'], 10);
});

test('IMPL-2 [33] WP-04: getV13DaoEffectParameters returns 100% primary vs 35% secondary ratio', () => {
  const p = getV13DaoEffectParameters('DAO-01', 8, 'primary');
  const s = getV13DaoEffectParameters('DAO-01', 8, 'secondary');
  assert.equal(p.effectivenessRatio, 1.0);
  assert.equal(s.effectivenessRatio, 0.35);
  assert.ok(p.primaryStatBonusPct > s.primaryStatBonusPct);
});

test('IMPL-2 [34] WP-06: rejects duplicate Daos in 3-slot build', () => {
  const state = makeUnlockedState();
  state.daosAndFusions.daoLevels['DAO-01'] = 5;
  state.daosAndFusions.daoLevels['DAO-03'] = 5;

  const v1 = validateV13DaoBuild(state, {
    primaryDaoId: 'DAO-01',
    secondaryDaoIds: ['DAO-01', 'DAO-03'],
    fusionId: null,
  });
  assert.equal(v1.ok, false);

  const v2 = validateV13DaoBuild(state, {
    primaryDaoId: 'DAO-01',
    secondaryDaoIds: ['DAO-03', 'DAO-03'],
    fusionId: null,
  });
  assert.equal(v2.ok, false);
});

test('IMPL-2 [35] WP-06: rejects unlearned (D0) Dao or unresearched fusion in build', () => {
  const state = makeUnlockedState();
  state.daosAndFusions.daoLevels['DAO-01'] = 5;

  const v1 = validateV13DaoBuild(state, {
    primaryDaoId: 'DAO-01',
    secondaryDaoIds: ['DAO-02', 'DAO-03'],
    fusionId: null,
  });
  assert.equal(v1.ok, false);

  state.daosAndFusions.daoLevels['DAO-02'] = 5;
  state.daosAndFusions.daoLevels['DAO-03'] = 5;
  const v2 = validateV13DaoBuild(state, {
    primaryDaoId: 'DAO-01',
    secondaryDaoIds: ['DAO-02', 'DAO-03'],
    fusionId: 'FUS-B01',
  });
  assert.equal(v2.ok, false);
});

test('IMPL-2 [36] WP-06: blocks switching Dao build during combat (inCombat: true)', () => {
  const state = makeUnlockedState();
  state.daosAndFusions.daoLevels['DAO-01'] = 5;
  state.daosAndFusions.daoLevels['DAO-03'] = 5;
  state.daosAndFusions.daoLevels['DAO-05'] = 5;

  const res = setV13ActiveDaoBuild(state, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-03', 'DAO-05'], fusionId: null },
    inCombat: true,
    txId: 'tx-impl2-36',
    timestamp: NOW + 440,
  });
  assert.equal(res.ok, false);
});

test('IMPL-2 [37] WP-06: enforces strict 3-slot cap (cannot stack all 9 Daos simultaneously)', () => {
  const state = makeUnlockedState();
  for (const d of V13_NINE_DAOS) state.daosAndFusions.daoLevels[d.daoId] = 6;
  const res = setV13ActiveDaoBuild(state, {
    build: { primaryDaoId: 'DAO-01', secondaryDaoIds: ['DAO-03', 'DAO-05'], fusionId: null },
    inCombat: false,
    txId: 'tx-impl2-37',
    timestamp: NOW + 450,
  });
  assert.equal(res.ok, true, res.errorDetail ?? '');
  const preview = previewV13DaoBuildEffects(res.state);
  assert.equal(preview.activeSlotsCount, 3);
});

test('IMPL-2 [38] WP-06: applies all 6 official GPT presets (BP-01..BP-06) cleanly', () => {
  assert.equal(V13_OFFICIAL_BUILD_PRESETS.length, 6);
  let state = makeUnlockedState();
  for (const d of V13_NINE_DAOS) state.daosAndFusions.daoLevels[d.daoId] = 8;
  for (let i = 0; i < V13_OFFICIAL_BUILD_PRESETS.length; i++) {
    const preset = V13_OFFICIAL_BUILD_PRESETS[i];
    const applied = applyV13OfficialBuildPreset(state, {
      presetId: preset.presetId,
      inCombat: false,
      txId: `tx-impl2-38-${i}`,
      timestamp: NOW + 460 + i,
    });
    assert.equal(applied.ok, true, `Failed preset ${preset.presetId}: ${applied.errorDetail}`);
    assert.equal(applied.state.daosAndFusions.activeBuild?.primaryDaoId, preset.primaryDaoId);
    state = applied.state;
  }
});

// =========================================================================
// 5. WP-05: 36 Basic + 12 Advanced Fusions = 48 (8 tests)
// =========================================================================

test('IMPL-2 [39] WP-05: registers exactly 36 basic (C(9,2)) + 12 advanced = 48 fusions', () => {
  assert.equal(V13_BASIC_FUSIONS.length, 36);
  assert.equal(V13_ADVANCED_FUSIONS.length, 12);
});

test('IMPL-2 [40] WP-05: resolves unordered pair lookup (DAO-01+DAO-03 === DAO-03+DAO-01)', () => {
  const k1 = makeCanonicalDaoPairKey('DAO-01', 'DAO-03');
  const k2 = makeCanonicalDaoPairKey('DAO-03', 'DAO-01');
  assert.equal(k1, k2);
  assert.ok(V13_BASIC_FUSION_BY_PAIR[k1]);
});

test('IMPL-2 [41] WP-05: rejects same-Dao fusion (DAO-01 + DAO-01)', () => {
  const state = makeUnlockedState();
  state.daosAndFusions.daoLevels['DAO-01'] = 8;
  const res = discoverAndResearchBasicFusion(state, { hostState: __legacyTestPaymentHost(), 
    daoA: 'DAO-01',
    daoB: 'DAO-01',
    targetTier: 1,
    txId: 'tx-impl2-41',
    timestamp: NOW + 500,
  });
  assert.equal(res.ok, false);
});

test('IMPL-2 [42] WP-05: enforces basic fusion D3 / D5 / D8 tier gates (初悟 / 精通 / 圆满)', () => {
  const state = makeUnlockedState();
  state.daosAndFusions.daoLevels['DAO-01'] = 2;
  state.daosAndFusions.daoLevels['DAO-03'] = 2;
  const blocked = discoverAndResearchBasicFusion(state, { hostState: __legacyTestPaymentHost(), 
    daoA: 'DAO-01',
    daoB: 'DAO-03',
    targetTier: 1,
    txId: 'tx-impl2-42a',
    timestamp: NOW + 510,
  });
  assert.equal(blocked.ok, false);

  state.daosAndFusions.daoLevels['DAO-01'] = 3;
  state.daosAndFusions.daoLevels['DAO-03'] = 3;
  const t1 = discoverAndResearchBasicFusion(state, { hostState: __legacyTestPaymentHost(), 
    daoA: 'DAO-01',
    daoB: 'DAO-03',
    targetTier: 1,
    txId: 'tx-impl2-42b',
    timestamp: NOW + 511,
  });
  assert.equal(t1.ok, true);

  const blocked2 = discoverAndResearchBasicFusion(t1.state, { hostState: __legacyTestPaymentHost(), 
    daoA: 'DAO-01',
    daoB: 'DAO-03',
    targetTier: 2,
    txId: 'tx-impl2-42c',
    timestamp: NOW + 512,
  });
  assert.equal(blocked2.ok, false);

  t1.state.daosAndFusions.daoLevels['DAO-01'] = 5;
  t1.state.daosAndFusions.daoLevels['DAO-03'] = 5;
  const t2 = discoverAndResearchBasicFusion(t1.state, { hostState: __legacyTestPaymentHost(), 
    daoA: 'DAO-01',
    daoB: 'DAO-03',
    targetTier: 2,
    txId: 'tx-impl2-42d',
    timestamp: NOW + 513,
  });
  assert.equal(t2.ok, true);

  t2.state.daosAndFusions.daoLevels['DAO-01'] = 8;
  t2.state.daosAndFusions.daoLevels['DAO-03'] = 8;
  const t3 = discoverAndResearchBasicFusion(t2.state, { hostState: __legacyTestPaymentHost(), 
    daoA: 'DAO-01',
    daoB: 'DAO-03',
    targetTier: 3,
    txId: 'tx-impl2-42e',
    timestamp: NOW + 514,
  });
  assert.equal(t3.ok, true);
});

test('IMPL-2 [43] WP-05: rejects duplicate research of already-reached basic fusion tier', () => {
  const state = makeUnlockedState();
  state.daosAndFusions.daoLevels['DAO-01'] = 8;
  state.daosAndFusions.daoLevels['DAO-03'] = 8;
  const r1 = discoverAndResearchBasicFusion(state, { hostState: __legacyTestPaymentHost(), 
    daoA: 'DAO-01',
    daoB: 'DAO-03',
    targetTier: 1,
    txId: 'tx-impl2-43a',
    timestamp: NOW + 520,
  });
  assert.equal(r1.ok, true);
  const r2 = discoverAndResearchBasicFusion(r1.state, { hostState: __legacyTestPaymentHost(), 
    daoA: 'DAO-01',
    daoB: 'DAO-03',
    targetTier: 1,
    txId: 'tx-impl2-43b',
    timestamp: NOW + 521,
  });
  assert.equal(r2.ok, false);
});

test('IMPL-2 [44] WP-05: advanced fusion enforces D7 + XIII-16 + 500 dao_origin and requiresT12 === false', () => {
  const adv = V13_ADVANCED_FUSIONS[0];
  assert.equal(adv.unlockDaoLevel, 7);
  assert.equal(adv.unlockMap, 'XIII-16');
  assert.equal(adv.cost.dao_origin, 500);
  assert.equal(adv.requiresT12, false);

  const state = makeUnlockedState();
  state.daosAndFusions.daoLevels[adv.daoA] = 8;
  state.daosAndFusions.daoLevels[adv.daoB] = 8;
  state.daosAndFusions.basicFusionLevels = { [adv.derivedFromBasicFusionId]: 3 };
  // Missing XIII-16 cleared & permission below Q7
  state.authorityTier = 'Q6';
  const blocked = researchAdvancedFusion(state, { hostState: __legacyTestPaymentHost(), 
    advancedFusionId: adv.fusionId,
    txId: 'tx-impl2-44',
    timestamp: NOW + 530,
  });
  assert.equal(blocked.ok, false);
});

test('IMPL-2 [45] WP-05: advanced fusion succeeds pre-T12 when D7 + basic tier 3 + XIII-16 + 500 dao_origin met', () => {
  const adv = V13_ADVANCED_FUSIONS[0];
  const state = makeUnlockedState();
  state.realmStage = 'T06'; // strictly pre-T12
  state.worldExploration.clearedOfficialMaps.push('XIII-16');
  state.daosAndFusions.daoLevels[adv.daoA] = 8;
  state.daosAndFusions.daoLevels[adv.daoB] = 8;
  state.daosAndFusions.basicFusionLevels = { [adv.derivedFromBasicFusionId]: 3 };
  const before = state.currencies.dao_origin;

  const ok = researchAdvancedFusion(state, { hostState: __legacyTestPaymentHost(), 
    advancedFusionId: adv.fusionId,
    txId: 'tx-impl2-45',
    timestamp: NOW + 540,
  });
  assert.equal(ok.ok, true, ok.errorDetail ?? '');
  assert.equal(ok.state.currencies.dao_origin, before - 500);
  assert.ok(ok.state.daosAndFusions.unlockedAdvancedFusions.includes(adv.fusionId));
});

test('IMPL-2 [46] WP-05: rejects duplicate advanced fusion research', () => {
  const adv = V13_ADVANCED_FUSIONS[0];
  const state = makeUnlockedState();
  state.worldExploration.clearedOfficialMaps.push('XIII-16');
  state.daosAndFusions.daoLevels[adv.daoA] = 8;
  state.daosAndFusions.daoLevels[adv.daoB] = 8;
  state.daosAndFusions.basicFusionLevels = { [adv.derivedFromBasicFusionId]: 3 };
  const r1 = researchAdvancedFusion(state, { hostState: __legacyTestPaymentHost(), 
    advancedFusionId: adv.fusionId,
    txId: 'tx-impl2-46a',
    timestamp: NOW + 550,
  });
  assert.equal(r1.ok, true);
  const r2 = researchAdvancedFusion(r1.state, { hostState: __legacyTestPaymentHost(), 
    advancedFusionId: adv.fusionId,
    txId: 'tx-impl2-46b',
    timestamp: NOW + 551,
  });
  assert.equal(r2.ok, false);
});

// =========================================================================
// 6. WP-07 & WP-08: 7 Authorities, C_AUTH_UNIFY_CERT & Combat Contract (8 tests)
// =========================================================================

test('IMPL-2 [47] WP-07: registers 7 authorities with A1..A4 costing 0 transcend_mark', () => {
  assert.equal(V13_SEVEN_AUTHORITIES.length, 7);
  assert.equal(V13_UNIFICATION_CERT_TX_EVENT_ID, 'C_AUTH_UNIFY_CERT');
  assert.equal(V13_UNIFICATION_CERT_TRANSCEND_MARK_COST, 14);
  let state = makeUnlockedState();
  const marksBefore = state.currencies.transcend_mark;

  const u = unlockV13Authority(state, { authorityId: 'AUTH-01', txId: 'tx-impl2-47-u', timestamp: NOW + 600 });
  assert.equal(u.ok, true, u.errorDetail ?? '');
  state = u.state;
  for (let lv = 1; lv <= 3; lv++) {
    const up = upgradeV13AuthorityLevel(state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-01', txId: `tx-impl2-47-${lv}`, timestamp: NOW + 600 + lv });
    assert.equal(up.ok, true, up.errorDetail ?? '');
    state = up.state;
  }
  const q = grantV13AuthorityA4Qualification(state, {
    authorityId: 'AUTH-01',
    sourceTrialOrBossId: 'TRIAL-AUTH-01',
    txId: 'tx-impl2-47-q',
    timestamp: NOW + 605,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(q.ok, true);
  const a4 = upgradeV13AuthorityLevel(q.state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-01', txId: 'tx-impl2-47-a4', timestamp: NOW + 606 });
  assert.equal(a4.ok, true, a4.errorDetail ?? '');
  assert.equal(a4.state.authoritiesAndProofs.authorityLevels['AUTH-01'], 4);
  assert.equal(a4.state.currencies.transcend_mark, marksBefore);
});

test('IMPL-2 [48] WP-07: blocks A3 -> A4 without explicit A4 qualification', () => {
  const state = makeUnlockedState();
  state.authoritiesAndProofs.unlockedAuthorities = ['AUTH-01'];
  state.authoritiesAndProofs.authorityLevels['AUTH-01'] = 3;
  const res = upgradeV13AuthorityLevel(state, { hostState: __legacyTestPaymentHost(), 
    authorityId: 'AUTH-01',
    txId: 'tx-impl2-48',
    timestamp: NOW + 610,
  });
  assert.equal(res.ok, false);
});

test('IMPL-2 [49] WP-07: blocks C_AUTH_UNIFY_CERT before all 7 authorities reach A4', () => {
  const state = makeUnlockedState();
  state.authoritiesAndProofs.unlockedAuthorities = [];
  for (let i = 0; i < 6; i++) {
    state.authoritiesAndProofs.unlockedAuthorities.push(V13_SEVEN_AUTHORITIES[i].authorityId);
    state.authoritiesAndProofs.authorityLevels[V13_SEVEN_AUTHORITIES[i].authorityId] = 4;
  }
  const res = certifyV13AuthorityUnification(state, { hostState: __legacyTestPaymentHost(),  txId: 'tx-impl2-49', timestamp: NOW + 620 });
  assert.equal(res.ok, false);
});

test('IMPL-2 [50] WP-07: certifies C_AUTH_UNIFY_CERT once for 14 transcend_mark and rejects duplicate', () => {
  const state = makeUnlockedState();
  state.authoritiesAndProofs.unlockedAuthorities = V13_SEVEN_AUTHORITIES.map((a) => a.authorityId);
  for (const a of V13_SEVEN_AUTHORITIES) {
    state.authoritiesAndProofs.authorityLevels[a.authorityId] = 4;
  }
  const marksBefore = state.currencies.transcend_mark;
  const c1 = certifyV13AuthorityUnification(state, { hostState: __legacyTestPaymentHost(),  txId: 'tx-impl2-50a', timestamp: NOW + 630 });
  assert.equal(c1.ok, true, c1.errorDetail ?? '');
  assert.equal(c1.state.currencies.transcend_mark, marksBefore - 14);
  assert.equal(c1.state.authoritiesAndProofs.unificationCertCompleted, true);

  const c2 = certifyV13AuthorityUnification(c1.state, { hostState: __legacyTestPaymentHost(),  txId: 'tx-impl2-50b', timestamp: NOW + 631 });
  assert.equal(c2.ok, false);
});

test('IMPL-2 [51] WP-07: blocks A4 -> A5 pre-T12 and succeeds post-T12 consuming 3 transcend_mark per authority (21 total, D15)', () => {
  let state = makeUnlockedState();
  state.realmStage = 'T11';
  state.authoritiesAndProofs.unlockedAuthorities = V13_SEVEN_AUTHORITIES.map((a) => a.authorityId);
  for (const a of V13_SEVEN_AUTHORITIES) {
    state.authoritiesAndProofs.authorityLevels[a.authorityId] = 4;
  }
  state = certifyV13AuthorityUnification(state, { hostState: __legacyTestPaymentHost(),  txId: 'tx-impl2-51-cert', timestamp: NOW + 640 }).state;
  const blocked = upgradeV13AuthorityLevel(state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-01', txId: 'tx-impl2-51-blk', timestamp: NOW + 641 });
  assert.equal(blocked.ok, false);

  state.realmStage = 'T12';
  const marksBefore = state.currencies.transcend_mark;
  for (let i = 0; i < V13_SEVEN_AUTHORITIES.length; i++) {
    const a = V13_SEVEN_AUTHORITIES[i];
    const up = upgradeV13AuthorityLevel(state, { hostState: __legacyTestPaymentHost(),  authorityId: a.authorityId, txId: `tx-impl2-51-a5-${i}`, timestamp: NOW + 650 + i });
    assert.equal(up.ok, true, up.errorDetail ?? '');
    assert.equal(up.state.authoritiesAndProofs.authorityLevels[a.authorityId], 5);
    state = up.state;
  }
  assert.equal(marksBefore - state.currencies.transcend_mark, 21);
});

test('IMPL-2 [52] WP-08: combat spirit contract enforces max=100, init=30, regen=1/s, retainedOutsideCombat=false', () => {
  assert.equal(V13_TRANSCEND_SPIRIT_CONTRACT.max, 100);
  assert.equal(V13_TRANSCEND_SPIRIT_CONTRACT.initial, 30);
  assert.equal(V13_TRANSCEND_SPIRIT_CONTRACT.naturalRegenPerSec, 1);
  assert.equal(V13_TRANSCEND_SPIRIT_CONTRACT.retainedOutsideCombat, false);

  const inst1 = createV13AuthorityChallengeInstance('CHAL-01');
  assert.equal(inst1.spirit, 30);
  tickV13ChallengeSpiritAndCooldowns(inst1, 90);
  assert.equal(inst1.spirit, 100);

  const inst2 = createV13AuthorityChallengeInstance('CHAL-02');
  assert.equal(inst2.spirit, 30);
});

test('IMPL-2 [53] WP-08: castV13AuthorityInChallenge enforces spirit and cooldown', () => {
  const inst = createV13AuthorityChallengeInstance('CHAL-03');
  tickV13ChallengeSpiritAndCooldowns(inst, 70);
  const c1 = castV13AuthorityInChallenge(inst, { authorityId: 'AUTH-01', authorityLevel: 3 });
  assert.equal(c1.ok, true);
  assert.ok(inst.spirit < 100);
  assert.ok(inst.cooldownsSec['AUTH-01'] > 0);

  const c2 = castV13AuthorityInChallenge(inst, { authorityId: 'AUTH-01', authorityLevel: 3 });
  assert.equal(c2.ok, false);
});

test('IMPL-2 [54] WP-08: selectV13AutoAuthorityCast respects COUNTER_FIRST and MANUAL_ONLY', () => {
  const inst = createV13AuthorityChallengeInstance('CHAL-04', 'MANUAL_ONLY');
  tickV13ChallengeSpiritAndCooldowns(inst, 70);
  assert.equal(selectV13AutoAuthorityCast(inst, { 'AUTH-01': 4 }), null);

  const inst2 = createV13AuthorityChallengeInstance('CHAL-05', 'COUNTER_FIRST');
  tickV13ChallengeSpiritAndCooldowns(inst2, 70);
  inst2.activeRuleWindows.push({
    windowId: 'RW-COUNTER-1',
    mechanismType: 'CAUSAL_LOCK',
    priority: 10,
    remainingSec: 5,
    requiredCounterAuthorityId: 'AUTH-02',
  });
  assert.equal(selectV13AutoAuthorityCast(inst2, { 'AUTH-01': 4, 'AUTH-02': 4 }), 'AUTH-02');
});

// =========================================================================
// 7. WP-09, WP-10, WP-11 & WP-13 Closed Loops (A / B / C) + Redlines (17 tests)
// =========================================================================

test('IMPL-2 [55] WP-10: economy scope ledger aligns with frozen 4-tier dao_origin & transcend_mark totals', () => {
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.frozenFourTierDaoOriginTargets.normalGraduation, 26680);
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.frozenFourTierDaoOriginTargets.hiddenEnding, 35260);
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.frozenFourTierDaoOriginTargets.deepGraduation, 73590);
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.frozenFourTierDaoOriginTargets.fullCollectionActualPaid, 269350);
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.transcendMarkLedger.totalFormalIncome, 40);
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.transcendMarkLedger.normalTotalSpend, 34);
  assert.equal(V13_ECONOMY_SCOPE_LEDGER.transcendMarkLedger.surplus, 6);
});

test('IMPL-2 [56] WP-09: registers all 5 official auto-explore strategies and selects valid target', () => {
  assert.equal(V13_AUTO_EXPLORE_STRATEGIES.length, 5);
  const state = makeUnlockedState();
  state.worldExploration.currentMapId = 'XIII-01';
  const target = selectV13AutoExploreTarget(state, 'resource_first', { allowPendingFixtureNodes: true });
  assert.ok(target !== null);
});

test('IMPL-2 [57] WP-09: automation strictly forbids all 10 prohibited high-stakes auto actions', () => {
  assert.ok(V13_AUTOMATION_FORBIDDEN_ACTIONS.size >= 10);
  for (const actionKind of V13_AUTOMATION_FORBIDDEN_ACTIONS) {
    const dec = evaluateV13AutomationAction({ actionKind });
    assert.equal(dec.allowed, false, `Action ${actionKind} must be forbidden`);
  }
  const ok = evaluateV13AutomationAction({ actionKind: 'SAFE_EXPLORE_NODE' });
  assert.equal(ok.allowed, true);
});

test('IMPL-2 [58] WP-09: online-only event places automation into WAITING_ONLINE_ACTION without auto-resolving', () => {
  const state = makeUnlockedState();
  const res = setV13AutomationWaitingOnlineState(state, {
    pendingOnlineEventId: 'EVT-MAINLINE-CHOICE-01',
    txId: 'tx-impl2-58',
    timestamp: NOW + 700,
  });
  assert.equal(res.ok, true);
  assert.equal(res.state.worldExploration.automationStatus, 'WAITING_ONLINE_ACTION');
  assert.equal(res.state.worldExploration.pendingOnlineEventId, 'EVT-MAINLINE-CHOICE-01');
});

test('IMPL-2 [59] WP-11: save migration from IMPL-1 state initializes IMPL-2 subfields and validates', () => {
  const base = createDefaultVolume13State();
  base.unlocked = true;
  const raw = JSON.parse(JSON.stringify(base)) as Record<string, unknown>;
  delete raw.completionRecords;
  const mig = migrateVolume13Namespace(raw);
  assert.equal(mig.status, 'VALID_MIGRATED');
  assert.ok(mig.state);
  const val = validateVolume13State(mig.state);
  assert.equal(val.ok, true);
  assert.equal(mig.state.worldExploration.currentMapId, 'XIII-32');
});

test('IMPL-2 [60] WP-11: JSON round-trip preserves IMPL-2 exploration, causal, dao, and D13 completion records', () => {
  let state = makeUnlockedState();
  state = enterV13Map(state, {
    mapId: 'XIII-01',
    txId: 'tx-impl2-60a',
    timestamp: NOW + 710,
    testFixtureSeal: FIXTURE_SEAL,
  }).state;
  const regNode = V13_EXPLORE_NODE_BUDGET_SLOTS.find((n) => n.category === 'regular' && n.mapId === 'XIII-01')!;
  state = exploreV13Node(state, {
    nodeId: regNode.nodeId,
    mode: 'ONLINE',
    txId: 'tx-impl2-60b',
    timestamp: NOW + 711,
    emitsCompletionEventId: FIRST_DF_EVT.eventId,
    testFixtureSeal: FIXTURE_SEAL,
  }).state;
  const cloned = JSON.parse(JSON.stringify(state)) as unknown;
  const mig = migrateVolume13Namespace(cloned);
  assert.equal(mig.status, 'VALID_MIGRATED');
  assert.ok(mig.state);
  assert.deepEqual(mig.state.worldExploration.exploredNodeIds, state.worldExploration.exploredNodeIds);
  assert.deepEqual(Object.keys(mig.state.completionRecords ?? {}), Object.keys(state.completionRecords ?? {}));
});

test('IMPL-2 [61] WP-13 Closed Loop A (Isolated): Map Entry -> Explore -> D13 Record -> Proof -> Anchor -> Safe Hub', () => {
  let state = makeUnlockedState();
  const enter = enterV13Map(state, {
    mapId: 'XIII-01',
    txId: 'tx-loopA-1',
    timestamp: NOW + 801,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(enter.ok, true);
  state = enter.state;

  const regNode = V13_EXPLORE_NODE_BUDGET_SLOTS.find((n) => n.mapId === 'XIII-01' && n.category === 'regular')!;
  const exp = exploreV13Node(state, {
    nodeId: regNode.nodeId,
    mode: 'ONLINE',
    txId: 'tx-loopA-2',
    timestamp: NOW + 802,
    emitsCompletionEventId: FIRST_PRF_EVT.eventId,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(exp.ok, true);
  state = exp.state;
  const compRec = queryV13EventCompletion(state, FIRST_PRF_EVT.eventId);
  assert.ok(compRec !== null);

  const prf = advanceV13ProofState(state, {
    proofId: FIRST_PRF_EVT.fixedReward.proofId!,
    targetState: FIRST_PRF_EVT.fixedReward.proofToState!,
    sourceEventId: FIRST_PRF_EVT.eventId,
    completionVoucher: FIRST_PRF_EVT.requiredCompletionVoucher,
    completionId: compRec.completionId,
    txId: 'tx-loopA-3',
    timestamp: NOW + 803,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(prf.ok, true, prf.errorDetail ?? '');
  state = prf.state;

  const upAnchor = upgradeV13Anchor(state, { hostState: __legacyTestPaymentHost(), 
    anchorId: 'ANCHOR-01',
    txId: 'tx-loopA-4',
    timestamp: NOW + 804,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(upAnchor.ok, true);
  state = upAnchor.state;

  const back = returnToV13SafeHub(state, { txId: 'tx-loopA-5', timestamp: NOW + 805 });
  assert.equal(back.ok, true);
  assert.equal(back.state.worldExploration.currentMapId, 'XIII-32');
  assert.equal(validateVolume13State(back.state).ok, true);
});

test('IMPL-2 [62] WP-13 Closed Loop B (Isolated): Causal Branch -> Projection -> Dao D0..D9 -> Basic & Advanced Fusion -> Preset Build', () => {
  let state = makeUnlockedState();
  state.worldExploration.clearedOfficialMaps.push('XIII-16');

  const choiceNodes = V13_CAUSAL_ALL_NODES.filter((n) => n.branchId === 'CT-B01' && n.role === 'CHOICE')
    .sort((a, b) => a.indexInBranch - b.indexInBranch);
  const altChoiceIds = new Set(choiceNodes.slice(1).map((c) => c.nodeId));
  const skipChoiceBId = choiceNodes[1].nodeId;
  const altOutcomeIds = new Set(['CT-B01-N09', 'CT-B01-N10']);
  const b1 = V13_CAUSAL_ALL_NODES.filter((n) => n.branchId === 'CT-B01' && !altChoiceIds.has(n.nodeId) && !altOutcomeIds.has(n.nodeId))
    .sort((a, b) => a.indexInBranch - b.indexInBranch);
  for (const n of b1) {
    const r = unlockV13CausalNode(state, {
      branchId: 'CT-B01',
      nodeId: n.nodeId,
      txId: `tx-loopB-c-${n.indexInBranch}`,
      timestamp: NOW + 900 + n.indexInBranch,
      testFixtureSeal: FIXTURE_SEAL,
    });
    assert.equal(r.ok, true, r.errorDetail ?? '');
    state = r.state;
  }
  const proj = exploreV13CausalProjection(state, {
    branchId: 'CT-B01',
    alternativeChoiceNodeId: skipChoiceBId,
    txId: 'tx-loopB-proj',
    timestamp: NOW + 920,
  });
  assert.equal(proj.ok, true, proj.errorDetail ?? '');
  state = proj.state;

  for (const daoId of ['DAO-01', 'DAO-03', 'DAO-05']) {
    state = recordV13DaoInsight(state, { daoId, insightGain: 500, txId: `tx-loopB-ins-${daoId}`, timestamp: NOW + 930 }).state;
    for (let lv = 1; lv <= 8; lv++) {
      const u = upgradeV13DaoLevel(state, { hostState: __legacyTestPaymentHost(),  daoId, txId: `tx-loopB-${daoId}-${lv}`, timestamp: NOW + 930 + lv });
      assert.equal(u.ok, true);
      state = u.state;
    }
  }
  state = recordV13DaoTrialClear(state, { daoId: 'DAO-01', txId: 'tx-loopB-trial', timestamp: NOW + 950, testFixtureSeal: FIXTURE_SEAL }).state;
  state = upgradeV13DaoLevel(state, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-01', txId: 'tx-loopB-d9', timestamp: NOW + 951 }).state;
  assert.equal(state.daosAndFusions.daoLevels['DAO-01'], 9);

  for (const tier of [1, 2, 3] as const) {
    const bf = discoverAndResearchBasicFusion(state, { hostState: __legacyTestPaymentHost(), 
      daoA: 'DAO-01',
      daoB: 'DAO-03',
      targetTier: tier,
      txId: `tx-loopB-bf-${tier}`,
      timestamp: NOW + 960 + tier,
    });
    assert.equal(bf.ok, true);
    state = bf.state;
  }

  const adv = V13_ADVANCED_FUSIONS.find(
    (f) => (f.daoA === 'DAO-01' && f.daoB === 'DAO-03') || (f.daoA === 'DAO-03' && f.daoB === 'DAO-01')
  );
  if (adv) {
    const af = researchAdvancedFusion(state, { hostState: __legacyTestPaymentHost(), 
      advancedFusionId: adv.fusionId,
      txId: 'tx-loopB-af',
      timestamp: NOW + 970,
    });
    assert.equal(af.ok, true);
    state = af.state;
  }

  const preset = applyV13OfficialBuildPreset(state, {
    presetId: 'BP-01',
    equipFusionIfUnlocked: true,
    inCombat: false,
    txId: 'tx-loopB-preset',
    timestamp: NOW + 980,
  });
  assert.equal(preset.ok, true, preset.errorDetail ?? '');
  assert.equal(previewV13DaoBuildEffects(preset.state).activeSlotsCount, 3);
  assert.equal(validateVolume13State(preset.state).ok, true);
});

test('IMPL-2 [63] WP-13 Closed Loop C (Isolated): 7 Authorities A0..A4 -> C_AUTH_UNIFY_CERT -> T12 -> A5 -> Challenge -> Online Wait', () => {
  let state = makeUnlockedState();
  state.realmStage = 'T11';
  for (let i = 0; i < V13_SEVEN_AUTHORITIES.length; i++) {
    const a = V13_SEVEN_AUTHORITIES[i];
    state = unlockV13Authority(state, { authorityId: a.authorityId, txId: `tx-loopC-u-${i}`, timestamp: NOW + 1000 + i }).state;
    for (let lv = 1; lv <= 3; lv++) {
      state = upgradeV13AuthorityLevel(state, { hostState: __legacyTestPaymentHost(),  authorityId: a.authorityId, txId: `tx-loopC-l-${i}-${lv}`, timestamp: NOW + 1010 + i * 5 + lv }).state;
    }
    state = grantV13AuthorityA4Qualification(state, {
      authorityId: a.authorityId,
      sourceTrialOrBossId: `TRIAL-${a.authorityId}`,
      txId: `tx-loopC-q-${i}`,
      timestamp: NOW + 1060 + i,
      testFixtureSeal: FIXTURE_SEAL,
    }).state;
    state = upgradeV13AuthorityLevel(state, { hostState: __legacyTestPaymentHost(),  authorityId: a.authorityId, txId: `tx-loopC-a4-${i}`, timestamp: NOW + 1070 + i }).state;
  }
  assert.equal(state.currencies.transcend_mark, 40);

  const cert = certifyV13AuthorityUnification(state, { hostState: __legacyTestPaymentHost(),  txId: 'tx-loopC-cert', timestamp: NOW + 1100 });
  assert.equal(cert.ok, true);
  state = cert.state;
  assert.equal(state.currencies.transcend_mark, 26);

  state.realmStage = 'T12';
  for (let i = 0; i < V13_SEVEN_AUTHORITIES.length; i++) {
    const a = V13_SEVEN_AUTHORITIES[i];
    const up = upgradeV13AuthorityLevel(state, { hostState: __legacyTestPaymentHost(),  authorityId: a.authorityId, txId: `tx-impl2-loopC-a5-${i}`, timestamp: NOW + 1110 + i });
    assert.equal(up.ok, true);
    state = up.state;
  }
  assert.equal(state.currencies.transcend_mark, 5);

  const chal = createV13AuthorityChallengeInstance('LOOP-C-CHAL', 'COUNTER_FIRST');
  tickV13ChallengeSpiritAndCooldowns(chal, 70);
  const cast = castV13AuthorityInChallenge(chal, { authorityId: 'AUTH-01', authorityLevel: 5 });
  assert.equal(cast.ok, true);

  const wait = setV13AutomationWaitingOnlineState(state, {
    pendingOnlineEventId: 'LOOP-C-ONLINE-EVT',
    txId: 'tx-loopC-wait',
    timestamp: NOW + 1130,
  });
  assert.equal(wait.ok, true);
  assert.equal(validateVolume13State(wait.state).ok, true);
});

test('IMPL-2 [64] Redline: REALMS.length remains strictly 30 (no R30/R31 added)', () => {
  assert.equal(REALMS.length, 30);
});

test('IMPL-2 [65] Redline: V13Registry frozen counts remain intact', () => {
  assert.equal(V13Registry.proofs.length, 7);
  assert.equal(V13Registry.daos.length, 9);
  assert.equal(V13Registry.authorities.length, 7);
});

test('IMPL-2 [66] Negative Control: cannot bypass T12 gate for D10 even with abundant currency', () => {
  const state = makeUnlockedState();
  state.realmStage = 'T11';
  state.daosAndFusions.daoLevels['DAO-09'] = 9;
  state.daosAndFusions.daoInsights = { 'DAO-09': 9999 };
  state.daosAndFusions.clearedDaoTrials = ['DAO-09'];
  const res = upgradeV13DaoLevel(state, { hostState: __legacyTestPaymentHost(),  daoId: 'DAO-09', txId: 'tx-impl2-66', timestamp: NOW + 1200 });
  assert.equal(res.ok, false);
});

test('IMPL-2 [67] Negative Control: cannot unlock authority A5 without C_AUTH_UNIFY_CERT even post-T12', () => {
  const state = makeUnlockedState();
  state.realmStage = 'T12';
  state.authoritiesAndProofs.unlockedAuthorities = ['AUTH-01'];
  state.authoritiesAndProofs.authorityLevels['AUTH-01'] = 4;
  state.authoritiesAndProofs.unificationCertCompleted = false;
  const res = upgradeV13AuthorityLevel(state, { hostState: __legacyTestPaymentHost(),  authorityId: 'AUTH-01', txId: 'tx-impl2-67', timestamp: NOW + 1201 });
  assert.equal(res.ok, false);
});

test('IMPL-2 [68] Negative Control: automation rejects spending scarce materials irreversibly', () => {
  const dec = evaluateV13AutomationAction({
    actionKind: 'SAFE_EXPLORE_NODE',
    consumesScarceMaterialIrreversibly: true,
  });
  assert.equal(dec.allowed, false);
});

test('IMPL-2 [69] Negative Control: exploreV13Node rejects unknown nodeId cleanly', () => {
  const state = makeUnlockedState();
  const res = exploreV13Node(state, {
    nodeId: 'NODE-DOES-NOT-EXIST',
    mode: 'ONLINE',
    txId: 'tx-impl2-69',
    timestamp: NOW + 1202,
    testFixtureSeal: FIXTURE_SEAL,
  });
  assert.equal(res.ok, false);
});

test('IMPL-2 [70] Negative Control: enterV13Map rejects reconstructed world ID (RW01 not in 40 maps)', () => {
  const state = makeUnlockedState();
  const res = enterV13Map(state, { mapId: 'RW01', txId: 'tx-impl2-70', timestamp: NOW + 1203 });
  assert.equal(res.ok, false);
});

test('IMPL-2 [71] WP-00: rejects unsealed / forged issuerSeal object in recordV13EventCompletion', () => {
  const state = makeUnlockedState();
  const forged = { issuer: 'explorationService', eventId: FIRST_DF_EVT.eventId } as never;
  const res = recordV13EventCompletion(state, {
    eventId: FIRST_DF_EVT.eventId,
    completionId: 'COMP-FORGED',
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-01-N01',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    txId: 'tx-impl2-71',
    timestamp: NOW + 1204,
    issuerSeal: forged,
  });
  assert.equal(res.ok, false);
});
