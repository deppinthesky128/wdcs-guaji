import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getRealmByIndex } from './data/realms';
import { MONSTERS } from './data/maps';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  getDisplayMonster,
  getModToggleLockStatus,
  isModEnabled,
  MOD_TOGGLE_REALM_LOCK_CONFIG,
} from './systems/modSystem';
import { createInitialGameState } from './systems/saveSystem';

test('Mod Realm Lock Config: locks disabling enabled Mod only strictly above realmIndex 22 (真仙)', () => {
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.enabled, true);
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex, 22);
  assert.equal(getRealmByIndex(MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex).majorName, '真仙');
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.lockDisableWhenEnabled, true);
  assert.equal(MOD_TOGGLE_REALM_LOCK_CONFIG.allowEnableWhenDisabled, true);
});

test('Mod Realm Lock: realms <= 22 (including 真仙 index 22) allow free ON/OFF hot-toggling', () => {
  for (const rIdx of [0, 14, 22]) {
    const s = createInitialGameState(`自由切换_${rIdx}`, 1_700_000_000_000);
    s.realmIndex = rIdx;
    assert.equal(toggleModPack(s, 'perfect_zhetian', true).ok, true);
    assert.equal(isModEnabled(s, 'perfect_zhetian'), true);
    assert.equal(getModToggleLockStatus(s, 'perfect_zhetian', false).locked, false);
    assert.equal(toggleModPack(s, 'perfect_zhetian', false).ok, true);
    assert.equal(isModEnabled(s, 'perfect_zhetian'), false);
  }
});

test('Mod Realm Lock: when realmIndex > 22 and Mod is enabled, disabling is blocked and trial boss stays calibrated', () => {
  for (const rIdx of [23, 24, 27, 28, 29]) {
    const s = createInitialGameState(`禁关_${rIdx}`, 1_700_000_000_000);
    s.realmIndex = 22;
    assert.equal(toggleModPack(s, 'perfect_zhetian', true).ok, true);
    s.realmIndex = rIdx;

    const lockStatus = getModToggleLockStatus(s, 'perfect_zhetian', false);
    assert.equal(lockStatus.locked, true);
    assert.equal(lockStatus.lockAfterRealmIndex, 22);
    assert.equal(lockStatus.currentRealmIndex, rIdx);
    assert.match(lockStatus.reason ?? '', /真仙/);

    const res = toggleModPack(s, 'perfect_zhetian', false);
    assert.equal(res.ok, false);
    assert.match(res.message, /真仙/);
    assert.equal(isModEnabled(s, 'perfect_zhetian'), true, 'Mod must stay enabled when locked');

    // Trial boss (e.g. anlan_projection) remains globally calibrated and cannot be downgraded to vanilla to cheese breakthrough
    const calibratedBoss = getDisplayMonster(s, 'anlan_projection');
    assert.ok(calibratedBoss);
    assert.notEqual(calibratedBoss!.hp, MONSTERS['anlan_projection'].hp);
  }
});

test('Mod Realm Lock: when realmIndex > 22 and Mod is disabled, player may enable once and is then locked', () => {
  const s = createInitialGameState('未开启一次性启用测试', 1_700_000_000_000);
  s.realmIndex = 23; // 金仙（超越第23个境界真仙）
  assert.equal(isModEnabled(s, 'perfect_zhetian'), false);

  // Disabled -> Enable is allowed
  assert.equal(getModToggleLockStatus(s, 'perfect_zhetian', true).locked, false);
  const enableRes = toggleModPack(s, 'perfect_zhetian', true);
  assert.equal(enableRes.ok, true);
  assert.equal(isModEnabled(s, 'perfect_zhetian'), true);

  // Once enabled above 真仙, subsequent disable is strictly blocked
  assert.equal(getModToggleLockStatus(s, 'perfect_zhetian', false).locked, true);
  const disableRes = toggleModPack(s, 'perfect_zhetian', false);
  assert.equal(disableRes.ok, false);
  assert.equal(isModEnabled(s, 'perfect_zhetian'), true);

  // Same-state idempotent toggle(true) remains safe
  const repeatEnable = toggleModPack(s, 'perfect_zhetian', true);
  assert.equal(repeatEnable.ok, true);
});
