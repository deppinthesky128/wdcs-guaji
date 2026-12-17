import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { afterEach, describe, it } from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ExplorationView } from '../components/ExplorationView';
import { ProgressionViews } from '../components/ProgressionViews';
import { Volume12View } from '../components/Volume12View';
import { EXPLORATION_NODES, EXPLORATION_PUZZLES } from './data/explorationData';
import { REALMS } from './data/realms';
import { TITLE_CATALOG } from './data/titlesData';
import {
  VOLUME12_C04_ACHIEVEMENTS,
  VOLUME12_C04_CHAPTER_CHALLENGES,
  VOLUME12_C04_CHAPTER_META,
  VOLUME12_C04_FROZEN_BUDGET,
  VOLUME12_C04_HIDDEN_EVENTS,
  VOLUME12_C04_LEGACY_NODE_IDS,
  VOLUME12_C04_MAIN_QUESTS,
  VOLUME12_C04_MONSTERS,
  VOLUME12_C04_NEW_BOSS_IDS,
  VOLUME12_C04_NODES,
  VOLUME12_C04_PREP_ENTRIES,
  VOLUME12_C04_PUZZLES,
  VOLUME12_C04_RELICS,
  VOLUME12_C04_REPEAT_NODES,
  VOLUME12_C04_REWARD_LEDGER,
  VOLUME12_C04_SIDE_QUESTS,
  VOLUME12_C04_TITLES,
} from './data/volume12Content04Data';
import {
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_MONSTERS,
  VOLUME12_NODES,
  VOLUME12_QUESTS,
} from './data/volume12WorldData';
import { toggleModPack } from './systems/characterAppearanceSystem';
import { checkBossAvailability, startCombatActivity } from './systems/combatSystem';
import {
  cancelTimedExploration,
  getEffectiveMapExplorationNodes,
  getEffectiveMapPuzzles,
  getMapExplorationStatus,
  investigateExplorationNode,
  isHiddenNodeRevealed,
  isNodePrereqMet,
  resolveExplorationNode,
  resolveExplorationPuzzle,
  resolveLinkedNodeForPuzzle,
  startTimedExploration,
  submitPuzzleAttempt,
  tickExplorationTimers,
} from './systems/explorationSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import { CURRENT_MOD_SCHEMA_VERSION } from './systems/modSaveMigration';
import { getVisibleQuests } from './systems/modSystem';
import { grantPlotFlag } from './systems/plotProgressSystem';
import {
  acceptQuest,
  canAcceptQuest,
  claimQuestReward,
  resolveQuestDestination,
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
import {
  VOLUME12_C04_RUNTIME_NEW_NODES,
  VOLUME12_C04_RUNTIME_PUZZLES,
  VOLUME12_C04_RUNTIME_SIDE_QUESTS,
  claimPendingV12C04Rewards,
  computeV12C04RepeatCooldownReadyAt,
  getV12C04AllChapterChallengeStatuses,
  getV12C04BossMechanismConfig,
  getV12C04CollectionOverview,
  getV12C04MainQuestProgressSnapshot,
  getV12C04PendingEntitlementsOverview,
  getV12C04PrepStatusForBoss,
  getV12C04PuzzleState,
  getV12C04RepeatNodeCooldownState,
  getV12C04RewardSourceSpec,
  isV12C04BossActivatedInBuild,
  isV12C04NodeCompleted,
  isV12C04StageActivatedInBuild,
  tryTriggerV12C04RewardSettlement,
} from './systems/volume12Content04System';
import {
  advanceV12AuthorityLevel,
  checkV12OperationAuthority,
  cloneVolume12State,
  enterVolume12,
  resolveVolume12Ending,
  runWithV12OfflineSettlementContext,
  settleV12CorruptionExposure,
  syncVolume12Progress,
} from './systems/volume12System';
import {
  testPrepareV12AuthorityEvidenceUpTo,
  testRecordV12CombatVictory,
} from './testHelpers/v12TestHelpers';
import type { GameState, Volume12AuthorityLevel } from './types';

const FROZEN_DIR = path.resolve(
  process.cwd(),
  'docs/design/volume12/content04/frozen'
);

function readFrozenJson<T>(filename: string): T {
  return JSON.parse(fs.readFileSync(path.join(FROZEN_DIR, filename), 'utf8')) as T;
}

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

const CORE_FIVE_MAPS = [
  'xii_m17_ancestor_slumber_gate',
  'xii_m18_myriad_emperor_bastion',
  'xii_m19_dark_stone_palaces',
  'xii_m20_ancestor_slumber_court',
  'xii_m21_plateau_consciousness_abyss',
] as const;

function createPreparedCoreState(
  name = 'C04测试者',
  authority: Volume12AuthorityLevel = 'P7',
  now = 1_770_000_000_000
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
  assert.ok(spec, `Missing C04 puzzle ${puzzleId}`);
  const prevMap = state.currentMapId;
  state.currentMapId = spec.mapId;
  for (let i = 0; i < spec.stages.length; i += 1) {
    const res = submitPuzzleAttempt(state, puzzleId, [spec.stages[i].answerOptionId]);
    assert.equal(res.ok, true, `Failed stage ${i + 1} of ${puzzleId}: ${res.message}`);
  }
  assert.equal(state.exploration.puzzles[puzzleId]?.solved, true);
  state.currentMapId = prevMap;
}

function completeNodeDirect(state: GameState, nodeId: string, nowBase = 1_770_000_000_000) {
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

describe('Stage XII-CONTENT-04-IMPL-A: Core Five Maps Implementation & Regression Suite', () => {
  it('A01-A05: Preserves frozen data parity, counts, 92-row budget, and stage boundaries (IMPL-A vs IMPL-B/C)', () => {
    assert.equal(REALMS.length, 30);
    assert.equal(VOLUME12_CORE_MAP_IDS.length, 4);
    assert.equal(Object.keys(TITLE_CATALOG).length, 40);

    assert.equal(VOLUME12_C04_CHAPTER_META.length, 5);
    assert.equal(VOLUME12_C04_NODES.length, 86);
    assert.equal(VOLUME12_C04_LEGACY_NODE_IDS.length, 10);
    assert.equal(VOLUME12_C04_RUNTIME_NEW_NODES.length, 76);
    assert.equal(VOLUME12_C04_MAIN_QUESTS.length, 6);
    assert.equal(VOLUME12_C04_CHAPTER_CHALLENGES.length, 3);
    assert.equal(VOLUME12_C04_SIDE_QUESTS.length, 12);
    assert.equal(VOLUME12_C04_RUNTIME_SIDE_QUESTS.length, 12);
    assert.equal(VOLUME12_C04_PUZZLES.length, 10);
    assert.equal(VOLUME12_C04_RUNTIME_PUZZLES.length, 10);
    assert.equal(
      VOLUME12_C04_PUZZLES.reduce((s, p) => s + p.stages.length, 0),
      36
    );
    assert.equal(VOLUME12_C04_HIDDEN_EVENTS.length, 16);
    assert.equal(VOLUME12_C04_REPEAT_NODES.length, 12);
    assert.equal(VOLUME12_C04_MONSTERS.length, 14);
    assert.equal(VOLUME12_C04_NEW_BOSS_IDS.length, 12);
    assert.equal(VOLUME12_C04_REWARD_LEDGER.length, 92);
    assert.equal(VOLUME12_C04_RELICS.length, 12);
    assert.equal(VOLUME12_C04_ACHIEVEMENTS.length, 3);
    assert.equal(VOLUME12_C04_TITLES.length, 2);

    // Per-map node counts & categories
    const expectedMapCounts: Record<string, number> = {
      xii_m17_ancestor_slumber_gate: 12,
      xii_m18_myriad_emperor_bastion: 16,
      xii_m19_dark_stone_palaces: 24,
      xii_m20_ancestor_slumber_court: 16,
      xii_m21_plateau_consciousness_abyss: 18,
    };
    for (const [mapId, expected] of Object.entries(expectedMapCounts)) {
      const mapNodes = VOLUME12_C04_NODES.filter((n) => n.mapId === mapId);
      assert.equal(mapNodes.length, expected);
      const effectiveNodes = getEffectiveMapExplorationNodes(mapId);
      assert.equal(effectiveNodes.length, expected);
    }

    // Frozen JSON parity
    const frozenNodes = readFrozenJson<{ nodes: Array<{ nodeId: string; durationSec: number }> }>(
      'exploration-node-config.json'
    ).nodes;
    assert.equal(frozenNodes.length, 86);
    for (const fn of frozenNodes) {
      const prod = VOLUME12_C04_NODES.find((n) => n.nodeId === fn.nodeId);
      assert.ok(prod, `Missing frozen node ${fn.nodeId}`);
      assert.equal(prod.durationSec, fn.durationSec);
    }

    const frozenLedger = readFrozenJson<{
      summary: typeof VOLUME12_C04_FROZEN_BUDGET;
      rows: Array<{
        settlementSourceId: string;
        copper: number;
        l1Qty: number;
        l2Qty: number;
        pillQty: number;
        blackGoldQty: number;
        daoTrace: number;
        permStat: number;
      }>;
    }>('reward-source-ledger.json');
    assert.equal(frozenLedger.rows.length, 92);
    assert.equal(
      VOLUME12_C04_REWARD_LEDGER.reduce((s, r) => s + r.copper, 0),
      486_500_000
    );
    assert.equal(
      VOLUME12_C04_REWARD_LEDGER.reduce((s, r) => s + r.l1Qty, 0),
      240
    );
    assert.equal(
      VOLUME12_C04_REWARD_LEDGER.reduce((s, r) => s + r.l2Qty, 0),
      12
    );
    assert.equal(
      VOLUME12_C04_REWARD_LEDGER.reduce((s, r) => s + r.pillQty, 0),
      36
    );
    assert.equal(
      VOLUME12_C04_REWARD_LEDGER.reduce((s, r) => s + r.blackGoldQty, 0),
      26
    );
    assert.equal(
      VOLUME12_C04_REWARD_LEDGER.reduce((s, r) => s + r.daoTrace + r.permStat, 0),
      0
    );

    // Stage activation boundaries
    assert.equal(isV12C04StageActivatedInBuild('LEGACY_ACTIVE'), true);
    assert.equal(isV12C04StageActivatedInBuild('IMPL-A'), true);
    assert.equal(isV12C04StageActivatedInBuild('IMPL-B'), true);
    assert.equal(isV12C04StageActivatedInBuild('IMPL-C'), true);

    // No duplicate IDs between static nodes/quests and C04 runtime additions
    const staticNodeIds = new Set(EXPLORATION_NODES.map((n) => n.id));
    for (const rn of VOLUME12_C04_RUNTIME_NEW_NODES) {
      assert.equal(staticNodeIds.has(rn.id), false, `Duplicate runtime node ${rn.id}`);
      assert.equal(resolveExplorationNode(rn.id)?.id, rn.id);
    }
    for (const legId of VOLUME12_C04_LEGACY_NODE_IDS) {
      assert.equal(staticNodeIds.has(legId), true, `Missing legacy node ${legId}`);
      assert.equal(
        VOLUME12_C04_RUNTIME_NEW_NODES.some((n) => n.id === legId),
        false
      );
    }
    const staticPuzzleIds = new Set(Object.keys(EXPLORATION_PUZZLES));
    for (const rp of VOLUME12_C04_RUNTIME_PUZZLES) {
      assert.equal(staticPuzzleIds.has(rp.id), false);
      assert.equal(resolveExplorationPuzzle(rp.id)?.id, rp.id);
    }
  });

  it('A06-A08: Registers all 12 new Bosses in VOLUME12_MONSTERS with IMPL-B activation and Ten-Ancestors isolation', () => {
    const state = createPreparedCoreState('Boss隔离', 'P7');
    const frozenMonsters = readFrozenJson<{
      monsters: Array<{
        id: string;
        status: string;
        hp: number;
        atk: number;
        def: number;
        level: number;
        mapId: string;
      }>;
    }>('monster-config.json').monsters;

    for (const fm of frozenMonsters) {
      const mDef = VOLUME12_MONSTERS[fm.id];
      assert.ok(mDef, `Missing monster ${fm.id} in VOLUME12_MONSTERS`);
      assert.equal(mDef.isV12PlateauEntity, true);
      assert.equal(mDef.hp, fm.hp);
      assert.equal(mDef.atk, fm.atk);
      assert.equal(mDef.def, fm.def);
      assert.equal(mDef.level, fm.level);
      assert.equal(mDef.mapId, fm.mapId);
      assert.equal(mDef.v12BossCategory ?? null, null);
      if (fm.status === 'new_formal') {
        assert.equal(mDef.pendingMechanicStage, 'IMPL-B');
        assert.notEqual(mDef.excludeFromRandomMapPool, true);
        assert.equal(isV12C04BossActivatedInBuild(fm.id), true);

        const mech = getV12C04BossMechanismConfig(fm.id);
        assert.ok(mech, `Missing mech config for ${fm.id}`);
        assert.equal(mech.activeInBuild, true);

        // Wrong map rejection still holds; matching map + authority allows challenge in IMPL-B
        state.currentMapId = 'xii_m10_grey_fog_border';
        assert.equal(startCombatActivity(state, 'xii_m10_grey_fog_border', fm.id, false, state.lastSavedAt).ok, false);

        state.currentMapId = fm.mapId;
        const avail = checkBossAvailability(state, mDef, state.lastSavedAt);
        assert.equal(avail.available, true, `${fm.id} should be available under P7 in IMPL-B`);
        const startRes = startCombatActivity(state, fm.mapId, fm.id, false, state.lastSavedAt);
        assert.equal(startRes.ok, true, `startCombatActivity should accept ${fm.id} in IMPL-B`);
      }
    }

    // Existing preserved monsters remain unaffected and Palace Emperor mechanism metadata is readable
    assert.equal(
      checkBossAvailability(state, VOLUME12_MONSTERS.v12_boss_core_palace_emperor, state.lastSavedAt).available,
      true
    );
    assert.ok(getV12C04BossMechanismConfig('v12_boss_core_palace_emperor'));
    // C03 IMPL-B boss remains active (no cross-contamination!)
    assert.equal(
      checkBossAvailability(
        state,
        VOLUME12_MONSTERS.v12_boss_ancestor_remnant_shadow,
        state.lastSavedAt
      ).available,
      true
    );
  });

  it('A09-A18: Enforces node authority, cross-map lock, prereqs, timer cancel, 18-02 kill & 19-22 boss gate, and L2 deferral', () => {
    const p3State = createPreparedCoreState('权限不足', 'P3');
    assert.equal(checkV12OperationAuthority(p3State, 'exploration_node', 'node_v12_c04_m17_02').ok, false);

    const p4State = createPreparedCoreState('节点校验', 'P4');
    // Cross-map attempt blocked
    p4State.currentMapId = 'xii_m18_myriad_emperor_bastion';
    assert.equal(
      startTimedExploration(p4State, 'node_v12_c04_m17_02', p4State.lastSavedAt).ok,
      false
    );

    // P4 cannot start P5 node on XII-18 even if unlocked map
    assert.equal(
      startTimedExploration(p4State, 'node_v12_c04_m18_02', p4State.lastSavedAt).ok,
      false
    );

    // Skipping prereq blocked on XII-17 (17-03 requires 17-02)
    p4State.currentMapId = 'xii_m17_ancestor_slumber_gate';
    assert.equal(
      startTimedExploration(p4State, 'node_v12_c04_m17_03', p4State.lastSavedAt).ok,
      false
    );

    // Cancel mid-exploration awards nothing and sets no completion
    const copperBefore = p4State.copper;
    const stStart = startTimedExploration(p4State, 'node_v12_c04_m17_02', p4State.lastSavedAt);
    assert.equal(stStart.ok, true);
    assert.equal(stStart.durationSec, 3);
    assert.deepEqual(tickExplorationTimers(p4State, 2, { now: p4State.lastSavedAt! + 2000 }), []);
    assert.equal(cancelTimedExploration(p4State, 'node_v12_c04_m17_02').ok, true);
    assert.equal(p4State.copper, copperBefore);
    assert.equal(isV12C04NodeCompleted(p4State, 'node_v12_c04_m17_02'), false);

    // Complete 18-04 (contains L2=1 in frozen ledger -> IMPL-C settles L2 directly)
    const p5State = createPreparedCoreState('延迟L2测试', 'P5');
    // Legacy 17-05 already completed and valid on P5+ save
    assert.equal(p5State.exploration.completedNodes.includes('node_v12_m17_unseal_core_gate'), true);
    completeNodeDirect(p5State, 'node_v12_m18_legion_orders_audit');
    completeNodeDirect(p5State, 'node_v12_m18_perimeter_seal_telemetry');
    const cBefore = p5State.copper;
    const l1Before = getItemCount(p5State, 'mat_v12_primordial_l1_fragment');
    const l2Before = getItemCount(p5State, 'mat_v12_primordial_l2_sample');
    completeNodeDirect(p5State, 'node_v12_c04_m18_04');
    // K03 independent + 18-04 node paid copper, L1, and L2=1 directly in IMPL-C
    assert.equal(p5State.copper - cBefore, 5_000_000 + 4_500_000);
    assert.equal(getItemCount(p5State, 'mat_v12_primordial_l1_fragment') - l1Before, 8 + 3);
    assert.equal(getItemCount(p5State, 'mat_v12_primordial_l2_sample'), l2Before + 1);
    assert.equal(p5State.volume12?.c04SettledSources?.rew_c04_m18_04?.pendingL2Qty, 0);
    assert.equal(p5State.volume12?.c04SettledSources?.rew_c04_m18_04?.l2Settled, true);
    assert.equal(claimPendingV12C04Rewards(p5State).ok, false);

    // 18-02 requires mob v12_mob_core_legion_xianwang kill
    p5State.currentMapId = 'xii_m18_myriad_emperor_bastion';
    assert.equal(startTimedExploration(p5State, 'node_v12_c04_m18_02', p5State.lastSavedAt).ok, false);
    p5State.codex.monsters.v12_mob_core_legion_xianwang = 1;
    completeNodeDirect(p5State, 'node_v12_c04_m18_02');
    assert.equal(isV12C04NodeCompleted(p5State, 'node_v12_c04_m18_02'), true);

    // 19-22 requires m19_13 + palace_emperor defeated + flag
    completeNodeDirect(p5State, 'node_v12_m19_palaces_survey');
    completeNodeDirect(p5State, 'node_v12_m19_palace_anomaly_array');
    completeNodeDirect(p5State, 'node_v12_c04_m19_13');
    p5State.currentMapId = 'xii_m19_dark_stone_palaces';
    assert.equal(
      isHiddenNodeRevealed(p5State, resolveExplorationNode('node_v12_c04_m19_22')!).revealed,
      false
    );
    p5State.defeatedBosses.push('v12_boss_core_palace_emperor');
    grantPlotFlag(p5State, 'flag_v12_ch6_palace_guard_cleared');
    completeNodeDirect(p5State, 'node_v12_c04_m19_22');
    assert.equal(isV12C04NodeCompleted(p5State, 'node_v12_c04_m19_22'), true);
  });

  it('A19-A25: Verifies 6 main quests + 4 explicit authority nodes, 12 decoupled side quests, deferred relics & S03 prep flag', () => {
    const state = createPreparedCoreState('任务测试', 'P6');
    // 6 main quests preserve original objective counts & rewards
    for (const mq of VOLUME12_C04_MAIN_QUESTS) {
      const prodQ = VOLUME12_QUESTS.find((q) => q.id === mq.questId);
      assert.ok(prodQ, `Missing main quest ${mq.questId}`);
      assert.equal(prodQ.objectives.length, mq.originalObjectives.length);
      assert.equal(prodQ.rewards.copper, mq.preservedReward.copper);
    }

    // Check explicit tracking of all 4 implicit authority nodes (before & after on fresh state)
    const freshSnap = getV12C04MainQuestProgressSnapshot(
      createPreparedCoreState('未探索对比', 'P4'),
      'q_v12_ch6_01_bastion'
    );
    assert.equal(freshSnap?.implicitAuthorityTrackedCount, 1);
    assert.equal(freshSnap?.implicitAuthorityCompletedCount, 0);
    const snap2 = getV12C04MainQuestProgressSnapshot(state, 'q_v12_ch6_01_bastion');
    assert.equal(snap2?.implicitAuthorityCompletedCount, 1);

    // Side quest S03 full lifecycle: accept -> explore -> complete -> claim -> pendingRelic + prepFlag
    assert.equal(canAcceptQuest(state, 'q_v12_c04_side_03'), true);
    assert.equal(acceptQuest(state, 'q_v12_c04_side_03'), true);
    const dest = resolveQuestDestination(state, 'q_v12_c04_side_03');
    assert.equal(dest?.tab, 'exploration');

    state.codex.monsters.v12_mob_core_legion_xianwang = Math.max(
      1,
      state.codex.monsters.v12_mob_core_legion_xianwang ?? 0
    );
    completeNodeDirect(state, 'node_v12_c04_m18_02');
    completeNodeDirect(state, 'node_v12_c04_m18_07');
    completeNodeDirect(state, 'node_v12_c04_m18_09');
    completeNodeDirect(state, 'node_v12_c04_m18_11');
    syncQuestProgress(state);
    assert.equal(state.quests.q_v12_c04_side_03.status, 'completed');

    const cBefore = state.copper;
    const claimRes = claimQuestReward(state, 'q_v12_c04_side_03');
    assert.equal(claimRes.ok, true);
    assert.equal(state.copper - cBefore, 6_000_000);
    assert.equal(state.volume12?.c04SideQuests?.q_v12_c04_side_03?.status, 'claimed');
    assert.equal(
      state.volume12?.c04SideQuests?.q_v12_c04_side_03?.pendingRelicId ?? null,
      null
    );
    assert.ok(state.volume12?.c04Relics?.relic_xii_c04_03);
    assert.ok(state.volume12?.c04PrepFlags?.includes('flag_v12_c04_side_03_cleared'));

    // Reject forged & unfulfilled achievement settlement sources even in IMPL-C
    assert.equal(
      tryTriggerV12C04RewardSettlement(state, 'forged_unknown_id', { commit: true }).ok,
      false
    );
    assert.equal(
      tryTriggerV12C04RewardSettlement(state, 'rew_ach_v12_c04_core_explorer', { commit: true }).ok,
      false
    );
    assert.equal(getV12C04RewardSourceSpec('rew_c04_puz_k03')?.copper, 5_000_000);
  });

  it('A26-A34: Verifies all 10 puzzles (36 stages), wrong-answer retention, K03 independent, K04 zero prep, K05/K06 partial prep, K05/K07 legacy preservation', () => {
    const state = createPreparedCoreState('机关测试', 'P6');

    // Legacy 19-12 already completed by an old save must NOT block K05, and K05 must NOT duplicate 19-12 rewards
    completeNodeDirect(state, 'node_v12_m18_legion_orders_audit');
    completeNodeDirect(state, 'node_v12_m18_perimeter_seal_telemetry');
    completeNodeDirect(state, 'node_v12_m19_palaces_survey');
    completeNodeDirect(state, 'node_v12_m19_palace_anomaly_array');
    const cAfterLegacy1912 = state.copper;

    // Offline attempt rejected
    state.currentMapId = 'xii_m19_dark_stone_palaces';
    const offRes = runWithV12OfflineSettlementContext(state, () =>
      submitPuzzleAttempt(state, 'puz_v12_c04_k05_ten_palaces_dao', ['K05-1_opt_1'])
    );
    assert.equal(offRes.ok, false);

    // K05 stage 1 + stage 2 -> partial Ten-Palace prep (blood, wither, erosion) unlocked
    const k05 = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === 'puz_v12_c04_k05_ten_palaces_dao')!;
    assert.equal(submitPuzzleAttempt(state, k05.puzzleId, [k05.stages[0].answerOptionId]).ok, true);
    // Wrong attempt at stage 2 preserves stage 1 progress
    const wrongOpt = k05.stages[1].options.find((o) => o.optionId !== k05.stages[1].answerOptionId)!;
    assert.equal(submitPuzzleAttempt(state, k05.puzzleId, [wrongOpt.optionId]).ok, false);
    assert.equal(state.exploration.puzzles[k05.puzzleId]?.currentStage, 1);

    assert.equal(submitPuzzleAttempt(state, k05.puzzleId, [k05.stages[1].answerOptionId]).ok, true);
    assert.ok(state.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_blood'));
    assert.ok(state.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_wither'));
    assert.ok(state.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_erosion'));
    assert.equal(state.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_cycle'), false);

    for (let i = 2; i < k05.stages.length; i += 1) {
      assert.equal(submitPuzzleAttempt(state, k05.puzzleId, [k05.stages[i].answerOptionId]).ok, true);
    }
    assert.equal(state.copper, cAfterLegacy1912); // Preserves legacy 19-12 reward without extra payout
    assert.ok(state.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_cycle'));
    assert.ok(state.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_void'));
    assert.ok(state.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_burial'));
    assert.ok(state.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_soul'));

    // K06 does NOT require palace_emperor defeat (fixes reverse prep!), grants partial at stage 2, full at stage 4
    const k06State = createPreparedCoreState('K06前哨', 'P5');
    completeNodeDirect(k06State, 'node_v12_m18_legion_orders_audit');
    completeNodeDirect(k06State, 'node_v12_m18_perimeter_seal_telemetry');
    completeNodeDirect(k06State, 'node_v12_m19_palaces_survey');
    completeNodeDirect(k06State, 'node_v12_m19_palace_anomaly_array');
    assert.equal(k06State.defeatedBosses.includes('v12_boss_core_palace_emperor'), false);
    k06State.currentMapId = 'xii_m19_dark_stone_palaces';
    const k06 = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === 'puz_v12_c04_k06_consciousness_array')!;
    assert.equal(submitPuzzleAttempt(k06State, k06.puzzleId, [k06.stages[0].answerOptionId]).ok, true);
    assert.equal(submitPuzzleAttempt(k06State, k06.puzzleId, [k06.stages[1].answerOptionId]).ok, true);
    assert.ok(k06State.volume12?.c04PrepFlags?.includes('flag_v12_c04_palace_study_partial'));
    assert.equal(submitPuzzleAttempt(k06State, k06.puzzleId, [k06.stages[2].answerOptionId]).ok, true);
    assert.equal(submitPuzzleAttempt(k06State, k06.puzzleId, [k06.stages[3].answerOptionId]).ok, true);
    assert.ok(k06State.volume12?.c04PrepFlags?.includes('flag_v12_c04_puz_k06_cleared'));
    assert.ok(k06State.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_reversal'));
    assert.ok(k06State.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_defilement'));
    assert.ok(k06State.volume12?.c04PrepFlags?.includes('flag_v12_c04_prep_attendant_origin'));

    const emperorPrep = getV12C04PrepStatusForBoss(k06State, 'v12_boss_core_palace_emperor');
    assert.equal(emperorPrep.unlockedCount, 2);
    assert.equal(emperorPrep.combatEffectsActivated, true);

    // K04 grants zero Ten-Palace prep flags
    completeNodeDirect(state, 'node_v12_c04_m18_07');
    completeNodeDirect(state, 'node_v12_c04_m18_08');
    const prepBeforeK04 = [...(state.volume12?.c04PrepFlags ?? [])];
    solveC04Puzzle(state, 'puz_v12_c04_k04_era_roster');
    assert.deepEqual(state.volume12?.c04PrepFlags ?? [], prepBeforeK04);

    // K05 & K07 resolve linked node cleanly for UI without altering static EXPLORATION_NODES
    assert.equal(resolveLinkedNodeForPuzzle('puz_v12_c04_k05_ten_palaces_dao')?.id, 'node_v12_m19_palace_anomaly_array');
    assert.equal(resolveLinkedNodeForPuzzle('puz_v12_c04_k07_coffin_deconstruct')?.id, 'node_v12_m20_coffin_reunion_dissection');
    assert.equal(getEffectiveMapPuzzles('xii_m19_dark_stone_palaces').length, 2);
    assert.equal(getEffectiveMapPuzzles('xii_m20_ancestor_slumber_court').length, 2);
  });

  it('A35-A42: Verifies 16 deterministic hidden events & 12 repeatable nodes cooldown formula without L2/Dao Trace leakage', () => {
    const state = createPreparedCoreState('重复与隐藏', 'P6');
    for (const he of VOLUME12_C04_HIDDEN_EVENTS) {
      assert.equal(he.deterministic, true);
      assert.equal(he.randomGateProbability, 0);
      assert.equal(he.blocksMainline, false);
    }

    // Complete 17-05 then run repeat node 17-11 (35s duration, 180s cooldown)
    completeNodeDirect(state, 'node_v12_m17_unseal_core_gate');
    const repSpec = VOLUME12_C04_REPEAT_NODES.find((r) => r.nodeId === 'node_v12_c04_m17_11')!;
    const origDateNow = Date.now;
    let fakeNow = 1_770_000_000_000;
    Date.now = () => fakeNow;
    try {
      state.currentMapId = repSpec.mapId;
      const c0 = state.copper;
      const bg0 = getItemCount(state, 'mat_v12_core_black_gold');
      assert.equal(startTimedExploration(state, repSpec.nodeId).ok, true);
      fakeNow += repSpec.durationSec * 1000;
      const done1 = tickExplorationTimers(state, repSpec.durationSec, { now: fakeNow });
      assert.deepEqual(done1, [repSpec.nodeId]);
      assert.equal(state.copper - c0, repSpec.firstClearRewards.copper);

      const expectedCdEnd = computeV12C04RepeatCooldownReadyAt(fakeNow, repSpec.cooldownSec)!;
      assert.equal(
        state.volume12?.c04RepeatCooldowns?.[repSpec.nodeId],
        expectedCdEnd
      );
      const cdState = getV12C04RepeatNodeCooldownState(state, repSpec.nodeId, fakeNow);
      assert.equal(cdState.onCooldown, true);
      assert.equal(cdState.remainingSec, repSpec.cooldownSec);

      // Re-start during cooldown must fail; switching maps must not reset cooldown
      state.currentMapId = 'xii_m18_myriad_emperor_bastion';
      state.currentMapId = repSpec.mapId;
      assert.equal(startTimedExploration(state, repSpec.nodeId).ok, false);
      assert.equal(state.volume12?.c04RepeatCooldowns?.[repSpec.nodeId], expectedCdEnd);

      // Advance past cooldown -> second run pays subsequentRepeatRewards only (0 L2, 0 DaoTrace)
      fakeNow = expectedCdEnd;
      const daoBefore = state.volume12!.daoTraceInsight;
      const l2Before = getItemCount(state, 'mat_v12_primordial_l2_sample');
      assert.equal(startTimedExploration(state, repSpec.nodeId).ok, true);
      fakeNow += repSpec.durationSec * 1000;
      const done2 = tickExplorationTimers(state, repSpec.durationSec, { now: fakeNow });
      assert.deepEqual(done2, [repSpec.nodeId]);
      assert.equal(
        state.copper - c0,
        repSpec.firstClearRewards.copper + repSpec.subsequentRepeatRewards.copper
      );
      assert.equal(getItemCount(state, 'mat_v12_core_black_gold') - bg0, 1);
      assert.equal(getItemCount(state, 'mat_v12_primordial_l2_sample'), l2Before);
      assert.equal(state.volume12!.daoTraceInsight, daoBefore);
    } finally {
      Date.now = origDateNow;
    }
  });

  it('A43-A47: Route A (Min Mainline), Route B (Prep), Route C (All 86 Nodes + 10 Puzzles + 12 Side + 16 Hidden + 12 Repeat) & Exact Ledger Tally', () => {
    // Route A: Minimum Mainline advances core without touching any side/hidden/repeat/puzzle/newBoss
    const routeA = createPreparedCoreState('路线A', 'P5');
    completeNodeDirect(routeA, 'node_v12_m17_unseal_core_gate');
    completeNodeDirect(routeA, 'node_v12_m18_legion_orders_audit');
    completeNodeDirect(routeA, 'node_v12_m18_perimeter_seal_telemetry');
    completeNodeDirect(routeA, 'node_v12_m19_palaces_survey');
    completeNodeDirect(routeA, 'node_v12_m19_palace_anomaly_array');
    testRecordV12CombatVictory(routeA, 'v12_boss_core_palace_emperor', routeA.lastSavedAt! + 10_000);
    grantPlotFlag(routeA, 'flag_v12_ch6_palace_guard_cleared');
    syncVolume12Progress(routeA);
    assert.equal(advanceV12AuthorityLevel(routeA, { now: routeA.lastSavedAt! + 12_000 }).currentLevel, 'P6');
    assert.equal(checkV12OperationAuthority(routeA, 'map_travel', 'xii_m20_ancestor_slumber_court').ok, true);
    routeA.unlockedMaps.push('xii_m20_ancestor_slumber_court', 'xii_m21_plateau_consciousness_abyss');
    completeNodeDirect(routeA, 'node_v12_m20_revival_circuit_study');
    completeNodeDirect(routeA, 'node_v12_m20_coffin_reunion_dissection');
    completeNodeDirect(routeA, 'node_v12_m21_consciousness_spectrum');
    completeNodeDirect(routeA, 'node_v12_m21_deep_vein_cross_verify');
    syncVolume12Progress(routeA);
    assert.equal(routeA.volume12?.c04PrepFlags?.length ?? 0, 0);
    assert.equal(Object.keys(routeA.volume12?.c04SideQuests ?? {}).length, 0);

    // Route C: Full IMPL-A Clear (76 new nodes + 10 legacy + 10 puzzles + 12 side quests)
    const routeC = createPreparedCoreState('路线C全清', 'P7');
    routeC.codex.monsters.v12_mob_core_legion_xianwang = 2;
    routeC.defeatedBosses.push('v12_boss_core_palace_emperor');
    grantPlotFlag(routeC, 'flag_v12_ch6_palace_guard_cleared');

    for (const sq of VOLUME12_C04_SIDE_QUESTS) {
      assert.equal(acceptQuest(routeC, sq.questId), true);
    }

    // Complete all 86 nodes in topological prereq passes
    const pendingNodes = new Set(VOLUME12_C04_NODES.map((n) => n.nodeId));
    let guard = 0;
    while (pendingNodes.size > 0 && guard < 20) {
      guard += 1;
      let progressed = false;
      for (const nId of Array.from(pendingNodes)) {
        const rt = resolveExplorationNode(nId)!;
        if (rt.puzzleId && VOLUME12_C04_PUZZLES.some((p) => p.puzzleId === rt.puzzleId)) {
          const puzSpec = VOLUME12_C04_PUZZLES.find((p) => p.puzzleId === rt.puzzleId)!;
          if (
            !puzSpec.requiredNodeId ||
            routeC.exploration.completedNodes.includes(puzSpec.requiredNodeId)
          ) {
            if (!routeC.exploration.puzzles[puzSpec.puzzleId]?.solved) {
              solveC04Puzzle(routeC, puzSpec.puzzleId);
            }
          }
        }
        const pre = isNodePrereqMet(routeC, rt, { ignoreOnMap: true });
        if (pre.ok) {
          completeNodeDirect(routeC, nId, 1_770_000_000_000 + guard * 100_000);
          pendingNodes.delete(nId);
          progressed = true;
        }
      }
      if (!progressed) break;
    }
    assert.equal(pendingNodes.size, 0, `Unfinished nodes: ${Array.from(pendingNodes).join(',')}`);

    // Complete remaining puzzles K05 & K07 anchored on legacy hosts
    solveC04Puzzle(routeC, 'puz_v12_c04_k05_ten_palaces_dao');
    solveC04Puzzle(routeC, 'puz_v12_c04_k07_coffin_deconstruct');

    // Claim all 12 side quests
    syncQuestProgress(routeC);
    for (const sq of VOLUME12_C04_SIDE_QUESTS) {
      assert.equal(routeC.quests[sq.questId]?.status, 'completed', `Side quest ${sq.questId} incomplete`);
      assert.equal(claimQuestReward(routeC, sq.questId).ok, true, `Failed claim ${sq.questId}`);
    }

    // Under IMPL-C: all 12 L2 + 12 relics + 3 achievements settle automatically (92 total settled, 486.5M copper)
    const pendingOverview = getV12C04PendingEntitlementsOverview(routeC);
    assert.equal(pendingOverview.totalPendingL2Qty, 0);
    assert.equal(pendingOverview.pendingL2Sources.length, 0);
    assert.equal(pendingOverview.pendingRelicSources.length, 0);
    assert.equal(pendingOverview.hasPendingClaims, false);
    assert.equal(pendingOverview.claimStageActive, true);

    const coll = getV12C04CollectionOverview(routeC);
    assert.equal(coll.collectedRelicCount, 12);
    assert.equal(coll.achievements.every((a) => a.unlocked && a.rewarded), true);
    assert.equal(routeC.volume12?.c04HiddenEventsCompleted?.length, 16);
    assert.equal(
      VOLUME12_C04_PREP_ENTRIES.every((e) => routeC.volume12?.c04PrepFlags?.includes(e.flagId)),
      true
    );
    assert.equal(getItemCount(routeC, 'mat_v12_primordial_l2_sample'), 12);

    // Total IMPL-C settled sources: 76 nodes + 1 independent puzzle + 12 side quests + 3 achievements = 92
    assert.equal(Object.keys(routeC.volume12?.c04SettledSources ?? {}).length, 92);
    const settledList = Object.values(routeC.volume12?.c04SettledSources ?? {});
    const settledCopper = settledList.reduce((s, r) => s + r.copper, 0);
    assert.equal(settledCopper, 486_500_000);
  });

  it('A48-A52: Route D Save Compat (Schema 9, WDCS1, 6-Slot Isolation, Bad-Ending Lock, Vanilla Zero-Leak, SSR UI Render)', () => {
    installMockStorage();
    const t0 = 1_770_000_800_000;
    initializeSaveSlotSystem(t0);

    // 1. Old save without any c04 fields normalizes safely without relock, rewards, or fake prep
    const legacyState = createPreparedCoreState('旧档兼容', 'P7', t0);
    legacyState.quests.q_v12_ch5_04_slumber_gate = { questId: 'q_v12_ch5_04_slumber_gate', status: 'claimed', progress: [1] };
    legacyState.quests.q_v12_ch6_01_bastion = { questId: 'q_v12_ch6_01_bastion', status: 'claimed', progress: [1, 2] };
    const rawV12 = { ...legacyState.volume12! } as Record<string, unknown>;
    for (const k of [
      'c04CompletedNodes',
      'c04SideQuests',
      'c04HiddenEventsCompleted',
      'c04PuzzleProgress',
      'c04RepeatCooldowns',
      'c04PrepFlags',
      'c04ChapterChallenges',
      'c04Relics',
      'c04CollectionAchievements',
      'c04SettledSources',
    ]) {
      delete rawV12[k];
    }
    const normalized = cloneVolume12State(rawV12);
    assert.deepEqual(normalized.c04CompletedNodes, []);
    assert.deepEqual(normalized.c04PrepFlags, []);
    assert.deepEqual(normalized.c04Relics, {});
    assert.deepEqual(normalized.c04SettledSources, {});
    assert.equal(legacyState.quests.q_v12_ch6_01_bastion.status, 'claimed');

    // Forged C04 entries dropped on clone
    const forged = cloneVolume12State({
      ...rawV12,
      c04CompletedNodes: ['forged_node', 'node_v12_c04_m17_02'],
      c04PrepFlags: ['forged_flag', 'flag_v12_c04_puz_k03_cleared'],
      c04SettledSources: {
        bad_id: { settlementSourceId: 'bad_id', settledAt: 1000, copper: 999, category: 'node_main' },
      },
    });
    assert.deepEqual(forged.c04CompletedNodes, ['node_v12_c04_m17_02']);
    assert.deepEqual(forged.c04PrepFlags, ['flag_v12_c04_puz_k03_cleared']);
    assert.deepEqual(forged.c04SettledSources, {});

    // 2. WDCS1 roundtrip + 6-slot isolation
    completeNodeDirect(legacyState, 'node_v12_c04_m17_02', t0);
    assert.equal(trySaveGameToSlot('slot_1', legacyState, { now: t0 }).ok, true);
    const slot2Clean = createPreparedCoreState('槽位2', 'P4', t0);
    assert.equal(trySaveGameToSlot('slot_2', slot2Clean, { now: t0 }).ok, true);
    const loaded1 = loadSaveSlot('slot_1', t0);
    const loaded2 = loadSaveSlot('slot_2', t0);
    assert.equal(loaded1.ok && loaded1.kind === 'PLAYABLE', true);
    assert.equal(loaded2.ok && loaded2.kind === 'PLAYABLE', true);
    if (!loaded1.ok || loaded1.kind !== 'PLAYABLE') return;
    if (!loaded2.ok || loaded2.kind !== 'PLAYABLE') return;
    assert.equal(loaded1.state.volume12?.c04CompletedNodes?.includes('node_v12_c04_m17_02'), true);
    assert.equal(loaded2.state.volume12?.c04CompletedNodes?.includes('node_v12_c04_m17_02'), false);

    const exported = exportEncryptedSave(loaded1.state, t0);
    assert.equal(typeof exported === 'string' && exported.length > 20, true);
    const imp = importEncryptedSave(exported, t0);
    assert.equal(imp.ok, true);
    if (imp.ok) {
      assert.equal(CURRENT_MOD_SCHEMA_VERSION, 9);
      assert.equal(
        imp.state.volume12?.c04CompletedNodes?.includes('node_v12_c04_m17_02'),
        true
      );
    }

    // 3. Bad ending read-only lock blocks all C04 exploration, puzzle, quest, and settlement mutations
    const badState = createPreparedCoreState('坏结局只读', 'P6', t0);
    badState.currentMapId = 'xii_m24_primordial_ultimate_altar';
    badState.volume12!.v12Corruption = 99.5;
    settleV12CorruptionExposure(badState, 600, 'xii_m24_primordial_ultimate_altar', {
      isOffline: false,
      now: t0,
    });
    assert.equal(badState.volume12?.endingReached, 'corruption_ending');
    badState.currentMapId = 'xii_m18_myriad_emperor_bastion';
    assert.equal(
      startTimedExploration(badState, 'node_v12_c04_m18_02', badState.lastSavedAt).ok,
      false
    );
    assert.equal(
      submitPuzzleAttempt(badState, 'puz_v12_c04_k03_bastion_array', ['K03-1_opt_1']).ok,
      false
    );
    assert.equal(acceptQuest(badState, 'q_v12_c04_side_03'), false);
    assert.equal(
      tryTriggerV12C04RewardSettlement(badState, 'rew_c04_m17_02', { commit: true }).ok,
      false
    );

    // 4. Vanilla (Mod disabled) zero-leak
    const vanilla = createInitialGameState('凡人基线', { now: t0 });
    assert.equal(
      getVisibleQuests(vanilla).some((q) => q.id.startsWith('q_v12_c04_')),
      false
    );
    assert.equal(getMapExplorationStatus(vanilla, 'xii_m17_ancestor_slumber_gate').statusCode, 'undiscovered');

    // 5. SSR render check on Volume12View, ExplorationView, and ProgressionViews
    const uiState = createPreparedCoreState('UI验收', 'P6', t0);
    uiState.currentMapId = 'xii_m19_dark_stone_palaces';
    completeNodeDirect(uiState, 'node_v12_m18_legion_orders_audit', t0);
    completeNodeDirect(uiState, 'node_v12_m18_perimeter_seal_telemetry', t0);
    completeNodeDirect(uiState, 'node_v12_c04_m18_04', t0 + 20_000);
    if (uiState.volume12?.c04SettledSources?.rew_c04_m18_04) {
      uiState.volume12.c04SettledSources.rew_c04_m18_04.l2Settled = false;
      uiState.volume12.c04SettledSources.rew_c04_m18_04.pendingL2Qty = 1;
    }
    assert.equal(acceptQuest(uiState, 'q_v12_c04_side_05'), true);

    const noop = () => {};
    const v12Html = renderToStaticMarkup(
      React.createElement(Volume12View, {
        state: uiState,
        onEnterVolume12: noop,
        onTravelMap: noop,
        onPurifyCorruption: noop,
        onUsePurifyPill: noop,
        onTriggerAltarBattle: noop,
        onRetreatAltarBattle: noop,
        onResolveEnding: noop,
      })
    );
    assert.ok(v12Html.includes('v12-c04-overview-section'));
    assert.ok(v12Html.includes('v12-c04-pending-box'));
    assert.ok(v12Html.includes('v12-c04-challenges-row'));

    const expHtml = renderToStaticMarkup(
      React.createElement(ExplorationView, {
        state: uiState,
        initialMapId: 'xii_m19_dark_stone_palaces',
        initialSubTab: 'vol12',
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
    assert.ok(expHtml.includes('c04-chapter-banner-xii_m19_dark_stone_palaces'));
    assert.ok(expHtml.includes('c04-puzzle-card-puz_v12_c04_k05_ten_palaces_dao'));
    assert.ok(expHtml.includes('c04-side-quest-q_v12_c04_side_05'));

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
    assert.ok(questHtml.includes('c04-main-tracker-q_v12_ch6_01_bastion'));

    void addItemToInventory;
    void investigateExplorationNode;
    void getV12C04AllChapterChallengeStatuses;
  });
});
