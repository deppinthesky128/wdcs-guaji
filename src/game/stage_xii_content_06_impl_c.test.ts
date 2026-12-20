import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { REALMS } from './data/realms';
import { ITEMS } from './data/items';
import {
  V12_C06_LEGACY_OPTIONAL_RECIPES,
  V12_C06_MAIN_CHAIN_RECIPES,
  V12_C06_ORIGIN_REFINEMENT_RECIPES,
  V12_C06_PERMANENTLY_PROTECTED_ITEM_IDS,
  V12_C06_REGION_BOSS_IDS,
  V12_C06_THREE_ERA_PREP_AUTHORITY,
} from './data/volume12Content06FrozenData';
import {
  V12_C06_MODULE_WIRING,
  V12_C06_STORY_SUBFEATURES,
  reconcileV12C06SaveNormalization,
  resolveV12C06ModuleAccess,
} from './systems/volume12Content06State';
import {
  acceptV12C06Quest,
  buildV12C06CopperCoffinPrepSnapshot,
  completeV12C06Quest,
  computeV12C06ThreeEraMultipliers,
  evaluateV12C06QuestStatus,
  executeV12C06OriginRefinement,
  getV12C06RefinementAndPrepOverview,
  getV12C06RewardBudgetPartition,
  previewV12C06OriginRefinement,
  validateV12C06CopperCoffinPrepSnapshot,
  verifyV12C06OriginRefinementGraphAcyclic,
} from './systems/volume12Content06System';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { isModEnabled } from './systems/modSystem';
import {
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  setActiveSlotSession,
  trySaveGameToSlot,
  type SaveSlotId,
} from './systems/saveSystem';
import { buildDPanelState, PANEL_NOW } from './testHelpers/volume12TerminalPanelFixture';
import { VOLUME12_ALTAR_FINAL_MAP_ID } from './data/volume12WorldData';
import {
  attackAltarSourceNode,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import { Volume12C06StoryPanel } from '../components/Volume12C06StoryPanel';
import type { GameState } from './types';

import frozen21Recipes from '../../docs/design/volume12/content06/frozen/21-origin-refinement-recipe-config.json';

function createTrueEndingC06State(opts?: {
  noCrownAndNoNetherworld?: boolean;
  seed?: number;
}): GameState {
  const s = buildDPanelState(opts?.noCrownAndNoNetherworld ? 'D5' : 'D3').state as GameState;
  s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(s, 'sages', PANEL_NOW + 1_000);
  assert.equal(trig.ok, true);
  for (const idx of [0, 1, 2, 3] as const) {
    const atkRes = attackAltarSourceNode(s, idx, 5e30, PANEL_NOW + 2_000 + idx * 100);
    assert.equal(atkRes.ok, true);
  }
  const bossId = 'v12_boss_plateau_consciousness';
  if (!s.defeatedBosses.includes(bossId)) s.defeatedBosses.push(bossId);
  s.codex = s.codex ?? { monsters: {}, items: [], techniques: [], pets: [] };
  s.codex.monsters[bossId] = Math.max(1, s.codex.monsters[bossId] ?? 0);
  s.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  s.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;
  const endRes = resolveVolume12Ending(s, 'shatter_origin', PANEL_NOW + 8_000);
  assert.equal(endRes.ok, true);
  if (opts?.noCrownAndNoNetherworld) {
    s.inventory = s.inventory.filter(
      (item) => item.itemId !== 'item_v12_netherworld_broken_seal'
    );
  }
  s.lastSavedAt = PANEL_NOW + 10_000 + (opts?.seed ?? 0);
  reconcileV12C06SaveNormalization(s, s.lastSavedAt);
  return s;
}

function grantAllFourRegionBossCertifications(state: GameState): void {
  const c06 = state.volume12!.c06!;
  for (const b of V12_C06_REGION_BOSS_IDS) {
    if (!state.defeatedBosses.includes(b)) state.defeatedBosses.push(b);
    state.codex.monsters[b] = Math.max(1, state.codex.monsters[b] ?? 0);
  }
  for (const z of ['EX-01', 'EX-02', 'EX-03', 'EX-04'] as const) {
    c06.zoneAuth[z].bossDefeatedRecord = true;
    c06.zoneAuth[z].zoneCombat = true;
    c06.zoneAuth[z].purificationIdleCert = true;
  }
  const reqMaps = [
    'map_v12_c06_ex01_ember_plains',
    'map_v12_c06_ex02_ruined_realms_sea',
    'map_v12_c06_ex05_wan_dao_origin_hall',
  ] as const;
  for (const m of reqMaps) {
    if (!c06.visitedMaps!.includes(m)) c06.visitedMaps!.push(m);
  }
  const reqNodes = [
    'node_v12_c06_ex01_m04',
    'node_v12_c06_ex02_m02',
    'node_v12_c06_ex05_m03',
    'node_v12_c06_ex05_m04',
  ];
  for (const n of reqNodes) {
    if (!c06.completedExploreNodes!.includes(n)) c06.completedExploreNodes!.push(n);
  }
  c06.puzzleProgress!['puzzle_v12_c06_01'] = {
    solvedStages: [0, 1, 2, 3],
    completed: true,
    completedAt: PANEL_NOW,
  };
  for (const q of ['EX-Q01', 'EX-Q02', 'EX-Q03']) {
    if (!c06.completedQuests!.includes(q)) c06.completedQuests!.push(q);
  }
  reconcileV12C06SaveNormalization(state, PANEL_NOW);
}

function grantEraEvidence(state: GameState, era: 'past' | 'present' | 'future'): void {
  const c06 = state.volume12!.c06!;
  const cfg = V12_C06_THREE_ERA_PREP_AUTHORITY[era];
  if (!c06.visitedMaps!.includes(cfg.mapId)) c06.visitedMaps!.push(cfg.mapId);
  if (!c06.completedExploreNodes!.includes(cfg.finalNodeId)) {
    c06.completedExploreNodes!.push(cfg.finalNodeId);
  }
  if (!c06.completedQuests!.includes(cfg.questId)) {
    c06.completedQuests!.push(cfg.questId);
  }
  c06.puzzleProgress![cfg.puzzleId] = {
    solvedStages: [0, 1, 2, 3],
    completed: true,
    completedAt: PANEL_NOW,
  };
  reconcileV12C06SaveNormalization(state, PANEL_NOW);
}

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

test('T1 [WP-C00/C01]: IMPL-C module wiring is strictly 7 true / 5 false and preserves stage guardrails', () => {
  const trueKeys = Object.entries(V12_C06_MODULE_WIRING)
    .filter(([, v]) => v)
    .map(([k]) => k)
    .sort();
  const falseKeys = Object.entries(V12_C06_MODULE_WIRING)
    .filter(([, v]) => !v)
    .map(([k]) => k)
    .sort();

  assert.equal(trueKeys.length, 7);
  assert.equal(falseKeys.length, 5);
  assert.deepEqual(trueKeys, [
    'foundationAndSave',
    'mapAndStory',
    'materialExchange',
    'purificationBattle',
    'purificationIdle',
    'regionBoss',
    'threeEraInvestigation',
  ]);
  assert.deepEqual(falseKeys, [
    'achievementBackfill',
    'beyondPillCap',
    'copperCoffinChallenge',
    'terminalEquipment',
    'ui',
  ]);

  assert.equal(V12_C06_STORY_SUBFEATURES.originMaterialExchange, true);
  assert.equal(V12_C06_STORY_SUBFEATURES.threeEraCombatPrepBonus, true);
  assert.equal(REALMS.length, 30);
  assert.ok(V12_C06_PERMANENTLY_PROTECTED_ITEM_IDS.includes('item_v12_netherworld_broken_seal'));

  const state = createTrueEndingC06State();
  assert.equal(resolveV12C06ModuleAccess(state, 'materialExchange').operationAllowed, true);
  assert.equal(resolveV12C06ModuleAccess(state, 'threeEraInvestigation').operationAllowed, true);
  assert.equal(resolveV12C06ModuleAccess(state, 'copperCoffinChallenge').operationAllowed, false);
  assert.equal(resolveV12C06ModuleAccess(state, 'beyondPillCap').operationAllowed, false);
  assert.equal(resolveV12C06ModuleAccess(state, 'terminalEquipment').operationAllowed, false);
  assert.equal(resolveV12C06ModuleAccess(state, 'achievementBackfill').operationAllowed, false);
  assert.equal(resolveV12C06ModuleAccess(state, 'ui').operationAllowed, false);

  const partition = getV12C06RewardBudgetPartition();
  assert.equal(partition.futureReservedOncePoints, 34000);
  assert.equal(partition.wiredOncePoints + partition.futureReservedOncePoints, 100000);
});

test('T2 [WP-C03~C06]: 6 refinement recipes match frozen 21 config and form a zero-arbitrage DAG', () => {
  assert.equal(V12_C06_MAIN_CHAIN_RECIPES.length, 3);
  assert.equal(V12_C06_LEGACY_OPTIONAL_RECIPES.length, 3);
  assert.equal(V12_C06_ORIGIN_REFINEMENT_RECIPES.length, 6);

  const frozenAll = [
    ...frozen21Recipes.mainChainRecipes,
    ...frozen21Recipes.legacyOptionalRecipes,
  ];
  assert.equal(frozenAll.length, 6);

  for (const fr of frozenAll) {
    const prod = V12_C06_ORIGIN_REFINEMENT_RECIPES.find((r) => r.id === fr.id);
    assert.ok(prod, `Missing recipe ${fr.id}`);
    assert.equal(prod.inputId, fr.inputId);
    assert.equal(prod.inputQty, fr.inputQty);
    assert.equal(prod.outputId, fr.outputId);
    assert.equal(prod.outputQty, fr.outputQty);
    assert.equal(prod.unidirectional, true);
    assert.ok(ITEMS[prod.inputId], `Input item ${prod.inputId} must exist in ITEMS`);
    assert.ok(ITEMS[prod.outputId], `Output item ${prod.outputId} must exist in ITEMS`);
    assert.notEqual(prod.inputId, 'item_v12_netherworld_broken_seal');
    assert.notEqual(prod.outputId, 'item_v12_netherworld_broken_seal');
  }

  const dag = verifyV12C06OriginRefinementGraphAcyclic();
  assert.equal(dag.ok, true);
  assert.equal(dag.acyclic, true);
  assert.equal(dag.zeroArbitrage, true);
  assert.equal(dag.recipeCount, 6);
  assert.equal(dag.protectedItemZeroTouch, true);
  assert.ok(dag.topologicalOrder.length >= 6);
});

test('T3 [WP-C07~C10]: All 6 recipes execute atomically across 1/10/100/custom/max with exact preview parity and invalid-input rejection', () => {
  const state = createTrueEndingC06State();
  for (const r of V12_C06_ORIGIN_REFINEMENT_RECIPES) {
    addItemToInventory(state, r.inputId, r.inputQty * 130);
  }

  for (const r of V12_C06_ORIGIN_REFINEMENT_RECIPES) {
    const modes: Array<{ mode: '1' | '10' | '100' | 'custom' | 'max'; customCount?: number; expectedBatch: number }> = [
      { mode: '1', expectedBatch: 1 },
      { mode: '10', expectedBatch: 10 },
      { mode: '100', expectedBatch: 100 },
      { mode: 'custom', customCount: 7, expectedBatch: 7 },
    ];
    for (const m of modes) {
      const beforeIn = getItemCount(state, r.inputId);
      const beforeOut = getItemCount(state, r.outputId);
      const prev = previewV12C06OriginRefinement(state, {
        recipeId: r.id,
        mode: m.mode,
        customCount: m.customCount,
      });
      assert.equal(prev.ok, true, `Preview should pass for ${r.id} mode=${m.mode}`);
      assert.equal(prev.requestedBatches, m.expectedBatch);
      assert.equal(prev.inputRequired, r.inputQty * m.expectedBatch);
      assert.equal(prev.outputProduced, r.outputQty * m.expectedBatch);

      const exec = executeV12C06OriginRefinement(state, {
        recipeId: r.id,
        mode: m.mode,
        customCount: m.customCount,
        now: PANEL_NOW,
      });
      assert.equal(exec.ok, true, `Exec should pass for ${r.id} mode=${m.mode}`);
      assert.equal(exec.batchCount, prev.requestedBatches);
      assert.equal(exec.inputConsumed, prev.inputRequired);
      assert.equal(exec.outputProduced, prev.outputProduced);
      assert.equal(getItemCount(state, r.inputId), beforeIn - prev.inputRequired);
      assert.equal(getItemCount(state, r.outputId), beforeOut + prev.outputProduced);
    }

    const remIn = getItemCount(state, r.inputId);
    const expectedMaxBatch = Math.floor(remIn / r.inputQty);
    assert.ok(expectedMaxBatch >= 1);
    const prevMax = previewV12C06OriginRefinement(state, { recipeId: r.id, mode: 'max' });
    assert.equal(prevMax.ok, true);
    assert.equal(prevMax.requestedBatches, expectedMaxBatch);
    const execMax = executeV12C06OriginRefinement(state, { recipeId: r.id, mode: 'max', now: PANEL_NOW });
    assert.equal(execMax.ok, true);
    assert.equal(execMax.batchCount, expectedMaxBatch);
    assert.equal(getItemCount(state, r.inputId), remIn - expectedMaxBatch * r.inputQty);
  }

  const invSnap = JSON.stringify(state.inventory);
  const badCases = [
    { recipeId: 'unknown_recipe', mode: '1' as const },
    { recipeId: 'rec_c06_essence_to_shard', mode: 'custom' as const, customCount: 0 },
    { recipeId: 'rec_c06_essence_to_shard', mode: 'custom' as const, customCount: -3 },
    { recipeId: 'rec_c06_essence_to_shard', mode: 'custom' as const, customCount: 1.5 },
    { recipeId: 'rec_c06_essence_to_shard', mode: 'custom' as const, customCount: Number.NaN },
    { recipeId: 'rec_c06_essence_to_shard', mode: 'custom' as const, customCount: Number.POSITIVE_INFINITY },
    { recipeId: 'rec_c06_essence_to_shard', mode: 'custom' as const, customCount: Number.MAX_SAFE_INTEGER },
  ];
  for (const bc of badCases) {
    const res = executeV12C06OriginRefinement(state, { ...bc, now: PANEL_NOW });
    assert.equal(res.ok, false);
    assert.equal(res.inputConsumed, 0);
    assert.equal(res.outputProduced, 0);
  }
  assert.equal(JSON.stringify(state.inventory), invSnap);
});

test('T4 [WP-C08~C12]: txId idempotency, full-bag slot-freeing atomicity & netherworld seal permanent protection', () => {
  const state = createTrueEndingC06State();
  state.inventory = [];
  addItemToInventory(state, 'item_v12_netherworld_broken_seal', 1);
  addItemToInventory(state, 'mat_v12_c06_purification_essence', 10);
  addItemToInventory(state, 'mat_v12_c06_primordial_law_crystal', 1);

  const fullFail = executeV12C06OriginRefinement(state, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    txId: 'tx_full_fail_01',
    inventorySlotCap: 3,
    now: PANEL_NOW,
  });
  assert.equal(fullFail.ok, false);
  assert.equal(fullFail.reasonCode, 'INVENTORY_FULL_ROLLBACK');
  assert.equal(getItemCount(state, 'mat_v12_c06_purification_essence'), 10);
  assert.equal(getItemCount(state, 'mat_v12_c06_era_origin_shard'), 0);

  const fullFreeSlotOk = executeV12C06OriginRefinement(state, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: 'custom',
    customCount: 2,
    txId: 'tx_full_freeslot_01',
    inventorySlotCap: 3,
    now: PANEL_NOW,
  });
  assert.equal(fullFreeSlotOk.ok, true);
  assert.equal(fullFreeSlotOk.inputConsumed, 10);
  assert.equal(fullFreeSlotOk.outputProduced, 2);
  assert.equal(getItemCount(state, 'mat_v12_c06_purification_essence'), 0);
  assert.equal(getItemCount(state, 'mat_v12_c06_era_origin_shard'), 2);
  assert.equal(state.inventory.length, 3);

  const replay = executeV12C06OriginRefinement(state, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: 'custom',
    customCount: 2,
    txId: 'tx_full_freeslot_01',
    inventorySlotCap: 3,
    now: PANEL_NOW + 1000,
  });
  assert.equal(replay.ok, true);
  assert.equal(replay.idempotentReplay, true);
  assert.equal(replay.reasonCode, 'IDEMPOTENT_REPLAY');
  assert.equal(replay.inputConsumed, 0);
  assert.equal(replay.outputProduced, 0);
  assert.equal(getItemCount(state, 'mat_v12_c06_era_origin_shard'), 2);

  addItemToInventory(state, 'mat_v12_c06_purification_essence', 10);
  const stackedOk = executeV12C06OriginRefinement(state, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    txId: 'tx_stacked_01',
    inventorySlotCap: 4,
    now: PANEL_NOW + 2000,
  });
  assert.equal(stackedOk.ok, true);
  assert.equal(getItemCount(state, 'mat_v12_c06_purification_essence'), 5);
  assert.equal(getItemCount(state, 'mat_v12_c06_era_origin_shard'), 3);

  assert.equal(getItemCount(state, 'item_v12_netherworld_broken_seal'), 1);
});

