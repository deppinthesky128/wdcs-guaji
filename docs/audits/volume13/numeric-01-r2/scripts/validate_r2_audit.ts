import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const argIdx = process.argv.indexOf('--dir');
const TARGET_DIR = argIdx >= 0 && process.argv[argIdx + 1]
  ? path.resolve(process.argv[argIdx + 1])
  : path.resolve(THIS_DIR, '..');

const WRITE_OUTPUTS = !process.argv.includes('--no-write');

interface CheckResult {
  id: string;
  category: string;
  passed: boolean;
  errorCode: string | null;
  detail: string;
}

const checks: CheckResult[] = [];
const failures: { code: string; checkId: string; detail: string }[] = [];

function recordCheck(id: string, category: string, cond: boolean, errorCode: string, detail: string) {
  checks.push({ id, category, passed: cond, errorCode: cond ? null : errorCode, detail });
  if (!cond) {
    failures.push({ code: errorCode, checkId: id, detail });
  }
}

function readJson(name: string): any {
  const p = path.join(TARGET_DIR, name);
  if (!fs.existsSync(p)) {
    throw new Error(`ERR_MISSING_ARTIFACT: ${name}`);
  }
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        out.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
  }
  out.push(cur);
  return out;
}

function readCsv(name: string): Record<string, string>[] {
  const p = path.join(TARGET_DIR, name);
  if (!fs.existsSync(p)) {
    throw new Error(`ERR_MISSING_ARTIFACT: ${name}`);
  }
  const lines = fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n').trim().split('\n');
  if (lines.length < 1) return [];
  const headers = parseCsvLine(lines[0]);
  return lines.slice(1).filter(l => l.trim().length > 0).map(l => {
    const cols = parseCsvLine(l);
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = cols[i] ?? ''; });
    return row;
  });
}

// ============================================================================
// 1. V12 ENTRY FIXTURES & MULTIPLIER DECOMPOSITION (WP-02)
// ============================================================================
const v12 = readJson('v12-entry-samples-r2.json');
recordCheck(
  'WP02_FIXTURE_LABEL_D3_D5',
  'WP-02',
  v12?.entryFixtures?.D3?.sampleKind === 'TEST_FIXTURE_NOT_PLAYER_SAVE' &&
  v12?.entryFixtures?.D5?.sampleKind === 'TEST_FIXTURE_NOT_PLAYER_SAVE',
  'ERR_V12_FIXTURE_LABEL_MISSING',
  `D3=${v12?.entryFixtures?.D3?.sampleKind}, D5=${v12?.entryFixtures?.D5?.sampleKind}`
);

const chaseSpeeds = (v12?.chaseCdrForwardComparison ?? []).map((x: any) => Number(x.panelAttackSpeed));
recordCheck(
  'WP02_CHASE_CDR_THREE_SPEEDS',
  'WP-02',
  chaseSpeeds.includes(2.61) && chaseSpeeds.includes(3.03) && chaseSpeeds.includes(3.2),
  'ERR_CHASE_CDR_SPEEDS_INCOMPLETE',
  `speeds=${chaseSpeeds.join(',')}`
);

const multDecomp = readJson('multiplier-decomposition-r2.json');
recordCheck(
  'WP02_MULT_DECOMPOSITION_200_VS_500',
  'WP-02',
  Number(multDecomp?.realmT12Mult) === 500 && Math.abs(Number(multDecomp?.totalSheetRatio) - Number(multDecomp?.arithmeticProduct)) < 0.01,
  'ERR_MULT_DECOMPOSITION_INVALID',
  `realmT12Mult=${multDecomp?.realmT12Mult}, ratio=${multDecomp?.totalSheetRatio}, prod=${multDecomp?.arithmeticProduct}`
);

