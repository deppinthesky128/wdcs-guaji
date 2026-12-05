import { TECHNIQUES } from '../data/techniques';
import { DerivedStats, GameState, MonsterDefinition } from '../types';
import { isTechniqueActive } from './modSystem';
import { getKunpengActiveBonuses } from './tenFiendsSystem';
import { getV11CorruptionTierInfo, isV11HazardMap } from './v11CorruptionSystem';

/**
 * Pure Volume 11 Combat Balance Helpers (V11-R2)
 * - Strictly scoped to Volume 11 weird entities (`monster.isV11WeirdEntity === true`).
 * - Zero effect on vanilla or V1-V10 combat calculations.
 * - Shared identically by online combatSystem, offline bossPhaseEngine/offlineSystem,
 *   and read-only v11PowerAuditSystem so online/offline/audit stay mathematically aligned.
 */

/** Linear weird-damage bonus up to +60%; diminishing (50% efficiency) above +60% up to +90% hard cap. */
export const V11_WEIRD_DMG_SOFT_CAP = 0.6;
export const V11_WEIRD_DMG_HARD_CAP = 0.9;
export const V11_WEIRD_DMG_EXCESS_EFFICIENCY = 0.5;
export const V11_WEIRD_DMG_RESIST_CAP = 0.75;
export const V11_PHASE_COMPRESSION_LOG_SLOPE = 0.32;

function safeFinite(value: number, fallback = 0): number {
  return Number.isFinite(value) ? value : fallback;
}

/**
 * Converts raw additive V11 weird-damage bonus into effective capped bonus.
 * - Below +60%: 100% linear (early/mid V11 upgrades remain crisp & perceptible).
 * - Above +60%: 50% diminishing efficiency up to hard cap +90% (max 1.90x).
 */
export function computeEffectiveV11WeirdDmgBonus(rawBonus: number): number {
  const clean = Math.max(0, safeFinite(rawBonus, 0));
  if (clean <= V11_WEIRD_DMG_SOFT_CAP) {
    return Number(clean.toFixed(4));
  }
  const excess = clean - V11_WEIRD_DMG_SOFT_CAP;
  const effective = Math.min(
    V11_WEIRD_DMG_HARD_CAP,
    V11_WEIRD_DMG_SOFT_CAP + excess * V11_WEIRD_DMG_EXCESS_EFFICIENCY
  );
  return Number(effective.toFixed(4));
}

/**
 * Returns final multiplicative weird-damage factor against a target monster.
 * - Non-V11 monsters ALWAYS receive 1.0 (strict V1-V10 isolation).
 * - V11 monsters apply `1 + effectiveBonus * (1 - resist)` so positive bonus always helps
 *   while high-tier Bosses resist part of weird-damage amplification.
 */
export function computeV11WeirdDamageMultiplier(
  effectiveWeirdDmgBonus: number,
  monster?: Pick<MonsterDefinition, 'isV11WeirdEntity' | 'v11WeirdDmgResist'> | null
): number {
  if (!monster?.isV11WeirdEntity) return 1.0;
  const effective = Math.min(
    V11_WEIRD_DMG_HARD_CAP,
    Math.max(0, safeFinite(effectiveWeirdDmgBonus, 0))
  );
  const resist = Math.max(
    0,
    Math.min(V11_WEIRD_DMG_RESIST_CAP, safeFinite(monster.v11WeirdDmgResist ?? 0, 0))
  );
  return 1 + effective * (1 - resist);
}

export function clampMonsterCritDmgReduction(
  monster?: Pick<MonsterDefinition, 'critDmgReduction' | 'isV11WeirdEntity'> | null
): number {
  const maxCap = monster?.isV11WeirdEntity ? 0.99 : 0.95;
  return Math.max(0, Math.min(maxCap, safeFinite(monster?.critDmgReduction ?? 0, 0)));
}

/**
 * Hard per-hit damage cap exclusively for entities declaring `v11HardMaxHitPct`
 * (e.g. 0.035 = strictly capped at 3.5% of maxHp per hit).
 */
export function applyV11HardMaxHitCap(
  damage: number,
  monster?: Pick<MonsterDefinition, 'hp' | 'v11HardMaxHitPct'> | null
): number {
  if (!Number.isFinite(damage) || damage <= 0) return 0;
  if (
    !monster?.v11HardMaxHitPct ||
    monster.v11HardMaxHitPct <= 0 ||
    !Number.isFinite(monster.hp) ||
    monster.hp <= 0
  ) {
    return damage;
  }
  const hardCap = Math.max(1, Math.round(monster.hp * monster.v11HardMaxHitPct));
  return Math.min(damage, hardCap);
}

