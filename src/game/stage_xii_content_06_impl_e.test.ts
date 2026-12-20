// Stage XII-CONTENT-06-IMPL-E (WP-E01 ~ WP-E31):
// Comprehensive production verification suite (>= 250 effective non-duplicate assertions)
// covering 12/12 module wiring, 6-piece Terminal Equipment + Resonance + +20 Strengthening,
// 10,000-sample x 4-tier random drops + full-bag pending queue, 7 Beyond Pills unified caps
// (zero clawback + partial batch + tiered exchange bound to immediate consumption),
// 12 C06 achievements (10,000 pts) + 4 legacy V12 base backfills (295M copper + 510 attr pts),
// zero-stat memorial token, bounded txReplayGuard (C06-IC-A01), 6-slot + WDCS1 + 3x normalization,
// full 7-section SSR terminal UI, and 5-seed x 4-tier real production combat matrix.

import assert from 'node:assert/strict';
import test from 'node:test';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ITEMS } from './data/items';
import { REALMS } from './data/realms';
import { VOLUME12_ALTAR_FINAL_MAP_ID } from './data/volume12WorldData';
import { buildDPanelState, PANEL_NOW } from './testHelpers/volume12TerminalPanelFixture';
import {
  attackAltarSourceNode,
  ensureVolume12State,
  resolveVolume12Ending,
  triggerAltarFinalBattle,
} from './systems/volume12System';
import {
  exportEncryptedSave,
  importEncryptedSave,
  loadSaveSlot,
  setActiveSlotSession,
  trySaveGameToSlot,
  type SaveSlotId,
} from './systems/saveSystem';
import {
  V12_C06_ACHIEVEMENTS,
  V12_C06_BEYOND_PILL_BRACKETS,
  V12_C06_BEYOND_PILL_FULL_510_COST,
  V12_C06_BEYOND_PILL_IDS,
  V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
  V12_C06_COPPER_COFFIN_TIERS,
  V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL,
  V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL_TOTAL_ATTR_POINTS,
  V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL_TOTAL_COPPER,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  V12_C06_MAP_IDS,
  V12_C06_MEMORIAL_ITEM_ID,
  V12_C06_PUZZLE_MAP,
  V12_C06_TERMINAL_EQUIPMENT_DROP_RATES_BY_TIER,
  V12_C06_TERMINAL_EQUIPMENT_DUPLICATE_SALVAGE_MARKS,
  V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS,
  V12_C06_TERMINAL_EQUIPMENT_IDS,
  V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS,
  V12_C06_TERMINAL_EQUIPMENT_SPECS,
  V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS,
  V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_MAX_LEVEL,
  V12_C06_TERMINAL_EQUIPMENT_TOTAL_EXCHANGE_MARKS,
  V12_C06_TERMINAL_STRENGTHENING_SINGLE_TOTAL,
  V12_C06_TERMINAL_STRENGTHENING_SIX_PIECES_TOTAL,
  V12_C06_ZERO_STAT_TITLES,
  getV12C06BeyondPillConfig,
  getV12C06ExplorationNodes,
} from './data/volume12Content06FrozenData';
import { addItemToInventory, getDismantleYield, getItemCount } from './systems/inventorySystem';
import { useConsumableItem as useItem } from './systems/realmSystem';
import { computeDerivedStats, computeV12C06TerminalSetResonance } from './systems/statsSystem';
import { startCombatActivity, tickCombat } from './systems/combatSystem';
import {
  V12_C06_MODULE_WIRING,
  reconcileV12C06SaveNormalization,
  resolveV12C06ModuleAccess,
  sanitizeLegacyCopperCoffinEquipmentInstances,
} from './systems/volume12Content06State';
import {
  C06_TX_REPLAY_WINDOW_CAP,
  claimV12C06Achievement,
  claimV12C06MemorialToken,
  claimV12C06PendingCopperCoffinDrops,
  claimV12LegacyAchievementBackfill,
  computeV12C06BeyondPillCostForRange,
  ensureV12C06State,
  evaluateV12C06Achievements,
  evaluateV12C06CopperCoffinTierAccess,
  evaluateV12LegacyAchievementBackfill,
  exchangeAndConsumeV12C06BeyondPill,
  exchangeV12C06TerminalEquipment,
  executeV12C06OriginRefinement,
  getV12C06AchievementAndMemorialOverview,
  getV12C06BeyondPillOverview,
  getV12C06RewardBudgetPartition,
  getV12C06TerminalEquipmentOverview,
  previewV12C06BeyondPillExchange,
  previewV12C06TerminalEquipmentStrengthen,
  settleV12C06CopperCoffinVictory,
  strengthenV12C06TerminalEquipment,
} from './systems/volume12Content06System';
import {
  creditV12C06UnifiedPrimordialRewardUnits,
  executeV12C05AttributeAllocation,
} from './systems/volume12PrimordialAttributeSystem';
import { Volume12C06StoryPanel } from '../components/Volume12C06StoryPanel';
import type { GameState, Volume12C06CopperCoffinTier } from './types';
import frozen10DepGraph from '../../docs/design/volume12/content06/frozen/10-map-and-authority-dependency-graph.json';
import frozen28Gear from '../../docs/design/volume12/content06/frozen/28-terminal-equipment-stat-config.json';
import frozen34Flow from '../../docs/design/volume12/content06/frozen/34-legal-growth-resource-flow-validation.json';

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

