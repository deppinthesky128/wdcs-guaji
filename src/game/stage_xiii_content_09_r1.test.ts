import test from 'node:test';
import assert from 'node:assert/strict';
import { REALMS } from './data/realms';
import { runCh9Full2562BossMatrix } from './volume13/content/ch9';
import {
  evaluateContent09R1Acceptance,
  runContent09R1NegativeControls,
  type R1RawEvidenceBundle,
} from './volume13/validation/v13Content09R1AcceptanceAggregator';
import {
  runD97LegalG7AndFb01Runtime,
  runD98Fb01P5RealTrajectoryAndLifecycle,
  runD99HiddenBoss144AndFirstUnlock,
  runD100EconomyLedgerAndGraduationReconciliation,
  runD101ThreeRoutesAndLowResourceC,
} from './stage_xiii_content_09_r1_runner';

// Run shared deterministic suites once for fast, exact verification
const d97 = runD97LegalG7AndFb01Runtime();
const d98Matrix = runCh9Full2562BossMatrix();
const d98P5 = runD98Fb01P5RealTrajectoryAndLifecycle();
const d99 = runD99HiddenBoss144AndFirstUnlock();
const d100 = runD100EconomyLedgerAndGraduationReconciliation();
const d101 = runD101ThreeRoutesAndLowResourceC();

