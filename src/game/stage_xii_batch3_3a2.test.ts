import { finishPriorSoulQuest } from './testHelpers/soulRiverPrereqs';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import { REALMS } from './data/realms';
import {
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_AUTHORITY_LEVELS,
  VOLUME12_AUTHORITY_ORDER,
  VOLUME12_AUTHORITY_SPECS,
  VOLUME12_NODES,
  VOLUME12_PUZZLES,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import {
  interactNpcForExploration,
  investigateExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION, migrateModSaveBucket } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  canAcceptQuest,
  claimQuestReward,
  interactNpcForQuest,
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
  attemptV12R29InternalBreakthrough,
  canTravelVolume12Map,
  checkV12AltarAuthority,
  checkV12NextAuthorityUnlock,
  checkV12OperationAuthority,
  checkV12R29InternalBreakthrough,
  cloneVolume12State,
  createDefaultVolume12State,
  enterVolume12,
  getV12AuthorityOverview,
  getV12ResearchActionStatus,
  recordV12CombatVictory,
  recordV12DaoTraceSource,
  reconcileV12AuthorityProgress,
  setV12AuthorityLevel,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
  testSetV12DaoTraceInsight,
  testSetV12ResearchTrackProgress,
} from './testHelpers/v12TestHelpers';
import { GameState } from './types';

function installMockStorage(): void {
  const store = new Map<string, string>();
  const mock = {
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
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mock,
    configurable: true,
    writable: true,
  });
}

function createV12Actor(name = '3A2验证者'): GameState {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.cultivationXp = 1.0e24;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  const entered = enterVolume12(state);
  assert.equal(entered.ok, true);
  return state;
}

function completeNodeLegit(state: GameState, nodeId: string): void {
  finishPriorSoulQuest(state, nodeId);
  const node = VOLUME12_NODES.find((n) => n.id === nodeId);
  assert.ok(node, `Missing node ${nodeId}`);
  if (!state.unlockedMaps.includes(node.mapId)) {
    state.unlockedMaps.push(node.mapId);
  }
  state.currentMapId = node.mapId;
  if (state.exploration.completedNodes.includes(nodeId)) return;
  if (node.puzzleId) {
    const puz = VOLUME12_PUZZLES[node.puzzleId];
    assert.ok(puz);
    for (let i = 0; i < puz.stages.length; i += 1) {
      const r = submitPuzzleAttempt(state, node.puzzleId, puz.stages[i].solution);
      assert.equal(r.ok, true, `Puzzle ${node.puzzleId} failed: ${r.message}`);
    }
  } else if (node.targetNpcId) {
    const r = interactNpcForExploration(state, node.targetNpcId, nodeId, 'complete_dialogue');
    assert.equal(r.ok, true, `NPC node ${nodeId} failed: ${r.message}`);
  } else {
    const r = investigateExplorationNode(state, nodeId);
    if (!r.ok) {
      const started = startTimedExploration(state, nodeId, 1_000_000);
      assert.equal(started.ok, true, `Node ${nodeId} failed: ${r.message} / ${started.message}`);
    }
    if (!state.exploration.completedNodes.includes(nodeId)) {
      tickExplorationTimers(state, 300_000);
    }
  }
  assert.equal(state.exploration.completedNodes.includes(nodeId), true);
}

function claimQuestLegit(state: GameState, questId: string): void {
  if (!state.quests[questId]) {
    const okAccept = acceptQuest(state, questId, { bypassPrereqs: true });
    assert.equal(okAccept, true, `Failed to accept ${questId}`);
  }
  state.quests[questId].status = 'completed';
  const res = claimQuestReward(state, questId);
  assert.equal(res.ok, true, `claimQuestReward failed for ${questId}: ${res.reason}`);
}

