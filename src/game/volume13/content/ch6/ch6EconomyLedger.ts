/**
 * Stage XIII-CONTENT-06 (WP-09 / WP-10):
 * Chapter 6「真我唯一」Unified Economy Ledger & Optional Sinks.
 * - First chapter lawfully producing `true_self_mark`.
 * - Strictly ZERO `world_heart` and ZERO `transcend_mark`.
 * - Mandatory breakthrough sinks:
 *   T07: dao_origin 600, primal_source 42, void_essence 80, copper 6000
 *   T08: dao_origin 750, primal_source 50, true_self_mark 12, copper 6000
 */

import type { V13Currencies } from '../../types';
import { CH6_EXPLORATION_NODES } from './ch6ExplorationData';
import { CH6_HIDDEN_EVENTS, CH6_MAIN_QUESTS, CH6_SIDE_QUESTS } from './ch6QuestsAndEventsData';
import { CH6_BOSSES } from './ch6CombatData';

export interface V13Ch6OptionalSinkDef {
  readonly sinkId: string;
  readonly name: string;
  readonly maxPurchases: number;
  readonly costs: Partial<V13Currencies>;
  readonly daoExpBonus: string;
  readonly summary: string;
}

export const CH6_OPTIONAL_SINKS: readonly V13Ch6OptionalSinkDef[] = Object.freeze([
  {
    sinkId: 'CH6_SINK_MIRROR_POLISH',
    name: '镜海澄心温养',
    maxPurchases: 3,
    costs: { dao_origin: 120, void_essence: 8 },
    daoExpBonus: '5000000',
    summary: '可选消费：温养镜海心印，获得额外道行沉淀（不影响主线突破）。',
  },
  {
    sinkId: 'CH6_SINK_STELE_INK',
    name: '遗碑星墨拓印',
    maxPurchases: 3,
    costs: { dao_origin: 140, time_crystal: 4 },
    daoExpBonus: '6000000',
    summary: '可选消费：以岁月星墨拓印遗碑古纹（不影响主线突破）。',
  },
]);

export const CH6_OPTIONAL_SINK_MAP: Readonly<Record<string, V13Ch6OptionalSinkDef>> = Object.freeze(
  Object.fromEntries(CH6_OPTIONAL_SINKS.map((s) => [s.sinkId, s]))
);

export interface V13Ch6EconomyBudgetSummary {
  readonly deterministicNodeSupply: Record<keyof V13Currencies, number>;
  readonly deterministicMainQuestSupply: Record<keyof V13Currencies, number>;
  readonly deterministicBossFirstClearSupply: Record<keyof V13Currencies, number>;
  readonly optionalSideAndHiddenSupply: Record<keyof V13Currencies, number>;
  readonly totalDeterministicSupply: Record<keyof V13Currencies, number>;
  readonly mandatoryBreakthroughSinks: Record<keyof V13Currencies, number>;
  readonly netDeterministicSurplusBeforeOptional: Record<keyof V13Currencies, number>;
}

function emptyWallet(): Record<keyof V13Currencies, number> {
  return {
    dao_origin: 0,
    primal_source: 0,
    time_crystal: 0,
    karma_shard: 0,
    void_essence: 0,
    true_self_mark: 0,
    world_heart: 0,
    transcend_mark: 0,
  };
}

function addInto(target: Record<keyof V13Currencies, number>, delta?: Partial<V13Currencies>): void {
  if (!delta) return;
  for (const k of Object.keys(target) as (keyof V13Currencies)[]) {
    target[k] += delta[k] ?? 0;
  }
}

export function computeCh6EconomyBudgetSummary(): V13Ch6EconomyBudgetSummary {
  const deterministicNodeSupply = emptyWallet();
  for (const n of CH6_EXPLORATION_NODES) addInto(deterministicNodeSupply, n.rewards);

  const deterministicMainQuestSupply = emptyWallet();
  for (const q of CH6_MAIN_QUESTS) addInto(deterministicMainQuestSupply, q.rewards);

  const deterministicBossFirstClearSupply = emptyWallet();
  for (const b of CH6_BOSSES) {
    addInto(deterministicBossFirstClearSupply, {
      dao_origin: b.firstClearDaoOrigin,
      primal_source: b.firstClearPrimalSource,
      time_crystal: b.firstClearTimeCrystal,
      true_self_mark: b.firstClearTrueSelfMark,
    });
  }

  const optionalSideAndHiddenSupply = emptyWallet();
  for (const sq of CH6_SIDE_QUESTS) addInto(optionalSideAndHiddenSupply, sq.rewards);
  for (const he of CH6_HIDDEN_EVENTS) addInto(optionalSideAndHiddenSupply, he.rewards);

  const totalDeterministicSupply = emptyWallet();
  addInto(totalDeterministicSupply, deterministicNodeSupply);
  addInto(totalDeterministicSupply, deterministicMainQuestSupply);
  addInto(totalDeterministicSupply, deterministicBossFirstClearSupply);

  const mandatoryBreakthroughSinks = emptyWallet();
  // T07: 600 dao_origin, 42 primal_source, 80 void_essence
  // T08: 750 dao_origin, 50 primal_source, 12 true_self_mark
  addInto(mandatoryBreakthroughSinks, {
    dao_origin: 1350,
    primal_source: 92,
    void_essence: 80,
    true_self_mark: 12,
  });

  const netDeterministicSurplusBeforeOptional = emptyWallet();
  for (const k of Object.keys(netDeterministicSurplusBeforeOptional) as (keyof V13Currencies)[]) {
    netDeterministicSurplusBeforeOptional[k] = totalDeterministicSupply[k] - mandatoryBreakthroughSinks[k];
  }

  return {
    deterministicNodeSupply,
    deterministicMainQuestSupply,
    deterministicBossFirstClearSupply,
    optionalSideAndHiddenSupply,
    totalDeterministicSupply,
    mandatoryBreakthroughSinks,
    netDeterministicSurplusBeforeOptional,
  };
}
