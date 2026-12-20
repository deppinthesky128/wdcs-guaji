// Stage XII-CONTENT-06-IMPL-A (WP-A04 ~ WP-A16):
// Production C06 Maps DAG, 88 Exploration Nodes (32 main / 24 side / 16 hidden / 16 repeat),
// 8 Main Quests, 12 Side Quests, 8 Puzzles (32 stages / 128 options), 5 Materials,
// 176-row Unified Reward Registry, Atomic Unified C05 Primordial Ledger Settlement,
// and Single Activity Slot + Inventory Transaction Safety.

import type {
  ExplorationNodeDefinition,
  GameState,
  PuzzleDefinition,
  Volume12C06CopperCoffinPrepMultipliers,
  Volume12C06CopperCoffinPrepSnapshot,
  Volume12C06CopperCoffinTier,
  Volume12C06MapCode,
  Volume12C06MapId,
  Volume12C06ModuleKey,
  Volume12C06PurificationZoneId,
  Volume12C06RefinementTxRecord,
  Volume12C06RegionBossId,
  Volume12C06State,
  Volume12C06ThreeEraProofs,
  Volume12C06ThreeEraStoryEvidence,
} from '../types';
import {
  V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
  V12_C06_COPPER_COFFIN_TIER_GATES,
  V12_C06_COPPER_COFFIN_TIER_MECHS,
  V12_C06_COPPER_COFFIN_TIER_REWARDS,
  V12_C06_COPPER_COFFIN_TIER_STATS,
  V12_C06_COPPER_COFFIN_TIERS,
  V12_C06_INTEGER_SETTLEMENT_AUTHORITY,
  V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
  V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
  V12_C06_MAIN_QUEST_MAP,
  V12_C06_MAP_CODE_TO_ID,
  V12_C06_MAP_DESCRIPTOR_MAP,
  V12_C06_MAP_IDS,
  V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY,
  V12_C06_NODE_MAP,
  V12_C06_ORIGIN_REFINEMENT_RECIPE_MAP,
  V12_C06_ORIGIN_REFINEMENT_RECIPES,
  V12_C06_PERMANENTLY_PROTECTED_ITEM_IDS,
  V12_C06_PERMANENTLY_PROTECTED_ITEM_SET,
  V12_C06_PURIFICATION_IDLE_TIERS,
  V12_C06_PUZZLE_MAP,
  V12_C06_REGION_BOSS_IDS,
  V12_C06_REGION_BOSS_MECH_MAP,
  V12_C06_REGION_BOSS_ZONE_MAP,
  V12_C06_RESIDUAL_ENEMY_IDS,
  V12_C06_RESIDUAL_REWARD_MAP,
  V12_C06_REWARD_ROW_MAP,
  V12_C06_SIDE_QUEST_MAP,
  V12_C06_THREE_ERA_PREP_AUTHORITY,
  VOLUME12_C06_MONSTERS,
  VOLUME12_C06_RUNTIME_NODE_MAP,
  VOLUME12_C06_RUNTIME_NODES,
  VOLUME12_C06_RUNTIME_PUZZLE_MAP,
  VOLUME12_C06_RUNTIME_PUZZLES,
  getV12C06ExplorationNodes,
  getV12C06MainQuests,
  getV12C06Puzzles,
  getV12C06SideQuests,
  getV12C06UnifiedRewardRegistry,
  isV12C06RegionBossId,
  isV12C06ResidualEnemyId,
  validateV12C06MaterialEconomyAmendmentR1,
  type V12C06FrozenRewardRow,
} from '../data/volume12Content06FrozenData';
import { ITEMS } from '../data/items';
import {
  V12_C06_MODULE_WIRING,
  createDefaultV12C06State,
  hasVerifiedV12C06TrueEndingEligibility,
  reconcileV12C06SaveNormalization,
  resolveV12C06ModuleAccess,
} from './volume12Content06State';
import { addItemToInventory, getItemCount, removeItemFromInventory } from './inventorySystem';
import { creditV12C06UnifiedPrimordialRewardUnits } from './volume12PrimordialAttributeSystem';
import { checkGlobalSaveWriteAccess, ensureVolume12State, getDeterministicStateNow } from './volume12System';

export const V12_C06_INVENTORY_SLOT_CAP = 200;

export function ensureV12C06State(state: GameState): Volume12C06State {
  const v12 = ensureVolume12State(state);
  if (!v12.c06) {
    v12.c06 = createDefaultV12C06State();
  }
  return v12.c06;
}

// ============================================================================
// Runtime Exploration & Puzzle Adapters (wired into explorationSystem.ts)
// ============================================================================

export function getV12C06RuntimeNodeDef(nodeId: string): ExplorationNodeDefinition | null {
  return VOLUME12_C06_RUNTIME_NODE_MAP[nodeId] ?? null;
}

export function getV12C06MapRuntimeNewNodeDefs(mapId: string): readonly ExplorationNodeDefinition[] {
  return VOLUME12_C06_RUNTIME_NODES.filter((n) => n.mapId === mapId);
}

export function getV12C06RuntimePuzzleDef(puzzleId: string): PuzzleDefinition | null {
  return VOLUME12_C06_RUNTIME_PUZZLE_MAP[puzzleId] ?? null;
}

export function getV12C06MapRuntimePuzzles(mapId: string): readonly PuzzleDefinition[] {
  return VOLUME12_C06_RUNTIME_PUZZLES.filter((p) => p.mapId === mapId);
}

// ============================================================================
// WP-A13 / WP-A15: 176-Row Unified Reward Registry & Budget Partition
// ============================================================================

export interface V12C06UnifiedRewardEntry extends V12C06FrozenRewardRow {
  module: Volume12C06ModuleKey;
  wiredInBuild: boolean;
  isOnce: boolean;
}

function resolveRewardCategoryModule(category: string): Volume12C06ModuleKey {
  switch (category) {
    case 'c06_explore_main':
    case 'c06_explore_side':
    case 'c06_explore_hidden':
    case 'c06_explore_repeat_first':
    case 'c06_explore_repeat':
    case 'c06_main_quest':
    case 'c06_side_quest':
    case 'c06_puzzle':
      return 'mapAndStory';
    case 'c06_battle_kill':
      return 'purificationBattle';
    case 'c06_purification_boss':
      return 'regionBoss';
    case 'c06_purification_idle':
      return 'purificationIdle';
    case 'c06_copper_coffin_first':
    case 'c06_copper_coffin_mark':
      return 'copperCoffinChallenge';
    case 'c06_achievement':
      return 'achievementBackfill';
    default:
      return 'achievementBackfill';
  }
}

export const V12_C06_UNIFIED_REWARD_REGISTRY: readonly V12C06UnifiedRewardEntry[] = Object.freeze(
  getV12C06UnifiedRewardRegistry().rows.map((row) => {
    const mod = resolveRewardCategoryModule(row.category);
    const entry: V12C06UnifiedRewardEntry = {
      ...row,
      module: mod,
      get wiredInBuild(): boolean {
        return V12_C06_MODULE_WIRING[mod] === true;
      },
      isOnce: row.frequency === 'once',
    };
    return Object.freeze(entry);
  })
);

export const V12_C06_UNIFIED_REWARD_MAP: Readonly<Record<string, V12C06UnifiedRewardEntry>> =
  Object.freeze(Object.fromEntries(V12_C06_UNIFIED_REWARD_REGISTRY.map((r) => [r.sourceId, r])));

/**
 * Determine whether a wired IMPL-A once-reward source is naturally reachable in IMPL-A
 * (i.e. does not depend on unwired IMPL-B regionBoss/purificationBattle or IMPL-D copperCoffinChallenge).
 */
export function isV12C06RewardNaturallyReachableInImplA(row: V12C06UnifiedRewardEntry): boolean {
  if (!row.wiredInBuild) return false;
  if (
    row.category === 'c06_explore_main' ||
    row.category === 'c06_explore_side' ||
    row.category === 'c06_explore_hidden' ||
    row.category === 'c06_explore_repeat_first' ||
    row.category === 'c06_explore_repeat'
  ) {
    const node = V12_C06_NODE_MAP[row.refId];
    return Boolean(node && node.mapCode === 'EX-01');
  }
  if (row.category === 'c06_main_quest') {
    return row.refId === 'EX-Q01';
  }
  if (row.category === 'c06_side_quest') {
    const sq = V12_C06_SIDE_QUEST_MAP[row.refId];
    if (!sq || sq.mapCode !== 'EX-01') return false;
    return !sq.objectives.some((o) => o.targetId.startsWith('c06_mob_') || o.targetId.startsWith('c06_boss_'));
  }
  if (row.category === 'c06_puzzle') {
    const pz = V12_C06_PUZZLE_MAP[row.refId];
    return Boolean(pz && pz.mapCode === 'EX-01');
  }
  return false;
}

export function isV12C06RewardNaturallyReachableInCurrentStage(row: V12C06UnifiedRewardEntry): boolean {
  if (!row.wiredInBuild) return false;
  if (V12_C06_MODULE_WIRING.regionBoss && V12_C06_MODULE_WIRING.purificationBattle) {
    if (row.category === 'c06_main_quest' && row.refId === 'EX-Q08') {
      return V12_C06_MODULE_WIRING.copperCoffinChallenge;
    }
    return true;
  }
  return isV12C06RewardNaturallyReachableInImplA(row);
}

export function getV12C06RewardBudgetPartition() {
  let wiredTotalRows = 0;
  let wiredOnceRows = 0;
  let wiredRepeatRows = 0;
  let wiredOncePoints = 0;

  let naturallyReachableOnceRows = 0;
  let naturallyReachableOncePoints = 0;
  let blockedByUnwiredPrereqOnceRows = 0;
  let blockedByUnwiredPrereqOncePoints = 0;

  let futureReservedTotalRows = 0;
  let futureReservedOnceRows = 0;
  let futureReservedRepeatRows = 0;
  let futureReservedOncePoints = 0;

  for (const row of V12_C06_UNIFIED_REWARD_REGISTRY) {
    if (row.wiredInBuild) {
      wiredTotalRows++;
      if (row.isOnce) {
        wiredOnceRows++;
        wiredOncePoints += row.oneTimePoints;
        if (isV12C06RewardNaturallyReachableInCurrentStage(row)) {
          naturallyReachableOnceRows++;
          naturallyReachableOncePoints += row.oneTimePoints;
        } else {
          blockedByUnwiredPrereqOnceRows++;
          blockedByUnwiredPrereqOncePoints += row.oneTimePoints;
        }
      } else {
        wiredRepeatRows++;
      }
    } else {
      futureReservedTotalRows++;
      if (row.isOnce) {
        futureReservedOnceRows++;
        futureReservedOncePoints += row.oneTimePoints;
      } else {
        futureReservedRepeatRows++;
      }
    }
  }

  return Object.freeze({
    totalRows: V12_C06_UNIFIED_REWARD_REGISTRY.length,
    wiredTotalRows,
    wiredOnceRows,
    wiredRepeatRows,
    wiredOncePoints,
    naturallyReachableOnceRows,
    naturallyReachableOncePoints,
    blockedByUnwiredPrereqOnceRows,
    blockedByUnwiredPrereqOncePoints,
    futureReservedTotalRows,
    futureReservedOnceRows,
    futureReservedRepeatRows,
    futureReservedOncePoints,
    totalOneTimeBudgetPoints:
      naturallyReachableOncePoints + blockedByUnwiredPrereqOncePoints + futureReservedOncePoints,
  });
}

// ============================================================================
// WP-A14 / WP-A16: Atomic Reward & Inventory Transaction Settlement
// ============================================================================

export interface V12C06MaterialGrant {
  itemId: string;
  quantity: number;
}

export interface V12C06RewardSettlementResult {
  ok: boolean;
  sourceId: string;
  txKey: string;
  creditedPoints: number;
  creditedUnits: number;
  materialsGranted: V12C06MaterialGrant[];
  reasonCode: string;
  message: string;
}

function canCommitMaterialBundle(
  state: GameState,
  grants: readonly V12C06MaterialGrant[],
  slotCap = V12_C06_INVENTORY_SLOT_CAP
): { ok: boolean; reason?: string } {
  if (!grants.length) return { ok: true };
  if (!Array.isArray(state.inventory)) {
    return { ok: false, reason: '背包状态异常，无法发放材料奖励。' };
  }
  let neededNewSlots = 0;
  const seenNewItemIds = new Set<string>();
  for (const g of grants) {
    const def = ITEMS[g.itemId];
    if (!def) return { ok: false, reason: `未注册的材料物品：${g.itemId}` };
    if (!Number.isSafeInteger(g.quantity) || g.quantity <= 0) {
      return { ok: false, reason: `材料数量非法：${g.itemId} x${g.quantity}` };
    }
    if (def.stackable) {
      const existing = state.inventory.find((i) => i.itemId === g.itemId);
      const curTotal = getItemCount(state, g.itemId);
      if (g.quantity > Number.MAX_SAFE_INTEGER - curTotal) {
        return { ok: false, reason: `材料堆叠超出安全上限：${def.name}` };
      }
      if (!existing && !seenNewItemIds.has(g.itemId)) {
        seenNewItemIds.add(g.itemId);
        neededNewSlots += 1;
      }
    } else {
      neededNewSlots += g.quantity;
    }
  }
  if (state.inventory.length + neededNewSlots > slotCap) {
    return {
      ok: false,
      reason: `背包栏位已满（当前 ${state.inventory.length}/${slotCap}，需新增 ${neededNewSlots} 格），已中止奖励事务以免丢失材料，请清理背包后重试。`,
    };
  }
  return { ok: true };
}

