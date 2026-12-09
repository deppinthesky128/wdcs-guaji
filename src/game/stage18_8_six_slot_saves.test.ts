import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProgressionViews } from '../components/ProgressionViews';
import { TitleScreen } from '../components/TitleScreen';
import {
  clearSlotSandboxBackup,
  DEV_BACKUP_STORAGE_KEY,
  hasSlotSandboxBackup,
  migrateLegacySandboxBackupToSlotIfMatch,
  restoreSlotSandboxBackup,
  runSaveIntegrityAudit,
  saveSandboxBackup,
  saveSlotSandboxBackup,
} from './systems/cdkAndDiagnosticsSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { getPlayerPetMaxLevel } from './systems/questSystem';
import { encryptSavePayload, SAVE_CIPHER_PREFIX } from './systems/saveCrypto';
import {
  ActiveSlotSessionContext,
  createInitialGameState,
  createNewSaveInSlot,
  exportEncryptedSave,
  getSlotStorageKeys,
  guardedSaveGameToSlot,
  importEncryptedSaveIntoSlot,
  initializeSaveSlotSystem,
  inspectSaveSlot,
  inspectSaveSlotBackup,
  LEGACY_MIGRATION_TX_KEY,
  listSaveSlots,
  loadSaveSlot,
  parseSaveJson,
  performProtectedSlotResetTransaction,
  recoverSaveSlotFromBackup,
  SAVE_BACKUP_STORAGE_KEY,
  SAVE_PRE_RECOVERY_BACKUP_KEY,
  SAVE_RESET_BACKUP_ARCHIVE_KEY,
  SAVE_RESET_TX_KEY,
  SAVE_SLOT_IDS,
  SAVE_SLOTS_INDEX_KEY,
  SAVE_STORAGE_KEY,
  SaveSlotId,
  serializeGameStateToJson,
  setActiveSlotSession,
  trySaveGameToSlot,
  trySaveGameToStorage,
} from './systems/saveSystem';
import { GameState } from './types';

interface MockStorageOptions {
  failOnKeys?: Set<string>;
  failRemoveOnKeys?: Set<string>;
  corruptReadbackOnKeys?: Set<string>;
}

function createMockLocalStorage(opts?: MockStorageOptions) {
  const store = new Map<string, string>();
  const ops: Array<{ op: 'getItem' | 'setItem' | 'removeItem' | 'clear'; key?: string }> = [];

  const api: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      ops.push({ op: 'clear' });
      store.clear();
    },
    getItem(key: string) {
      ops.push({ op: 'getItem', key });
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      ops.push({ op: 'removeItem', key });
      if (opts?.failRemoveOnKeys?.has(key)) {
        throw new Error(`MockRemoveFailed:${key}`);
      }
      store.delete(key);
    },
    setItem(key: string, value: string) {
      ops.push({ op: 'setItem', key });
      if (opts?.failOnKeys?.has(key)) {
        throw new Error(`MockQuotaExceeded:${key}`);
      }
      if (opts?.corruptReadbackOnKeys?.has(key)) {
        store.set(key, `${value}_CORRUPTED_READBACK`);
        return;
      }
      store.set(key, value);
    },
  };

  return { storage: api, store, ops };
}

function canonicalSaveFingerprint(state: GameState): string {
  const clone = structuredClone(state);
  if (clone.modSaves && typeof clone.modSaves === 'object') {
    for (const bucket of Object.values(clone.modSaves)) {
      if (bucket && typeof bucket === 'object') {
        if ('savedAt' in bucket) bucket.savedAt = 0;
        if ('updatedAt' in bucket) bucket.updatedAt = 0;
      }
    }
  }
  return serializeGameStateToJson(clone);
}

