import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ITEMS } from './data/items';
import { MONSTERS } from './data/maps';
import { PETS } from './data/techniques';
import { createSeededRng } from './stage18_3b1_v2_runner';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import { buildBenchmarkPlayerStateForRealm } from './systems/globalBalanceAuditSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { getDisplayMonster } from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { clearPetXpAnomalyLog, getPetXpAnomalyLog, getPetXpBigInt } from './systems/petXpSystem';
import { getPetCumulativeXpBigInt, getPlayerPetMaxLevel, syncUnlockedMaps } from './systems/questSystem';
import { createInitialGameState, exportEncryptedSave, importEncryptedSave, parseSaveJson, serializeGameStateToJson } from './systems/saveSystem';
import {
  computeDerivedStats,
  computePetBonuses,
  computePetScaleModelB,
  PET_SCALE_MODEL_B_PARAMS,
} from './systems/statsSystem';
import type { CombatStyleId, GameState } from './types';

import { cleanupIsolatedReportDir, createIsolatedReportDir } from './testReportIsolation';

const REPORT_DIR = createIsolatedReportDir('stage18_3b3_3');

function toCsv<T extends object>(headers: (keyof T)[], rows: T[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n';
}

// Independent mathematical reference formula from B-2.1 STAGE18_3B2_1_PET_SCALE_DESIGN.md
function independentModelBRef(level: number, stageTier: number) {
  const tAtk = 1 + 0.30 * (stageTier - 1);
  const tDef = 1 + 0.35 * (stageTier - 1);
  const tHp = 1 + 0.42 * (stageTier - 1);
  const tCult = 1 + 0.10 * (stageTier - 1);
  if (level <= 100) {
    return {
      atk: (1 + 0.15 * (level - 1)) * tAtk,
      def: (1 + 0.16 * (level - 1)) * tDef,
      maxHp: (1 + 0.18 * (level - 1)) * tHp,
      cultivation: (1 + 0.08 * (level - 1)) * tCult,
    };
  }
  const u = level - 100;
  return {
    atk: (15.85 + (220 * Math.pow(u, 0.45)) / (Math.pow(u, 0.45) + 180)) * tAtk,
    def: (16.84 + (260 * Math.pow(u, 0.45)) / (Math.pow(u, 0.45) + 160)) * tDef,
    maxHp: (18.82 + (320 * Math.pow(u, 0.48)) / (Math.pow(u, 0.48) + 150)) * tHp,
    cultivation: (8.92 + (5.08 * Math.pow(u, 0.35)) / (Math.pow(u, 0.35) + 60)) * tCult,
  };
}

interface TestMatrixRow {
  test_group: string;
  case_id: string;
  pet_id: string;
  level: string;
  stage_tier: number;
  scale_atk: string;
  scale_def: string;
  scale_hp: string;
  scale_cult: string;
  qilin_or_pet_cult_mult: string;
  max_rel_formula_diff: string;
  verified: boolean;
  verdict: string;
}

interface RealmBenchmarkRow {
  realm_label: string;
  realm_index: number;
  build_style: CombatStyleId;
  pet_config: string;
  pet_level: number;
  pet_tier: number;
  target_monster_id: string;
  player_atk: string;
  player_def: string;
  player_hp: string;
  cultivation_rate: string;
  cult_mult_vs_nopet: string;
  old_linear_cult_mult: string;
  online_ttk_sec: string;
  online_ttk_delta_pct: string;
  offline_kills_1800s: number;
  offline_ttk_sec: string;
  offline_ttk_delta_pct: string;
  player_survival_ok: boolean;
  verdict: string;
}

const matrixRows: TestMatrixRow[] = [];
const realmRows: RealmBenchmarkRow[] = [];

export interface PerfBenchRecord {
  benchId: string;
  iterations: number;
  elapsedMs: number;
  nsPerOp: number;
  heapDeltaBytes: number;
}
export const perfBenchRecords: PerfBenchRecord[] = [];

test('B33-T1: Continuity across Lv.1-100 & Lv.99->100->101->102 smooth transition', () => {
  const levels = [1, 10, 99, 100, 101, 102];
  let prev = computePetScaleModelB(1, 1);
  assert.equal(prev.atk, 1);
  assert.equal(prev.def, 1);
  assert.equal(prev.maxHp, 1);
  assert.equal(prev.cultivation, 1);

  for (const lv of levels) {
    const s = computePetScaleModelB(lv, 1);
    const ref = independentModelBRef(lv, 1);
    const maxRel = Math.max(
      Math.abs(s.atk - ref.atk) / ref.atk,
      Math.abs(s.def - ref.def) / ref.def,
      Math.abs(s.maxHp - ref.maxHp) / ref.maxHp,
      Math.abs(s.cultivation - ref.cultivation) / ref.cultivation
    );
    assert.ok(maxRel < 1e-13, `Formula diff exceeded at Lv.${lv}: ${maxRel}`);
    assert.equal(s.verified, true);
    if (lv > 1) {
      assert.ok(s.atk > prev.atk && s.def > prev.def && s.maxHp > prev.maxHp && s.cultivation > prev.cultivation);
    }
    prev = s;
    matrixRows.push({
      test_group: 'T1_CONTINUITY',
      case_id: `LV_${lv}_T1`,
      pet_id: 'pet_flame_qilin',
      level: String(lv),
      stage_tier: 1,
      scale_atk: s.atk.toFixed(6),
      scale_def: s.def.toFixed(6),
      scale_hp: s.maxHp.toFixed(6),
      scale_cult: s.cultivation.toFixed(6),
      qilin_or_pet_cult_mult: (1 + PETS.pet_flame_qilin.baseBonuses.cultivationPct * s.cultivation).toFixed(6),
      max_rel_formula_diff: maxRel.toExponential(2),
      verified: s.verified,
      verdict: 'PASS',
    });
  }

  // Verify exact continuity join at L=100 (left limit == right limit, and 100->101->102 marginal step decreases)
  const s99 = computePetScaleModelB(99, 1);
  const s100 = computePetScaleModelB(100, 1);
  const s101 = computePetScaleModelB(101, 1);
  const s102 = computePetScaleModelB(102, 1);
  assert.ok(Math.abs(s100.atk - 15.85) < 1e-12);
  assert.ok(Math.abs(s100.def - 16.84) < 1e-12);
  assert.ok(Math.abs(s100.maxHp - 18.82) < 1e-12);
  assert.ok(Math.abs(s100.cultivation - 8.92) < 1e-12);

  // Cult slope transitions smoothly from 0.08/lv to 5.08*(1/61) ≈ 0.08328 -> 0.0289 at 101->102 (no jump/inversion)
  assert.ok(s102.atk - s101.atk < s101.atk - s100.atk);
  assert.ok(s102.def - s101.def < s101.def - s100.def);
  assert.ok(s102.maxHp - s101.maxHp < s101.maxHp - s100.maxHp);
  assert.ok(s102.cultivation - s101.cultivation < s101.cultivation - s100.cultivation);
  assert.ok(s100.atk - s99.atk > 0.149 && s100.atk - s99.atk < 0.151);
});

test('B33-T2 & T3: 4D parameter differentiation, non-confusion & independent stageTier T1/T2/T3', () => {
  // Confirm PET_SCALE_MODEL_B_PARAMS matches approved spec
  assert.equal(PET_SCALE_MODEL_B_PARAMS.slopes.atk, 0.15);
  assert.equal(PET_SCALE_MODEL_B_PARAMS.slopes.def, 0.16);
  assert.equal(PET_SCALE_MODEL_B_PARAMS.slopes.maxHp, 0.18);
  assert.equal(PET_SCALE_MODEL_B_PARAMS.slopes.cultivation, 0.08);
  assert.equal(PET_SCALE_MODEL_B_PARAMS.stageTierBonus.atk, 0.3);
  assert.equal(PET_SCALE_MODEL_B_PARAMS.stageTierBonus.def, 0.35);
  assert.equal(PET_SCALE_MODEL_B_PARAMS.stageTierBonus.maxHp, 0.42);
  assert.equal(PET_SCALE_MODEL_B_PARAMS.stageTierBonus.cultivation, 0.1);

  for (const lv of [1, 50, 100, 4277, 100_000, 41_700_000]) {
    const t1 = computePetScaleModelB(lv, 1);
    const t2 = computePetScaleModelB(lv, 2);
    const t3 = computePetScaleModelB(lv, 3);
    assert.ok(Math.abs(t2.atk / t1.atk - 1.3) < 1e-12);
    assert.ok(Math.abs(t2.def / t1.def - 1.35) < 1e-12);
    assert.ok(Math.abs(t2.maxHp / t1.maxHp - 1.42) < 1e-12);
    assert.ok(Math.abs(t2.cultivation / t1.cultivation - 1.1) < 1e-12);

    assert.ok(Math.abs(t3.atk / t1.atk - 1.6) < 1e-12);
    assert.ok(Math.abs(t3.def / t1.def - 1.7) < 1e-12);
    assert.ok(Math.abs(t3.maxHp / t1.maxHp - 1.84) < 1e-12);
    assert.ok(Math.abs(t3.cultivation / t1.cultivation - 1.2) < 1e-12);

    if (lv >= 100) {
      // Ensure 4D scales never collapse to a single multiplier
      assert.notEqual(Number(t1.atk.toFixed(4)), Number(t1.def.toFixed(4)));
      assert.notEqual(Number(t1.def.toFixed(4)), Number(t1.maxHp.toFixed(4)));
      assert.notEqual(Number(t1.atk.toFixed(4)), Number(t1.cultivation.toFixed(4)));
    }
  }

  // Verify stageTier is applied ONCE and never repeated across computeDerivedStats or isolated baseBonuses probes
  const syntheticPet = {
    ...PETS.pet_flame_qilin,
    baseBonuses: { atk: 1000, def: 2000, maxHp: 3000, cultivationPct: 0.25, dropRatePct: 0.2 },
  };
  const bT1 = computePetBonuses(syntheticPet, 50, 1);
  const bT3 = computePetBonuses(syntheticPet, 50, 3);
  assert.equal(bT1.atk, Math.round(1000 * (1 + 49 * 0.15)));
  assert.equal(bT1.def, Math.round(2000 * (1 + 49 * 0.16)));
  assert.equal(bT1.maxHp, Math.round(3000 * (1 + 49 * 0.18)));
  assert.ok(Math.abs(bT1.cultivationPct - 0.25 * (1 + 49 * 0.08)) < 1e-12);
  assert.equal(bT3.atk, Math.round(1000 * (1 + 49 * 0.15) * 1.6));
  assert.equal(bT3.def, Math.round(2000 * (1 + 49 * 0.16) * 1.7));
  assert.equal(bT3.maxHp, Math.round(3000 * (1 + 49 * 0.18) * 1.84));
  assert.ok(Math.abs(bT3.cultivationPct - 0.25 * (1 + 49 * 0.08) * 1.2) < 1e-12);
  assert.equal(bT3.dropRatePct, 0.2);

  // Confirm breakthroughs & level catch-ups never auto-promote stageTier
  const s = createInitialGameState('B33_TierFreeze', { now: 1_700_000_000_000 });
  s.level = 5000;
  s.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: getPetCumulativeXpBigInt(5000), stageTier: 1 };
  s.pets.activePetId = 'pet_flame_qilin';
  const st = computeDerivedStats(s);
  assert.equal(s.pets.owned.pet_flame_qilin.stageTier, 1);
  assert.ok(st.atk > 0 && Number.isFinite(st.cultivationRate));

  matrixRows.push({
    test_group: 'T2_T3_STAGE_TIER',
    case_id: 'LV_41_7M_T3',
    pet_id: 'pet_flame_qilin',
    level: '41700000',
    stage_tier: 3,
    scale_atk: computePetScaleModelB(41_700_000, 3).atk.toFixed(6),
    scale_def: computePetScaleModelB(41_700_000, 3).def.toFixed(6),
    scale_hp: computePetScaleModelB(41_700_000, 3).maxHp.toFixed(6),
    scale_cult: computePetScaleModelB(41_700_000, 3).cultivation.toFixed(6),
    qilin_or_pet_cult_mult: (1 + PETS.pet_flame_qilin.baseBonuses.cultivationPct * computePetScaleModelB(41_700_000, 3).cultivation).toFixed(6),
    max_rel_formula_diff: '0.00e+0',
    verified: true,
    verdict: 'PASS',
  });
});

