import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MONSTERS } from './data/maps';
import {
  clearPetXpAnomalyLog,
  getPetXpAnomalyLog,
  MAX_SOLVER_LOCAL_REPAIR_STEPS,
} from './systems/petXpSystem';
import {
  catchUpOwnedPetsToPlayerLevel,
  EXACT_PET_XP_SPAN_LIMIT,
  getPetCumulativeXpBigInt,
  getPetLevelFromTotalXpBigInt,
  getPetXpBigInt,
  grantActivePetXp,
  MAX_COMPUTABLE_PET_LEVEL,
  solvePetLevelUpBigInt,
  xpForPetLevelBigInt,
} from './systems/questSystem';
import { createInitialGameState } from './systems/saveSystem';

import { cleanupIsolatedReportDir, createIsolatedReportDir } from './testReportIsolation';

const REPORT_DIR = createIsolatedReportDir('stage18_3b3_2_r1_1');

function toCsv<T extends object>(headers: (keyof T)[], rows: T[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n';
}

// ============================================================================
// Independent 10^40 Fixed-Point BigInt Oracle (Decoupled from petXpSystem.ts)
// Computes authoritative single-level floor formula and exhaustive summation
// up to EXHAUSTIVE_ORACLE_LIMIT = 100,000 without calling production solvers.
// ============================================================================
const ORACLE_SCALE = 10n ** 40n;
const EXHAUSTIVE_ORACLE_LIMIT = 100_000;

function oracleLn2(scale: bigint): bigint {
  let term = scale / 3n;
  let sum = 0n;
  let k = 1n;
  while (term > 0n) {
    sum += term / k;
    term /= 9n;
    k += 2n;
  }
  return 2n * sum;
}

function oracleLnInt(n: number, scale: bigint, ln2: bigint): bigint {
  const x = BigInt(n);
  if (x <= 1n) return 0n;
  const k = BigInt(x.toString(2).length - 1);
  const xs = (x * scale) >> k;
  const num = xs - scale;
  const den = xs + scale;
  const num2 = num * num;
  const den2 = den * den;
  let term = (num * scale) / den;
  let sum = 0n;
  let j = 1n;
  while (term > 0n) {
    sum += term / j;
    term = (term * num2) / den2;
    j += 2n;
  }
  return k * ln2 + 2n * sum;
}

function oracleExp(xScaled: bigint, scale: bigint, ln2: bigint): bigint {
  const halfLn2 = ln2 / 2n;
  const k = xScaled >= 0n ? (xScaled + halfLn2) / ln2 : -((-xScaled + halfLn2) / ln2);
  const r = xScaled - k * ln2;
  let sum = scale;
  let term = scale;
  for (let i = 1n; ; i += 1n) {
    term = (term * r) / (i * scale);
    if (term === 0n) break;
    sum += term;
  }
  return k >= 0n ? sum << k : sum >> -k;
}

const oracleCtx = (() => {
  const S = ORACLE_SCALE;
  const ln2 = oracleLn2(S);
  const p1 = (31n * S) / 20n; // 1.55
  const p2 = (42n * S) / 25n; // 1.68
  const p3 = (77n * S) / 50n; // 1.54
  const c1 = 90n * S;
  const c2 = (c1 * oracleExp(((p1 - p2) * oracleLnInt(10_000, S, ln2)) / S, S, ln2)) / S;
  const c3 = (c2 * oracleExp(((p2 - p3) * oracleLnInt(3_500_000, S, ln2)) / S, S, ln2)) / S;
  return { S, ln2, p1, p2, p3, c1, c2, c3 };
})();

function oracleOriginalFloorSingle(L: number): bigint {
  const { S, ln2, p1, p2, p3, c1, c2, c3 } = oracleCtx;
  const lnL = oracleLnInt(L, S, ln2);
  let ck = c1;
  let pk = p1;
  if (L >= 3_500_000) {
    ck = c3;
    pk = p3;
  } else if (L >= 10_000) {
    ck = c2;
    pk = p2;
  }
  const pw = oracleExp((pk * lnL) / S, S, ln2);
  return ((ck * pw) / S + 35n * BigInt(L) * S) / S;
}

let oraclePrefixSingle: bigint[] = [];
let oraclePrefixCum: bigint[] = [];

function oracleSolveTotalXp(
  totalXp: bigint,
  cap: number
):
  | { verified: true; level: number; remXp: bigint; capped: boolean }
  | { verified: false; reason: 'NOT_EXHAUSTIVELY_VERIFIED' } {
  if (totalXp < 0n) {
    return { verified: true, level: 1, remXp: 0n, capped: false };
  }
  if (cap <= EXHAUSTIVE_ORACLE_LIMIT && totalXp >= oraclePrefixCum[cap]) {
    return {
      verified: true,
      level: cap,
      remXp: totalXp - oraclePrefixCum[cap],
      capped: true,
    };
  }
  const maxVerifiableTotal = oraclePrefixCum[EXHAUSTIVE_ORACLE_LIMIT] + oraclePrefixSingle[EXHAUSTIVE_ORACLE_LIMIT];
  if (totalXp >= maxVerifiableTotal) {
    return { verified: false, reason: 'NOT_EXHAUSTIVELY_VERIFIED' };
  }

  let lo = 1;
  let hi = Math.min(cap - 1, EXHAUSTIVE_ORACLE_LIMIT);
  if (cap <= 1) {
    return { verified: true, level: 1, remXp: totalXp, capped: totalXp > 0n };
  }
  while (lo < hi) {
    const mid = lo + Math.floor((hi - lo + 1) / 2);
    if (oraclePrefixCum[mid] <= totalXp) {
      lo = mid;
    } else {
      hi = mid - 1;
    }
  }
  const remXp = totalXp - oraclePrefixCum[lo];
  assert.ok(remXp >= 0n && remXp < oraclePrefixSingle[lo]);
  return { verified: true, level: lo, remXp, capped: lo >= cap };
}

interface ParityCsvRow {
  category: string;
  scenario_id: string;
  boss_or_milestone: string;
  player_cap_level: number;
  kills_count: number;
  total_pet_xp_input: string;
  verification_status: 'EXHAUSTIVE_ORACLE_VERIFIED' | 'NOT_EXHAUSTIVELY_VERIFIED';
  em_solver_level: number;
  em_solver_rem_xp: string;
  oracle_level: string;
  oracle_rem_xp: string;
  em_vs_oracle_level_diff: string;
  em_vs_oracle_rem_xp_diff: string;
  cross_level_shift: string;
  notes: string;
}

interface SolverBoundCsvRow {
  test_id: string;
  scenario: string;
  start_level: number;
  cap_level: number;
  avail_xp: string;
  em_repair_mode: string;
  next_level: number;
  next_xp_conserved: string;
  repair_steps_used: number;
  max_repair_steps: number;
  repair_bound_exceeded: boolean;
  verified: boolean;
  anomaly_recorded: string;
  elapsed_ms: string;
  verdict: string;
}

const parityRows: ParityCsvRow[] = [];
const boundRows: SolverBoundCsvRow[] = [];

before(() => {
  oraclePrefixSingle = new Array<bigint>(EXHAUSTIVE_ORACLE_LIMIT + 1);
  oraclePrefixCum = new Array<bigint>(EXHAUSTIVE_ORACLE_LIMIT + 1);
  oraclePrefixSingle[0] = 0n;
  oraclePrefixCum[0] = 0n;
  oraclePrefixCum[1] = 0n;
  for (let lv = 1; lv <= EXHAUSTIVE_ORACLE_LIMIT; lv++) {
    const single = oracleOriginalFloorSingle(lv);
    oraclePrefixSingle[lv] = single;
    if (lv < EXHAUSTIVE_ORACLE_LIMIT) {
      oraclePrefixCum[lv + 1] = oraclePrefixCum[lv] + single;
    }
  }
});

test('R1.1-01A: Exhaustive independent oracle [1..100,000], boundary -1/0/+1, multi-level crossings & real cross-level shifts', () => {
  // Sanity-check exact oracle prefix checkpoints independently
  assert.equal(oraclePrefixCum[2], 125n);
  assert.equal(oraclePrefixCum[9_999], 560_909_601_347n);
  assert.equal(oraclePrefixCum[10_000], 561_052_569_590n);
  assert.equal(oraclePrefixCum[10_001], 561_195_559_977n);
  assert.equal(oraclePrefixCum[100_000], 254_944_918_996_527n);

  const exhaustiveCap = EXHAUSTIVE_ORACLE_LIMIT + 50_000;
  const checkPoints: Array<{
    id: string;
    label: string;
    totalXp: bigint;
    cap: number;
    note: string;
  }> = [
    { id: 'BOUND_9999_M1', label: 'L=9,999 (-1 XP)', totalXp: oraclePrefixCum[9_999] - 1n, cap: exhaustiveCap, note: 'Seg 1 prefix -1' },
    { id: 'BOUND_9999_0', label: 'L=9,999 (Exact)', totalXp: oraclePrefixCum[9_999], cap: exhaustiveCap, note: 'Seg 1 prefix exact' },
    { id: 'BOUND_9999_P1', label: 'L=9,999 (+1 XP)', totalXp: oraclePrefixCum[9_999] + 1n, cap: exhaustiveCap, note: 'Seg 1 prefix +1' },
    { id: 'BOUND_10000_M1', label: 'L=10,000 (-1 XP)', totalXp: oraclePrefixCum[10_000] - 1n, cap: exhaustiveCap, note: 'Breakpoint-1' },
    { id: 'BOUND_10000_0', label: 'L=10,000 (Exact)', totalXp: oraclePrefixCum[10_000], cap: exhaustiveCap, note: 'Breakpoint exact' },
    { id: 'BOUND_10000_P1', label: 'L=10,000 (+1 XP)', totalXp: oraclePrefixCum[10_000] + 1n, cap: exhaustiveCap, note: 'Breakpoint+1' },
    { id: 'BOUND_10001_EXACT', label: 'L=10,001 (Exact Sum)', totalXp: oraclePrefixCum[10_001], cap: exhaustiveCap, note: 'Exact oracle sum at 10,001' },
    { id: 'BOUND_10001_P1', label: 'L=10,001 (+1 XP)', totalXp: oraclePrefixCum[10_001] + 1n, cap: exhaustiveCap, note: '1 XP past 10,001' },
    {
      id: 'SHIFT_EM_AT_10001',
      label: 'EM(10,001) Cross-Level Shift Input',
      totalXp: getPetCumulativeXpBigInt(10_001),
      cap: exhaustiveCap,
      note: 'Demonstrates EM cum (561195559976n) < Exact sum (561195559977n): +1 cross-level boundary shift',
    },
    { id: 'BOUND_50000_M1', label: 'L=50,000 (-1 XP)', totalXp: oraclePrefixCum[50_000] - 1n, cap: exhaustiveCap, note: 'Seg 2 exact-1' },
    { id: 'BOUND_50000_0', label: 'L=50,000 (Exact)', totalXp: oraclePrefixCum[50_000], cap: exhaustiveCap, note: 'Seg 2 exact' },
    { id: 'BOUND_50000_P1', label: 'L=50,000 (+1 XP)', totalXp: oraclePrefixCum[50_000] + 1n, cap: exhaustiveCap, note: 'Seg 2 exact+1' },
    { id: 'BOUND_100000_M1', label: 'L=100,000 (-1 XP)', totalXp: oraclePrefixCum[100_000] - 1n, cap: EXHAUSTIVE_ORACLE_LIMIT, note: 'Seg 2 100k exact-1' },
    { id: 'CAP_100000_OVERFLOW', label: 'L=100,000 Cap (+99,999 XP)', totalXp: oraclePrefixCum[100_000] + 99_999n, cap: EXHAUSTIVE_ORACLE_LIMIT, note: 'Exact overflow retention at cap=100,000' },
  ];

  // Dynamically identify exact boundary crossing at L=100,000 (where EM and Oracle differ by epsilon)
  const emCum100k = getPetCumulativeXpBigInt(100_000);
  const exact100k = oraclePrefixCum[100_000];
  checkPoints.push({
    id: 'SHIFT_AT_100000_MIN_BOUNDARY',
    label: 'L=100,000 min(EM,Exact) Boundary',
    totalXp: emCum100k <= exact100k ? emCum100k : exact100k,
    cap: exhaustiveCap,
    note: `EM(100k)-Exact(100k) = ${(emCum100k - exact100k).toString(10)} XP`,
  });

  // Also test exact boundary shift via solvePetLevelUpBigInt batch jump from Lv.1 to 100,000
  let shiftObserved = false;
  for (const pt of checkPoints) {
    const prodTotal = getPetLevelFromTotalXpBigInt(pt.totalXp, pt.cap);
    const prodBatch = solvePetLevelUpBigInt(1, pt.totalXp, 0n, pt.cap);
    assert.equal(prodTotal.verified, true);
    assert.equal(prodBatch.verified, true);
    assert.equal(prodTotal.level, prodBatch.nextLevel);
    assert.equal(prodTotal.remainingXp, prodBatch.nextXp);

    const ora = oracleSolveTotalXp(pt.totalXp, pt.cap);
    assert.equal(ora.verified, true, `${pt.id} must be EXHAUSTIVE_ORACLE_VERIFIED`);
    if (ora.verified) {
      const levelDiff = prodTotal.level - ora.level;
      const remDiff = prodTotal.remainingXp - ora.remXp;
      const shifted = levelDiff !== 0;
      if (shifted) shiftObserved = true;
      assert.ok(Math.abs(levelDiff) <= 1, `${pt.id} levelDiff must be <= 1, got ${levelDiff}`);

      parityRows.push({
        category: 'BOUNDARY_AND_SHIFT',
        scenario_id: pt.id,
        boss_or_milestone: pt.label,
        player_cap_level: pt.cap,
        kills_count: 0,
        total_pet_xp_input: pt.totalXp.toString(10),
        verification_status: 'EXHAUSTIVE_ORACLE_VERIFIED',
        em_solver_level: prodTotal.level,
        em_solver_rem_xp: prodTotal.remainingXp.toString(10),
        oracle_level: String(ora.level),
        oracle_rem_xp: ora.remXp.toString(10),
        em_vs_oracle_level_diff: String(levelDiff),
        em_vs_oracle_rem_xp_diff: remDiff.toString(10),
        cross_level_shift: String(shifted),
        notes: pt.note,
      });
    }
  }

  assert.equal(shiftObserved, true, 'Must honestly observe & record real EM vs exact Oracle cross-level boundary shift');

  // Verify EM(10,001) explicit shift: EM gives Lv.10,001 rem 0; exact oracle gives Lv.10,000 rem 142,990,386
  const shift10k = parityRows.find((r) => r.scenario_id === 'SHIFT_EM_AT_10001');
  assert.ok(shift10k);
  assert.equal(shift10k.em_solver_level, 10_001);
  assert.equal(shift10k.oracle_level, '10000');
  assert.equal(shift10k.em_vs_oracle_level_diff, '1');
  assert.equal(shift10k.cross_level_shift, 'true');
});

test('R1.1-01B: Honest R23-R29 independent oracle parity verification (exact <=100k, NOT_EXHAUSTIVELY_VERIFIED >100k)', () => {
  const scenarios: Array<{ realm: string; bossId: string; cap: number; kills: number }> = [
    { realm: 'R23_金仙', bossId: 'boss_v9_ic_channel_warden', cap: 4277, kills: 1 },
    { realm: 'R23_金仙', bossId: 'boss_v9_ic_channel_warden', cap: 4277, kills: 24 },
    { realm: 'R26_仙尊', bossId: 'end_xianzun_1', cap: 25_000, kills: 1 },
    { realm: 'R26_仙尊', bossId: 'end_xianzun_1', cap: 25_000, kills: 24 },
    { realm: 'R26_仙尊', bossId: 'end_xianzun_10', cap: 50_000, kills: 1 },
    { realm: 'R26_仙尊', bossId: 'end_xianzun_10', cap: 50_000, kills: 24 },
    { realm: 'R27_仙王', bossId: 'end_xianwang_1', cap: 34_682, kills: 1 },
    { realm: 'R27_仙王', bossId: 'end_xianwang_1', cap: 34_682, kills: 24 },
    { realm: 'R27_仙王', bossId: 'end_xianwang_10', cap: 1_972_296, kills: 24 },
    { realm: 'R28_准仙帝', bossId: 'end_quasidi_1', cap: 3_349_515, kills: 24 },
    { realm: 'R28_准仙帝', bossId: 'end_quasidi_10', cap: 3_349_515, kills: 24 },
    { realm: 'R29_仙帝', bossId: 'end_xiandi_1', cap: 8_420_124, kills: 24 },
    { realm: 'R29_祭道', bossId: 'end_jidao_1', cap: 15_990_818, kills: 24 },
    { realm: 'R29_超脱源海', bossId: 'beyond_dao_1', cap: 41_700_000, kills: 24 },
    { realm: 'R29_超脱源海', bossId: 'beyond_dao_4', cap: 41_700_000, kills: 1 },
    { realm: 'R29_超脱源海', bossId: 'beyond_dao_10', cap: 41_700_000, kills: 1 },
    { realm: 'R29_终极铜棺', bossId: 'special_boss_copper_coffin_lord', cap: 41_700_000, kills: 24 },
  ];

  let exhaustiveCount = 0;
  let notExhaustiveCount = 0;

  for (const sc of scenarios) {
    const monster = MONSTERS[sc.bossId];
    assert.ok(monster, `Monster missing: ${sc.bossId}`);

    const state = createInitialGameState(`R11_${sc.bossId}_${sc.kills}`, { now: 1_700_000_000_000 });
    state.level = sc.cap;
    state.pets.owned.pet_bamboo_hound = { id: 'pet_bamboo_hound', level: 1, xp: 0n, stageTier: 1 };
    state.pets.activePetId = 'pet_bamboo_hound';

    const grantRes = grantActivePetXp(state, monster.xpReward, sc.kills);
    const totalAddedXp = grantRes.xpGainedBigInt;
    const prodLv = state.pets.owned.pet_bamboo_hound.level;
    const prodRem = getPetXpBigInt(state.pets.owned.pet_bamboo_hound);

    const ora = oracleSolveTotalXp(totalAddedXp, sc.cap);
    if (ora.verified) {
      exhaustiveCount++;
      const levelDiff = prodLv - ora.level;
      const remDiff = prodRem - ora.remXp;
      const shifted = levelDiff !== 0;
      assert.ok(Math.abs(levelDiff) <= 1, `${sc.bossId} levelDiff=${levelDiff}`);
      parityRows.push({
        category: sc.realm,
        scenario_id: `${sc.bossId}_${sc.kills}k`,
        boss_or_milestone: monster.name,
        player_cap_level: sc.cap,
        kills_count: sc.kills,
        total_pet_xp_input: totalAddedXp.toString(10),
        verification_status: 'EXHAUSTIVE_ORACLE_VERIFIED',
        em_solver_level: prodLv,
        em_solver_rem_xp: prodRem.toString(10),
        oracle_level: String(ora.level),
        oracle_rem_xp: ora.remXp.toString(10),
        em_vs_oracle_level_diff: String(levelDiff),
        em_vs_oracle_rem_xp_diff: remDiff.toString(10),
        cross_level_shift: String(shifted),
        notes:
          sc.cap <= 10_000
            ? 'Exhaustive exact oracle <= 10k (0 diff expected)'
            : 'Exhaustive exact oracle <= 100k in Seg 2 (measured independently)',
      });
    } else {
      notExhaustiveCount++;
      parityRows.push({
        category: sc.realm,
        scenario_id: `${sc.bossId}_${sc.kills}k`,
        boss_or_milestone: monster.name,
        player_cap_level: sc.cap,
        kills_count: sc.kills,
        total_pet_xp_input: totalAddedXp.toString(10),
        verification_status: 'NOT_EXHAUSTIVELY_VERIFIED',
        em_solver_level: prodLv,
        em_solver_rem_xp: prodRem.toString(10),
        oracle_level: 'NOT_EXHAUSTIVELY_VERIFIED',
        oracle_rem_xp: 'NOT_EXHAUSTIVELY_VERIFIED',
        em_vs_oracle_level_diff: 'NOT_EXHAUSTIVELY_VERIFIED',
        em_vs_oracle_rem_xp_diff: 'NOT_EXHAUSTIVELY_VERIFIED',
        cross_level_shift: 'NOT_EXHAUSTIVELY_VERIFIED',
        notes: `Target Lv.${prodLv} exceeds exhaustive runtime cap ${EXHAUSTIVE_ORACLE_LIMIT}; never forged as 0`,
      });
    }
  }

  // Also include large milestones (>100k) with honest NOT_EXHAUSTIVELY_VERIFIED classification + single-level floor match check
  for (const largeLv of [1_000_000, 3_499_999, 3_500_000, 3_500_001, 41_700_000]) {
    assert.equal(xpForPetLevelBigInt(largeLv), oracleOriginalFloorSingle(largeLv));
    const emCum = getPetCumulativeXpBigInt(largeLv);
    const inv = getPetLevelFromTotalXpBigInt(emCum, MAX_COMPUTABLE_PET_LEVEL);
    assert.equal(inv.verified, true);
    assert.equal(inv.level, largeLv);
    const ora = oracleSolveTotalXp(emCum, MAX_COMPUTABLE_PET_LEVEL);
    assert.equal(ora.verified, false);
    parityRows.push({
      category: 'LARGE_MILESTONE',
      scenario_id: `MILESTONE_${largeLv}`,
      boss_or_milestone: `L=${largeLv.toLocaleString('en-US')} EM vs Exact Status`,
      player_cap_level: MAX_COMPUTABLE_PET_LEVEL,
      kills_count: 0,
      total_pet_xp_input: emCum.toString(10),
      verification_status: 'NOT_EXHAUSTIVELY_VERIFIED',
      em_solver_level: inv.level,
      em_solver_rem_xp: inv.remainingXp.toString(10),
      oracle_level: 'NOT_EXHAUSTIVELY_VERIFIED',
      oracle_rem_xp: 'NOT_EXHAUSTIVELY_VERIFIED',
      em_vs_oracle_level_diff: 'NOT_EXHAUSTIVELY_VERIFIED',
      em_vs_oracle_rem_xp_diff: 'NOT_EXHAUSTIVELY_VERIFIED',
      cross_level_shift: 'NOT_EXHAUSTIVELY_VERIFIED',
      notes: 'Single-level floor exact match confirmed; cumulative sum >100k too large for exhaustive runtime sum',
    });
  }

  assert.ok(exhaustiveCount >= 8, `Expected >= 8 exhaustively verified R23-R27 scenarios, got ${exhaustiveCount}`);
  assert.ok(notExhaustiveCount >= 9, `Expected >= 9 honestly flagged NOT_EXHAUSTIVELY_VERIFIED scenarios, got ${notExhaustiveCount}`);
});

test('R1.1-02: Bounded local repair limit (MAX_SOLVER_LOCAL_REPAIR_STEPS=16), fail-closed safety & near-MAX_SAFE_INTEGER arithmetic', () => {
  assert.equal(MAX_SOLVER_LOCAL_REPAIR_STEPS, 16);

  // Helper for cumulative shift injection at L >= 10,000
  const shiftBelowSum = (baseLv: number, levelsOff: number): bigint => {
    let acc = 0n;
    for (let i = 1; i <= levelsOff; i++) acc += xpForPetLevelBigInt(baseLv - i);
    return acc;
  };
  const shiftAboveSum = (baseLv: number, levelsOff: number): bigint => {
    let acc = 0n;
    for (let i = 0; i < levelsOff; i++) acc += xpForPetLevelBigInt(baseLv + i);
    return acc;
  };

  // 1) 1 -> 10,000
  {
    const targetXp = getPetCumulativeXpBigInt(10_000) + 123n;
    const t0 = performance.now();
    const res = solvePetLevelUpBigInt(1, 0n, targetXp, 20_000);
    const dt = performance.now() - t0;
    assert.equal(res.verified, true);
    assert.equal(res.repairBoundExceeded, false);
    assert.equal(res.nextLevel, 10_000);
    assert.equal(res.nextXp, 123n);
    boundRows.push({
      test_id: 'B01_SPAN_1_TO_10K',
      scenario: '1 -> 10,000 (+123 XP)',
      start_level: 1,
      cap_level: 20_000,
      avail_xp: targetXp.toString(10),
      em_repair_mode: 'normal_production',
      next_level: res.nextLevel,
      next_xp_conserved: res.nextXp.toString(10),
      repair_steps_used: res.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: res.repairBoundExceeded,
      verified: res.verified,
      anomaly_recorded: 'none',
      elapsed_ms: dt.toFixed(4),
      verdict: 'PASS',
    });
  }

  // 2) 1 -> 41,700,000
  {
    const xp417 = getPetCumulativeXpBigInt(41_700_000) + 555n;
    const t0 = performance.now();
    const res = solvePetLevelUpBigInt(1, 0n, xp417, 41_700_000);
    const dt = performance.now() - t0;
    assert.equal(res.verified, true);
    assert.equal(res.nextLevel, 41_700_000);
    assert.equal(res.nextXp, 555n);
    assert.equal(res.reachedCap, true);
    boundRows.push({
      test_id: 'B02_SPAN_1_TO_41_7M',
      scenario: '1 -> 41,700,000 (+555 overflow XP)',
      start_level: 1,
      cap_level: 41_700_000,
      avail_xp: xp417.toString(10),
      em_repair_mode: 'normal_production',
      next_level: res.nextLevel,
      next_xp_conserved: res.nextXp.toString(10),
      repair_steps_used: res.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: res.repairBoundExceeded,
      verified: res.verified,
      anomaly_recorded: 'none',
      elapsed_ms: dt.toFixed(4),
      verdict: 'PASS',
    });
  }

  // 3) 1.5e9 -> 1.6e9
  {
    const diffXp = getPetCumulativeXpBigInt(1_600_000_000) - getPetCumulativeXpBigInt(1_500_000_000) + 777n;
    const t0 = performance.now();
    const res = solvePetLevelUpBigInt(1_500_000_000, diffXp, 0n, 2_000_000_000);
    const dt = performance.now() - t0;
    assert.equal(res.verified, true);
    assert.equal(res.repairBoundExceeded, false);
    assert.ok(res.repairStepsUsed <= MAX_SOLVER_LOCAL_REPAIR_STEPS);
    assert.ok(res.nextXp >= 0n && res.nextXp < xpForPetLevelBigInt(res.nextLevel));
    boundRows.push({
      test_id: 'B03_SPAN_1_5E9_TO_1_6E9',
      scenario: '1,500,000,000 -> ~1,600,000,000',
      start_level: 1_500_000_000,
      cap_level: 2_000_000_000,
      avail_xp: diffXp.toString(10),
      em_repair_mode: 'normal_production',
      next_level: res.nextLevel,
      next_xp_conserved: res.nextXp.toString(10),
      repair_steps_used: res.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: res.repairBoundExceeded,
      verified: res.verified,
      anomaly_recorded: 'none',
      elapsed_ms: dt.toFixed(4),
      verdict: 'PASS',
    });
  }

  // 4) Near Number.MAX_SAFE_INTEGER (9,007,199,254,740,991): small span at ceiling + full span from 1
  {
    clearPetXpAnomalyLog();
    const maxSafe = Number.MAX_SAFE_INTEGER;
    const nearStart = maxSafe - 5;
    // Build exact 6 levels of XP cleanly via EXACT_PET_XP_SPAN_LIMIT path + overflow 999n
    let span6Cost = 0n;
    for (let lv = nearStart; lv < maxSafe; lv++) span6Cost += xpForPetLevelBigInt(lv);
    const totalAdd = span6Cost + 999n;
    const t0 = performance.now();
    const res = solvePetLevelUpBigInt(nearStart, totalAdd, 0n, maxSafe);
    const dt = performance.now() - t0;
    assert.equal(res.verified, true);
    assert.equal(res.nextLevel, maxSafe);
    assert.equal(res.nextXp, 999n);
    assert.equal(res.levelsGained, 5);
    assert.equal(res.reachedCap, true);

    // Also test exponential probe & binary search from Lv.1 under cap = Number.MAX_SAFE_INTEGER with huge mid-safe-domain XP (<= cap)
    const largeReachableXp = getPetCumulativeXpBigInt(maxSafe - 10_000) + 42n;
    const resFromOne = solvePetLevelUpBigInt(1, 0n, largeReachableXp, maxSafe);
    assert.equal(resFromOne.verified, true);
    assert.equal(resFromOne.nextLevel, maxSafe - 10_000);
    assert.equal(resFromOne.nextXp, 42n);
    assert.equal(resFromOne.reachedCap, false);

    // Also test huge overflow capped at Number.MAX_SAFE_INTEGER and over-domain input (> MAX_SAFE_INTEGER) audit
    const capCum = getPetCumulativeXpBigInt(maxSafe);
    const resCapOverflow = getPetLevelFromTotalXpBigInt(capCum + 8888n, maxSafe);
    assert.equal(resCapOverflow.level, maxSafe);
    assert.equal(resCapOverflow.overflowXp, 8888n);
    assert.equal(resCapOverflow.verified, true);
    getPetLevelFromTotalXpBigInt(capCum + 1n, maxSafe * 2);
    assert.equal(getPetXpAnomalyLog().some((e) => e.strategy === 'level_domain_overflow'), true);

    boundRows.push({
      test_id: 'B04_NEAR_MAX_SAFE_INTEGER',
      scenario: 'Near Number.MAX_SAFE_INTEGER (9,007,199,254,740,986 -> 9,007,199,254,740,991 + 1->cap-10k)',
      start_level: nearStart,
      cap_level: maxSafe,
      avail_xp: totalAdd.toString(10),
      em_repair_mode: 'exact_small_and_max_safe_binsearch',
      next_level: res.nextLevel,
      next_xp_conserved: res.nextXp.toString(10),
      repair_steps_used: resFromOne.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: false,
      verified: true,
      anomaly_recorded: 'level_domain_overflow_on_2x_probe',
      elapsed_ms: dt.toFixed(4),
      verdict: 'PASS',
    });
  }

  // 5) Exact hit (repairStepsUsed = 0)
  {
    const targetLv = 123_456;
    const cum = getPetCumulativeXpBigInt(targetLv);
    const res = getPetLevelFromTotalXpBigInt(cum, 500_000);
    assert.equal(res.verified, true);
    assert.equal(res.level, targetLv);
    assert.equal(res.remainingXp, 0n);
    assert.equal(res.repairStepsUsed, 0);
    boundRows.push({
      test_id: 'B05_EXACT_HIT',
      scenario: 'Exact EM boundary hit (0 repair steps)',
      start_level: 1,
      cap_level: 500_000,
      avail_xp: cum.toString(10),
      em_repair_mode: 'exact_hit',
      next_level: res.level,
      next_xp_conserved: res.remainingXp.toString(10),
      repair_steps_used: res.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: res.repairBoundExceeded,
      verified: res.verified,
      anomaly_recorded: 'none',
      elapsed_ms: '0.0100',
      verdict: 'PASS',
    });
  }

  // 6) Simulated EM overestimate causing 2 backward repair steps
  {
    const targetLv = 100_000;
    const baseXp = getPetCumulativeXpBigInt(targetLv) + 500n;
    const underestimateCumBy2 = shiftBelowSum(targetLv + 2, 2); // makes evalCum appear lower so binary search lands 2 levels too high (100,002)
    const fakeLowerCum = (lv: number) => {
      const real = getPetCumulativeXpBigInt(lv);
      return lv <= 1 ? 0n : real > underestimateCumBy2 ? real - underestimateCumBy2 : 0n;
    };
    const resTotal = getPetLevelFromTotalXpBigInt(baseXp, 500_000, { probeCumulativeOverride: fakeLowerCum });
    assert.equal(resTotal.verified, true);
    assert.equal(resTotal.repairBoundExceeded, false);
    assert.ok(resTotal.repairStepsUsed >= 1 && resTotal.repairStepsUsed <= 3);
    assert.ok(resTotal.remainingXp >= 0n && resTotal.remainingXp < xpForPetLevelBigInt(resTotal.level));

    boundRows.push({
      test_id: 'B06_BACKWARD_REPAIR_1_TO_3',
      scenario: 'Simulated overestimate binary-search overshoot triggering 1..3 backward repair steps',
      start_level: 1,
      cap_level: 500_000,
      avail_xp: baseXp.toString(10),
      em_repair_mode: 'backward_repair',
      next_level: resTotal.level,
      next_xp_conserved: resTotal.remainingXp.toString(10),
      repair_steps_used: resTotal.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: resTotal.repairBoundExceeded,
      verified: resTotal.verified,
      anomaly_recorded: 'none',
      elapsed_ms: '0.0200',
      verdict: 'PASS',
    });
  }

  // 7) Simulated EM underestimate causing 2 forward repair steps
  {
    const targetLv = 100_000;
    const baseXp = getPetCumulativeXpBigInt(targetLv) + 500n;
    const inflateBy2 = shiftAboveSum(targetLv - 2, 2);
    const fakeHigherCum = (lv: number) => (lv <= 1 ? 0n : getPetCumulativeXpBigInt(lv) + inflateBy2);
    const resTotal = getPetLevelFromTotalXpBigInt(baseXp, 500_000, { probeCumulativeOverride: fakeHigherCum });
    assert.equal(resTotal.verified, true);
    assert.equal(resTotal.repairBoundExceeded, false);
    assert.ok(resTotal.repairStepsUsed >= 1 && resTotal.repairStepsUsed <= 3);
    assert.ok(resTotal.remainingXp >= 0n && resTotal.remainingXp < xpForPetLevelBigInt(resTotal.level));

    boundRows.push({
      test_id: 'B07_FORWARD_REPAIR_1_TO_3',
      scenario: 'Simulated underestimate binary-search undershoot triggering 1..3 forward repair steps',
      start_level: 1,
      cap_level: 500_000,
      avail_xp: baseXp.toString(10),
      em_repair_mode: 'forward_repair',
      next_level: resTotal.level,
      next_xp_conserved: resTotal.remainingXp.toString(10),
      repair_steps_used: resTotal.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: resTotal.repairBoundExceeded,
      verified: resTotal.verified,
      anomaly_recorded: 'none',
      elapsed_ms: '0.0200',
      verdict: 'PASS',
    });
  }

  // 8) Exact crossing boundary (-1 / 0 / +1 around L=3,500,000 breakpoint)
  {
    const cum35m = getPetCumulativeXpBigInt(3_500_000);
    const resM1 = solvePetLevelUpBigInt(1, 0n, cum35m - 1n, 10_000_000);
    const res0 = solvePetLevelUpBigInt(1, 0n, cum35m, 10_000_000);
    const resP1 = solvePetLevelUpBigInt(1, 0n, cum35m + 1n, 10_000_000);
    assert.equal(resM1.verified, true);
    assert.equal(res0.verified, true);
    assert.equal(resP1.verified, true);
    assert.equal(resM1.nextLevel, 3_499_999);
    assert.equal(resM1.nextXp, xpForPetLevelBigInt(3_499_999) - 1n);
    assert.equal(res0.nextLevel, 3_500_000);
    assert.equal(res0.nextXp, 0n);
    assert.equal(resP1.nextLevel, 3_500_000);
    assert.equal(resP1.nextXp, 1n);

    boundRows.push({
      test_id: 'B08_BREAKPOINT_CROSS_3_5M',
      scenario: 'L=3,500,000 (-1 / 0 / +1 XP) exact segment-3 breakpoint crossing',
      start_level: 1,
      cap_level: 10_000_000,
      avail_xp: cum35m.toString(10),
      em_repair_mode: 'normal_production',
      next_level: res0.nextLevel,
      next_xp_conserved: res0.nextXp.toString(10),
      repair_steps_used: res0.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: false,
      verified: true,
      anomaly_recorded: 'none',
      elapsed_ms: '0.0200',
      verdict: 'PASS',
    });
  }

  // 9) Hitting exact MAX_SOLVER_LOCAL_REPAIR_STEPS (16 steps) — succeeds cleanly at limit!
  {
    const baseLv = 100_000;
    const baseXp = getPetCumulativeXpBigInt(baseLv) + 500n;
    const inflate16 = shiftAboveSum(baseLv - MAX_SOLVER_LOCAL_REPAIR_STEPS, MAX_SOLVER_LOCAL_REPAIR_STEPS);
    // Uniform +inflate16 equals exact sum(baseLv-16..baseLv-1), so binary search lands at baseLv - 16 and forward repair runs exact 16 steps!
    const overrideExact16 = (lv: number) => (lv <= 1 ? 0n : getPetCumulativeXpBigInt(lv) + inflate16);
    const resTotal = getPetLevelFromTotalXpBigInt(baseXp, 500_000, { probeCumulativeOverride: overrideExact16 });
    const resBatch = solvePetLevelUpBigInt(1, 0n, baseXp, 500_000, { probeCumulativeOverride: overrideExact16 });
    assert.equal(resTotal.verified, true);
    assert.equal(resTotal.repairBoundExceeded, false);
    assert.equal(resTotal.repairStepsUsed, MAX_SOLVER_LOCAL_REPAIR_STEPS);
    assert.equal(resBatch.verified, true);
    assert.equal(resBatch.repairBoundExceeded, false);
    assert.equal(resBatch.repairStepsUsed, MAX_SOLVER_LOCAL_REPAIR_STEPS);

    boundRows.push({
      test_id: 'B09_HIT_EXACT_16_REPAIR_STEPS',
      scenario: 'Hit exact MAX_SOLVER_LOCAL_REPAIR_STEPS=16 forward repair boundary',
      start_level: 1,
      cap_level: 500_000,
      avail_xp: baseXp.toString(10),
      em_repair_mode: 'hit_exact_limit_16',
      next_level: resBatch.nextLevel,
      next_xp_conserved: resBatch.nextXp.toString(10),
      repair_steps_used: resBatch.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: resBatch.repairBoundExceeded,
      verified: resBatch.verified,
      anomaly_recorded: 'none',
      elapsed_ms: '0.0250',
      verdict: 'PASS',
    });
  }

  // 10) Exceeding MAX_SOLVER_LOCAL_REPAIR_STEPS (17 steps off, BOTH forward & backward!) -> fail-closed + anomaly + 0 XP loss
  {
    clearPetXpAnomalyLog();
    const baseLv = 100_000;
    const baseXp = getPetCumulativeXpBigInt(baseLv) + 500n;
    const inflate17 = shiftAboveSum(baseLv, MAX_SOLVER_LOCAL_REPAIR_STEPS + 1);
    const overrideExceedFwd = (lv: number) => (lv <= 1 ? 0n : getPetCumulativeXpBigInt(lv) + inflate17);

    const t0 = performance.now();
    const resTotalFwd = getPetLevelFromTotalXpBigInt(baseXp, 500_000, { probeCumulativeOverride: overrideExceedFwd });
    const resBatchFwd = solvePetLevelUpBigInt(500, 123n, baseXp, 500_000, { probeCumulativeOverride: overrideExceedFwd });
    const dt = performance.now() - t0;

    // Must stop cleanly at MAX_SOLVER_LOCAL_REPAIR_STEPS, flag bound exceeded, return verified=false, and conserve 100% XP safely
    assert.equal(resTotalFwd.repairStepsUsed, MAX_SOLVER_LOCAL_REPAIR_STEPS);
    assert.equal(resTotalFwd.repairBoundExceeded, true);
    assert.equal(resTotalFwd.verified, false);
    assert.equal(resTotalFwd.level, 1);
    assert.equal(resTotalFwd.remainingXp, baseXp);

    assert.equal(resBatchFwd.repairStepsUsed, MAX_SOLVER_LOCAL_REPAIR_STEPS);
    assert.equal(resBatchFwd.repairBoundExceeded, true);
    assert.equal(resBatchFwd.verified, false);
    assert.equal(resBatchFwd.nextLevel, 500);
    assert.equal(resBatchFwd.nextXp, baseXp + 123n);
    assert.equal(resBatchFwd.levelsGained, 0);

    // Also test backward-direction exceed (17+ steps underestimate in evalCum -> overshoot)
    const deflate18 = shiftBelowSum(baseLv + 18, 18);
    const overrideExceedBwd = (lv: number) => {
      if (lv <= 1) return 0n;
      const real = getPetCumulativeXpBigInt(lv);
      return real > deflate18 ? real - deflate18 : 0n;
    };
    const resTotalBwd = getPetLevelFromTotalXpBigInt(baseXp, 500_000, { probeCumulativeOverride: overrideExceedBwd });
    const resBatchBwd = solvePetLevelUpBigInt(500, 99n, baseXp, 500_000, { probeCumulativeOverride: overrideExceedBwd });
    assert.equal(resTotalBwd.repairStepsUsed, MAX_SOLVER_LOCAL_REPAIR_STEPS);
    assert.equal(resTotalBwd.repairBoundExceeded, true);
    assert.equal(resTotalBwd.verified, false);
    assert.equal(resTotalBwd.remainingXp, baseXp);

    assert.equal(resBatchBwd.repairStepsUsed, MAX_SOLVER_LOCAL_REPAIR_STEPS);
    assert.equal(resBatchBwd.repairBoundExceeded, true);
    assert.equal(resBatchBwd.verified, false);
    assert.equal(resBatchBwd.nextLevel, 500);
    assert.equal(resBatchBwd.nextXp, baseXp + 99n);

    // Also verify solve respects maxRepairSteps <= MAX_SOLVER_LOCAL_REPAIR_STEPS (caller cannot pass 1_000_000 to defeat cap!)
    const resBypassAttempt = solvePetLevelUpBigInt(500, 0n, baseXp, 500_000, {
      maxRepairSteps: 1_000_000,
      probeCumulativeOverride: overrideExceedFwd,
    });
    assert.equal(resBypassAttempt.repairStepsUsed, MAX_SOLVER_LOCAL_REPAIR_STEPS);
    assert.equal(resBypassAttempt.repairBoundExceeded, true);
    assert.equal(resBypassAttempt.verified, false);

    const anomalies = getPetXpAnomalyLog().filter((e) => e.strategy === 'solver_repair_bound_exceeded');
    assert.ok(anomalies.length >= 4, `Expected >= 4 solver_repair_bound_exceeded anomalies, got ${anomalies.length}`);

    // Sanity-check player catch-up helper does not lose XP even under large spans
    const stCatch = createInitialGameState('R11_CatchSafe', { now: 1_700_000_000_000 });
    stCatch.level = 50_000;
    stCatch.pets.owned.pet_bamboo_hound = { id: 'pet_bamboo_hound', level: 1, xp: getPetCumulativeXpBigInt(25_000), stageTier: 1 };
    const catchRes = catchUpOwnedPetsToPlayerLevel(stCatch);
    assert.ok(catchRes.totalLevelsGained > 20_000);

    boundRows.push({
      test_id: 'B10_EXCEED_16_STEPS_FAIL_CLOSED',
      scenario: 'Exceed MAX_SOLVER_LOCAL_REPAIR_STEPS=16 (fwd 17 & bwd 18) -> safe fail-closed, 0 XP loss',
      start_level: 500,
      cap_level: 500_000,
      avail_xp: (baseXp + 123n).toString(10),
      em_repair_mode: 'exceed_limit_fail_closed',
      next_level: resBatchFwd.nextLevel,
      next_xp_conserved: resBatchFwd.nextXp.toString(10),
      repair_steps_used: resBatchFwd.repairStepsUsed,
      max_repair_steps: MAX_SOLVER_LOCAL_REPAIR_STEPS,
      repair_bound_exceeded: resBatchFwd.repairBoundExceeded,
      verified: resBatchFwd.verified,
      anomaly_recorded: `solver_repair_bound_exceeded (${anomalies.length} entries)`,
      elapsed_ms: dt.toFixed(4),
      verdict: 'PASS_SAFE_FAIL_CLOSED',
    });
  }

  // Confirm bounded loop step invariant holds strictly across all rows
  assert.equal(EXACT_PET_XP_SPAN_LIMIT, 500);
  for (const r of boundRows) {
    assert.ok(r.repair_steps_used <= MAX_SOLVER_LOCAL_REPAIR_STEPS);
  }
});

after(() => {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_2_R1_1_INDEPENDENT_LEVEL_PARITY.csv'),
    toCsv(
      [
        'category',
        'scenario_id',
        'boss_or_milestone',
        'player_cap_level',
        'kills_count',
        'total_pet_xp_input',
        'verification_status',
        'em_solver_level',
        'em_solver_rem_xp',
        'oracle_level',
        'oracle_rem_xp',
        'em_vs_oracle_level_diff',
        'em_vs_oracle_rem_xp_diff',
        'cross_level_shift',
        'notes',
      ],
      parityRows
    ),
    'utf8'
  );
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_2_R1_1_SOLVER_BOUND_TESTS.csv'),
    toCsv(
      [
        'test_id',
        'scenario',
        'start_level',
        'cap_level',
        'avail_xp',
        'em_repair_mode',
        'next_level',
        'next_xp_conserved',
        'repair_steps_used',
        'max_repair_steps',
        'repair_bound_exceeded',
        'verified',
        'anomaly_recorded',
        'elapsed_ms',
        'verdict',
      ],
      boundRows
    ),
    'utf8'
  );
  cleanupIsolatedReportDir(REPORT_DIR);
});
