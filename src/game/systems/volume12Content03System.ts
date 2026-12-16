import {
  checkGlobalSaveWriteAccess,
  checkV12OperationAuthority,
  ensureVolume12State,
  getDeterministicStateNow,
  isV12OfflineSettlementInProgress,
  sanitizeV12CorruptionValue,
} from './volume12System';
import { VOLUME12_MAPS } from '../data/volume12WorldData';
import { addItemToInventory, getItemCount } from './inventorySystem';
import { isModEnabled, VOLUME12_C03_RUNTIME_SIDE_QUESTS } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { TITLE_CATALOG } from '../data/titlesData';
import {
  VOLUME12_C03_ACHIEVEMENT_MAP,
  VOLUME12_C03_ACHIEVEMENTS,
  VOLUME12_C03_ANLAN_MAP,
  VOLUME12_C03_CALM_BREATH_CONFIG,
  VOLUME12_C03_CHAPTER_META,
  VOLUME12_C03_HIDDEN_EVENT_MAP,
  VOLUME12_C03_HIDDEN_EVENTS,
  VOLUME12_C03_MAIN_QUEST_MAP,
  VOLUME12_C03_NODE_MAP,
  VOLUME12_C03_NODES,
  VOLUME12_C03_PREP_FLAGS,
  VOLUME12_C03_PUZZLE_MAP,
  VOLUME12_C03_PUZZLES,
  VOLUME12_C03_RELIC_MAP,
  VOLUME12_C03_RELICS,
  VOLUME12_C03_REPEAT_NODE_MAP,
  VOLUME12_C03_REPEAT_NODES,
  VOLUME12_C03_REVIVAL_CLASS_MAP,
  VOLUME12_C03_REVIVAL_PREP_TIERS,
  VOLUME12_C03_REVIVAL_SEMANTICS,
  VOLUME12_C03_REWARD_LEDGER,
  VOLUME12_C03_REWARD_LEDGER_MAP,
  VOLUME12_C03_SIDE_QUEST_MAP,
  VOLUME12_C03_SIDE_QUESTS,
  VOLUME12_C03_TEN_FIEND_MAP,
  VOLUME12_C03_TEN_FIENDS_COMMON_RULES,
  VOLUME12_C03_TITLE_MAP,
  VOLUME12_C03_TITLES,
  Volume12C03AchievementConfig,
  Volume12C03AnlanMechanismConfig,
  Volume12C03ChapterMeta,
  Volume12C03HiddenEventConfig,
  Volume12C03MainQuestConfig,
  Volume12C03NodeConfig,
  Volume12C03PuzzleConfig,
  Volume12C03RelicConfig,
  Volume12C03RepeatNodeConfig,
  Volume12C03RevivalClassConfig,
  Volume12C03RevivalPrepTierConfig,
  Volume12C03RewardLedgerRow,
  Volume12C03SideQuestConfig,
  Volume12C03TenFiendMechanismConfig,
  Volume12C03TitleConfig,
} from '../data/volume12Content03Data';
import type {
  ExplorationNodeDefinition,
  GameState,
  InventoryItem,
  PuzzleDefinition,
  QuestDefinition,
  Volume12C03ActivationStage,
  Volume12C03PuzzleProgressEntry,
  Volume12C03SettledSourceRecord,
  Volume12C03SideQuestEntry,
} from '../types';

export {
  VOLUME12_C03_ACHIEVEMENTS,
  VOLUME12_C03_CHAPTER_META,
  VOLUME12_C03_MAIN_QUEST_MAP,
  VOLUME12_C03_NODE_MAP,
  VOLUME12_C03_PUZZLE_MAP,
  VOLUME12_C03_RELICS,
  VOLUME12_C03_REPEAT_NODE_MAP,
  VOLUME12_C03_SIDE_QUEST_MAP,
  VOLUME12_C03_TITLES,
};

export type Volume12C03AssetKind =
  | 'node'
  | 'main_quest'
  | 'side_quest'
  | 'puzzle'
  | 'hidden_event'
  | 'repeat_node'
  | 'relic'
  | 'achievement'
  | 'title'
  | 'reward_source'
  | 'revival'
  | 'ten_fiend'
  | 'anlan'
  | 'calm_breath';

const CURRENT_ACTIVE_STAGES: ReadonlySet<Volume12C03ActivationStage> = new Set([
  'LEGACY_ACTIVE',
  'IMPL-0',
  'IMPL-A',
  'IMPL-B',
  'IMPL-C',
]);

/**
 * Three continuous L2 resource repeat nodes (activated in IMPL-C with strict
 * prerequisite, duration, cooldown and anti-exploit guards).
 */
export const VOLUME12_C03_L2_CONTINUOUS_NODE_IDS: ReadonlySet<string> = new Set([
  'node_v12_m14_isolation_sampling_station',
  'node_v12_m15_ten_fiends_dao_residue',
  'node_v12_m16_jidao_severing_primordial_source',
]);

export const VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS = VOLUME12_C03_L2_CONTINUOUS_NODE_IDS;

export function isV12C03StageActivatedInBuild(stage: Volume12C03ActivationStage): boolean {
  return CURRENT_ACTIVE_STAGES.has(stage);
}

export function isV12C03NodeActivatedInCurrentBuild(nodeId: string): boolean {
  const cfg = getV12C03NodeConfig(nodeId);
  if (!cfg) return false;
  if (!isV12C03StageActivatedInBuild('IMPL-C') && VOLUME12_C03_L2_CONTINUOUS_NODE_IDS.has(nodeId)) {
    return false;
  }
  return isV12C03StageActivatedInBuild(cfg.activationStage);
}

export function isV12C03NodeActivatedInImplA(nodeId: string): boolean {
  return isV12C03NodeActivatedInCurrentBuild(nodeId);
}

const CHAPTER_META_BY_MAP_ID: Readonly<Record<string, Volume12C03ChapterMeta>> =
  Object.fromEntries(VOLUME12_C03_CHAPTER_META.map((c) => [c.mapId, c]));

export function getV12C03ChapterMetaByMapId(mapId: string): Volume12C03ChapterMeta | null {
  if (typeof mapId !== 'string' || !mapId) return null;
  return Object.prototype.hasOwnProperty.call(CHAPTER_META_BY_MAP_ID, mapId)
    ? CHAPTER_META_BY_MAP_ID[mapId]
    : null;
}

function hasUnlockedPlotOrPrepFlag(state: GameState, flag: string): boolean {
  if (!flag) return false;
  return (
    Boolean(state.lore?.plotFlags?.includes(flag)) ||
    Boolean(state.volume12?.c03PrepFlags?.includes(flag))
  );
}

// =========================================================================
// E1. Content Config Queries (Canonical ID only, explicit null on missing)
// =========================================================================

export function getV12C03NodeConfig(nodeId: string): Volume12C03NodeConfig | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_NODE_MAP, nodeId)
    ? VOLUME12_C03_NODE_MAP[nodeId]
    : null;
}

export function getV12C03MainQuestConfig(questId: string): Volume12C03MainQuestConfig | null {
  if (typeof questId !== 'string' || !questId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_MAIN_QUEST_MAP, questId)
    ? VOLUME12_C03_MAIN_QUEST_MAP[questId]
    : null;
}

export function getV12C03SideQuestConfig(questId: string): Volume12C03SideQuestConfig | null {
  if (typeof questId !== 'string' || !questId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_SIDE_QUEST_MAP, questId)
    ? VOLUME12_C03_SIDE_QUEST_MAP[questId]
    : null;
}

export function getV12C03PuzzleConfig(puzzleId: string): Volume12C03PuzzleConfig | null {
  if (typeof puzzleId !== 'string' || !puzzleId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_PUZZLE_MAP, puzzleId)
    ? VOLUME12_C03_PUZZLE_MAP[puzzleId]
    : null;
}

export function getV12C03HiddenEventConfig(eventId: string): Volume12C03HiddenEventConfig | null {
  if (typeof eventId !== 'string' || !eventId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_HIDDEN_EVENT_MAP, eventId)
    ? VOLUME12_C03_HIDDEN_EVENT_MAP[eventId]
    : null;
}

export function getV12C03RepeatNodeConfig(nodeId: string): Volume12C03RepeatNodeConfig | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_REPEAT_NODE_MAP, nodeId)
    ? VOLUME12_C03_REPEAT_NODE_MAP[nodeId]
    : null;
}

export function getV12C03RelicConfig(relicId: string): Volume12C03RelicConfig | null {
  if (typeof relicId !== 'string' || !relicId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_RELIC_MAP, relicId)
    ? VOLUME12_C03_RELIC_MAP[relicId]
    : null;
}

export function getV12C03AchievementConfig(achievementId: string): Volume12C03AchievementConfig | null {
  if (typeof achievementId !== 'string' || !achievementId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_ACHIEVEMENT_MAP, achievementId)
    ? VOLUME12_C03_ACHIEVEMENT_MAP[achievementId]
    : null;
}

export function getV12C03TitleConfig(titleId: string): Volume12C03TitleConfig | null {
  if (typeof titleId !== 'string' || !titleId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_TITLE_MAP, titleId)
    ? VOLUME12_C03_TITLE_MAP[titleId]
    : null;
}

