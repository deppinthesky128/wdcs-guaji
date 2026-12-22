/**
 * Stage XIII-CONTENT-04 (WP-02): Chapter 4「大道尽头」Quests & Events
 * - 8 Main Quests (CH4_MQ_01..CH4_MQ_08; cumulative 32 / 64)
 * - 11 Side Quests (CH4_SQ_01..CH4_SQ_11; cumulative 42 / 80)
 * - 5 Hidden Events (CH4_HE_01..CH4_HE_05; cumulative 20 / 42 official)
 * - 5 Repeatable Events (CH4_RE_01..CH4_RE_05; cumulative 20 / 40)
 */

import type { V13PermissionLevel, V13ProofState } from '../../types';
import type { V13Ch4MapId } from './ch4ExplorationData';

export interface V13Ch4MainQuestDef {
  readonly questId: string;
  readonly order: number;
  readonly mapId: V13Ch4MapId;
  readonly title: string;
  readonly prerequisiteQuestId: string | null;
  readonly requiredNodeIds: readonly string[];
  readonly requiredBossId?: string;
  readonly requiredPermission?: V13PermissionLevel;
  readonly requiredProofP01State?: V13ProofState;
  readonly requiredDaoFruit?: number;
  readonly unlocksMapId?: V13Ch4MapId;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardVoidEssence: number;
  readonly rewardDaoExp: string;
  readonly summary: string;
}

export interface V13Ch4SideQuestDef {
  readonly questId: string;
  readonly mapId: V13Ch4MapId;
  readonly title: string;
  readonly requiredNodeId: string;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardVoidEssence: number;
  readonly rewardDaoExp: string;
  readonly summary: string;
}

export interface V13Ch4HiddenEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch4MapId;
  readonly requiredHiddenNodeId: string;
  readonly title: string;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardVoidEssence: number;
  readonly rewardDaoExp: string;
  readonly summary: string;
}

export interface V13Ch4RepeatableEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch4MapId;
  readonly requiredRepeatableNodeId: string;
  readonly title: string;
  readonly rewardDaoOrigin: number;
  readonly rewardVoidEssence: number;
  readonly rewardDaoExp: string;
  readonly summary: string;
}

