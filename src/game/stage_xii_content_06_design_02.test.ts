import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const ASSET_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'design02');
const REPORT_PATH = path.join(ROOT, 'docs', 'reports', 'Stage-XII-CONTENT-06-DESIGN-02.md');

function readJson(file: string): any {
  const full = path.join(ASSET_DIR, file);
  assert.ok(fs.existsSync(full), `Missing DESIGN-02 asset: ${file}`);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

test('Stage XII-CONTENT-06-DESIGN-02: 25 assets, SHA-256 manifest, and 64/64 invariants pass', () => {
  const validation = readJson('24-design02-validation-report.json');
  assert.equal(validation.stage, 'Stage XII-CONTENT-06-DESIGN-02');
  assert.equal(validation.verdict, 'DESIGN_02_VALIDATED_READY_FOR_GPT_REVIEW');
  assert.equal(validation.productionCodeModified, false);
  assert.equal(validation.existingTestsModified, false);
  assert.equal(validation.design01AssetsModified, false);
  assert.equal(validation.frozenC04C05ConfigsModified, false);
  assert.equal(validation.historicalReportsModified, false);

  assert.equal(validation.gitBaseline.branch, 'test/xii-content-06-design-02');
  assert.equal(validation.gitBaseline.parentCommit, '93ad7b1021f3d16ce60ee5823328a364c19bf2ef');
  assert.equal(validation.gitBaseline.parentTree, 'f9268e8e08ec01435f82cca6587a92c5cc9ab6d4');
  assert.equal(validation.gitBaseline.mainBaseline, 'c795116671eca35e4986c8c38813f89dac7d8079');

  assert.ok(validation.invariantSummary.totalChecked >= 60);
  assert.equal(validation.invariantSummary.totalChecked, 64);
  assert.equal(validation.invariantSummary.passed, 64);
  assert.equal(validation.invariantSummary.failed, 0);
  assert.deepEqual(validation.invariantSummary.failedKeys, []);

  for (const [k, v] of Object.entries(validation.invariants)) {
    assert.equal(v, true, `Invariant ${k} must be true`);
  }

  // Verify all 24 other assets in manifest + 24-design02-validation-report.json = 25 files
  const filesOnDisk = fs.readdirSync(ASSET_DIR).filter((f) => f.endsWith('.json')).sort();
  assert.equal(filesOnDisk.length, 25);
  assert.equal(validation.assetsManifest.length, 24);

  for (const entry of validation.assetsManifest) {
    const full = path.join(ASSET_DIR, entry.file);
    assert.ok(fs.existsSync(full), `Manifest file missing: ${entry.file}`);
    const buf = fs.readFileSync(full);
    assert.equal(buf.length, entry.bytes, `Byte size mismatch for ${entry.file}`);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    assert.equal(sha, entry.sha256, `SHA-256 mismatch for ${entry.file}`);
  }
});

test('Stage XII-CONTENT-06-DESIGN-02: core numeric budgets, real-engine calibration, and handoff boundaries hold', () => {
  const panels = readJson('02-legal-endgame-panel-provenance.json');
  assert.ok(panels.legalProductionPanels.length >= 12);

  const idle = readJson('03-purification-idle-integer-settlement.json');
  assert.deepEqual(
    idle.tiers.map((t: any) => t.targetPointsPerHour),
    [325, 500, 800, 1200]
  );

  const monsters = readJson('04-residual-monster-stat-candidates.json');
  assert.equal(monsters.totalMonsters, 16);

  const onlineEcon = readJson('07-online-purification-economy-matrix.json');
  assert.deepEqual(
    onlineEcon.tiers.map((t: any) => t.onlineTargetPtsPerHour),
    [1300, 1800, 2600, 3800]
  );
  for (const t of onlineEcon.tiers) {
    assert.equal(t.globalHourlyHardCap, false);
    assert.equal(t.overlappingActivityTimeUsed, false);
    assert.equal(t.routes.mixed4MobsEqualTime.withinTolerance, true);
    assert.equal(t.fastestRouteEliminatesOthersAnalysis.doesFastestRouteEliminateOthers, false);
  }

  const bossMatrix = readJson('11-purification-boss-combat-matrix.json');
  assert.equal(bossMatrix.matrix.length, 4);
  assert.deepEqual(bossMatrix.fixedSeeds, [7, 42, 99, 12345, 777]);
  for (const b of bossMatrix.matrix) {
    assert.equal(b.recommended.candidateEngineInjected.wins, 5);
    assert.equal(b.recommended.mechanismSimulationOnly.wins, 5);
    assert.equal(b.noCrownArmor.candidateEngineInjected.wins, 5);
    assert.equal(b.noCrownArmor.mechanismSimulationOnly.wins, 5);
    assert.equal(b.noNetherworldGear.candidateEngineInjected.wins, 5);
    assert.equal(b.noNetherworldGear.mechanismSimulationOnly.wins, 5);
    assert.equal(b.recommended.mechanismSimulationOnly.evidenceGrade, 'MECHANISM_SIMULATION_ONLY');
  }

  const budget = readJson('13-content06-one-time-reward-budget.json');
  assert.equal(budget.totalBudgetPoints, 100000);
  assert.equal(budget.totalBudgetUnits, 1000000);

  const gap = readJson('25-reward-registry-gap-ruling.json');
  assert.equal(gap.design01RegistryModified, false);

  const proj = readJson('18-long-term-dynamic-growth-projection.json');
  assert.equal(proj.rows.length, 600);

  const safety = readJson('20-economy-and-numeric-safety-validation.json');
  assert.equal(safety.extreme365d24hPureBattle.withinNumberMaxSafeInteger, true);
  assert.equal(safety.extreme365d24hPureBattle.finiteAndNoOverflow, true);

  const h03 = readJson('21-design03-handoff.json');
  assert.equal(h03.exchangeCostsFrozenInDesign02, false);

  const h04 = readJson('22-design04-panel-handoff.json');
  assert.equal(h04.copperCoffinStatsFrozenInDesign02, false);
  assert.equal(h04.terminalEquipmentStatsFrozenInDesign02, false);
  assert.equal(h04.copperCoffinFirstClear24000ExcludedFromAllHandoffPanels, true);

  // Verify formal report exists with mandatory status & evidence tags
  assert.ok(fs.existsSync(REPORT_PATH), 'Missing formal report Stage-XII-CONTENT-06-DESIGN-02.md');
  const reportText = fs.readFileSync(REPORT_PATH, 'utf8');
  for (const tag of [
    'STRUCTURE_FROZEN',
    'TARGET_FROZEN',
    'DESIGN_CALIBRATED_CANDIDATE',
    'PRODUCTION_RUNTIME_VERIFIED',
    'PRODUCTION_ENGINE_BASELINE',
    'CANDIDATE_ENGINE_INJECTED',
    'MECHANISM_SIMULATION_ONLY',
    'THEORETICAL_PROJECTION',
  ]) {
    assert.ok(reportText.includes(tag), `Report missing required tag: ${tag}`);
  }
});
