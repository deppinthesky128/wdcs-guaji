/**
 * Stage XIII-CONTENT-01 (WP-01 & WP-02):
 * Chapter 1「高原余烬」48 Unique Non-Template Exploration Nodes across 4 Official Maps:
 * - XIII-01 高原寂灭之墟 (10 nodes)
 * - XIII-02 黑暗祭坛残界 (12 nodes)
 * - XIII-03 万古无声之地 (12 nodes)
 * - XIII-04 铜棺遗迹 (14 nodes)
 *
 * Canon compliance:
 * - Follows V12 shatter_origin true ending aftermath
 * - Ten Ancestors permanently terminated (never revived)
 * - Plateau Consciousness is NOT a normal mainline Boss
 * - Zero V12 global corruption restart
 * - Zero premature full reveal of 三世铜棺之主 / 无名病者 / 三天帝 canon protected
 * - Hidden events (4) and repeatable events (5) are NOT double-counted inside these 48 nodes.
 */

import type { V13ExploreNodeCategory } from '../../types';
import { getCanonicalV13MapName } from '../../domain/exploration/mapRegistry';

export type Ch1OfficialMapId = 'XIII-01' | 'XIII-02' | 'XIII-03' | 'XIII-04';

export type Ch1NonHiddenNodeCategory = Exclude<V13ExploreNodeCategory, 'hidden' | 'repeatable'>;

export interface Ch1ExplorationNodeDef {
  readonly nodeId: string;
  readonly mapId: Ch1OfficialMapId;
  readonly indexInMap: number;
  readonly name: string;
  readonly category: Ch1NonHiddenNodeCategory;
  readonly summary: string;
  readonly loreText: string;
  readonly daoOriginReward: number;
  readonly primalSourceReward: number;
  readonly daoExpReward: string; // BigInt string
  readonly isCoreResearchNode: boolean;
  readonly dfSubItemKey: string | null;
}

export interface Ch1MapDetailDef {
  readonly mapId: Ch1OfficialMapId;
  readonly name: string;
  readonly subtitle: string;
  readonly nodeBudget: number;
  readonly unlockPrerequisiteMapId: Ch1OfficialMapId | null;
  readonly unlockPrerequisiteQuestId: string | null;
  readonly regionalBossId: 'RB01' | 'RB02' | 'RB03' | null;
  readonly chapterBossId: 'CB01' | null;
  readonly canonSummary: string;
}

export const CH1_OFFICIAL_MAPS: readonly Ch1MapDetailDef[] = Object.freeze([
  {
    mapId: 'XIII-01',
    name: getCanonicalV13MapName('XIII-01'),
    subtitle: '厄土崩碎后的寂灭灰原',
    nodeBudget: 10,
    unlockPrerequisiteMapId: null,
    unlockPrerequisiteQuestId: null,
    regionalBossId: 'RB01',
    chapterBossId: null,
    canonSummary: '第十二卷「斩碎源头」之后，十大始祖彻底寂灭，高原不再扩散诡异污染，只余焦黑灰烬与微弱的原初道韵残火。',
  },
  {
    mapId: 'XIII-02',
    name: getCanonicalV13MapName('XIII-02'),
    subtitle: '崩裂祭坛与无主残纹',
    nodeBudget: 12,
    unlockPrerequisiteMapId: 'XIII-01',
    unlockPrerequisiteQuestId: 'MQ_CH1_02',
    regionalBossId: 'RB02',
    chapterBossId: null,
    canonSummary: '曾献祭诸天的黑暗祭坛已化为断壁残垣，残存道纹不再受始祖驱使，却在虚空引力下凝结出无主执念残魂。',
  },
  {
    mapId: 'XIII-03',
    name: getCanonicalV13MapName('XIII-03'),
    subtitle: '大道余波沉淀的死寂边界',
    nodeBudget: 12,
    unlockPrerequisiteMapId: 'XIII-02',
    unlockPrerequisiteQuestId: 'MQ_CH1_04',
    regionalBossId: 'RB03',
    chapterBossId: null,
    canonSummary: '高原外缘的万古寂静带，连时间回响都趋近停滞；此处保留着远早于始祖时代的无名石刻与道则折痕。',
  },
  {
    mapId: 'XIII-04',
    name: getCanonicalV13MapName('XIII-04'),
    subtitle: '原初轨迹与三世铜棺外缘印记',
    nodeBudget: 14,
    unlockPrerequisiteMapId: 'XIII-03',
    unlockPrerequisiteQuestId: 'MQ_CH1_06',
    regionalBossId: null,
    chapterBossId: 'CB01',
    canonSummary: '灰原最深处一道横贯界壁的青铜拖痕，仅存外缘印记与原初残念，尚未揭晓铜棺之主全貌，却已指向诸世之外。',
  },
]);