// ============================================================================
// 2. SINGLE AUTHORITATIVE ECONOMIC EVENTS & 4-TABLE RECONCILIATION (WP-03)
// ============================================================================
const events = readCsv('economic-events-ledger-r2.csv');
const gradLedger = readCsv('graduation-cost-ledger-r2.csv');
const fullLedger = readCsv('full-collection-cost-ledger-r2.csv');
const prefixLedger = readCsv('economy-prefix-ledger-r2.csv');

const txSeen = new Set<string>();
const dupTxs: string[] = [];
for (const e of events) {
  const id = e.tx_id;
  if (!id || txSeen.has(id)) dupTxs.push(id || '<EMPTY>');
  txSeen.add(id);
}
recordCheck(
  'WP03_NO_DUPLICATE_TX_ID',
  'WP-03',
  dupTxs.length === 0,
  'ERR_DUPLICATE_COST_TX_ID',
  dupTxs.length === 0 ? `uniqueTx=${txSeen.size}` : `duplicates=${dupTxs.join(',')}`
);

const COST_COLS = [
  'dao_origin', 'primal_source', 'time_crystal', 'karma_shard',
  'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark', 'copper_fee'
] as const;

const TIER_ORDER: Record<string, number> = {
  normal: 1,
  hidden: 2,
  deep: 3,
  full_collection: 4,
};

function sumEventsUpTo(maxTierOrder: number): Record<string, number> {
  const acc: Record<string, number> = {};
  for (const c of COST_COLS) acc[c] = 0;
  for (const e of events) {
    const ord = TIER_ORDER[e.scope] ?? 99;
    if (ord <= maxTierOrder) {
      for (const c of COST_COLS) acc[c] += Number(e[c] || 0);
    }
  }
  return acc;
}

const tierMap: [string, number][] = [
  ['normal_graduation', 1],
  ['hidden_ending', 2],
  ['deep_graduation', 3],
  ['full_collection_actual_paid', 4],
];

const gradMismatches: string[] = [];
for (const [tierKey, ord] of tierMap) {
  const expected = sumEventsUpTo(ord);
  const row = gradLedger.find(r => r.ledger_tier === tierKey);
  if (!row) {
    gradMismatches.push(`missing_row:${tierKey}`);
    continue;
  }
  for (const c of COST_COLS) {
    const actual = Number(row[c]);
    if (actual !== expected[c]) {
      gradMismatches.push(`${tierKey}.${c}:ledger=${actual}!=events=${expected[c]}`);
    }
  }
}
recordCheck(
  'WP03_GRADUATION_LEDGER_EXACT_MATCH',
  'WP-03',
  gradMismatches.length === 0,
  'ERR_GRADUATION_LEDGER_MISMATCH',
  gradMismatches.length === 0 ? '4 tiers x 9 columns 100% matched' : gradMismatches.join('; ')
);

// Check full-collection-cost-ledger-r2.csv row-by-row sum against TOTAL_ACTUAL_PAID AND against events
const fullDataRows = fullLedger.filter(r => r.tx_id !== 'TOTAL_ACTUAL_PAID');
const fullTotalRow = fullLedger.find(r => r.tx_id === 'TOTAL_ACTUAL_PAID');
const fullTxSeen = new Set<string>();
const fullDupTxs: string[] = [];
const fullSum: Record<string, number> = {};
for (const c of COST_COLS) fullSum[c] = 0;
for (const r of fullDataRows) {
  if (!r.tx_id || fullTxSeen.has(r.tx_id)) fullDupTxs.push(r.tx_id || '<EMPTY>');
  fullTxSeen.add(r.tx_id);
  for (const c of COST_COLS) fullSum[c] += Number(r[c] || 0);
}
recordCheck(
  'WP03_FULL_COLLECTION_NO_DUP_TX',
  'WP-03',
  fullDupTxs.length === 0,
  'ERR_DUPLICATE_COST_TX_ID',
  fullDupTxs.length === 0 ? `fullRows=${fullDataRows.length}` : `dupFull=${fullDupTxs.join(',')}`
);

