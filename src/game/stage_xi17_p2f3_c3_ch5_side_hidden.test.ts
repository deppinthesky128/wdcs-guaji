import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProgressionViews } from '../components/ProgressionViews';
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
import {
  claimRepeatablePatrol,
  investigateExplorationNode,
  startRepeatablePatrol,
  triggerSecretRealmEncounter,
} from './systems/explorationSystem';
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

const C3_SIDE_QUEST_SPECS = [
  {
    code: 'XI-S27',
    questId: 'q_v11_s27_observer_outer_legacy',
    nodes: [
      'node_xi_s27_aux_mirror_tower_1',
      'node_xi_s27_aux_mirror_tower_2',
      'node_xi_s27_aux_mirror_tower_3',
    ],
    talkNpcId: 'npc_v11_gongshu_shuo',
    clueId: 'clue_xi_s27_aux_mirror_network',
    completionFlag: 'flag_xi_s27_completed',
  },
  {
    code: 'XI-S28',
    questId: 'q_v11_s28_final_interrupted_records',
    nodes: [
      'node_xi_s28_crystal_plate_1',
      'node_xi_s28_crystal_plate_2',
      'node_xi_s28_crystal_plate_3',
    ],
    talkNpcId: 'npc_v11_ning_wei',
    clueId: 'clue_xi_s28_last_sealed_plates',
    completionFlag: 'flag_xi_s28_completed',
  },
  {
    code: 'XI-S29',
    questId: 'q_v11_s29_silence_beyond_echo',
    nodes: [
      'node_xi_s29_silent_zone_a',
      'node_xi_s29_silent_zone_b',
      'node_xi_s29_silent_zone_c',
    ],
    talkNpcId: 'npc_v11_shen_yan',
    clueId: 'clue_xi_s29_outer_silent_buffer',
    completionFlag: 'flag_xi_s29_completed',
  },
  {
    code: 'XI-S30',
    questId: 'q_v11_s30_scar_cult_final_cleanup',
    nodes: [
      'node_xi_s30_abandoned_scar_crate',
      'node_xi_s30_dismantled_ward',
    ],
    talkNpcId: 'npc_v11_shen_yan',
    clueId: 'clue_xi_s30_scar_cult_dissolution',
    completionFlag: 'flag_xi_s30_completed',
  },
  {
    code: 'XI-S31',
    questId: 'q_v11_s31_five_civs_convergence',
    nodes: [
      'node_xi_s31_five_civ_sample_dock',
      'node_xi_s31_convergence_record',
    ],
    talkNpcId: 'npc_v11_ning_wei',
    clueId: 'clue_xi_s31_five_civ_parallel_epilogue',
    completionFlag: 'flag_xi_s31_completed',
  },
  {
    code: 'XI-S32',
    questId: 'q_v11_s32_ash_alliance_outpost',
    nodes: [
      'node_xi_s32_outpost_beacon',
      'node_xi_s32_final_archive_seal',
    ],
    talkNpcId: 'npc_v11_shen_yan',
    clueId: 'clue_xi_s32_ash_alliance_watch',
    completionFlag: 'flag_xi_s32_completed',
  },
] as const;

const C3_HIDDEN_SPECS = [
  {
    code: 'XI-H25',
    nodeId: 'node_xi_h25_shen_yan_final_survey',
    clueId: 'clue_xi_h25_shen_yan_survey',
    flagId: 'flag_xi_h25_completed',
    relicId: 'relic_xi_dv35_ash_alliance_master_map',
  },
  {
    code: 'XI-H26',
    nodeId: 'node_xi_h26_ning_wei_master_archive',
    clueId: 'clue_xi_h26_ning_wei_master',
    flagId: 'flag_xi_h26_completed',
    relicId: 'relic_xi_dv36_above_periphery_archive',
  },
  {
    code: 'XI-H27',
    nodeId: 'node_xi_h27_gongshu_final_overhaul',
    clueId: 'clue_xi_h27_gongshu_overhaul',
    flagId: 'flag_xi_h27_completed',
    relicId: null,
  },
  {
    code: 'XI-H28',
    nodeId: 'node_xi_h28_scar_cult_last_deal',
    clueId: 'clue_xi_h28_scar_last_deal',
    flagId: 'flag_xi_h28_completed',
    relicId: null,
  },
  {
    code: 'XI-H46',
    nodeId: 'node_xi_h46_ancestor_refraction_08',
    clueId: 'clue_xi_h46_ancestor_refraction_08',
    flagId: 'flag_xi_h46_completed',
    relicId: null,
  },
  {
    code: 'XI-H47',
    nodeId: 'node_xi_h47_ancestor_refraction_09',
    clueId: 'clue_xi_h47_ancestor_refraction_09',
    flagId: 'flag_xi_h47_completed',
    relicId: null,
  },
  {
    code: 'XI-H48',
    nodeId: 'node_xi_h48_ancestor_refraction_10',
    clueId: 'clue_xi_h48_ancestor_refraction_10',
    flagId: 'flag_xi_h48_completed',
    relicId: null,
  },
] as const;

