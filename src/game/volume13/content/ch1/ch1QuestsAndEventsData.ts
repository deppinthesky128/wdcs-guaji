/**
 * Stage XIII-CONTENT-01 (WP-03):
 * Chapter 1「高原余烬」Complete Quest & Event Registry:
 * - 8 Main Quests (MQ_CH1_01..MQ_CH1_08, causal chain across XIII-01..04)
 * - 9 Independent Side Quests (SQ_CH1_01..SQ_CH1_09, NEVER block mainline)
 * - 4 Hidden Events (HE_CH1_01..HE_CH1_04, NEVER required for T01, NOT double-counted in 48 nodes)
 * - 5 Repeatable Events (RE_CH1_01..RE_CH1_05, NEVER grant DaoFruit/permissions/one-time achievements, NOT double-counted in 48 nodes)
 */

import type { Ch1OfficialMapId } from './ch1ExplorationData';

export interface Ch1MainQuestDef {
  readonly questId: string;
  readonly order: number;
  readonly mapId: Ch1OfficialMapId;
  readonly title: string;
  readonly description: string;
  readonly prereqQuestId: string | null;
  readonly requiredNodeIds: readonly string[];
  readonly requiredBossId: 'RB01' | 'RB02' | 'RB03' | 'CB01' | null;
  readonly requiresQ1?: boolean;
  readonly unlocksMapId: Ch1OfficialMapId | null;
  readonly daoOriginReward: number;
  readonly primalSourceReward: number;
  readonly daoExpReward: string; // BigInt string
}

export interface Ch1SideQuestDef {
  readonly questId: string;
  readonly mapId: Ch1OfficialMapId;
  readonly title: string;
  readonly description: string;
  readonly requiredNodeId: string;
  readonly blocksMainline: false;
  readonly daoOriginReward: number;
  readonly primalSourceReward: number;
  readonly daoExpReward: string;
}

export interface Ch1HiddenEventDef {
  readonly eventId: string;
  readonly mapId: Ch1OfficialMapId;
  readonly title: string;
  readonly triggerCondition: string;
  readonly requiredNodeId: string;
  readonly loreFragment: string;
  readonly requiredForT01: false;
  readonly countedIn48Nodes: false;
  readonly daoOriginReward: number;
  readonly daoExpReward: string;
}

export interface Ch1RepeatableEventDef {
  readonly eventId: string;
  readonly mapId: Ch1OfficialMapId;
  readonly title: string;
  readonly description: string;
  readonly cooldownLabel: string;
  readonly grantsDaoFruit: false;
  readonly grantsPermission: false;
  readonly grantsOneTimeAchievement: false;
  readonly countedIn48Nodes: false;
  readonly daoOriginReward: number;
  readonly primalSourceReward: number;
  readonly daoExpReward: string;
}

/**
 * 8 Main Quests: total rewards = 160 dao_origin (20 each), 8 primal_source (1 each), 4,800,000 daoExp (600,000 each).
 */
