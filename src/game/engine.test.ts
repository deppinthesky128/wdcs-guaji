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
  autoEquipBestGear,
  batchDismantleUnlockedEquipment,
  batchSellUnlockedEquipment,
  dismantleEquipmentItem,
  equipInventoryItem,
  getItemCount,
  sellInventoryItem,
  unequipSlot,
} from './systems/inventorySystem';
import {
  allocateAttributePoint,
  attemptRealmBreakthrough,
  checkBreakthroughRequirements,
  getAttributeAllocateIncrements,
  getTechniqueUpgradeCost,
  MAX_SINGLE_BASE_ATTRIBUTE,
  MAX_UNSPENT_ATTR_POINTS,
  resolveItemAcquisition,
  sanitizePlayerAttributes,
  useConsumableItem,
} from './systems/realmSystem';
import { checkBossAvailability, startCombatActivity } from './systems/combatSystem';
import {
  advanceGame,
  startCraftingActivity,
  startCultivatingActivity,
  startGatheringActivity,
  startImmortalBranchTraining,
  tickGame,
} from './systems/engine';
import { calculateAndApplyOfflineProgress, MAX_OFFLINE_SECONDS } from './systems/offlineSystem';
import { createInitialGameState, exportSaveJson, parseSaveJson } from './systems/saveSystem';
import {
  claimQuestReward,
  notifyQuestEvent,
  resolveQuestDestination,
  syncUnlockedMaps,
} from './systems/questSystem';
import { REALMS } from './data/realms';
import { CRAFTING_RECIPES, GATHERING_ACTIONS, SKILLS } from './data/skills';
import { MONSTERS } from './data/maps';
import { HISTORICAL_CLUES, WORLD_ERAS } from './data/worldLore';
import { formatCompactCn } from './format';
import {
  claimCharacterInheritance,
  claimCharacterVisitQuest,
  completeCharacterProjection,
  getMapAppearingCharacters,
  interactWithCharacter,
  recordCharacterSideQuestKill,
  startCharacterVisitQuest,
  syncAllWorldLore,
  toggleModPack,
} from './systems/characterAppearanceSystem';
import { getVisibleCodexCharacters } from './systems/characterRevealSystem';
import {
  acceptHistoricalClue,
  discoverHistoricalClue,
  getMapClues,
  investigateAcceptedClueOnMap,
} from './systems/historicalClueSystem';
import {
  getDisplayItem,
  getDisplayMap,
  getDisplayMonster,
  getDisplayRealm,
  getVisibleItems,
  getVisibleMaps,
  getVisibleMonsters,
  getVisibleQuests,
  getVisibleTechniques,
  isModEnabled,
} from './systems/modSystem';
import { evaluatePowerGap } from './systems/powerTierSystem';
import { getVisibleEras } from './systems/timelineUnlockSystem';
import { MAP_LIST } from './data/maps';
import { ITEMS } from './data/items';
import { EXPLORATION_NODES, EXPLORATION_PUZZLES } from './data/explorationData';
import {
  getMapExplorationStatus,
  getNpcExplorationActions,
  getRepeatableNodeStatus,
  interactNpcForExploration,
  investigateExplorationNode,
  isHiddenNodeRevealed,
  isMapABComplete,
  revealPuzzleHint,
  startKunpengAgilityTrial,
  startTimedExploration,
  submitKunpengAgilityWave,
  submitPuzzleAttempt,
  tickExplorationTimers,
  triggerSecretRealmEncounter,
} from './systems/explorationSystem';
import {
  auditCombatPowerCurve,
  auditExplorationGraph,
  auditMaterialSupplyChain,
  getDropPityKey,
  getEffectiveDropChance,
  rollDropWithPity,
} from './systems/pityAndSupplySystem';
import {
  COPPER_COFFIN_RESPAWN_SEC,
  ENDGAME_BOSS_RESPAWN_SEC,
  ENDGAME_MAPS,
  ENDGAME_MONSTERS,
  ENDGAME_TIER_BOSS_IDS,
} from './data/endgameBossData';
import { TAHUA_CHAIN_IDS, TALENT_LIST, TALENT_TIER_ORDER, TALENTS } from './data/talentsData';
import { TECHNIQUES } from './data/techniques';
import {
  canUnlockTalent,
  comprehendTalent,
  countOwnedTalentsByTier,
  getTalentStatBonuses,
  getVisibleTalents,
  grantTalentFromDrop,
  toggleTalentActive,
  unlockTalent,
} from './systems/talentsSystem';
import {
  getImmortalBranchXpPerSec,
  getTotalSkillXpToMax,
  IMMORTAL_BRANCH_TRAIN_SECONDS,
} from './systems/skillSystem';
import {
  cloneStateForSandbox,
  redeemCdkCode,
  runSaveIntegrityAudit,
} from './systems/cdkAndDiagnosticsSystem';
import {
  advanceKunpengStage,
  checkKunpengNextStage,
  getKunpengActiveBonuses,
  KUNPENG_INHERITOR_TITLE,
  syncTenFiendsProgress,
} from './systems/tenFiendsSystem';
import { TEN_FIEND_LIST } from './data/tenFiendsData';
import {
  applyCombatPreset,
  deleteCombatPreset,
  reorderSkillRule,
  saveCombatPreset,
  selectAutoCombatSkill,
  setActiveCombatStyle,
  tryAutoConsumeBuffPill,
  updateAutoCombatStrategy,
  updateSkillRule,
} from './systems/combatBuildSystem';
import { runAllArchetypeSimulations } from './systems/idleSimulatorSystem';
import { KUNPENG_AGILITY_TRIAL_WAVES } from './data/volume2Data';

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

test('advanceGame speed multipliers (1X/2X/5X/10X) scale cultivation and gathering accurately', () => {
  const s1 = createInitialGameState('测试甲', 1000);
  const s10 = createInitialGameState('测试乙', 1000);
  startCultivatingActivity(s1);
  startCultivatingActivity(s10);

  // Run 10 ticks of 0.1s each (= 1s real time)
  for (let i = 0; i < 10; i++) {
    advanceGame(s1, 0.1, 1, fixedRng);
    advanceGame(s10, 0.1, 10, fixedRng);
  }
  assert.ok(s10.cultivationXp > s1.cultivationXp * 9.5);

  const g1 = createInitialGameState('采集甲', 1000);
  const g10 = createInitialGameState('采集乙', 1000);
  startGatheringActivity(g1, 'mine_copper');
  startGatheringActivity(g10, 'mine_copper');

  for (let i = 0; i < 10; i++) {
    advanceGame(g1, 0.1, 1, fixedRng);
    advanceGame(g10, 0.1, 10, fixedRng);
  }
  // 1s at 1X hasn't completed 2.6s mining; 1s at 10X (=10s) completes multiple gathers
  assert.equal(g1.statsTracker.totalGathered, 0);
  assert.ok(g10.statsTracker.totalGathered >= 3);
});

test('autoEquipBestGear equips highest-benefit eligible gear across slots and unlocked rings', () => {
  const state = createInitialGameState('配装侠', 1000);
  state.realmIndex = 1; // Unlocks eq_iron_sword (req 1) and eq_jade_ring (req 1), still blocks eq_silver_sword (req 3)

  // Add multiple weapons (common bamboo sword already in bag) + iron sword + locked-realm silver sword
  addItemToInventory(state, 'eq_copper_blade', 1, { rarityOverride: 'common', rng: fixedRng });
  addItemToInventory(state, 'eq_iron_sword', 1, { rarityOverride: 'rare', rng: fixedRng });
  addItemToInventory(state, 'eq_silver_sword', 1, { rarityOverride: 'epic', rng: fixedRng }); // reqRealmIndex 3 -> ineligible

  // Add 3 rings (only 2 ring slots unlocked at realmIndex 1)
  addItemToInventory(state, 'eq_copper_ring', 1, { rarityOverride: 'common', rng: fixedRng });
  addItemToInventory(state, 'eq_copper_ring', 1, { rarityOverride: 'uncommon', rng: fixedRng });
  addItemToInventory(state, 'eq_jade_ring', 1, { rarityOverride: 'fine', rng: fixedRng });

  const res = autoEquipBestGear(state);
  assert.ok(res.changedCount >= 3);
  assert.ok(res.powerAfter > res.powerBefore);
  // Best eligible weapon is rare eq_iron_sword (not realm-locked eq_silver_sword)
  assert.equal(state.equipment.weapon?.itemId, 'eq_iron_sword');
  // Top 2 rings should occupy ring1 and ring2 (eq_jade_ring + uncommon eq_copper_ring)
  const equippedRingIds = [state.equipment.ring1?.itemId, state.equipment.ring2?.itemId];
  assert.ok(equippedRingIds.includes('eq_jade_ring'));
  assert.ok(equippedRingIds.includes('eq_copper_ring'));
  assert.equal(
    [state.equipment.ring1?.rarity, state.equipment.ring2?.rarity].includes('common'),
    false
  );

  // Calling again when already optimal should perform 0 swaps
  const second = autoEquipBestGear(state);
  assert.equal(second.changedCount, 0);
});

test('dismantle and batch sell equipment respect locked items and rarity scope', () => {
  const state = createInitialGameState('铁匠侠', 1000);
  const lockedSword = addItemToInventory(state, 'eq_copper_blade', 1, {
    rarityOverride: 'common',
    rng: fixedRng,
  })!;
  lockedSword.locked = true;

  const uncommonArmor = addItemToInventory(state, 'eq_wolfskin_armor', 1, {
    rarityOverride: 'uncommon',
    rng: fixedRng,
  })!;
  const fineSword = addItemToInventory(state, 'eq_silver_sword', 1, {
    rarityOverride: 'fine',
    rng: fixedRng,
  })!;

  // Locked item cannot be dismantled
  const failLock = dismantleEquipmentItem(state, lockedSword.uid);
  assert.equal(failLock.ok, false);

  // Single dismantle of uncommon wolfskin armor yields beast hide + forging XP
  const hideBefore = getItemCount(state, 'mat_beast_hide');
  const xpBefore = state.skills.forging.xp;
  const singleRes = dismantleEquipmentItem(state, uncommonArmor.uid);
  assert.equal(singleRes.ok, true);
  assert.ok(getItemCount(state, 'mat_beast_hide') > hideBefore);
  assert.ok(state.skills.forging.xp > xpBefore || state.skills.forging.level > 1);

  // Batch dismantle with 'common' scope dismantles starter eq_bamboo_sword + eq_cloth_robe, spares lockedSword & fineSword
  const bambooBefore = getItemCount(state, 'wood_bamboo');
  const batchDis = batchDismantleUnlockedEquipment(state, 'common');
  assert.equal(batchDis.dismantledCount, 2);
  assert.ok(getItemCount(state, 'wood_bamboo') > bambooBefore);
  assert.ok(state.inventory.some((i) => i.uid === lockedSword.uid));
  assert.ok(state.inventory.some((i) => i.uid === fineSword.uid));

  // Batch sell with 'all' sells remaining unlocked fineSword with rarity-scaled copper, spares lockedSword & food
  const copperBefore = state.copper;
  const batchSell = batchSellUnlockedEquipment(state, 'all');
  assert.equal(batchSell.soldCount, 1);
  assert.ok(batchSell.copperGained > 220); // fine rarity multiplier > 1.0
  assert.equal(state.copper, copperBefore + batchSell.copperGained);
  assert.ok(state.inventory.some((i) => i.uid === lockedSword.uid));
  assert.ok(getItemCount(state, 'food_roast_meat') >= 1);
});

test('resolveQuestDestination routes each quest objective to the right screen and advances multi-step quests', () => {
  const state = createInitialGameState('追踪侠', 1000);

  // Equip quest -> equipment tab
  assert.equal(resolveQuestDestination(state, 'q_main_1_first_weapon')?.tab, 'equipment');

  // Kill quest in unlocked bamboo_forest -> combat tab with bamboo_forest map
  const bambooDest = resolveQuestDestination(state, 'q_main_2_bamboo_hunt');
  assert.equal(bambooDest?.tab, 'combat');
  assert.equal(bambooDest?.mapId, 'bamboo_forest');
  assert.equal(bambooDest?.mapLocked, false);

  // Multi-step gather+craft quest -> starts at skills, advances to crafting once ore gathered
  assert.equal(resolveQuestDestination(state, 'q_side_gather_craft')?.tab, 'skills');
  state.quests['q_side_gather_craft'].progress[0] = 5;
  assert.equal(resolveQuestDestination(state, 'q_side_gather_craft')?.tab, 'crafting');

  // Breakthrough quest -> cultivation tab
  assert.equal(resolveQuestDestination(state, 'q_main_3_realm_break')?.tab, 'cultivation');

  // Boss quest with locked map -> map tab with mapLocked=true; once unlocked -> combat tab
  const lockedBoss = resolveQuestDestination(state, 'q_main_5_immortal_path');
  assert.equal(lockedBoss?.tab, 'map');
  assert.equal(lockedBoss?.mapLocked, true);
  state.unlockedMaps.push('crimson_mountain');
  const unlockedBoss = resolveQuestDestination(state, 'q_main_5_immortal_path');
  assert.equal(unlockedBoss?.tab, 'combat');
  assert.equal(unlockedBoss?.mapId, 'crimson_mountain');
});

test('checkBreakthroughRequirements exposes itemId and resolveItemAcquisition routes directly to sources', () => {
  const state = createInitialGameState('破境侠', 1000);

  // Realm 0 -> 1 requires herb_blood_grass -> routes to skills (herbalism)
  const chk0 = checkBreakthroughRequirements(state);
  const itemRow0 = chk0.checks.find((c) => c.itemId === 'herb_blood_grass');
  assert.ok(itemRow0);
  const routeHerb = resolveItemAcquisition(state, 'herb_blood_grass');
  assert.equal(routeHerb.tab, 'skills');
  assert.equal(routeHerb.skillId, 'herbalism');

  // Realm 1 -> 2 requires pill_body_temper -> routes to crafting (alchemy)
  const routeTemper = resolveItemAcquisition(state, 'pill_body_temper');
  assert.equal(routeTemper.tab, 'crafting');
  assert.equal(routeTemper.skillId, 'alchemy');

  // pill_heaven_mortal -> routes to crafting (alchemy)
  const routeHeaven = resolveItemAcquisition(state, 'pill_heaven_mortal');
  assert.equal(routeHeaven.tab, 'crafting');
  assert.equal(routeHeaven.skillId, 'alchemy');

  // pill_foundation -> directly craftable via alchemy (even before entering immortal stage!)
  const routeFound = resolveItemAcquisition(state, 'pill_foundation');
  assert.equal(routeFound.tab, 'crafting');
  assert.equal(routeFound.skillId, 'alchemy');

  // pill_golden_core -> routes to immortal pillRefining
  const routeGolden = resolveItemAcquisition(state, 'pill_golden_core');
  assert.equal(routeGolden.tab, 'crafting');
  assert.equal(routeGolden.skillId, 'pillRefining');

  // ore_spirit_jade -> directly gatherable via mining
  const routeJade = resolveItemAcquisition(state, 'ore_spirit_jade');
  assert.equal(routeJade.tab, 'skills');
  assert.equal(routeJade.skillId, 'mining');
});

