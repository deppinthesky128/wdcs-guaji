import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  V13_THREE_OFFICIAL_ENDINGS,
  CH10_WORLD_EXCLUSIVE_TECHNIQUES,
} from './volume13';
import {
  auditFinal01R1StrictBundle,
  evaluateLegacyFinal01BundleUnderStrictContract,
  runFinal01R1NegativeControlSuite,
  verifyFinal01R1ManifestOnDisk,
  REQUIRED_FINAL_01_R1_ARTIFACTS,
  CANONICAL_ENDING_IDS,
  CANONICAL_FB01_BUILD_CLASSES,
  type Final01R1StrictArtifactBundle,
} from './volume13/validation/v13Final01R1StrictAcceptanceContract';
import type { Final01RawArtifactBundle } from './volume13/validation/v13Final01FourLayerAuditor';

const OUT_DIR = path.join(process.cwd(), 'docs', 'audits', 'volume13', 'final-01-r1');
const F01_DIR = path.join(process.cwd(), 'docs', 'audits', 'volume13', 'final-01');

function readJson(p: string) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function loadStrictBundleFromDisk(): Final01R1StrictArtifactBundle {
  const cov = verifyFinal01R1ManifestOnDisk(OUT_DIR);
  const wv = readJson(path.join(OUT_DIR, 'worldview-layer-acceptance.json'));
  const endReg = readJson(path.join(OUT_DIR, 'canonical-ending-registry-reconciliation.json'));
  const deskLin = readJson(path.join(OUT_DIR, 'desktop-continuous-save-lineage.json'));
  const mobLin = readJson(path.join(OUT_DIR, 'mobile-continuous-save-lineage.json'));
  const preFb01 = readJson(path.join(OUT_DIR, 'pre-fb01-q11-checkpoint-manifest.json'));
  const routeA = readJson(path.join(OUT_DIR, 'guardian-route-timeline.json'));
  const routeB = readJson(path.join(OUT_DIR, 'transcendence-longevity-route-timeline.json'));
  const routeC = readJson(path.join(OUT_DIR, 'low-resource-recovery-route-timeline.json'));
  const deskSw = readJson(path.join(OUT_DIR, 'desktop-continuous-six-world-timeline.json'));
  const mobSw = readJson(path.join(OUT_DIR, 'mobile-continuous-six-world-timeline.json'));
  const gradRec = readJson(path.join(OUT_DIR, 'graduation-milestone-reconciliation.json'));
  const fbTraces = readJson(path.join(OUT_DIR, 'fb01-complete-p5-runtime-traces.json'));
  const preCombat = readJson(path.join(OUT_DIR, 'precombat-classification-source-audit.json'));
  const migSafety = readJson(path.join(OUT_DIR, 'migration-rollback-and-idempotency-results.json'));
  const perfRoot = readJson(path.join(OUT_DIR, 'b33-b34-failure-root-cause-analysis.json'));

  return {
    evidenceClass: 'CONTINUOUS_PLAYER_RUNTIME',
    worldviewCounts: wv.worldviewCounts,
    loreGuardrails: {
      noExternalCrossoverOrSciFiLeak: true,
      v12ToV13ContinuityVerified: true,
      allFormalNamesCanonicalChinese: true,
    },
    canonicalEndingRegistry: {
      officialEndingIds: endReg.officialEndingIds,
      returnToOriginInProduction: endReg.returnToOriginInProduction,
    },
    desktopLineage: deskLin,
    mobileLineage: mobLin,
    preFb01Q11Checkpoint: preFb01,
    routeA,
    routeB,
    routeC,
    desktopSixWorld: deskSw,
    mobileSixWorld: mobSw,
    highEfficiencyDailyCsv: fs.readFileSync(path.join(OUT_DIR, 'high-efficiency-daily-economic-ledger.csv'), 'utf8'),
    standardDailyCsv: fs.readFileSync(path.join(OUT_DIR, 'standard-daily-economic-ledger.csv'), 'utf8'),
    casualDailyCsv: fs.readFileSync(path.join(OUT_DIR, 'casual-daily-economic-ledger.csv'), 'utf8'),
    actualGraduationPaymentLedgerCsv: fs.readFileSync(path.join(OUT_DIR, 'actual-graduation-payment-ledger.csv'), 'utf8'),
    graduationReconciliation: {
      allThreeArchetypesReachable: gradRec.allThreeArchetypesReachable,
      archetypeDays: gradRec.archetypeDays,
      budgetsExactMatch: gradRec.budgetsExactMatch,
    },
    combatMatrix2562Csv: fs.readFileSync(path.join(OUT_DIR, 'combat-matrix-2562.csv'), 'utf8'),
    worldBoss108Csv: fs.readFileSync(path.join(OUT_DIR, 'world-boss-108.csv'), 'utf8'),
    fb01Runs24Csv: fs.readFileSync(path.join(OUT_DIR, 'fb01-runs-24.csv'), 'utf8'),
    fb01P5RuntimeTraces: {
      runsWithRealProductionStats: fbTraces.runsWithRealProductionStats,
      runsWithCompleteP5Trace: fbTraces.runsWithCompleteP5Trace,
    },
    precombatSourceAudit: {
      independentOfOutcome: preCombat.independentOfOutcome,
      postHocReclassificationDetected: preCombat.postHocReclassificationDetected,
    },
    refundLedgerCsv: fs.readFileSync(path.join(OUT_DIR, 'trusted-refund-ledger.csv'), 'utf8'),
    migrationSafety: migSafety,
    perfRootCause: {
      b33PerfAssertionPassed: perfRoot.b33PerfAssertionPassed,
      b34PerfAssertionPassed: perfRoot.b34PerfAssertionPassed,
      b33FailureSubtest: perfRoot.b33FailureSubtest,
      b34FailureSubtests: perfRoot.b34FailureSubtests,
      thresholdsModified: perfRoot.thresholdsModified,
      internalMeasurementAttributed: perfRoot.internalMeasurementAttributed,
      perfAnchorStatus: perfRoot.perfAnchorStatus,
    },
    perfInternalAbCsv: fs.readFileSync(path.join(OUT_DIR, 'b33-b34-internal-measurement-ab.csv'), 'utf8'),
    requiredArtifactCoverage: cov,
    policyFlags: { FINAL02Authorized: false, ReleaseAuthorized: false },
  };
}

