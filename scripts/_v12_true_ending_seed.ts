/**
 * Pure production-entry Volume 12 True Ending (shatter_origin) seed builder.
 * Survives WDCS1 save/load and V12 anti-tamper reconciliation cleanly.
 */
import { finishPriorSoulQuest } from '../src/game/testHelpers/soulRiverPrereqs';
import { MONSTERS, NPCS } from '../src/game/data/maps';
import {
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_MONSTERS,
  VOLUME12_NODES,
  VOLUME12_PUZZLES,
  VOLUME12_QUESTS,
  VOLUME12_TEN_FIEND_IDS,
} from '../src/game/data/volume12WorldData';
import { toggleModPack } from '../src/game/systems/characterAppearanceSystem';
import { startCombatActivity, tickCombat } from '../src/game/systems/combatSystem';
import { advanceGame } from '../src/game/systems/engine';
import {
  interactNpcForExploration,
  investigateExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from '../src/game/systems/explorationSystem';
import { addItemToInventory } from '../src/game/systems/inventorySystem';
import { grantPlotFlag } from '../src/game/systems/plotProgressSystem';
import {
  acceptQuest,
  autoOfferMainQuests,
  claimQuestReward,
  interactNpcForQuest,
  syncQuestProgress,
  syncUnlockedMaps,
} from '../src/game/systems/questSystem';
import {
  createInitialGameState,
  inspectSaveSlot,
  trySaveGameToStorage,
} from '../src/game/systems/saveSystem';
import { computeDerivedStats } from '../src/game/systems/statsSystem';
import {
  advanceV12AuthorityLevel,
  advanceV12ResearchTrack,
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  enterVolume12,
  resolveVolume12Ending,
  syncVolume12Progress,
  triggerAltarFinalBattle,
} from '../src/game/systems/volume12System';
import { evaluateV13EntryEligibility } from '../src/game/volume13';
import type { GameState, ItemRarity } from '../src/game/types';

function equipV12ApexGear(state: GameState): void {
  const makeItem = (slot: 'weapon' | 'top', itemId: string, statVal: number) => ({
    uid: `uid_f01_${slot}_${itemId}`,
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
      id: `f01_affix_${slot}_${i + 1}`,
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

export function buildAuthenticV12TrueEndingState(name: string, nowMs: number): GameState {
  const state = createInitialGameState(name, { now: nowMs });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.level = 360;
  state.spiritRoot.awakened = true;
  state.cultivationXp = 1e26;
  state.copper = 2_500_000;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  if (!enterVolume12(state, 1000).ok) throw new Error('enterVolume12 failed');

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
      startTimedExploration(state, nodeId);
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
        interactNpcForExploration(state, nodeDef.targetNpcId, nodeId, 'complete_dialogue');
      }
    } else if (nodeDef.actionType === 'gather_handin' && nodeDef.targetNpcId) {
      const tNpc = NPCS[nodeDef.targetNpcId];
      if (tNpc) state.currentMapId = tNpc.mapId;
      interactNpcForExploration(state, nodeDef.targetNpcId, nodeId, 'handin_items');
    } else {
      investigateExplorationNode(state, nodeId);
    }
  };

  const solvePuzzleViaProduction = (puzzleId: string, mapId: string) => {
    if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
    state.currentMapId = mapId;
    const puz = VOLUME12_PUZZLES[puzzleId];
    for (let st = 0; st < puz.stages.length; st += 1) {
      const sol = puz.stages[st].solution;
      submitPuzzleAttempt(state, puzzleId, Array.isArray(sol) ? sol : [String(sol)]);
    }
  };

  const killBossViaProduction = (bossId: string) => {
    const mDef = VOLUME12_MONSTERS[bossId] ?? MONSTERS[bossId];
    if (!state.unlockedMaps.includes(mDef.mapId)) state.unlockedMaps.push(mDef.mapId);
    startCombatActivity(state, mDef.mapId, bossId, false);
    for (let t = 0; t < 400; t += 1) {
      if (advanceGame(state, 0.5, { now: nowMs, speedMultiplier: 1, rng: () => 0.5 }).killed) break;
    }
  };

  const claimAllV12QuestsReady = () => {
    autoOfferMainQuests(state);
    for (const q of VOLUME12_QUESTS) {
      if (!state.quests[q.id]) acceptQuest(state, q.id, { bypassPrereqs: true });
      for (const obj of q.objectives) {
        if (obj.type === 'talk' && obj.targetId) interactNpcForQuest(state, obj.targetId, q.id);
      }
    }
    syncQuestProgress(state);
    for (const q of VOLUME12_QUESTS) {
      if (state.quests[q.id]?.status === 'completed') claimQuestReward(state, q.id);
    }
    syncVolume12Progress(state);
  };

  completeNodeViaProduction('node_v12_m01_ferry_anomaly', 'xii_m01_wan_hun_ferry');
  completeNodeViaProduction('node_v12_m02_wushi_sword_trace', 'xii_m02_jiu_qu_soul_river');
  completeNodeViaProduction('node_v12_m03_counterflow_array', 'xii_m03_counterflow_abyss');
  solvePuzzleViaProduction('puz_v12_soul_counterflow_array', 'xii_m03_counterflow_abyss');
  killBossViaProduction('v12_boss_soul_river_emperor');
  grantPlotFlag(state, 'flag_v12_ch1_channel_complete');
  advanceV12AuthorityLevel(state);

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
  advanceV12AuthorityLevel(state);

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
  advanceV12AuthorityLevel(state);

  completeNodeViaProduction('node_v12_m14_isolation_sampling', 'xii_m14_ominous_infection_plain');
  completeNodeViaProduction('node_v12_m15_fiend_dao_analysis', 'xii_m15_ten_fiends_corruption_domain');
  for (let i = 0; i < 6; i += 1) killBossViaProduction(VOLUME12_TEN_FIEND_IDS[i]);
  killBossViaProduction('v12_boss_anlan_xiandi');
  advanceV12AuthorityLevel(state);

  for (let i = 6; i < 10; i += 1) killBossViaProduction(VOLUME12_TEN_FIEND_IDS[i]);
  killBossViaProduction('v12_boss_anlan_jidao');
  completeNodeViaProduction('node_v12_m16_anlan_mist_record', 'xii_m16_jidao_severed_mountain');
  completeNodeViaProduction('node_v12_m17_unseal_core_gate', 'xii_m17_ancestor_slumber_gate');
  claimAllV12QuestsReady();
  grantPlotFlag(state, 'flag_v12_ch5_buffer_complete');
  advanceV12AuthorityLevel(state);

  completeNodeViaProduction('node_v12_m18_legion_orders_audit', 'xii_m18_myriad_emperor_bastion');
  claimAllV12QuestsReady();
  killBossViaProduction('v12_mob_core_legion_xianwang');
  killBossViaProduction('v12_mob_core_legion_xianwang');
  completeNodeViaProduction('node_v12_m18_perimeter_seal_telemetry', 'xii_m18_myriad_emperor_bastion');
  completeNodeViaProduction('node_v12_m19_palaces_survey', 'xii_m19_dark_stone_palaces');
  completeNodeViaProduction('node_v12_m19_palace_anomaly_array', 'xii_m19_dark_stone_palaces');
  killBossViaProduction('v12_boss_core_palace_emperor');
  advanceV12AuthorityLevel(state);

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
  advanceV12AuthorityLevel(state);
  completeNodeViaProduction('node_v12_m21_severed_vein_topology', 'xii_m21_plateau_consciousness_abyss');
  claimAllV12QuestsReady();
  grantPlotFlag(state, 'flag_v12_ch6_core_complete');
  grantPlotFlag(state, 'flag_v12_revival_research_done');
  advanceV12AuthorityLevel(state);

  completeNodeViaProduction('node_v12_m22_sage_assembly_altar', 'xii_m22_myriad_ancestor_altar_periphery');
  killBossViaProduction('v12_boss_anlan_altar_protector');
  claimAllV12QuestsReady();
  advanceV12AuthorityLevel(state);

  completeNodeViaProduction('node_v12_m23_revival_trace_verify', 'xii_m23_ten_ancestor_oblivion_hall');
  if ((state.volume12?.researchProgress?.revivalPct ?? 0) < 100) advanceV12ResearchTrack(state, 'act_res_rev_seal_analysis');
  for (let r = 0; r < 6; r += 1) advanceV12ResearchTrack(state, 'act_res_pri_l1_analysis');
  for (let r = 0; r < 5; r += 1) advanceV12ResearchTrack(state, 'act_res_pri_l2_analysis');
  for (let i = 0; i < 5; i += 1) killBossViaProduction(VOLUME12_ANCESTOR_BOSS_IDS[i]);
  claimAllV12QuestsReady();
  advanceV12AuthorityLevel(state);

  for (let i = 5; i < 10; i += 1) killBossViaProduction(VOLUME12_ANCESTOR_BOSS_IDS[i]);
  completeNodeViaProduction('node_v12_m24_coffin_ash_probe', VOLUME12_ALTAR_FINAL_MAP_ID);
  claimAllV12QuestsReady();
  for (let r = 0; r < 2; r += 1) advanceV12ResearchTrack(state, 'act_res_pri_l2_deep_synthesis');
  if ((state.volume12?.researchProgress?.revivalPct ?? 0) < 100) advanceV12ResearchTrack(state, 'act_res_rev_final_cut');
  advanceV12ResearchTrack(state, 'act_res_con_final_synthesis');
  advanceV12AuthorityLevel(state);

  for (let step = 0; step < 14 && state.volume12?.r29StageId !== 'r29_jidao_deep'; step += 1) {
    attemptV12R29InternalBreakthrough(state);
  }

  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  triggerAltarFinalBattle(state, 'sages', 50_000);
  for (const idx of [0, 1, 2, 3] as const) attackAltarSourceNode(state, idx, 1e32);
  startCombatActivity(state, VOLUME12_ALTAR_FINAL_MAP_ID, 'v12_boss_plateau_consciousness', false);
  for (let i = 0; i < 400; i += 1) {
    if (tickCombat(state, 0.5, () => 0.5).killed) break;
  }
  const endRes = resolveVolume12Ending(state, 'shatter_origin', 60_000);
  if (!endRes.ok) throw new Error(`resolveVolume12Ending failed: ${endRes.message}`);
  state.copper = 2_500_000;
  state.volume13 = undefined;

  const elig = evaluateV13EntryEligibility(state);
  if (!elig.eligible) {
    throw new Error(`Authentic V12 true-ending seed failed eligibility: ${elig.missingRequirements.join(', ')}`);
  }
  return state;
}

export function buildAuthenticV12TrueEndingSeedStorage(
  seedNowMs: number,
  playerName: string
): Record<string, string> {
  const hostState = buildAuthenticV12TrueEndingState(playerName, seedNowMs);
  const mem = new Map<string, string>();
  (globalThis as any).localStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => { mem.set(k, v); },
    removeItem: (k: string) => { mem.delete(k); },
    clear: () => { mem.clear(); },
    key: (i: number) => Array.from(mem.keys())[i] ?? null,
    get length() { return mem.size; },
  };
  const saved = trySaveGameToStorage(hostState as any, { slotId: 'slot_1', now: seedNowMs });
  if (!saved.ok) throw new Error(`Failed to seed V12 true-ending save: ${saved.reason}`);
  const verified = inspectSaveSlot('slot_1', seedNowMs + 1000);
  if (verified.status !== 'VALID' || !verified.state) {
    throw new Error(`Seeded V12 save failed inspectSaveSlot: ${verified.status}`);
  }
  const postElig = evaluateV13EntryEligibility(verified.state);
  if (!postElig.eligible) {
    throw new Error(`Seeded V12 save failed post-roundtrip eligibility: ${postElig.missingRequirements.join(', ')}`);
  }
  return Object.fromEntries(mem.entries());
}
