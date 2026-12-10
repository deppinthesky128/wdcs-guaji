import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  createGuardedStateActionExecutor,
  executeInvestigateNodeTransaction,
  executeNpcExplorationTransaction,
  executeStartTimedExplorationTransaction,
  executeTalkQuestNpcTransaction,
} from './systems/appActionTransaction';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  interactNpcForExploration,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { VOLUME12_ALL_MAP_IDS } from './data/volume12WorldData';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  autoOfferMainQuests,
  catchUpOwnedPetsToPlayerLevel,
  checkAndGrantAchievements,
  checkAndGrantPets,
  grantActivePetXp,
  grantActivePetXpFromKill,
  grantPlayerXp,
  interactNpcForQuest,
  notifyQuestEvent,
  setActivePet,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  createInitialGameState,
  loadSaveSlot,
  setActiveSlotSession,
  trySaveGameToSlot,
} from './systems/saveSystem';
import {
  checkGlobalSaveWriteAccess,
  checkGlobalStateMutationAllowed,
  enterVolume12,
  settleV12CorruptionExposure,
} from './systems/volume12System';
import { GameState } from './types';

const BASE_NOW = 1_760_000_000_000;

function installMockStorage(options?: {
  onSetItem?: (key: string, value: string, store: Map<string, string>) => void;
}): Map<string, string> {
  const store = new Map<string, string>();
  const mockStorage = {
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
      options?.onSetItem?.(key, String(value), store);
      store.set(key, String(value));
    },
  };
  Object.defineProperty(globalThis, 'localStorage', {
    value: mockStorage,
    configurable: true,
    writable: true,
  });
  return store;
}

/**
 * Prepares a clean, unlocked Mod-enabled save with V1-V11 NPC maps unlocked,
 * active V11 talk quest, owned active pet, and V12 entered so we can either test
 * normal unlocked operations OR legitimately trigger online-100 corruption_ending.
 */
function prepareNormalV12EnteredState(now = BASE_NOW): GameState {
  const s = createInitialGameState('测试道友', { now: now - 300_000 });
  s.createdAt = now - 300_000;
  s.lastSavedAt = now - 60_000;
  toggleModPack(s, 'perfect_zhetian', true);
  s.stage = 'immortal';
  s.realmIndex = 29;
  s.level = 120;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  s.xp = 0;
  for (const mapId of ['stone_village', 'v11_above_sanctuary_anchor', VOLUME12_ALL_MAP_IDS[0]]) {
    if (!s.unlockedMaps.includes(mapId)) {
      s.unlockedMaps.push(mapId);
    }
  }
  // Ensure an active pet exists for pet XP tests (below player level so XP/leveling is observable)
  s.pets.owned.pet_bamboo_hound = {
    id: 'pet_bamboo_hound',
    level: 10,
    xp: 0n,
    stageTier: 1,
  };
  setActivePet(s, 'pet_bamboo_hound');

  // Mark V1 prologue quest claimed so stone_village exploration prereqs are satisfied
  s.quests['q_mod_v1_0_relic'] = { questId: 'q_mod_v1_0_relic', status: 'claimed', progress: [1, 1] };
  grantPlotFlag(s, 'flag_v1_relic_resonance');
  // Accept V11 talk quest (bypassing V11 prereqs only to prepare the pre-lock save fixture)
  acceptQuest(s, 'q_v11_ch1_01_enter_ember', { bypassPrereqs: true });
  // Enter V12 legitimately
  const enterRes = enterVolume12(s, now - 30_000);
  assert.equal(enterRes.ok, true, `enterVolume12 should succeed: ${enterRes.message}`);

  // Remove starter quest q_main_1_first_weapon AFTER enterVolume12 so acceptQuest/autoOfferMainQuests have a real target
  delete s.quests['q_main_1_first_weapon'];
  s.currentMapId = VOLUME12_ALL_MAP_IDS[0];
  return s;
}

/**
 * Generates a legitimate, authoritative online-100 `corruption_ending` locked save
 * strictly through `settleV12CorruptionExposure` (never fabricating a single flag or endingLocked).
 */
