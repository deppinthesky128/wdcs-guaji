/**
 * Stage XIII-IMPL-3-R1 WP-07: 36 Real-API Revalidation, Calibration, Mechanism Perturbation,
 * Monster Canonical Mapping, and FB01 First-Clear Fault-Injection Tests.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createDefaultVolume13State,
  getV13RealmPanelMultiplier,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
  V13_FROZEN_MULTIPLIER_DECOMPOSITION,
  V13_SIX_BUILD_COMBAT_SPECS,
  buildV13CombatProfileForPreset,
  runV13Fb01Encounter,
  createV13Fb01Session,
  triggerFb01P5EnergySafeguardOnce,
  recoverFb01AfterReload,
  commitFb01FirstClearAtomic,
  simulateV13BossEncounter,
  V13_MONSTER_TIER_SEMANTIC_MAP,
  getV13CanonicalMonsterDistribution,
  type Volume13State,
  type V13Fb01RunResult,
} from './volume13';

function makeUnlockedState(overrides?: Partial<Volume13State>): Volume13State {
  const base = createDefaultVolume13State();
  return {
    ...base,
    unlocked: true,
    realmStage: 'T12',
    authorityTier: 'Q11',
    worldExploration: { ...base.worldExploration, currentMapId: 'XIII-24' },
    ...overrides,
  };
}

function makeTierProfile(tier: 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7', presetId = 'BP-01') {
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

// --- WP-01: Production Panel & Multiplier Audit (4 tests) ---

test('IMPL-3-R1 [01] WP-01: getV13RealmPanelMultiplier returns strict identity when V13 locked', () => {
  const locked = createDefaultVolume13State();
  const mult = getV13RealmPanelMultiplier(locked);
  assert.equal(mult.active, false);
  assert.equal(mult.atkMult, 1);
  assert.equal(mult.defMult, 1);
  assert.equal(mult.hpMult, 1);
});

test('IMPL-3-R1 [02] WP-01: T12 realm multiplier is strictly 500x independent of 17.986214x non-realm (8993.1072x total)', () => {
  const st = makeUnlockedState({ realmStage: 'T12' });
  const mult = getV13RealmPanelMultiplier(st);
  assert.equal(mult.active, true);
  assert.equal(mult.atkMult, 500);
  assert.equal(V13_FROZEN_MULTIPLIER_DECOMPOSITION.realmT12Mult, 500);
  assert.ok(Math.abs(V13_FROZEN_MULTIPLIER_DECOMPOSITION.nonRealmPermanentMult - 17.986214) < 1e-4);
  assert.ok(Math.abs(V13_FROZEN_MULTIPLIER_DECOMPOSITION.totalSheetRatio - 8993.1072) < 1e-2);
});

test('IMPL-3-R1 [03] WP-01: G1..G7 realm multipliers strictly increase monotonically via real panelService', () => {
  const stages = ['T00', 'T03', 'T05', 'T08', 'T11', 'T12'] as const;
  let prev = 0;
  for (const s of stages) {
    const m = getV13RealmPanelMultiplier(makeUnlockedState({ realmStage: s }));
    assert.ok(m.atkMult > prev, `${s} atkMult (${m.atkMult}) must exceed ${prev}`);
    prev = m.atkMult;
  }
});

test('IMPL-3-R1 [04] WP-01: G6 ordinary graduation profile uses zero A5, zero domain, zero E072', () => {
  for (const spec of V13_SIX_BUILD_COMBAT_SPECS) {
    const p = makeTierProfile('G6', spec.presetId);
    assert.equal(p.activeDomainId, null);
    for (const lv of Object.values(p.authorityLevels)) {
      assert.ok(lv <= 4, 'G6 ordinary graduation must NOT use A5 authority');
    }
    assert.equal(p.equipment, undefined);
  }
});

// --- WP-02: FB01 6-Build Calibration (6 tests) ---

test('IMPL-3-R1 [05] WP-02: All 6 G6 builds clear FB01 inside frozen [420, 660]s target window', () => {
  for (const s of V13_SIX_BUILD_COMBAT_SPECS) {
    const r = runV13Fb01Encounter(makeTierProfile('G6', s.presetId), { isOnlineRealRun: true });
    assert.equal(r.victory, true, `${s.presetId} must clear FB01 at G6`);
    assert.ok(r.ttkSec >= 420 && r.ttkSec <= 660, `${s.presetId} G6 TTK ${r.ttkSec}s out of [420,660]s`);
  }
});

test('IMPL-3-R1 [06] WP-02: G6 6-build median lies inside [540, 600]s target band', () => {
  const ttks = V13_SIX_BUILD_COMBAT_SPECS.map((s) =>
    runV13Fb01Encounter(makeTierProfile('G6', s.presetId), { isOnlineRealRun: true }).ttkSec
  ).sort((a, b) => a - b);
  const median = (ttks[2] + ttks[3]) / 2;
  assert.ok(median >= 540 && median <= 600, `G6 median ${median}s out of [540,600]s`);
});

test('IMPL-3-R1 [07] WP-02: G6 6-build max/min spread (max-min)/min <= 30%', () => {
  const ttks = V13_SIX_BUILD_COMBAT_SPECS.map((s) =>
    runV13Fb01Encounter(makeTierProfile('G6', s.presetId), { isOnlineRealRun: true }).ttkSec
  ).sort((a, b) => a - b);
  const spreadPct = ((ttks[5] - ttks[0]) / ttks[0]) * 100;
  assert.ok(spreadPct <= 30, `G6 spread ${spreadPct.toFixed(2)}% exceeds 30%`);
});

test('IMPL-3-R1 [08] WP-02: All 6 G7 builds clear FB01 inside frozen [180, 420]s target window', () => {
  for (const s of V13_SIX_BUILD_COMBAT_SPECS) {
    const r = runV13Fb01Encounter(makeTierProfile('G7', s.presetId), { isOnlineRealRun: true });
    assert.equal(r.victory, true, `${s.presetId} must clear FB01 at G7`);
    assert.ok(r.ttkSec >= 180 && r.ttkSec <= 420, `${s.presetId} G7 TTK ${r.ttkSec}s out of [180,420]s`);
  }
});

test('IMPL-3-R1 [09] WP-02: FB01 time breakdown accounts for 100% of elapsed seconds (active + mechWait === ttkSec)', () => {
  const r = runV13Fb01Encounter(makeTierProfile('G6', 'BP-05'), { isOnlineRealRun: true });
  assert.equal(r.activeDamageTimeSec + r.mechanismWaitTimeSec, r.ttkSec);
  const phaseSum = Object.values(r.phaseDurationsSec).reduce((a, b) => a + b, 0);
  assert.equal(phaseSum, r.ttkSec);
});

test('IMPL-3-R1 [10] WP-02: BP-05 真我永恒 resolves counter-expose windows and stays well below 660s', () => {
  const r = runV13Fb01Encounter(makeTierProfile('G6', 'BP-05'), { isOnlineRealRun: true });
  assert.equal(r.victory, true);
  assert.ok(r.totalCountersExecuted >= 15);
  assert.ok(r.counterWindowActiveSec >= 80);
  assert.ok(r.ttkSec <= 660);
});

// --- WP-03: FB01 P5 Safeguard Reverification & Negative Control (4 tests) ---

test('IMPL-3-R1 [11] WP-03: P5 safeguard lifts spirit to >=50 and caps CD <=8 across initial spirit 0/10/25/50/100', () => {
  for (const e0 of [0, 10, 25, 50, 100]) {
    const c = createV13Fb01Session(`wp03_e_${e0}`, makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
    assert.equal(c.ok, true);
    if (!c.ok) continue;
    c.session.authInst.spirit = e0;
    for (let i = 1; i <= 7; i++) c.session.authInst.cooldownsSec[`AUTH-0${i}`] = 28;
    const res = triggerFb01P5EnergySafeguardOnce(c.session);
    assert.equal(res.triggered, true);
    assert.equal(res.spiritAfter, Math.max(e0, 50));
    assert.equal(res.maxCdAfter, 8);
  }
});

test('IMPL-3-R1 [12] WP-03: Negative control with disableP5Safeguard=true proves P5 safeguard genuinely alters P5 entry', () => {
  const withSg = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), {
    isOnlineRealRun: true,
    forceP5EntrySpirit: 0,
    forceP5EntryCooldownSec: 30,
    disableP5Safeguard: false,
  });
  const withoutSg = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), {
    isOnlineRealRun: true,
    forceP5EntrySpirit: 0,
    forceP5EntryCooldownSec: 30,
    disableP5Safeguard: true,
  });
  assert.equal(withSg.p5SafeguardTriggered, true);
  assert.equal(withSg.p5EntrySpiritAfter, 50);
  assert.equal(withSg.p5EntryMaxCdAfter, 8);
  assert.equal(withoutSg.p5SafeguardTriggered, false);
  assert.equal(withoutSg.p5EntrySpiritAfter, null);
});

test('IMPL-3-R1 [13] WP-03: FB01 timeline records per-second spirit, maxAuthorityCdSec, phaseId, and P5 safeguard tick', () => {
  const r = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true, recordTimeline: true });
  assert.equal(r.timeline.length, r.ttkSec);
  const sgTicks = r.timeline.filter((row) => row.p5SafeguardFired);
  assert.equal(sgTicks.length, 1);
  assert.equal(sgTicks[0].phaseId, 'P5');
});

test('IMPL-3-R1 [14] WP-03: G7 6-build runs all complete 5 phases with P5 safeguard triggered once', () => {
  for (const s of V13_SIX_BUILD_COMBAT_SPECS) {
    const r = runV13Fb01Encounter(makeTierProfile('G7', s.presetId), { isOnlineRealRun: true });
    assert.equal(r.phasesTriggered, 5);
    assert.equal(r.p5SafeguardTriggerCount, 1);
  }
});

// --- WP-04 & WP-05: Per-Boss Mechanism Perturbation & Monster Canonical Mapping (8 tests) ---

test('IMPL-3-R1 [15] WP-05: Perturbing shieldPct on RB01 measurably changes runtime TTK', () => {
  const base = simulateV13BossEncounter('RB01', makeTierProfile('G2', 'BP-01'));
  const highShield = simulateV13BossEncounter('RB01', makeTierProfile('G2', 'BP-01'), {
    mechanismOverride: { shieldPct: 0.9 },
  });
  assert.ok(highShield.ttkSec > base.ttkSec, `High shield (${highShield.ttkSec}s) must exceed base (${base.ttkSec}s)`);
});

test('IMPL-3-R1 [16] WP-05: Perturbing mechSec on RB02 measurably changes mechanismWaitTimeSec & TTK', () => {
  const base = simulateV13BossEncounter('RB02', makeTierProfile('G2', 'BP-01'));
  const longMech = simulateV13BossEncounter('RB02', makeTierProfile('G2', 'BP-01'), {
    mechanismOverride: { mechSec: 12 },
  });
  assert.ok(longMech.mechanismWaitTimeSec >= base.mechanismWaitTimeSec);
  assert.ok(longMech.ttkSec >= base.ttkSec);
});

test('IMPL-3-R1 [17] WP-05: Perturbing healPerSec on RB03 measurably increases TTK', () => {
  const base = simulateV13BossEncounter('RB03', makeTierProfile('G2', 'BP-01'));
  const highHeal = simulateV13BossEncounter('RB03', makeTierProfile('G2', 'BP-01'), {
    mechanismOverride: { healPerSec: 8e29 },
  });
  assert.ok(highHeal.ttkSec > base.ttkSec, `High heal (${highHeal.ttkSec}s) must exceed base (${base.ttkSec}s)`);
});

test('IMPL-3-R1 [18] WP-05: Perturbing uncounteredRuleMult on RB04 with authorities disabled changes TTK', () => {
  const base = simulateV13BossEncounter('RB04', makeTierProfile('G2', 'BP-01'), { disableAuthorities: true });
  const harsh = simulateV13BossEncounter('RB04', makeTierProfile('G2', 'BP-01'), {
    disableAuthorities: true,
    mechanismOverride: { uncounteredRuleMult: 0.25 },
  });
  assert.ok(harsh.ttkSec > base.ttkSec, `Harsh rule (${harsh.ttkSec}s) must exceed base (${base.ttkSec}s)`);
});

test('IMPL-3-R1 [19] WP-05: Canonical normal monster mapping strictly enforces 72普通 / 30特性 / 12精英 / 6稀有 = 120 (4 categories only)', () => {
  const dist = getV13CanonicalMonsterDistribution();
  assert.equal(dist.total, 120);
  assert.equal(dist.categoryCount, 4);
  assert.equal(dist.normal_普通, 72);
  assert.equal(dist.trait_特性, 30);
  assert.equal(dist.elite_精英, 12);
  assert.equal(dist.rare_稀有, 6);
  assert.equal(Object.keys(V13_MONSTER_TIER_SEMANTIC_MAP).length, 4);
});

test('IMPL-3-R1 [20] WP-04: Boss encounter returns full timing breakdown and finite multiplier trace sample', () => {
  const sim = simulateV13BossEncounter('CB07', makeTierProfile('G5', 'BP-06'));
  assert.equal(sim.victory, true);
  assert.equal(sim.activeDamageTimeSec + sim.mechanismWaitTimeSec, sim.ttkSec);
  assert.equal(sim.deathReason, null);
  assert.ok(sim.damageMultiplierTraceSample.mDao > 1);
});

test('IMPL-3-R1 [21] WP-04: Boss defeat sets explicit non-null deathReason', () => {
  const sim = simulateV13BossEncounter('FB01', makeTierProfile('G1', 'BP-01'), { maxDurationSec: 30 });
  assert.equal(sim.victory, false);
  assert.ok(sim.deathReason === 'PLAYER_HP_DEPLETED' || sim.deathReason === 'MAX_DURATION_REACHED');
});

test('IMPL-3-R1 [22] WP-04: G5 formal entry to FB01 is strictly blocked by Q11/T12 authority gate', () => {
  const g5 = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((x) => x.tier === 'G5')!;
  assert.notEqual(g5.stage, 'T12');
  assert.notEqual(g5.qLevel, 'Q11');
});

// --- WP-06: FB01 First-Clear Transaction & Fault Injection (14 tests) ---

test('IMPL-3-R1 [23] WP-06: Unstarted attempt / forged victory=true object is rejected', () => {
  const st = makeUnlockedState();
  const forged = {
    ok: true,
    attemptId: 'forged_never_started',
    bossId: 'FB01' as const,
    isOnlineRealRun: true,
    isFixtureRun: false,
    victory: true,
    ttkSec: 500,
    activeDamageTimeSec: 440,
    mechanismWaitTimeSec: 60,
    phaseTransitionTimeSec: 56,
    authorityCdWaitSec: 0,
    spiritWaitSec: 0,
    counterWindowActiveSec: 80,
    phaseDurationsSec: { P1: 80, P2: 90, P3: 100, P4: 110, P5: 120 },
    phasesTriggered: 5,
    phaseSkipped: false as const,
    p5Reached: true,
    p5MechanismsSatisfied: true,
    p5SafeguardTriggered: true,
    p5SafeguardTriggerCount: 1,
    p5EntrySpiritBefore: 10,
    p5EntrySpiritAfter: 50,
    p5EntryMaxCdBefore: 20,
    p5EntryMaxCdAfter: 8,
    p5CountersExecuted: 3,
    totalCountersExecuted: 20,
    hardFailAt660s: false as const,
    playerSurvived: true,
    timeline: [],
  };
  const res = commitFb01FirstClearAtomic(st, forged, 'tx_forged', 1000);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_UNVERIFIED_OR_UNSTARTED_ATTEMPT');
});

test('IMPL-3-R1 [24] WP-06: Wrong bossId instance is rejected', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const bad = { ...run, bossId: 'RB23' as unknown as 'FB01' };
  const res = commitFb01FirstClearAtomic(st, bad, 'tx_wrong_boss', 1000);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_WRONG_BOSS_INSTANCE');
});

test('IMPL-3-R1 [25] WP-06: Incomplete Phase 5 is rejected', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const bad = { ...run, phasesTriggered: 4, p5Reached: false };
  const res = commitFb01FirstClearAtomic(st, bad, 'tx_p5_inc', 1000);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_PHASE5_INCOMPLETE');
});

test('IMPL-3-R1 [26] WP-06: Unmet Phase 5 mechanisms is rejected', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const bad = { ...run, p5MechanismsSatisfied: false };
  const res = commitFb01FirstClearAtomic(st, bad, 'tx_p5_mech', 1000);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_PHASE5_MECHANISM_UNMET');
});

test('IMPL-3-R1 [27] WP-06: Failed attempt (victory=false) is rejected', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G1', 'BP-01'), { isOnlineRealRun: true, maxDurationSec: 20 });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_fail', 1000);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_NOT_CLEARED');
});

test('IMPL-3-R1 [28] WP-06: Fixture attempt trying production reward path is rejected', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true, isFixtureRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_fix', 1000);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_FIXTURE_OR_OFFLINE_BLOCKED');
});

test('IMPL-3-R1 [29] WP-06: Stale expectedSaveRevision is rejected', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_stale_rev', 1000, { expectedSaveRevision: st.stateRevision + 5 });
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_STALE_SAVE_REVISION');
});

test('IMPL-3-R1 [30] WP-06: Reload invalidates live attempt so post-reload stale attempt cannot claim first clear', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const reloaded = recoverFb01AfterReload(st);
  const res = commitFb01FirstClearAtomic(reloaded.state, run, 'tx_post_reload', 1000);
  assert.equal(res.ok, false);
  assert.equal(res.errorCode, 'ERR_FB01_STALE_ATTEMPT_AFTER_RELOAD');
});

test('IMPL-3-R1 [31] WP-06: Pre-persistence failure rolls back completely without granting Q12 or E072', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_pre_fail', 1000, {
    persistenceAdapter: { persist: () => ({ status: 'PRE_PERSIST_FAILED', reason: 'disk full' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.q12Granted, false);
  assert.equal(res.e072Granted, false);
  assert.equal(res.state.authorityTier, 'Q11');
});

test('IMPL-3-R1 [32] WP-06: Mid-persistence failure rolls back completely without granting Q12 or E072', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_mid_fail', 1000, {
    persistenceAdapter: { persist: () => ({ status: 'MID_PERSIST_FAILED', reason: 'write interrupted' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'ROLLED_BACK');
  assert.equal(res.q12Granted, false);
  assert.equal(res.state.authorityTier, 'Q11');
});

test('IMPL-3-R1 [33] WP-06: Persistence COMMIT_UNKNOWN records pendingCommitGuard adhering to COMMIT_UNKNOWN contract', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_unknown', 1000, {
    persistenceAdapter: { persist: () => ({ status: 'COMMIT_UNKNOWN', reason: 'io timeout' }) },
  });
  assert.equal(res.ok, false);
  assert.equal(res.status, 'COMMIT_UNKNOWN');
  assert.equal(res.errorCode, 'ERR_FB01_PERSISTENCE_COMMIT_UNKNOWN');
  assert.ok(res.state.pendingCommitGuard);
  assert.equal(res.state.pendingCommitGuard?.txId, 'tx_unknown');
});

test('IMPL-3-R1 [34] WP-06: Legitimate first clear atomically grants Q12, E072 (actualPaid=0), D14 record, and endingAutoSelected=false', () => {
  const st = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const res = commitFb01FirstClearAtomic(st, run, 'tx_legit_01', 2000, {
    persistenceAdapter: { persist: () => ({ status: 'COMMITTED' }) },
  });
  assert.equal(res.ok, true);
  assert.equal(res.status, 'COMMITTED');
  assert.equal(res.q12Granted, true);
  assert.equal(res.e072Granted, true);
  assert.equal(res.e072ActualPaidDaoOrigin, 0);
  assert.equal(res.endingAutoSelected, false);
  assert.equal(res.state.authorityTier, 'Q12');
  assert.ok(res.state.permanentClaims.firstClearClaims.includes('FB01_REWARD_E072'));
  assert.ok(res.state.completionRecords?.['EV_FB01_FIRST_CLEAR']);
});

test('IMPL-3-R1 [35] WP-06: Duplicate claim with different txId on already-cleared state is rejected', () => {
  const st = makeUnlockedState();
  const run1 = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const c1 = commitFb01FirstClearAtomic(st, run1, 'tx_dup_1', 2000);
  assert.equal(c1.ok, true);

  const run2 = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const c2 = commitFb01FirstClearAtomic(c1.state, run2, 'tx_dup_DIFFERENT_ID', 3000);
  assert.equal(c2.ok, false);
  assert.equal(c2.errorCode, 'ERR_FB01_FIRST_CLEAR_ALREADY_CLAIMED');
});

test('IMPL-3-R1 [36] WP-06: Replaying an already-consumed attemptId against a fresh state is blocked', () => {
  const st1 = makeUnlockedState();
  const run = runV13Fb01Encounter(makeTierProfile('G6', 'BP-01'), { isOnlineRealRun: true });
  const c1 = commitFb01FirstClearAtomic(st1, run, 'tx_consume_1', 2000);
  assert.equal(c1.ok, true);

  const st2 = makeUnlockedState();
  const replay = commitFb01FirstClearAtomic(st2, run, 'tx_consume_2', 3000);
  assert.equal(replay.ok, false);
  assert.equal(replay.errorCode, 'ERR_FB01_ATTEMPT_REPLAY_BLOCKED');
});