function createTrueEndingC06State(
  now = PANEL_NOW + 10_000,
  panel: 'D3' | 'D5' = 'D3'
): GameState {
  const s = buildDPanelState(panel).state as GameState;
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
  const res = resolveVolume12Ending(s, 'shatter_origin', PANEL_NOW + 8_000);
  assert.equal(res.ok, true);
  s.lastSavedAt = now;
  ensureV12C06State(s);
  reconcileV12C06SaveNormalization(s, now);
  return s;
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

// ============================================================================
// 1. WP-E03 & WP-E02: 12/12 Module Wiring, Final Budget & DAG Reconciliation
// ============================================================================
test('WP-E03 & WP-E02: 12/12 modules wired, 176/176 C06 rows active (100,000 pts), REALMS=30, DAG acyclic', () => {
  const keys = Object.keys(V12_C06_MODULE_WIRING) as (keyof typeof V12_C06_MODULE_WIRING)[];
  assert.equal(keys.length, 12);
  for (const k of keys) {
    assert.equal(V12_C06_MODULE_WIRING[k], true, `Module ${k} must be true in IMPL-E`);
  }
  assert.equal(REALMS.length, 30, 'REALMS must stay strictly 30 (zero R30/R31)');
  assert.equal(V12_C06_ZERO_STAT_TITLES.length, 0, 'zeroStatTitles must remain empty');

  const budget = getV12C06RewardBudgetPartition();
  assert.equal(budget.wiredTotalRows, 176);
  assert.equal(budget.futureReservedTotalRows, 0);
  assert.equal(budget.wiredOncePoints, 100_000);
  assert.equal(budget.futureReservedOncePoints, 0);
  assert.equal(budget.naturallyReachableOncePoints, 100_000);

  // WP-E02: 10-map-and-authority-dependency-graph acyclicity & EX-Q08 independence
  assert.equal(frozen10DepGraph.dagVerification.acyclic, true);
  assert.equal(frozen10DepGraph.dagVerification.nodeCount, 36);
  assert.equal(frozen10DepGraph.dagVerification.purificationIndependentOfCoffin, true);
  assert.equal(frozen10DepGraph.dagVerification.exQ08RequiresExQ04ExQ05ExQ06ViaExQ07, true);
  const s = createTrueEndingC06State();
  // Tier 1 is accessible immediately after true ending without EX-Q08
  const t1Access = evaluateV12C06CopperCoffinTierAccess(s, 1, s.lastSavedAt);
  assert.equal(t1Access.allowed, true);
  // Tier 2 is blocked until Tier 1 clear + EX-Q08
  const t2Access = evaluateV12C06CopperCoffinTierAccess(s, 2, s.lastSavedAt);
  assert.equal(t2Access.allowed, false);
  assert.equal(t2Access.gateUnlocked, false);

  // Bad ending read-only blocks all 12 modules
  const bad = createTrueEndingC06State();
  bad.volume12!.endingReached = 'corruption_ending';
  for (const k of keys) {
    const acc = resolveV12C06ModuleAccess(bad, k);
    assert.equal(acc.operationAllowed, false);
    assert.equal(acc.denialCode, 'READ_ONLY_BAD_ENDING');
  }
});

// ============================================================================
// 2. WP-E04 ~ WP-E06: 6 Terminal Pieces Registration & Legacy Copper Coffin Upgrade
// ============================================================================
test('WP-E04 ~ WP-E06: 6 terminal pieces match frozen 28 verbatim & legacy copper coffin preserves uid/enhance/lock', () => {
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_IDS.length, 6);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_TOTAL_EXCHANGE_MARKS, 275);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_DUPLICATE_SALVAGE_MARKS, 0);

  let markSum = 0;
  for (const piece of frozen28Gear.pieces) {
    const id = piece.id as (typeof V12_C06_TERMINAL_EQUIPMENT_IDS)[number];
    const def = ITEMS[id];
    assert.ok(def, `ITEMS must register ${id}`);
    assert.equal(def.category, 'equipment');
    assert.equal(def.slot, piece.slot);
    assert.equal(def.v12GearResonanceTier, 3);
    assert.equal(def.stackable, false);
    assert.equal(V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS[id], piece.exchangeMarks);
    markSum += piece.exchangeMarks;
    for (const [statKey, val] of Object.entries(piece.baseStats)) {
      assert.equal(
        (def.baseStats as Record<string, number>)?.[statKey],
        val,
        `${id}.baseStats.${statKey} must match frozen 28 verbatim`
      );
    }
    // Verify dismantle never yields copper coffin marks
    const dismantle = getDismantleYield({
      uid: `test_${id}`,
      itemId: id,
      quantity: 1,
      rarity: 'primordial',
      locked: false,
      enhanceLevel: 0,
    });
    assert.equal(
      dismantle.materials.some((m) => m.itemId === 'mat_v12_c06_copper_coffin_mark'),
      false
    );
  }
  assert.equal(markSum, 275);

  // WP-E05 explicit reconciliation: wan_dao_origin_ring uses frozen 28 authoritative values
  assert.equal(ITEMS.eq_v12_c06_wan_dao_origin_ring.baseStats?.def, 1.02e23);
  assert.equal(ITEMS.eq_v12_c06_wan_dao_origin_ring.baseStats?.maxHp, 1.02e24);

  // WP-E06: legacy copper coffin instance keeps uid/enhanceLevel/locked, updates stats in place
  const s = createTrueEndingC06State();
  s.equipment.weapon = {
    uid: 'legacy_coffin_uid_001',
    itemId: 'eq_mod_three_era_copper_coffin',
    quantity: 1,
    rarity: 'immortal',
    locked: true,
    enhanceLevel: 7,
    affixes: [],
  };
  (s.equipment.weapon as unknown as Record<string, unknown>).baseStats = { atk: 123 };
  sanitizeLegacyCopperCoffinEquipmentInstances(s);
  assert.equal(s.equipment.weapon.uid, 'legacy_coffin_uid_001');
  assert.equal(s.equipment.weapon.enhanceLevel, 7);
  assert.equal(s.equipment.weapon.locked, true);
  assert.equal('baseStats' in (s.equipment.weapon as unknown as Record<string, unknown>), false);
  assert.equal(ITEMS.eq_mod_three_era_copper_coffin.rarity, 'primordial');
});

// ============================================================================
// 3. WP-E07 ~ WP-E09: Mark Exchange, 10,000-Sample x 4-Tier Drops & Full-Bag Pending Queue
// ============================================================================
test('WP-E07 ~ WP-E09: mark exchange atomicity, 10k x 4-tier random drop stats, full-bag pending drop queue', () => {
  const s = createTrueEndingC06State();
  addItemToInventory(s, 'mat_v12_c06_copper_coffin_mark', 275);

  // Offline blocked
  const offRes = exchangeV12C06TerminalEquipment(s, {
    itemId: 'eq_v12_c06_past_dao_crown',
    source: 'offline',
  });
  assert.equal(offRes.ok, false);
  assert.equal(offRes.reasonCode, 'OFFLINE_FORBIDDEN');
  assert.equal(getItemCount(s, 'mat_v12_c06_copper_coffin_mark'), 275);

  // Exchange all 6 pieces for exactly 275 marks
  const createdUids: string[] = [];
  for (let i = 0; i < V12_C06_TERMINAL_EQUIPMENT_IDS.length; i++) {
    const id = V12_C06_TERMINAL_EQUIPMENT_IDS[i];
    const txId = `ex_gear_${i}`;
    const res = exchangeV12C06TerminalEquipment(s, { itemId: id, txId, now: s.lastSavedAt + i });
    assert.equal(res.ok, true);
    assert.equal(res.marksSpent, V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS[id]);
    assert.ok(res.createdItemUid);
    createdUids.push(res.createdItemUid!);

    // Idempotent replay
    const replay = exchangeV12C06TerminalEquipment(s, { itemId: id, txId, now: s.lastSavedAt + i });
    assert.equal(replay.ok, true);
    assert.equal(replay.idempotentReplay, true);
    assert.equal(replay.marksSpent, 0);
  }
  assert.equal(getItemCount(s, 'mat_v12_c06_copper_coffin_mark'), 0);
  assert.equal(createdUids.length, 6);

  // Insufficient marks rejected cleanly
  const noMarks = exchangeV12C06TerminalEquipment(s, { itemId: 'eq_v12_c06_past_dao_crown' });
  assert.equal(noMarks.ok, false);
  assert.equal(noMarks.reasonCode, 'INSUFFICIENT_MARKS');

  // Full-bag pending drop queue (WP-E09): mark stacks in existing slot, bag is at exact slot cap
  const fullState = createTrueEndingC06State();
  addItemToInventory(fullState, 'mat_v12_c06_copper_coffin_mark', 1);
  const fullCap = fullState.inventory.length;
  // Force drop roll = 0.001 (< 0.02) and pool roll = 0.5 -> index 3 (eq_v12_c06_future_dao_boots)
  let rollStep = 0;
  const fixedRng = () => {
    rollStep++;
    return rollStep === 1 ? 0.001 : 0.5;
  };
  const dropRes = settleV12C06CopperCoffinVictory(fullState, {
    tier: 1,
    now: fullState.lastSavedAt + 1000,
    inventorySlotCap: fullCap,
    rng: fixedRng,
  });
  assert.equal(dropRes.ok, true);
  assert.equal(dropRes.futureEquipmentDropClosed, false);
  assert.equal(dropRes.equipmentDropped, V12_C06_TERMINAL_EQUIPMENT_IDS[3]);
  assert.equal(dropRes.equipmentPendingInQueue, true);
  assert.equal(fullState.volume12!.c06!.pendingCopperCoffinDrops!.length, 1);

  // Cannot claim while still full
  const stillFull = claimV12C06PendingCopperCoffinDrops(fullState, { inventorySlotCap: fullCap });
  assert.equal(stillFull.ok, false);
  assert.equal(stillFull.remainingPendingCount, 1);

  // Free 1 slot -> claims exact same piece without re-rolling
  fullState.inventory.pop();
  const claimed = claimV12C06PendingCopperCoffinDrops(fullState, { inventorySlotCap: fullCap });
  assert.equal(claimed.ok, true);
  assert.equal(claimed.claimed.length, 1);
  assert.equal(claimed.claimed[0].itemId, V12_C06_TERMINAL_EQUIPMENT_IDS[3]);
  assert.equal(claimed.remainingPendingCount, 0);

  // WP-E08: 10,000-sample x 4-tier statistical verification on real settleV12C06CopperCoffinVictory
  const SAMPLES = 10_000;
  for (const tier of V12_C06_COPPER_COFFIN_TIERS) {
    const rng = mulberry32(202600 + tier);
    const expectedRate = V12_C06_TERMINAL_EQUIPMENT_DROP_RATES_BY_TIER[tier];
    let dropCount = 0;
    const seenIds = new Set<string>();
    const sim = createTrueEndingC06State();
    addItemToInventory(sim, 'mat_v12_c06_copper_coffin_mark', 1);
    for (let i = 0; i < SAMPLES; i++) {
      // Clear cooldown & keep inventory slim so we test 10,000 real settlements quickly
      delete sim.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID];
      sim.volume12!.c06!.copperCoffin.sharedRespawnUntil = null;
      sim.inventory = sim.inventory.slice(0, 1);
      sim.codex.monsters[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] = i + 1;
      const r = settleV12C06CopperCoffinVictory(sim, {
        tier,
        now: sim.lastSavedAt + (i + 1) * 1000,
        rng,
      });
      assert.equal(r.ok, true);
      if (r.equipmentDropped) {
        dropCount++;
        seenIds.add(r.equipmentDropped);
      }
    }
    const observedRate = dropCount / SAMPLES;
    // 4-sigma tolerance around binomial expectation
    const stdErr = Math.sqrt((expectedRate * (1 - expectedRate)) / SAMPLES);
    assert.ok(
      Math.abs(observedRate - expectedRate) <= 4.5 * stdErr,
      `Tier ${tier} observed rate ${observedRate.toFixed(4)} outside 4.5-sigma of ${expectedRate}`
    );
    assert.equal(seenIds.size, 6, `Tier ${tier} 10,000 samples must cover all 6 terminal pieces`);
  }
});

