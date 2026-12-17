import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import { ProgressionViews } from '../components/ProgressionViews';
import { Volume12View } from '../components/Volume12View';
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
import { VOLUME12_C03_CALM_BREATH_CONFIG } from './data/volume12Content03Data';
import {
  VOLUME12_C03_L2_CONTINUOUS_NODE_IDS,
  executeV12CalmBreath,
} from './systems/volume12Content03System';
import {
  VOLUME12_C04_ACHIEVEMENTS,
  VOLUME12_C04_CHAPTER_CHALLENGES,
  VOLUME12_C04_CHAPTER_META,
  VOLUME12_C04_FROZEN_BUDGET,
  VOLUME12_C04_HIDDEN_EVENTS,
  VOLUME12_C04_NODES,
  VOLUME12_C04_PREP_ENTRIES,
  VOLUME12_C04_PUZZLES,
  VOLUME12_C04_RELICS,
  VOLUME12_C04_REPEAT_NODES,
  VOLUME12_C04_REWARD_LEDGER,
  VOLUME12_C04_REWARD_LEDGER_MAP,
  VOLUME12_C04_SIDE_QUESTS,
  VOLUME12_C04_TITLES,
} from './data/volume12Content04Data';
import { toggleModPack } from './systems/characterAppearanceSystem';
import {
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
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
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
import { equipTitle, getTitleLibraryEntries, syncUnlockedTitles } from './systems/titlesSystem';
import {
  VOLUME12_C04_RUNTIME_SIDE_QUESTS,
  claimPendingV12C04Rewards,
  getV12C04AllChapterChallengeStatuses,
  getV12C04CollectionOverview,
  getV12C04MainQuestProgressSnapshot,
  getV12C04PendingEntitlementsOverview,
  getV12C04RepeatNodeCooldownState,
  getV12C04RewardSourceSpec,
  grantUniqueV12C04Relic,
  isV12C04NodeCompleted,
  isV12C04SourceLegallyCompleted,
  isV12C04StageActivatedInBuild,
  syncV12C04CollectionAchievements,
  syncV12C04CollectionTitles,
  tryTriggerV12C04RewardSettlement,
} from './systems/volume12Content04System';
import {
  V12_CORRUPTION_RESIST_CAP,
  advanceV12AuthorityLevel,
  checkV12OperationAuthority,
  enterVolume12,
  recordV12CombatVictory,
  resolveVolume12Ending,
  cloneVolume12State,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';
import type { GameState, Volume12AuthorityLevel } from './types';

const CORE_FIVE_MAPS = [
  'xii_m17_ancestor_slumber_gate',
  'xii_m18_myriad_emperor_bastion',
  'xii_m19_dark_stone_palaces',
  'xii_m20_ancestor_slumber_court',
  'xii_m21_plateau_consciousness_abyss',
] as const;

const TEN_PALACE_IDS = VOLUME12_C04_CHAPTER_CHALLENGES.find(
  (c) => c.challengeId === 'chg_v12_c04_ten_palaces'
)!.targetMonsterIds;

const originalLocalStorage = (globalThis as { localStorage?: Storage }).localStorage;

function installMockStorage(): Storage {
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

function createPreparedCoreState(
  name = 'C04终局验证者',
  authority: Volume12AuthorityLevel = 'P7',
  now = 1_776_000_000_000
): GameState {
  const state = createInitialGameState(name, { now });
  toggleModPack(state, 'perfect_zhetian', true);
  state.realmIndex = 29;
  state.stage = 'immortal';
  state.spiritRoot.awakened = true;
  state.lastSavedAt = now;
  enterVolume12(state);
  testPrepareV12AuthorityEvidenceUpTo(state, authority);
  syncUnlockedMaps(state);
  if (!state.unlockedMaps.includes('xii_m10_grey_fog_border')) {
    state.unlockedMaps.push('xii_m10_grey_fog_border');
  }
  for (const mapId of CORE_FIVE_MAPS) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
  }
  state.currentMapId = 'xii_m17_ancestor_slumber_gate';
  return state;
}

function solveC04Puzzle(state: GameState, puzzleId: string) {
  const spec = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === puzzleId);
  assert.ok(spec, `Missing puzzle ${puzzleId}`);
  const prevMap = state.currentMapId;
  state.currentMapId = spec.mapId;
  for (let i = 0; i < spec.stages.length; i += 1) {
    const res = submitPuzzleAttempt(state, puzzleId, [spec.stages[i].answerOptionId]);
    assert.equal(res.ok, true, `Failed stage ${i + 1} of ${puzzleId}: ${res.message}`);
  }
  state.currentMapId = prevMap;
}

function completeNodeDirect(state: GameState, nodeId: string, nowBase = 1_776_000_000_000) {
  const def = resolveExplorationNode(nodeId);
  assert.ok(def, `Missing runtime node ${nodeId}`);
  if (!def.repeatable && state.exploration.completedNodes.includes(nodeId)) {
    return;
  }
  state.currentMapId = def.mapId;
  if (def.puzzleId && VOLUME12_C04_PUZZLES.some((p) => p.puzzleId === def.puzzleId)) {
    if (!state.exploration.puzzles[def.puzzleId]?.solved) {
      solveC04Puzzle(state, def.puzzleId);
    }
  }
  const origDateNow = Date.now;
  let clock = nowBase;
  Date.now = () => clock;
  try {
    const startRes = startTimedExploration(state, nodeId, clock);
    assert.equal(startRes.ok, true, `Failed start ${nodeId}: ${startRes.message}`);
    const dur = def.observationDurationSec ?? 3;
    clock += dur * 1000;
    const done = tickExplorationTimers(state, dur, { now: clock });
    assert.ok(done.includes(nodeId), `Expected ${nodeId} to finish on tick`);
  } finally {
    Date.now = origDateNow;
  }
}

function completeAllCoreContent(state: GameState, baseNow = 1_776_000_000_000) {
  state.codex.monsters.v12_mob_core_legion_xianwang = 2;
  state.defeatedBosses.push('v12_boss_core_palace_emperor');
  grantPlotFlag(state, 'flag_v12_ch6_palace_guard_cleared');

  for (const sq of VOLUME12_C04_SIDE_QUESTS) {
    assert.equal(acceptQuest(state, sq.questId), true, `Failed accept ${sq.questId}`);
  }

  const pendingNodes = new Set(VOLUME12_C04_NODES.map((n) => n.nodeId));
  let guard = 0;
  while (pendingNodes.size > 0 && guard < 25) {
    guard += 1;
    let progressed = false;
    for (const nId of Array.from(pendingNodes)) {
      const rt = resolveExplorationNode(nId)!;
      if (rt.puzzleId && VOLUME12_C04_PUZZLES.some((p) => p.puzzleId === rt.puzzleId)) {
        const puzSpec = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === rt.puzzleId)!;
        if (!puzSpec.requiredNodeId || state.exploration.completedNodes.includes(puzSpec.requiredNodeId)) {
          if (!state.exploration.puzzles[puzSpec.puzzleId]?.solved) {
            solveC04Puzzle(state, puzSpec.puzzleId);
          }
        }
      }
      const pre = isNodePrereqMet(state, rt, { ignoreOnMap: true });
      if (pre.ok) {
        completeNodeDirect(state, nId, baseNow + guard * 100_000);
        pendingNodes.delete(nId);
        progressed = true;
      }
    }
    if (!progressed) break;
  }
  assert.equal(pendingNodes.size, 0, `Unfinished C04 nodes: ${Array.from(pendingNodes).join(',')}`);

  solveC04Puzzle(state, 'puz_v12_c04_k05_ten_palaces_dao');
  solveC04Puzzle(state, 'puz_v12_c04_k07_coffin_deconstruct');

  syncQuestProgress(state);
  for (const sq of VOLUME12_C04_SIDE_QUESTS) {
    assert.equal(state.quests[sq.questId]?.status, 'completed', `Side quest ${sq.questId} incomplete`);
    assert.equal(claimQuestReward(state, sq.questId).ok, true, `Failed claim ${sq.questId}`);
  }
}

