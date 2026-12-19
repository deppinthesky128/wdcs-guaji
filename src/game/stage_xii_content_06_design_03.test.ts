import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const ROOT = process.cwd();
const ASSET_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'design03');
const REPORT_PATH = path.join(ROOT, 'docs', 'reports', 'Stage-XII-CONTENT-06-DESIGN-03.md');

function readJson(file: string): any {
  const full = path.join(ASSET_DIR, file);
  assert.ok(fs.existsSync(full), `Missing DESIGN-03 asset: ${file}`);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

test('Stage XII-CONTENT-06-DESIGN-03: 26 assets, SHA-256 manifest, and 80/80 invariants pass', () => {
  const validation = readJson('26-design03-validation-report.json');
  assert.equal(validation.stage, 'Stage XII-CONTENT-06-DESIGN-03');
  assert.equal(validation.verdict, 'DESIGN_03_VALIDATED_READY_FOR_GPT_REVIEW');
  assert.equal(validation.productionCodeModified, false);
  assert.equal(validation.existingTestsModified, false);
  assert.equal(validation.historicalReportsModified, false);
  assert.equal(validation.design01AssetsModified, false);
  assert.equal(validation.design02AssetsModified, false);
  assert.equal(validation.frozenC04C05ConfigsModified, false);

  assert.equal(validation.gitBaseline.branch, 'test/xii-content-06-design-03');
  assert.equal(validation.gitBaseline.parentCommit, 'bc4a10ff36d5bec51f6f396f913a42a07dbd175e');
  assert.equal(validation.gitBaseline.parentTree, '1fbd924e481f351b541362a277800ad5d77d1e80');
  assert.equal(validation.gitBaseline.mainBaseline, 'c795116671eca35e4986c8c38813f89dac7d8079');

  assert.ok(validation.invariantSummary.totalChecked >= 75);
  assert.equal(validation.invariantSummary.totalChecked, 80);
  assert.equal(validation.invariantSummary.passed, 80);
  assert.equal(validation.invariantSummary.failed, 0);
  assert.deepEqual(validation.invariantSummary.failedKeys, []);

  for (const [k, v] of Object.entries(validation.invariants)) {
    assert.equal(v, true, `Invariant ${k} must be true`);
  }

  const filesOnDisk = fs.readdirSync(ASSET_DIR).filter((f) => f.endsWith('.json')).sort();
  assert.equal(filesOnDisk.length, 26);
  assert.equal(validation.assetsManifest.length, 25);

  for (const entry of validation.assetsManifest) {
    const full = path.join(ASSET_DIR, entry.file);
    assert.ok(fs.existsSync(full), `Manifest file missing: ${entry.file}`);
    const buf = fs.readFileSync(full);
    assert.equal(buf.length, entry.bytes, `Byte size mismatch for ${entry.file}`);
    const sha = crypto.createHash('sha256').update(buf).digest('hex');
    assert.equal(sha, entry.sha256, `SHA-256 mismatch for ${entry.file}`);
  }
});

test('Stage XII-CONTENT-06-DESIGN-03: core resource economy, pills, copper coffin, and DESIGN-04 handoff boundaries hold', () => {
  const legacy = readJson('02-legacy-idle-material-inventory-audit.json');
  assert.equal(legacy.materials.length, 4);
  assert.equal(legacy.netherworldBrokenSealPolicy.consumableInC06, false);

  const dag = readJson('05-resource-flow-and-arbitrage-validation.json');
  assert.equal(dag.dagValidation.isAcyclicDag, true);
  assert.equal(dag.zeroArbitrageProven, true);

  const pillCap = readJson('08-beyond-pill-consumption-cap-config.json');
  assert.equal(pillCap.totalFormalCapAcrossAllSevenPills, 510);
  assert.equal(pillCap.legacyCompatibilityRuling.conflictIdentifiedInProduction, true);
  assert.equal(pillCap.legacyCompatibilityRuling.productionSourceModifiedInDesign03, false);

  const pillProg = readJson('10-beyond-pill-full-progression-economy.json');
  assert.deepEqual(pillProg.materialRequirements.full510AllSevenPills, { shard: 30600, law: 16100, wandao: 11350 });

  const ccMarks = readJson('11-copper-coffin-mark-reward-config.json');
  assert.equal(ccMarks.firstClearBudgetFrozenTotal, 24000);
  assert.deepEqual(ccMarks.tiers.map((t: any) => t.marksPerLegalVictory), [1, 3, 8, 20]);

  const ccRespawn = readJson('12-copper-coffin-shared-respawn-design.json');
  assert.equal(ccRespawn.wiredInProduction, false);
  assert.deepEqual(ccRespawn.tiers.map((t: any) => t.sharedRespawnSec), [3600, 5400, 7200, 10800]);

  const eqEx = readJson('14-terminal-equipment-exchange-config.json');
  assert.equal(eqEx.totalPieces, 6);
  assert.equal(eqEx.totalMarkCost, 275);
  assert.equal(eqEx.finalStatsFrozenInDesign03, false);

  const mc = readJson('16-terminal-equipment-acquisition-projection.json');
  assert.equal(mc.monteCarloTrials, 10000);
  assert.equal(mc.tiers.length, 4);

  const str = readJson('18-terminal-equipment-strengthening-cost-config.json');
  assert.equal(str.rules.maxLevel, 20);
  assert.equal(str.rules.addsPlus21, false);
  assert.deepEqual(str.cumulativeTotals.sixPiecesFullSet.toPlus20, { essence: 12000, shard: 9000, law: 7500, wandao: 1800 });

  const ach = readJson('19-historical-achievement-compensation-design.json');
  assert.equal(ach.totalCompensationCopper, 295000000);
  assert.equal(ach.totalCompensationNormalAttrPoints, 510);

  const proj = readJson('21-integrated-long-term-resource-projection.json');
  assert.equal(proj.totalRows, 88);
  assert.equal(proj.markedAsRealProductionRun, false);

  const h04 = readJson('24-design04-handoff.json');
  assert.equal(h04.boundaryGuarantees.copperCoffinFinalStatsFrozen, false);
  assert.equal(h04.boundaryGuarantees.terminalEquipmentFinalStatsFrozen, false);
  assert.equal(h04.boundaryGuarantees.playerRealmBreakthroughBeyondJidaoOpened, false);

  assert.ok(fs.existsSync(REPORT_PATH), 'Missing formal report Stage-XII-CONTENT-06-DESIGN-03.md');
  const reportText = fs.readFileSync(REPORT_PATH, 'utf8');
  for (const tag of [
    'STRUCTURE_FROZEN',
    'TARGET_FROZEN',
    'DESIGN_CALIBRATED_CANDIDATE',
    'THEORETICAL_PROJECTION',
    'PRODUCTION_RUNTIME_VERIFIED',
  ]) {
    assert.ok(reportText.includes(tag), `Report missing required status tag: ${tag}`);
  }
});
