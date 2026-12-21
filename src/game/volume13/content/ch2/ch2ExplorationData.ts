/**
 * Stage XIII-CONTENT-02 (WP-01..WP-05): Chapter 2「万古岁月」Exploration Maps & 56 Unique Nodes
 * - XIII-05 岁月长河彼岸 (12 nodes): 岁月锚点三阶段研究（当世坐标确立 / 岁月偏移识别 / 归返锚点建立）-> Q2
 * - XIII-06 太古纪元源头 (14 nodes): 纪元残响四类鉴别 + 多线索调查机关 + 原著历史不可篡改保护
 * - XIII-07 当世诸天投影 (14 nodes): 当世/过去/未来三态时序校准（同一正式地图，不新增地图ID）
 * - XIII-08 未至之世 (16 nodes): 未来可能性观测 + 岁月试炼 + 岁月证明P03 + CB02岁月守望者 -> Q3 & T02资格
 * Total = 56 mutually exclusive nodes (hidden=5, repeatable=5 are classified within the 56 nodes, never double-counted).
 */

import type { V13ExploreNodeCategory, V13WorldStateMode } from '../../types';
import { getCanonicalV13MapName } from '../../domain/exploration/mapRegistry';

export type V13Ch2MapId = 'XIII-05' | 'XIII-06' | 'XIII-07' | 'XIII-08';

export type V13Ch2EchoClass =
  | 'real_history'
  | 'history_projection'
  | 'independent_branch'
  | 'false_echo';

export interface V13Ch2MapDefinition {
  readonly mapId: V13Ch2MapId;
  readonly name: string;
  readonly subtitle: string;
  readonly unlockOrder: number;
  readonly requiredStage: 'T01';
  readonly requiredPermission: 'Q1' | 'Q2';
  readonly prerequisiteMapId: V13Ch2MapId | null;
  readonly prerequisiteBossId: 'RB04' | 'RB05' | 'RB06' | null;
  readonly regionalBossId: 'RB04' | 'RB05' | 'RB06' | null;
  readonly chapterBossId: 'CB02' | null;
  readonly nodeCount: number;
  readonly allowedWorldStates: readonly V13WorldStateMode[];
  readonly coreTheme: string;
}

export interface V13Ch2NodeDefinition {
  readonly nodeId: string;
  readonly mapId: V13Ch2MapId;
  readonly indexInMap: number;
  readonly name: string;
  readonly category: V13ExploreNodeCategory;
  readonly requiredWorldState: V13WorldStateMode;
  readonly onlineOnly: boolean;
  readonly repeatable: boolean;
  readonly isHiddenNode: boolean;
  readonly prerequisiteNodeId: string | null;
  readonly anchorStepKey?: 'present_coord' | 'temporal_drift' | 'return_anchor';
  readonly echoClass?: V13Ch2EchoClass;
  readonly echoClueKey?: 'clue_primordial_stele' | 'clue_broken_chronicle' | 'clue_false_mirage' | 'clue_branch_seed';
  readonly calibrationStateKey?: 'present' | 'past' | 'future';
  readonly futureTrialStepKey?: 'observe_branches' | 'stabilize_echo' | 'temporal_trial';
  readonly canonProtected?: boolean;
  readonly summary: string;
  readonly loreText: string;
  readonly firstClearDaoOrigin: number;
  readonly firstClearPrimalSource: number;
  readonly firstClearTimeCrystal: number;
  readonly firstClearDaoExp: string;
  readonly linkedHiddenEventId?: string;
  readonly linkedRepeatableEventId?: string;
}

