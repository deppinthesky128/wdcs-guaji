import test from 'node:test';
import assert from 'node:assert/strict';
import { REALMS } from './data/realms';
import { createInitialGameState, exportEncryptedSave, importEncryptedSave, serializeGameStateToJson } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import type { GameState, Volume12AncestorRecord } from './types';
import {
  V13Registry,
  V13_STAGE_CONFIGS,
  V13_STAGE_CONFIG_MAP,
  advanceV13ProofState,
  canAutoSaveOverwriteV13State,
  confirmOrRecoverPendingV13Commit,
  createAndVerifyPreV13Backup,
  createDefaultVolume13State,
  createV13ProductionPersistenceAdapter,
  createV13HostSavePersistenceAdapter,
  mintV13TestFixtureSeal,
  enterVolume13Formal,
  evaluateV13EntryEligibility,
  executeV13AuthUnifyCert,
  executeV13Breakthrough,
  executeV13EconomicEvent,
  executeV13Transaction,
  grantV13DaoExpAtomic,
  recordV13EventCompletion,
  grantV13DaoFruit,
  grantV13Permission,
  restorePreV13ActivationBackup,
  settleV13OnlineOrOffline,
  type V13StorageBackend,
} from './volume13';

const NOW = 1766200000000;
const SEAL = mintV13TestFixtureSeal('stage_xiii_impl_1_progression_economy', 'WP-11 contract fixture');

function makeMemoryStorage(): V13StorageBackend & { map: Map<string, string> } {
  const map = new Map<string, string>();
  return {
    map,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
  };
}

/**
 * Builds a legitimate V12 True Ending (shatter_origin) host GameState ready for V13 entry.
 */
function buildEligibleV12HostState(name = 'V12TrueEndingHero'): GameState {
  const g = createInitialGameState(name, { now: NOW });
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

function enterFreshV13Host(name = 'V13ActiveHero'): { host: GameState; storage: ReturnType<typeof makeMemoryStorage> } {
  const host = buildEligibleV12HostState(name);
  const storage = makeMemoryStorage();
  const backupToken = exportEncryptedSave(host, NOW);
  const res = enterVolume13Formal(host, {
    slotId: 'slot_1',
    rawPreV13SavePayload: backupToken,
    storage,
    txId: `tx_enter_${name}`,
    timestamp: NOW,
  });
  assert.equal(res.ok, true, `Formal entry must succeed: ${res.errorDetail}`);
  return { host, storage };
}

function buildPreT12ReadyHost(): GameState {
  const { host } = enterFreshV13Host('T12ReadyHero');
  const v13 = host.volume13!;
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
  const cert = executeV13AuthUnifyCert(host, { txId: 'tx_cert_pre_t12', timestamp: NOW + 10 });
  assert.equal(cert.ok, true, `C_AUTH_UNIFY_CERT must succeed: ${cert.errorDetail}`);
  return host;
}

// ============================================================================
// WP-01 Entry Gates & WP-00 Backup/Auth/Persistence (NC-I1-01 .. NC-I1-13)
// ============================================================================

test('NC-I1-01: V12 without shatter_origin true ending (including seal_darkness) cannot enter V13', () => {
  const host = buildEligibleV12HostState('SealDarknessHero');
  host.volume12!.endingReached = 'seal_darkness';
  const storage = makeMemoryStorage();
  const tok = exportEncryptedSave(host, NOW);
  const res = enterVolume13Formal(host, { slotId: 'slot_1', rawPreV13SavePayload: tok, storage, txId: 'tx_nc01', timestamp: NOW });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_ENTRY_PREREQS_NOT_MET');
  assert.ok(res.missingRequirements.includes('REQ_V12_TRUE_ENDING_SEAL_DARKNESS_BLOCKED'));
  assert.equal(host.volume13, undefined);
});

test('NC-I1-02: Missing ten ancestors permanent termination blocks V13 entry', () => {
  const host = buildEligibleV12HostState('MissingAncestors');
  host.volume12!.ancestorsTracker.anc_10.permanentlyTerminated = false;
  const elig = evaluateV13EntryEligibility(host);
  assert.equal(elig.eligible, false);
  assert.ok(elig.missingRequirements.includes('REQ_V12_TEN_ANCESTORS_PERMANENTLY_TERMINATED'));
});

test('NC-I1-03: Missing P10 authority blocks V13 entry', () => {
  const host = buildEligibleV12HostState('MissingP10');
  host.volume12!.authorityLevel = 'P9';
  const elig = evaluateV13EntryEligibility(host);
  assert.equal(elig.eligible, false);
  assert.ok(elig.missingRequirements.includes('REQ_V12_AUTHORITY_P10'));
});

test('NC-I1-04: Missing Copper Coffin Lord prerequisite blocks V13 entry', () => {
  const host = buildEligibleV12HostState('MissingCoffin');
  host.volume12!.copperCoffinLordPrereqUnlocked = false;
  const elig = evaluateV13EntryEligibility(host);
  assert.equal(elig.eligible, false);
  assert.ok(elig.missingRequirements.includes('REQ_V12_COPPER_COFFIN_LORD_PREREQ'));
});

test('NC-I1-05: Loading eligible legacy V12 save NEVER auto-activates V13', () => {
  const host = buildEligibleV12HostState('LegacyNoAuto');
  const tok = exportEncryptedSave(host, NOW);
  const imp = importEncryptedSave(tok, NOW + 1000);
  assert.equal(imp.ok, true);
  if (imp.ok) {
    assert.equal(imp.state.volume13, undefined);
    assert.equal(REALMS.length, 30);
  }
});

test('NC-I1-06: Invalid WDCS1 ciphertext (WDCS1.abcd) is rejected by real host backup validation', () => {
  const storage = makeMemoryStorage();
  const res = createAndVerifyPreV13Backup('slot_1', 'WDCS1.abcd', storage);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'BACKUP_INVALID_PAYLOAD');
});

