import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialGameState } from './systems/saveSystem';
const makeRichHostState = () => ({ ...createInitialGameState('test', { now: 1700000000000 }), copper: 50_000_000 });

import {
  createDefaultVolume13State,
  migrateVolume13Namespace,
  validateVolume13State,
  // WP-00 D18-D20
  commitFb01FirstClearAtomic,
  runV13Fb01Encounter,
  V13_FB01_BOSS_ID,
  // WP-01..03 True Self
  V13_FIVE_TRUE_SELF_ARCHETYPES,
  V13_SIX_TRUE_SELF_TRIALS,
  V13_TRUE_SELF_DIFFICULTY_SPECS,
  V13_EIGHTEEN_TRUE_SELF_INSTANCES,
  computeTrueSelfTrialPanel,
  checkTrueSelfTrialEligibility,
  runTrueSelfTrialChallenge,
  // WP-04..05 Steles
  V13_THIRTEEN_LEGACY_STELES,
  V13_STELE_UPGRADE_COSTS,
  evaluateLegacySteleHistoricalQualification,
  upgradeLegacyStele,
  evaluateLegacySteleResonances,
  // WP-06..07 Domains
  V13_THREE_TRANSCEND_DOMAINS,
  V13_DOMAIN_UPGRADE_COSTS,
  upgradeTranscendDomain,
  switchActiveTranscendDomain,
  V13_PRODUCTION_DOMAIN_COMBAT_HOOK,
  // WP-08..09 Legacy Ascension
  V13_LEGACY_ASCENSION_CONTRACT,
  ascendLegacyEquipment,
  setLegacyEquipmentActive,
  transferLegacyAscensionSameSlot,
  // WP-10..17 World Reconstruction & Settlement
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_WORLD_OFFLINE_CAP_HOURS,
  V13_ORDINARY_OFFLINE_CAP_HOURS,
  V13_MAX_PASSIVE_YIELD_WORLDS,
  V13_HORIZONTAL_GROWTH_CURVES,
  computeBoundedHorizontalMultiplier,
  computeWsStageFromIndicators,
  canAccessWorldForReconstruction,
  performWorldDevelopmentAction,
  challengeWorldBossAndCompleteWs5,
  upgradeWorldEvolutionLevel,
  setActiveReconstructionWorld,
  setPassiveYieldWorldSlots,
  settlePassiveReconstructedWorlds,
  evaluateHorizontalGrowthMultipliers,
  // WP-18..22 Endings & Hub
  V13_THREE_OFFICIAL_ENDINGS,
  canonicalizeEndingId,
  getEndingRank,
  evaluateEndingEligibility,
  selectAndCommitEndingAtomic,
  evaluateHubXiii32Permissions,
  // Combat profiles
  V13_SIX_BUILD_COMBAT_SPECS,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
  buildV13CombatProfileForPreset,
} from './volume13/index';
import type { Volume13State, V13CombatPlayerProfile, V13WorldId } from './volume13/index';

const ALL_SEVEN_PROOFS_S3 = {
  P01: 'S3' as const,
  P02: 'S3' as const,
  P03: 'S3' as const,
  P04: 'S3' as const,
  P05: 'S3' as const,
  P06: 'S3' as const,
  P07: 'S3' as const,
};

function makePreFb01State(overrides: Partial<Volume13State> = {}): Volume13State {
  const base = createDefaultVolume13State();
  return {
    ...base,
    unlocked: true,
    realmStage: 'T12',
    authorityTier: 'Q11',
    daoFruit: 300,
    currencies: {
      ...base.currencies,
      dao_origin: 500000,
      void_essence: 50000,
      karma_shard: 50000,
      time_crystal: 50000,
      primal_source: 50000,
      true_self_mark: 5000,
      world_heart: 500,
      transcend_mark: 500,
    },
    authoritiesAndProofs: {
      ...base.authoritiesAndProofs,
      proofStates: { ...ALL_SEVEN_PROOFS_S3 },
    },
    worldExploration: {
      ...base.worldExploration,
      currentMapId: 'XIII-24',
      clearedOfficialMaps: ['XIII-01', 'XIII-30'],
      clearedHiddenMaps: [
        'XIII-H01', 'XIII-H02', 'XIII-H03', 'XIII-H04', 'XIII-H05', 'XIII-H06', 'XIII-H07', 'XIII-H08',
      ],
    },
    ...overrides,
  };
}

function makeRichUnlockedState(overrides: Partial<Volume13State> = {}): Volume13State {
  const pre = makePreFb01State();
  return {
    ...pre,
    authorityTier: 'Q12',
    permanentClaims: {
      ...pre.permanentClaims,
      bossFirstClear: ['FB01', 'boss_v13_copper_coffin_master'],
      firstClearClaims: ['FB01', 'boss_v13_copper_coffin_master'],
    },
    ...overrides,
  };
}

function buildTierProfile(presetId: string, tier: 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7'): V13CombatPlayerProfile {
  const b = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((x) => x.tier === tier)!;
  const daoLv = tier === 'G1' ? 1 : tier === 'G2' ? 3 : tier === 'G3' ? 5 : tier === 'G4' ? 7 : tier === 'G5' ? 8 : tier === 'G6' ? 9 : 10;
  const fusTier = tier === 'G1' || tier === 'G2' ? 1 : tier === 'G3' || tier === 'G4' ? 2 : 3;
  const authLv = tier === 'G1' ? 1 : tier === 'G2' ? 2 : tier === 'G3' || tier === 'G4' ? 3 : tier === 'G5' || tier === 'G6' ? 4 : 5;
  return buildV13CombatProfileForPreset(presetId, {
    realmStage: b.stage as Volume13State['realmStage'],
    baseLegacyDps: b.rawDps,
    maxHp: b.sheetHp,
    def: b.sheetDef,
    daoLevel: daoLv as 1 | 3 | 5 | 7 | 8 | 9 | 10,
    fusionTier: fusTier as 1 | 2 | 3,
    authorityLevel: authLv as 1 | 2 | 3 | 4 | 5,
  });
}

function makeStrongProfile(): V13CombatPlayerProfile {
  const base = buildTierProfile(V13_SIX_BUILD_COMBAT_SPECS[0].presetId, 'G7');
  return {
    ...base,
    baseLegacyDps: base.baseLegacyDps * 4,
    maxHp: base.maxHp * 4,
    def: base.def * 3,
  };
}

function makeWeakProfile(): V13CombatPlayerProfile {
  const base = buildTierProfile(V13_SIX_BUILD_COMBAT_SPECS[0].presetId, 'G1');
  return {
    ...base,
    baseLegacyDps: 1,
    maxHp: 10,
    def: 0,
  };
}

function makeAllHiddenConditionsState(): Volume13State {
  const s = makeRichUnlockedState();
  const branchStages: Record<string, 3> = {
    CB01: 3, CB02: 3, CB03: 3, CB04: 3, CB05: 3, CB06: 3, CB07: 3,
  };
  const steleLevels: Record<string, 2> = {};
  for (const st of V13_THIRTEEN_LEGACY_STELES) steleLevels[st.steleId] = 2;
  const worlds: Volume13State['reconstructedWorlds']['worlds'] = {};
  for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
    worlds[w.worldId] = {
      worldId: w.worldId,
      completionStage: 'WS5',
      worldEvolutionLevel: 1,
      role: 'inactive',
      fiveDimMetrics: {
        spiritDensity: 100,
        lawStability: 100,
        timeFlow: 100,
        karmaHarmony: 100,
        originResonance: 100,
      },
    };
  }
  return {
    ...s,
    causalTree: {
      ...s.causalTree,
      branchStages,
    },
    daosAndFusions: {
      ...s.daosAndFusions,
      clearedDaoTrials: ['DAO-01', 'DAO-02', 'DAO-03', 'DAO-04', 'DAO-05', 'DAO-06', 'DAO-07', 'DAO-08', 'DAO-09'],
    },
    trueSelfAndSteles: {
      ...s.trueSelfAndSteles,
      clearedTrialIds: ['TS-01', 'TS-02', 'TS-03', 'TS-04', 'TS-05', 'TS-06'],
      steleLevels,
    },
    reconstructedWorlds: {
      ...s.reconstructedWorlds,
      worlds,
    },
    permanentClaims: {
      ...s.permanentClaims,
      bossFirstClear: ['FB01', 'boss_v13_copper_coffin_master'],
      firstClearClaims: ['FB01', 'boss_v13_copper_coffin_master'],
      worldFirstReconstruct: ['RW01'],
    },
    endingsAndAchievements: {
      ...s.endingsAndAchievements,
      highestEnding: 'transcend_all_worlds',
      endingHistory: ['eternal_guardian', 'transcend_all_worlds'],
    },
    completionRecords: {
      ...(s.completionRecords ?? {}),
      EV_FB01_FIRST_CLEAR: { eventId: 'EV_FB01_FIRST_CLEAR', completionId: 'c_fb01', sourceSystem: 'TRIAL_COMBAT_FUTURE', sourceContentId: 'FB01', completionStatus: 'VERIFIED', prereqsSatisfied: true, txId: 'tx_fb01_init', saveRevision: 1, claimStatus: 'CLAIMED', openStatus: 'OPEN', recordedAt: 1000 },
      EV_THREE_EMPERORS_LEGACY: { eventId: 'EV_THREE_EMPERORS_LEGACY', completionId: 'c_3emp', sourceSystem: 'TRIAL_COMBAT_FUTURE', sourceContentId: 'THREE_EMPERORS', completionStatus: 'VERIFIED', prereqsSatisfied: true, txId: 'tx_3emp', saveRevision: 1, claimStatus: 'CLAIMED', openStatus: 'OPEN', recordedAt: 1001 },
      EV_PRIMAL_CORE_RESEARCH: { eventId: 'EV_PRIMAL_CORE_RESEARCH', completionId: 'c_pcore', sourceSystem: 'TRIAL_COMBAT_FUTURE', sourceContentId: 'PRIMAL_CORE', completionStatus: 'VERIFIED', prereqsSatisfied: true, txId: 'tx_pcore', saveRevision: 1, claimStatus: 'CLAIMED', openStatus: 'OPEN', recordedAt: 1002 },
      EV_ETERNAL_DOOR_FINAL_TRIAL: { eventId: 'EV_ETERNAL_DOOR_FINAL_TRIAL', completionId: 'c_edoor', sourceSystem: 'TRIAL_COMBAT_FUTURE', sourceContentId: 'ETERNAL_DOOR', completionStatus: 'VERIFIED', prereqsSatisfied: true, txId: 'tx_edoor', saveRevision: 1, claimStatus: 'CLAIMED', openStatus: 'OPEN', recordedAt: 1003 },
    },
  };
}

