import test from 'node:test';
import assert from 'node:assert/strict';

import {
  getElementCombatMultiplier,
  getSpiritRootCultivationBonus,
  rollSpiritRoots,
} from './systems/elementSystem';
import { computeDerivedStats, getUnlockedRingCount } from './systems/statsSystem';
import {
  addItemToInventory,
  equipInventoryItem,
  getItemCount,
  sellInventoryItem,
  unequipSlot,
} from './systems/inventorySystem';
import {
  allocateAttributePoint,
  attemptRealmBreakthrough,
  checkBreakthroughRequirements,
} from './systems/realmSystem';
import { startCombatActivity } from './systems/combatSystem';
import {
  startCraftingActivity,
  startCultivatingActivity,
  startGatheringActivity,
  tickGame,
} from './systems/engine';
import { calculateAndApplyOfflineProgress, MAX_OFFLINE_SECONDS } from './systems/offlineSystem';
import { createInitialGameState, exportSaveJson, parseSaveJson } from './systems/saveSystem';
import { claimQuestReward, notifyQuestEvent } from './systems/questSystem';

const fixedRng = () => 0.25;

test('initial state boots in mortal stage with starter items and quests', () => {
  const state = createInitialGameState('林轩', 1000);
  assert.equal(state.stage, 'mortal');
  assert.equal(state.realmIndex, 0);
  assert.equal(state.playerName, '林轩');
  assert.ok(getItemCount(state, 'eq_bamboo_sword') >= 1);
  assert.ok(state.quests['q_main_1_first_weapon']);
  const stats = computeDerivedStats(state);
  assert.ok(stats.maxHp > 100);
  assert.ok(stats.atk > 10);
});

test('equipping starter sword raises attack and completes first quest', () => {
  const state = createInitialGameState('林轩', 1000);
  const beforeAtk = computeDerivedStats(state).atk;
  const sword = state.inventory.find((i) => i.itemId === 'eq_bamboo_sword');
  assert.ok(sword);

  const res = equipInventoryItem(state, sword.uid);
  assert.equal(res.ok, true);
  assert.equal(res.slot, 'weapon');
  notifyQuestEvent(state, { type: 'equip', slot: 'weapon' });

  const afterAtk = computeDerivedStats(state).atk;
  assert.ok(afterAtk > beforeAtk);
  assert.equal(state.quests['q_main_1_first_weapon'].status, 'completed');

  const claim = claimQuestReward(state, 'q_main_1_first_weapon');
  assert.equal(claim.ok, true);
  assert.equal(state.quests['q_main_1_first_weapon'].status, 'claimed');
  assert.ok(state.quests['q_main_2_bamboo_hunt']);
});

test('five elements overcoming and spirit root cultivation synergy work as designed', () => {
  assert.equal(getElementCombatMultiplier('metal', 'wood').multiplier, 1.22);
  assert.equal(getElementCombatMultiplier('wood', 'metal').multiplier, 0.88);
  assert.equal(getElementCombatMultiplier('water', 'wood').multiplier, 1.0);

  const roots = rollSpiritRoots(fixedRng);
  assert.ok(roots.length >= 1 && roots.length <= 5);

  const bonus = getSpiritRootCultivationBonus({
    awakened: true,
    roots: [
      { element: 'wood', quality: 'high', purity: 60 },
      { element: 'fire', quality: 'high', purity: 60 },
    ],
    spiritQi: 500,
    maxSpiritQi: 1000,
    spiritStones: 10,
  });
  // Wood generates Fire -> synergy bonus applies
  assert.ok(bonus > 2.0);
});

test('auto-combat kills wild rabbit, grants xp/copper/loot, and updates codex', () => {
  const state = createInitialGameState('林轩', 1000);
  const sword = state.inventory.find((i) => i.itemId === 'eq_bamboo_sword')!;
  equipInventoryItem(state, sword.uid);

  const start = startCombatActivity(state, 'bamboo_forest', 'wild_rabbit', true);
  assert.equal(start.ok, true);

  const copperBefore = state.copper;
  let killed = false;
  for (let i = 0; i < 60; i++) {
    const ev = tickGame(state, 0.25, fixedRng);
    if (ev.killed) {
      killed = true;
      break;
    }
  }
  assert.equal(killed, true);
  assert.ok(state.copper > copperBefore);
  assert.ok(state.statsTracker.totalKills >= 1);
  assert.equal(state.codex.monsters['wild_rabbit'], 1);
});

