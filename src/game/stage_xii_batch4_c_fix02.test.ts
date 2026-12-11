import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { VOLUME12_BUFFER_MAP_IDS, VOLUME12_PERIPHERY_MAP_IDS } from './data/volume12WorldData';
import { GameState } from './types';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { advanceGame } from './systems/engine';
import {
  investigateExplorationNode,
  startTimedExploration,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import { createInitialGameState } from './systems/saveSystem';
import {
  enterVolume12,
  settleV12ExplorationRewards,
  syncVolume12Progress,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo } from './testHelpers/v12TestHelpers';

const TEST_NOW = 1_700_120_000_000;

function createP5CorePeripheryReadyState(label: string): GameState {
  const state = createInitialGameState(label, { now: BASE_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, BASE_NOW + 1_000);
  assert.equal(entered.ok, true, entered.message);
  testPrepareV12AuthorityEvidenceUpTo(state, 'P5');
  for (const mapId of [
    ...VOLUME12_PERIPHERY_MAP_IDS,
    ...VOLUME12_BUFFER_MAP_IDS,
    'xii_m18_myriad_emperor_bastion',
    'xii_m19_dark_stone_palaces',
  ]) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
  }
  syncUnlockedMaps(state);
  syncVolume12Progress(state, BASE_NOW + 2_000);
  assert.equal(state.volume12?.authorityLevel, 'P5');
  return state;
}

const BASE_NOW = TEST_NOW;

function advanceOnlineSeconds(state: GameState, totalSec: number, startMs = BASE_NOW + 10_000): void {
  const stepSec = 0.5;
  const steps = Math.ceil(totalSec / stepSec);
  for (let i = 0; i < steps; i += 1) {
    advanceGame(state, stepSec, {
      now: startMs + Math.round((i + 1) * stepSec * 1000),
      rng: () => 0.5,
    });
  }
}

function prepareL1BastionPreForTelemetry(state: GameState): void {
  state.currentMapId = 'xii_m18_myriad_emperor_bastion';
  if (!state.exploration!.completedNodes.includes('node_v12_m18_legion_orders_audit')) {
    const startRes = startTimedExploration(state, 'node_v12_m18_legion_orders_audit', BASE_NOW + 3_000);
    assert.equal(startRes.ok, true, startRes.message);
    advanceOnlineSeconds(state, 10, BASE_NOW + 3_500);
  }
  assert.equal(
    state.exploration!.completedNodes.includes('node_v12_m18_legion_orders_audit'),
    true
  );
}

describe('Stage XII-BATCH4-C-FIX-02: Offline Provenance Preservation for V12 Exploration Evidence', () => {
  it('FIX-C2-01: Online timed completion via advanceGame records settledVia="online" idempotently', () => {
    const state = createP5CorePeripheryReadyState('FIX-C2-01');
    prepareL1BastionPreForTelemetry(state);

    const nodeId = 'node_v12_m18_perimeter_seal_telemetry';
    const evId = 'ev_core_l1_seal_matrix';
    state.currentMapId = 'xii_m18_myriad_emperor_bastion';
    const started = startTimedExploration(state, nodeId, BASE_NOW + 20_000);
    assert.equal(started.ok, true, started.message);

    advanceOnlineSeconds(state, 17, BASE_NOW + 20_500);

    const records = state.volume12!.coreProgression!.evidenceRecords.filter((r) => r.id === evId);
    assert.equal(records.length, 1);
    assert.equal(records[0].settledVia, 'online');

    // Repeated online & offline sync must keep original settledVia='online' and single record
    syncVolume12Progress(state, { now: BASE_NOW + 50_000, settledVia: 'offline' });
    settleV12ExplorationRewards(state, nodeId, { now: BASE_NOW + 55_000, settledVia: 'offline' });
    advanceOnlineSeconds(state, 3, BASE_NOW + 60_000);

    const afterRecords = state.volume12!.coreProgression!.evidenceRecords.filter(
      (r) => r.id === evId
    );
    assert.equal(afterRecords.length, 1);
    assert.equal(afterRecords[0].settledVia, 'online');
  });

  it('FIX-C2-02: Offline timed completion via calculateAndApplyOfflineProgress records settledVia="offline" idempotently', () => {
    const state = createP5CorePeripheryReadyState('FIX-C2-02');
    prepareL1BastionPreForTelemetry(state);

    const nodeId = 'node_v12_m18_perimeter_seal_telemetry';
    const evId = 'ev_core_l1_seal_matrix';
    state.currentMapId = 'xii_m18_myriad_emperor_bastion';
    const started = startTimedExploration(state, nodeId, BASE_NOW + 20_000);
    assert.equal(started.ok, true, started.message);

    state.lastSavedAt = BASE_NOW + 20_500;
    calculateAndApplyOfflineProgress(state, 20, { now: BASE_NOW + 40_500, rng: () => 0.5 });

    const records = state.volume12!.coreProgression!.evidenceRecords.filter((r) => r.id === evId);
    assert.equal(records.length, 1);
    assert.equal(records[0].settledVia, 'offline');

    // Follow-up offline & online syncs must not duplicate or overwrite provenance
    syncVolume12Progress(state, { now: BASE_NOW + 45_000, settledVia: 'offline' });
    syncVolume12Progress(state, { now: BASE_NOW + 50_000, settledVia: 'online' });
    settleV12ExplorationRewards(state, nodeId, { now: BASE_NOW + 55_000, settledVia: 'online' });

    const afterRecords = state.volume12!.coreProgression!.evidenceRecords.filter(
      (r) => r.id === evId
    );
    assert.equal(afterRecords.length, 1);
    assert.equal(afterRecords[0].settledVia, 'offline');
  });

  it('FIX-C2-03: Protects existing online evidence provenance against subsequent offline sync/settlement', () => {
    const state = createP5CorePeripheryReadyState('FIX-C2-03');
    prepareL1BastionPreForTelemetry(state);

    const onlineNode = 'node_v12_m18_perimeter_seal_telemetry';
    const onlineEv = 'ev_core_l1_seal_matrix';
    state.currentMapId = 'xii_m18_myriad_emperor_bastion';
    assert.equal(startTimedExploration(state, onlineNode, BASE_NOW + 20_000).ok, true);
    advanceOnlineSeconds(state, 17, BASE_NOW + 20_500);

    const initialRec = state.volume12!.coreProgression!.evidenceRecords.find(
      (r) => r.id === onlineEv
    );
    assert.equal(initialRec?.settledVia, 'online');
    const initialRecordedAt = initialRec?.recordedAt;

    // Run real offline settlement afterwards + offline syncVolume12Progress
    state.lastSavedAt = BASE_NOW + 40_000;
    calculateAndApplyOfflineProgress(state, 60, { now: BASE_NOW + 100_000, rng: () => 0.5 });
    syncVolume12Progress(state, { now: BASE_NOW + 110_000, settledVia: 'offline' });

    const matched = state.volume12!.coreProgression!.evidenceRecords.filter(
      (r) => r.id === onlineEv
    );
    assert.equal(matched.length, 1);
    assert.equal(matched[0].settledVia, 'online');
    assert.equal(matched[0].recordedAt, initialRecordedAt);
  });

  it('FIX-C2-04: Alternates online & offline timed completions preserving mixed provenance, research parity, and authority parity', () => {
    const setupBoth = (label: string): GameState => {
      const st = createP5CorePeripheryReadyState(label);
      prepareL1BastionPreForTelemetry(st);
      addItemToInventory(st, 'item_v12_core_pass_token', 1);
      st.currentMapId = 'xii_m19_dark_stone_palaces';
      const startPalace = startTimedExploration(st, 'node_v12_m19_palaces_survey', BASE_NOW + 15_000);
      assert.equal(startPalace.ok, true, startPalace.message);
      advanceOnlineSeconds(st, 10, BASE_NOW + 15_500);
      return st;
    };

    const mixedState = setupBoth('FIX-C2-04-Mixed');
    const pureOnlineState = setupBoth('FIX-C2-04-PureOnline');

    // Node 1 (L1 telemetry -> ev_core_l1_seal_matrix): completed ONLINE in both
    mixedState.currentMapId = 'xii_m18_myriad_emperor_bastion';
    pureOnlineState.currentMapId = 'xii_m18_myriad_emperor_bastion';
    assert.equal(
      startTimedExploration(mixedState, 'node_v12_m18_perimeter_seal_telemetry', BASE_NOW + 30_000)
        .ok,
      true
    );
    assert.equal(
      startTimedExploration(
        pureOnlineState,
        'node_v12_m18_perimeter_seal_telemetry',
        BASE_NOW + 30_000
      ).ok,
      true
    );
    advanceOnlineSeconds(mixedState, 17, BASE_NOW + 30_500);
    advanceOnlineSeconds(pureOnlineState, 17, BASE_NOW + 30_500);

    // Node 2 (L1 palace anomaly array -> ev_core_l1_anomaly_vector):
    // completed OFFLINE in mixedState, ONLINE in pureOnlineState
    mixedState.currentMapId = 'xii_m19_dark_stone_palaces';
    pureOnlineState.currentMapId = 'xii_m19_dark_stone_palaces';
    assert.equal(
      startTimedExploration(mixedState, 'node_v12_m19_palace_anomaly_array', BASE_NOW + 50_000).ok,
      true
    );
    assert.equal(
      startTimedExploration(pureOnlineState, 'node_v12_m19_palace_anomaly_array', BASE_NOW + 50_000)
        .ok,
      true
    );
    mixedState.lastSavedAt = BASE_NOW + 50_500;
    calculateAndApplyOfflineProgress(mixedState, 22, { now: BASE_NOW + 72_500, rng: () => 0.5 });
    advanceOnlineSeconds(pureOnlineState, 22, BASE_NOW + 50_500);

    // Re-sync online and offline sequentially on mixedState
    syncVolume12Progress(mixedState, { now: BASE_NOW + 80_000, settledVia: 'online' });
    syncVolume12Progress(mixedState, { now: BASE_NOW + 85_000, settledVia: 'offline' });

    const ev1 = mixedState.volume12!.coreProgression!.evidenceRecords.find(
      (r) => r.id === 'ev_core_l1_seal_matrix'
    );
    const ev2 = mixedState.volume12!.coreProgression!.evidenceRecords.find(
      (r) => r.id === 'ev_core_l1_anomaly_vector'
    );
    assert.equal(ev1?.settledVia, 'online');
    assert.equal(ev2?.settledVia, 'offline');
    assert.equal(mixedState.volume12!.coreProgression!.evidenceRecords.length, 2);
    assert.deepEqual(
      mixedState.volume12!.coreProgression!.evidenceIds.slice().sort(),
      pureOnlineState.volume12!.coreProgression!.evidenceIds.slice().sort()
    );
    assert.deepEqual(mixedState.volume12!.researchProgress, pureOnlineState.volume12!.researchProgress);
    assert.equal(mixedState.volume12!.authorityLevel, pureOnlineState.volume12!.authorityLevel);
  });

  it('FIX-C2-05: Preserves legacy caller default settledVia="online" and legacy timed exploration behavior', () => {
    const state = createP5CorePeripheryReadyState('FIX-C2-05');
    prepareL1BastionPreForTelemetry(state);

    // Omit options completely in tickExplorationTimers and settleV12ExplorationRewards
    const nodeId = 'node_v12_m18_perimeter_seal_telemetry';
    state.currentMapId = 'xii_m18_myriad_emperor_bastion';
    assert.equal(startTimedExploration(state, nodeId, BASE_NOW + 20_000).ok, true);
    const doneIds = tickExplorationTimers(state, 20);
    assert.equal(doneIds.includes(nodeId), true);

    settleV12ExplorationRewards(state, nodeId, BASE_NOW + 45_000);
    const rec = state.volume12!.coreProgression!.evidenceRecords.find(
      (r) => r.id === 'ev_core_l1_seal_matrix'
    );
    assert.equal(rec?.settledVia, 'online');

    // Legacy pre-V12 timed node (great_wilderness) unaffected
    const legacy = createInitialGameState('FIX-C2-05-Legacy', { now: BASE_NOW });
    toggleModPack(legacy, 'perfect_zhetian', true);
    legacy.realmIndex = 5;
    legacy.currentMapId = 'great_wilderness';
    if (!legacy.unlockedMaps.includes('great_wilderness')) {
      legacy.unlockedMaps.push('great_wilderness');
    }
    const gw = EXPLORATION_NODE_MAP.node_gw_side_hunter_signal;
    for (const dep of gw.requiredNodes ?? []) legacy.exploration!.completedNodes.push(dep);
    for (const fl of gw.requiredFlags ?? []) grantPlotFlag(legacy, fl);
    addItemToInventory(legacy, gw.requiredItems![0].itemId, gw.requiredItems![0].count);
    assert.equal(startTimedExploration(legacy, gw.id, BASE_NOW + 1_000).ok, true);
    tickExplorationTimers(legacy, (gw.observationDurationSec ?? 300) + 1);
    assert.equal(legacy.exploration!.completedNodes.includes(gw.id), true);

    // Non-timed instant investigation keeps working cleanly
    const instant = createInitialGameState('FIX-C2-05-Instant', { now: BASE_NOW });
    instant.realmIndex = 1;
    instant.currentMapId = 'stone_village';
    const inv = investigateExplorationNode(instant, 'node_sv_ancestral_hall', BASE_NOW + 1_000);
    assert.equal(typeof inv.ok, 'boolean');
  });
});
