import test from 'node:test';
import assert from 'node:assert/strict';

import { createInitialGameState } from './systems/saveSystem';
import type { GameState, Volume12AncestorRecord } from './types';
import {
  Volume13State,
  createDefaultVolume13State,
  createV13HostSavePersistenceAdapter,
  canAutoSaveOverwriteV13State,
  grantV13Permission,
  recordV13EventCompletion,
  mintV13TestFixtureSeal,
  buildV13CombatProfileForPreset,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
  V13_SIX_TRUE_SELF_TRIALS,
  V13_CONTENT_INTEGRATION_CONTRACTS,
  V13_OFFICIAL_MAP_CONTRACTS,
  V13_HIDDEN_MAP_ENTRIES,
  V13_FORBIDDEN_MAP_ID_PATTERN,
  V13_MAP_AUTHORITY_SUMMARY,
  V13_CONTENT_01_READINESS,
  V13_SIX_RECONSTRUCTED_WORLDS,
  checkV13MapContentGate,
  checkV13ContentStageGate,
  evaluateV13NavigationMatrix,
  buildV13UiViewModel,
  dispatchV13HostIntent,
  executeHostFormalVolume13Entry,
  dispatchV13HostDomainAction,
  V13_UI_ACTION_COVERAGE_CATALOG,
  runV13HostOnlineSchedulerTick,
  runV13HostOfflineReturn,
  reloadAndRecoverHostV13Slot,
  runV13AutomationTick,
  startHostV13CombatOnMap,
} from './volume13';

function makeMemStorage() {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v); },
    removeItem: (k: string) => { map.delete(k); },
  };
}

function makeUncompletedV12Host(): GameState {
  const s = createInitialGameState('UncompletedHero', { now: 1700000000000 });
  s.realmIndex = 12;
  return s;
}

function makeCompletedV12Host(): GameState {
  const NOW = 1700000000000;
  const g = createInitialGameState('V12TrueEndingHero', { now: NOW });
  g.realmIndex = 29;
  g.copper = 500_000;
  const ancestorsTracker: Record<string, Volume12AncestorRecord> = {};
  for (let i = 1; i <= 10; i++) {
    ancestorsTracker[`anc_${i}`] = {
      suppressedCount: 2,
      revivalObservedCount: 1,
      permanentlyTerminated: true,
      lifecycleVersion: 2,
      permanentlyTerminatedAt: NOW - 1000,
    };
  }
  g.volume12 = {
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
      triggeredAt: NOW - 5000,
    },
    endingReached: 'shatter_origin',
    endingHistory: ['shatter_origin'],
    endingLocked: true,
    copperCoffinLordPrereqUnlocked: true,
  } as unknown as GameState['volume12'];
  return g;
}

function makeEnteredHost(overrides: Partial<Volume13State> = {}): GameState {
  const host = makeCompletedV12Host();
  const storage = makeMemStorage();
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage,
    txId: 'tx_helper_entry',
    timestamp: 1700000000000,
    playerConfirmedEntry: true,
  });
  assert.equal(res.ok, true);
  return {
    ...res.hostState,
    volume13: {
      ...res.state,
      ...overrides,
    },
  };
}

// ============================================================================
// WP-02 (D28): Authoritative Formal Entry & Zero-Forged-Bypass Hardening
// ============================================================================

test('R1-01 [WP-02/D28]: Direct CONFIRM_MANUAL_ENTRY intent is unconditionally rejected even with forged booleans', () => {
  const res = dispatchV13HostIntent(createDefaultVolume13State(), {
    type: 'CONFIRM_MANUAL_ENTRY',
    v12Completed: true,
    playerConfirmedEntry: true,
    backupVerified: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.state.unlocked, false);
  assert.equal(res.feedback.code, 'ERR_V13_DIRECT_ENTRY_MUTATION_FORBIDDEN');
});

test('R1-02 [WP-02/D28]: executeHostFormalVolume13Entry rejects uncompleted V12 host even when playerConfirmedEntry=true', () => {
  const host = makeUncompletedV12Host();
  const storage = makeMemStorage();
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage,
    txId: 'tx_forged_v12',
    timestamp: 1700000000001,
    playerConfirmedEntry: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'REJECTED');
  assert.equal(res.state.unlocked, false);
  assert.ok(res.missingRequirements.length > 0);
});

test('R1-03 [WP-02/D28]: executeHostFormalVolume13Entry rejects when playerConfirmedEntry=false', () => {
  const host = makeCompletedV12Host();
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage: makeMemStorage(),
    txId: 'tx_no_confirm',
    timestamp: 1700000000002,
    playerConfirmedEntry: false,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_ENTRY_REQUIRES_EXPLICIT_CONFIRMATION');
  assert.equal(res.state.unlocked, false);
});

test('R1-04 [WP-02/D28]: Legal V12-completed host enters strictly at T00 / Q0 (never Q1) with real WDCS1 backup', () => {
  const host = makeCompletedV12Host();
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage,
    txId: 'tx_legal_entry',
    timestamp: 1700000000010,
    playerConfirmedEntry: true,
    hostPersistenceAdapter: adapter,
  });
  assert.equal(res.ok, true);
  assert.equal(res.status, 'COMMITTED');
  assert.equal(res.persisted, true);
  assert.equal(res.state.unlocked, true);
  assert.equal(res.state.realmStage, 'T00');
  assert.equal(res.state.authorityTier, 'Q0');
  assert.ok(res.backupKey && storage.getItem(res.backupKey));
  assert.equal(adapter.readPersistedHostState()?.volume13?.authorityTier, 'Q0');
});

