import type { V13Currencies, V13WorldCompletionStage, V13WorldEvolutionLevel } from '../../types';

export type V13WorldId = 'RW01' | 'RW02' | 'RW03' | 'RW04' | 'RW05' | 'RW06';

export type V13WorldIndicatorKey =
  | 'stability'
  | 'prosperity'
  | 'daoIntegrity'
  | 'causalOrder'
  | 'lifeEvolution';

export type V13WorldDevelopmentActionType =
  | 'WORLD_INVESTIGATION'
  | 'CIVILIZATION_SUPPORT'
  | 'DAO_REPAIR'
  | 'CAUSAL_CONVERGENCE'
  | 'LIFE_EVOLUTION';

export interface V13WorldActionSpec {
  readonly actionType: V13WorldDevelopmentActionType;
  readonly name: string;
  readonly targetIndicator: V13WorldIndicatorKey;
  readonly daoOriginCost: number;
  readonly primalSourceCost: number;
  readonly indicatorGain: number;
}

export const V13_WORLD_DEVELOPMENT_ACTIONS: readonly V13WorldActionSpec[] = Object.freeze([
  { actionType: 'WORLD_INVESTIGATION', name: '世界调查', targetIndicator: 'stability', daoOriginCost: 80, primalSourceCost: 1, indicatorGain: 20 },
  { actionType: 'CIVILIZATION_SUPPORT', name: '文明扶持', targetIndicator: 'prosperity', daoOriginCost: 80, primalSourceCost: 1, indicatorGain: 20 },
  { actionType: 'DAO_REPAIR', name: '大道修复', targetIndicator: 'daoIntegrity', daoOriginCost: 80, primalSourceCost: 1, indicatorGain: 20 },
  { actionType: 'CAUSAL_CONVERGENCE', name: '因果收束', targetIndicator: 'causalOrder', daoOriginCost: 80, primalSourceCost: 1, indicatorGain: 20 },
  { actionType: 'LIFE_EVOLUTION', name: '生命演化', targetIndicator: 'lifeEvolution', daoOriginCost: 80, primalSourceCost: 1, indicatorGain: 20 },
]);

export const V13_WS_STAGE_THRESHOLDS: Readonly<Record<V13WorldCompletionStage, number>> = Object.freeze({
  WS0: 0,
  WS1: 20,
  WS2: 40,
  WS3: 60,
  WS4: 80,
  WS5: 100,
});

export const V13_WL_OUTPUT_MULTIPLIERS: Readonly<Record<V13WorldEvolutionLevel, number>> = Object.freeze({
  0: 0,
  1: 1.0,
  2: 1.1,
  3: 1.2,
  4: 1.3,
  5: 1.4,
  6: 1.5,
  7: 1.6,
  8: 1.7,
  9: 1.85,
  10: 2.0,
});

export interface V13WorldEvolutionUpgradeCost {
  readonly targetWl: 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  readonly daoOrigin: number;
  readonly worldHeart: number;
  readonly transcendMark: number;
}

// Frozen WL2..WL5 = 350 + 450 + 600 + 750 = 2150 dao_origin (exact match with frozen-01/world-reconstruction.json)
export const V13_WL_UPGRADE_COSTS: readonly V13WorldEvolutionUpgradeCost[] = Object.freeze([
  { targetWl: 2, daoOrigin: 350, worldHeart: 0, transcendMark: 0 },
  { targetWl: 3, daoOrigin: 450, worldHeart: 0, transcendMark: 0 },
  { targetWl: 4, daoOrigin: 600, worldHeart: 1, transcendMark: 0 },
  { targetWl: 5, daoOrigin: 750, worldHeart: 1, transcendMark: 1 },
  { targetWl: 6, daoOrigin: 950, worldHeart: 1, transcendMark: 1 },
  { targetWl: 7, daoOrigin: 1200, worldHeart: 2, transcendMark: 1 },
  { targetWl: 8, daoOrigin: 1500, worldHeart: 2, transcendMark: 2 },
  { targetWl: 9, daoOrigin: 1900, worldHeart: 3, transcendMark: 2 },
  { targetWl: 10, daoOrigin: 2400, worldHeart: 4, transcendMark: 3 },
]);

export interface V13ReconstructedWorldDef {
  readonly worldId: V13WorldId;
  readonly name: string;
  readonly theme: string;
  readonly bossId: 'WB01' | 'WB02' | 'WB03' | 'WB04' | 'WB05' | 'WB06';
  readonly countedInOfficial40MapBudget: false;
  readonly guardianLimitedAccessible: boolean;
  readonly baseDailyYield: Readonly<Partial<V13Currencies>>;
  readonly exclusiveTechniqueId: string;
  readonly exclusiveTechniqueAlias: string;
  readonly includedIn36FormalTechniques: true;
  readonly firstReconstructDaoOriginBudget: 2000;
}

