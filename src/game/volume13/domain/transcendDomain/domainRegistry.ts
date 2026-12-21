import type { V13DomainLevel } from '../../types';
import type { V13OfficialDomainId } from '../../combat/domainHook';

export interface V13TranscendDomainLevelEffect {
  readonly level: V13DomainLevel;
  readonly damageMultiplier: number;
  readonly mitigationMultiplier: number;
  readonly ruleAdaptBonus: number;
  readonly shieldSuppressionPct: number;
  readonly regenPctPerSec: number;
}

export interface V13TranscendDomainUpgradeCost {
  readonly targetLevel: 1 | 2 | 3 | 4 | 5;
  readonly daoOrigin: number;
  readonly voidEssence: number;
  readonly worldHeart: number;
  readonly transcendMark: number;
}

export interface V13TranscendDomainDef {
  readonly domainId: V13OfficialDomainId;
  readonly name: string;
  readonly roleFocus: string;
  readonly unlockStage: 'T12';
  readonly levelEffects: Readonly<Record<V13DomainLevel, V13TranscendDomainLevelEffect>>;
}

export const V13_DOMAIN_UPGRADE_COSTS: readonly V13TranscendDomainUpgradeCost[] = Object.freeze([
  { targetLevel: 1, daoOrigin: 400, voidEssence: 10, worldHeart: 0, transcendMark: 1 },
  { targetLevel: 2, daoOrigin: 600, voidEssence: 15, worldHeart: 0, transcendMark: 1 },
  { targetLevel: 3, daoOrigin: 900, voidEssence: 20, worldHeart: 1, transcendMark: 2 },
  { targetLevel: 4, daoOrigin: 1200, voidEssence: 30, worldHeart: 1, transcendMark: 2 },
  { targetLevel: 5, daoOrigin: 1600, voidEssence: 45, worldHeart: 2, transcendMark: 3 },
]);

export const V13_THREE_TRANSCEND_DOMAINS: readonly V13TranscendDomainDef[] = Object.freeze([
  {
    domainId: 'DOM-01',
    name: '万道归墟',
    roleFocus: '攻伐、规则破灭与护盾压制',
    unlockStage: 'T12',
    levelEffects: Object.freeze<Record<V13DomainLevel, V13TranscendDomainLevelEffect>>({
      0: { level: 0, damageMultiplier: 1.0, mitigationMultiplier: 1.0, ruleAdaptBonus: 0, shieldSuppressionPct: 0, regenPctPerSec: 0 },
      1: { level: 1, damageMultiplier: 1.12, mitigationMultiplier: 0.98, ruleAdaptBonus: 0.04, shieldSuppressionPct: 0.08, regenPctPerSec: 0 },
      2: { level: 2, damageMultiplier: 1.18, mitigationMultiplier: 0.97, ruleAdaptBonus: 0.06, shieldSuppressionPct: 0.12, regenPctPerSec: 0 },
      3: { level: 3, damageMultiplier: 1.25, mitigationMultiplier: 0.96, ruleAdaptBonus: 0.09, shieldSuppressionPct: 0.16, regenPctPerSec: 0 },
      4: { level: 4, damageMultiplier: 1.32, mitigationMultiplier: 0.95, ruleAdaptBonus: 0.12, shieldSuppressionPct: 0.20, regenPctPerSec: 0 },
      5: { level: 5, damageMultiplier: 1.40, mitigationMultiplier: 0.94, ruleAdaptBonus: 0.15, shieldSuppressionPct: 0.25, regenPctPerSec: 0 },
    }),
  },
  {
    domainId: 'DOM-02',
    name: '永恒真我',
    roleFocus: '生存、恢复与真我稳定',
    unlockStage: 'T12',
    levelEffects: Object.freeze<Record<V13DomainLevel, V13TranscendDomainLevelEffect>>({
      0: { level: 0, damageMultiplier: 1.0, mitigationMultiplier: 1.0, ruleAdaptBonus: 0, shieldSuppressionPct: 0, regenPctPerSec: 0 },
      1: { level: 1, damageMultiplier: 1.05, mitigationMultiplier: 0.92, ruleAdaptBonus: 0.03, shieldSuppressionPct: 0.02, regenPctPerSec: 0.008 },
      2: { level: 2, damageMultiplier: 1.09, mitigationMultiplier: 0.89, ruleAdaptBonus: 0.05, shieldSuppressionPct: 0.04, regenPctPerSec: 0.012 },
      3: { level: 3, damageMultiplier: 1.13, mitigationMultiplier: 0.86, ruleAdaptBonus: 0.07, shieldSuppressionPct: 0.05, regenPctPerSec: 0.016 },
      4: { level: 4, damageMultiplier: 1.17, mitigationMultiplier: 0.83, ruleAdaptBonus: 0.09, shieldSuppressionPct: 0.07, regenPctPerSec: 0.020 },
      5: { level: 5, damageMultiplier: 1.22, mitigationMultiplier: 0.80, ruleAdaptBonus: 0.12, shieldSuppressionPct: 0.08, regenPctPerSec: 0.025 },
    }),
  },
  {
    domainId: 'DOM-03',
    name: '诸世无界',
    roleFocus: '空间、因果及规则适应',
    unlockStage: 'T12',
    levelEffects: Object.freeze<Record<V13DomainLevel, V13TranscendDomainLevelEffect>>({
      0: { level: 0, damageMultiplier: 1.0, mitigationMultiplier: 1.0, ruleAdaptBonus: 0, shieldSuppressionPct: 0, regenPctPerSec: 0 },
      1: { level: 1, damageMultiplier: 1.08, mitigationMultiplier: 0.95, ruleAdaptBonus: 0.08, shieldSuppressionPct: 0.05, regenPctPerSec: 0.003 },
      2: { level: 2, damageMultiplier: 1.13, mitigationMultiplier: 0.93, ruleAdaptBonus: 0.12, shieldSuppressionPct: 0.08, regenPctPerSec: 0.005 },
      3: { level: 3, damageMultiplier: 1.19, mitigationMultiplier: 0.91, ruleAdaptBonus: 0.16, shieldSuppressionPct: 0.10, regenPctPerSec: 0.007 },
      4: { level: 4, damageMultiplier: 1.25, mitigationMultiplier: 0.89, ruleAdaptBonus: 0.21, shieldSuppressionPct: 0.13, regenPctPerSec: 0.009 },
      5: { level: 5, damageMultiplier: 1.32, mitigationMultiplier: 0.87, ruleAdaptBonus: 0.26, shieldSuppressionPct: 0.16, regenPctPerSec: 0.012 },
    }),
  },
]);