function createLegitimateOnlineCorruptionEndingState(options?: {
  now?: number;
  targetMapAfterLock?: string;
  preAddWillowIncense?: boolean;
  preAddTimedNode?: boolean;
}): GameState {
  const now = options?.now ?? BASE_NOW;
  const s = prepareNormalV12EnteredState(now);
  if (options?.preAddWillowIncense) {
    addItemToInventory(s, 'item_willow_incense', 1);
  }
  if (options?.preAddTimedNode) {
    s.exploration = s.exploration ?? {
      completedNodes: [],
      discoveredMaps: [],
      puzzles: {},
      secretRealmEncounters: {},
      activeTimers: {},
      npcDialogueTokens: [],
      repeatablePatrols: {},
    };
    s.exploration.activeTimers = {
      node_sv_cauldron_baptism: {
        nodeId: 'node_sv_cauldron_baptism',
        startedAt: now - 10_000,
        durationSec: 600,
        elapsedSec: 590,
      },
    };
  }

  // Trigger genuine online-100 bad ending through production settlement chain
  s.currentMapId = VOLUME12_ALL_MAP_IDS[0];
  s.volume12!.v12Corruption = 95;
  const settled = settleV12CorruptionExposure(s, 3600, VOLUME12_ALL_MAP_IDS[0], {
    now,
    isOffline: false,
  });
  assert.equal(settled.terminalTriggered, true, 'Online corruption 100 must trigger terminal lock');
  assert.equal(s.volume12?.endingReached, 'corruption_ending');
  assert.equal(s.volume12?.endingLocked, true);
  assert.equal(s.volume12?.badEndingEvidence?.kind, 'online_corruption_100');

  // Optionally simulate a locked save whose currentMapId is on a non-V12 NPC map
  if (options?.targetMapAfterLock) {
    s.currentMapId = options.targetMapAfterLock;
  }

  // Verify global read-only gate is active
  const gate = checkGlobalSaveWriteAccess(s, now + 1000, '夹具校验');
  assert.equal(gate.allowed, false);
  assert.equal(gate.lockedByBadEnding, true);
  assert.equal(gate.status, 'TERMINAL_LOCKED');
  return s;
}

