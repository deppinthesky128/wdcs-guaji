/**
 * Stage XIII-CONTENT-03 (WP-01..WP-05): Chapter 3「诸世因果」Exploration Maps & 64 Unique Nodes
 * - XIII-09 万界因果海 (14 nodes): 因果海初探 + 因果树开启(Q4) + 因果锚点(ANCHOR-02)校准 + 断因(AUTH-02) A1资格
 * - XIII-10 命运交汇之地 (16 nodes): 命运交汇点调查 + 既定/分支轨迹鉴别 + 破命(AUTH-04) A1资格
 * - XIII-11 无尽轮回天 (16 nodes): 轮回古录查证 + 可选只读第十二卷古地府记录(不强制/不改写原著/不复活十大始祖)
 * - XIII-12 因果尽头 (18 nodes): 因果证明 P02(S1/S2) + 因果收束试炼(Q5) + CB03因果执掌者 + DF_S03 -> T03 + 后置逆岁试炼 + DF_S04 -> T04
 * Total = 64 mutually exclusive nodes (hidden=6, repeatable=5 are classified inside the 64 nodes, never double-counted).
 * All 84 Causal Tree logic nodes are strictly excluded from the 560 map exploration node budget.
 */

import type { V13ExploreNodeCategory, V13WorldStateMode } from '../../types';
import { getCanonicalV13MapName } from '../../domain/exploration/mapRegistry';

export type V13Ch3MapId = 'XIII-09' | 'XIII-10' | 'XIII-11' | 'XIII-12';

export interface V13Ch3MapDefinition {
  readonly mapId: V13Ch3MapId;
  readonly name: string;
  readonly subtitle: string;
  readonly unlockOrder: number;
  readonly requiredStage: 'T02';
  readonly requiredPermission: 'Q3' | 'Q4';
  readonly prerequisiteMapId: V13Ch3MapId | null;
  readonly prerequisiteBossId: 'RB07' | 'RB08' | 'RB09' | null;
  readonly regionalBossId: 'RB07' | 'RB08' | 'RB09' | null;
  readonly chapterBossId: 'CB03' | null;
  readonly nodeCount: number;
  readonly allowedWorldStates: readonly V13WorldStateMode[];
  readonly coreTheme: string;
}

export interface V13Ch3NodeDefinition {
  readonly nodeId: string;
  readonly mapId: V13Ch3MapId;
  readonly indexInMap: number;
  readonly name: string;
  readonly category: V13ExploreNodeCategory;
  readonly requiredWorldState: V13WorldStateMode;
  readonly onlineOnly: boolean;
  readonly repeatable: boolean;
  readonly isHiddenNode: boolean;
  readonly prerequisiteNodeId: string | null;
  readonly intersectionKey?: 'destiny_fork_alpha' | 'destiny_fork_beta' | 'destiny_fork_gamma';
  readonly samsaraRecordKey?: 'samsara_cycle_echo' | 'samsara_underworld_optional' | 'samsara_karma_balance';
  readonly dfS03SubItemKey?: 'DF_S03_SUB_XIII09' | 'DF_S03_SUB_XIII10' | 'DF_S03_SUB_XIII11' | 'DF_S03_SUB_XIII12';
  readonly dfS04SubItemKey?: 'DF_S04_SUB_POST_ECHO' | 'DF_S04_SUB_REVERSE_TRIAL';
  readonly canonProtected?: boolean;
  readonly summary: string;
  readonly loreText: string;
  readonly firstClearDaoOrigin: number;
  readonly firstClearPrimalSource: number;
  readonly firstClearKarmaShard: number;
  readonly firstClearTimeCrystal: number;
  readonly firstClearDaoExp: string;
  readonly linkedHiddenEventId?: string;
  readonly linkedRepeatableEventId?: string;
}