test('exhaustive supply-chain audit: every realm breakthrough item and sub-ingredient is reachable at its realm', () => {
  for (let currentIdx = 0; currentIdx < REALMS.length - 1; currentIdx++) {
    const nextRealm = REALMS[currentIdx + 1];
    const reqItems = nextRealm.breakthroughReq.requiredItems ?? [];
    if (reqItems.length === 0) continue;

    // Simulate a player standing at currentIdx trying to break into nextRealm
    const state = createInitialGameState('审计侠', 1000);
    state.realmIndex = currentIdx;
    state.stage = REALMS[currentIdx].stage;
    if (state.stage === 'immortal') {
      state.spiritRoot.awakened = true;
    }
    // Simulate prerequisite clues/bosses already cleared at or before currentIdx
    for (const clue of HISTORICAL_CLUES) {
      if (clue.minRealmIndex <= currentIdx) {
        state.lore.discoveredClues.push(clue.id);
      }
    }
    if (currentIdx >= 23) {
      state.defeatedBosses.push('exotic_supreme_projection');
    }
    if (currentIdx >= 27) {
      state.defeatedBosses.push('sea_king_remnant');
    }
    syncAllWorldLore(state);
    syncUnlockedMaps(state);

    for (const req of reqItems) {
      const hasGather = GATHERING_ACTIONS.some((a) => a.outputItemId === req.itemId);
      const craftRec = CRAFTING_RECIPES.find((r) => r.outputItemId === req.itemId);
      const canCraftAtStage =
        Boolean(craftRec) &&
        (SKILLS[craftRec!.skillId].stage !== 'immortal' || state.stage === 'immortal');
      const hasUnlockedDrop = Object.values(MONSTERS).some(
        (m) =>
          state.unlockedMaps.includes(m.mapId) && m.drops.some((d) => d.itemId === req.itemId)
      );

      assert.ok(
        hasGather || canCraftAtStage || hasUnlockedDrop,
        `Realm ${nextRealm.fullName} requires ${req.itemId}, which has NO reachable source at realmIndex ${currentIdx}`
      );

      // Every crafting ingredient must also be reachable at currentIdx!
      if (craftRec) {
        for (const ing of craftRec.ingredients) {
          const ingGather = GATHERING_ACTIONS.some((a) => a.outputItemId === ing.itemId);
          const ingDrop = Object.values(MONSTERS).some(
            (m) =>
              state.unlockedMaps.includes(m.mapId) &&
              m.drops.some((d) => d.itemId === ing.itemId)
          );
          assert.ok(
            ingGather || ingDrop,
            `Recipe ${craftRec.id} for ${nextRealm.fullName} needs ${ing.itemId}, which has NO reachable source at realmIndex ${currentIdx}`
          );
        }
      }
    }
  }

  // Verify immortal crafting recipes reject mortal stage and allow immortal stage
  const mortalState = createInitialGameState('凡人测试', 1000);
  addItemToInventory(mortalState, 'ore_spirit_jade', 5);
  addItemToInventory(mortalState, 'herb_fire_lotus', 5);
  addItemToInventory(mortalState, 'mat_demon_core', 5);
  assert.equal(startCraftingActivity(mortalState, 'refine_golden_core').ok, false);

  mortalState.stage = 'immortal';
  assert.equal(startCraftingActivity(mortalState, 'refine_golden_core').ok, true);
});

test('complete 30-realm ladder from 元婴 to 仙帝 satisfies >=5x True Immortal scaling, >100x Quasi-Emperor->Emperor gap, and boss scaling', () => {
  const expectedPostNascentOrder = [
    '元婴期',
    '化神期',
    '炼虚期',
    '合体期',
    '大乘期',
    '渡劫期',
    '真仙',
    '金仙',
    '太乙金仙',
    '大罗金仙',
    '仙尊',
    '仙王',
    '准仙帝',
    '仙帝',
  ];
  assert.equal(REALMS.length, 30);
  const actualSlice = REALMS.slice(16).map((r) => r.majorName);
  assert.deepEqual(actualSlice, expectedPostNascentOrder);

  // From 真仙 (index 22) onward, every breakthrough cultivation XP requirement must be strictly > 5x previous
  for (let i = 22; i < REALMS.length; i++) {
    const prevXp = REALMS[i - 1].breakthroughReq.cultivationXp;
    const currXp = REALMS[i].breakthroughReq.cultivationXp;
    const ratio = currXp / prevXp;
    assert.ok(
      ratio > 5,
      `Expected ${REALMS[i].majorName} / ${REALMS[i - 1].majorName} XP ratio > 5, got ${ratio.toFixed(2)}`
    );
  }

  // 准仙帝 (28) -> 仙帝 (29) must exceed 100x in breakthrough XP AND combat stats
  const quasi = REALMS[28];
  const emperor = REALMS[29];
  assert.ok(emperor.breakthroughReq.cultivationXp / quasi.breakthroughReq.cultivationXp > 100);
  assert.ok(emperor.bonuses.hp / quasi.bonuses.hp > 100);
  assert.ok(emperor.bonuses.atk / quasi.bonuses.atk > 100);
  assert.ok(emperor.bonuses.def / quasi.bonuses.def > 100);

  // Verify high-tier trial bosses scale aggressively so players cannot faceroll (while remaining beatable with prep)
  assert.ok(MONSTERS.anlan_projection.hp > MONSTERS.xiangu_war_remnant.hp * 20);
  assert.ok(MONSTERS.dark_quasi_emperor_echo.hp > MONSTERS.sea_king_remnant.hp * 10);
  assert.ok(MONSTERS.corpse_emperor_remnant.hp > MONSTERS.dark_quasi_emperor_echo.hp * 15);
  assert.ok(MONSTERS.corpse_emperor_remnant.atk > quasi.bonuses.def * 1.5);

  // Compact formatter handles 京 / 兆 cleanly
  assert.equal(formatCompactCn(1_000_000_000_000_000_000), '100.0京');
});

test('anti-spoiler character codex hides Stage-0 legends at start and aura pressure blocks weak players from probing supremes', () => {
  const state = createInitialGameState('初入江湖', 1000);
  toggleModPack(state, 'perfect_zhetian', true);

  // Only Tier-1 village chief should be known at Lv.1; future legends must NOT leak into Codex
  const initialCodex = getVisibleCodexCharacters(state);
  const initialIds = initialCodex.map((c) => c.definition.id);
  assert.ok(initialIds.includes('char_lin_chief'));
  for (const hiddenId of [
    'char_shi_hao',
    'char_willow_god',
    'char_anlan',
    'char_wushi_emperor',
    'char_ruthless_emperor',
    'char_ye_fan',
    'char_duan_de',
    'char_corpse_emperor',
  ]) {
    assert.equal(initialIds.includes(hiddenId), false, `${hiddenId} must stay hidden at start`);
  }

  // Era visibility only shows Mortal + 1 veiled next frontier (must NOT spoil Zhetian)
  const startEras = getVisibleEras(state);
  assert.equal(startEras.length, 2);
  assert.equal(startEras[0].era.id, 'mortal_jianghu');
  assert.equal(startEras[1].era.id, 'luan_gu_wilderness');
  assert.equal(startEras.some((e) => e.era.id === 'zhetian_beidou'), false);

  // Exploring early bamboo fissure triggers iconic Aura Pressure forced retreat & records unknown entity without spoiling true name
  const fissureRes = discoverHistoricalClue(state, 'clue_bamboo_ancient_fissure');
  assert.equal(fissureRes.ok, true);
  assert.ok(fissureRes.pressureEncounter);
  assert.equal(fissureRes.pressureEncounter?.locationLabel, '未知区域 · 太古遗迹深处');
  assert.equal(fissureRes.pressureEncounter?.warningHeadline, '警告：发现无法识别的生命气息');

  const gap = evaluatePowerGap(state, 6);
  assert.equal(gap.suppressed, true);
  assert.equal(gap.canInspectStats, false);
  assert.equal(gap.canChallenge, false);

  // Corpse Emperor is now visible ONLY as masked Stage-1 mystery ('太古石殿中的未知身影'), never revealing true name
  const codexAfter = getVisibleCodexCharacters(state);
  const mysteryEntry = codexAfter.find((c) => c.definition.id === 'char_corpse_emperor');
  assert.ok(mysteryEntry);
  assert.equal(mysteryEntry.currentStage, 1);
  assert.equal(mysteryEntry.stageContent.displayName, '太古石殿中的未知身影');
  assert.equal(mysteryEntry.stageContent.displayName.includes('尸骸仙帝'), false);

  // Attempting to interact with that suppressed entity triggers forced aura pressure retreat
  const probe = interactWithCharacter(state, 'char_corpse_emperor');
  assert.equal(probe.type, 'aura_pressure');
  assert.ok(probe.pressureEncounter);
});

test('progressive era unlock gates Zhetian behind Chaotic Ancient, advances 5-stage character reveals, and enforces dual-gate inheritances', () => {
  const state = createInitialGameState('古史行者', 1000);
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 24; // High realm alone MUST NOT unlock Zhetian without Chaotic Ancient clues & trial boss
  syncAllWorldLore(state);
  assert.equal(state.lore.unlockedEras.includes('zhetian_beidou'), false);

  // Complete Chaotic Ancient clues & imperial pass boss sequentially
  state.lore.discoveredClues.push(
    'clue_novice_sword_scar',
    'clue_mine_immortal_gold',
    'clue_stone_village_willow',
    'clue_baiduan_ten_vicious',
    'clue_xiangu_war_stele',
    'clue_imperial_pass_spear'
  );
  state.defeatedBosses.push('exotic_supreme_projection');
  syncAllWorldLore(state);

  // Now Zhetian Beidou unlocks cleanly along with its forbidden zone map
  assert.equal(state.lore.unlockedEras.includes('luan_gu_wilderness'), true);
  assert.equal(state.lore.unlockedEras.includes('luan_gu_three_thousand'), true);
  assert.equal(state.lore.unlockedEras.includes('luan_gu_sea_of_realms'), true);
  assert.equal(state.lore.unlockedEras.includes('zhetian_beidou'), true);
  assert.ok(state.unlockedMaps.includes('zhetian_forbidden_zones'));

  // Discovering Purple Mountain Bell reveals masked Stage-2 Wushi ('紫山古钟之主') and Stage-2 Duan De ('古墓胖道士')
  const bellRes = discoverHistoricalClue(state, 'clue_purple_mountain_bell');
  assert.equal(bellRes.ok, true);
  const wushiBefore = getVisibleCodexCharacters(state).find(
    (c) => c.definition.id === 'char_wushi_emperor'
  );
  assert.equal(wushiBefore?.stageContent.displayName, '紫山古钟之主');
  const duanBefore = getVisibleCodexCharacters(state).find(
    (c) => c.definition.id === 'char_duan_de'
  );
  assert.equal(duanBefore?.stageContent.displayName, '古墓胖道士');

  // Trying to claim Wushi inheritance early MUST fail due to missing realm/boss/projection gates
  assert.equal(claimCharacterInheritance(state, 'char_wushi_emperor').ok, false);

  // Advance to Immortal King (27), clear projection trial & forbidden zone boss -> claim 《无始经》
  state.realmIndex = 27;
  state.defeatedBosses.push('purple_mountain_ancient_king', 'forbidden_zone_shadow', 'sea_king_remnant');
  state.lore.discoveredClues.push(
    'clue_stone_valley_reincarnation_stele',
    'clue_duande_reincarnation_seal',
    'clue_sea_dam_footprints',
    'clue_forbidden_ghost_mask',
    'clue_ultimate_ancient_land'
  );
  syncAllWorldLore(state);

  const proj = completeCharacterProjection(state, 'char_wushi_emperor');
  assert.equal(proj.ok, true);
  const inherit = claimCharacterInheritance(state, 'char_wushi_emperor');
  assert.equal(inherit.ok, true);
  assert.ok(state.techniques['tech_wushi_scripture']);

  // Duan De reveals his true cross-era identity at Stage 5
  const duanFinal = getVisibleCodexCharacters(state).find(
    (c) => c.definition.id === 'char_duan_de'
  );
  assert.equal(duanFinal?.currentStage, 5);
  assert.ok(duanFinal?.stageContent.displayName.includes('渡劫天尊'));

  // Backward compatibility: legacy save without `lore` parses and initializes cleanly
  const legacyRaw = JSON.parse(exportSaveJson(state));
  delete legacyRaw.lore;
  const migrated = parseSaveJson(JSON.stringify(legacyRaw));
  assert.ok(migrated);
  assert.ok(migrated.lore.unlockedEras.includes('mortal_jianghu'));
  assert.equal(WORLD_ERAS.length, 6);
});

test('vanilla default mode keeps Perfect World & Zhetian Mod Pack OFF with zero IP leakage and full 30-realm progression', () => {
  const state = createInitialGameState('纯粹武者', 1000);
  assert.equal(isModEnabled(state, 'perfect_zhetian'), false);

  // No map clues, no appearing legend characters, and Mod techniques are hidden
  assert.equal(getMapClues(state, 'novice_village').length, 0);
  assert.equal(getMapClues(state, 'bamboo_forest').length, 0);
  assert.equal(getMapAppearingCharacters(state, 'novice_village').length, 0);
  assert.equal(discoverHistoricalClue(state, 'clue_novice_sword_scar').ok, false);

  const visibleTechIds = getVisibleTechniques(state).map((t) => t.id);
  for (const modTechId of [
    'tech_kunpeng_art',
    'tech_willow_method',
    'tech_wushi_scripture',
    'tech_swallow_heaven',
    'tech_six_reincarnation',
  ]) {
    assert.equal(visibleTechIds.includes(modTechId), false, `${modTechId} must stay hidden in vanilla`);
  }

  // Zero crossover IP keywords across all vanilla display maps, monsters, items, and realms
  const forbiddenKeywords = [
    '石村',
    '石昊',
    '百断山',
    '鲲鹏',
    '三千道州',
    '仙古',
    '帝关',
    '安澜',
    '异域',
    '遮天',
    '紫山',
    '荒古禁地',
    '界海',
    '尸骸仙帝',
    '狠人',
    '无始',
  ];
  const allVanillaText = [
    ...getVisibleMaps(state).map((m) => {
      const dm = getDisplayMap(state, m.id);
      return `${dm.name} ${dm.description} ${dm.flavorText} ${dm.specialResources.join(' ')}`;
    }),
    ...getVisibleMonsters(state).map((m) => {
      const mob = getDisplayMonster(state, m.id)!;
      return `${mob.name} ${mob.title ?? ''} ${mob.description}`;
    }),
    ...getVisibleItems(state).map((item) => {
      const it = getDisplayItem(state, item.id)!;
      return `${it.name} ${it.description} ${it.sourceHint}`;
    }),
    ...REALMS.map((_, idx) => {
      const r = getDisplayRealm(state, idx);
      return `${r.fullName} ${r.description} ${r.breakthroughReq.trialBossName ?? ''}`;
    }),
    ...getVisibleTalents(state).map((t) => `${t.name} ${t.description} ${t.unlockSource}`),
  ].join('\n');

  for (const kw of forbiddenKeywords) {
    assert.equal(allVanillaText.includes(kw), false, `Vanilla content must not contain "${kw}"`);
  }

  // Vanilla progression can unlock every high-tier map (including zhetian_forbidden_zones -> 北斗古星渊) by realm alone
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 27;
  syncUnlockedMaps(state);
  assert.ok(state.unlockedMaps.includes('great_wilderness'));
  assert.ok(state.unlockedMaps.includes('zhetian_forbidden_zones'));
  assert.ok(state.unlockedMaps.includes('sea_of_realms'));
  assert.equal(getDisplayMap(state, 'zhetian_forbidden_zones').name, '北斗古星渊');
});