export function settleV12C06UnifiedRewardSource(
  state: GameState,
  params: {
    sourceId: string;
    txKey: string;
    proofVerified: boolean;
    overrideUnits?: number;
    materialGrants?: readonly V12C06MaterialGrant[];
    inventorySlotCap?: number;
    now?: number;
  }
): V12C06RewardSettlementResult {
  const row = V12_C06_UNIFIED_REWARD_MAP[params.sourceId];
  if (!row) {
    return {
      ok: false,
      sourceId: params.sourceId,
      txKey: params.txKey,
      creditedPoints: 0,
      creditedUnits: 0,
      materialsGranted: [],
      reasonCode: 'UNKNOWN_SOURCE_ID',
      message: `未知 C06 奖励来源：${params.sourceId}`,
    };
  }

  const modPerm = resolveV12C06ModuleAccess(state, row.module);
  if (!modPerm.operationAllowed || !modPerm.settlementAllowed) {
    return {
      ok: false,
      sourceId: params.sourceId,
      txKey: params.txKey,
      creditedPoints: 0,
      creditedUnits: 0,
      materialsGranted: [],
      reasonCode: modPerm.denialCode,
      message: modPerm.reason,
    };
  }

  if (!params.proofVerified) {
    return {
      ok: false,
      sourceId: params.sourceId,
      txKey: params.txKey,
      creditedPoints: 0,
      creditedUnits: 0,
      materialsGranted: [],
      reasonCode: 'MISSING_SOURCE_PROOF',
      message: `缺少奖励来源 ${params.sourceId} 的真实完成证据，已拒绝结算。`,
    };
  }

  const units =
    typeof params.overrideUnits === 'number' &&
    Number.isSafeInteger(params.overrideUnits) &&
    params.overrideUnits > 0
      ? params.overrideUnits
      : row.isOnce
        ? row.oneTimeUnits
        : row.repeatUnitsPerCompletion;
  const grants = params.materialGrants ?? [];

  // Pre-validate inventory BEFORE mutating unified ledger so combined tx is strictly atomic!
  const invCheck = canCommitMaterialBundle(
    state,
    grants,
    params.inventorySlotCap ?? V12_C06_INVENTORY_SLOT_CAP
  );
  if (!invCheck.ok) {
    return {
      ok: false,
      sourceId: params.sourceId,
      txKey: params.txKey,
      creditedPoints: 0,
      creditedUnits: 0,
      materialsGranted: [],
      reasonCode: 'INVENTORY_FULL_OR_INVALID',
      message: invCheck.reason ?? '背包校验失败，奖励事务已完整回滚。',
    };
  }

  // Credit unified C05 primordial attribute ledger atomically
  const creditRes = creditV12C06UnifiedPrimordialRewardUnits(state, {
    txKey: params.txKey,
    sourceId: row.sourceId,
    units,
    isOnce: row.isOnce,
    now: params.now,
  });
  if (!creditRes.ok) {
    return {
      ok: false,
      sourceId: params.sourceId,
      txKey: params.txKey,
      creditedPoints: 0,
      creditedUnits: 0,
      materialsGranted: [],
      reasonCode: creditRes.reasonCode,
      message: creditRes.message,
    };
  }

  // Commit pre-validated material grants via production inventorySystem
  const granted: V12C06MaterialGrant[] = [];
  for (const g of grants) {
    const added = addItemToInventory(state, g.itemId, g.quantity);
    if (added) {
      granted.push({ itemId: g.itemId, quantity: g.quantity });
    }
  }

  return {
    ok: true,
    sourceId: row.sourceId,
    txKey: params.txKey,
    creditedPoints: creditRes.creditedPoints,
    creditedUnits: creditRes.creditedUnits,
    materialsGranted: granted,
    reasonCode: 'SETTLED',
    message: `已结算 ${row.sourceId}：本源属性 +${creditRes.creditedPoints} 点${
      granted.length > 0 ? `，并获得 ${granted.length} 项材料奖励` : ''
    }。`,
  };
}

// ============================================================================
// WP-A05: Map DAG Access & Travel
// ============================================================================

export interface V12C06MapAccessStatus {
  mapId: Volume12C06MapId;
  mapCode: Volume12C06MapCode;
  name: string;
  registered: boolean;
  unlocked: boolean;
  reachableInCurrentStage: boolean;
  blockedByUnwiredModule: boolean;
  missingPrereqs: string[];
  reason: string;
}

export function evaluateV12C06MapAccess(
  state: GameState,
  mapId: Volume12C06MapId
): V12C06MapAccessStatus {
  const desc = V12_C06_MAP_DESCRIPTOR_MAP[mapId];
  const modPerm = resolveV12C06ModuleAccess(state, 'mapAndStory');
  const missingPrereqs: string[] = [];
  let blockedByUnwiredModule = false;

  if (!modPerm.operationAllowed) {
    return {
      mapId,
      mapCode: desc.code,
      name: desc.name,
      registered: true,
      unlocked: false,
      reachableInCurrentStage: false,
      blockedByUnwiredModule: modPerm.denialCode === 'MODULE_NOT_WIRED',
      missingPrereqs: ['v12_true_ending_shatter_origin'],
      reason: modPerm.reason,
    };
  }

  const c06 = state.volume12?.c06;
  const completedQuests = new Set(c06?.completedQuests ?? []);
  const defeatedBosses = new Set(state.defeatedBosses ?? []);

  for (const pre of desc.entryPrerequisites) {
    if (pre === 'v12_true_ending_shatter_origin') continue;
    if (pre.startsWith('boss_defeat:')) {
      const bossId = pre.slice('boss_defeat:'.length);
      if (!defeatedBosses.has(bossId)) {
        missingPrereqs.push(pre);
        if (!V12_C06_MODULE_WIRING.regionBoss) {
          blockedByUnwiredModule = true;
        }
      }
    } else if (pre.startsWith('quest_complete:')) {
      const qId = pre.slice('quest_complete:'.length);
      if (!completedQuests.has(qId)) {
        missingPrereqs.push(pre);
        // EX-Q02/EX-Q03 depend on c06_boss_ember_aggregate which is unwired until IMPL-B
        if (!V12_C06_MODULE_WIRING.regionBoss && (qId === 'EX-Q02' || qId === 'EX-Q03')) {
          blockedByUnwiredModule = true;
        }
      }
    }
  }

  const unlocked = missingPrereqs.length === 0;
  const reason = unlocked
    ? mapId === 'map_v12_c06_exb01_copper_coffin_arena'
      ? '已可凭真结局资格进入三世铜棺终极试炼场（剧情访问已开放；铜棺四档战斗待 IMPL-D 开放）。'
      : `已满足进入【${desc.code} ${desc.name}】的全部前置条件。`
    : blockedByUnwiredModule
      ? `【${desc.code} ${desc.name}】前置依赖尚未接线的净化区域首领模块（IMPL-B 待开放），缺失前置：${missingPrereqs.join(', ')}。`
      : `【${desc.code} ${desc.name}】尚未满足进入前置：${missingPrereqs.join(', ')}。`;

  return {
    mapId,
    mapCode: desc.code,
    name: desc.name,
    registered: true,
    unlocked,
    reachableInCurrentStage: unlocked,
    blockedByUnwiredModule,
    missingPrereqs,
    reason,
  };
}

export function getV12C06MapsOverview(state: GameState): V12C06MapAccessStatus[] {
  return V12_C06_MAP_IDS.map((id) => evaluateV12C06MapAccess(state, id));
}

export function travelToV12C06Map(
  state: GameState,
  mapId: Volume12C06MapId,
  now?: number
): { ok: boolean; reason: string } {
  const ts = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '前往 C06 终局地图');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason ?? '当前存档只读保护中，禁止切换地图。' };
  }
  const access = evaluateV12C06MapAccess(state, mapId);
  if (!access.unlocked) {
    return { ok: false, reason: access.reason };
  }
  const c06 = ensureV12C06State(state);
  if (!c06.unlockedMaps.includes(mapId)) {
    c06.unlockedMaps.push(mapId);
  }
  if (!state.unlockedMaps.includes(mapId)) {
    state.unlockedMaps.push(mapId);
  }
  c06.visitedMaps = c06.visitedMaps ?? [];
  if (!c06.visitedMaps.includes(mapId)) {
    c06.visitedMaps.push(mapId);
  }
  state.currentMapId = mapId;
  return { ok: true, reason: `已抵达【${access.mapCode} ${access.name}】。` };
}

// ============================================================================
// WP-A06 / WP-A07: 88 Exploration Nodes, 16 Hidden Nodes, 16 Repeat Nodes
// ============================================================================

function checkNodePrerequisites(
  state: GameState,
  nodeId: string
): { ok: boolean; missing: string[]; reason?: string } {
  const node = V12_C06_NODE_MAP[nodeId];
  if (!node) return { ok: false, missing: ['unknown_node'], reason: `未知探索节点：${nodeId}` };

  const mapAccess = evaluateV12C06MapAccess(state, node.mapId);
  if (!mapAccess.unlocked) {
    return { ok: false, missing: [`map_access:${node.mapCode}`], reason: mapAccess.reason };
  }

  const c06 = state.volume12?.c06;
  const completedNodes = new Set(c06?.completedExploreNodes ?? []);
  const completedQuests = new Set(c06?.completedQuests ?? []);
  const missing: string[] = [];

  for (const pre of node.legalPrerequisites) {
    if (pre.startsWith('map_access:')) continue;
    if (pre.startsWith('node_complete:')) {
      const reqNode = pre.slice('node_complete:'.length);
      if (!completedNodes.has(reqNode)) missing.push(pre);
    } else if (pre.startsWith('quest_complete:')) {
      const reqQ = pre.slice('quest_complete:'.length);
      if (!completedQuests.has(reqQ)) missing.push(pre);
    }
  }

  if (missing.length > 0) {
    return { ok: false, missing, reason: `探索节点【${node.name}】前置未满足：${missing.join(', ')}` };
  }
  return { ok: true, missing: [] };
}

export function discoverV12C06HiddenNode(
  state: GameState,
  nodeId: string,
  now?: number
): { ok: boolean; alreadyDiscovered: boolean; reason: string } {
  const ts = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '发现 C06 隐藏探索节点');
  if (!writeGate.allowed) {
    return { ok: false, alreadyDiscovered: false, reason: writeGate.reason ?? '存档只读保护中。' };
  }
  const node = V12_C06_NODE_MAP[nodeId];
  if (!node || node.nodeCategory !== 'hidden') {
    return { ok: false, alreadyDiscovered: false, reason: `非有效隐藏探索节点：${nodeId}` };
  }
  const prereq = checkNodePrerequisites(state, nodeId);
  if (!prereq.ok) {
    return { ok: false, alreadyDiscovered: false, reason: prereq.reason ?? '隐藏节点发现条件未满足。' };
  }
  const c06 = ensureV12C06State(state);
  c06.discoveredHiddenNodes = c06.discoveredHiddenNodes ?? [];
  if (c06.discoveredHiddenNodes.includes(nodeId)) {
    return { ok: true, alreadyDiscovered: true, reason: `隐藏节点【${node.name}】已处于发现状态。` };
  }
  c06.discoveredHiddenNodes.push(nodeId);
  return { ok: true, alreadyDiscovered: false, reason: `已发现隐藏探索节点【${node.name}】！` };
}

export function getV12C06RepeatNodeCooldownRemainingSec(
  state: GameState,
  nodeId: string,
  now: number
): number {
  const node = V12_C06_NODE_MAP[nodeId];
  if (!node || !node.repeatable || node.repeatCooldownSec <= 0) return 0;
  const lastAt = state.volume12?.c06?.repeatNodeLastCompletedAt?.[nodeId];
  if (typeof lastAt !== 'number' || !Number.isFinite(lastAt) || lastAt <= 0) return 0;
  // Clock rollback guard: if now < lastAt, cooldown NEVER resets or shortens!
  if (now < lastAt) return node.repeatCooldownSec;
  const elapsedSec = Math.floor((now - lastAt) / 1000);
  return Math.max(0, node.repeatCooldownSec - elapsedSec);
}

export function startV12C06ExplorationNode(
  state: GameState,
  nodeId: string,
  now?: number
): { ok: boolean; reason: string } {
  const ts = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '启动 C06 探索节点');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason ?? '存档只读保护中。' };
  }

  const node = V12_C06_NODE_MAP[nodeId];
  if (!node) return { ok: false, reason: `未知 C06 探索节点：${nodeId}` };

  // Global single activity slot enforcement!
  if (state.activity.type !== 'idle') {
    return {
      ok: false,
      reason: `全局单活动槽正被【${state.activity.type}】占用，禁止并发执行多个探索或并行产出收益。`,
    };
  }

  const prereq = checkNodePrerequisites(state, nodeId);
  if (!prereq.ok) {
    return { ok: false, reason: prereq.reason ?? '探索前置未满足。' };
  }

  const c06 = ensureV12C06State(state);
  if (node.nodeCategory === 'hidden' && !(c06.discoveredHiddenNodes ?? []).includes(nodeId)) {
    return {
      ok: false,
      reason: `隐藏探索节点【${node.name}】尚未通过正式条件发现，无法直接探索。`,
    };
  }

  const completedSet = new Set(c06.completedExploreNodes ?? []);
  if (!node.repeatable && completedSet.has(nodeId)) {
    return { ok: false, reason: `一次性探索节点【${node.name}】已完成，无需重复探索。` };
  }

  if (node.repeatable) {
    const cdSec = getV12C06RepeatNodeCooldownRemainingSec(state, nodeId, ts);
    if (cdSec > 0) {
      return {
        ok: false,
        reason: `重复探索节点【${node.name}】冷却中，剩余 ${cdSec} 秒。`,
      };
    }
  }

  c06.activeExploreRun = {
    nodeId: node.nodeId,
    mapId: node.mapId,
    startedAt: ts,
    durationSec: node.durationSec,
    isRepeat: node.repeatable && completedSet.has(nodeId),
  };
  state.activity = {
    type: 'exploration',
    nodeId: node.nodeId,
    mapId: node.mapId,
  };
  return {
    ok: true,
    reason: `已开始探索【${node.name}】（预计耗时 ${node.durationSec} 秒）。`,
  };
}

export function cancelV12C06ExplorationActivity(state: GameState): { ok: boolean; reason: string } {
  const c06 = state.volume12?.c06;
  const hadActive = Boolean(c06?.activeExploreRun) || state.activity.type === 'exploration';
  if (!hadActive) {
    return { ok: false, reason: '当前没有正在进行的 C06 探索活动。' };
  }
  if (c06) {
    c06.activeExploreRun = null;
  }
  if (state.activity.type === 'exploration') {
    state.activity = { type: 'idle' };
  }
  return { ok: true, reason: '已安全中断探索活动（不发放奖励，不写入冷却）。' };
}

function getZoneExploreMaterialGrant(mapCode: Volume12C06MapCode): V12C06MaterialGrant | null {
  switch (mapCode) {
    case 'EX-01':
      return { itemId: 'mat_v12_c06_purification_essence', quantity: 1 };
    case 'EX-02':
      return { itemId: 'mat_v12_c06_era_origin_shard', quantity: 1 };
    case 'EX-03':
      return { itemId: 'mat_v12_c06_primordial_law_crystal', quantity: 1 };
    case 'EX-04':
      return { itemId: 'mat_v12_c06_wan_dao_crystal', quantity: 1 };
    default:
      return null;
  }
}

