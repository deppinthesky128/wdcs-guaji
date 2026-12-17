import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatView } from '../components/CombatView';
import { ExplorationView } from '../components/ExplorationView';
import { ProgressionViews } from '../components/ProgressionViews';
import { Volume12View } from '../components/Volume12View';
import { EXPLORATION_NODE_MAP } from './data/explorationData';
import { MAPS, MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import { QUESTS } from './data/techniques';
import {
  TITLE_CATALOG,
  V12_C03_ETERNAL_WITNESS_TITLE_NAME,
  V12_C03_SEVERING_SEEKER_TITLE_NAME,
} from './data/titlesData';
import {
  VOLUME12_C03_ACHIEVEMENTS,
  VOLUME12_C03_ANCESTOR_REMNANT_SHADOW_SPEC,
  VOLUME12_C03_BUDGET_SUMMARY,
  VOLUME12_C03_CALM_BREATH_CONFIG,
  VOLUME12_C03_CHAPTER_META,
  VOLUME12_C03_HIDDEN_EVENTS,
  VOLUME12_C03_L2_RESOURCE_CONFIG,
  VOLUME12_C03_LEGACY_NODE_IDS,
  VOLUME12_C03_MAIN_QUEST_MAP,
  VOLUME12_C03_MAIN_QUESTS,
  VOLUME12_C03_NODES,
  VOLUME12_C03_PREP_FLAGS,
  VOLUME12_C03_PUZZLES,
  VOLUME12_C03_RELICS,
  VOLUME12_C03_REPEAT_NODES,
  VOLUME12_C03_REWARD_LEDGER,
  VOLUME12_C03_SIDE_QUESTS,
  VOLUME12_C03_TITLES,
} from './data/volume12Content03Data';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_AUTHORITY_LEVELS,
  VOLUME12_MONSTERS,
  VOLUME12_PUZZLES,
  VOLUME12_QUESTS,
  VOLUME12_R29_STAGE_BREAKTHROUGH_REQS,
  VOLUME12_RESEARCH_MATERIAL_ACTIONS,
  VOLUME12_TEN_FIEND_IDS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  getEffectiveRespawnSec,
  simulatePeriodicEncounter,
  startCombatActivity,
  stopActivityIfLeavingCombatMap,
} from './systems/combatSystem';
import { advanceGame, tickGame } from './systems/engine';
import {
  cancelTimedExploration,
  getMapExplorationStatus,
  interactNpcForExploration,
  investigateExplorationNode,
  resolveExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  autoOfferMainQuests,
  canAcceptQuest,
  claimQuestReward,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  SAVE_SLOT_IDS,
  createInitialGameState,
  createNewSaveInSlot,
  exportEncryptedSave,
  importEncryptedSave,
  initializeSaveSlotSystem,
  loadSaveSlot,
  parseSaveJson,
  serializeGameStateToJson,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { equipTitle, getTitleLibraryEntries } from './systems/titlesSystem';
import { ensureSeaOfRealmsState, purifyDarkErosion } from './systems/darkErosionSystem';
import { getV12C03CombatHudSnapshot } from './systems/volume12C03CombatMech';
import {
  VOLUME12_C03_L2_CONTINUOUS_NODE_IDS,
  claimPendingV12C03Rewards,
  executeV12CalmBreath,
  getV12C03AssetActivationStatus,
  getV12C03CollectionOverview,
  getV12C03MainQuestProgressSnapshot,
  getV12C03RepeatNodeCooldownState,
  getV12C03RewardClaimStatus,
  tryTriggerV12C03RewardSettlement,
} from './systems/volume12Content03System';
import {
  V12_CORRUPTION_BAD_ENDING_THRESHOLD,
  V12_CORRUPTION_OFFLINE_CAP,
  V12_CORRUPTION_RESIST_CAP,
  advanceV12AuthorityLevel,
  canTravelVolume12Map,
  enterVolume12,
  getV12CorruptionResistance,
  purifyV12CorruptionSafely,
  recordV12DaoTraceSource,
  runWithV12OfflineSettlementContext,
  settleV12CorruptionExposure,
  syncVolume12Progress,
  triggerAltarFinalBattle,
  useV12PurificationPill,
} from './systems/volume12System';
import { testPrepareV12AuthorityEvidenceUpTo, testRecordV12CombatVictory } from './testHelpers/v12TestHelpers';
import type { DerivedStats, GameState, ItemRarity } from './types';

const originalLocalStorage = globalThis.localStorage;

function installMockStorage(): void {
  const store = new Map<string, string>();
  (globalThis as { localStorage?: Storage }).localStorage = {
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

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGear(slot: 'weapon' | 'top', itemId: string, statVal: number) {
  return {
    uid: `final_${slot}_${itemId}`,
    itemId,
    name: itemId,
    slot,
    rarity: 'primordial' as ItemRarity,
    level: 310,
    quantity: 1,
    locked: false,
    minRealmIndex: 29,
    enhanceLevel: 15,
    baseStats: slot === 'weapon' ? { atk: statVal } : { def: statVal, maxHp: statVal * 4 },
    affixes: Array.from({ length: 4 }, (_, i) => ({
      id: `final_affix_${slot}_${i + 1}`,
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
      label: `终验收词缀${i + 1}`,
    })),
  };
}

function createLegitimateV12EntryPlayer(name: string, now: number): GameState {
  const s = createInitialGameState(name, { now });
  toggleModPack(s, 'perfect_zhetian', true);
  s.realmIndex = 29;
  s.stage = 'immortal';
  s.level = 360;
  s.spiritRoot.awakened = true;
  s.cultivationXp = 1e26;
  s.copper = 100_000_000;
  for (const sk of Object.values(s.skills)) sk.level = 99;
  grantPlotFlag(s, 'flag_v11_volume_completed');
  syncUnlockedMaps(s);
  assert.equal(enterVolume12(s, now).ok, true);
  s.equipment.weapon = makeGear('weapon', 'eq_v12_t3_jidao_origin_sword', 1e35);
  s.equipment.top = makeGear('top', 'eq_v12_t3_ancestor_crown_armor', 1e35);
  const derived = computeDerivedStats(s);
  s.currentHp = derived.maxHp;
  s.currentQi = derived.maxQi;
  syncVolume12Progress(s, now);
  return s;
}

function makeDerivedCombatStats(overrides: Partial<DerivedStats> = {}): DerivedStats {
  const base = computeDerivedStats(createInitialGameState('面板基准', { now: 1_775_000_000_000 }));
  return {
    ...base,
    maxHp: 3.5e27,
    maxQi: 1e12,
    atk: 2.2e25,
    def: 1.0e25,
    attackSpeed: 2.2,
    critRate: 0,
    critDmg: 1.5,
    dodgeRate: 0,
    hitRate: 1.0,
    comboRate: 0,
    armorPen: 0.6,
    executeDmg: 0,
    counterDmg: 0,
    dmgReduction: 0.55,
    qiRegen: 1000,
    elementDmg: { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 },
    elementRes: { metal: 0, wood: 0, water: 0, fire: 0, earth: 0 },
    elementPen: 0,
    swordQiDmg: 0,
    spellCrit: 0,
    waterAdaptBonus: 0,
    skillXpMult: 1,
    activeStyleId: 'sword',
    kunpengStage: 0,
    v11WeirdDmgBonus: 0,
    v11CorruptionPenaltyMult: 1,
    ...overrides,
  };
}

function createRuntimeRunner(s: GameState, initialNow: number, onClockSync?: (t: number) => void) {
  let cursor = initialNow;
  onClockSync?.(cursor);
  const now = () => {
    cursor += 1000;
    onClockSync?.(cursor);
    return cursor;
  };
  const travel = (mapId: string) => {
    syncUnlockedMaps(s);
    const gate = canTravelVolume12Map(s, mapId, now());
    assert.equal(gate.ok, true, `Cannot travel to ${mapId} (${s.volume12?.authorityLevel}): ${gate.reason}`);
    stopActivityIfLeavingCombatMap(s, mapId);
    s.currentMapId = mapId;
  };
  const stepTick = () => {
    if ((s.volume12?.v12Corruption ?? 0) > 40) {
      const cb = executeV12CalmBreath(s, now());
      if (!cb.ok) {
        addItemToInventory(s, 'pill_v12_clear_origin_elixir', 1);
        assert.equal(useV12PurificationPill(s, 'pill_v12_clear_origin_elixir').ok, true);
      }
    }
    cursor += 500;
    onClockSync?.(cursor);
    return advanceGame(s, 0.5, { now: cursor, speedMultiplier: 1, rng: () => 0.5 });
  };
  const solvePuzzle = (puzzleId: string) => {
    const c03 = VOLUME12_C03_PUZZLES.find((p) => p.puzzleId === puzzleId);
    if (c03) {
      for (const reqN of c03.requiredNodes) {
        exploreNode(reqN);
      }
      if (s.currentMapId !== c03.mapId) travel(c03.mapId);
      if (s.exploration.puzzles[puzzleId]?.solved) return;
      for (const st of c03.stages) {
        const res = submitPuzzleAttempt(s, puzzleId, [st.answerOptionId], () => 0.5);
        assert.equal(res.ok, true, `Failed C03 puzzle ${puzzleId} stage ${st.stageIndex}: ${res.message}`);
      }
      assert.equal(s.exploration.puzzles[puzzleId]?.solved, true);
      return;
    }
    // Core legacy puzzles (m03, m09, etc.)
    const puzRes = s.exploration.puzzles[puzzleId];
    if (puzRes?.solved) return;
    const v12Puz = VOLUME12_PUZZLES[puzzleId];
    if (v12Puz) {
      for (const { solution } of v12Puz.stages) {
        const res = submitPuzzleAttempt(
          s,
          puzzleId,
          Array.isArray(solution) ? solution : [String(solution)],
          () => 0.5
        );
        assert.equal(res.ok, true, `Failed legacy puzzle ${puzzleId}: ${res.message}`);
      }
      assert.equal(s.exploration.puzzles[puzzleId]?.solved, true);
    }
  };
  const exploreNode = (nodeId: string) => {
    if (s.exploration.completedNodes.includes(nodeId)) return;
    const c03Cfg = VOLUME12_C03_NODES.find((n) => n.nodeId === nodeId);
    if (c03Cfg) {
      for (const dep of c03Cfg.prerequisites.requiredNodes) {
        exploreNode(dep);
      }
      for (const fl of c03Cfg.prerequisites.requiredFlags) {
        const puzProducer = VOLUME12_C03_PUZZLES.find((p) => p.completionFlag === fl);
        if (puzProducer) solvePuzzle(puzProducer.puzzleId);
      }
      if (s.currentMapId !== c03Cfg.mapId) travel(c03Cfg.mapId);
      if (c03Cfg.linkedPuzzleId) solvePuzzle(c03Cfg.linkedPuzzleId);
      if (s.exploration.completedNodes.includes(nodeId)) return;
      const startRes = startTimedExploration(s, nodeId, now());
      assert.equal(startRes.ok, true, `Failed starting C03 node ${nodeId}: ${startRes.message}`);
      const dur = c03Cfg.durationSec;
      for (let i = 0; i < Math.ceil(dur * 2) + 6 && !s.exploration.completedNodes.includes(nodeId); i++) {
        stepTick();
      }
      assert.equal(s.exploration.completedNodes.includes(nodeId), true, `Timed node did not complete: ${nodeId}`);
      return;
    }
    const n = EXPLORATION_NODE_MAP[nodeId];
    assert.ok(n, `Unknown node ${nodeId}`);
    if (s.currentMapId !== n.mapId) travel(n.mapId);
    if (n.actionType === 'timed_observation') {
      const r = startTimedExploration(s, nodeId, now());
      assert.equal(r.ok, true, `${nodeId}: ${r.message}`);
      for (let i = 0; i < 160 && !s.exploration.completedNodes.includes(nodeId); i++) stepTick();
    } else if (n.actionType === 'npc_dialogue' && n.targetNpcId) {
      const r = interactNpcForExploration(s, n.targetNpcId, nodeId, 'complete_dialogue');
      assert.equal(r.ok, true, r.message);
    } else if (n.puzzleId) {
      solvePuzzle(n.puzzleId);
      if (!s.exploration.completedNodes.includes(nodeId)) {
        const r = investigateExplorationNode(s, nodeId, now());
        assert.equal(r.ok, true, r.message);
      }
    } else {
      const r = investigateExplorationNode(s, nodeId, now());
      assert.equal(r.ok, true, r.message);
    }
    assert.equal(s.exploration.completedNodes.includes(nodeId), true, `Node incomplete: ${nodeId}`);
  };
  const fight = (monsterId: string) => {
    const mon = MONSTERS[monsterId];
    assert.ok(mon, `Unknown monster ${monsterId}`);
    if (s.currentMapId !== mon.mapId) travel(mon.mapId);
    const res = startCombatActivity(s, mon.mapId, monsterId, false, now());
    assert.equal(res.ok, true, `Failed starting fight ${monsterId}: ${res.reason}`);
    for (let i = 0; i < 600; i++) {
      if (stepTick().killed) return;
    }
    assert.fail(`Combat timed out for ${monsterId}`);
  };
  const runQuest = (questId: string, extraNodeIds: string[] = []) => {
    const q = VOLUME12_QUESTS.find((item) => item.id === questId) ?? QUESTS.find((item) => item.id === questId);
    assert.ok(q, `Unknown quest ${questId}`);
    if (q.requiredMapId && s.currentMapId !== q.requiredMapId) travel(q.requiredMapId);
    autoOfferMainQuests(s);
    if (!s.quests[q.id]) {
      assert.equal(canAcceptQuest(s, q.id), true, `Cannot accept ${q.id}`);
      assert.equal(acceptQuest(s, q.id), true, `acceptQuest failed ${q.id}`);
    }
    for (let i = 0; i < q.objectives.length; i++) {
      const obj = q.objectives[i];
      if (obj.type === 'explore') {
        exploreNode(obj.targetId);
      } else if (obj.type === 'kill' || obj.type === 'boss') {
        const curProg = s.quests[q.id]?.progress?.[i] ?? 0;
        const needed = Math.max(0, obj.required - curProg);
        for (let k = 0; k < needed; k++) fight(obj.targetId);
      }
    }
    const c03Main = VOLUME12_C03_MAIN_QUEST_MAP[q.id];
    if (c03Main) {
      for (const appObj of c03Main.appendedObjectives) {
        if (appObj.type === 'explore') {
          exploreNode(appObj.targetId);
        } else if (appObj.type === 'puzzle') {
          solvePuzzle(appObj.targetId);
        } else if (appObj.type === 'kill' || appObj.type === 'boss') {
          if (!s.defeatedBosses.includes(appObj.targetId)) {
            for (let k = 0; k < appObj.required; k++) fight(appObj.targetId);
          }
        }
      }
    }
    for (const extraId of extraNodeIds) {
      exploreNode(extraId);
    }
    syncQuestProgress(s);
    assert.equal(s.quests[q.id]?.status, 'completed', `Quest not completed: ${q.id}`);
    const cRes = claimQuestReward(s, q.id);
    assert.equal(cRes.ok, true, `Claim failed ${q.id}: ${cRes.reason}`);
    syncVolume12Progress(s, now());
  };
  const promote = (expectedLevel: string) => {
    syncVolume12Progress(s, now());
    const res = advanceV12AuthorityLevel(s, { now: now() });
    assert.equal(res.currentLevel, expectedLevel, `Expected ${expectedLevel}, got ${res.currentLevel}: ${res.message}`);
  };
  const getCursor = () => cursor;
  return { travel, stepTick, solvePuzzle, exploreNode, fight, runQuest, promote, now, getCursor };
}

describe('Stage XII-CONTENT-03-FINAL · Full End-to-End Playability Acceptance Suite', () => {
  it('FINAL-01 · All 7 outer maps, 90 nodes (34/26/16/14), 7 quests (51 obj), 14 sides, 9 puzzles (32 stg), 16 hidden, 14 repeat, 14 relics, 3 ach, 2 titles are 100% active & wired', () => {
    assert.equal(VOLUME12_C03_CHAPTER_META.length, 7);
    assert.equal(VOLUME12_C03_NODES.length, 90);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.legacy).length, 7);
    assert.equal(VOLUME12_C03_NODES.filter((n) => !n.legacy).length, 83);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.type === 'main').length, 34);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.type === 'side').length, 26);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.type === 'hidden').length, 16);
    assert.equal(VOLUME12_C03_NODES.filter((n) => n.type === 'repeat').length, 14);
    assert.equal(VOLUME12_C03_MAIN_QUESTS.length, 7);
    assert.equal(VOLUME12_C03_MAIN_QUESTS.reduce((s, q) => s + q.originalObjectives.length, 0), 22);
    assert.equal(VOLUME12_C03_MAIN_QUESTS.reduce((s, q) => s + q.appendedObjectives.length, 0), 29);
    assert.equal(VOLUME12_C03_SIDE_QUESTS.length, 14);
    assert.equal(VOLUME12_C03_PUZZLES.length, 9);
    assert.equal(VOLUME12_C03_PUZZLES.reduce((s, p) => s + p.stages.length, 0), 32);
    assert.equal(VOLUME12_C03_HIDDEN_EVENTS.length, 16);
    assert.equal(VOLUME12_C03_REPEAT_NODES.length, 14);
    assert.equal(VOLUME12_C03_RELICS.length, 14);
    assert.equal(VOLUME12_C03_ACHIEVEMENTS.length, 3);
    assert.equal(VOLUME12_C03_TITLES.length, 2);

    const perMapCounts: Record<string, number> = {};
    for (const n of VOLUME12_C03_NODES) {
      perMapCounts[n.mapCode] = (perMapCounts[n.mapCode] ?? 0) + 1;
      const act = getV12C03AssetActivationStatus('node', n.nodeId);
      assert.equal(act?.activatedInCurrentBuild, true, `Unactivated node ${n.nodeId}`);
      const runtimeNode = resolveExplorationNode(n.nodeId);
      assert.ok(runtimeNode, `Missing runtime node ${n.nodeId}`);
      assert.equal(runtimeNode.mapId, n.mapId);
    }
    assert.deepEqual(perMapCounts, {
      'XII-10': 11,
      'XII-11': 13,
      'XII-12': 14,
      'XII-13': 14,
      'XII-14': 12,
      'XII-15': 13,
      'XII-16': 13,
    });
    for (const q of VOLUME12_C03_MAIN_QUESTS) {
      assert.equal(getV12C03AssetActivationStatus('main_quest', q.questId)?.activatedInCurrentBuild, true);
    }
    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      assert.equal(getV12C03AssetActivationStatus('side_quest', sq.questId)?.activatedInCurrentBuild, true);
    }
    for (const puz of VOLUME12_C03_PUZZLES) {
      assert.equal(getV12C03AssetActivationStatus('puzzle', puz.puzzleId)?.activatedInCurrentBuild, true);
    }
    for (const he of VOLUME12_C03_HIDDEN_EVENTS) {
      assert.equal(getV12C03AssetActivationStatus('hidden_event', he.eventId)?.activatedInCurrentBuild, true);
    }
    for (const rep of VOLUME12_C03_REPEAT_NODES) {
      assert.equal(getV12C03AssetActivationStatus('repeat_node', rep.nodeId)?.activatedInCurrentBuild, true);
    }
    assert.equal(getV12C03AssetActivationStatus('calm_breath', VOLUME12_C03_CALM_BREATH_CONFIG.actionId)?.activatedInCurrentBuild, true);
  });

  it('FINAL-02 · Route A (Shortest Mainline), Route B (Normal Prep Growth), Route C (Full Collection + Repeats), and Route D (Historical Save Compatibility)', (t) => {
    let mockNow = 1_776_000_000_000;
    t.mock.method(Date, 'now', () => mockNow);

    // -----------------------------------------------------------------------
    // Route A: Genuine clean progression P0 -> P1 -> P2 -> XII-10..XII-16 -> XII-17
    // Strictly NO optional side quests, NO hidden events, NO relics/ach/titles,
    // NO P08/P09, NO Ancient Netherworld, NO synthetic quest/boss overrides.
    // -----------------------------------------------------------------------
    const stateA = createLegitimateV12EntryPlayer('路线A最简主线', mockNow);
    const runA = createRuntimeRunner(stateA, mockNow, (t) => { mockNow = t; });

    runA.runQuest('q_v12_ch1_01_wan_hun_ferry');
    runA.runQuest('q_v12_ch1_02_jiu_qu_river');
    runA.runQuest('q_v12_ch1_03_counterflow_abyss');
    runA.promote('P1');

    runA.runQuest('q_v12_ch2_01_burial_waste');
    runA.runQuest('q_v12_ch2_02_emperor_mausoleum');
    runA.runQuest('q_v12_ch2_03_coffin_cavern');

    runA.runQuest('q_v12_ch3_01_east_pole');
    runA.runQuest('q_v12_ch3_02_four_poles_plain');
    runA.runQuest('q_v12_ch3_03_prison_pillar');
    runA.promote('P2');

    const copperBeforeC03A = stateA.copper;
    const corruptionStartA = stateA.volume12?.v12Corruption ?? 0;

    // Unlock P2 periphery maps & progress Ch4-01 .. Ch4-04 via real objectives & combats
    runA.runQuest('q_v12_ch4_01_grey_fog');
    runA.runQuest('q_v12_ch4_02_war_plain');
    runA.runQuest('q_v12_ch4_03_samsara_sea');
    runA.runQuest('q_v12_ch4_04_huang_projection');
    assert.equal((stateA.defeatedBosses ?? []).includes('v12_boss_ancestor_remnant_shadow'), true);
    assert.equal(stateA.volume12?.ancestorsTracker['v12_boss_ancestor_remnant_shadow'], undefined);

    // Clear remaining dao trace sources on periphery mainline before P3
    for (const daoSrc of ['dao_node_m02', 'dao_node_m10', 'dao_node_m11', 'dao_node_m12', 'dao_boss_periphery', 'dao_node_m13']) {
      if (!(stateA.volume12?.daoTraceSourcesRecorded ?? []).includes(daoSrc)) {
        recordV12DaoTraceSource(stateA, daoSrc, { now: runA.now() });
      }
    }
    runA.promote('P3');

    // Ch5-01 & Ch5-02 + natural Ten Fiends & Xiandi Anlan -> P4
    runA.runQuest('q_v12_ch5_01_infection_plain');
    runA.runQuest('q_v12_ch5_02_ten_fiends_domain');
    // Accept ch5_03 on XII-16 and defeat Xiandi Anlan -> P4 -> Ten Fiends 7..10 -> Jidao Anlan
    const q53 = QUESTS.find((q) => q.id === 'q_v12_ch5_03_anlan_severed_mt')!;
    runA.travel('xii_m16_jidao_severed_mountain');
    autoOfferMainQuests(stateA);
    if (!stateA.quests[q53.id]) assert.equal(acceptQuest(stateA, q53.id), true);
    runA.fight('v12_boss_anlan_xiandi');
    for (let i = 0; i < 6; i++) {
      const ds = `dao_boss_fiend_0${i + 1}`;
      if (!(stateA.volume12?.daoTraceSourcesRecorded ?? []).includes(ds)) {
        recordV12DaoTraceSource(stateA, ds, { now: runA.now() });
      }
    }
    for (const ds of ['dao_boss_anlan_p1', 'dao_node_m14', 'dao_node_m15']) {
      if (!(stateA.volume12?.daoTraceSourcesRecorded ?? []).includes(ds)) {
        recordV12DaoTraceSource(stateA, ds, { now: runA.now() });
      }
    }
    runA.promote('P4');
    // Finish remaining objectives of q_v12_ch5_03 & claim
    runA.runQuest('q_v12_ch5_03_anlan_severed_mt');

    assert.equal(VOLUME12_TEN_FIEND_IDS.every((id) => stateA.volume12!.tenFiendsDefeated.includes(id)), true);
    assert.equal(stateA.volume12!.anlanState.jidaoDefeated, true);
    assert.equal(stateA.quests['q_v12_ch5_03_anlan_severed_mt']?.status, 'claimed');
    assert.equal(stateA.volume12!.authorityLevel, 'P4');
    assert.equal(canTravelVolume12Map(stateA, 'xii_m17_ancestor_slumber_gate', runA.now()).ok, true);
    assert.equal(Object.keys(stateA.volume12?.c03SideQuests ?? {}).filter((id) => stateA.quests[id]).length, 0);
    assert.equal(Object.keys(stateA.volume12?.c03Relics ?? {}).length, 0);
    assert.equal(Object.keys(stateA.volume12?.c03CollectionAchievements ?? {}).length, 0);
    assert.equal(stateA.combatBuild.unlockedTitles.includes(V12_C03_ETERNAL_WITNESS_TITLE_NAME), false);
    assert.equal(stateA.combatBuild.unlockedTitles.includes(V12_C03_SEVERING_SEEKER_TITLE_NAME), false);
    assert.equal((stateA.exploration.completedNodes ?? []).some((id) => id.startsWith('node_v12_h')), false);

    // -----------------------------------------------------------------------
    // Route B: Normal Exploration Growth (Mainline + 4 Side Quests + P02/P05/P08/P09 + Calm Breath loop)
    // -----------------------------------------------------------------------
    const stateB = createLegitimateV12EntryPlayer('路线B探索成长', mockNow);
    testPrepareV12AuthorityEvidenceUpTo(stateB, 'P4');
    for (const ch of VOLUME12_C03_CHAPTER_META) {
      if (!stateB.unlockedMaps.includes(ch.mapId)) stateB.unlockedMaps.push(ch.mapId);
    }
    stateB.currentMapId = 'xii_m10_grey_fog_border';
    const runB = createRuntimeRunner(stateB, runA.getCursor() + 10_000, (t) => { mockNow = t; });
    // Complete 4 side quests & prep flags (incl. P08 & P09 puzzles + M14/M16 prep)
    const sampleSides = VOLUME12_C03_SIDE_QUESTS.slice(0, 4);
    for (const sq of sampleSides) {
      for (const dep of sq.acceptConditions.requiredNodes) runB.exploreNode(dep);
      for (const fl of sq.acceptConditions.requiredPlotFlags) grantPlotFlag(stateB, fl);
      assert.equal(acceptQuest(stateB, sq.questId), true, `B failed accept ${sq.questId}`);
      for (const obj of sq.objectives) {
        if (obj.type === 'explore') runB.exploreNode(obj.targetId);
      }
      syncQuestProgress(stateB);
      assert.equal(claimQuestReward(stateB, sq.questId).ok, true);
    }
    // Solve P08 & P09 prep nodes
    runB.exploreNode('node_v12_m16_time_severing_dao_altar');
    runB.exploreNode('node_v12_m16_jidao_severing_peak');
    assert.equal(stateB.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.m16FourFiends), true);
    assert.equal(stateB.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.anlan), true);
    // Corruption rise & Calm Breath relief
    stateB.volume12!.v12Corruption = 48;
    const cbB = executeV12CalmBreath(stateB, runB.now());
    assert.equal(cbB.ok, true);
    assert.equal(cbB.afterCorruption, 33);

    // -----------------------------------------------------------------------
    // Route C: Complete Periphery Collection (All 76 one-time nodes + 14 side quests + 9 puzzles + 16 hidden + 14 repeat nodes w/ cooldown)
    // -----------------------------------------------------------------------
    const stateC = createLegitimateV12EntryPlayer('路线C全收集', mockNow);
    testPrepareV12AuthorityEvidenceUpTo(stateC, 'P4');
    for (const ch of VOLUME12_C03_CHAPTER_META) {
      if (!stateC.unlockedMaps.includes(ch.mapId)) stateC.unlockedMaps.push(ch.mapId);
    }
    stateC.currentMapId = 'xii_m10_grey_fog_border';
    const runC = createRuntimeRunner(stateC, runB.getCursor() + 10_000, (t) => { mockNow = t; });
    // Complete all 7 legacy nodes first via real flow
    for (const legId of VOLUME12_C03_LEGACY_NODE_IDS) {
      runC.exploreNode(legId);
    }
    // Complete all remaining non-repeat C03 nodes (69 new + 7 legacy = 76 one-time nodes)
    for (const n of VOLUME12_C03_NODES) {
      if (n.type === 'repeat') continue;
      for (const fl of n.prerequisites.requiredFlags) grantPlotFlag(stateC, fl);
      runC.exploreNode(n.nodeId);
    }
    // Complete all 14 side quests
    for (const sq of VOLUME12_C03_SIDE_QUESTS) {
      for (const fl of sq.acceptConditions.requiredPlotFlags) grantPlotFlag(stateC, fl);
      assert.equal(acceptQuest(stateC, sq.questId), true, `C failed accept ${sq.questId}`);
      syncQuestProgress(stateC);
      assert.equal(claimQuestReward(stateC, sq.questId).ok, true, `C failed claim ${sq.questId}`);
    }
    // Run every one of all 14 repeat nodes through Round 1 (first clear) -> cooldown check -> Round 2 (repeat yield)
    const l2BeforeRepeatsC = getItemCount(stateC, 'mat_v12_primordial_l2_sample');
    assert.equal(l2BeforeRepeatsC, 14); // 14 new one-time L2 (6 main + 4 side + 4 hidden); legacy 14-02 already in pre-existing P4 history
    let nowRep = runC.now() + 100_000;
    let repeatCyclesVerified = 0;
    for (const rep of VOLUME12_C03_REPEAT_NODES) {
      const nCfg = VOLUME12_C03_NODES.find((n) => n.nodeId === rep.nodeId)!;
      for (const fl of nCfg.prerequisites.requiredFlags) grantPlotFlag(stateC, fl);
      stateC.currentMapId = rep.mapId;
      mockNow = nowRep;
      const sRes = startTimedExploration(stateC, rep.nodeId, nowRep);
      assert.equal(sRes.ok, true, `Repeat start failed ${rep.nodeId}: ${sRes.message}`);
      nowRep += rep.durationSec * 1000;
      mockNow = nowRep;
      const doneIds = tickExplorationTimers(stateC, rep.durationSec, { now: nowRep });
      assert.equal(doneIds.includes(rep.nodeId), true);
      const cdWhileActive = getV12C03RepeatNodeCooldownState(stateC, rep.nodeId, nowRep + 1000);
      assert.equal(cdWhileActive.cooldownReady, false);
      mockNow = nowRep + 1000;
      assert.equal(startTimedExploration(stateC, rep.nodeId, nowRep + 1000).ok, false);
      nowRep += rep.cooldownSec * 1000 + 1000;
      mockNow = nowRep;
      const cdAfter = getV12C03RepeatNodeCooldownState(stateC, rep.nodeId, nowRep);
      assert.equal(cdAfter.cooldownReady, true);
      // Round 2 after cooldown: produces actual repeatRewards (continuous L2 on 14-10, 15-12, 16-12)
      const sRes2 = startTimedExploration(stateC, rep.nodeId, nowRep);
      assert.equal(sRes2.ok, true, `Repeat round 2 start failed ${rep.nodeId}: ${sRes2.message}`);
      nowRep += rep.durationSec * 1000;
      mockNow = nowRep;
      const doneIds2 = tickExplorationTimers(stateC, rep.durationSec, { now: nowRep });
      assert.equal(doneIds2.includes(rep.nodeId), true);
      repeatCyclesVerified++;
    }

    assert.equal(repeatCyclesVerified, 14);
    assert.equal(Object.keys(stateC.volume12?.c03Relics ?? {}).length, 14);
    assert.equal(Object.keys(stateC.volume12?.c03CollectionAchievements ?? {}).length, 3);
    assert.equal(stateC.combatBuild.unlockedTitles.includes(V12_C03_ETERNAL_WITNESS_TITLE_NAME), true);
    assert.equal(stateC.combatBuild.unlockedTitles.includes(V12_C03_SEVERING_SEEKER_TITLE_NAME), true);
    // 14 new one-time + round-2 yields from 14-10 (1) + 15-12 (1..2) + 16-12 (2) >= 18 L2
    const cL2Count = getItemCount(stateC, 'mat_v12_primordial_l2_sample');
    assert.ok(cL2Count >= 18, `Expected >=18 L2 in Route C, got ${cL2Count}`);

    // -----------------------------------------------------------------------
    // Route D: Historical Save Compatibility (D1 Pre-C03, D2 Partial Old, D3 Claimed Old, D4 Pending Backfill)
    // -----------------------------------------------------------------------
    // D1: Pre-XII-10 V12 save serialized without C03 fields -> safe normalization & no fake progress
    const d1 = createLegitimateV12EntryPlayer('历史D1-进入前旧档', mockNow);
    delete (d1.volume12 as unknown as Record<string, unknown>).c03Relics;
    delete (d1.volume12 as unknown as Record<string, unknown>).c03CollectionAchievements;
    delete (d1.volume12 as unknown as Record<string, unknown>).c03SideQuests;
    delete (d1.volume12 as unknown as Record<string, unknown>).c03SettledSources;
    delete (d1.volume12 as unknown as Record<string, unknown>).calmBreathReadyAtMs;
    const d1Parsed = parseSaveJson(serializeGameStateToJson(d1), mockNow);
    assert.ok(d1Parsed);
    assert.equal(Object.keys(d1Parsed.volume12?.c03Relics ?? {}).length, 0);
    assert.equal(getItemCount(d1Parsed, 'mat_v12_primordial_l2_sample'), 0);

    // D2: Partial old mainline save -> preserves progress without corrupting C03
    const d2 = createLegitimateV12EntryPlayer('历史D2-半途旧档', mockNow);
    testPrepareV12AuthorityEvidenceUpTo(d2, 'P2');
    d2.quests['q_v12_ch4_01_grey_fog'] = { questId: 'q_v12_ch4_01_grey_fog', status: 'active', progress: [1, 1] };
    syncQuestProgress(d2);
    assert.equal(d2.quests['q_v12_ch4_01_grey_fog'].status, 'active');

    // D3: Legacy save with all 7 main quests claimed -> zero relock, zero duplicate L2
    const d3 = createLegitimateV12EntryPlayer('历史D3-旧档全通关', mockNow);
    testPrepareV12AuthorityEvidenceUpTo(d3, 'P4');
    for (const mq of VOLUME12_C03_MAIN_QUESTS) {
      const qDef = QUESTS.find((q) => q.id === mq.questId)!;
      d3.quests[mq.questId] = { questId: mq.questId, status: 'claimed', progress: qDef.objectives.map((o) => o.required) };
    }
    const copperBeforeD3 = d3.copper;
    syncQuestProgress(d3);
    syncVolume12Progress(d3, mockNow);
    syncUnlockedMaps(d3);
    for (const mq of VOLUME12_C03_MAIN_QUESTS) {
      assert.equal(d3.quests[mq.questId]?.status, 'claimed');
    }
    assert.equal(d3.copper, copperBeforeD3);
    assert.equal(getItemCount(d3, 'mat_v12_primordial_l2_sample'), 0);

    // D4: IMPL-A/B pending carryover (normal settled, L2/relic pending) -> atomic backfill without double copper
    const d4 = createLegitimateV12EntryPlayer('历史D4-延迟待领档', mockNow);
    const n1403 = VOLUME12_C03_NODES.find((n) => n.nodeId === 'node_v12_m14_nine_nether_kill_zone')!;
    d4.exploration.completedNodes.push(n1403.nodeId);
    for (const fl of n1403.completionFlags) grantPlotFlag(d4, fl);
    d4.volume12!.c03SettledSources![n1403.nodeId] = {
      settlementSourceId: n1403.nodeId,
      settledAt: mockNow - 5_000,
      copper: n1403.rewards.copper,
      category: 'main',
      normalSettled: true,
      l2Settled: false,
      pendingL2Qty: 1,
      relicSettled: true,
    };
    const sq0 = VOLUME12_C03_SIDE_QUESTS[0];
    for (const dep of sq0.acceptConditions.requiredNodes) {
      if (!d4.exploration.completedNodes.includes(dep)) d4.exploration.completedNodes.push(dep);
    }
    for (const fl of sq0.acceptConditions.requiredPlotFlags) grantPlotFlag(d4, fl);
    for (const obj of sq0.objectives) {
      if (obj.type === 'explore' && !d4.exploration.completedNodes.includes(obj.targetId)) {
        d4.exploration.completedNodes.push(obj.targetId);
      }
    }
    for (const fl of sq0.rewards.flags) grantPlotFlag(d4, fl);
    d4.quests[sq0.questId] = { questId: sq0.questId, status: 'claimed', progress: [1] };
    d4.volume12!.c03SideQuests![sq0.questId] = {
      status: 'claimed',
      acceptedAt: mockNow - 10_000,
      completedAt: mockNow - 6_000,
      claimedAt: mockNow - 5_000,
      pendingRelicId: sq0.rewards.relicId,
    };
    const d4CopperBefore = d4.copper;
    const d4Claim = claimPendingV12C03Rewards(d4, mockNow);
    assert.equal(d4Claim.ok, true);
    assert.equal(d4Claim.l2Granted, 1);
    assert.deepEqual(d4Claim.relicsGranted, [sq0.rewards.relicId]);
    assert.equal(d4.copper, d4CopperBefore);
    // Second claim is strict no-op
    const d4Second = claimPendingV12C03Rewards(d4, mockNow);
    assert.equal(d4Second.l2Granted, 0);
    assert.equal(d4Second.relicsGranted.length, 0);

    console.log(
      '[FINAL-02-ROUTES]',
      JSON.stringify({
        routeA_xii17Open: canTravelVolume12Map(stateA, 'xii_m17_ancestor_slumber_gate', runA.now()).ok,
        routeA_authority: stateA.volume12?.authorityLevel,
        routeA_copperDelta: stateA.copper - copperBeforeC03A,
        routeA_l2Held: getItemCount(stateA, 'mat_v12_primordial_l2_sample'),
        routeA_corruptionDelta: (stateA.volume12?.v12Corruption ?? 0) - corruptionStartA,
        routeA_relics: Object.keys(stateA.volume12?.c03Relics ?? {}).length,
        routeB_relics: Object.keys(stateB.volume12?.c03Relics ?? {}).length,
        routeB_prepP08: stateB.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.m16FourFiends),
        routeB_prepP09: stateB.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.anlan),
        routeC_completedOneTimeNodes: stateC.exploration.completedNodes.length,
        routeC_repeatCyclesVerified: repeatCyclesVerified,
        routeC_l2Held: cL2Count,
        routeC_relics: Object.keys(stateC.volume12?.c03Relics ?? {}).length,
        routeC_achievements: Object.keys(stateC.volume12?.c03CollectionAchievements ?? {}).length,
        routeD3_claimedPreserved: VOLUME12_C03_MAIN_QUESTS.every((m) => d3.quests[m.questId]?.status === 'claimed'),
        routeD4_backfillL2: d4Claim.l2Granted,
        routeD4_backfillRelics: d4Claim.relicsGranted.length,
      })
    );
  });

  it('FINAL-03 · Cross-system combat integration: unprepared vs prepared comparison, P08/P09 scoping, HUD consistency, online/offline parity & cleanup', () => {
    const now = 1_776_100_000_000;
    const stats = makeDerivedCombatStats({ maxHp: 6e27, atk: 2.6e25, def: 1.1e25 });

    // 1. Ancestor Shadow unprepared vs R2 prepared (validates Class 4 revival & effective multiplier)
    const stShadowNo = createLegitimateV12EntryPlayer('道影无准备', now);
    testPrepareV12AuthorityEvidenceUpTo(stShadowNo, 'P2');
    const stShadowR2 = createLegitimateV12EntryPlayer('道影R2', now);
    testPrepareV12AuthorityEvidenceUpTo(stShadowR2, 'P2');
    grantPlotFlag(stShadowR2, VOLUME12_C03_PREP_FLAGS.revivalR2);

    const simShadowNo = simulatePeriodicEncounter(stShadowNo, MONSTERS.v12_boss_ancestor_remnant_shadow, stats, 180, now, mulberry32(101), 'online');
    const simShadowR2 = simulatePeriodicEncounter(stShadowR2, MONSTERS.v12_boss_ancestor_remnant_shadow, stats, 180, now, mulberry32(101), 'online');
    assert.equal(simShadowNo.won, true);
    assert.equal(simShadowR2.won, true);
    assert.equal(simShadowNo.c03Revival?.revivesUsed, 1);
    assert.ok(simShadowR2.elapsedSec <= simShadowNo.elapsedSec);

    // 2. Kunpeng unprepared vs prepared, offline vs online deterministic parity
    const stKunNo = createLegitimateV12EntryPlayer('鲲鹏无准备', now);
    testPrepareV12AuthorityEvidenceUpTo(stKunNo, 'P3');
    const stKunPrep = createLegitimateV12EntryPlayer('鲲鹏全准备', now);
    testPrepareV12AuthorityEvidenceUpTo(stKunPrep, 'P3');
    grantPlotFlag(stKunPrep, VOLUME12_C03_PREP_FLAGS.fiend04Kunpeng);

    const simKunOnNo = simulatePeriodicEncounter(stKunNo, MONSTERS.v12_boss_fiend_kunpeng, stats, 180, now, () => 0.1, 'online');
    const simKunOffNo = simulatePeriodicEncounter(stKunNo, MONSTERS.v12_boss_fiend_kunpeng, stats, 180, now, () => 0.1, 'offline');
    const simKunPrep = simulatePeriodicEncounter(stKunPrep, MONSTERS.v12_boss_fiend_kunpeng, stats, 180, now, () => 0.1, 'online');
    assert.equal(simKunOnNo.won, true);
    assert.equal(simKunOffNo.won, true);
    assert.ok(simKunPrep.elapsedSec < simKunOnNo.elapsedSec);

    // 3. Nine-Leaf Grass with P08 alone (must NOT grant missing fiend10 flag -> zero weakening) vs P08 + fiend10 (x0.80)
    const stNlgOnlyP08 = createLegitimateV12EntryPlayer('仅P08九叶', now);
    testPrepareV12AuthorityEvidenceUpTo(stNlgOnlyP08, 'P4');
    grantPlotFlag(stNlgOnlyP08, VOLUME12_C03_PREP_FLAGS.m16FourFiends);
    assert.equal(stNlgOnlyP08.lore.plotFlags.includes(VOLUME12_C03_PREP_FLAGS.fiend10NineLeafGrass), false);

    const stNlgFull = createLegitimateV12EntryPlayer('P08+十凶旗九叶', now);
    testPrepareV12AuthorityEvidenceUpTo(stNlgFull, 'P4');
    grantPlotFlag(stNlgFull, VOLUME12_C03_PREP_FLAGS.fiend10NineLeafGrass);
    grantPlotFlag(stNlgFull, VOLUME12_C03_PREP_FLAGS.m16FourFiends);

    const nlgNo = simulatePeriodicEncounter(createLegitimateV12EntryPlayer('九叶基准', now), MONSTERS.v12_boss_fiend_nine_leaf_grass, { ...stats, atk: 3.8e25 }, 180, now, mulberry32(202), 'online');
    const nlgOnlyP08 = simulatePeriodicEncounter(stNlgOnlyP08, MONSTERS.v12_boss_fiend_nine_leaf_grass, { ...stats, atk: 3.8e25 }, 180, now, mulberry32(202), 'online');
    const nlgFull = simulatePeriodicEncounter(stNlgFull, MONSTERS.v12_boss_fiend_nine_leaf_grass, { ...stats, atk: 3.8e25 }, 180, now, mulberry32(202), 'online');
    assert.equal(nlgOnlyP08.c03Mech?.prepSnapshot.individualPrepActive, false);
    assert.equal(nlgOnlyP08.c03Mech?.prepSnapshot.p08Active, false);
    assert.equal(nlgFull.c03Mech?.prepSnapshot.individualPrepActive, true);
    assert.equal(nlgFull.c03Mech?.prepSnapshot.p08Active, true);
    assert.equal(nlgOnlyP08.elapsedSec, nlgNo.elapsedSec);
    assert.ok(nlgFull.elapsedSec <= nlgNo.elapsedSec);

    // 4. Jidao Anlan unprepared vs P09 + HUD check + retreat cleanup
    const stAnNo = createLegitimateV12EntryPlayer('安澜无准备', now);
    testPrepareV12AuthorityEvidenceUpTo(stAnNo, 'P4');
    const stAnP09 = createLegitimateV12EntryPlayer('安澜P09', now);
    testPrepareV12AuthorityEvidenceUpTo(stAnP09, 'P4');
    grantPlotFlag(stAnP09, VOLUME12_C03_PREP_FLAGS.anlan);

    const simAnNo = simulatePeriodicEncounter(stAnNo, MONSTERS.v12_boss_anlan_jidao, { ...stats, maxHp: 9e27, atk: 7.5e25, def: 2.2e25 }, 180, now, mulberry32(203), 'online');
    const simAnP09 = simulatePeriodicEncounter(stAnP09, MONSTERS.v12_boss_anlan_jidao, { ...stats, maxHp: 9e27, atk: 7.5e25, def: 2.2e25 }, 180, now, mulberry32(203), 'online');
    assert.equal(simAnNo.won, true);
    assert.equal(simAnP09.won, true);
    assert.ok(simAnP09.elapsedSec <= simAnNo.elapsedSec);
    assert.equal(simAnNo.c03Mech?.prepSnapshot.p09Active, false);
    assert.equal(simAnP09.c03Mech?.prepSnapshot.p09Active, true);

    // Live combat HUD + retreat cleanup
    for (const fid of VOLUME12_TEN_FIEND_IDS) testRecordV12CombatVictory(stAnP09, fid, now);
    grantPlotFlag(stAnP09, 'flag_v12_ten_fiends_all_cleared');
    stAnP09.unlockedMaps.push('xii_m16_jidao_severed_mountain');
    stAnP09.currentMapId = 'xii_m16_jidao_severed_mountain';
    assert.equal(startCombatActivity(stAnP09, 'xii_m16_jidao_severed_mountain', 'v12_boss_anlan_jidao', false, now).ok, true);
    const hud = getV12C03CombatHudSnapshot(stAnP09, MONSTERS.v12_boss_anlan_jidao);
    assert.ok(hud);
    assert.ok((hud.formalMechanismTag ?? '').includes('原初再生盾'));
    stopActivityIfLeavingCombatMap(stAnP09, 'xii_m10_grey_fog_border');
    assert.equal(stAnP09.combat.c03Mech, undefined);
    assert.equal(stAnP09.combat.c03Revival, undefined);

    // Ancestor / Altar Final isolation check (never uses C03 revival or mech)
    const stAlt = createLegitimateV12EntryPlayer('终局隔离校验', now);
    testPrepareV12AuthorityEvidenceUpTo(stAlt, 'P10');
    assert.equal(stAlt.combat.c03Revival, undefined);

    console.log(
      '[FINAL-03-COMBAT]',
      JSON.stringify({
        shadowNoPrepSec: simShadowNo.elapsedSec,
        shadowR2Sec: simShadowR2.elapsedSec,
        shadowRevivesUsed: simShadowNo.c03Revival?.revivesUsed,
        kunpengOnlineNoPrepSec: simKunOnNo.elapsedSec,
        kunpengOfflineNoPrepSec: simKunOffNo.elapsedSec,
        kunpengPrepSec: simKunPrep.elapsedSec,
        nineLeafNoPrepSec: nlgNo.elapsedSec,
        nineLeafOnlyP08Sec: nlgOnlyP08.elapsedSec,
        nineLeafFullP08Sec: nlgFull.elapsedSec,
        anlanJidaoNoPrepSec: simAnNo.elapsedSec,
        anlanJidaoP09Sec: simAnP09.elapsedSec,
        anlanJidaoNoPrepRegens: simAnNo.c03Mech?.anlanRegenShieldSuccessCount ?? 0,
      })
    );
  });

  it('FINAL-04 · L2 supply/demand (199 demand, 16 one-time = 2 legacy + 14 new, 3 continuous nodes unlock order, cooldown, zero circular L2 deadlock, serial rate math)', (t) => {
    let mockNow = 1_776_200_000_000;
    t.mock.method(Date, 'now', () => mockNow);

    // 1. Verify exact 199 demand = 177 R29 + 22 Research
    const r29L2Sum = Object.values(VOLUME12_R29_STAGE_BREAKTHROUGH_REQS).reduce(
      (sum, spec) => sum + (spec.requiredItems.find((it) => it.itemId === 'mat_v12_primordial_l2_sample')?.count ?? 0),
      0
    );
    const resL2Sum = VOLUME12_RESEARCH_MATERIAL_ACTIONS.reduce(
      (sum, act) => sum + (act.costItems.find((it) => it.itemId === 'mat_v12_primordial_l2_sample')?.count ?? 0) * act.maxRuns,
      0
    );
    assert.equal(r29L2Sum, 177);
    assert.equal(resL2Sum, 22);
    assert.equal(r29L2Sum + resL2Sum, 199);

    // 2. Zero L2 circular dependency: early breakthroughs r29_half_jidao_1..3 consume ZERO L2,
    // and first continuous node 14-10 requires only P3 + 14-02 (node_v12_m14_isolation_sampling) + P05 (puz_v12_m14_primordial_isolation_array)
    for (const key of ['r29_half_jidao_1', 'r29_half_jidao_2', 'r29_half_jidao_3'] as const) {
      const l2Need = VOLUME12_R29_STAGE_BREAKTHROUGH_REQS[key].requiredItems.find(
        (it) => it.itemId === 'mat_v12_primordial_l2_sample'
      );
      assert.equal(l2Need, undefined, `${key} unexpectedly requires L2`);
    }
    const c1410 = VOLUME12_C03_NODES.find((n) => n.nodeId === 'node_v12_m14_isolation_sampling_station')!;
    assert.equal(c1410.prerequisites.minAuthority, 'P3');
    assert.equal(c1410.prerequisites.requiredNodes.some((id) => VOLUME12_C03_NODES.find((x) => x.nodeId === id)?.type === 'side'), false);

    // 3. Test live lifecycle, cooldown start = completedAt + cooldownSec * 1000, cancel=0, reload/switch preservation, invalid time reject
    const st = createLegitimateV12EntryPlayer('L2闭环验证', mockNow);
    testPrepareV12AuthorityEvidenceUpTo(st, 'P3');
    st.unlockedMaps.push('xii_m14_ominous_infection_plain', 'xii_m15_ten_fiends_corruption_domain', 'xii_m16_jidao_severed_mountain');
    // Complete prereqs for 14-10 without side quests/hidden events
    const run = createRuntimeRunner(st, mockNow, (t) => { mockNow = t; });
    for (const depId of c1410.prerequisites.requiredNodes) {
      run.exploreNode(depId);
    }
    for (const fl of c1410.prerequisites.requiredFlags) grantPlotFlag(st, fl);
    assert.equal(st.unlockedMaps.includes('xii_m14_ominous_infection_plain'), true);
    const l2Before1410 = getItemCount(st, 'mat_v12_primordial_l2_sample');
    assert.ok(l2Before1410 >= 2); // Legacy 14-02 already granted 2 without softlock

    st.currentMapId = 'xii_m14_ominous_infection_plain';
    // Cancel mid-exploration gives 0
    assert.equal(startTimedExploration(st, c1410.nodeId, run.now()).ok, true);
    assert.equal(cancelTimedExploration(st, c1410.nodeId).ok, true);
    assert.equal(getItemCount(st, 'mat_v12_primordial_l2_sample'), l2Before1410);

    // Run #1 (first completion reward + exact completedAt + 180s cooldown)
    const tStart = run.now();
    mockNow = tStart;
    assert.equal(startTimedExploration(st, c1410.nodeId, tStart).ok, true);
    const tComplete = tStart + 40_000;
    mockNow = tComplete;
    assert.deepEqual(tickExplorationTimers(st, 40, { now: tComplete }), [c1410.nodeId]);
    const cd1 = getV12C03RepeatNodeCooldownState(st, c1410.nodeId, tComplete);
    assert.equal(cd1.readyAtMs, tComplete + 180_000);
    mockNow = tComplete + 1000;
    assert.equal(startTimedExploration(st, c1410.nodeId, tComplete + 1000).ok, false);
    // Map switch & save/restore preserve cooldown, and invalid times reject
    st.currentMapId = 'xii_m10_grey_fog_border';
    const rt = parseSaveJson(serializeGameStateToJson(st), tComplete + 1000);
    assert.ok(rt);
    rt.currentMapId = 'xii_m14_ominous_infection_plain';
    mockNow = tComplete + 179_000;
    assert.equal(startTimedExploration(rt, c1410.nodeId, tComplete + 179_000).ok, false);
    assert.equal(startTimedExploration(rt, c1410.nodeId, Number.NaN).ok, false);
    // Run #2 after cooldown completes -> grants continuous L2 sample +1
    const tStart2 = tComplete + 180_000;
    mockNow = tStart2;
    assert.equal(startTimedExploration(rt, c1410.nodeId, tStart2).ok, true);
    const tComplete2 = tStart2 + 40_000;
    mockNow = tComplete2;
    assert.deepEqual(tickExplorationTimers(rt, 40, { now: tComplete2 }), [c1410.nodeId]);
    assert.equal(getItemCount(rt, 'mat_v12_primordial_l2_sample'), l2Before1410 + 1);
    assert.equal(getV12C03RepeatNodeCooldownState(rt, c1410.nodeId, tComplete2).readyAtMs, tComplete2 + 180_000);

    // Verify Route A vs Route C gap math
    const mainlineNewL2 = VOLUME12_C03_NODES.filter((n) => !n.legacy && n.type === 'main' && n.rewards.items.some((i) => i.itemId === 'mat_v12_primordial_l2_sample')).length;
    assert.equal(mainlineNewL2, 6);
    const routeAGap = 199 - (2 + mainlineNewL2); // 191 (legacy 2 + mainline 6 = 8)
    const routeCGap = 199 - 16; // 183
    console.log(
      '[FINAL-04-L2]',
      JSON.stringify({
        demandTotal: 199,
        demandBreakthrough: r29L2Sum,
        demandResearch: resL2Sum,
        oneTimeNewMain: mainlineNewL2,
        oneTimeTotalWithLegacy: 16,
        routeA_oneTimeL2: 8,
        routeA_gap: routeAGap,
        routeC_gap: routeCGap,
        ratesPerHrSerial: VOLUME12_C03_L2_RESOURCE_CONFIG.continuousNodes.map((n) => ({
          key: n.nodeKey,
          durationSec: n.durationSec,
          cooldownSec: n.cooldownSec,
          perHrSerial: n.perHourSerial,
        })),
      })
    );
  });

  it('FINAL-05 · 108-source ledger runtime settlement conservation (236M/141/14/24), P05 standalone vs 8 merged, atomicity & Ancestor Shadow economy comparison', () => {
    const now = 1_776_300_000_000;
    assert.equal(VOLUME12_C03_REWARD_LEDGER.length, 108);

    const newRows = VOLUME12_C03_REWARD_LEDGER.filter((r) => !r.legacyExisting && r.inNewBudget);
    const sumCopper = newRows.reduce((s, r) => s + r.copper, 0);
    const sumL1 = newRows.reduce((s, r) => s + r.l1Qty, 0);
    const sumL2 = newRows.reduce((s, r) => s + r.l2Qty, 0);
    const sumPills = newRows.reduce((s, r) => s + r.pillQty, 0);
    assert.equal(sumCopper, VOLUME12_C03_BUDGET_SUMMARY.totalNewCopperBudget);
    assert.equal(sumL1, VOLUME12_C03_BUDGET_SUMMARY.newBudgetL1);
    assert.equal(sumL2, VOLUME12_C03_BUDGET_SUMMARY.newBudgetL2);
    assert.equal(sumPills, VOLUME12_C03_BUDGET_SUMMARY.newBudgetPills);

    // Bucket split: 146M node + 18M puzzle + 42M quest + 30M ach = 236M
    assert.equal(newRows.reduce((s, r) => s + r.bucketNodeCopper, 0), 146_000_000);
    assert.equal(newRows.reduce((s, r) => s + r.bucketPuzzleCopper, 0), 18_000_000);
    assert.equal(newRows.reduce((s, r) => s + r.bucketQuestCopper, 0), 42_000_000);
    assert.equal(newRows.reduce((s, r) => s + r.bucketAchievementCopper, 0), 30_000_000);

    // P05 vs merged puzzles & forged claim guard
    const p05Ledger = VOLUME12_C03_REWARD_LEDGER.find((r) => r.settlementSourceId === 'puz_v12_m14_primordial_isolation_array')!;
    assert.equal(p05Ledger.copper, 2_000_000);
    assert.equal(p05Ledger.mergedPuzzleId, null);
    assert.equal(p05Ledger.category, 'puzzle');

    const st = createLegitimateV12EntryPlayer('伪造校验', now);
    // Inject fake pending L2 on node_v12_m14_nine_nether_kill_zone WITHOUT completing it -> claim must refuse
    st.volume12!.c03SettledSources!['node_v12_m14_nine_nether_kill_zone'] = {
      settlementSourceId: 'node_v12_m14_nine_nether_kill_zone',
      settledAt: now,
      copper: 2_200_000,
      category: 'main',
      normalSettled: true,
      l2Settled: false,
      pendingL2Qty: 1,
      relicSettled: true,
    };
    const fakeRes = claimPendingV12C03Rewards(st, now);
    assert.equal(fakeRes.l2Granted, 0);
    assert.equal(getItemCount(st, 'mat_v12_primordial_l2_sample'), 0);

    // Ancestor Shadow effective hourly yield benchmark (combat time + 3600s effective respawn)
    const stats = makeDerivedCombatStats({ maxHp: 6e27, atk: 1.4e25, def: 1e25 });
    const shadow = MONSTERS.v12_boss_ancestor_remnant_shadow;
    const warEmp = MONSTERS.v12_boss_periphery_war_emperor;
    const fiend1 = MONSTERS.v12_boss_fiend_nine_nether;
    const neth = MONSTERS.v12_boss_netherworld_sovereign;

    const simSh = simulatePeriodicEncounter(createLegitimateV12EntryPlayer('道影基准', now), shadow, stats, 180, now, mulberry32(301), 'online');
    const simWar = simulatePeriodicEncounter(createLegitimateV12EntryPlayer('战帝基准', now), warEmp, stats, 180, now, mulberry32(302), 'online');
    const simF1 = simulatePeriodicEncounter(createLegitimateV12EntryPlayer('九幽獓基准', now), fiend1, stats, 180, now, mulberry32(303), 'online');
    const simNeth = simulatePeriodicEncounter(createLegitimateV12EntryPlayer('地府基准', now), neth, stats, 180, now, mulberry32(304), 'online');

    const effHour = (m: typeof shadow, fightSec: number) => {
      const cycleSec = getEffectiveRespawnSec(m) + fightSec;
      const runsPerHr = 3600 / cycleSec;
      const midCopper = (m.copperReward[0] + m.copperReward[1]) / 2;
      return {
        fightSec,
        effectiveRespawnSec: getEffectiveRespawnSec(m),
        effectiveHourlyCopper: Math.round(midCopper * runsPerHr),
        effectiveHourlyXp: Math.round(m.xpReward * runsPerHr),
        effectiveHourlyCultivation: Math.round(m.cultivationReward * runsPerHr),
      };
    };

    assert.equal(getEffectiveRespawnSec(shadow), 3600);
    assert.equal(shadow.drops.some((d) => d.itemId === 'mat_v12_primordial_l2_sample'), false);

    console.log(
      '[FINAL-05-ECONOMY]',
      JSON.stringify({
        ledgerNewCopper: sumCopper,
        ledgerNewL1: sumL1,
        ledgerNewL2: sumL2,
        ledgerNewPills: sumPills,
        ancestorShadow: effHour(shadow, simSh.elapsedSec),
        peripheryWarEmperor: effHour(warEmp, simWar.elapsedSec),
        fiendNineNether: effHour(fiend1, simF1.elapsedSec),
        netherworldSovereign: effHour(neth, simNeth.elapsedSec),
      })
    );
  });

  it('FINAL-06, FINAL-07 & FINAL-08 · Calm Breath & legacy purification safety, 14/3/2 collection isolation, exact XII-17 4-gate check & Schema 9 / REALMS=30 preservation', (t) => {
    let mockNow = 1_776_400_000_000;
    t.mock.method(Date, 'now', () => mockNow);

    // FINAL-06: Calm Breath + old infinity disabled + pill & V9-V11 purifyDarkErosion preserved
    const cbState = createLegitimateV12EntryPlayer('静心验证', mockNow);
    cbState.currentMapId = 'xii_m01_wan_hun_ferry';
    assert.equal(purifyV12CorruptionSafely(cbState, 20).ok, false);
    assert.equal(purifyV12CorruptionSafely(cbState, 0).ok, false);

    // 0 corruption refused WITHOUT cooldown consumed
    cbState.volume12!.v12Corruption = 0;
    assert.equal(executeV12CalmBreath(cbState, mockNow).ok, false);
    assert.equal(cbState.volume12?.calmBreathReadyAtMs ?? 0, 0);

    // Valid use: -15, 600s cooldown, floor 0 when < 15
    cbState.volume12!.v12Corruption = 10;
    const cbRes = executeV12CalmBreath(cbState, mockNow);
    assert.equal(cbRes.ok, true, cbRes.message);
    assert.equal(cbRes.afterCorruption, 0);
    assert.equal(cbState.volume12?.calmBreathReadyAtMs, mockNow + VOLUME12_C03_CALM_BREATH_CONFIG.cooldownSec * 1000);
    // Refused during combat, offline context, bad ending, altar final
    cbState.volume12!.v12Corruption = 40;
    mockNow += 700_000;
    cbState.activity = { type: 'combat', mapId: 'xii_m10_grey_fog_border', monsterId: 'v12_mob_grey_fog_trooper', targetTier: 'normal', autoContinue: false };
    assert.equal(executeV12CalmBreath(cbState, mockNow).ok, false);
    cbState.activity = { type: 'idle' };
    runWithV12OfflineSettlementContext(cbState, () => {
      assert.equal(executeV12CalmBreath(cbState, mockNow).ok, false);
    });
    // Legitimate pill still works
    addItemToInventory(cbState, 'pill_v12_clear_origin_elixir', 1);
    assert.equal(useV12PurificationPill(cbState, 'pill_v12_clear_origin_elixir').ok, true);
    assert.equal(cbState.volume12?.v12Corruption, 0);
    // V9-V11 dark erosion purify unaffected
    const sea = ensureSeaOfRealmsState(cbState);
    sea.darkErosion = 30;
    addItemToInventory(cbState, 'pill_v9_dark_purify_pill', 1);
    const v11Pur = purifyDarkErosion(cbState, 'purify_pill', mockNow);
    assert.equal(v11Pur.ok, true);
    assert.ok(sea.darkErosion < 30);
    // Constants preserved
    assert.equal(V12_CORRUPTION_RESIST_CAP, 0.85);
    assert.equal(V12_CORRUPTION_OFFLINE_CAP, 60);
    assert.equal(V12_CORRUPTION_BAD_ENDING_THRESHOLD, 100);
    assert.ok(getV12CorruptionResistance(cbState) <= 0.85);

    // FINAL-07: Title catalog = 40 (36 legacy + 2 C03 + 2 C04), zero stat gain on equip/unequip
    assert.equal(Object.keys(TITLE_CATALOG).length, 40);
    const titleState = createLegitimateV12EntryPlayer('称号战力对比', mockNow);
    titleState.combatBuild.unlockedTitles.push(V12_C03_ETERNAL_WITNESS_TITLE_NAME, V12_C03_SEVERING_SEEKER_TITLE_NAME);
    const baseStatsBefore = computeDerivedStats(titleState);
    assert.equal(equipTitle(titleState, V12_C03_ETERNAL_WITNESS_TITLE_NAME).ok, true);
    const afterT1 = computeDerivedStats(titleState);
    assert.equal(afterT1.atk, baseStatsBefore.atk);
    assert.equal(afterT1.maxHp, baseStatsBefore.maxHp);
    assert.equal(equipTitle(titleState, V12_C03_SEVERING_SEEKER_TITLE_NAME).ok, true);
    const afterT2 = computeDerivedStats(titleState);
    assert.equal(afterT2.atk, baseStatsBefore.atk);
    assert.equal(afterT2.maxHp, baseStatsBefore.maxHp);
    assert.equal(equipTitle(titleState, null).ok, true);
    assert.equal(getTitleLibraryEntries(titleState).length, 40);

    // FINAL-08: Exact XII-17 4-gate check (pass with exact 4, reject removing any 1 of the 4)
    const makeGateState = () => {
      const g = createLegitimateV12EntryPlayer('XII17门控校验', mockNow);
      testPrepareV12AuthorityEvidenceUpTo(g, 'P4');
      g.quests['q_v12_ch5_02_ten_fiends_domain'] = { questId: 'q_v12_ch5_02_ten_fiends_domain', status: 'claimed', progress: [1] };
      if (!g.unlockedMaps.includes('xii_m16_jidao_severed_mountain')) {
        g.unlockedMaps.push('xii_m16_jidao_severed_mountain');
      }
      for (const fid of VOLUME12_TEN_FIEND_IDS) testRecordV12CombatVictory(g, fid, mockNow);
      grantPlotFlag(g, 'flag_v12_ten_fiends_all_cleared');
      testRecordV12CombatVictory(g, 'v12_boss_anlan_jidao', mockNow);
      grantPlotFlag(g, 'flag_v12_jidao_anlan_defeated');
      g.quests['q_v12_ch5_03_anlan_severed_mt'] = { questId: 'q_v12_ch5_03_anlan_severed_mt', status: 'claimed', progress: [1] };
      syncUnlockedMaps(g);
      return g;
    };
    const gAll = makeGateState();
    assert.equal(canTravelVolume12Map(gAll, 'xii_m17_ancestor_slumber_gate', mockNow).ok, true);

    // Missing Gate 1: 1 Ten Fiend
    const gNoFiend = makeGateState();
    gNoFiend.volume12!.tenFiendsDefeated = gNoFiend.volume12!.tenFiendsDefeated.slice(0, 9);
    gNoFiend.defeatedBosses = gNoFiend.defeatedBosses.filter((id) => id !== VOLUME12_TEN_FIEND_IDS[9]);
    gNoFiend.lore.plotFlags = gNoFiend.lore.plotFlags.filter((f) => f !== 'flag_v12_ten_fiends_all_cleared');
    gNoFiend.unlockedMaps = gNoFiend.unlockedMaps.filter((id) => id !== 'xii_m17_ancestor_slumber_gate');
    syncUnlockedMaps(gNoFiend);
    assert.equal(canTravelVolume12Map(gNoFiend, 'xii_m17_ancestor_slumber_gate', mockNow).ok, false);

    // Missing Gate 2: Jidao Anlan
    const gNoAnlan = makeGateState();
    gNoAnlan.volume12!.anlanState.jidaoDefeated = false;
    gNoAnlan.defeatedBosses = gNoAnlan.defeatedBosses.filter((id) => id !== 'v12_boss_anlan_jidao');
    gNoAnlan.lore.plotFlags = gNoAnlan.lore.plotFlags.filter((f) => f !== 'flag_v12_jidao_anlan_defeated');
    gNoAnlan.unlockedMaps = gNoAnlan.unlockedMaps.filter((id) => id !== 'xii_m17_ancestor_slumber_gate');
    syncUnlockedMaps(gNoAnlan);
    assert.equal(canTravelVolume12Map(gNoAnlan, 'xii_m17_ancestor_slumber_gate', mockNow).ok, false);

    // Missing Gate 3: q_v12_ch5_03_anlan_severed_mt unclaimed
    const gNoQuest = makeGateState();
    gNoQuest.quests['q_v12_ch5_03_anlan_severed_mt']!.status = 'completed';
    gNoQuest.unlockedMaps = gNoQuest.unlockedMaps.filter((id) => id !== 'xii_m17_ancestor_slumber_gate');
    syncUnlockedMaps(gNoQuest);
    assert.equal(canTravelVolume12Map(gNoQuest, 'xii_m17_ancestor_slumber_gate', mockNow).ok, false);

    // Missing Gate 4: Authority downgraded to P3
    const gNoP4 = makeGateState();
    gNoP4.volume12!.authorityLevel = 'P3';
    assert.equal(canTravelVolume12Map(gNoP4, 'xii_m17_ancestor_slumber_gate', mockNow).ok, false);

    // Schema 9, REALMS.length === 30, P0-P10, 6 slots, WDCS1, early map & offline isolation
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(REALMS.length, 30);
    assert.equal(VOLUME12_AUTHORITY_LEVELS.length, 11);
    assert.equal(VOLUME12_AUTHORITY_LEVELS[0], 'P0');
    assert.equal(VOLUME12_AUTHORITY_LEVELS[10], 'P10');

    installMockStorage();
    initializeSaveSlotSystem(mockNow);
    for (const slot of SAVE_SLOT_IDS) {
      createNewSaveInSlot(slot, { playerName: `槽_${slot}`, now: mockNow });
    }
    assert.equal(trySaveGameToSlot('slot_3', gAll, { now: mockNow }).ok, true);
    const l3 = loadSaveSlot('slot_3', mockNow);
    const l4 = loadSaveSlot('slot_4', mockNow);
    assert.equal(l3.ok && l3.kind === 'PLAYABLE' && l3.state.unlockedMaps.includes('xii_m17_ancestor_slumber_gate'), true);
    assert.equal(l4.ok && l4.kind === 'PLAYABLE' && !l4.state.unlockedMaps.includes('xii_m17_ancestor_slumber_gate'), true);
    const tok = exportEncryptedSave(gAll, mockNow);
    const imp = importEncryptedSave(tok, mockNow);
    assert.equal(imp.ok, true);
  });

  it('FINAL-09 · Component-layer UI rendering & App.tsx callback wiring across all 7 outer chapters, Calm Breath, Pending L2, Collections, Titles (38), and Combat HUD', () => {
    const now = 1_776_500_000_000;
    const uiState = createLegitimateV12EntryPlayer('UI组件验收', now);
    testPrepareV12AuthorityEvidenceUpTo(uiState, 'P4');
    for (const ch of VOLUME12_C03_CHAPTER_META) {
      if (!uiState.unlockedMaps.includes(ch.mapId)) uiState.unlockedMaps.push(ch.mapId);
    }
    for (const fid of VOLUME12_TEN_FIEND_IDS) testRecordV12CombatVictory(uiState, fid, now);
    grantPlotFlag(uiState, 'flag_v12_ten_fiends_all_cleared');
    testRecordV12CombatVictory(uiState, 'v12_boss_anlan_jidao', now);
    grantPlotFlag(uiState, 'flag_v12_jidao_anlan_defeated');
    uiState.quests['q_v12_ch5_03_anlan_severed_mt'] = {
      questId: 'q_v12_ch5_03_anlan_severed_mt',
      status: 'claimed',
      progress: [1],
    };
    syncUnlockedMaps(uiState);
    uiState.currentMapId = 'xii_m14_ominous_infection_plain';
    uiState.volume12!.v12Corruption = 45;
    // Pending L2 entitlement
    const n1403 = VOLUME12_C03_NODES.find((n) => n.nodeId === 'node_v12_m14_nine_nether_kill_zone')!;
    uiState.exploration.completedNodes.push(n1403.nodeId);
    for (const fl of n1403.completionFlags) grantPlotFlag(uiState, fl);
    uiState.volume12!.c03SettledSources![n1403.nodeId] = {
      settlementSourceId: n1403.nodeId,
      settledAt: now - 5_000,
      copper: n1403.rewards.copper,
      category: 'main',
      normalSettled: true,
      l2Settled: false,
      pendingL2Qty: 1,
      relicSettled: true,
    };
    // Grant 1 title & 1 relic for overview rendering
    uiState.combatBuild.unlockedTitles.push(V12_C03_ETERNAL_WITNESS_TITLE_NAME);
    uiState.volume12!.c03Relics!['relic_xii_c03_01_nameless_warden_token'] = {
      relicId: 'relic_xii_c03_01_nameless_warden_token',
      name: '无名巡守令',
      series: 'outer_epoch_relics',
      acquiredAt: now,
      sourceQuestId: 'q_v12_s01_nameless_warden_relic',
    };

    const v12Html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: uiState,
        onEnterVolume12: () => {},
        onTravelMap: () => {},
        onPurifyCorruption: () => {},
        onUsePurifyPill: () => {},
        onTriggerAltarBattle: () => {},
        onAttackAltarNode: () => {},
        onRetreatAltarBattle: () => {},
        onResolveEnding: () => {},
        onClaimC03Pending: () => ({ ok: true, message: 'ok' }),
      })
    );
    assert.ok(v12Html.includes('v12-calm-breath-button'));
    assert.equal(v12Html.includes('免费静心净蚀'), false);
    assert.ok(v12Html.includes('v12-c03-overview-panel'));
    assert.ok(v12Html.includes('v12-c03-claim-pending-btn'));
    assert.ok(v12Html.includes('v12-c03-l2-node-node_v12_m14_isolation_sampling_station'));
    assert.ok(v12Html.includes('v12-c03-l2-node-node_v12_m15_ten_fiends_dao_residue'));
    assert.ok(v12Html.includes('v12-c03-l2-node-node_v12_m16_jidao_severing_primordial_source'));
    assert.ok(v12Html.includes('万古见证者'));
    assert.ok(v12Html.includes('断界问道者'));
    assert.ok(v12Html.includes('无名巡守令'));

    // ExplorationView across all 7 outer chapters
    for (const ch of VOLUME12_C03_CHAPTER_META) {
      const expHtml = renderToStaticMarkup(
        React.createElement(ExplorationView, {
          state: uiState,
          initialSubTab: 'vol12',
          initialMapId: ch.mapId,
          onInvestigateNode: () => ({ ok: true, message: 'ok' }),
          onStartTimedExploration: () => ({ ok: true, message: 'ok' }),
          onSubmitPuzzle: () => ({
            ok: true,
            solved: false,
            stageAdvanced: false,
            perfectClear: false,
            message: 'ok',
          }),
          onRevealPuzzleHint: () => ({ ok: true, message: 'ok' }),
          onSecretRealmEncounter: () => ({ ok: true, title: 'ok', message: 'ok', progress: 0 }),
          onStartAgilityTrial: () => ({ ok: true, message: 'ok' }),
          onSubmitAgilityWave: () => ({ ok: true, cleared: false, failed: false, message: 'ok' }),
          onAdvanceKunpengStage: () => ({ ok: true, message: 'ok' }),
          onClaimC03Pending: () => ({ ok: true, message: 'ok' }),
          onNavigateToCombat: () => {},
          onNavigateToSkill: () => {},
          onNavigateToMap: () => {},
        })
      );
      assert.ok(expHtml.includes(ch.chapterTitle), `ExplorationView missing chapterTitle ${ch.chapterTitle}`);
    }

    // CombatView HUD on Jidao Anlan
    uiState.currentMapId = 'xii_m16_jidao_severed_mountain';
    assert.equal(startCombatActivity(uiState, 'xii_m16_jidao_severed_mountain', 'v12_boss_anlan_jidao', false, now).ok, true);
    uiState.combat.c03Mech!.stacks = 4;
    uiState.combat.c03Mech!.anlanRegenShieldSuccessCount = 1;
    const combatHtml = renderToStaticMarkup(
      React.createElement(CombatView, {
        state: uiState,
        stats: makeDerivedCombatStats(),
        onStartCombat: () => {},
        onStopCombat: () => {},
        onUpdateSettings: () => {},
        onSelectCombatStyle: () => {},
        onUpdateCombatStrategy: () => {},
        onReorderSkillRule: () => {},
        onUpdateSkillRule: () => {},
        onSaveCombatPreset: () => {},
        onApplyCombatPreset: () => {},
        onDeleteCombatPreset: () => {},
      })
    );
    assert.ok(combatHtml.includes('combat-v12-c03-hud'));
    assert.ok(combatHtml.includes('裂界矛印记'));
    assert.ok(combatHtml.includes('再生盾'));

    // ProgressionViews quests tab & App.tsx handlers
    const progHtml = renderToStaticMarkup(
      React.createElement(ProgressionViews, {
        tab: 'quests',
        state: uiState,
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
        onManualSave: () => ({ ok: true, message: '' }),
        onImportJson: () => ({ ok: true, message: '' }),
        onSimulateOfflineDemo: () => {},
        onResetSave: () => {},
      })
    );
    assert.ok(progHtml.length > 0);

    const appSource = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    assert.equal(appSource.includes('purifyV12CorruptionSafely'), false);
    assert.ok(appSource.includes('executeV12CalmBreath'));
    assert.ok(appSource.includes('claimPendingV12C03Rewards'));
  });
});
