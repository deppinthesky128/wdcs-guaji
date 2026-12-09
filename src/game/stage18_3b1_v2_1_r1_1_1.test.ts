import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizePetsState, setActivePet } from './systems/questSystem';
import { createInitialGameState } from './systems/saveSystem';

test('R1.1.1 T1: Array activePetId such as ["pet_iron_ape"] is sanitized to null even when owned contains pet_iron_ape', () => {
  const s = createInitialGameState('R111_T1', { now: 1_700_000_000_000 });
  s.level = 20;
  s.pets.owned['pet_iron_ape'] = { id: 'pet_iron_ape', level: 7, xp: 345n, stageTier: 2 };
  (s.pets as unknown as { activePetId: unknown }).activePetId = ['pet_iron_ape'];

  normalizePetsState(s);

  assert.equal(s.pets.activePetId, null);
  assert.equal(typeof s.pets.activePetId === 'object', true); // null has typeof 'object' in JS; verify exact null above
  assert.deepEqual(s.pets.owned['pet_iron_ape'], {
    id: 'pet_iron_ape',
    level: 7,
    xp: 345n,
    stageTier: 2,
  });
});

test('R1.1.1 T2: Numeric activePetId (123 and 0) is sanitized to null while preserving valid owned pets', () => {
  const s = createInitialGameState('R111_T2', { now: 1_700_000_000_000 });
  s.level = 20;
  s.pets.owned['pet_bamboo_hound'] = { id: 'pet_bamboo_hound', level: 3, xp: 42n, stageTier: 1 };

  (s.pets as unknown as { activePetId: unknown }).activePetId = 123;
  normalizePetsState(s);
  assert.strictEqual(s.pets.activePetId, null);

  (s.pets as unknown as { activePetId: unknown }).activePetId = 0;
  normalizePetsState(s);
  assert.strictEqual(s.pets.activePetId, null);

  assert.deepEqual(s.pets.owned['pet_bamboo_hound'], {
    id: 'pet_bamboo_hound',
    level: 3,
    xp: 42n,
    stageTier: 1,
  });
});

test('R1.1.1 T3: Plain object activePetId (including coercive toString object) is sanitized to null', () => {
  const s = createInitialGameState('R111_T3', { now: 1_700_000_000_000 });
  s.level = 20;
  s.pets.owned['pet_iron_ape'] = { id: 'pet_iron_ape', level: 5, xp: 100n, stageTier: 1 };

  (s.pets as unknown as { activePetId: unknown }).activePetId = { id: 'pet_iron_ape' };
  normalizePetsState(s);
  assert.strictEqual(s.pets.activePetId, null);

  (s.pets as unknown as { activePetId: unknown }).activePetId = {
    toString: () => 'pet_iron_ape',
  };
  normalizePetsState(s);
  assert.strictEqual(s.pets.activePetId, null);

  assert.deepEqual(s.pets.owned['pet_iron_ape'], {
    id: 'pet_iron_ape',
    level: 5,
    xp: 100n,
    stageTier: 1,
  });
});

test('R1.1.1 T4: Non-existent string activePetId, empty string, and Object prototype key are sanitized to null', () => {
  const s = createInitialGameState('R111_T4', { now: 1_700_000_000_000 });
  s.level = 20;
  s.pets.owned['pet_bamboo_hound'] = { id: 'pet_bamboo_hound', level: 4, xp: 55n, stageTier: 1 };

  for (const invalidId of ['pet_ghost_phoenix', '', 'toString', 'constructor']) {
    s.pets.activePetId = invalidId;
    normalizePetsState(s);
    assert.strictEqual(s.pets.activePetId, null, `Expected "${invalidId}" to normalize to null`);
  }

  assert.deepEqual(s.pets.owned['pet_bamboo_hound'], {
    id: 'pet_bamboo_hound',
    level: 4,
    xp: 55n,
    stageTier: 1,
  });
});

test('R1.1.1 T5: activePetId pointing to owned key with mismatched internal id deletes corrupted entry and clears activePetId without switching pets', () => {
  const s = createInitialGameState('R111_T5', { now: 1_700_000_000_000 });
  s.level = 20;
  s.pets.owned['pet_bamboo_hound'] = { id: 'pet_bamboo_hound', level: 6, xp: 88n, stageTier: 1 };
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_iron_ape', level: 9, xp: 120n, stageTier: 2 };
  s.pets.activePetId = 'pet_flame_qilin';

  normalizePetsState(s);

  assert.strictEqual(s.pets.activePetId, null);
  assert.equal(Object.prototype.hasOwnProperty.call(s.pets.owned, 'pet_flame_qilin'), false);
  assert.deepEqual(s.pets.owned['pet_bamboo_hound'], {
    id: 'pet_bamboo_hound',
    level: 6,
    xp: 88n,
    stageTier: 1,
  });
});

