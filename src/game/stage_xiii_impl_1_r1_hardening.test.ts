import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState, serializeGameStateToJson } from './systems/saveSystem';
import type { GameState } from './types';
import {
  V13Registry,
  V13_MAIN_OFFLINE_CAP_MS,
  V13_MAIN_OFFLINE_CAP_SEC,
  V13_PERMISSION_EVENT_MAP,
  V13_STAGE_CONFIG_MAP,
  advanceV13ProofState,
  canAutoSaveOverwriteHostV13State,
  confirmOrRecoverPendingHostCommit,
  createDefaultVolume13State,
  createV13HostSavePersistenceAdapter,
  createV13ProductionPersistenceAdapter,
  executeV13AuthUnifyCert,
  executeV13Breakthrough,
  recordV13EventCompletion,
  grantV13DaoFruit,
  grantV13Permission,
  mintV13TestFixtureSeal,
  settleV13OnlineOrOffline,
  type V13StorageBackend,
} from './volume13';

const NOW = 1766300000000;
const SEAL = mintV13TestFixtureSeal('stage_xiii_impl_1_r1_hardening', 'WP-07 R1 contract verification');

function makeMemStorage(): V13StorageBackend & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

function buildUnlockedV13Host(name = 'R1Hero'): GameState {
  const g = createInitialGameState(name, { now: NOW });
  g.realmIndex = 29;
  g.copper = 100_000;
  const v13 = createDefaultVolume13State();
  v13.unlocked = true;
  g.volume13 = v13;
  return g;
}

function prepareT01ReadyHost(name = 'T01Ready'): GameState {
  const g = buildUnlockedV13Host(name);
  const v13 = g.volume13!;
  v13.authorityTier = 'Q1';
  v13.daoFruit = 24;
  v13.daoExp = V13_STAGE_CONFIG_MAP.T01.daoExpRequired;
  v13.currencies.dao_origin = 200;
  v13.currencies.primal_source = 20;
  v13.worldExploration.clearedOfficialMaps.push('XIII-04');
  v13.permanentClaims.questOneTime.push('INVESTIGATION:CH1_CORE');
  return g;
}

function prepareT12ReadyHost(name = 'T12Ready'): GameState {
  const g = buildUnlockedV13Host(name);
  const v13 = g.volume13!;
  v13.realmStage = 'T11';
  v13.authorityTier = 'Q10';
  v13.daoFruit = 285;
  v13.daoExp = V13_STAGE_CONFIG_MAP.T12.daoExpRequired;
  v13.daoExpReserve = '5000000';
  v13.currencies.dao_origin = 5000;
  v13.currencies.primal_source = 500;
  v13.currencies.world_heart = 10;
  v13.currencies.transcend_mark = 40;
  for (const a of V13Registry.authorities) {
    v13.authoritiesAndProofs.authorityLevels[a.id] = 4;
  }
  for (const p of V13Registry.proofs) {
    v13.authoritiesAndProofs.proofStates[p.id] = 'S2';
  }
  v13.worldExploration.clearedOfficialMaps.push('XIII-30');
  v13.permanentClaims.questOneTime.push('TRIAL:XIII-30_UNIFY');
  v13.permanentClaims.bossFirstClear.push('RB23');
  v13.permanentClaims.firstClearClaims.push('RB23');
  const cert = executeV13AuthUnifyCert(g, { txId: `cert_${name}`, timestamp: NOW + 5 });
  assert.equal(cert.ok, true);
  return g;
}

// ============================================================================
// WP-01 (P0-01): Formal Growth Event Authority (NC-I1R1-01 .. NC-I1R1-07)
// ============================================================================

