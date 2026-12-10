import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { VOLUME12_ALL_MAP_IDS } from './data/volume12WorldData';
import { syncAllWorldLore, toggleModPack } from './systems/characterAppearanceSystem';
import { syncDaoTreePointsForRealm } from './systems/daoTreeSystem';
import { syncLeaderboardPeakCombatPower } from './systems/leaderboardSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { decryptSavePayload } from './systems/saveCrypto';
import {
  createInitialGameState,
  exportEncryptedSave,
  getSlotStorageKeys,
  importEncryptedSave,
  importEncryptedSaveIntoSlot,
  inspectAndLoadSaveFromStorage,
  inspectRawSavePayload,
  inspectSaveSlot,
  loadSaveSlot,
  parseSaveJson,
  SAVE_STORAGE_KEY,
  setActiveSlotSession,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { syncUnlockedTitles } from './systems/titlesSystem';
import {
  checkGlobalSaveWriteAccess,
  enterVolume12,
  settleV12CorruptionExposure,
} from './systems/volume12System';
import { GameState } from './types';

const BASE_NOW = 1_760_000_000_000;

type DiffCategory =
  | 'TERMINAL_AUTHORITY_NORMALIZATION'
  | 'DERIVED_CACHE_ONLY'
  | 'LOG_ONLY'
  | 'MIGRATION_COMPATIBILITY'
  | 'UNEXPECTED_PROGRESS_MUTATION'
  | 'UNCLASSIFIED';

interface DiffEntry {
  path: string;
  kind: 'added' | 'removed' | 'changed';
  before?: unknown;
  after?: unknown;
  category: DiffCategory;
}

function installMockStorage(): Map<string, string> {
  const store = new Map<string, string>();
  const mockStorage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return store;
}

function normalizeForDeepCompare(val: unknown): unknown {
  if (typeof val === 'bigint') return val.toString();
  if (val === undefined) return '__UNDEFINED__';
  if (val === null || typeof val !== 'object') return val;
  if (Array.isArray(val)) return val.map(normalizeForDeepCompare);
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(val as Record<string, unknown>).sort()) {
    const v = (val as Record<string, unknown>)[k];
    if (v !== undefined) {
      out[k] = normalizeForDeepCompare(v);
    }
  }
  return out;
}

function classifyDiffPath(path: string): DiffCategory {
  if (path.startsWith('$.logs')) return 'LOG_ONLY';
  if (path.startsWith('$.leaderboard.')) return 'DERIVED_CACHE_ONLY';
  if (
    path.startsWith('$.volume12.badEndingEvidence') ||
    path.startsWith('$.volume12.authorityConflictReason')
  ) {
    return 'TERMINAL_AUTHORITY_NORMALIZATION';
  }
  if (path.startsWith('$.modConfig.installedMods.perfect_zhetian.realmFreeze')) {
    return 'MIGRATION_COMPATIBILITY';
  }
  if (
    path.startsWith('$.lore.') ||
    path.startsWith('$.unlockedMaps') ||
    path.startsWith('$.exploration.') ||
    path.startsWith('$.daoTree.') ||
    path.startsWith('$.tenFiends.') ||
    path.startsWith('$.upperRealm.') ||
    path.startsWith('$.nineHeavens.') ||
    path.startsWith('$.exoticRealm.') ||
    path.startsWith('$.borderWar.') ||
    path.startsWith('$.immortalDomain.') ||
    path.startsWith('$.seaOfRealms.') ||
    path.startsWith('$.ultimateAncientLand.') ||
    path.startsWith('$.quests.') ||
    path.startsWith('$.combatBuild.unlockedTitles') ||
    path.startsWith('$.achievements') ||
    path.startsWith('$.modSaves.') ||
    path.startsWith('$.volume12.')
  ) {
    return 'UNEXPECTED_PROGRESS_MUTATION';
  }
  return 'UNCLASSIFIED';
}