test('R1.1.1 T6: Valid deployed pet activePetId remains active with level, xp, stageTier, and owned intact', () => {
  const s = createInitialGameState('R111_T6', { now: 1_700_000_000_000 });
  s.level = 20;
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_flame_qilin', level: 12, xp: 900n, stageTier: 2 };
  s.pets.owned['pet_bamboo_hound'] = { id: 'pet_bamboo_hound', level: 2, xp: 10n, stageTier: 1 };
  s.pets.activePetId = 'pet_flame_qilin';

  normalizePetsState(s);

  assert.strictEqual(s.pets.activePetId, 'pet_flame_qilin');
  assert.strictEqual(typeof s.pets.activePetId, 'string');
  assert.equal(Object.keys(s.pets.owned).length, 2);
  assert.deepEqual(s.pets.owned['pet_flame_qilin'], {
    id: 'pet_flame_qilin',
    level: 12,
    xp: 900n,
    stageTier: 2,
  });
  assert.deepEqual(s.pets.owned['pet_bamboo_hound'], {
    id: 'pet_bamboo_hound',
    level: 2,
    xp: 10n,
    stageTier: 1,
  });
});

test('R1.1.1 T7: setActivePet(state, null) withdraws active pet cleanly while preserving all owned pets and stats', () => {
  const s = createInitialGameState('R111_T7', { now: 1_700_000_000_000 });
  s.level = 20;
  s.pets.owned['pet_iron_ape'] = { id: 'pet_iron_ape', level: 8, xp: 250n, stageTier: 2 };
  s.pets.owned['pet_bamboo_hound'] = { id: 'pet_bamboo_hound', level: 3, xp: 15n, stageTier: 1 };
  const deployRes = setActivePet(s, 'pet_iron_ape');
  assert.equal(deployRes.ok, true);
  assert.strictEqual(s.pets.activePetId, 'pet_iron_ape');

  const beforeOwned = structuredClone(s.pets.owned);
  const withdrawRes = setActivePet(s, null);

  assert.equal(withdrawRes.ok, true);
  assert.strictEqual(s.pets.activePetId, null);
  assert.equal(Object.keys(s.pets.owned).length, 2);
  assert.deepEqual(s.pets.owned, beforeOwned);
});

test('R1.1.1 T8: Repeated setActivePet(state, null) calls are strictly idempotent and leave owned unchanged', () => {
  const s = createInitialGameState('R111_T8', { now: 1_700_000_000_000 });
  s.level = 20;
  s.pets.owned['pet_flame_qilin'] = { id: 'pet_flame_qilin', level: 15, xp: 400n, stageTier: 3 };
  assert.equal(setActivePet(s, 'pet_flame_qilin').ok, true);

  const snapshotOwned = structuredClone(s.pets.owned);
  const r1 = setActivePet(s, null);
  const r2 = setActivePet(s, null);
  const r3 = setActivePet(s, null);

  assert.deepEqual(r1, { ok: true });
  assert.deepEqual(r2, { ok: true });
  assert.deepEqual(r3, { ok: true });
  assert.strictEqual(s.pets.activePetId, null);
  assert.deepEqual(s.pets.owned, snapshotOwned);
});

test('R1.1.1 T9: Normalizing invalid non-string activePetId twice yields identical results', () => {
  const s = createInitialGameState('R111_T9', { now: 1_700_000_000_000 });
  s.level = 20;
  s.pets.owned['pet_iron_ape'] = { id: 'pet_iron_ape', level: 4, xp: 50n, stageTier: 1 };
  s.pets.owned['pet_flame_qilin'] = { id: 'wrong_id', level: 2, xp: 1n, stageTier: 1 };
  (s.pets as unknown as { activePetId: unknown }).activePetId = ['pet_iron_ape'];

  normalizePetsState(s);
  const afterFirst = structuredClone(s.pets);

  normalizePetsState(s);
  const afterSecond = structuredClone(s.pets);

  assert.strictEqual(afterFirst.activePetId, null);
  assert.deepEqual(afterSecond, afterFirst);
});

test('R1.1.1 T10: Legacy saves missing pets or activePetId normalize safely without losing valid pet data', () => {
  const sMissingPets = createInitialGameState('R111_T10A', { now: 1_700_000_000_000 });
  delete (sMissingPets as unknown as { pets?: unknown }).pets;
  normalizePetsState(sMissingPets);
  assert.deepEqual(sMissingPets.pets, { activePetId: null, owned: {} });

  const sMissingActive = createInitialGameState('R111_T10B', { now: 1_700_000_000_000 });
  sMissingActive.level = 20;
  (sMissingActive as unknown as { pets: unknown }).pets = {
    owned: {
      pet_bamboo_hound: { id: 'pet_bamboo_hound', level: 5, xp: 77 },
    },
  };
  normalizePetsState(sMissingActive);
  assert.strictEqual(sMissingActive.pets.activePetId, null);
  assert.deepEqual(sMissingActive.pets.owned['pet_bamboo_hound'], {
    id: 'pet_bamboo_hound',
    level: 5,
    xp: 77n,
    stageTier: 1,
  });
});