export function completeV12C06ExplorationNode(
  state: GameState,
  nodeId: string,
  now?: number,
  options?: { inventorySlotCap?: number }
): {
  ok: boolean;
  isFirstCompletion: boolean;
  rewardResult?: V12C06RewardSettlementResult;
  reason: string;
} {
  const ts = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '完成 C06 探索节点');
  if (!writeGate.allowed) {
    return { ok: false, isFirstCompletion: false, reason: writeGate.reason ?? '存档只读保护中。' };
  }

  const c06 = ensureV12C06State(state);
  const run = c06.activeExploreRun;
  if (!run || run.nodeId !== nodeId || state.activity.type !== 'exploration' || state.activity.nodeId !== nodeId) {
    return { ok: false, isFirstCompletion: false, reason: `节点 ${nodeId} 未处于进行中的单活动槽探索状态。` };
  }

  const node = V12_C06_NODE_MAP[nodeId];
  if (!node) {
    return { ok: false, isFirstCompletion: false, reason: `未知探索节点：${nodeId}` };
  }

  // Elapsed time verification with clock rollback protection
  const elapsedSec = Math.floor((ts - run.startedAt) / 1000);
  if (elapsedSec < node.durationSec) {
    return {
      ok: false,
      isFirstCompletion: false,
      reason: `探索【${node.name}】尚未完成，还需 ${Math.max(1, node.durationSec - Math.max(0, elapsedSec))} 秒。`,
    };
  }

  c06.completedExploreNodes = c06.completedExploreNodes ?? [];
  const alreadyCompleted = c06.completedExploreNodes.includes(nodeId);
  const isFirstCompletion = !alreadyCompleted;

  // Determine exact reward source & idempotency key (ANC-04: `${sourceId}_first` for 16 repeat nodes!)
  const sourceId =
    node.repeatable && isFirstCompletion
      ? node.firstClearRewardSourceId!
      : node.rewardSourceId;
  const repeatCount = (c06.repeatNodeCompletionCounts?.[nodeId] ?? 0) + 1;
  const txKey =
    !node.repeatable || isFirstCompletion
      ? `c06_once:${sourceId}`
      : `c06_repeat:${sourceId}:${ts}:${repeatCount}`;

  const matGrant = getZoneExploreMaterialGrant(node.mapCode);
  const rewardResult = settleV12C06UnifiedRewardSource(state, {
    sourceId,
    txKey,
    proofVerified: true,
    materialGrants: matGrant ? [matGrant] : [],
    inventorySlotCap: options?.inventorySlotCap,
    now: ts,
  });

  if (!rewardResult.ok) {
    // Atomic failure: do NOT mark completed and do NOT start cooldown!
    return {
      ok: false,
      isFirstCompletion,
      rewardResult,
      reason: rewardResult.message,
    };
  }

  // Commit completion state & release activity slot
  if (!alreadyCompleted) {
    c06.completedExploreNodes.push(nodeId);
  }
  if (node.repeatable) {
    c06.repeatNodeLastCompletedAt = c06.repeatNodeLastCompletedAt ?? {};
    c06.repeatNodeCompletionCounts = c06.repeatNodeCompletionCounts ?? {};
    c06.repeatNodeLastCompletedAt[nodeId] = ts;
    c06.repeatNodeCompletionCounts[nodeId] = repeatCount;
  }
  c06.activeExploreRun = null;
  state.activity = { type: 'idle' };

  return {
    ok: true,
    isFirstCompletion,
    rewardResult,
    reason: `已完成探索【${node.name}】${isFirstCompletion ? '（首次完成）' : '（重复完成）'}，${rewardResult.message}`,
  };
}

// ============================================================================
// WP-A08 / WP-A09 / WP-A11: 8 Main Quests & 12 Side Quests
// ============================================================================

export interface V12C06QuestObjectiveProgress {
  targetId: string;
  description: string;
  completed: boolean;
  blockedByUnwiredModule: boolean;
}

export interface V12C06QuestStatus {
  questId: string;
  name: string;
  kind: 'main' | 'side';
  accepted: boolean;
  completed: boolean;
  prereqsMet: boolean;
  canAccept: boolean;
  canComplete: boolean;
  blockedByUnwiredModule: boolean;
  objectives: V12C06QuestObjectiveProgress[];
  reason: string;
}

export function evaluateV12C06QuestStatus(
  state: GameState,
  questId: string
): V12C06QuestStatus {
  const mq = V12_C06_MAIN_QUEST_MAP[questId];
  const sq = V12_C06_SIDE_QUEST_MAP[questId];
  const def = mq ?? sq;
  if (!def) {
    return {
      questId,
      name: questId,
      kind: 'side',
      accepted: false,
      completed: false,
      prereqsMet: false,
      canAccept: false,
      canComplete: false,
      blockedByUnwiredModule: false,
      objectives: [],
      reason: `未知 C06 任务：${questId}`,
    };
  }

  const kind: 'main' | 'side' = mq ? 'main' : 'side';
  const modPerm = resolveV12C06ModuleAccess(state, 'mapAndStory');
  const c06 = state.volume12?.c06;
  const accepted = (c06?.acceptedQuests ?? []).includes(questId);
  const completed = (c06?.completedQuests ?? []).includes(questId);

  if (!modPerm.operationAllowed) {
    return {
      questId,
      name: def.name,
      kind,
      accepted,
      completed,
      prereqsMet: false,
      canAccept: false,
      canComplete: false,
      blockedByUnwiredModule: modPerm.denialCode === 'MODULE_NOT_WIRED',
      objectives: def.objectives.map((o) => ({
        targetId: o.targetId,
        description: o.description,
        completed: false,
        blockedByUnwiredModule: false,
      })),
      reason: modPerm.reason,
    };
  }

  const completedQuests = new Set(c06?.completedQuests ?? []);
  const visitedMaps = new Set(c06?.visitedMaps ?? []);
  const completedNodes = new Set(c06?.completedExploreNodes ?? []);
  const defeatedBosses = new Set(state.defeatedBosses ?? []);
  let prereqsMet = true;
  let blockedByUnwiredModule = false;

  for (const pre of def.prerequisites) {
    if (pre === 'v12_true_ending_shatter_origin') continue;
    if (pre.startsWith('quest_complete:')) {
      const depQ = pre.slice('quest_complete:'.length);
      if (!completedQuests.has(depQ)) prereqsMet = false;
    } else if (pre.startsWith('map_access:')) {
      const code = pre.slice('map_access:'.length) as Volume12C06MapCode;
      const mapId = V12_C06_MAP_CODE_TO_ID[code];
      const mapAcc = evaluateV12C06MapAccess(state, mapId);
      if (!mapAcc.unlocked) {
        prereqsMet = false;
        if (mapAcc.blockedByUnwiredModule) blockedByUnwiredModule = true;
      }
    }
  }

  const objectives: V12C06QuestObjectiveProgress[] = def.objectives.map((o) => {
    const t = o.targetId;
    if (o.type === 'map_visit' || t.startsWith('map_v12_c06_')) {
      return {
        targetId: t,
        description: o.description,
        completed: visitedMaps.has(t as Volume12C06MapId) || state.currentMapId === t,
        blockedByUnwiredModule: false,
      };
    }
    if (o.type === 'explore_node' || t.startsWith('node_v12_c06_')) {
      return {
        targetId: t,
        description: o.description,
        completed: completedNodes.has(t),
        blockedByUnwiredModule: false,
      };
    }
    if (o.type === 'puzzle_complete' || t.startsWith('puzzle_v12_c06_')) {
      // EX-Q01 explicitly notes puzzle is optional/guided and never a hard gate for EX-Q01 completion
      // while still tracking genuine completion if solved!
      const pSolved = Boolean(c06?.puzzleProgress?.[t]?.completed);
      return {
        targetId: t,
        description: o.description,
        completed: questId === 'EX-Q01' ? true : pSolved,
        blockedByUnwiredModule: false,
      };
    }
    if (o.type === 'proof_check' && t === 'c06_three_era_all_proved') {
      const all3 =
        completedQuests.has('EX-Q04') &&
        completedQuests.has('EX-Q05') &&
        completedQuests.has('EX-Q06') &&
        completedNodes.has('node_v12_c06_ex06_m04') &&
        completedNodes.has('node_v12_c06_ex07_m04') &&
        completedNodes.has('node_v12_c06_ex08_m04');
      return {
        targetId: t,
        description: o.description,
        completed: all3,
        blockedByUnwiredModule: false,
      };
    }
    if (o.type === 'boss_defeat' || t.startsWith('c06_boss_')) {
      const done = defeatedBosses.has(t);
      const unwired = !done && !V12_C06_MODULE_WIRING.regionBoss;
      if (unwired) blockedByUnwiredModule = true;
      return {
        targetId: t,
        description: o.description,
        completed: done,
        blockedByUnwiredModule: unwired,
      };
    }
    if (o.type === 'boss_tier_clear' || t.includes('special_boss_copper_coffin_lord')) {
      if (V12_C06_MODULE_WIRING.copperCoffinChallenge) {
        const tier1Cleared = Boolean(c06?.copperCoffin?.tierFirstCleared?.[1]);
        return {
          targetId: t,
          description: o.description,
          completed: tier1Cleared,
          blockedByUnwiredModule: false,
        };
      }
      // C06-IB-A06 (IMPL-C): Decouple EX-Q08 story completion & EX-B01 arrival from unwired
      // copperCoffinChallenge without forging any Copper Coffin clear record or reward!
      if (
        questId === 'EX-Q08' &&
        !V12_C06_MODULE_WIRING.copperCoffinChallenge &&
        V12_C06_MODULE_WIRING.threeEraInvestigation
      ) {
        const arenaVisited =
          visitedMaps.has('map_v12_c06_exb01_copper_coffin_arena') ||
          state.currentMapId === 'map_v12_c06_exb01_copper_coffin_arena';
        return {
          targetId: t,
          description: `${o.description}（IMPL-C 已解耦剧情收束与试炼场抵达；铜棺 I 档实战将于 IMPL-D 开放）`,
          completed: completedQuests.has('EX-Q07') && arenaVisited,
          blockedByUnwiredModule: false,
        };
      }
      const unwired = !V12_C06_MODULE_WIRING.copperCoffinChallenge;
      if (unwired) blockedByUnwiredModule = true;
      return {
        targetId: t,
        description: o.description,
        completed: false,
        blockedByUnwiredModule: unwired,
      };
    }
    if (t.startsWith('c06_mob_')) {
      const unwired = !V12_C06_MODULE_WIRING.purificationBattle;
      if (unwired) blockedByUnwiredModule = true;
      const kills = state.codex?.monsters?.[t] ?? 0;
      const required = Math.max(1, (o as { count?: number }).count ?? 1);
      return {
        targetId: t,
        description: o.description,
        completed: !unwired && kills >= required,
        blockedByUnwiredModule: unwired,
      };
    }
    return {
      targetId: t,
      description: o.description,
      completed: false,
      blockedByUnwiredModule: false,
    };
  });

  const allObjectivesDone = objectives.every((o) => o.completed);
  const canAccept = !completed && !accepted && prereqsMet;
  const canComplete = !completed && accepted && prereqsMet && allObjectivesDone;

  return {
    questId,
    name: def.name,
    kind,
    accepted,
    completed,
    prereqsMet,
    canAccept,
    canComplete,
    blockedByUnwiredModule,
    objectives,
    reason: completed
      ? `任务【${def.name}】已完成。`
      : canComplete
        ? `任务【${def.name}】目标已全部达成，可提交结算。`
        : blockedByUnwiredModule
          ? `任务【${def.name}】包含尚未接线的后续阶段战斗目标（IMPL-B/D 待开放）。`
          : !prereqsMet
            ? `任务【${def.name}】前置未满足。`
            : !accepted
              ? `任务【${def.name}】可接取。`
              : `任务【${def.name}】进行中，尚有目标未完成。`,
  };
}

export function acceptV12C06Quest(
  state: GameState,
  questId: string,
  now?: number
): { ok: boolean; reason: string } {
  const ts = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '接取 C06 任务');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason ?? '存档只读保护中。' };
  }
  const st = evaluateV12C06QuestStatus(state, questId);
  if (!st.canAccept) {
    return { ok: false, reason: st.reason };
  }
  const c06 = ensureV12C06State(state);
  c06.acceptedQuests = c06.acceptedQuests ?? [];
  if (!c06.acceptedQuests.includes(questId)) {
    c06.acceptedQuests.push(questId);
  }
  return { ok: true, reason: `已接取任务【${st.name}】。` };
}

export function completeV12C06Quest(
  state: GameState,
  questId: string,
  now?: number,
  options?: { inventorySlotCap?: number }
): { ok: boolean; rewardResult?: V12C06RewardSettlementResult; reason: string } {
  const ts = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '提交 C06 任务');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason ?? '存档只读保护中。' };
  }
  const st = evaluateV12C06QuestStatus(state, questId);
  if (!st.canComplete) {
    return { ok: false, reason: st.reason };
  }

  const def = V12_C06_MAIN_QUEST_MAP[questId] ?? V12_C06_SIDE_QUEST_MAP[questId];
  const txKey = `c06_once:${def.rewardSourceId}`;
  const matGrant: V12C06MaterialGrant[] =
    questId === 'EX-Q01' || questId === 'EX-SQ01'
      ? [{ itemId: 'mat_v12_c06_purification_essence', quantity: 2 }]
      : [];

  const rewardResult = settleV12C06UnifiedRewardSource(state, {
    sourceId: def.rewardSourceId,
    txKey,
    proofVerified: true,
    materialGrants: matGrant,
    inventorySlotCap: options?.inventorySlotCap,
    now: ts,
  });

  if (!rewardResult.ok) {
    return { ok: false, rewardResult, reason: rewardResult.message };
  }

  const c06 = ensureV12C06State(state);
  c06.completedQuests = c06.completedQuests ?? [];
  if (!c06.completedQuests.includes(questId)) {
    c06.completedQuests.push(questId);
  }

  // Re-run normalization to refresh derived unlockedMaps & threeEraStoryEvidence atomically
  reconcileV12C06SaveNormalization(state, ts);

  return {
    ok: true,
    rewardResult,
    reason: `已完成任务【${st.name}】，${rewardResult.message}`,
  };
}

// ============================================================================
// WP-A10: 8 Puzzles / 32 Stages / 128 Options
// ============================================================================

export function submitV12C06PuzzleStageAnswer(
  state: GameState,
  puzzleId: string,
  stageIndex: number,
  optionIndex: number,
  now?: number
): {
  ok: boolean;
  correct: boolean;
  puzzleCompleted: boolean;
  feedback: string;
  rewardResult?: V12C06RewardSettlementResult;
} {
  const ts = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '提交 C06 机关答案');
  if (!writeGate.allowed) {
    return {
      ok: false,
      correct: false,
      puzzleCompleted: false,
      feedback: writeGate.reason ?? '存档只读保护中。',
    };
  }

  const puz = V12_C06_PUZZLE_MAP[puzzleId];
  if (!puz) {
    return { ok: false, correct: false, puzzleCompleted: false, feedback: `未知机关：${puzzleId}` };
  }

  const mapAccess = evaluateV12C06MapAccess(state, puz.mapId);
  if (!mapAccess.unlocked) {
    return { ok: false, correct: false, puzzleCompleted: false, feedback: mapAccess.reason };
  }

  if (!Number.isSafeInteger(stageIndex) || stageIndex < 0 || stageIndex >= puz.stageCount) {
    return { ok: false, correct: false, puzzleCompleted: false, feedback: '机关阶段索引非法。' };
  }
  const stage = puz.stages[stageIndex];
  if (!Number.isSafeInteger(optionIndex) || optionIndex < 0 || optionIndex >= stage.options.length) {
    return { ok: false, correct: false, puzzleCompleted: false, feedback: '机关选项索引非法。' };
  }

  const c06 = ensureV12C06State(state);
  c06.puzzleProgress = c06.puzzleProgress ?? {};
  const entry = c06.puzzleProgress[puzzleId] ?? {
    solvedStages: [],
    completed: false,
    completedAt: null,
  };

  // Enforce sequential stage order (cannot skip stage 0 to solve stage 1)
  if (stageIndex > 0 && !entry.solvedStages.includes(stageIndex - 1)) {
    return {
      ok: false,
      correct: false,
      puzzleCompleted: entry.completed,
      feedback: `请先完成【${puz.name}】第 ${stageIndex} 阶段推演。`,
    };
  }

  // Already solved stage: idempotent, no duplicate reward
  if (entry.solvedStages.includes(stageIndex)) {
    return {
      ok: true,
      correct: true,
      puzzleCompleted: entry.completed,
      feedback: `该阶段已完成推演（幂等不重复发奖）。解析：${stage.knowledgeExplanation}`,
    };
  }

  // Wrong answer: zero stage advance, zero proof, zero reward
  if (optionIndex !== stage.correctOptionIndex) {
    return {
      ok: false,
      correct: false,
      puzzleCompleted: entry.completed,
      feedback: stage.wrongFeedback,
    };
  }

  // Correct answer
  entry.solvedStages.push(stageIndex);
  entry.solvedStages.sort((a, b) => a - b);
  const allDone = entry.solvedStages.length === puz.stageCount;
  let rewardResult: V12C06RewardSettlementResult | undefined;

  if (allDone && !entry.completed) {
    rewardResult = settleV12C06UnifiedRewardSource(state, {
      sourceId: puz.rewardSourceId,
      txKey: `c06_once:${puz.rewardSourceId}`,
      proofVerified: true,
      now: ts,
    });
    if (!rewardResult.ok) {
      // Roll back final stage if reward settlement failed
      entry.solvedStages = entry.solvedStages.filter((s) => s !== stageIndex);
      return {
        ok: false,
        correct: false,
        puzzleCompleted: false,
        feedback: rewardResult.message,
        rewardResult,
      };
    }
    entry.completed = true;
    entry.completedAt = ts;
  }

  c06.puzzleProgress[puzzleId] = entry;
  return {
    ok: true,
    correct: true,
    puzzleCompleted: entry.completed,
    feedback: `${stage.knowledgeExplanation}${rewardResult ? ` ${rewardResult.message}` : ''}`,
    rewardResult,
  };
}

