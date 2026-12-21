import type { V13Currencies, V13PermissionLevel, V13RealmStage } from '../types';

/**
 * Nominal DaoExp conversion factor: 1 nominal hour = 1,000,000 DaoExp units (exact BigInt).
 * Total T01..T12 nominal hours = 720h = 720,000,000 DaoExp units (never real-time countdown).
 */
export const V13_DAO_EXP_PER_NOMINAL_HOUR = 1_000_000n;
export const V13_TOTAL_NOMINAL_EXP_HOURS = 720 as const;
export const V13_PRE_T12_MAX_DAO_FRUIT = 285 as const;
export const V13_POST_T12_MAX_DAO_FRUIT = 300 as const;
export const V13_T12_BREAKTHROUGH_DAO_FRUIT_GRANT = 15 as const;
export const V13_MAIN_OFFLINE_CAP_MS = 24 * 60 * 60 * 1000; // 24h unchanged host cap

export interface V13StageConfig {
  readonly stage: V13RealmStage;
  readonly index: number;
  readonly name: string;
  readonly mapPrereq: string;
  readonly requiredPermission: V13PermissionLevel;
  readonly daoFruitRequired: number;
  readonly expHours: number;
  readonly daoExpRequired: string; // BigInt string
  /** Authoritative WP-03 GPT ruling multipliers (Priority 1 over earlier R2 table) */
  readonly atkMult: number;
  readonly defMult: number;
  readonly hpMult: number;
  readonly costs: Partial<V13Currencies>;
  readonly copperFee: number;
  readonly txEventId: string;
}

/**
 * Authoritative T00..T12 stage progression table (Stage XIII-IMPL-1).
 * Multipliers follow latest GPT ruling in Stage XIII-IMPL-1 WP-03:
 * - ATK: [1, 1.6, 2.5, 4, 6.5, 10.5, 17, 27, 43, 68, 110, 180, 500]
 * - DEF: [1, 1.5, 2.2, 3.4, 5.4, 8.5, 13.5, 21, 33, 52, 82, 130, 360]
 * - HP:  [1, 1.7, 2.7, 4.3, 7, 11.5, 18.5, 30, 48, 76, 120, 200, 550]
 * Resource & copper costs follow frozen economic-events-ledger-r2.csv (sum: primal_source=572, dao_origin=8490).
 */