export function getV12C03RewardSourceConfig(settlementSourceId: string): Volume12C03RewardLedgerRow | null {
  if (typeof settlementSourceId !== 'string' || !settlementSourceId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_REWARD_LEDGER_MAP, settlementSourceId)
    ? VOLUME12_C03_REWARD_LEDGER_MAP[settlementSourceId]
    : null;
}

const VALID_PREP_FLAGS_SET: ReadonlySet<string> = new Set(Object.values(VOLUME12_C03_PREP_FLAGS));

export function isValidV12C03PrepFlag(flagId: string): boolean {
  return typeof flagId === 'string' && VALID_PREP_FLAGS_SET.has(flagId);
}

export function getV12C03AssetActivationStatus(
  kind: Volume12C03AssetKind,
  id: string
): {
  registered: boolean;
  activationStage: Volume12C03ActivationStage | null;
  activatedInCurrentBuild: boolean;
} {
  let stage: Volume12C03ActivationStage | null = null;
  let explicitActiveOverride: boolean | null = null;
  switch (kind) {
    case 'node': {
      const n = getV12C03NodeConfig(id);
      stage = n?.activationStage ?? null;
      if (n) {
        explicitActiveOverride = isV12C03NodeActivatedInCurrentBuild(id);
      }
      break;
    }
    case 'main_quest':
      stage = getV12C03MainQuestConfig(id)?.activationStage ?? null;
      break;
    case 'side_quest':
      stage = getV12C03SideQuestConfig(id)?.activationStage ?? null;
      break;
    case 'puzzle':
      stage = getV12C03PuzzleConfig(id)?.activationStage ?? null;
      break;
    case 'hidden_event':
      stage = getV12C03HiddenEventConfig(id)?.activationStage ?? null;
      break;
    case 'repeat_node': {
      const r = getV12C03RepeatNodeConfig(id);
      stage = r?.activationStage ?? null;
      if (r && !isV12C03StageActivatedInBuild('IMPL-C') && VOLUME12_C03_L2_CONTINUOUS_NODE_IDS.has(id)) {
        explicitActiveOverride = false;
      }
      break;
    }
    case 'relic':
      stage = getV12C03RelicConfig(id)?.activationStage ?? null;
      break;
    case 'achievement':
      stage = getV12C03AchievementConfig(id)?.activationStage ?? null;
      break;
    case 'title':
      stage = getV12C03TitleConfig(id)?.activationStage ?? null;
      break;
    case 'reward_source': {
      const row = getV12C03RewardSourceConfig(id);
      stage = row?.activationStage ?? null;
      if (row && isV12C03StageActivatedInBuild('IMPL-C')) {
        explicitActiveOverride = true;
      }
      break;
    }
    case 'revival':
      stage = getV12C03RevivalConfig(id)?.activationStage ?? null;
      break;
    case 'ten_fiend':
      stage = getV12C03TenFiendConfig(id)?.activationStage ?? null;
      break;
    case 'anlan':
      stage = getV12C03AnlanConfig(id)?.activationStage ?? null;
      break;
    case 'calm_breath':
      stage =
        id === VOLUME12_C03_CALM_BREATH_CONFIG.actionId
          ? VOLUME12_C03_CALM_BREATH_CONFIG.activationStage
          : null;
      break;
  }
  if (!stage) {
    return { registered: false, activationStage: null, activatedInCurrentBuild: false };
  }
  return {
    registered: true,
    activationStage: stage,
    activatedInCurrentBuild:
      explicitActiveOverride !== null ? explicitActiveOverride : isV12C03StageActivatedInBuild(stage),
  };
}

// =========================================================================
// E2. Content State Queries (Fail-Closed & Reusing Authoritative Checks)
// =========================================================================

export function isV12C03NodeCompleted(state: GameState, nodeId: string): boolean {
  const cfg = getV12C03NodeConfig(nodeId);
  if (!cfg) return false;
  if (cfg.legacy) {
    return Boolean(state.exploration?.completedNodes?.includes(nodeId));
  }
  return (
    Boolean(state.volume12?.c03CompletedNodes?.includes(nodeId)) ||
    Boolean(state.exploration?.completedNodes?.includes(nodeId))
  );
}

export function areV12C03NodePrereqsMet(
  state: GameState,
  nodeId: string,
  now?: number
): { ok: boolean; reason?: string; activationStage?: Volume12C03ActivationStage } {
  const cfg = getV12C03NodeConfig(nodeId);
  if (!cfg) {
    return { ok: false, reason: '未注册的 CONTENT-03 探索节点。' };
  }
  if (!isV12C03NodeActivatedInImplA(nodeId)) {
    return {
      ok: false,
      activationStage: 'IMPL-C',
      reason: `节点【${cfg.name}】包含持续 L2 资源产出，将在 IMPL-C 阶段开放结算，当前暂未激活。`,
    };
  }
  const effectiveNow = now ?? getDeterministicStateNow(state);
  const auth = checkV12OperationAuthority(state, 'exploration_node', cfg.nodeId, effectiveNow);
  if (!auth.ok) {
    return { ok: false, activationStage: cfg.activationStage, reason: auth.reason };
  }
  if (cfg.prerequisites.requiredMapUnlocked && !state.unlockedMaps.includes(cfg.mapId)) {
    return { ok: false, activationStage: cfg.activationStage, reason: '尚未解锁对应高原地图。' };
  }
  for (const depId of cfg.prerequisites.requiredNodes) {
    if (!isV12C03NodeCompleted(state, depId)) {
      return { ok: false, activationStage: cfg.activationStage, reason: `缺少前置节点：${depId}` };
    }
  }
  for (const flag of cfg.prerequisites.requiredFlags) {
    if (!state.lore?.plotFlags?.includes(flag)) {
      return { ok: false, activationStage: cfg.activationStage, reason: `缺少前置旗标：${flag}` };
    }
  }
  return { ok: true, activationStage: cfg.activationStage };
}

export function getV12C03SideQuestStatus(
  state: GameState,
  questId: string
): {
  registered: boolean;
  activationStage: Volume12C03ActivationStage | null;
  activatedInCurrentBuild: boolean;
  status: Volume12C03SideQuestEntry['status'] | 'unstarted';
  claimed: boolean;
  completed: boolean;
} {
  const cfg = getV12C03SideQuestConfig(questId);
  if (!cfg) {
    return {
      registered: false,
      activationStage: null,
      activatedInCurrentBuild: false,
      status: 'unstarted',
      claimed: false,
      completed: false,
    };
  }
  const entry = state.volume12?.c03SideQuests?.[questId];
  const status = entry?.status ?? 'unstarted';
  return {
    registered: true,
    activationStage: cfg.activationStage,
    activatedInCurrentBuild: isV12C03StageActivatedInBuild(cfg.activationStage),
    status,
    claimed: status === 'claimed',
    completed: status === 'completed' || status === 'claimed',
  };
}

export function getV12C03PuzzleProgressState(
  state: GameState,
  puzzleId: string
): {
  registered: boolean;
  activationStage: Volume12C03ActivationStage | null;
  activatedInCurrentBuild: boolean;
  completedStages: readonly number[];
  cleared: boolean;
  clearedAt: number | null;
} {
  const cfg = getV12C03PuzzleConfig(puzzleId);
  if (!cfg) {
    return {
      registered: false,
      activationStage: null,
      activatedInCurrentBuild: false,
      completedStages: [],
      cleared: false,
      clearedAt: null,
    };
  }
  const rec: Volume12C03PuzzleProgressEntry | undefined = state.volume12?.c03PuzzleProgress?.[puzzleId];
  return {
    registered: true,
    activationStage: cfg.activationStage,
    activatedInCurrentBuild: isV12C03StageActivatedInBuild(cfg.activationStage),
    completedStages: rec ? [...rec.completedStages] : [],
    cleared: Boolean(rec?.cleared),
    clearedAt: rec?.clearedAt ?? null,
  };
}

export function getV12C03RewardClaimStatus(
  state: GameState,
  settlementSourceId: string
): {
  registered: boolean;
  activationStage: Volume12C03ActivationStage | null;
  activatedInCurrentBuild: boolean;
  settled: boolean;
  settledAt: number | null;
  copper: number;
} {
  const row = getV12C03RewardSourceConfig(settlementSourceId);
  if (!row) {
    return {
      registered: false,
      activationStage: null,
      activatedInCurrentBuild: false,
      settled: false,
      settledAt: null,
      copper: 0,
    };
  }
  const rec = state.volume12?.c03SettledSources?.[settlementSourceId];
  return {
    registered: true,
    activationStage: row.activationStage,
    activatedInCurrentBuild: isV12C03StageActivatedInBuild(row.activationStage),
    settled: Boolean(rec),
    settledAt: rec?.settledAt ?? null,
    copper: rec?.copper ?? 0,
  };
}

// =========================================================================
// E3. Reward Source Identity & Non-Payout Guard
// =========================================================================

export const VOLUME12_C03_SETTLEMENT_SOURCE_IDS: readonly string[] = Object.freeze(
  VOLUME12_C03_REWARD_LEDGER.map((r) => r.settlementSourceId)
);

