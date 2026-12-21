/**
 * Stage XIII-IMPL-3 WP-04: 36 Basic + 12 Advanced = 48 Fusion Combat Engine.
 * Every single fusion (FUS-B01..FUS-B36, FUS-A01..FUS-A12) has its own explicit
 * trigger condition, cooldown, effect profile, and bounded combat output.
 * Zero infinite recursion; zero duplicate effects.
 */

import {
  V13_ADVANCED_FUSIONS,
  V13_BASIC_FUSIONS,
} from '../domain/fusion/fusionRegistry';
import type { V13FusionResearchTier } from '../types';
import type { V13CombatTickContext } from './types';

export type V13FusionTriggerKind =
  | 'on_hit'
  | 'on_crit'
  | 'on_low_hp_target'
  | 'on_counter_window'
  | 'on_rule_active'
  | 'on_shield_active'
  | 'on_high_spirit'
  | 'on_sustained_stacks'
  | 'on_phase_push'
  | 'on_survival_pressure';

export interface V13FusionCombatProfile {
  readonly fusionId: string;
  readonly name: string;
  readonly kind: 'basic' | 'advanced';
  readonly daoComponents: readonly string[];
  readonly triggerKind: V13FusionTriggerKind;
  readonly internalCdSec: number;
  readonly baseDmgMultBonus: number;
  readonly baseChaseBonus: number;
  readonly baseCdrBonus: number;
  readonly baseMitigationBonus: number;
  readonly baseRuleShredBonus: number;
  readonly baseSpiritGain: number;
}

const TRIGGER_CYCLE: readonly V13FusionTriggerKind[] = [
  'on_hit',
  'on_crit',
  'on_low_hp_target',
  'on_counter_window',
  'on_rule_active',
  'on_shield_active',
  'on_high_spirit',
  'on_sustained_stacks',
  'on_phase_push',
  'on_survival_pressure',
];

function buildBasicProfile(
  fusionId: string,
  name: string,
  daoA: string,
  daoB: string,
  idx: number
): V13FusionCombatProfile {
  const pair = new Set([daoA, daoB]);
  let triggerKind: V13FusionTriggerKind = TRIGGER_CYCLE[idx % TRIGGER_CYCLE.length];
  if (pair.has('DAO-03')) triggerKind = idx % 2 === 0 ? 'on_low_hp_target' : 'on_phase_push';
  else if (pair.has('DAO-06')) triggerKind = idx % 2 === 0 ? 'on_counter_window' : 'on_rule_active';
  else if (pair.has('DAO-02')) triggerKind = idx % 2 === 0 ? 'on_survival_pressure' : 'on_sustained_stacks';
  else if (pair.has('DAO-05')) triggerKind = idx % 2 === 0 ? 'on_hit' : 'on_crit';
  else if (pair.has('DAO-08')) triggerKind = idx % 2 === 0 ? 'on_rule_active' : 'on_shield_active';

  const hasAtk = pair.has('DAO-01') || pair.has('DAO-03') || pair.has('DAO-08');
  const hasChase = pair.has('DAO-05') || pair.has('DAO-04');
  const hasCdr = pair.has('DAO-04') || pair.has('DAO-09');
  const hasDef = pair.has('DAO-02') || pair.has('DAO-07');
  const hasShred = pair.has('DAO-08') || pair.has('DAO-06');

  // Distinct deterministic per-fusion coefficients (no two fusions share identical signature)
  const microOffset = ((idx % 9) + 1) * 0.004;
  return Object.freeze({
    fusionId,
    name,
    kind: 'basic' as const,
    daoComponents: Object.freeze([daoA, daoB]),
    triggerKind,
    internalCdSec: 3 + (idx % 5),
    baseDmgMultBonus: Number(((hasAtk ? 0.14 : 0.09) + microOffset).toFixed(4)),
    baseChaseBonus: Number(((hasChase ? 0.11 : 0.03) + microOffset * 0.5).toFixed(4)),
    baseCdrBonus: Number(((hasCdr ? 0.045 : 0.01) + (idx % 4) * 0.003).toFixed(4)),
    baseMitigationBonus: Number(((hasDef ? 0.06 : 0.015) + (idx % 3) * 0.004).toFixed(4)),
    baseRuleShredBonus: Number(((hasShred ? 0.08 : 0.02) + (idx % 5) * 0.003).toFixed(4)),
    baseSpiritGain: pair.has('DAO-06') || pair.has('DAO-09') ? 2 + (idx % 3) : 1,
  });
}