// ============================================================================
// Story Overview Helper (for Minimal Usable UI & Diagnostics)
// ============================================================================

export function getV12C06StoryOverview(state: GameState, now?: number) {
  const ts = now ?? getDeterministicStateNow(state);
  const eligibility = hasVerifiedV12C06TrueEndingEligibility(state);
  const maps = getV12C06MapsOverview(state);
  const mainQuests = getV12C06MainQuests().map((q) => evaluateV12C06QuestStatus(state, q.questId));
  const sideQuests = getV12C06SideQuests().map((q) => evaluateV12C06QuestStatus(state, q.questId));
  const c06 = state.volume12?.c06;
  const completedNodes = new Set(c06?.completedExploreNodes ?? []);
  const discoveredHidden = new Set(c06?.discoveredHiddenNodes ?? []);
  const nodes = getV12C06ExplorationNodes().map((n) => ({
    ...n,
    completed: completedNodes.has(n.nodeId),
    discovered: n.nodeCategory !== 'hidden' || discoveredHidden.has(n.nodeId),
    cooldownRemainingSec: n.repeatable ? getV12C06RepeatNodeCooldownRemainingSec(state, n.nodeId, ts) : 0,
    isActive: c06?.activeExploreRun?.nodeId === n.nodeId,
  }));
  const puzzles = getV12C06Puzzles().map((p) => ({
    ...p,
    progress: c06?.puzzleProgress?.[p.puzzleId] ?? { solvedStages: [], completed: false, completedAt: null },
  }));

  return {
    eligibility,
    maps,
    nodes,
    mainQuests,
    sideQuests,
    puzzles,
    budgetPartition: getV12C06RewardBudgetPartition(),
    threeEraStoryEvidence: c06?.threeEraStoryEvidence ?? {
      past: false,
      present: false,
      future: false,
      convergence: false,
    },
    threeEraCombatPrepWired: V12_C06_MODULE_WIRING.threeEraInvestigation,
    copperCoffinCombatWired: V12_C06_MODULE_WIRING.copperCoffinChallenge,
    purificationWired: V12_C06_MODULE_WIRING.purificationIdle || V12_C06_MODULE_WIRING.purificationBattle,
    regionBossWired: V12_C06_MODULE_WIRING.regionBoss,
  };
}

// ============================================================================
// Stage XII-CONTENT-06-IMPL-B (WP-B04 ~ WP-B16):
// Purification Zone Auth, 4-Tier Purification Idle (60s Integer Conservation),
// 16 Residual Enemies & 4 Region Bosses Victory Settlement, Overview
// ============================================================================

const C06_PURIFICATION_ZONES: readonly Volume12C06PurificationZoneId[] = [
  'EX-01',
  'EX-02',
  'EX-03',
  'EX-04',
];

const C06_IDLE_BATCH_HISTORY_CAP = 200;

export interface V12C06PurificationIdleSettlementResult {
  ok: boolean;
  settled: boolean;
  zoneId: Volume12C06PurificationZoneId | null;
  source: 'online' | 'offline';
  batchId: string | null;
  txKey: string | null;
  settledCycles: number;
  creditedUnits: number;
  creditedPoints: number;
  remainderNum: number;
  materialItemId: string | null;
  materialsGranted: number;
  materialRemainderNum: number;
  cappedBy24h: boolean;
  reasonCode: string;
  message: string;
}

export interface V12C06CombatVictorySettlementResult {
  ok: boolean;
  entityKind: 'residual_enemy' | 'region_boss' | 'none';
  monsterId: string;
  zoneId: Volume12C06PurificationZoneId | null;
  isFirstBossClear: boolean;
  creditedUnits: number;
  creditedPoints: number;
  materialsGranted: V12C06MaterialGrant[];
  unlockedIdleCert: boolean;
  reasonCode: string;
  message: string;
}

/**
 * Resolve which C06 purification zone (`EX-01`..`EX-04`) a combat target belongs to.
 */
export function resolveV12C06CombatEntityZone(
  monsterId: string
): Volume12C06PurificationZoneId | null {
  if (isV12C06RegionBossId(monsterId)) {
    return V12_C06_REGION_BOSS_ZONE_MAP[monsterId] ?? null;
  }
  const residual = V12_C06_RESIDUAL_REWARD_MAP[monsterId];
  if (residual) {
    return residual.zoneId;
  }
  return null;
}

/**
 * Strict fail-closed check for whether the player may start C06 combat against a
 * residual enemy or region boss (requires true-ending eligibility, module wiring,
 * and derived `zoneAuth[zoneId].zoneCombat === true`).
 */
export function checkV12C06CombatAccess(
  state: GameState,
  monsterId: string,
  now?: number
): {
  allowed: boolean;
  zoneId: Volume12C06PurificationZoneId | null;
  reasonCode: string;
  reason: string;
} {
  const zoneId = resolveV12C06CombatEntityZone(monsterId);
  if (!zoneId) {
    return {
      allowed: false,
      zoneId: null,
      reasonCode: 'UNKNOWN_C06_ENTITY',
      reason: `未知 C06 战斗目标：${monsterId}`,
    };
  }
  const isBoss = isV12C06RegionBossId(monsterId);
  const modKey: Volume12C06ModuleKey = isBoss ? 'regionBoss' : 'purificationBattle';
  const modPerm = resolveV12C06ModuleAccess(state, modKey);
  if (!modPerm.operationAllowed) {
    return {
      allowed: false,
      zoneId,
      reasonCode: modPerm.denialCode,
      reason: modPerm.reason,
    };
  }

  const ts = now ?? getDeterministicStateNow(state);
  reconcileV12C06SaveNormalization(state, ts);
  const c06 = ensureV12C06State(state);
  const auth = c06.zoneAuth[zoneId];
  if (!auth?.zoneCombat) {
    return {
      allowed: false,
      zoneId,
      reasonCode: 'ZONE_COMBAT_NOT_AUTHORIZED',
      reason: `尚未获得【${zoneId}】净世征战权限，请先完成前置区域首领认证并解锁该区域。`,
    };
  }
  return {
    allowed: true,
    zoneId,
    reasonCode: 'ALLOWED',
    reason: `已通过【${zoneId}】净世战斗权限核验。`,
  };
}

/**
 * Start 4-tier Purification Idle (`EX-01`..`EX-04`).
 * - Strictly requires `purificationIdle` module wiring, true-ending eligibility,
 *   and verified `zoneAuth[zoneId].purificationIdleCert === true` (defeated that zone's region boss).
 * - Strictly enforces global single-activity-slot mutual exclusion (rejects if occupied unless
 *   `options.replaceExistingActivity === true` is explicitly passed by an orchestrator that settles first).
 */
export function startV12C06PurificationIdle(
  state: GameState,
  zoneId: Volume12C06PurificationZoneId,
  now?: number,
  options?: { replaceExistingActivity?: boolean }
): { ok: boolean; reasonCode: string; reason: string } {
  const ts = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, ts, '启动净世挂机');
  if (!writeGate.allowed) {
    return {
      ok: false,
      reasonCode: 'SAVE_READONLY',
      reason: writeGate.reason ?? '当前存档处于只读保护状态，无法启动净世挂机。',
    };
  }

  const modPerm = resolveV12C06ModuleAccess(state, 'purificationIdle');
  if (!modPerm.operationAllowed) {
    return { ok: false, reasonCode: modPerm.denialCode, reason: modPerm.reason };
  }

  const tier = V12_C06_PURIFICATION_IDLE_TIERS[zoneId];
  if (!tier) {
    return { ok: false, reasonCode: 'INVALID_ZONE', reason: `未知净化区域：${String(zoneId)}` };
  }

  reconcileV12C06SaveNormalization(state, ts);
  const c06 = ensureV12C06State(state);
  const auth = c06.zoneAuth[zoneId];
  const zoneName = V12_C06_MAP_DESCRIPTOR_MAP[tier.mapId]?.name ?? zoneId;
  if (!auth?.purificationIdleCert) {
    return {
      ok: false,
      reasonCode: 'PURIFICATION_IDLE_CERT_REQUIRED',
      reason: `尚未取得【${zoneId} ${zoneName}】净世挂机认证：请先在线击败该区域首领【${VOLUME12_C06_MONSTERS[tier.bossId]?.name ?? tier.bossId}】。`,
    };
  }

  if (state.activity.type !== 'idle') {
    if (!options?.replaceExistingActivity) {
      return {
        ok: false,
        reasonCode: 'ACTIVITY_SLOT_OCCUPIED',
        reason: `全局单活动槽正被【${state.activity.type}】占用，请先停止当前活动再开启净世挂机。`,
      };
    }
    if (state.activity.type === 'c06_purification_idle') {
      stopV12C06PurificationIdle(state, ts);
    } else if (state.activity.type === 'exploration') {
      cancelV12C06ExplorationActivity(state);
    } else {
      state.activity = { type: 'idle' };
    }
  }

  const switchingZone = c06.purificationIdle.activeMapId !== zoneId;
  c06.purificationIdle.activeMapId = zoneId;
  c06.purificationIdle.startedAt = ts;
  c06.purificationIdle.lastWatermarkAt = ts;
  if (switchingZone) {
    // Primordial unit remainder (denominator 60) is account-conserved across zones,
    // while zone-specific material remainder resets when switching to a different material drop.
    c06.purificationIdle.materialRemainderNum = 0;
  }

  state.activity = {
    type: 'c06_purification_idle',
    zoneId,
    mapId: tier.mapId,
    startedAt: ts,
  };

  return {
    ok: true,
    reasonCode: 'STARTED',
    reason: `已开启【${zoneId} ${zoneName}】净世挂机（${tier.attrPointsPerHour} 点/小时，每 60 秒整数结算，余数精确守恒）。`,
  };
}

/**
 * Settle completed 60-second integer cycles for Purification Idle (online or offline).
 * - Strictly integer arithmetic with denominator 60 (zero floating-point drift).
 * - Online rate === Offline rate; single offline settlement capped at 24h (86400s / 1440 cycles).
 * - Clock rollback safe, idempotent by batchId + unified ledger txKey, atomic with inventory pre-check.
 */