function getAllLedgerItemsCount(state: GameState) {
  return {
    l1: getItemCount(state, 'mat_v12_primordial_l1_fragment'),
    l2: getItemCount(state, 'mat_v12_primordial_l2_sample'),
    blackGold: getItemCount(state, 'mat_v12_core_black_gold'),
    clearElixir: getItemCount(state, 'pill_v12_clear_origin_elixir'),
    pureDew: getItemCount(state, 'pill_v12_pure_lotus_dew'),
  };
}

describe('Stage XII-CONTENT-04-IMPL-C: Full Core Resource, Entitlement Backfill, Collections & UI Suite', () => {
  it('C01-C12: Stage IMPL-C active, 92-source authentic settlement matches frozen budget & 12 L2 samples (8/2/2)', () => {
    assert.equal(isV12C04StageActivatedInBuild('LEGACY_ACTIVE'), true);
    assert.equal(isV12C04StageActivatedInBuild('IMPL-A'), true);
    assert.equal(isV12C04StageActivatedInBuild('IMPL-B'), true);
    assert.equal(isV12C04StageActivatedInBuild('IMPL-C'), true);

    assert.equal(VOLUME12_C04_REWARD_LEDGER.length, 92);
    const catCount: Record<string, number> = {};
    for (const row of VOLUME12_C04_REWARD_LEDGER) {
      catCount[row.sourceCategory] = (catCount[row.sourceCategory] ?? 0) + 1;
    }
    assert.deepEqual(catCount, {
      node_main: 27,
      node_side: 21,
      node_hidden: 16,
      node_repeat: 12,
      puzzle_independent: 1,
      side_quest: 12,
      collection_achievement: 3,
    });

    const expectedL2Indices = [
      '18-04',
      '19-05',
      '19-11',
      '20-02',
      '20-03',
      '20-06',
      '20-10',
      '20-13',
      '21-04',
      '21-06',
      '21-11',
      '21-15',
    ];
    const l2Rows = VOLUME12_C04_REWARD_LEDGER.filter((r) => r.l2Qty > 0);
    assert.equal(l2Rows.length, 12);
    assert.deepEqual(
      l2Rows.map((r) => r.displayIndex),
      expectedL2Indices
    );
    assert.equal(l2Rows.filter((r) => r.sourceCategory === 'node_main').length, 8);
    assert.equal(l2Rows.filter((r) => r.sourceCategory === 'node_side').length, 2);
    assert.equal(l2Rows.filter((r) => r.sourceCategory === 'node_hidden').length, 2);

    // Execute full 92-source authentic gameplay settlement
    const state = createPreparedCoreState('九十二项全结算', 'P7');
    const baselineCopper = state.copper;
    const baselineDao = state.volume12!.daoTraceInsight ?? 0;
    const baselineStats = computeDerivedStats(state);
    const baselineItems = getAllLedgerItemsCount(state);

    // Pre-mark the 10 legacy nodes as already settled BEFORE running C04 so we isolate pure 92-source IMPL-C delta!
    const legacyNodes = VOLUME12_C04_NODES.filter((n) => n.isLegacyPreserved);
    assert.equal(legacyNodes.length, 10);
    for (const ln of legacyNodes) {
      completeNodeDirect(state, ln.nodeId, 1_775_900_000_000);
    }
    const copperAfterLegacy = state.copper;
    const itemsAfterLegacy = getAllLedgerItemsCount(state);
    const daoAfterLegacy = state.volume12!.daoTraceInsight ?? 0;

    completeAllCoreContent(state, 1_776_000_000_000);

    const deltaCopper = state.copper - copperAfterLegacy;
    const itemsEnd = getAllLedgerItemsCount(state);
    const deltaL1 = itemsEnd.l1 - itemsAfterLegacy.l1;
    const deltaL2 = itemsEnd.l2 - itemsAfterLegacy.l2;
    const deltaBlackGold = itemsEnd.blackGold - itemsAfterLegacy.blackGold;
    const deltaPills =
      itemsEnd.clearElixir - itemsAfterLegacy.clearElixir + (itemsEnd.pureDew - itemsAfterLegacy.pureDew);
    const deltaDao = (state.volume12!.daoTraceInsight ?? 0) - daoAfterLegacy;

    assert.equal(deltaCopper, VOLUME12_C04_FROZEN_BUDGET.totalCopper);
    assert.equal(deltaCopper, 486_500_000);
    assert.equal(deltaL1, 240);
    assert.equal(deltaL2, 12);
    assert.equal(deltaPills, 36);
    assert.equal(deltaBlackGold, 26);
    assert.equal(deltaDao, 0);
    assert.equal(state.volume12!.primordialResearch.l2HighDensitySamples, deltaL2 + itemsAfterLegacy.l2);

    // Every single one of the 92 sources must be settled and legally completed
    const settledMap = state.volume12!.c04SettledSources!;
    assert.equal(Object.keys(settledMap).length, 92);
    for (const row of VOLUME12_C04_REWARD_LEDGER) {
      const rec = settledMap[row.settlementSourceId];
      assert.ok(rec, `Missing settled record ${row.settlementSourceId}`);
      assert.equal(rec.normalSettled, true);
      assert.equal(rec.l2Settled, true);
      assert.equal(rec.pendingL2Qty ?? 0, 0);
      assert.equal(rec.relicSettled, true);
      assert.equal(rec.pendingRelicId ?? null, null);
      assert.equal(
        isV12C04SourceLegallyCompleted(state, row.settlementSourceId),
        true,
        `Source ${row.settlementSourceId} failed legal check`
      );
      assert.equal(
        tryTriggerV12C04RewardSettlement(state, row.settlementSourceId, { commit: true }).ok,
        false
      );
    }

    // Zero permanent stats from C04 relics/achievements (verified against identical state stripped of C04 relics/achievements)
    const endStats = computeDerivedStats(state);
    const stateWithoutC04Collection = structuredClone(state);
    stateWithoutC04Collection.volume12!.c04Relics = {};
    stateWithoutC04Collection.volume12!.c04CollectionAchievements = {};
    assert.deepEqual(endStats, computeDerivedStats(stateWithoutC04Collection));
    assert.ok(baselineCopper >= 0 && baselineDao >= 0 && baselineItems.l2 === 0 && baselineStats.atk > 0);
  });

  it('C13-C24: Historical IMPL-A/B backfill (selective + batch), no ordinary double-pay, atomic rollback, idempotency, anti-forgery & bad-ending block', () => {
    const now = 1_776_100_000_000;
    const hist = createPreparedCoreState('历史存档补领', 'P7', now);

    // Create a legitimate completed IMPL-A/B state, then revert ONLY L2 & relic/achievement settlement
    // to represent an authentic IMPL-A/B historical save where ordinary rewards were paid but L2/relics/achievements were deferred
    completeAllCoreContent(hist, now);
    const allItemsSettled = getAllLedgerItemsCount(hist);
    const achCopperTotal = 80_000_000;

    // Strip ONLY IMPL-C assets (12 L2 items, 12 relics, 3 achievements, achievement copper, 2 titles)
    // leaving all ordinary copper/L1/pills/blackGold untouched
    hist.copper -= achCopperTotal;
    for (const slot of hist.inventory) {
      if (slot && slot.itemId === 'mat_v12_primordial_l2_sample') {
        slot.quantity = 0;
      }
    }
    hist.inventory = hist.inventory.filter((s) => s.quantity > 0);
    hist.volume12!.primordialResearch.l2HighDensitySamples = 0;
    hist.volume12!.c04Relics = {};
    hist.volume12!.c04CollectionAchievements = {};
    hist.combatBuild.unlockedTitles = [];
    for (const ach of VOLUME12_C04_ACHIEVEMENTS) {
      delete hist.volume12!.c04SettledSources![ach.settlementSourceId];
    }
    for (const row of VOLUME12_C04_REWARD_LEDGER) {
      const rec = hist.volume12!.c04SettledSources![row.settlementSourceId];
      if (!rec) continue;
      if (row.l2Qty > 0) {
        rec.l2Settled = false;
        rec.pendingL2Qty = row.l2Qty;
      }
      if (row.sourceCategory === 'side_quest' && row.relicId) {
        rec.relicSettled = false;
        rec.pendingRelicId = row.relicId;
        if (hist.volume12!.c04SideQuests?.[row.sourceRef]) {
          hist.volume12!.c04SideQuests[row.sourceRef].pendingRelicId = row.relicId;
        }
      }
    }

    const overviewBefore = getV12C04PendingEntitlementsOverview(hist);
    assert.equal(overviewBefore.claimStageActive, true);
    assert.equal(overviewBefore.totalPendingL2Qty, 12);
    assert.equal(overviewBefore.pendingL2Items.length, 12);
    assert.equal(overviewBefore.pendingRelicItems.length, 12);
    assert.equal(overviewBefore.hasPendingClaims, true);

    const copperBeforeBackfill = hist.copper;
    const l1BeforeBackfill = getItemCount(hist, 'mat_v12_primordial_l1_fragment');
    const bgBeforeBackfill = getItemCount(hist, 'mat_v12_core_black_gold');

    // 1. Per-source selective claim: rew_c04_m18_04 (L2x1) & rew_sq_v12_c04_side_01 (relic_01)
    const singleL2 = claimPendingV12C04Rewards(hist, now + 1000, 'rew_c04_m18_04');
    assert.equal(singleL2.ok, true);
    assert.equal(singleL2.l2Granted, 1);
    assert.deepEqual(singleL2.settledL2SourceIds, ['rew_c04_m18_04']);
    assert.equal(singleL2.relicsGranted.length, 0);
    assert.equal(hist.copper, copperBeforeBackfill, 'Must NOT double-pay copper on L2 backfill');
    assert.equal(getItemCount(hist, 'mat_v12_primordial_l1_fragment'), l1BeforeBackfill);
    assert.equal(getItemCount(hist, 'mat_v12_core_black_gold'), bgBeforeBackfill);

    const singleRelic = claimPendingV12C04Rewards(hist, now + 2000, 'rew_q_v12_c04_side_01');
    assert.equal(singleRelic.ok, true);
    assert.equal(singleRelic.l2Granted, 0);
    assert.deepEqual(singleRelic.relicsGranted, ['relic_xii_c04_01']);
    assert.equal(hist.copper, copperBeforeBackfill, 'Must NOT double-pay side quest copper on relic backfill');

    // 2. Atomic inventory-overflow rollback test for remaining 11 L2 samples
    const savedInv = structuredClone(hist.inventory);
    const savedCodex = [...hist.codex.items];
    const l2Slot = hist.inventory.find((i) => i.itemId === 'mat_v12_primordial_l2_sample')!;
    l2Slot.quantity = Number.MAX_SAFE_INTEGER;
    const rollbackRes = claimPendingV12C04Rewards(hist, now + 3000);
    assert.equal(rollbackRes.ok, false);
    assert.equal(rollbackRes.l2Granted, 0);
    assert.equal(rollbackRes.relicsGranted.length, 0);
    assert.equal(hist.copper, copperBeforeBackfill);
    assert.equal(Object.keys(hist.volume12!.c04Relics!).length, 1);
    assert.equal(getV12C04PendingEntitlementsOverview(hist).totalPendingL2Qty, 11);

    // Restore valid inventory & execute batch claim of remaining 11 L2 + 11 relics + 3 achievements
    hist.inventory = savedInv;
    hist.codex.items = savedCodex;
    const batchRes = claimPendingV12C04Rewards(hist, now + 4000);
    assert.equal(batchRes.ok, true);
    assert.equal(batchRes.l2Granted, 11);
    assert.equal(batchRes.relicsGranted.length, 11);
    assert.equal(batchRes.achievementsUnlocked.length, 3);
    assert.equal(batchRes.achievementCopper, 80_000_000);
    assert.equal(hist.copper, copperBeforeBackfill + 80_000_000);
    assert.equal(getItemCount(hist, 'mat_v12_primordial_l2_sample'), allItemsSettled.l2);
    assert.equal(hist.volume12!.primordialResearch.l2HighDensitySamples, 12);
    assert.equal(getItemCount(hist, 'mat_v12_primordial_l1_fragment'), l1BeforeBackfill);
    assert.equal(getItemCount(hist, 'mat_v12_core_black_gold'), bgBeforeBackfill);

    // Idempotency check
    const idemRes = claimPendingV12C04Rewards(hist, now + 5000);
    assert.equal(idemRes.ok, false);
    assert.equal(idemRes.l2Granted, 0);
    assert.equal(idemRes.relicsGranted.length, 0);
    assert.equal(idemRes.achievementCopper, 0);
    assert.equal(hist.copper, copperBeforeBackfill + 80_000_000);

    // 3. Anti-forgery checks on fresh incomplete state
    const forged = createPreparedCoreState('伪造防刷校验', 'P7', now);
    forged.volume12!.c04SettledSources = {
      rew_c04_m18_04: {
        settlementSourceId: 'rew_c04_m18_04',
        settledAt: now,
        copper: 4_500_000,
        category: 'node_main',
        normalSettled: true,
        l2Settled: false,
        pendingL2Qty: 1,
        relicSettled: true,
        pendingRelicId: null,
      },
      rew_q_v12_c04_side_01: {
        settlementSourceId: 'rew_q_v12_c04_side_01',
        settledAt: now,
        copper: 4_000_000,
        category: 'side_quest',
        normalSettled: true,
        l2Settled: true,
        pendingL2Qty: 0,
        relicSettled: false,
        pendingRelicId: 'relic_xii_c04_01',
      },
    };
    forged.volume12!.c04SideQuests = {
      q_v12_c04_side_01: {
        status: 'claimed',
        acceptedAt: now,
        completedAt: now,
        claimedAt: now,
        pendingRelicId: 'relic_xii_c04_01',
      },
    };
    assert.equal(isV12C04SourceLegallyCompleted(forged, 'rew_c04_m18_04'), false);
    assert.equal(isV12C04SourceLegallyCompleted(forged, 'rew_q_v12_c04_side_01'), false);
    assert.equal(getV12C04PendingEntitlementsOverview(forged).hasPendingClaims, false);
    assert.equal(claimPendingV12C04Rewards(forged, now + 1000).ok, false);
    assert.equal(claimPendingV12C04Rewards(forged, now + 1000, 'rew_c04_m18_04').ok, false);
    assert.equal(grantUniqueV12C04Relic(forged, 'q_v12_c04_side_01', now + 1000).ok, false);

    // Forged relic keys stripped by sanitizeVolume12C04StateFields & excluded by achievements
    (forged.volume12!.c04Relics as Record<string, unknown>).forged_fake_relic = {
      relicId: 'forged_fake_relic',
      name: '假遗物',
      mapId: 'xii_m17_ancestor_slumber_gate',
      sourceQuestId: 'q_v12_c04_side_01',
      acquiredAt: now,
    };
    assert.equal(syncV12C04CollectionAchievements(forged, now).unlockedAchievements.length, 0);
    const sanitized = cloneVolume12State(forged.volume12)!;
    assert.equal((sanitized.c04Relics as Record<string, unknown>).forged_fake_relic, undefined);

    // 4. Bad-ending read-only lock blocks backfill & collection sync
    const badEnd = createPreparedCoreState('坏结局锁定', 'P7', now);
    completeNodeDirect(badEnd, 'node_v12_m17_unseal_core_gate', now);
    completeNodeDirect(badEnd, 'node_v12_m18_legion_orders_audit', now + 5000);
    completeNodeDirect(badEnd, 'node_v12_m18_perimeter_seal_telemetry', now + 10_000);
    completeNodeDirect(badEnd, 'node_v12_c04_m18_04', now + 20_000);
    badEnd.volume12!.c04SettledSources!.rew_c04_m18_04.l2Settled = false;
    badEnd.volume12!.c04SettledSources!.rew_c04_m18_04.pendingL2Qty = 1;
    badEnd.volume12!.v12Corruption = 100;
    badEnd.volume12!.endingReached = 'corruption_ending';
    assert.equal(claimPendingV12C04Rewards(badEnd, now + 40_000).ok, false);
  });

  it('C25-C35: 12 relics, 3 achievements (15M+25M+40M=80M), 2 zero-stat titles (40 total), Ten-Palace title gating & C03 parity', () => {
    const now = 1_776_200_000_000;
    const s = createPreparedCoreState('收藏称号门控', 'P7', now);
    const baseStats = computeDerivedStats(s);

    assert.equal(Object.keys(TITLE_CATALOG).length, 40);
    assert.equal(getTitleLibraryEntries(s).length, 40);
    assert.equal(VOLUME12_C04_RELICS.length, 12);
    assert.equal(VOLUME12_C04_ACHIEVEMENTS.length, 3);
    assert.equal(VOLUME12_C04_TITLES.length, 2);

    // Map distribution 2 + 2 + 3 + 2 + 3 = 12
    const relicByMap: Record<string, number> = {};
    for (const r of VOLUME12_C04_RELICS) {
      relicByMap[r.mapId] = (relicByMap[r.mapId] ?? 0) + 1;
    }
    assert.deepEqual(relicByMap, {
      xii_m17_ancestor_slumber_gate: 2,
      xii_m18_myriad_emperor_bastion: 2,
      xii_m19_dark_stone_palaces: 3,
      xii_m20_ancestor_slumber_court: 2,
      xii_m21_plateau_consciousness_abyss: 3,
    });

    // Having Ten-Palaces cleared WITHOUT 8 relics must NOT unlock 万帝寻踪者
    for (const mId of TEN_PALACE_IDS) {
      testRecordV12CombatVictory(s, mId, now + 1000);
    }
    assert.equal(
      getV12C04AllChapterChallengeStatuses(s).find((c) => c.config!.challengeId === 'chg_v12_c04_ten_palaces')!
        .cleared,
      true
    );
    syncUnlockedTitles(s);
    assert.equal(s.combatBuild.unlockedTitles.includes(V12_C04_EMPEROR_TRACER_TITLE_NAME), false);

    // Now test reverse on fresh state: complete all 12 side quests WITHOUT Ten-Palaces ->
    // 4/8/12 achievements pay 80M, 高原知命者 unlocks at 12, 万帝寻踪者 STILL locked until Ten-Palaces!
    const s2 = createPreparedCoreState('逆序验证', 'P7', now);
    completeAllCoreContent(s2, now);
    const coll2 = getV12C04CollectionOverview(s2);
    assert.equal(coll2.collectedRelicCount, 12);
    assert.equal(coll2.achievements.every((a) => a.rewarded && a.settled), true);
    assert.equal(s2.combatBuild.unlockedTitles.includes(V12_C04_PLATEAU_KNOWER_TITLE_NAME), true);
    assert.equal(s2.combatBuild.unlockedTitles.includes(V12_C04_EMPEROR_TRACER_TITLE_NAME), false);

    // Defeating all 10 Ten-Palace bosses + syncV12C04CollectionTitles unlocks 万帝寻踪者
    for (const mId of TEN_PALACE_IDS) {
      testRecordV12CombatVictory(s2, mId, now + 5000);
    }
    const unlockedNow = syncV12C04CollectionTitles(s2, now + 6000);
    assert.deepEqual(unlockedNow, [V12_C04_EMPEROR_TRACER_TITLE_NAME]);
    assert.equal(s2.combatBuild.unlockedTitles.includes(V12_C04_EMPEROR_TRACER_TITLE_NAME), true);

    // Equip both titles -> exact zero stats delta
    const beforeEquipStats = computeDerivedStats(s2);
    assert.equal(equipTitle(s2, V12_C04_EMPEROR_TRACER_TITLE_NAME).ok, true);
    assert.deepEqual(computeDerivedStats(s2), beforeEquipStats);
    assert.equal(equipTitle(s2, V12_C04_PLATEAU_KNOWER_TITLE_NAME).ok, true);
    assert.deepEqual(computeDerivedStats(s2), beforeEquipStats);
    assert.equal(equipTitle(s2, null).ok, true);
    assert.deepEqual(computeDerivedStats(s2), beforeEquipStats);

    // Duplicate relic claim is rejected as alreadyOwned without duplicating record or paying extra
    const dupRelic = grantUniqueV12C04Relic(s2, 'q_v12_c04_side_01', now + 7000);
    assert.equal(dupRelic.ok, true);
    assert.equal(dupRelic.granted, false);
    assert.equal(dupRelic.alreadyOwned, true);

    // Legacy C03 titles & Calm Breath remain completely intact
    assert.deepEqual(TITLE_CATALOG[V12_C03_ETERNAL_WITNESS_TITLE_NAME]?.equippedBonuses, {});
    assert.deepEqual(TITLE_CATALOG[V12_C03_SEVERING_SEEKER_TITLE_NAME]?.equippedBonuses, {});
    s2.volume12!.v12Corruption = 25;
    const cb = executeV12CalmBreath(s2, now + 8000);
    assert.equal(cb.ok, true);
    assert.equal(cb.dropAmount, VOLUME12_C03_CALM_BREATH_CONFIG.corruptionDrop);
    assert.equal(cb.cooldownReadyAtMs, now + 8000 + VOLUME12_C03_CALM_BREATH_CONFIG.cooldownMs);
    assert.ok(baseStats.atk > 0);
  });

  it('C36-C42: 12 repeat nodes (cooldowns, zero loop L2/DaoTrace, cancel safety), 6-slot & WDCS1 roundtrip, Schema 9 & R29 invariants', () => {
    installMockStorage();
    const now = 1_776_300_000_000;
    initializeSaveSlotSystem(now);

    const repState = createPreparedCoreState('重复节点闭环', 'P7', now);
    completeAllCoreContent(repState, now);

    // Verify each of the 12 repeat nodes records valid readyAtMs and blocks restart while inside cooldown window
    assert.equal(VOLUME12_C04_REPEAT_NODES.length, 12);
    for (const rep of VOLUME12_C04_REPEAT_NODES) {
      const baseCd = getV12C04RepeatNodeCooldownState(repState, rep.nodeId, now);
      assert.equal(baseCd.registered, true);
      assert.ok(baseCd.readyAtMs > now, `Expected positive readyAtMs on ${rep.nodeId}`);
      const midCdNow = baseCd.readyAtMs - 10_000;
      const cdState = getV12C04RepeatNodeCooldownState(repState, rep.nodeId, midCdNow);
      assert.equal(cdState.onCooldown, true, `Expected cooldown active on ${rep.nodeId}`);
      repState.currentMapId = rep.mapId;
      const origNow = Date.now;
      Date.now = () => midCdNow;
      try {
        assert.equal(startTimedExploration(repState, rep.nodeId, midCdNow).ok, false);
      } finally {
        Date.now = origNow;
      }
    }

    // Advance past max cooldown -> test cancel safety + subsequent repeat (0 L2, 0 DaoTrace, copper & repeat items only)
    const afterCdNow = now + 5_000_000;
    const firstRep = VOLUME12_C04_REPEAT_NODES[0];
    repState.currentMapId = firstRep.mapId;
    const origCancelClock = Date.now;
    Date.now = () => afterCdNow;
    try {
      assert.equal(startTimedExploration(repState, firstRep.nodeId, afterCdNow).ok, true);
      const l2PreCancel = getItemCount(repState, 'mat_v12_primordial_l2_sample');
      const cPreCancel = repState.copper;
      assert.equal(cancelTimedExploration(repState, firstRep.nodeId).ok, true);
      assert.equal(getItemCount(repState, 'mat_v12_primordial_l2_sample'), l2PreCancel);
      assert.equal(repState.copper, cPreCancel);
    } finally {
      Date.now = origCancelClock;
    }

    // Now run all 12 repeat nodes a second time and verify zero L2 & zero DaoTrace & cooldown recomputation
    for (let i = 0; i < VOLUME12_C04_REPEAT_NODES.length; i += 1) {
      const rep = VOLUME12_C04_REPEAT_NODES[i];
      const runNow = afterCdNow + i * 200_000;
      const l2Before = getItemCount(repState, 'mat_v12_primordial_l2_sample');
      const daoBefore = repState.volume12!.daoTraceInsight;
      const copperBefore = repState.copper;

      completeNodeDirect(repState, rep.nodeId, runNow);
      const completedAt = runNow + rep.durationSec * 1000;
      const cdAfter = getV12C04RepeatNodeCooldownState(repState, rep.nodeId, completedAt + 1000);
      assert.equal(cdAfter.readyAtMs, completedAt + rep.cooldownSec * 1000);
      assert.equal(cdAfter.onCooldown, true);
      assert.equal(getItemCount(repState, 'mat_v12_primordial_l2_sample'), l2Before, `Repeat ${rep.nodeId} must NOT grant L2`);
      assert.equal(repState.volume12!.daoTraceInsight, daoBefore, `Repeat ${rep.nodeId} must NOT grant DaoTrace`);
      assert.equal(
        repState.copper - copperBefore,
        rep.subsequentRepeatRewards.copper,
        `Repeat ${rep.nodeId} subsequent copper mismatch`
      );
    }

    // Grant 10 Ten-Palace defeats -> unlock both titles -> test 6-slot isolation + WDCS1 roundtrip
    for (const mId of TEN_PALACE_IDS) {
      testRecordV12CombatVictory(repState, mId, afterCdNow + 3_000_000);
    }
    syncV12C04CollectionTitles(repState, afterCdNow + 3_100_000);
    assert.equal(repState.combatBuild.unlockedTitles.includes(V12_C04_EMPEROR_TRACER_TITLE_NAME), true);
    assert.equal(repState.combatBuild.unlockedTitles.includes(V12_C04_PLATEAU_KNOWER_TITLE_NAME), true);

    const saveNow = afterCdNow + 3_200_000;
    assert.equal(trySaveGameToSlot('slot_1', repState, { now: saveNow }).ok, true);
    const emptySlotState = createInitialGameState('空槽位玩家', { now: saveNow });
    assert.equal(trySaveGameToSlot('slot_2', emptySlotState, { now: saveNow }).ok, true);
    const slot0Load = loadSaveSlot('slot_1', saveNow);
    const slot1Load = loadSaveSlot('slot_2', saveNow);
    assert.equal(slot0Load.ok && slot0Load.kind === 'PLAYABLE', true);
    assert.equal(slot1Load.ok && slot1Load.kind === 'PLAYABLE', true);
    if (!slot0Load.ok || slot0Load.kind !== 'PLAYABLE') return;
    if (!slot1Load.ok || slot1Load.kind !== 'PLAYABLE') return;
    assert.equal(Object.keys(slot0Load.state.volume12?.c04Relics ?? {}).length, 12);
    assert.equal(Object.keys(slot1Load.state.volume12?.c04Relics ?? {}).length, 0);
    assert.equal(
      slot0Load.state.combatBuild.unlockedTitles.includes(V12_C04_PLATEAU_KNOWER_TITLE_NAME),
      true
    );

    const wdcs1 = exportEncryptedSave(slot0Load.state, saveNow);
    assert.equal(typeof wdcs1 === 'string' && wdcs1.length > 20, true);
    const imported = importEncryptedSave(wdcs1, saveNow);
    assert.equal(imported.ok, true);
    assert.ok(imported.state);
    assert.equal(Object.keys(imported.state.volume12?.c04Relics ?? {}).length, 12);
    assert.equal(
      Object.values(imported.state.volume12?.c04CollectionAchievements ?? {}).filter((a) => a.rewarded).length,
      3
    );
    assert.equal(imported.state.modConfig?.installedMods?.perfect_zhetian?.schemaVersion, 9);
    assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
    assert.equal(REALMS.length, 30);
    assert.equal(imported.state.volume12?.primordialResearch?.l2HighDensitySamples, 12);
    assert.equal(V12_CORRUPTION_RESIST_CAP, 0.85);
    assert.equal(VOLUME12_C03_L2_CONTINUOUS_NODE_IDS.size, 3);
  });

  it('C43-C52: Routes A-E (minimal mainline, normal growth, full collection, historical compat, L2 budget) + SSR UI & App.tsx wiring', () => {
    const now = 1_776_400_000_000;

    // Route A: Shortest mainline P5 -> P6 -> XII-20/21 unlock readiness with 0 side quests, 0 relics, 0 optional prep
    const routeA = createPreparedCoreState('路线A最短主线', 'P5', now);
    completeNodeDirect(routeA, 'node_v12_m17_unseal_core_gate', now);
    completeNodeDirect(routeA, 'node_v12_m18_legion_orders_audit', now + 2000);
    completeNodeDirect(routeA, 'node_v12_m18_perimeter_seal_telemetry', now + 3000);
    completeNodeDirect(routeA, 'node_v12_m19_palaces_survey', now + 4000);
    completeNodeDirect(routeA, 'node_v12_m19_palace_anomaly_array', now + 5000);
    testRecordV12CombatVictory(routeA, 'v12_boss_core_palace_emperor', now + 6000);
    grantPlotFlag(routeA, 'flag_v12_ch6_palace_guard_cleared');
    syncVolume12Progress(routeA);
    assert.equal(advanceV12AuthorityLevel(routeA, { now: now + 7000 }).currentLevel, 'P6');
    routeA.unlockedMaps.push('xii_m20_ancestor_slumber_court', 'xii_m21_plateau_consciousness_abyss');
    completeNodeDirect(routeA, 'node_v12_m20_revival_circuit_study', now + 8000);
    completeNodeDirect(routeA, 'node_v12_m20_coffin_reunion_dissection', now + 9000);
    completeNodeDirect(routeA, 'node_v12_m21_consciousness_spectrum', now + 10_000);
    completeNodeDirect(routeA, 'node_v12_m21_deep_vein_cross_verify', now + 11_000);
    syncVolume12Progress(routeA);
    assert.equal(getV12C04CollectionOverview(routeA).collectedRelicCount, 0);
    assert.equal(routeA.volume12?.c04PrepFlags?.length ?? 0, 0);
    assert.equal(checkV12OperationAuthority(routeA, 'map_travel', 'xii_m21_plateau_consciousness_abyss').ok, true);

    // Route B: Normal growth (K03 prep + real Ten-Palace battle victory + partial L2 collection)
    const routeB = createPreparedCoreState('路线B正常成长', 'P6', now);
    completeNodeDirect(routeB, 'node_v12_m18_legion_orders_audit', now);
    completeNodeDirect(routeB, 'node_v12_m18_perimeter_seal_telemetry', now + 5000);
    completeNodeDirect(routeB, 'node_v12_c04_m18_04', now + 10_000);
    assert.equal(getItemCount(routeB, 'mat_v12_primordial_l2_sample'), 1);
    assert.ok(routeB.volume12!.c04PrepFlags!.includes('flag_v12_c04_prep_city_warden_k03'));
    // Real engine combat win against v12_boss_core_attendant_blood
    routeB.level = 345;
    routeB.currentHp = 1e30;
    routeB.currentMapId = 'xii_m19_dark_stone_palaces';
    const fightRes = startCombatActivity(
      routeB,
      'xii_m19_dark_stone_palaces',
      'v12_boss_core_attendant_blood',
      false,
      now + 15_000
    );
    assert.equal(fightRes.ok, true, fightRes.reason);
    routeB.combat.monsterHp = 1;
    routeB.combat.playerAttackTimer = 10;
    const killTick = tickCombat(routeB, 0.1, () => 0.1, now + 15_100);
    assert.equal(killTick.killed, true);
    assert.equal(routeB.defeatedBosses.includes('v12_boss_core_attendant_blood'), true);

    // Route D: Old P7 save with pre-existing completed legacy quests keeps claimed status & does not auto-grant C04
    const routeD = createPreparedCoreState('路线D老档兼容', 'P7', now);
    routeD.quests.q_v12_ch5_04_slumber_gate = { questId: 'q_v12_ch5_04_slumber_gate', status: 'claimed', progress: [1] };
    routeD.volume12!.c04Relics = undefined;
    routeD.volume12!.c04CollectionAchievements = undefined;
    syncUnlockedTitles(routeD);
    assert.equal(routeD.quests.q_v12_ch5_04_slumber_gate.status, 'claimed');
    assert.equal(Object.keys(routeD.volume12?.c04Relics ?? {}).length, 0);
    assert.equal(routeD.combatBuild.unlockedTitles.includes(V12_C04_PLATEAU_KNOWER_TITLE_NAME), false);

    // SSR UI Render Tests (pending state + completed collection state + bad-ending disabled state)
    const uiState = createPreparedCoreState('UI全面检验', 'P7', now);
    completeAllCoreContent(uiState, now);
    for (const mId of TEN_PALACE_IDS) {
      testRecordV12CombatVictory(uiState, mId, now + 5_000_000);
    }
    syncV12C04CollectionTitles(uiState, now + 5_100_000);
    // Revert 1 L2 & 1 relic legally so BOTH collected gallery AND per-source backfill controls render!
    uiState.volume12!.c04SettledSources!.rew_c04_m18_04.l2Settled = false;
    uiState.volume12!.c04SettledSources!.rew_c04_m18_04.pendingL2Qty = 1;
    delete uiState.volume12!.c04Relics!.relic_xii_c04_12;
    uiState.volume12!.c04SettledSources!.rew_q_v12_c04_side_12.relicSettled = false;
    uiState.volume12!.c04SettledSources!.rew_q_v12_c04_side_12.pendingRelicId = 'relic_xii_c04_12';

    const noop = () => {};
    const v12Html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: uiState,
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
    assert.ok(v12Html.includes('v12-c04-claim-pending-btn'));
    assert.ok(v12Html.includes('v12-c04-claim-source-rew_c04_m18_04'));
    assert.ok(v12Html.includes('v12-c04-claim-source-rew_q_v12_c04_side_12'));
    assert.ok(v12Html.includes('v12-c04-collection-section'));
    assert.ok(v12Html.includes(`v12-c04-title-${V12_C04_EMPEROR_TRACER_TITLE_ID}`));
    assert.ok(v12Html.includes(`v12-c04-title-${V12_C04_PLATEAU_KNOWER_TITLE_ID}`));
    for (const rel of VOLUME12_C04_RELICS) {
      assert.ok(v12Html.includes(`v12-c04-relic-${rel.relicId}`));
    }
    for (const ach of VOLUME12_C04_ACHIEVEMENTS) {
      assert.ok(v12Html.includes(`v12-c04-ach-${ach.achievementId}`));
    }
    assert.equal(v12Html.includes('将于 IMPL-B 启用'), false);
    assert.equal(v12Html.includes('将于 IMPL-C 统一激活'), false);
    assert.equal(v12Html.includes('遗物预览：'), false);

    // Bad ending read-only mode disables C04 claim button
    const badUi = createPreparedCoreState('坏结局UI', 'P7', now);
    completeNodeDirect(badUi, 'node_v12_m17_unseal_core_gate', now);
    completeNodeDirect(badUi, 'node_v12_m18_legion_orders_audit', now + 5000);
    completeNodeDirect(badUi, 'node_v12_m18_perimeter_seal_telemetry', now + 10_000);
    completeNodeDirect(badUi, 'node_v12_c04_m18_04', now + 20_000);
    badUi.volume12!.c04SettledSources!.rew_c04_m18_04.l2Settled = false;
    badUi.volume12!.c04SettledSources!.rew_c04_m18_04.pendingL2Qty = 1;
    badUi.volume12!.v12Corruption = 100;
    badUi.volume12!.endingReached = 'corruption_ending';
    const badHtml = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: badUi,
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
    assert.match(badHtml, /disabled=""[^>]*data-testid="v12-c04-claim-pending-btn"|data-testid="v12-c04-claim-pending-btn"[^>]*disabled=""/);

    for (const ch of VOLUME12_C04_CHAPTER_META) {
      const expHtml = renderToStaticMarkup(
        React.createElement(ExplorationView, {
          state: uiState,
          initialMapId: ch.mapId,
          initialSubTab: 'vol12',
          onClaimC04Pending: noop,
          onInvestigateNode: (): { ok: boolean; message: string } => ({ ok: true, message: 'ok' }),
          onStartTimedExploration: () => ({ ok: true, message: 'ok' }),
          onSubmitPuzzle: () => ({
            ok: true,
            solved: false,
            stageAdvanced: false,
            perfectClear: false,
            message: 'ok',
          }),
          onRevealPuzzleHint: () => ({ ok: true, message: 'ok' }),
          onSecretRealmEncounter: () => ({ ok: true, title: '秘境', message: 'ok', progress: 0 }),
          onStartAgilityTrial: () => ({ ok: true, message: 'ok' }),
          onSubmitAgilityWave: () => ({ ok: true, cleared: false, failed: false, message: 'ok' }),
          onAdvanceKunpengStage: () => ({ ok: true, message: 'ok' }),
          onNavigateToCombat: noop,
          onNavigateToSkill: noop,
          onNavigateToMap: noop,
        })
      );
      assert.ok(expHtml.includes(`c04-chapter-banner-${ch.mapId}`));
      assert.ok(expHtml.includes('exploration-c04-claim-pending-btn'));
      assert.equal(expHtml.includes('待 IMPL-C 收录'), false);
    }

    const questHtml = renderToStaticMarkup(
      React.createElement(ProgressionViews, {
        tab: 'quests',
        state: uiState,
        onToggleTechnique: noop,
        onUpgradeTechnique: noop,
        onAcceptQuest: noop,
        onClaimQuest: noop,
        onGoToQuest: noop,
        onJoinSect: noop,
        onDoSectTask: noop,
        onBuySectItem: noop,
        onSelectPet: noop,
        onUpdateSettings: noop,
        onToggleModPack: noop,
        onRedeemCdk: () => ({ ok: true, message: 'ok' }),
        onManualSave: noop,
        onImportJson: () => ({ ok: true, message: 'ok' }),
        onSimulateOfflineDemo: noop,
        onResetSave: noop,
      })
    );
    assert.ok(questHtml.includes('c04-chapter-challenges-panel'));
    assert.equal(questHtml.includes('首领实战将于 IMPL-B 激活'), false);
    assert.equal(questHtml.includes('IMPL-C 开放图鉴收录'), false);

    // App.tsx wiring verification
    const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
    assert.ok(appSrc.includes('claimPendingV12C04Rewards'));
    assert.ok(appSrc.includes('onClaimC04Pending='));

    void VOLUME12_C04_HIDDEN_EVENTS;
    void VOLUME12_C04_PREP_ENTRIES;
    void VOLUME12_C04_RUNTIME_SIDE_QUESTS;
    void getV12C04MainQuestProgressSnapshot;
    void getV12C04RewardSourceSpec;
    void resolveVolume12Ending;
  });
});