function diffDeep(a: unknown, b: unknown, rootPath = '$'): DiffEntry[] {
  const na = normalizeForDeepCompare(a);
  const nb = normalizeForDeepCompare(b);
  const diffs: DiffEntry[] = [];

  function walk(x: unknown, y: unknown, p: string) {
    if (x === y) return;
    if (x === null || y === null || typeof x !== 'object' || typeof y !== 'object') {
      diffs.push({ path: p, kind: 'changed', before: x, after: y, category: classifyDiffPath(p) });
      return;
    }
    if (Array.isArray(x) !== Array.isArray(y)) {
      diffs.push({ path: p, kind: 'changed', before: x, after: y, category: classifyDiffPath(p) });
      return;
    }
    if (Array.isArray(x) && Array.isArray(y)) {
      const maxLen = Math.max(x.length, y.length);
      if (x.length !== y.length) {
        diffs.push({
          path: `${p}.length`,
          kind: 'changed',
          before: x.length,
          after: y.length,
          category: classifyDiffPath(`${p}.length`),
        });
      }
      for (let i = 0; i < maxLen; i += 1) {
        if (i >= x.length) {
          diffs.push({ path: `${p}[${i}]`, kind: 'added', after: y[i], category: classifyDiffPath(`${p}[${i}]`) });
        } else if (i >= y.length) {
          diffs.push({ path: `${p}[${i}]`, kind: 'removed', before: x[i], category: classifyDiffPath(`${p}[${i}]`) });
        } else {
          walk(x[i], y[i], `${p}[${i}]`);
        }
      }
      return;
    }
    const ox = x as Record<string, unknown>;
    const oy = y as Record<string, unknown>;
    const keys = new Set([...Object.keys(ox), ...Object.keys(oy)]);
    for (const k of Array.from(keys).sort()) {
      const hasX = Object.prototype.hasOwnProperty.call(ox, k);
      const hasY = Object.prototype.hasOwnProperty.call(oy, k);
      const nextP = `${p}.${k}`;
      if (!hasX && hasY) {
        diffs.push({ path: nextP, kind: 'added', after: oy[k], category: classifyDiffPath(nextP) });
      } else if (hasX && !hasY) {
        diffs.push({ path: nextP, kind: 'removed', before: ox[k], category: classifyDiffPath(nextP) });
      } else {
        walk(ox[k], oy[k], nextP);
      }
    }
  }

  walk(na, nb, rootPath);
  return diffs;
}

