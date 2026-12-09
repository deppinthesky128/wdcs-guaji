import assert from 'node:assert/strict';
import { test } from 'node:test';
import { EXPLORATION_NODES } from './data/explorationData';
import { MONSTERS } from './data/maps';
import { getRealmByIndex } from './data/realms';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { addItemToInventory } from './systems/inventorySystem';
import {
  freezeModRealmStatusOnBreakthrough,
  getDisplayMonster,
  getModToggleLockStatus,
  isModEnabled,
  MOD_TOGGLE_REALM_LOCK_CONFIG,
  normalizeModRealmFreezeState,
} from './systems/modSystem';
import { attemptRealmBreakthrough } from './systems/realmSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  exportSaveJson,
  importEncryptedSave,
  parseSaveJson,
} from './systems/saveSystem';

function prepareTrueImmortalReadyForGoldenBreakthrough(name: string, modEnabled: boolean) {
  const s = createInitialGameState(name, { now: 1_700_000_000_000 });
  s.stage = 'immortal';
  s.spiritRoot.awakened = true;
  s.realmIndex = 22; // 第23个境界：真仙
  toggleModPack(s, 'perfect_zhetian', modEnabled);
  s.cultivationXp = 100_000_000_000;
  s.bossCategoryKills.zhenxian = 99;
  addItemToInventory(s, 'pill_golden_immortal', 1);
  if (modEnabled) {
    const gateNodes = EXPLORATION_NODES.filter((n) => n.mapId === 'v6_exotic_border_wastes');
    for (const node of gateNodes) {
      if (!s.exploration!.completedNodes.includes(node.id)) {
        s.exploration!.completedNodes.push(node.id);
      }
    }
  }
  return s;
}

test('Scheme B Config: locks both enabling and disabling strictly when realmIndex > 22 (真仙)', () => {
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.enabled, true);
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex, 22);
  assert.equal(getRealmByIndex(MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex).majorName, '真仙');
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.lockDisableWhenEnabled, true);
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.allowEnableWhenDisabled, false);
});

test('Scheme B Tests 1-2: 真仙 (realmIndex=22) and below allow free Mod ON->OFF and OFF->ON toggling', () => {
  for (const rIdx of [0, 14, 22]) {
    const s = createInitialGameState(`真仙自由切换_${rIdx}`, { now: 1_700_000_000_000 });
    s.realmIndex = rIdx;

    // OFF -> ON allowed
    assert.equal(getModToggleLockStatus(s, 'perfect_zhetian', true).locked, false);
    assert.equal(toggleModPack(s, 'perfect_zhetian', true).ok, true);
    assert.equal(isModEnabled(s, 'perfect_zhetian'), true);

    // ON -> OFF allowed
    assert.equal(getModToggleLockStatus(s, 'perfect_zhetian', false).locked, false);
    assert.equal(toggleModPack(s, 'perfect_zhetian', false).ok, true);
    assert.equal(isModEnabled(s, 'perfect_zhetian'), false);

    // Confirm unfrozen record
    assert.equal(s.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'unfrozen');
  }
});

test('Scheme B Tests 3 & 5: Breakthrough 真仙->金仙 with Mod ON freezes permanently as frozen_enabled and blocks disable', () => {
  const s = prepareTrueImmortalReadyForGoldenBreakthrough('金仙冻结开', true);
  assert.equal(s.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'unfrozen');

  const bt = attemptRealmBreakthrough(s);
  assert.equal(bt.ok, true, bt.reason);
  assert.equal(s.realmIndex, 23);

  const freeze = s.modConfig.installedMods.perfect_zhetian.realmFreeze;
  assert.ok(freeze);
  assert.equal(freeze!.status, 'frozen_enabled');
  assert.equal(freeze!.frozenAtRealmIndex, 23);
  assert.equal(typeof freeze!.frozenAtTimestamp, 'number');

  // Cannot disable once frozen_enabled
  const lockStatus = getModToggleLockStatus(s, 'perfect_zhetian', false);
  assert.equal(lockStatus.locked, true);
  assert.equal(lockStatus.freezeStatus, 'frozen_enabled');

  const res = toggleModPack(s, 'perfect_zhetian', false);
  assert.equal(res.ok, false);
  assert.equal(isModEnabled(s, 'perfect_zhetian'), true);

  // Calibrated boss stays calibrated
  const boss = getDisplayMonster(s, 'anlan_projection');
  assert.ok(boss && boss.hp !== MONSTERS['anlan_projection'].hp);
});