export const CH2_MAP_DEFINITIONS: readonly V13Ch2MapDefinition[] = Object.freeze([
  {
    mapId: 'XIII-05',
    name: getCanonicalV13MapName('XIII-05'),
    subtitle: '万古长河初岸与岁月锚点基座',
    unlockOrder: 1,
    requiredStage: 'T01',
    requiredPermission: 'Q1',
    prerequisiteMapId: null,
    prerequisiteBossId: null,
    regionalBossId: 'RB04',
    chapterBossId: null,
    nodeCount: 12,
    allowedWorldStates: ['present'],
    coreTheme: '岁月锚点建立：确立当世坐标、识别岁月偏移、铸就归返锚点并取得 Q2 权限。',
  },
  {
    mapId: 'XIII-06',
    name: getCanonicalV13MapName('XIII-06'),
    subtitle: '纪元残响交汇的太古上游',
    unlockOrder: 2,
    requiredStage: 'T01',
    requiredPermission: 'Q2',
    prerequisiteMapId: 'XIII-05',
    prerequisiteBossId: 'RB04',
    regionalBossId: 'RB05',
    chapterBossId: null,
    nodeCount: 14,
    allowedWorldStates: ['present', 'past'],
    coreTheme: '纪元残响鉴别：区分真实历史、历史投影、独立演化分支与虚假残响，严守原著历史不可篡改。',
  },
  {
    mapId: 'XIII-07',
    name: getCanonicalV13MapName('XIII-07'),
    subtitle: '三态时序交叠的诸天镜域',
    unlockOrder: 3,
    requiredStage: 'T01',
    requiredPermission: 'Q2',
    prerequisiteMapId: 'XIII-06',
    prerequisiteBossId: 'RB05',
    regionalBossId: 'RB06',
    chapterBossId: null,
    nodeCount: 14,
    allowedWorldStates: ['present', 'past', 'future'],
    coreTheme: '当世、过去、未来三态时序校准（同一正式地图 XIII-07，支持异常时安全归返当世）。',
  },
  {
    mapId: 'XIII-08',
    name: getCanonicalV13MapName('XIII-08'),
    subtitle: '万古尽头的未来观测域与岁月试炼坛',
    unlockOrder: 4,
    requiredStage: 'T01',
    requiredPermission: 'Q2',
    prerequisiteMapId: 'XIII-07',
    prerequisiteBossId: 'RB06',
    regionalBossId: null,
    chapterBossId: 'CB02',
    nodeCount: 16,
    allowedWorldStates: ['present', 'past', 'future'],
    coreTheme: '未来可能性观测、岁月证明 P03（S1->S2）、CB02 岁月守望者与 Q3/T02 突破资格闭环。',
  },
]);

export const CH2_MAP_MAP: Readonly<Record<V13Ch2MapId, V13Ch2MapDefinition>> = Object.freeze(
  Object.fromEntries(CH2_MAP_DEFINITIONS.map((m) => [m.mapId, m])) as Record<V13Ch2MapId, V13Ch2MapDefinition>
);

const EXP_STEP = '450000'; // 0.45h nominal DaoExp per node (56 * 0.45h = 25.2h + quests/bosses >= 36h for T02)

