import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AboveHeavensView } from '../components/AboveHeavensView';
import { ChronicleView } from '../components/ChronicleView';
import { WorldMapView } from '../components/WorldMapView';
import {
  V11_SAFE_HUB_MAP_ID,
  XI_ALL_ANOMALIES,
  XI_CH2_ANOMALIES,
  XI_CH2_CLUE_COMPARES,
  XI_CH2_FACILITIES,
  XI_FIVE_CIVILIZATIONS,
} from './data/aboveHeavensSystemsData';
import {
  VOLUME11_HISTORICAL_CLUES,
  VOLUME11_ITEMS,
  VOLUME11_NODES,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { MAPS, NPCS } from './data/maps';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import { HISTORICAL_CLUE_MAP } from './data/worldLore';
import {
  advanceXiAnomalyObservation,
  compareCh1HistoricalClues,
  compareXiHistoricalClues,
  enterAboveHeavens,
} from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
import { tickGame } from './systems/engine';
import { investigateExplorationNode } from './systems/explorationSystem';
import { getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION, migrateModSaveBucket } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  canAcceptQuest,
  claimQuestReward,
  getNpcQuestTalkActions,
  interactNpcForQuest,
  resolveQuestDestination,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  createInitialGameState,
  createNewSaveInSlot,
  exportEncryptedSave,
  guardedSaveGameToSlot,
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
  (globalThis as { window?: unknown }).window = originalWindow;
  (globalThis as { localStorage?: unknown }).localStorage = originalLocalStorage;
});

function createCh2ReadyState(name = '第二篇检验修士'): GameState {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 27;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  ensureSeaOfRealmsState(state);
  ensureUltimateAncientLandState(state);
  grantPlotFlag(state, 'flag_v11_above_heavens_coords');
  syncUnlockedMaps(state);
  const entered = enterAboveHeavens(state);
  assert.equal(entered.ok, true);
  state.currentMapId = V11_SAFE_HUB_MAP_ID;

  // Complete Ch1-01..Ch1-06 cleanly using runtime handlers so Ch2 entry state is authentic
  const ch1Quests = VOLUME11_QUESTS.filter((q) => q.chapter === 1 && q.type === 'main');
  for (const q of ch1Quests) {
    if (!state.quests[q.id]) {
      assert.equal(acceptQuest(state, q.id), true);
    }
    for (const obj of q.objectives) {
      if (obj.type === 'explore') {
        if (obj.targetId === 'node_xi_m01_outer_pit') {
          state.codex.monsters.v11_mob_mist_puppet = Math.max(
            3,
            state.codex.monsters.v11_mob_mist_puppet ?? 0
          );
        } else if (obj.targetId === 'node_xi_m03_palace_gate') {
          state.codex.monsters.v11_mob_mist_puppet = Math.max(
            6,
            state.codex.monsters.v11_mob_mist_puppet ?? 0
          );
        }
        const res = investigateExplorationNode(state, obj.targetId);
        assert.equal(res.ok, true, `Ch1 explore failed ${obj.targetId}: ${res.message}`);
      } else if (obj.type === 'talk') {
        const res = interactNpcForQuest(state, obj.targetId, q.id);
        assert.equal(res.ok, true, `Ch1 talk failed ${q.id}/${obj.targetId}: ${res.message}`);
      } else if (obj.type === 'plot_flag') {
        if (obj.targetId === 'flag_xi_ch1_spatial_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m02_spatial_glimpse').ok, true);
        } else if (obj.targetId === 'flag_xi_ch1_anomaly_handled') {
          assert.equal(
            advanceXiAnomalyObservation(state, 'anom_xi_m02_remote_refraction', { strategy: 'study' }).ok,
            true
          );
        } else if (
          obj.targetId === 'flag_xi_ch1_02_compare_done' ||
          obj.targetId === 'flag_xi_ch1_beneath_embers_synthesis'
        ) {
          const cmpId =
            obj.targetId === 'flag_xi_ch1_02_compare_done'
              ? 'compare_clues_m01_m02'
              : 'xi_ch1_beneath_embers_synthesis';
          assert.equal(compareCh1HistoricalClues(state, cmpId).ok, true);
        }
      }
    }
    assert.equal(claimQuestReward(state, q.id).ok, true);
  }
  return state;
}

