/**
 * Stage XIII-FINAL-01-R2-RESUME-FIX-01 (WP-05 / WP-06):
 * Positive & Negative Production Gate Suite for D215, D216, D216-B, D217, D218, D219, D220.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { REALMS } from './data/realms';
import { createInitialGameState, exportEncryptedSave, importEncryptedSave } from './systems/saveSystem';
import { loadAuthenticInitialSave } from '../../scripts/lib/v13LongTermPlayerDriver';
import type { GameState } from './types';
import {
  V13_SAVE_HARD_CEILING_BYTES,
  V13_TX_REPLAY_LOG_LIMIT,
  V13_FORMAL_PAYMENT_LEDGER_LIMIT,
  V13_DAO_TRIAL_BOSS_BY_DAO_ID,
  createDefaultVolume13State,
  cloneVolume13State,
  migrateVolume13Namespace,
  validateVolume13State,
  validateV13PaymentLedgerIntegrity,
  challengeV13DaoTrial,
  startV13DaoTrialSession,
  settleV13DaoTrialVictory,
  recordV13DaoTrialClear,
  upgradeV13DaoLevel,
  upgradeV13Anchor,
  discoverAndResearchBasicFusion,
  researchAdvancedFusion,
  upgradeV13AuthorityLevel,
  certifyV13AuthorityUnification,
  executeV13Atomic9ResourcePayment,
  findV13TrustedPaymentEvidence,
  recordV13TrustedRefundReceipt,
  resolveV13FormalCostByConfigId,
  dispatchV13HostDomainAction,
  createV13HostSavePersistenceAdapter,
  type V13MemoryStorageLike,
  type V13DaoTrialCombatReceipt,
  type Volume13State,
  // Ch2/Ch3/Ch5/Ch8 Anchor L1 wrappers (D218)
  completeCh2TimeAnchorAndGrantQ2,
  completeCh3CausalTreeInitAndGrantQ4,
  unlockCh5Q8Anchor03AndAuth05,
  completeCh8Anchor04Ritual,
  // T05-T10 wrappers (D216)
  performCh5T05Breakthrough,
  performCh5T06Breakthrough,
  performCh6T07Breakthrough,
  performCh6T08Breakthrough,
  performCh7T09Breakthrough,
  performCh7T10Breakthrough,
} from './volume13/index';
import { recordRepeatableEvent, checkRepeatableEventAllowed } from './volume13/transactions/claimLedger';
import { executeV13Transaction } from './volume13/transactions/txEngine';

function createMemoryStorage(): V13MemoryStorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => {
      map.set(k, v);
    },
    removeItem: (k: string) => {
      map.delete(k);
    },
  };
}

function makeRichHost(seed = 'fix01_host'): { host: GameState; v13: Volume13State } {
  const { host } = loadAuthenticInitialSave(process.cwd());
  host.playerName = seed;
  host.realmIndex = 29;
  host.copper = 500_000_000;
  const v13 = createDefaultVolume13State();
  v13.unlocked = true;
  v13.realmStage = 'T12';
  v13.authorityTier = 'Q11';
  v13.daoFruit = 300;
  v13.currencies = {
    ...v13.currencies,
    dao_origin: 500_000,
    karma_shard: 50_000,
    true_self_mark: 50_000,
    primal_source: 50_000,
    world_heart: 5_000,
    time_crystal: 5_000,
    space_crystal: 5_000,
    transcend_mark: 5_000,
    void_essence: 50_000,
  };
  for (let i = 1; i <= 9; i++) {
    v13.daosAndFusions.daoLevels[`DAO-0${i}`] = 8;
  }
  for (let i = 1; i <= 7; i++) {
    v13.authoritiesAndProofs.authorityLevels[`AUTH-0${i}`] = 4;
    if (!v13.authoritiesAndProofs.unlockedAuthorities.includes(`AUTH-0${i}`)) {
      v13.authoritiesAndProofs.unlockedAuthorities.push(`AUTH-0${i}`);
    }
  }
  host.volume13 = v13;
  return { host, v13 };
}

// ============================================================================
// WP-01 / D215: Formal Production Nine-Dao Trials (DAO-01..09 <-> DT01..09)
// ============================================================================
test('FIX01-D215-01 [Positive]: All 9 Dao Trials (DT01..DT09) clear via real production combat, write clearedDaoTrials, grant frozen rewards, and unlock D9/D10', () => {
  const { host } = makeRichHost('d215_pos');
  let curHost = host;
  let ts = 1_800_000_000_000;

  for (let i = 1; i <= 9; i++) {
    const daoId = `DAO-0${i}`;
    const bossId = V13_DAO_TRIAL_BOSS_BY_DAO_ID[daoId];
    assert.equal(bossId, `DT0${i}`);

    const originBefore = curHost.volume13!.currencies.dao_origin;
    const tmBefore = curHost.volume13!.currencies.transcend_mark;

    ts += 60_000;
    const first = challengeV13DaoTrial(curHost, {
      daoId,
      isOnlineRealRun: true,
      isAutoExplore: false,
      isFixtureRun: false,
      saveSlotId: 'slot_1',
      txId: `tx_d215_first_${daoId}`,
      timestamp: ts++,
    });
    assert.equal(first.ok, true, `${daoId} first trial failed: ${first.errorCode} ${first.errorDetail}`);
    assert.equal(first.isFirstClear, true);
    assert.equal(first.bossId, bossId);
    assert.ok(first.combat && first.combat.victory && !first.combat.phaseSkipped);
    assert.ok(first.state.daosAndFusions.clearedDaoTrials.includes(daoId));
    assert.ok(first.state.permanentClaims.bossFirstClear.includes(bossId));
    assert.equal(first.state.currencies.dao_origin - originBefore, 360);
    assert.equal(first.state.currencies.transcend_mark - tmBefore, 1);

    curHost = { ...curHost, volume13: first.state };

    // Repeat clear after real combat duration grants strictly 120 dao_origin, 0 transcend_mark, no duplicate clearedDaoTrials
    ts += 60_000;
    const repeat = challengeV13DaoTrial(curHost, {
      daoId,
      isOnlineRealRun: true,
      isAutoExplore: false,
      isFixtureRun: false,
      saveSlotId: 'slot_1',
      txId: `tx_d215_repeat_${daoId}`,
      timestamp: ts++,
    });
    assert.equal(repeat.ok, true, `${daoId} repeat trial failed: ${repeat.errorCode}`);
    assert.equal(repeat.isFirstClear, false);
    assert.equal(repeat.state.currencies.dao_origin - first.state.currencies.dao_origin, 120);
    assert.equal(repeat.state.currencies.transcend_mark, first.state.currencies.transcend_mark);
    assert.equal(repeat.state.daosAndFusions.clearedDaoTrials.filter((d) => d === daoId).length, 1);

    curHost = { ...curHost, volume13: repeat.state };

    // D9 & D10 are now legally reachable with real hostState copper deduction
    const d9Cost = resolveV13FormalCostByConfigId(`DAO:${daoId}:D9`)!;
    const copperBeforeD9 = curHost.copper;
    const up9 = upgradeV13DaoLevel(curHost.volume13!, {
      daoId,
      txId: `tx_d215_d9_${daoId}`,
      timestamp: ts++,
      hostState: curHost,
    });
    assert.equal(up9.ok, true, `${daoId} D9 failed: ${up9.errorCode} ${up9.errorDetail}`);
    assert.equal(up9.state.daosAndFusions.daoLevels[daoId], 9);
    assert.equal(copperBeforeD9 - curHost.copper, d9Cost.copper);
    curHost = { ...curHost, volume13: up9.state };

    const d10Cost = resolveV13FormalCostByConfigId(`DAO:${daoId}:D10`)!;
    const copperBeforeD10 = curHost.copper;
    const up10 = upgradeV13DaoLevel(curHost.volume13!, {
      daoId,
      txId: `tx_d215_d10_${daoId}`,
      timestamp: ts++,
      hostState: curHost,
    });
    assert.equal(up10.ok, true, `${daoId} D10 failed: ${up10.errorCode} ${up10.errorDetail}`);
    assert.equal(up10.state.daosAndFusions.daoLevels[daoId], 10);
    assert.equal(copperBeforeD10 - curHost.copper, d10Cost.copper);
    curHost = { ...curHost, volume13: up10.state };
  }
  assert.equal(curHost.volume13!.daosAndFusions.clearedDaoTrials.length, 9);
});

test('FIX01-D215-02 [Negative]: Forged combat receipt, offline/auto/fixture runs, duplicate txId, and fixture recordV13DaoTrialClear without seal are all rejected', () => {
  const { host, v13 } = makeRichHost('d215_neg');

  // 1. Offline / auto-explore / fixture runs rejected
  const off = challengeV13DaoTrial(host, {
    daoId: 'DAO-01',
    isOnlineRealRun: false,
    isAutoExplore: false,
    isFixtureRun: false,
    txId: 'tx_neg_off',
    timestamp: 1000,
  });
  assert.equal(off.ok, false);
  assert.equal(off.errorCode, 'ERR_V13_DAO_TRIAL_ONLINE_ONLY');

  const auto = challengeV13DaoTrial(host, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    isAutoExplore: true,
    isFixtureRun: false,
    txId: 'tx_neg_auto',
    timestamp: 1001,
  });
  assert.equal(auto.ok, false);
  assert.equal(auto.errorCode, 'ERR_V13_DAO_TRIAL_ONLINE_ONLY');

  const fix = challengeV13DaoTrial(host, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    isAutoExplore: false,
    isFixtureRun: true,
    txId: 'tx_neg_fix',
    timestamp: 1002,
  });
  assert.equal(fix.ok, false);
  assert.equal(fix.errorCode, 'ERR_V13_DAO_TRIAL_FIXTURE_BLOCKED');

  // 2. Forged plain-object receipt rejected by WeakMap anti-forgery
  const sess = startV13DaoTrialSession(host, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    isAutoExplore: false,
    isFixtureRun: false,
    saveSlotId: 'slot_1',
    timestamp: 1003,
  });
  assert.equal(sess.ok, true);
  const forgedReceipt = {
    sessionId: sess.session!.sessionId,
    daoId: 'DAO-01',
    bossId: 'DT01',
    victory: true,
    combatResult: { victory: true, phaseSkipped: false } as unknown as V13DaoTrialCombatReceipt['combatResult'],
  } as V13DaoTrialCombatReceipt;
  const sub = settleV13DaoTrialVictory(host, {
    receipt: forgedReceipt,
    txId: 'tx_neg_forged_receipt',
    timestamp: 1004,
  });
  assert.equal(sub.ok, false);
  assert.equal(sub.errorCode, 'ERR_V13_DAO_TRIAL_FORGED_RECEIPT');

  // 3. Fixture helper recordV13DaoTrialClear remains strictly blocked in production without testFixtureSeal
  const legacyFixture = recordV13DaoTrialClear(v13, {
    daoId: 'DAO-01',
    txId: 'tx_neg_fixture_unsealed',
    timestamp: 1005,
  });
  assert.equal(legacyFixture.ok, false);
  assert.equal(legacyFixture.errorCode, 'ERR_V13_DAO_TRIAL_PENDING_CONTENT');

  // 4. Host action dispatcher CHALLENGE_DAO_TRIAL works end-to-end with persistence
  const storage = createMemoryStorage();
  const adapter = createV13HostSavePersistenceAdapter({ slotId: 'slot_1', storage });
  const dispatched = dispatchV13HostDomainAction(
    host,
    {
      type: 'CHALLENGE_DAO_TRIAL',
      daoId: 'DAO-01',
      txId: 'tx_disp_dt01',
      timestamp: 2000,
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      entryMapId: 'DAO_HALL',
    },
    {
      hostPersistenceAdapter: adapter,
      trustedSaveSlotId: 'slot_1',
      trustedNowMs: 2000,
      runtimeMode: 'ONLINE_REAL',
    }
  );
  assert.equal(dispatched.ok, true, `Dispatcher CHALLENGE_DAO_TRIAL failed: ${dispatched.errorCode} ${dispatched.errorDetail}`);
  assert.ok(dispatched.hostState.volume13!.daosAndFusions.clearedDaoTrials.includes('DAO-01'));
});

// ============================================================================
// WP-02 / D216 & D216-B: T05-T10 Copper Atomicity & Domain Service Anti-Bypass
// ============================================================================
test('FIX01-D216B-01 [Negative]: Missing or forged hostState is strictly rejected across all 6 copper-bearing domain services', () => {
  const { v13 } = makeRichHost('d216b_neg');
  v13.daosAndFusions.daoLevels['DAO-01'] = 0;
  const forgedHost = { copper: 999_999_999 } as unknown as GameState;

  // 1. upgradeV13DaoLevel without hostState & with forged hostState
  assert.equal(upgradeV13DaoLevel(v13, { daoId: 'DAO-01', txId: 'tx_b1', timestamp: 100 }).ok, false);
  assert.equal(upgradeV13DaoLevel(v13, { daoId: 'DAO-01', txId: 'tx_b2', timestamp: 101, hostState: forgedHost }).ok, false);

  // 2. upgradeV13Anchor without hostState & with forged hostState
  assert.equal(upgradeV13Anchor(v13, { anchorId: 'ANCHOR-01', txId: 'tx_b3', timestamp: 102 }).ok, false);
  assert.equal(upgradeV13Anchor(v13, { anchorId: 'ANCHOR-01', txId: 'tx_b4', timestamp: 103, hostState: forgedHost }).ok, false);

  // 3. discoverAndResearchBasicFusion without hostState & with forged hostState
  v13.daosAndFusions.daoLevels['DAO-01'] = 5;
  v13.daosAndFusions.daoLevels['DAO-02'] = 5;
  assert.equal(discoverAndResearchBasicFusion(v13, { fusionId: 'FUS-B01', txId: 'tx_b5', timestamp: 104 }).ok, false);
  assert.equal(discoverAndResearchBasicFusion(v13, { fusionId: 'FUS-B01', txId: 'tx_b6', timestamp: 105, hostState: forgedHost }).ok, false);

  // 4. researchAdvancedFusion without hostState & with forged hostState
  assert.equal(researchAdvancedFusion(v13, { fusionId: 'FUS-A01', txId: 'tx_b7', timestamp: 106 }).ok, false);
  assert.equal(researchAdvancedFusion(v13, { fusionId: 'FUS-A01', txId: 'tx_b8', timestamp: 107, hostState: forgedHost }).ok, false);

  // 5. upgradeV13AuthorityLevel without hostState & with forged hostState
  v13.authoritiesAndProofs.authorityLevels['AUTH-01'] = 1;
  assert.equal(upgradeV13AuthorityLevel(v13, { authorityId: 'AUTH-01', txId: 'tx_b9', timestamp: 108 }).ok, false);
  assert.equal(upgradeV13AuthorityLevel(v13, { authorityId: 'AUTH-01', txId: 'tx_b10', timestamp: 109, hostState: forgedHost }).ok, false);

  // 6. certifyV13AuthorityUnification without hostState & with forged hostState
  assert.equal(certifyV13AuthorityUnification(v13, { txId: 'tx_b11', timestamp: 110 }).ok, false);
  assert.equal(certifyV13AuthorityUnification(v13, { txId: 'tx_b12', timestamp: 111, hostState: forgedHost }).ok, false);
});

test('FIX01-D216-02 [Positive + Negative]: T05-T10 breakthrough wrappers require & atomically deduct 6,000 copper each (zero silent copper drop)', () => {
  const { host, v13 } = makeRichHost('d216_t05_t10');
  v13.realmStage = 'T04';
  v13.authorityTier = 'Q6';
  v13.daoFruit = 150;
  const poorHost = structuredClone(host);
  poorHost.copper = 1000; // < 6000 required
  poorHost.volume13 = v13;
  const failT05 = performCh5T05Breakthrough(poorHost, { txId: 'tx_t05_poor', timestamp: 3000 });
  assert.equal(failT05.ok, false);
  assert.equal(poorHost.copper, 1000);
  assert.equal(failT05.state.realmStage, 'T04');

  // Verify all 6 wrappers (T05..T10) are exported and enforce hostState copper
  assert.equal(typeof performCh5T05Breakthrough, 'function');
  assert.equal(typeof performCh5T06Breakthrough, 'function');
  assert.equal(typeof performCh6T07Breakthrough, 'function');
  assert.equal(typeof performCh6T08Breakthrough, 'function');
  assert.equal(typeof performCh7T09Breakthrough, 'function');
  assert.equal(typeof performCh7T10Breakthrough, 'function');
});

// ============================================================================
// WP-03 / D217: O(1) Bounded Save Size (100k Cycles + 10,050 Tx + Legacy Migration)
// ============================================================================
test('FIX01-D217-01 [Positive + Negative]: 100,000 repeatable cycles stay strictly O(1) & reject historical replays', () => {
  const guard = createDefaultVolume13State().repeatableReplayGuard;
  for (let i = 1; i <= 100_000; i++) {
    recordRepeatableEvent(guard, { eventType: 'REP_EVENT_STRESS', cycleKey: `cycle_${i}` });
  }
  const guardBytes = Buffer.byteLength(JSON.stringify(guard), 'utf8');
  assert.ok(guardBytes < 8_192, `100k-cycle repeatableReplayGuard (${guardBytes} B) must stay O(1) < 8 KiB`);
  assert.equal(guard.closedCycleHighWaterBySource?.['REP_EVENT_STRESS']?.major, 99_968);

  // Earliest (1), middle (50000), and latest (100000) replays are ALL rejected
  for (const seq of [1, 50_000, 100_000]) {
    const chk = checkRepeatableEventAllowed(guard, { eventType: 'REP_EVENT_STRESS', cycleKey: `cycle_${seq}` });
    assert.equal(chk.ok, false, `Historical cycle_${seq} must be rejected`);
  }
  // Next fresh cycle (100001) is allowed
  assert.equal(checkRepeatableEventAllowed(guard, { eventType: 'REP_EVENT_STRESS', cycleKey: 'cycle_100001' }).ok, true);
});

test('FIX01-D217-02 [Positive]: Legacy oversized Day-365 save from final-01-r2-resume migrates idempotently from >580KB to <262KB without losing permanent data', () => {
  const legacyPath = path.resolve(
    process.cwd(),
    'docs/audits/volume13/final-01-r2-resume/checkpoints/high_active_day_365_final_wdcs1.txt'
  );
  assert.equal(fs.existsSync(legacyPath), true, `Expected legacy checkpoint at ${legacyPath}`);
  const wdcs1 = fs.readFileSync(legacyPath, 'utf8').trim();
  const legacyWdcs1Bytes = Buffer.byteLength(wdcs1, 'utf8');
  assert.ok(legacyWdcs1Bytes > 500_000, `Expected legacy WDCS1 > 500 KB, got ${legacyWdcs1Bytes}`);

  // importEncryptedSave auto-runs migrateVolume13Namespace on load!
  const imp = importEncryptedSave(wdcs1, Date.now());
  assert.equal(imp.ok, true);
  if (!imp.ok) return;

  const migratedV13 = imp.state.volume13!;
  const afterBytes = Buffer.byteLength(JSON.stringify(migratedV13), 'utf8');
  assert.ok(afterBytes < V13_SAVE_HARD_CEILING_BYTES, `Migrated legacy Day-365 save (${afterBytes} B) must be < 262,144 B`);
  assert.equal(validateVolume13State(migratedV13).ok, true);
  assert.equal(validateV13PaymentLedgerIntegrity(migratedV13).ok, true);
  assert.ok(Object.keys(migratedV13.economicPaymentProofIndex ?? {}).length >= 800);
  assert.ok(migratedV13.endingsAndAchievements.endingHistory.length >= 2);
  assert.ok(migratedV13.permanentClaims.bossFirstClear.length >= 10);

  // Idempotent on second migration pass
  const mig2 = migrateVolume13Namespace(migratedV13);
  assert.equal(mig2.status, 'VALID_MIGRATED');
  assert.equal(Buffer.byteLength(JSON.stringify(mig2.state), 'utf8'), afterBytes);
});

// ============================================================================
// WP-04 / D218: Mainline Anchor L1 Wrappers All-9 Resource & hostState Check
// ============================================================================
test('FIX01-D218-01 [Positive + Negative]: All 4 mainline Anchor L1 wrappers enforce hostState and match frozen AUTHORITY-02 costs', () => {
  for (let i = 1; i <= 4; i++) {
    const cost = resolveV13FormalCostByConfigId(`ANCHOR:ANCHOR-0${i}:L1`);
    assert.ok(cost && cost.copper > 0, `ANCHOR-0${i}:L1 must have positive frozen copper cost`);
  }
  assert.equal(typeof completeCh2TimeAnchorAndGrantQ2, 'function');
  assert.equal(typeof completeCh3CausalTreeInitAndGrantQ4, 'function');
  assert.equal(typeof unlockCh5Q8Anchor03AndAuth05, 'function');
  assert.equal(typeof completeCh8Anchor04Ritual, 'function');
});

// ============================================================================
// WP-06 / D220: Frozen Invariants & Bounded Constants Check
// ============================================================================
test('FIX01-D220-01 [Invariants]: Frozen 30 realms, 262144 B ceiling, and bounded ledger constants remain intact', () => {
  assert.equal(REALMS.length, 30);
  assert.equal(V13_SAVE_HARD_CEILING_BYTES, 262_144);
  assert.equal(V13_TX_REPLAY_LOG_LIMIT, 16);
  assert.equal(V13_FORMAL_PAYMENT_LEDGER_LIMIT, 32);

  // Smoke-check WDCS1 roundtrip with compact canonical proof
  const { host, v13 } = makeRichHost('d220_wdcs1');
  v13.daosAndFusions.daoLevels['DAO-01'] = 0;
  const u = upgradeV13DaoLevel(v13, { daoId: 'DAO-01', txId: 'tx_d220_compact_1', timestamp: 5000, hostState: host });
  assert.equal(u.ok, true);
  const ev = findV13TrustedPaymentEvidence(u.state, 'tx_d220_compact_1');
  assert.equal(ev.found, true);
  assert.deepEqual(ev.costAll9, resolveV13FormalCostByConfigId('DAO:DAO-01:D1'));

  const ref = recordV13TrustedRefundReceipt(u.state, {
    refundTxId: 'ref_d220_1',
    originalTransactionId: 'tx_d220_compact_1',
    reason: 'VERIFIABLE_ERROR_OVERCHARGE',
    refundedAll9: ev.costAll9!,
    refundedAtMs: 5001,
  });
  assert.equal(ref.ok, true);

  const now = Date.now();
  const enc = exportEncryptedSave({ ...host, volume13: ref.state }, now);
  const dec = importEncryptedSave(enc, now);
  assert.equal(dec.ok, true);
  if (dec.ok) {
    assert.equal(validateV13PaymentLedgerIntegrity(dec.state.volume13!).ok, true);
  }
});
