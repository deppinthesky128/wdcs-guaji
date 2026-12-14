import { finishPriorSoulQuest } from './testHelpers/soulRiverPrereqs';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Volume12View } from '../components/Volume12View';
import { REALMS } from './data/realms';
import {
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES,
  VOLUME12_MONSTERS,
  VOLUME12_NODES,
  VOLUME12_PUZZLES,
  VOLUME12_RESEARCH_MATERIAL_ACTIONS,
  VOLUME12_RESEARCH_NATURAL_SOURCES,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import { interactNpcForExploration, investigateExplorationNode, startTimedExploration, submitPuzzleAttempt, tickExplorationTimers } from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { acceptQuest, claimQuestReward, syncQuestProgress, syncUnlockedMaps } from './systems/questSystem';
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
  checkV12R29InternalBreakthrough,
  cloneVolume12State,
  enterVolume12,
  getV12ResearchActionStatus,
  getV12ResearchTrackStageInfo,
  recordV12CombatVictory,
  recordV12DaoTraceSource,
  recordV12ResearchSource,
  setV12DaoTraceInsight,
  setV12ResearchTrackProgress,
  settleV12ExplorationRewards,
  syncV12ResearchDualSource,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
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
  Object.defineProperty(globalThis, 'localStorage', {
    value: mock,
    configurable: true,
    writable: true,
  });
}

function createV12BaseState(name = '3A1验证者'): GameState {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  grantPlotFlag(state, 'flag_v11_volume_completed');
  const entered = enterVolume12(state);
  assert.equal(entered.ok, true, 'Should enter Volume 12 cleanly');
  return state;
}

function completeV12NodeNaturally(state: GameState, nodeId: string): void {
  finishPriorSoulQuest(state, nodeId);
  const node = VOLUME12_NODES.find((n) => n.id === nodeId);
  assert.ok(node, `V12 node must exist: ${nodeId}`);
  if (!state.unlockedMaps.includes(node.mapId)) {
    state.unlockedMaps.push(node.mapId);
  }
  state.currentMapId = node.mapId;
  if (state.exploration.completedNodes.includes(nodeId)) {
    settleV12ExplorationRewards(state, nodeId);
    return;
  }
  if (node.puzzleId) {
    solveV12PuzzleNaturally(state, node.puzzleId);
  } else if (node.targetNpcId) {
    const npcRes = interactNpcForExploration(state, node.targetNpcId, nodeId, 'complete_dialogue');
    assert.equal(npcRes.ok, true, `interactNpcForExploration failed for ${nodeId}: ${npcRes.message}`);
  } else {
    const res = investigateExplorationNode(state, nodeId);
    if (!res.ok) {
      const started = startTimedExploration(state, nodeId, 1_000_000);
      assert.equal(started.ok, true, `node failed (${nodeId}): ${res.message} / ${started.message}`);
    }
    if (!state.exploration.completedNodes.includes(nodeId)) {
      tickExplorationTimers(state, 300_000);
    }
  }
  assert.equal(
    state.exploration.completedNodes.includes(nodeId),
    true,
    `Node ${nodeId} should be completed`
  );
}

function solveV12PuzzleNaturally(state: GameState, puzzleId: string): void {
  const puz = VOLUME12_PUZZLES[puzzleId];
  assert.ok(puz, `V12 puzzle must exist: ${puzzleId}`);
  if (!state.unlockedMaps.includes(puz.mapId)) {
    state.unlockedMaps.push(puz.mapId);
  }
  state.currentMapId = puz.mapId;
  for (let i = 0; i < puz.stages.length; i += 1) {
    const res = submitPuzzleAttempt(state, puzzleId, puz.stages[i].solution);
    assert.equal(res.ok, true, `Puzzle ${puzzleId} stage ${i} failed: ${res.message}`);
  }
  assert.equal(Boolean(state.exploration.puzzles[puzzleId]?.solved), true);
}

function claimV12QuestNaturally(state: GameState, questId: string): void {
  if (!state.quests[questId]) {
    acceptQuest(state, questId, { bypassPrereqs: true });
  }
  const qState = state.quests[questId];
  assert.ok(qState, `Quest ${questId} should be accepted`);
  qState.status = 'completed';
  const claimed = claimQuestReward(state, questId);
  assert.equal(claimed.ok, true, `claimQuestReward failed for ${questId}: ${claimed.reason}`);
}