export const CH1_MAIN_QUESTS: readonly Ch1MainQuestDef[] = Object.freeze([
  {
    questId: 'MQ_CH1_01', order: 1, mapId: 'XIII-01',
    title: '余烬初踏·勘察寂灭灰原',
    description: '踏入高原寂灭之墟，完成前段节点勘察，确认十大始祖已彻底寂灭且诡异源头不再复苏。',
    prereqQuestId: null,
    requiredNodeIds: ['CH1_N01', 'CH1_N02', 'CH1_N04'],
    requiredBossId: null,
    unlocksMapId: null,
    daoOriginReward: 20, primalSourceReward: 1, daoExpReward: '600000',
  },
  {
    questId: 'MQ_CH1_02', order: 2, mapId: 'XIII-01',
    title: '熄火镇墟·击败高原余烬之主',
    description: '平息余烬核心熔池，击败区域首领 RB01「高原余烬之主」并提取灰原原初样本，打通前往黑暗祭坛残界的通道。',
    prereqQuestId: 'MQ_CH1_01',
    requiredNodeIds: ['CH1_N09', 'CH1_N10'],
    requiredBossId: 'RB01',
    unlocksMapId: 'XIII-02',
    daoOriginReward: 20, primalSourceReward: 1, daoExpReward: '600000',
  },
  {
    questId: 'MQ_CH1_03', order: 3, mapId: 'XIII-02',
    title: '断坛清源·拆解无主祭阵',
    description: '深入黑暗祭坛残界，拆解无主阵盘并解读回廊底层逆纹，追查仿刻道纹的真正来历。',
    prereqQuestId: 'MQ_CH1_02',
    requiredNodeIds: ['CH1_N11', 'CH1_N14', 'CH1_N15'],
    requiredBossId: null,
    unlocksMapId: null,
    daoOriginReward: 20, primalSourceReward: 1, daoExpReward: '600000',
  },
  {
    questId: 'MQ_CH1_04', order: 4, mapId: 'XIII-02',
    title: '残魂归寂·击破祭坛残魂聚合体',
    description: '击破盘踞黑坛中心的 RB02「祭坛残魂聚合体」，完成第二份原初采样并开启万古无声之地入口。',
    prereqQuestId: 'MQ_CH1_03',
    requiredNodeIds: ['CH1_N20', 'CH1_N22'],
    requiredBossId: 'RB02',
    unlocksMapId: 'XIII-03',
    daoOriginReward: 20, primalSourceReward: 1, daoExpReward: '600000',
  },
  {
    questId: 'MQ_CH1_05', order: 5, mapId: 'XIII-03',
    title: '无声问道·校准静默道则',
    description: '横渡万古无声之地，借折光道镜池与万古沉钟亭校准自身祭道根基，锁定铜棺遗迹方位。',
    prereqQuestId: 'MQ_CH1_04',
    requiredNodeIds: ['CH1_N23', 'CH1_N27', 'CH1_N28'],
    requiredBossId: null,
    unlocksMapId: null,
    daoOriginReward: 20, primalSourceReward: 1, daoExpReward: '600000',
  },
  {
    questId: 'MQ_CH1_06', order: 6, mapId: 'XIII-03',
    title: '静域破关·击败万古沉寂守灵',
    description: '击败万古无声之地法则守灵 RB03「万古沉寂守灵」，完成第三份采样并开启铜棺遗迹。',
    prereqQuestId: 'MQ_CH1_05',
    requiredNodeIds: ['CH1_N32', 'CH1_N34'],
    requiredBossId: 'RB03',
    unlocksMapId: 'XIII-04',
    daoOriginReward: 20, primalSourceReward: 1, daoExpReward: '600000',
  },
  {
    questId: 'MQ_CH1_07', order: 7, mapId: 'XIII-04',
    title: '青铜外迹·完成第一篇核心研究',
    description: '在铜棺遗迹汇总四域原初采样并校准原初法则星盘，完成第一篇核心研究并具备授予 Q1 权限的资格。',
    prereqQuestId: 'MQ_CH1_06',
    requiredNodeIds: ['CH1_N35', 'CH1_N44', 'CH1_N46', 'CH1_N48'],
    requiredBossId: null,
    unlocksMapId: null,
    daoOriginReward: 20, primalSourceReward: 1, daoExpReward: '600000',
  },
  {
    questId: 'MQ_CH1_08', order: 8, mapId: 'XIII-04',
    title: '原初问心·击败章节首领 CB01',
    description: '获得 Q1 权限后直面铜棺遗迹深处的章节首领 CB01「原初残念」，历经三阶段问心试炼并完成第一篇核心闭环。',
    prereqQuestId: 'MQ_CH1_07',
    requiredNodeIds: ['CH1_N47', 'CH1_N48'],
    requiredBossId: 'CB01',
    requiresQ1: true,
    unlocksMapId: null,
    daoOriginReward: 20, primalSourceReward: 1, daoExpReward: '600000',
  },
]);