test('NC-I1-07: Already-activated V13 encrypted save cannot become first pre-V13 backup', () => {
  const { host } = enterFreshV13Host('AlreadyV13Hero');
  const v13Tok = exportEncryptedSave(host, NOW + 100);
  const storage = makeMemoryStorage();
  const res = createAndVerifyPreV13Backup('slot_2', v13Tok, storage);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'BACKUP_INVALID_PAYLOAD');
});

test('NC-I1-08: Backup failure blocks formal V13 entry (hostState.volume13 remains undefined)', () => {
  const host = buildEligibleV12HostState('BackupFailHero');
  const tok = exportEncryptedSave(host, NOW);
  const failStorage: V13StorageBackend = {
    getItem: () => null,
    setItem: () => { throw new Error('QuotaExceededError'); },
  };
  const res = enterVolume13Formal(host, {
    slotId: 'slot_1',
    rawPreV13SavePayload: tok,
    storage: failStorage,
    txId: 'tx_nc08',
    timestamp: NOW,
  });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_V13_PRE_ENTRY_BACKUP_FAILED');
  assert.equal(host.volume13, undefined);
});

test('NC-I1-09: Duplicate V13 formal entry is rejected without extra rewards', () => {
  const { host, storage } = enterFreshV13Host('DupEntryHero');
  const tok = exportEncryptedSave(buildEligibleV12HostState('DupEntryHero'), NOW);
  const dup = enterVolume13Formal(host, {
    slotId: 'slot_1',
    rawPreV13SavePayload: tok,
    storage,
    txId: 'tx_nc09_dup',
    timestamp: NOW + 10,
  });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'ERR_V13_ALREADY_ENTERED');
  // Verify stored backup is still recoverable
  const restored = restorePreV13ActivationBackup('slot_1', storage);
  assert.equal(restored.ok, true);
});

test('NC-I1-10: UI/PLAYER/IMPORT callers cannot self-declare high-privilege transaction authorizations', () => {
  const { host } = enterFreshV13Host('UiForgeHero');
  const r = executeV13Transaction(host.volume13!, {
    txId: 'tx_nc10_ui_forge',
    actionType: 'UI_FORGE_STAGE',
    timestamp: NOW + 10,
    callerChannel: 'UI',
    authorizations: ['GRANT_STAGE_BREAKTHROUGH', 'GRANT_PERMISSION_UPGRADE'],
    applyStateMutation: (d) => {
      d.realmStage = 'T01';
      d.authorityTier = 'Q1';
    },
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'TX_ERR_UNAUTHORIZED_CALLER_CHANNEL');
});

test('NC-I1-11: Formal player caller cannot enable allowBudgetPlaceholderFixture or forge PRODUCTION_DOMAIN_SERVICE seal', () => {
  const { host } = enterFreshV13Host('PlayerFixtureHero');
  const rPlayer = executeV13Transaction(host.volume13!, {
    txId: 'tx_nc11_player',
    actionType: 'FORGE_FIXTURE',
    timestamp: NOW + 10,
    callerChannel: 'PLAYER',
    allowBudgetPlaceholderFixture: true,
    permanentClaim: { category: 'bossFirstClear', claimId: 'RB01' },
  });
  assert.equal(rPlayer.ok, false);
  assert.equal(rPlayer.errorCode, 'TX_ERR_UNAUTHORIZED_CALLER_CHANNEL');

  const rFakeSeal = executeV13Transaction(
    host.volume13!,
    {
      txId: 'tx_nc11_fakeseal',
      actionType: 'FAKE_DOMAIN_CALL',
      timestamp: NOW + 11,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_STAGE_BREAKTHROUGH'],
    },
    undefined,
    { fake: true }
  );
  assert.equal(rFakeSeal.ok, false);
  assert.equal(rFakeSeal.errorCode, 'TX_ERR_UNAUTHORIZED_CALLER_CHANNEL');
});

test('NC-I1-12: Ordinary exception thrown AFTER storage write enters COMMIT_UNKNOWN (NOT misclassified as ROLLED_BACK)', () => {
  const { host } = enterFreshV13Host('PostWriteErrHero');
  const storage = makeMemoryStorage();
  const adapter = createV13ProductionPersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { throwAfterWrite: true, errorMessage: 'Ordinary runtime glitch' },
  });
  // Seed revision 0 in storage
  storage.setItem(adapter.storageKey, JSON.stringify(host.volume13!));

  const res = executeV13Transaction(
    host.volume13!,
    { txId: 'tx_nc12_post_write', actionType: 'REWARD', timestamp: NOW + 20, rewards: { dao_origin: 50 } },
    adapter
  );
  assert.equal(res.ok, false);
  assert.equal(res.status, 'COMMIT_UNKNOWN');
  assert.equal(res.rolledBack, false);
  assert.equal(res.state.pendingCommitGuard?.txId, 'tx_nc12_post_write');

  // Recovery confirms it actually landed in storage
  const rec = confirmOrRecoverPendingV13Commit(res.state, adapter);
  assert.equal(rec.ok, true);
  assert.equal(rec.resolution, 'CONFIRMED_COMMITTED');
  assert.equal(rec.state.currencies.dao_origin, 50);
});

