/**
 * Stage XIII-CONTENT-03 (WP-01..WP-06): Chapter 3「诸世因果」Quests & Events
 * Exact frozen chapter budgets:
 * - Main Quests: 8 (CH3_MQ_01..CH3_MQ_08; cumulative 24)
 * - Side Quests: 12 (CH3_SQ_01..CH3_SQ_12; cumulative 31)
 * - Hidden Events: 6 (CH3_HE_01..CH3_HE_06; cumulative 15)
 * - Repeatable Events: 5 (CH3_RE_01..CH3_RE_05; cumulative 15)
 */

import type { V13PermissionLevel, V13RealmStage } from '../../types';
import type { V13Ch3MapId } from './ch3ExplorationData';

export interface V13Ch3MainQuestDef {
  readonly questId: string;
  readonly order: number;
  readonly mapId: V13Ch3MapId;
  readonly title: string;
  readonly summary: string;
  readonly prerequisiteQuestId: string | null;
  readonly requiredNodeIds: readonly string[];
  readonly requiredBossId: 'RB07' | 'RB08' | 'RB09' | 'CB03' | null;
  readonly requiredPermission: V13PermissionLevel | null;
  readonly requiredStage: V13RealmStage | null;
  readonly requiredProofP02State: 'S1' | 'S2' | null;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardKarmaShard: number;
  readonly rewardTimeCrystal: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch3SideQuestDef {
  readonly questId: string;
  readonly mapId: V13Ch3MapId;
  readonly title: string;
  readonly summary: string;
  readonly requiredNodeId: string;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardKarmaShard: number;
  readonly rewardTimeCrystal: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch3HiddenEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch3MapId;
  readonly nodeId: string;
  readonly title: string;
  readonly summary: string;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardKarmaShard: number;
  readonly rewardTimeCrystal: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch3RepeatableEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch3MapId;
  readonly nodeId: string;
  readonly title: string;
  readonly summary: string;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardKarmaShard: number;
  readonly rewardTimeCrystal: number;
  readonly rewardDaoExp: string;
}

export const CH3_MAIN_QUESTS: readonly V13Ch3MainQuestDef[] = Object.freeze([
  {
    questId: 'CH3_MQ_01', order: 1, mapId: 'XIII-09',
    title: '初入因果海·根脉启树',
    summary: '探索万界因果海初阶区域，架设因果锚点基座并在线开启因果树(Q4)。',
    prerequisiteQuestId: null,
    requiredNodeIds: ['CH3_N01', 'CH3_N03', 'CH3_N05'],
    requiredBossId: null, requiredPermission: 'Q4', requiredStage: 'T02', requiredProofP02State: null,
    rewardDaoOrigin: 40, rewardPrimalSource: 2, rewardKarmaShard: 4, rewardTimeCrystal: 0, rewardDaoExp: '4000000',
  },
  {
    questId: 'CH3_MQ_02', order: 2, mapId: 'XIII-09',
    title: '平息因果潮汐',
    summary: '完成 XIII-09 因果海眼探索并击败区域首领 RB07「因果潮汐使」。',
    prerequisiteQuestId: 'CH3_MQ_01',
    requiredNodeIds: ['CH3_N13', 'CH3_N14'],
    requiredBossId: 'RB07', requiredPermission: 'Q4', requiredStage: 'T02', requiredProofP02State: null,
    rewardDaoOrigin: 45, rewardPrimalSource: 3, rewardKarmaShard: 4, rewardTimeCrystal: 0, rewardDaoExp: '5000000',
  },
  {
    questId: 'CH3_MQ_03', order: 3, mapId: 'XIII-10',
    title: '命运交汇·破命初悟',
    summary: '调查命运交汇之地的三处交汇点，通过破命试锋石取得破命 A1 资格。',
    prerequisiteQuestId: 'CH3_MQ_02',
    requiredNodeIds: ['CH3_N17', 'CH3_N20', 'CH3_N24', 'CH3_N25'],
    requiredBossId: null, requiredPermission: 'Q4', requiredStage: 'T02', requiredProofP02State: null,
    rewardDaoOrigin: 45, rewardPrimalSource: 2, rewardKarmaShard: 4, rewardTimeCrystal: 2, rewardDaoExp: '5000000',
  },
  {
    questId: 'CH3_MQ_04', order: 4, mapId: 'XIII-10',
    title: '斩断宿命织网',
    summary: '凝聚 XIII-10 道果印记并击败区域首领 RB08「命运织主」。',
    prerequisiteQuestId: 'CH3_MQ_03',
    requiredNodeIds: ['CH3_N29', 'CH3_N30'],
    requiredBossId: 'RB08', requiredPermission: 'Q4', requiredStage: 'T02', requiredProofP02State: null,
    rewardDaoOrigin: 50, rewardPrimalSource: 3, rewardKarmaShard: 5, rewardTimeCrystal: 2, rewardDaoExp: '6000000',
  },
  {
    questId: 'CH3_MQ_05', order: 5, mapId: 'XIII-11',
    title: '轮回古录·因果明镜',
    summary: '查证无尽轮回天古录与因果称量古殿，确认始祖彻底归墟并击败 RB09「轮回引渡者」。',
    prerequisiteQuestId: 'CH3_MQ_04',
    requiredNodeIds: ['CH3_N33', 'CH3_N39', 'CH3_N45', 'CH3_N46'],
    requiredBossId: 'RB09', requiredPermission: 'Q4', requiredStage: 'T02', requiredProofP02State: null,
    rewardDaoOrigin: 55, rewardPrimalSource: 3, rewardKarmaShard: 5, rewardTimeCrystal: 3, rewardDaoExp: '6000000',
  },
  {
    questId: 'CH3_MQ_06', order: 6, mapId: 'XIII-12',
    title: '因果尽头·收束证道',
    summary: '完成 XIII-12 在线因果收束试炼(Q5)、击败 CB03「因果执掌者」并将因果证明 P02 推进至 S2。',
    prerequisiteQuestId: 'CH3_MQ_05',
    requiredNodeIds: ['CH3_N49', 'CH3_N52', 'CH3_N53', 'CH3_N54'],
    requiredBossId: 'CB03', requiredPermission: 'Q5', requiredStage: 'T02', requiredProofP02State: 'S2',
    rewardDaoOrigin: 60, rewardPrimalSource: 4, rewardKarmaShard: 6, rewardTimeCrystal: 4, rewardDaoExp: '8000000',
  },
  {
    questId: 'CH3_MQ_07', order: 7, mapId: 'XIII-12',
    title: '断因突破·逆岁后置',
    summary: '突破至 T03「超脱二重·断因」，踏入逆岁后置长廊并完成逆岁后置试炼。',
    prerequisiteQuestId: 'CH3_MQ_06',
    requiredNodeIds: ['CH3_N55', 'CH3_N59', 'CH3_N61'],
    requiredBossId: 'CB03', requiredPermission: 'Q5', requiredStage: 'T03', requiredProofP02State: 'S2',
    rewardDaoOrigin: 65, rewardPrimalSource: 4, rewardKarmaShard: 4, rewardTimeCrystal: 8, rewardDaoExp: '10000000',
  },
  {
    questId: 'CH3_MQ_08', order: 8, mapId: 'XIII-12',
    title: '诸世因果·逆岁收束',
    summary: '突破至 T04「超脱三重·逆岁」并完成收束亭终结校验，正式收束第三篇。',
    prerequisiteQuestId: 'CH3_MQ_07',
    requiredNodeIds: ['CH3_N63', 'CH3_N64'],
    requiredBossId: 'CB03', requiredPermission: 'Q5', requiredStage: 'T04', requiredProofP02State: 'S2',
    rewardDaoOrigin: 70, rewardPrimalSource: 4, rewardKarmaShard: 4, rewardTimeCrystal: 8, rewardDaoExp: '6000000',
  },
]);

export const CH3_SIDE_QUESTS: readonly V13Ch3SideQuestDef[] = Object.freeze([
  { questId: 'CH3_SQ_01', mapId: 'XIII-09', title: '断流因果礁考据', summary: '整理断流因果礁的旧世无主丝线记录。', requiredNodeId: 'CH3_N02', rewardDaoOrigin: 20, rewardPrimalSource: 1, rewardKarmaShard: 2, rewardTimeCrystal: 0, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_02', mapId: 'XIII-09', title: '众生愿丝轻抚', summary: '归拢众生愿丝浅滩的微光印记。', requiredNodeId: 'CH3_N06', rewardDaoOrigin: 20, rewardPrimalSource: 0, rewardKarmaShard: 2, rewardTimeCrystal: 0, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_03', mapId: 'XIII-09', title: '逆潮反噬观测志', summary: '记录过去态下因果逆潮涡旋的波动周期。', requiredNodeId: 'CH3_N07', rewardDaoOrigin: 22, rewardPrimalSource: 1, rewardKarmaShard: 2, rewardTimeCrystal: 1, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_04', mapId: 'XIII-10', title: '真史界线拓片', summary: '拓印既定真史石廊的边界铭文，谨记不可改写原著真史。', requiredNodeId: 'CH3_N18', rewardDaoOrigin: 20, rewardPrimalSource: 0, rewardKarmaShard: 2, rewardTimeCrystal: 0, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_05', mapId: 'XIII-10', title: '破命古篆译注', summary: '整理破命古篆残碑上的第一重破锁法门。', requiredNodeId: 'CH3_N19', rewardDaoOrigin: 22, rewardPrimalSource: 1, rewardKarmaShard: 2, rewardTimeCrystal: 0, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_06', mapId: 'XIII-10', title: '万界命灯巡检', summary: '巡检命灯长阶，稳固三盏微弱命灯。', requiredNodeId: 'CH3_N23', rewardDaoOrigin: 22, rewardPrimalSource: 1, rewardKarmaShard: 2, rewardTimeCrystal: 1, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_07', mapId: 'XIII-11', title: '往生渡口纪事', summary: '核对往生因果渡口的生灭名册。', requiredNodeId: 'CH3_N32', rewardDaoOrigin: 22, rewardPrimalSource: 0, rewardKarmaShard: 2, rewardTimeCrystal: 0, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_08', mapId: 'XIII-11', title: '古地府旧档追思', summary: '于映照碑前静观旧纪元轮回旧档（有无历史记录皆可圆满）。', requiredNodeId: 'CH3_N34', rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardKarmaShard: 2, rewardTimeCrystal: 1, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_09', mapId: 'XIII-11', title: '六道残环余韵', summary: '复核六道残环校准阵的稳态参数。', requiredNodeId: 'CH3_N36', rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardKarmaShard: 2, rewardTimeCrystal: 1, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_10', mapId: 'XIII-12', title: '终因残阶铭文', summary: '抄录终因断界残阶的因果收束法语。', requiredNodeId: 'CH3_N48', rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardKarmaShard: 2, rewardTimeCrystal: 1, rewardDaoExp: '1500000' },
  { questId: 'CH3_SQ_11', mapId: 'XIII-12', title: '逆岁长廊定标', summary: '在逆岁后置长廊建立三处防偏移路标。', requiredNodeId: 'CH3_N57', rewardDaoOrigin: 25, rewardPrimalSource: 1, rewardKarmaShard: 1, rewardTimeCrystal: 3, rewardDaoExp: '2000000' },
  { questId: 'CH3_SQ_12', mapId: 'XIII-12', title: '万道门扉远眺记', summary: '记录万道门扉外缘逸散的初阶大道气息（不提前开启第四篇）。', requiredNodeId: 'CH3_N63', rewardDaoOrigin: 25, rewardPrimalSource: 1, rewardKarmaShard: 1, rewardTimeCrystal: 3, rewardDaoExp: '2000000' },
]);

export const CH3_HIDDEN_EVENTS: readonly V13Ch3HiddenEventDef[] = Object.freeze([
  { eventId: 'CH3_HE_01', mapId: 'XIII-09', nodeId: 'CH3_N10', title: '沉没灯塔的最后航标', summary: '重燃沉没因果灯塔残火，获取旧纪元航道心得。', rewardDaoOrigin: 28, rewardPrimalSource: 1, rewardKarmaShard: 3, rewardTimeCrystal: 0, rewardDaoExp: '2000000' },
  { eventId: 'CH3_HE_02', mapId: 'XIII-10', nodeId: 'CH3_N22', title: '逆命孤舟的无名舵手', summary: '参悟孤舟船舷留下的抗命道纹，领悟破命心法。', rewardDaoOrigin: 28, rewardPrimalSource: 1, rewardKarmaShard: 3, rewardTimeCrystal: 1, rewardDaoExp: '2000000' },
  { eventId: 'CH3_HE_03', mapId: 'XIII-10', nodeId: 'CH3_N28', title: '断弦密阁的七音回响', summary: '聆听崩断命弦的余音，凝炼纯净因果碎片。', rewardDaoOrigin: 30, rewardPrimalSource: 1, rewardKarmaShard: 3, rewardTimeCrystal: 1, rewardDaoExp: '2000000' },
  { eventId: 'CH3_HE_04', mapId: 'XIII-11', nodeId: 'CH3_N38', title: '忘川沉碑的极古道韵', summary: '拂去无字沉碑尘埃，汲取极古纪元的纯粹道韵。', rewardDaoOrigin: 30, rewardPrimalSource: 1, rewardKarmaShard: 3, rewardTimeCrystal: 1, rewardDaoExp: '2000000' },
  { eventId: 'CH3_HE_05', mapId: 'XIII-11', nodeId: 'CH3_N44', title: '古渡残灯的彼岸清光', summary: '护持古渡残灯微焰，得见轮回之外一丝清光。', rewardDaoOrigin: 30, rewardPrimalSource: 1, rewardKarmaShard: 3, rewardTimeCrystal: 2, rewardDaoExp: '2000000' },
  { eventId: 'CH3_HE_06', mapId: 'XIII-12', nodeId: 'CH3_N58', title: '无影阁的纯净晶尘', summary: '在无影阁拾取不沾因果的纯净原初与岁月结晶。', rewardDaoOrigin: 34, rewardPrimalSource: 2, rewardKarmaShard: 3, rewardTimeCrystal: 4, rewardDaoExp: '2500000' },
]);

export const CH3_REPEATABLE_EVENTS: readonly V13Ch3RepeatableEventDef[] = Object.freeze([
  { eventId: 'CH3_RE_01', mapId: 'XIII-09', nodeId: 'CH3_N12', title: '因果碎片定期打捞', summary: '按周期打捞万界因果海漂浮碎片。', rewardDaoOrigin: 16, rewardPrimalSource: 0, rewardKarmaShard: 2, rewardTimeCrystal: 0, rewardDaoExp: '1000000' },
  { eventId: 'CH3_RE_02', mapId: 'XIII-10', nodeId: 'CH3_N26', title: '命丝纺轮定期采撷', summary: '按周期采撷命运交汇地的无主命丝晶体。', rewardDaoOrigin: 16, rewardPrimalSource: 0, rewardKarmaShard: 2, rewardTimeCrystal: 1, rewardDaoExp: '1000000' },
  { eventId: 'CH3_RE_03', mapId: 'XIII-11', nodeId: 'CH3_N42', title: '轮回尘砂定期淘洗', summary: '按周期淘洗无尽轮回天尘砂。', rewardDaoOrigin: 18, rewardPrimalSource: 1, rewardKarmaShard: 2, rewardTimeCrystal: 1, rewardDaoExp: '1200000' },
  { eventId: 'CH3_RE_04', mapId: 'XIII-12', nodeId: 'CH3_N56', title: '因果余晖定期凝晶', summary: '按周期凝练因果尽头白雾中的因果晶体。', rewardDaoOrigin: 20, rewardPrimalSource: 1, rewardKarmaShard: 3, rewardTimeCrystal: 1, rewardDaoExp: '1500000' },
  { eventId: 'CH3_RE_05', mapId: 'XIII-12', nodeId: 'CH3_N62', title: '岁月逆潮定期采晶', summary: '按周期采收逆岁后置长廊的岁月结晶。', rewardDaoOrigin: 20, rewardPrimalSource: 1, rewardKarmaShard: 1, rewardTimeCrystal: 3, rewardDaoExp: '1500000' },
]);

export const CH3_MAIN_QUEST_MAP = Object.freeze(Object.fromEntries(CH3_MAIN_QUESTS.map((q) => [q.questId, q])));
export const CH3_SIDE_QUEST_MAP = Object.freeze(Object.fromEntries(CH3_SIDE_QUESTS.map((q) => [q.questId, q])));
export const CH3_HIDDEN_EVENT_MAP = Object.freeze(Object.fromEntries(CH3_HIDDEN_EVENTS.map((e) => [e.eventId, e])));
export const CH3_REPEATABLE_EVENT_MAP = Object.freeze(Object.fromEntries(CH3_REPEATABLE_EVENTS.map((e) => [e.eventId, e])));
