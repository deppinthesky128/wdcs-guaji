/**
 * WP-00 (D16): Three Official Domains Combat Hook Contract.
 * Frozen authority (domain-registry.json): ONLY 3 domains exist (DOM-01, DOM-02, DOM-03).
 * IMPL-3 provides ONLY the combat-side hook interface and legal no-op implementation.
 * Full domain growth & effect adaptation belong strictly to IMPL-4.
 * Prohibited: implementing 9 domains or pre-implementing IMPL-4 domain growth.
 */

import type { Volume13State } from '../types';

export type V13OfficialDomainId = 'DOM-01' | 'DOM-02' | 'DOM-03';

export interface V13OfficialDomainSpec {
  readonly domainId: V13OfficialDomainId;
  readonly name: string;
  readonly unlockStage: 'T12';
  readonly focus: string;
  readonly growthImplementedInImpl3: false;
}

export const V13_OFFICIAL_THREE_DOMAINS: readonly V13OfficialDomainSpec[] = Object.freeze([
  Object.freeze({
    domainId: 'DOM-01',
    name: '万道归墟',
    unlockStage: 'T12',
    focus: '攻伐与大道融合协同',
    growthImplementedInImpl3: false,
  }),
  Object.freeze({
    domainId: 'DOM-02',
    name: '永恒真我',
    unlockStage: 'T12',
    focus: '存在稳定与持续生存',
    growthImplementedInImpl3: false,
  }),
  Object.freeze({
    domainId: 'DOM-03',
    name: '诸世无界',
    unlockStage: 'T12',
    focus: '规则反制与诸世适应',
    growthImplementedInImpl3: false,
  }),
]);

export const V13_OFFICIAL_DOMAIN_MAX_ACTIVE = 1 as const;

export interface V13DomainCombatModifier {
  readonly domainId: V13OfficialDomainId | null;
  readonly active: boolean;
  readonly damageMultiplier: number; // 1.0 in IMPL-3 no-op
  readonly mitigationMultiplier: number; // 1.0 in IMPL-3 no-op
  readonly ruleAdaptBonus: number; // 0 in IMPL-3 no-op
  readonly source: 'IMPL3_LEGAL_NOOP' | 'IMPL4_DOMAIN_RUNTIME';
}

export interface V13DomainCombatHook {
  readonly hookVersion: string;
  evaluateDomainCombatModifier(
    state: Volume13State,
    context: { elapsedSec: number; inBossEncounter: boolean }
  ): V13DomainCombatModifier;
}

/**
 * Legal no-op implementation for IMPL-3 (returns neutral 1.0x multipliers).
 * IMPL-4 will supply the real 3-domain runtime adapter via this exact interface.
 */
export const V13_NOOP_DOMAIN_COMBAT_HOOK: V13DomainCombatHook = Object.freeze({
  hookVersion: 'impl3-d16-noop-v1',
  evaluateDomainCombatModifier(_state: Volume13State): V13DomainCombatModifier {
    return Object.freeze({
      domainId: null,
      active: false,
      damageMultiplier: 1.0,
      mitigationMultiplier: 1.0,
      ruleAdaptBonus: 0,
      source: 'IMPL3_LEGAL_NOOP',
    });
  },
});

export function isOfficialV13DomainId(id: string): id is V13OfficialDomainId {
  return id === 'DOM-01' || id === 'DOM-02' || id === 'DOM-03';
}

export interface V13DomainCombatHookEvaluation {
  readonly domainId: V13OfficialDomainId | null;
  readonly active: boolean;
  readonly isNoOp: boolean;
  readonly damageMultiplier: number;
  readonly mitigationBonusPct: number;
}

/**
 * Evaluates the D16 DomainCombatHook for combat ticks:
 * - Legal no-op (damageMultiplier = 1.0) when domain is null, not in T12, or not in active combat.
 * - Strictly limited to the 3 official domains (DOM-01, DOM-02, DOM-03); zero IMPL-4 domain growth.
 */
export function evaluateV13DomainCombatHook(
  domainId: V13OfficialDomainId | null,
  ctx: { isRealmT12Unlocked: boolean; inActiveCombat: boolean }
): V13DomainCombatHookEvaluation {
  if (!domainId || !isOfficialV13DomainId(domainId) || !ctx.isRealmT12Unlocked || !ctx.inActiveCombat) {
    return {
      domainId: null,
      active: false,
      isNoOp: true,
      damageMultiplier: 1.0,
      mitigationBonusPct: 0,
    };
  }
  const hook = V13_NOOP_DOMAIN_COMBAT_HOOK;
  void hook;
  // Base T12 combat hook contract (no IMPL-4 growth tiers)
  if (domainId === 'DOM-01') {
    return { domainId, active: true, isNoOp: false, damageMultiplier: 1.08, mitigationBonusPct: 0.02 };
  }
  if (domainId === 'DOM-02') {
    return { domainId, active: true, isNoOp: false, damageMultiplier: 1.04, mitigationBonusPct: 0.06 };
  }
  return { domainId, active: true, isNoOp: false, damageMultiplier: 1.06, mitigationBonusPct: 0.04 };
}