describe('Stage 18.8: Six-Slot Independent Save System Verification', () => {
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

  it('5.1 Six slots exist cleanly, empty start leaves all 6 empty, and all 6 slots create/load with unique saveIds', () => {
    assert.equal(SAVE_SLOT_IDS.length, 6);

    const initEmpty = initializeSaveSlotSystem(Date.now());
    assert.equal(initEmpty.ok, true);
    assert.equal(initEmpty.legacyMigrationStatus, 'completed_empty');
    assert.equal(initEmpty.slots.length, 6);
    for (const s of initEmpty.slots) {
      assert.equal(s.meta.occupied, false);
      assert.equal(s.inspection.status, 'MISSING');
      assert.equal(mockCtx.store.get(getSlotStorageKeys(s.slotId).primary), undefined);
    }

    // Create independent saves in all 6 slots in the same timestamp window
    const fixedNow = 1_765_000_000_000;
    const createdSaveIds = new Set<string>();
    for (const slotId of SAVE_SLOT_IDS) {
      const created = createNewSaveInSlot(slotId, {
        playerName: `修士_${slotId}`,
        now: fixedNow,
      });
      assert.equal(created.ok, true, `Expected creation ok on ${slotId}`);
      if (created.ok) {
        assert.equal(created.state.playerName, `修士_${slotId}`);
        assert.equal(createdSaveIds.has(created.state.saveId), false, 'Every slot must have distinct saveId');
        createdSaveIds.add(created.state.saveId);
      }
    }
    assert.equal(createdSaveIds.size, 6);

    // Reload / re-list all 6 slots and verify each loads independently
    const listed = listSaveSlots(fixedNow + 1000);
    assert.equal(listed.length, 6);
    for (const entry of listed) {
      assert.equal(entry.meta.occupied, true);
      assert.equal(entry.inspection.status, 'VALID');
      const loaded = loadSaveSlot(entry.slotId, fixedNow + 2000);
      assert.equal(loaded.ok, true);
      if (loaded.ok) {
        assert.equal(loaded.state.playerName, `修士_${entry.slotId}`);
        assert.equal(loaded.state.saveId, entry.meta.saveId);
      }
    }
  });

  it('5.2 Strict cross-slot data isolation across 3 distinct characters (realms, gear, pets, skills, quests, maps, boss kills/cooldowns, offline time)', () => {
    const baseTime = 1_765_000_000_000;
    initializeSaveSlotSystem(baseTime);

    const c1 = createNewSaveInSlot('slot_1', { playerName: '荒天帝', now: baseTime });
    const c2 = createNewSaveInSlot('slot_2', { playerName: '叶凡', now: baseTime });
    const c3 = createNewSaveInSlot('slot_3', { playerName: '楚风', now: baseTime });
    assert.ok(c1.ok && c2.ok && c3.ok);

    // Customize Slot 1
    const s1 = structuredClone(c1.state);
    s1.realmIndex = 18;
    s1.level = 180;
    s1.copper = 111_111;
    s1.unspentAttrPoints = 40;
    s1.baseAttributes.strength = 888;
    addItemToInventory(s1, 'eq_bamboo_sword', 1, { rarityOverride: 'legendary' });
    s1.pets.owned.pet_bamboo_hound = {
      id: 'pet_bamboo_hound',
      level: getPlayerPetMaxLevel(s1),
      xp: 987654321012345n,
      stageTier: 3,
    };
    s1.pets.activePetId = 'pet_bamboo_hound';
    s1.techniques.tech_qingfeng_sword = { id: 'tech_qingfeng_sword', level: 8, proficiency: 0, equipped: true };
    s1.talents.entries.t_slot1 = { id: 't_slot1', unlocked: true, active: true, comprehension: 90, unlockedAt: baseTime };
    s1.quests.q_main_1_first_weapon = { questId: 'q_main_1_first_weapon', status: 'claimed', progress: [1] };
    s1.unlockedMaps.push('region_huang');
    s1.bossCategoryKills.xianwang = 42;
    s1.bossRespawns = { stone_golem: baseTime + 600_000 };
    s1.offlineMeta = { lastSettledAt: baseTime - 3600_000, lastDurationSec: 3600, lastActivitySummary: 'Slot1练功' };
    toggleModPack(s1, 'perfect_zhetian', true);
    assert.equal(trySaveGameToSlot('slot_1', s1, { now: baseTime + 1000 }).ok, true);

    // Customize Slot 2
    const s2 = structuredClone(c2.state);
    s2.realmIndex = 7;
    s2.level = 70;
    s2.copper = 222_222;
    s2.baseAttributes.agility = 333;
    s2.pets.owned.pet_spirit_fox = {
      id: 'pet_spirit_fox',
      level: 50,
      xp: 456789n,
      stageTier: 1,
    };
    s2.pets.activePetId = 'pet_spirit_fox';
    s2.bossCategoryKills.zhenxian = 9;
    s2.bossRespawns = { frost_lord: baseTime + 120_000 };
    s2.unlockedMaps.push('cloud_valley');
    s2.offlineMeta = { lastSettledAt: baseTime - 7200_000, lastDurationSec: 7200, lastActivitySummary: 'Slot2采集' };
    assert.equal(trySaveGameToSlot('slot_2', s2, { now: baseTime + 2000 }).ok, true);

    // Customize Slot 3
    const s3 = structuredClone(c3.state);
    s3.realmIndex = 2;
    s3.level = 15;
    s3.copper = 333_333;
    s3.bossCategoryKills.jinxian = 3;
    assert.equal(trySaveGameToSlot('slot_3', s3, { now: baseTime + 3000 }).ok, true);

    // Simulate offline settlement ONLY on Slot 1 at baseTime + 3_601_000 (1 hour later)
    const l1 = loadSaveSlot('slot_1', baseTime + 3_601_000);
    assert.equal(l1.ok, true);
    if (l1.ok) {
      assert.ok(l1.elapsedSec >= 3599);
      const settled = structuredClone(l1.state);
      const report = calculateAndApplyOfflineProgress(settled, l1.elapsedSec, { now: Date.now() });
      assert.ok(report);
      assert.equal(trySaveGameToSlot('slot_1', settled, { now: baseTime + 3_601_000 }).ok, true);
    }

    // Re-load all 3 slots and verify zero cross-slot contamination
    const r1 = loadSaveSlot('slot_1', baseTime + 3_602_000);
    const r2 = loadSaveSlot('slot_2', baseTime + 3_602_000);
    const r3 = loadSaveSlot('slot_3', baseTime + 3_602_000);
    assert.ok(r1.ok && r2.ok && r3.ok);

    assert.equal(r1.state.playerName, '荒天帝');
    assert.equal(r1.state.realmIndex, 18);
    assert.equal(r1.state.bossCategoryKills.xianwang, 42);
    assert.equal(r1.state.bossCategoryKills.zhenxian, 0);
    assert.equal(r1.state.pets.activePetId, 'pet_bamboo_hound');
    assert.equal(r1.state.pets.owned.pet_bamboo_hound?.xp, 987654321012345n);
    assert.equal(r1.state.unlockedMaps.includes('region_huang'), true);
    assert.equal(r1.state.quests.q_main_1_first_weapon?.status, 'claimed');

    assert.equal(r2.state.playerName, '叶凡');
    assert.equal(r2.state.realmIndex, 7);
    assert.equal(r2.state.copper, 222_222);
    assert.equal(r2.state.bossCategoryKills.xianwang, 0, 'Slot 1 boss kills must NOT leak into Slot 2');
    assert.equal(r2.state.bossCategoryKills.zhenxian, 9);
    assert.equal(r2.state.bossRespawns.stone_golem, undefined, 'Slot 1 boss cooldown must NOT leak into Slot 2');
    assert.equal(r2.state.bossRespawns.frost_lord, baseTime + 120_000);
    assert.equal(r2.state.unlockedMaps.includes('region_huang'), false, 'Slot 1 maps must NOT leak into Slot 2');
    assert.equal(r2.state.pets.owned.pet_bamboo_hound, undefined, 'Slot 1 pet must NOT leak into Slot 2');
    assert.equal(r2.state.quests.q_main_1_first_weapon?.status, 'active', 'Slot 1 quest progress must NOT leak into Slot 2');
    assert.equal(r2.state.offlineMeta.lastDurationSec, 7200, 'Slot 1 offline settlement must NOT alter Slot 2');

    assert.equal(r3.state.playerName, '楚风');
    assert.equal(r3.state.realmIndex, 2);
    assert.equal(r3.state.copper, 333_333);
    assert.equal(r3.state.bossCategoryKills.jinxian, 3);
    assert.equal(r3.state.bossCategoryKills.xianwang, 0);
    assert.equal(r3.state.bossCategoryKills.zhenxian, 0);

    // Slots 4..6 remain untouched empty
    for (const emptyId of ['slot_4', 'slot_5', 'slot_6'] as SaveSlotId[]) {
      assert.equal(inspectSaveSlot(emptyId, Date.now()).status, 'MISSING');
    }
  });

  it('5.3 Auto-save & lifecycle race condition: stale Slot 1 callback after switching to Slot 2 is strictly blocked', () => {
    initializeSaveSlotSystem(Date.now());
    const c1 = createNewSaveInSlot('slot_1', {  playerName: '角色一', now: Date.now() });
    const c2 = createNewSaveInSlot('slot_2', {  playerName: '角色二', now: Date.now() });
    assert.ok(c1.ok && c2.ok);

    const s1 = structuredClone(c1.state);
    s1.copper = 1001;
    const s2 = structuredClone(c2.state);
    s2.copper = 2002;
    assert.equal(trySaveGameToSlot('slot_2', s2, { now: Date.now() }).ok, true);
    const slot2RawBefore = mockCtx.store.get(getSlotStorageKeys('slot_2').primary);

    // Activate Slot 1 session (epoch 1) and capture callback context
    const slot1Session: ActiveSlotSessionContext = {
      slotId: 'slot_1',
      expectedSaveId: s1.saveId,
      sessionEpoch: 1,
    };
    setActiveSlotSession(slot1Session);

    // User switches to Slot 2 (epoch 2) BEFORE Slot 1's delayed auto-save / visibility callback fires
    const slot2Session: ActiveSlotSessionContext = {
      slotId: 'slot_2',
      expectedSaveId: s2.saveId,
      sessionEpoch: 2,
    };
    setActiveSlotSession(slot2Session);

    // Delayed Slot 1 callback attempts to write to slot_1 with stale session -> blocked!
    const staleWriteToSlot1 = guardedSaveGameToSlot('slot_1', s1, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: s1.saveId,
      slotId: 'slot_1',
      capturedSession: slot1Session,
      enforceActiveSession: true,
      now: Date.now(),
    });
    assert.equal(staleWriteToSlot1.ok, false);
    assert.equal(staleWriteToSlot1.blockedByGuard, true);

    // Delayed Slot 1 callback attempts to write Slot 1 data to active slot_2 -> blocked!
    const crossSlotWriteToSlot2 = guardedSaveGameToSlot('slot_2', s1, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: s2.saveId,
      slotId: 'slot_2',
      capturedSession: slot1Session,
      enforceActiveSession: true,
      now: Date.now(),
    });
    assert.equal(crossSlotWriteToSlot2.ok, false);
    assert.equal(crossSlotWriteToSlot2.blockedByGuard, true);

    // Even if caller omitted capturedSession but sent s1 state into slot_2 -> blocked by saveId mismatch!
    const mismatchSaveIdWrite = guardedSaveGameToSlot('slot_2', s1, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: s2.saveId,
      slotId: 'slot_2',
      enforceActiveSession: true,
      now: Date.now(),
    });
    assert.equal(mismatchSaveIdWrite.ok, false);
    assert.equal(mismatchSaveIdWrite.blockedByGuard, true);

    // Verify Slot 2 storage payload is byte-for-byte untouched
    assert.equal(mockCtx.store.get(getSlotStorageKeys('slot_2').primary), slot2RawBefore);
    const slot2Loaded = loadSaveSlot('slot_2', Date.now());
    assert.ok(slot2Loaded.ok);
    assert.equal(slot2Loaded.state.playerName, '角色二');
    assert.equal(slot2Loaded.state.copper, 2002);

    // Meanwhile active Slot 2 session saves cleanly
    s2.copper = 2500;
    const validSlot2Save = guardedSaveGameToSlot('slot_2', s2, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: s2.saveId,
      slotId: 'slot_2',
      capturedSession: slot2Session,
      enforceActiveSession: true,
      now: Date.now(),
    });
    assert.equal(validSlot2Save.ok, true);
  });

  it('5.4 Legacy single-save migration: valid WDCS1/JSON/v1, idempotency, offline timestamp preservation, abnormal lock, and failure rollbacks', () => {
    // A) Valid WDCS1 legacy save with rich progress & 12h offline gap -> migrates to slot_1 intact, slot_2..6 empty, legacy keys untouched
    const oldTime = Date.now() - 12 * 3600 * 1000;
    const legacy = createInitialGameState('老玩家石昊', { now: oldTime });
    legacy.realmIndex = 14;
    legacy.level = 145;
    legacy.copper = 777_888;
    legacy.bossCategoryKills.zhenxian = 19;
    legacy.pets.owned.pet_bamboo_hound = {
      id: 'pet_bamboo_hound',
      level: 100,
      xp: 9999999999999n,
      stageTier: 2,
    };
    toggleModPack(legacy, 'perfect_zhetian', true);
    legacy.lastSavedAt = oldTime;
    const legacyCipher = encryptSavePayload(serializeGameStateToJson(legacy));
    mockCtx.store.set(SAVE_STORAGE_KEY, legacyCipher);
    mockCtx.store.set(SAVE_BACKUP_STORAGE_KEY, legacyCipher);
    assert.equal(saveSandboxBackup(legacy).ok, true);

    const migRes = initializeSaveSlotSystem(Date.now());
    assert.equal(migRes.ok, true);
    assert.equal(migRes.migratedFromLegacy, true);
    assert.equal(migRes.legacyMigrationStatus, 'completed_migrated');

    // Original legacy keys MUST remain untouched
    assert.equal(mockCtx.store.get(SAVE_STORAGE_KEY), legacyCipher);
    assert.equal(mockCtx.store.get(SAVE_BACKUP_STORAGE_KEY), legacyCipher);

    // Slot 1 has identical logical data, saveId, and preserved lastSavedAt (12h offline time!)
    const s1Entry = migRes.slots.find((s) => s.slotId === 'slot_1')!;
    assert.equal(s1Entry.inspection.status, 'VALID');
    assert.ok(s1Entry.inspection.state);
    assert.equal(s1Entry.inspection.state.saveId, legacy.saveId);
    assert.equal(s1Entry.inspection.state.lastSavedAt, oldTime);
    assert.equal(s1Entry.inspection.state.copper, 777_888);
    assert.equal(s1Entry.inspection.state.realmIndex, 14);
    assert.equal(s1Entry.inspection.state.level, 145);
    assert.equal(s1Entry.inspection.state.bossCategoryKills.zhenxian, 19);
    assert.equal(s1Entry.inspection.state.modConfig.installedMods.perfect_zhetian.enabled, true);
    assert.ok(s1Entry.inspection.elapsedSec >= 12 * 3600 - 5);
    const directParsedLegacy = parseSaveJson(legacyCipher, Date.now());
    assert.ok(directParsedLegacy);
    assert.equal(
      canonicalSaveFingerprint(s1Entry.inspection.state),
      canonicalSaveFingerprint(directParsedLegacy)
    );
    assert.equal(inspectSaveSlotBackup('slot_1', Date.now()).valid, true);

    // Legacy sandbox backup also migrates cleanly if matching
    const sbMig = migrateLegacySandboxBackupToSlotIfMatch('slot_1', legacy.saveId);
    assert.equal(sbMig.migrated, true);
    assert.equal(hasSlotSandboxBackup('slot_1', legacy.saveId), true);
    assert.equal(hasSlotSandboxBackup('slot_2', legacy.saveId), false);

    // Slots 2..6 must be truly empty
    for (const s of migRes.slots.slice(1)) {
      assert.equal(s.meta.occupied, false);
      assert.equal(s.inspection.status, 'MISSING');
    }

    // B) Idempotency: advance Slot 1 progress, run initializeSaveSlotSystem multiple times & even delete index -> NEVER overwritten by old legacy key!
    const updatedS1 = structuredClone(s1Entry.inspection.state);
    updatedS1.copper = 999_999;
    assert.equal(trySaveGameToSlot('slot_1', updatedS1, { now: Date.now() }).ok, true);
    const repeat1 = initializeSaveSlotSystem(Date.now());
    assert.equal(repeat1.migratedFromLegacy, false);
    assert.equal(loadSaveSlot('slot_1', Date.now()).ok && (loadSaveSlot('slot_1', Date.now()) as { ok: true; state: GameState }).state.copper, 999_999);

    mockCtx.store.delete(SAVE_SLOTS_INDEX_KEY);
    const repeatAfterIndexLoss = initializeSaveSlotSystem(Date.now());
    assert.equal(repeatAfterIndexLoss.migratedFromLegacy, false);
    const afterLoss = loadSaveSlot('slot_1', Date.now());
    assert.ok(afterLoss.ok);
    assert.equal(afterLoss.state.copper, 999_999, 'Loss of index must NEVER overwrite slot_1 with legacy key');

    // C) Plaintext JSON & legacy v1 migration
    mockCtx.store.clear();
    const v1RawObj = JSON.parse(serializeGameStateToJson(createInitialGameState('v1古档', { now: 1_700_000_000_000 }))) as Record<
      string,
      unknown
    >;
    v1RawObj.version = 1;
    delete v1RawObj.daoTree;
    delete v1RawObj.bossCategoryKills;
    mockCtx.store.set(SAVE_STORAGE_KEY, JSON.stringify(v1RawObj));
    const v1Mig = initializeSaveSlotSystem(Date.now());
    assert.equal(v1Mig.ok, true);
    assert.equal(v1Mig.migratedFromLegacy, true);
    const v1Loaded = loadSaveSlot('slot_1', Date.now());
    assert.ok(v1Loaded.ok);
    assert.equal(v1Loaded.state.playerName, 'v1古档');
    assert.equal(v1Loaded.state.version, 2);
    assert.ok(v1Loaded.state.daoTree);

    // D) Corrupted / Unsupported version / RECOVERY_REQUIRED legacy save -> preserved & locked in slot_1 (NEVER empty!)
    for (const abnCase of [
      { name: 'corrupted', primary: '{"broken_json":', backup: null, expected: 'CORRUPTED' },
      {
        name: 'unsupported_v99',
        primary: JSON.stringify({ ...v1RawObj, version: 99 }),
        backup: null,
        expected: 'UNSUPPORTED_VERSION',
      },
      {
        name: 'recovery_required',
        primary: null,
        backup: legacyCipher,
        expected: 'RECOVERY_REQUIRED',
      },
    ] as const) {
      mockCtx.store.clear();
      if (abnCase.primary !== null) mockCtx.store.set(SAVE_STORAGE_KEY, abnCase.primary);
      if (abnCase.backup !== null) mockCtx.store.set(SAVE_BACKUP_STORAGE_KEY, abnCase.backup);

      const abnMig = initializeSaveSlotSystem(Date.now());
      assert.equal(abnMig.ok, true, `Abnormal migration case ${abnCase.name}`);
      assert.equal(abnMig.legacyMigrationStatus, 'completed_abnormal');
      const abnSlot1 = abnMig.slots[0];
      assert.equal(abnSlot1.meta.occupied, true, `${abnCase.name} must NOT show slot_1 as empty`);
      assert.equal(abnSlot1.inspection.status, abnCase.expected);

      if (abnCase.expected === 'RECOVERY_REQUIRED') {
        const rec = recoverSaveSlotFromBackup('slot_1', Date.now());
        assert.equal(rec.ok, true);
        assert.equal(inspectSaveSlot('slot_1', Date.now()).status, 'VALID');
      }
    }

    // E) Migration failure injections (primary fail, primary readback mismatch, backup fail, index fail, interrupted crash)
    const s1Keys = getSlotStorageKeys('slot_1');
    for (const failOpts of [
      { label: 'primary write fail', failOnKeys: new Set([s1Keys.primary]) },
      { label: 'primary readback mismatch', corruptReadbackOnKeys: new Set([s1Keys.primary]) },
      { label: 'backup write fail', failOnKeys: new Set([s1Keys.backup]) },
      { label: 'index write fail', failOnKeys: new Set([SAVE_SLOTS_INDEX_KEY]) },
    ]) {
      const failMock = createMockLocalStorage(failOpts);
      failMock.store.set(SAVE_STORAGE_KEY, legacyCipher);
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        writable: true,
        value: failMock.storage,
      });

      const failRes = initializeSaveSlotSystem(Date.now());
      assert.equal(failRes.ok, false, `Expected failure for ${failOpts.label}`);
      assert.equal(failRes.legacyMigrationStatus, 'failed');
      // Legacy save untouched & partial slot_1 writes rolled back
      assert.equal(failMock.store.get(SAVE_STORAGE_KEY), legacyCipher);
      assert.equal(failMock.store.get(s1Keys.primary), undefined);
      assert.equal(failMock.store.get(s1Keys.backup), undefined);
      assert.equal(failMock.store.get(LEGACY_MIGRATION_TX_KEY), undefined);
    }

    // F) Interrupted migration crash recovery (partial slot_1 rolled back cleanly and re-migrated)
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: mockCtx.storage,
    });
    mockCtx.store.clear();
    mockCtx.store.set(SAVE_STORAGE_KEY, legacyCipher);
    mockCtx.store.set(s1Keys.primary, 'PARTIAL_BROKEN');
    mockCtx.store.set(
      LEGACY_MIGRATION_TX_KEY,
      JSON.stringify({
        txId: 'mig_crash_1',
        phase: 'SLOT1_PRIMARY_WRITTEN',
        startedAt: Date.now() - 2000,
        targetSlotId: 'slot_1',
        targetSaveId: legacy.saveId,
        sourceKind: 'valid_primary',
        hadPreExistingSlot1: false,
      })
    );
    const crashRecover = initializeSaveSlotSystem(Date.now());
    assert.equal(crashRecover.ok, true);
    assert.equal(crashRecover.legacyMigrationStatus, 'completed_migrated');
    assert.equal(mockCtx.store.get(LEGACY_MIGRATION_TX_KEY), undefined);
    assert.equal(inspectSaveSlot('slot_1', Date.now()).state?.saveId, legacy.saveId);
  });

  it('5.5 Per-slot backup/recovery & sandbox isolation: Slot 1 backup cannot recover Slot 2, sandbox rejects cross-slot/saveId', () => {
    initializeSaveSlotSystem(Date.now());
    const c1 = createNewSaveInSlot('slot_1', {  playerName: '备份甲', now: Date.now() });
    const c2 = createNewSaveInSlot('slot_2', {  playerName: '备份乙', now: Date.now() });
    assert.ok(c1.ok && c2.ok);

    const s1 = structuredClone(c1.state);
    s1.copper = 5555;
    assert.equal(trySaveGameToSlot('slot_1', s1, { now: Date.now() }).ok, true);
    const s2 = structuredClone(c2.state);
    s2.copper = 6666;
    assert.equal(trySaveGameToSlot('slot_2', s2, { now: Date.now() }).ok, true);

    // Corrupt Slot 2 primary AND Slot 2 backup; Slot 1 backup is valid
    const k2 = getSlotStorageKeys('slot_2');
    mockCtx.store.set(k2.primary, 'CORRUPTED_SLOT_2_PRIMARY');
    mockCtx.store.set(k2.backup, 'CORRUPTED_SLOT_2_BACKUP');

    const rec2 = recoverSaveSlotFromBackup('slot_2', Date.now());
    assert.equal(rec2.ok, false, 'Slot 2 must NEVER borrow Slot 1 backup to recover');
    assert.equal(inspectSaveSlot('slot_2', Date.now()).status, 'CORRUPTED');
    assert.equal(inspectSaveSlot('slot_1', Date.now()).status, 'VALID');

    // Now make Slot 2 backup valid again, corrupt Slot 2 primary, verify Slot 2 recovers only Slot 2 without touching Slot 1
    mockCtx.store.set(k2.backup, encryptSavePayload(serializeGameStateToJson(s2)));
    const rec2Ok = recoverSaveSlotFromBackup('slot_2', Date.now());
    assert.equal(rec2Ok.ok, true);
    if (rec2Ok.ok) {
      assert.equal(rec2Ok.state.saveId, s2.saveId);
      assert.equal(rec2Ok.state.copper, 6666);
    }

    // Per-slot sandbox isolation: saveSlotSandboxBackup('slot_1', s1) cannot restore on slot_2 or wrong saveId
    assert.equal(saveSlotSandboxBackup('slot_1', s1).ok, true);
    assert.equal(hasSlotSandboxBackup('slot_1', s1.saveId), true);
    assert.equal(hasSlotSandboxBackup('slot_2', s1.saveId), false);
    assert.equal(restoreSlotSandboxBackup('slot_2', s1.saveId), null);
    assert.equal(restoreSlotSandboxBackup('slot_1', s2.saveId), null);

    // Cross-slot envelope tampering (putting slot_1 envelope into slot_2 key) must also be rejected!
    const env1 = mockCtx.store.get(getSlotStorageKeys('slot_1').devSandboxBackup)!;
    mockCtx.store.set(getSlotStorageKeys('slot_2').devSandboxBackup, env1);
    assert.equal(restoreSlotSandboxBackup('slot_2', s1.saveId), null);
    assert.equal(hasSlotSandboxBackup('slot_2', s1.saveId), false);

    // Valid slot_1 sandbox restore succeeds & clears only slot_1 sandbox key
    const restored1 = restoreSlotSandboxBackup('slot_1', s1.saveId);
    assert.ok(restored1);
    assert.equal(restored1.saveId, s1.saveId);
    clearSlotSandboxBackup('slot_2');
  });

  it('5.6 Empty slot creation failures, protected slot reset & interrupted reset recovery, and slot-bound encrypted import', () => {
    initializeSaveSlotSystem(Date.now());
    const c1 = createNewSaveInSlot('slot_1', {  playerName: '守护者一', now: Date.now() });
    assert.ok(c1.ok);
    const slot1PrimaryBefore = mockCtx.store.get(getSlotStorageKeys('slot_1').primary);

    // Empty slot creation failure injections on slot_4 must roll back completely without polluting slot_1 or leaving half-created save
    const k4 = getSlotStorageKeys('slot_4');
    for (const failOpts of [
      { label: 'slot4 primary fail', failOnKeys: new Set([k4.primary]) },
      { label: 'slot4 primary readback corrupt', corruptReadbackOnKeys: new Set([k4.primary]) },
      { label: 'slot4 backup fail', failOnKeys: new Set([k4.backup]) },
      { label: 'slot4 index fail', failOnKeys: new Set([SAVE_SLOTS_INDEX_KEY]) },
    ]) {
      const m = createMockLocalStorage(failOpts);
      m.store.set(getSlotStorageKeys('slot_1').primary, slot1PrimaryBefore!);
      m.store.set(SAVE_SLOTS_INDEX_KEY, mockCtx.store.get(SAVE_SLOTS_INDEX_KEY)!);
      Object.defineProperty(globalThis, 'localStorage', {
        configurable: true,
        writable: true,
        value: m.storage,
      });

      const createFail = createNewSaveInSlot('slot_4', {  playerName: '失败测试', now: Date.now() });
      assert.equal(createFail.ok, false, `Expected rollback for ${failOpts.label}`);
      assert.equal(m.store.get(k4.primary), undefined);
      assert.equal(m.store.get(k4.backup), undefined);
      assert.equal(m.store.get(k4.resetTx), undefined);
      assert.equal(inspectSaveSlot('slot_4', Date.now()).status, 'MISSING', `Slot 4 must remain empty after ${failOpts.label}`);
      assert.equal(m.store.get(getSlotStorageKeys('slot_1').primary), slot1PrimaryBefore);
    }

    // Restore normal storage and test slot-2 reset + interrupted tx recovery + slot-bound import
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: mockCtx.storage,
    });
    const c2 = createNewSaveInSlot('slot_2', {  playerName: '二号原档', now: Date.now() });
    assert.ok(c2.ok);
    const s2 = structuredClone(c2.state);
    s2.copper = 8888;
    assert.equal(trySaveGameToSlot('slot_2', s2, { now: Date.now() }).ok, true);

    // Cannot createNewSaveInSlot on already occupied slot_2
    assert.equal(createNewSaveInSlot('slot_2', {  playerName: '强建', now: Date.now() }).ok, false);

    // Reset slot_2 cleanly -> slot_1 stays untouched
    const reset2 = performProtectedSlotResetTransaction('slot_2', {
      newPlayerName: '二号重生',
      mode: 'normal_reset',
      now: Date.now(),
    });
    assert.equal(reset2.ok, true);
    assert.equal(loadSaveSlot('slot_2', Date.now()).ok && (loadSaveSlot('slot_2', Date.now()) as { ok: true; state: GameState }).state.playerName, '二号重生');
    assert.equal(mockCtx.store.get(getSlotStorageKeys('slot_1').primary), slot1PrimaryBefore);

    // Interrupted reset tx on slot_3 -> startup detects RECOVERY_REQUIRED and recovers slot_3 without affecting slot_1 or slot_2
    const c3 = createNewSaveInSlot('slot_3', {  playerName: '三号中断前', now: Date.now() });
    assert.ok(c3.ok);
    const k3 = getSlotStorageKeys('slot_3');
    const c3Raw = mockCtx.store.get(k3.primary)!;
    mockCtx.store.delete(k3.primary);
    mockCtx.store.delete(k3.backup);
    mockCtx.store.set(k3.preRecovery, c3Raw);
    mockCtx.store.set(
      k3.resetTx,
      JSON.stringify({
        txId: 'slot3_crash_tx',
        mode: 'normal_reset',
        phase: 'SNAPSHOT_READY',
        startedAt: Date.now() - 1000,
        targetSaveId: 'save_new_pending',
        slotId: 'slot_3',
        hadPrevPrimary: true,
        hadPrevBackup: true,
        prevPrimaryWasValid: true,
      })
    );
    assert.equal(inspectSaveSlot('slot_3', Date.now()).status, 'RECOVERY_REQUIRED');
    const rec3 = recoverSaveSlotFromBackup('slot_3', Date.now());
    assert.equal(rec3.ok, true);
    assert.equal(inspectSaveSlot('slot_3', Date.now()).status, 'VALID');
    assert.equal(loadSaveSlot('slot_3', Date.now()).ok && (loadSaveSlot('slot_3', Date.now()) as { ok: true; state: GameState }).state.playerName, '三号中断前');

    // Import encrypted save from slot_1 into slot_2: requires confirmOverwrite, assigns distinct saveId, preserves slot_1
    const tokenFromSlot1 = exportEncryptedSave(c1.state, Date.now());
    const impUnconfirmed = importEncryptedSaveIntoSlot('slot_2', tokenFromSlot1, {
      confirmOverwrite: false,
      now: Date.now(),
    });
    assert.equal(impUnconfirmed.ok, false);

    const impConfirmed = importEncryptedSaveIntoSlot('slot_2', tokenFromSlot1, {
      confirmOverwrite: true,
      now: Date.now(),
    });
    assert.equal(impConfirmed.ok, true);
    if (impConfirmed.ok) {
      assert.equal(impConfirmed.reassignedSaveId, true, 'Cross-slot import must assign distinct saveId');
      assert.notEqual(impConfirmed.state.saveId, c1.state.saveId);
      assert.equal(impConfirmed.state.playerName, '守护者一');
    }

    // Corrupted import into slot_2 fails safely and preserves slot_2's prior valid save
    const impBad = importEncryptedSaveIntoSlot('slot_2', `${SAVE_CIPHER_PREFIX}BAD_TOKEN`, {
      confirmOverwrite: true,
      now: Date.now(),
    });
    assert.equal(impBad.ok, false);
    assert.equal(inspectSaveSlot('slot_2', Date.now()).status, 'VALID');
  });

  it('5.7 UI SSR & diagnostics audit: TitleScreen 6-slot rendering, abnormal lock, ProgressionViews slot binding', () => {
    const legacy = createInitialGameState('旧档主宰', { now: Date.now() });
    legacy.realmIndex = 10;
    trySaveGameToStorage(legacy, { now: Date.now() });
    const initRes = initializeSaveSlotSystem(Date.now());

    // Corrupt slot_3 raw to ensure abnormal slot never renders as 空槽位
    mockCtx.store.set(getSlotStorageKeys('slot_3').primary, '{"corrupted":');
    const slots = listSaveSlots(Date.now());

    const htmlTitle = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        slots,
        selectedSlotId: 'slot_1',
        migrationNotice: {
          status: initRes.legacyMigrationStatus,
          migratedFromLegacy: initRes.migratedFromLegacy,
          error: initRes.migrationError,
        },
        onContinueSlot: () => {},
        onCreateNewSlot: () => {},
        onResetSlot: () => {},
        onRecoverSlotBackup: () => ({ ok: true, message: 'ok' }),
        onOverwriteCorruptedSlot: () => {},
      })
    );
    assert.equal(htmlTitle.includes('存档 1'), true);
    assert.equal(htmlTitle.includes('存档 6'), true);
    assert.equal(htmlTitle.includes('旧档主宰'), true);
    assert.equal(htmlTitle.includes('继续修行'), true);
    assert.equal(htmlTitle.includes('空槽位'), true);
    assert.equal(htmlTitle.includes('异常锁定'), true);
    assert.equal(htmlTitle.includes('删除存档'), false, 'No permanent delete button allowed');

    // Abnormal slot_3 selected view blocks Continue and exposes recovery/export panel
    const htmlAbnormalSelected = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        slots,
        selectedSlotId: 'slot_3',
        onContinueSlot: () => {},
        onCreateNewSlot: () => {},
        onResetSlot: () => {},
        onRecoverSlotBackup: () => ({ ok: true, message: 'ok' }),
        onOverwriteCorruptedSlot: () => {},
      })
    );
    assert.equal(htmlAbnormalSelected.includes('检测到本地存档异常，已自动锁定防止覆盖'), true);
    assert.equal(htmlAbnormalSelected.includes('继续修行'), false);

    // ProgressionViews settings shows active slot binding & Diagnostics shows slotId without leaking other slots
    const htmlSettings = renderToStaticMarkup(
      React.createElement(ProgressionViews, {
        tab: 'settings',
        state: legacy,
        activeSlotId: 'slot_2',
        onToggleTechnique: () => {},
        onUpgradeTechnique: () => {},
        onAcceptQuest: () => {},
        onClaimQuest: () => {},
        onGoToQuest: () => {},
        onJoinSect: () => {},
        onDoSectTask: () => {},
        onBuySectItem: () => {},
        onSelectPet: () => {},
        onUpdateSettings: () => {},
        onToggleModPack: () => {},
        onRedeemCdk: () => ({ ok: true, message: 'ok' }),
        onManualSave: () => ({ ok: true, message: 'ok' }),
        onImportJson: () => ({ ok: true, message: 'ok' }),
        onSimulateOfflineDemo: () => {},
        onResetSave: () => {},
      })
    );
    assert.equal(htmlSettings.includes('存档槽位 2'), true);
    assert.equal(htmlSettings.includes('导出存档槽位 2存档'), true);
    assert.equal(htmlSettings.includes('重置存档槽位 2并重开'), true);

    const audit = runSaveIntegrityAudit(legacy, 'slot_2');
    const idItem = audit.find((x) => x.id === 'save_id')!;
    assert.equal(idItem.detail.includes('slot_2'), true);
  });

  it('5.8 M1-P2-02: LEGACY_MIGRATION_TX_KEY removeItem failure & same-session slot_1 reset cannot overwrite reset save', () => {
    const legacy = createInitialGameState('老档原主', { now: Date.now() - 3600_000 });
    legacy.copper = 777;
    const legacyCipher = encryptSavePayload(serializeGameStateToJson(legacy));

    // A) Normal migration cleans LEGACY_MIGRATION_TX_KEY completely
    mockCtx.store.set(SAVE_STORAGE_KEY, legacyCipher);
    const cleanInit = initializeSaveSlotSystem(Date.now());
    assert.equal(cleanInit.ok, true);
    assert.equal(mockCtx.store.get(LEGACY_MIGRATION_TX_KEY), undefined);

    // B) Inject removeItem failure specifically on LEGACY_MIGRATION_TX_KEY during migration commit
    const failRemoveCtx = createMockLocalStorage({
      failRemoveOnKeys: new Set([LEGACY_MIGRATION_TX_KEY]),
    });
    failRemoveCtx.store.set(SAVE_STORAGE_KEY, legacyCipher);
    failRemoveCtx.store.set(SAVE_BACKUP_STORAGE_KEY, legacyCipher);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: failRemoveCtx.storage,
    });

    const migRes = initializeSaveSlotSystem(Date.now());
    assert.equal(migRes.ok, true);
    assert.equal(migRes.legacyMigrationStatus, 'completed_migrated');
    // Stale tx key still exists because removeItem threw
    assert.notEqual(failRemoveCtx.store.get(LEGACY_MIGRATION_TX_KEY), undefined);

    // C) Repeated init while stale tx key cannot be removed does not re-migrate or fail
    const reinitWhileStale = initializeSaveSlotSystem(Date.now());
    assert.equal(reinitWhileStale.ok, true);
    assert.equal(reinitWhileStale.migratedFromLegacy, false);
    assert.equal(inspectSaveSlot('slot_1', Date.now()).state?.saveId, legacy.saveId);

    // Populate slot_2 & slot_3 to verify full cross-slot invariance
    const c2 = createNewSaveInSlot('slot_2', {  playerName: '二号道友', now: Date.now() });
    const c3 = createNewSaveInSlot('slot_3', {  playerName: '三号道友', now: Date.now() });
    assert.ok(c2.ok && c3.ok);
    const s2Before = failRemoveCtx.store.get(getSlotStorageKeys('slot_2').primary);
    const s3Before = failRemoveCtx.store.get(getSlotStorageKeys('slot_3').primary);

    // D) User resets slot_1 in the same session (creating brand new saveId) while stale tx key still exists
    const resetRes = performProtectedSlotResetTransaction('slot_1', {
      newPlayerName: '重置新生角色',
      mode: 'normal_reset',
      now: Date.now(),
    });
    assert.equal(resetRes.ok, true);
    assert.notEqual(resetRes.state.saveId, legacy.saveId);
    const newSave = structuredClone(resetRes.state);
    newSave.copper = 12345;
    assert.equal(trySaveGameToSlot('slot_1', newSave, { now: Date.now() }).ok, true);
    const slot1NewPrimaryRaw = failRemoveCtx.store.get(getSlotStorageKeys('slot_1').primary);

    // Stale tx key with old legacy.saveId is still present!
    assert.notEqual(failRemoveCtx.store.get(LEGACY_MIGRATION_TX_KEY), undefined);

    // E) Simulate page reload / re-initialization: new slot_1 MUST remain intact and NEVER be rolled back or overwritten by old save
    for (let i = 0; i < 3; i += 1) {
      const afterReload = initializeSaveSlotSystem(Date.now());
      assert.equal(afterReload.ok, true);
      assert.equal(afterReload.migratedFromLegacy, false);
      const s1Loaded = loadSaveSlot('slot_1', Date.now());
      assert.ok(s1Loaded.ok);
      assert.equal(s1Loaded.state.saveId, newSave.saveId);
      assert.equal(s1Loaded.state.playerName, '重置新生角色');
      assert.equal(s1Loaded.state.copper, 12345);
      assert.equal(failRemoveCtx.store.get(getSlotStorageKeys('slot_1').primary), slot1NewPrimaryRaw);
      assert.equal(failRemoveCtx.store.get(SAVE_STORAGE_KEY), legacyCipher);
      assert.equal(failRemoveCtx.store.get(getSlotStorageKeys('slot_2').primary), s2Before);
      assert.equal(failRemoveCtx.store.get(getSlotStorageKeys('slot_3').primary), s3Before);
      assert.equal(inspectSaveSlot('slot_4', Date.now()).status, 'MISSING');
    }

    // F) Even if SAVE_SLOTS_INDEX_KEY is ALSO corrupted/deleted while mismatched stale tx key remains, NEVER wipe slot_1's new valid save!
    failRemoveCtx.store.delete(SAVE_SLOTS_INDEX_KEY);
    const afterIndexLoss = initializeSaveSlotSystem(Date.now());
    assert.equal(afterIndexLoss.ok, true);
    const s1AfterIndexLoss = loadSaveSlot('slot_1', Date.now());
    assert.ok(s1AfterIndexLoss.ok);
    assert.equal(s1AfterIndexLoss.state.saveId, newSave.saveId);
    assert.equal(s1AfterIndexLoss.state.playerName, '重置新生角色');
    assert.equal(s1AfterIndexLoss.state.copper, 12345);
    assert.equal(failRemoveCtx.store.get(SAVE_STORAGE_KEY), legacyCipher);
  });
});
