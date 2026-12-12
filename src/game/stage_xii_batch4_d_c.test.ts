import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { ITEMS } from './data/items';
import { CRAFTING_RECIPES } from './data/skills';
import {
  VOLUME12_BATCH4_D_KEY_EQUIPMENT_ITEMS,
  VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES,
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_ITEMS,
  VOLUME12_MONSTERS,
  VOLUME12_R29_MULTIPLIER_CEILINGS,
  VOLUME12_RECIPES,
} from './data/volume12WorldData';
import { EquipmentSlot, GameState, InventoryItem, ItemRarity, Volume12AuthorityLevel } from './types';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { advanceGame, startCraftingActivity } from './systems/engine';
import { startTimedExploration } from './systems/explorationSystem';
import {
  V12_PROTECTED_RING_ITEM_IDS,
  V12_RING_AUTO_EQUIP_PRIORITY,
  addItemToInventory,
  autoEquipBestGear,
  equipInventoryItem,
  getItemCount,
  isProtectedRingItemId,
  resolveEquipmentTargetSlot,
} from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import {
  createInitialGameState,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { evaluateV12GearMultiplier, evaluateV12PanelMultipliers, evaluateV12SysMultiplier } from './systems/v12ScalingSystem';
import {
  checkV12RecipeAuthority,
  enterVolume12,
  equipV12ResonanceInscription,
  evaluateV12CombatMechFactor,
  settleV12CorruptionExposure,
  syncVolume12Progress,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';

const TEST_NOW = 1_700_600_000_000;
const originalLocalStorageDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');

function installMockLocalStorage(): void {
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => (store.has(key) ? store.get(key)! : null),
      setItem: (key: string, value: string) => {
        store.set(key, String(value));
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
      key: (index: number) => Array.from(store.keys())[index] ?? null,
      get length() {
        return store.size;
      },
    },
  });
}