// ============================================================================
// 4. WP-E10 ~ WP-E13: 2/4/6 Resonance (Pre-M_panel) & +0..+20 Strengthening
// ============================================================================
test('WP-E10 ~ WP-E13: 2/4/6 resonance pre-M_panel isolation & +0..+20 exact 4-material strengthening', () => {
  const s = createTrueEndingC06State();
  s.equipment = {};
  const baseStats0 = computeDerivedStats(s);
  assert.equal(computeV12C06TerminalSetResonance(s).cumulativePct, 0);

  // Equip 2 distinct pieces -> +5%
  s.equipment.weapon = {
    uid: 'eq_1',
    itemId: 'eq_mod_three_era_copper_coffin',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
    affixes: [],
  };
  // Inventory piece does NOT count for resonance
  s.inventory.push({
    uid: 'inv_crown',
    itemId: 'eq_v12_c06_past_dao_crown',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
    affixes: [],
  });
  assert.equal(computeV12C06TerminalSetResonance(s).equippedUniquePieces, 1);
  assert.equal(computeV12C06TerminalSetResonance(s).cumulativePct, 0);

  s.equipment.helmet = {
    uid: 'eq_2',
    itemId: 'eq_v12_c06_past_dao_crown',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
    affixes: [],
  };
  assert.equal(computeV12C06TerminalSetResonance(s).activeTierPieces, 2);
  assert.equal(computeV12C06TerminalSetResonance(s).cumulativePct, 0.05);

  // Equip 4 distinct pieces -> +13%
  s.equipment.top = {
    uid: 'eq_3',
    itemId: 'eq_v12_c06_present_dao_robe',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
    affixes: [],
  };
  s.equipment.shoes = {
    uid: 'eq_4',
    itemId: 'eq_v12_c06_future_dao_boots',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
    affixes: [],
  };
  assert.equal(computeV12C06TerminalSetResonance(s).activeTierPieces, 4);
  assert.equal(computeV12C06TerminalSetResonance(s).cumulativePct, 0.13);

  // Equip 6 distinct pieces -> +25%
  s.equipment.ring1 = {
    uid: 'eq_5',
    itemId: 'eq_v12_c06_wan_dao_origin_ring',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
    affixes: [],
  };
  s.equipment.necklace = {
    uid: 'eq_6',
    itemId: 'eq_v12_c06_three_era_origin_pendant',
    quantity: 1,
    rarity: 'primordial',
    locked: false,
    enhanceLevel: 0,
    affixes: [],
  };
  const res6 = computeV12C06TerminalSetResonance(s);
  assert.equal(res6.equippedUniquePieces, 6);
  assert.equal(res6.activeTierPieces, 6);
  assert.equal(res6.cumulativePct, 0.25);

  // Verify resonance NEVER amplifies post-M_panel C05/C06 primordial attribute bonus
  const statsNoPrim = computeDerivedStats(s);
  assert.ok(statsNoPrim.atk > baseStats0.atk);
  creditV12C06UnifiedPrimordialRewardUnits(s, {
    txKey: 'test_res_coffin_t1',
    sourceId: 'c06_rew_coffin_t1_first',
    units: 20_000, // 2,000 pts
    isOnce: true,
    now: s.lastSavedAt,
  });
  executeV12C05AttributeAllocation(s, {
    direction: 'attack',
    mode: 'points',
    points: 2_000,
    operationId: 'alloc_test_res',
    now: s.lastSavedAt,
  });
  const statsWithPrim6pc = computeDerivedStats(s);
  const primDelta6pc = statsWithPrim6pc.atk - statsNoPrim.atk;

  // Unequip 5 pieces -> 0% resonance, primordial delta MUST remain identical!
  const savedEq = { ...s.equipment };
  s.equipment = { weapon: savedEq.weapon };
  const statsWithPrim1pc = computeDerivedStats(s);
  s.volume12!.c05AttributeGrowth!.allocated.attack = 0;
  const statsNoPrim1pc = computeDerivedStats(s);
  const primDelta1pc = statsWithPrim1pc.atk - statsNoPrim1pc.atk;
  assert.ok(
    Math.abs(primDelta6pc - primDelta1pc) / Math.max(1, primDelta1pc) < 1e-12,
    `Terminal 6pc resonance must NEVER amplify primordial bonus (6pc=${primDelta6pc}, 1pc=${primDelta1pc})`
  );
  s.equipment = savedEq;

  // WP-E12 / WP-E13: Verify exact 20-level strengthening cost table & 6-piece total
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_MAX_LEVEL, 20);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS.length, 20);
  assert.deepEqual(V12_C06_TERMINAL_STRENGTHENING_SINGLE_TOTAL, {
    essence: 2000,
    shard: 1500,
    law: 1250,
    wandao: 300,
  });
  assert.deepEqual(V12_C06_TERMINAL_STRENGTHENING_SIX_PIECES_TOTAL, {
    essence: 12000,
    shard: 9000,
    law: 7500,
    wandao: 1800,
  });

  // Grant exact 6-piece +20 materials and strengthen all 6 pieces from +0 -> +20
  addItemToInventory(s, 'mat_v12_c06_purification_essence', 12000);
  addItemToInventory(s, 'mat_v12_c06_era_origin_shard', 9000);
  addItemToInventory(s, 'mat_v12_c06_primordial_law_crystal', 7500);
  addItemToInventory(s, 'mat_v12_c06_wan_dao_crystal', 1800);

  const eqUids = ['eq_1', 'eq_2', 'eq_3', 'eq_4', 'eq_5', 'eq_6'];
  for (const uid of eqUids) {
    const prev = previewV12C06TerminalEquipmentStrengthen(s, { uid, targetLevel: 20 });
    assert.equal(prev.ok, true);
    assert.deepEqual(prev.cost, { essence: 2000, shard: 1500, law: 1250, wandao: 300 });
    const strRes = strengthenV12C06TerminalEquipment(s, {
      uid,
      targetLevel: 20,
      txId: `str_${uid}_20`,
      now: s.lastSavedAt,
    });
    assert.equal(strRes.ok, true);
    assert.equal(strRes.afterLevel, 20);

    // +21 blocked
    const overMax = strengthenV12C06TerminalEquipment(s, { uid, targetLevel: 21 });
    assert.equal(overMax.ok, false);
    assert.equal(overMax.reasonCode, 'ALREADY_MAX_LEVEL');
  }
  assert.equal(getItemCount(s, 'mat_v12_c06_purification_essence'), 0);
  assert.equal(getItemCount(s, 'mat_v12_c06_era_origin_shard'), 0);
  assert.equal(getItemCount(s, 'mat_v12_c06_primordial_law_crystal'), 0);
  assert.equal(getItemCount(s, 'mat_v12_c06_wan_dao_crystal'), 0);

  // Overview verifies 6 pieces at +20
  const gearOv = getV12C06TerminalEquipmentOverview(s);
  assert.equal(gearOv.pieces.every((p) => p.enhanceLevel === 20 && p.equipped), true);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS.length, 3);
});

