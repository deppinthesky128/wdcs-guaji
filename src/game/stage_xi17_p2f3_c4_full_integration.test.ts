import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AboveHeavensView } from '../components/AboveHeavensView';
import { ChronicleView } from '../components/ChronicleView';
import { ProgressionViews } from '../components/ProgressionViews';
import {
  V11_FINAL_BOSS_ID,
  V11_SAFE_HUB_MAP_ID,
  XI_ALL_CLUE_COMPARES,
  XI_CH5_ENDGAME_PREREQUISITES,
  XI_CROSS_MAP_CHAINS,
  XI_ERA_RELICS_META,
  XI_M17_MAP_ID,
  XI_PROJECTION_BOSS_ID,
  VOLUME11_COLLECTION_ACHIEVEMENTS,
} from './data/aboveHeavensSystemsData';
import {
  VOLUME11_FORMAL_MAP_IDS,
  VOLUME11_HISTORICAL_CLUES,
  VOLUME11_ITEMS,
  VOLUME11_NODES,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import {
  VOLUME12_HISTORICAL_CLUES,
  VOLUME12_NODES,
  VOLUME12_QUESTS,
} from './data/volume12WorldData';
import { EXPLORATION_NODE_MAP, EXPLORATION_NODES } from './data/explorationData';
import { MAPS } from './data/maps';
import { REALMS } from './data/realms';
import { ACHIEVEMENTS, QUESTS } from './data/techniques';
import { HISTORICAL_CLUES } from './data/worldLore';
import {
  XI_CIV_TIER2_RESEARCH_POINTS,
  XI_FORMAL_CIVILIZATION_KEYS,
  advanceXiAnomalyObservation,
  compareXiHistoricalClues,
  countXiCivilizationsAtLeastTier,
  enterAboveHeavens,
  getXiEndgamePrerequisiteStatuses,
  getXiEraRelicCollectionSummary,
  grantUniqueV11EraRelic,
  observeM17Periphery,
  runVolume11Diagnostics,
  syncV11CollectionAchievements,
} from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
import {
  claimRepeatablePatrol,
  investigateExplorationNode,
  startRepeatablePatrol,
  triggerSecretRealmEncounter,
} from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION, migrateGameStateModSchema } from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  canAcceptQuest,
  claimQuestReward,
  interactNpcForQuest,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  setActiveSlotSession,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { ensureUltimateAncientLandState } from './systems/ultimateAncientLandSystem';
import { GameState } from './types';

