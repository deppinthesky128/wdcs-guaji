import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { MONSTERS } from './data/maps';
import { QUESTS } from './data/techniques';
import { createSeededRng } from './stage18_3b1_v2_runner';
import { startCombatActivity } from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import { buildBenchmarkPlayerStateForRealm } from './systems/globalBalanceAuditSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { clearPetXpAnomalyLog } from './systems/petXpSystem';
import {
  addPetXp,
  catchUpOwnedPetsToPlayerLevel,
  claimQuestReward,
  CURRENT_PET_XP_FORMAT_VERSION,
  formatPetXpCompact,
  getPetCumulativeXpBigInt,
  getPetLevelFromTotalXpBigInt,
  getPetXpAnomalyLog,
  getPetXpBigInt,
  getPetXpProgressBigInt,
  getPlayerPetMaxLevel,
  grantActivePetXp,
  grantPlayerXp,
  LEGACY_FROZEN_PET_LEVEL_CAP,
  MAX_COMPUTABLE_PET_LEVEL,
  MAX_PET_XP_BIGINT,
  normalizePetsState,
  PET_XP_SCHEME_B_PARAMS,
  serializePetXp,
  setActivePet,
  setPetXpBigInt,
  solvePetLevelUpBigInt,
  syncUnlockedMaps,
  xpBetweenPetLevelsBigInt,
  xpForPetLevel,
  xpForPetLevelBigInt,
} from './systems/questSystem';
import {
  createInitialGameState,
  exportSaveJson,
  importEncryptedSave,
  parseSaveJson,
  serializeGameStateToJson,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { GameState } from './types';

import { cleanupIsolatedReportDir, createIsolatedReportDir } from './testReportIsolation';

const REPORT_DIR = createIsolatedReportDir('stage18_3b3_2_pet_curve');

function toCsv<T extends object>(headers: (keyof T)[], rows: T[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n';
}

interface CurveMilestoneCsvRow {
  level: number;
  segment: string;
  single_level_xp: string;
  cumulative_xp_from_1: string;
  approx_single_sci: string;
  approx_cum_sci: string;
  inverse_at_minus_1: number;
  inverse_at_exact: number;
  inverse_at_plus_1: number;
  plus_one_preserved: boolean;
  note: string;
}

interface SimulationR23R29CsvRow {
  realm_label: string;
  boss_id: string;
  boss_name: string;
  player_cap_level: number;
  monster_xp_reward: number;
  single_kill_pet_xp: string;
  kills_to_cap_estimate: string;
  scenario: string;
  kills_count: number;
  total_pet_xp_gained: string;
  resulting_pet_level: number;
  remaining_or_overflow_xp: string;
  at_player_cap: boolean;
  single_kill_instant_cap: boolean;
  b32_note: string;
}

interface CatchupPerfCsvRow {
  benchmark_id: string;
  description: string;
  solver_type: 'binary_search_bigint' | 'naive_while_small_baseline';
  target_jump_levels: number;
  pets_per_iteration: number;
  iterations: number;
  total_solves: number;
  total_elapsed_ms: string;
  avg_us_per_solve: string;
  ops_per_sec: string;
  final_level: number;
  passed: boolean;
}

interface OnlineOfflineParityCsvRow {
  scenario_id: string;
  map_id: string;
  monster_id: string;
  kills: number;
  player_level_before: number;
  player_level_after_online: number;
  player_level_after_offline: number;
  active_pet_id: string;
  active_pet_level_online: number;
  active_pet_level_offline: number;
  active_pet_xp_online: string;
  active_pet_xp_offline: string;
  bench_pet_level_online: number;
  bench_pet_level_offline: number;
  bench_pet_xp_online: string;
  bench_pet_xp_offline: string;
  exact_parity: boolean;
}

const curveRows: CurveMilestoneCsvRow[] = [];
const simRows: SimulationR23R29CsvRow[] = [];
const perfRows: CatchupPerfCsvRow[] = [];
const parityRows: OnlineOfflineParityCsvRow[] = [];

function formatApproxSci(val: bigint): string {
  if (val === 0n) return '0';
  const s = val.toString(10);
  if (s.length <= 6) return s;
  const sig = `${s[0]}.${s.slice(1, 5)}`;
  return `${sig}e+${s.length - 1}`;
}

function segmentLabel(level: number): string {
  if (level < PET_XP_SCHEME_B_PARAMS.lowBreakpoint) return 'seg1_early_1_to_9999';
  if (level < PET_XP_SCHEME_B_PARAMS.midBreakpoint) return 'seg2_mid_10000_to_3499999';
  return 'seg3_endgame_3500000_plus';
}

function makePlayerAtLevel(name: string, level: number, realmIndex = 15): GameState {
  const s = createInitialGameState(name, { now: 1_700_000_000_000 });
  s.stage = 'immortal';
  s.level = level;
  s.realmIndex = realmIndex;
  s.baseAttributes = {
    strength: 1e10,
    constitution: 1e10,
    agility: 1e6,
    boneRoot: 1e6,
    comprehension: 1e6,
  };
  const st = computeDerivedStats(s);
  s.currentHp = st.maxHp;
  s.currentQi = st.maxQi;
  return s;
}

test('B32-CURVE-01: Scheme B curve milestones, breakpoint continuity, telescoping & BigInt binary inverse', () => {
  assert.equal(LEGACY_FROZEN_PET_LEVEL_CAP, 99);
  assert.equal(PET_XP_SCHEME_B_PARAMS.lowBreakpoint, 10_000);
  assert.equal(PET_XP_SCHEME_B_PARAMS.midBreakpoint, 3_500_000);

  // Exact B-2.1 approved milestones check
  assert.equal(xpForPetLevelBigInt(1), 125n);
  assert.equal(getPetCumulativeXpBigInt(1), 0n);

  assert.equal(xpForPetLevelBigInt(99), 115016n);
  assert.equal(getPetCumulativeXpBigInt(99), 4444942n);

  assert.equal(xpForPetLevelBigInt(100), 116803n);
  assert.equal(getPetCumulativeXpBigInt(100), 4559958n);

  assert.equal(xpForPetLevelBigInt(1000), 4055152n);
  assert.equal(getPetCumulativeXpBigInt(1000), 1592002761n);

  assert.equal(xpForPetLevelBigInt(9999), 142968243n);
  assert.equal(getPetCumulativeXpBigInt(9999), 560909601347n);

  assert.equal(xpForPetLevelBigInt(10000), 142990387n);
  assert.equal(xpForPetLevelBigInt(10001), 143014386n);
  assert.equal(getPetCumulativeXpBigInt(10000), 561052569590n);

  assert.equal(xpForPetLevelBigInt(3_499_999), 2680997812887n);
  assert.equal(getPetCumulativeXpBigInt(3_499_999), 3501355193732003781n);

  assert.equal(xpForPetLevelBigInt(3_500_000), 2680999099742n);
  assert.equal(getPetCumulativeXpBigInt(3_500_000), 3501357874729816668n);

  assert.equal(xpForPetLevelBigInt(41_700_000), 121738169436676n);
  assert.equal(getPetCumulativeXpBigInt(41_700_000), 1998428261105304065259n);

  // Breakpoint monotonicity & continuity
  assert.ok(xpForPetLevelBigInt(9999) <= xpForPetLevelBigInt(10000));
  assert.ok(xpForPetLevelBigInt(10000) < xpForPetLevelBigInt(10001));
  assert.ok(xpForPetLevelBigInt(3_499_999) <= xpForPetLevelBigInt(3_500_000));
  assert.ok(xpForPetLevelBigInt(3_500_000) < xpForPetLevelBigInt(3_500_001));

  // Invalid inputs clamp safely to Lv.1 (125n) and never return <= 0 for valid L >= 1
  assert.equal(xpForPetLevelBigInt(0), 125n);
  assert.equal(xpForPetLevelBigInt(-5), 125n);
  assert.equal(xpForPetLevelBigInt(Number.NaN), 125n);
  assert.equal(getPetCumulativeXpBigInt(0), 0n);
  assert.equal(getPetCumulativeXpBigInt(-10), 0n);
  assert.equal(xpBetweenPetLevelsBigInt(10, 5), 0n);
  assert.equal(xpForPetLevel(1), 125);
  assert.equal(xpForPetLevel(41_700_000), 121738169436676);

  // Exact telescoping check across prefix table and across both breakpoints
  let sum1to1000 = 0n;
  for (let l = 1; l < 1000; l++) {
    sum1to1000 += xpForPetLevelBigInt(l);
  }
  assert.equal(sum1to1000, getPetCumulativeXpBigInt(1000));

  let sumAcrossB1 = 0n;
  for (let l = 9990; l < 10010; l++) {
    sumAcrossB1 += xpForPetLevelBigInt(l);
  }
  assert.equal(sumAcrossB1, xpBetweenPetLevelsBigInt(9990, 10010));

  let sumAcrossB2 = 0n;
  for (let l = 3_499_990; l < 3_500_010; l++) {
    sumAcrossB2 += xpForPetLevelBigInt(l);
  }
  assert.equal(sumAcrossB2, xpBetweenPetLevelsBigInt(3_499_990, 3_500_010));

  const milestones = [
    1, 2, 10, 50, 98, 99, 100, 1000, 9999, 10000, 10001, 100000, 1000000,
    3499999, 3500000, 3500001, 10000000, 41700000,
  ];

  for (const lvl of milestones) {
    const req = xpForPetLevelBigInt(lvl);
    const cum = getPetCumulativeXpBigInt(lvl);
    assert.ok(req > 0n, `Level ${lvl} requirement must be positive`);
    assert.equal(xpBetweenPetLevelsBigInt(1, lvl), cum);

    const invMinus1 = lvl > 1 ? getPetLevelFromTotalXpBigInt(cum - 1n, MAX_COMPUTABLE_PET_LEVEL).level : 1;
    const invExact = getPetLevelFromTotalXpBigInt(cum, MAX_COMPUTABLE_PET_LEVEL).level;
    const invPlus1 = getPetLevelFromTotalXpBigInt(cum + 1n, MAX_COMPUTABLE_PET_LEVEL).level;
    const plusOnePreserved = getPetLevelFromTotalXpBigInt(cum + 1n, MAX_COMPUTABLE_PET_LEVEL).remainingXp === 1n;

    if (lvl > 1) {
      assert.equal(invMinus1, lvl - 1, `cum(${lvl})-1 must invert to ${lvl - 1}`);
    }
    assert.equal(invExact, lvl, `cum(${lvl}) must invert to ${lvl}`);
    assert.equal(invPlus1, lvl, `cum(${lvl})+1 must stay at ${lvl} (remainder 1n)`);
    assert.equal(plusOnePreserved, true);

    curveRows.push({
      level: lvl,
      segment: segmentLabel(lvl),
      single_level_xp: req.toString(10),
      cumulative_xp_from_1: cum.toString(10),
      approx_single_sci: formatApproxSci(req),
      approx_cum_sci: formatApproxSci(cum),
      inverse_at_minus_1: invMinus1,
      inverse_at_exact: invExact,
      inverse_at_plus_1: invPlus1,
      plus_one_preserved: plusOnePreserved,
      note:
        lvl === 9999 || lvl === 10000 || lvl === 3499999 || lvl === 3500000
          ? 'Segment boundary verified continuous'
          : 'Milestone exact BigInt verified',
    });
  }
});

test('B32-CATCHUP-01..08: Dynamic cap, overflow retention, single-pass batch catch-up across all owned pets & active-only kill XP', () => {
  // 1) Cap = 1 stops leveling at 1, preserves overflow XP permanently
  const s1 = makePlayerAtLevel('B32_Cap1', 1);
  s1.pets.owned.pet_bamboo_hound = { id: 'pet_bamboo_hound', level: 1, xp: 0n, stageTier: 1 };
  s1.pets.owned.pet_iron_ape = { id: 'pet_iron_ape', level: 1, xp: 500n, stageTier: 1 };
  assert.equal(setActivePet(s1, 'pet_bamboo_hound').ok, true);
  grantActivePetXp(s1, 2000, 1); // +1000 XP to active hound only
  assert.equal(getPlayerPetMaxLevel(s1), 1);
  assert.equal(s1.pets.owned.pet_bamboo_hound.level, 1);
  assert.equal(getPetXpBigInt(s1.pets.owned.pet_bamboo_hound), 1000n);
  assert.equal(getPetXpBigInt(s1.pets.owned.pet_iron_ape), 500n); // bench gets 0 kill XP

  // 2) Lv.99 cap is no longer permanent once player reaches Lv.100+
  const s99 = makePlayerAtLevel('B32_Lv99To100', 99);
  const req99 = xpForPetLevelBigInt(99); // 114,965n
  const req100 = xpForPetLevelBigInt(100); // 116,803n
  s99.pets.owned.pet_bamboo_hound = { id: 'pet_bamboo_hound', level: 99, xp: req99 + 777n, stageTier: 2 };
  s99.pets.owned.pet_iron_ape = { id: 'pet_iron_ape', level: 99, xp: req99 - 1n, stageTier: 1 }; // 1 XP short!
  s99.pets.activePetId = 'pet_bamboo_hound';

  // At Lv.99 cap, hound remains 99 with overflow preserved; grant more XP does NOT exceed 99
  grantActivePetXp(s99, 200, 1); // +100 XP -> req99 + 877n
  assert.equal(s99.pets.owned.pet_bamboo_hound.level, 99);
  assert.equal(getPetXpBigInt(s99.pets.owned.pet_bamboo_hound), req99 + 877n);

  // Player levels up to 100 via grantPlayerXp -> checks all owned pets ONCE
  const neededForPlayer100 = 100_000_000;
  grantPlayerXp(s99, neededForPlayer100);
  assert.ok(s99.level >= 100);
  // Active hound caught up past old 99 cap!
  assert.ok(s99.pets.owned.pet_bamboo_hound.level >= 100);
  // Bench iron_ape had req99 - 1n (< req99), if player level >= 100 ape stays 99 with exact req99 - 1n!
  assert.equal(s99.pets.owned.pet_iron_ape.level, 99);
  assert.equal(getPetXpBigInt(s99.pets.owned.pet_iron_ape), req99 - 1n);

  // Give ape 1n -> next player catchup pushes ape to Lv.100 with 0n remainder (check exact threshold!)
  addPetXp(s99.pets.owned.pet_iron_ape, 1n);
  const apeCheckState = makePlayerAtLevel('B32_ApeExact', 100);
  apeCheckState.pets.owned.pet_iron_ape = s99.pets.owned.pet_iron_ape;
  const cuExact = catchUpOwnedPetsToPlayerLevel(apeCheckState);
  assert.equal(cuExact.totalLevelsGained, 1);
  assert.equal(apeCheckState.pets.owned.pet_iron_ape.level, 100);
  assert.equal(getPetXpBigInt(apeCheckState.pets.owned.pet_iron_ape), 0n);
  // Progress check helper works past 99
  const prog100 = getPetXpProgressBigInt(100, req100, 105);
  assert.equal(prog100.playerLevelCap, 105);
  assert.equal(prog100.canCatchUp, true);

  // 3) Huge batch jump (1 -> 10,000, 3,500,000, 41,700,000) settles all pets accurately
  const cum10k = getPetCumulativeXpBigInt(10_000);
  const cum35m = getPetCumulativeXpBigInt(3_500_000);
  const cum417m = getPetCumulativeXpBigInt(41_700_000);

  const sJump = makePlayerAtLevel('B32_MillionJump', 41_700_000);
  sJump.pets.owned.pet_bamboo_hound = { id: 'pet_bamboo_hound', level: 1, xp: cum10k - 1n, stageTier: 1 };
  sJump.pets.owned.pet_iron_ape = { id: 'pet_iron_ape', level: 1, xp: cum35m + 12345n, stageTier: 2 };
  sJump.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: cum417m + 999999999999999999n, stageTier: 3 };
  sJump.pets.activePetId = 'pet_flame_qilin';

  const resJump = catchUpOwnedPetsToPlayerLevel(sJump);
  assert.equal(resJump.playerCap, 41_700_000);
  assert.equal(resJump.petsUpdated, 3);
  assert.equal(sJump.pets.owned.pet_bamboo_hound.level, 9999);
  assert.equal(getPetXpBigInt(sJump.pets.owned.pet_bamboo_hound), xpForPetLevelBigInt(9999) - 1n);
  assert.equal(sJump.pets.owned.pet_iron_ape.level, 3_500_000);
  assert.equal(getPetXpBigInt(sJump.pets.owned.pet_iron_ape), 12345n);
  assert.equal(sJump.pets.owned.pet_flame_qilin.level, 41_700_000);
  assert.equal(getPetXpBigInt(sJump.pets.owned.pet_flame_qilin), 999999999999999999n);

  // Strict idempotency: second call deducts 0 XP
  const snapBeforeIdem = serializeGameStateToJson(sJump);
  const resIdem = catchUpOwnedPetsToPlayerLevel(sJump);
  assert.equal(resIdem.petsUpdated, 0);
  assert.equal(resIdem.totalLevelsGained, 0);
  assert.equal(serializeGameStateToJson(sJump), snapBeforeIdem);

  // 4) Total XP conservation across solvePetLevelUpBigInt & single-level exactness
  const solvedDirect = solvePetLevelUpBigInt(99, req99 + req100 + 42n, 0n, 105);
  assert.equal(solvedDirect.nextLevel, 101);
  assert.equal(solvedDirect.nextXp, 42n);
  assert.equal(solvedDirect.levelsGained, 2);

  // 5) Recalled activePetId=null grants 0 kill XP
  const noActiveCountBefore = getPetXpBigInt(sJump.pets.owned.pet_bamboo_hound);
  assert.equal(setActivePet(sJump, null).ok, true);
  grantActivePetXp(sJump, 1_000_000, 10);
  assert.equal(getPetXpBigInt(sJump.pets.owned.pet_bamboo_hound), noActiveCountBefore);

  // 6) claimQuestReward -> grantPlayerXp triggers catch-up strictly from pre-existing pet overflow, without leaking quest XP
  const questDef = QUESTS.find((q) => typeof q.rewards?.xp === 'number' && q.rewards.xp >= 450 && !q.modId);
  assert.ok(questDef, 'Expected a >=450 XP non-mod quest');
  const sq = makePlayerAtLevel('B32_QuestCatchup', 1);
  sq.pets.owned.pet_bamboo_hound = { id: 'pet_bamboo_hound', level: 1, xp: 1000n, stageTier: 1 };
  sq.pets.activePetId = null; // even while recalled, owned pet catches up from existing 1000n overflow!
  sq.quests[questDef.id] = {
    questId: questDef.id,
    status: 'completed',
    progress: questDef.objectives.map((o) => o.required),
  };
  const claimRes = claimQuestReward(sq, questDef.id);
  assert.equal(claimRes.ok, true);
  assert.ok(sq.level >= 2, 'Quest reward must level player from Lv.1');
  const totalConservedSq = getPetCumulativeXpBigInt(sq.pets.owned.pet_bamboo_hound.level) + getPetXpBigInt(sq.pets.owned.pet_bamboo_hound);
  assert.equal(totalConservedSq, 1000n, 'Player quest XP must NOT leak into pet XP');
  assert.ok(sq.pets.owned.pet_bamboo_hound.level >= 2, 'Pet must catch up using existing overflow once player levels up');
});

test('B32-LEGACY-01..12: Legacy save compatibility, upward catch-up, down-cap XP conservation & corruption guards', () => {
  const wrapLegacySaveJson = (extra: Record<string, unknown>): string => {
    const base = createInitialGameState(String(extra.playerName ?? 'LegacyCase'), { now: 1_700_000_000_000 });
    return JSON.stringify({
      playerName: base.playerName,
      realmIndex: 10,
      skills: base.skills,
      baseAttributes: base.baseAttributes,
      ...extra,
    });
  };

  // Case 1: Fresh Lv.1 legacy save
  clearPetXpAnomalyLog();
  const c1 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case1',
      level: 1,
      pets: { activePetId: 'pet_bamboo_hound', owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 1, xp: 0 } } },
    }), Date.now()
  );
  assert.ok(c1);
  assert.equal(c1.pets.owned.pet_bamboo_hound.level, 1);
  assert.equal(getPetXpBigInt(c1.pets.owned.pet_bamboo_hound), 0n);

  // Case 2: Classic Lv.99 cap save with 0 overflow
  clearPetXpAnomalyLog();
  const c2 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case2',
      level: 99,
      pets: { activePetId: 'pet_bamboo_hound', owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 99, xp: 0 } } },
    }), Date.now()
  );
  assert.ok(c2);
  assert.equal(c2.pets.owned.pet_bamboo_hound.level, 99);
  assert.equal(getPetXpBigInt(c2.pets.owned.pet_bamboo_hound), 0n);

  // Case 3: Lv.99 save with XP below 99->100 threshold loaded at player level 100 -> stays Lv.99, retains XP
  const req99 = xpForPetLevelBigInt(99);
  const c3 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case3',
      level: 100,
      pets: {
        activePetId: 'pet_bamboo_hound',
        owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 99, xp: Number(req99 - 1n) } },
      },
    }), Date.now()
  );
  assert.ok(c3);
  assert.equal(c3.pets.owned.pet_bamboo_hound.level, 99);
  assert.equal(getPetXpBigInt(c3.pets.owned.pet_bamboo_hound), req99 - 1n);

  // Case 4: Lv.99 legacy save with overflow XP >= 99->100 threshold loaded at player level 100 -> settles to Lv.100!
  const c4 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case4',
      level: 100,
      pets: {
        activePetId: 'pet_bamboo_hound',
        owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 99, xp: Number(req99 + 500n) } },
      },
    }), Date.now()
  );
  assert.ok(c4);
  assert.equal(c4.pets.owned.pet_bamboo_hound.level, 100);
  assert.equal(getPetXpBigInt(c4.pets.owned.pet_bamboo_hound), 500n);

  // Case 5: Player Lv.150, legacy pet capped at Lv.99 with 1e9 XP -> catches up cleanly past Lv.99
  const c5 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case5',
      level: 150,
      pets: {
        activePetId: 'pet_iron_ape',
        owned: { pet_iron_ape: { id: 'pet_iron_ape', level: 99, xp: 1_000_000_000, stageTier: 2 } },
      },
    }), Date.now()
  );
  assert.ok(c5);
  assert.ok(c5.pets.owned.pet_iron_ape.level > 99 && c5.pets.owned.pet_iron_ape.level <= 150);
  const totalExpected5 = getPetCumulativeXpBigInt(99) + 1_000_000_000n;
  const totalActual5 = getPetCumulativeXpBigInt(c5.pets.owned.pet_iron_ape.level) + getPetXpBigInt(c5.pets.owned.pet_iron_ape);
  assert.equal(totalActual5, totalExpected5);

  // Case 6: Abnormal save (playerLevel = 10 < pet.level = 50, xp = 5000) -> down-reconciled with ZERO XP loss + anomaly log
  clearPetXpAnomalyLog();
  const c6 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case6',
      level: 10,
      pets: {
        activePetId: 'pet_bamboo_hound',
        owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 50, xp: 5000 } },
      },
    }), Date.now()
  );
  assert.ok(c6);
  assert.equal(c6.pets.owned.pet_bamboo_hound.level, 10);
  const expectedTotal6 = getPetCumulativeXpBigInt(50) + 5000n;
  const actualTotal6 = getPetCumulativeXpBigInt(10) + getPetXpBigInt(c6.pets.owned.pet_bamboo_hound);
  assert.equal(actualTotal6, expectedTotal6);
  assert.equal(c6.petXpMigrationSummary?.records[0]?.strategy, 'level_cap_reconciled');
  assert.ok(getPetXpAnomalyLog().some((e) => e.strategy === 'level_cap_reconciled'));

  // Case 7: Abnormal save (playerLevel = 99, pet.level = 120, xp = "5000000") -> reconciled to 99 with exact refund
  clearPetXpAnomalyLog();
  const c7 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case7',
      level: 99,
      pets: {
        activePetId: 'pet_flame_qilin',
        owned: { pet_flame_qilin: { id: 'pet_flame_qilin', level: 120, xp: '5000000', stageTier: 3 } },
      },
    }), Date.now()
  );
  assert.ok(c7);
  assert.equal(c7.pets.owned.pet_flame_qilin.level, 99);
  assert.equal(
    getPetCumulativeXpBigInt(99) + getPetXpBigInt(c7.pets.owned.pet_flame_qilin),
    getPetCumulativeXpBigInt(120) + 5_000_000n
  );
  assert.equal(c7.petXpMigrationSummary?.records[0]?.strategy, 'level_cap_reconciled');

  // Case 8: Level/XP mismatch (player=500, pet level=5, xp="999999999999") -> settles to <= 500 with conservation
  const c8 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case8',
      level: 500,
      pets: {
        activePetId: 'pet_bamboo_hound',
        owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 5, xp: '999999999999' } },
      },
    }), Date.now()
  );
  assert.ok(c8);
  assert.equal(c8.pets.owned.pet_bamboo_hound.level, 500);
  assert.equal(
    getPetCumulativeXpBigInt(500) + getPetXpBigInt(c8.pets.owned.pet_bamboo_hound),
    getPetCumulativeXpBigInt(5) + 999999999999n
  );

  // Case 9: Historical BigInt string (1e20) at player=3,500,000 -> multi-million exact settle & legacyPrecisionLost=false
  const c9 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case9',
      level: 3_500_000,
      petXpFormatVersion: CURRENT_PET_XP_FORMAT_VERSION,
      pets: {
        activePetId: 'pet_flame_qilin',
        owned: { pet_flame_qilin: { id: 'pet_flame_qilin', level: 99, xp: '100000000000000000000', stageTier: 3 } },
      },
    }), Date.now()
  );
  assert.ok(c9);
  assert.equal(c9.pets.owned.pet_flame_qilin.level, 3_500_000);
  const expectedTotal9 = getPetCumulativeXpBigInt(99) + 100000000000000000000n;
  const actualTotal9 = getPetCumulativeXpBigInt(3_500_000) + getPetXpBigInt(c9.pets.owned.pet_flame_qilin);
  assert.equal(actualTotal9, expectedTotal9);

  // Case 10: Invalid activePetId & mismatched key purged while valid pet still settles cleanly
  const c10 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case10',
      level: 120,
      pets: {
        activePetId: ['pet_bamboo_hound'],
        owned: {
          pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 99, xp: String(req99 + 1n) },
          pet_iron_ape: { id: 'wrong_id', level: 10, xp: '100' },
        },
      },
    }), Date.now()
  );
  assert.ok(c10);
  assert.equal(c10.pets.activePetId, null);
  assert.equal(Object.prototype.hasOwnProperty.call(c10.pets.owned, 'pet_iron_ape'), false);
  assert.equal(c10.pets.owned.pet_bamboo_hound.level, 100);
  assert.equal(getPetXpBigInt(c10.pets.owned.pet_bamboo_hound), 1n);

  // Case 11: Multi-pet independent settle under player level 200
  const c11 = parseSaveJson(
    wrapLegacySaveJson({
      playerName: 'Case11',
      level: 200,
      pets: {
        activePetId: 'pet_flame_qilin',
        owned: {
          pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 1, xp: '0', stageTier: 1 },
          pet_iron_ape: { id: 'pet_iron_ape', level: 50, xp: '5000000', stageTier: 2 },
          pet_flame_qilin: { id: 'pet_flame_qilin', level: 99, xp: '1000000000000', stageTier: 3 },
        },
      },
    }), Date.now()
  );
  assert.ok(c11);
  assert.equal(c11.pets.owned.pet_bamboo_hound.level, 1);
  assert.ok(c11.pets.owned.pet_iron_ape.level > 50 && c11.pets.owned.pet_iron_ape.level < 200);
  assert.equal(c11.pets.owned.pet_flame_qilin.level, 200);

  // Case 12: Repeat normalizePetsState & WDCS1 encrypted roundtrip strict idempotency
  const jsonBefore = serializeGameStateToJson(c11);
  normalizePetsState(c11);
  assert.equal(serializeGameStateToJson(c11), jsonBefore);
  const encToken = exportSaveJson(c11, Date.now());
  const dec = importEncryptedSave(encToken, Date.now());
  assert.equal(dec.ok, true);
  if (dec.ok) {
    assert.deepEqual(dec.state.pets, c11.pets);
    assert.equal(dec.state.petXpFormatVersion, CURRENT_PET_XP_FORMAT_VERSION);
    assert.equal(dec.state.level, c11.level);
    const snapDecBefore = serializeGameStateToJson(dec.state);
    normalizePetsState(dec.state);
    assert.equal(serializeGameStateToJson(dec.state), snapDecBefore);
  }
});