/** 9 Independent Side Quests (never block mainline, never required for T01) */
export const CH1_SIDE_QUESTS: readonly Ch1SideQuestDef[] = Object.freeze([
  {
    questId: 'SQ_CH1_01', mapId: 'XIII-01', title: '收敛断剑孤意',
    description: '为断剑余烬坡中的残兵立冢，安抚远古征战遗留的微弱剑意。',
    requiredNodeId: 'CH1_N03', blocksMainline: false, daoOriginReward: 12, primalSourceReward: 0, daoExpReward: '200000',
  },
  {
    questId: 'SQ_CH1_02', mapId: 'XIII-01', title: '灰原石灯续明',
    description: '排查石灯列阵边缘三盏暗灯，记录高原冷却后的风蚀节律。',
    requiredNodeId: 'CH1_N04', blocksMainline: false, daoOriginReward: 12, primalSourceReward: 0, daoExpReward: '200000',
  },
  {
    questId: 'SQ_CH1_03', mapId: 'XIII-01', title: '拾遗残碑古字',
    description: '拓印残火映照碑背面的残缺古篆，补充第一篇道韵档案。',
    requiredNodeId: 'CH1_N06', blocksMainline: false, daoOriginReward: 14, primalSourceReward: 0, daoExpReward: '220000',
  },
  {
    questId: 'SQ_CH1_04', mapId: 'XIII-02', title: '黑曜石芯提纯',
    description: '从倒塌黑曜石柱中分离杂质，提取稳定道源晶屑。',
    requiredNodeId: 'CH1_N13', blocksMainline: false, daoOriginReward: 14, primalSourceReward: 0, daoExpReward: '220000',
  },
  {
    questId: 'SQ_CH1_05', mapId: 'XIII-02', title: '残界孤愿归尘',
    description: '引导旧世祈愿裂隙中滞留的微弱祈念回归诸天长河。',
    requiredNodeId: 'CH1_N17', blocksMainline: false, daoOriginReward: 15, primalSourceReward: 0, daoExpReward: '240000',
  },
  {
    questId: 'SQ_CH1_06', mapId: 'XIII-03', title: '悬沙纪年校准',
    description: '测算凝滞沙漏谷的灰沙沉降速率，记录无声带时空常数。',
    requiredNodeId: 'CH1_N24', blocksMainline: false, daoOriginReward: 15, primalSourceReward: 0, daoExpReward: '240000',
  },
  {
    questId: 'SQ_CH1_07', mapId: 'XIII-03', title: '白霜晶簇采编',
    description: '按纯净度分级采集白霜石林晶簇，用作辅助推演耗材。',
    requiredNodeId: 'CH1_N30', blocksMainline: false, daoOriginReward: 16, primalSourceReward: 0, daoExpReward: '260000',
  },
  {
    questId: 'SQ_CH1_08', mapId: 'XIII-04', title: '枯药圃泥土鉴定',
    description: '分析无名枯药圃残土成分，留存线索以待后篇印证（不提前揭秘）。',
    requiredNodeId: 'CH1_N41', blocksMainline: false, daoOriginReward: 18, primalSourceReward: 0, daoExpReward: '280000',
  },
  {
    questId: 'SQ_CH1_09', mapId: 'XIII-04', title: '青铜阶问心录',
    description: '在问心青铜阶刻下自身祭道圆满前的悟道札记。',
    requiredNodeId: 'CH1_N45', blocksMainline: false, daoOriginReward: 18, primalSourceReward: 0, daoExpReward: '280000',
  },
]);