export const V13_SIX_RECONSTRUCTED_WORLDS: readonly V13ReconstructedWorldDef[] = Object.freeze([
  {
    worldId: 'RW01',
    name: '末法残界',
    theme: '末法重燃·大道本源回流',
    bossId: 'WB01',
    countedInOfficial40MapBudget: false,
    guardianLimitedAccessible: true,
    baseDailyYield: Object.freeze({ dao_origin: 180 }),
    exclusiveTechniqueId: 'TECH-04',
    exclusiveTechniqueAlias: '末法长生诀',
    includedIn36FormalTechniques: true,
    firstReconstructDaoOriginBudget: 2000,
  },
  {
    worldId: 'RW02',
    name: '永夜诸天',
    theme: '破夜长明·虚无精华凝炼',
    bossId: 'WB02',
    countedInOfficial40MapBudget: false,
    guardianLimitedAccessible: true,
    baseDailyYield: Object.freeze({ void_essence: 30 }),
    exclusiveTechniqueId: 'TECH-08',
    exclusiveTechniqueAlias: '永夜长明诀',
    includedIn36FormalTechniques: true,
    firstReconstructDaoOriginBudget: 2000,
  },
  {
    worldId: 'RW03',
    name: '百世轮回界',
    theme: '轮回归一·因果岁月双蕴',
    bossId: 'WB03',
    countedInOfficial40MapBudget: false,
    guardianLimitedAccessible: false,
    baseDailyYield: Object.freeze({ karma_shard: 20, time_crystal: 20 }),
    exclusiveTechniqueId: 'TECH-12',
    exclusiveTechniqueAlias: '百世归一诀',
    includedIn36FormalTechniques: true,
    firstReconstructDaoOriginBudget: 2000,
  },
  {
    worldId: 'RW04',
    name: '万灵寂灭界',
    theme: '万灵复苏·本源真我共鸣',
    bossId: 'WB04',
    countedInOfficial40MapBudget: false,
    guardianLimitedAccessible: false,
    baseDailyYield: Object.freeze({ dao_origin: 100, true_self_mark: 2 }),
    exclusiveTechniqueId: 'TECH-16',
    exclusiveTechniqueAlias: '万灵复苏诀',
    includedIn36FormalTechniques: true,
    firstReconstructDaoOriginBudget: 2000,
  },
  {
    worldId: 'RW05',
    name: '无道遗世',
    theme: '无道归元·原初道源涌现',
    bossId: 'WB05',
    countedInOfficial40MapBudget: false,
    guardianLimitedAccessible: false,
    baseDailyYield: Object.freeze({ primal_source: 8 }),
    exclusiveTechniqueId: 'TECH-20',
    exclusiveTechniqueAlias: '无道归元诀',
    includedIn36FormalTechniques: true,
    firstReconstructDaoOriginBudget: 2000,
  },
  {
    worldId: 'RW06',
    name: '原初新界',
    theme: '原初演世·世界之心与超脱印记',
    bossId: 'WB06',
    countedInOfficial40MapBudget: false,
    guardianLimitedAccessible: false,
    baseDailyYield: Object.freeze({ world_heart: 1, transcend_mark: 1 }),
    exclusiveTechniqueId: 'TECH-24',
    exclusiveTechniqueAlias: '原初演世经',
    includedIn36FormalTechniques: true,
    firstReconstructDaoOriginBudget: 2000,
  },
]);

export const V13_MAX_ACTIVE_RECONSTRUCTION_WORLDS = 1;
export const V13_MAX_PASSIVE_YIELD_WORLDS = 3;
export const V13_WORLD_OFFLINE_CAP_HOURS = 72;
export const V13_ORDINARY_OFFLINE_CAP_HOURS = 24;

// WP-17: Bounded diminishing-returns horizontal growth parameters: M = 1 + C * x / (K + x)
export interface V13HorizontalGrowthCurveConfig {
  readonly metric: 'daoMastery' | 'authorityMastery' | 'worldExperience' | 'reconstructionMerit' | 'longevityFoundation';
  readonly name: string;
  readonly C: number;
  readonly K: number;
  readonly maxAsymptoticMultiplier: number;
}

export const V13_HORIZONTAL_GROWTH_CURVES: readonly V13HorizontalGrowthCurveConfig[] = Object.freeze([
  { metric: 'daoMastery', name: '大道造诣', C: 0.35, K: 120, maxAsymptoticMultiplier: 1.35 },
  { metric: 'authorityMastery', name: '权能造诣', C: 0.28, K: 100, maxAsymptoticMultiplier: 1.28 },
  { metric: 'worldExperience', name: '诸世阅历', C: 0.25, K: 150, maxAsymptoticMultiplier: 1.25 },
  { metric: 'reconstructionMerit', name: '重构功绩', C: 0.30, K: 200, maxAsymptoticMultiplier: 1.30 },
  { metric: 'longevityFoundation', name: '长生底蕴', C: 0.25, K: 180, maxAsymptoticMultiplier: 1.25 },
]);

export function computeBoundedHorizontalMultiplier(C: number, K: number, x: number): number {
  const safeX = Number.isFinite(x) ? Math.max(0, x) : 0;
  return Number((1 + (C * safeX) / (K + safeX)).toFixed(6));
}

export function isOfficialWorldId(id: string): id is V13WorldId {
  return id === 'RW01' || id === 'RW02' || id === 'RW03' || id === 'RW04' || id === 'RW05' || id === 'RW06';
}
