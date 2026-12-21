import test from 'node:test';
import assert from 'node:assert/strict';
import { REALMS } from './data/realms';
import {
  CURRENT_SAVE_VERSION,
  MAX_SAVE_SLOTS,
  SAVE_SLOT_IDS,
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  parseSaveJson,
  trySaveGameToSlot,
  loadSaveSlot,
  inspectSaveSlot,
} from './systems/saveSystem';
import { SAVE_CIPHER_PREFIX } from './systems/saveCrypto';
import { computeDerivedStats } from './systems/statsSystem';
import {
  V13_SCHEMA_VERSION,
  V13_HOST_EXPECTED_SAVE_VERSION,
  V13_HOST_EXPECTED_MAX_SLOTS,
  V13_HOST_EXPECTED_REALMS_LENGTH,
  V13_TX_REPLAY_LOG_LIMIT,
  V13Registry,
  validateV13RegistryConsistency,
  createDefaultVolume13State,
  cloneVolume13State,
  validateVolume13State,
  migrateVolume13Namespace,
  executeV13Transaction,
  createAndVerifyPreV13Backup,
  inspectV13ImportPayload,
  V13_HONEST_DOWNGRADE_NOTICE,
  type Volume13State,
  type V13StorageBackend,
} from './volume13';

function installMemoryLocalStorage() {
  const store = new Map<string, string>();
  const mock: Storage = {
    get length() { return store.size; },
    clear() { store.clear(); },
    getItem(k: string) { return store.has(k) ? store.get(k)! : null; },
    key(i: number) { return [...store.keys()][i] ?? null; },
    removeItem(k: string) { store.delete(k); },
    setItem(k: string, v: string) { store.set(k, String(v)); },
  };
  (globalThis as unknown as { localStorage: Storage }).localStorage = mock;
  return { store, mock };
}

test('IMPL0-G01 [D09/NC-I0-01/NC-I0-02]: Host save constants (v2, 6 slots, WDCS1., REALMS=30) & V13 schemaVersion=1', () => {
  assert.equal(CURRENT_SAVE_VERSION, V13_HOST_EXPECTED_SAVE_VERSION);
  assert.equal(CURRENT_SAVE_VERSION, 2);
  assert.equal(MAX_SAVE_SLOTS, V13_HOST_EXPECTED_MAX_SLOTS);
  assert.equal(MAX_SAVE_SLOTS, 6);
  assert.equal(SAVE_SLOT_IDS.length, 6);
  assert.equal(SAVE_SLOT_IDS[5], 'slot_6');
  assert.equal(SAVE_CIPHER_PREFIX, 'WDCS1.');
  assert.equal(REALMS.length, V13_HOST_EXPECTED_REALMS_LENGTH);
  assert.equal(V13_SCHEMA_VERSION, 1);
});

test('IMPL0-G02 [WP-02/NC-I0-18]: Registry consistency (32+8 maps, 9 daos, 36/12 fusions, 61 bosses, 72 gear) & budget placeholders non-playable', () => {
  const rep = validateV13RegistryConsistency();
  assert.equal(rep.ok, true, `Registry errors: ${rep.errors.join(', ')}`);
  assert.equal(rep.counts.officialMaps, 32);
  assert.equal(rep.counts.hiddenMaps, 8);
  assert.equal(rep.counts.basicFusions, 36);
  assert.equal(rep.counts.advancedFusions, 12);
  assert.equal(rep.counts.bosses, 61);
  assert.equal(rep.counts.equipments, 72);
  assert.equal(rep.counts.v13Rings, 8);
  assert.equal(rep.counts.causalNodes, 84);
  assert.equal(rep.counts.worlds, 6);
  assert.equal(rep.counts.legacyWhitelist, 10);

  // NC-I0-18: Budget placeholder content cannot be entered, challenged, or claimed in IMPL-0
  assert.equal(V13Registry.isMapEnterable('XIII-01'), false);
  assert.equal(V13Registry.isMapEnterable('XIII-H01'), false);
  assert.equal(V13Registry.isBossChallengeable('RB01'), false);
  assert.equal(V13Registry.isBossChallengeable('FB01'), false);
  assert.equal(V13Registry.isPlaceholderRewardClaimable('E001'), false);
  assert.equal(V13Registry.isPlaceholderRewardClaimable('ST-01'), false);
  assert.equal(V13Registry.isPlaceholderRewardClaimable('TS-01'), false);
});