/** 4 Hidden Events (1 per map; never required for T01; never double-counted in the 48 nodes) */
export const CH1_HIDDEN_EVENTS: readonly Ch1HiddenEventDef[] = Object.freeze([
  {
    eventId: 'HE_CH1_01', mapId: 'XIII-01', title: '灰原微尘中的无名叹息',
    triggerCondition: '完成 XIII-01 节点 CH1_N08「旧世因果残丝」后静观灰原风向',
    requiredNodeId: 'CH1_N08',
    loreFragment: '灰烬深处掠过一缕不属于始祖、亦不属于诸天的古老叹息，转瞬即逝。',
    requiredForT01: false, countedIn48Nodes: false, daoOriginReward: 15, daoExpReward: '300000',
  },
  {
    eventId: 'HE_CH1_02', mapId: 'XIII-02', title: '残坛倒影里的三道虚影',
    triggerCondition: '完成 XIII-02 节点 CH1_N18「虚空折射镜面」后凝视镜面裂纹',
    requiredNodeId: 'CH1_N18',
    loreFragment: '裂镜中曾映出三道并肩独行的背影，各自镇压一方纪元，却未留只言片语。',
    requiredForT01: false, countedIn48Nodes: false, daoOriginReward: 15, daoExpReward: '300000',
  },
  {
    eventId: 'HE_CH1_03', mapId: 'XIII-03', title: '无声古钟的零点回波',
    triggerCondition: '完成 XIII-03 节点 CH1_N28「万古沉钟亭」后以纯净道心共鸣',
    requiredNodeId: 'CH1_N28',
    loreFragment: '无声之钟在神识深处震出一道极细的青铜弧光，遥指诸世之外。',
    requiredForT01: false, countedIn48Nodes: false, daoOriginReward: 18, daoExpReward: '320000',
  },
  {
    eventId: 'HE_CH1_04', mapId: 'XIII-04', title: '青铜拖痕末端的微温余灰',
    triggerCondition: '完成 XIII-04 节点 CH1_N46「铜棺印记祭坛」后细察印记边缘',
    requiredNodeId: 'CH1_N46',
    loreFragment: '一撮微温余灰悬浮于印记之侧，既非诡异亦非死气，似乎承载着远古病躯的遗愿。',
    requiredForT01: false, countedIn48Nodes: false, daoOriginReward: 20, daoExpReward: '350000',
  },
]);

/** 5 Repeatable Events (bounded recovery; NEVER grant DaoFruit, permissions, or one-time achievements) */
export const CH1_REPEATABLE_EVENTS: readonly Ch1RepeatableEventDef[] = Object.freeze([
  {
    eventId: 'RE_CH1_01', mapId: 'XIII-01', title: '灰原余烬巡查',
    description: '巡查高原寂灭之墟游离灰烬，稳定残火并回收零散道源。',
    cooldownLabel: '可重复（每周期限一次）',
    grantsDaoFruit: false, grantsPermission: false, grantsOneTimeAchievement: false, countedIn48Nodes: false,
    daoOriginReward: 18, primalSourceReward: 1, daoExpReward: '450000',
  },
  {
    eventId: 'RE_CH1_02', mapId: 'XIII-02', title: '残坛碎纹清扫',
    description: '清扫黑暗祭坛残界新近聚拢的无主残纹，提炼稳定道源。',
    cooldownLabel: '可重复（每周期限一次）',
    grantsDaoFruit: false, grantsPermission: false, grantsOneTimeAchievement: false, countedIn48Nodes: false,
    daoOriginReward: 22, primalSourceReward: 1, daoExpReward: '550000',
  },
  {
    eventId: 'RE_CH1_03', mapId: 'XIII-03', title: '无声带道则冥想',
    description: '于万古无声之地静坐吐纳，高效积累祭道圆满道境经验。',
    cooldownLabel: '可重复（每周期限一次）',
    grantsDaoFruit: false, grantsPermission: false, grantsOneTimeAchievement: false, countedIn48Nodes: false,
    daoOriginReward: 20, primalSourceReward: 1, daoExpReward: '750000',
  },
  {
    eventId: 'RE_CH1_04', mapId: 'XIII-04', title: '铜锈微尘采集',
    description: '沿铜棺遗迹外环采集新近析出的铜锈微尘，补充原初本源与道源。',
    cooldownLabel: '可重复（每周期限一次）',
    grantsDaoFruit: false, grantsPermission: false, grantsOneTimeAchievement: false, countedIn48Nodes: false,
    daoOriginReward: 26, primalSourceReward: 2, daoExpReward: '650000',
  },
  {
    eventId: 'RE_CH1_05', mapId: 'XIII-04', title: '遗迹残波演武',
    description: '与铜棺遗迹外围残波幻影切磋演武，打磨祭道实战节奏与道境经验。',
    cooldownLabel: '可重复（每周期限一次）',
    grantsDaoFruit: false, grantsPermission: false, grantsOneTimeAchievement: false, countedIn48Nodes: false,
    daoOriginReward: 24, primalSourceReward: 1, daoExpReward: '800000',
  },
]);
