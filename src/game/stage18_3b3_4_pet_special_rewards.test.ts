import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { SPECIAL_PET_XP_REWARDS } from './data/endgameBossData';
import { MONSTERS } from './data/maps';
import { createSeededRng } from './stage18_3b1_v2_runner';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { buildBenchmarkPlayerStateForRealm } from './systems/globalBalanceAuditSystem';
import { getDisplayMonster } from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  clearPetXpAnomalyLog,
  deserializePetXp,
  getPetXpAnomalyLog,
  getPetXpBigInt,
  MAX_PET_XP_BIGINT,
  PetXpPersistenceOverflowError,
  resolvePetXpReward,
  serializePetXp,
} from './systems/petXpSystem';
import {
  getPetCumulativeXpBigInt,
  getPetLevelFromTotalXpBigInt,
  grantActivePetXpFromKill,
  normalizePetsState,
} from './systems/questSystem';
import { createInitialGameState, exportEncryptedSave, importEncryptedSave, parseSaveJson, serializeGameStateToJson } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import type { GameState, MonsterDefinition } from './types';

import { cleanupIsolatedReportDir, createIsolatedReportDir } from './testReportIsolation';

const REPORT_DIR = createIsolatedReportDir('stage18_3b3_4');

function toCsv<T extends object>(headers: (keyof T)[], rows: T[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n';
}

const APPROVED_SPECIAL_REWARDS: Array<{ id: string; exactDecimal: string }> = [
  { id: 'beyond_dao_1', exactDecimal: '8388608000000000000' },
  { id: 'beyond_dao_2', exactDecimal: '20971520000000000000' },
  { id: 'beyond_dao_3', exactDecimal: '41943040000000000000' },
  { id: 'beyond_dao_4', exactDecimal: '83886080000000000000' },
  { id: 'beyond_dao_5', exactDecimal: '83886080000000000000' },
  { id: 'beyond_dao_6', exactDecimal: '83886080000000000000' },
  { id: 'beyond_dao_7', exactDecimal: '83886080000000000000' },
  { id: 'beyond_dao_8', exactDecimal: '83886080000000000000' },
  { id: 'beyond_dao_9', exactDecimal: '83886080000000000000' },
  { id: 'beyond_dao_10', exactDecimal: '83886080000000000000' },
  { id: 'special_boss_copper_coffin_lord', exactDecimal: '125000000000000000000' },
];

interface SpecialRewardCsvRow {
  boss_id: string;
  boss_name: string;
  player_xp_reward_number: number;
  pet_xp_reward_decimal: string;
  resolved_rule_type: string;
  source_data_type: string;
  legacy_precision_lost_pet: boolean;
  verified_exact_bigint: boolean;
}

interface TestMatrixCsvRow {
  test_group: string;
  case_id: string;
  input_summary: string;
  expected: string;
  actual: string;
  status: string;
}

interface ParityLogRow {
  bossId: string;
  kills: number;
  playerXpOnline: number;
  playerXpOffline: number;
  petLevelOnline: number;
  petLevelOffline: number;
  petRemXpOnline: string;
  petRemXpOffline: string;
  petTotalBigIntOnline: string;
  petTotalBigIntOffline: string;
  overflowOnline: string;
  overflowOffline: string;
}

interface PerfLogRow {
  benchId: string;
  phase: 'reward_resolution' | 'batch_settlement_solve' | 'catchup_all_pets';
  iterations: number;
  elapsedMs: number;
  nsPerOp: number;
}

const specialRewardRows: SpecialRewardCsvRow[] = [];
const matrixRows: TestMatrixCsvRow[] = [];
const parityRows: ParityLogRow[] = [];
const perfRows: PerfLogRow[] = [];

function makeCombatCapableR29State(name: string, playerLv: number, activePetId: string | null = 'pet_flame_qilin'): GameState {
  const s = buildBenchmarkPlayerStateForRealm(29, { modEnabled: true });
  s.playerName = name;
  s.level = playerLv;
  s.xp = 0;
  s.defeatedBosses = Object.keys(MONSTERS);
  s.baseAttributes = {
    strength: 100_000_000,
    constitution: 100_000_000,
    agility: 100_000_000,
    boneRoot: 100_000_000,
    comprehension: 100_000_000,
  };
  // Use ultra-capable beyond-dao weapon boost via beyondDaoBonuses so online & offline defeat any R29 special boss in 1st kill cycle
  s.beyondDaoBonuses = {
    atkPct: 500_000, // guarantees fast decisive kill across beyond_dao_1..10 & copper_coffin_lord
    defPct: 500_000,
    maxHpPct: 500_000,
    maxQiPct: 1000,
    critDmgPct: 10,
    hitRatePct: 1,
    dodgeRatePct: 1,
  };
  s.pets = {
    activePetId,
    owned: activePetId
      ? {
          [activePetId]: { id: activePetId, level: 1, xp: 0n, stageTier: 1 },
        }
      : {},
  };
  for (const mId of ['bamboo_forest', 'endgame_beyond_jidao_domain']) {
    if (!s.unlockedMaps.includes(mId)) s.unlockedMaps.push(mId);
  }
  const st = computeDerivedStats(s);
  s.currentHp = st.maxHp;
  s.currentQi = st.maxQi;
  return s;
}

test('B34-T1: Verify all 11 R29 special boss independent petXpReward decimal strings & BigInt parity', () => {
  const modProbe = createInitialGameState('B34_ModProbe', { now: 1_700_000_000_000 });
  toggleModPack(modProbe, 'perfect_zhetian', true);

  for (const spec of APPROVED_SPECIAL_REWARDS) {
    const rawMob = MONSTERS[spec.id];
    const modMob = getDisplayMonster(modProbe, spec.id);
    assert.ok(rawMob, `Missing raw monster ${spec.id}`);
    assert.ok(modMob, `Missing display monster ${spec.id}`);
    assert.equal(SPECIAL_PET_XP_REWARDS[spec.id], spec.exactDecimal);
    assert.equal(rawMob.petXpReward, spec.exactDecimal);
    assert.equal(modMob.petXpReward, spec.exactDecimal);

    const res = resolvePetXpReward(modMob);
    assert.equal(res.ok, true);
    assert.equal(res.ruleType, 'special_monster_pet_xp');
    assert.equal(res.sourceKind, 'monster_petXpReward');
    assert.equal(res.sourceDataType, 'decimal_string');
    assert.equal(res.precisionRisk, false);
    assert.equal(res.legacyPrecisionLost, false);
    assert.equal(res.perKillXp, BigInt(spec.exactDecimal));

    // Confirm player xpReward remained untouched
    if (spec.id === 'special_boss_copper_coffin_lord') {
      assert.equal(rawMob.xpReward, 1e20);
    } else if (spec.id === 'beyond_dao_1') {
      assert.equal(rawMob.xpReward, 16777216000000000000);
    }

    specialRewardRows.push({
      boss_id: spec.id,
      boss_name: modMob.name,
      player_xp_reward_number: rawMob.xpReward,
      pet_xp_reward_decimal: spec.exactDecimal,
      resolved_rule_type: res.ruleType,
      source_data_type: res.sourceDataType,
      legacy_precision_lost_pet: res.legacyPrecisionLost,
      verified_exact_bigint: res.perKillXp === BigInt(spec.exactDecimal),
    });
    matrixRows.push({
      test_group: 'T1_SPECIAL_BOSS_REWARDS',
      case_id: spec.id,
      input_summary: `petXpReward='${spec.exactDecimal}'`,
      expected: spec.exactDecimal,
      actual: res.perKillXp.toString(10),
      status: 'PASS',
    });
  }
});

test('B34-T2: Default 50% rule across safe Number, BigInt, string, odd, zero, negative, float, invalid string & unsafe Number', () => {
  clearPetXpAnomalyLog();

  // 1) Safe integer Number (even + odd + MAX_SAFE_INTEGER)
  const rSafeOdd = resolvePetXpReward(null, 2001);
  assert.equal(rSafeOdd.ok, true);
  assert.equal(rSafeOdd.perKillXp, 1000n);
  assert.equal(rSafeOdd.precisionRisk, false);

  const rMaxSafe = resolvePetXpReward(null, Number.MAX_SAFE_INTEGER); // 9007199254740991
  assert.equal(rMaxSafe.ok, true);
  assert.equal(rMaxSafe.perKillXp, 4_503_599_627_370_495n);
  assert.equal(rMaxSafe.precisionRisk, false);

  // 2) BigInt (odd 21 digits -> exact floor)
  const rBigInt = resolvePetXpReward(null, 100_000_000_000_000_000_001n);
  assert.equal(rBigInt.ok, true);
  assert.equal(rBigInt.perKillXp, 50_000_000_000_000_000_000n);
  assert.equal(rBigInt.sourceDataType, 'bigint');
  assert.equal(rBigInt.precisionRisk, false);

  // 3) Canonical decimal integer string (odd)
  const rDecStr = resolvePetXpReward(null, '123456789012345678901');
  assert.equal(rDecStr.ok, true);
  assert.equal(rDecStr.perKillXp, 61728394506172839450n);
  assert.equal(rDecStr.sourceDataType, 'decimal_string');
  assert.equal(rDecStr.precisionRisk, false);

  // 4) Odd small numbers floor(1 * 0.5) = 0n, floor(3 * 0.5) = 1n
  assert.equal(resolvePetXpReward(null, 1).perKillXp, 0n);
  assert.equal(resolvePetXpReward(null, 3).perKillXp, 1n);

  // 5) Zero XP
  assert.equal(resolvePetXpReward(null, 0).perKillXp, 0n);
  assert.equal(resolvePetXpReward(null, 0n).perKillXp, 0n);
  assert.equal(resolvePetXpReward(null, '0').perKillXp, 0n);

  // 6) Negative XP -> rejected with anomaly audit
  const rNegNum = resolvePetXpReward(null, -50);
  const rNegBig = resolvePetXpReward(null, -1n);
  const rNegStr = resolvePetXpReward(null, '-10');
  assert.equal(rNegNum.ok, false);
  assert.equal(rNegNum.perKillXp, 0n);
  assert.equal(rNegBig.ok, false);
  assert.equal(rNegStr.ok, false);

  // 7) Non-integer Number vs fractional/scientific string
  const rFracNum = resolvePetXpReward(null, 101.9);
  assert.equal(rFracNum.ok, true);
  assert.equal(rFracNum.perKillXp, 50n);
  assert.equal(rFracNum.precisionProvenance, 'fractional_truncated');

  const rFracStr = resolvePetXpReward(null, '12.5');
  assert.equal(rFracStr.ok, false);
  assert.equal(rFracStr.perKillXp, 0n);

  // 8) Invalid strings
  const rBadStr = resolvePetXpReward(null, 'not_a_number');
  const rSciStr = resolvePetXpReward(null, '1e20');
  assert.equal(rBadStr.ok, false);
  assert.equal(rSciStr.ok, false);

  // 9) Unsafe Number (> MAX_SAFE_INTEGER) -> must flag precision lost honestly and record anomaly
  const rUnsafeNum = resolvePetXpReward(null, 1e20);
  assert.equal(rUnsafeNum.ok, true);
  assert.equal(rUnsafeNum.precisionRisk, true);
  assert.equal(rUnsafeNum.legacyPrecisionLost, true);
  assert.equal(rUnsafeNum.precisionProvenance, 'confirmed_number_precision_lost');

  assert.ok(
    getPetXpAnomalyLog().some((e) => e.strategy === 'unsafe_number_legacy_precision_lost'),
    'Must audit unsafe upstream Number source'
  );
  assert.ok(
    getPetXpAnomalyLog().some((e) => e.strategy === 'invalid_reset_zero'),
    'Must audit negative/invalid inputs'
  );

  matrixRows.push({
    test_group: 'T2_DEFAULT_50_PCT',
    case_id: 'ALL_9_SOURCE_CASES',
    input_summary: 'safe/bigint/decStr/odd/0/neg/float/invalid/1e20',
    expected: 'exact BigInt floor & honest unsafe anomaly',
    actual: 'all 9 cases verified',
    status: 'PASS',
  });
});

test('B34-T3: Independent petXpReward priority overrides default 50% without altering player xpReward', () => {
  const hybridMonster: MonsterDefinition = {
    ...MONSTERS.wild_rabbit,
    id: 'test_priority_mob',
    xpReward: 1_000_000,
    petXpReward: '1234567890123456789012345',
  };
  const r = resolvePetXpReward(hybridMonster);
  assert.equal(r.ok, true);
  assert.equal(r.ruleType, 'special_monster_pet_xp');
  assert.equal(r.perKillXp, 1234567890123456789012345n);

  const s = makeCombatCapableR29State('B34_PriorityCheck', 41_700_000, 'pet_flame_qilin');
  const grantRes = grantActivePetXpFromKill(s, hybridMonster, hybridMonster.xpReward, 1);
  assert.equal(grantRes.xpGainedBigInt, 1234567890123456789012345n);
  // Player xp was untouched unless grantPlayerXp called separately
  assert.equal(s.xp, 0);

  // Also test beyond_dao_4 missing petXpReward hypothetical fallback keeps player XP unaffected
  const missingSpecial = { ...MONSTERS.beyond_dao_4 };
  delete missingSpecial.petXpReward;
  const rMissing = resolvePetXpReward(missingSpecial);
  assert.equal(rMissing.ruleType, 'default_half_player_xp');
  assert.equal(rMissing.legacyPrecisionLost, true);
  assert.ok(rMissing.perKillXp > 0n);

  matrixRows.push({
    test_group: 'T3_SPECIAL_PRIORITY',
    case_id: 'PET_XP_OVERRIDES_50PCT',
    input_summary: 'xpReward=1000000, petXpReward=1234567890123456789012345',
    expected: '1234567890123456789012345n (no +50% stack)',
    actual: grantRes.xpGainedBigInt.toString(10),
    status: 'PASS',
  });
});

test('B34-T4: Online combat kills (regular, beyond_dao_1/4/10, copper_coffin_lord, no-pet, invalid activePetId & dup guard)', () => {
  const runOnlineOneKill = (mobId: string, playerLv: number, activePetId: string | null) => {
    const s = makeCombatCapableR29State(`B34_On_${mobId}`, playerLv, activePetId);
    const mob = getDisplayMonster(s, mobId)!;
    assert.ok(mob);
    assert.equal(startCombatActivity(s, mob.mapId, mobId, false).ok, true);
    let killed = false;
    const rng = createSeededRng(42);
    for (let i = 0; i < 600; i++) {
      const ev = tickCombat(s, 0.2, rng);
      if (ev.killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true, `Failed online kill for ${mobId}`);
    return { s, mob };
  };

  // 1) Regular monster: wild_rabbit (xpReward = 14 -> 7n pet XP)
  {
    const { s } = runOnlineOneKill('wild_rabbit', 50, 'pet_flame_qilin');
    const p = s.pets.owned.pet_flame_qilin;
    const cum = getPetCumulativeXpBigInt(p.level) + getPetXpBigInt(p);
    assert.equal(cum, 7n);
    assert.equal(s.combat.sessionXp, MONSTERS.wild_rabbit.xpReward);
  }

  // 2) R29 Special Bosses online
  for (const id of ['beyond_dao_1', 'beyond_dao_4', 'beyond_dao_10', 'special_boss_copper_coffin_lord']) {
    const { s } = runOnlineOneKill(id, 41_700_000, 'pet_flame_qilin');
    const p = s.pets.owned.pet_flame_qilin;
    const cum = getPetCumulativeXpBigInt(p.level) + getPetXpBigInt(p);
    assert.equal(cum, BigInt(SPECIAL_PET_XP_REWARDS[id]));
  }

  // 3) Continuous 3-kill wild_rabbit online
  {
    const s = makeCombatCapableR29State('B34_On_Multi', 50, 'pet_flame_qilin');
    assert.equal(startCombatActivity(s, 'bamboo_forest', 'wild_rabbit', true).ok, true);
    let k = 0;
    const rng = createSeededRng(77);
    for (let i = 0; i < 600 && k < 3; i++) {
      const ev = tickCombat(s, 0.2, rng);
      if (ev.killed) k++;
    }
    assert.equal(k, 3);
    const p = s.pets.owned.pet_flame_qilin;
    assert.equal(getPetCumulativeXpBigInt(p.level) + getPetXpBigInt(p), 21n);
  }

  // 4) No active pet / invalid activePetId + duplicate kill protection
  {
    const sNone = makeCombatCapableR29State('B34_On_NoPet', 41_700_000, null);
    sNone.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: 100n, stageTier: 1 };
    assert.equal(startCombatActivity(sNone, 'endgame_beyond_jidao_domain', 'beyond_dao_4', false).ok, true);
    for (let i = 0; i < 200; i++) if (tickCombat(sNone, 0.2, () => 0.5).killed) break;
    assert.equal(getPetXpBigInt(sNone.pets.owned.pet_flame_qilin), 100n);

    // Invalid activePetId
    const sBad = makeCombatCapableR29State('B34_On_BadPet', 41_700_000, 'pet_flame_qilin');
    sBad.pets.activePetId = 'non_existent_pet';
    const rBad = grantActivePetXpFromKill(sBad, MONSTERS.beyond_dao_4, MONSTERS.beyond_dao_4.xpReward, 1);
    assert.equal(rBad.xpGainedBigInt, 0n);
    assert.equal(getPetXpBigInt(sBad.pets.owned.pet_flame_qilin), 0n);

    // Duplicate kill protection on dead monsterHp <= 0
    const sDup = makeCombatCapableR29State('B34_On_DupGuard', 41_700_000, 'pet_flame_qilin');
    assert.equal(startCombatActivity(sDup, 'bamboo_forest', 'wild_rabbit', true).ok, true);
    sDup.combat.monsterHp = 0; // stale zero-HP state before tickCombat
    const evDup = tickCombat(sDup, 0.2, () => 0.5);
    assert.equal(evDup.killed, false);
    assert.equal(getPetXpBigInt(sDup.pets.owned.pet_flame_qilin), 0n);
  }

  matrixRows.push({
    test_group: 'T4_ONLINE_COMBAT',
    case_id: 'ONLINE_R29_SPECIAL_AND_GUARDS',
    input_summary: 'wild_rabbit, beyond_dao_1/4/10, copper_coffin, noPet, badId, dupGuard',
    expected: 'exact BigInt per-kill, 0 on inactive/invalid/dup',
    actual: 'all online checks passed',
    status: 'PASS',
  });
});

test('B34-T5 & T6: Offline settlement & 100% Online/Offline exact parity across ALL 11 R29 special bosses', () => {
  // Batch multi-kill offline on repeatable mob wild_rabbit (xpReward=14 -> 7n/kill) + cap overflow on copper_coffin_lord
  {
    const sMultiOff = makeCombatCapableR29State('B34_Off_MultiBatch', 41_700_000, 'pet_flame_qilin');
    assert.equal(startCombatActivity(sMultiOff, 'bamboo_forest', 'wild_rabbit', true).ok, true);
    const rep = calculateAndApplyOfflineProgress(sMultiOff, 60, { now: Date.now(), rng: createSeededRng(55) });
    assert.ok(rep && rep.kills >= 20, `Expected >=20 batch offline kills on wild_rabbit, got ${rep?.kills}`);
    const p = sMultiOff.pets.owned.pet_flame_qilin;
    const totalCum = getPetCumulativeXpBigInt(p.level) + getPetXpBigInt(p);
    assert.equal(totalCum, 7n * BigInt(rep.kills));

    // Offline capped overflow retention at cap=100,000
    const sCapOff = makeCombatCapableR29State('B34_Off_CapOver', 100_000, 'pet_flame_qilin');
    sCapOff.pets.owned.pet_flame_qilin.level = 100_000;
    assert.equal(startCombatActivity(sCapOff, 'bamboo_forest', 'wild_rabbit', true).ok, true);
    const repCap = calculateAndApplyOfflineProgress(sCapOff, 60, { now: Date.now(), rng: createSeededRng(55) });
    assert.ok(repCap && repCap.kills >= 20);
    const pCap = sCapOff.pets.owned.pet_flame_qilin;
    assert.equal(sCapOff.level, 100_000);
    assert.equal(pCap.level, 100_000);
    assert.equal(getPetXpBigInt(pCap), 7n * BigInt(repCap.kills));
  }

  // Exact Online vs Offline parity across ALL 11 R29 Special Bosses
  for (const spec of APPROVED_SPECIAL_REWARDS) {
    const sOn = makeCombatCapableR29State(`ParityOn_${spec.id}`, 41_700_000, 'pet_flame_qilin');
    const sOff = makeCombatCapableR29State(`ParityOff_${spec.id}`, 41_700_000, 'pet_flame_qilin');

    assert.equal(startCombatActivity(sOn, 'endgame_beyond_jidao_domain', spec.id, false).ok, true);
    let onKills = 0;
    const rngOn = createSeededRng(99);
    for (let i = 0; i < 200; i++) {
      const ev = tickCombat(sOn, 0.2, rngOn);
      if (ev.killed) {
        onKills++;
        break;
      }
    }
    assert.equal(onKills, 1, `Online kill failed for ${spec.id}`);

    assert.equal(startCombatActivity(sOff, 'endgame_beyond_jidao_domain', spec.id, false).ok, true);
    const offRep = calculateAndApplyOfflineProgress(sOff, 60, { now: Date.now(), rng: createSeededRng(99) });
    assert.equal(offRep?.kills, 1, `Offline kill failed for ${spec.id}`);

    const petOn = sOn.pets.owned.pet_flame_qilin;
    const petOff = sOff.pets.owned.pet_flame_qilin;
    const remOn = getPetXpBigInt(petOn);
    const remOff = getPetXpBigInt(petOff);
    const totalOn = getPetCumulativeXpBigInt(petOn.level) + remOn;
    const totalOff = getPetCumulativeXpBigInt(petOff.level) + remOff;

    assert.equal(petOn.level, petOff.level, `Pet level mismatch on ${spec.id}`);
    assert.equal(remOn, remOff, `Pet rem XP mismatch on ${spec.id}`);
    assert.equal(totalOn, BigInt(spec.exactDecimal), `Pet total XP mismatch vs approved spec on ${spec.id}`);
    assert.equal(totalOff, totalOn, `Offline total XP mismatch vs Online on ${spec.id}`);
    assert.equal(sOn.level, sOff.level, `Player level mismatch on ${spec.id}`);
    assert.equal(sOn.xp, sOff.xp, `Player XP mismatch on ${spec.id}`);

    parityRows.push({
      bossId: spec.id,
      kills: 1,
      playerXpOnline: sOn.xp,
      playerXpOffline: sOff.xp,
      petLevelOnline: petOn.level,
      petLevelOffline: petOff.level,
      petRemXpOnline: remOn.toString(10),
      petRemXpOffline: remOff.toString(10),
      petTotalBigIntOnline: totalOn.toString(10),
      petTotalBigIntOffline: totalOff.toString(10),
      overflowOnline: '0',
      overflowOffline: '0',
    });

    matrixRows.push({
      test_group: 'T5_T6_ONLINE_OFFLINE_PARITY',
      case_id: spec.id,
      input_summary: `1 kill online vs offline, lvCap=41700000`,
      expected: `lv=${petOn.level}, total=${spec.exactDecimal}`,
      actual: `on=${petOn.level}:${remOn.toString(10)} | off=${petOff.level}:${remOff.toString(10)}`,
      status: 'PASS',
    });
  }
});

test('B34-T7, T8, T9 & T10: Large bounds (1e15..MAX_PET_XP_BIGINT+1), save compat, BigInt conservation & legacy invariants', () => {
  // T7: 1e15..1e40, MAX_PET_XP_BIGINT, MAX_PET_XP_BIGINT + 1n fail-closed
  clearPetXpAnomalyLog();
  for (const mag of [10n ** 15n, 10n ** 18n, 10n ** 19n, 10n ** 20n, 10n ** 21n, 10n ** 40n, MAX_PET_XP_BIGINT - 5n, MAX_PET_XP_BIGINT]) {
    const s = createInitialGameState('B34_Mag', { now: 1_700_000_000_000 });
    s.level = 41_700_000;
    s.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: 0n, stageTier: 1 };
    s.pets.activePetId = 'pet_flame_qilin';
    const mob = { id: 'mag_mob', xpReward: 1, petXpReward: mag.toString(10) };
    const r = grantActivePetXpFromKill(s, mob, 1, 1);
    assert.equal(r.xpGainedBigInt, mag);
    const pet = s.pets.owned.pet_flame_qilin;
    const totalAfter = getPetCumulativeXpBigInt(pet.level) + getPetXpBigInt(pet);
    assert.equal(totalAfter, mag);
    const jsonRound = parseSaveJson(serializeGameStateToJson(s), Date.now());
    assert.ok(jsonRound);
    assert.equal(getPetXpBigInt(jsonRound.pets.owned.pet_flame_qilin), getPetXpBigInt(pet));
  }

  // Exceed MAX_PET_XP_BIGINT -> fail-closed: preserves existing XP & level untouched, records anomaly
  {
    const sOver = createInitialGameState('B34_OverflowReject', { now: 1_700_000_000_000 });
    sOver.level = 100;
    sOver.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 50, xp: 777n, stageTier: 1 };
    sOver.pets.activePetId = 'pet_flame_qilin';

    const overMob = { id: 'over_mob', xpReward: 1, petXpReward: (MAX_PET_XP_BIGINT + 1n).toString(10) };
    const rSingleOver = grantActivePetXpFromKill(sOver, overMob, 1, 1);
    assert.equal(rSingleOver.xpGainedBigInt, 0n);
    assert.equal(rSingleOver.levelsGained, 0);
    assert.equal(sOver.pets.owned.pet_flame_qilin.level, 50);
    assert.equal(getPetXpBigInt(sOver.pets.owned.pet_flame_qilin), 777n);

    // Batch multiplication overflow (cur + 2 * 6e59 > 1e60)
    const batchMob = { id: 'batch_over_mob', xpReward: 1, petXpReward: (6n * 10n ** 59n).toString(10) };
    const rBatchOver = grantActivePetXpFromKill(sOver, batchMob, 1, 2);
    assert.equal(rBatchOver.xpGainedBigInt, 0n);
    assert.equal(sOver.pets.owned.pet_flame_qilin.level, 50);
    assert.equal(getPetXpBigInt(sOver.pets.owned.pet_flame_qilin), 777n);

    // Serialization guard still throws PetXpPersistenceOverflowError on manually injected > MAX_PET_XP_BIGINT
    assert.throws(() => serializePetXp(MAX_PET_XP_BIGINT + 1n), PetXpPersistenceOverflowError);
    assert.ok(getPetXpAnomalyLog().some((e) => e.strategy === 'pet_xp_reward_overflow_rejected'));
  }

  // T8: Save compatibility (B-3-1 / B-3-2 / B-3-3 legacy + malformed activePetId + idempotency + missing petXpReward 50%)
  {
    const base = createInitialGameState('B34_LegacyCompat', { now: 1_700_000_000_000 });
    base.level = 200;
    const rawJson = JSON.parse(serializeGameStateToJson(base));
    rawJson.pets = {
      activePetId: ['pet_flame_qilin'],
      owned: {
        pet_flame_qilin: { id: 'pet_flame_qilin', level: 99, xp: '1000000', stageTier: 2 },
        bad_key: { id: 'wrong_id', level: 10, xp: 500 },
      },
    };
    delete rawJson.petXpFormatVersion;
    const loaded1 = parseSaveJson(JSON.stringify(rawJson), Date.now());
    assert.ok(loaded1);
    assert.equal(loaded1.pets.activePetId, null);
    assert.equal(loaded1.pets.owned.bad_key, undefined);
    assert.ok(loaded1.pets.owned.pet_flame_qilin.level > 99);
    const snap1 = serializeGameStateToJson(loaded1);
    normalizePetsState(loaded1);
    assert.equal(serializeGameStateToJson(loaded1), snap1);
    const wdcs = exportEncryptedSave(loaded1, Date.now());
    const wdcsRes = importEncryptedSave(wdcs, Date.now());
    assert.equal(wdcsRes.ok, true);
    assert.equal(deserializePetXp('125000000000000000000'), 125_000_000_000_000_000_000n);
  }

  // T9: BigInt conservation across multiple reward types & level transitions
  {
    const sCons = createInitialGameState('B34_Conserve', { now: 1_700_000_000_000 });
    sCons.level = 50_000;
    sCons.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: 333n, stageTier: 1 };
    sCons.pets.activePetId = 'pet_flame_qilin';

    let expectedTotal = 333n;
    const grants: Array<{ monster: Pick<MonsterDefinition, 'id' | 'xpReward' | 'petXpReward'> | null; pxp: number | bigint | string; k: number }> = [
      { monster: MONSTERS.wild_rabbit, pxp: MONSTERS.wild_rabbit.xpReward, k: 5 },
      { monster: null, pxp: 10_001n, k: 3 },
      { monster: null, pxp: '999999999999999999999', k: 2 },
      { monster: MONSTERS.beyond_dao_4, pxp: MONSTERS.beyond_dao_4.xpReward, k: 1 },
    ];
    for (const g of grants) {
      const before =
        getPetCumulativeXpBigInt(sCons.pets.owned.pet_flame_qilin.level) +
        getPetXpBigInt(sCons.pets.owned.pet_flame_qilin);
      assert.equal(before, expectedTotal);
      const res = grantActivePetXpFromKill(sCons, g.monster, g.pxp, g.k);
      expectedTotal += res.xpGainedBigInt;
      const after =
        getPetCumulativeXpBigInt(sCons.pets.owned.pet_flame_qilin.level) +
        getPetXpBigInt(sCons.pets.owned.pet_flame_qilin);
      assert.equal(after, expectedTotal);
    }
  }

  // T10: V11 canon boundary & Mod realm lock quick invariant check
  {
    const sV11 = createInitialGameState('B34_V11Canon', { now: 1_700_000_000_000 });
    toggleModPack(sV11, 'perfect_zhetian', true);
    assert.equal(sV11.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
    assert.equal(sV11.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
  }

  matrixRows.push({
    test_group: 'T7_T8_T9_T10',
    case_id: 'BOUNDS_COMPAT_CONSERVATION_REGRESSION',
    input_summary: '1e15..MAX+1, legacy compat, exact BigInt sum, V11 canon',
    expected: '0 XP creation/loss, fail-closed overflow',
    actual: 'all bounds & invariants verified',
    status: 'PASS',
  });
});

