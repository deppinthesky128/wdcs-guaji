import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AboveHeavensView } from '../components/AboveHeavensView';
import { ChronicleView } from '../components/ChronicleView';
import { WorldMapView } from '../components/WorldMapView';
import {
  V11_SAFE_HUB_MAP_ID,
  XI_ALL_CLUE_COMPARES,
  XI_CH4_ANOMALIES,
  XI_CH4_CLUE_COMPARES,
  XI_CH4_FACILITIES,
  XI_CH4_HISTORICAL_EVENTS,
} from './data/aboveHeavensSystemsData';
import {
  VOLUME11_HISTORICAL_CLUES,
  VOLUME11_ITEMS,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import { EXPLORATION_NODE_MAP, EXPLORATION_NODES } from './data/explorationData';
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
  canAcceptQuest,
  claimQuestReward,
  getNpcQuestTalkActions,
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

function createCh4ReadyState(name = '第四篇检验修士'): GameState {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 27;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.codex.monsters['v11_mob_mist_puppet'] = 10;
  grantPlotFlag(state, 'flag_v11_above_heavens_coords');
  syncUnlockedMaps(state);
  ensureSeaOfRealmsState(state).aboveHeavensSealed = true;
  const ual = ensureUltimateAncientLandState(state);
  ual.aboveHeavensSealed = true;
  ual.ultimateCoreDeepSealed = true;
  const entry = enterAboveHeavens(state);
  assert.equal(entry.ok, true, `Failed to enter Above Heavens: ${entry.message}`);
  state.currentMapId = V11_SAFE_HUB_MAP_ID;
  return state;
}

function advanceMainlineThroughCh3(state: GameState): void {
  const ch1To3 = VOLUME11_QUESTS.filter(
    (q) => q.type === 'main' && (q.chapter === 1 || q.chapter === 2 || q.chapter === 3)
  );
  const cmpMap: Record<
    string,
    | 'compare_clues_m01_m02'
    | 'xi_ch1_beneath_embers_synthesis'
    | 'xi_ch2_compare_stele_civs'
    | 'xi_ch2_compare_lost_contact'
    | 'xi_ch2_compare_pre_war_traces'
    | 'xi_ch3_compare_history_confusion'
    | 'xi_ch3_compare_farther_shore'
  > = {
    flag_xi_ch1_02_compare_done: 'compare_clues_m01_m02',
    flag_xi_ch1_beneath_embers_synthesis: 'xi_ch1_beneath_embers_synthesis',
    flag_xi_ch2_stele_compare_done: 'xi_ch2_compare_stele_civs',
    flag_xi_ch2_lost_contact_compare: 'xi_ch2_compare_lost_contact',
    flag_xi_ch2_pre_war_traces: 'xi_ch2_compare_pre_war_traces',
    flag_xi_ch2_pre_war_synthesis: 'xi_ch2_compare_pre_war_traces',
    flag_xi_ch3_compare_confusion_done: 'xi_ch3_compare_history_confusion',
    flag_xi_ch3_final_synthesis_done: 'xi_ch3_compare_farther_shore',
  };

  for (const q of ch1To3) {
    if (!state.quests[q.id]) {
      assert.equal(acceptQuest(state, q.id), true, `Failed to accept ${q.id}`);
    }
    for (const obj of q.objectives) {
      if (obj.type === 'talk') {
        const res = interactNpcForQuest(state, obj.targetId, q.id);
        assert.equal(res.ok, true, `Talk failed for ${q.id}: ${res.message}`);
      } else if (obj.type === 'explore') {
        const res = investigateExplorationNode(state, obj.targetId);
        assert.equal(res.ok, true, `Explore failed for ${q.id}/${obj.targetId}: ${res.message}`);
      } else if (obj.type === 'plot_flag') {
        if (cmpMap[obj.targetId]) {
          const c = compareCh1HistoricalClues(state, cmpMap[obj.targetId]);
          assert.equal(c.ok, true, `Compare ${cmpMap[obj.targetId]} failed: ${c.message}`);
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
        } else {
          grantPlotFlag(state, obj.targetId);
          syncQuestProgress(state);
        }
      }
    }
    const claim = claimQuestReward(state, q.id);
    assert.equal(claim.ok, true, `Failed to claim ${q.id}: ${claim.reason}`);
  }
}

function driveCh4QuestsThrough(
  state: GameState,
  options: {
    useMirrorRidgeAlt?: boolean;
    ch4_06Strategy?: 'purify' | 'seal' | 'suppress' | 'study' | 'bypass';
    stopBeforeClaimOf?: string;
  } = {}
): void {
  const ch4Quests = VOLUME11_QUESTS.filter((q) => q.chapter === 4 && q.type === 'main');
  for (const q of ch4Quests) {
    if (state.quests[q.id]?.status === 'claimed') continue;
    if (!state.quests[q.id]) {
      assert.equal(canAcceptQuest(state, q.id), true, `Must be able to accept ${q.id}`);
      assert.equal(acceptQuest(state, q.id), true, `Failed to accept ${q.id}`);
    } else {
      assert.equal(state.quests[q.id].status, 'active', `Auto-offered quest ${q.id} should be active`);
    }

    for (const obj of q.objectives) {
      if (obj.type === 'explore') {
        const res = investigateExplorationNode(state, obj.targetId);
        assert.equal(res.ok, true, `Ch4 explore failed ${q.id}/${obj.targetId}: ${res.message}`);
      } else if (obj.type === 'talk') {
        const res = interactNpcForQuest(state, obj.targetId, q.id);
        assert.equal(res.ok, true, `Ch4 talk failed ${q.id}/${obj.targetId}: ${res.message}`);
      } else if (obj.type === 'plot_flag') {
        if (obj.targetId === 'flag_xi_clue_m14_multiera') {
          assert.equal(state.lore.plotFlags.includes('flag_xi_clue_m14_multiera'), true);
        } else if (obj.targetId === 'flag_xi_ch4_m14_layered_observed') {
          const res = advanceXiAnomalyObservation(state, 'anom_xi_m14_layered_echo', 'observe');
          assert.equal(res.ok, true, `Layered echo observe failed: ${res.message}`);
        } else if (obj.targetId === 'flag_xi_ch4_cross_region_evid') {
          const nodeId = options.useMirrorRidgeAlt
            ? 'node_xi_m14_anomaly_mirror_ridge'
            : 'node_xi_m14_cross_region_archive';
          const res = investigateExplorationNode(state, nodeId);
          assert.equal(res.ok, true, `Cross region node ${nodeId} failed: ${res.message}`);
        } else if (obj.targetId === 'flag_xi_ch4_m14_resonance_observed') {
          const res = advanceXiAnomalyObservation(state, 'anom_xi_m14_spatial_resonance', 'observe');
          assert.equal(res.ok, true, `Spatial resonance observe failed: ${res.message}`);
        } else if (obj.targetId === 'flag_xi_ch4_compare_cross_region_done') {
          const res = compareXiHistoricalClues(state, 'compare_xi_ch4_cross_region_echo');
          assert.equal(res.ok, true, `Compare cross region failed: ${res.message}`);
        } else if (obj.targetId === 'flag_xi_ch4_m15_interference_handled') {
          const strategy = options.ch4_06Strategy ?? 'study';
          const res = advanceXiAnomalyObservation(state, 'anom_xi_m15_chronicle_interference', {
            strategy,
          });
          assert.equal(res.ok, true, `Chronicle interference (${strategy}) failed: ${res.message}`);
        } else if (obj.targetId === 'flag_xi_ch4_compare_synthesis_done') {
          const res = compareXiHistoricalClues(state, 'compare_xi_ch4_beyond_synthesis');
          assert.equal(res.ok, true, `Compare synthesis failed: ${res.message}`);
        } else {
          assert.fail(`Unexpected Ch4 plot_flag objective: ${obj.targetId}`);
        }
      }
    }

    assert.equal(state.quests[q.id]?.status, 'completed', `Quest ${q.id} should be completed`);
    if (options.stopBeforeClaimOf === q.id) {
      return;
    }

    const claim = claimQuestReward(state, q.id);
    assert.equal(claim.ok, true, `Failed to claim ${q.id}: ${claim.reason}`);
    assert.equal(state.quests[q.id]?.status, 'claimed');
  }
}

describe('Stage XI-17-P2-D: Chapter 4《彼岸的痕迹》Mainline, Evidence Chain, XI-X05 & Canon Isolation', () => {
  it('1. Registers exact P1 Ch4 quest IDs, 10 4-layer clues, 4 anomalies, 3 facilities, 2 compares, 5 historical events & preserves XI-TR09 in M13', () => {
    const ch4Quests = VOLUME11_QUESTS.filter((q) => q.chapter === 4 && q.type === 'main');
    assert.deepEqual(
      ch4Quests.map((q) => q.id),
      [
        'q_v11_ch4_01_cross_valley',
        'q_v11_ch4_02_beyond_relics',
        'q_v11_ch4_03_similar_echoes',
        'q_v11_ch4_04_endless_ferry',
        'q_v11_ch4_05_divided_history',
        'q_v11_ch4_06_beyond_observation',
        'q_v11_ch4_07_source_echo',
      ]
    );
    for (const q of ch4Quests) {
      assert.ok(QUESTS.find((x) => x.id === q.id), `Quest ${q.id} missing from global QUESTS registry`);
      assert.ok(q.summaryBrief && q.summaryBrief.length > 0);
      assert.ok(q.backgroundLore && q.backgroundLore.length > 0);
      assert.ok(q.completionHint && q.completionHint.length > 0);
      assert.ok(q.settlementText && q.settlementText.length > 0);
      assert.ok(q.stageCutscene && q.stageCutscene.length > 0);
      assert.ok(q.stageDialogues && q.stageDialogues.length > 0);
    }

    assert.ok(EXPLORATION_NODES.length >= 464);
    const ch4Clues = VOLUME11_HISTORICAL_CLUES.filter((c) =>
      c.mapId === 'xi_m14_beyond_shore_wilds' || c.mapId === 'xi_m15_endless_ferry'
    );
    assert.ok(ch4Clues.length >= 10);
    for (const c of ch4Clues) {
      assert.ok(HISTORICAL_CLUE_MAP[c.id], `Clue ${c.id} missing in HISTORICAL_CLUE_MAP`);
      assert.ok(c.directRecord && c.directRecord.length > 0, `Missing directRecord on ${c.id}`);
      assert.ok(c.indirectEvidence && c.indirectEvidence.length > 0, `Missing indirectEvidence on ${c.id}`);
      assert.ok(c.historicalInference && c.historicalInference.length > 0, `Missing historicalInference on ${c.id}`);
      assert.ok(c.unknownInfo && c.unknownInfo.length > 0, `Missing unknownInfo on ${c.id}`);
      assert.ok(c.originalEvidence && c.originalEvidence.length > 0, `Missing originalEvidence on ${c.id}`);
    }

    assert.deepEqual(
      XI_CH4_ANOMALIES.map((a) => [a.id, a.anomalyType]),
      [
        ['anom_xi_m14_layered_echo', 'historical'],
        ['anom_xi_m14_spatial_resonance', 'spatial'],
        ['anom_xi_m15_ferry_drift', 'environment'],
        ['anom_xi_m15_chronicle_interference', 'causal'],
      ]
    );
    for (const a of XI_CH4_ANOMALIES) {
      assert.deepEqual(a.allowedStrategies, ['purify', 'seal', 'suppress', 'study', 'bypass']);
    }

    assert.equal(XI_CH4_FACILITIES.length, 3);
    assert.equal(XI_CH4_CLUE_COMPARES.length, 2);
    assert.equal(XI_CH4_HISTORICAL_EVENTS.length, 5);
    assert.ok(XI_ALL_CLUE_COMPARES.some((c) => c.id === 'compare_xi_ch4_cross_region_echo'));
    assert.ok(XI_ALL_CLUE_COMPARES.some((c) => c.id === 'compare_xi_ch4_beyond_synthesis'));

    // XI-TR09 stays exclusively in M13 (and zero Ch4 drops)
    const m13EchoNode = EXPLORATION_NODE_MAP['node_xi_m13_tr09_echo_stone'];
    assert.ok(m13EchoNode?.rewards.items?.some((it) => it.itemId === 'relic_xi_tr09_silence_echo_stone'));
    const ch4Nodes = EXPLORATION_NODES.filter(
      (n) => n.mapId === 'xi_m14_beyond_shore_wilds' || n.mapId === 'xi_m15_endless_ferry'
    );
    assert.ok(ch4Nodes.filter((n) => !n.repeatable).length >= 19);
    for (const n of ch4Nodes) {
      for (const it of n.rewards.items ?? []) {
        assert.notEqual(it.itemId, 'relic_xi_tr09_silence_echo_stone');
        assert.notEqual(it.itemId, 'relic_xi_dv33_dark_history_mirror');
      }
    }
    assert.ok(VOLUME11_ITEMS.relic_xi_dv21_anomaly_compare_disk);
    assert.ok(VOLUME11_ITEMS.relic_xi_dv33_dark_history_mirror);
  });

  it('2. Enforces strict claimed-only map unlocks (Ch3-07->M14, Ch4-03->M15, Ch4-07->M16) and never opens M17 or Ch5', () => {
    const state = createCh4ReadyState('锁门验证修士');
    advanceMainlineThroughCh3(state);
    // Right after Ch3-07 claimed: M14 unlocked, M15/M16/M17 locked, Ch4-01 active/acceptable
    assert.equal(state.unlockedMaps.includes('xi_m14_beyond_shore_wilds'), true);
    assert.equal(state.unlockedMaps.includes('xi_m15_endless_ferry'), false);
    assert.equal(state.unlockedMaps.includes('xi_m16_source_echo_land'), false);
    assert.equal(state.unlockedMaps.includes('xi_m17_abyssal_periphery'), false);
    assert.equal(
      state.quests['q_v11_ch4_01_cross_valley']?.status === 'active' ||
        canAcceptQuest(state, 'q_v11_ch4_01_cross_valley'),
      true
    );

    // Pause before claiming Ch4-03: M15 MUST remain locked
    driveCh4QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch4_03_similar_echoes' });
    assert.equal(state.quests['q_v11_ch4_03_similar_echoes']?.status, 'completed');
    assert.equal(state.unlockedMaps.includes('xi_m15_endless_ferry'), false);
    assert.equal(canAcceptQuest(state, 'q_v11_ch4_04_endless_ferry'), false);
    assert.equal(state.quests['q_v11_ch4_04_endless_ferry'], undefined);

    assert.equal(claimQuestReward(state, 'q_v11_ch4_03_similar_echoes').ok, true);
    assert.equal(state.unlockedMaps.includes('xi_m15_endless_ferry'), true);
    const readQuestStatus = (s: GameState, qid: string) => s.quests[qid]?.status;
    assert.equal(
      readQuestStatus(state, 'q_v11_ch4_04_endless_ferry') === 'active' ||
        canAcceptQuest(state, 'q_v11_ch4_04_endless_ferry'),
      true
    );
    assert.equal(state.unlockedMaps.includes('xi_m16_source_echo_land'), false);

    // Pause before claiming Ch4-07: M16 MUST remain locked
    driveCh4QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch4_07_source_echo' });
    assert.equal(state.quests['q_v11_ch4_07_source_echo']?.status, 'completed');
    assert.equal(state.unlockedMaps.includes('xi_m16_source_echo_land'), false);

    assert.equal(claimQuestReward(state, 'q_v11_ch4_07_source_echo').ok, true);
    assert.equal(state.unlockedMaps.includes('xi_m16_source_echo_land'), true);
    assert.equal(state.unlockedMaps.includes('xi_m17_abyssal_periphery'), false);
    assert.equal(state.lore.plotFlags.includes('flag_xi_ch4_complete'), true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_e16_plateau_coords_manifested'), false);
    assert.equal(state.lore.plotFlags.includes('flag_v11_volume_completed'), false);
    assert.notEqual(state.quests['q_v11_ch5_01_reach_echo_land']?.status, 'completed');
    assert.notEqual(state.quests['q_v11_ch5_01_reach_echo_land']?.status, 'claimed');
    assert.deepEqual([...(state.aboveHeavens?.completedChapters ?? [])].sort((a, b) => a - b), [1, 2, 3, 4]);
    assert.deepEqual(
      state.aboveHeavens?.xiKeyEvents?.filter((id) => ['XI-E10', 'XI-E11', 'XI-E12'].includes(id)),
      ['XI-E10', 'XI-E11', 'XI-E12']
    );
  });

  it('3. Clears Ch4-01..07 cleanly without XI-X05, M15 ambush, or optional relics, and supports M14 mirror ridge alt branch + non-purify strategy', () => {
    const state = createCh4ReadyState('等价旁路验证修士');
    advanceMainlineThroughCh3(state);

    // Run Ch4 via alternative node_xi_m14_anomaly_mirror_ridge and bypass strategy
    driveCh4QuestsThrough(state, {
      useMirrorRidgeAlt: true,
      ch4_06Strategy: 'bypass',
    });

    assert.equal(state.quests['q_v11_ch4_07_source_echo']?.status, 'claimed');
    assert.equal(state.unlockedMaps.includes('xi_m16_source_echo_land'), true);
    assert.equal(state.aboveHeavens?.xiAnomalyRecords?.anom_xi_m15_chronicle_interference?.handlingStrategy, 'bypass');
    assert.equal(state.aboveHeavens?.xiAnomalyRecords?.anom_xi_m14_spatial_resonance?.routeMode, 'm14_mirror_ridge');

    // Without completing XI-X05 or optional relics, XI-DV21 and XI-DV33 are strictly 0
    assert.equal(getItemCount(state, 'relic_xi_dv21_anomaly_compare_disk'), 0);
    assert.equal(getItemCount(state, 'relic_xi_dv33_dark_history_mirror'), 0);
    assert.equal(state.lore.plotFlags.includes('flag_xi_x05_completed'), false);
    assert.equal(state.lore.plotFlags.includes('flag_xi_relic_dv33_acquired'), false);

    // Verify historical event flags for Three Emperors & Pollen Empress were earned naturally
    for (const ev of XI_CH4_HISTORICAL_EVENTS) {
      assert.ok(
        state.lore.plotFlags.includes(ev.requiredPlotFlag),
        `Expected event flag ${ev.requiredPlotFlag} for ${ev.eventId}`
      );
    }

    // Verify clue original evidence untouched + additive revisions recorded
    const crossClueDef = HISTORICAL_CLUE_MAP['clue_xi_m14_cross_region_anomalies'];
    assert.ok(
      crossClueDef.originalEvidence &&
        crossClueDef.directRecord &&
        crossClueDef.discoveryText.includes('【直接记录】')
    );
    const revs = state.aboveHeavens?.xiClueRevisions?.['clue_xi_m14_cross_region_anomalies'] ?? [];
    assert.ok(revs.length >= 2, 'Expected both mirror ridge revision & Ch4-03 compare revision');
    assert.ok(revs.some((r) => r.stageCode === 'Ch4-03·映照石脊'));
    assert.ok(revs.some((r) => r.stageCode === 'Ch4-03'));

    const synthRevs = state.aboveHeavens?.xiClueRevisions?.['clue_xi_m15_beyond_obs_synthesis'] ?? [];
    assert.ok(synthRevs.some((r) => r.stageCode === 'Ch4-06'));

    // Verify facility restorations strictly limited (Stage 1/1)
    assert.equal(state.aboveHeavens?.xiFacilityRestorations?.xi_fac_m14_triple_obs_array?.stage, 1);
    assert.equal(state.aboveHeavens?.xiFacilityRestorations?.xi_fac_m15_ferry_archive_dock?.stage, 1);
    assert.equal(state.aboveHeavens?.xiFacilityRestorations?.xi_fac_m15_ferry_relay_spire?.stage, 1);

    // Verify destination resolver returns valid exploration destination
    assert.equal(resolveQuestDestination(state, 'q_v11_ch4_07_source_echo')?.tab, 'exploration');
  });

  it('4. Enforces XI-X05 all-4-station exclusive XI-DV21 grant, 60% milestones XI-DV14/DV15, optional relics & zero XI-DV33/DV23..30 triggers', () => {
    const state = createCh4ReadyState('跨图链检定修士');
    advanceMainlineThroughCh3(state);
    driveCh4QuestsThrough(state);

    // 1/4: Clearing optional M14/M15 relics + M14 X05 station -> X05 must NOT trigger
    assert.equal(investigateExplorationNode(state, 'node_xi_m14_ac06_obs_mirror').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m14_tr10_obs_wheel').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m15_tr11_ferry_talisman').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m15_scar_cult_ambush_cache').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_m14_x05_unclassified_match').ok, true);

    assert.equal(getItemCount(state, 'relic_xi_dv21_anomaly_compare_disk'), 0, '1/4 incomplete X05 must not grant DV21');
    assert.equal(state.lore.plotFlags.includes('flag_xi_x05_completed'), false);
    assert.equal(state.lore.discoveredClues.includes('clue_xi_m14_x05_unclassified_final'), false);

    // 2/4 (M12) & 3/4 (M06) -> STILL incomplete -> must not grant DV21!
    assert.equal(investigateExplorationNode(state, 'node_xi_m12_anom_war_remnant').ok, true);
    assert.equal(getItemCount(state, 'relic_xi_dv21_anomaly_compare_disk'), 0, '2/4 incomplete X05 must not grant DV21');
    assert.equal(investigateExplorationNode(state, 'node_xi_m06_anom_blank_echo').ok, true);
    assert.equal(getItemCount(state, 'relic_xi_dv21_anomaly_compare_disk'), 0, '3/4 incomplete X05 must not grant DV21');

    // Complete final 4th station (M13) -> all 4 stations done -> unique grant of DV21 & final clue!
    assert.equal(investigateExplorationNode(state, 'node_xi_m13_anom_deep_silence').ok, true);
    assert.equal(getItemCount(state, 'relic_xi_dv21_anomaly_compare_disk'), 1);
    assert.equal(state.lore.plotFlags.includes('flag_xi_x05_completed'), true);
    assert.equal(state.lore.discoveredClues.includes('clue_xi_m14_x05_unclassified_final'), true);

    // Completing another M14 node or anomaly observation never duplicates XI-DV21
    assert.equal(investigateExplorationNode(state, 'node_xi_m14_anomaly_mirror_ridge').ok, true);
    assert.equal(advanceXiAnomalyObservation(state, 'anom_xi_m14_spatial_resonance', 'identify').ok, true);
    assert.equal(getItemCount(state, 'relic_xi_dv21_anomaly_compare_disk'), 1);

    // Optional Ch4 relics + 60% milestones uniquely awarded
    assert.equal(getItemCount(state, 'relic_xi_ac06_beyond_obs_mirror'), 1);
    assert.equal(getItemCount(state, 'relic_xi_tr10_beyond_obs_wheel'), 1);
    assert.equal(getItemCount(state, 'relic_xi_tr11_endless_ferry_talisman'), 1);
    assert.equal(getItemCount(state, 'relic_xi_dv14_beyond_astrolabe'), 1);
    assert.equal(getItemCount(state, 'relic_xi_dv15_endless_ferry_lamp'), 1);

    // Strictly zero XI-DV33 and zero XI-DV23..30 items triggered
    assert.equal(getItemCount(state, 'relic_xi_dv33_dark_history_mirror'), 0);
    assert.equal(state.lore.plotFlags.includes('flag_xi_relic_dv33_acquired'), false);
    for (const key of Object.keys(VOLUME11_ITEMS)) {
      if (/^relic_xi_dv(?:2[3-9]|30)_/.test(key)) {
        assert.equal(getItemCount(state, key), 0, `${key} must not trigger in Ch4`);
      }
    }
  });

  it('5. Enforces offline anti-talk & zero pollution, Mod OFF/ON isolation, 6-slot WDCS1 persistence & SSR UI', () => {
    installMockStorage();
    const state = createCh4ReadyState('隔离归档修士');
    advanceMainlineThroughCh3(state);
    driveCh4QuestsThrough(state, { stopBeforeClaimOf: 'q_v11_ch4_07_source_echo' });
    // Roll back Ch4-07 talk step (objective index 1) so talk objective is still pending (0/1)
    state.quests['q_v11_ch4_07_source_echo'].status = 'active';
    state.quests['q_v11_ch4_07_source_echo'].progress[1] = 0;

    // 1) At safe hub even with Ch4 anomalies active, offline produces 0 v11Corruption (anomalies have no offline pollution timer)
    state.currentMapId = V11_SAFE_HUB_MAP_ID;
    state.aboveHeavens!.v11Corruption = 0;
    calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(state.aboveHeavens?.v11Corruption ?? 0, 0, 'Ch4 anomalies add zero offline pollution');

    // 2) On M15 hazard map offline progress, standard V11 ambient retreat caps cleanly (<= 68) without rolling back clues/anomalies or auto-talking
    state.currentMapId = 'xi_m15_endless_ferry';
    const clueCountBeforeOffline = state.lore.discoveredClues.length;
    const revCountBeforeOffline =
      state.aboveHeavens?.xiClueRevisions?.['clue_xi_m15_beyond_obs_synthesis']?.length ?? 0;
    calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.ok((state.aboveHeavens?.v11Corruption ?? 0) <= 68, 'Safe V11 ambient retreat cap <= 68');
    assert.equal(state.lore.discoveredClues.length, clueCountBeforeOffline, 'Zero clue loss offline');
    assert.equal(
      state.aboveHeavens?.xiClueRevisions?.['clue_xi_m15_beyond_obs_synthesis']?.length ?? 0,
      revCountBeforeOffline,
      'Zero revision rollback offline'
    );
    assert.equal(
      state.quests['q_v11_ch4_07_source_echo'].progress[1],
      0,
      'Offline loop must never auto-complete Ch4 NPC talk objectives'
    );

    // Return to V11 hub, finish talk & claim Ch4-07 via real NPC talk handler
    state.currentMapId = V11_SAFE_HUB_MAP_ID;
    const actions = getNpcQuestTalkActions(state, 'npc_v11_shen_yan');
    assert.ok(actions.some((a) => a.questId === 'q_v11_ch4_07_source_echo'));
    assert.equal(interactNpcForQuest(state, 'npc_v11_shen_yan', 'q_v11_ch4_07_source_echo').ok, true);
    assert.equal(claimQuestReward(state, 'q_v11_ch4_07_source_echo').ok, true);

    // Mod OFF/ON + combat stat isolation
    toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true });
    assert.equal(state.aboveHeavens, undefined);
    const offStats = computeDerivedStats(state);
    assert.equal(offStats.v11WeirdDmgBonus, 0);
    assert.equal(offStats.v11CorruptionPenaltyMult, 1.0);

    toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
    const reopened: GameState = state;
    assert.equal(reopened.quests['q_v11_ch4_07_source_echo']?.status, 'claimed');
    assert.equal(reopened.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
    assert.equal(reopened.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(reopened.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(reopened.ultimateAncientLand?.ultimateCoreDeepSealed, true);

    // 6-slot collision guard + WDCS1 export/import roundtrip
    const otherState = createCh4ReadyState('第四篇旁路槽2');
    assert.equal(createNewSaveInSlot('slot_1', {  playerName: '第四篇测试槽1', now: Date.now() }).ok, true);
    assert.equal(createNewSaveInSlot('slot_2', {  playerName: '第四篇测试槽2', now: Date.now() }).ok, true);
    assert.equal(trySaveGameToSlot('slot_1', state, { now: Date.now() }).ok, true);
    assert.equal(trySaveGameToSlot('slot_2', otherState, { now: Date.now() }).ok, true);
    setActiveSlotSession({ slotId: 'slot_1', expectedSaveId: state.saveId, sessionEpoch: 1 });
    assert.equal(
      guardedSaveGameToSlot('slot_1', otherState, {
        loadStatus: 'VALID',
        gameStateInitialized: true,
        isSandboxMode: false,
        expectedSaveId: state.saveId,
        allowSaveIdChange: false,
        slotId: 'slot_1',
        enforceActiveSession: true,
        now: Date.now(),
      }).ok,
      false
    );
    setActiveSlotSession(null);

    const encoded = exportEncryptedSave(state, Date.now());
    const imported = importEncryptedSave(encoded, Date.now());
    if (!imported.ok) throw new Error(imported.reason);
    const restored = imported.state;
    assert.equal(restored.modSaves?.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);
    assert.equal(restored.quests['q_v11_ch4_07_source_echo']?.status, 'claimed');
    assert.ok(restored.unlockedMaps.includes('xi_m16_source_echo_land'));
    assert.equal(restored.unlockedMaps.includes('xi_m17_abyssal_periphery'), false);
    assert.equal(restored.aboveHeavens?.xiFacilityRestorations?.xi_fac_m15_ferry_relay_spire?.stage, 1);

    // SSR UI sanity checks
    const ahHtml = renderToStaticMarkup(
      React.createElement(AboveHeavensView, {
        state: restored,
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
    assert.ok(ahHtml.includes('第一至四篇 · 诡异观测与万古遗藏'));
    assert.ok(ahHtml.includes('/30（均不卡主线）'));
    assert.ok(ahHtml.includes('古渡史录因果干扰'));

    const mapHtml = renderToStaticMarkup(
      React.createElement(WorldMapView, {
        state: restored,
        stats: computeDerivedStats(restored),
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
    assert.ok(mapHtml.includes(MAPS.xi_m14_beyond_shore_wilds.name));
    assert.ok(mapHtml.includes(MAPS.xi_m15_endless_ferry.name));
    assert.ok(mapHtml.includes(MAPS[V11_SAFE_HUB_MAP_ID].name));

    const chronHtml = renderToStaticMarkup(
      React.createElement(ChronicleView, {
        state: restored,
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
    assert.ok(chronHtml.includes('彼岸多时期遗迹'));
    assert.ok(chronHtml.includes('花粉帝历史遗留'));
    assert.ok(chronHtml.includes('彼岸之上跨纪元综合对照'));
    assert.ok(!chronHtml.includes('无名始祖投影'));
    assert.equal(REALMS.length, 30);
  });
});