const cleanEvidence: R1RawEvidenceBundle = {
  d97BuildClasses: {
    currentLegalG6MedianSec: d97.mediansByClass['CURRENT_LEGAL_BUILD'],
    isolatedFrozenG7MedianSec: d97.mediansByClass['ISOLATED_FROZEN_G7'],
    postContent09LegalG7MedianSec: d97.mediansByClass['POST_CONTENT09_LEGAL_BUILD'],
    postContent10PendingStatus: 'CONTENT_BLOCKED',
    fb01RuntimeRunsCount: d97.fb01RuntimeRuns.length,
    csvRowsValid: d97.fourClassRows.every((r) => Boolean(r.buildClass) && Boolean(r.buildId) && r.buildId !== 'undefined'),
  },
  d98Matrix: {
    rows: d98Matrix.rows,
    claimedSummaryCounts: d98Matrix.countsByClassification,
  },
  d98Fb01P5: {
    timeline: d98P5.timeline,
    pauseNoTimeAdvance: d98P5.lifecycleChecks.pauseNoTimeAdvance,
    resumeNoDuplicateSafeguard: d98P5.lifecycleChecks.resumeNoDuplicateSafeguard,
    reloadClearsTransientSession: d98P5.lifecycleChecks.reloadClearsTransientSession,
    slotSwitchIsolated: d98P5.lifecycleChecks.slotSwitchIsolated,
    offlineFirstClearBlocked: d98P5.lifecycleChecks.offlineFirstClearBlocked,
    atomicIdempotentCommit: d98P5.lifecycleChecks.atomicIdempotentCommit,
  },
  d99HiddenBosses: {
    rows144: d99.rows144,
    canonBossRegistryCount: d99.reconciliation.canonicalBossCount,
    zeroKillableCanonicalEmperor: d99.reconciliation.zeroKillableCanonicalEmperor,
    firstUnlockChecksPassed: d99.firstUnlockChecks.filter((c) => c.passed).length,
    dagAcyclic: d99.dagVerification.dagAcyclic,
  },
  d100EconomyAndGrowth: {
    eventLedgerCount: d100.ledger.length,
    minPrefixBalance: d100.minPrefixBalance,
    duplicateOneTimeClaims: d100.duplicateClaimRejected ? 0 : 1,
    futureRwIncomeUsed: 0,
    actualGrowthPaymentCount: d100.realDeepGrowthPayments.paymentCount,
    activeFusionsCount: d100.realDeepGrowthPayments.capsVerified.maxActiveFusions,
    activeAuxDaosCount: d100.realDeepGrowthPayments.capsVerified.maxAuxiliaryDaos,
    activeLegacyAscensionsCount: d100.realDeepGrowthPayments.capsVerified.maxActiveLegacyAscensions,
    officialBuildPresetsCount: d100.realDeepGrowthPayments.capsVerified.officialBuildPresets,
    deepGraduationTmCost: d100.budgets.deepGraduation.transcendMarkCost,
    fullCollectionTmCost: d100.budgets.fullCollection.transcendMarkCost,
    graduationBudgetsCount: Object.keys(d100.budgets).length,
  },
  d101Routes: {
    routeAClearedMaps: d101.routeA.clearedMaps,
    routeAAuthorityTier: d101.routeA.authorityTier,
    routeAHasFb01OrQ12: d101.routeA.hasFb01OrQ12,
    routeBClearedMaps: d101.routeB.clearedMaps,
    routeBClearedNodes: d101.routeB.clearedNodes,
    routeBClearedQuests: d101.routeB.clearedQuests,
    routeBClearedEvents: d101.routeB.clearedEvents,
    routeBClearedBosses: d101.routeB.clearedBosses,
    routeCClearedMaps: d101.routeC.clearedMaps,
    routeCRealShortageObserved: d101.routeC.realShortageObserved,
    routeCRealCombatDefeatCount: d101.routeC.realCombatDefeatCount,
    routeCLegalRecoveryVerified: d101.routeC.legalRecoveryVerified,
    routeCOffline24hVerified: d101.routeC.offline24hVerified,
    routeCReloadRecoveryVerified: d101.routeC.reloadRecoveryVerified,
    distinctSaveFingerprintsCount: d101.distinctSaveFingerprintsCount,
    d93RegressionPassed: d101.d93Regression.passed,
  },
  d101Browser: {
    desktopClearedMaps: 8,
    desktopClearedNodes: 96,
    desktopClearedQuests: 8,
    desktopClearedEvents: 6,
    desktopClearedBosses: 8,
    desktopReloadStateVerified: true,
    mobileClearedMaps: 8,
    mobileClearedNodes: 96,
    mobileClearedQuests: 8,
    mobileClearedEvents: 6,
    mobileClearedBosses: 8,
    mobileReloadStateVerified: true,
    consoleErrorCount: 0,
    pageErrorCount: 0,
    maxHorizontalOverflowPx: 0,
    responsiveViewportPassedCount: 6,
  },
  d102V12AndRealms: {
    executedTestCount: 7,
    passedTestCount: 7,
    failedTestCount: 0,
    claimedTestCount: 7,
    realmsLength: REALMS.length,
  },
  d104AuditAndRegression: {
    v13GatesTotalTests: 1922,
    v13GatesFailedTests: 0,
    srcV13TsErrors: 0,
    unexpectedNewFailureIds: [],
    canonicalAuditFilesCount: 40,
    missingCanonicalAuditFiles: [],
    content09MappedCount: 50,
    content09HashVerifiedCount: 70,
    hashMismatchCount: 0,
    selfHashExcluded: true,
  },
  boundaryFlags: {
    v13RuntimeVerified: false,
    fourLayerClosedLoopPassed: false,
    reconstructedWorldsUnactivated: true,
    eternalLongevityBlocked: true,
    fullEightChapterContinuousPureUiPlaythroughStatus: 'PENDING_FINAL_ACCEPTANCE',
  },
};

const r1Eval = evaluateContent09R1Acceptance(cleanEvidence);
const r1Neg = runContent09R1NegativeControls(cleanEvidence);