test('T5 [WP-C13]: Bad-ending, non-true-ending, in-combat, offline, and mod-disabled boundaries all fail closed', () => {
  const nonTrueEndState = buildDPanelState('D3').state as GameState;
  addItemToInventory(nonTrueEndState, 'mat_v12_c06_purification_essence', 50);
  const nonTrueExec = executeV12C06OriginRefinement(nonTrueEndState, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    now: PANEL_NOW + 9_000,
  });
  assert.equal(nonTrueExec.ok, false);
  const nonTrueSnap = buildV12C06CopperCoffinPrepSnapshot(nonTrueEndState, PANEL_NOW + 9_000);
  assert.equal(nonTrueSnap.eligible, false);
  assert.equal(nonTrueSnap.combinationMask, 0);
  assert.equal(nonTrueSnap.multipliers.outputSuppressMult, 1);

  const combatState = createTrueEndingC06State();
  addItemToInventory(combatState, 'mat_v12_c06_purification_essence', 50);
  combatState.activity = {
    type: 'combat',
    mapId: 'map_v12_c06_ex01_ember_plains',
    monsterId: 'monster_v12_c06_ex01_ash_hound',
    targetTier: 'normal',
    autoContinue: false,
  };
  const combatExec = executeV12C06OriginRefinement(combatState, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    now: PANEL_NOW,
  });
  assert.equal(combatExec.ok, false);
  assert.equal(combatExec.reasonCode, 'COMBAT_ACTIVITY_FORBIDDEN');

  const offlineState = createTrueEndingC06State();
  addItemToInventory(offlineState, 'mat_v12_c06_purification_essence', 50);
  const offlineExec = executeV12C06OriginRefinement(offlineState, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    source: 'offline',
    now: PANEL_NOW,
  });
  assert.equal(offlineExec.ok, false);
  assert.equal(offlineExec.reasonCode, 'OFFLINE_FORBIDDEN');

  const noModState = createTrueEndingC06State();
  addItemToInventory(noModState, 'mat_v12_c06_purification_essence', 50);
  noModState.settings.enabledMods.perfect_zhetian = false;
  assert.equal(isModEnabled(noModState, 'perfect_zhetian'), false);
  const noModExec = executeV12C06OriginRefinement(noModState, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    now: PANEL_NOW,
  });
  assert.equal(noModExec.ok, false);
});

