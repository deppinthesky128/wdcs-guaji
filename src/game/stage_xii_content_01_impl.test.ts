import { finishPriorSoulQuest } from './testHelpers/soulRiverPrereqs';
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import type { GameState, ItemRarity } from './types';
import { REALMS } from './data/realms';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { CRAFTING_RECIPES } from './data/skills';
import { MONSTERS } from './data/maps';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES,
  VOLUME12_MONSTERS,
  VOLUME12_NODES,
  VOLUME12_PUZZLES,
  VOLUME12_QUESTS,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_RECIPES,
  VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY,
  VOLUME12_RESEARCH_MATERIAL_ACTION_MAP,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import {
  V12_CORRUPTION_RESIST_CAP,
  advanceV12AuthorityLevel,
  advanceV12ResearchTrack,
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  canTravelVolume12Map,
  checkGlobalSaveWriteAccess,
  checkV12CopperCoffinLordUnlock,
  checkV12OperationAuthority,
  evaluateV12PanelMultipliers,
  getV12CorruptionResistance,
  equipV12ResonanceInscription,
  evaluateV12ShatterOriginReadiness,
  getV12ResearchActionStatus,
  getV12ResonanceSlotUnlockStatus,
  enterVolume12,
  recordV12DaoTraceSource,
  resolveVolume12Ending,
  syncVolume12Progress,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import {
  advanceGame,
  startCraftingActivity,
} from './systems/engine';
import {
  interactNpcForExploration,
  investigateExplorationNode,
  submitPuzzleAttempt,
  startTimedExploration,
  tickExplorationTimers,
} from './systems/explorationSystem';
import {
  acceptQuest,
  autoOfferMainQuests,
  claimQuestReward,
  interactNpcForQuest,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { createInitialGameState, parseSaveJson, serializeGameStateToJson } from './systems/saveSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { Volume12View } from '../components/Volume12View';

const BASE_NOW = 1_760_000_000_000;

function createCleanR29Player(name = '零古地府主线测试'): GameState {
  const s = createInitialGameState(name, { now: BASE_NOW });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29;
  s.stage = 'immortal';
  s.level = 360;
  s.spiritRoot.awakened = true;
  s.cultivationXp = 1e26;
  s.copper = 100_000_000;
  for (const sk of Object.values(s.skills)) {
    sk.level = 99;
  }
  grantPlotFlag(s, 'flag_v11_volume_completed');
  syncUnlockedMaps(s);
  assert.equal(enterVolume12(s, BASE_NOW).ok, true);
  // Equip high-stat test weapon/armor so combat simulations finish swiftly without altering V12 logic
  const makeTestGear = (slot: 'weapon' | 'top', itemId: string, statVal: number) => ({
    uid: `test_${slot}_v12_${itemId}`,
    itemId,
    name: itemId,
    slot,
    rarity: 'primordial' as ItemRarity,
    level: 310,
    quantity: 1,
    locked: false,
    minRealmIndex: 29,
    enhanceLevel: 15,
    baseStats: slot === 'weapon' ? { atk: statVal } : { def: statVal, maxHp: statVal * 4 },
    affixes: Array.from({ length: 4 }, (_, i) => ({
      id: `affix_${slot}_${i + 1}`,
      stat: (slot === 'weapon'
        ? i % 2 === 0
          ? 'atk'
          : i === 3
            ? 'critRate'
            : 'critDmg'
        : i % 2 === 0
          ? 'def'
          : 'maxHp') as 'atk' | 'def' | 'maxHp' | 'critRate' | 'critDmg',
      value: i === 3 ? 0.5 : statVal,
      label: `巅峰词缀${i + 1}`,
    })),
  });
  s.equipment.weapon = makeTestGear('weapon', 'eq_v12_t3_jidao_origin_sword', 1e35);
  s.equipment.top = makeTestGear('top', 'eq_v12_t3_ancestor_crown_armor', 1e35);
  const d = computeDerivedStats(s);
  s.currentHp = d.maxHp;
  s.currentQi = d.maxQi;
  syncVolume12Progress(s, BASE_NOW);
  return s;
}

function makeRunner(state: GameState, startNow = BASE_NOW) {
  let cursor = startNow;

  const completeNode = (nodeId: string, mapId?: string) => {
    finishPriorSoulQuest(state, nodeId);
    const def = EXPLORATION_NODE_MAP[nodeId];
    assert.ok(def, `Missing node definition: ${nodeId}`);
    const targetMap = mapId ?? def.mapId;
    if (!state.unlockedMaps.includes(targetMap)) state.unlockedMaps.push(targetMap);
    state.currentMapId = targetMap;
    if (def?.requiredQuestStarted && state.quests[def.requiredQuestStarted]?.status !== 'active' &&
        state.quests[def.requiredQuestStarted]?.status !== 'completed' &&
        state.quests[def.requiredQuestStarted]?.status !== 'claimed') {
      acceptQuest(state, def.requiredQuestStarted, { bypassPrereqs: true });
    }
    cursor += 1_000;
    if (def.observationDurationSec && def.observationDurationSec > 0) {
      if (state.volume12) state.volume12.v12Corruption = 0;
      const st = startTimedExploration(state, nodeId, cursor);
      assert.equal(st.ok, true, `startTimedExploration(${nodeId}) failed: ${st.message}`);
      const dur = Math.max(10, Math.ceil(def.observationDurationSec * 3 + 20));
      for (let i = 0; i < dur; i += 1) {
        cursor += 1_000;
        advanceGame(state, 1, { now: cursor, speedMultiplier: 1, rng: () => 0.5 });
        if (state.exploration?.completedNodes.includes(nodeId)) break;
      }
    } else if (def.actionType === 'npc_dialogue' && def.targetNpcId) {
      const st = interactNpcForExploration(state, def.targetNpcId, nodeId, 'complete_dialogue');
      assert.equal(st.ok, true, `interactNpcForExploration(${nodeId}) failed: ${st.message}`);
    } else if (def.actionType === 'gather_handin' && def.targetNpcId) {
      const st = interactNpcForExploration(state, def.targetNpcId, nodeId, 'handin_items');
      assert.equal(st.ok, true, `interactNpcForExploration(${nodeId}) handin failed: ${st.message}`);
    } else if (def.puzzleId) {
      solvePuzzle(def.puzzleId, targetMap);
      if (!state.exploration?.completedNodes.includes(nodeId)) {
        cursor += 1_000;
        const st = investigateExplorationNode(state, nodeId, cursor);
        assert.equal(st.ok, true, `investigateExplorationNode(${nodeId}) after puzzle failed: ${st.message}`);
      }
    } else {
      const st = investigateExplorationNode(state, nodeId, cursor);
      assert.equal(st.ok, true, `investigateExplorationNode(${nodeId}) failed: ${st.message}`);
    }
    assert.equal(
      state.exploration?.completedNodes.includes(nodeId),
      true,
      `Node ${nodeId} should be completed`
    );
  };

  const killMonster = (monsterId: string) => {
    const mDef = VOLUME12_MONSTERS[monsterId] ?? MONSTERS[monsterId];
    assert.ok(mDef, `Missing monster definition: ${monsterId}`);
    if (!state.unlockedMaps.includes(mDef.mapId)) state.unlockedMaps.push(mDef.mapId);
    state.currentMapId = mDef.mapId;
    if (state.volume12) state.volume12.v12Corruption = 0;
    const d = computeDerivedStats(state);
    state.currentHp = d.maxHp;
    state.currentQi = d.maxQi;
    cursor += 1_000;
    const st = startCombatActivity(state, mDef.mapId, monsterId, false);
    assert.equal(st.ok, true, `startCombatActivity(${monsterId}) failed: ${st.reason}`);
    let killed = false;
    for (let i = 0; i < 400; i += 1) {
      cursor += 500;
      const ev = advanceGame(state, 0.5, { now: cursor, speedMultiplier: 1, rng: () => 0.5 });
      if (ev.killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true, `Failed to kill ${monsterId}`);
  };

  const claimAllReadyQuests = (excludePrefix?: string) => {
    autoOfferMainQuests(state);
    for (const q of VOLUME12_QUESTS) {
      if (excludePrefix && q.id.startsWith(excludePrefix)) continue;
      if (!state.quests[q.id]) {
        acceptQuest(state, q.id, { bypassPrereqs: true });
      }
      for (const obj of q.objectives) {
        if (obj.type === 'talk' && obj.targetId) {
          interactNpcForQuest(state, obj.targetId, q.id);
        }
      }
    }
    syncQuestProgress(state);
    for (const q of VOLUME12_QUESTS) {
      if (excludePrefix && q.id.startsWith(excludePrefix)) continue;
      if (state.quests[q.id]?.status === 'completed') {
        const res = claimQuestReward(state, q.id);
        assert.equal(res.ok, true, `claimQuestReward(${q.id}) failed: ${res.reason}`);
      }
    }
    cursor += 1_000;
    syncVolume12Progress(state, cursor);
  };

  const solvePuzzle = (puzzleId: string, mapId: string) => {
    if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
    state.currentMapId = mapId;
    const puz = VOLUME12_PUZZLES[puzzleId];
    assert.ok(puz, `Missing puzzle: ${puzzleId}`);
    for (let st = 0; st < puz.stages.length; st += 1) {
      cursor += 1_000;
      const sol = puz.stages[st].solution;
      const res = submitPuzzleAttempt(state, puzzleId, Array.isArray(sol) ? sol : [String(sol)], () => 0.5);
      assert.equal(res.ok, true, `submitPuzzleAttempt(${puzzleId}, stage ${st}) failed: ${res.message}`);
    }
  };

  return {
    completeNode,
    killMonster,
    claimAllReadyQuests,
    solvePuzzle,
    getNow: () => cursor,
    bumpNow: (ms = 1_000) => {
      cursor += ms;
      return cursor;
    },
  };
}

/**
 * Pure zero-H mainline progression up to target level ('P6' | 'P7' | 'P8' | 'P10').
 * NEVER unlocks any xii_h* map and NEVER sets flag_v12_netherworld_clue_found.
 */
function buildZeroHMainlineState(
  target: 'P6' | 'P7' | 'P8' | 'P10',
  name = '零H主线档'
): { state: GameState; runner: ReturnType<typeof makeRunner> } {
  const state = createCleanR29Player(name);
  const runner = makeRunner(state);

  // Supply research materials (no broken seal!)
  addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 300);
  addItemToInventory(state, 'mat_v12_primordial_l2_sample', 300);
  addItemToInventory(state, 'mat_v12_core_black_gold', 20);

  // Ch1..Ch3 -> P1 -> P2
  runner.completeNode('node_v12_m01_ferry_anomaly');
  runner.completeNode('node_v12_m02_wushi_sword_trace');
  runner.completeNode('node_v12_m03_counterflow_array');
  runner.completeNode('node_v12_m03_array_control_hub');
  runner.completeNode('node_v12_m04_tomb_survey');
  runner.completeNode('node_v12_m05_illusion_guard');
  runner.completeNode('node_v12_m05_three_coffin_seal');
  runner.killMonster('v12_boss_soul_river_emperor');
  runner.claimAllReadyQuests('q_v12_h');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P1');

  runner.completeNode('node_v12_m06_duande_counsel');
  runner.completeNode('node_v12_m06_revival_altar_hub');
  runner.completeNode('node_v12_m07_east_pole_flow');
  runner.completeNode('node_v12_m08_epoch_warning');
  runner.completeNode('node_v12_m08_four_poles_coord_array');
  runner.completeNode('node_v12_m09_sever_four_chains');
  runner.completeNode('node_v12_m09_four_poles_law_hub');
  runner.killMonster('v12_boss_tomb_coffin_emperor');
  runner.killMonster('v12_boss_four_poles_emperor');
  runner.claimAllReadyQuests('q_v12_h');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P2');

  // Ch4 -> P3
  runner.completeNode('node_v12_m10_grey_fog_observation');
  runner.claimAllReadyQuests('q_v12_h');
  runner.killMonster('v12_mob_grey_fog_trooper');
  runner.killMonster('v12_mob_grey_fog_trooper');
  runner.completeNode('node_v12_m11_sacrifice_cycle_audit');
  runner.completeNode('node_v12_m12_yefan_henren_and_diguan');
  runner.killMonster('v12_boss_periphery_war_emperor');
  runner.completeNode('node_v12_m13_huang_solitary_projection');
  runner.claimAllReadyQuests('q_v12_h');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P3');

  // Ch5 -> P4 -> P5
  runner.completeNode('node_v12_m14_isolation_sampling');
  for (let i = 0; i < 6; i += 1) runner.killMonster(VOLUME12_TEN_FIEND_IDS[i]);
  runner.completeNode('node_v12_m15_fiend_dao_analysis');
  runner.killMonster('v12_boss_anlan_xiandi');
  runner.claimAllReadyQuests('q_v12_h');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P4');

  runner.completeNode('node_v12_m16_anlan_mist_record');
  for (let i = 6; i < 10; i += 1) runner.killMonster(VOLUME12_TEN_FIEND_IDS[i]);
  runner.killMonster('v12_boss_anlan_jidao');
  runner.completeNode('node_v12_m17_unseal_core_gate');
  runner.claimAllReadyQuests('q_v12_h');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P5');

  // Ch6 Outer Core -> P6
  runner.completeNode('node_v12_m18_legion_orders_audit');
  runner.claimAllReadyQuests('q_v12_h');
  runner.killMonster('v12_mob_core_legion_xianwang');
  runner.killMonster('v12_mob_core_legion_xianwang');
  runner.completeNode('node_v12_m18_perimeter_seal_telemetry');
  runner.completeNode('node_v12_m19_palaces_survey');
  runner.completeNode('node_v12_m19_palace_anomaly_array');
  runner.killMonster('v12_boss_core_palace_emperor');
  runner.claimAllReadyQuests('q_v12_h');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P6');

  if (target === 'P6') return { state, runner };

  // Ch6 Deep Core (Zero-H!) -> P7
  runner.completeNode('node_v12_m20_revival_circuit_study');
  runner.completeNode('node_v12_m20_coffin_reunion_dissection');
  runner.completeNode('node_v12_m21_consciousness_spectrum');
  runner.completeNode('node_v12_m21_deep_vein_cross_verify');
  runner.claimAllReadyQuests('q_v12_h');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P7');

  runner.completeNode('node_v12_m21_severed_vein_topology');
  runner.claimAllReadyQuests('q_v12_h');
  if (target === 'P7') return { state, runner };

  // Ch7 Periphery -> P8
  runner.completeNode('node_v12_m22_sage_assembly_altar');
  runner.killMonster('v12_boss_anlan_altar_protector');
  runner.claimAllReadyQuests('q_v12_h');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P8');
  if (target === 'P8') return { state, runner };

  // Ch7 Oblivion Hall + Ash Decode (P8!) + Ancestors -> P9 -> P10
  runner.completeNode('node_v12_m23_revival_trace_verify');
  for (let i = 0; i < 6; i += 1) {
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis', runner.bumpNow()).ok, true);
  }
  for (let i = 0; i < 5; i += 1) {
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis', runner.bumpNow()).ok, true);
  }
  for (let i = 0; i < 3; i += 1) {
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_ancestor_ash_decode', runner.bumpNow()).ok, true);
  }
  for (let i = 0; i < 5; i += 1) runner.killMonster(VOLUME12_ANCESTOR_BOSS_IDS[i]);
  runner.claimAllReadyQuests('q_v12_h');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P9');

  for (let i = 5; i < 10; i += 1) runner.killMonster(VOLUME12_ANCESTOR_BOSS_IDS[i]);
  runner.completeNode('node_v12_m24_coffin_ash_probe');
  runner.claimAllReadyQuests('q_v12_h');
  for (let i = 0; i < 2; i += 1) {
    assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis', runner.bumpNow()).ok, true);
  }
  assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_final_cut', runner.bumpNow()).ok, true);
  assert.equal(advanceV12ResearchTrack(state, 'act_res_con_final_synthesis', runner.bumpNow()).ok, true);
  const p10Res = advanceV12AuthorityLevel(state); assert.equal(p10Res.currentLevel, 'P10', `P10 failed: dao=${state.volume12?.daoTraceInsight}, res=${JSON.stringify(state.volume12?.researchProgress)}, msg=${p10Res.message}`);

  return { state, runner };
}

describe('Stage XII-CONTENT-01-IMPL-01: Ancient Netherworld Side-Line Decoupling & Full Acceptance', () => {
  it('Structural Invariants: REALMS(30), Dao Trace(72/150), VOLUME12_NODES(34)+EXPLORATION_NODE_MAP, VOLUME12_RECIPES(7)+CRAFTING_RECIPES, single broken-seal source', () => {
    assert.equal(REALMS.length, 30);
    assert.equal(VOLUME12_R29_CANONICAL_STAGES.length, 13);

    assert.equal(VOLUME12_DAO_TRACE_REWARD_SOURCES.length, 72);
    const daoSum = VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((acc, s) => acc + s.amount, 0);
    assert.equal(daoSum, 150);
    assert.equal(VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES.length, 7);
    assert.equal(
      VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES.reduce((acc, s) => acc + s.amount, 0),
      10
    );

    assert.equal(VOLUME12_NODES.length, 34 + 15 + 15 + 15); // Original registry + soul river + emperor tomb + four poles additions
    assert.ok(VOLUME12_NODES.some((n) => n.id === 'node_v12_m20_coffin_reunion_dissection'));
    assert.ok(EXPLORATION_NODE_MAP['node_v12_m20_coffin_reunion_dissection']);

    assert.equal(VOLUME12_RECIPES.length, 7);
    assert.ok(VOLUME12_RECIPES.some((r) => r.id === 'craft_v12_h_mingxin_lotus_pill'));
    assert.ok(CRAFTING_RECIPES.some((r) => r.id === 'craft_v12_h_mingxin_lotus_pill'));

    // P8 authority enforcement for act_res_rev_ancestor_ash_decode
    const ashDef = VOLUME12_RESEARCH_MATERIAL_ACTION_MAP['act_res_rev_ancestor_ash_decode'];
    assert.ok(ashDef);
    assert.equal(ashDef.requiredAuthority, 'P8');
    assert.equal(VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY['act_res_rev_ancestor_ash_decode'], 'P8');
    assert.equal(ashDef.maxRuns, 3);
    assert.equal(ashDef.pctGainPerRun, 5);
    assert.deepEqual(ashDef.costItems, [
      { itemId: 'mat_v12_core_black_gold', count: 4 },
      { itemId: 'mat_v12_primordial_l1_fragment', count: 5 },
    ]);

    // Broken seal single-source check
    const sov = VOLUME12_MONSTERS['v12_boss_netherworld_sovereign'];
    assert.ok(sov);
    assert.equal(
      sov.drops.some((d) => d.itemId === 'item_v12_netherworld_broken_seal'),
      false,
      'Sovereign must not drop broken seal'
    );
    assert.equal(
      sov.drops.some((d) => d.itemId === 'mat_v12_primordial_l1_fragment'),
      true,
      'Sovereign must drop L1 fragments'
    );
    const qH04 = VOLUME12_QUESTS.find((q) => q.id === 'q_v12_h04_samsara_source');
    assert.ok(qH04);
    assert.equal(
      (qH04.rewards.items ?? []).some((i) => i.itemId === 'item_v12_netherworld_broken_seal'),
      false,
      'q_v12_h04_samsara_source must not duplicate broken seal'
    );
  });

  it('TC-01 & TC-02: Zero-H player reaches P7, unlocks XII-22 & slot_combat, and completes Ch1-Ch7 mainline to P10', () => {
    const { state } = buildZeroHMainlineState('P7', 'TC01-零H升P7');
    assert.equal(state.exploration!.completedNodes.some((n) => n.startsWith('node_v12_h')), false);
    assert.equal(state.defeatedBosses.includes('v12_boss_netherworld_sovereign'), false);
    assert.equal(state.volume12?.netherworldDarkLine?.coreReturnVerified ?? false, false);
    assert.equal(state.volume12?.authorityLevel, 'P7');
    assert.equal(state.volume12?.coreProgression?.layer2Completed, true);
    assert.equal(canTravelVolume12Map(state, 'xii_m22_myriad_ancestor_altar_periphery').ok, true);
    assert.equal(getV12ResonanceSlotUnlockStatus(state, 'slot_combat').unlocked, true);
    assert.equal(state.quests['q_v12_ch6_05_severed_vein_survey']?.status, 'claimed');

    // Also verify P7 cannot execute P8-gated act_res_rev_ancestor_ash_decode
    const blockedAtP7 = advanceV12ResearchTrack(state, 'act_res_rev_ancestor_ash_decode', BASE_NOW + 500_000);
    assert.equal(blockedAtP7.ok, false, 'act_res_rev_ancestor_ash_decode must require P8');
  });

  it('TC-03 & TC-04 & TC-05: Zero-H Route A reaches 100% revival step-by-step (with exact P8 ash decode costs), 150 Dao Trace, P10, R29 deep, C01-C11, shatter_origin & Copper Coffin unlock', () => {
    const state = createCleanR29Player('TC03-04-05-零H真结局');
    const runner = makeRunner(state);

    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 300);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 300);
    addItemToInventory(state, 'mat_v12_core_black_gold', 12);

    // Progress through Ch1..Ch3
    runner.completeNode('node_v12_m01_ferry_anomaly');
    runner.completeNode('node_v12_m02_wushi_sword_trace');
    runner.completeNode('node_v12_m03_counterflow_array');
    runner.completeNode('node_v12_m03_array_control_hub');
    runner.completeNode('node_v12_m04_tomb_survey');
    runner.completeNode('node_v12_m05_illusion_guard');
    runner.completeNode('node_v12_m05_three_coffin_seal');
    runner.killMonster('v12_boss_soul_river_emperor');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P1');

    runner.completeNode('node_v12_m06_duande_counsel');
    runner.completeNode('node_v12_m06_revival_altar_hub');
    assert.equal(state.volume12?.researchProgress?.revivalPct, 5);
    runner.completeNode('node_v12_m07_east_pole_flow');
    runner.completeNode('node_v12_m08_epoch_warning');
    runner.completeNode('node_v12_m08_four_poles_coord_array');
      runner.completeNode('node_v12_m09_sever_four_chains');
      runner.completeNode('node_v12_m09_four_poles_law_hub');
      runner.killMonster('v12_boss_tomb_coffin_emperor');
  runner.killMonster('v12_boss_four_poles_emperor');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P2');

    // Ch4
    runner.completeNode('node_v12_m10_grey_fog_observation');
  runner.claimAllReadyQuests('q_v12_h');
  runner.killMonster('v12_mob_grey_fog_trooper');
  runner.killMonster('v12_mob_grey_fog_trooper');
    runner.completeNode('node_v12_m11_sacrifice_cycle_audit');
    assert.equal(state.volume12?.researchProgress?.revivalPct, 15);
    runner.completeNode('node_v12_m12_yefan_henren_and_diguan');
    runner.killMonster('v12_boss_periphery_war_emperor');
    runner.completeNode('node_v12_m13_huang_solitary_projection');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P3');

    // Ch5
    runner.completeNode('node_v12_m14_isolation_sampling');
    for (let i = 0; i < 6; i += 1) runner.killMonster(VOLUME12_TEN_FIEND_IDS[i]);
    runner.completeNode('node_v12_m15_fiend_dao_analysis');
    runner.killMonster('v12_boss_anlan_xiandi');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P4');

    runner.completeNode('node_v12_m16_anlan_mist_record');
    for (let i = 6; i < 10; i += 1) runner.killMonster(VOLUME12_TEN_FIEND_IDS[i]);
    runner.killMonster('v12_boss_anlan_jidao');
    runner.completeNode('node_v12_m17_unseal_core_gate');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P5');

    // Ch6 Outer -> boss_core_palace (+5% => 20%)
    runner.completeNode('node_v12_m18_legion_orders_audit');
    runner.claimAllReadyQuests('q_v12_h');
    runner.killMonster('v12_mob_core_legion_xianwang');
    runner.killMonster('v12_mob_core_legion_xianwang');
    runner.completeNode('node_v12_m18_perimeter_seal_telemetry');
    runner.completeNode('node_v12_m19_palaces_survey');
    runner.completeNode('node_v12_m19_palace_anomaly_array');
    runner.killMonster('v12_boss_core_palace_emperor');
    assert.equal(state.volume12?.researchProgress?.revivalPct, 20);
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P6');

    // Ch6 Deep -> m20_circuit (35) -> q_ch6_03 (50) -> m20_dissect (65)
    runner.completeNode('node_v12_m20_revival_circuit_study');
    assert.equal(state.volume12?.researchProgress?.revivalPct, 35);
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(state.volume12?.researchProgress?.revivalPct, 50);
    runner.completeNode('node_v12_m20_coffin_reunion_dissection');
    assert.equal(state.volume12?.researchProgress?.revivalPct, 65);
    runner.completeNode('node_v12_m21_consciousness_spectrum');
    runner.completeNode('node_v12_m21_deep_vein_cross_verify');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P7');
    runner.completeNode('node_v12_m21_severed_vein_topology');
    runner.claimAllReadyQuests('q_v12_h');

    // Ch7 Periphery -> P8
    runner.completeNode('node_v12_m22_sage_assembly_altar');
    runner.killMonster('v12_boss_anlan_altar_protector');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P8');

    // m23_trace (75) -> anc_01 (80)
    runner.completeNode('node_v12_m23_revival_trace_verify');
    assert.equal(state.volume12?.researchProgress?.revivalPct, 75);
    runner.killMonster(VOLUME12_ANCESTOR_BOSS_IDS[0]);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 80);

    // 3x act_res_rev_ancestor_ash_decode at P8: deducts 12 black gold + 15 L1 -> 85 -> 90 -> 95
    const l1BeforeAsh = getItemCount(state, 'mat_v12_primordial_l1_fragment');
    const bgBeforeAsh = getItemCount(state, 'mat_v12_core_black_gold');
    assert.ok(bgBeforeAsh >= 12);
    for (const expectedPct of [85, 90, 95]) {
      const r = advanceV12ResearchTrack(state, 'act_res_rev_ancestor_ash_decode', runner.bumpNow());
      assert.equal(r.ok, true, r.message);
      assert.equal(state.volume12?.researchProgress?.revivalPct, expectedPct);
    }
    assert.equal(bgBeforeAsh - getItemCount(state, 'mat_v12_core_black_gold'), 12);
    assert.equal(l1BeforeAsh - getItemCount(state, 'mat_v12_primordial_l1_fragment'), 15);
    // 4th run rejected
    addItemToInventory(state, 'mat_v12_core_black_gold', 4);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_ancestor_ash_decode', runner.bumpNow()).ok, false);

    // Complete remaining research & ancestors -> P9 -> P10 -> 150 Dao Trace
    for (let i = 0; i < 6; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis', runner.bumpNow()).ok, true);
    }
    for (let i = 0; i < 5; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis', runner.bumpNow()).ok, true);
    }
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P9');

    for (let i = 1; i < 10; i += 1) runner.killMonster(VOLUME12_ANCESTOR_BOSS_IDS[i]);
    runner.completeNode('node_v12_m24_coffin_ash_probe');
    runner.claimAllReadyQuests('q_v12_h');
    for (let i = 0; i < 2; i += 1) {
      assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis', runner.bumpNow()).ok, true);
    }
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_final_cut', runner.bumpNow()).ok, true);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 100);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_con_final_synthesis', runner.bumpNow()).ok, true);
    const p10Res = advanceV12AuthorityLevel(state); assert.equal(p10Res.currentLevel, 'P10', `P10 failed: dao=${state.volume12?.daoTraceInsight}, res=${JSON.stringify(state.volume12?.researchProgress)}, msg=${p10Res.message}`);

    // Verify zero-H & 150 Dao Trace & all 24 mainline maps unlocked
    assert.equal(state.exploration!.completedNodes.some((n) => n.startsWith('node_v12_h')), false);
    assert.equal(state.volume12?.daoTraceInsight, 150);
    const mainlineMaps = VOLUME12_ALL_MAP_IDS.filter((m) => !m.startsWith('xii_h'));
    for (const mId of mainlineMaps) {
      assert.equal(state.unlockedMaps.includes(mId), true, `Mainline map ${mId} should be unlocked`);
    }

    // Break through R29 13 stages -> r29_jidao_deep
    for (let i = 0; i < 14 && state.volume12?.r29StageId !== 'r29_jidao_deep'; i += 1) {
      const br = attemptV12R29InternalBreakthrough(state);
      assert.equal(br.ok, true, br.message);
    }
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');

    // TC-05: C01-C11 -> triggerAltarFinalBattle -> shatter 4 nodes -> kill Plateau Consciousness -> shatter_origin
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const trig = triggerAltarFinalBattle(state, 'sages', runner.bumpNow());
    assert.equal(trig.ok, true, trig.message);
    for (let idx = 0; idx < 4; idx += 1) {
      const atk = attackAltarSourceNode(state, idx as 0 | 1 | 2 | 3, 1.0e32);
      assert.equal(atk.ok, true, atk.message);
    }
    assert.deepEqual(state.volume12?.altarFinalBattle?.nodesRemaining, [false, false, false, false]);
    assert.equal(state.lore.plotFlags.includes('flag_v12_altar_origin_shattered'), true);

    runner.killMonster('v12_boss_plateau_consciousness');
    assert.equal(state.volume12?.altarFinalBattle?.tenAncestorsDefeatedInFinal, true);
    assert.equal(state.volume12?.altarFinalBattle?.playerDeliveredFinalShatter, true);

    const readiness = evaluateV12ShatterOriginReadiness(state);
    assert.equal(readiness.ready, true, `Readiness failed: ${JSON.stringify(readiness.conditions.filter((c) => !c.met))}`);

    const endRes = resolveVolume12Ending(state, 'shatter_origin', runner.bumpNow());
    assert.equal(endRes.ok, true, endRes.message);
    assert.equal(endRes.ending, 'shatter_origin');
    assert.equal(state.volume12?.endingLocked, true);
    assert.equal(state.volume12?.copperCoffinLordPrereqUnlocked, true);
    assert.equal(checkV12CopperCoffinLordUnlock(state).unlockedViaV12TrueEnding, true);
    assert.equal(state.realmIndex, 29);
  });

  it('TC-06 & TC-07 & TC-08 & TC-09: H04 rewards, single broken seal, no repeat claims, 100% revival cap on double route, and H Dao Trace blocked for new saves', () => {
    const { state, runner } = buildZeroHMainlineState('P7', 'TC06-09-古地府支线');

    // H maps must NOT grant relocated Dao Trace to new saves
    const daoBeforeH = state.volume12?.daoTraceInsight ?? 0;
    assert.equal(recordV12DaoTraceSource(state, 'dao_node_h01').ok, false);

    // Complete H01-H04 + puzzle + sovereign + core return
    grantPlotFlag(state, 'flag_v12_netherworld_clue_found');
    runner.completeNode('node_v12_h01_gate_survey');
    runner.completeNode('node_v12_h02_legion_roster');
    runner.completeNode('node_v12_h03_transport_pipeline');
    runner.completeNode('node_v12_h04_decode_revival_proof');
    runner.solvePuzzle('puz_v12_netherworld_archive_decode', 'xii_h04_samsara_source_chamber');
    runner.killMonster('v12_boss_netherworld_sovereign');
    runner.completeNode('node_v12_h04_netherworld_core_conduit');

    const copperBeforeReturn = state.copper;
    const lotusBeforeReturn = getItemCount(state, 'pill_v12_pure_lotus_dew');
    const residueBeforeReturn = getItemCount(state, 'mat_v12_dao_trace_residue');
    runner.claimAllReadyQuests();

    // TC-06: H04 core return rewards & single broken seal
    assert.equal(state.quests['q_v12_h04_core_return']?.status, 'claimed');
    assert.ok(state.copper - copperBeforeReturn >= 30_000_000);
    assert.ok(getItemCount(state, 'pill_v12_pure_lotus_dew') - lotusBeforeReturn >= 2);
    assert.ok(getItemCount(state, 'mat_v12_dao_trace_residue') - residueBeforeReturn >= 3);
    assert.equal(getItemCount(state, 'item_v12_netherworld_broken_seal'), 1, 'Exactly 1 broken seal from puzzle');
    assert.equal(state.volume12?.daoTraceInsight, daoBeforeH, 'New save H01-H04 must not grant relocated Dao Trace');

    // Can craft craft_v12_h_mingxin_lotus_pill with soul sand x4 + soul calming grass x2
    addItemToInventory(state, 'mat_v12_soul_sand', 4);
    addItemToInventory(state, 'herb_v12_soul_calming_grass', 2);
    const craftRes = startCraftingActivity(state, 'craft_v12_h_mingxin_lotus_pill', runner.bumpNow());
    assert.equal(craftRes.ok, true, craftRes.reason);

    // Can equip insc_cmb_ancestor_counter in slot_combat
    const eqRes = equipV12ResonanceInscription(state, 'slot_combat', 'insc_cmb_ancestor_counter', runner.bumpNow());
    assert.equal(eqRes.ok, true, eqRes.message);

    // TC-07: Idempotent rejection on repeat node/puzzle/quest
    assert.equal(startTimedExploration(state, 'node_v12_h01_gate_survey', runner.bumpNow()).ok, false);
    submitPuzzleAttempt(state, 'puz_v12_netherworld_archive_decode', ['any'], () => 0.5);
    assert.equal(getItemCount(state, 'item_v12_netherworld_broken_seal'), 1, 'Repeat puzzle attempt must not duplicate seal');
    assert.equal(claimQuestReward(state, 'q_v12_h04_core_return').ok, false);

    // TC-08: Double-route revival pool (65% mainline + 30% H natural = 95%, +10% seal analysis => strictly capped at 100%, not 105%)
    assert.equal(state.volume12?.researchProgress?.revivalPct, 95);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis', runner.bumpNow()).ok, true);
    assert.equal(state.volume12?.researchProgress?.revivalPct, 100);
    const bgBefore = getItemCount(state, 'mat_v12_core_black_gold');
    const actStatus = getV12ResearchActionStatus(state, 'act_res_rev_final_cut');
    assert.equal(actStatus?.canExecute, false);
    assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_final_cut', runner.bumpNow()).ok, false);
    assert.equal(getItemCount(state, 'mat_v12_core_black_gold'), bgBefore);
  });

  it('TC-10: Isolated H04 at P5 without Core L1/L2 cannot jump to P6/P7/P8', () => {
    const state = createCleanR29Player('TC10-孤立H04防越权');
    const runner = makeRunner(state);

    // Progress to P5
    runner.completeNode('node_v12_m01_ferry_anomaly');
    runner.completeNode('node_v12_m02_wushi_sword_trace');
    runner.completeNode('node_v12_m03_counterflow_array');
    runner.completeNode('node_v12_m03_array_control_hub');
    runner.completeNode('node_v12_m04_tomb_survey');
    runner.completeNode('node_v12_m05_illusion_guard');
    runner.completeNode('node_v12_m05_three_coffin_seal');
    runner.killMonster('v12_boss_soul_river_emperor');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P1');

    runner.completeNode('node_v12_m06_duande_counsel');
    runner.completeNode('node_v12_m06_revival_altar_hub');
    runner.completeNode('node_v12_m07_east_pole_flow');
    runner.completeNode('node_v12_m08_epoch_warning');
    runner.completeNode('node_v12_m08_four_poles_coord_array');
      runner.completeNode('node_v12_m09_sever_four_chains');
      runner.completeNode('node_v12_m09_four_poles_law_hub');
      runner.killMonster('v12_boss_tomb_coffin_emperor');
  runner.killMonster('v12_boss_four_poles_emperor');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P2');

    runner.completeNode('node_v12_m10_grey_fog_observation');
  runner.claimAllReadyQuests('q_v12_h');
  runner.killMonster('v12_mob_grey_fog_trooper');
  runner.killMonster('v12_mob_grey_fog_trooper');
    runner.completeNode('node_v12_m11_sacrifice_cycle_audit');
    runner.completeNode('node_v12_m12_yefan_henren_and_diguan');
    runner.killMonster('v12_boss_periphery_war_emperor');
    runner.completeNode('node_v12_m13_huang_solitary_projection');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P3');

    runner.completeNode('node_v12_m14_isolation_sampling');
    for (let i = 0; i < 6; i += 1) runner.killMonster(VOLUME12_TEN_FIEND_IDS[i]);
    runner.completeNode('node_v12_m15_fiend_dao_analysis');
    runner.killMonster('v12_boss_anlan_xiandi');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P4');

    runner.completeNode('node_v12_m16_anlan_mist_record');
    for (let i = 6; i < 10; i += 1) runner.killMonster(VOLUME12_TEN_FIEND_IDS[i]);
    runner.killMonster('v12_boss_anlan_jidao');
    runner.completeNode('node_v12_m17_unseal_core_gate');
    runner.claimAllReadyQuests('q_v12_h');
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P5');

    // Complete H01-H04 archive decode & sovereign at P5 (no Core L1/L2)
    grantPlotFlag(state, 'flag_v12_netherworld_clue_found');
    runner.completeNode('node_v12_h01_gate_survey');
    runner.completeNode('node_v12_h02_legion_roster');
    runner.completeNode('node_v12_h03_transport_pipeline');
    runner.completeNode('node_v12_h04_decode_revival_proof');
    runner.solvePuzzle('puz_v12_netherworld_archive_decode', 'xii_h04_samsara_source_chamber');
    runner.killMonster('v12_boss_netherworld_sovereign');
    runner.claimAllReadyQuests();

    // Core conduit requires P6 -> rejected at P5
    assert.equal(checkV12OperationAuthority(state, 'exploration_node', 'node_v12_h04_netherworld_core_conduit').ok, false);
    assert.equal(state.volume12?.netherworldDarkLine?.stage, 'h04_archive_decoded');
    assert.equal(state.volume12?.netherworldDarkLine?.coreReturnVerified, false);
    assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P5');
  });

  it('TC-11 & TC-12: Legacy save preserves H research/gear/inscription & legacy H Dao Trace (10 pts) with overflow ledger', () => {
    const { state, runner } = buildZeroHMainlineState('P10', 'TC11-12-旧档兼容');

    // Simulate legacy save that had H01-H04 completed, H research, H gear, and all 7 legacy H Dao Trace sources
    state.exploration!.completedNodes.push(
      'node_v12_h01_gate_survey',
      'node_v12_h02_legion_roster',
      'node_v12_h03_transport_pipeline',
      'node_v12_h04_decode_revival_proof',
      'node_v12_h04_netherworld_core_conduit'
    );
    state.exploration!.puzzles['puz_v12_netherworld_archive_decode'] = {
      puzzleId: 'puz_v12_netherworld_archive_decode',
      currentStage: 3,
      solved: true,
      attempts: 1,
      hintsUnlocked: 0,
      perfectClear: true,
    };
    state.defeatedBosses.push('v12_boss_netherworld_sovereign');
    state.quests['q_v12_h04_samsara_source'] = { questId: 'q_v12_h04_samsara_source', status: 'claimed', progress: [1] };
    state.quests['q_v12_h04_core_return'] = { questId: 'q_v12_h04_core_return', status: 'claimed', progress: [1] };
    addItemToInventory(state, 'eq_v12_t2_nether_account_ring', 1);

    // Strip the 7 new mainline Dao sources and inject the 7 legacy H Dao sources (keeping total at 145)
    const relocatedIds = new Set([
      'dao_quest_ch4_03',
      'dao_quest_ch5_01',
      'dao_quest_ch5_02',
      'dao_quest_ch6_01',
      'dao_quest_ch6_02',
      'dao_node_m20_dissect',
      'dao_quest_ch6_05',
      'dao_boss_anc_10', // remove 1 extra (5 pts? anc_10 is 2 pts; remove anc_08,09,10 = 5 pts -> 145)
    ]);
    // Remove 5 pts of mainline + the 7 relocated (10 pts), add 10 pts of legacy H => 145 pts
    const toRemove = new Set([
      'dao_quest_ch4_03',
      'dao_quest_ch5_01',
      'dao_quest_ch5_02',
      'dao_quest_ch6_01',
      'dao_quest_ch6_02',
      'dao_node_m20_dissect',
      'dao_quest_ch6_05',
      'dao_node_m24', // 3 pts
      'dao_quest_ch7_02', // 2 pts -> total removed = 15 pts; adding 10 legacy H pts => 145 pts
    ]);
    // Also remove world triggers for m24 & ch7_02 temporarily so backfill only triggers the 7 relocated (+10 pts)
    state.exploration!.completedNodes = state.exploration!.completedNodes.filter(
      (n) => n !== 'node_v12_m24_coffin_ash_probe'
    );
    delete state.quests['q_v12_ch7_02_ten_ancestors'];
    state.volume12!.daoTraceSourcesRecorded = (state.volume12!.daoTraceSourcesRecorded ?? []).filter(
      (id) => !toRemove.has(id)
    );
    for (const leg of VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES) {
      state.volume12!.daoTraceSourcesRecorded!.push(leg.id);
    }
    state.volume12!.daoTraceInsight = 145;
    state.volume12!.researchSourcesRecorded!.push(
      'res_rev_h01_gate',
      'res_rev_h03_pipeline',
      'res_rev_h04_decode',
      'res_rev_puz_netherworld'
    );

    const residueBefore = getItemCount(state, 'mat_v12_dao_trace_residue');

    // Serialize + Parse legacy save + syncVolume12Progress
    const raw = serializeGameStateToJson(state);
    const loaded = parseSaveJson(raw, runner.bumpNow());
    assert.ok(loaded, 'parseSaveJson failed');
    syncVolume12Progress(loaded, runner.bumpNow());

    // TC-11: Legacy H research, coreReturnVerified, and ring preserved
    assert.equal(loaded.volume12?.researchProgress?.revivalPct, 100);
    assert.equal(loaded.volume12?.netherworldDarkLine?.coreReturnVerified, true);
    assert.equal(getItemCount(loaded, 'eq_v12_t2_nether_account_ring'), 1);
    for (const leg of VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES) {
      assert.equal(loaded.volume12?.daoTraceSourcesRecorded?.includes(leg.id), true, `Legacy ${leg.id} preserved`);
    }

    // TC-12: 145 + 10 (backfilled relocated mainline sources) => 150 cap + 5 overflow -> 5 residue
    assert.equal(loaded.volume12?.daoTraceInsight, 150);
    const overflowTotal = (loaded.volume12?.daoTraceOverflowSourcesRecorded ?? []).reduce(
      (acc: number, e) => acc + e.overflowAmount,
      0
    );
    assert.equal(overflowTotal, 5);
    assert.equal(getItemCount(loaded, 'mat_v12_dao_trace_residue') - residueBefore, 5);
  });

  it('TC-13 & TC-14: Legacy P6 (0 H) advances seamlessly to P7; online vs offline node_v12_m20_coffin_reunion_dissection parity & forged timer rejection', () => {
    const { state: onlineState, runner: onlineRunner } = buildZeroHMainlineState('P6', 'TC14-在线');
    onlineRunner.completeNode('node_v12_m20_revival_circuit_study');
    onlineRunner.completeNode('node_v12_m21_consciousness_spectrum');
    onlineRunner.claimAllReadyQuests('q_v12_h');

    // Clone exact P6 state for offline twin
    const offlineState = parseSaveJson(serializeGameStateToJson(onlineState), onlineRunner.bumpNow())!;
    const t0 = onlineRunner.bumpNow();

    // Start node_v12_m20_coffin_reunion_dissection on both
    onlineState.currentMapId = 'xii_m20_ancestor_slumber_court';
    offlineState.currentMapId = 'xii_m20_ancestor_slumber_court';
    onlineState.volume12!.v12Corruption = 0;
    offlineState.volume12!.v12Corruption = 0;
    assert.equal(startTimedExploration(onlineState, 'node_v12_m20_coffin_reunion_dissection', t0).ok, true);
    assert.equal(startTimedExploration(offlineState, 'node_v12_m20_coffin_reunion_dissection', t0).ok, true);

    // Online: advance 60s
    for (let s = 1; s <= 60; s += 1) {
      advanceGame(onlineState, 1, { now: t0 + s * 1_000, speedMultiplier: 1, rng: () => 0.5 });
    }
    // Offline: settle 60s via calculateAndApplyOfflineProgress
    calculateAndApplyOfflineProgress(offlineState, 60, { now: t0 + 60_000, rng: () => 0.5 });

    assert.equal(
      onlineState.exploration?.completedNodes.includes('node_v12_m20_coffin_reunion_dissection'),
      true
    );
    assert.equal(
      offlineState.exploration?.completedNodes.includes('node_v12_m20_coffin_reunion_dissection'),
      true
    );
    assert.equal(onlineState.volume12?.daoTraceInsight, offlineState.volume12?.daoTraceInsight);
    assert.equal(
      onlineState.volume12?.researchProgress?.revivalPct,
      offlineState.volume12?.researchProgress?.revivalPct
    );

    // Complete deep vein cross verify on both -> seamless P7 + XII-22 + slot_combat (TC-13)
    const t1 = t0 + 70_000;
    onlineState.currentMapId = 'xii_m21_plateau_consciousness_abyss';
    offlineState.currentMapId = 'xii_m21_plateau_consciousness_abyss';
    onlineState.volume12!.v12Corruption = 0;
    offlineState.volume12!.v12Corruption = 0;
    assert.equal(startTimedExploration(onlineState, 'node_v12_m21_deep_vein_cross_verify', t1).ok, true);
    assert.equal(startTimedExploration(offlineState, 'node_v12_m21_deep_vein_cross_verify', t1).ok, true);
    for (let s = 1; s <= 70; s += 1) {
      advanceGame(onlineState, 1, { now: t1 + s * 1_000, speedMultiplier: 1, rng: () => 0.5 });
    }
    calculateAndApplyOfflineProgress(offlineState, 70, { now: t1 + 70_000, rng: () => 0.5 });

    assert.equal(onlineState.volume12?.authorityLevel, 'P7');
    assert.equal(offlineState.volume12?.authorityLevel, 'P7');
    assert.equal(canTravelVolume12Map(onlineState, 'xii_m22_myriad_ancestor_altar_periphery').ok, true);
    assert.equal(canTravelVolume12Map(offlineState, 'xii_m22_myriad_ancestor_altar_periphery').ok, true);
    assert.equal(getV12ResonanceSlotUnlockStatus(onlineState, 'slot_combat').unlocked, true);
    assert.equal(getV12ResonanceSlotUnlockStatus(offlineState, 'slot_combat').unlocked, true);

    // Forged timer injection on a P5 save must be rejected by tickExplorationTimers
    const forged = createCleanR29Player('TC14-伪造定时器');
    if (!forged.exploration!.activeTimers) forged.exploration!.activeTimers = {};
    forged.exploration!.activeTimers['node_v12_m20_coffin_reunion_dissection'] = {
      nodeId: 'node_v12_m20_coffin_reunion_dissection',
      startedAt: BASE_NOW,
      durationSec: 25,
      elapsedSec: 25,
    };
    tickExplorationTimers(forged, 10, { settledVia: 'offline', now: BASE_NOW + 30_000 });
    assert.equal(
      forged.exploration?.completedNodes.includes('node_v12_m20_coffin_reunion_dissection'),
      false,
      'Forged P5 timer for P6 node must be rejected'
    );
  });

  it('TC-15 & TC-16: Post-shatter_origin H exploration allowed while ending stays locked; XII-24 manual trigger & corruption_ending read-only lock preserved', () => {
    const { state, runner } = buildZeroHMainlineState('P10', 'TC15-16-终局与补探');
    for (let i = 0; i < 14 && state.volume12?.r29StageId !== 'r29_jidao_deep'; i += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state).ok, true);
    }

    // TC-16a: Auto-idle / offline on XII-24 before manual triggerAltarFinalBattle must NEVER defeat Plateau Consciousness
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const preTriggerStart = startCombatActivity(
      state,
      VOLUME12_ALTAR_FINAL_MAP_ID,
      'v12_boss_plateau_consciousness',
      false
    );
    assert.equal(preTriggerStart.ok, false, 'Plateau Consciousness cannot be fought before manual trigger');

    // Now trigger and complete shatter_origin
    assert.equal(triggerAltarFinalBattle(state, 'sages', runner.bumpNow()).ok, true);
    for (let idx = 0; idx < 4; idx += 1) {
      assert.equal(attackAltarSourceNode(state, idx as 0 | 1 | 2 | 3, 1.0e32).ok, true);
    }
    runner.killMonster('v12_boss_plateau_consciousness');
    assert.equal(resolveVolume12Ending(state, 'shatter_origin', runner.bumpNow()).ok, true);
    assert.equal(checkGlobalSaveWriteAccess(state, runner.bumpNow(), 'post_true_ending_h01').allowed, true);

    // TC-15: Backtrack to H01-H04 after shatter_origin
    grantPlotFlag(state, 'flag_v12_netherworld_clue_found');
    runner.completeNode('node_v12_h01_gate_survey');
    runner.completeNode('node_v12_h02_legion_roster');
    runner.completeNode('node_v12_h03_transport_pipeline');
    runner.completeNode('node_v12_h04_decode_revival_proof');
    runner.solvePuzzle('puz_v12_netherworld_archive_decode', 'xii_h04_samsara_source_chamber');
    runner.killMonster('v12_boss_netherworld_sovereign');
    runner.completeNode('node_v12_h04_netherworld_core_conduit');
    runner.claimAllReadyQuests();

    assert.equal(state.quests['q_v12_h04_core_return']?.status, 'claimed');
    assert.equal(state.volume12?.endingReached, 'shatter_origin');
    assert.equal(state.volume12?.endingLocked, true);

    // TC-16b: corruption_ending read-only lock blocks H map writes
    const badEnd = createCleanR29Player('TC16-坏结局只读');
    badEnd.volume12!.endingReached = 'corruption_ending';
    badEnd.volume12!.endingLocked = true;
    badEnd.volume12!.endingHistory = ['corruption_ending'];
    assert.equal(checkGlobalSaveWriteAccess(badEnd, BASE_NOW + 1_000, 'explore_h01').allowed, false);
    assert.equal(startTimedExploration(badEnd, 'node_v12_h01_gate_survey', BASE_NOW + 1_000).ok, false);
  });

  it('TC-17 & UI SSR: R29 13 stages, resist <= 0.85, M_gear <= 12.5, M_panel <= 6075 unchanged; Volume12View reflects optional H side-line & black gold counter', () => {
    const { state } = buildZeroHMainlineState('P10', 'TC17-数值与UI');
    for (let i = 0; i < 14 && state.volume12?.r29StageId !== 'r29_jidao_deep'; i += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state).ok, true);
    }

    assert.equal(REALMS.length, 30);
    assert.equal(VOLUME12_R29_CANONICAL_STAGES.length, 13);
    assert.equal(V12_CORRUPTION_RESIST_CAP, 0.85);

    const resist = getV12CorruptionResistance(state);
    assert.ok(resist <= 0.85, `Resist ${resist} exceeded 0.85`);

    // Equip Netherworld Account Ring and verify M_gear <= 12.5 and M_panel <= 6075
    state.equipment.ring1 = {
      uid: 'test_ring_nether',
      itemId: 'eq_v12_t2_nether_account_ring',
      rarity: 'primordial' as ItemRarity,
      quantity: 1,
      locked: false,
      enhanceLevel: 10,
      affixes: [],
    };

    const panel = evaluateV12PanelMultipliers(state);
    assert.ok(panel.mRealm <= 300.0);
    assert.ok(panel.mGear <= 12.5);
    assert.ok(panel.mSys <= 1.62);
    assert.ok(panel.mPanel <= 6075.0);

    // Volume12View SSR check: updated optional side-line copy & black gold material counter, zero stale P6->P7 H04 mandatory copy
    const html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onAttemptR29Breakthrough: () => {},
        onAdvanceResearch: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onAttackAltarNode: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
        onEquipResonance: () => {},
        onUnequipResonance: () => {},
      })
    );
    assert.ok(html.includes('古地府 XII-H01~H04 独立可选支线'));
    assert.ok(html.includes('万帝黑金'));
    assert.equal(html.includes('P6→P7实证暗线'), false, 'Stale P6->P7 mandatory H04 copy must be removed');
  });
});