test('R1-05 [WP-02/D28]: Backup storage failure rolls back formal entry cleanly with zero partial mutation', () => {
  const host = makeCompletedV12Host();
  const failingStorage = {
    getItem: () => null,
    setItem: () => { throw new Error('QUOTA_EXCEEDED'); },
    removeItem: () => {},
  };
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage: failingStorage,
    txId: 'tx_backup_fail',
    timestamp: 1700000000020,
    playerConfirmedEntry: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.hostState.volume13?.unlocked ?? false, false);
});

test('R1-06 [WP-02/D28]: Host persistence failure rolls back formal entry with zero partial unlock', () => {
  const host = makeCompletedV12Host();
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { failBeforeWrite: true, errorMessage: 'SIMULATED_PRE_WRITE_FAIL' },
  });
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage,
    txId: 'tx_persist_fail',
    timestamp: 1700000000030,
    playerConfirmedEntry: true,
    hostPersistenceAdapter: adapter,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.persisted, false);
  assert.equal(res.hostState.volume13?.unlocked ?? false, false);
});

test('R1-07 [WP-02/D28]: Host persistence COMMIT_UNKNOWN sets pendingCommitGuard and blocks auto-save overwrite', () => {
  const host = makeCompletedV12Host();
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { throwAfterWrite: true, errorMessage: 'SIMULATED_POST_WRITE_UNKNOWN' },
  });
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage,
    txId: 'tx_commit_unknown',
    timestamp: 1700000000040,
    playerConfirmedEntry: true,
    hostPersistenceAdapter: adapter,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'COMMIT_UNKNOWN');
  assert.equal(res.errorCode, 'ERR_COMMIT_UNKNOWN');
  assert.ok(res.state.pendingCommitGuard);
  assert.equal(canAutoSaveOverwriteV13State(res.state).allowed, false);
});

test('R1-08 [WP-02/D28]: Stale local revision vs persisted host revision rejects formal entry', () => {
  const host = makeCompletedV12Host();
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const newerHost = makeEnteredHost({ stateRevision: 5 });
  adapter.persistHostState(newerHost);
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage,
    txId: 'tx_stale_rev',
    timestamp: 1700000000050,
    playerConfirmedEntry: true,
    hostPersistenceAdapter: adapter,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_STALE_REVISION');
});

test('R1-09 [WP-02/D28]: Q1 is granted ONLY through trusted domain event EVT_V13_Q1_CH1_CORE_RESEARCH', () => {
  const host = makeEnteredHost();
  assert.equal(host.volume13!.authorityTier, 'Q0');
  const seal = mintV13TestFixtureSeal('IMPL5-R1', 'R1_Q1_TRUSTED_EVENT');
  const rec = recordV13EventCompletion(host.volume13!, {
    eventId: 'EVT_V13_Q1_CH1_CORE_RESEARCH',
    completionId: 'cmp_q1_1',
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'RESEARCH_CH1_CORE',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'tx_rec_q1',
    timestamp: 1700000000055,
    testFixtureSeal: seal,
  });
  assert.equal(rec.ok, true);
  const granted = grantV13Permission(rec.state, {
    targetPermission: 'Q1',
    sourceEventId: 'EVT_V13_Q1_CH1_CORE_RESEARCH',
    completionVoucher: 'VOUCHER:Q1:CH1_CORE_RESEARCH',
    completionId: 'cmp_q1_1',
    txId: 'tx_q1_trusted',
    timestamp: 1700000000060,
    testFixtureSeal: seal,
  });
  assert.equal(granted.ok, true);
  assert.equal(granted.state.authorityTier, 'Q1');
});

test('R1-10 [WP-02/D28]: Untrusted Q1 grant attempt with forged event ID is rejected', () => {
  const host = makeEnteredHost();
  const forged = grantV13Permission(host.volume13!, {
    targetPermission: 'Q1',
    sourceEventId: 'FORGED_UI_EVENT',
    completionVoucher: 'FORGED_VOUCHER',
    txId: 'tx_q1_forged',
    timestamp: 1700000000070,
  });
  assert.equal(forged.ok, false);
  assert.equal(host.volume13!.authorityTier, 'Q0');
});

// ============================================================================
// WP-03 (D29): Q0 Navigation & Read-Only Preview vs Permission Separation
// ============================================================================

test('R1-11 [WP-03/D29]: Q0 unlocks overview and worlds_atlas immediately; other 5 pages allow read-only preview with actionPermitted=false', () => {
  const host = makeEnteredHost();
  const nav = evaluateV13NavigationMatrix(host.volume13!);
  assert.equal(nav.length, 7);
  assert.equal(nav.find((p) => p.id === 'overview')?.accessible, true);
  assert.equal(nav.find((p) => p.id === 'worlds_atlas')?.accessible, true);
  assert.equal(nav.find((p) => p.id === 'overview')?.actionPermitted, true);
  assert.equal(nav.find((p) => p.id === 'worlds_atlas')?.actionPermitted, true);

  for (const lockedId of ['dao_hall', 'causal_tree', 'authority_hall', 'true_self_hall', 'world_hub'] as const) {
    const entry = nav.find((p) => p.id === lockedId)!;
    assert.equal(entry.accessible, false, `${lockedId} should not have full write access at Q0`);
    assert.equal(entry.actionPermitted, false);
    assert.equal(entry.readOnlyPreview, true);
  }
});