test('NC-I1-13: Ordinary auto-save is blocked from overwriting unresolved COMMIT_UNKNOWN state', () => {
  const { host } = enterFreshV13Host('AutoSaveGuardHero');
  const v13 = host.volume13!;
  v13.pendingCommitGuard = { txId: 'tx_unknown_1', expectedRevision: 2, actionType: 'TEST', recordedAt: NOW };
  const guard = canAutoSaveOverwriteV13State(v13);
  assert.equal(guard.allowed, false);
  assert.ok(guard.reason?.includes('COMMIT_UNKNOWN'));
});

// ============================================================================
// WP-02 / WP-08 Breakthrough & Resource Atomicity (NC-I1-14 .. NC-I1-21)
// ============================================================================

test('NC-I1-14: Stage skipping (T00 -> T02 directly) is rejected', () => {
  const { host } = enterFreshV13Host('NoSkipHero');
  host.volume13!.authorityTier = 'Q3';
  host.volume13!.daoFruit = 100;
  host.volume13!.daoExp = '100000000';
  const r = executeV13Breakthrough(host, { targetStage: 'T02', txId: 'tx_nc14', timestamp: NOW + 10 });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_STAGE_SKIP_OR_INVALID');
});

test('NC-I1-15: Insufficient DaoExp blocks T01 breakthrough with zero resource loss', () => {
  const { host } = enterFreshV13Host('LowExpHero');
  host.volume13!.worldExploration.clearedOfficialMaps.push('XIII-04');
  host.volume13!.permanentClaims.questOneTime.push('INVESTIGATION:CH1_CORE');

  host.volume13!.authorityTier = 'Q1';
  host.volume13!.daoFruit = 24;
  host.volume13!.daoExp = '100';
  host.volume13!.currencies.dao_origin = 200;
  host.volume13!.currencies.primal_source = 20;
  const r = executeV13Breakthrough(host, { targetStage: 'T01', txId: 'tx_nc15', timestamp: NOW + 10, testFixtureSeal: SEAL });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_INSUFFICIENT_DAO_EXP');
  assert.equal(host.volume13!.currencies.dao_origin, 200);
});

test('NC-I1-16: Insufficient DaoFruit blocks T01 breakthrough', () => {
  const { host } = enterFreshV13Host('LowFruitHero');
  host.volume13!.worldExploration.clearedOfficialMaps.push('XIII-04');
  host.volume13!.permanentClaims.questOneTime.push('INVESTIGATION:CH1_CORE');

  host.volume13!.authorityTier = 'Q1';
  host.volume13!.daoFruit = 23;
  host.volume13!.daoExp = V13_STAGE_CONFIG_MAP.T01.daoExpRequired;
  const r = executeV13Breakthrough(host, { targetStage: 'T01', txId: 'tx_nc16', timestamp: NOW + 10, testFixtureSeal: SEAL });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_INSUFFICIENT_DAO_FRUIT');
});

test('NC-I1-17: Insufficient Q permission blocks T01 breakthrough', () => {
  const { host } = enterFreshV13Host('LowPermHero');
  host.volume13!.worldExploration.clearedOfficialMaps.push('XIII-04');
  host.volume13!.permanentClaims.questOneTime.push('INVESTIGATION:CH1_CORE');

  host.volume13!.authorityTier = 'Q0';
  host.volume13!.daoFruit = 24;
  host.volume13!.daoExp = V13_STAGE_CONFIG_MAP.T01.daoExpRequired;
  const r = executeV13Breakthrough(host, { targetStage: 'T01', txId: 'tx_nc17', timestamp: NOW + 10, testFixtureSeal: SEAL });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_INSUFFICIENT_PERMISSION');
});

test('NC-I1-18: Insufficient V13 materials blocks T01 breakthrough without deducting copper', () => {
  const { host } = enterFreshV13Host('LowMatHero');
  host.volume13!.worldExploration.clearedOfficialMaps.push('XIII-04');
  host.volume13!.permanentClaims.questOneTime.push('INVESTIGATION:CH1_CORE');

  host.volume13!.authorityTier = 'Q1';
  host.volume13!.daoFruit = 24;
  host.volume13!.daoExp = V13_STAGE_CONFIG_MAP.T01.daoExpRequired;
  host.volume13!.currencies.dao_origin = 119;
  host.volume13!.currencies.primal_source = 12;
  const copperBefore = host.copper;
  const r = executeV13Breakthrough(host, { targetStage: 'T01', txId: 'tx_nc18', timestamp: NOW + 10, testFixtureSeal: SEAL });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'TX_ERR_INSUFFICIENT_CURRENCY');
  assert.equal(host.copper, copperBefore);
  assert.equal(host.volume13!.currencies.dao_origin, 119);
});