describe('Stage XII-BATCH3-3A2: P0-P10 Authority State Machine & Execution-Layer Authorization', () => {
  it('3A2-A-01: Defines complete P0-P10 table, locks setV12AuthorityLevel in production, rejects skips/downgrades, and enforces +1 idempotent transitions', () => {
    assert.equal(VOLUME12_AUTHORITY_LEVELS.length, 11);
    for (let i = 0; i < VOLUME12_AUTHORITY_LEVELS.length; i += 1) {
      const lvl = VOLUME12_AUTHORITY_LEVELS[i];
      const spec = VOLUME12_AUTHORITY_SPECS[lvl];
      assert.ok(spec);
      assert.equal(spec.code, lvl);
      assert.equal(spec.order, i);
      assert.equal(VOLUME12_AUTHORITY_ORDER[lvl], i);
      assert.ok(spec.title.length > 0);
      assert.ok(spec.grantedCapabilities.length > 0);
      assert.ok(spec.evidenceSummary.length > 0);
      assert.ok(spec.denialReason.length > 0);
      assert.equal(spec.prerequisiteLevel, i === 0 ? null : VOLUME12_AUTHORITY_LEVELS[i - 1]);
    }

    const state = createV12Actor('状态机严格单向');
    assert.equal(state.volume12?.authorityLevel, 'P0');

    // 1. Production setV12AuthorityLevel locked against ALL inputs & option spoofs
    for (const target of ['P1', 'P5', 'P10', 'P99', null, undefined]) {
      const direct = (setV12AuthorityLevel as unknown as (s: GameState, v: unknown, o?: unknown) => { ok: boolean; level: string })(
        state,
        target,
        { caller: 'ui', force: true }
      );
      assert.equal(direct.ok, false);
      assert.equal(direct.level, 'P0');
      assert.equal(state.volume12?.authorityLevel, 'P0');
    }

    // 2. Unmet evidence fails closed cleanly with zero mutation
    const unmet = advanceV12AuthorityLevel(state);
    assert.equal(unmet.ok, false);
    assert.equal(unmet.advanced, false);
    assert.equal(unmet.currentLevel, 'P0');
    assert.equal(unmet.nextLevel, 'P1');
    assert.ok(unmet.unmetReasons.length >= 1);

    // 3. Reject attempting to pass targetLevel override even when evidence for P1+P2 exists
    testPrepareV12AuthorityEvidenceUpTo(state, 'P0');
    grantPlotFlag(state, 'flag_v12_ch1_channel_complete');
    grantPlotFlag(state, 'flag_v12_ch2_channel_complete');
    grantPlotFlag(state, 'flag_v12_ch3_channel_complete');
    state.exploration.completedNodes.push(
      'node_v12_m01_ferry_anomaly',
      'node_v12_m02_wushi_sword_trace',
      'node_v12_m03_counterflow_array',
      'node_v12_m04_tomb_survey',
      'node_v12_m05_illusion_guard',
      'node_v12_m06_duande_counsel',
      'node_v12_m07_east_pole_flow',
      'node_v12_m08_epoch_warning',
      'node_v12_m09_sever_four_chains'
    );
    state.defeatedBosses.push(
      'v12_boss_soul_river_emperor',
      'v12_boss_tomb_coffin_emperor',
      'v12_boss_four_poles_emperor'
    );
    for (const sid of [
      'dao_node_m01',
      'dao_node_m02',
      'dao_node_m03',
      'dao_boss_soul_river',
      'dao_ch1_complete',
      'dao_node_m04',
      'dao_node_m05',
      'dao_node_m06',
      'dao_boss_tomb_coffin',
      'dao_ch2_complete',
      'dao_node_m07',
      'dao_node_m08',
      'dao_node_m09',
      'dao_boss_four_poles',
      'dao_ch3_complete',
    ]) {
      recordV12DaoTraceSource(state, sid);
    }

    const skipAttempt = (advanceV12AuthorityLevel as unknown as (
      s: GameState,
      o: { targetLevel: string }
    ) => ReturnType<typeof advanceV12AuthorityLevel>)(state, { targetLevel: 'P2' });
    assert.equal(skipAttempt.ok, false);
    assert.equal(skipAttempt.advanced, false);
    assert.equal(state.volume12?.authorityLevel, 'P0');

    // 4. Even when P1+P2 evidence both hold, each advanceV12AuthorityLevel transitions STRICTLY +1
    const step1 = advanceV12AuthorityLevel(state);
    assert.equal(step1.ok, true);
    assert.equal(step1.advanced, true);
    assert.equal(step1.previousLevel, 'P0');
    assert.equal(step1.currentLevel, 'P1');

    const step2 = advanceV12AuthorityLevel(state);
    assert.equal(step2.ok, true);
    assert.equal(step2.advanced, true);
    assert.equal(step2.previousLevel, 'P1');
    assert.equal(step2.currentLevel, 'P2');

    // P3 unmet -> stops cleanly at P2 (no skip, no downgrade)
    const step3 = advanceV12AuthorityLevel(state);
    assert.equal(step3.ok, false);
    assert.equal(step3.currentLevel, 'P2');

    // 5. At P10, repeated calls are idempotent and never exceed P10 or downgrade
    const maxState = createV12Actor('满权能幂等');
    testPrepareV12AuthorityEvidenceUpTo(maxState, 'P10');
    assert.equal(maxState.volume12?.authorityLevel, 'P10');
    const idem1 = advanceV12AuthorityLevel(maxState);
    const idem2 = advanceV12AuthorityLevel(maxState);
    assert.equal(idem1.ok, true);
    assert.equal(idem1.advanced, false);
    assert.equal(idem1.currentLevel, 'P10');
    assert.equal(idem1.nextLevel, null);
    assert.equal(idem2.ok, true);
    assert.equal(idem2.currentLevel, 'P10');
  });

  it('3A2-B-01: Executes pure zero-cheat P0->P10 end-to-end walkthrough verifying non-circular dependency DAG', () => {
    const state = createV12Actor('零作弊通关');
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 400);
    assert.equal(state.volume12?.authorityLevel, 'P0');

    // Ch1 -> P1
    completeNodeLegit(state, 'node_v12_m01_ferry_anomaly');
    completeNodeLegit(state, 'node_v12_m02_wushi_sword_trace');
    completeNodeLegit(state, 'node_v12_m03_counterflow_array');
    testRecordV12CombatVictory(state, 'v12_boss_soul_river_emperor');
    claimQuestLegit(state, 'q_v12_ch1_03_counterflow_abyss');
    assert.equal(state.volume12?.authorityLevel, 'P1', 'Completing 1st channel should advance P0 -> P1');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'xiandi_refined at P1');

    // Ch2 + Ch3 -> P2
    completeNodeLegit(state, 'node_v12_m04_tomb_survey');
    completeNodeLegit(state, 'node_v12_m05_illusion_guard');
    completeNodeLegit(state, 'node_v12_m06_duande_counsel');
    testRecordV12CombatVictory(state, 'v12_boss_tomb_coffin_emperor');
    claimQuestLegit(state, 'q_v12_ch2_03_coffin_cavern');

    completeNodeLegit(state, 'node_v12_m07_east_pole_flow');
    completeNodeLegit(state, 'node_v12_m08_epoch_warning');
    completeNodeLegit(state, 'node_v12_m09_sever_four_chains');
    testRecordV12CombatVictory(state, 'v12_boss_four_poles_emperor');
    claimQuestLegit(state, 'q_v12_ch3_03_prison_pillar');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.authorityLevel, 'P2', 'All 3 channels -> P2');
    assert.equal(canTravelVolume12Map(state, 'xii_m10_grey_fog_border').ok, true);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'xiandi_peak');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_1 at P2');

    // Ch4 -> P3
    completeNodeLegit(state, 'node_v12_m10_grey_fog_observation');
    claimQuestLegit(state, 'q_v12_ch4_01_grey_fog');
    completeNodeLegit(state, 'node_v12_m11_sacrifice_cycle_audit');
    completeNodeLegit(state, 'node_v12_m12_yefan_henren_and_diguan');
    testRecordV12CombatVictory(state, 'v12_boss_periphery_war_emperor');
    completeNodeLegit(state, 'node_v12_m13_huang_solitary_projection');
    claimQuestLegit(state, 'q_v12_ch4_03_samsara_sea');
    claimQuestLegit(state, 'q_v12_ch4_04_huang_projection');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.authorityLevel, 'P3', 'Ch4 complete -> P3');

    // Ch5 Buffer part 1 -> P4
    completeNodeLegit(state, 'node_v12_m14_isolation_sampling');
    for (let i = 0; i < 6; i += 1) testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[i]);
    completeNodeLegit(state, 'node_v12_m15_fiend_dao_analysis');
    testRecordV12CombatVictory(state, 'v12_boss_anlan_xiandi');
    assert.equal(state.volume12?.authorityLevel, 'P4', '6 Fiends + Anlan Xiandi -> P4');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'half_2');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'half_3');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'half_4');

    // Ch5 Buffer part 2 -> Fiends 6..7 -> half_5 -> Fiends 8..9 + Anlan Jidao -> P5
    completeNodeLegit(state, 'node_v12_m16_anlan_mist_record');
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[6]);
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[7]);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'half_5');
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[8]);
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[9]);
    testRecordV12CombatVictory(state, 'v12_boss_anlan_jidao');
    completeNodeLegit(state, 'node_v12_m17_unseal_core_gate');
    claimQuestLegit(state, 'q_v12_ch5_01_infection_plain');
    claimQuestLegit(state, 'q_v12_ch5_02_ten_fiends_domain');
    claimQuestLegit(state, 'q_v12_ch5_03_anlan_severed_mt');
    claimQuestLegit(state, 'q_v12_ch5_04_slumber_gate');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.authorityLevel, 'P5', 'Ch5 complete -> P5');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'half_6 at P5');

    // Core m18..m19 + L1 calibration -> P6
    completeNodeLegit(state, 'node_v12_m18_legion_orders_audit');
    completeNodeLegit(state, 'node_v12_m18_perimeter_seal_telemetry');
    completeNodeLegit(state, 'node_v12_m19_palaces_survey');
    completeNodeLegit(state, 'node_v12_m19_palace_anomaly_array');
    testRecordV12CombatVictory(state, 'v12_boss_core_palace_emperor');
    claimQuestLegit(state, 'q_v12_ch6_01_bastion');
    claimQuestLegit(state, 'q_v12_ch6_02_stone_palaces');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.authorityLevel, 'P6', 'Core m18/m19 + L1 calibration + Core Boss -> P6');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'half_7 at P6');

    // Netherworld H01..H04 + Core Return Conduit + Core Deep m20..m21 cross-verify -> P7
    completeNodeLegit(state, 'node_v12_m20_revival_circuit_study');
    completeNodeLegit(state, 'node_v12_m20_coffin_reunion_dissection');
    claimQuestLegit(state, 'q_v12_ch6_03_slumber_court');
    completeNodeLegit(state, 'node_v12_m21_consciousness_spectrum');
    claimQuestLegit(state, 'q_v12_ch6_04_consciousness_abyss');
    completeNodeLegit(state, 'node_v12_h01_gate_survey');
    completeNodeLegit(state, 'node_v12_h02_legion_roster');
    completeNodeLegit(state, 'node_v12_h03_transport_pipeline');
    completeNodeLegit(state, 'node_v12_h04_decode_revival_proof');
    testRecordV12CombatVictory(state, 'v12_boss_netherworld_sovereign');
    claimQuestLegit(state, 'q_v12_h04_samsara_source');
    completeNodeLegit(state, 'node_v12_h04_netherworld_core_conduit');
    completeNodeLegit(state, 'node_v12_m21_deep_vein_cross_verify');
    completeNodeLegit(state, 'node_v12_m21_severed_vein_topology');
    claimQuestLegit(state, 'q_v12_ch6_05_severed_vein_survey');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.authorityLevel, 'P7', 'Core Deep + XII-H04 core return -> P7');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'half_8 at P7');

    // Dark Altar Periphery XII-22 -> P8
    completeNodeLegit(state, 'node_v12_m22_sage_assembly_altar');
    testRecordV12CombatVictory(state, 'v12_boss_anlan_altar_protector');
    claimQuestLegit(state, 'q_v12_ch7_01_altar_periphery');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.authorityLevel, 'P8', 'XII-22 complete -> P8');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'half_9 at P8');

    // L1/L2 Research + 1st Ancestor -> P9
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true);
    for (let i = 0; i < 6; i += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    for (let i = 0; i < 5; i += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
    testRecordV12CombatVictory(state, VOLUME12_ANCESTOR_BOSS_IDS[0]);
    assert.equal(state.volume12?.authorityLevel, 'P9', '1st Ancestor + >=75% research + >=130 dao -> P9');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'jidao_initial at P9');
    for (let i = 1; i < 5; i += 1) {
      testRecordV12CombatVictory(state, VOLUME12_ANCESTOR_BOSS_IDS[i]);
    }
    completeNodeLegit(state, 'node_v12_m23_revival_trace_verify');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'jidao_steady at P9');
    // At P9, Altar authority query is still denied (requires P10!)
    assert.equal(checkV12AltarAuthority(state).ok, false);
    assert.equal(checkV12AltarAuthority(state).requiredLevel, 'P10');

    // Suppress remaining Ancestors + m24 -> P10
    for (let i = 5; i < VOLUME12_ANCESTOR_BOSS_IDS.length; i += 1) {
      testRecordV12CombatVictory(state, VOLUME12_ANCESTOR_BOSS_IDS[i]);
    }
    claimQuestLegit(state, 'q_v12_ch7_02_ten_ancestors');
    completeNodeLegit(state, 'node_v12_m24_coffin_ash_probe');
    assert.equal(state.volume12?.authorityLevel, 'P10', 'All 10 Ancestors + m23/m24 + >=90% research + 150 dao -> P10');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'jidao_deep at P10');
    assert.equal(checkV12AltarAuthority(state).ok, true, 'Altar query authorized only at P10');
    assert.equal(state.realmIndex, 29);
    assert.equal(REALMS.length, 30);
    assert.equal(state.volume12?.authorityHistory?.length, 10);
  });

  it('3A2-B-02: Enforces fail-closed execution-layer checks with ZERO side effects across travel, R29, research, nodes, puzzles, quests, combat & offline', () => {
    const state = createV12Actor('越权原子拒绝');
    // Force unlock maps/quests/materials artificially to test direct execution-layer guards!
    state.unlockedMaps.push(
      'xii_h01_netherworld_ancient_gate',
      'xii_h04_samsara_source_chamber',
      'xii_m10_grey_fog_border',
      'xii_m16_jidao_severed_mountain',
      'xii_m20_ancestor_slumber_court',
      'xii_m24_primordial_ultimate_altar'
    );
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 100);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 100);
    addItemToInventory(state, 'item_v12_netherworld_broken_seal', 5);
    testSetV12DaoTraceInsight(state, 150);
    testSetV12ResearchTrackProgress(state, 'consciousness', 85);
    testSetV12ResearchTrackProgress(state, 'primordial', 85);
    testSetV12ResearchTrackProgress(state, 'revival', 85);
    state.exploration.completedNodes.push('node_v12_m20_revival_circuit_study', 'node_v12_m21_consciousness_spectrum');
    state.currentMapId = 'xii_m01_wan_hun_ferry';

    const xpBefore = state.cultivationXp;
    const l1Before = getItemCount(state, 'mat_v12_primordial_l1_fragment');
    const l2Before = getItemCount(state, 'mat_v12_primordial_l2_sample');
    const sealBefore = getItemCount(state, 'item_v12_netherworld_broken_seal');

    // 1. Map travel rejected at P0 for >=P1 maps
    assert.equal(canTravelVolume12Map(state, 'xii_h01_netherworld_ancient_gate').ok, false);
    assert.equal(canTravelVolume12Map(state, 'xii_m10_grey_fog_border').ok, false);
    assert.equal(canTravelVolume12Map(state, 'xii_m24_primordial_ultimate_altar').ok, false);

    // 2. R29 breakthrough rejected atomically (XP & materials untouched!)
    const r29Deny = attemptV12R29InternalBreakthrough(state);
    assert.equal(r29Deny.ok, false);
    assert.ok(r29Deny.unmetReasons.some((r) => r.includes('P1')));
    assert.equal(state.cultivationXp, xpBefore);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), l1Before);
    assert.equal(state.volume12?.xiandiInternalSubStage, 'entry');

    // 3. Research actions rejected atomically (no material deduction, no pct gain!)
    for (const actId of [
      'act_res_pri_l1_analysis',
      'act_res_pri_l2_analysis',
      'act_res_rev_seal_analysis',
      'act_res_con_final_synthesis',
    ]) {
      const st = getV12ResearchActionStatus(state, actId);
      assert.equal(st?.canExecute, false);
      const res = advanceV12ResearchTrack(state, actId);
      assert.equal(res.ok, false);
      assert.equal(res.delta, 0);
    }
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), l1Before);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), l2Before);
    assert.equal(getItemCount(state, 'item_v12_netherworld_broken_seal'), sealBefore);
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 85);

    // 4. Node investigation, NPC dialogue, timed exploration, puzzle attempt all fail closed
    assert.equal(investigateExplorationNode(state, 'node_v12_m10_grey_fog_observation').ok, false);
    assert.equal(investigateExplorationNode(state, 'node_v12_m24_coffin_ash_probe').ok, false);
    assert.equal(startTimedExploration(state, 'node_v12_m10_grey_fog_observation').ok, false);
    assert.equal(interactNpcForExploration(state, 'npc_v12_duande', 'node_v12_m22_sage_assembly_altar', 'complete_dialogue').ok, false);
    const puzDeny = submitPuzzleAttempt(state, 'puz_v12_netherworld_archive_decode', VOLUME12_PUZZLES.puz_v12_netherworld_archive_decode.stages[0].solution);
    assert.equal(puzDeny.ok, false);
    assert.equal(Boolean(state.exploration.puzzles.puz_v12_netherworld_archive_decode?.solved), false);

    // 5. High-tier V12 quests blocked at accept & claim
    assert.equal(canAcceptQuest(state, 'q_v12_ch4_01_grey_fog'), false);
    assert.equal(acceptQuest(state, 'q_v12_ch4_01_grey_fog'), false);
    acceptQuest(state, 'q_v12_ch4_01_grey_fog', { bypassPrereqs: true });
    state.quests.q_v12_ch4_01_grey_fog.status = 'completed';
    assert.equal(claimQuestReward(state, 'q_v12_ch4_01_grey_fog').ok, false);
    assert.equal(interactNpcForQuest(state, 'npc_v12_huang_echo', 'q_v12_ch4_01_grey_fog').ok, false);

    // 6. Combat start (online) & Offline parity both fail closed with zero map switch / zero kills
    const combatDeny = startCombatActivity(state, 'xii_m10_grey_fog_border', 'v12_mob_grey_fog_trooper', true);
    assert.equal(combatDeny.ok, false);
    assert.equal(state.currentMapId, 'xii_m01_wan_hun_ferry');
    assert.equal(state.activity.type, 'idle');

    // Boss combat authority deny (even if granted P3 on xii_m16, Anlan Jidao requires P4!)
    testPrepareV12AuthorityEvidenceUpTo(state, 'P3', { preserveExistingResearchAndDao: true });
    state.unlockedMaps.push('xii_m16_jidao_severed_mountain');
    const jidaoDeny = startCombatActivity(state, 'xii_m16_jidao_severed_mountain', 'v12_boss_anlan_jidao', false);
    assert.equal(jidaoDeny.ok, false);
    assert.ok(jidaoDeny.reason?.includes('P4'));

    // Offline combat tampered onto unauthorized XII-24 altar -> halted cleanly, zero kills/drops
    state.activity = {
      type: 'combat',
      mapId: VOLUME12_ALTAR_FINAL_MAP_ID,
      monsterId: 'v12_boss_plateau_consciousness',
      targetTier: 'boss',
      autoContinue: false,
    };
    const offRes = calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(offRes?.kills ?? 0, 0);
    assert.equal(state.activity.type, 'idle');
    assert.equal(state.defeatedBosses.includes('v12_boss_plateau_consciousness'), false);
  });

  it('3A2-C-01: Blocks tampered high authority in JSON, WDCS1, 6-slot, Mod toggle, legacy Schema 9, and in-memory state', () => {
    installMockStorage();

    // 1. Legacy Schema 9 without authorityLevel -> safely defaults to P0 even with daoTrace=150
    const legacyState = createV12Actor('Schema9兼容');
    testSetV12DaoTraceInsight(legacyState, 150);
    const legacyRaw = JSON.parse(serializeGameStateToJson(legacyState));
    delete legacyRaw.volume12.authorityLevel;
    delete legacyRaw.volume12.authorityHistory;
    const loadedLegacy = parseSaveJson(JSON.stringify(legacyRaw), Date.now());
    assert.ok(loadedLegacy);
    assert.equal(loadedLegacy.modConfig.installedMods.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);
    assert.equal(loadedLegacy.volume12?.authorityLevel, 'P0');

    // 2. Spoofed P10 / P99 WITHOUT contiguous evidence fails closed across parseSaveJson, WDCS1, 6-slot, sync
    const forgedState = createV12Actor('篡改P10');
    forgedState.volume12!.authorityLevel = 'P10';
    // Even if Ch7 flag is forged while Ch1/Ch2/Ch3 missing, gap-jump MUST reject and clamp to P0!
    grantPlotFlag(forgedState, 'flag_v12_ch7_altar_climax_done');
    testSetV12DaoTraceInsight(forgedState, 150);

    // syncVolume12Progress catches in-memory tamper immediately
    syncVolume12Progress(forgedState);
    assert.equal(forgedState.volume12?.authorityLevel, 'P0');
    assert.ok(
      forgedState.volume12?.authorityHistory?.some((e) => e.kind === 'fail_closed_reconcile' && e.from === 'P10' && e.to === 'P0')
    );

    // JSON / WDCS1 tamper clamp
    const rawTamper = JSON.parse(serializeGameStateToJson(forgedState));
    rawTamper.volume12.authorityLevel = 'P9';
    const loadedTamper = parseSaveJson(JSON.stringify(rawTamper), Date.now());
    assert.equal(loadedTamper?.volume12?.authorityLevel, 'P0');

    rawTamper.volume12.authorityLevel = 'P8';
    const token = exportEncryptedSave(rawTamper, Date.now());
    const imp = importEncryptedSave(token, Date.now());
    assert.equal(imp.ok, true);
    if (imp.ok) {
      assert.equal(imp.state.volume12?.authorityLevel, 'P0');
    }

    // 3. Corrupt uncorroborated cloneVolume12State(src) without evidence clamps to P0
    const clonedNoEvidence = cloneVolume12State({
      ...createDefaultVolume12State(),
      enteredAt: 1000,
      authorityLevel: 'P9',
    });
    assert.equal(clonedNoEvidence.authorityLevel, 'P0');

    // 4. Genuine corroborated P6 survives 6-slot, WDCS1, and Mod OFF -> ON without loss
    const legitState = createV12Actor('真实P6保存');
    testPrepareV12AuthorityEvidenceUpTo(legitState, 'P6');
    assert.equal(legitState.volume12?.authorityLevel, 'P6');
    assert.equal(trySaveGameToSlot('slot_3', legitState, { now: Date.now() }).ok, true);
    const slotLoaded = loadSaveSlot('slot_3', Date.now());
    assert.equal(slotLoaded.ok, true);
    if (slotLoaded.ok) {
      assert.equal(slotLoaded.state.volume12?.authorityLevel, 'P6');
      assert.equal(toggleModPack(slotLoaded.state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
      assert.equal(slotLoaded.state.volume12, undefined);
      assert.equal(toggleModPack(slotLoaded.state, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
      const reactivated: GameState = slotLoaded.state;
      assert.equal(reactivated.volume12?.authorityLevel, 'P6');
    }

    // 5. Forged authority in modSaves bucket downgraded fail-closed by migrateModSaveBucket
    const forgedBucket = migrateModSaveBucket(
      {
        modId: 'perfect_zhetian',
        schemaVersion: 9,
        modVersion: '11.0.0',
        lore: {
          unlockedEras: ['mortal_jianghu'],
          discoveredClues: [],
          acceptedClues: [],
          plotFlags: [],
          characterStages: {},
          characterSideQuests: {},
          completedProjections: [],
          claimedInheritances: [],
          triggeredPressureEvents: [],
        },
        exploration: {
          discoveredMaps: [],
          completedNodes: [],
          puzzles: {},
          collectedClueNotes: [],
          secretRealmProgress: {},
          secretRealmEncounters: {},
        },
        modQuests: {},
        pityCounters: {},
        unlockedModMaps: [],
        modCodexItems: [],
        volume12: {
          ...createDefaultVolume12State(),
          enteredAt: 1000,
          authorityLevel: 'P10',
        },
      },
      { defeatedBosses: [] }
    );
    assert.equal(forgedBucket.volume12?.authorityLevel, 'P0');
  });

  it('3A2-D-01: Renders read-only P0-P10 authority UI cleanly without any bypass buttons and preserves checkV12OperationAuthority parity', () => {
    const state = createV12Actor('UI只读校验');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P3');

    const overview = getV12AuthorityOverview(state);
    assert.equal(overview.effectiveVerifiedLevel, 'P3');
    assert.equal(overview.nextCheck.nextLevel, 'P4');
    assert.equal(checkV12OperationAuthority(state, 'map_travel', 'xii_m14_ominous_infection_plain').ok, true);
    assert.equal(checkV12OperationAuthority(state, 'map_travel', 'xii_m24_primordial_ultimate_altar').ok, false);
    assert.equal(checkV12OperationAuthority(state, 'altar_final').ok, false);

    const html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onAttemptR29Breakthrough: () => {},
        onAdvanceResearch: (actionId: string) => advanceV12ResearchTrack(state, actionId),
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      })
    );

    assert.ok(html.includes('v12-authority-panel'));
    assert.ok(html.includes('P3 · 古史印证权能'));
    assert.ok(html.includes('下一权能目标：P4'));
    assert.ok(html.includes('高原外围通行（XII-10）'));
    assert.ok(html.includes('XII-24 终极祭坛破源权限接口'));
    // Must never expose one-click authority unlock or set buttons
    assert.equal(html.includes('一键解锁'), false);
    assert.equal(html.includes('直接设置权限'), false);
    assert.equal(html.includes('权能徽章'), false);

    // Ensure reconcile handles non-hacked state safely
    const rec = reconcileV12AuthorityProgress(state);
    assert.equal(rec.reconciled, false);
    assert.equal(rec.currentLevel, 'P3');
  });
});
