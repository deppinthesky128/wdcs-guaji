/**
 * Stage XIII-CONTENT-01 (WP-05 & WP-06):
 * Chapter 1「高原余烬」Economy Reconciliation Ledger & Optional Spend/Recovery Model.
 *
 * Strictly reconciled against frozen docs/audits/volume13/numeric-01-r2/economy-prefix-ledger-r2.csv:
 * - T01 dao_origin:     stage_income = 550, stage_required_cost = 120, cum_balance = 430
 * - T01 primal_source:  stage_income = 22,  stage_required_cost = 12,  cum_balance = 10
 * - T01 copperFee:      3000
 * - T01 DaoExp:         18h = 18,000,000n
 * - T01 DaoFruit:       required = 24, DF_S01 grant = 26 (net surplus +2)
 */

import { CH1_EXPLORATION_NODES } from './ch1ExplorationData';
import { CH1_MAIN_QUESTS, CH1_SIDE_QUESTS, CH1_HIDDEN_EVENTS, CH1_REPEATABLE_EVENTS } from './ch1QuestsAndEventsData';
import { CH1_BOSSES } from './ch1CombatData';

export interface Ch1OptionalSpendSinkDef {
  readonly sinkId: string;
  readonly name: string;
  readonly description: string;
  readonly daoOriginCost: number;
  readonly primalSourceCost: number;
  readonly daoExpBonus: string;
  readonly combatAtkBonusPct: number;
}

/** Optional non-blocking Ch1 refinement sinks (used to verify Route C low-resource recovery without softlock) */
export const CH1_OPTIONAL_SPEND_SINKS: readonly Ch1OptionalSpendSinkDef[] = Object.freeze([
  {
    sinkId: 'CH1_SINK_EMBER_TEMPER',
    name: '余烬淬道炉',
    description: '消耗可选道源与少量原初本源淬炼祭道气机，提升第一篇实战底蕴（可选，绝不阻断 T01）。',
    daoOriginCost: 80,
    primalSourceCost: 4,
    daoExpBonus: '1200000',
    combatAtkBonusPct: 4,
  },
  {
    sinkId: 'CH1_SINK_BRONZE_RESONANCE',
    name: '青铜残纹拓印研习',
    description: '消耗可选道源研习铜棺外缘残纹，额外获得道境经验（可选，可通过可重复事件/离线稳妥回补）。',
    daoOriginCost: 120,
    primalSourceCost: 6,
    daoExpBonus: '1800000',
    combatAtkBonusPct: 6,
  },
]);

export interface Ch1EconomyReconciliationReport {
  readonly frozenT01DaoOriginIncome: 550;
  readonly frozenT01DaoOriginCost: 120;
  readonly frozenT01DaoOriginBalance: 430;
  readonly frozenT01PrimalSourceIncome: 22;
  readonly frozenT01PrimalSourceCost: 12;
  readonly frozenT01PrimalSourceBalance: 10;
  readonly actualFormalMainlineDaoOriginIncome: number;
  readonly actualFormalMainlinePrimalSourceIncome: number;
  readonly actualFormalMainlineDaoExpIncome: string;
  readonly breakdown: {
    readonly explorationNodesDaoOrigin: number;
    readonly explorationNodesPrimalSource: number;
    readonly mainQuestsDaoOrigin: number;
    readonly mainQuestsPrimalSource: number;
    readonly bossFirstClearDaoOrigin: number;
    readonly bossFirstClearPrimalSource: number;
    readonly optionalSideQuestsDaoOrigin: number;
    readonly optionalHiddenEventsDaoOrigin: number;
    readonly repeatableSingleCycleDaoOrigin: number;
    readonly repeatableSingleCyclePrimalSource: number;
  };
  readonly exactMatchToFrozenR2Prefix: boolean;
  readonly zeroNegativePrefix: boolean;
}

export function computeCh1EconomyReconciliation(): Ch1EconomyReconciliationReport {
  const explorationNodesDaoOrigin = CH1_EXPLORATION_NODES.reduce((s, n) => s + n.daoOriginReward, 0);
  const explorationNodesPrimalSource = CH1_EXPLORATION_NODES.reduce((s, n) => s + n.primalSourceReward, 0);
  const mainQuestsDaoOrigin = CH1_MAIN_QUESTS.reduce((s, q) => s + q.daoOriginReward, 0);
  const mainQuestsPrimalSource = CH1_MAIN_QUESTS.reduce((s, q) => s + q.primalSourceReward, 0);
  const bossFirstClearDaoOrigin = CH1_BOSSES.reduce((s, b) => s + b.firstClearDaoOrigin, 0);
  const bossFirstClearPrimalSource = CH1_BOSSES.reduce((s, b) => s + b.firstClearPrimalSource, 0);

  const actualFormalMainlineDaoOriginIncome =
    explorationNodesDaoOrigin + mainQuestsDaoOrigin + bossFirstClearDaoOrigin;
  const actualFormalMainlinePrimalSourceIncome =
    explorationNodesPrimalSource + mainQuestsPrimalSource + bossFirstClearPrimalSource;

  const nodesExp = CH1_EXPLORATION_NODES.reduce((s, n) => s + BigInt(n.daoExpReward), 0n);
  const questsExp = CH1_MAIN_QUESTS.reduce((s, q) => s + BigInt(q.daoExpReward), 0n);
  const bossExp = CH1_BOSSES.reduce((s, b) => s + BigInt(b.firstClearDaoExp), 0n);
  const actualFormalMainlineDaoExpIncome = (nodesExp + questsExp + bossExp).toString();

  const optionalSideQuestsDaoOrigin = CH1_SIDE_QUESTS.reduce((s, q) => s + q.daoOriginReward, 0);
  const optionalHiddenEventsDaoOrigin = CH1_HIDDEN_EVENTS.reduce((s, e) => s + e.daoOriginReward, 0);
  const repeatableSingleCycleDaoOrigin = CH1_REPEATABLE_EVENTS.reduce((s, e) => s + e.daoOriginReward, 0);
  const repeatableSingleCyclePrimalSource = CH1_REPEATABLE_EVENTS.reduce((s, e) => s + e.primalSourceReward, 0);

  const exactMatchToFrozenR2Prefix =
    actualFormalMainlineDaoOriginIncome === 550 &&
    actualFormalMainlinePrimalSourceIncome === 22 &&
    actualFormalMainlineDaoOriginIncome - 120 === 430 &&
    actualFormalMainlinePrimalSourceIncome - 12 === 10;

  return {
    frozenT01DaoOriginIncome: 550,
    frozenT01DaoOriginCost: 120,
    frozenT01DaoOriginBalance: 430,
    frozenT01PrimalSourceIncome: 22,
    frozenT01PrimalSourceCost: 12,
    frozenT01PrimalSourceBalance: 10,
    actualFormalMainlineDaoOriginIncome,
    actualFormalMainlinePrimalSourceIncome,
    actualFormalMainlineDaoExpIncome,
    breakdown: {
      explorationNodesDaoOrigin,
      explorationNodesPrimalSource,
      mainQuestsDaoOrigin,
      mainQuestsPrimalSource,
      bossFirstClearDaoOrigin,
      bossFirstClearPrimalSource,
      optionalSideQuestsDaoOrigin,
      optionalHiddenEventsDaoOrigin,
      repeatableSingleCycleDaoOrigin,
      repeatableSingleCyclePrimalSource,
    },
    exactMatchToFrozenR2Prefix,
    zeroNegativePrefix: actualFormalMainlineDaoOriginIncome >= 120 && actualFormalMainlinePrimalSourceIncome >= 12,
  };
}