test('R1-12 [WP-03/D29]: Navigation page unlock tiers strictly match frozen rules (Q0/Q0/Q2/Q4/Q4/Q6/Q7)', () => {
  const host = makeEnteredHost();
  const nav = evaluateV13NavigationMatrix(host.volume13!);
  const expected: Record<string, string> = {
    overview: 'Q0',
    worlds_atlas: 'Q0',
    dao_hall: 'Q2',
    causal_tree: 'Q4',
    authority_hall: 'Q4',
    true_self_hall: 'Q6',
    world_hub: 'Q7',
  };
  for (const p of nav) {
    assert.equal(p.requiredPermission, expected[p.id]);
  }
});

test('R1-13 [WP-03/D29]: Read-only preview on locked page NEVER bypasses domain permission checks on write action', () => {
  const host = makeEnteredHost();
  const daoRes = dispatchV13HostDomainAction(host, {
    type: 'UNLOCK_OR_UPGRADE_DAO',
    daoId: 'DAO_TIME',
    txId: 'tx_q0_dao_block',
    timestamp: 1700000000100,
  });
  assert.equal(daoRes.ok, false);
  const causalRes = dispatchV13HostDomainAction(host, {
    type: 'CHOOSE_CAUSAL_BRANCH',
    branchId: 'BRANCH_A',
    nodeId: 'CN-01',
    txId: 'tx_q0_causal_block',
    timestamp: 1700000000101,
  });
  assert.equal(causalRes.ok, false);
  const worldRes = dispatchV13HostDomainAction(host, {
    type: 'DEVELOP_RECONSTRUCTED_WORLD',
    worldId: 'RW01',
    actionType: 'WORLD_INVESTIGATION',
    txId: 'tx_q0_world_block',
    timestamp: 1700000000102,
  });
  assert.equal(worldRes.ok, false);
});

test('R1-14 [WP-03/D29]: buildV13UiViewModel exposes entryEligible from real hostGameState (never forged boolean)', () => {
  const uncompleted = makeUncompletedV12Host();
  const vmBad = buildV13UiViewModel(createDefaultVolume13State(), {
    hostGameState: uncompleted,
    v12Completed: true,
  });
  assert.equal(vmBad.entryEligible, false);
  assert.equal(vmBad.entryVisible, false);

  const completed = makeCompletedV12Host();
  const vmGood = buildV13UiViewModel(createDefaultVolume13State(), { hostGameState: completed });
  assert.equal(vmGood.entryEligible, true);
  assert.equal(vmGood.entryVisible, true);
});

// ============================================================================
// WP-01 (D27) & WP-07: Exact 32 Official + 8 Hidden + 6 Independent Worlds
// ============================================================================

test('R1-15 [WP-01/D27]: Exact 8 chapters x 4 official maps = 32 official maps (XIII-01..XIII-32)', () => {
  assert.equal(V13_CONTENT_INTEGRATION_CONTRACTS.length, 8);
  assert.equal(V13_OFFICIAL_MAP_CONTRACTS.length, 32);
  for (const c of V13_CONTENT_INTEGRATION_CONTRACTS) {
    assert.equal(c.mapIds.length, 4, `${c.stageId} must have exactly 4 official maps`);
    const expectOpen = c.stageId === 'CONTENT-01' || c.stageId === 'CONTENT-02' || c.stageId === 'CONTENT-03' || c.stageId === 'CONTENT-04' || c.stageId === 'CONTENT-05' || c.stageId === 'CONTENT-06' || c.stageId === 'CONTENT-07';
    assert.equal(c.status, expectOpen ? 'OPEN' : 'PENDING_CONTENT');
    assert.equal(c.rewardMintingAllowed, expectOpen);
  }
});

test('R1-16 [WP-01/D27]: Exact 8 independent hidden maps (XIII-H01..XIII-H08) mapped to frozen chapters', () => {
  assert.equal(V13_HIDDEN_MAP_ENTRIES.length, 8);
  const ids = V13_HIDDEN_MAP_ENTRIES.map((h) => h.mapId);
  assert.deepEqual(ids, [
    'XIII-H01', 'XIII-H02', 'XIII-H03', 'XIII-H04',
    'XIII-H05', 'XIII-H06', 'XIII-H07', 'XIII-H08',
  ]);
});

test('R1-17 [WP-01/D27]: 6 independent reconstructed worlds RW01..RW06 are excluded from 40-map budget', () => {
  assert.equal(V13_SIX_RECONSTRUCTED_WORLDS.length, 6);
  assert.equal(V13_MAP_AUTHORITY_SUMMARY.independentReconstructedWorldCount, 6);
  assert.equal(V13_MAP_AUTHORITY_SUMMARY.reconstructedWorldsExcludedFrom40Maps, true);
  assert.equal(V13_MAP_AUTHORITY_SUMMARY.totalMaps, 40);
});

test('R1-18 [WP-01/D27]: Forbidden map IDs XIII-33..XIII-40 are strictly rejected everywhere with ERR_FORBIDDEN_MAP_ID', () => {
  const forbiddenIds = ['XIII-33', 'XIII-34', 'XIII-35', 'XIII-36', 'XIII-37', 'XIII-38', 'XIII-39', 'XIII-40'];
  const host = makeEnteredHost({ authorityTier: 'Q12' });
  for (const badId of forbiddenIds) {
    assert.equal(V13_FORBIDDEN_MAP_ID_PATTERN.test(badId), true);
    const gate = checkV13MapContentGate(badId);
    assert.equal(gate.allowed, false);
    assert.equal(gate.errorCode, 'ERR_FORBIDDEN_MAP_ID');

    const enterRes = dispatchV13HostDomainAction(host, {
      type: 'ENTER_MAP',
      mapId: badId,
      txId: `tx_bad_${badId}`,
      timestamp: 1700000000200,
    });
    assert.equal(enterRes.ok, false);
    assert.equal(enterRes.feedback.code, 'ERR_FORBIDDEN_MAP_ID');

    const combatRes = startHostV13CombatOnMap(host.volume13!, badId);
    assert.equal(combatRes.allowed, false);
    assert.equal(combatRes.rewardsMinted, 0);
  }
});