export const CH3_MAP_DEFINITIONS: readonly V13Ch3MapDefinition[] = Object.freeze([
  {
    mapId: 'XIII-09',
    name: getCanonicalV13MapName('XIII-09'),
    subtitle: '万界因果交汇之渊与因果树根脉',
    unlockOrder: 1,
    requiredStage: 'T02',
    requiredPermission: 'Q3',
    prerequisiteMapId: null,
    prerequisiteBossId: null,
    regionalBossId: 'RB07',
    chapterBossId: null,
    nodeCount: 14,
    allowedWorldStates: ['present', 'past'],
    coreTheme: '开启七分支因果树(Q4)、校准因果锚点(ANCHOR-02)、取得断因(AUTH-02) A1资格并迎战 RB07。',
  },
  {
    mapId: 'XIII-10',
    name: getCanonicalV13MapName('XIII-10'),
    subtitle: '命运丝线交叠的宿命裂谷',
    unlockOrder: 2,
    requiredStage: 'T02',
    requiredPermission: 'Q4',
    prerequisiteMapId: 'XIII-09',
    prerequisiteBossId: 'RB07',
    regionalBossId: 'RB08',
    chapterBossId: null,
    nodeCount: 16,
    allowedWorldStates: ['present', 'past', 'future'],
    coreTheme: '甄别既定轨迹与分支投影、稳固命运节点、取得破命(AUTH-04) A1资格并迎战 RB08。',
  },
  {
    mapId: 'XIII-11',
    name: getCanonicalV13MapName('XIII-11'),
    subtitle: '诸世轮回古录与旧纪元因果回响',
    unlockOrder: 3,
    requiredStage: 'T02',
    requiredPermission: 'Q4',
    prerequisiteMapId: 'XIII-10',
    prerequisiteBossId: 'RB08',
    regionalBossId: 'RB09',
    chapterBossId: null,
    nodeCount: 16,
    allowedWorldStates: ['present', 'past', 'future'],
    coreTheme: '查证轮回印记与因果闭环，支持可选只读第十二卷古地府历史记录（不强制、不改写原著），迎战 RB09。',
  },
  {
    mapId: 'XIII-12',
    name: getCanonicalV13MapName('XIII-12'),
    subtitle: '万界因果收束之墟与逆岁回廊',
    unlockOrder: 4,
    requiredStage: 'T02',
    requiredPermission: 'Q4',
    prerequisiteMapId: 'XIII-11',
    prerequisiteBossId: 'RB09',
    regionalBossId: null,
    chapterBossId: 'CB03',
    nodeCount: 18,
    allowedWorldStates: ['present', 'past', 'future'],
    coreTheme: '因果证明 P02(S1/S2)、因果收束试炼(Q5)、CB03 因果执掌者、DF_S03 -> T03 与后置逆岁试炼 / DF_S04 -> T04。',
  },
]);

export const CH3_MAP_MAP: Readonly<Record<V13Ch3MapId, V13Ch3MapDefinition>> = Object.freeze(
  Object.fromEntries(CH3_MAP_DEFINITIONS.map((m) => [m.mapId, m])) as Record<V13Ch3MapId, V13Ch3MapDefinition>
);

const EXP_STEP = '800000'; // 0.8h * 64 = 51.2h nominal DaoExp (plus quests & bosses >= 96h for T03+T04)

function n(
  nodeId: string,
  mapId: V13Ch3MapId,
  indexInMap: number,
  name: string,
  category: V13ExploreNodeCategory,
  opts: {
    requiredWorldState?: V13WorldStateMode;
    onlineOnly?: boolean;
    prerequisiteNodeId?: string | null;
    intersectionKey?: V13Ch3NodeDefinition['intersectionKey'];
    samsaraRecordKey?: V13Ch3NodeDefinition['samsaraRecordKey'];
    dfS03SubItemKey?: V13Ch3NodeDefinition['dfS03SubItemKey'];
    dfS04SubItemKey?: V13Ch3NodeDefinition['dfS04SubItemKey'];
    canonProtected?: boolean;
    summary: string;
    loreText: string;
    daoOrigin?: number;
    primalSource?: number;
    karmaShard?: number;
    timeCrystal?: number;
    linkedHiddenEventId?: string;
    linkedRepeatableEventId?: string;
  }
): V13Ch3NodeDefinition {
  return Object.freeze({
    nodeId,
    mapId,
    indexInMap,
    name,
    category,
    requiredWorldState: opts.requiredWorldState ?? 'present',
    onlineOnly: opts.onlineOnly ?? false,
    repeatable: category === 'repeatable',
    isHiddenNode: category === 'hidden',
    prerequisiteNodeId: opts.prerequisiteNodeId ?? null,
    intersectionKey: opts.intersectionKey,
    samsaraRecordKey: opts.samsaraRecordKey,
    dfS03SubItemKey: opts.dfS03SubItemKey,
    dfS04SubItemKey: opts.dfS04SubItemKey,
    canonProtected: opts.canonProtected,
    summary: opts.summary,
    loreText: opts.loreText,
    firstClearDaoOrigin: opts.daoOrigin ?? 12,
    firstClearPrimalSource: opts.primalSource ?? 0,
    firstClearKarmaShard: opts.karmaShard ?? 1,
    firstClearTimeCrystal: opts.timeCrystal ?? 0,
    firstClearDaoExp: EXP_STEP,
    linkedHiddenEventId: opts.linkedHiddenEventId,
    linkedRepeatableEventId: opts.linkedRepeatableEventId,
  });
}

