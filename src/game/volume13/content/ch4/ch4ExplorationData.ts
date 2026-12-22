/**
 * Stage XIII-CONTENT-04 (WP-01): Chapter 4「大道尽头」Official Maps & 64 Exploration Nodes
 * - 4 Official Maps (canonical names via D40 single authority):
 *   * XIII-13 万道起源之海 (14 nodes)
 *   * XIII-14 三千大道天   (16 nodes)
 *   * XIII-15 无道之境     (16 nodes)
 *   * XIII-16 大道终焉     (18 nodes)
 * - Total: 64 nodes (Ch1 48 + Ch2 56 + Ch3 64 + Ch4 64 = 232 / 464 official nodes).
 * - Includes exactly 5 hidden nodes & 5 repeatable nodes inside the 64 nodes.
 * - Causal Tree 84 nodes remain strictly excluded from the 560 exploration node budget.
 */

import type { V13PermissionLevel, V13RealmStage } from '../../types';
import { getCanonicalV13MapName } from '../../domain/exploration/mapRegistry';

export type V13Ch4MapId = 'XIII-13' | 'XIII-14' | 'XIII-15' | 'XIII-16';
export type V13Ch4NodeKind = 'regular' | 'dao' | 'mechanism' | 'hidden' | 'repeatable';

export interface V13Ch4MapDef {
  readonly mapId: V13Ch4MapId;
  readonly name: string;
  readonly nodeBudget: number;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly prerequisiteBossId: string | null;
  readonly hasDaoSuppressionEnv: boolean;
  readonly coreTheme: string;
}

export interface V13Ch4ExploreNodeDef {
  readonly nodeId: string;
  readonly mapId: V13Ch4MapId;
  readonly indexInMap: number;
  readonly name: string;
  readonly kind: V13Ch4NodeKind;
  readonly onlineOnly: boolean;
  readonly isHiddenNode: boolean;
  readonly isRepeatableNode: boolean;
  readonly prerequisiteNodeId: string | null;
  readonly requiredPermission: V13PermissionLevel;
  readonly firstClearDaoOrigin: number;
  readonly firstClearPrimalSource: number;
  readonly firstClearVoidEssence: number;
  readonly firstClearDaoExp: string;
  readonly dfS05SubKey?: 'df_s05_xiii13' | 'df_s05_xiii14' | 'df_s05_xiii15' | 'df_s05_xiii16';
  readonly specialRole?:
    | 'DAO_CONSTRUCT_ALTAR_Q6'
    | 'FUSION_HALL_UNLOCK'
    | 'DAO_SUPPRESSION_TRIAL_AUTH01_A2'
    | 'DAO_END_TRIAL_Q7_P01_AUTH01_A4'
    | 'CB04_GATE';
  readonly summary: string;
}

export const CH4_OFFICIAL_MAPS: readonly V13Ch4MapDef[] = Object.freeze([
  {
    mapId: 'XIII-13',
    name: getCanonicalV13MapName('XIII-13'),
    nodeBudget: 14,
    requiredStage: 'T04',
    requiredPermission: 'Q5',
    prerequisiteBossId: null,
    hasDaoSuppressionEnv: false,
    coreTheme: '开启大道构筑(Q6)、演练九大道主副位、解锁因果树大道分支 CT-B04 并迎战 RB10。',
  },
  {
    mapId: 'XIII-14',
    name: getCanonicalV13MapName('XIII-14'),
    nodeBudget: 16,
    requiredStage: 'T04',
    requiredPermission: 'Q6',
    prerequisiteBossId: 'RB10',
    hasDaoSuppressionEnv: false,
    coreTheme: '推演 36 基础融合与 12 进阶融合、实测六大流派构筑预设并迎战 RB11。',
  },
  {
    mapId: 'XIII-15',
    name: getCanonicalV13MapName('XIII-15'),
    nodeBudget: 16,
    requiredStage: 'T04',
    requiredPermission: 'Q6',
    prerequisiteBossId: 'RB11',
    hasDaoSuppressionEnv: true,
    coreTheme: '体验有界可恢复的无道压制环境、取得斩道(AUTH-01) A2 资格并迎战 RB12。',
  },
  {
    mapId: 'XIII-16',
    name: getCanonicalV13MapName('XIII-16'),
    nodeBudget: 18,
    requiredStage: 'T04',
    requiredPermission: 'Q6',
    prerequisiteBossId: 'RB12',
    hasDaoSuppressionEnv: false,
    coreTheme: '完成大道终焉试炼(Q7)、推进大道证明 P01 至 S2、取得斩道 A4 资格、击败四阶段 CB04 并领取 DF_S05(+28)。',
  },
]);

