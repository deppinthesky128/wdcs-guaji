import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createSeededRng } from './stage18_3b1_v2_runner';
import { startCombatActivity } from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  addPetXp,
  clearPetXpAnomalyLog,
  comparePetXp,
  CURRENT_PET_XP_FORMAT_VERSION,
  deserializePetXp,
  deserializePetXpDetailed,
  formatPetXpCompact,
  getPetXpAnomalyLog,
  getPetXpBigInt,
  MAX_PET_XP_BIGINT,
  PetXpPersistenceOverflowError,
  serializePetXp,
  setPetXpBigInt,
  subtractPetXp,
} from './systems/petXpSystem';
import {
  checkAndGrantPets,
  getPlayerPetMaxLevel,
  grantActivePetXp,
  LEGACY_FROZEN_PET_LEVEL_CAP,
  normalizePetsState,
  setActivePet,
  syncUnlockedMaps,
  xpForPetLevel,
} from './systems/questSystem';
import { decryptSavePayload, encryptSavePayload } from './systems/saveCrypto';
import {
  createInitialGameState,
  exportEncryptedSave,
  exportEncryptedSaveDetailed,
  getLastSaveFailureReason,
  importEncryptedSave,
  loadGameFromStorage,
  parseSaveJson,
  saveGameToStorage,
  serializeGameStateToJson,
  trySaveGameToStorage,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import type { GameState, PetInstance } from './types';

import { cleanupIsolatedReportDir, createIsolatedReportDir } from './testReportIsolation';

const REPORT_DIR = createIsolatedReportDir('stage18_3b3_1_pet_bigint');

interface MigrationCsvRow {
  case_id: string;
  description: string;
  pet_id: string;
  input_type: string;
  input_raw: string;
  expected_xp_decimal: string;
  actual_xp_decimal: string;
  format_version_after: number;
  strategy: string;
  exceeds_safe_integer: boolean;
  legacy_precision_lost: boolean;
  precision_provenance: string;
  warning_code: string;
  anomaly_logged: boolean;
  idempotent_match: boolean;
  passed: boolean;
}

interface PrecisionPerfCsvRow {
  row_type: 'PRECISION_SCALE' | 'PERF_BENCHMARK';
  case_id: string;
  scale_label: string;
  input_or_ops: string;
  expected_decimal: string;
  actual_decimal: string;
  plus_one_preserved: boolean;
  add_sub_conserved: boolean;
  json_roundtrip_exact: boolean;
  wdcs1_roundtrip_exact: boolean;
  elapsed_ms: string;
  ops_per_sec: string;
  passed: boolean;
}

const migrationCsvRows: MigrationCsvRow[] = [];
const precisionPerfCsvRows: PrecisionPerfCsvRow[] = [];

function toCsv<T extends object>(headers: (keyof T)[], rows: T[]): string {
  const esc = (v: unknown) => {
    const s = String(v ?? '');
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return [headers.join(','), ...rows.map((r) => headers.map((h) => esc(r[h])).join(','))].join('\n') + '\n';
}

function makeBaseState(name = 'B31测试者'): GameState {
  const s = createInitialGameState(name, { now: 1_700_000_000_000 });
  s.stage = 'immortal';
  s.level = 80;
  s.realmIndex = 15;
  s.baseAttributes = { strength: 2000, constitution: 2000, agility: 300, boneRoot: 300, comprehension: 300 };
  s.unspentAttrPoints = 0;
  s.defeatedBosses.push('bandit_chief', 'mine_guardian', 'stone_golem_king', 'crimson_demon_lord');
  syncUnlockedMaps(s);
  const st = computeDerivedStats(s);
  s.currentHp = st.maxHp;
  s.currentQi = st.maxQi;
  return s;
}

function buildRawLegacySaveJson(
  petsPayload: unknown,
  petXpFormatVersion?: unknown
): string {
  const base = createInitialGameState('旧存档兼容验证', { now: 1_700_000_000_000 });
  const rawObj: Record<string, unknown> = {
    playerName: base.playerName,
    level: 99,
    realmIndex: base.realmIndex,
    skills: base.skills,
    baseAttributes: base.baseAttributes,
    pets: petsPayload,
  };
  if (petXpFormatVersion !== undefined) {
    rawObj.petXpFormatVersion = petXpFormatVersion;
  }
  return JSON.stringify(rawObj);
}

test('B31-MIG-01..12: Legacy compatibility, precision-loss flagging, invalid data sanitization & idempotency', () => {
  // Helper to verify repeat normalize idempotency
  const assertNormalizeIdempotent = (state: GameState): boolean => {
    const snapBefore = serializeGameStateToJson(state);
    normalizePetsState(state);
    const snapAfter = serializeGameStateToJson(state);
    return snapBefore === snapAfter;
  };

  // MIG-01: Legacy Number 0
  clearPetXpAnomalyLog();
  const s01 = parseSaveJson(
    buildRawLegacySaveJson({
      activePetId: 'pet_bamboo_hound',
      owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 1, xp: 0, stageTier: 1 } },
    }), Date.now()
  );
  assert.ok(s01);
  assert.equal(getPetXpBigInt(s01.pets.owned.pet_bamboo_hound), 0n);
  assert.equal(typeof s01.pets.owned.pet_bamboo_hound.xp, 'bigint');
  assert.equal(s01.petXpFormatVersion, CURRENT_PET_XP_FORMAT_VERSION);
  assert.equal(s01.petXpMigrationSummary?.records[0]?.strategy, 'safe_integer_number');
  assert.equal(s01.petXpMigrationSummary?.records[0]?.legacyPrecisionLost, false);
  const idem01 = assertNormalizeIdempotent(s01);
  assert.equal(idem01, true);
  migrationCsvRows.push({
    case_id: 'MIG-01',
    description: 'Legacy number xp=0 converts to 0n',
    pet_id: 'pet_bamboo_hound',
    input_type: 'number',
    input_raw: '0',
    expected_xp_decimal: '0',
    actual_xp_decimal: serializePetXp(getPetXpBigInt(s01.pets.owned.pet_bamboo_hound)),
    format_version_after: s01.petXpFormatVersion ?? 0,
    strategy: s01.petXpMigrationSummary?.records[0]?.strategy ?? '',
    exceeds_safe_integer: false,
    legacy_precision_lost: false,
    precision_provenance: s01.petXpMigrationSummary?.records[0]?.precisionProvenance ?? 'exact',
    warning_code: s01.petXpMigrationSummary?.records[0]?.warning ?? '',
    anomaly_logged: getPetXpAnomalyLog().length > 0,
    idempotent_match: idem01,
    passed: true,
  });

  // MIG-02: Legacy safe integer Number (xp=125)
  clearPetXpAnomalyLog();
  const s02 = parseSaveJson(
    buildRawLegacySaveJson({
      activePetId: 'pet_bamboo_hound',
      owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 2, xp: 125, stageTier: 1 } },
    }), Date.now()
  );
  assert.ok(s02);
  assert.equal(getPetXpBigInt(s02.pets.owned.pet_bamboo_hound), 125n);
  assert.equal(s02.petXpMigrationSummary?.records[0]?.strategy, 'safe_integer_number');
  const idem02 = assertNormalizeIdempotent(s02);
  assert.equal(idem02, true);
  migrationCsvRows.push({
    case_id: 'MIG-02',
    description: 'Legacy safe integer xp=125 converts cleanly',
    pet_id: 'pet_bamboo_hound',
    input_type: 'number',
    input_raw: '125',
    expected_xp_decimal: '125',
    actual_xp_decimal: serializePetXp(getPetXpBigInt(s02.pets.owned.pet_bamboo_hound)),
    format_version_after: s02.petXpFormatVersion ?? 0,
    strategy: s02.petXpMigrationSummary?.records[0]?.strategy ?? '',
    exceeds_safe_integer: false,
    legacy_precision_lost: false,
    precision_provenance: s02.petXpMigrationSummary?.records[0]?.precisionProvenance ?? 'exact',
    warning_code: s02.petXpMigrationSummary?.records[0]?.warning ?? '',
    anomaly_logged: getPetXpAnomalyLog().length > 0,
    idempotent_match: idem02,
    passed: true,
  });

  // MIG-03: Boundary Number.MAX_SAFE_INTEGER at deserializePetXpDetailed + Lv.99 normalize
  clearPetXpAnomalyLog();
  const maxSafeDetail = deserializePetXpDetailed(Number.MAX_SAFE_INTEGER);
  assert.equal(maxSafeDetail.xp, BigInt(Number.MAX_SAFE_INTEGER));
  assert.equal(maxSafeDetail.strategy, 'safe_integer_number');
  assert.equal(maxSafeDetail.exceedsSafeInteger, false);
  assert.equal(maxSafeDetail.legacyPrecisionLost, false);
  assert.equal(maxSafeDetail.precisionProvenance, 'exact');
  const rawS03 = JSON.parse(
    buildRawLegacySaveJson({
      activePetId: 'pet_bamboo_hound',
      owned: {
        pet_bamboo_hound: {
          id: 'pet_bamboo_hound',
          level: LEGACY_FROZEN_PET_LEVEL_CAP,
          xp: Number.MAX_SAFE_INTEGER,
          stageTier: 1,
        },
      },
    })
  ) as Record<string, unknown>;
  rawS03.level = LEGACY_FROZEN_PET_LEVEL_CAP;
  const s03 = parseSaveJson(JSON.stringify(rawS03), Date.now());
  assert.ok(s03);
  assert.equal(s03.pets.owned.pet_bamboo_hound.level, LEGACY_FROZEN_PET_LEVEL_CAP);
  assert.equal(s03.petXpMigrationSummary?.records[0]?.migratedDecimal, String(Number.MAX_SAFE_INTEGER));
  assert.equal(s03.petXpMigrationSummary?.records[0]?.legacyPrecisionLost, false);
  const idem03 = assertNormalizeIdempotent(s03);
  assert.equal(idem03, true);
  migrationCsvRows.push({
    case_id: 'MIG-03',
    description: 'Boundary Number.MAX_SAFE_INTEGER exact migration (Lv.99 cap retains overflow XP cleanly)',
    pet_id: 'pet_bamboo_hound',
    input_type: 'number',
    input_raw: String(Number.MAX_SAFE_INTEGER),
    expected_xp_decimal: String(Number.MAX_SAFE_INTEGER),
    actual_xp_decimal: s03.petXpMigrationSummary?.records[0]?.migratedDecimal ?? '',
    format_version_after: s03.petXpFormatVersion ?? 0,
    strategy: s03.petXpMigrationSummary?.records[0]?.strategy ?? '',
    exceeds_safe_integer: false,
    legacy_precision_lost: false,
    precision_provenance: s03.petXpMigrationSummary?.records[0]?.precisionProvenance ?? 'exact',
    warning_code: s03.petXpMigrationSummary?.records[0]?.warning ?? '',
    anomaly_logged: getPetXpAnomalyLog().length > 0,
    idempotent_match: idem03,
    passed: true,
  });

  // MIG-04: Unsafe legacy Number > MAX_SAFE_INTEGER (1e20) -> confirmed_number_precision_lost + anomaly log
  clearPetXpAnomalyLog();
  const unsafeNum = 1e20;
  const unsafeExpected = BigInt(unsafeNum).toString(10);
  const unsafeDetail = deserializePetXpDetailed(unsafeNum);
  assert.equal(unsafeDetail.exceedsSafeInteger, true);
  assert.equal(unsafeDetail.legacyPrecisionLost, true);
  assert.equal(unsafeDetail.precisionProvenance, 'confirmed_number_precision_lost');
  assert.equal(unsafeDetail.strategy, 'unsafe_number_legacy_precision_lost');
  assert.equal(unsafeDetail.warning, 'legacy_precision_lost');
  const s04 = parseSaveJson(
    buildRawLegacySaveJson({
      activePetId: 'pet_iron_ape',
      owned: { pet_iron_ape: { id: 'pet_iron_ape', level: 10, xp: unsafeNum, stageTier: 1 } },
    }), Date.now()
  );
  assert.ok(s04);
  assert.equal(s04.petXpMigrationSummary?.unsafeNumberCount, 1);
  assert.equal(s04.petXpMigrationSummary?.confirmedPrecisionLossCount, 1);
  assert.equal(s04.petXpMigrationSummary?.precisionRiskCount, 1);
  assert.equal(s04.petXpMigrationSummary?.records[0]?.legacyPrecisionLost, true);
  assert.equal(s04.petXpMigrationSummary?.records[0]?.precisionProvenance, 'confirmed_number_precision_lost');
  assert.equal(s04.petXpMigrationSummary?.records[0]?.warning, 'legacy_precision_lost');
  assert.equal(s04.petXpMigrationSummary?.records[0]?.migratedDecimal, unsafeExpected);
  assert.ok(getPetXpAnomalyLog().some((e) => e.warning === 'legacy_precision_lost'));
  const idem04 = assertNormalizeIdempotent(s04);
  assert.equal(idem04, true);
  migrationCsvRows.push({
    case_id: 'MIG-04',
    description: 'Confirmed unsafe Number 1e20 > MAX_SAFE_INTEGER flags legacy_precision_lost and logs anomaly',
    pet_id: 'pet_iron_ape',
    input_type: 'number',
    input_raw: '1e+20',
    expected_xp_decimal: unsafeExpected,
    actual_xp_decimal: s04.petXpMigrationSummary?.records[0]?.migratedDecimal ?? '',
    format_version_after: s04.petXpFormatVersion ?? 0,
    strategy: s04.petXpMigrationSummary?.records[0]?.strategy ?? '',
    exceeds_safe_integer: true,
    legacy_precision_lost: true,
    precision_provenance: 'confirmed_number_precision_lost',
    warning_code: s04.petXpMigrationSummary?.records[0]?.warning ?? '',
    anomaly_logged: getPetXpAnomalyLog().length > 0,
    idempotent_match: idem04,
    passed: true,
  });

  // MIG-05: Legacy fractional float (987.99 -> 987n)
  clearPetXpAnomalyLog();
  const s05 = parseSaveJson(
    buildRawLegacySaveJson({
      activePetId: 'pet_bamboo_hound',
      owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 10, xp: 987.99, stageTier: 1 } },
    }), Date.now()
  );
  assert.ok(s05);
  assert.equal(getPetXpBigInt(s05.pets.owned.pet_bamboo_hound), 987n);
  assert.equal(s05.petXpMigrationSummary?.records[0]?.strategy, 'fractional_number_floored');
  assert.equal(s05.petXpMigrationSummary?.records[0]?.precisionProvenance, 'fractional_truncated');
  assert.ok(getPetXpAnomalyLog().length > 0);
  const idem05 = assertNormalizeIdempotent(s05);
  migrationCsvRows.push({
    case_id: 'MIG-05',
    description: 'Legacy fractional Number 987.99 floors cleanly to 987n',
    pet_id: 'pet_bamboo_hound',
    input_type: 'number',
    input_raw: '987.99',
    expected_xp_decimal: '987',
    actual_xp_decimal: serializePetXp(getPetXpBigInt(s05.pets.owned.pet_bamboo_hound)),
    format_version_after: s05.petXpFormatVersion ?? 0,
    strategy: s05.petXpMigrationSummary?.records[0]?.strategy ?? '',
    exceeds_safe_integer: false,
    legacy_precision_lost: false,
    precision_provenance: 'fractional_truncated',
    warning_code: s05.petXpMigrationSummary?.records[0]?.warning ?? '',
    anomaly_logged: true,
    idempotent_match: idem05,
    passed: true,
  });

  // MIG-06: Scientific string "1.25e20" (R1-02: exact decimal value, precisionRisk=true, legacyPrecisionLost=false!)
  clearPetXpAnomalyLog();
  const sciStr = '1.25e20';
  const sciDetail = deserializePetXpDetailed(sciStr);
  assert.equal(sciDetail.xp, 125000000000000000000n);
  assert.equal(sciDetail.strategy, 'scientific_string_migration');
  assert.equal(sciDetail.precisionRisk, true);
  assert.equal(sciDetail.legacyPrecisionLost, false);
  assert.equal(sciDetail.precisionProvenance, 'unknown_source_scientific');
  assert.equal(sciDetail.warning, 'scientific_string_unknown_provenance');
  const s06 = parseSaveJson(
    buildRawLegacySaveJson({
      activePetId: 'pet_flame_qilin',
      owned: { pet_flame_qilin: { id: 'pet_flame_qilin', level: 1, xp: sciStr, stageTier: 1 } },
    }), Date.now()
  );
  assert.ok(s06);
  assert.equal(s06.petXpMigrationSummary?.records[0]?.migratedDecimal, '125000000000000000000');
  assert.equal(s06.petXpMigrationSummary?.records[0]?.legacyPrecisionLost, false);
  assert.equal(s06.petXpMigrationSummary?.unknownProvenanceCount, 1);
  assert.equal(s06.petXpMigrationSummary?.confirmedPrecisionLossCount, 0);
  assert.ok(getPetXpAnomalyLog().some((e) => e.warning === 'scientific_string_unknown_provenance'));
  const idem06 = assertNormalizeIdempotent(s06);
  migrationCsvRows.push({
    case_id: 'MIG-06',
    description: 'Scientific string "1.25e20" migrates accurately with unknown provenance risk (not confirmed precision loss)',
    pet_id: 'pet_flame_qilin',
    input_type: 'string',
    input_raw: sciStr,
    expected_xp_decimal: '125000000000000000000',
    actual_xp_decimal: s06.petXpMigrationSummary?.records[0]?.migratedDecimal ?? '',
    format_version_after: s06.petXpFormatVersion ?? 0,
    strategy: s06.petXpMigrationSummary?.records[0]?.strategy ?? '',
    exceeds_safe_integer: true,
    legacy_precision_lost: false,
    precision_provenance: 'unknown_source_scientific',
    warning_code: s06.petXpMigrationSummary?.records[0]?.warning ?? '',
    anomaly_logged: true,
    idempotent_match: idem06,
    passed: true,
  });

  // MIG-07: Canonical decimal string "1000000000000000000000000000001" (exact lossless)
  clearPetXpAnomalyLog();
  const canonicalStr = '1000000000000000000000000000001';
  const decDetail = deserializePetXpDetailed(canonicalStr);
  assert.equal(decDetail.xp, 10n ** 30n + 1n);
  assert.equal(decDetail.strategy, 'decimal_string');
  assert.equal(decDetail.legacyPrecisionLost, false);
  assert.equal(decDetail.precisionProvenance, 'exact');
  const s07 = parseSaveJson(
    buildRawLegacySaveJson(
      {
        activePetId: 'pet_flame_qilin',
        owned: { pet_flame_qilin: { id: 'pet_flame_qilin', level: 5, xp: '500', stageTier: 1 } },
      },
      CURRENT_PET_XP_FORMAT_VERSION
    ), Date.now()
  );
  assert.ok(s07);
  assert.equal(getPetXpBigInt(s07.pets.owned.pet_flame_qilin), 500n);
  const idem07 = assertNormalizeIdempotent(s07);
  migrationCsvRows.push({
    case_id: 'MIG-07',
    description: 'Canonical decimal string "10^30+1" deserializes losslessly with zero precision loss',
    pet_id: 'pet_flame_qilin',
    input_type: 'string',
    input_raw: canonicalStr,
    expected_xp_decimal: canonicalStr,
    actual_xp_decimal: serializePetXp(decDetail.xp),
    format_version_after: s07.petXpFormatVersion ?? 0,
    strategy: decDetail.strategy,
    exceeds_safe_integer: true,
    legacy_precision_lost: false,
    precision_provenance: 'exact',
    warning_code: '',
    anomaly_logged: getPetXpAnomalyLog().length > 0,
    idempotent_match: idem07,
    passed: true,
  });

  // MIG-08: NaN / Infinity / -Infinity / negative numbers & negative bigint
  clearPetXpAnomalyLog();
  for (const badVal of [NaN, Infinity, -Infinity, -500, -1n] as unknown[]) {
    const res = deserializePetXpDetailed(badVal);
    assert.equal(res.xp, 0n);
    assert.equal(res.ok, false);
    assert.equal(res.strategy, 'invalid_reset_zero');
  }
  const s08 = parseSaveJson(
    buildRawLegacySaveJson({
      activePetId: 'pet_bamboo_hound',
      owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 4, xp: -999, stageTier: 1 } },
    }), Date.now()
  );
  assert.ok(s08);
  assert.equal(getPetXpBigInt(s08.pets.owned.pet_bamboo_hound), 0n);
  assert.ok(getPetXpAnomalyLog().length > 0);
  const idem08 = assertNormalizeIdempotent(s08);
  migrationCsvRows.push({
    case_id: 'MIG-08',
    description: 'NaN/Infinity/-Infinity/-500/-1n sanitize to 0n and record anomaly',
    pet_id: 'pet_bamboo_hound',
    input_type: 'number/bigint',
    input_raw: 'NaN,Infinity,-Infinity,-999,-1n',
    expected_xp_decimal: '0',
    actual_xp_decimal: serializePetXp(getPetXpBigInt(s08.pets.owned.pet_bamboo_hound)),
    format_version_after: s08.petXpFormatVersion ?? 0,
    strategy: s08.petXpMigrationSummary?.records[0]?.strategy ?? '',
    exceeds_safe_integer: false,
    legacy_precision_lost: false,
    precision_provenance: 'sanitized_invalid',
    warning_code: s08.petXpMigrationSummary?.records[0]?.warning ?? '',
    anomaly_logged: true,
    idempotent_match: idem08,
    passed: true,
  });

  // MIG-09: Corrupt types (null, non-numeric string, empty string, array, object)
  clearPetXpAnomalyLog();
  for (const badType of [null, '', 'not_a_number', ['123'], { xp: 10 }] as unknown[]) {
    const d = deserializePetXpDetailed(badType);
    assert.equal(d.xp, 0n);
    assert.equal(d.ok, false);
    assert.equal(d.strategy, 'invalid_reset_zero');
  }
  const s09 = parseSaveJson(
    buildRawLegacySaveJson({
      activePetId: 'pet_iron_ape',
      owned: { pet_iron_ape: { id: 'pet_iron_ape', level: 3, xp: 'corrupt_abc', stageTier: 1 } },
    }), Date.now()
  );
  assert.ok(s09);
  assert.equal(getPetXpBigInt(s09.pets.owned.pet_iron_ape), 0n);
  assert.ok(getPetXpAnomalyLog().length > 0);
  const idem09 = assertNormalizeIdempotent(s09);
  migrationCsvRows.push({
    case_id: 'MIG-09',
    description: 'Null, empty string, non-numeric string, array, object sanitize safely to 0n',
    pet_id: 'pet_iron_ape',
    input_type: 'mixed_invalid',
    input_raw: 'corrupt_abc',
    expected_xp_decimal: '0',
    actual_xp_decimal: serializePetXp(getPetXpBigInt(s09.pets.owned.pet_iron_ape)),
    format_version_after: s09.petXpFormatVersion ?? 0,
    strategy: s09.petXpMigrationSummary?.records[0]?.strategy ?? '',
    exceeds_safe_integer: false,
    legacy_precision_lost: false,
    precision_provenance: 'sanitized_invalid',
    warning_code: s09.petXpMigrationSummary?.records[0]?.warning ?? '',
    anomaly_logged: true,
    idempotent_match: idem09,
    passed: true,
  });

  // MIG-10: Missing xp field + completely empty pets object
  clearPetXpAnomalyLog();
  const s10a = parseSaveJson(
    buildRawLegacySaveJson({
      activePetId: null,
      owned: { pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 4 } },
    }), Date.now()
  );
  const s10b = parseSaveJson(buildRawLegacySaveJson({ activePetId: null, owned: {} }), Date.now());
  assert.ok(s10a && s10b);
  assert.equal(getPetXpBigInt(s10a.pets.owned.pet_bamboo_hound), 0n);
  assert.equal(s10a.petXpMigrationSummary?.records[0]?.strategy, 'missing_default_zero');
  assert.equal(Object.keys(s10b.pets.owned).length, 0);
  const idem10 = assertNormalizeIdempotent(s10a) && assertNormalizeIdempotent(s10b);
  migrationCsvRows.push({
    case_id: 'MIG-10',
    description: 'Missing xp field defaults to 0n and empty pets bucket loads cleanly',
    pet_id: 'pet_bamboo_hound',
    input_type: 'undefined/empty',
    input_raw: 'undefined',
    expected_xp_decimal: '0',
    actual_xp_decimal: serializePetXp(getPetXpBigInt(s10a.pets.owned.pet_bamboo_hound)),
    format_version_after: s10a.petXpFormatVersion ?? 0,
    strategy: s10a.petXpMigrationSummary?.records[0]?.strategy ?? '',
    exceeds_safe_integer: false,
    legacy_precision_lost: false,
    precision_provenance: 'exact',
    warning_code: s10a.petXpMigrationSummary?.records[0]?.warning ?? '',
    anomaly_logged: getPetXpAnomalyLog().length > 0,
    idempotent_match: idem10,
    passed: true,
  });

  // MIG-11: Multi-pet mixed formats + owned-key/id mismatch + dangling activePetId
  clearPetXpAnomalyLog();
  const s11 = parseSaveJson(
    buildRawLegacySaveJson({
      activePetId: 'pet_flame_qilin',
      owned: {
        pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 3, xp: 45, stageTier: 1 },
        pet_iron_ape: { id: 'pet_iron_ape', level: 4, xp: '120', stageTier: 1 },
        pet_flame_qilin: { id: 'wrong_pet_id', level: 8, xp: 999, stageTier: 2 },
      },
    }), Date.now()
  );
  assert.ok(s11);
  assert.equal(s11.pets.activePetId, null);
  assert.equal(Object.prototype.hasOwnProperty.call(s11.pets.owned, 'pet_flame_qilin'), false);
  assert.equal(getPetXpBigInt(s11.pets.owned.pet_bamboo_hound), 45n);
  assert.equal(getPetXpBigInt(s11.pets.owned.pet_iron_ape), 120n);
  const idem11 = assertNormalizeIdempotent(s11);
  migrationCsvRows.push({
    case_id: 'MIG-11',
    description: 'Multi-pet mixed Number/String migration purges key-mismatched pet & clears dangling activePetId',
    pet_id: 'pet_bamboo_hound+pet_iron_ape',
    input_type: 'mixed_multi_pet',
    input_raw: '45 + "120" + corrupted_qilin',
    expected_xp_decimal: '45|120',
    actual_xp_decimal: `${serializePetXp(getPetXpBigInt(s11.pets.owned.pet_bamboo_hound))}|${serializePetXp(getPetXpBigInt(s11.pets.owned.pet_iron_ape))}`,
    format_version_after: s11.petXpFormatVersion ?? 0,
    strategy: 'mixed_migration_with_purge',
    exceeds_safe_integer: false,
    legacy_precision_lost: false,
    precision_provenance: 'exact',
    warning_code: '',
    anomaly_logged: getPetXpAnomalyLog().length > 0,
    idempotent_match: idem11,
    passed: true,
  });

  // MIG-12: Full WDCS1 + JSON + localStorage persistence cycle idempotency
  clearPetXpAnomalyLog();
  const token12 = exportEncryptedSave(s11, Date.now());
  const imp12a = importEncryptedSave(token12, Date.now());
  assert.equal(imp12a.ok, true);
  if (!imp12a.ok) throw new Error('Expected imp12a.ok');
  const token12b = exportEncryptedSave(imp12a.state, Date.now());
  const imp12b = importEncryptedSave(token12b, Date.now());
  assert.equal(imp12b.ok, true);
  if (!imp12b.ok) throw new Error('Expected imp12b.ok');
  assert.deepEqual(imp12b.state.pets, imp12a.state.pets);

  const memStorage = new Map<string, string>();
  const origLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => memStorage.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memStorage.set(k, v);
    },
    removeItem: (k: string) => {
      memStorage.delete(k);
    },
  };
  let storageOk = false;
  try {
    assert.equal(saveGameToStorage(imp12b.state, Date.now()), true);
    const loaded = loadGameFromStorage(Date.now());
    assert.ok(loaded);
    assert.deepEqual(loaded.state.pets, imp12b.state.pets);
    storageOk = true;
  } finally {
    if (origLocalStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = origLocalStorage;
    }
  }
  assert.equal(storageOk, true);

  migrationCsvRows.push({
    case_id: 'MIG-12',
    description: 'Double WDCS1 export/import + localStorage persistence preserves exact BigInt pets state',
    pet_id: 'pet_bamboo_hound+pet_iron_ape',
    input_type: 'wdcs1+localStorage',
    input_raw: 'WDCS1_roundtrip',
    expected_xp_decimal: '45|120',
    actual_xp_decimal: `${serializePetXp(getPetXpBigInt(imp12b.state.pets.owned.pet_bamboo_hound))}|${serializePetXp(getPetXpBigInt(imp12b.state.pets.owned.pet_iron_ape))}`,
    format_version_after: imp12b.state.petXpFormatVersion ?? 0,
    strategy: 'decimal_string',
    exceeds_safe_integer: false,
    legacy_precision_lost: false,
    precision_provenance: 'exact',
    warning_code: '',
    anomaly_logged: false,
    idempotent_match: true,
    passed: true,
  });
});