test('B34-PERF: Separate O(1) reward resolution timing vs batch settlement & catch-up timing', () => {
  const runPerf = (benchId: string, phase: PerfLogRow['phase'], iterations: number, maxMs: number, fn: () => unknown) => {
    const t0 = performance.now();
    let acc = 0n;
    for (let i = 0; i < iterations; i++) {
      const v = fn();
      if (typeof v === 'bigint') acc += v & 1n;
      else if (typeof v === 'number') acc += BigInt(v & 1);
    }
    const dt = performance.now() - t0;
    assert.ok(acc >= 0n);
    perfRows.push({
      benchId,
      phase,
      iterations,
      elapsedMs: Number(dt.toFixed(4)),
      nsPerOp: Number(((dt * 1e6) / iterations).toFixed(2)),
    });
    assert.ok(dt < maxMs, `${benchId} exceeded ${maxMs}ms: ${dt.toFixed(2)}ms`);
  };

  // 1) 10,000x default & special reward resolution (pure O(1) resolvePetXpReward)
  runPerf('PERF-RESOLVE-10K', 'reward_resolution', 10_000, 120, () => {
    const a = resolvePetXpReward(MONSTERS.wild_rabbit);
    const b = resolvePetXpReward(MONSTERS.beyond_dao_4);
    return a.perKillXp + b.perKillXp;
  });

  // 2) 1x R29 special boss batch settlement
  runPerf('PERF-SINGLE-R29-SETTLE', 'batch_settlement_solve', 1, 50, () => {
    const s = createInitialGameState('Perf_SingleR29', { now: 1_700_000_000_000 });
    s.level = 41_700_000;
    s.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: 0n, stageTier: 1 };
    s.pets.activePetId = 'pet_flame_qilin';
    return grantActivePetXpFromKill(s, MONSTERS.special_boss_copper_coffin_lord, MONSTERS.special_boss_copper_coffin_lord.xpReward, 1).xpGainedBigInt;
  });

  // 3) 100x batch reward settlements on beyond_dao_10
  runPerf('PERF-BATCH-100X-BD10', 'batch_settlement_solve', 100, 150, () => {
    const s = createInitialGameState('Perf_Batch100', { now: 1_700_000_000_000 });
    s.level = 41_700_000;
    s.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: 0n, stageTier: 1 };
    s.pets.activePetId = 'pet_flame_qilin';
    return grantActivePetXpFromKill(s, MONSTERS.beyond_dao_10, MONSTERS.beyond_dao_10.xpReward, 24).levelsGained;
  });

  // 4) 3-pet catch-up settlement at Lv.41.7M
  runPerf('PERF-3PETS-CATCHUP-50X', 'catchup_all_pets', 50, 250, () => {
    const s = createInitialGameState('Perf_3Pets', { now: 1_700_000_000_000 });
    s.level = 1;
    s.pets.owned.pet_bamboo_hound = { id: 'pet_bamboo_hound', level: 1, xp: BigInt(SPECIAL_PET_XP_REWARDS.beyond_dao_1), stageTier: 1 };
    s.pets.owned.pet_iron_ape = { id: 'pet_iron_ape', level: 1, xp: BigInt(SPECIAL_PET_XP_REWARDS.beyond_dao_4), stageTier: 2 };
    s.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: BigInt(SPECIAL_PET_XP_REWARDS.special_boss_copper_coffin_lord), stageTier: 3 };
    s.level = 41_700_000;
    normalizePetsState(s);
    return s.pets.owned.pet_flame_qilin.level;
  });

  // 5) Near Number.MAX_SAFE_INTEGER level-domain reward + solve
  runPerf('PERF-MAX-SAFE-LEVEL-10X', 'batch_settlement_solve', 10, 100, () => {
    const s = createInitialGameState('Perf_MaxSafe', { now: 1_700_000_000_000 });
    s.level = Number.MAX_SAFE_INTEGER;
    s.pets.owned.pet_flame_qilin = { id: 'pet_flame_qilin', level: 1, xp: 0n, stageTier: 1 };
    s.pets.activePetId = 'pet_flame_qilin';
    const inv = getPetLevelFromTotalXpBigInt(BigInt(SPECIAL_PET_XP_REWARDS.beyond_dao_10), Number.MAX_SAFE_INTEGER);
    return inv.level;
  });
});

after(() => {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_4_SPECIAL_PET_XP_REWARDS.csv'),
    toCsv(
      [
        'boss_id',
        'boss_name',
        'player_xp_reward_number',
        'pet_xp_reward_decimal',
        'resolved_rule_type',
        'source_data_type',
        'legacy_precision_lost_pet',
        'verified_exact_bigint',
      ],
      specialRewardRows
    ),
    'utf8'
  );
  fs.writeFileSync(
    path.join(REPORT_DIR, 'STAGE18_3B3_4_TEST_MATRIX.csv'),
    toCsv(['test_group', 'case_id', 'input_summary', 'expected', 'actual', 'status'], matrixRows),
    'utf8'
  );
  console.info('B34_PARITY_SUMMARY', JSON.stringify(parityRows));
  console.info('B34_PERF_SUMMARY', JSON.stringify(perfRows));
  cleanupIsolatedReportDir(REPORT_DIR);
});