test('T6 [WP-C14~C19]: Three-Era proofs derive strictly from real evidence (closes C06-I0-A01), reject spoofs, verify all 16 masks & immutable snapshot', () => {
  const state = createTrueEndingC06State();
  grantAllFourRegionBossCertifications(state);
  state.volume12!.c06!.threeEraProofs = {
    past: true,
    present: true,
    future: true,
    convergence: true,
  };
  reconcileV12C06SaveNormalization(state, PANEL_NOW);
  assert.deepEqual(state.volume12!.c06!.threeEraProofs, {
    past: false,
    present: false,
    future: false,
    convergence: false,
  });

  const pastCfg = V12_C06_THREE_ERA_PREP_AUTHORITY.past;
  state.volume12!.c06!.visitedMaps!.push(pastCfg.mapId);
  state.volume12!.c06!.completedExploreNodes!.push(pastCfg.finalNodeId);
  state.volume12!.c06!.completedQuests!.push(pastCfg.questId);
  reconcileV12C06SaveNormalization(state, PANEL_NOW);
  assert.equal(state.volume12!.c06!.threeEraProofs.past, false);

  grantEraEvidence(state, 'past');
  assert.equal(state.volume12!.c06!.threeEraProofs.past, true);
  assert.equal(state.volume12!.c06!.threeEraProofs.present, false);
  assert.equal(state.volume12!.c06!.threeEraProofs.future, false);
  assert.equal(state.volume12!.c06!.threeEraProofs.convergence, false);

  for (let mask = 0; mask < 16; mask++) {
    const proofs = {
      past: Boolean(mask & 1),
      present: Boolean(mask & 2),
      future: Boolean(mask & 4),
      convergence: Boolean(mask & 8),
    };
    const res = computeV12C06ThreeEraMultipliers(proofs);
    assert.equal(res.combinationMask, mask);
    assert.equal(res.multipliers.outputSuppressMult, proofs.past ? 0.75 : 1);
    assert.equal(res.multipliers.recoverySuppressMult, proofs.present ? 0.75 : 1);
    assert.equal(res.multipliers.counterDamageMult, proofs.future ? 0.8 : 1);
    assert.equal(res.multipliers.shieldMult, proofs.convergence ? 0.85 : 1);
    assert.equal(res.multipliers.healMult, proofs.convergence ? 0.85 : 1);
  }

  grantEraEvidence(state, 'present');
  grantEraEvidence(state, 'future');
  state.volume12!.c06!.visitedMaps!.push('map_v12_c06_ex05_wan_dao_origin_hall');
  state.volume12!.c06!.completedQuests!.push('EX-Q07');
  reconcileV12C06SaveNormalization(state, PANEL_NOW);

  const snap = buildV12C06CopperCoffinPrepSnapshot(state, PANEL_NOW);
  assert.equal(Object.isFrozen(snap), true);
  assert.equal(Object.isFrozen(snap.proofs), true);
  assert.equal(Object.isFrozen(snap.multipliers), true);
  assert.equal(snap.eligible, true);
  assert.equal(snap.combinationMask, 15);
  assert.equal(snap.multipliers.outputSuppressMult, 0.75);
  assert.equal(snap.multipliers.recoverySuppressMult, 0.75);
  assert.equal(snap.multipliers.counterDamageMult, 0.8);
  assert.equal(snap.multipliers.shieldMult, 0.85);
  assert.equal(snap.multipliers.healMult, 0.85);

  const valid = validateV12C06CopperCoffinPrepSnapshot(snap);
  assert.equal(valid.ok, true);
  assert.equal(valid.errors.length, 0);

  const tamperedMult = {
    ...snap,
    multipliers: { ...snap.multipliers, outputSuppressMult: 0.5 },
  };
  assert.equal(validateV12C06CopperCoffinPrepSnapshot(tamperedMult).ok, false);
  const tamperedSig = { ...snap, signature: 'c06prep_00000000' };
  assert.equal(validateV12C06CopperCoffinPrepSnapshot(tamperedSig).ok, false);

  assert.deepEqual(state.volume12!.c06!.copperCoffin.tierFirstCleared, {
    1: false,
    2: false,
    3: false,
    4: false,
  });
});

