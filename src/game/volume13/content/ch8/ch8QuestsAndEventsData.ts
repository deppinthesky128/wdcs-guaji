/**
 * Stage XIII-CONTENT-08 (WP-01, WP-07):
 * Chapter 8「超脱诸世」Formal Quests & Events Registry:
 * - 8 Main Quests (CH8-MQ-01..08) -> Cumulative 64
 * - 8 Side Quests (CH8-SQ-01..08) -> Cumulative 80
 * - 4 Hidden Events (CH8-HE-01..04) -> Cumulative 42 (official maps)
 * - 5 Repeatable Events (CH8-RE-01..05) -> Cumulative 40 (NEVER mints world_heart or transcend_mark!)
 */

import type { V13Currencies } from '../../types';
import type { V13Ch8MapId } from './ch8ExplorationData';

export interface V13Ch8MainQuestDef {
  readonly questId: string;
  readonly order: number;
  readonly mapId: V13Ch8MapId;
  readonly name: string;
  readonly theme: string;
  readonly requiredFlag: string;
  readonly reward: Partial<V13Currencies>;
  readonly description: string;
}

export interface V13Ch8SideQuestDef {
  readonly questId: string;
  readonly mapId: V13Ch8MapId;
  readonly name: string;
  readonly requiredNodeId: string;
  readonly reward: Partial<V13Currencies>;
  readonly description: string;
}

export interface V13Ch8HiddenEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch8MapId;
  readonly name: string;
  readonly requiredNodeId: string;
  readonly reward: Partial<V13Currencies>;
  readonly description: string;
}

export interface V13Ch8RepeatableEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch8MapId;
  readonly name: string;
  readonly reward: Partial<V13Currencies>;
  readonly forbidsMandatoryCertMaterials: true;
  readonly description: string;
}

export const CH8_MAIN_QUESTS: readonly V13Ch8MainQuestDef[] = Object.freeze([
  Object.freeze({
    questId: 'CH8-MQ-01',
    order: 1,
    mapId: 'XIII-29',
    name: '生死双态初探',
    theme: '生死探索',
    requiredFlag: 'LIFE_DEATH_SYNC_DONE',
    reward: Object.freeze({ dao_origin: 350, primal_source: 12 }),
    description: '在 XIII-29 完成生死双态切换与存在连续性校验。',
  }),
  Object.freeze({
    questId: 'CH8-MQ-02',
    order: 2,
    mapId: 'XIII-29',
    name: '生死证明圆满',
    theme: '生死证明',
    requiredFlag: 'P05_S2_DONE',
    reward: Object.freeze({ dao_origin: 400, primal_source: 14, true_self_mark: 1 }),
    description: '完成 P05 生死证明 S0→S1→S2 并开放 AUTH-06 寂灭权能 A2/A4 资格。',
  }),
  Object.freeze({
    questId: 'CH8-MQ-03',
    order: 3,
    mapId: 'XIII-29',
    name: '半步祭道之上',
    theme: 'T11突破',
    requiredFlag: 'T11_COMPLETED',
    reward: Object.freeze({ dao_origin: 450, primal_source: 16 }),
    description: '击败 RB22、领取 DF_S11(+25→280道果) 并完成 T11 正式突破（保持 Q10）。',
  }),
  Object.freeze({
    questId: 'CH8-MQ-04',
    order: 4,
    mapId: 'XIII-30',
    name: '永恒无相定锚',
    theme: '无相研究',
    requiredFlag: 'ANCHOR04_DONE',
    reward: Object.freeze({ dao_origin: 480, primal_source: 18 }),
    description: '于 XIII-30 完成无相本源推演与 ANCHOR-04 超脱锚点定锚。',
  }),
  Object.freeze({
    questId: 'CH8-MQ-05',
    order: 5,
    mapId: 'XIII-30',
    name: '最终归真合道',
    theme: '归真研究',
    requiredFlag: 'AUTH07_A4_QUAL_AND_ALL7_A4',
    reward: Object.freeze({ dao_origin: 500, primal_source: 18, true_self_mark: 1 }),
    description: '完成最终归真研究，开放 AUTH-07 A4 资格并将七大权能实际等级全部修至 A4。',
  }),
  Object.freeze({
    questId: 'CH8-MQ-06',
    order: 6,
    mapId: 'XIII-30',
    name: '七权能归一认证',
    theme: '七权能归一',
    requiredFlag: 'UNIFY_CERT_DONE',
    reward: Object.freeze({ dao_origin: 550, primal_source: 20 }),
    description: '击败 T12 前必选 Boss RB23 并原子提交 C_AUTH_UNIFY_CERT（实付 14 超脱印记）。',
  }),
  Object.freeze({
    questId: 'CH8-MQ-07',
    order: 7,
    mapId: 'XIII-30',
    name: '祭道之上终极突破',
    theme: 'T12突破',
    requiredFlag: 'T12_COMPLETED',
    reward: Object.freeze({ dao_origin: 650, primal_source: 24 }),
    description: '通过四项稳定度校验与七阶段突破仪式，原子晋升 T12 / Q11 / 300道果 / 七证明S3。',
  }),
  Object.freeze({
    questId: 'CH8-MQ-08',
    order: 8,
    mapId: 'XIII-32',
    name: '超脱彼岸抵达',
    theme: '超脱彼岸抵达',
    requiredFlag: 'XIII32_ARRIVED',
    reward: Object.freeze({ dao_origin: 700, primal_source: 24 }),
    description: '抵达 XIII-32 超脱彼岸（守望者路线不强制 FB01；真结局需于 XIII-31 击败 FB01 获 Q12）。',
  }),
]);

