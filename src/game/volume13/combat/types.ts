/**
 * Stage XIII-IMPL-3 WP-01: Volume 13 Combat Kernel Types & Contracts.
 * Modular, pure-TypeScript combat state and trace definitions.
 * Zero runtime imports from docs/ or legacy giant files.
 */

import type {
  V13AuthorityLevel,
  V13DaoLevel,
  V13FusionResearchTier,
  V13RealmStage,
} from '../types';
import type { V13OfficialAutoAuthorityStrategyId } from '../domain/authority/combatContract';
import type { V13DomainCombatHook, V13OfficialDomainId } from './domainHook';

export const V13_COMBAT_CONSTANTS = Object.freeze({
  MIN_ATTACK_INTERVAL_SEC: 0.35,
  BASE_ATTACK_INTERVAL_SEC: 1.0,
  DEATH_DAO_EXECUTE_HP_THRESHOLD: 0.25,
  DEATH_DAO_EXECUTE_BONUS_PCT: 0.25,
  DEATH_DAO_HEAL_SUPPRESSION_CAP: 0.30,
  PRIMARY_DAO_EFFECTIVENESS: 1.0,
  SECONDARY_DAO_EFFECTIVENESS: 0.35,
  MAX_CHASE_BONUS_RATIO: 1.25,
  MAX_CDR_RATIO: 0.45,
  MAX_DAMAGE_REDUCTION_RATIO: 0.75,
});

export interface V13CombatMultiplierTrace {
  readonly dLegacy: number;
  readonly mDao: number;
  readonly mFusion: number;
  readonly mDomain: number;
  readonly mRule: number;
  readonly mPhase: number;
  readonly dFinal: number;
  readonly chaseBonusDamage: number;
  readonly totalHitDamage: number;
  readonly effectiveAttackIntervalSec: number;
  readonly chaseRecursionDepth: 0;
  readonly isFiniteSafe: boolean;
  readonly phaseCapApplied: boolean;
  readonly realmMultiplierAppliedOnce: true;
  readonly v12BaseAppliedOnce: true;
}

export interface V13CombatEquipmentContribution {
  readonly atkMultiplier: number;
  readonly hpMultiplier: number;
  readonly defMultiplier: number;
  readonly critDmgBonus: number;
  readonly dmgBonusPct: number;
  readonly dmgReductionPct: number;
  readonly activeRingCount: number;
  readonly activeRingSpecialResonanceCount: number;
  readonly setBonusesActive: readonly string[];
}

export interface V13CombatTechniqueSkillContribution {
  readonly passiveMultiplier: number;
  readonly activeSkillDpsMultiplier: number;
  readonly cdrBonusPct: number;
  readonly survivalBonusPct: number;
  readonly counterWindowBonusPct: number;
}

export interface V13CombatLegacyAscensionContribution {
  readonly activeCount: number;
  readonly dmgMultiplier: number;
  readonly mitigationBonusPct: number;
  readonly counterSpiritBonus: number;
}

export interface V13CombatPlayerProfile {
  readonly realmStage: V13RealmStage;
  readonly baseLegacyDps: number;
  readonly maxHp: number;
  readonly def: number;
  readonly primaryDaoId: string;
  readonly secondaryDaoIds: readonly [string, string];
  readonly daoLevels: Readonly<Record<string, V13DaoLevel>>;
  readonly equippedFusionIds: readonly string[];
  readonly fusionResearchTiers: Readonly<Record<string, V13FusionResearchTier>>;
  readonly authorityLevels: Readonly<Record<string, V13AuthorityLevel>>;
  readonly autoAuthorityStrategyId: V13OfficialAutoAuthorityStrategyId;
  readonly activeDomainId: V13OfficialDomainId | null;
  readonly buildPresetId?: string;
  readonly equipment?: V13CombatEquipmentContribution;
  readonly techniqueSkill?: V13CombatTechniqueSkillContribution;
  readonly legacyAscension?: V13CombatLegacyAscensionContribution;
}

export interface V13CombatTickContext {
  readonly elapsedSec: number;
  readonly tickSec: number;
  readonly playerHpRatio: number;
  readonly targetHpRatio: number;
  readonly targetCurrentHp: number;
  readonly targetMaxHp: number;
  readonly targetPhaseIndex: number;
  readonly targetPhaseBoundaryHp: number;
  readonly targetActiveRuleWindow: boolean;
  readonly targetCounterExposed: boolean;
  readonly targetShieldActive: boolean;
  readonly spiritCurrent: number;
  readonly spiritMax: number;
  readonly isCritHit: boolean;
  readonly combatStacks: number;
  readonly targetRuleSuppressionMult: number;
  readonly targetPhaseMult: number;
  readonly domainHook?: V13DomainCombatHook;
}

export interface V13PhaseClampedDamageResult {
  readonly requestedDamage: number;
  readonly appliedDamage: number;
  readonly remainingHp: number;
  readonly phaseBoundaryReached: boolean;
  readonly phaseSkipped: false;
}