test('Scheme B Tests 4 & 6: Breakthrough 真仙->金仙 with Mod OFF freezes permanently as frozen_disabled and blocks enable', () => {
  const s = prepareTrueImmortalReadyForGoldenBreakthrough('金仙冻结关', false);
  assert.equal(isModEnabled(s, 'perfect_zhetian'), false);

  const bt = attemptRealmBreakthrough(s);
  assert.equal(bt.ok, true, bt.reason);
  assert.equal(s.realmIndex, 23);

  const freeze = s.modConfig.installedMods.perfect_zhetian.realmFreeze;
  assert.ok(freeze);
  assert.equal(freeze!.status, 'frozen_disabled');
  assert.equal(freeze!.frozenAtRealmIndex, 23);
  assert.equal(typeof freeze!.frozenAtTimestamp, 'number');

  // Cannot enable once frozen_disabled (Scheme B blocks both directions)
  const lockStatus = getModToggleLockStatus(s, 'perfect_zhetian', true);
  assert.equal(lockStatus.locked, true);
  assert.equal(lockStatus.freezeStatus, 'frozen_disabled');

  const res = toggleModPack(s, 'perfect_zhetian', true);
  assert.equal(res.ok, false);
  assert.equal(isModEnabled(s, 'perfect_zhetian'), false);
});

test('Scheme B Test 7: 仙王(27), 准仙帝(28), 仙帝(29) cannot alter frozen_enabled or frozen_disabled', () => {
  for (const rIdx of [27, 28, 29]) {
    const sOn = prepareTrueImmortalReadyForGoldenBreakthrough(`高境开_${rIdx}`, true);
    assert.equal(attemptRealmBreakthrough(sOn).ok, true);
    sOn.realmIndex = rIdx;
    assert.equal(toggleModPack(sOn, 'perfect_zhetian', false).ok, false);
    assert.equal(isModEnabled(sOn, 'perfect_zhetian'), true);
    assert.equal(sOn.modConfig.installedMods.perfect_zhetian.realmFreeze?.frozenAtRealmIndex, 23);

    const sOff = prepareTrueImmortalReadyForGoldenBreakthrough(`高境关_${rIdx}`, false);
    assert.equal(attemptRealmBreakthrough(sOff).ok, true);
    sOff.realmIndex = rIdx;
    assert.equal(toggleModPack(sOff, 'perfect_zhetian', true).ok, false);
    assert.equal(isModEnabled(sOff, 'perfect_zhetian'), false);
    assert.equal(sOff.modConfig.installedMods.perfect_zhetian.realmFreeze?.frozenAtRealmIndex, 23);
  }
});

