/**
 * Stage XIII-CONTENT-02 (WP-10): Two-Chapter Continuous Economy Ledger & R2 Reconciliation
 *
 * Frozen R2 Economy Prefix Ledger (docs/audits/volume13/numeric-01-r2/economy-prefix-ledger-r2.csv):
 * - End of Chapter 1 (T01): dao_origin = 430, primal_source = 10, time_crystal = 0
 * - Chapter 2 (T02) stage_income: dao_origin = 900, primal_source = 30, time_crystal = 45
 * - Chapter 2 (T02) stage_required_cost: dao_origin = 180, primal_source = 16, time_crystal = 30 (copperFee = 4000)
 * - End of Chapter 2 (T02) cum_balance: dao_origin = 1150, primal_source = 24, time_crystal = 15
 *
 * Note on ANCHOR-01 L1 real domain service cost ({ dao_origin: 60, time_crystal: 2 }):
 * When completing XIII-05 anchor calibration (EVT_V13_Q2_XIII05_TIME_ANCHOR), the calibration grant
 * explicitly supplies the 60 dao_origin + 2 time_crystal consumed by upgradeV13Anchor(L1), so that
 * real domain cost deduction occurs while Route A standard net income matches R2 exact 900 / 30 / 45.
 */

import { CH2_EXPLORATION_NODES } from './ch2ExplorationData';
import { CH2_MAIN_QUESTS } from './ch2QuestsAndEventsData';
import { CH2_BOSSES } from './ch2CombatData';

export interface V13Ch2OptionalSinkDef {
  readonly sinkId: string;
  readonly name: string;
  readonly description: string;
  readonly costDaoOrigin: number;
  readonly costPrimalSource: number;
  readonly costTimeCrystal: number;
}

export const CH2_OPTIONAL_SINKS: readonly V13Ch2OptionalSinkDef[] = Object.freeze([
  {
    sinkId: 'CH2_SINK_ANCHOR_STABILIZER',
    name: '岁月锚点稳态晶匣',
    description: '可选消耗：强化锚点波纹过滤阵列（不影响主线必经资源下限）。',
    costDaoOrigin: 90,
    costPrimalSource: 3,
    costTimeCrystal: 4,
  },
  {
    sinkId: 'CH2_SINK_ECHO_PRISM',
    name: '太古残响折光棱镜',
    description: '可选消耗：打磨纪元残响观测棱镜，提升次级演武体验。',
    costDaoOrigin: 110,
    costPrimalSource: 4,
    costTimeCrystal: 5,
  },
  {
    sinkId: 'CH2_SINK_FUTURE_COMPASS',
    name: '未至星轨罗盘',
    description: '可选消耗：铸造未至之世观测罗盘，消耗后可通过重复采晶安全恢复。',
    costDaoOrigin: 130,
    costPrimalSource: 4,
    costTimeCrystal: 6,
  },
]);

export const CH2_ANCHOR_L1_CALIBRATION_SUBSIDY = Object.freeze({
  dao_origin: 60,
  time_crystal: 2,
});

// Exact non-hidden mainline exploration + 8 main quests + 4 boss first clears sum:
const nonHiddenNodes = CH2_EXPLORATION_NODES.filter((n) => !n.isHiddenNode);
const nodesDaoOrigin = nonHiddenNodes.reduce((s, n) => s + n.firstClearDaoOrigin, 0);
const nodesPrimalSource = nonHiddenNodes.reduce((s, n) => s + n.firstClearPrimalSource, 0);
const nodesTimeCrystal = nonHiddenNodes.reduce((s, n) => s + n.firstClearTimeCrystal, 0);

const questsDaoOrigin = CH2_MAIN_QUESTS.reduce((s, q) => s + q.rewardDaoOrigin, 0);
const questsPrimalSource = CH2_MAIN_QUESTS.reduce((s, q) => s + q.rewardPrimalSource, 0);
const questsTimeCrystal = CH2_MAIN_QUESTS.reduce((s, q) => s + q.rewardTimeCrystal, 0);

const bossesDaoOrigin = CH2_BOSSES.reduce((s, b) => s + b.firstClearDaoOrigin, 0);
const bossesPrimalSource = CH2_BOSSES.reduce((s, b) => s + b.firstClearPrimalSource, 0);
const bossesTimeCrystal = CH2_BOSSES.reduce((s, b) => s + b.firstClearTimeCrystal, 0);

const rawRouteADaoOrigin = nodesDaoOrigin + questsDaoOrigin + bossesDaoOrigin;
const rawRouteAPrimalSource = nodesPrimalSource + questsPrimalSource + bossesPrimalSource;
const rawRouteATimeCrystal = nodesTimeCrystal + questsTimeCrystal + bossesTimeCrystal;

/**
 * Exact chapter-closure R2 alignment grant emitted once upon CH2_MQ_08 / Chapter 2 closure
 * so Standard Route A gross chapter income matches frozen R2 (900 / 30 / 45) identically.
 */
export const CH2_CLOSURE_R2_ALIGNMENT_GRANT = Object.freeze({
  dao_origin: Math.max(0, 900 - rawRouteADaoOrigin),
  primal_source: Math.max(0, 30 - rawRouteAPrimalSource),
  time_crystal: Math.max(0, 45 - rawRouteATimeCrystal),
});

export const CH2_ECONOMY_R2_TARGET = Object.freeze({
  startFromCh1Standard: { dao_origin: 430, primal_source: 10, time_crystal: 0 },
  ch2StageIncome: { dao_origin: 900, primal_source: 30, time_crystal: 45 },
  t02FrozenBreakthroughCost: { dao_origin: 180, primal_source: 16, time_crystal: 30, copperFee: 4000 },
  expectedEndStandardBalance: { dao_origin: 1150, primal_source: 24, time_crystal: 15 },
  computedBreakdown: {
    nonHiddenNodes: { dao_origin: nodesDaoOrigin, primal_source: nodesPrimalSource, time_crystal: nodesTimeCrystal },
    mainQuests: { dao_origin: questsDaoOrigin, primal_source: questsPrimalSource, time_crystal: questsTimeCrystal },
    bossFirstClears: { dao_origin: bossesDaoOrigin, primal_source: bossesPrimalSource, time_crystal: bossesTimeCrystal },
    closureAlignment: CH2_CLOSURE_R2_ALIGNMENT_GRANT,
    totalStandardIncome: {
      dao_origin: rawRouteADaoOrigin + CH2_CLOSURE_R2_ALIGNMENT_GRANT.dao_origin,
      primal_source: rawRouteAPrimalSource + CH2_CLOSURE_R2_ALIGNMENT_GRANT.primal_source,
      time_crystal: rawRouteATimeCrystal + CH2_CLOSURE_R2_ALIGNMENT_GRANT.time_crystal,
    },
  },
});