test('B32-SIM-R23-R29: R23-R29 progression simulation under implemented Scheme B runtime (R29 rewards frozen)', () => {
  const specs: Array<{ realmLabel: string; bossId: string; playerCap: number }> = [
    { realmLabel: 'R23_金仙', bossId: 'boss_v9_ic_channel_warden', playerCap: 4277 },
    { realmLabel: 'R26_仙尊', bossId: 'end_xianzun_1', playerCap: 25000 },
    { realmLabel: 'R26_仙尊', bossId: 'end_xianzun_10', playerCap: 50000 },
    { realmLabel: 'R27_仙王', bossId: 'end_xianwang_1', playerCap: 34682 },
    { realmLabel: 'R27_仙王', bossId: 'end_xianwang_10', playerCap: 1972296 },
    { realmLabel: 'R28_准仙帝', bossId: 'end_quasidi_1', playerCap: 3349515 },
    { realmLabel: 'R28_准仙帝', bossId: 'end_quasidi_10', playerCap: 3349515 },
    { realmLabel: 'R29_仙帝', bossId: 'end_xiandi_1', playerCap: 8420124 },
    { realmLabel: 'R29_祭道', bossId: 'end_jidao_1', playerCap: 15990818 },
    { realmLabel: 'R29_超脱源海', bossId: 'beyond_dao_1', playerCap: 41700000 },
    { realmLabel: 'R29_超脱源海', bossId: 'beyond_dao_4', playerCap: 41700000 },
    { realmLabel: 'R29_超脱源海', bossId: 'beyond_dao_10', playerCap: 41700000 },
    { realmLabel: 'R29_终极铜棺', bossId: 'special_boss_copper_coffin_lord', playerCap: 41700000 },
  ];

  const killScenarios = [
    { label: '1kill', kills: 1 },
    { label: '10kills', kills: 10 },
    { label: '24h_cd_24kills', kills: 24 },
    { label: '100kills', kills: 100 },
  ];

  for (const sp of specs) {
    const monster = MONSTERS[sp.bossId];
    assert.ok(monster, `Missing monster ${sp.bossId}`);
    const singlePetXp = BigInt(Math.max(1, Math.floor(monster.xpReward * 0.5)));
    const capCumReq = getPetCumulativeXpBigInt(sp.playerCap);
    const estKillsToCap = Number(capCumReq) / Number(singlePetXp);

    for (const sc of killScenarios) {
      const s = makePlayerAtLevel(`Sim_${sp.bossId}_${sc.label}`, sp.playerCap, 29);
      s.pets.owned.pet_bamboo_hound = { id: 'pet_bamboo_hound', level: 1, xp: 0n, stageTier: 1 };
      s.pets.activePetId = 'pet_bamboo_hound';

      grantActivePetXp(s, monster.xpReward, sc.kills);
      const finalLevel = s.pets.owned.pet_bamboo_hound.level;
      const finalXp = getPetXpBigInt(s.pets.owned.pet_bamboo_hound);
      assert.ok(finalLevel <= sp.playerCap && finalLevel >= 1);

      const singleInstantCap = sc.kills === 1 && finalLevel === sp.playerCap;
      let note = 'Normal progression under frozen R29 XP';
      if (sp.bossId === 'end_quasidi_1' && sc.label === '24h_cd_24kills') {
        note = 'R28 baseline 24h steady catch-up';
      } else if (singleInstantCap) {
        note = 'Expected pre-B-3-3 observation: frozen R29 xpReward hits cap in 1 kill (deferred to B-3-3)';
      }

      simRows.push({
        realm_label: sp.realmLabel,
        boss_id: sp.bossId,
        boss_name: monster.name,
        player_cap_level: sp.playerCap,
        monster_xp_reward: monster.xpReward,
        single_kill_pet_xp: singlePetXp.toString(10),
        kills_to_cap_estimate: estKillsToCap.toFixed(2),
        scenario: sc.label,
        kills_count: sc.kills,
        total_pet_xp_gained: (singlePetXp * BigInt(sc.kills)).toString(10),
        resulting_pet_level: finalLevel,
        remaining_or_overflow_xp: finalXp.toString(10),
        at_player_cap: finalLevel === sp.playerCap,
        single_kill_instant_cap: singleInstantCap,
        b32_note: note,
      });
    }
  }
});

