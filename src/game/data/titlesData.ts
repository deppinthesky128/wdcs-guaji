import type { Volume12C03ActivationStage } from '../types';

export interface TitleStatBonus {
  /** Attack % bonus (e.g. 0.08 = +8%) */
  atkPct?: number;
  /** Defense % bonus */
  defPct?: number;
  /** Max HP % bonus */
  maxHpPct?: number;
  /** Max Qi % bonus */
  maxQiPct?: number;
  /** Crit rate flat bonus (e.g. 0.02 = +2%) */
  critRate?: number;
  /** Crit damage flat bonus (e.g. 0.12 = +12%) */
  critDmg?: number;
  /** Dodge rate flat bonus */
  dodgeRate?: number;
  /** Cultivation speed % bonus */
  cultivationRatePct?: number;
}

export interface TitleDefinition {
  /** Optional canonical title id for entitlement-keyed titles (existing catalog titles stay keyed by display name). */
  id?: string;
  name: string;
  tier: 'common' | 'rare' | 'epic' | 'legendary' | 'mythic';
  source: string;
  description: string;
  /** Full stats active while equipped; passive collection bonus is automatically 1/4 (25%) of these values */
  equippedBonuses: TitleStatBonus;
  /** Stage boundary when a formally registered title is still dormant in the current build. */
  pendingActivationStage?: Volume12C03ActivationStage;
}

export const TITLE_PASSIVE_RATIO = 0.25; // 额外属性 = 佩戴属性的 1/4
/** Canonical id/name for the zero-attribute three-channel total-collection memorial title. */
export const V12_THREE_CHANNELS_TITLE_ID = 'title_v12_three_channels_origin';
export const V12_THREE_CHANNELS_TITLE_NAME = '三道溯源者';
export const V12_C03_ETERNAL_WITNESS_TITLE_ID = 'title_v12_c03_eternal_witness';
export const V12_C03_ETERNAL_WITNESS_TITLE_NAME = '万古见证者';
export const V12_C03_SEVERING_SEEKER_TITLE_ID = 'title_v12_c03_severing_seeker';
export const V12_C03_SEVERING_SEEKER_TITLE_NAME = '断界问道者';
export const V12_C04_EMPEROR_TRACER_TITLE_ID = 'title_v12_c04_emperor_tracer';
export const V12_C04_EMPEROR_TRACER_TITLE_NAME = '万帝寻踪者';
export const V12_C04_PLATEAU_KNOWER_TITLE_ID = 'title_v12_c04_plateau_knower';
export const V12_C04_PLATEAU_KNOWER_TITLE_NAME = '高原知命者';