const C3_RELIC_IDS = [
  'relic_xi_dv35_ash_alliance_master_map',
  'relic_xi_dv36_above_periphery_archive',
] as const;

function renderQuestListHtml(state: GameState): string {
  return renderToStaticMarkup(
    React.createElement(ProgressionViews, {
      tab: 'quests',
      state,
      onToggleTechnique: () => {},
      onUpgradeTechnique: () => {},
      onAcceptQuest: () => {},
      onClaimQuest: () => {},
      onGoToQuest: () => {},
      onJoinSect: () => {},
      onDoSectTask: () => {},
      onBuySectItem: () => {},
      onSelectPet: () => {},
      onUpdateSettings: () => {},
      onToggleModPack: () => {},
      onRedeemCdk: () => ({ ok: true, message: '' }),
      onManualSave: () => {},
      onImportJson: () => ({ ok: true, message: '' }),
      onSimulateOfflineDemo: () => {},
      onResetSave: () => {},
    })
  );
}

function createC3BaseState(name = '第五篇支线行者', unlockM16 = true): GameState {
  const state = createInitialGameState(name, { now: 1_773_000_000_000 });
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
  assert.equal(enterAboveHeavens(state, 1_773_000_001_000).ok, true);
  for (const mid of VOLUME11_FORMAL_MAP_IDS) {
    if ((unlockM16 || mid !== 'xi_m16_source_echo_land') && !state.unlockedMaps.includes(mid)) {
      state.unlockedMaps.push(mid);
    }
  }
  return state;
}