function fightOnlineOnce(
  state: GameState,
  mapId: string,
  monsterId: string,
  rng: () => number,
  maxSec = 30
): { won: boolean; elapsedSec: number } {
  const start = startCombatActivity(state, mapId, monsterId, false);
  assert.equal(start.ok, true, `Failed to start combat on ${monsterId}: ${start.reason}`);
  let elapsed = 0;
  while (state.activity.type === 'combat' && elapsed < maxSec) {
    const ev = advanceGame(state, 0.2, { now: Date.now(), speedMultiplier: 1, rng: rng });
    elapsed = Number((elapsed + 0.2).toFixed(2));
    if (ev.killed) return { won: true, elapsedSec: elapsed };
  }
  return { won: state.activity.type !== 'combat' && (state.codex.monsters[monsterId] ?? 0) > 0, elapsedSec: elapsed };
}

test('B32-PARITY-01: Online vs Offline identical player XP + active pet XP + multi-pet catch-up parity', () => {
  const setupParityState = (tag: string, playerLevel: number, mapId: string, realmIndex: number) => {
    const s =
      realmIndex >= 20
        ? buildBenchmarkPlayerStateForRealm(realmIndex, { modEnabled: true, mode: 'reachable' })
        : makePlayerAtLevel(`Parity_${tag}`, playerLevel, realmIndex);
    s.playerName = `Parity_${tag}`;
    s.level = playerLevel;
    if (realmIndex < 20) {
      s.baseAttributes = { strength: 5e14, constitution: 5e14, agility: 5e6, boneRoot: 5e6, comprehension: 5e6 };
      s.defeatedBosses.push('bandit_chief', 'mine_guardian', 'stone_golem_king', 'crimson_demon_lord');
      syncUnlockedMaps(s);
    }
    if (!s.unlockedMaps.includes(mapId)) s.unlockedMaps.push(mapId);
    const st = computeDerivedStats(s);
    s.currentHp = st.maxHp;
    s.currentQi = st.maxQi;
    return s;
  };

  // Scenario A: Active pet leveling with player level up catching up a benched pet with historical overflow
  const req99 = xpForPetLevelBigInt(99);
  const runCase = (
    scenarioId: string,
    mapId: string,
    monsterId: string,
    playerLevelStart: number,
    kills: number,
    preOverflowBench: bigint,
    offlineSec: number,
    prePlayerXp = 0
  ) => {
    const useRealm = mapId === 'endgame_quasidi_domain' ? 28 : 15;
    const onState = setupParityState(`${scenarioId}_on`, playerLevelStart, mapId, useRealm);
    const offState = setupParityState(`${scenarioId}_off`, playerLevelStart, mapId, useRealm);

    for (const s of [onState, offState]) {
      if (prePlayerXp > 0) s.xp = prePlayerXp;
      s.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: 0n, stageTier: 3 };
      s.pets.owned.pet_bamboo_hound = {
        id: 'pet_bamboo_hound',
        level: Math.min(99, playerLevelStart),
        xp: preOverflowBench,
        stageTier: 1,
      };
      s.pets.activePetId = 'pet_flame_qilin';
    }

    const rngOff = createSeededRng(18332);
    assert.equal(startCombatActivity(offState, mapId, monsterId, false).ok, true);
    const rep = calculateAndApplyOfflineProgress(offState, offlineSec, { now: Date.now(), rng: rngOff });
    assert.ok(rep && rep.kills >= 1, `${scenarioId} offline must achieve >= 1 kill`);

    const rngOn = createSeededRng(18332);
    for (let i = 0; i < rep.kills; i++) {
      const r = fightOnlineOnce(onState, mapId, monsterId, rngOn);
      assert.equal(r.won, true, `Online fight ${scenarioId} kill #${i} must win`);
    }

    const exactParity =
      onState.level === offState.level &&
      onState.pets.owned.pet_flame_qilin.level === offState.pets.owned.pet_flame_qilin.level &&
      getPetXpBigInt(onState.pets.owned.pet_flame_qilin) === getPetXpBigInt(offState.pets.owned.pet_flame_qilin) &&
      onState.pets.owned.pet_bamboo_hound.level === offState.pets.owned.pet_bamboo_hound.level &&
      getPetXpBigInt(onState.pets.owned.pet_bamboo_hound) === getPetXpBigInt(offState.pets.owned.pet_bamboo_hound);

    assert.equal(exactParity, true, `Online/Offline parity mismatch in ${scenarioId}`);
    if (kills > 0) {
      assert.ok(rep.kills >= 1);
    }

    parityRows.push({
      scenario_id: scenarioId,
      map_id: mapId,
      monster_id: monsterId,
      kills: rep.kills,
      player_level_before: playerLevelStart,
      player_level_after_online: onState.level,
      player_level_after_offline: offState.level,
      active_pet_id: 'pet_flame_qilin',
      active_pet_level_online: onState.pets.owned.pet_flame_qilin.level,
      active_pet_level_offline: offState.pets.owned.pet_flame_qilin.level,
      active_pet_xp_online: serializePetXp(getPetXpBigInt(onState.pets.owned.pet_flame_qilin)),
      active_pet_xp_offline: serializePetXp(getPetXpBigInt(offState.pets.owned.pet_flame_qilin)),
      bench_pet_level_online: onState.pets.owned.pet_bamboo_hound.level,
      bench_pet_level_offline: offState.pets.owned.pet_bamboo_hound.level,
      bench_pet_xp_online: serializePetXp(getPetXpBigInt(onState.pets.owned.pet_bamboo_hound)),
      bench_pet_xp_offline: serializePetXp(getPetXpBigInt(offState.pets.owned.pet_bamboo_hound)),
      exact_parity: exactParity,
    });
  };

  runCase('PARITY-EARLY-BAMBOO', 'bamboo_forest', 'bamboo_wolf', 10, 12, 0n, 36);
  runCase('PARITY-LV99-TO-100-CATCHUP', 'crimson_mountain', 'crimson_beast', 99, 10, req99 * 3n + 123n, 40, 1e12);
  runCase('PARITY-R28-QUASIDI-BOSS', 'endgame_quasidi_domain', 'end_quasidi_1', 3_349_515, 1, 1_000_000_000n, 60);
});