export const CH8_SIDE_QUESTS: readonly V13Ch8SideQuestDef[] = Object.freeze([
  Object.freeze({ questId: 'CH8-SQ-01', mapId: 'XIII-29', name: '生界枯荣录', requiredNodeId: 'NODE_XIII_29_05', reward: Object.freeze({ dao_origin: 220, primal_source: 6 }), description: '记录生界边缘万灵生灭规律。' }),
  Object.freeze({ questId: 'CH8-SQ-02', mapId: 'XIII-29', name: '寂灭余烬勘察', requiredNodeId: 'NODE_XIII_29_10', reward: Object.freeze({ dao_origin: 240, void_essence: 10 }), description: '勘察寂灭权能残留法则，辅助 A4 推演。' }),
  Object.freeze({ questId: 'CH8-SQ-03', mapId: 'XIII-30', name: '无相道纹拓印', requiredNodeId: 'NODE_XIII_30_03', reward: Object.freeze({ dao_origin: 250, void_essence: 10 }), description: '拓印无形道纹以校准四态投影。' }),
  Object.freeze({ questId: 'CH8-SQ-04', mapId: 'XIII-30', name: '七证明共鸣纪要', requiredNodeId: 'NODE_XIII_30_10', reward: Object.freeze({ dao_origin: 260, true_self_mark: 1 }), description: '整理七证明 S2 协同共鸣纪要。' }),
  Object.freeze({ questId: 'CH8-SQ-05', mapId: 'XIII-31', name: '古棺三世铭考', requiredNodeId: 'NODE_XIII_31_04', reward: Object.freeze({ dao_origin: 280, karma_shard: 10 }), description: '考证三世铜棺当世与昔世铭文异同。' }),
  Object.freeze({ questId: 'CH8-SQ-06', mapId: 'XIII-31', name: '七权反制演练', requiredNodeId: 'NODE_XIII_31_06', reward: Object.freeze({ dao_origin: 300, primal_source: 10 }), description: '演练面对 FB01 五阶段的七权能顺序反制。' }),
  Object.freeze({ questId: 'CH8-SQ-07', mapId: 'XIII-32', name: '彼岸守道者考', requiredNodeId: 'NODE_XIII_32_06', reward: Object.freeze({ dao_origin: 300, primal_source: 10 }), description: '调研 RB24 彼岸守道者独立可选挑战规则。' }),
  Object.freeze({ questId: 'CH8-SQ-08', mapId: 'XIII-32', name: 'A5 权能演道录', requiredNodeId: 'NODE_XIII_32_07', reward: Object.freeze({ dao_origin: 320, true_self_mark: 1 }), description: '记录 T12 后七权能 A5 横向成长契约。' }),
]);