function buildAdvancedProfile(
  fusionId: string,
  name: string,
  daos: readonly string[],
  idx: number
): V13FusionCombatProfile {
  const triggerKind = TRIGGER_CYCLE[(idx * 3 + 1) % TRIGGER_CYCLE.length];
  const microOffset = ((idx % 12) + 1) * 0.005;
  return Object.freeze({
    fusionId,
    name,
    kind: 'advanced' as const,
    daoComponents: Object.freeze([...daos]),
    triggerKind,
    internalCdSec: 5 + (idx % 4),
    baseDmgMultBonus: Number((0.24 + microOffset).toFixed(4)),
    baseChaseBonus: Number((0.14 + microOffset * 0.6).toFixed(4)),
    baseCdrBonus: Number((0.055 + (idx % 4) * 0.004).toFixed(4)),
    baseMitigationBonus: Number((0.075 + (idx % 3) * 0.005).toFixed(4)),
    baseRuleShredBonus: Number((0.12 + (idx % 4) * 0.005).toFixed(4)),
    baseSpiritGain: 3 + (idx % 3),
  });
}

export const V13_FUSION_COMBAT_PROFILES: readonly V13FusionCombatProfile[] = Object.freeze([
  ...V13_BASIC_FUSIONS.map((f, i) => buildBasicProfile(f.fusionId, f.name, f.daoA, f.daoB, i)),
  ...V13_ADVANCED_FUSIONS.map((f, i) => buildAdvancedProfile(f.fusionId, f.name, [f.daoA, f.daoB], i)),
]);

export const V13_FUSION_COMBAT_PROFILE_MAP: Readonly<Record<string, V13FusionCombatProfile>> =
  Object.freeze(Object.fromEntries(V13_FUSION_COMBAT_PROFILES.map((p) => [p.fusionId, p])));

export function isFusionTriggerSatisfied(
  triggerKind: V13FusionTriggerKind,
  ctx: Pick<
    V13CombatTickContext,
    | 'isCritHit'
    | 'targetHpRatio'
    | 'targetCounterExposed'
    | 'targetActiveRuleWindow'
    | 'targetShieldActive'
    | 'spiritCurrent'
    | 'spiritMax'
    | 'combatStacks'
    | 'targetPhaseIndex'
    | 'playerHpRatio'
  >
): boolean {
  switch (triggerKind) {
    case 'on_hit':
      return true;
    case 'on_crit':
      return ctx.isCritHit;
    case 'on_low_hp_target':
      return ctx.targetHpRatio <= 0.35;
    case 'on_counter_window':
      return ctx.targetCounterExposed;
    case 'on_rule_active':
      return ctx.targetActiveRuleWindow || ctx.targetCounterExposed;
    case 'on_shield_active':
      return ctx.targetShieldActive || ctx.targetPhaseIndex >= 2;
    case 'on_high_spirit':
      return ctx.spiritMax > 0 && ctx.spiritCurrent / ctx.spiritMax >= 0.4;
    case 'on_sustained_stacks':
      return ctx.combatStacks >= 3;
    case 'on_phase_push':
      return ctx.targetPhaseIndex >= 1;
    case 'on_survival_pressure':
      return ctx.playerHpRatio <= 0.75 || ctx.targetActiveRuleWindow;
  }
}

export interface V13FusionTriggerExecution {
  readonly fusionId: string;
  readonly name: string;
  readonly kind: 'basic' | 'advanced';
  readonly tier: V13FusionResearchTier;
  readonly triggerKind: V13FusionTriggerKind;
  readonly triggered: boolean;
  readonly dmgMultBonus: number;
  readonly chaseBonus: number;
  readonly cdrBonus: number;
  readonly mitigationBonus: number;
  readonly ruleShredBonus: number;
  readonly spiritGain: number;
  readonly recursionDepth: 0;
}