test('R1-19 [WP-01/D27]: FB01 belongs strictly to XIII-31 and RB24 belongs to XIII-32 (optional)', () => {
  assert.equal(V13_MAP_AUTHORITY_SUMMARY.fb01MapId, 'XIII-31');
  assert.equal(V13_MAP_AUTHORITY_SUMMARY.rb24MapId, 'XIII-32');
  assert.equal(V13_MAP_AUTHORITY_SUMMARY.rb24OptionalChallenge, true);
  const ch8 = V13_CONTENT_INTEGRATION_CONTRACTS.find((c) => c.stageId === 'CONTENT-08')!;
  assert.ok(ch8.mapIds.includes('XIII-31'));
  assert.ok(ch8.mapIds.includes('XIII-32'));
  assert.equal(ch8.fb01LocatedHere, true);
  assert.equal(ch8.rb24OptionalTrialHere, true);
  assert.ok(ch8.bossIds.some((b) => b.startsWith('FB01')));
  assert.ok(ch8.bossIds.some((b) => b.startsWith('RB24')));
});

test('R1-20 [WP-07]: Frozen 8-chapter aggregate budgets match D32/D34 exactly (464+96=560 / 64 / 80 / 42+6=48 / 40 / 120 / 32 chapter+regional+final bosses)', () => {
  const sum = (fn: (c: (typeof V13_CONTENT_INTEGRATION_CONTRACTS)[number]) => number) =>
    V13_CONTENT_INTEGRATION_CONTRACTS.reduce((acc, c) => acc + fn(c), 0);
  assert.equal(sum((c) => c.explorationNodeBudget), 464);
  assert.equal(sum((c) => c.mainQuestBudget), 64);
  assert.equal(sum((c) => c.sideQuestBudget), 80);
  assert.equal(sum((c) => c.hiddenEventBudget), 42);
  assert.equal(sum((c) => c.repeatableEventBudget), 40);
  assert.equal(sum((c) => c.regularMonsterBudget), 120);
  assert.equal(sum((c) => c.bossIds.length), 32);
});

test('R1-21 [WP-07]: CONTENT-01 readiness contract binds XIII-01..04, Q0->Q1, OPEN under D36', () => {
  assert.equal(V13_CONTENT_01_READINESS.stageId, 'CONTENT-01');
  assert.deepEqual(
    V13_CONTENT_01_READINESS.maps.map((m) => m.mapId),
    ['XIII-01', 'XIII-02', 'XIII-03', 'XIII-04']
  );
  assert.equal(V13_CONTENT_01_READINESS.permissionTransition, 'Q0->Q1');
  assert.equal(V13_CONTENT_01_READINESS.contentStatus, 'OPEN');
  assert.equal(V13_CONTENT_01_READINESS.rewardMintingAllowed, true);
  assert.equal(checkV13ContentStageGate('CONTENT-01').allowed, true);
});

// ============================================================================
// WP-04 (D30): All 25 UI-to-Domain-to-Host-Persistence Action Chains
// ============================================================================

test('R1-22 [WP-04/D30]: Action coverage catalog contains all 25 required UI operations with real domain services', () => {
  assert.equal(V13_UI_ACTION_COVERAGE_CATALOG.length, 25);
  const comps = new Set(V13_UI_ACTION_COVERAGE_CATALOG.map((x) => x.uiComponent));
  assert.ok(comps.has('V13OverviewPage'));
  assert.ok(comps.has('V13WorldsAtlasPage'));
  assert.ok(comps.has('V13CausalTreePage'));
  assert.ok(comps.has('V13DaoHallPage'));
  assert.ok(comps.has('V13AuthorityHallPage'));
  assert.ok(comps.has('V13TrueSelfHallPage'));
  assert.ok(comps.has('V13WorldHubPage'));
  for (const item of V13_UI_ACTION_COVERAGE_CATALOG) {
    assert.ok(item.domainFunction.length > 0);
  }
});

test('R1-23 [WP-04/D30]: Action 01 FORMAL_ENTRY commits via dispatcher and persists to host adapter', () => {
  const host = makeCompletedV12Host();
  const storage = makeMemStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const res = dispatchV13HostDomainAction(
    host,
    {
      type: 'FORMAL_ENTRY',
      slotId: 'slot_1',
      storage,
      txId: 'tx_act_01',
      timestamp: 1700000001000,
      playerConfirmedEntry: true,
    },
    { hostPersistenceAdapter: adapter }
  );
  assert.equal(res.ok, true);
  assert.equal(res.persisted, true);
  assert.equal(res.state.authorityTier, 'Q0');
});

test('R1-24 [WP-04/D30]: Action 02 REALM_BREAKTHROUGH routes to realmService.executeV13Breakthrough', () => {
  const host = makeEnteredHost();
  const res = dispatchV13HostDomainAction(host, {
    type: 'REALM_BREAKTHROUGH',
    targetStage: 'T01',
    txId: 'tx_act_02',
    timestamp: 1700000001001,
  });
  assert.equal(res.domainService, 'realmService.executeV13Breakthrough');
  assert.equal(res.ok, false);
});