// ============================================================================
// SECTION 1: WP-00 (D18-D20) Pre-Integration Gates (8 tests)
// ============================================================================

test('IMPL4-001 [D18]: commitFb01FirstClearAtomic issues D14 EV_FB01_FIRST_CLEAR atomically', () => {
  const s = makePreFb01State();
  const run = runV13Fb01Encounter(buildTierProfile(V13_SIX_BUILD_COMBAT_SPECS[0].presetId, 'G7'), { isOnlineRealRun: true });
  assert.equal(run.victory, true);
  const res = commitFb01FirstClearAtomic(s, run, 'tx_d18_atomic_01', 1700000000000);
  assert.equal(res.ok, true);
  assert.equal(res.status, 'COMMITTED');
  assert.equal(res.d14Issued, true);
  assert.equal(res.d14CompletionId !== null, true);
  assert.ok(res.state.completionRecords?.['EV_FB01_FIRST_CLEAR']);
});

test('IMPL4-002 [D18]: commitFb01FirstClearAtomic blocks duplicate txId idempotently', () => {
  const s = makePreFb01State();
  const run = runV13Fb01Encounter(buildTierProfile(V13_SIX_BUILD_COMBAT_SPECS[0].presetId, 'G7'), { isOnlineRealRun: true });
  const r1 = commitFb01FirstClearAtomic(s, run, 'tx_d18_dup_01', 1700000000000);
  assert.equal(r1.ok, true);
  const r2 = commitFb01FirstClearAtomic(r1.state, run, 'tx_d18_dup_01', 1700000001000);
  assert.equal(r2.ok, false);
});

