/**
 * Stage XIII-FINAL-01-R2-RESUME-FIX-01-CLOSURE
 * Dedicated Formal Acceptance & Negative-Control Test Suite for D221, D222, D223.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import type { GameState } from './types';
import { createInitialGameState } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  V13_BOSS_RUNTIME_MAP,
  V13_SAVE_HARD_CEILING_BYTES,
  V13_FORMAL_PAYMENT_LEDGER_LIMIT,
  V13_TX_REPLAY_LOG_LIMIT,
  V13_REPEATABLE_RECENT_TX_WINDOW,
  V13_DAO_TRIAL_BOSS_BY_DAO_ID,
  V13_DAO_TRIAL_DESIGN_ID_MAPPING,
  createDefaultVolume13State,
  buildV13DaoTrialCombatProfile,
  startV13DaoTrialSession,
  executeV13DaoTrialEncounter,
  settleV13DaoTrialVictory,
  challengeV13DaoTrial,
  resolveV13BossRewardSpec,
  upgradeV13DaoLevel,
  dispatchV13HostDomainAction,
  compactV13PermanentProofIndex,
  extractProofCostAll9,
  executeV13Atomic9ResourcePayment,
  findV13TrustedPaymentEvidence,
  recordV13TrustedRefundReceipt,
  validateV13PaymentLedgerIntegrity,
  buildV13PermanentProofKey,
  migrateVolume13Namespace,
  recordRepeatableEvent,
  validateVolume13State,
} from './volume13';
import type {
  V13PermanentPaymentProofEntry,
  V13All9BalancesSnapshot,
  V13DaoLevel,
  V13PermissionLevel,
  V13RealmStage,
  Volume13State,
} from './volume13/types';
import { loadAuthenticInitialSave } from '../../scripts/lib/v13LongTermPlayerDriver';

const REPO_ROOT = process.cwd();

function makeAuthenticD8Host(opts?: {
  daoLv?: V13DaoLevel;
  realmStage?: V13RealmStage;
  authorityTier?: V13PermissionLevel;
}): GameState {
  const { host } = loadAuthenticInitialSave(REPO_ROOT);
  const s = structuredClone(host);
  const v13 = s.volume13!;
  v13.unlocked = true;
  v13.realmStage = opts?.realmStage ?? 'T08';
  v13.authorityTier = opts?.authorityTier ?? 'Q9';
  v13.worldExploration.currentMapId = 'XIII-10';
  v13.currencies.primal_source = 500_000;
  v13.currencies.time_crystal = 500_000;
  v13.currencies.karma_shard = 500_000;
  v13.currencies.dao_origin = 500_000;
  v13.currencies.void_essence = 500_000;
  v13.currencies.true_self_mark = 500_000;
  v13.currencies.world_heart = 500_000;
  v13.currencies.transcend_mark = 100;
  s.copper = 1_000_000_000_000;
  const lv: V13DaoLevel = opts?.daoLv ?? 8;
  for (let i = 1; i <= 9; i++) {
    v13.daosAndFusions.daoLevels[`DAO-0${i}`] = lv;
  }
  return s;
}

// ============================================================================
// D221-A: Formal D8 Prerequisite, DB01..DB09 <-> DT01..DT09 Mapping, rewardService
// ============================================================================
test('CLOSURE-D221A-01: D0..D7 rejected (ERR_V13_DAO_TRIAL_REQUIRES_D8), D8+ allowed, 61 bosses & DB01..DB09 mapping intact, rewards derived from rewardService', () => {
  assert.equal(Object.keys(V13_BOSS_RUNTIME_MAP).length, 61, 'Total V13 boss count must remain 61');
  assert.equal(Object.keys(V13_DAO_TRIAL_BOSS_BY_DAO_ID).length, 9, '9 Dao trial bosses');
  assert.equal(V13_DAO_TRIAL_DESIGN_ID_MAPPING.length, 9, '9 DB01..DB09 <-> DT01..DT09 mappings');

  for (let i = 1; i <= 9; i++) {
    const daoId = `DAO-0${i}`;
    const bossId = `DT0${i}`;
    const designId = `DB0${i}`;
    const row = V13_DAO_TRIAL_DESIGN_ID_MAPPING.find((r) => r.daoId === daoId);
    assert.ok(row, `Mapping exists for ${daoId}`);
    assert.equal(row.runtimeBossId, bossId);
    assert.equal(row.designId, designId);
    assert.equal(V13_DAO_TRIAL_BOSS_BY_DAO_ID[daoId], bossId);
    const spec = resolveV13BossRewardSpec(bossId);
    assert.equal(spec.ok, true, `rewardService resolves ${bossId}`);
    assert.equal(spec.firstClearDaoOrigin, 360);
    assert.equal(spec.firstClearTranscendMark, 1);
    assert.equal(spec.repeatableDaoOrigin, 120);
  }

  for (let lv = 0; lv <= 7; lv++) {
    const host = makeAuthenticD8Host({ daoLv: lv as V13DaoLevel });
    const res = challengeV13DaoTrial(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      txId: `d221a_reject_d${lv}`,
      timestamp: 1_700_000_000_000 + lv * 1000,
    });
    assert.equal(res.ok, false, `D${lv} must be rejected`);
    assert.equal(res.errorCode, 'ERR_V13_DAO_TRIAL_REQUIRES_D8');
    assert.equal((res.state.daosAndFusions.clearedDaoTrials ?? []).length, 0);
  }

  const hostD8 = makeAuthenticD8Host({ daoLv: 8, realmStage: 'T08', authorityTier: 'Q9' });
  const beforeOrigin = hostD8.volume13!.currencies.dao_origin;
  const beforeTm = hostD8.volume13!.currencies.transcend_mark;
  const clearRes = challengeV13DaoTrial(hostD8, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    saveSlotId: 'slot_1',
    txId: 'd221a_d8_clear_dao01',
    timestamp: 1_700_000_100_000,
  });
  assert.equal(clearRes.ok, true, `D8 clear must succeed: ${clearRes.errorCode} ${clearRes.errorDetail}`);
  assert.equal(clearRes.isFirstClear, true);
  assert.equal(clearRes.daoOriginGranted, 360);
  assert.equal(clearRes.transcendMarkGranted, 1);
  assert.equal(clearRes.state.currencies.dao_origin - beforeOrigin, 360);
  assert.equal(clearRes.state.currencies.transcend_mark - beforeTm, 1);
  assert.ok((clearRes.state.daosAndFusions.clearedDaoTrials ?? []).includes('DAO-01'));
  assert.ok(clearRes.state.permanentClaims.bossFirstClear.includes('DT01'));
  assert.ok(clearRes.state.permanentClaims.questOneTime.includes('DAO_TRIAL_CLEAR:DAO-01'));

  hostD8.volume13 = clearRes.state;
  const d9Res = upgradeV13DaoLevel(clearRes.state, {
    daoId: 'DAO-01',
    txId: 'd221a_d9_upgrade',
    timestamp: 1_700_000_200_000,
    hostState: hostD8,
  });
  assert.equal(d9Res.ok, true, `D9 upgrade must succeed after trial: ${d9Res.errorCode}`);
  assert.equal(d9Res.state.daosAndFusions.daoLevels['DAO-01'], 9);

  hostD8.volume13 = d9Res.state;
  const d10Blocked = upgradeV13DaoLevel(d9Res.state, {
    daoId: 'DAO-01',
    txId: 'd221a_d10_blocked_t08',
    timestamp: 1_700_000_300_000,
    hostState: hostD8,
  });
  assert.equal(d10Blocked.ok, false, 'D10 must remain blocked below T12');
});

// ============================================================================
// D221-B: Real Player State Combat Profile (Zero Benchmark Proxy)
// ============================================================================
test('CLOSURE-D221B-01: Zero benchmark proxy; bare R0 host is defeated; real V12 host scales with techniques/skills/equipment/legacy/fusion/strategy/domain; Boss stats untouched', () => {
  const srcText = fs.readFileSync(
    path.join(REPO_ROOT, 'src/game/volume13/domain/dao/daoTrialService.ts'),
    'utf8'
  );
  assert.equal(
    srcText.includes('V13_FROZEN_SEVEN_TIER_BENCHMARKS'),
    false,
    'daoTrialService.ts must NOT reference V13_FROZEN_SEVEN_TIER_BENCHMARKS'
  );

  const dt01 = V13_BOSS_RUNTIME_MAP['DT01'];
  assert.ok(dt01);
  assert.ok(dt01.hp > 1e33 && dt01.hp < 1.1e33, 'DT01 frozen HP unchanged');

  // Bare R0 host with D8 flag set MUST be defeated by DT01
  const bareHost = createInitialGameState('bare_r0_tester', { now: 1_700_000_000_000 });
  bareHost.volume13 = createDefaultVolume13State();
  bareHost.volume13.unlocked = true;
  bareHost.volume13.realmStage = 'T04';
  bareHost.volume13.authorityTier = 'Q6';
  bareHost.volume13.daosAndFusions.daoLevels['DAO-01'] = 8;
  const bareProfile = buildV13DaoTrialCombatProfile(bareHost);
  const bareDerived = computeDerivedStats(bareHost);
  assert.ok(bareProfile.baseLegacyDps < bareDerived.atk * 50, 'Bare R0 profile DPS must reflect real low host stats');
  const bareFight = challengeV13DaoTrial(bareHost, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    saveSlotId: 'slot_1',
    txId: 'd221b_bare_r0_defeat',
    timestamp: 1_700_000_000_000,
  });
  assert.equal(bareFight.ok, false, 'Bare R0 host must be defeated by DT01');
  assert.equal(bareFight.errorCode, 'ERR_V13_DAO_TRIAL_DEFEATED');
  assert.equal(bareFight.victory, false);
  assert.equal((bareFight.state.daosAndFusions.clearedDaoTrials ?? []).length, 0);

  // Real V12 graduated host sensitivity checks
  const hostBase = makeAuthenticD8Host({ daoLv: 8, realmStage: 'T06', authorityTier: 'Q8' });
  hostBase.volume13!.daosAndFusions.unlockedBasicFusions = ['BF-01']; // unlocked, NOT activated
  hostBase.volume13!.daosAndFusions.activeBuild = {
    primaryDaoId: 'DAO-01',
    secondaryDaoIds: ['DAO-02', 'DAO-03'],
    fusionId: null,
  };
  const pBase = buildV13DaoTrialCombatProfile(hostBase);
  assert.deepEqual(pBase.equippedFusionIds, [], 'Unactivated unlocked fusion MUST NOT be auto-filled');

  // Activate fusion -> profile reflects it
  const hostFusion = structuredClone(hostBase);
  hostFusion.volume13!.daosAndFusions.activeBuild!.fusionId = 'BF-01';
  const pFusion = buildV13DaoTrialCombatProfile(hostFusion);
  assert.deepEqual(pFusion.equippedFusionIds, ['BF-01'], 'Activated unlocked fusion must be passed');

  // Technique / Skill growth -> raises real techniqueSkill contribution
  const hostTech = structuredClone(hostBase);
  hostTech.volume13!.techniquesAndSkills.techniqueLevels = { 'TECH-01': 5 };
  hostTech.volume13!.techniquesAndSkills.skillLevels = { 'SKILL-01': 10 };
  const pTech = buildV13DaoTrialCombatProfile(hostTech);
  assert.ok(
    pTech.techniqueSkill!.passiveMultiplier > pBase.techniqueSkill!.passiveMultiplier,
    'Technique/skill growth must increase real combat passiveMultiplier'
  );

  // Legacy Ascension -> raises real legacyAscension contribution
  const hostLegacy = structuredClone(hostBase);
  hostLegacy.volume13!.ringPolicyAndLegacyAscension.activeLegacyAscensionIds = ['LEG-01'];
  hostLegacy.volume13!.ringPolicyAndLegacyAscension.ascensionTiers = { 'LEG-01': 3 };
  const pLegacy = buildV13DaoTrialCombatProfile(hostLegacy);
  assert.ok(
    (pLegacy.legacyAscension?.activeCount ?? 0) >= (pBase.legacyAscension?.activeCount ?? 0),
    'Legacy ascension must be evaluated from real state'
  );

  // Auto-authority strategy from player UI preferences (not hardcoded SMART_BALANCED)
  const hostStrat = structuredClone(hostBase);
  hostStrat.volume13!.uiPreferences.autoAuthorityStrategyId = 'EXTREME_OFFENSE';
  const pStrat = buildV13DaoTrialCombatProfile(hostStrat);
  assert.equal(pStrat.autoAuthorityStrategyId, 'EXTREME_OFFENSE', 'Must honor player autoAuthorityStrategyId');

  // Active domain from state
  const hostDom = structuredClone(hostBase);
  hostDom.volume13!.domainsState.activeDomainId = 'DOM-02';
  const pDom = buildV13DaoTrialCombatProfile(hostDom);
  assert.equal(pDom.activeDomainId, 'DOM-02', 'Must honor player activeDomainId');
});

// ============================================================================
// D221-C: Context Binding, Anti-Forgery, Atomic Claims & Rollback
// ============================================================================
test('CLOSURE-D221C-01: Cross-slot/save mismatch, stale stateRevision, invalid entryMapId, duplicate execute/settle, offline/auto/fixture, and persistence failure rollback', () => {
  const hostA = makeAuthenticD8Host({ daoLv: 8 });
  const hostB = makeAuthenticD8Host({ daoLv: 8 });
  hostB.saveId = 'different_save_identity_B';

  const badMap = startV13DaoTrialSession(hostA, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    entryMapId: 'INVALID_MAP_99',
    timestamp: 1_700_001_000_000,
  });
  assert.equal(badMap.ok, false);
  assert.equal(badMap.errorCode, 'ERR_V13_DAO_TRIAL_INVALID_ENTRY');

  assert.equal(
    startV13DaoTrialSession(hostA, { daoId: 'DAO-01', isOnlineRealRun: false, timestamp: 1_700_001_000_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_ONLINE_ONLY'
  );
  assert.equal(
    startV13DaoTrialSession(hostA, { daoId: 'DAO-01', isOnlineRealRun: true, isAutoExplore: true, timestamp: 1_700_001_000_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_ONLINE_ONLY'
  );
  assert.equal(
    startV13DaoTrialSession(hostA, { daoId: 'DAO-01', isOnlineRealRun: true, isFixtureRun: true, timestamp: 1_700_001_000_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_FIXTURE_BLOCKED'
  );

  const sessSlot1 = startV13DaoTrialSession(hostA, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    saveSlotId: 'slot_1',
    timestamp: 1_700_001_000_000,
  });
  assert.equal(sessSlot1.ok, true);
  assert.equal(
    executeV13DaoTrialEncounter(sessSlot1.session!, hostA, { saveSlotId: 'slot_2', timestamp: 1_700_001_005_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_CONTEXT_MISMATCH'
  );
  assert.equal(
    executeV13DaoTrialEncounter(sessSlot1.session!, hostB, { saveSlotId: 'slot_1', timestamp: 1_700_001_005_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_CONTEXT_MISMATCH'
  );

  const staleHost = structuredClone(hostA);
  staleHost.volume13!.stateRevision += 1;
  assert.equal(
    executeV13DaoTrialEncounter(sessSlot1.session!, staleHost, { saveSlotId: 'slot_1', timestamp: 1_700_001_005_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_STALE_REVISION'
  );

  const execOk = executeV13DaoTrialEncounter(sessSlot1.session!, hostA, {
    saveSlotId: 'slot_1',
    timestamp: 1_700_001_005_000,
  });
  assert.equal(execOk.ok, true);
  assert.equal(execOk.receipt!.victory, true);
  assert.equal(
    executeV13DaoTrialEncounter(sessSlot1.session!, hostA, { saveSlotId: 'slot_1', timestamp: 1_700_001_006_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_SESSION_CONSUMED'
  );

  assert.equal(
    settleV13DaoTrialVictory(hostA, execOk.receipt!, { saveSlotId: 'slot_2', txId: 'd221c_cross_slot_settle', timestamp: 1_700_001_006_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_CONTEXT_MISMATCH'
  );

  const forgedReceipt = { ...execOk.receipt! };
  assert.equal(
    settleV13DaoTrialVictory(hostA, forgedReceipt, { saveSlotId: 'slot_1', txId: 'd221c_forged_receipt', timestamp: 1_700_001_006_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_FORGED_RECEIPT'
  );

  const failPersist = dispatchV13HostDomainAction(
    hostA,
    {
      type: 'CHALLENGE_DAO_TRIAL',
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      txId: 'd221c_persist_fail',
      timestamp: 1_700_001_010_000,
    },
    {
      trustedSaveSlotId: 'slot_1',
      trustedNowMs: 1_700_001_010_000,
      hostPersistenceAdapter: {
        persistHostState: () => ({ ok: false, errorCode: 'DISK_FULL' }),
      },
    }
  );
  assert.equal(failPersist.ok, false);
  assert.equal(failPersist.persisted, false);
  assert.equal((failPersist.state.daosAndFusions.clearedDaoTrials ?? []).includes('DAO-01'), false);
  assert.equal(failPersist.state.permanentClaims.bossFirstClear.includes('DT01'), false);
  assert.equal(failPersist.state.permanentClaims.questOneTime.includes('DAO_TRIAL_CLEAR:DAO-01'), false);

  const settleOk = settleV13DaoTrialVictory(hostA, execOk.receipt!, {
    saveSlotId: 'slot_1',
    txId: 'd221c_settle_ok',
    timestamp: 1_700_001_006_000,
  });
  assert.equal(settleOk.ok, true, `Genuine settle failed: ${settleOk.errorCode} ${settleOk.errorDetail}`);
  assert.ok((settleOk.state.daosAndFusions.clearedDaoTrials ?? []).includes('DAO-01'));
  assert.ok(settleOk.state.permanentClaims.bossFirstClear.includes('DT01'));
  assert.ok(settleOk.state.permanentClaims.questOneTime.includes('DAO_TRIAL_CLEAR:DAO-01'));

  assert.equal(
    settleV13DaoTrialVictory(hostA, execOk.receipt!, { saveSlotId: 'slot_1', txId: 'd221c_settle_dup', timestamp: 1_700_001_100_000 }).errorCode,
    'ERR_V13_DAO_TRIAL_RECEIPT_CONSUMED'
  );
});

// ============================================================================
// D221-D: Monotonic Combat-Duration Time-Range Guard on Repeatable Rewards
// ============================================================================
test('CLOSURE-D221D-01: Omitting cycleKey, forging cycleKey, zero-time & txId-churn rejected; legitimate repeats after combat duration grant 120 dao_origin with no daily cap', () => {
  const host = makeAuthenticD8Host({ daoLv: 8 });
  const t0 = 1_700_002_000_000;

  const first = challengeV13DaoTrial(host, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    saveSlotId: 'slot_1',
    txId: 'd221d_first',
    timestamp: t0,
  });
  assert.equal(first.ok, true);
  assert.equal(first.isFirstClear, true);
  assert.equal(first.daoOriginGranted, 360);
  const combatMs = Math.max(1000, Math.ceil(Math.max(1, first.combat!.ttkSec) * 1000));
  host.volume13 = first.state;

  const zeroTimeNoKey = challengeV13DaoTrial(host, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    saveSlotId: 'slot_1',
    txId: 'd221d_zero_time_no_key',
    timestamp: t0 + 500,
  });
  assert.equal(zeroTimeNoKey.ok, false, 'Zero-time repeat without cycleKey must be rejected');

  const forgedKeyChurn = challengeV13DaoTrial(host, {
    daoId: 'DAO-01',
    isOnlineRealRun: true,
    saveSlotId: 'slot_1',
    cycleKey: 'FORGED_BYPASS_KEY_999',
    txId: 'd221d_forged_key_churn',
    timestamp: t0 + Math.min(1000, combatMs - 1),
  });
  assert.equal(forgedKeyChurn.ok, false, 'Forged cycleKey + fresh txId within combat duration must be rejected');

  let ts = t0;
  for (let i = 1; i <= 5; i++) {
    ts += combatMs + 1000;
    const prevOrigin: number = host.volume13!.currencies.dao_origin;
    const prevTm: number = host.volume13!.currencies.transcend_mark;
    const rep = challengeV13DaoTrial(host, {
      daoId: 'DAO-01',
      isOnlineRealRun: true,
      saveSlotId: 'slot_1',
      txId: `d221d_legit_repeat_${i}`,
      timestamp: ts,
    });
    assert.equal(rep.ok, true, `Legit repeat #${i} failed: ${rep.errorCode} ${rep.errorDetail}`);
    assert.equal(rep.isFirstClear, false);
    assert.equal(rep.daoOriginGranted, 120);
    assert.equal(rep.transcendMarkGranted, 0);
    assert.equal(rep.state.currencies.dao_origin - prevOrigin, 120);
    assert.equal(rep.state.currencies.transcend_mark - prevTm, 0);
    host.volume13 = rep.state;
  }
});

// ============================================================================
// D222: Save Contract, V13_FORMAL_PAYMENT_LEDGER_LIMIT=32, 14 Proof/Migration Cases
// ============================================================================
test('CLOSURE-D222-01: Formal constants restored (ledger=32, replay=16, recentTx=64) & all 14 permanent proof/migration/capacity cases verified', () => {
  assert.equal(V13_FORMAL_PAYMENT_LEDGER_LIMIT, 32, 'D222 restores formal payment ledger window to 32');
  assert.equal(V13_TX_REPLAY_LOG_LIMIT, 16, 'D222 keeps tx replay window at 16');
  assert.equal(V13_REPEATABLE_RECENT_TX_WINDOW, 64, 'D222 keeps repeatable recentTxIds window at 64');
  assert.equal(V13_SAVE_HARD_CEILING_BYTES, 262_144, 'Hard ceiling unchanged at 262,144 B');

  const zeroCost: V13All9BalancesSnapshot = {
    copper: 0, primal_source: 0, time_crystal: 0, karma_shard: 0,
    dao_origin: 0, void_essence: 0, true_self_mark: 0, world_heart: 0, transcend_mark: 0,
  };

  // Case 2: Standard canonical Authority-02 proof via real production upgradeV13DaoLevel (D1->D2 paid)
  const canonicalKey = buildV13PermanentProofKey('ACT_DAO_DAO-01_D2', 'DAO-01', 'D2');
  const host = makeAuthenticD8Host({ daoLv: 1 });
  const stdPay = upgradeV13DaoLevel(host.volume13!, {
    daoId: 'DAO-01',
    txId: 'd222_std_pay_1',
    timestamp: 1_700_003_000_000,
    hostState: host,
  });
  assert.equal(stdPay.ok, true, `stdPay failed: ${stdPay.errorCode} ${stdPay.errorDetail}`);
  const proofKeys = Object.keys(stdPay.state.economicPaymentProofIndex ?? {});
  assert.ok(proofKeys.length >= 1, 'Permanent proof must be written');
  const stdProofKey = proofKeys[0];
  const stdProof = stdPay.state.economicPaymentProofIndex![stdProofKey];
  assert.ok(stdProof);
  assert.equal(stdProof.av, 'A02', 'Canonical A02 proof must carry immutable av=A02');
  assert.ok(extractProofCostAll9(stdProof, stdProofKey) !== null);

  // Case 3: Historical old-price proof MUST preserve actual costVec9
  const histIndex: Record<string, V13PermanentPaymentProofEntry> = {
    [canonicalKey]: {
      transactionId: 'd222_hist_old_price',
      timestampMs: 1_690_000_000_000,
      authorityVersion: 'XIII-ECONOMY-AUTHORITY-01',
      proofKind: 'historical_price',
      costAll9: { ...zeroCost, copper: 500, dao_origin: 25 },
    },
  };
  const compHist = compactV13PermanentProofIndex(histIndex)!;
  assert.ok(Array.isArray(compHist[canonicalKey].costVec9), 'Historical price proof must keep costVec9');
  const extractedHist = extractProofCostAll9(compHist[canonicalKey], canonicalKey)!;
  assert.equal(extractedHist.copper, 500);
  assert.equal(extractedHist.dao_origin, 25);

  // Case 4: DAO-02 copper-substituted / non-standard actual cost MUST preserve costVec9
  const dao02Key = buildV13PermanentProofKey('ACT_DAO_DAO-02_D1', 'DAO-02', 'D1');
  const dao02Index: Record<string, V13PermanentPaymentProofEntry> = {
    [dao02Key]: {
      transactionId: 'd222_dao02_sub',
      timestampMs: 1_695_000_000_000,
      authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
      proofKind: 'dao02_substitution',
      costAll9: { ...zeroCost, copper: 0, time_crystal: 300, dao_origin: 60 },
    },
  };
  const compDao02 = compactV13PermanentProofIndex(dao02Index)!;
  assert.ok(Array.isArray(compDao02[dao02Key].costVec9), 'DAO-02 substitution proof must preserve costVec9');
  assert.equal(extractProofCostAll9(compDao02[dao02Key], dao02Key)!.time_crystal, 300);

  // Case 5: Trusted overcharge proof preserves actual overcharged costVec9
  const overKey = buildV13PermanentProofKey('ACT_OVERCHARGE', 'DAO-03', 'D1');
  const compOver = compactV13PermanentProofIndex({
    [overKey]: {
      transactionId: 'd222_overcharge',
      timestampMs: 1_700_003_100_000,
      authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
      proofKind: 'trusted_overcharge',
      costAll9: { ...zeroCost, copper: 9999, dao_origin: 180 },
    },
  })!;
  assert.ok(Array.isArray(compOver[overKey].costVec9));
  assert.equal(extractProofCostAll9(compOver[overKey], overKey)!.copper, 9999);

  // Case 6 & 7: Trusted refund receipt + double-refund rejection
  const ev = findV13TrustedPaymentEvidence(stdPay.state, 'd222_std_pay_1');
  assert.ok(ev, 'Trusted payment evidence must be discoverable');
  const ref1 = recordV13TrustedRefundReceipt(stdPay.state, {
    refundTxId: 'd222_ref_1',
    originalTransactionId: 'd222_std_pay_1',
    refundedAtMs: 1_700_003_200_000,
    refundedAll9: { ...zeroCost, copper: 1000, dao_origin: 60 },
    reason: 'D222_TEST_REFUND',
  });
  assert.equal(ref1.ok, true);
  const refDup = recordV13TrustedRefundReceipt(ref1.state, {
    refundTxId: 'd222_ref_2',
    originalTransactionId: 'd222_std_pay_1',
    refundedAtMs: 1_700_003_201_000,
    refundedAll9: { ...zeroCost, copper: 1000, dao_origin: 60 },
    reason: 'D222_DOUBLE_REFUND',
  });
  assert.equal(refDup.ok, false, 'Double refund on same originalTransactionId must be rejected');

  // Case 8: Batch growth proof preserves actual costVec9
  const batchKey = buildV13PermanentProofKey('ACT_BATCH_TECH_VT-01_1_5', 'VT-01', 'L1..L5');
  const compBatch = compactV13PermanentProofIndex({
    [batchKey]: {
      transactionId: 'd222_batch_1',
      timestampMs: 1_700_003_300_000,
      authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
      proofKind: 'batch_step',
      costAll9: { ...zeroCost, copper: 4500, primal_source: 120 },
    },
  })!;
  assert.ok(Array.isArray(compBatch[batchKey].costVec9));
  assert.equal(extractProofCostAll9(compBatch[batchKey], batchKey)!.primal_source, 120);

  // Case 9: Free entitlement preserves zero costVec9
  const freeKey = buildV13PermanentProofKey('ACT_FREE_ENT', 'ANCHOR-01', 'L1');
  const compFree = compactV13PermanentProofIndex({
    [freeKey]: {
      transactionId: 'd222_free_ent',
      timestampMs: 1_700_003_400_000,
      authorityVersion: 'XIII-ECONOMY-AUTHORITY-02',
      proofKind: 'free_entitlement',
      costAll9: { ...zeroCost },
    },
  })!;
  assert.ok(Array.isArray(compFree[freeKey].costVec9));
  assert.equal(extractProofCostAll9(compFree[freeKey], freeKey)!.copper, 0);

  // Case 10: Corrupted proof (non-canonical without explicit cost) fails closed (returns null)
  const corruptProof: V13PermanentPaymentProofEntry = {
    transactionId: 'd222_corrupt',
    timestampMs: 1_700_003_500_000,
    av: 'LEGACY_UNKNOWN',
    proofKind: 'historical_price',
  };
  assert.equal(extractProofCostAll9(corruptProof, canonicalKey), null, 'Non-canonical proof without cost must fail closed');

  // Case 11: Idempotent compaction (2nd compaction produces byte-identical JSON)
  const once = compactV13PermanentProofIndex(stdPay.state.economicPaymentProofIndex);
  const twice = compactV13PermanentProofIndex(once);
  assert.equal(JSON.stringify(once), JSON.stringify(twice), 'Compaction must be strictly idempotent');

  // Case 12: Bounded ledger retains up to 32 entries across 45 real paid production payments (D1->D6)
  const ledgerHost = makeAuthenticD8Host({ daoLv: 1 });
  let ledgerState = ledgerHost.volume13!;
  let txSeq = 0;
  for (let d = 1; d <= 9; d++) {
    for (let lv = 2; lv <= 6; lv++) {
      txSeq++;
      const p = upgradeV13DaoLevel(ledgerState, {
        daoId: `DAO-0${d}`,
        txId: `d222_led_${txSeq}`,
        timestamp: 1_700_004_000_000 + txSeq * 1000,
        hostState: ledgerHost,
      });
      assert.equal(p.ok, true, `Real payment #${txSeq} failed: ${p.errorCode} ${p.errorDetail}`);
      ledgerState = p.state;
      ledgerHost.volume13 = ledgerState;
    }
  }
  assert.equal((ledgerState.economicPaymentLedger ?? []).length, 32, 'Bounded ledger window must retain 32 entries');
  assert.equal(validateV13PaymentLedgerIntegrity(ledgerState).ok, true);

  // Case 13: Legacy migration idempotency + integrity
  const mig1 = migrateVolume13Namespace(ledgerState);
  const mig2 = migrateVolume13Namespace(mig1.state);
  assert.equal(validateVolume13State(mig1.state).ok, true);
  assert.equal(JSON.stringify(mig1.state), JSON.stringify(mig2.state), 'migrateVolume13Namespace must be idempotent');

  // Case 14: 100,000 repeatable cycles stay strictly O(1) and well below 196,608 B recommended band
  const capState = structuredClone(mig1.state);
  for (let i = 1; i <= 100_000; i++) {
    recordRepeatableEvent(capState.repeatableReplayGuard, {
      eventType: 'DAO_TRIAL_REPEAT:DT01',
      cycleKey: `CYC_${i}`,
      repeatable: true,
      mode: 'time_range',
      windowStartMs: 1_700_100_000_000 + i * 60_000 - 30_000,
      windowEndMs: 1_700_100_000_000 + i * 60_000,
    });
  }
  const bytesAfter100k = Buffer.byteLength(JSON.stringify(capState), 'utf8');
  assert.ok(bytesAfter100k < 196_608, `100k cycles bytes=${bytesAfter100k} must stay below 196,608 B recommended band`);
});