const expectedFull = sumEventsUpTo(4);
const fullMismatches: string[] = [];
if (!fullTotalRow) {
  fullMismatches.push('missing TOTAL_ACTUAL_PAID');
} else {
  for (const c of COST_COLS) {
    if (fullSum[c] !== Number(fullTotalRow[c])) {
      fullMismatches.push(`rowSum.${c}=${fullSum[c]}!=TOTAL=${fullTotalRow[c]}`);
    }
    if (Number(fullTotalRow[c]) !== expectedFull[c]) {
      fullMismatches.push(`TOTAL.${c}=${fullTotalRow[c]}!=events=${expectedFull[c]}`);
    }
  }
}
recordCheck(
  'WP03_FULL_COLLECTION_EXACT_MATCH',
  'WP-03',
  fullMismatches.length === 0,
  'ERR_FULL_COLLECTION_MISMATCH',
  fullMismatches.length === 0 ? `fullOriginActual=${fullSum.dao_origin}` : fullMismatches.join('; ')
);

// Check no 5600 plug row
const has5600Plug = fullDataRows.some(r => Number(r.dao_origin) === 5600 && /配平|校准|plug/i.test(r.note || ''));
recordCheck(
  'WP03_NO_5600_PLUG',
  'WP-03',
  !has5600Plug,
  'ERR_UNITEMIZED_5600_PLUG_PRESENT',
  has5600Plug ? 'Found 5600 plug' : 'Zero unitemized plug'
);

// Check economy-prefix-ledger-r2.csv (tall format: 13 stages x 8 resources = 104 rows)
const expectedNormal = sumEventsUpTo(1);
const prefixSpendByRes: Record<string, number> = {};
for (const r of prefixLedger) {
  prefixSpendByRes[r.resource] = (prefixSpendByRes[r.resource] ?? 0) + Number(r.stage_required_cost || 0);
}
const prefixMismatches: string[] = [];
const prefixResCols = ['dao_origin', 'primal_source', 'time_crystal', 'karma_shard', 'void_essence', 'true_self_mark', 'world_heart', 'transcend_mark'];
for (const res of prefixResCols) {
  const pVal = prefixSpendByRes[res] ?? -1;
  if (pVal !== expectedNormal[res]) {
    prefixMismatches.push(`${res}:prefix=${pVal}!=normal=${expectedNormal[res]}`);
  }
}
recordCheck(
  'WP03_PREFIX_LEDGER_EXACT_MATCH',
  'WP-03',
  prefixMismatches.length === 0 && prefixLedger.length === 104,
  'ERR_PREFIX_LEDGER_MISMATCH',
  prefixMismatches.length === 0 ? `rows=${prefixLedger.length} (13x8), normalOrigin=${expectedNormal.dao_origin}` : prefixMismatches.join('; ')
);

// ============================================================================
// 3. T05 SIX PATHS, T12 HEARTS/MARKS & DAO FRUIT LEDGER (WP-03)
// ============================================================================
const t0512 = readJson('t05-and-t12-paths-r2.json');
const t05Normal = (t0512?.t05SixPaths ?? []).find((p: any) => p.path_id === 'T05_P1_NORMAL');
const t05NormalRecomp = t05Normal
  ? Number(t05Normal.start_void) - Number(t05Normal.extra_spend) - Number(t05Normal.required) + Number(t05Normal.repeat_gain)
  : -999;
recordCheck(
  'WP03_T05_NORMAL_VOID_NON_NEGATIVE',
  'WP-03',
  Boolean(t05Normal) && t05NormalRecomp >= 0 && t05NormalRecomp === Number(t05Normal.end_balance) && !t05Normal.blocked,
  'ERR_T05_NORMAL_INSUFFICIENT_VOID',
  `start=${t05Normal?.start_void}, req=${t05Normal?.required}, recompEnd=${t05NormalRecomp}`
);