export const TITLE_CATALOG: Record<string, TitleDefinition> = {
  '北海踏浪·鲲鹏传人': {
    name: '北海踏浪·鲲鹏传人',
    tier: 'epic',
    source: '第二卷 · 北海鲲鹏巢',
    description: '承接太古十凶鲲鹏真意，扶摇搏浪，迅若惊雷。',
    equippedBonuses: { atkPct: 0.08, dodgeRate: 0.03, critRate: 0.02 },
  },
  '虚神界·奇童论道友': {
    name: '虚神界·奇童论道友',
    tier: 'rare',
    source: '第三卷 · 虚神界天骄',
    description: '曾于青石古殿与石村奇童平境论道，锋芒初露。',
    equippedBonuses: { atkPct: 0.06, critDmg: 0.12 },
  },
  '破妄·重瞳切磋者': {
    name: '破妄·重瞳切磋者',
    tier: 'epic',
    source: '第三卷 · 虚神界天骄',
    description: '于重瞳异象之下破妄守心，气血与悟性大涨。',
    equippedBonuses: { atkPct: 0.08, defPct: 0.06, critRate: 0.02 },
  },
  '虚神猎鹏者': {
    name: '虚神猎鹏者',
    tier: 'rare',
    source: '第三卷 · 虚神界天骄',
    description: '于虚神战台制衡金翅凶鹏，身法与破阵兼具。',
    equippedBonuses: { atkPct: 0.06, dodgeRate: 0.02 },
  },
  '虚空裂隙·古影破壁者': {
    name: '虚空裂隙·古影破壁者',
    tier: 'epic',
    source: '第三卷 · 虚神界隐藏裂隙',
    description: '勘破虚空裂隙古影试炼，洞见远古战斗法则。',
    equippedBonuses: { atkPct: 0.10, critDmg: 0.16, maxHpPct: 0.06 },
  },
  '虚神界破极新星': {
    name: '虚神界破极新星',
    tier: 'rare',
    source: '第三卷 · 虚神兑换殿',
    description: '青石碑刻名破极，受下界八域年轻一辈瞩目。',
    equippedBonuses: { maxHpPct: 0.06, cultivationRatePct: 0.08 },
  },
  '八域天骄榜首': {
    name: '八域天骄榜首',
    tier: 'epic',
    source: '第三卷 · 虚神兑换殿',
    description: '登临下界八域年轻天骄榜首，威名远播。',
    equippedBonuses: { atkPct: 0.10, defPct: 0.08, maxHpPct: 0.08 },
  },
  '虚神界·同境破阵者': {
    name: '虚神界·同境破阵者',
    tier: 'rare',
    source: '第三卷 · 虚神界试炼',
    description: '在绝对公平投影战中以技破力，连胜阵中强敌。',
    equippedBonuses: { atkPct: 0.06, defPct: 0.06 },
  },
  '虚神极速·双翼掠影': {
    name: '虚神极速·双翼掠影',
    tier: 'rare',
    source: '第三卷 · 虚神界身法试炼',
    description: '于鲲鹏身法试炼中掠影穿风，闪避如电。',
    equippedBonuses: { dodgeRate: 0.04, critRate: 0.02 },
  },
  '虚神深殿·全维破壁者': {
    name: '虚神深殿·全维破壁者',
    tier: 'epic',
    source: '第三卷 · 虚神界深殿',
    description: '综合殿试全维度通关，攻防体悟皆成大器。',
    equippedBonuses: { atkPct: 0.08, defPct: 0.08, maxHpPct: 0.08, critDmg: 0.12 },
  },
  '虚神破极·万古留名': {
    name: '虚神破极·万古留名',
    tier: 'legendary',
    source: '第三卷 · 虚神界终极试炼',
    description: '打破石碑万古旧录，虚神界中永留极境之名。',
    equippedBonuses: { atkPct: 0.12, defPct: 0.10, maxHpPct: 0.12, critRate: 0.03 },
  },
  '天神书院学子': {
    name: '天神书院学子',
    tier: 'rare',
    source: '第四卷 · 三千道州',
    description: '入列上界天神书院，习得古道真传。',
    equippedBonuses: { cultivationRatePct: 0.12, maxQiPct: 0.08 },
  },
  '天神书院十强天骄': {
    name: '天神书院十强天骄',
    tier: 'epic',
    source: '第四卷 · 三千道州',
    description: '名列天神书院十强之席，横压上界同代英杰。',
    equippedBonuses: { atkPct: 0.12, defPct: 0.08, critRate: 0.03 },
  },
  '十凶力道同袍': {
    name: '十凶力道同袍',
    tier: 'epic',
    source: '第四卷 · 仙古遗地',
    description: '与十凶后裔并肩问道，体魄与杀伐之力俱臻化境。',
    equippedBonuses: { atkPct: 0.10, maxHpPct: 0.12, critDmg: 0.16 },
  },
  '火州论剑新锐': {
    name: '火州论剑新锐',
    tier: 'rare',
    source: '第四卷 · 三千道州奇遇',
    description: '火州炽焰道场论剑扬名。',
    equippedBonuses: { atkPct: 0.08, critRate: 0.02 },
  },
  '残剑流光行者': {
    name: '残剑流光行者',
    tier: 'rare',
    source: '第四卷 · 三千道州奇遇',
    description: '悟得古战残剑流光意韵，剑锋迅疾。',
    equippedBonuses: { atkPct: 0.08, dodgeRate: 0.02 },
  },
  '万州寻珍宗师': {
    name: '万州寻珍宗师',
    tier: 'rare',
    source: '第四卷 · 三千道州奇遇',
    description: '游历上界万州秘藏，慧眼识珍。',
    equippedBonuses: { cultivationRatePct: 0.12, maxHpPct: 0.06 },
  },
  '三千州破阵奇才': {
    name: '三千州破阵奇才',
    tier: 'rare',
    source: '第四卷 · 三千道州奇遇',
    description: '屡破上界太古杀阵，阵道灵觉通玄。',
    equippedBonuses: { defPct: 0.08, maxQiPct: 0.10 },
  },
  '万兽潮中不动尊': {
    name: '万兽潮中不动尊',
    tier: 'epic',
    source: '第四卷 · 仙古兽潮',
    description: '独守万兽狂潮而身形不动，铜墙铁壁。',
    equippedBonuses: { defPct: 0.12, maxHpPct: 0.12 },
  },
  '仙古门前讨伐使': {
    name: '仙古门前讨伐使',
    tier: 'epic',
    source: '第四卷 · 仙古遗地',
    description: '于仙古入口血战群雄，威震道州。',
    equippedBonuses: { atkPct: 0.10, critDmg: 0.16 },
  },
  '三千道州十杰': {
    name: '三千道州十杰',
    tier: 'legendary',
    source: '第四卷 · 三千道州',
    description: '三千道州大比十杰之一，气运加身。',
    equippedBonuses: { atkPct: 0.14, defPct: 0.10, maxHpPct: 0.10, cultivationRatePct: 0.12 },
  },
  '帝关阵纹师': {
    name: '帝关阵纹师',
    tier: 'epic',
    source: '第五卷 · 九天帝关',
    description: '修缮边荒帝关防御古阵，守御一方。',
    equippedBonuses: { defPct: 0.12, maxHpPct: 0.10, maxQiPct: 0.10 },
  },
  '七王古史考据者': {
    name: '七王古史考据者',
    tier: 'epic',
    source: '第五卷 · 九天帝关',
    description: '还原仙古边荒七王血史，传承不屈战意。',
    equippedBonuses: { atkPct: 0.10, defPct: 0.10, cultivationRatePct: 0.12 },
  },
  '边荒巡夜使': {
    name: '边荒巡夜使',
    tier: 'epic',
    source: '第五卷 · 帝关军需兑换',
    description: '长夜巡行边荒大漠，洞察异域先机。',
    equippedBonuses: { atkPct: 0.10, dodgeRate: 0.03, critRate: 0.02 },
  },
  '跨渊考史者': {
    name: '跨渊考史者',
    tier: 'epic',
    source: '第六卷 · 异域王族',
    description: '跨越天渊裂隙，暗中勘察异域太古秘史。',
    equippedBonuses: { atkPct: 0.12, dodgeRate: 0.03, cultivationRatePct: 0.12 },
  },
  '跨渊探秘者': {
    name: '跨渊探秘者',
    tier: 'epic',
    source: '第六卷 · 异域秘藏兑换',
    description: '孤身潜行异域古道，全身而退。',
    equippedBonuses: { defPct: 0.10, maxHpPct: 0.10, dodgeRate: 0.03 },
  },
  '边荒烽火见证者': {
    name: '边荒烽火见证者',
    tier: 'legendary',
    source: '第七卷 · 边荒战局',
    description: '亲历帝关血战与王影压境，百战余生道心如铁。',
    equippedBonuses: { atkPct: 0.16, defPct: 0.14, maxHpPct: 0.16, critDmg: 0.20 },
  },
  '长生古路探道者': {
    name: '长生古路探道者',
    tier: 'legendary',
    source: '第八卷 · 仙域葬土',
    description: '踏足仙域接引古地与长生古路，参悟仙道法则。',
    equippedBonuses: { atkPct: 0.16, defPct: 0.12, maxHpPct: 0.16, cultivationRatePct: 0.20 },
  },
  '接引古殿修复者': {
    name: '接引古殿修复者',
    tier: 'legendary',
    source: '第九卷 · 界海沉浮',
    description: '修复界海残破接引古殿，为后世渡海者立下明灯。',
    equippedBonuses: { defPct: 0.16, maxHpPct: 0.18, maxQiPct: 0.16 },
  },
  '堤坝远眺见证者': {
    name: '堤坝远眺见证者',
    tier: 'legendary',
    source: '第九卷 · 界海堤坝',
    description: '立于界海堤坝之巅远眺苍茫浪涛，心境蜕变。',
    equippedBonuses: { atkPct: 0.18, critRate: 0.04, critDmg: 0.24 },
  },
  '界海远航探索者': {
    name: '界海远航探索者',
    tier: 'legendary',
    source: '第九卷 · 界海补给兑换',
    description: '驾舟横渡残界星海，寻遍古纪元遗泽。',
    equippedBonuses: { atkPct: 0.14, defPct: 0.14, dodgeRate: 0.04 },
  },
  '三道溯源者': {
    id: V12_THREE_CHANNELS_TITLE_ID,
    name: '三道溯源者',
    tier: 'legendary',
    source: '第十二卷 · 三通道总收藏（集齐9件纪元遗物并完成总收藏结算）',
    description: '遍历魂河、天帝葬坑与四极浮土，集齐九件纪元遗物，追溯三条古老通道的隐秘源流。零属性纪念称号。',
    equippedBonuses: {},
  },
  '万古见证者': {
    id: V12_C03_ETERNAL_WITNESS_TITLE_ID,
    name: '万古见证者',
    tier: 'legendary',
    source: '第十二卷 · 万古纪元遗珍收藏（集齐外围8件纪元遗物并结算成就【万古皆祭】）',
    description: '你见证了被大祭反复抹去的诸纪元，也记住了那些不曾熄灭的灯火。零属性纪念称号。',
    equippedBonuses: {},
  },
  '断界问道者': {
    id: V12_C03_SEVERING_SEEKER_TITLE_ID,
    name: '断界问道者',
    tier: 'legendary',
    source: '第十二卷 · 堕道法则遗珍收藏（集齐缓冲6件纪元遗物并结算成就【大道不屈】）',
    description: '在十凶堕化与祭道蜕变之间，你以自身道则寻到一条不借原初物质的路。零属性纪念称号。',
    equippedBonuses: {},
  },
  '万帝寻踪者': {
    name: '万帝寻踪者',
    tier: 'legendary',
    source: '第十二卷 · 核心五图遗物收藏（集齐 8 件 CONTENT-04 核心遗物且完成黑暗石殿群十殿亲随章节挑战）',
    description: '集齐 8 件 CONTENT-04 核心遗物且完成黑暗石殿群十殿亲随章节挑战（零属性纪念称号）。',
    equippedBonuses: {},
  },
  '高原知命者': {
    name: '高原知命者',
    tier: 'legendary',
    source: '第十二卷 · 核心五图遗物收藏（集齐全部 12 件 CONTENT-04 核心遗物）',
    description: '集齐全部 12 件 CONTENT-04 核心遗物（零属性纪念称号）。',
    equippedBonuses: {},
  },
  '堤坝跨越先行者': {
    name: '堤坝跨越先行者',
    tier: 'mythic',
    source: '第十卷 · 终极古地',
    description: '成功跨越界海堤坝七重高危天堑，于彼岸立下永久锚点。',
    equippedBonuses: { atkPct: 0.20, defPct: 0.18, maxHpPct: 0.20, critRate: 0.04 },
  },
  '深层古殿贯通者': {
    name: '深层古殿贯通者',
    tier: 'mythic',
    source: '第十卷 · 终极古地',
    description: '贯通黑暗深层古殿封锁，于厄土风暴中斩出通路。',
    equippedBonuses: { atkPct: 0.22, defPct: 0.18, critDmg: 0.28 },
  },
  '上苍通道远眺者': {
    name: '上苍通道远眺者',
    tier: 'mythic',
    source: '第十卷 · 终极古地终章',
    description: '观测终极古地通往上苍之上的时空坐标，窥见更高维界海。',
    equippedBonuses: { atkPct: 0.24, defPct: 0.20, maxHpPct: 0.24, cultivationRatePct: 0.24 },
  },
  '终极古地观史者': {
    name: '终极古地观史者',
    tier: 'mythic',
    source: '第十卷 · 古地兑换',
    description: '洞览终极古地万古碑铭，不染黑暗侵蚀。',
    equippedBonuses: { defPct: 0.20, maxHpPct: 0.24, dodgeRate: 0.04, critDmg: 0.24 },
  },
};