export function isRegisteredV12C03SettlementSource(settlementSourceId: string): boolean {
  return getV12C03RewardSourceConfig(settlementSourceId) !== null;
}

export function isV12C03SettlementSourceSettled(
  state: GameState,
  settlementSourceId: string
): boolean {
  return getV12C03RewardClaimStatus(state, settlementSourceId).settled;
}

export function getV12C03MergedPuzzleHostNodeId(puzzleId: string): string | null {
  const puz = getV12C03PuzzleConfig(puzzleId);
  if (!puz || puz.rewardPolicy.mode !== 'merged_into_host_node') return null;
  return puz.rewardPolicy.settlementSourceId;
}

export interface V12C03SettlementOptions {
  commit?: boolean;
  payRewards?: boolean;
  now?: number;
  markL2Settled?: boolean;
  markRelicSettled?: boolean;
}

export function tryTriggerV12C03RewardSettlement(
  state: GameState,
  settlementSourceId: string,
  options?: V12C03SettlementOptions
): {
  ok: boolean;
  reason: string;
  copper?: number;
  grantedItems?: { itemId: string; qty: number }[];
  pendingL2Qty?: number;
  pendingRelicId?: string | null;
  record?: Volume12C03SettledSourceRecord;
} {
  const cfg = getV12C03RewardSourceConfig(settlementSourceId);
  if (!cfg) {
    return { ok: false, reason: '非法的奖励来源 ID，拒绝结算。' };
  }
  if (cfg.legacyExisting) {
    return {
      ok: false,
      reason: `既有历史来源【${settlementSourceId}】保留原系统结算入口，不经 C03 新账本重复发放。`,
    };
  }
  const implCActive = isV12C03StageActivatedInBuild('IMPL-C');
  if (
    !implCActive &&
    (VOLUME12_C03_L2_CONTINUOUS_NODE_IDS.has(settlementSourceId) ||
      cfg.category === 'collection_achievement' ||
      cfg.category === 'title')
  ) {
    return {
      ok: false,
      reason: `奖励来源【${settlementSourceId}】属于 IMPL-C 延迟激活内容，当前阶段严禁提前结算。`,
    };
  }
  const effectiveNow = options?.now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '结算 CONTENT-03 奖励');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason ?? '当前存档处于只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { ok: false, reason: '尚未启用第十二卷或尚未进入诡异高原。' };
  }
  const existing = state.volume12.c03SettledSources?.[settlementSourceId];
  if (existing && (existing.normalSettled ?? true)) {
    return {
      ok: false,
      reason: `奖励来源【${settlementSourceId}】已完成单次结算，禁止重复领取。`,
    };
  }

  const shouldPayRewards = options?.payRewards !== false;
  const grantL2Now = implCActive && shouldPayRewards;
  const itemsToGrant = grantL2Now
    ? cfg.items
    : cfg.items.filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample');
  const l2SettledNow =
    cfg.l2Qty === 0 ? true : grantL2Now ? true : Boolean(options?.markL2Settled);
  const pendingL2Qty = l2SettledNow ? 0 : cfg.l2Qty;
  const relicId = cfg.relicId ?? null;
  const relicSettledNow = !relicId ? true : Boolean(options?.markRelicSettled);
  const pendingRelicId = relicSettledNow ? null : relicId;

  if (!options?.commit) {
    return {
      ok: true,
      reason: '奖励来源已获结算授权（试算校验，未写盘）。',
      copper: cfg.copper,
      grantedItems: itemsToGrant.map((it) => ({ itemId: it.itemId, qty: it.qty })),
      pendingL2Qty,
      pendingRelicId,
    };
  }

  if (shouldPayRewards && itemsToGrant.length > 0) {
    const draftInventory: InventoryItem[] = structuredClone(state.inventory);
    const draftCodexItems = [...state.codex.items];
    const draftState: GameState = {
      ...state,
      inventory: draftInventory,
      codex: { ...state.codex, items: draftCodexItems },
    };
    for (const it of itemsToGrant) {
      if (!addItemToInventory(draftState, it.itemId, it.qty)) {
        return {
          ok: false,
          reason: `背包发放物品【${it.itemId}】失败，已回滚本次结算并保留合法权益。`,
        };
      }
    }
    state.inventory = draftState.inventory;
    state.codex.items = draftState.codex.items;
  }

  const v12 = ensureVolume12State(state);
  if (!v12.c03SettledSources) v12.c03SettledSources = {};
  if (shouldPayRewards) {
    if (cfg.copper > 0) {
      state.copper += cfg.copper;
    }
    for (const flag of cfg.flagRewards) {
      grantPlotFlag(state, flag);
    }
  }

  const rec: Volume12C03SettledSourceRecord = {
    settlementSourceId: cfg.settlementSourceId,
    settledAt: effectiveNow,
    copper: cfg.copper,
    category: cfg.category,
    normalSettled: true,
    l2Settled: l2SettledNow,
    pendingL2Qty,
    relicSettled: relicSettledNow,
    pendingRelicId,
  };
  v12.c03SettledSources[settlementSourceId] = rec;

  return {
    ok: true,
    reason:
      pendingL2Qty > 0 || pendingRelicId
        ? `已完成普通奖励结算（${pendingL2Qty > 0 ? `L2 样本×${pendingL2Qty} 待补发` : '对应遗物收藏权益待补发'}）。`
        : '已完成单次正式奖励结算。',
    copper: cfg.copper,
    grantedItems: itemsToGrant.map((it) => ({ itemId: it.itemId, qty: it.qty })),
    pendingL2Qty,
    pendingRelicId,
    record: rec,
  };
}

// =========================================================================
// E4. Combat Mechanism Configuration Readers (Volume 12 only)
// =========================================================================

export type Volume12C03CombatMechanismReadResult =
  | { kind: 'finite_revival'; config: Volume12C03RevivalClassConfig }
  | { kind: 'ten_fiend'; config: Volume12C03TenFiendMechanismConfig }
  | { kind: 'anlan'; config: Volume12C03AnlanMechanismConfig };

export function getV12C03RevivalConfig(monsterId: string): Volume12C03RevivalClassConfig | null {
  if (typeof monsterId !== 'string' || !monsterId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_REVIVAL_CLASS_MAP, monsterId)
    ? VOLUME12_C03_REVIVAL_CLASS_MAP[monsterId]
    : null;
}

export function getV12C03TenFiendConfig(monsterId: string): Volume12C03TenFiendMechanismConfig | null {
  if (typeof monsterId !== 'string' || !monsterId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_TEN_FIEND_MAP, monsterId)
    ? VOLUME12_C03_TEN_FIEND_MAP[monsterId]
    : null;
}

export function getV12C03AnlanConfig(monsterId: string): Volume12C03AnlanMechanismConfig | null {
  if (typeof monsterId !== 'string' || !monsterId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_ANLAN_MAP, monsterId)
    ? VOLUME12_C03_ANLAN_MAP[monsterId]
    : null;
}

export function getV12C03CombatMechanismConfig(
  monsterId: string
): Volume12C03CombatMechanismReadResult | null {
  const rev = getV12C03RevivalConfig(monsterId);
  if (rev) return { kind: 'finite_revival', config: rev };
  const tf = getV12C03TenFiendConfig(monsterId);
  if (tf) return { kind: 'ten_fiend', config: tf };
  const an = getV12C03AnlanConfig(monsterId);
  if (an) return { kind: 'anlan', config: an };
  return null;
}

/**
 * Computes effective finite-revival parameters using the highest unlocked R0-R4 tier (non-stacking).
 * Never mutates state or affects non-Volume-12 monsters.
 */
export function evaluateV12C03RevivalEffectiveParams(
  state: GameState,
  monsterId: string
): {
  registered: boolean;
  highestUnlockedTier: Volume12C03RevivalPrepTierConfig['tier'];
  effectiveMaxRevivals: number;
  effectiveHealRatio: number;
  recondenseSec: number;
  semantics: typeof VOLUME12_C03_REVIVAL_SEMANTICS;
} | null {
  const cfg = getV12C03RevivalConfig(monsterId);
  if (!cfg) return null;
  let chosen = VOLUME12_C03_REVIVAL_PREP_TIERS[0];
  for (const tierCfg of VOLUME12_C03_REVIVAL_PREP_TIERS) {
    if (!tierCfg.flag || hasUnlockedPlotOrPrepFlag(state, tierCfg.flag)) {
      chosen = tierCfg;
    }
  }
  return {
    registered: true,
    highestUnlockedTier: chosen.tier,
    effectiveMaxRevivals: Math.max(0, cfg.maxRevivals + chosen.revivesDelta),
    effectiveHealRatio: cfg.healRatio * chosen.healMult,
    recondenseSec: cfg.recondenseSec,
    semantics: VOLUME12_C03_REVIVAL_SEMANTICS,
  };
}

/**
 * Evaluates Ten Fiends prep effect & P08 (flag_v12_c03_prep_m16_four_fiends) bonus.
 * Per R1 ruling PEND-13: P08 only multiplies ALREADY acquired XII-16 fiend prep by 0.80
 * and never auto-grants individual fiend prep flags.
 */
