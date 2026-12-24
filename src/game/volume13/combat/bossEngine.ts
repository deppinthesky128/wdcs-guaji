/**
 * Stage XIII-IMPL-3 WP-08..WP-10: 61-Boss Runtime Registry & Encounter Simulation Engine.
 * - Covers all 61 frozen bosses: 24 regional + 7 chapter + 9 dao_trial + 8 hidden + 6 true_self + 1 final_trial + 6 reconstructed_world.
 * - RB23: pre-T12 mandatory final cert regional boss; RB24: post-T12/Q12 optional high-difficulty boss.
 * - CB01..CB07: explicit 3/4/4/4/5/5/5 phases with chapter-reachable counter authorities.
 * - Canon lore figures are strictly PROJECTION_OR_DAO_INTENT (zero V12 canon history rewrite).
 * - Uses real Dao, Fusion, Authority, and phase-clamped damage engines.
 */

import {
  V13_FROZEN_BOSSES,
  V13_FROZEN_SEVEN_TIER_BENCHMARKS,
  type V13FrozenBossSpec,
} from './data/frozenCombatData';
import {
  createV13AuthorityChallengeInstance,
  tickV13ChallengeSpiritAndCooldowns,
} from '../domain/authority/combatContract';
import { evaluateV13DaoCombatEffects } from './daoCombat';
import { evaluateActiveFusionsCombat } from './fusionCombat';
import { stepV13AutoAuthorityCombat } from './authorityCombat';
import { applyPhaseClampedDamage, computeV13CombatDamage } from './damageEngine';
import { evaluateV13DomainCombatHook } from './domainHook';
import type { V13CombatPlayerProfile } from './types';

export interface V13BossRuntimePhaseConfig {
  readonly phaseIndex: number; // 1-based
  readonly phaseId: string;
  readonly name: string;
  readonly hpShare: number;
  readonly boundaryHpRatio: number; // lower HP ratio floor for this phase
  readonly mechSec: number;
  readonly ruleWindowName: string;
  readonly requiredCounterAuthorityId: string;
  readonly uncounteredRuleMult: number;
  readonly counteredExposeMult: number;
}

export interface V13BossRuntimeConfig extends V13FrozenBossSpec {
  readonly preT12MandatoryCert: boolean;
  readonly postT12Optional: boolean;
  readonly onlineOnly: boolean;
  readonly canonLoreNature: 'ORIGINAL_V13' | 'PROJECTION_OR_DAO_INTENT';
  readonly rewritesV12CanonHistory: false;
  readonly runtimePhases: readonly V13BossRuntimePhaseConfig[];
  readonly reachableAuthoritiesAtBossTier: readonly string[];
}

// Chapter-reachable authorities (CB01..CB07 never demand an unreached future chapter authority)
const CHAPTER_REACHABLE_AUTHORITIES: Record<string, readonly string[]> = {
  CB01: ['AUTH-02'],
  CB02: ['AUTH-02', 'AUTH-03'],
  CB03: ['AUTH-02', 'AUTH-03', 'AUTH-04'],
  CB04: ['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04'],
  CB05: ['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05'],
  CB06: ['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05', 'AUTH-06'],
  CB07: ['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04', 'AUTH-05', 'AUTH-06', 'AUTH-07'],
};

const ALL_SEVEN_AUTH_IDS = [
  'AUTH-01',
  'AUTH-02',
  'AUTH-03',
  'AUTH-04',
  'AUTH-05',
  'AUTH-06',
  'AUTH-07',
] as const;

const RULE_NAMES = [
  '大道封锁',
  '因果负担',
  '岁月压制',
  '空间断界',
  '虚无吞噬',
  '轮回缚锁',
  '原初威压',
] as const;

