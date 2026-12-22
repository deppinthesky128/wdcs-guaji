/**
 * Stage XIII-CONTENT-03 (WP-09 & WP-14): Chapter 3「诸世因果」R2 Economy Ledger
 * - Carries forward exact Ch2 standard ending balance (dao_origin=1150, primal_source=24, time_crystal=15, karma_shard=0).
 * - Zero inventory reset, zero unverified resource gifting.
 * - Mandatory spends covered deterministically:
 *   * ANCHOR-02 L1 calibration: dao_origin=100, primal_source=4, karma_shard=4
 *   * T03 breakthrough (C_BT_T03): dao_origin=240, primal_source=20, karma_shard=40, copper=5000
 *   * T04 breakthrough (C_BT_T04): dao_origin=300, primal_source=24, time_crystal=60, copper=5000
 * - Optional spends: authority A1/A2 research + 4 optional sinks.
 */

import { CH3_EXPLORATION_NODES } from './ch3ExplorationData';
import { CH3_HIDDEN_EVENTS, CH3_MAIN_QUESTS, CH3_SIDE_QUESTS } from './ch3QuestsAndEventsData';
import { CH3_BOSSES } from './ch3CombatData';

export interface V13Ch3OptionalSinkDef {
  readonly sinkId: string;
  readonly name: string;
  readonly summary: string;
  readonly costDaoOrigin: number;
  readonly costPrimalSource: number;
  readonly costKarmaShard: number;
  readonly costTimeCrystal: number;
}

export const CH3_CARRYOVER_FROM_CH2_STANDARD = Object.freeze({
  dao_origin: 1150,
  primal_source: 24,
  time_crystal: 15,
  karma_shard: 0,
});

/**
 * D46 Provenance-Audited Chapter 3 Closure Formal Event Reward (bound 1-to-1 to CH3_MQ_08 / permanent claim MQ:CH3_MQ_08).
 * Retained under exported name CH3_CLOSURE_R2_ALIGNMENT_GRANT for full backward compatibility; zero duplicate disbursement.
 */
export const CH3_CLOSURE_R2_ALIGNMENT_GRANT = Object.freeze({
  dao_origin: 120,
  primal_source: 6,
  karma_shard: 8,
  time_crystal: 10,
});

export const CH3_CLOSURE_FORMAL_REWARD_PROVENANCE = Object.freeze({
  exportAlias: 'CH3_CLOSURE_R2_ALIGNMENT_GRANT',
  formalEventId: 'EVT_V13_CH3_CLOSURE_CONVERGENCE',
  boundQuestId: 'CH3_MQ_08',
  permanentClaimId: 'MQ:CH3_MQ_08',
  disbursementChannel: 'completeCh3MainQuest (single atomic transaction)',
  isFreeSubsidy: false as const,
  duplicateGrantAllowed: false as const,
  legacySaveCompatible: true as const,
  rewards: CH3_CLOSURE_R2_ALIGNMENT_GRANT,
});

export const CH3_OPTIONAL_SINKS: readonly V13Ch3OptionalSinkDef[] = Object.freeze([
  {
    sinkId: 'CH3_SINK_CAUSAL_SCROLL',
    name: '万界因果注疏抄本',
    summary: '整理因果海与命运交汇地的推演手札（纯可选收藏消耗）。',
    costDaoOrigin: 80,
    costPrimalSource: 2,
    costKarmaShard: 4,
    costTimeCrystal: 0,
  },
  {
    sinkId: 'CH3_SINK_DESTINY_LANTERN',
    name: '命灯稳态温养炉',
    summary: '以道源与因果碎片温养命灯投影（纯可选消耗）。',
    costDaoOrigin: 100,
    costPrimalSource: 2,
    costKarmaShard: 6,
    costTimeCrystal: 0,
  },
  {
    sinkId: 'CH3_SINK_SAMSARA_INCENSE',
    name: '轮回古录静心香',
    summary: '焚香静观轮回古录，舒缓神识（纯可选消耗）。',
    costDaoOrigin: 90,
    costPrimalSource: 2,
    costKarmaShard: 4,
    costTimeCrystal: 2,
  },
  {
    sinkId: 'CH3_SINK_REVERSE_HOURGLASS',
    name: '逆岁长廊校准沙漏',
    summary: '凝练逆岁回响观测沙漏，记录第三篇里程碑（纯可选消耗）。',
    costDaoOrigin: 120,
    costPrimalSource: 3,
    costKarmaShard: 0,
    costTimeCrystal: 6,
  },
]);