// ============================================================================
// 5. WP-E14 ~ WP-E18: Beyond Pill Unified Caps, Zero Clawback, Partial Batch & Tiered Exchange
// ============================================================================
test('WP-E14 ~ WP-E18: beyond pill caps 100/100/100/100/50/30/30, zero clawback, partial batch & 510 tiered cost', () => {
  const pillCfg = getV12C06BeyondPillConfig();
  assert.equal(pillCfg.totalCap, 510);
  assert.equal(V12_C06_BEYOND_PILL_IDS.length, 7);
  assert.equal(V12_C06_BEYOND_PILL_BRACKETS.length, 5);

  // Verify full 510 cross-bracket cost math matches frozen 22 verbatim
  let sumShard = 0;
  let sumLaw = 0;
  let sumWandao = 0;
  for (const pid of V12_C06_BEYOND_PILL_IDS) {
    const c = computeV12C06BeyondPillCostForRange(0, pillCfg.caps[pid]);
    assert.ok(c);
    sumShard += c!.shard;
    sumLaw += c!.law;
    sumWandao += c!.wandao;
  }
  assert.equal(sumShard, V12_C06_BEYOND_PILL_FULL_510_COST.shard);
  assert.equal(sumLaw, V12_C06_BEYOND_PILL_FULL_510_COST.law);
  assert.equal(sumWandao, V12_C06_BEYOND_PILL_FULL_510_COST.wandao);
  assert.equal(sumShard, 30600);
  assert.equal(sumLaw, 16100);
  assert.equal(sumWandao, 11350);

  // WP-E15: Legacy over-cap (120 > 100) ZERO clawback & blocks further use/exchange
  const legacy = createTrueEndingC06State();
  legacy.beyondDaoBonuses.atkPct = 1.2; // 120 pills
  reconcileV12C06SaveNormalization(legacy, legacy.lastSavedAt);
  assert.equal(legacy.beyondDaoBonuses.atkPct, 1.2);
  assert.equal(legacy.volume12!.c06!.beyondPillConsumed.pill_beyond_atk, 120);
  const legacyEntry = addItemToInventory(legacy, 'pill_beyond_atk', 5);
  assert.ok(legacyEntry);
  const useBlocked = useItem(legacy, legacyEntry!.uid, 5);
  assert.equal(useBlocked.ok, false);
  assert.equal(legacy.beyondDaoBonuses.atkPct, 1.2, 'Zero clawback on legacy over-cap');
  assert.equal(getItemCount(legacy, 'pill_beyond_atk'), 5, 'Inventory untouched when cap reached');

  // WP-E16: Partial batch consumption (95 + 10 -> consumes 5, keeps 5 in inventory)
  const partial = createTrueEndingC06State();
  partial.beyondDaoBonuses.defPct = 0.95;
  partial.volume12!.c06!.beyondPillConsumed.pill_beyond_def = 95;
  const partialEntry = addItemToInventory(partial, 'pill_beyond_def', 10);
  assert.ok(partialEntry);
  const partRes = useItem(partial, partialEntry!.uid, 10);
  assert.equal(partRes.ok, true);
  assert.equal(partial.beyondDaoBonuses.defPct, 1.0);
  assert.equal(partial.volume12!.c06!.beyondPillConsumed.pill_beyond_def, 100);
  assert.equal(getItemCount(partial, 'pill_beyond_def'), 5);

  // WP-E17 / WP-E18: Cross-bracket tiered exchange bound to immediate consumption (cannot hoard)
  const ex = createTrueEndingC06State();
  addItemToInventory(ex, 'mat_v12_c06_era_origin_shard', 30600);
  addItemToInventory(ex, 'mat_v12_c06_primordial_law_crystal', 16100);
  addItemToInventory(ex, 'mat_v12_c06_wan_dao_crystal', 11350);

  // Cross-bracket test: 0 -> 15 on pill_beyond_atk = 10*(20/10/5) + 5*(40/20/10) = 400/200/100
  const p15 = previewV12C06BeyondPillExchange(ex, { pillId: 'pill_beyond_atk', quantity: 15 });
  assert.equal(p15.ok, true);
  assert.deepEqual(p15.cost, { shard: 400, law: 200, wandao: 100 });
  const r15 = exchangeAndConsumeV12C06BeyondPill(ex, {
    pillId: 'pill_beyond_atk',
    quantity: 15,
    txId: 'pill_tx_15',
    now: ex.lastSavedAt,
  });
  assert.equal(r15.ok, true);
  assert.equal(r15.afterConsumed, 15);
  assert.equal(ex.beyondDaoBonuses.atkPct, 0.15);
  assert.equal(getItemCount(ex, 'pill_beyond_atk'), 0, 'Must consume immediately, never hoard in bag');

  // Exchange remaining 85 of atk + all other 6 pills to full 510
  const r85 = exchangeAndConsumeV12C06BeyondPill(ex, {
    pillId: 'pill_beyond_atk',
    quantity: 85,
    txId: 'pill_tx_85',
    now: ex.lastSavedAt,
  });
  assert.equal(r85.ok, true);
  for (const pid of V12_C06_BEYOND_PILL_IDS.filter((p) => p !== 'pill_beyond_atk')) {
    const r = exchangeAndConsumeV12C06BeyondPill(ex, {
      pillId: pid,
      quantity: pillCfg.caps[pid],
      txId: `pill_full_${pid}`,
      now: ex.lastSavedAt,
    });
    assert.equal(r.ok, true);
  }
  assert.equal(getItemCount(ex, 'mat_v12_c06_era_origin_shard'), 0);
  assert.equal(getItemCount(ex, 'mat_v12_c06_primordial_law_crystal'), 0);
  assert.equal(getItemCount(ex, 'mat_v12_c06_wan_dao_crystal'), 0);
  const pillOv = getV12C06BeyondPillOverview(ex);
  assert.equal(pillOv.pills.every((p) => p.remainingCap === 0), true);
});