export const CH4_MAIN_QUESTS: readonly V13Ch4MainQuestDef[] = Object.freeze([
  {
    questId: 'CH4_MQ_01',
    order: 1,
    mapId: 'XIII-13',
    title: '万道海启程',
    prerequisiteQuestId: null,
    requiredNodeIds: ['CH4_N01', 'CH4_N06'],
    requiredPermission: 'Q6',
    rewardDaoOrigin: 45,
    rewardPrimalSource: 3,
    rewardVoidEssence: 4,
    rewardDaoExp: '2200000',
    summary: '踏入万道起源之海并完成大道构筑仪坛，正式取得 Q6 权限。',
  },
  {
    questId: 'CH4_MQ_02',
    order: 2,
    mapId: 'XIII-13',
    title: '镇压万道潮主',
    prerequisiteQuestId: 'CH4_MQ_01',
    requiredNodeIds: ['CH4_N13', 'CH4_N14'],
    requiredBossId: 'RB10',
    requiredPermission: 'Q6',
    unlocksMapId: 'XIII-14',
    rewardDaoOrigin: 55,
    rewardPrimalSource: 3,
    rewardVoidEssence: 5,
    rewardDaoExp: '2800000',
    summary: '铭刻万道海心印记并击败 RB10，开启三千大道天(XIII-14)。',
  },
  {
    questId: 'CH4_MQ_03',
    order: 3,
    mapId: 'XIII-14',
    title: '三千大道融合',
    prerequisiteQuestId: 'CH4_MQ_02',
    requiredNodeIds: ['CH4_N15', 'CH4_N22'],
    requiredPermission: 'Q6',
    rewardDaoOrigin: 50,
    rewardPrimalSource: 3,
    rewardVoidEssence: 5,
    rewardDaoExp: '2600000',
    summary: '激活三千大道融合台，演练基础融合与六大构筑预设。',
  },
  {
    questId: 'CH4_MQ_04',
    order: 4,
    mapId: 'XIII-14',
    title: '破阵万象道尊影',
    prerequisiteQuestId: 'CH4_MQ_03',
    requiredNodeIds: ['CH4_N29', 'CH4_N30'],
    requiredBossId: 'RB11',
    requiredPermission: 'Q6',
    unlocksMapId: 'XIII-15',
    rewardDaoOrigin: 60,
    rewardPrimalSource: 4,
    rewardVoidEssence: 6,
    rewardDaoExp: '3200000',
    summary: '铭刻三千天心印记并击败 RB11，开启无道之境(XIII-15)。',
  },
  {
    questId: 'CH4_MQ_05',
    order: 5,
    mapId: 'XIII-15',
    title: '无道压制与斩道再悟',
    prerequisiteQuestId: 'CH4_MQ_04',
    requiredNodeIds: ['CH4_N31', 'CH4_N38'],
    requiredPermission: 'Q6',
    rewardDaoOrigin: 55,
    rewardPrimalSource: 3,
    rewardVoidEssence: 6,
    rewardDaoExp: '3000000',
    summary: '穿越无道压制环境并完成试炼坛，取得斩道(AUTH-01) A2 资格。',
  },
  {
    questId: 'CH4_MQ_06',
    order: 6,
    mapId: 'XIII-15',
    title: '斩破无道寂主',
    prerequisiteQuestId: 'CH4_MQ_05',
    requiredNodeIds: ['CH4_N45', 'CH4_N46'],
    requiredBossId: 'RB12',
    requiredPermission: 'Q6',
    unlocksMapId: 'XIII-16',
    rewardDaoOrigin: 65,
    rewardPrimalSource: 4,
    rewardVoidEssence: 7,
    rewardDaoExp: '3600000',
    summary: '铭刻无道境心印记并击败 RB12，开启大道终焉(XIII-16)。',
  },
  {
    questId: 'CH4_MQ_07',
    order: 7,
    mapId: 'XIII-16',
    title: '大道终焉与证明 P01',
    prerequisiteQuestId: 'CH4_MQ_06',
    requiredNodeIds: ['CH4_N54', 'CH4_N62', 'CH4_N63'],
    requiredBossId: 'CB04',
    requiredPermission: 'Q7',
    requiredProofP01State: 'S2',
    rewardDaoOrigin: 85,
    rewardPrimalSource: 5,
    rewardVoidEssence: 8,
    rewardDaoExp: '4800000',
    summary: '取得 Q7 权限、推进 P01 至 S2 并击败四阶段章节首领 CB04。',
  },
  {
    questId: 'CH4_MQ_08',
    order: 8,
    mapId: 'XIII-16',
    title: '第四篇收束·T05前夜',
    prerequisiteQuestId: 'CH4_MQ_07',
    requiredNodeIds: ['CH4_N64'],
    requiredPermission: 'Q7',
    requiredProofP01State: 'S2',
    requiredDaoFruit: 126,
    rewardDaoOrigin: 95,
    rewardPrimalSource: 6,
    rewardVoidEssence: 10,
    rewardDaoExp: '5500000',
    summary: '领取 DF_S05(+28 -> 126道果)并收束第四篇，完成 T05 突破前夜准备（T05 突破与第五篇保持封锁）。',
  },
]);