test('hot-toggling Mod Pack ON and OFF switches presentation, suspends/restores Mod techniques, and preserves lore progress', () => {
  const state = createInitialGameState('双界旅人', 1000);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 25;

  // Baseline stats with Mod OFF
  assert.equal(getDisplayMap(state, 'imperial_pass').name, '天穹雄关');
  assert.equal(getDisplayMonster(state, 'anlan_projection')?.name, '天外古王虚影');
  const baseStats = computeDerivedStats(state);

  // Enable Mod Pack -> presentation updates, clues unlock, Mod technique bonuses activate
  const enableRes = toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(enableRes.ok, true);
  assert.equal(isModEnabled(state, 'perfect_zhetian'), true);
  assert.equal(getDisplayMap(state, 'imperial_pass').name, '九天十地·帝关边荒');
  assert.equal(getDisplayMonster(state, 'anlan_projection')?.name, '不朽之王·安澜历史投影');
  assert.ok(getMapClues(state, 'novice_village').length > 0);

  const clueRes = discoverHistoricalClue(state, 'clue_novice_sword_scar');
  assert.equal(clueRes.ok, true);
  state.techniques['tech_wushi_scripture'] = {
    id: 'tech_wushi_scripture',
    level: 3,
    proficiency: 0,
    equipped: true,
  };
  const boostedStats = computeDerivedStats(state);
  assert.ok(boostedStats.atk > baseStats.atk, 'Mod technique should boost ATK when Mod is ON');

  // Disable Mod Pack -> presentation reverts, clues hidden, Mod technique suspended (but data preserved!)
  const disableRes = toggleModPack(state, 'perfect_zhetian', false);
  assert.equal(disableRes.ok, true);
  assert.equal(getDisplayMap(state, 'imperial_pass').name, '天穹雄关');
  assert.equal(getMapClues(state, 'novice_village').length, 0);
  const revertedStats = computeDerivedStats(state);
  assert.equal(revertedStats.atk, baseStats.atk, 'Mod technique ATK bonus must suspend when Mod is OFF');
  assert.ok(state.lore.discoveredClues.includes('clue_novice_sword_scar'));
  assert.ok(state.techniques['tech_wushi_scripture']);

  // Re-enable Mod Pack -> everything restores losslessly
  toggleModPack(state, 'perfect_zhetian', true);
  assert.ok(state.lore.discoveredClues.includes('clue_novice_sword_scar'));
  assert.equal(computeDerivedStats(state).atk, boostedStats.atk);
});

test('legacy save migration auto-enables Mod Pack only for saves with prior lore progress', () => {
  // 1. Legacy save with lore progress -> auto-enables perfect_zhetian
  const withLore = createInitialGameState('旧日古史者', 1000);
  withLore.lore.discoveredClues.push('clue_novice_sword_scar');
  const rawWithLore = JSON.parse(exportSaveJson(withLore));
  delete rawWithLore.settings.enabledMods;
  const parsedWithLore = parseSaveJson(JSON.stringify(rawWithLore));
  assert.ok(parsedWithLore);
  assert.equal(isModEnabled(parsedWithLore, 'perfect_zhetian'), true);

  // 2. Clean legacy save without lore progress -> defaults to pure vanilla (false)
  const cleanLegacy = createInitialGameState('旧日凡人', 1000);
  const rawClean = JSON.parse(exportSaveJson(cleanLegacy));
  delete rawClean.settings.enabledMods;
  const parsedClean = parseSaveJson(JSON.stringify(rawClean));
  assert.ok(parsedClean);
  assert.equal(isModEnabled(parsedClean, 'perfect_zhetian'), false);
});

test('Phase 4 Mod Compatibility Matrix A-F: strict save separation, safe hot-toggle sanitization, lossless restore, and reload persistence', () => {
  // Case A: Fresh save, Mod OFF -> zero Mod-only maps/monsters/quests/items visible
  const caseA = createInitialGameState('兼容A', 1000);
  assert.equal(isModEnabled(caseA, 'perfect_zhetian'), false);
  assert.equal(getVisibleMaps(caseA).some((m) => m.id === 'stone_village'), false);
  assert.equal(getVisibleMaps(caseA).some((m) => m.id === 'kunpeng_nest'), false);
  assert.equal(getVisibleQuests(caseA).some((q) => Boolean(q.modId)), false);
  assert.equal(startGatheringActivity(caseA, 'gather_wilderness_bone').ok, false);

  // Case B: Fresh save, Mod ON -> loads all Mod expansion maps/quests/gathering cleanly
  const caseB = createInitialGameState('兼容B', 1000);
  assert.equal(toggleModPack(caseB, 'perfect_zhetian', true).ok, true);
  assert.equal(getVisibleMaps(caseB).some((m) => m.id === 'stone_village'), true);
  assert.equal(getVisibleMaps(caseB).some((m) => m.id === 'kunpeng_nest'), true);
  assert.equal(getVisibleQuests(caseB).some((q) => q.id === 'q_mod_v1_0_relic'), true);

  // Case C: Existing base save with copper/realm/equipment enables Mod mid-game without corrupting base fields
  const caseC = createInitialGameState('兼容C', 1000);
  caseC.copper = 12345;
  caseC.realmIndex = 5;
  caseC.statsTracker.totalKills = 42;
  const baseCopper = caseC.copper;
  toggleModPack(caseC, 'perfect_zhetian', true);
  assert.equal(caseC.copper, baseCopper);
  assert.equal(caseC.realmIndex, 5);
  assert.equal(caseC.statsTracker.totalKills, 42);
  assert.ok(caseC.modConfig?.installedMods.perfect_zhetian.enabled);

  // Case D: Mod ON -> earn Mod items, complete exploration/puzzles/quests, stand in Mod map & run Mod gathering -> disable Mod
  const caseD = createInitialGameState('兼容D', 1000);
  toggleModPack(caseD, 'perfect_zhetian', true);
  caseD.stage = 'immortal';
  caseD.spiritRoot.awakened = true;
  caseD.realmIndex = 13;
  caseD.unlockedMaps.push('crimson_mountain', 'stone_village');
  caseD.currentMapId = 'stone_village';
  addItemToInventory(caseD, 'mat_wilderness_bone', 3);
  submitPuzzleAttempt(caseD, 'puz_v1_relic_resonance', ['env_wind_mist']);
  caseD.pityCounters['wilderness_golden_lion:mat_wilderness_bone'] = 3;
  caseD.skills.hunting.level = 20;
  assert.equal(startGatheringActivity(caseD, 'gather_wilderness_bone').ok, true);

  // Disable Mod -> active Mod map & Mod gathering safely sanitized, Mod items preserved in inventory, bucket saved!
  const offRes = toggleModPack(caseD, 'perfect_zhetian', false);
  assert.equal(offRes.ok, true);
  assert.equal(caseD.currentMapId, 'novice_village');
  assert.equal(caseD.activity.type, 'idle');
  assert.equal(getItemCount(caseD, 'item_ancient_bronze_relic'), 1);
  assert.equal(getItemCount(caseD, 'mat_wilderness_bone'), 3);
  assert.ok(caseD.modSaves?.perfect_zhetian);
  assert.ok(caseD.modSaves.perfect_zhetian.exploration.completedNodes.includes('node_v1_prologue_relic'));
  assert.equal(caseD.modSaves.perfect_zhetian.pityCounters['wilderness_golden_lion:mat_wilderness_bone'], 3);
  assert.equal(getVisibleMaps(caseD).some((m) => m.id === 'stone_village'), false);

  // Case E: Re-enable Mod -> 100% of Mod items, exploration, puzzles, pity counters restore without duplicate triggers
  const onAgain = toggleModPack(caseD, 'perfect_zhetian', true);
  assert.equal(onAgain.ok, true);
  assert.equal(getItemCount(caseD, 'item_ancient_bronze_relic'), 1);
  assert.equal(caseD.exploration?.puzzles['puz_v1_relic_resonance']?.solved, true);
  assert.equal(caseD.pityCounters['wilderness_golden_lion:mat_wilderness_bone'], 3);
  // Attempting to re-investigate non-repeatable node must not double-grant
  const copperBeforeDup = caseD.copper;
  const dupRes = investigateExplorationNode(caseD, 'node_v1_prologue_relic');
  assert.equal(dupRes.ok, false);
  assert.equal(caseD.copper, copperBeforeDup);

  // Case F: Reload round-trip with Mod ON preserves save version v2, modConfig, modSaves, exploration, pity & prevents double offline settlement
  const json = exportSaveJson(caseD);
  const reloaded = parseSaveJson(json);
  assert.ok(reloaded);
  assert.equal(reloaded.version, 2);
  assert.equal(isModEnabled(reloaded, 'perfect_zhetian'), true);
  assert.equal(reloaded.exploration?.puzzles['puz_v1_relic_resonance']?.solved, true);
  assert.equal(reloaded.pityCounters['wilderness_golden_lion:mat_wilderness_bone'], 3);
  const offReport = calculateAndApplyOfflineProgress(reloaded, 120, fixedRng);
  assert.ok(offReport);
  assert.equal(reloaded.offlineMeta?.lastDurationSec, 120);
});

test('Phase 4 Volume 1 Complete Playable Storyline (Prologue -> Stone Village -> Great Wilderness -> Baiduan Mountain -> Kunpeng Nest)', () => {
  const state = createInitialGameState('大荒行者', 1000);
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 18; // Ready across Volume 1 realm milestones including Kunpeng Nest (req 18)
  state.unlockedMaps.push('crimson_mountain');
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  // Step 1: Prologue (crimson_mountain) — wrong attempt is retry-safe, solve without hints gives perfectClear
  const needPuz = investigateExplorationNode(state, 'node_v1_prologue_relic');
  assert.equal(needPuz.ok, false);
  assert.equal(needPuz.needsPuzzleId, 'puz_v1_relic_resonance');

  const wrongTry = submitPuzzleAttempt(state, 'puz_v1_relic_resonance', ['env_lava']);
  assert.equal(wrongTry.ok, false);
  assert.equal(wrongTry.solved, false);
  const solvePrologue = submitPuzzleAttempt(state, 'puz_v1_relic_resonance', ['env_wind_mist']);
  assert.equal(solvePrologue.solved, true);
  assert.equal(solvePrologue.perfectClear, true);
  assert.ok(getItemCount(state, 'item_ancient_bronze_relic') >= 1);
  assert.ok(state.unlockedMaps.includes('stone_village'), 'Stone Village must unlock after Prologue main nodes');

  // Step 2: Stone Village (Safe Zone) — skip optional B/C nodes to prove B/C never block main progression
  // Must switch to stone_village and actually talk to NPCs instead of instant-completing!
  assert.equal(investigateExplorationNode(state, 'node_sv_chief_talk').ok, false);
  state.currentMapId = 'stone_village';
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_chief_talk', 'complete_dialogue').ok,
    true
  );
  // Willow core requires obtaining special incense from Chief first, then talking to Charred Willow
  assert.equal(
    interactNpcForExploration(state, 'npc_charred_willow', 'node_sv_willow_core', 'complete_dialogue').ok,
    false
  );
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_willow_core', 'grant_item').ok,
    true
  );
  assert.equal(getItemCount(state, 'item_willow_incense'), 1);
  assert.equal(
    interactNpcForExploration(state, 'npc_charred_willow', 'node_sv_willow_core', 'complete_dialogue').ok,
    true
  );
  // Unlock tier-1 hint on altar pillars -> perfectClear = false, still clears main cleanly
  assert.equal(revealPuzzleHint(state, 'puz_sv_altar_pillars', 1).ok, true);
  const solveAltar = submitPuzzleAttempt(state, 'puz_sv_altar_pillars', [
    'pillar_willow',
    'pillar_bird',
    'pillar_wolf',
  ]);
  assert.equal(solveAltar.solved, true);
  assert.equal(solveAltar.perfectClear, false);
  assert.ok(state.unlockedMaps.includes('great_wilderness'), 'Great Wilderness must unlock after Stone Village A-class main nodes');

  // Verify status shows hidden_pending or main_completed even though optional side/hidden skipped
  const svStatus = getMapExplorationStatus(state, 'stone_village');
  assert.equal(svStatus.mainDone, svStatus.mainTotal);
  assert.ok(['main_completed', 'hidden_pending'].includes(svStatus.statusCode));

  // Step 3: Great Wilderness — trail + kill gate + stele + combine puzzle + sovereign trial
  state.currentMapId = 'great_wilderness';
  assert.equal(investigateExplorationNode(state, 'node_gw_enter_trail').ok, false);
  state.codex.monsters['wilderness_horn_wolf'] = 3;
  assert.equal(investigateExplorationNode(state, 'node_gw_enter_trail').ok, true);
  // Combat kill gate must block node_gw_hunt_camp before defeating wilderness_scaled_boar (3 kills)
  assert.equal(investigateExplorationNode(state, 'node_gw_hunt_camp').ok, false);
  state.codex.monsters['wilderness_scaled_boar'] = 3;
  assert.equal(investigateExplorationNode(state, 'node_gw_hunt_camp').ok, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_gw_ancient_stele', ['stele_1', 'stele_2', 'stele_3', 'stele_4']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_gw_baiduan_key', ['item_stele_rubbing', 'mat_wilderness_bone']).solved,
    true
  );
  state.defeatedBosses.push('void_spirit_sovereign');
  assert.equal(investigateExplorationNode(state, 'node_gw_sovereign_trial').ok, true);
  assert.ok(state.unlockedMaps.includes('baiduan_mountain'), 'Baiduan Mountain must unlock after Great Wilderness main nodes');

  // Step 4: Baiduan Mountain (Secret Realm) — 2 multi-stage puzzles + repeatable secret realm encounter (30m cooldown)
  state.currentMapId = 'baiduan_mountain';
  state.codex.monsters['baiduan_silver_roc'] = 3;
  assert.equal(investigateExplorationNode(state, 'node_bd_entry_gate').ok, true);
  state.codex.monsters['baiduan_ancient_beast'] = 2;
  assert.equal(investigateExplorationNode(state, 'node_bd_genius_trial').ok, true);
  const stage1 = submitPuzzleAttempt(state, 'puz_bd_five_elements_seal', ['el_wood', 'el_fire', 'el_earth']);
  assert.equal(stage1.stageAdvanced, true);
  assert.equal(stage1.solved, false);
  const stage2 = submitPuzzleAttempt(state, 'puz_bd_five_elements_seal', ['el_water']);
  assert.equal(stage2.solved, true);

  const align1 = submitPuzzleAttempt(state, 'puz_bd_ancient_stele_align', ['star_kan', 'star_xuanming']);
  assert.equal(align1.stageAdvanced, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_bd_ancient_stele_align', ['wheel_kun', 'wheel_peng']).solved,
    true
  );
  const encNow = 1_700_000_000_000;
  const encRes = triggerSecretRealmEncounter(state, 'baiduan_mountain', fixedRng, encNow);
  assert.equal(encRes.ok, true);
  assert.ok((state.exploration?.secretRealmProgress['baiduan_mountain'] ?? 0) > 0);
  // Second immediate secret realm trigger must be blocked by 30-min cooldown
  const encCooldown = triggerSecretRealmEncounter(state, 'baiduan_mountain', fixedRng, encNow + 5000);
  assert.equal(encCooldown.ok, false);
  assert.ok((encCooldown.cooldownRemainingSec ?? 0) > 1700);

  state.defeatedBosses.push('baiduan_stone_ape');
  assert.equal(investigateExplorationNode(state, 'node_bd_boss_clear').ok, true);
  assert.ok(getItemCount(state, 'item_northsea_chart') >= 1);
  assert.ok(state.unlockedMaps.includes('kunpeng_nest'), 'Kunpeng Nest must unlock after Baiduan Mountain clear');

  // Step 5: Kunpeng Nest (Historical Trial) — timed wall survey + yin-yang array + preliminary qualification (NOT full technique yet)
  state.currentMapId = 'kunpeng_nest';
  state.codex.monsters['kunpeng_sea_serpent'] = 3;
  assert.equal(investigateExplorationNode(state, 'node_kp_northsea_entry').ok, true);
  state.codex.monsters['kunpeng_rune_warden'] = 1;
  assert.equal(startTimedExploration(state, 'node_kp_ruins_survey', encNow).ok, true);
  tickExplorationTimers(state, 300);
  assert.ok(state.exploration!.completedNodes.includes('node_kp_ruins_survey'));
  assert.equal(
    submitPuzzleAttempt(state, 'puz_kp_yinyang_array', ['arr_yin', 'arr_yang', 'arr_balance']).solved,
    true
  );
  state.defeatedBosses.push('kunpeng_trial_avatar');
  assert.equal(investigateExplorationNode(state, 'node_kp_guardian_clear').ok, true);
  assert.ok(state.lore.plotFlags.includes('flag_v1_kunpeng_qualified'));
  assert.ok(getItemCount(state, 'item_kunpeng_jade_slip') >= 1);
  // Must NOT spoil/grant final 《鲲鹏宝术》 directly from Volume 1 preliminary trial
  assert.equal(Boolean(state.techniques['tech_kunpeng_art']), false);
});