test('T7 [WP-C20~C22]: All 6 permutations of EX-Q04/05/06 -> EX-Q07 -> EX-Q08 decouple EX-Q08 (closes C06-IB-A06) without forging Copper Coffin clears', () => {
  const perms: Array<Array<'past' | 'present' | 'future'>> = [
    ['past', 'present', 'future'],
    ['past', 'future', 'present'],
    ['present', 'past', 'future'],
    ['present', 'future', 'past'],
    ['future', 'past', 'present'],
    ['future', 'present', 'past'],
  ];

  for (const order of perms) {
    const state = createTrueEndingC06State();
    grantAllFourRegionBossCertifications(state);
    for (const era of order) {
      grantEraEvidence(state, era);
    }

    assert.equal(acceptV12C06Quest(state, 'EX-Q07', PANEL_NOW).ok, true);
    assert.equal(completeV12C06Quest(state, 'EX-Q07', PANEL_NOW).ok, true);
    assert.equal(state.volume12!.c06!.threeEraProofs.convergence, true);

    state.volume12!.c06!.visitedMaps!.push('map_v12_c06_exb01_copper_coffin_arena');
    reconcileV12C06SaveNormalization(state, PANEL_NOW);

    const q08Status = evaluateV12C06QuestStatus(state, 'EX-Q08');
    assert.equal(q08Status.canAccept, true);
    assert.equal(acceptV12C06Quest(state, 'EX-Q08', PANEL_NOW).ok, true);
    const q08Complete = completeV12C06Quest(state, 'EX-Q08', PANEL_NOW);
    assert.equal(q08Complete.ok, true);
    assert.ok(state.volume12!.c06!.completedQuests!.includes('EX-Q08'));

    assert.deepEqual(state.volume12!.c06!.copperCoffin.tierFirstCleared, {
      1: false,
      2: false,
      3: false,
      4: false,
    });
  }
});