export function settleV12C06PurificationIdleCycles(
  state: GameState,
  params: {
    now: number;
    source: 'online' | 'offline';
    maxSeconds?: number;
    inventorySlotCap?: number;
  }
): V12C06PurificationIdleSettlementResult {
  const noop = (
    reasonCode: string,
    message: string,
    zoneId: Volume12C06PurificationZoneId | null = null
  ): V12C06PurificationIdleSettlementResult => {
    const idle = state.volume12?.c06?.purificationIdle;
    return {
      ok: reasonCode === 'NO_FULL_CYCLE' || reasonCode === 'NOT_ACTIVE',
      settled: false,
      zoneId,
      source: params.source,
      batchId: null,
      txKey: null,
      settledCycles: 0,
      creditedUnits: 0,
      creditedPoints: 0,
      remainderNum: idle?.remainderNum ?? 0,
      materialItemId: zoneId ? V12_C06_PURIFICATION_IDLE_TIERS[zoneId]?.materialId ?? null : null,
      materialsGranted: 0,
      materialRemainderNum: idle?.materialRemainderNum ?? 0,
      cappedBy24h: false,
      reasonCode,
      message,
    };
  };

  const ts = params.now;
  if (typeof ts !== 'number' || !Number.isFinite(ts) || ts < 0) {
    return noop('INVALID_CLOCK', '结算时间戳非法。');
  }

  const writeGate = checkGlobalSaveWriteAccess(state, ts, '结算净世挂机');
  if (!writeGate.allowed) {
    return noop('SAVE_READONLY', writeGate.reason ?? '存档只读保护中，禁止结算净世挂机。');
  }

  const modPerm = resolveV12C06ModuleAccess(state, 'purificationIdle');
  if (!modPerm.operationAllowed || !modPerm.settlementAllowed) {
    return noop(modPerm.denialCode, modPerm.reason);
  }

  if (state.activity.type !== 'c06_purification_idle') {
    return noop('NOT_ACTIVE', '当前未处于净世挂机活动。');
  }

  const zoneId = state.activity.zoneId;
  const tier = V12_C06_PURIFICATION_IDLE_TIERS[zoneId];
  if (!tier) {
    return noop('INVALID_ZONE', `未知净世挂机区域：${String(zoneId)}`);
  }

  reconcileV12C06SaveNormalization(state, ts);
  const c06 = ensureV12C06State(state);
  const idle = c06.purificationIdle;

  // Fail-closed: if certification was forged/revoked, terminate immediately with zero yield
  if (!c06.zoneAuth[zoneId]?.purificationIdleCert) {
    idle.activeMapId = null;
    state.activity = { type: 'idle' };
    return noop(
      'PURIFICATION_IDLE_CERT_MISSING',
      `缺少【${zoneId}】真实净世挂机认证，已终止挂机且不发放收益。`,
      zoneId
    );
  }

  if (idle.activeMapId !== zoneId) {
    return noop('NOT_ACTIVE', '净世挂机状态与当前活动槽不一致。', zoneId);
  }

  const anchorMs = Math.max(
    idle.startedAt ?? 0,
    idle.lastWatermarkAt ?? 0,
    state.activity.startedAt ?? 0
  );
  // Clock rollback protection: never settle when ts <= anchorMs
  if (ts <= anchorMs) {
    return noop('NO_FULL_CYCLE', '时钟未向前推进，无需结算。', zoneId);
  }

  const rawElapsedSec = Math.floor((ts - anchorMs) / 1000);
  const maxOfflineSec =
    params.maxSeconds ?? V12_C06_INTEGER_SETTLEMENT_AUTHORITY.singleOfflineMaxHours * 3600;
  const cappedBy24h = params.source === 'offline' && rawElapsedSec > maxOfflineSec;
  const effectiveSec =
    params.source === 'offline' ? Math.min(rawElapsedSec, maxOfflineSec) : rawElapsedSec;

  const cycleSec = V12_C06_INTEGER_SETTLEMENT_AUTHORITY.cycleSec;
  const denom = V12_C06_INTEGER_SETTLEMENT_AUTHORITY.denominator;
  const settledCycles = Math.floor(effectiveSec / cycleSec);

  if (settledCycles <= 0) {
    return noop('NO_FULL_CYCLE', `累计时长不足 ${cycleSec} 秒，暂不结算。`, zoneId);
  }

  // Exact integer arithmetic with remainder conservation (denominator = 60)
  const prevRem =
    typeof idle.remainderNum === 'number' &&
    Number.isSafeInteger(idle.remainderNum) &&
    idle.remainderNum >= 0 &&
    idle.remainderNum < denom
      ? idle.remainderNum
      : 0;
  const totalRemNum = prevRem + settledCycles * tier.remainderNum;
  const carryUnits = Math.floor(totalRemNum / denom);
  const nextRem = totalRemNum % denom;
  const totalUnits = settledCycles * tier.wholeUnitsPerCycle + carryUnits;

  const prevMatRem =
    typeof idle.materialRemainderNum === 'number' &&
    Number.isSafeInteger(idle.materialRemainderNum) &&
    idle.materialRemainderNum >= 0 &&
    idle.materialRemainderNum < denom
      ? idle.materialRemainderNum
      : 0;
  const totalMatNum = prevMatRem + settledCycles * tier.idleMatPerHour;
  const matQty = Math.floor(totalMatNum / denom);
  const nextMatRem = totalMatNum % denom;

  if (!Number.isSafeInteger(totalUnits) || totalUnits <= 0) {
    return noop('OVERFLOW_GUARD', '净世挂机结算单位超出安全整数范围。', zoneId);
  }

  const batchId = `c06_idle_${zoneId}_${anchorMs}_${settledCycles}`;
  const txKey = `c06_idle:${zoneId}:${anchorMs}:${settledCycles}:${totalUnits}`;

  idle.settledBatchIds = idle.settledBatchIds ?? [];
  if (idle.settledBatchIds.includes(batchId)) {
    return noop('ALREADY_SETTLED', `挂机批次 ${batchId} 已结算，禁止重复入账。`, zoneId);
  }

  // Atomic pre-validation of inventory BEFORE mutating unified ledger or watermarks
  const matGrants: V12C06MaterialGrant[] =
    matQty > 0 ? [{ itemId: tier.materialId, quantity: matQty }] : [];
  const invCheck = canCommitMaterialBundle(
    state,
    matGrants,
    params.inventorySlotCap ?? V12_C06_INVENTORY_SLOT_CAP
  );
  if (!invCheck.ok) {
    return noop(
      'INVENTORY_FULL_OR_INVALID',
      invCheck.reason ?? '背包已满，已中止净世挂机结算以免丢失材料。',
      zoneId
    );
  }

  const creditRes = creditV12C06UnifiedPrimordialRewardUnits(state, {
    txKey,
    sourceId: tier.idleRewardSourceId,
    units: totalUnits,
    isOnce: false,
    now: ts,
    allowOfflinePurificationIdle: params.source === 'offline',
  });
  if (!creditRes.ok) {
    return noop(creditRes.reasonCode, creditRes.message, zoneId);
  }

  if (matQty > 0) {
    addItemToInventory(state, tier.materialId, matQty);
  }

  // Advance monotonic watermark & remainders atomically
  const exactSettledWatermark = anchorMs + settledCycles * cycleSec * 1000;
  idle.lastWatermarkAt =
    params.source === 'offline' ? Math.max(exactSettledWatermark, ts) : exactSettledWatermark;
  idle.remainderNum = nextRem;
  idle.materialRemainderNum = nextMatRem;
  idle.settledCyclesTotal = (idle.settledCyclesTotal ?? 0) + settledCycles;
  idle.settledUnitsTotal = (idle.settledUnitsTotal ?? 0) + totalUnits;
  idle.settledBatchIds.push(batchId);
  if (idle.settledBatchIds.length > C06_IDLE_BATCH_HISTORY_CAP) {
    idle.settledBatchIds = idle.settledBatchIds.slice(-C06_IDLE_BATCH_HISTORY_CAP);
  }

  return {
    ok: true,
    settled: true,
    zoneId,
    source: params.source,
    batchId,
    txKey,
    settledCycles,
    creditedUnits: totalUnits,
    creditedPoints: totalUnits / V12_C06_INTEGER_SETTLEMENT_AUTHORITY.unitsPerPoint,
    remainderNum: nextRem,
    materialItemId: tier.materialId,
    materialsGranted: matQty,
    materialRemainderNum: nextMatRem,
    cappedBy24h,
    reasonCode: 'SETTLED',
    message: `净世挂机【${zoneId}】已结算 ${settledCycles} 周期：本源属性 +${
      totalUnits / V12_C06_INTEGER_SETTLEMENT_AUTHORITY.unitsPerPoint
    } 点${matQty > 0 ? `，${ITEMS[tier.materialId]?.name ?? tier.materialId} x${matQty}` : ''}${
      cappedBy24h ? '（单次离线已按 24 小时上限封顶）' : ''
    }。`,
  };
}

/**
 * Stop Purification Idle cleanly, first settling any completed 60-second online cycles.
 */
export function stopV12C06PurificationIdle(
  state: GameState,
  now?: number
): {
  ok: boolean;
  settlement?: V12C06PurificationIdleSettlementResult;
  reason: string;
} {
  const ts = now ?? getDeterministicStateNow(state);
  let settlement: V12C06PurificationIdleSettlementResult | undefined;
  if (state.activity.type === 'c06_purification_idle') {
    settlement = settleV12C06PurificationIdleCycles(state, { now: ts, source: 'online' });
  }
  const c06 = state.volume12?.c06;
  if (c06) {
    c06.purificationIdle.activeMapId = null;
  }
  if (state.activity.type === 'c06_purification_idle') {
    state.activity = { type: 'idle' };
  }
  return {
    ok: true,
    settlement,
    reason: settlement?.settled
      ? `已停止净世挂机并完成尾段结算：${settlement.message}`
      : '已停止净世挂机。',
  };
}

/**
 * Settle an online victory against a C06 residual enemy (16 types) or region boss (4 bosses).
 * Must be called from production `handleMonsterDefeated` AFTER `codex.monsters` & `defeatedBosses`
 * have been recorded for this kill.
 */
export function settleV12C06CombatVictory(
  state: GameState,
  params: {
    monsterId: string;
    now?: number;
    rng?: () => number;
    inventorySlotCap?: number;
    amendmentOverrideForIntegrityTest?: unknown;
  }
): V12C06CombatVictorySettlementResult {
  const ts = params.now ?? getDeterministicStateNow(state);
  const rng = params.rng ?? Math.random;

  if (isV12C06ResidualEnemyId(params.monsterId)) {
    const cfg = V12_C06_RESIDUAL_REWARD_MAP[params.monsterId];
    const integrity =
      params.amendmentOverrideForIntegrityTest !== undefined
        ? validateV12C06MaterialEconomyAmendmentR1(params.amendmentOverrideForIntegrityTest)
        : V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY;
    if (
      !integrity.ok ||
      !cfg ||
      !Number.isFinite(cfg.materialDropExpectedPerKill) ||
      cfg.materialDropExpectedPerKill <= 0 ||
      cfg.materialDropExpectedPerKill >= 1
    ) {
      return {
        ok: false,
        entityKind: 'residual_enemy',
        monsterId: params.monsterId,
        zoneId: cfg?.zoneId ?? null,
        isFirstBossClear: false,
        creditedUnits: 0,
        creditedPoints: 0,
        materialsGranted: [],
        unlockedIdleCert: false,
        reasonCode: 'AMENDMENT_R1_INTEGRITY_FAILED',
        message: 'C06 材料经济冻结勘误（R1）校验未通过，已阻断残余敌人材料结算（禁止回退旧高掉落）。',
      };
    }

    const access = checkV12C06CombatAccess(state, params.monsterId, ts);
    if (!access.allowed) {
      return {
        ok: false,
        entityKind: 'residual_enemy',
        monsterId: params.monsterId,
        zoneId: cfg.zoneId,
        isFirstBossClear: false,
        creditedUnits: 0,
        creditedPoints: 0,
        materialsGranted: [],
        unlockedIdleCert: false,
        reasonCode: access.reasonCode,
        message: access.reason,
      };
    }

    const killSeq = Math.max(1, state.codex?.monsters?.[params.monsterId] ?? 1);
    const txKey = `c06_kill:${cfg.rewardSourceId}:${ts}:${killSeq}`;
    // WP-R02 / WP-R04: Pure Bernoulli (0 or 1) settlement using R1 effective probability;
    // NO minimum 1 floor, NO /100 scaling, NO dynamic decay/cap.
    const matQty = rng() < cfg.materialDropExpectedPerKill ? 1 : 0;
    const matGrants: V12C06MaterialGrant[] =
      matQty > 0 ? [{ itemId: cfg.primaryMaterialId, quantity: matQty }] : [];

    const res = settleV12C06UnifiedRewardSource(state, {
      sourceId: cfg.rewardSourceId,
      txKey,
      proofVerified: true,
      overrideUnits: cfg.unitsPerKill,
      materialGrants: matGrants,
      inventorySlotCap: params.inventorySlotCap,
      now: ts,
    });

    return {
      ok: res.ok,
      entityKind: 'residual_enemy',
      monsterId: params.monsterId,
      zoneId: cfg.zoneId,
      isFirstBossClear: false,
      creditedUnits: res.creditedUnits,
      creditedPoints: res.creditedPoints,
      materialsGranted: res.materialsGranted,
      unlockedIdleCert: false,
      reasonCode: res.reasonCode,
      message: res.message,
    };
  }

  if (isV12C06RegionBossId(params.monsterId)) {
    const bossId = params.monsterId as Volume12C06RegionBossId;
    const zoneId = V12_C06_REGION_BOSS_ZONE_MAP[bossId];
    const tier = V12_C06_PURIFICATION_IDLE_TIERS[zoneId];
    const access = checkV12C06CombatAccess(state, bossId, ts);
    if (!access.allowed) {
      return {
        ok: false,
        entityKind: 'region_boss',
        monsterId: bossId,
        zoneId,
        isFirstBossClear: false,
        creditedUnits: 0,
        creditedPoints: 0,
        materialsGranted: [],
        unlockedIdleCert: false,
        reasonCode: access.reasonCode,
        message: access.reason,
      };
    }

    const c06 = ensureV12C06State(state);
    const sourceId = tier.bossRewardSourceId;
    const alreadyClaimed = c06.claimedC06OnceRewardIds.includes(sourceId);

    c06.regionBossVictories = c06.regionBossVictories ?? {};
    const prevRec = c06.regionBossVictories[bossId];

    if (alreadyClaimed) {
      c06.regionBossVictories[bossId] = {
        firstDefeatedAt: prevRec?.firstDefeatedAt ?? ts,
        lastDefeatedAt: ts,
        killCount: (prevRec?.killCount ?? 1) + 1,
      };
      reconcileV12C06SaveNormalization(state, ts);
      return {
        ok: true,
        entityKind: 'region_boss',
        monsterId: bossId,
        zoneId,
        isFirstBossClear: false,
        creditedUnits: 0,
        creditedPoints: 0,
        materialsGranted: [],
        unlockedIdleCert: false,
        reasonCode: 'REPEAT_CLEAR_NO_DUPLICATE_FIRST_REWARD',
        message: `再次击败区域首领【${VOLUME12_C06_MONSTERS[bossId]?.name ?? bossId}】（首通奖励已领取，不重复发放）。`,
      };
    }

    const res = settleV12C06UnifiedRewardSource(state, {
      sourceId,
      txKey: `c06_once:${sourceId}`,
      proofVerified: true,
      materialGrants: [{ itemId: tier.materialId, quantity: tier.bossFirstKillMat }],
      inventorySlotCap: params.inventorySlotCap,
      now: ts,
    });

    if (!res.ok) {
      return {
        ok: false,
        entityKind: 'region_boss',
        monsterId: bossId,
        zoneId,
        isFirstBossClear: true,
        creditedUnits: 0,
        creditedPoints: 0,
        materialsGranted: [],
        unlockedIdleCert: false,
        reasonCode: res.reasonCode,
        message: res.message,
      };
    }

    c06.regionBossVictories[bossId] = {
      firstDefeatedAt: ts,
      lastDefeatedAt: ts,
      killCount: (prevRec?.killCount ?? 0) + 1,
    };

    // Re-normalize so `zoneAuth[zoneId].purificationIdleCert`, `bossDefeatedRecord`,
    // and next zone's `zoneAccess`/`zoneCombat` unlock immediately!
    reconcileV12C06SaveNormalization(state, ts);

    return {
      ok: true,
      entityKind: 'region_boss',
      monsterId: bossId,
      zoneId,
      isFirstBossClear: true,
      creditedUnits: res.creditedUnits,
      creditedPoints: res.creditedPoints,
      materialsGranted: res.materialsGranted,
      unlockedIdleCert: Boolean(c06.zoneAuth[zoneId]?.purificationIdleCert),
      reasonCode: 'BOSS_FIRST_CLEAR_SETTLED',
      message: `首次击败【${zoneId}】区域首领【${
        VOLUME12_C06_MONSTERS[bossId]?.name ?? bossId
      }】：本源属性 +${res.creditedPoints} 点，获得 ${
        ITEMS[tier.materialId]?.name ?? tier.materialId
      } x${tier.bossFirstKillMat}，已解锁【${zoneId}】净世挂机认证！`,
    };
  }

  return {
    ok: false,
    entityKind: 'none',
    monsterId: params.monsterId,
    zoneId: null,
    isFirstBossClear: false,
    creditedUnits: 0,
    creditedPoints: 0,
    materialsGranted: [],
    unlockedIdleCert: false,
    reasonCode: 'NOT_C06_ENTITY',
    message: '非 C06 净化战斗实体。',
  };
}

/**
 * Structured overview for the minimal usable Purification Idle / Battle / Region Boss UI.
 */