test('B32-PERF-01: Batch binary-search solver performance >= 1,000 iterations up to Lv.41,700,000', () => {
  // Small baseline naive step-by-step comparison on 1 -> 10,000 (bounded)
  const xp10k = getPetCumulativeXpBigInt(10_000);
  const tNaiveStart = performance.now();
  const naiveIters = 10;
  let naiveFinalLevel = 1;
  for (let i = 0; i < naiveIters; i++) {
    let lvl = 1;
    let rem = xp10k;
    while (lvl < 10_000) {
      const req = xpForPetLevelBigInt(lvl);
      if (rem < req) break;
      rem -= req;
      lvl += 1;
    }
    naiveFinalLevel = lvl;
  }
  const naiveElapsed = Math.max(0.001, performance.now() - tNaiveStart);
  assert.equal(naiveFinalLevel, 10_000);

  perfRows.push({
    benchmark_id: 'PERF-NAIVE-BASELINE-10K',
    description: 'Step-by-step while loop baseline 1 -> 10,000',
    solver_type: 'naive_while_small_baseline',
    target_jump_levels: 10_000,
    pets_per_iteration: 1,
    iterations: naiveIters,
    total_solves: naiveIters,
    total_elapsed_ms: naiveElapsed.toFixed(3),
    avg_us_per_solve: ((naiveElapsed * 1000) / naiveIters).toFixed(2),
    ops_per_sec: ((naiveIters * 1000) / naiveElapsed).toFixed(0),
    final_level: naiveFinalLevel,
    passed: true,
  });

  const scales: Array<{ id: string; desc: string; targetCap: number; addXp: bigint; iterations: number }> = [
    {
      id: 'PERF-BIN-100',
      desc: 'BigInt binary search Lv.1 -> Lv.100',
      targetCap: 100,
      addXp: getPetCumulativeXpBigInt(100),
      iterations: 2000,
    },
    {
      id: 'PERF-BIN-10K',
      desc: 'BigInt binary search Lv.1 -> Lv.10,000',
      targetCap: 10_000,
      addXp: xp10k,
      iterations: 2000,
    },
    {
      id: 'PERF-BIN-3.5M',
      desc: 'BigInt binary search Lv.1 -> Lv.3,500,000',
      targetCap: 3_500_000,
      addXp: getPetCumulativeXpBigInt(3_500_000),
      iterations: 1500,
    },
    {
      id: 'PERF-BIN-41.7M',
      desc: 'BigInt binary search Lv.1 -> Lv.41,700,000',
      targetCap: 41_700_000,
      addXp: getPetCumulativeXpBigInt(41_700_000),
      iterations: 1500,
    },
  ];

  for (const sc of scales) {
    // Warm up JIT slightly
    solvePetLevelUpBigInt(1, sc.addXp, 0n, sc.targetCap);
    const t0 = performance.now();
    let finalLevel = 1;
    for (let i = 0; i < sc.iterations; i++) {
      finalLevel = solvePetLevelUpBigInt(1, 0n, sc.addXp + BigInt(i % 7), sc.targetCap).nextLevel;
    }
    const elapsedMs = Math.max(0.001, performance.now() - t0);
    const avgUs = (elapsedMs * 1000) / sc.iterations;
    const opsPerSec = (sc.iterations * 1000) / elapsedMs;
    assert.equal(finalLevel, sc.targetCap);
    assert.ok(avgUs < 50_000, `${sc.id} single solve must be well below 50ms`);

    perfRows.push({
      benchmark_id: sc.id,
      description: sc.desc,
      solver_type: 'binary_search_bigint',
      target_jump_levels: sc.targetCap,
      pets_per_iteration: 1,
      iterations: sc.iterations,
      total_solves: sc.iterations,
      total_elapsed_ms: elapsedMs.toFixed(3),
      avg_us_per_solve: avgUs.toFixed(2),
      ops_per_sec: opsPerSec.toFixed(0),
      final_level: finalLevel,
      passed: true,
    });
  }

  // Multi-pet batch catchUpOwnedPetsToPlayerLevel benchmark (3 pets at 41.7M cap x 500 iterations = 1,500 pet solves)
  const batchTemplate = makePlayerAtLevel('Perf_MultiPet', 41_700_000);
  const xpHalf = getPetCumulativeXpBigInt(15_000_000);
  const xpMid = getPetCumulativeXpBigInt(3_500_000);
  const xpCap = getPetCumulativeXpBigInt(41_700_000);
  const multiIters = 500;
  const tBatchStart = performance.now();
  let lastCapLevel = 1;
  for (let i = 0; i < multiIters; i++) {
    batchTemplate.pets.owned.pet_bamboo_hound = { id: 'pet_bamboo_hound', level: 1, xp: 0n, stageTier: 1 };
    batchTemplate.pets.owned.pet_iron_ape = { id: 'pet_iron_ape', level: 1, xp: 0n, stageTier: 2 };
    batchTemplate.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: 0n, stageTier: 3 };
    setPetXpBigInt(batchTemplate.pets.owned.pet_bamboo_hound, xpMid);
    setPetXpBigInt(batchTemplate.pets.owned.pet_iron_ape, xpHalf);
    setPetXpBigInt(batchTemplate.pets.owned.pet_flame_qilin, xpCap);
    catchUpOwnedPetsToPlayerLevel(batchTemplate);
    lastCapLevel = batchTemplate.pets.owned.pet_flame_qilin.level;
  }
  const batchElapsedMs = Math.max(0.001, performance.now() - tBatchStart);
  const totalBatchSolves = multiIters * 3;
  assert.equal(lastCapLevel, 41_700_000);

  perfRows.push({
    benchmark_id: 'PERF-BATCH-3PETS-41.7M',
    description: 'catchUpOwnedPetsToPlayerLevel 3 owned pets at Lv.41.7M cap',
    solver_type: 'binary_search_bigint',
    target_jump_levels: 41_700_000,
    pets_per_iteration: 3,
    iterations: multiIters,
    total_solves: totalBatchSolves,
    total_elapsed_ms: batchElapsedMs.toFixed(3),
    avg_us_per_solve: ((batchElapsedMs * 1000) / totalBatchSolves).toFixed(2),
    ops_per_sec: ((totalBatchSolves * 1000) / batchElapsedMs).toFixed(0),
    final_level: lastCapLevel,
    passed: true,
  });
});

