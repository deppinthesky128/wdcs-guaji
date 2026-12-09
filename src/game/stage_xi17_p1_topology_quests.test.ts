import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorldMapView } from '../components/WorldMapView';
import {
  XI_M17_MAP_ID,
  XI_PROJECTION_BOSS_ID,
  VOLUME11_KEY_EVENTS,
  V11_SAFE_HUB_MAP_ID,
} from './data/aboveHeavensSystemsData';
import {
  VOLUME11_ALL_MAP_CHAIN,
  VOLUME11_FORMAL_MAP_IDS,
  VOLUME11_MAIN_MAP_CHAIN,
  VOLUME11_MAPS,
  VOLUME11_NPCS,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import { MAPS, NPCS } from './data/maps';
import { QUESTS } from './data/techniques';
import {
  advanceXiAnomalyObservation,
  compareCh1HistoricalClues,
  enterAboveHeavens,
  observeM17Periphery,
  runVolume11Diagnostics,
} from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
import { startGatheringActivity } from './systems/engine';
import { investigateExplorationNode } from './systems/explorationSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  canAcceptQuest,
  claimQuestReward,
  interactNpcForQuest,
  notifyQuestEvent,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import { createInitialGameState, exportEncryptedSave, importEncryptedSave } from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { ensureUltimateAncientLandState } from './systems/ultimateAncientLandSystem';
import { GameState } from './types';

function createP1ReadyState(name = 'XI17P1测试仙王'): GameState {
  const state = createInitialGameState(name, { now: 1_766_000_000_000 });
  state.stage = 'immortal';
  state.realmIndex = 29;
  state.cultivationXp = 1e20;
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
  const res = enterAboveHeavens(state, 1_766_000_001_000);
  assert.equal(res.ok, true, `Expected V11 entry to succeed: ${res.message}`);
  state.currentMapId = V11_SAFE_HUB_MAP_ID;
  addItemToInventory(state, 'mat_v11_origin_rune_plate', 20);
  addItemToInventory(state, 'mat_v11_seal_core_shard', 10);
  addItemToInventory(state, 'mat_v11_pure_jade_ash', 20);
  addItemToInventory(state, 'mat_v11_sky_gold_grain', 20);
  addItemToInventory(state, 'mat_v11_weird_mist_crystal', 20);
  return state;
}

describe('Stage XI-17-P1: 16+1 Map Topology, XI-M17 Restricted Reference, 3 NPCs & 35 Main Quests', () => {
  it('1. Registers exact 16+1 official maps (+ safe hub) and 3 official V11 NPCs', () => {
    assert.equal(VOLUME11_FORMAL_MAP_IDS.length, 16);
    assert.equal(VOLUME11_MAIN_MAP_CHAIN.length, 17);
    assert.equal(VOLUME11_ALL_MAP_CHAIN.length, 18);
    assert.equal(VOLUME11_KEY_EVENTS.length, 16);

    for (const id of VOLUME11_ALL_MAP_CHAIN) {
      assert.ok(MAPS[id], `Map ${id} must be registered in MAPS`);
      assert.ok(VOLUME11_MAPS[id], `Map ${id} must be registered in VOLUME11_MAPS`);
      assert.equal(MAPS[id].regionGroup, 'above_heavens');
      assert.equal(MAPS[id].modId, 'perfect_zhetian');
    }

    const m17 = MAPS[XI_M17_MAP_ID];
    assert.equal(m17.zoneType, 'restricted_reference');
    assert.equal(m17.restrictedReference, true);
    assert.equal(m17.sourceOrigin, 'restricted_reference');

    for (const npcId of ['npc_v11_shen_yan', 'npc_v11_ning_wei', 'npc_v11_gongshu_shuo']) {
      assert.ok(NPCS[npcId], `NPC ${npcId} must be registered in NPCS`);
      assert.ok(VOLUME11_NPCS[npcId], `NPC ${npcId} must be registered in VOLUME11_NPCS`);
      assert.equal(NPCS[npcId].mapId, V11_SAFE_HUB_MAP_ID);
      assert.equal(NPCS[npcId].modId, 'perfect_zhetian');
    }
  });

  it('2. Supports XI-M03 OR-branch unlock (M02 OR M04) and keeps optional branches non-blocking', () => {
    // Path A: M02 clue flag unlocks XI-M03 without completing M04
    const pathA = createP1ReadyState('分支路径A');
    assert.ok(pathA.quests['q_v11_ch1_01_enter_ember']);
    pathA.codex.monsters['v11_mob_mist_puppet'] = 3;
    assert.equal(investigateExplorationNode(pathA, 'node_xi_m01_arrival_survey').ok, true);
    assert.equal(investigateExplorationNode(pathA, 'node_xi_m01_ember_relic').ok, true);
    assert.equal(interactNpcForQuest(pathA, 'npc_v11_shen_yan', 'q_v11_ch1_01_enter_ember').ok, true);
    assert.equal(interactNpcForQuest(pathA, 'npc_v11_ning_wei', 'q_v11_ch1_01_enter_ember').ok, true);
    assert.equal(investigateExplorationNode(pathA, 'node_xi_m01_outer_pit').ok, true);
    assert.equal(claimQuestReward(pathA, 'q_v11_ch1_01_enter_ember').ok, true);
    assert.ok(pathA.unlockedMaps.includes('xi_m02_crimson_coast'));
    assert.ok(pathA.unlockedMaps.includes('xi_m04_fractured_stone_plain'));
    assert.equal(pathA.unlockedMaps.includes('xi_m03_ancient_palace_ruins'), false);

    grantPlotFlag(pathA, 'flag_xi_m02_clue_done');
    syncUnlockedMaps(pathA);
    assert.ok(pathA.unlockedMaps.includes('xi_m03_ancient_palace_ruins'));

    // Path B: M04 alternate route flag unlocks XI-M03 without M02 clue
    const pathB = createP1ReadyState('分支路径B');
    assert.ok(pathB.quests['q_v11_ch1_01_enter_ember']);
    pathB.codex.monsters['v11_mob_mist_puppet'] = 3;
    assert.equal(investigateExplorationNode(pathB, 'node_xi_m01_arrival_survey').ok, true);
    assert.equal(investigateExplorationNode(pathB, 'node_xi_m01_ember_relic').ok, true);
    assert.equal(interactNpcForQuest(pathB, 'npc_v11_shen_yan', 'q_v11_ch1_01_enter_ember').ok, true);
    assert.equal(interactNpcForQuest(pathB, 'npc_v11_ning_wei', 'q_v11_ch1_01_enter_ember').ok, true);
    assert.equal(investigateExplorationNode(pathB, 'node_xi_m01_outer_pit').ok, true);
    assert.equal(claimQuestReward(pathB, 'q_v11_ch1_01_enter_ember').ok, true);
    assert.equal(pathB.unlockedMaps.includes('xi_m03_ancient_palace_ruins'), false);

    grantPlotFlag(pathB, 'flag_xi_m04_alt_route');
    syncUnlockedMaps(pathB);
    assert.ok(pathB.unlockedMaps.includes('xi_m03_ancient_palace_ruins'));

    // Verify optional branches M02/M04/M07/M08/M11/M12 do not block M05/M10/M13/M14/M15/M16
    for (const [target, skipped] of [
      ['xi_m05_lost_sky_city', 'xi_m02_crimson_coast'],
      ['xi_m10_broken_heaven_battlefield', 'xi_m07_myriad_laws_ruins'],
      ['xi_m13_eternal_silence_valley', 'xi_m11_black_mist_border'],
      ['xi_m14_beyond_shore_wilds', 'xi_m12_myriad_bones_plain'],
    ] as const) {
      assert.equal(MAPS[target].prereqMapIds?.includes(skipped) ?? false, false);
    }
  });

  it('3. Enforces XI-M17 restricted reference boundaries across combat, gathering, offline, SSR UI & canon invariants', () => {
    const state = createP1ReadyState('禁区边界验证');
    state.unlockedMaps.push(XI_M17_MAP_ID);
    state.currentMapId = XI_M17_MAP_ID;

    // 1) Block combat & gathering on XI-M17
    const cRes = startCombatActivity(state, XI_M17_MAP_ID, 'v11_mob_mist_puppet', true);
    assert.equal(cRes.ok, false);
    const gRes = startGatheringActivity(state, 'gather_v11_pure_jade_ash');
    assert.equal(gRes.ok, false);

    // 2) Fail-closed offline combat guard if state forces XI-M17 activity
    state.activity = {
      type: 'combat',
      mapId: XI_M17_MAP_ID,
      monsterId: 'v11_mob_mist_puppet',
      targetTier: 'normal',
      autoContinue: true,
    };
    const offCombat = calculateAndApplyOfflineProgress(state, 600, { now: Date.now(), rng: () => 0.5 });
    assert.ok(offCombat);
    assert.equal(offCombat!.kills, 0);
    assert.equal(state.activity.type, 'idle');

    // 3) Read-only observation works cleanly and preserves canon sealing invariants
    const obsRes = observeM17Periphery(state);
    assert.equal(obsRes.ok, true);
    assert.equal(state.aboveHeavens?.observedM17Peripheral, true);
    assert.ok(state.lore.plotFlags.includes('flag_xi_m17_periphery_observed'));
    assert.equal(state.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.ultimateCoreDeepSealed, true);
    assert.equal(state.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
    assert.equal(state.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);

    // 4) WorldMapView SSR renders restricted badge & summary without battle launch controls for XI-M17
    const stats = computeDerivedStats(state);
    const noop = () => {};
    const html = renderToStaticMarkup(
      React.createElement(WorldMapView, {
        state,
        stats,
        onTravelMap: noop,
        onStartCombat: noop,
        onBuyShopItem: noop,
        onRestSafeZone: noop,
        onAcceptQuest: noop,
        onClaimQuest: noop,
        onGoToQuest: noop,
        onStartGather: noop,
        onExploreClue: noop,
        onInteractCharacter: noop,
      })
    );
    assert.ok(html.includes('受限参照区域 · 外围只读观测模式'), 'WorldMapView SSR must label XI-M17 as 受限参照区域');
    assert.ok(
      html.includes('严禁发起任何战斗挑战、常规采集或离线挂机'),
      'WorldMapView SSR must show XI-M17 restriction notice'
    );
    assert.equal(html.includes('发起战斗'), false, 'XI-M17 panel must not render combat launch button');
  });

  it('4. Completes all 5 chapters / 35 main quests + 16 Key Events, preserves Mod isolation & WDCS1 round-trip', () => {
    const xiMainQuests = VOLUME11_QUESTS.filter((q) => q.type === 'main');
    assert.equal(xiMainQuests.length, 35);
    const chapterCounts = [1, 2, 3, 4, 5].map(
      (ch) => xiMainQuests.filter((q) => q.chapter === ch).length
    );
    assert.deepEqual(chapterCounts, [6, 7, 7, 7, 8]);

    for (const q of xiMainQuests) {
      assert.ok(
        QUESTS.some((entry) => entry.id === q.id),
        `Quest ${q.id} must be merged into global QUESTS registry`
      );
    }

    const state = createP1ReadyState('三十五主线通关者');
    state.codex.monsters['v11_mob_mist_puppet'] = 10;
    // Verify Ch5-07 blocks while any of the 4 prep flags is missing
    assert.equal(canAcceptQuest(state, 'q_v11_ch5_07_plateau_echo'), false);

    // Ch1-01 is automatically accepted on enterAboveHeavens()
    for (let idx = 0; idx < xiMainQuests.length; idx += 1) {
      const q = xiMainQuests[idx];
      if (!state.quests[q.id]) {
        assert.equal(
          canAcceptQuest(state, q.id),
          true,
          `Quest ${q.id} (${q.stageCode}) must be acceptable once prereqs completed`
        );
        assert.equal(acceptQuest(state, q.id), true, `Failed to accept ${q.id}`);
      }

      for (const obj of q.objectives) {
        if (obj.type === 'talk') {
          const tRes = interactNpcForQuest(state, obj.targetId, q.id);
          assert.equal(tRes.ok, true, `Talk failed for ${q.id} / ${obj.targetId}: ${tRes.message}`);
        } else if (obj.type === 'explore') {
          const eRes = investigateExplorationNode(state, obj.targetId);
          assert.equal(eRes.ok, true, `Explore failed for ${q.id} / ${obj.targetId}: ${eRes.message}`);
        } else if (obj.type === 'plot_flag') {
          if (obj.targetId === 'flag_xi_ch1_spatial_evid') {
            const altRes = investigateExplorationNode(state, 'node_xi_m02_spatial_glimpse');
            assert.equal(altRes.ok, true, `Spatial glimpse failed: ${altRes.message}`);
          } else if (
            obj.targetId === 'flag_xi_ch1_02_compare_done' ||
            obj.targetId === 'flag_xi_ch1_beneath_embers_synthesis' ||
            obj.targetId === 'flag_xi_ch2_stele_compare_done' ||
            obj.targetId === 'flag_xi_ch2_lost_contact_compare' ||
            obj.targetId === 'flag_xi_ch2_pre_war_synthesis' ||
            obj.targetId === 'flag_xi_ch3_compare_confusion_done' ||
            obj.targetId === 'flag_xi_ch3_final_synthesis_done' ||
            obj.targetId === 'flag_xi_ch4_compare_cross_region_done' ||
            obj.targetId === 'flag_xi_ch4_compare_synthesis_done' ||
            obj.targetId === 'flag_xi_ch5_compare_grand_history_done' ||
            obj.targetId === 'flag_xi_ch5_compare_anomaly_matrix_done'
          ) {
            const cmpMap: Record<
              string,
              | 'compare_clues_m01_m02'
              | 'xi_ch1_beneath_embers_synthesis'
              | 'xi_ch2_compare_stele_civs'
              | 'xi_ch2_compare_lost_contact'
              | 'xi_ch2_compare_pre_war_traces'
              | 'xi_ch3_compare_history_confusion'
              | 'xi_ch3_compare_farther_shore'
              | 'compare_xi_ch4_cross_region_echo'
              | 'compare_xi_ch4_beyond_synthesis'
              | 'compare_xi_ch5_grand_history'
              | 'compare_xi_ch5_anomaly_matrix'
            > = {
              flag_xi_ch1_02_compare_done: 'compare_clues_m01_m02',
              flag_xi_ch1_beneath_embers_synthesis: 'xi_ch1_beneath_embers_synthesis',
              flag_xi_ch2_stele_compare_done: 'xi_ch2_compare_stele_civs',
              flag_xi_ch2_lost_contact_compare: 'xi_ch2_compare_lost_contact',
              flag_xi_ch2_pre_war_traces: 'xi_ch2_compare_pre_war_traces',
              flag_xi_ch2_pre_war_synthesis: 'xi_ch2_compare_pre_war_traces',
              flag_xi_ch3_compare_confusion_done: 'xi_ch3_compare_history_confusion',
              flag_xi_ch3_final_synthesis_done: 'xi_ch3_compare_farther_shore',
              flag_xi_ch4_compare_cross_region_done: 'compare_xi_ch4_cross_region_echo',
              flag_xi_ch4_compare_synthesis_done: 'compare_xi_ch4_beyond_synthesis',
              flag_xi_ch5_compare_grand_history_done: 'compare_xi_ch5_grand_history',
              flag_xi_ch5_compare_anomaly_matrix_done: 'compare_xi_ch5_anomaly_matrix',
            };
            const cmpId = cmpMap[obj.targetId];
            const cmpRes = compareCh1HistoricalClues(state, cmpId);
            assert.equal(cmpRes.ok, true, `Compare failed (${cmpId}): ${cmpRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch1_anomaly_handled') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m02_remote_refraction', {
              strategy: 'study',
            });
            assert.equal(anomRes.ok, true, `Anomaly handle failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch2_m05_anom_observed') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m05_stagnant_forge', 'observe');
            assert.equal(anomRes.ok, true, `M05 observe failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch2_m06_anom_identified') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m06_blank_echo', 'identify');
            assert.equal(anomRes.ok, true, `M06 identify failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch2_m09_anom_handled') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m09_altar_resonance', {
              strategy: 'bypass',
            });
            assert.equal(anomRes.ok, true, `M09 handle failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch2_cultivation_evid') {
            const altRes = investigateExplorationNode(state, 'node_xi_m05_alt_cultivation_archive');
            assert.equal(altRes.ok, true, `Cultivation fallback failed: ${altRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch2_life_evid') {
            const altRes = investigateExplorationNode(state, 'node_xi_m06_alt_life_stele');
            assert.equal(altRes.ok, true, `Life fallback failed: ${altRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch3_dark_erosion_evid') {
            const altRes = investigateExplorationNode(state, 'node_xi_m10_alt_dark_trench');
            assert.equal(altRes.ok, true, `Ch3 dark erosion fallback failed: ${altRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch3_m10_non_dark_anom_id') {
            const riftRes = investigateExplorationNode(state, 'node_xi_m10_anom_non_dark_rift');
            assert.equal(riftRes.ok, true, `Ch3 non-dark rift explore failed: ${riftRes.message}`);
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m10_pre_war_rift', 'identify');
            assert.equal(anomRes.ok, true, `M10 rift identify failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch3_war_remains_evid') {
            const altRes = investigateExplorationNode(state, 'node_xi_m10_alt_weapon_mound');
            assert.equal(altRes.ok, true, `Ch3 war remains fallback failed: ${altRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch3_m13_anom_handled') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m13_unclassified_silence', {
              strategy: 'bypass',
            });
            assert.equal(anomRes.ok, true, `M13 deep silence handle failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_clue_m14_multiera') {
            assert.equal(
              state.lore.plotFlags.includes('flag_xi_clue_m14_multiera'),
              true,
              'Expected flag_xi_clue_m14_multiera from node_xi_m14_multiera_ruins clue grant'
            );
          } else if (obj.targetId === 'flag_xi_ch4_m14_layered_observed') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m14_layered_echo', 'observe');
            assert.equal(anomRes.ok, true, `M14 layered echo observe failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch4_cross_region_evid') {
            const archRes = investigateExplorationNode(state, 'node_xi_m14_cross_region_archive');
            assert.equal(archRes.ok, true, `M14 cross region archive failed: ${archRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch4_m14_resonance_observed') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m14_spatial_resonance', 'observe');
            assert.equal(anomRes.ok, true, `M14 spatial resonance observe failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch4_m15_interference_handled') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m15_chronicle_interference', {
              strategy: 'study',
            });
            assert.equal(anomRes.ok, true, `M15 chronicle interference handle failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch5_m16_resonance_observed') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m16_source_resonance', 'observe');
            assert.equal(anomRes.ok, true, `M16 resonance observe failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch5_m16_gap_observed') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m16_broken_record_gap', 'observe');
            assert.equal(anomRes.ok, true, `M16 gap observe failed: ${anomRes.message}`);
          } else if (obj.targetId === 'flag_xi_ch5_m16_boundary_observed') {
            const anomRes = advanceXiAnomalyObservation(state, 'anom_xi_m16_boundary_interference', 'observe');
            assert.equal(anomRes.ok, true, `M16 boundary observe failed: ${anomRes.message}`);
          } else {
            grantPlotFlag(state, obj.targetId);
            syncQuestProgress(state);
          }
        } else if (obj.type === 'boss' || obj.type === 'kill') {
          if (obj.type === 'boss' && !state.defeatedBosses.includes(obj.targetId)) {
            state.defeatedBosses.push(obj.targetId);
          }
          notifyQuestEvent(state, {
            type: 'kill',
            monsterId: obj.targetId,
            mapId: 'xi_m16_source_echo_land',
            count: obj.required,
          });
        }
      }

      const claimRes = claimQuestReward(state, q.id);
      assert.equal(
        claimRes.ok,
        true,
        `Failed to claim ${q.id} (${q.stageCode}): ${claimRes.reason}`
      );
      assert.equal(state.quests[q.id]?.status, 'claimed');
    }

    // All 16 formal maps + XI-M17 + safe hub unlocked
    for (const mapId of VOLUME11_ALL_MAP_CHAIN) {
      assert.ok(state.unlockedMaps.includes(mapId), `Expected map ${mapId} to be unlocked after 35 quests`);
    }

    // All 16 Key Events recorded & all 5 chapters marked complete
    for (const ev of VOLUME11_KEY_EVENTS) {
      assert.ok(
        state.aboveHeavens?.xiKeyEvents?.includes(ev.id),
        `Expected key event ${ev.id} to be recorded`
      );
    }
    assert.equal(state.aboveHeavens?.xiKeyEvents?.length, 16);
    assert.deepEqual([...(state.aboveHeavens?.completedChapters ?? [])].sort((a, b) => a - b), [1, 2, 3, 4, 5]);
    assert.ok(state.lore.plotFlags.includes('flag_xi_e16_plateau_coords_manifested'));
    assert.ok(state.lore.plotFlags.includes('flag_v11_volume_completed'));

    // Observe M17 & run diagnostics
    assert.equal(observeM17Periphery(state).ok, true);
    const diag = runVolume11Diagnostics(state);
    assert.equal(
      diag.every((d) => d.passed),
      true,
      `Diagnostics failed: ${JSON.stringify(diag.filter((d) => !d.passed))}`
    );

    // Mod OFF/ON isolation checks modSaves bucket preserves xiKeyEvents & observedM17Peripheral
    toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
    assert.equal(state.aboveHeavens === undefined, true);
    const offBucket = state.modSaves?.perfect_zhetian;
    assert.equal(offBucket?.aboveHeavens?.xiKeyEvents?.length, 16);
    assert.equal(offBucket?.aboveHeavens?.observedM17Peripheral, true);

    toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
    assert.equal(state.aboveHeavens?.xiKeyEvents?.length, 16);
    assert.equal(state.aboveHeavens?.observedM17Peripheral, true);

    // WDCS1 Encrypted Save round-trip preserves everything
    const encoded = exportEncryptedSave(state, Date.now());
    assert.ok(encoded.length > 20);
    const imported = importEncryptedSave(encoded, Date.now());
    if (!imported.ok) throw new Error(imported.reason);
    const restored = imported.state;
    assert.equal(restored.aboveHeavens?.xiKeyEvents?.length, 16);
    assert.equal(restored.aboveHeavens?.observedM17Peripheral, true);
    assert.equal(restored.quests['q_v11_ch5_08_source_coordinates']?.status, 'claimed');
    assert.ok(restored.unlockedMaps.includes('xi_m16_source_echo_land'));
    assert.ok(restored.unlockedMaps.includes(XI_M17_MAP_ID));
    assert.equal(restored.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(restored.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(restored.ultimateAncientLand?.ultimateCoreDeepSealed, true);
    assert.equal(restored.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);

    // Ensure Ch5-08 targeted XI_PROJECTION_BOSS_ID
    const finalQuest = xiMainQuests[xiMainQuests.length - 1];
    assert.equal(finalQuest.id, 'q_v11_ch5_08_source_coordinates');
    assert.ok(finalQuest.objectives.some((o) => o.type === 'boss' && o.targetId === XI_PROJECTION_BOSS_ID));
  });
});