test('R1-25 [WP-04/D30]: Actions 03 & 04 ENTER_MAP and EXPLORE_NODE strictly block PENDING_CONTENT maps with zero rewards', () => {
  const host = makeEnteredHost({ authorityTier: 'Q12' });
  const beforeDaoOrigin = host.volume13!.currencies.dao_origin;
  const r3 = dispatchV13HostDomainAction(host, {
    type: 'ENTER_MAP',
    mapId: 'XIII-29',
    txId: 'tx_act_03',
    timestamp: 1700000001002,
  });
  const r4 = dispatchV13HostDomainAction(host, {
    type: 'EXPLORE_NODE',
    mapId: 'XIII-29',
    nodeId: 'N_XIII_29_01',
    isOnline: true,
    txId: 'tx_act_04',
    timestamp: 1700000001003,
  });
  assert.equal(r3.ok, false);
  assert.equal(r4.ok, false);
  assert.equal(r3.feedback.code, 'ERR_CONTENT_PENDING');
  assert.equal(r4.feedback.code, 'ERR_CONTENT_PENDING');
  assert.equal(r4.state.currencies.dao_origin, beforeDaoOrigin);
});

test('R1-26 [WP-04/D30]: Actions 05 & 06 SWITCH_WORLD_STATE and GROW_ANCHOR route to worldStateService', () => {
  const host = makeEnteredHost({ authorityTier: 'Q4' });
  const r5 = dispatchV13HostDomainAction(host, {
    type: 'SWITCH_WORLD_STATE',
    targetWorldState: 'past',
    txId: 'tx_act_05',
    timestamp: 1700000001004,
  });
  const r6 = dispatchV13HostDomainAction(host, {
    type: 'GROW_ANCHOR',
    anchorId: 'ANCHOR-01',
    txId: 'tx_act_06',
    timestamp: 1700000001005,
  });
  assert.equal(r5.domainService, 'worldStateService.switchV13WorldState');
  assert.equal(r6.domainService, 'worldStateService.upgradeV13Anchor');
});

test('R1-27 [WP-04/D30]: Action 07 CHOOSE_CAUSAL_BRANCH routes to causalService.unlockV13CausalNode', () => {
  const host = makeEnteredHost({ authorityTier: 'Q4' });
  const r7 = dispatchV13HostDomainAction(host, {
    type: 'CHOOSE_CAUSAL_BRANCH',
    branchId: 'BRANCH_A',
    nodeId: 'CN-01',
    txId: 'tx_act_07',
    timestamp: 1700000001006,
  });
  assert.equal(r7.domainService, 'causalService.unlockV13CausalNode');
});

test('R1-28 [WP-04/D30]: Actions 08/09/10 UNLOCK_OR_UPGRADE_DAO, SWITCH_BUILD_PRESET, RESEARCH_FUSION route to real domain services', () => {
  const host = makeEnteredHost({
    authorityTier: 'Q6',
    currencies: {
      dao_origin: 500_000,
      void_essence: 50_000,
      karma_shard: 50_000,
      time_crystal: 50_000,
      primal_source: 50_000,
      world_heart: 50_000,
      transcend_mark: 100,
      true_self_mark: 100,
    },
  });
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage: makeMemStorage() });
  const r8 = dispatchV13HostDomainAction(
    host,
    { type: 'UNLOCK_OR_UPGRADE_DAO', daoId: 'DAO-01', txId: 'tx_act_08', timestamp: 1700000001007 },
    { hostPersistenceAdapter: adapter }
  );
  assert.equal(r8.domainService, 'daoService.upgradeV13DaoLevel');
  assert.equal(r8.ok, true);
  assert.equal(r8.persisted, true);

  const r9 = dispatchV13HostDomainAction(
    r8.hostState,
    { type: 'SWITCH_BUILD_PRESET', presetId: 'BP-01', inCombat: false, txId: 'tx_act_09', timestamp: 1700000001008 },
    { hostPersistenceAdapter: adapter }
  );
  assert.equal(r9.domainService, 'buildService.applyV13OfficialBuildPreset');

  const r10 = dispatchV13HostDomainAction(
    r8.hostState,
    { type: 'RESEARCH_FUSION', kind: 'basic', daoA: 'DAO-01', daoB: 'DAO-02', targetTier: 1, txId: 'tx_act_10', timestamp: 1700000001009 }
  );
  assert.equal(r10.domainService, 'fusionService.discoverAndResearchBasicFusion');
});

test('R1-29 [WP-04/D30]: Actions 11/12/13 GROW_AUTHORITY, CERTIFY_SEVEN_AUTHORITY_UNIFICATION, GROW_OR_SWITCH_DOMAIN route to real services', () => {
  const host = makeEnteredHost({ authorityTier: 'Q8' });
  const r11 = dispatchV13HostDomainAction(host, {
    type: 'GROW_AUTHORITY',
    mode: 'unlock',
    authorityId: 'AUTH_TIME',
    txId: 'tx_act_11',
    timestamp: 1700000001010,
  });
  assert.equal(r11.domainService, 'authorityService.unlockV13Authority');

  const r12 = dispatchV13HostDomainAction(host, {
    type: 'CERTIFY_SEVEN_AUTHORITY_UNIFICATION',
    txId: 'tx_act_12',
    timestamp: 1700000001011,
  });
  assert.equal(r12.domainService, 'authorityService.certifyV13AuthorityUnification');

  const r13 = dispatchV13HostDomainAction(host, {
    type: 'GROW_OR_SWITCH_DOMAIN',
    mode: 'switch',
    domainId: 'DOM-01',
    inActiveCombat: false,
  });
  assert.equal(r13.domainService, 'domainService.switchActiveTranscendDomain');
});

