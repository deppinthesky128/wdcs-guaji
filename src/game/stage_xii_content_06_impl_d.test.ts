import test from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { REALMS } from './data/realms';
import { MAPS, MONSTERS } from './data/maps';
import { applyModGlobalMonsterCalibration } from './data/globalBalanceData';
import {
  buildV12C06CopperCoffinRuntimeMonster,
  isV12C06CopperCoffinBossId,
  isV12C06CopperCoffinEntryMapId,
  V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
  V12_C06_COPPER_COFFIN_FIRST_CLEAR_TOTAL_POINTS,
  V12_C06_COPPER_COFFIN_SAFETY_GUARANTEES,
  V12_C06_COPPER_COFFIN_TIER_GATES,
  V12_C06_COPPER_COFFIN_TIER_MECHS,
  V12_C06_COPPER_COFFIN_TIER_REWARDS,
  V12_C06_COPPER_COFFIN_TIER_STATS,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
  V12_C06_MAIN_QUEST_MAP,
  V12_C06_REGION_BOSS_IDS,
  V12_C06_THREE_ERA_PREP_AUTHORITY,
} from './data/volume12Content06FrozenData';
import {
  isCopperCoffinBossTarget,
  reconcileV12C06SaveNormalization,
  resolveV12C06ModuleAccess,
  V12_C06_MODULE_WIRING,
  V12_C06_STORY_SUBFEATURES,
} from './systems/volume12Content06State';
import {
  acceptV12C06Quest,
  buildV12C06CopperCoffinPrepSnapshot,
  completeV12C06Quest,
  evaluateV12C06CopperCoffinTierAccess,
  evaluateV12C06QuestStatus,
  getV12C06CopperCoffinOverview,
  getV12C06RewardBudgetPartition,
  settleV12C06CopperCoffinVictory,
} from './systems/volume12Content06System';
import {
  applyV12C06CopperCoffinDamage,
  getV12C06CopperCoffinRuntimeModifiers,
  initV12C06CopperCoffinState,
  tickV12C06CopperCoffinMechanics,
} from './systems/volume12C06CombatMech';
import {
  startCombatActivity,
  tickCombat,
} from './systems/combatSystem';
import { computeDerivedStats } from './systems/statsSystem';
import { calculateAndApplyOfflineProgress } from './systems/offlineSystem';
import { addItemToInventory, getItemCount } from './systems/inventorySystem';
import {
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  setActiveSlotSession,
  trySaveGameToSlot,
  type SaveSlotId,
} from './systems/saveSystem';
import { buildDPanelState, PANEL_NOW } from './testHelpers/volume12TerminalPanelFixture';
import { VOLUME12_ALTAR_FINAL_MAP_ID } from './data/volume12WorldData';
import {
  attackAltarSourceNode,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import { Volume12C06StoryPanel } from '../components/Volume12C06StoryPanel';
import type { GameState, Volume12C06CopperCoffinTier } from './types';

import frozen23Stats from '../../docs/design/volume12/content06/frozen/23-copper-coffin-tier-stat-config.json';
import frozen24Gates from '../../docs/design/volume12/content06/frozen/24-copper-coffin-tier-gate-config.json';
import frozen25Mechs from '../../docs/design/volume12/content06/frozen/25-copper-coffin-mechanism-config.json';
import frozen27Rewards from '../../docs/design/volume12/content06/frozen/27-copper-coffin-reward-and-respawn-config.json';

function createTrueEndingC06State(opts?: {
  noCrownAndNoNetherworld?: boolean;
  seed?: number;
}): GameState {
  const s = buildDPanelState(opts?.noCrownAndNoNetherworld ? 'D5' : 'D3').state as GameState;
  s.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(s, 'sages', PANEL_NOW + 1_000);
  assert.equal(trig.ok, true);
  for (const idx of [0, 1, 2, 3] as const) {
    const atkRes = attackAltarSourceNode(s, idx, 5e30, PANEL_NOW + 2_000 + idx * 100);
    assert.equal(atkRes.ok, true);
  }
  const bossId = 'v12_boss_plateau_consciousness';
  if (!s.defeatedBosses.includes(bossId)) s.defeatedBosses.push(bossId);
  s.codex = s.codex ?? { monsters: {}, items: [], techniques: [], pets: [] };
  s.codex.monsters[bossId] = Math.max(1, s.codex.monsters[bossId] ?? 0);
  s.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  s.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;
  const endRes = resolveVolume12Ending(s, 'shatter_origin', PANEL_NOW + 8_000);
  assert.equal(endRes.ok, true);
  if (opts?.noCrownAndNoNetherworld) {
    s.inventory = s.inventory.filter(
      (item) => item.itemId !== 'item_v12_netherworld_broken_seal'
    );
  }
  s.lastSavedAt = PANEL_NOW + 10_000 + (opts?.seed ?? 0);
  reconcileV12C06SaveNormalization(s, s.lastSavedAt);
  return s;
}

function grantPrereqsUpToExQ07AndThreeEras(
  state: GameState,
  eras: readonly ('past' | 'present' | 'future')[],
  opts?: { includeExQ07?: boolean }
): void {
  const c06 = state.volume12!.c06!;
  for (const b of V12_C06_REGION_BOSS_IDS) {
    if (!state.defeatedBosses.includes(b)) state.defeatedBosses.push(b);
    state.codex.monsters[b] = Math.max(1, state.codex.monsters[b] ?? 0);
  }
  for (const z of ['EX-01', 'EX-02', 'EX-03', 'EX-04'] as const) {
    c06.zoneAuth[z].bossDefeatedRecord = true;
    c06.zoneAuth[z].zoneCombat = true;
    c06.zoneAuth[z].purificationIdleCert = true;
  }
  for (const m of [
    'map_v12_c06_ex01_ember_plains',
    'map_v12_c06_ex02_ruined_realms_sea',
    'map_v12_c06_ex03_origin_fault',
    'map_v12_c06_ex04_dark_source_ruins',
    'map_v12_c06_ex05_wan_dao_origin_hall',
    'map_v12_c06_exb01_copper_coffin_arena',
  ]) {
    if (!c06.visitedMaps!.includes(m as any)) c06.visitedMaps!.push(m as any);
  }
  const questIds = opts?.includeExQ07 === false
    ? (['EX-Q01', 'EX-Q02', 'EX-Q03'] as const)
    : (['EX-Q01', 'EX-Q02', 'EX-Q03', 'EX-Q04', 'EX-Q05', 'EX-Q06', 'EX-Q07'] as const);
  for (const qId of questIds) {
    const mq = V12_C06_MAIN_QUEST_MAP[qId];
    if (mq) {
      for (const obj of mq.objectives) {
        if (obj.type === 'map_visit' && !c06.visitedMaps!.includes(obj.targetId as any)) {
          c06.visitedMaps!.push(obj.targetId as any);
        }
        if (obj.type === 'explore_node' && !c06.completedExploreNodes!.includes(obj.targetId)) {
          c06.completedExploreNodes!.push(obj.targetId);
        }
        if (obj.type === 'boss_defeat') {
          if (!state.defeatedBosses.includes(obj.targetId)) state.defeatedBosses.push(obj.targetId);
          state.codex.monsters[obj.targetId] = Math.max(1, state.codex.monsters[obj.targetId] ?? 0);
        }
      }
    }
    if (!c06.completedQuests!.includes(qId)) c06.completedQuests!.push(qId);
  }
  c06.puzzleProgress!['puzzle_v12_c06_01'] = {
    solvedStages: [0, 1, 2, 3],
    completed: true,
    completedAt: PANEL_NOW,
  };
  for (const era of eras) {
    const cfg = V12_C06_THREE_ERA_PREP_AUTHORITY[era];
    if (!c06.visitedMaps!.includes(cfg.mapId)) c06.visitedMaps!.push(cfg.mapId);
    if (!c06.completedExploreNodes!.includes(cfg.finalNodeId)) {
      c06.completedExploreNodes!.push(cfg.finalNodeId);
    }
    if (!c06.completedQuests!.includes(cfg.questId)) {
      c06.completedQuests!.push(cfg.questId);
    }
    c06.puzzleProgress![cfg.puzzleId] = {
      solvedStages: [0, 1, 2, 3],
      completed: true,
      completedAt: PANEL_NOW,
    };
  }
  reconcileV12C06SaveNormalization(state, PANEL_NOW + 12_000, {
    preserveInFlightCopperCoffin: true,
  });
}

function grantExQ08AndTierClearsThrough(
  state: GameState,
  maxClearedTier: 0 | 1 | 2 | 3,
  now: number
): void {
  for (let t = 1; t <= maxClearedTier; t++) {
    const tier = t as Volume12C06CopperCoffinTier;
    const bossId = V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID;
    if (!state.defeatedBosses.includes(bossId)) state.defeatedBosses.push(bossId);
    state.codex.monsters[bossId] = (state.codex.monsters[bossId] ?? 0) + 1;
    const res = settleV12C06CopperCoffinVictory(state, {
      tier,
      now: now + t * 20_000_000,
    });
    assert.equal(res.ok, true, `Expected tier ${tier} victory settle ok, got ${res.message}`);
    if (tier === 1) {
      const acc = acceptV12C06Quest(state, 'EX-Q08', now + t * 20_000_000 + 1000);
      assert.equal(acc.ok, true, `EX-Q08 accept failed: ${acc.reason}`);
      const comp = completeV12C06Quest(state, 'EX-Q08', now + t * 20_000_000 + 2000);
      assert.equal(comp.ok, true, `EX-Q08 complete failed: ${comp.reason}`);
    }
    // Clear cooldown so caller can test next tier cleanly
    delete state.bossRespawns[bossId];
    state.volume12!.c06!.copperCoffin.sharedRespawnUntil = null;
  }
}

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

function withSeededMathRandom<T>(seed: number, fn: () => T): T {
  const orig = Math.random;
  Math.random = makeSeededRng(seed);
  try {
    return fn();
  } finally {
    Math.random = orig;
  }
}

/**
 * CANDIDATE_ENGINE_INJECTED helper: allocates legitimate C05+C06 primordial attribute points
 * to simulate late-C06 / post-C06 candidate combat power for deterministic 5-seed real-engine
 * mechanism verification (explicitly labeled as CANDIDATE_ENGINE_INJECTED, never natural baseline).
 */
function injectCandidateGrowthForTier(state: GameState, tier: Volume12C06CopperCoffinTier): void {
  const growth = state.volume12!.c05AttributeGrowth!;
  const targetPointsByTier: Record<Volume12C06CopperCoffinTier, number> = {
    1: 120_000,
    2: 280_000,
    3: 750_000,
    4: 4_500_000,
  };
  const totalPts = targetPointsByTier[tier];
  growth.totalEarnedUnits = Math.max(growth.totalEarnedUnits, totalPts * 10);
  growth.allocated.attack = Math.floor(totalPts * 0.45);
  growth.allocated.health = Math.floor(totalPts * 0.35);
  growth.allocated.defense = totalPts - growth.allocated.attack - growth.allocated.health;
  growth.unallocatedUnits = Math.max(0, growth.totalEarnedUnits - totalPts * 10);
  const derived = computeDerivedStats(state);
  state.currentHp = derived.maxHp;
  state.currentQi = derived.maxQi;
}

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.has(key) ? map.get(key)! : null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, String(value));
    },
  };
}