test('B33-T4: High-level asymptotic soft cap, strict monotonicity up to Number.MAX_SAFE_INTEGER & fail-closed guards', () => {
  const highLevels = [
    1,
    10,
    99,
    100,
    101,
    1_000,
    10_000,
    100_000,
    1_000_000,
    41_700_000,
    1_000_000_000,
    Number.MAX_SAFE_INTEGER - 2,
    Number.MAX_SAFE_INTEGER - 1,
    Number.MAX_SAFE_INTEGER,
  ];

  let prevScale = computePetScaleModelB(1, 1);
  let prevBonus = computePetBonuses(PETS.pet_flame_qilin, 1, 1);
  for (const lv of highLevels) {
    const s = computePetScaleModelB(lv, 1);
    const b = computePetBonuses(PETS.pet_flame_qilin, lv, 1);
    const ref = independentModelBRef(lv, 1);
    const maxRel = Math.max(
      Math.abs(s.atk - ref.atk) / ref.atk,
      Math.abs(s.def - ref.def) / ref.def,
      Math.abs(s.maxHp - ref.maxHp) / ref.maxHp,
      Math.abs(s.cultivation - ref.cultivation) / ref.cultivation
    );
    assert.ok(maxRel < 1e-13, `High-level rel diff at Lv.${lv}: ${maxRel}`);
    assert.equal(s.verified, true);
    assert.ok(Number.isFinite(s.atk) && s.atk >= prevScale.atk && s.atk < 235.85);
    assert.ok(Number.isFinite(s.def) && s.def >= prevScale.def && s.def < 276.84);
    assert.ok(Number.isFinite(s.maxHp) && s.maxHp >= prevScale.maxHp && s.maxHp < 338.82);
    assert.ok(Number.isFinite(s.cultivation) && s.cultivation >= prevScale.cultivation && s.cultivation < 14.0);
    assert.ok(Number.isFinite(b.atk) && b.atk >= prevBonus.atk);
    assert.ok(Number.isFinite(b.def) && b.def >= prevBonus.def);
    assert.ok(Number.isFinite(b.maxHp) && b.maxHp >= prevBonus.maxHp);
    assert.ok(Number.isFinite(b.cultivationPct) && b.cultivationPct >= prevBonus.cultivationPct);
    prevScale = s;
    prevBonus = b;

    if (lv >= 10_000 || lv === 1_000) {
      matrixRows.push({
        test_group: 'T4_SOFT_CAP',
        case_id: `LV_${lv}_T1`,
        pet_id: 'pet_flame_qilin',
        level: String(lv),
        stage_tier: 1,
        scale_atk: s.atk.toFixed(6),
        scale_def: s.def.toFixed(6),
        scale_hp: s.maxHp.toFixed(6),
        scale_cult: s.cultivation.toFixed(6),
        qilin_or_pet_cult_mult: (1 + PETS.pet_flame_qilin.baseBonuses.cultivationPct * s.cultivation).toFixed(6),
        max_rel_formula_diff: maxRel.toExponential(2),
        verified: s.verified,
        verdict: 'PASS',
      });
    }
  }

  // Verify diminishing marginal rate above Lv.100 (soft cap convergence)
  const s10k = computePetScaleModelB(10_000, 1);
  const s100k = computePetScaleModelB(100_000, 1);
  const s1m = computePetScaleModelB(1_000_000, 1);
  const s417m = computePetScaleModelB(41_700_000, 1);
  const marginal1 = (s100k.cultivation - s10k.cultivation) / 90_000;
  const marginal2 = (s1m.cultivation - s100k.cultivation) / 900_000;
  const marginal3 = (s417m.cultivation - s1m.cultivation) / 40_700_000;
  assert.ok(marginal1 > marginal2 && marginal2 > marginal3 && marginal3 > 0);

  // Verify T3 asymptotes at Number.MAX_SAFE_INTEGER stay strictly below theoretical limits (4.50x T1, 5.20x T3)
  const sMaxT1 = computePetScaleModelB(Number.MAX_SAFE_INTEGER, 1);
  const sMaxT3 = computePetScaleModelB(Number.MAX_SAFE_INTEGER, 3);
  const qCultMaxT1 = 1 + 0.25 * sMaxT1.cultivation;
  const qCultMaxT3 = 1 + 0.25 * sMaxT3.cultivation;
  assert.ok(qCultMaxT1 > 4.499 && qCultMaxT1 < 4.5);
  assert.ok(qCultMaxT3 > 5.199 && qCultMaxT3 < 5.2);

  // Safe BigInt vs unsafe BigInt / non-finite / negative level / tier fail-closed checks
  clearPetXpAnomalyLog();
  const safeBig = computePetScaleModelB(41_700_000n, 1);
  assert.equal(safeBig.verified, true);
  assert.equal(safeBig.level, 41_700_000);

  const overflowBig = computePetScaleModelB(10n ** 20n, 1, 'T4_bigint_overflow');
  assert.equal(overflowBig.verified, false);
  assert.equal(overflowBig.domainOverflow, true);
  assert.equal(overflowBig.level, Number.MAX_SAFE_INTEGER);
  assert.ok(Number.isFinite(overflowBig.atk) && Number.isFinite(overflowBig.cultivation));

  const nanInput = computePetScaleModelB(Number.NaN, 1, 'T4_nan');
  assert.equal(nanInput.verified, false);
  assert.equal(nanInput.level, 1);

  const infInput = computePetScaleModelB(Number.POSITIVE_INFINITY, 1, 'T4_inf');
  assert.equal(infInput.verified, false);
  assert.equal(infInput.level, 1);

  const badTier = computePetScaleModelB(100, -5, 'T4_bad_tier');
  assert.equal(badTier.verified, false);
  assert.equal(badTier.stageTier, 1);

  const hugeTierOverflow = computePetScaleModelB(100, 1e308, 'T4_huge_tier');
  assert.equal(hugeTierOverflow.verified, false);
  assert.equal(hugeTierOverflow.atk, 1);

  assert.ok(getPetXpAnomalyLog().length >= 5, 'All malformed/overflow inputs must emit anomaly audit records');
});

