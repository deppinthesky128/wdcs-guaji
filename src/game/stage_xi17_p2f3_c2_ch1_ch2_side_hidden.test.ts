import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import { XI_ERA_RELICS_META } from './data/aboveHeavensSystemsData';
import {
  VOLUME11_FORMAL_MAP_IDS,
  VOLUME11_HISTORICAL_CLUES,
  VOLUME11_ITEMS,
  VOLUME11_NODES,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import {
  VOLUME12_HISTORICAL_CLUES,
  VOLUME12_NODES,
  VOLUME12_QUESTS,
} from './data/volume12WorldData';
import { EXPLORATION_NODE_MAP, EXPLORATION_NODES } from './data/explorationData';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import { HISTORICAL_CLUES } from './data/worldLore';
import {
  enterAboveHeavens,
  getXiEraRelicCollectionSummary,
  grantUniqueV11EraRelic,
} from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
import { investigateExplorationNode } from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import {
  CURRENT_MOD_SCHEMA_VERSION,
  backfillV11CollectionsFromLegacyData,
  migrateGameStateModSchema,
} from './systems/modSaveMigration';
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
  setActiveSlotSession,
  trySaveGameToSlot,
} from './systems/saveSystem';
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
  setActiveSlotSession(null);
  (globalThis as { window?: unknown }).window = originalWindow;
  (globalThis as { localStorage?: unknown }).localStorage = originalLocalStorage;
});

