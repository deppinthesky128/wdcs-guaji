import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import {
  snapshotModSaveBucket,
  toggleModPack,
} from './systems/characterAppearanceSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { migrateModSaveBucket } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  createInitialGameState,
  createNewSaveInSlot,
  exportEncryptedSave,
  getSlotStorageKeys,
  guardedSaveGameToSlot,
  importEncryptedSave,
  loadSaveSlot,
  parseSaveJson,
  recoverSaveSlotFromBackup,
  serializeGameStateToJson,
  setActiveSlotSession,
  trySaveGameToSlot,
} from './systems/saveSystem';

function createMockLocalStorage() {
  const store = new Map<string, string>();
  const api: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
  return { storage: api, store };
}

function makeSeededRng(initial = 20261203): () => number {
  let seed = initial;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

describe('Stage XI-17-P0-R1 Specialty C: Mod codex.items bucket isolation & six-slot/WDCS1 safety', () => {
  const originalLocalStorageDesc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let mockCtx = createMockLocalStorage();

  beforeEach(() => {
    setActiveSlotSession(null);
    mockCtx = createMockLocalStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: mockCtx.storage,
    });
  });

  afterEach(() => {
    setActiveSlotSession(null);
    if (originalLocalStorageDesc) {
      Object.defineProperty(globalThis, 'localStorage', originalLocalStorageDesc);
    } else {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    }
  });

  it('C-1..C-4: isolates Mod codex.items on Mod OFF, preserves vanilla + unknown IDs, resists empty snapshot overwrite, and union-restores on Mod ON', () => {
    const state = createInitialGameState('图鉴侠C', { now: 1_765_000_000_000 });
    // Preserve custom/unknown historical codex id + monsters + techniques
    state.codex.items.push('unknown_legacy_item_999');
    state.codex.monsters['wild_rabbit'] = 7;
    state.codex.techniques.push('tech_basic_qi');

    assert.equal(toggleModPack(state, 'perfect_zhetian', true).ok, true);
    addItemToInventory(state, 'ore_iron', 1); // vanilla
    addItemToInventory(state, 'mat_wilderness_bone', 2); // Mod V1
    addItemToInventory(state, 'mat_v11_pure_jade_ash', 1); // Mod V11

    // C-1: snapshot collects ONLY Mod items into modCodexItems
    const snap = snapshotModSaveBucket(state, 'perfect_zhetian');
    assert.deepEqual(snap.modCodexItems?.slice().sort(), [
      'mat_v11_pure_jade_ash',
      'mat_wilderness_bone',
    ]);

    // C-2: toggle OFF snapshots first, then strips Mod entries from top-level codex.items while keeping vanilla, unknown, monsters, techniques
    assert.equal(toggleModPack(state, 'perfect_zhetian', false).ok, true);
    assert.equal(state.codex.items.includes('mat_wilderness_bone'), false);
    assert.equal(state.codex.items.includes('mat_v11_pure_jade_ash'), false);
    assert.equal(state.codex.items.includes('ore_iron'), true);
    assert.equal(state.codex.items.includes('unknown_legacy_item_999'), true);
    assert.equal(state.codex.monsters['wild_rabbit'], 7);
    assert.equal(state.codex.techniques.includes('tech_basic_qi'), true);
    assert.deepEqual(state.modSaves.perfect_zhetian?.modCodexItems?.slice().sort(), [
      'mat_v11_pure_jade_ash',
      'mat_wilderness_bone',
    ]);

    // C-3: earn new vanilla item while Mod OFF & verify manual snapshot does NOT overwrite modCodexItems with []
    addItemToInventory(state, 'herb_qi_leaf', 1);
    assert.equal(state.codex.items.includes('herb_qi_leaf'), true);
    snapshotModSaveBucket(state, 'perfect_zhetian');
    assert.deepEqual(state.modSaves.perfect_zhetian?.modCodexItems?.slice().sort(), [
      'mat_v11_pure_jade_ash',
      'mat_wilderness_bone',
    ]);

    // C-4: re-enable Mod ON unions sealed modCodexItems back with current vanilla codex.items (zero loss, zero duplicates)
    assert.equal(toggleModPack(state, 'perfect_zhetian', true).ok, true);
    assert.equal(state.codex.items.includes('ore_iron'), true);
    assert.equal(state.codex.items.includes('herb_qi_leaf'), true);
    assert.equal(state.codex.items.includes('unknown_legacy_item_999'), true);
    assert.equal(state.codex.items.includes('mat_wilderness_bone'), true);
    assert.equal(state.codex.items.includes('mat_v11_pure_jade_ash'), true);
    assert.equal(new Set(state.codex.items).size, state.codex.items.length);
  });

  it('C-5, C-6, C-9, C-11, C-12: keeps 6 slots isolated, autosave-safe, and enforces slotId, saveId & sessionEpoch guards', () => {
    const now = 1_765_000_000_000;
    const c1 = createNewSaveInSlot('slot_1', { playerName: '槽一', now });
    const c2 = createNewSaveInSlot('slot_2', { playerName: '槽二', now: now + 100 });
    assert.ok(c1.ok && c2.ok);
    if (!c1.ok || !c2.ok) return;

    // Slot 1: Mod ON with Mod item codex
    const s1 = structuredClone(c1.state);
    toggleModPack(s1, 'perfect_zhetian', true);
    addItemToInventory(s1, 'mat_wilderness_bone', 1);
    assert.equal(trySaveGameToSlot('slot_1', s1, { now: now + 200 }).ok, true);

    // Slot 2: Vanilla with vanilla item codex
    const s2 = structuredClone(c2.state);
    addItemToInventory(s2, 'ore_silver', 1);
    assert.equal(trySaveGameToSlot('slot_2', s2, { now: now + 300 }).ok, true);

    // C-5: Re-load both slots -> completely isolated
    const l1 = loadSaveSlot('slot_1', now + 400);
    const l2 = loadSaveSlot('slot_2', now + 400);
    assert.ok(l1.ok && l2.ok);
    if (!l1.ok || !l2.ok) return;
    assert.equal(l1.state.codex.items.includes('mat_wilderness_bone'), true);
    assert.equal(l1.state.codex.items.includes('ore_silver'), false);
    assert.equal(l1.state.modSaves.perfect_zhetian?.modCodexItems?.includes('mat_wilderness_bone'), true);
    assert.equal(l2.state.codex.items.includes('ore_silver'), true);
    assert.equal(l2.state.codex.items.includes('mat_wilderness_bone'), false);
    assert.equal(l2.state.modSaves.perfect_zhetian, undefined);

    // C-9: Save while Mod OFF preserves dormant modCodexItems bucket
    const s1Off = structuredClone(l1.state);
    toggleModPack(s1Off, 'perfect_zhetian', false);
    addItemToInventory(s1Off, 'herb_qi_leaf', 1);
    assert.equal(trySaveGameToSlot('slot_1', s1Off, { now: now + 500 }).ok, true);
    const l1AfterOff = loadSaveSlot('slot_1', now + 600);
    assert.ok(l1AfterOff.ok);
    if (l1AfterOff.ok) {
      assert.equal(l1AfterOff.state.codex.items.includes('herb_qi_leaf'), true);
      assert.equal(l1AfterOff.state.codex.items.includes('mat_wilderness_bone'), false);
      assert.equal(
        l1AfterOff.state.modSaves.perfect_zhetian?.modCodexItems?.includes('mat_wilderness_bone'),
        true
      );
    }

    // Establish active session on slot_1 epoch 1
    const activeCtx = {
      slotId: 'slot_1' as const,
      expectedSaveId: c1.state.saveId,
      sessionEpoch: 1,
    };
    setActiveSlotSession(activeCtx);

    // C-6: Cross-slot write rejected
    const crossSlot = guardedSaveGameToSlot('slot_2', l1.state, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: c1.state.saveId,
      allowSaveIdChange: false,
      slotId: 'slot_2',
      capturedSession: activeCtx,
      enforceActiveSession: true,
      now: Date.now(),
    });
    assert.equal(crossSlot.ok, false);
    if (!crossSlot.ok) assert.equal(crossSlot.blockedByGuard, true);

    // C-11: saveId mismatch rejected
    const wrongSaveId = guardedSaveGameToSlot('slot_1', l1.state, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: 'wrong_save_id',
      allowSaveIdChange: false,
      slotId: 'slot_1',
      enforceActiveSession: true,
      now: Date.now(),
    });
    assert.equal(wrongSaveId.ok, false);
    if (!wrongSaveId.ok) assert.equal(wrongSaveId.blockedByGuard, true);

    // C-12: Stale sessionEpoch rejected after session moves to epoch 2
    setActiveSlotSession({ ...activeCtx, sessionEpoch: 2 });
    const staleEpoch = guardedSaveGameToSlot('slot_1', l1.state, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: c1.state.saveId,
      allowSaveIdChange: false,
      slotId: 'slot_1',
      capturedSession: activeCtx,
      enforceActiveSession: true,
      now: Date.now(),
    });
    assert.equal(staleEpoch.ok, false);
    if (!staleEpoch.ok) assert.equal(staleEpoch.blockedByGuard, true);
  });

  it('C-7 & C-8: migrates legacy saves missing modCodexItems cleanly and recovers modCodexItems from corrupted primary backup', () => {
    const legacy = createInitialGameState('老档C', { now: 1_765_000_000_000 });
    toggleModPack(legacy, 'perfect_zhetian', true);
    addItemToInventory(legacy, 'ore_copper', 1);
    addItemToInventory(legacy, 'mat_wilderness_bone', 1);
    snapshotModSaveBucket(legacy, 'perfect_zhetian');

    // Strip modCodexItems from raw serialized bucket to simulate Schema <=9 save
    const rawObj = JSON.parse(serializeGameStateToJson(legacy));
    if (rawObj.modSaves?.perfect_zhetian) {
      delete rawObj.modSaves.perfect_zhetian.modCodexItems;
    }
    const migratedBucket = migrateModSaveBucket(rawObj.modSaves.perfect_zhetian);
    assert.deepEqual(migratedBucket.modCodexItems, []);

    // Mod ON legacy load automatically preserves top-level codex.items and syncs modCodexItems cleanly
    const reparsedModOn = parseSaveJson(JSON.stringify(rawObj), Date.now());
    assert.ok(reparsedModOn);
    assert.equal(reparsedModOn?.codex.items.includes('ore_copper'), true);
    assert.equal(reparsedModOn?.codex.items.includes('mat_wilderness_bone'), true);
    assert.equal(
      reparsedModOn?.modSaves?.perfect_zhetian?.modCodexItems?.includes('mat_wilderness_bone'),
      true
    );

    // Mod OFF legacy load with dormant bucket missing modCodexItems initializes [] without touching top-level codex.items
    const rawModOff = structuredClone(rawObj);
    rawModOff.settings.enabledMods.perfect_zhetian = false;
    rawModOff.codex.items = ['ore_copper'];
    const reparsedModOff = parseSaveJson(JSON.stringify(rawModOff), Date.now());
    assert.ok(reparsedModOff);
    assert.deepEqual(reparsedModOff?.codex.items, ['ore_copper']);
    assert.deepEqual(reparsedModOff?.modSaves?.perfect_zhetian?.modCodexItems, []);

    // C-8: Corrupt primary in slot_3 and recover from backup -> preserves modCodexItems + WDCS1 roundtrip
    const now = 1_765_000_000_000;
    const c3 = createNewSaveInSlot('slot_3', { playerName: '备份侠', now });
    assert.ok(c3.ok);
    if (!c3.ok) return;
    const s3 = structuredClone(c3.state);
    toggleModPack(s3, 'perfect_zhetian', true);
    addItemToInventory(s3, 'mat_v11_pure_jade_ash', 1);
    assert.equal(trySaveGameToSlot('slot_3', s3, { now: now + 100 }).ok, true);
    // Second save updates rolling backup to hold mat_v11_pure_jade_ash
    addItemToInventory(s3, 'ore_xuan_iron', 1);
    assert.equal(trySaveGameToSlot('slot_3', s3, { now: now + 200 }).ok, true);

    const s3Keys = getSlotStorageKeys('slot_3');
    mockCtx.storage.setItem(s3Keys.primary, 'WDCS1_CORRUPTED_TAMPERED_DATA');
    const rec = recoverSaveSlotFromBackup('slot_3', now + 300);
    assert.equal(rec.ok, true);
    if (rec.ok) {
      assert.equal(rec.state.codex.items.includes('mat_v11_pure_jade_ash'), true);
      assert.equal(
        rec.state.modSaves?.perfect_zhetian?.modCodexItems?.includes('mat_v11_pure_jade_ash'),
        true
      );
      const exported = exportEncryptedSave(rec.state, Date.now());
      const reimported = importEncryptedSave(exported, Date.now());
      assert.equal(reimported.ok, true);
    }
  });

  it('C-10: persists offline loot item codex unlocks into modSaves.perfect_zhetian.modCodexItems on save', () => {
    const now = 1_765_000_000_000;
    const c4 = createNewSaveInSlot('slot_4', { playerName: '离线图鉴', now });
    assert.ok(c4.ok);
    if (!c4.ok) return;

    const s4 = structuredClone(c4.state);
    toggleModPack(s4, 'perfect_zhetian', true);
    s4.stage = 'immortal';
    s4.spiritRoot.awakened = true;
    s4.realmIndex = 15;
    s4.level = 150;
    s4.baseAttributes = {
      strength: 5_000_000,
      constitution: 5_000_000,
      agility: 5_000_000,
      boneRoot: 5_000_000,
      comprehension: 5_000_000,
    };
    s4.unlockedMaps.push('crimson_mountain', 'stone_village', 'great_wilderness');
    s4.currentMapId = 'great_wilderness';
    s4.activity = {
      type: 'combat',
      mapId: 'great_wilderness',
      monsterId: 'wilderness_iron_ape',
      targetTier: 'normal',
      autoContinue: true,
    };

    const report = calculateAndApplyOfflineProgress(s4, 3600, { now: Date.now(), rng: makeSeededRng() });
    assert.ok(report);
    assert.ok(report.kills > 0, `Expected offline combat to defeat wilderness_iron_ape, got: ${report.activitySummary}`);
    assert.equal(trySaveGameToSlot('slot_4', s4, { now: now + 3600_000 }).ok, true);
    const loaded4 = loadSaveSlot('slot_4', now + 3601_000);
    assert.ok(loaded4.ok);
    if (loaded4.ok) {
      const modBucketItems = loaded4.state.modSaves?.perfect_zhetian?.modCodexItems ?? [];
      assert.ok(modBucketItems.length > 0, 'Expected offline Mod combat loot to populate modCodexItems');
      for (const id of modBucketItems) {
        assert.equal(loaded4.state.codex.items.includes(id), true);
      }
    }
  });
});
