/**
 * WP-08: Standalone Transcendence Spirit (超脱势) & Authority Combat Interface Contract for IMPL-3.
 * - Base max: 100, initial: 30, natural regen: 1/sec, retainedOutsideCombat: false.
 * - Isolated per-challenge instance (ZERO cross-challenge inheritance of spirit, cooldowns, or guarantees).
 * - NOT connected to host combat loop and does NOT implement FB01 or modify FB01 P5 energy guarantee.
 */

import type { V13AuthorityLevel } from '../../types';
import { V13_AUTHORITY_MAP } from './authorityRegistry';

export const V13_TRANSCEND_SPIRIT_CONTRACT = Object.freeze({
  name: '超脱势',
  max: 100,
  initial: 30,
  naturalRegenPerSec: 1,
  retainedOutsideCombat: false as const,
  fb01P5EnergyGuaranteePreservedForImpl3: true as const,
  hookedIntoHostCombatLoop: false as const,
});

export type V13AutoAuthorityPolicy = 'COUNTER_FIRST' | 'CONSERVE_SPIRIT' | 'MANUAL_ONLY';

export interface V13RuleWindow {
  readonly windowId: string;
  readonly mechanismType: string;
  readonly priority: number;
  readonly remainingSec: number;
  readonly requiredCounterAuthorityId: string;
}

export interface V13AuthorityChallengeInstance {
  readonly challengeInstanceId: string;
  spirit: number;
  cooldownsSec: Record<string, number>;
  activeRuleWindows: V13RuleWindow[];
  counteredSequence: string[];
  autoPolicy: V13AutoAuthorityPolicy;
}

export function createV13AuthorityChallengeInstance(
  challengeInstanceId: string,
  autoPolicy: V13AutoAuthorityPolicy = 'COUNTER_FIRST'
): V13AuthorityChallengeInstance {
  return {
    challengeInstanceId,
    spirit: V13_TRANSCEND_SPIRIT_CONTRACT.initial,
    cooldownsSec: {},
    activeRuleWindows: [],
    counteredSequence: [],
    autoPolicy,
  };
}

export function tickV13ChallengeSpiritAndCooldowns(
  inst: V13AuthorityChallengeInstance,
  deltaSec: number
): void {
  if (!Number.isFinite(deltaSec) || deltaSec <= 0) return;
  inst.spirit = Math.min(
    V13_TRANSCEND_SPIRIT_CONTRACT.max,
    Number((inst.spirit + deltaSec * V13_TRANSCEND_SPIRIT_CONTRACT.naturalRegenPerSec).toFixed(4))
  );
  for (const key of Object.keys(inst.cooldownsSec)) {
    inst.cooldownsSec[key] = Math.max(0, Number((inst.cooldownsSec[key] - deltaSec).toFixed(4)));
  }
  inst.activeRuleWindows = inst.activeRuleWindows
    .map((w) => ({ ...w, remainingSec: Number((w.remainingSec - deltaSec).toFixed(4)) }))
    .filter((w) => w.remainingSec > 0);
}

export function castV13AuthorityInChallenge(
  inst: V13AuthorityChallengeInstance,
  req: {
    authorityId: string;
    authorityLevel: V13AuthorityLevel;
    extraSpiritRegen?: number;
    cdReductionSec?: number;
  }
): {
  ok: boolean;
  errorCode: string | null;
  counteredWindowId: string | null;
  a5DerivationTriggered: boolean;
} {
  const def = V13_AUTHORITY_MAP[req.authorityId];
  if (!def) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_AUTHORITY', counteredWindowId: null, a5DerivationTriggered: false };
  }
  if (req.authorityLevel < 1) {
    return { ok: false, errorCode: 'ERR_V13_AUTHORITY_LEVEL_ZERO', counteredWindowId: null, a5DerivationTriggered: false };
  }
  const cdLeft = inst.cooldownsSec[req.authorityId] ?? 0;
  if (cdLeft > 0) {
    return { ok: false, errorCode: 'ERR_V13_AUTHORITY_ON_COOLDOWN', counteredWindowId: null, a5DerivationTriggered: false };
  }
  if (inst.spirit < def.spiritCost) {
    return { ok: false, errorCode: 'ERR_V13_INSUFFICIENT_TRANSCEND_SPIRIT', counteredWindowId: null, a5DerivationTriggered: false };
  }

  inst.spirit = Number((inst.spirit - def.spiritCost).toFixed(4));
  const effCd = Math.max(5, def.cdSec - (req.cdReductionSec ?? 0));
  inst.cooldownsSec[req.authorityId] = effCd;

  // Match highest-priority active rule window countered by this authority
  const sorted = [...inst.activeRuleWindows].sort((a, b) => b.priority - a.priority);
  const match = sorted.find((w) => w.requiredCounterAuthorityId === req.authorityId);
  let counteredWindowId: string | null = null;
  if (match) {
    counteredWindowId = match.windowId;
    inst.activeRuleWindows = inst.activeRuleWindows.filter((w) => w.windowId !== match.windowId);
    inst.counteredSequence.push(`${req.authorityId}:${match.windowId}`);
  }

  if (req.extraSpiritRegen && req.extraSpiritRegen > 0) {
    inst.spirit = Math.min(V13_TRANSCEND_SPIRIT_CONTRACT.max, inst.spirit + req.extraSpiritRegen);
  }

  return {
    ok: true,
    errorCode: null,
    counteredWindowId,
    a5DerivationTriggered: req.authorityLevel >= 5,
  };
}

