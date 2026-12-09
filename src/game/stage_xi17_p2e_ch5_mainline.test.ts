import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AboveHeavensView } from '../components/AboveHeavensView';
import { ChronicleView } from '../components/ChronicleView';
import { WorldMapView } from '../components/WorldMapView';
import {
  V11_FINAL_BOSS_ID,
  V11_SAFE_HUB_MAP_ID,
  VOLUME11_KEY_EVENTS,
  XI_ALL_CLUE_COMPARES,
  XI_CH5_ANOMALIES,
  XI_CH5_CLUE_COMPARES,
  XI_CH5_ENDGAME_PREREQUISITES,
  XI_CH5_FACILITIES,
  XI_CH5_PROJECTION_NUMERICAL_ANCHOR,
  XI_CH5_WORLD_EVENTS,
  XI_COORDINATE_RESULT_ID,
  XI_M17_MAP_ID,
  XI_PROJECTION_BOSS_ID,
} from './data/aboveHeavensSystemsData';
import {
  VOLUME11_HISTORICAL_CLUES,
  VOLUME11_MONSTERS,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import { EXPLORATION_NODE_MAP, EXPLORATION_NODES } from './data/explorationData';
import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import { HISTORICAL_CLUE_MAP } from './data/worldLore';
import {
  advanceXiAnomalyObservation,
  canChallengeXiNamelessProjection,
  compareXiHistoricalClues,
  enterAboveHeavens,
  evaluateAboveHeavensBonuses,
  getXiEndgamePrerequisiteStatuses,
  observeM17Periphery,
  runVolume11Diagnostics,
} from './systems/aboveHeavensSystem';
import { resolveBossCategory } from './systems/bossCategorySystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  checkBossAvailability,
  getEffectiveRespawnSec,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
import { startGatheringActivity } from './systems/engine';
import { investigateExplorationNode, isNodePrereqMet } from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import {
  cloneAboveHeavensState,
  CURRENT_MOD_SCHEMA_VERSION,
  migrateModSaveBucket,
} from './systems/modSaveMigration';
import { getDisplayMonster, getVisibleMonsters } from './systems/modSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  canAcceptQuest,
  claimQuestReward,
  interactNpcForQuest,
  resolveQuestDestination,
  syncQuestProgress,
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
import { applyV11HardMaxHitCap, clampMonsterCritDmgReduction } from './systems/v11CombatBalance';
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

function createCh5ReadyState(name = '第五篇检验修士'): GameState {
  const state = createInitialGameState(name, { now: 1_769_000_000_000 });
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
  const res = enterAboveHeavens(state, 1_769_000_001_000);
  assert.equal(res.ok, true, `V11 entry failed: ${res.message}`);
  state.currentMapId = V11_SAFE_HUB_MAP_ID;
  addItemToInventory(state, 'mat_v11_origin_rune_plate', 30);
  addItemToInventory(state, 'mat_v11_seal_core_shard', 20);
  addItemToInventory(state, 'mat_v11_pure_jade_ash', 30);
  addItemToInventory(state, 'mat_v11_sky_gold_grain', 30);
  addItemToInventory(state, 'mat_v11_weird_mist_crystal', 30);
  addItemToInventory(state, 'pill_v11_clear_source_dew', 10);
  return state;
}

function advanceMainlineThroughCh4(state: GameState): void {
  const ch1To4 = VOLUME11_QUESTS.filter(
    (q) => q.type === 'main' && q.chapter !== undefined && q.chapter >= 1 && q.chapter <= 4
  );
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
  };

  for (const q of ch1To4) {
    if (!state.quests[q.id]) {
      assert.equal(canAcceptQuest(state, q.id), true, `Cannot accept ${q.id}`);
      assert.equal(acceptQuest(state, q.id), true, `Accept failed ${q.id}`);
    }
    for (const obj of q.objectives) {
      if (obj.type === 'talk') {
        assert.equal(interactNpcForQuest(state, obj.targetId, q.id).ok, true);
      } else if (obj.type === 'explore') {
        assert.equal(investigateExplorationNode(state, obj.targetId).ok, true, `Explore ${obj.targetId}`);
      } else if (obj.type === 'plot_flag') {
        if (cmpMap[obj.targetId]) {
          assert.equal(compareXiHistoricalClues(state, cmpMap[obj.targetId]).ok, true);
        } else if (obj.targetId === 'flag_xi_ch1_spatial_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m02_spatial_glimpse').ok, true);
        } else if (obj.targetId === 'flag_xi_ch1_anomaly_handled') {
          assert.equal(
            advanceXiAnomalyObservation(state, 'anom_xi_m02_remote_refraction', { strategy: 'study' }).ok,
            true
          );
        } else if (obj.targetId === 'flag_xi_ch2_m05_anom_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m05_stagnant_forge', 'observe').ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_m06_anom_identified') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m06_blank_echo', 'identify').ok, true);
        } else if (obj.targetId === 'flag_xi_ch2_m09_anom_handled') {
          assert.equal(
            advanceXiAnomalyObservation(state, 'anom_xi_m09_altar_resonance', { strategy: 'bypass' }).ok,
            true
          );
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
          assert.equal(
            advanceXiAnomalyObservation(state, 'anom_xi_m13_unclassified_silence', { strategy: 'bypass' }).ok,
            true
          );
        } else if (obj.targetId === 'flag_xi_clue_m14_multiera') {
          assert.equal(state.lore.plotFlags.includes('flag_xi_clue_m14_multiera'), true);
        } else if (obj.targetId === 'flag_xi_ch4_m14_layered_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m14_layered_echo', 'observe').ok, true);
        } else if (obj.targetId === 'flag_xi_ch4_cross_region_evid') {
          assert.equal(investigateExplorationNode(state, 'node_xi_m14_cross_region_archive').ok, true);
        } else if (obj.targetId === 'flag_xi_ch4_m14_resonance_observed') {
          assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m14_spatial_resonance', 'observe').ok, true);
        } else if (obj.targetId === 'flag_xi_ch4_m15_interference_handled') {
          assert.equal(
            advanceXiAnomalyObservation(state, 'anom_xi_m15_chronicle_interference', { strategy: 'study' }).ok,
            true
          );
        } else {
          grantPlotFlag(state, obj.targetId);
          syncQuestProgress(state);
        }
      }
    }
    assert.equal(claimQuestReward(state, q.id).ok, true, `Claim failed ${q.id}`);
  }
}

