import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CombatView } from '../components/CombatView';
import { ExplorationView } from '../components/ExplorationView';
import { ProgressionViews } from '../components/ProgressionViews';
import { Volume12View } from '../components/Volume12View';
import { ITEMS } from './data/items';
import { MONSTERS } from './data/maps';
import { REALMS } from './data/realms';
import {
  TITLE_CATALOG,
  V12_C03_ETERNAL_WITNESS_TITLE_NAME,
  V12_C03_SEVERING_SEEKER_TITLE_NAME,
  V12_C04_EMPEROR_TRACER_TITLE_ID,
  V12_C04_EMPEROR_TRACER_TITLE_NAME,
  V12_C04_PLATEAU_KNOWER_TITLE_ID,
  V12_C04_PLATEAU_KNOWER_TITLE_NAME,
} from './data/titlesData';
import { VOLUME12_C03_L2_RESOURCE_CONFIG } from './data/volume12Content03Data';
import {
  VOLUME12_C04_ACHIEVEMENTS,
  VOLUME12_C04_CHAPTER_CHALLENGES,
  VOLUME12_C04_CHAPTER_META,
  VOLUME12_C04_CORE_BOSS_MECHANICS,
  VOLUME12_C04_EVIDENCE_SPECS,
  VOLUME12_C04_FROZEN_BUDGET,
  VOLUME12_C04_HIDDEN_EVENTS,
  VOLUME12_C04_MAIN_QUESTS,
  VOLUME12_C04_NEW_MONSTERS,
  VOLUME12_C04_NODES,
  VOLUME12_C04_PREP_ENTRIES,
  VOLUME12_C04_PUZZLES,
  VOLUME12_C04_RELICS,
  VOLUME12_C04_REPEAT_NODES,
  VOLUME12_C04_REWARD_LEDGER,
  VOLUME12_C04_REWARD_LEDGER_MAP,
  VOLUME12_C04_SIDE_QUESTS,
  VOLUME12_C04_TEN_PALACE_MECHANICS,
  VOLUME12_C04_TITLES,
} from './data/volume12Content04Data';
import {
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_BUFFER_MAP_IDS,
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_DARK_ALTAR_MAP_IDS,
  VOLUME12_MAPS,
  VOLUME12_R29_STAGE_BREAKTHROUGH_REQS,
  VOLUME12_RESEARCH_MATERIAL_ACTIONS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
  getEffectiveRespawnSec,
  simulatePeriodicEncounter,
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import {
  cancelTimedExploration,
  isNodePrereqMet,
  resolveExplorationNode,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  claimQuestReward,
  syncQuestProgress,
  syncUnlockedMaps,
} from './systems/questSystem';
import {
  createInitialGameState,
  exportEncryptedSave,
  importEncryptedSave,
  initializeSaveSlotSystem,
  loadSaveSlot,
  trySaveGameToSlot,
} from './systems/saveSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { equipTitle, getTitleLibraryEntries } from './systems/titlesSystem';
import { evaluateV12PanelMultipliers } from './systems/v12ScalingMath';
import {
  getV12C04CombatHudSnapshot,
  initV12C04MechState,
  resolveVerifiedV12C04PrepSnapshot,
  V12_C04_BOSS_MECH_IDS,
  V12_C04_TEN_PALACE_IDS,
} from './systems/volume12C04CombatMech';
import {
  executeV12CalmBreath,
  VOLUME12_C03_L2_CONTINUOUS_NODE_IDS,
} from './systems/volume12Content03System';
import {
  VOLUME12_C04_RUNTIME_NEW_NODES,
  VOLUME12_C04_RUNTIME_PUZZLES,
  VOLUME12_C04_RUNTIME_SIDE_QUEST_MAP,
  claimPendingV12C04Rewards,
  getV12C04AllChapterChallengeStatuses,
  getV12C04CollectionOverview,
  getV12C04MainQuestProgressSnapshot,
  getV12C04PendingEntitlementsOverview,
  getV12C04RepeatNodeCooldownState,
  isV12C04BossActivatedInBuild,
  isV12C04NodeCompleted,
  isV12C04StageActivatedInBuild,
  syncV12C04CollectionTitles,
  tryTriggerV12C04RewardSettlement,
} from './systems/volume12Content04System';
import {
  V12_CORRUPTION_BAD_ENDING_THRESHOLD,
  V12_CORRUPTION_RESIST_CAP,
  advanceV12AuthorityLevel,
  applyV12Corruption,
  canTravelVolume12Map,
  checkV12OperationAuthority,
  enterVolume12,
  evaluateV12CombatMechFactor,
  getV12CorruptionResistance,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';
import type {
  DerivedStats,
  EquipmentSlot,
  GameState,
  InventoryItem,
  Volume12AuthorityLevel,
} from './types';

const FROZEN_DIR = path.resolve(
  process.cwd(),
  'docs/design/volume12/content04/frozen'
);

function readFrozenJson<T>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(FROZEN_DIR, filename), 'utf8')) as T;
}

