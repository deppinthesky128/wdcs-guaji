/**
 * Stage XIII-CONTENT-05 (WP-01 / WP-07 / WP-08):
 * Chapter 5「诸世之外」Deterministic Economy Ledger & Optional Sinks.
 * Covers T05 breakthrough, ANCHOR-03 L1, T06 breakthrough, AUTH-05 unlock/research,
 * and BP-05 Dao/Fusion preparation without fabricating resources.
 */

import type { V13Currencies } from '../../types';
import { CH5_EXPLORATION_NODES } from './ch5ExplorationData';
import { CH5_MAIN_QUESTS, CH5_SIDE_QUESTS, CH5_HIDDEN_EVENTS } from './ch5QuestsAndEventsData';
import { CH5_BOSSES } from './ch5CombatData';

export interface V13Ch5OptionalSinkDef {
  readonly sinkId: string;
  readonly name: string;
  readonly maxPurchases: number;
  readonly costs: Partial<V13Currencies>;
  readonly description: string;
}

export const CH5_OPTIONAL_SINKS: readonly V13Ch5OptionalSinkDef[] = Object.freeze([
  {
    sinkId: 'CH5_SINK_VOID_LANTERN',
    name: '虚海存在灯匣（可选收藏）',
    maxPurchases: 1,
    costs: { dao_origin: 120, void_essence: 12 },
    description: '记录无量虚无海安全航线的可选纪念收藏，不影响主线与T05/T06突破。',
  },
  {
    sinkId: 'CH5_SINK_THEORY_CODEX',
    name: '遗世重构理论抄本（可选收藏）',
    maxPurchases: 1,
    costs: { dao_origin: 140, karma_shard: 14 },
    description: '整理XIII-19重构理论手稿的可选藏卷，不提前解锁任何重构世界。',
  },
  {
    sinkId: 'CH5_SINK_SILENCE_SEAL',
    name: '永恒寂静拓印（可选收藏）',
    maxPurchases: 1,
    costs: { dao_origin: 160, primal_source: 6, karma_shard: 10 },
    description: '拓印命运超脱石碑铭文的可选收藏，用于Route C额外消耗压力测试。',
  },
]);

export const CH5_T05_BREAKTHROUGH_COST = Object.freeze({
  dao_origin: 400,
  primal_source: 30,
  void_essence: 50,
  copperFee: 6000,
  daoFruitRequired: 120,
} as const);

export const CH5_ANCHOR03_L1_COST = Object.freeze({
  dao_origin: 120,
  void_essence: 5,
} as const);

export const CH5_T06_BREAKTHROUGH_COST = Object.freeze({
  dao_origin: 500,
  primal_source: 36,
  karma_shard: 80,
  copperFee: 6000,
  daoFruitRequired: 150,
} as const);

export function computeCh5DeterministicSupplySummary() {
  const sum = { dao_origin: 0, primal_source: 0, void_essence: 0, karma_shard: 0 };
  const add = (r: Partial<V13Currencies>) => {
    sum.dao_origin += r.dao_origin ?? 0;
    sum.primal_source += r.primal_source ?? 0;
    sum.void_essence += r.void_essence ?? 0;
    sum.karma_shard += r.karma_shard ?? 0;
  };
  for (const n of CH5_EXPLORATION_NODES) add(n.rewards);
  for (const q of CH5_MAIN_QUESTS) add(q.rewards);
  for (const b of CH5_BOSSES) {
    sum.dao_origin += b.firstClearDaoOrigin;
    sum.primal_source += b.firstClearPrimalSource;
    sum.void_essence += b.firstClearVoidEssence;
    sum.karma_shard += b.firstClearKarmaShard;
  }

  const optionalSum = { dao_origin: 0, primal_source: 0, void_essence: 0, karma_shard: 0 };
  const addOpt = (r: Partial<V13Currencies>) => {
    optionalSum.dao_origin += r.dao_origin ?? 0;
    optionalSum.primal_source += r.primal_source ?? 0;
    optionalSum.void_essence += r.void_essence ?? 0;
    optionalSum.karma_shard += r.karma_shard ?? 0;
  };
  for (const sq of CH5_SIDE_QUESTS) addOpt(sq.rewards);
  for (const he of CH5_HIDDEN_EVENTS) addOpt(he.rewards);

  const mandatoryDemand = {
    dao_origin: CH5_T05_BREAKTHROUGH_COST.dao_origin + CH5_ANCHOR03_L1_COST.dao_origin + CH5_T06_BREAKTHROUGH_COST.dao_origin,
    primal_source: CH5_T05_BREAKTHROUGH_COST.primal_source + CH5_T06_BREAKTHROUGH_COST.primal_source,
    void_essence: CH5_T05_BREAKTHROUGH_COST.void_essence + CH5_ANCHOR03_L1_COST.void_essence,
    karma_shard: CH5_T06_BREAKTHROUGH_COST.karma_shard,
  };

  return Object.freeze({
    mainlineFixedSupply: Object.freeze(sum),
    optionalOneTimeSupply: Object.freeze(optionalSum),
    totalOneTimeSupply: Object.freeze({
      dao_origin: sum.dao_origin + optionalSum.dao_origin,
      primal_source: sum.primal_source + optionalSum.primal_source,
      void_essence: sum.void_essence + optionalSum.void_essence,
      karma_shard: sum.karma_shard + optionalSum.karma_shard,
    }),
    mandatoryDemand: Object.freeze(mandatoryDemand),
    mainlineNetSurplus: Object.freeze({
      dao_origin: sum.dao_origin - mandatoryDemand.dao_origin,
      primal_source: sum.primal_source - mandatoryDemand.primal_source,
      void_essence: sum.void_essence - mandatoryDemand.void_essence,
      karma_shard: sum.karma_shard - mandatoryDemand.karma_shard,
    }),
  });
}