test('T8 [WP-C23]: Combined No-Crown + No-Netherworld 5-seed route completes main-chain refinement, all 4 proofs & EX-Q08', () => {
  const seeds = [202612191, 202612192, 202612193, 202612194, 202612195];
  for (const seed of seeds) {
    const state = createTrueEndingC06State({ noCrownAndNoNetherworld: true, seed });
    assert.equal(getItemCount(state, 'item_v12_netherworld_broken_seal'), 0);

    addItemToInventory(state, 'mat_v12_c06_purification_essence', 80);
    assert.equal(
      executeV12C06OriginRefinement(state, {
        recipeId: 'rec_c06_essence_to_shard',
        mode: 'max',
        now: PANEL_NOW + seed,
      }).outputProduced,
      16
    );
    assert.equal(
      executeV12C06OriginRefinement(state, {
        recipeId: 'rec_c06_shard_to_law',
        mode: 'max',
        now: PANEL_NOW + seed + 1,
      }).outputProduced,
      4
    );
    assert.equal(
      executeV12C06OriginRefinement(state, {
        recipeId: 'rec_c06_law_to_wandao',
        mode: 'max',
        now: PANEL_NOW + seed + 2,
      }).outputProduced,
      1
    );
    assert.equal(getItemCount(state, 'mat_v12_c06_wan_dao_crystal'), 1);

    grantAllFourRegionBossCertifications(state);
    grantEraEvidence(state, 'past');
    grantEraEvidence(state, 'present');
    grantEraEvidence(state, 'future');
    assert.equal(acceptV12C06Quest(state, 'EX-Q07', PANEL_NOW).ok, true);
    assert.equal(completeV12C06Quest(state, 'EX-Q07', PANEL_NOW).ok, true);
    state.volume12!.c06!.visitedMaps!.push('map_v12_c06_exb01_copper_coffin_arena');
    reconcileV12C06SaveNormalization(state, PANEL_NOW);
    assert.equal(acceptV12C06Quest(state, 'EX-Q08', PANEL_NOW).ok, true);
    assert.equal(completeV12C06Quest(state, 'EX-Q08', PANEL_NOW).ok, true);

    const snap = buildV12C06CopperCoffinPrepSnapshot(state, PANEL_NOW + seed);
    assert.equal(snap.combinationMask, 15);
    assert.equal(validateV12C06CopperCoffinPrepSnapshot(snap).ok, true);
  }
});