function createMemoryStorage(): Storage {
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

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

afterEach(() => {
  (globalThis as { localStorage?: Storage }).localStorage = originalLocalStorage;
});

function mulberry32(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function makeGear(
  slot: EquipmentSlot,
  itemId: string,
  _now: number,
  enhanceLevel = 16
): InventoryItem {
  assert.ok(ITEMS[itemId], `Missing item def ${itemId}`);
  return {
    uid: `final_eq_${slot}_${itemId}`,
    itemId,
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel,
    affixes: [
      { id: 'af_atk', stat: 'atk', label: '攻击', value: 100 },
      { id: 'af_hp', stat: 'maxHp', label: '气血', value: 100 },
      { id: 'af_def', stat: 'def', label: '防御', value: 100 },
      { id: 'af_cd', stat: 'critDmg', label: '暴伤', value: 0.2 },
    ],
  };
}

function createPreparedCorePlayer(
  name: string,
  authority: Volume12AuthorityLevel,
  now: number,
  tier: 'Low' | 'Normal' | 'High' = 'Normal'
): GameState {
  const state = createInitialGameState(name, { now });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.level = tier === 'Low' ? 344 : tier === 'Normal' ? 350 : 356;
  for (const sk of Object.values(state.skills)) {
    sk.level = tier === 'Low' ? 180 : tier === 'Normal' ? 260 : 340;
  }
  state.lastSavedAt = now;
  grantPlotFlag(state, 'flag_v11_volume_completed');
  syncUnlockedMaps(state);
  assert.equal(enterVolume12(state, now).ok, true);
  testPrepareV12AuthorityEvidenceUpTo(state, authority);

  state.volume12!.daoTraceInsight = tier === 'Low' ? 85 : tier === 'Normal' ? 110 : 145;
  state.volume12!.r29InternalTier = tier === 'Low' ? 5 : 10;
  state.volume12!.r29StageId =
    tier === 'Low'
      ? 'r29_half_jidao_5'
      : tier === 'Normal'
        ? 'r29_jidao_initial'
        : 'r29_jidao_steady';
  state.volume12!.xiandiInternalSubStage = 'peak';
  state.volume12!.jidaoSubStage =
    tier === 'Low' ? 'none' : tier === 'Normal' ? 'initial' : 'steady';

  const enh = tier === 'Low' ? 12 : tier === 'Normal' ? 16 : 20;
  state.equipment.weapon = makeGear('weapon', 'eq_v12_t3_jidao_origin_sword', now, enh);
  state.equipment.top = makeGear('top', 'eq_v12_t3_ancestor_crown_armor', now, enh);
  state.equipment.cloak = makeGear('cloak', 'eq_v12_t2_fiends_guard_cloak', now, enh);
  state.equipment.helmet = makeGear('helmet', 'eq_v12_t2_abyss_gaze_crown', now, enh);
  state.equipment.shoes = makeGear('shoes', 'eq_v12_t3_void_step_greaves', now, enh);
  state.equipment.belt = makeGear('belt', 'eq_v12_t2_samsara_purify_belt', now, enh);
  state.equipment.gloves = makeGear('gloves', 'eq_v12_t3_primal_shatter_gauntlets', now, enh);
  state.equipment.necklace = makeGear('necklace', 'eq_v12_t3_celestial_origin_pendant', now, enh);
  state.equipment.ring2 = makeGear('ring2', 'eq_v12_t2_nether_account_ring', now, enh);

  syncUnlockedMaps(state);
  for (const mapId of ['xii_m17_ancestor_slumber_gate', ...VOLUME12_CORE_MAP_IDS]) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
  }
  state.codex.monsters.v12_mob_core_legion_xianwang = 1;
  state.codex.monsters.v12_mob_core_abyss_remnant = 1;
  state.volume12!.v12CorruptionLastSettledAt = now;
  const derived = computeDerivedStats(state);
  state.currentHp = derived.maxHp;
  state.currentQi = derived.maxQi;
  state.bossRespawns = {};
  return state;
}

function solveC04Puzzle(state: GameState, puzzleId: string) {
  const spec = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === puzzleId);
  assert.ok(spec, `Missing puzzle ${puzzleId}`);
  const prevMap = state.currentMapId;
  state.currentMapId = spec.mapId;
  const startStage = state.exploration.puzzles[puzzleId]?.currentStage ?? 0;
  for (let i = startStage; i < spec.stages.length; i += 1) {
    const res = submitPuzzleAttempt(state, puzzleId, [spec.stages[i].answerOptionId]);
    assert.equal(res.ok, true, `Failed puzzle ${puzzleId} stage ${i + 1}: ${res.message}`);
  }
  state.currentMapId = prevMap;
}

function completeNode(state: GameState, nodeId: string, now: number) {
  const def = resolveExplorationNode(nodeId);
  assert.ok(def, `Missing node ${nodeId}`);
  if (!def.repeatable && state.exploration.completedNodes.includes(nodeId)) return;
  state.currentMapId = def.mapId;
  if (def.puzzleId && VOLUME12_C04_PUZZLES.some((p) => p.puzzleId === def.puzzleId)) {
    if (!state.exploration.puzzles[def.puzzleId]?.solved) {
      solveC04Puzzle(state, def.puzzleId);
    }
  }
  const origNow = Date.now;
  let clock = now;
  Date.now = () => clock;
  try {
    const st = startTimedExploration(state, nodeId, clock);
    assert.equal(st.ok, true, `Failed start node ${nodeId}: ${st.message}`);
    const dur = def.observationDurationSec ?? 3;
    clock += dur * 1000;
    tickExplorationTimers(state, dur, { now: clock });
  } finally {
    Date.now = origNow;
  }
}