test('Phase 5 Deterministic Drop Pity guarantees drops at exact thresholds and persists counters', () => {
  const state = createInitialGameState('保底测试', 1000);
  toggleModPack(state, 'perfect_zhetian', true);
  const eliteMob = MONSTERS.wilderness_golden_lion;
  const eliteDrop = eliteMob.drops.find((d) => d.chance < 0.99)!;
  const alwaysMissRng = () => 0.9999;

  // Elite threshold = 4 kills
  for (let i = 1; i <= 3; i++) {
    const r = rollDropWithPity(state, eliteMob, eliteDrop, 1, alwaysMissRng);
    assert.equal(r.dropped, false);
    assert.equal(state.pityCounters[getDropPityKey(eliteMob.id, eliteDrop.itemId)], i);
  }
  const fourth = rollDropWithPity(state, eliteMob, eliteDrop, 1, alwaysMissRng);
  assert.equal(fourth.dropped, true);
  assert.equal(fourth.pityTriggered, true);
  assert.equal(state.pityCounters[getDropPityKey(eliteMob.id, eliteDrop.itemId)], 0);

  // Boss threshold = 6 kills
  const bossMob = MONSTERS.kunpeng_remnant;
  const rareDrop = bossMob.drops.find((d) => d.chance < 0.99)!;
  for (let i = 1; i <= 5; i++) {
    assert.equal(rollDropWithPity(state, bossMob, rareDrop, 1, alwaysMissRng).dropped, false);
  }
  const sixth = rollDropWithPity(state, bossMob, rareDrop, 1, alwaysMissRng);
  assert.equal(sixth.dropped, true);
  assert.equal(sixth.pityTriggered, true);
});

test('Phase 5 Automated Diagnostics Audits (Supply Chain, Exploration Graph, Power Curve, Save Integrity) report zero critical errors', () => {
  for (const modOn of [false, true]) {
    const state = createInitialGameState('巡检侠', 1000);
    if (modOn) toggleModPack(state, 'perfect_zhetian', true);

    const supply = auditMaterialSupplyChain(state);
    const unreachable = supply.filter((s) => s.status === 'unreachable_error');
    assert.equal(
      unreachable.length,
      0,
      `Found unreachable materials (modOn=${modOn}): ${unreachable.map((u) => u.itemId).join(', ')}`
    );

    const graph = auditExplorationGraph(state);
    assert.equal(graph.hasCycles, false, `Cycles detected: ${graph.cyclePaths.join(', ')}`);
    assert.equal(graph.unreachableMainNodes.length, 0);
    assert.equal(graph.missingPuzzleRefs.length, 0);

    const power = auditCombatPowerCurve(state);
    assert.ok(power.length > 0);

    const integrity = runSaveIntegrityAudit(state);
    const fails = integrity.filter((c) => c.status === 'fail');
    assert.equal(fails.length, 0, `Integrity failures: ${fails.map((f) => f.id).join(', ')}`);
  }
});

test('Phase 5 CDK Redemption, hidden eccoo developer mode unlock, and sandbox clone isolation', () => {
  const state = createInitialGameState('礼包侠', 1000);
  const initialCopper = state.copper;

  // Normal CDK works once and rejects duplicate
  const r1 = redeemCdkCode(state, 'wudao2026');
  assert.equal(r1.ok, true);
  assert.equal(state.copper, initialCopper + 1500);
  assert.equal(redeemCdkCode(state, 'WUDAO2026').ok, false);

  // Mod-only CDK requires Mod ON
  assert.equal(redeemCdkCode(state, 'SHICUN666').ok, false);
  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(redeemCdkCode(state, 'SHICUN666').ok, true);
  assert.ok(getItemCount(state, 'mat_wilderness_bone') >= 4);

  // Hidden 'eccoo' unlocks developer diagnostics
  assert.equal(state.devModeUnlocked, false);
  const devRes = redeemCdkCode(state, 'eccoo');
  assert.equal(devRes.ok, true);
  assert.equal(devRes.unlockedDevMode, true);
  assert.equal(state.devModeUnlocked, true);

  // Sandbox clone mutation must NEVER pollute original state
  const sandbox = cloneStateForSandbox(state);
  sandbox.copper += 999999;
  sandbox.realmIndex = 25;
  assert.notEqual(state.copper, sandbox.copper);
  assert.equal(state.realmIndex, 0);
});

test('Attribute bulk allocation tiers (>1000/+100, >10000/+1000, >100000/+10000) & anti-overflow/anti-cheat guards', () => {
  // 1. Dynamic tier thresholds
  assert.deepEqual(getAttributeAllocateIncrements(0), [1]);
  assert.deepEqual(getAttributeAllocateIncrements(-50), [1]);
  assert.deepEqual(getAttributeAllocateIncrements(Number.NaN), [1]);
  assert.deepEqual(getAttributeAllocateIncrements(4), [1]);
  assert.deepEqual(getAttributeAllocateIncrements(5), [1, 5]);
  assert.deepEqual(getAttributeAllocateIncrements(1000), [1, 5]);
  assert.deepEqual(getAttributeAllocateIncrements(1001), [1, 5, 100]);
  assert.deepEqual(getAttributeAllocateIncrements(10000), [1, 5, 100]);
  assert.deepEqual(getAttributeAllocateIncrements(10001), [1, 5, 100, 1000]);
  assert.deepEqual(getAttributeAllocateIncrements(100000), [1, 5, 100, 1000]);
  assert.deepEqual(getAttributeAllocateIncrements(100001), [1, 5, 100, 1000, 10000]);

  // 2. Normal bulk allocations preserve exact conservation
  const state = createInitialGameState('校验侠', 1000);
  state.unspentAttrPoints = 150000;
  const startStr = state.baseAttributes.strength;
  assert.equal(allocateAttributePoint(state, 'strength', 10000), true);
  assert.equal(state.baseAttributes.strength, startStr + 10000);
  assert.equal(state.unspentAttrPoints, 140000);
  assert.equal(allocateAttributePoint(state, 'constitution', 1000), true);
  assert.equal(state.unspentAttrPoints, 139000);
  assert.equal(allocateAttributePoint(state, 'agility', 100), true);
  assert.equal(state.unspentAttrPoints, 138900);

  // 3. Anti-cheat: reject invalid/negative/float/NaN/Infinity/over-budget/invalid-key requests
  const snapUnspent = state.unspentAttrPoints;
  const snapStr = state.baseAttributes.strength;
  assert.equal(allocateAttributePoint(state, 'strength', 0), false);
  assert.equal(allocateAttributePoint(state, 'strength', -100), false);
  assert.equal(allocateAttributePoint(state, 'strength', 1.5), false);
  assert.equal(allocateAttributePoint(state, 'strength', Number.NaN), false);
  assert.equal(allocateAttributePoint(state, 'strength', Number.POSITIVE_INFINITY), false);
  assert.equal(allocateAttributePoint(state, 'strength', Number.NEGATIVE_INFINITY), false);
  assert.equal(allocateAttributePoint(state, 'strength', Number.MAX_SAFE_INTEGER), false);
  assert.equal(allocateAttributePoint(state, '__proto__' as any, 10), false);
  assert.equal(allocateAttributePoint(state, 'fakeStat' as any, 10), false);
  assert.equal(allocateAttributePoint(state, 'strength', snapUnspent + 1), false);
  assert.equal(state.unspentAttrPoints, snapUnspent);
  assert.equal(state.baseAttributes.strength, snapStr);

  // 4. Overflow cap protection: cannot exceed MAX_SINGLE_BASE_ATTRIBUTE and never wastes unspent points
  state.unspentAttrPoints = 5000;
  state.baseAttributes.boneRoot = MAX_SINGLE_BASE_ATTRIBUTE - 50;
  assert.equal(allocateAttributePoint(state, 'boneRoot', 100), true);
  assert.equal(state.baseAttributes.boneRoot, MAX_SINGLE_BASE_ATTRIBUTE);
  assert.equal(state.unspentAttrPoints, 4950);
  // Further allocation when capped must fail cleanly without deducting points
  assert.equal(allocateAttributePoint(state, 'boneRoot', 1), false);
  assert.equal(state.baseAttributes.boneRoot, MAX_SINGLE_BASE_ATTRIBUTE);
  assert.equal(state.unspentAttrPoints, 4950);

  // 5. Tampered save sanitization (parseSaveJson & sanitizePlayerAttributes)
  state.unspentAttrPoints = 9e20;
  state.baseAttributes.strength = -999;
  state.baseAttributes.agility = Number.NaN;
  state.baseAttributes.comprehension = MAX_SINGLE_BASE_ATTRIBUTE + 999999;
  sanitizePlayerAttributes(state);
  assert.equal(state.unspentAttrPoints, MAX_UNSPENT_ATTR_POINTS);
  assert.equal(state.baseAttributes.strength, 1);
  assert.equal(state.baseAttributes.agility, 5);
  assert.equal(state.baseAttributes.comprehension, MAX_SINGLE_BASE_ATTRIBUTE);

  const tamperedJson = JSON.stringify({
    ...state,
    unspentAttrPoints: -50000,
    baseAttributes: {
      strength: 1e30,
      constitution: -10,
      agility: 12.9,
      boneRoot: null,
      comprehension: 20,
    },
  });
  const parsed = parseSaveJson(tamperedJson);
  assert.ok(parsed);
  assert.equal(parsed.unspentAttrPoints, 0);
  assert.equal(parsed.baseAttributes.strength, MAX_SINGLE_BASE_ATTRIBUTE);
  assert.equal(parsed.baseAttributes.constitution, 1);
  assert.equal(parsed.baseAttributes.agility, 12);
  assert.equal(parsed.baseAttributes.boneRoot, 5);
  assert.equal(parsed.baseAttributes.comprehension, 20);
});

