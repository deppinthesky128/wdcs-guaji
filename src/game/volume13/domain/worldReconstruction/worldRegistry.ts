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

// D122: World development actions retain all 25 steps, indicator progression, permissions, and WS5 Boss gate,
// with zero duplicate per-step dao_origin/primal_source charges (startup cost is paid once per world via frozen table).
export const V13_WORLD_DEVELOPMENT_ACTIONS: readonly V13WorldActionSpec[] = Object.freeze([
  { actionType: 'WORLD_INVESTIGATION', name: '世界调查', targetIndicator: 'stability', daoOriginCost: 0, primalSourceCost: 0, indicatorGain: 20 },
  { actionType: 'CIVILIZATION_SUPPORT', name: '文明扶持', targetIndicator: 'prosperity', daoOriginCost: 0, primalSourceCost: 0, indicatorGain: 20 },
  { actionType: 'DAO_REPAIR', name: '大道修复', targetIndicator: 'daoIntegrity', daoOriginCost: 0, primalSourceCost: 0, indicatorGain: 20 },
  { actionType: 'CAUSAL_CONVERGENCE', name: '因果收束', targetIndicator: 'causalOrder', daoOriginCost: 0, primalSourceCost: 0, indicatorGain: 20 },
  { actionType: 'LIFE_EVOLUTION', name: '生命演化', targetIndicator: 'lifeEvolution', daoOriginCost: 0, primalSourceCost: 0, indicatorGain: 20 },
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
  readonly worldId?: V13WorldId;
  readonly targetWl: 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  readonly daoOrigin: number;
  readonly primalSource: number;
  readonly timeCrystal: number;
  readonly karmaShard: number;
  readonly voidEssence: number;
  readonly trueSelfMark: number;
  readonly worldHeart: number;
  readonly transcendMark: number;
  readonly copperFee: number;
}

export interface V13WorldStartupFullCost {
  readonly worldId: V13WorldId;
  readonly currencies: Readonly<Partial<V13Currencies>>;
  readonly copperFee: number;
}

/**
 * D122: Frozen 6-world WS0..WS5 startup cost table (exact 9-resource sum:
 * 7600 / 300 / 80 / 120 / 250 / 40 / 7 / 8 / 95000).
 */
export const V13_FROZEN_WORLD_STARTUP_COSTS_9: Readonly<Record<V13WorldId, V13WorldStartupFullCost>> = Object.freeze({
  RW01: Object.freeze({
    worldId: 'RW01',
    currencies: Object.freeze({ dao_origin: 600, primal_source: 20 }),
    copperFee: 15000,
  }),
  RW02: Object.freeze({
    worldId: 'RW02',
    currencies: Object.freeze({ dao_origin: 800, primal_source: 30, void_essence: 100 }),
    copperFee: 10000,
  }),
  RW03: Object.freeze({
    worldId: 'RW03',
    currencies: Object.freeze({ dao_origin: 1000, primal_source: 40, time_crystal: 80, karma_shard: 120 }),
    copperFee: 12000,
  }),
  RW04: Object.freeze({
    worldId: 'RW04',
    currencies: Object.freeze({ dao_origin: 1200, primal_source: 50, true_self_mark: 15, world_heart: 1 }),
    copperFee: 13000,
  }),
  RW05: Object.freeze({
    worldId: 'RW05',
    currencies: Object.freeze({ dao_origin: 1500, primal_source: 60, void_essence: 150, world_heart: 2 }),
    copperFee: 18000,
  }),
  RW06: Object.freeze({
    worldId: 'RW06',
    currencies: Object.freeze({ dao_origin: 2500, primal_source: 100, true_self_mark: 25, world_heart: 4, transcend_mark: 8 }),
    copperFee: 27000,
  }),
});

/**
 * D123: Deterministic 54-row world evolution cost table (6 worlds × WL2..WL10).
 * Simultaneously satisfies:
 * - C_DEEP_3W_WL5 (RW01/RW05/RW06 WL2..WL5, 12 rows): 6450 / 168 / 30 / 30 / 60 / 12 / 3 / 6 / 60000
 * - C_FULL_WL_REM (remaining 42 rows): 55950 / 1452 / 50 / 90 / 240 / 38 / 9 / 18 / 180000
 * - 6-world WL2..WL10 total (54 rows): 62400 / 1620 / 80 / 120 / 300 / 50 / 12 / 24 / 240000
 */
export const V13_DEEP_CORE_THREE_WORLDS: readonly V13WorldId[] = Object.freeze(['RW01', 'RW05', 'RW06']);

function buildWorldEvolutionRows(worldId: V13WorldId): readonly V13WorldEvolutionUpgradeCost[] {
  const isCore3 = worldId === 'RW01' || worldId === 'RW05' || worldId === 'RW06';
  const tc25: readonly [number, number, number, number] = isCore3 ? [0, 2, 3, 5] : [0, 1, 2, 2];
  const tc610: readonly [number, number, number, number, number] = worldId === 'RW06' ? [1, 1, 1, 1, 1] : [1, 1, 1, 1, 2];
  const tsm610: readonly [number, number, number, number, number] =
    worldId === 'RW05' || worldId === 'RW06' ? [1, 1, 1, 1, 1] : [0, 1, 1, 1, 1];

  return Object.freeze([
    { worldId, targetWl: 2, daoOrigin: 350, primalSource: 10, timeCrystal: tc25[0], karmaShard: 0, voidEssence: 2, trueSelfMark: 0, worldHeart: 0, transcendMark: 0, copperFee: 3000 },
    { worldId, targetWl: 3, daoOrigin: 450, primalSource: 12, timeCrystal: tc25[1], karmaShard: 2, voidEssence: 4, trueSelfMark: 1, worldHeart: 0, transcendMark: 0, copperFee: 4000 },
    { worldId, targetWl: 4, daoOrigin: 600, primalSource: 16, timeCrystal: tc25[2], karmaShard: 3, voidEssence: 6, trueSelfMark: 1, worldHeart: 0, transcendMark: 1, copperFee: 6000 },
    { worldId, targetWl: 5, daoOrigin: 750, primalSource: 18, timeCrystal: tc25[3], karmaShard: 5, voidEssence: 8, trueSelfMark: 2, worldHeart: 1, transcendMark: 1, copperFee: 7000 },
    { worldId, targetWl: 6, daoOrigin: 950, primalSource: 26, timeCrystal: tc610[0], karmaShard: 1, voidEssence: 4, trueSelfMark: tsm610[0], worldHeart: 0, transcendMark: 0, copperFee: 3000 },
    { worldId, targetWl: 7, daoOrigin: 1250, primalSource: 34, timeCrystal: tc610[1], karmaShard: 1, voidEssence: 5, trueSelfMark: tsm610[1], worldHeart: 0, transcendMark: 0, copperFee: 3500 },
    { worldId, targetWl: 8, daoOrigin: 1600, primalSource: 42, timeCrystal: tc610[2], karmaShard: 2, voidEssence: 6, trueSelfMark: tsm610[2], worldHeart: 0, transcendMark: 1, copperFee: 4000 },
    { worldId, targetWl: 9, daoOrigin: 2000, primalSource: 50, timeCrystal: tc610[3], karmaShard: 3, voidEssence: 7, trueSelfMark: tsm610[3], worldHeart: 0, transcendMark: 0, copperFee: 4500 },
    { worldId, targetWl: 10, daoOrigin: 2450, primalSource: 62, timeCrystal: tc610[4], karmaShard: 3, voidEssence: 8, trueSelfMark: tsm610[4], worldHeart: 1, transcendMark: 1, copperFee: 5000 },
  ]);
}

export const V13_WORLD_EVOLUTION_54_COSTS: readonly V13WorldEvolutionUpgradeCost[] = Object.freeze([
  ...buildWorldEvolutionRows('RW01'),
  ...buildWorldEvolutionRows('RW02'),
  ...buildWorldEvolutionRows('RW03'),
  ...buildWorldEvolutionRows('RW04'),
  ...buildWorldEvolutionRows('RW05'),
  ...buildWorldEvolutionRows('RW06'),
]);

export function getWorldEvolutionUpgradeCost(
  worldId: V13WorldId,
  targetWl: 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10
): V13WorldEvolutionUpgradeCost {
  const row = V13_WORLD_EVOLUTION_54_COSTS.find((r) => r.worldId === worldId && r.targetWl === targetWl);
  if (!row) {
    throw new Error(`Missing D123 evolution cost row for ${worldId} WL${targetWl}`);
  }
  return row;
}

// Backward-compatible 9-row export (RW01 schedule); production evolution uses getWorldEvolutionUpgradeCost(worldId, targetWl)
export const V13_WL_UPGRADE_COSTS: readonly V13WorldEvolutionUpgradeCost[] = Object.freeze(
  buildWorldEvolutionRows('RW01')
);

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