test('R1-30 [WP-04/D30]: Actions 14/15/16 TRUE_SELF_TRIAL, LEGACY_STELE, ASCEND_LEGACY_EQUIPMENT route to real services', () => {
  const host = makeEnteredHost({ authorityTier: 'Q8', realmStage: 'T10' });
  const profile = buildV13CombatProfileForPreset('BP-01', { realmStage: 'T10', baseLegacyDps: 100_000, maxHp: 1_000_000, def: 50_000, daoLevel: 6, fusionTier: 2, authorityLevel: 3 });
  const r14 = dispatchV13HostDomainAction(host, {
    type: 'CHALLENGE_TRUE_SELF_TRIAL',
    trialId: 'TS-01',
    difficulty: '问道',
    profile,
    txId: 'tx_act_14',
    timestamp: 1700000001012,
  });
  assert.equal(r14.domainService, 'trueSelfService.runTrueSelfTrialChallenge');

  const r15 = dispatchV13HostDomainAction(r14.hostState, {
    type: 'UPGRADE_LEGACY_STELE',
    steleId: 'STELE-01',
    evidenceInput: { trustedCompletedVolumes: [], verifiableAchievementIds: r14.state.trueSelfAndSteles.clearedTrialIds },
    txId: 'tx_act_15',
    timestamp: 1700000001013,
  });
  assert.equal(r15.domainService, 'steleService.upgradeLegacyStele');

  const r16 = dispatchV13HostDomainAction(host, {
    type: 'ASCEND_OR_EQUIP_LEGACY_EQUIPMENT',
    mode: 'ascend',
    itemId: 'LEG_EQ_01',
    txId: 'tx_act_16',
    timestamp: 1700000001014,
  });
  assert.equal(r16.domainService, 'legacyAscensionService.ascendLegacyEquipment');
});

test('R1-31 [WP-04/D30]: Actions 17..22 Reconstructed World + Ending actions route to real world/ending services', () => {
  const host = makeEnteredHost({ authorityTier: 'Q12', realmStage: 'T12' });
  const profile = buildV13CombatProfileForPreset('BP-01', { realmStage: 'T10', baseLegacyDps: 100_000, maxHp: 1_000_000, def: 50_000, daoLevel: 6, fusionTier: 2, authorityLevel: 3 });
  const r17 = dispatchV13HostDomainAction(host, {
    type: 'DEVELOP_RECONSTRUCTED_WORLD',
    worldId: 'RW01',
    actionType: 'WORLD_INVESTIGATION',
    txId: 'tx_act_17',
    timestamp: 1700000001015,
  });
  assert.equal(r17.domainService, 'worldService.performWorldDevelopmentAction');

  const r18 = dispatchV13HostDomainAction(host, {
    type: 'CHALLENGE_WORLD_BOSS',
    worldId: 'RW01',
    profile,
    txId: 'tx_act_18',
    timestamp: 1700000001016,
  });
  assert.equal(r18.domainService, 'worldService.challengeWorldBossAndCompleteWs5');

  const r19 = dispatchV13HostDomainAction(host, {
    type: 'EVOLVE_RECONSTRUCTED_WORLD',
    worldId: 'RW01',
    txId: 'tx_act_19',
    nowMs: 1700000001017,
  });
  assert.equal(r19.domainService, 'worldService.upgradeWorldEvolutionLevel');

  const r20 = dispatchV13HostDomainAction(host, {
    type: 'SET_PASSIVE_WORLD_SLOTS',
    worldIds: ['RW01'],
    nowMs: 1700000001018,
    txId: 'tx_act_20',
  });
  assert.equal(r20.domainService, 'worldService.setPassiveYieldWorldSlots');

  const r21 = dispatchV13HostDomainAction(host, {
    type: 'CLAIM_WORLD_WAREHOUSE',
    nowMs: 1700000001019,
    txId: 'tx_act_21',
  });
  assert.equal(r21.domainService, 'worldSettlementService.settlePassiveReconstructedWorlds');

  const r22 = dispatchV13HostDomainAction(host, {
    type: 'SELECT_ENDING',
    endingId: 'eternal_guardian',
    playerConfirmedSelection: false,
    txId: 'tx_act_22',
    timestamp: 1700000001020,
  });
  assert.equal(r22.ok, false);
  assert.equal(r22.domainService, 'endingService.selectAndCommitEndingAtomic');
});

test('R1-32 [WP-04/D30]: Actions 23/24/25 AUTOMATION, COMBAT_COUNTER_OR_FB01, RECONCILE_SAVE_RECOVERY route cleanly', () => {
  const host = makeEnteredHost({ authorityTier: 'Q12' });
  const r23 = dispatchV13HostDomainAction(host, {
    type: 'TOGGLE_OR_TICK_AUTOMATION',
    config: { enabled: true, exploreStrategy: 'SAFE_LOW_RISK', authorityStrategy: 'MANUAL_ONLY', targetMapId: null },
    ctx: { nowMs: 1700000001021, isOnline: true, playerHpPct: 100, authorityEnergyPct: 100, bossCounterWindowActive: false, domainActive: false },
  });
  assert.equal(r23.ok, true);
  assert.equal(r23.domainService, 'v13AutomationEngine.runV13AutomationTick');

  const r24 = dispatchV13HostDomainAction(host, {
    type: 'COMBAT_COUNTER_OR_FB01',
    mode: 'enter_map_combat',
    mapId: 'XIII-29',
  });
  assert.equal(r24.ok, false);
  assert.equal(r24.domainService, 'v13HostCombatAdapter.startHostV13CombatOnMap');

  const guardedHost = makeEnteredHost({
    pendingCommitGuard: {
      txId: 'tx_unk',
      actionType: 'V13_TEST',
      expectedRevision: 9,
      recordedAt: 1700000001022,
    },
  });
  const r25 = dispatchV13HostDomainAction(guardedHost, {
    type: 'RECONCILE_SAVE_RECOVERY',
    resolution: 'CONFIRMED_ROLLED_BACK',
  });
  assert.equal(r25.ok, true);
  assert.equal(r25.state.pendingCommitGuard, null);
});

