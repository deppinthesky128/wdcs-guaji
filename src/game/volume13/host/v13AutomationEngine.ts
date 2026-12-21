/**
 * Stage XIII-IMPL-5 (WP-16 & WP-17):
 * - 5 Auto-Exploration Strategies + 6 Auto-Authority Strategies
 * - Strict Automation Permission Matrix (NEVER auto-enter V13, auto-breakthrough, auto-select ending,
 *   auto-commit FB01, or farm PENDING_CONTENT maps for rewards)
 */

import { Volume13State, V13PermissionLevel } from '../types';
import {
  V13_AUTO_EXPLORE_STRATEGIES,
  V13_AUTOMATION_FORBIDDEN_ACTIONS,
  V13AutomationActionKind,
  evaluateV13AutomationAction,
} from '../domain/automation/automationService';
import { checkV13MapContentGate } from './v13ContentIntegrationContract';
import { buildV13UserFeedback, V13UserFeedback } from './v13ErrorFeedback';

export type V13HostAutoExploreStrategyId =
  | 'BALANCED_FARM'
  | 'DAO_ORIGIN_PRIORITY'
  | 'CAUSAL_NODE_PRIORITY'
  | 'WORLD_MATERIAL_PRIORITY'
  | 'SAFE_LOW_RISK';

export type V13AutoAuthorityStrategyId =
  | 'CONSERVATIVE_RESERVE'
  | 'BURST_WINDOW_SYNC'
  | 'SURVIVAL_FIRST'
  | 'BOSS_MECHANIC_COUNTER'
  | 'DOMAIN_SYNERGY'
  | 'MANUAL_ONLY';

export interface V13AutoExploreStrategySpec {
  readonly id: V13HostAutoExploreStrategyId;
  readonly label: string;
  readonly requiredPermission: V13PermissionLevel;
  readonly description: string;
  readonly fallbackTargetPriority: readonly string[];
}

export interface V13AutoAuthorityStrategySpec {
  readonly id: V13AutoAuthorityStrategyId;
  readonly label: string;
  readonly requiredPermission: V13PermissionLevel;
  readonly minEnergyThresholdPct: number;
  readonly prioritizeCounterWindow: boolean;
  readonly description: string;
}

export const V13_HOST_AUTO_EXPLORE_STRATEGIES: readonly V13AutoExploreStrategySpec[] = Object.freeze([
  {
    id: 'BALANCED_FARM',
    label: '均衡诸世巡游',
    requiredPermission: 'Q2',
    description: '在已开放且安全阈值满足的地图间均衡刷取大道本源与基础材料。',
    fallbackTargetPriority: ['dao_origin', 'void_essence', 'karma_shard'],
  },
  {
    id: 'DAO_ORIGIN_PRIORITY',
    label: '大道本源优先',
    requiredPermission: 'Q2',
    description: '优先调度高大道本源产出节点，加速境界与大道构筑养成。',
    fallbackTargetPriority: ['dao_origin', 'primal_source'],
  },
  {
    id: 'CAUSAL_NODE_PRIORITY',
    label: '因果节点优先',
    requiredPermission: 'Q3',
    description: '优先覆盖已解锁的因果支线稳定节点，严禁自动触发不可逆大因果抉择。',
    fallbackTargetPriority: ['karma_shard', 'time_crystal'],
  },
  {
    id: 'WORLD_MATERIAL_PRIORITY',
    label: '重构材料优先',
    requiredPermission: 'Q6',
    description: '优先收集界心与太初本源，用于独立世界重构与演化等级提升。',
    fallbackTargetPriority: ['primal_source', 'world_heart', 'dao_origin'],
  },
  {
    id: 'SAFE_LOW_RISK',
    label: '稳健低险挂机',
    requiredPermission: 'Q1',
    description: '仅选择低风险已通关常规地图，零死亡风险、绝不挑战首领与试炼。',
    fallbackTargetPriority: ['dao_origin'],
  },
]);

export const V13_HOST_AUTO_AUTHORITY_STRATEGIES: readonly V13AutoAuthorityStrategySpec[] = Object.freeze([
  {
    id: 'CONSERVATIVE_RESERVE',
    label: '保守蓄能',
    requiredPermission: 'Q4',
    minEnergyThresholdPct: 75,
    prioritizeCounterWindow: false,
    description: '保持至少 75% 权能能量储备，仅在溢出前释放低耗权能。',
  },
  {
    id: 'BURST_WINDOW_SYNC',
    label: '爆发同步',
    requiredPermission: 'Q5',
    minEnergyThresholdPct: 50,
    prioritizeCounterWindow: false,
    description: '对齐融合技与高伤窗口集中释放高阶权能。',
  },
  {
    id: 'SURVIVAL_FIRST',
    label: '保命优先',
    requiredPermission: 'Q4',
    minEnergyThresholdPct: 30,
    prioritizeCounterWindow: false,
    description: '玩家生命低于 45% 时优先触发护盾/回溯类权能保命。',
  },
  {
    id: 'BOSS_MECHANIC_COUNTER',
    label: '首领破招优先',
    requiredPermission: 'Q6',
    minEnergyThresholdPct: 40,
    prioritizeCounterWindow: true,
    description: '保留能量专用于首领破招窗口，不与 FB01 手动机制冲突。',
  },
  {
    id: 'DOMAIN_SYNERGY',
    label: '超脱道域联动',
    requiredPermission: 'Q8',
    minEnergyThresholdPct: 45,
    prioritizeCounterWindow: true,
    description: '在激活超脱道域期间协同释放权能放大道域收益。',
  },
  {
    id: 'MANUAL_ONLY',
    label: '纯手动掌控',
    requiredPermission: 'Q1',
    minEnergyThresholdPct: 100,
    prioritizeCounterWindow: false,
    description: '完全关闭自动权能释放，全部由玩家在战斗 HUD 手动触发。',
  },
]);

