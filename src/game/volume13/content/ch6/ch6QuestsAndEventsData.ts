/**
 * Stage XIII-CONTENT-06 (WP-01 / WP-08):
 * Chapter 6「真我唯一」Quests & Events Registry:
 * - 8 Main Quests (CH6_MQ01..CH6_MQ08; 6-ch cumulative = 48)
 * - 10 Side Quests (CH6_SQ01..CH6_SQ10; 6-ch cumulative = 62; all nonBlocking)
 * - 6 Hidden Events (CH6_HE01..CH6_HE06; 6-ch cumulative = 31)
 * - 5 Repeatable Events (CH6_RE01..CH6_RE05; 6-ch cumulative = 30; bounded daily cycles)
 * Strict currency boundary: produces dao_origin / primal_source / time_crystal / karma_shard / void_essence / true_self_mark ONLY.
 * Strictly ZERO world_heart and ZERO transcend_mark.
 */

import type { V13Currencies, V13WorldStateMode } from '../../types';
import type { V13Ch6MapId } from './ch6ExplorationData';

export interface V13Ch6MainQuestDef {
  readonly questId: string;
  readonly order: number;
  readonly title: string;
  readonly mapId: V13Ch6MapId;
  readonly requiredNodeIds: readonly string[];
  readonly requiredBossIds: readonly string[];
  readonly requiredPrevQuestId: string | null;
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly summary: string;
}

export interface V13Ch6SideQuestDef {
  readonly questId: string;
  readonly title: string;
  readonly mapId: V13Ch6MapId;
  readonly requiredNodeId: string;
  readonly nonBlocking: true;
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly summary: string;
}

export interface V13Ch6HiddenEventDef {
  readonly eventId: string;
  readonly title: string;
  readonly mapId: V13Ch6MapId;
  readonly requiredNodeId: string;
  readonly requiredWorldState: V13WorldStateMode;
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly summary: string;
}

export interface V13Ch6RepeatableEventDef {
  readonly eventId: string;
  readonly title: string;
  readonly mapId: V13Ch6MapId;
  readonly requiredNodeId: string;
  readonly maxCyclesPerDay: number;
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly summary: string;
}