test('Interactive Exploration Gameplay: NPC dialogue/item rituals, >10x Shi Hao sparring, Lv.15/16 gathering hand-in, 10-min timed auto-complete, A+B gated cross-map hidden chain, and repeatable patrol cooldowns', () => {
  const state = createInitialGameState('交互探索侠', 1000);
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 18;
  state.unlockedMaps.push('crimson_mountain', 'stone_village', 'great_wilderness', 'baiduan_mountain', 'kunpeng_nest');

  // 1. Complete Prologue first
  assert.equal(submitPuzzleAttempt(state, 'puz_v1_relic_resonance', ['env_wind_mist']).solved, true);

  // 2. NPC Visit & Special Item Dialogue require being on stone_village and clicking NPC
  state.currentMapId = 'novice_village';
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_chief_talk', 'complete_dialogue').ok,
    false,
    'Must be on stone_village to talk to Chief Shi Yunfeng'
  );
  state.currentMapId = 'stone_village';
  assert.ok(
    getNpcExplorationActions(state, 'npc_shi_yunfeng').some((a) => a.nodeId === 'node_sv_chief_talk')
  );
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_chief_talk', 'complete_dialogue').ok,
    true
  );

  // Special item ritual for Charred Willow
  assert.equal(
    interactNpcForExploration(state, 'npc_charred_willow', 'node_sv_willow_core', 'complete_dialogue').ok,
    false
  );
  assert.equal(
    interactNpcForExploration(state, 'npc_shi_yunfeng', 'node_sv_willow_core', 'grant_item').ok,
    true
  );
  assert.equal(getItemCount(state, 'item_willow_incense'), 1);
  assert.equal(
    interactNpcForExploration(state, 'npc_charred_willow', 'node_sv_willow_core', 'complete_dialogue').ok,
    true
  );
  assert.equal(getItemCount(state, 'item_willow_incense'), 0, 'Incense should be consumed upon ritual');

  // Complete 3rd A-class main node (altar puzzle)
  assert.equal(
    submitPuzzleAttempt(state, 'puz_sv_altar_pillars', ['pillar_willow', 'pillar_bird', 'pillar_wolf']).solved,
    true
  );

  // 3. C-class hidden node MUST STILL BE CONCEALED because B-class side nodes on stone_village are incomplete!
  const svHiddenNode = EXPLORATION_NODES.find((n) => n.id === 'node_sv_hidden_dew')!;
  assert.equal(isMapABComplete(state, 'stone_village'), false);
  assert.equal(isHiddenNodeRevealed(state, svHiddenNode).revealed, false);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_sv_hidden_willow_rain', ['dew_root', 'dew_leaf', 'dew_spirit']).ok,
    false,
    'Hidden puzzle must be rejected before A+B complete'
  );

  // 4. B-class Sparring with Young Shi Hao (>10x Crimson Demon Lord boss)
  const crimsonBoss = MONSTERS.crimson_demon_lord;
  const shiHaoBoss = MONSTERS.sparring_young_shihao;
  assert.ok(shiHaoBoss.hp >= crimsonBoss.hp * 10, 'Shi Hao HP must be >=10x stage boss');
  assert.ok(shiHaoBoss.atk >= crimsonBoss.atk * 10, 'Shi Hao ATK must be >=10x stage boss');
  assert.ok(shiHaoBoss.def >= crimsonBoss.def * 10, 'Shi Hao DEF must be >=10x stage boss');
  assert.equal(investigateExplorationNode(state, 'node_sv_side_shihao').ok, false);
  state.defeatedBosses.push('sparring_young_shihao');
  assert.equal(investigateExplorationNode(state, 'node_sv_side_shihao').ok, true);

  // 5. B-class Gathering & Hand-in (Shi Linhu hunting gear -> woodcutting Lv.15 & mining Lv.16)
  state.skills.woodcutting.level = 10;
  state.skills.mining.level = 10;
  assert.equal(startGatheringActivity(state, 'gather_ironheart_wood').ok, false, 'Requires woodcutting Lv.15');
  assert.equal(startGatheringActivity(state, 'gather_obsidian_edge').ok, false, 'Requires mining Lv.16');
  state.skills.woodcutting.level = 15;
  state.skills.mining.level = 16;
  assert.equal(startGatheringActivity(state, 'gather_ironheart_wood').ok, true);
  assert.equal(startGatheringActivity(state, 'gather_obsidian_edge').ok, true);
  assert.equal(
    interactNpcForExploration(state, 'npc_stone_hunter', 'node_sv_side_hunter_prep', 'handin_items').ok,
    false,
    'Cannot hand in without gathered items'
  );
  addItemToInventory(state, 'mat_ironheart_wood', 3);
  addItemToInventory(state, 'mat_obsidian_edge', 3);
  assert.equal(
    interactNpcForExploration(state, 'npc_stone_hunter', 'node_sv_side_hunter_prep', 'handin_items').ok,
    true
  );
  assert.equal(getItemCount(state, 'mat_ironheart_wood'), 0);
  assert.equal(getItemCount(state, 'mat_obsidian_edge'), 0);

  // 6. B-class Timed Observation (Bronze Cauldron 10-min = 600s timer, auto-completes on expiry)
  const startTimerRes = startTimedExploration(state, 'node_sv_side_bone_cauldron', 10000);
  assert.equal(startTimerRes.ok, true);
  assert.equal(startTimerRes.durationSec, 600);
  assert.equal(state.exploration!.completedNodes.includes('node_sv_side_bone_cauldron'), false);
  // Tick 300s -> still halfway
  tickExplorationTimers(state, 300);
  assert.equal(state.exploration!.completedNodes.includes('node_sv_side_bone_cauldron'), false);
  assert.equal(state.exploration!.activeTimers!['node_sv_side_bone_cauldron'].elapsedSec, 300);
  // Tick remaining 300s -> auto-completes!
  const finished = tickExplorationTimers(state, 300);
  assert.deepEqual(finished, ['node_sv_side_bone_cauldron']);
  assert.equal(state.exploration!.completedNodes.includes('node_sv_side_bone_cauldron'), true);
  assert.ok(getItemCount(state, 'pill_wilderness_blood') >= 1);

  // 7. Now ALL A+B on stone_village are complete -> C-class hidden node REVEALS!
  assert.equal(isMapABComplete(state, 'stone_village'), true);
  assert.equal(isHiddenNodeRevealed(state, svHiddenNode).revealed, true);
  addItemToInventory(state, 'pill_wilderness_blood', 2);
  const svHid1 = submitPuzzleAttempt(state, 'puz_sv_hidden_willow_rain', ['w_thunder', 'w_sprout', 'w_rain']);
  assert.equal(svHid1.stageAdvanced, true);
  const svHid2 = submitPuzzleAttempt(state, 'puz_sv_hidden_willow_rain', ['item_willow_twig', 'pill_wilderness_blood']);
  assert.equal(svHid2.solved, true);
  assert.ok(state.exploration!.completedNodes.includes('node_sv_hidden_dew'));
  assert.equal(getItemCount(state, 'item_willow_dew_crystal'), 1, 'Must yield chain key item for Great Wilderness hidden');

  // 8. Cross-map Hidden Chain Link verification (Great Wilderness hidden requires GW A+B AND Stone Village hidden!)
  const gwHiddenNode = EXPLORATION_NODES.find((n) => n.id === 'node_gw_hidden_ancient_tablet')!;
  assert.equal(isHiddenNodeRevealed(state, gwHiddenNode).revealed, false, 'GW hidden locked before GW A+B');
  // Complete all GW A+B nodes
  state.currentMapId = 'great_wilderness';
  state.codex.monsters['wilderness_horn_wolf'] = 3;
  state.codex.monsters['wilderness_scaled_boar'] = 3;
  state.codex.monsters['wilderness_golden_lion'] = 2;
  state.codex.monsters['wilderness_flood_dragon'] = 2;
  state.defeatedBosses.push('void_spirit_sovereign');
  addItemToInventory(state, 'mat_wilderness_bone', 4);
  addItemToInventory(state, 'herb_baiduan_elixir', 3);
  addItemToInventory(state, 'mat_ironheart_wood', 2);
  addItemToInventory(state, 'mat_primordial_blood', 3);
  assert.equal(investigateExplorationNode(state, 'node_gw_enter_trail').ok, true);
  assert.equal(investigateExplorationNode(state, 'node_gw_hunt_camp').ok, true);
  assert.equal(submitPuzzleAttempt(state, 'puz_gw_ancient_stele', ['stele_1', 'stele_2', 'stele_3', 'stele_4']).solved, true);
  assert.equal(submitPuzzleAttempt(state, 'puz_gw_baiduan_key', ['item_stele_rubbing', 'mat_wilderness_bone']).solved, true);
  assert.equal(investigateExplorationNode(state, 'node_gw_sovereign_trial').ok, true);
  assert.equal(investigateExplorationNode(state, 'node_gw_side_herb_valley').ok, true);
  assert.equal(investigateExplorationNode(state, 'node_gw_side_lion_nest').ok, true);
  assert.equal(startTimedExploration(state, 'node_gw_side_hunter_signal', 20000).ok, true);
  tickExplorationTimers(state, 300);
  assert.equal(isMapABComplete(state, 'great_wilderness'), true);
  assert.equal(isHiddenNodeRevealed(state, gwHiddenNode).revealed, true, 'GW hidden now reveals via cross-map chain!');
  // Solve 2-stage GW hidden puzzle -> yields item_ancient_fiend_shard
  assert.equal(submitPuzzleAttempt(state, 'puz_gw_hidden_ten_fiends', ['fiend_kun', 'fiend_phoenix']).stageAdvanced, true);
  assert.equal(submitPuzzleAttempt(state, 'puz_gw_hidden_ten_fiends', ['step_dew', 'step_blood', 'step_shard']).solved, true);
  assert.equal(getItemCount(state, 'item_ancient_fiend_shard'), 1);

  // 9. D-class Repeatable Patrol (accept -> fresh kills 0/5 -> 5/5 -> claim -> 30-min cooldown)
  const t0 = 1_700_000_000_000;
  state.codex.monsters['sv_border_wolf'] = 2; // Prior kills must NOT count toward new round!
  const r0 = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0);
  assert.equal(r0.phase, 'ready');
  const acceptRes = investigateExplorationNode(state, 'node_sv_repeat_patrol', t0);
  assert.equal(acceptRes.ok, true);
  const rInProg = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0 + 1000);
  assert.equal(rInProg.phase, 'in_progress');
  assert.equal(rInProg.currentRoundKills, 0);
  // Defeat 5 fresh wolves
  state.codex.monsters['sv_border_wolf'] = 7;
  const rClaimable = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0 + 5000);
  assert.equal(rClaimable.phase, 'claimable');
  assert.equal(rClaimable.currentRoundKills, 5);
  const claimRes = investigateExplorationNode(state, 'node_sv_repeat_patrol', t0 + 6000);
  assert.equal(claimRes.ok, true);
  // Immediately after claim -> 30-min cooldown!
  const rCd = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0 + 7000);
  assert.equal(rCd.phase, 'cooldown');
  assert.ok(rCd.cooldownRemainingSec >= 1790);
  assert.equal(investigateExplorationNode(state, 'node_sv_repeat_patrol', t0 + 7000).ok, false);
  // After 30 minutes -> ready again!
  const rReadyAgain = getRepeatableNodeStatus(state, 'node_sv_repeat_patrol', t0 + 6000 + 1801 * 1000);
  assert.equal(rReadyAgain.phase, 'ready');
});

test('Stage 6 Volume 2《北海鲲鹏巢》: 5-layer progressive unlock, marine gathering, puzzles, 5-wave Agility Trial, Strength & Comprehension Trials', () => {
  const state = createInitialGameState('北海行者', 1000);
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 19;
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  // Entry gate: Volume 2 beihai_outer MUST stay locked before flag_v1_kunpeng_qualified
  assert.equal(state.unlockedMaps.includes('beihai_outer'), false);
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_nest'), false);

  // Grant Volume 1 completion qualification (both kunpeng_nest main nodes + flag_v1_kunpeng_qualified) -> Layer 1 unlocks
  state.lore.plotFlags.push('flag_v1_kunpeng_qualified');
  for (const n of EXPLORATION_NODES.filter((x) => x.mapId === 'kunpeng_nest' && x.category === 'main')) {
    if (!state.exploration!.completedNodes.includes(n.id)) {
      state.exploration!.completedNodes.push(n.id);
    }
  }
  syncUnlockedMaps(state);
  assert.equal(state.unlockedMaps.includes('beihai_outer'), true);
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_nest'), false);

  // Layer 1 (beihai_outer): marine gathering + 6 main nodes
  state.currentMapId = 'beihai_outer';
  state.skills.mining.level = 30;
  state.skills.herbalism.level = 30;
  state.skills.fishing.level = 30;
  assert.equal(startGatheringActivity(state, 'gather_beihai_coral').ok, true);
  assert.equal(startGatheringActivity(state, 'gather_beihai_pearl').ok, true);
  assert.equal(startGatheringActivity(state, 'fish_beihai_kun_oil').ok, true);

  assert.equal(
    interactNpcForExploration(state, 'npc_old_navigator', 'node_v2_bh_entry', 'complete_dialogue').ok,
    true
  );
  assert.equal(
    interactNpcForExploration(state, 'npc_shipwreck_stele', 'node_v2_bh_navigation_ruins', 'complete_dialogue').ok,
    true
  );
  assert.equal(getItemCount(state, 'item_ancient_sea_chart_v2'), 1);

  state.codex.monsters['bh_storm_leviathan'] = 2;
  assert.equal(investigateExplorationNode(state, 'node_v2_bh_beast_lair').ok, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_bh_sunken_stele', ['bh_s1', 'bh_s2', 'bh_s3', 'bh_s4']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_bh_seafloor_array', ['arr_pearl', 'arr_coral']).solved,
    true
  );
  state.defeatedBosses.push('bh_sea_sovereign');
  state.codex.monsters['bh_sea_sovereign'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_bh_outer_nest_gate').ok, true);

  // Layer 2 (kunpeng_outer_nest) now unlocks!
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_nest'), true);
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_hall'), false);

  // Layer 2: 3 major puzzles + guardian
  state.currentMapId = 'kunpeng_outer_nest';
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpo_altar_feathers', ['item_kunpeng_feather', 'mat_yin_sea_pearl']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpo_broken_stele', ['kpo_st1', 'kpo_st2', 'kpo_st3']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpo_ancient_array', ['kpo_a_water', 'kpo_a_wood', 'kpo_a_fire']).stageAdvanced,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpo_ancient_array', ['kpo_b_fire']).solved,
    true
  );
  state.defeatedBosses.push('kpo_altar_warden');
  state.codex.monsters['kpo_altar_warden'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_kpo_guardian_clear').ok, true);

  // Layer 3 (kunpeng_outer_hall) unlocks!
  assert.equal(state.unlockedMaps.includes('kunpeng_outer_hall'), true);
  state.currentMapId = 'kunpeng_outer_hall';
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kph_yinyang_door', ['door_kun', 'door_peng', 'door_taiji']).stageAdvanced,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kph_yinyang_door', ['form_kun_dive', 'form_peng_soar']).solved,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kph_totem_path', ['tot_north', 'tot_east', 'tot_sky', 'tot_altar']).solved,
    true
  );
  state.codex.monsters['kph_yang_shadow'] = 2;
  assert.equal(investigateExplorationNode(state, 'node_v2_kph_combat_remnants').ok, true);
  state.defeatedBosses.push('kph_twin_general');
  state.codex.monsters['kph_twin_general'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_kph_trial_gate_boss').ok, true);

  // Layer 4 (kunpeng_core_zone) unlocks!
  assert.equal(state.unlockedMaps.includes('kunpeng_core_zone'), true);
  state.currentMapId = 'kunpeng_core_zone';
  state.codex.monsters['kpc_ancient_arbiter'] = 2;
  assert.equal(investigateExplorationNode(state, 'node_v2_kpc_outer_ring').ok, true);
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpc_inheritance_stele', ['core_speed', 'core_yinyang']).stageAdvanced,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpc_inheritance_stele', ['seal_agility', 'seal_strength', 'seal_wisdom']).solved,
    true
  );
  state.defeatedBosses.push('kpc_kunpeng_echo');
  state.codex.monsters['kpc_kunpeng_echo'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_kpc_guardian_clear').ok, true);

  // Layer 5 (kunpeng_trial_sanctum) unlocks!
  assert.equal(state.unlockedMaps.includes('kunpeng_trial_sanctum'), true);
  state.currentMapId = 'kunpeng_trial_sanctum';

  // Trial Part 1: 5-wave Agility Trial — verify brute-force reckless choices can fail & safely retry
  assert.equal(startKunpengAgilityTrial(state).ok, true);
  let failedOnce = false;
  for (let w = 0; w < KUNPENG_AGILITY_TRIAL_WAVES.length; w++) {
    const recklessOpt = KUNPENG_AGILITY_TRIAL_WAVES[w].options.find(
      (o) => !o.isOptimal && !o.isSafeFallback
    )!;
    const res = submitKunpengAgilityWave(state, recklessOpt.id);
    if (res.failed) {
      failedOnce = true;
      break;
    }
  }
  assert.equal(failedOnce, true, 'Repeated reckless tanking in Agility Trial must fail safely');

  // Retry cleanly with optimal tactical choices across all 5 waves
  assert.equal(startKunpengAgilityTrial(state).ok, true);
  for (let w = 0; w < KUNPENG_AGILITY_TRIAL_WAVES.length; w++) {
    const bestOpt = KUNPENG_AGILITY_TRIAL_WAVES[w].options.find((o) => o.isOptimal)!;
    const res = submitKunpengAgilityWave(state, bestOpt.id);
    if (w < KUNPENG_AGILITY_TRIAL_WAVES.length - 1) {
      assert.equal(res.ok, true);
      assert.equal(res.cleared, false);
    } else {
      assert.equal(res.ok, true);
      assert.equal(res.cleared, true);
    }
  }
  assert.ok(state.exploration!.completedNodes.includes('node_v2_kpt_trial_1_agility'));

  // Trial Part 2: Strength Trial (kpt_strength_guardian)
  state.defeatedBosses.push('kpt_strength_guardian');
  state.codex.monsters['kpt_strength_guardian'] = 1;
  assert.equal(investigateExplorationNode(state, 'node_v2_kpt_trial_2_strength').ok, true);

  // Trial Part 3: 3-stage Comprehension Final Exam
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpt_final_comprehension', ['w1_yin', 'w1_water']).stageAdvanced,
    true
  );
  assert.equal(
    submitPuzzleAttempt(state, 'puz_v2_kpt_final_comprehension', ['w2_kun', 'w2_peng', 'w2_merge']).stageAdvanced,
    true
  );
  const finalExam = submitPuzzleAttempt(state, 'puz_v2_kpt_final_comprehension', ['w3_gradual']);
  assert.equal(finalExam.solved, true);

  // Verify final rewards: Mark, Exclusive Title, Ten Fiends qualification
  assert.ok(getItemCount(state, 'item_kunpeng_inheritance_mark') >= 1);
  assert.equal(state.tenFiends?.qualified, true);
  assert.equal(state.tenFiends?.entries.kunpeng.stage, 2);
  assert.ok(state.combatBuild?.unlockedTitles.includes(KUNPENG_INHERITOR_TITLE));
});