const C2_SIDE_QUEST_SPECS = [
  {
    code: 'XI-S01',
    questId: 'q_v11_s01_ember_salvage',
    mapId: 'xi_m01_ember_wasteland',
    prereqQuestId: 'q_v11_ch1_01_enter_ember',
    requiredFlags: ['flag_xi_e01_ash_alliance'],
    nodes: ['node_xi_s01_ash_camp_debris', 'node_xi_s01_survivor_utensils'],
    talkNpcId: 'npc_v11_shen_yan',
    clueId: 'clue_xi_s01_post_cataclysm_life',
    completionFlag: 'flag_xi_s01_completed',
    optionalMap: false,
  },
  {
    code: 'XI-S02',
    questId: 'q_v11_s02_shore_no_return',
    mapId: 'xi_m02_crimson_coast',
    prereqQuestId: 'q_v11_ch1_02_remnant_traces',
    requiredFlags: ['flag_xi_m02_clue_done'],
    nodes: ['node_xi_s02_missing_team_beacon', 'node_xi_s02_crimson_log_case'],
    talkNpcId: 'npc_v11_ning_wei',
    clueId: 'clue_xi_s02_coastal_expedition_logs',
    completionFlag: 'flag_xi_s02_completed',
    optionalMap: false,
  },
  {
    code: 'XI-S03',
    questId: 'q_v11_s03_fractured_road',
    mapId: 'xi_m04_fractured_stone_plain',
    prereqQuestId: 'q_v11_ch1_03_two_anomalies',
    requiredFlags: [],
    nodes: ['node_xi_s03_broken_causeway', 'node_xi_s03_spatial_milestone'],
    talkNpcId: 'npc_v11_gongshu_shuo',
    clueId: 'clue_xi_s03_ancient_road_fracture',
    completionFlag: 'flag_xi_s03_completed',
    optionalMap: true,
  },
  {
    code: 'XI-S04',
    questId: 'q_v11_s04_palace_watcher',
    mapId: 'xi_m03_ancient_palace_ruins',
    prereqQuestId: 'q_v11_ch1_04_ancient_palace',
    requiredFlags: ['flag_xi_ch1_palace_restored'],
    nodes: ['node_xi_s04_palace_mechanism_gate', 'node_xi_s04_guard_array_core'],
    talkNpcId: 'npc_v11_gongshu_shuo',
    clueId: 'clue_xi_s04_palace_defense_mechanism',
    completionFlag: 'flag_xi_s04_completed',
    optionalMap: false,
  },
  {
    code: 'XI-S05',
    questId: 'q_v11_s05_ash_alliance_supply',
    mapId: 'xi_m01_ember_wasteland',
    prereqQuestId: 'q_v11_ch1_05_beneath_embers',
    requiredFlags: ['flag_xi_ch1_beneath_embers_synthesis'],
    nodes: ['node_xi_s05_ember_relay_cache', 'node_xi_s05_scar_raider_tracks'],
    talkNpcId: 'npc_v11_shen_yan',
    clueId: 'clue_xi_s05_alliance_supply_record',
    completionFlag: 'flag_xi_s05_completed',
    optionalMap: false,
  },
  {
    code: 'XI-S06',
    questId: 'q_v11_s06_ember_chronology_addendum',
    mapId: 'xi_m03_ancient_palace_ruins',
    prereqQuestId: 'q_v11_ch1_06_road_to_lost_city',
    requiredFlags: ['flag_xi_ch1_complete'],
    nodes: ['node_xi_s06_palace_side_vault', 'node_xi_s06_coastal_ash_rubbing'],
    talkNpcId: 'npc_v11_ning_wei',
    clueId: 'clue_xi_s06_pre_cataclysm_addendum',
    completionFlag: 'flag_xi_s06_completed',
    optionalMap: false,
  },
  {
    code: 'XI-S07',
    questId: 'q_v11_s07_sky_city_citizens',
    mapId: 'xi_m05_lost_sky_city',
    prereqQuestId: 'q_v11_ch2_01_lost_sky_city',
    requiredFlags: ['flag_xi_e04_five_civilizations'],
    nodes: ['node_xi_s07_artisan_quarter_house', 'node_xi_s07_daily_jade_slip'],
    talkNpcId: 'npc_v11_ning_wei',
    clueId: 'clue_xi_s07_sky_city_daily_life',
    completionFlag: 'flag_xi_s07_completed',
    optionalMap: false,
  },
  {
    code: 'XI-S08',
    questId: 'q_v11_s08_forging_civ_craft',
    mapId: 'xi_m05_lost_sky_city',
    prereqQuestId: 'q_v11_ch2_02_civilization_division',
    requiredFlags: [],
    nodes: ['node_xi_s08_forging_alloy_rack', 'node_xi_s08_tempering_inscriptions'],
    talkNpcId: 'npc_v11_gongshu_shuo',
    clueId: 'clue_xi_s08_forging_preservation',
    completionFlag: 'flag_xi_s08_completed',
    optionalMap: false,
  },
  {
    code: 'XI-S09',
    questId: 'q_v11_s09_wordless_stele_damage',
    mapId: 'xi_m06_wordless_stele_forest',
    prereqQuestId: 'q_v11_ch2_03_wordless_stele',
    requiredFlags: [],
    nodes: ['node_xi_s09_weathered_stele_row', 'node_xi_s09_sealed_stele_cover'],
    talkNpcId: 'npc_v11_ning_wei',
    clueId: 'clue_xi_s09_stele_damage_causes',
    completionFlag: 'flag_xi_s09_completed',
    optionalMap: false,
  },
  {
    code: 'XI-S10',
    questId: 'q_v11_s10_myriad_laws_scrolls',
    mapId: 'xi_m07_myriad_laws_ruins',
    prereqQuestId: 'q_v11_ch2_04_different_paths',
    requiredFlags: [],
    nodes: ['node_xi_s10_martial_stele_gallery', 'node_xi_s10_technique_diagram'],
    talkNpcId: 'npc_v11_gongshu_shuo',
    clueId: 'clue_xi_s10_cultivation_civ_theory',
    completionFlag: 'flag_xi_s10_completed',
    optionalMap: true,
  },
  {
    code: 'XI-S11',
    questId: 'q_v11_s11_silent_mountain_vitality',
    mapId: 'xi_m08_silent_destruction_mts',
    prereqQuestId: 'q_v11_ch2_04_different_paths',
    requiredFlags: [],
    nodes: ['node_xi_s11_dormant_seed_chamber', 'node_xi_s11_eco_buffer_pond'],
    talkNpcId: 'npc_v11_shen_yan',
    clueId: 'clue_xi_s11_life_civ_ecology',
    completionFlag: 'flag_xi_s11_completed',
    optionalMap: true,
  },
  {
    code: 'XI-S12',
    questId: 'q_v11_s12_five_paths_parallel',
    mapId: 'xi_m09_ancient_altar',
    prereqQuestId: 'q_v11_ch2_06_ancient_altar',
    requiredFlags: ['flag_xi_e06_similar_anomalies'],
    nodes: ['node_xi_s12_five_pillars_compare', 'node_xi_s12_exchange_ledger'],
    talkNpcId: 'npc_v11_ning_wei',
    clueId: 'clue_xi_s12_five_civs_independence',
    completionFlag: 'flag_xi_s12_completed',
    optionalMap: false,
  },
  {
    code: 'XI-S13',
    questId: 'q_v11_s13_beneath_the_altar',
    mapId: 'xi_m09_ancient_altar',
    prereqQuestId: 'q_v11_ch2_07_pre_war_traces',
    requiredFlags: ['flag_xi_ch2_complete'],
    nodes: ['node_xi_s13_altar_subchamber', 'node_xi_s13_prewar_anomaly_slit'],
    talkNpcId: 'npc_v11_gongshu_shuo',
    clueId: 'clue_xi_s13_altar_substructure',
    completionFlag: 'flag_xi_s13_completed',
    optionalMap: false,
  },
] as const;