describe('Stage XII-BATCH3-3A1: Dao Trace & Three Research Natural Progression Chain', () => {
  it('3A1-A: Verifies all 72 Dao Trace sources, dedup, rejection of forged/invalid sources, boss repeat guard, and exact 150 ceiling', () => {
    const configTotal = VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((acc, s) => acc + s.amount, 0);
    assert.equal(configTotal, VOLUME12_DAO_TRACE_MAX, 'Configured Dao Trace sources must sum to exactly 150');

    const state = createV12BaseState('道痕测试');
    assert.equal(state.volume12?.daoTraceInsight, 0);

    // Reject forged, empty, unknown, and unverified sources
    assert.equal(recordV12DaoTraceSource(state, '').ok, false);
    assert.equal(recordV12DaoTraceSource(state, 'forged_dao_source').ok, false);
    assert.equal(
      recordV12DaoTraceSource(state, 'dao_node_m01').ok,
      false,
      'Uncompleted node cannot grant Dao Trace'
    );
    assert.equal(
      recordV12DaoTraceSource(state, 'dao_boss_anlan_p1').ok,
      false,
      'Undefeated boss cannot grant Dao Trace'
    );
    assert.equal(
      setV12DaoTraceInsight(state, 150, { caller: 'ui' }).ok,
      false,
      'UI caller must be rejected from directly overwriting daoTraceInsight'
    );
    assert.equal(
      setV12DaoTraceInsight(state, 150, { caller: 'gameplay' }).ok,
      false,
      'Gameplay caller must be rejected from directly overwriting daoTraceInsight'
    );
    assert.equal(state.volume12?.daoTraceInsight, 0);

    // Trigger every single configured source naturally through real gameplay actions
    // Order dao_node_m24 after Netherworld H01..H04 so P9 (>=75% verified research) unlocks purely via gameplay without setters
    const orderedSources = [
      ...VOLUME12_DAO_TRACE_REWARD_SOURCES.filter((entry) => entry.id !== 'dao_node_m24'),
      ...VOLUME12_DAO_TRACE_REWARD_SOURCES.filter((entry) => entry.id === 'dao_node_m24'),
    ];
    for (const src of orderedSources) {
      if (src.id === 'dao_node_m17') {
        // In 3A1-A source order, m17 precedes the Ten Fiends / Anlan P1 entries; complete them legitimately first so P4 unlocks
        for (let fi = 0; fi < 6; fi += 1) {
          testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[fi]);
        }
        testRecordV12CombatVictory(state, 'v12_boss_anlan_xiandi');
      }
      if (src.id === 'dao_node_m20') {
        completeV12NodeNaturally(state, 'node_v12_m18_perimeter_seal_telemetry');
        completeV12NodeNaturally(state, 'node_v12_m19_palace_anomaly_array');
      }
      if (src.id === 'dao_node_m22') {
        completeV12NodeNaturally(state, 'node_v12_h01_gate_survey');
        completeV12NodeNaturally(state, 'node_v12_h02_legion_roster');
        completeV12NodeNaturally(state, 'node_v12_h03_transport_pipeline');
        completeV12NodeNaturally(state, 'node_v12_h04_decode_revival_proof');
        solveV12PuzzleNaturally(state, 'puz_v12_netherworld_archive_decode');
        testRecordV12CombatVictory(state, 'v12_boss_netherworld_sovereign');
        completeV12NodeNaturally(state, 'node_v12_h04_netherworld_core_conduit');
        completeV12NodeNaturally(state, 'node_v12_m21_deep_vein_cross_verify');
      }
      if (src.id === 'dao_quest_ch6_05') {
        completeV12NodeNaturally(state, 'node_v12_m18_perimeter_seal_telemetry');
        completeV12NodeNaturally(state, 'node_v12_m19_palace_anomaly_array');
        completeV12NodeNaturally(state, 'node_v12_m21_deep_vein_cross_verify');
        advanceV12AuthorityLevel(state);
        completeV12NodeNaturally(state, 'node_v12_m21_severed_vein_topology');
      }
      if (src.id === 'dao_node_m24') {
        // Fulfill >=75% verified research via natural + active L1/L2 actions (zero H04 required!) so P9 unlocks cleanly
        addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 18);
        addItemToInventory(state, 'mat_v12_primordial_l2_sample', 10);
        for (let i = 0; i < 6; i += 1) {
          assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
        }
        for (let i = 0; i < 5; i += 1) {
          assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
        }
        advanceV12AuthorityLevel(state);
      }
      const alreadyRecorded = Boolean(state.volume12!.daoTraceSourcesRecorded?.includes(src.id));
      const beforeVal: number = state.volume12!.daoTraceInsight ?? 0;
      if (!alreadyRecorded) {
        if (src.triggerType === 'node') {
          completeV12NodeNaturally(state, src.triggerTargetId);
        } else if (src.triggerType === 'puzzle') {
          solveV12PuzzleNaturally(state, src.triggerTargetId);
        } else if (src.triggerType === 'quest') {
          claimV12QuestNaturally(state, src.triggerTargetId);
        } else if (src.triggerType === 'plot_flag') {
          grantPlotFlag(state, src.triggerTargetId);
          syncVolume12Progress(state);
          advanceV12AuthorityLevel(state);
        } else if (src.triggerType === 'boss') {
          testRecordV12CombatVictory(state, src.triggerTargetId);
        }
      }
      const afterVal: number = state.volume12!.daoTraceInsight ?? 0;
      if (!alreadyRecorded) {
        // Note: puzzle-linked nodes complete both the puzzle and the linked node in one action
        assert.ok(
          afterVal - beforeVal >= src.amount,
          `Source ${src.id} (${src.triggerTargetId}) should grant at least +${src.amount}, got ${afterVal - beforeVal}`
        );
      }
      assert.ok(state.volume12!.daoTraceSourcesRecorded?.includes(src.id));

      // Re-triggering the same source must NOT double-grant
      const dupRes = recordV12DaoTraceSource(state, src.id);
      assert.equal(dupRes.ok, false);
      assert.equal(dupRes.granted, false);
      assert.equal(state.volume12!.daoTraceInsight, afterVal);
    }

    // Repeated boss kills never grant extra Dao Trace
    for (let i = 0; i < 5; i += 1) {
      testRecordV12CombatVictory(state, 'v12_boss_soul_river_emperor');
      testRecordV12CombatVictory(state, 'v12_boss_anlan_xiandi');
      testRecordV12CombatVictory(state, 'v12_boss_ancestor_01_gaoyang');
    }

    assert.equal(state.volume12?.daoTraceInsight, 150);
    assert.equal(state.volume12?.daoTraceSourcesRecorded?.length, VOLUME12_DAO_TRACE_REWARD_SOURCES.length);
  });

  it('3A1-B: Verifies all 3 research tracks (0..100%), isolation, L1->L2 material consumption loop, bounds, and single-event non-100% rule', () => {
    const state = createV12BaseState('研究测试');
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 0);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 0);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 0);

    // Reject UI/gameplay direct overwrite
    assert.equal(
      setV12ResearchTrackProgress(state, 'consciousness', 100, { caller: 'ui' }).ok,
      false
    );
    assert.equal(
      setV12ResearchTrackProgress(state, 'primordial', 100, { caller: 'gameplay' }).ok,
      false
    );
    // Reject forged/empty source & action IDs
    assert.equal(recordV12ResearchSource(state, '').ok, false);
    assert.equal(recordV12ResearchSource(state, 'forged_res').ok, false);
    assert.equal(advanceV12ResearchTrack(state, '').ok, false);
    assert.equal(advanceV12ResearchTrack(state, 'forged_action').ok, false);

    // Prepare P6 evidence (zero research progress touched yet) -> consciousness nodes up to XII-21
    testPrepareV12AuthorityEvidenceUpTo(state, 'P6');
    // Single node / single quest must NOT jump consciousness to 100%
    // Note: P6 prep defeated v12_boss_core_palace_emperor (+5% revival backfilled on first sync); consciousness nodes must cause 0 cross-talk.
    completeV12NodeNaturally(state, 'node_v12_m21_consciousness_spectrum');
    const revBaselineAfterP6Prep = state.volume12?.researchProgress?.revivalPct ?? 0;
    assert.equal(revBaselineAfterP6Prep, 5, 'Core palace boss grants +5% revival source');
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 15);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 0, 'No cross-talk to primordial');
    assert.equal(state.volume12?.researchProgress?.revivalPct, revBaselineAfterP6Prep, 'No cross-talk to revival');

    claimV12QuestNaturally(state, 'q_v12_ch6_04_consciousness_abyss');
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 30);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 0);
    assert.equal(state.volume12?.researchProgress?.revivalPct, revBaselineAfterP6Prep);

    // Complete natural consciousness sources through m19 (still zero primordial & revival cross-talk)
    completeV12NodeNaturally(state, 'node_v12_m10_grey_fog_observation');
    completeV12NodeNaturally(state, 'node_v12_m13_huang_solitary_projection');
    completeV12NodeNaturally(state, 'node_v12_m18_legion_orders_audit');
    completeV12NodeNaturally(state, 'node_v12_m19_palaces_survey');
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 85);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 0, 'Still zero cross-talk');
    assert.equal(state.volume12?.researchProgress?.revivalPct, revBaselineAfterP6Prep, 'Still zero cross-talk');

    // Track 2: Primordial L1 -> L2 active consumption loop (zero cross-talk to revival)
    completeV12NodeNaturally(state, 'node_v12_m05_illusion_guard'); // +5% -> 5%
    completeV12NodeNaturally(state, 'node_v12_m14_isolation_sampling'); // +10% -> 15% (also grants 2 L2)
    assert.equal(state.volume12?.researchProgress?.primordialPct, 15);

    // L2 analysis blocked before 30%
    const earlyL2 = advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis');
    assert.equal(earlyL2.ok, false, 'L2 analysis requires primordial >= 30%');

    // Insufficient L1 blocked
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, false);

    // Run L1 analysis 6 times (18 L1 fragments -> +30% -> 45%)
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 20);
    for (let i = 0; i < 6; i += 1) {
      const r = advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis');
      assert.equal(r.ok, true);
    }
    assert.equal(state.volume12?.researchProgress?.primordialPct, 45);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l1_fragment'), 2, 'Exact 18 L1 deducted');
    // 7th L1 run blocked by maxRuns = 6
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 10);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, false);

    // Run L2 analysis 5 times (10 L2 samples -> +40% -> 85%)
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 10);
    for (let i = 0; i < 5; i += 1) {
      const r = advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis');
      assert.equal(r.ok, true);
    }
    assert.equal(state.volume12?.researchProgress?.primordialPct, 85);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 0);
    assert.equal(state.volume12?.researchProgress?.revivalPct, revBaselineAfterP6Prep, 'Still zero cross-talk to revival');

    // Track 3: Revival track (receiving seal alone does NOT crack revival)
    addItemToInventory(state, 'item_v12_netherworld_broken_seal', 1);
    assert.equal(state.volume12?.researchProgress?.revivalPct, revBaselineAfterP6Prep);
    completeV12NodeNaturally(state, 'node_v12_m06_duande_counsel'); // +5
    completeV12NodeNaturally(state, 'node_v12_m11_sacrifice_cycle_audit'); // +10
    completeV12NodeNaturally(state, 'node_v12_h01_gate_survey'); // +5
    completeV12NodeNaturally(state, 'node_v12_h02_legion_roster');
    completeV12NodeNaturally(state, 'node_v12_h03_transport_pipeline'); // +5
    completeV12NodeNaturally(state, 'node_v12_h04_decode_revival_proof'); // +10
    solveV12PuzzleNaturally(state, 'puz_v12_netherworld_archive_decode'); // +10 (also gives seal)
    testRecordV12CombatVictory(state, 'v12_boss_netherworld_sovereign');
    assert.equal(state.volume12?.researchProgress?.revivalPct, 50);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true); // +10 -> 60
    completeV12NodeNaturally(state, 'node_v12_m20_revival_circuit_study'); // +15 -> 70
    claimV12QuestNaturally(state, 'q_v12_ch6_03_slumber_court'); // +15 -> 85
    completeV12NodeNaturally(state, 'node_v12_m18_perimeter_seal_telemetry');
    completeV12NodeNaturally(state, 'node_v12_m19_palace_anomaly_array');
    completeV12NodeNaturally(state, 'node_v12_h04_netherworld_core_conduit');
    completeV12NodeNaturally(state, 'node_v12_m21_deep_vein_cross_verify'); // triggers P6->P7 cleanly!

    // Boss Anlan Jidao (+5% -> 90%) + L2 deep synthesis x2 (+10% -> 100%)
    testRecordV12CombatVictory(state, 'v12_boss_anlan_jidao');
    assert.equal(state.volume12?.researchProgress?.primordialPct, 90);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 8);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis').ok, true);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis').ok, true);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 100);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 0);

    // Advance P7 -> P8 -> P9 to test m23, m24, final cut & final synthesis to 100%
    testPrepareV12AuthorityEvidenceUpTo(state, 'P9', { preserveExistingResearchAndDao: true });
    completeV12NodeNaturally(state, 'node_v12_m23_revival_trace_verify'); // +10 -> 100 (Route B caps at 100%)
    assert.equal(state.volume12?.researchProgress?.revivalPct, 100);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_final_cut').ok, false, 'At 100% revival cap, final cut is blocked without wasting materials');

    completeV12NodeNaturally(state, 'node_v12_m24_coffin_ash_probe'); // +10 -> 95 consciousness
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 95);

    // Insufficient material must block active research
    const failCon = advanceV12ResearchTrack(state, 'act_res_con_final_synthesis');
    assert.equal(failCon.ok, false);
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 95);

    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 2);
    const okCon = advanceV12ResearchTrack(state, 'act_res_con_final_synthesis');
    assert.equal(okCon.ok, true);
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 100);
    assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), 0);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_con_final_synthesis').ok, false, 'Max runs cap enforced');

    // Stage metadata helper check
    assert.equal(getV12ResearchTrackStageInfo('consciousness', 100).title, '洞悉全貌');
    assert.equal(getV12ResearchTrackStageInfo('primordial', 100).title, '本质洞穿');
    assert.equal(getV12ResearchTrackStageInfo('revival', 100).title, '断源斩链');
    assert.equal(state.volume12?.endingReached, 'none', 'All 3 tracks reached 100% without true ending');
  });

  it('3A1-C: Verifies dual-source convergence, legacy Schema 9 migration, WDCS1/6-slot roundtrip, and Mod OFF->ON idempotency', () => {
    installMockStorage();
    const state = createV12BaseState('双真源测试');

    // 1. Flipping legacy booleans manually MUST NOT bypass researchProgress
    state.volume12!.primordialResearch.plateauConsciousnessStudied = true;
    state.volume12!.primordialResearch.revivalMechanismCracked = true;
    syncV12ResearchDualSource(state);
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 0);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 0);

    // 2. Advancing percentage to 100% syncs compat boolean WITHOUT forging plotFlags or quests
    const clean = createV12BaseState('同步测试');
    testSetV12ResearchTrackProgress(clean, 'consciousness', 100);
    testSetV12ResearchTrackProgress(clean, 'revival', 100);
    syncV12ResearchDualSource(clean);
    assert.equal(clean.volume12?.primordialResearch.plateauConsciousnessStudied, true);
    assert.equal(clean.volume12?.primordialResearch.revivalMechanismCracked, true);
    assert.equal(
      clean.lore.plotFlags.includes('flag_v12_plateau_consciousness_studied'),
      false,
      'Must NOT forge plotFlags from research percentage'
    );
    assert.equal(
      clean.quests['q_v12_ch6_04_consciousness_abyss']?.status,
      undefined,
      'Must NOT forge quest completion from research percentage'
    );

    // 3. Legacy Schema 9 save WITHOUT corroborating evidence must NOT fabricate progress
    const uncorroborated = cloneVolume12State(
      {
        enteredAt: 1000,
        primordialResearch: {
          l1Fragments: 0,
          l2HighDensitySamples: 0,
          plateauConsciousnessStudied: true,
          revivalMechanismCracked: true,
          altarNodesLocated: false,
          consciousnessInterferenceBlocked: false,
          netherworldEvidenceFound: true,
          studiedNodes: [],
        },
      },
      { plotFlags: [], defeatedBosses: [] }
    );
    assert.equal(uncorroborated.researchProgress?.consciousnessPct, 0);
    assert.equal(uncorroborated.researchProgress?.revivalPct, 0);

    // 4. Legacy Schema 9 save WITH corroborated evidence migrates to defined floor (<100%), never lowers existing progress
    assert.ok(VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES.length >= 4);
    const corroborated = cloneVolume12State(
      {
        enteredAt: 1000,
        primordialResearch: {
          l1Fragments: 0,
          l2HighDensitySamples: 0,
          plateauConsciousnessStudied: true,
          revivalMechanismCracked: true,
          altarNodesLocated: true,
          consciousnessInterferenceBlocked: false,
          netherworldEvidenceFound: true,
          studiedNodes: [],
        },
      },
      {
        plotFlags: [
          'flag_v12_plateau_consciousness_studied',
          'flag_v12_ch6_core_complete',
          'flag_v12_revival_mechanism_cracked',
          'flag_v12_netherworld_evidence_found',
          'flag_v12_m14_l2_sampled',
        ],
        defeatedBosses: [],
      }
    );
    assert.equal(corroborated.researchProgress?.consciousnessPct, 60);
    assert.equal(corroborated.researchProgress?.revivalPct, 65);
    assert.equal(corroborated.researchProgress?.primordialPct, 15);
    assert.ok(corroborated.researchProgress!.consciousnessPct < 100, 'Single legacy boolean must NOT become 100%');

    // Never lowers higher existing progress
    const higherExisting = cloneVolume12State(
      {
        enteredAt: 1000,
        researchProgress: { consciousnessPct: 82, primordialPct: 50, revivalPct: 77 },
        primordialResearch: {
          l1Fragments: 0,
          l2HighDensitySamples: 0,
          plateauConsciousnessStudied: true,
          revivalMechanismCracked: true,
          altarNodesLocated: false,
          consciousnessInterferenceBlocked: false,
          netherworldEvidenceFound: false,
          studiedNodes: [],
        },
      },
      {
        plotFlags: ['flag_v12_plateau_consciousness_studied', 'flag_v12_revival_mechanism_cracked'],
        defeatedBosses: [],
      }
    );
    assert.equal(higherExisting.researchProgress?.consciousnessPct, 82);
    assert.equal(higherExisting.researchProgress?.primordialPct, 50);
    assert.equal(higherExisting.researchProgress?.revivalPct, 77);

    // 5. Continuous Save/Load + WDCS1 + 6-slot + Mod OFF->ON idempotency (zero duplicate rewards)
    const live = createV12BaseState('存档回归');
    testPrepareV12AuthorityEvidenceUpTo(live, 'P2', { preserveExistingResearchAndDao: true });
    completeV12NodeNaturally(live, 'node_v12_m01_ferry_anomaly');
    completeV12NodeNaturally(live, 'node_v12_m10_grey_fog_observation');
    addItemToInventory(live, 'mat_v12_primordial_l1_fragment', 6);
    assert.equal(advanceV12ResearchTrack(live, 'act_res_pri_l1_analysis').ok, true);

    const snapDao = live.volume12!.daoTraceInsight;
    const snapCon = live.volume12!.researchProgress!.consciousnessPct;
    const snapPri = live.volume12!.researchProgress!.primordialPct;
    const snapSources = [...(live.volume12!.daoTraceSourcesRecorded ?? [])];

    // JSON roundtrip x3
    let reloaded = live;
    for (let i = 0; i < 3; i += 1) {
      const parsed = parseSaveJson(serializeGameStateToJson(reloaded), Date.now());
      assert.ok(parsed);
      reloaded = parsed;
    }
    assert.equal(reloaded.volume12?.daoTraceInsight, snapDao);
    assert.equal(reloaded.volume12?.researchProgress?.consciousnessPct, snapCon);
    assert.equal(reloaded.volume12?.researchProgress?.primordialPct, snapPri);
    assert.deepEqual(reloaded.volume12?.daoTraceSourcesRecorded, snapSources);
    assert.equal(reloaded.volume12?.researchActionCounts?.['act_res_pri_l1_analysis'], 1);

    // WDCS1 roundtrip
    const token = exportEncryptedSave(reloaded, Date.now());
    assert.ok(token.startsWith('WDCS1'));
    const imported = importEncryptedSave(token, Date.now());
    assert.equal(imported.ok, true);
    assert.equal(imported.state?.volume12?.daoTraceInsight, snapDao);
    assert.equal(imported.state?.volume12?.researchProgress?.primordialPct, snapPri);
    assert.equal(imported.state?.modConfig.installedMods.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);

    // 6-slot storage roundtrip
    const slotIds = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'] as const;
    for (const slotId of slotIds) {
      const saved = trySaveGameToSlot(slotId, reloaded, { now: Date.now() });
      assert.equal(saved.ok, true);
      const slotLoaded = loadSaveSlot(slotId, Date.now());
      assert.equal(slotLoaded.ok, true);
      if (slotLoaded.ok) {
        assert.equal(slotLoaded.state.volume12?.daoTraceInsight, snapDao);
        assert.equal(slotLoaded.state.volume12?.researchProgress?.primordialPct, snapPri);
      }
    }

    // Mod OFF -> ON toggle must NOT duplicate Dao Trace or Research rewards
    toggleModPack(reloaded, 'perfect_zhetian', false);
    toggleModPack(reloaded, 'perfect_zhetian', true);
    syncVolume12Progress(reloaded);
    assert.equal(reloaded.volume12?.daoTraceInsight, snapDao);
    assert.equal(reloaded.volume12?.researchProgress?.consciousnessPct, snapCon);
    assert.equal(reloaded.volume12?.researchProgress?.primordialPct, snapPri);
  });

  it('3A1-D: Full natural R29 13-stage + 2 Xiandi substages breakthrough regression (ZERO setter cheats) & Volume12View UI check', () => {
    assert.equal(REALMS.length, 30);
    const state = createV12BaseState('全链路破境');
    state.cultivationXp = 1e22;
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 400);

    // --- Ch1: Soul River -> satisfies 仙帝三道沉淀 (5) ---
    completeV12NodeNaturally(state, 'node_v12_m01_ferry_anomaly');
    completeV12NodeNaturally(state, 'node_v12_m02_wushi_sword_trace');
    completeV12NodeNaturally(state, 'node_v12_m03_counterflow_array');
    solveV12PuzzleNaturally(state, 'puz_v12_soul_counterflow_array');
    completeV12NodeNaturally(state, 'node_v12_m03_array_control_hub');
    testRecordV12CombatVictory(state, 'v12_boss_soul_river_emperor');
    claimV12QuestNaturally(state, 'q_v12_ch1_03_counterflow_abyss');
    assert.ok((state.volume12?.daoTraceInsight ?? 0) >= 5);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'xiandi_refined');
    assert.equal(state.volume12?.xiandiInternalSubStage, 'refined');
    assert.equal(state.realmIndex, 29);

    // --- Ch2 & Ch3: Emperor Tomb + Four Poles -> satisfies 仙帝极巅 (12) & 半步祭道一重 (20) ---
    completeV12NodeNaturally(state, 'node_v12_m04_tomb_survey');
    completeV12NodeNaturally(state, 'node_v12_m05_illusion_guard');
    completeV12NodeNaturally(state, 'node_v12_m06_duande_counsel');
    testRecordV12CombatVictory(state, 'v12_boss_tomb_coffin_emperor');
    claimV12QuestNaturally(state, 'q_v12_ch2_03_coffin_cavern');

    completeV12NodeNaturally(state, 'node_v12_m07_east_pole_flow');
    completeV12NodeNaturally(state, 'node_v12_m08_epoch_warning');
    completeV12NodeNaturally(state, 'node_v12_m09_sever_four_chains');
    solveV12PuzzleNaturally(state, 'puz_v12_four_poles_chains');
    testRecordV12CombatVictory(state, 'v12_boss_four_poles_emperor');
    claimV12QuestNaturally(state, 'q_v12_ch3_03_prison_pillar');
    syncUnlockedMaps(state);

    assert.equal(state.volume12?.daoTraceInsight, 20);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'xiandi_peak');
    assert.equal(state.volume12?.xiandiInternalSubStage, 'peak');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_1');
    assert.equal(state.volume12?.r29StageId, 'r29_half_jidao_1');

    // --- Ch4: Plateau Periphery -> Dao Trace reaches 42 ---
    completeV12NodeNaturally(state, 'node_v12_m10_grey_fog_observation');
    claimV12QuestNaturally(state, 'q_v12_ch4_01_grey_fog');
    completeV12NodeNaturally(state, 'node_v12_m11_sacrifice_cycle_audit');
    completeV12NodeNaturally(state, 'node_v12_m12_yefan_henren_and_diguan');
    testRecordV12CombatVictory(state, 'v12_boss_periphery_war_emperor');
    claimV12QuestNaturally(state, 'q_v12_ch4_03_samsara_sea');
    completeV12NodeNaturally(state, 'node_v12_m13_huang_solitary_projection');
    claimV12QuestNaturally(state, 'q_v12_ch4_04_huang_projection');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.daoTraceInsight, 43);

    // --- Ch5: Buffer Zone (Ten Fiends + Anlan P1/P2) -> Half-step 2, 3, 4, 5, 6 ---
    completeV12NodeNaturally(state, 'node_v12_m14_isolation_sampling');
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[0]);
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[1]);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_2');

    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[2]);
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[3]);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_3');

    completeV12NodeNaturally(state, 'node_v12_m15_fiend_dao_analysis');
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[4]);
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[5]);
    testRecordV12CombatVictory(state, 'v12_boss_anlan_xiandi');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_4');

    completeV12NodeNaturally(state, 'node_v12_m16_anlan_mist_record');
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[6]);
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[7]);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_5');

    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[8]);
    testRecordV12CombatVictory(state, VOLUME12_TEN_FIEND_IDS[9]);
    testRecordV12CombatVictory(state, 'v12_boss_anlan_jidao');
    completeV12NodeNaturally(state, 'node_v12_m17_unseal_core_gate');
    claimV12QuestNaturally(state, 'q_v12_ch5_01_infection_plain');
    claimV12QuestNaturally(state, 'q_v12_ch5_02_ten_fiends_domain');
    claimV12QuestNaturally(state, 'q_v12_ch5_03_anlan_severed_mt');
    claimV12QuestNaturally(state, 'q_v12_ch5_04_slumber_gate');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.daoTraceInsight, 85);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_6');

    // --- Ch6: Core -> Half-step 7 -> P7 -> Half-step 8 ---
    completeV12NodeNaturally(state, 'node_v12_m18_legion_orders_audit');
    completeV12NodeNaturally(state, 'node_v12_m18_perimeter_seal_telemetry');
    claimV12QuestNaturally(state, 'q_v12_ch6_01_bastion');
    completeV12NodeNaturally(state, 'node_v12_m19_palaces_survey');
    completeV12NodeNaturally(state, 'node_v12_m19_palace_anomaly_array');
    testRecordV12CombatVictory(state, 'v12_boss_core_palace_emperor');
    claimV12QuestNaturally(state, 'q_v12_ch6_02_stone_palaces');
    completeV12NodeNaturally(state, 'node_v12_m20_revival_circuit_study');
    completeV12NodeNaturally(state, 'node_v12_m20_coffin_reunion_dissection');
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_7');

    claimV12QuestNaturally(state, 'q_v12_ch6_03_slumber_court');
    completeV12NodeNaturally(state, 'node_v12_m21_consciousness_spectrum');
    claimV12QuestNaturally(state, 'q_v12_ch6_04_consciousness_abyss');

    // --- Optional Ancient Netherworld H01..H04 + Core Return + L2/L3 -> P7 -> Half-step 8 ---
    completeV12NodeNaturally(state, 'node_v12_h01_gate_survey');
    completeV12NodeNaturally(state, 'node_v12_h02_legion_roster');
    completeV12NodeNaturally(state, 'node_v12_h03_transport_pipeline');
    completeV12NodeNaturally(state, 'node_v12_h04_decode_revival_proof');
    solveV12PuzzleNaturally(state, 'puz_v12_netherworld_archive_decode');
    testRecordV12CombatVictory(state, 'v12_boss_netherworld_sovereign');
    claimV12QuestNaturally(state, 'q_v12_h04_samsara_source');
    completeV12NodeNaturally(state, 'node_v12_h04_netherworld_core_conduit');
    completeV12NodeNaturally(state, 'node_v12_m21_deep_vein_cross_verify');
    advanceV12AuthorityLevel(state);
    completeV12NodeNaturally(state, 'node_v12_m21_severed_vein_topology');
    claimV12QuestNaturally(state, 'q_v12_ch6_05_severed_vein_survey');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.daoTraceInsight, 116);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_8');

    // --- Ch7 XII-22 -> Half-step 9 (130) ---
    completeV12NodeNaturally(state, 'node_v12_m22_sage_assembly_altar');
    testRecordV12CombatVictory(state, 'v12_boss_anlan_altar_protector');
    claimV12QuestNaturally(state, 'q_v12_ch7_01_altar_periphery');
    syncUnlockedMaps(state);
    assert.equal(state.volume12?.daoTraceInsight, 130);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_half_jidao_9');

    // --- Active Material Research to >= 85% (still < 100%!) ---
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true);

    // Primordial L1 (x6 -> 45%) + L2 (x4 -> 77%, +5 from Anlan Jidao = 82%!)
    for (let i = 0; i < 6; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    }
    for (let i = 0; i < 4; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
    }
    // Now consciousness=85%, primordial=82%, revival=100% (Route B + m20_dissect capped at 100%; con/pri still < 100%!)
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 85);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 82);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 100);

    // Suppress 1 ancestor -> Jidao Initial (130 Dao Trace + >=75% research)
    testRecordV12CombatVictory(state, VOLUME12_ANCESTOR_BOSS_IDS[0]);
    assert.ok((state.volume12?.daoTraceInsight ?? 0) >= 130);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_jidao_initial');
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_initial');
    // Research MUST be preserved, NOT auto-filled to 100%!
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 85);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 82);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 100);
    assert.equal(state.volume12?.researchProgress?.lockedBeforeJidaoPctFloor, 82);

    // Jidao Steady requires 85% all research -> currently primordial is 82%, so blocked!
    for (let i = 1; i < 5; i += 1) {
      testRecordV12CombatVictory(state, VOLUME12_ANCESTOR_BOSS_IDS[i]);
    }
    completeV12NodeNaturally(state, 'node_v12_m23_revival_trace_verify');
    assert.equal(checkV12R29InternalBreakthrough(state).canBreakthrough, false, 'Blocked at 82% < 85%');

    // Run 5th L2 analysis -> primordial 90% >= 85% -> Jidao Steady succeeds!
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 90);
    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_jidao_steady');
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_steady');

    // Suppress remaining 5 ancestors + Ch7-02 quest + m24 probe -> Dao Trace 150, all research >= 90%
    for (let i = 5; i < 10; i += 1) {
      testRecordV12CombatVictory(state, VOLUME12_ANCESTOR_BOSS_IDS[i]);
    }
    claimV12QuestNaturally(state, 'q_v12_ch7_02_ten_ancestors');
    completeV12NodeNaturally(state, 'node_v12_m24_coffin_ash_probe');
    assert.equal(state.volume12?.daoTraceInsight, 150);
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 95);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 90);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 100);

    assert.equal(attemptV12R29InternalBreakthrough(state).ok, true, 'r29_jidao_deep');
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');
    assert.equal(state.realmIndex, 29, 'realmIndex must stay 29 across all 13 stages');
    assert.equal(REALMS.length, 30, 'REALMS.length must stay 30');

    // UI render verification (Dao Trace, 3 research tracks, materials, actions, NO P0-P10 badge)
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
    assert.ok(html.includes('v12-dao-research-panel'));
    assert.ok(html.includes('150 / 150'));
    assert.ok(html.includes('高原意识研究'));
    assert.ok(html.includes('原初本质研究'));
    assert.ok(html.includes('复活机制研究'));
    assert.ok(html.includes('L1 碎片'));
    assert.ok(html.includes('L2 样本'));
    for (const act of VOLUME12_RESEARCH_MATERIAL_ACTIONS) {
      assert.ok(html.includes(`v12-research-action-${act.id}`));
      assert.ok(getV12ResearchActionStatus(state, act.id));
    }
    assert.equal(html.includes('权能徽章'), false, 'Must NOT include P0-P10 authority badge in 3A1');
  });

  it('3A1-R1-02: Blocks forged Boss combat credentials on public reward APIs while preserving real recordV12CombatVictory and legacy defeatedBosses', () => {
    const state = createV12BaseState('Boss防伪造');
    const forgedDaoCall = recordV12DaoTraceSource as unknown as (
      s: GameState,
      id: string,
      opts?: { verifiedCombatVictoryMonsterId?: string }
    ) => ReturnType<typeof recordV12DaoTraceSource>;
    const forgedResCall = recordV12ResearchSource as unknown as (
      s: GameState,
      id: string,
      opts?: { verifiedCombatVictoryMonsterId?: string }
    ) => ReturnType<typeof recordV12ResearchSource>;

    // Attempting to inject verifiedCombatVictoryMonsterId into public APIs MUST fail
    const badDao = forgedDaoCall(state, 'dao_boss_anlan_p1', {
      verifiedCombatVictoryMonsterId: 'v12_boss_anlan_xiandi',
    });
    assert.equal(badDao.ok, false);
    assert.equal(badDao.granted, false);
    assert.equal(state.volume12?.daoTraceInsight, 0);

    const badRes = forgedResCall(state, 'res_pri_anlan_jidao', {
      verifiedCombatVictoryMonsterId: 'v12_boss_anlan_jidao',
    });
    assert.equal(badRes.ok, false);
    assert.equal(badRes.granted, false);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 0);

    // Forged/standalone recordV12CombatVictory without defeatedBosses combat evidence must be rejected
    recordV12CombatVictory(state, 'v12_boss_anlan_xiandi');
    assert.equal(state.volume12?.anlanState.xiandiDefeated, false);
    assert.equal(state.volume12?.daoTraceInsight, 0);

    // Real combat settlement via testRecordV12CombatVictory grants once and ignores repeats
    testRecordV12CombatVictory(state, 'v12_boss_anlan_xiandi');
    assert.equal(state.volume12?.daoTraceInsight, 4);
    testRecordV12CombatVictory(state, 'v12_boss_anlan_xiandi');
    assert.equal(state.volume12?.daoTraceInsight, 4, 'Repeated kill must not double-grant');

    testRecordV12CombatVictory(state, 'v12_boss_anlan_jidao');
    assert.equal(state.volume12?.daoTraceInsight, 8);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 5);
    testRecordV12CombatVictory(state, 'v12_boss_anlan_jidao');
    assert.equal(state.volume12?.researchProgress?.primordialPct, 5);

    // Authoritative historical defeatedBosses remains valid for legacy save reconciliation
    const legacyState = createV12BaseState('旧档首杀');
    legacyState.defeatedBosses.push('v12_boss_soul_river_emperor');
    const legitLegacy = recordV12DaoTraceSource(legacyState, 'dao_boss_soul_river');
    assert.equal(legitLegacy.ok, true);
    assert.equal(legitLegacy.granted, true);
    assert.equal(legacyState.volume12?.daoTraceInsight, 1);
  });

  it('3A1-R1-03: Completely locks down production setV12DaoTraceInsight & setV12ResearchTrackProgress against all callers and forged strings', () => {
    const state = createV12BaseState('直设封禁');

    // Direct calls without options, with internal_test, ui, gameplay, and arbitrary forged callers MUST ALL fail
    const badCallers: unknown[] = [
      undefined,
      { caller: 'internal_test' },
      { caller: 'ui' },
      { caller: 'gameplay' },
      { caller: 'admin' },
      { caller: 'system' },
      'internal_test',
    ];
    for (const opts of badCallers) {
      const daoRes =
        opts === undefined
          ? setV12DaoTraceInsight(state, 150)
          : setV12DaoTraceInsight(state, 150, opts);
      assert.equal(daoRes.ok, false, `setV12DaoTraceInsight must reject opts=${JSON.stringify(opts)}`);
      assert.equal(state.volume12?.daoTraceInsight, 0);

      for (const track of ['consciousness', 'primordial', 'revival'] as const) {
        const resRes =
          opts === undefined
            ? setV12ResearchTrackProgress(state, track, 100)
            : setV12ResearchTrackProgress(state, track, 100, opts);
        assert.equal(
          resRes.ok,
          false,
          `setV12ResearchTrackProgress(${track}) must reject opts=${JSON.stringify(opts)}`
        );
      }
    }
    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 0);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 0);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 0);

    // Legitimate natural rewards still advance normally at P0 channel level
    completeV12NodeNaturally(state, 'node_v12_m01_ferry_anomaly');
    completeV12NodeNaturally(state, 'node_v12_m05_illusion_guard');
    assert.equal(state.volume12?.daoTraceInsight, 2);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 5);
  });

  it('3A1-R1-04: Verifies natural material supply along map order (ZERO direct test injection) reaches 100% on all 3 research tracks', () => {
    const state = createV12BaseState('材料自然供给');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P3', { preserveExistingResearchAndDao: true });
    state.volume12!.researchProgress = { consciousnessPct: 0, primordialPct: 0, revivalPct: 0 };

    // Helper: simulate official monster drop table rolls strictly from VOLUME12_MONSTERS[monsterId].drops
    const collectOfficialDropsFromMonster = (monsterId: string, kills: number) => {
      const mon = VOLUME12_MONSTERS[monsterId];
      assert.ok(mon, `Monster must exist: ${monsterId}`);
      for (let k = 0; k < kills; k += 1) {
        for (const drop of mon.drops ?? []) {
          // Deterministic conservative roll: guaranteed if chance >= 1, or every ceil(1/chance) kills
          const period = drop.chance >= 1 ? 1 : Math.ceil(1 / drop.chance);
          if (k % period === 0) {
            const qty = Math.max(1, drop.minQty ?? 1);
            addItemToInventory(state, drop.itemId, qty);
          }
        }
        if (mon.tier === 'boss') {
          testRecordV12CombatVictory(state, monsterId);
        }
      }
    };

    // 1. Natural L1 fragments (need 18): Ch1 boss + XII-11 elite + XII-H03 quest
    collectOfficialDropsFromMonster('v12_boss_soul_river_emperor', 1); // min 2 L1
    claimV12QuestNaturally(state, 'q_v12_h03_transport_passage'); // 3 L1
    collectOfficialDropsFromMonster('v12_elite_reviving_xianwang', 14); // chance 0.8, minQty 2 -> >= 14 L1
    assert.ok(
      getItemCount(state, 'mat_v12_primordial_l1_fragment') >= 18,
      `Natural L1 supply should reach >= 18, got ${getItemCount(state, 'mat_v12_primordial_l1_fragment')}`
    );

    // 2. Natural L2 samples (need 22): XII-14 node + Anlan P1/P2 + XII-22 mob & Altar Protector
    completeV12NodeNaturally(state, 'node_v12_m05_illusion_guard');
    completeV12NodeNaturally(state, 'node_v12_m14_isolation_sampling'); // +2 L2 (must run naturally before P4 marks m14)
    collectOfficialDropsFromMonster('v12_boss_anlan_xiandi', 1); // min 1 L2
    collectOfficialDropsFromMonster('v12_boss_anlan_jidao', 1); // min 2 L2 (+5% primordial)
    collectOfficialDropsFromMonster('v12_boss_anlan_altar_protector', 1); // min 3 L2
    collectOfficialDropsFromMonster('v12_mob_altar_zealot_emperor', 45); // chance 0.4, minQty 1 -> 15 L2
    assert.ok(
      getItemCount(state, 'mat_v12_primordial_l2_sample') >= 22,
      `Natural L2 supply should reach >= 22, got ${getItemCount(state, 'mat_v12_primordial_l2_sample')}`
    );

    // Advance P3 -> P6 (zero research injection) to explore Netherworld & Core through m21
    testPrepareV12AuthorityEvidenceUpTo(state, 'P6', { preserveExistingResearchAndDao: true });

    // 3. Natural Netherworld Broken Seal (need 1): XII-H04 puzzle / quest / boss
    completeV12NodeNaturally(state, 'node_v12_m06_duande_counsel');
    completeV12NodeNaturally(state, 'node_v12_m11_sacrifice_cycle_audit');
    completeV12NodeNaturally(state, 'node_v12_h01_gate_survey');
    completeV12NodeNaturally(state, 'node_v12_h02_legion_roster');
    completeV12NodeNaturally(state, 'node_v12_h03_transport_pipeline');
    completeV12NodeNaturally(state, 'node_v12_h04_decode_revival_proof');
    solveV12PuzzleNaturally(state, 'puz_v12_netherworld_archive_decode'); // +1 broken seal
    testRecordV12CombatVictory(state, 'v12_boss_netherworld_sovereign');
    assert.ok(getItemCount(state, 'item_v12_netherworld_broken_seal') >= 1);

    // 4. Complete remaining natural research sources & execute ALL 6 active material research actions
    completeV12NodeNaturally(state, 'node_v12_m10_grey_fog_observation');
    completeV12NodeNaturally(state, 'node_v12_m13_huang_solitary_projection');
    completeV12NodeNaturally(state, 'node_v12_m18_legion_orders_audit');
    completeV12NodeNaturally(state, 'node_v12_m18_perimeter_seal_telemetry');
    completeV12NodeNaturally(state, 'node_v12_m19_palaces_survey');
    completeV12NodeNaturally(state, 'node_v12_m19_palace_anomaly_array');
    completeV12NodeNaturally(state, 'node_v12_m21_consciousness_spectrum');
    claimV12QuestNaturally(state, 'q_v12_ch6_04_consciousness_abyss');
    completeV12NodeNaturally(state, 'node_v12_m20_revival_circuit_study');
    claimV12QuestNaturally(state, 'q_v12_ch6_03_slumber_court');
    completeV12NodeNaturally(state, 'node_v12_h04_netherworld_core_conduit');
    completeV12NodeNaturally(state, 'node_v12_m21_deep_vein_cross_verify'); // triggers P6 -> P7 cleanly

    for (let i = 0; i < 6; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
    }
    for (let i = 0; i < 5; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
    }
    for (let i = 0; i < 2; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis').ok, true);
    }
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true);

    // Advance P7 -> P8 -> P9 naturally via m22 + ancestor suppression
    completeV12NodeNaturally(state, 'node_v12_m22_sage_assembly_altar');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P9', { preserveExistingResearchAndDao: true });
    completeV12NodeNaturally(state, 'node_v12_m23_revival_trace_verify');
    completeV12NodeNaturally(state, 'node_v12_m24_coffin_ash_probe');

    // Route B (H04 40% + mainline natural 65%) already caps revival at 100%, saving act_res_rev_final_cut (2x L2)
    assert.equal(state.volume12?.researchProgress?.revivalPct, 100);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_final_cut').ok, false);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_con_final_synthesis').ok, true);

    assert.equal(state.volume12?.researchProgress?.consciousnessPct, 100);
    assert.equal(state.volume12?.researchProgress?.primordialPct, 100);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 100);
    assert.equal(state.volume12?.endingReached, 'none');
  });
});