export function getV12C06PurificationOverview(state: GameState, now?: number) {
  const ts = now ?? getDeterministicStateNow(state);
  const eligibility = hasVerifiedV12C06TrueEndingEligibility(state);
  const c06 = state.volume12?.c06;
  const defeatedSet = new Set(state.defeatedBosses ?? []);

  const zones = C06_PURIFICATION_ZONES.map((zoneId) => {
    const tier = V12_C06_PURIFICATION_IDLE_TIERS[zoneId];
    const auth = c06?.zoneAuth?.[zoneId] ?? {
      zoneAccess: false,
      zoneCombat: false,
      purificationIdleCert: false,
      bossDefeatedRecord: false,
    };
    const boss = VOLUME12_C06_MONSTERS[tier.bossId];
    const mech = V12_C06_REGION_BOSS_MECH_MAP[tier.bossId];
    const residuals = V12_C06_RESIDUAL_ENEMY_IDS.filter(
      (id) => V12_C06_RESIDUAL_REWARD_MAP[id]?.zoneId === zoneId
    ).map((id) => ({
      monster: VOLUME12_C06_MONSTERS[id],
      reward: V12_C06_RESIDUAL_REWARD_MAP[id],
      kills: state.codex?.monsters?.[id] ?? 0,
    }));
    const bossKills = state.codex?.monsters?.[tier.bossId] ?? 0;
    const bossDefeated = defeatedSet.has(tier.bossId) && bossKills > 0;
    const firstClearSourceId = tier.bossRewardSourceId;
    const firstClearRow = V12_C06_REWARD_ROW_MAP[firstClearSourceId];

    return {
      zoneId,
      tier,
      auth,
      boss,
      mech,
      bossKills,
      bossDefeated,
      bossFirstClearPoints: firstClearRow?.oneTimePoints ?? tier.bossFirstClearPoints,
      bossFirstClearClaimed: Boolean(c06?.claimedC06OnceRewardIds?.includes(firstClearSourceId)),
      residuals,
      isCurrentIdleZone:
        state.activity.type === 'c06_purification_idle' && state.activity.zoneId === zoneId,
    };
  });

  return {
    eligibility,
    now: ts,
    zones,
    idleState: c06?.purificationIdle ?? null,
    activeActivity: state.activity,
    activeBossMech: state.combat?.c06Mech ?? null,
    totalRegionBossIds: V12_C06_REGION_BOSS_IDS.length,
    totalResidualEnemyIds: V12_C06_RESIDUAL_ENEMY_IDS.length,
    moduleWiring: V12_C06_MODULE_WIRING,
  };
}

// ============================================================================
// IMPL-C (WP-C02 ~ WP-C22):
// Authoritative Origin Refinement Atomic Transaction Engine, Permanent Protection
// of `item_v12_netherworld_broken_seal`, DAG / Zero-Arbitrage Verifier,
// Three-Era Combat Prep Multipliers & Immutable Copper Coffin Prep Snapshot
// ============================================================================

export type V12C06RefinementBatchMode = '1' | '10' | '100' | 'custom' | 'max';

export interface V12C06OriginRefinementPreview {
  ok: boolean;
  reasonCode:
    | 'READY'
    | 'MOD_DISABLED'
    | 'MODULE_ACCESS_DENIED'
    | 'SAVE_READ_ONLY'
    | 'OFFLINE_FORBIDDEN'
    | 'COMBAT_ACTIVITY_FORBIDDEN'
    | 'UNKNOWN_RECIPE'
    | 'PROTECTED_ITEM_FORBIDDEN'
    | 'INVALID_BATCH_COUNT'
    | 'INSUFFICIENT_MATERIAL'
    | 'INVENTORY_FULL_ROLLBACK'
    | 'OVERFLOW_GUARD';
  message: string;
  recipeId: string;
  inputId: string | null;
  outputId: string | null;
  availableInput: number;
  maxExecutableBatches: number;
  requestedBatches: number;
  inputRequired: number;
  outputProduced: number;
  willFreeInputSlot: boolean;
  outputStacksIntoExistingSlot: boolean;
  projectedSlotsAfter: number;
  inventorySlotCap: number;
}

export interface V12C06OriginRefinementExecutionResult {
  ok: boolean;
  idempotentReplay: boolean;
  reasonCode:
    | 'EXECUTED'
    | 'IDEMPOTENT_REPLAY'
    | V12C06OriginRefinementPreview['reasonCode']
    | 'ATOMIC_CONSERVATION_ROLLBACK';
  message: string;
  txId: string | null;
  recipeId: string;
  batchCount: number;
  inputId: string | null;
  inputConsumed: number;
  outputId: string | null;
  outputProduced: number;
  beforeInputQty: number;
  afterInputQty: number;
  beforeOutputQty: number;
  afterOutputQty: number;
}

const C06_REFINEMENT_TX_HISTORY_CAP = 200;

/**
 * WP-C09: Verify all 6 Origin Refinement recipes form a strict DAG with zero cycles
 * and zero arbitrage loops (unidirectional only).
 */
export function verifyV12C06OriginRefinementGraphAcyclic(): {
  ok: boolean;
  acyclic: boolean;
  zeroArbitrage: boolean;
  recipeCount: number;
  protectedItemZeroTouch: boolean;
  topologicalOrder: readonly string[];
} {
  const adj = new Map<string, string[]>();
  const inDegree = new Map<string, number>();
  let protectedItemZeroTouch = true;

  for (const r of V12_C06_ORIGIN_REFINEMENT_RECIPES) {
    if (
      V12_C06_PERMANENTLY_PROTECTED_ITEM_SET.has(r.inputId) ||
      V12_C06_PERMANENTLY_PROTECTED_ITEM_SET.has(r.outputId)
    ) {
      protectedItemZeroTouch = false;
    }
    if (!adj.has(r.inputId)) adj.set(r.inputId, []);
    if (!adj.has(r.outputId)) adj.set(r.outputId, []);
    if (!inDegree.has(r.inputId)) inDegree.set(r.inputId, 0);
    if (!inDegree.has(r.outputId)) inDegree.set(r.outputId, 0);
    adj.get(r.inputId)!.push(r.outputId);
    inDegree.set(r.outputId, (inDegree.get(r.outputId) ?? 0) + 1);
  }

  const queue: string[] = [];
  for (const [node, deg] of inDegree.entries()) {
    if (deg === 0) queue.push(node);
  }
  const order: string[] = [];
  while (queue.length > 0) {
    const u = queue.shift()!;
    order.push(u);
    for (const v of adj.get(u) ?? []) {
      const nextDeg = (inDegree.get(v) ?? 0) - 1;
      inDegree.set(v, nextDeg);
      if (nextDeg === 0) queue.push(v);
    }
  }

  const acyclic = order.length === inDegree.size;
  return {
    ok: acyclic && protectedItemZeroTouch && V12_C06_ORIGIN_REFINEMENT_RECIPES.length === 6,
    acyclic,
    zeroArbitrage: acyclic,
    recipeCount: V12_C06_ORIGIN_REFINEMENT_RECIPES.length,
    protectedItemZeroTouch,
    topologicalOrder: Object.freeze(order),
  };
}

/**
 * Pure read-only preview of an Origin Refinement transaction, including exact
 * full-bag slot-freeing simulation (consuming an entire input stack frees 1 slot
 * for a newly created output stack!).
 */
export function previewV12C06OriginRefinement(
  state: GameState,
  params: {
    recipeId: string;
    mode: V12C06RefinementBatchMode;
    customCount?: number;
    source?: 'online' | 'offline';
    inventorySlotCap?: number;
  }
): V12C06OriginRefinementPreview {
  const cap = params.inventorySlotCap ?? V12_C06_INVENTORY_SLOT_CAP;
  const fail = (
    reasonCode: V12C06OriginRefinementPreview['reasonCode'],
    message: string,
    extra?: Partial<V12C06OriginRefinementPreview>
  ): V12C06OriginRefinementPreview => ({
    ok: false,
    reasonCode,
    message,
    recipeId: params.recipeId,
    inputId: null,
    outputId: null,
    availableInput: 0,
    maxExecutableBatches: 0,
    requestedBatches: 0,
    inputRequired: 0,
    outputProduced: 0,
    willFreeInputSlot: false,
    outputStacksIntoExistingSlot: false,
    projectedSlotsAfter: state.inventory.length,
    inventorySlotCap: cap,
    ...extra,
  });

  if (params.source === 'offline') {
    return fail('OFFLINE_FORBIDDEN', '万道归源材料兑换仅支持在线操作，禁止离线自动结算。');
  }
  if (!state.settings?.enabledMods?.perfect_zhetian) {
    return fail('MOD_DISABLED', '《完美世界 × 遮天》扩展包未启用，禁止执行万道归源材料兑换。');
  }
  const writeCheck = checkGlobalSaveWriteAccess(
    state,
    getDeterministicStateNow(state),
    '万道归源材料兑换'
  );
  if (!writeCheck.allowed) {
    return fail('SAVE_READ_ONLY', writeCheck.reason ?? '当前存档处于只读状态，禁止执行材料兑换。');
  }
  const modAccess = resolveV12C06ModuleAccess(state, 'materialExchange');
  if (!modAccess.operationAllowed) {
    return fail('MODULE_ACCESS_DENIED', modAccess.reason);
  }
  if (state.activity.type === 'combat') {
    return fail('COMBAT_ACTIVITY_FORBIDDEN', '战斗进行中禁止执行万道归源材料兑换，请先退出战斗。');
  }

  const recipe = V12_C06_ORIGIN_REFINEMENT_RECIPE_MAP[params.recipeId];
  if (!recipe) {
    return fail('UNKNOWN_RECIPE', `未知的万道归源配方：${params.recipeId}`);
  }
  if (
    V12_C06_PERMANENTLY_PROTECTED_ITEM_SET.has(recipe.inputId) ||
    V12_C06_PERMANENTLY_PROTECTED_ITEM_SET.has(recipe.outputId)
  ) {
    return fail('PROTECTED_ITEM_FORBIDDEN', '该配方涉及永久受保护纪念物品，已强制阻断。', {
      inputId: recipe.inputId,
      outputId: recipe.outputId,
    });
  }

  const availableInput = getItemCount(state, recipe.inputId);
  const maxExecutableBatches = Math.floor(availableInput / recipe.inputQty);

  let requestedBatches = 0;
  if (params.mode === '1') requestedBatches = 1;
  else if (params.mode === '10') requestedBatches = 10;
  else if (params.mode === '100') requestedBatches = 100;
  else if (params.mode === 'max') requestedBatches = maxExecutableBatches;
  else if (params.mode === 'custom') {
    const c = params.customCount;
    if (typeof c !== 'number' || !Number.isFinite(c) || !Number.isSafeInteger(c) || c <= 0) {
      return fail('INVALID_BATCH_COUNT', '自定义兑换次数必须为正安全整数。', {
        inputId: recipe.inputId,
        outputId: recipe.outputId,
        availableInput,
        maxExecutableBatches,
      });
    }
    requestedBatches = c;
  } else {
    return fail('INVALID_BATCH_COUNT', '无效的批量兑换模式。', {
      inputId: recipe.inputId,
      outputId: recipe.outputId,
      availableInput,
      maxExecutableBatches,
    });
  }

  if (requestedBatches <= 0) {
    return fail('INSUFFICIENT_MATERIAL', `材料【${ITEMS[recipe.inputId]?.name ?? recipe.inputId}】不足，无法兑换。`, {
      inputId: recipe.inputId,
      outputId: recipe.outputId,
      availableInput,
      maxExecutableBatches,
    });
  }

  const inputRequired = requestedBatches * recipe.inputQty;
  const outputProduced = requestedBatches * recipe.outputQty;
  if (
    !Number.isSafeInteger(inputRequired) ||
    !Number.isSafeInteger(outputProduced) ||
    inputRequired <= 0 ||
    outputProduced <= 0
  ) {
    return fail('OVERFLOW_GUARD', '兑换数量超出安全整数范围，已阻断。', {
      inputId: recipe.inputId,
      outputId: recipe.outputId,
      availableInput,
      maxExecutableBatches,
      requestedBatches,
    });
  }

  if (availableInput < inputRequired) {
    return fail(
      'INSUFFICIENT_MATERIAL',
      `材料【${ITEMS[recipe.inputId]?.name ?? recipe.inputId}】不足：需 ${inputRequired}，当前仅 ${availableInput}。`,
      {
        inputId: recipe.inputId,
        outputId: recipe.outputId,
        availableInput,
        maxExecutableBatches,
        requestedBatches,
        inputRequired,
        outputProduced,
      }
    );
  }

  // Exact full-bag slot-freeing calculation:
  // If we consume all input stacks of `recipe.inputId`, count how many inventory slots will be freed.
  const inputStackCount = state.inventory.filter((it) => it.itemId === recipe.inputId).length;
  let slotsFreed = 0;
  if (inputRequired === availableInput) {
    slotsFreed = inputStackCount;
  } else {
    let rem = inputRequired;
    for (let i = state.inventory.length - 1; i >= 0 && rem > 0; i--) {
      const entry = state.inventory[i];
      if (entry.itemId !== recipe.inputId) continue;
      if (entry.quantity <= rem) {
        rem -= entry.quantity;
        slotsFreed += 1;
      } else {
        rem = 0;
      }
    }
  }
  const outputDef = ITEMS[recipe.outputId];
  const outputStacksIntoExistingSlot = Boolean(
    outputDef?.stackable && state.inventory.some((it) => it.itemId === recipe.outputId)
  );
  const additionalSlotsNeeded = outputStacksIntoExistingSlot ? 0 : 1;
  const projectedSlotsAfter = state.inventory.length - slotsFreed + additionalSlotsNeeded;

  if (projectedSlotsAfter > cap) {
    return fail(
      'INVENTORY_FULL_ROLLBACK',
      `背包槽位已满（${state.inventory.length}/${cap}），且本次兑换无法腾出空位，已中止交易。`,
      {
        inputId: recipe.inputId,
        outputId: recipe.outputId,
        availableInput,
        maxExecutableBatches,
        requestedBatches,
        inputRequired,
        outputProduced,
        willFreeInputSlot: slotsFreed > 0,
        outputStacksIntoExistingSlot,
        projectedSlotsAfter,
      }
    );
  }

  return {
    ok: true,
    reasonCode: 'READY',
    message: `可执行【${recipe.label}】×${requestedBatches}：消耗 ${inputRequired}，产出 ${outputProduced}。`,
    recipeId: recipe.id,
    inputId: recipe.inputId,
    outputId: recipe.outputId,
    availableInput,
    maxExecutableBatches,
    requestedBatches,
    inputRequired,
    outputProduced,
    willFreeInputSlot: slotsFreed > 0,
    outputStacksIntoExistingSlot,
    projectedSlotsAfter,
    inventorySlotCap: cap,
  };
}

/**
 * WP-C03 ~ WP-C13: Single authoritative atomic Origin Refinement transaction entry.
 * Enforces txId idempotency, full-bag slot-freeing atomicity, rollback on any anomaly,
 * permanent protection of `item_v12_netherworld_broken_seal`, and zero arbitrage.
 */
