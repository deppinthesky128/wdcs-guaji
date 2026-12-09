import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WorldMapView } from '../components/WorldMapView';
import { NPCS } from './data/maps';
import { QUESTS } from './data/techniques';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { interactNpcForExploration } from './systems/explorationSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import {
  acceptQuest,
  claimQuestReward,
  getNpcQuestTalkActions,
  interactNpcForQuest,
  notifyQuestEvent,
  resolveQuestDestination,
  syncQuestProgress,
} from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { NpcDefinition, QuestDefinition } from './types';

function makeSeededRng(initial = 20261203): () => number {
  let seed = initial;
  return () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

describe('Stage XI-17-P0-R1 Specialty B: Native talk quest objective', () => {
  const registeredQuestIds: string[] = [];
  const registeredNpcIds: string[] = [];

  function registerTempQuest(def: QuestDefinition): void {
    QUESTS.push(def);
    registeredQuestIds.push(def.id);
  }

  function registerTempNpc(def: NpcDefinition): void {
    NPCS[def.id] = def;
    registeredNpcIds.push(def.id);
  }

  afterEach(() => {
    for (const qId of registeredQuestIds.splice(0)) {
      const idx = QUESTS.findIndex((q) => q.id === qId);
      if (idx >= 0) QUESTS.splice(idx, 1);
    }
    for (const npcId of registeredNpcIds.splice(0)) {
      delete NPCS[npcId];
    }
  });

  it('B-1: advances talk objective on valid NPC interaction and transitions to completed (not claimed)', () => {
    registerTempQuest({
      id: 'q_test_talk_b1',
      title: '问询林村长',
      type: 'side',
      giverNpcId: 'npc_village_chief',
      description: '与林村长交谈了解村情',
      objectives: [{ type: 'talk', targetId: 'npc_village_chief', targetName: '与林村长交谈', required: 1 }],
      rewards: { copper: 100 },
    });

    const state = createInitialGameState('话侠B1', { now: 1_765_000_000_000 });
    assert.equal(acceptQuest(state, 'q_test_talk_b1'), true);
    assert.equal(state.quests['q_test_talk_b1']?.progress[0], 0);

    const copperBefore = state.copper;
    const talkRes = interactNpcForQuest(state, 'npc_village_chief', 'q_test_talk_b1');
    assert.equal(talkRes.ok, true);
    assert.equal(talkRes.advanced, true);
    assert.equal(state.quests['q_test_talk_b1']?.progress[0], 1);
    assert.equal(state.quests['q_test_talk_b1']?.status, 'completed');
    // Reward is strictly separated until claimQuestReward
    assert.equal(state.copper, copperBefore);

    const claim = claimQuestReward(state, 'q_test_talk_b1');
    assert.equal(claim.ok, true);
    assert.equal(state.quests['q_test_talk_b1']?.status, 'claimed');
    assert.equal(state.copper, copperBefore + 100);
  });

  it('B-2: rejects wrong NPC, wrong current map, locked map, and disabled Mod NPC interactions', () => {
    registerTempNpc({
      id: 'npc_test_mod_b2',
      name: '测试上苍使者',
      role: 'Mod测试人物',
      mapId: 'qingfeng_town',
      greeting: '远道而来辛苦了。',
      services: ['quest'],
      modId: 'perfect_zhetian',
    });
    registerTempQuest({
      id: 'q_test_talk_b2_vanilla',
      title: '拜访清风沈教头',
      type: 'side',
      giverNpcId: 'npc_village_chief',
      description: '前往清风镇与沈教头交谈',
      objectives: [{ type: 'talk', targetId: 'npc_qingfeng_master', targetName: '与沈教头交谈', required: 1 }],
      rewards: { copper: 50 },
    });
    registerTempQuest({
      id: 'q_test_talk_b2_mod',
      title: '拜访测试Mod使者',
      type: 'side',
      giverNpcId: 'npc_village_chief',
      modId: 'perfect_zhetian',
      description: '与Mod使者交谈',
      objectives: [{ type: 'talk', targetId: 'npc_test_mod_b2', targetName: '与使者交谈', required: 1 }],
      rewards: { copper: 50 },
    });

    const state = createInitialGameState('校验侠B2', { now: 1_765_000_000_000 });
    assert.equal(acceptQuest(state, 'q_test_talk_b2_vanilla'), true);

    // 1. Wrong NPC on current map
    const wrongNpc = interactNpcForQuest(state, 'npc_village_chief', 'q_test_talk_b2_vanilla');
    assert.equal(wrongNpc.ok, false);
    assert.equal(wrongNpc.advanced, false);
    assert.equal(state.quests['q_test_talk_b2_vanilla']?.progress[0], 0);

    // 2. Map locked (qingfeng_town not unlocked)
    const lockedMap = interactNpcForQuest(state, 'npc_qingfeng_master', 'q_test_talk_b2_vanilla');
    assert.equal(lockedMap.ok, false);
    assert.equal(lockedMap.advanced, false);

    // 3. Map unlocked, but player still standing in novice_village
    state.unlockedMaps.push('qingfeng_town');
    const wrongMap = interactNpcForQuest(state, 'npc_qingfeng_master', 'q_test_talk_b2_vanilla');
    assert.equal(wrongMap.ok, false);
    assert.equal(wrongMap.advanced, false);
    assert.equal(state.quests['q_test_talk_b2_vanilla']?.progress[0], 0);

    // 4. Mod OFF rejects Mod NPC quest talk
    state.currentMapId = 'qingfeng_town';
    const modOffRes = interactNpcForQuest(state, 'npc_test_mod_b2', 'q_test_talk_b2_mod');
    assert.equal(modOffRes.ok, false);
    assert.equal(modOffRes.advanced, false);
  });

  it('B-3: prevents repeated talk from overflowing required count or re-completing claimed quest', () => {
    registerTempQuest({
      id: 'q_test_talk_b3',
      title: '两次虚心请教',
      type: 'side',
      giverNpcId: 'npc_village_chief',
      description: '向铁柱师傅请教两次锻造要诀',
      objectives: [{ type: 'talk', targetId: 'npc_village_smith', targetName: '请教铁柱师傅', required: 2 }],
      rewards: { copper: 80 },
    });

    const state = createInitialGameState('请教侠B3', { now: 1_765_000_000_000 });
    acceptQuest(state, 'q_test_talk_b3');

    assert.equal(interactNpcForQuest(state, 'npc_village_smith', 'q_test_talk_b3').ok, true);
    assert.equal(state.quests['q_test_talk_b3']?.progress[0], 1);
    assert.equal(state.quests['q_test_talk_b3']?.status, 'active');

    assert.equal(interactNpcForQuest(state, 'npc_village_smith', 'q_test_talk_b3').ok, true);
    assert.equal(state.quests['q_test_talk_b3']?.progress[0], 2);
    assert.equal(state.quests['q_test_talk_b3']?.status, 'completed');

    // Repeating after completion must NOT increment past required or succeed
    const extraRes = interactNpcForQuest(state, 'npc_village_smith', 'q_test_talk_b3');
    assert.equal(extraRes.ok, false);
    assert.equal(extraRes.advanced, false);
    assert.equal(state.quests['q_test_talk_b3']?.progress[0], 2);

    // Repeating raw notifyQuestEvent must also clamp cleanly
    notifyQuestEvent(state, { type: 'talk', npcId: 'npc_village_smith', questId: 'q_test_talk_b3' });
    assert.equal(state.quests['q_test_talk_b3']?.progress[0], 2);
  });

  it('B-4: isolates multiple active quests referencing the same NPC via explicit questId binding', () => {
    registerTempQuest({
      id: 'q_test_talk_b4_alpha',
      title: '同NPC任务甲',
      type: 'side',
      giverNpcId: 'npc_village_chief',
      description: '任务甲与村长交谈',
      objectives: [{ type: 'talk', targetId: 'npc_village_chief', targetName: '交谈甲', required: 1 }],
      rewards: { copper: 30 },
    });
    registerTempQuest({
      id: 'q_test_talk_b4_beta',
      title: '同NPC任务乙',
      type: 'side',
      giverNpcId: 'npc_village_chief',
      description: '任务乙与村长交谈',
      objectives: [{ type: 'talk', targetId: 'npc_village_chief', targetName: '交谈乙', required: 1 }],
      rewards: { copper: 40 },
    });

    const state = createInitialGameState('双任侠B4', { now: 1_765_000_000_000 });
    acceptQuest(state, 'q_test_talk_b4_alpha');
    acceptQuest(state, 'q_test_talk_b4_beta');

    assert.equal(getNpcQuestTalkActions(state, 'npc_village_chief').length, 2);

    const resAlpha = interactNpcForQuest(state, 'npc_village_chief', 'q_test_talk_b4_alpha');
    assert.equal(resAlpha.ok, true);
    assert.equal(state.quests['q_test_talk_b4_alpha']?.status, 'completed');
    assert.equal(state.quests['q_test_talk_b4_beta']?.progress[0], 0);
    assert.equal(state.quests['q_test_talk_b4_beta']?.status, 'active');
  });

  it('B-5: resolveQuestDestination navigates to NPC map cleanly without advancing talk, and WorldMapView renders explicit talk button without auto-completing', () => {
    registerTempQuest({
      id: 'q_test_talk_b5',
      title: '导航前往清风镇交谈',
      type: 'side',
      giverNpcId: 'npc_village_chief',
      description: '前往清风镇找沈教头交谈',
      objectives: [{ type: 'talk', targetId: 'npc_qingfeng_master', targetName: '与沈教头交谈', required: 1 }],
      rewards: { copper: 50 },
    });

    const state = createInitialGameState('导航侠B5', { now: 1_765_000_000_000 });
    acceptQuest(state, 'q_test_talk_b5');

    // Before qingfeng_town unlocked -> mapLocked true
    const lockedDest = resolveQuestDestination(state, 'q_test_talk_b5');
    assert.equal(lockedDest?.tab, 'map');
    assert.equal(lockedDest?.mapId, 'qingfeng_town');
    assert.equal(lockedDest?.npcId, 'npc_qingfeng_master');
    assert.equal(lockedDest?.mapLocked, true);
    assert.equal(state.quests['q_test_talk_b5']?.progress[0], 0);

    // Unlock and travel to qingfeng_town -> still 0 until explicit interaction
    state.unlockedMaps.push('qingfeng_town');
    const unlockedDest = resolveQuestDestination(state, 'q_test_talk_b5');
    assert.equal(unlockedDest?.tab, 'map');
    assert.equal(unlockedDest?.mapId, 'qingfeng_town');
    assert.equal(unlockedDest?.npcId, 'npc_qingfeng_master');
    assert.equal(unlockedDest?.mapLocked, false);

    state.currentMapId = 'qingfeng_town';
    const html = renderToStaticMarkup(
      React.createElement(WorldMapView, {
        state,
        stats: computeDerivedStats(state),
        preferredNpcId: unlockedDest?.npcId,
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
        onTalkQuestNpc: (npcId, qId) => interactNpcForQuest(state, npcId, qId),
      })
    );
    assert.ok(html.includes('任务交谈'));
    assert.ok(html.includes('交谈推进'));
    // Rendering & displaying greeting MUST NOT advance quest progress
    assert.equal(state.quests['q_test_talk_b5']?.progress[0], 0);
  });

  it('B-6: gather_handin exploration action never triggers or double-counts talk objectives', () => {
    registerTempQuest({
      id: 'q_test_talk_b6',
      title: '石林虎对话与交付隔离验证',
      type: 'side',
      giverNpcId: 'npc_stone_hunter',
      modId: 'perfect_zhetian',
      description: '验证 gather_handin 不误触 talk',
      objectives: [{ type: 'talk', targetId: 'npc_stone_hunter', targetName: '与石林虎交谈', required: 1 }],
      rewards: { copper: 50 },
    });

    const state = createInitialGameState('隔离侠B6', { now: 1_765_000_000_000 });
    toggleModPack(state, 'perfect_zhetian', true);
    state.stage = 'immortal';
    state.spiritRoot.awakened = true;
    state.realmIndex = 13;
    state.unlockedMaps.push('crimson_mountain', 'stone_village');
    state.currentMapId = 'stone_village';
    state.lore.plotFlags.push('flag_v1_sv_chief_briefed');
    state.exploration.completedNodes.push('node_sv_chief_talk');
    addItemToInventory(state, 'mat_ironheart_wood', 3);
    addItemToInventory(state, 'mat_obsidian_edge', 3);

    assert.equal(acceptQuest(state, 'q_test_talk_b6'), true);
    const handinRes = interactNpcForExploration(state, 'npc_stone_hunter', 'node_sv_side_hunter_prep', 'handin_items');
    assert.equal(handinRes.ok, true);
    // gather_handin completed exploration node, NOT talk objective
    assert.equal(state.quests['q_test_talk_b6']?.progress[0], 0);
    assert.equal(state.quests['q_test_talk_b6']?.status, 'active');
  });

  it('B-7: handles composite talk + gather objectives independently without premature completion', () => {
    registerTempQuest({
      id: 'q_test_talk_b7',
      title: '问询与备药组合任务',
      type: 'side',
      giverNpcId: 'npc_village_chief',
      description: '先与铁柱师傅交谈，再备齐 2 份止血草',
      objectives: [
        { type: 'talk', targetId: 'npc_village_smith', targetName: '与铁柱师傅交谈', required: 1 },
        { type: 'gather', targetId: 'herb_blood_grass', targetName: '收集止血草', required: 2 },
      ],
      rewards: { copper: 120 },
    });

    const state = createInitialGameState('组合侠B7', { now: 1_765_000_000_000 });
    acceptQuest(state, 'q_test_talk_b7');

    assert.equal(interactNpcForQuest(state, 'npc_village_smith', 'q_test_talk_b7').ok, true);
    assert.equal(state.quests['q_test_talk_b7']?.progress[0], 1);
    assert.equal(state.quests['q_test_talk_b7']?.progress[1], 0);
    assert.equal(state.quests['q_test_talk_b7']?.status, 'active');

    addItemToInventory(state, 'herb_blood_grass', 2);
    syncQuestProgress(state);
    assert.equal(state.quests['q_test_talk_b7']?.status, 'completed');

    assert.equal(claimQuestReward(state, 'q_test_talk_b7').ok, true);
    assert.equal(state.quests['q_test_talk_b7']?.status, 'claimed');
  });

  it('B-8 & B-9: persists talk progress cleanly across WDCS1 round-trip and never auto-completes talk offline', () => {
    registerTempQuest({
      id: 'q_test_talk_b8',
      title: '两轮谈话持久化测试',
      type: 'side',
      giverNpcId: 'npc_village_chief',
      description: '与林村长交谈两次',
      objectives: [{ type: 'talk', targetId: 'npc_village_chief', targetName: '与林村长交谈', required: 2 }],
      rewards: { copper: 90 },
    });

    const state = createInitialGameState('存档侠B8', { now: 1_765_000_000_000 });
    acceptQuest(state, 'q_test_talk_b8');
    assert.equal(interactNpcForQuest(state, 'npc_village_chief', 'q_test_talk_b8').ok, true);
    assert.equal(state.quests['q_test_talk_b8']?.progress[0], 1);

    // Offline settlement MUST NOT auto-complete talk
    calculateAndApplyOfflineProgress(state, 3600, { now: Date.now(), rng: makeSeededRng() });
    syncQuestProgress(state);
    assert.equal(state.quests['q_test_talk_b8']?.progress[0], 1);
    assert.equal(state.quests['q_test_talk_b8']?.status, 'active');

    // WDCS1 round-trip preserves exact 1/2 talk progress, and second online talk completes it
    const token = exportEncryptedSave(state, Date.now());
    const imported = importEncryptedSave(token, Date.now());
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.equal(imported.state.quests['q_test_talk_b8']?.progress[0], 1);
      assert.equal(imported.state.quests['q_test_talk_b8']?.status, 'active');
      assert.equal(
        interactNpcForQuest(imported.state, 'npc_village_chief', 'q_test_talk_b8').ok,
        true
      );
      assert.equal(imported.state.quests['q_test_talk_b8']?.progress[0], 2);
      assert.equal(imported.state.quests['q_test_talk_b8']?.status, 'completed');
    }
  });
});