describe('Stage XII-BATCH3-3A4-4-R1: P1-01 全局只读门禁定向修复回归测试', () => {
  it('A. NPC 探索：锁定态下 grant_item / complete_dialogue / handin_items 与 tickExplorationTimers 全拦截且零状态变更；正常档仍可完成', () => {
    // 1. Locked: grant_item
    const lockedGrant = createLegitimateOnlineCorruptionEndingState({
      targetMapAfterLock: 'stone_village',
    });
    const snapGrant = structuredClone(lockedGrant);
    const resGrant = interactNpcForExploration(
      lockedGrant,
      'npc_shi_yunfeng',
      'node_sv_willow_core',
      'grant_item'
    );
    assert.equal(resGrant.ok, false);
    assert.equal(getItemCount(lockedGrant, 'item_willow_incense'), 0);
    assert.deepEqual(lockedGrant, snapGrant);

    // 2. Locked: complete_dialogue
    const lockedDlg = createLegitimateOnlineCorruptionEndingState({
      targetMapAfterLock: 'stone_village',
    });
    const snapDlg = structuredClone(lockedDlg);
    const resDlg = interactNpcForExploration(
      lockedDlg,
      'npc_shi_yunfeng',
      'node_sv_chief_talk',
      'complete_dialogue'
    );
    assert.equal(resDlg.ok, false);
    assert.equal(lockedDlg.exploration?.completedNodes.includes('node_sv_chief_talk'), false);
    assert.deepEqual(lockedDlg, snapDlg);

    // 3. Locked: handin_items
    const lockedHandin = createLegitimateOnlineCorruptionEndingState({
      targetMapAfterLock: 'stone_village',
      preAddWillowIncense: true,
    });
    const snapHandin = structuredClone(lockedHandin);
    const resHandin = interactNpcForExploration(
      lockedHandin,
      'npc_charred_willow',
      'node_sv_willow_core',
      'handin_items'
    );
    assert.equal(resHandin.ok, false);
    assert.equal(getItemCount(lockedHandin, 'item_willow_incense'), 1);
    assert.equal(lockedHandin.exploration?.completedNodes.includes('node_sv_willow_core'), false);
    assert.deepEqual(lockedHandin, snapHandin);

    // 4. Locked: tickExplorationTimers
    const lockedTimer = createLegitimateOnlineCorruptionEndingState({
      targetMapAfterLock: 'stone_village',
      preAddTimedNode: true,
    });
    const snapTimer = structuredClone(lockedTimer);
    const completed = tickExplorationTimers(lockedTimer, 100);
    assert.deepEqual(completed, []);
    assert.deepEqual(lockedTimer, snapTimer);

    // 5. Normal unlocked save: all three NPC exploration paths work cleanly
    const normal = prepareNormalV12EnteredState(BASE_NOW);
    normal.currentMapId = 'stone_village';
    const normDlg = interactNpcForExploration(
      normal,
      'npc_shi_yunfeng',
      'node_sv_chief_talk',
      'complete_dialogue'
    );
    assert.equal(normDlg.ok, true, normDlg.message);
    assert.equal(normal.exploration?.completedNodes.includes('node_sv_chief_talk'), true);

    const normGrant = interactNpcForExploration(
      normal,
      'npc_shi_yunfeng',
      'node_sv_willow_core',
      'grant_item'
    );
    assert.equal(normGrant.ok, true, normGrant.message);
    assert.equal(getItemCount(normal, 'item_willow_incense'), 1);

    const normHandin = interactNpcForExploration(
      normal,
      'npc_charred_willow',
      'node_sv_willow_core',
      'handin_items'
    );
    assert.equal(normHandin.ok, true, normHandin.message);
    assert.equal(getItemCount(normal, 'item_willow_incense'), 0);
    assert.equal(normal.exploration?.completedNodes.includes('node_sv_willow_core'), true);
  });

  it('B. NPC 任务：锁定态下 interactNpcForQuest / acceptQuest / autoOfferMainQuests 及同步入口全拦截且零状态变更；正常档仍正常', () => {
    const locked = createLegitimateOnlineCorruptionEndingState({
      targetMapAfterLock: 'v11_above_sanctuary_anchor',
    });
    const snap = structuredClone(locked);

    // 1. interactNpcForQuest (both npc_v11_shen_yan and npc_v11_ning_wei which grants clue+flag)
    const talkRes1 = interactNpcForQuest(locked, 'npc_v11_shen_yan', 'q_v11_ch1_01_enter_ember');
    assert.equal(talkRes1.ok, false);
    assert.equal(talkRes1.advanced, false);
    assert.deepEqual(locked, snap);

    const talkRes2 = interactNpcForQuest(locked, 'npc_v11_ning_wei', 'q_v11_ch1_01_enter_ember');
    assert.equal(talkRes2.ok, false);
    assert.equal(talkRes2.advanced, false);
    assert.equal(locked.lore.discoveredClues.includes('clue_xi_m01_ember_cataclysm'), false);
    assert.equal(locked.lore.plotFlags.includes('flag_xi_clue_m01_ember'), false);
    assert.deepEqual(locked, snap);

    // 2. acceptQuest (both regular and bypassPrereqs)
    assert.equal(acceptQuest(locked, 'q_main_1_first_weapon'), false);
    assert.equal(acceptQuest(locked, 'q_main_1_first_weapon', { bypassPrereqs: true }), false);
    assert.equal(locked.quests['q_main_1_first_weapon'], undefined);
    assert.deepEqual(locked, snap);

    // 3. autoOfferMainQuests
    assert.equal(autoOfferMainQuests(locked), 0);
    assert.deepEqual(locked, snap);

    // 4. Adjacent sync/grant helpers in questSystem
    syncUnlockedMaps(locked);
    syncQuestProgress(locked);
    checkAndGrantAchievements(locked);
    checkAndGrantPets(locked);
    assert.deepEqual(locked, snap);

    // 5. Normal unlocked save: interactNpcForQuest, acceptQuest, autoOfferMainQuests all succeed
    const normal = prepareNormalV12EnteredState(BASE_NOW);
    normal.currentMapId = 'v11_above_sanctuary_anchor';
    const normTalk = interactNpcForQuest(normal, 'npc_v11_ning_wei', 'q_v11_ch1_01_enter_ember');
    assert.equal(normTalk.ok, true, normTalk.message);
    assert.equal(normTalk.advanced, true);
    assert.equal(normal.quests['q_v11_ch1_01_enter_ember'].progress[3], 1);
    assert.equal(normal.lore.discoveredClues.includes('clue_xi_m01_ember_cataclysm'), true);
    assert.equal(normal.lore.plotFlags.includes('flag_xi_clue_m01_ember'), true);

    assert.equal(acceptQuest(normal, 'q_main_1_first_weapon'), true);
    assert.ok(normal.quests['q_main_1_first_weapon']);

    delete normal.quests['q_main_1_first_weapon'];
    const offered = autoOfferMainQuests(normal);
    assert.ok(offered >= 1, 'autoOfferMainQuests should offer available main quests on normal save');
    assert.ok(normal.quests['q_main_1_first_weapon']);
  });

  it('C. 任务事件与经验：锁定态下 notifyQuestEvent / grantPlayerXp / grantActivePetXp 全拦截且零状态变更；正常档仍正常', () => {
    const locked = createLegitimateOnlineCorruptionEndingState({
      targetMapAfterLock: 'v11_above_sanctuary_anchor',
    });
    // Pre-give pet overflow XP before locking? No, test catchUpOwnedPetsToPlayerLevel directly on locked state
    const snap = structuredClone(locked);

    // 1. notifyQuestEvent
    notifyQuestEvent(locked, {
      type: 'talk',
      npcId: 'npc_v11_shen_yan',
      questId: 'q_v11_ch1_01_enter_ember',
    });
    notifyQuestEvent(locked, {
      type: 'explore',
      nodeId: 'node_xi_m01_arrival_survey',
    });
    assert.deepEqual(locked, snap);

    // 2. grantPlayerXp
    const levels = grantPlayerXp(locked, 10_000_000);
    assert.equal(levels, 0);
    assert.deepEqual(locked, snap);

    // 3. grantActivePetXp & grantActivePetXpFromKill & catchUpOwnedPetsToPlayerLevel
    const petRes1 = grantActivePetXp(locked, 50_000, 10);
    assert.equal(petRes1.petId, null);
    assert.equal(petRes1.xpGained, 0);
    assert.equal(petRes1.xpGainedBigInt, 0n);
    assert.equal(petRes1.levelsGained, 0);
    assert.deepEqual(locked, snap);

    const petRes2 = grantActivePetXpFromKill(locked, null, 50_000, 10);
    assert.equal(petRes2.xpGained, 0);
    assert.equal(petRes2.levelsGained, 0);
    assert.deepEqual(locked, snap);

    const catchUpRes = catchUpOwnedPetsToPlayerLevel(locked);
    assert.equal(catchUpRes.petsUpdated, 0);
    assert.equal(catchUpRes.totalLevelsGained, 0);
    assert.deepEqual(locked, snap);

    // 4. Normal unlocked save: notifyQuestEvent, grantPlayerXp, grantActivePetXp all work cleanly
    const normal = prepareNormalV12EnteredState(BASE_NOW);
    notifyQuestEvent(normal, {
      type: 'talk',
      npcId: 'npc_v11_shen_yan',
      questId: 'q_v11_ch1_01_enter_ember',
    });
    assert.equal(normal.quests['q_v11_ch1_01_enter_ember'].progress[2], 1);

    const beforeLv = normal.level;
    const beforeAttr = normal.unspentAttrPoints;
    const gainedLv = grantPlayerXp(normal, 10_000_000);
    assert.ok(gainedLv > 0, 'Normal save should level up from grantPlayerXp');
    assert.equal(normal.level, beforeLv + gainedLv);
    assert.equal(normal.unspentAttrPoints, beforeAttr + gainedLv * 3);

    const beforePetLv = normal.pets.owned.pet_bamboo_hound.level;
    const normPetRes = grantActivePetXp(normal, 50_000, 10);
    assert.equal(normPetRes.petId, 'pet_bamboo_hound');
    assert.ok(normPetRes.xpGainedBigInt > 0n);
    assert.ok(
      normal.pets.owned.pet_bamboo_hound.level > beforePetLv ||
        BigInt(normal.pets.owned.pet_bamboo_hound.xp ?? 0n) > 0n
    );
  });

  it('D. App UI 提交路径：锁定态下 handleNpcExplorationAction / handleTalkQuestNpc / handleInvestigateNode / handleStartTimedExploration 不更新 ref/React/地图/存档；正常档可自动切图并完成', () => {
    // Harness simulating App.tsx latestStateRef + setGameState + persistIfFormal + applyStateAction
    const makeHarness = (initial: GameState, now: number) => {
      let latestRef = initial;
      let reactState = initial;
      let reactSetCount = 0;
      let persistCount = 0;
      const toasts: string[] = [];

      const runAction = createGuardedStateActionExecutor({
        getLatestState: () => latestRef,
        setLatestState: (next) => {
          latestRef = next;
        },
        setReactState: (next) => {
          reactState = next;
          reactSetCount += 1;
        },
        persistIfFormal: (st, opts) => {
          persistCount += 1;
          return { ok: true, updatedLastSavedAt: opts?.now ?? now };
        },
        showToast: (msg) => {
          toasts.push(msg);
        },
        getNow: () => now,
      });

      return {
        runAction,
        getLatest: () => latestRef,
        getReact: () => reactState,
        getReactSetCount: () => reactSetCount,
        getPersistCount: () => persistCount,
        toasts,
      };
    };

    // 1. Locked save on a DIFFERENT map (auto-travel must NOT happen!)
    const lockedOtherMap = createLegitimateOnlineCorruptionEndingState({
      targetMapAfterLock: VOLUME12_ALL_MAP_IDS[0],
    });
    const snapOther = structuredClone(lockedOtherMap);
    const hLocked1 = makeHarness(lockedOtherMap, BASE_NOW + 2000);

    const rExp1 = executeNpcExplorationTransaction(
      hLocked1.runAction,
      'npc_shi_yunfeng',
      'node_sv_willow_core',
      'grant_item'
    );
    assert.equal(rExp1.ok, false);
    assert.equal(rExp1.blockedByReadOnly, true);

    const rQuest1 = executeTalkQuestNpcTransaction(
      hLocked1.runAction,
      'npc_v11_ning_wei',
      'q_v11_ch1_01_enter_ember'
    );
    assert.equal(rQuest1.ok, false);
    assert.equal(rQuest1.advanced, false);
    assert.equal(rQuest1.blockedByReadOnly, true);

    const rInv1 = executeInvestigateNodeTransaction(hLocked1.runAction, 'node_sv_chief_talk');
    assert.equal(rInv1.ok, false);
    assert.equal(rInv1.blockedByReadOnly, true);

    const rTimed1 = executeStartTimedExplorationTransaction(
      hLocked1.runAction,
      'node_sv_cauldron_baptism'
    );
    assert.equal(rTimed1.ok, false);
    assert.equal(rTimed1.blockedByReadOnly, true);

    assert.equal(hLocked1.getReactSetCount(), 0);
    assert.equal(hLocked1.getPersistCount(), 0);
    assert.equal(hLocked1.getLatest(), lockedOtherMap);
    assert.equal(hLocked1.getReact(), lockedOtherMap);
    assert.deepEqual(hLocked1.getLatest(), snapOther);
    assert.equal(hLocked1.getLatest().currentMapId, VOLUME12_ALL_MAP_IDS[0]);

    // 2. Locked save ALREADY on the NPC map (stone_village / v11_above_sanctuary_anchor)
    const lockedSameMap = createLegitimateOnlineCorruptionEndingState({
      targetMapAfterLock: 'stone_village',
    });
    const snapSame = structuredClone(lockedSameMap);
    const hLocked2 = makeHarness(lockedSameMap, BASE_NOW + 3000);
    const rExp2 = executeNpcExplorationTransaction(
      hLocked2.runAction,
      'npc_shi_yunfeng',
      'node_sv_chief_talk',
      'complete_dialogue'
    );
    assert.equal(rExp2.ok, false);
    assert.equal(rExp2.blockedByReadOnly, true);
    assert.equal(hLocked2.getReactSetCount(), 0);
    assert.equal(hLocked2.getPersistCount(), 0);
    assert.deepEqual(hLocked2.getLatest(), snapSame);

    // 3. Normal unlocked save starting on V12 map: auto-travels to NPC map and commits!
    const normal = prepareNormalV12EnteredState(BASE_NOW);
    normal.exploration = normal.exploration ?? {
      completedNodes: [],
      discoveredMaps: [],
      puzzles: {},
      secretRealmEncounters: {},
      activeTimers: {},
      npcDialogueTokens: [],
      repeatablePatrols: {},
    };
    normal.exploration.completedNodes.push('node_sv_chief_talk');
    const hNormal = makeHarness(normal, BASE_NOW + 4000);

    const rNormExp = executeNpcExplorationTransaction(
      hNormal.runAction,
      'npc_shi_yunfeng',
      'node_sv_willow_core',
      'grant_item'
    );
    assert.equal(rNormExp.ok, true, rNormExp.message);
    assert.equal(hNormal.getLatest().currentMapId, 'stone_village');
    assert.equal(getItemCount(hNormal.getLatest(), 'item_willow_incense'), 1);
    assert.equal(hNormal.getReactSetCount(), 1);
    assert.equal(hNormal.getPersistCount(), 1);

    const rNormQuest = executeTalkQuestNpcTransaction(
      hNormal.runAction,
      'npc_v11_ning_wei',
      'q_v11_ch1_01_enter_ember'
    );
    assert.equal(rNormQuest.ok, true, rNormQuest.message);
    assert.equal(rNormQuest.advanced, true);
    assert.equal(hNormal.getLatest().currentMapId, 'v11_above_sanctuary_anchor');
    assert.equal(hNormal.getLatest().quests['q_v11_ch1_01_enter_ember'].progress[3], 1);
    assert.equal(hNormal.getReactSetCount(), 2);
    assert.equal(hNormal.getPersistCount(), 2);
  });

  it('E. 终局持久化失败边界（terminalPersisted === false）：内存全局只读拒绝一切 NPC/任务/经验修改，重试落盘后状态无污染', () => {
    let failWrites = false;
    installMockStorage({
      onSetItem: () => {
        if (failWrites) {
          throw new Error('QuotaExceededError: simulated disk full');
        }
      },
    });

    // Step 1: Save a valid pre-lock state into slot_1 on disk
    const preLock = prepareNormalV12EnteredState(BASE_NOW);
    preLock.volume12!.v12Corruption = 95;
    setActiveSlotSession({ slotId: 'slot_1', expectedSaveId: preLock.saveId, sessionEpoch: 1 });
    const initSave = trySaveGameToSlot('slot_1', preLock, { now: BASE_NOW });
    assert.equal(initSave.ok, true);

    // Step 2: Simulate storage failure during first-time online-100 terminal transition
    failWrites = true;
    let latestRef = structuredClone(preLock);
    let reactState = latestRef;
    let terminalPersisted = true;
    let persistAttempts = 0;

    const runAction = createGuardedStateActionExecutor({
      getLatestState: () => latestRef,
      setLatestState: (next) => {
        latestRef = next;
      },
      setReactState: (next) => {
        reactState = next;
      },
      persistIfFormal: (st, opts) => {
        persistAttempts += 1;
        return trySaveGameToSlot('slot_1', st, { now: opts?.now ?? BASE_NOW + 10_000 });
      },
      showToast: () => {},
      getNow: () => BASE_NOW + 10_000,
      onTerminalPersistResult: (res) => {
        terminalPersisted = res.ok;
      },
    });

    // Trigger online-100 inside guarded action -> Stage B attempts persist and fails (terminalPersisted = false)
    const triggered = runAction((draft) => {
      const res = settleV12CorruptionExposure(draft, 3600, VOLUME12_ALL_MAP_IDS[0], {
        now: BASE_NOW + 10_000,
        isOffline: false,
      });
      assert.equal(res.terminalTriggered, true);
    });
    assert.equal(triggered, true);
    assert.equal(terminalPersisted, false, 'Initial terminal persistence should have failed');
    assert.equal(persistAttempts, 1);
    assert.equal(latestRef.volume12?.endingReached, 'corruption_ending');
    assert.equal(latestRef.volume12?.endingLocked, true);

    const pendingSnap = structuredClone(latestRef);
    const persistAttemptsBeforeBlocked = persistAttempts;

    // Step 3: While terminalPersisted === false, attempt NPC exploration, NPC quest, acceptQuest, XP, pet XP
    const rNpcExp = executeNpcExplorationTransaction(
      runAction,
      'npc_shi_yunfeng',
      'node_sv_willow_core',
      'grant_item'
    );
    assert.equal(rNpcExp.ok, false);
    assert.equal(rNpcExp.blockedByReadOnly, true);

    const rNpcQuest = executeTalkQuestNpcTransaction(
      runAction,
      'npc_v11_ning_wei',
      'q_v11_ch1_01_enter_ember'
    );
    assert.equal(rNpcQuest.ok, false);
    assert.equal(rNpcQuest.advanced, false);
    assert.equal(rNpcQuest.blockedByReadOnly, true);

    assert.equal(acceptQuest(latestRef, 'q_main_1_first_weapon', { bypassPrereqs: true }), false);
    assert.equal(autoOfferMainQuests(latestRef), 0);
    assert.equal(grantPlayerXp(latestRef, 5_000_000), 0);
    assert.equal(grantActivePetXp(latestRef, 50_000, 5).xpGained, 0);

    // Zero in-memory mutation & zero extra persist calls!
    assert.equal(persistAttempts, persistAttemptsBeforeBlocked);
    assert.deepEqual(latestRef, pendingSnap);
    assert.deepEqual(reactState, pendingSnap);

    // Step 4: Disk recovers -> retry terminal persistence -> reloaded state is clean & unpolluted
    failWrites = false;
    const retryRes = trySaveGameToSlot('slot_1', latestRef, { now: BASE_NOW + 20_000 });
    assert.equal(retryRes.ok, true, retryRes.ok ? '' : retryRes.reason);

    const reloaded = loadSaveSlot('slot_1', BASE_NOW + 30_000);
    assert.equal(reloaded.ok, true);
    assert.equal(reloaded.kind, 'TERMINAL_LOCKED_WITH_STATE');
    if (reloaded.ok) {
      assert.equal(reloaded.state.volume12?.endingReached, 'corruption_ending');
      assert.equal(reloaded.state.volume12?.endingLocked, true);
      assert.equal(getItemCount(reloaded.state, 'item_willow_incense'), 0);
      assert.equal(reloaded.state.quests['q_main_1_first_weapon'], undefined);
      assert.equal(reloaded.state.quests['q_v11_ch1_01_enter_ember'].progress[3], 0);
      assert.equal(reloaded.state.level, pendingSnap.level);
      assert.equal(reloaded.state.xp, pendingSnap.xp);
      assert.equal(
        reloaded.state.pets.owned.pet_bamboo_hound.level,
        pendingSnap.pets.owned.pet_bamboo_hound.level
      );
      assert.equal(reloaded.state.currentMapId, VOLUME12_ALL_MAP_IDS[0]);
    }
  });

  it('F. 状态零修改与门禁归一化幂等：在合法已锁定存档上反复调用全局只读门禁不产生任何意外状态差异', () => {
    const locked = createLegitimateOnlineCorruptionEndingState({
      targetMapAfterLock: 'stone_village',
    });
    const before = structuredClone(locked);

    const g1 = checkGlobalSaveWriteAccess(locked, BASE_NOW + 5000, '只读核验1');
    const g2 = checkGlobalStateMutationAllowed(locked, '只读核验2', BASE_NOW + 6000);
    const g3 = checkGlobalStateMutationAllowed(locked, '只读核验3');

    assert.equal(g1.allowed, false);
    assert.equal(g2.allowed, false);
    assert.equal(g3.allowed, false);
    assert.deepEqual(locked, before);
  });
});