export const CH4_MAP_MAP: Readonly<Record<V13Ch4MapId, V13Ch4MapDef>> = Object.freeze(
  Object.fromEntries(CH4_OFFICIAL_MAPS.map((m) => [m.mapId, m])) as Record<V13Ch4MapId, V13Ch4MapDef>
);

function buildMapNodes(
  mapId: V13Ch4MapId,
  startGlobalIdx: number,
  specs: readonly {
    readonly name: string;
    readonly kind: V13Ch4NodeKind;
    readonly onlineOnly?: boolean;
    readonly reqPerm?: V13PermissionLevel;
    readonly daoOrigin?: number;
    readonly primal?: number;
    readonly voidEss?: number;
    readonly daoExp?: string;
    readonly dfS05SubKey?: V13Ch4ExploreNodeDef['dfS05SubKey'];
    readonly specialRole?: V13Ch4ExploreNodeDef['specialRole'];
    readonly summary: string;
  }[]
): V13Ch4ExploreNodeDef[] {
  const defaultPerm: V13PermissionLevel = mapId === 'XIII-13' ? 'Q5' : 'Q6';
  let lastMainNodeId: string | null = null;
  return specs.map((sp, i) => {
    const g = startGlobalIdx + i;
    const nodeId = `CH4_N${String(g).padStart(2, '0')}`;
    const isOptional = sp.kind === 'hidden' || sp.kind === 'repeatable';
    const prerequisiteNodeId = lastMainNodeId;
    if (!isOptional) {
      lastMainNodeId = nodeId;
    }
    return Object.freeze({
      nodeId,
      mapId,
      indexInMap: i + 1,
      name: sp.name,
      kind: sp.kind,
      onlineOnly: Boolean(sp.onlineOnly),
      isHiddenNode: sp.kind === 'hidden',
      isRepeatableNode: sp.kind === 'repeatable',
      prerequisiteNodeId,
      requiredPermission: sp.reqPerm ?? defaultPerm,
      firstClearDaoOrigin: sp.daoOrigin ?? 10,
      firstClearPrimalSource: sp.primal ?? 0,
      firstClearVoidEssence: sp.voidEss ?? 1,
      firstClearDaoExp: sp.daoExp ?? '480000',
      dfS05SubKey: sp.dfS05SubKey,
      specialRole: sp.specialRole,
      summary: sp.summary,
    });
  });
}

const XIII13_NODES = buildMapNodes('XIII-13', 1, [
  { name: '万道潮汐浅滩', kind: 'regular', daoOrigin: 10, primal: 1, voidEss: 1, summary: '初入万道起源之海，感知九大道原初波纹。' },
  { name: '九脉源流石阶', kind: 'dao', daoOrigin: 10, voidEss: 1, summary: '记录九条大道初始脉络与主副位共振规律。' },
  { name: '原初道纹礁群', kind: 'regular', daoOrigin: 10, voidEss: 1, summary: '采撷海面浮现的原初道纹，沉淀道源。' },
  { name: '生死二气回廊', kind: 'dao', daoOrigin: 12, primal: 1, voidEss: 1, summary: '体悟生道无税恢复与死道斩杀抑疗机制。' },
  { name: '空时交错海眼', kind: 'mechanism', daoOrigin: 12, voidEss: 1, summary: '校准空间与时间道纹的攻速下限溢出转化。' },
  { name: '大道构筑仪坛', kind: 'dao', onlineOnly: true, daoOrigin: 16, primal: 2, voidEss: 2, specialRole: 'DAO_CONSTRUCT_ALTAR_Q6', summary: '在线完成大道构筑仪式，正式取得 Q6 权限并开启九大道主副构筑与 CT-B04。' },
  { name: '因果法则浅渊', kind: 'dao', reqPerm: 'Q6', daoOrigin: 12, voidEss: 1, summary: '将第三篇因果树脉络接入大道殿构筑框架。' },
  { name: '毁灭秩序试锋台', kind: 'regular', reqPerm: 'Q6', daoOrigin: 12, voidEss: 1, summary: '检验毁灭道与秩序道在持续战中的节奏差异。' },
  { name: '沉海古道碑', kind: 'hidden', reqPerm: 'Q6', daoOrigin: 16, primal: 1, voidEss: 2, summary: '隐藏节点：发现沉没于万道海床的太古道碑残文。' },
  { name: '万道潮汐观测点', kind: 'repeatable', reqPerm: 'Q6', daoOrigin: 10, voidEss: 1, summary: '可重复节点：按周期采集万道潮汐与虚无微尘。' },
  { name: '起源漩涡内环', kind: 'regular', reqPerm: 'Q6', daoOrigin: 12, voidEss: 1, summary: '穿越高密度道源漩涡，逼近潮主领地。' },
  { name: '九道共鸣阵眼', kind: 'mechanism', reqPerm: 'Q6', daoOrigin: 14, primal: 1, voidEss: 2, summary: '激活主道 100% + 副道 35%×2 协同共鸣校验。' },
  { name: '万道海心印记', kind: 'dao', reqPerm: 'Q6', daoOrigin: 14, primal: 1, voidEss: 2, dfS05SubKey: 'df_s05_xiii13', summary: '铭刻 XIII-13 道果印记（DF_S05 四图前置之一）。' },
  { name: '潮主镇海高台', kind: 'regular', reqPerm: 'Q6', daoOrigin: 16, primal: 1, voidEss: 2, summary: '抵达万道起源之海深处，可挑战区域首领 RB10。' },
]);