function createMockLocalStorage(): Storage {
  const store = new Map<string, string>();
  return {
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
}

const originalWindow = (globalThis as { window?: unknown }).window;
const originalLocalStorage = (globalThis as { localStorage?: unknown }).localStorage;

function installMockStorage(): void {
  const ls = createMockLocalStorage();
  (globalThis as { window?: unknown }).window = { localStorage: ls };
  (globalThis as { localStorage?: unknown }).localStorage = ls;
}

afterEach(() => {
  setActiveSlotSession(null);
  (globalThis as { window?: unknown }).window = originalWindow;
  (globalThis as { localStorage?: unknown }).localStorage = originalLocalStorage;
});

function createFullIntegrationState(name = '全卷终验道君'): GameState {
  const state = createInitialGameState(name, { now: 1_780_000_000_000 });
  state.stage = 'immortal';
  state.realmIndex = 29;
  state.cultivationXp = 1e22;
  toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
  ensureSeaOfRealmsState(state);
  ensureUltimateAncientLandState(state);
  for (const fl of [
    'flag_v10_ancient_land_entered',
    'flag_v10_realm_sea_cleared',
    'flag_v10_quasi_emperor_slain',
    'flag_v10_finale_cleared',
    'flag_v11_above_heavens_coords',
  ]) {
    grantPlotFlag(state, fl);
  }
  syncUnlockedMaps(state);
  const entered = enterAboveHeavens(state, 1_780_000_001_000);
  assert.equal(entered.ok, true, `Failed to enter Volume 11: ${entered.message}`);
  state.currentMapId = V11_SAFE_HUB_MAP_ID;
  addItemToInventory(state, 'mat_v11_origin_rune_plate', 40);
  addItemToInventory(state, 'mat_v11_seal_core_shard', 30);
  addItemToInventory(state, 'mat_v11_pure_jade_ash', 40);
  addItemToInventory(state, 'mat_v11_sky_gold_grain', 40);
  addItemToInventory(state, 'mat_v11_weird_mist_crystal', 40);
  addItemToInventory(state, 'pill_v11_clear_source_dew', 20);
  return state;
}

function defeatProjectionInCombat(state: GameState): void {
  addItemToInventory(state, 'eq_v11_seal_origin_sword', 1);
  const sword = state.inventory.find((i) => i.itemId === 'eq_v11_seal_origin_sword');
  if (sword) {
    state.equipment.weapon = sword;
  }
  state.beyondDaoBonuses.atkPct = 1e13;
  state.beyondDaoBonuses.maxHpPct = 1e14;
  state.beyondDaoBonuses.defPct = 1e12;
  state.combatBuild.strategy.healThreshold = 0;
  state.settings.autoEatThreshold = 0;
  state.combatBuild.activeStyleId = 'sword';
  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;

  const startRes = startCombatActivity(state, 'xi_m16_source_echo_land', XI_PROJECTION_BOSS_ID, false);
  assert.equal(startRes.ok, true, `Projection combat failed to start: ${startRes.reason}`);
  let guard = 0;
  while (state.activity.type === 'combat' && guard < 10000) {
    guard += 1;
    const tick = tickCombat(state, 0.01, () => 0.5);
    if (tick.killed) break;
  }
  assert.equal(state.defeatedBosses.includes(XI_PROJECTION_BOSS_ID), true, 'Expected projection defeat');
  state.currentMapId = V11_SAFE_HUB_MAP_ID;
}

function advanceCompleteMainlineCh1ToCh5(state: GameState): void {
  const mainQuests = VOLUME11_QUESTS.filter((q) => q.type === 'main');
  assert.equal(mainQuests.length, 35);
  state.codex.monsters['v11_mob_mist_puppet'] = 10;

  const cmpMap: Record<string, Parameters<typeof compareXiHistoricalClues>[1]> = {
    flag_xi_ch1_02_compare_done: 'compare_clues_m01_m02',
    flag_xi_ch1_beneath_embers_synthesis: 'xi_ch1_beneath_embers_synthesis',
    flag_xi_ch2_stele_compare_done: 'xi_ch2_compare_stele_civs',
    flag_xi_ch2_lost_contact_compare: 'xi_ch2_compare_lost_contact',
    flag_xi_ch2_pre_war_synthesis: 'xi_ch2_compare_pre_war_traces',
    flag_xi_ch3_compare_confusion_done: 'xi_ch3_compare_history_confusion',
    flag_xi_ch3_final_synthesis_done: 'xi_ch3_compare_farther_shore',
    flag_xi_ch4_compare_cross_region_done: 'compare_xi_ch4_cross_region_echo',
    flag_xi_ch4_compare_synthesis_done: 'compare_xi_ch4_beyond_synthesis',
    flag_xi_ch5_compare_grand_history_done: 'compare_xi_ch5_grand_history',
    flag_xi_ch5_compare_anomaly_matrix_done: 'compare_xi_ch5_anomaly_matrix',
  };

  for (const q of mainQuests) {
    if (!state.quests[q.id]) {
      assert.equal(canAcceptQuest(state, q.id), true, `Expected main quest ${q.id} to be acceptable`);
      assert.equal(acceptQuest(state, q.id), true, `Failed to accept main quest ${q.id}`);
    }
    for (const obj of q.objectives) {
      if (obj.type === 'talk') {
        assert.equal(interactNpcForQuest(state, obj.targetId, q.id).ok, true, `Talk failed on ${q.id}/${obj.targetId}`);
      } else if (obj.type === 'explore') {
        if (!state.exploration!.completedNodes.includes(obj.targetId)) {
          assert.equal(investigateExplorationNode(state, obj.targetId).ok, true, `Explore failed on ${obj.targetId}`);
        }
      } else if (obj.type === 'boss') {
        if (!state.defeatedBosses.includes(obj.targetId)) {
          defeatProjectionInCombat(state);
        }
      } else if (obj.type === 'plot_flag') {
        if (cmpMap[obj.targetId]) {
          assert.equal(compareXiHistoricalClues(state, cmpMap[obj.targetId]).ok, true);
        } else if (obj.targetId === 'flag_xi_ch1_spatial_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m02_spatial_glimpse').ok, true);
        } else if (obj.targetId === 'flag_xi_ch1_anomaly_handled') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m02_remote_refraction', { strategy: 'study' }).ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_m05_anom_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m05_stagnant_forge', 'observe').ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_m06_anom_identified') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m06_blank_echo', 'identify').ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_m09_anom_handled') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m09_altar_resonance', { strategy: 'bypass' }).ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_cultivation_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m05_alt_cultivation_archive').ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_life_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m06_alt_life_stele').ok, true);
        } else if (obj.targetId === 'flag_xi_ch3_dark_erosion_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m10_alt_dark_trench').ok, true);
        } else if (obj.targetId === 'flag_xi_ch3_m10_non_dark_anom_id') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m10_anom_non_dark_rift').ok, true);
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m10_pre_war_rift', 'identify').ok, true);
        } else if (obj.targetId === 'flag_xi_ch3_war_remains_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m10_alt_weapon_mound').ok, true);
        } else if (obj.targetId === 'flag_xi_ch3_m13_anom_handled') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m13_unclassified_silence', { strategy: 'bypass' }).ok, true);
        } else if (obj.targetId === 'flag_xi_clue_m14_multiera') {
          assert.equal(state.lore.plotFlags.includes('flag_xi_clue_m14_multiera'), true);
        } else if (obj.targetId === 'flag_xi_ch4_m14_layered_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m14_layered_echo', 'observe').ok, true);
        } else if (obj.targetId === 'flag_xi_ch4_cross_region_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m14_cross_region_archive').ok, true);
        } else if (obj.targetId === 'flag_xi_ch4_m14_resonance_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m14_spatial_resonance', 'observe').ok, true);
        } else if (obj.targetId === 'flag_xi_ch4_m15_interference_handled') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m15_chronicle_interference', { strategy: 'study' }).ok, true);
        } else if (obj.targetId === 'flag_xi_ch5_m16_resonance_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m16_source_resonance', 'observe').ok, true);
        } else if (obj.targetId === 'flag_xi_ch5_m16_gap_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m16_broken_record_gap', 'observe').ok, true);
        } else if (obj.targetId === 'flag_xi_ch5_m16_boundary_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m16_boundary_interference', 'observe').ok, true);
        } else {
          grantPlotFlag(state, obj.targetId);
          syncQuestProgress(state);
        }
      }
    }
    const claimRes = claimQuestReward(state, q.id);
    assert.equal(claimRes.ok, true, `Failed to claim main quest ${q.id}: ${claimRes.reason}`);
  }
}

