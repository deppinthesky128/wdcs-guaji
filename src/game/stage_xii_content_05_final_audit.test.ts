// Stage XII-CONTENT-05-FINAL Read-Only Final Verification Suite
// Verifies integrity of all 22 final audit JSON assets and key production invariants without mutating production code.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';
import { REALMS } from './data/realms';
import { VOLUME12_ALL_MAP_IDS, VOLUME12_MAINLINE_MAP_IDS, VOLUME12_NETHERWORLD_MAP_IDS } from './data/volume12WorldData';
import { V12_C05_ALLOCATION_PRESETS, V12_C05_RESPEC_ENABLED } from './systems/volume12Content05State';
import { getV12C05FrozenLedgerSummary } from './systems/volume12PrimordialAttributeSystem';

const FINAL_DIR = path.resolve('docs/design/volume12/content05/final');

describe('Stage XII-CONTENT-05-FINAL: Read-Only Acceptance Verification', () => {
  it('FINAL-AUDIT-01: All 22 final JSON assets exist, parse cleanly, and match SHA-256 manifest in 22-final-validation-report.json', () => {
    const masterPath = path.join(FINAL_DIR, '22-final-validation-report.json');
    assert.equal(fs.existsSync(masterPath), true, '22-final-validation-report.json must exist');
    const master = JSON.parse(fs.readFileSync(masterPath, 'utf8'));
    assert.equal(master.verdict, 'PASS WITH ANCHORS');
    assert.equal(master.defects.p0, 0);
    assert.equal(master.defects.p1, 0);
    assert.equal(master.browserVerified, false);
    assert.equal(Array.isArray(master.assets01To21), true);
    assert.equal(master.assets01To21.length, 21);

    for (const item of master.assets01To21) {
      const full = path.resolve(item.file);
      assert.equal(fs.existsSync(full), true, `Missing asset: ${item.file}`);
      const buf = fs.readFileSync(full);
      JSON.parse(buf.toString('utf8'));
      const actualSha = crypto.createHash('sha256').update(buf).digest('hex');
      assert.equal(buf.length, item.bytes, `Byte mismatch for ${item.file}`);
      assert.equal(actualSha, item.sha256, `SHA-256 mismatch for ${item.file}`);
    }
  });

  it('FINAL-AUDIT-02: Core Volume 12 production invariants, 28 maps, 157-row ledger, no-respec, +1000 preset & 3 replay routes pass', () => {
    assert.equal(REALMS.length, 30);
    assert.equal(VOLUME12_MAINLINE_MAP_IDS.length, 24);
    assert.equal(VOLUME12_NETHERWORLD_MAP_IDS.length, 4);
    assert.equal(VOLUME12_ALL_MAP_IDS.length, 28);
    assert.equal(V12_C05_RESPEC_ENABLED, false);
    assert.deepEqual([...V12_C05_ALLOCATION_PRESETS], [1, 10, 100, 1000]);

    const ledger = getV12C05FrozenLedgerSummary();
    assert.equal(ledger.totalRows, 157);
    assert.equal(ledger.oncePoints, 34730);

    const replay = JSON.parse(fs.readFileSync(path.join(FINAL_DIR, '05-natural-progression-replay.json'), 'utf8'));
    assert.equal(replay.routes.length, 3);
    for (const rt of replay.routes) {
      assert.equal(rt.allMilestonesPassed, true, `Route failed: ${rt.route}`);
    }

    const uiReport = JSON.parse(fs.readFileSync(path.join(FINAL_DIR, '17-browser-and-ui-verification.json'), 'utf8'));
    assert.equal(uiReport.browserVerified, false);
    assert.equal(uiReport.ssrVerification.containsPreset1000, true);
    assert.equal(uiReport.ssrVerification.zeroRespecButton, true);
  });
});