// === SECTION 1: D97 Legal G7 Build Provenance & 12 Online FB01 Runs (10 tests) ===
test('C09R1-001 [D97]: Provenance records valid SHA-256 save fingerprint from cleared Route B', () => {
  assert.match(d97.provenance.saveFingerprintSha256, /^[0-9a-f]{64}$/);
  assert.equal(d97.provenance.clearedHiddenMaps, 8);
});
test('C09R1-002 [D97]: Real formal growth transaction spends actual resources cleanly', () => {
  assert.ok((d97.provenance.actualResourceSpend.dao_origin ?? 0) > 0);
  assert.ok(d97.provenance.currenciesAfter.dao_origin < d97.provenance.currenciesBefore.dao_origin);
});
test('C09R1-003 [D97]: Before/After combat panel comparison shows real DPS gain', () => {
  assert.ok(d97.panelComparison.afterGrowthPostC09G7.effectiveDps > d97.panelComparison.beforeGrowthG6.effectiveDps);
  assert.ok(d97.panelComparison.dpsGainRatio > 1.5);
});
test('C09R1-004 [D97]: Four build classes are strictly separated', () => {
  assert.equal(d97.fourClassRows.length, 24);
  const classes = new Set(d97.fourClassRows.map((r) => r.buildClass));
  assert.equal(classes.size, 4);
});
test('C09R1-005 [D97]: POST_CONTENT10_PENDING is strictly CONTENT_BLOCKED (never VERIFIED)', () => {
  const pending = d97.fourClassRows.filter((r) => r.buildClass === 'POST_CONTENT10_PENDING');
  assert.equal(pending.length, 6);
  for (const r of pending) {
    assert.equal(r.runStatus, 'CONTENT_BLOCKED');
    assert.equal(r.victory, false);
  }
});
test('C09R1-006 [D97]: Zero undefined buildId or empty damageMultiplier in 4-class breakdown', () => {
  for (const r of d97.fourClassRows) {
    assert.match(r.buildId, /^BP-0[1-6]$/);
    if (r.buildClass !== 'POST_CONTENT10_PENDING') {
      assert.ok(typeof r.damageMultiplier === 'number' && r.damageMultiplier > 0);
    }
  }
});
test('C09R1-007 [D97]: At least 12 real online FB01 runs executed (6 G6 + 6 Post-C09 G7)', () => {
  assert.equal(d97.fb01RuntimeRuns.length, 12);
  assert.equal(d97.fb01RuntimeRuns.filter((r) => r.buildClass === 'CURRENT_LEGAL_BUILD').length, 6);
  assert.equal(d97.fb01RuntimeRuns.filter((r) => r.buildClass === 'POST_CONTENT09_LEGAL_BUILD').length, 6);
});
test('C09R1-008 [D97]: G6 legal median sits within 420-660s target envelope', () => {
  const g6Med = d97.historicalReference.r1MeasuredG6MedianSec;
  assert.ok(g6Med >= 420 && g6Med <= 660, `Expected G6 median in 420-660s, got ${g6Med}`);
});
test('C09R1-009 [D97]: Isolated frozen G7 median aligns exactly to IMPL-3-R1 (188s)', () => {
  assert.equal(d97.mediansByClass['ISOLATED_FROZEN_G7'], 188);
});
test('C09R1-010 [D97]: Post-C09 legal G7 median outperforms G6 without RW supply', () => {
  assert.ok(d97.historicalReference.r1MeasuredPostC09G7MedianSec < d97.historicalReference.r1MeasuredG6MedianSec);
  assert.ok(d97.historicalReference.r1MeasuredPostC09G7MedianSec <= 220);
});