export function getTitleDefinition(titleName: string): TitleDefinition {
  const known = TITLE_CATALOG[titleName];
  if (known) return known;
  return {
    name: titleName,
    tier: 'rare',
    source: '江湖历练',
    description: '历练诸界所获之珍稀名号。',
    equippedBonuses: { atkPct: 0.08, defPct: 0.08, maxHpPct: 0.08 },
  };
}

export function computePassiveTitleBonus(equipped: TitleStatBonus): TitleStatBonus {
  const out: TitleStatBonus = {};
  if (equipped.atkPct) out.atkPct = equipped.atkPct * TITLE_PASSIVE_RATIO;
  if (equipped.defPct) out.defPct = equipped.defPct * TITLE_PASSIVE_RATIO;
  if (equipped.maxHpPct) out.maxHpPct = equipped.maxHpPct * TITLE_PASSIVE_RATIO;
  if (equipped.maxQiPct) out.maxQiPct = equipped.maxQiPct * TITLE_PASSIVE_RATIO;
  if (equipped.critRate) out.critRate = equipped.critRate * TITLE_PASSIVE_RATIO;
  if (equipped.critDmg) out.critDmg = equipped.critDmg * TITLE_PASSIVE_RATIO;
  if (equipped.dodgeRate) out.dodgeRate = equipped.dodgeRate * TITLE_PASSIVE_RATIO;
  if (equipped.cultivationRatePct) {
    out.cultivationRatePct = equipped.cultivationRatePct * TITLE_PASSIVE_RATIO;
  }
  return out;
}