test('Scheme B Tests 8-9: Persisted freeze state survives page reload (JSON) and encrypted save export/import', () => {
  // frozen_enabled roundtrip
  const sOn = prepareTrueImmortalReadyForGoldenBreakthrough('导出导入开', true);
  assert.equal(attemptRealmBreakthrough(sOn).ok, true);
  const freezeOnBefore = structuredClone(sOn.modConfig.installedMods.perfect_zhetian.realmFreeze);

  const plainLoadedOn = parseSaveJson(exportSaveJson(sOn, Date.now()), Date.now());
  assert.ok(plainLoadedOn);
  assert.deepEqual(plainLoadedOn!.modConfig.installedMods.perfect_zhetian.realmFreeze, freezeOnBefore);
  assert.equal(toggleModPack(plainLoadedOn!, 'perfect_zhetian', false).ok, false);

  const encResOn = importEncryptedSave(exportEncryptedSave(sOn, Date.now()), Date.now());
  assert.equal(encResOn.ok, true);
  assert.deepEqual(encResOn.state!.modConfig.installedMods.perfect_zhetian.realmFreeze, freezeOnBefore);
  assert.equal(toggleModPack(encResOn.state!, 'perfect_zhetian', false).ok, false);

  // frozen_disabled roundtrip
  const sOff = prepareTrueImmortalReadyForGoldenBreakthrough('导出导入关', false);
  assert.equal(attemptRealmBreakthrough(sOff).ok, true);
  const freezeOffBefore = structuredClone(sOff.modConfig.installedMods.perfect_zhetian.realmFreeze);

  const plainLoadedOff = parseSaveJson(exportSaveJson(sOff, Date.now()), Date.now());
  assert.ok(plainLoadedOff);
  assert.deepEqual(plainLoadedOff!.modConfig.installedMods.perfect_zhetian.realmFreeze, freezeOffBefore);
  assert.equal(toggleModPack(plainLoadedOff!, 'perfect_zhetian', true).ok, false);

  const encResOff = importEncryptedSave(exportEncryptedSave(sOff, Date.now()), Date.now());
  assert.equal(encResOff.ok, true);
  assert.deepEqual(encResOff.state!.modConfig.installedMods.perfect_zhetian.realmFreeze, freezeOffBefore);
  assert.equal(toggleModPack(encResOff.state!, 'perfect_zhetian', true).ok, false);
});

test('Scheme B Tests 10-12: Legacy saves initialize accurately by realm and Mod state', () => {
  // Test 10: Legacy Golden Immortal+ save with Mod ON initializes to frozen_enabled
  const rawLegacyOn = structuredClone(createInitialGameState('旧金仙开', { now: 1_700_000_000_000 })) as unknown as Record<string, any>;
  rawLegacyOn.realmIndex = 23;
  rawLegacyOn.stage = 'immortal';
  rawLegacyOn.settings.enabledMods.perfect_zhetian = true;
  delete rawLegacyOn.modConfig.installedMods.perfect_zhetian.realmFreeze;
  const loadedLegacyOn = parseSaveJson(JSON.stringify(rawLegacyOn), Date.now());
  assert.ok(loadedLegacyOn);
  assert.equal(loadedLegacyOn!.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'frozen_enabled');
  assert.equal(toggleModPack(loadedLegacyOn!, 'perfect_zhetian', false).ok, false);

  // Test 11: Legacy Golden Immortal+ save with Mod OFF initializes to frozen_disabled
  const rawLegacyOff = structuredClone(createInitialGameState('旧金仙关', { now: 1_700_000_000_000 })) as unknown as Record<string, any>;
  rawLegacyOff.realmIndex = 25;
  rawLegacyOff.stage = 'immortal';
  rawLegacyOff.settings.enabledMods.perfect_zhetian = false;
  delete rawLegacyOff.modConfig.installedMods.perfect_zhetian.realmFreeze;
  const loadedLegacyOff = parseSaveJson(JSON.stringify(rawLegacyOff), Date.now());
  assert.ok(loadedLegacyOff);
  assert.equal(loadedLegacyOff!.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'frozen_disabled');
  assert.equal(toggleModPack(loadedLegacyOff!, 'perfect_zhetian', true).ok, false);

  // Test 12: Legacy True Immortal (index 22) save must NOT freeze early and stays toggleable
  const rawLegacy22 = structuredClone(createInitialGameState('旧真仙', { now: 1_700_000_000_000 })) as unknown as Record<string, any>;
  rawLegacy22.realmIndex = 22;
  rawLegacy22.stage = 'immortal';
  rawLegacy22.settings.enabledMods.perfect_zhetian = true;
  delete rawLegacy22.modConfig.installedMods.perfect_zhetian.realmFreeze;
  const loadedLegacy22 = parseSaveJson(JSON.stringify(rawLegacy22), Date.now());
  assert.ok(loadedLegacy22);
  assert.equal(loadedLegacy22!.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'unfrozen');
  assert.equal(toggleModPack(loadedLegacy22!, 'perfect_zhetian', false).ok, true);
  assert.equal(toggleModPack(loadedLegacy22!, 'perfect_zhetian', true).ok, true);
});