export function evaluateV12C03TenFiendEffectiveParams(
  state: GameState,
  monsterId: string
): {
  registered: boolean;
  individualPrepActive: boolean;
  p08EnhancementActive: boolean;
  effectivePrepMultiplier: number;
  effectiveAttackDefinition: string;
  formalMechanismTag: string;
  hudDisplayText: readonly string[];
} | null {
  const cfg = getV12C03TenFiendConfig(monsterId);
  if (!cfg) return null;
  const individualPrepActive = hasUnlockedPlotOrPrepFlag(state, cfg.prepFlag);
  const p08Unlocked = hasUnlockedPlotOrPrepFlag(state, VOLUME12_C03_PREP_FLAGS.m16FourFiends);
  const p08Eligible = cfg.p08AdditionalMultiplier !== null && individualPrepActive && p08Unlocked;
  const effectivePrepMultiplier = !individualPrepActive
    ? 1
    : p08Eligible && cfg.p08CombinedMultiplier !== null
      ? cfg.p08CombinedMultiplier
      : cfg.prepMultiplier;
  return {
    registered: true,
    individualPrepActive,
    p08EnhancementActive: p08Eligible,
    effectivePrepMultiplier,
    effectiveAttackDefinition: VOLUME12_C03_TEN_FIENDS_COMMON_RULES.effectiveAttackDefinition,
    formalMechanismTag: cfg.formalMechanismTag,
    hudDisplayText: cfg.hudDisplayText,
  };
}

export function evaluateV12C03AnlanEffectiveParams(
  state: GameState,
  monsterId: string
): {
  registered: boolean;
  p09PrepActive: boolean;
  effectiveRespawnSec: number;
  xiandiPhase2AtkMult?: number;
  jidaoRegenShieldHpRatio?: number;
  jidaoMarkAtkPctPerLayer?: number;
  jidaoMarkMaxLayersAtkMult?: number;
  formalMechanismTag: string;
  hudDisplayText: readonly string[];
} | null {
  const cfg = getV12C03AnlanConfig(monsterId);
  if (!cfg) return null;
  const p09PrepActive = hasUnlockedPlotOrPrepFlag(state, cfg.prepFlag);
  if (cfg.key === 'anlanXiandi') {
    const prep = cfg.formalPrepEffect as { phase2AtkMultBase: number; phase2AtkMultWithPrep: number };
    return {
      registered: true,
      p09PrepActive,
      effectiveRespawnSec: cfg.effectiveRespawnSec,
      xiandiPhase2AtkMult: p09PrepActive ? prep.phase2AtkMultWithPrep : prep.phase2AtkMultBase,
      formalMechanismTag: cfg.formalMechanismTag,
      hudDisplayText: cfg.hudDisplayText,
    };
  }
  const prep = cfg.formalPrepEffect as {
    regenShieldHpRatioBase: number;
    regenShieldHpRatioWithPrep: number;
    riftSpearMarkAtkPctPerLayerBase: number;
    riftSpearMarkAtkPctPerLayerWithPrep: number;
    riftSpearMarkMaxLayersAtkMultBase: number;
    riftSpearMarkMaxLayersAtkMultWithPrep: number;
  };
  return {
    registered: true,
    p09PrepActive,
    effectiveRespawnSec: cfg.effectiveRespawnSec,
    jidaoRegenShieldHpRatio: p09PrepActive
      ? prep.regenShieldHpRatioWithPrep
      : prep.regenShieldHpRatioBase,
    jidaoMarkAtkPctPerLayer: p09PrepActive
      ? prep.riftSpearMarkAtkPctPerLayerWithPrep
      : prep.riftSpearMarkAtkPctPerLayerBase,
    jidaoMarkMaxLayersAtkMult: p09PrepActive
      ? prep.riftSpearMarkMaxLayersAtkMultWithPrep
      : prep.riftSpearMarkMaxLayersAtkMultBase,
    formalMechanismTag: cfg.formalMechanismTag,
    hudDisplayText: cfg.hudDisplayText,
  };
}

// =========================================================================
// E5. Time & Cooldown Base (Authoritative Clock + IMPL-0/A Guards)
// =========================================================================

export function computeV12C03RepeatCooldownReadyAt(
  completedAtMs: number,
  cooldownSec: number
): number | null {
  if (
    typeof completedAtMs !== 'number' ||
    !Number.isFinite(completedAtMs) ||
    completedAtMs <= 0 ||
    typeof cooldownSec !== 'number' ||
    !Number.isFinite(cooldownSec) ||
    cooldownSec < 0
  ) {
    return null;
  }
  return Math.floor(completedAtMs) + Math.floor(cooldownSec * 1000);
}

export function getV12C03RepeatNodeCooldownState(
  state: GameState,
  nodeId: string,
  now?: number
): {
  registered: boolean;
  activationStage: Volume12C03ActivationStage | null;
  activatedInCurrentBuild: boolean;
  cooldownSec: number;
  readyAtMs: number | null;
  remainingSec: number;
  cooldownReady: boolean;
  executableNow: boolean;
} {
  const cfg = getV12C03RepeatNodeConfig(nodeId);
  if (!cfg) {
    return {
      registered: false,
      activationStage: null,
      activatedInCurrentBuild: false,
      cooldownSec: 0,
      readyAtMs: null,
      remainingSec: 0,
      cooldownReady: false,
      executableNow: false,
    };
  }
  const effectiveNow = now ?? getDeterministicStateNow(state);
  const rawReady =
    state.volume12?.c03RepeatCooldowns?.[nodeId] ??
    state.exploration?.repeatableCooldowns?.[nodeId];
  const readyAtMs =
    typeof rawReady === 'number' && Number.isFinite(rawReady) && rawReady > 0
      ? Math.floor(rawReady)
      : null;
  const remainingSec =
    readyAtMs !== null && Number.isFinite(effectiveNow) && readyAtMs > effectiveNow
      ? Math.ceil((readyAtMs - effectiveNow) / 1000)
      : 0;
  const activatedInCurrentBuild = isV12C03NodeActivatedInImplA(nodeId);
  return {
    registered: true,
    activationStage: activatedInCurrentBuild ? cfg.activationStage : 'IMPL-C',
    activatedInCurrentBuild,
    cooldownSec: cfg.cooldownSec,
    readyAtMs,
    remainingSec,
    cooldownReady: remainingSec === 0,
    executableNow: activatedInCurrentBuild && remainingSec === 0,
  };
}

export function getV12C03CalmBreathStatus(
  state: GameState,
  now?: number
): {
  actionId: string;
  stateField: string;
  activationStage: Volume12C03ActivationStage;
  activatedInCurrentBuild: boolean;
  readyAtMs: number | null;
  cooldownRemainingSec: number;
  corruptionDrop: number;
  eligibleToExecute: boolean;
  reason: string;
} {
  const effectiveNow = now ?? getDeterministicStateNow(state);
  const readyAtRaw = state.volume12?.calmBreathReadyAtMs ?? null;
  const readyAtMs =
    typeof readyAtRaw === 'number' && Number.isFinite(readyAtRaw) && readyAtRaw > 0
      ? Math.floor(readyAtRaw)
      : null;
  const cooldownRemainingSec =
    readyAtMs !== null && Number.isFinite(effectiveNow) && readyAtMs > effectiveNow
      ? Math.ceil((readyAtMs - effectiveNow) / 1000)
      : 0;

  const activatedInCurrentBuild = isV12C03StageActivatedInBuild(
    VOLUME12_C03_CALM_BREATH_CONFIG.activationStage
  );

  let eligibleToExecute = false;
  let reason = '静心调息尚未到启用阶段。';
  if (!activatedInCurrentBuild) {
    reason = '静心调息将在 IMPL-C 阶段统一替换启用，当前阶段保持现有净蚀行为不变。';
  } else if (isV12OfflineSettlementInProgress(state)) {
    reason = '离线结算或后台模拟状态禁止使用静心调息。';
  } else {
    const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '静心调息');
    if (!writeGate.allowed) {
      reason = writeGate.reason ?? '当前存档处于只读状态。';
    } else if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
      reason = '第十二卷尚未开启。';
    } else if (
      !VOLUME12_MAPS[state.currentMapId] ||
      !state.unlockedMaps.includes(state.currentMapId) ||
      !checkV12OperationAuthority(state, 'map_travel', state.currentMapId, effectiveNow).ok
    ) {
      reason = '须处于合法已解锁的第十二卷地图内方可使用静心调息。';
    } else if (state.activity.type === 'combat' || state.volume12.altarFinalBattle?.active) {
      reason = '战斗或终局决战状态禁止使用静心调息。';
    } else if (sanitizeV12CorruptionValue(state.volume12.v12Corruption) <= 0) {
      reason = '当前侵蚀为 0，拒绝执行且不消耗冷却。';
    } else if (cooldownRemainingSec > 0) {
      reason = `静心调息冷却中，剩余 ${cooldownRemainingSec} 秒。`;
    } else {
      eligibleToExecute = true;
      reason = '可执行静心调息（降低 15 点侵蚀，冷却 600 秒）。';
    }
  }

  return {
    actionId: VOLUME12_C03_CALM_BREATH_CONFIG.actionId,
    stateField: VOLUME12_C03_CALM_BREATH_CONFIG.stateField,
    activationStage: VOLUME12_C03_CALM_BREATH_CONFIG.activationStage,
    activatedInCurrentBuild,
    readyAtMs,
    cooldownRemainingSec,
    corruptionDrop: VOLUME12_C03_CALM_BREATH_CONFIG.corruptionDrop,
    eligibleToExecute,
    reason,
  };
}

