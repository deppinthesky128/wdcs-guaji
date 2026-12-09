import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProgressionViews } from '../components/ProgressionViews';
import {
  XI_CH5_PROJECTION_NUMERICAL_ANCHOR,
  XI_CROSS_MAP_CHAINS,
  XI_ERA_RELICS_META,
  VOLUME11_COLLECTION_ACHIEVEMENTS,
} from './data/aboveHeavensSystemsData';
import {
  VOLUME11_FORMAL_MAP_IDS,
  VOLUME11_HISTORICAL_CLUES,
  VOLUME11_ITEMS,
  VOLUME11_NODES,
  VOLUME11_QUESTS,
} from './data/aboveHeavensWorldData';
import { VOLUME12_NODES, VOLUME12_QUESTS } from './data/volume12WorldData';
import { EXPLORATION_NODE_MAP, EXPLORATION_NODES } from './data/explorationData';
import { MAPS } from './data/maps';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import {
  enterAboveHeavens,
  getXiEraRelicCollectionSummary,
} from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  claimRepeatablePatrol,
  investigateExplorationNode,
  startRepeatablePatrol,
  triggerSecretRealmEncounter,
} from './systems/explorationSystem';
import { getItemCount } from './systems/inventorySystem';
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
import { ensureSeaOfRealmsState } from './systems/darkErosionSystem';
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

const P2F2_SIDE_QUEST_IDS = [
  'q_v11_s14_broken_frontline_chronicle',
  'q_v11_s15_black_mist_boundary_watch',
  'q_v11_s16_bone_plain_relic_sorting',
  'q_v11_s17_sea_triad_old_footsteps',
  'q_v11_s18_dark_war_misattribution',
  'q_v11_s19_silence_valley_echo_probe',
  'q_v11_s20_scar_cult_war_loot_cleanup',
  'q_v11_s21_beyond_ruins_survey',
  'q_v11_s22_ferry_beacon_restart',
  'q_v11_s23_lost_observer_notes',
  'q_v11_s24_pollen_remnant_outside_plateau',
  'q_v11_s25_ferry_sealed_manifest',
  'q_v11_s26_cross_boundary_echo_tuning',
] as const;

const P2F2_HIDDEN_NODE_IDS = [
  'node_xi_h11_butcher_trace',
  'node_xi_h12_chicken_keeper_trace',
  'node_xi_h13_medicine_seller_trace',
  'node_xi_h14_willow_branch_remnant',
  'node_xi_h15_small_pagoda_remnant',
  'node_xi_h16_mieshi_archive',
  'node_xi_h17_cangdi_archive',
  'node_xi_h18_hongdi_archive',
  'node_xi_h19_yudi_archive',
  'node_xi_h20_corpse_emperor_hub',
  'node_xi_h21_yefan_obs_origin',
  'node_xi_h22_ruthless_obs_record',
  'node_xi_h23_wushi_obs_trace',
  'node_xi_h24_pollen_empress_outside',
  'node_xi_h29_weird_emperor_seat_01',
  'node_xi_h30_weird_emperor_seat_02',
  'node_xi_h31_weird_emperor_seat_03',
  'node_xi_h32_weird_emperor_seat_04',
  'node_xi_h33_weird_emperor_seat_05',
  'node_xi_h34_weird_emperor_seat_06',
  'node_xi_h35_weird_emperor_seat_07',
  'node_xi_h36_weird_emperor_seat_08',
  'node_xi_h37_weird_emperor_seat_09',
  'node_xi_h38_weird_emperor_seat_10',
  'node_xi_h39_weird_ancestor_seat_01',
  'node_xi_h40_weird_ancestor_seat_02',
  'node_xi_h41_weird_ancestor_seat_03',
  'node_xi_h42_weird_ancestor_seat_04',
  'node_xi_h43_weird_ancestor_seat_05',
  'node_xi_h44_weird_ancestor_seat_06',
  'node_xi_h45_weird_ancestor_seat_07',
] as const;