test('B33-T5: R23-R29 approved anchor verification with real pet_flame_qilin T1 builds', () => {
  const anchors: Array<{
    label: string;
    realmIndex: number;
    petLv: number;
    expectedCenter: number;
    tol: number;
  }> = [
    { label: 'R23_Lv4277_T1', realmIndex: 23, petLv: 4277, expectedCenter: 3.53, tol: 0.02 },
    { label: 'R27_Lv34682_T1', realmIndex: 27, petLv: 34_682, expectedCenter: 3.73, tol: 0.02 },
    { label: 'R27_Lv1972296_T1', realmIndex: 27, petLv: 1_972_296, expectedCenter: 4.15, tol: 0.03 },
    { label: 'R28_Lv3349515_T1', realmIndex: 28, petLv: 3_349_515, expectedCenter: 4.20, tol: 0.02 },
    { label: 'R29_Lv41700000_T1', realmIndex: 29, petLv: 41_700_000, expectedCenter: 4.35, tol: 0.02 },
  ];

  for (const a of anchors) {
    const noPetState = buildBenchmarkPlayerStateForRealm(a.realmIndex, { modEnabled: true });
    noPetState.level = a.petLv;
    noPetState.pets.activePetId = null;
    noPetState.pets.owned = {};

    const withPetState = buildBenchmarkPlayerStateForRealm(a.realmIndex, { modEnabled: true });
    withPetState.level = a.petLv;
    withPetState.pets.owned = {
      pet_flame_qilin: { id: 'pet_flame_qilin', level: a.petLv, xp: 0n, stageTier: 1 },
    };
    withPetState.pets.activePetId = 'pet_flame_qilin';

    const stNoPet = computeDerivedStats(noPetState);
    const stWithPet = computeDerivedStats(withPetState);
    const realCultRatio = stWithPet.cultivationRate / stNoPet.cultivationRate;
    const scale = computePetScaleModelB(a.petLv, 1);
    const theoreticalCultMult = 1 + PETS.pet_flame_qilin.baseBonuses.cultivationPct * scale.cultivation;

    assert.ok(
      Math.abs(theoreticalCultMult - a.expectedCenter) <= a.tol,
      `${a.label} theoreticalCultMult=${theoreticalCultMult.toFixed(4)} vs ${a.expectedCenter}`
    );
    assert.ok(
      Math.abs(realCultRatio - theoreticalCultMult) < 1e-4,
      `${a.label} real stats ratio=${realCultRatio.toFixed(6)} vs formula=${theoreticalCultMult.toFixed(6)}`
    );

    matrixRows.push({
      test_group: 'T5_R23_R29_ANCHORS',
      case_id: a.label,
      pet_id: 'pet_flame_qilin',
      level: String(a.petLv),
      stage_tier: 1,
      scale_atk: scale.atk.toFixed(6),
      scale_def: scale.def.toFixed(6),
      scale_hp: scale.maxHp.toFixed(6),
      scale_cult: scale.cultivation.toFixed(6),
      qilin_or_pet_cult_mult: `${theoreticalCultMult.toFixed(4)} (real=${realCultRatio.toFixed(4)})`,
      max_rel_formula_diff: Math.abs(realCultRatio - theoreticalCultMult).toExponential(2),
      verified: scale.verified,
      verdict: 'PASS',
    });
  }
});