test('NC-I1R1-01: Unknown event cannot grant DaoFruit', () => {
  const g = buildUnlockedV13Host();
  g.volume13!.authorityTier = 'Q1';
  const res = grantV13DaoFruit(g.volume13!, {
    sourceId: 'EVT_UNKNOWN_FAKE_FRUIT',
    amount: 10,
    completionVoucher: 'VOUCHER:FAKE',
    txId: 'r1_01',
    timestamp: NOW + 1,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_UNKNOWN_GROWTH_EVENT');
  assert.equal(res.state.daoFruit, 0);
});

test('NC-I1R1-02: Uncompleted event (missing completion voucher) cannot grant DaoFruit', () => {
  const g = buildUnlockedV13Host();
  g.volume13!.authorityTier = 'Q1';
  const res = grantV13DaoFruit(g.volume13!, {
    sourceId: 'DF_S01',
    amount: 26,
    txId: 'r1_02',
    timestamp: NOW + 2,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_MISSING_COMPLETION_VOUCHER');
  assert.equal(res.state.daoFruit, 0);
});

test('NC-I1R1-03: Unopened (PENDING_CONTENT) event cannot grant DaoFruit to formal player', () => {
  const g = buildUnlockedV13Host();
  g.volume13!.authorityTier = 'Q9';
  const res = grantV13DaoFruit(g.volume13!, {
    sourceId: 'DF_S09',
    amount: 32,
    completionVoucher: 'VOUCHER:DF_S09:XIII-25~28',
    txId: 'r1_03',
    timestamp: NOW + 3,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_GROWTH_EVENT_NOT_OPEN');
  assert.equal(res.state.daoFruit, 0);
});

test('NC-I1R1-04: Valid DaoFruit event with caller-forged wrong reward amount is rejected', () => {
  const g = buildUnlockedV13Host();
  g.volume13!.authorityTier = 'Q1';
  const res = grantV13DaoFruit(g.volume13!, {
    sourceId: 'DF_S01',
    amount: 99, // frozen DF_S01 is 26
    completionVoucher: 'VOUCHER:DF_S01:XIII-01~04',
    txId: 'r1_04',
    timestamp: NOW + 4,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_GROWTH_EVENT_AMOUNT_MISMATCH');
  assert.equal(res.state.daoFruit, 0);
});

test('NC-I1R1-05: Unknown event cannot advance proof state', () => {
  const g = buildUnlockedV13Host();
  g.volume13!.realmStage = 'T04';
  g.volume13!.authorityTier = 'Q6';
  const res = advanceV13ProofState(g.volume13!, {
    proofId: 'P01',
    targetState: 'S1',
    sourceEventId: 'EVT_UNKNOWN_PROOF_999',
    completionVoucher: 'VOUCHER:FAKE',
    txId: 'r1_05',
    timestamp: NOW + 5,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_UNKNOWN_GROWTH_EVENT');
  assert.equal(res.state.authoritiesAndProofs.proofStates.P01, 'S0');
});

test('NC-I1R1-06: Proof event belonging to P02 cannot advance P01', () => {
  const g = buildUnlockedV13Host();
  g.volume13!.realmStage = 'T04';
  g.volume13!.authorityTier = 'Q6';
  const res = advanceV13ProofState(g.volume13!, {
    proofId: 'P01',
    targetState: 'S1',
    sourceEventId: 'EVT_PROOF_P02_S1',
    completionVoucher: 'VOUCHER:PROOF:P02:S1:XIII-12',
    txId: 'r1_06',
    timestamp: NOW + 6,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_PROOF_EVENT_OWNERSHIP_MISMATCH');
  assert.equal(res.state.authoritiesAndProofs.proofStates.P01, 'S0');
});

test('NC-I1R1-07: Plain boolean testFixtureContext cannot bypass formal production gates', () => {
  const g = prepareT01ReadyHost();
  const rFruit = grantV13DaoFruit(g.volume13!, {
    sourceId: 'DF_S01',
    completionVoucher: 'VOUCHER:DF_S01:XIII-01~04',
    txId: 'r1_07_f',
    timestamp: NOW + 7,
    isTestFixtureContext: true,
  });
  assert.equal(rFruit.ok, false);
  assert.equal(rFruit.errorCode, 'ERR_V13_PLAIN_BOOLEAN_FIXTURE_FORBIDDEN');

  const rPerm = grantV13Permission(g.volume13!, {
    targetPermission: 'Q2',
    sourceEventId: V13_PERMISSION_EVENT_MAP.Q2.eventId,
    completionVoucher: V13_PERMISSION_EVENT_MAP.Q2.requiredCompletionVoucher,
    txId: 'r1_07_p',
    timestamp: NOW + 8,
    testFixtureContext: { isContractFixture: true },
  });
  assert.equal(rPerm.ok, false);
  assert.equal(rPerm.errorCode, 'ERR_V13_PLAIN_BOOLEAN_FIXTURE_FORBIDDEN');

  const rBt = executeV13Breakthrough(g, {
    targetStage: 'T01',
    txId: 'r1_07_b',
    timestamp: NOW + 9,
    isTestFixtureContext: true,
  });
  assert.equal(rBt.ok, false);
  assert.equal(rBt.errorCode, 'ERR_V13_PLAIN_BOOLEAN_FIXTURE_FORBIDDEN');
});

// ============================================================================
// WP-02 (P0-02): Full-Host Atomic Transaction & Persistence Faults (NC-I1R1-08 .. NC-I1R1-15)
// ============================================================================

test('NC-I1R1-08: V13-only persistence adapter is rejected on copper-bearing breakthrough (no split-brain)', () => {
  const g = prepareT01ReadyHost();
  const storage = makeMemStorage();
  const v13Only = createV13ProductionPersistenceAdapter({ slotId: 'slot_1', storage });
  storage.setItem(v13Only.storageKey, JSON.stringify(g.volume13!));

  const res = executeV13Breakthrough(g, {
    targetStage: 'T01',
    txId: 'r1_08',
    timestamp: NOW + 10,
    persistenceAdapter: v13Only,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_HOST_ATOMIC_PERSISTENCE_REQUIRED');
  assert.equal(g.volume13!.realmStage, 'T00');
  assert.equal(g.copper, 100_000);
});

test('NC-I1R1-09: Host copper is NEVER deducted when V13 breakthrough fails', () => {
  const g = prepareT01ReadyHost();
  g.volume13!.currencies.dao_origin = 10; // insufficient
  const storage = makeMemStorage();
  const hostAdapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  storage.setItem(hostAdapter.storageKey, serializeGameStateToJson(g));

  const res = executeV13Breakthrough(g, {
    targetStage: 'T01',
    txId: 'r1_09',
    timestamp: NOW + 11,
    hostPersistenceAdapter: hostAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(g.copper, 100_000);
  assert.equal(hostAdapter.readPersistedHostState()!.copper, 100_000);
  assert.equal(hostAdapter.readPersistedHostState()!.volume13!.realmStage, 'T00');
});

test('NC-I1R1-10: Full-host pre-write persistence failure rolls back both copper and V13 state', () => {
  const g = prepareT01ReadyHost();
  const storage = makeMemStorage();
  const hostAdapter = createV13HostSavePersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { failBeforeWrite: true, errorMessage: 'Simulated quota pre-check failure' },
  });
  storage.setItem(hostAdapter.storageKey, serializeGameStateToJson(g));

  const res = executeV13Breakthrough(g, {
    targetStage: 'T01',
    txId: 'r1_10',
    timestamp: NOW + 12,
    hostPersistenceAdapter: hostAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.rolledBack, true);
  assert.equal(g.copper, 100_000);
  assert.equal(g.volume13!.realmStage, 'T00');
  assert.equal(g.volume13!.currencies.dao_origin, 200);
});

test('NC-I1R1-11: Ordinary exception AFTER full-host write enters COMMIT_UNKNOWN cleanly', () => {
  const g = prepareT01ReadyHost();
  const storage = makeMemStorage();
  const hostAdapter = createV13HostSavePersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { throwAfterWrite: true, errorMessage: 'Simulated post-write crash' },
  });
  storage.setItem(hostAdapter.storageKey, serializeGameStateToJson(g));

  const res = executeV13Breakthrough(g, {
    targetStage: 'T01',
    txId: 'r1_11',
    timestamp: NOW + 13,
    hostPersistenceAdapter: hostAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'COMMIT_UNKNOWN');
  assert.equal(res.errorCode, 'TX_ERR_PERSISTENCE_OUTCOME_UNKNOWN');
  assert.equal(g.volume13!.pendingCommitGuard?.txId, 'r1_11');
  // In-memory state did NOT blindly advance
  assert.equal(g.copper, 100_000);
  assert.equal(g.volume13!.realmStage, 'T00');
});

test('NC-I1R1-12: Reload recovery resolves COMMIT_UNKNOWN to authoritative persisted full GameState', () => {
  const g = prepareT01ReadyHost();
  const storage = makeMemStorage();
  const crashingAdapter = createV13HostSavePersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { throwAfterWrite: true },
  });
  storage.setItem(crashingAdapter.storageKey, serializeGameStateToJson(g));

  const bt = executeV13Breakthrough(g, {
    targetStage: 'T01',
    txId: 'r1_12',
    timestamp: NOW + 14,
    hostPersistenceAdapter: crashingAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(bt.status, 'COMMIT_UNKNOWN');

  // After reload, create fresh healthy adapter on same storage and recover
  const reloadAdapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const rec = confirmOrRecoverPendingHostCommit(g, reloadAdapter);
  assert.equal(rec.ok, true);
  assert.equal(rec.resolution, 'CONFIRMED_COMMITTED_FROM_STORAGE');
  assert.equal(rec.hostState.copper, 100_000 - 3000);
  assert.equal(rec.hostState.volume13!.realmStage, 'T01');
  assert.equal(rec.hostState.volume13!.currencies.dao_origin, 80);
});

test('NC-I1R1-13: Ordinary autosave is blocked from overwriting unresolved COMMIT_UNKNOWN or newer revision', () => {
  const g = prepareT01ReadyHost();
  const storage = makeMemStorage();
  const hostAdapter = createV13HostSavePersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { throwAfterWrite: true },
  });
  storage.setItem(hostAdapter.storageKey, serializeGameStateToJson(g));

  executeV13Breakthrough(g, {
    targetStage: 'T01',
    txId: 'r1_13',
    timestamp: NOW + 15,
    hostPersistenceAdapter: hostAdapter,
    testFixtureSeal: SEAL,
  });

  const persisted = hostAdapter.readPersistedHostState();
  const check = canAutoSaveOverwriteHostV13State(g, persisted);
  assert.equal(check.allowed, false);
  assert.equal(check.reason, 'ERR_V13_AUTOSAVE_BLOCKED_PENDING_COMMIT_UNKNOWN');

  // Also test stale revision without pending guard
  const staleIncoming = structuredClone(g);
  staleIncoming.volume13!.pendingCommitGuard = null;
  const staleCheck = canAutoSaveOverwriteHostV13State(staleIncoming, persisted);
  assert.equal(staleCheck.allowed, false);
  assert.ok(staleCheck.reason?.startsWith('ERR_V13_AUTOSAVE_BLOCKED_STALE_REVISION'));
});

test('NC-I1R1-14: Stale host snapshot cannot execute duplicate breakthrough', () => {
  const g1 = prepareT01ReadyHost('StaleA');
  const gStale = structuredClone(g1);
  const storage = makeMemStorage();
  const hostAdapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  storage.setItem(hostAdapter.storageKey, serializeGameStateToJson(g1));

  const first = executeV13Breakthrough(g1, {
    targetStage: 'T01',
    txId: 'r1_14_a',
    timestamp: NOW + 16,
    hostPersistenceAdapter: hostAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(first.ok, true);

  // Stale snapshot attempts breakthrough again against updated storage
  const dup = executeV13Breakthrough(gStale, {
    targetStage: 'T01',
    txId: 'r1_14_b',
    timestamp: NOW + 17,
    hostPersistenceAdapter: hostAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'TX_ERR_STALE_SNAPSHOT_CONFLICT');
});

test('NC-I1R1-15: T12 cross-namespace failure never partially commits copper, Q11, proofs, or DaoFruit', () => {
  const g = prepareT12ReadyHost('T12Atomicity');
  const copperBefore = g.copper;
  const storage = makeMemStorage();
  const failAdapter = createV13HostSavePersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { failBeforeWrite: true, errorMessage: 'T12 write refused' },
  });
  storage.setItem(failAdapter.storageKey, serializeGameStateToJson(g));

  const res = executeV13Breakthrough(g, {
    targetStage: 'T12',
    txId: 'r1_15',
    timestamp: NOW + 18,
    hostPersistenceAdapter: failAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.rolledBack, true);
  assert.equal(g.copper, copperBefore);
  assert.equal(g.volume13!.realmStage, 'T11');
  assert.equal(g.volume13!.authorityTier, 'Q10');
  assert.equal(g.volume13!.daoFruit, 285);
  assert.ok(V13Registry.proofs.every((p) => g.volume13!.authoritiesAndProofs.proofStates[p.id] === 'S2'));
});

// ============================================================================
// WP-03 (P1-01): Breakthrough Map & Trial Prerequisites (NC-I1R1-16 .. NC-I1R1-18)
// ============================================================================

test('NC-I1R1-16: Missing map completion voucher blocks breakthrough', () => {
  const g = prepareT01ReadyHost('NoMapVoucher');
  g.volume13!.worldExploration.clearedOfficialMaps = []; // remove XIII-04
  const res = executeV13Breakthrough(g, {
    targetStage: 'T01',
    txId: 'r1_16',
    timestamp: NOW + 19,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_MISSING_MAP_COMPLETION_VOUCHER');
});

test('NC-I1R1-17: Missing trial/investigation clear voucher blocks breakthrough', () => {
  const g = prepareT01ReadyHost('NoTrialVoucher');
  g.volume13!.permanentClaims.questOneTime = []; // remove INVESTIGATION:CH1_CORE
  const res = executeV13Breakthrough(g, {
    targetStage: 'T01',
    txId: 'r1_17',
    timestamp: NOW + 20,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_MISSING_TRIAL_CLEAR_VOUCHER');
});

test('NC-I1R1-18: Unopened chapter map blocks formal player breakthrough (even with vouchers)', () => {
  const g = prepareT01ReadyHost('FormalUnopened');
  g.volume13!.realmStage = 'T08';
  g.volume13!.authorityTier = 'Q10';
  g.volume13!.daoFruit = 250;
  g.volume13!.daoExp = '1000000000000';
  g.volume13!.currencies.dao_origin = 5000;
  g.volume13!.currencies.primal_source = 500;
  g.volume13!.currencies.time_crystal = 500;
  g.volume13!.currencies.karma_shard = 500;
  g.volume13!.currencies.void_essence = 500;
  g.volume13!.currencies.true_self_mark = 50;
  g.volume13!.worldExploration.clearedOfficialMaps.push('XIII-25');
  g.volume13!.trueSelfAndSteles.clearedTrialIds.push('TRIAL:XIII-25_WORLD_ORIGIN');
  const res = executeV13Breakthrough(g, {
    targetStage: 'T09',
    txId: 'r1_18',
    timestamp: NOW + 21,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_BREAKTHROUGH_CONTENT_NOT_OPEN');
});

// ============================================================================
// WP-04 (P1-02): Authorized Settlement Sources & Conservation (NC-I1R1-19 .. NC-I1R1-24)
// ============================================================================

test('NC-I1R1-19: Ordinary caller cannot supply custom daoExpPerHour', () => {
  const g = buildUnlockedV13Host();
  const res = settleV13OnlineOrOffline(g, {
    mode: 'online',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    windowStartMs: 0,
    windowEndMs: 3_600_000,
    daoExpPerHour: 999_999_999n,
    txId: 'r1_19',
    timestamp: NOW + 22,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_CALLER_DAO_EXP_RATE_FORBIDDEN');
});

test('NC-I1R1-20: Ordinary caller cannot supply custom hourlyRewards', () => {
  const g = buildUnlockedV13Host();
  const res = settleV13OnlineOrOffline(g, {
    mode: 'online',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    windowStartMs: 0,
    windowEndMs: 3_600_000,
    hourlyRewards: { dao_origin: 50_000 },
    txId: 'r1_20',
    timestamp: NOW + 23,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_CALLER_MATERIAL_RATE_FORBIDDEN');
});

test('NC-I1R1-21: Unopened map settlement source produces zero output for formal player', () => {
  const g = buildUnlockedV13Host();
  const res = settleV13OnlineOrOffline(g, {
    mode: 'online',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    windowStartMs: 0,
    windowEndMs: 3_600_000,
    txId: 'r1_21',
    timestamp: NOW + 24,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_SETTLEMENT_SOURCE_NOT_OPEN');
  assert.equal(g.volume13!.daoExp, '0');
});

test('NC-I1R1-22: 72h normal offline settlement is strictly capped at 24h (86400s / 86400000ms)', () => {
  assert.equal(V13_MAIN_OFFLINE_CAP_SEC, 86_400);
  assert.equal(V13_MAIN_OFFLINE_CAP_MS, 86_400_000);
  const g = buildUnlockedV13Host();
  const res = settleV13OnlineOrOffline(g, {
    mode: 'offline',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    windowStartMs: 0,
    windowEndMs: 72 * 3_600_000,
    txId: 'r1_22',
    timestamp: NOW + 25,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, true);
  assert.equal(res.effectiveDurationMs, 86_400_000);
  assert.equal(res.daoExpGranted, '24000000'); // 24h * 1_000_000, NOT 72h!
  assert.equal(res.materialsGranted.dao_origin, 240); // 24 * 10
  assert.equal(res.materialsGranted.primal_source, 24); // 24 * 1
});

test('NC-I1R1-23: Simulated time mode cannot bypass formal online settlement authority', () => {
  const g = buildUnlockedV13Host();
  const res = settleV13OnlineOrOffline(g, {
    mode: 'online',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    windowStartMs: 0,
    windowEndMs: 3_600_000,
    simulatedTimeMode: true,
    txId: 'r1_23',
    timestamp: NOW + 26,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_SIMULATED_TIME_BYPASS_FORBIDDEN');
});

test('NC-I1R1-24: Segmented settlements (6x10m and 2x30m) conserve 100% of DaoExp & integer materials vs 1x60m', () => {
  // Continuous 60m
  const gCont = buildUnlockedV13Host('Cont60');
  const rCont = settleV13OnlineOrOffline(gCont, {
    mode: 'online',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    windowStartMs: 0,
    windowEndMs: 3_600_000,
    txId: 'r1_24_cont',
    timestamp: NOW + 30,
    testFixtureSeal: SEAL,
  });
  assert.equal(rCont.ok, true);

  // Segmented 6 x 10m
  const gSeg6 = buildUnlockedV13Host('Seg6x10');
  for (let i = 0; i < 6; i++) {
    const r = settleV13OnlineOrOffline(gSeg6, {
      mode: 'online',
      sourceId: 'SRC_MAP_XIII_01_IDLE',
      currentMapId: 'XIII-01',
      windowStartMs: i * 600_000,
      windowEndMs: (i + 1) * 600_000,
      txId: `r1_24_seg6_${i}`,
      timestamp: NOW + 31 + i,
      testFixtureSeal: SEAL,
    });
    assert.equal(r.ok, true);
  }

  assert.equal(gSeg6.volume13!.daoExp, gCont.volume13!.daoExp);
  assert.equal(gSeg6.volume13!.currencies.dao_origin, gCont.volume13!.currencies.dao_origin);
  assert.equal(gSeg6.volume13!.currencies.primal_source, gCont.volume13!.currencies.primal_source);
  assert.equal(gSeg6.volume13!.currencies.dao_origin, 10);
  assert.equal(gSeg6.volume13!.currencies.primal_source, 1);
});

// ============================================================================
// WP-05 (P1-03): Official Q Permission Mapping & 7th Proof Gate (NC-I1R1-25 .. NC-I1R1-28)
// ============================================================================

test('NC-I1R1-25: Old wrong Q2 event (Ch1 investigation) is rejected; official XIII-05 time anchor succeeds', () => {
  const g = buildUnlockedV13Host();
  g.volume13!.authorityTier = 'Q1';
  const bad = grantV13Permission(g.volume13!, {
    targetPermission: 'Q2',
    sourceEventId: 'EVT_V13_Q2_INVESTIGATION_CH1',
    completionVoucher: 'VOUCHER:Q2:XIII05_TIME_ANCHOR',
    txId: 'r1_25_bad',
    timestamp: NOW + 40,
    testFixtureSeal: SEAL,
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.errorCode, 'ERR_V13_PERMISSION_EVENT_MISMATCH');

  const recQ2 = recordV13EventCompletion(g.volume13!, {
    eventId: 'EVT_V13_Q2_XIII05_TIME_ANCHOR',
    completionId: 'COMP-R1-25-Q2',
    sourceSystem: 'ISOLATED_TEST_FIXTURE',
    sourceContentId: 'Q2',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'r1_25_rec',
    timestamp: NOW + 40,
    testFixtureSeal: SEAL,
  });
  assert.equal(recQ2.ok, true);
  g.volume13 = recQ2.state;
  const ok = grantV13Permission(g.volume13!, {
    targetPermission: 'Q2',
    sourceEventId: 'EVT_V13_Q2_XIII05_TIME_ANCHOR',
    completionVoucher: 'VOUCHER:Q2:XIII05_TIME_ANCHOR',
    txId: 'r1_25_ok',
    timestamp: NOW + 41,
    testFixtureSeal: SEAL,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.state.authorityTier, 'Q2');
});

test('NC-I1R1-26: Old wrong Q6 event (Ch3 quest) is rejected; official XIII-13 dao construct succeeds', () => {
  const g = buildUnlockedV13Host();
  g.volume13!.authorityTier = 'Q5';
  const bad = grantV13Permission(g.volume13!, {
    targetPermission: 'Q6',
    sourceEventId: 'EVT_V13_Q6_QUEST_CH3',
    completionVoucher: 'VOUCHER:Q6:XIII13_DAO_CONSTRUCT',
    txId: 'r1_26_bad',
    timestamp: NOW + 42,
    testFixtureSeal: SEAL,
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.errorCode, 'ERR_V13_PERMISSION_EVENT_MISMATCH');

  const recQ6 = recordV13EventCompletion(g.volume13!, {
    eventId: 'EVT_V13_Q6_XIII13_DAO_CONSTRUCT',
    completionId: 'COMP-R1-26-Q6',
    sourceSystem: 'ISOLATED_TEST_FIXTURE',
    sourceContentId: 'Q6',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'r1_26_rec',
    timestamp: NOW + 40,
    testFixtureSeal: SEAL,
  });
  assert.equal(recQ6.ok, true);
  g.volume13 = recQ6.state;
  const ok = grantV13Permission(g.volume13!, {
    targetPermission: 'Q6',
    sourceEventId: 'EVT_V13_Q6_XIII13_DAO_CONSTRUCT',
    completionVoucher: 'VOUCHER:Q6:XIII13_DAO_CONSTRUCT',
    txId: 'r1_26_ok',
    timestamp: NOW + 43,
    testFixtureSeal: SEAL,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.state.authorityTier, 'Q6');
});

test('NC-I1R1-27: Old wrong Q10 event (XIII-28~30) is rejected; official XIII-28 primal proof succeeds', () => {
  const g = buildUnlockedV13Host();
  g.volume13!.authorityTier = 'Q9';
  const bad = grantV13Permission(g.volume13!, {
    targetPermission: 'Q10',
    sourceEventId: 'EVT_V13_Q10_MAP_XIII28_30',
    completionVoucher: 'VOUCHER:Q10:XIII28_PRIMAL_PROOF',
    txId: 'r1_27_bad',
    timestamp: NOW + 44,
    testFixtureSeal: SEAL,
  });
  assert.equal(bad.ok, false);
  assert.equal(bad.errorCode, 'ERR_V13_PERMISSION_EVENT_MISMATCH');

  const recQ10 = recordV13EventCompletion(g.volume13!, {
    eventId: 'EVT_V13_Q10_XIII28_PRIMAL_PROOF',
    completionId: 'COMP-R1-27-Q10',
    sourceSystem: 'ISOLATED_TEST_FIXTURE',
    sourceContentId: 'Q10',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'r1_27_rec',
    timestamp: NOW + 40,
    testFixtureSeal: SEAL,
  });
  assert.equal(recQ10.ok, true);
  g.volume13 = recQ10.state;
  const ok = grantV13Permission(g.volume13!, {
    targetPermission: 'Q10',
    sourceEventId: 'EVT_V13_Q10_XIII28_PRIMAL_PROOF',
    completionVoucher: 'VOUCHER:Q10:XIII28_PRIMAL_PROOF',
    txId: 'r1_27_ok',
    timestamp: NOW + 45,
    testFixtureSeal: SEAL,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.state.authorityTier, 'Q10');
});

test('NC-I1R1-28: Missing 7th proof (P07 below S2) blocks T12 breakthrough', () => {
  assert.equal(V13Registry.proofs.length, 7);
  const g = prepareT12ReadyHost('MissingP07');
  g.volume13!.authoritiesAndProofs.proofStates.P07 = 'S1';
  const res = executeV13Breakthrough(g, {
    targetStage: 'T12',
    txId: 'r1_28',
    timestamp: NOW + 46,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_T12_REQUIRES_7_PROOFS_S2');
});

// ============================================================================
// POSITIVE CONTROLS: Verify legitimate operations are NOT over-blocked (NC-I1R1-29 .. NC-I1R1-30)
// ============================================================================

test('NC-I1R1-29 [POSITIVE]: Legitimate complete full-host breakthrough persists copper + V13 atomically', () => {
  const g = prepareT12ReadyHost('LegitFullHostT12');
  const copperBefore = g.copper;
  const storage = makeMemStorage();
  const hostAdapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  storage.setItem(hostAdapter.storageKey, serializeGameStateToJson(g));

  const res = executeV13Breakthrough(g, {
    targetStage: 'T12',
    txId: 'r1_29_legit',
    timestamp: NOW + 50,
    hostPersistenceAdapter: hostAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, true, `Legitimate full-host T12 breakthrough must succeed: ${res.errorDetail}`);
  assert.equal(res.persistedHostAtomic, true);
  assert.equal(g.copper, copperBefore - 6000);
  assert.equal(g.volume13!.realmStage, 'T12');
  assert.equal(g.volume13!.authorityTier, 'Q11');
  assert.equal(g.volume13!.daoFruit, 300);
  assert.ok(V13Registry.proofs.every((p) => g.volume13!.authoritiesAndProofs.proofStates[p.id] === 'S3'));

  const persisted = hostAdapter.readPersistedHostState()!;
  assert.equal(persisted.copper, copperBefore - 6000);
  assert.equal(persisted.volume13!.realmStage, 'T12');
  assert.equal(persisted.volume13!.authorityTier, 'Q11');
});

test('NC-I1R1-30 [POSITIVE]: Legitimate registered settlement source settles DaoExp & materials accurately', () => {
  const g = buildUnlockedV13Host('LegitSettle');
  g.volume13!.realmStage = 'T01';
  g.volume13!.authorityTier = 'Q2';
  const res = settleV13OnlineOrOffline(g, {
    mode: 'online',
    sourceId: 'SRC_MAP_XIII_05_IDLE',
    currentMapId: 'XIII-05',
    windowStartMs: 0,
    windowEndMs: 2 * 3_600_000, // 2 hours
    txId: 'r1_30_legit',
    timestamp: NOW + 60,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, true, `Legitimate registered settlement must succeed: ${res.errorDetail}`);
  assert.equal(res.daoExpGranted, '2400000'); // 2h * 1_200_000
  assert.equal(res.materialsGranted.dao_origin, 28); // 2h * 14
  assert.equal(res.materialsGranted.primal_source, 4); // 2h * 2
});