function buildRuntimeBossConfig(b: V13FrozenBossSpec): V13BossRuntimeConfig {
  const reachable =
    CHAPTER_REACHABLE_AUTHORITIES[b.id] ??
    (b.targetTier === 'G1' || b.targetTier === 'G2'
      ? ['AUTH-02', 'AUTH-03']
      : b.targetTier === 'G3'
        ? ['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04']
        : ALL_SEVEN_AUTH_IDS);

  // Priority-1 IMPL-3 Chapter Boss phase counts: CB01=3, CB02..CB04=4, CB05..CB07=5
  const CHAPTER_PHASE_COUNTS: Record<string, number> = {
    CB01: 3, CB02: 4, CB03: 4, CB04: 4, CB05: 5, CB06: 5, CB07: 5,
  };
  const targetPhaseCount = CHAPTER_PHASE_COUNTS[b.id] ?? b.phases.length;
  const normalizedPhases =
    targetPhaseCount === b.phases.length
      ? b.phases
      : Array.from({ length: targetPhaseCount }, (_, idx) => {
          const share = Number((1 / targetPhaseCount).toFixed(6));
          const mechPer = Math.max(2, Math.round(b.mechSec / targetPhaseCount));
          return {
            phase: `P${idx + 1}`,
            name: `第${idx + 1}阶段`,
            hpShare: idx === targetPhaseCount - 1 ? Number((1 - share * (targetPhaseCount - 1)).toFixed(6)) : share,
            mechSec: mechPer,
          };
        });

  let cumulative = 1.0;
  const runtimePhases: V13BossRuntimePhaseConfig[] = normalizedPhases.map((p, idx) => {
    cumulative = Math.max(0, cumulative - p.hpShare);
    const boundary = idx === normalizedPhases.length - 1 ? 0 : Number(cumulative.toFixed(6));
    const authId = reachable[idx % reachable.length];
    return Object.freeze({
      phaseIndex: idx + 1,
      phaseId: p.phase,
      name: p.name,
      hpShare: p.hpShare,
      boundaryHpRatio: boundary,
      mechSec: p.mechSec,
      ruleWindowName: RULE_NAMES[idx % RULE_NAMES.length],
      requiredCounterAuthorityId: authId,
      uncounteredRuleMult: 0.72,
      counteredExposeMult: 1.15,
    });
  });

  const isProjection =
    b.category === 'true_self_trial_boss' ||
    b.category === 'chapter_boss' ||
    b.id === 'FB01';

  return Object.freeze({
    ...b,
    preT12MandatoryCert: b.id === 'RB23',
    postT12Optional: b.id === 'RB24' || b.category === 'reconstructed_world_boss',
    onlineOnly: b.id === 'FB01',
    canonLoreNature: isProjection ? ('PROJECTION_OR_DAO_INTENT' as const) : ('ORIGINAL_V13' as const),
    rewritesV12CanonHistory: false as const,
    runtimePhases: Object.freeze(runtimePhases),
    reachableAuthoritiesAtBossTier: Object.freeze([...reachable]),
  });
}

export const V13_BOSS_RUNTIME_REGISTRY: readonly V13BossRuntimeConfig[] = Object.freeze(
  V13_FROZEN_BOSSES.map(buildRuntimeBossConfig)
);

export const V13_BOSS_RUNTIME_MAP: Readonly<Record<string, V13BossRuntimeConfig>> = Object.freeze(
  Object.fromEntries(V13_BOSS_RUNTIME_REGISTRY.map((b) => [b.id, b]))
);

export interface V13BossMechanismOverride {
  readonly shieldPct?: number;
  readonly healPerSec?: number;
  readonly mechSec?: number;
  readonly uncounteredRuleMult?: number;
}

export interface V13BossEncounterOptions {
  readonly hpMultiplier?: number;
  readonly maxDurationSec?: number;
  readonly playerTierOverride?: 'G1' | 'G2' | 'G3' | 'G4' | 'G5' | 'G6' | 'G7';
  readonly disableAuthorities?: boolean;
  readonly mechanismOverride?: V13BossMechanismOverride;
}

export interface V13BossEncounterResult {
  readonly bossId: string;
  readonly bossName: string;
  readonly category: V13FrozenBossSpec['category'];
  readonly victory: boolean;
  readonly ttkSec: number;
  readonly targetMinSec: number;
  readonly targetMaxSec: number;
  readonly withinTargetWindow: boolean;
  readonly phasesTotal: number;
  readonly phasesTriggered: number;
  readonly phaseSkipped: false;
  readonly countersExecuted: number;
  readonly playerSurvived: boolean;
  readonly remainingBossHpRatio: number;
  readonly remainingPlayerHpRatio: number;
  readonly hpMultiplierApplied: number;
  readonly peakEffectiveDps: number;
  readonly minAttackIntervalObserved: number;
  readonly finiteSafe: boolean;
  readonly activeDamageTimeSec: number;
  readonly mechanismWaitTimeSec: number;
  readonly phaseTransitionTimeSec: number;
  readonly deathReason: string | null;
  readonly damageMultiplierTraceSample: {
    readonly mDao: number;
    readonly mFusion: number;
    readonly mDomain: number;
    readonly mRule: number;
    readonly mPhase: number;
  };
}