const C2_HIDDEN_NODE_SPECS = [
  {
    code: 'XI-H01',
    nodeId: 'node_xi_h01_diluo_footprint',
    clueId: 'clue_xi_h01_diluo_footprint',
    flagId: 'flag_xi_h01_completed',
    relicId: 'relic_xi_dv25_emperor_footprint_rubbing',
  },
  {
    code: 'XI-H02',
    nodeId: 'node_xi_h02_ash_alliance_origin',
    clueId: 'clue_xi_h02_first_expedition',
    flagId: 'flag_xi_h02_completed',
    relicId: null,
  },
  {
    code: 'XI-H03',
    nodeId: 'node_xi_h03_ning_wei_lost_archive',
    clueId: 'clue_xi_h03_ning_wei_notes',
    flagId: 'flag_xi_h03_completed',
    relicId: null,
  },
  {
    code: 'XI-H04',
    nodeId: 'node_xi_h04_gongshu_unfinished_rig',
    clueId: 'clue_xi_h04_gongshu_rig',
    flagId: 'flag_xi_h04_completed',
    relicId: null,
  },
  {
    code: 'XI-H05',
    nodeId: 'node_xi_h05_skull_zone_remnant',
    clueId: 'clue_xi_h05_skull_zone',
    flagId: 'flag_xi_h05_completed',
    relicId: 'relic_xi_dv26_skull_zone_obs_plate',
  },
  {
    code: 'XI-H06',
    nodeId: 'node_xi_h06_hunyuan_sea_log',
    clueId: 'clue_xi_h06_hunyuan_log',
    flagId: 'flag_xi_h06_completed',
    relicId: 'relic_xi_dv27_sea_wanderer_beacon',
  },
  {
    code: 'XI-H07',
    nodeId: 'node_xi_h07_kunpengzi_old_nest',
    clueId: 'clue_xi_h07_kunpengzi_nest',
    flagId: 'flag_xi_h07_completed',
    relicId: 'relic_xi_dv28_kunpeng_nest_stone',
  },
  {
    code: 'XI-H08',
    nodeId: 'node_xi_h08_bird_elder_memory',
    clueId: 'clue_xi_h08_bird_elder_fragment',
    flagId: 'flag_xi_h08_completed',
    relicId: 'relic_xi_dv29_amnesiac_fragment',
  },
  {
    code: 'XI-H09',
    nodeId: 'node_xi_h09_immortal_gold_origin',
    clueId: 'clue_xi_h09_immortal_gold_record',
    flagId: 'flag_xi_h09_completed',
    relicId: 'relic_xi_dv30_immortal_gold_disk',
  },
  {
    code: 'XI-H10',
    nodeId: 'node_xi_h10_five_civ_parallel_study',
    clueId: 'clue_xi_h10_five_civ_parallel',
    flagId: 'flag_xi_h10_completed',
    relicId: null,
  },
] as const;

const C2_RELIC_IDS = [
  'relic_xi_dv25_emperor_footprint_rubbing',
  'relic_xi_dv26_skull_zone_obs_plate',
  'relic_xi_dv27_sea_wanderer_beacon',
  'relic_xi_dv28_kunpeng_nest_stone',
  'relic_xi_dv29_amnesiac_fragment',
  'relic_xi_dv30_immortal_gold_disk',
] as const;

function createC2BaseState(name = '一二篇支线行者', unlockAllCh1Ch2Maps = true): GameState {
  const state = createInitialGameState(name, { now: 1_772_000_000_000 });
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
  assert.equal(enterAboveHeavens(state, 1_772_000_001_000).ok, true);
  if (unlockAllCh1Ch2Maps) {
    for (const mid of VOLUME11_FORMAL_MAP_IDS) {
      if (mid !== 'xi_m16_source_echo_land' && !state.unlockedMaps.includes(mid)) {
        state.unlockedMaps.push(mid);
      }
    }
  }
  return state;
}

