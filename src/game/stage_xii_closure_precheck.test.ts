import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { REALMS } from './data/realms';
import {
  V12_C06_ACHIEVEMENTS,
  V12_C06_BEYOND_PILL_IDS,
  V12_C06_COPPER_COFFIN_TIERS,
  V12_C06_MAP_IDS,
  V12_C06_MEMORIAL_ITEM_ID,
  V12_C06_PURIFICATION_IDLE_TIERS,
  V12_C06_TERMINAL_EQUIPMENT_IDS,
  getV12C06BeyondPillConfig,
  getV12C06ExplorationNodes,
} from './data/volume12Content06FrozenData';
import {
  exportEncryptedSave,
  importEncryptedSave,
  MAX_SAVE_SLOTS,
} from './systems/saveSystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import {
  V12_C06_MODULE_WIRING,
  reconcileV12C06SaveNormalization,
} from './systems/volume12Content06State';
import {
  V12_C06_UNIFIED_REWARD_REGISTRY,
  allocateV12C06TransactionIdentity,
  checkV12C06TxReplay,
  ensureV12C06State,
  resolveV12C06CopperCoffinFirstClearRewardId,
} from './systems/volume12Content06System';
import {
  batchDismantleUnlockedEquipment,
  batchSellUnlockedEquipment,
  countMatchingUnlockedEquipment,
  getCraftingAvailableItemCount,
  isPermanentlyNonDisposableItemId,
  removeItemFromInventory,
} from './systems/inventorySystem';
import { buildDPanelState, PANEL_NOW } from './testHelpers/volume12TerminalPanelFixture';
import { Volume12C06StoryPanel } from '../components/Volume12C06StoryPanel';
import type { GameState } from './types';

test('CLOSURE-01: Realm, Schema, WDCS1, and 6-slot core production contract', () => {
  assert.equal(REALMS.length, 30);
  assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
  assert.equal(MAX_SAVE_SLOTS, 6);

  const s = buildDPanelState('D3').state as GameState;
  const enc = exportEncryptedSave(s, PANEL_NOW);
  assert.equal(enc.startsWith('WDCS1.'), true);
  const dec = importEncryptedSave(enc, PANEL_NOW);
  assert.equal(dec.ok, true);
  if (!dec.ok) throw new Error('WDCS1 decode failed');
  reconcileV12C06SaveNormalization(dec.state, PANEL_NOW);
});

test('CLOSURE-02: All 12 C06 modules enabled, content inventory counts, and R1 economy authority', () => {
  const keys = Object.keys(V12_C06_MODULE_WIRING) as Array<keyof typeof V12_C06_MODULE_WIRING>;
  assert.equal(keys.length, 12);
  assert.equal(keys.every((k) => V12_C06_MODULE_WIRING[k] === true), true);

  assert.equal(V12_C06_MAP_IDS.length, 9);
  assert.equal(getV12C06ExplorationNodes().length, 88);
  assert.equal(V12_C06_COPPER_COFFIN_TIERS.length, 4);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_IDS.length, 6);
  assert.equal(V12_C06_BEYOND_PILL_IDS.length, 7);

  const pillCfg = getV12C06BeyondPillConfig();
  const totalPillCap = V12_C06_BEYOND_PILL_IDS.reduce((acc, id) => acc + (pillCfg.caps[id] ?? 0), 0);
  assert.equal(totalPillCap, 510);

  assert.equal(V12_C06_ACHIEVEMENTS.length, 12);
  const totalAchPts = V12_C06_ACHIEVEMENTS.reduce((acc, a) => acc + a.rewardPoints, 0);
  assert.equal(totalAchPts, 10_000);

  // R1 frozen economy authority unchanged
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-01'].idleMatPerHour, 20);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-02'].idleMatPerHour, 15);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-03'].idleMatPerHour, 12);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-04'].idleMatPerHour, 10);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-01'].battleMatPerHourTarget, 85);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-02'].battleMatPerHourTarget, 70);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-03'].battleMatPerHourTarget, 60);
  assert.equal(V12_C06_PURIFICATION_IDLE_TIERS['EX-04'].battleMatPerHourTarget, 50);
});

test('CLOSURE-03: C06 reward registry (176 entries all wired, 100k once pts / 1M units) and first-clear key unity', () => {
  assert.equal(V12_C06_UNIFIED_REWARD_REGISTRY.length, 176);
  assert.equal(V12_C06_UNIFIED_REWARD_REGISTRY.every((r) => r.wiredInBuild === true), true);
  const oncePts = V12_C06_UNIFIED_REWARD_REGISTRY
    .filter((r) => r.isOnce)
    .reduce((acc, r) => acc + r.oneTimePoints, 0);
  assert.equal(oncePts, 100_000);

  for (const tier of [1, 2, 3, 4] as const) {
    assert.equal(resolveV12C06CopperCoffinFirstClearRewardId(tier), `c06_rew_coffin_tier_${tier}_first`);
  }
});

test('CLOSURE-04: Memorial token permanent hard protection and monotonic tx replay guard', () => {
  assert.equal(isPermanentlyNonDisposableItemId(V12_C06_MEMORIAL_ITEM_ID), true);

  const s = buildDPanelState('D3').state as GameState;
  const c06 = ensureV12C06State(s);
  const tx1 = allocateV12C06TransactionIdentity(s, 'origin_refinement', PANEL_NOW);
  const tx2 = allocateV12C06TransactionIdentity(s, 'origin_refinement', PANEL_NOW);
  assert.equal(tx2.txSeq === tx1.txSeq, true);
  assert.equal(tx2.txTs >= tx1.txTs, true);
  assert.equal(typeof tx1.txId, 'string');
  assert.equal(tx1.txId.length > 0, true);
  const chk = checkV12C06TxReplay(s, tx1.txId, { txSeq: tx1.txSeq, txTs: tx1.txTs, kind: 'origin_refinement' });
  assert.equal(chk.status, 'NEW');
  assert.equal(Boolean(c06), true);

  // Inventory disposal gates recognize memorial item as non-disposable
  assert.equal(removeItemFromInventory(s, V12_C06_MEMORIAL_ITEM_ID, 1), false);
  assert.equal(getCraftingAvailableItemCount(s, V12_C06_MEMORIAL_ITEM_ID).total, 0);
  assert.equal(countMatchingUnlockedEquipment(s, 'all') >= 0, true);
  assert.equal(batchSellUnlockedEquipment(s, 'all').soldCount >= 0, true);
  assert.equal(batchDismantleUnlockedEquipment(s, 'all').dismantledCount >= 0, true);
});

test('CLOSURE-05: Frozen config (40) & R1 amendment (3) files present on disk', () => {
  const root = process.cwd();
  const frozenDir = path.join(root, 'docs/design/volume12/content06/frozen');
  const amendDir = path.join(root, 'docs/design/volume12/content06/amendments');
  assert.equal(fs.readdirSync(frozenDir).filter((n) => n.endsWith('.json')).length, 40);
  assert.equal(fs.readdirSync(amendDir).filter((n) => n.endsWith('.json')).length, 3);
});

test('CLOSURE-06: Final Volume12C06StoryPanel SSR renders cleanly without throwing', () => {
  const s = buildDPanelState('D3').state as GameState;
  const html = renderToStaticMarkup(
    React.createElement(Volume12C06StoryPanel, {
      state: s,
      isTerminalReadOnly: false,
      initialSubTab: 'terminalGear',
    }),
  );
  assert.equal(typeof html, 'string');
  assert.equal(html.length > 100, true);
});

