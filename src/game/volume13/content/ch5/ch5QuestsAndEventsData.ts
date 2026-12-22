/**
 * Stage XIII-CONTENT-05 (WP-01 / WP-05):
 * Chapter 5「诸世之外」Quests & Events Registry
 * - 8 Main Quests (CH5_MQ01..CH5_MQ08; cumulative 40)
 * - 10 Non-Blocking Side Quests (CH5_SQ01..CH5_SQ10; cumulative 52)
 * - 5 Hidden Events (CH5_HE01..CH5_HE05; cumulative 25 official)
 * - 5 Repeatable Events (CH5_RE01..CH5_RE05; cumulative 25)
 */

import type { V13Currencies } from '../../types';
import type { V13Ch5MapId } from './ch5ExplorationData';

export interface V13Ch5MainQuestDef {
  readonly questId: string;
  readonly order: number;
  readonly title: string;
  readonly mapId: V13Ch5MapId;
  readonly requiredNodeIds: readonly string[];
  readonly requiredBossIds: readonly string[];
  readonly requiredPrevQuestId: string | null;
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly summary: string;
}

export interface V13Ch5SideQuestDef {
  readonly questId: string;
  readonly title: string;
  readonly mapId: V13Ch5MapId;
  readonly requiredNodeId: string;
  readonly nonBlocking: true;
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly summary: string;
}

export interface V13Ch5HiddenEventDef {
  readonly eventId: string;
  readonly title: string;
  readonly mapId: V13Ch5MapId;
  readonly requiredNodeId: string;
  readonly requiredWorldState: 'present' | 'past' | 'future' | 'void';
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly summary: string;
}

export interface V13Ch5RepeatableEventDef {
  readonly eventId: string;
  readonly title: string;
  readonly mapId: V13Ch5MapId;
  readonly requiredNodeId: string;
  readonly maxCyclesPerDay: number;
  readonly rewards: Partial<V13Currencies>;
  readonly daoExpReward: string;
  readonly summary: string;
}

export const CH5_MAIN_QUESTS: readonly V13Ch5MainQuestDef[] = Object.freeze([
  { questId: 'CH5_MQ01', order: 1, title: '踏入诸世边界', mapId: 'XIII-17', requiredNodeIds: ['CH5_N01', 'CH5_N05'], requiredBossIds: [], requiredPrevQuestId: null, rewards: { dao_origin: 70, void_essence: 8, primal_source: 4 }, daoExpReward: '3500000', summary: '以T04/Q7修为踏入诸世边界前段，完成虚界潮汐观测。' },
  { questId: 'CH5_MQ02', order: 2, title: '界壁清剿与离世之阶', mapId: 'XIII-17', requiredNodeIds: ['CH5_N06'], requiredBossIds: ['RB13'], requiredPrevQuestId: 'CH5_MQ01', rewards: { dao_origin: 90, void_essence: 10, primal_source: 6 }, daoExpReward: '4500000', summary: '击败边界裂隙守卫RB13，打通XIII-17前置并满足T05突破前提。' },
  { questId: 'CH5_MQ03', order: 3, title: '存在锚点与边界试炼', mapId: 'XIII-17', requiredNodeIds: ['CH5_N07', 'CH5_N08', 'CH5_N09'], requiredBossIds: [], requiredPrevQuestId: 'CH5_MQ02', rewards: { dao_origin: 100, void_essence: 10, primal_source: 5 }, daoExpReward: '5000000', summary: '突破T05后完成边界试炼取得Q8、点亮ANCHOR-03并觉醒离世权能AUTH-05。' },
  { questId: 'CH5_MQ04', order: 4, title: '横渡无量虚无海', mapId: 'XIII-18', requiredNodeIds: ['CH5_N13', 'CH5_N16', 'CH5_N20'], requiredBossIds: [], requiredPrevQuestId: 'CH5_MQ03', rewards: { dao_origin: 95, void_essence: 10, karma_shard: 10 }, daoExpReward: '5000000', summary: '驾驭局部存在稳定度穿越无量虚无海危险潮汐。' },
  { questId: 'CH5_MQ05', order: 5, title: '离世深化与潮主镇压', mapId: 'XIII-18', requiredNodeIds: ['CH5_N22', 'CH5_N25', 'CH5_N26'], requiredBossIds: ['RB14'], requiredPrevQuestId: 'CH5_MQ04', rewards: { dao_origin: 110, primal_source: 6, karma_shard: 12 }, daoExpReward: '6000000', summary: '取得AUTH-05 A2资格并击败区域首领RB14虚无潮主。' },
  { questId: 'CH5_MQ06', order: 6, title: '被遗忘诸世的理论遗录', mapId: 'XIII-19', requiredNodeIds: ['CH5_N28', 'CH5_N33', 'CH5_N39', 'CH5_N40'], requiredBossIds: ['RB15'], requiredPrevQuestId: 'CH5_MQ05', rewards: { dao_origin: 120, primal_source: 6, karma_shard: 16 }, daoExpReward: '6500000', summary: '整理世界重构理论档案（不激活RW01..RW06）并击败RB15。' },
  { questId: 'CH5_MQ07', order: 7, title: '永恒寂静与存在吞噬者', mapId: 'XIII-20', requiredNodeIds: ['CH5_N45', 'CH5_N48', 'CH5_N51', 'CH5_N55'], requiredBossIds: ['CB05'], requiredPrevQuestId: 'CH5_MQ06', rewards: { dao_origin: 140, primal_source: 8, karma_shard: 20 }, daoExpReward: '8000000', summary: '集齐AUTH-02 A4、AUTH-04 A2与AUTH-05 A4资格，击败五阶段CB05存在吞噬者。' },
  { questId: 'CH5_MQ08', order: 8, title: '命运超脱与破命收束', mapId: 'XIII-20', requiredNodeIds: ['CH5_N56'], requiredBossIds: ['CB05'], requiredPrevQuestId: 'CH5_MQ07', rewards: { dao_origin: 160, primal_source: 10, karma_shard: 24 }, daoExpReward: '9000000', summary: '完成P04命运超脱证明S2、领取DF_S06(+28)并突破T06，收束第五篇。' },
]);

