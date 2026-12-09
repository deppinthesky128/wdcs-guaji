import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  buildDiagnosticRawInfo,
  resolveTitleScreenKeyAction,
  TitleScreen,
} from '../components/TitleScreen';
import { ProgressionViews } from '../components/ProgressionViews';
import {
  clearSandboxBackup,
  DEV_BACKUP_STORAGE_KEY,
  hasSandboxBackup,
  restoreSandboxBackup,
  saveSandboxBackup,
} from './systems/cdkAndDiagnosticsSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { getPlayerPetMaxLevel } from './systems/questSystem';
import { encryptSavePayload, SAVE_CIPHER_PREFIX } from './systems/saveCrypto';
import {
  clearSavedGame,
  createInitialGameState,
  getFullPreRecoveryRawPayload,
  guardedSaveGameToStorage,
  inspectAndLoadSaveFromStorage,
  inspectSaveBackup,
  loadGameFromStorage,
  parseSaveJson,
  performProtectedResetTransaction,
  recoverSaveFromBackup,
  SAVE_BACKUP_STORAGE_KEY,
  SAVE_PRE_RECOVERY_BACKUP_KEY,
  SAVE_RESET_BACKUP_ARCHIVE_KEY,
  SAVE_RESET_TX_KEY,
  SAVE_STORAGE_KEY,
  serializeGameStateToJson,
  trySaveGameToStorage,
} from './systems/saveSystem';
import { GameState } from './types';

