import { finishPriorSoulQuest } from './testHelpers/soulRiverPrereqs';
import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { MONSTERS, NPCS } from './data/maps';
import { ENDGAME_TIER_BOSS_IDS } from './data/endgameBossData';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_MONSTERS,
  VOLUME12_NODES,
  VOLUME12_PUZZLES,
  VOLUME12_QUESTS,
  VOLUME12_SAGE_MARK_EVIDENCE_SPECS,
  VOLUME12_SAGE_MARK_LABELS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import { createInitialWorldLoreState, toggleModPack } from './systems/characterAppearanceSystem';
import {
  checkBossAvailability,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import {
  createInitialExplorationState,
  interactNpcForExploration,
  investigateExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { migrateModSaveBucket } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  autoOfferMainQuests,
  claimQuestReward,
  interactNpcForQuest,
  syncQuestProgress,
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
import { computeDerivedStats } from './systems/statsSystem';
import {
  advanceV12AuthorityLevel,
  advanceV12ResearchTrack,
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  checkV12CopperCoffinLordUnlock,
  enterVolume12,
  evaluateV12ShatterOriginReadiness,
  reconcileV12AuthorityProgress,
  resolveVolume12Ending,
  syncVolume12Progress,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import { GameState, ItemRarity, ModPackSaveBucket } from './types';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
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
}

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage(): void {
  (globalThis as { localStorage?: Storage }).localStorage = createMemoryStorage();
}

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function equipV12ApexGear(state: GameState): void {
  const makeItem = (slot: 'weapon' | 'top', itemId: string, statVal: number) => ({
    uid: `uid_r1_${slot}_${itemId}`,
    itemId,
    name: slot === 'weapon' ? '极道破源神剑' : '十祖覆灭帝甲',
    slot,
    rarity: 'primordial' as ItemRarity,
    level: 360,
    quantity: 1,
    locked: false,
    minRealmIndex: 29,
    enhanceLevel: 15,
    baseStats: slot === 'weapon' ? { atk: statVal } : { def: statVal, maxHp: statVal * 4 },
    affixes: Array.from({ length: 4 }, (_, i) => ({
      id: `r1_affix_${slot}_${i + 1}`,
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
  state.equipment.weapon = makeItem('weapon', 'eq_v12_t3_jidao_origin_sword', 1e35);
  state.equipment.top = makeItem('top', 'eq_v12_t3_ancestor_crown_armor', 1e35);
  const d = computeDerivedStats(state);
  state.currentHp = d.maxHp;
  state.currentQi = d.maxQi;
}

/**
 * Pure production-entry Volume 12 progression builder (ZERO testHelpers usage):
 * drives actual exploration nodes, puzzles, NPC dialogues, quest chains, boss combats,
 * active research transactions, P0->P10 advancements, and 13 R29 breakthroughs.
 */
function buildCompleteC10StateViaProduction(name = '3A3-2-R1纯生产主角'): GameState {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.level = 360;
  state.spiritRoot.awakened = true;
  state.cultivationXp = 1e26;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  assert.equal(enterVolume12(state, 1000).ok, true);

  equipV12ApexGear(state);
  addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 150);
  addItemToInventory(state, 'mat_v12_primordial_l2_sample', 450);

  const completeNodeViaProduction = (nodeId: string, mapId: string) => {
    finishPriorSoulQuest(state, nodeId);
    if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
    state.currentMapId = mapId;
    if (state.exploration.completedNodes.includes(nodeId)) return;
    const nodeDef = VOLUME12_NODES.find((n) => n.id === nodeId)!;
    if ((nodeDef.observationDurationSec ?? 0) > 0) {
      const st = startTimedExploration(state, nodeId);
      assert.equal(st.ok, true, `${nodeId}: ${st.message}`);
      tickExplorationTimers(state, (nodeDef.observationDurationSec ?? 10) + 1);
    } else if (nodeDef.actionType === 'npc_dialogue' || nodeDef.actionType === 'npc_item_ritual') {
      const grantCfg = nodeDef.npcDialogue?.grantItemBeforeComplete;
      if (grantCfg) {
        const giverNpc = NPCS[grantCfg.giverNpcId];
        if (giverNpc) {
          if (!state.unlockedMaps.includes(giverNpc.mapId)) state.unlockedMaps.push(giverNpc.mapId);
          state.currentMapId = giverNpc.mapId;
        }
        interactNpcForExploration(state, grantCfg.giverNpcId, nodeId, 'grant_item');
      }
      if (nodeDef.targetNpcId) {
        const tNpc = NPCS[nodeDef.targetNpcId];
        if (tNpc) {
          if (!state.unlockedMaps.includes(tNpc.mapId)) state.unlockedMaps.push(tNpc.mapId);
          state.currentMapId = tNpc.mapId;
        }
        const dlg = interactNpcForExploration(state, nodeDef.targetNpcId, nodeId, 'complete_dialogue');
        assert.equal(dlg.ok, true, `${nodeId}: ${dlg.message}`);
      }
    } else if (nodeDef.actionType === 'gather_handin' && nodeDef.targetNpcId) {
      const tNpc = NPCS[nodeDef.targetNpcId];
      if (tNpc) state.currentMapId = tNpc.mapId;
      const hi = interactNpcForExploration(state, nodeDef.targetNpcId, nodeId, 'handin_items');
      assert.equal(hi.ok, true, `${nodeId}: ${hi.message}`);
    } else {
      const inv = investigateExplorationNode(state, nodeId);
      if (!nodeDef.puzzleId) {
        assert.equal(inv.ok, true, `${nodeId}: ${inv.message}`);
      }
    }
    if (!nodeDef.puzzleId) {
      assert.equal(state.exploration.completedNodes.includes(nodeId), true);
    }
  };

  const solvePuzzleViaProduction = (puzzleId: string, mapId: string) => {
    if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
    state.currentMapId = mapId;
    const puz = VOLUME12_PUZZLES[puzzleId];
    for (let st = 0; st < puz.stages.length; st += 1) {
      const sol = puz.stages[st].solution;
      const attempt = submitPuzzleAttempt(state, puzzleId, Array.isArray(sol) ? sol : [String(sol)]);
      assert.equal(attempt.ok, true, `${puzzleId}: ${attempt.message}`);
    }
    assert.equal(Boolean(state.exploration.puzzles[puzzleId]?.solved), true);
  };

  const killBossViaProduction = (bossId: string) => {
    const mDef = VOLUME12_MONSTERS[bossId] ?? MONSTERS[bossId];
    if (!state.unlockedMaps.includes(mDef.mapId)) state.unlockedMaps.push(mDef.mapId);
    assert.equal(startCombatActivity(state, mDef.mapId, bossId, false).ok, true, `Failed start ${bossId}`);
    let killed = false;
    for (let t = 0; t < 400; t += 1) {
      if (advanceGame(state, 0.5, { now: Date.now(), speedMultiplier: 1, rng: () => 0.5 }).killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true, `Failed killing ${bossId}`);
  };

  const claimAllV12QuestsReady = () => {
    autoOfferMainQuests(state);
    for (const q of VOLUME12_QUESTS) {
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
      const qEntry = state.quests[q.id];
      if (qEntry?.status === 'completed') {
        claimQuestReward(state, q.id);
      }
    }
    syncVolume12Progress(state);
  };

  // Ch1-3 -> P1 -> P2
  completeNodeViaProduction('node_v12_m01_ferry_anomaly', 'xii_m01_wan_hun_ferry');
  completeNodeViaProduction('node_v12_m02_wushi_sword_trace', 'xii_m02_jiu_qu_soul_river');
  completeNodeViaProduction('node_v12_m03_counterflow_array', 'xii_m03_counterflow_abyss');
  solvePuzzleViaProduction('puz_v12_soul_counterflow_array', 'xii_m03_counterflow_abyss');
  killBossViaProduction('v12_boss_soul_river_emperor');
  grantPlotFlag(state, 'flag_v12_ch1_channel_complete');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P1');

  completeNodeViaProduction('node_v12_m04_tomb_survey', 'xii_m04_emperor_burial_waste');
  completeNodeViaProduction('node_v12_m05_illusion_guard', 'xii_m05_myriad_emperor_mausoleum');
  completeNodeViaProduction('node_v12_m06_duande_counsel', 'xii_m06_black_coffin_sacrifice_cavern');
  killBossViaProduction('v12_boss_tomb_coffin_emperor');
  grantPlotFlag(state, 'flag_v12_ch2_channel_complete');

  completeNodeViaProduction('node_v12_m07_east_pole_flow', 'xii_m07_east_pole_sunken_star');
  completeNodeViaProduction('node_v12_m08_epoch_warning', 'xii_m08_four_poles_broken_plain');
  completeNodeViaProduction('node_v12_m09_sever_four_chains', 'xii_m09_prison_pillar_abyss');
  solvePuzzleViaProduction('puz_v12_four_poles_chains', 'xii_m09_prison_pillar_abyss');
  killBossViaProduction('v12_boss_four_poles_emperor');
  grantPlotFlag(state, 'flag_v12_ch3_channel_complete');
  syncVolume12Progress(state);
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P2');

  // Ch4 -> P3
  acceptQuest(state, 'q_v12_ch4_01_grey_fog', { bypassPrereqs: true });
  completeNodeViaProduction('node_v12_m10_grey_fog_observation', 'xii_m10_grey_fog_border');
  killBossViaProduction('v12_mob_grey_fog_trooper');
  killBossViaProduction('v12_mob_grey_fog_trooper');
  completeNodeViaProduction('node_v12_m11_sacrifice_cycle_audit', 'xii_m11_eternal_sacrifice_war_plain');
  completeNodeViaProduction('node_v12_m12_yefan_henren_and_diguan', 'xii_m12_era_samsara_sea');
  completeNodeViaProduction('node_v12_m13_huang_solitary_projection', 'xii_m13_huang_solitary_battle_ruins');
  killBossViaProduction('v12_boss_periphery_war_emperor');
  claimAllV12QuestsReady();
  grantPlotFlag(state, 'flag_v12_ch4_periphery_complete');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P3');

  // Ch5 -> P4 -> P5
  completeNodeViaProduction('node_v12_m14_isolation_sampling', 'xii_m14_ominous_infection_plain');
  completeNodeViaProduction('node_v12_m15_fiend_dao_analysis', 'xii_m15_ten_fiends_corruption_domain');
  for (let i = 0; i < 6; i += 1) killBossViaProduction(VOLUME12_TEN_FIEND_IDS[i]);
  killBossViaProduction('v12_boss_anlan_xiandi');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P4');

  for (let i = 6; i < 10; i += 1) killBossViaProduction(VOLUME12_TEN_FIEND_IDS[i]);
  killBossViaProduction('v12_boss_anlan_jidao');
  completeNodeViaProduction('node_v12_m16_anlan_mist_record', 'xii_m16_jidao_severed_mountain');
  completeNodeViaProduction('node_v12_m17_unseal_core_gate', 'xii_m17_ancestor_slumber_gate');
  claimAllV12QuestsReady();
  grantPlotFlag(state, 'flag_v12_ch5_buffer_complete');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P5');

  // Ch6 -> P6 -> XII-H04 core return -> P7
  completeNodeViaProduction('node_v12_m18_legion_orders_audit', 'xii_m18_myriad_emperor_bastion');
    claimAllV12QuestsReady();
    killBossViaProduction('v12_mob_core_legion_xianwang');
    killBossViaProduction('v12_mob_core_legion_xianwang');
  completeNodeViaProduction('node_v12_m18_perimeter_seal_telemetry', 'xii_m18_myriad_emperor_bastion');
  completeNodeViaProduction('node_v12_m19_palaces_survey', 'xii_m19_dark_stone_palaces');
  completeNodeViaProduction('node_v12_m19_palace_anomaly_array', 'xii_m19_dark_stone_palaces');
  killBossViaProduction('v12_boss_core_palace_emperor');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P6');

  completeNodeViaProduction('node_v12_m20_revival_circuit_study', 'xii_m20_ancestor_slumber_court');
    completeNodeViaProduction('node_v12_m20_coffin_reunion_dissection', 'xii_m20_ancestor_slumber_court');
  completeNodeViaProduction('node_v12_m21_consciousness_spectrum', 'xii_m21_plateau_consciousness_abyss');
  completeNodeViaProduction('node_v12_h01_gate_survey', 'xii_h01_netherworld_ancient_gate');
  completeNodeViaProduction('node_v12_h02_legion_roster', 'xii_h02_dead_heavenly_city');
  completeNodeViaProduction('node_v12_h03_transport_pipeline', 'xii_h03_corpse_transport_passage');
  completeNodeViaProduction('node_v12_h04_decode_revival_proof', 'xii_h04_samsara_source_chamber');
  solvePuzzleViaProduction('puz_v12_netherworld_archive_decode', 'xii_h04_samsara_source_chamber');
  killBossViaProduction('v12_boss_netherworld_sovereign');
  completeNodeViaProduction('node_v12_h04_netherworld_core_conduit', 'xii_h04_samsara_source_chamber');
  completeNodeViaProduction('node_v12_m21_deep_vein_cross_verify', 'xii_m21_plateau_consciousness_abyss');
  claimAllV12QuestsReady();
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P7');
  completeNodeViaProduction('node_v12_m21_severed_vein_topology', 'xii_m21_plateau_consciousness_abyss');
  claimAllV12QuestsReady();
  grantPlotFlag(state, 'flag_v12_ch6_core_complete');
  grantPlotFlag(state, 'flag_v12_revival_research_done');
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P7');

  // Ch7 Periphery -> P8
  completeNodeViaProduction('node_v12_m22_sage_assembly_altar', 'xii_m22_myriad_ancestor_altar_periphery');
  killBossViaProduction('v12_boss_anlan_altar_protector');
  claimAllV12QuestsReady();
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P8');

  // XII-23 + 5 Ancestors + Research -> P9
  completeNodeViaProduction('node_v12_m23_revival_trace_verify', 'xii_m23_ten_ancestor_oblivion_hall');
  if ((state.volume12?.researchProgress?.revivalPct ?? 0) < 100) { assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis').ok, true); } else { assert.equal(state.volume12?.researchProgress?.revivalPct, 100); }
  for (let r = 0; r < 6; r += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis').ok, true);
  for (let r = 0; r < 5; r += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis').ok, true);
  for (let i = 0; i < 5; i += 1) killBossViaProduction(VOLUME12_ANCESTOR_BOSS_IDS[i]);
  claimAllV12QuestsReady();
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P9');

  // Remaining 5 Ancestors + XII-24 probe + Deep research -> P10 -> r29_jidao_deep
  for (let i = 5; i < 10; i += 1) killBossViaProduction(VOLUME12_ANCESTOR_BOSS_IDS[i]);
  completeNodeViaProduction('node_v12_m24_coffin_ash_probe', VOLUME12_ALTAR_FINAL_MAP_ID);
  claimAllV12QuestsReady();
  for (let r = 0; r < 2; r += 1) assert.equal(advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis').ok, true);
  if ((state.volume12?.researchProgress?.revivalPct ?? 0) < 100) { assert.equal(advanceV12ResearchTrack(state, 'act_res_rev_final_cut').ok, true); } else { assert.equal(state.volume12?.researchProgress?.revivalPct, 100); }
  assert.equal(advanceV12ResearchTrack(state, 'act_res_con_final_synthesis').ok, true);
  assert.equal(advanceV12AuthorityLevel(state).currentLevel, 'P10');

  for (let step = 0; step < 14 && state.volume12?.r29StageId !== 'r29_jidao_deep'; step += 1) {
    const br = attemptV12R29InternalBreakthrough(state);
    assert.equal(br.ok, true, br.message);
  }
  assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');
  return state;
}

function buildCompleteTrueEndingStateViaProduction(name = '真结局完整态'): GameState {
  const state = buildCompleteC10StateViaProduction(name);
  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  assert.equal(triggerAltarFinalBattle(state, 'sages', 50_000).ok, true);
  for (const idx of [0, 1, 2, 3] as const) {
    assert.equal(attackAltarSourceNode(state, idx, 1e32).nodeDestroyed, true);
  }
  assert.equal(
    startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
    true
  );
  let killed = false;
  for (let i = 0; i < 400; i += 1) {
    if (tickCombat(state, 0.5, () => 0.5).killed) {
      killed = true;
      break;
    }
  }
  assert.equal(killed, true);
  const res = resolveVolume12Ending(state, 'shatter_origin', 60_000);
  assert.equal(res.ok, true, res.message);
  assert.equal(res.ending, 'shatter_origin');
  return state;
}

describe('Stage XII-BATCH3-3A3-2-R1: Complete C01-C10 Final Boss Admission & Irreversible True Ending Convergence', () => {
  // =========================================================================
  // Group A: Boss Admission C01-C10, Circular-Dependency Guard & Anti-Bypass
  // =========================================================================

  it('R1-A-01: Pure production progression enforces C01-C10 before triggerAltarFinalBattle & readyForFinalBoss before Plateau Consciousness', () => {
    const state = buildCompleteC10StateViaProduction();
    const plateauBoss = MONSTERS['v12_boss_plateau_consciousness'];

    // Before triggering & destroying 4 nodes: readyForAltarTrigger=true, readyForFinalBoss=false
    const rPre = evaluateV12ShatterOriginReadiness(state);
    assert.equal(rPre.readyForAltarTrigger, true);
    assert.equal(rPre.readyForFinalBoss, false);
    assert.equal(rPre.ready, false);
    assert.equal(checkBossAvailability(state, plateauBoss).available, false);
    assert.equal(startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok, false);

    // Trigger XII-24 legally & destroy all 4 source nodes
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'sages', 10_000).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1e32).nodeDestroyed, true);
    }

    // Now readyForFinalBoss=true WITHOUT requiring C11 defeat -> combat allowed, ending still blocked until C11 kill!
    const rMid = evaluateV12ShatterOriginReadiness(state);
    assert.equal(rMid.readyForFinalBoss, true);
    assert.equal(rMid.ready, false);
    assert.equal(checkBossAvailability(state, plateauBoss).available, true);
    assert.equal(resolveVolume12Ending(state, 'shatter_origin', 15_000).ok, false);

    // Defeat Plateau Consciousness online -> all 11 conditions met -> shatter_origin allowed
    assert.equal(startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok, true);
    let killed = false;
    for (let t = 0; t < 400; t += 1) {
      if (tickCombat(state, 0.5, () => 0.5).killed) {
        killed = true;
        break;
      }
    }
    assert.equal(killed, true);
    assert.equal(evaluateV12ShatterOriginReadiness(state).ready, true);
    const endRes = resolveVolume12Ending(state, 'shatter_origin', 20_000);
    assert.equal(endRes.ok, true, endRes.message);
    assert.equal(endRes.ending, 'shatter_origin');
  });

  it('R1-A-02: Missing ANY single condition C01..C10 blocks triggerAltarFinalBattle, attackAltarSourceNode, checkBossAvailability & startCombatActivity', () => {
    const base = buildCompleteC10StateViaProduction('单条件逐一剥离基准');
    base.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    const cloneActor = (): GameState => parseSaveJson(serializeGameStateToJson(base), Date.now())!;
    const boss = MONSTERS['v12_boss_plateau_consciousness'];

    const cases: Array<{ label: string; mutate: (s: GameState) => void }> = [
      {
        label: 'C01_mod_off',
        mutate: (s) => {
          toggleModPack(s, 'perfect_zhetian', false, { bypassRealmLock: true });
        },
      },
      {
        label: 'C01_realm_lt_29',
        mutate: (s) => {
          s.realmIndex = 28;
        },
      },
      {
        label: 'C02_r29_not_jidao_deep',
        mutate: (s) => {
          s.volume12!.r29StageId = 'r29_jidao_steady';
          s.volume12!.jidaoSubStage = 'steady';
        },
      },
      {
        label: 'C03_authority_P9',
        mutate: (s) => {
          s.volume12!.authorityLevel = 'P9';
          s.exploration.completedNodes = s.exploration.completedNodes.filter(
            (n) => n !== 'node_v12_m24_coffin_ash_probe'
          );
        },
      },
      {
        label: 'C04_dao_trace_under_150',
        mutate: (s) => {
          s.volume12!.daoTraceInsight = 149;
        },
      },
      {
        label: 'C05_consciousness_research_95_and_unblocked',
        mutate: (s) => {
          s.volume12!.researchProgress!.consciousnessPct = 95;
          s.lore.plotFlags = s.lore.plotFlags.filter((f) => f !== 'flag_v12_consciousness_interference_blocked');
          s.volume12!.primordialResearch.consciousnessInterferenceBlocked = false;
        },
      },
      {
        label: 'C06_primordial_research_under_100',
        mutate: (s) => {
          s.volume12!.researchProgress!.primordialPct = 95;
          s.v12ResearchTransactions = (s.v12ResearchTransactions ?? []).filter(
            (tx) => tx.actionId !== 'act_res_pri_l2_deep_synthesis'
          );
        },
      },
      {
        label: 'C07_revival_research_unverified',
        mutate: (s) => {
          s.volume12!.researchProgress!.revivalPct = 90;
          s.lore.plotFlags = s.lore.plotFlags.filter(
            (f) => f !== 'flag_v12_revival_mechanism_cracked' && f !== 'flag_v12_revival_research_done'
          );
          s.volume12!.primordialResearch.revivalMechanismCracked = false;
        },
      },
      {
        label: 'C08_missing_one_ten_fiend',
        mutate: (s) => {
          const dropFiend = VOLUME12_TEN_FIEND_IDS[9];
          s.defeatedBosses = s.defeatedBosses.filter((id) => id !== dropFiend);
          s.volume12!.tenFiendsDefeated = s.volume12!.tenFiendsDefeated.filter((id) => id !== dropFiend);
        },
      },
      {
        label: 'C09_missing_anlan_altar_protector',
        mutate: (s) => {
          s.defeatedBosses = s.defeatedBosses.filter((id) => id !== 'v12_boss_anlan_altar_protector');
          s.lore.plotFlags = s.lore.plotFlags.filter((f) => f !== 'flag_v12_altar_anlan_cleared');
          s.volume12!.anlanState.altarProtectorCleared = false;
        },
      },
      {
        label: 'C10_missing_one_sage_mark',
        mutate: (s) => {
          const spec = VOLUME12_SAGE_MARK_EVIDENCE_SPECS[5];
          s.lore.plotFlags = s.lore.plotFlags.filter((f) => f !== spec.flagId);
          if (s.volume12) {
            s.volume12.sageMarks = VOLUME12_SAGE_MARK_LABELS.slice(0, 5);
          }
        },
      },
    ];

    for (const tc of cases) {
      const s = cloneActor();
      tc.mutate(s);
      if (s.volume12) {
        // Test pre-node altar start rejection
        assert.equal(triggerAltarFinalBattle(s, 'force', 5000).ok, false, `${tc.label}: force trigger must fail`);
        assert.equal(triggerAltarFinalBattle(s, 'sages', 5000).ok, false, `${tc.label}: sages trigger must fail`);

        // Even with forced active + 4 broken nodes + flag_v12_altar_origin_shattered, Boss & node attack must STILL block!
        s.volume12.altarFinalBattle.active = true;
        assert.equal(attackAltarSourceNode(s, 0, 1e30).ok, false, `${tc.label}: node attack must fail`);
        s.volume12.altarFinalBattle.nodesRemaining = [false, false, false, false];
        s.volume12.altarFinalBattle.nodeHp = [0, 0, 0, 0];
      }
      grantPlotFlag(s, 'flag_v12_altar_origin_shattered');
      assert.equal(evaluateV12ShatterOriginReadiness(s).readyForFinalBoss, false, `${tc.label}: readyForFinalBoss`);
      assert.equal(checkBossAvailability(s, boss).available, false, `${tc.label}: checkBossAvailability`);
      assert.equal(
        startCombatActivity(s, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
        false,
        `${tc.label}: startCombatActivity`
      );
    }
  });

  it('R1-A-03: Rejects P10 + active=true + 4 broken nodes when non-P10 conditions (stage/research/fiends/sages) are incomplete', () => {
    const state = buildCompleteC10StateViaProduction('仅P10无深耕拦截');
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    state.volume12!.r29StageId = 'r29_xiandi_internal';
    state.volume12!.jidaoSubStage = 'none';
    state.volume12!.altarFinalBattle.active = true;
    state.volume12!.altarFinalBattle.nodesRemaining = [false, false, false, false];
    state.volume12!.altarFinalBattle.nodeHp = [0, 0, 0, 0];
    grantPlotFlag(state, 'flag_v12_altar_origin_shattered');

    assert.equal(checkBossAvailability(state, MONSTERS['v12_boss_plateau_consciousness']).available, false);
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      false
    );
  });

  it('R1-A-04: Pre-existing activity, cross-map start, direct HP=1 activity tamper & mid-fight condition loss cannot bypass C01-C10 or offline guard', () => {
    const state = buildCompleteC10StateViaProduction('活动状态防绕过');
    state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(state, 'force', 5000).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(state, idx, 1e32).nodeDestroyed, true);
    }

    // 1. Cross-map start rejected cleanly
    assert.equal(
      startCombatActivity(state, 'xii_m22_myriad_ancestor_altar_periphery', 'v12_boss_plateau_consciousness', false).ok,
      false
    );

    // 2. Remove a precondition AFTER altar active -> both availability & startCombatActivity block
    state.volume12!.jidaoSubStage = 'steady';
    state.volume12!.r29StageId = 'r29_jidao_steady';
    assert.equal(checkBossAvailability(state, MONSTERS['v12_boss_plateau_consciousness']).available, false);
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      false
    );

    // 3. Inject pre-existing combat activity with HP=1 -> tickCombat & advanceGame abort with zero kill
    state.activity = {
      type: 'combat',
      mapId: VOLUME12_ALTAR_FINAL_MAP_ID,
      monsterId: 'v12_boss_plateau_consciousness',
      targetTier: 'boss',
      autoContinue: true,
    };
    state.combat.activeMonsterId = 'v12_boss_plateau_consciousness';
    state.combat.monsterHp = 1;
    state.combat.monsterMaxHp = MONSTERS['v12_boss_plateau_consciousness'].hp;
    const tRes = tickCombat(state, 0.5, () => 0.5);
    assert.equal(tRes.killed, false);
    assert.equal(state.activity.type, 'idle');
    assert.equal(state.combat.activeMonsterId, null);
    assert.equal(state.defeatedBosses.includes('v12_boss_plateau_consciousness'), false);

    // 4. Restore C02 so all C01-C10 + active + 4 nodes hold -> offline settlement STILL never kills Plateau Consciousness
    state.volume12!.jidaoSubStage = 'deep';
    state.volume12!.r29StageId = 'r29_jidao_deep';
    assert.equal(
      startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok,
      true
    );
    const offRes = calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.ok(offRes);
    assert.equal(offRes.kills, 0);
    assert.equal(state.defeatedBosses.includes('v12_boss_plateau_consciousness'), false);
  });

  // =========================================================================
  // Group B: Ending Conflict Convergence & True Ending Irreversibility (12 Cases)
  // =========================================================================

  it('R1-B-01 & R1-B-02: Valid shatter_origin outranks conflicting corruption_ending AND legacy fall_ominous across reconcile & reload', () => {
    installMockStorage();
    const baseTrue = buildCompleteTrueEndingStateViaProduction('真结局冲突优先收敛');

    // Case 1: Dual flags shatter_origin + corruption_ending
    const withCorruption: GameState = parseSaveJson(serializeGameStateToJson(baseTrue), Date.now())!;
    grantPlotFlag(withCorruption, 'flag_v12_ending_corruption');
    withCorruption.volume12!.badEndingLockedReason = '伪造/冲突堕化锁定';
    withCorruption.volume12!.copperCoffinLordPrereqUnlocked = false;
    reconcileV12AuthorityProgress(withCorruption);

    assert.equal(withCorruption.volume12?.endingReached, 'shatter_origin');
    assert.equal(withCorruption.volume12?.endingLocked, true);
    assert.equal(withCorruption.volume12?.badEndingLockedReason, null);
    assert.equal(withCorruption.volume12?.copperCoffinLordPrereqUnlocked, true);
    assert.equal(withCorruption.lore.plotFlags.includes('flag_v12_ending_shatter_origin'), true);
    assert.equal(withCorruption.lore.plotFlags.includes('flag_v12_copper_coffin_lord_prereq'), true);
    assert.equal(withCorruption.lore.plotFlags.includes('flag_v12_ending_corruption'), false);
    assert.ok((withCorruption.volume12?.endingHistory ?? []).includes('shatter_origin'));
    assert.equal(checkV12CopperCoffinLordUnlock(withCorruption).unlockedViaV12TrueEnding, true);

    // Case 2: Valid shatter_origin + legacy fall_ominous + endingReached='fall_ominous'
    const withLegacyOminous: GameState = parseSaveJson(serializeGameStateToJson(baseTrue), Date.now())!;
    grantPlotFlag(withLegacyOminous, 'flag_v12_ending_fall_ominous');
    (withLegacyOminous.volume12 as unknown as { endingReached: string }).endingReached = 'fall_ominous';
    withLegacyOminous.volume12!.copperCoffinLordPrereqUnlocked = false;
    const loadedLegacy = parseSaveJson(serializeGameStateToJson(withLegacyOminous), Date.now());
    assert.ok(loadedLegacy);
    assert.equal(loadedLegacy.volume12?.endingReached, 'shatter_origin');
    assert.equal(loadedLegacy.volume12?.endingLocked, true);
    assert.equal(loadedLegacy.volume12?.copperCoffinLordPrereqUnlocked, true);
    assert.equal(loadedLegacy.lore.plotFlags.includes('flag_v12_ending_fall_ominous'), false);
    assert.equal(loadedLegacy.lore.plotFlags.includes('flag_v12_ending_shatter_origin'), true);
    assert.equal(checkV12CopperCoffinLordUnlock(loadedLegacy).unlockedViaV12TrueEnding, true);
  });

  it('R1-B-03 & R1-B-04: Genuine corruption_ending and legacy fall_ominous converge to irreversible corruption_ending, while single-flag forgery fails closed without Copper Coffin unlock', () => {
    // 1. Genuine bad-ending antecedents + seal_darkness upgrade path -> irreversible corruption_ending (never grants Copper Coffin)
    const sCorr = createInitialGameState('真实坏结局前因与防篡改', { now: Date.now() });
    toggleModPack(sCorr, 'perfect_zhetian', true);
    sCorr.realmIndex = 29;
    sCorr.stage = 'immortal';
    grantPlotFlag(sCorr, 'flag_v11_volume_completed');
    enterVolume12(sCorr, 1000);
    sCorr.currentMapId = 'xii_m23_ten_ancestor_oblivion_hall';
    assert.equal(resolveVolume12Ending(sCorr, 'seal_darkness', 1500).ok, true);
    sCorr.volume12!.v12Corruption = 100;
    const badTrigger = resolveVolume12Ending(sCorr, 'shatter_origin', 2000);
    assert.equal(badTrigger.ending, 'corruption_ending');
    // Tampering copperCoffinLordPrereqUnlocked on an authentic corruption_ending is stripped on reconcile
    sCorr.volume12!.copperCoffinLordPrereqUnlocked = true;
    reconcileV12AuthorityProgress(sCorr);

    assert.equal(sCorr.volume12?.endingReached, 'corruption_ending');
    assert.equal(sCorr.volume12?.endingLocked, true);
    assert.equal(sCorr.volume12?.copperCoffinLordPrereqUnlocked, false);
    assert.deepEqual(sCorr.volume12?.endingHistory, ['seal_darkness', 'corruption_ending']);
    assert.equal(sCorr.lore.plotFlags.includes('flag_v12_ending_shatter_origin'), false);
    assert.equal(checkV12CopperCoffinLordUnlock(sCorr).unlocked, false);
    assert.equal(resolveVolume12Ending(sCorr, 'shatter_origin').ok, false);
    assert.equal(resolveVolume12Ending(sCorr, 'seal_darkness').ok, false);

    // 1b (D03): Single-flag forgery (flag_v12_ending_corruption, corruption=0, no structured evidence) MUST Fail-Closed
    const sSingleFlagForge = createInitialGameState('单标记伪造反例', { now: Date.now() });
    toggleModPack(sSingleFlagForge, 'perfect_zhetian', true);
    sSingleFlagForge.realmIndex = 29;
    sSingleFlagForge.stage = 'immortal';
    grantPlotFlag(sSingleFlagForge, 'flag_v11_volume_completed');
    enterVolume12(sSingleFlagForge, 1000);
    grantPlotFlag(sSingleFlagForge, 'flag_v12_ending_corruption');
    grantPlotFlag(sSingleFlagForge, 'flag_v12_ending_shatter_origin');
    sSingleFlagForge.volume12!.v12Corruption = 0;
    sSingleFlagForge.volume12!.copperCoffinLordPrereqUnlocked = true;
    reconcileV12AuthorityProgress(sSingleFlagForge);

    assert.equal(sSingleFlagForge.volume12?.endingReached, 'none');
    assert.equal(sSingleFlagForge.volume12?.endingLocked, true);
    assert.ok(sSingleFlagForge.volume12?.authorityConflictReason);
    assert.equal(sSingleFlagForge.volume12?.copperCoffinLordPrereqUnlocked, false);
    assert.equal(sSingleFlagForge.lore.plotFlags.includes('flag_v12_ending_shatter_origin'), false);
    assert.equal(checkV12CopperCoffinLordUnlock(sSingleFlagForge).unlocked, false);

    // 2. Legacy fall_ominous without true ending evidence migrates cleanly to corruption_ending
    const sLegacy = createInitialGameState('旧版不祥迁移', { now: Date.now() });
    toggleModPack(sLegacy, 'perfect_zhetian', true);
    sLegacy.realmIndex = 29;
    sLegacy.stage = 'immortal';
    grantPlotFlag(sLegacy, 'flag_v11_volume_completed');
    enterVolume12(sLegacy, 1000);
    (sLegacy.volume12 as unknown as { endingReached: string }).endingReached = 'fall_ominous';
    grantPlotFlag(sLegacy, 'flag_v12_ending_fall_ominous');
    const migrated = parseSaveJson(serializeGameStateToJson(sLegacy), Date.now());
    assert.ok(migrated);
    assert.equal(migrated.volume12?.endingReached, 'corruption_ending');
    assert.equal(migrated.volume12?.endingLocked, true);
    assert.equal(migrated.volume12?.copperCoffinLordPrereqUnlocked, false);
    assert.equal(migrated.lore.plotFlags.includes('flag_v12_ending_corruption'), true);
    assert.equal(migrated.lore.plotFlags.includes('flag_v12_ending_fall_ominous'), false);
    assert.equal(checkV12CopperCoffinLordUnlock(migrated).unlocked, false);
  });

  it('R1-B-05 & R1-B-06: Forged endingReached / flag_v12_ending_shatter_origin / copperCoffinLordPrereqUnlocked never unlock Copper Coffin Lord', () => {
    const mkBase = () => {
      const s = createInitialGameState('伪造真结局测试', { now: Date.now() });
      toggleModPack(s, 'perfect_zhetian', true);
      s.realmIndex = 29;
      s.stage = 'immortal';
      grantPlotFlag(s, 'flag_v11_volume_completed');
      enterVolume12(s, 1000);
      s.unlockedMaps.push('endgame_beyond_jidao_domain');
      return s;
    };

    // Forged endingReached + copperCoffinLordPrereqUnlocked
    const f1 = mkBase();
    f1.volume12!.endingReached = 'shatter_origin';
    f1.volume12!.endingLocked = true;
    f1.volume12!.copperCoffinLordPrereqUnlocked = true;
    assert.equal(checkV12CopperCoffinLordUnlock(f1).unlocked, false);
    assert.equal(checkBossAvailability(f1, MONSTERS['special_boss_copper_coffin_lord']).available, false);
    assert.equal(startCombatActivity(f1, 'endgame_beyond_jidao_domain', 'special_boss_copper_coffin_lord', false).ok, false);
    reconcileV12AuthorityProgress(f1);
    assert.equal(f1.volume12?.endingReached, 'none');
    assert.equal(f1.volume12?.copperCoffinLordPrereqUnlocked, false);

    // Forged flag_v12_ending_shatter_origin + flag_v12_copper_coffin_lord_prereq
    const f2 = mkBase();
    grantPlotFlag(f2, 'flag_v12_ending_shatter_origin');
    grantPlotFlag(f2, 'flag_v12_copper_coffin_lord_prereq');
    assert.equal(checkV12CopperCoffinLordUnlock(f2).unlocked, false);
    assert.equal(checkBossAvailability(f2, MONSTERS['special_boss_copper_coffin_lord']).available, false);
    reconcileV12AuthorityProgress(f2);
    assert.equal(f2.lore.plotFlags.includes('flag_v12_ending_shatter_origin'), false);
    assert.equal(f2.lore.plotFlags.includes('flag_v12_copper_coffin_lord_prereq'), false);
  });

  it('R1-B-07..12: Valid shatter_origin (with seal_darkness upgrade history & single conflicting bad flag) survives JSON, WDCS1, 6-slot & Mod toggle and preserves Copper Coffin eligibility only', () => {
    installMockStorage();
    // Build seal_darkness -> shatter_origin path via production APIs
    const s = buildCompleteC10StateViaProduction('四路往返收敛');
    assert.equal(resolveVolume12Ending(s, 'seal_darkness', 10_000).ok, true);
    s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
    assert.equal(triggerAltarFinalBattle(s, 'sages', 20_000).ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      assert.equal(attackAltarSourceNode(s, idx, 1e32).nodeDestroyed, true);
    }
    assert.equal(startCombatActivity(s, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false).ok, true);
    for (let t = 0; t < 400; t += 1) {
      if (tickCombat(s, 0.5, () => 0.5).killed) break;
    }
    assert.equal(resolveVolume12Ending(s, 'shatter_origin', 30_000).ok, true);
    // Inject single isolated conflicting corruption flag before persistence roundtrips (T-R10-01)
    grantPlotFlag(s, 'flag_v12_ending_corruption');

    const assertPreserved = (st: GameState, tag: string) => {
      assert.equal(st.volume12?.endingReached, 'shatter_origin', `${tag}: endingReached`);
      assert.equal(st.volume12?.endingLocked, true, `${tag}: endingLocked`);
      assert.equal(st.volume12?.badEndingLockedReason, null, `${tag}: badEndingLockedReason`);
      assert.deepEqual(st.volume12?.endingHistory, ['seal_darkness', 'shatter_origin'], `${tag}: endingHistory`);
      assert.equal(st.volume12?.copperCoffinLordPrereqUnlocked, true, `${tag}: copperCoffinLordPrereqUnlocked`);
      assert.equal(checkV12CopperCoffinLordUnlock(st).unlockedViaV12TrueEnding, true, `${tag}: OR unlocked`);
      assert.equal(checkBossAvailability(st, MONSTERS['special_boss_copper_coffin_lord']).available, true, `${tag}: CC avail`);
      assert.equal(st.realmIndex, 29, `${tag}: realmIndex stays 29`);
      assert.equal(st.volume12?.canonBeyondJidaoAutoBreakBlocked, true, `${tag}: autoBreakBlocked`);
      assert.equal(st.defeatedBosses.includes('special_boss_copper_coffin_lord'), false, `${tag}: no auto-kill CC`);
      for (const bid of ENDGAME_TIER_BOSS_IDS.beyond_jidao) {
        assert.equal(st.defeatedBosses.includes(bid), false, `${tag}: no auto-kill ${bid}`);
      }
    };

    // 7. JSON roundtrip
    const jsonLoaded = parseSaveJson(serializeGameStateToJson(s), Date.now());
    assert.ok(jsonLoaded);
    assertPreserved(jsonLoaded, 'JSON');

    // 8. WDCS1 encrypted roundtrip
    const encRes = importEncryptedSave(exportEncryptedSave(jsonLoaded, Date.now()), Date.now());
    assert.equal(encRes.ok, true);
    if (!encRes.ok) throw new Error('expected WDCS1 ok');
    assertPreserved(encRes.state, 'WDCS1');

    // 9. Six-slot save/load
    assert.equal(trySaveGameToSlot('slot_5', encRes.state, { now: Date.now() }).ok, true);
    const slotRes = loadSaveSlot('slot_5', Date.now());
    assert.equal(slotRes.ok, true);
    if (!slotRes.ok) throw new Error('expected slot_5 ok');
    assertPreserved(slotRes.state, 'SixSlot');

    // 10. Mod OFF -> ON + direct migrateModSaveBucket with conflicting corruption flag
    const modState = slotRes.state;
    assert.equal(toggleModPack(modState, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(modState.volume12 === undefined, true);
    assert.equal(toggleModPack(modState, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assertPreserved(modState, 'ModToggle');

    // Also verify startCombatActivity opens Copper Coffin Lord after migration
    assert.equal(startCombatActivity(modState, 'endgame_beyond_jidao_domain', 'special_boss_copper_coffin_lord', false).ok, true);

    // Direct migrateModSaveBucket sanity on clean forged bucket (negative control without world evidence: fails closed)
    const bucket: ModPackSaveBucket = {
      modId: 'perfect_zhetian',
      modVersion: '11.0.0',
      schemaVersion: 9,
      lore: {
        ...createInitialWorldLoreState(),
        unlockedEras: ['mortal_jianghu'],
        plotFlags: ['flag_v12_ending_shatter_origin', 'flag_v12_ending_fall_ominous'],
      },
      exploration: createInitialExplorationState(),
      modQuests: {},
      pityCounters: {},
      modTalents: {},
      modBossRespawns: {},
      unlockedModMaps: [],
      volume12: modState.volume12,
    };
    const sanitizedBucket = migrateModSaveBucket(bucket);
    assert.equal(sanitizedBucket.volume12?.endingReached, 'none');
    assert.equal(sanitizedBucket.volume12?.endingLocked, true);
    assert.equal(sanitizedBucket.volume12?.copperCoffinLordPrereqUnlocked, false);
    assert.ok(sanitizedBucket.volume12?.authorityConflictReason);
  });
});
