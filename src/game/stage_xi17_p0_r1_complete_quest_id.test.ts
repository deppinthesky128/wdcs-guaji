import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorldMapView } from '../components/WorldMapView';
import { MAPS } from './data/maps';
import { QUESTS } from './data/techniques';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  acceptQuest,
  auditMapCompleteQuestReferences,
  claimQuestReward,
  diagnoseMapQuestUnlockCondition,
  notifyQuestEvent,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { MapDefinition, QuestDefinition } from './types';

function makeSeededRng(initial = 20261203): () => number {
  let seed = initial;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

describe('Stage XI-17-P0-R1 Specialty A: MapDefinition.unlockCondition.completeQuestId', () => {
  const registeredMapIds: string[] = [];
  const registeredQuestIds: string[] = [];

  function registerTempMap(def: MapDefinition): void {
    MAPS[def.id] = def;
    registeredMapIds.push(def.id);
  }

  function registerTempQuest(def: QuestDefinition): void {
    QUESTS.push(def);
    registeredQuestIds.push(def.id);
  }

  afterEach(() => {
    for (const mapId of registeredMapIds.splice(0)) {
      delete MAPS[mapId];
    }
    for (const qId of registeredQuestIds.splice(0)) {
      const idx = QUESTS.findIndex((q) => q.id === qId);
      if (idx >= 0) QUESTS.splice(idx, 1);
    }
  });

  it('A-1 & A-2: keeps map locked on unaccepted/active/completed quest and unlocks only after claimQuestReward marks claimed', () => {
    registerTempMap({
      id: 'test_map_quest_gate_a1',
      name: '测试任务门禁区域',
      type: 'adventure',
      stage: 'mortal',
      dangerLevel: 1,
      recommendedRealmIndex: 0,
      recommendedPower: 10,
      description: '测试区域',
      flavorText: '测试',
      specialResources: [],
      unlockCondition: {
        minRealmIndex: 0,
        completeQuestId: 'q_main_1_first_weapon',
      },
    });

    const state = createInitialGameState('甲一侠', { now: 1_765_000_000_000 });
    // Quest not accepted yet (delete initial auto-accepted if present)
    delete state.quests['q_main_1_first_weapon'];
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a1'), false);

    // Accepted ('active') -> still locked
    assert.equal(acceptQuest(state, 'q_main_1_first_weapon'), true);
    assert.equal(state.quests['q_main_1_first_weapon']?.status, 'active');
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a1'), false);

    // Completed ('completed') without claiming -> MUST remain locked
    notifyQuestEvent(state, { type: 'equip', slot: 'weapon' });
    assert.equal(state.quests['q_main_1_first_weapon']?.status, 'completed');
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a1'), false);

    // Claiming reward transitions to 'claimed' and calls syncUnlockedMaps automatically
    const claimRes = claimQuestReward(state, 'q_main_1_first_weapon');
    assert.equal(claimRes.ok, true);
    assert.equal(state.quests['q_main_1_first_weapon']?.status, 'claimed');
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a1'), true);
    assert.equal(
      state.exploration.discoveredMaps.includes('test_map_quest_gate_a1'),
      true
    );
  });

  it('A-3: enforces strict AND semantics with prereqMapIds, minRealmIndex, requiredPlotFlags, and completeQuestId', () => {
    registerTempMap({
      id: 'test_map_quest_gate_a3',
      name: '测试联合前置区域',
      type: 'adventure',
      stage: 'mortal',
      dangerLevel: 5,
      recommendedRealmIndex: 1,
      recommendedPower: 50,
      description: '联合条件测试',
      flavorText: '测试',
      specialResources: [],
      prereqMapIds: ['qingfeng_town'],
      unlockCondition: {
        minRealmIndex: 1,
        completeQuestId: 'q_main_1_first_weapon',
        requiredPlotFlags: ['flag_test_a3_ready'],
      },
    });

    const state = createInitialGameState('联合侠', { now: 1_765_000_000_000 });
    toggleModPack(state, 'perfect_zhetian', true);
    state.quests['q_main_1_first_weapon'] = {
      questId: 'q_main_1_first_weapon',
      status: 'claimed',
      progress: [1],
    };

    // Missing realmIndex & plotFlag & prereqMapId
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a3'), false);

    // Realm 1 met, still missing plotFlag & prereqMapId
    state.realmIndex = 1;
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a3'), false);

    // PlotFlag met, but prereqMapId qingfeng_town (req realmIndex 2) still locked
    state.lore.plotFlags.push('flag_test_a3_ready');
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a3'), false);

    // Unlock prereqMapId -> all AND conditions met -> unlocks
    state.realmIndex = 2;
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a3'), true);
  });

  it('A-4: deduplicates unlock logs and autoOffer triggers on repeated syncUnlockedMaps calls', () => {
    registerTempMap({
      id: 'test_map_quest_gate_a4',
      name: '测试去重区域',
      type: 'adventure',
      stage: 'mortal',
      dangerLevel: 1,
      recommendedRealmIndex: 0,
      recommendedPower: 10,
      description: '去重测试',
      flavorText: '测试',
      specialResources: [],
      unlockCondition: {
        completeQuestId: 'q_main_1_first_weapon',
      },
    });

    const state = createInitialGameState('去重侠', { now: 1_765_000_000_000 });
    state.quests['q_main_1_first_weapon'] = {
      questId: 'q_main_1_first_weapon',
      status: 'claimed',
      progress: [1],
    };

    syncUnlockedMaps(state);
    const unlockCount1 = state.unlockedMaps.filter((m) => m === 'test_map_quest_gate_a4').length;
    const logsCount1 = state.logs.filter((l) => l.message.includes('测试去重区域')).length;
    assert.equal(unlockCount1, 1);
    assert.equal(logsCount1, 1);

    syncUnlockedMaps(state);
    syncUnlockedMaps(state);
    const unlockCount2 = state.unlockedMaps.filter((m) => m === 'test_map_quest_gate_a4').length;
    const logsCount2 = state.logs.filter((l) => l.message.includes('测试去重区域')).length;
    assert.equal(unlockCount2, 1);
    assert.equal(logsCount2, 1);
  });

  it('A-5 & A-7: preserves unlocked state across WDCS1 round-trip and backfills missing map on legacy save with claimed quest', () => {
    registerTempMap({
      id: 'test_map_quest_gate_a5',
      name: '测试存档回填区域',
      type: 'adventure',
      stage: 'mortal',
      dangerLevel: 1,
      recommendedRealmIndex: 0,
      recommendedPower: 10,
      description: '存档兼容测试',
      flavorText: '测试',
      specialResources: [],
      unlockCondition: {
        completeQuestId: 'q_main_1_first_weapon',
      },
    });

    const legacy = createInitialGameState('老档侠', { now: 1_765_000_000_000 });
    legacy.quests['q_main_1_first_weapon'] = {
      questId: 'q_main_1_first_weapon',
      status: 'claimed',
      progress: [1],
    };
    // Simulate legacy save exported before test_map_quest_gate_a5 existed
    assert.equal(legacy.unlockedMaps.includes('test_map_quest_gate_a5'), false);
    const token = exportEncryptedSave(legacy, Date.now());
    const imported = importEncryptedSave(token, Date.now());
    assert.equal(imported.ok, true);
    if (imported.ok) {
      // parsePlainSaveJsonDetailed / syncUnlockedMaps backfills newly gated map automatically
      assert.equal(imported.state.unlockedMaps.includes('test_map_quest_gate_a5'), true);
      const token2 = exportEncryptedSave(imported.state, Date.now());
      const imported2 = importEncryptedSave(token2, Date.now());
      assert.equal(imported2.ok, true);
      if (imported2.ok) {
        assert.equal(imported2.state.unlockedMaps.includes('test_map_quest_gate_a5'), true);
      }
    }
  });

  it('A-6: keeps map locked when quest only reaches completed during offline progress until player claims reward', () => {
    registerTempMap({
      id: 'test_map_quest_gate_a6',
      name: '测试离线任务门槛区',
      type: 'adventure',
      stage: 'mortal',
      dangerLevel: 1,
      recommendedRealmIndex: 0,
      recommendedPower: 10,
      description: '离线测试',
      flavorText: '测试',
      specialResources: [],
      unlockCondition: {
        completeQuestId: 'q_main_2_bamboo_hunt',
      },
    });

    const state = createInitialGameState('离线侠', { now: 1_765_000_000_000 });
    state.quests['q_main_1_first_weapon'] = {
      questId: 'q_main_1_first_weapon',
      status: 'claimed',
      progress: [1],
    };
    acceptQuest(state, 'q_main_2_bamboo_hunt');
    state.level = 10;
    state.realmIndex = 1;
    state.activity = {
      type: 'combat',
      mapId: 'bamboo_forest',
      monsterId: 'wild_rabbit',
      targetTier: 'normal',
      autoContinue: true,
    };

    calculateAndApplyOfflineProgress(state, 300, { now: Date.now(), rng: makeSeededRng() });
    assert.equal(state.quests['q_main_2_bamboo_hunt']?.status, 'completed');
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a6'), false);

    const claimed = claimQuestReward(state, 'q_main_2_bamboo_hunt');
    assert.equal(claimed.ok, true);
    assert.equal(state.unlockedMaps.includes('test_map_quest_gate_a6'), true);
  });

  it('A-8: never regresses existing unlocked maps, fails closed with diagnostic on missing questId, never bypasses completeQuestId when Mod OFF, and renders locked hint', () => {
    // 1. Existing maps zero regression & audit baseline
    assert.deepEqual(auditMapCompleteQuestReferences(), []);

    // 2. Unknown questId -> fail-closed & diagnostic
    registerTempMap({
      id: 'test_map_missing_quest',
      name: '缺失任务定义区',
      type: 'adventure',
      stage: 'mortal',
      dangerLevel: 1,
      recommendedRealmIndex: 0,
      recommendedPower: 10,
      description: '缺失任务测试',
      flavorText: '测试',
      specialResources: [],
      unlockCondition: {
        completeQuestId: 'q_non_existent_999',
      },
    });

    // 3. Mod quest referenced by non-Mod map & Mod map
    registerTempQuest({
      id: 'q_test_mod_gate',
      title: '测试Mod前置任务',
      type: 'main',
      giverNpcId: 'npc_village_chief',
      modId: 'perfect_zhetian',
      description: '测试',
      objectives: [{ type: 'realm', targetId: '0', targetName: '境界', required: 1 }],
      rewards: {},
    });
    registerTempMap({
      id: 'test_map_mod_quest_gate_vanilla',
      name: '测试非Mod图错挂Mod任务区',
      type: 'adventure',
      stage: 'mortal',
      dangerLevel: 1,
      recommendedRealmIndex: 0,
      recommendedPower: 10,
      description: '严禁Mod OFF旁路放行测试',
      flavorText: '测试',
      specialResources: [],
      unlockCondition: {
        completeQuestId: 'q_test_mod_gate',
      },
    });
    registerTempMap({
      id: 'test_map_mod_quest_gate',
      name: '测试Mod任务门禁区',
      type: 'adventure',
      stage: 'mortal',
      dangerLevel: 1,
      recommendedRealmIndex: 0,
      recommendedPower: 10,
      description: 'Mod门禁测试',
      flavorText: '测试',
      specialResources: [],
      modId: 'perfect_zhetian',
      unlockCondition: {
        completeQuestId: 'q_test_mod_gate',
      },
    });

    const state = createInitialGameState('稳健侠', { now: 1_765_000_000_000 });
    // Already unlocked map must never be removed even if completeQuestId is unclaimed
    state.unlockedMaps.push('test_map_missing_quest');
    syncUnlockedMaps(state);
    assert.equal(state.unlockedMaps.includes('test_map_missing_quest'), true);

    // Fresh state without pre-unlock -> fail-closed
    const fresh = createInitialGameState('新侠', { now: 1_765_000_000_000 });
    syncUnlockedMaps(fresh);
    assert.equal(fresh.unlockedMaps.includes('test_map_missing_quest'), false);
    const missingDiag = diagnoseMapQuestUnlockCondition(fresh, MAPS['test_map_missing_quest']);
    assert.equal(missingDiag?.status, 'missing_quest_definition');
    const auditIssues = auditMapCompleteQuestReferences();
    assert.ok(
      auditIssues.some(
        (i) =>
          i.mapId === 'test_map_missing_quest' &&
          i.completeQuestId === 'q_non_existent_999' &&
          i.reason === 'missing_quest_definition'
      )
    );
    assert.ok(
      auditIssues.some(
        (i) =>
          i.mapId === 'test_map_mod_quest_gate_vanilla' &&
          i.completeQuestId === 'q_test_mod_gate' &&
          i.reason === 'vanilla_map_references_mod_quest'
      )
    );

    // Mod OFF -> strictly NO bypass: claimed is the ONLY passing state
    assert.equal(
      diagnoseMapQuestUnlockCondition(fresh, MAPS['test_map_mod_quest_gate_vanilla'])?.status,
      'quest_not_claimed'
    );
    assert.equal(fresh.unlockedMaps.includes('test_map_mod_quest_gate_vanilla'), false);
    assert.equal(fresh.unlockedMaps.includes('test_map_mod_quest_gate'), false);

    // Mod ON -> blocks until q_test_mod_gate is claimed & UI renders locked quest title; once claimed -> unlocks
    const modFresh = createInitialGameState('遮天侠', { now: 1_765_000_000_000 });
    toggleModPack(modFresh, 'perfect_zhetian', true);
    syncUnlockedMaps(modFresh);
    assert.equal(modFresh.unlockedMaps.includes('test_map_mod_quest_gate'), false);
    modFresh.currentMapId = 'test_map_mod_quest_gate';
    const html = renderToStaticMarkup(
      React.createElement(WorldMapView, {
        state: modFresh,
        stats: computeDerivedStats(modFresh),
        onTravelMap: () => {},
        onStartCombat: () => {},
        onBuyShopItem: () => {},
        onRestSafeZone: () => {},
        onAcceptQuest: () => {},
        onClaimQuest: () => {},
        onGoToQuest: () => {},
        onStartGather: () => {},
        onExploreClue: () => {},
        onInteractCharacter: () => {},
      })
    );
    assert.ok(html.includes('测试Mod前置任务'));

    // Claim q_test_mod_gate -> Mod map unlocks cleanly; toggling Mod OFF strips it and keeps it locked
    assert.equal(acceptQuest(modFresh, 'q_test_mod_gate'), true);
    assert.equal(claimQuestReward(modFresh, 'q_test_mod_gate').ok, true);
    assert.equal(modFresh.unlockedMaps.includes('test_map_mod_quest_gate'), true);
    assert.equal(toggleModPack(modFresh, 'perfect_zhetian', false).ok, true);
    assert.equal(modFresh.unlockedMaps.includes('test_map_mod_quest_gate'), false);
  });
});
