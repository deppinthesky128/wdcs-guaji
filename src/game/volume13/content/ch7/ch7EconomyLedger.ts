/**
 * Stage XIII-CONTENT-07 (WP-11, WP-12, WP-13):
 * Chapter 7「原初之地」Economy Ledger, Optional Sinks, and Scarce Endgame Currency Reconciliation:
 * - World Heart (frozen total 16):
 *   XIII-24 (deferred legal claim at Ch7 entry): 1
 *   XIII-25~27 (RB19 + RB20 + RB21 first-clear): 3
 *   XIII-28 (CB07 first-clear +2, P07=S2 / Origin Convergence +2): 4
 *   -> Cumulative legal world_heart by end of Ch7 (T10) = 8 (exact match to R2 prefix ledger!)
 *   -> Remaining 8 strictly reserved for Ch8 (XIII-29: 4, XIII-30 pre-breakthrough: 4).
 * - Transcend Mark (frozen total 40; mandatory graduation 34):
 *   XIII-25~27 (PR-03 +2, PR-06 +2, PR-09 +2): 6 (exact match to R2 T09 prefix = 6)
 *   XIII-28 (CB07 +4, Q10 +3, P07=S2 +3): 10 (exact match to R2 T10 prefix = 16)
 *   -> Remaining strictly reserved for Ch8 (XIII-29..30 + 7-authority unification cert).
 * - Mandatory Breakthrough Sinks:
 *   T09: 900 dao_origin, 60 primal_source, 120 void_essence, 6000 copper
 *   T10: 1100 dao_origin, 72 primal_source, 20 true_self_mark, 6000 copper
 */

import type { V13Currencies } from '../../types';
import { CH7_EXPLORATION_NODES, CH7_PRIMORDIAL_RESEARCH } from './ch7ExplorationData';
import { CH7_MAIN_QUESTS } from './ch7QuestsAndEventsData';
import { CH7_BOSSES, CH7_REGULAR_MONSTERS } from './ch7CombatData';

export interface V13Ch7OptionalSinkDef {
  readonly sinkId: string;
  readonly name: string;
  readonly maxClaims: number;
  readonly cost: Partial<V13Currencies>;
  readonly benefitDescription: string;
  readonly cannotSoftlockBreakthrough: true;
}

export const CH7_OPTIONAL_SINKS: readonly V13Ch7OptionalSinkDef[] = Object.freeze([
  Object.freeze({
    sinkId: 'CH7_SINK_PRIMORDIAL_CALIBRATION',
    name: '原初观测仪校准',
    maxClaims: 2,
    cost: Object.freeze({ dao_origin: 180, primal_source: 6 }),
    benefitDescription: '提升原初研究解析记录清晰度（纯可选消费，绝不锁死 T09/T10 突破）。',
    cannotSoftlockBreakthrough: true,
  }),
  Object.freeze({
    sinkId: 'CH7_SINK_COFFIN_ECHO_FILTER',
    name: '葬世伪声滤网调谐',
    maxClaims: 2,
    cost: Object.freeze({ dao_origin: 200, primal_source: 8 }),
    benefitDescription: '强化虚假回声剥离效率（纯可选消费）。',
    cannotSoftlockBreakthrough: true,
  }),
  Object.freeze({
    sinkId: 'CH7_SINK_PATIENT_MEMORIAL_LAMP',
    name: '无名旧居守灯添油',
    maxClaims: 2,
    cost: Object.freeze({ dao_origin: 220, primal_source: 8 }),
    benefitDescription: '延长记忆投影观测稳态（纯可选消费）。',
    cannotSoftlockBreakthrough: true,
  }),
  Object.freeze({
    sinkId: 'CH7_SINK_ORIGIN_RESONANCE_SEAL',
    name: '起始奇点共鸣拓印',
    maxClaims: 2,
    cost: Object.freeze({ dao_origin: 240, primal_source: 10 }),
    benefitDescription: '留存原初归一共鸣拓本（纯可选消费）。',
    cannotSoftlockBreakthrough: true,
  }),
]);

export const CH7_OPTIONAL_SINK_MAP: Readonly<Record<string, V13Ch7OptionalSinkDef>> = Object.freeze(
  Object.fromEntries(CH7_OPTIONAL_SINKS.map((s) => [s.sinkId, s]))
);