// =========================================================================
// IMPL-A / IMPL-C Runtime Adapters (Single Source of Truth from VOLUME12_C03_*)
// =========================================================================

const HIDDEN_EVENT_BY_NODE_ID: Readonly<Record<string, Volume12C03HiddenEventConfig>> =
  Object.fromEntries(VOLUME12_C03_HIDDEN_EVENTS.map((he) => [he.nodeId, he]));

export function getV12C03HiddenEventByNodeId(nodeId: string): Volume12C03HiddenEventConfig | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return Object.prototype.hasOwnProperty.call(HIDDEN_EVENT_BY_NODE_ID, nodeId)
    ? HIDDEN_EVENT_BY_NODE_ID[nodeId]
    : null;
}

function buildRuntimeNodeDef(n: Volume12C03NodeConfig): ExplorationNodeDefinition {
  const he = n.type === 'hidden' ? getV12C03HiddenEventByNodeId(n.nodeId) : null;
  const rep = n.type === 'repeat' ? getV12C03RepeatNodeConfig(n.nodeId) : null;
  const prepFlag = n.mechanismPrep?.flag ?? he?.mechanismPrep?.flag ?? null;
  const allFlags = Array.from(
    new Set([
      ...n.completionFlags,
      ...(he ? [he.categoryEffectFlag, he.completionFlag] : []),
      ...(rep ? rep.firstReward.flags : []),
      ...(prepFlag ? [prepFlag] : []),
    ])
  );
  const implCActive = isV12C03StageActivatedInBuild('IMPL-C');
  const rewardItems = (implCActive
    ? n.rewards.items
    : n.rewards.items.filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample')
  ).map((it) => ({ itemId: it.itemId, count: it.qty }));

  const repeatRewards: ExplorationNodeDefinition['repeatRewards'] =
    rep && (implCActive || !VOLUME12_C03_L2_CONTINUOUS_NODE_IDS.has(n.nodeId))
      ? {
          copper: rep.repeatReward.copper,
          items: (implCActive
            ? rep.repeatReward.items
            : rep.repeatReward.items.filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample')
          ).map((it) => ({
            itemId: it.itemId,
            count:
              typeof it.qty === 'number'
                ? it.qty
                : ([it.qty[0], it.qty[1]] as [number, number]),
          })),
        }
      : undefined;

  return {
    id: n.nodeId,
    mapId: n.mapId,
    title: n.name,
    category: n.type === 'repeat' ? 'repeatable' : n.type,
    actionType: 'timed_observation',
    requireOnMap: true,
    requireMapABComplete: false,
    summary:
      n.type === 'hidden' && he
        ? `隐藏事件（${he.category}）· ${n.key}`
        : n.designName && n.designName !== n.name
          ? `${n.key} · ${n.designName}`
          : n.key,
    narrative: he?.responseText || n.narrative,
    requiredAuthority: n.prerequisites.minAuthority,
    requiredNodes: [...n.prerequisites.requiredNodes],
    requiredFlags: [...n.prerequisites.requiredFlags],
    puzzleId: n.linkedPuzzleId ?? undefined,
    observationDurationSec: n.durationSec,
    repeatable: n.repeatable,
    cooldownSec: n.cooldownSec ?? undefined,
    repeatRewards,
    rewards: {
      copper: n.rewards.copper,
      items: rewardItems,
      plotFlags: allFlags,
    },
    skipV12StatSnapshotBonus: true,
    modId: 'perfect_zhetian',
  };
}

export const VOLUME12_C03_RUNTIME_NEW_NODES: readonly ExplorationNodeDefinition[] = Object.freeze(
  VOLUME12_C03_NODES.filter((n) => !n.legacy).map(buildRuntimeNodeDef)
);

export const VOLUME12_C03_RUNTIME_NEW_NODE_MAP: Readonly<Record<string, ExplorationNodeDefinition>> =
  Object.fromEntries(VOLUME12_C03_RUNTIME_NEW_NODES.map((n) => [n.id, n]));

export function getV12C03RuntimeNodeDef(nodeId: string): ExplorationNodeDefinition | null {
  if (typeof nodeId !== 'string' || !nodeId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_RUNTIME_NEW_NODE_MAP, nodeId)
    ? VOLUME12_C03_RUNTIME_NEW_NODE_MAP[nodeId]
    : null;
}

export function getV12C03MapRuntimeNewNodeDefs(mapId: string): readonly ExplorationNodeDefinition[] {
  return VOLUME12_C03_RUNTIME_NEW_NODES.filter((n) => n.mapId === mapId);
}

function buildRuntimePuzzleDef(p: Volume12C03PuzzleConfig): PuzzleDefinition {
  const hostNode = getV12C03NodeConfig(p.hostNodeId);
  const category = hostNode?.type === 'side' ? 'side' : 'main';
  const clueNotes = p.stages.map(
    (s) => `【${s.evidenceSourceNodeKey}】${s.evidenceNote}`
  );
  const hint1 = `观察各前置探索节点（${p.stages.map((s) => s.evidenceSourceNodeKey).join('、')}）中的实证线索后再作答。`;
  const hint2 = p.stages.map((s, idx) => `阶段${idx + 1}：${s.evidenceNote}`).join('；');
  const hint3 = p.stages
    .map((s, idx) => `阶段${idx + 1}正解提示：选 ${s.answerOptionId}`)
    .join(' · ');

  const standaloneRewards =
    p.rewardPolicy.mode === 'standalone'
      ? {
          copper: p.rewardPolicy.copper,
          items: p.rewardPolicy.items
            .filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample')
            .map((it) => ({ itemId: it.itemId, count: it.qty })),
          plotFlags: [p.completionFlag],
        }
      : {
          copper: 0,
          items: [],
          plotFlags: [
            p.completionFlag,
            ...(p.optionalPrepMitigation?.flag ? [p.optionalPrepMitigation.flag] : []),
          ],
        };

  return {
    id: p.puzzleId,
    title: `${p.key} · ${p.name}`,
    mapId: p.mapId,
    nodeId: p.hostNodeId,
    type: 'array',
    category,
    description: `${p.summary}（${p.decoupledPrepPolicy}）`,
    clueNotes,
    hints: [hint1, hint2, hint3],
    stages: p.stages.map((s) => ({
      id: s.stageId,
      title: s.title,
      prompt: s.prompt,
      mode: 'select' as const,
      options: s.options.map((opt) => ({
        id: opt.optionId,
        label: `${opt.optionId}. ${opt.label}`,
      })),
      solution: [s.answerOptionId],
      stageFlag: s.stageFlag,
      wrongFeedback: s.wrongFeedback,
      successFeedback: s.successFeedback,
      evidenceNote: `线索来源：${s.evidenceSourceNodeKey} · ${s.evidenceNote}`,
    })),
    rewards: standaloneRewards,
    modId: 'perfect_zhetian',
  };
}

export const VOLUME12_C03_RUNTIME_PUZZLES: readonly PuzzleDefinition[] = Object.freeze(
  VOLUME12_C03_PUZZLES.map(buildRuntimePuzzleDef)
);

export const VOLUME12_C03_RUNTIME_PUZZLE_MAP: Readonly<Record<string, PuzzleDefinition>> =
  Object.fromEntries(VOLUME12_C03_RUNTIME_PUZZLES.map((p) => [p.id, p]));

export function getV12C03RuntimePuzzleDef(puzzleId: string): PuzzleDefinition | null {
  if (typeof puzzleId !== 'string' || !puzzleId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_RUNTIME_PUZZLE_MAP, puzzleId)
    ? VOLUME12_C03_RUNTIME_PUZZLE_MAP[puzzleId]
    : null;
}

export function getV12C03MapRuntimePuzzleDefs(mapId: string): readonly PuzzleDefinition[] {
  return VOLUME12_C03_RUNTIME_PUZZLES.filter((p) => p.mapId === mapId);
}

export { VOLUME12_C03_RUNTIME_SIDE_QUESTS };

export const VOLUME12_C03_RUNTIME_SIDE_QUEST_MAP: Readonly<Record<string, QuestDefinition>> =
  Object.fromEntries(VOLUME12_C03_RUNTIME_SIDE_QUESTS.map((q) => [q.id, q]));

export function getV12C03RuntimeSideQuestDef(questId: string): QuestDefinition | null {
  if (typeof questId !== 'string' || !questId) return null;
  return Object.prototype.hasOwnProperty.call(VOLUME12_C03_RUNTIME_SIDE_QUEST_MAP, questId)
    ? VOLUME12_C03_RUNTIME_SIDE_QUEST_MAP[questId]
    : null;
}