export const CH6_MAIN_QUESTS: readonly V13Ch6MainQuestDef[] = Object.freeze([
  {
    questId: 'CH6_MQ01',
    order: 1,
    title: '镜海初临·寂灭归真',
    mapId: 'XIII-21',
    requiredNodeIds: ['CH6_N01', 'CH6_N04', 'CH6_N05'],
    requiredBossIds: [],
    requiredPrevQuestId: null,
    rewards: { dao_origin: 120, primal_source: 6, true_self_mark: 1 },
    daoExpReward: '6500000',
    summary: '踏入万世真我镜海，证得 AUTH-06 A1 与 AUTH-07 A1 资格。',
  },
  {
    questId: 'CH6_MQ02',
    order: 2,
    title: '镜海真影·登阶不朽',
    mapId: 'XIII-21',
    requiredNodeIds: ['CH6_N06'],
    requiredBossIds: ['RB16'],
    requiredPrevQuestId: 'CH6_MQ01',
    rewards: { dao_origin: 140, primal_source: 8, void_essence: 10, true_self_mark: 1 },
    daoExpReward: '8200000',
    summary: '击败 RB16 镜海真影，领取 DF_S07(+22) 并完成 T07 突破前置。',
  },
  {
    questId: 'CH6_MQ03',
    order: 3,
    title: '问道真我·遗碑初鸣',
    mapId: 'XIII-21',
    requiredNodeIds: ['CH6_N08', 'CH6_N11', 'CH6_N14'],
    requiredBossIds: [],
    requiredPrevQuestId: 'CH6_MQ02',
    rewards: { dao_origin: 130, time_crystal: 6, true_self_mark: 1 },
    daoExpReward: '9000000',
    summary: '开启 TS-01/TS-02 真我试炼与前卷遗碑共鸣，贯通昔世渡桥。',
  },
  {
    questId: 'CH6_MQ04',
    order: 4,
    title: '昔日之我·旧影勘心',
    mapId: 'XIII-22',
    requiredNodeIds: ['CH6_N18', 'CH6_N24', 'CH6_N29', 'CH6_N30'],
    requiredBossIds: ['RB17'],
    requiredPrevQuestId: 'CH6_MQ03',
    rewards: { dao_origin: 150, primal_source: 8, time_crystal: 6, true_self_mark: 1 },
    daoExpReward: '11000000',
    summary: '遍历昔日之我，击败 RB17 昔世道影并取得 DF_S08 首印。',
  },
  {
    questId: 'CH6_MQ05',
    order: 5,
    title: '未来之我·因果真锚',
    mapId: 'XIII-23',
    requiredNodeIds: ['CH6_N34', 'CH6_N38', 'CH6_N40'],
    requiredBossIds: [],
    requiredPrevQuestId: 'CH6_MQ04',
    rewards: { dao_origin: 150, karma_shard: 14, true_self_mark: 1 },
    daoExpReward: '12500000',
    summary: '在未来之我点亮因果树第六支 CT-B06 真我锚点并开启 TS-05/TS-06。',
  },
  {
    questId: 'CH6_MQ06',
    order: 6,
    title: '万影归一·未来投影',
    mapId: 'XIII-23',
    requiredNodeIds: ['CH6_N44', 'CH6_N45', 'CH6_N46'],
    requiredBossIds: ['RB18'],
    requiredPrevQuestId: 'CH6_MQ05',
    rewards: { dao_origin: 160, primal_source: 8, true_self_mark: 1 },
    daoExpReward: '14000000',
    summary: '补全十三遗碑总谱，击败 RB18 未来投影并取得 DF_S08 次印。',
  },
  {
    questId: 'CH6_MQ07',
    order: 7,
    title: '诸世真我·归真二阶',
    mapId: 'XIII-24',
    requiredNodeIds: ['CH6_N52', 'CH6_N58', 'CH6_N60'],
    requiredBossIds: ['CB06'],
    requiredPrevQuestId: 'CH6_MQ06',
    rewards: { dao_origin: 190, primal_source: 10, true_self_mark: 2 },
    daoExpReward: '17500000',
    summary: '证得 AUTH-07 A2，击败五阶段 CB06 诸世真我，完成 Q9 收束。',
  },
  {
    questId: 'CH6_MQ08',
    order: 8,
    title: '真我唯一·第七重登阶',
    mapId: 'XIII-24',
    requiredNodeIds: ['CH6_N61', 'CH6_N62', 'CH6_N63', 'CH6_N64'],
    requiredBossIds: ['CB06'],
    requiredPrevQuestId: 'CH6_MQ07',
    rewards: { dao_origin: 210, primal_source: 10, time_crystal: 8, true_self_mark: 1 },
    daoExpReward: '21000000',
    summary: '铸就 P06 真我之证(S2)，领取 DF_S08(+28->204)，突破 T08 收束第六篇。',
  },
]);