export function executeV12C06OriginRefinement(
  state: GameState,
  params: {
    recipeId: string;
    mode: V12C06RefinementBatchMode;
    customCount?: number;
    txId?: string;
    now?: number;
    source?: 'online' | 'offline';
    inventorySlotCap?: number;
  }
): V12C06OriginRefinementExecutionResult {
  const ts = params.now ?? getDeterministicStateNow(state);
  const c06 = state.volume12?.c06;
  const txId =
    typeof params.txId === 'string' && params.txId.trim().length > 0
      ? params.txId.trim()
      : `c06_ref_${params.recipeId}_${ts}_${(c06?.refinementTxHistory?.length ?? 0) + 1}`;

  // 1. Idempotency check BEFORE any balance check or mutation
  if (c06?.refinementTxHistory) {
    const existing = c06.refinementTxHistory.find((rec) => rec.txId === txId);
    if (existing) {
      const curIn = getItemCount(state, existing.inputId);
      const curOut = getItemCount(state, existing.outputId);
      return {
        ok: true,
        idempotentReplay: true,
        reasonCode: 'IDEMPOTENT_REPLAY',
        message: `兑换事务 ${txId} 已执行，幂等返回（无重复扣减/发放）。`,
        txId,
        recipeId: existing.recipeId,
        batchCount: existing.batchCount,
        inputId: existing.inputId,
        inputConsumed: 0,
        outputId: existing.outputId,
        outputProduced: 0,
        beforeInputQty: curIn,
        afterInputQty: curIn,
        beforeOutputQty: curOut,
        afterOutputQty: curOut,
      };
    }
  }

  // 2. Full pre-validation via pure preview
  const preview = previewV12C06OriginRefinement(state, {
    recipeId: params.recipeId,
    mode: params.mode,
    customCount: params.customCount,
    source: params.source,
    inventorySlotCap: params.inventorySlotCap,
  });
  if (!preview.ok || !preview.inputId || !preview.outputId) {
    const curIn = preview.inputId ? getItemCount(state, preview.inputId) : 0;
    const curOut = preview.outputId ? getItemCount(state, preview.outputId) : 0;
    return {
      ok: false,
      idempotentReplay: false,
      reasonCode: preview.reasonCode,
      message: preview.message,
      txId: null,
      recipeId: params.recipeId,
      batchCount: 0,
      inputId: preview.inputId,
      inputConsumed: 0,
      outputId: preview.outputId,
      outputProduced: 0,
      beforeInputQty: curIn,
      afterInputQty: curIn,
      beforeOutputQty: curOut,
      afterOutputQty: curOut,
    };
  }

  // 3. Atomic execution with inventory snapshot rollback safety
  const invSnapshot = state.inventory.map((item) => ({ ...item }));
  const protectedBefore = Object.fromEntries(
    V12_C06_PERMANENTLY_PROTECTED_ITEM_IDS.map((pid) => [pid, getItemCount(state, pid)])
  );
  const beforeIn = getItemCount(state, preview.inputId);
  const beforeOut = getItemCount(state, preview.outputId);

  const removed = removeItemFromInventory(state, preview.inputId, preview.inputRequired);
  if (!removed) {
    state.inventory = invSnapshot;
    return {
      ok: false,
      idempotentReplay: false,
      reasonCode: 'ATOMIC_CONSERVATION_ROLLBACK',
      message: '原子扣减失败，已完整回滚背包。',
      txId: null,
      recipeId: preview.recipeId,
      batchCount: 0,
      inputId: preview.inputId,
      inputConsumed: 0,
      outputId: preview.outputId,
      outputProduced: 0,
      beforeInputQty: beforeIn,
      afterInputQty: beforeIn,
      beforeOutputQty: beforeOut,
      afterOutputQty: beforeOut,
    };
  }

  addItemToInventory(state, preview.outputId, preview.outputProduced);

  const afterIn = getItemCount(state, preview.inputId);
  const afterOut = getItemCount(state, preview.outputId);
  const protectedIntact = V12_C06_PERMANENTLY_PROTECTED_ITEM_IDS.every(
    (pid) => getItemCount(state, pid) === protectedBefore[pid]
  );

  if (
    beforeIn - afterIn !== preview.inputRequired ||
    afterOut - beforeOut !== preview.outputProduced ||
    afterIn < 0 ||
    afterOut < 0 ||
    state.inventory.length > preview.inventorySlotCap ||
    !protectedIntact
  ) {
    state.inventory = invSnapshot;
    return {
      ok: false,
      idempotentReplay: false,
      reasonCode: 'ATOMIC_CONSERVATION_ROLLBACK',
      message: '原子守恒或保护物品校验异常，已完整回滚背包。',
      txId: null,
      recipeId: preview.recipeId,
      batchCount: 0,
      inputId: preview.inputId,
      inputConsumed: 0,
      outputId: preview.outputId,
      outputProduced: 0,
      beforeInputQty: beforeIn,
      afterInputQty: beforeIn,
      beforeOutputQty: beforeOut,
      afterOutputQty: beforeOut,
    };
  }

  const ensuredC06 = ensureV12C06State(state);
  ensuredC06.refinementTxHistory = ensuredC06.refinementTxHistory ?? [];
  const txRecord: Volume12C06RefinementTxRecord = {
    txId,
    recipeId: preview.recipeId,
    batchCount: preview.requestedBatches,
    inputId: preview.inputId,
    inputConsumed: preview.inputRequired,
    outputId: preview.outputId,
    outputProduced: preview.outputProduced,
    executedAt: ts,
  };
  ensuredC06.refinementTxHistory.push(txRecord);
  if (ensuredC06.refinementTxHistory.length > C06_REFINEMENT_TX_HISTORY_CAP) {
    ensuredC06.refinementTxHistory = ensuredC06.refinementTxHistory.slice(-C06_REFINEMENT_TX_HISTORY_CAP);
  }

  return {
    ok: true,
    idempotentReplay: false,
    reasonCode: 'EXECUTED',
    message: `万道归源兑换成功：消耗 ${ITEMS[preview.inputId]?.name ?? preview.inputId} ×${preview.inputRequired}，获得 ${ITEMS[preview.outputId]?.name ?? preview.outputId} ×${preview.outputProduced}。`,
    txId,
    recipeId: preview.recipeId,
    batchCount: preview.requestedBatches,
    inputId: preview.inputId,
    inputConsumed: preview.inputRequired,
    outputId: preview.outputId,
    outputProduced: preview.outputProduced,
    beforeInputQty: beforeIn,
    afterInputQty: afterIn,
    beforeOutputQty: beforeOut,
    afterOutputQty: afterOut,
  };
}

/**
 * WP-C15: Exact relative multiplication helper for the 4 Three-Era combat prep proofs
 * and 16-combination bitmask (0..15).
 */
export function computeV12C06ThreeEraMultipliers(proofs: Volume12C06ThreeEraProofs): {
  multipliers: Volume12C06CopperCoffinPrepMultipliers;
  combinationMask: number;
  activeLabels: readonly string[];
} {
  const past = Boolean(proofs.past);
  const present = Boolean(proofs.present);
  const future = Boolean(proofs.future);
  const convergence = Boolean(proofs.convergence);

  const multipliers: Volume12C06CopperCoffinPrepMultipliers = Object.freeze({
    outputSuppressMult: past ? V12_C06_THREE_ERA_PREP_AUTHORITY.past.multiplier : 1,
    recoverySuppressMult: present ? V12_C06_THREE_ERA_PREP_AUTHORITY.present.multiplier : 1,
    counterDamageMult: future ? V12_C06_THREE_ERA_PREP_AUTHORITY.future.multiplier : 1,
    shieldMult: convergence ? V12_C06_THREE_ERA_PREP_AUTHORITY.convergence.multiplier : 1,
    healMult: convergence ? V12_C06_THREE_ERA_PREP_AUTHORITY.convergence.multiplier : 1,
  });

  const combinationMask =
    (past ? 1 : 0) | (present ? 2 : 0) | (future ? 4 : 0) | (convergence ? 8 : 0);

  const activeLabels: string[] = [];
  if (past) activeLabels.push(V12_C06_THREE_ERA_PREP_AUTHORITY.past.label);
  if (present) activeLabels.push(V12_C06_THREE_ERA_PREP_AUTHORITY.present.label);
  if (future) activeLabels.push(V12_C06_THREE_ERA_PREP_AUTHORITY.future.label);
  if (convergence) activeLabels.push(V12_C06_THREE_ERA_PREP_AUTHORITY.convergence.label);

  return {
    multipliers,
    combinationMask,
    activeLabels: Object.freeze(activeLabels),
  };
}

function computePrepSnapshotSignature(parts: {
  capturedAt: number;
  eligible: boolean;
  proofs: Volume12C06ThreeEraProofs;
  multipliers: Volume12C06CopperCoffinPrepMultipliers;
  combinationMask: number;
}): string {
  const raw = [
    'v12.c06.prep_snapshot.1',
    parts.capturedAt,
    parts.eligible ? 1 : 0,
    parts.proofs.past ? 1 : 0,
    parts.proofs.present ? 1 : 0,
    parts.proofs.future ? 1 : 0,
    parts.proofs.convergence ? 1 : 0,
    parts.multipliers.outputSuppressMult,
    parts.multipliers.recoverySuppressMult,
    parts.multipliers.counterDamageMult,
    parts.multipliers.shieldMult,
    parts.multipliers.healMult,
    parts.combinationMask,
  ].join('|');
  // Deterministic FNV-1a 32-bit hex signature (browser-safe, Node-crypto-free)
  let h = 0x811c9dc5;
  for (let i = 0; i < raw.length; i++) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return `c06prep_${h.toString(16).padStart(8, '0')}`;
}

/**
 * WP-C17 / WP-C18: Construct an immutable Copper Coffin combat-start preparation snapshot
 * from verified raw evidence (re-normalized first so forged isolated booleans are stripped).
 * Strictly does NOT launch Copper Coffin combat or mutate `copperCoffin.tierFirstCleared`.
 */
export function buildV12C06CopperCoffinPrepSnapshot(
  state: GameState,
  now?: number
): Volume12C06CopperCoffinPrepSnapshot {
  const ts = now ?? getDeterministicStateNow(state);
  const eligibility = hasVerifiedV12C06TrueEndingEligibility(state);
  const modAccess = resolveV12C06ModuleAccess(state, 'threeEraInvestigation');
  const modEnabled = Boolean(state.settings?.enabledMods?.perfect_zhetian);
  const eligible = modEnabled && eligibility.eligible && modAccess.operationAllowed;

  if (state.volume12?.c06) {
    reconcileV12C06SaveNormalization(state, ts, { preserveInFlightCopperCoffin: true });
  }
  const c06 = state.volume12?.c06;
  const proofs: Readonly<Volume12C06ThreeEraProofs> = Object.freeze(
    eligible && c06
      ? {
          past: Boolean(c06.threeEraProofs.past),
          present: Boolean(c06.threeEraProofs.present),
          future: Boolean(c06.threeEraProofs.future),
          convergence: Boolean(c06.threeEraProofs.convergence),
        }
      : { past: false, present: false, future: false, convergence: false }
  );
  const storyEvidence: Readonly<Volume12C06ThreeEraStoryEvidence> = Object.freeze(
    eligible && c06?.threeEraStoryEvidence
      ? {
          past: Boolean(c06.threeEraStoryEvidence.past),
          present: Boolean(c06.threeEraStoryEvidence.present),
          future: Boolean(c06.threeEraStoryEvidence.future),
          convergence: Boolean(c06.threeEraStoryEvidence.convergence),
        }
      : { past: false, present: false, future: false, convergence: false }
  );

  const { multipliers, combinationMask, activeLabels } = computeV12C06ThreeEraMultipliers(proofs);
  const visitedMaps = Object.freeze([...(c06?.visitedMaps ?? [])]);
  const completedNodes = Object.freeze([...(c06?.completedExploreNodes ?? [])]);
  const completedQuests = Object.freeze([...(c06?.completedQuests ?? [])]);
  const solvedPuzzles = Object.freeze(
    Object.entries(c06?.puzzleProgress ?? {})
      .filter(([, p]) => Boolean(p?.completed))
      .map(([id]) => id)
  );

  const signature = computePrepSnapshotSignature({
    capturedAt: ts,
    eligible,
    proofs,
    multipliers,
    combinationMask,
  });

  return Object.freeze({
    schemaVersion: 'v12.c06.prep_snapshot.1' as const,
    capturedAt: ts,
    eligible,
    proofs,
    storyEvidence,
    multipliers,
    combinationMask,
    activeLabels,
    evidenceRefs: Object.freeze({
      visitedMaps,
      completedNodes,
      completedQuests,
      solvedPuzzles,
    }),
    signature,
  });
}

/**
 * Validate an immutable Copper Coffin prep snapshot (used by IMPL-D combat start & tests)
 * to ensure zero tampering, exact multiplier correspondence, and valid signature.
 */
export function validateV12C06CopperCoffinPrepSnapshot(
  snapshot: unknown
): { ok: boolean; errors: readonly string[] } {
  const errors: string[] = [];
  if (!snapshot || typeof snapshot !== 'object') {
    return { ok: false, errors: Object.freeze(['Snapshot is missing or non-object.']) };
  }
  const s = snapshot as Volume12C06CopperCoffinPrepSnapshot;
  if (s.schemaVersion !== 'v12.c06.prep_snapshot.1') {
    errors.push(`Invalid schemaVersion: ${String(s.schemaVersion)}`);
  }
  if (typeof s.capturedAt !== 'number' || !Number.isFinite(s.capturedAt) || s.capturedAt <= 0) {
    errors.push(`Invalid capturedAt: ${String(s.capturedAt)}`);
  }
  if (!s.proofs || !s.multipliers) {
    errors.push('Missing proofs or multipliers.');
    return { ok: false, errors: Object.freeze(errors) };
  }
  const recomputed = computeV12C06ThreeEraMultipliers(s.proofs);
  if (s.combinationMask !== recomputed.combinationMask) {
    errors.push(`combinationMask mismatch: ${s.combinationMask} vs ${recomputed.combinationMask}`);
  }
  if (
    s.multipliers.outputSuppressMult !== recomputed.multipliers.outputSuppressMult ||
    s.multipliers.recoverySuppressMult !== recomputed.multipliers.recoverySuppressMult ||
    s.multipliers.counterDamageMult !== recomputed.multipliers.counterDamageMult ||
    s.multipliers.shieldMult !== recomputed.multipliers.shieldMult ||
    s.multipliers.healMult !== recomputed.multipliers.healMult
  ) {
    errors.push('Multiplier mismatch with proofs.');
  }
  const expectedSig = computePrepSnapshotSignature({
    capturedAt: s.capturedAt,
    eligible: Boolean(s.eligible),
    proofs: s.proofs,
    multipliers: s.multipliers,
    combinationMask: s.combinationMask,
  });
  if (s.signature !== expectedSig) {
    errors.push(`Signature mismatch: expected=${expectedSig}, actual=${String(s.signature)}`);
  }
  return { ok: errors.length === 0, errors: Object.freeze(errors) };
}

/**
 * Structured overview for IMPL-C minimal usable UI (`万道归源` & `三世调查与准备`).
 */