test('IMPL0-G03 [WP-03/NC-I0-03/NC-I0-04/NC-I0-19]: Default factory isolation, legacy saves never auto-activate V13, 6-slot isolation, V12 parity', () => {
  const a = createDefaultVolume13State();
  const b = createDefaultVolume13State();
  assert.notEqual(a, b);
  assert.notEqual(a.currencies, b.currencies);
  assert.notEqual(a.permanentClaims, b.permanentClaims);
  a.currencies.dao_origin = 999;
  a.permanentClaims.bossFirstClear.push('RB01');
  assert.equal(b.currencies.dao_origin, 0);
  assert.equal(b.permanentClaims.bossFirstClear.length, 0);

  // NC-I0-03: Legacy save lacking volume13 never auto-activates V13
  const now = 1766200000000;
  const legacy = createInitialGameState('LegacyHero', { now });
  assert.equal(legacy.volume13, undefined);
  const wdcs1 = exportEncryptedSave(legacy, now);
  assert.ok(wdcs1.startsWith('WDCS1.'));
  const imp = importEncryptedSave(wdcs1, now + 1000);
  assert.equal(imp.ok, true);
  if (imp.ok) {
    assert.equal(imp.state.volume13, undefined, 'Legacy save must NOT auto-attach or auto-activate volume13');
  }

  // NC-I0-19: V13 inactive produces 100% identical V12 derived stats
  const statsWithoutV13 = computeDerivedStats(legacy);
  const withInactiveV13 = structuredClone(legacy);
  withInactiveV13.volume13 = createDefaultVolume13State();
  const statsWithInactiveV13 = computeDerivedStats(withInactiveV13);
  assert.deepEqual(statsWithoutV13, statsWithInactiveV13);

  // NC-I0-04: Six-slot isolation across slot_1 and slot_6
  installMemoryLocalStorage();
  const s1 = createInitialGameState('Slot1Hero', { now });
  s1.volume13 = createDefaultVolume13State();
  s1.volume13.currencies.dao_origin = 500;
  const s6 = createInitialGameState('Slot6Hero', { now });
  s6.volume13 = createDefaultVolume13State();
  s6.volume13.currencies.dao_origin = 1234;

  assert.equal(trySaveGameToSlot('slot_1', s1, { now }).ok, true);
  assert.equal(trySaveGameToSlot('slot_6', s6, { now }).ok, true);
  const l1 = loadSaveSlot('slot_1', now + 500);
  const l6 = loadSaveSlot('slot_6', now + 500);
  assert.equal(l1.ok, true);
  assert.equal(l6.ok, true);
  if (l1.ok && l6.ok) {
    assert.equal(l1.state.volume13?.currencies.dao_origin, 500);
    assert.equal(l6.state.volume13?.currencies.dao_origin, 1234);
  }
});