export const CH4_SIDE_QUESTS: readonly V13Ch4SideQuestDef[] = Object.freeze([
  // XIII-13 (3)
  { questId: 'CH4_SQ_01', mapId: 'XIII-13', title: '九道初谱校准', requiredNodeId: 'CH4_N02', rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardVoidEssence: 2, rewardDaoExp: '900000', summary: '记录九大道初始共鸣曲线。' },
  { questId: 'CH4_SQ_02', mapId: 'XIII-13', title: '生道无税考据', requiredNodeId: 'CH4_N04', rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardVoidEssence: 2, rewardDaoExp: '920000', summary: '校验生道恢复机制不附带隐性税负。' },
  { questId: 'CH4_SQ_03', mapId: 'XIII-13', title: '海眼时速测绘', requiredNodeId: 'CH4_N05', rewardDaoOrigin: 26, rewardPrimalSource: 1, rewardVoidEssence: 2, rewardDaoExp: '960000', summary: '测绘 0.35s 攻速下限与溢出转化边界。' },
  // XIII-14 (3)
  { questId: 'CH4_SQ_04', mapId: 'XIII-14', title: '双道融纹抄录', requiredNodeId: 'CH4_N16', rewardDaoOrigin: 26, rewardPrimalSource: 1, rewardVoidEssence: 2, rewardDaoExp: '1000000', summary: '抄录三千大道天基础双道融合谱系。' },
  { questId: 'CH4_SQ_05', mapId: 'XIII-14', title: '六派构筑演武录', requiredNodeId: 'CH4_N19', rewardDaoOrigin: 28, rewardPrimalSource: 1, rewardVoidEssence: 2, rewardDaoExp: '1050000', summary: '记录六大官方流派的实战差异。' },
  { questId: 'CH4_SQ_06', mapId: 'XIII-14', title: '天柱残响清理', requiredNodeId: 'CH4_N26', rewardDaoOrigin: 28, rewardPrimalSource: 1, rewardVoidEssence: 2, rewardDaoExp: '1080000', summary: '肃清北廊游离的大道残响。' },
  // XIII-15 (3)
  { questId: 'CH4_SQ_07', mapId: 'XIII-15', title: '压制层数观测志', requiredNodeId: 'CH4_N32', rewardDaoOrigin: 30, rewardPrimalSource: 1, rewardVoidEssence: 3, rewardDaoExp: '1150000', summary: '测定无道之境三层压制与恢复窗口。' },
  { questId: 'CH4_SQ_08', mapId: 'XIII-15', title: '稳态锚台修缮', requiredNodeId: 'CH4_N35', rewardDaoOrigin: 30, rewardPrimalSource: 1, rewardVoidEssence: 3, rewardDaoExp: '1180000', summary: '稳固无道稳态锚台，保障环境压制完全可恢复。' },
  { questId: 'CH4_SQ_09', mapId: 'XIII-15', title: '虚无精粹提纯', requiredNodeId: 'CH4_N36', rewardDaoOrigin: 32, rewardPrimalSource: 2, rewardVoidEssence: 4, rewardDaoExp: '1220000', summary: '提纯沉积带虚无精粹，充实 T05 前置储备。' },
  // XIII-16 (2)
  { questId: 'CH4_SQ_10', mapId: 'XIII-16', title: '终焉律令残篇', requiredNodeId: 'CH4_N49', rewardDaoOrigin: 34, rewardPrimalSource: 2, rewardVoidEssence: 3, rewardDaoExp: '1300000', summary: '破译终焉律令石碑上的四阶段节拍。' },
  { questId: 'CH4_SQ_11', mapId: 'XIII-16', title: '斩道锋芒印证', requiredNodeId: 'CH4_N51', rewardDaoOrigin: 36, rewardPrimalSource: 2, rewardVoidEssence: 4, rewardDaoExp: '1350000', summary: '印证斩道权能破除大道封锁的精准时序。' },
]);