/**
 * 48 Unique Exploration Nodes across XIII-01 (10), XIII-02 (12), XIII-03 (12), XIII-04 (14).
 * Total node rewards: dao_origin = 240 (5 each), primal_source = 4 (1 on each map's final core node),
 * daoExp = 48 * 250,000 = 12,000,000 (12h nominal; paired with quests/bosses reaches >18h T01 requirement cleanly).
 */
export const CH1_EXPLORATION_NODES: readonly Ch1ExplorationNodeDef[] = Object.freeze([
  // ==================== XIII-01 高原寂灭之墟 (10 nodes) ====================
  {
    nodeId: 'CH1_N01', mapId: 'XIII-01', indexInMap: 1, name: '灰原初阶断崖', category: 'regular',
    summary: '踏入寂灭灰原的第一处立足点，观测残火流向。',
    loreText: '黑雾已随源头崩碎而散去，脚下焦土仍残留祭道余温，风过无声。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N02', mapId: 'XIII-01', indexInMap: 2, name: '始祖陨落冷坑', category: 'echo',
    summary: '勘查始祖彻底寂灭后的空寂巨坑，确认无复苏迹象。',
    loreText: '坑底再无血脉与诡异法则跳动，只有被彻底抹除的空洞道痕。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N03', mapId: 'XIII-01', indexInMap: 3, name: '断剑余烬坡', category: 'regular',
    summary: '收集古纪元征战留下的兵戈道韵碎片。',
    loreText: '半截残剑斜插灰烬中，剑身微鸣，仿佛仍在向逝去的时代致意。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N04', mapId: 'XIII-01', indexInMap: 4, name: '熄灭石灯列阵', category: 'mechanism',
    summary: '校正高原外缘引路石灯，稳固自身祭道坐标。',
    loreText: '七盏石灯重新映出微弱清辉，标记出通往祭坛残界的稳定路径。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N05', mapId: 'XIII-01', indexInMap: 5, name: '孤烟裂谷', category: 'regular',
    summary: '穿越余烬翻涌的裂谷带，剥离游离死气。',
    loreText: '裂谷深处不再涌出黑血，唯有一缕缕淡金道烟向上蒸腾。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N06', mapId: 'XIII-01', indexInMap: 6, name: '残火映照碑', category: 'dao',
    summary: '临摹碑面新生的祭道稳固铭文。',
    loreText: '失去诡异遮蔽后，石碑深层浮现出早于厄土纪元的原始道字。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N07', mapId: 'XIII-01', indexInMap: 7, name: '寂灭风蚀台', category: 'void',
    summary: '在界风吹拂的高台感知高原之外的虚空厚度。',
    loreText: '向远处眺望，高原只是无尽诸世海面上一座正在冷却的孤礁。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N08', mapId: 'XIII-01', indexInMap: 8, name: '旧世因果残丝', category: 'fate',
    summary: '梳理残留于灰原上空的诸天因果余线。',
    loreText: '诸天已得安宁，连向高原的最后几缕悲愿正缓缓化作清光消散。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N09', mapId: 'XIII-01', indexInMap: 9, name: '余烬核心熔池', category: 'regular',
    summary: '直面高原余烬汇聚点，清理躁动的灰烬构装体。',
    loreText: '熔池中央悬浮着一团失控的余烬火核，正是区域强敌盘踞之所。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N10', mapId: 'XIII-01', indexInMap: 10, name: '灰原原初采样点', category: 'dao',
    summary: '提取高原寂灭之墟第一份原初余烬样本（核心研究子项 1/4）。',
    loreText: '将冷却后的灰烬析出微尘，其中竟藏着一丝远超祭道层级的原初质点。',
    daoOriginReward: 5, primalSourceReward: 1, daoExpReward: '250000', isCoreResearchNode: true, dfSubItemKey: 'DF_S01_SUB_XIII01',
  },

  // ==================== XIII-02 黑暗祭坛残界 (12 nodes) ====================
  {
    nodeId: 'CH1_N11', mapId: 'XIII-02', indexInMap: 1, name: '断阶迎道口', category: 'regular',
    summary: '踏上倾斜断裂的祭坛外阶，清除游荡残灵。',
    loreText: '昔日令仙帝战栗的黑石阶梯，如今裂纹遍布，再无威压。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N12', mapId: 'XIII-02', indexInMap: 2, name: '碎裂献祭槽', category: 'echo',
    summary: '查验干涸的祭祀沟槽，确认源头通道已永久断绝。',
    loreText: '槽底积满白灰，往昔献祭诸天的循环再无任何重启可能。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N13', mapId: 'XIII-02', indexInMap: 3, name: '倒塌黑曜石柱', category: 'regular',
    summary: '在倾覆石柱间搜集完整的道源结晶。',
    loreText: '石柱内芯封存着被截留的纯净道源，剥离外壳即可炼化。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N14', mapId: 'XIII-02', indexInMap: 4, name: '无主阵盘遗址', category: 'mechanism',
    summary: '拆解失去中枢的古阵盘，防止残阵塌缩。',
    loreText: '十二枚阵眼依次熄灭，释放出被囚禁数纪元的清澈法则流。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N15', mapId: 'XIII-02', indexInMap: 5, name: '残纹回廊', category: 'dao',
    summary: '解析祭坛回廊中逆转后的古老纹路。',
    loreText: '细看之下，这些纹路并非高原原创，而是模仿某件更古老器物的拙劣仿刻。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N16', mapId: 'XIII-02', indexInMap: 6, name: '灰焰供桌', category: 'regular',
    summary: '清理盘踞在供桌周边的残焰影兽。',
    loreText: '无主灰焰只剩本能吞噬，在祭道威压下迅速归于平息。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N17', mapId: 'XIII-02', indexInMap: 7, name: '旧世祈愿裂隙', category: 'fate',
    summary: '安抚曾被祭坛吞没的诸天残存记忆回声。',
    loreText: '一段段零碎祝祷化作萤火升空，为残界带来片刻清明。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N18', mapId: 'XIII-02', indexInMap: 8, name: '虚空折射镜面', category: 'void',
    summary: '透过祭坛裂口观测外部界海的微光。',
    loreText: '裂口之外并非黑暗，而是无穷叠映的诸世光带。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N19', mapId: 'XIII-02', indexInMap: 9, name: '崩坏法铃架', category: 'mechanism',
    summary: '敲响残存青铜法铃，驱散凝滞执念。',
    loreText: '低沉钟鸣荡开三千里灰雾，显露出祭坛深层的暗室通道。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N20', mapId: 'XIII-02', indexInMap: 10, name: '祭坛暗室档案', category: 'echo',
    summary: '翻阅暗室石匣中关于「铜棺外迹」的零星记载。',
    loreText: '石板仅记「棺影过境，余灰生变」，后半段早已被岁月风化。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N21', mapId: 'XIII-02', indexInMap: 11, name: '聚魂黑坛中心', category: 'regular',
    summary: '突破残魂风暴，直抵黑暗祭坛核心残台。',
    loreText: '亿万无主执念在此纠缠成团，化作阻路的聚合体。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N22', mapId: 'XIII-02', indexInMap: 12, name: '祭坛逆纹采样台', category: 'dao',
    summary: '提取黑暗祭坛残界原初纹路样本（核心研究子项 2/4）。',
    loreText: '剥离表层黑暗后，底层铭文指向高原之外的万古无声之地。',
    daoOriginReward: 5, primalSourceReward: 1, daoExpReward: '250000', isCoreResearchNode: true, dfSubItemKey: 'DF_S01_SUB_XIII02',
  },

  // ==================== XIII-03 万古无声之地 (12 nodes) ====================
  {
    nodeId: 'CH1_N23', mapId: 'XIII-03', indexInMap: 1, name: '静默界碑', category: 'regular',
    summary: '跨越无声带入口界碑，适应法则沉寂压制。',
    loreText: '一切法音在此自动消弭，唯有道心自鸣方可辨明方向。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N24', mapId: 'XIII-03', indexInMap: 2, name: '凝滞沙漏谷', category: 'void',
    summary: '观测谷中悬浮不落的灰沙，体悟时间停滞边界。',
    loreText: '每一粒悬空灰沙都封存着一个早已结束的微尘纪元。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N25', mapId: 'XIII-03', indexInMap: 3, name: '无字古碑林', category: 'echo',
    summary: '以神念触碰百座无字碑，捕捉沉睡道韵。',
    loreText: '碑面无字，却在神念掠过时泛起淡淡青铜色涟漪。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N26', mapId: 'XIII-03', indexInMap: 4, name: '寂音断桥', category: 'regular',
    summary: '修补断桥虚空踏板，驱散伏击的寂灭守影。',
    loreText: '桥下是无底灰海，踏稳每一步都需以祭道本源为锚。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N27', mapId: 'XIII-03', indexInMap: 5, name: '折光道镜池', category: 'dao',
    summary: '借静水镜面映照自身祭道根基，校准突破缺口。',
    loreText: '镜中道果初具雏形，只差圆满之机便可跨越旧界上限。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N28', mapId: 'XIII-03', indexInMap: 6, name: '万古沉钟亭', category: 'mechanism',
    summary: '清理钟亭积尘，记录无声钟的共鸣频率。',
    loreText: '钟杵轻触却无声响，但整片无声之地的道则随之轻微校准。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N29', mapId: 'XIII-03', indexInMap: 7, name: '逝水因果渡', category: 'fate',
    summary: '辨识渡口残留的古老足迹与远行气息。',
    loreText: '曾有绝世身影在此停步眺望，却未留下姓名，只余一缕清风。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N30', mapId: 'XIII-03', indexInMap: 8, name: '白霜石林', category: 'regular',
    summary: '穿过法则结晶化作的白霜石林，采集道源晶簇。',
    loreText: '石林晶簇纯净无瑕，是打磨祭道圆满根基的上佳资粮。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N31', mapId: 'XIII-03', indexInMap: 9, name: '空寂观星台', category: 'void',
    summary: '在观星台测绘诸世外缘的星轨偏移。',
    loreText: '天穹之上并无旧日星辰，唯有遥远诸世投下的淡金光弧。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N32', mapId: 'XIII-03', indexInMap: 10, name: '静默封存匣', category: 'echo',
    summary: '开启无声地带边缘的封存石匣，获取外缘星图残片。',
    loreText: '残片勾勒出铜棺遗迹的大致方位，与祭坛暗室记载彼此印证。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N33', mapId: 'XIII-03', indexInMap: 11, name: '沉寂守灵殿前', category: 'regular',
    summary: '肃清殿前守卫石傀，直面万古沉寂守灵。',
    loreText: '守灵并非诡异造物，而是无声之地自然孕育的法则化身。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N34', mapId: 'XIII-03', indexInMap: 12, name: '无声道核采样点', category: 'dao',
    summary: '提取万古无声之地原初静默样本（核心研究子项 3/4）。',
    loreText: '静默之核与灰原余烬共鸣，铜棺遗迹的门户随之显现。',
    daoOriginReward: 5, primalSourceReward: 1, daoExpReward: '250000', isCoreResearchNode: true, dfSubItemKey: 'DF_S01_SUB_XIII03',
  },

  // ==================== XIII-04 铜棺遗迹 (14 nodes) ====================
  {
    nodeId: 'CH1_N35', mapId: 'XIII-04', indexInMap: 1, name: '青铜拖痕起点', category: 'regular',
    summary: '踏入铜棺遗迹外环，丈量横贯灰原的巨大压痕。',
    loreText: '万古之前某物曾自此掠过，仅一道浅浅拖痕便令大道永久退避。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N36', mapId: 'XIII-04', indexInMap: 2, name: '铜锈道尘带', category: 'regular',
    summary: '收集拖痕边缘自然剥落的细微铜锈道尘。',
    loreText: '看似寻常的青铜微尘，却蕴含令祭道法则震颤的厚重本源。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N37', mapId: 'XIII-04', indexInMap: 3, name: '三世光影残碑', category: 'echo',
    summary: '观摩遗迹外围自然映出的模糊三世倒影。',
    loreText: '过去、现世、未来三道虚影一闪而逝，尚难窥见真容。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N38', mapId: 'XIII-04', indexInMap: 4, name: '原初折痕峡谷', category: 'void',
    summary: '穿行于空间自然折叠的青铜峡谷，稳固识海。',
    loreText: '峡谷两侧壁面光滑如镜，映出无数尚未踏足的诸世剪影。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N39', mapId: 'XIII-04', indexInMap: 5, name: '古纹共振柱', category: 'mechanism',
    summary: '以道源激活四根青铜共振柱，开启内环通道。',
    loreText: '四柱齐鸣，将遗迹深处紊乱的残波梳理成清晰道轨。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N40', mapId: 'XIII-04', indexInMap: 6, name: '祭道试剑石', category: 'dao',
    summary: '在青铜遗石前演练祭道绝学，检验实战火候。',
    loreText: '剑光落石仅留寸许白痕，反震之力却令自身道则愈发凝练。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N41', mapId: 'XIII-04', indexInMap: 7, name: '无名枯药圃', category: 'echo',
    summary: '察看遗迹角落一处早已干涸的药土浅坑。',
    loreText: '泥土中残存一丝极淡的病气与草木清香，却无从追溯主人来历。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N42', mapId: 'XIII-04', indexInMap: 8, name: '诸世微光缝隙', category: 'fate',
    summary: '在遗迹缝隙聆听来自岁月长河彼岸的微弱潮声。',
    loreText: '潮声遥远而浩瀚，预示着下一程将跨越高原、步入万古岁月。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N43', mapId: 'XIII-04', indexInMap: 9, name: '青铜卫影回廊', category: 'regular',
    summary: '击退遗迹内环由道韵凝成的青铜卫影。',
    loreText: '卫影招式古朴苍茫，似在替遗迹筛查来者是否具备破境资格。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N44', mapId: 'XIII-04', indexInMap: 10, name: '原初法则星盘', category: 'mechanism',
    summary: '校准遗迹星盘，汇合前三大地图的核心采样数据。',
    loreText: '三份样本落盘成环，第一篇核心研究的最后拼图近在咫尺。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N45', mapId: 'XIII-04', indexInMap: 11, name: '问心青铜阶', category: 'dao',
    summary: '登临九重青铜台阶，锤炼祭道圆满心境。',
    loreText: '每登一级，过往十二卷修行的因果沉淀皆清晰映照心湖。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N46', mapId: 'XIII-04', indexInMap: 12, name: '铜棺印记祭坛', category: 'void',
    summary: '近距离拓印铜棺外缘印记，记录原初结构频谱。',
    loreText: '印记只显一角轮廓，却已足够点亮诸世探索的初阶权限。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N47', mapId: 'XIII-04', indexInMap: 13, name: '原初残念封域', category: 'regular',
    summary: '清理封域外围残波，为迎战章节首领 CB01 做好准备。',
    loreText: '封域中央一缕原初残念缓缓苏醒，散发着考验祭道圆满的浩瀚威压。',
    daoOriginReward: 5, primalSourceReward: 0, daoExpReward: '250000', isCoreResearchNode: false, dfSubItemKey: null,
  },
  {
    nodeId: 'CH1_N48', mapId: 'XIII-04', indexInMap: 14, name: '铜棺遗迹核心采样点', category: 'dao',
    summary: '完成第四份原初样本采集与核心研究汇总（核心研究子项 4/4）。',
    loreText: '四域样本合流，第一篇核心研究水到渠成，可正式呈交验证并开启 Q1 权限。',
    daoOriginReward: 5, primalSourceReward: 1, daoExpReward: '250000', isCoreResearchNode: true, dfSubItemKey: 'DF_S01_SUB_XIII04',
  },
]);

export const CH1_EXPLORATION_NODE_MAP: Readonly<Record<string, Ch1ExplorationNodeDef>> = Object.freeze(
  Object.fromEntries(CH1_EXPLORATION_NODES.map((n) => [n.nodeId, n]))
);

export function getCh1NodesByMap(mapId: Ch1OfficialMapId): readonly Ch1ExplorationNodeDef[] {
  return CH1_EXPLORATION_NODES.filter((n) => n.mapId === mapId);
}