export function selectV13AutoAuthorityCast(
  inst: V13AuthorityChallengeInstance,
  authorityLevels: Readonly<Record<string, V13AuthorityLevel>>
): string | null {
  if (inst.autoPolicy === 'MANUAL_ONLY') return null;
  const sorted = [...inst.activeRuleWindows].sort((a, b) => b.priority - a.priority);
  for (const w of sorted) {
    const def = V13_AUTHORITY_MAP[w.requiredCounterAuthorityId];
    if (!def) continue;
    const lv = authorityLevels[def.authorityId] ?? 0;
    const cd = inst.cooldownsSec[def.authorityId] ?? 0;
    if (lv >= 1 && cd <= 0 && inst.spirit >= def.spiritCost) {
      return def.authorityId;
    }
  }
  return null;
}


// ============================================================================
// WP-00 (D17): Six Official Auto-Authority Strategies & Mapping
// Mandatory mechanism counter priority can NEVER be overridden by any strategy.
// ============================================================================

export type V13OfficialAutoAuthorityStrategyId =
  | 'SMART_BALANCED'
  | 'EXTREME_OFFENSE'
  | 'ETERNAL_DEFENSE'
  | 'CAUSAL_COUNTER'
  | 'TIME_STABILITY'
  | 'CUSTOM';

export interface V13OfficialAutoAuthorityStrategyDef {
  readonly strategyId: V13OfficialAutoAuthorityStrategyId;
  readonly name: string;
  readonly internalExecutionMode: V13AutoAuthorityPolicy;
  readonly mandatoryCounterPriorityImmutable: true;
  readonly spiritReserveBeforeKeyWindow: number;
  readonly preferredNonCounterOrder: readonly string[];
}