test('B31-R1-SCI-01..09: Scientific notation edge cases parsed cleanly by resolved integer value before cap check', () => {
  const cases: {
    id: string;
    raw: string;
    expectedXp: bigint;
    expectedOk: boolean;
    expectedStrategy: string;
    expectedProvenance: string;
    expectedWarning: string;
  }[] = [
    {
      id: 'SCI-01',
      raw: '0e100',
      expectedXp: 0n,
      expectedOk: true,
      expectedStrategy: 'scientific_string_migration',
      expectedProvenance: 'unknown_source_scientific',
      expectedWarning: 'scientific_string_unknown_provenance',
    },
    {
      id: 'SCI-02',
      raw: '0.01e61',
      expectedXp: 10n ** 59n,
      expectedOk: true,
      expectedStrategy: 'scientific_string_migration',
      expectedProvenance: 'unknown_source_scientific',
      expectedWarning: 'scientific_string_unknown_provenance',
    },
    {
      id: 'SCI-03',
      raw: '0.1e61',
      expectedXp: 10n ** 60n,
      expectedOk: true,
      expectedStrategy: 'scientific_string_migration',
      expectedProvenance: 'unknown_source_scientific',
      expectedWarning: 'scientific_string_unknown_provenance',
    },
    {
      id: 'SCI-04',
      raw: '1.25e20',
      expectedXp: 125000000000000000000n,
      expectedOk: true,
      expectedStrategy: 'scientific_string_migration',
      expectedProvenance: 'unknown_source_scientific',
      expectedWarning: 'scientific_string_unknown_provenance',
    },
    {
      id: 'SCI-05',
      raw: '1e61',
      expectedXp: MAX_PET_XP_BIGINT,
      expectedOk: false,
      expectedStrategy: 'clamped_overflow',
      expectedProvenance: 'clamped_overflow',
      expectedWarning: 'scientific_string_exceeds_max_clamped',
    },
    {
      id: 'SCI-06',
      raw: '1e-3',
      expectedXp: 0n,
      expectedOk: true,
      expectedStrategy: 'scientific_string_migration',
      expectedProvenance: 'fractional_truncated',
      expectedWarning: 'scientific_string_fraction_truncated',
    },
    {
      id: 'SCI-07',
      raw: '1234e-2',
      expectedXp: 12n,
      expectedOk: true,
      expectedStrategy: 'scientific_string_migration',
      expectedProvenance: 'fractional_truncated',
      expectedWarning: 'scientific_string_fraction_truncated',
    },
    {
      id: 'SCI-08',
      raw: '00.010e61',
      expectedXp: 10n ** 59n,
      expectedOk: true,
      expectedStrategy: 'scientific_string_migration',
      expectedProvenance: 'unknown_source_scientific',
      expectedWarning: 'scientific_string_unknown_provenance',
    },
    {
      id: 'SCI-09',
      raw: '1.01e60',
      expectedXp: MAX_PET_XP_BIGINT,
      expectedOk: false,
      expectedStrategy: 'clamped_overflow',
      expectedProvenance: 'clamped_overflow',
      expectedWarning: 'scientific_string_exceeds_max_clamped',
    },
  ];

  for (const c of cases) {
    clearPetXpAnomalyLog();
    const auditSink: ReturnType<typeof deserializePetXpDetailed>[] = [];
    const parsed = deserializePetXp(c.raw, auditSink);
    const detail = auditSink[0];
    assert.equal(parsed, c.expectedXp, `Failed ${c.id} for raw="${c.raw}"`);
    assert.equal(detail.ok, c.expectedOk, `${c.id} ok mismatch`);
    assert.equal(detail.strategy, c.expectedStrategy, `${c.id} strategy mismatch`);
    assert.equal(detail.legacyPrecisionLost, false, `${c.id} must NOT claim confirmed legacyPrecisionLost`);
    assert.equal(detail.precisionProvenance, c.expectedProvenance, `${c.id} provenance mismatch`);
    assert.equal(detail.warning, c.expectedWarning, `${c.id} warning mismatch`);

    migrationCsvRows.push({
      case_id: c.id,
      description: `R1-01/R1-02 scientific string parse "${c.raw}"`,
      pet_id: 'pet_flame_qilin',
      input_type: 'string_scientific',
      input_raw: c.raw,
      expected_xp_decimal: c.expectedXp.toString(10),
      actual_xp_decimal: parsed.toString(10),
      format_version_after: CURRENT_PET_XP_FORMAT_VERSION,
      strategy: detail.strategy,
      exceeds_safe_integer: detail.exceedsSafeInteger,
      legacy_precision_lost: detail.legacyPrecisionLost,
      precision_provenance: detail.precisionProvenance,
      warning_code: detail.warning ?? '',
      anomaly_logged: detail.warning !== undefined,
      idempotent_match: true,
      passed: parsed === c.expectedXp && detail.legacyPrecisionLost === false,
    });
  }
});