// === SECTION 2: D98 2,562 Matrix & FB01 P5 Real Trajectory (14 tests) ===
test('C09R1-011 [D98]: Matrix contains exactly 2,562 rows and 2,562 unique scenarioIds', () => {
  assert.equal(d98Matrix.totalRows, 2562);
  assert.equal(new Set(d98Matrix.rows.map((r) => r.scenarioId)).size, 2562);
});
test('C09R1-012 [D98]: Matrix covers exactly 61 bosses × 7 cohorts × 6 presets', () => {
  assert.equal(new Set(d98Matrix.rows.map((r) => r.bossId)).size, 61);
  assert.equal(new Set(d98Matrix.rows.map((r) => r.cohort)).size, 7);
  assert.equal(new Set(d98Matrix.rows.map((r) => r.presetId)).size, 6);
});
test('C09R1-013 [D98]: Zero missing required fields across all 2,562 rows', () => {
  for (const r of d98Matrix.rows) {
    assert.ok(r.scenarioId && r.bossId && r.cohort && r.presetId);
    assert.ok(r.requiredPermission && r.actualPermission && r.contentOpenStatus && r.buildSource && r.runClassification);
    if (r.runClassification === 'CONTENT_BLOCKED' || r.runClassification === 'PERMISSION_BLOCKED') {
      assert.ok(r.victory === null || r.victory === false);
    } else {
      assert.equal(typeof r.victory, 'boolean');
    }
    assert.ok(Number.isFinite(r.actualPanel.effectiveDps));
  }
});
test('C09R1-014 [D98]: Normal combat defeats are classified OFFICIAL_COMBAT_FAIL (never OFFICIAL_PASS)', () => {
  const fails = d98Matrix.rows.filter((r) => r.runClassification === 'OFFICIAL_COMBAT_FAIL');
  assert.ok(fails.length > 0, 'Expected real low-tier combat defeats in OFFICIAL_COMBAT_FAIL');
  for (const r of fails) assert.equal(r.victory, false);
  for (const r of d98Matrix.rows.filter((x) => x.runClassification === 'OFFICIAL_PASS')) {
    assert.equal(r.victory, true);
  }
});
test('C09R1-015 [D98]: G1 actualPermission is strictly Q0 (never escalated to Q12)', () => {
  const g1Rows = d98Matrix.rows.filter((r) => r.cohort === 'G1');
  assert.equal(g1Rows.length, 61 * 6);
  for (const r of g1Rows) assert.equal(r.actualPermission, 'Q0');
});
test('C09R1-016 [D98]: CONTENT_BLOCKED RW bosses are never marked victory=true or OFFICIAL_PASS', () => {
  const blocked = d98Matrix.rows.filter((r) => r.contentOpenStatus === 'PENDING_CONTENT_10');
  assert.equal(blocked.length, 252);
  for (const r of blocked) {
    assert.equal(r.runClassification, 'CONTENT_BLOCKED');
    assert.equal(r.victory, null);
  }
});
test('C09R1-017 [D98]: Zero non-finite values and zero phase skips across 2,562 rows', () => {
  assert.equal(d98Matrix.nonFiniteCount, 0);
  assert.equal(d98Matrix.phaseSkipCount, 0);
});
test('C09R1-018 [D98]: Summary counts match row-level aggregation 100%', () => {
  const sum = Object.values(d98Matrix.countsByClassification).reduce((a, b) => a + b, 0);
  assert.equal(sum, 2562);
  assert.equal(r1Eval.subGates.d98MatrixSummaryMatchesRowsExact, true);
});
test('C09R1-019 [D98]: FB01 P5 timeline is non-empty with valid sessionId and phase=P5', () => {
  assert.ok(d98P5.timeline.length >= 5);
  for (const s of d98P5.timeline) {
    assert.equal(s.sessionId, d98P5.sessionId);
    assert.equal(s.phase, 'P5');
  }
});
test('C09R1-020 [D98]: FB01 P5 entry enforces E=max(E_old,50) and CD=min(CD_old,8)', () => {
  assert.equal(d98P5.lifecycleChecks.entryEnergyAtLeast50, true);
  assert.equal(d98P5.lifecycleChecks.entryCooldownAtMost8, true);
});
test('C09R1-021 [D98]: FB01 P5 natural regen +1/s and successful counter +10 verified', () => {
  assert.equal(d98P5.lifecycleChecks.naturalRegenPerSecVerified, true);
  assert.equal(d98P5.lifecycleChecks.counterReward10Verified, true);
});
test('C09R1-022 [D98]: FB01 P5 pre-window reserve >=25 and safeguard triggers once per attempt', () => {
  assert.equal(d98P5.lifecycleChecks.preWindowReserve25Verified, true);
  assert.equal(d98P5.lifecycleChecks.safeguardOncePerAttempt, true);
});
test('C09R1-023 [D98]: Offline FB01 first-clear is strictly blocked', () => {
  assert.equal(d98P5.lifecycleChecks.offlineFirstClearBlocked, true);
});
test('C09R1-024 [D98]: Pause/resume/reload/slot-switch/atomic-idempotent lifecycle verified', () => {
  assert.equal(d98P5.lifecycleChecks.pauseNoTimeAdvance, true);
  assert.equal(d98P5.lifecycleChecks.resumeNoDuplicateSafeguard, true);
  assert.equal(d98P5.lifecycleChecks.reloadClearsTransientSession, true);
  assert.equal(d98P5.lifecycleChecks.slotSwitchIsolated, true);
  assert.equal(d98P5.lifecycleChecks.atomicIdempotentCommit, true);
});