export const V13_HOST_FORBIDDEN_AUTO_ACTIONS = Object.freeze([
  'AUTO_ENTER_VOLUME13',
  'AUTO_REALM_BREAKTHROUGH',
  'AUTO_CLAIM_PROOF',
  'AUTO_SELECT_ENDING',
  'AUTO_COMMIT_FB01_FIRST_CLEAR',
  'AUTO_SPEND_LEGACY_ASCENSION',
  'AUTO_FARM_PENDING_CONTENT',
] as const);

export type V13HostForbiddenAutoAction = (typeof V13_HOST_FORBIDDEN_AUTO_ACTIONS)[number];

const TIER_RANK: Readonly<Record<string, number>> = Object.freeze({
  Q0: 0, Q1: 1, Q2: 2, Q3: 3, Q4: 4, Q5: 5, Q6: 6,
  Q7: 7, Q8: 8, Q9: 9, Q10: 10, Q11: 11, Q12: 12,
});

export interface V13AutomationConfig {
  readonly enabled: boolean;
  readonly exploreStrategy: V13HostAutoExploreStrategyId;
  readonly authorityStrategy: V13AutoAuthorityStrategyId;
  readonly targetMapId: string | null;
}

export interface V13AutomationTickContext {
  readonly nowMs: number;
  readonly isOnline: boolean;
  readonly playerHpPct: number;
  readonly authorityEnergyPct: number;
  readonly bossCounterWindowActive: boolean;
  readonly domainActive: boolean;
  readonly requestedAction?: V13AutomationActionKind | V13HostForbiddenAutoAction;
}

export interface V13AutomationTickResult {
  readonly ok: boolean;
  readonly executed: boolean;
  readonly blockedByPolicy: boolean;
  readonly blockedReason?: string;
  readonly chosenExploreStrategy: V13HostAutoExploreStrategyId;
  readonly chosenAuthorityStrategy: V13AutoAuthorityStrategyId;
  readonly authorityTriggered: boolean;
  readonly authorityReason: string;
  readonly rewardsMinted: 0;
  readonly feedback: V13UserFeedback;
}

export function evaluateV13AutoAuthorityDecision(
  state: Volume13State,
  strategyId: V13AutoAuthorityStrategyId,
  ctx: Pick<V13AutomationTickContext, 'playerHpPct' | 'authorityEnergyPct' | 'bossCounterWindowActive' | 'domainActive'>
): { allowed: boolean; shouldCast: boolean; reason: string; errorCode?: string } {
  if (!state.unlocked) {
    return { allowed: false, shouldCast: false, reason: '第十三卷未解锁', errorCode: 'ERR_V13_NOT_UNLOCKED' };
  }
  const spec = V13_HOST_AUTO_AUTHORITY_STRATEGIES.find((s) => s.id === strategyId);
  if (!spec) {
    return { allowed: false, shouldCast: false, reason: '未知自动权能策略', errorCode: 'ERR_UNKNOWN_STRATEGY' };
  }
  if ((TIER_RANK[state.authorityTier] ?? 0) < (TIER_RANK[spec.requiredPermission] ?? 0)) {
    return {
      allowed: false,
      shouldCast: false,
      reason: `需要权限 ${spec.requiredPermission}（当前 ${state.authorityTier}）`,
      errorCode: 'ERR_PERMISSION_DENIED',
    };
  }
  if (strategyId === 'MANUAL_ONLY') {
    return { allowed: true, shouldCast: false, reason: '纯手动模式，跳过自动释放' };
  }
  if (ctx.authorityEnergyPct < spec.minEnergyThresholdPct) {
    return { allowed: true, shouldCast: false, reason: `能量 ${ctx.authorityEnergyPct}% 低于策略阈值 ${spec.minEnergyThresholdPct}%` };
  }
  if (strategyId === 'SURVIVAL_FIRST') {
    const cast = ctx.playerHpPct <= 45;
    return { allowed: true, shouldCast: cast, reason: cast ? '低血量触发保命权能' : '血量安全，保留保命能量' };
  }
  if (strategyId === 'BOSS_MECHANIC_COUNTER') {
    const cast = ctx.bossCounterWindowActive;
    return { allowed: true, shouldCast: cast, reason: cast ? '命中首领破招窗口，释放破招权能' : '等待首领破招窗口' };
  }
  if (strategyId === 'DOMAIN_SYNERGY') {
    const cast = ctx.domainActive;
    return { allowed: true, shouldCast: cast, reason: cast ? '超脱道域激活中，联动释放权能' : '道域未开启，保留联动能量' };
  }
  return { allowed: true, shouldCast: true, reason: `策略 ${spec.label} 满足释放条件` };
}

