import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { VOLUME12_NODES, VOLUME12_PUZZLES } from './data/volume12WorldData';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { GameState } from './types';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { advanceGame } from './systems/engine';
import {
  investigateExplorationNode,
  isNodePrereqMet,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
import { createInitialGameState } from './systems/saveSystem';
import {
  advanceV12AuthorityLevel,
  enterVolume12,
  getV12CoreAndNetherworldOverview,
  recordV12ResearchSource,
  settleV12ExplorationRewards,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';

const BASE_NOW = 1_700_050_000_000;

function createFixTestP6StateMissingNetherworldBoss(label: string): GameState {
  const state = createInitialGameState(label, { now: BASE_NOW });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  const entered = enterVolume12(state, BASE_NOW + 1_000);
  assert.equal(entered.ok, true, `enterVolume12 failed: ${entered.message}`);

  // Legal P6 foundation (includes L1 4 nodes + core palace boss + dao >= 90)
  testPrepareV12AuthorityEvidenceUpTo(state, 'P6');

  for (const mId of [
    'xii_h01_netherworld_ancient_gate',
    'xii_h02_dead_heavenly_city',
    'xii_h03_corpse_transport_passage',
    'xii_h04_samsara_source_chamber',
    'xii_m18_myriad_emperor_bastion',
    'xii_m19_dark_stone_palaces',
    'xii_m20_ancestor_slumber_court',
    'xii_m21_plateau_consciousness_abyss',
  ]) {
    if (!state.unlockedMaps.includes(mId)) {
      state.unlockedMaps.push(mId);
    }
  }
  syncUnlockedMaps(state);

  // H01..H04 nodes + puzzle completed, flag_v12_netherworld_evidence_verified present,
  // but v12_boss_netherworld_sovereign is strictly absent from defeatedBosses!
  for (const [nodeId, mapId] of [
    ['node_v12_h01_gate_survey', 'xii_h01_netherworld_ancient_gate'],
    ['node_v12_h02_legion_roster', 'xii_h02_dead_heavenly_city'],
    ['node_v12_h03_transport_pipeline', 'xii_h03_corpse_transport_passage'],
  ] as const) {
    if (!state.exploration!.completedNodes.includes(nodeId)) {
      state.currentMapId = mapId;
      const startRes = startTimedExploration(state, nodeId, BASE_NOW + 2_000);
      if (startRes.ok) {
        tickExplorationTimers(state, 120);
      } else {
        const inv = investigateExplorationNode(state, nodeId, BASE_NOW + 2_000);
        assert.equal(inv.ok, true, `Expected ${nodeId} to complete: ${inv.message}`);
      }
    }
    assert.equal(
      state.exploration!.completedNodes.includes(nodeId),
      true,
      `Prerequisite ${nodeId} must be completed`
    );
  }

  state.currentMapId = 'xii_h04_samsara_source_chamber';
  if (!state.exploration!.completedNodes.includes('node_v12_h04_decode_revival_proof')) {
    const puz = VOLUME12_PUZZLES.puz_v12_netherworld_archive_decode;
    for (const st of puz.stages) {
      const attempt = submitPuzzleAttempt(state, puz.id, [...st.solution]);
      assert.equal(attempt.ok, true, `Netherworld puzzle stage failed: ${attempt.message}`);
    }
  }
  assert.equal(
    state.exploration!.completedNodes.includes('node_v12_h04_decode_revival_proof'),
    true,
    'node_v12_h04_decode_revival_proof must be completed'
  );
  grantPlotFlag(state, 'flag_v12_netherworld_evidence_verified');
  state.defeatedBosses = state.defeatedBosses.filter(
    (id) => id !== 'v12_boss_netherworld_sovereign'
  );
  state.exploration!.completedNodes = state.exploration!.completedNodes.filter(
    (id) => id !== 'node_v12_h04_netherworld_core_conduit'
  );
  state.lore.plotFlags = state.lore.plotFlags.filter(
    (f) => f !== 'flag_v12_netherworld_returned_to_core'
  );

  syncVolume12Progress(state, BASE_NOW + 3_000);
  assert.equal(state.volume12?.authorityLevel, 'P6');
  assert.equal(state.defeatedBosses.includes('v12_boss_netherworld_sovereign'), false);
  return state;
}

function advanceOnlineSeconds(state: GameState, totalSec: number, stepSec = 0.5): void {
  const steps = Math.ceil(totalSec / stepSec);
  for (let i = 0; i < steps; i += 1) {
    advanceGame(state, stepSec, {
      now: BASE_NOW + 5_000 + Math.round((i + 1) * stepSec * 1000),
    });
  }
}

describe('Stage XII-BATCH4-C-FIX-01: Timed Exploration Boss/Kill Prereq Hardening', () => {
  it('FIX-C-01: Rejects injected activeTimer for node_v12_h04_netherworld_core_conduit at P6 when Sovereign Boss is missing', () => {
    const state = createFixTestP6StateMissingNetherworldBoss('FIX-C-01');
    const conduitId = 'node_v12_h04_netherworld_core_conduit';
    const conduitDef = EXPLORATION_NODE_MAP[conduitId];
    assert.equal(conduitDef.requiredDefeatedBossId, 'v12_boss_netherworld_sovereign');

    // Also confirm startTimedExploration refuses without boss
    const startTry = startTimedExploration(state, conduitId, BASE_NOW + 4_000);
    assert.equal(startTry.ok, false);

    // Directly inject nearly-finished timer into activeTimers
    state.exploration!.activeTimers![conduitId] = {
      nodeId: conduitId,
      startedAt: BASE_NOW + 4_000,
      durationSec: conduitDef.observationDurationSec ?? 20,
      elapsedSec: (conduitDef.observationDurationSec ?? 20) - 0.5,
    };

    // Drive through real online tick path
    advanceOnlineSeconds(state, 2);

    assert.equal(
      state.exploration!.activeTimers![conduitId],
      undefined,
      'Unauthorized timer must be stripped when completing/ticking'
    );
    assert.equal(state.exploration!.completedNodes.includes(conduitId), false);
    assert.equal(state.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core'), false);
    assert.equal(
      state.volume12?.coreProgression?.evidenceIds.includes('ev_netherworld_core_return_sync'),
      false
    );
    assert.equal(
      state.volume12?.coreProgression?.evidenceRecords.some(
        (r) => r.id === 'ev_netherworld_core_return_sync'
      ),
      false
    );

    const overview = getV12CoreAndNetherworldOverview(state);
    assert.equal(overview.netherworld.coreReturnVerified, false);
    assert.notEqual(state.volume12?.netherworldDarkLine?.stage, 'returned_to_core');
    assert.notEqual(overview.netherworld.stage, 'returned_to_core');
    assert.equal(state.volume12?.authorityLevel, 'P6');
    assert.equal(advanceV12AuthorityLevel(state).advanced, false);
  });

  it('FIX-C-02: Completes node_v12_h04_netherworld_core_conduit normally once Sovereign Boss is legitimately defeated, with idempotent evidence', () => {
    const state = createFixTestP6StateMissingNetherworldBoss('FIX-C-02');
    const conduitId = 'node_v12_h04_netherworld_core_conduit';
    testRecordV12CombatVictory(state, 'v12_boss_netherworld_sovereign', BASE_NOW + 4_000);

    state.currentMapId = 'xii_h04_samsara_source_chamber';
    const started = startTimedExploration(state, conduitId, BASE_NOW + 4_500);
    assert.equal(started.ok, true, started.message);

    advanceOnlineSeconds(state, 22);

    assert.equal(state.exploration!.completedNodes.includes(conduitId), true);
    assert.equal(state.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core'), true);
    const overview = getV12CoreAndNetherworldOverview(state);
    assert.equal(overview.netherworld.coreReturnVerified, true);
    assert.equal(state.volume12?.netherworldDarkLine?.stage, 'returned_to_core');

    const syncEv =
      state.volume12?.coreProgression?.evidenceRecords.filter(
        (r) => r.id === 'ev_netherworld_core_return_sync'
      ) ?? [];
    assert.equal(syncEv.length, 1);

    // Repeat timer/reward/sync passes must never duplicate evidence
    tickExplorationTimers(state, 30);
    settleV12ExplorationRewards(state, conduitId, BASE_NOW + 40_000);
    syncVolume12Progress(state, BASE_NOW + 45_000);
    const syncEvAfter =
      state.volume12?.coreProgression?.evidenceRecords.filter(
        (r) => r.id === 'ev_netherworld_core_return_sync'
      ) ?? [];
    assert.equal(syncEvAfter.length, 1);
  });

  it('FIX-C-03: Enforces strict online (advanceGame) vs offline (calculateAndApplyOfflineProgress) parity for missing vs defeated boss', () => {
    const conduitId = 'node_v12_h04_netherworld_core_conduit';
    const dur = EXPLORATION_NODE_MAP[conduitId].observationDurationSec ?? 20;

    // 1) Missing boss -> BOTH real online advanceGame and real offline calculateAndApplyOfflineProgress block injected timer
    const onlineBlocked = createFixTestP6StateMissingNetherworldBoss('FIX-C-03-Online-Block');
    const offlineBlocked = createFixTestP6StateMissingNetherworldBoss('FIX-C-03-Offline-Block');
    for (const st of [onlineBlocked, offlineBlocked]) {
      st.exploration!.activeTimers![conduitId] = {
        nodeId: conduitId,
        startedAt: BASE_NOW + 4_000,
        durationSec: dur,
        elapsedSec: dur - 0.5,
      };
    }

    advanceOnlineSeconds(onlineBlocked, 2);
    offlineBlocked.lastSavedAt = BASE_NOW + 4_500;
    calculateAndApplyOfflineProgress(offlineBlocked, 30, { now: BASE_NOW + 34_500, rng: () => 0.5 });

    for (const [label, st] of [
      ['online', onlineBlocked],
      ['offline', offlineBlocked],
    ] as const) {
      assert.equal(st.exploration!.activeTimers![conduitId], undefined, `${label} timer cleaned`);
      assert.equal(st.exploration!.completedNodes.includes(conduitId), false, `${label} node blocked`);
      assert.equal(
        st.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core'),
        false,
        `${label} flag blocked`
      );
      assert.equal(
        st.volume12?.coreProgression?.evidenceIds.includes('ev_netherworld_core_return_sync'),
        false,
        `${label} evidence blocked`
      );
      assert.notEqual(st.volume12?.netherworldDarkLine?.stage, 'returned_to_core');
      assert.equal(st.volume12?.authorityLevel, 'P6');
    }

    // 2) Legitimate Sovereign Boss defeat -> BOTH online advanceGame & offline calculateAndApplyOfflineProgress complete conduit cleanly
    const onlineOk = createFixTestP6StateMissingNetherworldBoss('FIX-C-03-Online-Ok');
    const offlineOk = createFixTestP6StateMissingNetherworldBoss('FIX-C-03-Offline-Ok');
    for (const st of [onlineOk, offlineOk]) {
      testRecordV12CombatVictory(st, 'v12_boss_netherworld_sovereign', BASE_NOW + 4_000);
      st.currentMapId = 'xii_h04_samsara_source_chamber';
      const startRes = startTimedExploration(st, conduitId, BASE_NOW + 4_500);
      assert.equal(startRes.ok, true, startRes.message);
    }

    advanceOnlineSeconds(onlineOk, dur + 2);
    offlineOk.lastSavedAt = BASE_NOW + 4_500;
    calculateAndApplyOfflineProgress(offlineOk, dur + 5, {
      now: BASE_NOW + 4_500 + (dur + 5) * 1000,
      rng: () => 0.5,
    });

    assert.equal(onlineOk.exploration!.completedNodes.includes(conduitId), true);
    assert.equal(offlineOk.exploration!.completedNodes.includes(conduitId), true);
    assert.equal(onlineOk.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core'), true);
    assert.equal(offlineOk.lore.plotFlags.includes('flag_v12_netherworld_returned_to_core'), true);
    assert.equal(onlineOk.volume12?.netherworldDarkLine?.stage, 'returned_to_core');
    assert.equal(offlineOk.volume12?.netherworldDarkLine?.stage, 'returned_to_core');

    const onlineRecs = onlineOk.volume12!.coreProgression!.evidenceRecords.filter(
      (r) => r.id === 'ev_netherworld_core_return_sync'
    );
    const offlineRecs = offlineOk.volume12!.coreProgression!.evidenceRecords.filter(
      (r) => r.id === 'ev_netherworld_core_return_sync'
    );
    assert.equal(onlineRecs.length, 1);
    assert.equal(offlineRecs.length, 1);
    assert.deepEqual(
      onlineOk.volume12!.coreProgression!.evidenceIds.slice().sort(),
      offlineOk.volume12!.coreProgression!.evidenceIds.slice().sort()
    );

    // Repeat offline settlement & repeat online advance do NOT duplicate evidence
    advanceOnlineSeconds(onlineOk, 5);
    offlineOk.lastSavedAt = BASE_NOW + 100_000;
    calculateAndApplyOfflineProgress(offlineOk, 60, { now: BASE_NOW + 160_000, rng: () => 0.5 });

    assert.equal(
      onlineOk.volume12!.coreProgression!.evidenceRecords.filter(
        (r) => r.id === 'ev_netherworld_core_return_sync'
      ).length,
      1
    );
    assert.equal(
      offlineOk.volume12!.coreProgression!.evidenceRecords.filter(
        (r) => r.id === 'ev_netherworld_core_return_sync'
      ).length,
      1
    );
  });

  it('FIX-C-04: Preserves item consumption on start without re-checking at completion, legacy nodes, and Batch4-C L1/L2/L3 + P7 gating', () => {
    // 1) Legacy timed node consuming requiredItems upfront finishes cleanly even when inventory hits 0
    const legacyState = createInitialGameState('FIX-C-04-Legacy', { now: BASE_NOW });
    toggleModPack(legacyState, 'perfect_zhetian', true);
    legacyState.realmIndex = 5;
    legacyState.currentMapId = 'great_wilderness';
    if (!legacyState.unlockedMaps.includes('great_wilderness')) {
      legacyState.unlockedMaps.push('great_wilderness');
    }
    const gwNode = EXPLORATION_NODE_MAP.node_gw_side_hunter_signal;
    for (const dep of gwNode.requiredNodes ?? []) {
      legacyState.exploration!.completedNodes.push(dep);
    }
    for (const fl of gwNode.requiredFlags ?? []) {
      grantPlotFlag(legacyState, fl);
    }
    const reqItem = gwNode.requiredItems![0];
    addItemToInventory(legacyState, reqItem.itemId, reqItem.count);
    const startLegacy = startTimedExploration(legacyState, gwNode.id, BASE_NOW + 1_000);
    assert.equal(startLegacy.ok, true, startLegacy.message);
    assert.equal(
      getItemCount(legacyState, reqItem.itemId),
      0,
      'Item must be consumed upfront at timer start'
    );
    tickExplorationTimers(legacyState, (gwNode.observationDurationSec ?? 300) + 1);
    assert.equal(
      legacyState.exploration!.completedNodes.includes(gwNode.id),
      true,
      'Upfront-consumed item must NOT be required again upon timer completion'
    );

    // 2) Unit verification of isNodePrereqMet with ignoreItems: ignores items but still requires boss
    const syntheticNode = {
      ...EXPLORATION_NODE_MAP.node_v12_h04_netherworld_core_conduit,
      requiredItems: [{ itemId: reqItem.itemId, count: 1 }],
    };
    const p6NoBoss = createFixTestP6StateMissingNetherworldBoss('FIX-C-04-SplitOpt');
    assert.equal(getItemCount(p6NoBoss, reqItem.itemId), 0);
    const checkWithoutBoss = isNodePrereqMet(p6NoBoss, syntheticNode, {
      ignoreItems: true,
      ignoreOnMap: true,
    });
    assert.equal(checkWithoutBoss.ok, false);
    assert.ok(
      checkWithoutBoss.missingReasons.some((r) => r.includes('轮回镇魂帝') || r.includes('击败')),
      `Expected boss missing reason, got: ${JSON.stringify(checkWithoutBoss.missingReasons)}`
    );
    testRecordV12CombatVictory(p6NoBoss, 'v12_boss_netherworld_sovereign', BASE_NOW + 4_000);
    const checkWithBossNoItem = isNodePrereqMet(p6NoBoss, syntheticNode, {
      ignoreItems: true,
      ignoreOnMap: true,
    });
    assert.equal(
      checkWithBossNoItem.ok,
      true,
      `ignoreItems should ignore consumed item once boss is defeated: ${JSON.stringify(checkWithBossNoItem.missingReasons)}`
    );

    // 3) Ordinary V12 timed node & Batch4-C L1/L2/L3 chain + P7 gate remain intact
    const flowState = createInitialGameState('FIX-C-04-V12Flow', { now: BASE_NOW });
    toggleModPack(flowState, 'perfect_zhetian', true);
    flowState.realmIndex = 29;
    flowState.stage = 'immortal';
    flowState.spiritRoot.awakened = true;
    grantPlotFlag(flowState, 'flag_v11_volume_completed');
    syncUnlockedMaps(flowState);
    assert.equal(enterVolume12(flowState, BASE_NOW + 1_000).ok, true);
    flowState.currentMapId = 'xii_m01_wan_hun_ferry';
    assert.equal(startTimedExploration(flowState, 'node_v12_m01_ferry_anomaly', BASE_NOW + 2_000).ok, true);
    tickExplorationTimers(flowState, 5);
    assert.equal(flowState.exploration!.completedNodes.includes('node_v12_m01_ferry_anomaly'), true);

    // Complete L1/L2 + H04 conduit legitimately and verify L3 severed vein stays blocked until P7, then works at P7
    const coreState = createFixTestP6StateMissingNetherworldBoss('FIX-C-04-L1L2L3');
    testRecordV12CombatVictory(coreState, 'v12_boss_netherworld_sovereign', BASE_NOW + 4_000);
    // L1 telemetry & anomaly already in P6 foundation; verify L2 cross-verify completes after H04 conduit
    coreState.currentMapId = 'xii_h04_samsara_source_chamber';
    assert.equal(
      startTimedExploration(coreState, 'node_v12_h04_netherworld_core_conduit', BASE_NOW + 4_500).ok,
      true
    );
    advanceOnlineSeconds(coreState, 22);

    coreState.currentMapId = 'xii_m20_ancestor_slumber_court';
    if (!coreState.exploration!.completedNodes.includes('node_v12_m20_revival_circuit_study')) {
      const stM20 = startTimedExploration(coreState, 'node_v12_m20_revival_circuit_study', BASE_NOW + 30_000);
      if (stM20.ok) {
        advanceOnlineSeconds(coreState, (EXPLORATION_NODE_MAP.node_v12_m20_revival_circuit_study.observationDurationSec ?? 60) + 2);
      } else {
        assert.equal(investigateExplorationNode(coreState, 'node_v12_m20_revival_circuit_study', BASE_NOW + 30_000).ok, true);
      }
    }
    coreState.currentMapId = 'xii_m21_plateau_consciousness_abyss';
    if (!coreState.exploration!.completedNodes.includes('node_v12_m21_consciousness_spectrum')) {
      const stM21 = startTimedExploration(coreState, 'node_v12_m21_consciousness_spectrum', BASE_NOW + 31_000);
      if (stM21.ok) {
        advanceOnlineSeconds(coreState, (EXPLORATION_NODE_MAP.node_v12_m21_consciousness_spectrum.observationDurationSec ?? 60) + 2);
      } else {
        assert.equal(investigateExplorationNode(coreState, 'node_v12_m21_consciousness_spectrum', BASE_NOW + 31_000).ok, true);
      }
    }
    assert.equal(
      startTimedExploration(coreState, 'node_v12_m21_deep_vein_cross_verify', BASE_NOW + 32_000)
        .ok,
      true
    );
    advanceOnlineSeconds(coreState, 22);
    assert.equal(
      coreState.exploration!.completedNodes.includes('node_v12_m21_deep_vein_cross_verify'),
      true
    );

    // Before P7 granted, L3 severed vein topology is blocked even if injected into activeTimers
    const l3Id = 'node_v12_m21_severed_vein_topology';
    assert.equal(coreState.volume12?.authorityLevel, 'P6');
    assert.equal(startTimedExploration(coreState, l3Id, BASE_NOW + 60_000).ok, false);
    coreState.exploration!.activeTimers![l3Id] = {
      nodeId: l3Id,
      startedAt: BASE_NOW + 60_000,
      durationSec: 25,
      elapsedSec: 24.5,
    };
    advanceOnlineSeconds(coreState, 2);
    assert.equal(coreState.exploration!.completedNodes.includes(l3Id), false);
    assert.equal(coreState.exploration!.activeTimers![l3Id], undefined);

    // Advance legitimately to P7 (add missing ch6 quests & research/dao sources)
    for (const qId of [
      'q_v12_ch6_01_bastion',
      'q_v12_ch6_02_stone_palaces',
      'q_v12_ch6_03_slumber_court',
      'q_v12_ch6_04_consciousness_abyss',
      'q_v12_h04_samsara_source',
    ]) {
      coreState.quests[qId] = { questId: qId, status: 'claimed', progress: [1] };
    }
    for (const fl of ['flag_v12_ch6_core_complete', 'flag_v12_revival_research_done']) {
      grantPlotFlag(coreState, fl);
    }
    for (const rs of [
      'res_con_m10_fog_obs',
      'res_con_m13_huang_proj',
      'res_con_m18_legion_audit',
      'res_con_m19_palaces_survey',
      'res_con_m21_spectrum',
      'res_con_q_ch6_04',
      'res_pri_m05_illusion',
      'res_pri_m14_sampling',
      'res_pri_anlan_jidao',
      'res_rev_h01_gate',
      'res_rev_h03_pipeline',
      'res_rev_h04_decode',
      'res_rev_puz_netherworld',
      'res_rev_m20_circuit',
      'res_rev_q_ch6_03',
    ]) {
      recordV12ResearchSource(coreState, rs);
    }
    testPrepareV12AuthorityEvidenceUpTo(coreState, 'P7');
    syncVolume12Progress(coreState, BASE_NOW + 70_000);
    assert.equal(coreState.volume12?.authorityLevel, 'P7');

    // Now L3 severed vein topology completes cleanly at P7 (and never grants P8)
    assert.equal(startTimedExploration(coreState, l3Id, BASE_NOW + 71_000).ok, true);
    advanceOnlineSeconds(coreState, 27);
    assert.equal(coreState.exploration!.completedNodes.includes(l3Id), true);
    assert.equal(coreState.volume12?.authorityLevel, 'P7');
    assert.equal(VOLUME12_NODES.length, 34 + 15 + 15 + 15); // + soul river + emperor tomb + four poles
  });
});
