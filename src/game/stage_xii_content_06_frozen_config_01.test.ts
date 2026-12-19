import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ITEMS } from './data/items';
import { MAPS } from './data/maps';
import { REALMS } from './data/realms';
import { V12_STRENGTHENING_MAX_LEVEL } from './data/volume12StrengtheningData';
import { VOLUME12_DAO_TRACE_MAX } from './data/volume12WorldData';

const ROOT = process.cwd();
const FROZEN_DIR = path.join(ROOT, 'docs', 'design', 'volume12', 'content06', 'frozen');

function readFrozen<T = any>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(FROZEN_DIR, filename), 'utf8'));
}

function sha256File(fullPath: string): { bytes: number; sha256: string } {
  const buf = fs.readFileSync(fullPath);
  return { bytes: buf.length, sha256: crypto.createHash('sha256').update(buf).digest('hex') };
}

test('Stage XII-CONTENT-06-FROZEN-CONFIG-01: 40 frozen JSON files exist, valid SHA-256 manifest, and >=120 invariants pass', () => {
  const files = fs.readdirSync(FROZEN_DIR).filter((f) => f.endsWith('.json')).sort();
  assert.equal(files.length, 40, 'Expected exactly 40 frozen JSON files');

  const report = readFrozen('40-frozen-config-validation-report.json');
  assert.equal(report.verdict, 'FROZEN_CONFIG_01_APPROVED_FOR_IMPL_0_HANDOFF');
  assert.equal(report.totalFrozenConfigFiles, 40);
  assert.ok(report.totalInvariants >= 120, `Expected >=120 invariants, got ${report.totalInvariants}`);
  assert.equal(report.passedInvariants, report.totalInvariants);
  assert.equal(report.failedInvariants, 0);
  assert.equal(report.sha256Manifest.length, 39);

  for (const entry of report.sha256Manifest) {
    const full = path.join(FROZEN_DIR, entry.file);
    assert.ok(fs.existsSync(full), `Missing frozen config file: ${entry.file}`);
    const actual = sha256File(full);
    assert.equal(actual.bytes, entry.bytes, `Byte size mismatch for ${entry.file}`);
    assert.equal(actual.sha256, entry.sha256, `SHA-256 mismatch for ${entry.file}`);
    const parsed = JSON.parse(fs.readFileSync(full, 'utf8'));
    assert.equal(parsed.freezeStatus, 'FROZEN_APPROVED');
    assert.equal(parsed.configVersion, 'v12.c06.frozen.1.0.0');
  }
});

test('WP-F01/F02/F03: 121 upstream assets inventoried, realm boundary & content counts frozen', () => {
  const a01 = readFrozen('01-content06-global-authority.json');
  const a02 = readFrozen('02-design-source-manifest.json');
  const a04 = readFrozen('04-worldview-and-realm-boundary.json');
  const a05 = readFrozen('05-endgame-map-registry.json');
  const a06 = readFrozen('06-exploration-node-config.json');
  const a07 = readFrozen('07-main-quest-config.json');
  const a08 = readFrozen('08-side-quest-config.json');
  const a09 = readFrozen('09-puzzle-and-stage-config.json');

  assert.equal(a01.productionWiringStatus.wiredInProductionSource, false);
  assert.equal(a01.productionWiringStatus.productionRuntimeVerifiedClaimed, false);
  assert.equal(a02.totalUpstreamAssets, 121);
  assert.equal(REALMS.length, 30);
  assert.equal(a04.realmBoundary.openBeyondJidaoPlayerBreakthrough, false);
  assert.equal(a05.totalC06Maps, 9);
  assert.equal(a05.legacyCompatMapId, 'endgame_beyond_jidao_domain');
  assert.equal(a06.totalNodes, 88);
  assert.deepEqual(a06.countsByType, { main: 32, side: 24, hidden: 16, repeat: 16 });
  assert.equal(a07.totalMainQuests, 8);
  assert.equal(a08.totalSideQuests, 12);
  assert.equal(a09.totalPuzzles, 8);
  assert.equal(a09.totalStages, 32);
});