export const CH5_SIDE_QUESTS: readonly V13Ch5SideQuestDef[] = Object.freeze([
  { questId: 'CH5_SQ01', title: '界壁巡灯志', mapId: 'XIII-17', requiredNodeId: 'CH5_N03', nonBlocking: true, rewards: { dao_origin: 45, void_essence: 5 }, daoExpReward: '1800000', summary: '修复界壁残灯，记录早期诸世边界观测日志。' },
  { questId: 'CH5_SQ02', title: '离世初阶印记', mapId: 'XIII-17', requiredNodeId: 'CH5_N04', nonBlocking: true, rewards: { dao_origin: 45, primal_source: 2 }, daoExpReward: '1800000', summary: '拓印石阶上的离世道韵。' },
  { questId: 'CH5_SQ03', title: '漂流界船遗信', mapId: 'XIII-17', requiredNodeId: 'CH5_N10', nonBlocking: true, rewards: { dao_origin: 50, karma_shard: 6 }, daoExpReward: '2000000', summary: '打捞界外残骸中封存的渡界家书。' },
  { questId: 'CH5_SQ04', title: '虚无海潮汐表', mapId: 'XIII-18', requiredNodeId: 'CH5_N14', nonBlocking: true, rewards: { dao_origin: 50, void_essence: 5 }, daoExpReward: '2000000', summary: '协助灯塔港绘制安全撤离航线。' },
  { questId: 'CH5_SQ05', title: '无名观测者残碑', mapId: 'XIII-18', requiredNodeId: 'CH5_N17', nonBlocking: true, rewards: { dao_origin: 55, karma_shard: 7 }, daoExpReward: '2200000', summary: '还原旧世渡海者的真实记录。' },
  { questId: 'CH5_SQ06', title: '真我永恒初悟', mapId: 'XIII-18', requiredNodeId: 'CH5_N19', nonBlocking: true, rewards: { dao_origin: 55, primal_source: 3 }, daoExpReward: '2200000', summary: '在虚海星图台演练BP-05真我永恒构筑要点。' },
  { questId: 'CH5_SQ07', title: '古世星核铭文', mapId: 'XIII-19', requiredNodeId: 'CH5_N29', nonBlocking: true, rewards: { dao_origin: 60, karma_shard: 8 }, daoExpReward: '2400000', summary: '编目湮灭文明藏书阁中的世界稳定度手稿。' },
  { questId: 'CH5_SQ08', title: '遗世青铜古钟', mapId: 'XIII-19', requiredNodeId: 'CH5_N34', nonBlocking: true, rewards: { dao_origin: 60, void_essence: 6 }, daoExpReward: '2400000', summary: '敲响古钟安抚遗世残响。' },
  { questId: 'CH5_SQ09', title: '断因碑林校注', mapId: 'XIII-20', requiredNodeId: 'CH5_N43', nonBlocking: true, rewards: { dao_origin: 65, karma_shard: 9 }, daoExpReward: '2600000', summary: '校对断因极境碑文，为AUTH-02 A4研究提供注疏。' },
  { questId: 'CH5_SQ10', title: '寂静无声之誓', mapId: 'XIII-20', requiredNodeId: 'CH5_N49', nonBlocking: true, rewards: { dao_origin: 70, primal_source: 4, karma_shard: 8 }, daoExpReward: '2800000', summary: '于寂静密廊刻下不灭之证的个人誓铭。' },
]);

