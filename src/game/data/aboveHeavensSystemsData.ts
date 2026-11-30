import {
  V11CorruptionTierId,
  V11PurifyMethodId,
  V11SourceRefinementId,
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
export const V11_HIDDEN_GAP_MAP_ID = 'v11_gap_beginningless';
export const V11_FINAL_BOSS_ID = 'v11_boss_source_reflection';
export const V11_HIDDEN_BOSS_ID = 'v11_boss_beginningless_shadow';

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
    mapId: 'v11_outer_mist_border',
    regionName: '苍穹外沿·灰雾界廊',
    order: 1,
    baseRatePerMin: 0.6,
    costItemId: 'mat_v11_pure_jade_ash',
    costPerStep: 2,
    stepGain: 25,
    rewardEssencePerStep: 35,
    unlocksNextMapId: 'v11_broken_sky_steppe',
    grantsPlotFlagAt100: 'flag_v11_purified_outer_mist',
  },
  {
    mapId: 'v11_broken_sky_steppe',
    regionName: '碎穹古原·残道荒台',
    order: 2,
    baseRatePerMin: 1.0,
    costItemId: 'mat_v11_pure_jade_ash',
    costPerStep: 3,
    stepGain: 25,
    rewardEssencePerStep: 45,
    unlocksNextMapId: 'v11_ashen_blood_river',
    grantsPlotFlagAt100: 'flag_v11_purified_broken_sky',
  },
  {
    mapId: 'v11_ashen_blood_river',
    regionName: '灰血长河·枯骨渡口',
    order: 3,
    baseRatePerMin: 1.4,
    costItemId: 'mat_v11_sky_gold_grain',
    costPerStep: 2,
    stepGain: 25,
    rewardEssencePerStep: 55,
    unlocksNextMapId: 'v11_fallen_banner_ridge',
    grantsPlotFlagAt100: 'flag_v11_purified_ashen_river',
  },
  {
    mapId: 'v11_fallen_banner_ridge',
    regionName: '折旗古岭·先驱遗垒',
    order: 4,
    baseRatePerMin: 1.8,
    costItemId: 'mat_v11_sky_gold_grain',
    costPerStep: 3,
    stepGain: 25,
    rewardEssencePerStep: 65,
    unlocksNextMapId: 'v11_mirror_rift_canyon',
    grantsPlotFlagAt100: 'flag_v11_purified_fallen_banner',
  },
  {
    mapId: 'v11_mirror_rift_canyon',
    regionName: '映渊裂谷·虚实断层',
    order: 5,
    baseRatePerMin: 2.3,
    costItemId: 'mat_v11_weird_mist_crystal',
    costPerStep: 2,
    stepGain: 25,
    rewardEssencePerStep: 75,
    unlocksNextMapId: 'v11_eerie_stele_sanctum',
    grantsPlotFlagAt100: 'flag_v11_purified_mirror_rift',
  },
  {
    mapId: 'v11_eerie_stele_sanctum',
    regionName: '厄碑残殿·断代铭廊',
    order: 6,
    baseRatePerMin: 2.8,
    costItemId: 'mat_v11_weird_mist_crystal',
    costPerStep: 3,
    stepGain: 25,
    rewardEssencePerStep: 85,
    unlocksNextMapId: 'v11_pale_fire_altar',
    grantsPlotFlagAt100: 'flag_v11_purified_eerie_stele',
  },
  {
    mapId: 'v11_pale_fire_altar',
    regionName: '苍炎祭坛·焚源古炉',
    order: 7,
    baseRatePerMin: 3.4,
    costItemId: 'mat_v11_origin_rune_plate',
    costPerStep: 2,
    stepGain: 25,
    rewardEssencePerStep: 95,
    unlocksNextMapId: 'v11_source_mist_corridor',
    grantsPlotFlagAt100: 'flag_v11_purified_pale_fire',
  },
  {
    mapId: 'v11_source_mist_corridor',
    regionName: '源雾长廊·蚀界重门',
    order: 8,
    baseRatePerMin: 4.0,
    costItemId: 'mat_v11_origin_rune_plate',
    costPerStep: 3,
    stepGain: 25,
    rewardEssencePerStep: 110,
    unlocksNextMapId: 'v11_reflection_seal_domain',
    grantsPlotFlagAt100: 'flag_v11_purified_source_corridor',
  },
  {
    mapId: 'v11_reflection_seal_domain',
    regionName: '源头映照外域·封源古坛',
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
    mapId: 'v11_outer_mist_border',
    title: '白玉界标残柱',
    category: 'pioneer_relic',
    requiredPurificationMin: 0,
    rewardEssence: 40,
    rewardItemId: 'mat_v11_pure_jade_ash',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_jade_beacon',
    narrative: '界廊边缘矗立着一座半塌的白玉锚柱，铭文记载了先驱者首次测绘上苍外沿灰雾流速的刻度。',
  },
  {
    id: 'v11_node_sky_scar',
    mapId: 'v11_broken_sky_steppe',
    title: '碎穹剑痕古碑',
    category: 'origin_trace',
    requiredPurificationMin: 25,
    rewardEssence: 50,
    rewardItemId: 'mat_v11_sky_gold_grain',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_sky_scar',
    narrative: '一道纵贯荒台的古剑劈痕至今残留清明剑意，阻隔了数万里诡异灰雾的蔓延。',
  },
  {
    id: 'v11_node_ashen_ferry',
    mapId: 'v11_ashen_blood_river',
    title: '枯骨古渡灯盏',
    category: 'pioneer_relic',
    requiredPurificationMin: 25,
    rewardEssence: 60,
    rewardItemId: 'pill_v11_clear_source_dew',
    rewardItemCount: 2,
    grantsPlotFlag: 'flag_v11_node_ashen_ferry',
    narrative: '渡口残灯内封存着不灭净火残薪，揭示了借助阵法稳固与药露驱散双线抗蚀的法门。',
  },
  {
    id: 'v11_node_banner_oath',
    mapId: 'v11_fallen_banner_ridge',
    title: '先驱折旗誓碑',
    category: 'pioneer_relic',
    requiredPurificationMin: 25,
    rewardEssence: 70,
    rewardItemId: 'mat_v11_weird_mist_crystal',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_banner_oath',
    narrative: '残旗之下埋藏着上古仙王联军的手记：源头不可直面强攻，唯有以局部封印截断映照裂隙。',
  },
  {
    id: 'v11_node_mirror_echo',
    mapId: 'v11_mirror_rift_canyon',
    title: '虚实断层映镜',
    category: 'gap_clue',
    requiredPurificationMin: 50,
    rewardEssence: 85,
    rewardItemId: 'mat_v11_origin_rune_plate',
    rewardItemCount: 2,
    grantsPlotFlag: 'flag_v11_gap_clue_1',
    narrative: '裂谷镜壁闪过一道既无起点亦无终点的缝隙坐标——那是传闻中的隐藏奇隙【无始无终之隙】首枚星标。',
  },
  {
    id: 'v11_node_eerie_chronicle',
    mapId: 'v11_eerie_stele_sanctum',
    title: '厄碑断代残卷',
    category: 'origin_trace',
    requiredPurificationMin: 50,
    rewardEssence: 95,
    rewardItemId: 'mat_v11_origin_rune_plate',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_eerie_chronicle',
    narrative: '断代石碑记录了诡异源雾侵染诸界的周期规律，成为推演局部封源大阵的核心算法依据。',
  },
  {
    id: 'v11_node_pale_furnace',
    mapId: 'v11_pale_fire_altar',
    title: '焚源古炉火种',
    category: 'gap_clue',
    requiredPurificationMin: 50,
    rewardEssence: 110,
    rewardItemId: 'mat_v11_seal_core_shard',
    rewardItemCount: 2,
    grantsPlotFlag: 'flag_v11_gap_clue_2',
    narrative: '苍炎古炉深处沉淀着一枚不朽火种，映出【无始无终之隙】第二枚时空偏移坐标。',
  },
  {
    id: 'v11_node_corridor_lock',
    mapId: 'v11_source_mist_corridor',
    title: '蚀界重门封锁眼',
    category: 'origin_trace',
    requiredPurificationMin: 75,
    rewardEssence: 125,
    rewardItemId: 'mat_v11_seal_core_shard',
    rewardItemCount: 3,
    grantsPlotFlag: 'flag_v11_node_corridor_lock',
    narrative: '重门两侧留有历代封源阵眼接口，修复后可直接削弱源头映照外域的侵蚀暴潮。',
  },
  {
    id: 'v11_node_reflection_prism',
    mapId: 'v11_reflection_seal_domain',
    title: '映照棱镜残台',
    category: 'gap_clue',
    requiredPurificationMin: 75,
    rewardEssence: 150,
    rewardItemId: 'mat_v11_seal_core_shard',
    rewardItemCount: 4,
    grantsPlotFlag: 'flag_v11_gap_clue_3',
    narrative: '三枚时空偏移坐标在此合鸣！通往独立隐藏挑战区域【无始无终之隙】的隐秘入口已然显现。',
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