export const CH7_FROZEN_WORLD_HEART_SOURCES = Object.freeze([
  Object.freeze({ sourceId: 'EVT_V13_XIII24_WORLD_HEART_CLAIM', mapId: 'XIII-24', amount: 1, stage: 'T08', openInContent07: true, note: 'XIII-24 冻结 1 枚世界之心（第六篇未发，第七篇入篇凭 XIII-24/CB06 可信完成记录合法补领，绝非无来源补偿）。' }),
  Object.freeze({ sourceId: 'BOSS_FIRST_CLEAR:RB19', mapId: 'XIII-25', amount: 1, stage: 'T08', openInContent07: true, note: 'XIII-25 原初源海巨灵首胜合法产出（XIII-25~27 合计 3 枚之 1）。' }),
  Object.freeze({ sourceId: 'BOSS_FIRST_CLEAR:RB20', mapId: 'XIII-26', amount: 1, stage: 'T08', openInContent07: true, note: 'XIII-26 葬世铜棺守灵首胜合法产出（XIII-25~27 合计 3 枚之 2）。' }),
  Object.freeze({ sourceId: 'BOSS_FIRST_CLEAR:RB21', mapId: 'XIII-27', amount: 1, stage: 'T08', openInContent07: true, note: 'XIII-27 原初记忆聚合体首胜合法产出（XIII-25~27 合计 3 枚之 3）。' }),
  Object.freeze({ sourceId: 'BOSS_FIRST_CLEAR:CB07', mapId: 'XIII-28', amount: 2, stage: 'T09', openInContent07: true, note: 'XIII-28 CB07 原初残响首胜合法产出（XIII-28 合计 4 枚之 2）。' }),
  Object.freeze({ sourceId: 'EVT_PROOF_P07_S2_WORLD_HEART', mapId: 'XIII-28', amount: 2, stage: 'T09', openInContent07: true, note: 'XIII-28 原初证道证明 P07=S2 圆满合法产出（XIII-28 合计 4 枚之 2）。' }),
  Object.freeze({ sourceId: 'CH8_XIII29_RESERVED', mapId: 'XIII-29', amount: 4, stage: 'T11', openInContent07: false, note: '第八篇 XIII-29 冻结保留（本阶段严格封锁）。' }),
  Object.freeze({ sourceId: 'CH8_XIII30_PRE_RESERVED', mapId: 'XIII-30', amount: 4, stage: 'T12', openInContent07: false, note: '第八篇 XIII-30 突破前冻结保留（本阶段严格封锁）。' }),
] as const);

export const CH7_FROZEN_TRANSCEND_MARK_SOURCES = Object.freeze([
  Object.freeze({ sourceId: 'EVT_CH7_PR_03', mapId: 'XIII-25', amount: 2, stage: 'T08', openInContent07: true, note: 'XIII-25 原初稳定验证（XIII-25~27 合计 6 枚之 2）。' }),
  Object.freeze({ sourceId: 'EVT_CH7_PR_06', mapId: 'XIII-26', amount: 2, stage: 'T08', openInContent07: true, note: 'XIII-26 原初物质残留比对（XIII-25~27 合计 6 枚之 2）。' }),
  Object.freeze({ sourceId: 'EVT_CH7_PR_09', mapId: 'XIII-27', amount: 2, stage: 'T08', openInContent07: true, note: 'XIII-27 存在消亡正史印证（XIII-25~27 合计 6 枚之 2）。' }),
  Object.freeze({ sourceId: 'BOSS_FIRST_CLEAR:CB07', mapId: 'XIII-28', amount: 4, stage: 'T09', openInContent07: true, note: 'XIII-28 CB07 首胜合法产出（XIII-28 合计 10 枚之 4）。' }),
  Object.freeze({ sourceId: 'EVT_V13_Q10_XIII28_PRIMAL_PROOF', mapId: 'XIII-28', amount: 3, stage: 'T09', openInContent07: true, note: 'XIII-28 Q10 原初证明权限达成产出（XIII-28 合计 10 枚之 3）。' }),
  Object.freeze({ sourceId: 'EVT_PROOF_P07_S2_TRANSCEND_MARK', mapId: 'XIII-28', amount: 3, stage: 'T09', openInContent07: true, note: 'XIII-28 P07=S2 圆满达成产出（XIII-28 合计 10 枚之 3）。' }),
  Object.freeze({ sourceId: 'CH8_XIII29_30_AND_UNIFY_RESERVED', mapId: 'XIII-29~30', amount: 24, stage: 'T11~T12', openInContent07: false, note: '第八篇 XIII-29~30 与七权归一认证冻结保留（总计 40 枚）。' }),
] as const);

export const CH7_MANDATORY_BREAKTHROUGH_COSTS = Object.freeze({
  T09: Object.freeze({ dao_origin: 900, primal_source: 60, void_essence: 120, copperFee: 6000 }),
  T10: Object.freeze({ dao_origin: 1100, primal_source: 72, true_self_mark: 20, copperFee: 6000 }),
});

export function computeCh7DeterministicSupply(): Readonly<V13Currencies> {
  const sum: V13Currencies = {
    dao_origin: 0,
    primal_source: 0,
    time_crystal: 0,
    karma_shard: 0,
    void_essence: 0,
    true_self_mark: 0,
    world_heart: 0,
    transcend_mark: 0,
  };
  const add = (r: Partial<V13Currencies>) => {
    sum.dao_origin += r.dao_origin ?? 0;
    sum.primal_source += r.primal_source ?? 0;
    sum.time_crystal += r.time_crystal ?? 0;
    sum.karma_shard += r.karma_shard ?? 0;
    sum.void_essence += r.void_essence ?? 0;
    sum.true_self_mark += r.true_self_mark ?? 0;
    sum.world_heart += r.world_heart ?? 0;
    sum.transcend_mark += r.transcend_mark ?? 0;
  };
  for (const n of CH7_EXPLORATION_NODES) add(n.reward);
  for (const r of CH7_PRIMORDIAL_RESEARCH) add(r.reward);
  for (const q of CH7_MAIN_QUESTS) add(q.reward);
  for (const m of CH7_REGULAR_MONSTERS) add(m.firstClearReward);
  for (const b of CH7_BOSSES) add(b.firstClearReward);
  // Deterministic milestone grants: XIII-24 deferred world_heart (+1), Q10 transcend_mark (+3), P07=S2 (+2 world_heart, +3 transcend_mark)
  add({ world_heart: 3, transcend_mark: 6 });
  return Object.freeze(sum);
}