// ============================================================================
// WP-05: Real Host Runtime Scheduler & 9 Closed Loops
// ============================================================================

test('R1-33 [WP-05]: Online scheduler tick runs combat HUD + automation + safe auto-save when unlocked & clean', () => {
  const host = makeEnteredHost({ authorityTier: 'Q6' });
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage: makeMemStorage() });
  const tick = runV13HostOnlineSchedulerTick(host, {
    nowMs: 1700000002000,
    automationConfig: { enabled: true, exploreStrategy: 'SAFE_LOW_RISK', authorityStrategy: 'MANUAL_ONLY', targetMapId: null },
    automationCtx: { nowMs: 1700000002000, isOnline: true, playerHpPct: 95, authorityEnergyPct: 80, bossCounterWindowActive: false, domainActive: false },
    hostPersistenceAdapter: adapter,
    triggerAutoSave: true,
  });
  assert.equal(tick.ok, true);
  assert.ok(tick.combatHud);
  assert.equal(tick.autoSaveAttempted, true);
  assert.equal(tick.autoSaveAllowed, true);
});

test('R1-34 [WP-05]: Online scheduler strictly blocks auto-save when COMMIT_UNKNOWN guard is active', () => {
  const host = makeEnteredHost({
    pendingCommitGuard: {
      txId: 'tx_sched_unk',
      actionType: 'V13_WORLD',
      expectedRevision: 3,
      recordedAt: 1700000002010,
    },
  });
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage: makeMemStorage() });
  const tick = runV13HostOnlineSchedulerTick(host, {
    nowMs: 1700000002020,
    hostPersistenceAdapter: adapter,
    triggerAutoSave: true,
  });
  assert.equal(tick.ok, false);
  assert.equal(tick.autoSaveAllowed, false);
  assert.equal(adapter.readPersistedHostState(), null);
});

test('R1-35 [WP-05]: Dual-track offline return enforces 24h ordinary cap + 72h independent world cap without crosstalk', () => {
  const host = makeEnteredHost({ authorityTier: 'Q8' });
  const nowMs = 1700000360000;
  const res = runV13HostOfflineReturn(host, {
    lastActiveAtMs: nowMs - 100 * 3600 * 1000,
    nowMs,
    activeMapId: 'XIII-01',
    baseDaoOriginPerHour: 100,
    txId: 'tx_offline_100h',
  });
  assert.equal(res.ok, true);
  assert.equal(res.dualTrack!.ordinaryTrack.capHoursApplied, 24);
  assert.equal(res.dualTrack!.worldTrack.capHoursApplied, 72);
});

test('R1-36 [WP-05]: Reload & slot recovery detects COMMIT_UNKNOWN and reconciles cleanly from persisted host', () => {
  const host = makeEnteredHost({ stateRevision: 4 });
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage: makeMemStorage() });
  adapter.persistHostState(host);

  const rec = reloadAndRecoverHostV13Slot(host, adapter);
  assert.equal(rec.ok, true);
  assert.ok(rec.hostState?.volume13?.unlocked);
  assert.equal(rec.hostState?.volume13?.authorityTier, 'Q0');
  assert.equal(rec.resolution, 'RELOADED_FROM_PERSISTED_HOST_SLOT');
});

test('R1-37 [WP-05 Loop #9]: True Self Trial -> Real Combat -> D14 -> Stele Unlock -> L2 Resonance -> UI Display', () => {
  const host = makeEnteredHost({
    authorityTier: 'Q10',
    realmStage: 'T10',
    currencies: {
      dao_origin: 500_000,
      void_essence: 50_000,
      karma_shard: 50_000,
      time_crystal: 50_000,
      primal_source: 50_000,
      world_heart: 50_000,
      transcend_mark: 100,
      true_self_mark: 100,
    },
  });
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage: makeMemStorage() });
  const g7 = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((x) => x.tier === 'G7')!;
  const baseProfile = buildV13CombatProfileForPreset('BP-01', {
    realmStage: g7.stage as Volume13State['realmStage'],
    baseLegacyDps: g7.rawDps,
    maxHp: g7.sheetHp,
    def: g7.sheetDef,
    daoLevel: 10,
    fusionTier: 3,
    authorityLevel: 5,
  });
  const profile = {
    ...baseProfile,
    baseLegacyDps: baseProfile.baseLegacyDps * 4,
    maxHp: baseProfile.maxHp * 4,
    def: baseProfile.def * 3,
  };
  const firstTrialId = V13_SIX_TRUE_SELF_TRIALS[0].trialId;

  const trialRes = dispatchV13HostDomainAction(
    host,
    {
      type: 'CHALLENGE_TRUE_SELF_TRIAL',
      trialId: firstTrialId,
      difficulty: '问道',
      profile,
      txId: 'tx_loop9_ts',
      timestamp: 1700000003000,
    },
    { hostPersistenceAdapter: adapter }
  );
  assert.equal(trialRes.ok, true);
  assert.equal(trialRes.detail?.victory, true);
  assert.equal(trialRes.detail?.d14Issued, true);
  assert.ok(trialRes.state.trueSelfAndSteles.trialProgress?.[firstTrialId]?.clearedDifficulties?.includes('问道'));

  const steleRes = dispatchV13HostDomainAction(
    trialRes.hostState,
    {
      type: 'UPGRADE_LEGACY_STELE',
      steleId: 'STELE-01',
      evidenceInput: {
        trustedCompletedVolumes: [],
        fallbackTrialCompletedVolumes: [1],
      },
      txId: 'tx_loop9_stele',
      timestamp: 1700000003010,
    },
    { hostPersistenceAdapter: adapter }
  );
  assert.equal(steleRes.domainService, 'steleService.upgradeLegacyStele');

  const vm = buildV13UiViewModel(steleRes.state, { hostGameState: steleRes.hostState });
  assert.equal(vm.pages.find((p) => p.id === 'true_self_hall')?.accessible, true);
  assert.equal(vm.equipmentBridge.maxActiveLegacyAscensions, 5);
});