export interface V12C03MainQuestObjectiveProgress {
  kind: 'original' | 'appended';
  type: 'explore' | 'kill' | 'boss' | 'puzzle';
  targetId: string;
  targetName: string;
  required: number;
  current: number;
  done: boolean;
  blockedStage?: 'IMPL-B';
  note?: string;
}

export interface V12C03MainQuestProgressSnapshot {
  questId: string;
  chapterTitle: string;
  questStatus: 'unaccepted' | 'active' | 'completed' | 'claimed';
  legacyCompletedCount: number;
  legacyTotalCount: number;
  appendedCompletedCount: number;
  appendedTotalCount: number;
  totalCompletedCount: number;
  totalObjectiveCount: number;
  objectives: V12C03MainQuestObjectiveProgress[];
}

export function getV12C03MainQuestProgressSnapshot(
  state: GameState,
  questId: string
): V12C03MainQuestProgressSnapshot | null {
  const cfg = getV12C03MainQuestConfig(questId);
  if (!cfg) return null;
  const qEntry = state.quests?.[questId];
  const questStatus: V12C03MainQuestProgressSnapshot['questStatus'] =
    qEntry?.status === 'claimed'
      ? 'claimed'
      : qEntry?.status === 'completed'
        ? 'completed'
        : qEntry?.status === 'active'
          ? 'active'
          : 'unaccepted';

  const completedNodes = new Set<string>([
    ...(state.exploration?.completedNodes ?? []),
    ...(state.volume12?.c03CompletedNodes ?? []),
  ]);
  const puzzles = state.exploration?.puzzles ?? {};
  const defeatedBosses = new Set(state.defeatedBosses ?? []);

  const evalObj = (
    kind: 'original' | 'appended',
    obj: Volume12C03MainQuestConfig['originalObjectives'][number],
    idx: number
  ): V12C03MainQuestObjectiveProgress => {
    const isAncestorShadow =
      (obj.type === 'kill' || obj.type === 'boss') &&
      obj.targetId === 'v12_boss_ancestor_remnant_shadow';
    const ancestorShadowBlocked = isAncestorShadow && !isV12C03StageActivatedInBuild('IMPL-B');
    let cur = 0;
    if (kind === 'original' && questStatus === 'claimed') {
      cur = obj.required;
    } else if (kind === 'original' && qEntry && typeof qEntry.progress[idx] === 'number') {
      cur = Math.min(obj.required, Math.max(0, qEntry.progress[idx]));
    } else if (!ancestorShadowBlocked) {
      if (obj.type === 'explore') {
        cur = completedNodes.has(obj.targetId) ? obj.required : 0;
      } else if (obj.type === 'puzzle') {
        cur = puzzles[obj.targetId]?.solved ? obj.required : 0;
      } else if (obj.type === 'boss') {
        cur = defeatedBosses.has(obj.targetId) ? 1 : 0;
      } else if (obj.type === 'kill') {
        const kills = Math.max(
          state.codex?.monsters?.[obj.targetId] ?? 0,
          defeatedBosses.has(obj.targetId) ? 1 : 0
        );
        cur = Math.min(obj.required, Math.max(0, kills));
      }
    }
    return {
      kind,
      type: obj.type,
      targetId: obj.targetId,
      targetName: obj.targetName,
      required: obj.required,
      current: cur,
      done: cur >= obj.required,
      ...(ancestorShadowBlocked
        ? {
            blockedStage: 'IMPL-B' as const,
            note: '需 IMPL-B 启用始祖残力道影（v12_boss_ancestor_remnant_shadow）与第 4 类有限复生机制；不阻塞旧主线与 XII-17',
          }
        : {}),
    };
  };

  const orig = cfg.originalObjectives.map((o, i) => evalObj('original', o, i));
  const appended = cfg.appendedObjectives.map((o, i) => evalObj('appended', o, i));
  const objectives = [...orig, ...appended];
  const legacyCompletedCount = orig.filter((o) => o.done).length;
  const appendedCompletedCount = appended.filter((o) => o.done).length;

  return {
    questId: cfg.questId,
    chapterTitle: cfg.chapterTitle,
    questStatus,
    legacyCompletedCount,
    legacyTotalCount: orig.length,
    appendedCompletedCount,
    appendedTotalCount: appended.length,
    totalCompletedCount: legacyCompletedCount + appendedCompletedCount,
    totalObjectiveCount: objectives.length,
    objectives,
  };
}

// =========================================================================
// IMPL-C Authoritative Delayed Entitlements, Relics, Achievements, Titles & Calm Breath
// =========================================================================

export function isV12C03SourceLegallyCompleted(
  state: GameState,
  settlementSourceId: string
): boolean {
  const cfg = getV12C03RewardSourceConfig(settlementSourceId);
  if (!cfg || cfg.legacyExisting) return false;

  if (cfg.category === 'side_quest') {
    const sqSpec = getV12C03SideQuestConfig(settlementSourceId);
    if (!sqSpec) return false;
    const claimedInQuests = state.quests?.[settlementSourceId]?.status === 'claimed';
    if (!claimedInQuests) return false;
    const allObjectivesDone = sqSpec.objectives.every((obj) =>
      obj.type === 'explore' ? isV12C03NodeCompleted(state, obj.targetId) : true
    );
    if (!allObjectivesDone) return false;
    const normalSettled = Boolean(state.volume12?.c03SettledSources?.[settlementSourceId]?.normalSettled);
    const hasClaimFlags =
      sqSpec.rewards.flags.length === 0 ||
      sqSpec.rewards.flags.every((fl) => Boolean(state.lore?.plotFlags?.includes(fl)));
    return normalSettled || hasClaimFlags;
  }

  if (cfg.category === 'puzzle') {
    const puzSpec = getV12C03PuzzleConfig(settlementSourceId);
    if (!puzSpec) return false;
    const rec = state.exploration?.puzzles?.[settlementSourceId];
    return Boolean(rec?.solved && rec.currentStage >= puzSpec.stages.length);
  }

  if (cfg.category === 'collection_achievement') {
    return Boolean(state.volume12?.c03CollectionAchievements?.[settlementSourceId]?.rewarded);
  }

  const nodeSpec = getV12C03NodeConfig(settlementSourceId);
  if (!nodeSpec) return false;
  if (!isV12C03NodeCompleted(state, settlementSourceId)) return false;
  const normalSettled = Boolean(state.volume12?.c03SettledSources?.[settlementSourceId]?.normalSettled);
  const hasCompletionFlags =
    nodeSpec.completionFlags.length === 0 ||
    nodeSpec.completionFlags.every((fl) => Boolean(state.lore?.plotFlags?.includes(fl)));
  return normalSettled || hasCompletionFlags;
}

export function syncV12C03CollectionTitles(state: GameState, now?: number): string[] {
  if (!isV12C03StageActivatedInBuild('IMPL-C')) return [];
  const effectiveNow = now ?? getDeterministicStateNow(state);
  if (!state.volume12?.enteredAt || !isModEnabled(state, 'perfect_zhetian')) return [];
  if (!checkGlobalSaveWriteAccess(state, effectiveNow, '同步外围收藏称号权益').allowed) return [];
  const cb = state.combatBuild;
  if (!cb) return [];
  if (!Array.isArray(cb.unlockedTitles)) cb.unlockedTitles = [];

  const unlocked: string[] = [];
  for (const ach of VOLUME12_C03_ACHIEVEMENTS) {
    if (!ach.titleName || !ach.titleId) continue;
    if (!state.volume12.c03CollectionAchievements?.[ach.achievementId]?.rewarded) continue;
    if (!Object.prototype.hasOwnProperty.call(TITLE_CATALOG, ach.titleName)) continue;
    const allRelicsLegal = ach.requiredRelicIds.every((rId) => {
      const def = VOLUME12_C03_RELIC_MAP[rId];
      if (!def) return false;
      const owned = state.volume12?.c03Relics?.[rId];
      return Boolean(owned && owned.relicId === def.relicId && isV12C03SourceLegallyCompleted(state, def.sourceQuestId));
    });
    if (!allRelicsLegal) continue;
    if (!cb.unlockedTitles.includes(ach.titleName)) {
      cb.unlockedTitles = [...cb.unlockedTitles, ach.titleName];
      unlocked.push(ach.titleName);
    }
  }
  return unlocked;
}