const XIII14_NODES = buildMapNodes('XIII-14', 15, [
  { name: '三千天阶初门', kind: 'regular', daoOrigin: 12, voidEss: 1, summary: '踏入三千大道天，观摩万象大道交织成穹。' },
  { name: '双道交汇回廊', kind: 'dao', daoOrigin: 12, voidEss: 1, summary: '验证两条基础大道达标后触发双道融合的法则条件。' },
  { name: '融道星图石林', kind: 'dao', daoOrigin: 12, primal: 1, voidEss: 1, summary: '梳理 36 种基础融合谱系与单激活非战切换规则。' },
  { name: '独断万古演武坪', kind: 'mechanism', daoOrigin: 12, voidEss: 1, summary: '演练 BP-01「独断万古」高爆发节奏与破甲窗口。' },
  { name: '万古长生温养池', kind: 'dao', daoOrigin: 12, voidEss: 1, summary: '演练 BP-02「万古长生」生道续航与减伤稳态。' },
  { name: '诸世归墟裂隙', kind: 'regular', daoOrigin: 12, voidEss: 1, summary: '演练 BP-03「诸世归墟」低血斩杀与治疗压制上限。' },
  { name: '古今无界镜廊', kind: 'mechanism', daoOrigin: 14, primal: 1, voidEss: 2, summary: '演练 BP-04「古今无界」时空高频攻速与溢出转化。' },
  { name: '三千大道融合台', kind: 'dao', onlineOnly: true, daoOrigin: 18, primal: 2, voidEss: 2, specialRole: 'FUSION_HALL_UNLOCK', summary: '在线激活三千大道融合台，正式开放基础/进阶融合研究与六大构筑预设。' },
  { name: '真我与万道试阵', kind: 'dao', daoOrigin: 14, voidEss: 1, summary: '预演 BP-05「真我永恒」与 BP-06「万道归一」权能前置校验。' },
  { name: '三道衍化秘阁', kind: 'hidden', daoOrigin: 18, primal: 1, voidEss: 2, summary: '隐藏节点：在秘阁中发现 12 种进阶融合的古老推演残卷。' },
  { name: '天穹道火采集点', kind: 'repeatable', daoOrigin: 10, voidEss: 1, summary: '可重复节点：周期淬炼道火与虚无精粹。' },
  { name: '万象天柱南廊', kind: 'regular', daoOrigin: 12, voidEss: 1, summary: '清理守护三千天柱的万象构造体。' },
  { name: '万象天柱北廊', kind: 'regular', daoOrigin: 12, voidEss: 1, summary: '截断天柱共鸣增幅，削弱区域首领屏障。' },
  { name: '三千道韵共鸣台', kind: 'mechanism', daoOrigin: 14, primal: 1, voidEss: 2, summary: '同步三千大道天法则频率，稳固 T04 面板。' },
  { name: '三千天心印记', kind: 'dao', daoOrigin: 14, primal: 1, voidEss: 2, dfS05SubKey: 'df_s05_xiii14', summary: '铭刻 XIII-14 道果印记（DF_S05 四图前置之二）。' },
  { name: '道尊影殿正门', kind: 'regular', daoOrigin: 16, primal: 1, voidEss: 2, summary: '直面三千大道天核心，可挑战区域首领 RB11。' },
]);

