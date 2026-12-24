import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { importEncryptedSave } from './systems/saveSystem';
import { validateVolume13State } from './volume13/validation/validator';

const OUT_DIR = path.join(process.cwd(), 'docs/audits/volume13/economy-reconciliation-01');

function readJson(rel: string): any {
  return JSON.parse(fs.readFileSync(path.join(OUT_DIR, rel), 'utf8'));
}

test('ER01-01 [WP-00/D167]: R2 628-item cost extraction and 9-resource diff reproduced with 6-class taxonomy', () => {
  const wp00 = readJson('wp00-d167-r2-diff-reproduction-and-classification.json');
  assert.equal(wp00.r2Reproduction.itemCountExactMatch, true);
  assert.equal(wp00.r2Reproduction.liveExtractedItems, 628);
  assert.equal(wp00.r2Reproduction.grandTotalExactMatch, true);
  assert.equal(wp00.nineSpecialChecks.check9_all628ItemsExecutableProductionService.allServicesVerifiedExecutable, true);
  assert.equal(wp00.nineSpecialChecks.check6_tenLegacyGearCollectionVsActivationVsAscension.finding, 'INTERNAL_FROZEN_01_CONTRADICTION_DETECTED');
  assert.equal(wp00.discrepancyClassificationSummary.FROZEN_AUTHORITY_AMBIGUITY.length, 8);
});

test('ER01-02 [WP-01/D168]: 17-column authority traceability CSV and 8 P0 ambiguity blocks verified without fabrication', () => {
  const csvLines = fs.readFileSync(path.join(OUT_DIR, 'd168-frozen-authority-itemized-registry.csv'), 'utf8').trim().split(/\r?\n/);
  const header = csvLines[0].split(',');
  assert.equal(header.length, 17);
  assert.equal(header[0], 'productionActionId');
  assert.equal(header[16], 'resolutionStatus');

  const amb = readJson('d168-authority-conflict-and-ambiguity-register.json');
  assert.equal(amb.totalRegistryRows, csvLines.length - 1);
  assert.equal(amb.ambiguityBlocks.length, 8);
  assert.ok(amb.frozenAuthorityAmbiguityRows > 0);
});

test('ER01-03 [WP-02/D169]: Four-tier frozen budgets recompute exactly and Mandatory Authority Gate stops before WP-03', () => {
  const d169 = readJson('d169-four-tier-graduation-scope-freeze.json');
  assert.equal(d169.mandatoryAuthorityGateStatus, 'BLOCKED_PRE_WP03_AWAITING_GPT_ITEMIZED_AUTHORITY_RULING');
  assert.equal(d169.wp03ProductionModificationAuthorized, false);
  assert.equal(d169.tiers.MAINLINE_GRADUATION.exactMatchWithFrozenBudget, true);
  assert.equal(d169.tiers.HIDDEN_GRADUATION.exactMatchWithFrozenBudget, true);
  assert.equal(d169.tiers.DEEP_GRADUATION.exactMatchWithFrozenBudget, true);
  assert.equal(d169.tiers.FULL_COLLECTION.exactMatchWithFrozenBudget, true);
  assert.equal(d169.specialChecksAtoH.E_E072_free_acquisition_vs_valuation.status, 'VERIFIED_EXACT_MATCH');
  assert.equal(d169.specialChecksAtoH.G_six_worlds_dev_included_in_D122_startup.status, 'VERIFIED_EXACT_MATCH');
  assert.equal(d169.specialChecksAtoH.H_deep_3_core_worlds_WL5_vs_full_6_worlds_WL10.status, 'VERIFIED_EXACT_MATCH');
});

test('ER01-04 [WP-06/D173]: RISK-R2-P1-02 root cause proven and new legal longevity WDCS1 checkpoint imports & validates cleanly', () => {
  const d173 = readJson('d173-longevity-ledger-root-cause-and-verification.json');
  assert.equal(d173.status, 'CLOSED_VERIFIED_PASS');
  assert.equal(d173.reproductionOfR1DefectiveAsset.errorCode, 'ERR_V13_FIRST_CLEAR_LEDGER_MISMATCH');
  assert.equal(d173.reproductionOfR1DefectiveAsset.rootCauseClassification, 'AUDIT_ASSET_CONSTRUCTION_DEFECT');
  assert.equal(d173.legalProductionVerification.q12GrantedLegally, true);
  assert.equal(d173.legalProductionVerification.e072GrantedFree, true);
  assert.equal(d173.legalProductionVerification.repeatFb01NoExtraReward, true);
  assert.equal(d173.legalProductionVerification.repeatEndingExtraRewardZero, true);
  assert.equal(d173.legalProductionVerification.finalValidatorOk, true);

  // Independently import and validate the persisted legal WDCS1 checkpoint
  const raw = fs.readFileSync(path.join(OUT_DIR, 'checkpoints/d173_legal_longevity_end_wdcs1.txt'), 'utf8').trim();
  assert.ok(raw.startsWith('WDCS1.'));
  const imp = importEncryptedSave(raw, 1766500020000);
  assert.equal(imp.ok, true);
  const val = validateVolume13State(imp.state!.volume13);
  assert.equal(val.ok, true);
  assert.equal(imp.state!.volume13.authorityTier, 'Q12');
  assert.equal(imp.state!.volume13.endingsAndAchievements.highestEnding, 'eternal_longevity');
});

test('ER01-05 [Manifest & Verdict]: All 8 artifact SHA-256 hashes match and authorization flags remain locked false', () => {
  const manifest = readJson('artifact-manifest.json');
  assert.equal(manifest.selfHashExcluded, true);
  assert.equal(manifest.fileCount, manifest.files.length);
  for (const entry of manifest.files) {
    const full = path.join(OUT_DIR, entry.relativePath);
    const buf = fs.readFileSync(full);
    const actualSha = crypto.createHash('sha256').update(buf).digest('hex');
    assert.equal(actualSha, entry.sha256, `SHA-256 mismatch for ${entry.relativePath}`);
  }

  const verdict = readJson('reconciliation-verdict.json');
  assert.equal(verdict.verdict, 'BLOCKED_D168_D169_FROZEN_AUTHORITY_AMBIGUITY');
  assert.equal(verdict.stoppedBeforeWp03, true);
  assert.equal(verdict.unauthorizedProductionEditsCount, 0);
  assert.equal(verdict.lockedAuthorizationFlags.v13RuntimeVerified, false);
  assert.equal(verdict.lockedAuthorizationFlags.fourLayerClosedLoopPassed, false);
  assert.equal(verdict.lockedAuthorizationFlags.FINAL02Authorized, false);
  assert.equal(verdict.lockedAuthorizationFlags.ReleaseAuthorized, false);
  assert.equal(verdict.lockedAuthorizationFlags.D162_D164ResumeAuthorized, false);
});