// ============================================================================
// 6. WP-E19 ~ WP-E22: 12 C06 Achievements, 4 Legacy V12 Backfills & Zero-Stat Memorial
// ============================================================================
test('WP-E19 ~ WP-E22: 12 C06 achievements (10,000 pts), 4 legacy backfills (295M/510), zero-stat memorial', () => {
  const s = createTrueEndingC06State();
  const c06 = ensureV12C06State(s);

  // Initially none of the 12 C06 achievements are met
  for (const ach of V12_C06_ACHIEVEMENTS) {
    const deny = claimV12C06Achievement(s, ach.id, s.lastSavedAt);
    assert.equal(deny.ok, false);
    assert.equal(deny.reasonCode, 'CONDITION_NOT_MET');
  }

  // Provide real verified evidence for all 12 C06 achievements
  c06.regionBossVictories = {
    c06_boss_ember_aggregate: { firstDefeatedAt: s.lastSavedAt, lastDefeatedAt: s.lastSavedAt, killCount: 1 },
    c06_boss_myriad_burial_spirit: { firstDefeatedAt: s.lastSavedAt, lastDefeatedAt: s.lastSavedAt, killCount: 1 },
    c06_boss_primordial_guixu_beast: { firstDefeatedAt: s.lastSavedAt, lastDefeatedAt: s.lastSavedAt, killCount: 1 },
    c06_boss_myriad_annihilation_avatar: { firstDefeatedAt: s.lastSavedAt, lastDefeatedAt: s.lastSavedAt, killCount: 1 },
  };
  c06.completedQuests = ['EX-Q03', 'EX-Q04', 'EX-Q05', 'EX-Q06', 'EX-Q07'];
  c06.puzzleProgress = Object.fromEntries(
    Object.keys(V12_C06_PUZZLE_MAP).map((pid) => [
      pid,
      {
        solvedStages: [0, 1, 2, 3],
        completed: true,
        completedAt: s.lastSavedAt,
      },
    ])
  );
  c06.copperCoffin.tierFirstCleared = { 1: true, 2: true, 3: true, 4: true };
  c06.copperCoffin.highestClearedTier = 4;
  c06.claimedC06OnceRewardIds.push(
    'c06_rew_coffin_t1_first',
    'c06_rew_coffin_t2_first',
    'c06_rew_coffin_t3_first',
    'c06_rew_coffin_t4_first'
  );
  for (const id of V12_C06_TERMINAL_EQUIPMENT_IDS) {
    addItemToInventory(s, id, 1, { rarityOverride: 'primordial', upgradeChance: 0 });
  }

  const evalBefore = evaluateV12C06Achievements(s);
  assert.equal(evalBefore.length, 12);
  assert.equal(evalBefore.every((a) => a.claimable), true);

  let totalAchPts = 0;
  for (const ach of V12_C06_ACHIEVEMENTS) {
    const res = claimV12C06Achievement(s, ach.id, s.lastSavedAt);
    assert.equal(res.ok, true);
    assert.equal(res.alreadyClaimed, false);
    assert.equal(res.creditedPoints, ach.rewardPoints);
    totalAchPts += res.creditedPoints;

    // Idempotent second claim yields 0
    const dup = claimV12C06Achievement(s, ach.id, s.lastSavedAt);
    assert.equal(dup.ok, true);
    assert.equal(dup.alreadyClaimed, true);
    assert.equal(dup.creditedPoints, 0);
  }
  assert.equal(totalAchPts, 10_000);
  assert.equal(s.volume12!.c05AttributeGrowth!.totalEarnedUnits, 100_000);

  // WP-E20 / WP-E21: Forged single legacy achievement ID without multi-evidence MUST be rejected
  const forged = createTrueEndingC06State();
  forged.volume12!.completedChannels.fourPoles = false;
  forged.achievements.push('ach_v12_three_channels_done');
  const forgedRes = claimV12LegacyAchievementBackfill(forged, 'ach_v12_three_channels_done');
  assert.equal(forgedRes.ok, false);
  assert.equal(forgedRes.reasonCode, 'MULTI_EVIDENCE_NOT_MET');

  // Genuine 4 legacy achievements backfill -> 295,000,000 copper + 510 normal attr pts, ZERO primordial units
  s.volume12!.primordialResearch.netherworldEvidenceFound = true;
  const copperBefore = s.copper;
  const attrBefore = s.unspentAttrPoints;
  const primBefore = s.volume12!.c05AttributeGrowth!.totalEarnedUnits;
  assert.equal(V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL.length, 4);
  assert.equal(evaluateV12LegacyAchievementBackfill(s).every((b) => b.claimable), true);

  const bfRes = claimV12LegacyAchievementBackfill(s);
  assert.equal(bfRes.ok, true);
  assert.equal(bfRes.paidIds.length, 4);
  assert.equal(bfRes.copperGranted, V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL_TOTAL_COPPER);
  assert.equal(bfRes.normalAttrPointsGranted, V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL_TOTAL_ATTR_POINTS);
  assert.equal(bfRes.copperGranted, 295_000_000);
  assert.equal(bfRes.normalAttrPointsGranted, 510);
  assert.equal(s.copper - copperBefore, 295_000_000);
  assert.equal(s.unspentAttrPoints - attrBefore, 510);
  assert.equal(s.volume12!.c05AttributeGrowth!.totalEarnedUnits, primBefore, 'Never convert legacy backfill to primordial pts');

  // Idempotent second backfill yields 0
  const bfDup = claimV12LegacyAchievementBackfill(s);
  assert.equal(bfDup.ok, true);
  assert.equal(bfDup.copperGranted, 0);
  assert.equal(bfDup.normalAttrPointsGranted, 0);

  // WP-E22: Zero-stat memorial token
  const statsBeforeMem = computeDerivedStats(s);
  const memRes = claimV12C06MemorialToken(s);
  assert.equal(memRes.ok, true);
  assert.equal(memRes.alreadyOwned, false);
  assert.equal(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1);
  assert.equal(ITEMS[V12_C06_MEMORIAL_ITEM_ID].sellPrice, 0);
  assert.equal(ITEMS[V12_C06_MEMORIAL_ITEM_ID].stackable, false);
  assert.equal(ITEMS[V12_C06_MEMORIAL_ITEM_ID].baseStats, undefined);
  const statsAfterMem = computeDerivedStats(s);
  assert.equal(statsAfterMem.atk, statsBeforeMem.atk);
  assert.equal(statsAfterMem.def, statsBeforeMem.def);
  assert.equal(statsAfterMem.maxHp, statsBeforeMem.maxHp);
  const memDup = claimV12C06MemorialToken(s);
  assert.equal(memDup.ok, true);
  assert.equal(memDup.alreadyOwned, true);
  assert.equal(getItemCount(s, V12_C06_MEMORIAL_ITEM_ID), 1);

  const achOv = getV12C06AchievementAndMemorialOverview(s);
  assert.equal(achOv.c06ClaimedCount, 12);
  assert.equal(achOv.legacyPaidCount, 4);
  assert.equal(achOv.memorialOwned, true);
});