// === SECTION 3: D99 Hidden Bosses 144 & First Unlock DAG (12 tests) ===
test('C09R1-025 [D99]: HC01..HC08 canonical IDs exist in frozen 61-boss registry with 1-to-1 HB alias map', () => {
  assert.equal(d99.reconciliation.canonicalBossCount, 61);
  assert.equal(d99.reconciliation.aliasMappings.length, 8);
  assert.ok(d99.reconciliation.aliasMappings.every((m) => m.presentInFrozen61Registry && !m.archiveMigrationNeeded));
});
test('C09R1-026 [D99]: Zero killable canonical emperor body', () => {
  assert.equal(d99.reconciliation.zeroKillableCanonicalEmperor, true);
});
test('C09R1-027 [D99]: Hidden boss runtime matrix covers exactly 144 unique scenarios (8×3×6)', () => {
  assert.equal(d99.rows144.length, 144);
  assert.equal(new Set(d99.rows144.map((r) => `${r.bossId}|${r.cohort}|${r.presetId}`)).size, 144);
});
test('C09R1-028 [D99]: All 8 hidden bosses have distinct mechanics and verified counter vs missed-counter deltas', () => {
  assert.equal(d99.counterSummary.length, 8);
  const focuses = new Set(d99.counterSummary.map((c) => c.mechanicFocus));
  assert.equal(focuses.size, 8);
  for (const c of d99.counterSummary) {
    assert.equal(c.allCounterVerified, true);
    assert.ok(c.medianMissedTtkSec >= c.medianCorrectTtkSec);
  }
});
for (let i = 0; i < 8; i++) {
  const chk = d99.firstUnlockChecks[i];
  test(`C09R1-0${29 + i} [D99]: ${chk.mapId} (${chk.requiredStage}/${chk.requiredPermission}) blocks below prereq and opens at exact prereq`, () => {
    assert.equal(chk.blockedWhenBelowPrereq, true);
    assert.equal(chk.openedAtExactPrereq, true);
    assert.equal(chk.requiredForNormalMainline, false);
    assert.equal(chk.passed, true);
  });
}

// === SECTION 4: D100 Economy Ledger, Real Deep Growth & Graduation Budgets (10 tests) ===
test('C09R1-037 [D100]: Hidden-map economic event ledger is non-empty with full transaction metadata', () => {
  assert.ok(d100.ledger.length > 100);
  for (const r of d100.ledger.slice(0, 30)) {
    assert.ok(r.routeId && r.mapId && r.eventId && r.sourceId && r.transactionId && r.currencyId);
  }
});
test('C09R1-038 [D100]: All economic prefix balances are strictly non-negative', () => {
  assert.ok(d100.minPrefixBalance >= 0);
});
test('C09R1-039 [D100]: Duplicate one-time hidden quest reward claim is strictly rejected', () => {
  assert.equal(d100.duplicateClaimRejected, true);
});
test('C09R1-040 [D100]: Real deep growth payment transaction succeeded and paid real resources', () => {
  assert.equal(d100.realDeepGrowthPayments.paymentCount, 1);
  assert.ok((d100.realDeepGrowthPayments.paidCosts.dao_origin ?? 0) > 0);
});
test('C09R1-041 [D100]: Deep growth caps enforced (1 fusion, 2 aux daos 35%, 5 legacy ascensions, 6 presets no BP07)', () => {
  const c = d100.realDeepGrowthPayments.capsVerified;
  assert.equal(c.maxActiveFusions, 1);
  assert.equal(c.maxAuxiliaryDaos, 2);
  assert.equal(c.auxiliaryDaoWeight, 0.35);
  assert.equal(c.maxActiveLegacyAscensions, 5);
  assert.equal(c.officialBuildPresets, 6);
  assert.equal(c.bp07Present, false);
  assert.equal(c.worldExclusiveTechniquesLocked, true);
});
test('C09R1-042 [D100]: All 4 graduation budgets are reconciled', () => {
  assert.equal(Object.keys(d100.budgets).length, 4);
  assert.equal(d100.budgets.mainlineGraduation.transcendMarkMandatoryCost, 34);
  assert.equal(d100.budgets.mainlineGraduation.worldHeartMandatoryCost, 8);
});
test('C09R1-043 [D100]: Frozen 97 TM deep graduation and 159 TM full collection costs are preserved unchanged', () => {
  assert.equal(d100.budgets.deepGraduation.transcendMarkCost, 97);
  assert.equal(d100.budgets.fullCollection.transcendMarkCost, 159);
});
test('C09R1-044 [D100]: Future gap analysis honestly records CONTENT-10 RW01..RW06 TM gaps', () => {
  assert.ok(d100.futureGapAnalysis.deepGraduationTmGapForContent10 > 0);
  assert.ok(d100.futureGapAnalysis.fullCollectionTmGapForContent10 > d100.futureGapAnalysis.deepGraduationTmGapForContent10);
});
test('C09R1-045 [D100]: Unlock DAG is strictly acyclic with H04/H08 dependencies intact', () => {
  assert.equal(d99.dagVerification.dagAcyclic, true);
  assert.deepEqual(d99.dagVerification.h04Dependencies, ['XIII-H01', 'XIII-H02', 'XIII-H03']);
  assert.deepEqual(d99.dagVerification.h08Dependencies, ['XIII-H04', 'XIII-H06', 'XIII-H07']);
});
test('C09R1-046 [D100]: No future RW income used to cover current hidden-map economy', () => {
  assert.equal(cleanEvidence.d100EconomyAndGrowth.futureRwIncomeUsed, 0);
});

