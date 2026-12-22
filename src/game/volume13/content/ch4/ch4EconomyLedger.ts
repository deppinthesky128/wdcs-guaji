/**
 * Stage XIII-CONTENT-04 (WP-12): Chapter 4「大道尽头」R2 Economy Ledger
 * - Carries forward Ch3 ending balance with zero inventory reset and zero unbacked subsidies.
 * - Deterministically supplies T05 R2 breakthrough prefix (dao_origin >= 400, primal_source >= 30, void_essence >= 50, copper >= 6000)
 *   while keeping T05 breakthrough strictly blocked until CONTENT-05.
 * - Includes 4 optional sinks (CH4_SINK_*).
 */

import { CH4_EXPLORATION_NODES } from './ch4ExplorationData';
import { CH4_HIDDEN_EVENTS, CH4_MAIN_QUESTS, CH4_SIDE_QUESTS } from './ch4QuestsAndEventsData';
import { CH4_BOSSES } from './ch4CombatData';

export interface V13Ch4OptionalSinkDef {
  readonly sinkId: string;
  readonly name: string;
  readonly summary: string;
  readonly costDaoOrigin: number;
  readonly costPrimalSource: number;
  readonly costVoidEssence: number;
}

export const CH4_T05_PREPARATION_REQUIRED_COST = Object.freeze({
  dao_origin: 400,
  primal_source: 30,
  void_essence: 50,
  copperFee: 6000,
  daoFruitRequired: 120,
  requiredPermission: 'Q7' as const,
});

export const CH4_OPTIONAL_SINKS: readonly V13Ch4OptionalSinkDef[] = Object.freeze([
  {
    sinkId: 'CH4_SINK_NINE_DAO_CODEX',
    name: '九大道演武注疏',
    summary: '整理九大道主副位协同推演图谱（纯可选收藏消耗）。',
    costDaoOrigin: 90,
    costPrimalSource: 2,
    costVoidEssence: 4,
  },
  {
    sinkId: 'CH4_SINK_FUSION_ASTROLOBE',
    name: '三千融道星盘',
    summary: '铭刻 36 基础融合与 12 进阶融合观测刻度（纯可选消耗）。',
    costDaoOrigin: 110,
    costPrimalSource: 3,
    costVoidEssence: 5,
  },
  {
    sinkId: 'CH4_SINK_VOID_CALM_FURNACE',
    name: '无道静心炉',
    summary: '以虚无精粹温养道心，记录无道之境历练（纯可选消耗）。',
    costDaoOrigin: 100,
    costPrimalSource: 2,
    costVoidEssence: 6,
  },
  {
    sinkId: 'CH4_SINK_END_LAW_TABLET',
    name: '终焉问律拓片',
    summary: '拓印大道终焉律令铭文，纪念第四篇收束（纯可选消耗）。',
    costDaoOrigin: 120,
    costPrimalSource: 3,
    costVoidEssence: 6,
  },
]);

export function computeCh4DeterministicSupplySummary() {
  const sum = {
    dao_origin: 0,
    primal_source: 0,
    void_essence: 0,
  };
  for (const n of CH4_EXPLORATION_NODES) {
    sum.dao_origin += n.firstClearDaoOrigin;
    sum.primal_source += n.firstClearPrimalSource;
    sum.void_essence += n.firstClearVoidEssence;
  }
  for (const q of CH4_MAIN_QUESTS) {
    sum.dao_origin += q.rewardDaoOrigin;
    sum.primal_source += q.rewardPrimalSource;
    sum.void_essence += q.rewardVoidEssence;
  }
  for (const sq of CH4_SIDE_QUESTS) {
    sum.dao_origin += sq.rewardDaoOrigin;
    sum.primal_source += sq.rewardPrimalSource;
    sum.void_essence += sq.rewardVoidEssence;
  }
  for (const he of CH4_HIDDEN_EVENTS) {
    sum.dao_origin += he.rewardDaoOrigin;
    sum.primal_source += he.rewardPrimalSource;
    sum.void_essence += he.rewardVoidEssence;
  }
  for (const b of CH4_BOSSES) {
    sum.dao_origin += b.firstClearDaoOrigin;
    sum.primal_source += b.firstClearPrimalSource;
    sum.void_essence += b.firstClearVoidEssence;
  }
  return Object.freeze(sum);
}