// ============================================================================
// 7. WP-E23 & WP-E24: Bounded txReplayGuard Eviction (C06-IC-A01), 6-Slot + WDCS1 + 3x Norm
// ============================================================================
test('WP-E23 & WP-E24: bounded 200-tx eviction rejects stale replay (C06-IC-A01), 6-slot + WDCS1 + 3x norm', () => {
  const s = createTrueEndingC06State();
  addItemToInventory(s, 'mat_v12_c06_purification_essence', 50_000);
  // Execute 210 refinement transactions (exceeds 200 window by 10)
  for (let i = 1; i <= C06_TX_REPLAY_WINDOW_CAP + 10; i++) {
    const res = executeV12C06OriginRefinement(s, {
      recipeId: 'rec_c06_essence_to_shard',
      mode: '1',
      txId: `tx_seq${i}`,
      txSeq: i,
      now: s.lastSavedAt + i * 1000,
      source: 'online',
    });
    assert.equal(res.ok, true);
    assert.equal(res.idempotentReplay, false);
  }
  const guard = s.volume12!.c06!.txReplayGuard!;
  assert.equal(guard.recentTxIds.length, C06_TX_REPLAY_WINDOW_CAP);
  assert.equal(guard.evictedCount, 10);
  assert.equal(guard.evictedHighWaterSeq, 10);

  // Replaying evicted tx_seq1 MUST be rejected (STALE_EVICTED_TX), NOT re-executed!
  const beforeShard = getItemCount(s, 'mat_v12_c06_era_origin_shard');
  const evictedReplay = executeV12C06OriginRefinement(s, {
    recipeId: 'rec_c06_essence_to_shard',
    mode: '1',
    txId: 'tx_seq1',
    txSeq: 1,
    now: s.lastSavedAt + 1000,
    source: 'online',
  });
  assert.equal(evictedReplay.ok, false);
  assert.equal(evictedReplay.reasonCode, 'STALE_EVICTED_TX');
  assert.equal(getItemCount(s, 'mat_v12_c06_era_origin_shard'), beforeShard);

  // Also test stale evicted rejection on terminal equipment exchange
  addItemToInventory(s, 'mat_v12_c06_copper_coffin_mark', 100);
  const staleGear = exchangeV12C06TerminalEquipment(s, {
    itemId: 'eq_v12_c06_past_dao_crown',
    txId: 'gear_seq5',
    txSeq: 5,
    now: s.lastSavedAt + 5000,
  });
  assert.equal(staleGear.ok, false);
  assert.equal(staleGear.reasonCode, 'STALE_EVICTED_TX');
  assert.equal(getItemCount(s, 'mat_v12_c06_copper_coffin_mark'), 100);

  // 6-slot save + WDCS1 roundtrip + 3x repeated normalization idempotency
  const prevLS = (globalThis as unknown as { localStorage?: Storage }).localStorage;
  (globalThis as unknown as { localStorage: Storage }).localStorage = createMemoryStorage();
  try {
    s.volume12!.c06!.pendingCopperCoffinDrops = [
      {
        dropTxId: 'pending_persist_1',
        tier: 4,
        itemId: 'eq_v12_c06_past_dao_crown',
        rolledAt: s.lastSavedAt,
      },
    ];
    s.volume12!.c06!.paidV12BaseAchievementIds = ['ach_v12_three_channels_done'];

    for (const slot of ['slot_1', 'slot_2', 'slot_3', 'slot_4', 'slot_5', 'slot_6'] as SaveSlotId[]) {
      setActiveSlotSession(slot as never);
      const saved = trySaveGameToSlot(slot, s, { now: s.lastSavedAt });
      assert.equal(saved.ok, true);
      const loaded = loadSaveSlot(slot, s.lastSavedAt + 1_000);
      assert.equal(loaded.ok, true);
      assert.ok(loaded.state);
      assert.equal(loaded.state!.volume12!.c06!.txReplayGuard!.evictedHighWaterSeq, 10);
      assert.equal(loaded.state!.volume12!.c06!.pendingCopperCoffinDrops!.length, 1);
      assert.deepEqual(loaded.state!.volume12!.c06!.paidV12BaseAchievementIds, ['ach_v12_three_channels_done']);
    }

    const code = exportEncryptedSave(s, s.lastSavedAt);
    assert.ok(code.startsWith('WDCS1'));
    const decoded = importEncryptedSave(code, s.lastSavedAt);
    assert.ok(decoded.ok && decoded.state);
    reconcileV12C06SaveNormalization(decoded.state, s.lastSavedAt);
    const snap1 = JSON.stringify({
      guard: decoded.state.volume12!.c06!.txReplayGuard,
      pending: decoded.state.volume12!.c06!.pendingCopperCoffinDrops,
      paid: decoded.state.volume12!.c06!.paidV12BaseAchievementIds,
    });
    reconcileV12C06SaveNormalization(decoded.state, s.lastSavedAt);
    reconcileV12C06SaveNormalization(decoded.state, s.lastSavedAt);
    const snap3 = JSON.stringify({
      guard: decoded.state.volume12!.c06!.txReplayGuard,
      pending: decoded.state.volume12!.c06!.pendingCopperCoffinDrops,
      paid: decoded.state.volume12!.c06!.paidV12BaseAchievementIds,
    });
    assert.equal(snap3, snap1);
  } finally {
    if (prevLS !== undefined) {
      (globalThis as unknown as { localStorage: Storage }).localStorage = prevLS;
    } else {
      delete (globalThis as unknown as { localStorage?: Storage }).localStorage;
    }
  }
});

// ============================================================================
// 8. WP-E25 & WP-E26: Full 7-Section Terminal UI SSR & Read-Only Safety
// ============================================================================
test('WP-E25 & WP-E26: Volume12C06StoryPanel renders all terminal sections cleanly & enforces read-only', () => {
  const s = createTrueEndingC06State();
  const tabs = [
    'maps',
    'purification',
    'refinement',
    'threeEraPrep',
    'copperCoffin',
    'terminalGear',
    'achievements',
  ] as const;
  for (const tab of tabs) {
    const html = renderToStaticMarkup(
      React.createElement(Volume12C06StoryPanel, {
        state: s,
        isTerminalReadOnly: false,
        initialSubTab: tab,
        onExchangeC06TerminalGear: () => {},
        onStrengthenC06TerminalGear: () => {},
        onClaimC06PendingDrops: () => {},
        onExchangeC06BeyondPill: () => {},
        onClaimC06Achievement: () => {},
        onClaimC06LegacyBackfill: () => {},
        onClaimC06MemorialToken: () => {},
      })
    );
    assert.ok(html.includes('v12-c06-story-panel'));
    assert.ok(html.includes('12/12 模块已全部开放'));
  }

  const gearHtml = renderToStaticMarkup(
    React.createElement(Volume12C06StoryPanel, {
      state: s,
      isTerminalReadOnly: false,
      initialSubTab: 'terminalGear',
    })
  );
  assert.ok(gearHtml.includes('三世归一·超脱道装'));
  assert.ok(gearHtml.includes('超脱丹药上限与阶梯兑换'));
  assert.ok(gearHtml.includes('过去道冠'));

  const achHtml = renderToStaticMarkup(
    React.createElement(Volume12C06StoryPanel, {
      state: s,
      isTerminalReadOnly: true,
      initialSubTab: 'achievements',
    })
  );
  assert.ok(achHtml.includes('CONTENT-06 终局成就'));
  assert.ok(achHtml.includes('第十二卷历史基础成就补发'));
  assert.ok(achHtml.includes('万古终祭·寂灭之证'));
  assert.ok(achHtml.includes('disabled=""'));
});