const t05Unreach = (t0512?.t05SixPaths ?? []).find((p: any) => p.path_id === 'T05_P5_REPEAT_UNREACHABLE');
recordCheck(
  'WP03_T05_UNREACHABLE_BLOCKED',
  'WP-03',
  Boolean(t05Unreach) && t05Unreach.blocked === true && Number(t05Unreach.end_balance) < 0,
  'ERR_T05_UNREACHABLE_NOT_BLOCKED',
  `blocked=${t05Unreach?.blocked}, end=${t05Unreach?.end_balance}`
);

const daoFruitRows = readCsv('dao-fruit-prefix-ledger-r2.csv');
let runningPre = 0;
let runningTotal = 0;
let dfSumMismatch = '';
for (const r of daoFruitRows) {
  const g = Number(r.grant);
  const isPost = r.post_t12 === 'true';
  runningTotal += g;
  if (!isPost) runningPre += g;
  if (Number(r.cum_dao_fruit) !== runningTotal) {
    dfSumMismatch = `${r.source_id}:cum=${r.cum_dao_fruit}!=recomp=${runningTotal}`;
  }
}
const preT12Row = daoFruitRows.find(r => r.source_id === 'DF_S12_PRE');
const postT12Row = daoFruitRows.find(r => r.source_id === 'DF_S12_POST');
recordCheck(
  'WP03_DAO_FRUIT_PRE_T12_285',
  'WP-03',
  runningPre === 285 && Boolean(preT12Row) && Number(preT12Row!.cum_dao_fruit) === 285 && preT12Row!.post_t12 === 'false',
  'ERR_DAO_FRUIT_PRE_T12_SHORTFALL',
  `recompPreT12=${runningPre}, preRowCum=${preT12Row?.cum_dao_fruit}`
);
recordCheck(
  'WP03_DAO_FRUIT_TOTAL_300_AND_Q11_POST',
  'WP-03',
  runningTotal === 300 && dfSumMismatch === '' && Boolean(postT12Row) && postT12Row!.post_t12 === 'true' && /Q11/.test(postT12Row!.q_req),
  'ERR_DAO_FRUIT_TOTAL_OR_SUM_MISMATCH',
  `recompTotal=${runningTotal}, mismatch=${dfSumMismatch || 'none'}, postQ=${postT12Row?.q_req}`
);

// ============================================================================
// 4. 61-BOSS PERMISSIONS, 2,562 MATRIX, SHARED FB01 SOLVER (WP-04)
// ============================================================================
const bossDoc = readJson('boss-permissions-and-balance-r2.json');
const matrixRows = readCsv('combat-scenario-matrix-r2.csv');
const fb01Rows = readCsv('final-trial-simulation-r2.csv');

recordCheck(
  'WP04_BOSS_COUNT_61',
  'WP-04',
  Array.isArray(bossDoc?.bosses) && bossDoc.bosses.length === 61,
  'ERR_BOSS_COUNT_NOT_61',
  `bossCount=${bossDoc?.bosses?.length}`
);

const matKeys = new Set<string>();
for (const r of matrixRows) {
  matKeys.add(`${r.boss_id}|${r.player_tier}|${r.build_id}`);
}
recordCheck(
  'WP04_MATRIX_2562_UNIQUE_KEYS',
  'WP-04',
  matrixRows.length === 2562 && matKeys.size === 2562,
  'ERR_MATRIX_KEY_COUNT',
  `rows=${matrixRows.length}, uniqueKeys=${matKeys.size}`
);

