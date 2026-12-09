import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProgressionViews } from '../components/ProgressionViews';
import {
  XI_CH5_PROJECTION_NUMERICAL_ANCHOR,
  XI_CROSS_MAP_CHAINS,
  XI_ERA_RELICS_META,
  XI_ERA_RELIC_BY_ITEM_ID,
  XI_SPECIAL_EXPLORATIONS,
  VOLUME11_COLLECTION_ACHIEVEMENTS,
} from './data/aboveHeavensSystemsData';
import {
  VOLUME11_FORMAL_MAP_IDS,
  VOLUME11_ITEMS,
  VOLUME11_MAPS,
  VOLUME11_MONSTERS,
  VOLUME11_NODES,
} from './data/aboveHeavensWorldData';
import { EXPLORATION_NODE_MAP, EXPLORATION_NODES } from './data/explorationData';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { ACHIEVEMENTS } from './data/techniques';
import {
  enterAboveHeavens,
  getXiEraRelicCollectionSummary,
  grantUniqueV11EraRelic,
  syncV11CollectionAchievements,
  syncV11EraRelicsFromInventoryAndCodex,
} from './systems/aboveHeavensSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  claimRepeatablePatrol,
  investigateExplorationNode,
  startRepeatablePatrol,
} from './systems/explorationSystem';
import { getItemCount } from './systems/inventorySystem';
import {
  CURRENT_MOD_SCHEMA_VERSION,
  migrateGameStateModSchema,
  migrateModSaveBucket,
} from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { syncUnlockedMaps } from './systems/questSystem';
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

function createF1ReadyState(name = '器物典藏行者'): GameState {
  const state = createInitialGameState(name, { now: 1_770_000_000_000 });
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
  const entryRes = enterAboveHeavens(state, 1_770_000_001_000);
  assert.equal(entryRes.ok, true);
  for (const mapId of VOLUME11_FORMAL_MAP_IDS) {
    if (!state.unlockedMaps.includes(mapId)) state.unlockedMaps.push(mapId);
  }
  return state;
}