test('B33-T6 & T7: Online/Offline/UI consistency and legacy save compatibility (Lv.99 / 100 / >100 / missing stageTier)', () => {
  // T6: Online vs Offline vs computePetBonuses exact parity across combat and meditation
  const makeParityState = (name: string): GameState => {
    const s = createInitialGameState(name, { now: 1_700_000_000_000 });
    toggleModPack(s, 'perfect_zhetian', true);
    s.stage = 'immortal';
    s.level = 1500;
    s.realmIndex = 18;
    s.xp = 1e10;
    s.baseAttributes = { strength: 5e12, constitution: 5e12, agility: 5e5, boneRoot: 5e5, comprehension: 5e5 };
    s.defeatedBosses.push('bandit_chief', 'mine_guardian', 'stone_golem_king', 'crimson_demon_lord');
    syncUnlockedMaps(s);
    s.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1200, xp: 50_000n, stageTier: 2 };
    s.pets.activePetId = 'pet_flame_qilin';
    const st = computeDerivedStats(s);
    s.currentHp = st.maxHp;
    s.currentQi = st.maxQi;
    return s;
  };

  // UI/panel source == computeDerivedStats source
  const uiProbe = makeParityState('UI_Probe');
  const stWithPet = computeDerivedStats(uiProbe);
  const directBonuses = computePetBonuses(PETS.pet_flame_qilin, 1200, 2);
  uiProbe.pets.activePetId = null;
  const stNoPet = computeDerivedStats(uiProbe);
  assert.ok(Math.abs(stWithPet.cultivationRate / stNoPet.cultivationRate - (1 + directBonuses.cultivationPct)) < 1e-4);

  // Online vs Offline meditation (qiBreathingTrain) + combat parity using same computeDerivedStats -> Model B
  const sMedOn = makeParityState('MedOn');
  const sMedOff = makeParityState('MedOff');
  sMedOn.skills.qiBreathing.level = 99;
  sMedOff.skills.qiBreathing.level = 99;
  sMedOn.activity = { type: 'cultivating', mode: 'qiBreathingTrain' };
  sMedOff.activity = { type: 'cultivating', mode: 'qiBreathingTrain' };
  for (let t = 0; t < 120; t++) {
    advanceGame(sMedOn, 0.5, { now: Date.now(), speedMultiplier: 1, rng: createSeededRng(11) });
  }
  calculateAndApplyOfflineProgress(sMedOff, 60, { now: Date.now(), rng: createSeededRng(11) });
  assert.equal(Math.round(sMedOn.cultivationXp), Math.round(sMedOff.cultivationXp));

  const sComOn = makeParityState('ComOn');
  const sComOff = makeParityState('ComOff');
  assert.equal(startCombatActivity(sComOff, 'crimson_mountain', 'crimson_beast', false).ok, true);
  const offReport = calculateAndApplyOfflineProgress(sComOff, 15, { now: Date.now(), rng: createSeededRng(19) });
  assert.ok(offReport && offReport.kills >= 1);
  assert.equal(startCombatActivity(sComOn, 'crimson_mountain', 'crimson_beast', false).ok, true);
  let killsOn = 0;
  const rngOn = createSeededRng(19);
  for (let i = 0; i < 1000 && killsOn < offReport.kills; i++) {
    const ev = advanceGame(sComOn, 0.2, { now: Date.now(), speedMultiplier: 1, rng: rngOn });
    if (ev.killed) killsOn++;
    if (sComOn.activity.type !== 'combat' && killsOn < offReport.kills) {
      startCombatActivity(sComOn, 'crimson_mountain', 'crimson_beast', false);
    }
  }
  assert.equal(killsOn, offReport.kills);
  assert.equal(sComOn.pets.owned.pet_flame_qilin.level, sComOff.pets.owned.pet_flame_qilin.level);
  assert.equal(getPetXpBigInt(sComOn.pets.owned.pet_flame_qilin), getPetXpBigInt(sComOff.pets.owned.pet_flame_qilin));

  // T7: Legacy saves (missing stageTier, invalid stageTier, Lv.99, Lv.100, Lv.150, BigInt XP, decimal string XP, WDCS1)
  const legacyCases: Array<{
    id: string;
    playerLv: number;
    petId: 'pet_bamboo_hound' | 'pet_iron_ape' | 'pet_flame_qilin';
    petLevel: number;
    xp: unknown;
    stageTier?: unknown;
    expectedTier: number;
  }> = [
    { id: 'LEG_NO_TIER_99', playerLv: 99, petId: 'pet_bamboo_hound', petLevel: 99, xp: 45, expectedTier: 1 },
    { id: 'LEG_BAD_TIER_100', playerLv: 100, petId: 'pet_iron_ape', petLevel: 100, xp: '123456', stageTier: -3, expectedTier: 1 },
    { id: 'LEG_NAN_TIER_150', playerLv: 200, petId: 'pet_flame_qilin', petLevel: 150, xp: '98765432101234567890', stageTier: 'NaN', expectedTier: 1 },
    { id: 'LEG_T3_DEC_2500', playerLv: 3000, petId: 'pet_flame_qilin', petLevel: 2500, xp: '123456789012345', stageTier: 3, expectedTier: 3 },
  ];

  for (const lc of legacyCases) {
    const base = createInitialGameState(`Legacy_${lc.id}`, { now: 1_700_000_000_000 });
    base.level = lc.playerLv;
    const rawObj = JSON.parse(serializeGameStateToJson(base));
    rawObj.pets = {
      activePetId: lc.petId,
      owned: {
        [lc.petId]: {
          id: lc.petId,
          level: lc.petLevel,
          xp: lc.xp,
          ...(lc.stageTier !== undefined ? { stageTier: lc.stageTier } : {}),
        },
      },
    };
    delete rawObj.petXpFormatVersion;
    const parsed = parseSaveJson(JSON.stringify(rawObj), Date.now());
    assert.ok(parsed, `Failed parsing ${lc.id}`);
    const pet = parsed.pets.owned[lc.petId];
    assert.ok(pet);
    assert.ok(pet.level >= lc.petLevel, `${lc.id} level must not regress`);
    assert.equal(pet.stageTier, lc.expectedTier, `${lc.id} stageTier mismatch`);

    const st = computeDerivedStats(parsed);
    assert.ok(Number.isFinite(st.atk) && Number.isFinite(st.def) && Number.isFinite(st.maxHp) && Number.isFinite(st.cultivationRate));
    // Verify WDCS1 roundtrip preserves normalized pet level/xp/tier and identical Model B stats
    const wdcs = exportEncryptedSave(parsed, Date.now());
    const reimp = importEncryptedSave(wdcs, Date.now());
    assert.equal(reimp.ok, true);
    assert.ok(reimp.state);
    assert.equal(computeDerivedStats(reimp.state).cultivationRate, st.cultivationRate);
  }

  // Also test runtime BigInt XP preservation on Lv.150 state roundtrip via parseSaveJson
  const bigBase = createInitialGameState('Legacy_BigInt_Direct', { now: 1_700_000_000_000 });
  bigBase.level = 150;
  bigBase.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 150, xp: 500_000n, stageTier: 2 };
  bigBase.pets.activePetId = 'pet_flame_qilin';
  const bigReimp = parseSaveJson(serializeGameStateToJson(bigBase), Date.now());
  assert.ok(bigReimp);
  assert.equal(bigReimp.pets.owned.pet_flame_qilin.level, 150);
  assert.equal(getPetXpBigInt(bigReimp.pets.owned.pet_flame_qilin), 500_000n);
  assert.equal(computeDerivedStats(bigReimp).cultivationRate, computeDerivedStats(bigBase).cultivationRate);
});

