import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  getPetCumulativeXpBigInt,
  grantActivePetXp,
  LEGACY_FROZEN_PET_LEVEL_CAP,
  normalizePetsState,
  setActivePet,
  xpForPetLevel,
  xpForPetLevelBigInt,
} from './systems/questSystem';
import { createInitialGameState, parseSaveJson } from './systems/saveSystem';

import { readHistoricalCsvReadOnly } from './testReportIsolation';

const LEDGER_CSV_FILENAME = 'STAGE18_3B1_V2_1_RESOURCE_EVENT_LEDGER.csv';

test('R1.1 Test A: Valid pet with matching owned key and internal id deploys cleanly without altering level/xp', () => {
  const s = createInitialGameState('宠物测试A', { now: 1_700_000_000_000 });
  s.level = 10;
  s.pets.owned['pet_bamboo_hound'] = { id: 'pet_bamboo_hound', level: 4, xp: 88n, stageTier: 1 };
  const res = setActivePet(s, 'pet_bamboo_hound');
  assert.equal(res.ok, true);
  assert.equal(s.pets.activePetId, 'pet_bamboo_hound');
  assert.deepEqual(s.pets.owned['pet_bamboo_hound'], {
    id: 'pet_bamboo_hound',
    level: 4,
    xp: 88n,
    stageTier: 1,
  });
});

test('R1.1 Test B: Owned key mismatching internal valid pet id is purged rather than masked or activated', () => {
  const s = createInitialGameState('宠物测试B', { now: 1_700_000_000_000 });
  s.level = 10;
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_bamboo_hound', level: 5, xp: 10n, stageTier: 1 };
  normalizePetsState(s);
  assert.equal(Boolean(s.pets.owned['pet_flame_qilin']), false, 'Mismatched owned key vs internal id must be purged');
  assert.equal(Boolean(s.pets.owned['pet_bamboo_hound']), false, 'Corrupted record must not be converted into another pet');

  // Even when setActivePet is called directly before manual normalizePetsState
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_bamboo_hound', level: 5, xp: 10n, stageTier: 1 };
  const res = setActivePet(s, 'pet_flame_qilin');
  assert.equal(res.ok, false);
  assert.equal(s.pets.activePetId, null);
  assert.equal(Boolean(s.pets.owned['pet_flame_qilin']), false);
});

test('R1.1 Test C: Invalid or empty internal pet id under valid owned key is rejected with zero dangling activePetId', () => {
  const s = createInitialGameState('宠物测试C', { now: 1_700_000_000_000 });
  s.level = 10;
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_nonexistent_dragon', level: 3, xp: 5n, stageTier: 1 };
  s.pets.owned['pet_iron_ape'] = { id: '', level: 2, xp: 0n, stageTier: 1 };
  normalizePetsState(s);
  assert.equal(Object.keys(s.pets.owned).length, 0);
  assert.equal(s.pets.activePetId, null);

  s.pets.owned['pet_flame_qilin'] = { id: 'pet_nonexistent_dragon', level: 3, xp: 5n, stageTier: 1 };
  assert.equal(setActivePet(s, 'pet_flame_qilin').ok, false);
  assert.equal(s.pets.activePetId, null);
});

test('R1.1 Test D: Corrupted activePetId is safely cleared during normalization and when switching/attempting deployment', () => {
  const s = createInitialGameState('宠物测试D', { now: 1_700_000_000_000 });
  s.level = 10;
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_bamboo_hound', level: 2, xp: 0n, stageTier: 1 };
  s.pets.owned['pet_iron_ape'] = { id: 'pet_iron_ape', level: 3, xp: 40n, stageTier: 1 };
  s.pets.activePetId = 'pet_flame_qilin';

  // Failing setActivePet with nonexistent target still cleans corrupted activePetId up-front
  const badDeploy = setActivePet(s, 'nonexistent_target');
  assert.equal(badDeploy.ok, false);
  assert.equal(s.pets.activePetId, null);
  assert.equal(Boolean(s.pets.owned['pet_flame_qilin']), false);

  // Re-seed corrupted activePetId and switch to valid pet
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_bad_id', level: 2, xp: 0n, stageTier: 1 };
  s.pets.activePetId = 'pet_flame_qilin';
  const okDeploy = setActivePet(s, 'pet_iron_ape');
  assert.equal(okDeploy.ok, true);
  assert.equal(s.pets.activePetId, 'pet_iron_ape');
  assert.equal(Boolean(s.pets.owned['pet_flame_qilin']), false);
});

