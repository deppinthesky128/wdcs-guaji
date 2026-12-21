/**
 * Stage XIII-IMPL-3 WP-01: Narrow Host Combat Adapter.
 * Strictly isolates legacy V1..V12 combat when Volume 13 is inactive.
 * Zero mutation of REALMS or legacy combat formulas.
 */

import type { Volume13State } from '../types';
import { computeV13CombatDamage, type V13DamageFormulaInput } from './damageEngine';
import type { V13CombatMultiplierTrace } from './types';

export interface V13HostCombatResolution {
  readonly v13Active: boolean;
  readonly passthroughLegacy: boolean;
  readonly finalDamage: number;
  readonly trace: V13CombatMultiplierTrace | null;
}

export function isV13CombatActiveForState(v13State: Volume13State | null | undefined): boolean {
  if (!v13State) return false;
  return v13State.unlocked === true;
}

/**
 * Narrow adapter hook for host combat loop:
 * - When Volume 13 is inactive, returns the exact legacy damage verbatim (passthroughLegacy = true).
 * - When Volume 13 is active and V13 formula inputs are supplied, computes D_final via damageEngine.
 */
export function resolveHostCombatDamageWithV13Adapter(
  v13State: Volume13State | null | undefined,
  legacyDamage: number,
  v13Input?: Omit<V13DamageFormulaInput, 'dLegacy'>
): V13HostCombatResolution {
  if (!isV13CombatActiveForState(v13State) || !v13Input) {
    const safeLegacy = Number.isFinite(legacyDamage) ? Math.max(0, legacyDamage) : 0;
    return {
      v13Active: false,
      passthroughLegacy: true,
      finalDamage: safeLegacy,
      trace: null,
    };
  }
  const trace = computeV13CombatDamage({
    dLegacy: legacyDamage,
    ...v13Input,
  });
  return {
    v13Active: true,
    passthroughLegacy: false,
    finalDamage: trace.totalHitDamage,
    trace,
  };
}