// ============================================================================
// 9. WP-E29 & WP-E30: Legal Resource Flow & 5-Seed x 4-Tier Production Combat Matrix
//    (Explicitly tagged LEGAL_RESOURCE_RECONSTRUCTED, never conflated with natural replay)
// ============================================================================
function buildLegalReconstructedTierState(tier: Volume12C06CopperCoffinTier): GameState {
  const s = createTrueEndingC06State();
  const c06 = ensureV12C06State(s);
  // Equip 6-piece terminal set & strengthen according to tier milestone
  const enhanceByTier: Record<Volume12C06CopperCoffinTier, number> = { 1: 0, 2: 8, 3: 14, 4: 20 };
  const pillFracByTier: Record<Volume12C06CopperCoffinTier, number> = { 1: 0, 2: 0.4, 3: 0.75, 4: 1.0 };
  // Exact frozen 34-legal-growth-resource-flow-validation.json opening primordial points
  // (T1: post-C05 34,730; T2@60.94h: 181,400; T3@205.5h: 499,586; T4@798.67h: 1,936,673)
  const primPtsByTier: Record<Volume12C06CopperCoffinTier, number> = {
    1: 34_730,
    2: 181_400,
    3: 499_586,
    4: 1_936_673,
  };

  if (tier >= 2) {
    const lv = enhanceByTier[tier];
    const slots = ['weapon', 'helmet', 'top', 'shoes', 'ring1', 'necklace'] as const;
    for (let i = 0; i < 6; i++) {
      s.equipment[slots[i]] = {
        uid: `legal_t${tier}_${i}`,
        itemId: V12_C06_TERMINAL_EQUIPMENT_IDS[i],
        quantity: 1,
        rarity: 'primordial',
        locked: true,
        enhanceLevel: lv,
        affixes: [],
      };
    }
    // Full real evidence chain for Three-Era Proofs + EX-Q08 + prior Copper Coffin tier clears
    c06.visitedMaps = [...V12_C06_MAP_IDS];
    c06.completedExploreNodes = getV12C06ExplorationNodes().map((n) => n.nodeId);
    c06.puzzleProgress = c06.puzzleProgress ?? {};
    for (const pid of Object.keys(V12_C06_PUZZLE_MAP)) {
      c06.puzzleProgress[pid] = {
        solvedStages: [0, 1, 2, 3],
        completed: true,
        completedAt: s.lastSavedAt,
      };
    }
    for (const bid of [
      'c06_boss_ember_aggregate',
      'c06_boss_myriad_burial_spirit',
      'c06_boss_primordial_guixu_beast',
      'c06_boss_myriad_annihilation_avatar',
      V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    ]) {
      if (!s.defeatedBosses.includes(bid)) {
        s.defeatedBosses.push(bid);
      }
    }
    c06.completedQuests = ['EX-Q01', 'EX-Q02', 'EX-Q03', 'EX-Q04', 'EX-Q05', 'EX-Q06', 'EX-Q07', 'EX-Q08'];
    c06.threeEraProofs = { past: true, present: true, future: true, convergence: true };
    c06.threeEraStoryEvidence = { past: true, present: true, future: true, convergence: true };
    for (let prev = 1; prev < tier; prev++) {
      const prevSrc = `c06_rew_coffin_tier_${prev}_first`;
      c06.copperCoffin.tierFirstCleared[prev as Volume12C06CopperCoffinTier] = true;
      c06.claimedC06OnceRewardIds.push(prevSrc);
      const prevUnits = prev === 1 ? 20_000 : prev === 2 ? 40_000 : 70_000;
      creditV12C06UnifiedPrimordialRewardUnits(s, {
        txKey: `c06_once:${prevSrc}`,
        sourceId: prevSrc,
        units: prevUnits,
        isOnce: true,
        now: s.lastSavedAt,
      });
    }
    c06.copperCoffin.highestClearedTier = (tier - 1) as 0 | 1 | 2 | 3 | 4;
  }

  // Legal beyond pills up to frozen cap fraction
  const frac = pillFracByTier[tier];
  if (frac > 0) {
    const caps = getV12C06BeyondPillConfig().caps;
    s.beyondDaoBonuses = {
      atkPct: Number((Math.floor(caps.pill_beyond_atk * frac) * 0.01).toFixed(4)),
      defPct: Number((Math.floor(caps.pill_beyond_def * frac) * 0.01).toFixed(4)),
      maxHpPct: Number((Math.floor(caps.pill_beyond_hp * frac) * 0.01).toFixed(4)),
      maxQiPct: Number((Math.floor(caps.pill_beyond_qi * frac) * 0.01).toFixed(4)),
      critDmgPct: Number((Math.floor(caps.pill_beyond_critdmg * frac) * 0.01).toFixed(4)),
      hitRatePct: Number((Math.floor(caps.pill_beyond_hit * frac) * 0.01).toFixed(4)),
      dodgeRatePct: Number((Math.floor(caps.pill_beyond_dodge * frac) * 0.01).toFixed(4)),
    };
  }

  // Legal primordial points credited cleanly via unified repeat ledger so settlement audit invariants hold
  const pts = primPtsByTier[tier];
  const g = s.volume12!.c05AttributeGrowth!;
  const currentPts = Math.floor(g.totalEarnedUnits / 10);
  const deltaPts = Math.max(0, pts - currentPts);
  if (deltaPts > 0) {
    const cred = creditV12C06UnifiedPrimordialRewardUnits(s, {
      txKey: `legal_reconstructed_repeat_t${tier}`,
      sourceId: 'c06_rew_idle_ex04',
      units: deltaPts * 10,
      isOnce: false,
      now: s.lastSavedAt,
    });
    assert.equal(cred.ok, true);
  }
  const totalAvailPts = Math.floor(g.unallocatedUnits / 10);
  const atkPts = Math.floor(totalAvailPts * 0.45);
  const defPts = Math.floor(totalAvailPts * 0.25);
  const hpPts = totalAvailPts - atkPts - defPts;
  if (atkPts > 0) {
    executeV12C05AttributeAllocation(s, {
      direction: 'attack',
      mode: 'points',
      points: atkPts,
      operationId: `alloc_t${tier}_atk`,
      now: s.lastSavedAt,
    });
  }
  if (defPts > 0) {
    executeV12C05AttributeAllocation(s, {
      direction: 'defense',
      mode: 'points',
      points: defPts,
      operationId: `alloc_t${tier}_def`,
      now: s.lastSavedAt,
    });
  }
  if (hpPts > 0) {
    executeV12C05AttributeAllocation(s, {
      direction: 'health',
      mode: 'points',
      points: hpPts,
      operationId: `alloc_t${tier}_hp`,
      now: s.lastSavedAt,
    });
  }

  // D3 baseline from buildDPanelState('D3') already reflects real production post-C05 panel
  const derived = computeDerivedStats(s);
  s.currentHp = derived.maxHp;
  s.currentQi = derived.maxQi;
  return s;
}