test('Stage 6 Ten Fiends Long-Term Inheritance: Kunpeng 5-stage growth (Stage 3 techniques, Stage 5 locked) & other 9 fiends strictly veiled', () => {
  const state = createInitialGameState('十凶传人', 1000);
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 19;
  state.skills.footwork.level = 30;
  state.lore.plotFlags.push(
    'flag_v1_kunpeng_qualified',
    'flag_v2_core_qualified',
    'flag_v2_kunpeng_trial_cleared',
    'flag_v2_ten_fiends_qualified',
    'flag_ten_fiend_rumor_true_dragon',
    'flag_ten_fiend_rumor_phoenix',
    'flag_ten_fiend_rumor_sword_grass'
  );
  addItemToInventory(state, 'item_kunpeng_inheritance_mark', 1);
  addItemToInventory(state, 'item_kunpeng_feather', 20);
  addItemToInventory(state, 'mat_kunpeng_essence', 20);
  addItemToInventory(state, 'ore_immortal_gold', 10);
  state.defeatedBosses.push('kpc_kunpeng_echo');
  state.codex.monsters['kpc_kunpeng_echo'] = 1;

  syncTenFiendsProgress(state);
  assert.equal(state.tenFiends!.qualified, true);
  assert.equal(state.tenFiends!.entries.kunpeng.stage, 2);

  // Advance Stage 2 -> Stage 3 (领悟): must unlock tech_kunpeng_swift_step & tech_kunpeng_yinyang_wing
  const adv3 = advanceKunpengStage(state);
  assert.equal(adv3.ok, true);
  assert.equal(adv3.newStage, 3);
  assert.ok(state.techniques['tech_kunpeng_swift_step']);
  assert.ok(state.techniques['tech_kunpeng_yinyang_wing']);

  // Advance Stage 3 -> Stage 4 (精通): requires realm >= 20 -> fails at 19, passes at 20
  assert.equal(advanceKunpengStage(state).ok, false);
  state.realmIndex = 20;
  const adv4 = advanceKunpengStage(state);
  assert.equal(adv4.ok, true);
  assert.equal(adv4.newStage, 4);
  const kpBonus = getKunpengActiveBonuses(state);
  assert.equal(kpBonus.stage, 4);
  assert.ok(kpBonus.dodgeRate > 0.1 && kpBonus.hasDodgeCounter);

  // Stage 5 (完整传承) MUST stay locked even at realm 29
  state.realmIndex = 29;
  const check5 = checkKunpengNextStage(state);
  assert.equal(check5.canAdvance, false);
  assert.equal(check5.nextStageSpec?.futureLocked, true);
  assert.equal(advanceKunpengStage(state).ok, false);

  // All 9 non-Kunpeng Ten Fiends MUST remain at stage 0 (rumor traces only)
  assert.equal(TEN_FIEND_LIST.length, 10);
  for (const fiend of TEN_FIEND_LIST) {
    if (fiend.id === 'kunpeng') continue;
    assert.equal(fiend.openInCurrentVolume, false);
    assert.equal(state.tenFiends!.entries[fiend.id].stage, 0);
  }
  assert.equal(state.tenFiends!.entries.true_dragon.rumorDiscovered, true);
  assert.equal(state.tenFiends!.entries.immortal_phoenix.rumorDiscovered, true);
  assert.equal(state.tenFiends!.entries.nine_leaf_sword_grass.rumorDiscovered, true);
});

test('Stage 6 Five Combat Styles, Auto-Combat Strategy, Presets, Buff Pills, and Style-Weighted Auto-Equip', () => {
  const state = createInitialGameState('流派宗师', 1000);
  state.realmIndex = 10;
  state.baseAttributes.strength = 80;
  state.baseAttributes.constitution = 80;
  state.baseAttributes.agility = 120;
  state.baseAttributes.boneRoot = 90;
  state.baseAttributes.comprehension = 80;

  // Unequip default starter fist so we test priority cleanly between qingfeng_sword and iron_palm
  for (const tp of Object.values(state.techniques)) {
    tp.equipped = false;
  }
  state.techniques['tech_cloud_step'] = { id: 'tech_cloud_step', level: 5, proficiency: 0, equipped: true };
  state.techniques['tech_qingfeng_sword'] = { id: 'tech_qingfeng_sword', level: 5, proficiency: 0, equipped: true };
  state.techniques['tech_iron_palm'] = { id: 'tech_iron_palm', level: 5, proficiency: 0, equipped: true };

  // Compare DerivedStats across all 5 styles
  setActiveCombatStyle(state, 'sword');
  const swordStats = computeDerivedStats(state);
  setActiveCombatStyle(state, 'blade');
  const bladeStats = computeDerivedStats(state);
  setActiveCombatStyle(state, 'body');
  const bodyStats = computeDerivedStats(state);
  setActiveCombatStyle(state, 'agility');
  const agilityStats = computeDerivedStats(state);
  setActiveCombatStyle(state, 'five_elements');
  const fiveElStats = computeDerivedStats(state);

  assert.ok(swordStats.critRate > bodyStats.critRate, 'Sword style should have higher crit than Body style');
  assert.ok(bladeStats.armorPen > swordStats.armorPen, 'Blade style should have stronger armor penetration');
  assert.ok(bodyStats.maxHp > agilityStats.maxHp && bodyStats.dmgReduction > agilityStats.dmgReduction);
  assert.ok(agilityStats.dodgeRate > bodyStats.dodgeRate && agilityStats.attackSpeed > bodyStats.attackSpeed);
  assert.ok(fiveElStats.elementPen > bodyStats.elementPen && fiveElStats.qiRegen > bladeStats.qiRegen);

  // Auto-combat strategy: skill priority, cast conditions, Qi floor
  state.currentQi = 500;
  state.combat.monsterHp = 1000;
  state.combat.monsterMaxHp = 1000;
  updateSkillRule(state, 'tech_qingfeng_sword', { enabled: true, condition: 'boss_or_elite' });
  updateSkillRule(state, 'tech_iron_palm', { enabled: true, condition: 'always' });
  reorderSkillRule(state, 'tech_qingfeng_sword', 'up');

  const normalMob = MONSTERS.wild_rabbit;
  const bossMob = MONSTERS.crimson_demon_lord;
  // Against normal mob, boss_or_elite skill is skipped in favor of always skill
  const pickNormal = selectAutoCombatSkill(state, swordStats, normalMob);
  assert.equal(pickNormal, 'tech_iron_palm');
  // Against boss, higher-priority boss_or_elite skill triggers first
  const pickBoss = selectAutoCombatSkill(state, swordStats, bossMob);
  assert.equal(pickBoss, 'tech_qingfeng_sword');

  // Qi floor stops skill casting when Qi ratio < stopSkillBelowQiPct
  updateAutoCombatStrategy(state, { stopSkillBelowQiPct: 0.4 });
  state.currentQi = Math.floor(swordStats.maxQi * 0.2);
  assert.equal(selectAutoCombatSkill(state, swordStats, bossMob), null);

  // Buff pill auto-consume
  addItemToInventory(state, 'pill_sword_focus', 2);
  updateAutoCombatStrategy(state, { autoUseBuffPills: true });
  setActiveCombatStyle(state, 'sword');
  const buffMsg = tryAutoConsumeBuffPill(state, 'boss');
  assert.ok(buffMsg && buffMsg.includes('凝锋剑心丹'));
  assert.equal(state.combatBuild!.activeBuffs.length, 1);

  // Preset save / switch / apply / delete
  const saveRes = saveCombatPreset(state, '测试身法方案');
  assert.equal(saveRes.ok, true);
  assert.ok(saveRes.preset);
  setActiveCombatStyle(state, 'body');
  assert.equal(state.combatBuild!.activeStyleId, 'body');
  assert.equal(applyCombatPreset(state, saveRes.preset!.id).ok, true);
  assert.equal(state.combatBuild!.activeStyleId, 'sword');
  assert.equal(deleteCombatPreset(state, saveRes.preset!.id).ok, true);

  // Style-weighted auto-equip prefers matching build-defining mid-tier gear
  state.realmIndex = 10;
  addItemToInventory(state, 'eq_gale_feather_boots', 1, { rarityOverride: 'rare', rng: fixedRng });
  addItemToInventory(state, 'eq_cloth_boots', 1, { rarityOverride: 'epic', rng: fixedRng });
  addItemToInventory(state, 'eq_qingfeng_jade_pendant', 1, { rarityOverride: 'rare', rng: fixedRng });
  setActiveCombatStyle(state, 'agility');
  autoEquipBestGear(state, 'agility');
  assert.equal(state.equipment.shoes?.itemId, 'eq_gale_feather_boots');
  setActiveCombatStyle(state, 'sword');
  autoEquipBestGear(state, 'sword');
  assert.equal(state.equipment.necklace?.itemId, 'eq_qingfeng_jade_pendant');
});

test('Stage 6 Offline Boundary, Long-Term Idle Simulator (5 Archetypes x 8h/24h/72h), Supply/Cycle Audit, Mod Hot-Toggle & Legacy Save', () => {
  // 1. Offline settlement includes clear boundary note & never skips exploration/puzzles
  const state = createInitialGameState('长线挂机侠', 1000);
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 19;
  state.lore.plotFlags.push('flag_v1_kunpeng_qualified');
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  startCultivatingActivity(state);
  const off24 = calculateAndApplyOfflineProgress(state, 86400, fixedRng);
  assert.ok(off24);
  assert.ok(off24.offlineBoundaryNote && off24.offlineBoundaryNote.includes('完整保留供在线亲历'));
  assert.equal(state.exploration!.completedNodes.length, 0);

  // 2. Long-Term Idle Simulator across 8h_offline, 24h_offline, multi_72h for all 5 archetypes A-E
  for (const duration of ['8h_offline', '24h_offline', 'multi_72h'] as const) {
    const reports = runAllArchetypeSimulations(state, duration);
    assert.equal(reports.length, 5);
    for (const rep of reports) {
      assert.equal(rep.numericHealthy, true, `${rep.archetypeName} (${duration}) must remain numerically healthy`);
      assert.equal(rep.offlineSkippedExploration, false, `${rep.archetypeName} (${duration}) must never skip exploration`);
      assert.equal(rep.unreachableMaterialCount, 0, `${rep.archetypeName} (${duration}) must have 0 unreachable materials`);
      assert.equal(rep.canAdvanceMainline, true, `${rep.archetypeName} (${duration}) must remain mainline-ready`);
    }
  }

  // 3. Full supply-chain & recipe circular-dependency audit with Volume 2 Mod enabled
  const supplyAudit = auditMaterialSupplyChain(state);
  const unreachable = supplyAudit.filter((e) => e.status === 'unreachable_error');
  assert.equal(
    unreachable.length,
    0,
    `Unreachable materials found: ${unreachable.map((u) => u.itemId).join(', ')}`
  );
  const graphAudit = auditExplorationGraph(state);
  assert.equal(graphAudit.hasCycles, false);
  assert.equal((graphAudit.recipeCycles ?? []).length, 0);
  assert.equal(graphAudit.unreachableMainNodes.length, 0);
  assert.equal(graphAudit.missingPuzzleRefs.length, 0);

  // 4. Mod OFF -> ON hot-toggle preserves Volume 2 exploration, puzzles, tenFiends & items losslessly
  state.currentMapId = 'beihai_outer';
  state.lore.plotFlags.push('flag_v2_kunpeng_trial_cleared', 'flag_v2_ten_fiends_qualified');
  addItemToInventory(state, 'item_kunpeng_inheritance_mark', 1);
  syncTenFiendsProgress(state);
  assert.equal(state.tenFiends!.entries.kunpeng.stage, 2);

  toggleModPack(state, 'perfect_zhetian', false);
  assert.equal(state.currentMapId, 'novice_village', 'Must sanitize player out of Volume 2 Mod map when Mod disabled');
  assert.equal(getVisibleMaps(state).some((m) => m.id === 'beihai_outer'), false);
  assert.equal(getItemCount(state, 'item_kunpeng_inheritance_mark'), 1, 'Mod items must not be deleted');

  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(state.tenFiends!.entries.kunpeng.stage, 2, 'Ten Fiends progress must restore losslessly');
  assert.equal(state.tenFiends!.qualified, true);
  assert.equal(getVisibleMaps(state).some((m) => m.id === 'beihai_outer'), true);

  // 5. Legacy save without tenFiends / combatBuild parses cleanly without crashing
  const rawSave = JSON.parse(exportSaveJson(state));
  delete rawSave.tenFiends;
  delete rawSave.combatBuild;
  const migrated = parseSaveJson(JSON.stringify(rawSave));
  assert.ok(migrated);
  assert.ok(migrated.tenFiends && migrated.tenFiends.entries.kunpeng);
  assert.ok(migrated.combatBuild && migrated.combatBuild.activeStyleId === 'sword');
});

