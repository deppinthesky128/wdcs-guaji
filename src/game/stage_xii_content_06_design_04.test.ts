import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { REALMS } from './data/realms';
import { MONSTERS } from './data/maps';

const ROOT = process.cwd();
const D04_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'design04');

function readJson<T = any>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(D04_DIR, filename), 'utf8'));
}

test('Stage XII-CONTENT-06-DESIGN-04: 28 assets, SHA-256 manifest, and 96/96 invariants pass', () => {
  const files = fs.readdirSync(D04_DIR).filter((f) => f.endsWith('.json')).sort();
  assert.equal(files.length, 28, `Expected 28 JSON assets in design04, got ${files.length}`);

  const report = readJson('28-design04-validation-report.json');
  assert.equal(report.verdict, 'DESIGN_04_VALIDATED_READY_FOR_GPT_FREEZE_REVIEW');
  assert.ok(report.totalInvariants >= 90, `Expected >= 90 invariants, got ${report.totalInvariants}`);
  assert.equal(report.failedInvariants, 0);
  assert.equal(report.passedInvariants, report.totalInvariants);

  assert.equal(report.sha256Manifest.length, 27);
  for (const entry of report.sha256Manifest) {
    const fullPath = path.join(D04_DIR, entry.file);
    assert.ok(fs.existsSync(fullPath), `Missing asset: ${entry.file}`);
    const buf = fs.readFileSync(fullPath);
    assert.equal(buf.length, entry.bytes, `Byte size mismatch for ${entry.file}`);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    assert.equal(sha, entry.sha256, `SHA-256 mismatch for ${entry.file}`);
  }
});

test('Stage XII-CONTENT-06-DESIGN-04: worldview boundary, 4-tier calibration, terminal gear, and FROZEN-CONFIG handoff hold', () => {
  assert.equal(REALMS.length, 30);
  assert.equal(MONSTERS['special_boss_copper_coffin_lord'].hp, 3.14e39);

  const boundary = readJson('02-worldview-and-realm-final-boundary.json');
  assert.equal(boundary.realmBoundary.openBeyondJidaoPlayerBreakthrough, false);
  assert.equal(boundary.realmBoundary.tier4VictoryGrantsNewRealm, false);
  assert.equal(boundary.longTermGrowthBoundary.terminalEquipmentMaxEnhanceLevel, 20);

  const panels = readJson('04-legal-first-clear-panel-provenance.json');
  assert.ok(panels.panelCount >= 24);

  const stats = readJson('05-copper-coffin-tier-stat-candidates.json');
  assert.equal(stats.tiers.length, 4);

  const matrix = readJson('12-copper-coffin-combat-matrix.json');
  assert.deepEqual(matrix.fixedSeeds, [7, 42, 99, 12345, 777]);
  assert.equal(matrix.legacyProductionBaselineControl.won, false);
  assert.equal(matrix.legacyProductionBaselineControl.evidenceGrade, 'PRODUCTION_ENGINE_BASELINE');

  const res = readJson('16-terminal-equipment-resonance-design.json');
  assert.equal(res.neverAmplifiesPostMPanelPrimordialBonus, true);
  assert.equal(res.cumulativeMaxPct, 0.25);

  const pills = readJson('20-beyond-pill-and-equipment-panel-matrix.json');
  assert.equal(pills.beyondPillTotalCap, 510);
  for (const row of pills.panelVsEffectiveCombatProbability.byTier) {
    assert.ok(row.maxPillPlayerHit1287_effectiveHitChance <= 0.98);
    assert.ok(row.maxPillPlayerDodge0936_effectiveDodgeChance < 0.75);
  }

  const econ = readJson('21-copper-coffin-final-reward-economy.json');
  assert.equal(econ.firstClearTotalPointsFrozenTarget, 24000);
  for (const t of econ.tiers) {
    assert.equal(t.replacesPurificationBattle, false);
  }

  const handoff = readJson('26-frozen-config-handoff.json');
  assert.equal(handoff.readyForGptFinalFreezeApproval, true);
  assert.equal(handoff.frozenConfigNotStartedHere, true);
  assert.equal(handoff.implNotStartedHere, true);
  assert.equal(handoff.beyondJidaoRealmNotOpened, true);
});