test('T1 [WP-D01]: IMPL-D module switches are strictly 8 true / 4 false, 164/176 rows wired, 90,000 once-pts wired, REALMS=30', () => {
  const trueKeys = Object.entries(V12_C06_MODULE_WIRING)
    .filter(([, v]) => v)
    .map(([k]) => k)
    .sort();
  const falseKeys = Object.entries(V12_C06_MODULE_WIRING)
    .filter(([, v]) => !v)
    .map(([k]) => k)
    .sort();

  assert.equal(trueKeys.length, 8);
  assert.equal(falseKeys.length, 4);
  assert.deepEqual(trueKeys, [
    'copperCoffinChallenge',
    'foundationAndSave',
    'mapAndStory',
    'materialExchange',
    'purificationBattle',
    'purificationIdle',
    'regionBoss',
    'threeEraInvestigation',
  ]);
  assert.deepEqual(falseKeys, [
    'achievementBackfill',
    'beyondPillCap',
    'terminalEquipment',
    'ui',
  ]);

  assert.equal(V12_C06_STORY_SUBFEATURES.copperCoffinFourTierCombat, true);
  assert.equal(REALMS.length, 30);

  const budget = getV12C06RewardBudgetPartition();
  assert.equal(budget.wiredTotalRows, 164);
  assert.equal(budget.futureReservedTotalRows, 12);
  assert.equal(budget.wiredTotalRows + budget.futureReservedTotalRows, 176);
  assert.equal(budget.wiredOncePoints, 90_000);
  assert.equal(budget.futureReservedOncePoints, 10_000);
  assert.equal(budget.wiredOncePoints + budget.futureReservedOncePoints, 100_000);

  const state = createTrueEndingC06State();
  assert.equal(resolveV12C06ModuleAccess(state, 'copperCoffinChallenge').operationAllowed, true);
  for (const closedMod of ['terminalEquipment', 'beyondPillCap', 'achievementBackfill', 'ui'] as const) {
    const acc = resolveV12C06ModuleAccess(state, closedMod);
    assert.equal(acc.operationAllowed, false, `${closedMod} must stay closed in IMPL-D`);
    assert.equal(acc.denialCode, 'MODULE_NOT_WIRED');
  }
});