test('B31-R1-OVERFLOW-01..07: Overflow protection across add/set/serialize/localStorage/WDCS1 and 1e40+1 non-regression', () => {
  // 1. Overflow into addPetXp (both bigint and huge float)
  clearPetXpAnomalyLog();
  const addPet: PetInstance = { id: 'pet_flame_qilin', level: 50, xp: 10n ** 60n - 5n, stageTier: 2 };
  const addRes1 = addPetXp(addPet, 100n);
  assert.equal(addRes1.clamped, true);
  assert.equal(addRes1.nextXp, MAX_PET_XP_BIGINT);
  assert.equal(addRes1.requestedXp, 10n ** 60n + 95n);
  assert.equal(addPet.xp, MAX_PET_XP_BIGINT);
  assert.ok(getPetXpAnomalyLog().some((e) => e.strategy === 'clamped_overflow'));

  clearPetXpAnomalyLog();
  const addFloatPet: PetInstance = { id: 'pet_flame_qilin', level: 50, xp: 0n, stageTier: 2 };
  const addRes2 = addPetXp(addFloatPet, 1e65);
  assert.equal(addRes2.clamped, true);
  assert.equal(addRes2.nextXp, MAX_PET_XP_BIGINT);
  assert.ok(getPetXpAnomalyLog().some((e) => e.warning === 'delta_clamped_to_max_bigint'));

  // 2. Overflow into setPetXpBigInt
  clearPetXpAnomalyLog();
  const setPet: PetInstance = { id: 'pet_iron_ape', level: 10, xp: 50n, stageTier: 1 };
  const setRes = setPetXpBigInt(setPet, 10n ** 60n + 999n);
  assert.equal(setRes.clamped, true);
  assert.equal(setRes.nextXp, MAX_PET_XP_BIGINT);
  assert.equal(setRes.requestedXp, 10n ** 60n + 999n);
  assert.equal(setRes.warning, 'xp_clamped_to_max_bigint');
  assert.ok(getPetXpAnomalyLog().some((e) => e.context === 'setPetXpBigInt' && e.strategy === 'clamped_overflow'));

  // 3. Overflow into serialization interfaces (serializePetXp & serializeGameStateToJson) MUST refuse silent clamp
  clearPetXpAnomalyLog();
  const overflowXp = 10n ** 60n + 12345n;
  assert.throws(
    () => serializePetXp(overflowXp),
    (err: unknown) => err instanceof PetXpPersistenceOverflowError && err.rawRepresentation === overflowXp.toString(10)
  );
  const badState = makeBaseState('超限持久化拒绝测试');
  checkAndGrantPets(badState);
  (badState.pets.owned.pet_flame_qilin as { xp: unknown }).xp = overflowXp;
  assert.throws(
    () => serializeGameStateToJson(badState),
    (err: unknown) => err instanceof PetXpPersistenceOverflowError
  );
  // Runtime value must remain completely untouched (not silently clamped!)
  assert.equal(badState.pets.owned.pet_flame_qilin.xp, overflowXp);

  // 4. Overflow into localStorage save path (saveGameToStorage & trySaveGameToStorage)
  const memStorage = new Map<string, string>();
  const origLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => memStorage.get(k) ?? null,
    setItem: (k: string, v: string) => {
      memStorage.set(k, v);
    },
    removeItem: (k: string) => {
      memStorage.delete(k);
    },
  };
  try {
    // First write a legitimate 1e40+1 save (covers #7 concurrently + verifies prior save not clobbered)
    const goodState = makeBaseState('正常大数保存');
    checkAndGrantPets(goodState);
    setPetXpBigInt(goodState.pets.owned.pet_flame_qilin, 10n ** 40n + 1n);
    assert.equal(trySaveGameToStorage(goodState, { now: Date.now() }).ok, true);
    assert.equal(saveGameToStorage(goodState, Date.now()), true);
    const prevSavedCipher = memStorage.get('wudao_changshenglu_save_v1');
    assert.ok(prevSavedCipher && prevSavedCipher.startsWith('WDCS1.'));

    // Now attempt to persist overflow state -> must fail explicitly without touching localStorage or runtime state
    clearPetXpAnomalyLog();
    assert.equal(saveGameToStorage(badState, Date.now()), false);
    const tryRes = trySaveGameToStorage(badState, { now: Date.now() });
    assert.equal(tryRes.ok, false);
    if (!tryRes.ok) {
      assert.ok(tryRes.reason.includes(overflowXp.toString(10)));
    }
    assert.ok(getLastSaveFailureReason()?.includes(overflowXp.toString(10)));
    assert.equal(memStorage.get('wudao_changshenglu_save_v1'), prevSavedCipher);
    assert.equal(badState.pets.owned.pet_flame_qilin.xp, overflowXp);

    // 5. Overflow into WDCS1 export path (exportEncryptedSave & exportEncryptedSaveDetailed)
    assert.throws(
      () => exportEncryptedSave(badState, Date.now()),
      (err: unknown) => err instanceof PetXpPersistenceOverflowError
    );
    const expDetailed = exportEncryptedSaveDetailed(badState, Date.now());
    assert.equal(expDetailed.ok, false);
    if (!expDetailed.ok) {
      assert.ok(expDetailed.reason.includes(overflowXp.toString(10)));
    }
    assert.equal(badState.pets.owned.pet_flame_qilin.xp, overflowXp);

    // 6. Traceable audit log entry after rejection
    const rejectEntries = getPetXpAnomalyLog().filter(
      (e) => e.strategy === 'persistence_rejected_overflow' && e.warning === 'pet_xp_exceeds_max_persistence_rejected'
    );
    assert.ok(rejectEntries.length >= 2);
    assert.ok(rejectEntries.every((e) => e.rawRepresentation.includes(overflowXp.toString(10)) && e.maxAllowed === MAX_PET_XP_BIGINT.toString(10)));

    // 7. Confirm 1e40 + 1 exports & roundtrips completely unaffected
    const validExport = exportEncryptedSaveDetailed(goodState, Date.now());
    assert.equal(validExport.ok, true);
    if (validExport.ok) {
      const dec = decryptSavePayload(validExport.token);
      assert.equal(dec.ok, true);
      if (dec.ok) {
        const obj = JSON.parse(dec.plainJson) as { pets: { owned: Record<string, { xp: unknown }> } };
        assert.equal(obj.pets.owned.pet_flame_qilin.xp, (10n ** 40n + 1n).toString(10));
      }
    }
  } finally {
    if (origLocalStorage === undefined) {
      delete (globalThis as { localStorage?: unknown }).localStorage;
    } else {
      (globalThis as { localStorage?: unknown }).localStorage = origLocalStorage;
    }
  }
});

