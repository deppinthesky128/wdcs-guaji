import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import {
  cleanupIsolatedReportDir,
  createIsolatedReportDir,
  HISTORICAL_REPORT_DIR,
  readHistoricalCsvReadOnly,
} from './testReportIsolation';

export const HISTORICAL_STAGE18_3_CSVS: readonly string[] = [
  'STAGE18_3B1_EQUIPMENT_MATERIAL_FLOW.csv',
  'STAGE18_3B1_R28_BOSS_MATRIX.csv',
  'STAGE18_3B1_V2_1_ONLINE_OFFLINE_RNG_PARITY.csv',
  'STAGE18_3B1_V2_1_PET_GROWTH_RESULTS.csv',
  'STAGE18_3B1_V2_1_R1_PET_GROWTH_RESULTS.csv',
  'STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv',
  'STAGE18_3B1_V2_1_STATE_HASH_AUDIT.csv',
  'STAGE18_3B1_V2_BOSS_RESULTS.csv',
  'STAGE18_3B1_V2_COMBAT_PROCESS_PARITY.csv',
  'STAGE18_3B1_V2_EQUIPMENT_CRAFTING.csv',
  'STAGE18_3B1_V2_ONLINE_OFFLINE_OUTCOME_PARITY.csv',
  'STAGE18_3B1_V2_PROGRESSION_EVENTS.csv',
  'STAGE18_3B1_V2_RESOURCE_LEDGER.csv',
  'STAGE18_3B1_V2_STAGE_SNAPSHOTS.csv',
  'STAGE18_3B2_1_PET_ATTRIBUTE_SIMULATION.csv',
  'STAGE18_3B2_1_R29_EXP_SIMULATION.csv',
  'STAGE18_3B2_PET_EXP_BASELINE.csv',
  'STAGE18_3B2_PET_EXP_SCHEME_COMPARISON.csv',
  'STAGE18_3B2_PET_GROWTH_SIMULATION.csv',
  'STAGE18_3B3_1_MIGRATION_RESULTS.csv',
  'STAGE18_3B3_1_PRECISION_PERF_RESULTS.csv',
  'STAGE18_3B3_2_CATCHUP_PERF_RESULTS.csv',
  'STAGE18_3B3_2_CURVE_MILESTONES.csv',
  'STAGE18_3B3_2_ONLINE_OFFLINE_PARITY.csv',
  'STAGE18_3B3_2_R1_1_INDEPENDENT_LEVEL_PARITY.csv',
  'STAGE18_3B3_2_R1_1_SOLVER_BOUND_TESTS.csv',
  'STAGE18_3B3_2_R1_ALGO_FEASIBILITY_BENCH.csv',
  'STAGE18_3B3_2_R1_MATH_VALIDATION.csv',
  'STAGE18_3B3_2_R1_R23_R29_SIMULATION.csv',
  'STAGE18_3B3_2_R23_R29_SIMULATION.csv',
  'STAGE18_3B3_3_REALM_BENCHMARK.csv',
  'STAGE18_3B3_3_TEST_MATRIX.csv',
  'STAGE18_3B3_4_SPECIAL_PET_XP_REWARDS.csv',
  'STAGE18_3B3_4_TEST_MATRIX.csv',
  'STAGE18_3B3_5_ONLINE_OFFLINE_PARITY.csv',
  'STAGE18_3B3_5_PET_GROWTH_MATRIX.csv',
  'STAGE18_3B3_5_R1_1_LEGITIMACY_MATRIX.csv',
  'STAGE18_3B3_5_R1_BUILD_MATRIX.csv',
  'STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv',
  'STAGE18_3B3_5_R1_REAL_KILL_EVENT_LEDGER.csv',
  'STAGE18_3B3_5_R2_REAL_KILL_LEDGER.csv',
  'STAGE18_3B3_5_REALM_BUILD_MATRIX.csv',
  'STAGE18_3B3_5_TEST_MATRIX.csv',
  'STAGE18_3B_MATERIAL_DEPENDENCY.csv',
  'STAGE18_3B_TTK_MATRIX.csv',
];

test('R4-A Historical Baseline Integrity: All 45 Stage 18.3 CSVs exist read-only with valid structure & temp dir isolation holds', () => {
  const actualFiles = fs
    .readdirSync(HISTORICAL_REPORT_DIR)
    .filter((f) => /^STAGE18_3.*\.csv$/.test(f))
    .sort();
  assert.deepEqual(actualFiles, [...HISTORICAL_STAGE18_3_CSVS].sort());
  assert.equal(actualFiles.length, 45);

  for (const filename of HISTORICAL_STAGE18_3_CSVS) {
    const content = readHistoricalCsvReadOnly(filename).trim();
    const lines = content.split('\n');
    assert.ok(lines.length >= 2, `Historical CSV ${filename} must contain header and at least 1 data row`);
    assert.ok(lines[0].includes(','), `Historical CSV ${filename} must have valid CSV header`);
  }

  // Exact structural checks for Stage 18.3 cross-suite baseline CSVs (historical-stage18.3 version)
  const realmBuildRows = readHistoricalCsvReadOnly('STAGE18_3B3_5_REALM_BUILD_MATRIX.csv').trim().split('\n').slice(1);
  assert.equal(realmBuildRows.length, 72);

  const r1LegitRows = readHistoricalCsvReadOnly('STAGE18_3B3_5_R1_LEGITIMACY_MATRIX.csv').trim().split('\n').slice(1);
  assert.equal(r1LegitRows.length, 89);

  const r11LegitRows = readHistoricalCsvReadOnly('STAGE18_3B3_5_R1_1_LEGITIMACY_MATRIX.csv').trim().split('\n').slice(1);
  assert.equal(r11LegitRows.length, 89);

  // Verify isolation helper strictly targets os.tmpdir(), never docs/reports/
  const isoDir = createIsolatedReportDir('integrity-check');
  try {
    assert.ok(isoDir.startsWith(path.resolve(os.tmpdir())));
    assert.equal(isoDir.startsWith(HISTORICAL_REPORT_DIR), false);
    assert.throws(() => cleanupIsolatedReportDir(HISTORICAL_REPORT_DIR), /Refusing to remove/);
  } finally {
    cleanupIsolatedReportDir(isoDir);
  }
  assert.equal(fs.existsSync(isoDir), false);
});