export const V13_OFFICIAL_AUTO_AUTHORITY_STRATEGIES: readonly V13OfficialAutoAuthorityStrategyDef[] = Object.freeze([
  Object.freeze({
    strategyId: 'SMART_BALANCED',
    name: '智能均衡',
    internalExecutionMode: 'COUNTER_FIRST',
    mandatoryCounterPriorityImmutable: true,
    spiritReserveBeforeKeyWindow: 25,
    preferredNonCounterOrder: ['AUTH-01', 'AUTH-07', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05', 'AUTH-06'],
  }),
  Object.freeze({
    strategyId: 'EXTREME_OFFENSE',
    name: '极致攻伐',
    internalExecutionMode: 'COUNTER_FIRST',
    mandatoryCounterPriorityImmutable: true,
    spiritReserveBeforeKeyWindow: 25,
    preferredNonCounterOrder: ['AUTH-01', 'AUTH-06', 'AUTH-04', 'AUTH-02', 'AUTH-03', 'AUTH-05', 'AUTH-07'],
  }),
  Object.freeze({
    strategyId: 'ETERNAL_DEFENSE',
    name: '永恒守御',
    internalExecutionMode: 'CONSERVE_SPIRIT',
    mandatoryCounterPriorityImmutable: true,
    spiritReserveBeforeKeyWindow: 30,
    preferredNonCounterOrder: ['AUTH-07', 'AUTH-05', 'AUTH-03', 'AUTH-02', 'AUTH-04', 'AUTH-01', 'AUTH-06'],
  }),
  Object.freeze({
    strategyId: 'CAUSAL_COUNTER',
    name: '因果反制',
    internalExecutionMode: 'COUNTER_FIRST',
    mandatoryCounterPriorityImmutable: true,
    spiritReserveBeforeKeyWindow: 30,
    preferredNonCounterOrder: ['AUTH-02', 'AUTH-04', 'AUTH-01', 'AUTH-07', 'AUTH-03', 'AUTH-05', 'AUTH-06'],
  }),
  Object.freeze({
    strategyId: 'TIME_STABILITY',
    name: '岁月稳定',
    internalExecutionMode: 'CONSERVE_SPIRIT',
    mandatoryCounterPriorityImmutable: true,
    spiritReserveBeforeKeyWindow: 25,
    preferredNonCounterOrder: ['AUTH-03', 'AUTH-07', 'AUTH-05', 'AUTH-02', 'AUTH-01', 'AUTH-04', 'AUTH-06'],
  }),
  Object.freeze({
    strategyId: 'CUSTOM',
    name: '自定义',
    internalExecutionMode: 'COUNTER_FIRST',
    mandatoryCounterPriorityImmutable: true,
    spiritReserveBeforeKeyWindow: 25,
    preferredNonCounterOrder: ['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05', 'AUTH-06', 'AUTH-07'],
  }),
]);

export const V13_OFFICIAL_AUTO_AUTHORITY_STRATEGY_MAP: Readonly<
  Record<V13OfficialAutoAuthorityStrategyId, V13OfficialAutoAuthorityStrategyDef>
> = Object.freeze(
  Object.fromEntries(V13_OFFICIAL_AUTO_AUTHORITY_STRATEGIES.map((s) => [s.strategyId, s])) as Record<
    V13OfficialAutoAuthorityStrategyId,
    V13OfficialAutoAuthorityStrategyDef
  >
);

/**
 * Selects authority cast under one of the 6 official D17 strategies.
 * Mandatory active rule-window counter ALWAYS takes highest priority (even in EXTREME_OFFENSE or CUSTOM).
 */
export function selectV13OfficialAutoAuthorityCast(
  inst: V13AuthorityChallengeInstance,
  authorityLevels: Readonly<Record<string, V13AuthorityLevel>>,
  strategyId: V13OfficialAutoAuthorityStrategyId,
  opts?: { upcomingKeyWindowInSec?: number; customOrder?: readonly string[] }
): string | null {
  if (inst.autoPolicy === 'MANUAL_ONLY') return null;
  const strategy = V13_OFFICIAL_AUTO_AUTHORITY_STRATEGY_MAP[strategyId];
  if (!strategy) return null;

  // 1. MANDATORY COUNTER PRIORITY (unoverridable by any strategy)
  const sortedWindows = [...inst.activeRuleWindows].sort((a, b) => b.priority - a.priority);
  for (const w of sortedWindows) {
    const authId = w.requiredCounterAuthorityId;
    const lv = authorityLevels[authId] ?? 0;
    const def = V13_AUTHORITY_MAP[authId];
    if (!def || lv < 2) continue;
    const cost = def.spiritCost;
    if ((inst.cooldownsSec[authId] ?? 0) <= 0 && inst.spirit >= cost) {
      return authId;
    }
  }

  // 2. Reserve spirit before upcoming key window (no meaningless spend before counter window)
  const reserveFloor =
    opts?.upcomingKeyWindowInSec !== undefined && opts.upcomingKeyWindowInSec <= 10
      ? Math.max(25, strategy.spiritReserveBeforeKeyWindow)
      : strategy.internalExecutionMode === 'CONSERVE_SPIRIT'
        ? 45
        : 25;

  const order = strategyId === 'CUSTOM' && opts?.customOrder?.length ? opts.customOrder : strategy.preferredNonCounterOrder;
  for (const authId of order) {
    const lv = authorityLevels[authId] ?? 0;
    const def = V13_AUTHORITY_MAP[authId];
    if (!def || lv < 2) continue;
    const cost = def.spiritCost;
    if ((inst.cooldownsSec[authId] ?? 0) <= 0 && inst.spirit - cost >= reserveFloor) {
      return authId;
    }
  }
  return null;
}
