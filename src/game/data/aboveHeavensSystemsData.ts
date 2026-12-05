import {
  AchievementDefinition,
  ModPackId,
  V11CorruptionTierId,
  V11PurifyMethodId,
  V11SourceRefinementId,
  XiAnomalyStrategy,
  XiAnomalyType,
  XiCivilizationKey,
  XiRelicCategory,
} from '../types';

/**
 * Volume 11《上苍之上·诡异源头》Systems & Calibration Constants
 * - Strictly preserves the 30-realm progression (27=仙王, 28=准仙帝, 29=仙帝)
 * - Anchored on regular Immortal King Sample A:
 *   HP 1.89e13 | ATK 2.65e12 | DEF 1.30e12 | CombatPower 1.66e13
 * - Canon boundary: Local sealing of original「源头映照之灵」only;
 *   NEVER challenges, kills, or rewrites canon ultimate true bodies.
 */

export const V11_SAFE_HUB_MAP_ID = 'v11_above_sanctuary_anchor';
export const XI_M17_MAP_ID = 'xi_m17_ultimate_forbidden_periphery';
export const V11_FINAL_BOSS_ID = 'v11_boss_source_reflection';
export const V11_HIDDEN_BOSS_ID = 'v11_boss_beginningless_shadow';
export const XI_PROJECTION_BOSS_ID = 'boss_xi_plateau_nameless_projection';
export const XI_COORDINATE_RESULT_ID = 'result_xi_e16_weird_plateau_coordinates';

export interface V11KeyEventDef {
  id: string;
  code: string;
  chapter: 1 | 2 | 3 | 4 | 5;
  title: string;
  outcomeSummary: string;
  plotFlag: string;
  linkedQuestId: string;
  canonBoundaryNote?: string;
}

export const VOLUME11_KEY_EVENTS: readonly V11KeyEventDef[] = [
  {
    id: 'XI-E01',
    code: 'XI-E01',
    chapter: 1,
    title: '拾烬盟初识',
    outcomeSummary: '与拾烬盟沈砚建立长期探索合作，稳固白玉锚界台与余烬荒原外围哨点。',
    plotFlag: 'flag_xi_e01_ash_alliance',
    linkedQuestId: 'q_v11_ch1_01_enter_ember',
  },
  {
    id: 'XI-E02',
    code: 'XI-E02',
    chapter: 1,
    title: '余烬之下',
    outcomeSummary: '宁微汇总第一层证据完成《余烬之后》档案，确认上苍外围异常早于已知灾变。',
    plotFlag: 'flag_xi_e02_beneath_embers',
    linkedQuestId: 'q_v11_ch1_05_beneath_embers',
  },
  {
    id: 'XI-E03',
    code: 'XI-E03',
    chapter: 1,
    title: '帝落遗痕',
    outcomeSummary: '公输朔在古殿遗迹外围发现远古封存结构与帝落时期遗痕线索。',
    plotFlag: 'flag_xi_e03_emperor_fall_traces',
    linkedQuestId: 'q_v11_ch1_04_ancient_palace',
    canonBoundaryNote: '仅记录接引古殿关联历史外围痕迹，不可冒充或挑战帝落真身。',
  },
  {
    id: 'XI-E04',
    code: 'XI-E04',
    chapter: 2,
    title: '五文明遗产',
    outcomeSummary: '于失落天城确认炼器、阵法、修行、生命、观测五大古老文明独立研究方向。',
    plotFlag: 'flag_xi_e04_five_civilizations',
    linkedQuestId: 'q_v11_ch2_01_lost_sky_city',
  },
  {
    id: 'XI-E05',
    code: 'XI-E05',
    chapter: 2,
    title: '文明断层',
    outcomeSummary: '汇总五文明年代记录，证实五大古文明并非同时衰退，历史曾遭多次人为断代。',
    plotFlag: 'flag_xi_e05_civilization_gap',
    linkedQuestId: 'q_v11_ch2_05_lost_contact',
  },
  {
    id: 'XI-E06',
    code: 'XI-E06',
    chapter: 2,
    title: '相似的异常',
    outcomeSummary: '在古老祭坛对照跨文明残留读数，确立超越单一灾变的跨区异常原型。',
    plotFlag: 'flag_xi_e06_similar_anomalies',
    linkedQuestId: 'q_v11_ch2_06_ancient_altar',
  },
  {
    id: 'XI-E07',
    code: 'XI-E07',
    chapter: 3,
    title: '界海巨头现身',
    outcomeSummary: '屠夫、养鸡的、卖假药的三位仙王巨头提供阶段性历史见证，澄清黑暗大战断代。',
    plotFlag: 'flag_xi_e07_sea_triad_witness',
    linkedQuestId: 'q_v11_ch3_05_history_confusion',
    canonBoundaryNote: '原著巨头仅提供历史见证与阶段性出现，玩家不替代柳神、小塔迎战羽帝。',
  },
  {
    id: 'XI-E08',
    code: 'XI-E08',
    chapter: 3,
    title: '黑暗战争真相',
    outcomeSummary: '对照黑雾边境与万骨战原遗骸，确立黑暗侵蚀与诡异本源的独立层级差异。',
    plotFlag: 'flag_xi_e08_dark_war_truth',
    linkedQuestId: 'q_v11_ch3_05_history_confusion',
  },
  {
    id: 'XI-E09',
    code: 'XI-E09',
    chapter: 3,
    title: '尸骸仙帝记录',
    outcomeSummary: '于永寂深谷梳理灭世老人与黑暗准仙帝史录，确认尸骸仙帝为界海黑暗动乱直接枢纽。',
    plotFlag: 'flag_xi_e09_corpse_emperor_record',
    linkedQuestId: 'q_v11_ch3_06_eternal_silence',
    canonBoundaryNote: '仅保留石昊平定黑暗枢纽之原著史实，不代替石昊决战亦不挑战尸骸仙帝本体。',
  },
  {
    id: 'XI-E10',
    code: 'XI-E10',
    chapter: 4,
    title: '彼岸观测遗迹',
    outcomeSummary: '跨越永寂深谷进入彼岸荒域，确认古代存在跨纪元长基线观测活动。',
    plotFlag: 'flag_xi_e10_beyond_observation_relics',
    linkedQuestId: 'q_v11_ch4_02_beyond_relics',
  },
  {
    id: 'XI-E11',
    code: 'XI-E11',
    chapter: 4,
    title: '三帝观测遗产',
    outcomeSummary: '恢复叶凡发起、狠人大帝与无始大帝共同参与的古代观测遗产与研究方法。',
    plotFlag: 'flag_xi_e11_three_emperors_legacy',
    linkedQuestId: 'q_v11_ch4_05_divided_history',
    canonBoundaryNote: '叶凡、狠人大帝、无始大帝真身不作为常驻授业 NPC，仅传承观测设施与史料。',
  },
  {
    id: 'XI-E12',
    code: 'XI-E12',
    chapter: 4,
    title: '花粉帝遗留',
    outcomeSummary: '于彼岸之外确认花粉帝曾杀向诡异高原并陨落于高原之外的客观历史记录。',
    plotFlag: 'flag_xi_e12_pollen_empress_legacy',
    linkedQuestId: 'q_v11_ch4_06_beyond_observation',
    canonBoundaryNote: '仅通过外围档案见证花粉帝过往，绝不改写历史结局或开放本体交战。',
  },
  {
    id: 'XI-E13',
    code: 'XI-E13',
    chapter: 5,
    title: '历史总考',
    outcomeSummary: '宁微汇总前四篇关键线索与档案，完成终局四前置之一【历史总考】。',
    plotFlag: 'flag_xi_e13_grand_history_audit',
    linkedQuestId: 'q_v11_ch5_02_gather_history',
  },
  {
    id: 'XI-E14',
    code: 'XI-E14',
    chapter: 5,
    title: '观测体系恢复',
    outcomeSummary: '公输朔依三帝观测遗产重启主观测中枢，完成终局四前置之三【古代观测设施恢复】。',
    plotFlag: 'flag_xi_e14_observation_restored',
    linkedQuestId: 'q_v11_ch5_04_observation_system',
  },
  {
    id: 'XI-E15',
    code: 'XI-E15',
    chapter: 5,
    title: '始祖投影降临',
    outcomeSummary: '观测体系满载启动，【高原始祖·无名投影】于源头回响之地外围显现。',
    plotFlag: 'flag_xi_e15_projection_descended',
    linkedQuestId: 'q_v11_ch5_07_plateau_echo',
    canonBoundaryNote: '终局挑战严格限定为高原始祖投影，绝非十大始祖本体。',
  },
  {
    id: 'XI-E16',
    code: 'XI-E16',
    chapter: 5,
    title: '高原坐标显现',
    outcomeSummary: '击退源头终局投影，强行测绘并显现诡异高原坐标，第十一卷主线圆满完结！',
    plotFlag: 'flag_xi_e16_plateau_coords_manifested',
    linkedQuestId: 'q_v11_ch5_08_source_coordinates',
    canonBoundaryNote: '获得高原坐标不等于进入诡异高原；aboveHeavensSealed 与 ultimateCoreDeepSealed 保持封印。',
  },
];

export const V11_SAMPLE_A_ANCHOR = {
  label: '常规仙王样本 A（30境·仙王境基准）',
  hp: 1.89e13,
  atk: 2.65e12,
  def: 1.3e12,
  combatPower: 1.66e13,
} as const;

export const V11_CORRUPTION_CRITICAL_THRESHOLD = 80;
export const V11_CORRUPTION_RETREAT_RETAINED = 68; // Decision 4A: retain elevated corruption after safe retreat to encourage purification loop
export const V11_CORRUPTION_RESIST_CAP = 0.5;      // 50% hard cap
export const V11_SAFE_HUB_RECOVERY_PER_MIN = 3.0;  // Gentle natural recovery while resting in V11 safe hub

export interface V11CorruptionTierDef {
  id: V11CorruptionTierId;
  label: string;
  min: number;
  max: number;
  /** Combat output & defense multiplier while inside V11 maps */
  combatMult: number;
  /** Extra damage taken multiplier from V11 weird entities */
  damageTakenMult: number;
  colorClass: string;
  summary: string;
}

export const V11_CORRUPTION_TIERS: V11CorruptionTierDef[] = [
  {
    id: 'clear',
    label: '清明',
    min: 0,
    max: 19.999,
    combatMult: 1.0,
    damageTakenMult: 1.0,
    colorClass: 'text-[#67B996]',
    summary: '道心澄澈，诡异源雾难以近身，全属性发挥 100%。',
  },
  {
    id: 'mild',
    label: '微染',
    min: 20,
    max: 39.999,
    combatMult: 0.94,
    damageTakenMult: 1.08,
    colorClass: 'text-[#E2C896]',
    summary: '表层法则略受灰雾沾染，上苍战力 -6%，受诡异伤害 +8%。',
  },
  {
    id: 'tainted',
    label: '侵染',
    min: 40,
    max: 59.999,
    combatMult: 0.85,
    damageTakenMult: 1.18,
    colorClass: 'text-[#E0A96D]',
    summary: '源质气息浸入经脉，上苍战力 -15%，受诡异伤害 +18%，建议回港净化。',
  },
  {
    id: 'deep',
    label: '深染',
    min: 60,
    max: 79.999,
    combatMult: 0.72,
    damageTakenMult: 1.35,
    colorClass: 'text-[#E07A68]',
    summary: '元神承受剧烈蚀压，上苍战力 -28%，受诡异伤害 +35%，逼近 80 临界安全撤离线！',
  },
  {
    id: 'imbalanced',
    label: '失衡',
    min: 80,
    max: 100,
    combatMult: 0.55,
    damageTakenMult: 1.6,
    colorClass: 'text-[#D45E4B]',
    summary: '达到 80 临界失衡线，守护法阵自动将你安全撤回【上苍·白玉锚界台】（无损保留全部物品与进度）。',
  },
];

export interface V11PurifyMethodDef {
  id: V11PurifyMethodId;
  name: string;
  reduceAmount: number;
  requireSafeHub: boolean;
  costEssence: number;
  costItems: { itemId: string; count: number }[];
  description: string;
}

export const V11_PURIFY_METHODS: V11PurifyMethodDef[] = [
  {
    id: 'sanctuary_meditation',
    name: '白玉锚台静心吐纳',
    reduceAmount: 22,
    requireSafeHub: true,
    costEssence: 0,
    costItems: [],
    description: '在【上苍·白玉锚界台】借助净世道火调息，免费驱散 22 点上苍侵蚀值。',
  },
  {
    id: 'source_dew_elixir',
    name: '服食清源净心露',
    reduceAmount: 40,
    requireSafeHub: false,
    costEssence: 0,
    costItems: [{ itemId: 'pill_v11_clear_source_dew', count: 1 }],
    description: '随时服食工坊炼制的【清源净心露】，立即清除 40 点上苍侵蚀值。',
  },
  {
    id: 'seal_lantern_ritual',
    name: '镇源古灯深度净坛',
    reduceAmount: 100,
    requireSafeHub: true,
    costEssence: 45,
    costItems: [{ itemId: 'mat_v11_pure_jade_ash', count: 2 }],
    description: '点燃镇源古灯彻底洗涤元神，将上苍侵蚀值直接清零（0）。',
  },
];

export interface V11SourceRefinementDef {
  id: V11SourceRefinementId;
  name: string;
  subtitle: string;
  maxLevel: number;
  costItemId: string;
  costPerLevel: number;
  costEssencePerLevel: number;
  /** Per-level passive effect (strictly zeroed when Mod OFF) */
  atkPctPerLv: number;
  defPctPerLv: number;
  hpPctPerLv: number;
  corruptionResistPerLv: number;
  weirdDmgPctPerLv: number;
  description: string;
}

export const V11_SOURCE_REFINEMENT_PATHS: V11SourceRefinementDef[] = [
  {
    id: 'dao_heart_tempering',
    name: '道心映清明',
    subtitle: '元神抗蚀 · 防线根基',
    maxLevel: 10,
    costItemId: 'mat_v11_pure_jade_ash',
    costPerLevel: 2,
    costEssencePerLevel: 30,
    atkPctPerLv: 0.008,
    defPctPerLv: 0.015,
    hpPctPerLv: 0.018,
    corruptionResistPerLv: 0.02,
    weirdDmgPctPerLv: 0.005,
    description: '以白玉净灰淬炼元神道心，每级提升 2% 上苍侵蚀抗性与 1.8% 气血底蕴。',
  },
  {
    id: 'source_vein_forging',
    name: '源脉重铸',
    subtitle: '仙王肉身 · 高阶承载',
    maxLevel: 10,
    costItemId: 'mat_v11_sky_gold_grain',
    costPerLevel: 2,
    costEssencePerLevel: 35,
    atkPctPerLv: 0.015,
    defPctPerLv: 0.016,
    hpPctPerLv: 0.022,
    corruptionResistPerLv: 0.008,
    weirdDmgPctPerLv: 0.008,
    description: '熔炼上苍天金砂温养肉身道脉，稳步拔高仙王级攻防与气血承载。',
  },
  {
    id: 'weird_bane_comprehension',
    name: '破诡真意',
    subtitle: '克制诡异 · 破盾增伤',
    maxLevel: 10,
    costItemId: 'mat_v11_weird_mist_crystal',
    costPerLevel: 2,
    costEssencePerLevel: 40,
    atkPctPerLv: 0.016,
    defPctPerLv: 0.008,
    hpPctPerLv: 0.012,
    corruptionResistPerLv: 0.005,
    weirdDmgPctPerLv: 0.02,
    description: '逆向解析诡异源雾结晶规律，每级对上苍诡异生灵提供 +2.0% 破诡增伤基础。',
  },
  {
    id: 'origin_barrier_array',
    name: '万界净障阵',
    subtitle: '环境隔离 · 稳守减蚀',
    maxLevel: 10,
    costItemId: 'mat_v11_origin_rune_plate',
    costPerLevel: 2,
    costEssencePerLevel: 40,
    atkPctPerLv: 0.008,
    defPctPerLv: 0.02,
    hpPctPerLv: 0.018,
    corruptionResistPerLv: 0.022,
    weirdDmgPctPerLv: 0.006,
    description: '铭刻随身护道阵纹，每级提升 2.2% 侵蚀抗性与 2.0% 防御底蕴。',
  },
  {
    id: 'seal_inscription_mastery',
    name: '封源帝纹录',
    subtitle: '封印真解 · 终局克制',
    maxLevel: 10,
    costItemId: 'mat_v11_seal_core_shard',
    costPerLevel: 1,
    costEssencePerLevel: 55,
    atkPctPerLv: 0.018,
    defPctPerLv: 0.016,
    hpPctPerLv: 0.015,
    corruptionResistPerLv: 0.012,
    weirdDmgPctPerLv: 0.016,
    description: '参悟历代先驱遗留的局部封印铭文，稳健强化对多阶段诡异首领的克制力。',
  },
];