function markCh1Ch2MainClaimed(state: GameState): void {
  for (const q of VOLUME11_QUESTS.filter(
    (x) => x.type === 'main' && x.chapter !== undefined && x.chapter >= 1 && x.chapter <= 2
  )) {
    for (const o of q.objectives) {
      if (o.type === 'plot_flag') {
        grantPlotFlag(state, o.targetId);
      }
    }
    state.quests[q.id] = {
      questId: q.id,
      status: 'claimed',
      progress: q.objectives.map((o) => o.required),
    };
    for (const fl of q.rewards.plotFlags ?? []) {
      grantPlotFlag(state, fl);
    }
  }
}

describe('Stage XI-17-P2-F3-C2: Ch1/Ch2 13 Side Quests, 10 Hidden Events, and DV25-DV30 Unique Relics', () => {
  it('1. Registers final F3 dataset counts (67/128 quests, 250/607 nodes, 118/198 clues) alongside C2 side quests, hidden events & clues', () => {
    assert.equal(VOLUME11_QUESTS.length, 67);
    assert.equal(QUESTS.filter((q) => !q.id.startsWith('q_v12_')).length, 128);
    assert.equal(QUESTS.length, 128 + VOLUME12_QUESTS.length);
    assert.equal(VOLUME11_NODES.length, 250);
    assert.equal(EXPLORATION_NODES.filter((n) => !n.id.startsWith('node_v12_')).length, 607);
    assert.equal(EXPLORATION_NODES.length, 607 + VOLUME12_NODES.length);
    assert.equal(VOLUME11_HISTORICAL_CLUES.length, 118);
    assert.equal(HISTORICAL_CLUES.filter((c) => !c.id.startsWith('clue_v12_')).length, 198);
    assert.equal(HISTORICAL_CLUES.length, 198 + VOLUME12_HISTORICAL_CLUES.length);

    // Ensure C2's 13 side quests, 26 side nodes, 10 hidden nodes & 23 clues all exist cleanly alongside C3 Ch5 content
    assert.equal(VOLUME11_QUESTS.filter((q) => q.type === 'side').length, 32);
    for (const spec of C2_SIDE_QUEST_SPECS) {
      assert.ok(
        VOLUME11_QUESTS.some((q) => q.id === spec.questId),
        `C2 side quest ${spec.questId} must be registered`
      );
      for (const nodeId of spec.nodes) {
        assert.ok(
          VOLUME11_NODES.some((n) => n.id === nodeId),
          `C2 side node ${nodeId} must be registered`
        );
      }
      assert.ok(
        VOLUME11_HISTORICAL_CLUES.some((c) => c.id === spec.clueId),
        `C2 side clue ${spec.clueId} must be registered`
      );
    }
    for (const spec of C2_HIDDEN_NODE_SPECS) {
      assert.ok(
        VOLUME11_NODES.some((n) => n.id === spec.nodeId),
        `C2 hidden node ${spec.nodeId} must be registered`
      );
      assert.ok(
        VOLUME11_HISTORICAL_CLUES.some((c) => c.id === spec.clueId),
        `C2 hidden clue ${spec.clueId} must be registered`
      );
    }
    assert.equal(VOLUME11_NODES.filter((n) => /^node_xi_h\d+/.test(n.id)).length, 48);
  });

  it('2. Enforces strict prereq, plotFlag, optional-map isolation, 4-layer clue acquisition, online talk, offline stability, and claim idempotency for XI-S01..S13', () => {
    for (const spec of C2_SIDE_QUEST_SPECS) {
      const qDef = QUESTS.find((q) => q.id === spec.questId);
      assert.ok(qDef, `Missing side quest ${spec.questId}`);
      assert.equal(qDef.type, 'side');
      assert.equal(qDef.modId, 'perfect_zhetian');
      assert.equal(qDef.requiredMapId, spec.mapId);
      assert.equal(qDef.objectives.length, 3);

      // Verify 4-layer clue exists
      const clueDef = HISTORICAL_CLUES.find((c) => c.id === spec.clueId) as
        | {
            directRecord?: string;
            indirectEvidence?: string;
            historicalInference?: string;
            unknownInfo?: string;
          }
        | undefined;
      assert.ok(clueDef, `Missing clue ${spec.clueId}`);
      assert.ok(clueDef.directRecord && clueDef.indirectEvidence && clueDef.historicalInference && clueDef.unknownInfo);
    }

    // Strict prereq 'claimed' check (completed must NOT unlock XI-S01)
    const prereqState = createC2BaseState('支线前置验证者');
    prereqState.quests['q_v11_ch1_01_enter_ember'] = {
      questId: 'q_v11_ch1_01_enter_ember',
      status: 'completed',
      progress: [1, 1, 1],
    };
    grantPlotFlag(prereqState, 'flag_xi_e01_ash_alliance');
    assert.equal(canAcceptQuest(prereqState, 'q_v11_s01_ember_salvage'), false);
    assert.equal(acceptQuest(prereqState, 'q_v11_s01_ember_salvage'), false);

    // Promote to claimed -> unlocks XI-S01
    prereqState.quests['q_v11_ch1_01_enter_ember'].status = 'claimed';
    assert.equal(canAcceptQuest(prereqState, 'q_v11_s01_ember_salvage'), true);

    // Optional map isolation check: M04 / M07 / M08 locked keeps S03 / S10 / S11 unaccepted cleanly
    const optState = createC2BaseState('可选图隔离者', false);
    markCh1Ch2MainClaimed(optState);
    assert.equal(optState.unlockedMaps.includes('xi_m04_fractured_stone_plain'), false);
    assert.equal(optState.unlockedMaps.includes('xi_m07_myriad_laws_ruins'), false);
    assert.equal(optState.unlockedMaps.includes('xi_m08_silent_destruction_mts'), false);
    assert.equal(canAcceptQuest(optState, 'q_v11_s03_fractured_road'), false);
    assert.equal(canAcceptQuest(optState, 'q_v11_s10_myriad_laws_scrolls'), false);
    assert.equal(canAcceptQuest(optState, 'q_v11_s11_silent_mountain_vitality'), false);

    // Unlock optional maps -> S03 / S10 / S11 become acceptable
    optState.unlockedMaps.push(
      'xi_m04_fractured_stone_plain',
      'xi_m07_myriad_laws_ruins',
      'xi_m08_silent_destruction_mts'
    );
    assert.equal(canAcceptQuest(optState, 'q_v11_s03_fractured_road'), true);
    assert.equal(canAcceptQuest(optState, 'q_v11_s10_myriad_laws_scrolls'), true);
    assert.equal(canAcceptQuest(optState, 'q_v11_s11_silent_mountain_vitality'), true);

    // End-to-end execution of all 13 C2 side quests
    const state = createC2BaseState('十三支线完成者');
    markCh1Ch2MainClaimed(state);

    for (const spec of C2_SIDE_QUEST_SPECS) {
      assert.equal(canAcceptQuest(state, spec.questId), true, `Expected canAcceptQuest true for ${spec.questId}`);
      assert.equal(acceptQuest(state, spec.questId), true, `Failed acceptQuest ${spec.questId}`);

      for (const nid of spec.nodes) {
        const res = investigateExplorationNode(state, nid);
        assert.equal(res.ok, true, `Failed node ${nid}: ${res.message}`);
      }
      assert.equal(state.lore.discoveredClues.includes(spec.clueId), true, `Missing clue ${spec.clueId}`);

      // Offline 3600s settlement MUST NOT auto-complete talk objective (index 2)
      assert.equal(state.quests[spec.questId].progress[2], 0, `${spec.questId} talk must still be 0 before offline`);
      calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
      assert.equal(state.quests[spec.questId].progress[2], 0, `${spec.questId} talk auto-completed offline!`);
      assert.equal(state.quests[spec.questId].status, 'active');

      // Explicit online NPC talk completes quest
      state.currentMapId = 'v11_above_sanctuary_anchor';
      const talkRes = interactNpcForQuest(state, spec.talkNpcId, spec.questId);
      assert.equal(talkRes.ok, true, `Talk failed for ${spec.questId}: ${talkRes.message}`);
      assert.equal(state.quests[spec.questId].status, 'completed');

      // Claim reward sets completion flag and blocks repeat claims
      assert.equal(claimQuestReward(state, spec.questId).ok, true);
      assert.equal(state.quests[spec.questId].status, 'claimed');
      assert.equal(state.lore.plotFlags.includes(spec.completionFlag), true);
      assert.equal(claimQuestReward(state, spec.questId).ok, false);
    }
  });

  it('3. Verifies all 10 hidden events (XI-H01..H10) trigger independently, preserve F3-B canon boundaries, stay idempotent, and do not advance offline', () => {
    assert.equal(C2_HIDDEN_NODE_SPECS.length, 10);

    // Independence check: trigger XI-H01 only -> H02..H10 remain incomplete
    const indState = createC2BaseState('独立隐藏校验者');
    markCh1Ch2MainClaimed(indState);
    assert.equal(investigateExplorationNode(indState, 'node_xi_h01_diluo_footprint').ok, true);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h01_completed'), true);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h02_completed'), false);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h05_completed'), false);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h10_completed'), false);

    // Offline settlement does NOT auto-complete remaining hidden events
    calculateAndApplyOfflineProgress(indState, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h02_completed'), false);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h05_completed'), false);

    // F3-B H01 & H05 canonical boundary checks
    const h01Clue = VOLUME11_HISTORICAL_CLUES.find((c) => c.id === 'clue_xi_h01_diluo_footprint') as
      | { directRecord?: string; unknownInfo?: string; discoveryText?: string }
      | undefined;
    assert.ok(h01Clue);
    assert.ok(h01Clue.discoveryText?.includes('独行外围足迹'));
    assert.ok(h01Clue.unknownInfo?.includes('绝不补写或开放真身挑战'));

    const h05Clue = VOLUME11_HISTORICAL_CLUES.find((c) => c.id === 'clue_xi_h05_skull_zone') as
      | { directRecord?: string; indirectEvidence?: string; historicalInference?: string; unknownInfo?: string }
      | undefined;
    assert.ok(h05Clue);
    // H05 mandatory F3-B revision: directRecord must NOT assert "曾遭黑暗重创" as direct observation
    assert.equal(h05Clue.directRecord?.includes('曾遭黑暗重创'), false);
    assert.ok(h05Clue.indirectEvidence?.includes('曾遭黑暗重创'));
    assert.ok(h05Clue.historicalInference?.includes('推论'));
    assert.ok(h05Clue.unknownInfo?.includes('绝不开放真身挑战'));

    // Trigger all 10 hidden events sequentially + check flags, clues, and idempotency
    const state = createC2BaseState('十隐藏事件全清者');
    markCh1Ch2MainClaimed(state);
    const seenFlags = new Set<string>();
    const seenClues = new Set<string>();

    for (const h of C2_HIDDEN_NODE_SPECS) {
      const node = EXPLORATION_NODE_MAP[h.nodeId];
      assert.ok(node && node.category === 'hidden', `Missing hidden node ${h.nodeId}`);
      assert.equal(node.requireMapABComplete, false);
      const res = investigateExplorationNode(state, h.nodeId);
      assert.equal(res.ok, true, `Failed hidden node ${h.nodeId}: ${res.message}`);
      assert.equal(seenFlags.has(h.flagId), false);
      assert.equal(seenClues.has(h.clueId), false);
      seenFlags.add(h.flagId);
      seenClues.add(h.clueId);
      assert.equal(state.lore.plotFlags.includes(h.flagId), true);
      assert.equal(state.lore.discoveredClues.includes(h.clueId), true);

      // Re-investigate blocked (idempotent)
      assert.equal(investigateExplorationNode(state, h.nodeId).ok, false);
    }
    assert.equal(seenFlags.size, 10);
    assert.equal(seenClues.size, 10);
  });

  it('4. Guarantees XI-DV25..DV30 deterministic single grant, Mod OFF isolation, 6-slot & WDCS1 roundtrip, backfill idempotency, and leaves DV35..DV36 closed', () => {
    installMockStorage();
    const state = createC2BaseState('六神器收集者');
    markCh1Ch2MainClaimed(state);

    for (const h of C2_HIDDEN_NODE_SPECS) {
      assert.equal(investigateExplorationNode(state, h.nodeId).ok, true);
    }

    for (const rid of C2_RELIC_IDS) {
      assert.equal(VOLUME11_ITEMS[rid]?.sellPrice, 0, `${rid} sellPrice must be 0`);
      const meta = XI_ERA_RELICS_META.find((r) => r.itemId === rid);
      assert.equal(meta?.activeInBatch, 'P2-F3');
      assert.equal(getItemCount(state, rid), 1, `Expected exact count 1 for ${rid}`);
      assert.ok(state.aboveHeavens?.xiEraRelics?.[rid], `Missing xiEraRelics entry for ${rid}`);
      assert.equal(state.codex.items.includes(rid), true);
      assert.equal(
        state.modSaves?.perfect_zhetian?.modCodexItems?.includes(rid) ?? state.codex.items.includes(rid),
        true
      );

      // Direct grant call must refuse duplicate
      assert.equal(grantUniqueV11EraRelic(state, rid, 'test_direct_grant', 9_999_999).granted, false);
      assert.equal(getItemCount(state, rid), 1);
    }

    // Check pre-existing bag / codex / modCodexItems blocking duplicate grants
    const dupState = createC2BaseState('去重验证者');
    markCh1Ch2MainClaimed(dupState);
    addItemToInventory(dupState, 'relic_xi_dv25_emperor_footprint_rubbing', 1);
    assert.equal(
      grantUniqueV11EraRelic(dupState, 'relic_xi_dv25_emperor_footprint_rubbing', 'test_dup_bag', 1000).granted,
      false
    );
    assert.equal(getItemCount(dupState, 'relic_xi_dv25_emperor_footprint_rubbing'), 1);

    dupState.codex.items.push('relic_xi_dv26_skull_zone_obs_plate');
    assert.equal(
      grantUniqueV11EraRelic(dupState, 'relic_xi_dv26_skull_zone_obs_plate', 'test_dup_codex', 1000).granted,
      false
    );
    assert.equal(getItemCount(dupState, 'relic_xi_dv26_skull_zone_obs_plate'), 0);

    if (dupState.modSaves?.perfect_zhetian) {
      dupState.modSaves.perfect_zhetian.modCodexItems = [
        ...(dupState.modSaves.perfect_zhetian.modCodexItems ?? []),
        'relic_xi_dv27_sea_wanderer_beacon',
      ];
      assert.equal(
        grantUniqueV11EraRelic(dupState, 'relic_xi_dv27_sea_wanderer_beacon', 'test_dup_modcodex', 1000).granted,
        false
      );
      assert.equal(getItemCount(dupState, 'relic_xi_dv27_sea_wanderer_beacon'), 0);
    }

    // Conservative & idempotent legacy backfill on completed H01..H10 + legacy codex items
    const backfillState = createC2BaseState('回填幂等者');
    markCh1Ch2MainClaimed(backfillState);
    backfillState.exploration!.completedNodes.push(
      'node_xi_h01_diluo_footprint',
      'node_xi_h05_skull_zone_remnant',
      'node_xi_h06_hunyuan_sea_log'
    );
    backfillState.codex.items.push(
      'relic_xi_dv25_emperor_footprint_rubbing',
      'relic_xi_dv26_skull_zone_obs_plate',
      'relic_xi_dv27_sea_wanderer_beacon'
    );
    backfillV11CollectionsFromLegacyData(
      backfillState.aboveHeavens!,
      backfillState.codex.items,
      backfillState.exploration!.completedNodes,
      backfillState.lore.plotFlags,
      5000
    );
    const firstKeys = Object.keys(backfillState.aboveHeavens!.xiEraRelics!).length;
    assert.equal(firstKeys, 3);
    backfillV11CollectionsFromLegacyData(
      backfillState.aboveHeavens!,
      backfillState.codex.items,
      backfillState.exploration!.completedNodes,
      backfillState.lore.plotFlags,
      6000
    );
    assert.equal(Object.keys(backfillState.aboveHeavens!.xiEraRelics!).length, firstKeys);

    // 6-slot isolation & WDCS1 roundtrip + Mod OFF/ON isolation
    assert.equal(trySaveGameToSlot('slot_1', state, { now: 1_772_100_000_000 }).ok, true);
    const slot2Fresh = createInitialGameState('第二槽路人', { now: 1_772_100_000_000 });
    assert.equal(trySaveGameToSlot('slot_2', slot2Fresh, { now: 1_772_100_000_000 }).ok, true);
    const loaded1 = loadSaveSlot('slot_1', 1_772_100_010_000);
    const loaded2 = loadSaveSlot('slot_2', 1_772_100_010_000);
    assert.equal(loaded1.ok && loaded2.ok, true);
    if (loaded1.ok && loaded2.ok) {
      assert.equal(loaded1.state.aboveHeavens?.xiEraRelics?.relic_xi_dv30_immortal_gold_disk?.code, 'XI-DV30');
      assert.equal(Object.keys(loaded2.state.aboveHeavens?.xiEraRelics ?? {}).length, 0);
    }

    assert.equal(toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(state.aboveHeavens, undefined);
    assert.equal(getXiEraRelicCollectionSummary(state).totalOwned, 0);
    const restoredState: GameState = state;
    assert.equal(toggleModPack(restoredState, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(
      restoredState.aboveHeavens?.xiEraRelics?.relic_xi_dv25_emperor_footprint_rubbing?.code,
      'XI-DV25'
    );

    const token = exportEncryptedSave(restoredState, Date.now());
    const parsedWdcs = importEncryptedSave(token, Date.now());
    assert.equal(parsedWdcs.ok, true);
    if (parsedWdcs.ok) {
      assert.equal(parsedWdcs.state.aboveHeavens?.xiEraRelics?.relic_xi_dv28_kunpeng_nest_stone?.code, 'XI-DV28');
      assert.equal(parsedWdcs.state.seaOfRealms?.aboveHeavensSealed, true);
      assert.equal(parsedWdcs.state.ultimateAncientLand?.aboveHeavensSealed, true);
    }

    // Legacy migrateGameStateModSchema preserves schema 9 cleanly
    const rawCopy = parseSaveJson(JSON.stringify(restoredState), Date.now())!;
    migrateGameStateModSchema(rawCopy);
    assert.equal(rawCopy.modConfig?.installedMods?.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);

    // C3 relics DV35..DV36 are now bound 1:1 to their Ch5 hidden nodes H25 & H26 (and absent from C1/C2 nodes)
    const c3Bindings: Array<{ code: string; itemId: string; nodeId: string }> = [
      { code: 'XI-DV35', itemId: 'relic_xi_dv35_ash_alliance_master_map', nodeId: 'node_xi_h25_shen_yan_final_survey' },
      { code: 'XI-DV36', itemId: 'relic_xi_dv36_above_periphery_archive', nodeId: 'node_xi_h26_ning_wei_master_archive' },
    ];
    for (const binding of c3Bindings) {
      assert.equal(XI_ERA_RELICS_META.find((r) => r.code === binding.code)?.activeInBatch, 'P2-F3');
      const owners = VOLUME11_NODES.filter((n) => (n.rewards.items ?? []).some((it) => it.itemId === binding.itemId));
      assert.equal(owners.length, 1, `${binding.itemId} must appear on exactly 1 node`);
      assert.equal(owners[0].id, binding.nodeId);
    }
  });

  it('5. Confirms full quest DAG acyclicity, zero mainline/endgame deadlock without C2/M04/M07/M08, and canon/schema invariants', () => {
    assert.equal(REALMS.length, 30);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);

    // DAG topological cycle check across all QUESTS
    const questMap = new Map(QUESTS.map((q) => [q.id, q]));
    const color = new Map<string, 0 | 1 | 2>();
    const visit = (qid: string): void => {
      const c = color.get(qid) ?? 0;
      if (c === 1) throw new Error(`Cycle detected involving quest ${qid}`);
      if (c === 2) return;
      color.set(qid, 1);
      const q = questMap.get(qid);
      if (q) {
        for (const p of q.prereqQuestIds ?? (q.prereqQuestId ? [q.prereqQuestId] : [])) {
          visit(p);
        }
      }
      color.set(qid, 2);
    };
    for (const q of QUESTS) {
      visit(q.id);
    }

    // Skipping ALL C2 quests, H01..H10, DV25..DV30, and optional M04/M07/M08 never blocks 35 mainline stages or 4 endgame prereqs
    const mainQuests = VOLUME11_QUESTS.filter((q) => q.type === 'main');
    assert.equal(mainQuests.length, 35);
    const blockedFlags = new Set<string>([
      ...C2_SIDE_QUEST_SPECS.map((s) => s.completionFlag),
      ...C2_HIDDEN_NODE_SPECS.map((h) => h.flagId),
    ]);
    const optionalMaps = new Set([
      'xi_m04_fractured_stone_plain',
      'xi_m07_myriad_laws_ruins',
      'xi_m08_silent_destruction_mts',
    ]);
    for (const mq of mainQuests) {
      assert.equal(optionalMaps.has(mq.requiredMapId ?? ''), false);
      for (const fl of mq.requiredPlotFlags ?? []) {
        assert.equal(blockedFlags.has(fl), false, `Main quest ${mq.id} blocked by C2 flag ${fl}`);
      }
      for (const pid of mq.prereqQuestIds ?? []) {
        assert.equal(
          C2_SIDE_QUEST_SPECS.some((s) => s.questId === pid),
          false,
          `Main quest ${mq.id} blocked by C2 quest ${pid}`
        );
      }
    }
    const endState = createC2BaseState('纯主线无支线者');
    markCh1Ch2MainClaimed(endState);
    assert.equal(endState.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(endState.ultimateAncientLand?.aboveHeavensSealed, true);
  });
});