/**
 * Deterministic 1-second tick Boss simulation using the real V13 combat modules
 * (Dao, Fusion, Authority, Domain hook, and phase-clamped Damage Engine).
 */
export function simulateV13BossEncounter(
  bossId: string,
  profile: V13CombatPlayerProfile,
  opts: V13BossEncounterOptions = {}
): V13BossEncounterResult {
  const boss = V13_BOSS_RUNTIME_MAP[bossId];
  if (!boss) {
    throw new Error(`Unknown V13 bossId: ${bossId}`);
  }

  const hpMult = opts.hpMultiplier ?? 1.0;
  const maxHp = boss.hp * hpMult;
  let bossHp = maxHp;
  const maxDuration = opts.maxDurationSec ?? Math.max(900, Math.ceil(boss.targetMax * 2.5));

  const playerMaxHp = Math.max(1, profile.maxHp);
  let playerHp = playerMaxHp;
  let lethalSaveUsed = false;

  const authInst = createV13AuthorityChallengeInstance(
    `boss_${bossId}_${Date.now()}`,
    opts.disableAuthorities ? 'MANUAL_ONLY' : 'COUNTER_FIRST'
  );

  // Calibrate dLegacy from player profile's baseLegacyDps (already incorporates panel + equip/tech/skill/crit)
  // Normalize build/dao/fusion multipliers around baseline G-tier benchmark so real build differences shift TTK cleanly.
  const bench =
    V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((t) => t.tier === (opts.playerTierOverride ?? boss.targetTier)) ??
    V13_FROZEN_SEVEN_TIER_BENCHMARKS[0];
  const baseLegacyDps = profile.baseLegacyDps > 0 ? profile.baseLegacyDps : bench.rawDps;

  const effectiveShieldPct = opts.mechanismOverride?.shieldPct ?? boss.shieldPct;
  const effectiveHealPerSec = opts.mechanismOverride?.healPerSec ?? boss.healPerSec;
  const overrideMechSec = opts.mechanismOverride?.mechSec;

  let currentPhaseIdx = 0; // 0-based index into boss.runtimePhases
  let phasesTriggered = 1;
  let mechLockRemaining = Math.min(2, overrideMechSec ?? boss.runtimePhases[0]?.mechSec ?? 0);
  let countersExecuted = 0;
  let counterExposeRemaining = 0;
  let peakEffectiveDps = 0;
  let minAttackIntervalObserved = 1.0;
  let finiteSafe = true;
  let activeDamageTimeSec = 0;
  let mechanismWaitTimeSec = 0;
  let phaseTransitionTimeSec = 0;
  let lastMultSample = { mDao: 1, mFusion: 1, mDomain: 1, mRule: 1, mPhase: 1 };
  let sec = 0;

  // Normalize combat multiplier around neutral ~1.55 so G-tier rawDps aligns with frozen R2 TTK envelope
  // while preserving full real differentiation across Daos, Fusions, Builds, Gear, and Authorities.
  const NORMALIZATION_DIVISOR = 1.65;

  while (sec < maxDuration && bossHp > 0 && playerHp > 0) {
    sec++;
    tickV13ChallengeSpiritAndCooldowns(authInst, 1);

    const phase = boss.runtimePhases[currentPhaseIdx];
    const boundaryHp = maxHp * phase.boundaryHpRatio;

    // D114: During mechLock invulnerability/phase-transition seconds, pause rule-window spawn & counter casts
    // so HP+15% phase boundary shifts cannot cause non-monotonic discrete TTK drops.
    if (mechLockRemaining > 0) {
      mechLockRemaining--;
      mechanismWaitTimeSec++;
      if (currentPhaseIdx > 0) phaseTransitionTimeSec++;
      if (counterExposeRemaining > 0) counterExposeRemaining--;
      continue;
    }

    // Spawn periodic rule window every 18 active combat seconds (decoupled from mechLock phase transitions)
    if (activeDamageTimeSec % 18 === 1 && authInst.activeRuleWindows.length === 0) {
      authInst.activeRuleWindows.push({
        windowId: `${bossId}_P${phase.phaseIndex}_T${sec}`,
        mechanismType: phase.ruleWindowName,
        requiredCounterAuthorityId: phase.requiredCounterAuthorityId,
        priority: 100,
        remainingSec: 8,
      });
    }
    // Tick down & expire old windows
    authInst.activeRuleWindows = authInst.activeRuleWindows
      .map((w) => ({ ...w, remainingSec: w.remainingSec - 1 }))
      .filter((w) => w.remainingSec > 0);

    const hasActiveRule = authInst.activeRuleWindows.length > 0;
    const targetHpRatio = bossHp / maxHp;
    const playerHpRatio = playerHp / playerMaxHp;

    const daoEval = evaluateV13DaoCombatEffects(profile, {
      targetHpRatio,
      targetCounterExposed: counterExposeRemaining > 0,
      combatStacks: Math.min(10, Math.floor(sec / 6)),
      targetActiveRuleWindow: hasActiveRule,
    });

    const fusionEval = evaluateActiveFusionsCombat(
      profile.equippedFusionIds,
      profile.fusionResearchTiers,
      {
        isCritHit: sec % 2 === 0,
        targetHpRatio,
        targetCounterExposed: counterExposeRemaining > 0,
        targetActiveRuleWindow: hasActiveRule,
        targetShieldActive: boss.shieldPct > 0 && sec % 25 < 4,
        spiritCurrent: authInst.spirit,
        spiritMax: 100,
        combatStacks: Math.min(10, Math.floor(sec / 6)),
        targetPhaseIndex: phase.phaseIndex,
        playerHpRatio,
      }
    );

    // Authority step (auto policy with mandatory counter priority)
    let authRuleBonus = 0;
    if (!opts.disableAuthorities) {
      const cast = stepV13AutoAuthorityCombat(
        authInst,
        profile.authorityLevels,
        profile.realmStage,
        profile.autoAuthorityStrategyId,
        {
          upcomingKeyWindowInSec: (18 - (sec % 18)) % 18,
          cdrPct: daoEval.cdrPct + fusionEval.cdrBonus + (profile.techniqueSkill?.cdrBonusPct ?? 0),
        }
      );
      if (cast && cast.ok) {
        authRuleBonus = cast.mRuleBonus;
        if (cast.counteredWindow) {
          countersExecuted++;
          counterExposeRemaining = 6;
        }
      }
    }

    const domainHook = evaluateV13DomainCombatHook(profile.activeDomainId, {
      isRealmT12Unlocked: profile.realmStage === 'T12',
      inActiveCombat: true,
    });

    activeDamageTimeSec++;

    const uncounteredMult = opts.mechanismOverride?.uncounteredRuleMult ?? phase.uncounteredRuleMult;
    const mRuleBase = hasActiveRule
      ? uncounteredMult
      : counterExposeRemaining > 0
        ? phase.counteredExposeMult + daoEval.counterAmplifyPct * 0.55
        : 1.0;
    const mRule = mRuleBase + daoEval.ruleShredPct * 0.5 + fusionEval.ruleShredBonus * 0.5 + authRuleBonus * 0.4;
    const mPhase = 1.0 / (1 + effectiveShieldPct * 0.4);
    lastMultSample = {
      mDao: Number(daoEval.mDao.toFixed(4)),
      mFusion: Number(fusionEval.mFusion.toFixed(4)),
      mDomain: Number(domainHook.damageMultiplier.toFixed(4)),
      mRule: Number(mRule.toFixed(4)),
      mPhase: Number(mPhase.toFixed(4)),
    };

    const equipMult = profile.equipment ? profile.equipment.atkMultiplier * (1 + profile.equipment.dmgBonusPct) : 1.0;
    const techMult = profile.techniqueSkill ? profile.techniqueSkill.passiveMultiplier * profile.techniqueSkill.activeSkillDpsMultiplier : 1.0;
    const legacyMult = profile.legacyAscension ? profile.legacyAscension.dmgMultiplier : 1.0;

    const trace = computeV13CombatDamage({
      dLegacy: (baseLegacyDps * equipMult * techMult * legacyMult) / NORMALIZATION_DIVISOR,
      mDao: daoEval.mDao,
      mFusion: fusionEval.mFusion,
      mDomain: domainHook.damageMultiplier,
      mRule,
      mPhase,
      hastePct: daoEval.hastePct,
      chaseBonusRatio: daoEval.chaseBonusRatio + fusionEval.chaseBonus,
      currentTargetHp: bossHp,
      phaseBoundaryHp: boundaryHp,
    });

    if (!trace.isFiniteSafe) finiteSafe = false;
    minAttackIntervalObserved = Math.min(minAttackIntervalObserved, trace.effectiveAttackIntervalSec);

    // 1-second tick DPS = totalHitDamage / effectiveAttackIntervalSec, phase-clamped strictly
    const rawTickDmg = (trace.dFinal + trace.chaseBonusDamage) / trace.effectiveAttackIntervalSec;
    peakEffectiveDps = Math.max(peakEffectiveDps, rawTickDmg);
    const clamped = applyPhaseClampedDamage(bossHp, boundaryHp, rawTickDmg);
    bossHp = clamped.remainingHp;

    // Boss heal (suppressed by Death Dao up to 30% cap)
    if (bossHp > boundaryHp && effectiveHealPerSec > 0) {
      const effectiveHeal = effectiveHealPerSec * (1 - daoEval.healSuppressionPct);
      bossHp = Math.min(maxHp, bossHp + effectiveHeal);
    }

    // Phase transition check (strictly one phase at a time, zero phase skipping)
    if (clamped.phaseBoundaryReached && currentPhaseIdx < boss.runtimePhases.length - 1) {
      currentPhaseIdx++;
      phasesTriggered++;
      const nextMech = overrideMechSec ?? boss.runtimePhases[currentPhaseIdx].mechSec;
      mechLockRemaining = Math.min(Math.round(nextMech), 12);
    }

    // Boss incoming damage vs player mitigation + Life Dao regen
    const totalDR = Math.min(
      0.75,
      daoEval.damageReductionPct +
        fusionEval.mitigationBonus +
        (profile.equipment?.dmgReductionPct ?? 0) +
        (profile.legacyAscension?.mitigationBonusPct ?? 0)
    );
    const defFactor = profile.def / (profile.def + boss.atk * 0.65);
    const incomingDmg = Math.max(0, boss.atk * (1 - defFactor) * (1 - totalDR) * 0.045);
    playerHp = Math.max(0, playerHp - incomingDmg);
    if (playerHp <= 0 && daoEval.lethalSaveBarrierAvailable && !lethalSaveUsed) {
      lethalSaveUsed = true;
      playerHp = playerMaxHp * 0.35;
    }
    if (playerHp > 0 && daoEval.lifeRegenPerSecPct > 0) {
      playerHp = Math.min(playerMaxHp, playerHp + playerMaxHp * daoEval.lifeRegenPerSecPct);
    }
    if (counterExposeRemaining > 0) counterExposeRemaining--;
  }

  const victory = bossHp <= 1e-6 && playerHp > 0;
  return {
    bossId: boss.id,
    bossName: boss.name,
    category: boss.category,
    victory,
    ttkSec: sec,
    targetMinSec: boss.targetMin,
    targetMaxSec: boss.targetMax,
    withinTargetWindow: victory && sec >= boss.targetMin * 0.7 && sec <= boss.targetMax * 1.3,
    phasesTotal: boss.runtimePhases.length,
    phasesTriggered,
    phaseSkipped: false,
    countersExecuted,
    playerSurvived: playerHp > 0,
    remainingBossHpRatio: Math.max(0, bossHp / maxHp),
    remainingPlayerHpRatio: Math.max(0, playerHp / playerMaxHp),
    hpMultiplierApplied: hpMult,
    peakEffectiveDps,
    minAttackIntervalObserved,
    finiteSafe,
    activeDamageTimeSec,
    mechanismWaitTimeSec,
    phaseTransitionTimeSec,
    deathReason: victory ? null : playerHp <= 0 ? 'PLAYER_HP_DEPLETED' : 'MAX_DURATION_REACHED',
    damageMultiplierTraceSample: lastMultSample,
  };
}