export const CH5_HIDDEN_EVENTS: readonly V13Ch5HiddenEventDef[] = Object.freeze([
  { eventId: 'CH5_HE01', title: '虚世古渡隐影', mapId: 'XIII-17', requiredNodeId: 'CH5_N11', requiredWorldState: 'void', rewards: { dao_origin: 70, void_essence: 8 }, daoExpReward: '3000000', summary: '于虚无世界态登上隐秘古渡，获得界外虚无精粹。' },
  { eventId: 'CH5_HE02', title: '沉没灯塔残光', mapId: 'XIII-18', requiredNodeId: 'CH5_N23', requiredWorldState: 'void', rewards: { dao_origin: 75, void_essence: 9, primal_source: 3 }, daoExpReward: '3200000', summary: '重启沉没灯塔密室的核心锚晶。' },
  { eventId: 'CH5_HE03', title: '纪元灰烬秘档', mapId: 'XIII-19', requiredNodeId: 'CH5_N36', requiredWorldState: 'void', rewards: { dao_origin: 80, karma_shard: 10 }, daoExpReward: '3400000', summary: '发现关于六大重构世界先期理论的尘封密卷（仅理论记载）。' },
  { eventId: 'CH5_HE04', title: '命运断桥残丝', mapId: 'XIII-20', requiredNodeId: 'CH5_N46', requiredWorldState: 'future', rewards: { dao_origin: 80, karma_shard: 12 }, daoExpReward: '3500000', summary: '于未来世界态截获一道未成型的命运丝线。' },
  { eventId: 'CH5_HE05', title: '寂静古印回响', mapId: 'XIII-20', requiredNodeId: 'CH5_N52', requiredWorldState: 'void', rewards: { dao_origin: 90, primal_source: 4, karma_shard: 12 }, daoExpReward: '3800000', summary: '于寂静藏印室触发不灭之证共鸣。' },
]);

export const CH5_REPEATABLE_EVENTS: readonly V13Ch5RepeatableEventDef[] = Object.freeze([
  { eventId: 'CH5_RE01', title: '边界裂隙巡弋', mapId: 'XIII-17', requiredNodeId: 'CH5_N12', maxCyclesPerDay: 3, rewards: { dao_origin: 40, void_essence: 4 }, daoExpReward: '1600000', summary: '日常清扫诸世边界的裂隙渗漏。' },
  { eventId: 'CH5_RE02', title: '虚无海灯塔补给', mapId: 'XIII-18', requiredNodeId: 'CH5_N24', maxCyclesPerDay: 3, rewards: { dao_origin: 45, void_essence: 5 }, daoExpReward: '1800000', summary: '日常维护虚海安全锚点并采集虚无精粹。' },
  { eventId: 'CH5_RE03', title: '遗世残影清剿', mapId: 'XIII-19', requiredNodeId: 'CH5_N37', maxCyclesPerDay: 3, rewards: { dao_origin: 50, karma_shard: 6 }, daoExpReward: '2000000', summary: '日常驱散被遗忘诸世的游离残影。' },
  { eventId: 'CH5_RE04', title: '寂静外围巡防', mapId: 'XIII-20', requiredNodeId: 'CH5_N53', maxCyclesPerDay: 3, rewards: { dao_origin: 55, karma_shard: 7 }, daoExpReward: '2200000', summary: '日常巡防永恒寂静之地外围。' },
  { eventId: 'CH5_RE05', title: '存在锚点校准演练', mapId: 'XIII-17', requiredNodeId: 'CH5_N07', maxCyclesPerDay: 3, rewards: { dao_origin: 50, primal_source: 2, void_essence: 4 }, daoExpReward: '2000000', summary: '日常校准ANCHOR-03存在锚点稳定性。' },
]);

export const CH5_MAIN_QUEST_MAP: Readonly<Record<string, V13Ch5MainQuestDef>> = Object.freeze(
  Object.fromEntries(CH5_MAIN_QUESTS.map((q) => [q.questId, q]))
);
export const CH5_SIDE_QUEST_MAP: Readonly<Record<string, V13Ch5SideQuestDef>> = Object.freeze(
  Object.fromEntries(CH5_SIDE_QUESTS.map((q) => [q.questId, q]))
);
export const CH5_HIDDEN_EVENT_MAP: Readonly<Record<string, V13Ch5HiddenEventDef>> = Object.freeze(
  Object.fromEntries(CH5_HIDDEN_EVENTS.map((e) => [e.eventId, e]))
);
export const CH5_REPEATABLE_EVENT_MAP: Readonly<Record<string, V13Ch5RepeatableEventDef>> = Object.freeze(
  Object.fromEntries(CH5_REPEATABLE_EVENTS.map((e) => [e.eventId, e]))
);