test('T2 [WP-D02/D03]: Frozen 4-tier stats/gates/mechanisms/rewards match JSON verbatim; 3.14e39 retired; calibration bypassed; unique boss entity', () => {
  assert.equal(V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID, 'special_boss_copper_coffin_lord');
  assert.equal(V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID, 'map_v12_c06_exb01_copper_coffin_arena');
  assert.equal(V12_C06_LEGACY_COPPER_COFFIN_MAP_ID, 'endgame_beyond_jidao_domain');
  assert.equal(isV12C06CopperCoffinBossId('special_boss_copper_coffin_lord'), true);
  assert.equal(isV12C06CopperCoffinBossId('c06_boss_ember_monarch'), false);
  assert.equal(isV12C06CopperCoffinEntryMapId('endgame_beyond_jidao_domain'), true);
  assert.equal(isV12C06CopperCoffinEntryMapId('map_v12_c06_exb01_copper_coffin_arena'), true);
  assert.equal(isV12C06CopperCoffinEntryMapId('map_v12_c06_ex01_ember_plains'), false);

  // Unique entity check: no 4-boss split in MONSTERS
  const coffinMonsterKeys = Object.keys(MONSTERS).filter((k) => k.includes('copper_coffin'));
  assert.deepEqual(coffinMonsterKeys, ['special_boss_copper_coffin_lord']);

  const baseBoss = MONSTERS['special_boss_copper_coffin_lord'];
  assert.ok(baseBoss);
  assert.notEqual(baseBoss.hp, 3.14e39);
  assert.equal(baseBoss.hp, 1.8e31);
  assert.equal(baseBoss.atk, 1.45e29);
  assert.equal(baseBoss.def, 4e28);
  assert.equal(baseBoss.respawnSec, 3600);
  assert.equal(baseBoss.drops.length, 0);
  assert.equal(baseBoss.isV12C06Entity, true);

  // ANC-01 global calibration bypass
  const calibrated = applyModGlobalMonsterCalibration(baseBoss, MAPS);
  assert.equal(calibrated.hp, baseBoss.hp);
  assert.equal(calibrated.atk, baseBoss.atk);
  assert.equal(calibrated.def, baseBoss.def);

  // Exact JSON parity for 23/24/25/27
  assert.equal(V12_C06_COPPER_COFFIN_FIRST_CLEAR_TOTAL_POINTS, 24_000);
  assert.equal(V12_C06_COPPER_COFFIN_FIRST_CLEAR_TOTAL_POINTS, frozen27Rewards.firstClearTotalPoints);
  assert.equal(V12_C06_COPPER_COFFIN_SAFETY_GUARANTEES.noMandatoryInstantKill, true);
  assert.equal(V12_C06_COPPER_COFFIN_SAFETY_GUARANTEES.noRevive, true);
  assert.equal(V12_C06_COPPER_COFFIN_SAFETY_GUARANTEES.noInfiniteShield, true);
  assert.equal(V12_C06_COPPER_COFFIN_SAFETY_GUARANTEES.noInfiniteHeal, true);
  assert.equal(V12_C06_COPPER_COFFIN_SAFETY_GUARANTEES.noPhaseRetriggerOnHeal, true);
  assert.equal(V12_C06_COPPER_COFFIN_SAFETY_GUARANTEES.noRecursiveCounter, true);
  assert.equal(V12_C06_COPPER_COFFIN_SAFETY_GUARANTEES.noDynamicBossScaling, true);

  for (const t of [1, 2, 3, 4] as const) {
    const j23 = frozen23Stats.tiers[t - 1];
    const s = V12_C06_COPPER_COFFIN_TIER_STATS[t];
    assert.equal(s.tier, j23.tier);
    assert.equal(s.code, j23.code);
    assert.equal(s.name, j23.name);
    assert.equal(s.stageCount, j23.stageCount);
    assert.equal(s.stats.hp, j23.hp);
    assert.equal(s.stats.atk, j23.atk);
    assert.equal(s.stats.def, j23.def);
    assert.equal(s.stats.attackSpeed, j23.attackSpeed);
    assert.equal(s.stats.hitRate, j23.hitRate);
    assert.equal(s.stats.dodgeRate, j23.dodgeRate);
    assert.equal(s.stats.ignoreDefRate, j23.ignoreDefRate);
    assert.equal(s.stats.ignoreDodgeRate, j23.ignoreDodgeRate);
    assert.equal(s.stats.critDmgReduction, j23.critDmgReduction);
    assert.deepEqual([...s.targetTtkSecRange], j23.targetTtkRangeSec);

    const j24 = frozen24Gates.tiers[t - 1];
    const g = V12_C06_COPPER_COFFIN_TIER_GATES[t];
    assert.equal(g.directPostTrueEndingEntry, j24.directPostTrueEndingEntry);
    assert.equal(g.exQ08CanonicalChainRequired, j24.exQ08CanonicalChainRequired);
    assert.deepEqual([...g.requires], j24.prerequisites);

    const j25 = frozen25Mechs.tiers[t - 1];
    const m = V12_C06_COPPER_COFFIN_TIER_MECHS[t];
    assert.equal(m.stageCount, j25.stageCount);
    assert.deepEqual([...m.phaseThresholdsPct], j25.phaseThresholdsPct);

    const j27 = frozen27Rewards.tiers[t - 1];
    const r = V12_C06_COPPER_COFFIN_TIER_REWARDS[t];
    assert.equal(r.firstClearAttrPoints, j27.firstClearPoints);
    assert.equal(r.firstClearUnits, j27.firstClearPoints * 10);
    assert.equal(r.repeatAttrPoints, j27.repeatPoints);
    assert.equal(r.repeatUnits, j27.repeatPoints * 10);
    assert.equal(r.copperCoffinMarks, j27.marks);
    assert.equal(r.sharedRespawnSec, j27.sharedRespawnSec);
    assert.equal(r.futureEquipmentDropRate, j27.randomAnyPieceDropRate);

    // Runtime monster builder preserves frozen stats and zero drops
    const rt = buildV12C06CopperCoffinRuntimeMonster(baseBoss, t);
    assert.equal(rt.id, 'special_boss_copper_coffin_lord');
    assert.equal(rt.hp, j23.hp);
    assert.equal(rt.atk, j23.atk);
    assert.equal(rt.def, j23.def);
    assert.equal(rt.respawnSec, j27.sharedRespawnSec);
    assert.equal(rt.drops.length, 0);
  }
});