test('gathering and crafting consume materials, grant skill & mastery XP, and create output', () => {
  const state = createInitialGameState('林轩', 1000);
  const gStart = startGatheringActivity(state, 'mine_copper');
  assert.equal(gStart.ok, true);

  // Tick enough seconds to mine multiple times
  for (let i = 0; i < 40; i++) {
    tickGame(state, 0.5, fixedRng);
  }
  const oreCount = getItemCount(state, 'ore_copper');
  assert.ok(oreCount >= 3);
  assert.ok((state.mastery['mine_copper']?.xp ?? 0) > 0 || (state.mastery['mine_copper']?.level ?? 1) > 1);

  // Craft copper ring (needs 3 copper ore, forging Lv.3 -> boost forging Lv.3 for test)
  state.skills.forging.level = 3;
  const cStart = startCraftingActivity(state, 'forge_copper_ring');
  assert.equal(cStart.ok, true);

  for (let i = 0; i < 15; i++) {
    tickGame(state, 0.5, fixedRng);
  }
  assert.ok(getItemCount(state, 'eq_copper_ring') >= 1);
  assert.ok(state.statsTracker.totalCrafted >= 1);
});

test('realm breakthrough validates requirements, unlocks maps & ring slots, and supports mortal-to-immortal ascension', () => {
  const state = createInitialGameState('林轩', 1000);
  const initialCheck = checkBreakthroughRequirements(state);
  assert.equal(initialCheck.canBreakthrough, false);

  // Meet requirements for realmIndex 1 (淬体境·三重)
  state.cultivationXp = 500;
  allocateAttributePoint(state, 'boneRoot', 5);
  allocateAttributePoint(state, 'strength', 5); // Wait: unspent is 5 so add extra points to reach 32 sum
  state.baseAttributes.strength += 5;
  state.skills.internalQi.level = 3;
  addItemToInventory(state, 'herb_blood_grass', 3);

  const readyCheck = checkBreakthroughRequirements(state);
  assert.equal(readyCheck.canBreakthrough, true);
  const br = attemptRealmBreakthrough(state, fixedRng);
  assert.equal(br.ok, true);
  assert.equal(state.realmIndex, 1);
  assert.ok(state.unlockedMaps.includes('blackwind_camp'));

  // Test Mortal -> Immortal ascension at realmIndex 12 (武道天人 -> 炼气期)
  state.realmIndex = 12;
  assert.equal(getUnlockedRingCount(state.realmIndex), 6);
  state.cultivationXp = 600000;
  state.defeatedBosses.push('crimson_demon_lord');
  addItemToInventory(state, 'pill_foundation', 1);

  const ascend = attemptRealmBreakthrough(state, fixedRng);
  assert.equal(ascend.ok, true);
  assert.equal(ascend.awakenedImmortal, true);
  assert.equal(state.stage, 'immortal');
  assert.equal(state.spiritRoot.awakened, true);
  assert.ok(state.spiritRoot.roots.length >= 1);
  assert.ok(state.unlockedMaps.includes('spirit_mist_peaks'));
});

test('offline calculation caps at 24h, simulates combat & cultivation, and safely retreats on lethal enemies', () => {
  const state = createInitialGameState('林轩', 1000);
  startCultivatingActivity(state);
  const report = calculateAndApplyOfflineProgress(state, 30 * 3600, fixedRng);
  assert.ok(report);
  assert.equal(report.cappedAt24h, true);
  assert.equal(report.durationSec, MAX_OFFLINE_SECONDS);
  assert.ok(report.cultivationGained > 0);

  // Lethal combat test -> should retreat safely instead of dying infinitely
  state.unlockedMaps.push('crimson_mountain');
  startCombatActivity(state, 'crimson_mountain', 'crimson_demon_lord', true);
  const combatReport = calculateAndApplyOfflineProgress(state, 3600, fixedRng);
  assert.ok(combatReport);
  assert.equal(combatReport.retreatedSafely, true);
  assert.equal(state.currentMapId, 'novice_village');
  assert.ok(state.currentHp >= 1);
});

test('save export and import round-trip preserves full state, unequip and sell work', () => {
  const state = createInitialGameState('叶尘', 1000);
  const sword = state.inventory.find((i) => i.itemId === 'eq_bamboo_sword')!;
  equipInventoryItem(state, sword.uid);
  assert.equal(unequipSlot(state, 'weapon'), true);

  const meat = state.inventory.find((i) => i.itemId === 'food_roast_meat')!;
  const sell = sellInventoryItem(state, meat.uid, 2);
  assert.equal(sell.ok, true);
  assert.ok(sell.copperGained > 0);

  const json = exportSaveJson(state);
  const restored = parseSaveJson(json);
  assert.ok(restored);
  assert.equal(restored.playerName, '叶尘');
  assert.equal(restored.copper, state.copper);
  assert.equal(parseSaveJson('not-valid-json'), null);
});