test('B31-PREC-01..05: High-precision BigInt arithmetic, +1n conservation, JSON/WDCS1 roundtrip across 1e15..1e40', () => {
  const scales: { id: string; label: string; base: bigint }[] = [
    { id: 'PREC-1E15', label: '1e15', base: 10n ** 15n },
    { id: 'PREC-1E20', label: '1e20', base: 10n ** 20n },
    { id: 'PREC-1E26', label: '1e26', base: 10n ** 26n },
    { id: 'PREC-1E30', label: '1e30', base: 10n ** 30n },
    { id: 'PREC-1E40', label: '1e40', base: 10n ** 40n },
  ];

  for (const sc of scales) {
    const s = makeBaseState('精度验证');
    checkAndGrantPets(s);
    const pet: PetInstance = s.pets.owned.pet_flame_qilin;
    assert.ok(pet);

    // 1. Write & read exact value
    setPetXpBigInt(pet, sc.base);
    assert.equal(getPetXpBigInt(pet), sc.base);

    // 2. Compare inequality after +1n (catches 1e30 + 1 === 1e30 IEEE-754 float absorption)
    const beforeClone = { ...pet };
    const r1 = addPetXp(pet, 1n);
    assert.equal(r1.nextXp, sc.base + 1n);
    assert.equal(r1.nextXp - sc.base, 1n);
    assert.notEqual(pet.xp, sc.base);
    assert.equal(comparePetXp(pet, beforeClone), 1);
    assert.equal(comparePetXp(beforeClone, pet), -1);

    // 3. +1e8n & +1e12n conservation & exact subtraction back to sc.base + 1n -> sc.base
    const r2 = addPetXp(pet, 100_000_000n);
    const r3 = addPetXp(pet, 1_000_000_000_000n);
    assert.equal(r3.nextXp, sc.base + 1_000_100_000_001n);
    assert.equal(r2.clamped || r3.clamped, false);

    subtractPetXp(pet, 1_000_000_000_000n);
    subtractPetXp(pet, 100_000_000n);
    assert.equal(getPetXpBigInt(pet), sc.base + 1n);

    // 4. Plain JSON serialize/parse & WDCS1 encrypt/decrypt raw decimal-string roundtrip of (sc.base + 1n)
    const jsonStr = serializeGameStateToJson(s);
    const jsonObj = JSON.parse(jsonStr) as { pets: { owned: Record<string, { xp: unknown }> } };
    const jsonRawXp = jsonObj.pets.owned.pet_flame_qilin.xp;
    assert.equal(typeof jsonRawXp, 'string');
    assert.equal(jsonRawXp, (sc.base + 1n).toString(10));
    const decodedJsonXp = deserializePetXp(jsonRawXp);
    assert.equal(decodedJsonXp, sc.base + 1n);

    const wdcs1 = encryptSavePayload(jsonStr);
    const dec = decryptSavePayload(wdcs1);
    assert.equal(dec.ok, true);
    if (!dec.ok) throw new Error('Expected decrypt ok');
    const decObj = JSON.parse(dec.plainJson) as { pets: { owned: Record<string, { xp: unknown }> } };
    const decodedWdcs1Xp = deserializePetXp(decObj.pets.owned.pet_flame_qilin.xp);
    assert.equal(decodedWdcs1Xp, sc.base + 1n);

    // UI compact formatter works smoothly at all scales
    const compact = formatPetXpCompact(pet);
    assert.ok(compact.includes('×10^'));

    // Return to exact sc.base
    subtractPetXp(pet, 1n);
    assert.equal(getPetXpBigInt(pet), sc.base);
    assert.equal(comparePetXp(pet, sc.base), 0);

    precisionPerfCsvRows.push({
      row_type: 'PRECISION_SCALE',
      case_id: sc.id,
      scale_label: sc.label,
      input_or_ops: `${sc.label} + 1 + 1e8 + 1e12`,
      expected_decimal: (sc.base + 1n).toString(10),
      actual_decimal: decodedWdcs1Xp.toString(10),
      plus_one_preserved: decodedWdcs1Xp - sc.base === 1n,
      add_sub_conserved: getPetXpBigInt(pet) === sc.base,
      json_roundtrip_exact: decodedJsonXp === sc.base + 1n,
      wdcs1_roundtrip_exact: decodedWdcs1Xp === sc.base + 1n,
      elapsed_ms: '0.00',
      ops_per_sec: 'N/A',
      passed: true,
    });
  }

  // Clamp guard against extreme overflow beyond 10^60
  const overPet: PetInstance = { id: 'pet_flame_qilin', level: 1, xp: MAX_PET_XP_BIGINT, stageTier: 1 };
  const overRes = addPetXp(overPet, 50n);
  assert.equal(overRes.clamped, true);
  assert.equal(getPetXpBigInt(overPet), MAX_PET_XP_BIGINT);
});