export const CH4_HIDDEN_EVENTS: readonly V13Ch4HiddenEventDef[] = Object.freeze([
  { eventId: 'CH4_HE_01', mapId: 'XIII-13', requiredHiddenNodeId: 'CH4_N09', title: '沉海古道碑启示', rewardDaoOrigin: 36, rewardPrimalSource: 2, rewardVoidEssence: 3, rewardDaoExp: '1400000', summary: '解读沉海古道碑，获得大道原初感悟。' },
  { eventId: 'CH4_HE_02', mapId: 'XIII-14', requiredHiddenNodeId: 'CH4_N24', title: '三道衍化残卷', rewardDaoOrigin: 40, rewardPrimalSource: 2, rewardVoidEssence: 3, rewardDaoExp: '1500000', summary: '在秘阁参悟三道进阶融合残卷。' },
  { eventId: 'CH4_HE_03', mapId: 'XIII-15', requiredHiddenNodeId: 'CH4_N39', title: '斩道旧器共鸣', rewardDaoOrigin: 42, rewardPrimalSource: 2, rewardVoidEssence: 4, rewardDaoExp: '1600000', summary: '与隐寂深井中的斩道旧器产生共鸣。' },
  { eventId: 'CH4_HE_04', mapId: 'XIII-16', requiredHiddenNodeId: 'CH4_N55', title: '暗星虚无矿脉', rewardDaoOrigin: 45, rewardPrimalSource: 2, rewardVoidEssence: 5, rewardDaoExp: '1700000', summary: '开采终焉暗星之下隐藏的虚无精粹矿脉。' },
  { eventId: 'CH4_HE_05', mapId: 'XIII-16', requiredHiddenNodeId: 'CH4_N60', title: '九道镜壁全映', rewardDaoOrigin: 48, rewardPrimalSource: 3, rewardVoidEssence: 5, rewardDaoExp: '1850000', summary: '在镜壁秘藏中映照九大道完整谱系。' },
]);

export const CH4_REPEATABLE_EVENTS: readonly V13Ch4RepeatableEventDef[] = Object.freeze([
  { eventId: 'CH4_RE_01', mapId: 'XIII-13', requiredRepeatableNodeId: 'CH4_N10', title: '万道潮汐周采', rewardDaoOrigin: 18, rewardVoidEssence: 2, rewardDaoExp: '620000', summary: '周期采集万道潮汐微尘。' },
  { eventId: 'CH4_RE_02', mapId: 'XIII-14', requiredRepeatableNodeId: 'CH4_N25', title: '天穹道火淬炼', rewardDaoOrigin: 20, rewardVoidEssence: 2, rewardDaoExp: '680000', summary: '周期淬炼三千大道天道火。' },
  { eventId: 'CH4_RE_03', mapId: 'XIII-15', requiredRepeatableNodeId: 'CH4_N40', title: '无道虚无巡采', rewardDaoOrigin: 22, rewardVoidEssence: 3, rewardDaoExp: '740000', summary: '周期巡采无道之境虚无精粹。' },
  { eventId: 'CH4_RE_04', mapId: 'XIII-16', requiredRepeatableNodeId: 'CH4_N56', title: '终焉律令校准', rewardDaoOrigin: 24, rewardVoidEssence: 3, rewardDaoExp: '800000', summary: '周期校准终焉律令碑文。' },
  { eventId: 'CH4_RE_05', mapId: 'XIII-16', requiredRepeatableNodeId: 'CH4_N61', title: '终焉余烬巡礼', rewardDaoOrigin: 26, rewardVoidEssence: 3, rewardDaoExp: '860000', summary: '周期巡礼大道终焉余烬。' },
]);

export const CH4_MAIN_QUEST_MAP = Object.freeze(Object.fromEntries(CH4_MAIN_QUESTS.map((q) => [q.questId, q])));
export const CH4_SIDE_QUEST_MAP = Object.freeze(Object.fromEntries(CH4_SIDE_QUESTS.map((q) => [q.questId, q])));
export const CH4_HIDDEN_EVENT_MAP = Object.freeze(Object.fromEntries(CH4_HIDDEN_EVENTS.map((e) => [e.eventId, e])));
export const CH4_REPEATABLE_EVENT_MAP = Object.freeze(Object.fromEntries(CH4_REPEATABLE_EVENTS.map((e) => [e.eventId, e])));