/**
 * Soft per-hit damage compression exclusively for V11 multi-phase Bosses that declare
 * `v11PhaseDamageCapPct`.
 * - Below `threshold = monster.hp * v11PhaseDamageCapPct`: 100% linear (no compression).
 * - Above threshold: strictly monotonic logarithmic compression `cap * (1 + ln(1 + excess / cap) * 0.32)`
 *   so stronger gear/ATK/crit/weirdDmg ALWAYS deals strictly more damage while preventing
 *   1-hit phase deletion by over-scaled talent/realm builds.
 */
export function applyV11PhaseDamageCompression(
  rawDamage: number,
  monster?: Pick<MonsterDefinition, 'hp' | 'isV11WeirdEntity' | 'v11PhaseDamageCapPct'> | null
): number {
  if (!Number.isFinite(rawDamage) || rawDamage <= 0) return 0;
  const cleanDmg = rawDamage;
  if (
    !monster?.isV11WeirdEntity ||
    !monster.v11PhaseDamageCapPct ||
    monster.v11PhaseDamageCapPct <= 0 ||
    !Number.isFinite(monster.hp) ||
    monster.hp <= 0
  ) {
    return cleanDmg;
  }
  const cap = Math.max(1, monster.hp * monster.v11PhaseDamageCapPct);
  if (cleanDmg <= cap) {
    return cleanDmg;
  }
  const excess = cleanDmg - cap;
  const compressed = cap * (1 + Math.log1p(excess / cap) * V11_PHASE_COMPRESSION_LOG_SLOPE);
  return Math.max(1, safeFinite(compressed, cap));
}

/**
 * Computes V11 corruption incoming-damage multiplier while fighting V11 weird entities
 * inside V11 hazard maps. Always returns 1.0 for V1-V10 enemies or safe maps.
 */
export function getV11CorruptionDamageTakenMult(
  state: GameState,
  monster?: Pick<MonsterDefinition, 'isV11WeirdEntity' | 'mapId'> | null,
  mapIdOverride?: string
): number {
  if (!monster?.isV11WeirdEntity) return 1.0;
  const activeMapId = mapIdOverride ?? monster.mapId ?? state.currentMapId;
  if (!isV11HazardMap(activeMapId)) return 1.0;
  const corruption = safeFinite(state.aboveHeavens?.v11Corruption ?? 0, 0);
  const tier = getV11CorruptionTierInfo(corruption);
  return Math.max(1.0, safeFinite(tier.damageTakenMult, 1.0));
}

/**
 * Estimates average per-attack active-skill damage multiplier from the player's equipped
 * offensive techniques and attack cadence. Used to align offline V11 multi-phase simulation
 * and V11 power readiness audit with online `combatSystem.ts` active technique casts.
 */
export function computeExpectedActiveSkillMult(state: GameState, stats: DerivedStats): number {
  const attackInterval = Math.max(0.35, 1 / Math.max(0.3, safeFinite(stats.attackSpeed, 1)));
  const kpBonus = getKunpengActiveBonuses(state);
  const equippedActive = Object.values(state.techniques)
    .filter((tp) => tp.equipped && isTechniqueActive(state, tp.id))
    .map((tp) => {
      const def = TECHNIQUES[tp.id];
      if (!def?.activeSkill || def.activeSkill.dmgMultiplier <= 1) return null;
      const isKunpengSkill =
        tp.id === 'tech_kunpeng_swift_step' ||
        tp.id === 'tech_kunpeng_yinyang_wing' ||
        tp.id === 'tech_kunpeng_art';
      const kpMult = isKunpengSkill ? 1 + kpBonus.kunpengSkillMult : 1;
      const mult =
        def.activeSkill.dmgMultiplier * (1 + Math.max(0, tp.level - 1) * 0.04) * kpMult;
      const cd = Math.max(attackInterval, def.activeSkill.cooldownSec);
      return { mult, cd };
    })
    .filter((x): x is { mult: number; cd: number } => Boolean(x))
    .sort((a, b) => b.mult - a.mult);

  if (equippedActive.length === 0) return 1.0;

  // Allocate cast probability across equipped skills without exceeding 1.0 total share
  let remainingShare = 1.0;
  let weightedMult = 0;
  for (const sk of equippedActive) {
    if (remainingShare <= 0) break;
    const rawShare = Math.min(1, attackInterval / sk.cd);
    const usedShare = Math.min(remainingShare, rawShare);
    weightedMult += usedShare * sk.mult;
    remainingShare -= usedShare;
  }
  weightedMult += remainingShare * 1.0;
  return Math.max(1.0, safeFinite(weightedMult, 1.0));
}