export interface V11RegionPurificationDef {
  mapId: string;
  regionName: string;
  order: number;
  baseRatePerMin: number;
  costItemId: string;
  costPerStep: number;
  stepGain: number; // +25 per step (4 steps = 100%)
  rewardEssencePerStep: number;
  unlocksNextMapId?: string;
  grantsPlotFlagAt100: string;
}

export const V11_REGION_PURIFICATIONS: V11RegionPurificationDef[] = [
  {
    mapId: 'xi_m01_ember_wasteland',
    regionName: 'XI-M01 余烬荒原',
    order: 1,
    baseRatePerMin: 0.6,
    costItemId: 'mat_v11_pure_jade_ash',
    costPerStep: 2,
    stepGain: 25,
    rewardEssencePerStep: 35,
    unlocksNextMapId: 'xi_m02_crimson_coast',
    grantsPlotFlagAt100: 'flag_v11_purified_outer_mist',
  },
  {
    mapId: 'xi_m02_crimson_coast',
    regionName: 'XI-M02 血色海岸',
    order: 2,
    baseRatePerMin: 0.9,
    costItemId: 'mat_v11_pure_jade_ash',
    costPerStep: 3,
    stepGain: 25,
    rewardEssencePerStep: 45,
    unlocksNextMapId: 'xi_m04_fractured_stone_plain',
    grantsPlotFlagAt100: 'flag_v11_purified_broken_sky',
  },
  {
    mapId: 'xi_m04_fractured_stone_plain',
    regionName: 'XI-M04 断界石原',
    order: 3,
    baseRatePerMin: 1.1,
    costItemId: 'mat_v11_sky_gold_grain',
    costPerStep: 2,
    stepGain: 25,
    rewardEssencePerStep: 55,
    unlocksNextMapId: 'xi_m05_lost_sky_city',
    grantsPlotFlagAt100: 'flag_v11_purified_ashen_river',
  },
  {
    mapId: 'xi_m05_lost_sky_city',
    regionName: 'XI-M05 失落天城',
    order: 4,
    baseRatePerMin: 1.5,
    costItemId: 'mat_v11_sky_gold_grain',
    costPerStep: 3,
    stepGain: 25,
    rewardEssencePerStep: 65,
    unlocksNextMapId: 'xi_m09_ancient_altar',
    grantsPlotFlagAt100: 'flag_v11_purified_fallen_banner',
  },
  {
    mapId: 'xi_m09_ancient_altar',
    regionName: 'XI-M09 古老祭坛',
    order: 5,
    baseRatePerMin: 2.4,
    costItemId: 'mat_v11_weird_mist_crystal',
    costPerStep: 2,
    stepGain: 25,
    rewardEssencePerStep: 75,
    unlocksNextMapId: 'xi_m10_broken_heaven_battlefield',
    grantsPlotFlagAt100: 'flag_v11_purified_mirror_rift',
  },
  {
    mapId: 'xi_m10_broken_heaven_battlefield',
    regionName: 'XI-M10 断天古战场',
    order: 6,
    baseRatePerMin: 2.8,
    costItemId: 'mat_v11_weird_mist_crystal',
    costPerStep: 3,
    stepGain: 25,
    rewardEssencePerStep: 85,
    unlocksNextMapId: 'xi_m13_eternal_silence_valley',
    grantsPlotFlagAt100: 'flag_v11_purified_eerie_stele',
  },
  {
    mapId: 'xi_m13_eternal_silence_valley',
    regionName: 'XI-M13 永寂深谷',
    order: 7,
    baseRatePerMin: 3.6,
    costItemId: 'mat_v11_origin_rune_plate',
    costPerStep: 2,
    stepGain: 25,
    rewardEssencePerStep: 95,
    unlocksNextMapId: 'xi_m15_endless_ferry',
    grantsPlotFlagAt100: 'flag_v11_purified_pale_fire',
  },
  {
    mapId: 'xi_m15_endless_ferry',
    regionName: 'XI-M15 无尽古渡',
    order: 8,
    baseRatePerMin: 4.4,
    costItemId: 'mat_v11_origin_rune_plate',
    costPerStep: 3,
    stepGain: 25,
    rewardEssencePerStep: 110,
    unlocksNextMapId: 'xi_m16_source_echo_land',
    grantsPlotFlagAt100: 'flag_v11_purified_source_corridor',
  },
  {
    mapId: 'xi_m16_source_echo_land',
    regionName: 'XI-M16 源头回响之地',
    order: 9,
    baseRatePerMin: 4.8,
    costItemId: 'mat_v11_seal_core_shard',
    costPerStep: 2,
    stepGain: 25,
    rewardEssencePerStep: 130,
    grantsPlotFlagAt100: 'flag_v11_purified_reflection_domain',
  },
];

export interface V11SourceNodeDef {
  id: string;
  mapId: string;
  title: string;
  category: 'origin_trace' | 'pioneer_relic' | 'gap_clue';
  requiredPurificationMin: number;
  rewardEssence: number;
  rewardItemId: string;
  rewardItemCount: number;
  grantsPlotFlag: string;
  narrative: string;
}

export const V11_SOURCE_NODES: V11SourceNodeDef[] = [
  {
    id: 'v11_node_jade_beacon',
    mapId: 'xi_m01_ember_wasteland',
    title: '白玉界标残柱',
    category: 'pioneer_relic',
    requiredPurificationMin: 0,
    rewardEssence: 40,
    rewardItemId: 'mat_v11_pure_jade_ash',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_jade_beacon',
    narrative: '余烬荒原边缘矗立着一座半塌的白玉锚柱，铭文记载了先驱者首次测绘上苍外沿灰雾流速的刻度。',
  },
  {
    id: 'v11_node_sky_scar',
    mapId: 'xi_m02_crimson_coast',
    title: '碎穹剑痕古碑',
    category: 'origin_trace',
    requiredPurificationMin: 25,
    rewardEssence: 50,
    rewardItemId: 'mat_v11_sky_gold_grain',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_sky_scar',
    narrative: '一道纵贯血色海岸悬崖的古剑劈痕至今残留清明剑意，阻隔了数万里诡异灰雾的蔓延。',
  },
  {
    id: 'v11_node_ashen_ferry',
    mapId: 'xi_m04_fractured_stone_plain',
    title: '断界古碑灯盏',
    category: 'pioneer_relic',
    requiredPurificationMin: 25,
    rewardEssence: 60,
    rewardItemId: 'pill_v11_clear_source_dew',
    rewardItemCount: 2,
    grantsPlotFlag: 'flag_v11_node_ashen_ferry',
    narrative: '断界石原裂隙边封存着不灭净火残薪，揭示了借助阵法稳固与药露驱散双线抗蚀的法门。',
  },
  {
    id: 'v11_node_banner_oath',
    mapId: 'xi_m05_lost_sky_city',
    title: '天城先驱誓碑',
    category: 'pioneer_relic',
    requiredPurificationMin: 25,
    rewardEssence: 70,
    rewardItemId: 'mat_v11_weird_mist_crystal',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_banner_oath',
    narrative: '失落天城废墟下埋藏着先驱探索手记：源头不可直面强攻，唯有以局部封印与观测系统解析外围回响。',
  },
  {
    id: 'v11_node_mirror_echo',
    mapId: 'xi_m09_ancient_altar',
    title: '古坛跨区观测镜',
    category: 'gap_clue',
    requiredPurificationMin: 50,
    rewardEssence: 85,
    rewardItemId: 'mat_v11_origin_rune_plate',
    rewardItemCount: 2,
    grantsPlotFlag: 'flag_v11_gap_clue_1',
    narrative: '古老祭坛残镜中记录了第一道指向源头回响之地的空间偏移刻度。',
  },
  {
    id: 'v11_node_eerie_chronicle',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: '断天断代残卷',
    category: 'origin_trace',
    requiredPurificationMin: 50,
    rewardEssence: 95,
    rewardItemId: 'mat_v11_origin_rune_plate',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_eerie_chronicle',
    narrative: '古战场石碑记录了黑暗动乱与更早期文明衰退的时间错位规律。',
  },
  {
    id: 'v11_node_pale_furnace',
    mapId: 'xi_m13_eternal_silence_valley',
    title: '永寂深谷古炉火种',
    category: 'gap_clue',
    requiredPurificationMin: 50,
    rewardEssence: 110,
    rewardItemId: 'mat_v11_seal_core_shard',
    rewardItemCount: 2,
    grantsPlotFlag: 'flag_v11_gap_clue_2',
    narrative: '深谷古炉深处沉淀着一枚不朽火种，映出第二道跨区观测偏移坐标。',
  },
  {
    id: 'v11_node_corridor_lock',
    mapId: 'xi_m15_endless_ferry',
    title: '无尽古渡封锁眼',
    category: 'origin_trace',
    requiredPurificationMin: 75,
    rewardEssence: 125,
    rewardItemId: 'mat_v11_seal_core_shard',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_corridor_lock',
    narrative: '古渡尽头留有历代观测与封源阵眼接口，修复后可直接削弱源头回响之地的侵蚀暴潮。',
  },
  {
    id: 'v11_node_reflection_prism',
    mapId: 'xi_m16_source_echo_land',
    title: '源头回响棱镜残台',
    category: 'gap_clue',
    requiredPurificationMin: 75,
    rewardEssence: 150,
    rewardItemId: 'mat_v11_seal_core_shard',
    rewardItemCount: 4,
    grantsPlotFlag: 'flag_v11_gap_clue_3',
    narrative: '三枚时空偏移坐标在此合鸣，完成了源头回响之地外围观测中枢的初步校准。',
  },
];

export interface V11SealStageDef {
  stage: number;
  title: string;
  subtitle: string;
  requiredPurifiedRegionsMin: number;
  requiredNodesMin: number;
  requiredDefeatedBossId?: string;
  costItems: { itemId: string; count: number }[];
  rewardEssence: number;
  grantsPlotFlag: string;
  narrative: string;
}

export const V11_SEAL_STAGES: V11SealStageDef[] = [
  {
    stage: 1,
    title: '一重封源 · 外沿锚定',
    subtitle: '稳固白玉锚台与外沿界廊',
    requiredPurifiedRegionsMin: 2,
    requiredNodesMin: 2,
    costItems: [{ itemId: 'mat_v11_pure_jade_ash', count: 4 }],
    rewardEssence: 120,
    grantsPlotFlag: 'flag_v11_seal_stage_1',
    narrative: '外沿锚定阵基落成，上苍外域的侵蚀乱流被初步约束在界廊之内。',
  },
  {
    stage: 2,
    title: '二重封源 · 渡口镇流',
    subtitle: '隔断灰血长河与先驱古垒暗脉',
    requiredPurifiedRegionsMin: 4,
    requiredNodesMin: 4,
    requiredDefeatedBossId: 'v11_boss_ashen_ferryman',
    costItems: [{ itemId: 'mat_v11_sky_gold_grain', count: 5 }],
    rewardEssence: 180,
    grantsPlotFlag: 'flag_v11_seal_stage_2',
    narrative: '灰血古渡镇流碑重燃，切断了向诸天外沿渗透的一支主要诡异暗脉。',
  },
  {
    stage: 3,
    title: '三重封源 · 虚实锁隙',
    subtitle: '收束映渊断层与厄碑铭廊',
    requiredPurifiedRegionsMin: 6,
    requiredNodesMin: 6,
    requiredDefeatedBossId: 'v11_boss_mirror_warden',
    costItems: [{ itemId: 'mat_v11_weird_mist_crystal', count: 6 }],
    rewardEssence: 260,
    grantsPlotFlag: 'flag_v11_seal_stage_3',
    narrative: '映渊裂谷与厄碑残殿的虚实断层被成功收束，源头映照的投射强度显著收敛。',
  },
  {
    stage: 4,
    title: '四重封源 · 苍炎筑坛',
    subtitle: '贯通苍炎古炉与源雾重门',
    requiredPurifiedRegionsMin: 8,
    requiredNodesMin: 8,
    requiredDefeatedBossId: 'v11_boss_corridor_herald',
    costItems: [{ itemId: 'mat_v11_origin_rune_plate', count: 6 }],
    rewardEssence: 360,
    grantsPlotFlag: 'flag_v11_seal_stage_4',
    narrative: '封源古坛四柱归位，已具备正面对抗并局部封印【源头映照之灵】的全部阵法前提。',
  },
  {
    stage: 5,
    title: '五重封源 · 映照永镇（局部封印终章）',
    subtitle: '镇压原创首领「源头映照之灵」· 严守原著至高本尊边界',
    requiredPurifiedRegionsMin: 9,
    requiredNodesMin: 9,
    requiredDefeatedBossId: V11_FINAL_BOSS_ID,
    costItems: [{ itemId: 'mat_v11_seal_core_shard', count: 8 }],
    rewardEssence: 600,
    grantsPlotFlag: 'flag_v11_seal_stage_5_complete',
    narrative:
      '【第十一卷局部封印礼成】源头映照之灵被永久镇入封源古坛，外溢裂隙彻底闭合！你遥望更深沉的无尽苍穹——原著至高源头与终极真身依旧静悬万古之上，未曾越界惊扰。',
  },
];

export interface V11ShopItemDef {
  id: string;
  name: string;
  description: string;
  costEssence: number;
  rewardItemId: string;
  rewardCount: number;
  maxPurchases?: number;
}

export const V11_SHOP_ITEMS: V11ShopItemDef[] = [
  {
    id: 'v11_shop_clear_dew',
    name: '清源净心露 ×3',
    description: '迅速驱散 40 点上苍侵蚀值的随身净化宝露。',
    costEssence: 45,
    rewardItemId: 'pill_v11_clear_source_dew',
    rewardCount: 3,
  },
  {
    id: 'v11_shop_jade_ash',
    name: '白玉净灰 ×5',
    description: '用于区域净化与「道心映清明」淬炼的基础净源材料。',
    costEssence: 55,
    rewardItemId: 'mat_v11_pure_jade_ash',
    rewardCount: 5,
  },
  {
    id: 'v11_shop_rune_plate',
    name: '源纹护道阵盘 ×3',
    description: '高阶封源与「万界净障阵」核心材料。',
    costEssence: 95,
    rewardItemId: 'mat_v11_origin_rune_plate',
    rewardCount: 3,
  },
  {
    id: 'v11_shop_seal_shard',
    name: '封源帝纹核心片 ×2',
    description: '五重局部封印与终局神兵锻造的稀缺材料。',
    costEssence: 140,
    rewardItemId: 'mat_v11_seal_core_shard',
    rewardCount: 2,
  },
  {
    id: 'v11_shop_aegis_helm',
    name: '白玉清源道冠（先天灵宝·抗蚀）',
    description: '自带 +8% 上苍侵蚀抗性与 +6% 破诡增伤基础的仙王级头盔。',
    costEssence: 280,
    rewardItemId: 'eq_v11_jade_source_crown',
    rewardCount: 1,
    maxPurchases: 1,
  },
  {
    id: 'v11_shop_seal_blade',
    name: '封源镇界神剑（先天灵宝·破诡）',
    description: '专为局部封印「源头映照之灵」锻造的主武器（+14% 破诡增伤基础、+6% 抗蚀）。',
    costEssence: 460,
    rewardItemId: 'eq_v11_seal_origin_sword',
    rewardCount: 1,
    maxPurchases: 1,
  },
];

// =========================================================================
// 7. Volume 11 Chapter 1 & Chapter 2 Four-System Config (Stage XI-17-P2-A / P2-B)
// =========================================================================