export function runV13AutomationTick(
  state: Volume13State,
  config: V13AutomationConfig,
  ctx: V13AutomationTickContext
): V13AutomationTickResult {
  const base = {
    chosenExploreStrategy: config.exploreStrategy,
    chosenAuthorityStrategy: config.authorityStrategy,
    rewardsMinted: 0 as const,
  };

  if (!state.unlocked) {
    return {
      ...base,
      ok: false,
      executed: false,
      blockedByPolicy: true,
      blockedReason: 'ERR_V13_NOT_UNLOCKED',
      authorityTriggered: false,
      authorityReason: '未入卷',
      feedback: buildV13UserFeedback('ERR_V13_NOT_UNLOCKED'),
    };
  }

  if (
    ctx.requestedAction &&
    (V13_HOST_FORBIDDEN_AUTO_ACTIONS as readonly string[]).includes(ctx.requestedAction)
  ) {
    return {
      ...base,
      ok: false,
      executed: false,
      blockedByPolicy: true,
      blockedReason: `ERR_AUTO_FORBIDDEN_ACTION:${ctx.requestedAction}`,
      authorityTriggered: false,
      authorityReason: '高危禁止动作已拦截',
      feedback: buildV13UserFeedback('ERR_AUTO_FORBIDDEN_ACTION', ctx.requestedAction),
    };
  }

  if (
    ctx.requestedAction &&
    V13_AUTOMATION_FORBIDDEN_ACTIONS.has(ctx.requestedAction as V13AutomationActionKind)
  ) {
    const kDec = evaluateV13AutomationAction({
      actionKind: ctx.requestedAction as V13AutomationActionKind,
      isOnlineOnlyEvent: !ctx.isOnline,
    });
    return {
      ...base,
      ok: false,
      executed: false,
      blockedByPolicy: true,
      blockedReason: kDec.reason,
      authorityTriggered: false,
      authorityReason: '内核自动化策略拦截',
      feedback: buildV13UserFeedback('ERR_AUTO_FORBIDDEN_ACTION', kDec.reason),
    };
  }

  if (!config.enabled) {
    return {
      ...base,
      ok: true,
      executed: false,
      blockedByPolicy: false,
      authorityTriggered: false,
      authorityReason: '自动化开关已关闭',
      feedback: buildV13UserFeedback('OK', '自动化处于关闭状态'),
    };
  }

  const expSpec = V13_HOST_AUTO_EXPLORE_STRATEGIES.find((s) => s.id === config.exploreStrategy);
  if (!expSpec || (TIER_RANK[state.authorityTier] ?? 0) < (TIER_RANK[expSpec.requiredPermission] ?? 0)) {
    return {
      ...base,
      ok: false,
      executed: false,
      blockedByPolicy: true,
      blockedReason: 'ERR_PERMISSION_DENIED',
      authorityTriggered: false,
      authorityReason: '探索策略权限不足',
      feedback: buildV13UserFeedback('ERR_PERMISSION_DENIED', `自动探索策略需 ${expSpec?.requiredPermission ?? 'Q2'}`),
    };
  }

  if (config.targetMapId) {
    const gate = checkV13MapContentGate(config.targetMapId);
    if (!gate.allowed) {
      return {
        ...base,
        ok: false,
        executed: false,
        blockedByPolicy: true,
        blockedReason: 'ERR_CONTENT_PENDING',
        authorityTriggered: false,
        authorityReason: '目标地图处于 PENDING_CONTENT，禁止自动刷取',
        feedback: buildV13UserFeedback('ERR_CONTENT_PENDING', gate.reason),
      };
    }
  }

  const authDec = evaluateV13AutoAuthorityDecision(state, config.authorityStrategy, ctx);
  return {
    ...base,
    ok: authDec.allowed,
    executed: authDec.allowed,
    blockedByPolicy: !authDec.allowed,
    blockedReason: authDec.errorCode,
    authorityTriggered: authDec.shouldCast,
    authorityReason: authDec.reason,
    feedback: authDec.allowed
      ? buildV13UserFeedback('OK', `自动巡游(${expSpec.label}) / 权能(${authDec.reason})`)
      : buildV13UserFeedback(authDec.errorCode ?? 'ERR_PERMISSION_DENIED', authDec.reason),
  };
}

export function getKernelAutoExploreStrategiesCount(): number {
  return V13_AUTO_EXPLORE_STRATEGIES.length;
}