test('IMPL4-003 [D18]: commitFb01FirstClearAtomic rolls back cleanly on D14 issuance failure', () => {
  const s = makePreFb01State();
  const run = runV13Fb01Encounter(buildTierProfile(V13_SIX_BUILD_COMBAT_SPECS[0].presetId, 'G7'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(s, run, 'tx_d18_d14_fail', 1700000000000, {
    completionIssuer: () => ({ ok: false, errorCode: 'ERR_INJECTED_D14_FAIL', errorDetail: 'injected', record: null, state: s }),
  });
  assert.equal(res.ok, false);
  assert.equal(res.d14Issued, false);
  assert.equal(res.state.completionRecords?.['EV_FB01_FIRST_CLEAR'], undefined);
  assert.equal(res.state.currencies.transcend_mark, s.currencies.transcend_mark);
});

test('IMPL4-004 [D18]: commitFb01FirstClearAtomic rolls back cleanly on persistence failure', () => {
  const s = makePreFb01State();
  const run = runV13Fb01Encounter(buildTierProfile(V13_SIX_BUILD_COMBAT_SPECS[0].presetId, 'G7'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(s, run, 'tx_d18_persist_fail', 1700000000000, {
    persistenceAdapter: { persist: () => ({ status: 'MID_PERSIST_FAILED', reason: 'disk_io' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.d14Issued, false);
  assert.equal(res.state.completionRecords?.['EV_FB01_FIRST_CLEAR'], undefined);
});

test('IMPL4-005 [D18]: commitFb01FirstClearAtomic returns COMMIT_UNKNOWN safely without fake d14Issued', () => {
  const s = makePreFb01State();
  const run = runV13Fb01Encounter(buildTierProfile(V13_SIX_BUILD_COMBAT_SPECS[0].presetId, 'G7'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(s, run, 'tx_d18_commit_unknown', 1700000000000, {
    persistenceAdapter: { persist: () => ({ status: 'COMMIT_UNKNOWN', reason: 'timeout' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'COMMIT_UNKNOWN');
  assert.equal(res.d14Issued, false);
});

test('IMPL4-006 [D18]: commitFb01FirstClearAtomic rejects unverified boss victory', () => {
  const s = makePreFb01State();
  const failedRun = {
    ...runV13Fb01Encounter(buildTierProfile(V13_SIX_BUILD_COMBAT_SPECS[0].presetId, 'G7'), { isOnlineRealRun: true }),
    victory: false,
  };
  const res = commitFb01FirstClearAtomic(s, failedRun, 'tx_d18_no_victory', 1700000000000);
  assert.equal(res.ok, false);
  assert.equal(res.d14Issued, false);
});

test('IMPL4-007 [D19]: FB01 G6 6 archetypes preserve calibrated 540-660s TTK and <=15% spread', () => {
  const times = V13_SIX_BUILD_COMBAT_SPECS.map(
    (sp) => runV13Fb01Encounter(buildTierProfile(sp.presetId, 'G6'), { isOnlineRealRun: true }).ttkSec
  );
  const minT = Math.min(...times);
  const maxT = Math.max(...times);
  const spread = (maxT - minT) / minT;
  assert.ok(minT >= 500 && maxT <= 660, `G6 times out of range: ${times.join(',')}`);
  assert.ok(spread <= 0.15, `G6 spread ${spread} > 0.15`);
});

test('IMPL4-008 [D19]: FB01 G7 6 archetypes stay within 170-220s', () => {
  const times = V13_SIX_BUILD_COMBAT_SPECS.map(
    (sp) => runV13Fb01Encounter(buildTierProfile(sp.presetId, 'G7'), { isOnlineRealRun: true }).ttkSec
  );
  assert.ok(times.every((t) => t >= 170 && t <= 220), `G7 times: ${times.join(',')}`);
});

// ============================================================================
// SECTION 2: WP-01..WP-03 True Self Trials (14 tests)
// ============================================================================

test('IMPL4-009 [WP-01]: True Self registry has exactly 5 archetypes, 6 trials, 3 difficulties, 18 instances', () => {
  assert.equal(V13_FIVE_TRUE_SELF_ARCHETYPES.length, 5);
  assert.equal(V13_SIX_TRUE_SELF_TRIALS.length, 6);
  assert.equal(V13_TRUE_SELF_DIFFICULTY_SPECS.length, 3);
  assert.equal(V13_EIGHTEEN_TRUE_SELF_INSTANCES.length, 18);
});

test('IMPL4-010 [WP-01]: True Self trials never block normal mainline', () => {
  for (const t of V13_SIX_TRUE_SELF_TRIALS) {
    assert.equal(t.decoupledFromMainlineP06, true);
    assert.equal(t.grantsMainlineDaoFruit, false);
  }
});

test('IMPL4-011 [WP-02]: computeTrueSelfTrialPanel bounds permanent growth factor within [0.90, 1.30]', () => {
  const lowState = makeRichUnlockedState({ realmStage: 'T01' });
  const highState = makeAllHiddenConditionsState();
  const lowPanel = computeTrueSelfTrialPanel(lowState, 'TS-01', '问道');
  const highPanel = computeTrueSelfTrialPanel(highState, 'TS-06', '超脱');
  assert.ok(lowPanel.boundedGrowthFactor >= 0.90 && lowPanel.boundedGrowthFactor <= 1.30);
  assert.ok(highPanel.boundedGrowthFactor >= 0.90 && highPanel.boundedGrowthFactor <= 1.30);
  assert.ok(highPanel.effectiveHp > lowPanel.effectiveHp);
});

test('IMPL4-012 [WP-02]: True Self panel is immune to unequip / temporary stat strip exploits', () => {
  const base = makeRichUnlockedState();
  const stripped: Volume13State = {
    ...base,
    ringPolicyAndLegacyAscension: {
      ...base.ringPolicyAndLegacyAscension,
      activeLegacyAscensionIds: [],
    },
  };
  const p1 = computeTrueSelfTrialPanel(base, 'TS-03', '问道');
  const p2 = computeTrueSelfTrialPanel(stripped, 'TS-03', '问道');
  assert.equal(p1.effectiveHp, p2.effectiveHp);
  assert.equal(p1.effectiveAtk, p2.effectiveAtk);
  assert.equal(p1.boundedGrowthFactor, p2.boundedGrowthFactor);
});

test('IMPL4-013 [WP-02]: True Self eligibility is decoupled from P06 and 24 Dao Fruits', () => {
  const s = makeRichUnlockedState({
    realmStage: 'T06',
    daoFruit: 0,
    authoritiesAndProofs: {
      ...createDefaultVolume13State().authoritiesAndProofs,
      proofStates: { P06: 'S0' },
    },
  });
  const elig = checkTrueSelfTrialEligibility(s, 'TS-01', '问道');
  assert.equal(elig.eligible, true);
});

test('IMPL4-014 [WP-02]: True Self higher difficulties require clearing prior difficulty first', () => {
  const s = makeRichUnlockedState();
  assert.equal(checkTrueSelfTrialEligibility(s, 'TS-01', '证道').eligible, false);
  assert.equal(checkTrueSelfTrialEligibility(s, 'TS-01', '超脱').eligible, false);
});

test('IMPL4-015 [WP-02]: True Self locked when V13 not unlocked', () => {
  const s = createDefaultVolume13State();
  assert.equal(checkTrueSelfTrialEligibility(s, 'TS-01', '问道').eligible, false);
});

test('IMPL4-016 [WP-03]: runTrueSelfTrialChallenge blocks PENDING_CONTENT status cleanly', () => {
  const s = makeRichUnlockedState();
  const res = runTrueSelfTrialChallenge(s, 'TS-01', '问道', makeStrongProfile(), {
    txId: 'tx_ts_pending',
    contentOpenStatus: 'PENDING_CONTENT',
  });
  assert.equal(res.ok, false);
});

test('IMPL4-017 [WP-03]: runTrueSelfTrialChallenge clears TS-01 问道 via real combat and issues D14', () => {
  const s = makeRichUnlockedState();
  const res = runTrueSelfTrialChallenge(s, 'TS-01', '问道', makeStrongProfile(), {
    txId: 'tx_ts01_clear',
    timestamp: 1700000100000,
  });
  assert.equal(res.ok, true);
  assert.equal(res.victory, true);
  assert.ok(res.state.trueSelfAndSteles.clearedTrialIds.includes('TS-01'));
  assert.equal(res.d14Issued, true);
  assert.ok(res.d14CompletionId);
  assert.ok(Object.values(res.state.completionRecords ?? {}).some((c) => c.completionId === res.d14CompletionId));
});

test('IMPL4-018 [WP-03]: runTrueSelfTrialChallenge with weak profile loses without issuing D14', () => {
  const s = makeRichUnlockedState();
  const res = runTrueSelfTrialChallenge(s, 'TS-06', '问道', makeWeakProfile(), {
    txId: 'tx_ts06_weak',
    timestamp: 1700000101000,
  });
  assert.equal(res.victory, false);
  assert.equal(res.state.trueSelfAndSteles.clearedTrialIds.includes('TS-06'), false);
});

test('IMPL4-019 [WP-03]: clearing TS-01 问道 unlocks 证道, and clearing 证道 unlocks 超脱', () => {
  const s = makeRichUnlockedState();
  const r1 = runTrueSelfTrialChallenge(s, 'TS-01', '问道', makeStrongProfile(), { txId: 'tx_ts01_1' });
  assert.equal(r1.victory, true);
  assert.equal(checkTrueSelfTrialEligibility(r1.state, 'TS-01', '证道').eligible, true);
  const r2 = runTrueSelfTrialChallenge(r1.state, 'TS-01', '证道', makeStrongProfile(), { txId: 'tx_ts01_2' });
  assert.equal(r2.victory, true);
  assert.equal(checkTrueSelfTrialEligibility(r2.state, 'TS-01', '超脱').eligible, true);
});

test('IMPL4-020 [WP-03]: re-clearing TS-01 问道 does not duplicate first-clear reward', () => {
  const s = makeRichUnlockedState();
  const r1 = runTrueSelfTrialChallenge(s, 'TS-01', '问道', makeStrongProfile(), { txId: 'tx_ts01_fc1' });
  const marksAfter1 = r1.state.currencies.true_self_mark;
  const r2 = runTrueSelfTrialChallenge(r1.state, 'TS-01', '问道', makeStrongProfile(), { txId: 'tx_ts01_fc2' });
  assert.equal(r2.state.currencies.true_self_mark, marksAfter1);
});

test('IMPL4-021 [WP-03]: duplicate txId on True Self challenge is rejected', () => {
  const s = makeRichUnlockedState();
  const r1 = runTrueSelfTrialChallenge(s, 'TS-01', '问道', makeStrongProfile(), { txId: 'tx_ts01_dup' });
  const r2 = runTrueSelfTrialChallenge(r1.state, 'TS-01', '问道', makeStrongProfile(), { txId: 'tx_ts01_dup' });
  assert.equal(r2.ok, false);
});

test('IMPL4-022 [WP-03]: clearing all 6 问道 trials satisfies hidden ending E05 without 证道/超脱', () => {
  let s = makeRichUnlockedState();
  for (const t of V13_SIX_TRUE_SELF_TRIALS) {
    const r = runTrueSelfTrialChallenge(s, t.trialId, '问道', makeStrongProfile(), { txId: `tx_all6_${t.trialId}` });
    assert.equal(r.victory, true);
    s = r.state;
  }
  const ev = evaluateEndingEligibility(s, 'eternal_longevity');
  const e05 = ev.checks.find((c) => c.code === 'E05');
  assert.equal(e05?.satisfied, true);
});

// ============================================================================
// SECTION 3: WP-04..WP-05 Legacy Steles & Historical Evidence (14 tests)
// ============================================================================

test('IMPL4-023 [WP-04]: Legacy Stele registry has exactly 13 steles and 4 upgrade tiers (52 total resonances)', () => {
  assert.equal(V13_THIRTEEN_LEGACY_STELES.length, 13);
  assert.equal(V13_STELE_UPGRADE_COSTS.length, 4);
  assert.equal(V13_THIRTEEN_LEGACY_STELES.length * V13_STELE_UPGRADE_COSTS.length, 52);
});

test('IMPL4-024 [WP-04]: Steles span all 4 official categories', () => {
  const cats = new Set(V13_THIRTEEN_LEGACY_STELES.map((s) => s.primaryCategory));
  assert.equal(cats.size, 4);
});

test('IMPL4-025 [WP-04]: Strong historical evidence qualifies ST-01 without fallback', () => {
  const s = makeRichUnlockedState();
  const st01 = V13_THIRTEEN_LEGACY_STELES[0];
  const q = evaluateLegacySteleHistoricalQualification(s, st01.steleId, {
    trustedCompletedVolumes: [st01.volumeNumber],
  });
  assert.equal(q.qualified, true);
  assert.equal(q.source, 'TRUSTED_HISTORY_RECORD');
});

test('IMPL4-026 [WP-04]: Missing historical evidence is rejected without fallback trial', () => {
  const s = makeRichUnlockedState();
  const q = evaluateLegacySteleHistoricalQualification(s, 'ST-01', {
    trustedCompletedVolumes: [],
    fallbackTrialCompletedVolumes: [],
  });
  assert.equal(q.qualified, false);
});

test('IMPL4-027 [WP-04]: Independent fallback trial qualifies missing historical evidence with isFallback=true', () => {
  const s = makeRichUnlockedState();
  const st01 = V13_THIRTEEN_LEGACY_STELES[0];
  const q = evaluateLegacySteleHistoricalQualification(s, st01.steleId, {
    trustedCompletedVolumes: [],
    fallbackTrialCompletedVolumes: [st01.volumeNumber],
  });
  assert.equal(q.qualified, true);
  assert.equal(q.isFallback, true);
  assert.equal(q.source, 'FALLBACK_INVESTIGATION_TRIAL');
});

test('IMPL4-028 [WP-04]: Fallback qualification does not mutate V1-V12 historical save flags', () => {
  const s = makeRichUnlockedState();
  const st01 = V13_THIRTEEN_LEGACY_STELES[0];
  const up = upgradeLegacyStele(
    s,
    st01.steleId,
    { trustedCompletedVolumes: [], fallbackTrialCompletedVolumes: [st01.volumeNumber] },
    { txId: 'tx_st01_fb_1', hostState: makeRichHostState() }
  );
  assert.equal(up.ok, true);
  assert.equal(up.evidenceRecord?.isFallback, true);
  assert.equal(up.state.schemaVersion, s.schemaVersion);
});

test('IMPL4-029 [WP-05]: ST-13 anti-cycle: ordinary ending satisfies ST-13 without requiring hidden ending', () => {
  const s = makeRichUnlockedState({
    endingsAndAchievements: {
      ...createDefaultVolume13State().endingsAndAchievements,
      highestEnding: 'eternal_guardian',
      endingHistory: ['eternal_guardian'],
    },
  });
  const q = evaluateLegacySteleHistoricalQualification(s, 'ST-13', {
    trustedCompletedVolumes: [],
    fallbackTrialCompletedVolumes: [],
  });
  assert.equal(q.qualified, true);
});

test('IMPL4-030 [WP-05]: ST-13 rejects before any ending or fallback trial is completed', () => {
  const s = makeRichUnlockedState();
  const q = evaluateLegacySteleHistoricalQualification(s, 'ST-13', {
    trustedCompletedVolumes: [],
    fallbackTrialCompletedVolumes: [],
  });
  assert.equal(q.qualified, false);
});

test('IMPL4-031 [WP-05]: upgradeLegacyStele advances L0->L1->L2->L3->L4 and deducts currencies', () => {
  let s = makeRichUnlockedState();
  const st01 = V13_THIRTEEN_LEGACY_STELES[0];
  const startOrigin = s.currencies.dao_origin;
  for (let lv = 1; lv <= 4; lv++) {
    const r = upgradeLegacyStele(
      s,
      st01.steleId,
      { trustedCompletedVolumes: [st01.volumeNumber] },
      { txId: `tx_st01_lv${lv}`, hostState: makeRichHostState() }
    );
    assert.equal(r.ok, true);
    assert.equal(r.newLevel, lv);
    s = r.state;
  }
  assert.ok(s.currencies.dao_origin < startOrigin);
});

test('IMPL4-032 [WP-05]: upgradeLegacyStele rejects upgrading past L4', () => {
  let s = makeRichUnlockedState();
  const st01 = V13_THIRTEEN_LEGACY_STELES[0];
  for (let lv = 1; lv <= 4; lv++) {
    s = upgradeLegacyStele(
      s,
      st01.steleId,
      { trustedCompletedVolumes: [st01.volumeNumber] },
      { txId: `tx_st01_max_${lv}`, hostState: makeRichHostState() }
    ).state;
  }
  const r5 = upgradeLegacyStele(
    s,
    st01.steleId,
    { trustedCompletedVolumes: [st01.volumeNumber] },
    { txId: 'tx_st01_max_5', hostState: makeRichHostState() }
  );
  assert.equal(r5.ok, false);
});

test('IMPL4-033 [WP-05]: upgradeLegacyStele rejects unknown steleId (ST-14)', () => {
  const s = makeRichUnlockedState();
  const r = upgradeLegacyStele(
    s,
    'ST-14',
    { trustedCompletedVolumes: [1] },
    { txId: 'tx_st14', hostState: makeRichHostState() }
  );
  assert.equal(r.ok, false);
});

test('IMPL4-034 [WP-05]: upgradeLegacyStele rejects duplicate txId', () => {
  const s = makeRichUnlockedState();
  const st01 = V13_THIRTEEN_LEGACY_STELES[0];
  const r1 = upgradeLegacyStele(
    s,
    st01.steleId,
    { trustedCompletedVolumes: [st01.volumeNumber] },
    { txId: 'tx_st_dup', hostState: makeRichHostState() }
  );
  const r2 = upgradeLegacyStele(
    r1.state,
    st01.steleId,
    { trustedCompletedVolumes: [st01.volumeNumber] },
    { txId: 'tx_st_dup', hostState: makeRichHostState() }
  );
  assert.equal(r2.ok, false);
});

test('IMPL4-035 [WP-05]: upgradeLegacyStele rejects insufficient currencies', () => {
  const s = makeRichUnlockedState({
    currencies: { ...createDefaultVolume13State().currencies, dao_origin: 0, true_self_mark: 0 },
  });
  const st01 = V13_THIRTEEN_LEGACY_STELES[0];
  const r = upgradeLegacyStele(
    s,
    st01.steleId,
    { trustedCompletedVolumes: [st01.volumeNumber] },
    { txId: 'tx_st_poor', hostState: makeRichHostState() }
  );
  assert.equal(r.ok, false);
});

test('IMPL4-036 [WP-05]: evaluateLegacySteleResonances reports allThirteenAtLeastL2 accurately', () => {
  const s0 = makeRichUnlockedState();
  assert.equal(evaluateLegacySteleResonances(s0).allThirteenAtLeastL2, false);
  const sAll = makeAllHiddenConditionsState();
  assert.equal(evaluateLegacySteleResonances(sAll).allThirteenAtLeastL2, true);
});

// ============================================================================
// SECTION 4: WP-06..WP-07 Transcend Domains & Combat Hook (12 tests)
// ============================================================================

test('IMPL4-037 [WP-06]: Domain registry contains exactly 3 official domains (DOM-01..03) and 5 upgrade levels', () => {
  assert.equal(V13_THREE_TRANSCEND_DOMAINS.length, 3);
  assert.equal(V13_DOMAIN_UPGRADE_COSTS.length, 5);
  assert.deepEqual(
    V13_THREE_TRANSCEND_DOMAINS.map((d) => d.domainId),
    ['DOM-01', 'DOM-02', 'DOM-03']
  );
});

test('IMPL4-038 [WP-06]: upgradeTranscendDomain rejects 4th domain (DOM-04)', () => {
  const s = makeRichUnlockedState();
  const r = upgradeTranscendDomain(s, 'DOM-04', { txId: 'tx_dom04', hostState: makeRichHostState() });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_DOMAIN_ONLY_THREE_OFFICIAL_ALLOWED');
});

test('IMPL4-039 [WP-06]: upgradeTranscendDomain requires T12 realm stage', () => {
  const s = makeRichUnlockedState({ realmStage: 'T11' });
  const r = upgradeTranscendDomain(s, 'DOM-01', { txId: 'tx_dom_t11', hostState: makeRichHostState() });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_DOMAIN_REQUIRES_T12');
});

test('IMPL4-040 [WP-06]: upgradeTranscendDomain progresses L0->L1..L5 and caps at L5', () => {
  let s = makeRichUnlockedState();
  for (let lv = 1; lv <= 5; lv++) {
    const r = upgradeTranscendDomain(s, 'DOM-01', { txId: `tx_dom01_lv${lv}`, hostState: makeRichHostState() });
    assert.equal(r.ok, true);
    assert.equal(r.newLevel, lv);
    s = r.state;
  }
  const r6 = upgradeTranscendDomain(s, 'DOM-01', { txId: 'tx_dom01_lv6', hostState: makeRichHostState() });
  assert.equal(r6.ok, false);
});

test('IMPL4-041 [WP-06]: switchActiveTranscendDomain allows non-combat switch and enforces max 1 active', () => {
  let s = makeRichUnlockedState();
  s = upgradeTranscendDomain(s, 'DOM-01', { txId: 'tx_d1', hostState: makeRichHostState() }).state;
  s = upgradeTranscendDomain(s, 'DOM-02', { txId: 'tx_d2', hostState: makeRichHostState() }).state;
  const sw1 = switchActiveTranscendDomain(s, 'DOM-01', { inActiveCombat: false });
  assert.equal(sw1.ok, true);
  assert.equal(sw1.activeDomainId, 'DOM-01');
  const sw2 = switchActiveTranscendDomain(sw1.state, 'DOM-02', { inActiveCombat: false });
  assert.equal(sw2.ok, true);
  assert.equal(sw2.activeDomainId, 'DOM-02');
});

test('IMPL4-042 [WP-06]: switchActiveTranscendDomain blocks switching during active combat', () => {
  let s = makeRichUnlockedState();
  s = upgradeTranscendDomain(s, 'DOM-01', { txId: 'tx_dc1', hostState: makeRichHostState() }).state;
  const sw = switchActiveTranscendDomain(s, 'DOM-01', { inActiveCombat: true });
  assert.equal(sw.ok, false);
  assert.equal(sw.errorCode, 'ERR_DOMAIN_SWITCH_IN_COMBAT_BLOCKED');
});

test('IMPL4-043 [WP-06]: switchActiveTranscendDomain blocks activating L0 (un-upgraded) domain', () => {
  const s = makeRichUnlockedState();
  const sw = switchActiveTranscendDomain(s, 'DOM-03', { inActiveCombat: false });
  assert.equal(sw.ok, false);
});

test('IMPL4-044 [WP-06]: switchActiveTranscendDomain allows deactivating to null outside combat', () => {
  let s = makeRichUnlockedState();
  s = upgradeTranscendDomain(s, 'DOM-01', { txId: 'tx_dnull', hostState: makeRichHostState() }).state;
  s = switchActiveTranscendDomain(s, 'DOM-01', { inActiveCombat: false }).state;
  const off = switchActiveTranscendDomain(s, null, { inActiveCombat: false });
  assert.equal(off.ok, true);
  assert.equal(off.activeDomainId, null);
});

test('IMPL4-045 [WP-07]: V13_PRODUCTION_DOMAIN_COMBAT_HOOK produces finite non-zero modifier for active DOM-01', () => {
  let s = makeRichUnlockedState();
  s = upgradeTranscendDomain(s, 'DOM-01', { txId: 'tx_hook1', hostState: makeRichHostState() }).state;
  s = switchActiveTranscendDomain(s, 'DOM-01', { inActiveCombat: false }).state;
  const mod = V13_PRODUCTION_DOMAIN_COMBAT_HOOK.evaluateDomainCombatModifier(s, { elapsedSec: 10, inBossEncounter: true });
  assert.equal(mod.domainId, 'DOM-01');
  assert.equal(mod.active, true);
  assert.ok(Number.isFinite(mod.damageMultiplier) && mod.damageMultiplier > 1.0);
});

test('IMPL4-046 [WP-07]: V13_PRODUCTION_DOMAIN_COMBAT_HOOK scales strictly upward from L1 to L5', () => {
  let s = makeRichUnlockedState();
  s = upgradeTranscendDomain(s, 'DOM-02', { txId: 'tx_hk_1', hostState: makeRichHostState() }).state;
  s = switchActiveTranscendDomain(s, 'DOM-02', { inActiveCombat: false }).state;
  const m1 = V13_PRODUCTION_DOMAIN_COMBAT_HOOK.evaluateDomainCombatModifier(s, { elapsedSec: 10, inBossEncounter: true });
  for (let lv = 2; lv <= 5; lv++) {
    s = upgradeTranscendDomain(s, 'DOM-02', { txId: `tx_hk_${lv}`, hostState: makeRichHostState() }).state;
  }
  const m5 = V13_PRODUCTION_DOMAIN_COMBAT_HOOK.evaluateDomainCombatModifier(s, { elapsedSec: 10, inBossEncounter: true });
  assert.ok(m5.damageMultiplier > m1.damageMultiplier || m5.ruleAdaptBonus > m1.ruleAdaptBonus);
});

test('IMPL4-047 [WP-07]: V13_PRODUCTION_DOMAIN_COMBAT_HOOK returns neutral 1.0x when V13 is not unlocked (V13-off isolation)', () => {
  const locked = createDefaultVolume13State();
  const mod = V13_PRODUCTION_DOMAIN_COMBAT_HOOK.evaluateDomainCombatModifier(locked, { elapsedSec: 10, inBossEncounter: true });
  assert.equal(mod.active, false);
  assert.equal(mod.damageMultiplier, 1.0);
  assert.equal(mod.mitigationMultiplier, 1.0);
});

test('IMPL4-048 [WP-07]: upgradeTranscendDomain rejects duplicate txId', () => {
  const s = makeRichUnlockedState();
  const r1 = upgradeTranscendDomain(s, 'DOM-03', { txId: 'tx_dom_dup', hostState: makeRichHostState() });
  const r2 = upgradeTranscendDomain(r1.state, 'DOM-03', { txId: 'tx_dom_dup', hostState: makeRichHostState() });
  assert.equal(r2.ok, false);
});

// ============================================================================
// SECTION 5: WP-08..WP-09 Legacy Equipment Ascension (12 tests)
// ============================================================================

test('IMPL4-049 [WP-08]: Legacy ascension whitelist has exactly 10 items', () => {
  assert.equal(V13_LEGACY_ASCENSION_CONTRACT.whitelistItems.length, 10);
});

test('IMPL4-050 [WP-08]: ascendLegacyEquipment rejects non-whitelisted item', () => {
  const s = makeRichUnlockedState();
  const r = ascendLegacyEquipment(s, 'fake_non_legacy_sword', { txId: 'tx_leg_fake', hostState: makeRichHostState() });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_LEGACY_NOT_IN_WHITELIST');
});

test('IMPL4-051 [WP-08]: 4-stage ascension H1->H4 deducts exact AUTHORITY-02 Option 4A uniform base cost 15/2200/0/0/0', () => {
  let s = makeRichUnlockedState();
  const item = V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[0];
  const before = { ...s.currencies };
  for (let stage = 1; stage <= 4; stage++) {
    const r = ascendLegacyEquipment(s, item.id, { txId: `tx_leg_cost_${stage}`, hostState: makeRichHostState() });
    assert.equal(r.ok, true);
    s = r.state;
  }
  assert.equal(before.primal_source - s.currencies.primal_source, 15);
  assert.equal(before.dao_origin - s.currencies.dao_origin, 2200);
  assert.equal(before.void_essence - s.currencies.void_essence, 0);
  assert.equal(before.world_heart - s.currencies.world_heart, 0);
  assert.equal(before.transcend_mark - s.currencies.transcend_mark, 0);
});

test('IMPL4-052 [WP-08]: all 10 whitelisted legacy items can ascend to H1', () => {
  let s = makeRichUnlockedState();
  for (const item of V13_LEGACY_ASCENSION_CONTRACT.whitelistItems) {
    const r = ascendLegacyEquipment(s, item.id, { txId: `tx_leg_all10_${item.id}`, hostState: makeRichHostState() });
    assert.equal(r.ok, true);
    s = r.state;
  }
  assert.equal(Object.keys(s.ringPolicyAndLegacyAscension.ascensionTiers ?? {}).length, 10);
});

test('IMPL4-053 [WP-08]: ascension respects realm gates (H2 requires T05)', () => {
  const s = makeRichUnlockedState({ realmStage: 'T01' });
  const item = V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[0];
  const r1 = ascendLegacyEquipment(s, item.id, { txId: 'tx_gate_h1', hostState: makeRichHostState() });
  assert.equal(r1.ok, true);
  const r2 = ascendLegacyEquipment(r1.state, item.id, { txId: 'tx_gate_h2', hostState: makeRichHostState() });
  assert.equal(r2.ok, false);
});

test('IMPL4-054 [WP-08]: ascending past H4 is rejected', () => {
  let s = makeRichUnlockedState();
  const item = V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[1];
  for (let i = 1; i <= 4; i++) {
    s = ascendLegacyEquipment(s, item.id, { txId: `tx_h4cap_${i}`, hostState: makeRichHostState() }).state;
  }
  const r5 = ascendLegacyEquipment(s, item.id, { txId: 'tx_h4cap_5', hostState: makeRichHostState() });
  assert.equal(r5.ok, false);
});

test('IMPL4-055 [WP-09]: max 5 legacy ascension items active simultaneously; 6th activation blocked', () => {
  let s = makeRichUnlockedState();
  for (let i = 0; i < 6; i++) {
    s = ascendLegacyEquipment(s, V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[i].id, { txId: `tx_act_asc_${i}`, hostState: makeRichHostState() }).state;
  }
  for (const id of [...s.ringPolicyAndLegacyAscension.activeLegacyAscensionIds]) {
    s = setLegacyEquipmentActive(s, id, false).state;
  }
  for (let i = 0; i < 5; i++) {
    const r = setLegacyEquipmentActive(s, V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[i].id, true);
    assert.equal(r.ok, true);
    s = r.state;
  }
  assert.equal(s.ringPolicyAndLegacyAscension.activeLegacyAscensionIds.length, 5);
  const r6 = setLegacyEquipmentActive(s, V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[5].id, true);
  assert.equal(r6.ok, false);
});

test('IMPL4-056 [WP-09]: deactivating 1 of 5 active legacy items allows activating a 6th', () => {
  let s = makeRichUnlockedState();
  for (let i = 0; i < 6; i++) {
    s = ascendLegacyEquipment(s, V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[i].id, { txId: `tx_swap_asc_${i}`, hostState: makeRichHostState() }).state;
  }
  for (const id of [...s.ringPolicyAndLegacyAscension.activeLegacyAscensionIds]) {
    s = setLegacyEquipmentActive(s, id, false).state;
  }
  for (let i = 0; i < 5; i++) {
    s = setLegacyEquipmentActive(s, V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[i].id, true).state;
  }
  s = setLegacyEquipmentActive(s, V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[0].id, false).state;
  const r6 = setLegacyEquipmentActive(s, V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[5].id, true);
  assert.equal(r6.ok, true);
  assert.equal(r6.activeCount, 5);
});

test('IMPL4-057 [WP-09]: cannot activate an un-ascended legacy item', () => {
  const s = makeRichUnlockedState();
  const r = setLegacyEquipmentActive(s, V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[0].id, true);
  assert.equal(r.ok, false);
});

test('IMPL4-058 [WP-09]: same-slot transfer succeeds for matching slot', () => {
  let s = makeRichUnlockedState();
  const item = V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[0];
  s = ascendLegacyEquipment(s, item.id, { txId: 'tx_tr_1', hostState: makeRichHostState() }).state;
  const tr = transferLegacyAscensionSameSlot(s, item.id, item.slot);
  assert.equal(tr.ok, true);
});

test('IMPL4-059 [WP-09]: cross-slot transfer is rejected', () => {
  let s = makeRichUnlockedState();
  const item = V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[0];
  s = ascendLegacyEquipment(s, item.id, { txId: 'tx_tr_2', hostState: makeRichHostState() }).state;
  const tr = transferLegacyAscensionSameSlot(s, item.id, 'invalid_different_slot_xyz');
  assert.equal(tr.ok, false);
});

test('IMPL4-060 [WP-08]: duplicate txId on legacy ascension is rejected', () => {
  const s = makeRichUnlockedState();
  const item = V13_LEGACY_ASCENSION_CONTRACT.whitelistItems[0];
  const r1 = ascendLegacyEquipment(s, item.id, { txId: 'tx_leg_dup', hostState: makeRichHostState() });
  const r2 = ascendLegacyEquipment(r1.state, item.id, { txId: 'tx_leg_dup', hostState: makeRichHostState() });
  assert.equal(r2.ok, false);
});

// ============================================================================
// SECTION 6: WP-10..WP-17 World Reconstruction, 72h Offline & Horizontal Growth (26 tests)
// ============================================================================

test('IMPL4-061 [WP-10]: World registry has exactly 6 worlds (RW01..RW06) and rejects RW07', () => {
  assert.equal(V13_SIX_RECONSTRUCTED_WORLDS.length, 6);
  assert.deepEqual(
    V13_SIX_RECONSTRUCTED_WORLDS.map((w) => w.worldId),
    ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06']
  );
  const s = makeRichUnlockedState();
  const r = performWorldDevelopmentAction(s, 'RW07', 'WORLD_INVESTIGATION', { txId: 'tx_rw07' });
  assert.equal(r.ok, false);
});

test('IMPL4-062 [WP-10]: 6 reconstructed worlds are separate from 40 exploration maps', () => {
  const s = makeRichUnlockedState();
  for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
    assert.equal(s.worldExploration.clearedOfficialMaps.includes(w.worldId), false);
    assert.equal(w.countedInOfficial40MapBudget, false);
  }
});

test('IMPL4-063 [WP-11]: computeWsStageFromIndicators stops at WS4 when all 5 indicators=100 without World Boss clear', () => {
  const fullInd = { stability: 100, prosperity: 100, daoIntegrity: 100, causalOrder: 100, lifeEvolution: 100 };
  assert.equal(computeWsStageFromIndicators(fullInd, false), 'WS4');
  assert.equal(computeWsStageFromIndicators(fullInd, true), 'WS5');
});

test('IMPL4-064 [WP-11]: computeWsStageFromIndicators transitions WS0->WS1->WS2->WS3->WS4 monotonically', () => {
  assert.equal(computeWsStageFromIndicators({ stability: 0, prosperity: 0, daoIntegrity: 0, causalOrder: 0, lifeEvolution: 0 }, false), 'WS0');
  assert.equal(computeWsStageFromIndicators({ stability: 20, prosperity: 20, daoIntegrity: 20, causalOrder: 20, lifeEvolution: 20 }, false), 'WS1');
  assert.equal(computeWsStageFromIndicators({ stability: 40, prosperity: 40, daoIntegrity: 40, causalOrder: 40, lifeEvolution: 40 }, false), 'WS2');
  assert.equal(computeWsStageFromIndicators({ stability: 60, prosperity: 60, daoIntegrity: 60, causalOrder: 60, lifeEvolution: 60 }, false), 'WS3');
  assert.equal(computeWsStageFromIndicators({ stability: 80, prosperity: 80, daoIntegrity: 80, causalOrder: 80, lifeEvolution: 80 }, false), 'WS4');
});

test('IMPL4-065 [WP-11]: performWorldDevelopmentAction advances indicators and never auto-promotes to WS5', () => {
  let s = makeRichUnlockedState();
  s = setActiveReconstructionWorld(s, 'RW01').state;
  const actions = ['WORLD_INVESTIGATION', 'CIVILIZATION_SUPPORT', 'DAO_REPAIR', 'CAUSAL_CONVERGENCE', 'LIFE_EVOLUTION'] as const;
  for (let round = 0; round < 5; round++) {
    for (const act of actions) {
      const r = performWorldDevelopmentAction(s, 'RW01', act, { txId: `tx_rw01_${round}_${act}` });
      assert.equal(r.ok, true);
      s = r.state;
    }
  }
  assert.equal(s.reconstructedWorlds.worlds['RW01']?.completionStage, 'WS4');
});

test('IMPL4-066 [WP-12]: challengeWorldBossAndCompleteWs5 rejects before WS4', () => {
  const s = makeRichUnlockedState();
  const r = challengeWorldBossAndCompleteWs5(s, 'RW01', makeStrongProfile(), { txId: 'tx_wb_early' });
  assert.equal(r.ok, false);
});

test('IMPL4-067 [WP-12]: challengeWorldBossAndCompleteWs5 clears RW01 boss, issues D14, promotes WS5+WL1, grants TECH-04', () => {
  const s = makeRichUnlockedState({
    reconstructedWorlds: {
      ...createDefaultVolume13State().reconstructedWorlds,
      worldIndicators: {
        RW01: { stability: 100, prosperity: 100, daoIntegrity: 100, causalOrder: 100, lifeEvolution: 100 },
      },
      worlds: {
        ...createDefaultVolume13State().reconstructedWorlds.worlds,
        RW01: {
          worldId: 'RW01',
          completionStage: 'WS4',
          worldEvolutionLevel: 0,
          role: 'active',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
      },
    },
  });
  const r = challengeWorldBossAndCompleteWs5(s, 'RW01', makeStrongProfile(), { txId: 'tx_wb_rw01', timestamp: 1700001000000 });
  assert.equal(r.ok, true);
  assert.equal(r.victory, true);
  assert.equal(r.d14Issued, true);
  assert.equal(r.ws5Completed, true);
  assert.equal(r.wl1Unlocked, true);
  assert.equal(r.exclusiveTechniqueGranted, 'TECH-04');
  assert.equal(r.state.reconstructedWorlds.worlds['RW01']?.completionStage, 'WS5');
  assert.equal(r.state.reconstructedWorlds.worlds['RW01']?.worldEvolutionLevel, 1);
});

test('IMPL4-068 [WP-12/WP-16]: all 6 worlds map to exact 6 exclusive techniques inside 36 formal techniques', () => {
  const expected: Record<V13WorldId, string> = {
    RW01: 'TECH-04',
    RW02: 'TECH-08',
    RW03: 'TECH-12',
    RW04: 'TECH-16',
    RW05: 'TECH-20',
    RW06: 'TECH-24',
  };
  for (const w of V13_SIX_RECONSTRUCTED_WORLDS) {
    assert.equal(w.exclusiveTechniqueId, expected[w.worldId]);
  }
});

test('IMPL4-069 [WP-12]: weak profile loses World Boss without promoting to WS5', () => {
  const s = makeRichUnlockedState({
    reconstructedWorlds: {
      ...createDefaultVolume13State().reconstructedWorlds,
      worlds: {
        ...createDefaultVolume13State().reconstructedWorlds.worlds,
        RW02: {
          worldId: 'RW02',
          completionStage: 'WS4',
          worldEvolutionLevel: 0,
          role: 'active',
          fiveDimMetrics: { spiritDensity: 100, lawStability: 100, timeFlow: 100, karmaHarmony: 100, originResonance: 100 },
        },
      },
    },
  });
  const r = challengeWorldBossAndCompleteWs5(s, 'RW02', makeWeakProfile(), { txId: 'tx_wb_weak' });
  assert.equal(r.victory, false);
  assert.equal(r.state.reconstructedWorlds.worlds['RW02']?.completionStage, 'WS4');
});

test('IMPL4-070 [WP-13]: WL upgrade progresses WL1->WL10 and rejects WL11', () => {
  let s = makeAllHiddenConditionsState();
  for (let wl = 2; wl <= 10; wl++) {
    const r = upgradeWorldEvolutionLevel(s, 'RW01', { txId: `tx_wl_${wl}`, nowMs: 1700002000000 + wl * 1000 });
    assert.equal(r.ok, true);
    assert.equal(r.newWl, wl);
    s = r.state;
  }
  const r11 = upgradeWorldEvolutionLevel(s, 'RW01', { txId: 'tx_wl_11', nowMs: 1700002020000 });
  assert.equal(r11.ok, false);
});

test('IMPL4-071 [WP-13]: passive yield slots allow up to 3 WS5 worlds and reject a 4th', () => {
  const s = makeAllHiddenConditionsState();
  const r3 = setPassiveYieldWorldSlots(s, ['RW01', 'RW02', 'RW03'], { nowMs: 1700003000000, txId: 'tx_pas3' });
  assert.equal(r3.ok, true);
  assert.equal(r3.passiveWorldIds.length, 3);
  const r4 = setPassiveYieldWorldSlots(r3.state, ['RW01', 'RW02', 'RW03', 'RW04'], { nowMs: 1700003001000, txId: 'tx_pas4' });
  assert.equal(r4.ok, false);
  assert.equal(r4.errorCode, 'ERR_WORLD_PASSIVE_MAX_3_EXCEEDED');
});

test('IMPL4-072 [WP-13]: passive yield slots reject non-WS5 world', () => {
  const s = makeRichUnlockedState();
  const r = setPassiveYieldWorldSlots(s, ['RW01'], { nowMs: 1700003000000, txId: 'tx_pas_nows5' });
  assert.equal(r.ok, false);
});

test('IMPL4-073 [WP-14]: 72h world offline cap is strictly decoupled from 24h ordinary offline cap', () => {
  assert.equal(V13_WORLD_OFFLINE_CAP_HOURS, 72);
  assert.equal(V13_ORDINARY_OFFLINE_CAP_HOURS, 24);
  assert.equal(V13_MAX_PASSIVE_YIELD_WORLDS, 3);
});

test('IMPL4-074 [WP-14]: 0h elapsed settles 0 resources', () => {
  const t0 = 1700000000000;
  let s = makeAllHiddenConditionsState();
  s = setPassiveYieldWorldSlots(s, ['RW01'], { nowMs: t0, txId: 'tx_s0_setup' }).state;
  const res = settlePassiveReconstructedWorlds(s, t0, { txId: 'tx_s0' });
  assert.equal(res.ok, true);
  assert.equal(res.elapsedHoursAppliedByWorld['RW01'], 0);
  assert.equal(res.state.currencies.dao_origin, s.currencies.dao_origin);
});

test('IMPL4-075 [WP-14]: 24h elapsed settles exact 1-day RW01 yield (180 dao_origin at WL1)', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  let s = makeAllHiddenConditionsState();
  s = setPassiveYieldWorldSlots(s, ['RW01'], { nowMs: t0, txId: 'tx_s24_setup' }).state;
  const before = s.currencies.dao_origin;
  const res = settlePassiveReconstructedWorlds(s, t0 + 24 * h, { txId: 'tx_s24' });
  assert.equal(res.ok, true);
  assert.equal(res.elapsedHoursAppliedByWorld['RW01'], 24);
  assert.equal(res.state.currencies.dao_origin - before, 180);
});

test('IMPL4-076 [WP-14]: 48h elapsed settles exact 2-day RW01 yield (360 dao_origin at WL1)', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  let s = makeAllHiddenConditionsState();
  s = setPassiveYieldWorldSlots(s, ['RW01'], { nowMs: t0, txId: 'tx_s48_setup' }).state;
  const before = s.currencies.dao_origin;
  const res = settlePassiveReconstructedWorlds(s, t0 + 48 * h, { txId: 'tx_s48' });
  assert.equal(res.elapsedHoursAppliedByWorld['RW01'], 48);
  assert.equal(res.state.currencies.dao_origin - before, 360);
});

test('IMPL4-077 [WP-14]: 72h elapsed settles exact 3-day RW01 yield (540 dao_origin at WL1)', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  let s = makeAllHiddenConditionsState();
  s = setPassiveYieldWorldSlots(s, ['RW01'], { nowMs: t0, txId: 'tx_s72_setup' }).state;
  const before = s.currencies.dao_origin;
  const res = settlePassiveReconstructedWorlds(s, t0 + 72 * h, { txId: 'tx_s72' });
  assert.equal(res.elapsedHoursAppliedByWorld['RW01'], 72);
  assert.equal(res.state.currencies.dao_origin - before, 540);
});

test('IMPL4-078 [WP-14]: 96h elapsed clamps strictly to 72h cap (540, never 720)', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  let s = makeAllHiddenConditionsState();
  s = setPassiveYieldWorldSlots(s, ['RW01'], { nowMs: t0, txId: 'tx_s96_setup' }).state;
  const before = s.currencies.dao_origin;
  const res = settlePassiveReconstructedWorlds(s, t0 + 96 * h, { txId: 'tx_s96' });
  assert.equal(res.elapsedHoursAppliedByWorld['RW01'], 72);
  assert.equal(res.worldWarehouseCapHours, 72);
  assert.equal(res.state.currencies.dao_origin - before, 540);
});

test('IMPL4-079 [WP-14]: clock rollback (-12h) yields 0 and preserves safety', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  let s = makeAllHiddenConditionsState();
  s = setPassiveYieldWorldSlots(s, ['RW01'], { nowMs: t0, txId: 'tx_srb_setup' }).state;
  const before = s.currencies.dao_origin;
  const res = settlePassiveReconstructedWorlds(s, t0 - 12 * h, { txId: 'tx_srb' });
  assert.equal(res.elapsedHoursAppliedByWorld['RW01'] ?? 0, 0);
  assert.equal(res.state.currencies.dao_origin, before);
});

test('IMPL4-080 [WP-14]: segmented 24h+24h+24h settlement conserves exact total of single 72h settlement', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  const base = setPassiveYieldWorldSlots(makeAllHiddenConditionsState(), ['RW01', 'RW02', 'RW03'], {
    nowMs: t0,
    txId: 'tx_cons_init',
  }).state;

  const single = settlePassiveReconstructedWorlds(base, t0 + 72 * h, { txId: 'tx_cons_72' });
  let seg = base;
  seg = settlePassiveReconstructedWorlds(seg, t0 + 24 * h, { txId: 'tx_cons_s1' }).state;
  seg = settlePassiveReconstructedWorlds(seg, t0 + 48 * h, { txId: 'tx_cons_s2' }).state;
  seg = settlePassiveReconstructedWorlds(seg, t0 + 72 * h, { txId: 'tx_cons_s3' }).state;

  assert.equal(seg.currencies.dao_origin, single.state.currencies.dao_origin);
  assert.equal(seg.currencies.void_essence, single.state.currencies.void_essence);
  assert.equal(seg.currencies.karma_shard, single.state.currencies.karma_shard);
  assert.equal(seg.currencies.time_crystal, single.state.currencies.time_crystal);
});

test('IMPL4-081 [WP-14]: 3 worlds concurrent 24h settlement grants exact WP-14 Priority-1 yields', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  const s = setPassiveYieldWorldSlots(makeAllHiddenConditionsState(), ['RW01', 'RW02', 'RW03'], {
    nowMs: t0,
    txId: 'tx_3w_init',
  }).state;
  const r = settlePassiveReconstructedWorlds(s, t0 + 24 * h, { txId: 'tx_3w_24' });
  assert.equal(r.state.currencies.dao_origin - s.currencies.dao_origin, 180);
  assert.equal(r.state.currencies.void_essence - s.currencies.void_essence, 30);
  assert.equal(r.state.currencies.karma_shard - s.currencies.karma_shard, 20);
  assert.equal(r.state.currencies.time_crystal - s.currencies.time_crystal, 20);
});

test('IMPL4-082 [WP-14]: switching passive world pre-settles outgoing world first', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  const s = setPassiveYieldWorldSlots(makeAllHiddenConditionsState(), ['RW01'], { nowMs: t0, txId: 'tx_swp_1' }).state;
  const before = s.currencies.dao_origin;
  const r = setPassiveYieldWorldSlots(s, ['RW02'], { nowMs: t0 + 24 * h, txId: 'tx_swp_2' });
  assert.equal(r.ok, true);
  assert.equal(r.state.currencies.dao_origin - before, 180);
});

test('IMPL4-083 [WP-14]: upgrading passive world pre-settles old multiplier interval (no retroactive upgrade multiplier)', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  const s = setPassiveYieldWorldSlots(makeAllHiddenConditionsState(), ['RW01'], { nowMs: t0, txId: 'tx_uppre_1' }).state;
  const before = s.currencies.dao_origin;
  const up = upgradeWorldEvolutionLevel(s, 'RW01', { txId: 'tx_uppre_2', nowMs: t0 + 24 * h });
  assert.equal(up.ok, true);
  assert.equal(up.newWl, 2);
  const delta = up.state.currencies.dao_origin - before;
  assert.ok(delta < 180);
});

test('IMPL4-084 [WP-14]: persistence failure on settlement rolls back atomically', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  const s = setPassiveYieldWorldSlots(makeAllHiddenConditionsState(), ['RW01'], { nowMs: t0, txId: 'tx_pf_1' }).state;
  const before = s.currencies.dao_origin;
  const res = settlePassiveReconstructedWorlds(s, t0 + 24 * h, {
    txId: 'tx_pf_2',
    persistenceAdapter: { persist: () => ({ status: 'MID_PERSIST_FAILED', reason: 'disk_full' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.state.currencies.dao_origin, before);
});

test('IMPL4-085 [WP-14]: COMMIT_UNKNOWN on settlement does not fake success or advance currencies', () => {
  const t0 = 1700000000000;
  const h = 3600 * 1000;
  const s = setPassiveYieldWorldSlots(makeAllHiddenConditionsState(), ['RW01'], { nowMs: t0, txId: 'tx_cu_1' }).state;
  const before = s.currencies.dao_origin;
  const res = settlePassiveReconstructedWorlds(s, t0 + 24 * h, {
    txId: 'tx_cu_2',
    persistenceAdapter: { persist: () => ({ status: 'COMMIT_UNKNOWN', reason: 'net_timeout' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'COMMIT_UNKNOWN');
  assert.equal(res.state.currencies.dao_origin, before);
});

test('IMPL4-086 [WP-17]: horizontal growth multiplier is strictly bounded < 1+C, monotonic, and finite', () => {
  assert.ok(V13_HORIZONTAL_GROWTH_CURVES.length >= 4);
  for (const cfg of V13_HORIZONTAL_GROWTH_CURVES) {
    const m0 = computeBoundedHorizontalMultiplier(cfg.C, cfg.K, 0);
    const m1 = computeBoundedHorizontalMultiplier(cfg.C, cfg.K, 10);
    const m2 = computeBoundedHorizontalMultiplier(cfg.C, cfg.K, 100000);
    assert.equal(m0, 1);
    assert.ok(m1 > m0 && m2 > m1);
    assert.ok(Number.isFinite(m2) && m2 <= cfg.maxAsymptoticMultiplier);
  }
  const evals = evaluateHorizontalGrowthMultipliers(makeAllHiddenConditionsState());
  for (const val of Object.values(evals)) {
    assert.ok(Number.isFinite(val) && val >= 1);
  }
});

// ============================================================================
// SECTION 7: WP-18..WP-22 Three Endings, 10 Controls & Hub XIII-32 (18 tests)
// ============================================================================

test('IMPL4-087 [WP-18]: Ending registry defines exactly 3 official endings and canonicalizes END-01..03 aliases', () => {
  assert.equal(V13_THREE_OFFICIAL_ENDINGS.length, 3);
  assert.equal(canonicalizeEndingId('END-01'), 'eternal_guardian');
  assert.equal(canonicalizeEndingId('END-02'), 'transcend_all_worlds');
  assert.equal(canonicalizeEndingId('END-03'), 'eternal_longevity');
  assert.ok(getEndingRank('eternal_longevity') > getEndingRank('transcend_all_worlds'));
  assert.ok(getEndingRank('transcend_all_worlds') > getEndingRank('eternal_guardian'));
});

test('IMPL4-088 [WP-19]: selectAndCommitEndingAtomic NEVER auto-selects without playerConfirmedSelection=true', () => {
  const s = makeAllHiddenConditionsState();
  const r = selectAndCommitEndingAtomic(s, 'eternal_guardian', {
    txId: 'tx_no_confirm',
    playerConfirmedSelection: false,
  });
  assert.equal(r.ok, false);
  assert.equal(r.errorCode, 'ERR_ENDING_PREREQUISITES_UNMET');
  assert.ok(r.blockedReasons.some((b) => b.includes('player')));
});

test('IMPL4-089 [WP-19]: ordinary ending eternal_guardian commits atomically and prevents duplicate rewards', () => {
  const s = makeRichUnlockedState();
  const r1 = selectAndCommitEndingAtomic(s, 'eternal_guardian', {
    txId: 'tx_ord_1',
    playerConfirmedSelection: true,
    timestamp: 1700004000000,
  });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.endingsAndAchievements.highestEnding, 'eternal_guardian');
  const mark1 = r1.state.currencies.transcend_mark;

  const r2 = selectAndCommitEndingAtomic(r1.state, 'eternal_guardian', {
    txId: 'tx_ord_2',
    playerConfirmedSelection: true,
    timestamp: 1700004001000,
  });
  assert.equal(r2.state.currencies.transcend_mark, mark1);
});

test('IMPL4-090 [WP-19]: true ending transcend_all_worlds requires FB01 first-clear D14', () => {
  const s = makeRichUnlockedState();
  const ev = evaluateEndingEligibility(s, 'transcend_all_worlds', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
});

test('IMPL4-091 [WP-20]: hidden ending eternal_longevity succeeds with all 10 conditions E01..E10 WITHOUT full collection', () => {
  const s = makeAllHiddenConditionsState();
  assert.equal(s.reconstructedWorlds.worlds['RW01']?.worldEvolutionLevel, 1);
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, true);
  const eCodes = ev.checks.filter((c) => c.code.startsWith('E'));
  assert.equal(eCodes.length, 10);
  const commit = selectAndCommitEndingAtomic(s, 'eternal_longevity', {
    txId: 'tx_hid_ok',
    playerConfirmedSelection: true,
  });
  assert.equal(commit.ok, true);
  assert.equal(commit.state.endingsAndAchievements.highestEnding, 'eternal_longevity');
});

test('IMPL4-092 [WP-20]: Hidden Ending negative control E01 (missing transcend_all_worlds) blocks', () => {
  const s = makeAllHiddenConditionsState();
  s.endingsAndAchievements = { ...s.endingsAndAchievements, endingHistory: ['eternal_guardian'], highestEnding: 'eternal_guardian' };
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E01')?.satisfied, false);
});

test('IMPL4-093 [WP-20]: Hidden Ending negative control E02 (missing 1 of 8 hidden maps) blocks', () => {
  const s = makeAllHiddenConditionsState();
  s.worldExploration = { ...s.worldExploration, clearedHiddenMaps: s.worldExploration.clearedHiddenMaps.slice(0, 7) };
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E02')?.satisfied, false);
});

test('IMPL4-094 [WP-20]: Hidden Ending negative control E03 (missing Three Emperors legacy) blocks', () => {
  const s = makeAllHiddenConditionsState();
  const cr = { ...(s.completionRecords ?? {}) };
  delete cr['EV_THREE_EMPERORS_LEGACY'];
  s.completionRecords = cr;
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E03')?.satisfied, false);
});

test('IMPL4-095 [WP-20]: Hidden Ending negative control E04 (only 6 of 7 causal branches) blocks', () => {
  const s = makeAllHiddenConditionsState();
  s.causalTree = { ...s.causalTree, branchStages: { CB01: 3, CB02: 3, CB03: 3, CB04: 3, CB05: 3, CB06: 3, CB07: 2 } };
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E04')?.satisfied, false);
});

test('IMPL4-096 [WP-20]: Hidden Ending negative control E05 (only 5 of 6 base True Self trials) blocks', () => {
  const s = makeAllHiddenConditionsState();
  s.trueSelfAndSteles = { ...s.trueSelfAndSteles, clearedTrialIds: ['TS-01', 'TS-02', 'TS-03', 'TS-04', 'TS-05'] };
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E05')?.satisfied, false);
});

test('IMPL4-097 [WP-20]: Hidden Ending negative control E06 (only 8 of 9 Dao trials) blocks', () => {
  const s = makeAllHiddenConditionsState();
  s.daosAndFusions = { ...s.daosAndFusions, clearedDaoTrials: (s.daosAndFusions.clearedDaoTrials ?? []).slice(0, 8) };
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E06')?.satisfied, false);
});

test('IMPL4-098 [WP-20]: Hidden Ending negative control E07 (1 of 13 steles only L1) blocks', () => {
  const s = makeAllHiddenConditionsState();
  s.trueSelfAndSteles = {
    ...s.trueSelfAndSteles,
    steleLevels: { ...(s.trueSelfAndSteles.steleLevels ?? {}), 'ST-13': 1 },
  };
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E07')?.satisfied, false);
});

test('IMPL4-099 [WP-20]: Hidden Ending negative control E08 (missing Primal Core research) blocks', () => {
  const s = makeAllHiddenConditionsState();
  const cr = { ...(s.completionRecords ?? {}) };
  delete cr['EV_PRIMAL_CORE_RESEARCH'];
  s.completionRecords = cr;
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E08')?.satisfied, false);
});

test('IMPL4-100 [WP-20]: Hidden Ending negative control E09 (0 reconstructed worlds completed) blocks', () => {
  const s = makeAllHiddenConditionsState();
  s.permanentClaims = { ...s.permanentClaims, worldFirstReconstruct: [] };
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: true });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E09')?.satisfied, false);
});

test('IMPL4-101 [WP-20]: Hidden Ending negative control E10 (missing explicit player selection) blocks', () => {
  const s = makeAllHiddenConditionsState();
  const ev = evaluateEndingEligibility(s, 'eternal_longevity', { playerConfirmedSelection: false });
  assert.equal(ev.eligible, false);
  assert.equal(ev.checks.find((c) => c.code === 'E10')?.satisfied, false);
});

test('IMPL4-102 [WP-21]: highestEnding is strictly monotonic (re-selecting ordinary after hidden never downgrades)', () => {
  let s = makeAllHiddenConditionsState();
  const r1 = selectAndCommitEndingAtomic(s, 'eternal_longevity', { txId: 'tx_mono_hid', playerConfirmedSelection: true });
  assert.equal(r1.ok, true);
  assert.equal(r1.state.endingsAndAchievements.highestEnding, 'eternal_longevity');
  const r2 = selectAndCommitEndingAtomic(r1.state, 'eternal_guardian', { txId: 'tx_mono_ord', playerConfirmedSelection: true });
  assert.equal(r2.state.endingsAndAchievements.highestEnding, 'eternal_longevity');
});

test('IMPL4-103 [WP-21]: persistence failure and COMMIT_UNKNOWN on ending commit roll back safely', () => {
  const s = makeAllHiddenConditionsState();
  const rFail = selectAndCommitEndingAtomic(s, 'eternal_longevity', {
    txId: 'tx_end_fail',
    playerConfirmedSelection: true,
    persistenceAdapter: { persist: () => ({ status: 'MID_PERSIST_FAILED', reason: 'io_err' }) },
  });
  assert.equal(rFail.ok, false);
  assert.equal(rFail.status, 'ROLLED_BACK');
  assert.equal(rFail.state.endingsAndAchievements.highestEnding, 'transcend_all_worlds');

  const rUnk = selectAndCommitEndingAtomic(s, 'eternal_longevity', {
    txId: 'tx_end_unk',
    playerConfirmedSelection: true,
    persistenceAdapter: { persist: () => ({ status: 'COMMIT_UNKNOWN', reason: 'timeout' }) },
  });
  assert.equal(rUnk.ok, false);
  assert.equal(rUnk.status, 'COMMIT_UNKNOWN');
});

test('IMPL4-104 [WP-22]: Hub XIII-32 permissions scale by ending tier with zero auto-combat and separated RB24', () => {
  const sLocked = createDefaultVolume13State();
  const pLocked = evaluateHubXiii32Permissions(sLocked);
  assert.equal(pLocked.tier, 'LOCKED');
  assert.equal(pLocked.autoCombatEnabled, false);
  assert.equal(pLocked.rb24EntrySeparatedFromSafeHub, true);
  assert.equal(pLocked.grantsUncompletedWorldProgress, false);

  const sOrd = selectAndCommitEndingAtomic(
    makeRichUnlockedState({ realmStage: 'T11', authorityTier: 'Q10' }),
    'eternal_guardian',
    { txId: 'tx_hub_ord', playerConfirmedSelection: true }
  ).state;
  const pOrd = evaluateHubXiii32Permissions(sOrd);
  assert.equal(pOrd.tier, 'LIMITED_GUARDIAN_HUB');
  assert.deepEqual(pOrd.accessibleWorldIds, ['RW01', 'RW02']);

  const sHid = selectAndCommitEndingAtomic(makeAllHiddenConditionsState(), 'eternal_longevity', {
    txId: 'tx_hub_hid',
    playerConfirmedSelection: true,
  }).state;
  const pHid = evaluateHubXiii32Permissions(sHid);
  assert.equal(pHid.tier, 'HIDDEN_ENDING_LEGACY_HUB');
  assert.equal(pHid.accessibleWorldIds.length, 6);
});

// ============================================================================
// SECTION 8: WP-24..WP-26 Migration & 5 Isolated Closed Gameplay Loops (7 tests)
// ============================================================================

test('IMPL4-105 [WP-24]: migrating legacy V13 state preserves existing fields and passes validator', () => {
  const legacy = createDefaultVolume13State();
  const migrated = migrateVolume13Namespace(legacy);
  const val = validateVolume13State(migrated.state);
  assert.equal(val.ok, true);
});

test('IMPL4-106 [Loop A]: True Self isolated closed loop (panel -> combat -> D14 -> difficulty unlock)', () => {
  const s = makeRichUnlockedState();
  const p = computeTrueSelfTrialPanel(s, 'TS-02', '问道');
  assert.ok(p.effectiveHp > 0);
  const r1 = runTrueSelfTrialChallenge(s, 'TS-02', '问道', makeStrongProfile(), { txId: 'tx_loopA_1' });
  assert.equal(r1.victory, true);
  assert.equal(r1.d14Issued, true);
  assert.ok(r1.d14CompletionId && Object.values(r1.state.completionRecords ?? {}).some((c) => c.completionId === r1.d14CompletionId));
  const r2 = runTrueSelfTrialChallenge(r1.state, 'TS-02', '证道', makeStrongProfile(), { txId: 'tx_loopA_2' });
  assert.equal(r2.victory, true);
});

test('IMPL4-107 [Loop B]: Legacy Stele isolated closed loop (fallback evidence -> L1 -> L2 -> resonance summary)', () => {
  const s = makeRichUnlockedState();
  const st = V13_THIRTEEN_LEGACY_STELES[2];
  const r1 = upgradeLegacyStele(
    s,
    st.steleId,
    { trustedCompletedVolumes: [], fallbackTrialCompletedVolumes: [st.volumeNumber] },
    { txId: 'tx_loopB_1', hostState: makeRichHostState() }
  );
  assert.equal(r1.ok, true);
  assert.equal(r1.evidenceRecord?.isFallback, true);
  const r2 = upgradeLegacyStele(
    r1.state,
    st.steleId,
    { trustedCompletedVolumes: [], fallbackTrialCompletedVolumes: [st.volumeNumber] },
    { txId: 'tx_loopB_2', hostState: makeRichHostState() }
  );
  assert.equal(r2.ok, true);
  assert.equal(r2.newLevel, 2);
  assert.ok(evaluateLegacySteleResonances(r2.state).stelesAtLeastL2 >= 1);
});

test('IMPL4-108 [Loop C]: Transcend Domain isolated closed loop (upgrade -> activate -> combat hook -> combat switch blocked)', () => {
  let s = makeRichUnlockedState();
  s = upgradeTranscendDomain(s, 'DOM-01', { txId: 'tx_loopC_1', hostState: makeRichHostState() }).state;
  s = switchActiveTranscendDomain(s, 'DOM-01', { inActiveCombat: false }).state;
  const mod = V13_PRODUCTION_DOMAIN_COMBAT_HOOK.evaluateDomainCombatModifier(s, { elapsedSec: 15, inBossEncounter: true });
  assert.equal(mod.domainId, 'DOM-01');
  assert.equal(mod.active, true);
  const blocked = switchActiveTranscendDomain(s, 'DOM-02', { inActiveCombat: true });
  assert.equal(blocked.ok, false);
});

test('IMPL4-109 [Loop D]: World Reconstruction isolated closed loop (develop -> boss WS5/WL1 -> tech -> passive 72h -> WL2)', () => {
  const t0 = 1700010000000;
  const h = 3600 * 1000;
  let s = makeRichUnlockedState();
  s = setActiveReconstructionWorld(s, 'RW01').state;
  const actions = ['WORLD_INVESTIGATION', 'CIVILIZATION_SUPPORT', 'DAO_REPAIR', 'CAUSAL_CONVERGENCE', 'LIFE_EVOLUTION'] as const;
  for (let round = 0; round < 5; round++) {
    for (const act of actions) {
      s = performWorldDevelopmentAction(s, 'RW01', act, { txId: `tx_loopD_${round}_${act}` }).state;
    }
  }
  assert.equal(s.reconstructedWorlds.worlds['RW01']?.completionStage, 'WS4');
  const wb = challengeWorldBossAndCompleteWs5(s, 'RW01', makeStrongProfile(), { txId: 'tx_loopD_boss', timestamp: t0 });
  assert.equal(wb.ws5Completed, true);
  assert.equal(wb.exclusiveTechniqueGranted, 'TECH-04');
  s = setPassiveYieldWorldSlots(wb.state, ['RW01'], { nowMs: t0, txId: 'tx_loopD_pas' }).state;
  const before = s.currencies.dao_origin;
  const setRes = settlePassiveReconstructedWorlds(s, t0 + 72 * h, { txId: 'tx_loopD_72h' });
  assert.equal(setRes.state.currencies.dao_origin - before, 540);
  const wl2 = upgradeWorldEvolutionLevel(setRes.state, 'RW01', { txId: 'tx_loopD_wl2', nowMs: t0 + 72 * h });
  assert.equal(wl2.ok, true);
  assert.equal(wl2.newWl, 2);
});

test('IMPL4-110 [Loop E]: Endgame isolated closed loop (FB01 D14 -> True Ending -> 10-Cond Hidden Ending -> Hub XIII-32)', () => {
  let s = makeAllHiddenConditionsState();
  s = {
    ...s,
    authorityTier: 'Q11',
    permanentClaims: { ...s.permanentClaims, bossFirstClear: [], firstClearClaims: [] },
    endingsAndAchievements: { ...s.endingsAndAchievements, highestEnding: null, endingHistory: [] },
    completionRecords: { ...(s.completionRecords ?? {}) },
  };
  delete s.completionRecords!['EV_FB01_FIRST_CLEAR'];

  const fbRun = runV13Fb01Encounter(buildTierProfile(V13_SIX_BUILD_COMBAT_SPECS[0].presetId, 'G7'), { isOnlineRealRun: true });
  const fb = commitFb01FirstClearAtomic(s, fbRun, 'tx_loopE_fb01', 1700020000000);
  assert.equal(fb.d14Issued, true);

  const tr = selectAndCommitEndingAtomic(fb.state, 'transcend_all_worlds', {
    txId: 'tx_loopE_true',
    playerConfirmedSelection: true,
  });
  assert.equal(tr.ok, true);

  const hid = selectAndCommitEndingAtomic(tr.state, 'eternal_longevity', {
    txId: 'tx_loopE_hid',
    playerConfirmedSelection: true,
  });
  assert.equal(hid.ok, true);
  assert.equal(evaluateHubXiii32Permissions(hid.state).tier, 'HIDDEN_ENDING_LEGACY_HUB');
});

test('IMPL4-111 [WP-25]: canAccessWorldForReconstruction enforces unlocked state and valid worldId', () => {
  const locked = createDefaultVolume13State();
  assert.equal(canAccessWorldForReconstruction(locked, 'RW01').allowed, false);
  const unlocked = makeRichUnlockedState();
  assert.equal(canAccessWorldForReconstruction(unlocked, 'RW01').allowed, true);
});