function createF2BaseState(name = '三四篇支线行者'): GameState {
  const state = createInitialGameState(name, { now: 1_771_000_000_000 });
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
  assert.equal(enterAboveHeavens(state, 1_771_000_001_000).ok, true);
  // Unlock formal maps M01..M15 via state setup for targeted F2 verification
  for (const mid of VOLUME11_FORMAL_MAP_IDS) {
    if (mid !== 'xi_m16_source_echo_land' && !state.unlockedMaps.includes(mid)) {
      state.unlockedMaps.push(mid);
    }
  }
  return state;
}

function markCh3Ch4MainClaimed(state: GameState): void {
  for (const q of VOLUME11_QUESTS.filter(
    (x) => x.type === 'main' && x.chapter !== undefined && x.chapter >= 1 && x.chapter <= 4
  )) {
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

describe('Stage XI-17-P2-F2: Ch3/Ch4 13 Side Quests, 31 Hidden Events, DV31-DV34 & Exploration Gates', () => {
  it('1. Registers exact 13 side quests (XI-S14..S26), enforces claimed-only prereqs, explicit online talk, zero offline auto-talk & clue/node safety', () => {
    assert.equal(QUESTS.filter((q) => !q.id.startsWith('q_v12_')).length, 128);
    assert.equal(QUESTS.length, 128 + VOLUME12_QUESTS.length);
    assert.equal(EXPLORATION_NODES.filter((n) => !n.id.startsWith('node_v12_')).length, 607);
    assert.equal(EXPLORATION_NODES.length, 607 + VOLUME12_NODES.length);
    assert.equal(VOLUME11_QUESTS.filter((q) => q.type === 'side').length, 32);
    assert.equal(P2F2_SIDE_QUEST_IDS.length, 13);

    for (const qid of P2F2_SIDE_QUEST_IDS) {
      const q = QUESTS.find((item) => item.id === qid);
      assert.ok(q, `Missing side quest ${qid}`);
      assert.equal(q.type, 'side');
      assert.equal(q.modId, 'perfect_zhetian');
    }

    // Prereq strict `claimed` check (completed MUST NOT unlock XI-S14)
    const state = createF2BaseState('前置校验者');
    state.quests['q_v11_ch3_02_war_records'] = {
      questId: 'q_v11_ch3_02_war_records',
      status: 'completed',
      progress: [1, 1],
    };
    assert.equal(canAcceptQuest(state, 'q_v11_s14_broken_frontline_chronicle'), false);
    assert.equal(acceptQuest(state, 'q_v11_s14_broken_frontline_chronicle'), false);

    // Promote Ch3-02 to claimed -> XI-S14 unlocks cleanly
    state.quests['q_v11_ch3_02_war_records'].status = 'claimed';
    assert.equal(canAcceptQuest(state, 'q_v11_s14_broken_frontline_chronicle'), true);
    assert.equal(acceptQuest(state, 'q_v11_s14_broken_frontline_chronicle'), true);

    // Complete explore nodes on XI-S14
    assert.equal(investigateExplorationNode(state, 'node_xi_s14_frontline_stone_a').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_s14_frontline_stone_b').ok, true);
    assert.equal(state.lore.discoveredClues.includes('clue_xi_s14_prewar_frontline'), true);
    // Offline settlement MUST NOT auto-complete explicit NPC talk objective
    state.quests['q_v11_s14_broken_frontline_chronicle'].progress[2] = 0;
    state.quests['q_v11_s14_broken_frontline_chronicle'].status = 'active';
    calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(state.quests['q_v11_s14_broken_frontline_chronicle'].progress[2], 0);
    assert.equal(state.quests['q_v11_s14_broken_frontline_chronicle'].status, 'active');
    assert.equal(state.lore.discoveredClues.includes('clue_xi_s14_prewar_frontline'), true);
    assert.equal(state.exploration?.completedNodes.includes('node_xi_s14_frontline_stone_a'), true);

    // Explicit online NPC talk completes & allows claim
    state.currentMapId = 'v11_above_sanctuary_anchor';
    const talkRes = interactNpcForQuest(state, 'npc_v11_ning_wei', 'q_v11_s14_broken_frontline_chronicle');
    assert.equal(talkRes.ok, true);
    assert.equal(state.quests['q_v11_s14_broken_frontline_chronicle'].status, 'completed');
    assert.equal(claimQuestReward(state, 'q_v11_s14_broken_frontline_chronicle').ok, true);
    assert.equal(state.lore.plotFlags.includes('flag_xi_s14_completed'), true);
  });

  it('2. Enforces XI-S22 (M15 >= 15%) and XI-S23 (M14 >= 3 valid exploration rounds) at both quest acceptance and node guards, rejecting fake rounds', () => {
    const state = createF2BaseState('门槛实测者');
    markCh3Ch4MainClaimed(state);
    state.currentMapId = 'xi_m15_endless_ferry';

    // XI-S22 boundary: 0%, 14.99% blocked; 15% allowed
    state.exploration!.secretRealmProgress['xi_m15_endless_ferry'] = 14.99;
    assert.equal(canAcceptQuest(state, 'q_v11_s22_ferry_beacon_restart'), false);
    assert.equal(acceptQuest(state, 'q_v11_s22_ferry_beacon_restart'), false);
    // Node guard blocks even if forced bypassPrereqs quest acceptance occurred
    assert.equal(investigateExplorationNode(state, 'node_xi_s22_broken_bridge_beacon').ok, false);

    // UI lockHint reflects 15% requirement cleanly
    const htmlLocked = renderToStaticMarkup(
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
    assert.ok(htmlLocked.includes('15%'));

    // Promote to exact 15% -> XI-S22 & nodes unlock; completing S22 unlocks S26 prerequisite
    state.exploration!.secretRealmProgress['xi_m15_endless_ferry'] = 15;
    assert.equal(canAcceptQuest(state, 'q_v11_s22_ferry_beacon_restart'), true);
    assert.equal(acceptQuest(state, 'q_v11_s22_ferry_beacon_restart'), true);
    assert.equal(investigateExplorationNode(state, 'node_xi_s22_broken_bridge_beacon').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_s22_crystal_wedges').ok, true);
    state.currentMapId = 'v11_above_sanctuary_anchor';
    assert.equal(interactNpcForQuest(state, 'npc_v11_gongshu_shuo', 'q_v11_s22_ferry_beacon_restart').ok, true);
    // Before S22 is claimed, XI-S26 MUST still be blocked
    assert.equal(canAcceptQuest(state, 'q_v11_s26_cross_boundary_echo_tuning'), false);
    assert.equal(claimQuestReward(state, 'q_v11_s22_ferry_beacon_restart').ok, true);
    assert.equal(canAcceptQuest(state, 'q_v11_s26_cross_boundary_echo_tuning'), true);

    // XI-S23: Verify non-round activities NEVER increment xiNormalExplorationRounds['xi_m14_beyond_shore_wilds']
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'] ?? 0, 0);
    // 2a. Completing non-repeatable single node & hidden event node on M14 -> stays 0
    assert.equal(investigateExplorationNode(state, 'node_xi_s21_obs_base_1').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_h21_yefan_obs_origin').ok, true);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'] ?? 0, 0);
    // 2b. Offline simulation -> stays 0
    calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: () => 0.5 });
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'] ?? 0, 0);
    // 2c. Starting M14 patrol without kills / repeated clicking -> stays 0
    assert.equal(startRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', 1000).ok, true);
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', 1100).ok, false);
    assert.equal(investigateExplorationNode(state, 'node_xi_m14_repeat_beyond_patrol', 1200).ok, false);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'] ?? 0, 0);
    // 2d. Other map patrol (M15) -> does NOT increment M14 rounds!
    assert.equal(startRepeatablePatrol(state, 'node_xi_m15_repeat_ferry_patrol', 1000).ok, true);
    state.codex.monsters['v11_mob_corridor_stalker'] =
      (state.codex.monsters['v11_mob_corridor_stalker'] ?? 0) + 10;
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m15_repeat_ferry_patrol', 2000).ok, true);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'] ?? 0, 0);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m15_endless_ferry'], 1);

    // 2e. Complete M14 round 1 -> rounds = 1 (still blocked for XI-S23 & nodes)
    state.codex.monsters['v11_mob_corridor_stalker'] =
      (state.codex.monsters['v11_mob_corridor_stalker'] ?? 0) + 10;
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', 3000).ok, true);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'], 1);
    // Immediate double-claim on cooldown fails and does NOT double-count
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', 3500).ok, false);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'], 1);
    assert.equal(canAcceptQuest(state, 'q_v11_s23_lost_observer_notes'), false);
    assert.equal(investigateExplorationNode(state, 'node_xi_s23_observer_scroll_1').ok, false);

    // Round 2 (after cooldown) -> rounds = 2 (still blocked)
    const t2 = 3000 + 3600 * 1000;
    assert.equal(startRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', t2).ok, true);
    state.codex.monsters['v11_mob_corridor_stalker'] += 10;
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', t2 + 1000).ok, true);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'], 2);
    assert.equal(canAcceptQuest(state, 'q_v11_s23_lost_observer_notes'), false);

    // Round 3 -> rounds = 3 (XI-S23 unlocks & nodes pass)
    const t3 = t2 + 3600 * 1000;
    assert.equal(startRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', t3).ok, true);
    state.codex.monsters['v11_mob_corridor_stalker'] += 10;
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', t3 + 1000).ok, true);
    assert.equal(state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'], 3);
    assert.equal(canAcceptQuest(state, 'q_v11_s23_lost_observer_notes'), true);
    assert.equal(acceptQuest(state, 'q_v11_s23_lost_observer_notes'), true);
    assert.equal(investigateExplorationNode(state, 'node_xi_s23_observer_scroll_1').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_s23_observer_scroll_2').ok, true);
    assert.equal(state.lore.discoveredClues.includes('clue_xi_s23_lost_observer_notes'), true);

    // Secret realm encounter also rejects Mod OFF cleanly
    assert.equal(toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(triggerSecretRealmEncounter(state, 'xi_m14_beyond_shore_wilds', () => 0.1, t3 + 7200_000).ok, false);
    assert.equal(canAcceptQuest(state, 'q_v11_s22_ferry_beacon_restart'), false);
    assert.equal(canAcceptQuest(state, 'q_v11_s23_lost_observer_notes'), false);
  });

  it('3. Verifies all 31 hidden events are independent, grant DV31-DV34 uniquely with sellPrice 0, keep H39-H45 boundary clean, and keep reserved F1/F3 items locked', () => {
    assert.equal(P2F2_HIDDEN_NODE_IDS.length, 31);
    const dv34Meta = XI_ERA_RELICS_META.find((r) => r.code === 'XI-DV34');
    assert.equal(dv34Meta?.activeInBatch, 'P2-F2');

    // Independence check: trigger XI-H11 Butcher ONLY -> neither Chicken Keeper nor Fake Medicine Seller nor others auto-complete
    const indState = createF2BaseState('独立隐藏检验者');
    markCh3Ch4MainClaimed(indState);
    assert.equal(investigateExplorationNode(indState, 'node_xi_h11_butcher_trace').ok, true);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h11_completed'), true);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h12_completed'), false);
    assert.equal(indState.lore.plotFlags.includes('flag_xi_h13_completed'), false);

    // Complete all 31 hidden events sequentially and verify unique flags + DV31-DV34
    const state = createF2BaseState('三十一隐藏全览者');
    markCh3Ch4MainClaimed(state);
    const hiddenFlags = new Set<string>();
    for (const hidNodeId of P2F2_HIDDEN_NODE_IDS) {
      const node = EXPLORATION_NODE_MAP[hidNodeId];
      assert.ok(node && node.category === 'hidden', `Missing hidden node ${hidNodeId}`);
      const res = investigateExplorationNode(state, hidNodeId);
      assert.equal(res.ok, true, `Hidden node ${hidNodeId} failed: ${res.message}`);
      for (const fl of node.rewards.plotFlags ?? []) {
        assert.equal(hiddenFlags.has(fl), false, `Duplicate hidden flag ${fl}`);
        hiddenFlags.add(fl);
        assert.equal(state.lore.plotFlags.includes(fl), true);
      }
      // Re-trigger refuses duplicate rewards/relics
      assert.equal(investigateExplorationNode(state, hidNodeId).ok, false);
    }
    assert.equal(hiddenFlags.size, 31);

    // Verify H39-H45 canonical wording & zero prohibited realm/tier/coordinate leaks
    for (let seat = 39; seat <= 45; seat += 1) {
      const node = VOLUME11_NODES.find((n) => n.id.startsWith(`node_xi_h${seat}_`));
      const clue = VOLUME11_HISTORICAL_CLUES.find((c) => c.id.startsWith(`clue_xi_h${seat}_`));
      assert.ok(node && clue, `Missing H${seat} node or clue`);
      const combinedText = `${node.title} ${node.summary} ${clue.title} ${clue.discoveryText}`;
      assert.ok(combinedText.includes('外围'), `H${seat} must preserve 外围 framing`);
      assert.ok(combinedText.includes('档案编号'), `H${seat} must preserve 档案编号 disclaimer`);
      assert.equal(combinedText.includes('祭道'), false, `H${seat} must not assert realm tier`);
      assert.equal(combinedText.includes('生出高原坐标'), false);
    }

    // Verify all 4 F2 unique relics (DV31..DV34) granted exactly once, sellPrice === 0, archived in xiEraRelics
    const f2RelicIds = [
      'relic_xi_dv31_willow_branch_shadow',
      'relic_xi_dv32_small_pagoda_echo',
      'relic_xi_dv33_dark_history_mirror',
      'relic_xi_dv34_pollen_era_chronicle',
    ];
    for (const rid of f2RelicIds) {
      assert.equal(VOLUME11_ITEMS[rid]?.sellPrice, 0);
      assert.equal(getItemCount(state, rid), 1);
      assert.ok(state.aboveHeavens?.xiEraRelics?.[rid], `Relic ${rid} missing from xiEraRelics`);
      assert.equal(state.codex.items.includes(rid), true);
    }

    // Verify F3 hidden relics (DV25..DV30, DV35..DV36) bind 1:1 without encroaching on F2's H14/H15/H20/H24
    const f3HiddenRelicBindings: Record<string, string> = {
      relic_xi_dv25_emperor_footprint_rubbing: 'node_xi_h01_diluo_footprint',
      relic_xi_dv26_skull_zone_obs_plate: 'node_xi_h05_skull_zone_remnant',
      relic_xi_dv27_sea_wanderer_beacon: 'node_xi_h06_hunyuan_sea_log',
      relic_xi_dv28_kunpeng_nest_stone: 'node_xi_h07_kunpengzi_old_nest',
      relic_xi_dv29_amnesiac_fragment: 'node_xi_h08_bird_elder_memory',
      relic_xi_dv30_immortal_gold_disk: 'node_xi_h09_immortal_gold_origin',
      relic_xi_dv35_ash_alliance_master_map: 'node_xi_h25_shen_yan_final_survey',
      relic_xi_dv36_above_periphery_archive: 'node_xi_h26_ning_wei_master_archive',
    };
    assert.equal(Object.keys(f3HiddenRelicBindings).length, 8);
    for (const [relicId, expectedNodeId] of Object.entries(f3HiddenRelicBindings)) {
      const dropNodes = VOLUME11_NODES.filter((n) =>
        (n.rewards.items ?? []).some((it) => it.itemId === relicId)
      );
      assert.equal(dropNodes.length, 1, `Relic ${relicId} must have exactly 1 drop node`);
      assert.equal(dropNodes[0].id, expectedNodeId);
    }
    // F2 13 side quests cleanly coexist within all 32 V11 side quests (XI-S01..S32)
    assert.equal(VOLUME11_QUESTS.filter((q) => q.type === 'side').length, 32);
    assert.equal(VOLUME11_NODES.filter((n) => /^node_xi_h\d+/.test(n.id)).length, 48);
  });

  it('4. Reuses F1 chains & achievements without duplicate grants, maintains 6-slot/Mod OFF-ON/WDCS1/conservative legacy backfill & Schema v9, and preserves canon invariants', () => {
    installMockStorage();
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(REALMS.length, 30);
    assert.equal(XI_CROSS_MAP_CHAINS.length, 8);
    assert.equal(VOLUME11_COLLECTION_ACHIEVEMENTS.length, 6);

    const state = createF2BaseState('档案隔离行者');
    markCh3Ch4MainClaimed(state);
    // Complete M14 3 rounds and accept+complete S14..S26 + H14/H15/H20/H24
    state.exploration!.secretRealmProgress['xi_m15_endless_ferry'] = 20;
    state.codex.monsters['v11_mob_corridor_stalker'] = 500;
    for (let i = 0; i < 3; i += 1) {
      const t = 10_000 + i * 3600_000;
      assert.equal(startRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', t).ok, true);
      state.codex.monsters['v11_mob_corridor_stalker'] += 10;
      assert.equal(claimRepeatablePatrol(state, 'node_xi_m14_repeat_beyond_patrol', t + 5000).ok, true);
    }

    for (const qid of P2F2_SIDE_QUEST_IDS) {
      assert.equal(acceptQuest(state, qid), true, `Failed acceptQuest ${qid}`);
      const qDef = QUESTS.find((x) => x.id === qid)!;
      for (const obj of qDef.objectives) {
        if (obj.type === 'explore') {
          assert.equal(investigateExplorationNode(state, obj.targetId).ok, true);
        } else if (obj.type === 'talk') {
          state.currentMapId = 'v11_above_sanctuary_anchor';
          assert.equal(interactNpcForQuest(state, obj.targetId, qid).ok, true);
        }
      }
      assert.equal(claimQuestReward(state, qid).ok, true);
    }
    assert.equal(investigateExplorationNode(state, 'node_xi_h14_willow_branch_remnant').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_h15_small_pagoda_remnant').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_h20_corpse_emperor_hub').ok, true);
    assert.equal(investigateExplorationNode(state, 'node_xi_h24_pollen_empress_outside').ok, true);

    // Completing all 13 F2 side quests + F2 hidden events MUST NOT falsely unlock/grant X04..X07 rewards
    assert.equal(getItemCount(state, 'relic_xi_dv20_war_era_calibrator'), 0);
    assert.equal(getItemCount(state, 'relic_xi_dv21_anomaly_compare_disk'), 0);
    assert.equal(getItemCount(state, 'relic_xi_dv22_obs_restoration_rule'), 0);
    assert.equal(getItemCount(state, 'relic_xi_dv23_three_emperors_obs_box'), 0);

    // 6-slot isolation: save to slot_1, load slot_2 fresh
    assert.equal(trySaveGameToSlot('slot_1', state, { now: 1_771_100_000_000 }).ok, true);
    const slot2Fresh = createInitialGameState('第二槽路人', { now: 1_771_100_000_000 });
    assert.equal(trySaveGameToSlot('slot_2', slot2Fresh, { now: 1_771_100_000_000 }).ok, true);
    const loaded1 = loadSaveSlot('slot_1', 1_771_100_010_000);
    const loaded2 = loadSaveSlot('slot_2', 1_771_100_010_000);
    assert.equal(loaded1.ok && loaded2.ok, true);
    if (loaded1.ok && loaded2.ok) {
      assert.equal(loaded1.state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'], 3);
      assert.equal(loaded2.state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'] ?? 0, 0);
      assert.equal(Object.keys(loaded2.state.aboveHeavens?.xiEraRelics ?? {}).length, 0);
    }

    // Mod OFF strips F2 quests, xiNormalExplorationRounds, clues cleanly; Mod ON restores losslessly
    assert.equal(toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    assert.equal(state.aboveHeavens, undefined);
    assert.equal(state.quests['q_v11_s23_lost_observer_notes'], undefined);
    assert.equal(getXiEraRelicCollectionSummary(state).totalOwned, 0);

    const restoredState: GameState = state;
    assert.equal(toggleModPack(restoredState, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(restoredState.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'], 3);
    assert.ok(restoredState.quests['q_v11_s23_lost_observer_notes']?.status === 'claimed');
    assert.equal(restoredState.aboveHeavens?.xiEraRelics?.relic_xi_dv34_pollen_era_chronicle?.code, 'XI-DV34');

    // WDCS1 round-trip
    const token = exportEncryptedSave(restoredState, Date.now());
    const parsedWdcs = importEncryptedSave(token, Date.now());
    assert.equal(parsedWdcs.ok, true);
    if (parsedWdcs.ok) {
      assert.equal(parsedWdcs.state.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'], 3);
      assert.ok(parsedWdcs.state.aboveHeavens?.xiEraRelics?.relic_xi_dv31_willow_branch_shadow);
      assert.equal(parsedWdcs.state.seaOfRealms?.aboveHeavensSealed, true);
      assert.equal(parsedWdcs.state.ultimateAncientLand?.aboveHeavensSealed, true);
    }

    // Conservative & idempotent legacy backfill check: single M14 nodes completed MUST NOT fabricate 3 rounds!
    const legacy = createF2BaseState('保守回填测试');
    legacy.exploration!.completedNodes.push(
      'node_xi_m14_landing_survey',
      'node_xi_m14_multiera_ruins',
      'node_xi_m14_triple_obs_site',
      'node_xi_m14_three_emperors_fragments'
    );
    delete legacy.aboveHeavens!.xiNormalExplorationRounds;
    const rawCopy = parseSaveJson(JSON.stringify(legacy), Date.now())!;
    migrateGameStateModSchema(rawCopy);
    // Conservative policy: 0 fabricated rounds when only single nodes completed
    assert.equal(rawCopy.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'] ?? 0, 0);
    // If legacy save DOES have verifiable secretRealmEncounters = 2 or repeatable patrol cleared once, backfill is conservative & idempotent
    rawCopy.exploration!.secretRealmEncounters['xi_m14_beyond_shore_wilds'] = 2;
    delete rawCopy.aboveHeavens!.xiNormalExplorationRounds;
    backfillV11CollectionsFromLegacyData(
      rawCopy.aboveHeavens!,
      rawCopy.codex.items,
      rawCopy.exploration!.completedNodes,
      rawCopy.lore.plotFlags,
      1000,
      rawCopy.exploration!.secretRealmEncounters,
      rawCopy.exploration!.repeatableCooldowns
    );
    assert.equal(rawCopy.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'], 2);
    // Running again does not change 2 -> 4 (strictly idempotent)
    backfillV11CollectionsFromLegacyData(
      rawCopy.aboveHeavens!,
      rawCopy.codex.items,
      rawCopy.exploration!.completedNodes,
      rawCopy.lore.plotFlags,
      2000,
      rawCopy.exploration!.secretRealmEncounters,
      rawCopy.exploration!.repeatableCooldowns
    );
    assert.equal(rawCopy.aboveHeavens?.xiNormalExplorationRounds?.['xi_m14_beyond_shore_wilds'], 2);

    // Canon invariants strictly untouched
    assert.equal(MAPS['xi_m17_ultimate_forbidden_periphery']?.restrictedReference, true);
    assert.equal(MAPS['xi_m18_weird_plateau_endgame'], undefined);
    assert.equal(restoredState.aboveHeavens?.canonUltimateTrueBodiesUntouched, true);
    assert.equal(restoredState.seaOfRealms?.aboveHeavensSealed, true);
    assert.equal(restoredState.ultimateAncientLand?.aboveHeavensSealed, true);
    assert.equal(restoredState.ultimateAncientLand?.ultimateCoreDeepSealed, true);
    assert.equal(restoredState.ultimateAncientLand?.playerReplacesShiHaoFinalBattle, false);
    assert.equal(XI_CH5_PROJECTION_NUMERICAL_ANCHOR.critDmgReduction, 0.985);
    assert.equal(XI_CH5_PROJECTION_NUMERICAL_ANCHOR.v11HardMaxHitPct, 0.035);
  });
});