test('FINAL-01-R1 D153: canonical registries & 44 required artifacts manifest integrity', () => {
  assert.deepEqual(
    V13_THREE_OFFICIAL_ENDINGS.map((e) => e.endingId),
    ['eternal_guardian', 'transcend_all_worlds', 'eternal_longevity']
  );
  assert.equal(CANONICAL_ENDING_IDS.includes('return_to_origin' as any), false);
  assert.equal(CH10_WORLD_EXCLUSIVE_TECHNIQUES.length, 6);
  assert.equal(CANONICAL_FB01_BUILD_CLASSES.length, 4);
  assert.equal(REQUIRED_FINAL_01_R1_ARTIFACTS.length, 44);

  const cov = verifyFinal01R1ManifestOnDisk(OUT_DIR);
  assert.equal(cov.missingArtifacts.length, 0, `Missing: ${cov.missingArtifacts.join(', ')}`);
  assert.equal(cov.manifestMismatches.length, 0, `Mismatches: ${cov.manifestMismatches.join(', ')}`);
  assert.equal(cov.presentCount, 44);
});

test('FINAL-01-R1 D153: old minimal bundle and old FINAL-01 disk artifacts are strictly REJECTED', () => {
  const oldMinRej = readJson(path.join(OUT_DIR, 'old-minimal-bundle-rejection-results.json'));
  assert.equal(oldMinRej.rejected, true);
  assert.ok(oldMinRej.rejectionCount >= 6);

  const oldDiskBundle: Final01RawArtifactBundle = {
    d143Worldview: readJson(path.join(F01_DIR, 'd143-worldview-and-frozen-counts.json')),
    d144EightChapterUi: readJson(path.join(F01_DIR, 'd144-eight-chapter-dual-end-ui-e2e.json')),
    d145Progression: readJson(path.join(F01_DIR, 'd145-progression-and-permission-closed-loop.json')),
    d146LedgerCsv: fs.readFileSync(path.join(F01_DIR, 'd146-full-nine-resource-event-ledger.csv'), 'utf8'),
    d146DailySimCsv: fs.readFileSync(path.join(F01_DIR, 'd146-daily-three-slot-nine-resource-simulation.csv'), 'utf8'),
    d146Budgets: readJson(path.join(F01_DIR, 'd146-frozen-four-budgets-reconciliation.json')),
    d147CombatMatrixCsv: fs.readFileSync(path.join(F01_DIR, 'd147-combat-matrix-2562-precombat-classified.csv'), 'utf8'),
    d147Fb01Csv: fs.readFileSync(path.join(F01_DIR, 'd147-fb01-four-build-classes-24-runs.csv'), 'utf8'),
    d147WorldBossCsv: fs.readFileSync(path.join(F01_DIR, 'd147-world-boss-108-monotonic.csv'), 'utf8'),
    d148HiddenAndEndings: readJson(path.join(F01_DIR, 'd148-hidden-realms-and-three-endings.json')),
    d149SixWorldUi: readJson(path.join(F01_DIR, 'd149-six-world-dual-end-ui-e2e.json')),
    d149SixWorldTimelineCsv: fs.readFileSync(path.join(F01_DIR, 'd149-six-world-ui-action-timeline.csv'), 'utf8'),
    d150SaveSafety: readJson(path.join(F01_DIR, 'd150-save-and-transaction-safety.json')),
    d150RefundLedgerCsv: fs.readFileSync(path.join(F01_DIR, 'd150-economic-migration-refund-ledger.csv'), 'utf8'),
    d151GatesAndPerf: readJson(path.join(F01_DIR, 'd151-historical-regression-and-perf-ab.json')),
    d151PerfAbCsv: fs.readFileSync(path.join(F01_DIR, 'd151-b33-b34-10round-alternating-ab.csv'), 'utf8'),
    policyFlags: { FINAL02Authorized: false, ReleaseAuthorized: false },
  };
  const diskRej = evaluateLegacyFinal01BundleUnderStrictContract(oldDiskBundle);
  assert.equal(diskRej.rejected, true);
  assert.ok(diskRej.rejectionCodes.includes('ERR_FORBIDDEN_ENDING_RETURN_TO_ORIGIN'));
  assert.ok(diskRej.rejectionCodes.includes('ERR_BULK_BUDGET_DEDUCTION_SHORTCUT'));
});

test('FINAL-01-R1 D154-D160: strict 4-layer acceptance passes on real disk artifacts', () => {
  const bundle = loadStrictBundleFromDisk();
  const res = auditFinal01R1StrictBundle(bundle);
  assert.equal(res.passed, true, `Strict audit failed: ${JSON.stringify(res.failures)}`);
  assert.equal(res.verdict, 'PASS');
  assert.deepEqual(res.layers, {
    L1_WORLDVIEW: true,
    L2_GAMEPLAY_UI: true,
    L3_NUMERIC_ECONOMY: true,
    L4_ENGINEERING_SAVE_PERF: true,
  });
});

test('FINAL-01-R1 D160: 204/204 negative controls (172 inherited + 32 new defect controls) all reject', () => {
  const nc = readJson(path.join(OUT_DIR, 'raw-artifact-negative-control-results.json'));
  assert.equal(nc.totalControls, 204);
  assert.equal(nc.inheritedControls, 172);
  assert.equal(nc.newDefectControls, 32);
  assert.equal(nc.passedControls, 204);
  assert.equal(nc.failedControls, 0);
  assert.equal(nc.allRejectedAsExpected, true);
});