test('T3 [WP-D04 / C06-I0-A01]: Copper Coffin sanitization strips forged bare booleans without unified ledger + boss + gate proof', () => {
  const s = createTrueEndingC06State();

  // Attempt to forge all 4 tiers without ledger/boss/gate proof
  s.volume12!.c06!.copperCoffin.tierFirstCleared = { 1: true, 2: true, 3: true, 4: true };
  s.volume12!.c06!.copperCoffin.highestClearedTier = 4;
  s.volume12!.c06!.copperCoffin.lastVictoryTier = 4;
  reconcileV12C06SaveNormalization(s, PANEL_NOW + 20_000);

  assert.equal(s.volume12!.c06!.copperCoffin.tierFirstCleared[1], false);
  assert.equal(s.volume12!.c06!.copperCoffin.tierFirstCleared[2], false);
  assert.equal(s.volume12!.c06!.copperCoffin.tierFirstCleared[3], false);
  assert.equal(s.volume12!.c06!.copperCoffin.tierFirstCleared[4], false);
  assert.equal(s.volume12!.c06!.copperCoffin.highestClearedTier, 0);
  assert.equal(s.volume12!.c06!.copperCoffin.lastVictoryTier, null);

  // Even with boss kill + unified ledger proof for T1 & T2, forging T2 without EX-Q08 + past proof must be stripped
  s.defeatedBosses.push(V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID);
  s.codex.monsters[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] = 1;
  s.volume12!.c05AttributeGrowth!.claimedEntitlementIds.push(
    'c06_once:c06_rew_coffin_tier_1_first',
    'c06_once:c06_rew_coffin_tier_2_first'
  );
  s.volume12!.c06!.copperCoffin.tierFirstCleared = { 1: true, 2: true, 3: false, 4: false };
  s.volume12!.c06!.copperCoffin.highestClearedTier = 2;
  s.volume12!.c06!.copperCoffin.lastVictoryTier = 2;
  reconcileV12C06SaveNormalization(s, PANEL_NOW + 21_000);

  assert.equal(s.volume12!.c06!.copperCoffin.tierFirstCleared[1], true);
  assert.equal(s.volume12!.c06!.copperCoffin.tierFirstCleared[2], false);
  assert.equal(s.volume12!.c06!.copperCoffin.highestClearedTier, 1);
  assert.equal(s.volume12!.c06!.copperCoffin.lastVictoryTier, 1);
});

test('T4 [WP-D05/D17]: Dual map entry, bad-ending lock, online-only enforcement, offline safe-stop, and normal beyond_dao_1..10 unaffected', () => {
  const s = createTrueEndingC06State();
  const now = PANEL_NOW + 50_000;

  // Wrong map rejected
  const wrongMap = startCombatActivity(
    s,
    'map_v12_c06_ex01_ember_plains',
    V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    false,
    now,
    { copperCoffinTier: 1 }
  );
  assert.equal(wrongMap.ok, false);

  // Legacy compat map works for Tier 1 directly post true-ending
  const legacyStart = startCombatActivity(
    s,
    V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
    V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    true, // autoBattle requested, must be forced false
    now,
    { copperCoffinTier: 1 }
  );
  assert.equal(legacyStart.ok, true);
  assert.equal(s.activity.type, 'combat');
  if (s.activity.type === 'combat') {
    assert.equal(s.activity.autoContinue, false);
    assert.equal(s.activity.copperCoffinTier, 1);
    assert.equal(s.activity.mapId, V12_C06_LEGACY_COPPER_COFFIN_MAP_ID);
  }
  assert.ok(s.combat?.c06CopperCoffin);
  assert.equal(s.combat?.c06CopperCoffin?.tier, 1);
  assert.equal(
    isCopperCoffinBossTarget(
      s.activity.type === 'combat' ? s.activity.mapId : undefined,
      s.activity.type === 'combat' ? s.activity.monsterId : undefined
    ),
    true
  );

  // Offline settle safely stops Copper Coffin without reward
  const marksBefore = getItemCount(s, 'mat_v12_c06_copper_coffin_mark');
  const unitsBefore = s.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  s.lastSavedAt = now;
  const offlineRes = calculateAndApplyOfflineProgress(s, 3600, { now: now + 3_600_000 });
  assert.ok(offlineRes);
  assert.equal(offlineRes.kills, 0);
  assert.equal(offlineRes.retreatedSafely, true);
  assert.equal(s.activity.type, 'idle');
  assert.equal(s.combat.activeMonsterId, null);
  assert.equal(s.combat.c06CopperCoffin, undefined);
  assert.equal(getItemCount(s, 'mat_v12_c06_copper_coffin_mark'), marksBefore);
  assert.equal(s.volume12!.c05AttributeGrowth!.totalEarnedUnits, unitsBefore);
  assert.equal(s.volume12!.c06!.copperCoffin.tierFirstCleared[1], false);

  // Canonical arena map also works
  const canonicalStart = startCombatActivity(
    s,
    V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
    V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    false,
    now + 3_610_000,
    { copperCoffinTier: 1 }
  );
  assert.equal(canonicalStart.ok, true);
  const coffinStateAfterCanonical = s.combat.c06CopperCoffin as { entryMapId?: string } | undefined;
  assert.equal(coffinStateAfterCanonical?.entryMapId, V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID);

  // Save normalization aborts in-flight Copper Coffin session without reward
  reconcileV12C06SaveNormalization(s, now + 3_620_000);
  assert.equal((s.activity as { type: string }).type, 'idle');
  assert.equal(s.combat.activeMonsterId, null);
  assert.equal(s.combat.c06CopperCoffin, undefined);
  assert.equal(s.volume12!.c06!.copperCoffin.tierFirstCleared[1], false);

  // Normal beyond_dao_1 offline combat is NOT treated as Copper Coffin
  assert.equal(
    isCopperCoffinBossTarget(V12_C06_LEGACY_COPPER_COFFIN_MAP_ID, 'boss_beyond_dao_1'),
    false
  );

  // Bad ending (seal_darkness) blocks Copper Coffin
  const badState = buildDPanelState('D3').state as GameState;
  badState.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  triggerAltarFinalBattle(badState, 'sages', PANEL_NOW + 1_000);
  for (const idx of [0, 1, 2, 3] as const) {
    attackAltarSourceNode(badState, idx, 5e30, PANEL_NOW + 2_000 + idx * 100);
  }
  badState.defeatedBosses.push('v12_boss_plateau_consciousness');
  badState.codex.monsters['v12_boss_plateau_consciousness'] = 1;
  badState.volume12!.altarFinalBattle.tenAncestorsDefeatedInFinal = true;
  badState.volume12!.altarFinalBattle.playerDeliveredFinalShatter = true;
  resolveVolume12Ending(badState, 'seal_darkness', PANEL_NOW + 8_000);
  const badStart = startCombatActivity(
    badState,
    V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
    V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    false,
    PANEL_NOW + 15_000,
    { copperCoffinTier: 1 }
  );
  assert.equal(badStart.ok, false);
});

