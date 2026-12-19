// Stage XII-CONTENT-06-IMPL-A (WP-A04 ~ WP-A16):
// Production C06 Maps DAG, 88 Exploration Nodes (32 main / 24 side / 16 hidden / 16 repeat),
// 8 Main Quests, 12 Side Quests, 8 Puzzles (32 stages / 128 options), 5 Materials,
// 176-row Unified Reward Registry, Atomic Unified C05 Primordial Ledger Settlement,
// and Single Activity Slot + Inventory Transaction Safety.

import type {
  ExplorationNodeDefinition,
  GameState,
  PuzzleDefinition,
  Volume12C06MapCode,
  Volume12C06MapId,
  Volume12C06ModuleKey,
  Volume12C06PurificationZoneId,
  Volume12C06RegionBossId,
  Volume12C06State,
} from '../types';
import {
  V12_C06_INTEGER_SETTLEMENT_AUTHORITY,
  V12_C06_MAIN_QUEST_MAP,
  V12_C06_MAP_CODE_TO_ID,
  V12_C06_MAP_DESCRIPTOR_MAP,
  V12_C06_MAP_IDS,
  V12_C06_MATERIAL_ECONOMY_R1_INTEGRITY,
  V12_C06_NODE_MAP,
  V12_C06_PURIFICATION_IDLE_TIERS,
  V12_C06_PUZZLE_MAP,
  V12_C06_REGION_BOSS_IDS,
  V12_C06_REGION_BOSS_MECH_MAP,
  V12_C06_REGION_BOSS_ZONE_MAP,
  V12_C06_RESIDUAL_ENEMY_IDS,
  V12_C06_RESIDUAL_REWARD_MAP,
  V12_C06_REWARD_ROW_MAP,
  V12_C06_SIDE_QUEST_MAP,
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
import { addItemToInventory, getItemCount } from './inventorySystem';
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