test('IMPL0-G04 [WP-04/NC-I0-05/NC-I0-06/NC-I0-07/NC-I0-14/NC-I0-15/NC-I0-16/NC-I0-17]: Permanent corruption isolation, D10 3-passive rule & D12 invariants', () => {
  const now = 1766200000000;

  // NC-I0-05: Illegal permanent daoFruit is NEVER silently zeroed â€?must quarantine & preserve raw payload
  const badFruit = createDefaultVolume13State();
  badFruit.daoFruit = 999;
  const migFruit = migrateVolume13Namespace(badFruit);
  assert.equal(migFruit.status, 'QUARANTINED_CORRUPT_OR_UNSUPPORTED');
  assert.equal(migFruit.blockUnsafeWriteback, true);
  assert.equal((migFruit.state?.quarantine?.preserveRawPayload as Volume13State).daoFruit, 999);
  assert.ok(migFruit.diagnostics.some((d) => d.code === 'ERR_V13_INVALID_DAO_FRUIT'));

  // NC-I0-06: Unknown future schemaVersion=99 MUST NOT be downgraded or overwritten
  const futureVer = createDefaultVolume13State();
  futureVer.schemaVersion = 99;
  const migFuture = migrateVolume13Namespace(futureVer);
  assert.equal(migFuture.status, 'QUARANTINED_CORRUPT_OR_UNSUPPORTED');
  assert.equal(migFuture.blockUnsafeWriteback, true);
  assert.ok(migFuture.diagnostics.some((d) => d.code === 'ERR_V13_UNSUPPORTED_SCHEMA_VERSION'));
  const gFuture = createInitialGameState('FutureHero', { now });
  gFuture.volume13 = futureVer;
  const parsedFuture = parseSaveJson(JSON.stringify(gFuture), now);
  assert.equal(parsedFuture, null, 'parseSaveJson must reject unsupported future V13 schemaVersion');

  // NC-I0-07: Permanent claims duplicate/corruption rejected & never truncated
  const dupClaim = createDefaultVolume13State();
  dupClaim.permanentClaims.bossFirstClear.push('RB01', 'RB01');
  assert.equal(validateVolume13State(dupClaim).ok, false);

  // Negative, NaN, Infinity currency rejected
  const negCur = createDefaultVolume13State();
  negCur.currencies.void_essence = -5;
  assert.equal(validateVolume13State(negCur).ok, false);
  const nanCur = createDefaultVolume13State();
  nanCur.currencies.time_crystal = Number.NaN;
  assert.equal(validateVolume13State(nanCur).ok, false);

  // Unknown registry ID rejected
  const badId = createDefaultVolume13State();
  badId.daosAndFusions.daoLevels['DAO-999'] = 1;
  assert.equal(validateVolume13State(badId).ok, false);

  // NC-I0-14: Premature Q11 before T12 rejected
  const preQ11 = createDefaultVolume13State();
  preQ11.realmStage = 'T11';
  preQ11.authorityTier = 'Q11';
  assert.equal(validateVolume13State(preQ11).ok, false);
  assert.ok(validateVolume13State(preQ11).diagnostics.some((d) => d.code === 'ERR_V13_PREMATURE_Q11'));

  // NC-I0-15: Premature proof S3 before T12 rejected
  const preS3 = createDefaultVolume13State();
  preS3.realmStage = 'T11';
  preS3.authorityTier = 'Q10';
  preS3.authoritiesAndProofs.proofStates['P01'] = 'S3';
  assert.equal(validateVolume13State(preS3).ok, false);
  assert.ok(validateVolume13State(preS3).diagnostics.some((d) => d.code === 'ERR_V13_PREMATURE_PROOF_S3'));

  // NC-I0-17: Legal 3rd passive world MUST be allowed (D10)
  const threePassive = createDefaultVolume13State();
  threePassive.reconstructedWorlds.worlds['RW01'].role = 'active';
  threePassive.reconstructedWorlds.worlds['RW02'].role = 'passive';
  threePassive.reconstructedWorlds.worlds['RW03'].role = 'passive';
  threePassive.reconstructedWorlds.worlds['RW04'].role = 'passive';
  assert.equal(validateVolume13State(threePassive).ok, true, 'D10 allows 1 active + 3 passive worlds');

  // NC-I0-16: 4th passive world MUST be blocked (D10)
  const fourPassive = cloneVolume13State(threePassive);
  fourPassive.reconstructedWorlds.worlds['RW05'].role = 'passive';
  assert.equal(validateVolume13State(fourPassive).ok, false);
  assert.ok(validateVolume13State(fourPassive).diagnostics.some((d) => d.code === 'ERR_V13_WORLD_PASSIVE_CAP_EXCEEDED'));

  // Quarantined state blocked from save writeback
  installMemoryLocalStorage();
  const qGame = createInitialGameState('QuarantineHero', { now });
  qGame.volume13 = migFruit.state;
  const saveRes = trySaveGameToSlot('slot_2', qGame, { now });
  assert.equal(saveRes.ok, false);
  assert.ok((saveRes.reason ?? '').includes('v13_quarantined_refused_save'));
});

