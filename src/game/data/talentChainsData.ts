import type { TalentDefinition } from '../types';

export interface TalentChainMeta {
  id: string;
  name: string;
  shortName: string;
  positioning: string;
  description: string;
  ultimateNote: string;
  counterNote: string;
  accentColor: string;
}

export const MOD_TALENT_CHAINS_META: TalentChainMeta[] = [
  {
    id: 'tahua_chain',
    name: '《他化自在大法》十三阶演化路径',
    shortName: '他化自在 (13阶)',
    positioning: '全能时空投影道 · 化万物、化岁月、化强者',
    description:
      '自赤焰山脉序章「上苍之手(R)」起步，经石村全探索与隐藏机缘觉醒「柳神宝术(SR)」，贯通大荒、百断山、北海鲲鹏巢与界海终极古地，终成唯一无上帝法「他化自在大法-独断万古版(UEX)」。',
    ultimateNote: '终极效果：他化万古，召 4 尊自身投影古今同伐，全维度 +1000% 增幅。',
    counterNote: '全能压制常规道则与多段强敌，独断万古之基。',
    accentColor: '#FFD700',
  },
  {
    id: 'yuanshi_chain',
    name: '线路一：原始真解・万法本源线',
    shortName: '原始真解 (11阶)',
    positioning: '根基总纲 · 万法辅助 · 兼容所有宝术与十凶传承',
    description:
      '不修单独杀伐，乃万法总纲，分神引、超脱、终极三篇。大幅提升所有宝术威力、降低反噬，道痕承载上限暴涨，终成「万道同归・真解无界(UEX)」。',
    ultimateNote:
      '终极效果：所有宝术、神通无冷却缩减，修炼与神通感悟获取翻倍，拆解敌方道则（激活终极篇额外常驻全激活神通 +12% 增幅）。缺点：没有爆发绝杀，偏向全能辅助。',
    counterNote: '克制：诡异道痕污染、法则篡改 ｜ 被克制：纯湮灭类始祖神通',
    accentColor: '#5CB8E6',
  },
  {
    id: 'bumie_chain',
    name: '线路二：不灭肉身道・以身为种线',
    shortName: '不灭肉身 (11阶)',
    positioning: '肉身独修 · 极致坦度与自愈 · 内天地不依赖外道',
    description:
      '肉身成道、内蕴唯一洞天，末法时代依旧能逆势修行，亦是他化战体肉身底子来源。由唯一洞天起步，历雷道洗礼、以身为种、第六秘境与内宇宙演化，终成「身化纪元・万劫不磨(UEX)」。',
    ultimateNote:
      '终极效果：肉身即是纪元，受击化作道基养分，即死触发肉身涅槃（不依赖时光锚定）。代价：每次涅槃后攻击力暂时衰减数回合。',
    counterNote: '克制：斩身、碎元神类诡异神通 ｜ 被克制：本源消融类道祖',
    accentColor: '#67B996',
  },
  {
    id: 'huangwu_sword_chain',
    name: '线路三：太古剑诀・荒芜剑主线',
    shortName: '荒芜剑主 (11阶)',
    positioning: '极致剑道杀伐 · 斩法则、斩分身、斩因果高爆发刺杀',
    description:
      '融合草字、平乱、仙劫太古三大剑诀，以大罗剑胎与抱剑杀凝炼极道锋芒，专克投影与道痕分身，终成「一剑荒古・斩尽因果(UEX)」。',
    ultimateNote:
      '终极效果：一剑斩断目标因果链，直接抹除敌方道痕收录资格。代价：出剑消耗自身因果，长期使用留下无法常规自愈的道伤。',
    counterNote: '克制：一切投影、分身、道痕寄生、因果类诡异 ｜ 被克制：无因果的虚无本源',
    accentColor: '#F27474',
  },
  {
    id: 'liudao_chain',
    name: '线路四：六道轮回天功・演化万宝线',
    shortName: '六道轮回 (11阶)',
    positioning: '十凶宝术组合流 · 多宝术同步爆发 · 至尊殿堂镇教传承',
    description:
      '核心在于兼容并组合鲲鹏、真龙、麒麟、真凰、蛄等十凶宝术，多宝术同放变化无穷，专为群战清场与连环合击而生，终成「轮回无始・万凶同伐(UEX)」。',
    ultimateNote:
      '终极效果：一次性召唤六尊十凶完整战体协同释放组合技，战体破灭不损道痕、冷却后再召。代价：六道同开神魂消耗极高，连续释放易致神魂崩解。',
    counterNote: '克制：集群诡异仙王、仙尊 ｜ 被克制：单一顶级道祖、始祖强破轮回根基',
    accentColor: '#C084FC',
  },
  {
    "id": "tiandi_chain",
    "name": "线路五：叶凡・荒古圣体与天帝拳道线",
    "shortName": "仙道天帝 (11阶)",
    "positioning": "圣体苦海筑基 · 帝拳镇压诸天 · 正面强攻与血量根基双绝",
    "description": "承荒古圣体之躯，由苦海命泉与道经轮海起步，熔炼万物母气鼎、融汇九秘奥义，以六道轮回拳与天帝拳横推大敌，历红尘九世蜕变，终成叶凡无上仙经「仙道·天帝经(UEX)」。",
    "ultimateNote": "终极效果：天帝拳意破万法，万物母气鼎镇守攻防，攻击、气血、暴伤与命中全面跃升，正面硬撼一切强敌不落风。",
    "counterNote": "克制：高防重甲、法则压制与正面硬拼类首领 ｜ 被克制：极致高频闪避与持续侵蚀消耗流",
    "accentColor": "#F59E0B"
  },
  {
    "id": "bumie_tiangong_chain",
    "name": "线路六：狠人大帝・吞天蜕变与红尘不灭线",
    "shortName": "不灭天功 (11阶)",
    "positioning": "凡体吞纳万道 · 破茧蜕变成长 · 暴击斩杀与逆天修炼双绝",
    "description": "不为成仙，只为在红尘中等你归来。自青铜指环与凡体道心起步，借吞天魔罐与化道残篇熔炼后天混沌体，经飞仙诀、万化圣诀、荒古四世与一念花开蜕去魔性，终成狠人大帝至高仙法「仙道·不灭天功(UEX)」。",
    "ultimateNote": "终极效果：吞纳万法反哺己身，暴击率、暴击伤害、攻击与修炼速率同步达到巅峰，适合极速滚雪球与高爆发斩杀。",
    "counterNote": "克制：高血量长线首领与多段技能法修 ｜ 被克制：高抗暴减伤与极致先手封禁流",
    "accentColor": "#EC4899"
  },
  {
    "id": "wushi_chain",
    "name": "线路七：无始大帝・先天圣体道胎与时空镇压线",
    "shortName": "仙道无始 (11阶)",
    "positioning": "先天圣体道胎 · 时空封禁与神识先手 · 防守反击与控场无短板",
    "description": "仙路尽头谁为峰，一见无始道成空。自先天道胎与西皇经起步，合璧圣体道胎、铸就无始钟胚，于紫山刻阵并执掌时间凝滞与空间禁锢，终以仙路背影镇压万古，觉醒「仙道·无始经(UEX)」。",
    "ultimateNote": "终极效果：无始钟波定格时空，防御、神识、闪避、命中与灵力上限全面拉满，攻守兼备且专克高闪避与时间诡异。",
    "counterNote": "克制：高闪避刺客、时空投影与禁区至尊 ｜ 被克制：纯粹无视防御的极致蛮力碾压",
    "accentColor": "#38BDF8"
  },
];

/**
 * 7 New 11-Step Mod Evolution Chains (77 uniquely named talents).
 * Strict Invariants:
 * - Zero talent above SR (SSR..UEX) uses realm_unlock; every step requires real gameplay progression
 *   (prereq talent comprehension + exploration/puzzle/clue/boss/skill gates) with valid references.
 * - Zero duplicate names across the entire catalog (414 + 77 = 491 talents total).
 * - All 77 entries carry modId: 'perfect_zhetian' so Vanilla mode remains 100% clean.
 */