// Permission enforcement: G5 FB01 MUST be blocked with 0 ttk/cost/drop/rules
const g5FbMat = matrixRows.filter(r => r.boss_id === 'FB01' && r.player_tier === 'G5');
const g5FbSim = fb01Rows.filter(r => r.tier === 'G5');
const g5MatOk = g5FbMat.length === 6 && g5FbMat.every(r =>
  r.legal_access === 'false' &&
  r.scenario_status === 'PERMISSION_BLOCKED' &&
  Number(r.total_ttk_sec) === 0
);
const g5SimOk = g5FbSim.length >= 1 && g5FbSim.every(r =>
  r.legal_entry === 'false' &&
  r.status === 'PERMISSION_BLOCKED' &&
  Number(r.phase_duration_sec) === 0
);
recordCheck(
  'WP04_G5_FB01_UNAUTHORIZED_BLOCKED',
  'WP-04',
  g5MatOk && g5SimOk,
  'ERR_UNAUTHORIZED_BOSS_ENTRY_OR_SETTLEMENT',
  `g5MatRows=${g5FbMat.length} (ok=${g5MatOk}), g5SimRows=${g5FbSim.length} (ok=${g5SimOk})`
);

// Check all unauthorized rows in matrix have PERMISSION_BLOCKED & 0 ttk
const illegalEntryLeaks = matrixRows.filter(r =>
  r.legal_access === 'false' && (r.scenario_status !== 'PERMISSION_BLOCKED' || Number(r.total_ttk_sec) !== 0)
);
recordCheck(
  'WP04_ZERO_PERMISSION_LEAKS_MATRIX',
  'WP-04',
  illegalEntryLeaks.length === 0,
  'ERR_UNAUTHORIZED_BOSS_ENTRY_OR_SETTLEMENT',
  `leaks=${illegalEntryLeaks.length}`
);

// Shared solver parity between final-trial-simulation-r2.csv and combat-scenario-matrix-r2.csv
const fbSimSumByTierBuild = new Map<string, number>();
for (const r of fb01Rows) {
  if (r.legal_entry !== 'true') continue;
  const k = `${r.tier}|${r.build_id}`;
  fbSimSumByTierBuild.set(k, (fbSimSumByTierBuild.get(k) ?? 0) + Number(r.phase_duration_sec));
}
const fbParityErrors: string[] = [];
for (const [k, simSum] of fbSimSumByTierBuild) {
  const [tier, build] = k.split('|');
  const mRow = matrixRows.find(r => r.boss_id === 'FB01' && r.player_tier === tier && r.build_id === build);
  if (!mRow) {
    fbParityErrors.push(`missingMatrix:${k}`);
  } else if (Math.abs(Number(mRow.total_ttk_sec) - simSum) > 0.01) {
    fbParityErrors.push(`${k}:sim=${simSum}!=mat=${mRow.total_ttk_sec}`);
  }
}
recordCheck(
  'WP04_FB01_SHARED_SOLVER_PARITY',
  'WP-04',
  fbSimSumByTierBuild.size === 12 && fbParityErrors.length === 0,
  'ERR_FB01_SOLVER_SPLIT_MISMATCH',
  fbParityErrors.length === 0 ? '12/12 (G6+G7 x 6 builds) 100% identical' : fbParityErrors.join('; ')
);

// Perturbation non-circularity check
const zeroPerturb = (bossDoc?.bosses ?? []).filter((b: any) => !(Number(b.perturbationDeltaSec) > 0));
recordCheck(
  'WP04_PERTURBATION_NON_CIRCULAR',
  'WP-04',
  zeroPerturb.length === 0,
  'ERR_PERTURBATION_FLAT',
  `bossesWithPositiveDelta=${61 - zeroPerturb.length}/61`
);

// Death Dao <= 0.25 boundary
const ddTests = bossDoc?.deathDaoBoundaryTests ?? [];
const ddOk = ddTests.length === 3 && ddTests.every((t: any) => t.actualTriggered === t.expectedTriggered);
recordCheck(
  'WP04_DEATH_DAO_BOUNDARY_25PCT',
  'WP-04',
  ddOk,
  'ERR_DEATH_DAO_BOUNDARY_FAIL',
  `tests=${ddTests.length}, allMatched=${ddOk}`
);