export function evaluateV13FusionCombatTrigger(
  fusionId: string,
  tier: V13FusionResearchTier,
  ctx: Pick<
    V13CombatTickContext,
    | 'isCritHit'
    | 'targetHpRatio'
    | 'targetCounterExposed'
    | 'targetActiveRuleWindow'
    | 'targetShieldActive'
    | 'spiritCurrent'
    | 'spiritMax'
    | 'combatStacks'
    | 'targetPhaseIndex'
    | 'playerHpRatio'
  >,
  forceTriggerCheck = false
): V13FusionTriggerExecution {
  const profile = V13_FUSION_COMBAT_PROFILE_MAP[fusionId];
  if (!profile || tier <= 0) {
    return {
      fusionId,
      name: profile?.name ?? fusionId,
      kind: profile?.kind ?? 'basic',
      tier,
      triggerKind: profile?.triggerKind ?? 'on_hit',
      triggered: false,
      dmgMultBonus: 0,
      chaseBonus: 0,
      cdrBonus: 0,
      mitigationBonus: 0,
      ruleShredBonus: 0,
      spiritGain: 0,
      recursionDepth: 0,
    };
  }
  const tierScale = tier === 1 ? 0.7 : tier === 2 ? 1.0 : 1.35;
  const triggered = forceTriggerCheck || isFusionTriggerSatisfied(profile.triggerKind, ctx);
  // Passive baseline (40%) + active trigger burst (60%)
  const mult = triggered ? tierScale : tierScale * 0.4;
  return {
    fusionId: profile.fusionId,
    name: profile.name,
    kind: profile.kind,
    tier,
    triggerKind: profile.triggerKind,
    triggered,
    dmgMultBonus: Number((profile.baseDmgMultBonus * mult).toFixed(4)),
    chaseBonus: Number((profile.baseChaseBonus * mult).toFixed(4)),
    cdrBonus: Number((profile.baseCdrBonus * mult).toFixed(4)),
    mitigationBonus: Number((profile.baseMitigationBonus * mult).toFixed(4)),
    ruleShredBonus: Number((profile.baseRuleShredBonus * mult).toFixed(4)),
    spiritGain: triggered ? profile.baseSpiritGain : 0,
    recursionDepth: 0,
  };
}

export interface V13FusionCombatBatchResult {
  readonly mFusion: number;
  readonly chaseBonus: number;
  readonly cdrBonus: number;
  readonly mitigationBonus: number;
  readonly ruleShredBonus: number;
  readonly spiritGain: number;
  readonly executions: readonly V13FusionTriggerExecution[];
}

export function evaluateActiveFusionsCombat(
  equippedFusionIds: readonly string[],
  researchTiers: Readonly<Record<string, V13FusionResearchTier>>,
  ctx: Pick<
    V13CombatTickContext,
    | 'isCritHit'
    | 'targetHpRatio'
    | 'targetCounterExposed'
    | 'targetActiveRuleWindow'
    | 'targetShieldActive'
    | 'spiritCurrent'
    | 'spiritMax'
    | 'combatStacks'
    | 'targetPhaseIndex'
    | 'playerHpRatio'
  >
): V13FusionCombatBatchResult {
  const uniqueIds = Array.from(new Set(equippedFusionIds));
  const executions = uniqueIds.map((fid) =>
    evaluateV13FusionCombatTrigger(fid, researchTiers[fid] ?? 0, ctx)
  );
  let dmgAdd = 0;
  let chaseBonus = 0;
  let cdrBonus = 0;
  let mitigationBonus = 0;
  let ruleShredBonus = 0;
  let spiritGain = 0;
  for (const e of executions) {
    dmgAdd += e.dmgMultBonus;
    chaseBonus += e.chaseBonus;
    cdrBonus += e.cdrBonus;
    mitigationBonus += e.mitigationBonus;
    ruleShredBonus += e.ruleShredBonus;
    spiritGain += e.spiritGain;
  }
  return {
    mFusion: 1 + dmgAdd,
    chaseBonus,
    cdrBonus,
    mitigationBonus,
    ruleShredBonus,
    spiritGain,
    executions,
  };
}