test('Scheme B Tests 13-14: Repeated normalization is idempotent and missing/corrupted/tampered freeze fields cannot unlock high-realm Mod', () => {
  const s = prepareTrueImmortalReadyForGoldenBreakthrough('防篡改幂等', false);
  assert.equal(attemptRealmBreakthrough(s).ok, true);
  const firstFreeze = structuredClone(s.modConfig.installedMods.perfect_zhetian.realmFreeze);

  // Test 13: Repeated normalization & breakthrough freeze check keep original freeze metadata untouched
  normalizeModRealmFreezeState(s);
  freezeModRealmStatusOnBreakthrough(s, 'perfect_zhetian', 9_999_999);
  normalizeModRealmFreezeState(s);
  assert.deepEqual(s.modConfig.installedMods.perfect_zhetian.realmFreeze, firstFreeze);

  // Test 14a: Tampering realmFreeze back to 'unfrozen' or invalid value at realmIndex=23 still locks and heals to frozen_disabled
  (s.modConfig.installedMods.perfect_zhetian as unknown as { realmFreeze: unknown }).realmFreeze = {
    status: 'unfrozen',
  };
  assert.equal(getModToggleLockStatus(s, 'perfect_zhetian', true).locked, true);
  assert.equal(toggleModPack(s, 'perfect_zhetian', true).ok, false);
  normalizeModRealmFreezeState(s);
  assert.equal(s.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'frozen_disabled');

  // Test 14b: Deleting realmFreeze entirely at realmIndex=23 still prevents toggling and re-normalizes safely
  delete s.modConfig.installedMods.perfect_zhetian.realmFreeze;
  assert.equal(toggleModPack(s, 'perfect_zhetian', true).ok, false);
  normalizeModRealmFreezeState(s);
  const healedFreeze = (s.modConfig.installedMods.perfect_zhetian as { realmFreeze?: { status?: string } }).realmFreeze;
  assert.equal(healedFreeze?.status, 'frozen_disabled');

  // Test 14c: Tampering settings.enabledMods=true while persisted realmFreeze is frozen_disabled is rejected in-memory & repaired on load
  const tamperedSave = structuredClone(s) as unknown as Record<string, any>;
  tamperedSave.settings.enabledMods.perfect_zhetian = true;
  const reloaded = parseSaveJson(JSON.stringify(tamperedSave), Date.now());
  assert.ok(reloaded);
  assert.equal(reloaded!.modConfig.installedMods.perfect_zhetian.realmFreeze?.status, 'frozen_disabled');
  assert.equal(isModEnabled(reloaded!, 'perfect_zhetian'), false);
  assert.equal(toggleModPack(reloaded!, 'perfect_zhetian', true).ok, false);
});

test('Scheme B Test 15: Rejected toggle leaves Mod state, save state, and entire GameState completely unchanged', () => {
  const sOn = prepareTrueImmortalReadyForGoldenBreakthrough('零变更开启态', true);
  assert.equal(attemptRealmBreakthrough(sOn).ok, true);
  const snapshotOn = structuredClone(sOn);
  const rejectOff = toggleModPack(sOn, 'perfect_zhetian', false);
  assert.equal(rejectOff.ok, false);
  assert.deepEqual(sOn, snapshotOn);

  const sOff = prepareTrueImmortalReadyForGoldenBreakthrough('零变更关闭态', false);
  assert.equal(attemptRealmBreakthrough(sOff).ok, true);
  const snapshotOff = structuredClone(sOff);
  const rejectOn = toggleModPack(sOff, 'perfect_zhetian', true);
  assert.equal(rejectOn.ok, false);
  assert.deepEqual(sOff, snapshotOff);
});