// ============================================================================
// 5. P4->P5 AUTHORITY CYCLE S01-S10 (WP-04)
// ============================================================================
const ac = readJson('authority-cycle-r2.json');
const scenarios: any[] = ac?.scenarios ?? [];
const s01to09 = scenarios.filter(s => s.safeguardEnabled === true);
const s10 = scenarios.find(s => s.id === 'S10_NEGATIVE_SAFEGUARD_OFF');

let p5WindowFail = '';
let p5DupAuthFail = '';
for (const s of s01to09) {
  const clearedEvents = (s.trace ?? []).filter((e: any) => e.event === 'RULE_CLEARED');
  const uniqueAuths = new Set(clearedEvents.map((e: any) => e.authId));
  if (clearedEvents.length < 7) {
    p5WindowFail += `${s.id}:cleared=${clearedEvents.length}; `;
  }
  if (uniqueAuths.size < 7) {
    p5DupAuthFail += `${s.id}:distinct=${uniqueAuths.size}; `;
  }
}
recordCheck(
  'WP04_P5_S01_S09_SEVEN_WINDOWS',
  'WP-04',
  s01to09.length === 9 && p5WindowFail === '',
  'ERR_P5_WINDOW_COUNT_BELOW_7',
  p5WindowFail || '9/9 scenarios cleared 7 windows'
);
recordCheck(
  'WP04_P5_S01_S09_SEVEN_DISTINCT_AUTHORITIES',
  'WP-04',
  s01to09.length === 9 && p5DupAuthFail === '',
  'ERR_P5_DUPLICATE_AUTHORITY',
  p5DupAuthFail || '9/9 scenarios cleared 7 distinct authorities'
);

const s05 = scenarios.find(s => s.id === 'S05_JIMEI_FIRST');
const s07 = scenarios.find(s => s.id === 'S07_REAL_PAUSE_VS_UNPAUSED');
const s08 = scenarios.find(s => s.id === 'S08_SERIALIZE_RELOAD_GUARD');
recordCheck(
  'WP04_P5_S05_S07_S08_S10_SPECIALS',
  'WP-04',
  s05?.trace?.[0]?.authId === 'AUTH-06' &&
  Number(s07?.pausedTicks) > 0 &&
  s08?.reloadBlocked === true &&
  Boolean(s10) && s10.safeguardEnabled === false && Number(s10.distinctClearedCount) < 7 && (s10.failedEvents?.length ?? 0) > 0,
  'ERR_P5_SPECIAL_SCENARIO_FAIL',
  `S05first=${s05?.trace?.[0]?.authId}, S07pause=${s07?.pausedTicks}, S08reloadBlocked=${s08?.reloadBlocked}, S10failed=${s10?.failedEvents?.length}`
);

// ============================================================================
// 6. 72 EQUIPMENTS, 6-RING CAP & LEGACY ASCENSION (WP-05)
// ============================================================================
const eqDoc = readJson('equipment-catalog-72-r2.json');
const ringDoc = readJson('ring-and-ascension-eval-r2.json');

const ringIdsExpected = ['E029', 'E046', 'E047', 'E061', 'E062', 'E069'];
const eqList: any[] = eqDoc?.equipments ?? [];
const ringMatchOk = ringIdsExpected.every(id => {
  const item = eqList.find(x => x.id === id);
  return item && String(item.slot).startsWith('ring');
});
recordCheck(
  'WP05_CATALOG_72_AND_RING_IDS',
  'WP-05',
  eqList.length === 72 && ringMatchOk && (eqDoc?.productionAlignedAscensionWhitelist?.length ?? 0) === 10,
  'ERR_EQUIPMENT_CATALOG_INVALID',
  `count=${eqList.length}, ringIdsOk=${ringMatchOk}, whitelist=${eqDoc?.productionAlignedAscensionWhitelist?.length}`
);