test('NC-I1-19: Insufficient host copper blocks T01 breakthrough with ZERO partial V13 material deduction', () => {
  const { host } = enterFreshV13Host('LowCopperHero');
  host.volume13!.worldExploration.clearedOfficialMaps.push('XIII-04');
  host.volume13!.permanentClaims.questOneTime.push('INVESTIGATION:CH1_CORE');

  host.copper = 2999; // T01 needs 3000
  host.volume13!.authorityTier = 'Q1';
  host.volume13!.daoFruit = 24;
  host.volume13!.daoExp = V13_STAGE_CONFIG_MAP.T01.daoExpRequired;
  host.volume13!.currencies.dao_origin = 200;
  host.volume13!.currencies.primal_source = 20;
  const r = executeV13Breakthrough(host, { targetStage: 'T01', txId: 'tx_nc19', timestamp: NOW + 10, testFixtureSeal: SEAL });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_INSUFFICIENT_COPPER');
  assert.equal(host.copper, 2999);
  assert.equal(host.volume13!.currencies.dao_origin, 200);
  assert.equal(host.volume13!.currencies.primal_source, 20);
});

test('NC-I1-20: Breakthrough persistence failure rolls back BOTH V13 materials and host copper', () => {
  const { host } = enterFreshV13Host('BtFailRollback');
  host.volume13!.worldExploration.clearedOfficialMaps.push('XIII-04');
  host.volume13!.permanentClaims.questOneTime.push('INVESTIGATION:CH1_CORE');

  host.volume13!.authorityTier = 'Q1';
  host.volume13!.daoFruit = 24;
  host.volume13!.daoExp = V13_STAGE_CONFIG_MAP.T01.daoExpRequired;
  host.volume13!.currencies.dao_origin = 200;
  host.volume13!.currencies.primal_source = 20;
  const copperBefore = host.copper;
  const storage = makeMemoryStorage();
  const hostAdapter = createV13HostSavePersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { failBeforeWrite: true, errorMessage: 'Pre-write refused' },
  });
  storage.setItem(hostAdapter.storageKey, serializeGameStateToJson(host));
  const r = executeV13Breakthrough(host, {
    targetStage: 'T01',
    txId: 'tx_nc20',
    timestamp: NOW + 10,
    hostPersistenceAdapter: hostAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(r.ok, false);
  assert.equal(r.rolledBack, true);
  assert.equal(host.copper, copperBefore);
  assert.equal(host.volume13!.realmStage, 'T00');
  assert.equal(host.volume13!.currencies.dao_origin, 200);
});

test('NC-I1-21: Breakthrough permanent reward cannot be claimed twice', () => {
  const { host } = enterFreshV13Host('NoDupBtReward');
  host.volume13!.worldExploration.clearedOfficialMaps.push('XIII-04');
  host.volume13!.permanentClaims.questOneTime.push('INVESTIGATION:CH1_CORE');

  host.volume13!.authorityTier = 'Q1';
  host.volume13!.daoFruit = 24;
  host.volume13!.daoExp = V13_STAGE_CONFIG_MAP.T01.daoExpRequired;
  host.volume13!.currencies.dao_origin = 500;
  host.volume13!.currencies.primal_source = 50;
  const first = executeV13Breakthrough(host, { targetStage: 'T01', txId: 'tx_nc21_1', timestamp: NOW + 10, testFixtureSeal: SEAL });
  assert.equal(first.ok, true);
  assert.equal(host.volume13!.realmStage, 'T01');
  const dup = executeV13Breakthrough(host, { targetStage: 'T01', txId: 'tx_nc21_2', timestamp: NOW + 20, testFixtureSeal: SEAL });
  assert.equal(dup.ok, false);
});

// ============================================================================
// WP-05 Permission State Machine (NC-I1-22 .. NC-I1-26)
// ============================================================================