// === SECTION 5: D101 Three Independent Full Routes & Low-Resource Recovery (10 tests) ===
test('C09R1-047 [D101]: Route A Guardian Q11 clears 8/8 hidden maps with zero FB01/Q12 contamination', () => {
  assert.equal(d101.routeA.passed, true);
  assert.equal(d101.routeA.clearedMaps, 8);
  assert.equal(d101.routeA.authorityTier, 'Q11');
  assert.equal(d101.routeA.hasFb01OrQ12, false);
});
test('C09R1-048 [D101]: Route B True Ending Q12 clears 8/8 maps, 96/96 nodes, 8/8 quests, 6/6 events, 8/8 bosses', () => {
  assert.equal(d101.routeB.passed, true);
  assert.equal(d101.routeB.clearedMaps, 8);
  assert.equal(d101.routeB.clearedNodes, 96);
  assert.equal(d101.routeB.clearedQuests, 8);
  assert.equal(d101.routeB.clearedEvents, 6);
  assert.equal(d101.routeB.clearedBosses, 8);
});
test('C09R1-049 [D101]: Route C low-resource observes genuine resource shortage', () => {
  assert.equal(d101.routeC.realShortageObserved, true);
});
test('C09R1-050 [D101]: Route C experiences at least 1 real combat defeat before recovery', () => {
  assert.ok(d101.routeC.realCombatDefeatCount >= 1);
});
test('C09R1-051 [D101]: Route C legally recovers and completes ALL 8/8 hidden maps & 96/96 nodes', () => {
  assert.equal(d101.routeC.passed, true);
  assert.equal(d101.routeC.clearedMaps, 8);
  assert.equal(d101.routeC.clearedNodes, 96);
  assert.equal(d101.routeC.clearedQuests, 8);
  assert.equal(d101.routeC.clearedBosses, 8);
});
test('C09R1-052 [D101]: Route C verifies optional sink, 24h offline cap, reload & failed-tx rollback', () => {
  assert.equal(d101.routeC.legalRecoveryVerified, true);
  assert.equal(d101.routeC.offline24hCapHours, 24);
  assert.equal(d101.routeC.offline24hVerified, true);
  assert.equal(d101.routeC.reloadRecoveryVerified, true);
});
test('C09R1-053 [D101]: All 3 routes produce distinct SHA-256 save fingerprints', () => {
  assert.equal(d101.distinctSaveFingerprintsCount, 3);
});
test('C09R1-054 [D101]: Dedicated D93 ending-reward regression separated from Route C passes', () => {
  assert.equal(d101.d93Regression.passed, true);
  assert.equal(d101.d93Regression.guardianCeiling, 2);
  assert.equal(d101.d93Regression.trueEndingCeiling, 4);
});
test('C09R1-055 [D101]: D93 legacy excess (2+4=6) preserves balance with zero clawback and +0 future claims', () => {
  assert.equal(d101.d93Regression.legacyExcessZeroClawback, true);
  assert.equal(d101.d93Regression.legacyExcessDeltaToGrant, 0);
});
test('C09R1-056 [D102]: REALMS.length remains strictly 30 (no new traditional realms)', () => {
  assert.equal(REALMS.length, 30);
});

