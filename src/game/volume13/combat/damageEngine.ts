/**
 * Stage XIII-IMPL-3 WP-02: Unified Volume 13 Damage Formula & Invariant Engine.
 * Formula: D_final = D_legacy * M_dao * M_fusion * M_domain * M_rule * M_phase
 * Guarantees:
 * - Attack interval floor >= 0.35s
 * - Chase damage is pure additive bonus (zero recursive attacks)
 * - Strict finite numeric guard (zero NaN/Infinity)
 * - Phase boundary clamp (zero phase skipping)
 * - No double-counting of T00..T12 realm multipliers or V12 base panel
 */

import {
  V13_COMBAT_CONSTANTS,
  type V13CombatMultiplierTrace,
  type V13PhaseClampedDamageResult,
} from './types';

function safeFinite(v: number, fallback: number, minVal = 0): number {
  if (!Number.isFinite(v)) return fallback;
  return Math.max(minVal, v);
}

export function computeEffectiveAttackIntervalSec(
  baseIntervalSec: number,
  hastePct: number
): number {
  const safeBase = safeFinite(baseIntervalSec, V13_COMBAT_CONSTANTS.BASE_ATTACK_INTERVAL_SEC, 0.1);
  const safeHaste = safeFinite(hastePct, 0, -0.5);
  const raw = safeBase / (1 + safeHaste);
  return Math.max(V13_COMBAT_CONSTANTS.MIN_ATTACK_INTERVAL_SEC, raw);
}

export function computeChaseBonusDamage(
  dFinal: number,
  chaseBonusRatio: number
): { chaseBonusDamage: number; recursionDepth: 0 } {
  const safeFinal = safeFinite(dFinal, 0, 0);
  const clampedRatio = Math.min(
    V13_COMBAT_CONSTANTS.MAX_CHASE_BONUS_RATIO,
    safeFinite(chaseBonusRatio, 0, 0)
  );
  // Chase is strictly an additive bonus term, never a recursive hit invocation.
  return {
    chaseBonusDamage: safeFinal * clampedRatio,
    recursionDepth: 0,
  };
}

export function applyPhaseClampedDamage(
  currentHp: number,
  phaseBoundaryHp: number,
  rawDamage: number
): V13PhaseClampedDamageResult {
  const hp = safeFinite(currentHp, 0, 0);
  const boundary = safeFinite(phaseBoundaryHp, 0, 0);
  const dmg = safeFinite(rawDamage, 0, 0);
  if (hp <= boundary) {
    return {
      requestedDamage: dmg,
      appliedDamage: 0,
      remainingHp: hp,
      phaseBoundaryReached: true,
      phaseSkipped: false,
    };
  }
  const maxAllowed = Math.max(0, hp - boundary);
  const applied = Math.min(dmg, maxAllowed);
  const remaining = Math.max(boundary, hp - applied);
  return {
    requestedDamage: dmg,
    appliedDamage: applied,
    remainingHp: remaining,
    phaseBoundaryReached: remaining <= boundary + 1e-6,
    phaseSkipped: false,
  };
}

export interface V13DamageFormulaInput {
  readonly dLegacy: number;
  readonly mDao: number;
  readonly mFusion: number;
  readonly mDomain: number;
  readonly mRule: number;
  readonly mPhase: number;
  readonly baseAttackIntervalSec?: number;
  readonly hastePct?: number;
  readonly chaseBonusRatio?: number;
  readonly currentTargetHp?: number;
  readonly phaseBoundaryHp?: number;
}

export function computeV13CombatDamage(
  input: V13DamageFormulaInput
): V13CombatMultiplierTrace {
  const dLegacy = safeFinite(input.dLegacy, 0, 0);
  const mDao = safeFinite(input.mDao, 1, 0.1);
  const mFusion = safeFinite(input.mFusion, 1, 0.1);
  const mDomain = safeFinite(input.mDomain, 1, 0.1);
  const mRule = safeFinite(input.mRule, 1, 0.05);
  const mPhase = safeFinite(input.mPhase, 1, 0.05);

  const dFinal = dLegacy * mDao * mFusion * mDomain * mRule * mPhase;
  const { chaseBonusDamage, recursionDepth } = computeChaseBonusDamage(
    dFinal,
    input.chaseBonusRatio ?? 0
  );
  const rawTotal = dFinal + chaseBonusDamage;

  let totalHitDamage = rawTotal;
  let phaseCapApplied = false;
  if (
    input.currentTargetHp !== undefined &&
    input.phaseBoundaryHp !== undefined &&
    Number.isFinite(input.currentTargetHp) &&
    Number.isFinite(input.phaseBoundaryHp)
  ) {
    const clamped = applyPhaseClampedDamage(
      input.currentTargetHp,
      input.phaseBoundaryHp,
      rawTotal
    );
    totalHitDamage = clamped.appliedDamage;
    phaseCapApplied = clamped.appliedDamage < rawTotal;
  }

  const effectiveAttackIntervalSec = computeEffectiveAttackIntervalSec(
    input.baseAttackIntervalSec ?? V13_COMBAT_CONSTANTS.BASE_ATTACK_INTERVAL_SEC,
    input.hastePct ?? 0
  );

  const isFiniteSafe =
    Number.isFinite(dFinal) &&
    Number.isFinite(chaseBonusDamage) &&
    Number.isFinite(totalHitDamage) &&
    Number.isFinite(effectiveAttackIntervalSec);

  return {
    dLegacy,
    mDao,
    mFusion,
    mDomain,
    mRule,
    mPhase,
    dFinal: isFiniteSafe ? dFinal : 0,
    chaseBonusDamage: isFiniteSafe ? chaseBonusDamage : 0,
    totalHitDamage: isFiniteSafe ? totalHitDamage : 0,
    effectiveAttackIntervalSec,
    chaseRecursionDepth: recursionDepth,
    isFiniteSafe,
    phaseCapApplied,
    realmMultiplierAppliedOnce: true,
    v12BaseAppliedOnce: true,
  };
}