test('NC-I1-22: Q permission skipping (Q0 -> Q2) is forbidden', () => {
  const { host } = enterFreshV13Host('NoSkipPerm');
  const r = grantV13Permission(host.volume13!, {
    targetPermission: 'Q2',
    sourceEventId: 'EVT_V13_Q2_XIII05_TIME_ANCHOR',
    completionVoucher: 'VOUCHER:Q2:XIII05_TIME_ANCHOR',
    txId: 'tx_nc22',
    timestamp: NOW + 10,
    testFixtureSeal: SEAL,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_PERMISSION_SKIP_FORBIDDEN');
});

test('NC-I1-23: Q permission regression (Q3 -> Q2) is forbidden', () => {
  const { host } = enterFreshV13Host('NoRegressPerm');
  host.volume13!.authorityTier = 'Q3';
  const r = grantV13Permission(host.volume13!, {
    targetPermission: 'Q2',
    sourceEventId: 'EVT_V13_Q2_XIII05_TIME_ANCHOR',
    completionVoucher: 'VOUCHER:Q2:XIII05_TIME_ANCHOR',
    txId: 'tx_nc23',
    timestamp: NOW + 10,
    testFixtureSeal: SEAL,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_PERMISSION_REGRESSION_OR_DUPLICATE');
});

test('NC-I1-24: Unopened chapter/budget-placeholder event cannot grant Q permission in formal call', () => {
  const { host } = enterFreshV13Host('NoUnopenedPerm');
  host.volume13!.authorityTier = 'Q8';
  const r = grantV13Permission(host.volume13!, {
    targetPermission: 'Q9',
    sourceEventId: 'EVT_V13_Q9_XIII24_TRUE_SELF_CONVERGE',
    completionVoucher: 'VOUCHER:Q9:XIII24_TRUE_SELF_CONVERGE',
    txId: 'tx_nc24',
    timestamp: NOW + 10,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_PERMISSION_CONTENT_NOT_OPEN');
});

test('NC-I1-25: Q11 cannot be granted outside atomic T12 breakthrough', () => {
  const { host } = enterFreshV13Host('NoEarlyQ11');
  host.volume13!.authorityTier = 'Q10';
  const r = grantV13Permission(host.volume13!, {
    targetPermission: 'Q11',
    sourceEventId: 'C_BT_T12',
    completionVoucher: 'VOUCHER:Q11:C_BT_T12',
    txId: 'tx_nc25',
    timestamp: NOW + 10,
    testFixtureSeal: SEAL,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_Q11_ONLY_VIA_T12_BREAKTHROUGH');
});

test('NC-I1-26: Q12 cannot be granted without verified FB01 first clear', () => {
  const host = buildPreT12ReadyHost();
  const bt = executeV13Breakthrough(host, { targetStage: 'T12', txId: 'tx_nc26_t12', timestamp: NOW + 20, testFixtureSeal: SEAL });
  assert.equal(bt.ok, true);
  assert.equal(host.volume13!.authorityTier, 'Q11');
  // Formal call or non-FB01 event MUST be blocked
  const r = grantV13Permission(host.volume13!, {
    targetPermission: 'Q12',
    sourceEventId: 'EVT_V13_FB01_FIRST_CLEAR',
    txId: 'tx_nc26_q12',
    timestamp: NOW + 30,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_Q12_REQUIRES_VERIFIED_FB01_FIRST_CLEAR');
});

// ============================================================================
// WP-06 / WP-08 / WP-09 DaoFruit, Proofs, AuthUnifyCert, T12 (NC-I1-27 .. NC-I1-34)
// ============================================================================

test('NC-I1-27: Duplicate DaoFruit claim and normal idle farming are blocked', () => {
  const { host } = enterFreshV13Host('NoDupFruit');
  host.volume13!.authorityTier = 'Q1';
  const rec27 = recordV13EventCompletion(host.volume13!, {
    eventId: 'DF_S01',
    completionId: 'COMP-NC27-DF-S01',
    sourceSystem: 'ISOLATED_TEST_FIXTURE',
    sourceContentId: 'XIII-01~04',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'tx_nc27_rec',
    timestamp: NOW + 9,
    testFixtureSeal: SEAL,
  });
  assert.equal(rec27.ok, true);
  host.volume13 = rec27.state;
  const g1 = grantV13DaoFruit(host.volume13!, {
    sourceId: 'DF_S01',
    sourceKind: 'CHAPTER_MILESTONE',
    amount: 26,
    completionVoucher: 'VOUCHER:DF_S01:XIII-01~04',
    txId: 'tx_nc27_1',
    timestamp: NOW + 10,
    testFixtureSeal: SEAL,
  });
  assert.equal(g1.ok, true);
  assert.equal(g1.state.daoFruit, 26);

  const dup = grantV13DaoFruit(g1.state, {
    sourceId: 'DF_S01',
    sourceKind: 'CHAPTER_MILESTONE',
    amount: 26,
    completionVoucher: 'VOUCHER:DF_S01:XIII-01~04',
    txId: 'tx_nc27_2',
    timestamp: NOW + 11,
    testFixtureSeal: SEAL,
  });
  assert.equal(dup.ok, false);
  assert.ok(dup.errorCode === 'ERR_D13_ALREADY_CLAIMED' || dup.errorCode === 'TX_ERR_DUPLICATE_PERMANENT_CLAIM');

  const idle = grantV13DaoFruit(g1.state, {
    sourceId: 'IDLE_FARM',
    sourceKind: 'NORMAL_IDLE_FARM',
    amount: 1,
    txId: 'tx_nc27_3',
    timestamp: NOW + 12,
  });
  assert.equal(idle.ok, false);
  assert.equal(idle.errorCode, 'ERR_V13_DAO_FRUIT_IDLE_FARM_FORBIDDEN');
});

test('NC-I1-28: DaoFruit cannot exceed 285 pre-T12 or 300 post-T12', () => {
  const { host } = enterFreshV13Host('FruitCap');
  host.volume13!.authorityTier = 'Q1';
  host.volume13!.daoFruit = 280;
  const rec28a = recordV13EventCompletion(host.volume13!, {
    eventId: 'DF_S01',
    completionId: 'COMP-NC28-DF-S01',
    sourceSystem: 'ISOLATED_TEST_FIXTURE',
    sourceContentId: 'XIII-01~04',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'tx_nc28_rec_a',
    timestamp: NOW + 9,
    testFixtureSeal: SEAL,
  });
  assert.equal(rec28a.ok, true);
  host.volume13 = rec28a.state;
  const overPre = grantV13DaoFruit(host.volume13!, {
    sourceId: 'DF_S01',
    sourceKind: 'CHAPTER_MILESTONE',
    amount: 26,
    completionVoucher: 'VOUCHER:DF_S01:XIII-01~04',
    txId: 'tx_nc28_1',
    timestamp: NOW + 10,
    testFixtureSeal: SEAL,
  });
  assert.equal(overPre.ok, false);
  assert.equal(overPre.errorCode, 'ERR_V13_DAO_FRUIT_CAP_EXCEEDED');

  const hostT12 = buildPreT12ReadyHost();
  const bt = executeV13Breakthrough(hostT12, { targetStage: 'T12', txId: 'tx_nc28_t12', timestamp: NOW + 20, testFixtureSeal: SEAL });
  assert.equal(bt.ok, true);
  assert.equal(hostT12.volume13!.daoFruit, 300);
  const rec28b = recordV13EventCompletion(hostT12.volume13!, {
    eventId: 'DF_S12_PRE',
    completionId: 'COMP-NC28-DF-S12',
    sourceSystem: 'ISOLATED_TEST_FIXTURE',
    sourceContentId: 'XIII-30_PRE',
    prereqsSatisfied: true,
    openStatus: 'PENDING_CONTENT',
    txId: 'tx_nc28_rec_b',
    timestamp: NOW + 29,
    testFixtureSeal: SEAL,
  });
  assert.equal(rec28b.ok, true);
  hostT12.volume13 = rec28b.state;
  const over300 = grantV13DaoFruit(hostT12.volume13!, {
    sourceId: 'DF_S12_PRE',
    sourceKind: 'CHAPTER_MILESTONE',
    amount: 5,
    completionVoucher: 'VOUCHER:DF_S12_PRE:XIII-30',
    txId: 'tx_nc28_2',
    timestamp: NOW + 30,
    testFixtureSeal: SEAL,
  });
  assert.equal(over300.ok, false);
  assert.equal(over300.errorCode, 'ERR_V13_DAO_FRUIT_CAP_EXCEEDED');
});

test('NC-I1-29: Proof S3 cannot be granted before/outside T12 atomic breakthrough', () => {
  const { host } = enterFreshV13Host('NoEarlyS3');
  const pId = V13Registry.proofs[0].id;
  host.volume13!.authoritiesAndProofs.proofStates[pId] = 'S2';
  const r = advanceV13ProofState(host.volume13!, {
    proofId: pId,
    targetState: 'S3',
    sourceEventId: 'EVT_FORGE_S3',
    txId: 'tx_nc29',
    timestamp: NOW + 10,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_PROOF_S3_ONLY_VIA_T12');
});

test('NC-I1-30: C_AUTH_UNIFY_CERT cannot be double-charged on repeat call', () => {
  const host = buildPreT12ReadyHost();
  const marksAfterFirst = host.volume13!.currencies.transcend_mark; // 40 - 14 = 26
  assert.equal(marksAfterFirst, 26);
  const dup = executeV13AuthUnifyCert(host, { txId: 'tx_nc30_dup', timestamp: NOW + 50 });
  assert.equal(dup.ok, false);
  assert.equal(dup.errorCode, 'ERR_V13_AUTH_UNIFY_CERT_ALREADY_COMPLETED');
  assert.equal(host.volume13!.currencies.transcend_mark, 26);
});

test('NC-I1-31: T12 blocked when any of the 7 proofs is below S2', () => {
  const host = buildPreT12ReadyHost();
  host.volume13!.authoritiesAndProofs.proofStates[V13Registry.proofs[6].id] = 'S1';
  const r = executeV13Breakthrough(host, { targetStage: 'T12', txId: 'tx_nc31', timestamp: NOW + 20, testFixtureSeal: SEAL });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_T12_REQUIRES_7_PROOFS_S2');
});

test('NC-I1-32: T12 blocked when any of the 7 authorities is below A4', () => {
  const host = buildPreT12ReadyHost();
  host.volume13!.authoritiesAndProofs.authorityLevels[V13Registry.authorities[0].id] = 3;
  const r = executeV13Breakthrough(host, { targetStage: 'T12', txId: 'tx_nc32', timestamp: NOW + 20, testFixtureSeal: SEAL });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_T12_REQUIRES_7_AUTHORITIES_A4');
});

test('NC-I1-33: T12 blocked when RB23 unification qualification is missing', () => {
  const host = buildPreT12ReadyHost();
  host.volume13!.permanentClaims.bossFirstClear = [];
  host.volume13!.permanentClaims.firstClearClaims = [];
  const r = executeV13Breakthrough(host, { targetStage: 'T12', txId: 'tx_nc33', timestamp: NOW + 20, testFixtureSeal: SEAL });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_V13_MISSING_BOSS_FIRST_CLEAR_VOUCHER');
});

test('NC-I1-34: T12 persistence failure rolls back ALL fields atomically (zero partial success)', () => {
  const host = buildPreT12ReadyHost();
  const copperBefore = host.copper;
  const marksBefore = host.volume13!.currencies.transcend_mark;
  const storage = makeMemoryStorage();
  const hostAdapter = createV13HostSavePersistenceAdapter({
    slotId: 'slot_1',
    storage,
    faultHook: { failBeforeWrite: true, errorMessage: 'Disk refused T12 write' },
  });
  storage.setItem(hostAdapter.storageKey, serializeGameStateToJson(host));
  const r = executeV13Breakthrough(host, {
    targetStage: 'T12',
    txId: 'tx_nc34',
    timestamp: NOW + 20,
    testFixtureSeal: SEAL,
    hostPersistenceAdapter: hostAdapter,
  });
  assert.equal(r.ok, false);
  assert.equal(r.rolledBack, true);
  assert.equal(host.volume13!.realmStage, 'T11');
  assert.equal(host.volume13!.authorityTier, 'Q10');
  assert.equal(host.volume13!.daoFruit, 285);
  assert.equal(host.volume13!.currencies.transcend_mark, marksBefore);
  assert.equal(host.copper, copperBefore);
  assert.ok(V13Registry.proofs.every((p) => host.volume13!.authoritiesAndProofs.proofStates[p.id] === 'S2'));
});

// ============================================================================
// WP-10 / WP-03 / WP-09 Settlement, Isolation & Positive T12 (NC-I1-35 .. NC-I1-40)
// ============================================================================

test('NC-I1-35: Online and offline settlement cannot double-settle overlapping time intervals', () => {
  const { host } = enterFreshV13Host('NoDoubleSettle');
  const s1 = settleV13OnlineOrOffline(host, {
    mode: 'online',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    testFixtureSeal: SEAL,
    windowStartMs: 10_000,
    windowEndMs: 3_610_000, // 1h
    txId: 'tx_nc35_online',
    timestamp: NOW + 10,
  });
  assert.equal(s1.ok, true);
  assert.equal(s1.daoExpGranted, '1000000');

  const s2 = settleV13OnlineOrOffline(host, {
    mode: 'offline',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    testFixtureSeal: SEAL,
    windowStartMs: 1_800_000, // overlaps online window!
    windowEndMs: 5_400_000,
    txId: 'tx_nc35_offline_overlap',
    timestamp: NOW + 20,
  });
  assert.equal(s2.ok, false);
  assert.equal(s2.errorCode, 'TX_ERR_REPEATABLE_CLOCK_ROLLBACK');
});

test('NC-I1-36: Clock rollback produces zero DaoExp and is rejected', () => {
  const { host } = enterFreshV13Host('NoClockRollback');
  const s1 = settleV13OnlineOrOffline(host, {
    mode: 'online',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    testFixtureSeal: SEAL,
    windowStartMs: 100_000,
    windowEndMs: 200_000,
    txId: 'tx_nc36_1',
    timestamp: NOW + 10,
  });
  assert.equal(s1.ok, true);
  const expBefore = host.volume13!.daoExp;

  const s2 = settleV13OnlineOrOffline(host, {
    mode: 'online',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    testFixtureSeal: SEAL,
    windowStartMs: 50_000,
    windowEndMs: 150_000,
    txId: 'tx_nc36_2',
    timestamp: NOW + 20,
  });
  assert.equal(s2.ok, false);
  assert.equal(s2.errorCode, 'TX_ERR_REPEATABLE_CLOCK_ROLLBACK');
  assert.equal(host.volume13!.daoExp, expBefore);
});

test('NC-I1-37: Offline settlement forbids auto-breakthrough, auto-entry, auto-Q11/Q12, and caps duration at 24h', () => {
  const { host } = enterFreshV13Host('OfflineCapHero');
  const forbidden = settleV13OnlineOrOffline(host, {
    mode: 'offline',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    testFixtureSeal: SEAL,
    windowStartMs: 0,
    windowEndMs: 3_600_000,
    requestedAutoAction: 'AUTO_BREAKTHROUGH',
    txId: 'tx_nc37_forbid',
    timestamp: NOW + 10,
  });
  assert.equal(forbidden.ok, false);
  assert.equal(forbidden.errorCode, 'ERR_V13_SETTLEMENT_AUTO_ACTION_FORBIDDEN');

  // 48h offline window MUST be capped at 24h
  const capped = settleV13OnlineOrOffline(host, {
    mode: 'offline',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    testFixtureSeal: SEAL,
    windowStartMs: 0,
    windowEndMs: 48 * 3_600_000,
    txId: 'tx_nc37_cap24h',
    timestamp: NOW + 20,
  });
  assert.equal(capped.ok, true);
  assert.equal(capped.effectiveDurationMs, 24 * 3_600_000);
  assert.equal(capped.daoExpGranted, '24000000');
});

test('NC-I1-38: Pre-T12 reconstructed world DaoExp output and 72h world settlement are blocked', () => {
  const { host } = enterFreshV13Host('NoPreT12World');
  const rExp = grantV13DaoExpAtomic(host.volume13!, {
    amount: 1_000_000n,
    source: 'RECONSTRUCTED_WORLD_OUTPUT',
    txId: 'tx_nc38_exp',
    timestamp: NOW + 10,
  });
  assert.equal(rExp.ok, false);
  assert.equal(rExp.errorCode, 'ERR_V13_WORLD_OUTPUT_FORBIDDEN_PRE_T12');

  const rSettle = settleV13OnlineOrOffline(host, {
    mode: 'offline',
    sourceId: 'SRC_MAP_XIII_01_IDLE',
    currentMapId: 'XIII-01',
    windowStartMs: 0,
    windowEndMs: 72 * 3_600_000,
    requestedAutoAction: 'WORLD_72H_OUTPUT',
    txId: 'tx_nc38_world72',
    timestamp: NOW + 20,
    testFixtureSeal: SEAL,
  });
  assert.equal(rSettle.ok, false);
  assert.equal(rSettle.errorCode, 'ERR_V13_WORLD_OUTPUT_NOT_OPEN_IN_IMPL1');
});

test('NC-I1-39: Inactive V13 produces ZERO change to V12 panel stats; active V13 applies exact WP-03 multipliers', () => {
  const baseV12 = buildEligibleV12HostState('PanelParityHero');
  const statsNoV13 = computeDerivedStats(baseV12);

  // Attach locked (unlocked=false) V13 state -> MUST remain byte-for-byte identical
  const lockedV13 = createDefaultVolume13State();
  lockedV13.unlocked = false;
  baseV12.volume13 = lockedV13;
  const statsLockedV13 = computeDerivedStats(baseV12);
  assert.equal(statsLockedV13.atk, statsNoV13.atk);
  assert.equal(statsLockedV13.def, statsNoV13.def);
  assert.equal(statsLockedV13.maxHp, statsNoV13.maxHp);

  // Active T00 -> multiplier 1x (still identical)
  lockedV13.unlocked = true;
  lockedV13.realmStage = 'T00';
  const statsT00 = computeDerivedStats(baseV12);
  assert.equal(statsT00.atk, statsNoV13.atk);
  assert.equal(statsT00.def, statsNoV13.def);
  assert.equal(statsT00.maxHp, statsNoV13.maxHp);

  // Active T12 -> exact WP-03 multiplier 500x / 360x / 550x
  lockedV13.realmStage = 'T12';
  const statsT12 = computeDerivedStats(baseV12);
  assert.equal(statsT12.atk, Math.floor(statsNoV13.atk * 500));
  assert.equal(statsT12.def, Math.floor(statsNoV13.def * 360));
  assert.equal(statsT12.maxHp, Math.floor(statsNoV13.maxHp * 550));

  // Verify all 13 stage multipliers match WP-03 GPT ruling verbatim
  assert.deepEqual(V13_STAGE_CONFIGS.map((s) => s.atkMult), [1, 1.6, 2.5, 4, 6.5, 10.5, 17, 27, 43, 68, 110, 180, 500]);
  assert.deepEqual(V13_STAGE_CONFIGS.map((s) => s.defMult), [1, 1.5, 2.2, 3.4, 5.4, 8.5, 13.5, 21, 33, 52, 82, 130, 360]);
  assert.deepEqual(V13_STAGE_CONFIGS.map((s) => s.hpMult), [1, 1.7, 2.7, 4.3, 7, 11.5, 18.5, 30, 48, 76, 120, 200, 550]);
});

test('NC-I1-40 [POSITIVE]: Legitimate complete T12 atomic breakthrough succeeds cleanly without granting Q12/FB01/TrueEnding', () => {
  const host = buildPreT12ReadyHost();
  const copperBefore = host.copper;
  const storage = makeMemoryStorage();
  const hostAdapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  storage.setItem(hostAdapter.storageKey, serializeGameStateToJson(host));

  const res = executeV13Breakthrough(host, {
    targetStage: 'T12',
    txId: 'tx_nc40_t12_legit',
    timestamp: NOW + 100,
    hostPersistenceAdapter: hostAdapter,
    testFixtureSeal: SEAL,
  });
  assert.equal(res.ok, true, `Legitimate T12 breakthrough must succeed: ${res.errorDetail}`);
  assert.equal(res.copperDeducted, 6000);
  assert.equal(host.copper, copperBefore - 6000);

  const v13 = host.volume13!;
  assert.equal(v13.realmStage, 'T12');
  assert.equal(v13.authorityTier, 'Q11'); // Q11 granted atomically; NOT Q12!
  assert.equal(v13.daoFruit, 300); // 285 + 15 = 300
  assert.ok(V13Registry.proofs.every((p) => v13.authoritiesAndProofs.proofStates[p.id] === 'S3'));
  assert.ok(v13.permanentClaims.breakthroughReward.includes('T12'));
  assert.equal(v13.breakthroughHistory.some((b) => b.stage === 'T12' && b.txId === 'tx_nc40_t12_legit'), true);
  // Overflow reserve preserved (5000000)
  assert.equal(v13.daoExpReserve, '5000000');
  // Must NOT auto-grant Q12, FB01 first clear, or true ending
  assert.notEqual(v13.authorityTier, 'Q12');
  assert.equal(v13.permanentClaims.bossFirstClear.includes('FB01'), false);
  assert.equal(v13.endingsAndAchievements.highestEnding, null);
  // Remaining transcend_mark: 40 - 14 (C_AUTH_UNIFY_CERT) - 12 (T12) = 14 (and if T11 paid 8 earlier, surplus = 6)
  assert.equal(v13.currencies.transcend_mark, 14);
  // Also verify cross-namespace economic event rejects NaN & unopened placeholder
  const badEco = executeV13EconomicEvent(host, {
    eventType: 'TEST_BAD',
    sourceId: 'RB01',
    txId: 'tx_nc40_bad_eco',
    timestamp: NOW + 110,
    rewards: { dao_origin: 10 },
  });
  assert.equal(badEco.ok, false);
  assert.equal(badEco.errorCode, 'ERR_V13_UNOPENED_PLACEHOLDER_INCOME_FORBIDDEN');
});