test('B33-T8: R23-R29 combat balance regression across builds, tiers, online/offline TTK & R28 opening gear invariants', () => {
  const simulateCombat = (state: GameState, mapId: string, bossId: string) => {
    const mob = getDisplayMonster(state, bossId)!;
    assert.ok(mob, `Missing monster ${bossId}`);
    if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
    state.defeatedBosses = Object.keys(MONSTERS);
    const st = computeDerivedStats(state);
    state.currentHp = st.maxHp;
    state.currentQi = st.maxQi;

    // Clone fresh offline benchmark state BEFORE mutating online combat timers
    const sOff = parseSaveJson(serializeGameStateToJson(state), Date.now())!;
    sOff.defeatedBosses = Object.keys(MONSTERS);
    const mobOff = getDisplayMonster(sOff, bossId)!;
    if (!sOff.unlockedMaps.includes(mobOff.mapId)) sOff.unlockedMaps.push(mobOff.mapId);
    sOff.currentHp = computeDerivedStats(sOff).maxHp;
    sOff.currentQi = computeDerivedStats(sOff).maxQi;
    startCombatActivity(sOff, mobOff.mapId, bossId, false);
    const offWindowSec = 1800;
    const repOff = calculateAndApplyOfflineProgress(sOff, offWindowSec, { now: Date.now(), rng: createSeededRng(777) });
    const offKills = repOff?.kills ?? 0;
    const offTtkEst = offKills > 0 ? offWindowSec / offKills : 0;

    startCombatActivity(state, mapId, bossId, false);

    let timeSec = 0;
    let killed = false;
    let survived = true;
    const rng = createSeededRng(777);
    const dt = 0.05;
    for (let step = 0; step < 3600; step++) {
      state.currentQi = st.maxQi;
      const ev = tickCombat(state, dt, rng);
      timeSec += dt;
      if (ev.killed) {
        killed = true;
        break;
      }
      if (state.activity.type !== 'combat') {
        survived = false;
        break;
      }
    }

    return {
      stats: st,
      onlineTtkSec: killed ? Number(timeSec.toFixed(2)) : -1,
      killed,
      survived,
      offKills,
      offTtkSec: Number(offTtkEst.toFixed(2)),
    };
  };

  const realmSpecs: Array<{
    label: string;
    realmIndex: number;
    playerLv: number;
    targetBossId: string;
    styleId: CombatStyleId;
    petId: 'pet_bamboo_hound' | 'pet_iron_ape' | 'pet_flame_qilin';
    petTier: number;
  }> = [
    { label: 'R23_金仙_Sword_HoundT1', realmIndex: 23, playerLv: 4277, targetBossId: 'elite_v7_db_array_golem', styleId: 'sword', petId: 'pet_bamboo_hound', petTier: 1 },
    { label: 'R26_仙尊_Body_IronApeT2', realmIndex: 26, playerLv: 50_000, targetBossId: 'mob_v9_dt_mist_stalker', styleId: 'body', petId: 'pet_iron_ape', petTier: 2 },
    { label: 'R27_仙王_FiveEl_QilinT1', realmIndex: 27, playerLv: 1_972_296, targetBossId: 'mob_v9_df_storm_shard', styleId: 'five_elements', petId: 'pet_flame_qilin', petTier: 1 },
    { label: 'R28_准仙帝_Sword_QilinT1', realmIndex: 28, playerLv: 3_349_515, targetBossId: 'end_quasidi_1', styleId: 'sword', petId: 'pet_flame_qilin', petTier: 1 },
    { label: 'R28_准仙帝_Body_QilinT3', realmIndex: 28, playerLv: 3_349_515, targetBossId: 'end_quasidi_1', styleId: 'body', petId: 'pet_flame_qilin', petTier: 3 },
    { label: 'R29_超脱_Agility_QilinT1', realmIndex: 29, playerLv: 41_700_000, targetBossId: 'beyond_dao_10', styleId: 'agility', petId: 'pet_flame_qilin', petTier: 1 },
    { label: 'R29_终极铜棺_Sword_QilinT3', realmIndex: 29, playerLv: 41_700_000, targetBossId: 'special_boss_copper_coffin_lord', styleId: 'sword', petId: 'pet_flame_qilin', petTier: 3 },
  ];

  for (const sp of realmSpecs) {
    const monster = MONSTERS[sp.targetBossId];
    assert.ok(monster, `Missing boss ${sp.targetBossId}`);

    const buildBase = (withPet: boolean) => {
      const s = buildBenchmarkPlayerStateForRealm(sp.realmIndex, { modEnabled: true });
      s.level = sp.playerLv;
      s.combatBuild.activeStyleId = sp.styleId;
      if (withPet) {
        s.pets.owned[sp.petId] = { id: sp.petId, level: sp.playerLv, xp: 0n, stageTier: sp.petTier };
        s.pets.activePetId = sp.petId;
      } else {
        s.pets.owned = {};
        s.pets.activePetId = null;
      }
      return s;
    };

    const stBaseline = buildBase(false);
    const stModelB = buildBase(true);

    const resBase = simulateCombat(stBaseline, monster.mapId, sp.targetBossId);
    const resModelB = simulateCombat(stModelB, monster.mapId, sp.targetBossId);

    assert.equal(resBase.killed, true, `${sp.label} baseline failed to kill ${sp.targetBossId}`);
    assert.equal(resModelB.killed, true, `${sp.label} Model B failed to kill ${sp.targetBossId}`);
    assert.equal(resBase.survived, true);
    assert.equal(resModelB.survived, true);

    const onDeltaPct =
      resBase.onlineTtkSec > 0 ? ((resModelB.onlineTtkSec - resBase.onlineTtkSec) / resBase.onlineTtkSec) * 100 : 0;
    const offDeltaPct =
      resBase.offTtkSec > 0 ? ((resModelB.offTtkSec - resBase.offTtkSec) / resBase.offTtkSec) * 100 : 0;

    // Crucial Section 7 balance invariant: Model B must NOT swing R23-R29 boss TTK by > 5% (target ~0%)
    assert.ok(
      Math.abs(onDeltaPct) <= 5.0,
      `${sp.label} online TTK delta=${onDeltaPct.toFixed(2)}% exceeds 5% threshold`
    );
    assert.ok(
      Math.abs(offDeltaPct) <= 5.0,
      `${sp.label} offline TTK delta=${offDeltaPct.toFixed(2)}% exceeds 5% threshold`
    );

    const cultRatio = resModelB.stats.cultivationRate / resBase.stats.cultivationRate;
    const oldLinearScale = 1 + (sp.playerLv - 1) * 0.15 + (sp.petTier - 1) * 0.4;
    const oldLinearCultMult = 1 + PETS[sp.petId].baseBonuses.cultivationPct * oldLinearScale;

    realmRows.push({
      realm_label: sp.label,
      realm_index: sp.realmIndex,
      build_style: sp.styleId,
      pet_config: `${sp.petId}_T${sp.petTier}`,
      pet_level: sp.playerLv,
      pet_tier: sp.petTier,
      target_monster_id: sp.targetBossId,
      player_atk: resModelB.stats.atk.toExponential(3),
      player_def: resModelB.stats.def.toExponential(3),
      player_hp: resModelB.stats.maxHp.toExponential(3),
      cultivation_rate: resModelB.stats.cultivationRate.toExponential(3),
      cult_mult_vs_nopet: `${cultRatio.toFixed(4)}x`,
      old_linear_cult_mult: `${oldLinearCultMult.toFixed(1)}x`,
      online_ttk_sec: resModelB.onlineTtkSec.toFixed(2),
      online_ttk_delta_pct: `${onDeltaPct.toFixed(2)}%`,
      offline_kills_1800s: resModelB.offKills,
      offline_ttk_sec: resModelB.offTtkSec.toFixed(2),
      offline_ttk_delta_pct: `${offDeltaPct.toFixed(2)}%`,
      player_survival_ok: resModelB.survived,
      verdict: 'PASS',
    });
  }

  // Verify Stage 18.3-B-1 critical invariant: R28 unarmored still retreats honestly even WITH Lv.3.35M T3 pet (pet doesn't break B1 defense gating!)
  const r28UnarmoredWithPet = buildBenchmarkPlayerStateForRealm(28, { modEnabled: true });
  for (const id of Object.keys(r28UnarmoredWithPet.talents.entries)) {
    if (/^tal_(td|hr|ws)_/.test(id)) delete r28UnarmoredWithPet.talents.entries[id];
  }
  r28UnarmoredWithPet.level = 3_349_515;
  delete r28UnarmoredWithPet.equipment.ring3;
  delete r28UnarmoredWithPet.equipment.ring4;
  delete r28UnarmoredWithPet.equipment.top;
  delete r28UnarmoredWithPet.equipment.shoes;
  delete r28UnarmoredWithPet.equipment.cloak;
  r28UnarmoredWithPet.equipment.weapon = {
    uid: 'b33_r28_wpn',
    itemId: 'eq_quasidi_abyss_halberd',
    quantity: 1,
    rarity: ITEMS.eq_quasidi_abyss_halberd.rarity,
    enhanceLevel: 0,
    locked: false,
  };
  r28UnarmoredWithPet.pets.owned.pet_flame_qilin = {
    id: 'pet_flame_qilin',
    level: 3_349_515,
    xp: 0n,
    stageTier: 3,
  };
  r28UnarmoredWithPet.pets.activePetId = 'pet_flame_qilin';
  r28UnarmoredWithPet.defeatedBosses = Object.keys(MONSTERS);
  if (!r28UnarmoredWithPet.unlockedMaps.includes('endgame_quasidi_domain')) {
    r28UnarmoredWithPet.unlockedMaps.push('endgame_quasidi_domain');
  }
  const stR28Unarm = computeDerivedStats(r28UnarmoredWithPet);
  r28UnarmoredWithPet.currentHp = stR28Unarm.maxHp;
  r28UnarmoredWithPet.currentQi = stR28Unarm.maxQi;
  startCombatActivity(r28UnarmoredWithPet, 'endgame_quasidi_domain', 'end_quasidi_1', false);
  for (let i = 0; i < 60; i++) {
    tickCombat(r28UnarmoredWithPet, 0.2, () => 0.5);
    if (r28UnarmoredWithPet.activity.type !== 'combat') break;
  }
  assert.notEqual(
    r28UnarmoredWithPet.activity.type,
    'combat',
    'Unarmored R28 must still retreat under Model B pet bonuses (pet flat stats must not spoof gear progression)'
  );
  assert.equal(getPlayerPetMaxLevel(r28UnarmoredWithPet), 3_349_515);
});

