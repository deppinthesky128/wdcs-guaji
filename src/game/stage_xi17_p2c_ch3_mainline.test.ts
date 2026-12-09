import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AboveHeavensView } from '../components/AboveHeavensView';
import { ChronicleView } from '../components/ChronicleView';
import { WorldMapView } from '../components/WorldMapView';
import {
  V11_SAFE_HUB_MAP_ID,
  XI_CH3_ANOMALIES,
  XI_CH3_CLUE_COMPARES,
  XI_CH3_FACILITIES,
} from './data/aboveHeavensSystemsData';
import {
  VOLUME11_HISTORICAL_CLUES,
  VOLUME11_ITEMS,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { MAPS } from './data/maps';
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
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
import { investigateExplorationNode } from './systems/explorationSystem';
import { getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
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

function createCh3ReadyState(name = '第三篇检验修士'): GameState {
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

  // Complete Ch1 and Ch2 cleanly through runtime handlers so Ch3 entry state is authentic
  for (const q of VOLUME11_QUESTS.filter((x) => (x.chapter === 1 || x.chapter === 2) && x.type === 'main')) {
    if (!state.quests[q.id]) {
      assert.equal(acceptQuest(state, q.id), true, `Failed accept ${q.id}`);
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
        assert.equal(res.ok, true, `Explore failed ${obj.targetId}: ${res.message}`);
      } else if (obj.type === 'talk') {
        const res = interactNpcForQuest(state, obj.targetId, q.id);
        assert.equal(res.ok, true, `Talk failed ${q.id}/${obj.targetId}: ${res.message}`);
      } else if (obj.type === 'plot_flag') {
        if (obj.targetId === 'flag_xi_ch1_spatial_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m02_spatial_glimpse').ok, true);
        } else if (obj.targetId === 'flag_xi_ch1_anomaly_handled') {
          assert.equal(
            advanceXiAnomalyObservation(state, 'anom_xi_m02_remote_refraction', { strategy: 'study' }).ok,
            true
          );
        } else if (obj.targetId === 'flag_xi_ch1_02_compare_done') {
          assert.equal(compareCh1HistoricalClues(state, 'compare_clues_m01_m02').ok, true);
        } else if (obj.targetId === 'flag_xi_ch1_beneath_embers_synthesis') {
          assert.equal(compareCh1HistoricalClues(state, 'xi_ch1_beneath_embers_synthesis').ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_m05_anom_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m05_stagnant_forge', 'observe').ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_m06_anom_identified') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m06_blank_echo', 'identify').ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_m09_anom_handled') {
          assert.equal(
            advanceXiAnomalyObservation(state, 'anom_xi_m09_altar_resonance', { strategy: 'bypass' }).ok,
            true
          );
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
    const claimRes = claimQuestReward(state, q.id);
    assert.equal(claimRes.ok, true, `Failed claim ${q.id}: ${claimRes.reason}`);
  }
  return state;
}

describe('Stage XI-17-P2-C: Chapter 3《黑暗战争的另一面》7-Stage Mainline, Dual Optional Branches M11/M12, Clues, Relics & Isolation', () => {
  it('1. Reuses exact 7 P1 Ch3 quest IDs, preserves node_v11_eerie_stele_puzzle, validates M10-M14 gates & anti-auto-talk', () => {
    const ch3Quests = VOLUME11_QUESTS.filter((q) => q.chapter === 3 && q.type === 'main');
    assert.deepEqual(
      ch3Quests.map((q) => q.id),
      [
        'q_v11_ch3_01_enter_battlefield',
        'q_v11_ch3_02_war_records',
        'q_v11_ch3_03_dark_erosion',
        'q_v11_ch3_04_war_remains',
        'q_v11_ch3_05_history_confusion',
        'q_v11_ch3_06_eternal_silence',
        'q_v11_ch3_07_farther_shore',
      ]
    );
    assert.equal(new Set(ch3Quests.map((q) => q.id)).size, 7);
    assert.equal(new Set(QUESTS.map((q) => q.id)).size, QUESTS.length);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);

    // Existing M10 stele puzzle node untouched
    assert.ok(EXPLORATION_NODE_MAP.node_v11_eerie_stele_puzzle);
    assert.equal(EXPLORATION_NODE_MAP.node_v11_eerie_stele_puzzle.puzzleId, 'puz_v11_seal_array_calibrate');

    // M13 convergence must NOT require M11 or M12
    const m13 = MAPS.xi_m13_eternal_silence_valley;
    assert.equal(m13.prereqMapIds?.includes('xi_m11_black_mist_border') ?? false, false);
    assert.equal(m13.prereqMapIds?.includes('xi_m12_myriad_bones_plain') ?? false, false);
    assert.equal(m13.unlockCondition?.completeQuestId, 'q_v11_ch3_05_history_confusion');

    // M14 strictly gated on Ch3-07 claimed
    const m14 = MAPS.xi_m14_beyond_shore_wilds;
    assert.equal(m14.unlockCondition?.completeQuestId, 'q_v11_ch3_07_farther_shore');

    // Verify 5 anomalies & 4 facilities & 2 compares registered
    assert.equal(XI_CH3_ANOMALIES.length, 5);
    assert.equal(XI_CH3_FACILITIES.length, 4);
    assert.equal(XI_CH3_CLUE_COMPARES.length, 2);

    // Anti-auto-talk on Ch3-01
    const state = createCh3ReadyState();
    assert.ok(state.unlockedMaps.includes('xi_m10_broken_heaven_battlefield'));
    assert.equal(state.unlockedMaps.includes('xi_m11_black_mist_border'), false);
    assert.equal(state.unlockedMaps.includes('xi_m12_myriad_bones_plain'), false);
    assert.equal(state.unlockedMaps.includes('xi_m13_eternal_silence_valley'), false);
    assert.equal(state.unlockedMaps.includes('xi_m14_beyond_shore_wilds'), false);

    resolveQuestDestination(state, 'q_v11_ch3_01_enter_battlefield');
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
    assert.equal(getNpcQuestTalkActions(state, 'npc_v11_shen_yan').length, 1);
    assert.deepEqual(state.quests.q_v11_ch3_01_enter_battlefield.progress, [0, 0, 0]);
  });

  it('2. Clears Ch3-01..Ch3-07 across ALL 3 optional-branch paths (A: skip M11&M12, B: only M11, C: only M12) and unlocks M14 strictly on claimed', () => {
    // Path A: Strictly SKIP M11 AND M12
    const stateA = createCh3ReadyState('路径A跳过M11与M12');

    // Ch3-01
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_frontline_arrival').ok, true);
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_war_layers_survey').ok, true);
    stateA.currentMapId = V11_SAFE_HUB_MAP_ID;
    const talk1 = interactNpcForQuest(stateA, 'npc_v11_shen_yan', 'q_v11_ch3_01_enter_battlefield');
    assert.equal(talk1.ok, true);
    assert.ok(talk1.dialogueText?.includes('断天古战场不是荒原'));
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_shen_yan', 'q_v11_ch3_01_enter_battlefield').ok, false);
    assert.equal(claimQuestReward(stateA, 'q_v11_ch3_01_enter_battlefield').ok, true);
    assert.equal(claimQuestReward(stateA, 'q_v11_ch3_01_enter_battlefield').ok, false);

    // Ch3-02
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_war_inscriptions').ok, true);
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_contradictory_logs').ok, true);
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_ning_wei', 'q_v11_ch3_02_war_records').ok, true);
    // Completed -> M11/M12 remain locked until claimed
    syncUnlockedMaps(stateA);
    assert.equal(stateA.unlockedMaps.includes('xi_m11_black_mist_border'), false);
    assert.equal(stateA.unlockedMaps.includes('xi_m12_myriad_bones_plain'), false);
    assert.equal(claimQuestReward(stateA, 'q_v11_ch3_02_war_records').ok, true);
    assert.ok(stateA.unlockedMaps.includes('xi_m11_black_mist_border'));
    assert.ok(stateA.unlockedMaps.includes('xi_m12_myriad_bones_plain'));

    // Ch3-03 (Use M10 fallback, never enter M11)
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_alt_dark_trench').ok, true);
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_anom_non_dark_rift').ok, true);
    assert.equal(advanceXiAnomalyObservation(stateA, 'anom_xi_m10_pre_war_rift', 'identify').ok, true);
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_gongshu_shuo', 'q_v11_ch3_03_dark_erosion').ok, true);
    assert.equal(claimQuestReward(stateA, 'q_v11_ch3_03_dark_erosion').ok, true);

    // Ch3-04 (Use M10 fallback, never enter M12)
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_alt_weapon_mound').ok, true);
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_willow_pagoda_echo').ok, true);
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_archive_beacon_restore').ok, true);
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_gongshu_shuo', 'q_v11_ch3_04_war_remains').ok, true);
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_ning_wei', 'q_v11_ch3_04_war_remains').ok, true);
    assert.equal(claimQuestReward(stateA, 'q_v11_ch3_04_war_remains').ok, true);

    // Ch3-05
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m10_sea_triad_witness').ok, true);
    assert.equal(compareXiHistoricalClues(stateA, 'xi_ch3_compare_history_confusion').ok, true);
    const triadTalk = interactNpcForQuest(stateA, 'npc_v11_shen_yan', 'q_v11_ch3_05_history_confusion');
    assert.equal(triadTalk.ok, true);
    assert.ok(triadTalk.dialogueText?.includes('界海三巨头（屠夫）'));
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_ning_wei', 'q_v11_ch3_05_history_confusion').ok, true);
    assert.equal(stateA.unlockedMaps.includes('xi_m13_eternal_silence_valley'), false);
    assert.equal(claimQuestReward(stateA, 'q_v11_ch3_05_history_confusion').ok, true);
    assert.ok(stateA.unlockedMaps.includes('xi_m13_eternal_silence_valley'));
    assert.ok(stateA.aboveHeavens?.xiKeyEvents?.includes('XI-E07'));
    assert.ok(stateA.aboveHeavens?.xiKeyEvents?.includes('XI-E08'));

    // Confirm M11 & M12 nodes NEVER touched on Path A
    assert.equal(stateA.exploration?.completedNodes.includes('node_xi_m11_black_mist_field'), false);
    assert.equal(stateA.exploration?.completedNodes.includes('node_xi_m12_bone_plain_field'), false);

    // Ch3-06 (Use zero-cost bypass on deep silence anomaly!)
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m13_valley_arrival').ok, true);
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m13_corpse_emperor_archive').ok, true);
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m13_anom_deep_silence').ok, true);
    assert.equal(
      advanceXiAnomalyObservation(stateA, 'anom_xi_m13_unclassified_silence', { strategy: 'bypass' }).ok,
      true
    );
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m13_echo_relay_study').ok, true);
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_gongshu_shuo', 'q_v11_ch3_06_eternal_silence').ok, true);
    assert.equal(claimQuestReward(stateA, 'q_v11_ch3_06_eternal_silence').ok, true);
    assert.ok(stateA.aboveHeavens?.xiKeyEvents?.includes('XI-E09'));

    // Ch3-07
    assert.equal(investigateExplorationNode(stateA, 'node_xi_m13_farther_horizon_coords').ok, true);
    assert.equal(compareXiHistoricalClues(stateA, 'xi_ch3_compare_farther_shore').ok, true);
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_ning_wei', 'q_v11_ch3_07_farther_shore').ok, true);
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_gongshu_shuo', 'q_v11_ch3_07_farther_shore').ok, true);
    assert.equal(interactNpcForQuest(stateA, 'npc_v11_shen_yan', 'q_v11_ch3_07_farther_shore').ok, true);
    // Completed but NOT yet claimed -> M14 MUST stay locked
    assert.equal(stateA.quests.q_v11_ch3_07_farther_shore.status, 'completed');
    syncUnlockedMaps(stateA);
    assert.equal(stateA.unlockedMaps.includes('xi_m14_beyond_shore_wilds'), false);

    // Claim Ch3-07 -> M14 unlocks, Ch4 NOT completed, plateau coords NOT manifested!
    assert.equal(claimQuestReward(stateA, 'q_v11_ch3_07_farther_shore').ok, true);
    assert.ok(stateA.unlockedMaps.includes('xi_m14_beyond_shore_wilds'));
    assert.ok(stateA.aboveHeavens?.completedChapters.includes(3));
    assert.equal(stateA.aboveHeavens?.completedChapters.includes(4), false);
    assert.equal(stateA.quests.q_v11_ch4_01_cross_valley?.status === 'claimed', false);
    assert.equal(stateA.lore.plotFlags.includes('flag_xi_e16_plateau_coords_manifested'), false);

    // Path B (Enter M11 only, Skip M12) & Path C (Enter M12 only, Skip M11)
    for (const mode of ['M11_ONLY', 'M12_ONLY'] as const) {
      const s = createCh3ReadyState(`路径_${mode}`);
      for (const q of VOLUME11_QUESTS.filter((x) => x.chapter === 3 && x.type === 'main')) {
        if (!s.quests[q.id]) acceptQuest(s, q.id);
        for (const obj of q.objectives) {
          if (obj.type === 'explore') {
            assert.equal(investigateExplorationNode(s, obj.targetId).ok, true);
          } else if (obj.type === 'talk') {
            assert.equal(interactNpcForQuest(s, obj.targetId, q.id).ok, true);
          } else if (obj.type === 'plot_flag') {
            if (obj.targetId === 'flag_xi_ch3_dark_erosion_evid') {
              const target = mode === 'M11_ONLY' ? 'node_xi_m11_black_mist_field' : 'node_xi_m10_alt_dark_trench';
              assert.equal(investigateExplorationNode(s, target).ok, true);
            } else if (obj.targetId === 'flag_xi_ch3_m10_non_dark_anom_id') {
              assert.equal(investigateExplorationNode(s, 'node_xi_m10_anom_non_dark_rift').ok, true);
              assert.equal(advanceXiAnomalyObservation(s, 'anom_xi_m10_pre_war_rift', 'identify').ok, true);
            } else if (obj.targetId === 'flag_xi_ch3_war_remains_evid') {
              const target = mode === 'M12_ONLY' ? 'node_xi_m12_bone_plain_field' : 'node_xi_m10_alt_weapon_mound';
              assert.equal(investigateExplorationNode(s, target).ok, true);
            } else if (obj.targetId === 'flag_xi_ch3_compare_confusion_done') {
              assert.equal(compareXiHistoricalClues(s, 'xi_ch3_compare_history_confusion').ok, true);
            } else if (obj.targetId === 'flag_xi_ch3_m13_anom_handled') {
              assert.equal(
                advanceXiAnomalyObservation(s, 'anom_xi_m13_unclassified_silence', { strategy: 'study' }).ok,
                true
              );
            } else if (obj.targetId === 'flag_xi_ch3_final_synthesis_done') {
              assert.equal(compareXiHistoricalClues(s, 'xi_ch3_compare_farther_shore').ok, true);
            }
          }
        }
        assert.equal(claimQuestReward(s, q.id).ok, true);
      }
      assert.ok(s.unlockedMaps.includes('xi_m14_beyond_shore_wilds'));
      if (mode === 'M11_ONLY') {
        assert.equal(s.exploration?.completedNodes.includes('node_xi_m11_black_mist_field'), true);
        assert.equal(s.exploration?.completedNodes.includes('node_xi_m12_bone_plain_field'), false);
      } else {
        assert.equal(s.exploration?.completedNodes.includes('node_xi_m12_bone_plain_field'), true);
        assert.equal(s.exploration?.completedNodes.includes('node_xi_m11_black_mist_field'), false);
      }
    }
  });

  it('3. Verifies all 8 immutable clues, additive M10/M11/M12 revisions, 9 obtainable Ch3 relics (+ DV21/DV33 def-only), SSR UI & canon invariants', () => {
    const state = createCh3ReadyState('三篇全考证收集者');
    for (const q of VOLUME11_QUESTS.filter((x) => x.chapter === 3 && x.type === 'main')) {
      if (!state.quests[q.id]) acceptQuest(state, q.id);
      for (const obj of q.objectives) {
        if (obj.type === 'explore') {
          assert.equal(investigateExplorationNode(state, obj.targetId).ok, true);
        } else if (obj.type === 'talk') {
          assert.equal(interactNpcForQuest(state, obj.targetId, q.id).ok, true);
        } else if (obj.type === 'plot_flag') {
          if (obj.targetId === 'flag_xi_ch3_dark_erosion_evid') {
            assert.equal(investigateExplorationNode(state, 'node_xi_m10_alt_dark_trench').ok, true);
          } else if (obj.targetId === 'flag_xi_ch3_m10_non_dark_anom_id') {
            assert.equal(investigateExplorationNode(state, 'node_xi_m10_anom_non_dark_rift').ok, true);
            assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m10_pre_war_rift', 'identify').ok, true);
          } else if (obj.targetId === 'flag_xi_ch3_war_remains_evid') {
            assert.equal(investigateExplorationNode(state, 'node_xi_m10_alt_weapon_mound').ok, true);
          } else if (obj.targetId === 'flag_xi_ch3_compare_confusion_done') {
            assert.equal(compareXiHistoricalClues(state, 'xi_ch3_compare_history_confusion').ok, true);
          } else if (obj.targetId === 'flag_xi_ch3_m13_anom_handled') {
            assert.equal(
              advanceXiAnomalyObservation(state, 'anom_xi_m13_unclassified_silence', { strategy: 'study' }).ok,
              true
            );
          } else if (obj.targetId === 'flag_xi_ch3_final_synthesis_done') {
            assert.equal(compareXiHistoricalClues(state, 'xi_ch3_compare_farther_shore').ok, true);
          }
        }
      }
      assert.equal(claimQuestReward(state, q.id).ok, true);
    }

    // Complete optional M11 & M12 nodes, anomalies, and 4 Ch3 optional relic entries
    for (const optNode of [
      'node_xi_m11_black_mist_field',
      'node_xi_m11_anom_black_mist',
      'node_xi_m12_bone_plain_field',
      'node_xi_m12_anom_war_remnant',
      'node_xi_m13_anom_deep_silence',
      'node_xi_m10_ac05_banner_relic',
      'node_xi_m11_tr07_mist_box',
      'node_xi_m12_tr08_bones_banner',
      'node_xi_m13_tr09_echo_stone',
    ]) {
      assert.equal(investigateExplorationNode(state, optNode).ok, true, `Failed optional node ${optNode}`);
    }

    // Verify all 9 acquirable Ch3 relics (+ XI-X04) collected uniquely
    const expected9Relics = [
      'relic_xi_ac05_broken_heaven_banner',
      'relic_xi_tr07_black_mist_box',
      'relic_xi_tr08_myriad_bones_banner',
      'relic_xi_tr09_silence_echo_stone',
      'relic_xi_dv10_broken_heaven_record',
      'relic_xi_dv11_black_mist_needle',
      'relic_xi_dv12_myriad_bones_archive',
      'relic_xi_dv13_silence_echo_core',
      'relic_xi_dv20_war_era_calibrator',
    ];
    for (const rid of expected9Relics) {
      assert.equal(getItemCount(state, rid), 1, `Expected count 1 for ${rid}`);
      assert.ok(state.codex.items.includes(rid), `Expected codex inclusion for ${rid}`);
    }
    // Re-investigating never duplicates
    assert.equal(investigateExplorationNode(state, 'node_xi_m10_ac05_banner_relic').ok, false);
    assert.equal(getItemCount(state, 'relic_xi_ac05_broken_heaven_banner'), 1);

    // Confirmation C: XI-DV21 and XI-DV33 exist ONLY as item definitions in P2-C without acquisition triggers
    assert.ok(VOLUME11_ITEMS.relic_xi_dv21_anomaly_compare_disk);
    assert.ok(VOLUME11_ITEMS.relic_xi_dv33_dark_history_mirror);
    assert.equal(getItemCount(state, 'relic_xi_dv21_anomaly_compare_disk'), 0);
    assert.equal(getItemCount(state, 'relic_xi_dv33_dark_history_mirror'), 0);

    // Verify M10-M13 >= 60% progress
    for (const mid of [
      'xi_m10_broken_heaven_battlefield',
      'xi_m11_black_mist_border',
      'xi_m12_myriad_bones_plain',
      'xi_m13_eternal_silence_valley',
    ]) {
      assert.ok((state.exploration?.secretRealmProgress[mid] ?? 0) >= 60, `Expected >=60% on ${mid}`);
    }

    // Verify all 8 Ch3 clues preserved & additive revisions recorded cleanly without overwriting originalEvidence
    const ch3Clues = VOLUME11_HISTORICAL_CLUES.filter(
      (c) => c.id.includes('m10') || c.id.includes('ch3_') || c.id.includes('m13')
    );
    assert.equal(ch3Clues.length, 8);
    for (const c of ch3Clues) {
      assert.ok(state.lore.discoveredClues.includes(c.id), `Missing Ch3 clue ${c.id}`);
      assert.ok((c.originalEvidence ?? '').length > 10);
      assert.ok(HISTORICAL_CLUE_MAP[c.id].originalEvidence === c.originalEvidence);
    }
    // clue_xi_ch3_dark_erosion has M10 fallback + Ch3-05 compare + M11 detailed revisions (>= 3)
    assert.ok((state.aboveHeavens?.xiClueRevisions?.clue_xi_ch3_dark_erosion?.length ?? 0) >= 3);
    // clue_xi_ch3_war_remains has M10 fallback + Ch3-05 compare + M12 detailed revisions (>= 3)
    assert.ok((state.aboveHeavens?.xiClueRevisions?.clue_xi_ch3_war_remains?.length ?? 0) >= 3);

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
    assert.ok(ahHtml.includes('古战场焦黑阵壕黑暗侵蚀'));
    assert.ok(ahHtml.includes('永寂深谷无类深层异常回响'));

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
    assert.ok(chrHtml.includes('第三篇《历史的混淆》跨篇总校（XI-E08）'));
    assert.ok(chrHtml.includes('第三篇《更远的彼岸》终考归档'));

    // Canon protection invariants strictly preserved
    assert.equal(REALMS.length, 30);
    assert.equal(state.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.ultimateCoreDeepSealed, true);
    assert.equal(state.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
    assert.equal(state.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_e16_plateau_coords_manifested'), false);
  });

  it('4. Guards against offline talk/pollution, Mod OFF/ON leaks, 6-slot collisions & WDCS1 corruption', () => {
    installMockStorage();
    const now = 1_700_000_000_000;
    const c1 = createNewSaveInSlot('slot_1', { playerName: '三篇六槽位甲', now });
    const c2 = createNewSaveInSlot('slot_2', { playerName: '三篇独立槽位乙', now });
    if (!c1.ok || !c2.ok) throw new Error('Failed to create slots');
    const s1 = structuredClone(c1.state);
    const s2 = structuredClone(c2.state);

    // Prepare s1 to Ch3-01 and complete its 2 explore objectives + offline tick
    toggleModPack(s1, 'perfect_zhetian', true);
    s1.realmIndex = 27;
    s1.stage = 'immortal';
    s1.spiritRoot.awakened = true;
    grantPlotFlag(s1, 'flag_v11_above_heavens_coords');
    syncUnlockedMaps(s1);
    enterAboveHeavens(s1);
    s1.currentMapId = V11_SAFE_HUB_MAP_ID;
    for (const q of VOLUME11_QUESTS.filter((x) => (x.chapter === 1 || x.chapter === 2) && x.type === 'main')) {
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
          else if (obj.targetId === 'flag_xi_ch2_m05_anom_observed') advanceXiAnomalyObservation(s1, 'anom_xi_m05_stagnant_forge', 'observe');
          else if (obj.targetId === 'flag_xi_ch2_m06_anom_identified') advanceXiAnomalyObservation(s1, 'anom_xi_m06_blank_echo', 'identify');
          else if (obj.targetId === 'flag_xi_ch2_m09_anom_handled') advanceXiAnomalyObservation(s1, 'anom_xi_m09_altar_resonance', { strategy: 'bypass' });
          else if (obj.targetId === 'flag_xi_ch2_stele_compare_done') compareXiHistoricalClues(s1, 'xi_ch2_compare_stele_civs');
          else if (obj.targetId === 'flag_xi_ch2_lost_contact_compare') compareXiHistoricalClues(s1, 'xi_ch2_compare_lost_contact');
          else if (obj.targetId === 'flag_xi_ch2_pre_war_synthesis') compareXiHistoricalClues(s1, 'xi_ch2_compare_pre_war_traces');
          else if (obj.targetId === 'flag_xi_ch2_cultivation_evid') investigateExplorationNode(s1, 'node_xi_m05_alt_cultivation_archive');
          else if (obj.targetId === 'flag_xi_ch2_life_evid') investigateExplorationNode(s1, 'node_xi_m06_alt_life_stele');
        }
      }
      claimQuestReward(s1, q.id);
    }

    assert.equal(investigateExplorationNode(s1, 'node_xi_m10_frontline_arrival').ok, true);
    assert.equal(investigateExplorationNode(s1, 'node_xi_m10_war_layers_survey').ok, true);

    // Offline tick must NOT advance Ch3-01 talk objective and must NOT erase clues or create offline pollution
    s1.currentMapId = 'xi_m10_broken_heaven_battlefield';
    s1.activity = {
      type: 'combat',
      mapId: 'xi_m10_broken_heaven_battlefield',
      monsterId: 'v11_mob_banner_sentinel',
      targetTier: 'normal',
      autoContinue: true,
    };
    calculateAndApplyOfflineProgress(s1, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(s1.quests.q_v11_ch3_01_enter_battlefield.progress[2], 0);
    assert.ok(s1.lore.discoveredClues.includes('clue_xi_m10_frontline_scale'));

    // Explicit talk + claim + optional TR09 prep on s1, then test slot & Mod isolation
    s1.currentMapId = V11_SAFE_HUB_MAP_ID;
    assert.equal(interactNpcForQuest(s1, 'npc_v11_shen_yan', 'q_v11_ch3_01_enter_battlefield').ok, true);
    assert.equal(claimQuestReward(s1, 'q_v11_ch3_01_enter_battlefield').ok, true);

    // Save slots + session guard
    assert.equal(trySaveGameToSlot('slot_1', s1, { now: now + 1000 }).ok, true);
    assert.equal(trySaveGameToSlot('slot_2', s2, { now: now + 1200 }).ok, true);
    assert.equal(s2.lore.discoveredClues.includes('clue_xi_m10_frontline_scale'), false);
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
    setActiveSlotSession(null);

    // Mod OFF strips V11 cleanly and preserves clues/quests in modSaves bucket; Mod ON restores losslessly
    const monsterCodexSnap = { ...s1.codex.monsters };
    toggleModPack(s1, 'perfect_zhetian', false, { bypassRealmLock: true });
    assert.equal(s1.aboveHeavens, undefined);
    assert.equal(s1.unlockedMaps.includes('xi_m10_broken_heaven_battlefield'), false);
    assert.equal(s1.quests.q_v11_ch3_01_enter_battlefield, undefined);
    assert.ok(s1.modSaves?.perfect_zhetian?.lore.discoveredClues.includes('clue_xi_m10_frontline_scale'));

    toggleModPack(s1, 'perfect_zhetian', true, { bypassRealmLock: true });
    const s1Restored: GameState = s1;
    assert.equal(s1Restored.quests.q_v11_ch3_01_enter_battlefield.status, 'claimed');
    assert.ok(s1Restored.lore.discoveredClues.includes('clue_xi_m10_frontline_scale'));
    assert.deepEqual(s1Restored.codex.monsters, monsterCodexSnap);

    // WDCS1 roundtrip preserves Ch3 clues & quest progress losslessly
    const enc = exportEncryptedSave(s1, Date.now());
    const imp = importEncryptedSave(enc, Date.now());
    if (!imp.ok) throw new Error(imp.reason);
    assert.equal(imp.state.quests.q_v11_ch3_01_enter_battlefield.status, 'claimed');
    assert.ok(imp.state.lore.discoveredClues.includes('clue_xi_m10_frontline_scale'));

    const loaded1 = loadSaveSlot('slot_1', now + 1500);
    assert.equal(loaded1.ok, true);
    if (loaded1.ok) {
      assert.equal(loaded1.state.quests.q_v11_ch3_01_enter_battlefield.status, 'claimed');
    }
  });
});