export const CH6_SIDE_QUESTS: readonly V13Ch6SideQuestDef[] = Object.freeze([
  { questId: 'CH6_SQ01', title: '镜海拾光记', mapId: 'XIII-21', requiredNodeId: 'CH6_N02', nonBlocking: true, rewards: { dao_origin: 55, void_essence: 4 }, daoExpReward: '2600000', summary: '收集万象倒影廊中散落的真我微光。' },
  { questId: 'CH6_SQ02', title: '初碑拭尘', mapId: 'XIII-21', requiredNodeId: 'CH6_N03', nonBlocking: true, rewards: { dao_origin: 55, time_crystal: 3 }, daoExpReward: '2700000', summary: '拂去前卷遗碑上的岁月尘埃。' },
  { questId: 'CH6_SQ03', title: '千世回声录', mapId: 'XIII-21', requiredNodeId: 'CH6_N12', nonBlocking: true, rewards: { dao_origin: 60, karma_shard: 6 }, daoExpReward: '3000000', summary: '记录镜海千世修行者的道心问答。' },
  { questId: 'CH6_SQ04', title: '凡尘旧剑意', mapId: 'XIII-22', requiredNodeId: 'CH6_N16', nonBlocking: true, rewards: { dao_origin: 65, time_crystal: 3 }, daoExpReward: '3300000', summary: '在青衫初剑碑重温最初的剑意初心。' },
  { questId: 'CH6_SQ05', title: '旧档残页考', mapId: 'XIII-22', requiredNodeId: 'CH6_N19', nonBlocking: true, rewards: { dao_origin: 65, primal_source: 3 }, daoExpReward: '3400000', summary: '通过回溯勘验补全历史遗碑典籍。' },
  { questId: 'CH6_SQ06', title: '祭道明灯志', mapId: 'XIII-22', requiredNodeId: 'CH6_N26', nonBlocking: true, rewards: { dao_origin: 70, primal_source: 4 }, daoExpReward: '3600000', summary: '于祭道余焰池点亮不灭灯芯。' },
  { questId: 'CH6_SQ07', title: '未来星图录', mapId: 'XIII-23', requiredNodeId: 'CH6_N32', nonBlocking: true, rewards: { dao_origin: 75, karma_shard: 8 }, daoExpReward: '3900000', summary: '测绘千途分岔口的三条主干星轨。' },
  { questId: 'CH6_SQ08', title: '虚实辨心', mapId: 'XIII-23', requiredNodeId: 'CH6_N35', nonBlocking: true, rewards: { dao_origin: 75, void_essence: 6 }, daoExpReward: '4100000', summary: '于虚实折界桥斩去三道未来虚妄。' },
  { questId: 'CH6_SQ09', title: '十三碑星谱', mapId: 'XIII-24', requiredNodeId: 'CH6_N51', nonBlocking: true, rewards: { dao_origin: 85, time_crystal: 5, true_self_mark: 1 }, daoExpReward: '4600000', summary: '校验十三遗碑与唯一真我星穹的共振频谱。' },
  { questId: 'CH6_SQ10', title: '无垢本心铭', mapId: 'XIII-24', requiredNodeId: 'CH6_N56', nonBlocking: true, rewards: { dao_origin: 90, primal_source: 5 }, daoExpReward: '5000000', summary: '于无垢心殿刻下真我唯一誓铭。' },
]);

export const CH6_HIDDEN_EVENTS: readonly V13Ch6HiddenEventDef[] = Object.freeze([
  { eventId: 'CH6_HE01', title: '镜海逆影秘匣', mapId: 'XIII-21', requiredNodeId: 'CH6_N10', requiredWorldState: 'void', rewards: { dao_origin: 85, void_essence: 8 }, daoExpReward: '4200000', summary: '在虚无态折光池底发现逆影秘匣。' },
  { eventId: 'CH6_HE02', title: '旧世青灯回响', mapId: 'XIII-22', requiredNodeId: 'CH6_N21', requiredWorldState: 'past', rewards: { dao_origin: 90, time_crystal: 6, true_self_mark: 1 }, daoExpReward: '4800000', summary: '于过去态旧友虚影亭触发昔日故人共鸣。' },
  { eventId: 'CH6_HE03', title: '劫灰真火莲', mapId: 'XIII-22', requiredNodeId: 'CH6_N23', requiredWorldState: 'void', rewards: { dao_origin: 90, primal_source: 5 }, daoExpReward: '5000000', summary: '在虚无态劫灰炉内采得真火余莲。' },
  { eventId: 'CH6_HE04', title: '未来星辉遗卷', mapId: 'XIII-23', requiredNodeId: 'CH6_N37', requiredWorldState: 'future', rewards: { dao_origin: 95, karma_shard: 10 }, daoExpReward: '5400000', summary: '在未来态道果园拾获未至纪元残卷。' },
  { eventId: 'CH6_HE05', title: '三世同镜奇观', mapId: 'XIII-24', requiredNodeId: 'CH6_N48', requiredWorldState: 'past', rewards: { dao_origin: 105, time_crystal: 6, true_self_mark: 1 }, daoExpReward: '6000000', summary: '在过去态三世同映阶观测三影合一瞬间。' },
  { eventId: 'CH6_HE06', title: '澄镜唯一微光', mapId: 'XIII-24', requiredNodeId: 'CH6_N55', requiredWorldState: 'future', rewards: { dao_origin: 110, primal_source: 6, true_self_mark: 1 }, daoExpReward: '6400000', summary: '于未来态澄镜亭捕获唯一真我余辉。' },
]);