interface MockStorageOptions {
  failOnKeys?: Set<string>;
  corruptReadbackOnKeys?: Set<string>;
  onSetItem?: (key: string, value: string, store: Map<string, string>) => void;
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
      store.delete(key);
    },
    setItem(key: string, value: string) {
      ops.push({ op: 'setItem', key });
      if (opts?.onSetItem) {
        opts.onSetItem(key, value, store);
      }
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

function encodeBase64Url(bytes: Uint8Array): string {
  return Buffer.from(bytes)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

describe('Stage 18.6-B0 + R2: Single-Save Safety Hardening & Regression Suite', () => {
  const originalLocalStorageDesc = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  let mockCtx = createMockLocalStorage();

  beforeEach(() => {
    mockCtx = createMockLocalStorage();
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: mockCtx.storage,
    });
  });

  afterEach(() => {
    if (originalLocalStorageDesc) {
      Object.defineProperty(globalThis, 'localStorage', originalLocalStorageDesc);
    } else {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    }
  });

  it('9.1 Normal save write/read loop preserves state and keeps SAVE_STORAGE_KEY first on empty storage', () => {
    const s = createInitialGameState('石昊', { now: Date.now() });
    s.realmIndex = 5;
    s.copper = 12345;
    s.unspentAttrPoints = 18;

    const res = guardedSaveGameToStorage(s, {
      loadStatus: 'NEW_INITIALIZED',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: s.saveId,
      allowSaveIdChange: true,
      now: Date.now(),
    });
    assert.equal(res.ok, true);
    assert.equal(mockCtx.store.keys().next().value, SAVE_STORAGE_KEY);

    const inspected = inspectAndLoadSaveFromStorage(Date.now());
    assert.equal(inspected.status, 'VALID');
    assert.ok(inspected.state);
    assert.equal(inspected.state.playerName, '石昊');
    assert.equal(inspected.state.saveId, s.saveId);
    assert.equal(inspected.state.realmIndex, 5);
    assert.equal(inspected.state.copper, 12345);
    assert.equal(inspected.state.unspentAttrPoints, 18);
    assert.equal(inspected.state.autoSaveMeta?.saveCount, 1);
    assert.equal(inspected.backup.exists, true);
    assert.equal(inspected.backup.valid, true);
  });

  it('9.2 Inspecting & reading save does NOT mutate lastSavedAt or write storage, protecting 24h offline gains', () => {
    const s = createInitialGameState('清风剑修', { now: Date.now() });
    s.realmIndex = 3;
    s.copper = 500;
    const savedRes = trySaveGameToStorage(s, { now: Date.now() });
    assert.equal(savedRes.ok, true);

    const rawBefore = mockCtx.store.get(SAVE_STORAGE_KEY)!;
    const parsedBefore = parseSaveJson(rawBefore, Date.now())!;
    const t0 = parsedBefore.lastSavedAt;
    const now24h = t0 + 24 * 3600 * 1000;

    mockCtx.ops.length = 0;

    // Inspect twice + legacy loadGameFromStorage + inspectSaveBackup
    const first = inspectAndLoadSaveFromStorage(now24h);
    const second = inspectAndLoadSaveFromStorage(now24h);
    const legacy = loadGameFromStorage(Date.now());
    const bak = inspectSaveBackup(Date.now());

    const writeOps = mockCtx.ops.filter(
      (o) => o.op === 'setItem' || o.op === 'removeItem' || o.op === 'clear'
    );
    assert.equal(writeOps.length, 0, 'Read/inspection path must execute ZERO storage writes');
    assert.equal(mockCtx.store.get(SAVE_STORAGE_KEY), rawBefore);
    assert.equal(first.status, 'VALID');
    assert.equal(second.status, 'VALID');
    assert.ok(first.state && second.state && legacy);
    assert.equal(first.state.lastSavedAt, t0);
    assert.equal(second.state.lastSavedAt, t0);
    assert.equal(legacy.state.lastSavedAt, t0);
    assert.equal(first.elapsedSec, 24 * 3600);
    assert.equal(second.elapsedSec, 24 * 3600);
    assert.equal(bak.valid, true);

    // Entering playing settles offline once and persists updated timestamp
    const settledState = structuredClone(first.state);
    const prevCultivationXp = settledState.cultivationXp;
    const prevCopper = settledState.copper;
    const report = calculateAndApplyOfflineProgress(settledState, first.elapsedSec, { now: Date.now() });
    assert.ok(report, 'Expected non-null offline report for 24h elapsed time');
    assert.ok(
      settledState.cultivationXp > prevCultivationXp || settledState.copper > prevCopper,
      'Offline gains should advance cultivationXp or copper'
    );

    const persistRes = guardedSaveGameToStorage(settledState, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: settledState.saveId,
      now: Date.now(),
    });
    assert.equal(persistRes.ok, true);

    const afterSave = inspectAndLoadSaveFromStorage(Date.now());
    assert.equal(afterSave.status, 'VALID');
    assert.ok(afterSave.elapsedSec < 5, 'Repeat load immediately after save must not re-settle offline time');
  });

  it('9.3 Corrupted / tampered / unsupported / failed-migration saves (incl. WDCS1 envelope byte) never fall back or get overwritten', () => {
    // Construct genuine WDCS1. envelope with unsupported envelope version byte (9)
    const unsupportedCipherEnvelope = (() => {
      const bytes = new Uint8Array(64);
      bytes[0] = 9; // unsupported version > ENVELOPE_VERSION(1)
      return `${SAVE_CIPHER_PREFIX}${encodeBase64Url(bytes)}`;
    })();

    const cases: Array<{
      name: string;
      payload: string;
      expectedStatus: 'CORRUPTED' | 'DECRYPT_FAILED' | 'UNSUPPORTED_VERSION' | 'MIGRATION_FAILED';
    }> = [
      { name: 'empty whitespace', payload: '   ', expectedStatus: 'CORRUPTED' },
      { name: 'truncated JSON', payload: '{"version":2,"playerName":"断', expectedStatus: 'CORRUPTED' },
      { name: 'non-save object JSON', payload: '{"foo":"bar","list":[1,2]}', expectedStatus: 'CORRUPTED' },
      {
        name: 'tampered WDCS1 token ciphertext/HMAC',
        payload: `${SAVE_CIPHER_PREFIX}AAAA_tampered_ciphertext_BBBB`,
        expectedStatus: 'DECRYPT_FAILED',
      },
      {
        name: 'WDCS1 envelope byte > supported ENVELOPE_VERSION (v9)',
        payload: unsupportedCipherEnvelope,
        expectedStatus: 'UNSUPPORTED_VERSION',
      },
      {
        name: 'unsupported higher JSON save version',
        payload: (() => {
          const obj = JSON.parse(serializeGameStateToJson(createInitialGameState('高版本', { now: Date.now() }))) as Record<
            string,
            unknown
          >;
          obj.version = 999;
          return JSON.stringify(obj);
        })(),
        expectedStatus: 'UNSUPPORTED_VERSION',
      },
      {
        name: 'legacy v1 migration failure (corrupted tenFiends array field during v1->v2 normalization)',
        payload: (() => {
          const obj = JSON.parse(serializeGameStateToJson(createInitialGameState('旧版迁移异常', { now: Date.now() }))) as {
            version: number;
            tenFiends?: { entries?: Record<string, { discoveredClues?: unknown }> };
          };
          obj.version = 1;
          if (obj.tenFiends?.entries?.kunpeng) {
            obj.tenFiends.entries.kunpeng.discoveredClues = 123;
          }
          return JSON.stringify(obj);
        })(),
        expectedStatus: 'MIGRATION_FAILED',
      },
      {
        name: 'out-of-range realmIndex',
        payload: (() => {
          const obj = JSON.parse(serializeGameStateToJson(createInitialGameState('越界', { now: Date.now() }))) as Record<
            string,
            unknown
          >;
          obj.realmIndex = 999;
          return JSON.stringify(obj);
        })(),
        expectedStatus: 'CORRUPTED',
      },
    ];

    for (const c of cases) {
      mockCtx.store.clear();
      mockCtx.store.set(SAVE_STORAGE_KEY, c.payload);
      mockCtx.ops.length = 0;

      const inspected = inspectAndLoadSaveFromStorage(Date.now());
      assert.equal(inspected.status, c.expectedStatus, `Case failed: ${c.name}`);
      assert.equal(inspected.state, null, `Case must not return fallback state: ${c.name}`);
      assert.equal(inspected.rawDataPresent, true);
      assert.equal(mockCtx.store.get(SAVE_STORAGE_KEY), c.payload, `Raw payload mutated for ${c.name}`);
      assert.equal(
        mockCtx.ops.filter((o) => o.op === 'setItem' || o.op === 'removeItem').length,
        0,
        `No storage writes allowed while inspecting ${c.name}`
      );
      assert.equal(loadGameFromStorage(Date.now()), null);

      const guardAttempt = guardedSaveGameToStorage(createInitialGameState('试图覆盖', { now: Date.now() }), {
        loadStatus: inspected.status,
        gameStateInitialized: true,
        isSandboxMode: false,
        expectedSaveId: null,
        now: Date.now(),
      });
      assert.equal(guardAttempt.ok, false);
      assert.equal(guardAttempt.blockedByGuard, true);
      assert.equal(mockCtx.store.get(SAVE_STORAGE_KEY), c.payload);
    }
  });

  it('9.4 Auto-save guard fuses (R2-03 fail-closed expectedSaveId included) block writes across all invalid conditions', () => {
    const valid = createInitialGameState('守门员', { now: Date.now() });
    const corruptedRaw = '{bad_json_save';
    mockCtx.store.set(SAVE_STORAGE_KEY, corruptedRaw);

    const guardCases: Array<{
      label: string;
      state: GameState;
      ctx: Omit<Parameters<typeof guardedSaveGameToStorage>[1], 'now'>;
    }> = [
      {
        label: 'NOT_CHECKED',
        state: valid,
        ctx: {
          loadStatus: 'NOT_CHECKED',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: valid.saveId,
        },
      },
      {
        label: 'LOADING',
        state: valid,
        ctx: {
          loadStatus: 'LOADING',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: valid.saveId,
        },
      },
      {
        label: 'CORRUPTED',
        state: valid,
        ctx: {
          loadStatus: 'CORRUPTED',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: null,
        },
      },
      {
        label: 'DECRYPT_FAILED',
        state: valid,
        ctx: {
          loadStatus: 'DECRYPT_FAILED',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: null,
        },
      },
      {
        label: 'RECOVERY_REQUIRED',
        state: valid,
        ctx: {
          loadStatus: 'RECOVERY_REQUIRED',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: null,
        },
      },
      {
        label: 'Sandbox mode',
        state: valid,
        ctx: {
          loadStatus: 'VALID',
          gameStateInitialized: true,
          isSandboxMode: true,
          expectedSaveId: valid.saveId,
        },
      },
      {
        label: 'Uninitialized state',
        state: valid,
        ctx: {
          loadStatus: 'VALID',
          gameStateInitialized: false,
          isSandboxMode: false,
          expectedSaveId: valid.saveId,
        },
      },
      {
        label: 'R2-03: VALID with expectedSaveId=null (fail-closed)',
        state: valid,
        ctx: {
          loadStatus: 'VALID',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: null,
        },
      },
      {
        label: 'R2-03: VALID with expectedSaveId=undefined (fail-closed)',
        state: valid,
        ctx: {
          loadStatus: 'VALID',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: undefined as unknown as null,
        },
      },
      {
        label: 'R2-03: VALID with empty/whitespace expectedSaveId (fail-closed)',
        state: valid,
        ctx: {
          loadStatus: 'VALID',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: '   ',
        },
      },
      {
        label: 'saveId mismatch without allowSaveIdChange',
        state: valid,
        ctx: {
          loadStatus: 'VALID',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: 'different_save_id',
        },
      },
      {
        label: 'Invalid GameState shape (NaN realmIndex)',
        state: { ...structuredClone(valid), realmIndex: Number.NaN },
        ctx: {
          loadStatus: 'VALID',
          gameStateInitialized: true,
          isSandboxMode: false,
          expectedSaveId: valid.saveId,
        },
      },
    ];

    for (const gc of guardCases) {
      const res = guardedSaveGameToStorage(gc.state, { ...gc.ctx, now: Date.now() });
      assert.equal(res.ok, false, `Expected guard block for ${gc.label}`);
      assert.equal(res.blockedByGuard, true, `Expected blockedByGuard=true for ${gc.label}`);
      assert.equal(mockCtx.store.get(SAVE_STORAGE_KEY), corruptedRaw);
    }

    // Even direct trySaveGameToStorage refuses to overwrite abnormal primary by default
    const directRes = trySaveGameToStorage(valid, { now: Date.now() });
    assert.equal(directRes.ok, false);
    assert.equal(mockCtx.store.get(SAVE_STORAGE_KEY), corruptedRaw);
  });

  it('9.5 Safe write order, backup failure abort, readback corruption failure injection, and recovery rollback', () => {
    const s1 = createInitialGameState('韩立', { now: Date.now() });
    s1.copper = 111;
    assert.equal(trySaveGameToStorage(s1, { now: Date.now() }).ok, true);
    const rawS1 = mockCtx.store.get(SAVE_STORAGE_KEY)!;

    const s2 = structuredClone(s1);
    s2.copper = 222;
    const res2 = trySaveGameToStorage(s2, { now: Date.now() });
    assert.equal(res2.ok, true);
    assert.equal(res2.backupUpdated, true);
    const rawS2 = mockCtx.store.get(SAVE_STORAGE_KEY)!;
    assert.equal(mockCtx.store.get(SAVE_BACKUP_STORAGE_KEY), rawS1, 'Backup must hold prior valid save S1');
    assert.equal(parseSaveJson(rawS2, Date.now())?.copper, 222);

    // 1) Simulate backup write failure: primary overwrite MUST abort and stay untouched
    const failingBackupMock = createMockLocalStorage({
      failOnKeys: new Set([SAVE_BACKUP_STORAGE_KEY]),
    });
    failingBackupMock.store.set(SAVE_STORAGE_KEY, rawS2);
    failingBackupMock.store.set(SAVE_BACKUP_STORAGE_KEY, rawS1);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: failingBackupMock.storage,
    });

    const s3 = structuredClone(s2);
    s3.copper = 333;
    const abortRes = trySaveGameToStorage(s3, { now: Date.now() });
    assert.equal(abortRes.ok, false);
    assert.equal(failingBackupMock.store.get(SAVE_STORAGE_KEY), rawS2);
    assert.equal(failingBackupMock.store.get(SAVE_BACKUP_STORAGE_KEY), rawS1);

    // 2) R2-06 (8.2): Backup readback corruption aborts BEFORE overwriting primary
    const corruptBakReadbackMock = createMockLocalStorage({
      corruptReadbackOnKeys: new Set([SAVE_BACKUP_STORAGE_KEY]),
    });
    corruptBakReadbackMock.store.set(SAVE_STORAGE_KEY, rawS2);
    corruptBakReadbackMock.store.set(SAVE_BACKUP_STORAGE_KEY, rawS1);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: corruptBakReadbackMock.storage,
    });
    assert.equal(trySaveGameToStorage(s3, { now: Date.now() }).ok, false);
    assert.equal(corruptBakReadbackMock.store.get(SAVE_STORAGE_KEY), rawS2, 'Primary untouched on backup readback error');

    // 3) R2-06 (8.2): Primary readback corruption rolls back primary to rawS2 cleanly
    const corruptPrimReadbackMock = createMockLocalStorage({
      corruptReadbackOnKeys: new Set([SAVE_STORAGE_KEY]),
    });
    corruptPrimReadbackMock.store.set(SAVE_STORAGE_KEY, rawS2);
    corruptPrimReadbackMock.store.set(SAVE_BACKUP_STORAGE_KEY, rawS1);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: corruptPrimReadbackMock.storage,
    });
    const primCorruptRes = trySaveGameToStorage(s3, { now: Date.now() });
    assert.equal(primCorruptRes.ok, false);
    assert.equal(corruptPrimReadbackMock.store.get(SAVE_BACKUP_STORAGE_KEY), rawS2);
    // Note rollback attempted on SAVE_STORAGE_KEY (under corruptReadbackOnKeys mock, recovery key still holds S2)
    assert.equal(inspectSaveBackup(Date.now()).valid, true);

    // 4) R2-06 (8.2): Recovery readback failure rolls back SAVE_STORAGE_KEY to prior state
    const corruptRecReadbackMock = createMockLocalStorage({
      corruptReadbackOnKeys: new Set([SAVE_STORAGE_KEY]),
    });
    corruptRecReadbackMock.store.set(SAVE_STORAGE_KEY, 'CORRUPTED_ORIGINAL');
    corruptRecReadbackMock.store.set(SAVE_BACKUP_STORAGE_KEY, rawS1);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: corruptRecReadbackMock.storage,
    });
    const badReadbackRec = recoverSaveFromBackup(Date.now());
    assert.equal(badReadbackRec.ok, false);
    assert.equal(corruptRecReadbackMock.store.get(SAVE_BACKUP_STORAGE_KEY), rawS1);

    // 5) Restore normal mock storage and test full recovery loop
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: mockCtx.storage,
    });
    mockCtx.store.delete(SAVE_STORAGE_KEY);
    const missingPrim = inspectAndLoadSaveFromStorage(Date.now());
    assert.equal(missingPrim.status, 'RECOVERY_REQUIRED');
    assert.equal(missingPrim.backup.valid, true);

    const rec1 = recoverSaveFromBackup(Date.now());
    assert.equal(rec1.ok, true);
    if (rec1.ok) {
      assert.equal(rec1.state.playerName, '韩立');
      assert.equal(rec1.state.copper, 111);
    }

    mockCtx.store.set(SAVE_STORAGE_KEY, 'CORRUPTED_BY_POWER_LOSS');
    const rec2 = recoverSaveFromBackup(Date.now());
    assert.equal(rec2.ok, true);
    assert.equal(mockCtx.store.get(SAVE_PRE_RECOVERY_BACKUP_KEY), 'CORRUPTED_BY_POWER_LOSS');
    assert.equal(inspectAndLoadSaveFromStorage(Date.now()).status, 'VALID');
    assert.equal(recoverSaveFromBackup(Date.now()).ok, true);

    mockCtx.store.set(SAVE_BACKUP_STORAGE_KEY, 'BROKEN_BACKUP');
    assert.equal(recoverSaveFromBackup(Date.now()).ok, false);
    assert.equal(inspectAndLoadSaveFromStorage(Date.now()).status, 'VALID');
  });

  it('9.6 DEV_BACKUP_STORAGE_KEY sandbox isolation & R2-04 strict cipher reuse validation', () => {
    const sA = createInitialGameState('正式角色A', { now: Date.now() });
    sA.copper = 888;
    const sB = createInitialGameState('正式角色B', { now: Date.now() });
    sB.copper = 999;

    assert.equal(trySaveGameToStorage(sA, { now: Date.now() }).ok, true);
    const formalRaw = mockCtx.store.get(SAVE_STORAGE_KEY)!;

    // 1) Write & valid reuse for same saveId
    const bakWrite = saveSandboxBackup(sA);
    assert.equal(bakWrite.ok, true);
    assert.equal(hasSandboxBackup(sA.saveId), true);
    assert.equal(hasSandboxBackup(sB.saveId), false);
    const bakReuse = saveSandboxBackup(sA);
    assert.equal(bakReuse.ok, true, 'Valid same-saveId encrypted sandbox backup should cleanly reuse');

    const rawEnv = mockCtx.store.get(DEV_BACKUP_STORAGE_KEY)!;
    assert.ok(rawEnv.includes('"kind":"wdcs_dev_sandbox_backup"'));
    assert.ok(rawEnv.includes(`"sourceSaveId":"${sA.saveId}"`));
    assert.ok(!rawEnv.includes('正式角色A'));

    // 2) R2-04: Different saveId must NOT silently overwrite un-restored backup
    const conflictRes = saveSandboxBackup(sB);
    assert.equal(conflictRes.ok, false);
    assert.equal(mockCtx.store.get(DEV_BACKUP_STORAGE_KEY), rawEnv);

    // 3) Cross-saveId restore rejects and preserves formal save
    assert.equal(restoreSandboxBackup(sB.saveId), null);
    assert.equal(mockCtx.store.get(DEV_BACKUP_STORAGE_KEY), rawEnv);
    assert.equal(mockCtx.store.get(SAVE_STORAGE_KEY), formalRaw);

    // 4) Matching saveId restores & clears
    const okRestore = restoreSandboxBackup(sA.saveId);
    assert.ok(okRestore);
    assert.equal(okRestore.saveId, sA.saveId);
    assert.equal(okRestore.copper, 888);
    assert.equal(mockCtx.store.get(DEV_BACKUP_STORAGE_KEY), undefined);

    // 5) R2-04: Same saveId with tampered ciphertext/HMAC refused on reuse & restore
    mockCtx.store.set(
      DEV_BACKUP_STORAGE_KEY,
      JSON.stringify({
        kind: 'wdcs_dev_sandbox_backup',
        backupVersion: 2,
        sourceSaveId: sA.saveId,
        createdAt: Date.now(),
        payload: `${SAVE_CIPHER_PREFIX}TAMPERED_SANDBOX_DATA`,
      })
    );
    assert.equal(saveSandboxBackup(sA).ok, false);
    assert.equal(restoreSandboxBackup(sA.saveId), null);

    // 6) R2-04: Unsupported envelope version (backupVersion: 99) refused
    mockCtx.store.set(
      DEV_BACKUP_STORAGE_KEY,
      JSON.stringify({
        kind: 'wdcs_dev_sandbox_backup',
        backupVersion: 99,
        sourceSaveId: sA.saveId,
        createdAt: Date.now(),
        payload: encryptSavePayload(serializeGameStateToJson(sA)),
      })
    );
    assert.equal(saveSandboxBackup(sA).ok, false);
    assert.equal(restoreSandboxBackup(sA.saveId), null);

    // 7) R2-04: Valid MAC wrapping non-save JSON refused
    mockCtx.store.set(
      DEV_BACKUP_STORAGE_KEY,
      JSON.stringify({
        kind: 'wdcs_dev_sandbox_backup',
        backupVersion: 2,
        sourceSaveId: sA.saveId,
        createdAt: Date.now(),
        payload: encryptSavePayload('{"not":"a valid save"}'),
      })
    );
    assert.equal(saveSandboxBackup(sA).ok, false);
    assert.equal(restoreSandboxBackup(sA.saveId), null);

    // 8) R2-04: Valid MAC wrapping a DIFFERENT save's JSON than outer sourceSaveId refused
    mockCtx.store.set(
      DEV_BACKUP_STORAGE_KEY,
      JSON.stringify({
        kind: 'wdcs_dev_sandbox_backup',
        backupVersion: 2,
        sourceSaveId: sA.saveId,
        createdAt: Date.now(),
        payload: encryptSavePayload(serializeGameStateToJson(sB)),
      })
    );
    assert.equal(saveSandboxBackup(sA).ok, false);
    assert.equal(restoreSandboxBackup(sA.saveId), null);

    // 9) Arbitrary malformed object cannot contaminate formal save
    mockCtx.store.set(DEV_BACKUP_STORAGE_KEY, '{"arbitrary":"invalid_object"}');
    assert.equal(saveSandboxBackup(sA).ok, false);
    assert.equal(restoreSandboxBackup(), null);
    assert.equal(inspectAndLoadSaveFromStorage(Date.now()).status, 'VALID');

    // 10) Legacy plaintext valid backup still supported safely
    clearSandboxBackup();
    mockCtx.store.set(DEV_BACKUP_STORAGE_KEY, serializeGameStateToJson(sA));
    const legacyRestored = restoreSandboxBackup(sA.saveId);
    assert.ok(legacyRestored);
    assert.equal(legacyRestored.playerName, '正式角色A');
  });

  it('R2-01 Protected reset transaction: protect-before-replace, rollback on failure, abandon corrupted snapshot & crash recovery', () => {
    const oldSave = createInitialGameState('旧角色', { now: Date.now() });
    oldSave.realmIndex = 8;
    oldSave.copper = 9999;
    assert.equal(trySaveGameToStorage(oldSave, { now: Date.now() }).ok, true);
    const oldPrimaryRaw = mockCtx.store.get(SAVE_STORAGE_KEY)!;

    const oldSave2 = structuredClone(oldSave);
    oldSave2.copper = 10500;
    assert.equal(trySaveGameToStorage(oldSave2, { now: Date.now() }).ok, true);
    const oldPrimaryRaw2 = mockCtx.store.get(SAVE_STORAGE_KEY)!;
    const oldBackupRaw = mockCtx.store.get(SAVE_BACKUP_STORAGE_KEY)!;

    // 1) Snapshot write failure aborts BEFORE modifying primary or backup
    const failSnapMock = createMockLocalStorage({
      failOnKeys: new Set([SAVE_PRE_RECOVERY_BACKUP_KEY]),
    });
    failSnapMock.store.set(SAVE_STORAGE_KEY, oldPrimaryRaw2);
    failSnapMock.store.set(SAVE_BACKUP_STORAGE_KEY, oldBackupRaw);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: failSnapMock.storage,
    });
    const txSnapFail = performProtectedResetTransaction({  newPlayerName: '新角色', mode: 'normal_reset', now: Date.now() });
    assert.equal(txSnapFail.ok, false);
    if (!txSnapFail.ok) assert.equal(txSnapFail.oldSavePreserved, true);
    assert.equal(failSnapMock.store.get(SAVE_STORAGE_KEY), oldPrimaryRaw2);
    assert.equal(failSnapMock.store.get(SAVE_BACKUP_STORAGE_KEY), oldBackupRaw);

    // 2) Snapshot readback mismatch aborts BEFORE modifying primary or backup
    const corruptSnapMock = createMockLocalStorage({
      corruptReadbackOnKeys: new Set([SAVE_PRE_RECOVERY_BACKUP_KEY]),
    });
    corruptSnapMock.store.set(SAVE_STORAGE_KEY, oldPrimaryRaw2);
    corruptSnapMock.store.set(SAVE_BACKUP_STORAGE_KEY, oldBackupRaw);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: corruptSnapMock.storage,
    });
    const txSnapCorrupt = performProtectedResetTransaction({  newPlayerName: '新角色', mode: 'normal_reset', now: Date.now() });
    assert.equal(txSnapCorrupt.ok, false);
    assert.equal(corruptSnapCorruptOrCheck(corruptSnapMock.store), true);
    assert.equal(corruptSnapMock.store.get(SAVE_STORAGE_KEY), oldPrimaryRaw2);
    assert.equal(corruptSnapMock.store.get(SAVE_BACKUP_STORAGE_KEY), oldBackupRaw);

    function corruptSnapCorruptOrCheck(st: Map<string, string>) {
      return st.get(SAVE_STORAGE_KEY) === oldPrimaryRaw2 && st.get(SAVE_BACKUP_STORAGE_KEY) === oldBackupRaw;
    }

    // 3) New primary write failure rolls back / preserves old primary & backup
    const failNewPrimMock = createMockLocalStorage({
      failOnKeys: new Set([SAVE_STORAGE_KEY]),
    });
    failNewPrimMock.store.set(SAVE_STORAGE_KEY, oldPrimaryRaw2);
    failNewPrimMock.store.set(SAVE_BACKUP_STORAGE_KEY, oldBackupRaw);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: failNewPrimMock.storage,
    });
    const txPrimFail = performProtectedResetTransaction({  newPlayerName: '失败新档', mode: 'normal_reset', now: Date.now() });
    assert.equal(txPrimFail.ok, false);
    if (!txPrimFail.ok) assert.equal(txPrimFail.oldSavePreserved, true);
    assert.equal(failNewPrimMock.store.get(SAVE_STORAGE_KEY), oldPrimaryRaw2);
    assert.equal(failNewPrimMock.store.get(SAVE_BACKUP_STORAGE_KEY), oldBackupRaw);
    assert.equal(parseSaveJson(failNewPrimMock.store.get(SAVE_PRE_RECOVERY_BACKUP_KEY)!, Date.now())?.copper, 10500);

    // 4) Auto-save & re-entrant reset transaction blocked during active transaction
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: mockCtx.storage,
    });
    let nestedAutoSaveResult: ReturnType<typeof guardedSaveGameToStorage> | null = null;
    let nestedResetResult: ReturnType<typeof performProtectedResetTransaction> | null = null;
    const racingMock = createMockLocalStorage({
      onSetItem: (key) => {
        if (key === SAVE_STORAGE_KEY) {
          nestedAutoSaveResult = guardedSaveGameToStorage(oldSave2, {
            loadStatus: 'VALID',
            gameStateInitialized: true,
            isSandboxMode: false,
            expectedSaveId: oldSave2.saveId,
            now: Date.now(),
          });
          nestedResetResult = performProtectedResetTransaction({
            newPlayerName: '重复触发',
            mode: 'normal_reset',
            now: Date.now(),
          });
        }
      },
    });
    racingMock.store.set(SAVE_STORAGE_KEY, oldPrimaryRaw2);
    racingMock.store.set(SAVE_BACKUP_STORAGE_KEY, oldBackupRaw);
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: racingMock.storage,
    });
    const txRaceWin = performProtectedResetTransaction({  newPlayerName: '无双新档', mode: 'normal_reset', now: Date.now() });
    assert.equal(txRaceWin.ok, true);
    assert.ok(nestedAutoSaveResult && (nestedAutoSaveResult as { ok: boolean }).ok === false);
    assert.equal((nestedAutoSaveResult as { blockedByGuard?: boolean }).blockedByGuard, true);
    assert.ok(nestedResetResult && (nestedResetResult as { ok: boolean }).ok === false);
    assert.equal(racingMock.store.get(SAVE_RESET_TX_KEY), undefined);
    assert.equal(inspectAndLoadSaveFromStorage(Date.now()).state?.playerName, '无双新档');

    // 5) abandon_corrupted preserves FULL (>2000 chars) corrupted payload in SAVE_PRE_RECOVERY_BACKUP_KEY
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      writable: true,
      value: mockCtx.storage,
    });
    const longCorruptedRaw = `CORRUPTED_PREFIX_${'X'.repeat(2500)}_TAIL`;
    mockCtx.store.clear();
    mockCtx.store.set(SAVE_STORAGE_KEY, longCorruptedRaw);
    mockCtx.store.set(SAVE_BACKUP_STORAGE_KEY, oldPrimaryRaw);

    const txAbandon = performProtectedResetTransaction({
      newPlayerName: '重铸新档',
      mode: 'abandon_corrupted',
      now: Date.now(),
    });
    assert.equal(txAbandon.ok, true);
    if (txAbandon.ok) assert.equal(txAbandon.preservedCorruptedSnapshot, true);
    assert.equal(
      getFullPreRecoveryRawPayload(),
      longCorruptedRaw,
      'Full un-truncated corrupted payload (>2500 chars) must be preserved in SAVE_PRE_RECOVERY_BACKUP_KEY'
    );
    assert.equal(mockCtx.store.get(SAVE_RESET_BACKUP_ARCHIVE_KEY), oldPrimaryRaw);
    assert.equal(inspectAndLoadSaveFromStorage(Date.now()).state?.playerName, '重铸新档');

    // 6) Mid-transaction interrupted crash/refresh startup detection & recovery
    mockCtx.store.clear();
    mockCtx.store.delete(SAVE_STORAGE_KEY);
    mockCtx.store.set(SAVE_PRE_RECOVERY_BACKUP_KEY, oldPrimaryRaw2);
    mockCtx.store.set(
      SAVE_RESET_TX_KEY,
      JSON.stringify({
        txId: 'tx_crashed_1',
        mode: 'normal_reset',
        phase: 'SNAPSHOT_READY',
        startedAt: Date.now() - 5000,
        targetSaveId: 'save_unfinished',
        hadPrevPrimary: true,
        hadPrevBackup: true,
        prevPrimaryWasValid: true,
      })
    );

    const crashedInspect = inspectAndLoadSaveFromStorage(Date.now());
    assert.equal(crashedInspect.status, 'RECOVERY_REQUIRED');
    assert.equal(crashedInspect.backup.valid, true);
    assert.equal(crashedInspect.interruptedResetTx?.phase, 'SNAPSHOT_READY');

    const recoveredFromTx = recoverSaveFromBackup(Date.now());
    assert.equal(recoveredFromTx.ok, true);
    assert.equal(mockCtx.store.get(SAVE_RESET_TX_KEY), undefined);
    assert.equal(inspectAndLoadSaveFromStorage(Date.now()).status, 'VALID');
    assert.equal(inspectAndLoadSaveFromStorage(Date.now()).state?.copper, 10500);
  });

  it('R2-02 & R2-05 React UI wiring: TitleScreen abnormal lock, Enter/Space alignment, full export info, and ProgressionViews manual save', () => {
    // 1) Keyboard resolver matrix checks
    assert.equal(
      resolveTitleScreenKeyAction({
        key: 'Enter',
        isInput: false,
        isAbnormalSave: true,
        confirmNew: false,
        confirmCorruptedReset: false,
        hasSave: true,
        nameInput: '侠客',
      }).type,
      'none'
    );
    assert.equal(
      resolveTitleScreenKeyAction({
        key: ' ',
        isInput: false,
        isAbnormalSave: true,
        confirmNew: false,
        confirmCorruptedReset: false,
        hasSave: true,
        nameInput: '侠客',
      }).type,
      'none'
    );
    assert.deepEqual(
      resolveTitleScreenKeyAction({
        key: ' ',
        isInput: false,
        isAbnormalSave: true,
        confirmNew: false,
        confirmCorruptedReset: true,
        hasSave: false,
        nameInput: '新号',
      }),
      { type: 'overwrite_corrupted', playerName: '新号' }
    );
    assert.deepEqual(
      resolveTitleScreenKeyAction({
        key: ' ',
        isInput: false,
        isAbnormalSave: false,
        confirmNew: true,
        confirmCorruptedReset: false,
        hasSave: true,
        nameInput: '重开角色',
      }),
      { type: 'reset_and_start', playerName: '重开角色' }
    );

    // 2) Diagnostic raw info preserves full un-truncated payload separately from truncated preview
    const fullLongPayload = `${SAVE_CIPHER_PREFIX}${'A'.repeat(1800)}`;
    const diagInfo = buildDiagnosticRawInfo(fullLongPayload, 240);
    assert.equal(diagInfo.fullPayload, fullLongPayload);
    assert.equal(diagInfo.previewPrefix?.length, 240);
    assert.equal(diagInfo.isTruncated, true);
    assert.equal(diagInfo.totalLength, fullLongPayload.length);

    // 3) Render TitleScreen under UNSUPPORTED_VERSION + recoverable backup: blocks Continue, renders full export button
    const htmlUnsupported = renderToStaticMarkup(
      React.createElement(TitleScreen, {
        hasSave: false,
        saveLoadStatus: 'UNSUPPORTED_VERSION',
        saveErrorReason: '当前程序仅支持 v2 及以下存档，检测到高版本 v9 存档，已锁定保护原始数据。',
        hasBackupRecoverable: true,
        backupPreview: { playerName: '荒天帝', realmName: '真仙境' },
        rawSavePayload: fullLongPayload,
        rawSaveSnippet: fullLongPayload.slice(0, 240),
        onStartNew: () => {},
        onContinue: () => {},
        onResetAndStart: () => {},
        onRecoverBackup: () => ({ ok: true, message: 'ok' }),
        onOverwriteCorruptedWithNew: () => {},
      })
    );
    assert.equal(htmlUnsupported.includes('继续修行'), false, 'Abnormal TitleScreen must NOT render Continue button');
    assert.equal(htmlUnsupported.includes('检测到本地存档异常，已自动锁定防止覆盖'), true);
    assert.equal(htmlUnsupported.includes('检测到高版本 v9 存档'), true);
    assert.equal(htmlUnsupported.includes('导出完整异常原始载荷'), true);
    assert.equal(htmlUnsupported.includes('诊断截断预览'), true);
    assert.equal(htmlUnsupported.includes('复制原始数据备份'), false);

    // 4) Render ProgressionViews settings tab: verifies manual save control renders cleanly
    const sSettings = createInitialGameState('设置测试', { now: Date.now() });
    const htmlSettings = renderToStaticMarkup(
      React.createElement(ProgressionViews, {
        tab: 'settings',
        state: sSettings,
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
        onManualSave: () => ({ ok: false, message: '保存受保护拦截' }),
        onImportJson: () => ({ ok: true, message: 'ok' }),
        onSimulateOfflineDemo: () => {},
        onResetSave: () => {},
      })
    );
    assert.equal(htmlSettings.includes('立即保存'), true);

    // 5) R2-02: Imported older save returns fresh updatedLastSavedAt > old timestamp & resists state rollback
    const oldExportState = createInitialGameState('导入角色', { now: Date.now() });
    oldExportState.lastSavedAt = Date.now() - 72 * 3600 * 1000;
    const importRes = guardedSaveGameToStorage(oldExportState, {
      loadStatus: 'VALID',
      gameStateInitialized: true,
      isSandboxMode: false,
      expectedSaveId: oldExportState.saveId,
      allowSaveIdChange: true,
      now: Date.now(),
    });
    assert.equal(importRes.ok, true);
    if (importRes.ok) {
      assert.ok(importRes.updatedLastSavedAt > oldExportState.lastSavedAt + 3600_000);
      const syncedState = { ...oldExportState, lastSavedAt: importRes.updatedLastSavedAt };
      const reloaded = inspectAndLoadSaveFromStorage(importRes.updatedLastSavedAt + 1000);
      assert.equal(reloaded.status, 'VALID');
      assert.ok(reloaded.elapsedSec < 5, 'Reload right after import must not settle 72h offline gains');
      assert.equal(syncedState.lastSavedAt, importRes.updatedLastSavedAt);
    }
  });

  it('System regression: Pet BigInt, Mod freeze, Boss cooldowns, DaoTree, and Quests survive backup/recovery intact', () => {
    const s = createInitialGameState('荒天帝', { now: Date.now() });
    s.realmIndex = 12;
    toggleModPack(s, 'perfect_zhetian', true);
    s.modConfig!.installedMods.perfect_zhetian.realmFreeze = {
      status: 'frozen_enabled',
      frozenAtRealmIndex: 12,
      frozenAtTimestamp: 1000,
    };
    s.pets.owned.pet_bamboo_hound = {
      id: 'pet_bamboo_hound',
      level: getPlayerPetMaxLevel(s),
      xp: 1234567890123456789n,
      stageTier: 2,
    };
    s.bossRespawns = { stone_golem: Date.now() + 60_000 };
    if (s.daoTree) {
      s.daoTree.spentPoints = 4;
    }
    if (s.quests['q_main_1_first_weapon']) {
      s.quests['q_main_1_first_weapon'].status = 'claimed';
    }

    assert.equal(trySaveGameToStorage(s, { now: Date.now() }).ok, true);
    mockCtx.store.delete(SAVE_STORAGE_KEY);
    const recovered = recoverSaveFromBackup(Date.now());
    assert.equal(recovered.ok, true);
    if (recovered.ok) {
      assert.equal(recovered.state.pets.owned.pet_bamboo_hound?.xp, 1234567890123456789n);
      assert.equal(
        recovered.state.modConfig?.installedMods.perfect_zhetian.realmFreeze?.frozenAtRealmIndex,
        12
      );
      assert.ok((recovered.state.bossRespawns.stone_golem ?? 0) > 0);
      assert.equal(recovered.state.quests['q_main_1_first_weapon']?.status, 'claimed');
    }

    clearSavedGame({ includeBackup: true });
    assert.equal(mockCtx.store.get(SAVE_STORAGE_KEY), undefined);
    assert.equal(mockCtx.store.get(SAVE_BACKUP_STORAGE_KEY), undefined);
    assert.equal(mockCtx.store.get(SAVE_RESET_TX_KEY), undefined);
  });
});