function buildRealPersistedLockedSlot(options?: {
  now?: number;
  addUnsyncedEdgeFlags?: boolean;
}): {
  store: Map<string, string>;
  rawPrimaryToken: string;
  rawDecodedA: GameState;
  saveId: string;
  now: number;
} {
  const now = options?.now ?? BASE_NOW;
  const store = installMockStorage();
  const s = createInitialGameState('R3验证道友', { now: now - 300_000 });
  s.createdAt = now - 300_000;
  s.lastSavedAt = now - 60_000;
  toggleModPack(s, 'perfect_zhetian', true, { now: now - 200_000 });
  s.stage = 'immortal';
  s.realmIndex = 29;
  s.level = 120;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  for (const mId of ['stone_village', 'v11_above_sanctuary_anchor', VOLUME12_ALL_MAP_IDS[0]]) {
    if (!s.unlockedMaps.includes(mId)) s.unlockedMaps.push(mId);
  }
  s.currentMapId = VOLUME12_ALL_MAP_IDS[0];
  const enterRes = enterVolume12(s, now - 30_000);
  assert.equal(enterRes.ok, true, enterRes.message);

  if (options?.addUnsyncedEdgeFlags) {
    grantPlotFlag(s, 'flag_v2_ten_fiends_qualified');
    grantPlotFlag(s, 'flag_v2_kunpeng_trial_cleared');
    grantPlotFlag(s, 'flag_v6_royal_domain_qualified');
    if (s.exoticRealm) s.exoticRealm.enteredAt = now - 100_000;
    if (s.upperRealm) s.upperRealm.enteredAt = now - 150_000;
  }

  setActiveSlotSession({ slotId: 'slot_1', expectedSaveId: s.saveId, sessionEpoch: 1 });
  const initSave = trySaveGameToSlot('slot_1', s, { now: now - 10_000 });
  assert.equal(initSave.ok, true, initSave.ok ? '' : initSave.reason);

  // Genuine online corruption 100 transition through production settlement chain
  s.volume12!.v12Corruption = 95;
  const settleRes = settleV12CorruptionExposure(s, 3600, VOLUME12_ALL_MAP_IDS[0], {
    now,
    isOffline: false,
  });
  assert.equal(settleRes.terminalTriggered, true);
  assert.equal(settleRes.terminalTransitioned, true);
  assert.equal(s.volume12?.endingReached, 'corruption_ending');
  assert.equal(s.volume12?.endingLocked, true);
  assert.equal(s.volume12?.badEndingEvidence?.kind, 'online_corruption_100');

  const lockSave = trySaveGameToSlot('slot_1', s, { now: now + 1_000 });
  assert.equal(lockSave.ok, true, lockSave.ok ? '' : lockSave.reason);

  const keys = getSlotStorageKeys('slot_1');
  const rawPrimaryToken = store.get(keys.primary)!;
  assert.ok(rawPrimaryToken, 'primary token must exist');
  assert.ok(store.get(keys.terminalLock), 'terminalLock key must exist');
  const dec = decryptSavePayload(rawPrimaryToken);
  assert.equal(dec.ok, true);
  const rawDecodedA = JSON.parse(dec.ok ? dec.plainJson : '{}') as GameState;

  return { store, rawPrimaryToken, rawDecodedA, saveId: s.saveId, now };
}