export const CH8_HIDDEN_EVENTS: readonly V13Ch8HiddenEventDef[] = Object.freeze([
  Object.freeze({ eventId: 'CH8-HE-01', mapId: 'XIII-29', name: '生死逆镜奇遇', requiredNodeId: 'NODE_XIII_29_09', reward: Object.freeze({ dao_origin: 280, time_crystal: 8 }), description: '于枯荣倒映渊触发隐藏生死逆镜共鸣。' }),
  Object.freeze({ eventId: 'CH8-HE-02', mapId: 'XIII-30', name: '无相之眼低语', requiredNodeId: 'NODE_XIII_30_08', reward: Object.freeze({ dao_origin: 300, karma_shard: 8 }), description: '于万世印记回响处触发无相之眼隐藏印证。' }),
  Object.freeze({ eventId: 'CH8-HE-03', mapId: 'XIII-31', name: '铜棺旧主残念', requiredNodeId: 'NODE_XIII_31_08', reward: Object.freeze({ dao_origin: 340, true_self_mark: 1 }), description: '在原初病者遗痕处捕捉一段未载入正史的残念。' }),
  Object.freeze({ eventId: 'CH8-HE-04', mapId: 'XIII-32', name: '彼岸长明灯影', requiredNodeId: 'NODE_XIII_32_08', reward: Object.freeze({ dao_origin: 360, primal_source: 12 }), description: '于终局纪念碑林点亮长明灯影。' }),
]);

export const CH8_REPEATABLE_EVENTS: readonly V13Ch8RepeatableEventDef[] = Object.freeze([
  Object.freeze({ eventId: 'CH8-RE-01', mapId: 'XIII-29', name: '生死道韵巡检', reward: Object.freeze({ dao_origin: 140, primal_source: 4 }), forbidsMandatoryCertMaterials: true, description: '周期性巡检生死双态节点（绝不产出世界之心或超脱印记）。' }),
  Object.freeze({ eventId: 'CH8-RE-02', mapId: 'XIII-29', name: '寂灭余波收束', reward: Object.freeze({ dao_origin: 150, void_essence: 5 }), forbidsMandatoryCertMaterials: true, description: '周期性收束寂灭余波（绝不产出世界之心或超脱印记）。' }),
  Object.freeze({ eventId: 'CH8-RE-03', mapId: 'XIII-30', name: '无相锚点维护', reward: Object.freeze({ dao_origin: 165, primal_source: 5 }), forbidsMandatoryCertMaterials: true, description: '周期性维护 ANCHOR-04 超脱锚点（绝不产出强制认证材料）。' }),
  Object.freeze({ eventId: 'CH8-RE-04', mapId: 'XIII-31', name: '铜棺外域清理', reward: Object.freeze({ dao_origin: 185, void_essence: 6 }), forbidsMandatoryCertMaterials: true, description: '周期性清理铜棺外域灰幕游魂（绝不产出强制认证材料）。' }),
  Object.freeze({ eventId: 'CH8-RE-05', mapId: 'XIII-32', name: '彼岸演道切磋', reward: Object.freeze({ dao_origin: 200, primal_source: 6 }), forbidsMandatoryCertMaterials: true, description: '周期性于彼岸演道切磋（绝不产出强制认证材料）。' }),
]);

export const CH8_MAIN_QUEST_MAP: Readonly<Record<string, V13Ch8MainQuestDef>> = Object.freeze(
  Object.fromEntries(CH8_MAIN_QUESTS.map((q) => [q.questId, q]))
);
export const CH8_SIDE_QUEST_MAP: Readonly<Record<string, V13Ch8SideQuestDef>> = Object.freeze(
  Object.fromEntries(CH8_SIDE_QUESTS.map((q) => [q.questId, q]))
);
export const CH8_HIDDEN_EVENT_MAP: Readonly<Record<string, V13Ch8HiddenEventDef>> = Object.freeze(
  Object.fromEntries(CH8_HIDDEN_EVENTS.map((e) => [e.eventId, e]))
);
export const CH8_REPEATABLE_EVENT_MAP: Readonly<Record<string, V13Ch8RepeatableEventDef>> = Object.freeze(
  Object.fromEntries(CH8_REPEATABLE_EVENTS.map((e) => [e.eventId, e]))
);