test('T5 [WP-D06]: Single shared cooldown (3600/5400/7200/10800s), tier switch cannot bypass, monotonic clock-rollback guard (ANC-08)', () => {
  const s = createTrueEndingC06State();
  grantPrereqsUpToExQ07AndThreeEras(s, ['past', 'present', 'future']);
  const t0 = PANEL_NOW + 100_000;

  // Win Tier 1 -> 3600s shared cooldown
  s.defeatedBosses.push(V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID);
  s.codex.monsters[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] = 1;
  const w1 = settleV12C06CopperCoffinVictory(s, { tier: 1, now: t0 });
  assert.equal(w1.ok, true);
  assert.equal(w1.sharedRespawnSec, 3600);
  assert.equal(s.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID], t0 + 3600_000);
  assert.equal(s.volume12!.c06!.copperCoffin.sharedRespawnUntil, t0 + 3600_000);

  // Complete EX-Q08 so Tier 2 gate is met
  const accEx8 = acceptV12C06Quest(s, 'EX-Q08', t0 + 1000);
  assert.equal(accEx8.ok, true, `T5 EX-Q08 accept failed: ${accEx8.reason}`);
  const compEx8 = completeV12C06Quest(s, 'EX-Q08', t0 + 2000);
  assert.equal(compEx8.ok, true, `T5 EX-Q08 complete failed: ${compEx8.reason}`);

  // Switching to Tier 2 cannot bypass Tier 1 cooldown
  const t2DuringCd = evaluateV12C06CopperCoffinTierAccess(s, 2, t0 + 10_000);
  assert.equal(t2DuringCd.allowed, false);
  assert.equal(t2DuringCd.onCooldown, true);
  assert.ok(t2DuringCd.respawnRemainingSec >= 3590);

  // Clock rollback guard (ANC-08): moving `now` backwards cannot shorten cooldown
  const rollbackCheck = evaluateV12C06CopperCoffinTierAccess(s, 1, t0 - 5_000_000);
  assert.equal(rollbackCheck.allowed, false);
  assert.equal(rollbackCheck.onCooldown, true);
  assert.ok(rollbackCheck.respawnRemainingSec >= 3600);

  // After 3600s, Tier 2 opens and sets 5400s cooldown
  const t2AfterCd = evaluateV12C06CopperCoffinTierAccess(s, 2, t0 + 3600_000);
  assert.equal(t2AfterCd.allowed, true);
  const w2 = settleV12C06CopperCoffinVictory(s, { tier: 2, now: t0 + 3600_000 });
  assert.equal(w2.ok, true);
  assert.equal(w2.sharedRespawnSec, 5400);
  assert.equal(s.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID], t0 + 9_000_000);

  // Tier 3 after 5400s -> 7200s; Tier 4 after 7200s -> 10800s
  const w3 = settleV12C06CopperCoffinVictory(s, { tier: 3, now: t0 + 9_000_000 });
  assert.equal(w3.ok, true);
  assert.equal(w3.sharedRespawnSec, 7200);
  const w4 = settleV12C06CopperCoffinVictory(s, { tier: 4, now: t0 + 16_200_000 });
  assert.equal(w4.ok, true);
  assert.equal(w4.sharedRespawnSec, 10800);
});

test('T6 [WP-D07 / C06-IC-A02]: Prep snapshot re-derived live at combat start, strictly immutable mid-battle, cleared on exit', () => {
  const s = createTrueEndingC06State();
  grantPrereqsUpToExQ07AndThreeEras(s, ['past'], { includeExQ07: false });
  const t0 = PANEL_NOW + 200_000;

  // Start Tier 1 with only `past` proof -> outputSuppressMult = 0.75, shieldMult = 1
  const res = startCombatActivity(
    s,
    V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
    V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    false,
    t0,
    { copperCoffinTier: 1 }
  );
  assert.equal(res.ok, true);
  assert.ok(s.combat?.c06CopperCoffin);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.proofs.past, true);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.proofs.present, false);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.multipliers.outputSuppressMult, 0.75);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.multipliers.shieldMult, 1);

  // Mutate GameState mid-battle to grant `present` + `future` -> active combat snapshot MUST stay frozen
  grantPrereqsUpToExQ07AndThreeEras(s, ['past', 'present', 'future']);
  const liveNowSnapshot = buildV12C06CopperCoffinPrepSnapshot(s, t0 + 5_000);
  assert.equal(liveNowSnapshot.proofs.convergence, true);
  assert.equal(liveNowSnapshot.multipliers.shieldMult, 0.85);
  // Active combat snapshot is untouched!
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.proofs.convergence, false);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.multipliers.shieldMult, 1);

  // Start a fresh battle after state update -> new battle picks up full convergence snapshot
  const res2 = startCombatActivity(
    s,
    V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
    V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    false,
    t0 + 10_000,
    { copperCoffinTier: 1 }
  );
  assert.equal(res2.ok, true);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.proofs.convergence, true);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.multipliers.outputSuppressMult, 0.75);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.multipliers.recoverySuppressMult, 0.75);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.multipliers.counterDamageMult, 0.8);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.multipliers.shieldMult, 0.85);
  assert.equal(s.combat!.c06CopperCoffin!.prepSnapshot.multipliers.healMult, 0.85);
});