test('IMPL0-G05 [WP-05/NC-I0-13]: Pre-V13 backup gate, quota failure blocks activation, WDCS1 V13 roundtrip & honest downgrade notice', () => {
  assert.ok(V13_HONEST_DOWNGRADE_NOTICE.includes('v12.0.0'));

  // Happy backup
  const mem = new Map<string, string>();
  const goodStorage: V13StorageBackend = {
    getItem: (k) => mem.get(k) ?? null,
    setItem: (k, v) => { mem.set(k, v); },
  };
  const realPreV13Token = exportEncryptedSave(createInitialGameState('PreV13BackupFixture', { now: 1766200000000 }), 1766200000000);
  const okBk = createAndVerifyPreV13Backup('slot_1', realPreV13Token, goodStorage);
  assert.equal(okBk.ok, true);
  assert.equal(okBk.verified, true);

  // NC-I0-13: Backup failure / quota exceeded MUST block activation
  const quotaStorage: V13StorageBackend = {
    getItem: () => null,
    setItem: () => { throw new Error('QuotaExceededError: storage full'); },
  };
  const failQuota = createAndVerifyPreV13Backup('slot_1', realPreV13Token, quotaStorage);
  assert.equal(failQuota.ok, false);
  assert.equal(failQuota.errorCode, 'BACKUP_QUOTA_EXCEEDED');

  const corruptReadbackStorage: V13StorageBackend = {
    getItem: () => 'TRUNCATED',
    setItem: () => {},
  };
  const failVerify = createAndVerifyPreV13Backup('slot_1', realPreV13Token, corruptReadbackStorage);
  assert.equal(failVerify.ok, false);
  assert.equal(failVerify.errorCode, 'BACKUP_VERIFY_FAILED');

  // WDCS1 V13 roundtrip & repeat import
  const now = 1766200000000;
  const g = createInitialGameState('V13Roundtrip', { now });
  g.volume13 = createDefaultVolume13State();
  g.volume13.unlocked = true;
  g.volume13.currencies.dao_origin = 2500;
  g.volume13.permanentClaims.bossFirstClear.push('RB01');
  g.volume13.permanentClaims.firstClearClaims.push('RB01');
  const token = exportEncryptedSave(g, now);
  assert.ok(token.startsWith('WDCS1.'));
  const imp1 = importEncryptedSave(token, now + 1000);
  const imp2 = importEncryptedSave(token, now + 2000);
  assert.equal(imp1.ok, true);
  assert.equal(imp2.ok, true);
  if (imp1.ok && imp2.ok) {
    assert.equal(imp1.state.volume13?.currencies.dao_origin, 2500);
    assert.deepEqual(imp1.state.volume13?.permanentClaims.bossFirstClear, ['RB01']);
    assert.equal(imp2.state.volume13?.currencies.dao_origin, 2500);
  }

  // Import inspector blocks future schemaVersion
  const futureV13 = createDefaultVolume13State();
  futureV13.schemaVersion = 2;
  const insp = inspectV13ImportPayload(futureV13);
  assert.equal(insp.blockImport, true);
  assert.equal(insp.supported, false);

  // Slot inspect intact after saving valid V13 save
  installMemoryLocalStorage();
  assert.equal(trySaveGameToSlot('slot_3', g, { now }).ok, true);
  const slotInsp = inspectSaveSlot('slot_3', now + 500);
  assert.equal(slotInsp.status, 'VALID');
});

test('IMPL0-G06 [WP-06/NC-I0-08/NC-I0-09/NC-I0-10]: Atomic transaction kernel (no partial deduction, permission before cost, rollback on exception & persist fail)', () => {
  const base = createDefaultVolume13State();
  base.unlocked = true;
  base.authorityTier = 'Q1';
  base.currencies.dao_origin = 100;
  base.currencies.primal_source = 5;

  // NC-I0-08: Insufficient currency must NOT partially deduct other sufficient currencies
  const rInsuff = executeV13Transaction(base, {
    txId: 'tx_insuff_1',
    actionType: 'TEST_SPEND',
    timestamp: 1000,
    costs: { dao_origin: 50, primal_source: 10 },
    rewards: { time_crystal: 5 },
  });
  assert.equal(rInsuff.ok, false);
  assert.equal(rInsuff.errorCode, 'TX_ERR_INSUFFICIENT_CURRENCY');
  assert.equal(rInsuff.state.currencies.dao_origin, 100, 'dao_origin must remain untouched');
  assert.equal(rInsuff.state.currencies.primal_source, 5);
  assert.equal(rInsuff.state.currencies.time_crystal, 0);

  // NC-I0-09: Insufficient permission must block BEFORE deduction or reward
  const rPerm = executeV13Transaction(base, {
    txId: 'tx_perm_1',
    actionType: 'TEST_PERM',
    timestamp: 1001,
    requiredPermission: 'Q5',
    costs: { dao_origin: 20 },
    rewards: { transcend_mark: 1 },
  });
  assert.equal(rPerm.ok, false);
  assert.equal(rPerm.errorCode, 'TX_ERR_INSUFFICIENT_PERMISSION');
  assert.equal(rPerm.state.currencies.dao_origin, 100);
  assert.equal(rPerm.state.currencies.transcend_mark, 0);

  // Mutation exception rolls back completely
  const rThrow = executeV13Transaction(base, {
    txId: 'tx_throw_1',
    actionType: 'TEST_THROW',
    timestamp: 1002,
    costs: { dao_origin: 30 },
    applyStateMutation: () => { throw new Error('Simulated runtime crash'); },
  });
  assert.equal(rThrow.ok, false);
  assert.equal(rThrow.errorCode, 'TX_ERR_MUTATION_THREW');
  assert.equal(rThrow.state.currencies.dao_origin, 100);

  // NC-I0-10: Persistence failure rolls back completely
  const rPersistFail = executeV13Transaction(
    base,
    {
      txId: 'tx_persist_fail_1',
      actionType: 'TEST_PERSIST_FAIL',
      timestamp: 1003,
      costs: { dao_origin: 40 },
      rewards: { karma_shard: 3 },
    },
    { persist: () => ({ ok: false, error: 'Disk full / QuotaExceeded' }) }
  );
  assert.equal(rPersistFail.ok, false);
  assert.equal(rPersistFail.errorCode, 'TX_ERR_PERSISTENCE_FAILED');
  assert.equal(rPersistFail.rolledBack, true);
  assert.equal(rPersistFail.persisted, false);
  assert.equal(rPersistFail.state.currencies.dao_origin, 100);
  assert.equal(rPersistFail.state.currencies.karma_shard, 0);
});