export const EXTRA_CHAIN_TALENTS: Record<string, TalentDefinition> = {
  // =========================================================================
  // 线路一：原始真解・万法本源线 (11阶: R -> UEX)
  // =========================================================================
  tal_ys_01_banxue_guwen: {
    id: 'tal_ys_01_banxue_guwen',
    name: '搬血古纹',
    tier: 'R',
    chainGroup: 'yuanshi_chain',
    chainOrder: 1,
    minRealmIndex: 10,
    obtainMode: 'exploration_unlock',
    unlockSource: '完成【古迹探索】序章「赤焰山脉·古铜器残片异象」勘察后觉醒（原始真解线 第 1 阶）',
    unlockGate: {
      requiredExplorationNodes: ['node_v1_prologue_relic'],
    },
    description: '原始真解入门篇，以气血淬炼太古骨文，开启万法骨文刻录与推演根基。',
    effectSummary: '基础修炼速率 +20% · 技能经验倍率 +18% · 灵力上限 +15%',
    bonuses: { cultivationRatePct: 0.2, skillXpMultPct: 0.18, maxQiPct: 0.15 },
    modId: 'perfect_zhetian',
  },
  tal_ys_02_wanlingtu: {
    id: 'tal_ys_02_wanlingtu',
    name: '万灵图',
    tier: 'SR',
    chainGroup: 'yuanshi_chain',
    chainOrder: 2,
    prereqTalentId: 'tal_ys_01_banxue_guwen',
    prereqComprehension: 60,
    minRealmIndex: 13,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「石村」古石祭坛解谜与全探索，且「搬血古纹」感悟≥60%后解锁（原始真解线 第 2 阶）',
    unlockGate: {
      requiredMapAllExploration: ['stone_village'],
      requiredPuzzles: ['puz_sv_altar_pillars'],
    },
    description: '收录天地万灵原始印记的洁白骨书画卷，乃十凶宝术解锁总前置，大幅提升宝术感悟速度。',
    effectSummary: '技能经验倍率 +38% · 基础修炼速率 +35% · 神识强度 +30% · DEF +22%',
    bonuses: { skillXpMultPct: 0.38, cultivationRatePct: 0.35, spiritSensePct: 0.3, defPct: 0.22 },
    modId: 'perfect_zhetian',
  },
  tal_ys_03_shenyin_pian: {
    id: 'tal_ys_03_shenyin_pian',
    name: '神引篇',
    tier: 'SSR',
    chainGroup: 'yuanshi_chain',
    chainOrder: 3,
    prereqTalentId: 'tal_ys_02_wanlingtu',
    prereqComprehension: 65,
    minRealmIndex: 16,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「大荒深处」古碑解谜与全探索，且「万灵图」感悟≥65%后解锁（原始真解线 第 3 阶）',
    unlockGate: {
      requiredMapAllExploration: ['great_wilderness'],
      requiredPuzzles: ['puz_gw_ancient_stele'],
    },
    description: '原始真解上篇，引动天地最本源的大道符文，令周身骨文自主演化互补，化解功法反噬。',
    effectSummary: '基础修炼速率 +72% · 技能经验倍率 +68% · 灵力上限 +65% · 神识强度 +60%',
    bonuses: {
      cultivationRatePct: 0.72,
      skillXpMultPct: 0.68,
      maxQiPct: 0.65,
      spiritSensePct: 0.6,
    },
    modId: 'perfect_zhetian',
  },
  tal_ys_04_chaotuo_pian: {
    id: 'tal_ys_04_chaotuo_pian',
    name: '超脱篇',
    tier: 'UR',
    chainGroup: 'yuanshi_chain',
    chainOrder: 4,
    prereqTalentId: 'tal_ys_03_shenyin_pian',
    prereqComprehension: 70,
    minRealmIndex: 18,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「百断山秘境」五行封印解谜与全探索，且「神引篇」感悟≥70%后解锁（原始真解线 第 4 阶）',
    unlockGate: {
      requiredMapAllExploration: ['baiduan_mountain'],
      requiredPuzzles: ['puz_bd_five_elements_seal'],
    },
    description: '原始真解中篇，挣脱既有天地法则束缚，不受纪元道则压制，乃对抗诡异侵蚀之根基核心。',
    effectSummary: 'DEF +115% · HP +110% · 神识强度 +125% · 灵力上限 +120% · 修炼速率 +110%',
    bonuses: {
      defPct: 1.15,
      maxHpPct: 1.1,
      spiritSensePct: 1.25,
      maxQiPct: 1.2,
      cultivationRatePct: 1.1,
    },
    modId: 'perfect_zhetian',
  },
  tal_ys_05_sky_horn_ant_art: {
    id: 'tal_ys_05_sky_horn_ant_art',
    name: '天角蚁宝术',
    tier: 'EX',
    chainGroup: 'yuanshi_chain',
    chainOrder: 5,
    prereqTalentId: 'tal_ys_04_chaotuo_pian',
    prereqComprehension: 75,
    minRealmIndex: 20,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「北海鲲鹏巢外围」与「鲲鹏外殿」探索并破解古碑阵法，且「超脱篇」感悟≥75%后解锁（原始真解线 第 5 阶）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_outer_nest'],
      requiredPuzzles: ['puz_v2_kpo_broken_stele'],
    },
    description: '十凶・力量本源宝术，以原始真解统御纯力符文，一力破万法，补足本源线肉身爆发短板。',
    effectSummary: 'ATK +195% · HP +185% · DEF +165% · 命中率 +110%',
    bonuses: { atkPct: 1.95, maxHpPct: 1.85, defPct: 1.65, hitRatePct: 1.1 },
    modId: 'perfect_zhetian',
  },
  tal_ys_06_true_phoenix_art: {
    id: 'tal_ys_06_true_phoenix_art',
    name: '真凰宝术',
    tier: 'EX+',
    chainGroup: 'yuanshi_chain',
    chainOrder: 6,
    prereqTalentId: 'tal_ys_05_sky_horn_ant_art',
    prereqComprehension: 75,
    minRealmIndex: 22,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「鲲鹏核心区域」真凰残痕隐秘探索与全探索，且「天角蚁宝术」感悟≥75%后解锁（原始真解线 第 6 阶）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_core_zone'],
      requiredExplorationNodes: ['node_v2_kpc_hidden_phoenix_trace'],
    },
    description: '十凶・不死涅槃无上仙术，真凰仙火护持神魂与肉身，重伤濒死可浴火重生、神魂续存。',
    effectSummary: 'HP +310% · DEF +260% · 灵力上限 +280% · 基础修炼速率 +220%',
    bonuses: { maxHpPct: 3.1, defPct: 2.6, maxQiPct: 2.8, cultivationRatePct: 2.2 },
    modId: 'perfect_zhetian',
  },
  tal_ys_07_gu_spacetime_art: {
    id: 'tal_ys_07_gu_spacetime_art',
    name: '蛄之宝术',
    tier: 'EX+',
    chainGroup: 'yuanshi_chain',
    chainOrder: 7,
    prereqTalentId: 'tal_ys_06_true_phoenix_art',
    prereqComprehension: 80,
    minRealmIndex: 23,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成下界八域「玄域」全探索并勘破「玄域上界通道」线索，且「真凰宝术」感悟≥80%后解锁（原始真解线 第 7 阶）',
    unlockGate: {
      requiredMapAllExploration: ['region_xuan'],
      requiredClues: ['clue_r3_xuan_upper_gate'],
    },
    description: '十凶・时空微操绝艺，短距放逐强敌、凝滞刹那光阴，与他化自在构成互补时空大道。',
    effectSummary: '闪避率 +95% · 命中率 +220% · 神识强度 +290% · 技能经验倍率 +260%',
    bonuses: { dodgeRatePct: 0.95, hitRatePct: 2.2, spiritSensePct: 2.9, skillXpMultPct: 2.6 },
    modId: 'perfect_zhetian',
  },
  tal_ys_08_bajiu_tiangong: {
    id: 'tal_ys_08_bajiu_tiangong',
    name: '八九天功',
    tier: 'EX++',
    chainGroup: 'yuanshi_chain',
    chainOrder: 8,
    prereqTalentId: 'tal_ys_07_gu_spacetime_art',
    prereqComprehension: 85,
    minRealmIndex: 25,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '踏足上界「药州」与「兽州」并完成全探索，且「蛄之宝术」感悟≥85%后解锁（原始真解线 第 8 阶）',
    unlockGate: {
      requiredMapAllExploration: ['prov_herb_state', 'prov_beast_state'],
    },
    description: '混世魔猿一脉无上传承，演化七十二变与三头六臂，多道宝术分身同步施法、层层叠加。',
    effectSummary: 'ATK +340% · DEF +360% · HP +380% · 技能经验倍率 +420% · 灵力上限 +400%',
    bonuses: {
      atkPct: 3.4,
      defPct: 3.6,
      maxHpPct: 3.8,
      skillXpMultPct: 4.2,
      maxQiPct: 4.0,
    },
    modId: 'perfect_zhetian',
  },
  tal_ys_09_jinqu_benyuan: {
    id: 'tal_ys_09_jinqu_benyuan',
    name: '禁区本源经',
    tier: 'EX++',
    chainGroup: 'yuanshi_chain',
    chainOrder: 9,
    prereqTalentId: 'tal_ys_08_bajiu_tiangong',
    prereqComprehension: 85,
    minRealmIndex: 26,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「仙古遗地·第三层：传承区域」全探索并勘破「仙古纪元断代碑文」，且「八九天功」感悟≥85%后解锁（原始真解线 第 9 阶）',
    unlockGate: {
      requiredMapAllExploration: ['xiangu_layer3_inheritance'],
      requiredClues: ['clue_xiangu_war_stele'],
    },
    description: '禁区之主所留本源古经，洞穿万道虚妄，免疫幻术与诡异道则污染，稳固道心不染尘埃。',
    effectSummary: '神识强度 +480% · DEF +440% · 灵力上限 +460% · 基础修炼速率 +450%',
    bonuses: {
      spiritSensePct: 4.8,
      defPct: 4.4,
      maxQiPct: 4.6,
      cultivationRatePct: 4.5,
    },
    modId: 'perfect_zhetian',
  },
  tal_ys_10_zhongjipian: {
    id: 'tal_ys_10_zhongjipian',
    name: '原始真解・终极篇',
    tier: 'EX+++',
    chainGroup: 'yuanshi_chain',
    chainOrder: 10,
    prereqTalentId: 'tal_ys_09_jinqu_benyuan',
    prereqComprehension: 92,
    minRealmIndex: 27,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「仙古遗地·第四层：核心遗迹」全探索、击败「苍帝」与「鸿帝」，且「禁区本源经」感悟≥92%后解锁（原始真解线 第 10 阶）',
    unlockGate: {
      requiredMapAllExploration: ['xiangu_layer4_core'],
      requiredDefeatedBosses: ['special_boss_cangdi', 'special_boss_hongdi'],
    },
    description:
      '原始真解终极奥义，万法归一、统御三千骨文；催动时令角色所有已激活神通额外获得常驻 +12% 协同增幅。',
    effectSummary:
      '基础修炼速率 +680% · 技能经验倍率 +700% · 神识强度 +660% · 灵力上限 +660% · 全激活神通被动 +12%',
    bonuses: {
      cultivationRatePct: 6.8,
      skillXpMultPct: 7.0,
      spiritSensePct: 6.6,
      maxQiPct: 6.6,
      defPct: 5.4,
      maxHpPct: 5.4,
    },
    modId: 'perfect_zhetian',
  },
  tal_ys_11_wandao_tonggui: {
    id: 'tal_ys_11_wandao_tonggui',
    name: '万道同归・真解无界',
    tier: 'UEX',
    unique: true,
    chainGroup: 'yuanshi_chain',
    chainOrder: 11,
    prereqTalentId: 'tal_ys_10_zhongjipian',
    prereqComprehension: 100,
    minRealmIndex: 28,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「仙古遗地·核心遗迹」与「天神书院外山」全探索、击败「尸骸仙帝」与「葬主」，且「原始真解・终极篇」感悟 100% 后觉醒（唯一）',
    unlockGate: {
      requiredMapAllExploration: ['xiangu_layer4_core', 'upper_celestial_academy'],
      requiredDefeatedBosses: ['special_boss_corpse_emperor', 'special_boss_burial_lord'],
    },
    description:
      '原始真解大成无界之境：所有宝术神通冷却流转无滞，修炼与神通感悟获取翻倍，可拆解敌方道则。缺点：缺乏极致爆发绝杀，偏向全能辅助。克制诡异道痕污染与法则篡改；被纯湮灭类始祖神通克制。',
    effectSummary:
      '修炼速率+1150% · 技能经验+1200% · 神识+1100% · 灵力+1100% · DEF+880% · HP+880% · 命中+750% · ATK+620% · 神通感悟获取×2',
    bonuses: {
      cultivationRatePct: 11.5,
      skillXpMultPct: 12.0,
      spiritSensePct: 11.0,
      maxQiPct: 11.0,
      defPct: 8.8,
      maxHpPct: 8.8,
      hitRatePct: 7.5,
      atkPct: 6.2,
    },
    modId: 'perfect_zhetian',
  },

  // =========================================================================
  // 线路二：不灭肉身道・以身为种线 (11阶: R -> UEX)
  // =========================================================================
  tal_bm_01_weiyi_dongtian: {
    id: 'tal_bm_01_weiyi_dongtian',
    name: '唯一洞天',
    tier: 'R',
    chainGroup: 'bumie_chain',
    chainOrder: 1,
    minRealmIndex: 10,
    obtainMode: 'exploration_unlock',
    unlockSource: '完成【古迹探索】序章「赤焰山脉·古铜器残片异象」勘察后觉醒（不灭肉身线 第 1 阶）',
    unlockGate: {
      requiredExplorationNodes: ['node_v1_prologue_relic'],
    },
    description: '打破常规多洞天格局，将十口洞天融炼合一，于肉身周侧化生一方独立小世界。',
    effectSummary: 'HP +25% · DEF +22% · 灵力上限 +16%',
    bonuses: { maxHpPct: 0.25, defPct: 0.22, maxQiPct: 0.16 },
    modId: 'perfect_zhetian',
  },
  tal_bm_02_bumie_canpian: {
    id: 'tal_bm_02_bumie_canpian',
    name: '不灭经残篇',
    tier: 'SR',
    chainGroup: 'bumie_chain',
    chainOrder: 2,
    prereqTalentId: 'tal_bm_01_weiyi_dongtian',
    prereqComprehension: 60,
    minRealmIndex: 13,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「石村」全部探索与夜半焦柳光雨解谜，且「唯一洞天」感悟≥60%后解锁（不灭肉身线 第 2 阶）',
    unlockGate: {
      requiredMapAllExploration: ['stone_village'],
      requiredPuzzles: ['puz_sv_hidden_willow_rain'],
    },
    description: '乱古至强炼体古经之初阶残卷，气血如炉、肉身碎而再生，奠定金刚不坏自愈之基。',
    effectSummary: 'HP +48% · DEF +42% · ATK +22%',
    bonuses: { maxHpPct: 0.48, defPct: 0.42, atkPct: 0.22 },
    modId: 'perfect_zhetian',
  },
  tal_bm_03_suanni_art: {
    id: 'tal_bm_03_suanni_art',
    name: '狻猊宝术',
    tier: 'SSR',
    chainGroup: 'bumie_chain',
    chainOrder: 3,
    prereqTalentId: 'tal_bm_02_bumie_canpian',
    prereqComprehension: 65,
    minRealmIndex: 16,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「大荒深处」全探索与十凶残碑解谜，且「不灭经残篇」感悟≥65%后解锁（不灭肉身线 第 3 阶）',
    unlockGate: {
      requiredMapAllExploration: ['great_wilderness'],
      requiredPuzzles: ['puz_gw_hidden_ten_fiends'],
    },
    description: '太古雷兽狻猊所传肉身雷法，引紫电缠绕筋骨皮膜，雷光护体、攻防一体。',
    effectSummary: 'HP +85% · DEF +78% · ATK +68% · 暴击伤害 +45%',
    bonuses: { maxHpPct: 0.85, defPct: 0.78, atkPct: 0.68, critDmgPct: 0.45 },
    modId: 'perfect_zhetian',
  },
  tal_bm_04_leidao_sijuetian: {
    id: 'tal_bm_04_leidao_sijuetian',
    name: '雷道四绝天',
    tier: 'UR',
    chainGroup: 'bumie_chain',
    chainOrder: 4,
    prereqTalentId: 'tal_bm_03_suanni_art',
    prereqComprehension: 70,
    minRealmIndex: 18,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成下界八域「雷域」全探索并勘破「雷域雷帝秘闻」线索，且「狻猊宝术」感悟≥70%后解锁（不灭肉身线 第 4 阶）',
    unlockGate: {
      requiredMapAllExploration: ['region_lei'],
      requiredClues: ['clue_r3_lei_thunder_rumor'],
    },
    description: '融合四脉雷道古传承，以强横肉身硬撼并承载九霄劫雷，肉身化雷，乃雷道肉身流核心。',
    effectSummary: 'HP +150% · DEF +138% · ATK +115% · 暴击伤害 +85%',
    bonuses: { maxHpPct: 1.5, defPct: 1.38, atkPct: 1.15, critDmgPct: 0.85 },
    modId: 'perfect_zhetian',
  },
  tal_bm_05_tianjiaoyi_lidao: {
    id: 'tal_bm_05_tianjiaoyi_lidao',
    name: '天角蚁力道',
    tier: 'EX',
    chainGroup: 'bumie_chain',
    chainOrder: 5,
    prereqTalentId: 'tal_bm_04_leidao_sijuetian',
    prereqComprehension: 75,
    minRealmIndex: 20,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「北海外围」全探索且护体防御达 Lv.60，且「雷道四绝天」感悟≥75%后解锁（不灭肉身线 第 5 阶）',
    unlockGate: {
      requiredMapAllExploration: ['beihai_outer'],
      requiredSkills: { defense: 60 },
    },
    description: '提炼十凶天角蚁纯粹力之奥义，拳骨震天、同阶肉身巨力倍增，举手投足撼动星辰。',
    effectSummary: 'ATK +220% · HP +230% · DEF +210% · 命中率 +95%',
    bonuses: { atkPct: 2.2, maxHpPct: 2.3, defPct: 2.1, hitRatePct: 0.95 },
    modId: 'perfect_zhetian',
  },
  tal_bm_06_bumie_complete: {
    id: 'tal_bm_06_bumie_complete',
    name: '不灭经完整版',
    tier: 'EX+',
    chainGroup: 'bumie_chain',
    chainOrder: 6,
    prereqTalentId: 'tal_bm_05_tianjiaoyi_lidao',
    prereqComprehension: 75,
    minRealmIndex: 22,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「鲲鹏核心区域」全探索与古碑解谜，且「天角蚁力道」感悟≥75%后解锁（不灭肉身线 第 6 阶）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_core_zone'],
      requiredPuzzles: ['puz_v2_kpc_inheritance_stele'],
    },
    description: '补全的不朽炼体真经，肉身不灭、元神寄托于每一滴仙血之中，寻常斩神魂禁术再难秒杀。',
    effectSummary: 'HP +360% · DEF +340% · 灵力上限 +220% · 神识强度 +210%',
    bonuses: { maxHpPct: 3.6, defPct: 3.4, maxQiPct: 2.2, spiritSensePct: 2.1 },
    modId: 'perfect_zhetian',
  },
  tal_bm_07_yishen_weizhong: {
    id: 'tal_bm_07_yishen_weizhong',
    name: '以身为种·内景道种',
    tier: 'EX+',
    chainGroup: 'bumie_chain',
    chainOrder: 7,
    prereqTalentId: 'tal_bm_06_bumie_complete',
    prereqComprehension: 80,
    minRealmIndex: 24,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成上界「上界接引古殿」与「石州」全探索，且「不灭经完整版」感悟≥80%后解锁（不灭肉身线 第 7 阶）',
    unlockGate: {
      requiredMapAllExploration: ['upper_ascension_gate', 'prov_stone_state'],
    },
    description: '不借外域完美仙种，以自身作唯一道种开辟体内无尽秘境，彻底脱离外部天地大道桎梏。',
    effectSummary: 'HP +410% · DEF +390% · ATK +290% · 基础修炼速率 +260%',
    bonuses: { maxHpPct: 4.1, defPct: 3.9, atkPct: 2.9, cultivationRatePct: 2.6 },
    modId: 'perfect_zhetian',
  },
  tal_bm_08_sixth_realm: {
    id: 'tal_bm_08_sixth_realm',
    name: '第六秘境',
    tier: 'EX++',
    chainGroup: 'bumie_chain',
    chainOrder: 8,
    prereqTalentId: 'tal_bm_07_yishen_weizhong',
    prereqComprehension: 85,
    minRealmIndex: 25,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「仙古遗地·第二层：古代战场」全探索并击败「安澜投影」，且「以身为种·内景道种」感悟≥85%后解锁（不灭肉身线 第 8 阶）',
    unlockGate: {
      requiredMapAllExploration: ['xiangu_layer2_battlefield'],
      requiredDefeatedBosses: ['anlan_projection'],
    },
    description: '于五大秘境之外再辟人体第六秘境，举头三尺有神明，诞生自身元神战体，肉身元神双生齐战。',
    effectSummary: 'HP +520% · DEF +490% · ATK +380% · 神识强度 +360% · 灵力上限 +360%',
    bonuses: {
      maxHpPct: 5.2,
      defPct: 4.9,
      atkPct: 3.8,
      spiritSensePct: 3.6,
      maxQiPct: 3.6,
    },
    modId: 'perfect_zhetian',
  },
  tal_bm_09_willow_kurong: {
    id: 'tal_bm_09_willow_kurong',
    name: '柳神枯荣道',
    tier: 'EX++',
    chainGroup: 'bumie_chain',
    chainOrder: 9,
    prereqTalentId: 'tal_bm_08_sixth_realm',
    prereqComprehension: 85,
    minRealmIndex: 26,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「罪州仙域」全探索并勘破「石村焦柳异象」古史，且「第六秘境」感悟≥85%后解锁（不灭肉身线 第 9 阶）',
    unlockGate: {
      requiredMapAllExploration: ['prov_sin_celestial'],
      requiredClues: ['clue_stone_village_willow'],
    },
    description: '体悟祖祭灵枯荣轮回生灭大道，肉身腐朽刹那自生新芽，可缓慢抚平永久性大道之伤。',
    effectSummary: 'HP +610% · DEF +580% · 基础修炼速率 +410% · 灵力上限 +420%',
    bonuses: {
      maxHpPct: 6.1,
      defPct: 5.8,
      cultivationRatePct: 4.1,
      maxQiPct: 4.2,
    },
    modId: 'perfect_zhetian',
  },
  tal_bm_10_huangdao_universe: {
    id: 'tal_bm_10_huangdao_universe',
    name: '荒道内宇宙',
    tier: 'EX+++',
    chainGroup: 'bumie_chain',
    chainOrder: 10,
    prereqTalentId: 'tal_bm_09_willow_kurong',
    prereqComprehension: 92,
    minRealmIndex: 27,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「仙古遗地·第四层：核心遗迹」全探索、护体防御达 Lv.95 并击败「灭世老人」，且「柳神枯荣道」感悟≥92%后解锁（不灭肉身线 第 10 阶）',
    unlockGate: {
      requiredMapAllExploration: ['xiangu_layer4_core'],
      requiredSkills: { defense: 95 },
      requiredDefeatedBosses: ['special_boss_mieshi'],
    },
    description: '于自身血肉洞天之内演化完整混沌宇宙，星海生灭自成循环，源源不断自产无尽道力。',
    effectSummary: 'HP +860% · DEF +800% · ATK +580% · 灵力上限 +640% · 基础修炼速率 +560%',
    bonuses: {
      maxHpPct: 8.6,
      defPct: 8.0,
      atkPct: 5.8,
      maxQiPct: 6.4,
      cultivationRatePct: 5.6,
    },
    modId: 'perfect_zhetian',
  },
  tal_bm_11_shenhua_jiyuan: {
    id: 'tal_bm_11_shenhua_jiyuan',
    name: '身化纪元・万劫不磨',
    tier: 'UEX',
    unique: true,
    chainGroup: 'bumie_chain',
    chainOrder: 11,
    prereqTalentId: 'tal_bm_10_huangdao_universe',
    prereqComprehension: 100,
    minRealmIndex: 28,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '击败「尸骸仙帝」与「狠人大帝」、完成「鲲鹏试炼秘殿」与「仙古核心遗迹」全探索，且「荒道内宇宙」感悟 100% 后觉醒（唯一）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_trial_sanctum', 'xiangu_layer4_core'],
      requiredDefeatedBosses: ['special_boss_corpse_emperor', 'special_boss_ruthless_empress'],
    },
    description:
      '肉身成道之至极境：肉身即是纪元，所受伤害皆化为自身道基养分，遭即死攻击自动触发肉身涅槃（不依赖时光锚定）。代价：每次涅槃后攻击力暂时衰减数回合。克制斩身、碎元神类诡异神通；被本源消融类道祖克制。',
    effectSummary:
      'HP+1350% · DEF+1250% · ATK+860% · 灵力+900% · 修炼速率+850% · 神识+820% · 命中+700%',
    bonuses: {
      maxHpPct: 13.5,
      defPct: 12.5,
      atkPct: 8.6,
      maxQiPct: 9.0,
      cultivationRatePct: 8.5,
      spiritSensePct: 8.2,
      hitRatePct: 7.0,
    },
    modId: 'perfect_zhetian',
  },

  // =========================================================================
  // 线路三：太古剑诀・荒芜剑主线 (11阶: R -> UEX)
  // =========================================================================
  tal_hw_01_jichu_jianwen: {
    id: 'tal_hw_01_jichu_jianwen',
    name: '基础剑纹',
    tier: 'R',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 1,
    minRealmIndex: 10,
    obtainMode: 'exploration_unlock',
    unlockSource: '完成【古迹探索】序章「赤焰山脉·古铜器残片异象」勘察后觉醒（荒芜剑主线 第 1 阶）',
    unlockGate: {
      requiredExplorationNodes: ['node_v1_prologue_relic'],
    },
    description: '以天地原始骨文引道化剑，一念凝锋，筑就太古杀伐剑道初基。',
    effectSummary: 'ATK +24% · 暴击伤害 +18% · 命中率 +12%',
    bonuses: { atkPct: 0.24, critDmgPct: 0.18, hitRatePct: 0.12 },
    modId: 'perfect_zhetian',
  },
  tal_hw_02_caozi_canpian: {
    id: 'tal_hw_02_caozi_canpian',
    name: '草字剑诀残篇',
    tier: 'SR',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 2,
    prereqTalentId: 'tal_hw_01_jichu_jianwen',
    prereqComprehension: 60,
    minRealmIndex: 13,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「石村」全探索并勘破「青溪剑痕」古史线索，且「基础剑纹」感悟≥60%后解锁（荒芜剑主线 第 2 阶）',
    unlockGate: {
      requiredMapAllExploration: ['stone_village'],
      requiredClues: ['clue_novice_sword_scar'],
    },
    description: '九叶剑草无上传承之微末残篇，一叶轻颤暗藏杀机，挥斩寻常天地法则如刈荒草。',
    effectSummary: 'ATK +48% · 暴击伤害 +38% · 命中率 +24% · 暴击率 +1.5%',
    bonuses: { atkPct: 0.48, critDmgPct: 0.38, hitRatePct: 0.24, critRateFlat: 0.015 },
    modId: 'perfect_zhetian',
  },
  tal_hw_03_pingluan_jue: {
    id: 'tal_hw_03_pingluan_jue',
    name: '平乱诀',
    tier: 'SSR',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 3,
    prereqTalentId: 'tal_hw_02_caozi_canpian',
    prereqComprehension: 65,
    minRealmIndex: 16,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「百断山秘境」古镜回响解谜与全探索，且「草字剑诀残篇」感悟≥65%后解锁（荒芜剑主线 第 3 阶）',
    unlockGate: {
      requiredMapAllExploration: ['baiduan_mountain'],
      requiredPuzzles: ['puz_bd_hidden_mirror_echo'],
    },
    description: '太古三大剑诀之一，凝练元神化作无瑕剑胎，专斩神魂与心魔，一剑破尽惑乱幻境。',
    effectSummary: 'ATK +88% · 暴击伤害 +75% · 神识强度 +82% · 命中率 +55%',
    bonuses: { atkPct: 0.88, critDmgPct: 0.75, spiritSensePct: 0.82, hitRatePct: 0.55 },
    modId: 'perfect_zhetian',
  },
  tal_hw_04_xianjie_jianjue: {
    id: 'tal_hw_04_xianjie_jianjue',
    name: '仙劫剑诀',
    tier: 'UR',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 4,
    prereqTalentId: 'tal_hw_03_pingluan_jue',
    prereqComprehension: 70,
    minRealmIndex: 18,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成下界八域「青域」与「火域」全探索，且「平乱诀」感悟≥70%后解锁（荒芜剑主线 第 4 阶）',
    unlockGate: {
      requiredMapAllExploration: ['region_qing', 'region_huo'],
    },
    description: '太古三大剑诀之一，引九霄仙劫熔铸剑光，一剑劈落犹如纪元天罚，可重创不朽之王。',
    effectSummary: 'ATK +158% · 暴击伤害 +138% · 命中率 +95% · 暴击率 +3.0%',
    bonuses: { atkPct: 1.58, critDmgPct: 1.38, hitRatePct: 0.95, critRateFlat: 0.03 },
    modId: 'perfect_zhetian',
  },
  tal_hw_05_caozi_complete: {
    id: 'tal_hw_05_caozi_complete',
    name: '草字剑诀完整版',
    tier: 'EX',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 5,
    prereqTalentId: 'tal_hw_04_xianjie_jianjue',
    prereqComprehension: 75,
    minRealmIndex: 20,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「鲲鹏外殿」全探索且剑术达 Lv.65，且「仙劫剑诀」感悟≥75%后解锁（荒芜剑主线 第 5 阶）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_outer_hall'],
      requiredSkills: { swordsmanship: 65 },
    },
    description: '太古三大剑诀之首彻底圆融，一株剑草斩时空、断星辰，剑光过处诸天失色。',
    effectSummary: 'ATK +255% · 暴击伤害 +225% · 命中率 +155% · 暴击率 +4.5%',
    bonuses: { atkPct: 2.55, critDmgPct: 2.25, hitRatePct: 1.55, critRateFlat: 0.045 },
    modId: 'perfect_zhetian',
  },
  tal_hw_06_jianyu_suodao: {
    id: 'tal_hw_06_jianyu_suodao',
    name: '剑域锁道',
    tier: 'EX+',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 6,
    prereqTalentId: 'tal_hw_05_caozi_complete',
    prereqComprehension: 75,
    minRealmIndex: 22,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成上界「战州」全探索并勘破「帝关边荒战矛」线索，且「草字剑诀完整版」感悟≥75%后解锁（荒芜剑主线 第 6 阶）',
    unlockGate: {
      requiredMapAllExploration: ['prov_battle_state'],
      requiredClues: ['clue_imperial_pass_spear'],
    },
    description: '铺开万丈太古剑域，封锁敌方道则流转与空间遁法，强行压制诡异生灵施法节奏。',
    effectSummary: 'ATK +345% · 命中率 +260% · 神识强度 +280% · 闪避率 +85%',
    bonuses: { atkPct: 3.45, hitRatePct: 2.6, spiritSensePct: 2.8, dodgeRatePct: 0.85 },
    modId: 'perfect_zhetian',
  },
  tal_hw_07_caomie_sword: {
    id: 'tal_hw_07_caomie_sword',
    name: '草灭剑诀·不灭剑意',
    tier: 'EX+',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 7,
    prereqTalentId: 'tal_hw_06_jianyu_suodao',
    prereqComprehension: 80,
    minRealmIndex: 24,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成上界「火州」与「古族州」全探索，且「剑域锁道」感悟≥80%后解锁（荒芜剑主线 第 7 阶）',
    unlockGate: {
      requiredMapAllExploration: ['prov_fire_state', 'prov_clan_state'],
    },
    description: '草字剑诀与不灭经深度熔炼，剑刃自带不灭金身剑意，连斩千重禁制而不溃散。',
    effectSummary: 'ATK +420% · 暴击伤害 +360% · HP +240% · DEF +220% · 暴击率 +5.5%',
    bonuses: {
      atkPct: 4.2,
      critDmgPct: 3.6,
      maxHpPct: 2.4,
      defPct: 2.2,
      critRateFlat: 0.055,
    },
    modId: 'perfect_zhetian',
  },
  tal_hw_08_daluo_jiantai: {
    id: 'tal_hw_08_daluo_jiantai',
    name: '大罗剑胎',
    tier: 'EX++',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 8,
    prereqTalentId: 'tal_hw_07_caomie_sword',
    prereqComprehension: 85,
    minRealmIndex: 25,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「仙古遗地·第一层：外围遗迹」与「第二层：古代战场」全探索，且「草灭剑诀·不灭剑意」感悟≥85%后解锁（荒芜剑主线 第 8 阶）',
    unlockGate: {
      requiredMapAllExploration: ['xiangu_layer1_outer', 'xiangu_layer2_battlefield'],
    },
    description: '先天无上大罗剑胎认主，越战越锋、越杀越强，可吞噬敌方残余道痕温养自身剑意。',
    effectSummary: 'ATK +560% · 暴击伤害 +500% · 命中率 +380% · 暴击率 +7.0%',
    bonuses: { atkPct: 5.6, critDmgPct: 5.0, hitRatePct: 3.8, critRateFlat: 0.07 },
    modId: 'perfect_zhetian',
  },
  tal_hw_09_baojiansha: {
    id: 'tal_hw_09_baojiansha',
    name: '抱剑杀',
    tier: 'EX++',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 9,
    prereqTalentId: 'tal_hw_08_daluo_jiantai',
    prereqComprehension: 85,
    minRealmIndex: 26,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「仙古遗地·第三层：传承区域」全探索并击败「羽帝」，且「大罗剑胎」感悟≥85%后解锁（荒芜剑主线 第 9 阶）',
    unlockGate: {
      requiredMapAllExploration: ['xiangu_layer3_inheritance'],
      requiredDefeatedBosses: ['special_boss_yudi'],
    },
    description: '元神小人怀抱大罗剑胎跨时空绝杀突袭，无视绝大多数护体神通，一击透穿本源命门。',
    effectSummary: 'ATK +640% · 暴击伤害 +600% · 命中率 +480% · 神识强度 +450% · 闪避率 +100%',
    bonuses: {
      atkPct: 6.4,
      critDmgPct: 6.0,
      hitRatePct: 4.8,
      spiritSensePct: 4.5,
      dodgeRatePct: 1.0,
    },
    modId: 'perfect_zhetian',
  },
  tal_hw_10_huangwu_jianjue: {
    id: 'tal_hw_10_huangwu_jianjue',
    name: '荒芜剑诀',
    tier: 'EX+++',
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 10,
    prereqTalentId: 'tal_hw_09_baojiansha',
    prereqComprehension: 92,
    minRealmIndex: 27,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '剑术达 Lv.95、击败「屠夫」与「无始大帝」，且「抱剑杀」感悟≥92%后解锁（荒芜剑主线 第 10 阶）',
    unlockGate: {
      requiredSkills: { swordsmanship: 95 },
      requiredDefeatedBosses: ['special_boss_butcher', 'special_boss_wushi_emperor'],
    },
    description: '草字、平乱、仙劫三大剑诀融为一炉，荒天帝自创绝世杀伐剑道，可斩准仙帝、奠剑道大成根基。',
    effectSummary: 'ATK +880% · 暴击伤害 +820% · 命中率 +680% · 神识强度 +620% · 暴击率 +9.0%',
    bonuses: {
      atkPct: 8.8,
      critDmgPct: 8.2,
      hitRatePct: 6.8,
      spiritSensePct: 6.2,
      critRateFlat: 0.09,
    },
    modId: 'perfect_zhetian',
  },
  tal_hw_11_yijian_huanggu: {
    id: 'tal_hw_11_yijian_huanggu',
    name: '一剑荒古・斩尽因果',
    tier: 'UEX',
    unique: true,
    chainGroup: 'huangwu_sword_chain',
    chainOrder: 11,
    prereqTalentId: 'tal_hw_10_huangwu_jianjue',
    prereqComprehension: 100,
    minRealmIndex: 28,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '击败「尸骸仙帝」与「屠夫」、完成「仙古遗地·核心遗迹」全探索并勘破「界海堤坝脚印」，且「荒芜剑诀」感悟 100% 后觉醒（唯一）',
    unlockGate: {
      requiredMapAllExploration: ['xiangu_layer4_core'],
      requiredClues: ['clue_sea_dam_footprints'],
      requiredDefeatedBosses: ['special_boss_corpse_emperor', 'special_boss_butcher'],
    },
    description:
      '极致剑道杀伐绝顶：一剑斩断目标因果链，直接抹除敌方道痕收录资格，专克诡异始祖与道祖道痕侵染。代价：出剑消耗自身因果，长期使用留下无法常规自愈之道伤。克制一切投影、分身、道痕寄生与因果类诡异；被无因果的虚无本源克制。',
    effectSummary:
      'ATK+1350% · 暴伤+1300% · 命中+1150% · 暴击+12.0% · 神识+1050% · 闪避+120% · HP+550% · DEF+520%',
    bonuses: {
      atkPct: 13.5,
      critDmgPct: 13.0,
      hitRatePct: 11.5,
      critRateFlat: 0.12,
      spiritSensePct: 10.5,
      dodgeRatePct: 1.2,
      maxHpPct: 5.5,
      defPct: 5.2,
    },
    modId: 'perfect_zhetian',
  },

  // =========================================================================
  // 线路四：六道轮回天功・演化万宝线 (11阶: R -> UEX)
  // =========================================================================
  tal_ld_01_fuwen_lunyin: {
    id: 'tal_ld_01_fuwen_lunyin',
    name: '符文轮印',
    tier: 'R',
    chainGroup: 'liudao_chain',
    chainOrder: 1,
    minRealmIndex: 10,
    obtainMode: 'exploration_unlock',
    unlockSource: '完成【古迹探索】序章「赤焰山脉·古铜器残片异象」勘察后觉醒（六道轮回线 第 1 阶）',
    unlockGate: {
      requiredExplorationNodes: ['node_v1_prologue_relic'],
    },
    description: '至尊殿堂基础轮回符文印记，牵引体内多道宝术灵力首尾相连、生生流转。',
    effectSummary: 'ATK +18% · HP +18% · 灵力上限 +18% · 技能经验倍率 +12%',
    bonuses: { atkPct: 0.18, maxHpPct: 0.18, maxQiPct: 0.18, skillXpMultPct: 0.12 },
    modId: 'perfect_zhetian',
  },
  tal_ld_02_kunpeng_base: {
    id: 'tal_ld_02_kunpeng_base',
    name: '鲲鹏宝术·轮回基底',
    tier: 'SR',
    chainGroup: 'liudao_chain',
    chainOrder: 2,
    prereqTalentId: 'tal_ld_01_fuwen_lunyin',
    prereqComprehension: 60,
    minRealmIndex: 14,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「北海鲲鹏巢外海」阴阳阵解谜与全探索，且「符文轮印」感悟≥60%后解锁（六道轮回线 第 2 阶）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_nest'],
      requiredPuzzles: ['puz_kp_yinyang_array'],
    },
    description: '以鲲鹏阴阳极速与吞噬奥义作六道轮回第一基底，驱动后续十凶宝术连环疾发。',
    effectSummary: 'ATK +42% · 暴击伤害 +34% · 命中率 +28% · 闪避率 +16%',
    bonuses: { atkPct: 0.42, critDmgPct: 0.34, hitRatePct: 0.28, dodgeRatePct: 0.16 },
    modId: 'perfect_zhetian',
  },
  tal_ld_03_zhenlong_zhenyu: {
    id: 'tal_ld_03_zhenlong_zhenyu',
    name: '真龙宝术·龙道镇御',
    tier: 'SSR',
    chainGroup: 'liudao_chain',
    chainOrder: 3,
    prereqTalentId: 'tal_ld_02_kunpeng_base',
    prereqComprehension: 65,
    minRealmIndex: 16,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「北海外围」沉碑解谜与真龙残痕隐藏探索，且「鲲鹏宝术·轮回基底」感悟≥65%后解锁（六道轮回线 第 3 阶）',
    unlockGate: {
      requiredExplorationNodes: ['node_v2_bh_hidden_dragon_rumor'],
      requiredPuzzles: ['puz_v2_bh_sunken_stele'],
    },
    description: '十凶真龙正面镇御霸道龙威，作为六道主攻前锋，与鲲鹏极速交相呼应。',
    effectSummary: 'ATK +85% · HP +82% · DEF +74% · 暴击伤害 +58%',
    bonuses: { atkPct: 0.85, maxHpPct: 0.82, defPct: 0.74, critDmgPct: 0.58 },
    modId: 'perfect_zhetian',
  },
  tal_ld_04_qilin_zhenji: {
    id: 'tal_ld_04_qilin_zhenji',
    name: '麒麟宝术·镇道阵基',
    tier: 'UR',
    chainGroup: 'liudao_chain',
    chainOrder: 4,
    prereqTalentId: 'tal_ld_03_zhenlong_zhenyu',
    prereqComprehension: 70,
    minRealmIndex: 18,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成下界八域「荒域」与「石域」全探索，且「真龙宝术·龙道镇御」感悟≥70%后解锁（六道轮回线 第 4 阶）',
    unlockGate: {
      requiredMapAllExploration: ['region_huang', 'region_shi'],
    },
    description: '以祥瑞麒麟镇道领域稳固六道轮回阵基，消弭多门十凶宝术同时催发时的冲撞排斥。',
    effectSummary: 'DEF +132% · HP +135% · 灵力上限 +128% · 技能经验倍率 +110%',
    bonuses: { defPct: 1.32, maxHpPct: 1.35, maxQiPct: 1.28, skillXpMultPct: 1.1 },
    modId: 'perfect_zhetian',
  },
  tal_ld_05_liudao_chuxing: {
    id: 'tal_ld_05_liudao_chuxing',
    name: '六道雏形',
    tier: 'EX',
    chainGroup: 'liudao_chain',
    chainOrder: 5,
    prereqTalentId: 'tal_ld_04_qilin_zhenji',
    prereqComprehension: 75,
    minRealmIndex: 20,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成下界八域「魔域」全探索并勘破「魔域轮回回响」线索，且「麒麟宝术·镇道阵基」感悟≥75%后解锁（六道轮回线 第 5 阶）',
    unlockGate: {
      requiredMapAllExploration: ['region_mo'],
      requiredClues: ['clue_r3_mo_reincarnation_echo'],
    },
    description: '六道轮回拳势初成，六尊宝术虚影于周身列阵齐出，形成连绵不绝的多重组合技。',
    effectSummary: 'ATK +215% · 暴击伤害 +185% · 命中率 +155% · 灵力上限 +160%',
    bonuses: { atkPct: 2.15, critDmgPct: 1.85, hitRatePct: 1.55, maxQiPct: 1.6 },
    modId: 'perfect_zhetian',
  },
  tal_ld_06_phoenix_reincarnate: {
    id: 'tal_ld_06_phoenix_reincarnate',
    name: '真凰宝术·轮回涅槃',
    tier: 'EX+',
    chainGroup: 'liudao_chain',
    chainOrder: 6,
    prereqTalentId: 'tal_ld_05_liudao_chuxing',
    prereqComprehension: 75,
    minRealmIndex: 22,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「鲲鹏试炼秘殿」终极悟道解谜且十凶鲲鹏传承达 3 阶，且「六道雏形」感悟≥75%后解锁（六道轮回线 第 6 阶）',
    unlockGate: {
      requiredPuzzles: ['puz_v2_kpt_final_comprehension'],
      requiredKunpengStage: 3,
    },
    description: '将真凰涅槃道韵嵌入轮回六道，哪怕其中一道十凶虚影崩碎亦可于赤炎中瞬间重生续战。',
    effectSummary: 'HP +325% · DEF +285% · ATK +260% · 灵力上限 +270%',
    bonuses: { maxHpPct: 3.25, defPct: 2.85, atkPct: 2.6, maxQiPct: 2.7 },
    modId: 'perfect_zhetian',
  },
  tal_ld_07_gu_spacetime_mystery: {
    id: 'tal_ld_07_gu_spacetime_mystery',
    name: '蛄时空奥义',
    tier: 'EX+',
    chainGroup: 'liudao_chain',
    chainOrder: 7,
    prereqTalentId: 'tal_ld_06_phoenix_reincarnate',
    prereqComprehension: 80,
    minRealmIndex: 24,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成下界八域「苍域」与上界「上界接引古殿」全探索，且「真凰宝术·轮回涅槃」感悟≥80%后解锁（六道轮回线 第 7 阶）',
    unlockGate: {
      requiredMapAllExploration: ['region_cang', 'upper_ascension_gate'],
    },
    description: '在轮回阵势中嵌入十凶蛄之时空放逐奥义，拉扯孤立强敌、撕裂集群阵型。',
    effectSummary: 'ATK +330% · 命中率 +280% · 闪避率 +95% · 神识强度 +300%',
    bonuses: { atkPct: 3.3, hitRatePct: 2.8, dodgeRatePct: 0.95, spiritSensePct: 3.0 },
    modId: 'perfect_zhetian',
  },
  tal_ld_08_liudao_domain: {
    id: 'tal_ld_08_liudao_domain',
    name: '六道轮回领域',
    tier: 'EX++',
    chainGroup: 'liudao_chain',
    chainOrder: 8,
    prereqTalentId: 'tal_ld_07_gu_spacetime_mystery',
    prereqComprehension: 85,
    minRealmIndex: 25,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成上界「兽州」与「天神书院外山」全探索，且「蛄时空奥义」感悟≥85%后解锁（六道轮回线 第 8 阶）',
    unlockGate: {
      requiredMapAllExploration: ['prov_beast_state', 'upper_celestial_academy'],
    },
    description: '展开六口漆黑轮回古洞天领域，落入领域之敌遭轮回之力往复消磨、神通威力循环衰减。',
    effectSummary: 'ATK +460% · DEF +440% · HP +450% · 暴击伤害 +410% · 灵力上限 +430%',
    bonuses: {
      atkPct: 4.6,
      defPct: 4.4,
      maxHpPct: 4.5,
      critDmgPct: 4.1,
      maxQiPct: 4.3,
    },
    modId: 'perfect_zhetian',
  },
  tal_ld_09_shixiong_hedao: {
    id: 'tal_ld_09_shixiong_hedao',
    name: '十凶合道印',
    tier: 'EX++',
    chainGroup: 'liudao_chain',
    chainOrder: 9,
    prereqTalentId: 'tal_ld_08_liudao_domain',
    prereqComprehension: 85,
    minRealmIndex: 26,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '十凶鲲鹏传承达 4 阶并完成「仙古遗地·第三层：传承区域」全探索，且「六道轮回领域」感悟≥85%后解锁（六道轮回线 第 9 阶）',
    unlockGate: {
      requiredKunpengStage: 4,
      requiredMapAllExploration: ['xiangu_layer3_inheritance'],
    },
    description: '集齐六道主力十凶道印熔于一炉，各系宝术互相共振增幅、丝毫不冲突，威势翻倍飙升。',
    effectSummary: 'ATK +560% · 暴击伤害 +520% · HP +520% · DEF +500% · 技能经验倍率 +460%',
    bonuses: {
      atkPct: 5.6,
      critDmgPct: 5.2,
      maxHpPct: 5.2,
      defPct: 5.0,
      skillXpMultPct: 4.6,
    },
    modId: 'perfect_zhetian',
  },
  tal_ld_10_liudao_complete: {
    id: 'tal_ld_10_liudao_complete',
    name: '六道轮回天功完整版',
    tier: 'EX+++',
    chainGroup: 'liudao_chain',
    chainOrder: 10,
    prereqTalentId: 'tal_ld_09_shixiong_hedao',
    prereqComprehension: 92,
    minRealmIndex: 27,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '勘破「轮回印记残碑」线索、击败「曹雨生」与「苍帝」，且「十凶合道印」感悟≥92%后解锁（六道轮回线 第 10 阶）',
    unlockGate: {
      requiredClues: ['clue_duande_reincarnation_seal'],
      requiredDefeatedBosses: ['special_boss_cao_yusheng', 'special_boss_cangdi'],
    },
    description: '至尊殿堂绝世天功彻底大成，六尊十凶宝术战体可脱离本尊耗神自主演化施法，横扫群敌。',
    effectSummary: 'ATK +760% · 暴击伤害 +700% · HP +720% · DEF +680% · 灵力上限 +700% · 命中率 +640%',
    bonuses: {
      atkPct: 7.6,
      critDmgPct: 7.0,
      maxHpPct: 7.2,
      defPct: 6.8,
      maxQiPct: 7.0,
      hitRatePct: 6.4,
    },
    modId: 'perfect_zhetian',
  },
  tal_ld_11_lunhui_wushi: {
    id: 'tal_ld_11_lunhui_wushi',
    name: '轮回无始・万凶同伐',
    tier: 'UEX',
    unique: true,
    chainGroup: 'liudao_chain',
    chainOrder: 11,
    prereqTalentId: 'tal_ld_10_liudao_complete',
    prereqComprehension: 100,
    minRealmIndex: 28,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '击败「尸骸仙帝」与「曹雨生」、十凶鲲鹏传承达 4 阶并完成「仙古遗地·核心遗迹」全探索，且「六道轮回天功完整版」感悟 100% 后觉醒（唯一）',
    unlockGate: {
      requiredKunpengStage: 4,
      requiredMapAllExploration: ['xiangu_layer4_core'],
      requiredDefeatedBosses: ['special_boss_corpse_emperor', 'special_boss_cao_yusheng'],
    },
    description:
      '十凶组合绝巅：一次性召唤六尊十凶完整战体协同释放无双组合技，战体破灭不损道痕、冷却后重聚再召。代价：六道齐开神魂消耗极高，连续释放易致神魂崩解。克制集群诡异仙王与仙尊；单一顶级道祖、始祖容易强破轮回根基。',
    effectSummary:
      'ATK+1080% · 暴伤+1020% · HP+980% · DEF+940% · 命中+960% · 灵力+980% · 技经+920% · 神识+880%',
    bonuses: {
      atkPct: 10.8,
      critDmgPct: 10.2,
      maxHpPct: 9.8,
      defPct: 9.4,
      hitRatePct: 9.6,
      maxQiPct: 9.8,
      skillXpMultPct: 9.2,
      spiritSensePct: 8.8,
    },
    modId: 'perfect_zhetian',
  },
  // === tiandi_chain (11阶: R -> UEX) ===
  tal_td_01_kuhai_shengquan: {
  "id": "tal_td_01_kuhai_shengquan",
  "name": "苦海命泉·圣体初开",
  "tier": "R",
  "chainGroup": "tiandi_chain",
  "chainOrder": 1,
  "minRealmIndex": 10,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成【古迹探索】序章「赤焰山脉·古铜器残片异象」勘察后觉醒（仙道天帝线 第 1 阶）",
  "unlockGate": {
    "requiredExplorationNodes": [
      "node_v1_prologue_relic"
    ]
  },
  "description": "荒古圣体打破凡俗桎梏，开辟金色苦海与喷薄命泉，气血与体魄远胜同阶。",
  "effectSummary": "HP+22% · ATK+20% · DEF+16%",
  "bonuses": {
    "maxHpPct": 0.22,
    "atkPct": 0.2,
    "defPct": 0.16
  },
  "modId": "perfect_zhetian"
},
  tal_td_02_daojing_lunhai: {
  "id": "tal_td_02_daojing_lunhai",
  "name": "道经·轮海卷",
  "tier": "SR",
  "chainGroup": "tiandi_chain",
  "chainOrder": 2,
  "prereqTalentId": "tal_td_01_kuhai_shengquan",
  "prereqComprehension": 60,
  "minRealmIndex": 13,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「石村」全探索与石村祭坛石柱解谜，且「苦海命泉·圣体初开」感悟≥60%后解锁（仙道天帝线 第 2 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "stone_village"
    ],
    "requiredPuzzles": [
      "puz_sv_altar_pillars"
    ]
  },
  "description": "参悟轮海秘境第一古经，铸就无瑕苦海神桥与彼岸根基，灵力与攻防同步夯实。",
  "effectSummary": "灵力+35% · HP+32% · ATK+28% · 修炼速率+24%",
  "bonuses": {
    "maxQiPct": 0.35,
    "maxHpPct": 0.32,
    "atkPct": 0.28,
    "cultivationRatePct": 0.24
  },
  "modId": "perfect_zhetian"
},
  tal_td_03_wanwu_muqi: {
  "id": "tal_td_03_wanwu_muqi",
  "name": "万物母气·玄黄鼎胚",
  "tier": "SSR",
  "chainGroup": "tiandi_chain",
  "chainOrder": 3,
  "prereqTalentId": "tal_td_02_daojing_lunhai",
  "prereqComprehension": 65,
  "minRealmIndex": 16,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「大荒深处」全探索与十凶残碑解谜，且「道经·轮海卷」感悟≥65%后解锁（仙道天帝线 第 3 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "great_wilderness"
    ],
    "requiredPuzzles": [
      "puz_gw_ancient_stele"
    ]
  },
  "description": "熔炼一缕玄黄万物母气根，凝成镇压肉身与攻伐的本命鼎胚。",
  "effectSummary": "ATK+85% · DEF+78% · HP+82% · 命中+35%",
  "bonuses": {
    "atkPct": 0.85,
    "defPct": 0.78,
    "maxHpPct": 0.82,
    "hitRatePct": 0.35
  },
  "modId": "perfect_zhetian"
},
  tal_td_04_jiumi_zhezi: {
  "id": "tal_td_04_jiumi_zhezi",
  "name": "九秘·皆字秘与行字秘",
  "tier": "UR",
  "chainGroup": "tiandi_chain",
  "chainOrder": 4,
  "prereqTalentId": "tal_td_03_wanwu_muqi",
  "prereqComprehension": 70,
  "minRealmIndex": 18,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「百断山」全探索且身法达 Lv.45，且「万物母气·玄黄鼎胚」感悟≥70%后解锁（仙道天帝线 第 4 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "baiduan_mountain"
    ],
    "requiredSkills": {
      "footwork": 45
    }
  },
  "description": "融汇极速身法与触发十倍战力的太古九秘，爆发暴伤与闪避大幅跃升。",
  "effectSummary": "ATK+135% · 暴伤+145% · 闪避+45% · 命中+95% · 暴击率+3%",
  "bonuses": {
    "atkPct": 1.35,
    "critDmgPct": 1.45,
    "dodgeRatePct": 0.45,
    "hitRatePct": 0.95,
    "critRateFlat": 0.03
  },
  "modId": "perfect_zhetian"
},
  tal_td_05_liudao_lunhuiquan: {
  "id": "tal_td_05_liudao_lunhuiquan",
  "name": "圣体六道轮回拳",
  "tier": "EX",
  "chainGroup": "tiandi_chain",
  "chainOrder": 5,
  "prereqTalentId": "tal_td_04_jiumi_zhezi",
  "prereqComprehension": 75,
  "minRealmIndex": 20,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「鲲鹏外巢」全探索且拳脚达 Lv.60，且「九秘·皆字秘与行字秘」感悟≥75%后解锁（仙道天帝线 第 5 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "kunpeng_outer_nest"
    ],
    "requiredSkills": {
      "fistcraft": 60
    }
  },
  "description": "以金色圣血催动六道轮回拳意，一拳轰出六重古界虚影，正面破甲碾压。",
  "effectSummary": "ATK+220% · HP+185% · 暴伤+160% · DEF+125%",
  "bonuses": {
    "atkPct": 2.2,
    "maxHpPct": 1.85,
    "critDmgPct": 1.6,
    "defPct": 1.25
  },
  "modId": "perfect_zhetian"
},
  tal_td_06_tiandi_quan_chu: {
  "id": "tal_td_06_tiandi_quan_chu",
  "name": "天帝拳·镇压世间敌",
  "tier": "EX+",
  "chainGroup": "tiandi_chain",
  "chainOrder": 6,
  "prereqTalentId": "tal_td_05_liudao_lunhuiquan",
  "prereqComprehension": 75,
  "minRealmIndex": 22,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「鲲鹏核心区域」全探索与断碑解谜，且「圣体六道轮回拳」感悟≥75%后解锁（仙道天帝线 第 6 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "kunpeng_core_zone"
    ],
    "requiredPuzzles": [
      "puz_v2_kpo_broken_stele"
    ]
  },
  "description": "自创无敌帝拳，唯我独尊、一往无前，正面硬撼一切禁忌法则而不退半步。",
  "effectSummary": "ATK+340% · 暴伤+250% · HP+240% · 命中+180% · 暴击率+4%",
  "bonuses": {
    "atkPct": 3.4,
    "critDmgPct": 2.5,
    "maxHpPct": 2.4,
    "hitRatePct": 1.8,
    "critRateFlat": 0.04
  },
  "modId": "perfect_zhetian"
},
  tal_td_07_shengti_dacheng: {
  "id": "tal_td_07_shengti_dacheng",
  "name": "大成圣体·金血震星海",
  "tier": "EX+",
  "chainGroup": "tiandi_chain",
  "chainOrder": 7,
  "prereqTalentId": "tal_td_06_tiandi_quan_chu",
  "prereqComprehension": 80,
  "minRealmIndex": 23,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成下界「玄域」全探索并勘破上界之门线索，且「天帝拳·镇压世间敌」感悟≥80%后解锁（仙道天帝线 第 7 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "region_xuan"
    ],
    "requiredClues": [
      "clue_r3_xuan_upper_gate"
    ]
  },
  "description": "渡过绝世天劫打破圣体诅咒，肉身圆满无瑕，一滴金血可压塌星域。",
  "effectSummary": "HP+390% · DEF+320% · ATK+310% · 灵力+220%",
  "bonuses": {
    "maxHpPct": 3.9,
    "defPct": 3.2,
    "atkPct": 3.1,
    "maxQiPct": 2.2
  },
  "modId": "perfect_zhetian"
},
  tal_td_08_tianting_faze: {
  "id": "tal_td_08_tianting_faze",
  "name": "天庭万道·气运加身",
  "tier": "EX++",
  "chainGroup": "tiandi_chain",
  "chainOrder": 8,
  "prereqTalentId": "tal_td_07_shengti_dacheng",
  "prereqComprehension": 85,
  "minRealmIndex": 25,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成三千道州「药州」与「兽州」全探索，且「大成圣体·金血震星海」感悟≥85%后解锁（仙道天帝线 第 8 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "prov_herb_state",
      "prov_beast_state"
    ]
  },
  "description": "立无上天庭、统御诸天英杰，万道气运汇聚于身，全维攻防与修炼同步飙升。",
  "effectSummary": "ATK+480% · HP+420% · DEF+360% · 修炼速率+310% · 命中+240%",
  "bonuses": {
    "atkPct": 4.8,
    "maxHpPct": 4.2,
    "defPct": 3.6,
    "cultivationRatePct": 3.1,
    "hitRatePct": 2.4
  },
  "modId": "perfect_zhetian"
},
  tal_td_09_hongchen_jiushi: {
  "id": "tal_td_09_hongchen_jiushi",
  "name": "红尘九世·蜕变仙胎",
  "tier": "EX++",
  "chainGroup": "tiandi_chain",
  "chainOrder": 9,
  "prereqTalentId": "tal_td_08_tianting_faze",
  "prereqComprehension": 85,
  "minRealmIndex": 26,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「仙古遗地·第三层：传承圣地」全探索并勘破古战碑，且「天庭万道·气运加身」感悟≥85%后解锁（仙道天帝线 第 9 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "xiangu_layer3_inheritance"
    ],
    "requiredClues": [
      "clue_xiangu_war_stele"
    ]
  },
  "description": "于红尘中逆活九世，九道轮回印合一，以凡尘之身硬生生蜕变红尘仙。",
  "effectSummary": "HP+640% · ATK+580% · DEF+480% · 灵力+420% · 修炼速率+360%",
  "bonuses": {
    "maxHpPct": 6.4,
    "atkPct": 5.8,
    "defPct": 4.8,
    "maxQiPct": 4.2,
    "cultivationRatePct": 3.6
  },
  "modId": "perfect_zhetian"
},
  tal_td_10_wanwu_ding_jidao: {
  "id": "tal_td_10_wanwu_ding_jidao",
  "name": "万物母气鼎·极道帝兵",
  "tier": "EX+++",
  "chainGroup": "tiandi_chain",
  "chainOrder": 10,
  "prereqTalentId": "tal_td_09_hongchen_jiushi",
  "prereqComprehension": 92,
  "minRealmIndex": 27,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「仙古遗地·第四层：核心遗迹」全探索并击败「苍帝」「灭世老人」，且「红尘九世·蜕变仙胎」感悟≥92%后解锁（仙道天帝线 第 10 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "xiangu_layer4_core"
    ],
    "requiredDefeatedBosses": [
      "special_boss_cangdi",
      "special_boss_mieshi"
    ]
  },
  "description": "万物母气鼎升华极道仙器，镇压黑暗动乱、攻守一体再无破绽。",
  "effectSummary": "ATK+920% · HP+860% · DEF+740% · 暴伤+680% · 命中+520% · 暴击率+5%",
  "bonuses": {
    "atkPct": 9.2,
    "maxHpPct": 8.6,
    "defPct": 7.4,
    "critDmgPct": 6.8,
    "hitRatePct": 5.2,
    "critRateFlat": 0.05
  },
  "modId": "perfect_zhetian"
},
  tal_td_11_xiandao_tiandijing: {
  "id": "tal_td_11_xiandao_tiandijing",
  "name": "仙道·天帝经",
  "tier": "UEX",
  "unique": true,
  "chainGroup": "tiandi_chain",
  "chainOrder": 11,
  "prereqTalentId": "tal_td_10_wanwu_ding_jidao",
  "prereqComprehension": 100,
  "minRealmIndex": 28,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「仙古核心遗迹」与「天神书院外山」全探索、击败「尸骸仙帝」与「曹雨生」，且「万物母气鼎·极道帝兵」感悟≥100%后觉醒（唯一）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "xiangu_layer4_core",
      "upper_celestial_academy"
    ],
    "requiredDefeatedBosses": [
      "special_boss_corpse_emperor",
      "special_boss_cao_yusheng"
    ]
  },
  "description": "叶凡熔铸古今帝经、九秘、圣体九世与天庭大道所创的终极仙道总纲：一拳破万法，万物母气镇诸天，正面强攻与血量根基双绝。克制高防重甲与法则压制；被极致高频闪避与持续侵蚀消耗流克制。",
  "effectSummary": "ATK+1550% · HP+1400% · DEF+1120% · 暴伤+1150% · 命中+950% · 灵力+750% · 修炼速率+600% · 暴击率+8%",
  "bonuses": {
    "atkPct": 15.5,
    "maxHpPct": 14.0,
    "defPct": 11.2,
    "critDmgPct": 11.5,
    "hitRatePct": 9.5,
    "maxQiPct": 7.5,
    "cultivationRatePct": 6.0,
    "critRateFlat": 0.08
  },
  "modId": "perfect_zhetian"
},
  // === bumie_tiangong_chain (11阶: R -> UEX) ===
  tal_hr_01_fanti_zhixin: {
  "id": "tal_hr_01_fanti_zhixin",
  "name": "凡体道心·青铜指环",
  "tier": "R",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 1,
  "minRealmIndex": 10,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成【古迹探索】序章「赤焰山脉·古铜器残片异象」勘察后觉醒（不灭天功线 第 1 阶）",
  "unlockGate": {
    "requiredExplorationNodes": [
      "node_v1_prologue_relic"
    ]
  },
  "description": "不为成仙，只为在红尘中等你归来；以一介凡胎立下逆天道心，悟性与修炼初显锋芒。",
  "effectSummary": "修炼速率+22% · 技能经验+20% · ATK+16%",
  "bonuses": {
    "cultivationRatePct": 0.22,
    "skillXpMultPct": 0.2,
    "atkPct": 0.16
  },
  "modId": "perfect_zhetian"
},
  tal_hr_02_tuntian_chushi: {
  "id": "tal_hr_02_tuntian_chushi",
  "name": "吞天魔罐·初炼本源",
  "tier": "SR",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 2,
  "prereqTalentId": "tal_hr_01_fanti_zhixin",
  "prereqComprehension": 60,
  "minRealmIndex": 13,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「石村」全探索且炼丹达 Lv.25，且「凡体道心·青铜指环」感悟≥60%后解锁（不灭天功线 第 2 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "stone_village"
    ],
    "requiredSkills": {
      "alchemy": 25
    }
  },
  "description": "以残缺魔罐熔炼异种本源补足凡体缺陷，修为与攻击稳步跃迁。",
  "effectSummary": "ATK+34% · 修炼速率+32% · 技能经验+28% · 暴伤+24%",
  "bonuses": {
    "atkPct": 0.34,
    "cultivationRatePct": 0.32,
    "skillXpMultPct": 0.28,
    "critDmgPct": 0.24
  },
  "modId": "perfect_zhetian"
},
  tal_hr_03_huadao_moshou: {
  "id": "tal_hr_03_huadao_moshou",
  "name": "吞天魔功·化道残篇",
  "tier": "SSR",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 3,
  "prereqTalentId": "tal_hr_02_tuntian_chushi",
  "prereqComprehension": 65,
  "minRealmIndex": 16,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「大荒深处」全探索且引气吐纳达 Lv.35，且「吞天魔罐·初炼本源」感悟≥65%后解锁（不灭天功线 第 3 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "great_wilderness"
    ],
    "requiredSkills": {
      "qiBreathing": 35
    }
  },
  "description": "抽取诸天灵体神血精粹化为己用，修炼速度与暴击爆发同步攀升。",
  "effectSummary": "ATK+82% · 修炼速率+80% · 暴伤+78% · 技能经验+45%",
  "bonuses": {
    "atkPct": 0.82,
    "cultivationRatePct": 0.8,
    "critDmgPct": 0.78,
    "skillXpMultPct": 0.45
  },
  "modId": "perfect_zhetian"
},
  tal_hr_04_feixian_jue: {
  "id": "tal_hr_04_feixian_jue",
  "name": "飞仙诀·一剑飞仙",
  "tier": "UR",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 4,
  "prereqTalentId": "tal_hr_03_huadao_moshou",
  "prereqComprehension": 70,
  "minRealmIndex": 18,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「百断山」全探索且剑术达 Lv.50，且「吞天魔功·化道残篇」感悟≥70%后解锁（不灭天功线 第 4 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "baiduan_mountain"
    ],
    "requiredSkills": {
      "swordsmanship": 50
    }
  },
  "description": "凝聚极致凌厉的飞仙杀伐仙光，直斩元神要害，暴击与命中骤增。",
  "effectSummary": "ATK+145% · 暴伤+165% · 命中+105% · 神识+75% · 暴击率+4%",
  "bonuses": {
    "atkPct": 1.45,
    "critDmgPct": 1.65,
    "hitRatePct": 1.05,
    "spiritSensePct": 0.75,
    "critRateFlat": 0.04
  },
  "modId": "perfect_zhetian"
},
  tal_hr_05_hundun_tuibian: {
  "id": "tal_hr_05_hundun_tuibian",
  "name": "后天混沌体·破茧蜕变",
  "tier": "EX",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 5,
  "prereqTalentId": "tal_hr_04_feixian_jue",
  "prereqComprehension": 75,
  "minRealmIndex": 20,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「鲲鹏外巢」全探索且五行修炼达 Lv.60，且「飞仙诀·一剑飞仙」感悟≥75%后解锁（不灭天功线 第 5 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "kunpeng_outer_nest"
    ],
    "requiredSkills": {
      "fiveElements": 60
    }
  },
  "description": "吞尽万体本源，以凡胎硬生生蜕变为万古罕见的后天混沌体，攻血双升。",
  "effectSummary": "ATK+205% · HP+185% · 修炼速率+175% · 灵力+135%",
  "bonuses": {
    "atkPct": 2.05,
    "maxHpPct": 1.85,
    "cultivationRatePct": 1.75,
    "maxQiPct": 1.35
  },
  "modId": "perfect_zhetian"
},
  tal_hr_06_gui_mian_wushuang: {
  "id": "tal_hr_06_gui_mian_wushuang",
  "name": "鬼脸面具·似哭非笑",
  "tier": "EX+",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 6,
  "prereqTalentId": "tal_hr_05_hundun_tuibian",
  "prereqComprehension": 75,
  "minRealmIndex": 22,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「鲲鹏核心区域」全探索与隐藏凰迹勘察，且「后天混沌体·破茧蜕变」感悟≥75%后解锁（不灭天功线 第 6 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "kunpeng_core_zone"
    ],
    "requiredExplorationNodes": [
      "node_v2_kpc_hidden_phoenix_trace"
    ]
  },
  "description": "佩戴似哭非笑的青铜鬼脸面具遮掩天机与因果，暴击伤害与身法闪避暴涨。",
  "effectSummary": "暴伤+340% · ATK+290% · 闪避+95% · 命中+210% · 暴击率+5%",
  "bonuses": {
    "critDmgPct": 3.4,
    "atkPct": 2.9,
    "dodgeRatePct": 0.95,
    "hitRatePct": 2.1,
    "critRateFlat": 0.05
  },
  "modId": "perfect_zhetian"
},
  tal_hr_07_wan_hua_tong_zhan: {
  "id": "tal_hr_07_wan_hua_tong_zhan",
  "name": "万化圣诀·化尽敌法",
  "tier": "EX+",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 7,
  "prereqTalentId": "tal_hr_06_gui_mian_wushuang",
  "prereqComprehension": 80,
  "minRealmIndex": 23,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成下界「玄域」全探索且内功达 Lv.75，且「鬼脸面具·似哭非笑」感悟≥80%后解锁（不灭天功线 第 7 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "region_xuan"
    ],
    "requiredSkills": {
      "internalQi": 75
    }
  },
  "description": "化解世间一切秘术与神通威能，将敌方攻势反哺为自身修为与灵力。",
  "effectSummary": "修炼速率+360% · 技能经验+320% · 灵力+290% · DEF+240%",
  "bonuses": {
    "cultivationRatePct": 3.6,
    "skillXpMultPct": 3.2,
    "maxQiPct": 2.9,
    "defPct": 2.4
  },
  "modId": "perfect_zhetian"
},
  tal_hr_08_huanggu_sishi: {
  "id": "tal_hr_08_huanggu_sishi",
  "name": "荒古四世·老体蜕新胎",
  "tier": "EX++",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 8,
  "prereqTalentId": "tal_hr_07_wan_hua_tong_zhan",
  "prereqComprehension": 85,
  "minRealmIndex": 25,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「药州」「兽州」全探索且炼丹达 Lv.80，且「万化圣诀·化尽敌法」感悟≥85%后解锁（不灭天功线 第 8 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "prov_herb_state",
      "prov_beast_state"
    ],
    "requiredSkills": {
      "alchemy": 80
    }
  },
  "description": "四世活出神胎，以旧体孕育新生，气血、攻击与修炼效率同步质变。",
  "effectSummary": "HP+460% · ATK+450% · 修炼速率+420% · 技能经验+380%",
  "bonuses": {
    "maxHpPct": 4.6,
    "atkPct": 4.5,
    "cultivationRatePct": 4.2,
    "skillXpMultPct": 3.8
  },
  "modId": "perfect_zhetian"
},
  tal_hr_09_yinian_huakai: {
  "id": "tal_hr_09_yinian_huakai",
  "name": "一念花开·君临天下",
  "tier": "EX++",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 9,
  "prereqTalentId": "tal_hr_08_huanggu_sishi",
  "prereqComprehension": 85,
  "minRealmIndex": 26,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「仙古遗地·第三层」全探索并击败「天外古王虚影」，且「荒古四世·老体蜕新胎」感悟≥85%后解锁（不灭天功线 第 9 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "xiangu_layer3_inheritance"
    ],
    "requiredDefeatedBosses": [
      "anlan_projection"
    ]
  },
  "description": "一念生万花、花开见仙颜，极致唯美的绝杀领域将暴击伤害与攻击推至顶峰。",
  "effectSummary": "ATK+640% · 暴伤+680% · 命中+480% · 神识+420% · 暴击率+5%",
  "bonuses": {
    "atkPct": 6.4,
    "critDmgPct": 6.8,
    "hitRatePct": 4.8,
    "spiritSensePct": 4.2,
    "critRateFlat": 0.05
  },
  "modId": "perfect_zhetian"
},
  tal_hr_10_bumie_shentai: {
  "id": "tal_hr_10_bumie_shentai",
  "name": "不灭神胎·大道宝瓶",
  "tier": "EX+++",
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 10,
  "prereqTalentId": "tal_hr_09_yinian_huakai",
  "prereqComprehension": 92,
  "minRealmIndex": 27,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「仙古遗地·核心遗迹」全探索并击败「鸿帝」「羽帝」，且「一念花开·君临天下」感悟≥92%后解锁（不灭天功线 第 10 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "xiangu_layer4_core"
    ],
    "requiredDefeatedBosses": [
      "special_boss_hongdi",
      "special_boss_yudi"
    ]
  },
  "description": "大道宝瓶镇压混沌本源，褪去吞天魔性，步入纯阳不灭的无上仙胎之境。",
  "effectSummary": "ATK+860% · 修炼速率+880% · 暴伤+820% · HP+640% · 技能经验+580%",
  "bonuses": {
    "atkPct": 8.6,
    "cultivationRatePct": 8.8,
    "critDmgPct": 8.2,
    "maxHpPct": 6.4,
    "skillXpMultPct": 5.8
  },
  "modId": "perfect_zhetian"
},
  tal_hr_11_xiandao_bumietiangong: {
  "id": "tal_hr_11_xiandao_bumietiangong",
  "name": "仙道·不灭天功",
  "tier": "UEX",
  "unique": true,
  "chainGroup": "bumie_tiangong_chain",
  "chainOrder": 11,
  "prereqTalentId": "tal_hr_10_bumie_shentai",
  "prereqComprehension": 100,
  "minRealmIndex": 28,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「仙古核心遗迹」与「天神书院外山」全探索、击败「狠人大帝」与「花粉帝」，且「不灭神胎·大道宝瓶」感悟≥100%后觉醒（唯一）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "xiangu_layer4_core",
      "upper_celestial_academy"
    ],
    "requiredDefeatedBosses": [
      "special_boss_ruthless_empress",
      "special_boss_pollen_empress"
    ]
  },
  "description": "狠人大帝于红尘九世尽头蜕去魔功外衣、融汇万化圣诀与一念花开的至高仙道功法：吞纳万法化己用，极速修炼与极致暴击斩杀双巅。克制高血量长线首领与多段法修；被高抗暴减伤与极致先手封禁流克制。",
  "effectSummary": "ATK+1480% · 暴伤+1520% · 修炼速率+1350% · 技能经验+1150% · HP+820% · 命中+750% · 闪避+120% · 暴击率+10%",
  "bonuses": {
    "atkPct": 14.8,
    "critDmgPct": 15.2,
    "cultivationRatePct": 13.5,
    "skillXpMultPct": 11.5,
    "maxHpPct": 8.2,
    "hitRatePct": 7.5,
    "dodgeRatePct": 1.2,
    "critRateFlat": 0.1
  },
  "modId": "perfect_zhetian"
},
  // === wushi_chain (11阶: R -> UEX) ===
  tal_ws_01_daotai_chuxian: {
  "id": "tal_ws_01_daotai_chuxian",
  "name": "先天道胎·近道通灵",
  "tier": "R",
  "chainGroup": "wushi_chain",
  "chainOrder": 1,
  "minRealmIndex": 10,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成【古迹探索】序章「赤焰山脉·古铜器残片异象」勘察后觉醒（仙道无始线 第 1 阶）",
  "unlockGate": {
    "requiredExplorationNodes": [
      "node_v1_prologue_relic"
    ]
  },
  "description": "承西皇母先天道胎血脉，天生亲和天地大道，神识与灵力远超同阶。",
  "effectSummary": "神识+22% · 灵力+20% · DEF+16%",
  "bonuses": {
    "spiritSensePct": 0.22,
    "maxQiPct": 0.2,
    "defPct": 0.16
  },
  "modId": "perfect_zhetian"
},
  tal_ws_02_xihuang_xinjing: {
  "id": "tal_ws_02_xihuang_xinjing",
  "name": "西皇经·瑶池道纹",
  "tier": "SR",
  "chainGroup": "wushi_chain",
  "chainOrder": 2,
  "prereqTalentId": "tal_ws_01_daotai_chuxian",
  "prereqComprehension": 60,
  "minRealmIndex": 13,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「石村」全探索且护体防御达 Lv.25，且「先天道胎·近道通灵」感悟≥60%后解锁（仙道无始线 第 2 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "stone_village"
    ],
    "requiredSkills": {
      "defense": 25
    }
  },
  "description": "研习西皇母无上帝经，以瑶池仙纹稳固道基与护体屏障。",
  "effectSummary": "DEF+36% · HP+32% · 灵力+28% · 神识+24%",
  "bonuses": {
    "defPct": 0.36,
    "maxHpPct": 0.32,
    "maxQiPct": 0.28,
    "spiritSensePct": 0.24
  },
  "modId": "perfect_zhetian"
},
  tal_ws_03_shengti_daotai: {
  "id": "tal_ws_03_shengti_daotai",
  "name": "先天圣体道胎·双脉合璧",
  "tier": "SSR",
  "chainGroup": "wushi_chain",
  "chainOrder": 3,
  "prereqTalentId": "tal_ws_02_xihuang_xinjing",
  "prereqComprehension": 65,
  "minRealmIndex": 16,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「大荒深处」全探索且护体防御达 Lv.40，且「西皇经·瑶池道纹」感悟≥65%后解锁（仙道无始线 第 3 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "great_wilderness"
    ],
    "requiredSkills": {
      "defense": 40
    }
  },
  "description": "荒古圣体与先天道胎完美融合，肉身与神魂再无任何短板。",
  "effectSummary": "DEF+82% · HP+80% · ATK+72% · 灵力+56%",
  "bonuses": {
    "defPct": 0.82,
    "maxHpPct": 0.8,
    "atkPct": 0.72,
    "maxQiPct": 0.56
  },
  "modId": "perfect_zhetian"
},
  tal_ws_04_wushi_zhongyin: {
  "id": "tal_ws_04_wushi_zhongyin",
  "name": "无始钟胚·仙泪绿金",
  "tier": "UR",
  "chainGroup": "wushi_chain",
  "chainOrder": 4,
  "prereqTalentId": "tal_ws_03_shengti_daotai",
  "prereqComprehension": 70,
  "minRealmIndex": 18,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「百断山」全探索与五行封印解谜，且「先天圣体道胎·双脉合璧」感悟≥70%后解锁（仙道无始线 第 4 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "baiduan_mountain"
    ],
    "requiredPuzzles": [
      "puz_bd_five_elements_seal"
    ]
  },
  "description": "以混沌石与仙泪绿金铸造本命钟胚，钟鸣一响震慑敌魂、稳固防线。",
  "effectSummary": "DEF+145% · 神识+135% · HP+120% · 命中+90%",
  "bonuses": {
    "defPct": 1.45,
    "spiritSensePct": 1.35,
    "maxHpPct": 1.2,
    "hitRatePct": 0.9
  },
  "modId": "perfect_zhetian"
},
  tal_ws_05_zishan_daowen: {
  "id": "tal_ws_05_zishan_daowen",
  "name": "紫山古阵·封天锁地",
  "tier": "EX",
  "chainGroup": "wushi_chain",
  "chainOrder": 5,
  "prereqTalentId": "tal_ws_04_wushi_zhongyin",
  "prereqComprehension": 75,
  "minRealmIndex": 20,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「鲲鹏外巢」全探索且护体防御达 Lv.65，且「无始钟胚·仙泪绿金」感悟≥75%后解锁（仙道无始线 第 5 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "kunpeng_outer_nest"
    ],
    "requiredSkills": {
      "defense": 65
    }
  },
  "description": "于紫山刻下万古无敌杀阵，大幅强化防御、命中与神识全域压制。",
  "effectSummary": "DEF+215% · 神识+185% · 命中+160% · ATK+130%",
  "bonuses": {
    "defPct": 2.15,
    "spiritSensePct": 1.85,
    "hitRatePct": 1.6,
    "atkPct": 1.3
  },
  "modId": "perfect_zhetian"
},
  tal_ws_06_shijian_ningzhi: {
  "id": "tal_ws_06_shijian_ningzhi",
  "name": "时间秘术·光阴凝滞",
  "tier": "EX+",
  "chainGroup": "wushi_chain",
  "chainOrder": 6,
  "prereqTalentId": "tal_ws_05_zishan_daowen",
  "prereqComprehension": 75,
  "minRealmIndex": 22,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「鲲鹏核心区域」全探索且身法达 Lv.70，且「紫山古阵·封天锁地」感悟≥75%后解锁（仙道无始线 第 6 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "kunpeng_core_zone"
    ],
    "requiredSkills": {
      "footwork": 70
    }
  },
  "description": "初步执掌时间法则，延缓敌方攻势，显著提升闪避与先手命中压制。",
  "effectSummary": "闪避+110% · 命中+280% · 神识+310% · DEF+280%",
  "bonuses": {
    "dodgeRatePct": 1.1,
    "hitRatePct": 2.8,
    "spiritSensePct": 3.1,
    "defPct": 2.8
  },
  "modId": "perfect_zhetian"
},
  tal_ws_07_kongjian_duanliu: {
  "id": "tal_ws_07_kongjian_duanliu",
  "name": "空间禁锢·虚空大挪移",
  "tier": "EX+",
  "chainGroup": "wushi_chain",
  "chainOrder": 7,
  "prereqTalentId": "tal_ws_06_shijian_ningzhi",
  "prereqComprehension": 80,
  "minRealmIndex": 23,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成下界「玄域」全探索并勘破上界之门线索，且「时间秘术·光阴凝滞」感悟≥80%后解锁（仙道无始线 第 7 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "region_xuan"
    ],
    "requiredClues": [
      "clue_r3_xuan_upper_gate"
    ]
  },
  "description": "融汇空间大道，令敌方位移与闪避失效，攻守转换滴水不漏。",
  "effectSummary": "命中+350% · ATK+320% · DEF+310% · 灵力+260%",
  "bonuses": {
    "hitRatePct": 3.5,
    "atkPct": 3.2,
    "defPct": 3.1,
    "maxQiPct": 2.6
  },
  "modId": "perfect_zhetian"
},
  tal_ws_08_wushi_shuying: {
  "id": "tal_ws_08_wushi_shuying",
  "name": "无始术·逆转时空印",
  "tier": "EX++",
  "chainGroup": "wushi_chain",
  "chainOrder": 8,
  "prereqTalentId": "tal_ws_07_kongjian_duanliu",
  "prereqComprehension": 85,
  "minRealmIndex": 25,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「药州」「兽州」全探索且护体防御达 Lv.85，且「空间禁锢·虚空大挪移」感悟≥85%后解锁（仙道无始线 第 8 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "prov_herb_state",
      "prov_beast_state"
    ],
    "requiredSkills": {
      "defense": 85
    }
  },
  "description": "施展无始终极秘术，以时空道印反弹敌方杀招并重创敌方元神。",
  "effectSummary": "ATK+480% · DEF+460% · 神识+420% · 暴伤+380%",
  "bonuses": {
    "atkPct": 4.8,
    "defPct": 4.6,
    "spiritSensePct": 4.2,
    "critDmgPct": 3.8
  },
  "modId": "perfect_zhetian"
},
  tal_ws_09_zhongbo_mie_di: {
  "id": "tal_ws_09_zhongbo_mie_di",
  "name": "无始钟鸣·镇压禁区",
  "tier": "EX++",
  "chainGroup": "wushi_chain",
  "chainOrder": 9,
  "prereqTalentId": "tal_ws_08_wushi_shuying",
  "prereqComprehension": 85,
  "minRealmIndex": 26,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「仙古遗地·第三层」全探索并勘破古战碑，且「无始术·逆转时空印」感悟≥85%后解锁（仙道无始线 第 9 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "xiangu_layer3_inheritance"
    ],
    "requiredClues": [
      "clue_xiangu_war_stele"
    ]
  },
  "description": "钟波所至时间静止、星辰化粉，专克一切禁区至尊与时间诡异。",
  "effectSummary": "DEF+620% · HP+580% · ATK+540% · 命中+460% · 闪避+110%",
  "bonuses": {
    "defPct": 6.2,
    "maxHpPct": 5.8,
    "atkPct": 5.4,
    "hitRatePct": 4.6,
    "dodgeRatePct": 1.1
  },
  "modId": "perfect_zhetian"
},
  tal_ws_10_xianlu_beiyin: {
  "id": "tal_ws_10_xianlu_beiyin",
  "name": "仙路尽头·背对众生",
  "tier": "EX+++",
  "chainGroup": "wushi_chain",
  "chainOrder": 10,
  "prereqTalentId": "tal_ws_09_zhongbo_mie_di",
  "prereqComprehension": 92,
  "minRealmIndex": 27,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「仙古遗地·核心遗迹」全探索并击败「苍帝」「羽帝」，且「无始钟鸣·镇压禁区」感悟≥92%后解锁（仙道无始线 第 10 阶）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "xiangu_layer4_core"
    ],
    "requiredDefeatedBosses": [
      "special_boss_cangdi",
      "special_boss_yudi"
    ]
  },
  "description": "一人背对众生镇守奇异世界与仙路裂缝，万法不侵、全维抗压至极。",
  "effectSummary": "DEF+940% · HP+860% · 神识+820% · 灵力+680% · ATK+580%",
  "bonuses": {
    "defPct": 9.4,
    "maxHpPct": 8.6,
    "spiritSensePct": 8.2,
    "maxQiPct": 6.8,
    "atkPct": 5.8
  },
  "modId": "perfect_zhetian"
},
  tal_ws_11_xiandao_wushijing: {
  "id": "tal_ws_11_xiandao_wushijing",
  "name": "仙道·无始经",
  "tier": "UEX",
  "unique": true,
  "chainGroup": "wushi_chain",
  "chainOrder": 11,
  "prereqTalentId": "tal_ws_10_xianlu_beiyin",
  "prereqComprehension": 100,
  "minRealmIndex": 28,
  "obtainMode": "exploration_unlock",
  "unlockSource": "完成「仙古核心遗迹」与「天神书院外山」全探索、击败「无始大帝」与「屠夫」，且「仙路尽头·背对众生」感悟≥100%后觉醒（唯一）",
  "unlockGate": {
    "requiredMapAllExploration": [
      "xiangu_layer4_core",
      "upper_celestial_academy"
    ],
    "requiredDefeatedBosses": [
      "special_boss_wushi_emperor",
      "special_boss_butcher"
    ]
  },
  "description": "无始大帝于仙路尽头悟出的先天圣体道胎终极仙经：时空双绝、钟镇万古，极致防御、神识、闪避与精准镇杀融为一体。克制高闪避刺客、时空投影与禁区至尊；被纯粹无视防御的极致蛮力碾压克制。",
  "effectSummary": "DEF+1450% · HP+1200% · 神识+1250% · 灵力+1050% · 命中+1050% · ATK+980% · 闪避+150% · 暴击率+6%",
  "bonuses": {
    "defPct": 14.5,
    "maxHpPct": 12.0,
    "spiritSensePct": 12.5,
    "maxQiPct": 10.5,
    "hitRatePct": 10.5,
    "atkPct": 9.8,
    "dodgeRatePct": 1.5,
    "critRateFlat": 0.06
  },
  "modId": "perfect_zhetian"
},
};
