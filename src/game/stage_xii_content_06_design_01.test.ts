import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';

const ROOT = process.cwd();
const DESIGN_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'design01');
const VALIDATION_PATH = path.join(DESIGN_DIR, '25-design-validation-report.json');

describe('Stage XII-CONTENT-06-DESIGN-01 Formal Design Asset Verification', () => {
  it('verifies all 26 design01 JSON assets exist and match the SHA-256 manifest in 25-design-validation-report.json', () => {
    assert.ok(fs.existsSync(VALIDATION_PATH), '25-design-validation-report.json must exist');
    const report = JSON.parse(fs.readFileSync(VALIDATION_PATH, 'utf8'));
    assert.equal(report.verdict, 'DESIGN_01_VALIDATED_READY_FOR_GPT_REVIEW');
    assert.equal(report.productionCodeModified, false);
    assert.equal(report.existingTestsModified, false);
    assert.equal(report.frozenC05ConfigsModified, false);
    assert.equal(report.historicalReportsModified, false);
    assert.equal(report.candidateNumbersFrozen, false);

    const manifest: Array<{ file: string; bytes: number; sha256: string }> = report.assetsManifest01To24And26;
    assert.equal(manifest.length, 25, 'Manifest must cover all 25 sibling JSON assets (01..24 + 26)');

    for (const entry of manifest) {
      const fullPath = path.join(DESIGN_DIR, entry.file);
      assert.ok(fs.existsSync(fullPath), `Missing design asset: ${entry.file}`);
      const buf = fs.readFileSync(fullPath);
      const actualSha = crypto.createHash('sha256').update(buf).digest('hex');
      assert.equal(buf.length, entry.bytes, `Byte size mismatch for ${entry.file}`);
      assert.equal(actualSha, entry.sha256, `SHA-256 mismatch for ${entry.file}`);
    }
  });

  it('verifies all 45 design invariants passed and zero production/C05/historical files were modified', () => {
    const report = JSON.parse(fs.readFileSync(VALIDATION_PATH, 'utf8'));
    assert.ok(report.invariantSummary.totalChecked >= 40, 'Must check at least 40 design invariants');
    assert.equal(report.invariantSummary.totalChecked, 45);
    assert.equal(report.invariantSummary.passed, 45);
    assert.equal(report.invariantSummary.failed, 0);
    for (const [key, val] of Object.entries(report.invariants)) {
      assert.equal(val, true, `Invariant ${key} must be true`);
    }

    // Verify git diff against fixed parent commit touches zero production/C05/historical files
    const diffOutput = execFileSync(
      'git',
      ['diff', '--name-only', '947a9c636bcc5c163c681411a62956584a335697'],
      { encoding: 'utf8' }
    ).trim();
    const modifiedTracked = diffOutput ? diffOutput.split(/\r?\n/).filter(Boolean) : [];
    for (const f of modifiedTracked) {
      assert.ok(
        f.startsWith('docs/design/volume12/content06/design01/') ||
          f === 'docs/reports/Stage-XII-CONTENT-06-DESIGN-01.md' ||
          f === 'tools/stage_xii_content_06_design_01.ts' ||
          f === 'tools/content06_design01_content_builders.ts' ||
          f === 'src/game/stage_xii_content_06_design_01.test.ts',
        `Unexpected tracked file modified outside DESIGN-01 scope: ${f}`
      );
    }
  });
});