test('T9 [WP-C24~C26]: 6-slot & WDCS1 roundtrip preservation plus SSR rendering of refinement & threeEraPrep tabs', () => {
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  (globalThis as { localStorage?: Storage }).localStorage = createMemoryStorage();

  try {
    const state = createTrueEndingC06State();
    addItemToInventory(state, 'mat_v12_c06_purification_essence', 25);
    const exec = executeV12C06OriginRefinement(state, {
      recipeId: 'rec_c06_essence_to_shard',
      mode: 'custom',
      customCount: 3,
      txId: 'tx_roundtrip_01',
      now: PANEL_NOW,
    });
    assert.equal(exec.ok, true);

    grantAllFourRegionBossCertifications(state);
    grantEraEvidence(state, 'past');
    grantEraEvidence(state, 'present');
    grantEraEvidence(state, 'future');
    assert.equal(acceptV12C06Quest(state, 'EX-Q07', PANEL_NOW).ok, true);
    assert.equal(completeV12C06Quest(state, 'EX-Q07', PANEL_NOW).ok, true);
    state.volume12!.c06!.visitedMaps!.push('map_v12_c06_exb01_copper_coffin_arena');
    reconcileV12C06SaveNormalization(state, PANEL_NOW);
    assert.equal(acceptV12C06Quest(state, 'EX-Q08', PANEL_NOW).ok, true);
    assert.equal(completeV12C06Quest(state, 'EX-Q08', PANEL_NOW).ok, true);

    const saveNow = PANEL_NOW + 20_000;
    const slots: SaveSlotId[] = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'];
    for (const slot of slots) {
      setActiveSlotSession(slot as never);
      const saved = trySaveGameToSlot(slot, state, { now: saveNow });
      assert.equal(saved.ok, true);
      const loaded = loadSaveSlot(slot, saveNow + 1000);
      assert.equal(loaded.ok, true);
      assert.ok(loaded.state);
      assert.equal(loaded.state.volume12!.c06!.refinementTxHistory?.length, 1);
      assert.equal(loaded.state.volume12!.c06!.refinementTxHistory?.[0]?.txId, 'tx_roundtrip_01');
      assert.equal(loaded.state.volume12!.c06!.threeEraProofs.convergence, true);
      assert.ok(loaded.state.volume12!.c06!.completedQuests!.includes('EX-Q08'));
    }

    const encoded = exportEncryptedSave(state, saveNow);
    assert.ok(encoded.startsWith('WDCS1'));
    const imported = importEncryptedSave(encoded, saveNow);
    assert.equal(imported.ok, true);
    assert.ok(imported.state);
    assert.equal(imported.state.volume12!.c06!.refinementTxHistory?.[0]?.txId, 'tx_roundtrip_01');
    assert.equal(
      buildV12C06CopperCoffinPrepSnapshot(imported.state, saveNow).combinationMask,
      15
    );

    const overview = getV12C06RefinementAndPrepOverview(state);
    assert.equal(overview.recipes.length, 6);

    const htmlRef = renderToStaticMarkup(
      React.createElement(Volume12C06StoryPanel, {
        state,
        isTerminalReadOnly: false,
        initialSubTab: 'refinement',
      })
    );
    assert.ok(htmlRef.includes('v12-c06-refinement-tab'));
    assert.ok(htmlRef.includes('永久保护锁'));
    for (const r of V12_C06_ORIGIN_REFINEMENT_RECIPES) {
      assert.ok(htmlRef.includes(`v12-c06-recipe-${r.id}`));
    }

    const htmlPrep = renderToStaticMarkup(
      React.createElement(Volume12C06StoryPanel, {
        state,
        isTerminalReadOnly: false,
        initialSubTab: 'threeEraPrep',
      })
    );
    assert.ok(htmlPrep.includes('v12-c06-three-era-prep-tab'));
    assert.ok(htmlPrep.includes('组合掩码：15/15'));
    assert.ok(htmlPrep.includes(overview.prepSnapshot.signature));
  } finally {
    (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
  }
});
