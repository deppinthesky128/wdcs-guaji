import {
  checkGlobalSaveWriteAccess,
  checkV12OperationAuthority,
  ensureVolume12State,
  getDeterministicStateNow,
} from './volume12System';
import { addItemToInventory } from './inventorySystem';
import { isModEnabled, VOLUME12_C03_RUNTIME_SIDE_QUESTS } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import {
  VOLUME12_C03_ACHIEVEMENT_MAP,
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
  PuzzleDefinition,
  QuestDefinition,
  Volume12C03ActivationStage,
  Volume12C03PuzzleProgressEntry,
  Volume12C03SettledSourceRecord,
  Volume12C03SideQuestEntry,
} from '../types';

export {
  VOLUME12_C03_CHAPTER_META,
  VOLUME12_C03_MAIN_QUEST_MAP,
  VOLUME12_C03_NODE_MAP,
  VOLUME12_C03_PUZZLE_MAP,
  VOLUME12_C03_SIDE_QUEST_MAP,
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
]);

/**
 * Three continuous L2 resource repeat nodes explicitly kept dormant until IMPL-C
 * completes continuous L2 settlement & economy loop (Section VIII / A22).
 */
export const VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS: ReadonlySet<string> = new Set([
  'node_v12_m14_isolation_sampling_station',
  'node_v12_m15_ten_fiends_dao_residue',
  'node_v12_m16_jidao_severing_primordial_source',
]);

export function isV12C03StageActivatedInBuild(stage: Volume12C03ActivationStage): boolean {
  return CURRENT_ACTIVE_STAGES.has(stage);
}

