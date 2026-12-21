/**
 * Stage XIII-CONTENT-02 (WP-06): Chapter 2「万古岁月」Quests & Events Registry
 * - 8 Main Quests (CH2_MQ_01..CH2_MQ_08)
 * - 10 Independent Side Quests (CH2_SQ_01..CH2_SQ_10, non-blocking)
 * - 5 Hidden Events (CH2_HE_01..CH2_HE_05, non-blocking, mapped 1-to-1 to the 5 hidden nodes)
 * - 5 Repeatable Events (CH2_RE_01..CH2_RE_05, bounded resources only; NEVER permanent DaoFruit/Proof/Permission)
 */

import type { V13Ch2MapId } from './ch2ExplorationData';

export interface V13Ch2MainQuestDef {
  readonly questId: string;
  readonly order: number;
  readonly mapId: V13Ch2MapId;
  readonly title: string;
  readonly description: string;
  readonly prerequisiteQuestId: string | null;
  readonly requiredNodeIds: readonly string[];
  readonly requiredBossId?: 'RB04' | 'RB05' | 'RB06' | 'CB02';
  readonly requiredPermission?: 'Q2' | 'Q3';
  readonly requiredProofState?: 'S2';
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardTimeCrystal: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch2SideQuestDef {
  readonly questId: string;
  readonly mapId: V13Ch2MapId;
  readonly title: string;
  readonly description: string;
  readonly requiredNodeId: string;
  readonly nonBlocking: true;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardTimeCrystal: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch2HiddenEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch2MapId;
  readonly nodeId: string;
  readonly title: string;
  readonly description: string;
  readonly nonBlocking: true;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardTimeCrystal: number;
  readonly rewardDaoExp: string;
}

export interface V13Ch2RepeatableEventDef {
  readonly eventId: string;
  readonly mapId: V13Ch2MapId;
  readonly nodeId: string;
  readonly title: string;
  readonly description: string;
  readonly offlineEligible: boolean;
  readonly grantsPermanentGrowth: false;
  readonly rewardDaoOrigin: number;
  readonly rewardPrimalSource: number;
  readonly rewardTimeCrystal: number;
  readonly rewardDaoExp: string;
}

export const CH2_MAIN_QUESTS: readonly V13Ch2MainQuestDef[] = Object.freeze([
  {
    questId: 'CH2_MQ_01', order: 1, mapId: 'XIII-05',
    title: '初临长河·稳立彼岸',
    description: '凭 T01 祭道圆满与 Q1 权限抵达岁月长河彼岸，完成前段勘察并确立当世坐标。',
    prerequisiteQuestId: null,
    requiredNodeIds: ['CH2_N01', 'CH2_N04'],
    rewardDaoOrigin: 25, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '1200000',
  },
  {
    questId: 'CH2_MQ_02', order: 2, mapId: 'XIII-05',
    title: '岁月锚点·铸就归途',
    description: '识别岁月偏移、铸就归返锚点并击败 RB04「岁月长河守灵」，正式取得 Q2 权限。',
    prerequisiteQuestId: 'CH2_MQ_01',
    requiredNodeIds: ['CH2_N08', 'CH2_N12'],
    requiredBossId: 'RB04',
    requiredPermission: 'Q2',
    rewardDaoOrigin: 30, rewardPrimalSource: 2, rewardTimeCrystal: 1, rewardDaoExp: '1500000',
  },
  {
    questId: 'CH2_MQ_03', order: 3, mapId: 'XIII-06',
    title: '逆溯太古·纪元初探',
    description: '踏入太古纪元源头，观摩真实历史与历史投影，严守原著历史不可篡改铁律。',
    prerequisiteQuestId: 'CH2_MQ_02',
    requiredNodeIds: ['CH2_N14', 'CH2_N15', 'CH2_N16'],
    rewardDaoOrigin: 25, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '1300000',
  },
  {
    questId: 'CH2_MQ_04', order: 4, mapId: 'XIII-06',
    title: '残响辨真·守望旧史',
    description: '完成四类纪元残响多线索调查机关并击败 RB05「太古纪元战皇残影」，打通 XIII-07 入口。',
    prerequisiteQuestId: 'CH2_MQ_03',
    requiredNodeIds: ['CH2_N18', 'CH2_N19', 'CH2_N24', 'CH2_N26'],
    requiredBossId: 'RB05',
    rewardDaoOrigin: 30, rewardPrimalSource: 2, rewardTimeCrystal: 1, rewardDaoExp: '1500000',
  },
  {
    questId: 'CH2_MQ_05', order: 5, mapId: 'XIII-07',
    title: '诸天投影·当世定轴',
    description: '抵达当世诸天投影，在当世态确立主轴星轨并切入过去态获取昔世基频。',
    prerequisiteQuestId: 'CH2_MQ_04',
    requiredNodeIds: ['CH2_N28', 'CH2_N31'],
    rewardDaoOrigin: 25, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '1300000',
  },
  {
    questId: 'CH2_MQ_06', order: 6, mapId: 'XIII-07',
    title: '三态校准·镜域合一',
    description: '完成未来态频率校准并击败 RB06「未来命影」，三态合一开启未至之世门户。',
    prerequisiteQuestId: 'CH2_MQ_05',
    requiredNodeIds: ['CH2_N34', 'CH2_N40'],
    requiredBossId: 'RB06',
    rewardDaoOrigin: 30, rewardPrimalSource: 2, rewardTimeCrystal: 1, rewardDaoExp: '1500000',
  },
  {
    questId: 'CH2_MQ_07', order: 7, mapId: 'XIII-08',
    title: '未至试炼·岁月证明',
    description: '在未至之世完成未来观测与在线岁月试炼，取得岁月证明 P03（S2）、Q3 权限并击败 CB02「岁月守望者」。',
    prerequisiteQuestId: 'CH2_MQ_06',
    requiredNodeIds: ['CH2_N42', 'CH2_N45', 'CH2_N52'],
    requiredBossId: 'CB02',
    requiredPermission: 'Q3',
    requiredProofState: 'S2',
    rewardDaoOrigin: 35, rewardPrimalSource: 2, rewardTimeCrystal: 1, rewardDaoExp: '1800000',
  },
  {
    questId: 'CH2_MQ_08', order: 8, mapId: 'XIII-08',
    title: '斩道契机·万古收束',
    description: '结算 DF_S02（+26 道果，累计 52），核验 T02 突破资格并刻录第三篇「万界因果海」坐标。',
    prerequisiteQuestId: 'CH2_MQ_07',
    requiredNodeIds: ['CH2_N54', 'CH2_N55', 'CH2_N56'],
    rewardDaoOrigin: 30, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '1900000',
  },
]);

export const CH2_SIDE_QUESTS: readonly V13Ch2SideQuestDef[] = Object.freeze([
  { questId: 'CH2_SQ_01', mapId: 'XIII-05', title: '浅滩潮汐录', description: '记录光阴潮汐三次涨落规律，换取河岸定标补给。', requiredNodeId: 'CH2_N02', nonBlocking: true, rewardDaoOrigin: 18, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '400000' },
  { questId: 'CH2_SQ_02', mapId: 'XIII-05', title: '暗礁残器考', description: '回收乱流暗礁带散落的渡河道器残片。', requiredNodeId: 'CH2_N05', nonBlocking: true, rewardDaoOrigin: 18, rewardPrimalSource: 0, rewardTimeCrystal: 1, rewardDaoExp: '400000' },
  { questId: 'CH2_SQ_03', mapId: 'XIII-05', title: '断晷补刻', description: '修复断晷石阶缺失的纪年刻度。', requiredNodeId: 'CH2_N09', nonBlocking: true, rewardDaoOrigin: 20, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '450000' },
  { questId: 'CH2_SQ_04', mapId: 'XIII-06', title: '古纪战旗志', description: '整理演武废墟残留的太古战阵旗号。', requiredNodeId: 'CH2_N17', nonBlocking: true, rewardDaoOrigin: 20, rewardPrimalSource: 0, rewardTimeCrystal: 1, rewardDaoExp: '450000' },
  { questId: 'CH2_SQ_05', mapId: 'XIII-06', title: '真伪史辨', description: '为观星台补充虚假残响的典型失真特征。', requiredNodeId: 'CH2_N22', nonBlocking: true, rewardDaoOrigin: 22, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '500000' },
  { questId: 'CH2_SQ_06', mapId: 'XIII-07', title: '镜廊除雾', description: '清理现世灵脉折射阵的残余叠影。', requiredNodeId: 'CH2_N29', nonBlocking: true, rewardDaoOrigin: 20, rewardPrimalSource: 0, rewardTimeCrystal: 1, rewardDaoExp: '450000' },
  { questId: 'CH2_SQ_07', mapId: 'XIII-07', title: '昔世石桥铭', description: '在过去态拓印昔世石桥的完整铭文。', requiredNodeId: 'CH2_N30', nonBlocking: true, rewardDaoOrigin: 22, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '500000' },
  { questId: 'CH2_SQ_08', mapId: 'XIII-07', title: '未来裂隙图', description: '绘制未来态星图裂隙的安全航道。', requiredNodeId: 'CH2_N33', nonBlocking: true, rewardDaoOrigin: 22, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '500000' },
  { questId: 'CH2_SQ_09', mapId: 'XIII-08', title: '沙漏荒原测绘', description: '丈量流光沙漏荒原的时序流速边界。', requiredNodeId: 'CH2_N43', nonBlocking: true, rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '550000' },
  { questId: 'CH2_SQ_10', mapId: 'XIII-08', title: '逆岁基座整备', description: '清理逆岁权能参悟台外围浮尘，核验研究前置。', requiredNodeId: 'CH2_N48', nonBlocking: true, rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardTimeCrystal: 1, rewardDaoExp: '550000' },
]);

export const CH2_HIDDEN_EVENTS: readonly V13Ch2HiddenEventDef[] = Object.freeze([
  { eventId: 'CH2_HE_01', mapId: 'XIII-05', nodeId: 'CH2_N07', title: '旧日渡船札记', description: '解读雾岸渡船遗骸中的前人手札，获得岁月锚点稳态心得。', nonBlocking: true, rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardTimeCrystal: 2, rewardDaoExp: '500000' },
  { eventId: 'CH2_HE_02', mapId: 'XIII-06', nodeId: 'CH2_N21', title: '荒古守界剑意', description: '于过去态崖隙观摩无名守界者的护道残痕（严守历史不可改写）。', nonBlocking: true, rewardDaoOrigin: 26, rewardPrimalSource: 1, rewardTimeCrystal: 2, rewardDaoExp: '550000' },
  { eventId: 'CH2_HE_03', mapId: 'XIII-06', nodeId: 'CH2_N25', title: '太古星火余脉', description: '唤醒辨真仪底部的星火余脉，收获纯净原初本源。', nonBlocking: true, rewardDaoOrigin: 26, rewardPrimalSource: 2, rewardTimeCrystal: 2, rewardDaoExp: '550000' },
  { eventId: 'CH2_HE_04', mapId: 'XIII-07', nodeId: 'CH2_N35', title: '无名归返灯塔', description: '在未来态薄雾点亮归返灯塔，巩固异常界态应急归返路径。', nonBlocking: true, rewardDaoOrigin: 28, rewardPrimalSource: 1, rewardTimeCrystal: 2, rewardDaoExp: '600000' },
  { eventId: 'CH2_HE_05', mapId: 'XIII-08', nodeId: 'CH2_N47', title: '逆岁研究密录', description: '开启未来态秘匣，获知逆岁权能（AUTH-03）分阶参悟要点。', nonBlocking: true, rewardDaoOrigin: 30, rewardPrimalSource: 2, rewardTimeCrystal: 2, rewardDaoExp: '650000' },
]);

export const CH2_REPEATABLE_EVENTS: readonly V13Ch2RepeatableEventDef[] = Object.freeze([
  { eventId: 'CH2_RE_01', mapId: 'XIII-05', nodeId: 'CH2_N06', title: '时沙回响采晶', description: '随潮汐周期采集时沙结晶，补充道源与岁月结晶（不产永久道果）。', offlineEligible: true, grantsPermanentGrowth: false, rewardDaoOrigin: 20, rewardPrimalSource: 1, rewardTimeCrystal: 2, rewardDaoExp: '350000' },
  { eventId: 'CH2_RE_02', mapId: 'XIII-06', nodeId: 'CH2_N20', title: '纪元铭文拓印', description: '重复拓印石林外环浮现的纪元残纹，稳步累积道源与道验。', offlineEligible: true, grantsPermanentGrowth: false, rewardDaoOrigin: 22, rewardPrimalSource: 1, rewardTimeCrystal: 2, rewardDaoExp: '400000' },
  { eventId: 'CH2_RE_03', mapId: 'XIII-07', nodeId: 'CH2_N32', title: '诸天镜廊巡检', description: '巡检三态镜廊并回收析出晶尘，不重复触发三态首通奖。', offlineEligible: true, grantsPermanentGrowth: false, rewardDaoOrigin: 24, rewardPrimalSource: 1, rewardTimeCrystal: 2, rewardDaoExp: '420000' },
  { eventId: 'CH2_RE_04', mapId: 'XIII-07', nodeId: 'CH2_N39', title: '归返石阵稳压', description: '维护归返稳压石阵并收集逸散时序结晶。', offlineEligible: true, grantsPermanentGrowth: false, rewardDaoOrigin: 22, rewardPrimalSource: 1, rewardTimeCrystal: 3, rewardDaoExp: '400000' },
  { eventId: 'CH2_RE_05', mapId: 'XIII-08', nodeId: 'CH2_N49', title: '未至晶脉巡采', description: '采集未至之世外环晶脉，确保低库存玩家具备合法恢复路径。', offlineEligible: true, grantsPermanentGrowth: false, rewardDaoOrigin: 26, rewardPrimalSource: 2, rewardTimeCrystal: 3, rewardDaoExp: '450000' },
]);

export const CH2_MAIN_QUEST_MAP = Object.freeze(Object.fromEntries(CH2_MAIN_QUESTS.map((q) => [q.questId, q])));
export const CH2_SIDE_QUEST_MAP = Object.freeze(Object.fromEntries(CH2_SIDE_QUESTS.map((q) => [q.questId, q])));
export const CH2_HIDDEN_EVENT_MAP = Object.freeze(Object.fromEntries(CH2_HIDDEN_EVENTS.map((e) => [e.eventId, e])));
export const CH2_REPEATABLE_EVENT_MAP = Object.freeze(Object.fromEntries(CH2_REPEATABLE_EVENTS.map((e) => [e.eventId, e])));