test('Stage 7 Interactive Exploration: npc_gw_herb_elder hand-in, Historical Clue accept -> on-map fortune, Legend Character visit -> kill quest -> claim', () => {
  const state = createInitialGameState('大荒探秘侠', 1000);
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 19; // 炼虚期
  state.lore.plotFlags.push('flag_v1_stone_village_core', 'flag_v1_great_wilderness_core');
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  // 1. npc_gw_herb_elder exists on great_wilderness and completes node_gw_side_herb_valley
  state.currentMapId = 'great_wilderness';
  state.exploration!.completedNodes.push('node_gw_enter_trail');
  const herbActions = getNpcExplorationActions(state, 'npc_gw_herb_elder');
  assert.ok(herbActions.some((n) => n.nodeId === 'node_gw_side_herb_valley'));
  addItemToInventory(state, 'herb_baiduan_elixir', 3);
  const handinRes = interactNpcForExploration(
    state,
    'npc_gw_herb_elder',
    'node_gw_side_herb_valley',
    'handin_items'
  );
  assert.equal(handinRes.ok, true, handinRes.message);
  assert.ok(state.exploration!.completedNodes.includes('node_gw_side_herb_valley'));

  // 2. Historical Clue: accept -> wrong map rejected -> correct map investigates & grants random fortune
  state.lore.discoveredClues.push('clue_stone_village_willow', 'clue_baiduan_ten_vicious');
  state.lore.plotFlags.push('flag_v1_baiduan_cleared');
  if (!state.lore.unlockedEras.includes('luan_gu_three_thousand')) {
    state.lore.unlockedEras.push('luan_gu_three_thousand');
  }
  syncAllWorldLore(state);
  if (!state.unlockedMaps.includes('three_thousand_provinces')) {
    state.unlockedMaps.push('three_thousand_provinces');
  }
  const clue = HISTORICAL_CLUES.find((c) => c.id === 'clue_xiangu_war_stele')!;
  assert.ok(clue);
  const acceptRes = acceptHistoricalClue(state, clue.id);
  assert.equal(acceptRes.ok, true, acceptRes.reason ?? acceptRes.message);
  assert.ok(state.lore.acceptedClues?.includes(clue.id));

  state.currentMapId = 'novice_village';
  const wrongMapRes = investigateAcceptedClueOnMap(state, clue.id, () => 0.1);
  assert.equal(wrongMapRes.ok, false, 'Clue must require visiting its target map');

  state.currentMapId = clue.mapId;
  const beforeStr = state.baseAttributes.strength;
  const rightMapRes = investigateAcceptedClueOnMap(state, clue.id, () => 0.1);
  assert.equal(rightMapRes.ok, true, rightMapRes.reason ?? rightMapRes.fortune?.label);
  assert.ok(rightMapRes.fortune, 'On-map clue investigation must grant a random fortune');
  assert.ok(state.lore.discoveredClues.includes(clue.id));
  assert.ok(state.baseAttributes.strength >= beforeStr);

  // 3. Legend Character on-map visit -> generated kill side quest -> kill tracking -> claim reward
  state.lore.discoveredClues.push('clue_baiduan_ten_vicious');
  syncAllWorldLore(state);
  state.currentMapId = 'novice_village';
  const wrongCharVisit = startCharacterVisitQuest(state, 'char_huo_linger');
  assert.equal(wrongCharVisit.ok, false, 'Visiting character must require standing on their map');

  state.currentMapId = 'great_wilderness';
  const startQuestRes = startCharacterVisitQuest(state, 'char_huo_linger');
  assert.equal(startQuestRes.ok, true, startQuestRes.message);
  assert.ok(startQuestRes.quest);
  const sq = startQuestRes.quest!;
  assert.equal(sq.status, 'active');
  assert.ok(sq.requiredKills >= 5);

  // Claiming before kills complete must fail
  assert.equal(claimCharacterVisitQuest(state, 'char_huo_linger').ok, false);

  // Simulate killing required monsters
  for (let i = 0; i < sq.requiredKills; i += 1) {
    recordCharacterSideQuestKill(state, sq.targetMonsterId, sq.targetMapId);
  }
  assert.equal(state.lore.characterSideQuests?.['char_huo_linger']?.status, 'completed');

  const xpBefore = state.cultivationXp;
  const claimRes = claimCharacterVisitQuest(state, 'char_huo_linger');
  assert.equal(claimRes.ok, true, claimRes.message);
  assert.equal(state.lore.characterSideQuests?.['char_huo_linger']?.status, 'claimed');
  assert.ok(state.cultivationXp > xpBefore);
});

test('Stage 7 Talents (天赋神通) 414 Catalog Counts, Zero Realm-Only >SR, 柳神宝术 Stone Village Gate, 13-Step 他化自在 Evolution & Mod Hot-Toggle', () => {
  const state = createInitialGameState('荒天帝传人', 1000);

  // 1. Exact target counts across all 9 tiers (Total = 414) + zero duplicate names
  const expectedCounts: Record<string, number> = {
    R: 100,
    SR: 80,
    SSR: 60,
    UR: 50,
    EX: 40,
    'EX+': 30,
    'EX++': 20,
    'EX+++': 30,
    UEX: 4,
  };
  for (const tier of TALENT_TIER_ORDER) {
    const actual = TALENT_LIST.filter((t) => t.tier === tier).length;
    assert.equal(
      actual,
      expectedCounts[tier],
      `Tier ${tier} must have exactly ${expectedCounts[tier]} talents (got ${actual})`
    );
  }
  assert.equal(TALENT_LIST.length, 414);
  const uniqueNames = new Set(TALENT_LIST.map((t) => t.name));
  assert.equal(uniqueNames.size, TALENT_LIST.length, 'Every talent must have a distinct name');

  // 2. Strict Invariant: NO talent strictly above SR may use realm_unlock or lack a real gameplay unlockGate / boss_drop
  const aboveSrTiers = new Set(['SSR', 'UR', 'EX', 'EX+', 'EX++', 'EX+++', 'UEX']);
  for (const t of TALENT_LIST) {
    if (!aboveSrTiers.has(t.tier)) continue;
    assert.notEqual(
      t.obtainMode,
      'realm_unlock',
      `Talent ${t.id} (${t.tier} ${t.name}) strictly above SR must NOT be realm_unlock`
    );
    if (t.obtainMode !== 'boss_drop') {
      const g = t.unlockGate;
      const hasRealGate = Boolean(
        g &&
          ((g.requiredMapAllExploration?.length ?? 0) > 0 ||
            (g.requiredExplorationNodes?.length ?? 0) > 0 ||
            (g.requiredPuzzles?.length ?? 0) > 0 ||
            (g.requiredClues?.length ?? 0) > 0 ||
            (g.requiredPlotFlags?.length ?? 0) > 0 ||
            (g.requiredDefeatedBosses?.length ?? 0) > 0 ||
            (g.requiredMonsterKills?.length ?? 0) > 0 ||
            Object.keys(g.requiredBossCategoryKills ?? {}).length > 0 ||
            Object.keys(g.requiredSkills ?? {}).length > 0 ||
            (g.requiredQuests?.length ?? 0) > 0 ||
            g.requiredKunpengStage !== undefined ||
            (g.requiredUnlockedMaps?.length ?? 0) > 0 ||
            g.requiredTechniqueLevel !== undefined)
      );
      assert.equal(
        hasRealGate,
        true,
        `Talent ${t.id} (${t.tier} ${t.name}) strictly above SR must have a concrete unlockGate`
      );
    }
  }

  // 2b. Referential Integrity Audit across ALL 414 talents: every referenced skill, boss, monster, node, puzzle, clue, map must exist
  const validNodeIds = new Set(EXPLORATION_NODES.map((n) => n.id));
  const validClueIds = new Set(HISTORICAL_CLUES.map((c) => c.id));
  const validMapIds = new Set(MAP_LIST.map((m) => m.id));
  for (const t of TALENT_LIST) {
    const g = t.unlockGate;
    if (!g) continue;
    for (const sk of Object.keys(g.requiredSkills ?? {})) {
      assert.ok(SKILLS[sk as keyof typeof SKILLS], `Invalid skill "${sk}" on talent ${t.id}`);
    }
    for (const bId of g.requiredDefeatedBosses ?? []) {
      assert.ok(MONSTERS[bId], `Invalid boss "${bId}" on talent ${t.id}`);
    }
    for (const req of g.requiredMonsterKills ?? []) {
      assert.ok(MONSTERS[req.monsterId], `Invalid monster "${req.monsterId}" on talent ${t.id}`);
    }
    for (const nId of g.requiredExplorationNodes ?? []) {
      assert.ok(validNodeIds.has(nId), `Invalid node "${nId}" on talent ${t.id}`);
    }
    for (const pId of g.requiredPuzzles ?? []) {
      assert.ok(EXPLORATION_PUZZLES[pId], `Invalid puzzle "${pId}" on talent ${t.id}`);
    }
    for (const cId of g.requiredClues ?? []) {
      assert.ok(validClueIds.has(cId), `Invalid clue "${cId}" on talent ${t.id}`);
    }
    for (const mapId of [...(g.requiredMapAllExploration ?? []), ...(g.requiredUnlockedMaps ?? [])]) {
      assert.ok(validMapIds.has(mapId), `Invalid map "${mapId}" on talent ${t.id}`);
    }
  }

  // 3. Vanilla (Mod OFF) hides Mod talents cleanly & still provides >=10 EX+++ and >=1 UEX
  const vanillaTalents = getVisibleTalents(state);
  assert.equal(vanillaTalents.some((t) => t.modId === 'perfect_zhetian'), false);
  assert.ok(vanillaTalents.filter((t) => t.tier === 'EX+++').length >= 10);
  assert.ok(vanillaTalents.filter((t) => t.tier === 'UEX').length >= 1);

  // 4. Enable Mod and test strict Stone Village full-exploration + hidden gate on 柳神宝术 (SR)
  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(TAHUA_CHAIN_IDS.length, 13, '他化自在 chain must have 13 steps');
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 29;
  state.cultivationXp = 1e24;

  // Step #1 上苍之手 requires Prologue exploration node first
  assert.equal(
    canUnlockTalent(state, 'tal_mod_hand_of_heaven').canUnlock,
    false,
    '上苍之手 must stay locked before Prologue relic exploration'
  );
  state.exploration!.completedNodes.push('node_v1_prologue_relic');
  assert.equal(unlockTalent(state, 'tal_mod_hand_of_heaven').ok, true);
  while ((state.talents.entries['tal_mod_hand_of_heaven']?.comprehension ?? 0) < 100) {
    comprehendTalent(state, 'tal_mod_hand_of_heaven', 25);
  }

  // Step #2 柳神宝术 (SR) MUST remain locked until ALL stone_village exploration & hidden nodes + puzzles are complete!
  const willowBeforeSv = canUnlockTalent(state, 'tal_mod_willow_art');
  assert.equal(willowBeforeSv.canUnlock, false, '柳神宝术 must be blocked before Stone Village full exploration');
  assert.ok(willowBeforeSv.checks.some((c) => !c.met && c.label.includes('石村')));

  // Complete all non-hidden nodes on stone_village only -> STILL blocked because hidden node node_sv_hidden_dew is missing!
  const svNodes = EXPLORATION_NODES.filter(
    (n) => n.mapId === 'stone_village' && n.category !== 'repeatable'
  );
  for (const n of svNodes) {
    if (n.id === 'node_sv_hidden_dew') continue;
    if (!state.exploration!.completedNodes.includes(n.id)) {
      state.exploration!.completedNodes.push(n.id);
    }
  }
  state.exploration!.puzzles['puz_sv_altar_pillars'] = {
    puzzleId: 'puz_sv_altar_pillars',
    solved: true,
    currentStage: 1,
    attempts: 1,
    hintsUnlocked: 0,
    perfectClear: true,
  };
  assert.equal(
    canUnlockTalent(state, 'tal_mod_willow_art').canUnlock,
    false,
    '柳神宝术 must remain locked if Stone Village hidden opportunity (node_sv_hidden_dew) is incomplete'
  );

  // Now complete Stone Village hidden opportunity & puzzle -> 柳神宝术 unlocks!
  state.exploration!.completedNodes.push('node_sv_hidden_dew');
  state.exploration!.puzzles['puz_sv_hidden_willow_rain'] = {
    puzzleId: 'puz_sv_hidden_willow_rain',
    solved: true,
    currentStage: 2,
    attempts: 1,
    hintsUnlocked: 0,
    perfectClear: true,
  };
  assert.equal(canUnlockTalent(state, 'tal_mod_willow_art').canUnlock, true);

  // 5. Satisfy remaining Volume 1 + Volume 2 explorations, puzzles, clues, Kunpeng Stage 4, and Dark Bosses to walk steps #2..#13
  for (const n of EXPLORATION_NODES) {
    if (n.category !== 'repeatable' && !state.exploration!.completedNodes.includes(n.id)) {
      state.exploration!.completedNodes.push(n.id);
    }
  }
  for (const p of Object.values(EXPLORATION_PUZZLES)) {
    state.exploration!.puzzles[p.id] = {
      puzzleId: p.id,
      solved: true,
      currentStage: p.stages?.length ?? 1,
      attempts: 1,
      hintsUnlocked: 0,
      perfectClear: true,
    };
  }
  for (const c of HISTORICAL_CLUES) {
    if (!state.lore.discoveredClues.includes(c.id)) {
      state.lore.discoveredClues.push(c.id);
    }
  }
  state.tenFiends!.qualified = true;
  state.tenFiends!.entries.kunpeng.stage = 4;
  for (const bId of [
    'anlan_projection',
    'special_boss_cangdi',
    'special_boss_hongdi',
    'special_boss_yudi',
    'special_boss_mieshi',
    'special_boss_corpse_emperor',
  ]) {
    if (!state.defeatedBosses.includes(bId)) state.defeatedBosses.push(bId);
  }

  const baseStatsBefore = computeDerivedStats(state);

  for (let i = 1; i < TAHUA_CHAIN_IDS.length; i += 1) {
    const id = TAHUA_CHAIN_IDS[i];
    const check = canUnlockTalent(state, id);
    assert.equal(check.canUnlock, true, `Step #${i + 1} (${id}) should unlock: ${check.reasons.join('; ')}`);
    const res = unlockTalent(state, id);
    assert.equal(res.ok, true, res.message);
    while ((state.talents.entries[id]?.comprehension ?? 0) < 100) {
      const compRes = comprehendTalent(state, id, 25);
      assert.equal(compRes.ok, true, compRes.message);
    }
  }

  const finalId = TAHUA_CHAIN_IDS[TAHUA_CHAIN_IDS.length - 1];
  const finalDef = TALENTS[finalId];
  assert.equal(finalDef.tier, 'UEX');
  assert.equal(finalDef.unique, true);
  assert.equal(finalDef.bonuses.atkPct, 10);
  assert.equal(finalDef.bonuses.maxHpPct, 10);
  assert.equal(finalDef.bonuses.defPct, 10);
  assert.equal(finalDef.bonuses.maxQiPct, 10);
  assert.equal(finalDef.bonuses.hitRatePct, 10);
  assert.equal(finalDef.bonuses.critDmgPct, 10);
  assert.equal(finalDef.bonuses.skillXpMultPct, 10);
  assert.equal(finalDef.bonuses.cultivationRatePct, 10);
  assert.equal(finalDef.bonuses.spiritSensePct, 10);

  // Cannot duplicate unique UEX talent via unlock or drop
  assert.equal(unlockTalent(state, finalId).ok, false);
  assert.equal(grantTalentFromDrop(state, finalId).granted, false);

  // Bonuses apply massively to derived stats
  const agg = getTalentStatBonuses(state);
  assert.ok(agg.atkPct >= 10);
  assert.ok(agg.maxHpPct >= 10);
  const boostedStats = computeDerivedStats(state);
  assert.ok(boostedStats.atk > baseStatsBefore.atk * 10);
  assert.ok(boostedStats.maxHp > baseStatsBefore.maxHp * 10);

  // Toggle active off/on works
  const offRes = toggleTalentActive(state, finalId);
  assert.equal(offRes.ok, true);
  assert.equal(offRes.active, false);
  toggleTalentActive(state, finalId);

  // Mod hot-toggle OFF suspends Mod talent bonuses cleanly & ON restores losslessly
  toggleModPack(state, 'perfect_zhetian', false);
  const vanillaAgg = getTalentStatBonuses(state);
  assert.equal(vanillaAgg.atkPct, 0);
  toggleModPack(state, 'perfect_zhetian', true);
  assert.equal(state.talents.entries[finalId]?.unlocked, true);
  assert.ok(getTalentStatBonuses(state).atkPct >= 10);
});