describe('Stage XI-17-P2-B: Chapter 2《失落的文明》Complete 7-Stage Mainline, 5 Civilizations, M07/M08 Fallback & Save Isolation', () => {
  it('1. Reuses exact P1 7 quest IDs, verifies schema v9, validates 5-civ parallel indices & M05-M10 map gates', () => {
    const ch2Quests = VOLUME11_QUESTS.filter((q) => q.chapter === 2 && q.type === 'main');
    assert.deepEqual(
      ch2Quests.map((q) => q.id),
      [
        'q_v11_ch2_01_lost_sky_city',
        'q_v11_ch2_02_civilization_division',
        'q_v11_ch2_03_wordless_stele',
        'q_v11_ch2_04_different_paths',
        'q_v11_ch2_05_lost_contact',
        'q_v11_ch2_06_ancient_altar',
        'q_v11_ch2_07_pre_war_traces',
      ]
    );
    assert.equal(new Set(ch2Quests.map((q) => q.id)).size, 7);
    assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);

    // Verify 5 civilizations are parallel, non-mutually-exclusive & without historical NPCs
    assert.equal(XI_FIVE_CIVILIZATIONS.length, 5);
    for (const civ of XI_FIVE_CIVILIZATIONS) {
      assert.equal(civ.mutuallyExclusive, false);
      assert.equal(civ.hasHistoricalNpc, false);
      assert.equal(civ.requiredFullRestoreForCh2, false);
      assert.ok(HISTORICAL_CLUE_MAP[civ.indexClueId], `Missing clue ${civ.indexClueId}`);
    }
    const v11Npcs = Object.values(NPCS).filter((n) => n.mapId === V11_SAFE_HUB_MAP_ID);
    assert.equal(v11Npcs.length, 5);
    assert.equal(v11Npcs.some((n) => n.name.includes('炼器') || n.name.includes('阵法') || n.name.includes('传承者')), false);

    // M09 must NOT require M07 or M08 in prereqMapIds or unlockCondition
    const m09 = MAPS.xi_m09_ancient_altar;
    assert.equal(m09.prereqMapIds?.includes('xi_m07_myriad_laws_ruins') ?? false, false);
    assert.equal(m09.prereqMapIds?.includes('xi_m08_silent_destruction_mts') ?? false, false);
    assert.equal(m09.unlockCondition?.completeQuestId, 'q_v11_ch2_04_different_paths');

    // M10 must strictly require Ch2-07 claimed
    const m10 = MAPS.xi_m10_broken_heaven_battlefield;
    assert.equal(m10.unlockCondition?.completeQuestId, 'q_v11_ch2_07_pre_war_traces');

    // Anti-auto-talk check on Ch2-01
    const state = createCh2ReadyState();
    assert.ok(state.unlockedMaps.includes('xi_m05_lost_sky_city'));
    assert.equal(state.unlockedMaps.includes('xi_m06_wordless_stele_forest'), false);
    assert.equal(state.unlockedMaps.includes('xi_m10_broken_heaven_battlefield'), false);

    // Selecting/rendering WorldMapView or calling resolveQuestDestination must NEVER auto-advance talk
    resolveQuestDestination(state, 'q_v11_ch2_01_lost_sky_city');
    state.currentMapId = V11_SAFE_HUB_MAP_ID;
    const html = renderToStaticMarkup(
      React.createElement(WorldMapView, {
        state,
        stats: computeDerivedStats(state),
        onTravelMap: () => {},
        onStartCombat: () => {},
        onBuyShopItem: () => {},
        onRestSafeZone: () => {},
        onAcceptQuest: () => {},
        onClaimQuest: () => {},
        onGoToQuest: () => {},
        onStartGather: () => {},
        onExploreClue: () => {},
        onInteractCharacter: () => {},
      })
    );
    assert.ok(html.includes('剧情×1'));
    assert.equal(getNpcQuestTalkActions(state, 'npc_v11_gongshu_shuo').length, 1);
    assert.equal(getNpcQuestTalkActions(state, 'npc_v11_ning_wei').length, 1);
    const ch2_01 = state.quests.q_v11_ch2_01_lost_sky_city;
    assert.deepEqual(ch2_01.progress, [0, 0, 0, 0, 0]);
  });

  it('2. Completes entire Ch2-01..Ch2-07 WITHOUT entering M07/M08 or finishing X02/X03 or collecting relics, unlocks M10 only on claimed', () => {
    const state = createCh2ReadyState('跳过M07M08极简通关');

    // --- Ch2-01 ---
    assert.equal(investigateExplorationNode(state, 'node_xi_m05_city_gate_survey').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m05_five_traces_scan').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m05_staggered_shutdown').ok, true);
    state.currentMapId = V11_SAFE_HUB_MAP_ID;
    assert.equal(interactNpcForQuest(state, 'npc_v11_gongshu_shuo', 'q_v11_ch2_01_lost_sky_city').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch2_01_lost_sky_city').ok, true);
    // Repeat talk blocked
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch2_01_lost_sky_city').ok, false);
    // Completed but NOT claimed -> M06 locked
    assert.equal(state.quests.q_v11_ch2_01_lost_sky_city.status, 'completed');
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('xi_m06_wordless_stele_forest'), false);
    // Claim Ch2-01 -> M06 unlocks + XI-E04 recorded
    assert.equal(claimQuestReward(state, 'q_v11_ch2_01_lost_sky_city').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch2_01_lost_sky_city').ok, false);
    assert.ok(state.unlockedMaps.includes('xi_m06_wordless_stele_forest'));
    assert.ok(state.aboveHeavens?.xiKeyEvents?.includes('XI-E04'));

    // --- Ch2-02 ---
    assert.equal(investigateExplorationNode(state, 'node_xi_m05_artisan_array_audit').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m05_cultivation_life_obs_audit').ok, true);
    assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m05_stagnant_forge', 'observe').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch2_02_civilization_division').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch2_02_civilization_division').ok, true);
    assert.ok(state.unlockedMaps.includes('xi_m07_myriad_laws_ruins'));
    // Five civilization indices all unlocked independently
    for (const key of ['forging', 'formation', 'cultivation', 'life', 'observation'] as const) {
      assert.equal(state.aboveHeavens?.xiCivilizationProgress?.[key].indexUnlocked, true);
    }

    // --- Ch2-03 ---
    assert.equal(investigateExplorationNode(state, 'node_xi_m06_stele_arrival').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m06_nonverbal_records').ok, true);
    assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m06_blank_echo', 'identify').ok, true);
    assert.equal(compareXiHistoricalClues(state, 'xi_ch2_compare_stele_civs').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch2_03_wordless_stele').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch2_03_wordless_stele').ok, true);
    assert.ok(state.unlockedMaps.includes('xi_m08_silent_destruction_mts'));

    // --- Ch2-04 (Strictly SKIP M07 and M08!) ---
    assert.equal(investigateExplorationNode(state, 'node_xi_m05_alt_cultivation_archive').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m06_alt_life_stele').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m05_hearth_restore').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_gongshu_shuo', 'q_v11_ch2_04_different_paths').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch2_04_different_paths').ok, true);
    assert.ok(state.unlockedMaps.includes('xi_m09_ancient_altar'));
    // Confirm M07 and M08 nodes were NEVER touched
    assert.equal(state.exploration?.completedNodes.includes('node_xi_m07_martial_ruins_field'), false);
    assert.equal(state.exploration?.completedNodes.includes('node_xi_m08_life_valley_field'), false);
    assert.equal(state.lore.plotFlags.includes('flag_xi_x03_completed'), false);

    // --- Ch2-05 ---
    assert.equal(investigateExplorationNode(state, 'node_xi_m05_unattended_rig').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m06_isolation_gaps').ok, true);
    assert.equal(compareXiHistoricalClues(state, 'xi_ch2_compare_lost_contact').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch2_05_lost_contact').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_shen_yan', 'q_v11_ch2_05_lost_contact').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch2_05_lost_contact').ok, true);
    assert.ok(state.aboveHeavens?.xiKeyEvents?.includes('XI-E05'));

    // --- Ch2-06 (Bypass zero-cost anomaly strategy, never forced to purify!) ---
    assert.equal(investigateExplorationNode(state, 'node_xi_m09_altar_arrival').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m09_hidden_outer_record').ok, true);
    assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m09_altar_resonance', { strategy: 'bypass' }).ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_gongshu_shuo', 'q_v11_ch2_06_ancient_altar').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch2_06_ancient_altar').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch2_06_ancient_altar').ok, true);
    assert.ok(state.aboveHeavens?.xiKeyEvents?.includes('XI-E06'));

    // --- Ch2-07 ---
    assert.equal(investigateExplorationNode(state, 'node_xi_m09_pre_war_layer').ok, true);
    assert.equal(compareXiHistoricalClues(state, 'xi_ch2_compare_pre_war_traces').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_ch2_07_pre_war_traces').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_gongshu_shuo', 'q_v11_ch2_07_pre_war_traces').ok, true);
    assert.equal(interactNpcForQuest(state, 'npc_v11_shen_yan', 'q_v11_ch2_07_pre_war_traces').ok, true);
    // Completed but NOT yet claimed -> M10 MUST remain locked!
    assert.equal(state.quests.q_v11_ch2_07_pre_war_traces.status, 'completed');
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('xi_m10_broken_heaven_battlefield'), false);
    // Claim Ch2-07 -> M10 unlocks!
    assert.equal(claimQuestReward(state, 'q_v11_ch2_07_pre_war_traces').ok, true);
    assert.ok(state.unlockedMaps.includes('xi_m10_broken_heaven_battlefield'));
    assert.ok(state.aboveHeavens?.completedChapters.includes(2));
  });

  it('3. Supports optional M07/M08 + 13 unique Ch2 relics + XI-X02/X03 without duplication or clue overwrite, renders SSR UI & preserves canon invariants', () => {
    const state = createCh2ReadyState('全收集考证者');
    for (const q of VOLUME11_QUESTS.filter((x) => x.chapter === 2 && x.type === 'main')) {
      if (!state.quests[q.id]) acceptQuest(state, q.id);
      for (const obj of q.objectives) {
        if (obj.type === 'explore') {
          assert.equal(investigateExplorationNode(state, obj.targetId).ok, true);
        } else if (obj.type === 'talk') {
          assert.equal(interactNpcForQuest(state, obj.targetId, q.id).ok, true);
        } else if (obj.type === 'plot_flag') {
          if (obj.targetId === 'flag_xi_ch2_m05_anom_observed') {
            assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m05_stagnant_forge', 'observe').ok, true);
          } else if (obj.targetId === 'flag_xi_ch2_m06_anom_identified') {
            assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m06_blank_echo', 'identify').ok, true);
          } else if (obj.targetId === 'flag_xi_ch2_m09_anom_handled') {
            assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m09_altar_resonance', { strategy: 'study' }).ok, true);
          } else if (obj.targetId === 'flag_xi_ch2_stele_compare_done') {
            assert.equal(compareXiHistoricalClues(state, 'xi_ch2_compare_stele_civs').ok, true);
          } else if (obj.targetId === 'flag_xi_ch2_lost_contact_compare') {
            assert.equal(compareXiHistoricalClues(state, 'xi_ch2_compare_lost_contact').ok, true);
          } else if (obj.targetId === 'flag_xi_ch2_pre_war_synthesis') {
            assert.equal(compareXiHistoricalClues(state, 'xi_ch2_compare_pre_war_traces').ok, true);
          } else if (obj.targetId === 'flag_xi_ch2_cultivation_evid') {
            assert.equal(investigateExplorationNode(state, 'node_xi_m05_alt_cultivation_archive').ok, true);
          } else if (obj.targetId === 'flag_xi_ch2_life_evid') {
            assert.equal(investigateExplorationNode(state, 'node_xi_m06_alt_life_stele').ok, true);
          }
        }
      }
      assert.equal(claimQuestReward(state, q.id).ok, true);
    }

    // Complete optional M07/M08 paths + anomaly + all 8 optional relic nodes (+ M07/M08/M09 F2/C2 optional nodes for >=60% milestones)
    for (const optNode of [
      'node_xi_m07_martial_ruins_field',
      'node_xi_m07_cross_era_obs_fragments',
      'node_xi_s10_martial_stele_gallery',
      'node_xi_m08_life_valley_field',
      'node_xi_m08_decay_differentiation',
      'node_xi_m08_anom_wither_bloom',
      'node_xi_s12_five_pillars_compare',
      'node_xi_m05_tr01_artisan_rule',
      'node_xi_m05_tr02_pivot_vault',
      'node_xi_m05_artisan_core_relic',
      'node_xi_m06_tr03_stele_rubbing',
      'node_xi_m07_tr04_martial_token',
      'node_xi_m08_tr05_life_heart',
      'node_xi_m09_tr06_five_array',
      'node_xi_m09_ac04_altar_core',
      'node_xi_m09_anom_altar_resonance',
    ]) {
      assert.equal(investigateExplorationNode(state, optNode).ok, true, `Failed optional ${optNode}`);
    }

    // Check all 13 Ch2 relics + XI-DV18 & XI-DV19 acquired exactly once!
    const expected15Relics = [
      'relic_xi_ac03_sky_city_furnace',
      'relic_xi_tr01_artisan_gold_rule',
      'relic_xi_tr02_sky_city_pivot',
      'relic_xi_dv05_artisan_seal',
      'relic_xi_tr03_stele_rubbing_plate',
      'relic_xi_dv06_stele_shadow_album',
      'relic_xi_tr04_myriad_laws_token',
      'relic_xi_dv07_myriad_laws_ring',
      'relic_xi_tr05_ancient_life_heart',
      'relic_xi_dv08_silent_life_seed',
      'relic_xi_ac04_five_altar_core',
      'relic_xi_tr06_five_array_plate',
      'relic_xi_dv09_five_altar_key',
      'relic_xi_dv18_ancient_voyage_box',
      'relic_xi_dv19_five_civ_index_seal',
    ];
    for (const rid of expected15Relics) {
      assert.equal(getItemCount(state, rid), 1, `Expected unique count 1 for ${rid}`);
      assert.ok(state.codex.items.includes(rid), `Expected codex inclusion for ${rid}`);
    }
    // Re-investigating any node must fail and never double-grant relics
    assert.equal(investigateExplorationNode(state, 'node_xi_m05_tr01_artisan_rule').ok, false);
    assert.equal(getItemCount(state, 'relic_xi_tr01_artisan_gold_rule'), 1);

    // Check M05/M06/M07/M08/M09 >= 60% secretRealmProgress
    for (const mid of [
      'xi_m05_lost_sky_city',
      'xi_m06_wordless_stele_forest',
      'xi_m07_myriad_laws_ruins',
      'xi_m08_silent_destruction_mts',
      'xi_m09_ancient_altar',
    ]) {
      assert.ok((state.exploration?.secretRealmProgress[mid] ?? 0) >= 60, `Expected >=60% on ${mid}`);
    }

    // Check 8 Ch2 clues discovered + revisions appended without deleting originalEvidence
    const ch2Clues = VOLUME11_HISTORICAL_CLUES.filter((c) => c.id.includes('m05') || c.id.includes('m06') || c.id.includes('ch2_') || c.id.includes('m09'));
    assert.equal(ch2Clues.length, 8);
    for (const c of ch2Clues) {
      assert.ok(state.lore.discoveredClues.includes(c.id), `Missing clue ${c.id}`);
      assert.ok((c.originalEvidence ?? '').length > 10);
    }
    assert.ok((state.aboveHeavens?.xiClueRevisions?.clue_xi_ch2_cultivation_path?.length ?? 0) >= 2);
    assert.ok((state.aboveHeavens?.xiClueRevisions?.clue_xi_m09_pre_war_anomaly?.length ?? 0) >= 1);

    // Verify SSR rendering in AboveHeavensView & ChronicleView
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
    assert.ok(ahHtml.includes('炼器文明'));
    assert.ok(ahHtml.includes('观测文明'));
    assert.ok(ahHtml.includes('五方祭坛共振异常'));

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
    assert.ok(chrHtml.includes('第二篇《战争之前的痕迹》总考'));

    // Canon invariants & 30 realms preserved
    assert.equal(REALMS.length, 30);
    assert.equal(state.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.ultimateCoreDeepSealed, true);
    assert.equal(state.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
    assert.equal(state.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
  });

  it('4. Preserves Mod OFF/ON isolation, offline anti-talk guard, 6-slot separation, legacy migration & WDCS1 roundtrip', () => {
    installMockStorage();
    const now = 1_700_000_000_000;
    const c1 = createNewSaveInSlot('slot_1', { playerName: '二篇六槽位A', now });
    const c2 = createNewSaveInSlot('slot_2', { playerName: '二篇独立槽位B', now });
    if (!c1.ok || !c2.ok) throw new Error('Failed to create slots');
    const s1 = structuredClone(c1.state);
    const s2 = structuredClone(c2.state);

    toggleModPack(s1, 'perfect_zhetian', true);
    s1.realmIndex = 27;
    s1.stage = 'immortal';
    s1.spiritRoot.awakened = true;
    grantPlotFlag(s1, 'flag_v11_above_heavens_coords');
    syncUnlockedMaps(s1);
    enterAboveHeavens(s1);
    s1.currentMapId = V11_SAFE_HUB_MAP_ID;
    for (const q of VOLUME11_QUESTS.filter((x) => x.chapter === 1 && x.type === 'main')) {
      if (!s1.quests[q.id]) acceptQuest(s1, q.id);
      for (const obj of q.objectives) {
        if (obj.type === 'explore') {
          s1.codex.monsters.v11_mob_mist_puppet = 6;
          investigateExplorationNode(s1, obj.targetId);
        } else if (obj.type === 'talk') {
          interactNpcForQuest(s1, obj.targetId, q.id);
        } else if (obj.type === 'plot_flag') {
          if (obj.targetId === 'flag_xi_ch1_spatial_evid') investigateExplorationNode(s1, 'node_xi_m02_spatial_glimpse');
          else if (obj.targetId === 'flag_xi_ch1_anomaly_handled') advanceXiAnomalyObservation(s1, 'anom_xi_m02_remote_refraction', { strategy: 'study' });
          else if (obj.targetId === 'flag_xi_ch1_02_compare_done') compareXiHistoricalClues(s1, 'compare_clues_m01_m02');
          else if (obj.targetId === 'flag_xi_ch1_beneath_embers_synthesis') compareXiHistoricalClues(s1, 'xi_ch1_beneath_embers_synthesis');
        }
      }
      claimQuestReward(s1, q.id);
    }

    // Complete Ch2-01 exploration; offline calculation must NOT advance explicit talk objectives
    assert.equal(investigateExplorationNode(s1, 'node_xi_m05_city_gate_survey').ok, true);
    assert.equal(investigateExplorationNode(s1, 'node_xi_m05_five_traces_scan').ok, true);
    assert.equal(investigateExplorationNode(s1, 'node_xi_m05_staggered_shutdown').ok, true);
    s1.currentMapId = 'xi_m05_lost_sky_city';
    s1.activity = { type: 'combat', mapId: 'xi_m05_lost_sky_city', monsterId: 'v11_mob_banner_sentinel', targetTier: 'normal', autoContinue: true };
    calculateAndApplyOfflineProgress(s1, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(s1.quests.q_v11_ch2_01_lost_sky_city.progress[3], 0);
    assert.equal(s1.quests.q_v11_ch2_01_lost_sky_city.progress[4], 0);

    // Explicitly talk & collect XI-TR01
    s1.currentMapId = V11_SAFE_HUB_MAP_ID;
    interactNpcForQuest(s1, 'npc_v11_gongshu_shuo', 'q_v11_ch2_01_lost_sky_city');
    interactNpcForQuest(s1, 'npc_v11_ning_wei', 'q_v11_ch2_01_lost_sky_city');
    claimQuestReward(s1, 'q_v11_ch2_01_lost_sky_city');
    grantPlotFlag(s1, 'flag_xi_ch2_five_civ_index_open');
    investigateExplorationNode(s1, 'node_xi_m05_tr01_artisan_rule');
    assert.equal(getItemCount(s1, 'relic_xi_tr01_artisan_gold_rule'), 1);

    // Save to slot_1 & slot_2; verify slotId / saveId / sessionEpoch guard
    assert.equal(trySaveGameToSlot('slot_1', s1, { now: now + 1000 }).ok, true);
    assert.equal(trySaveGameToSlot('slot_2', s2, { now: now + 1200 }).ok, true);
    assert.equal(s2.codex.items.includes('relic_xi_tr01_artisan_gold_rule'), false);
    const activeCtx = { slotId: 'slot_1' as const, expectedSaveId: s1.saveId, sessionEpoch: 1 };
    setActiveSlotSession(activeCtx);
    assert.equal(
      guardedSaveGameToSlot('slot_1', s2, {
        loadStatus: 'VALID',
        gameStateInitialized: true,
        isSandboxMode: false,
        expectedSaveId: s1.saveId,
        allowSaveIdChange: false,
        slotId: 'slot_1',
        enforceActiveSession: true,
        now: Date.now(),
      }).ok,
      false
    );
    setActiveSlotSession({ ...activeCtx, sessionEpoch: 2 });
    assert.equal(
      guardedSaveGameToSlot('slot_1', s1, {
        loadStatus: 'VALID',
        gameStateInitialized: true,
        isSandboxMode: false,
        expectedSaveId: s1.saveId,
        allowSaveIdChange: false,
        slotId: 'slot_1',
        capturedSession: activeCtx,
        enforceActiveSession: true,
        now: Date.now(),
      }).ok,
      false
    );
    setActiveSlotSession(null);

    // Mod OFF strips Ch2 relics/quests/aboveHeavens cleanly and snapshots bucket; Mod ON restores losslessly
    toggleModPack(s1, 'perfect_zhetian', false, { bypassRealmLock: true });
    assert.equal(s1.codex.items.includes('relic_xi_tr01_artisan_gold_rule'), false);
    assert.equal(s1.aboveHeavens, undefined);
    assert.equal(s1.unlockedMaps.includes('xi_m06_wordless_stele_forest'), false);
    assert.equal(s1.quests.q_v11_ch2_01_lost_sky_city, undefined);
    assert.ok(s1.modSaves?.perfect_zhetian?.modCodexItems?.includes('relic_xi_tr01_artisan_gold_rule'));
    assert.ok(s1.modSaves?.perfect_zhetian?.lore.discoveredClues.includes('clue_xi_m05_sky_city_multi_civ'));
    toggleModPack(s1, 'perfect_zhetian', true, { bypassRealmLock: true });
    const s1Restored: GameState = s1;
    assert.equal(s1Restored.codex.items.includes('relic_xi_tr01_artisan_gold_rule'), true);
    assert.ok((s1Restored.aboveHeavens?.xiCivilizationProgress?.forging.researchPoints ?? 0) >= 20);
    assert.ok(s1Restored.lore.discoveredClues.includes('clue_xi_m05_sky_city_multi_civ'));

    // WDCS1 roundtrip + legacy v9 bucket migration without xiCivilizationProgress
    const enc = exportEncryptedSave(s1, Date.now());
    const imp = importEncryptedSave(enc, Date.now());
    if (!imp.ok) throw new Error(imp.reason);
    assert.equal(imp.state.aboveHeavens?.xiCivilizationProgress?.forging.indexUnlocked, true);
    assert.equal(imp.state.codex.items.includes('relic_xi_tr01_artisan_gold_rule'), true);

    const legacyBucket = JSON.parse(JSON.stringify(s1.modSaves?.perfect_zhetian ?? createInitialGameState('无名少侠', { now: Date.now() }).modSaves));
    if (legacyBucket?.aboveHeavens) {
      delete legacyBucket.aboveHeavens.xiCivilizationProgress;
      const migrated = migrateModSaveBucket(legacyBucket);
      assert.equal(migrated.schemaVersion, 9);
      assert.equal(migrated.aboveHeavens?.xiCivilizationProgress?.forging.indexUnlocked, false);
      assert.equal(migrated.aboveHeavens?.xiCivilizationProgress?.observation.researchPoints, 0);
    }

    const loaded1 = loadSaveSlot('slot_1', now + 1500);
    assert.equal(loaded1.ok, true);
    if (loaded1.ok) {
      assert.equal(loaded1.state.quests.q_v11_ch2_01_lost_sky_city.status, 'claimed');
    }
  });
});