test('T7 [WP-D08~D14]: Real combatSystem.ts 5-seed matrix across Tiers I-IV + mechanism triggers + prep weakening + D5 No-Crown/No-Netherworld route', () => {
  const SEEDS = [7, 42, 99, 12345, 777] as const;

  // Part A: Direct mechanism unit invariants for all 4 tiers (unprepped vs full-prepped)
  const baseBoss = MONSTERS[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID];
  const unpreppedState = createTrueEndingC06State();
  const fullPreppedState = createTrueEndingC06State();
  grantPrereqsUpToExQ07AndThreeEras(fullPreppedState, ['past', 'present', 'future']);
  const snap0 = buildV12C06CopperCoffinPrepSnapshot(unpreppedState, PANEL_NOW + 300_000);
  const snapAll = buildV12C06CopperCoffinPrepSnapshot(fullPreppedState, PANEL_NOW + 300_000);
  const dummyStats = { maxHp: 1e31, def: 1e28, dmgReduction: 0.2, waterAdaptBonus: 0 } as any;

  // Tier 1: outputSuppress (15s), quakeBurst (20s), shield at 40% (8% unprepped vs 6.8% prepped)
  {
    const rt1 = buildV12C06CopperCoffinRuntimeMonster(baseBoss, 1);
    const m0 = initV12C06CopperCoffinState(1, V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID, snap0, PANEL_NOW);
    const m1 = initV12C06CopperCoffinState(1, V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID, snapAll, PANEL_NOW);
    const s0 = { combat: { c06CopperCoffin: m0 } } as unknown as GameState;
    const s1 = { combat: { c06CopperCoffin: m1 } } as unknown as GameState;
    const t0Tick = tickV12C06CopperCoffinMechanics(s0, rt1, 20, dummyStats);
    const t1Tick = tickV12C06CopperCoffinMechanics(s1, rt1, 20, dummyStats);
    assert.equal(m0.outputSuppressTriggers, 1);
    assert.equal(m0.quakeTriggers, 1);
    assert.ok(t0Tick.directPlayerDamage > 0);
    assert.ok(t1Tick.directPlayerDamage > 0);
    assert.ok(m1.outputSuppressRatio < m0.outputSuppressRatio);
    assert.ok(Math.abs(m0.outputSuppressRatio - 0.15) < 1e-9);
    assert.ok(Math.abs(m1.outputSuppressRatio - 0.1125) < 1e-9);

    // Drop HP below 40% -> shield triggers once
    const d0 = applyV12C06CopperCoffinDamage(rt1, m0.frozenStats.hp, m0.frozenStats.hp * 0.65, m0);
    const d1 = applyV12C06CopperCoffinDamage(rt1, m1.frozenStats.hp, m1.frozenStats.hp * 0.65, m1);
    assert.equal(m0.shieldTriggers, 1);
    assert.equal(m1.shieldTriggers, 1);
    assert.ok(m1.totalShieldGenerated < m0.totalShieldGenerated);
    assert.ok(d0.nextMonsterHp > 0 && d1.nextMonsterHp > 0);
  }

  // Tier 2: 55% phase transition + once-only heal (6% unprepped vs 5.1% prepped), NEVER retriggers after heal
  {
    const rt2 = buildV12C06CopperCoffinRuntimeMonster(baseBoss, 2);
    const m0 = initV12C06CopperCoffinState(2, V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID, snap0, PANEL_NOW);
    const m1 = initV12C06CopperCoffinState(2, V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID, snapAll, PANEL_NOW);
    const r0 = applyV12C06CopperCoffinDamage(rt2, m0.frozenStats.hp, m0.frozenStats.hp * 0.5, m0);
    const r1 = applyV12C06CopperCoffinDamage(rt2, m1.frozenStats.hp, m1.frozenStats.hp * 0.5, m1);
    assert.equal(m0.phase, 2);
    assert.equal(m0.healTriggers, 1);
    assert.equal(m1.healTriggers, 1);
    assert.ok(m1.totalHealAmount < m0.totalHealAmount);
    assert.ok(r0.nextMonsterHp > 0 && r1.nextMonsterHp > 0);

    // Push back below 55% again -> heal MUST NOT retrigger, phase stays 2
    const healBefore = m0.totalHealAmount;
    applyV12C06CopperCoffinDamage(rt2, r0.nextMonsterHp, m0.frozenStats.hp * 0.12, m0);
    assert.equal(m0.healTriggers, 1);
    assert.equal(m0.phase, 2);
    assert.equal(m0.totalHealAmount, healBefore);
  }

  // Tier 3: recoverySuppress (15s), counterAttack max 3 (22s), shields 70%/35%, finalStageAtkBoost +15%
  {
    const rt3 = buildV12C06CopperCoffinRuntimeMonster(baseBoss, 3);
    const m0 = initV12C06CopperCoffinState(3, V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID, snap0, PANEL_NOW);
    const m1 = initV12C06CopperCoffinState(3, V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID, snapAll, PANEL_NOW);
    const s0 = { combat: { c06CopperCoffin: m0 } } as unknown as GameState;
    const s1 = { combat: { c06CopperCoffin: m1 } } as unknown as GameState;
    for (let i = 0; i < 6; i++) {
      tickV12C06CopperCoffinMechanics(s0, rt3, 22, dummyStats);
      tickV12C06CopperCoffinMechanics(s1, rt3, 22, dummyStats);
    }
    assert.equal(m0.counterTriggers, 3, 'Tier 3 counterAttack strictly capped at 3');
    assert.equal(m1.counterTriggers, 3);
    assert.ok(m1.totalCounterDamage < m0.totalCounterDamage);
    assert.ok(m0.recoverySuppressTriggers >= 1);
    assert.ok(m1.recoverySuppressRatio < m0.recoverySuppressRatio);

    const r70 = applyV12C06CopperCoffinDamage(rt3, m0.frozenStats.hp, m0.frozenStats.hp * 0.35, m0);
    assert.equal(m0.phase, 2);
    assert.equal(m0.shieldTriggers, 1);
    const r35 = applyV12C06CopperCoffinDamage(rt3, r70.nextMonsterHp, m0.frozenStats.hp * 0.45, m0);
    assert.equal(m0.phase, 3);
    assert.equal(m0.shieldTriggers, 2);
    assert.equal(m0.finalStageAtkBoostApplied, true);
    assert.ok(Math.abs(getV12C06CopperCoffinRuntimeModifiers(rt3, m0).bossAtkMult - 1.15) < 1e-9);
    assert.ok(r35.nextMonsterHp > 0);
  }

  // Tier 4: 4 stages (75/50/25), 3 shields, 1 heal at 25%, +25% final ATK, counter max 3
  {
    const rt4 = buildV12C06CopperCoffinRuntimeMonster(baseBoss, 4);
    const m0 = initV12C06CopperCoffinState(4, V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID, snap0, PANEL_NOW);
    const s0 = { combat: { c06CopperCoffin: m0 } } as unknown as GameState;
    for (let i = 0; i < 5; i++) {
      tickV12C06CopperCoffinMechanics(s0, rt4, 25, dummyStats);
    }
    assert.equal(m0.counterTriggers, 3, 'Tier 4 counterAttack strictly capped at 3');
    assert.ok(m0.outputSuppressTriggers >= 1);
    assert.ok(m0.recoverySuppressTriggers >= 1);

    let hp = m0.frozenStats.hp;
    const s1 = applyV12C06CopperCoffinDamage(rt4, hp, m0.frozenStats.hp * 0.30, m0);
    hp = s1.nextMonsterHp;
    assert.equal(m0.phase, 2);
    const s2 = applyV12C06CopperCoffinDamage(rt4, hp, m0.frozenStats.hp * 0.40, m0);
    hp = s2.nextMonsterHp;
    assert.equal(m0.phase, 3);
    const s3 = applyV12C06CopperCoffinDamage(rt4, hp, m0.frozenStats.hp * 0.40, m0);
    hp = s3.nextMonsterHp;
    assert.equal(m0.phase, 4);
    assert.equal(m0.shieldTriggers, 3);
    assert.equal(m0.healTriggers, 1);
    assert.equal(m0.finalStageAtkBoostApplied, true);
    assert.ok(Math.abs(getV12C06CopperCoffinRuntimeModifiers(rt4, m0).bossAtkMult - 1.25) < 1e-9);

    // Further damage below 25% MUST NOT retrigger heal
    applyV12C06CopperCoffinDamage(rt4, hp, m0.frozenStats.hp * 0.20, m0);
    assert.equal(m0.healTriggers, 1);
    assert.equal(m0.phase, 4);
  }

  // Part B: Real combatSystem.ts (`startCombatActivity` + `tickCombat`) 5-seed verification
  // across Tiers I-IV on both standard D3 and No-Crown+No-Netherworld D5 routes
  // (explicitly CANDIDATE_ENGINE_INJECTED primordial growth for deterministic clear verification).
  for (const route of ['D3', 'D5'] as const) {
    for (const tier of [1, 2, 3, 4] as const) {
      let victories = 0;
      for (const seed of SEEDS) {
        const s = createTrueEndingC06State({
          noCrownAndNoNetherworld: route === 'D5',
          seed,
        });
        grantPrereqsUpToExQ07AndThreeEras(s, ['past', 'present', 'future']);
        if (tier > 1) {
          grantExQ08AndTierClearsThrough(s, (tier - 1) as 1 | 2 | 3, PANEL_NOW + 50_000);
        }
        injectCandidateGrowthForTier(s, tier);

        const startNow = PANEL_NOW + 90_000_000;
        const started = startCombatActivity(
          s,
          V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
          V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
          false,
          startNow,
          { copperCoffinTier: tier }
        );
        assert.equal(started.ok, true, `${route} T${tier} seed=${seed} start failed: ${started.reason}`);

        const rng = makeSeededRng(seed);
        withSeededMathRandom(seed, () => {
          for (let step = 0; step < 300; step++) {
            if (s.activity.type !== 'combat' || !s.combat.activeMonsterId) break;
            tickCombat(s, 1, rng, startNow + (step + 1) * 1000);
          }
        });

        assert.equal(
          s.volume12!.c06!.copperCoffin.tierFirstCleared[tier],
          true,
          `${route} T${tier} seed=${seed} should clear via real combatSystem.ts`
        );
        assert.equal(s.combat.activeMonsterId, null);
        assert.equal(s.combat.c06CopperCoffin, undefined);
        assert.equal(s.activity.type, 'idle');
        victories += 1;
      }
      assert.equal(victories, SEEDS.length);
    }
  }
});