export function isV12C03NodeActivatedInImplA(nodeId: string): boolean {
  const cfg = getV12C03NodeConfig(nodeId);
  if (!cfg) return false;
  if (VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(nodeId)) {
    return false;
  }
  return true;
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
  let forceActivatedInImplA: boolean | null = null;
  switch (kind) {
    case 'node': {
      const n = getV12C03NodeConfig(id);
      stage = n?.activationStage ?? null;
      if (n) {
        forceActivatedInImplA = isV12C03NodeActivatedInImplA(id);
      }
      break;
    }
    case 'main_quest':
      stage = getV12C03MainQuestConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = true;
      break;
    case 'side_quest':
      stage = getV12C03SideQuestConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = true;
      break;
    case 'puzzle':
      stage = getV12C03PuzzleConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = true;
      break;
    case 'hidden_event':
      stage = getV12C03HiddenEventConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = true;
      break;
    case 'repeat_node': {
      const r = getV12C03RepeatNodeConfig(id);
      stage = r?.activationStage ?? null;
      if (r) {
        forceActivatedInImplA = !VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(id);
      }
      break;
    }
    case 'relic':
      stage = getV12C03RelicConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = false;
      break;
    case 'achievement':
      stage = getV12C03AchievementConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = false;
      break;
    case 'title':
      stage = getV12C03TitleConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = false;
      break;
    case 'reward_source': {
      const row = getV12C03RewardSourceConfig(id);
      stage = row?.activationStage ?? null;
      if (row) {
        forceActivatedInImplA =
          !VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(id) &&
          row.category !== 'collection_achievement' &&
          row.category !== 'title';
      }
      break;
    }
    case 'revival':
      stage = getV12C03RevivalConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = false;
      break;
    case 'ten_fiend':
      stage = getV12C03TenFiendConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = false;
      break;
    case 'anlan':
      stage = getV12C03AnlanConfig(id)?.activationStage ?? null;
      if (stage) forceActivatedInImplA = false;
      break;
    case 'calm_breath':
      stage =
        id === VOLUME12_C03_CALM_BREATH_CONFIG.actionId
          ? VOLUME12_C03_CALM_BREATH_CONFIG.activationStage
          : null;
      if (stage) forceActivatedInImplA = false;
      break;
  }
  if (!stage) {
    return { registered: false, activationStage: null, activatedInCurrentBuild: false };
  }
  return {
    registered: true,
    activationStage: stage,
    activatedInCurrentBuild:
      forceActivatedInImplA !== null ? forceActivatedInImplA : isV12C03StageActivatedInBuild(stage),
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
  if (
    VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(settlementSourceId) ||
    cfg.category === 'collection_achievement' ||
    cfg.category === 'title'
  ) {
    return {
      ok: false,
      reason: `奖励来源【${settlementSourceId}】属于 IMPL-C 延迟激活内容，IMPL-A 严禁提前结算。`,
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
      reason: `奖励来源【${settlementSourceId}】已完成普通奖励单次结算，禁止重复领取。`,
    };
  }

  const pendingL2Qty = cfg.l2Qty;
  const pendingRelicId = cfg.relicId ?? null;
  const normalItems = cfg.items.filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample');

  if (!options?.commit) {
    return {
      ok: true,
      reason: '奖励来源已获 IMPL-A 结算授权（试算校验，未写盘）。',
      copper: cfg.copper,
      grantedItems: normalItems.map((it) => ({ itemId: it.itemId, qty: it.qty })),
      pendingL2Qty,
      pendingRelicId,
    };
  }

  const v12 = ensureVolume12State(state);
  if (!v12.c03SettledSources) v12.c03SettledSources = {};
  if (options.payRewards !== false) {
    if (cfg.copper > 0) {
      state.copper += cfg.copper;
    }
    for (const it of normalItems) {
      addItemToInventory(state, it.itemId, it.qty);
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
    l2Settled: pendingL2Qty === 0,
    pendingL2Qty,
    relicSettled: !pendingRelicId,
    pendingRelicId,
  };
  v12.c03SettledSources[settlementSourceId] = rec;

  return {
    ok: true,
    reason:
      pendingL2Qty > 0 || pendingRelicId
        ? `已完成普通奖励结算（${pendingL2Qty > 0 ? `L2 样本×${pendingL2Qty} 待 IMPL-C 补发` : '对应遗物收藏权益待 IMPL-C 补发'}）。`
        : '已完成单次正式奖励结算。',
    copper: cfg.copper,
    grantedItems: normalItems.map((it) => ({ itemId: it.itemId, qty: it.qty })),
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

  let reason = '静心调息尚未到启用阶段（IMPL-C 统一替换旧净蚀入口）。';
  if (!activatedInCurrentBuild) {
    reason = '静心调息将在 IMPL-C 阶段统一替换启用，当前阶段保持现有净蚀行为不变。';
  } else {
    const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '静心调息');
    if (!writeGate.allowed) {
      reason = writeGate.reason ?? '当前存档处于只读状态。';
    } else if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
      reason = '第十二卷尚未开启。';
    } else if (state.activity.type === 'combat' || state.volume12.altarFinalBattle?.active) {
      reason = '战斗或终局决战状态禁止使用静心调息。';
    } else if ((state.volume12.v12Corruption ?? 0) <= 0) {
      reason = '当前侵蚀为 0，拒绝执行且不消耗冷却。';
    } else if (cooldownRemainingSec > 0) {
      reason = `静心调息冷却中，剩余 ${cooldownRemainingSec} 秒。`;
    } else {
      reason = '可执行静心调息。';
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
    eligibleToExecute: false,
    reason,
  };
}

// =========================================================================
// IMPL-A Runtime Adapters (Single Source of Truth from VOLUME12_C03_*)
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
  // IMPL-A Section IX.C/D: Never grant mat_v12_primordial_l2_sample prior to IMPL-C
  const nonL2Items = n.rewards.items
    .filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample')
    .map((it) => ({ itemId: it.itemId, count: it.qty }));

  const repeatRewards: ExplorationNodeDefinition['repeatRewards'] =
    rep && !VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(n.nodeId)
      ? {
          copper: rep.repeatReward.copper,
          items: rep.repeatReward.items
            .filter((it) => it.itemId !== 'mat_v12_primordial_l2_sample')
            .map((it) => ({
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
      items: nonL2Items,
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