test('B33-PERF: O(1) performance benchmarks (10,000x single pet, 3 pets, Lv.41.7M & MAX_SAFE_INTEGER)', () => {
  const bench = (benchId: string, iterations: number, maxMs: number, fn: () => number) => {
    const mem0 = process.memoryUsage().heapUsed;
    const t0 = performance.now();
    let checksum = 0;
    for (let i = 0; i < iterations; i++) checksum += fn();
    const dt = performance.now() - t0;
    const mem1 = process.memoryUsage().heapUsed;
    assert.ok(checksum > 0 && Number.isFinite(checksum));
    perfBenchRecords.push({
      benchId,
      iterations,
      elapsedMs: Number(dt.toFixed(4)),
      nsPerOp: Number(((dt * 1e6) / iterations).toFixed(2)),
      heapDeltaBytes: mem1 - mem0,
    });
    assert.ok(dt < maxMs, `${benchId} took too long: ${dt.toFixed(2)}ms (limit ${maxMs}ms)`);
  };

  let lvToggle = 0;
  bench('PERF-SINGLE-PET-10K', 10_000, 100, () => {
    lvToggle = (lvToggle + 1) % 1000;
    const b = computePetBonuses(PETS.pet_flame_qilin, 10_000 + lvToggle, 2);
    return b.atk;
  });

  bench('PERF-THREE-PETS-10K', 10_000, 150, () => {
    lvToggle = (lvToggle + 1) % 1000;
    const b1 = computePetBonuses(PETS.pet_bamboo_hound, 5_000 + lvToggle, 1);
    const b2 = computePetBonuses(PETS.pet_iron_ape, 50_000 + lvToggle, 2);
    const b3 = computePetBonuses(PETS.pet_flame_qilin, 500_000 + lvToggle, 3);
    return b1.atk + b2.atk + b3.atk;
  });

  bench('PERF-LV41_7M-10K', 10_000, 100, () => {
    lvToggle = (lvToggle + 1) % 1000;
    const b = computePetBonuses(PETS.pet_flame_qilin, 41_700_000 - lvToggle, 3);
    return b.maxHp;
  });

  bench('PERF-NEAR_MAX_SAFE_INT-10K', 10_000, 100, () => {
    lvToggle = (lvToggle + 1) % 1000;
    const b = computePetBonuses(PETS.pet_flame_qilin, Number.MAX_SAFE_INTEGER - lvToggle, 3);
    return b.def;
  });

  const sPerfBase = buildBenchmarkPlayerStateForRealm(29, { modEnabled: true });
  sPerfBase.level = 41_700_000;
  sPerfBase.pets.owned = {};
  sPerfBase.pets.activePetId = null;

  const sPerfPet = buildBenchmarkPlayerStateForRealm(29, { modEnabled: true });
  sPerfPet.level = 41_700_000;
  sPerfPet.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 41_700_000, xp: 0n, stageTier: 3 };
  sPerfPet.pets.activePetId = 'pet_flame_qilin';

  bench('PERF-DERIVED-STATS-NO-PET-1K', 1_000, 1500, () => computeDerivedStats(sPerfBase).cultivationRate);
  bench('PERF-DERIVED-STATS-WITH-PET-1K', 1_000, 1500, () => computeDerivedStats(sPerfPet).cultivationRate);

  const noPetRec = perfBenchRecords.find((r) => r.benchId === 'PERF-DERIVED-STATS-NO-PET-1K')!;
  const withPetRec = perfBenchRecords.find((r) => r.benchId === 'PERF-DERIVED-STATS-WITH-PET-1K')!;
  const addedPerTickMs = (withPetRec.elapsedMs - noPetRec.elapsedMs) / 1000;
  assert.ok(addedPerTickMs < 0.05, `Added Model B per-tick overhead too large: ${addedPerTickMs.toFixed(4)}ms`);
});

after(() => {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_3_TEST_MATRIX.csv'),
    toCsv(
      [
        'test_group',
        'case_id',
        'pet_id',
        'level',
        'stage_tier',
        'scale_atk',
        'scale_def',
        'scale_hp',
        'scale_cult',
        'qilin_or_pet_cult_mult',
        'max_rel_formula_diff',
        'verified',
        'verdict',
      ],
      matrixRows
    ),
    'utf8'
  );
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_3_REALM_BENCHMARK.csv'),
    toCsv(
      [
        'realm_label',
        'realm_index',
        'build_style',
        'pet_config',
        'pet_level',
        'pet_tier',
        'target_monster_id',
        'player_atk',
        'player_def',
        'player_hp',
        'cultivation_rate',
        'cult_mult_vs_nopet',
        'old_linear_cult_mult',
        'online_ttk_sec',
        'online_ttk_delta_pct',
        'offline_kills_1800s',
        'offline_ttk_sec',
        'offline_ttk_delta_pct',
        'player_survival_ok',
        'verdict',
      ],
      realmRows
    ),
    'utf8'
  );
  console.info('B33_PERF_SUMMARY', JSON.stringify(perfBenchRecords));
  cleanupIsolatedReportDir(REPORT_DIR);
});
