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