test('WP-F04/F05: D04-A02 & D04-A03 formally closed and integer settlement exact', () => {
  const a10 = readFrozen('10-map-and-authority-dependency-graph.json');
  const a11 = readFrozen('11-purification-zone-certification-config.json');
  const a12 = readFrozen('12-purification-idle-config.json');
  const a13 = readFrozen('13-purification-integer-settlement-config.json');

  assert.equal(a10.dagVerification.acyclic, true);
  assert.equal(a10.dagVerification.danglingDeps, 0);
  assert.equal(a10.dagVerification.unreachableCount, 0);
  assert.equal(a10.dagVerification.purificationIndependentOfCoffin, true);
  assert.equal(a10.dagVerification.exQ08RequiresExQ04ExQ05ExQ06ViaExQ07, true);
  assert.equal(a10.dagVerification.threeEraOrderFree, true);
  assert.deepEqual(a11.separatedAuthorityFlags, [
    'zoneAccess',
    'zoneCombat',
    'purificationIdleCert',
    'bossDefeatedRecord',
  ]);
  assert.deepEqual(
    a12.tiers.map((t: any) => t.attrPointsPerHour),
    [325, 500, 800, 1200]
  );
  assert.equal(a13.conservationVerification.every((c: any) => c.conserved && c.finalCarryAfter60 === 0), true);
});

test('WP-F08/F09/F10: Unified 176-row reward registry, exact 100,000 pts budget, materials & 510 pill cap', () => {
  const a18 = readFrozen('18-unified-reward-source-registry.json');
  const a19 = readFrozen('19-once-and-repeat-reward-budget.json');
  const a20 = readFrozen('20-material-registry.json');
  const a21 = readFrozen('21-origin-refinement-recipe-config.json');
  const a22 = readFrozen('22-beyond-pill-cap-and-cost-config.json');

  assert.equal(a18.finalTotalRows, 176);
  assert.equal(a18.oneTimeRowCount, 136);
  assert.equal(a18.repeatRowCount, 40);
  assert.equal(a18.legacyC05RegistryPreserved.rows, 157);
  assert.equal(a18.legacyC05RegistryPreserved.oneTimeBudgetPoints, 34730);
  assert.equal(a19.c06OneTimeTotalPoints, 100000);
  assert.equal(a19.c06OneTimeTotalUnits, 1000000);
  assert.equal(a19.copperCoffinFirstClearPoints, 24000);
  assert.equal(a19.otherOneTimePoints, 76000);
  assert.equal(a20.newMaterialsCount, 5);
  assert.equal(a21.resourceGraphAcyclic, true);
  assert.equal(a21.zeroLoopArbitrage, true);
  assert.equal(a22.totalCap, 510);
  assert.deepEqual(a22.full510TotalCost, { shard: 30600, law: 16100, wandao: 11350 });
  assert.equal(VOLUME12_DAO_TRACE_MAX, 150);
  assert.equal(V12_STRENGTHENING_MAX_LEVEL, 20);
});