test('IMPL0-G07 [WP-07/NC-I0-11/NC-I0-12]: PermanentClaimsLedger survives 512/1024/4096 txReplayLog evictions & blocks cross-txId re-claim + repeatable contract', () => {
  let st = createDefaultVolume13State();
  st.unlocked = true;

  // Claim RB01 first clear once
  const first = executeV13Transaction(st, {
    txId: 'tx_first_clear_rb01',
    actionType: 'BOSS_FIRST_CLEAR',
    timestamp: 1,
    rewards: { dao_origin: 200 },
    permanentClaim: { category: 'bossFirstClear', claimId: 'RB01' },
    allowBudgetPlaceholderFixture: true,
  });
  assert.equal(first.ok, true);
  st = first.state;

  // NC-I0-12: Different txId trying to claim same permanent reward MUST be blocked immediately
  const dupDiffTx = executeV13Transaction(st, {
    txId: 'tx_first_clear_rb01_retry_diff_id',
    actionType: 'BOSS_FIRST_CLEAR',
    timestamp: 2,
    rewards: { dao_origin: 200 },
    permanentClaim: { category: 'bossFirstClear', claimId: 'RB01' },
    allowBudgetPlaceholderFixture: true,
  });
  assert.equal(dupDiffTx.ok, false);
  assert.equal(dupDiffTx.errorCode, 'TX_ERR_DUPLICATE_PERMANENT_CLAIM');

  // Stress 4096 repeatable transactions (far exceeding 512 & 1024 eviction thresholds)
  for (let i = 1; i <= 4096; i++) {
    const r = executeV13Transaction(st, {
      txId: `tx_repeat_${i}`,
      actionType: 'REPEATABLE_CYCLE_REWARD',
      timestamp: 10 + i,
      rewards: { dao_origin: 1 },
      repeatableEvent: { eventType: 'daily_patrol', cycleKey: `cycle_${i}`, repeatable: true },
    });
    assert.equal(r.ok, true);
    st = r.state;
  }

  // txReplayLog capped at 512, original txId evicted, yet permanentClaims STILL holds RB01!
  assert.equal(st.txReplayLog.length, V13_TX_REPLAY_LOG_LIMIT);
  assert.equal(st.txReplayLog.some((e) => e.txId === 'tx_first_clear_rb01'), false);
  assert.equal(st.permanentClaims.bossFirstClear.includes('RB01'), true);
  assert.equal(st.permanentClaims.firstClearClaims.includes('RB01'), true);

  // NC-I0-11: Attempting to re-claim RB01 after 4096 evictions MUST still be blocked
  const afterEvict = executeV13Transaction(st, {
    txId: 'tx_after_4096_evictions',
    actionType: 'BOSS_FIRST_CLEAR',
    timestamp: 99999,
    rewards: { dao_origin: 200 },
    permanentClaim: { category: 'bossFirstClear', claimId: 'RB01' },
    allowBudgetPlaceholderFixture: true,
  });
  assert.equal(afterEvict.ok, false);
  assert.equal(afterEvict.errorCode, 'TX_ERR_DUPLICATE_PERMANENT_CLAIM');
  assert.equal(afterEvict.state.currencies.dao_origin, 200 + 4096);
});