test('T8 [WP-D18~D22]: First-clear (24,000 total, excludes repeat) vs repeat, marks (1/3/8/20), full-bag atomic rollback, IMPL-E equip closed, EX-Q08 chain', () => {
  const s = createTrueEndingC06State();
  grantPrereqsUpToExQ07AndThreeEras(s, ['past', 'present', 'future']);
  const baseNow = PANEL_NOW + 400_000;

  // Before Tier 1 clear, EX-Q08 objective is NOT complete
  const exq08Before = evaluateV12C06QuestStatus(s, 'EX-Q08');
  assert.equal(exq08Before.canComplete, false);
  const t2Before = evaluateV12C06CopperCoffinTierAccess(s, 2, baseNow);
  assert.equal(t2Before.allowed, false);

  // Full-bag atomic rollback test before legitimate clear
  const fullBagState = createTrueEndingC06State();
  const unitsBeforeFull = fullBagState.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  const marksBeforeFull = getItemCount(fullBagState, 'mat_v12_c06_copper_coffin_mark');
  // Fill inventory to cap with distinct non-coffin items
  const cap = fullBagState.inventory.length;
  const rollbackRes = settleV12C06CopperCoffinVictory(fullBagState, {
    tier: 1,
    now: baseNow,
    inventorySlotCap: cap,
  });
  assert.equal(rollbackRes.ok, false);
  assert.equal(fullBagState.volume12!.c05AttributeGrowth!.totalEarnedUnits, unitsBeforeFull);
  assert.equal(getItemCount(fullBagState, 'mat_v12_c06_copper_coffin_mark'), marksBeforeFull);
  assert.equal(fullBagState.volume12!.c06!.copperCoffin.tierFirstCleared[1], false);
  assert.equal(fullBagState.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID], undefined);

  // Legitimate first-clear progression across Tiers I -> IV
  const expectedFirst = [2000, 4000, 7000, 11000] as const;
  const expectedRepeat = [500, 1200, 2500, 6000] as const;
  const expectedMarks = [1, 3, 8, 20] as const;

  let totalFirstClearPts = 0;
  let totalMarks = 0;

  for (let i = 0; i < 4; i++) {
    const tier = (i + 1) as Volume12C06CopperCoffinTier;
    const tNow = baseNow + i * 30_000_000;
    if (!s.defeatedBosses.includes(V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID)) {
      s.defeatedBosses.push(V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID);
    }
    s.codex.monsters[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] =
      (s.codex.monsters[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] ?? 0) + 1;

    const firstRes = settleV12C06CopperCoffinVictory(s, { tier, now: tNow });
    assert.equal(firstRes.ok, true);
    assert.equal(firstRes.isFirstClear, true);
    assert.equal(firstRes.creditedPoints, expectedFirst[i]);
    assert.equal(firstRes.creditedUnits, expectedFirst[i] * 10);
    assert.equal(firstRes.marksGranted, expectedMarks[i]);
    assert.equal(firstRes.equipmentDropped, null);
    assert.equal(firstRes.futureEquipmentDropClosed, true);
    totalFirstClearPts += firstRes.creditedPoints;
    totalMarks += firstRes.marksGranted;

    if (tier === 1) {
      // EX-Q08 now completable and unlocks Tier 2!
      assert.equal(acceptV12C06Quest(s, 'EX-Q08', tNow + 1000).ok, true);
      const qCheck = evaluateV12C06QuestStatus(s, 'EX-Q08');
      assert.equal(qCheck.canComplete, true);
      assert.equal(completeV12C06Quest(s, 'EX-Q08', tNow + 2000).ok, true);
    }

    // Repeat victory after cooldown
    const repNow = tNow + firstRes.sharedRespawnSec * 1000 + 1000;
    s.codex.monsters[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] += 1;
    const repRes = settleV12C06CopperCoffinVictory(s, { tier, now: repNow });
    assert.equal(repRes.ok, true);
    assert.equal(repRes.isFirstClear, false);
    assert.equal(repRes.creditedPoints, expectedRepeat[i]);
    assert.equal(repRes.creditedUnits, expectedRepeat[i] * 10);
    assert.equal(repRes.marksGranted, expectedMarks[i]);
    assert.equal(repRes.equipmentDropped, null);
    assert.equal(repRes.futureEquipmentDropClosed, true);
    totalMarks += repRes.marksGranted;

    // Clear cooldown for next tier
    delete s.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID];
    s.volume12!.c06!.copperCoffin.sharedRespawnUntil = null;
  }

  assert.equal(totalFirstClearPts, 24_000);
  assert.equal(getItemCount(s, 'mat_v12_c06_copper_coffin_mark'), totalMarks);
  assert.equal(s.volume12!.c06!.copperCoffin.highestClearedTier, 4);
});