test('WP-F07/F11~F16: Region bosses, Copper Coffin 4 tiers, 6 terminal gear, resonance, +20 strengthening & achievements', () => {
  const a16 = readFrozen('16-region-boss-stat-config.json');
  const a23 = readFrozen('23-copper-coffin-tier-stat-config.json');
  const a27 = readFrozen('27-copper-coffin-reward-and-respawn-config.json');
  const a28 = readFrozen('28-terminal-equipment-stat-config.json');
  const a29 = readFrozen('29-terminal-equipment-drop-and-exchange-config.json');
  const a30 = readFrozen('30-terminal-equipment-resonance-config.json');
  const a31 = readFrozen('31-terminal-equipment-strengthening-config.json');
  const a33 = readFrozen('33-achievement-and-memorial-config.json');

  assert.equal(a16.bosses[0].frozenStats.hp, 1.45e31);
  assert.equal(a16.bosses[3].frozenStats.hp, 1.7e32);
  assert.equal(a23.tiers[0].hp, 1.8e31);
  assert.equal(a23.tiers[3].hp, 9.8e32);
  assert.deepEqual(a27.tiers.map((t: any) => t.marks), [1, 3, 8, 20]);
  assert.deepEqual(a27.tiers.map((t: any) => t.sharedRespawnSec), [3600, 5400, 7200, 10800]);
  assert.equal(a28.piecesCount, 6);
  assert.equal(a29.totalExchangeMarks, 275);
  assert.equal(a29.duplicateSalvageMarks, 0);
  assert.equal(a30.cumulativeMaxPct, 0.25);
  assert.equal(a30.appliesPreMPanelOnly, true);
  assert.deepEqual(a31.sixPiecesTotalToPlus20, { essence: 12000, shard: 9000, law: 7500, wandao: 1800 });
  assert.equal(a33.newAchievementsCount, 12);
  assert.equal(a33.legacyV12BaseAchievementBackfill.totalCopper, 295000000);
  assert.equal(a33.legacyV12BaseAchievementBackfill.totalNormalAttrPoints, 510);
});

test('WP-F17/F19/F20/F22: D04-A01 zero-negative-balance ledger, prod ID reconciliation, anchors & IMPL-0~E handoff', () => {
  const a34 = readFrozen('34-legal-growth-resource-flow-validation.json');
  const a37 = readFrozen('37-production-id-reconciliation.json');
  const a38 = readFrozen('38-historical-anchor-ledger.json');
  const a39 = readFrozen('39-implementation-work-package-handoff.json');

  assert.equal(a34.evidenceGrade, 'THEORETICAL_PROJECTION');
  assert.equal(a34.productionNaturalReplayClaimed, false);
  assert.equal(a34.singleActivitySlotEnforced, true);
  assert.equal(a34.parallelDualActivityForbidden, true);
  assert.equal(a34.negativeBalanceEventCount, 0);
  assert.ok(a34.eventLedger.length >= 15);
  for (const ev of a34.eventLedger) {
    for (const val of Object.values(ev.closingBalance)) {
      assert.ok(typeof val === 'number' && Number.isFinite(val) && val >= 0);
    }
  }

  assert.equal(a37.classification.newMapIds.length, 9);
  for (const id of a37.classification.newMapIds) {
    assert.equal(Object.prototype.hasOwnProperty.call(MAPS, id), false, `New map collides with MAPS: ${id}`);
  }
  for (const id of [...a37.classification.newMaterialIds, ...a37.classification.newEquipmentIds]) {
    assert.equal(Object.prototype.hasOwnProperty.call(ITEMS, id), false, `New item collides with ITEMS: ${id}`);
  }

  assert.equal(a38.totalAnchors, 15);
  for (const closedId of ['D04-A01', 'D04-A02', 'D04-A03']) {
    const found = a38.anchors.find((a: any) => a.id === closedId);
    assert.equal(found?.status, 'CLOSED_IN_FROZEN_CONFIG_01');
  }
  assert.deepEqual(
    a39.workPackages.map((w: any) => w.id),
    ['IMPL-0', 'IMPL-A', 'IMPL-B', 'IMPL-C', 'IMPL-D', 'IMPL-E']
  );
  assert.equal(a39.impl0NotStartedHere, true);
});

test('Git protection baseline: main untouched & zero tracked production/upstream files modified', () => {
  const mainSha = execFileSync('git', ['rev-parse', 'main'], { cwd: ROOT, encoding: 'utf8' }).trim();
  assert.equal(mainSha, 'c795116671eca35e4986c8c38813f89dac7d8079');
  const modifiedTracked = execFileSync('git', ['diff', '--name-only'], { cwd: ROOT, encoding: 'utf8' })
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);
  assert.deepEqual(modifiedTracked, []);
});