export function syncV12C03CollectionAchievements(
  state: GameState,
  now?: number
): {
  unlockedAchievementIds: string[];
  unlockedTitleNames: string[];
  copperGranted: number;
} {
  if (!isV12C03StageActivatedInBuild('IMPL-C')) {
    return { unlockedAchievementIds: [], unlockedTitleNames: [], copperGranted: 0 };
  }
  const effectiveNow = now ?? getDeterministicStateNow(state);
  const v = state.volume12;
  if (
    !v?.enteredAt ||
    !isModEnabled(state, 'perfect_zhetian') ||
    effectiveNow <= 0 ||
    !Number.isFinite(effectiveNow) ||
    !checkGlobalSaveWriteAccess(state, effectiveNow, '同步外围收藏成就').allowed
  ) {
    return { unlockedAchievementIds: [], unlockedTitleNames: [], copperGranted: 0 };
  }

  const v12 = ensureVolume12State(state);
  if (!v12.c03CollectionAchievements) v12.c03CollectionAchievements = {};
  if (!v12.c03SettledSources) v12.c03SettledSources = {};

  const unlockedAchievementIds: string[] = [];
  let copperGranted = 0;

  for (const ach of VOLUME12_C03_ACHIEVEMENTS) {
    if (v12.c03CollectionAchievements[ach.achievementId]?.rewarded) continue;
    const allRelicsLegal = ach.requiredRelicIds.every((rId) => {
      const def = VOLUME12_C03_RELIC_MAP[rId];
      if (!def) return false;
      const owned = v12.c03Relics?.[rId];
      return Boolean(owned && owned.relicId === def.relicId && isV12C03SourceLegallyCompleted(state, def.sourceQuestId));
    });
    if (!allRelicsLegal) continue;

    state.copper += ach.copper;
    copperGranted += ach.copper;
    const achFlag = `flag_v12_c03_${ach.achievementId}_rewarded`;
    grantPlotFlag(state, achFlag);

    v12.c03CollectionAchievements[ach.achievementId] = {
      unlockedAt: Math.floor(effectiveNow),
      rewarded: true,
    };
    v12.c03SettledSources[ach.achievementId] = {
      settlementSourceId: ach.achievementId,
      settledAt: Math.floor(effectiveNow),
      copper: ach.copper,
      category: 'collection_achievement',
      normalSettled: true,
      l2Settled: true,
      pendingL2Qty: 0,
      relicSettled: true,
      pendingRelicId: null,
    };
    unlockedAchievementIds.push(ach.achievementId);
  }

  const unlockedTitleNames = syncV12C03CollectionTitles(state, effectiveNow);
  return { unlockedAchievementIds, unlockedTitleNames, copperGranted };
}

export function grantUniqueV12C03Relic(
  state: GameState,
  sourceQuestId: string,
  now?: number
): { ok: boolean; relicId?: string; reason: string } {
  if (!isV12C03StageActivatedInBuild('IMPL-C')) {
    return { ok: false, reason: '外围遗物收藏将在 IMPL-C 激活，当前暂不发放。' };
  }
  const effectiveNow = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '收集外围遗物');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason ?? '当前存档处于只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { ok: false, reason: '尚未启用第十二卷或尚未进入诡异高原。' };
  }
  const sqSpec = getV12C03SideQuestConfig(sourceQuestId);
  if (!sqSpec) {
    return { ok: false, reason: '非法的 CONTENT-03 支线来源 ID。' };
  }
  const relicDef = getV12C03RelicConfig(sqSpec.rewards.relicId);
  if (!relicDef) {
    return { ok: false, reason: '未找到对应遗物正式配置。' };
  }
  if (!isV12C03SourceLegallyCompleted(state, sourceQuestId)) {
    return { ok: false, reason: '对应支线尚未完成合法领奖，禁止直接发放遗物。' };
  }

  const v12 = ensureVolume12State(state);
  if (!v12.c03Relics) v12.c03Relics = {};
  if (v12.c03Relics[relicDef.relicId]) {
    if (v12.c03SideQuests?.[sourceQuestId]) {
      delete v12.c03SideQuests[sourceQuestId].pendingRelicId;
    }
    if (v12.c03SettledSources?.[sourceQuestId]) {
      v12.c03SettledSources[sourceQuestId].relicSettled = true;
      v12.c03SettledSources[sourceQuestId].pendingRelicId = null;
    }
    syncV12C03CollectionAchievements(state, effectiveNow);
    return { ok: false, relicId: relicDef.relicId, reason: '该遗物已收入外围收藏图鉴，不重复计数。' };
  }

  v12.c03Relics[relicDef.relicId] = {
    relicId: relicDef.relicId,
    name: relicDef.name,
    series: relicDef.series,
    sourceQuestId: relicDef.sourceQuestId,
    acquiredAt: Math.floor(effectiveNow),
  };
  if (v12.c03SideQuests?.[sourceQuestId]) {
    delete v12.c03SideQuests[sourceQuestId].pendingRelicId;
  }
  if (v12.c03SettledSources?.[sourceQuestId]) {
    v12.c03SettledSources[sourceQuestId].relicSettled = true;
    v12.c03SettledSources[sourceQuestId].pendingRelicId = null;
  }
  syncV12C03CollectionAchievements(state, effectiveNow);
  return { ok: true, relicId: relicDef.relicId, reason: `已收录外围遗物【${relicDef.name}】。` };
}

export interface ClaimPendingV12C03Result {
  ok: boolean;
  l2Granted: number;
  settledL2SourceIds: string[];
  relicsGranted: string[];
  achievementsUnlocked: string[];
  achievementCopper: number;
  titlesUnlocked: string[];
  reason: string;
}

export function claimPendingV12C03Rewards(
  state: GameState,
  now?: number,
  targetSourceId?: string
): ClaimPendingV12C03Result {
  if (!isV12C03StageActivatedInBuild('IMPL-C')) {
    return {
      ok: false,
      l2Granted: 0,
      settledL2SourceIds: [],
      relicsGranted: [],
      achievementsUnlocked: [],
      achievementCopper: 0,
      titlesUnlocked: [],
      reason: 'IMPL-C 延迟权益补发尚未启用。',
    };
  }
  const effectiveNow = now ?? getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '补发 CONTENT-03 延迟权益');
  if (!writeGate.allowed) {
    return {
      ok: false,
      l2Granted: 0,
      settledL2SourceIds: [],
      relicsGranted: [],
      achievementsUnlocked: [],
      achievementCopper: 0,
      titlesUnlocked: [],
      reason: writeGate.reason ?? '当前存档处于只读状态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return {
      ok: false,
      l2Granted: 0,
      settledL2SourceIds: [],
      relicsGranted: [],
      achievementsUnlocked: [],
      achievementCopper: 0,
      titlesUnlocked: [],
      reason: '尚未启用第十二卷或尚未进入诡异高原。',
    };
  }

  if (targetSourceId !== undefined) {
    const targetCfg = getV12C03RewardSourceConfig(targetSourceId);
    if (!targetCfg || targetCfg.legacyExisting) {
      return {
        ok: false,
        l2Granted: 0,
        settledL2SourceIds: [],
        relicsGranted: [],
        achievementsUnlocked: [],
        achievementCopper: 0,
        titlesUnlocked: [],
        reason: '非法的延迟权益来源 ID。',
      };
    }
    if (!isV12C03SourceLegallyCompleted(state, targetSourceId)) {
      return {
        ok: false,
        l2Granted: 0,
        settledL2SourceIds: [],
        relicsGranted: [],
        achievementsUnlocked: [],
        achievementCopper: 0,
        titlesUnlocked: [],
        reason: `来源【${targetSourceId}】缺少合法完成凭证，禁止凭待领取字段直接发奖。`,
      };
    }
  }

  const v12 = ensureVolume12State(state);
  if (!v12.c03SettledSources) v12.c03SettledSources = {};
  if (!v12.c03Relics) v12.c03Relics = {};

  const rowsToCheck = targetSourceId
    ? [VOLUME12_C03_REWARD_LEDGER_MAP[targetSourceId]].filter(Boolean)
    : VOLUME12_C03_REWARD_LEDGER;

  const eligibleL2Sources: Volume12C03RewardLedgerRow[] = [];
  let totalL2Qty = 0;

  for (const row of rowsToCheck) {
    if (row.legacyExisting || row.l2Qty <= 0) continue;
    const rec = v12.c03SettledSources[row.settlementSourceId];
    if (rec?.l2Settled) continue;
    if (!isV12C03SourceLegallyCompleted(state, row.settlementSourceId)) continue;
    eligibleL2Sources.push(row);
    totalL2Qty += row.l2Qty;
  }

  if (totalL2Qty > 0) {
    const draftInventory: InventoryItem[] = structuredClone(state.inventory);
    const draftCodexItems = [...state.codex.items];
    const draftState: GameState = {
      ...state,
      inventory: draftInventory,
      codex: { ...state.codex, items: draftCodexItems },
    };
    if (!addItemToInventory(draftState, 'mat_v12_primordial_l2_sample', totalL2Qty)) {
      return {
        ok: false,
        l2Granted: 0,
        settledL2SourceIds: [],
        relicsGranted: [],
        achievementsUnlocked: [],
        achievementCopper: 0,
        titlesUnlocked: [],
        reason: '补发 L2 样本时背包写入失败，已原子回滚并保留全部待领取权益。',
      };
    }
    state.inventory = draftState.inventory;
    state.codex.items = draftState.codex.items;
    v12.primordialResearch.l2HighDensitySamples = getItemCount(state, 'mat_v12_primordial_l2_sample');
  }

  const settledL2SourceIds: string[] = [];
  for (const row of eligibleL2Sources) {
    const existing = v12.c03SettledSources[row.settlementSourceId];
    v12.c03SettledSources[row.settlementSourceId] = {
      settlementSourceId: row.settlementSourceId,
      settledAt: existing?.settledAt ?? Math.floor(effectiveNow),
      copper: existing?.copper ?? row.copper,
      category: row.category,
      normalSettled: existing?.normalSettled ?? true,
      l2Settled: true,
      pendingL2Qty: 0,
      relicSettled: existing?.relicSettled ?? !row.relicId,
      pendingRelicId: existing?.pendingRelicId ?? null,
    };
    settledL2SourceIds.push(row.settlementSourceId);
  }

  const achIdsBefore = new Set(
    Object.entries(v12.c03CollectionAchievements ?? {})
      .filter(([, rec]) => Boolean(rec?.rewarded))
      .map(([id]) => id)
  );
  const titlesBefore = new Set(state.combatBuild?.unlockedTitles ?? []);
  const copperBeforeAch = state.copper;

  const relicsGranted: string[] = [];
  for (const row of rowsToCheck) {
    if (row.category !== 'side_quest' || !row.relicId) continue;
    if (v12.c03Relics[row.relicId]) {
      if (v12.c03SettledSources[row.settlementSourceId]) {
        v12.c03SettledSources[row.settlementSourceId].relicSettled = true;
        v12.c03SettledSources[row.settlementSourceId].pendingRelicId = null;
      }
      if (v12.c03SideQuests?.[row.settlementSourceId]) {
        delete v12.c03SideQuests[row.settlementSourceId].pendingRelicId;
      }
      continue;
    }
    if (!isV12C03SourceLegallyCompleted(state, row.settlementSourceId)) continue;
    const g = grantUniqueV12C03Relic(state, row.settlementSourceId, effectiveNow);
    if (g.ok && g.relicId) relicsGranted.push(g.relicId);
  }

  syncV12C03CollectionAchievements(state, effectiveNow);

  const achievementsUnlocked = Object.entries(v12.c03CollectionAchievements ?? {})
    .filter(([id, rec]) => Boolean(rec?.rewarded) && !achIdsBefore.has(id))
    .map(([id]) => id);
  const titlesUnlocked = (state.combatBuild?.unlockedTitles ?? []).filter(
    (name) => !titlesBefore.has(name)
  );
  const achievementCopper = Math.max(0, state.copper - copperBeforeAch);

  const nothingNew =
    totalL2Qty === 0 &&
    relicsGranted.length === 0 &&
    achievementsUnlocked.length === 0 &&
    titlesUnlocked.length === 0;

  return {
    ok: !nothingNew,
    l2Granted: totalL2Qty,
    settledL2SourceIds,
    relicsGranted,
    achievementsUnlocked,
    achievementCopper,
    titlesUnlocked,
    reason: nothingNew
      ? '当前无可补发的合法待结算权益（已全部幂等同步）。'
      : `已完成权益补发：L2 样本×${totalL2Qty}、遗物 ${relicsGranted.length} 件、成就 ${achievementsUnlocked.length} 项、称号 ${titlesUnlocked.length} 个。`,
  };
}