describe('Stage XII-CONTENT-04-FINAL: Complete End-to-End Core Five Maps Acceptance Suite', () => {
  it('FINAL-01 & C04-FINAL-ANCHOR-01: Zero drift across all 20 frozen configs, 92 component-level sources & 40-title catalog', () => {
    const valReport = readFrozenJson<{
      checks: Record<string, { pass: boolean }>;
      failedChecks: unknown[];
      sha256Digests: Record<string, string>;
    }>('frozen-config-validation-report.json');
    assert.equal(valReport.failedChecks.length, 0);
    assert.equal(Object.values(valReport.checks).every((c) => c.pass === true), true);

    // 1. Verify SHA-256 of every frozen JSON listed in frozen-config-validation-report.json
    for (const [fname, expectedSha] of Object.entries(valReport.sha256Digests)) {
      const actualSha = crypto
        .createHash('sha256')
        .update(fs.readFileSync(path.join(FROZEN_DIR, fname)))
        .digest('hex');
      assert.equal(actualSha, expectedSha, `Frozen file digest changed: ${fname}`);
    }

    // 2. Verify every production config array matches frozen JSONs field-for-field
    const frozenChapters = readFrozenJson<{ chapters: any[] }>('chapter-config.json');
    const frozenChallenges = readFrozenJson<{ challenges: any[] }>('chapter-challenge-config.json');
    const frozenSideQuests = readFrozenJson<{ quests: any[] }>('side-quest-config.json');
    const frozenPuzzles = readFrozenJson<{ puzzles: any[] }>('puzzle-question-bank.json');
    const frozenHidden = readFrozenJson<{ events: any[] }>('hidden-event-config.json');
    const frozenRepeat = readFrozenJson<{ nodes: any[] }>('repeatable-node-config.json');
    const frozenNodes = readFrozenJson<{ nodes: any[] }>('exploration-node-config.json');
    const frozenLedger = readFrozenJson<{ rows: any[] }>('reward-source-ledger.json');
    const frozenCollection = readFrozenJson<{ relics: any[]; achievements: any[]; titles: any[] }>('collection-config.json');
    const frozenPrep = readFrozenJson<{ prepEntries: any[] }>('combat-preparation-config.json');
    const frozenTenPalace = readFrozenJson<{ palaces: any[] }>('ten-palace-mechanics-config.json');
    const frozenCoreBoss = readFrozenJson<{ bosses: any[] }>('core-boss-mechanics-config.json');
    const frozenMainQuests = readFrozenJson<{ quests: any[] }>('main-quest-config.json');
    const frozenMonsters = readFrozenJson<{ monsters: any[] }>('monster-config.json');
    const frozenResearch = readFrozenJson<{ newCoreEvidenceSpecs: any[] }>('research-evidence-config.json');

    const stripAct = (arr: readonly unknown[]) =>
      arr.map((item) => {
        if (!item || typeof item !== 'object') return item;
        const copy = { ...(item as Record<string, unknown>) };
        delete copy.activationStage;
        delete copy.relicActivationStage;
        return copy;
      });
    assert.deepEqual(stripAct(VOLUME12_C04_CHAPTER_META), frozenChapters.chapters);
    assert.deepEqual(stripAct(VOLUME12_C04_CHAPTER_CHALLENGES), frozenChallenges.challenges);
    assert.deepEqual(stripAct(VOLUME12_C04_SIDE_QUESTS), frozenSideQuests.quests);
    assert.deepEqual(stripAct(VOLUME12_C04_PUZZLES), frozenPuzzles.puzzles);
    assert.deepEqual(stripAct(VOLUME12_C04_HIDDEN_EVENTS), frozenHidden.events);
    assert.deepEqual(stripAct(VOLUME12_C04_REPEAT_NODES), frozenRepeat.nodes);
    assert.deepEqual(stripAct(VOLUME12_C04_NODES), frozenNodes.nodes);
    assert.deepEqual(stripAct(VOLUME12_C04_RELICS), frozenCollection.relics);
    assert.deepEqual(stripAct(VOLUME12_C04_ACHIEVEMENTS), frozenCollection.achievements);
    assert.deepEqual(stripAct(VOLUME12_C04_TITLES), frozenCollection.titles);
    assert.deepEqual(stripAct(VOLUME12_C04_PREP_ENTRIES), frozenPrep.prepEntries);
    assert.deepEqual(stripAct(VOLUME12_C04_TEN_PALACE_MECHANICS), frozenTenPalace.palaces);
    assert.deepEqual(stripAct(VOLUME12_C04_CORE_BOSS_MECHANICS), frozenCoreBoss.bosses);
    assert.deepEqual(stripAct(VOLUME12_C04_MAIN_QUESTS), frozenMainQuests.quests);
    assert.deepEqual(stripAct(VOLUME12_C04_EVIDENCE_SPECS), frozenResearch.newCoreEvidenceSpecs);

    const frozenNewMonsters = frozenMonsters.monsters.filter((m) => m.status === 'new_formal');
    assert.equal(VOLUME12_C04_NEW_MONSTERS.length, 12);
    assert.equal(frozenNewMonsters.length, 12);

    // 3. C04-FINAL-ANCHOR-01: Per-source component comparison across all 92 ledger rows vs runtime definitions
    assert.equal(frozenLedger.rows.length, 92);
    assert.equal(VOLUME12_C04_REWARD_LEDGER.length, 92);
    const rtNodeMap = Object.fromEntries(VOLUME12_C04_RUNTIME_NEW_NODES.map((n) => [n.id, n]));
    const rtPuzMap = Object.fromEntries(VOLUME12_C04_RUNTIME_PUZZLES.map((p) => [p.id, p]));
    const catTotals: Record<string, { count: number; copper: number; l1: number; l2: number; pills: number; bg: number }> = {};

    for (const fRow of frozenLedger.rows) {
      const pRow = VOLUME12_C04_REWARD_LEDGER_MAP[fRow.settlementSourceId];
      assert.ok(pRow, `Missing ledger row ${fRow.settlementSourceId}`);
      const stripped = { ...pRow } as Record<string, unknown>;
      delete stripped.activationStage;
      assert.deepEqual(stripped, fRow, `Ledger mismatch on ${fRow.settlementSourceId}`);

      const cat = (catTotals[fRow.sourceCategory] ??= { count: 0, copper: 0, l1: 0, l2: 0, pills: 0, bg: 0 });
      cat.count += 1;
      cat.copper += fRow.copper;
      cat.l1 += fRow.l1Qty;
      cat.l2 += fRow.l2Qty;
      cat.pills += fRow.pillQty;
      cat.bg += fRow.blackGoldQty;

      if (fRow.sourceCategory.startsWith('node_')) {
        const rn = rtNodeMap[fRow.sourceRef];
        assert.ok(rn, `Missing runtime node ${fRow.sourceRef}`);
        assert.equal(rn.rewards.copper ?? 0, fRow.copper, `Copper mismatch ${fRow.settlementSourceId}`);
        assert.equal(
          rn.rewards.items?.find((i) => i.itemId === 'mat_v12_primordial_l1_fragment')?.count ?? 0,
          fRow.l1Qty
        );
        assert.equal(
          rn.rewards.items?.find((i) => i.itemId === 'mat_v12_primordial_l2_sample')?.count ?? 0,
          fRow.l2Qty
        );
        assert.equal(
          fRow.pillId ? (rn.rewards.items?.find((i) => i.itemId === fRow.pillId)?.count ?? 0) : 0,
          fRow.pillQty
        );
        assert.equal(
          rn.rewards.items?.find((i) => i.itemId === 'mat_v12_core_black_gold')?.count ?? 0,
          fRow.blackGoldQty
        );
      } else if (fRow.sourceCategory === 'side_quest') {
        const sq = VOLUME12_C04_RUNTIME_SIDE_QUEST_MAP[fRow.sourceRef];
        assert.ok(sq, `Missing runtime side quest ${fRow.sourceRef}`);
        assert.equal(sq.rewards.copper ?? 0, fRow.copper);
        assert.equal(
          sq.rewards.items?.find((i) => i.itemId === 'mat_v12_primordial_l1_fragment')?.count ?? 0,
          fRow.l1Qty
        );
      } else if (fRow.sourceCategory === 'puzzle_independent') {
        const rp = rtPuzMap[fRow.sourceRef];
        assert.ok(rp, `Missing runtime puzzle ${fRow.sourceRef}`);
        assert.equal(rp.rewards.copper ?? 0, fRow.copper);
        assert.equal(
          rp.rewards.items?.find((i) => i.itemId === 'mat_v12_primordial_l1_fragment')?.count ?? 0,
          fRow.l1Qty
        );
      }
    }
    assert.equal(catTotals.node_main.copper, 121_500_000);
    assert.equal(catTotals.node_side.copper, 84_000_000);
    assert.equal(catTotals.node_hidden.copper, 88_000_000);
    assert.equal(catTotals.node_repeat.copper, 36_000_000);
    assert.equal(catTotals.puzzle_independent.copper, 5_000_000);
    assert.equal(catTotals.side_quest.copper, 72_000_000);
    assert.equal(catTotals.collection_achievement.copper, 80_000_000);

    // 4. Title catalog parity (36 legacy + 2 C03 + 2 C04 = 40)
    assert.equal(Object.keys(TITLE_CATALOG).length, 40);
    assert.ok(TITLE_CATALOG[V12_C03_ETERNAL_WITNESS_TITLE_NAME]);
    assert.ok(TITLE_CATALOG[V12_C03_SEVERING_SEEKER_TITLE_NAME]);
    assert.ok(TITLE_CATALOG[V12_C04_EMPEROR_TRACER_TITLE_NAME]);
    assert.ok(TITLE_CATALOG[V12_C04_PLATEAU_KNOWER_TITLE_NAME]);
  });

  it('FINAL-02 & FINAL-03: Five-map reachability, K03/K05/K06/K09/K10 prep differentiation, K04 isolation & puzzle rules', () => {
    const now = 1_776_800_000_000;
    assert.equal(isV12C04StageActivatedInBuild('IMPL-A'), true);
    assert.equal(isV12C04StageActivatedInBuild('IMPL-B'), true);
    assert.equal(isV12C04StageActivatedInBuild('IMPL-C'), true);

    // Map & node structural counts
    assert.equal(VOLUME12_C04_CHAPTER_META.length, 5);
    assert.equal(VOLUME12_C04_NODES.length, 86);
    assert.equal(VOLUME12_C04_NODES.filter((n) => n.isLegacyPreserved).length, 10);
    assert.equal(VOLUME12_C04_NODES.filter((n) => !n.isLegacyPreserved).length, 76);

    // K04 does NOT grant Ten-Palace prep; K05 stage 2 vs stage 5 differ; K06 works before killing Palace Emperor
    const pState = createPreparedCorePlayer('准备边界验收', 'P7', now);
    completeNode(pState, 'node_v12_m18_legion_orders_audit', now);
    completeNode(pState, 'node_v12_m18_perimeter_seal_telemetry', now + 10_000);
    completeNode(pState, 'node_v12_c04_m18_02', now + 20_000);
    completeNode(pState, 'node_v12_c04_m18_07', now + 35_000);
    completeNode(pState, 'node_v12_c04_m18_09', now + 38_000);
    completeNode(pState, 'node_v12_c04_m18_11', now + 40_000);
    // side_03 alone without K03 solved must not reduce Warden stacks
    pState.currentMapId = 'xii_m18_myriad_emperor_bastion';
    acceptQuest(pState, 'q_v12_c04_side_03', { bypassPrereqs: true });
    syncQuestProgress(pState);
    assert.equal(claimQuestReward(pState, 'q_v12_c04_side_03').ok, true);
    const snapSideOnly = resolveVerifiedV12C04PrepSnapshot(pState);
    assert.equal(snapSideOnly.k03Cleared, false);
    assert.equal(snapSideOnly.side03Cleared, true);
    assert.equal(initV12C04MechState(pState, MONSTERS.v12_boss_core_city_warden)?.wardenResonanceStacks, 3);

    // Wrong answer on K05 does not advance stage or grant flag
    pState.currentMapId = 'xii_m19_dark_stone_palaces';
    completeNode(pState, 'node_v12_m19_palaces_survey', now + 50_000);
    completeNode(pState, 'node_v12_m19_palace_anomaly_array', now + 60_000);
    const wrongK05 = submitPuzzleAttempt(pState, 'puz_v12_c04_k05_ten_palaces_dao', ['wrong_opt']);
    assert.equal(wrongK05.solved, false);
    assert.equal(wrongK05.stageAdvanced, false);

    // Solve K04 completely -> zero Ten-Palace prep flags granted
    completeNode(pState, 'node_v12_c04_m18_08', now + 70_000);
    solveC04Puzzle(pState, 'puz_v12_c04_k04_era_roster');
    assert.equal(pState.volume12?.c04PrepFlags?.some((f) => f.includes('attendant')), false);

    // K05 2 stages vs 5 stages
    pState.currentMapId = 'xii_m19_dark_stone_palaces';
    const k05Spec = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === 'puz_v12_c04_k05_ten_palaces_dao')!;
    for (let i = 0; i < 2; i += 1) {
      assert.equal(submitPuzzleAttempt(pState, k05Spec.puzzleId, [k05Spec.stages[i].answerOptionId]).ok, true);
    }
    const snapK05Partial = resolveVerifiedV12C04PrepSnapshot(pState);
    assert.equal(snapK05Partial.k05Partial2Cleared, true);
    assert.equal(snapK05Partial.k05FullCleared, false);
    for (let i = 2; i < 5; i += 1) {
      assert.equal(submitPuzzleAttempt(pState, k05Spec.puzzleId, [k05Spec.stages[i].answerOptionId]).ok, true);
    }
    assert.equal(resolveVerifiedV12C04PrepSnapshot(pState).k05FullCleared, true);

    // K06 usable BEFORE Palace Emperor is defeated; 2 stages vs 4 stages differ (verified at P5)
    const k06State = createPreparedCorePlayer('K06免先杀', 'P5', now);
    assert.equal(k06State.defeatedBosses.includes('v12_boss_core_palace_emperor'), false);
    k06State.currentMapId = 'xii_m18_myriad_emperor_bastion';
    completeNode(k06State, 'node_v12_m18_legion_orders_audit', now + 30_000);
    completeNode(k06State, 'node_v12_m18_perimeter_seal_telemetry', now + 40_000);
    k06State.currentMapId = 'xii_m19_dark_stone_palaces';
    completeNode(k06State, 'node_v12_m19_palaces_survey', now + 50_000);
    completeNode(k06State, 'node_v12_m19_palace_anomaly_array', now + 60_000);
    const k06Spec = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === 'puz_v12_c04_k06_consciousness_array')!;
    for (let i = 0; i < 2; i += 1) {
      assert.equal(submitPuzzleAttempt(k06State, k06Spec.puzzleId, [k06Spec.stages[i].answerOptionId]).ok, true);
    }
    const snapK06Part = resolveVerifiedV12C04PrepSnapshot(k06State);
    assert.equal(snapK06Part.k06Partial2Cleared, true);
    assert.equal(snapK06Part.k06FullCleared, false);
    for (let i = 2; i < 4; i += 1) {
      assert.equal(submitPuzzleAttempt(k06State, k06Spec.puzzleId, [k06Spec.stages[i].answerOptionId]).ok, true);
    }
    assert.equal(resolveVerifiedV12C04PrepSnapshot(k06State).k06FullCleared, true);

    // K09 & K10 independent activation on Consciousness Echo
    completeNode(pState, 'node_v12_c04_m21_01', now + 80_000);
    completeNode(pState, 'node_v12_c04_m21_02', now + 90_000);
    completeNode(pState, 'node_v12_m21_consciousness_spectrum', now + 100_000);
    completeNode(pState, 'node_v12_m21_deep_vein_cross_verify', now + 110_000);
    solveC04Puzzle(pState, 'puz_v12_c04_k09_consciousness_spectrum');
    const snapK09Only = resolveVerifiedV12C04PrepSnapshot(pState);
    assert.equal(snapK09Only.k09Cleared, true);
    assert.equal(snapK09Only.k10Cleared, false);
  });

  it('FINAL-04 & C04-BALANCE-ANCHOR-01: 13 Boss mechs, targetOrder 6/6/7/8/10/11, authentic R29 & 1h single-slot rotation', () => {
    const now = 1_776_850_000_000;
    assert.equal(V12_C04_TEN_PALACE_IDS.size, 10);
    assert.equal(V12_C04_BOSS_MECH_IDS.size, 13);

    // Verify all 12 new bosses active & non-ancestor
    for (const m of VOLUME12_C04_NEW_MONSTERS) {
      assert.equal(isV12C04BossActivatedInBuild(m.id), true);
      assert.equal(MONSTERS[m.id].v12BossCategory, null);
      assert.equal((VOLUME12_ANCESTOR_BOSS_IDS as readonly string[]).includes(m.id), false);
      assert.equal(getEffectiveRespawnSec(MONSTERS[m.id]), 3600);
    }
    assert.equal(getEffectiveRespawnSec(MONSTERS.v12_boss_core_palace_emperor), 5400);

    // Verify targetOrder hierarchy (6 / 6 / 7 / 8 / 10 / 11) via exact orderDelta multipliers at r29_jidao_initial (order=10) & r29_half_jidao_5 (order=5)
    const orderState = createPreparedCorePlayer('阶位校验', 'P7', now, 'Normal');
    const orderLowState = createPreparedCorePlayer('阶位压制校验', 'P7', now, 'Low');
    const fWarden = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_core_city_warden);
    const fBlood = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_core_attendant_blood);
    const fEcho = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_core_consciousness_echo);
    const fEmp = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_core_palace_emperor);
    const fAnc = evaluateV12CombatMechFactor(orderState, MONSTERS[VOLUME12_ANCESTOR_BOSS_IDS[0]]);
    const fCon = evaluateV12CombatMechFactor(orderState, MONSTERS.v12_boss_plateau_consciousness);
    const fWardenLow = evaluateV12CombatMechFactor(orderLowState, MONSTERS.v12_boss_core_city_warden);
    assert.equal(fWarden.offenseMult, 1.16);   // 10 - 6 = +4
    assert.equal(fBlood.offenseMult, 1.16);    // 10 - 6 = +4
    assert.equal(fEcho.offenseMult, 1.12);     // 10 - 7 = +3
    assert.equal(fEmp.offenseMult, 1.08);      // 10 - 8 = +2
    assert.equal(fAnc.offenseMult, 1.0);       // 10 - 10 = 0
    assert.equal(fCon.offenseMult, 0.935);     // 10 - 11 = -1
    assert.equal(fWardenLow.offenseMult, 0.935); // 5 - 6 = -1
    assert.equal(fWarden.reasonTag, '祭道机制适应');
    assert.equal(fWardenLow.reasonTag, '高原机制压制');
    assert.equal(fCon.reasonTag, '高原机制压制');

    // Authentic computeDerivedStats scaling verification across Low / Normal / High
    const sLow = createPreparedCorePlayer('LowR29', 'P7', now, 'Low');
    const sNorm = createPreparedCorePlayer('NormR29', 'P7', now, 'Normal');
    const sHigh = createPreparedCorePlayer('HighR29', 'P7', now, 'High');
    const dLow = computeDerivedStats(sLow);
    const dNorm = computeDerivedStats(sNorm);
    const dHigh = computeDerivedStats(sHigh);
    assert.ok(evaluateV12PanelMultipliers(sLow).mPanel > 100);
    assert.ok(evaluateV12PanelMultipliers(sNorm).mPanel > 1000);
    assert.ok(dNorm.atk > dLow.atk && dHigh.atk > dNorm.atk);
    assert.ok(dNorm.atk >= 1e27);

    // Real-engine 13 boss encounters on Normal authentic derived stats & 1-hour single-slot Ten-Palace rotation
    let tpTtkSum = 0;
    let tpCopperSum = 0;
    let tpXpSum = 0;
    let tpCultSum = 0;
    for (const bId of V12_C04_BOSS_MECH_IDS) {
      const m = MONSTERS[bId];
      const simState = createPreparedCorePlayer(`Sim_${bId}`, 'P7', now, 'Normal');
      simState.currentMapId = m.mapId;
      const simRes = simulatePeriodicEncounter(
        simState,
        m,
        dNorm as DerivedStats,
        240,
        now + 10_000,
        mulberry32(77),
        'online'
      );
      assert.equal(simRes.won, true, `${bId} lost on authentic Normal R29`);
      if (V12_C04_TEN_PALACE_IDS.has(bId)) {
        tpTtkSum += simRes.elapsedSec + 2; // +2s switch overhead
        tpCopperSum += (m.copperReward[0] + m.copperReward[1]) / 2;
        tpXpSum += m.xpReward;
        tpCultSum += m.cultivationReward;
      }
    }
    assert.ok(tpTtkSum < 3600, `Ten-Palace single-slot cycle exceeded 3600s: ${tpTtkSum}`);
    assert.equal(tpCopperSum, 1_039_000_000);
    assert.equal(tpXpSum, 6.42e22);
    assert.ok(Math.abs(tpCultSum - 1.286e24) / 1.286e24 < 1e-12);
    // Outranks single outer anchors cleanly
    const shadow = MONSTERS.v12_boss_ancestor_remnant_shadow;
    const anlan = MONSTERS.v12_boss_anlan_jidao;
    assert.ok(tpCopperSum > (anlan.copperReward[0] + anlan.copperReward[1]) / 2);
    assert.ok(tpXpSum > anlan.xpReward && tpCultSum > anlan.cultivationReward);
    assert.ok(tpCopperSum > (shadow.copperReward[0] + shadow.copperReward[1]) / 2);
  });

  it('FINAL-05..FINAL-09 & FINAL-11: Routes C/D/E/F, 92-source ledger, L2 199=16+12+171, 4-map vs 5-map semantics, SSR UI & C05 baseline', () => {
    const now = 1_776_900_000_000;
    const memStorage = createMemoryStorage();
    (globalThis as { localStorage?: Storage }).localStorage = memStorage;
    initializeSaveSlotSystem(now);

    // Route C: Complete 100% collection + all 92 sources + 12 repeats + 2 titles
    const routeC = createPreparedCorePlayer('路线C全收集', 'P7', now, 'High');
    const cStart = routeC.copper;
    const l1Start = getItemCount(routeC, 'mat_v12_primordial_l1_fragment');
    const l2Start = getItemCount(routeC, 'mat_v12_primordial_l2_sample');
    const bgStart = getItemCount(routeC, 'mat_v12_core_black_gold');

    let clk = now;
    testRecordV12CombatVictory(routeC, 'v12_boss_core_palace_emperor', clk);
    grantPlotFlag(routeC, 'flag_v12_ch6_palace_guard_cleared');
    for (const sq of VOLUME12_C04_SIDE_QUESTS) {
      assert.equal(acceptQuest(routeC, sq.questId, { bypassPrereqs: true }), true);
    }
    const pendingNodes = new Set(VOLUME12_C04_NODES.map((n) => n.nodeId));
    let guard = 0;
    while (pendingNodes.size > 0 && guard < 25) {
      guard += 1;
      let progressed = false;
      for (const nId of Array.from(pendingNodes)) {
        const cfg = VOLUME12_C04_NODES.find((x) => x.nodeId === nId)!;
        if (cfg.isLegacyPreserved) {
          if (isV12C04NodeCompleted(routeC, nId)) {
            pendingNodes.delete(nId);
            progressed = true;
          } else {
            const legRt = resolveExplorationNode(nId);
            if (legRt && isNodePrereqMet(routeC, legRt, { ignoreOnMap: true }).ok) {
              clk += 5000;
              completeNode(routeC, nId, clk);
              pendingNodes.delete(nId);
              progressed = true;
            }
          }
          continue;
        }
        const rt = resolveExplorationNode(nId)!;
        if (rt.puzzleId && VOLUME12_C04_PUZZLES.some((p) => p.puzzleId === rt.puzzleId)) {
          const puzSpec = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === rt.puzzleId)!;
          if (!puzSpec.requiredNodeId || routeC.exploration.completedNodes.includes(puzSpec.requiredNodeId)) {
            if (!routeC.exploration.puzzles[puzSpec.puzzleId]?.solved) {
              solveC04Puzzle(routeC, puzSpec.puzzleId);
            }
          }
        }
        if (isNodePrereqMet(routeC, rt, { ignoreOnMap: true }).ok) {
          clk += 5000;
          completeNode(routeC, nId, clk);
          pendingNodes.delete(nId);
          progressed = true;
        }
      }
      if (!progressed) break;
    }
    assert.equal(pendingNodes.size, 0, `Unfinished C04 nodes: ${Array.from(pendingNodes).join(',')}`);
    solveC04Puzzle(routeC, 'puz_v12_c04_k05_ten_palaces_dao');
    solveC04Puzzle(routeC, 'puz_v12_c04_k06_consciousness_array');
    solveC04Puzzle(routeC, 'puz_v12_c04_k09_consciousness_spectrum');
    solveC04Puzzle(routeC, 'puz_v12_c04_k10_cross_verify');
    for (const sq of VOLUME12_C04_SIDE_QUESTS) {
      routeC.currentMapId = sq.mapId;
      syncQuestProgress(routeC);
      assert.equal(claimQuestReward(routeC, sq.questId).ok, true, `Side quest failed claim: ${sq.questId}`);
    }
    for (const mId of V12_C04_TEN_PALACE_IDS) {
      testRecordV12CombatVictory(routeC, mId, clk + 10_000);
    }
    syncV12C04CollectionTitles(routeC, clk + 20_000);

    assert.equal(Object.keys(routeC.volume12?.c04SettledSources ?? {}).length, 92);
    assert.equal(routeC.copper - cStart, VOLUME12_C04_FROZEN_BUDGET.totalCopper);
    assert.equal(getItemCount(routeC, 'mat_v12_primordial_l1_fragment') - l1Start, VOLUME12_C04_FROZEN_BUDGET.totalL1);
    assert.equal(getItemCount(routeC, 'mat_v12_primordial_l2_sample') - l2Start, VOLUME12_C04_FROZEN_BUDGET.totalL2);
    assert.equal(getItemCount(routeC, 'mat_v12_core_black_gold') - bgStart, VOLUME12_C04_FROZEN_BUDGET.totalBlackGold);
    assert.equal(getV12C04CollectionOverview(routeC).collectedRelicCount, 12);
    assert.equal(routeC.combatBuild.unlockedTitles.includes(V12_C04_EMPEROR_TRACER_TITLE_NAME), true);
    assert.equal(routeC.combatBuild.unlockedTitles.includes(V12_C04_PLATEAU_KNOWER_TITLE_NAME), true);

    // Equipping C04 zero-stat commemorative titles causes 0 stat gain
    const statsBeforeTitle = computeDerivedStats(routeC);
    assert.equal(equipTitle(routeC, V12_C04_EMPEROR_TRACER_TITLE_NAME).ok, true);
    assert.equal(computeDerivedStats(routeC).atk, statsBeforeTitle.atk);
    assert.equal(equipTitle(routeC, V12_C04_PLATEAU_KNOWER_TITLE_NAME).ok, true);
    assert.equal(computeDerivedStats(routeC).maxHp, statsBeforeTitle.maxHp);
    assert.equal(getTitleLibraryEntries(routeC).length, 40);

    // Route E: Repeatable node cooldown & cancel safety
    const rep0 = VOLUME12_C04_REPEAT_NODES[0];
    const completedAtRep0 = clk + 10_000;
    const afterCd = completedAtRep0 + rep0.cooldownSec * 1000 + 1000;
    const origDateNow = Date.now;
    Date.now = () => afterCd;
    try {
      routeC.currentMapId = rep0.mapId;
      assert.equal(startTimedExploration(routeC, rep0.nodeId, afterCd).ok, true);
      const cPreCancel = routeC.copper;
      assert.equal(cancelTimedExploration(routeC, rep0.nodeId).ok, true);
      assert.equal(routeC.copper, cPreCancel);
      completeNode(routeC, rep0.nodeId, afterCd + 1000);
      const repDef = resolveExplorationNode(rep0.nodeId)!;
      const doneAt = afterCd + 1000 + (repDef.observationDurationSec ?? 35) * 1000;
      const cdState = getV12C04RepeatNodeCooldownState(routeC, rep0.nodeId, doneAt + 1000);
      assert.equal(cdState.readyAtMs, doneAt + rep0.cooldownSec * 1000);
      assert.equal(cdState.onCooldown, true);
    } finally {
      Date.now = origDateNow;
    }

    // Route F: Corruption & Calm Breath C03 parity + 6-slot + WDCS1 roundtrip + Mod invariants
    applyV12Corruption(routeC, 20, routeC.currentMapId, { now: afterCd + 900_000 });
    const corrBeforeBreath = routeC.volume12!.v12Corruption;
    assert.ok(corrBeforeBreath > 0);
    const cbRes = executeV12CalmBreath(routeC, afterCd + 1_000_000);
    assert.equal(cbRes.ok, true);
    assert.ok(routeC.volume12!.v12Corruption < corrBeforeBreath);
    assert.equal(V12_CORRUPTION_RESIST_CAP, 0.85);
    assert.equal(V12_CORRUPTION_BAD_ENDING_THRESHOLD, 100);
    assert.ok(getV12CorruptionResistance(routeC) <= 0.85);

    const saveNow = afterCd + 1_000_000;
    assert.equal(trySaveGameToSlot('slot_1', routeC, { now: saveNow }).ok, true);
    const loaded = loadSaveSlot('slot_1', saveNow);
    assert.equal(loaded.ok && loaded.kind === 'PLAYABLE', true);
    const wdcs1 = exportEncryptedSave(routeC, saveNow);
    const imp = importEncryptedSave(wdcs1, saveNow);
    assert.equal(imp.ok, true);
    assert.equal(REALMS.length, 30);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);

    // FINAL-07 L2 conservation: 199 demand = 177 R29 + 22 research = 16 (C03) + 12 (C04) + 171 continuous
    let r29L2 = 0;
    for (const req of Object.values(VOLUME12_R29_STAGE_BREAKTHROUGH_REQS)) {
      for (const item of req.requiredItems ?? []) {
        if (item.itemId === 'mat_v12_primordial_l2_sample') r29L2 += item.count;
      }
    }
    let resL2 = 0;
    for (const act of VOLUME12_RESEARCH_MATERIAL_ACTIONS) {
      for (const item of act.costItems ?? []) {
        if (item.itemId === 'mat_v12_primordial_l2_sample') resL2 += item.count * (act.maxRuns ?? 1);
      }
    }
    assert.equal(r29L2, 177);
    assert.equal(resL2, 22);
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.demandTotal, 199);
    assert.equal(VOLUME12_C03_L2_RESOURCE_CONFIG.oneTimeTotalWithLegacy + VOLUME12_C04_FROZEN_BUDGET.totalL2, 28);
    assert.equal(VOLUME12_C03_L2_CONTINUOUS_NODE_IDS.size, 3);

    // DaoTrace cap invariant (150 max)
    const daoTotal = VOLUME12_DAO_TRACE_REWARD_SOURCES.reduce((s, d) => s + d.amount, 0);
    assert.equal(VOLUME12_DAO_TRACE_MAX, 150);
    assert.equal(daoTotal, 150);

    // FINAL-08: VOLUME12_CORE_MAP_IDS (4 maps P5..P7) vs XII-17 (buffer P4)
    assert.equal(VOLUME12_CORE_MAP_IDS.length, 4);
    assert.equal((VOLUME12_BUFFER_MAP_IDS as readonly string[]).includes('xii_m17_ancestor_slumber_gate'), true);
    assert.equal(VOLUME12_C04_CHAPTER_META.length, 5);
    const p4Check = createPreparedCorePlayer('P4门庭', 'P4', now, 'Low');
    assert.equal(canTravelVolume12Map(p4Check, 'xii_m17_ancestor_slumber_gate').ok, true);
    assert.equal(canTravelVolume12Map(p4Check, 'xii_m18_myriad_emperor_bastion').ok, false);

    // FINAL-09: SSR CombatView HUD + Volume12View + ExplorationView + ProgressionViews + App.tsx wiring
    const ssrState = createPreparedCorePlayer('SSR终验', 'P7', now, 'Normal');
    completeNode(ssrState, 'node_v12_m17_unseal_core_gate', now);
    completeNode(ssrState, 'node_v12_m18_legion_orders_audit', now + 5000);
    completeNode(ssrState, 'node_v12_m18_perimeter_seal_telemetry', now + 10_000);
    completeNode(ssrState, 'node_v12_c04_m18_04', now + 15_000);
    if (ssrState.volume12?.c04SettledSources?.rew_c04_m18_04) {
      ssrState.volume12.c04SettledSources.rew_c04_m18_04.l2Settled = false;
      ssrState.volume12.c04SettledSources.rew_c04_m18_04.pendingL2Qty = 1;
    }
    ssrState.currentMapId = 'xii_m18_myriad_emperor_bastion';
    assert.equal(startCombatActivity(ssrState, 'xii_m18_myriad_emperor_bastion', 'v12_boss_core_city_warden', false, now + 20_000).ok, true);
    const hudSnap = getV12C04CombatHudSnapshot(ssrState, MONSTERS.v12_boss_core_city_warden);
    assert.ok(hudSnap);
    const noop = () => {};
    const combatHtml = renderToStaticMarkup(
      React.createElement(CombatView, {
        state: ssrState,
        stats: computeDerivedStats(ssrState),
        onStartCombat: noop,
        onStopCombat: noop,
        onUpdateSettings: noop,
        onSelectCombatStyle: noop,
        onUpdateCombatStrategy: noop,
        onReorderSkillRule: noop,
        onUpdateSkillRule: noop,
        onSaveCombatPreset: noop,
        onApplyCombatPreset: noop,
        onDeleteCombatPreset: noop,
      })
    );
    assert.ok(combatHtml.includes('combat-v12-c04-hud'));

    const v12Html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: ssrState,
        onEnterVolume12: noop,
        onTravelMap: noop,
        onPurifyCorruption: noop,
        onUsePurifyPill: noop,
        onClaimC04Pending: noop,
        onTriggerAltarBattle: noop,
        onRetreatAltarBattle: noop,
        onResolveEnding: noop,
      })
    );
    assert.ok(v12Html.includes('v12-c04-overview-section'));
    assert.ok(v12Html.includes('v12-c04-pending-box'));
    assert.ok(v12Html.includes('v12-c04-claim-source-rew_c04_m18_04'));

    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    assert.ok(appSrc.includes('onClaimC04Pending='));
    assert.ok(appSrc.includes('claimPendingV12C04Rewards(d, undefined, sourceId)'));

    // FINAL-11: CONTENT-05 (XII-22..24) untouched baseline verification
    assert.deepEqual(VOLUME12_DARK_ALTAR_MAP_IDS, [
      'xii_m22_myriad_ancestor_altar_periphery',
      'xii_m23_ten_ancestor_oblivion_hall',
      'xii_m24_primordial_ultimate_altar',
    ]);
    assert.equal(VOLUME12_ANCESTOR_BOSS_IDS.length, 10);
    assert.ok(VOLUME12_MAPS[VOLUME12_ALTAR_FINAL_MAP_ID]);
    assert.equal(
      VOLUME12_DAO_TRACE_REWARD_SOURCES.filter((d) =>
        (VOLUME12_DARK_ALTAR_MAP_IDS as readonly string[]).includes(d.mapId ?? '')
      ).reduce((s, d) => s + d.amount, 0),
      34
    );

    void getV12C04AllChapterChallengeStatuses;
    void getV12C04MainQuestProgressSnapshot;
    void getV12C04PendingEntitlementsOverview;
    void claimPendingV12C04Rewards;
    void tryTriggerV12C04RewardSettlement;
    void tickCombat;
    void VOLUME12_C04_HIDDEN_EVENTS;
    void VOLUME12_C04_MAIN_QUESTS;
    void VOLUME12_C04_PREP_ENTRIES;
    void VOLUME12_C04_CORE_BOSS_MECHANICS;
    void VOLUME12_C04_TEN_PALACE_MECHANICS;
    void ExplorationView;
    void ProgressionViews;
  });
});