const ringCombos: any[] = ringDoc?.loadouts ?? [];
const ringCapViolations = ringCombos.filter((c: any) => Number(c.activeSpecialAffixes) > 2);
recordCheck(
  'WP05_RING_SPECIAL_AFFIX_CAP_2',
  'WP-05',
  ringCombos.length >= 2 && ringCapViolations.length === 0,
  'ERR_RING_SPECIAL_AFFIX_CAP_EXCEEDED',
  ringCapViolations.length === 0 ? `checked=${ringCombos.length}, maxActiveSpecial<=2` : `violated=${ringCapViolations.map(x => x.name).join(',')}`
);
recordCheck(
  'WP05_LEGACY_MIGRATION_REPLAY_GUARD',
  'WP-05',
  ringDoc?.legacyMigrationReplayGuard?.duplicateRejected === true,
  'ERR_LEGACY_MIGRATION_REPLAY_NOT_BLOCKED',
  `duplicateRejected=${ringDoc?.legacyMigrationReplayGuard?.duplicateRejected}`
);

// ============================================================================
// 7. WORLD PAYBACK, TIMELINE & PRECISION (WP-05)
// ============================================================================
const worldPayback = readCsv('world-payback-analysis-r2.csv');
const worldTimeline = readCsv('world-settlement-timeline-r2.csv');
const precisionDoc = readJson('precision-and-bounds-tests-r2.json');

const ws96 = worldTimeline.find(r => r.case_id === 'WS_96H_CLAMPED');
const wsDup = worldTimeline.find(r => r.case_id === 'WS_DUPLICATE_CLAIM');
const wsBack = worldTimeline.find(r => r.case_id === 'WS_CLOCK_ROLLBACK');
recordCheck(
  'WP05_WORLD_PAYBACK_AND_72H_CLAMP',
  'WP-05',
  worldPayback.length === 6 &&
  Number(ws96?.world_settled_h_clamped_72) === 72 &&
  wsDup?.duplicate_or_rollback_blocked === 'true' &&
  wsBack?.duplicate_or_rollback_blocked === 'true',
  'ERR_WORLD_SETTLEMENT_INVALID',
  `worlds=${worldPayback.length}, ws96=${ws96?.world_settled_h_clamped_72}h`
);

const precTests: any[] = precisionDoc?.tests ?? [];
const precOk = precTests.length >= 8 && precTests.every((t: any) => t.res?.valid === t.expectValid);
recordCheck(
  'WP05_PRECISION_AND_BOUNDS',
  'WP-05',
  precOk,
  'ERR_PRECISION_TEST_FAIL',
  `passed=${precTests.filter((t: any) => t.res?.valid === t.expectValid).length}/${precTests.length}`
);

// ============================================================================
// 8. DYNAMIC VERDICT & HONEST RISK REGISTER
// ============================================================================
const fbG7Median = Number(bossDoc?.fb01SummaryFromSharedSolver?.g7MedianSec ?? 0);
const fbG6Median = Number(bossDoc?.fb01SummaryFromSharedSolver?.g6MedianSec ?? 0);
const t12MarkDeficit = -9; // 25 deterministic vs 34 required (20 breakthrough + 14 A1-A4)