describe('Stage XI-17-P2-F1: 54 Era Relics, 16 Special Explorations & 8 Cross-Map Chains', () => {
  it('1. Registers all 54 Era Relics (6 AC + 12 TR + 36 DV) cleanly in meta & ITEMS with zero shop/sellable abuse', () => {
    assert.equal(XI_ERA_RELICS_META.length, 54);
    assert.equal(XI_ERA_RELICS_META.filter((r) => r.category === 'ancient').length, 6);
    assert.equal(XI_ERA_RELICS_META.filter((r) => r.category === 'treasure').length, 12);
    assert.equal(XI_ERA_RELICS_META.filter((r) => r.category === 'divine').length, 36);

    const codes = new Set(XI_ERA_RELICS_META.map((r) => r.code));
    const itemIds = new Set(XI_ERA_RELICS_META.map((r) => r.itemId));
    assert.equal(codes.size, 54);
    assert.equal(itemIds.size, 54);

    for (const meta of XI_ERA_RELICS_META) {
      const itemDef = ITEMS[meta.itemId];
      assert.ok(itemDef, `Missing ITEMS entry for ${meta.itemId}`);
      assert.ok(VOLUME11_ITEMS[meta.itemId], `Missing VOLUME11_ITEMS entry for ${meta.itemId}`);
      assert.equal(itemDef.modId, 'perfect_zhetian');
      assert.equal(itemDef.sellPrice, 0);
      assert.ok(VOLUME11_MAPS[meta.sourceMapId], `Invalid sourceMapId ${meta.sourceMapId}`);
    }

    // Final F3 state: all 12 hidden-event exclusive divine relics (DV25..DV36) bind 1:1 to designated hidden nodes
    const hiddenRelicBindings: Record<string, string> = {
      relic_xi_dv25_emperor_footprint_rubbing: 'node_xi_h01_diluo_footprint',
      relic_xi_dv26_skull_zone_obs_plate: 'node_xi_h05_skull_zone_remnant',
      relic_xi_dv27_sea_wanderer_beacon: 'node_xi_h06_hunyuan_sea_log',
      relic_xi_dv28_kunpeng_nest_stone: 'node_xi_h07_kunpengzi_old_nest',
      relic_xi_dv29_amnesiac_fragment: 'node_xi_h08_bird_elder_memory',
      relic_xi_dv30_immortal_gold_disk: 'node_xi_h09_immortal_gold_origin',
      relic_xi_dv31_willow_branch_shadow: 'node_xi_h14_willow_branch_remnant',
      relic_xi_dv32_small_pagoda_echo: 'node_xi_h15_small_pagoda_remnant',
      relic_xi_dv33_dark_history_mirror: 'node_xi_h20_corpse_emperor_hub',
      relic_xi_dv34_pollen_era_chronicle: 'node_xi_h24_pollen_empress_outside',
      relic_xi_dv35_ash_alliance_master_map: 'node_xi_h25_shen_yan_final_survey',
      relic_xi_dv36_above_periphery_archive: 'node_xi_h26_ning_wei_master_archive',
    };
    assert.equal(Object.keys(hiddenRelicBindings).length, 12);
    for (const [relicId, expectedNodeId] of Object.entries(hiddenRelicBindings)) {
      const matchedNodes = VOLUME11_NODES.filter((n) =>
        (n.rewards.items ?? []).some((it) => it.itemId === relicId)
      );
      assert.equal(matchedNodes.length, 1, `Relic ${relicId} must drop from exactly 1 node`);
      assert.equal(matchedNodes[0].id, expectedNodeId);
    }
  });

  it('2. grantUniqueV11EraRelic guarantees single issuance & keeps xiEraRelics decoupled from bag edits', () => {
    const state = createF1ReadyState('去重测试者');
    const first = grantUniqueV11EraRelic(state, 'relic_xi_ac01_ember_boundary_stele', 'test_ac01', 1000);
    assert.equal(first.granted, true);
    assert.equal(first.recorded, true);
    assert.equal(getItemCount(state, 'relic_xi_ac01_ember_boundary_stele'), 1);
    assert.equal(state.aboveHeavens?.xiEraRelics?.relic_xi_ac01_ember_boundary_stele?.code, 'XI-AC01');

    // Duplicate call refuses second bag item
    const second = grantUniqueV11EraRelic(state, 'relic_xi_ac01_ember_boundary_stele', 'test_ac01', 2000);
    assert.equal(second.granted, false);
    assert.equal(second.recorded, false);
    assert.equal(getItemCount(state, 'relic_xi_ac01_ember_boundary_stele'), 1);

    // Even if inventory is cleared, permanent archive in ah.xiEraRelics stays intact and blocks re-drop
    state.inventory = state.inventory.filter((it) => it.itemId !== 'relic_xi_ac01_ember_boundary_stele');
    const summary = getXiEraRelicCollectionSummary(state);
    assert.equal(summary.ancientOwned, 1);
    const third = grantUniqueV11EraRelic(state, 'relic_xi_ac01_ember_boundary_stele', 'test_ac01', 3000);
    assert.equal(third.granted, false);
    assert.equal(getItemCount(state, 'relic_xi_ac01_ember_boundary_stele'), 0);
  });

  it('3. Covers all 16 XI_SPECIAL_EXPLORATIONS, XI-AC01, XI-TR12, all 16 XI_MAP_60_MILESTONES (DV01..DV16), and 16 repeatable patrols', () => {
    assert.equal(XI_SPECIAL_EXPLORATIONS.length, 16);
    const state = createF1ReadyState('全图勘测者');
    state.realmIndex = 30;

    const spMaps = new Set(XI_SPECIAL_EXPLORATIONS.map((s) => s.mapId));
    for (const mid of VOLUME11_FORMAL_MAP_IDS) {
      assert.equal(spMaps.has(mid), true, `Missing special exploration group for ${mid}`);
    }

    for (const sp of XI_SPECIAL_EXPLORATIONS) {
      for (const nid of sp.specialNodeIds) {
        const def = EXPLORATION_NODE_MAP[nid];
        assert.ok(def, `Missing special node ${nid} for ${sp.mapId}`);
        assert.equal(def.mapId, sp.mapId);
      }
      const rep = EXPLORATION_NODE_MAP[sp.repeatableNodeId];
      assert.ok(rep && rep.repeatable && rep.requiredKills, `Invalid repeatable node ${sp.repeatableNodeId}`);
      assert.ok(MONSTERS[rep.requiredKills!.monsterId], `Invalid monster on ${rep.id}`);
    }

    // Complete XI-AC01 & XI-TR12 nodes directly
    grantPlotFlag(state, 'flag_fac_m16_echo_calibrator_restored');
    const ac01Res = investigateExplorationNode(state, 'node_xi_m01_ac01_boundary_stele');
    assert.equal(ac01Res.ok, true, ac01Res.message);
    assert.equal(getItemCount(state, 'relic_xi_ac01_ember_boundary_stele'), 1);

    const tr12Res = investigateExplorationNode(state, 'node_xi_m16_tr12_calibrator_disk');
    assert.equal(tr12Res.ok, true, tr12Res.message);
    assert.equal(getItemCount(state, 'relic_xi_tr12_source_calibrator_disk'), 1);

    // Drive every formal map M01..M16 to >= 60% non-repeatable completion and verify DV01..DV16 milestones award
    for (const mapId of VOLUME11_FORMAL_MAP_IDS) {
      const nonRep = EXPLORATION_NODES.filter(
        (n) => n.mapId === mapId && !n.repeatable && n.category !== 'repeatable'
      );
      state.exploration!.secretRealmProgress[mapId] = 60;
      const sampleNode =
        nonRep.find((n) => !n.puzzleId && !state.exploration!.completedNodes.includes(n.id)) ?? nonRep[0];
      assert.ok(sampleNode && !state.exploration!.completedNodes.includes(sampleNode.id), `No uncompleted node on ${mapId}`);
      for (const fl of sampleNode.requiredFlags ?? []) grantPlotFlag(state, fl);
      for (const dep of sampleNode.requiredNodes ?? []) {
        if (!state.exploration!.completedNodes.includes(dep)) {
          state.exploration!.completedNodes.push(dep);
        }
      }
      if (sampleNode.requiredKills) {
        state.codex.monsters[sampleNode.requiredKills.monsterId] = Math.max(
          state.codex.monsters[sampleNode.requiredKills.monsterId] ?? 0,
          sampleNode.requiredKills.count
        );
      }
      if (sampleNode.requiredDefeatedBossId && !state.defeatedBosses.includes(sampleNode.requiredDefeatedBossId)) {
        state.defeatedBosses.push(sampleNode.requiredDefeatedBossId);
      }
      const res = investigateExplorationNode(state, sampleNode.id);
      assert.equal(res.ok, true, `Milestone trigger node failed for ${mapId}/${sampleNode.id}: ${res.message}`);
    }

    const milestoneRelics = XI_ERA_RELICS_META.filter((r) => r.sourceType === 'exploration_milestone');
    assert.equal(milestoneRelics.length, 16);
    for (const mr of milestoneRelics) {
      assert.ok(
        state.aboveHeavens?.xiEraRelics?.[mr.itemId],
        `Milestone relic ${mr.code} (${mr.itemId}) was not archived on M01..M16 >=60%`
      );
    }

    // Repeatable patrol test on M04 (one of the newly expanded maps)
    assert.equal(startRepeatablePatrol(state, 'node_xi_m04_repeat_rift_patrol', 10_000).ok, true);
    state.codex.monsters.v11_mob_river_wraith = (state.codex.monsters.v11_mob_river_wraith ?? 0) + 3;
    assert.equal(claimRepeatablePatrol(state, 'node_xi_m04_repeat_rift_patrol', 20_000).ok, true);
    assert.ok(getItemCount(state, 'mat_v11_origin_rune_plate') >= 2);
  });

  it('4. Completes all 8 data-driven XI_CROSS_MAP_CHAINS (X01..X08 -> DV17..DV24) with anti-duplicate repeat clear protection', () => {
    assert.equal(XI_CROSS_MAP_CHAINS.length, 8);
    const state = createF1ReadyState('跨图链行者');
    state.realmIndex = 30;

    for (const chain of XI_CROSS_MAP_CHAINS) {
      for (const stationId of chain.stationNodeIds) {
        const node = EXPLORATION_NODE_MAP[stationId];
        assert.ok(node, `Missing chain station ${stationId} in ${chain.code}`);
        for (const fl of node.requiredFlags ?? []) grantPlotFlag(state, fl);
        for (const dep of node.requiredNodes ?? []) {
          if (!state.exploration!.completedNodes.includes(dep)) {
            state.exploration!.completedNodes.push(dep);
          }
        }
        for (const reqIt of node.requiredItems ?? []) {
          while (getItemCount(state, reqIt.itemId) < reqIt.count) {
            state.inventory.push({
              uid: `test_${Date.now()}_${Math.random()}`,
              itemId: reqIt.itemId,
              quantity: reqIt.count,
              rarity: 'primordial',
              locked: false,
            });
          }
        }
        if (!state.exploration!.completedNodes.includes(stationId)) {
          const r = investigateExplorationNode(state, stationId);
          assert.equal(r.ok, true, `${chain.code} station ${stationId} failed: ${r.message}`);
        }
      }

      assert.equal(state.lore.plotFlags.includes(chain.flagId), true, `${chain.code} flag missing`);
      assert.ok(state.aboveHeavens?.xiEraRelics?.[chain.rewardRelicId], `${chain.code} relic missing in archive`);
      assert.equal(getItemCount(state, chain.rewardRelicId), 1, `${chain.code} relic must be granted once`);
      assert.ok(state.aboveHeavens?.xiCrossMapChains?.[chain.chainId]?.firstCompletedAt);
    }

    // Re-running a completed chain station never duplicates unique relics
    const x01 = XI_CROSS_MAP_CHAINS[0];
    const repeatsBefore = state.aboveHeavens?.xiCrossMapChains?.[x01.chainId]?.repeatClears ?? 0;
    state.exploration!.completedNodes = state.exploration!.completedNodes.filter(
      (id) => id !== x01.stationNodeIds[2]
    );
    const matBefore = getItemCount(state, x01.repeatRewardItemId);
    const reRun = investigateExplorationNode(state, x01.stationNodeIds[2]);
    assert.equal(reRun.ok, true);
    assert.equal(getItemCount(state, x01.rewardRelicId), 1, 'Unique chain relic must NOT duplicate');
    assert.ok(getItemCount(state, x01.repeatRewardItemId) > matBefore);
    assert.equal(
      state.aboveHeavens?.xiCrossMapChains?.[x01.chainId]?.repeatClears,
      repeatsBefore + 1
    );
  });

  it('5. Unlocks Mod-isolated Collection Achievements without mutating vanilla state.achievements or attr budget, & supports Mod OFF/ON/6-slot/WDCS1/legacy backfill', () => {
    installMockStorage();
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(VOLUME11_COLLECTION_ACHIEVEMENTS.length, 6);
    for (const a of VOLUME11_COLLECTION_ACHIEVEMENTS) {
      assert.equal(a.modId, 'perfect_zhetian');
      assert.equal(a.rewardAttrPoints, 0);
      assert.equal(a.rewardCopper, 0);
      assert.ok(ACHIEVEMENTS.some((x) => x.id === a.id));
    }

    const state = createF1ReadyState('典藏隔离侠');
    const vanillaAchsBefore = [...state.achievements];

    // Seed all 54 relics + all 8 chains via helper & verify all 6 collection achievements unlock in xiCollectionAchievements ONLY
    for (const meta of XI_ERA_RELICS_META) {
      grantUniqueV11EraRelic(state, meta.itemId, 'seed_test', 1000);
    }
    for (const ch of XI_CROSS_MAP_CHAINS) {
      state.aboveHeavens!.xiCrossMapChains![ch.chainId] = {
        chainId: ch.chainId,
        completedStations: [...ch.stationNodeIds],
        firstCompletedAt: 1000,
        repeatClears: 0,
      };
    }
    syncV11CollectionAchievements(state, 2000);

    const summary = getXiEraRelicCollectionSummary(state);
    assert.equal(summary.ancientOwned, 6);
    assert.equal(summary.treasureOwned, 12);
    assert.equal(summary.divineOwned, 36);
    assert.equal(summary.totalOwned, 54);
    assert.equal(summary.chainsCompleted, 8);
    assert.equal(summary.unlockedAchievements.length, 6);
    assert.deepEqual(state.achievements, vanillaAchsBefore, 'Vanilla state.achievements must remain untouched');

    const mkProgressionProps = (st: GameState) => ({
      tab: 'codex' as const,
      state: st,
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
    });

    // UI renders V11 achievements when Mod ON and hides them when Mod OFF
    const htmlOn = renderToStaticMarkup(React.createElement(ProgressionViews, mkProgressionProps(state)));
    assert.ok(htmlOn.includes('上苍典藏'));
    assert.ok(htmlOn.includes('上苍纪元器物大师'));

    // Toggle Mod OFF -> hides Mod achievements & zeroes collection summary; bucket retains data losslessly
    assert.equal(toggleModPack(state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    const offSummary = getXiEraRelicCollectionSummary(state);
    assert.equal(offSummary.totalOwned, 0);
    assert.equal(offSummary.unlockedAchievements.length, 0);

    const htmlOff = renderToStaticMarkup(React.createElement(ProgressionViews, mkProgressionProps(state)));
    assert.equal(htmlOff.includes('上苍典藏'), false);
    assert.equal(htmlOff.includes('上苍纪元器物大师'), false);

    // Toggle Mod ON -> restores losslessly
    assert.equal(toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
    assert.equal(getXiEraRelicCollectionSummary(state).totalOwned, 54);
    assert.equal(getXiEraRelicCollectionSummary(state).unlockedAchievements.length, 6);

    // 6-slot & WDCS1 round-trip
    assert.equal(trySaveGameToSlot('slot_3', state, { now: 1_770_000_010_000 }).ok, true);
    const loaded = loadSaveSlot('slot_3', 1_770_000_020_000);
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(Object.keys(loaded.state.aboveHeavens?.xiEraRelics ?? {}).length, 54);
      assert.equal(loaded.state.aboveHeavens?.xiCollectionAchievements?.length, 6);
      assert.equal(loaded.state.seaOfRealms?.aboveHeavensSealed, true);
      assert.equal(loaded.state.ultimateAncientLand?.aboveHeavensSealed, true);
    }

    const token = exportEncryptedSave(state, Date.now());
    const wdcsParsed = importEncryptedSave(token, Date.now());
    assert.equal(wdcsParsed.ok, true);
    if (wdcsParsed.ok) {
      assert.equal(Object.keys(wdcsParsed.state.aboveHeavens?.xiEraRelics ?? {}).length, 54);
    }

    // Legacy v9 backfill test: save had relic_xi_* in codex/bucket without xiEraRelics
    const legacy = createF1ReadyState('旧档回填侠');
    legacy.codex.items.push('relic_xi_ac02_nameless_bell', 'relic_xi_dv18_ancient_voyage_box');
    legacy.lore.plotFlags.push('flag_xi_x02_completed');
    delete legacy.aboveHeavens!.xiEraRelics;
    delete legacy.aboveHeavens!.xiCrossMapChains;
    delete legacy.aboveHeavens!.xiCollectionAchievements;
    assert.equal(toggleModPack(legacy, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
    const parsedLegacy = parseSaveJson(JSON.stringify(legacy), Date.now());
    assert.ok(parsedLegacy);
    parsedLegacy.modSaves.perfect_zhetian = migrateModSaveBucket(parsedLegacy.modSaves.perfect_zhetian!);
    migrateGameStateModSchema(parsedLegacy);
    assert.ok(parsedLegacy.modSaves.perfect_zhetian?.aboveHeavens?.xiEraRelics?.relic_xi_ac02_nameless_bell);
    assert.ok(parsedLegacy.modSaves.perfect_zhetian?.aboveHeavens?.xiCrossMapChains?.chain_xi_x02?.firstCompletedAt);
    toggleModPack(parsedLegacy, 'perfect_zhetian', true, { bypassRealmLock: true });
    syncV11EraRelicsFromInventoryAndCodex(parsedLegacy);
    assert.equal(getXiEraRelicCollectionSummary(parsedLegacy).totalOwned >= 2, true);

    // Canon invariants & XI-15 monster baselines remain strictly untouched
    assert.equal(Object.keys(VOLUME11_MONSTERS).length, 15);
    assert.equal(XI_CH5_PROJECTION_NUMERICAL_ANCHOR.critDmgReduction, 0.985);
    assert.equal(XI_CH5_PROJECTION_NUMERICAL_ANCHOR.v11HardMaxHitPct, 0.035);
    assert.equal(MAPS['xi_m17_ultimate_forbidden_periphery']?.restrictedReference, true);
  });
});