describe('Stage XI-17-P2-F3-C4: Volume 11 Full Integration & Final Regression Gate', () => {
  it('1. Enforces exact frozen F3 global baseline counts, engineering invariants, and 54-relic zero-price registry', () => {
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(REALMS.length, 30);
    assert.equal(VOLUME11_FORMAL_MAP_IDS.length, 16);
    assert.equal(VOLUME11_FORMAL_MAP_IDS.includes(XI_M17_MAP_ID as never), false);

    assert.equal(VOLUME11_QUESTS.length, 67);
    assert.equal(QUESTS.filter((q) => !q.id.startsWith('q_v12_')).length, 128);
    assert.equal(QUESTS.length, 128 + VOLUME12_QUESTS.length);
    assert.equal(VOLUME11_NODES.length, 250);
    assert.equal(EXPLORATION_NODES.filter((n) => !n.id.startsWith('node_v12_')).length, 607);
    assert.equal(EXPLORATION_NODES.length, 607 + VOLUME12_NODES.length);
    assert.equal(VOLUME11_HISTORICAL_CLUES.length, 118);
    assert.equal(HISTORICAL_CLUES.filter((c) => !c.id.startsWith('clue_v12_')).length, 198);
    assert.equal(HISTORICAL_CLUES.length, 198 + VOLUME12_HISTORICAL_CLUES.length);

    const mainByChapter = [1, 2, 3, 4, 5].map(
      (ch) => VOLUME11_QUESTS.filter((q) => q.type === 'main' && q.chapter === ch).length
    );
    const sideByChapter = [1, 2, 3, 4, 5].map(
      (ch) => VOLUME11_QUESTS.filter((q) => q.type === 'side' && q.chapter === ch).length
    );
    assert.deepEqual(mainByChapter, [6, 7, 7, 7, 8]);
    assert.deepEqual(sideByChapter, [6, 7, 7, 6, 6]);

    assert.equal(VOLUME11_NODES.filter((n) => n.category === 'main').length, 79);
    assert.equal(VOLUME11_NODES.filter((n) => n.category === 'side').length, 99);
    assert.equal(VOLUME11_NODES.filter((n) => n.category === 'hidden').length, 56);
    assert.equal(VOLUME11_NODES.filter((n) => n.category === 'repeatable').length, 16);

    const hiddenEventNodes = VOLUME11_NODES.filter((n) => /^node_xi_h\d+/.test(n.id));
    assert.equal(hiddenEventNodes.length, 48);
    const hNums = new Set(hiddenEventNodes.map((n) => Number(n.id.match(/^node_xi_h(\d+)_/)![1])));
    for (let i = 1; i <= 48; i += 1) {
      assert.equal(hNums.has(i), true, `Missing hidden event node XI-H${String(i).padStart(2, '0')}`);
    }

    assert.equal(XI_ERA_RELICS_META.length, 54);
    assert.equal(XI_ERA_RELICS_META.filter((r) => r.category === 'ancient').length, 6);
    assert.equal(XI_ERA_RELICS_META.filter((r) => r.category === 'treasure').length, 12);
    assert.equal(XI_ERA_RELICS_META.filter((r) => r.category === 'divine').length, 36);
    for (const meta of XI_ERA_RELICS_META) {
      const def = VOLUME11_ITEMS[meta.itemId];
      assert.ok(def, `Missing item def for ${meta.itemId}`);
      assert.equal(def.sellPrice, 0, `${meta.itemId} must remain unsellable`);
    }

    assert.equal(XI_CROSS_MAP_CHAINS.length, 8);
    assert.equal(VOLUME11_COLLECTION_ACHIEVEMENTS.length, 6);
    assert.equal(XI_CH5_ENDGAME_PREREQUISITES.length, 4);
    assert.ok(XI_ALL_CLUE_COMPARES.length >= 11);
  });

  it('2. Clears entire 35-stage Ch1-Ch5 mainline + 4 endgame prereqs + coordinate manifestation cleanly WITHOUT any side quest, hidden event, optional map, or DV25-36 relic', () => {
    const state = createFullIntegrationState('纯主线全通者');
    advanceCompleteMainlineCh1ToCh5(state);

    // All 35 mainline quests claimed and chapters 1..5 completed
    assert.equal(VOLUME11_QUESTS.filter((q) => q.type === 'main' && state.quests[q.id]?.status === 'claimed').length, 35);
    assert.deepEqual([...state.aboveHeavens!.completedChapters].sort(), [1, 2, 3, 4, 5]);

    // ZERO side quests accepted or claimed
    const touchedSides = VOLUME11_QUESTS.filter((q) => q.type === 'side' && state.quests[q.id]);
    assert.equal(touchedSides.length, 0, `Mainline auto-touched side quests: ${touchedSides.map((q) => q.id).join(', ')}`);

    // ZERO XI-H01..H48 hidden nodes completed
    const touchedHidden = state.exploration!.completedNodes.filter((id) => /^node_xi_h\d+_/.test(id));
    assert.equal(touchedHidden.length, 0, `Mainline touched hidden events: ${touchedHidden.join(', ')}`);

    // Optional maps remain unentered on pure mainline run; M17 strictly restricted_reference & Weird Plateau never unlocked
    assert.equal(state.unlockedMaps.some((id) => id.includes('weird_plateau')), false, 'Weird Plateau must never unlock');
    assert.equal(MAPS[XI_M17_MAP_ID].zoneType, 'restricted_reference');
    assert.equal(startCombatActivity(state, XI_M17_MAP_ID, V11_FINAL_BOSS_ID).ok, false, 'M17 deep boss must stay sealed');
    assert.equal(observeM17Periphery(state).ok, true);
    for (const optMap of [
      'xi_m04_fractured_stone_plain',
      'xi_m07_myriad_laws_ruins',
      'xi_m08_silent_destruction_mts',
      'xi_m11_black_mist_border',
      'xi_m12_myriad_bones_plain',
      XI_M17_MAP_ID,
    ]) {
      const doneOnOptMap = state.exploration!.completedNodes.filter(
        (nid) => EXPLORATION_NODE_MAP[nid]?.mapId === optMap
      );
      assert.equal(doneOnOptMap.length, 0, `Optional map ${optMap} must not be required for mainline`);
    }

    // All 4 endgame prerequisites ready & coordinate manifestation complete
    const prereqs = getXiEndgamePrerequisiteStatuses(state);
    assert.equal(prereqs.length, 4);
    assert.equal(prereqs.every((p) => p.satisfied), true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_e16_plateau_coords_manifested'), true);
    assert.equal(
      state.aboveHeavens!.xiCoordinateManifestation?.resultId,
      'result_xi_e16_weird_plateau_coordinates'
    );
    assert.equal(state.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.ultimateCoreDeepSealed, true);
    assert.equal(state.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
    assert.equal(state.aboveHeavens!.canonUltimateTrueBodiesUntouched, true);
    assert.equal(state.aboveHeavens!.xiNamelessProjectionDefeated, true);

    // DV25-DV36 strictly untouched on pure mainline run
    for (const relic of XI_ERA_RELICS_META.filter((r) => /^XI-DV(2[5-9]|3[0-6])$/.test(r.code))) {
      assert.equal(getItemCount(state, relic.itemId), 0, `${relic.code} must not drop during pure mainline`);
    }
  });

  it('3. Continues single continuous save into full F3 completion: 32 side quests, 48 hidden events, 8 chains, 54 unique relics, 6 achievements & C1/C3 runtime gates', () => {
    installMockStorage();

    // Verify C1 3xT2 civilization gate strictly blocks XI-S31 before 3 civs reach Tier 2
    const s31 = VOLUME11_QUESTS.find((q) => q.id.startsWith('q_v11_s31_'))!;
    assert.ok(s31, 'Missing XI-S31 side quest');
    const gatedState = createFullIntegrationState('文明门槛检验');
    if (s31.requiredMapId && !gatedState.unlockedMaps.includes(s31.requiredMapId)) {
      gatedState.unlockedMaps.push(s31.requiredMapId);
    }
    if (s31.prereqQuestId) {
      gatedState.quests[s31.prereqQuestId] = {
        questId: s31.prereqQuestId,
        status: 'claimed',
        progress: [1],
      };
    }
    for (const fl of s31.requiredPlotFlags ?? []) {
      grantPlotFlag(gatedState, fl);
    }
    assert.ok(countXiCivilizationsAtLeastTier(gatedState, 2) < 3, 'Fresh V11 state starts below 3x Tier 2');
    assert.equal(canAcceptQuest(gatedState, s31.id), false, 'XI-S31 must stay blocked without 3x Tier 2 civs');
    for (const cid of XI_FORMAL_CIVILIZATION_KEYS.slice(0, 3)) {
      gatedState.aboveHeavens!.xiCivilizationProgress![cid] = {
        ...gatedState.aboveHeavens!.xiCivilizationProgress![cid],
        indexUnlocked: true,
        researchPoints: XI_CIV_TIER2_RESEARCH_POINTS,
      };
    }
    assert.ok(countXiCivilizationsAtLeastTier(gatedState, 2) >= 3);
    assert.equal(canAcceptQuest(gatedState, s31.id), true, 'XI-S31 must unlock once 3x Tier 2 civ gate & flags are met');

    const state = createFullIntegrationState('全收集大成者');
    advanceCompleteMainlineCh1ToCh5(state);

    // Unlock optional maps for full post-mainline exploration
    for (const mid of VOLUME11_FORMAL_MAP_IDS) {
      if (!state.unlockedMaps.includes(mid)) {
        state.unlockedMaps.push(mid);
      }
    }
    // Raise >=3 civilizations to Tier 2 if needed and verify XI-S31 gate opens cleanly
    for (const cid of XI_FORMAL_CIVILIZATION_KEYS.slice(0, 3)) {
      state.aboveHeavens!.xiCivilizationProgress![cid] = {
        ...state.aboveHeavens!.xiCivilizationProgress![cid],
        indexUnlocked: true,
        researchPoints: Math.max(
          state.aboveHeavens!.xiCivilizationProgress![cid]?.researchPoints ?? 0,
          XI_CIV_TIER2_RESEARCH_POINTS
        ),
      };
    }
    assert.ok(countXiCivilizationsAtLeastTier(state, 2) >= 3);
    for (const fl of s31.requiredPlotFlags ?? []) {
      grantPlotFlag(state, fl);
    }
    assert.equal(canAcceptQuest(state, s31.id), true);

    // Perform real repeatable patrol rounds for every map required by side quests / hidden nodes (e.g. M14 >=3 rounds, M16 >=2 rounds)
    const minRoundsByMap = new Map<string, number>([['xi_m16_source_echo_land', 2]]);
    for (const q of VOLUME11_QUESTS) {
      if (q.requiredMapExploration?.mapId && q.requiredMapExploration.minNormalExplorationRounds) {
        minRoundsByMap.set(
          q.requiredMapExploration.mapId,
          Math.max(
            minRoundsByMap.get(q.requiredMapExploration.mapId) ?? 0,
            q.requiredMapExploration.minNormalExplorationRounds
          )
        );
      }
    }
    let patrolClock = 1_780_000_010_000;
    for (const [mapId, targetRounds] of minRoundsByMap.entries()) {
      const repNode = VOLUME11_NODES.find((n) => n.mapId === mapId && (n.repeatable || n.category === 'repeatable'));
      assert.ok(repNode && repNode.requiredKills, `Missing repeatable patrol node for ${mapId}`);
      state.currentMapId = mapId;
      while ((state.aboveHeavens?.xiNormalExplorationRounds?.[mapId] ?? 0) < targetRounds) {
        const startRes = startRepeatablePatrol(state, repNode.id, patrolClock);
        assert.equal(startRes.ok, true, `Patrol start failed on ${mapId}: ${startRes.message}`);
        state.codex.monsters[repNode.requiredKills.monsterId] =
          (state.codex.monsters[repNode.requiredKills.monsterId] ?? 0) + repNode.requiredKills.count;
        const claimRes = claimRepeatablePatrol(state, repNode.id, patrolClock + 1000);
        assert.equal(claimRes.ok, true, `Patrol claim failed on ${mapId}: ${claimRes.message}`);
        patrolClock += 125_000;
      }
    }
    state.currentMapId = V11_SAFE_HUB_MAP_ID;
    for (const mid of VOLUME11_FORMAL_MAP_IDS) {
      for (let i = 0; i < 2; i += 1) {
        triggerSecretRealmEncounter(state, mid);
      }
      state.exploration!.secretRealmProgress[mid] = Math.max(state.exploration!.secretRealmProgress[mid] ?? 0, 70);
    }

    // Grant monster kills and prerequisite encounter/node items needed by optional side/hidden nodes
    for (const node of VOLUME11_NODES) {
      if (node.requiredKills) {
        state.codex.monsters[node.requiredKills.monsterId] = Math.max(
          state.codex.monsters[node.requiredKills.monsterId] ?? 0,
          node.requiredKills.count
        );
      }
      for (const reqIt of node.requiredItems ?? []) {
        while (getItemCount(state, reqIt.itemId) < reqIt.count) {
          addItemToInventory(state, reqIt.itemId, reqIt.count);
        }
      }
      if (node.requiredDefeatedBossId && !state.defeatedBosses.includes(node.requiredDefeatedBossId)) {
        state.defeatedBosses.push(node.requiredDefeatedBossId);
      }
    }

    // Iteratively complete all 32 side quests and all non-repeatable Volume 11 exploration nodes (including 48 XI-H01..H48 & 8 chains)
    const sideQuests = VOLUME11_QUESTS.filter((q) => q.type === 'side');
    assert.equal(sideQuests.length, 32);

    for (let pass = 0; pass < 8; pass += 1) {
      for (const q of sideQuests) {
        if (state.quests[q.id]?.status === 'claimed') continue;
        for (const fl of q.requiredPlotFlags ?? []) {
          if (!state.lore.plotFlags.includes(fl)) grantPlotFlag(state, fl);
        }
        if (!state.quests[q.id]) {
          acceptQuest(state, q.id);
        }
        if (state.quests[q.id]) {
          for (const obj of q.objectives) {
            if (obj.type === 'explore') {
              if (!state.exploration!.completedNodes.includes(obj.targetId)) {
                investigateExplorationNode(state, obj.targetId);
              }
            } else if (obj.type === 'talk') {
              interactNpcForQuest(state, obj.targetId, q.id);
            } else if (obj.type === 'plot_flag') {
              grantPlotFlag(state, obj.targetId);
              syncQuestProgress(state);
            } else if (obj.type === 'kill') {
              state.codex.monsters[obj.targetId] = Math.max(state.codex.monsters[obj.targetId] ?? 0, obj.required);
              syncQuestProgress(state);
            }
          }
          claimQuestReward(state, q.id);
        }
      }

      for (const node of VOLUME11_NODES) {
        if (node.repeatable || node.category === 'repeatable') continue;
        if (state.exploration!.completedNodes.includes(node.id)) continue;
        if (pass >= 2) {
          for (const fl of node.requiredFlags ?? []) {
            if (!state.lore.plotFlags.includes(fl)) grantPlotFlag(state, fl);
          }
        }
        investigateExplorationNode(state, node.id);
      }
    }

    // Verify all 32 side quests claimed
    for (const q of sideQuests) {
      assert.equal(state.quests[q.id]?.status, 'claimed', `Side quest ${q.id} was not claimed`);
    }

    // Verify all 48 XI-H01..H48 hidden events completed & clues discovered
    const hiddenNodes = VOLUME11_NODES.filter((n) => /^node_xi_h\d+/.test(n.id));
    assert.equal(hiddenNodes.length, 48);
    for (const hn of hiddenNodes) {
      assert.equal(state.exploration!.completedNodes.includes(hn.id), true, `Hidden node ${hn.id} incomplete`);
      for (const cid of hn.rewards.clueIds ?? []) {
        assert.equal(state.lore.discoveredClues.includes(cid), true, `Hidden clue ${cid} missing`);
      }
    }

    // Verify all 118 Volume 11 clues present
    for (const c of VOLUME11_HISTORICAL_CLUES) {
      assert.equal(
        state.lore.discoveredClues.includes(c.id),
        true,
        `Volume 11 historical clue ${c.id} was not discovered`
      );
    }

    // Strict pre-backfill verification for DV25..DV36: all 12 must come 1:1 from their designated hidden nodes
    const dv25To36HiddenBindings: ReadonlyArray<{
      code: string;
      hiddenCode: string;
      nodeId: string;
      itemId: string;
    }> = [
      { code: 'XI-DV25', hiddenCode: 'XI-H01', nodeId: 'node_xi_h01_diluo_footprint', itemId: 'relic_xi_dv25_emperor_footprint_rubbing' },
      { code: 'XI-DV26', hiddenCode: 'XI-H05', nodeId: 'node_xi_h05_skull_zone_remnant', itemId: 'relic_xi_dv26_skull_zone_obs_plate' },
      { code: 'XI-DV27', hiddenCode: 'XI-H06', nodeId: 'node_xi_h06_hunyuan_sea_log', itemId: 'relic_xi_dv27_sea_wanderer_beacon' },
      { code: 'XI-DV28', hiddenCode: 'XI-H07', nodeId: 'node_xi_h07_kunpengzi_old_nest', itemId: 'relic_xi_dv28_kunpeng_nest_stone' },
      { code: 'XI-DV29', hiddenCode: 'XI-H08', nodeId: 'node_xi_h08_bird_elder_memory', itemId: 'relic_xi_dv29_amnesiac_fragment' },
      { code: 'XI-DV30', hiddenCode: 'XI-H09', nodeId: 'node_xi_h09_immortal_gold_origin', itemId: 'relic_xi_dv30_immortal_gold_disk' },
      { code: 'XI-DV31', hiddenCode: 'XI-H14', nodeId: 'node_xi_h14_willow_branch_remnant', itemId: 'relic_xi_dv31_willow_branch_shadow' },
      { code: 'XI-DV32', hiddenCode: 'XI-H15', nodeId: 'node_xi_h15_small_pagoda_remnant', itemId: 'relic_xi_dv32_small_pagoda_echo' },
      { code: 'XI-DV33', hiddenCode: 'XI-H20', nodeId: 'node_xi_h20_corpse_emperor_hub', itemId: 'relic_xi_dv33_dark_history_mirror' },
      { code: 'XI-DV34', hiddenCode: 'XI-H24', nodeId: 'node_xi_h24_pollen_empress_outside', itemId: 'relic_xi_dv34_pollen_era_chronicle' },
      { code: 'XI-DV35', hiddenCode: 'XI-H25', nodeId: 'node_xi_h25_shen_yan_final_survey', itemId: 'relic_xi_dv35_ash_alliance_master_map' },
      { code: 'XI-DV36', hiddenCode: 'XI-H26', nodeId: 'node_xi_h26_ning_wei_master_archive', itemId: 'relic_xi_dv36_above_periphery_archive' },
    ];
    const hiddenExclusiveRelicCodes = new Set(dv25To36HiddenBindings.map((b) => b.code));

    const assertPreBackfillHiddenRelics = (target: GameState): void => {
      for (const binding of dv25To36HiddenBindings) {
        const meta = XI_ERA_RELICS_META.find((r) => r.code === binding.code);
        assert.ok(meta, `Missing metadata for ${binding.code}`);
        assert.equal(meta.itemId, binding.itemId, `Item mismatch for ${binding.code}`);

        const nodeDef = EXPLORATION_NODE_MAP[binding.nodeId];
        assert.ok(nodeDef, `Missing designated hidden node ${binding.nodeId} for ${binding.code}`);
        assert.equal(
          (nodeDef.rewards.items ?? []).some((it) => it.itemId === binding.itemId && it.count === 1),
          true,
          `${binding.nodeId} rewards.items must bind ${binding.itemId} x1`
        );
        const boundNodes = VOLUME11_NODES.filter((n) =>
          (n.rewards.items ?? []).some((it) => it.itemId === binding.itemId)
        );
        assert.deepEqual(
          boundNodes.map((n) => n.id),
          [binding.nodeId],
          `${binding.code} (${binding.itemId}) must bind uniquely to ${binding.nodeId}`
        );

        assert.equal(
          target.exploration!.completedNodes.includes(binding.nodeId),
          true,
          `Designated hidden node ${binding.nodeId} (${binding.hiddenCode}) must be completed before backfill`
        );
        const record = target.aboveHeavens!.xiEraRelics?.[binding.itemId];
        assert.ok(record, `${binding.code} (${binding.itemId}) was NOT acquired from ${binding.nodeId} before backfill`);
        assert.equal(
          record.sourceId,
          binding.nodeId,
          `${binding.code} sourceId must equal ${binding.nodeId}, got ${record.sourceId}`
        );
        assert.equal(
          getItemCount(target, binding.itemId),
          1,
          `Expected exact single copy of ${binding.code} (${binding.itemId}) before backfill`
        );
      }
    };

    const settleNonHiddenEraRelics = (target: GameState): string[] => {
      const settled: string[] = [];
      for (const meta of XI_ERA_RELICS_META) {
        if (hiddenExclusiveRelicCodes.has(meta.code)) {
          continue;
        }
        if (!target.aboveHeavens?.xiEraRelics?.[meta.itemId]) {
          grantUniqueV11EraRelic(target, meta.itemId, meta.sourceType, 1_780_000_060_000);
          settled.push(meta.code);
        }
      }
      return settled;
    };

    // Negative probe: without completing hidden nodes, generic settlement NEVER grants DV25..DV36
    // and pre-backfill gate MUST throw before reaching summary checks
    const unbackfillableProbe = createFullIntegrationState('防补发探针');
    const probeSettled = settleNonHiddenEraRelics(unbackfillableProbe);
    for (const binding of dv25To36HiddenBindings) {
      assert.equal(probeSettled.includes(binding.code), false);
      assert.equal(getItemCount(unbackfillableProbe, binding.itemId), 0);
      assert.equal(unbackfillableProbe.aboveHeavens!.xiEraRelics?.[binding.itemId], undefined);
    }
    assert.throws(() => assertPreBackfillHiddenRelics(unbackfillableProbe));

    // Positive verification on continuous run BEFORE generic settlement
    assertPreBackfillHiddenRelics(state);

    // Complete all 8 cross-map chains & check remaining relics
    for (const chain of XI_CROSS_MAP_CHAINS) {
      assert.ok(
        state.aboveHeavens!.xiCrossMapChains?.[chain.chainId]?.firstCompletedAt,
        `Cross-map chain ${chain.code} not completed`
      );
    }

    // Settle non-hidden-exclusive relics only; DV25..DV36 remain strictly excluded from generic backfill
    syncV11CollectionAchievements(state, 1_780_000_050_000);
    const backfilledCodes = settleNonHiddenEraRelics(state);
    syncV11CollectionAchievements(state, 1_780_000_070_000);

    const summary = getXiEraRelicCollectionSummary(state);
    assert.equal(summary.ancientOwned, 6);
    assert.equal(summary.treasureOwned, 12);
    assert.equal(summary.divineOwned, 36);
    assert.equal(summary.totalOwned, 54);
    assert.equal(summary.chainsCompleted, 8);
    assert.equal(summary.unlockedAchievements.length, 6);
    for (const meta of XI_ERA_RELICS_META) {
      assert.equal(getItemCount(state, meta.itemId), 1, `Expected exact single copy of ${meta.code} (${meta.itemId})`);
    }
    for (const a of VOLUME11_COLLECTION_ACHIEVEMENTS) {
      assert.equal(
        state.aboveHeavens!.xiCollectionAchievements?.includes(a.id),
        true,
        `Collection achievement ${a.id} missing`
      );
      assert.ok(ACHIEVEMENTS.some((def) => def.id === a.id));
    }

    // Confirm post-backfill that none of DV25..DV36 entered generic backfill and all retain exact nodeId sourceId
    for (const binding of dv25To36HiddenBindings) {
      assert.equal(
        backfilledCodes.includes(binding.code),
        false,
        `${binding.code} must not appear in generic backfill`
      );
      assert.equal(state.aboveHeavens!.xiEraRelics![binding.itemId].sourceId, binding.nodeId);
      assert.equal(getItemCount(state, binding.itemId), 1);
    }

    // Canonical seals remain inviolate even at 100% completion
    assert.equal(state.unlockedMaps.some((id) => id.includes('weird_plateau')), false);
    assert.equal(MAPS[XI_M17_MAP_ID].zoneType, 'restricted_reference');
    assert.equal(startCombatActivity(state, XI_M17_MAP_ID, V11_FINAL_BOSS_ID).ok, false);
    assert.equal(state.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(state.aboveHeavens!.canonUltimateTrueBodiesUntouched, true);
    const diag = runVolume11Diagnostics(state);
    assert.equal(diag.every((d) => d.passed), true, `Diagnostics failed: ${JSON.stringify(diag.filter((d) => !d.passed))}`);

    // 6-slot isolation & WDCS1 encrypted roundtrip
    assert.equal(trySaveGameToSlot('slot_1', state, { now: Date.now() }).ok, true);
    const slot2Fresh = createInitialGameState('二号隔离槽', { now: 1_780_000_100_000 });
    assert.equal(trySaveGameToSlot('slot_2', slot2Fresh, { now: Date.now() }).ok, true);

    const exported = exportEncryptedSave(state, Date.now());
    const imported = importEncryptedSave(exported, Date.now());
    assert.equal(imported.ok, true, `WDCS1 import failed: ${imported.ok ? '' : imported.reason}`);
    assert.ok(imported.state);
    migrateGameStateModSchema(imported.state);
    assert.equal(getXiEraRelicCollectionSummary(imported.state).totalOwned, 54);
    assert.equal(imported.state.exploration?.completedNodes.filter((id) => /^node_xi_h\d+/.test(id)).length, 48);

    const loadedSlot2 = loadSaveSlot('slot_2', Date.now());
    assert.equal(loadedSlot2.ok, true);
    assert.ok(loadedSlot2.ok && loadedSlot2.state);
    assert.equal(loadedSlot2.state.aboveHeavens, undefined);

    // Mod OFF/ON isolation & SSR regression on full completion state
    const ahBeforeOff = state.aboveHeavens;
    assert.ok(ahBeforeOff);
    toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
    assert.equal(state.realmIndex <= 29, true);
    assert.equal(getXiEraRelicCollectionSummary(state).totalOwned, 0);

    toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
    assert.equal(getXiEraRelicCollectionSummary(state).totalOwned, 54);

    const ahHtml = renderToStaticMarkup(
      React.createElement(AboveHeavensView, {
        state,
        onEnterAboveHeavens: () => {},
        onRefineSource: () => {},
        onPurifyRegion: () => {},
        onPurifyCorruption: () => {},
        onDiscoverNode: () => {},
        onAdvanceSeal: () => {},
        onBuyShopItem: () => {},
        onAdvanceXiAnomaly: () => {},
        onTravelMap: () => {},
        onStartBossCombat: () => {},
        initialSubTab: 'nodes',
      })
    );
    assert.ok(ahHtml.length > 500);

    const chrHtml = renderToStaticMarkup(
      React.createElement(ChronicleView, {
        state,
        onAcceptClue: () => {},
        onExploreClue: () => {},
        onNavigateToMap: () => {},
        onInteractCharacter: () => {},
        onCompleteProjection: () => {},
        onClaimInheritance: () => {},
        onCompareCh1Clues: () => {},
        initialSubTab: 'clues',
      })
    );
    assert.ok(chrHtml.length > 500);

    const progHtml = renderToStaticMarkup(
      React.createElement(ProgressionViews, {
        tab: 'quests',
        state,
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
        onRedeemCdk: () => ({ ok: true, message: '' }),
        onManualSave: () => {},
        onImportJson: () => ({ ok: true, message: '' }),
        onSimulateOfflineDemo: () => {},
        onResetSave: () => {},
      })
    );
    assert.ok(progHtml.length > 500);
  });
});