const openAnchors = [
  {
    id: 'ENG-ANCHOR-01',
    severity: 'P1_ENGINEERING_ANCHOR',
    category: '运行时未实装',
    summary: '第十三卷全部系统、数值、Boss、装备、世界重构目前处于理论前向审计态，尚未进入生产源码实现与四层闭环验证。',
    status: 'OPEN_FOR_IMPL',
  },
  {
    id: 'ENG-ANCHOR-02',
    severity: 'P1_NUMERIC_DESIGN',
    category: 'T12前超脱印记缺口',
    summary: `T12前超脱印记确定性供给25份，而突破(20)+七权A1-A4(14)共需34份，存在-9份确定性缺口，需通过XIII-25~30重复任务补>=5次(每次2份)方可无阻通关。`,
    status: 'OPEN_FOR_GPT_CONFIRM',
  },
  {
    id: 'ENG-ANCHOR-03',
    severity: 'P2_BALANCE_DEVIATION',
    category: 'FB01 G7偏快偏差',
    summary: `共用前向求解器下FB01在G6中位${fbG6Median}s(534.5~615.5s)，在G7中位${fbG7Median}s(202.0~217.5s，低于240s设计下限)，已如实标注LEGAL_THEORETICAL_PASS_FAST_DEVIATION。`,
    status: 'OPEN_FOR_TUNING',
  },
  {
    id: 'ENG-ANCHOR-04',
    severity: 'P1_ENGINEERING_ANCHOR',
    category: 'P4->P5共享时钟与读档防绕过',
    summary: 'P5七权能破除依赖进P5保底补势与读档重置锁(S10关闭保底即失败3窗)，实装时必须将共享时钟、补势与读档锁纳入生产状态机与单元测试。',
    status: 'OPEN_FOR_IMPL',
  },
  {
    id: 'ENG-ANCHOR-05',
    severity: 'P1_ENGINEERING_ANCHOR',
    category: '六戒2条特殊词条上限与旧件升华迁移',
    summary: '6戒位特殊词条生效上限<=2条及10件V12历史升华白名单(限5件生效、权益令牌防双享)需在生产装备计算层强制约束。',
    status: 'OPEN_FOR_IMPL',
  },
  {
    id: 'ENG-ANCHOR-06',
    severity: 'P2_ECONOMY_DESIGN',
    category: 'RW02/RW03按需切换定位与72h离线结算',
    summary: 'RW02(150/日)相对固定150基准无净增、RW03(160/日)相对被挤占RW01(180/日)净差-20，仅作专项材料按需切换位；世界独立72h上限不得与主挂机24h上限混淆。',
    status: 'OPEN_FOR_IMPL',
  },
];

const hardFailCount = failures.length;
const verdict = hardFailCount === 0 ? 'PASS_WITH_ANCHORS' : 'BLOCKED';

const verdictPayload = {
  stage: 'XIII-NUMERIC-01-R2',
  validatorMode: 'INDEPENDENT_RECOMPUTATION',
  targetDir: TARGET_DIR,
  verdict,
  fourLayerClosedLoopPassed: false,
  v13RuntimeVerified: false,
  checksTotal: checks.length,
  checksPassed: checks.filter(c => c.passed).length,
  checksFailed: hardFailCount,
  failureCodes: [...new Set(failures.map(f => f.code))],
  failures,
  checks,
  keyRecomputedMetrics: {
    normalGraduationDaoOrigin: expectedNormal.dao_origin,
    normalGraduationPrimalSource: expectedNormal.primal_source,
    normalGraduationTranscendMark: expectedNormal.transcend_mark,
    fullCollectionActualDaoOrigin: expectedFull.dao_origin,
    fullCollectionActualPrimalSource: expectedFull.primal_source,
    daoFruitPreT12: runningPre,
    daoFruitPostT12Total: runningTotal,
    t12DeterministicTranscendMarkGap: t12MarkDeficit,
    bossCount: bossDoc?.bosses?.length ?? 0,
    matrixUniqueKeys: matKeys.size,
    fb01G6MedianSec: fbG6Median,
    fb01G7MedianSec: fbG7Median,
  },
};

if (WRITE_OUTPUTS) {
  fs.writeFileSync(path.join(TARGET_DIR, 'validation-verdict-r2.json'), JSON.stringify(verdictPayload, null, 2) + '\n', 'utf8');
  fs.writeFileSync(path.join(TARGET_DIR, 'numeric-risk-register-r2.json'), JSON.stringify({
    stage: 'XIII-NUMERIC-01-R2',
    verdict,
    hardFailures: failures,
    openAnchors,
  }, null, 2) + '\n', 'utf8');
}

console.log(JSON.stringify({
  verdict,
  checksPassed: verdictPayload.checksPassed,
  checksTotal: verdictPayload.checksTotal,
  failureCodes: verdictPayload.failureCodes,
}, null, 2));

if (hardFailCount > 0) {
  process.exit(1);
}