const XIII15_NODES = buildMapNodes('XIII-15', 31, [
  { name: '无道荒原边缘', kind: 'regular', daoOrigin: 12, voidEss: 2, summary: '步入无道之境，大道共鸣开始受到有界环境压制。' },
  { name: '断纹灰域', kind: 'mechanism', daoOrigin: 12, voidEss: 2, summary: '观测大道压制层数（上限 3 层）对输出的受控削减。' },
  { name: '寂道裂谷', kind: 'regular', daoOrigin: 12, voidEss: 2, summary: '在压制环境下检验基础身板与构筑容错。' },
  { name: '残刃斩道碑', kind: 'dao', daoOrigin: 14, primal: 1, voidEss: 2, summary: '感应斩道(AUTH-01)在无道环境中的破锁回响。' },
  { name: '无道稳态锚台', kind: 'mechanism', daoOrigin: 14, voidEss: 2, summary: '建立可恢复压制的稳态净化节点，确保无永久负面锁死。' },
  { name: '虚无微尘沉积带', kind: 'regular', daoOrigin: 14, voidEss: 2, summary: '大量采集 T05 突破前置所需的虚无精粹。' },
  { name: '归寂断桥', kind: 'regular', daoOrigin: 14, voidEss: 2, summary: '穿越无道断桥，抵御寂灭波动侵蚀。' },
  { name: '无道压制试炼坛', kind: 'dao', onlineOnly: true, daoOrigin: 18, primal: 2, voidEss: 3, specialRole: 'DAO_SUPPRESSION_TRIAL_AUTH01_A2', summary: '在线完成无道压制恢复试炼，正式取得斩道(AUTH-01) A2 研究资格。' },
  { name: '隐寂裂隙深井', kind: 'hidden', daoOrigin: 18, primal: 1, voidEss: 3, summary: '隐藏节点：发掘被无道尘埃掩埋的斩道旧器残片。' },
  { name: '虚无精粹巡采点', kind: 'repeatable', daoOrigin: 12, voidEss: 2, summary: '可重复节点：周期采集虚无精粹与道源。' },
  { name: '无律回廊', kind: 'regular', daoOrigin: 14, voidEss: 2, summary: '突破无律回廊封锁，接近寂主祭坛。' },
  { name: '道心澄明台', kind: 'mechanism', daoOrigin: 14, primal: 1, voidEss: 2, summary: '清除无道杂念，恢复满额大道共鸣倍率。' },
  { name: '残律碎石阵', kind: 'regular', daoOrigin: 14, voidEss: 2, summary: '击溃镇守无道之境的残律守卫。' },
  { name: '虚无源核外廓', kind: 'dao', daoOrigin: 16, primal: 1, voidEss: 2, summary: '勘测虚无源核波动，为第五篇诸世之外留下坐标。' },
  { name: '无道境心印记', kind: 'dao', daoOrigin: 16, primal: 1, voidEss: 2, dfS05SubKey: 'df_s05_xiii15', summary: '铭刻 XIII-15 道果印记（DF_S05 四图前置之三）。' },
  { name: '寂主无道王座', kind: 'regular', daoOrigin: 16, primal: 1, voidEss: 3, summary: '抵达无道之境终点，可挑战区域首领 RB12。' },
]);