export const CH2_EXPLORATION_NODES: readonly V13Ch2NodeDefinition[] = Object.freeze([
  // ==================== XIII-05 岁月长河彼岸 (12 nodes) ====================
  {
    nodeId: 'CH2_N01', mapId: 'XIII-05', indexInMap: 1, name: '彼岸渡口残碑', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: null,
    summary: '初临岁月长河彼岸，以祭道圆满神识稳住河岸立足点。',
    loreText: '河水并非凡水，而是无数纪元流逝后凝成的光阴波澜。',
    firstClearDaoOrigin: 12, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N02', mapId: 'XIII-05', indexInMap: 2, name: '光阴潮汐浅滩', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N01',
    summary: '测算浅滩光阴潮汐的起落周期，采撷凝结的岁月微晶。',
    loreText: '每一次潮退都在沙岸留下细碎的时序结晶。',
    firstClearDaoOrigin: 12, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N03', mapId: 'XIII-05', indexInMap: 3, name: '河岸定标古柱', category: 'mechanism',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N02',
    summary: '修复倾倒的定标古柱，为当世坐标测绘搭建基准阵列。',
    loreText: '古柱刻痕清晰记录着上苍与高原崩解后的现世经纬。',
    firstClearDaoOrigin: 12, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N04', mapId: 'XIII-05', indexInMap: 4, name: '当世坐标确立台', category: 'dao',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N03',
    anchorStepKey: 'present_coord',
    summary: '锚点研究环节 1/3：确立不可动摇的「当世坐标」。',
    loreText: '唯有牢记自身所处的当下，涉足长河时才不致迷失于过往尘埃。',
    firstClearDaoOrigin: 12, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: '600000',
  },
  {
    nodeId: 'CH2_N05', mapId: 'XIII-05', indexInMap: 5, name: '乱流暗礁带', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N04',
    summary: '穿行光阴乱流暗礁，避开卷走记忆碎片的漩涡。',
    loreText: '礁石间残留着远古渡河者的半截道器，警示不可逆流硬闯。',
    firstClearDaoOrigin: 12, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N06', mapId: 'XIII-05', indexInMap: 6, name: '时沙回响湾', category: 'repeatable',
    requiredWorldState: 'present', onlineOnly: false, repeatable: true, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N05',
    linkedRepeatableEventId: 'CH2_RE_01',
    summary: '可重复采晶点：潮汐退去后可反复采集表层时沙结晶。',
    loreText: '时沙随潮汐再生，仅含零散道源与岁月结晶，不含永久道果。',
    firstClearDaoOrigin: 12, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N07', mapId: 'XIII-05', indexInMap: 7, name: '旧日渡船遗骸', category: 'hidden',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: true,
    prerequisiteNodeId: 'CH2_N05',
    linkedHiddenEventId: 'CH2_HE_01',
    summary: '隐藏节点：勘察沉于雾岸的旧日渡船遗骸，获取前人航海札记。',
    loreText: '札记告诫后人：岁月长河只能观测与借势，切忌妄改既定旧史。',
    firstClearDaoOrigin: 0, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N08', mapId: 'XIII-05', indexInMap: 8, name: '岁月偏移观测塔', category: 'mechanism',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N05',
    anchorStepKey: 'temporal_drift',
    summary: '锚点研究环节 2/3：识别河岸与上游之间的「岁月偏移」。',
    loreText: '观测塔的铜晷偏转了三寸七分，精确标出长河流速的错位量。',
    firstClearDaoOrigin: 12, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: '600000',
  },
  {
    nodeId: 'CH2_N09', mapId: 'XIII-05', indexInMap: 9, name: '断晷石阶', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N08',
    summary: '沿断晷石阶登高，抵御迎面而来的时序逆风。',
    loreText: '石阶每级对应一纪沧桑，脚步稳固者方能登顶。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N10', mapId: 'XIII-05', indexInMap: 10, name: '河心守灵哨台', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N09',
    summary: '侦察区域首领 RB04「岁月长河守灵」的巡游规律与时潮弱点。',
    loreText: '守灵每隔九息吐纳一次时潮，正是破开其流沙护盾的窗口。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N11', mapId: 'XIII-05', indexInMap: 11, name: '定河镇魂碑', category: 'echo',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N10',
    summary: '拓印镇魂碑上的锚定铭文，补全归返阵图最后一道符印。',
    loreText: '铭文与第一篇铜棺遗迹的古纹隐隐呼应。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N12', mapId: 'XIII-05', indexInMap: 12, name: '归返锚点基座', category: 'dao',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N11',
    anchorStepKey: 'return_anchor',
    summary: '锚点研究环节 3/3：铸就「归返锚点」，满足 Q2 权限授予前置。',
    loreText: '岁月锚点 L1 缓缓点亮，长河彼岸与当世之间架起稳固的归途。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: '700000',
  },

  // ==================== XIII-06 太古纪元源头 (14 nodes) ====================
  {
    nodeId: 'CH2_N13', mapId: 'XIII-06', indexInMap: 1, name: '太古上游栈道', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N12',
    summary: '逆流踏入太古纪元源头外缘，感受苍茫古老的纪元气息。',
    loreText: '此地回荡着无数早已落幕的纪元钟声。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N14', mapId: 'XIII-06', indexInMap: 2, name: '初纪石林碑廊', category: 'echo',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N13',
    echoClass: 'real_history',
    echoClueKey: 'clue_primordial_stele',
    canonProtected: true,
    summary: '线索 1/4（真实历史）：观测初纪石林中不可动摇的原著历史烙印。',
    loreText: '荒天帝独断万古的剑意残痕静静悬于石林之巅，只可敬观，不可篡改。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 1, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N15', mapId: 'XIII-06', indexInMap: 3, name: '帝影残幕谷', category: 'echo',
    requiredWorldState: 'past', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N14',
    echoClass: 'history_projection',
    canonProtected: true,
    summary: '鉴别「历史投影」：观摩叶天帝、楚天帝镇压动乱的道意投影。',
    loreText: '投影乃岁月长河自发留存的道意映照，绝非可供替代的历史战场。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N16', mapId: 'XIII-06', indexInMap: 4, name: '虚幻蜃楼断崖', category: 'echo',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N14',
    echoClass: 'false_echo',
    echoClueKey: 'clue_false_mirage',
    summary: '线索 2/4（虚假残响）：识破诡异余波伪造的失真历史幻象。',
    loreText: '虚假残响企图诱使修士误判纪元因果，以锚点光照即现原形。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N17', mapId: 'XIII-06', indexInMap: 5, name: '古纪演武废墟', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N16',
    summary: '清理废墟中游荡的纪元残影，回收古老阵纹碎片。',
    loreText: '残碎战旗仍保留着太古战阵的律动。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N18', mapId: 'XIII-06', indexInMap: 6, name: '残响分流石闸', category: 'mechanism',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N17',
    echoClass: 'real_history',
    echoClueKey: 'clue_broken_chronicle',
    summary: '线索 3/4（编年校对）：校准残响分流石闸，比对太古纪年断代。',
    loreText: '石闸合拢后，真史与虚影被清晰分流至两侧河道。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N19', mapId: 'XIII-06', indexInMap: 7, name: '独立支流灵泉', category: 'echo',
    requiredWorldState: 'past', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N18',
    echoClass: 'independent_branch',
    echoClueKey: 'clue_branch_seed',
    summary: '线索 4/4（独立演化分支）：采集不干扰主史的支流演化样本。',
    loreText: '这是一条早已自成闭环的边缘支流，仅作为观测与研究对照。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N20', mapId: 'XIII-06', indexInMap: 8, name: '纪元铭文拓印坛', category: 'repeatable',
    requiredWorldState: 'present', onlineOnly: false, repeatable: true, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N18',
    linkedRepeatableEventId: 'CH2_RE_02',
    summary: '可重复调查点：拓印石林外环浮现的太古铭文残片。',
    loreText: '铭文随长河波动周期重现，可换取稳健的道源与道验补给。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N21', mapId: 'XIII-06', indexInMap: 9, name: '荒古断剑崖隙', category: 'hidden',
    requiredWorldState: 'past', onlineOnly: false, repeatable: false, isHiddenNode: true,
    prerequisiteNodeId: 'CH2_N19',
    linkedHiddenEventId: 'CH2_HE_02',
    canonProtected: true,
    summary: '隐藏节点：于过去态崖隙领悟一缕无名守界者的护道剑意。',
    loreText: '剑意仅赠予心无僭越之念的观史者。',
    firstClearDaoOrigin: 0, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N22', mapId: 'XIII-06', indexInMap: 10, name: '史书残页回廊', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N19',
    summary: '整理飘散的纪元史页，补全四类残响的鉴别图谱。',
    loreText: '真史如铁，投影如镜，支流如枝，虚响如雾。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N23', mapId: 'XIII-06', indexInMap: 11, name: '战皇古台外阶', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N22',
    summary: '逼近太古战皇残影镇守的演武古台，稳住护体道韵。',
    loreText: '古台之上的残影只余战意，不具活体神智。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N24', mapId: 'XIII-06', indexInMap: 12, name: '四象残响辨真仪', category: 'mechanism',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N23',
    summary: '启动四象辨真仪，汇总四条纪元线索验证历史守恒机关。',
    loreText: '机关运转发出清越古音，确认本域历史线未受任何非法扰动。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: '600000',
  },
  {
    nodeId: 'CH2_N25', mapId: 'XIII-06', indexInMap: 13, name: '纪元星火余脉', category: 'hidden',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: true,
    prerequisiteNodeId: 'CH2_N24',
    linkedHiddenEventId: 'CH2_HE_03',
    summary: '隐藏节点：发现封印于辨真仪底部的太古星火余脉。',
    loreText: '一缕温润星火沉淀着无数生灵的守望祈愿。',
    firstClearDaoOrigin: 0, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N26', mapId: 'XIII-06', indexInMap: 14, name: '太古源头观星台', category: 'dao',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N24',
    summary: '登临观星台，锁定下游「当世诸天投影」的时序入口。',
    loreText: '击败 RB05「太古纪元战皇残影」后，即可踏入 XIII-07。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: '650000',
  },

  // ==================== XIII-07 当世诸天投影 (14 nodes) ====================
  {
    nodeId: 'CH2_N27', mapId: 'XIII-07', indexInMap: 1, name: '诸天镜廊入口', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N26',
    summary: '踏入当世诸天投影，观测当世诸界在镜廊中的实时倒影。',
    loreText: '同一座诸天镜域在当世、过去、未来三态下呈现出截然不同的脉络。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N28', mapId: 'XIII-07', indexInMap: 2, name: '当世星轨校准台', category: 'mechanism',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N27',
    calibrationStateKey: 'present',
    summary: '三态校准 1/3（当世）：锁定当下诸天主轴星轨。',
    loreText: '当世星轨稳定后，方可依托岁月锚点安全切入过去与未来态。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: '550000',
  },
  {
    nodeId: 'CH2_N29', mapId: 'XIII-07', indexInMap: 3, name: '现世灵脉折射阵', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N28',
    summary: '梳理当世态下的灵脉折射节点，消除镜面叠影干扰。',
    loreText: '镜面清澈如水，映照出万界生息。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N30', mapId: 'XIII-07', indexInMap: 4, name: '昔世断桥残影', category: 'echo',
    requiredWorldState: 'past', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N28',
    summary: '切入「过去」态：踏上昔世尚且完好的诸天石桥，寻获旧日标尺。',
    loreText: '当世早已崩断的石桥，在过去态下仍保有完整铭刻。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N31', mapId: 'XIII-07', indexInMap: 5, name: '过去态钟楼校准仪', category: 'mechanism',
    requiredWorldState: 'past', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N30',
    calibrationStateKey: 'past',
    summary: '三态校准 2/3（过去）：对齐昔世钟楼节拍，提取历史基频。',
    loreText: '钟声与当世坐标共振，误差收敛至毫厘之内。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: '550000',
  },
  {
    nodeId: 'CH2_N32', mapId: 'XIII-07', indexInMap: 6, name: '三态巡检回廊', category: 'repeatable',
    requiredWorldState: 'present', onlineOnly: false, repeatable: true, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N31',
    linkedRepeatableEventId: 'CH2_RE_03',
    summary: '可重复调查点：巡检诸天镜廊边缘，回收析出的时序晶尘。',
    loreText: '每次巡检仅结算常规资源，永不重复触发三态首通奖励。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N33', mapId: 'XIII-07', indexInMap: 7, name: '未来态星图裂隙', category: 'fate',
    requiredWorldState: 'future', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N31',
    summary: '切入「未来」态：观测未来投影中隐现的星图裂隙。',
    loreText: '未来的星辰尚未定型，每一道裂隙都对应一种可能轨迹。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N34', mapId: 'XIII-07', indexInMap: 8, name: '未来态时序校准盘', category: 'mechanism',
    requiredWorldState: 'future', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N33',
    calibrationStateKey: 'future',
    summary: '三态校准 3/3（未来）：完成未来投影频率校准，达成三态合一。',
    loreText: '当世、过去、未来三道星光交汇于同一点，指明未至之世门户。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: '550000',
  },
  {
    nodeId: 'CH2_N35', mapId: 'XIII-07', indexInMap: 9, name: '镜中无名灯塔', category: 'hidden',
    requiredWorldState: 'future', onlineOnly: false, repeatable: false, isHiddenNode: true,
    prerequisiteNodeId: 'CH2_N34',
    linkedHiddenEventId: 'CH2_HE_04',
    summary: '隐藏节点：在未来态薄雾中点亮无名灯塔，收获稳态归返秘录。',
    loreText: '灯塔保证无论时空如何动荡，归返当世之路永不湮灭。',
    firstClearDaoOrigin: 0, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N36', mapId: 'XIII-07', indexInMap: 10, name: '错位叠影走廊', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N34',
    summary: '归返当世并清扫走廊内残留的叠影魔物。',
    loreText: '三态校准后，错位叠影迅速显露破绽。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 1, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N37', mapId: 'XIII-07', indexInMap: 11, name: '诸天投影中枢台', category: 'dao',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N36',
    summary: '在中枢台汇总三态校准数据，生成安全越界密钥。',
    loreText: '三态密钥稳固无缺，可直接抵御未至之世的时序乱风。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N38', mapId: 'XIII-07', indexInMap: 12, name: '命影折光池', category: 'regular',
    requiredWorldState: 'future', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N37',
    summary: '在未来态折光池洞察区域首领 RB06「未来命影」的分身规律。',
    loreText: '命影真身永远与当世锚点频率一致。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N39', mapId: 'XIII-07', indexInMap: 13, name: '归返稳压石阵', category: 'repeatable',
    requiredWorldState: 'present', onlineOnly: false, repeatable: true, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N37',
    linkedRepeatableEventId: 'CH2_RE_04',
    summary: '可重复演练：维护稳压石阵并回收多余时序能量。',
    loreText: '稳压石阵确保随时可将界态拉回当世安全区。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N40', mapId: 'XIII-07', indexInMap: 14, name: '未至之门观测台', category: 'dao',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N38',
    summary: '开启通往 XIII-08「未至之世」的正式门户。',
    loreText: '击败 RB06「未来命影」后，即可凭 T01+Q2 合法踏入未至之世。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: '650000',
  },

  // ==================== XIII-08 未至之世 (16 nodes) ====================
  {
    nodeId: 'CH2_N41', mapId: 'XIII-08', indexInMap: 1, name: '未至边缘灰雾', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N40',
    summary: '以 T01 祭道圆满之身合法踏入未至之世外围灰雾。',
    loreText: '此处尚未被任何纪元定型，万物皆处于可能性的叠加之中。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N42', mapId: 'XIII-08', indexInMap: 2, name: '万千分岔观测台', category: 'fate',
    requiredWorldState: 'future', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N41',
    futureTrialStepKey: 'observe_branches',
    summary: '未来观测环节 1/3：观测千百条未至分支并剔除虚妄幻径。',
    loreText: '真正的超脱之路不在于逃避因果，而在于于变局中守住本心。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: '600000',
  },
  {
    nodeId: 'CH2_N43', mapId: 'XIII-08', indexInMap: 3, name: '流光沙漏荒原', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N42',
    summary: '横渡悬浮沙漏构成的光阴荒原，收集凝聚的岁月结晶。',
    loreText: '沙漏倒转只扰乱表象，无法动摇修士已刻入本源的道基。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N44', mapId: 'XIII-08', indexInMap: 4, name: '逆潮试炼廊', category: 'regular',
    requiredWorldState: 'past', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N43',
    summary: '在过去态试炼廊迎击岁月逆流冲击，适应 CB02 机制节奏。',
    loreText: '先知逆流之势，方能从容应对岁月守望者的第二阶段。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N45', mapId: 'XIII-08', indexInMap: 5, name: '残响稳态石碑', category: 'mechanism',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N44',
    futureTrialStepKey: 'stabilize_echo',
    summary: '未来观测环节 2/3：以岁月锚点稳固石碑，凝聚岁月证明 P03 雏形（S1）。',
    loreText: '石碑亮起古朴金纹，岁月证明 P03 初阶印记应运而生。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: '650000',
  },
  {
    nodeId: 'CH2_N46', mapId: 'XIII-08', indexInMap: 6, name: '未定星海浅湾', category: 'regular',
    requiredWorldState: 'future', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N45',
    summary: '穿行未定星海，收束溢散的原初本源与时间微粒。',
    loreText: '星海深处隐约可见第三篇「万界因果海」的遥远坐标微光。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N47', mapId: 'XIII-08', indexInMap: 7, name: '时序秘匣藏室', category: 'hidden',
    requiredWorldState: 'future', onlineOnly: false, repeatable: false, isHiddenNode: true,
    prerequisiteNodeId: 'CH2_N46',
    linkedHiddenEventId: 'CH2_HE_05',
    summary: '隐藏节点：开启未来态秘匣藏室，获知逆岁权能研究笔记。',
    loreText: '笔记强调：权能资格仅开启研究之门，仍需以正统资源逐步参悟。',
    firstClearDaoOrigin: 0, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N48', mapId: 'XIII-08', indexInMap: 8, name: '逆岁权能参悟台', category: 'dao',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N46',
    summary: '勘察逆岁权能（AUTH-03）在 XIII-08 的正统参悟基座。',
    loreText: '取得资格后可于权能殿按冻结成本解锁与研习，不可免费直升。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N49', mapId: 'XIII-08', indexInMap: 9, name: '光阴晶脉巡采点', category: 'repeatable',
    requiredWorldState: 'present', onlineOnly: false, repeatable: true, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N48',
    linkedRepeatableEventId: 'CH2_RE_05',
    summary: '可重复采晶点：采集未至之世外环析出的稳定岁月结晶。',
    loreText: '为低库存玩家提供合法、可重复的突破前资源恢复渠道。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N50', mapId: 'XIII-08', indexInMap: 10, name: '古今交错长阶', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N48',
    summary: '踏上通往岁月试炼主坛的古今交错长阶。',
    loreText: '长阶左右分别映出第一篇高原余烬与太古纪元盛景。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N51', mapId: 'XIII-08', indexInMap: 11, name: '万古日晷广场', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N50',
    summary: '肃清广场守卫残影，开启岁月试炼坛外环禁制。',
    loreText: '巨型日晷的指针已指向试炼开启之刻。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N52', mapId: 'XIII-08', indexInMap: 12, name: '岁月试炼正坛', category: 'dao',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N51',
    futureTrialStepKey: 'temporal_trial',
    summary: '未来观测环节 3/3（在线专属）：完成岁月试炼，解锁 P03 S2 与 Q3 授予资格。',
    loreText: '试炼不可由离线挂机或自动策略代劳，须以当世真身亲证。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: '700000',
  },
  {
    nodeId: 'CH2_N53', mapId: 'XIII-08', indexInMap: 13, name: '守望者圣殿前庭', category: 'regular',
    requiredWorldState: 'present', onlineOnly: false, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N52',
    summary: '整顿状态与岁月锚点，准备直面章节首领 CB02「岁月守望者」。',
    loreText: '殿门缓缓开启，四重时序法则在殿内交织旋转。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: EXP_STEP,
  },
  {
    nodeId: 'CH2_N54', mapId: 'XIII-08', indexInMap: 14, name: '万古归一证道台', category: 'dao',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N53',
    summary: '在证道台凝聚第二篇道果精华（DF_S02 +26，累计 52）。',
    loreText: '两篇道果交相辉映，已超过超脱一重·斩道所需的 48 点道果门槛。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: '700000',
  },
  {
    nodeId: 'CH2_N55', mapId: 'XIII-08', indexInMap: 15, name: '斩道破境祭坛', category: 'dao',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N54',
    summary: '核验 T02 突破前置（Q3 / 52 道果 / 36h 道验 / 180 道源 / 16 本源 / 30 岁月结晶）。',
    loreText: '在此手动确认突破，迈入「超脱一重·斩道（T02）」。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: '700000',
  },
  {
    nodeId: 'CH2_N56', mapId: 'XIII-08', indexInMap: 16, name: '万界因果海坐标碑', category: 'fate',
    requiredWorldState: 'present', onlineOnly: true, repeatable: false, isHiddenNode: false,
    prerequisiteNodeId: 'CH2_N55',
    summary: '刻录第三篇「诸世因果」入口坐标，完成第二篇正式收束（CONTENT-03 保持未开放）。',
    loreText: '坐标碑指向遥远的万界因果海，静候第三篇正式开启。',
    firstClearDaoOrigin: 11, firstClearPrimalSource: 0, firstClearTimeCrystal: 0, firstClearDaoExp: '700000',
  },
]);

