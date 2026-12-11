import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import { Volume12View } from '../components/Volume12View';
import {
  VOLUME12_BUFFER_MAP_IDS,
  VOLUME12_CORE_DEPTH_LAYERS,
  VOLUME12_CORE_EVIDENCE_SPECS,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_EMPEROR_TOMB_MAP_IDS,
  VOLUME12_FOUR_POLES_MAP_IDS,
  VOLUME12_PERIPHERY_MAP_IDS,
  VOLUME12_PUZZLES,
  VOLUME12_R29_MULTIPLIER_CEILINGS,
  VOLUME12_RECIPES,
  VOLUME12_SOUL_RIVER_MAP_IDS,
} from './data/volume12WorldData';
import { GameState } from './types';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import {
  investigateExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  claimQuestReward,
  notifyQuestEvent,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import {
  advanceV12AuthorityLevel,
  advanceV12ResearchTrack,
  canTravelVolume12Map,
  checkV12CopperCoffinLordUnlock,
  checkV12OperationAuthority,
  cloneVolume12State,
  enterVolume12,
  evaluateV12ShatterOriginReadiness,
  extractV12AuthorityEvidenceFromState,
  recordV12ResearchSource,
  resolveVerifiedV12AuthorityEvidence,
  settleV12CorruptionExposure,
  settleV12ExplorationRewards,
  syncVolume12Progress,
  V12_ALTAR_FORCE_WINDOW_SEC,
  V12_ALTAR_SAGES_WINDOW_SEC,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';

const TEST_NOW = 1_700_000_000_000;
const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockLocalStorage(): Map<string, string> {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
  (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
  return store;
}

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function createPreparedV12CoreState(label: string, level: 'P4' | 'P5' | 'P6' | 'P7'): GameState {
  const state = createInitialGameState(label, { now: TEST_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, TEST_NOW + 1_000);
  assert.equal(entered.ok, true, `Expected enterVolume12 to succeed: ${entered.message}`);
  testPrepareV12AuthorityEvidenceUpTo(state, level);
  if (level === 'P5' || level === 'P6') {
    for (const sid of [
      'res_con_m10_fog_obs',
      'res_con_m13_huang_proj',
      'res_pri_m05_illusion',
      'res_pri_m14_sampling',
      'res_pri_anlan_jidao',
      'res_rev_m06_duande',
      'res_rev_m11_cycle_audit',
    ]) {
      recordV12ResearchSource(state, sid);
    }
    for (const mId of [
      ...VOLUME12_SOUL_RIVER_MAP_IDS,
      ...VOLUME12_EMPEROR_TOMB_MAP_IDS,
      ...VOLUME12_FOUR_POLES_MAP_IDS,
      ...VOLUME12_PERIPHERY_MAP_IDS,
      ...VOLUME12_BUFFER_MAP_IDS,
      'xii_m18_myriad_emperor_bastion',
      'xii_h01_netherworld_ancient_gate',
      'xii_h02_dead_heavenly_city',
      'xii_h03_corpse_transport_passage',
      'xii_h04_samsara_source_chamber',
    ]) {
      if (!state.unlockedMaps.includes(mId)) state.unlockedMaps.push(mId);
    }
  }
  syncUnlockedMaps(state);
  syncVolume12Progress(state, TEST_NOW + 2_000);
  return state;
}

function completeNodeOnline(state: GameState, nodeId: string, mapId: string, dtSec = 60): void {
  if (state.exploration?.completedNodes.includes(nodeId)) return;
  state.currentMapId = mapId;
  const started = startTimedExploration(state, nodeId);
  if (started.ok) {
    tickExplorationTimers(state, dtSec);
    return;
  }
  const res = investigateExplorationNode(state, nodeId);
  assert.equal(res.ok, true, `Expected node ${nodeId} to complete cleanly, got: ${res.message}`);
}

function solveNetherworldArchiveOnline(state: GameState): void {
  state.currentMapId = 'xii_h04_samsara_source_chamber';
  const puz = VOLUME12_PUZZLES.puz_v12_netherworld_archive_decode;
  for (const stage of puz.stages) {
    const attempt = submitPuzzleAttempt(state, puz.id, [...stage.solution]);
    assert.equal(attempt.ok, true, `Netherworld puzzle stage failed: ${attempt.message}`);
  }
}

function ensureQuestAccepted(state: GameState, questId: string, bypassPrereqs = false): void {
  if (!state.quests[questId]) {
    assert.equal(
      acceptQuest(state, questId, bypassPrereqs ? { bypassPrereqs: true } : undefined),
      true,
      `Expected quest ${questId} to be accepted`
    );
  }
}

function completeCoreLayer1Online(state: GameState): void {
  completeNodeOnline(state, 'node_v12_m18_legion_orders_audit', 'xii_m18_myriad_emperor_bastion');
  ensureQuestAccepted(state, 'q_v12_ch6_01_bastion', true);
  notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_m18_legion_orders_audit' });
  notifyQuestEvent(state, { type: 'kill', monsterId: 'v12_mob_core_legion_xianwang', mapId: 'xii_m18_myriad_emperor_bastion' });
  notifyQuestEvent(state, { type: 'kill', monsterId: 'v12_mob_core_legion_xianwang', mapId: 'xii_m18_myriad_emperor_bastion' });
  assert.equal(claimQuestReward(state, 'q_v12_ch6_01_bastion').ok, true);
  syncUnlockedMaps(state);

  completeNodeOnline(state, 'node_v12_m18_perimeter_seal_telemetry', 'xii_m18_myriad_emperor_bastion');
  addItemToInventory(state, 'item_v12_core_pass_token', 1);
  completeNodeOnline(state, 'node_v12_m19_palaces_survey', 'xii_m19_dark_stone_palaces');
  completeNodeOnline(state, 'node_v12_m19_palace_anomaly_array', 'xii_m19_dark_stone_palaces');
  testRecordV12CombatVictory(state, 'v12_boss_core_palace_emperor');
  ensureQuestAccepted(state, 'q_v12_ch6_02_stone_palaces', true);
  notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_m19_palaces_survey' });
  notifyQuestEvent(state, { type: 'kill', monsterId: 'v12_boss_core_palace_emperor', mapId: 'xii_m19_dark_stone_palaces' });
  assert.equal(claimQuestReward(state, 'q_v12_ch6_02_stone_palaces').ok, true);

  syncVolume12Progress(state, TEST_NOW + 20_000);
  syncUnlockedMaps(state);
}

function completeNetherworldH01ToH04Online(state: GameState): void {
  completeNodeOnline(state, 'node_v12_h01_gate_survey', 'xii_h01_netherworld_ancient_gate');
  completeNodeOnline(state, 'node_v12_h02_legion_roster', 'xii_h02_dead_heavenly_city');
  completeNodeOnline(state, 'node_v12_h03_transport_pipeline', 'xii_h03_corpse_transport_passage');
  solveNetherworldArchiveOnline(state);
  completeNodeOnline(state, 'node_v12_h04_decode_revival_proof', 'xii_h04_samsara_source_chamber');
  testRecordV12CombatVictory(state, 'v12_boss_netherworld_sovereign');
  syncVolume12Progress(state, TEST_NOW + 30_000);
  syncUnlockedMaps(state);
}

function completeCoreDeepAndH04ReturnToP7Online(state: GameState): void {
  completeNodeOnline(state, 'node_v12_m20_revival_circuit_study', 'xii_m20_ancestor_slumber_court');
  ensureQuestAccepted(state, 'q_v12_ch6_03_slumber_court', true);
  notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_m20_revival_circuit_study' });
  const c3 = claimQuestReward(state, 'q_v12_ch6_03_slumber_court');
  assert.equal(c3.ok, true, `Expected q_v12_ch6_03 claim: ${c3.reason}`);
  syncUnlockedMaps(state);

  completeNodeOnline(state, 'node_v12_m21_consciousness_spectrum', 'xii_m21_plateau_consciousness_abyss');
  ensureQuestAccepted(state, 'q_v12_ch6_04_consciousness_abyss', true);
  notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_m21_consciousness_spectrum' });
  const c4 = claimQuestReward(state, 'q_v12_ch6_04_consciousness_abyss');
  assert.equal(c4.ok, true, `Expected q_v12_ch6_04 claim: ${c4.reason}`);
  syncUnlockedMaps(state);

  completeNetherworldH01ToH04Online(state);
  ensureQuestAccepted(state, 'q_v12_h04_samsara_source', true);
  notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_h04_decode_revival_proof' });
  notifyQuestEvent(state, { type: 'kill', monsterId: 'v12_boss_netherworld_sovereign', mapId: 'xii_h04_samsara_source_chamber' });
  assert.equal(claimQuestReward(state, 'q_v12_h04_samsara_source').ok, true);

  completeNodeOnline(state, 'node_v12_h04_netherworld_core_conduit', 'xii_h04_samsara_source_chamber');
  ensureQuestAccepted(state, 'q_v12_h04_core_return');
  notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_h04_netherworld_core_conduit' });
  assert.equal(claimQuestReward(state, 'q_v12_h04_core_return').ok, true);

  completeNodeOnline(state, 'node_v12_m21_deep_vein_cross_verify', 'xii_m21_plateau_consciousness_abyss');
  syncVolume12Progress(state, TEST_NOW + 50_000);
  syncUnlockedMaps(state);
}

describe('Stage XII-BATCH4-C: Core Depth Progression & Ancient Netherworld XII-H04 Dark Line', () => {
  it('C-01: Strictly enforces P5 -> P6 -> P7 chain, requires Core L1/L2 + XII-H04 evidence, and never auto-grants P8', () => {
    // 1. Missing P5 denies entry into Core Periphery (m18/m19) & XII-H04
    const p4State = createPreparedV12CoreState('C01-P4', 'P4');
    assert.equal(canTravelVolume12Map(p4State, 'xii_m18_myriad_emperor_bastion').ok, false);
    assert.equal(canTravelVolume12Map(p4State, 'xii_h04_samsara_source_chamber').ok, false);
    assert.equal(startTimedExploration(p4State, 'node_v12_m18_perimeter_seal_telemetry').ok, false);

    // 2. At P5: can enter Core Periphery, but missing L1 telemetry/anomaly rejects P6
    const p5State = createPreparedV12CoreState('C01-P5', 'P5');
    assert.equal(canTravelVolume12Map(p5State, 'xii_m18_myriad_emperor_bastion').ok, true);
    assert.equal(canTravelVolume12Map(p5State, 'xii_m19_dark_stone_palaces').ok, false, 'm19 waits for ch6_01');
    completeNodeOnline(p5State, 'node_v12_m18_legion_orders_audit', 'xii_m18_myriad_emperor_bastion');
    ensureQuestAccepted(p5State, 'q_v12_ch6_01_bastion', true);
    notifyQuestEvent(p5State, { type: 'explore', nodeId: 'node_v12_m18_legion_orders_audit' });
    notifyQuestEvent(p5State, { type: 'kill', monsterId: 'v12_mob_core_legion_xianwang', mapId: 'xii_m18_myriad_emperor_bastion' });
    notifyQuestEvent(p5State, { type: 'kill', monsterId: 'v12_mob_core_legion_xianwang', mapId: 'xii_m18_myriad_emperor_bastion' });
    assert.equal(claimQuestReward(p5State, 'q_v12_ch6_01_bastion').ok, true);
    syncUnlockedMaps(p5State);
    assert.equal(canTravelVolume12Map(p5State, 'xii_m19_dark_stone_palaces').ok, true);
    addItemToInventory(p5State, 'item_v12_core_pass_token', 1);
    completeNodeOnline(p5State, 'node_v12_m19_palaces_survey', 'xii_m19_dark_stone_palaces');
    testRecordV12CombatVictory(p5State, 'v12_boss_core_palace_emperor');
    ensureQuestAccepted(p5State, 'q_v12_ch6_02_stone_palaces', true);
    notifyQuestEvent(p5State, { type: 'explore', nodeId: 'node_v12_m19_palaces_survey' });
    notifyQuestEvent(p5State, { type: 'kill', monsterId: 'v12_boss_core_palace_emperor', mapId: 'xii_m19_dark_stone_palaces' });
    assert.equal(claimQuestReward(p5State, 'q_v12_ch6_02_stone_palaces').ok, true);
    syncUnlockedMaps(p5State);
    const denyP6 = advanceV12AuthorityLevel(p5State);
    assert.equal(denyP6.currentLevel, 'P5', 'Missing L1 telemetry/anomaly nodes must block P5 -> P6');

    // Complete L1 calibration -> grants P6 cleanly
    completeNodeOnline(p5State, 'node_v12_m18_perimeter_seal_telemetry', 'xii_m18_myriad_emperor_bastion');
    completeNodeOnline(p5State, 'node_v12_m19_palace_anomaly_array', 'xii_m19_dark_stone_palaces');
    const grantP6 = advanceV12AuthorityLevel(p5State);
    assert.equal(grantP6.currentLevel, 'P6', 'Verified L1 calibration + Core Boss + Dao >= 90 -> P6');

    // 3. At P6: complete m20 + m21 + Ch6 quests WITHOUT XII-H04 -> strictly rejects P7!
    completeNodeOnline(p5State, 'node_v12_m20_revival_circuit_study', 'xii_m20_ancestor_slumber_court');
    ensureQuestAccepted(p5State, 'q_v12_ch6_03_slumber_court', true);
    notifyQuestEvent(p5State, { type: 'explore', nodeId: 'node_v12_m20_revival_circuit_study' });
    assert.equal(claimQuestReward(p5State, 'q_v12_ch6_03_slumber_court').ok, true);
    syncUnlockedMaps(p5State);
    completeNodeOnline(p5State, 'node_v12_m21_consciousness_spectrum', 'xii_m21_plateau_consciousness_abyss');
    ensureQuestAccepted(p5State, 'q_v12_ch6_04_consciousness_abyss', true);
    notifyQuestEvent(p5State, { type: 'explore', nodeId: 'node_v12_m21_consciousness_spectrum' });
    assert.equal(claimQuestReward(p5State, 'q_v12_ch6_04_consciousness_abyss').ok, true);
    syncUnlockedMaps(p5State);
    grantPlotFlag(p5State, 'flag_v12_m22_dummy_unrelated');
    const denyP7NoH04 = advanceV12AuthorityLevel(p5State);
    assert.equal(denyP7NoH04.currentLevel, 'P6', 'Missing XII-H04 dark-line evidence must block P6 -> P7');

    // 4. Complete XII-H01..H04 + conduit return + L2 cross-verify -> grants P7, NEVER P8!
    completeNetherworldH01ToH04Online(p5State);
    completeNodeOnline(p5State, 'node_v12_h04_netherworld_core_conduit', 'xii_h04_samsara_source_chamber');
    completeNodeOnline(p5State, 'node_v12_m21_deep_vein_cross_verify', 'xii_m21_plateau_consciousness_abyss');
    const grantP7 = advanceV12AuthorityLevel(p5State);
    assert.equal(grantP7.currentLevel, 'P7', 'Verified Core Deep + XII-H04 return + Research + Dao >= 103 -> P7');
    assert.equal(canTravelVolume12Map(p5State, 'xii_m22_myriad_ancestor_altar_periphery').ok, true);
    assert.equal(canTravelVolume12Map(p5State, 'xii_m23_ten_ancestor_oblivion_hall').ok, false, 'P7 must NEVER auto-grant P8');
  });

  it('C-02: Organizes Plateau Core into 3 distinct depth layers with L1 suppression mechanics, zero stat/dao inflation, and kill non-substitution', () => {
    const state = createPreparedV12CoreState('C02-Layers', 'P5');

    // Before L1 completion, measure Periphery corruption exposure on xii_m18
    state.currentMapId = 'xii_m18_myriad_emperor_bastion';
    state.volume12!.v12Corruption = 0;
    const beforeL1Corr = settleV12CorruptionExposure(state, 60, 'xii_m18_myriad_emperor_bastion', {
      isOffline: false,
      now: TEST_NOW + 10_000,
    });
    assert.ok(beforeL1Corr.delta > 0);

    // Ordinary mob/boss kills alone cannot unlock L1/L2/L3 completion
    testRecordV12CombatVictory(state, 'v12_boss_core_palace_emperor');
    assert.equal(state.volume12?.coreProgression?.layer1Completed, false);
    assert.equal(startTimedExploration(state, 'node_v12_m21_deep_vein_cross_verify').ok, false);
    assert.equal(startTimedExploration(state, 'node_v12_m21_severed_vein_topology').ok, false);

    // Complete Layer 1 (P5): activates envSuppressionActive and mitigates m18/m19 corruption rate by 25%
    const daoBeforeTelemetry = state.volume12?.daoTraceInsight ?? 0;
    completeNodeOnline(state, 'node_v12_m18_legion_orders_audit', 'xii_m18_myriad_emperor_bastion');
    ensureQuestAccepted(state, 'q_v12_ch6_01_bastion', true);
    notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_m18_legion_orders_audit' });
    notifyQuestEvent(state, { type: 'kill', monsterId: 'v12_mob_core_legion_xianwang', mapId: 'xii_m18_myriad_emperor_bastion' });
    notifyQuestEvent(state, { type: 'kill', monsterId: 'v12_mob_core_legion_xianwang', mapId: 'xii_m18_myriad_emperor_bastion' });
    assert.equal(claimQuestReward(state, 'q_v12_ch6_01_bastion').ok, true);
    syncUnlockedMaps(state);

    completeNodeOnline(state, 'node_v12_m18_perimeter_seal_telemetry', 'xii_m18_myriad_emperor_bastion');
    addItemToInventory(state, 'item_v12_core_pass_token', 1);
    completeNodeOnline(state, 'node_v12_m19_palaces_survey', 'xii_m19_dark_stone_palaces');
    const statAfterLegacySurvey = { ...state.volume12!.v12ExploreStatBonuses };
    const daoBeforeL1Array = state.volume12?.daoTraceInsight ?? 0;
    completeNodeOnline(state, 'node_v12_m19_palace_anomaly_array', 'xii_m19_dark_stone_palaces');
    assert.deepEqual(
      state.volume12!.v12ExploreStatBonuses,
      statAfterLegacySurvey,
      'Batch4-C cognitive nodes must grant 0 stat snapshot inflation'
    );
    assert.equal(state.volume12?.daoTraceInsight ?? 0, daoBeforeL1Array, 'Batch4-C cognitive nodes must grant 0 Dao Trace');
    assert.ok(daoBeforeL1Array >= daoBeforeTelemetry);
    ensureQuestAccepted(state, 'q_v12_ch6_02_stone_palaces', true);
    notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_m19_palaces_survey' });
    notifyQuestEvent(state, { type: 'kill', monsterId: 'v12_boss_core_palace_emperor', mapId: 'xii_m19_dark_stone_palaces' });
    assert.equal(claimQuestReward(state, 'q_v12_ch6_02_stone_palaces').ok, true);
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.coreProgression?.layer1Completed, true);
    assert.equal(state.volume12?.coreProgression?.envSuppressionActive, true);

    state.currentMapId = 'xii_m18_myriad_emperor_bastion';
    state.volume12!.v12Corruption = 0;
    const afterL1Corr = settleV12CorruptionExposure(state, 60, 'xii_m18_myriad_emperor_bastion', {
      isOffline: false,
      now: TEST_NOW + 15_000,
    });
    assert.ok(
      Math.abs(afterL1Corr.delta - beforeL1Corr.delta * 0.75) < 1e-3,
      `Expected 0.75x L1 suppression ratio (${afterL1Corr.delta} vs ${beforeL1Corr.delta * 0.75})`
    );

    // Reach P6, then complete L2 + H04 return -> unlocks P7 & L3 severed-vein topology
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P6');
    completeCoreDeepAndH04ReturnToP7Online(state);
    assert.equal(state.volume12?.coreProgression?.layer2Completed, true);
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P7');

    // L3 Severed-Vein exploration completes cleanly at P7
    completeNodeOnline(state, 'node_v12_m21_severed_vein_topology', 'xii_m21_plateau_consciousness_abyss');
    assert.equal(
      Boolean(state.quests['q_v12_ch6_05_severed_vein_survey']) ||
        acceptQuest(state, 'q_v12_ch6_05_severed_vein_survey'),
      true
    );
    notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_m21_severed_vein_topology' });
    assert.equal(claimQuestReward(state, 'q_v12_ch6_05_severed_vein_survey').ok, true);
    assert.equal(state.volume12?.coreProgression?.layer3Completed, true);
    assert.equal(state.volume12?.authorityLevel, 'P7', 'Completing L3 Severed-Vein stops strictly at P7');

    // Repeated settlement must NEVER duplicate one-time evidence records
    const countBefore = state.volume12!.coreProgression!.evidenceRecords.length;
    settleV12ExplorationRewards(state, 'node_v12_m21_severed_vein_topology', TEST_NOW + 60_000);
    syncVolume12Progress(state, TEST_NOW + 61_000);
    assert.equal(state.volume12!.coreProgression!.evidenceRecords.length, countBefore);
    assert.equal(countBefore, VOLUME12_CORE_EVIDENCE_SPECS.length);
  });

  it('C-03: Drives XII-H04 continuous dark-line flow, persists evidence back to Core, and prevents solo P7/P8 bypass', () => {
    // 1. Completing H01..H04 alone at P5 WITHOUT Core Periphery/Deep cannot grant P7 or P8
    const soloH04 = createPreparedV12CoreState('C03-SoloH04', 'P5');
    assert.equal(checkV12OperationAuthority(soloH04, 'map_travel', 'xii_h04_samsara_source_chamber').ok, true);
    if (!soloH04.unlockedMaps.includes('xii_h04_samsara_source_chamber')) {
      soloH04.unlockedMaps.push('xii_h04_samsara_source_chamber');
    }
    assert.equal(canTravelVolume12Map(soloH04, 'xii_h04_samsara_source_chamber').ok, true);
    completeNetherworldH01ToH04Online(soloH04);
    assert.equal(soloH04.volume12?.netherworldDarkLine?.stage, 'h04_archive_decoded');
    assert.equal(soloH04.volume12?.netherworldDarkLine?.archiveDecoded, true);
    assert.equal(soloH04.volume12?.netherworldDarkLine?.sovereignDefeated, true);
    assert.equal(soloH04.volume12?.netherworldDarkLine?.coreReturnVerified, false);
    // Core Conduit strictly blocked until Core L1 anomaly calibration + P6 are complete
    assert.equal(startTimedExploration(soloH04, 'node_v12_h04_netherworld_core_conduit').ok, false);
    assert.equal(advanceV12AuthorityLevel(soloH04).currentLevel, 'P5', 'H04 alone cannot grant P6/P7/P8');

    // 2. Step-by-step stage progression in P6 after L1 calibration
    const fullFlow = createPreparedV12CoreState('C03-Flow', 'P5');
    completeCoreLayer1Online(fullFlow);
    assert.equal(advanceV12AuthorityLevel(fullFlow).currentLevel, 'P6');

    completeNodeOnline(fullFlow, 'node_v12_h01_gate_survey', 'xii_h01_netherworld_ancient_gate');
    syncVolume12Progress(fullFlow, TEST_NOW + 21_000);
    assert.equal(fullFlow.volume12?.netherworldDarkLine?.stage, 'h01_gate_breached');

    completeNodeOnline(fullFlow, 'node_v12_h02_legion_roster', 'xii_h02_dead_heavenly_city');
    syncVolume12Progress(fullFlow, TEST_NOW + 22_000);
    assert.equal(fullFlow.volume12?.netherworldDarkLine?.stage, 'h02_roster_audited');

    completeNodeOnline(fullFlow, 'node_v12_h03_transport_pipeline', 'xii_h03_corpse_transport_passage');
    syncVolume12Progress(fullFlow, TEST_NOW + 23_000);
    assert.equal(fullFlow.volume12?.netherworldDarkLine?.stage, 'h03_pipeline_traced');

    solveNetherworldArchiveOnline(fullFlow);
    completeNodeOnline(fullFlow, 'node_v12_h04_decode_revival_proof', 'xii_h04_samsara_source_chamber');
    testRecordV12CombatVictory(fullFlow, 'v12_boss_netherworld_sovereign');
    syncVolume12Progress(fullFlow, TEST_NOW + 24_000);
    assert.equal(fullFlow.volume12?.netherworldDarkLine?.stage, 'h04_archive_decoded');

    assert.equal(acceptQuest(fullFlow, 'q_v12_h04_samsara_source', { bypassPrereqs: true }), true);
    notifyQuestEvent(fullFlow, { type: 'explore', nodeId: 'node_v12_h04_decode_revival_proof' });
    notifyQuestEvent(fullFlow, { type: 'kill', monsterId: 'v12_boss_netherworld_sovereign', mapId: 'xii_h04_samsara_source_chamber' });
    assert.equal(claimQuestReward(fullFlow, 'q_v12_h04_samsara_source').ok, true);

    completeNodeOnline(fullFlow, 'node_v12_h04_netherworld_core_conduit', 'xii_h04_samsara_source_chamber');
    assert.equal(acceptQuest(fullFlow, 'q_v12_h04_core_return'), true);
    notifyQuestEvent(fullFlow, { type: 'explore', nodeId: 'node_v12_h04_netherworld_core_conduit' });
    assert.equal(claimQuestReward(fullFlow, 'q_v12_h04_core_return').ok, true);

    assert.equal(fullFlow.volume12?.netherworldDarkLine?.stage, 'returned_to_core');
    assert.equal(fullFlow.volume12?.netherworldDarkLine?.coreReturnVerified, true);
    assert.ok(fullFlow.volume12?.coreProgression?.evidenceIds.includes('ev_netherworld_core_return_sync'));

    // Persistence round-trip keeps dark-line completion and rejects duplicate evidence on reload/re-sync
    const parsed = parseSaveJson(serializeGameStateToJson(fullFlow), TEST_NOW + 25_000);
    assert.ok(parsed);
    assert.equal(parsed.volume12?.netherworldDarkLine?.stage, 'returned_to_core');
    assert.equal(parsed.volume12?.netherworldDarkLine?.coreReturnVerified, true);
  });

  it('C-04: Bridges exploration evidence cleanly to the 3 research tracks without bypassing v12ResearchTransactions ledger', () => {
    const state = createPreparedV12CoreState('C04-Research', 'P5');
    completeCoreLayer1Online(state);
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P6');

    const v12 = state.volume12!;
    const rp = v12.researchProgress!;
    const conBefore = rp.consciousnessPct;
    const priBefore = rp.primordialPct;
    const revBefore = rp.revivalPct;

    completeCoreDeepAndH04ReturnToP7Online(state);
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P7');
    completeNodeOnline(state, 'node_v12_m21_severed_vein_topology', 'xii_m21_plateau_consciousness_abyss');

    // All 6 exploration evidence records carry researchPctDelta: 0 and map to valid tracks
    const records = v12.coreProgression!.evidenceRecords;
    assert.equal(records.length, 6);
    assert.ok(records.every((r) => r.researchPctDelta === 0));
    assert.ok(records.some((r) => r.linkedTrack === 'consciousness'));
    assert.ok(records.some((r) => r.linkedTrack === 'primordial'));
    assert.ok(records.some((r) => r.linkedTrack === 'revival'));

    // Natural % came strictly from frozen natural sources (not inflated by Batch4-C cognitive nodes)
    assert.ok(v12.researchProgress!.consciousnessPct >= conBefore + 30);
    assert.equal(v12.researchProgress!.primordialPct, priBefore);
    assert.ok(v12.researchProgress!.revivalPct >= revBefore);

    // Repeating settlement or fabricating unbacked % inflation is ignored by verified ledger check
    const snapCon = v12.researchProgress!.consciousnessPct;
    v12.researchProgress!.consciousnessPct = 100;
    const verifiedAfterTamper = resolveVerifiedV12AuthorityEvidence(
      extractV12AuthorityEvidenceFromState(state)
    );
    assert.equal(
      verifiedAfterTamper.verifiedResearchProgress.consciousnessPct,
      snapCon,
      'Tampered research % without natural/tx ledger must be ignored by verified authority evidence'
    );
    v12.researchProgress!.consciousnessPct = snapCon;

    // Official ledger-backed research synthesis advances strictly through v12ResearchTransactions
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 18);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 15);
    for (let i = 0; i < 6; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    }
    for (let i = 0; i < 5; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
    }
    const txLenBefore = state.v12ResearchTransactions?.length ?? 0;
    const actRes = advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis');
    assert.equal(actRes.ok, true);
    assert.equal((state.v12ResearchTransactions?.length ?? 0) - txLenBefore, 1);
  });

  it('C-05: Rejects bypass attempts across UI, online APIs, offline settlement timers, and tampered save data', () => {
    const p5 = createPreparedV12CoreState('C05-Bypass', 'P5');

    // 1. UI SSR check: at P5, Layer 2 (P6) and Layer 3 (P7) stay locked and XII-20/21/22 buttons disabled
    const htmlV12 = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: p5,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      })
    );
    assert.ok(htmlV12.includes('v12-core-depth-panel'));
    assert.ok(htmlV12.includes('需 P6') && htmlV12.includes('需 P7'));

    const htmlExp = renderToStaticMarkup(
      React.createElement(ExplorationView, {
        state: p5,
        initialSubTab: 'vol12',
        initialMapId: 'xii_m18_myriad_emperor_bastion',
        onInvestigateNode: () => ({ ok: false, message: 'blocked' }),
        onStartTimedExploration: () => ({ ok: false, message: 'blocked' }),
        onSubmitPuzzle: () => ({ ok: false, solved: false, stageAdvanced: false, perfectClear: false, message: 'blocked' }),
        onRevealPuzzleHint: () => ({ ok: false, message: 'blocked' }),
        onSecretRealmEncounter: () => ({ ok: false, title: '', message: '', progress: 0 }),
        onStartAgilityTrial: () => ({ ok: false, message: 'blocked' }),
        onSubmitAgilityWave: () => ({ ok: false, cleared: false, failed: false, message: 'blocked' }),
        onAdvanceKunpengStage: () => ({ ok: false, message: 'blocked' }),
        onNavigateToCombat: () => {},
        onNavigateToMap: () => {},
        onNavigateToSkill: () => {},
      })
    );
    assert.ok(htmlExp.includes('核心外围 · 封锁阵网遥测校准'));

    // 2. Online API checks at P5: deny travel to m20/m22, deny L2/L3/conduit nodes & quests & boss combat
    assert.equal(canTravelVolume12Map(p5, 'xii_m20_ancestor_slumber_court').ok, false);
    assert.equal(canTravelVolume12Map(p5, 'xii_m22_myriad_ancestor_altar_periphery').ok, false);
    assert.equal(startTimedExploration(p5, 'node_v12_h04_netherworld_core_conduit').ok, false);
    assert.equal(startTimedExploration(p5, 'node_v12_m21_deep_vein_cross_verify').ok, false);
    assert.equal(startTimedExploration(p5, 'node_v12_m21_severed_vein_topology').ok, false);
    assert.equal(investigateExplorationNode(p5, 'node_v12_m21_severed_vein_topology').ok, false);
    assert.equal(acceptQuest(p5, 'q_v12_h04_core_return'), false);
    assert.equal(acceptQuest(p5, 'q_v12_ch6_05_severed_vein_survey'), false);
    assert.equal(startCombatActivity(p5, 'xii_m22_myriad_ancestor_altar_periphery', 'v12_boss_anlan_altar_protector').ok, false);

    // 3. Offline timer injection bypass: even if a timer for P7 L3 node is injected in memory at P5, offline/tick discards it!
    p5.exploration!.activeTimers!['node_v12_m21_severed_vein_topology'] = {
      nodeId: 'node_v12_m21_severed_vein_topology',
      startedAt: TEST_NOW + 1_000,
      durationSec: 25,
      elapsedSec: 20,
    };
    const completedOffline = tickExplorationTimers(p5, 30);
    assert.equal(completedOffline.includes('node_v12_m21_severed_vein_topology'), false);
    assert.equal(p5.exploration!.completedNodes.includes('node_v12_m21_severed_vein_topology'), false);
    assert.equal(p5.exploration!.activeTimers!['node_v12_m21_severed_vein_topology'], undefined);

    // 4. Tampered save spoofing P7/P8 + layer3Completed + fake evidence records -> fail-closed stripped!
    const spoofed = createPreparedV12CoreState('C05-Spoof', 'P5');
    spoofed.volume12!.authorityLevel = 'P8';
    spoofed.volume12!.coreProgression = {
      layer1Completed: true,
      layer2Completed: true,
      layer3Completed: true,
      envSuppressionActive: true,
      evidenceIds: ['ev_core_l3_severed_vein_map', 'ev_tampered'],
      evidenceRecords: [
        {
          id: 'ev_core_l3_severed_vein_map',
          layer: 'layer3_severed_vein',
          sourceType: 'node',
          sourceId: 'node_v12_m21_severed_vein_topology',
          linkedTrack: 'primordial',
          researchPctDelta: 0,
          recordedAt: 999,
          settledVia: 'online',
        },
      ],
    };
    spoofed.volume12!.netherworldDarkLine = {
      entered: true,
      stage: 'returned_to_core',
      completedStages: ['returned_to_core'],
      archiveDecoded: true,
      sovereignDefeated: true,
      coreReturnVerified: true,
      evidenceSummary: 'tampered',
    };
    const reloaded = parseSaveJson(serializeGameStateToJson(spoofed), TEST_NOW + 5_000);
    assert.ok(reloaded);
    assert.equal(reloaded.volume12?.authorityLevel, 'P5');
    assert.equal(reloaded.volume12?.coreProgression?.layer3Completed, false);
    assert.equal(reloaded.volume12?.coreProgression?.evidenceIds.length, 0);
    assert.equal(reloaded.volume12?.netherworldDarkLine?.coreReturnVerified, false);
  });

  it('C-06: Guarantees strict online vs offline parity across maps, nodes, quests, evidence, research, P5-P7, and idempotency', () => {
    const prepareTwinAtP6 = (tag: string): GameState => {
      const s = createPreparedV12CoreState(tag, 'P5');
      completeCoreLayer1Online(s);
      assert.equal(advanceV12AuthorityLevel(s).currentLevel, 'P6');
      completeNodeOnline(s, 'node_v12_m20_revival_circuit_study', 'xii_m20_ancestor_slumber_court');
      ensureQuestAccepted(s, 'q_v12_ch6_03_slumber_court', true);
      notifyQuestEvent(s, { type: 'explore', nodeId: 'node_v12_m20_revival_circuit_study' });
      assert.equal(claimQuestReward(s, 'q_v12_ch6_03_slumber_court').ok, true);
      syncUnlockedMaps(s);

      completeNodeOnline(s, 'node_v12_m21_consciousness_spectrum', 'xii_m21_plateau_consciousness_abyss');
      ensureQuestAccepted(s, 'q_v12_ch6_04_consciousness_abyss', true);
      notifyQuestEvent(s, { type: 'explore', nodeId: 'node_v12_m21_consciousness_spectrum' });
      assert.equal(claimQuestReward(s, 'q_v12_ch6_04_consciousness_abyss').ok, true);
      syncUnlockedMaps(s);

      completeNetherworldH01ToH04Online(s);
      ensureQuestAccepted(s, 'q_v12_h04_samsara_source', true);
      notifyQuestEvent(s, { type: 'explore', nodeId: 'node_v12_h04_decode_revival_proof' });
      notifyQuestEvent(s, { type: 'kill', monsterId: 'v12_boss_netherworld_sovereign', mapId: 'xii_h04_samsara_source_chamber' });
      assert.equal(claimQuestReward(s, 'q_v12_h04_samsara_source').ok, true);
      ensureQuestAccepted(s, 'q_v12_h04_core_return');
      return s;
    };

    const onlineState = prepareTwinAtP6('C06-Online');
    const offlineState = prepareTwinAtP6('C06-Offline');

    // Run conduit node timed exploration: branch A online vs branch B offline
    onlineState.currentMapId = 'xii_h04_samsara_source_chamber';
    offlineState.currentMapId = 'xii_h04_samsara_source_chamber';
    assert.equal(startTimedExploration(onlineState, 'node_v12_h04_netherworld_core_conduit').ok, true);
    assert.equal(startTimedExploration(offlineState, 'node_v12_h04_netherworld_core_conduit').ok, true);

    for (let s = 0; s < 50; s += 1) {
      advanceGame(onlineState, 0.5, { now: TEST_NOW + 80_000 + s * 500, rng: () => 0.5 });
    }
    syncVolume12Progress(onlineState, { now: TEST_NOW + 105_000, settledVia: 'online' });

    const offStart = offlineState.lastSavedAt;
    calculateAndApplyOfflineProgress(offlineState, 25, { now: offStart + 25_000, rng: () => 0.5 });

    // Re-settling the exact same zero duration window or re-entering map must not duplicate rewards or evidence
    calculateAndApplyOfflineProgress(offlineState, 0, { now: offStart + 25_000, rng: () => 0.5 });
    canTravelVolume12Map(offlineState, 'xii_h04_samsara_source_chamber', offStart + 26_000);
    syncVolume12Progress(offlineState, { now: offStart + 26_000, settledVia: 'offline' });

    assert.deepEqual(
      offlineState.exploration?.completedNodes.slice().sort(),
      onlineState.exploration?.completedNodes.slice().sort()
    );
    assert.deepEqual(offlineState.volume12?.coreProgression?.evidenceIds, onlineState.volume12?.coreProgression?.evidenceIds);
    assert.equal(offlineState.volume12?.netherworldDarkLine?.stage, onlineState.volume12?.netherworldDarkLine?.stage);
    assert.deepEqual(offlineState.volume12?.researchProgress, onlineState.volume12?.researchProgress);
    assert.equal(offlineState.volume12?.authorityLevel, onlineState.volume12?.authorityLevel);
    assert.equal(offlineState.volume12?.daoTraceInsight, onlineState.volume12?.daoTraceInsight);
    assert.deepEqual(offlineState.quests['q_v12_h04_core_return']?.progress, onlineState.quests['q_v12_h04_core_return']?.progress);
    assert.deepEqual(offlineState.unlockedMaps.slice().sort(), onlineState.unlockedMaps.slice().sort());
  });

  it('C-07: Preserves legacy save compatibility, strips corrupted Batch4-C fields, supports WDCS1 & 6-slot roundtrip', () => {
    installMockLocalStorage();

    // 1. Legacy save without coreProgression & netherworldDarkLine fields
    const legacy = createPreparedV12CoreState('C07-Legacy', 'P5');
    delete (legacy.volume12 as Partial<NonNullable<GameState['volume12']>>).coreProgression;
    delete (legacy.volume12 as Partial<NonNullable<GameState['volume12']>>).netherworldDarkLine;
    const legacyParsed = parseSaveJson(serializeGameStateToJson(legacy), TEST_NOW + 10_000);
    assert.ok(legacyParsed);
    assert.ok(legacyParsed.volume12?.coreProgression);
    assert.ok(legacyParsed.volume12?.netherworldDarkLine);
    assert.equal(legacyParsed.volume12?.coreProgression?.layer1Completed, false);
    assert.equal(legacyParsed.volume12?.netherworldDarkLine?.stage, 'h01_gate_breached');

    // 2. Corrupted types & out-of-range fields fail safely without advancing authority
    const corruptJson = JSON.parse(serializeGameStateToJson(legacy)) as Record<string, unknown>;
    const corruptV12 = corruptJson.volume12 as Record<string, unknown>;
    corruptV12.coreProgression = {
      layer1Completed: 'yes',
      layer2Completed: 999,
      layer3Completed: true,
      evidenceIds: [123, 'bogus_ev'],
      evidenceRecords: [{ id: 'bogus_ev', researchPctDelta: 999, recordedAt: 'bad' }],
    };
    corruptV12.netherworldDarkLine = {
      stage: 'broken_enum',
      completedStages: ['returned_to_core', 42],
      coreReturnVerified: true,
    };
    const corruptParsed = parseSaveJson(JSON.stringify(corruptJson), TEST_NOW + 12_000);
    assert.ok(corruptParsed);
    assert.equal(corruptParsed.volume12?.authorityLevel, 'P5');
    assert.equal(corruptParsed.volume12?.coreProgression?.layer3Completed, false);
    assert.deepEqual(corruptParsed.volume12?.coreProgression?.evidenceIds, []);
    assert.equal(corruptParsed.volume12?.netherworldDarkLine?.stage, 'h01_gate_breached');
    assert.equal(corruptParsed.volume12?.netherworldDarkLine?.coreReturnVerified, false);

    // 3. Real online completion -> save slot + WDCS1 encrypted export -> offline settlement -> reload
    const live = createPreparedV12CoreState('C07-Roundtrip', 'P5');
    completeCoreLayer1Online(live);
    assert.equal(advanceV12AuthorityLevel(live).currentLevel, 'P6');
    const saved = trySaveGameToSlot('slot_1', live, { now: live.lastSavedAt });
    assert.equal(saved.ok, true);
    const enc = exportEncryptedSave(live, live.lastSavedAt);
    const imp = importEncryptedSave(enc, live.lastSavedAt + 1_000);
    assert.equal(imp.ok, true);
    if (imp.ok) {
      assert.equal(imp.state.volume12?.coreProgression?.layer1Completed, true);
    }
    const loaded = loadSaveSlot('slot_1', live.lastSavedAt + 60_000);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(loaded.state.volume12?.coreProgression?.layer1Completed, true);
      assert.equal(cloneVolume12State(loaded.state.volume12).coreProgression?.envSuppressionActive, true);
    }
  });

  it('C-08: Keeps P8-P10, Batch4-D caps/gear, XII-24 altar, Ten Ancestors, and all seals/endings strictly isolated', () => {
    const state = createPreparedV12CoreState('C08-Isolation', 'P5');
    completeCoreLayer1Online(state);
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P6');
    completeCoreDeepAndH04ReturnToP7Online(state);
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P7');
    completeNodeOnline(state, 'node_v12_m21_severed_vein_topology', 'xii_m21_plateau_consciousness_abyss');
    assert.equal(
      Boolean(state.quests['q_v12_ch6_05_severed_vein_survey']) ||
        acceptQuest(state, 'q_v12_ch6_05_severed_vein_survey'),
      true
    );
    notifyQuestEvent(state, { type: 'explore', nodeId: 'node_v12_m21_severed_vein_topology' });
    assert.equal(claimQuestReward(state, 'q_v12_ch6_05_severed_vein_survey').ok, true);

    assert.equal(state.volume12?.authorityLevel, 'P7');
    assert.equal(checkV12OperationAuthority(state, 'map_travel', 'xii_m23_ten_ancestor_oblivion_hall').ok, false);
    assert.equal(checkV12OperationAuthority(state, 'map_travel', 'xii_m24_primordial_ultimate_altar').ok, false);
    assert.equal(checkV12OperationAuthority(state, 'altar_final').ok, false);

    // Dao trace sources stay strictly 72 entries summing to 150
    assert.equal(VOLUME12_DAO_TRACE_REWARD_SOURCES.length, 72);
    assert.equal(
      VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((sum, s) => sum + s.amount, 0),
      150
    );
    assert.equal(VOLUME12_RECIPES.length, 6);
    assert.equal(VOLUME12_R29_MULTIPLIER_CEILINGS.M_GEAR_MAX, 12.5);
    assert.equal(VOLUME12_CORE_DEPTH_LAYERS.length, 3);

    // Altar / Endgame / Seals untouched
    const readiness = evaluateV12ShatterOriginReadiness(state);
    assert.equal(readiness.conditions.length, 11);
    assert.equal(readiness.ready, false);
    assert.equal(V12_ALTAR_SAGES_WINDOW_SEC, 35);
    assert.equal(V12_ALTAR_FORCE_WINDOW_SEC, 20);
    assert.equal(state.volume12?.endingReached, 'none');
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlockedViaV12TrueEnding, false);
    assert.equal(state.seaOfRealms?.aboveHeavensSealed ?? true, true);
    assert.equal(state.ultimateAncientLand?.aboveHeavensSealed ?? true, true);
  });
});
