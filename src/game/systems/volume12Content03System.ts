import {
  checkGlobalSaveWriteAccess,
  checkV12OperationAuthority,
  getDeterministicStateNow,
} from './volume12System';
import { isModEnabled } from './modSystem';
import {
  VOLUME12_C03_ACHIEVEMENT_MAP,
  VOLUME12_C03_ANLAN_MAP,
  VOLUME12_C03_CALM_BREATH_CONFIG,
  VOLUME12_C03_HIDDEN_EVENT_MAP,
  VOLUME12_C03_MAIN_QUEST_MAP,
  VOLUME12_C03_NODE_MAP,
  VOLUME12_C03_PREP_FLAGS,
  VOLUME12_C03_PUZZLE_MAP,
  VOLUME12_C03_RELIC_MAP,
  VOLUME12_C03_REPEAT_NODE_MAP,
  VOLUME12_C03_REVIVAL_CLASS_MAP,
  VOLUME12_C03_REVIVAL_PREP_TIERS,
  VOLUME12_C03_REVIVAL_SEMANTICS,
  VOLUME12_C03_REWARD_LEDGER,
  VOLUME12_C03_REWARD_LEDGER_MAP,
  VOLUME12_C03_SIDE_QUEST_MAP,
  VOLUME12_C03_TEN_FIEND_MAP,
  VOLUME12_C03_TEN_FIENDS_COMMON_RULES,
  VOLUME12_C03_TITLE_MAP,
  Volume12C03AchievementConfig,
  Volume12C03AnlanMechanismConfig,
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
  GameState,
  Volume12C03ActivationStage,
  Volume12C03PuzzleProgressEntry,
  Volume12C03SideQuestEntry,
} from '../types';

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
]);

export function isV12C03StageActivatedInBuild(stage: Volume12C03ActivationStage): boolean {
  return CURRENT_ACTIVE_STAGES.has(stage);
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
  switch (kind) {
    case 'node':
      stage = getV12C03NodeConfig(id)?.activationStage ?? null;
      break;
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
    case 'repeat_node':
      stage = getV12C03RepeatNodeConfig(id)?.activationStage ?? null;
      break;
    case 'relic':
      stage = getV12C03RelicConfig(id)?.activationStage ?? null;
      break;
    case 'achievement':
      stage = getV12C03AchievementConfig(id)?.activationStage ?? null;
      break;
    case 'title':
      stage = getV12C03TitleConfig(id)?.activationStage ?? null;
      break;
    case 'reward_source':
      stage = getV12C03RewardSourceConfig(id)?.activationStage ?? null;
      break;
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
    activatedInCurrentBuild: isV12C03StageActivatedInBuild(stage),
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
  if (!isV12C03StageActivatedInBuild(cfg.activationStage)) {
    return {
      ok: false,
      activationStage: cfg.activationStage,
      reason: `节点【${cfg.name}】将在 ${cfg.activationStage} 阶段开放，当前版本未激活。`,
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

export function tryTriggerV12C03RewardSettlement(
  _state: GameState,
  settlementSourceId: string
): { ok: false; reason: string } {
  const cfg = getV12C03RewardSourceConfig(settlementSourceId);
  if (!cfg) {
    return { ok: false, reason: '非法的奖励来源 ID，拒绝结算。' };
  }
  return {
    ok: false,
    reason: `奖励来源【${settlementSourceId}】属于 ${cfg.activationStage}，IMPL-0 阶段严禁提前触发发奖。`,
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
// E5. Time & Cooldown Base (Authoritative Clock + IMPL-0 No-Replace Guard)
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
  const rawReady = state.volume12?.c03RepeatCooldowns?.[nodeId];
  const readyAtMs =
    typeof rawReady === 'number' && Number.isFinite(rawReady) && rawReady > 0
      ? Math.floor(rawReady)
      : null;
  const remainingSec =
    readyAtMs !== null && Number.isFinite(effectiveNow) && readyAtMs > effectiveNow
      ? Math.ceil((readyAtMs - effectiveNow) / 1000)
      : 0;
  const activatedInCurrentBuild = isV12C03StageActivatedInBuild(cfg.activationStage);
  return {
    registered: true,
    activationStage: cfg.activationStage,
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
    reason = '静心调息将在 IMPL-C 阶段统一替换启用，IMPL-0 保持现有净蚀行为不变。';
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
    // Strictly false in IMPL-0 until IMPL-C switches activationStage
    eligibleToExecute: false,
    reason,
  };
}