export const CH3_EXPLORATION_NODES: readonly V13Ch3NodeDefinition[] = Object.freeze([
  // ==================== XIII-09 万界因果海 (14 nodes: CH3_N01..CH3_N14) ====================
  n('CH3_N01', 'XIII-09', 1, '因果海岸初界', 'regular', {
    summary: '踏入万界因果海，观测无数因果丝线自虚空垂落。',
    loreText: '越过未至之世的边缘，万千纪元的因果余波化作幽蓝潮汐，在脚下无声起伏。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N02', 'XIII-09', 2, '断流因果礁', 'echo', {
    prerequisiteNodeId: 'CH3_N01',
    summary: '查验断裂的古界因果线，区分残留回响与真实因果。',
    loreText: '一段断丝悬停半空，丝尾空无一物——那是早已寂灭的旧世留下的无主印记。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N03', 'XIII-09', 3, '因果锚点基座', 'mechanism', {
    prerequisiteNodeId: 'CH3_N02',
    summary: '架设因果锚点(ANCHOR-02)初阶定位阵列，防止探索偏航。',
    loreText: '三枚青铜道钉落入海眼，因果潮汐的紊流在方圆百丈内暂时平息。',
    daoOrigin: 14, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N04', 'XIII-09', 4, '万界因果根脉', 'dao', {
    prerequisiteNodeId: 'CH3_N03',
    summary: '感应因果树主干与七条分支的根脉脉络。',
    loreText: '巨树虚影自海底升腾，七道光枝各具气象，唯初、岁、生、命四枝已显清辉。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N05', 'XIII-09', 5, '因果树初启仪坛', 'fate', {
    prerequisiteNodeId: 'CH3_N04',
    onlineOnly: true,
    summary: '在线共鸣因果树初启仪坛，正式取得 Q4 权限与断因(AUTH-02) A1 资格。',
    loreText: '心念落入因果树主干，四条可溯分支次第亮起，断因权能的初阶脉络映入识海。',
    daoOrigin: 16, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N06', 'XIII-09', 6, '众生愿丝浅滩', 'echo', {
    prerequisiteNodeId: 'CH3_N05',
    summary: '收集诸天众生微末愿力凝聚的因果丝缕。',
    loreText: '每一缕微光都曾是一界生灵的祈愿，轻触即可感知其喜怒哀乐而不沾染执念。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N07', 'XIII-09', 7, '因果逆潮涡旋', 'void', {
    prerequisiteNodeId: 'CH3_N06',
    requiredWorldState: 'past',
    summary: '在过去态下观察因果逆潮涡旋，记录反噬规律。',
    loreText: '逆向奔涌的因果流会放大强行干涉者的破绽，唯有守定本心方能安然渡过。',
    daoOrigin: 14, karmaShard: 2, timeCrystal: 1,
  }),
  n('CH3_N08', 'XIII-09', 8, '古今因果碑廊', 'regular', {
    prerequisiteNodeId: 'CH3_N06',
    summary: '沿碑廊辨识各纪元因果收束留下的铭文。',
    loreText: '残碑无名，仅刻「因起有源，果落无悔」八字，字迹历经万劫不灭。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N09', 'XIII-09', 9, '断因剑痕遗礁', 'dao', {
    prerequisiteNodeId: 'CH3_N08',
    summary: '参悟残留在因果海中的斩断之痕，稳固断因权能认知。',
    loreText: '一痕横截千丈因果浪涛，将缠绕不休的宿怨干净利落地一分为二。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N10', 'XIII-09', 10, '沉没因果灯塔', 'hidden', {
    prerequisiteNodeId: 'CH3_N08',
    summary: '在因果暗流下发现沉没的古纪元引航灯塔（隐藏节点）。',
    loreText: '灯塔虽已沉入海底，塔芯残火仍照亮着一条未载入古卷的因果航道。',
    daoOrigin: 18, primalSource: 1, karmaShard: 2,
    linkedHiddenEventId: 'CH3_HE_01',
  }),
  n('CH3_N11', 'XIII-09', 11, '因果潮汐监测阵', 'mechanism', {
    prerequisiteNodeId: 'CH3_N09',
    summary: '启动监测阵以锁定区域首领 RB07「因果潮汐使」的出没轨迹。',
    loreText: '阵盘指针剧烈震颤，指向海眼深处翻涌的巨型因果漩涡。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N12', 'XIII-09', 12, '因果碎片打捞点', 'repeatable', {
    prerequisiteNodeId: 'CH3_N05',
    summary: '可重复打捞海面漂浮的因果碎片与道源微尘。',
    loreText: '潮起潮落间，无主因果碎片随波聚散，可按周期打捞提炼。',
    daoOrigin: 10, karmaShard: 1,
    linkedRepeatableEventId: 'CH3_RE_01',
  }),
  n('CH3_N13', 'XIII-09', 13, '万界因果印记坛', 'dao', {
    prerequisiteNodeId: 'CH3_N11',
    dfS03SubItemKey: 'DF_S03_SUB_XIII09',
    summary: '凝聚 XIII-09 因果海道果印记（DF_S03 子项 1/4）。',
    loreText: '万千因果光点在坛心收束为一枚澄澈道果印记，静静悬浮。',
    daoOrigin: 16, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N14', 'XIII-09', 14, '因果海眼决战台', 'fate', {
    prerequisiteNodeId: 'CH3_N13',
    summary: '直面 XIII-09 区域首领 RB07「因果潮汐使」，打通前往命运交汇之地的航道。',
    loreText: '潮汐化作巨掌拍落，因果海眼深处的守潮者现出真身。',
    daoOrigin: 16, karmaShard: 2,
  }),

  // ==================== XIII-10 命运交汇之地 (16 nodes: CH3_N15..CH3_N30) ====================
  n('CH3_N15', 'XIII-10', 1, '宿命裂谷入口', 'regular', {
    summary: '踏入命运交汇之地，无数金色命线在峡谷上空交织。',
    loreText: '这里不是单一世界的命运，而是诸天万界命轨彼此擦肩而过的交叉口。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N16', 'XIII-10', 2, '初阶命轨观测台', 'mechanism', {
    prerequisiteNodeId: 'CH3_N15',
    summary: '校准观测镜，区分不可改写的既定原著历史与可推演的命运分支。',
    loreText: '观测镜映出双色光纹：炽金为不可撼动的既定真史，银蓝为尚未落定之分支。',
    canonProtected: true,
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N17', 'XIII-10', 3, '命运交汇点·初分', 'fate', {
    prerequisiteNodeId: 'CH3_N16',
    intersectionKey: 'destiny_fork_alpha',
    summary: '解析第一处命运交汇点，理清既定宿命与自主抉择的界线。',
    loreText: '两条命轨在此相交又各自远去，唯有看清因果来处，方不被宿命裹挟。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N18', 'XIII-10', 4, '既定真史石廊', 'echo', {
    prerequisiteNodeId: 'CH3_N17',
    canonProtected: true,
    summary: '查验原著重要人物既定历史投影，确认其不可篡改边界。',
    loreText: '石廊内的过往如金石铭刻，任何试图强行改写原著真史的念头都会被大道法则反弹。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N19', 'XIII-10', 5, '破命古篆残碑', 'dao', {
    prerequisiteNodeId: 'CH3_N17',
    summary: '参悟破命古篆，记录破命(AUTH-04) A1 权能的第一重脉络。',
    loreText: '残碑上一道凌厉笔锋直接斩开命运锁链虚影，令周遭宿命威压骤减。',
    daoOrigin: 16, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N20', 'XIII-10', 6, '命运交汇点·折影', 'fate', {
    prerequisiteNodeId: 'CH3_N19',
    requiredWorldState: 'future',
    intersectionKey: 'destiny_fork_beta',
    summary: '在未来态下观测第二处命运交汇点，辨识虚假宿命诱导。',
    loreText: '未来态中浮现出看似必败的幻象命轨，仔细查验却只是无根的伪命折影。',
    daoOrigin: 14, karmaShard: 2, timeCrystal: 1,
  }),
  n('CH3_N21', 'XIII-10', 7, '织命梭影残阵', 'mechanism', {
    prerequisiteNodeId: 'CH3_N20',
    summary: '拆解命运织主布下的丝线陷阱，避免陷入被动锁定。',
    loreText: '数道细若发丝的命锁在阵眼处交错，逆转阵枢后悉数化作流光消散。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N22', 'XIII-10', 8, '逆命孤舟遗泊', 'hidden', {
    prerequisiteNodeId: 'CH3_N20',
    summary: '在命运雾霭中寻获一艘曾逆流破命的古舟残骸（隐藏节点）。',
    loreText: '船舷刻满抗命者的道纹，虽未抵达彼岸，却留下了宝贵的破命心得。',
    daoOrigin: 18, primalSource: 1, karmaShard: 2,
    linkedHiddenEventId: 'CH3_HE_02',
  }),
  n('CH3_N23', 'XIII-10', 9, '万界命灯长阶', 'regular', {
    prerequisiteNodeId: 'CH3_N21',
    summary: '拾级而上，逐一检视诸天命灯的明暗起伏。',
    loreText: '千万盏命灯随风摇曳，有的炽烈如日，有的微弱如萤，皆在因果长河中自有定数。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N24', 'XIII-10', 10, '破命初悟试锋石', 'dao', {
    prerequisiteNodeId: 'CH3_N23',
    onlineOnly: true,
    summary: '在线试锋破命石，正式获得破命(AUTH-04) A1 研究资格（不含免费升级）。',
    loreText: '指尖真元点落试锋石，命运锁定纹路应声裂开，破命权能的初阶门槛由此洞开。',
    daoOrigin: 16, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N25', 'XIII-10', 11, '命运交汇点·归心', 'fate', {
    prerequisiteNodeId: 'CH3_N24',
    intersectionKey: 'destiny_fork_gamma',
    summary: '完成第三处命运交汇点校验，锁定命运分支的自主锚点。',
    loreText: '三处交汇点连成三角光印，从此纵使身处宿命风暴，亦能守定己心不移。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N26', 'XIII-10', 12, '命丝纺轮采撷点', 'repeatable', {
    prerequisiteNodeId: 'CH3_N21',
    summary: '可重复采撷无主命丝凝结的因果碎片与道源。',
    loreText: '纺轮缓缓旋转，将散逸的命运余辉凝成温润晶体。',
    daoOrigin: 10, karmaShard: 1,
    linkedRepeatableEventId: 'CH3_RE_02',
  }),
  n('CH3_N27', 'XIII-10', 13, '过往命途回廊', 'echo', {
    prerequisiteNodeId: 'CH3_N25',
    requiredWorldState: 'past',
    summary: '在过去态下回望命运交汇地的旧纪元变迁。',
    loreText: '曾有无数强者企图独占织命之权，最终皆在反噬中化为虚无。',
    daoOrigin: 14, karmaShard: 1, timeCrystal: 1,
  }),
  n('CH3_N28', 'XIII-10', 14, '无名断弦密阁', 'hidden', {
    prerequisiteNodeId: 'CH3_N25',
    summary: '在命运裂隙后发现一座尘封的断弦密阁（隐藏节点）。',
    loreText: '密阁内悬着七根崩断的命运琴弦，余音仍在虚空中低鸣。',
    daoOrigin: 18, karmaShard: 2, timeCrystal: 1,
    linkedHiddenEventId: 'CH3_HE_03',
  }),
  n('CH3_N29', 'XIII-10', 15, '命运交汇道果坛', 'dao', {
    prerequisiteNodeId: 'CH3_N27',
    dfS03SubItemKey: 'DF_S03_SUB_XIII10',
    summary: '凝聚 XIII-10 命运交汇道果印记（DF_S03 子项 2/4）。',
    loreText: '三点命轨辉映坛心，第二枚道果印记随之圆满成型。',
    daoOrigin: 16, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N30', 'XIII-10', 16, '织命高台决战处', 'fate', {
    prerequisiteNodeId: 'CH3_N29',
    summary: '迎战 XIII-10 区域首领 RB08「命运织主」，开启前往无尽轮回天的通道。',
    loreText: '万丈丝幕自苍穹垂下，执梭者冷眼俯视闯入命运交汇地的逆命之人。',
    daoOrigin: 16, karmaShard: 2,
  }),

  // ==================== XIII-11 无尽轮回天 (16 nodes: CH3_N31..CH3_N46) ====================
  n('CH3_N31', 'XIII-11', 1, '轮回天阙初阶', 'regular', {
    summary: '踏入无尽轮回天，六道轮回般的巨型光环在天穹缓缓转动。',
    loreText: '万界生灭往复的余韵汇集于此，每一次轮转都沉淀着无数纪元的因果尘埃。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N32', 'XIII-11', 2, '往生因果渡口', 'echo', {
    prerequisiteNodeId: 'CH3_N31',
    summary: '查验轮回渡口留存的生灭记录，理清因果循环脉络。',
    loreText: '渡口无船，唯有无数光尘顺着因果流向沉浮起落。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N33', 'XIII-11', 3, '轮回古录检阅台', 'mechanism', {
    prerequisiteNodeId: 'CH3_N32',
    samsaraRecordKey: 'samsara_cycle_echo',
    summary: '检阅轮回古录第一卷，核验诸世轮回秩序的正常运转。',
    loreText: '古录字迹清冷而克制，只记因果流转，不偏袒任何一界一族。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N34', 'XIII-11', 4, '古地府旧档映照碑', 'echo', {
    prerequisiteNodeId: 'CH3_N33',
    samsaraRecordKey: 'samsara_underworld_optional',
    canonProtected: true,
    summary: '可选只读第十二卷古地府相关记录的映照碑（无记录亦可正常推进，绝不伪造历史）。',
    loreText: '石碑静默映照往昔旧纪元地府遗韵：若曾历经古地府风云，可触景生悟；若未曾留档，亦见苍茫轮回本真。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N35', 'XIII-11', 5, '寂灭灰烬戒碑', 'regular', {
    prerequisiteNodeId: 'CH3_N34',
    canonProtected: true,
    summary: '确认十大始祖已彻底寂灭于轮回之外，绝无借轮回复苏之可能。',
    loreText: '戒碑铭文赫然：厄土源头已碎，十大始祖彻底归墟，轮回天内再无其半分痕迹。',
    daoOrigin: 12, karmaShard: 1,
  }),
  n('CH3_N36', 'XIII-11', 6, '六道残环校准阵', 'mechanism', {
    prerequisiteNodeId: 'CH3_N35',
    summary: '修复失衡的轮回残环，稳定无尽轮回天的因果流速。',
    loreText: '残环归位的一瞬，漫天纷乱的回响重新归于沉静有序。',
    daoOrigin: 14, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N37', 'XIII-11', 7, '前世今生镜廊', 'echo', {
    prerequisiteNodeId: 'CH3_N36',
    requiredWorldState: 'past',
    summary: '在过去态下穿过镜廊，观照诸世修士在轮回中的执念与释怀。',
    loreText: '镜中百态皆为过客，照见本心者方能步出镜廊而不迷失。',
    daoOrigin: 14, karmaShard: 2, timeCrystal: 1,
  }),
  n('CH3_N38', 'XIII-11', 8, '忘川无字沉碑', 'hidden', {
    prerequisiteNodeId: 'CH3_N36',
    summary: '在轮回河床深处发现一座无字沉碑（隐藏节点）。',
    loreText: '沉碑不刻姓名，却保存着一段来自极古纪元的纯粹道韵。',
    daoOrigin: 18, primalSource: 1, karmaShard: 2,
    linkedHiddenEventId: 'CH3_HE_04',
  }),
  n('CH3_N39', 'XIII-11', 9, '因果称量古殿', 'fate', {
    prerequisiteNodeId: 'CH3_N37',
    samsaraRecordKey: 'samsara_karma_balance',
    summary: '在古殿完成因果平衡校验，辨明偿因与断因之别。',
    loreText: '天平两端不称善恶虚名，只衡因果轻重与本心澄明。',
    daoOrigin: 16, karmaShard: 2,
  }),
  n('CH3_N40', 'XIII-11', 10, '轮回虚空裂隙', 'void', {
    prerequisiteNodeId: 'CH3_N39',
    summary: '清理渗透至轮回天外缘的虚空蚀流。',
    loreText: '虚空暗流试图吞噬残存因果印记，被剑意与道则合力截断。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N41', 'XIII-11', 11, '彼岸回响古钟', 'dao', {
    prerequisiteNodeId: 'CH3_N40',
    summary: '敲响古钟震散轮回迷雾，显露通往因果尽头的坐标。',
    loreText: '钟声悠远，穿过层层轮回环，直指最深处静止的因果终点。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N42', 'XIII-11', 12, '轮回尘砂淘洗池', 'repeatable', {
    prerequisiteNodeId: 'CH3_N36',
    summary: '可重复淘洗轮回尘砂，提炼因果碎片与岁月结晶微粒。',
    loreText: '池水澄澈，每次淘洗都能析出少量纯净的因果与岁月道韵。',
    daoOrigin: 10, karmaShard: 1, timeCrystal: 1,
    linkedRepeatableEventId: 'CH3_RE_03',
  }),
  n('CH3_N43', 'XIII-11', 13, '未来轮回投影台', 'echo', {
    prerequisiteNodeId: 'CH3_N41',
    requiredWorldState: 'future',
    summary: '在未来态下审视无尽轮回天的长远演化走向。',
    loreText: '当因果不再成为枷锁，诸世生灵将拥有更澄明的轮回秩序。',
    daoOrigin: 14, karmaShard: 1, timeCrystal: 1,
  }),
  n('CH3_N44', 'XIII-11', 14, '古渡残灯暗室', 'hidden', {
    prerequisiteNodeId: 'CH3_N41',
    summary: '在渡口暗廊深处寻得一盏不灭残灯（隐藏节点）。',
    loreText: '残灯微焰映出轮回之外的一线清光，令人道心愈发通透。',
    daoOrigin: 18, karmaShard: 2, timeCrystal: 1,
    linkedHiddenEventId: 'CH3_HE_05',
  }),
  n('CH3_N45', 'XIII-11', 15, '无尽轮回道果坛', 'dao', {
    prerequisiteNodeId: 'CH3_N43',
    dfS03SubItemKey: 'DF_S03_SUB_XIII11',
    summary: '凝聚 XIII-11 轮回天道果印记（DF_S03 子项 3/4）。',
    loreText: '六道光环微颤，第三枚道果印记落入掌心，温润如玉。',
    daoOrigin: 16, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N46', 'XIII-11', 16, '引渡古桥决战处', 'fate', {
    prerequisiteNodeId: 'CH3_N45',
    summary: '迎战 XIII-11 区域首领 RB09「轮回引渡者」，迈向因果尽头。',
    loreText: '古桥尽头提灯人驻足，欲以万世轮回因果试探来者道心。',
    daoOrigin: 16, karmaShard: 2,
  }),

  // ==================== XIII-12 因果尽头 (18 nodes: CH3_N47..CH3_N64) ====================
  n('CH3_N47', 'XIII-12', 1, '因果尽头界门', 'regular', {
    summary: '踏入因果尽头，万界因果丝线在此归于极静。',
    loreText: '喧嚣的潮汐与命轨至此戛然而止，唯余苍茫白雾与纵横交错的终点碑林。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N48', 'XIII-12', 2, '终因断界残阶', 'echo', {
    prerequisiteNodeId: 'CH3_N47',
    summary: '沿残阶追溯万界因果最终汇聚的源点。',
    loreText: '阶梯每一级都刻印着一重因果收束的轨迹，步步皆需道心澄明。',
    daoOrigin: 14, karmaShard: 2,
  }),
  n('CH3_N49', 'XIII-12', 3, '因果证明初坛(P02·S1)', 'dao', {
    prerequisiteNodeId: 'CH3_N48',
    summary: '凝聚因果证明 P02 的初始印记条件，准备推进 P02 至 S1。',
    loreText: '万因归流于坛心，一枚透明如晶的因果证明雏形缓缓显现。',
    daoOrigin: 16, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N50', 'XIII-12', 4, '宿命回响静室', 'echo', {
    prerequisiteNodeId: 'CH3_N49',
    requiredWorldState: 'past',
    summary: '在过去态下审视自身从第一篇至今的因果脉络。',
    loreText: '从高原余烬到万古岁月，再到诸世因果，一路足迹清清楚楚，无一虚妄。',
    daoOrigin: 14, karmaShard: 2, timeCrystal: 2,
  }),
  n('CH3_N51', 'XIII-12', 5, '因果收束阵枢', 'mechanism', {
    prerequisiteNodeId: 'CH3_N50',
    summary: '校准因果尽头的收束阵枢，为在线因果收束试炼扫除干扰。',
    loreText: '七道阵柱次第亮起，将散乱的因果反噬隔绝在试炼坛之外。',
    daoOrigin: 16, primalSource: 1, karmaShard: 2,
  }),
  n('CH3_N52', 'XIII-12', 6, '因果收束试炼坛', 'fate', {
    prerequisiteNodeId: 'CH3_N51',
    onlineOnly: true,
    summary: '在线完成 XIII-12 因果收束试炼，解锁 CB03 挑战并取得 Q5 权限与断因 A2/A4 资格。',
    loreText: '万千因果线在身周盘旋却不再加身，一念清净，因果收束试炼功成。',
    daoOrigin: 18, primalSource: 2, karmaShard: 3,
  }),
  n('CH3_N53', 'XIII-12', 7, '因果执掌者圣殿', 'fate', {
    prerequisiteNodeId: 'CH3_N52',
    summary: '直面第三篇章节首领 CB03「因果执掌者」（四阶段决战）。',
    loreText: '苍白圣殿深处，执掌万界因果法则的宏伟身影缓缓睁眼，四重因果大阵随之展开。',
    daoOrigin: 18, karmaShard: 3,
  }),
  n('CH3_N54', 'XIII-12', 8, '因果尽头道果坛', 'dao', {
    prerequisiteNodeId: 'CH3_N53',
    dfS03SubItemKey: 'DF_S03_SUB_XIII12',
    summary: '凝聚 XIII-12 因果尽头道果印记（DF_S03 子项 4/4），集齐 DF_S03 领取前置。',
    loreText: '四图因果道果印记齐鸣，DF_S03 所需的道果底蕴已彻底圆满。',
    daoOrigin: 18, primalSource: 2, karmaShard: 3,
  }),
  n('CH3_N55', 'XIII-12', 9, '断因圆满碑林', 'regular', {
    prerequisiteNodeId: 'CH3_N54',
    summary: '突破 T03「超脱二重·断因」前后参悟断因碑林，稳固二重超脱根基。',
    loreText: '身入断因之境，再看碑林中纠缠万古的因果锁链，已如清风拂面。',
    daoOrigin: 16, karmaShard: 2,
  }),
  n('CH3_N56', 'XIII-12', 10, '因果余晖凝晶台', 'repeatable', {
    prerequisiteNodeId: 'CH3_N51',
    summary: '可重复凝练因果尽头的余晖晶体，获取道源与因果碎片。',
    loreText: '静谧白雾中时有纯净晶尘凝落，可按周期采收。',
    daoOrigin: 12, karmaShard: 2,
    linkedRepeatableEventId: 'CH3_RE_04',
  }),
  n('CH3_N57', 'XIII-12', 11, '逆岁后置长廊入口', 'echo', {
    prerequisiteNodeId: 'CH3_N55',
    summary: '踏入 XIII-12 后置逆岁长廊，开启 T04「超脱三重·逆岁」前置探索。',
    loreText: '因果既断，岁月之河在眼前呈现出前所未有的清澈纹理。',
    daoOrigin: 16, timeCrystal: 4,
  }),
  n('CH3_N58', 'XIII-12', 12, '因果尽头无影阁', 'hidden', {
    prerequisiteNodeId: 'CH3_N55',
    summary: '在因果尽头白雾尽处发现一座不沾因果的无影阁（隐藏节点）。',
    loreText: '阁中空无一物，唯有一缕原初清辉与数枚纯净岁月结晶静候有缘人。',
    daoOrigin: 20, primalSource: 2, karmaShard: 2, timeCrystal: 4,
    linkedHiddenEventId: 'CH3_HE_06',
  }),
  n('CH3_N59', 'XIII-12', 13, '逆岁余响观测台', 'echo', {
    prerequisiteNodeId: 'CH3_N57',
    requiredWorldState: 'past',
    dfS04SubItemKey: 'DF_S04_SUB_POST_ECHO',
    summary: '在过去态下观测逆岁后置余响，凝成 DF_S04 子项 1/2。',
    loreText: '岁月倒影如画卷展开，却不再扰动当世分毫，逆岁之道豁然贯通。',
    daoOrigin: 18, primalSource: 2, timeCrystal: 5,
  }),
  n('CH3_N60', 'XIII-12', 14, '逆岁定锚古坛', 'mechanism', {
    prerequisiteNodeId: 'CH3_N59',
    summary: '校准逆岁古坛，防止逆岁试炼引发时序偏移。',
    loreText: '古今定锚纹路与因果锚点彼此呼应，稳如磐石。',
    daoOrigin: 18, primalSource: 2, timeCrystal: 5,
  }),
  n('CH3_N61', 'XIII-12', 15, '逆岁后置试炼坛', 'fate', {
    prerequisiteNodeId: 'CH3_N60',
    onlineOnly: true,
    dfS04SubItemKey: 'DF_S04_SUB_REVERSE_TRIAL',
    summary: '在线完成 XIII-12 后置逆岁试炼，取得 T04 试炼凭证、后置成长凭证与逆岁 A4 资格。',
    loreText: '逆流岁月三千息而本心不移，逆岁三重关隘至此尽数破开。',
    daoOrigin: 22, primalSource: 2, timeCrystal: 6,
  }),
  n('CH3_N62', 'XIII-12', 16, '岁月逆潮采晶泉', 'repeatable', {
    prerequisiteNodeId: 'CH3_N59',
    summary: '可重复采收逆岁长廊凝结的岁月结晶与道源。',
    loreText: '泉眼涌出细碎银光，每一息都凝结着微薄却纯粹的岁月道韵。',
    daoOrigin: 12, timeCrystal: 2,
    linkedRepeatableEventId: 'CH3_RE_05',
  }),
  n('CH3_N63', 'XIII-12', 17, '万道门扉遥望台', 'void', {
    prerequisiteNodeId: 'CH3_N61',
    requiredWorldState: 'future',
    summary: '遥望第四篇「万道起源之海(XIII-13)」的未开放门扉，感知大道气息。',
    loreText: '白雾尽头隐现万道奔涌之海，然前路法则尚未开启，静待下一纪元启程。',
    daoOrigin: 18, primalSource: 2, timeCrystal: 4,
  }),
  n('CH3_N64', 'XIII-12', 18, '诸世因果收束亭', 'regular', {
    prerequisiteNodeId: 'CH3_N63',
    summary: '于收束亭总结第三篇诸世因果全部历练，完成章节收束准备。',
    loreText: '因果明晰，岁月自如，T04 逆岁之境稳固如山，第三篇画上圆满句点。',
    daoOrigin: 20, primalSource: 2, karmaShard: 2, timeCrystal: 4,
  }),
]);

export const CH3_NODE_MAP: Readonly<Record<string, V13Ch3NodeDefinition>> = Object.freeze(
  Object.fromEntries(CH3_EXPLORATION_NODES.map((node) => [node.nodeId, node]))
);