describe('Stage XII-BATCH3-3A4-4-R3: 终局锁定存档读档与导出全局只读修复回归测试', () => {
  it('T01: 真实锁定档读档全字段递归深度不变（零进度/日志/派生/未分类变异）', () => {
    const { rawDecodedA, now } = buildRealPersistedLockedSlot();
    const loaded = loadSaveSlot('slot_1', now + 60_000);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.kind, 'TERMINAL_LOCKED_WITH_STATE');

    const diffs = diffDeep(rawDecodedA, loaded.state);
    assert.deepEqual(
      diffs,
      [],
      `Expected 0 recursive diffs on reload, got: ${JSON.stringify(diffs, null, 2)}`
    );
  });

  it('T02: 含未同步 V2/V4/V6 旗标的合法锁定档读档后不新增地图、旗标、人物阶段、十凶资格或 Mod 桶变化', () => {
    const { rawDecodedA, now } = buildRealPersistedLockedSlot({ addUnsyncedEdgeFlags: true });
    const loaded = loadSaveSlot('slot_1', now + 60_000);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.kind, 'TERMINAL_LOCKED_WITH_STATE');

    const diffs = diffDeep(rawDecodedA, loaded.state);
    assert.deepEqual(diffs, [], `Expected 0 diffs for unsynced-flag locked save, got: ${JSON.stringify(diffs)}`);
    assert.deepEqual(loaded.state.unlockedMaps, rawDecodedA.unlockedMaps);
    assert.deepEqual(loaded.state.lore.plotFlags, rawDecodedA.lore.plotFlags);
    assert.deepEqual(loaded.state.lore.characterStages, rawDecodedA.lore.characterStages);
    assert.equal(loaded.state.tenFiends?.qualified, rawDecodedA.tenFiends?.qualified);
    assert.deepEqual(loaded.state.modSaves?.perfect_zhetian, rawDecodedA.modSaves?.perfect_zhetian);
  });

  it('T03: 派生数据（daoTree.totalPoints / unlockedTitles / peakCombatPower / realmFreeze）读档及直接同步调用均不变', () => {
    const { rawDecodedA, now } = buildRealPersistedLockedSlot();
    const loaded = loadSaveSlot('slot_1', now + 60_000);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.kind, 'TERMINAL_LOCKED_WITH_STATE');

    assert.equal(loaded.state.daoTree?.totalPoints, rawDecodedA.daoTree?.totalPoints);
    assert.deepEqual(loaded.state.combatBuild.unlockedTitles, rawDecodedA.combatBuild.unlockedTitles);
    assert.equal(loaded.state.leaderboard?.peakCombatPower, rawDecodedA.leaderboard?.peakCombatPower);
    assert.deepEqual(
      loaded.state.modConfig?.installedMods.perfect_zhetian.realmFreeze,
      rawDecodedA.modConfig?.installedMods.perfect_zhetian.realmFreeze
    );

    // Direct domain sync calls must also leave locked state deeply untouched
    const snap = structuredClone(loaded.state);
    syncDaoTreePointsForRealm(loaded.state);
    syncUnlockedTitles(loaded.state);
    syncLeaderboardPeakCombatPower(loaded.state, 999_999_999, now + 70_000);
    syncAllWorldLore(loaded.state);
    assert.deepEqual(diffDeep(snap, loaded.state), []);
  });

  it('T04: 日志数组顺序、logs[0] 终局日志及权威终局证据完全不变', () => {
    const { rawDecodedA, now } = buildRealPersistedLockedSlot({ addUnsyncedEdgeFlags: true });
    const loaded = loadSaveSlot('slot_1', now + 60_000);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.kind, 'TERMINAL_LOCKED_WITH_STATE');

    assert.deepEqual(loaded.state.logs, rawDecodedA.logs);
    assert.match(loaded.state.logs[0].message, /【结局③ · 侵蚀堕化】/);
    assert.deepEqual(loaded.state.volume12?.badEndingEvidence, rawDecodedA.volume12?.badEndingEvidence);
    assert.equal(loaded.state.volume12?.endingReached, 'corruption_ending');
    assert.equal(loaded.state.volume12?.endingLocked, true);
  });

  it('T05: 即时导出严格只读——不改原对象、不写 localStorage、不更新 lastSavedAt 或 Mod 桶时间戳', () => {
    const { store, rawDecodedA, now } = buildRealPersistedLockedSlot({ addUnsyncedEdgeFlags: true });
    const loaded = loadSaveSlot('slot_1', now + 60_000);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.kind, 'TERMINAL_LOCKED_WITH_STATE');

    const stateBeforeExport = structuredClone(loaded.state);
    const storageBeforeExport = new Map(store);

    const token = exportEncryptedSave(loaded.state, now + 65_000);

    // 1. Original in-memory object deeply unchanged
    assert.deepEqual(diffDeep(stateBeforeExport, loaded.state), []);
    // 2. Zero storage writes
    assert.equal(store.size, storageBeforeExport.size);
    for (const [k, v] of storageBeforeExport.entries()) {
      assert.equal(store.get(k), v, `storage key ${k} must not change during export`);
    }
    // 3. Decoded export matches pre-load raw persisted save AND post-load state with 0 diffs
    const dec = decryptSavePayload(token);
    assert.equal(dec.ok, true);
    const decodedExport = JSON.parse(dec.ok ? dec.plainJson : '{}') as GameState;
    assert.deepEqual(diffDeep(stateBeforeExport, decodedExport), []);
    assert.deepEqual(diffDeep(rawDecodedA, decodedExport), []);
    assert.equal(decodedExport.lastSavedAt, rawDecodedA.lastSavedAt);
    assert.equal(
      decodedExport.modSaves?.perfect_zhetian?.savedAt,
      rawDecodedA.modSaves?.perfect_zhetian?.savedAt
    );
    assert.equal(
      decodedExport.modSaves?.perfect_zhetian?.updatedAt,
      rawDecodedA.modSaves?.perfect_zhetian?.updatedAt
    );
  });

  it('T06: 导出—导入其他槽位—重读全链路零第二波级联增长且终局锁定完好', () => {
    const { now } = buildRealPersistedLockedSlot({ addUnsyncedEdgeFlags: true });
    const loaded = loadSaveSlot('slot_1', now + 60_000);
    assert.equal(loaded.ok, true);
    assert.equal(loaded.kind, 'TERMINAL_LOCKED_WITH_STATE');

    const exportedToken = exportEncryptedSave(loaded.state, now + 65_000);

    // 1. Pure parse via importEncryptedSave -> 0 diffs vs loaded.state
    const parsedImport = importEncryptedSave(exportedToken, now + 75_000);
    assert.equal(parsedImport.ok, true);
    assert.deepEqual(diffDeep(loaded.state, parsedImport.state), []);

    // 2. Import into slot_2 and reload -> zero progression/lore/log/modSaves cascade
    const slot2Import = importEncryptedSaveIntoSlot('slot_2', exportedToken, { now: now + 75_000 });
    assert.equal(slot2Import.ok, true, slot2Import.ok ? '' : slot2Import.reason);

    const slot2Reload = loadSaveSlot('slot_2', now + 80_000);
    assert.equal(slot2Reload.ok, true);
    assert.equal(slot2Reload.kind, 'TERMINAL_LOCKED_WITH_STATE');

    const diffs = diffDeep(loaded.state, slot2Reload.state);
    // Only expected slot-import metadata diffs (saveId reassignment, slot lastSavedAt/autoSaveMeta)
    const allowedSlotImportPaths = new Set([
      '$.saveId',
      '$.lastSavedAt',
      '$.autoSaveMeta.lastAutoSavedAt',
      '$.autoSaveMeta.saveCount',
    ]);
    const unexpected = diffs.filter((d) => !allowedSlotImportPaths.has(d.path));
    assert.deepEqual(
      unexpected,
      [],
      `Expected zero cascade diffs after import+reload, got: ${JSON.stringify(unexpected, null, 2)}`
    );

    // Explicitly assert no second-wave character reveal or log growth
    assert.equal(slot2Reload.state.lore.characterStages.char_sky_horn_ant, undefined);
    assert.deepEqual(slot2Reload.state.logs, loaded.state.logs);
    assert.deepEqual(slot2Reload.state.modSaves?.perfect_zhetian, loaded.state.modSaves?.perfect_zhetian);
    assert.deepEqual(slot2Reload.state.volume12?.badEndingEvidence, loaded.state.volume12?.badEndingEvidence);
    const gate = checkGlobalSaveWriteAccess(slot2Reload.state, now + 85_000, 'T06检查');
    assert.equal(gate.allowed, false);
    assert.equal(gate.lockedByBadEnding, true);
  });

  it('T07: 普通未锁定存档完整保留原有同步、道树/称号/战力峰值/Mod 桶归一化与导出时间戳更新', () => {
    const store = installMockStorage();
    const now = BASE_NOW;
    const s = createInitialGameState('正常道友', { now: now - 300_000 });
    s.createdAt = now - 300_000;
    s.lastSavedAt = now - 60_000;
    toggleModPack(s, 'perfect_zhetian', true, { now: now - 200_000 });
    s.stage = 'immortal';
    s.realmIndex = 29;
    s.level = 120;
    grantPlotFlag(s, 'flag_v11_volume_completed');
    grantPlotFlag(s, 'flag_v2_ten_fiends_qualified');
    for (const mId of ['stone_village', 'v11_above_sanctuary_anchor', VOLUME12_ALL_MAP_IDS[0]]) {
      if (!s.unlockedMaps.includes(mId)) s.unlockedMaps.push(mId);
    }
    s.currentMapId = VOLUME12_ALL_MAP_IDS[0];
    assert.equal(enterVolume12(s, now - 30_000).ok, true);

    setActiveSlotSession({ slotId: 'slot_1', expectedSaveId: s.saveId, sessionEpoch: 1 });
    const saved = trySaveGameToSlot('slot_1', s, { now: now - 10_000 });
    assert.equal(saved.ok, true);
    assert.ok(store.get(getSlotStorageKeys('slot_1').primary));

    // Reload normal save -> world lore sync, daoTree, leaderboard, realmFreeze, tenFiends all run normally
    const reloaded = loadSaveSlot('slot_1', now + 60_000);
    assert.equal(reloaded.ok, true);
    assert.equal(reloaded.kind, 'PLAYABLE');
    assert.equal(reloaded.state.daoTree?.totalPoints, 465);
    assert.ok(reloaded.state.lore.plotFlags.includes('flag_ascended_immortal_emperor'));
    assert.equal(reloaded.state.lore.characterStages.char_xuanji_daoist, 5);
    assert.equal(reloaded.state.tenFiends?.qualified, true);
    assert.ok((reloaded.state.leaderboard?.peakCombatPower ?? 0) > 1000);
    assert.equal(
      reloaded.state.modConfig?.installedMods.perfect_zhetian.realmFreeze?.status,
      'frozen_enabled'
    );

    // Normal export still updates lastSavedAt & modSaves bucket timestamps
    const exportNow = now + 70_000;
    const token = exportEncryptedSave(reloaded.state, exportNow);
    const dec = decryptSavePayload(token);
    assert.equal(dec.ok, true);
    const decoded = JSON.parse(dec.ok ? dec.plainJson : '{}') as GameState;
    assert.equal(decoded.lastSavedAt, exportNow);
    assert.equal(decoded.modSaves?.perfect_zhetian?.savedAt, exportNow);
  });

  it('T08: 所有正式读档/解析/导入入口均执行一致的锁定态隔离且零进度变异', () => {
    const { store, rawPrimaryToken, rawDecodedA, now } = buildRealPersistedLockedSlot({
      addUnsyncedEdgeFlags: true,
    });
    const tCheck = now + 60_000;

    // 1. loadSaveSlot
    const viaLoadSlot = loadSaveSlot('slot_1', tCheck);
    assert.equal(viaLoadSlot.ok, true);
    assert.equal(viaLoadSlot.kind, 'TERMINAL_LOCKED_WITH_STATE');
    assert.deepEqual(diffDeep(rawDecodedA, viaLoadSlot.state), []);

    // 2. inspectSaveSlot
    const viaInspectSlot = inspectSaveSlot('slot_1', tCheck);
    assert.equal(viaInspectSlot.status, 'TERMINAL_LOCKED_WITH_STATE');
    assert.ok(viaInspectSlot.state);
    assert.deepEqual(diffDeep(rawDecodedA, viaInspectSlot.state), []);

    // 3. inspectRawSavePayload
    const viaRaw = inspectRawSavePayload(rawPrimaryToken, tCheck);
    assert.equal(viaRaw.ok, true);
    assert.deepEqual(diffDeep(rawDecodedA, viaRaw.state), []);

    // 4. importEncryptedSave
    const viaImport = importEncryptedSave(rawPrimaryToken, tCheck);
    assert.equal(viaImport.ok, true);
    assert.deepEqual(diffDeep(rawDecodedA, viaImport.state), []);

    // 5. parseSaveJson
    const viaParse = parseSaveJson(rawPrimaryToken, tCheck);
    assert.ok(viaParse);
    assert.deepEqual(diffDeep(rawDecodedA, viaParse), []);

    // 6. Legacy single-save inspectAndLoadSaveFromStorage
    const legacyKey = SAVE_STORAGE_KEY;
    store.set(legacyKey, rawPrimaryToken);
    const viaLegacy = inspectAndLoadSaveFromStorage(tCheck);
    assert.equal(viaLegacy.status, 'TERMINAL_LOCKED_WITH_STATE');
    assert.ok(viaLegacy.state);
    assert.deepEqual(diffDeep(rawDecodedA, viaLegacy.state), []);
  });
});