after(() => {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_2_CURVE_MILESTONES.csv'),
    toCsv(
      [
        'level',
        'segment',
        'single_level_xp',
        'cumulative_xp_from_1',
        'approx_single_sci',
        'approx_cum_sci',
        'inverse_at_minus_1',
        'inverse_at_exact',
        'inverse_at_plus_1',
        'plus_one_preserved',
        'note',
      ],
      curveRows
    ),
    'utf8'
  );
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_2_R23_R29_SIMULATION.csv'),
    toCsv(
      [
        'realm_label',
        'boss_id',
        'boss_name',
        'player_cap_level',
        'monster_xp_reward',
        'single_kill_pet_xp',
        'kills_to_cap_estimate',
        'scenario',
        'kills_count',
        'total_pet_xp_gained',
        'resulting_pet_level',
        'remaining_or_overflow_xp',
        'at_player_cap',
        'single_kill_instant_cap',
        'b32_note',
      ],
      simRows
    ),
    'utf8'
  );
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_2_CATCHUP_PERF_RESULTS.csv'),
    toCsv(
      [
        'benchmark_id',
        'description',
        'solver_type',
        'target_jump_levels',
        'pets_per_iteration',
        'iterations',
        'total_solves',
        'total_elapsed_ms',
        'avg_us_per_solve',
        'ops_per_sec',
        'final_level',
        'passed',
      ],
      perfRows
    ),
    'utf8'
  );
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_2_ONLINE_OFFLINE_PARITY.csv'),
    toCsv(
      [
        'scenario_id',
        'map_id',
        'monster_id',
        'kills',
        'player_level_before',
        'player_level_after_online',
        'player_level_after_offline',
        'active_pet_id',
        'active_pet_level_online',
        'active_pet_level_offline',
        'active_pet_xp_online',
        'active_pet_xp_offline',
        'bench_pet_level_online',
        'bench_pet_level_offline',
        'bench_pet_xp_online',
        'bench_pet_xp_offline',
        'exact_parity',
      ],
      parityRows
    ),
    'utf8'
  );
  assert.ok(formatPetXpCompact(123456n).length > 0);
  assert.ok(MAX_PET_XP_BIGINT > 0n);
  cleanupIsolatedReportDir(REPORT_DIR);
});