export interface XiAnomalyDef {
  id: string;
  chapter?: 1 | 2 | 3 | 4 | 5;
  mapId: string;
  nodeId: string;
  title: string;
  anomalyType: XiAnomalyType;
  linkedClueId: string;
  routeMode?: 'm04_field' | 'm02_remote' | 'm14_archive' | 'm14_mirror_ridge';
  requiredForMainline?: boolean;
  observationSummary: string;
  identificationSummary: string;
  investigationSummary: string;
  allowedStrategies: XiAnomalyStrategy[];
  optionalSealSuppressCost?: { itemId: string; count: number };
  grantsPlotFlagOnObserve?: string;
  grantsPlotFlagOnIdentify?: string;
  grantsPlotFlagOnHandle?: string;
}

export const XI_CH1_ANOMALIES: XiAnomalyDef[] = [
  {
    id: 'anom_xi_m01_ash_stagnation',
    chapter: 1,
    mapId: 'xi_m01_ember_wasteland',
    nodeId: 'node_xi_m01_env_anomaly',
    title: '灰雾滞流点',
    anomalyType: 'environment',
    linkedClueId: 'clue_xi_m01_ember_cataclysm',
    observationSummary: '余烬荒原焦土上空灵气呈滞涩凝灰之相，并非寻常战斗余威。',
    identificationSummary: '确认属于持续改变地脉灵气流速与性质的【环境异常】。',
    investigationSummary: '追踪滞流走向，排除单纯外力冲击所致，与下层旧世焦层互相印证。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnHandle: 'flag_xi_ch1_anomaly_handled',
  },
  {
    id: 'anom_xi_m02_crimson_tide',
    chapter: 1,
    mapId: 'xi_m02_crimson_coast',
    nodeId: 'node_xi_m02_env_echo',
    title: '静默赤潮眼',
    anomalyType: 'environment',
    linkedClueId: 'clue_xi_m02_crimson_env',
    observationSummary: '赤红海水拍击礁岸却毫无涛声，灵机呈现出阴冷滞留之象。',
    identificationSummary: '与荒原焦雾同属【环境异常】，但冷热与历法脉络完全错位。',
    investigationSummary: '采集暗红结晶对比历法残碑，印证不可粗暴归因于单一大战。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnHandle: 'flag_xi_ch1_anomaly_handled',
  },
  {
    id: 'anom_xi_m02_remote_refraction',
    chapter: 1,
    mapId: 'xi_m02_crimson_coast',
    nodeId: 'node_xi_m02_spatial_glimpse',
    title: '海天远望裂空折光（路径 B 保底）',
    anomalyType: 'spatial',
    linkedClueId: 'clue_xi_m04_spatial_anomaly',
    routeMode: 'm02_remote',
    observationSummary: '北崖天际线显现细微折光切线，天光与界壁刻度在此无声错位。',
    identificationSummary: '确认为【空间异常】初测样本，无需硬闯断界石原即可与环境异常分门别类。',
    investigationSummary: '记录折光角度与反噬征候（标注「远距初测」），可供 Ch1-05 总考合法引用。',
    allowedStrategies: ['suppress', 'seal', 'study', 'bypass', 'purify'],
    grantsPlotFlagOnHandle: 'flag_xi_ch1_anomaly_handled',
  },
  {
    id: 'anom_xi_m04_floating_rift',
    chapter: 1,
    mapId: 'xi_m04_fractured_stone_plain',
    nodeId: 'node_xi_m04_spatial_rift',
    title: '断界浮石静默裂隙（可选路径 A）',
    anomalyType: 'spatial',
    linkedClueId: 'clue_xi_m04_spatial_anomaly',
    routeMode: 'm04_field',
    observationSummary: '巨石无风自悬，石隙之间隐现切裂空间尺规的无声静默裂痕。',
    identificationSummary: '确认为高阶【空间异常】实地详录，强行抽灵则会招致剧烈空间反噬。',
    investigationSummary: '记录界壁撕裂刻度并追加实地详录注记至上苍史录。',
    allowedStrategies: ['seal', 'suppress', 'study', 'bypass', 'purify'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnHandle: 'flag_xi_ch1_anomaly_handled',
  },
];

export const XI_CH2_ANOMALIES: XiAnomalyDef[] = [
  {
    id: 'anom_xi_m05_stagnant_forge',
    chapter: 2,
    mapId: 'xi_m05_lost_sky_city',
    nodeId: 'node_xi_m05_anom_stagnant_forge',
    title: '天城百工残炉封存滞留',
    anomalyType: 'sealing',
    linkedClueId: 'clue_xi_m05_five_civ_division',
    requiredForMainline: true,
    observationSummary: '残炉内封存火种与外侧阵纹同时凝固在同一瞬，像被外力截断而非自然熄灭。',
    identificationSummary: '确认为【封存类异常】（sealing），并未伴生毒性蔓延。',
    investigationSummary: '对照邻区阵桩停转年代，录存为分项档案，不强行拆解封存层。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnObserve: 'flag_xi_ch2_m05_anom_observed',
  },
  {
    id: 'anom_xi_m06_blank_echo',
    chapter: 2,
    mapId: 'xi_m06_wordless_stele_forest',
    nodeId: 'node_xi_m06_anom_blank_echo',
    title: '断文回响碑异相',
    anomalyType: 'historical',
    linkedClueId: 'clue_xi_m06_wordless_records',
    requiredForMainline: true,
    observationSummary: '无字石碑在特定灵压频率下浮现断续非文字映象，部分碑面曾有整段时间缺口。',
    identificationSummary: '确认为【历史类异常】（historical），反映记录曾经历多层失传或外力封存，非单一势力抹除定论。',
    investigationSummary: '提取无字碑频谱映象，与天城五脉索引并置对照而不妄作定因。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnIdentify: 'flag_xi_ch2_m06_anom_identified',
  },
  {
    id: 'anom_xi_m08_wither_bloom',
    chapter: 2,
    mapId: 'xi_m08_silent_destruction_mts',
    nodeId: 'node_xi_m08_anom_wither_bloom',
    title: '枯荣瞬化群落（可选 M08）',
    anomalyType: 'biological',
    linkedClueId: 'clue_xi_ch2_life_path',
    requiredForMainline: false,
    observationSummary: '寂灭山脉古木脉络间灵草忽生忽萎，生态循环呈现极端时间压缩态。',
    identificationSummary: '确认为【生物类异常】（biological），可见生命文明曾试图在绝境中延续生机。',
    investigationSummary: '采录生命旧所生态维持记录（可选深度补证，绝不阻断主线）。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
  },
  {
    id: 'anom_xi_m09_altar_resonance',
    chapter: 2,
    mapId: 'xi_m09_ancient_altar',
    nodeId: 'node_xi_m09_anom_altar_resonance',
    title: '五方祭坛共振异常',
    anomalyType: 'causal',
    linkedClueId: 'clue_xi_m09_altar_convergence',
    requiredForMainline: true,
    observationSummary: '五方祭坛中央刻度盘同时映出五处方位频谱共振，读数与天城、碑林颇为相近。',
    identificationSummary: '确认为【因果类异常】（causal），显现跨年代异常共振特征。',
    investigationSummary: '已完备三阶观测记录；需在「净化 / 封存 / 压制 / 研究 / 绕行」五策择一合法处置（结果与历史认知完全分离）。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnHandle: 'flag_xi_ch2_m09_anom_handled',
  },
];

export const XI_CH3_ANOMALIES: XiAnomalyDef[] = [
  {
    id: 'anom_xi_m10_dark_trench',
    chapter: 3,
    mapId: 'xi_m10_broken_heaven_battlefield',
    nodeId: 'node_xi_m10_alt_dark_trench',
    title: '古战场焦黑阵壕黑暗侵蚀',
    anomalyType: 'environment',
    linkedClueId: 'clue_xi_ch3_dark_erosion',
    requiredForMainline: true,
    observationSummary: '断天古战场阵壕内积聚浓郁黑雾，呈明显腐蚀与污化环境特性，确属黑暗力量侵蚀产物。',
    identificationSummary: '确认为【环境类异常 · 黑暗侵蚀】，需与三里外非黑暗静默焦裂严格区隔。',
    investigationSummary: '录存焦黑阵壕样本并保持历史证据独立，绝不将其当作解释全卷异常的唯一成因。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
  },
  {
    id: 'anom_xi_m10_pre_war_rift',
    chapter: 3,
    mapId: 'xi_m10_broken_heaven_battlefield',
    nodeId: 'node_xi_m10_anom_non_dark_rift',
    title: '早于战争的静默焦裂（非黑暗异常）',
    anomalyType: 'spatial',
    linkedClueId: 'clue_xi_m10_pre_war_anomaly',
    requiredForMainline: true,
    observationSummary: '古战场外沿三里处的静默焦裂既无黑血气息，也不染阴寒污化，岩骨折纹年代显著早于已知黑暗大战。',
    identificationSummary: '确认为【空间类异常 · 早于战争的异常】，实证黑暗侵蚀并非这片天地唯一异变。',
    investigationSummary: '记录非黑暗静默裂纹刻度，驳斥蚀痕会将一切异象混同黑暗侵蚀的误判。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnIdentify: 'flag_xi_ch3_m10_non_dark_anom_id',
  },
  {
    id: 'anom_xi_m11_black_mist_surge',
    chapter: 3,
    mapId: 'xi_m11_black_mist_border',
    nodeId: 'node_xi_m11_anom_black_mist',
    title: '黑雾边境黑雾蚀流区（可选 M11）',
    anomalyType: 'environment',
    linkedClueId: 'clue_xi_ch3_dark_erosion',
    requiredForMainline: false,
    observationSummary: '黑雾边境深处浓雾翻涌，却在特定石柱边缘骤然止步，显出与非黑暗折光截然不同的边界。',
    identificationSummary: '确认为【环境类异常 · 黑暗侵蚀深入样本】，可供与战前异常精确对比（不阻断主线）。',
    investigationSummary: '录存黑雾浓度差值与折光对照图谱，绝不产生离线污染累计。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
  },
  {
    id: 'anom_xi_m12_war_remnant_echo',
    chapter: 3,
    mapId: 'xi_m12_myriad_bones_plain',
    nodeId: 'node_xi_m12_anom_war_remnant',
    title: '万骨战原兵煞残响（可选 M12）',
    anomalyType: 'historical',
    linkedClueId: 'clue_xi_ch3_war_remains',
    requiredForMainline: false,
    observationSummary: '万骨战原古兵堆中偶发战鼓与断戈震鸣，实为大战余波残响而非无源深层异变。',
    identificationSummary: '确认为【历史类异常 · 战争遗留异常】，有助于清晰剥离战争产物与更早年代的未解异物。',
    investigationSummary: '记录战阵兵煞残响衰减特征，辅佐第三篇三类遗骸断代归档（完全可选）。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
  },
  {
    id: 'anom_xi_m13_unclassified_silence',
    chapter: 3,
    mapId: 'xi_m13_eternal_silence_valley',
    nodeId: 'node_xi_m13_anom_deep_silence',
    title: '永寂深谷无类深层异常回响',
    anomalyType: 'causal',
    linkedClueId: 'clue_xi_m13_unclassified_deep',
    requiredForMainline: true,
    observationSummary: '深谷幽暗无风之处悬停着一道静默因果回响，既不像黑血污化，也非古战兵煞震颤。',
    identificationSummary: '确认为【因果类异常 · 无法归类的深层异常】，证实黑暗战争之后仍有无法纳入战争因果的深层异变。',
    investigationSummary: '已完成三阶探查；可从「净化 / 封存 / 压制 / 研究 / 绕行」五策任选一合法处置（严格不强制净化）。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnHandle: 'flag_xi_ch3_m13_anom_handled',
  },
];

export const XI_CH4_ANOMALIES: XiAnomalyDef[] = [
  {
    id: 'anom_xi_m14_layered_echo',
    chapter: 4,
    mapId: 'xi_m14_beyond_shore_wilds',
    nodeId: 'node_xi_m14_triple_obs_site',
    title: '三重遗址历史叠层回响',
    anomalyType: 'historical',
    linkedClueId: 'clue_xi_m14_triple_obs_ruins',
    requiredForMainline: true,
    observationSummary:
      '三重观测遗址外围反复浮现不同年代的模糊铭文残影，彼此叠压却互不吞噬，呈现出典型的历史叠层回响特征。',
    identificationSummary:
      '经宁微与公输朔共同辨识，该异常属于『historical』历史记录残留型波动，并非活性污染源，强行净化反而可能抹去可读取的年代刻度。',
    investigationSummary:
      '深度观测确认叠层回响至少包含三段独立纪年的观测校准信号，但信号中段残缺，无法据此拼出完整事件过程或任何深域坐标。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnObserve: 'flag_xi_ch4_m14_layered_observed',
  },
  {
    id: 'anom_xi_m14_spatial_resonance',
    chapter: 4,
    mapId: 'xi_m14_beyond_shore_wilds',
    nodeId: 'node_xi_m14_cross_region_archive',
    title: '彼岸跨区空间回响',
    anomalyType: 'spatial',
    linkedClueId: 'clue_xi_m14_cross_region_anomalies',
    requiredForMainline: true,
    observationSummary:
      '彼岸荒域裂隙边缘间歇性出现细微空间涟漪，其频率与 M06 无字碑林、M13 永寂深谷曾记录的波形高度相似。',
    identificationSummary:
      '确认为『spatial』空间异常；诡异观测系统将其归入跨区域比对样本，但严格标注『相似不等于同源』。',
    investigationSummary:
      '多点采样显示该回响在无尽古渡方向振幅略微增强，但衰减边界止于外围区域，不构成空间通道，也未触及终极禁区。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnObserve: 'flag_xi_ch4_m14_resonance_observed',
  },
  {
    id: 'anom_xi_m15_ferry_drift',
    chapter: 4,
    mapId: 'xi_m15_endless_ferry',
    nodeId: 'node_xi_m15_ferry_ruins',
    title: '古渡雾海环境漂移',
    anomalyType: 'environment',
    linkedClueId: 'clue_xi_m15_ferry_relay_records',
    requiredForMainline: false,
    observationSummary:
      '无尽古渡残骸周围的灰雾会随潮汐般节奏发生能见度与方位感漂移，导致普通罗盘短暂失准。',
    identificationSummary:
      '确认为『environment』环境异常（源码字面量 environment），属于外围环境扰动，不附带角色永久侵蚀或离线累积惩罚。',
    investigationSummary:
      '借助古渡灯柱基准即可稳定穿行；研究证实环境漂移与时间流速无关，进一步排除了『古渡为时间通道』的误传。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
  },
  {
    id: 'anom_xi_m15_chronicle_interference',
    chapter: 4,
    mapId: 'xi_m15_endless_ferry',
    nodeId: 'node_xi_m15_ferry_relay_restore',
    title: '古渡史录因果干扰',
    anomalyType: 'causal',
    linkedClueId: 'clue_xi_m15_beyond_obs_synthesis',
    requiredForMainline: true,
    observationSummary:
      '当 M14 与 M15 外围观测台同时读取跨纪元档案时，石匣周遭出现轻微的记录错位与因果回声干扰。',
    identificationSummary:
      '确认为『causal』因果型外围异常，表现为不同年代抄本在同步读取时的相互牵引，可控且无扩散风险。',
    investigationSummary:
      '稳控或研究该异常后，跨纪元对照盘得以保留七处原始年代冲突而不被强行覆盖，为 CH4-06 输出客观对照报告提供保障。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnHandle: 'flag_xi_ch4_m15_interference_handled',
  },
];

export const XI_CH5_ANOMALIES: XiAnomalyDef[] = [
  {
    id: 'anom_xi_m16_source_resonance',
    chapter: 5,
    mapId: 'xi_m16_source_echo_land',
    nodeId: 'node_xi_m16_five_band_anomaly_matrix',
    title: '源头外围跨频回响异常',
    anomalyType: 'spatial',
    linkedClueId: 'clue_xi_m16_five_band_anomalies',
    requiredForMainline: true,
    observationSummary:
      'M16 环形古台外围存在周期性空间回响，其频段可同时与 M04、M09、M13、M14 的部分旧录产生微弱共鸣。',
    identificationSummary:
      '确认为『spatial』空间型外围异常，纳入全卷五大区段异常对照矩阵，标注『相似不等于同源』。',
    investigationSummary:
      '深度采样证实该回响仅在 M16 外围过渡带可测，未形成可通行裂隙，也不提供高原坐标。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnObserve: 'flag_xi_ch5_m16_resonance_observed',
  },
  {
    id: 'anom_xi_m16_broken_record_gap',
    chapter: 5,
    mapId: 'xi_m16_source_echo_land',
    nodeId: 'node_xi_m16_interrupted_logs',
    title: '观测中断历史断层异常',
    anomalyType: 'historical',
    linkedClueId: 'clue_xi_m16_interrupted_investigation',
    requiredForMainline: true,
    observationSummary:
      'M16 停运日志石匣周围浮现出无法复现的残缺观测读数，每当试图补全断代时间便自动归零。',
    identificationSummary:
      '确认为『historical』历史型异常，反映古代观测活动在不同时期中断与主动封存留下的信息空白。',
    investigationSummary:
      '观测确认该异常不能推导出『所有调查者均遭同一势力灭口』，必须作为客观历史空白保留。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnObserve: 'flag_xi_ch5_m16_gap_observed',
  },
  {
    id: 'anom_xi_m16_boundary_interference',
    chapter: 5,
    mapId: 'xi_m16_source_echo_land',
    nodeId: 'node_xi_m16_boundary_audit_pillar',
    title: '深层封界外围强干扰异常',
    anomalyType: 'sealing',
    linkedClueId: 'clue_xi_m16_unpassable_boundary',
    requiredForMainline: true,
    observationSummary:
      '当外围观测设施朝向 M17 终极禁区外围校准时，边界校验碑前出现不可穿透的法则静默干扰带。',
    identificationSummary:
      '确认为『sealing』封印型外围异常，标志着本卷不可越过的安全止步线。',
    investigationSummary:
      '研究确认该干扰带完整护持着终极禁区封印，绝不可通过任何异常处理策略将其净化或解除。',
    allowedStrategies: ['purify', 'seal', 'suppress', 'study', 'bypass'],
    optionalSealSuppressCost: { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    grantsPlotFlagOnObserve: 'flag_xi_ch5_m16_boundary_observed',
  },
];

export const XI_ALL_ANOMALIES: XiAnomalyDef[] = [
  ...XI_CH1_ANOMALIES,
  ...XI_CH2_ANOMALIES,
  ...XI_CH3_ANOMALIES,
  ...XI_CH4_ANOMALIES,
  ...XI_CH5_ANOMALIES,
];

export interface XiFacilityDef {
  id: string;
  chapter?: 1 | 2 | 3 | 4 | 5;
  name: string;
  mapId: string;
  nodeId: string;
  civKey?: XiCivilizationKey;
  maxStage: number;
  restoresFullCiv?: boolean;
  summary: string;
  costItems: { itemId: string; count: number }[];
  grantsPlotFlag: string;
}

export const XI_CH1_FACILITIES: XiFacilityDef[] = [
  {
    id: 'xi_fac_m03_pulse_astrolabe',
    chapter: 1,
    name: '古殿外围测脉铜仪',
    mapId: 'xi_m03_ancient_palace_ruins',
    nodeId: 'node_xi_m03_initial_restore',
    maxStage: 1,
    restoresFullCiv: false,
    summary:
      '立于原创外围遗址【XI-M03 古殿遗迹】的早期观星测脉基座（非接引古殿本体），兼具隔绝灰雾与定向指针功能。',
    costItems: [
      { itemId: 'item_xi_ch1_copper_pivot', count: 3 },
      { itemId: 'mat_v11_sky_gold_grain', count: 12 },
      { itemId: 'mat_v11_origin_rune_plate', count: 8 },
    ],
    grantsPlotFlag: 'flag_xi_ch1_palace_restored',
  },
];

export const XI_CH2_FACILITIES: XiFacilityDef[] = [
  {
    id: 'xi_fac_m05_artisan_hearth',
    chapter: 2,
    name: '天城外围百工校验台',
    mapId: 'xi_m05_lost_sky_city',
    nodeId: 'node_xi_m05_hearth_restore',
    civKey: 'forging',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '投入少量常规材料完成的炼器外围校验台初步修复，仅恢复材性校验功能（绝不恢复完整炼器文明）。',
    costItems: [
      { itemId: 'mat_v11_sky_gold_grain', count: 3 },
      { itemId: 'mat_v11_origin_rune_plate', count: 3 },
    ],
    grantsPlotFlag: 'flag_xi_ch2_hearth_restored',
  },
  {
    id: 'xi_fac_m05_array_stabilizer',
    chapter: 2,
    name: '天城外环稳空阵桩',
    mapId: 'xi_m05_lost_sky_city',
    nodeId: 'node_xi_m05_artisan_array_audit',
    civKey: 'formation',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '收录天城外环稳空阵桩基础度量记录，仅确立阵法研究索引，不重建全城大阵。',
    costItems: [],
    grantsPlotFlag: 'flag_xi_ch2_fac_array_logged',
  },
  {
    id: 'xi_fac_m06_stele_calibrator',
    chapter: 2,
    name: '碑林频谱校对石盘',
    mapId: 'xi_m06_wordless_stele_forest',
    nodeId: 'node_xi_m06_nonverbal_records',
    civKey: 'observation',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '公输朔制式的非文字碑林校对辅助石盘，用以读取阵纹、器阵与投影记录。',
    costItems: [],
    grantsPlotFlag: 'flag_xi_ch2_fac_calibrator_logged',
  },
  {
    id: 'xi_fac_m07_martial_projection',
    chapter: 2,
    name: '万法演武投影古台（可选）',
    mapId: 'xi_m07_myriad_laws_ruins',
    nodeId: 'node_xi_m07_martial_ruins_field',
    civKey: 'cultivation',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '记录修行文明古代演武思路的残台，绝不新增第 31 境或职业锁定。',
    costItems: [],
    grantsPlotFlag: 'flag_xi_ch2_fac_martial_logged',
  },
  {
    id: 'xi_fac_m08_life_conservatory',
    chapter: 2,
    name: '寂灭生命旧所温养槽（可选）',
    mapId: 'xi_m08_silent_destruction_mts',
    nodeId: 'node_xi_m08_life_valley_field',
    civKey: 'life',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '寂灭山脉生命文明抗衡衰退凋零的外围试验遗槽记录，保持完全可选。',
    costItems: [],
    grantsPlotFlag: 'flag_xi_ch2_fac_life_logged',
  },
  {
    id: 'xi_fac_m09_five_altar_hub',
    chapter: 2,
    name: '古老祭坛五方测度中枢',
    mapId: 'xi_m09_ancient_altar',
    nodeId: 'node_xi_m09_hidden_outer_record',
    civKey: 'formation',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '镶嵌多文明部件的五方测度旧基，用于校准跨区域共振基线而非构建统一政权。',
    costItems: [],
    grantsPlotFlag: 'flag_xi_ch2_fac_altar_hub_logged',
  },
];

export const XI_CH3_FACILITIES: XiFacilityDef[] = [
  {
    id: 'xi_fac_m10_war_calibrator',
    chapter: 3,
    name: '断天古战场外围战痕校验台',
    mapId: 'xi_m10_broken_heaven_battlefield',
    nodeId: 'node_xi_m10_archive_beacon_restore',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '投入少量常规材料局部修复外围校验基座，用以区分战争遗物与战前异常氧化层（绝不复原原著战争兵器）。',
    costItems: [
      { itemId: 'mat_v11_sky_gold_grain', count: 4 },
      { itemId: 'mat_v11_origin_rune_plate', count: 3 },
    ],
    grantsPlotFlag: 'flag_xi_ch3_war_calibrator_restored',
  },
  {
    id: 'xi_fac_m11_mist_monitor',
    chapter: 3,
    name: '黑雾边境旧哨观测桩（可选）',
    mapId: 'xi_m11_black_mist_border',
    nodeId: 'node_xi_m11_black_mist_field',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '记录黑雾浓度与非黑暗折光差值的旧哨观测桩，绝不产生离线污染累计。',
    costItems: [],
    grantsPlotFlag: 'flag_xi_ch3_fac_mist_monitor_logged',
  },
  {
    id: 'xi_fac_m12_bone_archive_rack',
    chapter: 3,
    name: '万骨战原残兵归档阵台（可选）',
    mapId: 'xi_m12_myriad_bones_plain',
    nodeId: 'node_xi_m12_bone_plain_field',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '辅助编目古兵残骸年代的可选阵台，仅作断代归档，不激活任何战阵杀伐功能。',
    costItems: [],
    grantsPlotFlag: 'flag_xi_ch3_fac_bone_rack_logged',
  },
  {
    id: 'xi_fac_m13_silence_recorder',
    chapter: 3,
    name: '永寂深谷静默回响石座',
    mapId: 'xi_m13_eternal_silence_valley',
    nodeId: 'node_xi_m13_echo_relay_study',
    maxStage: 1,
    restoresFullCiv: false,
    summary: '读取深谷跨区观测索引的外围研究石座，严守外围绝不激活终极禁区设施。',
    costItems: [],
    grantsPlotFlag: 'flag_xi_ch3_fac_silence_recorder_logged',
  },
];

export const XI_CH4_FACILITIES: XiFacilityDef[] = [
  {
    id: 'xi_fac_m14_triple_obs_array',
    chapter: 4,
    name: '三重外围观测台',
    mapId: 'xi_m14_beyond_shore_wilds',
    nodeId: 'node_xi_m14_outer_obs_restore',
    maxStage: 1,
    restoresFullCiv: false,
    summary:
      '公输朔锁死远距定位接口后有限恢复的外围观测台（仅限外围异常波形读取、跨区域记录比对与三帝残页解码；严禁定位高原坐标或触及 M17 封印）。',
    costItems: [
      { itemId: 'mat_v11_pure_jade_ash', count: 4 },
      { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    ],
    grantsPlotFlag: 'flag_fac_m14_obs_restored',
  },
  {
    id: 'xi_fac_m15_ferry_archive_dock',
    chapter: 4,
    name: '古渡资料封存坞',
    mapId: 'xi_m15_endless_ferry',
    nodeId: 'node_xi_m15_ferry_archive_dock_entry',
    maxStage: 1,
    restoresFullCiv: false,
    summary:
      '承担跨区域观测信匣清点与转运编码核验的外围资料坞，绝非时间通道，也不通往过去未来或终极禁区。',
    costItems: [],
    grantsPlotFlag: 'flag_m15_dock_inspected',
  },
  {
    id: 'xi_fac_m15_ferry_relay_spire',
    chapter: 4,
    name: '古渡中继观测塔',
    mapId: 'xi_m15_endless_ferry',
    nodeId: 'node_xi_m15_ferry_relay_restore',
    maxStage: 1,
    restoresFullCiv: false,
    summary:
      '有限恢复与 M14 三重外围观测台同步读档、输出跨纪元对照报告与矛盾清单，并校准 M16 外围调查方向（严禁生成高原坐标或解除保护封印）。',
    costItems: [
      { itemId: 'mat_v11_sky_gold_grain', count: 4 },
      { itemId: 'mat_v11_seal_core_shard', count: 2 },
    ],
    grantsPlotFlag: 'flag_fac_m15_relay_restored',
  },
];

export const XI_CH5_FACILITIES: XiFacilityDef[] = [
  {
    id: 'xi_fac_m16_obs_main_array',
    chapter: 5,
    name: 'M16 观测主阵',
    mapId: 'xi_m16_source_echo_land',
    nodeId: 'node_xi_m16_restore_main_array',
    maxStage: 1,
    restoresFullCiv: false,
    summary:
      '公输朔恢复的外围观测主阵（仅支持外围异常长基线观测与 Ch5-07 满载回响启动；严禁直接定位高原坐标或触及 M17 封印）。',
    costItems: [
      { itemId: 'mat_v11_origin_rune_plate', count: 4 },
      { itemId: 'mat_v11_seal_core_shard', count: 2 },
    ],
    grantsPlotFlag: 'flag_fac_m16_main_array_restored',
  },
  {
    id: 'xi_fac_m16_history_record_core',
    chapter: 5,
    name: 'M16 历史记录核心',
    mapId: 'xi_m16_source_echo_land',
    nodeId: 'node_xi_m16_restore_history_core',
    maxStage: 1,
    restoresFullCiv: false,
    summary:
      '有限恢复的跨纪元档案读取核心，专责校验前四篇与 M16 档案及停运日志留白（不篡改任何原始证词）。',
    costItems: [
      { itemId: 'mat_v11_pure_jade_ash', count: 6 },
      { itemId: 'mat_v11_sky_gold_grain', count: 4 },
    ],
    grantsPlotFlag: 'flag_fac_m16_history_core_restored',
  },
  {
    id: 'xi_fac_m16_echo_calibrator',
    chapter: 5,
    name: 'M16 回响校准设施',
    mapId: 'xi_m16_source_echo_land',
    nodeId: 'node_xi_m16_restore_echo_calibrator',
    maxStage: 1,
    restoresFullCiv: false,
    summary:
      '统一五大区段异常观测频谱并稳控外部干扰（击败无名投影后方可一次性稳定捕获高原坐标拓片，严禁绕过前置或解锁高原地图）。',
    costItems: [
      { itemId: 'mat_v11_weird_mist_crystal', count: 4 },
      { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    ],
    grantsPlotFlag: 'flag_fac_m16_echo_calibrator_restored',
  },
  {
    id: 'xi_fac_m16_archive_aggregator',
    chapter: 5,
    name: 'M16 资料汇集设施',
    mapId: 'xi_m16_source_echo_land',
    nodeId: 'node_xi_m16_restore_archive_aggregator',
    maxStage: 1,
    restoresFullCiv: false,
    summary:
      '整合 M13–M16 外围观测资料与四设施验收状态（不依赖新货币，亦不强制要求五大文明全恢复）。',
    costItems: [
      { itemId: 'mat_v11_sky_gold_grain', count: 4 },
      { itemId: 'mat_v11_pure_jade_ash', count: 4 },
    ],
    grantsPlotFlag: 'flag_fac_m16_archive_aggregator_restored',
  },
];

export const XI_ALL_FACILITIES: XiFacilityDef[] = [
  ...XI_CH1_FACILITIES,
  ...XI_CH2_FACILITIES,
  ...XI_CH3_FACILITIES,
  ...XI_CH4_FACILITIES,
  ...XI_CH5_FACILITIES,
];

export interface XiFiveCivilizationDef {
  id: string;
  key: XiCivilizationKey;
  name: string;
  focus: string;
  primaryMaps: string[];
  secondaryReferenceMaps: string[];
  indexClueId: string;
  facilityIds: string[];
  relatedRelicIds: string[];
  hasHistoricalNpc: false;
  mutuallyExclusive: false;
  requiredFullRestoreForCh2: false;
}

export const XI_FIVE_CIVILIZATIONS: XiFiveCivilizationDef[] = [
  {
    id: 'civ_xi_forging',
    key: 'forging',
    name: '炼器文明',
    focus: '器物制造、保存、结构与材料技术',
    primaryMaps: ['xi_m05_lost_sky_city', 'xi_m09_ancient_altar'],
    secondaryReferenceMaps: ['xi_m02_crimson_coast'],
    indexClueId: 'clue_xi_m05_sky_city_multi_civ',
    facilityIds: ['xi_fac_m05_artisan_hearth'],
    relatedRelicIds: [
      'relic_xi_ac03_sky_city_furnace',
      'relic_xi_tr01_artisan_gold_rule',
      'relic_xi_dv05_artisan_seal',
    ],
    hasHistoricalNpc: false,
    mutuallyExclusive: false,
    requiredFullRestoreForCh2: false,
  },
  {
    id: 'civ_xi_formation',
    key: 'formation',
    name: '阵法文明',
    focus: '空间稳定、封存、阵纹与设施结构',
    primaryMaps: ['xi_m05_lost_sky_city', 'xi_m09_ancient_altar'],
    secondaryReferenceMaps: [],
    indexClueId: 'clue_xi_m05_five_civ_division',
    facilityIds: ['xi_fac_m05_array_stabilizer', 'xi_fac_m09_five_altar_hub'],
    relatedRelicIds: [
      'relic_xi_tr02_sky_city_pivot',
      'relic_xi_ac04_five_altar_core',
      'relic_xi_tr06_five_array_plate',
      'relic_xi_dv09_five_altar_key',
    ],
    hasHistoricalNpc: false,
    mutuallyExclusive: false,
    requiredFullRestoreForCh2: false,
  },
  {
    id: 'civ_xi_cultivation',
    key: 'cultivation',
    name: '修行文明',
    focus: '修行体系、功法知识与传承成果',
    primaryMaps: ['xi_m07_myriad_laws_ruins', 'xi_m05_lost_sky_city'],
    secondaryReferenceMaps: ['xi_m06_wordless_stele_forest'],
    indexClueId: 'clue_xi_ch2_cultivation_path',
    facilityIds: ['xi_fac_m07_martial_projection'],
    relatedRelicIds: ['relic_xi_tr04_myriad_laws_token', 'relic_xi_dv07_myriad_laws_ring'],
    hasHistoricalNpc: false,
    mutuallyExclusive: false,
    requiredFullRestoreForCh2: false,
  },
  {
    id: 'civ_xi_life',
    key: 'life',
    name: '生命文明',
    focus: '生命培育、生态维持与生命技术',
    primaryMaps: ['xi_m08_silent_destruction_mts', 'xi_m05_lost_sky_city'],
    secondaryReferenceMaps: ['xi_m06_wordless_stele_forest'],
    indexClueId: 'clue_xi_ch2_life_path',
    facilityIds: ['xi_fac_m08_life_conservatory'],
    relatedRelicIds: ['relic_xi_tr05_ancient_life_heart', 'relic_xi_dv08_silent_life_seed'],
    hasHistoricalNpc: false,
    mutuallyExclusive: false,
    requiredFullRestoreForCh2: false,
  },
  {
    id: 'civ_xi_observation',
    key: 'observation',
    name: '观测文明',
    focus: '历史、异常观测与信息保存',
    primaryMaps: ['xi_m06_wordless_stele_forest', 'xi_m09_ancient_altar'],
    secondaryReferenceMaps: ['xi_m05_lost_sky_city'],
    indexClueId: 'clue_xi_m06_wordless_records',
    facilityIds: ['xi_fac_m06_stele_calibrator'],
    relatedRelicIds: ['relic_xi_tr03_stele_rubbing_plate', 'relic_xi_dv06_stele_shadow_album'],
    hasHistoricalNpc: false,
    mutuallyExclusive: false,
    requiredFullRestoreForCh2: false,
  },
];

export type XiClueCompareId =
  | 'compare_clues_m01_m02'
  | 'xi_ch1_beneath_embers_synthesis'
  | 'xi_ch2_compare_stele_civs'
  | 'xi_ch2_compare_lost_contact'
  | 'xi_ch2_compare_pre_war_traces'
  | 'xi_ch3_compare_history_confusion'
  | 'xi_ch3_compare_farther_shore'
  | 'compare_xi_ch4_cross_region_echo'
  | 'compare_xi_ch4_beyond_synthesis'
  | 'compare_xi_ch5_grand_history'
  | 'compare_xi_ch5_anomaly_matrix';

export interface XiClueCompareDef {
  id: XiClueCompareId;
  chapter?: 1 | 2 | 3 | 4 | 5;
  stageCode: string;
  title: string;
  requiredClueIds: string[];
  grantsPlotFlag: string;
  revisionClueIds: string[];
  revisionNote: string;
  confidence: string;
}

export const XI_CH1_CLUE_COMPARES: XiClueCompareDef[] = [
  {
    id: 'compare_clues_m01_m02',
    chapter: 1,
    stageCode: 'Ch1-02',
    title: '荒原与海岸跨图年代对照',
    requiredClueIds: ['clue_xi_m01_ember_cataclysm', 'clue_xi_m02_crimson_env'],
    grantsPlotFlag: 'flag_xi_ch1_02_compare_done',
    revisionClueIds: ['clue_xi_m01_ember_cataclysm', 'clue_xi_m02_crimson_env'],
    revisionNote:
      '【Ch1-02 跨图对照修订】荒原焦层呈灼烧撕裂之相，海岸赤潮却为阴冷滞留之相，两地历法年代明显错位，不可草率断定出自同一场大战。',
    confidence: '中（跨图对照已实证时间错位）',
  },
  {
    id: 'xi_ch1_beneath_embers_synthesis',
    chapter: 1,
    stageCode: 'Ch1-05',
    title: '第一篇《余烬之下》总考修订',
    requiredClueIds: [
      'clue_xi_m01_ember_cataclysm',
      'clue_xi_m02_crimson_env',
      'clue_xi_m04_spatial_anomaly',
      'clue_xi_m03_palace_dilu',
    ],
    grantsPlotFlag: 'flag_xi_ch1_beneath_embers_synthesis',
    revisionClueIds: [
      'clue_xi_m01_ember_cataclysm',
      'clue_xi_m02_crimson_env',
      'clue_xi_m04_spatial_anomaly',
      'clue_xi_m03_palace_dilu',
    ],
    revisionNote:
      '【Ch1-05 余烬总考审慎修订】部分异常与观测设施的器骨年代确早于已知大战，但现有证据尚不足以断定诸异象出自同一源头，亦不能证明其与后续黑暗战争存在直接因果关联，故特留白待考。',
    confidence: '中（实物与结构年代明确，因果与同源推论保持开放）',
  },
];

export const XI_CH2_CLUE_COMPARES: XiClueCompareDef[] = [
  {
    id: 'xi_ch2_compare_stele_civs',
    chapter: 2,
    stageCode: 'Ch2-03',
    title: '天城五脉与碑林非文字记录对照',
    requiredClueIds: ['clue_xi_m05_five_civ_division', 'clue_xi_m06_wordless_records'],
    grantsPlotFlag: 'flag_xi_ch2_stele_compare_done',
    revisionClueIds: ['clue_xi_m05_five_civ_division', 'clue_xi_m06_wordless_records'],
    revisionNote:
      '【Ch2-03 碑林跨脉对照修订】非文字记录方式相异不等于所记对象相同；现有证据仅显示不同文明对相近异常留下过记载，且断碑中断既可能是人为封存也可能是历法失传，不作单一抹杀定论。',
    confidence: '中（记录形式已辨，同源性保留开放）',
  },
  {
    id: 'xi_ch2_compare_lost_contact',
    chapter: 2,
    stageCode: 'Ch2-05',
    title: '《文明断层》跨区年表校核',
    requiredClueIds: [
      'clue_xi_m05_sky_city_multi_civ',
      'clue_xi_m06_wordless_records',
      'clue_xi_ch2_cultivation_path',
      'clue_xi_ch2_life_path',
      'clue_xi_m06_civilization_gap',
    ],
    grantsPlotFlag: 'flag_xi_ch2_lost_contact_compare',
    revisionClueIds: [
      'clue_xi_m05_sky_city_multi_civ',
      'clue_xi_m06_civilization_gap',
    ],
    revisionNote:
      '【Ch2-05 文明断层年表修订】五脉遗存停转年代参差错落，彼此间长期呈现独立孤行而非统一指挥覆灭的状态，断层成因仍保留多项可能。',
    confidence: '中（非同步断层已证，原因保持开放）',
  },
  {
    id: 'xi_ch2_compare_pre_war_traces',
    chapter: 2,
    stageCode: 'Ch2-07',
    title: '第二篇《战争之前的痕迹》总考',
    requiredClueIds: [
      'clue_xi_m06_civilization_gap',
      'clue_xi_m09_altar_convergence',
      'clue_xi_m09_pre_war_anomaly',
    ],
    grantsPlotFlag: 'flag_xi_ch2_pre_war_synthesis',
    revisionClueIds: [
      'clue_xi_m06_civilization_gap',
      'clue_xi_m09_altar_convergence',
      'clue_xi_m09_pre_war_anomaly',
    ],
    revisionNote:
      '【Ch2-07 第二篇终校修订】祭坛底层刻痕年代明确早于已知黑暗战争，证明已知战争不足以解释全部异常；然时间先后并不等同于直接因果，战争具体脉络留待第三篇实地勘测。',
    confidence: '中（早于战争实证成立；因果与源头仍严格留白）',
  },
];

export const XI_CH3_CLUE_COMPARES: XiClueCompareDef[] = [
  {
    id: 'xi_ch3_compare_history_confusion',
    chapter: 3,
    stageCode: 'Ch3-05',
    title: '第三篇《历史的混淆》跨篇总校（XI-E08）',
    requiredClueIds: [
      'clue_xi_m10_war_records',
      'clue_xi_ch3_dark_erosion',
      'clue_xi_ch3_war_remains',
      'clue_xi_m10_pre_war_anomaly',
    ],
    grantsPlotFlag: 'flag_xi_ch3_compare_confusion_done',
    revisionClueIds: [
      'clue_xi_m10_war_records',
      'clue_xi_ch3_dark_erosion',
      'clue_xi_ch3_war_remains',
      'clue_xi_m10_pre_war_anomaly',
    ],
    revisionNote:
      '【Ch3-05《历史的混淆》总校定论（XI-E08）】黑暗战争真实发生，但黑暗战争不能解释所有异常；部分异常早于已知战争，部分战后异常亦无明确战争因果（所有原始证据完整保留未删）。',
    confidence: '高（战争真实性与非单一解释界限已实证；终极源头留白）',
  },
  {
    id: 'xi_ch3_compare_farther_shore',
    chapter: 3,
    stageCode: 'Ch3-07',
    title: '第三篇《更远的彼岸》终考归档',
    requiredClueIds: [
      'clue_xi_m13_unclassified_deep',
      'clue_xi_m13_cross_region_link',
      'clue_xi_m10_pre_war_anomaly',
    ],
    grantsPlotFlag: 'flag_xi_ch3_final_synthesis_done',
    revisionClueIds: [
      'clue_xi_m13_unclassified_deep',
      'clue_xi_m13_cross_region_link',
      'clue_xi_m10_pre_war_anomaly',
    ],
    revisionNote:
      '【Ch3-07 第三篇封卷归档】深谷石座刻度与古殿铜仪、五方祭坛三点成线，将无法纳入黑暗战争的异常读数一同指向「XI-M14 彼岸荒域」。是否同出一源及彼岸实情保持留白待考，绝不越界揭露诡异高原坐标。',
    confidence: '中（彼岸方向实证对位；所有异常同源性及终极源头留白）',
  },
];

export const XI_CH4_CLUE_COMPARES: XiClueCompareDef[] = [
  {
    id: 'compare_xi_ch4_cross_region_echo',
    chapter: 4,
    stageCode: 'Ch4-03',
    title: '跨区域异常回响对照',
    requiredClueIds: ['clue_xi_m14_triple_obs_ruins', 'clue_xi_m14_cross_region_anomalies'],
    grantsPlotFlag: 'flag_xi_ch4_compare_cross_region_done',
    revisionClueIds: ['clue_xi_m14_cross_region_anomalies'],
    revisionNote:
      '【Ch4-03 跨区域对照修订】经 M06、M12、M13 与 M14 四域样本交叉对照，确认三项边界结论：一、不同区域确实存在可复现的相似异常波动；二、不同年代记录者对成因的解释存在明显冲突；三、现有证据尚不足以判定这些现象来自同一源头。原始证词全部保留，不得自动合并为同源定论。',
    confidence: '中（相似性与差异实证；同源推论保持开放）',
  },
  {
    id: 'compare_xi_ch4_beyond_synthesis',
    chapter: 4,
    stageCode: 'Ch4-06',
    title: '彼岸之上跨纪元综合对照',
    requiredClueIds: [
      'clue_xi_m14_three_emperors_activity',
      'clue_xi_m15_ferry_relay_records',
      'clue_xi_m15_pollen_empress_legacy',
      'clue_xi_m15_divided_chronologies',
    ],
    grantsPlotFlag: 'flag_xi_ch4_compare_synthesis_done',
    revisionClueIds: ['clue_xi_m15_divided_chronologies', 'clue_xi_m15_beyond_obs_synthesis'],
    revisionNote:
      '【Ch4-06 跨纪元综合对照修订】综合三帝观测活动记录、花粉帝主动进攻诡异高原并陨落于高原之外的旧史、以及无尽古渡断代档案后确认：不同时期的强者与观测者曾以不同方式接触异常，彼此记录存在交叉印证，亦保留七处无法消除的年代与结论矛盾。现有证据链仅指向 M16『源头回响之地』外围调查方向，未产出任何诡异高原坐标。',
    confidence: '高（跨纪元矛盾与M16外围调查需求实证；终极源头留白）',
  },
];

export const XI_CH5_CLUE_COMPARES: XiClueCompareDef[] = [
  {
    id: 'compare_xi_ch5_grand_history',
    chapter: 5,
    stageCode: 'Ch5-02',
    title: '《上苍外围历史总考》五类证据综合考证',
    requiredClueIds: [
      'clue_xi_m16_echo_land_initial',
      'clue_xi_m16_grand_history_audit',
      'clue_xi_m14_three_emperors_activity',
      'clue_xi_m15_pollen_empress_legacy',
    ],
    grantsPlotFlag: 'flag_xi_ch5_compare_grand_history_done',
    revisionClueIds: ['clue_xi_m16_grand_history_audit'],
    revisionNote:
      '五类核心证据交叉核验完成：五大文明彼此独立、黑暗战争不能解释全部异常、三帝观测与花粉帝主动进攻高原并陨落于高原之外属各自独立史实；跨纪元记录存在深层联系，但未证实的统一组织与终极因果全部如实留白。',
    confidence: 'verified',
  },
  {
    id: 'compare_xi_ch5_anomaly_matrix',
    chapter: 5,
    stageCode: 'Ch5-03',
    title: '全卷五大区段跨区域异常对照考证',
    requiredClueIds: [
      'clue_xi_m14_cross_region_anomalies',
      'clue_xi_m16_five_band_anomalies',
    ],
    grantsPlotFlag: 'flag_xi_ch5_compare_anomaly_matrix_done',
    revisionClueIds: ['clue_xi_m16_five_band_anomalies'],
    revisionNote:
      'M01–M04、M05–M09、M10–M13、M14–M15 与 M16 五大区段频谱并列核验完成：确认跨年代异常存在可复现的共振关联，同时严格保留『相似不等于同源、现象关联不等于因果确定』边界，且未直接产出诡异高原位置。',
    confidence: 'contested',
  },
];

export const XI_ALL_CLUE_COMPARES: XiClueCompareDef[] = [
  ...XI_CH1_CLUE_COMPARES,
  ...XI_CH2_CLUE_COMPARES,
  ...XI_CH3_CLUE_COMPARES,
  ...XI_CH4_CLUE_COMPARES,
  ...XI_CH5_CLUE_COMPARES,
];

export interface XiCh4HistoricalEventDef {
  eventId: string;
  title: string;
  historySourceCategory: '三帝观测活动遗留' | '花粉帝历史遗留';
  mapEntry: string;
  entryNodeId: string;
  requiredPlotFlag: string;
  evidenceType: 'directRecord' | 'indirectEvidence';
  playerKnowledgeGained: string;
  forbiddenConclusions: string[];
}

export const XI_CH4_HISTORICAL_EVENTS: XiCh4HistoricalEventDef[] = [
  {
    eventId: 'evt_xi_ch4_yefan_obs_init',
    title: '叶凡发起古代观测活动',
    historySourceCategory: '三帝观测活动遗留',
    mapEntry: 'xi_m14_beyond_shore_wilds',
    entryNodeId: 'node_xi_m14_three_emperors_fragments',
    requiredPlotFlag: 'flag_evt_xi_ch4_yefan_obs_init',
    evidenceType: 'directRecord',
    playerKnowledgeGained:
      '确认古代曾存在由叶凡发起、针对上苍外围异常现象的长期观测活动，且观测对象跨越多个区域。',
    forbiddenConclusions: [
      '不得推断叶凡已掌握诡异高原具体坐标',
      '不得编造原著未提及的具体行动日程或战斗细节',
      '不得将叶凡设为玩家常驻队友或可挑战对象',
    ],
  },
  {
    eventId: 'evt_xi_ch4_ruthless_wushi_join',
    title: '狠人大帝与无始大帝共同参与观测',
    historySourceCategory: '三帝观测活动遗留',
    mapEntry: 'xi_m14_beyond_shore_wilds',
    entryNodeId: 'node_xi_m14_three_emperors_fragments',
    requiredPlotFlag: 'flag_evt_xi_ch4_ruthless_wushi_join',
    evidenceType: 'directRecord',
    playerKnowledgeGained:
      '确认狠人大帝与无始大帝共同参与了叶凡发起的古代观测活动，三人留下了互为补充但分类口径各有侧重的跨区域记录。',
    forbiddenConclusions: [
      '不得改写狠人大帝、无始大帝原著历史',
      '不得安排三帝本人在玩家时代重演原著历史事件',
      '不得宣称三人已形成关于诡异源头的完整定论',
    ],
  },
  {
    eventId: 'evt_xi_ch4_triple_ruins_fragments',
    title: '三重观测遗址及其资料残片',
    historySourceCategory: '三帝观测活动遗留',
    mapEntry: 'xi_m14_beyond_shore_wilds',
    entryNodeId: 'node_xi_m14_triple_obs_site',
    requiredPlotFlag: 'flag_evt_xi_ch4_triple_ruins_fragments',
    evidenceType: 'indirectEvidence',
    playerKnowledgeGained:
      '确认 M14 三重观测遗址并非祭坛或战垒，而是跨区域观测体系的残存节点之一；现存残片缺损严重，无法还原三人全部行动过程。',
    forbiddenConclusions: [
      '不得将残缺遗址解读为通往诡异高原的传送门',
      '不得由遗址布局反推出高原坐标',
    ],
  },
  {
    eventId: 'evt_xi_ch4_pollen_assault_plateau',
    title: '花粉帝主动进攻诡异高原',
    historySourceCategory: '花粉帝历史遗留',
    mapEntry: 'xi_m15_endless_ferry',
    entryNodeId: 'node_xi_m15_pollen_empress_memorial',
    requiredPlotFlag: 'flag_evt_xi_ch4_pollen_assault_plateau',
    evidenceType: 'directRecord',
    playerKnowledgeGained:
      '确认花粉帝曾主动向诡异高原发起进攻，记录印证了其进攻意志与行动方向，且该历史进程独立于三帝观测活动。',
    forbiddenConclusions: [
      '不得将花粉帝的进攻与三帝观测活动合并为同一行动',
      '不得擅自补写花粉帝进入高原内部的虚构经历',
    ],
  },
  {
    eventId: 'evt_xi_ch4_pollen_fall_outside',
    title: '花粉帝陨落于诡异高原之外',
    historySourceCategory: '花粉帝历史遗留',
    mapEntry: 'xi_m15_endless_ferry',
    entryNodeId: 'node_xi_m15_pollen_empress_memorial',
    requiredPlotFlag: 'flag_evt_xi_ch4_pollen_fall_outside',
    evidenceType: 'directRecord',
    playerKnowledgeGained:
      '确认花粉帝最终陨落于诡异高原之外，该史实为后世警示了高原威胁的真实高度，但未留下可直达高原的坐标或密径。',
    forbiddenConclusions: [
      '不得修改花粉帝陨落于高原之外的原著历史结局',
      '不得借花粉帝遗留提前揭示诡异高原坐标或开放终局挑战',
    ],
  },
];

export interface XiEndgamePrerequisiteDef {
  semanticKey:
    | 'history_total_review'
    | 'cross_region_anomaly_comparison'
    | 'ancient_observation_system_restored'
    | 'source_investigation_conclusion';
  label: string;
  sourcePlotFlag: string;
  producingStage: 'Ch5-02' | 'Ch5-03' | 'Ch5-04' | 'Ch5-06';
  producingQuestId: string;
  keyEventId: string | null;
  requiredClueIds?: string[];
  requiredCompareId?: XiClueCompareId;
  requiredAnomalyId?: string;
  requiredFacilityIds?: string[];
  requiredNodeId?: string;
  requiredPriorFlags?: string[];
  requiredNpcIds: string[];
}

export const XI_CH5_ENDGAME_PREREQUISITES: readonly XiEndgamePrerequisiteDef[] = [
  {
    semanticKey: 'history_total_review',
    label: '历史总考',
    sourcePlotFlag: 'flag_xi_prep_history_audit',
    producingStage: 'Ch5-02',
    producingQuestId: 'q_v11_ch5_02_gather_history',
    keyEventId: 'XI-E13',
    requiredClueIds: [
      'clue_xi_m01_ember_cataclysm',
      'clue_xi_m03_palace_dilu',
      'clue_xi_m14_three_emperors_activity',
      'clue_xi_m15_pollen_empress_legacy',
      'clue_xi_m16_echo_land_initial',
    ],
    requiredCompareId: 'compare_xi_ch5_grand_history',
    requiredNodeId: 'node_xi_m16_history_convergence_desk',
    requiredNpcIds: ['npc_v11_ning_wei'],
  },
  {
    semanticKey: 'cross_region_anomaly_comparison',
    label: '跨区域异常对照',
    sourcePlotFlag: 'flag_xi_prep_anomaly_matrix',
    producingStage: 'Ch5-03',
    producingQuestId: 'q_v11_ch5_03_anomaly_comparison',
    keyEventId: null,
    requiredAnomalyId: 'anom_xi_m16_source_resonance',
    requiredCompareId: 'compare_xi_ch5_anomaly_matrix',
    requiredNodeId: 'node_xi_m16_five_band_anomaly_matrix',
    requiredNpcIds: ['npc_v11_ning_wei', 'npc_v11_gongshu_shuo'],
  },
  {
    semanticKey: 'ancient_observation_system_restored',
    label: '古代观测设施恢复',
    sourcePlotFlag: 'flag_xi_prep_facility_restored',
    producingStage: 'Ch5-04',
    producingQuestId: 'q_v11_ch5_04_observation_system',
    keyEventId: 'XI-E14',
    requiredFacilityIds: [
      'xi_fac_m16_obs_main_array',
      'xi_fac_m16_history_record_core',
      'xi_fac_m16_echo_calibrator',
      'xi_fac_m16_archive_aggregator',
    ],
    requiredNpcIds: ['npc_v11_gongshu_shuo'],
  },
  {
    semanticKey: 'source_investigation_conclusion',
    label: '源头调查结论',
    sourcePlotFlag: 'flag_xi_prep_source_conclusion',
    producingStage: 'Ch5-06',
    producingQuestId: 'q_v11_ch5_06_unpassable_boundary',
    keyEventId: null,
    requiredPriorFlags: [
      'flag_xi_prep_history_audit',
      'flag_xi_prep_anomaly_matrix',
      'flag_xi_prep_facility_restored',
      'flag_xi_ch5_interrupted_investigation',
    ],
    requiredClueIds: ['clue_xi_m16_unpassable_boundary'],
    requiredNodeId: 'node_xi_m16_boundary_audit_pillar',
    requiredNpcIds: ['npc_v11_shen_yan'],
  },
] as const;

export const XI_CH5_PROJECTION_NUMERICAL_ANCHOR = {
  bossId: XI_PROJECTION_BOSS_ID,
  name: '高原始祖·无名投影',
  hp: 5e23,
  atk: 1.2e22,
  def: 4.5e22,
  critDmgReduction: 0.985,
  v11HardMaxHitPct: 0.035,
  hardCapDamagePerHit: 1.75e22,
  minimumHitsToDefeat: 29,
  legacyBossPreservedUntouched: V11_FINAL_BOSS_ID,
} as const;

export interface XiCh5WorldEventDef {
  eventId: string;
  title: string;
  category: string;
  mapEntry: string;
  entryNodeId: string;
  triggerCondition: string;
  playerKnowledgeGained: string;
  forbiddenConclusions: string[];
}

export const XI_CH5_WORLD_EVENTS: XiCh5WorldEventDef[] = [
  {
    eventId: 'evt_xi_ch5_scar_cult_collapse',
    title: '蚀痕会残余溃散与势力线收束',
    category: '原创对立势力收束',
    mapEntry: 'xi_m16_source_echo_land',
    entryNodeId: 'node_xi_m16_scar_cult_remnant_clash',
    triggerCondition: 'CH5-05 拦截蚀痕会残余成员破坏 M16 外围观测设施',
    playerKnowledgeGained:
      '确认蚀痕会因误判异常力量与内部争利彻底丧失组织能力，正式完成该原创势力线的本卷收束。',
    forbiddenConclusions: [
      '不得将蚀痕会设定为诡异高原附属组织',
      '不得将蚀痕会设定为终极幕后黑手',
    ],
  },
  {
    eventId: 'evt_xi_ch5_nameless_projection_arrival',
    title: 'XI-E15｜高原始祖·无名投影降临',
    category: '终局投影事件',
    mapEntry: 'xi_m16_source_echo_land',
    entryNodeId: 'node_xi_m16_activate_obs_system',
    triggerCondition: 'CH5-07 四项独立终局前置齐全且玩家在线手动启动 M16 外围观测体系',
    playerKnowledgeGained:
      '外围观测体系满载运行引动跨纪元回响重叠，一道身份未知的远距离无名投影显现于 M16 外围。',
    forbiddenConclusions: [
      '不得将投影本体化',
      '不得编造具体始祖身份或未公开原著历史',
      '不得允许离线或绕过四项前置触发',
    ],
  },
  {
    eventId: 'evt_xi_ch5_plateau_coords_manifested',
    title: 'XI-E16｜诡异高原坐标显现',
    category: '第十一卷终局成果',
    mapEntry: 'xi_m16_source_echo_land',
    entryNodeId: 'node_xi_m16_manifest_plateau_coords',
    triggerCondition: 'CH5-08 合法击败 boss_xi_plateau_nameless_projection 后，在线完成一次性坐标封存',
    playerKnowledgeGained:
      '借助投影溃散余波强行显现并保存诡异高原坐标，确立更深层调查方向，第十一卷主线圆满完结。',
    forbiddenConclusions: [
      '坐标显现不等于进入诡异高原',
      '坐标显现不等于解除 aboveHeavensSealed 或 ultimateCoreDeepSealed',
      '不开放 M17 深层，不触发后续原著终极战争',
    ],
  },
  {
    eventId: 'evt_xi_ch5_pickembers_epilogue',
    title: '拾烬盟三人全卷收束',
    category: '原创人物收束',
    mapEntry: 'xi_m16_source_echo_land',
    entryNodeId: 'node_xi_m16_manifest_plateau_coords',
    triggerCondition: 'CH5-08 领取完成（claimed）',
    playerKnowledgeGained:
      '沈砚留守外围维护拾烬盟防线，宁微完成《上苍外围历史总考》，公输朔继续维护外围观测设施。',
    forbiddenConclusions: [
      '不得让原创人物替代玩家完成终局战斗',
      '不得让原著人物（叶凡、狠人、无始、花粉帝、石昊等）打破既有原著保护边界',
    ],
  },
];

// =========================================================================
// Stage XI-17-P2-F1: 54 Era Relics, 16 Special Explorations, 8 Cross-Map Chains & Collection Achievements
// =========================================================================

export interface XiEraRelicMetaDef {
  code: string;
  itemId: string;
  name: string;
  category: XiRelicCategory;
  sourceMapId: string;
  sourceType:
    | 'fixed_discovery'
    | 'civilization_research'
    | 'boss_pity'
    | 'exploration_milestone'
    | 'cross_map_chain'
    | 'hidden_event';
  acquisitionSource: string;
  activeInBatch: 'P2-F1' | 'P2-F2' | 'P2-F3';
  reservedHiddenEventCode?: string;
}

export const XI_ERA_RELICS_META: readonly XiEraRelicMetaDef[] = [
  // 6 Ancient Artifacts (XI-AC01..06)
  {
    code: 'XI-AC01',
    itemId: 'relic_xi_ac01_ember_boundary_stele',
    name: 'XI-AC01 · 余烬镇界碑',
    category: 'ancient',
    sourceMapId: 'xi_m01_ember_wasteland',
    sourceType: 'fixed_discovery',
    acquisitionSource: 'M01 · 灰烬下的第二层遗迹确定性发现',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-AC02',
    itemId: 'relic_xi_ac02_nameless_bell',
    name: 'XI-AC02 · 古殿无名钟',
    category: 'ancient',
    sourceMapId: 'xi_m03_ancient_palace_ruins',
    sourceType: 'fixed_discovery',
    acquisitionSource: 'M03 · 没有神像的殿堂（偏殿无名钟座）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-AC03',
    itemId: 'relic_xi_ac03_sky_city_furnace',
    name: 'XI-AC03 · 天城百工炉心',
    category: 'ancient',
    sourceMapId: 'xi_m05_lost_sky_city',
    sourceType: 'fixed_discovery',
    acquisitionSource: 'M05 · 百工中枢确定性解锁',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-AC04',
    itemId: 'relic_xi_ac04_five_altar_core',
    name: 'XI-AC04 · 五方祭坛中枢',
    category: 'ancient',
    sourceMapId: 'xi_m09_ancient_altar',
    sourceType: 'fixed_discovery',
    acquisitionSource: 'M09 · 五方不同的答案（隐藏测度核心）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-AC05',
    itemId: 'relic_xi_ac05_broken_heaven_banner',
    name: 'XI-AC05 · 断天古战旗',
    category: 'ancient',
    sourceMapId: 'xi_m10_broken_heaven_battlefield',
    sourceType: 'fixed_discovery',
    acquisitionSource: 'M10 · 不同年代的战斗（残旗暗龛）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-AC06',
    itemId: 'relic_xi_ac06_beyond_obs_mirror',
    name: 'XI-AC06 · 彼岸观测古镜',
    category: 'ancient',
    sourceMapId: 'xi_m14_beyond_shore_wilds',
    sourceType: 'fixed_discovery',
    acquisitionSource: 'M14 · 远古观测台（古镜暗座）',
    activeInBatch: 'P2-F1',
  },

  // 12 Treasure Artifacts (XI-TR01..12)
  {
    code: 'XI-TR01',
    itemId: 'relic_xi_tr01_artisan_gold_rule',
    name: 'XI-TR01 · 百工玄金尺',
    category: 'treasure',
    sourceMapId: 'xi_m05_lost_sky_city',
    sourceType: 'civilization_research',
    acquisitionSource: 'M05 · 炼器文明研究与尺规暗格',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR02',
    itemId: 'relic_xi_tr02_sky_city_pivot',
    name: 'XI-TR02 · 天城机关枢',
    category: 'treasure',
    sourceMapId: 'xi_m05_lost_sky_city',
    sourceType: 'boss_pity',
    acquisitionSource: 'M05 · 稳空阵柱机关残库 / 遗迹首领碎片保底',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR03',
    itemId: 'relic_xi_tr03_stele_rubbing_plate',
    name: 'XI-TR03 · 无字碑林拓印盘',
    category: 'treasure',
    sourceMapId: 'xi_m06_wordless_stele_forest',
    sourceType: 'civilization_research',
    acquisitionSource: 'M06 · 历史考证与拓印石台',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR04',
    itemId: 'relic_xi_tr04_myriad_laws_token',
    name: 'XI-TR04 · 万法演武令',
    category: 'treasure',
    sourceMapId: 'xi_m07_myriad_laws_ruins',
    sourceType: 'civilization_research',
    acquisitionSource: 'M07 · 修行文明研究与演武古令龛',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR05',
    itemId: 'relic_xi_tr05_ancient_life_heart',
    name: 'XI-TR05 · 生命古木之心',
    category: 'treasure',
    sourceMapId: 'xi_m08_silent_destruction_mts',
    sourceType: 'civilization_research',
    acquisitionSource: 'M08 · 生命文明研究与古木核心石室',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR06',
    itemId: 'relic_xi_tr06_five_array_plate',
    name: 'XI-TR06 · 五方阵纹盘',
    category: 'treasure',
    sourceMapId: 'xi_m09_ancient_altar',
    sourceType: 'civilization_research',
    acquisitionSource: 'M09 · 阵法文明研究与五方接缝阵纹勘测',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR07',
    itemId: 'relic_xi_tr07_black_mist_box',
    name: 'XI-TR07 · 黑雾封存匣',
    category: 'treasure',
    sourceMapId: 'xi_m11_black_mist_border',
    sourceType: 'fixed_discovery',
    acquisitionSource: 'M11 · 异常调查与旧哨黑雾样本匣',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR08',
    itemId: 'relic_xi_tr08_myriad_bones_banner',
    name: 'XI-TR08 · 万骨战阵旗',
    category: 'treasure',
    sourceMapId: 'xi_m12_myriad_bones_plain',
    sourceType: 'boss_pity',
    acquisitionSource: 'M12 · 古兵原战阵旗架 / 遗迹首领碎片保底',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR09',
    itemId: 'relic_xi_tr09_silence_echo_stone',
    name: 'XI-TR09 · 深谷回响石',
    category: 'treasure',
    sourceMapId: 'xi_m13_eternal_silence_valley',
    sourceType: 'boss_pity',
    acquisitionSource: 'M13 · 深谷静默频谱石窟 / 异常首领碎片保底',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR10',
    itemId: 'relic_xi_tr10_beyond_obs_wheel',
    name: 'XI-TR10 · 彼岸观测轮',
    category: 'treasure',
    sourceMapId: 'xi_m14_beyond_shore_wilds',
    sourceType: 'civilization_research',
    acquisitionSource: 'M14 · 观测文明研究与观测刻轮石槽',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR11',
    itemId: 'relic_xi_tr11_endless_ferry_talisman',
    name: 'XI-TR11 · 无尽渡界符',
    category: 'treasure',
    sourceMapId: 'xi_m15_endless_ferry',
    sourceType: 'fixed_discovery',
    acquisitionSource: 'M15 · 无尽古渡专项探索与转运封存符龛',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-TR12',
    itemId: 'relic_xi_tr12_source_calibrator_disk',
    name: 'XI-TR12 · 源头校准盘',
    category: 'treasure',
    sourceMapId: 'xi_m16_source_echo_land',
    sourceType: 'fixed_discovery',
    acquisitionSource: 'M16 · 观测设施恢复后校准盘暗匣',
    activeInBatch: 'P2-F1',
  },

  // 36 Divine Artifacts (XI-DV01..36)
  // 16 Map Exploration Milestones (DV01..DV16)
  {
    code: 'XI-DV01',
    itemId: 'relic_xi_dv01_ash_patrol_lamp',
    name: 'XI-DV01 · 灰烬巡天灯',
    category: 'divine',
    sourceMapId: 'xi_m01_ember_wasteland',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M01 · 余烬荒原探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV02',
    itemId: 'relic_xi_dv02_crimson_tide_pearl',
    name: 'XI-DV02 · 赤潮定波珠',
    category: 'divine',
    sourceMapId: 'xi_m02_crimson_coast',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M02 · 血色海岸探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV03',
    itemId: 'relic_xi_dv03_rune_shard',
    name: 'XI-DV03 · 古殿镇纹片',
    category: 'divine',
    sourceMapId: 'xi_m03_ancient_palace_ruins',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M03 · 古殿遗迹探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV04',
    itemId: 'relic_xi_dv04_spatial_rift_nail',
    name: 'XI-DV04 · 断界空间钉',
    category: 'divine',
    sourceMapId: 'xi_m04_fractured_stone_plain',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M04 · 断界石原探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV05',
    itemId: 'relic_xi_dv05_artisan_seal',
    name: 'XI-DV05 · 天城百工印',
    category: 'divine',
    sourceMapId: 'xi_m05_lost_sky_city',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M05 · 失落天城探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV06',
    itemId: 'relic_xi_dv06_stele_shadow_album',
    name: 'XI-DV06 · 无字碑影册',
    category: 'divine',
    sourceMapId: 'xi_m06_wordless_stele_forest',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M06 · 无字碑林探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV07',
    itemId: 'relic_xi_dv07_myriad_laws_ring',
    name: 'XI-DV07 · 万法演武环',
    category: 'divine',
    sourceMapId: 'xi_m07_myriad_laws_ruins',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M07 · 万法遗墟探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV08',
    itemId: 'relic_xi_dv08_silent_life_seed',
    name: 'XI-DV08 · 寂灭生命种',
    category: 'divine',
    sourceMapId: 'xi_m08_silent_destruction_mts',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M08 · 寂灭山脉探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV09',
    itemId: 'relic_xi_dv09_five_altar_key',
    name: 'XI-DV09 · 五方祭纹钥',
    category: 'divine',
    sourceMapId: 'xi_m09_ancient_altar',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M09 · 古老祭坛探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV10',
    itemId: 'relic_xi_dv10_broken_heaven_record',
    name: 'XI-DV10 · 断天战痕录',
    category: 'divine',
    sourceMapId: 'xi_m10_broken_heaven_battlefield',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M10 · 断天古战场探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV11',
    itemId: 'relic_xi_dv11_black_mist_needle',
    name: 'XI-DV11 · 黑雾观测针',
    category: 'divine',
    sourceMapId: 'xi_m11_black_mist_border',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M11 · 黑雾边境探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV12',
    itemId: 'relic_xi_dv12_myriad_bones_archive',
    name: 'XI-DV12 · 万骨归档匣',
    category: 'divine',
    sourceMapId: 'xi_m12_myriad_bones_plain',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M12 · 万骨战原探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV13',
    itemId: 'relic_xi_dv13_silence_echo_core',
    name: 'XI-DV13 · 永寂回响核',
    category: 'divine',
    sourceMapId: 'xi_m13_eternal_silence_valley',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M13 · 永寂深谷探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV14',
    itemId: 'relic_xi_dv14_beyond_astrolabe',
    name: 'XI-DV14 · 彼岸观星盘',
    category: 'divine',
    sourceMapId: 'xi_m14_beyond_shore_wilds',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M14 · 彼岸荒域探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV15',
    itemId: 'relic_xi_dv15_endless_ferry_lamp',
    name: 'XI-DV15 · 无尽渡界灯',
    category: 'divine',
    sourceMapId: 'xi_m15_endless_ferry',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M15 · 无尽古渡探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV16',
    itemId: 'relic_xi_dv16_source_echo_instrument',
    name: 'XI-DV16 · 源头回响仪',
    category: 'divine',
    sourceMapId: 'xi_m16_source_echo_land',
    sourceType: 'exploration_milestone',
    acquisitionSource: 'M16 · 源头回响之地探索度 60% 里程碑',
    activeInBatch: 'P2-F1',
  },

  // 8 Cross-Map Chain Relics (DV17..DV24)
  {
    code: 'XI-DV17',
    itemId: 'relic_xi_dv17_ember_survey_scroll',
    name: 'XI-DV17 · 余烬遗迹测绘卷',
    category: 'divine',
    sourceMapId: 'xi_m06_wordless_stele_forest',
    sourceType: 'cross_map_chain',
    acquisitionSource: '跨图探索链 XI-X01（灾变之前：M01→M03→M06）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV18',
    itemId: 'relic_xi_dv18_ancient_voyage_box',
    name: 'XI-DV18 · 古代航行记录匣',
    category: 'divine',
    sourceMapId: 'xi_m09_ancient_altar',
    sourceType: 'cross_map_chain',
    acquisitionSource: '跨图探索链 XI-X02（失落的工艺：M02→M05→M09）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV19',
    itemId: 'relic_xi_dv19_five_civ_index_seal',
    name: 'XI-DV19 · 五文明索引印',
    category: 'divine',
    sourceMapId: 'xi_m09_ancient_altar',
    sourceType: 'cross_map_chain',
    acquisitionSource: '跨图探索链 XI-X03（五种不同的道路：M05→M07→M08→M09）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV20',
    itemId: 'relic_xi_dv20_war_era_calibrator',
    name: 'XI-DV20 · 战争年代校验石',
    category: 'divine',
    sourceMapId: 'xi_m13_eternal_silence_valley',
    sourceType: 'cross_map_chain',
    acquisitionSource: '跨图探索链 XI-X04（黑暗之外：M10→M11→M12→M13）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV21',
    itemId: 'relic_xi_dv21_anomaly_compare_disk',
    name: 'XI-DV21 · 异常比对记录盘',
    category: 'divine',
    sourceMapId: 'xi_m14_beyond_shore_wilds',
    sourceType: 'cross_map_chain',
    acquisitionSource: '跨图探索链 XI-X05（无法归类的记录：M06→M12→M13→M14）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV22',
    itemId: 'relic_xi_dv22_obs_restoration_rule',
    name: 'XI-DV22 · 观测遗迹修复尺',
    category: 'divine',
    sourceMapId: 'xi_m15_endless_ferry',
    sourceType: 'cross_map_chain',
    acquisitionSource: '跨图探索链 XI-X06（被分隔的观测：M07→M14→M15）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV23',
    itemId: 'relic_xi_dv23_three_emperors_obs_box',
    name: 'XI-DV23 · 三帝观测残页匣',
    category: 'divine',
    sourceMapId: 'xi_m16_source_echo_land',
    sourceType: 'cross_map_chain',
    acquisitionSource: '跨图探索链 XI-X07（三帝观测活动：M14→M15→M16）',
    activeInBatch: 'P2-F1',
  },
  {
    code: 'XI-DV24',
    itemId: 'relic_xi_dv24_source_periphery_surveyor',
    name: 'XI-DV24 · 源头外围勘测仪',
    category: 'divine',
    sourceMapId: 'xi_m16_source_echo_land',
    sourceType: 'cross_map_chain',
    acquisitionSource: '跨图探索链 XI-X08（源头外围调查：M13→M14→M15→M16）',
    activeInBatch: 'P2-F1',
  },

  // 12 Hidden Event Exclusive Relics (DV25..DV36 — reserved for P2-F2 & P2-F3 hidden events)
  {
    code: 'XI-DV25',
    itemId: 'relic_xi_dv25_emperor_footprint_rubbing',
    name: 'XI-DV25 · 帝落脚印拓片',
    category: 'divine',
    sourceMapId: 'xi_m01_ember_wasteland',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H01（帝落者：堤坝上的脚印）',
    activeInBatch: 'P2-F3',
    reservedHiddenEventCode: 'XI-H01',
  },
  {
    code: 'XI-DV26',
    itemId: 'relic_xi_dv26_skull_zone_obs_plate',
    name: 'XI-DV26 · 禁区头骨观测片',
    category: 'divine',
    sourceMapId: 'xi_m05_lost_sky_city',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H05（禁区之主：头骨禁区）',
    activeInBatch: 'P2-F3',
    reservedHiddenEventCode: 'XI-H05',
  },
  {
    code: 'XI-DV27',
    itemId: 'relic_xi_dv27_sea_wanderer_beacon',
    name: 'XI-DV27 · 界海漂泊航标',
    category: 'divine',
    sourceMapId: 'xi_m05_lost_sky_city',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H06（混元仙王：界海漂泊者）',
    activeInBatch: 'P2-F3',
    reservedHiddenEventCode: 'XI-H06',
  },
  {
    code: 'XI-DV28',
    itemId: 'relic_xi_dv28_kunpeng_nest_stone',
    name: 'XI-DV28 · 鲲鹏旧巢记录石',
    category: 'divine',
    sourceMapId: 'xi_m07_myriad_laws_ruins',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H07（鲲鹏子：未完成的归途）',
    activeInBatch: 'P2-F3',
    reservedHiddenEventCode: 'XI-H07',
  },
  {
    code: 'XI-DV29',
    itemId: 'relic_xi_dv29_amnesiac_fragment',
    name: 'XI-DV29 · 失忆者残篇',
    category: 'divine',
    sourceMapId: 'xi_m06_wordless_stele_forest',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H08（鸟爷：遗失的记忆）',
    activeInBatch: 'P2-F3',
    reservedHiddenEventCode: 'XI-H08',
  },
  {
    code: 'XI-DV30',
    itemId: 'relic_xi_dv30_immortal_gold_disk',
    name: 'XI-DV30 · 仙金年代鉴定盘',
    category: 'divine',
    sourceMapId: 'xi_m05_lost_sky_city',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H09（仙金道人：仙金的来历）',
    activeInBatch: 'P2-F3',
    reservedHiddenEventCode: 'XI-H09',
  },
  {
    code: 'XI-DV31',
    itemId: 'relic_xi_dv31_willow_branch_shadow',
    name: 'XI-DV31 · 柳枝战场留影',
    category: 'divine',
    sourceMapId: 'xi_m10_broken_heaven_battlefield',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H14（柳神：战场上的柳枝）',
    activeInBatch: 'P2-F2',
    reservedHiddenEventCode: 'XI-H14',
  },
  {
    code: 'XI-DV32',
    itemId: 'relic_xi_dv32_small_pagoda_echo',
    name: 'XI-DV32 · 古塔器物回响片',
    category: 'divine',
    sourceMapId: 'xi_m10_broken_heaven_battlefield',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H15（小塔：残缺的器物记录）',
    activeInBatch: 'P2-F2',
    reservedHiddenEventCode: 'XI-H15',
  },
  {
    code: 'XI-DV33',
    itemId: 'relic_xi_dv33_dark_history_mirror',
    name: 'XI-DV33 · 黑暗历史分辨镜',
    category: 'divine',
    sourceMapId: 'xi_m13_eternal_silence_valley',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H20（尸骸仙帝：黑暗动乱的枢纽）',
    activeInBatch: 'P2-F2',
    reservedHiddenEventCode: 'XI-H20',
  },
  {
    code: 'XI-DV34',
    itemId: 'relic_xi_dv34_pollen_era_chronicle',
    name: 'XI-DV34 · 花粉纪元残录',
    category: 'divine',
    sourceMapId: 'xi_m15_endless_ferry',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H24（花粉帝：高原之外）',
    activeInBatch: 'P2-F2',
    reservedHiddenEventCode: 'XI-H24',
  },
  {
    code: 'XI-DV35',
    itemId: 'relic_xi_dv35_ash_alliance_master_map',
    name: 'XI-DV35 · 拾烬盟总勘测图',
    category: 'divine',
    sourceMapId: 'xi_m16_source_echo_land',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H25（沈砚：最后一次外围勘察）',
    activeInBatch: 'P2-F3',
    reservedHiddenEventCode: 'XI-H25',
  },
  {
    code: 'XI-DV36',
    itemId: 'relic_xi_dv36_above_periphery_archive',
    name: 'XI-DV36 · 上苍外围总观测记录',
    category: 'divine',
    sourceMapId: 'xi_m16_source_echo_land',
    sourceType: 'hidden_event',
    acquisitionSource: '隐藏事件 XI-H26（宁微：上苍外围历史总考）',
    activeInBatch: 'P2-F3',
    reservedHiddenEventCode: 'XI-H26',
  },
] as const;

export const XI_ERA_RELIC_BY_ITEM_ID: Record<string, XiEraRelicMetaDef> = Object.fromEntries(
  XI_ERA_RELICS_META.map((r) => [r.itemId, r])
);

export interface XiSpecialExplorationDef {
  mapId: string;
  eventTitle: string;
  explorationType: string;
  primaryDiscovery: string;
  milestoneRelicCode: string;
  ancientRelicCode?: string;
  specialNodeIds: string[];
  repeatableNodeId: string;
  linkedChainIds: string[];
}

export const XI_SPECIAL_EXPLORATIONS: readonly XiSpecialExplorationDef[] = [
  {
    mapId: 'xi_m01_ember_wasteland',
    eventTitle: '灰烬下的第二层遗迹',
    explorationType: '遗迹调查',
    primaryDiscovery: '灾变之前的建筑记录（XI-AC01 余烬镇界碑）',
    milestoneRelicCode: 'XI-DV01',
    ancientRelicCode: 'XI-AC01',
    specialNodeIds: ['node_xi_m01_layered_ash', 'node_xi_m01_ac01_boundary_stele'],
    repeatableNodeId: 'node_xi_m01_repeat_ash_patrol',
    linkedChainIds: ['XI-X01'],
  },
  {
    mapId: 'xi_m02_crimson_coast',
    eventTitle: '逆向潮汐',
    explorationType: '环境调查',
    primaryDiscovery: '非海兽造成的潮汐异常与沉船海底构架',
    milestoneRelicCode: 'XI-DV02',
    specialNodeIds: ['node_xi_m02_env_echo', 'node_xi_m02_reverse_tide_structure'],
    repeatableNodeId: 'node_xi_m02_repeat_tide_patrol',
    linkedChainIds: ['XI-X02'],
  },
  {
    mapId: 'xi_m03_ancient_palace_ruins',
    eventTitle: '没有神像的殿堂',
    explorationType: '古代机关',
    primaryDiscovery: '古殿外围观测设施记录（XI-AC02 古殿无名钟）',
    milestoneRelicCode: 'XI-DV03',
    ancientRelicCode: 'XI-AC02',
    specialNodeIds: ['node_xi_m03_nameless_record', 'node_xi_m03_nameless_bell'],
    repeatableNodeId: 'node_xi_m03_repeat_palace_patrol',
    linkedChainIds: ['XI-X01'],
  },
  {
    mapId: 'xi_m04_fractured_stone_plain',
    eventTitle: '裂隙的另一端',
    explorationType: '空间调查',
    primaryDiscovery: '空间锚点和裂隙坐标残片对照',
    milestoneRelicCode: 'XI-DV04',
    specialNodeIds: [
      'node_xi_m04_spatial_rift',
      'node_xi_m04_rift_anchor_nodes',
      'node_xi_m04_rift_other_side_echo',
    ],
    repeatableNodeId: 'node_xi_m04_repeat_rift_patrol',
    linkedChainIds: [],
  },
  {
    mapId: 'xi_m05_lost_sky_city',
    eventTitle: '百工中枢',
    explorationType: '文明探索',
    primaryDiscovery: '炼器文明技术（XI-AC03 天城百工炉心）',
    milestoneRelicCode: 'XI-DV05',
    ancientRelicCode: 'XI-AC03',
    specialNodeIds: ['node_xi_m05_artisan_array_audit', 'node_xi_m05_artisan_core_relic'],
    repeatableNodeId: 'node_xi_m05_repeat_artisan_patrol',
    linkedChainIds: ['XI-X02', 'XI-X03'],
  },
  {
    mapId: 'xi_m06_wordless_stele_forest',
    eventTitle: '缺失的内容',
    explorationType: '历史考证',
    primaryDiscovery: '不同时代的非文字碑文记录',
    milestoneRelicCode: 'XI-DV06',
    specialNodeIds: [
      'node_xi_m06_nonverbal_records',
      'node_xi_m06_isolation_gaps',
      'node_xi_m06_x01_precataclysm_stele',
    ],
    repeatableNodeId: 'node_xi_m06_repeat_stele_patrol',
    linkedChainIds: ['XI-X01', 'XI-X05'],
  },
  {
    mapId: 'xi_m07_myriad_laws_ruins',
    eventTitle: '没有传人的演武场',
    explorationType: '知识探索',
    primaryDiscovery: '修行文明演武机关与跨纪元夹层观测残录',
    milestoneRelicCode: 'XI-DV07',
    specialNodeIds: [
      'node_xi_m07_martial_ruins_field',
      'node_xi_m07_cross_era_obs_fragments',
    ],
    repeatableNodeId: 'node_xi_m07_repeat_martial_patrol',
    linkedChainIds: ['XI-X03', 'XI-X06'],
  },
  {
    mapId: 'xi_m08_silent_destruction_mts',
    eventTitle: '生命停止之后',
    explorationType: '生命调查',
    primaryDiscovery: '生命文明抗衡衰竭与异常凋零辨析',
    milestoneRelicCode: 'XI-DV08',
    specialNodeIds: ['node_xi_m08_life_valley_field', 'node_xi_m08_decay_differentiation'],
    repeatableNodeId: 'node_xi_m08_repeat_life_patrol',
    linkedChainIds: ['XI-X03'],
  },
  {
    mapId: 'xi_m09_ancient_altar',
    eventTitle: '五方不同的答案',
    explorationType: '设施调查',
    primaryDiscovery: '五文明年代差异（XI-AC04 五方祭坛中枢）',
    milestoneRelicCode: 'XI-DV09',
    ancientRelicCode: 'XI-AC04',
    specialNodeIds: ['node_xi_m09_hidden_outer_record', 'node_xi_m09_ac04_altar_core'],
    repeatableNodeId: 'node_xi_m09_repeat_altar_patrol',
    linkedChainIds: ['XI-X02', 'XI-X03'],
  },
  {
    mapId: 'xi_m10_broken_heaven_battlefield',
    eventTitle: '不同年代的战斗',
    explorationType: '战争调查',
    primaryDiscovery: '不同战争独立断代记录（XI-AC05 断天古战旗）',
    milestoneRelicCode: 'XI-DV10',
    ancientRelicCode: 'XI-AC05',
    specialNodeIds: ['node_xi_m10_war_layers_survey', 'node_xi_m10_ac05_banner_relic'],
    repeatableNodeId: 'node_xi_m10_repeat_war_patrol',
    linkedChainIds: ['XI-X04'],
  },
  {
    mapId: 'xi_m11_black_mist_border',
    eventTitle: '侵蚀的范围',
    explorationType: '异常观测',
    primaryDiscovery: '黑雾异常与非黑暗折光边界特征',
    milestoneRelicCode: 'XI-DV11',
    specialNodeIds: ['node_xi_m11_black_mist_field', 'node_xi_m11_erosion_boundary_markers'],
    repeatableNodeId: 'node_xi_m11_repeat_mist_patrol',
    linkedChainIds: ['XI-X04'],
  },
  {
    mapId: 'xi_m12_myriad_bones_plain',
    eventTitle: '谁的遗骸',
    explorationType: '历史调查',
    primaryDiscovery: '多场战争遗骸氧化层断代档案',
    milestoneRelicCode: 'XI-DV12',
    specialNodeIds: ['node_xi_m12_bone_plain_field', 'node_xi_m12_remains_chronology_sort'],
    repeatableNodeId: 'node_xi_m12_repeat_bones_patrol',
    linkedChainIds: ['XI-X04', 'XI-X05'],
  },
  {
    mapId: 'xi_m13_eternal_silence_valley',
    eventTitle: '无法归类的异常',
    explorationType: '综合调查',
    primaryDiscovery: '战争之外的异常证据与源头外围方向',
    milestoneRelicCode: 'XI-DV13',
    specialNodeIds: ['node_xi_m13_anom_deep_silence', 'node_xi_m13_x08_source_bearing'],
    repeatableNodeId: 'node_xi_m13_repeat_silence_patrol',
    linkedChainIds: ['XI-X04', 'XI-X05', 'XI-X08'],
  },
  {
    mapId: 'xi_m14_beyond_shore_wilds',
    eventTitle: '远古观测台',
    explorationType: '文明观测',
    primaryDiscovery: '早期跨纪元观测体系（XI-AC06 彼岸观测古镜）',
    milestoneRelicCode: 'XI-DV14',
    ancientRelicCode: 'XI-AC06',
    specialNodeIds: ['node_xi_m14_triple_obs_site', 'node_xi_m14_ac06_obs_mirror'],
    repeatableNodeId: 'node_xi_m14_repeat_beyond_patrol',
    linkedChainIds: ['XI-X05', 'XI-X06', 'XI-X07', 'XI-X08'],
  },
  {
    mapId: 'xi_m15_endless_ferry',
    eventTitle: '被分隔的记录',
    explorationType: '跨区域探索',
    primaryDiscovery: '不同纪元观测资料封存汇集',
    milestoneRelicCode: 'XI-DV15',
    specialNodeIds: ['node_xi_m15_divided_chronology_vault', 'node_xi_m15_ferry_relay_restore'],
    repeatableNodeId: 'node_xi_m15_repeat_ferry_patrol',
    linkedChainIds: ['XI-X06', 'XI-X07', 'XI-X08'],
  },
  {
    mapId: 'xi_m16_source_echo_land',
    eventTitle: '被切断的观测链',
    explorationType: '终局前调查',
    primaryDiscovery: '诡异高原外围观测校准链与总考证据（XI-TR12 / XI-DV16）',
    milestoneRelicCode: 'XI-DV16',
    specialNodeIds: [
      'node_xi_m16_interrupted_logs',
      'node_xi_m16_tr12_calibrator_disk',
      'node_xi_m16_x08_periphery_convergence',
    ],
    repeatableNodeId: 'node_xi_m16_repeat_echo_patrol',
    linkedChainIds: ['XI-X07', 'XI-X08'],
  },
] as const;

export interface XiCrossMapChainDef {
  chainId: string;
  code: 'XI-X01' | 'XI-X02' | 'XI-X03' | 'XI-X04' | 'XI-X05' | 'XI-X06' | 'XI-X07' | 'XI-X08';
  title: string;
  routeLabel: string;
  stationNodeIds: readonly string[];
  requiredClueIds?: readonly string[];
  flagId: string;
  rewardRelicId: string;
  rewardClueId?: string;
  rewardCivKey?: XiCivilizationKey;
  rewardCivPoints?: number;
  repeatRewardItemId: string;
  summary: string;
}

export const XI_CROSS_MAP_CHAINS: readonly XiCrossMapChainDef[] = [
  {
    chainId: 'chain_xi_x01',
    code: 'XI-X01',
    title: '灾变之前',
    routeLabel: 'M01 → M03 → M06',
    stationNodeIds: [
      'node_xi_m01_ac01_boundary_stele',
      'node_xi_m03_nameless_record',
      'node_xi_m06_x01_precataclysm_stele',
    ],
    flagId: 'flag_xi_x01_completed',
    rewardRelicId: 'relic_xi_dv17_ember_survey_scroll',
    rewardCivKey: 'observation',
    rewardCivPoints: 25,
    repeatRewardItemId: 'mat_v11_pure_jade_ash',
    summary: '追踪早于已知灾变的古建筑、古殿观测室与无字碑林前灾变刻铭。',
  },
  {
    chainId: 'chain_xi_x02',
    code: 'XI-X02',
    title: '失落的工艺',
    routeLabel: 'M02 → M05 → M09',
    stationNodeIds: [
      'node_xi_m02_crimson_stele',
      'node_xi_m05_artisan_array_audit',
      'node_xi_m09_altar_arrival',
    ],
    flagId: 'flag_xi_x02_completed',
    rewardRelicId: 'relic_xi_dv18_ancient_voyage_box',
    rewardCivKey: 'forging',
    rewardCivPoints: 25,
    repeatRewardItemId: 'mat_v11_sky_gold_grain',
    summary: '串联海岸百工沉船、天城炼器阵枢与五方祭坛镶嵌工艺。',
  },
  {
    chainId: 'chain_xi_x03',
    code: 'XI-X03',
    title: '五种不同的道路',
    routeLabel: 'M05 → M07 → M08 → M09',
    stationNodeIds: [
      'node_xi_m05_five_traces_scan',
      'node_xi_m07_martial_ruins_field',
      'node_xi_m08_life_valley_field',
      'node_xi_m09_hidden_outer_record',
    ],
    flagId: 'flag_xi_x03_completed',
    rewardRelicId: 'relic_xi_dv19_five_civ_index_seal',
    rewardCivKey: 'formation',
    rewardCivPoints: 25,
    repeatRewardItemId: 'mat_v11_origin_rune_plate',
    summary: '对照炼器、阵法、修行、生命、观测五文明技术路线与交汇档案。',
  },
  {
    chainId: 'chain_xi_x04',
    code: 'XI-X04',
    title: '黑暗之外',
    routeLabel: 'M10 → M11 → M12 → M13',
    stationNodeIds: [
      'node_xi_m10_war_inscriptions',
      'node_xi_m11_black_mist_field',
      'node_xi_m12_bone_plain_field',
      'node_xi_m13_echo_relay_study',
    ],
    flagId: 'flag_xi_x04_completed',
    rewardRelicId: 'relic_xi_dv20_war_era_calibrator',
    repeatRewardItemId: 'mat_v11_weird_mist_crystal',
    summary: '不要求全清战争首领，比对战争断代、黑雾边境、古骨原与深谷非黑暗回响。',
  },
  {
    chainId: 'chain_xi_x05',
    code: 'XI-X05',
    title: '无法归类的记录',
    routeLabel: 'M06 → M12 → M13 → M14',
    stationNodeIds: [
      'node_xi_m06_anom_blank_echo',
      'node_xi_m12_anom_war_remnant',
      'node_xi_m13_anom_deep_silence',
      'node_xi_m14_x05_unclassified_match',
    ],
    flagId: 'flag_xi_x05_completed',
    rewardRelicId: 'relic_xi_dv21_anomaly_compare_disk',
    rewardClueId: 'clue_xi_m14_x05_unclassified_final',
    repeatRewardItemId: 'mat_v11_weird_mist_crystal',
    summary: '交叉检验跨越四个纪元的无法归类异常记录与空白刻痕。',
  },
  {
    chainId: 'chain_xi_x06',
    code: 'XI-X06',
    title: '被分隔的观测',
    routeLabel: 'M07 → M14 → M15',
    stationNodeIds: [
      'node_xi_m07_cross_era_obs_fragments',
      'node_xi_m14_triple_obs_site',
      'node_xi_m15_divided_chronology_vault',
    ],
    flagId: 'flag_xi_x06_completed',
    rewardRelicId: 'relic_xi_dv22_obs_restoration_rule',
    rewardCivKey: 'observation',
    rewardCivPoints: 30,
    repeatRewardItemId: 'mat_v11_origin_rune_plate',
    summary: '拼合万法遗墟夹层残片、三重观测台与古渡断代历法石窖。',
  },
  {
    chainId: 'chain_xi_x07',
    code: 'XI-X07',
    title: '三帝观测活动',
    routeLabel: 'M14 → M15 → M16',
    stationNodeIds: [
      'node_xi_m14_three_emperors_fragments',
      'node_xi_m15_ferry_relay_restore',
      'node_xi_m16_outer_obs_ruins',
    ],
    flagId: 'flag_xi_x07_completed',
    rewardRelicId: 'relic_xi_dv23_three_emperors_obs_box',
    rewardCivKey: 'observation',
    rewardCivPoints: 30,
    repeatRewardItemId: 'mat_v11_seal_core_shard',
    summary: '梳理叶凡、狠人大帝、无始大帝外围跨区观测活动历史脉络。',
  },
  {
    chainId: 'chain_xi_x08',
    code: 'XI-X08',
    title: '源头外围调查',
    routeLabel: 'M13 → M14 → M15 → M16',
    stationNodeIds: [
      'node_xi_m13_x08_source_bearing',
      'node_xi_m14_cross_region_archive',
      'node_xi_m15_m16_bearing_beacon',
      'node_xi_m16_x08_periphery_convergence',
    ],
    flagId: 'flag_xi_x08_completed',
    rewardRelicId: 'relic_xi_dv24_source_periphery_surveyor',
    repeatRewardItemId: 'mat_v11_seal_core_shard',
    summary: '汇总永寂深谷至源头回响之地全段外围证据（不提前解锁高原或越界封印）。',
  },
] as const;

const V11_MOD_ID: ModPackId = 'perfect_zhetian';

export const VOLUME11_COLLECTION_ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'ach_xi_ancient_6',
    title: '纪元古器收藏家',
    description: '收齐第十一卷全部 6 件确定性发现纪元古器（XI-AC01–XI-AC06）。',
    category: 'collection',
    conditionText: '收藏 XI-AC01 至 XI-AC06 共 6 件纪元古器',
    rewardCopper: 0,
    rewardAttrPoints: 0,
    modId: V11_MOD_ID,
  },
  {
    id: 'ach_xi_treasure_12',
    title: '纪元宝器收藏家',
    description: '收齐第十一卷全部 12 件纪元宝器（XI-TR01–XI-TR12）。',
    category: 'collection',
    conditionText: '收藏 XI-TR01 至 XI-TR12 共 12 件纪元宝器',
    rewardCopper: 0,
    rewardAttrPoints: 0,
    modId: V11_MOD_ID,
  },
  {
    id: 'ach_xi_divine_36',
    title: '纪元神器收藏家',
    description: '集齐第十一卷 36 件纪元神器（XI-DV01–XI-DV36，跨里程碑/探索链/人物事件）。',
    category: 'collection',
    conditionText: '收藏 XI-DV01 至 XI-DV36 共 36 件纪元神器',
    rewardCopper: 0,
    rewardAttrPoints: 0,
    modId: V11_MOD_ID,
  },
  {
    id: 'ach_xi_relics_54',
    title: '上苍纪元器物大师',
    description: '完整收录第十一卷全部 54 件纪元器物档案，永久铭刻上苍外围器物总录。',
    category: 'collection',
    conditionText: '收藏全部 54 件纪元器物（6 古器 + 12 宝器 + 36 神器）',
    rewardCopper: 0,
    rewardAttrPoints: 0,
    modId: V11_MOD_ID,
  },
  {
    id: 'ach_xi_cross_chains_8',
    title: '万界跨图探索行者',
    description: '贯通第十一卷全部 8 条跨地图探索链（XI-X01–XI-X08）。',
    category: 'collection',
    conditionText: '首次完成 XI-X01 至 XI-X08 共 8 条跨地图探索链',
    rewardCopper: 0,
    rewardAttrPoints: 0,
    modId: V11_MOD_ID,
  },
  {
    id: 'ach_xi_special_explorations_16',
    title: '上苍全图勘测者',
    description: '达成 M01 至 M16 全部 16 张正式地图 60% 探索里程碑与特殊探索收获。',
    category: 'collection',
    conditionText: '收齐 16 张地图里程碑神器 XI-DV01–XI-DV16',
    rewardCopper: 0,
    rewardAttrPoints: 0,
    modId: V11_MOD_ID,
  },
];

