import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import { Volume12View } from '../components/Volume12View';
import { WorldMapView } from '../components/WorldMapView';
import { VOLUME11_MAIN_MAP_CHAIN } from './data/aboveHeavensWorldData';
import { ENDGAME_MONSTERS } from './data/endgameBossData';
import { EXPLORATION_NODES, VOLUME12_ALL_MAP_IDS as EXP_V12_IDS } from './data/explorationData';
import { REALM_BALANCE_BENCHMARKS } from './data/globalBalanceData';
import { ITEMS } from './data/items';
import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import {
  VOLUME12_ACHIEVEMENTS,
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_BUFFER_MAP_IDS,
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_DARK_ALTAR_MAP_IDS,
  VOLUME12_EMPEROR_TOMB_MAP_IDS,
  VOLUME12_FOUR_POLES_MAP_IDS,
  VOLUME12_GATHERING_ACTIONS,
  VOLUME12_HISTORICAL_CLUES,
  VOLUME12_ITEMS,
  VOLUME12_MAINLINE_MAP_IDS,
  VOLUME12_MAPS,
  VOLUME12_MONSTERS,
  VOLUME12_NETHERWORLD_MAP_IDS,
  VOLUME12_NODES,
  VOLUME12_NPCS,
  VOLUME12_PERIPHERY_MAP_IDS,
  VOLUME12_PUZZLES,
  VOLUME12_QUESTS,
  VOLUME12_R29_INTERNAL_TIERS,
  VOLUME12_RECIPES,
  VOLUME12_SOUL_RIVER_MAP_IDS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { startCombatActivity } from './systems/combatSystem';
import { advanceGame } from './systems/engine';
import {
  investigateExplorationNode,
  startTimedExploration,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION, migrateGameStateModSchema } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import { acceptQuest, claimQuestReward, syncQuestProgress, syncUnlockedMaps } from './systems/questSystem';
import {
  SAVE_SLOT_IDS,
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import {
  V12_CORRUPTION_BAD_ENDING_THRESHOLD,
  V12_CORRUPTION_OFFLINE_CAP,
  attackAltarSourceNode,
  attemptV12R29InternalBreakthrough,
  canTravelVolume12Map,
  checkVolume12EntryEligibility,
  executeV12C05WorldSeal,
  enterVolume12,
  getR29InternalTierAdvanceReadiness,
  getV12CorruptionResistance,
  getVolume12R29TierInfo,
  hasAllThreeMainChannelsCompleted,
  purifyV12CorruptionSafely,
  resolveVolume12Ending,
  retreatAltarFinalBattle,
  settleV12CorruptionExposure,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  useV12PurificationPill,
} from './systems/volume12System';
import { executeV12CalmBreath } from './systems/volume12Content03System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';
import { getMapGatedVolumeTab, isModVolumeMenuUnlocked } from './systems/volumeVisibilitySystem';

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage() {
  const store = new Map<string, string>();
  const mockStorage: Storage = {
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
  (globalThis as { localStorage?: Storage }).localStorage = mockStorage;
  return mockStorage;
}

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function createPreparedV12State(name = '高原行者') {
  const state = createInitialGameState(name, { now: Date.now() });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.currentHp = 1e26;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  return state;
}

describe('Stage XII-MAP-01: Volume 12 Full 28-Map Architecture, Mechanics, Balancing & Isolation', () => {
  it('1. Registers exact 28 official maps across 8 regionGroups with unique IDs and v12MapCodes', () => {
    const allMaps = Object.values(VOLUME12_MAPS);
    assert.equal(allMaps.length, 28);
    assert.equal(EXP_V12_IDS.length, 28);
    assert.equal(VOLUME12_MAINLINE_MAP_IDS.length, 24);
    assert.equal(VOLUME12_NETHERWORLD_MAP_IDS.length, 4);
    assert.equal(VOLUME12_SOUL_RIVER_MAP_IDS.length, 3);
    assert.equal(VOLUME12_EMPEROR_TOMB_MAP_IDS.length, 3);
    assert.equal(VOLUME12_FOUR_POLES_MAP_IDS.length, 3);
    assert.equal(VOLUME12_PERIPHERY_MAP_IDS.length, 4);
    assert.equal(VOLUME12_BUFFER_MAP_IDS.length, 4);
    assert.equal(VOLUME12_CORE_MAP_IDS.length, 4);
    assert.equal(VOLUME12_DARK_ALTAR_MAP_IDS.length, 3);

    const idSet = new Set(allMaps.map((m) => m.id));
    const codeSet = new Set(allMaps.map((m) => m.v12MapCode));
    assert.equal(idSet.size, 28);
    assert.equal(codeSet.size, 28);
    for (const m of allMaps) {
      assert.ok(MAPS[m.id], `Map ${m.id} must be registered in global MAPS`);
      assert.equal(m.modId, 'perfect_zhetian');
    }
  });

  it('2. Enforces V12 entry prerequisites (Mod ON + R29 + V11 coords) and unlocks all 3 channels simultaneously', () => {
    const blockedState = createInitialGameState('未达标', { now: Date.now() });
    assert.equal(checkVolume12EntryEligibility(blockedState).eligible, false);
    assert.equal(enterVolume12(blockedState).ok, false);

    const state = createPreparedV12State('入道者');
    assert.equal(checkVolume12EntryEligibility(state).eligible, true);
    const res = enterVolume12(state);
    assert.equal(res.ok, true);
    assert.ok(state.unlockedMaps.includes('xii_m01_wan_hun_ferry'));
    assert.ok(state.unlockedMaps.includes('xii_m04_emperor_burial_waste'));
    assert.ok(state.unlockedMaps.includes('xii_m07_east_pole_sunken_star'));
    assert.equal(state.unlockedMaps.includes('xii_m10_grey_fog_border'), false);
    assert.equal(hasAllThreeMainChannelsCompleted(state), false);
  });

  it('3. Blocks XII-10 Plateau Periphery until ALL THREE main channels (Ch1 + Ch2 + Ch3) are completed', () => {
    const state = createPreparedV12State('三道检验');
    enterVolume12(state);

    const claimChannel = (qids: string[]) => {
      for (const qid of qids) {
        const q = VOLUME12_QUESTS.find((item) => item.id === qid)!;
        state.quests[qid] = { questId: qid, status: 'claimed', progress: q.objectives.map((o) => o.required) };
        for (const fl of q.rewards.plotFlags ?? []) grantPlotFlag(state, fl);
        syncUnlockedMaps(state);
      }
    };

    // 1 channel completed -> blocked
    claimChannel(['q_v12_ch1_01_wan_hun_ferry', 'q_v12_ch1_02_jiu_qu_river', 'q_v12_ch1_03_counterflow_abyss']);
    assert.ok(state.unlockedMaps.includes('xii_m03_counterflow_abyss'));
    assert.equal(state.unlockedMaps.includes('xii_m10_grey_fog_border'), false);

    // 2 channels completed -> STILL blocked!
    claimChannel(['q_v12_ch2_01_burial_waste', 'q_v12_ch2_02_emperor_mausoleum', 'q_v12_ch2_03_coffin_cavern']);
    assert.ok(state.unlockedMaps.includes('xii_m06_black_coffin_sacrifice_cavern'));
    assert.equal(hasAllThreeMainChannelsCompleted(state), false);
    assert.equal(state.unlockedMaps.includes('xii_m10_grey_fog_border'), false);

    // All 3 channels completed -> XII-10 unlocks cleanly!
    claimChannel(['q_v12_ch3_01_east_pole', 'q_v12_ch3_02_four_poles_plain', 'q_v12_ch3_03_prison_pillar']);
    syncVolume12Progress(state);
    assert.ok(state.unlockedMaps.includes('xii_m09_prison_pillar_abyss'));
    assert.equal(hasAllThreeMainChannelsCompleted(state), true);
    assert.ok(state.unlockedMaps.includes('xii_m10_grey_fog_border'));
    assert.equal(state.volume12?.completedChannels.soulRiver, true);
    assert.equal(state.volume12?.completedChannels.emperorTomb, true);
    assert.equal(state.volume12?.completedChannels.fourPoles, true);
  });

  it('4. Keeps Ancient Netherworld (XII-H01~H04) completely independent of main channels and non-blocking for true ending', () => {
    const state = createPreparedV12State('古地府独立');
    enterVolume12(state);

    // Netherworld starts locked until hidden clue flag found
    assert.equal(state.unlockedMaps.includes('xii_h01_netherworld_ancient_gate'), false);
    grantPlotFlag(state, 'flag_v12_netherworld_clue_found');
    syncUnlockedMaps(state);
    assert.ok(state.unlockedMaps.includes('xii_h01_netherworld_ancient_gate'));

    // Completing Ch1-Ch3 still works without touching Netherworld
    for (const q of VOLUME12_QUESTS.filter((item) => item.chapter && item.chapter <= 3)) {
      state.quests[q.id] = { questId: q.id, status: 'claimed', progress: q.objectives.map((o) => o.required) };
      for (const fl of q.rewards.plotFlags ?? []) grantPlotFlag(state, fl);
      syncUnlockedMaps(state);
    }
    assert.ok(state.unlockedMaps.includes('xii_m10_grey_fog_border'));

    // Completing Netherworld chain gives helper evidence, never forces or blocks main ending
    for (const qid of [
      'q_v12_h01_netherworld_gate',
      'q_v12_h02_dead_city',
      'q_v12_h03_transport_passage',
      'q_v12_h04_samsara_source',
    ]) {
      const q = VOLUME12_QUESTS.find((item) => item.id === qid)!;
      state.quests[qid] = { questId: qid, status: 'claimed', progress: q.objectives.map((o) => o.required) };
      for (const fl of q.rewards.plotFlags ?? []) grantPlotFlag(state, fl);
      syncUnlockedMaps(state);
    }
    syncVolume12Progress(state);
    assert.ok(state.unlockedMaps.includes('xii_h04_samsara_source_chamber'));
    assert.equal(state.volume12?.primordialResearch.netherworldEvidenceFound, true);
  });

  it('5. Separates Periphery (XII-10~13), Buffer (XII-14~17), and Core (XII-18~21) strictly via completion gates', () => {
    const state = createPreparedV12State('区域分层');
    enterVolume12(state);
    for (const q of VOLUME12_QUESTS.filter((item) => item.chapter && item.chapter <= 3)) {
      state.quests[q.id] = { questId: q.id, status: 'claimed', progress: q.objectives.map((o) => o.required) };
      for (const fl of q.rewards.plotFlags ?? []) grantPlotFlag(state, fl);
      syncUnlockedMaps(state);
    }

    assert.ok(state.unlockedMaps.includes('xii_m10_grey_fog_border'));
    assert.equal(state.unlockedMaps.includes('xii_m14_ominous_infection_plain'), false);
    assert.equal(state.unlockedMaps.includes('xii_m18_myriad_emperor_bastion'), false);

    // Complete Ch4 -> unlocks Buffer XII-14, NOT Core XII-18
    for (const q of VOLUME12_QUESTS.filter((item) => item.chapter === 4)) {
      state.quests[q.id] = { questId: q.id, status: 'claimed', progress: q.objectives.map((o) => o.required) };
      for (const fl of q.rewards.plotFlags ?? []) grantPlotFlag(state, fl);
      syncUnlockedMaps(state);
    }
    assert.ok(state.unlockedMaps.includes('xii_m14_ominous_infection_plain'));
    assert.equal(state.unlockedMaps.includes('xii_m18_myriad_emperor_bastion'), false);

    // Complete Ch5 -> unlocks Core XII-18
    testRecordV12CombatVictory(state, 'v12_boss_anlan_jidao');
    for (const q of VOLUME12_QUESTS.filter((item) => item.chapter === 5)) {
      state.quests[q.id] = { questId: q.id, status: 'claimed', progress: q.objectives.map((o) => o.required) };
      for (const fl of q.rewards.plotFlags ?? []) grantPlotFlag(state, fl);
      syncUnlockedMaps(state);
    }
    assert.ok(state.unlockedMaps.includes('xii_m18_myriad_emperor_bastion'));
  });

  it('6. Allows free round-trip travel from Core (XII-18~21) back to Periphery, Buffer, and unlocked Netherworld', () => {
    const state = createPreparedV12State('往返规则');
    enterVolume12(state);
    for (const mid of [
      'xii_m10_grey_fog_border',
      'xii_m14_ominous_infection_plain',
      'xii_m18_myriad_emperor_bastion',
      'xii_m21_plateau_consciousness_abyss',
      'xii_h01_netherworld_ancient_gate',
    ]) {
      if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
    }
    testPrepareV12AuthorityEvidenceUpTo(state, 'P6');

    state.currentMapId = 'xii_m21_plateau_consciousness_abyss';
    assert.equal(canTravelVolume12Map(state, 'xii_m10_grey_fog_border').ok, true);
    assert.equal(canTravelVolume12Map(state, 'xii_m14_ominous_infection_plain').ok, true);
    assert.equal(canTravelVolume12Map(state, 'xii_h01_netherworld_ancient_gate').ok, true);
  });

  it('7. Entering XII-22 does NOT lock player; XII-24 only locks on active altar final battle & supports safe retreat/retry', () => {
    const state = createPreparedV12State('终局状态机');
    enterVolume12(state);
    for (const mid of [
      'xii_m18_myriad_emperor_bastion',
      'xii_m22_myriad_ancestor_altar_periphery',
      'xii_m24_primordial_ultimate_altar',
    ]) {
      if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
    }
    testPrepareV12AuthorityEvidenceUpTo(state, 'P9');

    // XII-22 non-locking
    state.currentMapId = 'xii_m22_myriad_ancestor_altar_periphery';
    assert.equal(canTravelVolume12Map(state, 'xii_m18_myriad_emperor_bastion').ok, true);

    // Walking into XII-24 passively does NOT auto-trigger final battle
    for (const mid of VOLUME12_ALL_MAP_IDS) {
      if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
    }
    state.cultivationXp = Math.max(state.cultivationXp, 1e26);
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 400);
    addItemToInventory(state, 'item_v12_netherworld_broken_seal', 5);
    testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
    state.currentMapId = 'xii_m24_primordial_ultimate_altar';
    assert.equal(state.volume12?.altarFinalBattle.active, false);
    assert.equal(canTravelVolume12Map(state, 'xii_m22_myriad_ancestor_altar_periphery').ok, true);

    // Explicit trigger activates independent final battle and blocks leaving until retreat
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(state);
    for (let i = 0; i < 15 && state.volume12?.r29StageId !== 'r29_jidao_deep'; i += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state, Date.now()).ok, true);
    }
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');

    const trig = triggerAltarFinalBattle(state, 'force');
    assert.equal(trig.ok, true);
    assert.equal(state.volume12?.altarFinalBattle.active, true);
    assert.equal(canTravelVolume12Map(state, 'xii_m22_myriad_ancestor_altar_periphery').ok, false);

    // Safe retreat restores travel and keeps research intact
    const ret = retreatAltarFinalBattle(state);
    assert.equal(ret.ok, true);
    assert.equal(state.volume12?.altarFinalBattle.active, false);
    assert.equal(state.currentMapId, 'xii_m22_myriad_ancestor_altar_periphery');
    assert.equal(state.volume12?.altarFinalBattle.retreatCount, 1);
    assert.equal(state.volume12?.primordialResearch.revivalMechanismCracked, true);
  });

  it('8. Enforces 99.9% shield on XII-24 altar nodes without research break window and opens full damage with research', () => {
    const state = createPreparedV12State('祭坛破源');
    enterVolume12(state);
    for (const mid of VOLUME12_ALL_MAP_IDS) {
      if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
    }
    state.cultivationXp = Math.max(state.cultivationXp, 1e26);
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 400);
    addItemToInventory(state, 'item_v12_netherworld_broken_seal', 5);
    testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(state);
    state.currentMapId = 'xii_m24_primordial_ultimate_altar';
    for (let i = 0; i < 15 && state.volume12?.r29StageId !== 'r29_jidao_deep'; i += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state, Date.now()).ok, true);
    }
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');

    // Without plateau interference blocked (C05): triggerAltarFinalBattle strictly rejects
    state.lore.plotFlags = state.lore.plotFlags.filter(
      (fl) => fl !== 'flag_v12_consciousness_interference_blocked'
    );
    state.volume12!.primordialResearch.consciousnessInterferenceBlocked = false;
    assert.equal(triggerAltarFinalBattle(state, 'force').ok, false);

    // With research + interference blocked: start legally, verify expired break window enforces 99.9% shield mitigation
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(state);
    assert.equal(triggerAltarFinalBattle(state, 'force').ok, true);
    state.volume12!.altarFinalBattle.sourceBreakWindowSec = 0;
    const blockedHit = attackAltarSourceNode(state, 0, 1.0e29);
    assert.equal(blockedHit.ok, true);
    assert.ok(blockedHit.effectiveDamage < 2.0e26, 'Shield must absorb 99.9% damage when window closed');
    assert.equal(blockedHit.nodeDestroyed, false);

    retreatAltarFinalBattle(state);
    state.currentMapId = 'xii_m24_primordial_ultimate_altar';

    assert.equal(triggerAltarFinalBattle(state, 'force').ok, true);
    for (const idx of [0, 1, 2, 3] as const) {
      const hit = attackAltarSourceNode(state, idx, 1.0e29);
      assert.equal(hit.nodeDestroyed, true);
    }
    assert.deepEqual(state.volume12?.altarFinalBattle.nodesRemaining, [false, false, false, false]);
    assert.equal(state.volume12?.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(state.volume12?.altarFinalBattle.tenAncestorsDefeatedInFinal, false);
    assert.equal(state.volume12?.altarFinalBattle.playerDeliveredFinalShatter, false);
    assert.ok(state.lore.plotFlags.includes('flag_v12_altar_origin_shattered'));
  });

  it('9. Tracks Ten Fiends (all 10 distinct bosses) and Anlan 2 phases + Altar Protector accurately', () => {
    const state = createPreparedV12State('十凶安澜');
    enterVolume12(state);
    assert.equal(VOLUME12_TEN_FIEND_IDS.length, 10);

    for (const fid of VOLUME12_TEN_FIEND_IDS) {
      assert.ok(MONSTERS[fid], `Missing Ten Fiend ${fid}`);
      testRecordV12CombatVictory(state, fid);
    }
    assert.equal(state.volume12?.tenFiendsDefeated.length, 10);
    assert.ok(state.lore.plotFlags.includes('flag_v12_ten_fiends_all_cleared'));

    testRecordV12CombatVictory(state, 'v12_boss_anlan_xiandi');
    assert.equal(state.volume12?.anlanState.xiandiDefeated, true);
    assert.equal(state.volume12?.anlanState.enteredMist, true);

    testRecordV12CombatVictory(state, 'v12_boss_anlan_jidao');
    assert.equal(state.volume12?.anlanState.jidaoDefeated, true);
    assert.equal(state.volume12?.anlanState.darkMarkObtained, true);

    testRecordV12CombatVictory(state, 'v12_boss_anlan_altar_protector');
    assert.equal(state.volume12?.anlanState.altarProtectorCleared, true);
  });

  it('10. Keeps Ten Ancestors using dedicated IDs (zero collision with endgameBossData JIDAO_TIER) and models revival vs true termination', () => {
    assert.equal(VOLUME12_ANCESTOR_BOSS_IDS.length, 10);
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      assert.ok(aid.startsWith('v12_boss_ancestor_'), `Expected v12_boss_ancestor_* prefix on ${aid}`);
      assert.equal(ENDGAME_MONSTERS[aid], undefined, `Ancestor ${aid} must not collide with endgameBossData`);
      assert.ok(MONSTERS[aid], `Ancestor ${aid} must exist in global MONSTERS`);
      assert.equal(MONSTERS[aid].isV12PlateauEntity, true);
    }

    const state = createPreparedV12State('十祖机制');
    enterVolume12(state);

    // Before XII-24 break: defeating an ancestor records suppression AND revivalObservedCount (cannot permanently die)
    testRecordV12CombatVictory(state, 'v12_boss_ancestor_01_gaoyang');
    assert.equal(state.volume12?.ancestorsTracker['v12_boss_ancestor_01_gaoyang']?.permanentlyTerminated, false);
    assert.equal(state.volume12?.ancestorsTracker['v12_boss_ancestor_01_gaoyang']?.revivalObservedCount, 1);

    // Breaking 4 XII-24 nodes alone (without full final ancestor decoupling) must NEVER auto-kill or prematurely mark permanentlyTerminated
    state.unlockedMaps.push('xii_m24_primordial_ultimate_altar');
    state.currentMapId = 'xii_m24_primordial_ultimate_altar';
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(state);
    triggerAltarFinalBattle(state, 'force');
    for (const idx of [0, 1, 2, 3] as const) attackAltarSourceNode(state, idx, 1.0e29);
    assert.equal(state.volume12?.altarFinalBattle.ancestorsTerminated, false);
    assert.equal(state.volume12?.ancestorsTracker['v12_boss_ancestor_01_gaoyang']?.suppressedCount, 1);
    assert.equal(state.volume12?.ancestorsTracker['v12_boss_ancestor_01_gaoyang']?.permanentlyTerminated, false);
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS.slice(1)) {
      assert.equal(state.volume12?.ancestorsTracker[aid]?.suppressedCount ?? 0, 0);
      assert.equal(Boolean(state.volume12?.ancestorsTracker[aid]?.permanentlyTerminated), false);
    }
  });

  it('11. Enforces independent V12 corruption with online tick, offline cap 60, and safe purification pills', () => {
    const state = createPreparedV12State('侵蚀独立');
    enterVolume12(state);

    // Offline exposure MUST hard cap at V12_CORRUPTION_OFFLINE_CAP (60), never 95+
    const offRes = settleV12CorruptionExposure(state, 7200, 'xii_m24_primordial_ultimate_altar', { isOffline: true, now: Date.now() });
    assert.equal(offRes.endCorruption, V12_CORRUPTION_OFFLINE_CAP);
    assert.ok(offRes.endCorruption < V12_CORRUPTION_BAD_ENDING_THRESHOLD);

    // Purification reduces V12 corruption cleanly without affecting V11/V9-10
    addItemToInventory(state, 'pill_v12_clear_origin_elixir', 1);
    const pillRes = useV12PurificationPill(state, 'pill_v12_clear_origin_elixir');
    assert.equal(pillRes.ok, true);
    assert.equal(state.volume12?.v12Corruption, 20);

    assert.equal(purifyV12CorruptionSafely(state, 15).ok, false);
    assert.equal(state.volume12?.v12Corruption, 20);
    state.currentMapId = 'xii_m01_wan_hun_ferry';
    const calmRes = executeV12CalmBreath(state, Date.now());
    assert.equal(calmRes.ok, true);
    assert.equal(calmRes.afterCorruption, 5);
    assert.ok(getV12CorruptionResistance(state) <= 0.85);
  });

  it('12. Resolves 3 mutually exclusive endings with Ch7 >=100 bad ending priority & true ending Copper Coffin Lord prereq only', () => {
    // Ending 3: Bad Ending priority when corruption >= 100 in Ch7
    const bad = createPreparedV12State('堕入不祥');
    enterVolume12(bad);
    bad.currentMapId = 'xii_m24_primordial_ultimate_altar';
    bad.volume12!.v12Corruption = 100;
    const resBad = resolveVolume12Ending(bad, 'shatter_origin');
    assert.equal(resBad.ending, 'corruption_ending');
    assert.equal(bad.volume12?.copperCoffinLordPrereqUnlocked, false);
    assert.equal(resolveVolume12Ending(bad, 'seal_darkness').ok, false);

    // Ending 1: Seal Darkness via the legal CONTENT-05 operation 六先贤·诸世镇封 (stays upgradable to shatter_origin)
    const seal = createPreparedV12State('暂封黑暗');
    enterVolume12(seal);
    testPrepareV12AuthorityEvidenceUpTo(seal, 'P10');
    if (!seal.unlockedMaps.includes('xii_m24_primordial_ultimate_altar')) seal.unlockedMaps.push('xii_m24_primordial_ultimate_altar');
    seal.currentMapId = 'xii_m24_primordial_ultimate_altar';
    const resSeal = executeV12C05WorldSeal(seal);
    assert.equal(resSeal.ok, true, resSeal.message);
    assert.equal(resSeal.ending, 'seal_darkness');
    assert.equal(seal.volume12?.copperCoffinLordPrereqUnlocked, false);
    assert.equal(seal.realmIndex, 29);

    // Ending 2: True Ending Shatter Origin -> unlocks Copper Coffin Lord prereq ONLY (never auto-breakthrough to Beyond Jidao)
    const trueEnd = createPreparedV12State('真结局');
    enterVolume12(trueEnd);
    addItemToInventory(trueEnd, 'mat_v12_primordial_l1_fragment', 60);
    addItemToInventory(trueEnd, 'mat_v12_primordial_l2_sample', 80);
    testPrepareV12AuthorityEvidenceUpTo(trueEnd, 'P10');
    trueEnd.volume12!.r29InternalTier = 10;
    trueEnd.volume12!.jidaoSubStage = 'deep';
    trueEnd.volume12!.r29StageId = 'r29_jidao_deep';
    trueEnd.unlockedMaps.push('xii_m24_primordial_ultimate_altar');
    trueEnd.currentMapId = 'xii_m24_primordial_ultimate_altar';
    grantPlotFlag(trueEnd, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(trueEnd, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(trueEnd, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(trueEnd);
    assert.equal(triggerAltarFinalBattle(trueEnd, 'force').ok, true);
    for (const idx of [0, 1, 2, 3] as const) attackAltarSourceNode(trueEnd, idx, 1.0e29);
    testRecordV12CombatVictory(trueEnd, 'v12_boss_plateau_consciousness');
    const resTrue = resolveVolume12Ending(trueEnd, 'shatter_origin');
    assert.equal(resTrue.ending, 'shatter_origin');
    assert.equal(trueEnd.volume12?.copperCoffinLordPrereqUnlocked, true);
    assert.ok(trueEnd.lore.plotFlags.includes('flag_v12_copper_coffin_lord_prereq'));
    assert.equal(trueEnd.realmIndex, 29, 'Must NEVER auto-breakthrough into Beyond Jidao');
    assert.equal(trueEnd.volume12?.canonBeyondJidaoAutoBreakBlocked, true);
  });

  it('13. Preserves REALMS.length === 30 and provides read-only R29 9-tier + Jidao skeleton (unfrozen)', () => {
    assert.equal(REALMS.length, 30);
    assert.equal(VOLUME12_R29_INTERNAL_TIERS.length, 11);
    const state = createPreparedV12State('R29层级');
    enterVolume12(state);
    assert.equal(getVolume12R29TierInfo(state).tier, 0);
    const readiness = getR29InternalTierAdvanceReadiness();
    assert.equal(readiness.ready, false);
    assert.equal(readiness.frozen, false);
  });

  it('14. Ensures globalBalanceData skips V12 monsters via isV12PlateauEntity and V12 items/gather obey numerical balance', () => {
    assert.equal(REALM_BALANCE_BENCHMARKS.length, 30);
    for (const mid of Object.keys(VOLUME12_MONSTERS)) {
      const m = MONSTERS[mid];
      assert.equal(m.isV12PlateauEntity, true);
      assert.equal(m.hp, VOLUME12_MONSTERS[mid].hp, `globalBalance must not rescale V12 entity ${mid}`);
    }
    for (const ga of VOLUME12_GATHERING_ACTIONS) {
      assert.ok(ga.xpGain / ga.durationSec <= 800, `Gather ${ga.id} exceeds XP/sec ceiling`);
    }
    // Check approved Gemini gear ratios & moveSpeed flat integer
    assert.equal(ITEMS.eq_v12_t1_soul_river_blade.baseStats?.atk, 1.2e22);
    assert.equal(ITEMS.eq_v12_t2_ten_fiends_halberd.baseStats?.atk, 6.5e22);
    assert.equal(ITEMS.eq_v12_t3_jidao_origin_sword.baseStats?.atk, 4.2e23);
    assert.equal(ITEMS.eq_v12_t3_void_step_greaves.baseStats?.moveSpeed, 112);
    assert.ok(
      ITEMS.eq_v12_t1_grey_mist_armor.baseStats!.atk! <= ITEMS.eq_v12_t1_soul_river_blade.baseStats!.atk! * 0.25
    );
    assert.ok(
      ITEMS.eq_v12_t2_fiends_guard_cloak.baseStats!.atk! <= ITEMS.eq_v12_t2_ten_fiends_halberd.baseStats!.atk! * 0.25
    );
    assert.ok(
      ITEMS.eq_v12_t3_ancestor_crown_armor.baseStats!.atk! <= ITEMS.eq_v12_t3_jidao_origin_sword.baseStats!.atk! * 0.25
    );
  });

  it('15. Enforces offline & online parity: offline combat pauses safely during active XII-24 final battle & settles V12 offline corruption cleanly', () => {
    const state = createPreparedV12State('离线在线对齐');
    enterVolume12(state);
    for (const mid of VOLUME12_ALL_MAP_IDS) {
      if (!state.unlockedMaps.includes(mid)) state.unlockedMaps.push(mid);
    }
    state.cultivationXp = Math.max(state.cultivationXp, 1e26);
    addItemToInventory(state, 'mat_v12_primordial_l1_fragment', 200);
    addItemToInventory(state, 'mat_v12_primordial_l2_sample', 400);
    addItemToInventory(state, 'item_v12_netherworld_broken_seal', 5);
    testPrepareV12AuthorityEvidenceUpTo(state, 'P10');
    grantPlotFlag(state, 'flag_v12_plateau_consciousness_studied');
    grantPlotFlag(state, 'flag_v12_revival_mechanism_cracked');
    grantPlotFlag(state, 'flag_v12_consciousness_interference_blocked');
    syncVolume12Progress(state);
    for (let i = 0; i < 15 && state.volume12?.r29StageId !== 'r29_jidao_deep'; i += 1) {
      assert.equal(attemptV12R29InternalBreakthrough(state, Date.now()).ok, true);
    }
    assert.equal(state.volume12?.r29StageId, 'r29_jidao_deep');
    state.currentMapId = 'xii_m24_primordial_ultimate_altar';
    assert.equal(triggerAltarFinalBattle(state, 'force').ok, true);
    for (const idx of [0, 1, 2, 3] as const) attackAltarSourceNode(state, idx, 1.0e29);
    assert.equal(
      startCombatActivity(state, 'xii_m24_primordial_ultimate_altar', 'v12_boss_plateau_consciousness', true).ok,
      true
    );

    const offSummary = calculateAndApplyOfflineProgress(state, 3600, { now: Date.now() });
    assert.ok(offSummary, 'Offline report must be returned');
    assert.equal(offSummary.kills, 0, 'Offline combat must pause safely when XII-24 final battle active');
    assert.ok(offSummary.activitySummary.includes('处于锁定或冷却状态'));
    assert.ok((state.volume12?.v12Corruption ?? 0) <= V12_CORRUPTION_OFFLINE_CAP);

    // Online tick also advances V12 corruption cleanly on V12 maps
    retreatAltarFinalBattle(state);
    state.volume12!.v12Corruption = 0;
    state.currentMapId = 'xii_m10_grey_fog_border';
    let simNow = Date.now();
    for (let i = 0; i < 6; i++) {
      simNow += 500;
      advanceGame(state, 0.5, { now: simNow, speedMultiplier: 10 });
    }
    assert.ok((state.volume12?.v12Corruption ?? 0) > 0);
  });

  it('16. Makes syncUnlockedMaps idempotent across repeated invocations', () => {
    const state = createPreparedV12State('幂等校准');
    enterVolume12(state);
    const snapBefore = [...state.unlockedMaps].sort();
    syncUnlockedMaps(state);
    syncUnlockedMaps(state);
    syncUnlockedMaps(state);
    const snapAfter = [...state.unlockedMaps].sort();
    assert.deepEqual(snapAfter, snapBefore);
    assert.equal(new Set(state.unlockedMaps).size, state.unlockedMaps.length);
  });

  it('17. Routes V12 exploration 1% random stat snapshot bonuses exclusively into state.volume12.v12ExploreStatBonuses', () => {
    const state = createPreparedV12State('探索固化隔离');
    enterVolume12(state);
    const baseDerived = computeDerivedStats(state);
    const beforeXiAtk = state.aboveHeavens?.xiExploreStatBonuses?.atk ?? 0;

    state.currentMapId = 'xii_m01_wan_hun_ferry';
    const startRes = startTimedExploration(state, 'node_v12_m01_ferry_anomaly', 1000);
    assert.equal(startRes.ok, true);
    tickExplorationTimers(state, 3);

    const v12Sum =
      (state.volume12?.v12ExploreStatBonuses?.atk ?? 0) +
      (state.volume12?.v12ExploreStatBonuses?.def ?? 0) +
      (state.volume12?.v12ExploreStatBonuses?.maxHp ?? 0);
    assert.ok(v12Sum > 0, 'V12 exploration node must grant 1% stat snapshot into volume12.v12ExploreStatBonuses');
    assert.equal(state.aboveHeavens?.xiExploreStatBonuses?.atk ?? 0, beforeXiAtk);

    const afterDerived = computeDerivedStats(state);
    assert.ok(
      afterDerived.atk > baseDerived.atk ||
        afterDerived.def > baseDerived.def ||
        afterDerived.maxHp > baseDerived.maxHp
    );
  });

  it('18. Preserves 6-slot save, WDCS1 encryption, Schema 9 migration, and Mod OFF/ON isolation', () => {
    installMockStorage();
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(SAVE_SLOT_IDS.length, 6);

    const state = createPreparedV12State('六槽加密存档');
    enterVolume12(state);
    state.volume12!.v12Corruption = 28.5;
    grantPlotFlag(state, 'flag_v12_ch1_channel_complete');
    syncVolume12Progress(state);

    // Export / Import WDCS1 encrypted string
    const wdcs1 = exportEncryptedSave(state, Date.now());
    assert.ok(wdcs1.startsWith('WDCS1'));
    const imported = importEncryptedSave(wdcs1, Date.now());
    assert.equal(imported.ok, true);
    if (imported.ok) {
      assert.ok(imported.state.volume12);
      assert.equal(imported.state.volume12?.v12Corruption, 28.5);
      assert.equal(imported.state.volume12?.completedChannels.soulRiver, true);
    }

    // Save into slot 5 & reload
    assert.equal(trySaveGameToSlot('slot_5', state, { now: Date.now() }).ok, true);
    const loaded = loadSaveSlot('slot_5', Date.now());
    assert.equal(loaded.ok, true);
    if (loaded.ok) {
      assert.equal(loaded.state.volume12?.v12Corruption, 28.5);
      assert.equal(loaded.state.modConfig.installedMods.perfect_zhetian?.schemaVersion, CURRENT_MOD_SCHEMA_VERSION);

      // Mod OFF cleanly isolates & omits active volume12 state (preserves Mod bucket on turn off)
      assert.equal(toggleModPack(loaded.state, 'perfect_zhetian', false, { bypassRealmLock: true }).ok, true);
      assert.equal(loaded.state.volume12, undefined);
      assert.equal(isModVolumeMenuUnlocked(loaded.state, 'volume12'), false);
      assert.equal(trySaveGameToSlot('slot_5', loaded.state, { now: Date.now() }).ok, true);
      const loadedVanilla = loadSaveSlot('slot_5', Date.now());
      assert.equal(loadedVanilla.ok, true);
      if (loadedVanilla.ok) {
        const vanillaCopy: typeof loadedVanilla.state = loadedVanilla.state;
        assert.equal(vanillaCopy.volume12, undefined);

        // Re-enabling Mod restores V12 state cleanly (alias via helper reads fresh state)
        const reactivatedState: typeof state = loadedVanilla.state;
        assert.equal(toggleModPack(reactivatedState, 'perfect_zhetian', true, { bypassRealmLock: true }).ok, true);
        assert.equal((reactivatedState.volume12 as typeof state.volume12)?.v12Corruption, 28.5);

        migrateGameStateModSchema(reactivatedState);
        assert.equal(reactivatedState.modConfig.installedMods.perfect_zhetian?.schemaVersion, 9);
      }
    }
  });

  it('19. Renders Volume12View, WorldMapView, ExplorationView (vol12 tab), and volumeVisibilitySystem cleanly without crashing', () => {
    const state = createPreparedV12State('界面渲染');
    enterVolume12(state);
    state.currentMapId = 'xii_m01_wan_hun_ferry';
    const derived = computeDerivedStats(state);

    assert.equal(isModVolumeMenuUnlocked(state, 'volume12'), true);
    assert.equal(getMapGatedVolumeTab(MAPS['xii_m10_grey_fog_border']), 'volume12');

    const v12Html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
      })
    );
    assert.ok(v12Html.includes('诡异高原总览 · 三道合流至终极破源'));
    assert.ok(v12Html.includes('R29 内部高阶进阶骨架'));

    const worldMapHtml = renderToStaticMarkup(
      React.createElement(WorldMapView, {
        state,
        stats: derived,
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
    assert.ok(worldMapHtml.includes('worldmap-volume12-group'));

    const explorationHtml = renderToStaticMarkup(
      React.createElement(ExplorationView, {
        state,
        initialMapId: 'xii_m01_wan_hun_ferry',
        onInvestigateNode: () => ({ ok: true, message: '' }),
        onStartTimedExploration: () => ({ ok: true, message: '' }),
        onSubmitPuzzle: () => ({ ok: true, solved: false, stageAdvanced: false, perfectClear: false, message: '' }),
        onRevealPuzzleHint: () => ({ ok: true, message: '' }),
        onSecretRealmEncounter: () => ({ ok: true, title: '', message: '', progress: 0 }),
        onStartAgilityTrial: () => ({ ok: true, message: '' }),
        onSubmitAgilityWave: () => ({ ok: true, cleared: false, failed: false, message: '' }),
        onAdvanceKunpengStage: () => ({ ok: true, message: '' }),
        onNavigateToCombat: () => {},
        onNavigateToMap: () => {},
        onNavigateToSkill: () => {},
      })
    );
    assert.ok(explorationHtml.includes('exploration-tab-vol12'));
    assert.ok(explorationHtml.includes('古迹探索 · 第十二卷《诡异高原》'));
    assert.equal(VOLUME11_MAIN_MAP_CHAIN.length, 17);
  });

  it('20. Validates integrity across all V12 quests, nodes, 3 puzzles, 4 NPCs, 3 clues & 4 achievements', () => {
    assert.equal(Object.keys(VOLUME12_NPCS).length, 4);
    assert.equal(Object.keys(VOLUME12_ITEMS).length, 19);
    assert.equal(VOLUME12_RECIPES.length, 7);
    assert.equal(Object.keys(VOLUME12_PUZZLES).length, 3 + 3); // Original registry + soul river + emperor tomb + four poles arrays
    assert.equal(VOLUME12_NODES.length, 34 + 15 + 15 + 15); // Original registry + soul river + emperor tomb + four poles additions
    assert.equal(VOLUME12_QUESTS.length, 30 + 9); // Original registry + soul river + emperor tomb + four poles side quests
    assert.equal(VOLUME12_HISTORICAL_CLUES.length, 3);
    assert.equal(VOLUME12_ACHIEVEMENTS.length, 4);

    // All V12 maps have at least one registered V12 exploration node
    for (const mId of Object.keys(VOLUME12_MAPS)) {
      assert.ok(
        EXPLORATION_NODES.some((n) => n.mapId === mId),
        `V12 map ${mId} must have at least one exploration node`
      );
    }
    // Every V12 quest is present in global QUESTS and has valid giverNpcId
    for (const q of VOLUME12_QUESTS) {
      assert.ok(QUESTS.some((g) => g.id === q.id), `Missing quest ${q.id} in QUESTS`);
      assert.ok(VOLUME12_NPCS[q.giverNpcId], `Quest ${q.id} giverNpcId ${q.giverNpcId} invalid`);
    }
  });

  it('21. Verifies starter Ch1 quest progression & claiming completes cleanly', () => {
    const state = createPreparedV12State('剧情闭环');
    enterVolume12(state);
    state.unlockedMaps.push('xii_m02_jiu_qu_soul_river', 'xii_m03_counterflow_abyss');

    const accepted = acceptQuest(state, 'q_v12_ch1_01_wan_hun_ferry', { bypassPrereqs: true });
    assert.equal(accepted || Boolean(state.quests['q_v12_ch1_01_wan_hun_ferry']), true);
    state.quests['q_v12_ch1_01_wan_hun_ferry'].progress = [1, 2];
    syncQuestProgress(state);
    assert.equal(state.quests['q_v12_ch1_01_wan_hun_ferry'].status, 'completed');
    const claim = claimQuestReward(state, 'q_v12_ch1_01_wan_hun_ferry');
    assert.equal(claim.ok, true);
  });

  it('22. Ensures non-timed XII-13 projection node executes safely via startTimedExploration + tickExplorationTimers', () => {
    const state = createPreparedV12State('节点验证');
    enterVolume12(state);
    state.unlockedMaps.push('xii_m13_huang_solitary_battle_ruins');
    testPrepareV12AuthorityEvidenceUpTo(state, 'P2');
    state.currentMapId = 'xii_m13_huang_solitary_battle_ruins';
    const start = startTimedExploration(state, 'node_v12_m13_huang_solitary_projection', 1000);
    assert.equal(start.ok, true);
    tickExplorationTimers(state, 3);
    assert.ok(state.exploration!.completedNodes.includes('node_v12_m13_huang_solitary_projection'));
    assert.ok(state.lore.plotFlags.includes('flag_v12_sage_huang_mark'));
    // Second investigation blocked (one-time node)
    assert.equal(investigateExplorationNode(state, 'node_v12_m13_huang_solitary_projection').ok, false);
  });
});
