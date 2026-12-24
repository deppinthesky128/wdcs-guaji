import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const R2_DIR = path.join(process.cwd(), 'docs', 'audits', 'volume13', 'final-01-r2');

test('FINAL-01-R2 WP-00: all 6 R1 economic evidence defects (A-F) are independently reproduced with exact source lines', () => {
  const repro = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'wp00-r1-economic-defect-reproduction.json'), 'utf8'));
  const keys = Object.keys(repro.defects);
  assert.equal(keys.length, 6);
  for (const k of keys) {
    assert.equal(repro.defects[k].reproduced, true, `Expected ${k} reproduced`);
  }
  assert.equal(repro.defects.A_ProportionalT01T06Cost.officialProductionT01T06Costs.dao_origin, 1740);
  assert.equal(repro.defects.B_T06PermissionMismatch.officialT06RequiredPermission, 'Q8');
});

test('FINAL-01-R2 D161: production cost registry extraction proves exact conflict with frozen 4-tier authority without altering either', () => {
  const diff = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'd161-production-vs-frozen-authority-diff.json'), 'utf8'));
  assert.equal(diff.e072ActualPaid, 0);
  assert.equal(diff.authorityConflictDetected, true);
  assert.equal(diff.actionTaken, 'STOPPED_AND_REPORTED_PER_D161_ZERO_UNAUTHORIZED_EDITS');
  assert.equal(diff.fullCollectionComparison.productionGrandTotal.dao_origin, 301950);
  assert.equal(diff.fullCollectionComparison.frozenFullCollectionBudget.dao_origin, 272540);
  assert.equal(diff.fullCollectionComparison.diffProductionMinusFrozen.dao_origin, 29410);
  assert.equal(diff.fullCollectionComparison.diffProductionMinusFrozen.copper, -1440000);
});

test('FINAL-01-R2 D165: R1 defective economic artifacts are strictly rejected by R2 validator', () => {
  const rej = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'd165-r1-economic-artifact-rejection.json'), 'utf8'));
  assert.equal(rej.r1EconomicArtifactsRejected, true);
  assert.ok(rej.rejectionCount >= 6);
  assert.ok(rej.rejectionCodes.some((c: string) => c.includes('PROPORTIONAL_BUDGET_SPLIT')));
  assert.ok(rej.rejectionCodes.some((c: string) => c.includes('INVALID_T06_PERMISSION')));
  assert.ok(rej.rejectionCodes.some((c: string) => c.includes('PRE_WORLD_SYNTHETIC_WORLD_HEART_INCOME')));
  assert.ok(rej.rejectionCodes.some((c: string) => c.includes('WORLD_OUTPUT_BEFORE_STARTUP_PAYMENT')));
  assert.ok(rej.rejectionCodes.some((c: string) => c.includes('PRODUCTION_VS_FROZEN_AUTHORITY_CONFLICT')));
});

test('FINAL-01-R2 D166 & Verdict: other 4-layer assets audited honestly, manifest hashes exact, and authorization flags remain locked false', () => {
  const d166 = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'd166-other-layers-evidence-audit.json'), 'utf8'));
  assert.equal(d166.d154EighteenCheckpointsVerified.allDecodedOk, true);
  assert.equal(d166.d157DualEndSixWorldCheck.desktopZeroInjection, true);
  assert.equal(d166.d157DualEndSixWorldCheck.mobileZeroInjection, true);
  assert.equal(d166.d157DualEndSixWorldCheck.exclusiveTechniqueVerified, true);
  assert.equal(d166.d158Fb01AndRefundCheck.forgedReceiptRejected, true);
  assert.equal(d166.d159PerfAbCheck.thresholdsModified, false);
  assert.equal(d166.checkpointsVerified.failedCheckpoints.length, 1);
  assert.ok(d166.checkpointsVerified.failedCheckpoints[0].decodeError.includes('ERR_V13_FIRST_CLEAR_LEDGER_MISMATCH'));

  const verdict = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'four-layer-r2-verdict.json'), 'utf8'));
  assert.equal(verdict.verdict, 'BLOCKED_D161_PRODUCTION_VS_FROZEN_AUTHORITY_CONFLICT');
  assert.equal(verdict.openP0, 1);
  assert.equal(verdict.openP1, 2);
  assert.equal(verdict.v13RuntimeVerified, false);
  assert.equal(verdict.fourLayerClosedLoopPassed, false);
  assert.equal(verdict.FINAL02Authorized, false);
  assert.equal(verdict.ReleaseAuthorized, false);

  const manifest = JSON.parse(fs.readFileSync(path.join(R2_DIR, 'artifact-manifest.json'), 'utf8'));
  assert.equal(manifest.selfHashExcluded, true);
  for (const entry of manifest.files) {
    const abs = path.join(R2_DIR, entry.path);
    const actualSha = crypto.createHash('sha256').update(fs.readFileSync(abs)).digest('hex');
    assert.equal(actualSha, entry.sha256, `Hash mismatch for ${entry.path}`);
  }
});