test('Stage 7 Endgame 6 Boss Maps (60 Sequential + 12 Mod Special Bosses), Respawns, Hidden Stats, 20x/50x Drop Reduction & Beyond-Dao +1% Batch Pills', () => {
  const state = createInitialGameState('祭道试炼者', 1000);
  toggleModPack(state, 'perfect_zhetian', true);
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 29; // 仙帝
  syncAllWorldLore(state);
  syncUnlockedMaps(state);

  // 1. 6 Endgame Boss-only maps + 60 sequential bosses + 12 Mod special bosses
  assert.equal(Object.keys(ENDGAME_MAPS).length, 6);
  const seqCount =
    ENDGAME_TIER_BOSS_IDS.xianzun.length +
    ENDGAME_TIER_BOSS_IDS.xianwang.length +
    ENDGAME_TIER_BOSS_IDS.quasidi.length +
    ENDGAME_TIER_BOSS_IDS.xiandi.length +
    ENDGAME_TIER_BOSS_IDS.jidao.length +
    ENDGAME_TIER_BOSS_IDS.beyond_jidao.length;
  assert.equal(seqCount, 60);
  const modSpecials = Object.values(ENDGAME_MONSTERS).filter((m) => m.modId === 'perfect_zhetian');
  assert.equal(modSpecials.length, 12);

  // 2. Sequential lock & respawn timers (60m = 3600s, Copper Coffin Lord = 360m = 21600s)
  const firstXz = ENDGAME_TIER_BOSS_IDS.xianzun[0];
  const secondXz = ENDGAME_TIER_BOSS_IDS.xianzun[1];
  assert.equal(MONSTERS[firstXz].respawnSec, ENDGAME_BOSS_RESPAWN_SEC);
  assert.equal(MONSTERS['special_boss_copper_coffin_lord'].respawnSec, COPPER_COFFIN_RESPAWN_SEC);

  assert.equal(checkBossAvailability(state, MONSTERS[firstXz]).available, true);
  assert.equal(checkBossAvailability(state, MONSTERS[secondXz]).available, false, 'Boss #2 must lock behind Boss #1');

  state.defeatedBosses.push(firstXz);
  assert.equal(checkBossAvailability(state, MONSTERS[secondXz]).available, true);

  // Active respawn cooldown blocks re-engagement
  state.bossRespawns[firstXz] = Date.now() + 3600 * 1000;
  const cdCheck = checkBossAvailability(state, MONSTERS[firstXz]);
  assert.equal(cdCheck.available, false);
  assert.ok((cdCheck.respawnRemainingSec ?? 0) > 3500);

  // 3. Regular monster rebalance & hidden combat stats
  assert.equal(MONSTERS['wild_rabbit'].hp, 55, 'Starter wild_rabbit must stay gentle');
  assert.equal(MONSTERS['bandit_chief'].respawnSec, 600);
  assert.ok((MONSTERS[firstXz].ignoreDefRate ?? 0) > 0);
  assert.ok((MONSTERS[firstXz].ignoreDodgeRate ?? 0) > 0);
  assert.ok((MONSTERS[firstXz].critDmgReduction ?? 0) > 0);

  // 4. Drop rate reduction (20x normal, 50x rare/equipment/boss)
  const normalDrop = getEffectiveDropChance({ itemId: 'ore_copper', chance: 0.4, minQty: 1, maxQty: 1 }, ITEMS['ore_copper']);
  assert.ok(Math.abs(normalDrop - 0.4 / 20) < 1e-9);
  const rareDrop = getEffectiveDropChance(
    { itemId: 'eq_mod_three_era_copper_coffin', chance: 0.05, minQty: 1, maxQty: 1, noPity: true },
    ITEMS['eq_mod_three_era_copper_coffin']
  );
  assert.ok(Math.abs(rareDrop - 0.05 / 50) < 1e-9);

  // 5. 7 Beyond-Dao permanent +1% cap-ignoring pills + batch usage (x10 / all remaining)
  const beforeStats = computeDerivedStats(state);
  addItemToInventory(state, 'pill_beyond_atk', 15);
  const stack = state.inventory.find((i) => i.itemId === 'pill_beyond_atk')!;
  const batchRes = useConsumableItem(state, stack.uid, 10);
  assert.equal(batchRes.ok, true, batchRes.message);
  assert.ok(batchRes.message.includes('10'));
  assert.equal(getItemCount(state, 'pill_beyond_atk'), 5);
  assert.ok(Math.abs((state.beyondDaoBonuses?.atkPct ?? 0) - 0.1) < 1e-9);

  const restRes = useConsumableItem(state, stack.uid, 999);
  assert.equal(restRes.ok, true, restRes.message);
  assert.ok(restRes.message.includes('5'));
  assert.equal(getItemCount(state, 'pill_beyond_atk'), 0);
  assert.ok(Math.abs((state.beyondDaoBonuses?.atkPct ?? 0) - 0.15) < 1e-9);

  const afterStats = computeDerivedStats(state);
  assert.ok(afterStats.atk >= Math.floor(beforeStats.atk * 1.14));
});

test('Stage 7 Technique 100-Level Escalation, Exact 240h Qi/Five-Elements Training, Gathering-Woven Realms & Immortal Emperor Full Gates', () => {
  const state = createInitialGameState('登仙问道者', 1000);

  // 1. All techniques maxLevel === 100 and Lv.50/60/70/80/90 cost multipliers scale sharply
  for (const tech of Object.values(TECHNIQUES)) {
    assert.equal(tech.maxLevel, 100, `Technique ${tech.id} must have maxLevel 100`);
  }
  const c49 = getTechniqueUpgradeCost(49);
  const c50 = getTechniqueUpgradeCost(50);
  const c60 = getTechniqueUpgradeCost(60);
  const c70 = getTechniqueUpgradeCost(70);
  const c80 = getTechniqueUpgradeCost(80);
  const c90 = getTechniqueUpgradeCost(90);
  assert.ok(c50 >= c49 * 15, 'Lv.50 should jump by 20x tier multiplier');
  assert.ok(c60 > c50 * 2);
  assert.ok(c70 > c60 * 2);
  assert.ok(c80 > c70 * 2);
  assert.ok(c90 > c80 * 2);

  // 2. Exact 240-hour (864,000s) Lv.1 -> Lv.99 calibration for qiBreathing & fiveElements
  assert.equal(IMMORTAL_BRANCH_TRAIN_SECONDS, 240 * 3600);
  const totalXpTo99 = getTotalSkillXpToMax();
  const ratePerSec = getImmortalBranchXpPerSec();
  assert.ok(Math.abs(ratePerSec * IMMORTAL_BRANCH_TRAIN_SECONDS - totalXpTo99) < 1e-6);

  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.realmIndex = 13;
  // Reset qiBreathing to Lv.1 0 XP and verify online + offline reach exact 240h pace
  state.skills.qiBreathing = { level: 1, xp: 0 };
  startImmortalBranchTraining(state, 'qiBreathingTrain');
  assert.equal(state.activity.type, 'cultivating');
  assert.equal(state.activity.mode, 'qiBreathingTrain');

  // 10 offline chunks of 24h (= 240h total) should reach Lv.99 cleanly at 1x speed
  for (let d = 0; d < 10; d += 1) {
    calculateAndApplyOfflineProgress(state, 86400, fixedRng);
  }
  assert.equal(state.skills.qiBreathing.level, 99, '10 x 24h = 240h offline must hit Lv.99');

  // 3. Gathering woven across realms (requiredSkills up to Lv.98) & exclusive materials up to 99,999
  const hasHighGatheringReq = REALMS.some(
    (r) => (r.breakthroughReq.requiredSkills?.mining ?? 0) >= 90
  );
  assert.equal(hasHighGatheringReq, true, 'High realms must require progressive gathering skills');

  const emperorRealm = REALMS[29];
  assert.equal(emperorRealm.fullName, '仙帝');
  const emperorPillRecipe = CRAFTING_RECIPES.find((r) => r.outputItemId === 'pill_immortal_emperor')!;
  assert.ok(emperorPillRecipe, 'Immortal Emperor breakthrough pill recipe must exist');
  assert.ok(
    emperorPillRecipe.ingredients.some((it) => it.count >= 99999),
    'Immortal Emperor breakthrough pill recipe must require 99,999 exclusive endgame material'
  );

  // 4. Immortal Emperor (realmIndex 28 -> 29) full gates block until ALL requirements met
  state.realmIndex = 28; // 准仙帝
  state.cultivationXp = emperorRealm.breakthroughReq.cultivationXp * 2;
  state.baseAttributes = {
    strength: 2e7,
    agility: 2e7,
    constitution: 2e7,
    boneRoot: 2e7,
    comprehension: 2e7,
  };
  for (const reqItem of emperorRealm.breakthroughReq.requiredItems ?? []) {
    addItemToInventory(state, reqItem.itemId, reqItem.count);
  }
  if (emperorRealm.breakthroughReq.trialBossId) {
    state.defeatedBosses.push(emperorRealm.breakthroughReq.trialBossId);
  }

  // Should fail before skills Lv.99, talents, and 99,999 boss kills
  const blockedCheck = checkBreakthroughRequirements(state);
  assert.equal(blockedCheck.canBreakthrough, false);
  assert.ok(blockedCheck.checks.some((c) => !c.met && c.label.includes('EX+++')));
  assert.ok(blockedCheck.checks.some((c) => !c.met && c.label.includes('UEX')));
  assert.ok(blockedCheck.checks.some((c) => !c.met && c.label.includes('仙尊')));

  // Satisfy all 15 skills Lv.99 + boss kills + 4 techniques Lv.90 to unlock vanilla EX+++ & UEX challenge gates
  for (const skId of Object.keys(state.skills)) {
    state.skills[skId as keyof typeof state.skills].level = 99;
  }
  for (const bId of [
    'anlan_projection',
    'dark_quasi_emperor_echo',
    'corpse_emperor_remnant',
    ...ENDGAME_TIER_BOSS_IDS.xianzun,
    ...ENDGAME_TIER_BOSS_IDS.xianwang,
    ...ENDGAME_TIER_BOSS_IDS.quasidi,
  ]) {
    if (!state.defeatedBosses.includes(bId)) state.defeatedBosses.push(bId);
  }
  const sampleTechIds = Object.keys(TECHNIQUES).slice(0, 5);
  for (const tid of sampleTechIds) {
    state.techniques[tid] = { id: tid, level: 90, proficiency: 0, equipped: false };
  }
  // Satisfy 99,999 boss kills per tier (also satisfies UEX quasidi: 100 boss category gate)
  state.bossCategoryKills = {
    xianzun: 99999,
    xianwang: 99999,
    quasidi: 99999,
    xiandi: 0,
    jidao: 0,
    beyond_jidao: 0,
  };

  // Satisfy >=10 EX+++ and >=1 UEX (using vanilla talents — Mod stays OFF!)
  const vanillaEx3 = TALENT_LIST.filter((t) => !t.modId && t.tier === 'EX+++').slice(0, 10);
  for (const t of vanillaEx3) {
    const u = unlockTalent(state, t.id);
    assert.equal(u.ok, true, `Failed to unlock vanilla EX+++ ${t.id}: ${u.message}`);
    state.talents.entries[t.id].comprehension = 100;
  }
  const vanillaUex = TALENTS['tal_base_uex_primordial_origin'];
  const uUex = unlockTalent(state, vanillaUex.id);
  assert.equal(uUex.ok, true, `Failed to unlock vanilla UEX: ${uUex.message}`);
  assert.equal(countOwnedTalentsByTier(state, 'EX+++'), 10);
  assert.equal(countOwnedTalentsByTier(state, 'UEX'), 1);

  const readyCheck = checkBreakthroughRequirements(state);
  assert.equal(
    readyCheck.canBreakthrough,
    true,
    `Immortal Emperor should now be ready, unmet: ${readyCheck.checks
      .filter((c) => !c.met)
      .map((c) => `${c.label}:${c.detail}`)
      .join(', ')}`
  );
  const btRes = attemptRealmBreakthrough(state);
  assert.equal(btRes.ok, true, btRes.reason);
  assert.equal(state.realmIndex, 29);
});