export function getV12C06RefinementAndPrepOverview(state: GameState, now?: number) {
  const ts = now ?? getDeterministicStateNow(state);
  const recipes = V12_C06_ORIGIN_REFINEMENT_RECIPES.map((r) => ({
    recipe: r,
    inputName: ITEMS[r.inputId]?.name ?? r.inputId,
    outputName: ITEMS[r.outputId]?.name ?? r.outputId,
    inputCount: getItemCount(state, r.inputId),
    outputCount: getItemCount(state, r.outputId),
    preview1: previewV12C06OriginRefinement(state, { recipeId: r.id, mode: '1' }),
    previewMax: previewV12C06OriginRefinement(state, { recipeId: r.id, mode: 'max' }),
  }));
  const prepSnapshot = buildV12C06CopperCoffinPrepSnapshot(state, ts);
  return {
    now: ts,
    recipes,
    protectedItems: V12_C06_PERMANENTLY_PROTECTED_ITEM_IDS.map((id) => ({
      id,
      name: ITEMS[id]?.name ?? id,
      count: getItemCount(state, id),
    })),
    prepSnapshot,
    prepAuthority: V12_C06_THREE_ERA_PREP_AUTHORITY,
    recentTxCount: state.volume12?.c06?.refinementTxHistory?.length ?? 0,
    moduleWiring: V12_C06_MODULE_WIRING,
  };
}

// ============================================================================
// IMPL-D (WP-D04 ~ WP-D22 / WP-D29):
// Four-Tier Copper Coffin Gate Authority, Atomic Victory Settlement, Single Shared Cooldown,
// and Minimal Usable UI Overview
// ============================================================================

export interface V12C06CopperCoffinTierAccessResult {
  tier: Volume12C06CopperCoffinTier;
  code: 'I' | 'II' | 'III' | 'IV';
  name: string;
  allowed: boolean;
  gateUnlocked: boolean;
  onCooldown: boolean;
  respawnRemainingSec: number;
  sharedRespawnUntil: number | null;
  missingGates: string[];
  reason: string;
}

export function evaluateV12C06CopperCoffinTierAccess(
  state: GameState,
  tier: Volume12C06CopperCoffinTier,
  now?: number
): V12C06CopperCoffinTierAccessResult {
  const ts = now ?? getDeterministicStateNow(state);
  const gateCfg = V12_C06_COPPER_COFFIN_TIER_GATES[tier];
  const writeGate = checkGlobalSaveWriteAccess(state, ts, `挑战三世铜棺之主·${gateCfg.code}档`);
  if (!writeGate.allowed) {
    return {
      tier,
      code: gateCfg.code,
      name: gateCfg.name,
      allowed: false,
      gateUnlocked: false,
      onCooldown: false,
      respawnRemainingSec: 0,
      sharedRespawnUntil: null,
      missingGates: ['save_read_only'],
      reason: writeGate.reason ?? '当前存档处于只读保护状态，禁止挑战三世铜棺之主。',
    };
  }
  if (!state.settings?.enabledMods?.perfect_zhetian) {
    return {
      tier,
      code: gateCfg.code,
      name: gateCfg.name,
      allowed: false,
      gateUnlocked: false,
      onCooldown: false,
      respawnRemainingSec: 0,
      sharedRespawnUntil: null,
      missingGates: ['mod:perfect_zhetian'],
      reason: '未启用《完美/遮天》扩展包，无法挑战三世铜棺之主。',
    };
  }
  const modAccess = resolveV12C06ModuleAccess(state, 'copperCoffinChallenge');
  if (!modAccess.operationAllowed) {
    return {
      tier,
      code: gateCfg.code,
      name: gateCfg.name,
      allowed: false,
      gateUnlocked: false,
      onCooldown: false,
      respawnRemainingSec: 0,
      sharedRespawnUntil: null,
      missingGates: [modAccess.denialCode],
      reason: modAccess.reason,
    };
  }

  const c06 = ensureV12C06State(state);
  const completedQuests = new Set(c06.completedQuests ?? []);
  const missingGates: string[] = [];

  for (const req of gateCfg.requires) {
    if (req === 'v12_true_ending_shatter_origin') {
      continue; // Already verified by resolveV12C06ModuleAccess
    }
    if (req.startsWith('quest_complete:')) {
      const qId = req.slice('quest_complete:'.length);
      if (!completedQuests.has(qId)) {
        missingGates.push(`完成主线任务【${qId}】`);
      }
    } else if (req.startsWith('boss_tier_clear:tier_')) {
      const prevTier = Number(req.slice('boss_tier_clear:tier_'.length)) as Volume12C06CopperCoffinTier;
      if (!c06.copperCoffin.tierFirstCleared[prevTier]) {
        missingGates.push(`首次击败铜棺 ${V12_C06_COPPER_COFFIN_TIER_STATS[prevTier].code} 档`);
      }
    } else if (req.startsWith('three_era_proof:')) {
      const era = req.slice('three_era_proof:'.length) as 'past' | 'present' | 'future';
      if (!c06.threeEraProofs[era]) {
        const eraLabel = era === 'past' ? '过去之世' : era === 'present' ? '现在之世' : '未来之世';
        missingGates.push(`完成【${eraLabel}】三世溯源实证`);
      }
    }
  }

  const gateUnlocked = missingGates.length === 0;
  const rawRespawn = state.bossRespawns?.[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] ?? 0;
  const sharedRespawnUntil =
    typeof rawRespawn === 'number' && Number.isFinite(rawRespawn) && rawRespawn > 0
      ? Math.floor(rawRespawn)
      : null;
  const onCooldown = sharedRespawnUntil !== null && sharedRespawnUntil > ts;
  const respawnRemainingSec = onCooldown ? Math.ceil((sharedRespawnUntil! - ts) / 1000) : 0;

  if (!gateUnlocked) {
    return {
      tier,
      code: gateCfg.code,
      name: gateCfg.name,
      allowed: false,
      gateUnlocked: false,
      onCooldown,
      respawnRemainingSec,
      sharedRespawnUntil,
      missingGates,
      reason: `尚未满足铜棺 ${gateCfg.code} 档【${gateCfg.name}】解锁条件：缺少 ${missingGates.join('、')}。`,
    };
  }
  if (onCooldown) {
    return {
      tier,
      code: gateCfg.code,
      name: gateCfg.name,
      allowed: false,
      gateUnlocked: true,
      onCooldown: true,
      respawnRemainingSec,
      sharedRespawnUntil,
      missingGates: [],
      reason: `【三世铜棺之主】四档共享冷却中，剩余 ${respawnRemainingSec} 秒（切换档位不可重置冷却）。`,
    };
  }
  return {
    tier,
    code: gateCfg.code,
    name: gateCfg.name,
    allowed: true,
    gateUnlocked: true,
    onCooldown: false,
    respawnRemainingSec: 0,
    sharedRespawnUntil,
    missingGates: [],
    reason: `已满足铜棺 ${gateCfg.code} 档【${gateCfg.name}】在线挑战条件。`,
  };
}

export interface V12C06CopperCoffinVictorySettlementResult {
  ok: boolean;
  tier: Volume12C06CopperCoffinTier;
  isFirstClear: boolean;
  creditedUnits: number;
  creditedPoints: number;
  marksGranted: number;
  sharedRespawnSec: number;
  sharedRespawnUntil: number | null;
  equipmentDropped: null;
  futureEquipmentDropClosed: true;
  reasonCode: string;
  message: string;
}

/**
 * WP-D18 ~ WP-D22: Atomic victory settlement for Four-Tier Copper Coffin Trials.
 * - First clear grants ONLY firstClearAttrPoints (2000/4000/7000/11000) + marks (1/3/8/20),
 *   strictly EXCLUDING repeat points.
 * - Repeat clear grants repeatAttrPoints (500/1200/2500/6000) + marks (1/3/8/20).
 * - Full-bag / atomic failure rolls back everything (0 marks, 0 attr points, 0 fake first clear, 0 respawn).
 * - Sets single shared cooldown `state.bossRespawns['special_boss_copper_coffin_lord']` (3600/5400/7200/10800s).
 * - Strictly blocks future IMPL-E terminal equipment random drop (`equipmentDropped: null`).
 */
export function settleV12C06CopperCoffinVictory(
  state: GameState,
  params: {
    tier: Volume12C06CopperCoffinTier;
    now?: number;
    inventorySlotCap?: number;
  }
): V12C06CopperCoffinVictorySettlementResult {
  const ts = params.now ?? getDeterministicStateNow(state);
  const tier = params.tier;
  const rewCfg = V12_C06_COPPER_COFFIN_TIER_REWARDS[tier];
  const statCfg = V12_C06_COPPER_COFFIN_TIER_STATS[tier];

  if (!rewCfg || !statCfg) {
    return {
      ok: false,
      tier,
      isFirstClear: false,
      creditedUnits: 0,
      creditedPoints: 0,
      marksGranted: 0,
      sharedRespawnSec: 0,
      sharedRespawnUntil: null,
      equipmentDropped: null,
      futureEquipmentDropClosed: true,
      reasonCode: 'INVALID_TIER',
      message: '非法铜棺挑战档位，拒绝结算。',
    };
  }

  const modAccess = resolveV12C06ModuleAccess(state, 'copperCoffinChallenge');
  if (!modAccess.operationAllowed) {
    return {
      ok: false,
      tier,
      isFirstClear: false,
      creditedUnits: 0,
      creditedPoints: 0,
      marksGranted: 0,
      sharedRespawnSec: 0,
      sharedRespawnUntil: null,
      equipmentDropped: null,
      futureEquipmentDropClosed: true,
      reasonCode: modAccess.denialCode,
      message: modAccess.reason,
    };
  }

  const c06 = ensureV12C06State(state);
  const firstClearSourceId = rewCfg.firstClearRewardSourceId;
  const alreadyFirstCleared =
    Boolean(c06.copperCoffin.tierFirstCleared[tier]) ||
    c06.claimedC06OnceRewardIds.includes(firstClearSourceId);
  const isFirstClear = !alreadyFirstCleared;

  const killSeq = Math.max(1, state.codex?.monsters?.[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] ?? 1);
  const sourceId = isFirstClear ? firstClearSourceId : rewCfg.repeatRewardSourceId;
  const txKey = isFirstClear
    ? `c06_once:${firstClearSourceId}`
    : `c06_coffin_repeat:t${tier}:${ts}:${killSeq}`;
  const overrideUnits = isFirstClear ? rewCfg.firstClearUnits : rewCfg.repeatUnits;

  const settleRes = settleV12C06UnifiedRewardSource(state, {
    sourceId,
    txKey,
    proofVerified: true,
    overrideUnits,
    materialGrants: [{ itemId: 'mat_v12_c06_copper_coffin_mark', quantity: rewCfg.copperCoffinMarks }],
    inventorySlotCap: params.inventorySlotCap,
    now: ts,
  });

  if (!settleRes.ok) {
    return {
      ok: false,
      tier,
      isFirstClear: false,
      creditedUnits: 0,
      creditedPoints: 0,
      marksGranted: 0,
      sharedRespawnSec: 0,
      sharedRespawnUntil: c06.copperCoffin.sharedRespawnUntil,
      equipmentDropped: null,
      futureEquipmentDropClosed: true,
      reasonCode: settleRes.reasonCode,
      message: settleRes.message,
    };
  }

  // Record verified first-clear & lastVictoryTier
  if (isFirstClear) {
    c06.copperCoffin.tierFirstCleared[tier] = true;
    if (tier > c06.copperCoffin.highestClearedTier) {
      c06.copperCoffin.highestClearedTier = tier;
    }
  }
  c06.copperCoffin.lastVictoryTier = tier;

  // Single shared cooldown authority: NEVER shortened by clock rollback
  if (!state.bossRespawns) state.bossRespawns = {};
  const existingRespawn = state.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] ?? 0;
  const nextRespawnUntil = Math.max(
    Number.isFinite(existingRespawn) ? Math.floor(existingRespawn) : 0,
    ts + rewCfg.sharedRespawnSec * 1000
  );
  state.bossRespawns[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] = nextRespawnUntil;
  c06.copperCoffin.sharedRespawnUntil = nextRespawnUntil;

  // Ensure defeatedBosses has the unique boss ID so sanitizer preserves real evidence
  if (!state.defeatedBosses.includes(V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID)) {
    state.defeatedBosses.push(V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID);
  }
  reconcileV12C06SaveNormalization(state, ts);

  const label = isFirstClear ? '首胜' : '重复通关';
  return {
    ok: true,
    tier,
    isFirstClear,
    creditedUnits: settleRes.creditedUnits,
    creditedPoints: settleRes.creditedPoints,
    marksGranted: rewCfg.copperCoffinMarks,
    sharedRespawnSec: rewCfg.sharedRespawnSec,
    sharedRespawnUntil: nextRespawnUntil,
    equipmentDropped: null,
    futureEquipmentDropClosed: true,
    reasonCode: 'SETTLED',
    message: `【三世铜棺之主·${statCfg.code}档（${statCfg.name}）】${label}！获得本源属性点 +${settleRes.creditedPoints} 点、铜棺印记 ×${rewCfg.copperCoffinMarks}；进入四档共享冷却（${Math.round(rewCfg.sharedRespawnSec / 60)} 分钟）。`,
  };
}

/**
 * WP-D29: Structured overview for minimal usable Copper Coffin UI & real HUD.
 */
export function getV12C06CopperCoffinOverview(state: GameState, now?: number) {
  const ts = now ?? getDeterministicStateNow(state);
  const c06 = state.volume12?.c06;
  const prepSnapshot = buildV12C06CopperCoffinPrepSnapshot(state, ts);
  const rawRespawn = state.bossRespawns?.[V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID] ?? 0;
  const sharedRespawnUntil =
    typeof rawRespawn === 'number' && Number.isFinite(rawRespawn) && rawRespawn > 0
      ? Math.floor(rawRespawn)
      : null;
  const respawnRemainingSec =
    sharedRespawnUntil !== null && sharedRespawnUntil > ts
      ? Math.ceil((sharedRespawnUntil - ts) / 1000)
      : 0;

  const tiers = V12_C06_COPPER_COFFIN_TIERS.map((tier) => ({
    tier,
    stat: V12_C06_COPPER_COFFIN_TIER_STATS[tier],
    gate: V12_C06_COPPER_COFFIN_TIER_GATES[tier],
    mech: V12_C06_COPPER_COFFIN_TIER_MECHS[tier],
    reward: V12_C06_COPPER_COFFIN_TIER_REWARDS[tier],
    access: evaluateV12C06CopperCoffinTierAccess(state, tier, ts),
    firstCleared: Boolean(c06?.copperCoffin?.tierFirstCleared?.[tier]),
  }));

  return {
    now: ts,
    bossId: V12_C06_LEGACY_COPPER_COFFIN_BOSS_ID,
    canonicalArenaMapId: V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
    legacyCompatMapId: V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
    highestClearedTier: c06?.copperCoffin?.highestClearedTier ?? 0,
    lastVictoryTier: c06?.copperCoffin?.lastVictoryTier ?? null,
    marksCount: getItemCount(state, 'mat_v12_c06_copper_coffin_mark'),
    sharedRespawnUntil,
    respawnRemainingSec,
    onlineOnly: true as const,
    terminalEquipmentWired: V12_C06_MODULE_WIRING.terminalEquipment,
    prepSnapshot,
    activeSession: state.combat?.c06CopperCoffin ?? null,
    tiers,
  };
}