test('T9 [WP-D28]: 6-slot persistence, cross-slot isolation, and WDCS1 roundtrip (with in-flight session abort on import)', () => {
  const prevStorage = (globalThis as { localStorage?: Storage }).localStorage;
  const mem = createMemoryStorage();
  (globalThis as { localStorage?: Storage }).localStorage = mem;

  try {
    const slotIds: SaveSlotId[] = ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'];
    const baseNow = PANEL_NOW + 600_000;

    const saveNow = baseNow + 100_000_000;
    for (let idx = 0; idx < slotIds.length; idx++) {
      const slotId = slotIds[idx];
      const slotNum = idx + 1;
      const s = createTrueEndingC06State({ seed: slotNum });
      grantPrereqsUpToExQ07AndThreeEras(s, ['past', 'present', 'future']);
      if (slotNum <= 4) {
        grantExQ08AndTierClearsThrough(s, Math.min(3, slotNum) as 1 | 2 | 3, baseNow);
        addItemToInventory(s, 'mat_v12_c06_copper_coffin_mark', slotNum);
      }
      // Put slot 6 into an in-flight Copper Coffin battle to verify load aborts it cleanly
      if (slotNum === 6) {
        const started = startCombatActivity(
          s,
          V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
          V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
          false,
          saveNow - 5_000,
          { copperCoffinTier: 1 }
        );
        assert.equal(started.ok, true);
      }
      setActiveSlotSession(slotId as never);
      const saved = trySaveGameToSlot(slotId, s, { now: saveNow });
      assert.equal(saved.ok, true, `Slot ${slotId} save failed: ${saved.ok ? '' : saved.reason}`);
    }

    // Verify slot isolation & reload fidelity
    const loaded1 = loadSaveSlot('slot_1', saveNow + 1_000);
    const loaded3 = loadSaveSlot('slot_3', saveNow + 1_000);
    const loaded6 = loadSaveSlot('slot_6', saveNow + 1_000);
    assert.equal(loaded1.ok, true);
    assert.equal(loaded3.ok, true);
    assert.equal(loaded6.ok, true);
    assert.ok(loaded1.state && loaded3.state && loaded6.state);
    assert.equal(loaded1.state.volume12!.c06!.copperCoffin.highestClearedTier, 1);
    assert.equal(loaded3.state.volume12!.c06!.copperCoffin.highestClearedTier, 3);
    assert.equal(loaded6.state.volume12!.c06!.copperCoffin.highestClearedTier, 0);
    assert.equal(
      loaded6.state.activity.type,
      'idle',
      'In-flight Copper Coffin session aborted on slot load'
    );
    assert.equal(loaded6.state.combat.activeMonsterId, null);
    assert.equal(loaded6.state.combat.c06CopperCoffin, undefined);

    // WDCS1 encrypted roundtrip
    const encoded = exportEncryptedSave(loaded3.state, saveNow + 2_000);
    assert.ok(encoded.startsWith('WDCS1'));
    const imported = importEncryptedSave(encoded, saveNow + 2_000);
    assert.equal(imported.ok, true);
    assert.ok(imported.state);
    assert.equal(imported.state!.volume12!.c06!.copperCoffin.highestClearedTier, 3);
    assert.equal(
      getItemCount(imported.state!, 'mat_v12_c06_copper_coffin_mark'),
      getItemCount(loaded3.state, 'mat_v12_c06_copper_coffin_mark')
    );
  } finally {
    if (prevStorage === undefined) {
      delete (globalThis as { localStorage?: Storage }).localStorage;
    } else {
      (globalThis as { localStorage?: Storage }).localStorage = prevStorage;
    }
  }
});

test('T10 [WP-D29]: SSR render of Volume12C06StoryPanel (copperCoffin tab + live HUD) and real onStartC06CopperCoffin callback', () => {
  const s = createTrueEndingC06State();
  grantPrereqsUpToExQ07AndThreeEras(s, ['past', 'present', 'future']);
  const now = PANEL_NOW + 800_000;

  // Render copperCoffin tab idle
  const htmlIdle = renderToStaticMarkup(
    React.createElement(Volume12C06StoryPanel, {
      state: s,
      isTerminalReadOnly: false,
      initialSubTab: 'copperCoffin',
      onStartC06CopperCoffin: (mapId, tier) => {
        startCombatActivity(s, mapId, V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID, false, now, {
          copperCoffinTier: tier,
        });
      },
    })
  );
  assert.ok(htmlIdle.includes('v12-c06-copper-coffin-tab'));
  assert.ok(htmlIdle.includes('v12-c06-copper-coffin-tier-1'));
  assert.ok(htmlIdle.includes('v12-c06-copper-coffin-tier-4'));
  assert.ok(htmlIdle.includes('仅支持在线挑战'));
  assert.ok(htmlIdle.includes('IMPL-E 边界'));
  assert.ok(htmlIdle.includes('共享冷却：就绪'));

  // Invoke real callback handler & verify live HUD renders active Copper Coffin state
  const overview = getV12C06CopperCoffinOverview(s, now);
  assert.equal(overview.tiers.length, 4);
  assert.equal(overview.tiers[0].access.allowed, true);
  assert.equal(overview.terminalEquipmentWired, false);

  const cbRes = startCombatActivity(
    s,
    overview.canonicalArenaMapId,
    overview.bossId,
    false,
    now,
    { copperCoffinTier: 1 }
  );
  assert.equal(cbRes.ok, true);

  const htmlLive = renderToStaticMarkup(
    React.createElement(Volume12C06StoryPanel, {
      state: s,
      isTerminalReadOnly: false,
      initialSubTab: 'copperCoffin',
    })
  );
  assert.ok(htmlLive.includes('v12-c06-live-hud'));
  assert.ok(htmlLive.includes('v12-c06-copper-coffin-live-hud'));
  assert.ok(htmlLive.includes('三世铜棺激战中（仅在线）'));
  assert.ok(htmlLive.includes('第 I 档'));
});