test('IMPL0-G08 [WP-08/NC-I0-20]: Explicitly labeled TEST-ONLY contract fixtures for future T12 atomic breakthrough & FB01 abnormal reload', () => {
  const fixtureMeta = {
    testFixtureOnly: true as const,
    v13RuntimeVerified: false as const,
    fourLayerClosedLoopPassed: false as const,
  };
  // NC-I0-20: Fixtures MUST explicitly declare testFixtureOnly=true and runtime=false
  assert.equal(fixtureMeta.testFixtureOnly, true);
  assert.equal(fixtureMeta.v13RuntimeVerified, false);
  assert.equal(fixtureMeta.fourLayerClosedLoopPassed, false);

  // 1. Future T12 atomic breakthrough contract fixture (D12)
  const preT12 = createDefaultVolume13State();
  preT12.unlocked = true;
  preT12.realmStage = 'T11';
  preT12.authorityTier = 'Q10';
  preT12.daoFruit = 285;
  preT12.currencies.transcend_mark = 14;
  for (const p of V13Registry.proofs) preT12.authoritiesAndProofs.proofStates[p.id] = 'S2';

  // Pay C_AUTH_UNIFY_CERT (14 marks) independently before T12
  const certRes = executeV13Transaction(preT12, {
    txId: 'fixture_c_auth_unify_cert',
    actionType: 'TEST_FIXTURE_AUTH_UNIFY_CERT',
    timestamp: 100,
    requiredStage: 'T11',
    requiredPermission: 'Q10',
    costs: { transcend_mark: 14 },
    permanentClaim: { category: 'authUnifyCert', claimId: 'C_AUTH_UNIFY_CERT' },
    applyStateMutation: (draft) => { draft.authoritiesAndProofs.unificationCertCompleted = true; },
  });
  assert.equal(certRes.ok, true);

  // Atomic T12 breakthrough: T11->T12, 7 proofs S2->S3, daoFruit 285->300, Q10->Q11
  const t12Res = executeV13Transaction(certRes.state, {
    txId: 'fixture_t12_atomic_bt',
    actionType: 'TEST_FIXTURE_T12_BREAKTHROUGH',
    timestamp: 200,
    requiredStage: 'T11',
    requiredPermission: 'Q10',
    permanentClaim: { category: 'breakthroughReward', claimId: 'T12' },
    authorizations: ['GRANT_STAGE_BREAKTHROUGH', 'GRANT_PERMISSION_UPGRADE', 'GRANT_DAO_FRUIT_ADVANCE', 'GRANT_PROOF_UPGRADE'],
    applyStateMutation: (draft) => {
      draft.realmStage = 'T12';
      draft.authorityTier = 'Q11';
      draft.daoFruit = 300;
      for (const p of V13Registry.proofs) draft.authoritiesAndProofs.proofStates[p.id] = 'S3';
      draft.breakthroughHistory.push({ stage: 'T12', txId: 'fixture_t12_atomic_bt', atTimestamp: 200, permissionAtBreakthrough: 'Q11' });
    },
  });
  assert.equal(t12Res.ok, true);
  assert.equal(t12Res.state.realmStage, 'T12');
  assert.equal(t12Res.state.authorityTier, 'Q11');
  assert.equal(t12Res.state.daoFruit, 300);
  assert.ok(Object.values(t12Res.state.authoritiesAndProofs.proofStates).every((s) => s === 'S3'));

  // 2. Future FB01 abnormal reload contract fixture
  const midFb01 = cloneVolume13State(t12Res.state);
  midFb01.combatTransient = {
    activeBossId: 'FB01',
    fb01AttemptInstanceId: 'fb01_att_001',
    fb01Phase: 2,
    fb01Paused: true,
    tempClearedAuthorityCount: 4,
    activeDomainAuraTicks: 12,
  };
  const reloaded = migrateVolume13Namespace(midFb01);
  assert.equal(reloaded.status, 'VALID_MIGRATED');
  assert.equal(reloaded.state?.combatTransient.activeBossId, null);
  assert.equal(reloaded.state?.combatTransient.fb01AttemptInstanceId, null);
  assert.equal(reloaded.state?.combatTransient.fb01Phase, null);
  assert.equal(reloaded.state?.combatTransient.tempClearedAuthorityCount, 0);
  // Permanent progress preserved intact across abnormal reload
  assert.equal(reloaded.state?.realmStage, 'T12');
  assert.equal(reloaded.state?.daoFruit, 300);
});