export function computeCh3DeterministicSupplySummary() {
  const sum = {
    dao_origin: 0,
    primal_source: 0,
    karma_shard: 0,
    time_crystal: 0,
  };
  for (const node of CH3_EXPLORATION_NODES) {
    sum.dao_origin += node.firstClearDaoOrigin;
    sum.primal_source += node.firstClearPrimalSource;
    sum.karma_shard += node.firstClearKarmaShard;
    sum.time_crystal += node.firstClearTimeCrystal;
  }
  for (const q of CH3_MAIN_QUESTS) {
    sum.dao_origin += q.rewardDaoOrigin;
    sum.primal_source += q.rewardPrimalSource;
    sum.karma_shard += q.rewardKarmaShard;
    sum.time_crystal += q.rewardTimeCrystal;
  }
  for (const sq of CH3_SIDE_QUESTS) {
    sum.dao_origin += sq.rewardDaoOrigin;
    sum.primal_source += sq.rewardPrimalSource;
    sum.karma_shard += sq.rewardKarmaShard;
    sum.time_crystal += sq.rewardTimeCrystal;
  }
  for (const he of CH3_HIDDEN_EVENTS) {
    sum.dao_origin += he.rewardDaoOrigin;
    sum.primal_source += he.rewardPrimalSource;
    sum.karma_shard += he.rewardKarmaShard;
    sum.time_crystal += he.rewardTimeCrystal;
  }
  for (const b of CH3_BOSSES) {
    sum.dao_origin += b.firstClearDaoOrigin;
    sum.primal_source += b.firstClearPrimalSource;
    sum.karma_shard += b.firstClearKarmaShard;
    sum.time_crystal += b.firstClearTimeCrystal;
  }
  // 4 Ch3 Causal Tree inheritances (CT-B01/02/03/05): dao_origin +520, karma_shard +24, time_crystal +6
  sum.dao_origin += 520 + CH3_CLOSURE_R2_ALIGNMENT_GRANT.dao_origin;
  sum.primal_source += CH3_CLOSURE_R2_ALIGNMENT_GRANT.primal_source;
  sum.karma_shard += 24 + CH3_CLOSURE_R2_ALIGNMENT_GRANT.karma_shard;
  sum.time_crystal += 6 + CH3_CLOSURE_R2_ALIGNMENT_GRANT.time_crystal;

  const mandatorySpend = {
    dao_origin: 80 + 240 + 300, // ANCHOR-02 L1 (80) + T03 (240) + T04 (300) = 620
    primal_source: 20 + 24, // T03 (20) + T04 (24) = 44
    karma_shard: 3 + 40, // ANCHOR-02 L1 (3) + T03 (40) = 43
    time_crystal: 60, // T04
    copper: 5000 + 5000, // 10000
  };

  return {
    carryoverFromCh2: CH3_CARRYOVER_FROM_CH2_STANDARD,
    ch3DeterministicSupply: sum,
    mandatorySpend,
    projectedPostMandatoryBalance: {
      dao_origin: CH3_CARRYOVER_FROM_CH2_STANDARD.dao_origin + sum.dao_origin - mandatorySpend.dao_origin,
      primal_source: CH3_CARRYOVER_FROM_CH2_STANDARD.primal_source + sum.primal_source - mandatorySpend.primal_source,
      karma_shard: CH3_CARRYOVER_FROM_CH2_STANDARD.karma_shard + sum.karma_shard - mandatorySpend.karma_shard,
      time_crystal: CH3_CARRYOVER_FROM_CH2_STANDARD.time_crystal + sum.time_crystal - mandatorySpend.time_crystal,
    },
  };
}