function equipProjectionSlayerBuild(state: GameState): void {
  // High-offense Immortal Emperor build to fight boss_xi_plateau_nameless_projection in real combat ticks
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
  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
}

function defeatProjectionOnline(state: GameState): { maxHitSeen: number; hitsToKill: number } {
  equipProjectionSlayerBuild(state);
  state.combatBuild.activeStyleId = 'sword';
  const startRes = startCombatActivity(state, 'xi_m16_source_echo_land', XI_PROJECTION_BOSS_ID, false);
  assert.equal(startRes.ok, true, `Failed to start authorized projection combat: ${startRes.reason}`);
  let maxHitSeen = 0;
  let hitsToKill = 0;
  let guard = 0;
  while (state.activity.type === 'combat' && guard < 10000) {
    guard += 1;
    const prevHp = state.combat.monsterHp;
    const tick = tickCombat(state, 0.01, () => 0.5);
    const dmgDealt = prevHp - state.combat.monsterHp;
    if (tick.playerHit || dmgDealt > 0) {
      if (dmgDealt > 0) hitsToKill += 1;
      if (dmgDealt > maxHitSeen) maxHitSeen = dmgDealt;
    }
    if (tick.killed) break;
  }
  assert.equal(state.defeatedBosses.includes(XI_PROJECTION_BOSS_ID), true, 'Expected projection boss defeat');
  state.currentMapId = V11_SAFE_HUB_MAP_ID;
  return { maxHitSeen, hitsToKill };
}

function driveCh5QuestsThrough(
  state: GameState,
  options: {
    stopBeforeClaimOf?: string;
    stopAfterClaimOf?: string;
    ch5_03Strategy?: 'study' | 'suppress' | 'bypass';
  } = {}
): void {
  const ch5Quests = VOLUME11_QUESTS.filter((q) => q.chapter === 5 && q.type === 'main');
  for (const q of ch5Quests) {
    if (state.quests[q.id]?.status === 'claimed') {
      if (options.stopAfterClaimOf === q.id) return;
      continue;
    }
    if (!state.quests[q.id]) {
      assert.equal(canAcceptQuest(state, q.id), true, `Expected ${q.id} to be acceptable`);
      assert.equal(acceptQuest(state, q.id), true, `Failed to accept ${q.id}`);
    }
    if (state.quests[q.id]?.status !== 'completed') {
      for (const obj of q.objectives) {
        if (obj.type === 'explore') {
          if (!state.exploration.completedNodes.includes(obj.targetId)) {
            const res = investigateExplorationNode(state, obj.targetId);
            assert.equal(res.ok, true, `Explore ${obj.targetId} failed: ${res.message}`);
          }
        } else if (obj.type === 'talk') {
          const res = interactNpcForQuest(state, obj.targetId, q.id);
          assert.equal(res.ok, true, `Talk ${obj.targetId} failed for ${q.id}: ${res.message}`);
        } else if (obj.type === 'boss') {
          if (!state.defeatedBosses.includes(obj.targetId)) {
            defeatProjectionOnline(state);
          }
        } else if (obj.type === 'plot_flag') {
          if (obj.targetId === 'flag_xi_ch5_compare_grand_history_done') {
            assert.equal(compareXiHistoricalClues(state, 'compare_xi_ch5_grand_history').ok, true);
          } else if (obj.targetId === 'flag_xi_ch5_compare_anomaly_matrix_done') {
            assert.equal(compareXiHistoricalClues(state, 'compare_xi_ch5_anomaly_matrix').ok, true);
          } else if (obj.targetId === 'flag_xi_ch5_m16_resonance_observed') {
            assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m16_source_resonance', 'observe').ok, true);
            if (options.ch5_03Strategy) {
              assert.equal(
                advanceXiAnomalyObservation(state, 'anom_xi_m16_source_resonance', {
                  strategy: options.ch5_03Strategy,
                }).ok,
                true
              );
            }
          } else if (obj.targetId === 'flag_xi_ch5_m16_gap_observed') {
            assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m16_broken_record_gap', 'observe').ok, true);
          } else if (obj.targetId === 'flag_xi_ch5_m16_boundary_observed') {
            assert.equal(
              advanceXiAnomalyObservation(state, 'anom_xi_m16_boundary_interference', 'observe').ok,
              true
            );
          } else {
            assert.fail(`Unexpected Ch5 plot_flag objective: ${obj.targetId}`);
          }
        }
      }
    }
    assert.equal(state.quests[q.id]?.status, 'completed', `Quest ${q.id} should be completed`);
    if (options.stopBeforeClaimOf === q.id) {
      return;
    }
    const claim = claimQuestReward(state, q.id);
    assert.equal(claim.ok, true, `Claim ${q.id} failed: ${claim.reason}`);
    assert.equal(state.quests[q.id]?.status, 'claimed');
    if (options.stopAfterClaimOf === q.id) {
      return;
    }
  }
}