export const CH2_NODE_MAP: Readonly<Record<string, V13Ch2NodeDefinition>> = Object.freeze(
  Object.fromEntries(CH2_EXPLORATION_NODES.map((n) => [n.nodeId, n]))
);

export const CH2_EXPLORATION_BUDGET_SUMMARY = Object.freeze({
  totalNodes: CH2_EXPLORATION_NODES.length,
  byMap: {
    'XIII-05': CH2_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-05').length,
    'XIII-06': CH2_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-06').length,
    'XIII-07': CH2_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-07').length,
    'XIII-08': CH2_EXPLORATION_NODES.filter((n) => n.mapId === 'XIII-08').length,
  },
  hiddenNodes: CH2_EXPLORATION_NODES.filter((n) => n.isHiddenNode).length,
  repeatableNodes: CH2_EXPLORATION_NODES.filter((n) => n.repeatable).length,
  anchorStepNodes: CH2_EXPLORATION_NODES.filter((n) => Boolean(n.anchorStepKey)).length,
  echoClueNodes: CH2_EXPLORATION_NODES.filter((n) => Boolean(n.echoClueKey)).length,
  worldStateCalibrationNodes: CH2_EXPLORATION_NODES.filter((n) => Boolean(n.calibrationStateKey)).length,
  futureTrialNodes: CH2_EXPLORATION_NODES.filter((n) => Boolean(n.futureTrialStepKey)).length,
});