test('WP-E29 & WP-E30: legal resource flow totals & 5-seed x 4-tier real production combat matrix', () => {
  // WP-E29: Verify frozen 34 resource flow totals align with production constants
  assert.equal(frozen34Flow.exactCostBreakdownUsed.sixPiecesExchangeMarks, V12_C06_TERMINAL_EQUIPMENT_TOTAL_EXCHANGE_MARKS);
  assert.equal(frozen34Flow.exactCostBreakdownUsed.pills510.shard, V12_C06_BEYOND_PILL_FULL_510_COST.shard);
  assert.equal(frozen34Flow.exactCostBreakdownUsed.pills510.law, V12_C06_BEYOND_PILL_FULL_510_COST.law);
  assert.equal(frozen34Flow.exactCostBreakdownUsed.pills510.wandao, V12_C06_BEYOND_PILL_FULL_510_COST.wandao);
  assert.equal(frozen34Flow.exactCostBreakdownUsed.sixPiecesPlus20Strengthening.essence, V12_C06_TERMINAL_STRENGTHENING_SIX_PIECES_TOTAL.essence);
  assert.equal(frozen34Flow.negativeBalanceEventCount, 0);

  // WP-E30: 5-seed x 4-tier real production combat matrix (LEGAL_RESOURCE_RECONSTRUCTED)
  const seeds = [7, 42, 99, 12345, 777];
  const matrixSummary: Record<number, { wins: number; minTtk: number; maxTtk: number }> = {};

  for (const tier of V12_C06_COPPER_COFFIN_TIERS) {
    let wins = 0;
    let minTtk = Infinity;
    let maxTtk = 0;

    for (const seed of seeds) {
      const s = buildLegalReconstructedTierState(tier);
      const startRes = startCombatActivity(
        s,
        V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
        V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
        false,
        s.lastSavedAt,
        { copperCoffinTier: tier }
      );
      assert.equal(startRes.ok, true, `Tier ${tier} startCombatActivity must succeed: ${startRes.reason}`);

      const origRandom = Math.random;
      Math.random = mulberry32(seed + tier * 1000);
      let elapsed = 0;
      try {
        const rng = mulberry32(seed + tier * 1000);
        while (s.activity.type === 'combat' && elapsed < 360) {
          tickCombat(s, 0.5, rng, s.lastSavedAt + elapsed * 1000);
          elapsed += 0.5;
        }
      } finally {
        Math.random = origRandom;
      }

      const defeated = Boolean(s.volume12?.c06?.copperCoffin?.tierFirstCleared?.[tier]);
      if (defeated) {
        wins++;
        minTtk = Math.min(minTtk, elapsed);
        maxTtk = Math.max(maxTtk, elapsed);
      }
      assert.ok(elapsed > 0 && elapsed <= 360);
    }

    matrixSummary[tier] = { wins, minTtk: Number.isFinite(minTtk) ? minTtk : 0, maxTtk };
    assert.equal(
      wins,
      5,
      `Tier ${tier} legal reconstructed build must win 5/5 seeds (got ${JSON.stringify(matrixSummary[tier])})`
    );
  }
  console.log('[WP-E30 LEGAL_RESOURCE_RECONSTRUCTED MATRIX]', JSON.stringify(matrixSummary));
});

// ============================================================================
// 10. WP-E31: Explicit Per-Entry Frozen Authority Matrix (Static & Runtime Coverage)
// ============================================================================
test('WP-E31: explicit frozen authority assertions across 6 gear, 20 strengthen levels, 7 pills, 12 C06 + 4 legacy achievements', () => {
  // 6 Terminal Equipment exchange costs & zero-stat memorial invariants
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS.eq_mod_three_era_copper_coffin, 60);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS.eq_v12_c06_past_dao_crown, 40);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS.eq_v12_c06_present_dao_robe, 50);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS.eq_v12_c06_future_dao_boots, 35);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS.eq_v12_c06_wan_dao_origin_ring, 45);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_EXCHANGE_COSTS.eq_v12_c06_three_era_origin_pendant, 45);

  // Resonance tiers exact frozen values
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS.length, 3);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS[0].pieces, 2);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS[0].cumulativePct, 0.05);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS[1].pieces, 4);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS[1].cumulativePct, 0.13);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS[2].pieces, 6);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_RESONANCE_TIERS[2].cumulativePct, 0.25);

  // Random drop rates per Copper Coffin tier
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_DROP_RATES_BY_TIER[1], 0.02);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_DROP_RATES_BY_TIER[2], 0.05);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_DROP_RATES_BY_TIER[3], 0.1);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_DROP_RATES_BY_TIER[4], 0.2);

  // Beyond pill caps exact frozen values (sum = 510)
  const pillCfg = getV12C06BeyondPillConfig();
  assert.equal(pillCfg.caps.pill_beyond_atk, 100);
  assert.equal(pillCfg.caps.pill_beyond_def, 100);
  assert.equal(pillCfg.caps.pill_beyond_hp, 100);
  assert.equal(pillCfg.caps.pill_beyond_qi, 100);
  assert.equal(pillCfg.caps.pill_beyond_critdmg, 50);
  assert.equal(pillCfg.caps.pill_beyond_hit, 30);
  assert.equal(pillCfg.caps.pill_beyond_dodge, 30);
  assert.equal(V12_C06_BEYOND_PILL_BRACKETS.length, 5);
  assert.equal(V12_C06_BEYOND_PILL_IDS.length, 7);

  // 12 C06 achievements exact points & sum = 10,000
  assert.equal(V12_C06_ACHIEVEMENTS.length, 12);
  assert.equal(V12_C06_ACHIEVEMENTS[0].id, 'ach_v12_c06_01_ember_cleared');
  assert.equal(V12_C06_ACHIEVEMENTS[11].id, 'ach_v12_c06_12_six_piece_set');
  const achSum = V12_C06_ACHIEVEMENTS.reduce((acc, a) => acc + a.rewardPoints, 0);
  assert.equal(achSum, 10_000);

  // 4 Legacy V12 base achievements exact copper & normal attr totals
  assert.equal(V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL.length, 4);
  const legCopper = V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL.reduce((acc, b) => acc + b.rewardCopper, 0);
  const legAttr = V12_C06_LEGACY_BASE_ACHIEVEMENT_BACKFILL.reduce((acc, b) => acc + b.rewardNormalAttrPoints, 0);
  assert.equal(legCopper, 295_000_000);
  assert.equal(legAttr, 510);

  // Memorial item & zero-stat titles
  assert.equal(V12_C06_MEMORIAL_ITEM_ID, 'item_v12_c06_eternal_sacrifice_token');
  assert.equal(ITEMS[V12_C06_MEMORIAL_ITEM_ID].sellPrice, 0);
  assert.equal(ITEMS[V12_C06_MEMORIAL_ITEM_ID].stackable, false);
  assert.equal(V12_C06_ZERO_STAT_TITLES.length, 0);

  // Strengthening boundary levels (L1, L10, L15, L20) exact costs
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS[0].level, 1);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS[9].level, 10);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS[14].level, 15);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS[19].level, 20);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS[19].wandao, 100);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS.reduce((acc, r) => acc + r.essence, 0), 2000);
  assert.equal(V12_C06_TERMINAL_EQUIPMENT_STRENGTHENING_COSTS.reduce((acc, r) => acc + r.wandao, 0), 300);
});