afterEach(() => {
  if (originalLocalStorageDescriptor) {
    Object.defineProperty(globalThis, 'localStorage', originalLocalStorageDescriptor);
  } else {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

function createPreparedV12State(label: string, targetAuthority: Volume12AuthorityLevel): GameState {
  const state = createInitialGameState(label, { now: TEST_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, TEST_NOW + 1_000);
  assert.equal(entered.ok, true, entered.message);
  if (targetAuthority !== 'P0') {
    testPrepareV12AuthorityEvidenceUpTo(state, targetAuthority);
  }
  syncVolume12Progress(state, TEST_NOW + 2_000);
  return state;
}

function grantH04CoreReturnEvidence(state: GameState): void {
  const exp = state.exploration!;
  for (const id of [
    'node_v12_h01_gate_survey',
    'node_v12_h02_legion_roster',
    'node_v12_h03_transport_pipeline',
    'node_v12_h04_decode_revival_proof',
    'node_v12_h04_netherworld_core_conduit',
  ]) {
    if (!exp.completedNodes.includes(id)) exp.completedNodes.push(id);
  }
  exp.puzzles['puz_v12_netherworld_archive_decode'] = {
    puzzleId: 'puz_v12_netherworld_archive_decode',
    currentStage: 1,
    hintsUnlocked: 0,
    solved: true,
    attempts: 1,
    perfectClear: false,
  };
  if (!state.defeatedBosses.includes('v12_boss_netherworld_sovereign')) {
    state.defeatedBosses.push('v12_boss_netherworld_sovereign');
  }
  grantPlotFlag(state, 'flag_v12_netherworld_evidence_verified');
  grantPlotFlag(state, 'flag_v12_netherworld_returned_to_core');
  grantPlotFlag(state, 'flag_v12_netherworld_chain_complete');
  syncVolume12Progress(state, TEST_NOW + 2_500);
}

function makeGearInstance(
  itemId: string,
  rarity: ItemRarity = 'primordial',
  enhanceLevel = 0,
  affixCount = 0
): InventoryItem {
  return {
    uid: `dc_gear_${itemId}_${rarity}_${enhanceLevel}_${affixCount}_${Math.random().toString(36).slice(2, 7)}`,
    itemId,
    quantity: 1,
    rarity,
    locked: false,
    enhanceLevel,
    affixes: Array.from({ length: affixCount }, (_, idx) => ({
      id: `dc_af_${idx}`,
      stat: (['atk', 'def', 'maxHp', 'critRate'] as const)[idx % 4],
      value: 10,
      label: `词缀${idx + 1}`,
    })),
  };
}

describe('Stage XII-BATCH4-D-C｜五件关键装备、打造配方与戒指槽安全保护', () => {
  it('D-C-01: Five key V12 equipment items (3 T2 + 2 T3) and recipes match frozen specs with zero residue dependency', () => {
    const itemEntries = Object.values(VOLUME12_BATCH4_D_KEY_EQUIPMENT_ITEMS);
    assert.equal(itemEntries.length, 5);
    assert.equal(Object.keys(VOLUME12_ITEMS).length, 19);
    assert.equal(VOLUME12_RECIPES.length, 6);
    assert.equal(VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES.length, 5);

    const expectedItems: Array<{
      id: string;
      name: string;
      tier: 2 | 3;
      slot: EquipmentSlot;
      reqLevel: number;
      reqAuth: Volume12AuthorityLevel;
      materials: string[];
    }> = [
      {
        id: 'eq_v12_t2_abyss_gaze_crown',
        name: 'V12-T2·深渊洞微冠',
        tier: 2,
        slot: 'helmet',
        reqLevel: 97,
        reqAuth: 'P5',
        materials: ['mat_v12_core_black_gold', 'mat_v12_grey_fog_wood'],
      },
      {
        id: 'eq_v12_t2_nether_account_ring',
        name: 'V12-T2·幽冥归流戒',
        tier: 2,
        slot: 'ring2',
        reqLevel: 97,
        reqAuth: 'P6',
        materials: ['mat_v12_soul_sand', 'mat_v12_burial_iron', 'mat_v12_star_vein_gold'],
      },
      {
        id: 'eq_v12_t2_samsara_purify_belt',
        name: 'V12-T2·净世束心带',
        tier: 2,
        slot: 'belt',
        reqLevel: 96,
        reqAuth: 'P4',
        materials: ['mat_v12_grey_fog_wood', 'herb_v12_soul_calming_grass'],
      },
      {
        id: 'eq_v12_t3_primal_shatter_gauntlets',
        name: 'V12-T3·震源裂岳腕',
        tier: 3,
        slot: 'gloves',
        reqLevel: 99,
        reqAuth: 'P7',
        materials: ['mat_v12_core_black_gold', 'mat_v12_fiend_bone_shard'],
      },
      {
        id: 'eq_v12_t3_celestial_origin_pendant',
        name: 'V12-T3·源初共鸣珏',
        tier: 3,
        slot: 'necklace',
        reqLevel: 99,
        reqAuth: 'P8',
        materials: ['mat_v12_core_black_gold', 'mat_v12_star_vein_gold'],
      },
    ];

    const t2Count = itemEntries.filter((x) => x.v12GearResonanceTier === 2).length;
    const t3Count = itemEntries.filter((x) => x.v12GearResonanceTier === 3).length;
    assert.equal(t2Count, 3);
    assert.equal(t3Count, 2);

    const t2WeaponAtk = ITEMS['eq_v12_t2_ten_fiends_halberd'].baseStats!.atk!;
    const t3WeaponAtk = ITEMS['eq_v12_t3_jidao_origin_sword'].baseStats!.atk!;

    for (const exp of expectedItems) {
      const def = ITEMS[exp.id];
      assert.ok(def, `Missing ITEMS entry for ${exp.id}`);
      assert.equal(def.name, exp.name);
      assert.equal(def.v12GearResonanceTier, exp.tier);
      assert.equal(def.slot, exp.slot);
      assert.equal(def.reqRealmIndex, 29);
      assert.equal(def.rarity, 'primordial');

      const sameTierWeaponAtk = exp.tier === 2 ? t2WeaponAtk : t3WeaponAtk;
      const itemAtk = def.baseStats?.atk ?? 0;
      assert.ok(
        itemAtk <= sameTierWeaponAtk * 0.25 + 1e-9,
        `${exp.id} atk ${itemAtk} exceeds 25% of same-tier weapon ${sameTierWeaponAtk}`
      );

      const recipe = CRAFTING_RECIPES.find((r) => r.outputItemId === exp.id);
      assert.ok(recipe, `Missing CRAFTING_RECIPES entry for ${exp.id}`);
      assert.equal(recipe.skillId, 'artifactForging');
      assert.equal(recipe.reqLevel, exp.reqLevel);
      assert.equal(recipe.requiredV12Authority, exp.reqAuth);
      const ingIds = recipe.ingredients.map((i) => i.itemId);
      assert.deepEqual(ingIds, exp.materials);
      assert.equal(ingIds.includes(VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID), false);
    }

    assert.equal(VOLUME12_DAO_TRACE_REWARD_SOURCES.length, 72);
  });

  it('D-C-02: Enforces R29, skill level, authority, and H04 coreReturnVerified gates with zero material loss on rejection', () => {
    const base = createPreparedV12State('DC-02', 'P3');
    base.skills.artifactForging.level = 99;
    for (const rec of VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES) {
      for (const ing of rec.ingredients) {
        addItemToInventory(base, ing.itemId, 50);
      }
    }
    const bagSnapshot = new Map<string, number>();
    for (const rec of VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES) {
      for (const ing of rec.ingredients) {
        bagSnapshot.set(ing.itemId, getItemCount(base, ing.itemId));
      }
    }

    // 1. P3 fails all 5 (belt requires P4..pendant requires P8)
    for (const rec of VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES) {
      assert.equal(startCraftingActivity(base, rec.id, TEST_NOW + 3_000).ok, false);
    }

    // 2. Forged authority level without real evidence fails
    base.volume12!.authorityLevel = 'P8';
    for (const rec of VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES) {
      assert.equal(checkV12RecipeAuthority(base, rec).ok, false);
      assert.equal(startCraftingActivity(base, rec.id, TEST_NOW + 3_100).ok, false);
    }
    syncVolume12Progress(base, TEST_NOW + 3_200);

    // 3. R28 or lower rejects
    const r28 = createPreparedV12State('DC-02-R28', 'P8');
    r28.skills.artifactForging.level = 99;
    for (const rec of VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES) {
      for (const ing of rec.ingredients) addItemToInventory(r28, ing.itemId, 20);
    }
    r28.realmIndex = 28;
    for (const rec of VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES) {
      assert.equal(startCraftingActivity(r28, rec.id, TEST_NOW + 3_300).ok, false);
    }

    // 4. Insufficient skill level rejects at P8
    const lowSkill = createPreparedV12State('DC-02-LowSkill', 'P8');
    lowSkill.skills.artifactForging.level = 95;
    for (const rec of VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES) {
      for (const ing of rec.ingredients) addItemToInventory(lowSkill, ing.itemId, 20);
      assert.equal(startCraftingActivity(lowSkill, rec.id, TEST_NOW + 3_400).ok, false);
    }

    // 5. Missing ingredients rejects cleanly with zero consumption
    const noMat = createPreparedV12State('DC-02-NoMat', 'P8');
    noMat.skills.artifactForging.level = 99;
    assert.equal(startCraftingActivity(noMat, 'craft_v12_t3_primal_shatter_gauntlets', TEST_NOW + 3_500).ok, false);

    // 6. P6 ring checks both flag_v12_netherworld_returned_to_core AND real coreReturnVerified (anti-spoof)
    const p6NoH04 = createPreparedV12State('DC-02-P6NoH04', 'P6');
    p6NoH04.skills.artifactForging.level = 97;
    const ringRecipe = VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES.find(
      (r) => r.id === 'craft_v12_t2_nether_account_ring'
    )!;
    for (const ing of ringRecipe.ingredients) addItemToInventory(p6NoH04, ing.itemId, 20);
    // Spoof flag + cached coreReturnVerified without completing real H01-H04 nodes/puzzle/boss/conduit -> rejected!
    grantPlotFlag(p6NoH04, 'flag_v12_netherworld_returned_to_core');
    p6NoH04.volume12!.netherworldDarkLine!.coreReturnVerified = true;
    assert.equal(checkV12RecipeAuthority(p6NoH04, ringRecipe).ok, false);
    assert.equal(startCraftingActivity(p6NoH04, ringRecipe.id, TEST_NOW + 3_600).ok, false);

    // Offline crafting with invalid authority must also reject with zero deduction & zero output
    p6NoH04.activity = {
      type: 'crafting',
      recipeId: ringRecipe.id,
      skillId: 'artifactForging',
      progressSec: 0,
    };
    calculateAndApplyOfflineProgress(p6NoH04, 120, { now: TEST_NOW + 120_000, rng: () => 0.5 });
    assert.equal(getItemCount(p6NoH04, 'eq_v12_t2_nether_account_ring'), 0);
    assert.equal(getItemCount(p6NoH04, 'mat_v12_soul_sand'), 20);

    // Real H04 completion at P6 (without P7!) unlocks ring recipe cleanly!
    grantH04CoreReturnEvidence(p6NoH04);
    assert.equal(p6NoH04.volume12?.authorityLevel, 'P6');
    assert.equal(checkV12RecipeAuthority(p6NoH04, ringRecipe).ok, true);

    for (const [itemId, count] of bagSnapshot.entries()) {
      assert.equal(getItemCount(base, itemId), count);
    }
  });

  it('D-C-03: Legitimate online & offline crafting produces enhanceLevel=0 gear once and survives save/load/migration', () => {
    installMockLocalStorage();
    const state = createPreparedV12State('DC-03', 'P8');
    grantH04CoreReturnEvidence(state);
    state.skills.artifactForging.level = 99;

    // Craft belt online via real startCraftingActivity + advanceGame (using exact 1x ingredient stock -> crafts exactly once)
    const beltRecipe = VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES.find(
      (r) => r.id === 'craft_v12_t2_samsara_purify_belt'
    )!;
    for (const ing of beltRecipe.ingredients) addItemToInventory(state, ing.itemId, ing.count);
    assert.equal(startCraftingActivity(state, beltRecipe.id, TEST_NOW + 5_000).ok, true);
    for (let i = 0; i < 25; i += 1) {
      advanceGame(state, 0.5, { now: TEST_NOW + 5_500 + i * 500, rng: () => 0.99 });
    }
    assert.equal(getItemCount(state, 'eq_v12_t2_samsara_purify_belt'), 1);
    for (const ing of beltRecipe.ingredients) assert.equal(getItemCount(state, ing.itemId), 0);
    const beltEntry = state.inventory.find((i) => i.itemId === 'eq_v12_t2_samsara_purify_belt')!;
    assert.equal(beltEntry.enhanceLevel ?? 0, 0);

    // Craft remaining 4 (crown, P6 ring, gauntlets, pendant) via offline settlement with exact 1x ingredient stock
    const remainingRecipes = VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES.filter(
      (r) => r.id !== 'craft_v12_t2_samsara_purify_belt'
    );
    let dcCraftNow = TEST_NOW + 60_000;
    for (const rec of remainingRecipes) {
      for (const ing of rec.ingredients) {
        addItemToInventory(state, ing.itemId, ing.count);
      }
      state.activity = {
        type: 'crafting',
        recipeId: rec.id,
        skillId: 'artifactForging',
        progressSec: 0,
      };
      calculateAndApplyOfflineProgress(state, 60, { now: dcCraftNow, rng: () => 0.99 });
      dcCraftNow += 61_000;
      assert.equal(getItemCount(state, rec.outputItemId), 1);
      const crafted = state.inventory.find((i) => i.itemId === rec.outputItemId)!;
      assert.equal(crafted.enhanceLevel ?? 0, 0);
    }

    // Save/load roundtrip preserves crafted items & unlocked recipes
    assert.equal(trySaveGameToSlot('slot_1', state, { now: dcCraftNow + 10_000 }).ok, true);
    const loaded = loadSaveSlot('slot_1', dcCraftNow + 11_000);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      for (const rec of VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES) {
        assert.equal(getItemCount(loaded.state, rec.outputItemId), 1);
      }
    }
    const reparsed = parseSaveJson(serializeGameStateToJson(state), dcCraftNow + 12_000);
    assert.ok(reparsed);
    for (const rec of VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES) {
      assert.equal(getItemCount(reparsed, rec.outputItemId), 1);
    }
  });

  it('D-C-04: Ring slot priority (ring2->ring5->ring6->ring1->ring3->ring4), no auto-overwrite, protected rings, and explicit override API', () => {
    // 1. Verify exact auto priority order when protected rings occupy ring1/ring3/ring4 or slots empty
    const state = createPreparedV12State('DC-04', 'P8');
    assert.deepEqual(V12_RING_AUTO_EQUIP_PRIORITY, ['ring2', 'ring5', 'ring6', 'ring1', 'ring3', 'ring4']);
    assert.deepEqual(V12_PROTECTED_RING_ITEM_IDS, [
      'eq_v11_beginningless_ring',
      'eq_mod_bone_seal_ring',
      'eq_mod_bone_ruler_ring',
    ]);
    assert.equal(isProtectedRingItemId('eq_v11_beginningless_ring'), true);
    assert.equal(isProtectedRingItemId('eq_mod_bone_seal_ring'), true);
    assert.equal(isProtectedRingItemId('eq_mod_bone_ruler_ring'), true);
    assert.equal(isProtectedRingItemId('eq_v12_t2_nether_account_ring'), false);

    // Pre-equip protected rings in classic slots ring1, ring3, ring4
    state.equipment.ring1 = makeGearInstance('eq_v11_beginningless_ring');
    state.equipment.ring3 = makeGearInstance('eq_mod_bone_seal_ring');
    state.equipment.ring4 = makeGearInstance('eq_mod_bone_ruler_ring');

    const rNether = addItemToInventory(state, 'eq_v12_t2_nether_account_ring', 1, {
      rarityOverride: 'primordial',
    })!;
    const rAsc1 = addItemToInventory(state, 'eq_asc_t9_ring1', 1, { rarityOverride: 'primordial' })!;
    const rAsc2 = addItemToInventory(state, 'eq_asc_t8_ring1', 1, { rarityOverride: 'primordial' })!;
    const rExtra = addItemToInventory(state, 'eq_jade_ring', 1, { rarityOverride: 'primordial' })!;

    // Compatibility 2-arg calls must fill ring2 -> ring5 -> ring6
    const e1 = equipInventoryItem(state, rNether.uid);
    assert.equal(e1.ok, true);
    assert.equal(e1.slot, 'ring2');

    const e2 = equipInventoryItem(state, rAsc1.uid);
    assert.equal(e2.ok, true);
    assert.equal(e2.slot, 'ring5');

    const e3 = equipInventoryItem(state, rAsc2.uid);
    assert.equal(e3.ok, true);
    assert.equal(e3.slot, 'ring6');

    // All 6 ring slots now full; resolveEquipmentTargetSlot MUST return null (never 'ring1')
    assert.equal(resolveEquipmentTargetSlot(state, 'ring2'), null);
    assert.equal(resolveEquipmentTargetSlot(state, 'ring1'), null);

    // Auto-equip AND allowProtectedOverride without explicit targetSlot MUST reject with zero side effects
    const invLenBefore = state.inventory.length;
    const eqBefore = structuredClone(state.equipment);
    const statsBefore = computeDerivedStats(state);

    const blockedAuto = equipInventoryItem(state, rExtra.uid);
    assert.equal(blockedAuto.ok, false);
    assert.ok(blockedAuto.reason && blockedAuto.reason.length > 0);
    const blockedNoTarget = equipInventoryItem(state, rExtra.uid, { allowProtectedOverride: true });
    assert.equal(blockedNoTarget.ok, false);

    assert.equal(state.inventory.length, invLenBefore);
    assert.deepEqual(state.equipment, eqBefore);
    assert.equal(computeDerivedStats(state).atk, statsBefore.atk);

    // Low-realm order also skips ring5/ring6 until unlocked (at realmIndex 1, only ring1/ring2 unlocked -> fills ring2 then ring1, never ring3..ring6)
    const lowRealm = createInitialGameState('DC-04-LowRealm', { now: TEST_NOW });
    lowRealm.realmIndex = 1;
    const lr1 = addItemToInventory(lowRealm, 'eq_copper_ring', 1)!;
    const lr2 = addItemToInventory(lowRealm, 'eq_jade_ring', 1)!;
    const lr3 = addItemToInventory(lowRealm, 'eq_copper_ring', 1)!;
    assert.equal(equipInventoryItem(lowRealm, lr1.uid).slot, 'ring2');
    assert.equal(equipInventoryItem(lowRealm, lr2.uid).slot, 'ring1');
    assert.equal(equipInventoryItem(lowRealm, lr3.uid).ok, false);
    // Explicit targetSlot on locked ring slot rejects cleanly
    assert.equal(equipInventoryItem(lowRealm, lr3.uid, { targetSlot: 'ring5' }).ok, false);

    // autoEquipBestGear MUST keep protected rings pinned and never evict them even if higher-ATK bag ring exists
    const highBagRing = addItemToInventory(state, 'eq_v12_t2_nether_account_ring', 1, {
      rarityOverride: 'primordial',
    })!;
    autoEquipBestGear(state);
    assert.equal(state.equipment.ring1?.itemId, 'eq_v11_beginningless_ring');
    assert.equal(state.equipment.ring3?.itemId, 'eq_mod_bone_seal_ring');
    assert.equal(state.equipment.ring4?.itemId, 'eq_mod_bone_ruler_ring');
    // Explicit targetSlot on ordinary ring slot (ring5) succeeds without allowProtectedOverride
    const prevRing5Uid = state.equipment.ring5!.uid;
    const repOrdinary = equipInventoryItem(state, rExtra.uid, { targetSlot: 'ring5' });
    assert.equal(repOrdinary.ok, true);
    assert.equal(repOrdinary.slot, 'ring5');
    assert.equal(state.equipment.ring5?.itemId, 'eq_jade_ring');
    assert.ok(state.inventory.some((i) => i.uid === prevRing5Uid));

    // Explicit targetSlot on protected ring1/ring3/ring4 WITHOUT allowProtectedOverride MUST reject with 0 side effects
    const rNewBag = addItemToInventory(state, 'eq_asc_t9_ring1', 1, { rarityOverride: 'primordial' })!;
    assert.equal(equipInventoryItem(state, rNewBag.uid, { targetSlot: 'ring1' }).ok, false);
    assert.equal(equipInventoryItem(state, rNewBag.uid, { targetSlot: 'ring3' }).ok, false);
    assert.equal(equipInventoryItem(state, rNewBag.uid, { targetSlot: 'ring4' }).ok, false);
    assert.equal(state.equipment.ring1?.itemId, 'eq_v11_beginningless_ring');
    assert.equal(state.equipment.ring3?.itemId, 'eq_mod_bone_seal_ring');
    assert.equal(state.equipment.ring4?.itemId, 'eq_mod_bone_ruler_ring');

    // Invalid slot or type mismatch must reject with 0 side effects
    assert.equal(
      equipInventoryItem(state, rNewBag.uid, { targetSlot: 'helmet' }).ok,
      false
    );
    assert.equal(
      equipInventoryItem(state, rNewBag.uid, { targetSlot: 'bogus_slot' as EquipmentSlot }).ok,
      false
    );
    const glovesItem = addItemToInventory(state, 'eq_v12_t3_primal_shatter_gauntlets', 1)!;
    assert.equal(equipInventoryItem(state, glovesItem.uid, { targetSlot: 'ring2' }).ok, false);
    // Original non-ring equip (2 args) still equips cleanly into 'gloves'
    const nonRingRes = equipInventoryItem(state, glovesItem.uid);
    assert.equal(nonRingRes.ok, true);
    assert.equal(nonRingRes.slot, 'gloves');

    // Explicit targetSlot + allowProtectedOverride: true overrides protected ring1 safely & returns old ring to bag
    const explicitOverride = equipInventoryItem(state, rNewBag.uid, {
      targetSlot: 'ring1',
      allowProtectedOverride: true,
    });
    assert.equal(explicitOverride.ok, true);
    assert.equal(explicitOverride.slot, 'ring1');
    assert.equal(state.equipment.ring1?.itemId, 'eq_asc_t9_ring1');
    assert.ok(state.inventory.some((i) => i.itemId === 'eq_v11_beginningless_ring'));
  });

  it('D-C-05: Production evaluateV12GearMultiplier matches R1 matrix and strictly obeys M_gear<=12.5 & M_panel<=6075 with zero D-D leakage', () => {
    const state = createPreparedV12State('DC-05', 'P8');
    grantH04CoreReturnEvidence(state);

    const equipSet = (slots: Record<string, string>, enh = 0, aff = 0) => {
      state.equipment = {};
      for (const [slot, id] of Object.entries(slots)) {
        state.equipment[slot as EquipmentSlot] = makeGearInstance(id, 'primordial', enh, aff);
      }
      return {
        gear: evaluateV12GearMultiplier(state),
        panel: evaluateV12PanelMultipliers(state),
      };
    };

    const s1 = equipSet(
      {
        weapon: 'eq_jidao_ash_spear',
        top: 'eq_xiandi_eternal_robe',
        shoulder: 'eq_jidao_origin_armor',
        necklace: 'eq_beyond_origin_talisman',
        cloak: 'eq_beyond_origin_warcloak',
        shoes: 'eq_beyond_origin_greaves',
        ring1: 'eq_v11_beginningless_ring',
        ring3: 'eq_mod_bone_seal_ring',
        ring4: 'eq_mod_bone_ruler_ring',
      },
      0,
      0
    );
    assert.equal(s1.gear.mGear, 3.0119);
    assert.equal(s1.gear.contributingSlots, 9);
    assert.equal(s1.gear.balancedRoleBonus, 1.5);

    const s2 = equipSet(
      {
        weapon: 'eq_v12_t3_jidao_origin_sword',
        top: 'eq_v12_t3_ancestor_crown_armor',
        cloak: 'eq_v12_t2_fiends_guard_cloak',
        shoes: 'eq_v12_t3_void_step_greaves',
      },
      0,
      0
    );
    assert.equal(s2.gear.mGear, 4.7977);

    const legacy5AndExisting4 = {
      weapon: 'eq_v12_t3_jidao_origin_sword',
      top: 'eq_v12_t3_ancestor_crown_armor',
      cloak: 'eq_v12_t2_fiends_guard_cloak',
      shoes: 'eq_v12_t3_void_step_greaves',
      shoulder: 'eq_jidao_origin_armor',
      necklace: 'eq_beyond_origin_talisman',
      ring1: 'eq_v11_beginningless_ring',
      ring3: 'eq_mod_bone_seal_ring',
      ring4: 'eq_mod_bone_ruler_ring',
    };
    assert.equal(equipSet(legacy5AndExisting4, 0, 0).gear.mGear, 5.0821);
    assert.equal(equipSet(legacy5AndExisting4, 0, 4).gear.mGear, 6.4725);

    const nineV12AndFourLegacy = {
      weapon: 'eq_v12_t3_jidao_origin_sword',
      top: 'eq_v12_t3_ancestor_crown_armor',
      cloak: 'eq_v12_t2_fiends_guard_cloak',
      shoes: 'eq_v12_t3_void_step_greaves',
      helmet: 'eq_v12_t2_abyss_gaze_crown',
      ring2: 'eq_v12_t2_nether_account_ring',
      belt: 'eq_v12_t2_samsara_purify_belt',
      gloves: 'eq_v12_t3_primal_shatter_gauntlets',
      necklace: 'eq_v12_t3_celestial_origin_pendant',
      shoulder: 'eq_jidao_origin_armor',
      ring1: 'eq_v11_beginningless_ring',
      ring3: 'eq_mod_bone_seal_ring',
      ring4: 'eq_mod_bone_ruler_ring',
    };
    const s4a = equipSet(nineV12AndFourLegacy, 0, 0);
    assert.equal(s4a.gear.mGear, 7.4595);
    assert.equal(s4a.gear.contributingSlots, 13);
    const s4b = equipSet(nineV12AndFourLegacy, 0, 4);
    assert.equal(s4b.gear.mGear, 10.13);

    const full19 = {
      ...nineV12AndFourLegacy,
      bottom: 'eq_asc_t9_bottom',
      earring: 'eq_asc_t9_earring',
      eyewear: 'eq_asc_t9_eyewear',
      medal: 'eq_asc_t9_medal',
      ring5: 'eq_asc_t9_ring1',
      ring6: 'eq_asc_t8_ring1',
    };
    const s5a = equipSet(full19, 0, 0);
    assert.equal(s5a.gear.mGear, 7.8007);
    assert.equal(s5a.gear.contributingSlots, 19);
    const s5b = equipSet(full19, 0, 4);
    assert.equal(s5b.gear.mGear, 10.655);
    assert.ok(s5b.gear.mGear <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_GEAR_MAX);
    assert.ok(s5b.panel.mPanel <= VOLUME12_R29_MULTIPLIER_CEILINGS.M_PANEL_MAX);

    const s6 = equipSet(full19, 15, 4);
    assert.equal(s6.gear.mGear, 12.5);
    assert.ok(s6.panel.mPanel <= 6075);

    // Zero premature D-D runtime leakage (stats/corruption/explore speed/combat η_mech/M_sys)
    const bareState = createPreparedV12State('DC-05-Bare', 'P8');
    grantH04CoreReturnEvidence(bareState);
    const gearedState = createPreparedV12State('DC-05-Geared', 'P8');
    grantH04CoreReturnEvidence(gearedState);
    for (const [slot, id] of Object.entries({
      helmet: 'eq_v12_t2_abyss_gaze_crown',
      ring2: 'eq_v12_t2_nether_account_ring',
      belt: 'eq_v12_t2_samsara_purify_belt',
      gloves: 'eq_v12_t3_primal_shatter_gauntlets',
      necklace: 'eq_v12_t3_celestial_origin_pendant',
    })) {
      gearedState.equipment[slot as EquipmentSlot] = makeGearInstance(id, 'primordial', 0, 0);
    }
    equipV12ResonanceInscription(gearedState, 'slot_explore', 'insc_exp_veil_step');
    equipV12ResonanceInscription(gearedState, 'slot_combat', 'insc_cmb_ancestor_counter');

    assert.equal(evaluateV12SysMultiplier(gearedState).mSys, evaluateV12SysMultiplier(bareState).mSys);
    assert.equal(
      settleV12CorruptionExposure(gearedState, 20, 'xii_h04_samsara_source_chamber', {
        isOffline: false,
        now: TEST_NOW + 30_000,
      }).delta,
      settleV12CorruptionExposure(bareState, 20, 'xii_h04_samsara_source_chamber', {
        isOffline: false,
        now: TEST_NOW + 30_000,
      }).delta
    );
    const mechBare = evaluateV12CombatMechFactor(
      bareState,
      VOLUME12_MONSTERS['v12_boss_core_palace_emperor']
    );
    const mechGeared = evaluateV12CombatMechFactor(
      gearedState,
      VOLUME12_MONSTERS['v12_boss_core_palace_emperor']
    );
    // Batch4-D-D activates eq_v12_t3_celestial_origin_pendant (-0.04 defenseTakenMult when 3 slots unlocked & >=2 equipped)
    assert.equal(mechGeared.offenseMult, mechBare.offenseMult);
    assert.equal(mechGeared.defenseTakenMult, Number((mechBare.defenseTakenMult - 0.04).toFixed(4)));

    bareState.currentMapId = 'xii_m01_wan_hun_ferry';
    gearedState.currentMapId = 'xii_m01_wan_hun_ferry';
    if (!bareState.unlockedMaps.includes('xii_m01_wan_hun_ferry')) bareState.unlockedMaps.push('xii_m01_wan_hun_ferry');
    if (!gearedState.unlockedMaps.includes('xii_m01_wan_hun_ferry')) gearedState.unlockedMaps.push('xii_m01_wan_hun_ferry');
    assert.equal(startTimedExploration(bareState, 'node_v12_m01_ferry_anomaly', TEST_NOW + 40_000).ok, true);
    assert.equal(startTimedExploration(gearedState, 'node_v12_m01_ferry_anomaly', TEST_NOW + 40_000).ok, true);
    assert.deepEqual(gearedState.exploration!.activeTimers, bareState.exploration!.activeTimers);

    // Verify protected legacy ring native values are preserved untouched
    assert.equal(ITEMS['eq_v11_beginningless_ring'].v11Bonuses?.weirdDmgPct, 0.17);
    assert.equal(ITEMS['eq_mod_bone_seal_ring'].baseStats?.atk, 1.2e16);
    assert.equal(ITEMS['eq_mod_bone_ruler_ring'].baseStats?.atk, 1.5e16);
  });
});