export const V13_STAGE_CONFIGS: readonly V13StageConfig[] = [
  {
    stage: 'T00', index: 0, name: '祭道稳固', mapPrereq: 'V12毕业', requiredPermission: 'Q0',
    daoFruitRequired: 0, expHours: 0, daoExpRequired: '0',
    atkMult: 1, defMult: 1, hpMult: 1,
    costs: {}, copperFee: 0, txEventId: 'C_ENTRY_T00',
  },
  {
    stage: 'T01', index: 1, name: '祭道圆满', mapPrereq: 'XIII-04', requiredPermission: 'Q1',
    daoFruitRequired: 24, expHours: 18, daoExpRequired: (18n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 1.6, defMult: 1.5, hpMult: 1.7,
    costs: { dao_origin: 120, primal_source: 12 }, copperFee: 3000, txEventId: 'C_BT_T01',
  },
  {
    stage: 'T02', index: 2, name: '超脱一重·斩道', mapPrereq: 'XIII-08', requiredPermission: 'Q3',
    daoFruitRequired: 48, expHours: 36, daoExpRequired: (36n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 2.5, defMult: 2.2, hpMult: 2.7,
    costs: { dao_origin: 180, primal_source: 16, time_crystal: 30 }, copperFee: 4000, txEventId: 'C_BT_T02',
  },
  {
    stage: 'T03', index: 3, name: '超脱二重·断因', mapPrereq: 'XIII-12', requiredPermission: 'Q5',
    daoFruitRequired: 72, expHours: 48, daoExpRequired: (48n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 4, defMult: 3.4, hpMult: 4.3,
    costs: { dao_origin: 240, primal_source: 20, karma_shard: 40 }, copperFee: 5000, txEventId: 'C_BT_T03',
  },
  {
    stage: 'T04', index: 4, name: '超脱三重·逆岁', mapPrereq: 'XIII-12后置', requiredPermission: 'Q5',
    daoFruitRequired: 90, expHours: 48, daoExpRequired: (48n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 6.5, defMult: 5.4, hpMult: 7,
    costs: { dao_origin: 300, primal_source: 24, time_crystal: 60 }, copperFee: 5000, txEventId: 'C_BT_T04',
  },
  {
    stage: 'T05', index: 5, name: '超脱四重·离世', mapPrereq: 'XIII-17', requiredPermission: 'Q7',
    daoFruitRequired: 120, expHours: 60, daoExpRequired: (60n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 10.5, defMult: 8.5, hpMult: 11.5,
    costs: { dao_origin: 400, primal_source: 30, void_essence: 50 }, copperFee: 6000, txEventId: 'C_BT_T05',
  },
  {
    stage: 'T06', index: 6, name: '超脱五重·破命', mapPrereq: 'XIII-20', requiredPermission: 'Q8',
    daoFruitRequired: 150, expHours: 66, daoExpRequired: (66n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 17, defMult: 13.5, hpMult: 18.5,
    costs: { dao_origin: 500, primal_source: 36, karma_shard: 80 }, copperFee: 6000, txEventId: 'C_BT_T06',
  },
  {
    stage: 'T07', index: 7, name: '超脱六重·寂灭', mapPrereq: 'XIII-21', requiredPermission: 'Q8',
    daoFruitRequired: 170, expHours: 60, daoExpRequired: (60n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 27, defMult: 21, hpMult: 30,
    costs: { dao_origin: 600, primal_source: 42, void_essence: 80 }, copperFee: 6000, txEventId: 'C_BT_T07',
  },
  {
    stage: 'T08', index: 8, name: '超脱七重·归真', mapPrereq: 'XIII-24', requiredPermission: 'Q9',
    daoFruitRequired: 200, expHours: 72, daoExpRequired: (72n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 43, defMult: 33, hpMult: 48,
    costs: { dao_origin: 750, primal_source: 50, true_self_mark: 12 }, copperFee: 6000, txEventId: 'C_BT_T08',
  },
  {
    stage: 'T09', index: 9, name: '超脱八重·无相', mapPrereq: 'XIII-27', requiredPermission: 'Q9',
    daoFruitRequired: 225, expHours: 72, daoExpRequired: (72n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 68, defMult: 52, hpMult: 76,
    costs: { dao_origin: 900, primal_source: 60, void_essence: 120 }, copperFee: 6000, txEventId: 'C_BT_T09',
  },
  {
    stage: 'T10', index: 10, name: '超脱九重·唯一', mapPrereq: 'XIII-28', requiredPermission: 'Q10',
    daoFruitRequired: 250, expHours: 78, daoExpRequired: (78n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 110, defMult: 82, hpMult: 120,
    costs: { dao_origin: 1100, primal_source: 72, true_self_mark: 20 }, copperFee: 6000, txEventId: 'C_BT_T10',
  },
  {
    stage: 'T11', index: 11, name: '半步祭道之上', mapPrereq: 'XIII-29', requiredPermission: 'Q10',
    daoFruitRequired: 280, expHours: 84, daoExpRequired: (84n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 180, defMult: 130, hpMult: 200,
    costs: { dao_origin: 1400, primal_source: 90, world_heart: 3, transcend_mark: 8 }, copperFee: 6000, txEventId: 'C_BT_T11',
  },
  {
    stage: 'T12', index: 12, name: '祭道之上', mapPrereq: 'XIII-30', requiredPermission: 'Q10',
    daoFruitRequired: 285, expHours: 78, daoExpRequired: (78n * V13_DAO_EXP_PER_NOMINAL_HOUR).toString(),
    atkMult: 500, defMult: 360, hpMult: 550,
    costs: { dao_origin: 2000, primal_source: 120, world_heart: 5, transcend_mark: 12 }, copperFee: 6000, txEventId: 'C_BT_T12',
  },
] as const;

export const V13_STAGE_CONFIG_MAP: Readonly<Record<V13RealmStage, V13StageConfig>> = Object.freeze(
  V13_STAGE_CONFIGS.reduce((acc, cfg) => {
    acc[cfg.stage] = cfg;
    return acc;
  }, {} as Record<V13RealmStage, V13StageConfig>)
);

export const V13_ECONOMY_TIER_BUDGETS = Object.freeze({
  normalGraduationDaoOrigin: 26680,
  hiddenEndingDaoOrigin: 38450,
  deepGraduationDaoOrigin: 76780,
  fullCollectionActualPaidDaoOrigin: 272540,
  preT12DeterministicTranscendMarkSupply: 40,
  normalGraduationTranscendMarkDemand: 34,
  normalGraduationTranscendMarkBreakthrough: 20,
  normalGraduationTranscendMarkUnifyCert: 14,
  normalGraduationTranscendMarkSurplus: 6,
} as const);

export const V13_AUTH_UNIFY_CERT_CONTRACT = Object.freeze({
  txEventId: 'C_AUTH_UNIFY_CERT',
  transcendMarkCost: 14,
  requiredAuthorityLevel: 4,
  requiredAuthorityCount: 7,
} as const);