export const CH6_REPEATABLE_EVENTS: readonly V13Ch6RepeatableEventDef[] = Object.freeze([
  { eventId: 'CH6_RE01', title: '镜海拭镜巡查', mapId: 'XIII-21', requiredNodeId: 'CH6_N07', maxCyclesPerDay: 3, rewards: { dao_origin: 55, primal_source: 3 }, daoExpReward: '2400000', summary: '日常维护万世镜海明心台。' },
  { eventId: 'CH6_RE02', title: '遗碑拓印维护', mapId: 'XIII-22', requiredNodeId: 'CH6_N22', maxCyclesPerDay: 3, rewards: { dao_origin: 60, time_crystal: 4 }, daoExpReward: '2700000', summary: '日常拓印并养护十三遗碑星纹。' },
  { eventId: 'CH6_RE03', title: '真我余影演武', mapId: 'XIII-23', requiredNodeId: 'CH6_N38', maxCyclesPerDay: 3, rewards: { dao_origin: 65, karma_shard: 8, true_self_mark: 1 }, daoExpReward: '3100000', summary: '与未来真我投影切磋，稳固真我印记。' },
  { eventId: 'CH6_RE04', title: '虚无止澜调息', mapId: 'XIII-24', requiredNodeId: 'CH6_N49', maxCyclesPerDay: 3, rewards: { dao_origin: 70, void_essence: 6 }, daoExpReward: '3400000', summary: '于虚海止澜台平复虚无余波。' },
  { eventId: 'CH6_RE05', title: '唯一真我观想', mapId: 'XIII-24', requiredNodeId: 'CH6_N59', maxCyclesPerDay: 2, rewards: { dao_origin: 85, primal_source: 4, true_self_mark: 1 }, daoExpReward: '4000000', summary: '于万影消融台静修观想，凝炼真我印记与大道本源。' },
]);

export const CH6_MAIN_QUEST_MAP: Readonly<Record<string, V13Ch6MainQuestDef>> = Object.freeze(
  Object.fromEntries(CH6_MAIN_QUESTS.map((q) => [q.questId, q]))
);
export const CH6_SIDE_QUEST_MAP: Readonly<Record<string, V13Ch6SideQuestDef>> = Object.freeze(
  Object.fromEntries(CH6_SIDE_QUESTS.map((q) => [q.questId, q]))
);
export const CH6_HIDDEN_EVENT_MAP: Readonly<Record<string, V13Ch6HiddenEventDef>> = Object.freeze(
  Object.fromEntries(CH6_HIDDEN_EVENTS.map((e) => [e.eventId, e]))
);
export const CH6_REPEATABLE_EVENT_MAP: Readonly<Record<string, V13Ch6RepeatableEventDef>> = Object.freeze(
  Object.fromEntries(CH6_REPEATABLE_EVENTS.map((e) => [e.eventId, e]))
);