const XIII16_NODES = buildMapNodes('XIII-16', 47, [
  { name: '终焉道途入口', kind: 'regular', daoOrigin: 14, voidEss: 2, summary: '步入大道终焉，万道法则在此汇向最终考校。' },
  { name: '万道衰变残廊', kind: 'dao', daoOrigin: 14, voidEss: 2, summary: '见证诸般旧道走向终焉与新生交替。' },
  { name: '律令石碑群', kind: 'regular', daoOrigin: 14, primal: 1, voidEss: 2, summary: '研读终焉执律者留下的四重法则铭文。' },
  { name: '融合法则验真台', kind: 'mechanism', daoOrigin: 14, voidEss: 2, summary: '检验当前激活融合技在长线 Boss 战中的稳定性。' },
  { name: '斩道锋芒试剑石', kind: 'dao', daoOrigin: 16, primal: 1, voidEss: 2, summary: '凝练斩道剑意，为取得斩道 A4 资格做最后准备。' },
  { name: '终焉外环巡界', kind: 'regular', daoOrigin: 14, voidEss: 2, summary: '肃清终焉外环游荡的律令守卫。' },
  { name: '大道证明祭坛', kind: 'dao', daoOrigin: 16, primal: 1, voidEss: 2, summary: '汇聚万道海、三千天与无道境感悟，准备凝结 P01 证明。' },
  { name: '大道终焉试炼坛', kind: 'dao', onlineOnly: true, daoOrigin: 22, primal: 2, voidEss: 3, specialRole: 'DAO_END_TRIAL_Q7_P01_AUTH01_A4', summary: '在线完成 XIII-16 大道试炼，正式取得 Q7 权限与斩道(AUTH-01) A4 研究资格。' },
  { name: '终焉暗星秘窟', kind: 'hidden', reqPerm: 'Q7', daoOrigin: 20, primal: 1, voidEss: 3, summary: '隐藏节点：发现终焉暗星之下隐藏的虚无精粹矿脉。' },
  { name: '终焉律令校准点', kind: 'repeatable', reqPerm: 'Q7', daoOrigin: 12, voidEss: 2, summary: '可重复节点：周期校准终焉律令，稳定获取道源与虚无精粹。' },
  { name: '进阶融合观星台', kind: 'dao', reqPerm: 'Q7', daoOrigin: 16, primal: 1, voidEss: 2, summary: '在 Q7 权限下开放进阶融合研究校验与实战演练。' },
  { name: '执律前殿阶梯', kind: 'regular', reqPerm: 'Q7', daoOrigin: 16, voidEss: 2, summary: '登临执律前殿，正面承受四重终焉威压。' },
  { name: '无道封锁预演阵', kind: 'mechanism', reqPerm: 'Q7', daoOrigin: 16, voidEss: 2, summary: '预演 CB04 P3 无道封锁机制的合法应对节奏。' },
  { name: '终焉镜壁秘藏', kind: 'hidden', reqPerm: 'Q7', daoOrigin: 20, primal: 2, voidEss: 3, summary: '隐藏节点：映照九大道全谱系，馈赠高纯度原初本源。' },
  { name: '终焉余烬巡礼', kind: 'repeatable', reqPerm: 'Q7', daoOrigin: 12, voidEss: 2, summary: '可重复节点：巡礼大道终焉余烬，积累 T05 突破前夜物资。' },
  { name: '大道终焉印记', kind: 'dao', reqPerm: 'Q7', daoOrigin: 18, primal: 1, voidEss: 3, dfS05SubKey: 'df_s05_xiii16', summary: '铭刻 XIII-16 道果印记（DF_S05 四图前置之四）。' },
  { name: '执律王座前庭', kind: 'regular', reqPerm: 'Q7', daoOrigin: 18, primal: 2, voidEss: 3, specialRole: 'CB04_GATE', summary: '开启第四篇章节首领 CB04「大道尽头执律者」四阶段挑战入口。' },
  { name: '诸世边界眺望台', kind: 'dao', reqPerm: 'Q7', daoOrigin: 20, primal: 2, voidEss: 3, summary: '收束第四篇全部探索，眺望尚未开放的第五篇「诸世之外」与 T05 突破前夜。' },
]);

export const CH4_EXPLORATION_NODES: readonly V13Ch4ExploreNodeDef[] = Object.freeze([
  ...XIII13_NODES,
  ...XIII14_NODES,
  ...XIII15_NODES,
  ...XIII16_NODES,
]);

export const CH4_NODE_MAP: Readonly<Record<string, V13Ch4ExploreNodeDef>> = Object.freeze(
  Object.fromEntries(CH4_EXPLORATION_NODES.map((n) => [n.nodeId, n]))
);

export const CH4_DF_S05_SUB_KEYS = Object.freeze([
  'df_s05_xiii13',
  'df_s05_xiii14',
  'df_s05_xiii15',
  'df_s05_xiii16',
] as const);