test('R1.1 Test E: Legacy save missing xp/stageTier normalizes cleanly while preserving valid pets', () => {
  const base = createInitialGameState('旧存档兼容', { now: 1_700_000_000_000 });
  const legacyJson = JSON.stringify({
    playerName: '旧存档兼容',
    realmIndex: 8,
    level: 10,
    skills: base.skills,
    baseAttributes: base.baseAttributes,
    pets: {
      activePetId: 'pet_bamboo_hound',
      owned: {
        pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 3 },
        pet_iron_ape: { id: 'pet_iron_ape', level: 1, xp: 200 },
      },
    },
  });
  const parsed = parseSaveJson(legacyJson, Date.now());
  assert.ok(parsed);
  assert.equal(parsed!.pets.activePetId, 'pet_bamboo_hound');
  assert.deepEqual(parsed!.pets.owned['pet_bamboo_hound'], {
    id: 'pet_bamboo_hound',
    level: 3,
    xp: 0n,
    stageTier: 1,
  });
  // Under Scheme B: Lv.1 -> Lv.2 costs 125 XP, leaving 75 XP at Lv.2
  assert.deepEqual(parsed!.pets.owned['pet_iron_ape'], {
    id: 'pet_iron_ape',
    level: 2,
    xp: 200n - xpForPetLevelBigInt(1),
    stageTier: 1,
  });
});

test('R1.1 Test F: normalizePetsState is strictly idempotent on repeated calls over mixed valid/corrupted data', () => {
  const s = createInitialGameState('幂等测试F', { now: 1_700_000_000_000 });
  s.level = 10;
  s.pets.owned['pet_bamboo_hound'] = { id: 'pet_bamboo_hound', level: 2, xp: 500n, stageTier: 1 };
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_iron_ape', level: 9, xp: 0n, stageTier: 1 };
  s.pets.owned['unknown_key'] = { id: 'unknown_key', level: 1, xp: 0n, stageTier: 1 };
  s.pets.activePetId = 'pet_flame_qilin';

  normalizePetsState(s);
  const afterFirst = structuredClone(s.pets);
  normalizePetsState(s);
  assert.deepEqual(s.pets, afterFirst, 'Second normalizePetsState call must produce zero further mutations');
});

test('R1.1 Verification: Exact Lv.1->Lv.99 cumulative XP matches Scheme B grantActivePetXp and CSV currency_delta sums to 72,376,386,086', () => {
  // 1. Pet Lv.1 -> Lv.99 cumulative XP exact telescoping boundary check (Scheme B)
  let cumXp = 0n;
  for (let lv = 1; lv < LEGACY_FROZEN_PET_LEVEL_CAP; lv++) {
    cumXp += xpForPetLevelBigInt(lv);
  }
  assert.equal(cumXp, getPetCumulativeXpBigInt(99));
  assert.equal(BigInt(xpForPetLevel(99)), xpForPetLevelBigInt(99));

  const s = createInitialGameState('累计经验核验', { now: 1_700_000_000_000 });
  s.level = LEGACY_FROZEN_PET_LEVEL_CAP;
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_flame_qilin', level: 1, xp: 0n, stageTier: 1 };
  assert.equal(setActivePet(s, 'pet_flame_qilin').ok, true);
  // monsterXp = (cumXp - 1) * 2 -> floor(0.5x) = cumXp - 1 -> Lv.98, 1 XP below Lv.99
  grantActivePetXp(s, Number(cumXp - 1n) * 2, 1);
  assert.equal(s.pets.owned['pet_flame_qilin'].level, 98);
  assert.equal(s.pets.owned['pet_flame_qilin'].xp, xpForPetLevelBigInt(98) - 1n);
  // +1 XP reaches exact cumXp -> Lv.99, xp=0n
  grantActivePetXp(s, 2, 1);
  assert.equal(s.pets.owned['pet_flame_qilin'].level, 99);
  assert.equal(s.pets.owned['pet_flame_qilin'].xp, 0n);

  // 2. R1 CSV copper conservation cross-check (100,000 + 72,376,386,086 = 72,376,486,086)
  const lines = readHistoricalCsvReadOnly(LEDGER_CSV_FILENAME).trim().split('\n').slice(1);
  assert.equal(lines.length, 55);
  const openingCopper = Number(lines[0].split(',')[10]);
  const closingCopper = Number(lines[lines.length - 1].split(',')[12]);
  const netCurrencyDelta = lines.reduce((sum, l) => sum + Number(l.split(',')[11]), 0);
  assert.equal(openingCopper, 100_000);
  assert.equal(netCurrencyDelta, 72_376_386_086);
  assert.equal(closingCopper, 72_376_486_086);
  assert.equal(openingCopper + netCurrencyDelta, closingCopper);
});