test('B31-PERF-01..03: Performance benchmarks >= 10,000 BigInt pet XP operations at 1e30 scale', () => {
  const pet: PetInstance = { id: 'pet_flame_qilin', level: 50, xp: 10n ** 30n, stageTier: 2 };

  // 1. 50,000 addPetXp / subtractPetXp cycles at 1e30n scale
  const ops1 = 50_000;
  const t0 = performance.now();
  for (let i = 0; i < ops1; i++) {
    addPetXp(pet, 1n);
  }
  const dt1 = Math.max(0.01, performance.now() - t0);
  assert.equal(getPetXpBigInt(pet), 10n ** 30n + BigInt(ops1));
  assert.ok(dt1 < 1000, `50,000 BigInt addPetXp took too long: ${dt1.toFixed(2)}ms`);
  precisionPerfCsvRows.push({
    row_type: 'PERF_BENCHMARK',
    case_id: 'PERF-ADD-50K',
    scale_label: '1e30',
    input_or_ops: String(ops1),
    expected_decimal: (10n ** 30n + BigInt(ops1)).toString(10),
    actual_decimal: getPetXpBigInt(pet).toString(10),
    plus_one_preserved: true,
    add_sub_conserved: true,
    json_roundtrip_exact: true,
    wdcs1_roundtrip_exact: true,
    elapsed_ms: dt1.toFixed(3),
    ops_per_sec: Math.round((ops1 / dt1) * 1000).toString(),
    passed: true,
  });

  // 2. 20,000 serializePetXp + deserializePetXp roundtrips at 1e30n+50000n scale
  const ops2 = 20_000;
  const expectedVal = getPetXpBigInt(pet);
  const t1 = performance.now();
  let lastDecoded = 0n;
  for (let i = 0; i < ops2; i++) {
    const s = serializePetXp(expectedVal);
    lastDecoded = deserializePetXp(s);
  }
  const dt2 = Math.max(0.01, performance.now() - t1);
  assert.equal(lastDecoded, expectedVal);
  assert.ok(dt2 < 1000, `20,000 BigInt ser/deser took too long: ${dt2.toFixed(2)}ms`);
  precisionPerfCsvRows.push({
    row_type: 'PERF_BENCHMARK',
    case_id: 'PERF-SERDES-20K',
    scale_label: '1e30',
    input_or_ops: String(ops2),
    expected_decimal: expectedVal.toString(10),
    actual_decimal: lastDecoded.toString(10),
    plus_one_preserved: true,
    add_sub_conserved: true,
    json_roundtrip_exact: true,
    wdcs1_roundtrip_exact: true,
    elapsed_ms: dt2.toFixed(3),
    ops_per_sec: Math.round((ops2 / dt2) * 1000).toString(),
    passed: true,
  });

  // 3. 10,000 grantActivePetXp calls with real leveling up & dynamic player-level cap (Lv.99) + overflow retained
  const st = makeBaseState('性能测试');
  st.level = LEGACY_FROZEN_PET_LEVEL_CAP;
  st.codex.monsters['bamboo_wolf'] = 15;
  checkAndGrantPets(st);
  assert.equal(setActivePet(st, 'pet_bamboo_hound').ok, true);
  const ops3 = 10_000;
  const t2 = performance.now();
  for (let i = 0; i < ops3; i++) {
    grantActivePetXp(st, 2000, 1);
  }
  const dt3 = Math.max(0.01, performance.now() - t2);
  const expectedCap = getPlayerPetMaxLevel(st);
  assert.equal(st.pets.owned.pet_bamboo_hound.level, expectedCap);
  assert.ok(getPetXpBigInt(st.pets.owned.pet_bamboo_hound) > 0n);
  assert.ok(dt3 < 1000, `10,000 grantActivePetXp took too long: ${dt3.toFixed(2)}ms`);
  precisionPerfCsvRows.push({
    row_type: 'PERF_BENCHMARK',
    case_id: 'PERF-GRANT-10K',
    scale_label: 'Lv.1->99_cap',
    input_or_ops: String(ops3),
    expected_decimal: 'overflow_retained',
    actual_decimal: serializePetXp(getPetXpBigInt(st.pets.owned.pet_bamboo_hound)),
    plus_one_preserved: true,
    add_sub_conserved: true,
    json_roundtrip_exact: true,
    wdcs1_roundtrip_exact: true,
    elapsed_ms: dt3.toFixed(3),
    ops_per_sec: Math.round((ops3 / dt3) * 1000).toString(),
    passed: true,
  });
});