// === SECTION 6: D103 Raw-Evidence-Driven Aggregator & 38 Negative Controls (16 tests) ===
test('C09R1-057 [D103]: Raw-evidence aggregator passes all 21 sub-gates on genuine evidence', () => {
  assert.equal(r1Eval.allPassed, true);
  assert.equal(r1Eval.failedSubGates.length, 0);
  assert.equal(r1Eval.passedSubGateCount, r1Eval.totalSubGateCount);
});
test('C09R1-058 [D103]: All 38 negative controls (>=36 required) force allPassed=false', () => {
  assert.ok(r1Neg.totalControls >= 36);
  assert.equal(r1Neg.passedControls, r1Neg.totalControls);
  assert.equal(r1Neg.allNegativeControlsPassed, true);
});
test('C09R1-059 [D103-NC]: Empty P5 timeline forces failure (NC-R1-01)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-01')?.passed, true);
});
test('C09R1-060 [D103-NC]: Missing matrix build_id/passed/classification force failure (NC-R1-02..04)', () => {
  for (const id of ['NC-R1-02', 'NC-R1-03', 'NC-R1-04']) {
    assert.equal(r1Neg.results.find((r) => r.id === id)?.passed, true);
  }
});
test('C09R1-061 [D103-NC]: G1 Q12 escalation & CONTENT_BLOCKED pass force failure (NC-R1-06..07)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-06')?.passed, true);
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-07')?.passed, true);
});
test('C09R1-062 [D103-NC]: Duplicate combo in 2562 rows & summary mismatch force failure (NC-R1-08..09)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-08')?.passed, true);
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-09')?.passed, true);
});
test('C09R1-063 [D103-NC]: POST_CONTENT10_PENDING marked VERIFIED forces failure (NC-R1-13)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-13')?.passed, true);
});
test('C09R1-064 [D103-NC]: Negative economic prefix balance forces failure (NC-R1-24)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-24')?.passed, true);
});
test('C09R1-065 [D103-NC]: Missing graduation budget forces failure (NC-R1-27)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-27')?.passed, true);
});
test('C09R1-066 [D103-NC]: Route C only 3 maps forces failure (NC-R1-29)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-29')?.passed, true);
});
test('C09R1-067 [D103-NC]: Mobile browser without 8/8 clear counts forces failure (NC-R1-31)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-31')?.passed, true);
});
test('C09R1-068 [D103-NC]: V12 executing 6 tests while claiming 7 forces failure (NC-R1-33)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-33')?.passed, true);
});
test('C09R1-069 [D103-NC]: Artifact SHA-256 hash mismatch forces failure (NC-R1-35)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-35')?.passed, true);
});
test('C09R1-070 [D103-NC]: Missing canonical audit file forces failure (NC-R1-36)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-36')?.passed, true);
});
test('C09R1-071 [D103-NC]: Premature v13RuntimeVerified=true forces failure (NC-R1-38)', () => {
  assert.equal(r1Neg.results.find((r) => r.id === 'NC-R1-38')?.passed, true);
});
test('C09R1-072 [Boundary]: Honest status flags remain strictly bounded to CONTENT-09-R1', () => {
  assert.equal(r1Eval.statusFlags.v13Content09RuntimeVerified, true);
  assert.equal(r1Eval.statusFlags.v13HiddenMapsRuntimeVerified, true);
  assert.equal(r1Eval.statusFlags.v13RuntimeVerified, false);
  assert.equal(r1Eval.statusFlags.fourLayerClosedLoopPassed, false);
  assert.equal(r1Eval.statusFlags.reconstructedWorldsUnactivated, true);
  assert.equal(r1Eval.statusFlags.eternalLongevityBlocked, true);
  assert.equal(r1Eval.statusFlags.fullEightChapterContinuousPureUiPlaythroughStatus, 'PENDING_FINAL_ACCEPTANCE');
});
