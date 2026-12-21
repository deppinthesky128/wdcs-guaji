/**
 * Stage XIII-IMPL-3 WP-06: Six Official Build Presets Combat Differentiation & Profile Builder.
 * Builds combat profiles for BP-01..BP-06 with distinct DPS, survival, chase, CDR, and counter profiles.
 */

import { V13_OFFICIAL_BUILD_PRESETS, type V13OfficialBuildPreset } from '../domain/loadout/buildPresets';
import type { V13OfficialAutoAuthorityStrategyId } from '../domain/authority/combatContract';
import type { V13AuthorityLevel, V13DaoLevel, V13FusionResearchTier, V13RealmStage } from '../types';
import { evaluateV13DaoCombatEffects } from './daoCombat';
import { evaluateActiveFusionsCombat } from './fusionCombat';
import { computeV13CombatDamage } from './damageEngine';
import type { V13CombatPlayerProfile } from './types';

export interface V13BuildCombatProfileSpec {
  readonly presetId: string;
  readonly name: string;
  readonly archetype: string;
  readonly defaultAutoStrategy: V13OfficialAutoAuthorityStrategyId;
  readonly recommendedAdvancedFusionId: string;
  readonly recommendedBasicFusionIds: readonly [string, string];
  readonly buildPassiveDmgBias: number;
  readonly buildSurvivalBias: number;
  readonly buildCounterBias: number;
}

export const V13_SIX_BUILD_COMBAT_SPECS: readonly V13BuildCombatProfileSpec[] = Object.freeze([
  {
    presetId: 'BP-01',
    name: '独断万古',
    archetype: '极致爆发流',
    defaultAutoStrategy: 'EXTREME_OFFENSE',
    recommendedAdvancedFusionId: 'FUS-A01',
    recommendedBasicFusionIds: ['FUS-B02', 'FUS-B04'],
    buildPassiveDmgBias: 1.07,
    buildSurvivalBias: 0.94,
    buildCounterBias: 1.00,
  },
  {
    presetId: 'BP-02',
    name: '万古长生',
    archetype: '永恒续航流',
    defaultAutoStrategy: 'ETERNAL_DEFENSE',
    recommendedAdvancedFusionId: 'FUS-A02',
    recommendedBasicFusionIds: ['FUS-B13', 'FUS-B10'],
    buildPassiveDmgBias: 0.94,
    buildSurvivalBias: 1.24,
    buildCounterBias: 1.02,
  },
  {
    presetId: 'BP-03',
    name: '诸世归墟',
    archetype: '破规则斩杀流',
    defaultAutoStrategy: 'SMART_BALANCED',
    recommendedAdvancedFusionId: 'FUS-A03',
    recommendedBasicFusionIds: ['FUS-B20', 'FUS-B19'],
    buildPassiveDmgBias: 1.05,
    buildSurvivalBias: 0.98,
    buildCounterBias: 1.08,
  },
  {
    presetId: 'BP-04',
    name: '古今无界',
    archetype: '急速追击流',
    defaultAutoStrategy: 'TIME_STABILITY',
    recommendedAdvancedFusionId: 'FUS-A04',
    recommendedBasicFusionIds: ['FUS-B22', 'FUS-B23'],
    buildPassiveDmgBias: 1.02,
    buildSurvivalBias: 1.02,
    buildCounterBias: 1.06,
  },
  {
    presetId: 'BP-05',
    name: '真我永恒',
    archetype: '因果反制流',
    defaultAutoStrategy: 'CAUSAL_COUNTER',
    recommendedAdvancedFusionId: 'FUS-A05',
    recommendedBasicFusionIds: ['FUS-B12', 'FUS-B31'],
    buildPassiveDmgBias: 0.99,
    buildSurvivalBias: 1.14,
    buildCounterBias: 1.18,
  },
  {
    presetId: 'BP-06',
    name: '万道归一',
    archetype: '全能均衡流',
    defaultAutoStrategy: 'SMART_BALANCED',
    recommendedAdvancedFusionId: 'FUS-A12',
    recommendedBasicFusionIds: ['FUS-B36', 'FUS-B35'],
    buildPassiveDmgBias: 1.03,
    buildSurvivalBias: 1.08,
    buildCounterBias: 1.10,
  },
]);