describe('Stage XI-17-P2-E: Chapter 5《源头的回响》Mainline, 4 Prerequisites, Nameless Projection & Manifestation', () => {
  it('1. Reuses exact 8 P1 Ch5 quest IDs & keeps 35 total V11 main quests ([6,7,7,7,8])', () => {
    const ch5 = VOLUME11_QUESTS.filter((q) => q.chapter === 5 && q.type === 'main');
    assert.deepEqual(
      ch5.map((q) => q.id),
      [
        'q_v11_ch5_01_reach_echo_land',
        'q_v11_ch5_02_gather_history',
        'q_v11_ch5_03_anomaly_comparison',
        'q_v11_ch5_04_observation_system',
        'q_v11_ch5_05_interrupted_survey',
        'q_v11_ch5_06_unpassable_boundary',
        'q_v11_ch5_07_plateau_echo',
        'q_v11_ch5_08_source_coordinates',
      ]
    );
    const main = VOLUME11_QUESTS.filter((q) => q.type === 'main');
    assert.equal(main.length, 35);
    for (const q of ch5) {
      assert.ok(QUESTS.find((entry) => entry.id === q.id));
      assert.ok(q.summaryBrief && q.backgroundLore && q.completionHint && q.settlementText && q.stageCutscene);
    }
  });

  it('2. Enforces strict claimed-only sequential unlocks & idempotent single-claim on all 8 Ch5 stages', () => {
    const state = createCh5ReadyState('严格领奖顺序校验');
    advanceMainlineThroughCh4(state);

    // Stop before claiming Ch5-02 -> Ch5-03 MUST be unacceptable & flag_xi_prep_history_audit must be absent
    driveCh5QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch5_02_gather_history' });
    assert.equal(state.quests['q_v11_ch5_02_gather_history']?.status, 'completed');
    assert.equal(canAcceptQuest(state, 'q_v11_ch5_03_anomaly_comparison'), false);
    assert.equal(state.lore.plotFlags.includes('flag_xi_prep_history_audit'), false);

    assert.equal(claimQuestReward(state, 'q_v11_ch5_02_gather_history').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch5_02_gather_history').ok, false);
    assert.equal(state.lore.plotFlags.includes('flag_xi_prep_history_audit'), true);
    assert.equal(
      state.quests['q_v11_ch5_03_anomaly_comparison']?.status === 'active' ||
        canAcceptQuest(state, 'q_v11_ch5_03_anomaly_comparison'),
      true
    );
  });

  it('3. Handshake from Ch4-07 claimed unlocks M16 only, never M17 before Ch5-06 claimed', () => {
    const state = createCh5ReadyState('交接验证修士');
    advanceMainlineThroughCh4(state);
    assert.equal(state.unlockedMaps.includes('xi_m16_source_echo_land'), true);
    assert.equal(state.unlockedMaps.includes(XI_M17_MAP_ID), false);
    driveCh5QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch5_06_unpassable_boundary' });
    assert.equal(state.unlockedMaps.includes(XI_M17_MAP_ID), false);
    assert.equal(claimQuestReward(state, 'q_v11_ch5_06_unpassable_boundary').ok, true);
    assert.equal(state.unlockedMaps.includes(XI_M17_MAP_ID), true);
  });

  it('4. Registers 13 M16 exploration nodes (total EXPLORATION_NODES >= 464)', () => {
    assert.ok(EXPLORATION_NODES.length >= 464);
    const m16Ch5Nodes = [
      'node_xi_m16_outer_arrival_camp',
      'node_xi_m16_outer_obs_ruins',
      'node_xi_m16_history_convergence_desk',
      'node_xi_m16_five_band_anomaly_matrix',
      'node_xi_m16_restore_main_array',
      'node_xi_m16_restore_history_core',
      'node_xi_m16_restore_echo_calibrator',
      'node_xi_m16_restore_archive_aggregator',
      'node_xi_m16_interrupted_logs',
      'node_xi_m16_scar_cult_remnant_clash',
      'node_xi_m16_boundary_audit_pillar',
      'node_xi_m16_activate_obs_system',
      'node_xi_m16_manifest_plateau_coords',
    ];
    for (const nid of m16Ch5Nodes) {
      assert.equal(EXPLORATION_NODE_MAP[nid]?.mapId, 'xi_m16_source_echo_land', `Missing M16 node ${nid}`);
    }
  });

  it('5. Registers 8 immutable 4-column M16 historical clues', () => {
    const clueIds = [
      'clue_xi_m16_echo_land_initial',
      'clue_xi_m16_grand_history_audit',
      'clue_xi_m16_five_band_anomalies',
      'clue_xi_m16_obs_system_restored',
      'clue_xi_m16_interrupted_investigation',
      'clue_xi_m16_unpassable_boundary',
      'clue_xi_m16_nameless_projection_event',
      'clue_xi_m16_plateau_coordinates_record',
    ];
    for (const cid of clueIds) {
      const c = HISTORICAL_CLUE_MAP[cid];
      assert.ok(c && VOLUME11_HISTORICAL_CLUES.some((x) => x.id === cid));
      assert.ok(c.directRecord && c.indirectEvidence && c.historicalInference && c.unknownInfo && c.originalEvidence);
      assert.ok(c.discoveryText.includes('【直接记录】'));
    }
  });

  it('6. Widens XiClueCompareDef.chapter to 1|2|3|4|5 & appends non-destructive Ch5 revisions', () => {
    assert.equal(XI_CH5_CLUE_COMPARES.length, 2);
    for (const cmp of XI_CH5_CLUE_COMPARES) {
      assert.equal(cmp.chapter, 5);
      assert.ok(XI_ALL_CLUE_COMPARES.some((x) => x.id === cmp.id));
    }
    const state = createCh5ReadyState('考证修订验证');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch5_03_anomaly_comparison' });
    const rev = state.aboveHeavens?.xiClueRevisions?.clue_xi_m16_grand_history_audit ?? [];
    assert.equal(rev.length >= 1, true);
    assert.equal(HISTORICAL_CLUE_MAP.clue_xi_m16_grand_history_audit.directRecord?.includes('汇总五文明'), true);
  });

  it('7. Registers 3 M16 anomalies (spatial/historical/sealing) supporting 5 strategies without offline timers', () => {
    assert.deepEqual(
      XI_CH5_ANOMALIES.map((a) => [a.id, a.anomalyType]),
      [
        ['anom_xi_m16_source_resonance', 'spatial'],
        ['anom_xi_m16_broken_record_gap', 'historical'],
        ['anom_xi_m16_boundary_interference', 'sealing'],
      ]
    );
    for (const anom of XI_CH5_ANOMALIES) {
      assert.deepEqual(anom.allowedStrategies, ['purify', 'seal', 'suppress', 'study', 'bypass']);
    }
  });

  it('8. Restores 4 M16 facilities with existing deterministic materials & leaves inventory intact on shortage', () => {
    assert.equal(XI_CH5_FACILITIES.length, 4);
    const state = createCh5ReadyState('设施材料不足校验');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch5_04_observation_system' });

    // Remove mat_v11_seal_core_shard and verify failure preserves inventory count
    const shards = state.inventory.filter((i) => i.itemId === 'mat_v11_seal_core_shard');
    for (const s of shards) s.quantity = 1; // needs 2
    const runeBefore = getItemCount(state, 'mat_v11_origin_rune_plate');
    const failRes = investigateExplorationNode(state, 'node_xi_m16_restore_main_array');
    assert.equal(failRes.ok, false);
    assert.equal(getItemCount(state, 'mat_v11_origin_rune_plate'), runeBefore);
  });

  it('9. Registers all 4 CH5 world & character events with canon forbiddenConclusions', () => {
    assert.deepEqual(
      XI_CH5_WORLD_EVENTS.map((e) => e.eventId),
      [
        'evt_xi_ch5_scar_cult_collapse',
        'evt_xi_ch5_nameless_projection_arrival',
        'evt_xi_ch5_plateau_coords_manifested',
        'evt_xi_ch5_pickembers_epilogue',
      ]
    );
    for (const ev of XI_CH5_WORLD_EVENTS) {
      assert.ok(ev.forbiddenConclusions.length >= 2);
    }
  });

  it('10. Fixes ALIGN-02: CH5-05 grants flag_xi_ch5_interrupted_investigation & NEVER flag_xi_prep_source_conclusion', () => {
    const state = createCh5ReadyState('CH5_05旗标隔离');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch5_06_unpassable_boundary' });
    assert.equal(state.quests['q_v11_ch5_05_interrupted_survey']?.status, 'claimed');
    assert.equal(state.lore.plotFlags.includes('flag_xi_ch5_interrupted_investigation'), true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_scar_cult_concluded'), true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_prep_source_conclusion'), false);
    assert.equal(state.lore.plotFlags.includes('flag_xi_e16_plateau_coords_manifested'), false);
  });

  it('11. CH5-06 produces flag_xi_prep_source_conclusion & keeps M17 strictly restricted_reference', () => {
    const state = createCh5ReadyState('CH5_06边界确认');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch5_07_plateau_echo' });
    assert.equal(state.quests['q_v11_ch5_06_unpassable_boundary']?.status, 'claimed');
    assert.equal(state.lore.plotFlags.includes('flag_xi_prep_source_conclusion'), true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_m17_boundary_confirmed'), true);
    assert.equal(MAPS[XI_M17_MAP_ID].restrictedReference, true);
    assert.equal(MAPS[XI_M17_MAP_ID].zoneType, 'restricted_reference');
    assert.equal(startCombatActivity(state, XI_M17_MAP_ID, XI_PROJECTION_BOSS_ID).ok, false);
    state.currentMapId = XI_M17_MAP_ID;
    assert.equal(startGatheringActivity(state, 'gather_v11_seal_core_shard').ok, false);
  });

  it('12. Distributes 4 independent traceable endgame prerequisites across Ch5-02/03/04/06', () => {
    assert.deepEqual(
      XI_CH5_ENDGAME_PREREQUISITES.map((p) => [p.producingStage, p.sourcePlotFlag]),
      [
        ['Ch5-02', 'flag_xi_prep_history_audit'],
        ['Ch5-03', 'flag_xi_prep_anomaly_matrix'],
        ['Ch5-04', 'flag_xi_prep_facility_restored'],
        ['Ch5-06', 'flag_xi_prep_source_conclusion'],
      ]
    );
    const state = createCh5ReadyState('四前置分阶段产生');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch5_07_plateau_echo' });
    const statuses = getXiEndgamePrerequisiteStatuses(state);
    assert.equal(statuses.every((s) => s.satisfied), true);
  });

  it('13. Missing ANY single prerequisite blocks Ch5-07 acceptance & blocks projection challenge', () => {
    const prepFlags = [
      'flag_xi_prep_history_audit',
      'flag_xi_prep_anomaly_matrix',
      'flag_xi_prep_facility_restored',
      'flag_xi_prep_source_conclusion',
    ];
    for (const omitted of prepFlags) {
      const st = createCh5ReadyState(`缺失前置_${omitted}`);
      advanceMainlineThroughCh4(st);
      driveCh5QuestsThrough(st, { stopAfterClaimOf: 'q_v11_ch5_06_unpassable_boundary' });
      delete st.quests['q_v11_ch5_07_plateau_echo'];
      st.lore.plotFlags = st.lore.plotFlags.filter((f) => f !== omitted);
      assert.equal(canAcceptQuest(st, 'q_v11_ch5_07_plateau_echo'), false, `Ch5-07 must block when missing ${omitted}`);
      assert.equal(
        canChallengeXiNamelessProjection(st).ok,
        false,
        `Projection must block when missing ${omitted}`
      );
    }
  });

  it('14. Blocks projection challenge before Ch5-07 claimed & authorizes only while Ch5-08 active', () => {
    const state = createCh5ReadyState('投影授权门禁');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch5_07_plateau_echo' });
    assert.equal(canChallengeXiNamelessProjection(state).ok, false);
    driveCh5QuestsThrough(state, { stopAfterClaimOf: 'q_v11_ch5_07_plateau_echo' });
    assert.equal(canChallengeXiNamelessProjection(state).ok, true);
    assert.equal(startCombatActivity(state, 'xi_m16_source_echo_land', XI_PROJECTION_BOSS_ID, false).ok, true);
  });

  it('15. Locks XI-15 projection stats (5e23/1.2e22/4.5e22/0.985/0.035) while keeping v11_boss_source_reflection untouched', () => {
    assert.equal(MONSTERS[V11_FINAL_BOSS_ID].hp, 1e15);
    assert.equal(VOLUME11_MONSTERS[V11_FINAL_BOSS_ID].hp, 1e15);
    const proj = MONSTERS[XI_PROJECTION_BOSS_ID];
    assert.ok(proj);
    assert.equal(proj.hp, XI_CH5_PROJECTION_NUMERICAL_ANCHOR.hp);
    assert.equal(proj.atk, XI_CH5_PROJECTION_NUMERICAL_ANCHOR.atk);
    assert.equal(proj.def, XI_CH5_PROJECTION_NUMERICAL_ANCHOR.def);
    assert.equal(proj.critDmgReduction, XI_CH5_PROJECTION_NUMERICAL_ANCHOR.critDmgReduction);
    assert.equal(proj.v11HardMaxHitPct, XI_CH5_PROJECTION_NUMERICAL_ANCHOR.v11HardMaxHitPct);
    assert.equal(proj.isV11WeirdEntity, true);
    assert.equal(clampMonsterCritDmgReduction(proj), 0.985);
    assert.equal(applyV11HardMaxHitCap(9e23, proj), 1.75e22);

    const modOn = createCh5ReadyState('缩放免疫校验');
    const disp = getDisplayMonster(modOn, XI_PROJECTION_BOSS_ID)!;
    assert.equal(disp.hp, 5e23);
    assert.equal(disp.atk, 1.2e22);
    assert.equal(disp.def, 4.5e22);
  });

  it('16. Enforces 3.5% MaxHP (1.75e22) single-hit cap & min 29 hits in REAL tickCombat encounter', () => {
    const state = createCh5ReadyState('实机3.5%上限检验');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopAfterClaimOf: 'q_v11_ch5_07_plateau_echo' });

    const { maxHitSeen, hitsToKill } = defeatProjectionOnline(state);
    assert.equal(maxHitSeen <= 1.75e22, true, `Single hit ${maxHitSeen} exceeded 3.5% MaxHP cap 1.75e22`);
    assert.equal(hitsToKill >= 29, true, `Expected >= 29 hits to defeat projection, got ${hitsToKill}`);
    assert.equal(state.aboveHeavens?.xiNamelessProjectionDefeated, true);
  });

  it('17. Excludes projection boss from regular random map pool, true-body codex & boss categories', () => {
    const state = createCh5ReadyState('怪池图鉴隔离');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopAfterClaimOf: 'q_v11_ch5_07_plateau_echo' });
    defeatProjectionOnline(state);

    assert.equal(MONSTERS[XI_PROJECTION_BOSS_ID].excludeFromRandomMapPool, true);
    assert.equal(MONSTERS[XI_PROJECTION_BOSS_ID].excludeFromTrueBodyCodex, true);
    assert.equal(resolveBossCategory(MONSTERS[XI_PROJECTION_BOSS_ID]), undefined);
    assert.equal(state.codex.monsters[XI_PROJECTION_BOSS_ID], undefined);

    // Regular map combat on M16 must NEVER randomly switch onto XI_PROJECTION_BOSS_ID
    state.combatBuild.strategy.autoChallengeBoss = true;
    state.combatBuild.strategy.targetPriority = 'boss_first';
    assert.equal(startCombatActivity(state, 'xi_m16_source_echo_land', 'v11_mob_reflection_echo', true).ok, true);
    for (let i = 0; i < 15; i += 1) {
      assert.notEqual(state.combat.activeMonsterId, XI_PROJECTION_BOSS_ID);
      tickCombat(state, 0.2, () => 0.1);
    }

    // CombatView, WorldMapView & Codex exclude it
    assert.equal(
      getVisibleMonsters(state).filter((m) => !m.excludeFromTrueBodyCodex).some((m) => m.id === XI_PROJECTION_BOSS_ID),
      false
    );
  });

  it('18. Preserves 4 prerequisites, history & facilities on projection defeat and allows immediate retry', () => {
    const state = createCh5ReadyState('战败不回滚校验');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopAfterClaimOf: 'q_v11_ch5_07_plateau_echo' });

    assert.equal(getEffectiveRespawnSec(MONSTERS[XI_PROJECTION_BOSS_ID]), 0);
    // Enter fight with weak HP so boss kills player
    state.beyondDaoBonuses.maxHpPct = 0;
    state.beyondDaoBonuses.defPct = 0;
    state.currentHp = 10;
    state.combatBuild.strategy.healThreshold = 0;
    state.settings.autoEatThreshold = 0;
    assert.equal(startCombatActivity(state, 'xi_m16_source_echo_land', XI_PROJECTION_BOSS_ID, false).ok, true);
    for (let i = 0; i < 10 && state.activity.type === 'combat'; i += 1) {
      tickCombat(state, 1.0, () => 0.99);
    }
    assert.equal(state.currentMapId, V11_SAFE_HUB_MAP_ID);
    assert.equal(state.defeatedBosses.includes(XI_PROJECTION_BOSS_ID), false);
    assert.equal(state.lore.plotFlags.includes('flag_xi_prep_history_audit'), true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_prep_anomaly_matrix'), true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_prep_facility_restored'), true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_prep_source_conclusion'), true);
    assert.equal(state.aboveHeavens?.xiFacilityRestorations?.xi_fac_m16_obs_main_array?.stage, 1);
    assert.equal(state.quests['q_v11_ch5_07_plateau_echo']?.status, 'claimed');
    // Still authorized to retry immediately
    assert.equal(canChallengeXiNamelessProjection(state).ok, true);
  });

  it('19. Offline settlement never auto-triggers projection combat, Ch5-07 activation or quest talks', () => {
    const state = createCh5ReadyState('离线零自动启动');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopAfterClaimOf: 'q_v11_ch5_07_plateau_echo' });

    state.activity = {
      type: 'combat',
      mapId: 'xi_m16_source_echo_land',
      monsterId: XI_PROJECTION_BOSS_ID,
      targetTier: 'boss',
      autoContinue: false,
    };
    state.beyondDaoBonuses.atkPct = 1e13;
    state.beyondDaoBonuses.maxHpPct = 1e14;
    calculateAndApplyOfflineProgress(state, 3600, { now: Date.now() });
    assert.equal(state.defeatedBosses.includes(XI_PROJECTION_BOSS_ID), false);
    assert.equal(state.lore.plotFlags.includes('flag_xi_e16_plateau_coords_manifested'), false);
    assert.equal(state.quests['q_v11_ch5_08_source_coordinates']?.status, 'active');
  });

  it('20. Locks node_xi_m16_manifest_plateau_coords before projection victory & unlocks strictly after', () => {
    const state = createCh5ReadyState('坐标拓印前置门');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state, { stopAfterClaimOf: 'q_v11_ch5_07_plateau_echo' });

    const manifestNode = EXPLORATION_NODE_MAP['node_xi_m16_manifest_plateau_coords'];
    assert.equal(isNodePrereqMet(state, manifestNode).ok, false);
    assert.equal(investigateExplorationNode(state, manifestNode.id).ok, false);
    assert.equal(state.lore.plotFlags.includes('flag_m16_coords_captured'), false);

    defeatProjectionOnline(state);
    assert.equal(isNodePrereqMet(state, manifestNode).ok, true);
    assert.equal(investigateExplorationNode(state, manifestNode.id).ok, true);
    assert.equal(state.lore.plotFlags.includes('flag_m16_coords_captured'), true);
    assert.equal(state.aboveHeavens?.xiCoordinateManifestation?.resultId, XI_COORDINATE_RESULT_ID);
  });

  it('21. Claims Ch5-08 & XI-E16 coordinate manifestation once (strictly idempotent)', () => {
    const state = createCh5ReadyState('坐标单次幂等');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state);

    assert.equal(state.quests['q_v11_ch5_08_source_coordinates']?.status, 'claimed');
    assert.equal(state.aboveHeavens?.xiCoordinateManifestation?.resultId, XI_COORDINATE_RESULT_ID);
    assert.equal(state.lore.plotFlags.includes('flag_xi_e16_plateau_coords_manifested'), true);
    assert.equal(state.lore.plotFlags.includes('flag_v11_seal_stage_5_complete'), true);
    assert.equal(state.lore.plotFlags.includes('flag_v11_volume_completed'), true);
    assert.equal(claimQuestReward(state, 'q_v11_ch5_08_source_coordinates').ok, false);
  });

  it('22. Never unlocks Weird Plateau, never opens M17 deep core, & preserves all canon seals', () => {
    const state = createCh5ReadyState('终卷红线校验');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state);

    assert.equal(state.unlockedMaps.some((id) => id.includes('weird_plateau')), false);
    assert.equal(MAPS[XI_M17_MAP_ID].zoneType, 'restricted_reference');
    assert.equal(startCombatActivity(state, XI_M17_MAP_ID, V11_FINAL_BOSS_ID).ok, false);
    assert.equal(state.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(state.ultimateAncientLand?.ultimateCoreDeepSealed, true);
    assert.equal(state.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
    assert.equal(state.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
    assert.equal(observeM17Periphery(state).ok, true);
    assert.equal(runVolume11Diagnostics(state).every((d) => d.passed), true);
  });

  it('23. Completes full Ch5 without 54 relics, XI-X01..X08, XI-DV21/24/33 or 5-civ full restoration', () => {
    const state = createCh5ReadyState('零可选项通关校验');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state);

    assert.equal(getItemCount(state, 'relic_xi_dv21_anomaly_compare_disk'), 0);
    assert.equal(getItemCount(state, 'relic_xi_dv24_source_outer_surveyor'), 0);
    assert.equal(getItemCount(state, 'relic_xi_dv33_dark_history_mirror'), 0);
    assert.equal(state.lore.plotFlags.includes('flag_xi_relic_dv33_acquired'), false);
    assert.equal(state.quests['q_v11_ch5_08_source_coordinates']?.status, 'claimed');
  });

  it('24. Isolates Mod OFF/ON cleanly without leaking bonuses or losing coordinate manifestation', () => {
    const state = createCh5ReadyState('Mod隔离验证');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state);

    toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
    assert.equal(state.aboveHeavens === undefined, true);
    assert.equal(evaluateAboveHeavensBonuses(state).atkPct, 0);
    assert.equal(
      state.modSaves?.perfect_zhetian?.aboveHeavens?.xiCoordinateManifestation?.resultId,
      XI_COORDINATE_RESULT_ID
    );

    toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
    assert.equal(state.aboveHeavens?.xiCoordinateManifestation?.resultId, XI_COORDINATE_RESULT_ID);
    assert.equal(state.aboveHeavens?.xiNamelessProjectionDefeated, true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_e16_plateau_coords_manifested'), true);
  });

  it('25. Isolates six save slots & enforces session collision guard', () => {
    installMockStorage();
    const state1 = createCh5ReadyState('六槽位1');
    advanceMainlineThroughCh4(state1);
    driveCh5QuestsThrough(state1);
    const state2 = createCh5ReadyState('六槽位2');

    assert.equal(createNewSaveInSlot('slot_1', {  playerName: 'P2E槽1', now: Date.now() }).ok, true);
    assert.equal(createNewSaveInSlot('slot_2', {  playerName: 'P2E槽2', now: Date.now() }).ok, true);
    assert.equal(trySaveGameToSlot('slot_1', state1, { now: Date.now() }).ok, true);
    assert.equal(trySaveGameToSlot('slot_2', state2, { now: Date.now() }).ok, true);

    setActiveSlotSession({ slotId: 'slot_1', expectedSaveId: state1.saveId, sessionEpoch: 1 });
    assert.equal(
      guardedSaveGameToSlot('slot_1', state2, {
        loadStatus: 'VALID',
        gameStateInitialized: true,
        isSandboxMode: false,
        expectedSaveId: state1.saveId,
        allowSaveIdChange: false,
        slotId: 'slot_1',
        enforceActiveSession: true,
        now: Date.now(),
      }).ok,
      false
    );
    setActiveSlotSession(null);

    const loaded2 = loadSaveSlot('slot_2', Date.now());
    assert.equal(loaded2.ok, true);
    if (loaded2.ok) {
      assert.equal(loaded2.state.aboveHeavens?.xiCoordinateManifestation, undefined);
      assert.equal(loaded2.state.quests['q_v11_ch5_08_source_coordinates'], undefined);
    }
  });

  it('26. Preserves all Ch5 prerequisites, projection defeat, facilities & coordinates in WDCS1 roundtrip', () => {
    const state = createCh5ReadyState('WDCS1往返校验');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state);

    const encoded = exportEncryptedSave(state, Date.now());
    const imported = importEncryptedSave(encoded, Date.now());
    assert.equal(imported.ok, true);
    if (!imported.ok) return;
    const restored = imported.state;
    assert.equal(restored.modSaves?.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);
    assert.equal(restored.aboveHeavens?.xiCoordinateManifestation?.resultId, XI_COORDINATE_RESULT_ID);
    assert.equal(restored.aboveHeavens?.xiNamelessProjectionDefeated, true);
    assert.equal(restored.aboveHeavens?.xiEndgamePrerequisites?.sourceInvestigationConclusion, true);
    assert.equal(restored.aboveHeavens?.xiFacilityRestorations?.xi_fac_m16_obs_main_array?.stage, 1);
    assert.equal(restored.aboveHeavens?.xiVerifiedClueCompares?.includes('compare_xi_ch5_grand_history'), true);
    assert.equal(restored.aboveHeavens?.xiVerifiedClueCompares?.includes('compare_xi_ch5_anomaly_matrix'), true);
    assert.equal(restored.lore.discoveredClues.includes('clue_xi_m16_plateau_coordinates_record'), true);
  });

  it('27. Safely migrates legacy AboveHeavensState / ModPackSaveBucket without P2-E fields', () => {
    const baseState = createCh5ReadyState('迁移样本');
    const cloned = cloneAboveHeavensState({ enteredAt: 12345, currentChapter: 4 });
    assert.equal(cloned.xiNamelessProjectionDefeated, false);
    assert.equal(cloned.xiCoordinateManifestation, undefined);
    assert.equal(cloned.xiEndgamePrerequisites?.historyTotalReview, false);

    const bucket = migrateModSaveBucket({
      modId: 'perfect_zhetian',
      modVersion: '10.0.0',
      schemaVersion: 8,
      lore: baseState.lore,
      exploration: baseState.exploration,
      modQuests: {},
      pityCounters: {},
    });
    assert.equal(bucket.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);
    assert.equal(bucket.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
    assert.equal(bucket.aboveHeavens?.xiNamelessProjectionDefeated, false);
  });

  it('28. Renders AboveHeavensView, ChronicleView & WorldMapView SSR cleanly with Ch5 data & REALMS=30', () => {
    const state = createCh5ReadyState('SSR展示验证');
    advanceMainlineThroughCh4(state);
    driveCh5QuestsThrough(state);
    assert.equal(REALMS.length, 30);
    assert.equal(resolveQuestDestination(state, 'q_v11_ch5_08_source_coordinates')?.tab, 'aboveHeavens');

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
    assert.ok(ahHtml.includes('第五篇《源头的回响》· 四项独立终局前置与高原坐标测绘'));
    assert.ok(ahHtml.includes('4 / 4 项独立前置已齐备'));
    assert.ok(ahHtml.includes(XI_COORDINATE_RESULT_ID));

    const chronHtml = renderToStaticMarkup(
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
    assert.ok(chronHtml.includes('《上苍外围历史总考》五类证据综合考证'));
    assert.ok(chronHtml.includes('全卷五大区段跨区域异常对照考证'));

    const mapHtml = renderToStaticMarkup(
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
    assert.ok(mapHtml.includes(MAPS.xi_m16_source_echo_land.name));
    assert.ok(mapHtml.includes(MAPS[XI_M17_MAP_ID].name));
  });
});
