import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const BASE_DIR = path.resolve('docs/design/volume12/content06/baseline');

describe('Stage XII-CONTENT-06-AUDIT-01 Read-Only Baseline Audit Verification', () => {
  it('verifies all 16 baseline JSON assets exist and match SHA-256 manifest', () => {
    const valPath = path.join(BASE_DIR, '16-content06-baseline-validation.json');
    assert.equal(fs.existsSync(valPath), true, '16-content06-baseline-validation.json must exist');
    const val = JSON.parse(fs.readFileSync(valPath, 'utf8'));
    assert.equal(val.verdict, 'AUDIT_BASELINE_COMPLETE_READY_FOR_GPT_DESIGN');
    assert.equal(val.productionCodeModified, false);
    assert.equal(val.newGameplayImplemented, false);
    assert.equal(val.candidateNumbersFrozen, false);
    assert.equal(val.gitBaseline.mainProtectedOk, true);
    assert.equal(val.assets01To15.length, 15);

    for (const entry of val.assets01To15 as Array<{ file: string; bytes: number; sha256: string }>) {
      const full = path.resolve(entry.file);
      assert.equal(fs.existsSync(full), true, `Missing asset: ${entry.file}`);
      const buf = fs.readFileSync(full);
      const sha = crypto.createHash('sha256').update(buf).digest('hex');
      assert.equal(buf.length, entry.bytes, `Byte size mismatch for ${entry.file}`);
      assert.equal(sha, entry.sha256, `SHA-256 mismatch for ${entry.file}`);
      JSON.parse(buf.toString('utf8'));
    }
  });

  it('verifies all frozen design boundary invariants remain strictly untouched', () => {
    const val = JSON.parse(fs.readFileSync(path.join(BASE_DIR, '16-content06-baseline-validation.json'), 'utf8'));
    for (const [k, v] of Object.entries(val.boundaryInvariants)) {
      assert.equal(v, true, `Boundary invariant failed: ${k}`);
    }
    assert.equal(val.keyFindingsSummary.copperCoffinLordReachableWithCurrentNumbers, false);
    assert.equal(val.keyFindingsSummary.copperCoffinWeaponWeakerThanV12T3, true);
    assert.equal(val.keyFindingsSummary.unpaidV12BaseAchievementsCount, 4);
  });
});