export const V13_BUILD_COMBAT_SPEC_MAP: Readonly<Record<string, V13BuildCombatProfileSpec>> =
  Object.freeze(Object.fromEntries(V13_SIX_BUILD_COMBAT_SPECS.map((s) => [s.presetId, s])));

export function buildV13CombatProfileForPreset(
  presetId: string,
  opts: {
    realmStage: V13RealmStage;
    baseLegacyDps: number;
    maxHp: number;
    def: number;
    daoLevel: V13DaoLevel;
    fusionTier: V13FusionResearchTier;
    authorityLevel: V13AuthorityLevel;
  }
): V13CombatPlayerProfile {
  const preset: V13OfficialBuildPreset =
    V13_OFFICIAL_BUILD_PRESETS.find((p) => p.presetId === presetId) ?? V13_OFFICIAL_BUILD_PRESETS[0];
  const spec = V13_BUILD_COMBAT_SPEC_MAP[preset.presetId] ?? V13_SIX_BUILD_COMBAT_SPECS[0];

  const daoLevels: Record<string, V13DaoLevel> = {};
  for (let i = 1; i <= 9; i++) {
    daoLevels[`DAO-0${i}`] = opts.daoLevel;
  }
  const equippedFusionIds = [
    ...spec.recommendedBasicFusionIds,
    ...(opts.fusionTier >= 2 ? [spec.recommendedAdvancedFusionId] : []),
  ];
  const fusionResearchTiers: Record<string, V13FusionResearchTier> = {};
  for (const fid of equippedFusionIds) {
    fusionResearchTiers[fid] = opts.fusionTier;
  }
  const authorityLevels: Record<string, V13AuthorityLevel> = {};
  for (let i = 1; i <= 7; i++) {
    authorityLevels[`AUTH-0${i}`] = opts.authorityLevel;
  }

  return {
    realmStage: opts.realmStage,
    baseLegacyDps: opts.baseLegacyDps,
    maxHp: opts.maxHp * spec.buildSurvivalBias,
    def: opts.def,
    primaryDaoId: preset.primaryDaoId,
    secondaryDaoIds: preset.secondaryDaoIds,
    daoLevels,
    equippedFusionIds,
    fusionResearchTiers,
    authorityLevels,
    autoAuthorityStrategyId: spec.defaultAutoStrategy,
    activeDomainId: null,
    buildPresetId: preset.presetId,
  };
}

export function evaluateBuildCombatSnapshot(profile: V13CombatPlayerProfile) {
  const spec = profile.buildPresetId ? V13_BUILD_COMBAT_SPEC_MAP[profile.buildPresetId] : undefined;
  const ctx = {
    targetHpRatio: 0.22,
    targetCounterExposed: true,
    combatStacks: 6,
    targetActiveRuleWindow: true,
    isCritHit: true,
    targetShieldActive: false,
    spiritCurrent: 60,
    spiritMax: 100,
    targetPhaseIndex: 2,
    playerHpRatio: 0.7,
  };
  const daoEval = evaluateV13DaoCombatEffects(profile, ctx);
  const fusionEval = evaluateActiveFusionsCombat(profile.equippedFusionIds, profile.fusionResearchTiers, ctx);
  const trace = computeV13CombatDamage({
    dLegacy: profile.baseLegacyDps * (spec?.buildPassiveDmgBias ?? 1),
    mDao: daoEval.mDao,
    mFusion: fusionEval.mFusion,
    mDomain: 1.0,
    mRule: 1.0 + daoEval.ruleShredPct + fusionEval.ruleShredBonus,
    mPhase: 1.0,
    hastePct: daoEval.hastePct,
    chaseBonusRatio: daoEval.chaseBonusRatio + fusionEval.chaseBonus,
  });
  const effectiveDps = trace.totalHitDamage / trace.effectiveAttackIntervalSec;
  return {
    presetId: profile.buildPresetId ?? 'CUSTOM',
    archetype: spec?.archetype ?? '自定义',
    effectiveDps,
    mDao: daoEval.mDao,
    mFusion: fusionEval.mFusion,
    effectiveAttackIntervalSec: trace.effectiveAttackIntervalSec,
    chaseBonusRatio: daoEval.chaseBonusRatio + fusionEval.chaseBonus,
    damageReductionPct: daoEval.damageReductionPct + fusionEval.mitigationBonus,
    counterAmplifyPct: daoEval.counterAmplifyPct,
    deathExecuteTriggered: daoEval.deathExecuteTriggered,
  };
}