export function executeV12CalmBreath(
  state: GameState,
  now?: number
): {
  ok: boolean;
  beforeCorruption: number;
  afterCorruption: number;
  dropAmount: number;
  cooldownReadyAtMs: number | null;
  message: string;
} {
  const effectiveNow = now ?? getDeterministicStateNow(state);
  const beforeCorruption = sanitizeV12CorruptionValue(state.volume12?.v12Corruption);
  const status = getV12C03CalmBreathStatus(state, effectiveNow);

  if (!status.eligibleToExecute) {
    return {
      ok: false,
      beforeCorruption,
      afterCorruption: beforeCorruption,
      dropAmount: 0,
      cooldownReadyAtMs: status.readyAtMs,
      message: status.reason,
    };
  }

  if (effectiveNow <= 0 || !Number.isFinite(effectiveNow)) {
    return {
      ok: false,
      beforeCorruption,
      afterCorruption: beforeCorruption,
      dropAmount: 0,
      cooldownReadyAtMs: status.readyAtMs,
      message: '无效时间参数，静心调息拒绝执行。',
    };
  }

  const v12 = ensureVolume12State(state);
  const drop = VOLUME12_C03_CALM_BREATH_CONFIG.corruptionDrop;
  const afterCorruption = Math.max(0, Number((beforeCorruption - drop).toFixed(2)));
  const cooldownReadyAtMs = Math.floor(effectiveNow) + VOLUME12_C03_CALM_BREATH_CONFIG.cooldownMs;

  v12.v12Corruption = afterCorruption;
  v12.calmBreathReadyAtMs = cooldownReadyAtMs;
  v12.lastActionNote = `静心调息平复心神，第十二卷侵蚀由 ${beforeCorruption.toFixed(1)} 降至 ${afterCorruption.toFixed(1)}（冷却 600 秒）。`;

  return {
    ok: true,
    beforeCorruption,
    afterCorruption,
    dropAmount: Number((beforeCorruption - afterCorruption).toFixed(2)),
    cooldownReadyAtMs,
    message: v12.lastActionNote,
  };
}

export interface V12C03PendingEntitlementsOverview {
  pendingL2Sources: Array<{ sourceId: string; name: string; qty: number }>;
  totalPendingL2Qty: number;
  pendingRelicSources: Array<{ questId: string; title: string; relicId: string; relicName: string }>;
  hasPendingClaims: boolean;
}

export function getV12C03PendingEntitlementsOverview(
  state: GameState
): V12C03PendingEntitlementsOverview {
  const pendingL2Sources: V12C03PendingEntitlementsOverview['pendingL2Sources'] = [];
  const pendingRelicSources: V12C03PendingEntitlementsOverview['pendingRelicSources'] = [];
  let totalPendingL2Qty = 0;

  for (const row of VOLUME12_C03_REWARD_LEDGER) {
    if (row.legacyExisting) continue;
    const rec = state.volume12?.c03SettledSources?.[row.settlementSourceId];
    if (row.l2Qty > 0 && !rec?.l2Settled && isV12C03SourceLegallyCompleted(state, row.settlementSourceId)) {
      pendingL2Sources.push({
        sourceId: row.settlementSourceId,
        name: row.name,
        qty: row.l2Qty,
      });
      totalPendingL2Qty += row.l2Qty;
    }
    if (
      row.category === 'side_quest' &&
      row.relicId &&
      !state.volume12?.c03Relics?.[row.relicId] &&
      isV12C03SourceLegallyCompleted(state, row.settlementSourceId)
    ) {
      const sq = getV12C03SideQuestConfig(row.settlementSourceId);
      const relic = getV12C03RelicConfig(row.relicId);
      if (sq && relic) {
        pendingRelicSources.push({
          questId: sq.questId,
          title: sq.title,
          relicId: relic.relicId,
          relicName: relic.name,
        });
      }
    }
  }

  return {
    pendingL2Sources,
    totalPendingL2Qty,
    pendingRelicSources,
    hasPendingClaims: totalPendingL2Qty > 0 || pendingRelicSources.length > 0,
  };
}

export interface V12C03CollectionOverview {
  relics: Array<{
    config: Volume12C03RelicConfig;
    collected: boolean;
    acquiredAt: number | null;
    sourceQuestClaimed: boolean;
  }>;
  collectedRelicCount: number;
  totalRelicCount: number;
  achievements: Array<{
    config: Volume12C03AchievementConfig;
    progressCount: number;
    unlocked: boolean;
    rewarded: boolean;
    unlockedAt: number | null;
  }>;
  titles: Array<{
    config: Volume12C03TitleConfig;
    unlocked: boolean;
    equipped: boolean;
  }>;
}

export function getV12C03CollectionOverview(state: GameState): V12C03CollectionOverview {
  const ownedRelics = state.volume12?.c03Relics ?? {};
  const achRecords = state.volume12?.c03CollectionAchievements ?? {};
  const unlockedTitles = new Set(state.combatBuild?.unlockedTitles ?? []);
  const activeTitle = state.combatBuild?.activeTitle ?? null;

  const relics = VOLUME12_C03_RELICS.map((config) => {
    const rec = ownedRelics[config.relicId];
    return {
      config,
      collected: Boolean(rec),
      acquiredAt: rec?.acquiredAt ?? null,
      sourceQuestClaimed: state.quests?.[config.sourceQuestId]?.status === 'claimed',
    };
  });

  const collectedRelicCount = relics.filter((r) => r.collected).length;
  const achievements = VOLUME12_C03_ACHIEVEMENTS.map((config) => {
    const rec = achRecords[config.achievementId];
    const progressCount = config.requiredRelicIds.filter((rId) => Boolean(ownedRelics[rId])).length;
    return {
      config,
      progressCount,
      unlocked: Boolean(rec?.rewarded),
      rewarded: Boolean(rec?.rewarded),
      unlockedAt: rec?.unlockedAt ?? null,
    };
  });

  const titles = VOLUME12_C03_TITLES.map((config) => ({
    config,
    unlocked: unlockedTitles.has(config.name),
    equipped: activeTitle === config.name,
  }));

  return {
    relics,
    collectedRelicCount,
    totalRelicCount: VOLUME12_C03_RELICS.length,
    achievements,
    titles,
  };
}