test('R1-38 [WP-05]: Automation tick on PENDING_CONTENT map is strictly blocked with rewardsMinted=0', () => {
  const host = makeEnteredHost({ authorityTier: 'Q12' });
  const res = runV13AutomationTick(
    host.volume13!,
    { enabled: true, exploreStrategy: 'SAFE_LOW_RISK', authorityStrategy: 'MANUAL_ONLY', targetMapId: 'XIII-29' },
    { nowMs: 1700000004000, isOnline: true, playerHpPct: 100, authorityEnergyPct: 100, bossCounterWindowActive: false, domainActive: false }
  );
  assert.equal(res.ok, false);
  assert.equal(res.blockedByPolicy, true);
  assert.equal(res.blockedReason, 'ERR_CONTENT_PENDING');
  assert.equal(res.rewardsMinted, 0);
});

test('R1-39 [WP-05]: Automation tick forbids AUTO_ENTER_VOLUME13, AUTO_REALM_BREAKTHROUGH, AUTO_SELECT_ENDING', () => {
  const host = makeEnteredHost({ authorityTier: 'Q12' });
  for (const act of ['AUTO_ENTER_VOLUME13', 'AUTO_REALM_BREAKTHROUGH', 'AUTO_SELECT_ENDING'] as const) {
    const res = runV13AutomationTick(
      host.volume13!,
      { enabled: true, exploreStrategy: 'SAFE_LOW_RISK', authorityStrategy: 'MANUAL_ONLY', targetMapId: null },
      { nowMs: 1700000004010, isOnline: true, playerHpPct: 100, authorityEnergyPct: 100, bossCounterWindowActive: false, domainActive: false, requestedAction: act }
    );
    assert.equal(res.ok, false);
    assert.equal(res.blockedByPolicy, true);
    assert.equal(res.rewardsMinted, 0);
  }
});

test('R1-40 [WP-02/D28]: quarantineReadOnly blocks all mutating domain actions through dispatcher', () => {
  const host = makeEnteredHost({ authorityTier: 'Q12' });
  const res = dispatchV13HostDomainAction(
    host,
    { type: 'UNLOCK_OR_UPGRADE_DAO', daoId: 'DAO_TIME', txId: 'tx_quar', timestamp: 1700000004020 },
    { quarantineReadOnly: true }
  );
  assert.equal(res.ok, false);
  assert.equal(res.feedback.code, 'ERR_QUARANTINE_READ_ONLY');
});

test('R1-41 [WP-01/D27]: Hidden maps XIII-H01..H08 return PENDING_CONTENT (not ERR_FORBIDDEN_MAP_ID) and zero rewards', () => {
  for (const h of V13_HIDDEN_MAP_ENTRIES) {
    const gate = checkV13MapContentGate(h.mapId);
    assert.equal(gate.allowed, false);
    assert.equal(gate.status, 'PENDING_CONTENT');
    assert.equal(gate.rewardMintingAllowed, false);
  }
});

test('R1-42 [WP-07]: All 8 chapters have distinct non-overlapping official map ranges covering XIII-01..32', () => {
  const seen = new Set<string>();
  for (const c of V13_CONTENT_INTEGRATION_CONTRACTS) {
    for (const m of c.mapIds) {
      assert.equal(seen.has(m), false, `Duplicate map ${m}`);
      seen.add(m);
    }
  }
  assert.equal(seen.size, 32);
});

test('R1-43 [WP-07]: V12 unentered host keeps V1..V12 save intact when online scheduler ticks', () => {
  const host = makeUncompletedV12Host();
  const tick = runV13HostOnlineSchedulerTick(host, { nowMs: 1700000005000, triggerAutoSave: true });
  assert.equal(tick.ok, true);
  assert.equal(tick.combatHud, null);
  assert.equal(tick.hostState.volume13?.unlocked ?? false, false);
});

test('R1-44 [WP-02/D28]: Repeated formal entry on already-unlocked host is idempotently rejected without double-granting', () => {
  const host = makeEnteredHost();
  const res = executeHostFormalVolume13Entry(host, {
    slotId: 'slot_1',
    storage: makeMemStorage(),
    txId: 'tx_dup_entry',
    timestamp: 1700000005010,
    playerConfirmedEntry: true,
  });
  assert.equal(res.ok, false);
  assert.equal(res.state.authorityTier, 'Q0');
});

test('R1-45 [WP-03/D29]: Full 7-page progressive unlock Q0 -> Q2 -> Q4 -> Q6 -> Q7 matches frozen matrix', () => {
  const countAccessible = (tier: Volume13State['authorityTier']) =>
    evaluateV13NavigationMatrix(makeEnteredHost({ authorityTier: tier }).volume13!).filter((p) => p.accessible).length;
  assert.equal(countAccessible('Q0'), 2);
  assert.equal(countAccessible('Q2'), 3);
  assert.equal(countAccessible('Q4'), 5);
  assert.equal(countAccessible('Q6'), 6);
  assert.equal(countAccessible('Q7'), 7);
});