function markCh1ToCh5StageClaimed(state: GameState, maxCh5Order = 8): void {
  for (const q of VOLUME11_QUESTS.filter(
    (x) => x.type === 'main' && x.chapter !== undefined && x.chapter < 5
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
  const ch5Mains = VOLUME11_QUESTS.filter((x) => x.type === 'main' && x.chapter === 5);
  for (let i = 0; i < Math.min(maxCh5Order, ch5Mains.length); i += 1) {
    const q = ch5Mains[i];
    for (const o of q.objectives) {
      if (o.type === 'plot_flag') grantPlotFlag(state, o.targetId);
    }
    state.quests[q.id] = {
      questId: q.id,
      status: 'claimed',
      progress: q.objectives.map((o) => o.required),
    };
    for (const fl of q.rewards.plotFlags ?? []) grantPlotFlag(state, fl);
  }
}

function markXiS25Claimed(state: GameState): void {
  const s25 = QUESTS.find((q) => q.id === 'q_v11_s25_ferry_sealed_manifest')!;
  state.quests[s25.id] = {
    questId: s25.id,
    status: 'claimed',
    progress: s25.objectives.map((o) => o.required),
  };
  for (const fl of s25.rewards.plotFlags ?? []) {
    grantPlotFlag(state, fl);
  }
}

describe('Stage XI-17-P2-F3-C3: Ch5 6 Side Quests, 7 Hidden Events, and DV35-DV36 Unique Relics', () => {
  it('1. Registers exact post-C3 dataset counts (67/128 quests, 250/607 nodes, 118/198 clues) and maps DV35/DV36 accurately', () => {
    assert.equal(VOLUME11_QUESTS.length, 67);
    assert.equal(QUESTS.filter((q) => !q.id.startsWith('q_v12_')).length, 128);
    assert.equal(QUESTS.length, 128 + VOLUME12_QUESTS.length);
    assert.equal(VOLUME11_NODES.length, 250);
    assert.equal(EXPLORATION_NODES.filter((n) => !n.id.startsWith('node_v12_')).length, 607);
    assert.equal(EXPLORATION_NODES.length, 607 + VOLUME12_NODES.length);
    assert.equal(VOLUME11_HISTORICAL_CLUES.length, 118);
    assert.equal(HISTORICAL_CLUES.filter((c) => !c.id.startsWith('clue_v12_')).length, 198);
    assert.equal(HISTORICAL_CLUES.length, 198 + VOLUME12_HISTORICAL_CLUES.length);

    // Exact 6 Ch5 side quests, 15 side nodes, 7 hidden nodes, 13 clues
    let totalC3Nodes = 0;
    for (const sq of C3_SIDE_QUEST_SPECS) {
      const q = QUESTS.find((item) => item.id === sq.questId);
      assert.ok(q && q.type === 'side' && q.chapter === 5);
      assert.equal(q.requiredMapId, 'xi_m16_source_echo_land');
      totalC3Nodes += sq.nodes.length;
      for (const nid of sq.nodes) {
        const node = EXPLORATION_NODE_MAP[nid];
        assert.ok(node && node.category === 'side' && node.mapId === 'xi_m16_source_echo_land');
      }
      const clue = HISTORICAL_CLUES.find((c) => c.id === sq.clueId) as
        | {
            directRecord?: string;
            indirectEvidence?: string;
            historicalInference?: string;
            unknownInfo?: string;
          }
        | undefined;
      assert.ok(clue?.directRecord && clue.indirectEvidence && clue.historicalInference && clue.unknownInfo);
    }
    assert.equal(totalC3Nodes, 15);

    for (const hid of C3_HIDDEN_SPECS) {
      const node = EXPLORATION_NODE_MAP[hid.nodeId];
      assert.ok(node && node.category === 'hidden' && node.mapId === 'xi_m16_source_echo_land');
      const clue = HISTORICAL_CLUES.find((c) => c.id === hid.clueId) as
        | {
            directRecord?: string;
            indirectEvidence?: string;
            historicalInference?: string;
            unknownInfo?: string;
          }
        | undefined;
      assert.ok(clue?.directRecord && clue.indirectEvidence && clue.historicalInference && clue.unknownInfo);
    }
    assert.equal(C3_HIDDEN_SPECS.length, 7);

    // Verify DV35 & DV36 mapping & zero premature C4 side effects
    for (const rid of C3_RELIC_IDS) {
      assert.equal(VOLUME11_ITEMS[rid]?.sellPrice, 0);
      assert.equal(XI_ERA_RELICS_META.find((r) => r.itemId === rid)?.activeInBatch, 'P2-F3');
    }
    assert.ok(
      EXPLORATION_NODE_MAP['node_xi_h25_shen_yan_final_survey']?.rewards.items?.some(
        (i) => i.itemId === 'relic_xi_dv35_ash_alliance_master_map'
      )
    );
    assert.ok(
      EXPLORATION_NODE_MAP['node_xi_h26_ning_wei_master_archive']?.rewards.items?.some(
        (i) => i.itemId === 'relic_xi_dv36_above_periphery_archive'
      )
    );
  });

  it('2. Enforces exact gate boundaries on S27..S32 (S28 2 rounds, S29 30%, S30 S25+25%, S31 3 civs>=T2 & malformed guards, S32 coords claimed+flag)', () => {
    const state = createC3BaseState('第五篇门槛测试者');
    markCh1ToCh5StageClaimed(state, 7); // Ch5-01..07 claimed, Ch5-08 NOT claimed yet

    // XI-S27: immediately unlocked once Ch5-04 claimed & flag_xi_e14_observation_restored present
    assert.equal(canAcceptQuest(state, 'q_v11_s27_observer_outer_legacy'), true);

    // XI-S28: 0 rounds / fake rounds / cooldown / offline -> rejected; real 2 rounds -> allowed
    assert.equal(canAcceptQuest(state, 'q_v11_s28_final_interrupted_records'), false);
    assert.equal(investigateExplorationNode(state, 'node_xi_s28_crystal_plate_1').ok, false);
    // Fake triggers that MUST NOT add normal rounds
    state.exploration!.secretRealmEncounters['xi_m16_source_echo_land'] = 5;
    assert.equal(canAcceptQuest(state, 'q_v11_s28_final_interrupted_records'), false);
    calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m16_source_echo_land'] ?? 0, 0);
    // Check UI renders 2 rounds requirement dynamically
    assert.ok(renderQuestListHtml(state).includes('2 轮'));

    // Round 1 via repeatable patrol
    state.currentMapId = 'xi_m16_source_echo_land';
    const t1 = 1_773_000_010_000;
    assert.equal(startRepeatablePatrol(state, 'node_xi_m16_repeat_echo_patrol', t1).ok, true);
    state.codex.monsters['v11_mob_reflection_echo'] =
      (state.codex.monsters['v11_mob_reflection_echo'] ?? 0) + 5;
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m16_repeat_echo_patrol', t1 + 1000).ok, true);
    // Immediate double-claim rejected & does not add round 2
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m16_repeat_echo_patrol', t1 + 2000).ok, false);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m16_source_echo_land'], 1);
    assert.equal(canAcceptQuest(state, 'q_v11_s28_final_interrupted_records'), false);

    // Round 2 after cooldown -> 2 rounds -> XI-S28 unlocks!
    const t2 = t1 + 125_000;
    assert.equal(startRepeatablePatrol(state, 'node_xi_m16_repeat_echo_patrol', t2).ok, true);
    state.codex.monsters['v11_mob_reflection_echo'] =
      (state.codex.monsters['v11_mob_reflection_echo'] ?? 0) + 5;
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m16_repeat_echo_patrol', t2 + 1000).ok, true);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m16_source_echo_land'], 2);
    assert.equal(canAcceptQuest(state, 'q_v11_s28_final_interrupted_records'), true);

    // XI-S29: 29.99% (no rounding bypass!) -> blocked; 30% -> allowed
    state.exploration!.secretRealmProgress['xi_m16_source_echo_land'] = 29.99;
    assert.equal(canAcceptQuest(state, 'q_v11_s29_silence_beyond_echo'), false);
    assert.equal(investigateExplorationNode(state, 'node_xi_s29_silent_zone_a').ok, false);
    state.exploration!.secretRealmProgress['xi_m16_source_echo_land'] = 30;
    assert.equal(canAcceptQuest(state, 'q_v11_s29_silence_beyond_echo'), true);

    // XI-S30: Dual gate (S25 claimed + M16 >= 25%)
    // Has 30% (>25%), but S25 NOT claimed -> blocked
    assert.equal(canAcceptQuest(state, 'q_v11_s30_scar_cult_final_cleanup'), false);
    // Even if only flag_xi_s25_completed forged without claimed quest -> STILL blocked!
    grantPlotFlag(state, 'flag_xi_s25_completed');
    assert.equal(canAcceptQuest(state, 'q_v11_s30_scar_cult_final_cleanup'), false);
    // Now mark S25 claimed, drop exploration to 24.99% -> blocked by exploration %
    markXiS25Claimed(state);
    state.exploration!.secretRealmProgress['xi_m16_source_echo_land'] = 24.99;
    assert.equal(canAcceptQuest(state, 'q_v11_s30_scar_cult_final_cleanup'), false);
    // Promote M16 to 25% -> S30 unlocks!
    state.exploration!.secretRealmProgress['xi_m16_source_echo_land'] = 30;
    assert.equal(canAcceptQuest(state, 'q_v11_s30_scar_cult_final_cleanup'), true);

    // XI-S31: C1 civ tier gate (minCivs: 3, minTier: 2; unlocked && researchPoints >= 60)
    const civs = state.aboveHeavens!.xiCivilizationProgress!;
    civs.forging = { indexUnlocked: true, researchPoints: 60, discoveredNodeIds: [] };
    civs.formation = { indexUnlocked: true, researchPoints: 80, discoveredNodeIds: [] };
    // Case A: 2 tier-2 + 1 tier-1 (59 pts) -> rejected
    civs.cultivation = { indexUnlocked: true, researchPoints: 59, discoveredNodeIds: [] };
    assert.equal(canAcceptQuest(state, 'q_v11_s31_five_civs_convergence'), false);
    // Case B: unlocked: false with high points -> rejected
    civs.life = { indexUnlocked: false, researchPoints: 999, discoveredNodeIds: [] };
    assert.equal(canAcceptQuest(state, 'q_v11_s31_five_civs_convergence'), false);
    // Verify UI dynamic hint mentions 3 civs / tier 2
    const s31HtmlLocked = renderQuestListHtml(state);
    assert.ok(s31HtmlLocked.includes('至少3个文明达到二阶（已解锁且研究点≥60）'));
    // Case C: malformed/illegal civ entry (array / null) safely counts 0 without throwing
    (civs as Record<string, unknown>).observation = [];
    assert.equal(canAcceptQuest(state, 'q_v11_s31_five_civs_convergence'), false);
    // Case D: 3rd civ unlocked with exact 60 points -> allowed!
    civs.cultivation = { indexUnlocked: true, researchPoints: 60, discoveredNodeIds: [] };
    assert.equal(canAcceptQuest(state, 'q_v11_s31_five_civs_convergence'), true);

    // XI-S32: Ch5-08 NOT claimed yet -> rejected (even if completed without claimed or flag forged)
    state.quests['q_v11_ch5_08_source_coordinates'] = {
      questId: 'q_v11_ch5_08_source_coordinates',
      status: 'completed',
      progress: [1],
    };
    grantPlotFlag(state, 'flag_xi_e16_plateau_coords_manifested');
    assert.equal(canAcceptQuest(state, 'q_v11_s32_ash_alliance_outpost'), false);
    // Claimed without flag -> still rejected!
    state.lore.plotFlags = state.lore.plotFlags.filter((f) => f !== 'flag_xi_e16_plateau_coords_manifested');
    state.quests['q_v11_ch5_08_source_coordinates'].status = 'claimed';
    assert.equal(canAcceptQuest(state, 'q_v11_s32_ash_alliance_outpost'), false);
    // Both claimed AND flag_xi_e16_plateau_coords_manifested -> XI-S32 unlocks!
    grantPlotFlag(state, 'flag_xi_e16_plateau_coords_manifested');
    assert.equal(canAcceptQuest(state, 'q_v11_s32_ash_alliance_outpost'), true);

    // Execute full quest flow for S27..S32 (nodes -> clues -> offline no-auto-talk -> online talk -> claim)
    for (const sq of C3_SIDE_QUEST_SPECS) {
      assert.equal(acceptQuest(state, sq.questId), true, `Failed acceptQuest ${sq.questId}`);
      for (const nid of sq.nodes) {
        const res = investigateExplorationNode(state, nid);
        assert.equal(res.ok, true, `Failed node ${nid}: ${res.message}`);
      }
      assert.equal(state.lore.discoveredClues.includes(sq.clueId), true, `Missing clue ${sq.clueId}`);

      const talkIdx = state.quests[sq.questId].progress.length - 1;
      assert.equal(state.quests[sq.questId].progress[talkIdx], 0);
      calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
      assert.equal(state.quests[sq.questId].progress[talkIdx], 0);

      state.currentMapId = 'v11_above_sanctuary_anchor';
      assert.equal(interactNpcForQuest(state, sq.talkNpcId, sq.questId).ok, true);
      assert.equal(state.quests[sq.questId].status, 'completed');
      assert.equal(claimQuestReward(state, sq.questId).ok, true);
      assert.equal(state.lore.plotFlags.includes(sq.completionFlag), true);
      assert.equal(claimQuestReward(state, sq.questId).ok, false);
    }

    // Mod OFF rejects S31 civ gate cleanly
    const modOffState = createC3BaseState('Mod关闭测试');
    markCh1ToCh5StageClaimed(modOffState, 8);
    modOffState.aboveHeavens!.xiCivilizationProgress!.forging = { indexUnlocked: true, researchPoints: 80, discoveredNodeIds: [] };
    modOffState.aboveHeavens!.xiCivilizationProgress!.formation = { indexUnlocked: true, researchPoints: 80, discoveredNodeIds: [] };
    modOffState.aboveHeavens!.xiCivilizationProgress!.cultivation = { indexUnlocked: true, researchPoints: 80, discoveredNodeIds: [] };
    assert.equal(canAcceptQuest(modOffState, 'q_v11_s31_five_civs_convergence'), true);
    assert.equal(toggleModPack(modOffState, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(canAcceptQuest(modOffState, 'q_v11_s31_five_civs_convergence'), false);
  });

  it('3. Verifies 7 hidden events (H25..H28, H46..H48) trigger independently, honor gates/F3-B wordings, block repeats & offline bypass, and never fake exploration rounds', () => {
    // Independent check: H25 alone does not affect H26..H48; H28 does NOT depend on S30
    const indState = createC3BaseState('第五篇隐藏独立测试');
    markCh1ToCh5StageClaimed(indState, 7);
    assert.equal(investigateExplorationNode(indState, 'node_xi_h25_shen_yan_final_survey').ok, true);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h25_completed'), true);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h26_completed'), false);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h28_completed'), false);
    assert.equal(investigateExplorationNode(indState, 'node_xi_h28_scar_cult_last_deal').ok, true);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h28_completed'), true);

    // Offline settlement never auto-completes remaining hidden events & hidden events never increment M16 normal rounds
    calculateAndApplyOfflineProgress(indState, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h26_completed'), false);
    assert.equal(indState.aboveHeavens?.xiNormalExplorationRounds?.['xi_m16_source_echo_land'] ?? 0, 0);

    // Gate checks for H46 (40%), H47 (2 rounds), H48 (Ch5-08 claimed + coords flag)
    indState.exploration!.secretRealmProgress['xi_m16_source_echo_land'] = 39.99;
    assert.equal(investigateExplorationNode(indState, 'node_xi_h46_ancestor_refraction_08').ok, false);
    indState.exploration!.secretRealmProgress['xi_m16_source_echo_land'] = 40;
    assert.equal(investigateExplorationNode(indState, 'node_xi_h46_ancestor_refraction_08').ok, true);

    indState.aboveHeavens!.xiNormalExplorationRounds!['xi_m16_source_echo_land'] = 1;
    assert.equal(investigateExplorationNode(indState, 'node_xi_h47_ancestor_refraction_09').ok, false);
    indState.aboveHeavens!.xiNormalExplorationRounds!['xi_m16_source_echo_land'] = 2;
    assert.equal(investigateExplorationNode(indState, 'node_xi_h47_ancestor_refraction_09').ok, true);

    assert.equal(investigateExplorationNode(indState, 'node_xi_h48_ancestor_refraction_10').ok, false);
    markCh1ToCh5StageClaimed(indState, 8);
    assert.equal(investigateExplorationNode(indState, 'node_xi_h48_ancestor_refraction_10').ok, true);
    assert.equal(investigateExplorationNode(indState, 'node_xi_h46_ancestor_refraction_08').ok, false);

    // Sequential all-7 hidden sweep + F3-B canon boundaries
    const state = createC3BaseState('七隐藏全清者');
    markCh1ToCh5StageClaimed(state, 8);
    state.exploration!.secretRealmProgress['xi_m16_source_echo_land'] = 40;
    state.aboveHeavens!.xiNormalExplorationRounds!['xi_m16_source_echo_land'] = 2;

    for (const hid of C3_HIDDEN_SPECS) {
      assert.equal(investigateExplorationNode(state, hid.nodeId).ok, true);
      assert.equal(state.lore.plotFlags.includes(hid.flagId), true);
      assert.equal(state.lore.discoveredClues.includes(hid.clueId), true);
      assert.equal(investigateExplorationNode(state, hid.nodeId).ok, false);
    }

    // F3-B mandatory text boundaries on H25, H28, H46-H48
    const h25Clue = VOLUME11_HISTORICAL_CLUES.find((c) => c.id === 'clue_xi_h25_shen_yan_survey') as {
      historicalInference?: string;
      discoveryText?: string;
    };
    assert.equal(h25Clue.discoveryText?.includes('全部历史使命'), false);
    assert.ok(h25Clue.historicalInference?.includes('本阶段外围探路者的勘察任务'));

    const h28Clue = VOLUME11_HISTORICAL_CLUES.find((c) => c.id === 'clue_xi_h28_scar_last_deal') as {
      historicalInference?: string;
      discoveryText?: string;
    };
    assert.equal(h28Clue.discoveryText?.includes('从未接触过诡异源头'), false);
    assert.ok(h28Clue.historicalInference?.includes('无法证明蚀痕会掌握'));

    for (const id of [
      'clue_xi_h46_ancestor_refraction_08',
      'clue_xi_h47_ancestor_refraction_09',
      'clue_xi_h48_ancestor_refraction_10',
    ]) {
      const c = VOLUME11_HISTORICAL_CLUES.find((x) => x.id === id) as {
        directRecord?: string;
        indirectEvidence?: string;
        historicalInference?: string;
        unknownInfo?: string;
        discoveryText?: string;
      };
      assert.ok(c.directRecord && c.indirectEvidence && c.historicalInference && c.unknownInfo);
      assert.ok(c.directRecord.includes('外围异常折射记录'));
      assert.equal(c.discoveryText?.includes('祭道'), false);
      assert.ok(c.unknownInfo.includes('不出现本体'));
    }
  });

  it('4. Guarantees DV35 & DV36 single grant across repeats, pre-owned buckets, backfill, 6-slot isolation, WDCS1, and Mod OFF/ON', () => {
    installMockStorage();
    const state = createC3BaseState('终章神器收集者');
    markCh1ToCh5StageClaimed(state, 8);
    assert.equal(investigateExplorationNode(state, 'node_xi_h25_shen_yan_final_survey').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_h26_ning_wei_master_archive').ok, true);

    for (const rid of C3_RELIC_IDS) {
      assert.equal(getItemCount(state, rid), 1);
      assert.ok(state.aboveHeavens?.xiEraRelics?.[rid]);
      assert.equal(state.codex.items.includes(rid), true);
      assert.equal(grantUniqueV11EraRelic(state, rid, 'replay_test', 9_999_999).granted, false);
      assert.equal(getItemCount(state, rid), 1);
    }

    // Duplicate prevention across bag / codex / modCodexItems
    const dupState = createC3BaseState('三路防重测试者');
    markCh1ToCh5StageClaimed(dupState, 8);
    addItemToInventory(dupState, 'relic_xi_dv35_ash_alliance_master_map', 1);
    assert.equal(
      grantUniqueV11EraRelic(dupState, 'relic_xi_dv35_ash_alliance_master_map', 'dup_bag', 1000).granted,
      false
    );
    assert.equal(getItemCount(dupState, 'relic_xi_dv35_ash_alliance_master_map'), 1);

    dupState.codex.items.push('relic_xi_dv36_above_periphery_archive');
    assert.equal(
      grantUniqueV11EraRelic(dupState, 'relic_xi_dv36_above_periphery_archive', 'dup_codex', 1000).granted,
      false
    );
    assert.equal(getItemCount(dupState, 'relic_xi_dv36_above_periphery_archive'), 0);

    if (dupState.modSaves?.perfect_zhetian) {
      const modBucketState = createC3BaseState('Mod图鉴桶防重');
      markCh1ToCh5StageClaimed(modBucketState, 8);
      modBucketState.modSaves!.perfect_zhetian!.modCodexItems = [
        ...(modBucketState.modSaves!.perfect_zhetian!.modCodexItems ?? []),
        'relic_xi_dv35_ash_alliance_master_map',
      ];
      assert.equal(
        grantUniqueV11EraRelic(modBucketState, 'relic_xi_dv35_ash_alliance_master_map', 'dup_modbucket', 1000).granted,
        false
      );
      assert.equal(getItemCount(modBucketState, 'relic_xi_dv35_ash_alliance_master_map'), 0);
    }

    // Backfill idempotency & 6-slot isolation + WDCS1 roundtrip + Mod OFF/ON
    assert.equal(trySaveGameToSlot('slot_1', state, { now: 1_773_100_000_000 }).ok, true);
    const slot2 = createInitialGameState('二号槽旅人', { now: 1_773_100_000_000 });
    assert.equal(trySaveGameToSlot('slot_2', slot2, { now: 1_773_100_000_000 }).ok, true);
    const l1 = loadSaveSlot('slot_1', 1_773_100_010_000);
    const l2 = loadSaveSlot('slot_2', 1_773_100_010_000);
    assert.equal(l1.ok && l2.ok, true);
    if (l1.ok && l2.ok) {
      assert.equal(l1.state.aboveHeavens?.xiEraRelics?.relic_xi_dv35_ash_alliance_master_map?.code, 'XI-DV35');
      assert.equal(l1.state.aboveHeavens?.xiEraRelics?.relic_xi_dv36_above_periphery_archive?.code, 'XI-DV36');
      assert.equal(Object.keys(l2.state.aboveHeavens?.xiEraRelics ?? {}).length, 0);
      assert.equal(
        grantUniqueV11EraRelic(l1.state, 'relic_xi_dv35_ash_alliance_master_map', 'after_load', 1_773_100_020_000)
          .granted,
        false
      );
      backfillV11CollectionsFromLegacyData(
        l1.state.aboveHeavens!,
        l1.state.codex.items,
        l1.state.exploration!.completedNodes,
        l1.state.lore.plotFlags,
        1_773_100_030_000
      );
      assert.equal(getItemCount(l1.state, 'relic_xi_dv35_ash_alliance_master_map'), 1);
    }

    assert.equal(toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(getXiEraRelicCollectionSummary(state).totalOwned, 0);
    const restored: GameState = state;
    assert.equal(toggleModPack(restored, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(restored.aboveHeavens?.xiEraRelics?.relic_xi_dv36_above_periphery_archive?.code, 'XI-DV36');

    const token = exportEncryptedSave(restored, Date.now());
    const wdcs = importEncryptedSave(token, Date.now());
    assert.equal(wdcs.ok, true);
    if (wdcs.ok) {
      assert.equal(wdcs.state.aboveHeavens?.xiEraRelics?.relic_xi_dv35_ash_alliance_master_map?.code, 'XI-DV35');
      assert.equal(wdcs.state.seaOfRealms?.aboveHeavensSealed, true);
      assert.equal(wdcs.state.ultimateAncientLand?.aboveHeavensSealed, true);
    }
    const rawCopy = parseSaveJson(JSON.stringify(restored), Date.now())!;
    migrateGameStateModSchema(rawCopy);
    assert.equal(rawCopy.modConfig?.installedMods?.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);
  });

  it('5. Protects mainline independence, 4 endgame prerequisites invariance, plateau/M17 seals & canon boundaries', () => {
    assert.equal(REALMS.length, 30);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);

    // Full DAG check across all 128 QUESTS
    const qMap = new Map(QUESTS.map((q) => [q.id, q]));
    const color = new Map<string, 0 | 1 | 2>();
    const visit = (qid: string): void => {
      const c = color.get(qid) ?? 0;
      if (c === 1) throw new Error(`Cycle at ${qid}`);
      if (c === 2) return;
      color.set(qid, 1);
      const q = qMap.get(qid);
      if (q) {
        for (const p of q.prereqQuestIds ?? (q.prereqQuestId ? [q.prereqQuestId] : [])) {
          visit(p);
        }
      }
      color.set(qid, 2);
    };
    for (const q of QUESTS) visit(q.id);

    // Skipping ALL C3 quests, hidden events, and DV35/DV36 still completes all 35 mainline quests & 4 endgame prereqs cleanly
    const c3Flags = new Set<string>([
      ...C3_SIDE_QUEST_SPECS.map((s) => s.completionFlag),
      ...C3_HIDDEN_SPECS.map((h) => h.flagId),
    ]);
    const mainQuests = VOLUME11_QUESTS.filter((q) => q.type === 'main');
    assert.equal(mainQuests.length, 35);
    for (const mq of mainQuests) {
      for (const fl of mq.requiredPlotFlags ?? []) {
        assert.equal(c3Flags.has(fl), false, `Main quest ${mq.id} cannot depend on C3 flag ${fl}`);
      }
      for (const pid of mq.prereqQuestIds ?? []) {
        assert.equal(
          C3_SIDE_QUEST_SPECS.some((s) => s.questId === pid),
          false,
          `Main quest ${mq.id} cannot depend on C3 quest ${pid}`
        );
      }
    }

    const endState = createC3BaseState('终局主线封印验证');
    markCh1ToCh5StageClaimed(endState, 8);
    // All 4 endgame prerequisite flags satisfied without touching C3 or DV35/36
    assert.ok(endState.aboveHeavens?.xiEndgamePrerequisites);
    assert.deepEqual(Object.keys(endState.aboveHeavens.xiEndgamePrerequisites).sort(), [
      'ancientObservationSystemRestored',
      'crossRegionAnomalyComparison',
      'historyTotalReview',
      'sourceInvestigationConclusion',
    ]);
    for (const reqFlag of [
      'flag_xi_prep_history_audit',
      'flag_xi_prep_anomaly_matrix',
      'flag_xi_prep_facility_restored',
      'flag_xi_prep_source_conclusion',
    ]) {
      assert.equal(endState.lore.plotFlags.includes(reqFlag), true, `Missing endgame prereq flag ${reqFlag}`);
    }
    assert.equal(endState.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(endState.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(endState.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
    assert.equal(
      endState.unlockedMaps.some((mid) => mid.includes('m17') || mid.includes('plateau')),
      false
    );

    // Failed secretRealmEncounter (on locked map or Mod OFF) & one-shot nodes must never increment normal rounds
    assert.equal(investigateExplorationNode(endState, 'node_xi_s27_aux_mirror_tower_1').ok, true);
    assert.equal(endState.aboveHeavens?.xiNormalExplorationRounds?.['xi_m16_source_echo_land'] ?? 0, 0);
    endState.unlockedMaps = endState.unlockedMaps.filter((m) => m !== 'xi_m16_source_echo_land');
    assert.equal(
      triggerSecretRealmEncounter(endState, 'xi_m16_source_echo_land', () => 0.5, 1_773_200_000_000).ok,
      false
    );
    assert.equal(endState.aboveHeavens?.xiNormalExplorationRounds?.['xi_m16_source_echo_land'] ?? 0, 0);
  });
});