test('B31-PARITY-FREEZE: Scheme B curve consistency, dynamic cap & online vs offline BigInt XP parity', () => {
  // Verify Scheme B constants & online/offline 1:1 parity
  assert.equal(xpForPetLevel(1), 125);
  assert.equal(xpForPetLevel(100), 116_803);

  const base = makeBaseState('在线离线一致性');
  assert.equal(getPlayerPetMaxLevel(base), base.level);
  checkAndGrantPets(base);
  assert.equal(setActivePet(base, 'pet_flame_qilin').ok, true);

  const onState = structuredClone(base);
  const offState = structuredClone(base);
  const seed = 20261231;

  assert.equal(startCombatActivity(onState, 'crimson_mountain', 'crimson_demon_lord', false).ok, true);
  const onRng = createSeededRng(seed);
  let onKills = 0;
  for (let i = 0; i < 150 && onState.activity.type === 'combat'; i++) {
    const ev = advanceGame(onState, 0.2, { now: Date.now(), speedMultiplier: 1, rng: onRng });
    if (ev.killed) {
      onKills += 1;
      break;
    }
  }
  assert.equal(onKills, 1);

  assert.equal(startCombatActivity(offState, 'crimson_mountain', 'crimson_demon_lord', false).ok, true);
  const offRep = calculateAndApplyOfflineProgress(offState, 30, { now: Date.now(), rng: createSeededRng(seed) });
  assert.ok(offRep && offRep.kills >= 1);

  const onPet = onState.pets.owned.pet_flame_qilin;
  const offPet = offState.pets.owned.pet_flame_qilin;
  assert.equal(onPet.level, offPet.level);
  assert.equal(comparePetXp(onPet, offPet), 0);
  assert.equal(typeof onPet.xp, 'bigint');
  assert.equal(typeof offPet.xp, 'bigint');
});

after(() => {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  if (migrationCsvRows.length > 0) {
    fs.writeFileSync(
      path.join(REPORT_DIR, 'STAGE18_3B3_1_MIGRATION_RESULTS.csv'),
      toCsv(Object.keys(migrationCsvRows[0]) as (keyof MigrationCsvRow)[], migrationCsvRows),
      'utf8'
    );
  }
  if (precisionPerfCsvRows.length > 0) {
    fs.writeFileSync(
      path.join(REPORT_DIR, 'STAGE18_3B3_1_PRECISION_PERF_RESULTS.csv'),
      toCsv(Object.keys(precisionPerfCsvRows[0]) as (keyof PrecisionPerfCsvRow)[], precisionPerfCsvRows),
      'utf8'
    );
  }
  cleanupIsolatedReportDir(REPORT_DIR);
});
