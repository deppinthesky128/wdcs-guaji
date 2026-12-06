import {
  CraftingRecipe,
  ExplorationNodeDefinition,
  GatheringAction,
  HistoricalClueDefinition,
  ItemDefinition,
  MapDefinition,
  ModPackId,
  MonsterDefinition,
  NpcDefinition,
  PuzzleDefinition,
  QuestDefinition,
} from '../types';
import {
  XI_M17_MAP_ID,
  XI_PROJECTION_BOSS_ID,
  V11_FINAL_BOSS_ID,
  V11_HIDDEN_BOSS_ID,
  V11_SAFE_HUB_MAP_ID,
} from './aboveHeavensSystemsData';

const TITLE_BG_IMAGE = '/src/assets/images/title_bg_1795761139417.jpg';
const BAMBOO_BG_IMAGE = '/src/assets/images/map_bamboo_forest_1795761139688.jpg';
const CRIMSON_BG_IMAGE = '/src/assets/images/map_crimson_peak_1795761140785.jpg';

const MOD_ID: ModPackId = 'perfect_zhetian';
const T = 1e12; // 1 兆 = 1T

// =========================================================================
// 1. Volume 11 Official Map Topology (Stage XI-6 / XI-17: 16 Formal Playable Maps + XI-M17 Restricted Reference)
//    Minimum entry: 仙王境 (realmIndex >= 27) + flag_v11_above_heavens_coords
//    Plus dedicated non-combat V11 Safe Hub (v11_above_sanctuary_anchor)
// =========================================================================

export const VOLUME11_FORMAL_MAP_IDS: string[] = [
  'xi_m01_ember_wasteland',
  'xi_m02_crimson_coast',
  'xi_m03_ancient_palace_ruins',
  'xi_m04_fractured_stone_plain',
  'xi_m05_lost_sky_city',
  'xi_m06_wordless_stele_forest',
  'xi_m07_myriad_laws_ruins',
  'xi_m08_silent_destruction_mts',
  'xi_m09_ancient_altar',
  'xi_m10_broken_heaven_battlefield',
  'xi_m11_black_mist_border',
  'xi_m12_myriad_bones_plain',
  'xi_m13_eternal_silence_valley',
  'xi_m14_beyond_shore_wilds',
  'xi_m15_endless_ferry',
  'xi_m16_source_echo_land',
];

export const VOLUME11_MAIN_MAP_CHAIN: string[] = [
  V11_SAFE_HUB_MAP_ID,
  ...VOLUME11_FORMAL_MAP_IDS,
];

export const VOLUME11_ALL_MAP_CHAIN: string[] = [
  ...VOLUME11_MAIN_MAP_CHAIN,
  XI_M17_MAP_ID,
];

export { XI_M17_MAP_ID };

export const VOLUME11_MAPS: Record<string, MapDefinition> = {
  [V11_SAFE_HUB_MAP_ID]: {
    id: V11_SAFE_HUB_MAP_ID,
    name: '上苍·白玉锚界台',
    type: 'safe',
    zoneType: 'safe',
    sourceOrigin: 'game_original',
    chapterGroup: 1,
    stage: 'immortal',
    dangerLevel: 0,
    recommendedRealmIndex: 27,
    recommendedPower: 0,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 0,
    regionTheme: '上苍外沿安全枢纽 · 拾烬盟驻地 · 镇源古灯',
    worldHierarchyPath: ['上苍之上', '外沿安全枢纽', '白玉锚界台'],
    description:
      '循第十卷封存的上苍坐标（flag_v11_above_heavens_coords）建立的白玉古台，是拾烬盟驻地与第十一卷唯一的绝对安全枢纽及侵蚀撤离落点。',
    flavorText: '白玉石栏外灰雾翻涌如海，台心镇源古灯燃起一簇温润清火，照彻道心清明。',
    backdropImage: TITLE_BG_IMAGE,
    specialResources: ['白玉锚台静心吐纳', '镇源古灯净坛', '拾烬盟协作联络', '源质淬炼'],
    specialRuleSummary:
      '上苍安全枢纽：无敌怪与侵蚀增长；在此休整可缓降上苍侵蚀值，所有 80 临界安全撤离均无损落点于此。',
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      requiredPlotFlags: ['flag_v11_above_heavens_coords'],
    },
    v11CorruptionRatePerMin: 0,
    v11EnvMult: 0,
    v11SafeHub: true,
    subAreas: [
      { id: 'v11_hub_lamp', name: '镇源古灯台', dangerHint: '安全 · 侵蚀净化', summary: '调息驱散侵蚀与点燃古灯净坛的净地。' },
      { id: 'v11_hub_camp', name: '拾烬盟前哨', dangerHint: '安全 · 线索考证', summary: '沈砚、宁微、公输朔驻留整备与汇总档案之地。' },
      { id: 'v11_hub_forge', name: '源纹炼器坊', dangerHint: '安全 · 上苍整备', summary: '锻造抗蚀仙器与炼制清源净心露的工坊。' },
    ],
    modId: MOD_ID,
  },

  // --- 第一层：边缘区域——余烬之境（XI-M01 ~ XI-M04） ---
  xi_m01_ember_wasteland: {
    id: 'xi_m01_ember_wasteland',
    name: 'XI-M01 余烬荒原',
    type: 'adventure',
    zoneType: 'adventure',
    sourceOrigin: 'game_original',
    chapterGroup: 1,
    stage: 'immortal',
    dangerLevel: 101,
    recommendedRealmIndex: 27,
    recommendedPower: 1.66e13,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 1,
    regionTheme: '第一层 · 主线起点 · 初遇拾烬盟（R27 仙王初期）',
    worldHierarchyPath: ['上苍之上', '余烬之境', '余烬荒原'],
    description:
      '上苍之上外围的第一片焦土荒原。大战余烬尚温，却已有异常灰雾与早期灾变残迹交错显现，是全卷探索与主线起点。',
    flavorText: '灰烬随风起落，远天之外仍有几缕说不清来历的暗雾缓缓流淌。',
    backdropImage: BAMBOO_BG_IMAGE,
    prereqMapIds: [V11_SAFE_HUB_MAP_ID],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      requiredPlotFlags: ['flag_v11_above_heavens_coords'],
    },
    gatheringIds: ['gather_v11_pure_jade_ash'],
    specialResources: ['A 余烬遗材', '白玉净灰', '外围残碑线索'],
    specialRuleSummary: '侵蚀速率 R=0.6/min；第一层主线起点，初识沈砚与拾烬盟。',
    v11CorruptionRatePerMin: 0.6,
    v11EnvMult: 1.0,
    v11PowerAnchor: { recommended: 1.66e13, warning: 1.1e13 },
    modId: MOD_ID,
  },
  xi_m02_crimson_coast: {
    id: 'xi_m02_crimson_coast',
    name: 'XI-M02 血色海岸',
    type: 'adventure',
    zoneType: 'adventure',
    sourceOrigin: 'game_original',
    chapterGroup: 1,
    stage: 'immortal',
    dangerLevel: 102,
    recommendedRealmIndex: 27,
    recommendedPower: 2.1e13,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 2,
    regionTheme: '第一层 · 可选分支 · 海岸异常与赤潮调查',
    worldHierarchyPath: ['上苍之上', '余烬之境', '血色海岸'],
    description:
      '赤红海潮拍击断崖的外围海岸，海水沉积着超越当代黑暗大战年代的异质残屑（非主线唯一强制分支）。',
    flavorText: '猩红潮汐拍岸无声，沉船机关残片在潮汐退落时偶露一角。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xi_m01_ember_wasteland'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch1_01_enter_ember',
    },
    gatheringIds: ['gather_v11_pure_jade_ash', 'gather_v11_sky_gold_grain'],
    specialResources: ['B 古代金属', 'A 余烬遗材', '海岸历史线索'],
    specialRuleSummary: '侵蚀速率 R=0.9/min；可选分支，达成此处或 M04 线索均可开启 M03 古殿遗迹。',
    v11CorruptionRatePerMin: 0.9,
    v11EnvMult: 1.0,
    v11PowerAnchor: { recommended: 2.1e13, warning: 1.4e13 },
    modId: MOD_ID,
  },
  xi_m03_ancient_palace_ruins: {
    id: 'xi_m03_ancient_palace_ruins',
    name: 'XI-M03 古殿遗迹',
    type: 'adventure',
    zoneType: 'historical_trial',
    sourceOrigin: 'game_original',
    chapterGroup: 1,
    stage: 'immortal',
    dangerLevel: 103,
    recommendedRealmIndex: 27,
    recommendedPower: 2.6e13,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 3,
    regionTheme: '第一层 · 汇合核心 · 远古设施与帝落外围遗痕',
    worldHierarchyPath: ['上苍之上', '余烬之境', '古殿遗迹'],
    description:
      '耸立于第一层深处的古老殿宇遗迹（仅与接引古殿过往历史作背景关联，地图本身为原创外围遗址），内部保存着早于战争时期的观测结构。',
    flavorText: '残殿石柱刻满断代纹路，公输朔从中辨出观测而非战备的古阵气息。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xi_m01_ember_wasteland'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch1_01_enter_ember',
      anyOfConditions: [
        { completeQuestId: 'q_v11_ch1_02_remnant_traces' },
        { completeQuestId: 'q_v11_ch1_03_two_anomalies' },
        { requiredPlotFlags: ['flag_xi_m02_clue_done'] },
        { requiredPlotFlags: ['flag_xi_m04_alt_route'] },
      ],
    },
    gatheringIds: ['gather_v11_sky_gold_grain'],
    specialResources: ['C 阵纹遗刻', 'E 历史遗存', '古代设施档案'],
    specialRuleSummary: '侵蚀速率 R=1.2/min；支持由 M02 或 M04 任一分支线索汇合开放。',
    v11CorruptionRatePerMin: 1.2,
    v11EnvMult: 1.0,
    v11PowerAnchor: { recommended: 2.6e13, warning: 1.7e13 },
    modId: MOD_ID,
  },
  xi_m04_fractured_stone_plain: {
    id: 'xi_m04_fractured_stone_plain',
    name: 'XI-M04 断界石原',
    type: 'adventure',
    zoneType: 'secret_realm',
    sourceOrigin: 'game_original',
    chapterGroup: 1,
    stage: 'immortal',
    dangerLevel: 103,
    recommendedRealmIndex: 27,
    recommendedPower: 2.9e13,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 4,
    regionTheme: '第一层 · 可选分支 · 空间裂隙与界壁异常',
    worldHierarchyPath: ['上苍之上', '余烬之境', '断界石原'],
    description:
      '空间被撕扯成浮空石台的荒原，清晰展现「非黑暗型空间异常」的物理特征，亦可作为通往古殿遗迹的替代分支路线。',
    flavorText: '悬空巨石之间时有静默裂隙开合，阵灵守御着远古边界铭刻。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xi_m01_ember_wasteland'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch1_01_enter_ember',
    },
    gatheringIds: ['gather_v11_sky_gold_grain', 'gather_v11_clear_dew_herb'],
    specialResources: ['C 阵纹遗刻', '清源露草', '空间异常样本'],
    specialRuleSummary: '侵蚀速率 R=1.1/min；第一层空间分支，探索成果可用于汇合 M03。',
    v11CorruptionRatePerMin: 1.1,
    v11EnvMult: 1.0,
    v11PowerAnchor: { recommended: 2.9e13, warning: 1.9e13 },
    modId: MOD_ID,
  },

  // --- 第二层：文明与历史区域——失落的文明（XI-M05 ~ XI-M09） ---
  xi_m05_lost_sky_city: {
    id: 'xi_m05_lost_sky_city',
    name: 'XI-M05 失落天城',
    type: 'adventure',
    zoneType: 'adventure',
    sourceOrigin: 'game_original',
    chapterGroup: 2,
    stage: 'immortal',
    dangerLevel: 104,
    recommendedRealmIndex: 27,
    recommendedPower: 3.4e13,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 5,
    regionTheme: '第二层 · 主线核心入口 · 五大古文明遗址初现',
    worldHierarchyPath: ['上苍之上', '失落的文明', '失落天城'],
    description:
      '第二篇核心入口。巨型古天城中并行遗留着炼器、阵法、修行、生命、观测五大古文明设施，揭开「五文明独立研究」序幕。',
    flavorText: '百工铜柱与观星高台同城并立，却属于截然不同的古老纪元。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xi_m03_ancient_palace_ruins'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch1_06_road_to_lost_city',
    },
    gatheringIds: ['gather_v11_sky_gold_grain', 'gather_v11_weird_mist_crystal'],
    specialResources: ['B 古代金属', 'C 阵纹遗刻', '五文明初阶档案'],
    specialRuleSummary: '侵蚀速率 R=1.5/min；开放五文明分化调查（无需全部满级即可进入第三篇）。',
    v11CorruptionRatePerMin: 1.5,
    v11EnvMult: 1.05,
    v11PowerAnchor: { recommended: 3.4e13, warning: 2.2e13 },
    modId: MOD_ID,
  },
  xi_m06_wordless_stele_forest: {
    id: 'xi_m06_wordless_stele_forest',
    name: 'XI-M06 无字碑林',
    type: 'adventure',
    zoneType: 'historical_trial',
    sourceOrigin: 'game_original',
    chapterGroup: 2,
    stage: 'immortal',
    dangerLevel: 105,
    recommendedRealmIndex: 27,
    recommendedPower: 4.0e13,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 6,
    regionTheme: '第二层 · 历史考证主区 · 断代档案与缺失铭文',
    worldHierarchyPath: ['上苍之上', '失落的文明', '无字碑林'],
    description:
      '矗立着无数被刻意抹除或自然剥落文字的巨大碑林，见证上苍外围历史曾经出现多轮封存与断层。',
    flavorText: '无字石碑表面光滑如镜，只有特定观测频率下才能显出被抹去的时间印记。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xi_m05_lost_sky_city'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch2_01_lost_sky_city',
    },
    gatheringIds: ['gather_v11_weird_mist_crystal'],
    specialResources: ['E 历史遗存', '断代石拓', '观察文明档案'],
    specialRuleSummary: '侵蚀速率 R=1.8/min；以历史考证与上苍史录断代拼合为核心。',
    v11CorruptionRatePerMin: 1.8,
    v11EnvMult: 1.05,
    v11PowerAnchor: { recommended: 4.0e13, warning: 2.6e13 },
    modId: MOD_ID,
  },
  xi_m07_myriad_laws_ruins: {
    id: 'xi_m07_myriad_laws_ruins',
    name: 'XI-M07 万法遗墟',
    type: 'adventure',
    zoneType: 'secret_realm',
    sourceOrigin: 'game_original',
    chapterGroup: 2,
    stage: 'immortal',
    dangerLevel: 105,
    recommendedRealmIndex: 27,
    recommendedPower: 4.5e13,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 7,
    regionTheme: '第二层 · 可选分支 · 修行文明遗产与界海漂泊者线索',
    worldHierarchyPath: ['上苍之上', '失落的文明', '万法遗墟'],
    description:
      '演武古阵与古代修行道统残留之墟（可选分支），收录混元仙王、鲲鹏子、鸟爷、仙金道人等漂泊史痕（绝不新增第 31 境）。',
    flavorText: '演武石台残阵犹在运转，映射着失落纪元的修行道路演进。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xi_m05_lost_sky_city'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch2_02_civilization_division',
    },
    gatheringIds: ['gather_v11_weird_mist_crystal'],
    specialResources: ['E 历史遗存', 'C 阵纹遗刻', '修行文明遗稿'],
    specialRuleSummary: '侵蚀速率 R=2.0/min；可选修行分支，不影响正常迈入第三篇 M10。',
    v11CorruptionRatePerMin: 2.0,
    v11EnvMult: 1.05,
    v11PowerAnchor: { recommended: 4.5e13, warning: 3.0e13 },
    modId: MOD_ID,
  },
  xi_m08_silent_destruction_mts: {
    id: 'xi_m08_silent_destruction_mts',
    name: 'XI-M08 寂灭山脉',
    type: 'adventure',
    zoneType: 'adventure',
    sourceOrigin: 'game_original',
    chapterGroup: 2,
    stage: 'immortal',
    dangerLevel: 106,
    recommendedRealmIndex: 27,
    recommendedPower: 5.0e13,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 8,
    regionTheme: '第二层 · 可选分支 · 生命文明与生物异常调查',
    worldHierarchyPath: ['上苍之上', '失落的文明', '寂灭山脉'],
    description:
      '高危奇峰山脉（可选分支），残存古代生命文明试图抵抗衰退凋零的旧所遗址与异化生态群落。',
    flavorText: '枯脉古木间忽现新芽又瞬息灰化，记录着生命文明抗衡诡异凋零的挣扎。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xi_m05_lost_sky_city'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch2_03_wordless_stele',
    },
    gatheringIds: ['gather_v11_clear_dew_herb'],
    specialResources: ['D 生命遗质', 'F 异常核心', '生命旧所样本'],
    specialRuleSummary: '侵蚀速率 R=2.2/min；可选生命分支，可自由跳图并不阻断 M10。',
    v11CorruptionRatePerMin: 2.2,
    v11EnvMult: 1.08,
    v11PowerAnchor: { recommended: 5.0e13, warning: 3.3e13 },
    modId: MOD_ID,
  },
  xi_m09_ancient_altar: {
    id: 'xi_m09_ancient_altar',
    name: 'XI-M09 古老祭坛',
    type: 'adventure',
    zoneType: 'historical_trial',
    sourceOrigin: 'game_original',
    chapterGroup: 2,
    stage: 'immortal',
    dangerLevel: 106,
    recommendedRealmIndex: 27,
    recommendedPower: 5.6e13,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 9,
    regionTheme: '第二层 · 汇合枢纽 · 五文明交叉档案与相似异常',
    worldHierarchyPath: ['上苍之上', '失落的文明', '古老祭坛'],
    description:
      '位于第二层尽头的五方古坛。不同年代的文明仪式痕迹在此汇合，揭示了彼此相隔万古却高度相似的异常读数。',
    flavorText: '五方祭坛各自朝向不同天域，中央铭文却指向同一处未知源头回响。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xi_m05_lost_sky_city'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch2_04_different_paths',
    },
    gatheringIds: ['gather_v11_origin_rune_plate'],
    specialResources: ['C 阵纹遗刻', 'F 异常核心', '跨文明档案对照表'],
    specialRuleSummary: '侵蚀速率 R=2.4/min；第二篇汇合区，推进 Ch2-07 即开启第三篇 M10。',
    v11CorruptionRatePerMin: 2.4,
    v11EnvMult: 1.1,
    v11PowerAnchor: { recommended: 5.6e13, warning: 3.7e13 },
    modId: MOD_ID,
  },

  // --- 第三层：战争与黑暗区域——黑暗战争的另一面（XI-M10 ~ XI-M13） ---
  xi_m10_broken_heaven_battlefield: {
    id: 'xi_m10_broken_heaven_battlefield',
    name: 'XI-M10 断天古战场',
    type: 'adventure',
    zoneType: 'adventure',
    sourceOrigin: 'game_original',
    chapterGroup: 3,
    stage: 'immortal',
    dangerLevel: 107,
    recommendedRealmIndex: 28,
    recommendedPower: 1.2e14,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 10,
    regionTheme: '第三层 · R27巅峰->R28准仙帝跃迁 · 战争断代调查',
    worldHierarchyPath: ['上苍之上', '战争与黑暗', '断天古战场'],
    description:
      '第三篇核心入口（推荐准仙帝初期）。这片古战场叠加着至少三个纪元的兵戈遗痕，柳神、小塔与界海三巨头的过往见证在此交汇。',
    flavorText: '折断的帝兵残片斜插天幕，不同年代的战血层层冻结于荒原之上。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xi_m09_ancient_altar'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch2_07_pre_war_traces',
    },
    gatheringIds: ['gather_v11_origin_rune_plate', 'gather_v11_clear_dew_herb'],
    specialResources: ['A 余烬遗材', 'B 古代金属', '战争年代档案'],
    specialRuleSummary: '侵蚀速率 R=2.8/min；进入准仙帝战力梯度，首领不计入突破分类计数。',
    v11CorruptionRatePerMin: 2.8,
    v11EnvMult: 1.1,
    v11PowerAnchor: { recommended: 1.2e14, warning: 8.0e13 },
    modId: MOD_ID,
  },
  xi_m11_black_mist_border: {
    id: 'xi_m11_black_mist_border',
    name: 'XI-M11 黑雾边境',
    type: 'adventure',
    zoneType: 'adventure',
    sourceOrigin: 'game_original',
    chapterGroup: 3,
    stage: 'immortal',
    dangerLevel: 108,
    recommendedRealmIndex: 28,
    recommendedPower: 1.4e14,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 11,
    regionTheme: '第三层 · 可选分支 · 黑暗侵蚀与非黑暗异常辨析',
    worldHierarchyPath: ['上苍之上', '战争与黑暗', '黑雾边境'],
    description:
      '黑雾滚滚涌动的旧哨防线（可选分支），用于区分「传统黑暗侵蚀」与「更深层的非黑暗源头异常」（与第九卷界海黑暗机制完全隔离）。',
    flavorText: '黑雾之中隐现多处未受黑暗沾染却同样扭曲的空间残响。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xi_m10_broken_heaven_battlefield'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch3_02_war_records',
    },
    gatheringIds: ['gather_v11_weird_mist_crystal'],
    specialResources: ['F 异常核心', '黑雾对照样本'],
    specialRuleSummary: '侵蚀速率 R=3.1/min；可选调查路线，不阻断主线进入 M13。',
    v11CorruptionRatePerMin: 3.1,
    v11EnvMult: 1.12,
    v11PowerAnchor: { recommended: 1.4e14, warning: 9.5e13 },
    modId: MOD_ID,
  },
  xi_m12_myriad_bones_plain: {
    id: 'xi_m12_myriad_bones_plain',
    name: 'XI-M12 万骨战原',
    type: 'adventure',
    zoneType: 'adventure',
    sourceOrigin: 'game_original',
    chapterGroup: 3,
    stage: 'immortal',
    dangerLevel: 108,
    recommendedRealmIndex: 28,
    recommendedPower: 1.6e14,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 12,
    regionTheme: '第三层 · 可选分支 · 古兵战骨与灭世历史考证',
    worldHierarchyPath: ['上苍之上', '战争与黑暗', '万骨战原'],
    description:
      '骸骨如山、战阵遗构绵延万里的古原（可选分支），证实部分古文明衰退早于界海黑暗动乱爆发。',
    flavorText: '断戟与枯骨沉眠沙海，残存铭文保留了苍帝与羽帝时代的边缘史迹。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xi_m10_broken_heaven_battlefield'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch3_02_war_records',
    },
    gatheringIds: ['gather_v11_origin_rune_plate'],
    specialResources: ['B 古代金属', 'A 余烬遗材', '古战阵遗迹'],
    specialRuleSummary: '侵蚀速率 R=3.3/min；可选战争遗骸分支，不强制全清。',
    v11CorruptionRatePerMin: 3.3,
    v11EnvMult: 1.12,
    v11PowerAnchor: { recommended: 1.6e14, warning: 1.05e14 },
    modId: MOD_ID,
  },
  xi_m13_eternal_silence_valley: {
    id: 'xi_m13_eternal_silence_valley',
    name: 'XI-M13 永寂深谷',
    type: 'adventure',
    zoneType: 'historical_trial',
    sourceOrigin: 'game_original',
    chapterGroup: 3,
    stage: 'immortal',
    dangerLevel: 109,
    recommendedRealmIndex: 28,
    recommendedPower: 1.85e14,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 13,
    regionTheme: '第三层 · 汇合终点 · 尸骸仙帝史录与深层异常枢纽',
    worldHierarchyPath: ['上苍之上', '战争与黑暗', '永寂深谷'],
    description:
      '吞吐万古寂静的深谷（第三篇汇合终点）。在此梳理尸骸仙帝作为黑暗动乱枢纽的档案，并首次确证黑暗之上尚有更高源头。',
    flavorText: '深谷幽暗无风，唯有古老观测石简在寂静中发出微弱回响。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xi_m10_broken_heaven_battlefield'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch3_05_history_confusion',
    },
    gatheringIds: ['gather_v11_origin_rune_plate'],
    specialResources: ['E 历史遗存', 'F 异常核心', '黑暗枢纽外围史录'],
    specialRuleSummary: '侵蚀速率 R=3.6/min；不要求 M11/M12 全清即可正常汇合开启第四篇。',
    v11CorruptionRatePerMin: 3.6,
    v11EnvMult: 1.15,
    v11PowerAnchor: { recommended: 1.85e14, warning: 1.2e14 },
    modId: MOD_ID,
  },

  // --- 第四层：彼岸与源头外围——源头的回响（XI-M14 ~ XI-M16） ---
  xi_m14_beyond_shore_wilds: {
    id: 'xi_m14_beyond_shore_wilds',
    name: 'XI-M14 彼岸荒域',
    type: 'adventure',
    zoneType: 'adventure',
    sourceOrigin: 'game_original',
    chapterGroup: 4,
    stage: 'immortal',
    dangerLevel: 110,
    recommendedRealmIndex: 28,
    recommendedPower: 2.1e14,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 14,
    regionTheme: '第四层 · 第四篇核心 · 三帝观测遗迹与花粉帝外围档案',
    worldHierarchyPath: ['上苍之上', '彼岸外围', '彼岸荒域'],
    description:
      '越过深谷后映入眼帘的浩瀚彼岸荒域。此处保存了叶凡、狠人、无始留下的远古观测回廊，以及花粉帝外围抗争遗存（严守本体不可挑战边界）。',
    flavorText: '星河断崖彼端星轨交错，似曾有三位无上存在在此停驻并布下观测基台。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xi_m13_eternal_silence_valley'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch3_07_farther_shore',
    },
    gatheringIds: ['gather_v11_seal_core_shard'],
    specialResources: ['E 历史遗存', 'C 阵纹遗刻', '三帝观测台遗稿'],
    specialRuleSummary: '侵蚀速率 R=4.0/min；第四篇核心枢纽，逐步揭示跨纪元观测网。',
    v11CorruptionRatePerMin: 4.0,
    v11EnvMult: 1.15,
    v11PowerAnchor: { recommended: 2.1e14, warning: 1.4e14 },
    modId: MOD_ID,
  },
  xi_m15_endless_ferry: {
    id: 'xi_m15_endless_ferry',
    name: 'XI-M15 无尽古渡',
    type: 'adventure',
    zoneType: 'secret_realm',
    sourceOrigin: 'game_original',
    chapterGroup: 4,
    stage: 'immortal',
    dangerLevel: 111,
    recommendedRealmIndex: 28,
    recommendedPower: 2.4e14,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 15,
    regionTheme: '第四层 · 跨区中继 · 古代传讯信标与观测桥接',
    worldHierarchyPath: ['上苍之上', '彼岸外围', '无尽古渡'],
    description:
      '悬架于无垠灰潮之上的残破古渡。昔年观测者借此跨区域传递星轨与异常坐标，连接彼岸荒域与最后的源头回响之地。',
    flavorText: '石桥断裂处仍有阵光微闪，传讯晶楔静候着观测中枢的最终校频。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xi_m14_beyond_shore_wilds'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch4_03_similar_echoes',
    },
    gatheringIds: ['gather_v11_seal_core_shard'],
    specialResources: ['B 古代金属', 'F 异常核心', '古渡中继档案'],
    specialRuleSummary: '侵蚀速率 R=4.4/min；推进第四篇收束与第五篇观测设施筹备。',
    v11CorruptionRatePerMin: 4.4,
    v11EnvMult: 1.18,
    v11PowerAnchor: { recommended: 2.4e14, warning: 1.6e14 },
    modId: MOD_ID,
  },
  xi_m16_source_echo_land: {
    id: 'xi_m16_source_echo_land',
    name: 'XI-M16 源头回响之地',
    type: 'adventure',
    zoneType: 'historical_trial',
    sourceOrigin: 'game_original',
    chapterGroup: 5,
    stage: 'immortal',
    dangerLevel: 112,
    recommendedRealmIndex: 28,
    recommendedPower: 2.8e14,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 16,
    regionTheme: '第五篇 · 全卷阶段终点 · 四前置汇总与投影挑战地',
    worldHierarchyPath: ['上苍之上', '彼岸外围', '源头回响之地'],
    description:
      '第十一卷 16 张正式地图的阶段性终点。汇聚古代观测中枢遗址与前四篇全卷线索，需完成四项终局准备方可迎战【高原始祖·无名投影】并测绘高原坐标。',
    flavorText: '巨大的远古观测环形阵列缓缓苏醒，遥遥对准彼端封存万古的静默边境。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xi_m15_endless_ferry'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch4_07_source_echo',
    },
    gatheringIds: ['gather_v11_seal_core_shard'],
    specialResources: ['F 异常核心', 'E 历史遗存', '源头外围观测校准点'],
    specialRuleSummary:
      '侵蚀速率 R=4.8/min；全卷阶段性终点（四前置齐备后可迎战终局投影，胜利显现高原坐标但严守不入高原）。',
    v11CorruptionRatePerMin: 4.8,
    v11EnvMult: 1.2,
    v11PowerAnchor: { recommended: 2.8e14, warning: 1.8e14 },
    modId: MOD_ID,
  },

  // --- 受限参照区域（1 区 · 非正式可玩地图 · 禁止战斗/采集/进入高原核心） ---
  [XI_M17_MAP_ID]: {
    id: XI_M17_MAP_ID,
    name: 'XI-M17 终极禁区外围（受限参照区）',
    type: 'safe',
    zoneType: 'restricted_reference',
    restrictedReference: true,
    sourceOrigin: 'restricted_reference',
    chapterGroup: 5,
    stage: 'immortal',
    dangerLevel: 0,
    recommendedRealmIndex: 28,
    recommendedPower: 0,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'above_heavens',
    regionOrder: 17,
    regionTheme: '受限参照区域 · 仅允许外围只读观测与封印边界确认',
    worldHierarchyPath: ['上苍之上', '封印边界', '终极禁区外围（受限参照）'],
    description:
      '独立于 16 张正式可玩地图之外的受限原著关联参照区。仅允许远距离外围观测、封印边界确认与只读历史记录查阅；严禁挂机刷怪、常规采集或解除终极核心封印。',
    flavorText: '一道横贯宇宙尽头的绝壁封界静立彼方——那之后便是诡异高原真貌，此卷绝不可越雷池半步。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xi_m16_source_echo_land'],
    unlockCondition: {
      minRealmIndex: 27,
      requireImmortal: true,
      completeQuestId: 'q_v11_ch5_06_unpassable_boundary',
    },
    gatheringIds: [],
    specialResources: ['封印边界只读观测', '外围历史记录确认'],
    specialRuleSummary:
      '受限参照区（非可玩战斗图）：禁用战斗与采集；永不修改 aboveHeavensSealed / ultimateCoreDeepSealed。',
    v11CorruptionRatePerMin: 0,
    v11EnvMult: 0,
    modId: MOD_ID,
  },
};

// =========================================================================
// 2. Volume 11 NPCs (3 Official Original Characters + 2 Sanctuary Anchor Guides)
// =========================================================================

export const VOLUME11_NPCS: Record<string, NpcDefinition> = {
  npc_v11_shen_yan: {
    id: 'npc_v11_shen_yan',
    name: '沈砚',
    role: '拾烬盟首领 · 外围探索与【万界寻踪】协作人',
    mapId: V11_SAFE_HUB_MAP_ID,
    greeting:
      '欢迎来到上苍外沿，道友。我是拾烬盟的沈砚。这里没有捷径，每一步区域脉络都要靠实地勘测与实证去拼——不过拾烬盟愿意做你在余烬荒原之外最稳妥的耳目。',
    services: ['quest'],
    modId: MOD_ID,
  },
  npc_v11_ning_wei: {
    id: 'npc_v11_ning_wei',
    name: '宁微',
    role: '拾烬盟历史记录者 · 【上苍史录】编纂与断代考证',
    mapId: V11_SAFE_HUB_MAP_ID,
    greeting:
      '外围的黑暗战争只解释了一半的废墟，另一半断层埋藏在更早的文明与观测档案里。把散落的记录交给我吧，我来帮你校验年表、去伪存真。',
    services: ['quest'],
    modId: MOD_ID,
  },
  npc_v11_gongshu_shuo: {
    id: 'npc_v11_gongshu_shuo',
    name: '公输朔',
    role: '拾烬盟遗迹修复者 · 【万古遗藏】古代设施与机关研究',
    mapId: V11_SAFE_HUB_MAP_ID,
    greeting:
      '老夫公输朔，半辈子都在和失落天城与古渡的残破机关打交道。别小看那些半截石座——其中好多根本不是兵器，而是上古观测者留下的精密基台。',
    services: ['quest'],
    modId: MOD_ID,
  },
  npc_v11_lantern_keeper: {
    id: 'npc_v11_lantern_keeper',
    name: '守灯老道·白玉残魂',
    role: '上苍锚台守灯人 · 侵蚀净化与补给指点',
    mapId: V11_SAFE_HUB_MAP_ID,
    greeting:
      '能循终极古地封存的坐标踏上白玉锚界台，道友已是难得一见的仙王栋梁。上苍外沿灰雾噬心，切记侵蚀值一旦逼近 80 临界线，锚台大阵便会强行接引你安全退回。',
    services: ['quest', 'shop', 'heal'],
    shopItems: [
      { itemId: 'pill_v11_clear_source_dew', price: 3200, currency: 'spiritStones' },
      { itemId: 'mat_v11_pure_jade_ash', price: 1800, currency: 'spiritStones' },
    ],
    modId: MOD_ID,
  },
  npc_v11_seal_artisan: {
    id: 'npc_v11_seal_artisan',
    name: '封源阵师·玄青子',
    role: '古阵整备匠师 · 抗蚀器物与源纹交换',
    mapId: V11_SAFE_HUB_MAP_ID,
    greeting:
      '面对源头映照，蛮力冲杀只会徒增侵蚀。稳妥淬炼破诡真意、借观测设施摸清规律，方能立于不败之地。',
    services: ['quest', 'shop'],
    shopItems: [
      { itemId: 'mat_v11_origin_rune_plate', price: 4500, currency: 'spiritStones' },
      { itemId: 'mat_v11_seal_core_shard', price: 9000, currency: 'spiritStones' },
    ],
    modId: MOD_ID,
  },
};

// =========================================================================
// 3. Volume 11 Items (Materials, Consumables & Isolated V11 Gear with v11Bonuses)
// =========================================================================

export const VOLUME11_ITEMS: Record<string, ItemDefinition> = {
  mat_v11_pure_jade_ash: {
    id: 'mat_v11_pure_jade_ash',
    name: '白玉净灰',
    category: 'material',
    rarity: 'immortal',
    description: '白玉锚台外沿道火焚散灰雾后凝结的洁净晶灰，用于外沿区域净化、镇源净坛与道心淬炼。',
    sellPrice: 120000,
    stackable: true,
    sourceHint: '采矿/采药（苍穹外沿·灰雾界廊）/ V11 外沿怪物掉落 / 上苍兑换',
    modId: MOD_ID,
  },
  mat_v11_sky_gold_grain: {
    id: 'mat_v11_sky_gold_grain',
    name: '上苍天金砂',
    category: 'ore',
    rarity: 'immortal',
    description: '碎穹古原与灰血长河冲刷出的细密仙金砂粒，可重铸仙王道脉与锻造抗蚀护具。',
    sellPrice: 220000,
    stackable: true,
    sourceHint: '采矿（碎穹古原 / 灰血长河）/ V11 中层怪物掉落',
    modId: MOD_ID,
  },
  mat_v11_weird_mist_crystal: {
    id: 'mat_v11_weird_mist_crystal',
    name: '诡异源雾结晶',
    category: 'material',
    rarity: 'primordial',
    description: '经阵法剥离毒性后残留的诡异法则晶簇，是参悟「破诡真意」与净化映渊裂谷的关键材料。',
    sellPrice: 380000,
    stackable: true,
    sourceHint: '采集（折旗古岭 / 映渊裂谷）/ V11 深带怪物掉落',
    modId: MOD_ID,
  },
  mat_v11_origin_rune_plate: {
    id: 'mat_v11_origin_rune_plate',
    name: '源纹护道阵盘',
    category: 'spirit',
    rarity: 'primordial',
    description: '镌刻先驱净障古纹的青玉阵盘，用于「万界净障阵」淬炼与后段区域净化。',
    sellPrice: 620000,
    stackable: true,
    sourceHint: '采集（厄碑残殿 / 苍炎祭坛）/ V11 精英与首领掉落 / 工坊锻造',
    modId: MOD_ID,
  },
  mat_v11_seal_core_shard: {
    id: 'mat_v11_seal_core_shard',
    name: '封源帝纹核心片',
    category: 'spirit',
    rarity: 'primordial',
    description: '封源古坛散落的核心铭文碎片，是五重局部封印与终局神兵锻造的稀缺核心。',
    sellPrice: 1200000,
    stackable: true,
    sourceHint: '采集（源雾长廊 / 源头映照外域）/ V11 多阶段首领保底掉落 / 上苍兑换',
    modId: MOD_ID,
  },
  herb_v11_clear_dew_leaf: {
    id: 'herb_v11_clear_dew_leaf',
    name: '清源露草',
    category: 'herb',
    rarity: 'immortal',
    description: '生于灰血渡口净火边缘的莹白灵草，是炼制【清源净心露】的核心药引。',
    sellPrice: 160000,
    stackable: true,
    sourceHint: '采药（灰血长河 / 苍炎祭坛）/ 外沿怪物掉落',
    modId: MOD_ID,
  },
  pill_v11_clear_source_dew: {
    id: 'pill_v11_clear_source_dew',
    name: '清源净心露',
    category: 'pill',
    rarity: 'primordial',
    description: '上苍专属净蚀灵露：既可在第十一卷专页驱散 40 点上苍侵蚀值，亦可直接服食恢复巨额气血与修为。',
    sellPrice: 350000,
    stackable: true,
    consumeEffect: {
      healHp: 8e12,
      healQi: 2e12,
      cultivationXp: 5e14,
    },
    sourceHint: '工坊炼药（清源露草 + 白玉净灰）/ 白玉锚界台守灯人商铺 / 上苍兑换',
    modId: MOD_ID,
  },
  eq_v11_jade_source_crown: {
    id: 'eq_v11_jade_source_crown',
    name: '白玉清源道冠',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'helmet',
    reqRealmIndex: 27,
    description: '以白玉净灰与上苍天金砂炼成的仙王抗蚀道冠，护持识海清明。',
    sellPrice: 2800000,
    stackable: false,
    baseStats: {
      maxHp: 4.0e10,
      def: 3.3e9,
      atk: 1.35e9,
      dmgReduction: 0.05,
    },
    v11Bonuses: {
      corruptionResist: 0.08,
      weirdDmgPct: 0.06,
      sourceAffinityPct: 0.04,
    },
    sourceHint: '工坊炼器 / 上苍源质兑换 / 灰血摆渡灵掉落',
    modId: MOD_ID,
  },
  eq_v11_origin_barrier_robe: {
    id: 'eq_v11_origin_barrier_robe',
    name: '万界净障玄袍',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'top',
    reqRealmIndex: 27,
    description: '织入源纹护道阵盘的玄白法袍，大幅削减上苍灰雾侵蚀速率并强化防御。',
    sellPrice: 3600000,
    stackable: false,
    baseStats: {
      maxHp: 6.2e10,
      def: 4.9e9,
      atk: 1.75e9,
      dmgReduction: 0.06,
    },
    v11Bonuses: {
      corruptionResist: 0.1,
      weirdDmgPct: 0.05,
      sourceAffinityPct: 0.05,
    },
    sourceHint: '工坊炼器 / 映渊镜狱使保底掉落',
    modId: MOD_ID,
  },
  eq_v11_weird_bane_belt: {
    id: 'eq_v11_weird_bane_belt',
    name: '破诡镇魂玉带',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'belt',
    reqRealmIndex: 27,
    description: '嵌有诡异源雾结晶与净火符纹的仙王腰带，稳固丹田真元并提升破诡伤害。',
    sellPrice: 3100000,
    stackable: false,
    baseStats: {
      maxHp: 4.6e10,
      def: 3.6e9,
      atk: 2.15e9,
      armorPen: 0.06,
    },
    v11Bonuses: {
      corruptionResist: 0.07,
      weirdDmgPct: 0.08,
      sourceAffinityPct: 0.04,
    },
    sourceHint: '工坊炼器 / 蚀界重门守望者掉落',
    modId: MOD_ID,
  },
  eq_v11_seal_origin_sword: {
    id: 'eq_v11_seal_origin_sword',
    name: '封源镇界神剑',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'weapon',
    weaponType: 'sword',
    reqRealmIndex: 27,
    description: '融汇封源帝纹核心片锻造的镇界古剑，对上苍多阶段诡异首领具备极强破盾克制。',
    sellPrice: 5800000,
    stackable: false,
    baseStats: {
      atk: 5.2e9,
      def: 2.5e9,
      maxHp: 3.3e10,
      comprehension: 2400,
      critRate: 0.14,
      armorPen: 0.16,
      swordQiDmg: 0.24,
    },
    v11Bonuses: {
      corruptionResist: 0.06,
      weirdDmgPct: 0.14,
      sourceAffinityPct: 0.06,
    },
    sourceHint: '工坊炼器 / 上苍源质兑换 / 源头映照之灵保底掉落',
    modId: MOD_ID,
  },
  eq_v11_beginningless_ring: {
    id: 'eq_v11_beginningless_ring',
    name: '无始无终·源隙古戒',
    category: 'equipment',
    rarity: 'primordial',
    slot: 'ring1',
    reqRealmIndex: 28,
    description: '自隐藏挑战地【无始无终之隙】凝结的时空古戒，象征超越常规仙王极限的荣誉。',
    sellPrice: 9500000,
    stackable: false,
    baseStats: {
      atk: 4.4e9,
      def: 2.7e9,
      maxHp: 3.7e10,
      critRate: 0.08,
      dodgeRate: 0.04,
    },
    v11Bonuses: {
      corruptionResist: 0.1,
      weirdDmgPct: 0.17,
      sourceAffinityPct: 0.08,
    },
    sourceHint: '隐藏挑战首领【无始无终·源隙古影】保底掉落',
    modId: MOD_ID,
  },
  // === 第一篇《余烬之境》物证信物与两件独立藏品 (XI-AC02 / XI-DV03) ===
  item_xi_ch1_ember_rubbing: {
    id: 'item_xi_ch1_ember_rubbing',
    name: '余烬残刻拓片',
    category: 'material',
    rarity: 'rare',
    description: '自 XI-M01 余烬荒原焦土断崖下拓印的残碑拓片，夹杂早于近代大战的干涸道纹刻痕。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '第一篇探索：XI-M01 焦土断崖残刻',
    modId: MOD_ID,
  },
  item_xi_ch1_copper_pivot: {
    id: 'item_xi_ch1_copper_pivot',
    name: '断代观测铜枢',
    category: 'material',
    rarity: 'immortal',
    description: '古殿偏廊采集的古代观星测脉机关残件，用于修复「外围测脉铜仪」。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '第一篇探索：XI-M03 偏廊断代观测铜枢',
    modId: MOD_ID,
  },
  item_xi_ch1_lost_city_coords: {
    id: 'item_xi_ch1_lost_city_coords',
    name: '失落天城外围坐标',
    category: 'spirit',
    rarity: 'immortal',
    description: '经修复后的古殿测脉铜仪指针稳定的星纹坐标，指示西北云海之外尚有一座古代城池遗址。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '第一篇探索：XI-M03 测脉铜仪稳定星纹读数',
    modId: MOD_ID,
  },
  relic_xi_ac02_nameless_bell: {
    id: 'relic_xi_ac02_nameless_bell',
    name: 'XI-AC02 · 古殿无名钟',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元古器 · B 守御型 · 非主线必需】出自 XI-M03 古殿遗迹偏殿无名钟座：防御 +3.0%、生命 +2.5%、减伤 +1.0%，受首领重击时额外减伤 2%（收录于 Mod 独立图鉴桶，不替代原版装备）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M03 修复外围铜仪后，清理偏殿【无名古钟座】确定性获取',
    modId: MOD_ID,
  },
  relic_xi_dv03_rune_shard: {
    id: 'relic_xi_dv03_rune_shard',
    name: 'XI-DV03 · 古殿镇纹片',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · A 攻伐型 · 非主线必需】出自 XI-M03 古殿遗迹探索度 60% 里程碑：伤害增幅 +1.2%（收录于 Mod 独立图鉴桶，不构成主线解锁条件）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M03 古殿遗迹探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  // === 第二篇《失落的文明》13 件官方器物 + XI-X02/X03 终结藏品 (Gemini 清单定稿) ===
  relic_xi_ac03_sky_city_furnace: {
    id: 'relic_xi_ac03_sky_city_furnace',
    name: 'XI-AC03 · 天城百工炉心',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元古器 · 炼器文明 · 非主线必需】完成 Ch2-04 天城外围百工校验台修复后于 M05 百工中枢确定性获取（仅作收藏与炼器档案佐证）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M05 修复外围校验台后于百工中枢确定性解锁',
    modId: MOD_ID,
  },
  relic_xi_tr01_artisan_gold_rule: {
    id: 'relic_xi_tr01_artisan_gold_rule',
    name: 'XI-TR01 · 百工玄金尺',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 炼器文明 · 非主线必需】用于校准不同古老工坊度量刻度的玄金古尺，于 M05 百工遗构专项探索确定性获取。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M05 百工遗构专项探索 / 炼器文明研究节点确定性获取',
    modId: MOD_ID,
  },
  relic_xi_tr02_sky_city_pivot: {
    id: 'relic_xi_tr02_sky_city_pivot',
    name: 'XI-TR02 · 天城机关枢',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 阵法文明 · 非主线必需】封存有天城稳空阵柱榫卯模组的小型古枢，于 M05 阵枢残库探索确定性获取。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M05 遗迹阵枢保底探索 / 阵法文明研究节点确定性获取',
    modId: MOD_ID,
  },
  relic_xi_dv05_artisan_seal: {
    id: 'relic_xi_dv05_artisan_seal',
    name: 'XI-DV05 · 天城百工印',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 炼器文明 · 非主线必需】XI-M05 失落天城探索度达到 60% 里程碑确定性发放的百工度量遗印。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M05 失落天城探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_tr03_stele_rubbing_plate: {
    id: 'relic_xi_tr03_stele_rubbing_plate',
    name: 'XI-TR03 · 无字碑林拓印盘',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 观测文明 · 非主线必需】用于辅助解析无字碑林频谱与投影刻痕的古拓盘，于 M06 碑林专项探索确定性获取。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M06 无字碑林专项探索 / 观测文明研究节点确定性获取',
    modId: MOD_ID,
  },
  relic_xi_dv06_stele_shadow_album: {
    id: 'relic_xi_dv06_stele_shadow_album',
    name: 'XI-DV06 · 无字碑影册',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 观测文明 · 非主线必需】XI-M06 无字碑林探索度达到 60% 里程碑确定性发放的碑影留存册。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M06 无字碑林探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_tr04_myriad_laws_token: {
    id: 'relic_xi_tr04_myriad_laws_token',
    name: 'XI-TR04 · 万法演武令',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 修行文明 · 可选收藏】源自可选区域 XI-M07 万法遗墟的古代演武验证铜令（绝不阻塞主线）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '可选 XI-M07 万法遗墟演武遗台探索确定性获取',
    modId: MOD_ID,
  },
  relic_xi_dv07_myriad_laws_ring: {
    id: 'relic_xi_dv07_myriad_laws_ring',
    name: 'XI-DV07 · 万法演武环',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 修行文明 · 可选收藏】可选区域 XI-M07 万法遗墟探索度达到 60% 里程碑确定性发放。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '可选 XI-M07 万法遗墟探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_tr05_ancient_life_heart: {
    id: 'relic_xi_tr05_ancient_life_heart',
    name: 'XI-TR05 · 生命古木之心',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 生命文明 · 可选收藏】源自可选区域 XI-M08 寂灭山脉生命旧所的生态核样本（绝不阻塞主线）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '可选 XI-M08 寂灭山脉生命旧所探索确定性获取',
    modId: MOD_ID,
  },
  relic_xi_dv08_silent_life_seed: {
    id: 'relic_xi_dv08_silent_life_seed',
    name: 'XI-DV08 · 寂灭生命种',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 生命文明 · 可选收藏】可选区域 XI-M08 寂灭山脉探索度达到 60% 里程碑确定性发放。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '可选 XI-M08 寂灭山脉探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_ac04_five_altar_core: {
    id: 'relic_xi_ac04_five_altar_core',
    name: 'XI-AC04 · 五方祭坛中枢',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元古器 · 阵法文明 · 非主线必需】完成 Ch2-06 祭坛勘测后于 XI-M09 五方祭台隐藏中枢确定性获取。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M09 古老祭坛完成 Ch2-06 勘测后于隐藏中枢点确定性获取',
    modId: MOD_ID,
  },
  relic_xi_tr06_five_array_plate: {
    id: 'relic_xi_tr06_five_array_plate',
    name: 'XI-TR06 · 五方阵纹盘',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 阵法文明 · 非主线必需】刻有五方祭台镶嵌接缝刻度图谱的石盘，于 M09 祭坛专项探索确定性获取。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M09 古老祭坛专项探索保底获取',
    modId: MOD_ID,
  },
  relic_xi_dv09_five_altar_key: {
    id: 'relic_xi_dv09_five_altar_key',
    name: 'XI-DV09 · 五方祭纹钥',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 阵法文明 · 非主线必需】XI-M09 古老祭坛探索度达到 60% 里程碑确定性发放的五方测度铭钥。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M09 古老祭坛探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv18_ancient_voyage_box: {
    id: 'relic_xi_dv18_ancient_voyage_box',
    name: 'XI-DV18 · 古代航行记录匣',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 跨图探索链 XI-X02「失落的工艺」终结藏品 · 非主线必需】汇总 M02、M05、M09 工艺遗存后确定性激活。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '跨图探索链 XI-X02（M02 → M05 → M09）全部完成确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv19_five_civ_index_seal: {
    id: 'relic_xi_dv19_five_civ_index_seal',
    name: 'XI-DV19 · 五文明索引印',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 跨图探索链 XI-X03「五种不同的道路」终结藏品 · 可选】贯通 M05、M07、M08、M09 五脉档案后确定性激活。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '跨图探索链 XI-X03（M05 → M07 → M08 → M09）全部完成确定性授予',
    modId: MOD_ID,
  },
  // === 第三篇《黑暗战争的另一面》11 件官方器物 (Gemini 清单定稿 + XI-DV21/DV33 仅保留定义) ===
  relic_xi_ac05_broken_heaven_banner: {
    id: 'relic_xi_ac05_broken_heaven_banner',
    name: 'XI-AC05 · 断天古战旗',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元古器 · 非主线必需】断天古战场遗迹战痕校验台局部修复后于古战台暗龛确定性获取的古战残旗。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M10 断天古战场修复校验台后于可选战旗暗龛确定性获取',
    modId: MOD_ID,
  },
  relic_xi_tr07_black_mist_box: {
    id: 'relic_xi_tr07_black_mist_box',
    name: 'XI-TR07 · 黑雾封存匣',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 可选收藏】补齐 XI-16 清单之黑雾边境封存样本匣，记录黑雾与非黑暗折光之界限（绝不阻塞主线）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '可选 XI-M11 黑雾边境专项探索确定性获取',
    modId: MOD_ID,
  },
  relic_xi_tr08_myriad_bones_banner: {
    id: 'relic_xi_tr08_myriad_bones_banner',
    name: 'XI-TR08 · 万骨战阵旗',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 可选收藏】采自可选区域 XI-M12 万骨战原的残阵令旗，铭刻多段战层酸化断代痕迹（绝不阻塞主线）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '可选 XI-M12 万骨战原专项探索确定性获取',
    modId: MOD_ID,
  },
  relic_xi_tr09_silence_echo_stone: {
    id: 'relic_xi_tr09_silence_echo_stone',
    name: 'XI-TR09 · 深谷回响石',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 非主线必需】采集自 XI-M13 永寂深谷专项勘测点，承载深谷静默频谱刻度而不激活终极禁区设施。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M13 永寂深谷专项探索保底确定性获取',
    modId: MOD_ID,
  },
  relic_xi_dv10_broken_heaven_record: {
    id: 'relic_xi_dv10_broken_heaven_record',
    name: 'XI-DV10 · 断天战痕录',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 非主线必需】XI-M10 断天古战场探索度达到 60% 里程碑确定性发放的古战场战痕图录。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M10 断天古战场探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv11_black_mist_needle: {
    id: 'relic_xi_dv11_black_mist_needle',
    name: 'XI-DV11 · 黑雾观测针',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 可选收藏】可选区域 XI-M11 黑雾边境探索度达到 60% 里程碑确定性发放的折光辨异金针。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '可选 XI-M11 黑雾边境探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv12_myriad_bones_archive: {
    id: 'relic_xi_dv12_myriad_bones_archive',
    name: 'XI-DV12 · 万骨归档匣',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 可选收藏】可选区域 XI-M12 万骨战原探索度达到 60% 里程碑确定性发放的古兵断代档案匣。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '可选 XI-M12 万骨战原探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv13_silence_echo_core: {
    id: 'relic_xi_dv13_silence_echo_core',
    name: 'XI-DV13 · 永寂回响核',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 非主线必需】XI-M13 永寂深谷探索度达到 60% 里程碑确定性发放的静默观测古核。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M13 永寂深谷探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv20_war_era_calibrator: {
    id: 'relic_xi_dv20_war_era_calibrator',
    name: 'XI-DV20 · 战争年代校验石',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 跨图探索链 XI-X04 终结藏品 · 可选】贯通 M10、M11、M12、M13 四地战争断代勘测后确定性激活。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '跨图探索链 XI-X04（M10 → M11 → M12 → M13）全部完成确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv21_anomaly_compare_disk: {
    id: 'relic_xi_dv21_anomaly_compare_disk',
    name: 'XI-DV21 · 异常比对记录盘',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 跨图探索链 XI-X05 预留定义】将在第四篇贯通 M06、M12、M13、M14 异常比对链后正式开启获取（第三篇仅保留定义）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '跨图探索链 XI-X05（M06 → M12 → M13 → M14）第四篇结算授予（P2-C 暂未开放）',
    modId: MOD_ID,
  },
  relic_xi_dv33_dark_history_mirror: {
    id: 'relic_xi_dv33_dark_history_mirror',
    name: 'XI-DV33 · 黑暗历史分辨镜',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H20 预留定义】将在后续隐藏事件阶段于尸骸仙帝历史记录事件开放获取（第三篇仅保留定义）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H20（尸骸仙帝历史记录）归属授予（P2-C 暂未开放）',
    modId: MOD_ID,
  },
  // === 第四篇《彼岸的痕迹》5 件新增官方器物 (XI-DV21 由 XI-X05 激活；XI-DV33 保持严格隔离；XI-TR09 留在 M13) ===
  relic_xi_ac06_beyond_obs_mirror: {
    id: 'relic_xi_ac06_beyond_obs_mirror',
    name: 'XI-AC06 · 彼岸观测古镜',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元古器 · 非主线必需】M14 三重外围观测台有限恢复后于古镜座确定性获取的外围校准古镜（不含高原坐标定位功能）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M14 彼岸荒域修复三重外围观测台后专项确定性获取',
    modId: MOD_ID,
  },
  relic_xi_tr10_beyond_obs_wheel: {
    id: 'relic_xi_tr10_beyond_obs_wheel',
    name: 'XI-TR10 · 彼岸观测轮',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 非主线必需】M14 彼岸荒域观测刻轮专项遗存，铭刻跨区域异常波形校准比例（绝不构成主线前置）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M14 彼岸荒域观测遗址专项探索确定性获取',
    modId: MOD_ID,
  },
  relic_xi_tr11_endless_ferry_talisman: {
    id: 'relic_xi_tr11_endless_ferry_talisman',
    name: 'XI-TR11 · 无尽渡界符',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 非主线必需】M15 无尽古渡资料转运封存符印，仅作古渡信匣鉴真凭据（并非时空通行符）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M15 无尽古渡专项探索确定性获取',
    modId: MOD_ID,
  },
  relic_xi_dv14_beyond_astrolabe: {
    id: 'relic_xi_dv14_beyond_astrolabe',
    name: 'XI-DV14 · 彼岸观星盘',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 非主线必需】XI-M14 彼岸荒域探索度达到 60% 里程碑确定性发放的跨纪元天象对位残盘。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M14 彼岸荒域探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv15_endless_ferry_lamp: {
    id: 'relic_xi_dv15_endless_ferry_lamp',
    name: 'XI-DV15 · 无尽渡界灯',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 非主线必需】XI-M15 无尽古渡探索度达到 60% 里程碑确定性发放的雾海航向守望古灯。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M15 无尽古渡探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  // === P2-F1 补齐其余 21 件纪元器物（全卷共 54 件：6 古器 + 12 宝器 + 36 神器；DV25–36 预留至 P2-F2/F3 隐藏事件触发） ===
  relic_xi_ac01_ember_boundary_stele: {
    id: 'relic_xi_ac01_ember_boundary_stele',
    name: 'XI-AC01 · 余烬镇界碑',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元古器 · 非主线必需】出自 XI-M01「灰烬下的第二层遗迹」，记录早于已知灾变的古代边界刻纹（纯收藏，不构成主线前置）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M01 余烬荒原第二层遗迹确定性获取',
    modId: MOD_ID,
  },
  relic_xi_tr12_source_calibrator_disk: {
    id: 'relic_xi_tr12_source_calibrator_disk',
    name: 'XI-TR12 · 源头校准盘',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元宝器 · 非主线必需】M16 观测回响校准设施有限恢复后于暗匣取得的多频校准盘，辅助比对五大区段波动。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M16 源头回响之地观测设施恢复后确定性获取',
    modId: MOD_ID,
  },
  relic_xi_dv01_ash_patrol_lamp: {
    id: 'relic_xi_dv01_ash_patrol_lamp',
    name: 'XI-DV01 · 灰烬巡天灯',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 非主线必需】XI-M01 余烬荒原探索度达到 60% 里程碑确定性发放的外围巡天灯盏。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M01 余烬荒原探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv02_crimson_tide_pearl: {
    id: 'relic_xi_dv02_crimson_tide_pearl',
    name: 'XI-DV02 · 赤潮定波珠',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 非主线必需】XI-M02 血色海岸探索度达到 60% 里程碑确定性发放的潮汐观测灵珠。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M02 血色海岸探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv04_spatial_rift_nail: {
    id: 'relic_xi_dv04_spatial_rift_nail',
    name: 'XI-DV04 · 断界空间钉',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 可选收藏】XI-M04 断界石原探索度达到 60% 里程碑确定性发放的空间锚定刻度钉。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '可选 XI-M04 断界石原探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv16_source_echo_instrument: {
    id: 'relic_xi_dv16_source_echo_instrument',
    name: 'XI-DV16 · 源头回响仪',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 非主线必需】XI-M16 源头回响之地探索度达到 60% 里程碑确定性发放的外围多波段共鸣仪。',
    sellPrice: 0,
    stackable: true,
    sourceHint: 'XI-M16 源头回响之地探索度达到 60% 确定性发放',
    modId: MOD_ID,
  },
  relic_xi_dv17_ember_survey_scroll: {
    id: 'relic_xi_dv17_ember_survey_scroll',
    name: 'XI-DV17 · 余烬遗迹测绘卷',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 跨图探索链 XI-X01「灾变之前」终结藏品 · 非主线必需】串联 M01、M03、M06 前灾变遗存后确定性激活。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '跨图探索链 XI-X01（M01 → M03 → M06）全部完成确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv22_obs_restoration_rule: {
    id: 'relic_xi_dv22_obs_restoration_rule',
    name: 'XI-DV22 · 观测遗迹修复尺',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 跨图探索链 XI-X06「被分隔的观测」终结藏品 · 非主线必需】贯通 M07、M14、M15 观测资料后确定性激活。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '跨图探索链 XI-X06（M07 → M14 → M15）全部完成确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv23_three_emperors_obs_box: {
    id: 'relic_xi_dv23_three_emperors_obs_box',
    name: 'XI-DV23 · 三帝观测残页匣',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 跨图探索链 XI-X07「三帝观测活动」终结藏品 · 非主线必需】汇总 M14、M15、M16 三帝观测活动资料后确定性激活。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '跨图探索链 XI-X07（M14 → M15 → M16）全部完成确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv24_source_periphery_surveyor: {
    id: 'relic_xi_dv24_source_periphery_surveyor',
    name: 'XI-DV24 · 源头外围勘测仪',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 跨图探索链 XI-X08「源头外围调查」终结藏品 · 非主线必需】汇合 M13–M16 外围证据链后确定性激活。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '跨图探索链 XI-X08（M13 → M14 → M15 → M16）全部完成确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv25_emperor_footprint_rubbing: {
    id: 'relic_xi_dv25_emperor_footprint_rubbing',
    name: 'XI-DV25 · 帝落脚印拓片',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H01 预留定义】将在 P2-F3 隐藏事件阶段于「帝落者：堤坝上的脚印」开放获取（C1 仅完成批次校准，C2 挂载触发入口）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H01（M01 古代道路遗迹）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv26_skull_zone_obs_plate: {
    id: 'relic_xi_dv26_skull_zone_obs_plate',
    name: 'XI-DV26 · 禁区头骨观测片',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H05 预留定义】将在 P2-F3 隐藏事件阶段于「禁区之主：头骨禁区」开放获取（严禁开放真身挑战）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H05（M05–M06 历史线索）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv27_sea_wanderer_beacon: {
    id: 'relic_xi_dv27_sea_wanderer_beacon',
    name: 'XI-DV27 · 界海漂泊航标',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H06 预留定义】将在 P2-F3 隐藏事件阶段于「混元仙王：界海漂泊者」开放获取。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H06（M05 古代航行记录）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv28_kunpeng_nest_stone: {
    id: 'relic_xi_dv28_kunpeng_nest_stone',
    name: 'XI-DV28 · 鲲鹏旧巢记录石',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H07 预留定义】将在 P2-F3 隐藏事件阶段于「鲲鹏子：未完成的归途」开放获取（严禁解除鲲鹏五阶封印）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H07（M07 修行记录）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv29_amnesiac_fragment: {
    id: 'relic_xi_dv29_amnesiac_fragment',
    name: 'XI-DV29 · 失忆者残篇',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H08 预留定义】将在 P2-F3 隐藏事件阶段于「鸟爷：遗失的记忆」开放获取。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H08（M06 无字碑林）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv30_immortal_gold_disk: {
    id: 'relic_xi_dv30_immortal_gold_disk',
    name: 'XI-DV30 · 仙金年代鉴定盘',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H09 预留定义】将在 P2-F3 隐藏事件阶段于「仙金道人：仙金的来历」开放获取。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H09（M05 百工中枢）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv31_willow_branch_shadow: {
    id: 'relic_xi_dv31_willow_branch_shadow',
    name: 'XI-DV31 · 柳枝战场留影',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H14 预留定义】将在 P2-F2 隐藏事件阶段于「柳神：战场上的柳枝」开放获取（不改动原著战史）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H14（M10 战场回响）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv32_small_pagoda_echo: {
    id: 'relic_xi_dv32_small_pagoda_echo',
    name: 'XI-DV32 · 古塔器物回响片',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H15 预留定义】将在 P2-F2 隐藏事件阶段于「小塔：残缺的器物记录」开放获取。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H15（M10 古兵器坟场）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv34_pollen_era_chronicle: {
    id: 'relic_xi_dv34_pollen_era_chronicle',
    name: 'XI-DV34 · 花粉纪元残录',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H24 预留定义】将在 P2-F3 隐藏事件阶段于「花粉帝：高原之外」开放获取（严格保留既定结局与高原隔离）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H24（M15 深层观测记录）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv35_ash_alliance_master_map: {
    id: 'relic_xi_dv35_ash_alliance_master_map',
    name: 'XI-DV35 · 拾烬盟总勘测图',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H25 预留定义】将在 P2-F3 隐藏事件阶段于「沈砚：最后一次外围勘察」开放获取（沈砚留守不入高原）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H25（M16 外围调查）确定性授予',
    modId: MOD_ID,
  },
  relic_xi_dv36_above_periphery_archive: {
    id: 'relic_xi_dv36_above_periphery_archive',
    name: 'XI-DV36 · 上苍外围总观测记录',
    category: 'spirit',
    rarity: 'primordial',
    description:
      '【纪元神器 · 隐藏事件 XI-H26 预留定义】将在 P2-F3 隐藏事件阶段于「宁微：上苍外围历史总考」开放获取（保留历史未知留白）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '隐藏事件 XI-H26（M16 历史总考归档）确定性授予',
    modId: MOD_ID,
  },
};

// =========================================================================
// 4. Volume 11 Monsters (DIRECTLY spread into MONSTERS — bypasses 2x/5x/10x balancer!)
//    Normal/Elite curve: 5T..280T HP
//    Final Local-Seal Boss (源头映照之灵): 1000T HP (4 phases)
//    Hidden Challenge Boss (无始无终·源隙古影): 5000T HP (4 phases)
// =========================================================================

export const VOLUME11_MONSTERS: Record<string, MonsterDefinition> = {
  // --- Map 1: v11_outer_mist_border (5T..10T) ---
  v11_mob_mist_puppet: {
    id: 'v11_mob_mist_puppet',
    name: '外沿灰雾残傀',
    tier: 'normal',
    mapId: 'xi_m01_ember_wasteland',
    level: 460,
    hp: 5 * T,
    atk: 0.85 * T,
    def: 0.42 * T,
    attackSpeed: 0.95,
    hitRate: 0.95,
    dodgeRate: 0.1,
    ignoreDefRate: 0.1,
    ignoreDodgeRate: 0.1,
    critDmgReduction: 0.24,
    xpReward: 4e10,
    cultivationReward: 2.5e14,
    copperReward: [6e8, 9e8],
    spiritStoneChance: 0.5,
    drops: [
      { itemId: 'mat_v11_pure_jade_ash', chance: 0.65, minQty: 1, maxQty: 2 },
      { itemId: 'herb_v11_clear_dew_leaf', chance: 0.35, minQty: 1, maxQty: 1 },
    ],
    description: '在白玉界廊边缘游荡的浅层诡雾石傀，是常规仙王试探上苍法则的第一道试金石。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0,
    v11PowerAnchor: { recommended: 1.2e13, warning: 8.0e12 },
  },
  v11_elite_mist_hound: {
    id: 'v11_elite_mist_hound',
    name: '蚀雾裂空妖狼',
    tier: 'elite',
    mapId: 'xi_m01_ember_wasteland',
    level: 465,
    hp: 12 * T,
    atk: 1.45 * T,
    def: 0.68 * T,
    attackSpeed: 1.05,
    hitRate: 0.96,
    dodgeRate: 0.14,
    ignoreDefRate: 0.14,
    ignoreDodgeRate: 0.12,
    critDmgReduction: 0.3,
    respawnSec: 60,
    xpReward: 9e10,
    cultivationReward: 5.2e14,
    copperReward: [1.2e9, 1.8e9],
    spiritStoneChance: 0.8,
    drops: [
      { itemId: 'mat_v11_pure_jade_ash', chance: 0.9, minQty: 2, maxQty: 3 },
      { itemId: 'pill_v11_clear_source_dew', chance: 0.25, minQty: 1, maxQty: 1 },
    ],
    description: '吞噬灰雾异变而成的界廊菁英荒狼，爪风夹带轻微侵蚀气息。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.08,
    v11PowerAnchor: { recommended: 1.6e13, warning: 1.1e13 },
  },

  // --- Map 2: v11_broken_sky_steppe (16T..28T) ---
  v11_mob_steppe_remnant: {
    id: 'v11_mob_steppe_remnant',
    name: '碎穹断刃残兵',
    tier: 'normal',
    mapId: 'xi_m02_crimson_coast',
    level: 472,
    hp: 16 * T,
    atk: 1.65 * T,
    def: 0.78 * T,
    attackSpeed: 1.0,
    hitRate: 0.96,
    dodgeRate: 0.12,
    ignoreDefRate: 0.14,
    ignoreDodgeRate: 0.14,
    critDmgReduction: 0.26,
    xpReward: 1.1e11,
    cultivationReward: 6.8e14,
    copperReward: [1.5e9, 2.2e9],
    spiritStoneChance: 0.6,
    drops: [
      { itemId: 'mat_v11_sky_gold_grain', chance: 0.65, minQty: 1, maxQty: 2 },
      { itemId: 'mat_v11_pure_jade_ash', chance: 0.5, minQty: 1, maxQty: 2 },
    ],
    description: '沾染灰雾的古代战魂残兵，成群守卫在碎穹剑痕周围。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0,
    v11PowerAnchor: { recommended: 1.6e13, warning: 1.1e13 },
  },

  // --- Map 3: v11_ashen_blood_river (28T normal + 85T 2-phase Boss) ---
  v11_mob_river_wraith: {
    id: 'v11_mob_river_wraith',
    name: '灰血沉骸水灵',
    tier: 'normal',
    mapId: 'xi_m04_fractured_stone_plain',
    level: 478,
    hp: 28 * T,
    atk: 2.0 * T,
    def: 0.92 * T,
    attackSpeed: 1.02,
    hitRate: 0.96,
    dodgeRate: 0.13,
    ignoreDefRate: 0.16,
    ignoreDodgeRate: 0.15,
    critDmgReduction: 0.28,
    xpReward: 1.8e11,
    cultivationReward: 1.0e15,
    copperReward: [2.2e9, 3.2e9],
    spiritStoneChance: 0.65,
    drops: [
      { itemId: 'mat_v11_sky_gold_grain', chance: 0.7, minQty: 1, maxQty: 3 },
      { itemId: 'herb_v11_clear_dew_leaf', chance: 0.45, minQty: 1, maxQty: 2 },
    ],
    description: '自灰血浊流中凝形的水行诡灵，擅长拖延与耗损气血。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0,
    v11PowerAnchor: { recommended: 1.9e13, warning: 1.3e13 },
  },
  v11_boss_ashen_ferryman: {
    id: 'v11_boss_ashen_ferryman',
    name: '灰血摆渡灵',
    title: '上苍中层守渡首领 · 二阶段',
    tier: 'boss',
    mapId: 'xi_m04_fractured_stone_plain',
    level: 485,
    hp: 85 * T,
    atk: 1.95 * T,
    def: 1.05 * T,
    attackSpeed: 1.08,
    hitRate: 0.98,
    dodgeRate: 0.15,
    ignoreDefRate: 0.18,
    ignoreDodgeRate: 0.18,
    critDmgReduction: 0.34,
    respawnSec: 600,
    bossCategory: 'xianwang',
    bossRealmLabel: '上苍诡灵·二阶首领',
    xpReward: 7.5e11,
    cultivationReward: 3.6e15,
    copperReward: [8e9, 1.2e10],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v11_sky_gold_grain', chance: 1.0, minQty: 3, maxQty: 5 },
      { itemId: 'mat_v11_weird_mist_crystal', chance: 0.75, minQty: 1, maxQty: 2 },
      { itemId: 'eq_v11_jade_source_crown', chance: 0.25, minQty: 1, maxQty: 1 },
    ],
    description: '执掌枯骨渡口的诡异摆渡首领，半血后将召起灰血护盾并释放蚀河孤舟浪潮。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.15,
    v11PhaseDamageCapPct: 0.042,
    onDefeatPlotFlags: ['flag_v11_boss_ferryman_defeated'],
    v11PowerAnchor: { recommended: 2.0e13, warning: 1.3e13 },
    phases: [
      {
        phaseIndex: 1,
        name: '一阶 · 浊浪引渡',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        skills: [
          {
            id: 'ferry_ash_oar',
            name: '灰桨裂波',
            cooldownSec: 7,
            dmgMultiplier: 1.35,
            corruptionGain: 2.0,
            narrative: '灰血摆渡灵挥动枯骨船桨，掀起蚀心浊浪！',
          },
        ],
      },
      {
        phaseIndex: 2,
        name: '二阶 · 血雾封渡',
        hpThresholdPct: 0.5,
        lockHpAtThreshold: true,
        atkMult: 1.18,
        defMult: 1.12,
        dmgReductionBonus: 0.08,
        shieldHpRatio: 0.18,
        invulnerableSec: 2.0,
        onEnterCorruptionGain: 4.5,
        onEnterNarrative: '【阶段转换】灰血摆渡灵燃起枯灯，血雾护盾合拢，渡口侵蚀骤增！',
        skills: [
          {
            id: 'ferry_soul_tide',
            name: '枯骨沉渊潮',
            cooldownSec: 6,
            dmgMultiplier: 1.55,
            corruptionGain: 3.2,
            ignoreDefBonus: 0.08,
            narrative: '灰血摆渡灵引动河底沉骸反扑，蚀雾席卷全场！',
          },
        ],
      },
    ],
  },

  // --- Map 4: v11_fallen_banner_ridge (55T) ---
  v11_mob_banner_sentinel: {
    id: 'v11_mob_banner_sentinel',
    name: '折旗诡雾战傀',
    tier: 'normal',
    mapId: 'xi_m05_lost_sky_city',
    level: 488,
    hp: 55 * T,
    atk: 2.5 * T,
    def: 1.15 * T,
    attackSpeed: 1.05,
    hitRate: 0.97,
    dodgeRate: 0.14,
    ignoreDefRate: 0.18,
    ignoreDodgeRate: 0.16,
    critDmgReduction: 0.3,
    xpReward: 3.2e11,
    cultivationReward: 1.6e15,
    copperReward: [3.6e9, 5.0e9],
    spiritStoneChance: 0.7,
    drops: [
      { itemId: 'mat_v11_weird_mist_crystal', chance: 0.65, minQty: 1, maxQty: 2 },
      { itemId: 'mat_v11_sky_gold_grain', chance: 0.55, minQty: 1, maxQty: 2 },
    ],
    description: '被灰雾反噬的先驱残营机关战傀，身披重甲。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0,
    v11PowerAnchor: { recommended: 2.4e13, warning: 1.6e13 },
  },

  // --- Map 5: v11_mirror_rift_canyon (85T normal + 220T 3-phase Boss) ---
  v11_mob_mirror_phantom: {
    id: 'v11_mob_mirror_phantom',
    name: '映渊镜影妖灵',
    tier: 'normal',
    mapId: 'xi_m09_ancient_altar',
    level: 495,
    hp: 85 * T,
    atk: 3.1 * T,
    def: 1.45 * T,
    attackSpeed: 1.1,
    hitRate: 0.97,
    dodgeRate: 0.16,
    ignoreDefRate: 0.2,
    ignoreDodgeRate: 0.18,
    critDmgReduction: 0.32,
    xpReward: 5.0e11,
    cultivationReward: 2.4e15,
    copperReward: [5.5e9, 7.5e9],
    spiritStoneChance: 0.75,
    drops: [
      { itemId: 'mat_v11_weird_mist_crystal', chance: 0.75, minQty: 1, maxQty: 3 },
      { itemId: 'mat_v11_origin_rune_plate', chance: 0.35, minQty: 1, maxQty: 1 },
    ],
    description: '藏身虚实镜壁中的诡异幻灵，行动敏捷。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.04,
    v11PowerAnchor: { recommended: 2.8e13, warning: 1.9e13 },
  },
  v11_boss_mirror_warden: {
    id: 'v11_boss_mirror_warden',
    name: '映渊镜狱使',
    title: '虚实断层首领 · 三阶段',
    tier: 'boss',
    mapId: 'xi_m09_ancient_altar',
    level: 502,
    hp: 220 * T,
    atk: 2.55 * T,
    def: 1.55 * T,
    attackSpeed: 1.12,
    hitRate: 0.98,
    dodgeRate: 0.18,
    ignoreDefRate: 0.2,
    ignoreDodgeRate: 0.2,
    critDmgReduction: 0.38,
    respawnSec: 900,
    bossCategory: 'quasidi',
    bossRealmLabel: '上苍诡灵·三阶首领',
    xpReward: 1.6e12,
    cultivationReward: 7.2e15,
    copperReward: [1.8e10, 2.5e10],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v11_weird_mist_crystal', chance: 1.0, minQty: 3, maxQty: 5 },
      { itemId: 'mat_v11_origin_rune_plate', chance: 0.85, minQty: 2, maxQty: 3 },
      { itemId: 'eq_v11_origin_barrier_robe', chance: 0.3, minQty: 1, maxQty: 1 },
    ],
    description: '镇守映渊裂谷的三阶段诡异首领，70% 与 35% 血线两次触发虚实镜盾与短暂无敌。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.22,
    v11PhaseDamageCapPct: 0.032,
    onDefeatPlotFlags: ['flag_v11_boss_mirror_warden_defeated'],
    v11PowerAnchor: { recommended: 3.2e13, warning: 2.1e13 },
    phases: [
      {
        phaseIndex: 1,
        name: '一阶 · 镜界初映',
        hpThresholdPct: 1.0,
        skills: [
          {
            id: 'mirror_shard_lance',
            name: '碎镜穿心矛',
            cooldownSec: 7,
            dmgMultiplier: 1.4,
            corruptionGain: 2.2,
            narrative: '映渊镜狱使凝出虚实镜矛刺破护体灵光！',
          },
        ],
      },
      {
        phaseIndex: 2,
        name: '二阶 · 虚实折光',
        hpThresholdPct: 0.7,
        lockHpAtThreshold: true,
        atkMult: 1.12,
        defMult: 1.12,
        shieldHpRatio: 0.15,
        invulnerableSec: 2.0,
        onEnterCorruptionGain: 4.0,
        onEnterNarrative: '【阶段转换】镜狱裂开双重虚影，映渊镜狱使遁入 2 秒镜面无敌并升起折光盾！',
        skills: [
          {
            id: 'mirror_inversion_wave',
            name: '倒影蚀魂波',
            cooldownSec: 6.5,
            dmgMultiplier: 1.55,
            corruptionGain: 3.0,
            narrative: '无数倒影齐声震荡，蚀雾随镜光渗入神识！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '三阶 · 断层终狱',
        hpThresholdPct: 0.35,
        lockHpAtThreshold: true,
        atkMult: 1.26,
        defMult: 1.18,
        dmgReductionBonus: 0.1,
        shieldHpRatio: 0.2,
        invulnerableSec: 2.5,
        onEnterCorruptionGain: 5.5,
        onEnterNarrative: '【终阶狂澜】映渊镜狱使崩碎镜狱，化作断层黑光发起决死反扑！',
        skills: [
          {
            id: 'mirror_abyss_collapse',
            name: '虚实塌陷劫',
            cooldownSec: 5.5,
            dmgMultiplier: 1.75,
            corruptionGain: 4.0,
            ignoreDefBonus: 0.1,
            narrative: '镜狱崩塌化作漆黑裂隙吞噬四周灵气！',
          },
        ],
      },
    ],
  },

  // --- Map 6: v11_eerie_stele_sanctum (135T) ---
  v11_mob_stele_keeper: {
    id: 'v11_mob_stele_keeper',
    name: '厄碑蚀铭古傀',
    tier: 'normal',
    mapId: 'xi_m10_broken_heaven_battlefield',
    level: 508,
    hp: 135 * T,
    atk: 2.4 * T,
    def: 1.35 * T,
    attackSpeed: 1.06,
    hitRate: 0.98,
    dodgeRate: 0.16,
    ignoreDefRate: 0.18,
    ignoreDodgeRate: 0.18,
    critDmgReduction: 0.34,
    xpReward: 7.5e11,
    cultivationReward: 3.6e15,
    copperReward: [8.0e9, 1.1e10],
    spiritStoneChance: 0.8,
    drops: [
      { itemId: 'mat_v11_origin_rune_plate', chance: 0.65, minQty: 1, maxQty: 2 },
      { itemId: 'mat_v11_weird_mist_crystal', chance: 0.6, minQty: 2, maxQty: 3 },
    ],
    description: '背负断代厄碑的石傀，身躯坚硬如仙金。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.05,
    v11PowerAnchor: { recommended: 3.2e13, warning: 2.1e13 },
  },

  // --- Map 7: v11_pale_fire_altar (185T) ---
  v11_mob_pale_flame_fiend: {
    id: 'v11_mob_pale_flame_fiend',
    name: '苍炎焚源魔将',
    tier: 'normal',
    mapId: 'xi_m13_eternal_silence_valley',
    level: 515,
    hp: 185 * T,
    atk: 2.65 * T,
    def: 1.55 * T,
    attackSpeed: 1.08,
    hitRate: 0.98,
    dodgeRate: 0.17,
    ignoreDefRate: 0.2,
    ignoreDodgeRate: 0.2,
    critDmgReduction: 0.35,
    xpReward: 1.1e12,
    cultivationReward: 5.0e15,
    copperReward: [1.2e10, 1.6e10],
    spiritStoneChance: 0.85,
    drops: [
      { itemId: 'mat_v11_origin_rune_plate', chance: 0.75, minQty: 1, maxQty: 3 },
      { itemId: 'mat_v11_seal_core_shard', chance: 0.35, minQty: 1, maxQty: 1 },
    ],
    description: '徘徊在焚源古炉周边的苍白炎魔，攻势炽烈。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.06,
    v11PowerAnchor: { recommended: 3.6e13, warning: 2.4e13 },
  },

  // --- Map 8: v11_source_mist_corridor (230T normal + 460T 3-phase Boss) ---
  v11_mob_corridor_stalker: {
    id: 'v11_mob_corridor_stalker',
    name: '源雾重门猎魂者',
    tier: 'normal',
    mapId: 'xi_m15_endless_ferry',
    level: 522,
    hp: 230 * T,
    atk: 2.85 * T,
    def: 1.7 * T,
    attackSpeed: 1.1,
    hitRate: 0.98,
    dodgeRate: 0.18,
    ignoreDefRate: 0.22,
    ignoreDodgeRate: 0.22,
    critDmgReduction: 0.36,
    xpReward: 1.5e12,
    cultivationReward: 6.8e15,
    copperReward: [1.6e10, 2.2e10],
    spiritStoneChance: 0.9,
    drops: [
      { itemId: 'mat_v11_seal_core_shard', chance: 0.55, minQty: 1, maxQty: 2 },
      { itemId: 'mat_v11_origin_rune_plate', chance: 0.8, minQty: 2, maxQty: 3 },
    ],
    description: '游弋在蚀界重门浓雾中的高阶诡异生灵。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.06,
    v11PowerAnchor: { recommended: 3.8e13, warning: 2.5e13 },
  },
  v11_boss_corridor_herald: {
    id: 'v11_boss_corridor_herald',
    name: '蚀界重门守望者',
    title: '源雾长廊守门首领 · 三阶段',
    tier: 'boss',
    mapId: 'xi_m15_endless_ferry',
    level: 530,
    hp: 460 * T,
    atk: 2.55 * T,
    def: 1.7 * T,
    attackSpeed: 1.15,
    hitRate: 0.99,
    dodgeRate: 0.2,
    ignoreDefRate: 0.22,
    ignoreDodgeRate: 0.22,
    critDmgReduction: 0.4,
    respawnSec: 1200,
    bossCategory: 'quasidi',
    bossRealmLabel: '封源前线·三阶首领',
    xpReward: 3.6e12,
    cultivationReward: 1.4e16,
    copperReward: [3.8e10, 5.2e10],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v11_seal_core_shard', chance: 1.0, minQty: 2, maxQty: 4 },
      { itemId: 'eq_v11_weird_bane_belt', chance: 0.35, minQty: 1, maxQty: 1 },
    ],
    description: '立于蚀界重门之前的三阶段诡异守望者，击败它方可稳定开启源头映照古坛。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.28,
    v11PhaseDamageCapPct: 0.026,
    onDefeatPlotFlags: ['flag_v11_boss_corridor_herald_defeated'],
    v11PowerAnchor: { recommended: 4.5e13, warning: 3.0e13 },
    phases: [
      {
        phaseIndex: 1,
        name: '一阶 · 重门压境',
        hpThresholdPct: 1.0,
        skills: [
          {
            id: 'herald_gate_cleave',
            name: '蚀门重斩',
            cooldownSec: 6.5,
            dmgMultiplier: 1.45,
            corruptionGain: 2.5,
            narrative: '守望者挥动漆黑门戟横扫长廊！',
          },
        ],
      },
      {
        phaseIndex: 2,
        name: '二阶 · 源雾合围',
        hpThresholdPct: 0.65,
        lockHpAtThreshold: true,
        atkMult: 1.15,
        defMult: 1.15,
        shieldHpRatio: 0.18,
        invulnerableSec: 2.5,
        onEnterCorruptionGain: 5.0,
        onEnterNarrative: '【阶段转换】重门双扉大开，源雾凝结重盾护住守望者真身！',
        skills: [
          {
            id: 'herald_mist_shackle',
            name: '蚀雾锁脉',
            cooldownSec: 6.0,
            dmgMultiplier: 1.65,
            corruptionGain: 3.8,
            narrative: '浓稠源雾化作锁链紧缚周身仙光！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '三阶 · 门崩劫起',
        hpThresholdPct: 0.3,
        lockHpAtThreshold: true,
        atkMult: 1.3,
        defMult: 1.2,
        dmgReductionBonus: 0.12,
        shieldHpRatio: 0.22,
        invulnerableSec: 3.0,
        onEnterCorruptionGain: 6.5,
        onEnterNarrative: '【终阶预警】蚀界重门轰然倾颓，守望者引爆全部源雾威压！',
        skills: [
          {
            id: 'herald_gate_ruin',
            name: '重门倾塌绝杀',
            cooldownSec: 5.0,
            dmgMultiplier: 1.85,
            corruptionGain: 4.5,
            ignoreDefBonus: 0.12,
            narrative: '重门虚影当空镇压而下，空间剧烈震颤！',
          },
        ],
      },
    ],
  },

  // --- Map 9: v11_reflection_seal_domain (280T normal + 1000T 4-phase Local-Seal Boss) ---
  v11_mob_reflection_echo: {
    id: 'v11_mob_reflection_echo',
    name: '封源坛外映照畸灵',
    tier: 'normal',
    mapId: 'xi_m16_source_echo_land',
    level: 535,
    hp: 280 * T,
    atk: 3.0 * T,
    def: 1.85 * T,
    attackSpeed: 1.14,
    hitRate: 0.99,
    dodgeRate: 0.19,
    ignoreDefRate: 0.22,
    ignoreDodgeRate: 0.22,
    critDmgReduction: 0.36,
    xpReward: 2.0e12,
    cultivationReward: 9.0e15,
    copperReward: [2.2e10, 3.0e10],
    spiritStoneChance: 0.95,
    drops: [
      { itemId: 'mat_v11_seal_core_shard', chance: 0.7, minQty: 1, maxQty: 2 },
      { itemId: 'pill_v11_clear_source_dew', chance: 0.35, minQty: 1, maxQty: 1 },
    ],
    description: '封源古坛外围最接近源头映照裂隙的高阶常规怪（280T 常规上限基准）。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.08,
    v11PowerAnchor: { recommended: 4.0e13, warning: 2.6e13 },
  },
  [V11_FINAL_BOSS_ID]: {
    id: V11_FINAL_BOSS_ID,
    name: '源头映照之灵',
    title: '第十一卷原创终局首领 · 四阶段局部封印战（1000T）',
    tier: 'boss',
    mapId: 'xi_m16_source_echo_land',
    level: 545,
    hp: 1000 * T,
    atk: 1.7 * T,
    def: 1.75 * T,
    attackSpeed: 1.18,
    hitRate: 0.99,
    dodgeRate: 0.22,
    ignoreDefRate: 0.18,
    ignoreDodgeRate: 0.24,
    critDmgReduction: 0.42,
    respawnSec: 1800,
    bossCategory: 'xiandi',
    bossRealmLabel: '上苍终局·局部封印首领',
    isSpecialBoss: true,
    xpReward: 9.0e12,
    cultivationReward: 3.5e16,
    copperReward: [9.0e10, 1.4e11],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v11_seal_core_shard', chance: 1.0, minQty: 4, maxQty: 7 },
      { itemId: 'eq_v11_seal_origin_sword', chance: 0.45, minQty: 1, maxQty: 1 },
      { itemId: 'pill_v11_clear_source_dew', chance: 1.0, minQty: 2, maxQty: 3 },
    ],
    description:
      '【原创局部封印终局首领】由诡异源头溢出的一缕外沿映照凝成，绝非原著至高真身。击溃其四重映照相态即可完成五重局部封印，闭合外溢裂隙。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.35,
    v11PhaseDamageCapPct: 0.018,
    onDefeatPlotFlags: ['flag_v11_boss_source_reflection_sealed'],
    v11PowerAnchor: { recommended: 5.5e13, warning: 3.6e13 },
    phases: [
      {
        phaseIndex: 1,
        name: '一相 · 苍茫初映',
        hpThresholdPct: 1.0,
        skills: [
          {
            id: 'refl_pale_ray',
            name: '映照蚀光',
            cooldownSec: 6.5,
            dmgMultiplier: 1.45,
            corruptionGain: 2.5,
            narrative: '源头映照之灵垂落一道灰白蚀光，试图瓦解护道仙纹！',
          },
        ],
      },
      {
        phaseIndex: 2,
        name: '二相 · 雾海障壁',
        hpThresholdPct: 0.75,
        lockHpAtThreshold: true,
        atkMult: 1.12,
        defMult: 1.12,
        dmgReductionBonus: 0.08,
        shieldHpRatio: 0.16,
        invulnerableSec: 2.5,
        onEnterCorruptionGain: 5.0,
        onEnterNarrative: '【二相显现】源头映照之灵唤起雾海障壁，2.5 秒法则无敌后需先击碎护盾！',
        skills: [
          {
            id: 'refl_mist_surge',
            name: '源雾逆涌',
            cooldownSec: 6.0,
            dmgMultiplier: 1.65,
            corruptionGain: 3.8,
            narrative: '漫天灰雾倒卷古坛，道心侵蚀迅速攀升！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '三相 · 裂隙反照',
        hpThresholdPct: 0.45,
        lockHpAtThreshold: true,
        atkMult: 1.24,
        defMult: 1.2,
        dmgReductionBonus: 0.12,
        shieldHpRatio: 0.2,
        invulnerableSec: 3.0,
        onEnterCorruptionGain: 6.0,
        onEnterNarrative: '【三相剧变】封源古坛震动，映照之灵展开裂隙反照与高额抗性壁垒！',
        skills: [
          {
            id: 'refl_rift_judgment',
            name: '裂隙断法裁决',
            cooldownSec: 5.5,
            dmgMultiplier: 1.85,
            corruptionGain: 4.5,
            ignoreDefBonus: 0.12,
            narrative: '映照裂隙投下断法灰雷，撕裂一切虚浮防御！',
          },
        ],
      },
      {
        phaseIndex: 4,
        name: '四相 · 合封残响（终局）',
        hpThresholdPct: 0.18,
        lockHpAtThreshold: true,
        atkMult: 1.35,
        defMult: 1.22,
        dmgReductionBonus: 0.15,
        shieldHpRatio: 0.22,
        invulnerableSec: 3.0,
        onEnterCorruptionGain: 7.0,
        onEnterNarrative: '【终相合封】封源大阵即将合拢，源头映照之灵燃尽最后映照之力作困兽反扑！',
        skills: [
          {
            id: 'refl_final_eclipse',
            name: '映照蚀空终浪',
            cooldownSec: 5.0,
            dmgMultiplier: 2.05,
            corruptionGain: 5.5,
            ignoreDefBonus: 0.16,
            narrative: '灰白蚀浪横贯封源古坛，唯有破盾稳守方能一举合封！',
          },
        ],
      },
    ],
  },

  // --- Hidden Map 11: v11_gap_beginningless (5000T Hidden Challenge Boss) ---
  [V11_HIDDEN_BOSS_ID]: {
    id: V11_HIDDEN_BOSS_ID,
    name: '无始无终·源隙古影',
    title: '隐藏极限挑战首领 · 四阶段（5000T · 不卡主线）',
    tier: 'boss',
    mapId: 'xi_m16_source_echo_land',
    level: 560,
    hp: 5000 * T,
    atk: 9.8 * T,
    def: 5.8 * T,
    attackSpeed: 1.24,
    hitRate: 0.99,
    dodgeRate: 0.26,
    ignoreDefRate: 0.28,
    ignoreDodgeRate: 0.3,
    critDmgReduction: 0.48,
    respawnSec: 3600,
    bossCategory: 'beyond_jidao',
    bossRealmLabel: '隐藏极限挑战·5000T',
    isSpecialBoss: true,
    xpReward: 3.5e13,
    cultivationReward: 1.2e17,
    copperReward: [3.0e11, 5.0e11],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'eq_v11_beginningless_ring', chance: 0.5, minQty: 1, maxQty: 1 },
      { itemId: 'mat_v11_seal_core_shard', chance: 1.0, minQty: 8, maxQty: 14 },
    ],
    description:
      '沉睡于【无始无终之隙】的极限挑战古影（5000T HP），独立于主线封印之外，专供圆满养成的仙王/准仙帝/仙帝修士检验极限流派配装。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.45,
    v11PhaseDamageCapPct: 0.012,
    onDefeatPlotFlags: ['flag_v11_hidden_gap_cleared'],
    v11PowerAnchor: { recommended: 2.2e14, warning: 1.4e14, hiddenChallenge: true },
    phases: [
      {
        phaseIndex: 1,
        name: '一隙 · 无始初现',
        hpThresholdPct: 1.0,
        skills: [
          {
            id: 'gap_time_shear',
            name: '无始岁月剪',
            cooldownSec: 6.0,
            dmgMultiplier: 1.55,
            corruptionGain: 3.0,
            narrative: '源隙古影挥出岁月断刃，斩向神魂根基！',
          },
        ],
      },
      {
        phaseIndex: 2,
        name: '二隙 · 闭环逆盾',
        hpThresholdPct: 0.72,
        lockHpAtThreshold: true,
        atkMult: 1.18,
        defMult: 1.18,
        dmgReductionBonus: 0.1,
        shieldHpRatio: 0.18,
        invulnerableSec: 3.0,
        onEnterCorruptionGain: 5.5,
        onEnterNarrative: '【二隙折返】时空闭环成型，古影进入 3 秒无敌并构筑源隙护盾！',
        skills: [
          {
            id: 'gap_loop_pulse',
            name: '闭环蚀脉脉冲',
            cooldownSec: 5.5,
            dmgMultiplier: 1.75,
            corruptionGain: 4.2,
            narrative: '时间闭环震荡出层层灰雾脉冲！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '三隙 · 终焉回响',
        hpThresholdPct: 0.4,
        lockHpAtThreshold: true,
        atkMult: 1.32,
        defMult: 1.24,
        dmgReductionBonus: 0.15,
        shieldHpRatio: 0.22,
        invulnerableSec: 3.5,
        onEnterCorruptionGain: 6.5,
        onEnterNarrative: '【三隙崩鸣】无始无终之隙剧烈收缩，古影释放高额抗性与侵蚀风暴！',
        skills: [
          {
            id: 'gap_eternal_collapse',
            name: '无终塌陷斩',
            cooldownSec: 5.0,
            dmgMultiplier: 2.0,
            corruptionGain: 5.0,
            ignoreDefBonus: 0.15,
            narrative: '古影斩落跨越时空的无终一击！',
          },
        ],
      },
      {
        phaseIndex: 4,
        name: '四隙 · 源隙归寂',
        hpThresholdPct: 0.15,
        lockHpAtThreshold: true,
        atkMult: 1.45,
        defMult: 1.28,
        dmgReductionBonus: 0.18,
        shieldHpRatio: 0.25,
        invulnerableSec: 3.5,
        onEnterCorruptionGain: 8.0,
        onEnterNarrative: '【终隙归寂】源隙古影掀起最终时空归寂风暴，撑过此轮即成无始之隙传说！',
        skills: [
          {
            id: 'gap_void_requiem',
            name: '源隙归寂灭音',
            cooldownSec: 4.5,
            dmgMultiplier: 2.25,
            corruptionGain: 6.0,
            ignoreDefBonus: 0.2,
            narrative: '无声寂灭波横扫全隙，侵蚀与威压直抵极巅！',
          },
        ],
      },
    ],
  },
};

export const XI_CH5_ENDGAME_BOSSES: Record<string, MonsterDefinition> = {
  [XI_PROJECTION_BOSS_ID]: {
    id: XI_PROJECTION_BOSS_ID,
    name: '高原始祖·无名投影',
    title: '第十一卷独立终局挑战 · 远距离无名投影（非始祖本体）',
    tier: 'boss',
    mapId: 'xi_m16_source_echo_land',
    level: 560,
    hp: 5e23,
    atk: 1.2e22,
    def: 4.5e22,
    attackSpeed: 1.35,
    hitRate: 1.0,
    dodgeRate: 0.25,
    ignoreDefRate: 0.25,
    ignoreDodgeRate: 0.3,
    critDmgReduction: 0.985,
    v11HardMaxHitPct: 0.035,
    respawnSec: 0,
    bossCategory: 'xiandi',
    excludeFromBossCategory: true,
    excludeFromRandomMapPool: true,
    excludeFromTrueBodyCodex: true,
    isProjectionOnly: true,
    bossRealmLabel: '远距离无名投影（非始祖本体）',
    isSpecialBoss: true,
    requiredPlotFlags: [
      'flag_xi_prep_history_audit',
      'flag_xi_prep_anomaly_matrix',
      'flag_xi_prep_facility_restored',
      'flag_xi_prep_source_conclusion',
      'flag_xi_e15_projection_descended',
    ],
    requiredPlotFlagLabels: {
      flag_xi_prep_history_audit: '终局前置一：历史总考（Ch5-02）',
      flag_xi_prep_anomaly_matrix: '终局前置二：跨区域异常对照（Ch5-03）',
      flag_xi_prep_facility_restored: '终局前置三：古代观测设施恢复（Ch5-04）',
      flag_xi_prep_source_conclusion: '终局前置四：源头调查结论（Ch5-06）',
      flag_xi_e15_projection_descended: '终局阶段七：始祖投影降临（Ch5-07）',
    },
    xpReward: 1.0e13,
    cultivationReward: 4.0e16,
    copperReward: [1.0e11, 1.5e11],
    spiritStoneChance: 1.0,
    drops: [],
    description:
      '【第十一卷独立终局投影首领】四项终局前置齐备并在 Ch5-07 在线启动观测体系后显现的无名远距离投影。绝非十大始祖本体，不入常规怪池与本体图鉴；单次受击上限锁定为 3.5% MaxHP（1.75e22），战败不清除四项前置与既有历史成果。',
    modId: MOD_ID,
    isV11WeirdEntity: true,
    v11WeirdDmgResist: 0.4,
    v11PowerAnchor: { recommended: 2.8e14, warning: 1.8e14 },
  },
};

// =========================================================================
// 5. Volume 11 Gathering Actions & Crafting Recipes
// =========================================================================

export const VOLUME11_GATHERING_ACTIONS: GatheringAction[] = [
  {
    id: 'gather_v11_pure_jade_ash',
    skillId: 'mining',
    name: '采集白玉净灰',
    reqMapId: 'xi_m01_ember_wasteland',
    reqLevel: 85,
    durationSec: 4.5,
    xpGain: 3200,
    masteryXpGain: 120,
    outputItemId: 'mat_v11_pure_jade_ash',
    outputQty: [1, 2],
    description: '在灰雾界廊与碎穹古原收集净火焚雾后的白玉净灰。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v11_sky_gold_grain',
    skillId: 'mining',
    name: '淘洗上苍天金砂',
    reqMapId: 'xi_m02_crimson_coast',
    reqLevel: 88,
    durationSec: 5.0,
    xpGain: 3800,
    masteryXpGain: 140,
    outputItemId: 'mat_v11_sky_gold_grain',
    outputQty: [1, 2],
    description: '从碎穹荒台与灰血渡口淘洗珍稀的上苍天金砂。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v11_clear_dew_herb',
    skillId: 'herbalism',
    name: '采撷清源露草',
    reqMapId: 'xi_m04_fractured_stone_plain',
    reqLevel: 88,
    durationSec: 4.8,
    xpGain: 3600,
    masteryXpGain: 135,
    outputItemId: 'herb_v11_clear_dew_leaf',
    outputQty: [1, 2],
    description: '在净火边缘采撷用于炼制清源净心露的灵草。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v11_weird_mist_crystal',
    skillId: 'mining',
    name: '剥离诡异源雾结晶',
    reqMapId: 'xi_m05_lost_sky_city',
    reqLevel: 92,
    durationSec: 5.5,
    xpGain: 4500,
    masteryXpGain: 165,
    outputItemId: 'mat_v11_weird_mist_crystal',
    outputQty: [1, 2],
    description: '借先驱净阵剥离折旗古岭与映渊裂谷中的源雾结晶。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v11_origin_rune_plate',
    skillId: 'woodcutting',
    name: '拓印源纹护道阵盘',
    reqMapId: 'xi_m10_broken_heaven_battlefield',
    reqLevel: 95,
    durationSec: 6.0,
    xpGain: 5200,
    masteryXpGain: 185,
    outputItemId: 'mat_v11_origin_rune_plate',
    outputQty: [1, 2],
    description: '自厄碑残殿与苍炎祭坛拓取完整护道阵盘。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v11_seal_core_shard',
    skillId: 'mining',
    name: '收取封源帝纹核心片',
    reqMapId: 'xi_m15_endless_ferry',
    reqLevel: 98,
    durationSec: 6.5,
    xpGain: 6200,
    masteryXpGain: 210,
    outputItemId: 'mat_v11_seal_core_shard',
    outputQty: [1, 2],
    description: '在蚀界重门与封源古坛外沿收取稀缺的封源核心残片。',
    modId: MOD_ID,
  },
];

export const VOLUME11_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_v11_clear_source_dew',
    skillId: 'pillRefining',
    name: '炼制清源净心露',
    description: '以清源露草与白玉净灰合炼净蚀宝露，可驱散 40 点上苍侵蚀值。',
    reqLevel: 85,
    durationSec: 4.5,
    xpGain: 2800,
    masteryXpGain: 110,
    ingredients: [
      { itemId: 'herb_v11_clear_dew_leaf', count: 2 },
      { itemId: 'mat_v11_pure_jade_ash', count: 1 },
    ],
    outputItemId: 'pill_v11_clear_source_dew',
    outputQty: 2,
    categoryLabel: '上苍净蚀丹药',
    modId: MOD_ID,
  },
  {
    id: 'craft_v11_origin_rune_plate',
    skillId: 'artifactForging',
    name: '刻制源纹护道阵盘',
    description: '熔合上苍天金砂与诡异源雾结晶刻制高阶护道阵盘。',
    reqLevel: 90,
    durationSec: 5.5,
    xpGain: 3800,
    masteryXpGain: 140,
    ingredients: [
      { itemId: 'mat_v11_sky_gold_grain', count: 2 },
      { itemId: 'mat_v11_weird_mist_crystal', count: 2 },
    ],
    outputItemId: 'mat_v11_origin_rune_plate',
    outputQty: 2,
    categoryLabel: '上苍封源阵材',
    modId: MOD_ID,
  },
  {
    id: 'craft_v11_jade_source_crown',
    skillId: 'artifactForging',
    name: '锻造白玉清源道冠',
    description: '仙王级上苍抗蚀头盔（+8% 侵蚀抗性、+10% 破诡增伤）。',
    reqLevel: 90,
    durationSec: 7.0,
    xpGain: 5200,
    masteryXpGain: 180,
    ingredients: [
      { itemId: 'mat_v11_pure_jade_ash', count: 5 },
      { itemId: 'mat_v11_sky_gold_grain', count: 4 },
    ],
    outputItemId: 'eq_v11_jade_source_crown',
    outputQty: 1,
    categoryLabel: '上苍抗蚀装备',
    modId: MOD_ID,
  },
  {
    id: 'craft_v11_origin_barrier_robe',
    skillId: 'artifactForging',
    name: '织炼万界净障玄袍',
    description: '仙王级上苍抗蚀上衣（+10% 侵蚀抗性、+8% 破诡增伤）。',
    reqLevel: 93,
    durationSec: 8.0,
    xpGain: 6400,
    masteryXpGain: 210,
    ingredients: [
      { itemId: 'mat_v11_weird_mist_crystal', count: 5 },
      { itemId: 'mat_v11_origin_rune_plate', count: 4 },
    ],
    outputItemId: 'eq_v11_origin_barrier_robe',
    outputQty: 1,
    categoryLabel: '上苍抗蚀装备',
    modId: MOD_ID,
  },
  {
    id: 'craft_v11_weird_bane_belt',
    skillId: 'artifactForging',
    name: '铸造破诡镇魂玉带',
    description: '仙王级上苍破诡腰带（+7% 侵蚀抗性、+12% 破诡增伤）。',
    reqLevel: 94,
    durationSec: 7.5,
    xpGain: 6000,
    masteryXpGain: 200,
    ingredients: [
      { itemId: 'mat_v11_sky_gold_grain', count: 4 },
      { itemId: 'mat_v11_weird_mist_crystal', count: 4 },
      { itemId: 'mat_v11_origin_rune_plate', count: 2 },
    ],
    outputItemId: 'eq_v11_weird_bane_belt',
    outputQty: 1,
    categoryLabel: '上苍抗蚀装备',
    modId: MOD_ID,
  },
  {
    id: 'craft_v11_seal_origin_sword',
    skillId: 'artifactForging',
    name: '铸就封源镇界神剑',
    description: '第十一卷终局破诡主武器（+18% 破诡增伤、+6% 侵蚀抗性）。',
    reqLevel: 96,
    durationSec: 9.0,
    xpGain: 8500,
    masteryXpGain: 260,
    ingredients: [
      { itemId: 'mat_v11_origin_rune_plate', count: 5 },
      { itemId: 'mat_v11_seal_core_shard', count: 6 },
    ],
    outputItemId: 'eq_v11_seal_origin_sword',
    outputQty: 1,
    categoryLabel: '上苍封源神兵',
    modId: MOD_ID,
  },
];

// =========================================================================
// 6. Volume 11 Exploration Nodes, Puzzles & Quests
// =========================================================================

export const VOLUME11_PUZZLES: Record<string, PuzzleDefinition> = {
  puz_v11_seal_array_calibrate: {
    id: 'puz_v11_seal_array_calibrate',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: '断代厄碑·封源三阶阵序',
    type: 'array',
    category: 'main',
    description:
      '厄碑残殿刻录着先驱者对抗源头映照的三步铁律：须按正确顺序校对「净心抗蚀 → 破盾稳阵 → 局部合封」，方可唤醒残殿铭文。',
    clueNotes: [
      '【先驱铭文一】未稳道心先攻源雾者，必先失衡于八十临界。',
      '【先驱铭文二】源头映照具多层障壁，须破其护盾后再行合封，切忌妄触本尊。',
    ],
    stages: [
      {
        prompt: '请依次点选先驱封源铁律的正确三步顺序：',
        mode: 'sequence',
        options: [
          { id: 'step_purify', label: '① 净心抗蚀稳道基', detail: '先控侵蚀于清明区间' },
          { id: 'step_break_shield', label: '② 破盾镇相遏反扑', detail: '瓦解多阶段护盾与蚀潮' },
          { id: 'step_local_seal', label: '③ 局部合封闭裂隙', detail: '镇压映照裂隙而不越界' },
        ],
        solution: ['step_purify', 'step_break_shield', 'step_local_seal'],
      },
    ],
    hints: [
      '先稳住自身侵蚀状态，才能进入持久交锋。',
      '第二步需针对多阶段首领的护盾机制。',
      '正确顺序为：① 净心抗蚀稳道基 → ② 破盾镇相遏反扑 → ③ 局部合封闭裂隙。',
    ],
    rewards: {
      cultivationXp: 1.5e14,
      randomStatBonusPct: 0.01,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      plotFlags: ['flag_v11_puzzle_seal_calibrated'],
      perfectBonusCopper: 2e9,
    },
    modId: MOD_ID,
  },
};

const RAW_VOLUME11_NODES: ExplorationNodeDefinition[] = [
  {
    id: 'node_v11_hub_briefing',
    mapId: V11_SAFE_HUB_MAP_ID,
    title: '白玉锚界台·守灯问询',
    category: 'main',
    actionType: 'npc_dialogue',
    targetNpcId: 'npc_v11_lantern_keeper',
    requireOnMap: true,
    minRealmIndex: 27,
    requiredFlags: ['flag_v11_above_heavens_coords'],
    summary: '前往【上苍·白玉锚界台】与守灯老道对话，了解上苍侵蚀法则与九域净化路线。',
    narrative: '守灯老道点亮镇源古灯，赠予清源净心露，叮嘱你严守 80 临界安全线。',
    npcDialogue: {
      buttonLabel: '请教上苍侵蚀与封源法则',
      speakerLine: '灰雾无孔不入，切记善用白玉锚台净化与源质淬炼，稳步推进九域净化！',
      replyLine: '晚辈铭记于心，定当先稳道心再踏九域！',
    },
    rewards: {
      cultivationXp: 5e14,
      items: [{ itemId: 'pill_v11_clear_source_dew', count: 2 }],
      plotFlags: ['flag_v11_hub_briefed'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_v11_outer_mist_patrol',
    mapId: 'xi_m01_ember_wasteland',
    title: '灰雾界廊·初探清剿',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_v11_above_heavens_coords'],
    requiredKills: { monsterId: 'v11_mob_mist_puppet', count: 3 },
    summary: '在【苍穹外沿·灰雾界廊】击败 3 只外沿灰雾残傀，采集首批白玉净灰。',
    narrative: '你以仙王道果轻松震碎外沿雾傀，摸清了上苍灰雾的初始流速与抗蚀规律。',
    rewards: {
      cultivationXp: 8e14,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 4 }],
      plotFlags: ['flag_v11_outer_patrol_done'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_v11_eerie_stele_puzzle',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: '厄碑残殿·封源阵序推演',
    category: 'main',
    actionType: 'puzzle_trial',
    puzzleId: 'puz_v11_seal_array_calibrate',
    minRealmIndex: 27,
    requiredFlags: ['flag_v11_purified_mirror_rift'],
    summary: '在厄碑残殿破译先驱封源三阶阵序谜题，为局部封印古坛奠基。',
    narrative: '断代厄碑亮起微弱清光，完整的局部封源阵序尽数烙入神识。',
    rewards: {
      cultivationXp: 2e15,
      items: [{ itemId: 'mat_v11_seal_core_shard', count: 2 }],
      plotFlags: ['flag_v11_stele_decoded'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_v11_final_local_seal',
    mapId: 'xi_m16_source_echo_land',
    title: '封源古坛·映照之灵局部封印',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_v11_purified_source_corridor'],
    requiredKills: { monsterId: V11_FINAL_BOSS_ID, count: 1 },
    summary: '在【源头映照外域·封源古坛】击败四阶段原创首领【源头映照之灵】，完成裂隙局部封印。',
    narrative: '四柱封源古阵轰然合拢，源头映照之灵被永久镇封于外域古坛之中。',
    rewards: {
      cultivationXp: 1e16,
      items: [{ itemId: 'mat_v11_seal_core_shard', count: 5 }],
      plotFlags: ['flag_v11_local_seal_verified'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_v11_hidden_gap_trial',
    mapId: 'xi_m16_source_echo_land',
    title: '无始无终之隙·源隙极限见证',
    category: 'hidden',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_v11_gap_clue_1', 'flag_v11_gap_clue_2', 'flag_v11_gap_clue_3'],
    requiredKills: { monsterId: V11_HIDDEN_BOSS_ID, count: 1 },
    summary: '【独立隐藏挑战】击败 5000T 隐藏首领【无始无终·源隙古影】（不影响主线与五重封印）。',
    narrative: '岁月闭环缓缓平息，你的仙王道痕在无始无终之隙刻下万古不灭之名。',
    rewards: {
      cultivationXp: 5e16,
      items: [{ itemId: 'eq_v11_beginningless_ring', count: 1 }],
      plotFlags: ['flag_v11_hidden_gap_cleared'],
    },
    modId: MOD_ID,
  },
  // === 第一篇《余烬之境》主线探索节点与支线/藏品入口 (Stage XI-17-P2-A) ===
  {
    id: 'node_xi_m01_arrival_survey',
    mapId: 'xi_m01_ember_wasteland',
    title: 'XI-M01 · 荒原外沿高坡初勘',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_v11_entered_above_heavens'],
    summary: '在余烬荒原外沿高坡完成首次地形与焦土巡勘，记录灾变之外的异状初证。',
    narrative: '荒原焦土层下透出几缕早于大战的干涸道韵，拾烬盟营帐的青灯已在前方隐现。',
    rewards: {
      cultivationXp: 3e14,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 6 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m01_ember_relic',
    mapId: 'xi_m01_ember_wasteland',
    title: 'XI-M01 · 焦土断崖残刻拓片',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m01_arrival_survey'],
    summary: '在焦土断崖下收集三处未彻底化灰的古碑残片，拓得「余烬残刻拓片」。',
    narrative: '拓片底端保留着奇异的古老蚀痕，足以为沈砚与宁微提供第一手物证。',
    rewards: {
      cultivationXp: 4e14,
      items: [
        { itemId: 'item_xi_ch1_ember_rubbing', count: 1 },
        { itemId: 'mat_v11_pure_jade_ash', count: 6 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m01_outer_pit',
    mapId: 'xi_m01_ember_wasteland',
    title: 'XI-M01 · 断碑灰坑外围调查',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m01_ember_relic'],
    requiredKills: { monsterId: 'v11_mob_mist_puppet', count: 3 },
    summary: '按沈砚标定的坐标前往断碑灰坑，驱散侵扰遗址的蚀痕会探子与游荡雾傀（3 只），取得坑底初勘实录。',
    narrative: '蚀痕会探子仓皇退去，灰坑深处露出明显高于近代战场的古旧地层纹理。',
    rewards: {
      cultivationXp: 5e14,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 4 }],
      clueIds: ['clue_xi_m01_ember_cataclysm'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m01_layered_ash',
    mapId: 'xi_m01_ember_wasteland',
    title: 'XI-M01 · 古战焦层上下层剖面',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e01_ash_alliance'],
    summary: '重返余烬荒原采集上、下两层不同年代的灰烬样本，确认同一焦土下存在迥异的风化纪元痕迹。',
    narrative: '表层灰烬滚烫焦灼，底层石壳却干涸如亘古枯骨，时间脉络明显断层。',
    rewards: {
      cultivationXp: 4e14,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 8 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m02_shore_arrival',
    mapId: 'xi_m02_crimson_coast',
    title: 'XI-M02 · 血色海岸赤潮断崖',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e01_ash_alliance'],
    summary: '踏入 XI-M02 血色海岸，完成首次沿岸巡勘，观察赤潮退落时礁石间的暗红结晶。',
    narrative: '赤红潮汐拍打悬崖却无半点涛声，灵气呈现沉郁滞留的奇异态样。',
    rewards: {
      cultivationXp: 5e14,
      items: [
        { itemId: 'herb_v11_clear_dew_leaf', count: 6 },
        { itemId: 'mat_v11_pure_jade_ash', count: 4 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m02_crimson_stele',
    mapId: 'xi_m02_crimson_coast',
    title: 'XI-M02 · 海岸断代残碑拓印',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m02_shore_arrival'],
    summary: '清理赤潮断崖下的苔蚀残碑并完成拓印，永久记录「血色海岸异常环境记录」。',
    narrative: '碑文采用的古历法与余烬荒原残刻完全不同，证明两地遗迹绝非出自同一时期仓促构建。',
    rewards: {
      cultivationXp: 6e14,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 4 }],
      clueIds: ['clue_xi_m02_crimson_env'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m01_env_anomaly',
    mapId: 'xi_m01_ember_wasteland',
    title: 'XI-M01 · 灰雾滞流点（环境异常观测）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_m02_clue_done'],
    summary: '在【诡异观测】框架下对余烬荒原灰雾滞流点完成环境异常识别观测。',
    narrative: '观测确认灰雾滞流仅扭曲区域地脉灵气流速，并未割裂界壁空间尺规。',
    rewards: {
      cultivationXp: 5e14,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m02_env_echo',
    mapId: 'xi_m02_crimson_coast',
    title: 'XI-M02 · 静默赤潮眼（环境异常对照）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m01_env_anomaly'],
    summary: '在血色海岸「静默赤潮眼」执行识别与调查，印证赤潮与荒原灰雾同属环境异常但脉络迥异。',
    narrative: '暗红潮眼虽亦属环境异变，其寒滞灵脉与荒原焦雾截然相反。',
    rewards: {
      cultivationXp: 6e14,
      items: [{ itemId: 'herb_v11_clear_dew_leaf', count: 4 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m02_spatial_glimpse',
    mapId: 'xi_m02_crimson_coast',
    title: 'XI-M02 · 远望裂空台（空间异常保底测绘）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_m02_clue_done'],
    summary: '【无需进入 XI-M04 的合法主线路径 B】在血色海岸北端断崖远距测绘海天交界处的空间折光，取得空间异常初步证据。',
    narrative: '虽未踏足断界石原，你已精确录下天际线无声割裂界壁刻度的空间折光初证（标注「远距初测」）。',
    rewards: {
      cultivationXp: 7e14,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 4 }],
      plotFlags: ['flag_xi_ch1_spatial_evid'],
      clueIds: ['clue_xi_m04_spatial_anomaly'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m04_spatial_rift',
    mapId: 'xi_m04_fractured_stone_plain',
    title: 'XI-M04 · 断界浮石静默裂隙（可选深度调查）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e01_ash_alliance'],
    summary: '【可选深度分支 A】踏入 XI-M04 断界石原实地考察浮石之间的无声空间裂隙，补充空间异常详录并解锁额外回馈。',
    narrative: '近距离观测下，悬空巨石间潜藏着极易引发空间反噬的细密裂纹，你果断将其详录补充入史录。',
    rewards: {
      cultivationXp: 1.0e15,
      items: [
        { itemId: 'mat_v11_origin_rune_plate', count: 4 },
        { itemId: 'mat_v11_weird_mist_crystal', count: 3 },
      ],
      plotFlags: ['flag_xi_ch1_spatial_evid', 'flag_xi_m04_alt_route'],
      clueIds: ['clue_xi_m04_spatial_anomaly'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m03_palace_gate',
    mapId: 'xi_m03_ancient_palace_ruins',
    title: 'XI-M03 · 古殿殿前广场与强拆小队',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_mist_puppet', count: 3 },
    summary: '踏入原创外围遗址【XI-M03 古殿遗迹】，驱散企图强轰殿门的蚀痕会外围探子与残留雾傀（3 只）。',
    narrative: '蚀痕会领队见势不妙退入灰雾，这座独立的古代观测遗址外廊完整保留了下来（非接引古殿本体）。',
    rewards: {
      cultivationXp: 8e14,
      items: [
        { itemId: 'mat_v11_sky_gold_grain', count: 3 },
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m03_remnant_ward',
    mapId: 'xi_m03_ancient_palace_ruins',
    title: 'XI-M03 · 外廊残存隔绝禁制',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m03_palace_gate'],
    summary: '调查古殿外廊尚未彻底失效的守御阵纹，确认其专司隔绝外界灰雾而非攻伐杀阵。',
    narrative: '纹路精密内敛，证明建殿者的初衷是长期驻守与远距离观测，而非仓促构建的战堡。',
    rewards: {
      cultivationXp: 6e14,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m03_broken_rig',
    mapId: 'xi_m03_ancient_palace_ruins',
    title: 'XI-M03 · 偏廊断代观测铜枢',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m03_remnant_ward'],
    summary: '在古殿偏廊采集三枚完整榫卯咬合的「断代观测铜枢×3」，准备呈交公输朔检验。',
    narrative: '铜枢齿距精确至毫厘，内壁尚镌刻早于近代大战的防雾镇纹。',
    rewards: {
      cultivationXp: 6e14,
      items: [
        { itemId: 'item_xi_ch1_copper_pivot', count: 3 },
        { itemId: 'mat_v11_sky_gold_grain', count: 3 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m03_nameless_record',
    mapId: 'xi_m03_ancient_palace_ruins',
    title: 'XI-M03 · 侧厅刻录碑匣无名记录',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m03_broken_rig'],
    summary: '循公输朔所授解纹之法开启古殿侧厅「刻录碑匣」，读取一段早于近代黑暗大战的无名观测日志。',
    narrative: '碑匣中保存着三处跨纪元观测刻度，却只字未提立碑者姓名与宗派归属。',
    rewards: {
      cultivationXp: 7e14,
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m03_dilu_trace',
    mapId: 'xi_m03_ancient_palace_ruins',
    title: 'XI-M03 · 正厅石阶帝落外围遗痕',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m03_nameless_record'],
    summary: '于正厅石阶旁勘查一道极淡的足印与灰白火痕，录存「古殿观测设施及帝落时代相关痕迹」（仅作历史外围考证）。',
    narrative: '那缕隐约合乎帝落气息的余痕沉默不语，提示远古强者曾短暂途经此地，绝不牵动原著终局定数。',
    rewards: {
      cultivationXp: 8e14,
      clueIds: ['clue_xi_m03_palace_dilu'],
      plotFlags: ['flag_xi_e03_emperor_fall_traces'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m03_initial_restore',
    mapId: 'xi_m03_ancient_palace_ruins',
    title: 'XI-M03 · 外围测脉铜仪初步修复',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m03_dilu_trace'],
    requiredItems: [
      { itemId: 'item_xi_ch1_copper_pivot', count: 3, consume: true },
      { itemId: 'mat_v11_sky_gold_grain', count: 12, consume: true },
      { itemId: 'mat_v11_origin_rune_plate', count: 8, consume: true },
    ],
    summary: '消耗「断代观测铜枢×3」与先驱金属/阵盘，在万古遗藏体系下完成「外围测脉铜仪」初步修复，重现观星微光并开放 XI-AC02 / XI-DV03 获取入口。',
    narrative: '测脉铜仪伴随清越机括声缓缓转动，三丈内的灰雾瞬间被隔绝在外，星纹刻度重新点亮。',
    rewards: {
      cultivationXp: 1.0e15,
      plotFlags: ['flag_xi_ch1_palace_restored'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m03_stable_reading',
    mapId: 'xi_m03_ancient_palace_ruins',
    title: 'XI-M03 · 测脉铜仪稳定星纹读数',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m03_initial_restore'],
    requiredFlags: ['flag_xi_e02_beneath_embers'],
    summary: '读取连续观测后的稳定指针刻度，确定性解出指向西北远方的「失落天城外围坐标」。',
    narrative: '主指针越过层层灰雾稳稳停在西北天际，坐标索引显示远方存在一座大型古代城池遗址。',
    rewards: {
      cultivationXp: 9e14,
      items: [{ itemId: 'item_xi_ch1_lost_city_coords', count: 1 }],
      plotFlags: ['flag_xi_ch1_lost_city_coords'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m03_nameless_bell',
    mapId: 'xi_m03_ancient_palace_ruins',
    title: 'XI-M03 · 偏殿无名古钟座（XI-AC02）',
    category: 'hidden',
    actionType: 'combat_clear',
    requireMapABComplete: false,
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch1_palace_restored'],
    summary: '【可选收藏·非主线必需】修复外围铜仪后清理偏殿无名钟座积灰，确定性激活纪元古器收藏【XI-AC02 · 古殿无名钟】。',
    narrative: '灰层拂落，一枚沉寂万古的小型青铜无名钟发出低沉余音，完整收入专属器物图鉴（独立于主线，绝不卡关）。',
    rewards: {
      cultivationXp: 8e14,
      items: [{ itemId: 'relic_xi_ac02_nameless_bell', count: 1 }],
      plotFlags: ['flag_xi_relic_ac02_acquired'],
    },
    modId: MOD_ID,
  },
  // === 第二篇《失落的文明》21 处主线/可选调查节点 + 8 处可选器物确定性入口 ===
  {
    id: 'node_xi_m05_city_gate_survey',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 失落天城东阙断桥初勘',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch1_complete'],
    summary: '沿沈砚标定的东阙断桥踏入 XI-M05 失落天城外环，确认进退锚点并勘测外城廓形。',
    narrative: '天城外环残垣高耸入云，百工铜炉与稳空阵柱竟同时矗立在断桥两侧，格局远超外围哨殿。',
    rewards: {
      cultivationXp: 9e14,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_five_traces_scan',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 天城五类古代技术遗痕辨识',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m05_city_gate_survey'],
    summary: '辨识炼器、阵法、修行、生命、观测五类截然不同的技术遗痕，入录「失落天城多文明遗构初录」。',
    narrative: '五座旧坊连度量尺规与导灵纹理都迥然相异，显非出自单一古国或同一时代之手。',
    rewards: {
      cultivationXp: 1.0e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      clueIds: ['clue_xi_m05_sky_city_multi_civ'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_staggered_shutdown',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 百工坊与观星塔停转落差勘验',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m05_five_traces_scan'],
    summary: '查验天城各区设施停转与蚀痕沉积年代，证实并非同一时间仓促废弃。',
    narrative: '百工铜炉的炉灰已凝固万古，相邻的观星残塔却仍有极晚近纪元的校准残纹。',
    rewards: {
      cultivationXp: 1.0e15,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_artisan_array_audit',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 炼器百工炉与稳空阵桩分项录存',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_01_done'],
    summary: '分项录存炼器文明与阵法文明技术细节，登录稳空阵桩设施记录与「五脉技术分野档案」。',
    narrative: '炼器重器骨耐久，阵法重界壁封存——你为两者分别建立档案，并与此前海岸百工残片互作旁证。',
    rewards: {
      cultivationXp: 1.1e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      clueIds: ['clue_xi_m05_five_civ_division'],
      plotFlags: ['flag_xi_ch2_fac_array_logged'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_cultivation_life_obs_audit',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 修行、生命与观测三脉残档录存',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m05_artisan_array_audit'],
    summary: '在天城其余城区分别录存修行、生命与观测三脉的残存知识索引，确定彼此独立并行。',
    narrative: '演武台、古药圃与观星残塔各自封闭成环，没有任何证据表明它们曾被强行归入同一套功法体系。',
    rewards: {
      cultivationXp: 1.1e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_anom_stagnant_forge',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 百工残炉封存滞留观测点',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_01_done'],
    summary: '靠近百工区凝滞不散的残炉，于【诡异观测】完成「封存类异常」第 1 阶【观察】（不强制净化）。',
    narrative: '炉内星火与外侧镇纹同步静止于刹那，像极了一道精准封存的纪元切片。',
    rewards: {
      cultivationXp: 1.0e15,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 3 }],
      plotFlags: ['flag_xi_ch2_m05_anom_observed'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m06_stele_arrival',
    mapId: 'xi_m06_wordless_stele_forest',
    title: 'XI-M06 · 无字碑林外围碑阵勘测',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_02_done'],
    summary: '踏入 XI-M06 无字碑林，排查外围光滑石碑阵列与空间微扰边界。',
    narrative: '千丈无字巨碑矗立于灰白雾海间，表面光洁无字，底座却密布刻度严谨的定位槽孔。',
    rewards: {
      cultivationXp: 1.2e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m06_nonverbal_records',
    mapId: 'xi_m06_wordless_stele_forest',
    title: 'XI-M06 · 阵纹、排列与空间投影非文字读取',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m06_stele_arrival'],
    summary: '借助公输朔的碑林频谱校对石盘，读取非文字记载并入录「无字碑林非文字刻录考证」。',
    narrative: '随着校准盘轻转，石碑表面映出阵纹折射、器距记年与空间投影三套截然不同的古史密语。',
    rewards: {
      cultivationXp: 1.3e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      clueIds: ['clue_xi_m06_wordless_records'],
      plotFlags: ['flag_xi_ch2_fac_calibrator_logged'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m06_anom_blank_echo',
    mapId: 'xi_m06_wordless_stele_forest',
    title: 'XI-M06 · 断文回响碑异常观测入口',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m06_stele_arrival'],
    summary: '触发断文回响碑异常观测，于【诡异观测】完成【观察→识别】两阶识别「历史类异常」。',
    narrative: '石碑映象中数段纪年忽然中断，既有外力封存的痕迹，也有历法失传留下的天然断口。',
    rewards: {
      cultivationXp: 1.2e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      plotFlags: ['flag_xi_ch2_m06_anom_identified'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_alt_cultivation_archive',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 天城演武残卷馆（M07 保底路径）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_03_done'],
    summary: '【无需进入 XI-M07 的合法主线保底路径】整理天城演武残卷馆密档，确定性取得修行文明道路实证与简录档案。',
    narrative: '即使尚未深入险峻的万法遗墟，你已在天城残卷馆取得足量修行文明对照简录，主线顺畅衔接。',
    rewards: {
      cultivationXp: 1.2e15,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 3 }],
      plotFlags: ['flag_xi_ch2_cultivation_evid'],
      clueIds: ['clue_xi_ch2_cultivation_path'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m06_alt_life_stele',
    mapId: 'xi_m06_wordless_stele_forest',
    title: 'XI-M06 · 碑林枯荣残刻样本（M08 保底路径）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_03_done'],
    summary: '【无需进入 XI-M08 的合法主线保底路径】在无字碑林提取枯荣残刻拓本，确定性取得生命文明道路实证与简录档案。',
    narrative: '即便暂不前往高危寂灭山脉，碑林中的枯荣刻拓已足够支撑第二篇生命道路的对照论证。',
    rewards: {
      cultivationXp: 1.2e15,
      items: [{ itemId: 'herb_v11_clear_dew_leaf', count: 4 }],
      plotFlags: ['flag_xi_ch2_life_evid'],
      clueIds: ['clue_xi_ch2_life_path'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m07_martial_ruins_field',
    mapId: 'xi_m07_myriad_laws_ruins',
    title: 'XI-M07 · 万法演武古台实地详录（可选分支）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_02_done'],
    summary: '【可选深度路径】踏入 XI-M07 万法遗墟实地考察演武投影古台，授予修行文明详录、额外研究点并可联动 XI-X03。',
    narrative: '残破演武阵图依然流转着凌厉战意，你录存下比天城残卷馆更完整的修行演进史痕。',
    rewards: {
      cultivationXp: 1.5e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 3 }],
      plotFlags: ['flag_xi_ch2_cultivation_evid', 'flag_xi_ch2_m07_field_done', 'flag_xi_ch2_fac_martial_logged'],
      clueIds: ['clue_xi_ch2_cultivation_path'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m08_life_valley_field',
    mapId: 'xi_m08_silent_destruction_mts',
    title: 'XI-M08 · 寂灭山脉生命旧所详录（可选分支）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_03_done'],
    summary: '【可选深度路径】深入 XI-M08 寂灭山脉实地勘察生命温养古槽，授予生命文明详录、额外研究点并可联动 XI-X03。',
    narrative: '枯死古木中心仍护着一缕微弱青意，生命文明曾于此对抗全境凋零却终究惜败。',
    rewards: {
      cultivationXp: 1.5e15,
      items: [{ itemId: 'herb_v11_clear_dew_leaf', count: 5 }],
      plotFlags: ['flag_xi_ch2_life_evid', 'flag_xi_ch2_m08_field_done', 'flag_xi_ch2_fac_life_logged'],
      clueIds: ['clue_xi_ch2_life_path'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m08_anom_wither_bloom',
    mapId: 'xi_m08_silent_destruction_mts',
    title: 'XI-M08 · 枯荣瞬化生物异常观测（可选）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_03_done'],
    summary: '【可选 M08 诡异观测】观察并记录枯荣瞬化群落的「生物类异常」，绝不构成主线前进阻碍。',
    narrative: '灵植在三息间抽芽又化为飞灰，保留下罕见的生命衰变观测样本。',
    rewards: {
      cultivationXp: 1.3e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_hearth_restore',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 天城外围百工校验台初步修复',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_03_done'],
    requiredItems: [
      { itemId: 'mat_v11_sky_gold_grain', count: 3, consume: true },
      { itemId: 'mat_v11_origin_rune_plate', count: 3, consume: true },
    ],
    summary: '投入少量常规材料修复「天城外围百工校验台」（仅恢复局部校验功能，绝不恢复完整炼器文明）。',
    narrative: '台面火纹重新稳定亮起，足以校验后续从古坛带回的多文明构件，同时开放 XI-AC03 获取入口。',
    rewards: {
      cultivationXp: 1.3e15,
      plotFlags: ['flag_xi_ch2_hearth_restored'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_unattended_rig',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 天城无主自转设施排查',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_04_done'],
    summary: '查验天城中早已失去维护者、却仍在孤立空转数个纪元的古坊枢纽。',
    narrative: '另一脉工坊早成死灰时，这套水运阵枢纽仍在依照既定节律空转，宛如失联后的孤舟。',
    rewards: {
      cultivationXp: 1.3e15,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 3 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m06_isolation_gaps',
    mapId: 'xi_m06_wordless_stele_forest',
    title: 'XI-M06 · 五文明断代与长期隔绝证据核查',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_04_done'],
    summary: '在无字碑林核对各文明停止交流与纪年失联的时间跨度，入录「五文明断层与非同步衰退年表」。',
    narrative: '铭文显示五脉灭绝与沉寂跨越了漫长岁月，它们并非携手赴死的同一支联盟。',
    rewards: {
      cultivationXp: 1.4e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      clueIds: ['clue_xi_m06_civilization_gap'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m09_altar_arrival',
    mapId: 'xi_m09_ancient_altar',
    title: 'XI-M09 · 古老祭坛五方结构初勘',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_05_done'],
    summary: '踏入 XI-M09 古老祭坛，勘测五方祭台底座的多文明交汇构件与接缝修补痕迹。',
    narrative: '台基接缝层层相叠，分明是不同时代、不同文明先后在同一旧基上接续添筑所致。',
    rewards: {
      cultivationXp: 1.5e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 3 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m09_hidden_outer_record',
    mapId: 'xi_m09_ancient_altar',
    title: 'XI-M09 · 祭坛外围隐藏刻录与测度中枢勘查',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m09_altar_arrival'],
    summary: '发掘祭坛外围确定性隐藏刻录并登记五方测度中枢属性，入录「古老祭坛多文明技术交汇实录」。',
    narrative: '刻录明确记述五脉曾在危机迫近时分别借坛校准方位，却从未合流为一宗一统。',
    rewards: {
      cultivationXp: 1.6e15,
      clueIds: ['clue_xi_m09_altar_convergence'],
      plotFlags: ['flag_xi_ch2_fac_altar_hub_logged'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m09_anom_altar_resonance',
    mapId: 'xi_m09_ancient_altar',
    title: 'XI-M09 · 五方祭坛因果共振异常勘察',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m09_altar_arrival'],
    summary: '完成 M09 祭坛共振异常三阶观测并开放五选一合法处置（绝不强制净化，不影响原始史录）。',
    narrative: '五处共振频谱在此同振，却只能说与天城、荒原异象表现相近，尚难断为同源。',
    rewards: {
      cultivationXp: 1.5e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 3 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m09_pre_war_layer',
    mapId: 'xi_m09_ancient_altar',
    title: 'XI-M09 · 祭坛最底层早于战争异常刻痕提取',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_06_done'],
    summary: '自古老祭坛最底层石基提取早于已知黑暗战争年代的异常刻痕，入录「早于已知战争的祭坛底层异常记」。',
    narrative: '最古老的一层刻度明确落在已知大战之前——而外环指向碑，正遥指前方的断天古战场。',
    rewards: {
      cultivationXp: 1.8e15,
      items: [{ itemId: 'mat_v11_seal_core_shard', count: 1 }],
      clueIds: ['clue_xi_m09_pre_war_anomaly'],
    },
    modId: MOD_ID,
  },
  // === 第二篇 8 处可选器物确定性入口（绝不阻塞主线、严格去重） ===
  {
    id: 'node_xi_m05_tr01_artisan_rule',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 百工遗构尺规暗格（XI-TR01）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_five_civ_index_open'],
    summary: '【可选收藏·非主线必需】勘测天城百工坊尺规暗格，确定性收取纪元宝器【XI-TR01 · 百工玄金尺】。',
    narrative: '玄金尺沉稳冰凉，完整收录五脉早期的度量差异刻度。',
    rewards: {
      cultivationXp: 9e14,
      items: [{ itemId: 'relic_xi_tr01_artisan_gold_rule', count: 1 }],
      plotFlags: ['flag_xi_relic_tr01_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_tr02_pivot_vault',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 稳空阵柱机关残库（XI-TR02）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_five_civ_index_open'],
    summary: '【可选收藏·非主线必需】破开稳空阵柱旁机关暗匣，确定性收取纪元宝器【XI-TR02 · 天城机关枢】。',
    narrative: '一枚结构奇诡的天城机关枢完整收入囊中，印证阵法文明的空间封存技艺。',
    rewards: {
      cultivationXp: 9e14,
      items: [{ itemId: 'relic_xi_tr02_sky_city_pivot', count: 1 }],
      plotFlags: ['flag_xi_relic_tr02_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_artisan_core_relic',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 百工校验中枢古炉（XI-AC03）',
    category: 'hidden',
    actionType: 'combat_clear',
    requireMapABComplete: false,
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_hearth_restored'],
    summary: '【可选收藏·非主线必需】完成百工校验台初步修复后，于天城百工中枢确定性解锁【XI-AC03 · 天城百工炉心】。',
    narrative: '炉心虽不复全盛烈焰，仍将百工一脉保存材质的核心工艺完整收入典藏。',
    rewards: {
      cultivationXp: 1.2e15,
      items: [{ itemId: 'relic_xi_ac03_sky_city_furnace', count: 1 }],
      plotFlags: ['flag_xi_relic_ac03_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m06_tr03_stele_rubbing',
    mapId: 'xi_m06_wordless_stele_forest',
    title: 'XI-M06 · 碑林深处拓印台（XI-TR03）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_stele_compare_done'],
    summary: '【可选收藏·非主线必需】启用碑林古拓石台留样，确定性获取纪元宝器【XI-TR03 · 无字碑林拓印盘】。',
    narrative: '拓印盘映出多道早已失传的古代非文字记年刻度。',
    rewards: {
      cultivationXp: 1.0e15,
      items: [{ itemId: 'relic_xi_tr03_stele_rubbing_plate', count: 1 }],
      plotFlags: ['flag_xi_relic_tr03_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m07_tr04_martial_token',
    mapId: 'xi_m07_myriad_laws_ruins',
    title: 'XI-M07 · 万法演武古令龛（XI-TR04）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_m07_field_done'],
    summary: '【可选收藏·非主线必需】查验万法演武古台验证令龛，确定性获取【XI-TR04 · 万法演武令】。',
    narrative: '演武令背面残刻记录着失落修行文明对高境路途的探索。',
    rewards: {
      cultivationXp: 1.1e15,
      items: [{ itemId: 'relic_xi_tr04_myriad_laws_token', count: 1 }],
      plotFlags: ['flag_xi_relic_tr04_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m08_tr05_life_heart',
    mapId: 'xi_m08_silent_destruction_mts',
    title: 'XI-M08 · 古木生命核石室（XI-TR05）',
    category: 'hidden',
    actionType: 'combat_clear',
    requireMapABComplete: false,
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_m08_field_done'],
    summary: '【可选收藏·非主线必需】探察寂灭山脉生命旧所核心石室，确定性获取【XI-TR05 · 生命古木之心】。',
    narrative: '一颗微温的生命晶核封存在朽木深处，印证生命文明曾经的执着努力。',
    rewards: {
      cultivationXp: 1.1e15,
      items: [{ itemId: 'relic_xi_tr05_ancient_life_heart', count: 1 }],
      plotFlags: ['flag_xi_relic_tr05_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m09_tr06_five_array',
    mapId: 'xi_m09_ancient_altar',
    title: 'XI-M09 · 五方接缝阵纹勘测（XI-TR06）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_05_done'],
    summary: '【可选收藏·非主线必需】比对古老祭坛五方拼接底座，确定性收取【XI-TR06 · 五方阵纹盘】。',
    narrative: '阵纹盘忠实保留五脉在不同时代交错嵌合的刻度。',
    rewards: {
      cultivationXp: 1.2e15,
      items: [{ itemId: 'relic_xi_tr06_five_array_plate', count: 1 }],
      plotFlags: ['flag_xi_relic_tr06_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m09_ac04_altar_core',
    mapId: 'xi_m09_ancient_altar',
    title: 'XI-M09 · 五方祭坛隐藏测度核心（XI-AC04）',
    category: 'hidden',
    actionType: 'combat_clear',
    requireMapABComplete: false,
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_06_done'],
    summary: '【可选收藏·非主线必需】完成 Ch2-06 祭坛勘测后开启五方测度隐藏石函，确定性获取【XI-AC04 · 五方祭坛中枢】。',
    narrative: '五方祭坛中枢仍残留着超越单一大战的古老共鸣图谱，被安全收入 Mod 独立典藏。',
    rewards: {
      cultivationXp: 1.5e15,
      items: [{ itemId: 'relic_xi_ac04_five_altar_core', count: 1 }],
      plotFlags: ['flag_xi_relic_ac04_acquired'],
    },
    modId: MOD_ID,
  },
  // === 第三篇《黑暗战争的另一面》19 处核心/可选探索节点 (Gemini 清单，避开 node_v11_eerie_stele_puzzle) ===
  {
    id: 'node_xi_m10_frontline_arrival',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 断天古战场外围阵线初勘',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_complete'],
    summary: '循古坛指针踏入断天古战场，踏勘叠压残阵地貌并确立「断天古战场阵线地貌实录」。',
    narrative: '残破阵线绵延无尽，断戟凝霜之处显露此地曾爆发撼动纪元的绝世血战。',
    rewards: {
      cultivationXp: 1.8e15,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 2 }],
      clueIds: ['clue_xi_m10_frontline_scale'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_war_layers_survey',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 多纪元战痕叠加地层采样',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m10_frontline_arrival'],
    summary: '采集战场焦土之下截然不同的多层碎岩样本，录存「跨纪元战层叠加年代证据」。',
    narrative: '表层虽是黑血灼痕，底下三尺却压着另一种风化年代迥异的断代碎岩。',
    rewards: {
      cultivationXp: 1.9e15,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 2 }],
      clueIds: ['clue_xi_m10_multi_era_strata'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_war_inscriptions',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 战场残壁铭文与古战留影搜集',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_01_done'],
    summary: '逐字抄录南北断碑铭文、残阵图与古战留影，入录「古战场残存铭文与战记汇录」。',
    narrative: '同一片高地北面记述界海大动乱死守，南面断碑却刻着更古老的纪元号。',
    rewards: {
      cultivationXp: 2.0e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      clueIds: ['clue_xi_m10_war_records'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_contradictory_logs',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 矛盾战记时间戳与阵向筛查',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m10_war_inscriptions'],
    summary: '筛查各方战记互相抵牾的年代与阵线方向，保留原始矛盾记录（不强行圆谎）。',
    narrative: '数段战记交相抵牾，证明后世史官误把多段不同时期的战乱混写成了同一笔账。',
    rewards: {
      cultivationXp: 2.0e15,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_alt_dark_trench',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 战场焦黑阵壕样本（M11 保底路径）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '【无需进入 XI-M11 的合法主线保底路径】在断天古战场焦黑阵壕采得黑暗侵蚀初证，并开放「古战场焦黑阵壕黑暗侵蚀」观测入口。',
    narrative: '阵壕中残留着明显的黑暗腐蚀气息，无需冒进黑雾边境亦足以确认黑暗侵蚀实证。',
    rewards: {
      cultivationXp: 2.1e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      clueIds: ['clue_xi_ch3_dark_erosion'],
      plotFlags: ['flag_xi_ch3_dark_erosion_evid'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_anom_non_dark_rift',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 早于战争的静默焦裂观测入口',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '查验三里外既无黑血气息亦不染阴寒的静默焦裂，入录「早于已知黑暗战争的焦裂异常记」并开启诡异观测识别。',
    narrative: '岩骨折纹早在大战前便已烙入石髓，与蚀痕会妄图归为一谈的黑雾截然不同。',
    rewards: {
      cultivationXp: 2.1e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      clueIds: ['clue_xi_m10_pre_war_anomaly'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m11_black_mist_field',
    mapId: 'xi_m11_black_mist_border',
    title: 'XI-M11 · 黑雾边境实地详录勘测（可选）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '【可选 M11 深入路径】深入黑雾边境采录详录版黑暗侵蚀样本与旧哨观测桩记录，追加史录修订而不覆盖原证。',
    narrative: '旧哨观测桩完整录下黑雾在折光石柱前骤停的浓度边界，为第三篇提供详实佐证。',
    rewards: {
      cultivationXp: 2.4e15,
      items: [
        { itemId: 'mat_v11_weird_mist_crystal', count: 3 },
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
      ],
      clueIds: ['clue_xi_ch3_dark_erosion'],
      plotFlags: ['flag_xi_ch3_dark_erosion_evid', 'flag_xi_ch3_fac_mist_monitor_logged'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m11_anom_black_mist',
    mapId: 'xi_m11_black_mist_border',
    title: 'XI-M11 · 黑雾蚀流区环境异常观测（可选）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '【可选 M11 诡异观测】在黑雾边境比对黑雾蚀流与非黑暗空间折光的物理界限（绝不产生离线污染）。',
    narrative: '黑雾浓度图谱清晰剥离了黑暗力量本身与更早期空间裂纹的差异。',
    rewards: {
      cultivationXp: 2.2e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_alt_weapon_mound',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 古兵冢遗骸三分断代（M12 保底路径）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_03_done'],
    summary: '【无需进入 XI-M12 的合法主线保底路径】整理 M10 古兵冢遗骸，完成三类断代分类初证并入录「古兵遗骸三类断代分类考」。',
    narrative: '即便暂不前往万骨战原，古兵冢内上下层截然不同的氧化层已足够支撑三分断代实证。',
    rewards: {
      cultivationXp: 2.2e15,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 3 }],
      clueIds: ['clue_xi_ch3_war_remains'],
      plotFlags: ['flag_xi_ch3_war_remains_evid'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m12_bone_plain_field',
    mapId: 'xi_m12_myriad_bones_plain',
    title: 'XI-M12 · 万骨战原氧化层与四帝边缘史迹（可选）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '【可选 M12 深入路径】深入万骨战原实勘古兵氧化层与苍帝/羽帝外围史迹，录存残兵归档阵台记录并追加详录修订。',
    narrative: '苍、羽二帝边缘战痕之下依然压着半个纪元以前的残片，无声推翻了“全由一役所致”的臆断。',
    rewards: {
      cultivationXp: 2.5e15,
      items: [
        { itemId: 'mat_v11_sky_gold_grain', count: 3 },
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
      ],
      clueIds: ['clue_xi_ch3_war_remains'],
      plotFlags: ['flag_xi_ch3_war_remains_evid', 'flag_xi_ch3_fac_bone_rack_logged'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m12_anom_war_remnant',
    mapId: 'xi_m12_myriad_bones_plain',
    title: 'XI-M12 · 古战阵兵煞残响观测（可选）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '【可选 M12 诡异观测】观察万骨战原兵煞残响（historical），协助区分战争遗留与无源深层异常。',
    narrative: '古兵震鸣虽烈，脉络却纯属战阵杀伐余波，并未牵涉更深一层的无名异变。',
    rewards: {
      cultivationXp: 2.2e15,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_willow_pagoda_echo',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 柳神残枝与小塔古影历史留痕',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_03_done'],
    summary: '于断天古战场外围怀敬畏之心查验柳神与小塔当年血战羽帝留下的历史余韵（仅作见证，绝不替代原著战役）。',
    narrative: '一缕青翠柳影伴随古塔微鸣浮现刹那即散，那是属于绝代强者的既定历史，不容后人僭越改写。',
    rewards: {
      cultivationXp: 2.2e15,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 3 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_archive_beacon_restore',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 战痕校验台局部修复（万古遗藏）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_03_done'],
    requiredItems: [
      { itemId: 'mat_v11_sky_gold_grain', count: 4, consume: true },
      { itemId: 'mat_v11_origin_rune_plate', count: 3, consume: true },
    ],
    summary: '投入常规材料局部修复「断天古战场外围战痕校验台」，严格区分战争产物与战前异常（绝不复原原著战争兵器）。',
    narrative: '外围校验基座重新亮起稳定度量，成功映出氧化层的断代级差，并开启 XI-AC05 残旗暗龛入口。',
    rewards: {
      cultivationXp: 2.3e15,
      plotFlags: ['flag_xi_ch3_war_calibrator_restored'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_sea_triad_witness',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 界海三巨头残壁阶段性历史见证（XI-E07）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_04_done'],
    summary: '在古战场残壁外围聆听屠夫、养鸡的、卖假药的三位仙王巨头道出旧日见证，言罢隐入迷雾（绝不把其改造成战斗工具人）。',
    narrative: '屠夫冷言指出早在他们踏入界海之前怪事便已露苗头；卖假药的劝诫莫把所有脏水全泼在一场大战之上。',
    rewards: {
      cultivationXp: 2.4e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      plotFlags: ['flag_xi_e07_sea_triad_witness'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m13_valley_arrival',
    mapId: 'xi_m13_eternal_silence_valley',
    title: 'XI-M13 · 永寂深谷主线汇合初勘',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_05_done'],
    summary: '越过古战场迈入第三篇汇合终点「XI-M13 永寂深谷」，踏勘深谷封存石廊边界（零依赖 M11/M12）。',
    narrative: '谷内幽暗无风，所有喧嚣战意在谷口消弭无形，石廊深处透着跨越纪元的静默。',
    rewards: {
      cultivationXp: 2.5e15,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 3 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m13_corpse_emperor_archive',
    mapId: 'xi_m13_eternal_silence_valley',
    title: 'XI-M13 · 尸骸仙帝与灭世四帝外围档案（XI-E09）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m13_valley_arrival'],
    summary: '查验深谷封存的灭世老人与苍、鸿、羽三帝及尸骸仙帝外围历史档案，确证黑血之上另有源头（严禁任何真身挑战）。',
    narrative: '石座清晰指向黑暗源流枢纽——然而连尸骸仙帝当年究竟被何物所染，刻度之上却依然留白。',
    rewards: {
      cultivationXp: 2.6e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      clueIds: ['clue_xi_m13_unclassified_deep'],
      plotFlags: ['flag_xi_e09_corpse_emperor_record'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m13_anom_deep_silence',
    mapId: 'xi_m13_eternal_silence_valley',
    title: 'XI-M13 · 永寂无类深层异常回响入口',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m13_valley_arrival'],
    summary: '探察谷底无法归类为黑暗侵蚀或普通战损的深层因果异常，于【诡异观测】五选一合法处置（严格不强制净化）。',
    narrative: '深谷异常回响既不灼热也不阴蚀，静静驳斥了“一切皆源于单一战争”的简化结论。',
    rewards: {
      cultivationXp: 2.5e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m13_echo_relay_study',
    mapId: 'xi_m13_eternal_silence_valley',
    title: 'XI-M13 · 深谷静默回响石座研究（万古遗藏）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m13_valley_arrival'],
    summary: '读取深谷外围静默回响石座的跨区观测索引，入录「永寂深谷跨区域观测指向录」（严守外围不触禁区）。',
    narrative: '石座投影虽残缺不全，却已录下越过深谷、与早期观测彼此对应的跨区频谱索引。',
    rewards: {
      cultivationXp: 2.6e15,
      items: [{ itemId: 'mat_v11_seal_core_shard', count: 1 }],
      clueIds: ['clue_xi_m13_cross_region_link'],
      plotFlags: ['flag_xi_ch3_fac_silence_recorder_logged'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m13_farther_horizon_coords',
    mapId: 'xi_m13_eternal_silence_valley',
    title: 'XI-M13 · 深谷尽头彼岸方位对位点',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_06_done'],
    summary: '于永寂深谷尽头将未解异常读数与古殿铜仪、五方祭坛对位，确立前往「XI-M14 彼岸荒域」之航向（不揭露高原坐标）。',
    narrative: '三点成线，所有未能纳入黑暗战争的异常刻度一同指向深谷尽头外更遥远的彼岸荒域。',
    rewards: {
      cultivationXp: 2.8e15,
      items: [{ itemId: 'mat_v11_seal_core_shard', count: 1 }],
      plotFlags: ['flag_xi_ch3_m14_direction_ready'],
    },
    modId: MOD_ID,
  },
  // === 第三篇 4 处可选器物确定性入口（绝不阻塞主线、严格去重） ===
  {
    id: 'node_xi_m10_ac05_banner_relic',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 古战台残旗暗龛（XI-AC05）',
    category: 'hidden',
    actionType: 'combat_clear',
    requireMapABComplete: false,
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_war_calibrator_restored'],
    summary: '【可选收藏·非主线必需】局部修复外围战痕校验台后，于古战场残旗暗龛确定性获取【XI-AC05 · 断天古战旗】。',
    narrative: '古战旗历经多纪元厮杀仍存一缕坚韧道韵，现妥善收录入 Mod 独立图鉴典藏。',
    rewards: {
      cultivationXp: 1.8e15,
      items: [{ itemId: 'relic_xi_ac05_broken_heaven_banner', count: 1 }],
      plotFlags: ['flag_xi_relic_ac05_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m11_tr07_mist_box',
    mapId: 'xi_m11_black_mist_border',
    title: 'XI-M11 · 边境旧哨黑雾样本匣（XI-TR07）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '【可选收藏·非主线必需】开启黑雾边境旧哨所遗留的样本暗格，确定性获取【XI-TR07 · 黑雾封存匣】。',
    narrative: '一枚完好锁住界海黑雾静态样本的封存宝匣收入囊中，印证黑暗与非黑暗异变之界限。',
    rewards: {
      cultivationXp: 1.9e15,
      items: [{ itemId: 'relic_xi_tr07_black_mist_box', count: 1 }],
      plotFlags: ['flag_xi_relic_tr07_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m12_tr08_bones_banner',
    mapId: 'xi_m12_myriad_bones_plain',
    title: 'XI-M12 · 古兵原断代战阵旗架（XI-TR08）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '【可选收藏·非主线必需】清理万骨战原旧战阵旗架，确定性收取【XI-TR08 · 万骨战阵旗】。',
    narrative: '旗面叠加着不同纪元的战火灼痕，成为验证三类断代残骸的绝佳实物藏品。',
    rewards: {
      cultivationXp: 1.9e15,
      items: [{ itemId: 'relic_xi_tr08_myriad_bones_banner', count: 1 }],
      plotFlags: ['flag_xi_relic_tr08_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m13_tr09_echo_stone',
    mapId: 'xi_m13_eternal_silence_valley',
    title: 'XI-M13 · 深谷静默频谱石窟（XI-TR09）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_05_done'],
    summary: '【可选收藏·非主线必需】于永寂深谷专项勘测静默石窟，确定性收取【XI-TR09 · 深谷回响石】。',
    narrative: '回响石内封存着永寂深谷与彼岸方位对位的微弱频谱余韵，不带半点暴虐杀伐之气。',
    rewards: {
      cultivationXp: 2.0e15,
      items: [{ itemId: 'relic_xi_tr09_silence_echo_stone', count: 1 }],
      plotFlags: ['flag_xi_relic_tr09_acquired'],
    },
    modId: MOD_ID,
  },
  // === 第四篇《彼岸的痕迹》16 处核心/可选探索节点 (Gemini 清单) ===
  {
    id: 'node_xi_m14_landing_survey',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 彼岸荒域外围落脚点勘察',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_complete'],
    summary: '越过永寂深谷抵达 M14 彼岸荒域外围，建立稳固落脚点并排查界标风化轮廓。',
    narrative: '灰雾散开处并无单一战争的焦土层，反而叠压着多道风化程度迥异的观测界碑。',
    rewards: {
      cultivationXp: 2.8e15,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 2 }],
      plotFlags: ['flag_m14_landing_surveyed'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m14_multiera_ruins',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 多时期叠压遗迹层勘查',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_m14_landing_surveyed'],
    summary: '提取彼岸遗迹三层互异历法石基刻痕，入录「彼岸多时期遗迹」永久线索（不删除底层原始刻痕）。',
    narrative: '底层古契刻、中层另一历法与上层加固阵纹并立于同一座基座，见证了跨年代的接力观测。',
    rewards: {
      cultivationXp: 2.9e15,
      items: [{ itemId: 'mat_v11_pure_jade_ash', count: 2 }],
      clueIds: ['clue_xi_m14_multiera_foundations'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m14_triple_obs_site',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 三重观测遗址基座勘察',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch4_01_done'],
    summary: '深入 M14 查验三座三角遥望的古代观测台，入录「三重观测遗址」并触发三重遗址历史叠层异常观测。',
    narrative: '三座古台无祭祀槽亦无攻伐阵眼，台心却精妙预留了三套互相校验的观测接口。',
    rewards: {
      cultivationXp: 3.0e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      clueIds: ['clue_xi_m14_triple_obs_ruins'],
      plotFlags: ['flag_m14_triple_site_found', 'flag_evt_xi_ch4_triple_ruins_fragments'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m14_three_emperors_fragments',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 三帝观测残页石匣读取',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_m14_triple_site_found'],
    summary: '提取并核对石匣残页：确证叶凡发起、狠人大帝与无始大帝共同参与跨区观测，严格不妄推高原坐标。',
    narrative: '石匣残页措辞克制而严谨，记载了三帝对多处外围异常的联合观测（残页缺损，绝无诡异高原坐标）。',
    rewards: {
      cultivationXp: 3.1e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      clueIds: ['clue_xi_m14_three_emperors_activity'],
      plotFlags: [
        'flag_evt_three_emperors_fragments_read',
        'flag_evt_xi_ch4_yefan_obs_init',
        'flag_evt_xi_ch4_ruthless_wushi_join',
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m14_cross_region_archive',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 彼岸跨区比对台调档',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e10_beyond_observation_relics'],
    summary: '将 M06/M12/M13 与 M14 异常样本并置比对（与映照石脊等效取得），入录「跨区域异常记录」并标注因果未定。',
    narrative: '四域水晶拓片映出近似波形，年代刻度却各不相通——相似现象成立，同源定论仍保持留白。',
    rewards: {
      cultivationXp: 3.1e15,
      clueIds: ['clue_xi_m14_cross_region_anomalies'],
      plotFlags: ['flag_xi_ch4_cross_region_evid'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m14_anomaly_mirror_ridge',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 映照石脊异常采样点（可选等效）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e10_beyond_observation_relics'],
    summary: '【可选等效取证点】于映照石脊采录跨区异常波形样本，同样可达成「跨区域异常记录」并补充额外材料。',
    narrative: '石脊折光完整封存了彼岸波动的边缘衰减边界，为 CH4-03 提供双路径等效保障。',
    rewards: {
      cultivationXp: 3.1e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      clueIds: ['clue_xi_m14_cross_region_anomalies'],
      plotFlags: ['flag_m14_mirror_ridge_sampled', 'flag_xi_ch4_cross_region_evid'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m14_outer_obs_restore',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 三重外围观测台有限修复（万古遗藏）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e11_three_emperors_legacy'],
    requiredItems: [
      { itemId: 'mat_v11_pure_jade_ash', count: 4, consume: true },
      { itemId: 'mat_v11_origin_rune_plate', count: 2, consume: true },
    ],
    summary: '协助公输朔有限恢复「三重外围观测台」（仅限异常波形读取、跨区比对与残页解码，严禁定位高原坐标或触碰 M17 封印）。',
    narrative: '所有远距通道接口已被公输朔锁死，三重外围观测台仅吐出纯净而客观的读档比对数据。',
    rewards: {
      cultivationXp: 3.4e15,
      plotFlags: ['flag_fac_m14_obs_restored'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m14_x05_unclassified_match',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 无法归类的记录终检点（XI-X05 终站）',
    category: 'hidden',
    actionType: 'combat_clear',
    requireMapABComplete: false,
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e10_beyond_observation_relics'],
    summary: '【跨图探索链 XI-X05（M06→M12→M13→M14）第四站 · 非主线必需】比对四域未归类空白刻痕；四站全齐后唯一授予「XI-DV21｜异常比对记录盘」。',
    narrative: '即使不完成此链亦可正常通关第四篇；若你已走遍前站，四域例外刻痕将在此刻构成完整比对闭环。',
    rewards: {
      cultivationXp: 3.5e15,
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_ferry_ruins',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 无尽古渡残骸栈桥勘察',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch4_03_done'],
    summary: '踏入 M15 无尽古渡，勘察悬于雾海边缘的古渡栈桥结构并启动「古渡雾海环境漂移」观测入口。',
    narrative: '残破石栈上排满跨区转运信匣槽孔，却不见任何逆转光阴或直通禁区的阵眼。',
    rewards: {
      cultivationXp: 3.2e15,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 2 }],
      plotFlags: ['flag_m15_ferry_surveyed'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_lost_ferry_station',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 失落渡站核心藏匣室',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_m15_ferry_surveyed'],
    summary: '深入古渡核心「失落渡站」，提取跨年代混存的资料残片并入录「古渡信息传递记录」（确认古渡非时间通道）。',
    narrative: '失落渡站既存三帝观测后的整理抄件，亦混杂着更早纪元的残片与大片断档，足证其纯属资料转运枢纽。',
    rewards: {
      cultivationXp: 3.3e15,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 2 }],
      clueIds: ['clue_xi_m15_ferry_relay_records'],
      plotFlags: ['flag_m15_lost_station_discovered'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_ferry_archive_dock_entry',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 古渡资料封存坞检视（万古遗藏）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_m15_lost_station_discovered'],
    summary: '检视「古渡资料封存坞」信匣编号与转运编码，彻底否定“时空古路”误传。',
    narrative: '信匣封装印记横跨多个时代，每一枚铭文只渡档案与文书，不渡生灵穿梭过去与未来。',
    rewards: {
      cultivationXp: 3.2e15,
      plotFlags: ['flag_m15_dock_inspected'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_pollen_empress_memorial',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 花粉帝旧史封存匣核实',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch4_04_done'],
    summary: '开匣查验花粉帝历史遗留：确证花粉帝曾主动进攻诡异高原并最终陨落于高原之外（不补写高原内部经历或改写结局）。',
    narrative: '一缕枯败古花道韵静散于空气中，如实记下那位孤勇者主动叩击高原、陨落高原之外的既定史实。',
    rewards: {
      cultivationXp: 3.4e15,
      clueIds: ['clue_xi_m15_pollen_empress_legacy'],
      plotFlags: [
        'flag_evt_pollen_empress_verified',
        'flag_evt_xi_ch4_pollen_assault_plateau',
        'flag_evt_xi_ch4_pollen_fall_outside',
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_divided_chronology_vault',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 断代历法石窖三栏梳理',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_evt_pollen_empress_verified'],
    summary: '将更早期观测、花粉帝遗留与三帝观测三条时间线并置分栏，入录「被分隔的观测年代」及七处矛盾清单。',
    narrative: '三条历史线在石窖中各守其位，彼此印证之外仍保留七处不可消除的年代冲突。',
    rewards: {
      cultivationXp: 3.4e15,
      clueIds: ['clue_xi_m15_divided_chronologies'],
      plotFlags: ['flag_m15_chronology_divided'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_ferry_relay_restore',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 古渡中继观测塔有限修复（万古遗藏）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e11_three_emperors_legacy'],
    requiredItems: [
      { itemId: 'mat_v11_sky_gold_grain', count: 4, consume: true },
      { itemId: 'mat_v11_seal_core_shard', count: 2, consume: true },
    ],
    summary: '有限恢复「古渡中继观测塔」与 M14 同步读档，入录「彼岸观测汇总」并开启「古渡史录因果干扰」处置入口。',
    narrative: '跨纪元对照报表缓缓吐出：没有高原坐标，亦不触动任何禁区封印，只见各处余波指向同一外围区域。',
    rewards: {
      cultivationXp: 3.6e15,
      clueIds: ['clue_xi_m15_beyond_obs_synthesis'],
      plotFlags: ['flag_fac_m15_relay_restored'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_m16_bearing_beacon',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 古渡外围回响定向碑校准',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e12_pollen_empress_legacy'],
    summary: '校准指向 M16「源头回响之地」的安全外围调查航向，入录「源头回响之地外围方向」（严守不含高原坐标）。',
    narrative: '定向碑只指向更深外围的下一处调查站点，至于尽头之后是否藏着终极真相，留待第五篇揭晓。',
    rewards: {
      cultivationXp: 3.8e15,
      plotFlags: ['flag_m16_direction_calibrated'],
      clueIds: ['clue_xi_m15_m16_direction_confirmed'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_scar_cult_ambush_cache',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 蚀痕会截留信匣点（可选冲突）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch4_03_done'],
    summary: '【可选冲突点·非主线必需】夺回被蚀痕会截留的常规封存晶簇（战败或跳过绝不影响主线与历史线索）。',
    narrative: '截留点内只有蚀痕会拼凑失真的零碎笔记，并不掌握古渡真正的跨纪元原始档。',
    rewards: {
      cultivationXp: 2.8e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      plotFlags: ['flag_m15_scar_cache_checked'],
    },
    modId: MOD_ID,
  },
  // === 第四篇 3 处可选器物确定性入口（绝不阻塞主线、严格去重；XI-DV33 严禁入库触发） ===
  {
    id: 'node_xi_m14_ac06_obs_mirror',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 三重观测台古镜暗座（XI-AC06）',
    category: 'hidden',
    actionType: 'combat_clear',
    requireMapABComplete: false,
    minRealmIndex: 27,
    requiredFlags: ['flag_fac_m14_obs_restored'],
    summary: '【可选收藏·非主线必需】有限恢复三重外围观测台后，于暗座确定性获取【XI-AC06 · 彼岸观测古镜】。',
    narrative: '古镜映照出外围波形校准比例而无任何坐标定位阵纹，静静收入 Mod 独立典藏。',
    rewards: {
      cultivationXp: 2.6e15,
      items: [{ itemId: 'relic_xi_ac06_beyond_obs_mirror', count: 1 }],
      plotFlags: ['flag_xi_relic_ac06_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m14_tr10_obs_wheel',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 彼岸观测刻轮石槽（XI-TR10）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e10_beyond_observation_relics'],
    summary: '【可选收藏·非主线必需】于三重遗址外廊石槽确定性收取【XI-TR10 · 彼岸观测轮】。',
    narrative: '古轮刻度与三帝观测残页严丝合缝，却同样在最关键的源头栏保持沉默。',
    rewards: {
      cultivationXp: 2.6e15,
      items: [{ itemId: 'relic_xi_tr10_beyond_obs_wheel', count: 1 }],
      plotFlags: ['flag_xi_relic_tr10_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_tr11_ferry_talisman',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 古渡转运封存符印龛（XI-TR11）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch4_03_done'],
    summary: '【可选收藏·非主线必需】开启无尽古渡渡口符印暗龛，确定性收取【XI-TR11 · 无尽渡界符】。',
    narrative: '这枚古符专司检验封存信匣真伪，见证了无数载跨区档案的平静往来。',
    rewards: {
      cultivationXp: 2.7e15,
      items: [{ itemId: 'relic_xi_tr11_endless_ferry_talisman', count: 1 }],
      plotFlags: ['flag_xi_relic_tr11_acquired'],
    },
    modId: MOD_ID,
  },
  // === 第五篇《源头的回响》M16 13 处主线与设施恢复探索节点 (Stage XI-17-P2-E) ===
  {
    id: 'node_xi_m16_outer_arrival_camp',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 源头回响外围联合营地',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch4_complete'],
    summary: '在源头回响之地外围建立联合调查防线与安全勘察营地（中断或撤退不丢失进度）。',
    narrative: '环形古台的断柱在苍灰雾霭中静立，拾烬盟于安全界桩内立起青灯营帐，准备汇总前四篇全部线索。',
    rewards: {
      cultivationXp: 4.0e15,
      plotFlags: ['flag_m16_camp_established'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_outer_obs_ruins',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 外围古代观测遗迹初勘',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_m16_camp_established'],
    summary: '勘察 M16 环形古台外围古代观测基座与未归类石匣，提取首批源头回响记录。',
    narrative: '石匣刻痕中保留着能与 M14、M15 档案直接对位的编号，证明此处确系跨纪元外围汇流站。',
    rewards: {
      cultivationXp: 4.2e15,
      clueIds: ['clue_xi_m16_echo_land_initial'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_history_convergence_desk',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 上苍外围历史总考汇档台',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch5_01_done'],
    summary: '汇集五文明、黑暗战争、三帝与花粉帝遗留、跨区异常与 M16 五类核心证据（不要求 54 件器物或全部支线）。',
    narrative: '五卷档案依次并列于汇档台上：凡有实证者皆录，凡无定论之空白与未知皆原样留白。',
    rewards: {
      cultivationXp: 4.4e15,
      plotFlags: ['flag_m16_five_categories_gathered'],
      clueIds: ['clue_xi_m16_grand_history_audit'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_five_band_anomaly_matrix',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 五大区段跨区域异常对照矩阵',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_prep_history_audit'],
    summary: '将 M01–M04、M05–M09、M10–M13、M14–M15 与 M16 五大区段异常频谱纳入统一对照矩阵（无需净化全图异常）。',
    narrative: '五段波形在同一校准盘上重叠出一抹微弱共鸣，却也清楚标明了『相似不等于同源』的分界刻度。',
    rewards: {
      cultivationXp: 4.5e15,
      plotFlags: ['flag_m16_five_band_matrix_built'],
      clueIds: ['clue_xi_m16_five_band_anomalies'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_restore_main_array',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 观测主阵有限修复（Ch5-04）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_prep_anomaly_matrix'],
    requiredItems: [
      { itemId: 'mat_v11_origin_rune_plate', count: 4, consume: true },
      { itemId: 'mat_v11_seal_core_shard', count: 2, consume: true },
    ],
    summary: '使用既有源纹阵盘与封源晶核碎片修复 M16 观测主阵，重连外围长基线观测。',
    narrative: '观测主阵缓缓复苏，远距深域封锁接口仍保持严密锁死，只对外围回响开放读数。',
    rewards: {
      cultivationXp: 4.6e15,
      plotFlags: ['flag_fac_m16_main_array_restored'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_restore_history_core',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 历史记录核心修复（Ch5-04）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_prep_anomaly_matrix'],
    requiredItems: [
      { itemId: 'mat_v11_pure_jade_ash', count: 6, consume: true },
      { itemId: 'mat_v11_sky_gold_grain', count: 4, consume: true },
    ],
    summary: '清理沉积晶灰并重铸金纹总线，恢复 M16 历史记录核心跨纪元档案读取能力。',
    narrative: '记录核心点亮青白光幕，既可核对五篇全部存档，亦严格保留原始证词不被改写。',
    rewards: {
      cultivationXp: 4.6e15,
      plotFlags: ['flag_fac_m16_history_core_restored'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_restore_echo_calibrator',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 回响校准设施修复（Ch5-04）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_prep_anomaly_matrix'],
    requiredItems: [
      { itemId: 'mat_v11_weird_mist_crystal', count: 4, consume: true },
      { itemId: 'mat_v11_origin_rune_plate', count: 2, consume: true },
    ],
    summary: '利用雾源结晶与源纹阵盘校正 M16 回响校准设施，统一五大区段异常频谱。',
    narrative: '校准摆针趋于稳定，可对跨区回响与后续投影残余波动进行精密锁定。',
    rewards: {
      cultivationXp: 4.6e15,
      plotFlags: ['flag_fac_m16_echo_calibrator_restored'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_restore_archive_aggregator',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 资料汇集设施修复（Ch5-04）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_prep_anomaly_matrix'],
    requiredItems: [
      { itemId: 'mat_v11_sky_gold_grain', count: 4, consume: true },
      { itemId: 'mat_v11_pure_jade_ash', count: 4, consume: true },
    ],
    summary: '完成 M16 资料汇集设施连接，整合 M13–M16 观测档案并输出观测体系恢复报告（XI-E14）。',
    narrative: '四座外围设施正式合流读档，首批溢出的却是一叠停运年代互相错位的残缺停机日志。',
    rewards: {
      cultivationXp: 4.8e15,
      plotFlags: ['flag_fac_m16_archive_aggregator_restored'],
      clueIds: ['clue_xi_m16_obs_system_restored'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_interrupted_logs',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 古代观测中断日志石匣（Ch5-05）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_prep_facility_restored'],
    summary: '核查 M16 停运日志石匣，记录不同设施的停摆年代差、主动封存与不可复现空白。',
    narrative: '日志证明古代调查的中断跨度长达数个纪元，历史空白本身就是最客观的证据。',
    rewards: {
      cultivationXp: 5.0e15,
      plotFlags: ['flag_m16_interrupted_logs_read'],
      clueIds: ['clue_xi_m16_interrupted_investigation'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_scar_cult_remnant_clash',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 蚀痕会残余破坏拦截点（Ch5-05）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_m16_interrupted_logs_read'],
    summary: '拦截趁虚而入的蚀痕会残余成员，彻底瓦解该原创外围势力的本卷残局（不改写为高原附属组织）。',
    narrative: '几名盗掘残党连铭文都辨认不清便已溃逃散尽，蚀痕会自此在本卷彻底退场。',
    rewards: {
      cultivationXp: 5.0e15,
      plotFlags: ['flag_xi_scar_cult_concluded'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_boundary_audit_pillar',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 不可越过之封印边界校验碑（Ch5-06）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch5_interrupted_investigation'],
    summary: '实测已恢复观测体系在深层界限前的强干扰止步反应，确定 M17 仅作只读外围参照（绝不触碰封印核心）。',
    narrative: '界碑微光亮起，沈砚与众人并肩止步于界线之内，正式确立源头外围调查结论与不越界誓约。',
    rewards: {
      cultivationXp: 5.2e15,
      plotFlags: ['flag_m16_boundary_audited'],
      clueIds: ['clue_xi_m16_unpassable_boundary'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_activate_obs_system',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 古代外围观测体系启动台（Ch5-07 · 仅限在线手动）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: [
      'flag_xi_prep_history_audit',
      'flag_xi_prep_anomaly_matrix',
      'flag_xi_prep_facility_restored',
      'flag_xi_prep_source_conclusion',
    ],
    summary: '四项终局前置齐全后，在线手动启动 M16 外围观测体系并记录【高原始祖·无名投影】降临事件（XI-E15）。',
    narrative: '四座设施轰然共鸣，苍灰天穹之外投落一道面容不可辨识的远距离无名投影——切记它绝非始祖本体。',
    rewards: {
      cultivationXp: 5.5e15,
      plotFlags: ['flag_m16_obs_system_activated'],
      clueIds: ['clue_xi_m16_nameless_projection_event'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_manifest_plateau_coords',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 诡异高原坐标拓印与封存台（Ch5-08 · 单次幂等）',
    category: 'main',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e15_projection_descended'],
    requiredDefeatedBossId: XI_PROJECTION_BOSS_ID,
    summary: '仅在击退【高原始祖·无名投影】后解锁：借投影消散余波一次性拓印并封存『诡异高原坐标』（不解锁高原地图）。',
    narrative: '四座古观测台于震颤极限吐出最后一道冷峻坐标铭文后归于低功耗守望——外围探索已臻圆满，禁区封印完好无扰。',
    rewards: {
      cultivationXp: 6.0e15,
      plotFlags: ['flag_m16_coords_captured'],
      clueIds: ['clue_xi_m16_plateau_coordinates_record'],
    },
    modId: MOD_ID,
  },
  // === Stage XI-17-P2-F1: 16 组地图特殊探索缺口补齐 + 8 条跨图链站点 + 16 图可重复长期探索节点 ===
  {
    id: 'node_xi_m01_ac01_boundary_stele',
    mapId: 'xi_m01_ember_wasteland',
    title: 'XI-M01 · 灰烬下的第二层遗迹（XI-AC01 · XI-X01 起点）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_v11_entered_above_heavens'],
    summary: '【特殊探索·非主线必需】拨开焦土表层深入下层建筑基座，确定性发掘纪元古器【XI-AC01 · 余烬镇界碑】并开启跨图链 XI-X01。',
    narrative: '第二层基座完好保留着早于近代大战的界碑刻度——灾变之前的天域境界尚有明晰轮廓可寻。',
    rewards: {
      cultivationXp: 6.0e14,
      items: [{ itemId: 'relic_xi_ac01_ember_boundary_stele', count: 1 }],
      plotFlags: ['flag_xi_relic_ac01_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m02_reverse_tide_structure',
    mapId: 'xi_m02_crimson_coast',
    title: 'XI-M02 · 海岸逆向潮汐海底构架（逆向潮汐）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m02_env_echo'],
    summary: '【特殊探索·非主线必需】退潮之际勘测海底沉没百工构架，实证潮汐异常确属古代环境机关扰动而非海兽巡游。',
    narrative: '青铜导流柱虽半数断裂，仍按古老节律吸引赤潮周期倒卷，与岸边百工沉船残片同源可考。',
    rewards: {
      cultivationXp: 7.0e14,
      items: [{ itemId: 'herb_v11_clear_dew_leaf', count: 3 }],
      plotFlags: ['flag_xi_m02_reverse_tide_verified'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m04_rift_anchor_nodes',
    mapId: 'xi_m04_fractured_stone_plain',
    title: 'XI-M04 · 断界浮石空间锚点校验（裂隙的另一端）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_e01_ash_alliance'],
    summary: '【特殊探索·可选分支】校准断界石原浮空石台周围的三枚空间定位锚点，测定界壁撕裂振幅。',
    narrative: '锚点刻尺在虚空中发出低沉嗡鸣，印证此处裂隙确为远古空间异常外泄所致。',
    rewards: {
      cultivationXp: 9.0e14,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      plotFlags: ['flag_xi_m04_anchors_checked'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m04_rift_other_side_echo',
    mapId: 'xi_m04_fractured_stone_plain',
    title: 'XI-M04 · 裂隙外沿坐标残片对照（非高原通路）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredNodes: ['node_xi_m04_spatial_rift', 'node_xi_m04_rift_anchor_nodes'],
    summary: '【特殊探索·可选分支】收取裂隙边缘震落的坐标残片并比对环境安全线（绝不构成越界空间门）。',
    narrative: '残片仅映射出外围荒原的扭曲方位偏移，对终极禁区外围与高原方向保持沉默。',
    rewards: {
      cultivationXp: 1.0e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      plotFlags: ['flag_xi_m04_other_side_logged'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m06_x01_precataclysm_stele',
    mapId: 'xi_m06_wordless_stele_forest',
    title: 'XI-M06 · 前灾变遗存碑铭（XI-X01 终点）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_02_done'],
    summary: '【跨图探索链 XI-X01（M01→M03→M06）第三站】核对早于近代大战的前灾变无字碑拓，三站齐备授予【XI-DV17 · 余烬遗迹测绘卷】。',
    narrative: '碑影拓印出的古域疆线竟与余烬荒原界碑、古殿无名观测室三点呼应，补全灾变之前的最初拼图。',
    rewards: {
      cultivationXp: 1.3e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      plotFlags: ['flag_xi_m06_x01_stele_verified'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m07_cross_era_obs_fragments',
    mapId: 'xi_m07_myriad_laws_ruins',
    title: 'XI-M07 · 无传人演武台与跨纪元观测残录（没有传人的演武场 · XI-X06 起点）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_02_done'],
    summary: '【特殊探索 / 跨图链 XI-X06（M07→M14→M15）第一站】校准尘封演武台机关石枢，并自夹层取出早期观测文明留下的交叉记录残片。',
    narrative: '古台青石纹路短暂重明，夹层中封存的观测频率竟与彼岸荒域观测台同出一套度量尺。',
    rewards: {
      cultivationXp: 1.5e15,
      items: [
        { itemId: 'mat_v11_sky_gold_grain', count: 3 },
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
      ],
      plotFlags: ['flag_xi_m07_mechanism_repaired', 'flag_xi_m07_x06_obs_found'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m08_decay_differentiation',
    mapId: 'xi_m08_silent_destruction_mts',
    title: 'XI-M08 · 生命衰竭与异常凋零辨析台（生命停止之后）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch2_03_done'],
    summary: '【特殊探索·可选分支】对照古木枯脉，区分寿元自然衰竭与深层异变强制凋零两种截然不同的消亡规律。',
    narrative: '一份审慎的对照图谱留存于史录之中：自然衰朽有序，异常凋零则呈瞬间真空断流。',
    rewards: {
      cultivationXp: 1.4e15,
      items: [{ itemId: 'herb_v11_clear_dew_leaf', count: 4 }],
      plotFlags: ['flag_xi_m08_decay_sorted'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m11_erosion_boundary_markers',
    mapId: 'xi_m11_black_mist_border',
    title: 'XI-M11 · 黑暗侵蚀与非黑暗折光界桩核验（侵蚀的范围）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '【特殊探索·可选分支】逐一核查黑雾边境三处止步石桩，测绘传统黑暗力量的实际作用范围上限。',
    narrative: '边界石桩外的虚空并未浸染黑血，却依然透出更深一层异常扭曲——可见侵蚀确有边界。',
    rewards: {
      cultivationXp: 2.2e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
      plotFlags: ['flag_xi_m11_boundary_verified'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m12_remains_chronology_sort',
    mapId: 'xi_m12_myriad_bones_plain',
    title: 'XI-M12 · 多纪元战原遗骸年代分检台（谁的遗骸）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_02_done'],
    summary: '【特殊探索·可选分支】对万骨战原三层不同酸化年代的残甲遗骸进行年代归类复核，杜绝混记成单一战史。',
    narrative: '最古老的骨片早在界海大乱数万年之前便已沉眠风沙之中。',
    rewards: {
      cultivationXp: 2.3e15,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 3 }],
      plotFlags: ['flag_xi_m12_chronology_sorted'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m13_x08_source_bearing',
    mapId: 'xi_m13_eternal_silence_valley',
    title: 'XI-M13 · 深谷源头外围方向证据汇总台（XI-X08 起点）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_xi_ch3_05_done'],
    summary: '【跨图探索链 XI-X08（M13→M14→M15→M16）第一站】整理永寂深谷指向更深外围的初始非黑暗异变证据（绝不泄露高原坐标）。',
    narrative: '第一段外围方向矢量清晰归档，静待后续与 M14、M15、M16 三域证据贯通连线。',
    rewards: {
      cultivationXp: 2.6e15,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 2 }],
      plotFlags: ['flag_xi_m13_x08_started'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_tr12_calibrator_disk',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 观测中枢校准盘暗匣（XI-TR12）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_fac_m16_echo_calibrator_restored'],
    summary: '【可选收藏·非主线必需】恢复 M16 回响校准设施后开启暗匣，确定性收取纪元宝器【XI-TR12 · 源头校准盘】。',
    narrative: '精密校准盘铭刻着五域外围共鸣基准刻度，正式补齐十二件纪元宝器藏品图谱。',
    rewards: {
      cultivationXp: 4.5e15,
      items: [{ itemId: 'relic_xi_tr12_source_calibrator_disk', count: 1 }],
      plotFlags: ['flag_xi_relic_tr12_acquired'],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_x08_periphery_convergence',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 源头外围调查综合台（XI-X08 终点）',
    category: 'side',
    actionType: 'combat_clear',
    minRealmIndex: 27,
    requiredFlags: ['flag_m16_camp_established'],
    summary: '【跨图探索链 XI-X08（M13→M14→M15→M16）第四站】汇总全段外围调查实证（不提前开启终局投影）；四站全齐授予【XI-DV24 · 源头外围勘测仪】。',
    narrative: '全段外围观测证据在 M16 综合台严谨对位，至于深处禁界之后的一切，留待主线四前置齐备后再行实证。',
    rewards: {
      cultivationXp: 4.8e15,
      items: [{ itemId: 'mat_v11_seal_core_shard', count: 1 }],
      plotFlags: ['flag_xi_m16_x08_converged'],
    },
    modId: MOD_ID,
  },
  // --- 16 张正式地图可重复长期探索巡查点 (M01..M16, 仅产出可重复常规材料，绝不重发器物/永久档案) ---
  {
    id: 'node_xi_m01_repeat_ash_patrol',
    mapId: 'xi_m01_ember_wasteland',
    title: 'XI-M01 · 余烬外围长期勘察（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_mist_puppet', count: 3 },
    summary: '【可重复长期探索】清剿 3 只外沿灰雾残傀并复勘余烬下层灰层，稳定获取白玉净灰。',
    narrative: '巡勘完毕，带回一批可用于净坛与炼器的白玉净灰。',
    rewards: { cultivationXp: 3.0e14, items: [{ itemId: 'mat_v11_pure_jade_ash', count: 2 }] },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m02_repeat_tide_patrol',
    mapId: 'xi_m02_crimson_coast',
    title: 'XI-M02 · 赤潮沿岸长期巡勘（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_steppe_remnant', count: 3 },
    summary: '【可重复长期探索】巡视血色海岸潮汐退落区（3 只碎穹断刃残兵），收集上苍天金砂与清源露草。',
    narrative: '海岸潮落露出浅滩金砂，为长期筹备提供了稳定补给。',
    rewards: {
      cultivationXp: 4.0e14,
      items: [
        { itemId: 'mat_v11_sky_gold_grain', count: 2 },
        { itemId: 'herb_v11_clear_dew_leaf', count: 1 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m03_repeat_palace_patrol',
    mapId: 'xi_m03_ancient_palace_ruins',
    title: 'XI-M03 · 古殿外廊长期守望（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_mist_puppet', count: 4 },
    summary: '【可重复长期探索】维护古殿外围隔绝禁制并驱散游荡残傀（4 只），回收源纹护道阵盘与天金砂。',
    narrative: '外廊铜仪运转如常，周边游散灰雾再次被稳稳隔绝。',
    rewards: {
      cultivationXp: 5.5e14,
      items: [
        { itemId: 'mat_v11_origin_rune_plate', count: 1 },
        { itemId: 'mat_v11_sky_gold_grain', count: 2 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m04_repeat_rift_patrol',
    mapId: 'xi_m04_fractured_stone_plain',
    title: 'XI-M04 · 断界浮石锚点巡查（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_river_wraith', count: 3 },
    summary: '【可重复长期探索】清理裂隙附近水行诡灵（3 只）并记录空间振幅，稳定获取源纹阵盘与露草。',
    narrative: '浮石裂隙振幅暂趋平稳，收集了若干可用空间稳固阵材。',
    rewards: {
      cultivationXp: 7.0e14,
      items: [
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
        { itemId: 'herb_v11_clear_dew_leaf', count: 2 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m05_repeat_artisan_patrol',
    mapId: 'xi_m05_lost_sky_city',
    title: 'XI-M05 · 百工外环常规巡检（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_banner_sentinel', count: 3 },
    summary: '【可重复长期探索】压制折旗诡雾战傀（3 只）并清理百工旧坊废料，稳定产出天金砂与源雾结晶。',
    narrative: '旧坊外环再次清理通畅，带回成色极佳的上苍天金砂。',
    rewards: {
      cultivationXp: 9.0e14,
      items: [
        { itemId: 'mat_v11_sky_gold_grain', count: 2 },
        { itemId: 'mat_v11_weird_mist_crystal', count: 1 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m06_repeat_stele_patrol',
    mapId: 'xi_m06_wordless_stele_forest',
    title: 'XI-M06 · 无字碑林常规拓采（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_banner_sentinel', count: 3 },
    summary: '【可重复长期探索】扫清碑林游荡战傀（3 只）并收集结晶沉积，用于长期研究与设施维护。',
    narrative: '石碑清静如昔，沿途采得数枚高纯度诡异源雾结晶。',
    rewards: {
      cultivationXp: 1.0e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 2 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m07_repeat_martial_patrol',
    mapId: 'xi_m07_myriad_laws_ruins',
    title: 'XI-M07 · 万法演武外场试炼（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_mirror_phantom', count: 3 },
    summary: '【可重复长期探索】击退镜影幻灵（3 只）并整理演武残石，获取源雾结晶与护道阵盘。',
    narrative: '演武场风声渐歇，石台边遗留阵材尽数收入囊中。',
    rewards: {
      cultivationXp: 1.2e15,
      items: [
        { itemId: 'mat_v11_weird_mist_crystal', count: 2 },
        { itemId: 'mat_v11_origin_rune_plate', count: 1 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m08_repeat_life_patrol',
    mapId: 'xi_m08_silent_destruction_mts',
    title: 'XI-M08 · 寂灭山脉生态采护（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_mirror_phantom', count: 3 },
    summary: '【可重复长期探索】清扫扰动古林的镜影妖灵（3 只）并采撷新萌清源露草。',
    narrative: '枯林深处再度凝出新鲜露草，可用于炼制清源净心露。',
    rewards: {
      cultivationXp: 1.2e15,
      items: [{ itemId: 'herb_v11_clear_dew_leaf', count: 4 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m09_repeat_altar_patrol',
    mapId: 'xi_m09_ancient_altar',
    title: 'XI-M09 · 古老祭坛阵基维护（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_mirror_phantom', count: 4 },
    summary: '【可重复长期探索】清理映渊镜影妖灵（4 只）并稳固五方坛基，回收护道阵盘与异常晶核。',
    narrative: '五方祭坛基准维持稳定，常规补给顺畅回收。',
    rewards: {
      cultivationXp: 1.4e15,
      items: [
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
        { itemId: 'mat_v11_weird_mist_crystal', count: 1 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m10_repeat_war_patrol',
    mapId: 'xi_m10_broken_heaven_battlefield',
    title: 'XI-M10 · 断天古战场断代清障（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_stele_keeper', count: 3 },
    summary: '【可重复长期探索】清扫厄碑蚀铭古傀（3 只），回收古战场散落的阵纹与天金砂。',
    narrative: '战场前线隐患暂清，拓回完整源纹护道阵盘与金砂。',
    rewards: {
      cultivationXp: 1.6e15,
      items: [
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
        { itemId: 'mat_v11_sky_gold_grain', count: 2 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m11_repeat_mist_patrol',
    mapId: 'xi_m11_black_mist_border',
    title: 'XI-M11 · 黑雾边境哨线巡防（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_stele_keeper', count: 3 },
    summary: '【可重复长期探索】压制哨线游荡古傀（3 只）并采剥游离源雾结晶（绝无离线污染）。',
    narrative: '黑雾边境警戒无虞，带回稳定的异常结晶补给。',
    rewards: {
      cultivationXp: 1.8e15,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 3 }],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m12_repeat_bones_patrol',
    mapId: 'xi_m12_myriad_bones_plain',
    title: 'XI-M12 · 万骨战原残兵归档巡查（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_pale_flame_fiend', count: 3 },
    summary: '【可重复长期探索】驱散战原苍炎魔将（3 只）并搜集残破古代金属与晶灰。',
    narrative: '战原风沙微止，收拢一批可再熔炼的上苍天金砂。',
    rewards: {
      cultivationXp: 1.9e15,
      items: [
        { itemId: 'mat_v11_sky_gold_grain', count: 3 },
        { itemId: 'mat_v11_pure_jade_ash', count: 2 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m13_repeat_silence_patrol',
    mapId: 'xi_m13_eternal_silence_valley',
    title: 'XI-M13 · 永寂深谷静默石座监看（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_pale_flame_fiend', count: 3 },
    summary: '【可重复长期探索】清理深谷外沿苍炎魔将（3 只）并回收阵纹与封源核心碎屑。',
    narrative: '深谷重归静默，护道阵盘与稀缺核心碎片稳步积累。',
    rewards: {
      cultivationXp: 2.2e15,
      items: [
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
        { itemId: 'mat_v11_seal_core_shard', count: 1 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m14_repeat_beyond_patrol',
    mapId: 'xi_m14_beyond_shore_wilds',
    title: 'XI-M14 · 彼岸观测台常规巡护（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_corridor_stalker', count: 3 },
    summary: '【可重复长期探索】驱离猎魂者（3 只）并校验三重外围观测台护阵，回收封源帝纹核心片。',
    narrative: '彼岸荒域外围观测基台安稳如常，带回稀缺封源材料。',
    rewards: {
      cultivationXp: 2.6e15,
      items: [
        { itemId: 'mat_v11_seal_core_shard', count: 1 },
        { itemId: 'mat_v11_pure_jade_ash', count: 3 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m15_repeat_ferry_patrol',
    mapId: 'xi_m15_endless_ferry',
    title: 'XI-M15 · 无尽古渡常规航道清扫（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_corridor_stalker', count: 3 },
    summary: '【可重复长期探索】清扫古渡周围猎魂者（3 只）并维护资料封存坞，稳定获得封源帝纹核心片。',
    narrative: '雾海渡口重归宁静，封源核心碎屑与阵材按例收储。',
    rewards: {
      cultivationXp: 3.0e15,
      items: [
        { itemId: 'mat_v11_seal_core_shard', count: 2 },
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
      ],
    },
    modId: MOD_ID,
  },
  {
    id: 'node_xi_m16_repeat_echo_patrol',
    mapId: 'xi_m16_source_echo_land',
    title: 'XI-M16 · 源头回响外围长期守望（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    repeatable: true,
    cooldownSec: 120,
    minRealmIndex: 27,
    requiredKills: { monsterId: 'v11_mob_reflection_echo', count: 3 },
    summary: '【可重复长期探索】清理环形古台外沿映照畸灵（3 只），长期积累封源帝纹核心片与清源净心露。',
    narrative: '外围环形观测阵列守望如初，圆满完成本轮边界巡查。',
    rewards: {
      cultivationXp: 3.5e15,
      items: [
        { itemId: 'mat_v11_seal_core_shard', count: 2 },
        { itemId: 'pill_v11_clear_source_dew', count: 1 },
      ],
    },
    modId: MOD_ID,
  },
  // =========================================================================
  // Stage XI-17-P2-F2: Ch3 & Ch4 13 Side Quests (26) + 31 Hidden Events (31) = 57 Nodes
  // =========================================================================
  {
    "id": "node_xi_s14_frontline_stone_a",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-S14 · 断天外壕早纪阵基",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_02_war_records"
    ],
    "summary": "【XI-S14 支线勘测】断天古战场外壕存在多层修筑痕迹，宁微与公输朔怀疑其底层防线早于已知黑暗战争时期。（目标：通过对两处残阵基座进行材质与铭文断代，确立『部分战场遗迹早于战争』的补充实证。）",
    "narrative": "完成「断天外壕早纪阵基」实地勘察：勘察断天外壕早纪阵基 → 比对中段战时补筑碑并提取《断天残阵双层筑年考》 → 与宁微完成显式校年对话并领取奖励。",
    "rewards": {
      "cultivationXp": 2200000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s14_frontline_stone_b",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-S14 · 断天中段战时补筑碑",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_02_war_records"
    ],
    "summary": "【XI-S14 支线勘测】断天古战场外壕存在多层修筑痕迹，宁微与公输朔怀疑其底层防线早于已知黑暗战争时期。（目标：通过对两处残阵基座进行材质与铭文断代，确立『部分战场遗迹早于战争』的补充实证。）",
    "narrative": "完成「断天中段战时补筑碑」实地勘察：勘察断天外壕早纪阵基 → 比对中段战时补筑碑并提取《断天残阵双层筑年考》 → 与宁微完成显式校年对话并领取奖励。",
    "rewards": {
      "cultivationXp": 2200000000000000,
      "clueIds": [
        "clue_xi_s14_prewar_frontline"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s15_mist_post_north",
    "mapId": "xi_m11_black_mist_border",
    "title": "XI-S15 · 黑雾北哨监测桩",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_03_dark_erosion"
    ],
    "summary": "【XI-S15 支线勘测】黑雾边境的旧哨监测桩频频报出不同频率的残雾波动，沈砚委托玩家核查其是否为同一类黑暗侵蚀。（目标：实地巡测南北两处旧哨，区分活性黑暗侵蚀与普通战后残雾。）",
    "narrative": "完成「黑雾北哨监测桩」实地勘察：勘察黑雾北哨监测桩 → 勘察黑雾南哨静默桩并取得《黑雾边境双态残雾分辨录》 → 向沈砚显式汇报巡测结果。",
    "rewards": {
      "cultivationXp": 2200000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s15_mist_post_south",
    "mapId": "xi_m11_black_mist_border",
    "title": "XI-S15 · 黑雾南哨静默桩",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_03_dark_erosion"
    ],
    "summary": "【XI-S15 支线勘测】黑雾边境的旧哨监测桩频频报出不同频率的残雾波动，沈砚委托玩家核查其是否为同一类黑暗侵蚀。（目标：实地巡测南北两处旧哨，区分活性黑暗侵蚀与普通战后残雾。）",
    "narrative": "完成「黑雾南哨静默桩」实地勘察：勘察黑雾北哨监测桩 → 勘察黑雾南哨静默桩并取得《黑雾边境双态残雾分辨录》 → 向沈砚显式汇报巡测结果。",
    "rewards": {
      "cultivationXp": 2200000000000000,
      "clueIds": [
        "clue_xi_s15_mist_separation"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s16_bone_weapon_pit",
    "mapId": "xi_m12_myriad_bones_plain",
    "title": "XI-S16 · 万骨战原断兵坑",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_04_war_remains"
    ],
    "summary": "【XI-S16 支线勘测】万骨战原散落着大量破碎战兵与来历不明的青灰构件，公输朔需要一份严格的材质断代清册。（目标：清点断兵坑与非战时构件堆，把战争产物与未知年代古器严格分栏归档。）",
    "narrative": "完成「万骨战原断兵坑」实地勘察：检查万骨战原断兵坑 → 采样非战时合金构件堆并生成《万骨遗器材质断代清册》 → 交由公输朔显式归档。",
    "rewards": {
      "cultivationXp": 2200000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s16_nonwar_alloy_cache",
    "mapId": "xi_m12_myriad_bones_plain",
    "title": "XI-S16 · 非战时合金构件堆",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_04_war_remains"
    ],
    "summary": "【XI-S16 支线勘测】万骨战原散落着大量破碎战兵与来历不明的青灰构件，公输朔需要一份严格的材质断代清册。（目标：清点断兵坑与非战时构件堆，把战争产物与未知年代古器严格分栏归档。）",
    "narrative": "完成「非战时合金构件堆」实地勘察：检查万骨战原断兵坑 → 采样非战时合金构件堆并生成《万骨遗器材质断代清册》 → 交由公输朔显式归档。",
    "rewards": {
      "cultivationXp": 2200000000000000,
      "clueIds": [
        "clue_xi_s16_alloy_chronology"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s17_triad_note_tablet",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-S17 · 界海旧客外围旁证抄碑",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "requiredFlags": [
      "flag_xi_e07_sea_triad_witness"
    ],
    "summary": "【XI-S17 支线勘测】界海三巨头在断天古战场外围留下了互不隶属的零星见证，宁微希望将三份旁证抄件分栏整理。（目标：抄录三处外围旁证并为 XI-H11/H12/H13 三条独立人物事件建立史料索引。）",
    "narrative": "完成「界海旧客外围旁证抄碑」实地勘察：拓印界海旧客外围旁证抄碑 → 与宁微显式核对三份独立旁证并确认不合并人物事件。",
    "rewards": {
      "cultivationXp": 2200000000000000,
      "clueIds": [
        "clue_xi_s17_triad_collateral"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s18_misfiled_ledger_1",
    "mapId": "xi_m12_myriad_bones_plain",
    "title": "XI-S18 · 误归黑暗残档匣·甲",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-S18 支线勘测】宁微在核对万骨战原旧档时发现，数份缺乏黑暗特征的异常记录被后世笼统打上了『黑暗动乱』标签。（目标：复核两处误归残档匣，恢复原始『成因未明』标签，防止后世结论覆盖原始证据。）",
    "narrative": "完成「误归黑暗残档匣·甲」实地勘察：核验误归黑暗残档匣·甲 → 核验误归黑暗残档匣·乙并生成《错归黑暗旧档勘误表》 → 与宁微显式完成史录勘误。",
    "rewards": {
      "cultivationXp": 2200000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s18_misfiled_ledger_2",
    "mapId": "xi_m12_myriad_bones_plain",
    "title": "XI-S18 · 误归黑暗残档匣·乙",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-S18 支线勘测】宁微在核对万骨战原旧档时发现，数份缺乏黑暗特征的异常记录被后世笼统打上了『黑暗动乱』标签。（目标：复核两处误归残档匣，恢复原始『成因未明』标签，防止后世结论覆盖原始证据。）",
    "narrative": "完成「误归黑暗残档匣·乙」实地勘察：核验误归黑暗残档匣·甲 → 核验误归黑暗残档匣·乙并生成《错归黑暗旧档勘误表》 → 与宁微显式完成史录勘误。",
    "rewards": {
      "cultivationXp": 2200000000000000,
      "clueIds": [
        "clue_xi_s18_misattribution_audit"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s19_silence_probe_west",
    "mapId": "xi_m13_eternal_silence_valley",
    "title": "XI-S19 · 永寂深谷西壁测频桩",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_06_eternal_silence"
    ],
    "summary": "【XI-S19 支线勘测】永寂深谷中存在无法归类为黑暗侵蚀的静默脉动，公输朔计划在东西两壁布设测频桩获取长基线读数。（目标：完成东西两壁静默测频，为跨图异常比对积累客观频谱数据。）",
    "narrative": "完成「永寂深谷西壁测频桩」实地勘察：于永寂深谷西壁校准测频桩 → 于东壁采集静默脉动并产出《永寂深谷静默测频报告》 → 向公输朔显式提交测频数据。",
    "rewards": {
      "cultivationXp": 2200000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s19_silence_probe_east",
    "mapId": "xi_m13_eternal_silence_valley",
    "title": "XI-S19 · 永寂深谷东壁静默桩",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_06_eternal_silence"
    ],
    "summary": "【XI-S19 支线勘测】永寂深谷中存在无法归类为黑暗侵蚀的静默脉动，公输朔计划在东西两壁布设测频桩获取长基线读数。（目标：完成东西两壁静默测频，为跨图异常比对积累客观频谱数据。）",
    "narrative": "完成「永寂深谷东壁静默桩」实地勘察：于永寂深谷西壁校准测频桩 → 于东壁采集静默脉动并产出《永寂深谷静默测频报告》 → 向公输朔显式提交测频数据。",
    "rewards": {
      "cultivationXp": 2200000000000000,
      "clueIds": [
        "clue_xi_s19_silence_frequency"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s20_scar_loot_camp",
    "mapId": "xi_m13_eternal_silence_valley",
    "title": "XI-S20 · 蚀痕会深谷盗掘营地",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_06_eternal_silence"
    ],
    "summary": "【XI-S20 支线勘测】蚀痕会残部潜入永寂深谷外围盗掘战争遗骸并试图篡改封存碑刻，沈砚请求玩家协助截断其补给线。（目标：击退外围盗掘成员、追回封存碑刻匣，并确认蚀痕会仅为外围原创对立势力。）",
    "narrative": "完成「蚀痕会深谷盗掘营地」实地勘察：清理蚀痕会深谷盗掘营地 → 追回封存碑刻匣并核验《蚀痕会战原盗掘清册》 → 向沈砚显式交付清剿报告。",
    "rewards": {
      "cultivationXp": 2200000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s20_recovered_stele_box",
    "mapId": "xi_m13_eternal_silence_valley",
    "title": "XI-S20 · 追回的封存碑刻匣",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_06_eternal_silence"
    ],
    "summary": "【XI-S20 支线勘测】蚀痕会残部潜入永寂深谷外围盗掘战争遗骸并试图篡改封存碑刻，沈砚请求玩家协助截断其补给线。（目标：击退外围盗掘成员、追回封存碑刻匣，并确认蚀痕会仅为外围原创对立势力。）",
    "narrative": "完成「追回的封存碑刻匣」实地勘察：清理蚀痕会深谷盗掘营地 → 追回封存碑刻匣并核验《蚀痕会战原盗掘清册》 → 向沈砚显式交付清剿报告。",
    "rewards": {
      "cultivationXp": 2200000000000000,
      "clueIds": [
        "clue_xi_s20_scar_loot_ledger"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s21_obs_base_1",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-S21 · 彼岸残破观测基座·甲",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_02_beyond_relics"
    ],
    "requiredFlags": [
      "flag_xi_e10_beyond_observation_relics"
    ],
    "summary": "【XI-S21 支线勘测】三重观测遗址外围仍散落着三处残破观测基座，沈砚与公输朔希望补全 M14 外围测绘图。（目标：定位三处残破观测基座并采集星轨读数，验证彼岸荒域多点交叉观测布局。）",
    "narrative": "完成「彼岸残破观测基座·甲」实地勘察：勘测彼岸残破观测基座·甲 → 勘测彼岸残破观测基座·乙 → 勘测基座·丙并生成《彼岸三基座星轨测绘图》 → 向公输朔显式交付测绘图。",
    "rewards": {
      "cultivationXp": 2800000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s21_obs_base_2",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-S21 · 彼岸残破观测基座·乙",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_02_beyond_relics"
    ],
    "requiredFlags": [
      "flag_xi_e10_beyond_observation_relics"
    ],
    "summary": "【XI-S21 支线勘测】三重观测遗址外围仍散落着三处残破观测基座，沈砚与公输朔希望补全 M14 外围测绘图。（目标：定位三处残破观测基座并采集星轨读数，验证彼岸荒域多点交叉观测布局。）",
    "narrative": "完成「彼岸残破观测基座·乙」实地勘察：勘测彼岸残破观测基座·甲 → 勘测彼岸残破观测基座·乙 → 勘测基座·丙并生成《彼岸三基座星轨测绘图》 → 向公输朔显式交付测绘图。",
    "rewards": {
      "cultivationXp": 2800000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s21_obs_base_3",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-S21 · 彼岸残破观测基座·丙",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_02_beyond_relics"
    ],
    "requiredFlags": [
      "flag_xi_e10_beyond_observation_relics"
    ],
    "summary": "【XI-S21 支线勘测】三重观测遗址外围仍散落着三处残破观测基座，沈砚与公输朔希望补全 M14 外围测绘图。（目标：定位三处残破观测基座并采集星轨读数，验证彼岸荒域多点交叉观测布局。）",
    "narrative": "完成「彼岸残破观测基座·丙」实地勘察：勘测彼岸残破观测基座·甲 → 勘测彼岸残破观测基座·乙 → 勘测基座·丙并生成《彼岸三基座星轨测绘图》 → 向公输朔显式交付测绘图。",
    "rewards": {
      "cultivationXp": 2800000000000000,
      "clueIds": [
        "clue_xi_s21_beyond_survey_map"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s22_broken_bridge_beacon",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-S22 · 无尽古渡断桥传讯信标",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_03_similar_echoes"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m15_endless_ferry",
      "minMapExplorationPct": 15
    },
    "summary": "【XI-S22 支线勘测】无尽古渡断桥处矗立着一座失能的古代传讯信标，公输朔计划回收传讯晶楔以重启外围档案中继。（目标：修复并重启古渡传讯信标，明确古渡仅为跨区域信息传递与资料汇集设施。）",
    "narrative": "完成「无尽古渡断桥传讯信标」实地勘察：检查无尽古渡断桥传讯信标 → 回收古渡传讯晶楔并生成《古渡传讯信标重启日志》 → 与公输朔显式完成信标重启验收。",
    "rewards": {
      "cultivationXp": 2800000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s22_crystal_wedges",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-S22 · 古渡传讯晶楔散落处",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_03_similar_echoes"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m15_endless_ferry",
      "minMapExplorationPct": 15
    },
    "summary": "【XI-S22 支线勘测】无尽古渡断桥处矗立着一座失能的古代传讯信标，公输朔计划回收传讯晶楔以重启外围档案中继。（目标：修复并重启古渡传讯信标，明确古渡仅为跨区域信息传递与资料汇集设施。）",
    "narrative": "完成「古渡传讯晶楔散落处」实地勘察：检查无尽古渡断桥传讯信标 → 回收古渡传讯晶楔并生成《古渡传讯信标重启日志》 → 与公输朔显式完成信标重启验收。",
    "rewards": {
      "cultivationXp": 2800000000000000,
      "clueIds": [
        "clue_xi_s22_ferry_beacon_log"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s23_observer_scroll_1",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-S23 · 无名观测者残卷·上",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_02_beyond_relics"
    ],
    "requiredFlags": [
      "flag_xi_e10_beyond_observation_relics"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m14_beyond_shore_wilds",
      "minNormalExplorationRounds": 3
    },
    "summary": "【XI-S23 支线勘测】玩家在彼岸荒域外围拾得署名『无名观测者』的古代手记残卷，其年代早于已知战争并与三帝观测残页存在耐人寻味的差异。（目标：集齐上下两卷残稿并交由宁微编入《上苍史录》，如实保留跨纪元记录间的相互印证与矛盾。）",
    "narrative": "完成「无名观测者残卷·上」实地勘察：在 M14 确定性回收《无名观测者残卷·上》 → 在观测回廊确定性回收《残卷·下》并合抄成档 → 与宁微显式完成断代校勘与矛盾批注。",
    "rewards": {
      "cultivationXp": 2800000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s23_observer_scroll_2",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-S23 · 观测回廊残卷·下",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_02_beyond_relics"
    ],
    "requiredFlags": [
      "flag_xi_e10_beyond_observation_relics"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m14_beyond_shore_wilds",
      "minNormalExplorationRounds": 3
    },
    "summary": "【XI-S23 支线勘测】玩家在彼岸荒域外围拾得署名『无名观测者』的古代手记残卷，其年代早于已知战争并与三帝观测残页存在耐人寻味的差异。（目标：集齐上下两卷残稿并交由宁微编入《上苍史录》，如实保留跨纪元记录间的相互印证与矛盾。）",
    "narrative": "完成「观测回廊残卷·下」实地勘察：在 M14 确定性回收《无名观测者残卷·上》 → 在观测回廊确定性回收《残卷·下》并合抄成档 → 与宁微显式完成断代校勘与矛盾批注。",
    "rewards": {
      "cultivationXp": 2800000000000000,
      "clueIds": [
        "clue_xi_s23_lost_observer_notes"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s24_pollen_sample_1",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-S24 · 彼岸边缘花粉灵质点·甲",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_06_beyond_observation"
    ],
    "requiredFlags": [
      "flag_xi_e12_pollen_empress_legacy"
    ],
    "summary": "【XI-S24 支线勘测】循着 XI-E12 档案中的外围记载，宁微在彼岸荒域边缘监测到两处极微弱的枯败花粉道韵。（目标：在严守高原之外的前提下采集两处外围样本，独立佐证花粉帝进攻高原并陨落于高原之外的史实。）",
    "narrative": "完成「彼岸边缘花粉灵质点·甲」实地勘察：采集彼岸边缘花粉灵质点·甲 → 采集彼岸边缘花粉灵质点·乙并形成外围样本档案 → 与宁微显式复核花粉帝独立历史记录。",
    "rewards": {
      "cultivationXp": 2800000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s24_pollen_sample_2",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-S24 · 彼岸边缘花粉灵质点·乙",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_06_beyond_observation"
    ],
    "requiredFlags": [
      "flag_xi_e12_pollen_empress_legacy"
    ],
    "summary": "【XI-S24 支线勘测】循着 XI-E12 档案中的外围记载，宁微在彼岸荒域边缘监测到两处极微弱的枯败花粉道韵。（目标：在严守高原之外的前提下采集两处外围样本，独立佐证花粉帝进攻高原并陨落于高原之外的史实。）",
    "narrative": "完成「彼岸边缘花粉灵质点·乙」实地勘察：采集彼岸边缘花粉灵质点·甲 → 采集彼岸边缘花粉灵质点·乙并形成外围样本档案 → 与宁微显式复核花粉帝独立历史记录。",
    "rewards": {
      "cultivationXp": 2800000000000000,
      "clueIds": [
        "clue_xi_s24_pollen_outer_remnant"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s25_ferry_warehouse_list",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-S25 · 古渡货栈蚀痕会遗弃清单",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_04_endless_ferry"
    ],
    "summary": "【XI-S25 支线勘测】古渡货栈废墟中发现了蚀痕会仓促遗弃的封存清单，显示该组织在第四篇起已明显失去外围掌控力。（目标：抢救两处被半拆解的古代储物阵台并清点封存清单，为第五篇蚀痕会收束留下线索。）",
    "narrative": "完成「古渡货栈蚀痕会遗弃清单」实地勘察：查验古渡货栈蚀痕会遗弃清单 → 抢救半拆解古代储物阵台并形成抢救纪要 → 向沈砚显式汇报清点结果。",
    "rewards": {
      "cultivationXp": 2800000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s25_storage_array_rescue",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-S25 · 半拆解古代储物阵台",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_04_endless_ferry"
    ],
    "summary": "【XI-S25 支线勘测】古渡货栈废墟中发现了蚀痕会仓促遗弃的封存清单，显示该组织在第四篇起已明显失去外围掌控力。（目标：抢救两处被半拆解的古代储物阵台并清点封存清单，为第五篇蚀痕会收束留下线索。）",
    "narrative": "完成「半拆解古代储物阵台」实地勘察：查验古渡货栈蚀痕会遗弃清单 → 抢救半拆解古代储物阵台并形成抢救纪要 → 向沈砚显式汇报清点结果。",
    "rewards": {
      "cultivationXp": 2800000000000000,
      "clueIds": [
        "clue_xi_s25_ferry_manifest_rescue"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s26_phase_tuning_m14",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-S26 · M14 跨界校频采样座",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_05_divided_history"
    ],
    "requiredFlags": [
      "flag_xi_e11_three_emperors_legacy",
      "flag_xi_s22_completed"
    ],
    "summary": "【XI-S26 支线勘测】古渡信标重启后，宁微与公输朔希望借机对 M14 与 M15 两处异常波动进行一次跨区相位校频。（目标：完成 M14 与 M15 双点采样，形成既包含相位谐振又保留三处未解频差的校频对照表。）",
    "narrative": "完成「M14 跨界校频采样座」实地勘察：于 M14 跨界校频采样座取得彼岸基频 → 于 M15 古渡主桩完成双区校频对照 → 与宁微显式归档《彼岸—古渡跨界校频对照表》。",
    "rewards": {
      "cultivationXp": 2800000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s26_phase_tuning_m15",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-S26 · M15 古渡跨界校频主桩",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_05_divided_history"
    ],
    "requiredFlags": [
      "flag_xi_e11_three_emperors_legacy",
      "flag_xi_s22_completed"
    ],
    "summary": "【XI-S26 支线勘测】古渡信标重启后，宁微与公输朔希望借机对 M14 与 M15 两处异常波动进行一次跨区相位校频。（目标：完成 M14 与 M15 双点采样，形成既包含相位谐振又保留三处未解频差的校频对照表。）",
    "narrative": "完成「M15 古渡跨界校频主桩」实地勘察：于 M14 跨界校频采样座取得彼岸基频 → 于 M15 古渡主桩完成双区校频对照 → 与宁微显式归档《彼岸—古渡跨界校频对照表》。",
    "rewards": {
      "cultivationXp": 2800000000000000,
      "clueIds": [
        "clue_xi_s26_cross_boundary_tuning"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h11_butcher_trace",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-H11 · 断天外围屠刀刻痕碑",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_02_war_records"
    ],
    "summary": "【XI-H11 独立隐藏观测】断天古战场一处孤立断崖留有一道凌厉而克制的古刀残意，经宁微比对与界海旧客『屠夫』的外围见证吻合。",
    "narrative": "在断天古战场断崖发现独立刀痕；记录刀痕年代并与宁微独立归档（不与养鸡的、卖假药的合并）。在线完成节点 node_xi_h11_butcher_trace 调查并写入独立历史线索 clue_xi_h11_butcher_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_h11_completed"
      ],
      "clueIds": [
        "clue_xi_h11_butcher_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h12_chicken_keeper_trace",
    "mapId": "xi_m11_black_mist_border",
    "title": "XI-H12 · 黑雾边境旧炉残语石",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_03_dark_erosion"
    ],
    "summary": "【XI-H12 独立隐藏观测】黑雾边境一处荒废石炉旁留有几行看似随意却直指黑暗真伪的短句，属界海旧客『养鸡的』独立历史遗留。",
    "narrative": "于黑雾边境旧炉处辨识短句；独立录入《上苍史录》并标记未解问题。在线完成节点 node_xi_h12_chicken_keeper_trace 调查并写入独立历史线索 clue_xi_h12_chicken_keeper_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_h12_completed"
      ],
      "clueIds": [
        "clue_xi_h12_chicken_keeper_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h13_medicine_seller_trace",
    "mapId": "xi_m12_myriad_bones_plain",
    "title": "XI-H13 · 万骨战原古药匣残迹",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_04_war_remains"
    ],
    "summary": "【XI-H13 独立隐藏观测】万骨战原石缝中封存着半只刻有古怪丹方的木匣，记录了界海旧客『卖假药的』途经古战场时对异常残气的调侃与警示。",
    "narrative": "于万骨战原启封半截古药匣；独立记录其对非黑暗异常的观察并归档。在线完成节点 node_xi_h13_medicine_seller_trace 调查并写入独立历史线索 clue_xi_h13_medicine_seller_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "herb_v11_clear_dew_leaf",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_h13_completed"
      ],
      "clueIds": [
        "clue_xi_h13_medicine_seller_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h14_willow_branch_remnant",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-H14 · 断天焦土枯荣柳枝留影点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_04_war_remains"
    ],
    "summary": "【XI-H14 独立隐藏观测】断天古战场焦黑阵眼深处残留着一缕永不熄灭的碧绿雷火留影，见证柳神昔年于终极古地外围鏖战羽帝的惊世风姿。",
    "narrative": "勘察断天焦土中的枯荣柳枝留影；静默记录战场留影并通过 grantUniqueV11EraRelic 唯一获取 XI-DV31。在线完成节点 node_xi_h14_willow_branch_remnant 调查并写入独立历史线索 clue_xi_h14_willow_god_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 5
        },
        {
          "itemId": "relic_xi_dv31_willow_branch_shadow",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h14_completed"
      ],
      "clueIds": [
        "clue_xi_h14_willow_god_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h15_small_pagoda_remnant",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-H15 · 断天古塔裂纹回响石台",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_04_war_remains"
    ],
    "summary": "【XI-H15 独立隐藏观测】古战场残台保存着一段残破宝塔塔身震荡留下的器物回响，公输朔辨认其道纹与传说中的小塔遗痕相符。",
    "narrative": "在断天古塔石台采集器物回响波纹；独立归档残缺器物记录并通过 grantUniqueV11EraRelic 唯一获取 XI-DV32。在线完成节点 node_xi_h15_small_pagoda_remnant 调查并写入独立历史线索 clue_xi_h15_small_pagoda_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        },
        {
          "itemId": "relic_xi_dv32_small_pagoda_echo",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h15_completed"
      ],
      "clueIds": [
        "clue_xi_h15_small_pagoda_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h16_mieshi_archive",
    "mapId": "xi_m12_myriad_bones_plain",
    "title": "XI-H16 · 万骨战原灭世黑暗源流碑",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H16 独立隐藏观测】万骨战原深处保存着一份提及灭世老人与黑暗力量渊源的外围史录残碑，但残碑缺损严重，未给出确切的接触时间与先后次序。",
    "narrative": "勘测万骨战原外围史录残碑并拓印残缺铭文；记录与灭世老人及黑暗力量相关的外围证据，将时间先后与具体过程标为待考证及未知信息。在线完成节点 node_xi_h16_mieshi_archive 调查并写入独立历史线索 clue_xi_h16_mieshi_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_h16_completed"
      ],
      "clueIds": [
        "clue_xi_h16_mieshi_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h17_cangdi_archive",
    "mapId": "xi_m11_black_mist_border",
    "title": "XI-H17 · 黑雾边境苍帝异域遗痕石",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H17 独立隐藏观测】黑雾边境一处残破界碑留存着提及苍帝名号与黑暗堕落传闻的外围历史注记，对异域起源的记载仅剩断章，无法还原具体过程。",
    "narrative": "核验黑雾边境残破界碑上的外围历史注记；独立归档苍帝相关外围证据，明确标注异域起源具体历史过程缺乏实证、保留未知。在线完成节点 node_xi_h17_cangdi_archive 调查并写入独立历史线索 clue_xi_h17_cangdi_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_h17_completed"
      ],
      "clueIds": [
        "clue_xi_h17_cangdi_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h18_hongdi_archive",
    "mapId": "xi_m12_myriad_bones_plain",
    "title": "XI-H18 · 万骨战原鸿帝仙域遗痕碑",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H18 独立隐藏观测】万骨战原西侧断碑记载了提及鸿帝名号与黑暗劫难的零星外围对照档案，关于仙域早期开创的具体过程并无可靠实证留存。",
    "narrative": "勘察万骨战原西侧断碑并提取外围对照记录；独立归档鸿帝相关历史证据，将仙域开创具体过程标为待考证与未知信息。在线完成节点 node_xi_h18_hongdi_archive 调查并写入独立历史线索 clue_xi_h18_hongdi_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_h18_completed"
      ],
      "clueIds": [
        "clue_xi_h18_hongdi_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h19_yudi_archive",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-H19 · 断天古战场羽帝战痕残柱",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H19 独立隐藏观测】断天古战场残留着羽帝昔年与柳神、小塔激战后遗落的凌厉法则残痕。",
    "narrative": "观测羽帝战痕残柱并录存历史印记；独立归档且严禁触发真身战斗。在线完成节点 node_xi_h19_yudi_archive 调查并写入独立历史线索 clue_xi_h19_yudi_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_h19_completed"
      ],
      "clueIds": [
        "clue_xi_h19_yudi_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h20_corpse_emperor_hub",
    "mapId": "xi_m13_eternal_silence_valley",
    "title": "XI-H20 · 永寂深谷尸骸古史封存台",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_06_eternal_silence"
    ],
    "requiredFlags": [
      "flag_xi_e09_corpse_emperor_record"
    ],
    "summary": "【XI-H20 独立隐藏观测】永寂深谷最静默的石台封存着尸骸仙帝被黑血污染、光明与黑暗分裂并引发无尽动乱的核心外围史录。",
    "narrative": "于永寂深谷启封尸骸古史封存台；完成独立历史考证并通过 grantUniqueV11EraRelic 唯一获取 XI-DV33。在线完成节点 node_xi_h20_corpse_emperor_hub 调查并写入独立历史线索 clue_xi_h20_corpse_emperor_record。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 2
        },
        {
          "itemId": "relic_xi_dv33_dark_history_mirror",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h20_completed"
      ],
      "clueIds": [
        "clue_xi_h20_corpse_emperor_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h21_yefan_obs_origin",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-H21 · 三重遗址叶凡观测起点铭座",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_02_beyond_relics"
    ],
    "requiredFlags": [
      "flag_xi_e10_beyond_observation_relics"
    ],
    "summary": "【XI-H21 独立隐藏观测】三重观测遗址主台基座下方保留着叶凡发起古代跨区域观测活动的起始铭文与校准法门。",
    "narrative": "勘察主台基座起始铭座；独立归档叶凡发起观测活动的证据（不推出高原坐标）。在线完成节点 node_xi_h21_yefan_obs_origin 调查并写入独立历史线索 clue_xi_h21_yefan_origin_record。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_h21_completed"
      ],
      "clueIds": [
        "clue_xi_h21_yefan_origin_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h22_ruthless_obs_record",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-H22 · 三重遗址狠人观测副台",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_05_divided_history"
    ],
    "requiredFlags": [
      "flag_xi_e11_three_emperors_legacy"
    ],
    "summary": "【XI-H22 独立隐藏观测】三重观测遗址西侧副台留存着狠人大帝共同参与古代观测活动时写下的独立异常分类摘录。",
    "narrative": "核验西侧副台观测摘录；独立归档狠人大帝观测视角，保留残缺留白。在线完成节点 node_xi_h22_ruthless_obs_record 调查并写入独立历史线索 clue_xi_h22_ruthless_record。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 6
        }
      ],
      "plotFlags": [
        "flag_xi_h22_completed"
      ],
      "clueIds": [
        "clue_xi_h22_ruthless_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h23_wushi_obs_trace",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-H23 · 无尽古渡无始观测钟纹石",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_05_divided_history"
    ],
    "requiredFlags": [
      "flag_xi_e11_three_emperors_legacy"
    ],
    "summary": "【XI-H23 独立隐藏观测】无尽古渡失落渡站外沿的一块钟纹古石保留着无始大帝共同参与观测活动时的空间稳频刻痕。",
    "narrative": "勘测无尽古渡钟纹古石；独立归档无始大帝空间稳频记录。在线完成节点 node_xi_h23_wushi_obs_trace 调查并写入独立历史线索 clue_xi_h23_wushi_record。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 5
        }
      ],
      "plotFlags": [
        "flag_xi_h23_completed"
      ],
      "clueIds": [
        "clue_xi_h23_wushi_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h24_pollen_empress_outside",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-H24 · 无尽古渡花粉纪元封存碑",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_06_beyond_observation"
    ],
    "requiredFlags": [
      "flag_xi_e12_pollen_empress_legacy"
    ],
    "summary": "【XI-H24 独立隐藏观测】无尽古渡最深处的封存碑独立记载了花粉帝主动进攻诡异高原、最终陨落于高原之外的悲壮旧史。",
    "narrative": "在无尽古渡核验花粉纪元封存碑；独立归档史实并通过 grantUniqueV11EraRelic 唯一获取 XI-DV34（本轮正式修正为 P2-F2）。在线完成节点 node_xi_h24_pollen_empress_outside 调查并写入独立历史线索 clue_xi_h24_pollen_empress_record。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 2
        },
        {
          "itemId": "relic_xi_dv34_pollen_era_chronicle",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h24_completed"
      ],
      "clueIds": [
        "clue_xi_h24_pollen_empress_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h29_weird_emperor_seat_01",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-H29 · 断天外围·诡异仙帝第1席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H29 独立隐藏观测】于外围记录到【外围焦土折光残片】（档案编号第1席，不代表真实排名或实力）。现场特征：低空灰雾呈环状静止，罗盘指针缓慢偏转；记录缺失：纪年落款整段碳化缺失；历史矛盾：与已知黑暗战争主战场时间刻度相差甚远。",
    "narrative": "在独立观测点勘测【外围焦土折光残片】并记录环境特征（低空灰雾呈环状静止，罗盘指针缓慢偏转）；录入《上苍史录》并保留记录缺失（纪年落款整段碳化缺失）与历史矛盾（与已知黑暗战争主战场时间刻度相差甚远），绝不与其他席位合并。在线完成节点 node_xi_h29_weird_emperor_seat_01 调查并写入独立历史线索 clue_xi_h29_weird_emperor_seat_01。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h29_completed"
      ],
      "clueIds": [
        "clue_xi_h29_weird_emperor_seat_01"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h30_weird_emperor_seat_02",
    "mapId": "xi_m11_black_mist_border",
    "title": "XI-H30 · 黑雾断层·诡异仙帝第2席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H30 独立隐藏观测】于外围记录到【断崖暗纹声波拓片】（档案编号第2席，不代表真实排名或实力）。现场特征：崖壁回声延迟三息后自行衰减归零；记录缺失：记录者署名与观测地点原注被刮除；历史矛盾：不同抄本对其是否属于战后污染意见相反。",
    "narrative": "在独立观测点勘测【断崖暗纹声波拓片】并记录环境特征（崖壁回声延迟三息后自行衰减归零）；录入《上苍史录》并保留记录缺失（记录者署名与观测地点原注被刮除）与历史矛盾（不同抄本对其是否属于战后污染意见相反），绝不与其他席位合并。在线完成节点 node_xi_h30_weird_emperor_seat_02 调查并写入独立历史线索 clue_xi_h30_weird_emperor_seat_02。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h30_completed"
      ],
      "clueIds": [
        "clue_xi_h30_weird_emperor_seat_02"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h31_weird_emperor_seat_03",
    "mapId": "xi_m12_myriad_bones_plain",
    "title": "XI-H31 · 万骨深坑·诡异仙帝第3席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H31 独立隐藏观测】于外围记录到【黑雾边缘冷寂晶簇】（档案编号第3席，不代表真实排名或实力）。现场特征：局部温度骤降且灵气流动呈现逆向漩涡；记录缺失：中段连续七页观测数据完全空白；历史矛盾：前代注记归为空间异常，后世抄本却标为黑暗残留。",
    "narrative": "在独立观测点勘测【黑雾边缘冷寂晶簇】并记录环境特征（局部温度骤降且灵气流动呈现逆向漩涡）；录入《上苍史录》并保留记录缺失（中段连续七页观测数据完全空白）与历史矛盾（前代注记归为空间异常，后世抄本却标为黑暗残留），绝不与其他席位合并。在线完成节点 node_xi_h31_weird_emperor_seat_03 调查并写入独立历史线索 clue_xi_h31_weird_emperor_seat_03。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h31_completed"
      ],
      "clueIds": [
        "clue_xi_h31_weird_emperor_seat_03"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h32_weird_emperor_seat_04",
    "mapId": "xi_m13_eternal_silence_valley",
    "title": "XI-H32 · 永寂静谷·诡异仙帝第4席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_06_eternal_silence"
    ],
    "summary": "【XI-H32 独立隐藏观测】于外围记录到【古阵眼逆流灰烬层】（档案编号第4席，不代表真实排名或实力）。现场特征：灰烬悬浮于半尺高处不随风势散落；记录缺失：最初发现者的原始测绘草图遗失；历史矛盾：其波形与无字碑林旧录局部吻合却无法对齐周期。",
    "narrative": "在独立观测点勘测【古阵眼逆流灰烬层】并记录环境特征（灰烬悬浮于半尺高处不随风势散落）；录入《上苍史录》并保留记录缺失（最初发现者的原始测绘草图遗失）与历史矛盾（其波形与无字碑林旧录局部吻合却无法对齐周期），绝不与其他席位合并。在线完成节点 node_xi_h32_weird_emperor_seat_04 调查并写入独立历史线索 clue_xi_h32_weird_emperor_seat_04。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h32_completed"
      ],
      "clueIds": [
        "clue_xi_h32_weird_emperor_seat_04"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h33_weird_emperor_seat_05",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-H33 · 断天外围·诡异仙帝第5席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H33 独立隐藏观测】于外围记录到【万骨浅层蚀刻石板】（档案编号第5席，不代表真实排名或实力）。现场特征：石板表面反光微弱，触之有轻微道韵滞涩感；记录缺失：关键成因分析段落遭外围风化侵蚀；历史矛盾：部分记录称其早于大劫，另一些则疑为劫后余波。",
    "narrative": "在独立观测点勘测【万骨浅层蚀刻石板】并记录环境特征（石板表面反光微弱，触之有轻微道韵滞涩感）；录入《上苍史录》并保留记录缺失（关键成因分析段落遭外围风化侵蚀）与历史矛盾（部分记录称其早于大劫，另一些则疑为劫后余波），绝不与其他席位合并。在线完成节点 node_xi_h33_weird_emperor_seat_05 调查并写入独立历史线索 clue_xi_h33_weird_emperor_seat_05。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h33_completed"
      ],
      "clueIds": [
        "clue_xi_h33_weird_emperor_seat_05"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h34_weird_emperor_seat_06",
    "mapId": "xi_m11_black_mist_border",
    "title": "XI-H34 · 黑雾断层·诡异仙帝第6席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H34 独立隐藏观测】于外围记录到【断兵坑深处静默空腔】（档案编号第6席，不代表真实排名或实力）。现场特征：空腔内一切器物鸣响皆被压低至极微；记录缺失：空腔外围封存阵法的布设年代无从查考；历史矛盾：虽毗邻古战场却未检出常规黑暗侵蚀残留。",
    "narrative": "在独立观测点勘测【断兵坑深处静默空腔】并记录环境特征（空腔内一切器物鸣响皆被压低至极微）；录入《上苍史录》并保留记录缺失（空腔外围封存阵法的布设年代无从查考）与历史矛盾（虽毗邻古战场却未检出常规黑暗侵蚀残留），绝不与其他席位合并。在线完成节点 node_xi_h34_weird_emperor_seat_06 调查并写入独立历史线索 clue_xi_h34_weird_emperor_seat_06。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h34_completed"
      ],
      "clueIds": [
        "clue_xi_h34_weird_emperor_seat_06"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h35_weird_emperor_seat_07",
    "mapId": "xi_m12_myriad_bones_plain",
    "title": "XI-H35 · 万骨深坑·诡异仙帝第7席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H35 独立隐藏观测】于外围记录到【深谷风蚀铭文残柱】（档案编号第7席，不代表真实排名或实力）。现场特征：残柱四周岩壁呈现规则同心裂纹；记录缺失：铭文前半段使用无法破译的失传符号；历史矛盾：后世整理者强行将其并入战史却留下三处年代矛盾。",
    "narrative": "在独立观测点勘测【深谷风蚀铭文残柱】并记录环境特征（残柱四周岩壁呈现规则同心裂纹）；录入《上苍史录》并保留记录缺失（铭文前半段使用无法破译的失传符号）与历史矛盾（后世整理者强行将其并入战史却留下三处年代矛盾），绝不与其他席位合并。在线完成节点 node_xi_h35_weird_emperor_seat_07 调查并写入独立历史线索 clue_xi_h35_weird_emperor_seat_07。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h35_completed"
      ],
      "clueIds": [
        "clue_xi_h35_weird_emperor_seat_07"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h36_weird_emperor_seat_08",
    "mapId": "xi_m13_eternal_silence_valley",
    "title": "XI-H36 · 永寂静谷·诡异仙帝第8席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_06_eternal_silence"
    ],
    "summary": "【XI-H36 独立隐藏观测】于外围记录到【暗流渡口旧式测频盘】（档案编号第8席，不代表真实排名或实力）。现场特征：测频盘指针周期性轻颤，离场即复常；记录缺失：校准基准片早已脱落遗失；历史矛盾：两次相隔遥远纪元的读数竟完全重合，原因未明。",
    "narrative": "在独立观测点勘测【暗流渡口旧式测频盘】并记录环境特征（测频盘指针周期性轻颤，离场即复常）；录入《上苍史录》并保留记录缺失（校准基准片早已脱落遗失）与历史矛盾（两次相隔遥远纪元的读数竟完全重合，原因未明），绝不与其他席位合并。在线完成节点 node_xi_h36_weird_emperor_seat_08 调查并写入独立历史线索 clue_xi_h36_weird_emperor_seat_08。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h36_completed"
      ],
      "clueIds": [
        "clue_xi_h36_weird_emperor_seat_08"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h37_weird_emperor_seat_09",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "title": "XI-H37 · 断天外围·诡异仙帝第9席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H37 独立隐藏观测】于外围记录到【永寂谷底折叠光影录】（档案编号第9席，不代表真实排名或实力）。现场特征：谷底薄雾偶现静止几何折影，无攻击性；记录缺失：折影持续时长与衰减规律缺乏完整记录；历史矛盾：无法判断该折影为远距投影抑或环境折射。",
    "narrative": "在独立观测点勘测【永寂谷底折叠光影录】并记录环境特征（谷底薄雾偶现静止几何折影，无攻击性）；录入《上苍史录》并保留记录缺失（折影持续时长与衰减规律缺乏完整记录）与历史矛盾（无法判断该折影为远距投影抑或环境折射），绝不与其他席位合并。在线完成节点 node_xi_h37_weird_emperor_seat_09 调查并写入独立历史线索 clue_xi_h37_weird_emperor_seat_09。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h37_completed"
      ],
      "clueIds": [
        "clue_xi_h37_weird_emperor_seat_09"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h38_weird_emperor_seat_10",
    "mapId": "xi_m11_black_mist_border",
    "title": "XI-H38 · 黑雾断层·诡异仙帝第10席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch3_05_history_confusion"
    ],
    "summary": "【XI-H38 独立隐藏观测】于外围记录到【深谷外围封存黑匣抄件】（档案编号第10席，不代表真实排名或实力）。现场特征：黑匣周边法则波动极其微弱且高度稳定；记录缺失：匣内仅余目录索引，正文卷轴不知所踪；历史矛盾：目录所列异常分类与现有六类体系存在无法消弭的分歧。",
    "narrative": "在独立观测点勘测【深谷外围封存黑匣抄件】并记录环境特征（黑匣周边法则波动极其微弱且高度稳定）；录入《上苍史录》并保留记录缺失（匣内仅余目录索引，正文卷轴不知所踪）与历史矛盾（目录所列异常分类与现有六类体系存在无法消弭的分歧），绝不与其他席位合并。在线完成节点 node_xi_h38_weird_emperor_seat_10 调查并写入独立历史线索 clue_xi_h38_weird_emperor_seat_10。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h38_completed"
      ],
      "clueIds": [
        "clue_xi_h38_weird_emperor_seat_10"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h39_weird_ancestor_seat_01",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-H39 · 诡异始祖第1席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_02_beyond_relics"
    ],
    "requiredFlags": [
      "flag_xi_e10_beyond_observation_relics"
    ],
    "summary": "【XI-H39 独立隐藏观测】于外围捕获与诡异始祖相关的异常折射记录【彼岸外围高维折影残片】（第1席仅为档案编号，不代表真实排名、实力或出场顺序）。环境特征：岩台上方光影出现短暂水平拉抻，随即复原；记录缺失：原始观测仪器的校准参数彻底遗失；历史矛盾：残片标注的观测方位与后世星轨图存在显著偏角。不确认具体境界层级与具体始祖身份，不出现本体，不产生高原坐标。",
    "narrative": "于外围观测点采集【彼岸外围高维折影残片】并记录环境特征（岩台上方光影出现短暂水平拉抻，随即复原）；独立归档并标注记录缺失（原始观测仪器的校准参数彻底遗失）与历史矛盾（残片标注的观测方位与后世星轨图存在显著偏角），明确不确认具体境界层级与始祖身份、不产生高原坐标。在线完成节点 node_xi_h39_weird_ancestor_seat_01 调查并写入独立历史线索 clue_xi_h39_weird_ancestor_seat_01。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 1
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h39_completed"
      ],
      "clueIds": [
        "clue_xi_h39_weird_ancestor_seat_01"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h40_weird_ancestor_seat_02",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-H40 · 诡异始祖第2席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_03_similar_echoes"
    ],
    "summary": "【XI-H40 独立隐藏观测】于外围捕获与诡异始祖相关的异常折射记录【彼岸静默裂隙远距回波】（第2席仅为档案编号，不代表真实排名、实力或出场顺序）。环境特征：裂隙边缘微风骤停，砂砾静止片刻后下落；记录缺失：回波起始纪年与持续跨度全部缺损；历史矛盾：两份不同年代的彼岸手记对其是否为同一异象各执一词。不确认具体境界层级与具体始祖身份，不出现本体，不产生高原坐标。",
    "narrative": "于外围观测点采集【彼岸静默裂隙远距回波】并记录环境特征（裂隙边缘微风骤停，砂砾静止片刻后下落）；独立归档并标注记录缺失（回波起始纪年与持续跨度全部缺损）与历史矛盾（两份不同年代的彼岸手记对其是否为同一异象各执一词），明确不确认具体境界层级与始祖身份、不产生高原坐标。在线完成节点 node_xi_h40_weird_ancestor_seat_02 调查并写入独立历史线索 clue_xi_h40_weird_ancestor_seat_02。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 1
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h40_completed"
      ],
      "clueIds": [
        "clue_xi_h40_weird_ancestor_seat_02"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h41_weird_ancestor_seat_03",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-H41 · 诡异始祖第3席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_05_divided_history"
    ],
    "requiredFlags": [
      "flag_xi_e11_three_emperors_legacy"
    ],
    "summary": "【XI-H41 独立隐藏观测】于外围捕获与诡异始祖相关的异常折射记录【三重遗址封存极远偏角读数】（第3席仅为档案编号，不代表真实排名、实力或出场顺序）。环境特征：石台刻痕在特定光线下浮现极淡灰线；记录缺失：读数换算公式已随残页破损而失传；历史矛盾：读数与三帝观测残页并存却不属于同一套编号体系。不确认具体境界层级与具体始祖身份，不出现本体，不产生高原坐标。",
    "narrative": "于外围观测点采集【三重遗址封存极远偏角读数】并记录环境特征（石台刻痕在特定光线下浮现极淡灰线）；独立归档并标注记录缺失（读数换算公式已随残页破损而失传）与历史矛盾（读数与三帝观测残页并存却不属于同一套编号体系），明确不确认具体境界层级与始祖身份、不产生高原坐标。在线完成节点 node_xi_h41_weird_ancestor_seat_03 调查并写入独立历史线索 clue_xi_h41_weird_ancestor_seat_03。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 1
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h41_completed"
      ],
      "clueIds": [
        "clue_xi_h41_weird_ancestor_seat_03"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h42_weird_ancestor_seat_04",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-H42 · 诡异始祖第4席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_04_endless_ferry"
    ],
    "summary": "【XI-H42 独立隐藏观测】于外围捕获与诡异始祖相关的异常折射记录【失落渡站断代暗潮间接读数】（第4席仅为档案编号，不代表真实排名、实力或出场顺序）。环境特征：渡口雾面出现极缓的长周期涟漪；记录缺失：中段数个纪元的渡站日志完全断档；历史矛盾：间接读数暗示外围曾有异常潮汐，但未见对应战史记载。不确认具体境界层级与具体始祖身份，不出现本体，不产生高原坐标。",
    "narrative": "于外围观测点采集【失落渡站断代暗潮间接读数】并记录环境特征（渡口雾面出现极缓的长周期涟漪）；独立归档并标注记录缺失（中段数个纪元的渡站日志完全断档）与历史矛盾（间接读数暗示外围曾有异常潮汐，但未见对应战史记载），明确不确认具体境界层级与始祖身份、不产生高原坐标。在线完成节点 node_xi_h42_weird_ancestor_seat_04 调查并写入独立历史线索 clue_xi_h42_weird_ancestor_seat_04。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 1
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h42_completed"
      ],
      "clueIds": [
        "clue_xi_h42_weird_ancestor_seat_04"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h43_weird_ancestor_seat_05",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-H43 · 诡异始祖第5席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_05_divided_history"
    ],
    "requiredFlags": [
      "flag_xi_e11_three_emperors_legacy"
    ],
    "summary": "【XI-H43 独立隐藏观测】于外围捕获与诡异始祖相关的异常折射记录【古渡深层信匣未名压迫残录】（第5席仅为档案编号，不代表真实排名、实力或出场顺序）。环境特征：信匣开启瞬间周遭灯焰微伏，随即平稳；记录缺失：记录者未留下任何实体形态或名号描述；历史矛盾：前代注释将其视为自然衰变，后世批注则怀疑存在外围折射。不确认具体境界层级与具体始祖身份，不出现本体，不产生高原坐标。",
    "narrative": "于外围观测点采集【古渡深层信匣未名压迫残录】并记录环境特征（信匣开启瞬间周遭灯焰微伏，随即平稳）；独立归档并标注记录缺失（记录者未留下任何实体形态或名号描述）与历史矛盾（前代注释将其视为自然衰变，后世批注则怀疑存在外围折射），明确不确认具体境界层级与始祖身份、不产生高原坐标。在线完成节点 node_xi_h43_weird_ancestor_seat_05 调查并写入独立历史线索 clue_xi_h43_weird_ancestor_seat_05。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 1
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h43_completed"
      ],
      "clueIds": [
        "clue_xi_h43_weird_ancestor_seat_05"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h44_weird_ancestor_seat_06",
    "mapId": "xi_m14_beyond_shore_wilds",
    "title": "XI-H44 · 诡异始祖第6席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_05_divided_history"
    ],
    "requiredFlags": [
      "flag_xi_e11_three_emperors_legacy"
    ],
    "summary": "【XI-H44 独立隐藏观测】于外围捕获与诡异始祖相关的异常折射记录【彼岸断层『空间法则远距碾平』静态残影】（第6席仅为档案编号，不代表真实排名、实力或出场顺序）。环境特征：断层岩面光滑如镜，无任何常规兵戈凿痕；记录缺失：残影形成年代与衰减过程记录缺失；历史矛盾：残影特征远异于常规仙帝战痕，但无法确认具体境界层级与归属。不确认具体境界层级与具体始祖身份，不出现本体，不产生高原坐标。",
    "narrative": "于外围观测点采集【彼岸断层『空间法则远距碾平』静态残影】并记录环境特征（断层岩面光滑如镜，无任何常规兵戈凿痕）；独立归档并标注记录缺失（残影形成年代与衰减过程记录缺失）与历史矛盾（残影特征远异于常规仙帝战痕，但无法确认具体境界层级与归属），明确不确认具体境界层级与始祖身份、不产生高原坐标。在线完成节点 node_xi_h44_weird_ancestor_seat_06 调查并写入独立历史线索 clue_xi_h44_weird_ancestor_seat_06。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 1
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h44_completed"
      ],
      "clueIds": [
        "clue_xi_h44_weird_ancestor_seat_06"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h45_weird_ancestor_seat_07",
    "mapId": "xi_m15_endless_ferry",
    "title": "XI-H45 · 诡异始祖第7席外围观测点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch4_04_endless_ferry"
    ],
    "summary": "【XI-H45 独立隐藏观测】于外围捕获与诡异始祖相关的异常折射记录【古渡深层记录匣『纪元更迭暗潮异常加速』间接读数】（第7席仅为档案编号，不代表真实排名、实力或出场顺序）。环境特征：渡站石柱铭文在读档时出现轻微相位错位；记录缺失：原始采集站点早已毁坏，仅存转抄摘要；历史矛盾：不同渡站抄本对暗潮加速幅度的记载存在无法消除的出入。不确认具体境界层级与具体始祖身份，不出现本体，不产生高原坐标。",
    "narrative": "于外围观测点采集【古渡深层记录匣『纪元更迭暗潮异常加速』间接读数】并记录环境特征（渡站石柱铭文在读档时出现轻微相位错位）；独立归档并标注记录缺失（原始采集站点早已毁坏，仅存转抄摘要）与历史矛盾（不同渡站抄本对暗潮加速幅度的记载存在无法消除的出入），明确不确认具体境界层级与始祖身份、不产生高原坐标。在线完成节点 node_xi_h45_weird_ancestor_seat_07 调查并写入独立历史线索 clue_xi_h45_weird_ancestor_seat_07。",
    "rewards": {
      "cultivationXp": 3200000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 1
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h45_completed"
      ],
      "clueIds": [
        "clue_xi_h45_weird_ancestor_seat_07"
      ]
    },
    "modId": "perfect_zhetian"
  },
  // =========================================================================
  // Stage XI-17-P2-F3-C2: Ch1 & Ch2 13 Side Quests (26) + 10 Hidden Events (10) = 36 Nodes
  // =========================================================================
  {
    "id": "node_xi_s01_ash_camp_debris",
    "mapId": "xi_m01_ember_wasteland",
    "title": "XI-S01 · 余烬旧营残物堆",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_01_enter_ember"
    ],
    "requiredFlags": [
      "flag_xi_e01_ash_alliance"
    ],
    "summary": "【XI-S01 支线勘测】在余烬荒原旧营边缘清理灾变后遗留的破损营具与石灶残迹，区分普通战后废墟与未知年代异常。",
    "narrative": "搜检余烬旧营残物堆，比对烧灼层位并留存基础生活器物实证，待与灾后器皿坑汇总考证后向沈砚回报。",
    "rewards": {
      "cultivationXp": 1800000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s01_survivor_utensils",
    "mapId": "xi_m01_ember_wasteland",
    "title": "XI-S01 · 灾后生活器皿坑",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_01_enter_ember"
    ],
    "requiredFlags": [
      "flag_xi_e01_ash_alliance"
    ],
    "summary": "【XI-S01 支线勘测】查验余烬旧营坑内出土的日常器皿与破损行囊，确认其烧灼特征与常规战后余波一致。",
    "narrative": "完成「灾后生活器皿坑」实地查验，生成补充历史线索 clue_xi_s01_post_cataclysm_life（不覆写既有主线线索 clue_xi_m01_ember_cataclysm）。",
    "rewards": {
      "cultivationXp": 1800000000000000,
      "clueIds": [
        "clue_xi_s01_post_cataclysm_life"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s02_missing_team_beacon",
    "mapId": "xi_m02_crimson_coast",
    "title": "XI-S02 · 失踪探索队旧信标",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_02_remnant_traces"
    ],
    "requiredFlags": [
      "flag_xi_m02_clue_done"
    ],
    "summary": "【XI-S02 支线勘测】在血色海岸礁石带定位早期外围探索队遗留的低功耗指引旧信标，测定当年潮汐环境畸变读数。",
    "narrative": "读取失踪探索队旧信标的海岸潮汐刻度，追踪其临撤离前遗落的防水日志匣所在方位。",
    "rewards": {
      "cultivationXp": 1850000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s02_crimson_log_case",
    "mapId": "xi_m02_crimson_coast",
    "title": "XI-S02 · 血岸防水日志匣",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_02_remnant_traces"
    ],
    "requiredFlags": [
      "flag_xi_m02_clue_done"
    ],
    "summary": "【XI-S02 支线勘测】开启覆有基础防水阵纹的旧日志匣，核对早期探索队所记海岸环境畸变与远距空间折射对照样本。",
    "narrative": "完成「血岸防水日志匣」回收并归档历史线索 clue_xi_s02_coastal_expedition_logs，待与宁微显式核对。",
    "rewards": {
      "cultivationXp": 1850000000000000,
      "clueIds": [
        "clue_xi_s02_coastal_expedition_logs"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s03_broken_causeway",
    "mapId": "xi_m04_fractured_stone_plain",
    "title": "XI-S03 · 断界古道裂口",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_03_two_anomalies"
    ],
    "summary": "【XI-S03 可选支线勘测】于可选分支 XI-M04 断界石原测绘古代石道呈规则错位断裂的断面切痕。",
    "narrative": "记录断界古道裂口的石材断面与空间折叠纹路（XI-M04 维持可选，不阻塞主线）。",
    "rewards": {
      "cultivationXp": 1900000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s03_spatial_milestone",
    "mapId": "xi_m04_fractured_stone_plain",
    "title": "XI-S03 · 空间错位里程碑",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_03_two_anomalies"
    ],
    "summary": "【XI-S03 可选支线勘测】拓印空间错位里程碑刻度，记录石道中断前后的外围方位对照信息。",
    "narrative": "完成「空间错位里程碑」测绘并归档线索 clue_xi_s03_ancient_road_fracture，待向公输朔汇报。",
    "rewards": {
      "cultivationXp": 1900000000000000,
      "clueIds": [
        "clue_xi_s03_ancient_road_fracture"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s04_palace_mechanism_gate",
    "mapId": "xi_m03_ancient_palace_ruins",
    "title": "XI-S04 · 古殿外廊机关门",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_04_ancient_palace"
    ],
    "requiredFlags": [
      "flag_xi_ch1_palace_restored"
    ],
    "summary": "【XI-S04 支线勘测】检视游戏原创外围古殿侧廊的守望机关门，验证其只拦截失控异常波动而不伤及常规探索者。",
    "narrative": "确认古殿外廊机关门属于外围保护性建筑结构（绝非原著接引古殿），随后查验其核心基座。",
    "rewards": {
      "cultivationXp": 1950000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s04_guard_array_core",
    "mapId": "xi_m03_ancient_palace_ruins",
    "title": "XI-S04 · 守望阵核基座",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_04_ancient_palace"
    ],
    "requiredFlags": [
      "flag_xi_ch1_palace_restored"
    ],
    "summary": "【XI-S04 支线勘测】核对古殿守望阵核基座与测脉铜仪共用的低功耗外围供能纹路。",
    "narrative": "记录守望阵核保护古代只读观测记录的设计初衷并写入线索 clue_xi_s04_palace_defense_mechanism（不重发 XI-AC02/DV03）。",
    "rewards": {
      "cultivationXp": 1950000000000000,
      "clueIds": [
        "clue_xi_s04_palace_defense_mechanism"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s05_ember_relay_cache",
    "mapId": "xi_m01_ember_wasteland",
    "title": "XI-S05 · 余烬中继储物点",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_05_beneath_embers"
    ],
    "requiredFlags": [
      "flag_xi_ch1_beneath_embers_synthesis"
    ],
    "summary": "【XI-S05 支线勘测】清点拾烬盟余烬中继储物点遭翻乱后的补给清单，核对受损观测物资。",
    "narrative": "确认中继储物点核心测绘档案尚在，追查外围盗掠小队退走方向。",
    "rewards": {
      "cultivationXp": 2000000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s05_scar_raider_tracks",
    "mapId": "xi_m01_ember_wasteland",
    "title": "XI-S05 · 蚀痕会劫掠残迹",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_05_beneath_embers"
    ],
    "requiredFlags": [
      "flag_xi_ch1_beneath_embers_synthesis"
    ],
    "summary": "【XI-S05 支线勘测】追踪蚀痕会外围散修小队遗弃的临时印信，追回被劫走的常规补给箱。",
    "narrative": "追回拾烬盟常规补给箱并写入线索 clue_xi_s05_alliance_supply_record（确认蚀痕会仅为外围逐利势力）。",
    "rewards": {
      "cultivationXp": 2000000000000000,
      "clueIds": [
        "clue_xi_s05_alliance_supply_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s06_palace_side_vault",
    "mapId": "xi_m03_ancient_palace_ruins",
    "title": "XI-S06 · 古殿偏室纪年匣",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_06_road_to_lost_city"
    ],
    "requiredFlags": [
      "flag_xi_ch1_complete"
    ],
    "summary": "【XI-S06 支线勘测】启封古殿偏室纪年匣，摘抄两段早于已知灾变年代的外围观测注脚（不改写主线原证）。",
    "narrative": "抄录古殿偏室纪年匣外围年代注脚，待与海岸拓片架对照比对。",
    "rewards": {
      "cultivationXp": 2050000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s06_coastal_ash_rubbing",
    "mapId": "xi_m03_ancient_palace_ruins",
    "title": "XI-S06 · 海岸与荒原对照拓片架",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_06_road_to_lost_city"
    ],
    "requiredFlags": [
      "flag_xi_ch1_complete"
    ],
    "summary": "【XI-S06 支线勘测】比对血色海岸碑刻与余烬焦层的时间刻度注记，保留不确定性与未知留白。",
    "narrative": "完成「海岸与荒原对照拓片架」校准并记录线索 clue_xi_s06_pre_cataclysm_addendum，不提前揭露五文明全貌。",
    "rewards": {
      "cultivationXp": 2050000000000000,
      "clueIds": [
        "clue_xi_s06_pre_cataclysm_addendum"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s07_artisan_quarter_house",
    "mapId": "xi_m05_lost_sky_city",
    "title": "XI-S07 · 天城民居残院",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_01_lost_sky_city"
    ],
    "requiredFlags": [
      "flag_xi_e04_five_civilizations"
    ],
    "summary": "【XI-S07 支线勘测】探查失落天城旧民坊巷中的民居残院，查验封门封灶的撤离顺序痕迹。",
    "narrative": "确认天城民居坊巷留有分批有序封户撤离迹象，而非同一瞬间毁灭。",
    "rewards": {
      "cultivationXp": 2100000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s07_daily_jade_slip",
    "mapId": "xi_m05_lost_sky_city",
    "title": "XI-S07 · 普通修行者日常玉简",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_01_lost_sky_city"
    ],
    "requiredFlags": [
      "flag_xi_e04_five_civilizations"
    ],
    "summary": "【XI-S07 支线勘测】整理民居匣中跨越数代的普通工匠与散修日常账目玉简，还原渐进衰退断层特征。",
    "narrative": "完成日常账目玉简整理并生成线索 clue_xi_s07_sky_city_daily_life，严守不虚构五文明历史 NPC 原则。",
    "rewards": {
      "cultivationXp": 2100000000000000,
      "clueIds": [
        "clue_xi_s07_sky_city_daily_life"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s08_forging_alloy_rack",
    "mapId": "xi_m05_lost_sky_city",
    "title": "XI-S08 · 炼器文明试材架",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_02_civilization_division"
    ],
    "summary": "【XI-S08 支线勘测】查验失落天城东侧炼器文明试材架上保存完整的低温封存器胚与合金样本。",
    "narrative": "录存炼器文明独立材料稳定技术参考数据，绝不与其他四文明形成互斥。",
    "rewards": {
      "cultivationXp": 2150000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s08_tempering_inscriptions",
    "mapId": "xi_m05_lost_sky_city",
    "title": "XI-S08 · 低温封存淬火铭文",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_02_civilization_division"
    ],
    "summary": "【XI-S08 支线勘测】拓印天城炉基旁侧的低温封存淬火铭文，记录其独立结构保护工艺。",
    "narrative": "完成炼器古炉余法拓印并写入线索 clue_xi_s08_forging_preservation（不重发既有器物）。",
    "rewards": {
      "cultivationXp": 2150000000000000,
      "clueIds": [
        "clue_xi_s08_forging_preservation"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s09_weathered_stele_row",
    "mapId": "xi_m06_wordless_stele_forest",
    "title": "XI-S09 · 自然风化残碑列",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_03_wordless_stele"
    ],
    "summary": "【XI-S09 支线勘测】对比无字碑林北侧自然风化剥落碑与异常侵蚀模糊碑的断面差距。",
    "narrative": "区分自然时间风化与外围异常侵蚀两类损毁成因，保留多重史料并置记录。",
    "rewards": {
      "cultivationXp": 2200000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s09_sealed_stele_cover",
    "mapId": "xi_m06_wordless_stele_forest",
    "title": "XI-S09 · 主动封存石匣碑",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_03_wordless_stele"
    ],
    "summary": "【XI-S09 支线勘测】勘查主动加盖石匣封存的无字残碑，核验内部保留完好的非文字观测刻度。",
    "narrative": "完成三类碑面损毁比对并写入线索 clue_xi_s09_stele_damage_causes，待与宁微显式归档。",
    "rewards": {
      "cultivationXp": 2200000000000000,
      "clueIds": [
        "clue_xi_s09_stele_damage_causes"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s10_martial_stele_gallery",
    "mapId": "xi_m07_myriad_laws_ruins",
    "title": "XI-S10 · 修行文明演武碑廊",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_04_different_paths"
    ],
    "summary": "【XI-S10 可选支线勘测】于可选分支 XI-M07 万法遗墟查验修行文明注重气血道基稳固的演武碑刻。",
    "narrative": "抄录修行文明演武碑廊基础行气理念（M07 维持可选，不新增职业或境界）。",
    "rewards": {
      "cultivationXp": 2250000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s10_technique_diagram",
    "mapId": "xi_m07_myriad_laws_ruins",
    "title": "XI-S10 · 残缺行气阵图",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_04_different_paths"
    ],
    "summary": "【XI-S10 可选支线勘测】临摹万法遗墟石室内的神念稳态行气图残篇，留白缺失的高阶传承片段。",
    "narrative": "完成残缺行气图归档并写入线索 clue_xi_s10_cultivation_civ_theory，待与公输朔汇报。",
    "rewards": {
      "cultivationXp": 2250000000000000,
      "clueIds": [
        "clue_xi_s10_cultivation_civ_theory"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s11_dormant_seed_chamber",
    "mapId": "xi_m08_silent_destruction_mts",
    "title": "XI-S11 · 休眠灵种石室",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_04_different_paths"
    ],
    "summary": "【XI-S11 可选支线勘测】于可选分支 XI-M08 寂灭山脉石室测绘生命文明休眠灵种保存容器。",
    "narrative": "记录生命文明封存休眠灵种的独立生态维持手法（M08 维持可选，不修改宠物经验体系）。",
    "rewards": {
      "cultivationXp": 2300000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s11_eco_buffer_pond",
    "mapId": "xi_m08_silent_destruction_mts",
    "title": "XI-S11 · 生态缓冲古池",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_04_different_paths"
    ],
    "summary": "【XI-S11 可选支线勘测】监测寂灭山脉无人维护情况下仍保持低速自净循环的古池生态数据。",
    "narrative": "完成生态缓冲古池监测并写入线索 clue_xi_s11_life_civ_ecology，待向沈砚汇报。",
    "rewards": {
      "cultivationXp": 2300000000000000,
      "clueIds": [
        "clue_xi_s11_life_civ_ecology"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s12_five_pillars_compare",
    "mapId": "xi_m09_ancient_altar",
    "title": "XI-S12 · 五方文明石柱对照点",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_06_ancient_altar"
    ],
    "requiredFlags": [
      "flag_xi_e06_similar_anomalies"
    ],
    "summary": "【XI-S12 支线勘测】在古老祭坛五座并立石柱前比对炼器、阵法、修行、生命、观测五脉各自独立的历法与尺度标准。",
    "narrative": "证实五方文明石柱规格彼此独立，不存在统属印记。",
    "rewards": {
      "cultivationXp": 2350000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s12_exchange_ledger",
    "mapId": "xi_m09_ancient_altar",
    "title": "XI-S12 · 跨文明技术交流残账",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_06_ancient_altar"
    ],
    "requiredFlags": [
      "flag_xi_e06_similar_anomalies"
    ],
    "summary": "【XI-S12 支线勘测】核对五脉有限互借与样本比对的交流残账，进一步确认无统一组织首领。",
    "narrative": "归档交流残账并写入线索 clue_xi_s12_five_civs_independence，严守五文明独立并行边界。",
    "rewards": {
      "cultivationXp": 2350000000000000,
      "clueIds": [
        "clue_xi_s12_five_civs_independence"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s13_altar_subchamber",
    "mapId": "xi_m09_ancient_altar",
    "title": "XI-S13 · 古老祭坛地下基室",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_07_pre_war_traces"
    ],
    "requiredFlags": [
      "flag_xi_ch2_complete"
    ],
    "summary": "【XI-S13 支线勘测】核查古老祭坛地下基室中早于地表五方祭坛叠建的原始稳压阵纹。",
    "narrative": "测定地下基室阵纹年代早于已知黑暗战争时期，接着测绘基室侧面的观测缝。",
    "rewards": {
      "cultivationXp": 2400000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s13_prewar_anomaly_slit",
    "mapId": "xi_m09_ancient_altar",
    "title": "XI-S13 · 地下早纪异常观测缝",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_07_pre_war_traces"
    ],
    "requiredFlags": [
      "flag_xi_ch2_complete"
    ],
    "summary": "【XI-S13 支线勘测】读取基室侧壁早期异常观测缝记录，补充战前异常存证而不提前剧透第三篇黑暗战争详情。",
    "narrative": "完成「地下早纪异常观测缝」归档并写入线索 clue_xi_s13_altar_substructure，待向公输朔汇报。",
    "rewards": {
      "cultivationXp": 2400000000000000,
      "clueIds": [
        "clue_xi_s13_altar_substructure"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h01_diluo_footprint",
    "mapId": "xi_m01_ember_wasteland",
    "title": "XI-H01 · 余烬残堤帝落脚印拓印点",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_04_ancient_palace"
    ],
    "requiredFlags": [
      "flag_xi_e03_emperor_fall_traces"
    ],
    "summary": "【XI-H01 独立隐藏观测】余烬荒原外围残堤石面留存一道跨越漫长岁月的清晰脚印与余温早熄的无害古火焦痕（风沙过处自动绕行），可通过 grantUniqueV11EraRelic 唯一拓印 XI-DV25 帝落脚印拓片。",
    "narrative": "于外围残堤只读拓印帝落时期留痕并通过 grantUniqueV11EraRelic 唯一获取 XI-DV25（绝不补写帝落者未见于史册的生平经历，绝不开放真身挑战）。完成节点 node_xi_h01_diluo_footprint 调查并写入线索 clue_xi_h01_diluo_footprint。",
    "rewards": {
      "cultivationXp": 2200000000000000,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 4
        },
        {
          "itemId": "relic_xi_dv25_emperor_footprint_rubbing",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h01_completed"
      ],
      "clueIds": [
        "clue_xi_h01_diluo_footprint"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h02_ash_alliance_origin",
    "mapId": "xi_m01_ember_wasteland",
    "title": "XI-H02 · 拾烬盟初征旧营名册碑",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_01_enter_ember"
    ],
    "requiredFlags": [
      "flag_xi_e01_ash_alliance"
    ],
    "summary": "【XI-H02 独立隐藏观测】余烬荒原旧营石碑下埋藏着沈砚创立拾烬盟前第一次外围探索队的破损名册与『绕行勿轻触』草图（纯原创团队背景补充）。",
    "narrative": "清理旧营石碑下的初期远征名册与外围安全草图，在线完成节点 node_xi_h02_ash_alliance_origin 调查并写入线索 clue_xi_h02_first_expedition。",
    "rewards": {
      "cultivationXp": 2000000000000000,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_h02_completed"
      ],
      "clueIds": [
        "clue_xi_h02_first_expedition"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h03_ning_wei_lost_archive",
    "mapId": "xi_m02_crimson_coast",
    "title": "XI-H03 · 血色海岸礁洞青布档案匣",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_02_remnant_traces"
    ],
    "requiredFlags": [
      "flag_xi_m02_clue_done"
    ],
    "summary": "【XI-H03 独立隐藏观测】在血色海岸潮汐礁洞寻回宁微早年遗落的青布防水档案匣，内藏最初确立四层证据原则的史录手稿（纯原创人物事件）。",
    "narrative": "取回宁微早年确立『原始证词永不覆写、推论与史实分离』原则的手稿并写入线索 clue_xi_h03_ning_wei_notes。",
    "rewards": {
      "cultivationXp": 2050000000000000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_h03_completed"
      ],
      "clueIds": [
        "clue_xi_h03_ning_wei_notes"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h04_gongshu_unfinished_rig",
    "mapId": "xi_m03_ancient_palace_ruins",
    "title": "XI-H04 · 古殿侧室未闭合铜枢纽",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch1_04_ancient_palace"
    ],
    "requiredFlags": [
      "flag_xi_ch1_palace_restored"
    ],
    "summary": "【XI-H04 独立隐藏观测】古殿侧室石案摆放着公输朔多年未能闭合的古代外围只读校准机括（限游戏原创外围遗址研究）。",
    "narrative": "校准三枚错位铜枢使机括恢复外围只读方位功能，在线完成节点 node_xi_h04_gongshu_unfinished_rig 并写入线索 clue_xi_h04_gongshu_rig。",
    "rewards": {
      "cultivationXp": 2150000000000000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h04_completed"
      ],
      "clueIds": [
        "clue_xi_h04_gongshu_rig"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h05_skull_zone_remnant",
    "mapId": "xi_m05_lost_sky_city",
    "title": "XI-H05 · 天城高塔头骨禁区观测拓台",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_01_lost_sky_city"
    ],
    "requiredFlags": [
      "flag_xi_e04_five_civilizations"
    ],
    "summary": "【XI-H05 独立隐藏观测】失落天城高塔残阁封存一份与头骨禁区相关的外围观测拓片与史闻题注（传闻严格列入间接证据/推论，严禁真身挑战），并可通过 grantUniqueV11EraRelic 唯一获取 XI-DV26。",
    "narrative": "静态核验高塔残阁所存外围观测拓片并将史闻传抄列入间接证据与历史推论，通过 grantUniqueV11EraRelic 唯一获取 XI-DV26 禁区头骨观测片并写入线索 clue_xi_h05_skull_zone。",
    "rewards": {
      "cultivationXp": 2400000000000000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 4
        },
        {
          "itemId": "relic_xi_dv26_skull_zone_obs_plate",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h05_completed"
      ],
      "clueIds": [
        "clue_xi_h05_skull_zone"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h06_hunyuan_sea_log",
    "mapId": "xi_m05_lost_sky_city",
    "title": "XI-H06 · 天城观海残廊漂泊航标台",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_02_civilization_division"
    ],
    "summary": "【XI-H06 独立隐藏观测】失落天城观海残廊存有一枚记录混元仙王早年界海漫长漂泊与航向校验的古旧玉简（仅限历史航行记录，非固定队友），可通过 grantUniqueV11EraRelic 唯一获取 XI-DV27。",
    "narrative": "只读勘验观海残廊玉简航标刻度并通过 grantUniqueV11EraRelic 唯一获取 XI-DV27 界海漂泊航标，完成节点 node_xi_h06_hunyuan_sea_log 并写入线索 clue_xi_h06_hunyuan_log。",
    "rewards": {
      "cultivationXp": 2450000000000000,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 5
        },
        {
          "itemId": "relic_xi_dv27_sea_wanderer_beacon",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h06_completed"
      ],
      "clueIds": [
        "clue_xi_h06_hunyuan_log"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h07_kunpengzi_old_nest",
    "mapId": "xi_m07_myriad_laws_ruins",
    "title": "XI-H07 · 万法高崖阴阳羽纹旧巢壁",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_04_different_paths"
    ],
    "summary": "【XI-H07 独立隐藏观测】可选分支万法遗墟高崖残巢石壁留存鲲鹏子追寻一脉旧源的阴阳羽纹刻痕（不解除鲲鹏五阶封印，不设固定队友），可通过 grantUniqueV11EraRelic 唯一获取 XI-DV28。",
    "narrative": "于可选区域万法高崖勘查阴阳羽纹石刻并通过 grantUniqueV11EraRelic 唯一获取 XI-DV28 鲲鹏旧巢记录石，写入线索 clue_xi_h07_kunpengzi_nest。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 5
        },
        {
          "itemId": "relic_xi_dv28_kunpeng_nest_stone",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h07_completed"
      ],
      "clueIds": [
        "clue_xi_h07_kunpengzi_nest"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h08_bird_elder_memory",
    "mapId": "xi_m06_wordless_stele_forest",
    "title": "XI-H08 · 无字碑林失忆者口述断碑",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_03_wordless_stele"
    ],
    "summary": "【XI-H08 独立隐藏观测】无字碑林偏僻断碑下封存着与鸟爷特征相符的语焉不详口述残篇（保持未详身份完全留白），可通过 grantUniqueV11EraRelic 唯一获取 XI-DV29。",
    "narrative": "核对断碑下错位纪年的失忆口述残篇并通过 grantUniqueV11EraRelic 唯一获取 XI-DV29 失忆者残篇，写入线索 clue_xi_h08_bird_elder_fragment。",
    "rewards": {
      "cultivationXp": 2500000000000000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        },
        {
          "itemId": "relic_xi_dv29_amnesiac_fragment",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h08_completed"
      ],
      "clueIds": [
        "clue_xi_h08_bird_elder_fragment"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h09_immortal_gold_origin",
    "mapId": "xi_m05_lost_sky_city",
    "title": "XI-H09 · 天城古器台仙金年代鉴录",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_05_lost_contact"
    ],
    "summary": "【XI-H09 独立隐藏观测】失落天城古器鉴定台夹层封存着记载仙金道人相关仙金遗物特征的旧录（仅限鉴证研究，严禁真身挑战），可通过 grantUniqueV11EraRelic 唯一获取 XI-DV30。",
    "narrative": "验证千年不锈的鉴定台金属夹层旧录并通过 grantUniqueV11EraRelic 唯一获取 XI-DV30 仙金年代鉴定盘，写入线索 clue_xi_h09_immortal_gold_record。",
    "rewards": {
      "cultivationXp": 2550000000000000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 5
        },
        {
          "itemId": "relic_xi_dv30_immortal_gold_disk",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_h09_completed"
      ],
      "clueIds": [
        "clue_xi_h09_immortal_gold_record"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h10_five_civ_parallel_study",
    "mapId": "xi_m09_ancient_altar",
    "title": "XI-H10 · 古老祭坛五脉独立石龛",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch2_06_ancient_altar"
    ],
    "requiredFlags": [
      "flag_xi_e06_similar_anomalies"
    ],
    "summary": "【XI-H10 独立隐藏观测】古老祭坛外廊等距排列的五座石龛各自封存由炼器、阵法、修行、生命、观测留下的外围异常并行研究摘要（无主次从属）。",
    "narrative": "查阅五座独立石龛内彼此并行的保守研究摘要并写入线索 clue_xi_h10_five_civ_parallel（绝不合并为统一组织或要求全恢复）。",
    "rewards": {
      "cultivationXp": 2600000000000000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_h10_completed"
      ],
      "clueIds": [
        "clue_xi_h10_five_civ_parallel"
      ]
    },
    "modId": "perfect_zhetian"
  },
  // =========================================================================
  // Stage XI-17-P2-F3-C3: 第五篇 15 个支线节点 + 7 个隐藏节点（含 DV35、DV36）= 22 个节点
  // =========================================================================
  {
    "id": "node_xi_s27_aux_mirror_tower_1",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S27 · 备用辅镜塔一号",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "summary": "【XI-S27 支线勘测】检修第一座外围备用辅镜塔，比对其与 M16 主阵只读读档接口的一致性，确认无任何深域通道机制。",
    "narrative": "记录备用辅镜塔一号的外围校准参数，严禁借此修改任何主线前提或无名投影战斗数值。",
    "rewards": {
      "cultivationXp": 3400000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s27_aux_mirror_tower_2",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S27 · 备用辅镜塔二号",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "summary": "【XI-S27 支线勘测】校验第二座外围备用辅镜塔长基线分担负荷，确认其仅服务外围只读校准。",
    "narrative": "测录备用辅镜塔二号的只读分担结构，证实古代观测体系刻意采用多层外围冗余设计。",
    "rewards": {
      "cultivationXp": 3400000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s27_aux_mirror_tower_3",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S27 · 备用辅镜塔三号",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "summary": "【XI-S27 支线勘测】封存第三座备用辅镜塔的残存校准日志，并标注停摆前最终全网校准记录已缺失。",
    "narrative": "完成三座备用辅镜塔汇总勘察，生成线索 clue_xi_s27_aux_mirror_network（不提前产出任何高原坐标）。",
    "rewards": {
      "cultivationXp": 3400000000000000,
      "clueIds": [
        "clue_xi_s27_aux_mirror_network"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s28_crystal_plate_1",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S28 · 中断记录晶板·甲",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_02_gather_history"
    ],
    "requiredFlags": [
      "flag_xi_e13_grand_history_audit"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minNormalExplorationRounds": 2
    },
    "summary": "【XI-S28 支线勘测】须在 M16 累计至少 2 轮有效常规探索后定位第一枚中断前夕封存记录晶板。",
    "narrative": "清理晶板·甲外层浮灰并保留残缺时间戳，严禁虚构单一袭击者名号。",
    "rewards": {
      "cultivationXp": 3500000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s28_crystal_plate_2",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S28 · 中断记录晶板·乙",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_02_gather_history"
    ],
    "requiredFlags": [
      "flag_xi_e13_grand_history_audit"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minNormalExplorationRounds": 2
    },
    "summary": "【XI-S28 支线勘测】校对晶板·乙与晶板·甲之间的封存时间间隔，揭示外围作业系分批停摆。",
    "narrative": "拓录晶板·乙时间戳与班次序号，与宁微待校的第三枚晶板互参。",
    "rewards": {
      "cultivationXp": 3500000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s28_crystal_plate_3",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S28 · 中断记录晶板·丙",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_02_gather_history"
    ],
    "requiredFlags": [
      "flag_xi_e13_grand_history_audit"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minNormalExplorationRounds": 2
    },
    "summary": "【XI-S28 支线勘测】完成三枚中断记录晶板时间戳总核对，生成线索 clue_xi_s28_last_sealed_plates。",
    "narrative": "确认古代调查中断非单一瞬间全面覆灭，并如实保留未封存草稿是否存在的未知空白。",
    "rewards": {
      "cultivationXp": 3500000000000000,
      "clueIds": [
        "clue_xi_s28_last_sealed_plates"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s29_silent_zone_a",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S29 · 外围静默带·甲区界标",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_01_reach_echo_land"
    ],
    "requiredFlags": [
      "flag_xi_ch5_01_done"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minMapExplorationPct": 30
    },
    "summary": "【XI-S29 支线勘测】M16 探索度达到 30% 以上可进入外围静默带甲区界标，读数连续归零。",
    "narrative": "测绘静默带甲区界标清晰刻文，严守 M16 与 M17 受限参照边界之内。",
    "rewards": {
      "cultivationXp": 3600000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s29_silent_zone_b",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S29 · 外围静默带·乙区缓冲桩",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_01_reach_echo_land"
    ],
    "requiredFlags": [
      "flag_xi_ch5_01_done"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minMapExplorationPct": 30
    },
    "summary": "【XI-S29 支线勘测】检验乙区缓冲桩隔绝读数，定位其恰位于 M16 与 M17 参照界线间。",
    "narrative": "核对乙区缓冲桩稳定读数，确认此带系前人预留之外围安全缓冲区。",
    "rewards": {
      "cultivationXp": 3600000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s29_silent_zone_c",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S29 · 外围静默带·丙区界外止步碑",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_01_reach_echo_land"
    ],
    "requiredFlags": [
      "flag_xi_ch5_01_done"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minMapExplorationPct": 30
    },
    "summary": "【XI-S29 支线勘测】在丙区界外止步碑止步封档，绝不探入缓冲区外侧深层封印，写入线索 clue_xi_s29_outer_silent_buffer。",
    "narrative": "完成外围静默缓冲区测绘并止步界碑之内，保持外侧深层机制严格不可探知。",
    "rewards": {
      "cultivationXp": 3600000000000000,
      "clueIds": [
        "clue_xi_s29_outer_silent_buffer"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s30_abandoned_scar_crate",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S30 · 蚀痕会溃散遗弃箱",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_05_interrupted_survey",
      "q_v11_s25_ferry_sealed_manifest"
    ],
    "requiredFlags": [
      "flag_xi_s25_completed"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minMapExplorationPct": 25
    },
    "summary": "【XI-S30 跨篇可选支线】已领取 XI-S25 且 M16 探索度达 25% 后，清点蚀痕会溃散前夕仓促遗弃的外围封存调查箱。",
    "narrative": "开箱核查外围盗掘账本，印证蚀痕会已彻底丧失在 M16 的有组织活动能力。",
    "rewards": {
      "cultivationXp": 3700000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s30_dismantled_ward",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S30 · 拆除的简易警戒阵",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_05_interrupted_survey",
      "q_v11_s25_ferry_sealed_manifest"
    ],
    "requiredFlags": [
      "flag_xi_s25_completed"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minMapExplorationPct": 25
    },
    "summary": "【XI-S30 跨篇可选支线】拆除蚀痕会最后遗留的简易警戒阵残骸并写入线索 clue_xi_s30_scar_cult_dissolution。",
    "narrative": "正式收束蚀痕会原创外围对立势力线（绝非诡异高原附属组织）。",
    "rewards": {
      "cultivationXp": 3700000000000000,
      "clueIds": [
        "clue_xi_s30_scar_cult_dissolution"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s31_five_civ_sample_dock",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S31 · 五文明外围样本校验台",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "summary": "【XI-S31 支线勘测】在 M16 校验台并列检视炼器、阵法、修行、生命、观测五脉独立外围样本的协同参数。",
    "narrative": "确认五脉样本在抗蚀与观测校准上互有增益，而底层体系保持各自独立。",
    "rewards": {
      "cultivationXp": 3800000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s31_convergence_record",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S31 · 五脉并行终章汇总卷",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "summary": "【XI-S31 支线勘测】汇总五脉在终章调查中的并行参照价值并写入线索 clue_xi_s31_five_civ_parallel_epilogue。",
    "narrative": "归档《五脉并行终章汇总卷》，不将五文明合并为统一组织，亦不伪造完整传承全貌。",
    "rewards": {
      "cultivationXp": 3800000000000000,
      "clueIds": [
        "clue_xi_s31_five_civ_parallel_epilogue"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s32_outpost_beacon",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S32 · 拾烬盟外围永久守望灯桩",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_08_source_coordinates"
    ],
    "requiredFlags": [
      "flag_xi_e16_plateau_coords_manifested"
    ],
    "summary": "【XI-S32 终章余韵】坐标显现后于 M16 外围立起拾烬盟长期守望灯桩，切换观测中枢至低功耗长期守望模式。",
    "narrative": "严格守在外围界桩内侧设立哨站，绝不开放诡异高原或解除任何深层封印。",
    "rewards": {
      "cultivationXp": 4000000000000000
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_s32_final_archive_seal",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-S32 · 总考正本外围封存石龛",
    "category": "side",
    "actionType": "combat_clear",
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_08_source_coordinates"
    ],
    "requiredFlags": [
      "flag_xi_e16_plateau_coords_manifested"
    ],
    "summary": "【XI-S32 终章余韵】将第十一卷外围总考正本封存入哨站石龛并写入线索 clue_xi_s32_ash_alliance_watch。",
    "narrative": "封存外围总考正本与坐标记录，保留高原内部情形留待未来篇章。",
    "rewards": {
      "cultivationXp": 4000000000000000,
      "clueIds": [
        "clue_xi_s32_ash_alliance_watch"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h25_shen_yan_final_survey",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-H25 · 沈砚：最后一次外围勘察",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_06_unpassable_boundary"
    ],
    "requiredFlags": [
      "flag_xi_m17_boundary_confirmed"
    ],
    "summary": "【XI-H25 独立隐藏观测】沈砚沿 M16 全部外围安全界桩完成最后一次巡查，绘就覆盖 M01 至 M16 的拾烬盟总勘测图（XI-DV35），严格止步于 M17 不可越界红线外。",
    "narrative": "协助沈砚核对全卷十六张正式外围地图探索线，通过 grantUniqueV11EraRelic 唯一获取 XI-DV35 并写入线索 clue_xi_h25_shen_yan_survey。",
    "rewards": {
      "cultivationXp": 3600000000000000,
      "items": [
        {
          "itemId": "relic_xi_dv35_ash_alliance_master_map",
          "count": 1
        },
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 6
        }
      ],
      "plotFlags": [
        "flag_xi_h25_completed"
      ],
      "clueIds": [
        "clue_xi_h25_shen_yan_survey"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h26_ning_wei_master_archive",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-H26 · 宁微：上苍外围历史总考",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_02_gather_history"
    ],
    "requiredFlags": [
      "flag_xi_e13_grand_history_audit"
    ],
    "summary": "【XI-H26 独立隐藏观测】宁微在 M16 史录静室将五篇全部原始证词、修订批注与未解问题按四层证据法装订成《上苍外围总观测记录》（XI-DV36）。",
    "narrative": "复核总录零删改架构并通过 grantUniqueV11EraRelic 唯一获取 XI-DV36，完成节点并写入线索 clue_xi_h26_ning_wei_master。",
    "rewards": {
      "cultivationXp": 3600000000000000,
      "items": [
        {
          "itemId": "relic_xi_dv36_above_periphery_archive",
          "count": 1
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_h26_completed"
      ],
      "clueIds": [
        "clue_xi_h26_ning_wei_master"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h27_gongshu_final_overhaul",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-H27 · 公输朔：观测中枢的最后修复",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "summary": "【XI-H27 独立隐藏观测】公输朔在 M16 观测主阵底层刻下长期低功耗维护铭文，并锁死全部越界高危接口与废弃阵眼。",
    "narrative": "检验四座外围观测设施安全熔断阈值并写入线索 clue_xi_h27_gongshu_overhaul，绝不触碰终极封印。",
    "rewards": {
      "cultivationXp": 3500000000000000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 6
        }
      ],
      "plotFlags": [
        "flag_xi_h27_completed"
      ],
      "clueIds": [
        "clue_xi_h27_gongshu_overhaul"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h28_scar_cult_last_deal",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-H28 · 蚀痕会：最后的交易",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_05_interrupted_survey"
    ],
    "requiredFlags": [
      "flag_xi_ch5_interrupted_investigation"
    ],
    "summary": "【XI-H28 独立隐藏观测】M16 边缘废帐留存蚀痕会残余头目临散前互相倒卖伪造「高原秘图」的字据，彻底打破其掌控源头情报之虚言。",
    "narrative": "封存矛盾伪图字据并写入线索 clue_xi_h28_scar_last_deal，不与 XI-S30 互相强制锁死。",
    "rewards": {
      "cultivationXp": 3500000000000000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_h28_completed"
      ],
      "clueIds": [
        "clue_xi_h28_scar_last_deal"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h46_ancestor_refraction_08",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-H46 · 诡异始祖相关外围折射记录·第8席（档案编号）",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minMapExplorationPct": 40
    },
    "summary": "【XI-H46 独立隐藏观测】M16 主阵长曝光扫描（需探索度 >= 40%）捕获一段与诡异始祖相关的外围异常折射记录（档案编号第8席，不确认境界层级与具体身份，不出现本体）。",
    "narrative": "收录只读寂灭回响外围波形并写入线索 clue_xi_h46_ancestor_refraction_08（第8席仅为归档流水号，不代表排名或势力序列）。",
    "rewards": {
      "cultivationXp": 3800000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 1
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h46_completed"
      ],
      "clueIds": [
        "clue_xi_h46_ancestor_refraction_08"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h47_ancestor_refraction_09",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-H47 · 诡异始祖相关外围折射记录·第9席（档案编号）",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minNormalExplorationRounds": 2
    },
    "summary": "【XI-H47 独立隐藏观测】M16 副档案室（需累计常规探索 >= 2 轮）复原加密外围观测片，属与诡异始祖相关的外围异常折射记录（档案编号第9席，不确认境界层级与具体身份）。",
    "narrative": "录入极远偏角外围折影摘要并写入线索 clue_xi_h47_ancestor_refraction_09（第9席仅为归档流水号，绝不与其他隐藏事件互锁）。",
    "rewards": {
      "cultivationXp": 3800000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 1
        },
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_h47_completed"
      ],
      "clueIds": [
        "clue_xi_h47_ancestor_refraction_09"
      ]
    },
    "modId": "perfect_zhetian"
  },
  {
    "id": "node_xi_h48_ancestor_refraction_10",
    "mapId": "xi_m16_source_echo_land",
    "title": "XI-H48 · 诡异始祖相关外围折射记录·第10席（档案编号）",
    "category": "hidden",
    "actionType": "combat_clear",
    "requireMapABComplete": false,
    "minRealmIndex": 27,
    "requiredQuestsClaimed": [
      "q_v11_ch5_08_source_coordinates"
    ],
    "requiredFlags": [
      "flag_xi_e16_plateau_coords_manifested"
    ],
    "summary": "【XI-H48 独立隐藏观测】Ch5-08 坐标显现并领取后，终章守望阵列补录第十份与诡异始祖相关的外围异常折射记录（档案编号第10席，只读归档，不出现本体、不开放高原）。",
    "narrative": "补录外围频谱摘要并写入线索 clue_xi_h48_ancestor_refraction_10（第10席仅为流水编号，亦不代表已掌握高原完整真相）。",
    "rewards": {
      "cultivationXp": 4000000000000000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 2
        },
        {
          "itemId": "pill_v11_clear_source_dew",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_h48_completed"
      ],
      "clueIds": [
        "clue_xi_h48_ancestor_refraction_10"
      ]
    },
    "modId": "perfect_zhetian"
  }
];

export const VOLUME11_NODES: ExplorationNodeDefinition[] = RAW_VOLUME11_NODES.map((node) => {
  if (node.repeatable || node.category === 'repeatable') return node;
  const scaledXp =
    typeof node.rewards.cultivationXp === 'number' && node.rewards.cultivationXp > 0
      ? Math.max(1e12, Math.round(node.rewards.cultivationXp * 0.1))
      : node.rewards.cultivationXp;
  return {
    ...node,
    rewards: {
      ...node.rewards,
      cultivationXp: scaledXp,
      randomStatBonusPct: 0.01,
    },
  };
});

export const VOLUME11_HISTORICAL_CLUES: HistoricalClueDefinition[] = [
  {
    id: 'clue_xi_m01_ember_cataclysm',
    title: '余烬荒原灾变遗留记录',
    mapId: 'xi_m01_ember_wasteland',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '余烬荒原焦土底下夹杂着干涸的旧世刻纹与滞涩灰雾，似与近代大战并不处于同一年代层面。',
    discoveryText:
      '【原始证据】断崖下残碑底座呈干涸古化裂纹，与表层大战灼烧焦土呈明显分层；外沿存在持续改变地脉灵气的灰雾滞流。【初步解释】表层焦土确属近代大战遗留，但下层刻纹风化年代显著更早（不可删除原始记录）。',
    originalEvidence:
      '断崖下残碑底座呈干涸古化裂纹，与表层大战灼烧焦土呈明显分层；外沿存在持续改变地脉灵气的灰雾滞流。',
    initialInterpretation: '表层焦土确属近代大战遗留，但下层刻纹风化年代显著更早，初步推断大战前便已有旧世建筑与异变。',
    confidenceLevel: '中（高实证·低定因）',
    unresolvedQuestions: ['下层焦层究竟属于哪一失落纪元？', '灰雾滞流是自然灵脉枯竭还是外力残留？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m01_ember',
    rewardCultivationXp: 5e14,
  },
  {
    id: 'clue_xi_m02_crimson_env',
    title: '血色海岸异常环境记录',
    mapId: 'xi_m02_crimson_coast',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '赤红海水拍击断崖却无半点涛声，岸边残碑历法刻痕与荒原焦层冷热相反、纪元错位。',
    discoveryText:
      '【原始证据】赤红海潮拍岸无声，灵气呈阴冷滞留之相；岸边残碑历法刻痕与荒原焦层截然不同，且礁石间散落带百工铭记的沉船残片。【初步解释】海岸异象与余烬荒原历法年代错位，不能草率归为同一场战争波及。',
    originalEvidence:
      '赤红海潮拍岸无声，灵气呈阴冷滞留之相；岸边残碑历法刻痕与荒原焦层截然不同，且礁石间散落带百工铭记的沉船残片。',
    initialInterpretation: '海岸异象虽同属环境异常，但脉络、温度与历法年代均与余烬荒原错位，不可归为一役余波。',
    confidenceLevel: '中（跨图对照已实证）',
    unresolvedQuestions: ['沉船百工铭记源自何方城池？', '赤潮为何终年滞留而不向荒原扩散？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m02_crimson',
    rewardCultivationXp: 6e14,
  },
  {
    id: 'clue_xi_m04_spatial_anomaly',
    title: '断界石原空间异常记录',
    mapId: 'xi_m04_fractured_stone_plain',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '海天交界处显现折断天光与方位尺规的静默空间裂隙（可于海岸远望台初测，或入断界石原实地详录）。',
    discoveryText:
      '【原始证据】浮空巨石间出现无声静默裂隙，折断天光与方位尺规；不具备毒雾侵蚀特征，但强行抽灵会触发空间反噬。【初步解释】确认上苍外围至少存在「环境」与「空间」两类截然不同的异常形态，处置不可一概硬冲。',
    originalEvidence:
      '浮空巨石间出现无声静默裂隙，折断天光与方位尺规；不具备毒雾侵蚀特征，但强行抽灵会触发空间反噬。',
    initialInterpretation: '确认上苍外围至少存在环境与空间两类异常，处置应按五策略分门施为。',
    confidenceLevel: '中（远距初测）→ 高（实地详录）',
    unresolvedQuestions: ['空间断界是由古阵崩毁所致，还是更深层界壁撕裂的外围余波？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m04_spatial',
    rewardCultivationXp: 7e14,
  },
  {
    id: 'clue_xi_m03_palace_dilu',
    title: '古殿观测设施及帝落时代相关痕迹',
    mapId: 'xi_m03_ancient_palace_ruins',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '半埋古殿内置防雾禁制与早于大战的测脉铜仪，石阶旁更隐约留有合乎帝落气息的灰白火痕。',
    discoveryText:
      '【原始证据】殿内保存防雾隔绝禁制与精密测脉铜仪，铸纹年代早于近代大战；正厅石阶留有一道极淡足印与灰白火痕，气息隐约契合帝落时代；稳定后的铜仪指针稳定指向西北巨城。【定性留白】此殿乃游戏原创外围观测遗址（非接引古殿本体），帝落遗痕仅代表外围历史记录。',
    originalEvidence:
      '殿内保存防雾隔绝禁制与精密测脉铜仪，铸纹年代早于近代大战；正厅石阶留有一道极淡足印与灰白火痕，气息隐约契合帝落时代；稳定后指针指向西北巨城。',
    initialInterpretation: '此殿为原创外围观测遗址（非接引古殿本体），建于大战前；阶前遗痕提示帝落时代曾有强者途经外围，推论保持留白。',
    confidenceLevel: '高（设施实物校验通过）；低（帝落推论留白）',
    unresolvedQuestions: ['建殿的古代观测者隶属哪一文明？', '他们长期观测西北方向与高天究竟在警戒什么？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m03_palace',
    rewardCultivationXp: 9e14,
  },
  // === 第二篇《失落的文明》8 组永久历史线索 ===
  {
    id: 'clue_xi_m05_sky_city_multi_civ',
    title: '失落天城多文明遗构初录',
    mapId: 'xi_m05_lost_sky_city',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '天城同城并立着五类度量完全相异的古遗构，且各区设施停转年代存在明显落差。',
    discoveryText:
      '【原始证据】天城内炼器残炉、稳空阵柱、演武古台、枯荣药圃与观星残塔尺规度量各不相同，风化停转层位亦不在同一纪元。【初步解释】失落天城承载五类不同文明技术遗产，但并无证据表明其源自单一统一政权。',
    originalEvidence:
      '天城内炼器残炉、稳空阵柱、演武古台、枯荣药圃与观星残塔尺规度量各不相同，风化停转层位亦不在同一纪元。',
    initialInterpretation: '天城是五种失落技术交错停驻的旧港，不可草率合并为单一古代文明。',
    confidenceLevel: '高（实物并存已核实）',
    unresolvedQuestions: ['五类文明最初因何先后在失落天城汇集？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m05_multi_civ',
    rewardCultivationXp: 1.0e15,
  },
  {
    id: 'clue_xi_m05_five_civ_division',
    title: '五脉技术分野与停转落差档案',
    mapId: 'xi_m05_lost_sky_city',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '炼器重器骨、阵法重封存、修行重演武、生命重生态、观测重留史，五条知识索引相互独立、绝不互斥。',
    discoveryText:
      '【原始证据】分项勘测确认天城内百工残炉呈现封存滞留异常，与五脉各自独立的技术结构完全隔离。【初步解释】五大文明是五种相互独立且平行发展的古代知识体系，并不构成互斥派系或统一宗门。',
    originalEvidence:
      '分项勘测确认天城内百工残炉呈现封存滞留异常，与五脉各自独立的技术结构完全隔离。',
    initialInterpretation: '五文明研究索引互相独立，一条未完成时绝不阻断其余四脉或主线。',
    confidenceLevel: '高（分类结构清晰）',
    unresolvedQuestions: ['为何各脉均呈现出各自擅长的边界与局限？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m05_division',
    rewardCultivationXp: 1.1e15,
  },
  {
    id: 'clue_xi_m06_wordless_records',
    title: '无字碑林非文字刻录考证',
    mapId: 'xi_m06_wordless_stele_forest',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '光洁无字的巨碑实则借阵纹折射、器距记年与空间投影保存古史，其记录中断亦有多种可能。',
    discoveryText:
      '【原始证据】碑林借助频谱校对石盘显露出阵纹、排列与空间投影三类非文字记载；其中断文回响碑既有封存痕亦有历法失传缺口。【初步解释】记录形式不同不代表所记对象相同，记录中断也不能直接断定遭单一势力刻意抹除。',
    originalEvidence:
      '碑林借助频谱校对石盘显露出阵纹、排列与空间投影三类非文字记载；其中断文回响碑既有封存痕亦有历法失传缺口。',
    initialInterpretation: '非文字记载映出相近异常读数，但在更多实证前只能记为「表现相近」，严禁妄断同源。',
    confidenceLevel: '中（形式已辨，对象待证）',
    unresolvedQuestions: ['中断的历法年代是否可借其他遗址重新补齐？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m06_wordless',
    rewardCultivationXp: 1.2e15,
  },
  {
    id: 'clue_xi_ch2_cultivation_path',
    title: '修行文明演武道统残录',
    mapId: 'xi_m07_myriad_laws_ruins',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '记录修行文明追求自身破境的演武残档（于天城残卷馆可得简录，入可选万法遗墟可得实地详录）。',
    discoveryText:
      '【原始证据】演武古台与天城残卷馆均保存修行文明破境试炼与漂泊古修踪迹，绝不突破既定境界梯阶上限。【初步解释】修行文明虽在单兵破境上造诣极深，依然未能独立化解全境异变衰退。',
    originalEvidence:
      '演武古台与天城残卷馆均保存修行文明破境试炼与漂泊古修踪迹，绝不突破既定境界梯阶上限。',
    initialInterpretation: '修行道路自有高妙之处亦有边界，主线支持 M05 简录或 M07 实地详录双路径。',
    confidenceLevel: '中（简录）→ 高（M07实地详录）',
    unresolvedQuestions: ['高阶演化道路为何未在后续大战中延续？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_ch2_cultivation_evid',
    rewardCultivationXp: 1.3e15,
  },
  {
    id: 'clue_xi_ch2_life_path',
    title: '生命文明生态维持遗存考',
    mapId: 'xi_m08_silent_destruction_mts',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '记录生命文明试图抵抗衰退凋零的技术遗稿（碑林枯荣刻可得简录，寂灭山脉可得实地详录）。',
    discoveryText:
      '【原始证据】寂灭山脉生命旧所温养槽与碑林枯荣残刻同时留下以生态延续对抗枯竭的试验样本。【初步解释】生命文明长于生机维系，面对深层异常生物异化仍显捉襟见肘。',
    originalEvidence:
      '寂灭山脉生命旧所温养槽与碑林枯荣残刻同时留下以生态延续对抗枯竭的试验样本。',
    initialInterpretation: '生命一脉亦只是一条独立古道，主线支持 M06 简录或 M08 实地详录双路径。',
    confidenceLevel: '中（简录）→ 高（M08实地详录）',
    unresolvedQuestions: ['凋零瞬化的触发诱因究属外力还是生态失衡？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_ch2_life_evid',
    rewardCultivationXp: 1.3e15,
  },
  {
    id: 'clue_xi_m06_civilization_gap',
    title: '五文明断层与非同步衰退年表',
    mapId: 'xi_m06_wordless_stele_forest',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '五脉文明的衰落与断联相隔漫长岁月，当一脉早已停转时，另一脉设施仍曾空转许久。',
    discoveryText:
      '【原始证据】天城孤立空转设施与碑林中断年代彼此错落不止一个纪元，且彼此联络早长期断断续续。【初步解释】文明断层并非同一时间、同一事件造成的统一崩毁，亦缺乏统一指挥机构存在过的实证。',
    originalEvidence:
      '天城孤立空转设施与碑林中断年代彼此错落不止一个纪元，且彼此联络早长期断断续续。',
    initialInterpretation: '五大文明彼此隔绝各自衰退，唯独几条末期线索同时指涉古老祭坛。',
    confidenceLevel: '中（断层实证，原因未明）',
    unresolvedQuestions: ['彼此长期失联的五脉，为何都在临末转向了古老祭坛方向？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m06_civ_gap',
    rewardCultivationXp: 1.4e15,
  },
  {
    id: 'clue_xi_m09_altar_convergence',
    title: '古老祭坛多文明技术交汇实录',
    mapId: 'xi_m09_ancient_altar',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '五方祭台接缝显露不同时代接续添筑的痕迹，交汇事实明确但交汇目的依然未知。',
    discoveryText:
      '【原始证据】五方祭坛台基为阵法稳空、嵌槽属百工秘金、中枢保留观测刻度，接缝年代各异；共振异常呈现因果类共鸣。【初步解释】多文明技术曾在祭坛产生历史交汇，但绝不证明五大文明曾合为一统。',
    originalEvidence:
      '五方祭坛台基为阵法稳空、嵌槽属百工秘金、中枢保留观测刻度，接缝年代各异；共振异常呈现因果类共鸣。',
    initialInterpretation: '交汇不等于统一组织；跨文明相似异常虽被归档，来源仍待更多实证。',
    confidenceLevel: '高（技术交汇已证；统一组织否定）',
    unresolvedQuestions: ['先后在古坛接续添筑的各方，各自究竟在测定或回避什么？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m09_altar',
    rewardCultivationXp: 1.5e15,
  },
  {
    id: 'clue_xi_m09_pre_war_anomaly',
    title: '早于已知战争的祭坛底层异常记',
    mapId: 'xi_m09_ancient_altar',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '祭坛最底层石基的异常刻痕年代显著早于已知黑暗战争，将线索指向下一层断天古战场。',
    discoveryText:
      '【原始证据】五方祭坛底层基石采得的异常刻痕，其风化与灵脉衰减刻度显著早于已知黑暗大战，而外环指碑稳指断天古战场方向。【初步解释】已知战争解释不了全部异常，但时间在先并不等于互为因果。',
    originalEvidence:
      '五方祭坛底层基石采得的异常刻痕，其风化与灵脉衰减刻度显著早于已知黑暗大战，而外环指碑稳指断天古战场方向。',
    initialInterpretation: '更早的异常与后来的黑暗战争存在何种联系，须留待第三篇实地勘测断天古战场方能厘清。',
    confidenceLevel: '中（先于战争已证；因果与源头留白）',
    unresolvedQuestions: ['早于战争的异常是否牵动了后续古战场的多纪元大战？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m09_pre_war',
    rewardCultivationXp: 1.6e15,
  },
  // === 第三篇《黑暗战争的另一面》8 组永久历史线索 ===
  {
    id: 'clue_xi_m10_frontline_scale',
    title: '断天古战场阵线地貌实录',
    mapId: 'xi_m10_broken_heaven_battlefield',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '断戟凝霜、残阵叠压万里，确认断天古战场确曾爆发撼动纪元的绝世大战。',
    discoveryText:
      '【原始证据】断天古战场外围残破阵线层层叠压，焦土与塌陷天幕痕迹规模浩大，与零星余烬荒原截然不同。【初步解释】大规模战争事实确凿无疑，但战场底层地层特征尚不能急于以同一场战事一言概之。',
    originalEvidence:
      '断天古战场外围残破阵线层层叠压，焦土与塌陷天幕痕迹规模浩大，与零星余烬荒原截然不同。',
    initialInterpretation: '战争规模确凿，然必须保留各层地貌与阵线年代的细致区分。',
    confidenceLevel: '高（战场实体规模确凿）',
    unresolvedQuestions: ['叠压残阵究竟记录了哪几代战局？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m10_frontline',
    rewardCultivationXp: 1.8e15,
  },
  {
    id: 'clue_xi_m10_war_records',
    title: '古战场残存铭文与战记汇录',
    mapId: 'xi_m10_broken_heaven_battlefield',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '南北断碑铭文记载彼此矛盾，同一高地竟同时留着界海动乱与更早纪元的战史编号。',
    discoveryText:
      '【原始证据】同一高地北面战碑铭刻界海大动乱时期惨烈死守，南面断碑却刻着更古老的纪元号与相异阵向。【初步解释】黑暗战争真实发生，但后世文献误将数场不同时期的战乱混为一谈；矛盾原证原样封存，严禁替古人强行圆谎。',
    originalEvidence:
      '同一高地北面战碑铭刻界海大动乱时期惨烈死守，南面断碑却刻着更古老的纪元号与相异阵向。',
    initialInterpretation: '多源战记存在显着年代冲突，只能并置留档而不得强行合写为单一战史。',
    confidenceLevel: '中（多源记载存在矛盾）',
    unresolvedQuestions: ['后世究竟何时起将几段不同时期的战事混淆为一笔账？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m10_records',
    rewardCultivationXp: 2.0e15,
  },
  {
    id: 'clue_xi_ch3_dark_erosion',
    title: '黑暗侵蚀与界海黑雾样本记',
    mapId: 'xi_m10_broken_heaven_battlefield',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '战场焦黑阵壕涌动带有腐蚀污化气机的黑雾（M10可得初证，可选入M11黑雾边境获详录修订）。',
    discoveryText:
      '【原始证据】古战场焦黑阵壕内残留浓郁黑雾，呈现明显的腐蚀与污化气机；然在特定石柱边缘骤然止步，并未囊括所有异变。【初步解释】黑暗侵蚀确有其事，但决非天地间唯一一种异变，更不可将其强行套用于非黑暗异常之上。',
    originalEvidence:
      '古战场焦黑阵壕内残留浓郁黑雾，呈现明显的腐蚀与污化气机；然在特定石柱边缘骤然止步，并未囊括所有异变。',
    initialInterpretation: '确立「黑暗侵蚀」与「非黑暗异常」二者的严格物理区别，主线支持 M10 初证或 M11 详录。',
    confidenceLevel: '中（M10初证）→ 高（M11详录）',
    unresolvedQuestions: ['黑雾侵蚀与早于战争的静默异变在机制上有无先后交集？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_ch3_dark_erosion_evid',
    rewardCultivationXp: 2.1e15,
  },
  {
    id: 'clue_xi_ch3_war_remains',
    title: '古兵遗骸三类断代分类考',
    mapId: 'xi_m10_broken_heaven_battlefield',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '经校验台氧化层断代，遗骸明确区分为战争产物、未定代遗物与早于战争的异常遗留（M12可选详录）。',
    discoveryText:
      '【原始证据】校验台实测遗兵氧化层：上层属黑暗动乱遗兵，中层年代暂未可定，下层镇界残片铸造年代竟早于已知黑暗战争半个纪元以上；外围亦留有柳神、小塔当年血战羽帝余韵。【初步解释】必须三分归档而不可混为一谈，更不可因遗骸众多而重编原著战役。',
    originalEvidence:
      '校验台实测遗兵氧化层：上层属黑暗动乱遗兵，中层年代暂未可定，下层镇界残片铸造年代竟早于已知黑暗战争半个纪元以上；外围亦留有柳神、小塔当年血战羽帝余韵。',
    initialInterpretation: '古兵断代清晰证实部分衰退与遗留早于已知战争，主线支持 M10 初证或 M12 详录。',
    confidenceLevel: '中（M10初证）→ 高（M12详录）',
    unresolvedQuestions: ['早于黑暗战争半个纪元的镇界残片当年究竟用于镇压何物？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_ch3_war_remains_evid',
    rewardCultivationXp: 2.2e15,
  },
  {
    id: 'clue_xi_m10_multi_era_strata',
    title: '跨纪元战层叠加年代证据',
    mapId: 'xi_m10_broken_heaven_battlefield',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '焦土表层是黑血灼痕，底下三尺却压着另一套风化年代完全不同的断代碎岩。',
    discoveryText:
      '【原始证据】古战场纵深剖面显示表层黑血灼痕之下三尺，埋藏着风化年轮与灵机属性皆不相同的旧世碎岩层。【初步解释】断天古战场至少叠加了两个以上截然不同的年代剖面，物理地层拒绝“单一大战”粗暴结论。',
    originalEvidence:
      '古战场纵深剖面显示表层黑血灼痕之下三尺，埋藏着风化年轮与灵机属性皆不相同的旧世碎岩层。',
    initialInterpretation: '地层分层清晰证实古战场经历过不止一个时代的历史动荡。',
    confidenceLevel: '高（物理地层清晰分层）',
    unresolvedQuestions: ['下层旧世碎岩是否与第一篇荒原、第二篇古坛最底层属同一年轮层？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m10_strata',
    rewardCultivationXp: 1.9e15,
  },
  {
    id: 'clue_xi_m10_pre_war_anomaly',
    title: '早于已知黑暗战争的焦裂异常记',
    mapId: 'xi_m10_broken_heaven_battlefield',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '三里外静默焦裂既无黑血气息也不染阴寒，空间折纹早于黑暗大战刻入岩骨。',
    discoveryText:
      '【原始证据】战场边缘静默焦裂测无黑血污化气机，空间折纹的岩骨愈合年轮明确先于已知黑暗战争发生。【初步解释】该异常与蚀痕会误用的黑暗煞气截然不同，证实已知战争之前异变早已伏笔，但具体成因依然留白。',
    originalEvidence:
      '战场边缘静默焦裂测无黑血污化气机，空间折纹的岩骨愈合年轮明确先于已知黑暗战争发生。',
    initialInterpretation: '时间先于战争之事实确凿，足以动摇单一战争成因说，成因保持开放。',
    confidenceLevel: '高（断代先于战争；成因留白）',
    unresolvedQuestions: ['这批战前空间折纹是从更远彼岸投射而来的吗？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m10_pre_war',
    rewardCultivationXp: 2.1e15,
  },
  {
    id: 'clue_xi_m13_unclassified_deep',
    title: '尸骸仙帝枢纽档案与无类深层异常',
    mapId: 'xi_m13_eternal_silence_valley',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '灭世老人与苍鸿羽三帝黑暗源流归于尸骸仙帝，然尸骸仙帝染黑之源与深谷静默异常至今留白。',
    discoveryText:
      '【原始证据】永寂深谷封存石座档案记明灭世老人与苍、鸿、羽三帝之黑暗源流皆指向尸骸仙帝；然石座刻度中，连尸骸仙帝当年被黑血所染之最初源头亦属空白，且谷底另存一道无法归入黑暗侵蚀或战损的因果静默回响。【初步解释】界海三巨头见证与深谷档案合力证成：黑暗并非唯一答案，且黑暗之上仍有未解之源，绝不妄越原著保护线。',
    originalEvidence:
      '永寂深谷封存石座档案记明灭世老人与苍、鸿、羽三帝之黑暗源流皆指向尸骸仙帝；然石座刻度中，连尸骸仙帝当年被黑血所染之最初源头亦属空白，且谷底另存一道无法归入黑暗侵蚀或战损的因果静默回响。',
    initialInterpretation: '确证尸骸仙帝为界海黑暗枢纽，同时留白黑暗之上的更高源头与深谷无类异变。',
    confidenceLevel: '中（确证黑暗非唯一解释；源头留白）',
    unresolvedQuestions: ['当年令尸骸仙帝堕落的源头与战前空间异常是否存在某种远缘勾连？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m13_deep',
    rewardCultivationXp: 2.6e15,
  },
  {
    id: 'clue_xi_m13_cross_region_link',
    title: '永寂深谷跨区域观测指向录',
    mapId: 'xi_m13_eternal_silence_valley',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '深谷石座指向刻度与古殿铜仪、五方祭坛三点成线，共指「XI-M14 彼岸荒域」方向。',
    discoveryText:
      '【原始证据】静默回响石座测得的跨区方位与古殿测脉铜仪、五方祭坛指向碑呈严格三点连线，越过深谷直指「XI-M14 彼岸荒域」。【初步解释】只确立前往彼岸荒域的外围调查航向，绝不虚构或揭露终极诡异高原具体坐标。',
    originalEvidence:
      '静默回响石座测得的跨区方位与古殿测脉铜仪、五方祭坛指向碑呈严格三点连线，越过深谷直指「XI-M14 彼岸荒域」。',
    initialInterpretation: '第三篇止于确立前往彼岸荒域的方向；彼岸实情与全盘真相留待第四、五篇查考。',
    confidenceLevel: '中（指向M14方向；彼岸实情待查）',
    unresolvedQuestions: ['彼岸荒域是否保存着比古殿与天城更早一辈的观测者足迹？'],
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m13_link',
    rewardCultivationXp: 2.6e15,
  },
  // === 第四篇《彼岸的痕迹》10 组永久历史线索 (Gemini 清单 · 严格四层拆分) ===
  {
    id: 'clue_xi_m14_multiera_foundations',
    title: '彼岸多时期遗迹',
    mapId: 'xi_m14_beyond_shore_wilds',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '彼岸石台叠压三种互不兼容的历法契刻与修补地基，见证多个不同年代调查者的接力造访。',
    discoveryText:
      '【直接记录】M14 外围石台存在三层不同工艺与历法刻痕的修补地基，铭文分别使用三种互不兼容的纪年符号。【初步解释】该区域并非单一战争遗迹，而是跨越多个年代被反复修葺的长期观测点；最早建造者身份仍完全空白。',
    originalEvidence:
      '彼岸遗迹三层叠压石基拓片：底层古契刻、中层观测刻度、上层加固阵纹并存，历法体系互不相同。',
    initialInterpretation: '该区域并非单一战争遗迹，而是跨越多个年代被反复修葺的长期观测点。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['最早一层地基由何人所建？', '后世修筑者是否知晓前代记录的存在？'],
    directRecord: 'M14 外围石台存在三层不同工艺与历法刻痕的修补地基，铭文分别使用三种互不兼容的纪年符号。',
    indirectEvidence: '各层地基均朝向同一外围异常观测扇区，显示不同时期修筑者关注着相近的空间方位。',
    historicalInference: '同一片彼岸区域可能在漫长岁月中被多批彼此独立的调查者反复利用。',
    unknownInfo: '最早一层地基的建造者身份与确切年代仍完全空白。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m14_multiera',
    rewardCultivationXp: 2.9e15,
  },
  {
    id: 'clue_xi_m14_triple_obs_ruins',
    title: '三重观测遗址',
    mapId: 'xi_m14_beyond_shore_wilds',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: 'M14 腹地三座并立石台无祭祀槽亦无攻伐阵眼，仅保留三套互留校验接口的观测基座。',
    discoveryText:
      '【直接记录】M14 腹地三座并立石台无祭祀槽、无攻伐阵眼，仅保留三套互留校验接口的观测基座与残页。【初步解释】此地系专为长期观测异常现象而建的联合遗址，并非普通祭坛或战争堡垒。',
    originalEvidence: '三重观测遗址平面测绘图与三处基座校准铭文抄件。',
    initialInterpretation: '此地系专为长期观测异常现象而建的联合遗址，并非普通祭坛或战争堡垒。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['三座构筑何时停止协同运转？', '是否还有其他区域建有同类子站？'],
    directRecord: 'M14 腹地三座并立石台无祭祀槽、无攻伐阵眼，仅保留三套互留校验接口的观测基座与残页。',
    indirectEvidence: '公输朔确认三座构筑的校准参数彼此互补，说明其设计初衷是协同观测而非各自为战。',
    historicalInference: '三处构筑属于同一场高规格联合观测行动留下的外围设施。',
    unknownInfo: '三座观测台完整运转时的具体覆盖半径与废弃原因尚未查明。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m14_triple_obs',
    rewardCultivationXp: 3.0e15,
  },
  {
    id: 'clue_xi_m14_three_emperors_activity',
    title: '三帝观测活动记录',
    mapId: 'xi_m14_beyond_shore_wilds',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '残页明载该次古代观测由叶凡发起、狠人大帝与无始大帝共同参与，记录跨区域但不完整。',
    discoveryText:
      '【直接记录】石匣残页明确记载：该次古代观测活动由叶凡发起，狠人大帝与无始大帝共同参与，并对多处异常现象留存了分域观测条目。【初步解释】三位强者曾开展联合观测，但现存残页不完整，资料中无任何诡异高原坐标，绝不可推导出三人已掌握高原坐标。',
    originalEvidence:
      '三帝观测残页抄件：载明叶凡发起、狠人大帝与无始大帝共同参与观测，并附三套不同分类口径的异常摘录。',
    initialInterpretation:
      '叶凡、狠人大帝、无始大帝曾共同留下跨区域观测资料，但现存残页不完整，无法推出三人已掌握高原坐标。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['缺失的其余分域观测卷册流落何处？', '三套分类口径为何刻意保留差异而非强行统一？'],
    directRecord:
      '石匣残页明确记载：该次古代观测活动由叶凡发起，狠人大帝与无始大帝共同参与，并对多处异常现象留存了分域观测条目。',
    indirectEvidence: '残页编号跨越多片外围区域，证明观测范围远不止 M14 一地。',
    historicalInference: '三位古史强者曾针对上苍外围异常开展过持续且有方法的联合观测。',
    unknownInfo: '三人观测活动的完整起止时间、未收录区域详情，以及最终是否形成统一结论均已缺损；资料中无任何诡异高原坐标。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m14_three_emperors',
    rewardCultivationXp: 3.1e15,
  },
  {
    id: 'clue_xi_m14_cross_region_anomalies',
    title: '跨区域异常记录',
    mapId: 'xi_m14_beyond_shore_wilds',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: 'M06/M12/M13/M14 均见可复现周期波动，不同年代注释矛盾，「相似但因果未定」。',
    discoveryText:
      '【直接记录】将 M06 无字碑林、M12 万骨战原、M13 永寂深谷与 M14 彼岸荒域的异常样本并列对照，四地均存在可复现的周期性波动，但注释口径各不相通。【初步解释】相似现象成立、记录差异成立、因果关系未定；不得将相似性直接判定为同源。',
    originalEvidence: '四域异常波形比对表与不同年代注释差异摘录。',
    initialInterpretation: '相似现象成立、记录差异成立、因果关系未定；不得将相似性直接判定为同源。',
    confidenceLevel: 'medium',
    unresolvedQuestions: [
      '为何不同年代记录者对同一波形给出相互矛盾的归因？',
      '是否存在尚未发现的第五类中间样本？',
    ],
    directRecord:
      '将 M06 无字碑林、M12 万骨战原、M13 永寂深谷与 M14 彼岸荒域的异常样本并列对照，四地均存在可复现的周期性波动。',
    indirectEvidence: '四地记录者对同一类波动的成因注释各不相同，有的归为空间折射，有的归为战后余波，有的标为『未明』。',
    historicalInference: '跨区域相似回响提示背后可能存在更深层的共通背景，但目前无法排除多源叠加的可能。',
    unknownInfo: '这些相似现象是否来自同一源头、以及触发周期的根本机制仍完全未知。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_ch4_cross_region_evid',
    rewardCultivationXp: 3.1e15,
  },
  {
    id: 'clue_xi_m15_ferry_relay_records',
    title: '古渡信息传递记录',
    mapId: 'xi_m15_endless_ferry',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '失落渡站保存成排跨区转运信匣，绝非时间通道，也不通往过去未来或终极禁区。',
    discoveryText:
      '【直接记录】M15 失落渡站保存成排跨区转运信匣与铭文中继台，内部无任何时间逆转或禁区传送结构。【初步解释】古渡仅承担跨区域资料传递与保存职能，并非时间通道，也不通往终极禁区或诡异高原。',
    originalEvidence: '失落渡站信匣编号清单与封存坞结构测绘图。',
    initialInterpretation: '古渡仅承担跨区域资料传递与保存职能，并非时间通道，也不通往终极禁区或诡异高原。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['缺失的断档档案是被销毁还是转移到了他处？'],
    directRecord: 'M15 失落渡站保存成排跨区转运信匣与铭文中继台，内部无任何时间逆转或禁区传送结构。',
    indirectEvidence: '信匣封装印记分别来自三帝观测之后整理者与更早期匿名记录者，中间存在明显年代断档。',
    historicalInference: '无尽古渡曾作为古代跨区域信息传递与观测资料汇集枢纽被不同年代的人先后沿用。',
    unknownInfo: '古渡最初由哪个文明或组织修建、以及中段数个纪年的档案为何彻底缺失仍无答案。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m15_ferry',
    rewardCultivationXp: 3.3e15,
  },
  {
    id: 'clue_xi_m15_pollen_empress_legacy',
    title: '花粉帝历史遗留',
    mapId: 'xi_m15_endless_ferry',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '古史明确记录：花粉帝主动进攻诡异高原并最终陨落于高原之外，独立于三帝观测活动。',
    discoveryText:
      '【直接记录】渡站深层石匣留存的古史纪要明确记录：花粉帝曾主动进攻诡异高原，最终陨落于诡异高原之外。【初步解释】属于独立于三帝观测活动的客观史实，不得补写高原内部经历或改写结局。',
    originalEvidence: '花粉帝旧史封存匣抄件与残留枯败道韵鉴定注记。',
    initialInterpretation:
      '花粉帝主动进攻诡异高原并陨落于高原之外，属独立于三帝观测活动的史实，不得补写高原内部经历或改写其结局。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['花粉帝当年选择的外围进军方向与 M16 回响方向是否存在空间关联？'],
    directRecord: '渡站深层石匣留存的古史纪要明确记录：花粉帝曾主动进攻诡异高原，最终陨落于诡异高原之外。',
    indirectEvidence: '残存花粉道韵与外围战记只印证其进攻意志、推进方向与陨落界域，与三帝观测活动在年代与性质上均完全独立。',
    historicalInference: '早在后世联合观测之前，便已有无上强者直面高原威胁并以身证道，但未能改变高原存在的既定格局。',
    unknownInfo: '花粉帝进攻途中未见诸史册的具体战况，以及诡异高原内部情形，均无任何可靠记录留存。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m15_pollen',
    rewardCultivationXp: 3.4e15,
  },
  {
    id: 'clue_xi_m15_divided_chronologies',
    title: '被分隔的观测年代',
    mapId: 'xi_m15_endless_ferry',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '更早期残片、花粉帝旧史与三帝残页并置对照，存在七处无法消除的年代与归因冲突。',
    discoveryText:
      '【直接记录】断代历法石窖将更早期观测残片、花粉帝旧史与三帝观测残页并置，三者在历法纪年、异常术语和归因判断上存在七处直接冲突。【初步解释】不同年代记录既相互印证又保留不可消除的矛盾，史录必须如实并存。',
    originalEvidence: '断代历法石窖三栏年代对照表与七处冲突条目摘录。',
    initialInterpretation: '不同年代记录既可相互印证，也存在无法消除的矛盾；史录必须如实并存，不得强行抹平分歧。',
    confidenceLevel: 'medium',
    unresolvedQuestions: ['七处年代冲突是否源于观测者对同一异常的阶段性误判？'],
    directRecord:
      '断代历法石窖将更早期观测残片、花粉帝旧史与三帝观测残页并置，三者在历法纪年、异常术语和归因判断上存在七处直接冲突。',
    indirectEvidence: '不同年代记录者对同一外围异常扇区留有重叠描述，说明彼此虽被年代分隔，却观察到了部分相似现象。',
    historicalInference: '不同时期的探索者各自掌握了片段信息，但从未形成贯通全部纪元的单一完整真相。',
    unknownInfo: '造成多段纪年彻底断层的原因，以及冲突结论中哪一方更接近原始事实均无法断言。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m15_chronologies',
    rewardCultivationXp: 3.4e15,
  },
  {
    id: 'clue_xi_m15_beyond_obs_synthesis',
    title: '彼岸观测汇总',
    mapId: 'xi_m15_endless_ferry',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: 'M14/M15 有限联动读档报表显示多组矢量共指 M16 外围区域，未产出任何高原坐标。',
    discoveryText:
      '【直接记录】M14 三重外围观测台与 M15 古渡中继观测塔有限恢复后，联合读出的跨纪元对照报告显示多组外围观测矢量共同指向更深处的外围调查区。【初步解释】确立 M16 外围调查需求，绝不构成高原坐标，亦未触动终极禁区封印。',
    originalEvidence: 'M14/M15 有限观测联动读档报表、七项历史矛盾清单与异常关联摘要。',
    initialInterpretation: '现有跨纪元证据链足以确立 M16 外围调查需求，但不构成高原坐标，也不满足终局挑战前置。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['M16 源头回响之地究竟保存了哪些尚未读出的历史总考证据？'],
    directRecord:
      'M14 三重外围观测台与 M15 古渡中继观测塔有限恢复后，联合读出的跨纪元对照报告显示多组外围观测矢量共同指向更深处的外围调查区。',
    indirectEvidence: '对照结果同时保留了历史矛盾清单与无法解释的异常关联报告，且未输出任何高原坐标或禁区通路参数。',
    historicalInference: '在正式判断异常源头之前，必须前往回响最集中的外围区域开展下一阶段实地考证。',
    unknownInfo: '该方向更深处是否连接更高层级威胁、以及所有异常是否存在单一源头仍属未知。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m15_synthesis',
    rewardCultivationXp: 3.6e15,
  },
  {
    id: 'clue_xi_m15_m16_direction_confirmed',
    title: '源头回响之地外围方向',
    mapId: 'xi_m15_endless_ferry',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '无尽古渡定向碑校准指向 M16「源头回响之地」外围调查航向，明标非高原坐标。',
    discoveryText:
      '【直接记录】无尽古渡边缘定向碑完成外围校准，确认通往 M16『源头回响之地』的安全外围航向。【初步解释】第四篇收束成果仅限 M16 外围调查方向，不代表已定位或接近诡异高原。',
    originalEvidence: '古渡外围回响定向碑航向读数记录（明确标注：非高原坐标）。',
    initialInterpretation: '第四篇收束成果仅限 M16 外围调查方向，不代表已定位或接近诡异高原。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['第五篇在 M16 展开历史总考后，是否能解释第四篇留下的七处年代冲突？'],
    directRecord: '无尽古渡边缘定向碑完成外围校准，确认通往 M16『源头回响之地』的安全外围航向。',
    indirectEvidence: '校准数据仅覆盖外围过渡带，与 M17 终极禁区封印及传说中的高原坐标无任何数据交集。',
    historicalInference: 'M16 是承接第四篇跨纪元观测与第五篇历史总考的必经外围调查站。',
    unknownInfo: 'M16 内部的具体遗迹分布与最终能否还原观测体系，需留待第五篇揭晓。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m15_m16_dir',
    rewardCultivationXp: 3.8e15,
  },
  {
    id: 'clue_xi_m14_x05_unclassified_final',
    title: '无法归类的记录·四域终检档案（XI-X05）',
    mapId: 'xi_m14_beyond_shore_wilds',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '贯通 M06→M12→M13→M14 四站未归类空白刻痕后结案，确定性激活「XI-DV21｜异常比对记录盘」。',
    discoveryText:
      '【直接记录】串联 M06 无字碑林、M12 万骨战原、M13 永寂深谷与 M14 彼岸荒域四处无法归类的空白刻痕后，四组样本在比对盘上构成完整闭环。【初步解释】XI-X05 跨图探索链完整结算（纯可选收藏与考证，不卡第四篇主线）。',
    originalEvidence: 'M06→M12→M13→M14 四站未归类异常刻痕完整合订拓片。',
    initialInterpretation: 'XI-X05 跨图探索链完整结算，确定性产出『XI-DV21｜异常比对记录盘』，属于可选收藏与考证成果。',
    confidenceLevel: 'medium',
    unresolvedQuestions: ['未归类记录者是否也在 M16 留下了同类例外项？'],
    directRecord:
      '串联 M06 无字碑林、M12 万骨战原、M13 永寂深谷与 M14 彼岸荒域四处无法归类的空白刻痕后，四组样本在比对盘上构成完整闭环。',
    indirectEvidence: '四处刻痕均避开了各自时代的官方历法与常规异常分类，疑似出于同一套独立记录习惯。',
    historicalInference: '跨区域异常比对工具的价值在于保留无法归类的例外项，而非强行归并。',
    unknownInfo: '留下这组跨四域未归类刻痕的记录者究竟是谁，仍无任何史料可考。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_x05_completed',
    rewardCultivationXp: 3.5e15,
  },
  // === 第五篇《源头的回响》M16 8 条四栏位历史线索 (Stage XI-17-P2-E) ===
  {
    id: 'clue_xi_m16_echo_land_initial',
    title: '源头回响之地初勘记录',
    mapId: 'xi_m16_source_echo_land',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: 'M16 环形古台保存多时期外围观测基座与未归类石匣，尚未显露任何高原坐标。',
    discoveryText:
      '【直接记录】M16 环形古台保存着多时期外围观测基座与未归类石匣，部分刻痕与 M14、M15 编号直接吻合。【初步解释】M16 是汇聚多时期外围观测记录的阶段性终点，尚未显露任何高原坐标。',
    originalEvidence: 'M16 环形古台外围初勘拓片与首批回响刻痕抄件。',
    initialInterpretation: 'M16 是汇聚多时期外围观测记录的阶段性终点，尚未显露任何高原坐标。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['未归类石匣记录的是否为更早于五文明的观测数据？'],
    directRecord: 'M16 环形古台保存着多时期外围观测基座与未归类石匣，部分刻痕与 M14、M15 编号直接吻合。',
    indirectEvidence: '遗迹未见单一文明城建或单一战役焦土特征，更似跨纪元外围汇流站。',
    historicalInference: '不同时代的观测者曾先后在此汇集外围异常读数。',
    unknownInfo: '最早在此立台的观测者身份与精确纪年仍不可考。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m16_initial',
    rewardCultivationXp: 4.2e15,
  },
  {
    id: 'clue_xi_m16_grand_history_audit',
    title: '上苍外围历史总考定稿（XI-E13）',
    mapId: 'xi_m16_source_echo_land',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '汇总五文明、黑暗战争边界、三帝与花粉帝遗留、跨区异常与 M16 五类核心证据（终局前置一）。',
    discoveryText:
      '【直接记录】汇总五文明兴衰、黑暗战争边界、三帝观测与花粉帝遗留、跨区异常及 M16 初勘五类原始档案。【初步解释】确立终局前置一 history_total_review，不虚构未证实的统一组织或原著终极真相。',
    originalEvidence: '宁微编纂的《上苍外围历史总考》五栏合订原本（附全卷未解问题留白页）。',
    initialInterpretation: '确立终局前置一 history_total_review，不虚构未证实的统一组织或原著终极真相。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['跨纪元观测记录的深层关联能否在物理频谱上得到印证？'],
    directRecord: '汇总五文明兴衰、黑暗战争边界、三帝观测与花粉帝遗留、跨区异常及 M16 初勘五类原始档案。',
    indirectEvidence: '五大文明彼此独立、战争无法解释全部异常、不同纪元观测活动存在可交叉印证之处。',
    historicalInference: '上苍外围异常与更深层的未知源头存在长期关联，但不可归结为单一组织或单一历史事件。',
    unknownInfo: '所有事件背后的最终行动者、缺失纪年与诡异高原内部真相均保留未知。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m16_grand_audit',
    rewardCultivationXp: 4.4e15,
  },
  {
    id: 'clue_xi_m16_five_band_anomalies',
    title: '五大区段跨区域异常对照矩阵记录',
    mapId: 'xi_m16_source_echo_land',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '将 M01–M04、M05–M09、M10–M13、M14–M15 与 M16 频谱并列对照，严守「相似不等于同源」。',
    discoveryText:
      '【直接记录】M01–M04、M05–M09、M10–M13、M14–M15 与 M16 五大区段六类异常频谱已并列归入统一对照矩阵。【初步解释】确立终局前置二 cross_region_anomaly_comparison，严格保留『相似不等于同源、关联不等于因果确定』边界。',
    originalEvidence: '五大区段六类异常频谱对照矩阵与公输朔校准签注。',
    initialInterpretation: '确立终局前置二 cross_region_anomaly_comparison，严格保留『相似不等于同源、关联不等于因果确定』边界。',
    confidenceLevel: 'medium',
    unresolvedQuestions: ['共振频段在古代观测体系启动后是否会指向更深层回响？'],
    directRecord: 'M01–M04、M05–M09、M10–M13、M14–M15 与 M16 五大区段六类异常频谱并列纳入同一对照矩阵，记录到跨纪元共振关联。',
    indirectEvidence: '跨区域相似回响在 M16 呈汇聚趋势，但局部环境与战后污染异常仍各自独立。',
    historicalInference: '现象关联指示了外围观测体系的校准方向，但仍不能证明所有异常同源。',
    unknownInfo: '异常共振的终极发源坐标与因果链条尚未闭合。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m16_five_band',
    rewardCultivationXp: 4.5e15,
  },
  {
    id: 'clue_xi_m16_obs_system_restored',
    title: 'M16 古代外围观测体系恢复日志（XI-E14）',
    mapId: 'xi_m16_source_echo_land',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '四座 M16 外围观测构件已恢复至可运行状态，仅开放外围观测、档案读取与校准权限。',
    discoveryText:
      '【直接记录】观测主阵、历史记录核心、回响校准设施、资料汇集设施四座外围构件已恢复至可运行状态。【初步解释】确立终局前置三 ancient_observation_system_restored。',
    originalEvidence: '公输朔签署的四座外围设施验收清单与首轮读档截断报告。',
    initialInterpretation: '确立终局前置三 ancient_observation_system_restored。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['记录核心中大量突然截断的停运日志因何发生？'],
    directRecord: '观测主阵、历史记录核心、回响校准设施、资料汇集设施四座外围构件已恢复至可运行状态。',
    indirectEvidence: '设施仅开放外围观测、档案读取与校准比对权限，不含任何直通禁区或直接测出高原坐标的功能。',
    historicalInference: '古代设计者刻意将此体系限定在外围安全读数层级。',
    unknownInfo: '体系最初全盛时期为何突然中断运行尚待追查。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m16_obs_restored',
    rewardCultivationXp: 4.8e15,
  },
  {
    id: 'clue_xi_m16_interrupted_investigation',
    title: '中断的调查与蚀痕会终局档案',
    mapId: 'xi_m16_source_echo_land',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '不同设施停摆年代跨度巨大且历史留白客观存在；蚀痕会残党彻底溃散并完成本卷收束。',
    discoveryText:
      '【直接记录】停运日志显示不同设施停摆年代跨度巨大，兼有主动封存、失联与不可复现异常；蚀痕会残党因误判异常力量而彻底溃散。【初步解释】确立中断调查结论，收束蚀痕会原创势力线，绝不提前生成高原坐标。',
    originalEvidence: 'M16 停运年代断层表与蚀痕会残党清缴纪要。',
    initialInterpretation: '确立中断调查结论，收束蚀痕会原创势力线，绝不提前生成高原坐标。',
    confidenceLevel: 'medium',
    unresolvedQuestions: ['古代维护者主动封存设施是否正是为了避免越过某道危险边界？'],
    directRecord:
      '停运日志显示不同设施停摆年代跨度巨大，兼有主动封存、失联与不可复现异常；蚀痕会残党因误判异常力量而彻底溃散。',
    indirectEvidence: '调查中断并无单一毁灭时间点，蚀痕会亦不掌握任何关于观测体系或高原的深层秘密。',
    historicalInference: '古代外围调查的中断是多时期多重因素叠加的结果，不可简化为单一幕后黑手所为。',
    unknownInfo: '部分主动封存设施的最后一批维护者去向依然空白。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m16_interrupted',
    rewardCultivationXp: 5.0e15,
  },
  {
    id: 'clue_xi_m16_unpassable_boundary',
    title: '不可越过的边界与源头外围调查结论',
    mapId: 'xi_m16_source_echo_land',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '边界校验碑证实 M17 维持受限只读边界，正式确立第四项终局前置 source_investigation_conclusion。',
    discoveryText:
      '【直接记录】M16 边界校验碑实测显示外围观测在深层封界前遭遇强干扰止步；M17 终极禁区外围仅保持只读参照权限。【初步解释】确立终局前置四 source_investigation_conclusion，四项终局准备全部齐备。',
    originalEvidence: '沈砚、宁微、公输朔联合签署的《源头外围调查结论与不越界确认书》。',
    initialInterpretation: '确立终局前置四 source_investigation_conclusion，四项终局准备全部齐备。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['在严守边界的前提下启动外围观测体系，究竟会引来何种深层回响？'],
    directRecord:
      'M16 边界校验碑实测显示外围观测在深层封界前遭遇强干扰止步；M17 终极禁区外围仅保持只读参照权限。',
    indirectEvidence: '结合历史总考、异常对照、设施恢复与中断调查，外围体系已穷尽常规调查手段。',
    historicalInference: '今世探索者必须严守外围封印边界，不可擅闯终极禁区或替代原著先贤改写终极历史。',
    unknownInfo: '封界更深处的具体地貌、始祖本体状态与终极真相全部留白。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m16_boundary',
    rewardCultivationXp: 5.2e15,
  },
  {
    id: 'clue_xi_m16_nameless_projection_event',
    title: '高原始祖·无名投影降临记录（XI-E15）',
    mapId: 'xi_m16_source_echo_land',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '四前置齐备并手动启动 M16 观测体系后，未知始祖的远距离投影显现于外围（绝非本体）。',
    discoveryText:
      '【直接记录】四项终局前置齐备并手动启动 M16 观测体系后，一道无名无号的远距离投影于外围显现。【初步解释】授权开启独立终局挑战，战败不丢失任何历史与前置成果。',
    originalEvidence: '观测主阵满载警报记录与无名投影降临实况摘录。',
    initialInterpretation: '授权开启独立终局挑战，战败不丢失任何历史与前置成果。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['击退这道远距离投影后，观测体系能否借其溃散余波捕获方向信息？'],
    directRecord: '四项终局前置齐备并手动启动 M16 观测体系后，一道无名无号的远距离投影于外围显现。',
    indirectEvidence: '投影未携带任何可确认的始祖名号或完整历史，亦未打开任何通往深域的门户。',
    historicalInference: '该投影仅是极远处未知始祖隔空投落的回响化身，绝非始祖本体降临。',
    unknownInfo: '该投影究竟对应十大诡异始祖中的哪一位，完全未知且不得臆测。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m16_projection_event',
    rewardCultivationXp: 5.5e15,
  },
  {
    id: 'clue_xi_m16_plateau_coordinates_record',
    title: '诡异高原坐标封存终卷（XI-E16）',
    mapId: 'xi_m16_source_echo_land',
    eraId: 'luan_gu_sea_of_realms',
    minRealmIndex: 27,
    modId: MOD_ID,
    shortHint: '击败无名投影后强行显现并封存高原坐标（单次幂等），严守不进入高原、不解封禁区。',
    discoveryText:
      '【直接记录】击败无名远距离投影后，观测主阵借投影溃散余波强行显现并封存了一组指向诡异高原的坐标，随即达到结构极限。【初步解释】第十一卷圆满结案：发现坐标 ≠ 进入高原，所有原著封印与保护开关完好无损。',
    originalEvidence: 'XI-E16 诡异高原坐标拓印终卷（单次幂等封存于当前槽位）。',
    initialInterpretation: '第十一卷圆满结案：发现坐标 ≠ 进入高原，所有原著封印与保护开关完好无损。',
    confidenceLevel: 'high',
    unresolvedQuestions: ['这份坐标终卷将在未来哪一卷篇章中被再次启封？'],
    directRecord:
      '击败【高原始祖·无名投影】后，观测主阵借投影溃散余波强行显现并封存了一组指向诡异高原的坐标，随即达到结构极限。',
    indirectEvidence: '坐标仅为外围测绘成果，未伴随任何空间通道、禁区解封或原著终极战争触发。',
    historicalInference: '第十一卷外围历史调查已达阶段性终点，后续更深层探索不属于本卷权限。',
    unknownInfo: '诡异高原内部格局与未来何时、由何人踏足均保留未知。',
    relatedCharacterIds: [],
    grantsPlotFlag: 'flag_xi_clue_m16_plateau_coords',
    rewardCultivationXp: 6.0e15,
  },
  // =========================================================================
  // Stage XI-17-P2-F2: Ch3 & Ch4 44 Historical Clues (13 Side + 31 Hidden)
  // =========================================================================
  {
    "id": "clue_xi_s14_prewar_frontline",
    "title": "断天残阵双层筑年考",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S14】断天古战场外壕底层石基铭文早于黑暗大战主体纪年，中层则为战时仓促补筑。",
    "discoveryText": "【直接记录】断天古战场外壕底层石基铭文早于黑暗大战主体纪年，中层则为战时仓促补筑。【间接佐证】底层阵纹工艺更接近早期外围观测与防御体系。【历史推断】古战场在黑暗战争爆发前便已存在古旧防御遗迹。【未知留白】最早修筑底层防线的建造者身份尚未查明。",
    "originalEvidence": "断天古战场外壕底层石基铭文早于黑暗大战主体纪年，中层则为战时仓促补筑。",
    "initialInterpretation": "古战场在黑暗战争爆发前便已存在古旧防御遗迹。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "最早修筑底层防线的建造者身份尚未查明。"
    ],
    "directRecord": "断天古战场外壕底层石基铭文早于黑暗大战主体纪年，中层则为战时仓促补筑。",
    "indirectEvidence": "底层阵纹工艺更接近早期外围观测与防御体系。",
    "historicalInference": "古战场在黑暗战争爆发前便已存在古旧防御遗迹。",
    "unknownInfo": "最早修筑底层防线的建造者身份尚未查明。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_s15_mist_separation",
    "title": "黑雾边境双态残雾分辨录",
    "mapId": "xi_m11_black_mist_border",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S15】北哨录得活性黑暗侵蚀残波，南哨则仅见普通战后焦雾与环境扰动。",
    "discoveryText": "【直接记录】北哨录得活性黑暗侵蚀残波，南哨则仅见普通战后焦雾与环境扰动。【间接佐证】两类雾气在频谱与衰减周期上截然不同。【历史推断】不能把黑雾边境的全部雾霭笼统归为黑暗侵蚀。【未知留白】南哨环境扰动的持续源头仍待后续跨区比对。",
    "originalEvidence": "北哨录得活性黑暗侵蚀残波，南哨则仅见普通战后焦雾与环境扰动。",
    "initialInterpretation": "不能把黑雾边境的全部雾霭笼统归为黑暗侵蚀。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "南哨环境扰动的持续源头仍待后续跨区比对。"
    ],
    "directRecord": "北哨录得活性黑暗侵蚀残波，南哨则仅见普通战后焦雾与环境扰动。",
    "indirectEvidence": "两类雾气在频谱与衰减周期上截然不同。",
    "historicalInference": "不能把黑雾边境的全部雾霭笼统归为黑暗侵蚀。",
    "unknownInfo": "南哨环境扰动的持续源头仍待后续跨区比对。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_s16_alloy_chronology",
    "title": "万骨遗器材质断代清册",
    "mapId": "xi_m12_myriad_bones_plain",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S16】断兵坑出土兵器符合战争年代冶炼特征，但混杂的数块青灰构件采用完全不同的冷锻阵纹。",
    "discoveryText": "【直接记录】断兵坑出土兵器符合战争年代冶炼特征，但混杂的数块青灰构件采用完全不同的冷锻阵纹。【间接佐证】公输朔鉴定非战时构件与黑暗侵蚀无化学反应痕迹。【历史推断】万骨战原叠压了战争遗骸与非战争时期的古器残片。【未知留白】青灰构件原属哪一古代文明尚无直接铭文佐证。",
    "originalEvidence": "断兵坑出土兵器符合战争年代冶炼特征，但混杂的数块青灰构件采用完全不同的冷锻阵纹。",
    "initialInterpretation": "万骨战原叠压了战争遗骸与非战争时期的古器残片。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "青灰构件原属哪一古代文明尚无直接铭文佐证。"
    ],
    "directRecord": "断兵坑出土兵器符合战争年代冶炼特征，但混杂的数块青灰构件采用完全不同的冷锻阵纹。",
    "indirectEvidence": "公输朔鉴定非战时构件与黑暗侵蚀无化学反应痕迹。",
    "historicalInference": "万骨战原叠压了战争遗骸与非战争时期的古器残片。",
    "unknownInfo": "青灰构件原属哪一古代文明尚无直接铭文佐证。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_s17_triad_collateral",
    "title": "界海三巨头外围旁证摘录",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S17】收录屠夫、养鸡的、卖假药的三处独立外围见证抄件，各自记录不同年代的战域异象。",
    "discoveryText": "【直接记录】收录屠夫、养鸡的、卖假药的三处独立外围见证抄件，各自记录不同年代的战域异象。【间接佐证】三份旁证口径独立且互不隶属，分别指向各自的独立隐藏事件入口。【历史推断】即使曾亲历界海沧桑的强者，亦未将全部异常归结于单一战争。【未知留白】三位前辈各自的完整行踪与原著未公开过往仍保持留白。",
    "originalEvidence": "收录屠夫、养鸡的、卖假药的三处独立外围见证抄件，各自记录不同年代的战域异象。",
    "initialInterpretation": "即使曾亲历界海沧桑的强者，亦未将全部异常归结于单一战争。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "三位前辈各自的完整行踪与原著未公开过往仍保持留白。"
    ],
    "directRecord": "收录屠夫、养鸡的、卖假药的三处独立外围见证抄件，各自记录不同年代的战域异象。",
    "indirectEvidence": "三份旁证口径独立且互不隶属，分别指向各自的独立隐藏事件入口。",
    "historicalInference": "即使曾亲历界海沧桑的强者，亦未将全部异常归结于单一战争。",
    "unknownInfo": "三位前辈各自的完整行踪与原著未公开过往仍保持留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_s18_misattribution_audit",
    "title": "错归黑暗旧档勘误表",
    "mapId": "xi_m12_myriad_bones_plain",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S18】三份被后世统标为『黑暗动乱遗录』的旧档中，两份缺少任何黑暗法则残留与战时纪年。",
    "discoveryText": "【直接记录】三份被后世统标为『黑暗动乱遗录』的旧档中，两份缺少任何黑暗法则残留与战时纪年。【间接佐证】宁微以原始刻痕校勘后恢复其『成因未明』原始标签。【历史推断】后世史官习惯将难以解释的异常一并归咎于黑暗战争，造成了历史混淆。【未知留白】这两份旧档所记异象的真实触发年代仍待查考。",
    "originalEvidence": "三份被后世统标为『黑暗动乱遗录』的旧档中，两份缺少任何黑暗法则残留与战时纪年。",
    "initialInterpretation": "后世史官习惯将难以解释的异常一并归咎于黑暗战争，造成了历史混淆。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "这两份旧档所记异象的真实触发年代仍待查考。"
    ],
    "directRecord": "三份被后世统标为『黑暗动乱遗录』的旧档中，两份缺少任何黑暗法则残留与战时纪年。",
    "indirectEvidence": "宁微以原始刻痕校勘后恢复其『成因未明』原始标签。",
    "historicalInference": "后世史官习惯将难以解释的异常一并归咎于黑暗战争，造成了历史混淆。",
    "unknownInfo": "这两份旧档所记异象的真实触发年代仍待查考。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_s19_silence_frequency",
    "title": "永寂深谷静默测频报告",
    "mapId": "xi_m13_eternal_silence_valley",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S19】东西两壁测频桩录得稳定的低频静默脉动，与黑暗侵蚀的高频噪波完全正交。",
    "discoveryText": "【直接记录】东西两壁测频桩录得稳定的低频静默脉动，与黑暗侵蚀的高频噪波完全正交。【间接佐证】该脉动可作为跨地图探索链 XI-X04 与 XI-X05 的辅助参考读数。【历史推断】永寂深谷深处存在独立于黑暗战争体系之外的异常背景音。【未知留白】低频静默脉动的发源方位尚无法仅靠深谷单点测定。",
    "originalEvidence": "东西两壁测频桩录得稳定的低频静默脉动，与黑暗侵蚀的高频噪波完全正交。",
    "initialInterpretation": "永寂深谷深处存在独立于黑暗战争体系之外的异常背景音。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "低频静默脉动的发源方位尚无法仅靠深谷单点测定。"
    ],
    "directRecord": "东西两壁测频桩录得稳定的低频静默脉动，与黑暗侵蚀的高频噪波完全正交。",
    "indirectEvidence": "该脉动可作为跨地图探索链 XI-X04 与 XI-X05 的辅助参考读数。",
    "historicalInference": "永寂深谷深处存在独立于黑暗战争体系之外的异常背景音。",
    "unknownInfo": "低频静默脉动的发源方位尚无法仅靠深谷单点测定。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_s20_scar_loot_ledger",
    "title": "蚀痕会战原盗掘清册",
    "mapId": "xi_m13_eternal_silence_valley",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S20】追回的封存碑刻匣仅载录外围战原遗物清点，未见任何与诡异高原核心相关的指令。",
    "discoveryText": "【直接记录】追回的封存碑刻匣仅载录外围战原遗物清点，未见任何与诡异高原核心相关的指令。【间接佐证】证实蚀痕会在第三篇仅为逐利与滥用异常的原创对立势力。【历史推断】清剿外围盗掘有效保全了深谷原始碑文，避免史料被篡改。【未知留白】蚀痕会残余流向已延伸至彼岸荒域与无尽古渡。",
    "originalEvidence": "追回的封存碑刻匣仅载录外围战原遗物清点，未见任何与诡异高原核心相关的指令。",
    "initialInterpretation": "清剿外围盗掘有效保全了深谷原始碑文，避免史料被篡改。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "蚀痕会残余流向已延伸至彼岸荒域与无尽古渡。"
    ],
    "directRecord": "追回的封存碑刻匣仅载录外围战原遗物清点，未见任何与诡异高原核心相关的指令。",
    "indirectEvidence": "证实蚀痕会在第三篇仅为逐利与滥用异常的原创对立势力。",
    "historicalInference": "清剿外围盗掘有效保全了深谷原始碑文，避免史料被篡改。",
    "unknownInfo": "蚀痕会残余流向已延伸至彼岸荒域与无尽古渡。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_s21_beyond_survey_map",
    "title": "彼岸三基座星轨测绘图",
    "mapId": "xi_m14_beyond_shore_wilds",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S21】三处外围观测基座的星轨读数呈扇形张开，均用于捕捉远方异常波动而非导航定位。",
    "discoveryText": "【直接记录】三处外围观测基座的星轨读数呈扇形张开，均用于捕捉远方异常波动而非导航定位。【间接佐证】公输朔校验基座倾角确认其覆盖范围止于外围过渡带。【历史推断】彼岸荒域的古代观测布局具备多点交叉校验能力。【未知留白】星轨读数尽头并无具体高原坐标信息。",
    "originalEvidence": "三处外围观测基座的星轨读数呈扇形张开，均用于捕捉远方异常波动而非导航定位。",
    "initialInterpretation": "彼岸荒域的古代观测布局具备多点交叉校验能力。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "星轨读数尽头并无具体高原坐标信息。"
    ],
    "directRecord": "三处外围观测基座的星轨读数呈扇形张开，均用于捕捉远方异常波动而非导航定位。",
    "indirectEvidence": "公输朔校验基座倾角确认其覆盖范围止于外围过渡带。",
    "historicalInference": "彼岸荒域的古代观测布局具备多点交叉校验能力。",
    "unknownInfo": "星轨读数尽头并无具体高原坐标信息。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_s22_ferry_beacon_log",
    "title": "古渡传讯信标重启日志",
    "mapId": "xi_m15_endless_ferry",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S22】重启后的信标仅能收发跨区域观测档案索引，不含任何逆转时间或传送活体的阵法结构。",
    "discoveryText": "【直接记录】重启后的信标仅能收发跨区域观测档案索引，不含任何逆转时间或传送活体的阵法结构。【间接佐证】可为 XI-S26 跨界回响校频与 XI-H45 独立观测提供外围读数基准。【历史推断】进一步证实无尽古渡是跨区域信息传递与资料汇集设施，而非时间通道。【未知留白】信标中断前的最后一组远距回执来源已缺损。",
    "originalEvidence": "重启后的信标仅能收发跨区域观测档案索引，不含任何逆转时间或传送活体的阵法结构。",
    "initialInterpretation": "进一步证实无尽古渡是跨区域信息传递与资料汇集设施，而非时间通道。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "信标中断前的最后一组远距回执来源已缺损。"
    ],
    "directRecord": "重启后的信标仅能收发跨区域观测档案索引，不含任何逆转时间或传送活体的阵法结构。",
    "indirectEvidence": "可为 XI-S26 跨界回响校频与 XI-H45 独立观测提供外围读数基准。",
    "historicalInference": "进一步证实无尽古渡是跨区域信息传递与资料汇集设施，而非时间通道。",
    "unknownInfo": "信标中断前的最后一组远距回执来源已缺损。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_s23_lost_observer_notes",
    "title": "失落观测者上下残卷合抄",
    "mapId": "xi_m14_beyond_shore_wilds",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S23】上下两卷记录了早于黑暗战争的外围观测心得，其纪年与后世三帝残页存在可印证之处，亦有两处无法消除的年代矛盾。",
    "discoveryText": "【直接记录】上下两卷记录了早于黑暗战争的外围观测心得，其纪年与后世三帝残页存在可印证之处，亦有两处无法消除的年代矛盾。【间接佐证】宁微完整保留原文与矛盾批注，拒绝强行抹平分歧。【历史推断】不同纪元确有彼此独立的观测者记录过相似的外围回响。【未知留白】无名观测者的真实时代与后续去向完全留白。",
    "originalEvidence": "上下两卷记录了早于黑暗战争的外围观测心得，其纪年与后世三帝残页存在可印证之处，亦有两处无法消除的年代矛盾。",
    "initialInterpretation": "不同纪元确有彼此独立的观测者记录过相似的外围回响。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "无名观测者的真实时代与后续去向完全留白。"
    ],
    "directRecord": "上下两卷记录了早于黑暗战争的外围观测心得，其纪年与后世三帝残页存在可印证之处，亦有两处无法消除的年代矛盾。",
    "indirectEvidence": "宁微完整保留原文与矛盾批注，拒绝强行抹平分歧。",
    "historicalInference": "不同纪元确有彼此独立的观测者记录过相似的外围回响。",
    "unknownInfo": "无名观测者的真实时代与后续去向完全留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_s24_pollen_outer_remnant",
    "title": "高原之外花粉灵质外围样本",
    "mapId": "xi_m14_beyond_shore_wilds",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S24】在彼岸荒域外围边界采集到微弱枯败花粉道韵，与 M15 花粉帝旧史封存匣高度吻合。",
    "discoveryText": "【直接记录】在彼岸荒域外围边界采集到微弱枯败花粉道韵，与 M15 花粉帝旧史封存匣高度吻合。【间接佐证】样本严格位于高原之外，与三帝观测活动在年代和性质上完全独立。【历史推断】佐证花粉帝曾主动进攻诡异高原并陨落于高原之外的原著史实。【未知留白】绝不补写花粉帝在高原内部的未公开经历，亦不含高原坐标。",
    "originalEvidence": "在彼岸荒域外围边界采集到微弱枯败花粉道韵，与 M15 花粉帝旧史封存匣高度吻合。",
    "initialInterpretation": "佐证花粉帝曾主动进攻诡异高原并陨落于高原之外的原著史实。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "绝不补写花粉帝在高原内部的未公开经历，亦不含高原坐标。"
    ],
    "directRecord": "在彼岸荒域外围边界采集到微弱枯败花粉道韵，与 M15 花粉帝旧史封存匣高度吻合。",
    "indirectEvidence": "样本严格位于高原之外，与三帝观测活动在年代和性质上完全独立。",
    "historicalInference": "佐证花粉帝曾主动进攻诡异高原并陨落于高原之外的原著史实。",
    "unknownInfo": "绝不补写花粉帝在高原内部的未公开经历，亦不含高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_s25_ferry_manifest_rescue",
    "title": "古渡封存清单抢救纪要",
    "mapId": "xi_m15_endless_ferry",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S25】蚀痕会遗弃的封存清单显示其人员在第四篇已大幅溃散，未能破解古渡深层档案。",
    "discoveryText": "【直接记录】蚀痕会遗弃的封存清单显示其人员在第四篇已大幅溃散，未能破解古渡深层档案。【间接佐证】抢救回的储物阵台仅保存常规跨区资料转运账册。【历史推断】为第五篇 XI-S30 蚀痕会残档清理提供前置背景衔接。【未知留白】蚀痕会残余最后去向留待第五篇收束。",
    "originalEvidence": "蚀痕会遗弃的封存清单显示其人员在第四篇已大幅溃散，未能破解古渡深层档案。",
    "initialInterpretation": "为第五篇 XI-S30 蚀痕会残档清理提供前置背景衔接。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "蚀痕会残余最后去向留待第五篇收束。"
    ],
    "directRecord": "蚀痕会遗弃的封存清单显示其人员在第四篇已大幅溃散，未能破解古渡深层档案。",
    "indirectEvidence": "抢救回的储物阵台仅保存常规跨区资料转运账册。",
    "historicalInference": "为第五篇 XI-S30 蚀痕会残档清理提供前置背景衔接。",
    "unknownInfo": "蚀痕会残余最后去向留待第五篇收束。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_s26_cross_boundary_tuning",
    "title": "彼岸—古渡跨界校频对照表",
    "mapId": "xi_m15_endless_ferry",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S26】借助重启后的古渡信标，测得 M14 与 M15 两处异常波动存在稳定相位谐振，但亦保留三处无法对齐的频差。",
    "discoveryText": "【直接记录】借助重启后的古渡信标，测得 M14 与 M15 两处异常波动存在稳定相位谐振，但亦保留三处无法对齐的频差。【间接佐证】离战即清空一切临时扰动，零永久侵蚀、零离线污染。【历史推断】证实不同区域观测记录确有可相互印证的深层联系，同时保留未解矛盾。【未知留白】校频结果严格止步于外围对照，绝不产出诡异高原坐标。",
    "originalEvidence": "借助重启后的古渡信标，测得 M14 与 M15 两处异常波动存在稳定相位谐振，但亦保留三处无法对齐的频差。",
    "initialInterpretation": "证实不同区域观测记录确有可相互印证的深层联系，同时保留未解矛盾。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "校频结果严格止步于外围对照，绝不产出诡异高原坐标。"
    ],
    "directRecord": "借助重启后的古渡信标，测得 M14 与 M15 两处异常波动存在稳定相位谐振，但亦保留三处无法对齐的频差。",
    "indirectEvidence": "离战即清空一切临时扰动，零永久侵蚀、零离线污染。",
    "historicalInference": "证实不同区域观测记录确有可相互印证的深层联系，同时保留未解矛盾。",
    "unknownInfo": "校频结果严格止步于外围对照，绝不产出诡异高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h11_butcher_record",
    "title": "屠夫界海旧痕独立档案",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H11】于 xi_m10_broken_heaven_battlefield 独立调查点【断天外围屠刀刻痕碑】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m10_broken_heaven_battlefield 独立调查点【断天外围屠刀刻痕碑】录得的原始外围历史观测证据。【间接佐证】与 屠夫 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m10_broken_heaven_battlefield 独立调查点【断天外围屠刀刻痕碑】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m10_broken_heaven_battlefield 独立调查点【断天外围屠刀刻痕碑】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 屠夫 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h12_chicken_keeper_record",
    "title": "养鸡的战原遗语独立档案",
    "mapId": "xi_m11_black_mist_border",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H12】于 xi_m11_black_mist_border 独立调查点【黑雾边境旧炉残语石】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m11_black_mist_border 独立调查点【黑雾边境旧炉残语石】录得的原始外围历史观测证据。【间接佐证】与 养鸡的 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m11_black_mist_border 独立调查点【黑雾边境旧炉残语石】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m11_black_mist_border 独立调查点【黑雾边境旧炉残语石】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 养鸡的 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h13_medicine_seller_record",
    "title": "卖假药的残药旧账独立档案",
    "mapId": "xi_m12_myriad_bones_plain",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H13】于 xi_m12_myriad_bones_plain 独立调查点【万骨战原古药匣残迹】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m12_myriad_bones_plain 独立调查点【万骨战原古药匣残迹】录得的原始外围历史观测证据。【间接佐证】与 卖假药的 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m12_myriad_bones_plain 独立调查点【万骨战原古药匣残迹】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m12_myriad_bones_plain 独立调查点【万骨战原古药匣残迹】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 卖假药的 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h14_willow_god_record",
    "title": "柳神战场留影独立档案",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H14】于 xi_m10_broken_heaven_battlefield 独立调查点【断天焦土枯荣柳枝留影点】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m10_broken_heaven_battlefield 独立调查点【断天焦土枯荣柳枝留影点】录得的原始外围历史观测证据。【间接佐证】与 柳神 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m10_broken_heaven_battlefield 独立调查点【断天焦土枯荣柳枝留影点】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m10_broken_heaven_battlefield 独立调查点【断天焦土枯荣柳枝留影点】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 柳神 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h15_small_pagoda_record",
    "title": "小塔器物回响独立档案",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H15】于 xi_m10_broken_heaven_battlefield 独立调查点【断天古塔裂纹回响石台】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m10_broken_heaven_battlefield 独立调查点【断天古塔裂纹回响石台】录得的原始外围历史观测证据。【间接佐证】与 小塔 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m10_broken_heaven_battlefield 独立调查点【断天古塔裂纹回响石台】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m10_broken_heaven_battlefield 独立调查点【断天古塔裂纹回响石台】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 小塔 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h16_mieshi_record",
    "title": "灭世老人黑暗源流独立档案",
    "mapId": "xi_m12_myriad_bones_plain",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H16】万骨战原残碑录有提及灭世老人与黑暗力量关联的零星外围词句。",
    "discoveryText": "【直接记录】万骨战原残碑录有提及灭世老人与黑暗力量关联的零星外围词句。【间接佐证】残碑周边残留高阶黑暗法则余波，年代刻度已模糊。【历史推断】灭世老人与黑暗动乱历史脉络存在关联，但具体渊源仍属待考证内容。【未知留白】灭世老人接触黑暗力量的确切时间、先后顺序与原著未明之具体经过均保持未知。",
    "originalEvidence": "万骨战原残碑录有提及灭世老人与黑暗力量关联的零星外围词句。",
    "initialInterpretation": "灭世老人与黑暗动乱历史脉络存在关联，但具体渊源仍属待考证内容。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "灭世老人接触黑暗力量的确切时间、先后顺序与原著未明之具体经过均保持未知。"
    ],
    "directRecord": "万骨战原残碑录有提及灭世老人与黑暗力量关联的零星外围词句。",
    "indirectEvidence": "残碑周边残留高阶黑暗法则余波，年代刻度已模糊。",
    "historicalInference": "灭世老人与黑暗动乱历史脉络存在关联，但具体渊源仍属待考证内容。",
    "unknownInfo": "灭世老人接触黑暗力量的确切时间、先后顺序与原著未明之具体经过均保持未知。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h17_cangdi_record",
    "title": "苍帝异域遗痕独立档案",
    "mapId": "xi_m11_black_mist_border",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H17】黑雾边境断碑保留提及苍帝名号与黑暗侵蚀传闻的残缺注记。",
    "discoveryText": "【直接记录】黑雾边境断碑保留提及苍帝名号与黑暗侵蚀传闻的残缺注记。【间接佐证】碑面阵纹呈现外围封存特征，未能证实其与早期界域演变的直接因果。【历史推断】苍帝在黑暗战争旧史中占据重要位置，但相关界域起源传说仍属待考证内容。【未知留白】苍帝与异域起源相关的具体历史过程及原著未明细节均严格留白。",
    "originalEvidence": "黑雾边境断碑保留提及苍帝名号与黑暗侵蚀传闻的残缺注记。",
    "initialInterpretation": "苍帝在黑暗战争旧史中占据重要位置，但相关界域起源传说仍属待考证内容。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "苍帝与异域起源相关的具体历史过程及原著未明细节均严格留白。"
    ],
    "directRecord": "黑雾边境断碑保留提及苍帝名号与黑暗侵蚀传闻的残缺注记。",
    "indirectEvidence": "碑面阵纹呈现外围封存特征，未能证实其与早期界域演变的直接因果。",
    "historicalInference": "苍帝在黑暗战争旧史中占据重要位置，但相关界域起源传说仍属待考证内容。",
    "unknownInfo": "苍帝与异域起源相关的具体历史过程及原著未明细节均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h18_hongdi_record",
    "title": "鸿帝仙域遗痕独立档案",
    "mapId": "xi_m12_myriad_bones_plain",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H18】万骨战原西侧断碑录有提及鸿帝与黑暗动乱传闻的外围对照摘录。",
    "discoveryText": "【直接记录】万骨战原西侧断碑录有提及鸿帝与黑暗动乱传闻的外围对照摘录。【间接佐证】残碑历法存在多处涂改与断层，无法作为界域开创史的直接依据。【历史推断】鸿帝与黑暗动乱旧史存在交集，但涉及仙域早期历史的传闻仍属待考证内容。【未知留白】鸿帝与仙域起源相关的具体历史过程及原著未明细节均严格留白。",
    "originalEvidence": "万骨战原西侧断碑录有提及鸿帝与黑暗动乱传闻的外围对照摘录。",
    "initialInterpretation": "鸿帝与黑暗动乱旧史存在交集，但涉及仙域早期历史的传闻仍属待考证内容。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "鸿帝与仙域起源相关的具体历史过程及原著未明细节均严格留白。"
    ],
    "directRecord": "万骨战原西侧断碑录有提及鸿帝与黑暗动乱传闻的外围对照摘录。",
    "indirectEvidence": "残碑历法存在多处涂改与断层，无法作为界域开创史的直接依据。",
    "historicalInference": "鸿帝与黑暗动乱旧史存在交集，但涉及仙域早期历史的传闻仍属待考证内容。",
    "unknownInfo": "鸿帝与仙域起源相关的具体历史过程及原著未明细节均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h19_yudi_record",
    "title": "羽帝战场印记独立档案",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H19】于 xi_m10_broken_heaven_battlefield 独立调查点【断天古战场羽帝战痕残柱】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m10_broken_heaven_battlefield 独立调查点【断天古战场羽帝战痕残柱】录得的原始外围历史观测证据。【间接佐证】与 羽帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m10_broken_heaven_battlefield 独立调查点【断天古战场羽帝战痕残柱】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m10_broken_heaven_battlefield 独立调查点【断天古战场羽帝战痕残柱】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 羽帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h20_corpse_emperor_record",
    "title": "尸骸仙帝黑暗动乱枢纽档案",
    "mapId": "xi_m13_eternal_silence_valley",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H20】于 xi_m13_eternal_silence_valley 独立调查点【永寂深谷尸骸古史封存台】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m13_eternal_silence_valley 独立调查点【永寂深谷尸骸古史封存台】录得的原始外围历史观测证据。【间接佐证】与 尸骸仙帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m13_eternal_silence_valley 独立调查点【永寂深谷尸骸古史封存台】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m13_eternal_silence_valley 独立调查点【永寂深谷尸骸古史封存台】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 尸骸仙帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h21_yefan_origin_record",
    "title": "叶凡古代观测起点独立档案",
    "mapId": "xi_m14_beyond_shore_wilds",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H21】于 xi_m14_beyond_shore_wilds 独立调查点【三重遗址叶凡观测起点铭座】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m14_beyond_shore_wilds 独立调查点【三重遗址叶凡观测起点铭座】录得的原始外围历史观测证据。【间接佐证】与 叶凡 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m14_beyond_shore_wilds 独立调查点【三重遗址叶凡观测起点铭座】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m14_beyond_shore_wilds 独立调查点【三重遗址叶凡观测起点铭座】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 叶凡 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h22_ruthless_record",
    "title": "狠人大帝观测记录独立档案",
    "mapId": "xi_m14_beyond_shore_wilds",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H22】于 xi_m14_beyond_shore_wilds 独立调查点【三重遗址狠人观测副台】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m14_beyond_shore_wilds 独立调查点【三重遗址狠人观测副台】录得的原始外围历史观测证据。【间接佐证】与 狠人大帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m14_beyond_shore_wilds 独立调查点【三重遗址狠人观测副台】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m14_beyond_shore_wilds 独立调查点【三重遗址狠人观测副台】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 狠人大帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h23_wushi_record",
    "title": "无始大帝观测痕迹独立档案",
    "mapId": "xi_m15_endless_ferry",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H23】于 xi_m15_endless_ferry 独立调查点【无尽古渡无始观测钟纹石】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m15_endless_ferry 独立调查点【无尽古渡无始观测钟纹石】录得的原始外围历史观测证据。【间接佐证】与 无始大帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m15_endless_ferry 独立调查点【无尽古渡无始观测钟纹石】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m15_endless_ferry 独立调查点【无尽古渡无始观测钟纹石】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 无始大帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h24_pollen_empress_record",
    "title": "花粉帝高原之外独立档案",
    "mapId": "xi_m15_endless_ferry",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H24】于 xi_m15_endless_ferry 独立调查点【无尽古渡花粉纪元封存碑】录得的原始外围历史观测证据。",
    "discoveryText": "【直接记录】于 xi_m15_endless_ferry 独立调查点【无尽古渡花粉纪元封存碑】录得的原始外围历史观测证据。【间接佐证】与 花粉帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。【历史推断】提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。【未知留白】原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "originalEvidence": "于 xi_m15_endless_ferry 独立调查点【无尽古渡花粉纪元封存碑】录得的原始外围历史观测证据。",
    "initialInterpretation": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。"
    ],
    "directRecord": "于 xi_m15_endless_ferry 独立调查点【无尽古渡花粉纪元封存碑】录得的原始外围历史观测证据。",
    "indirectEvidence": "与 花粉帝 相关的独立历史痕迹，不与其他任何隐藏事件共享状态。",
    "historicalInference": "提供该独立事件专属历史视角，不改写原著主线或推导未证实的统一阴谋。",
    "unknownInfo": "原著未公开之具体细节、个体身份与终极禁区深处真相均严格留白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h29_weird_emperor_seat_01",
    "title": "诡异仙帝第1席独立观测档案",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H29】外围观测证据：外围焦土折光残片（现场特征：低空灰雾呈环状静止，罗盘指针缓慢偏转）。",
    "discoveryText": "【直接记录】外围观测证据：外围焦土折光残片（现场特征：低空灰雾呈环状静止，罗盘指针缓慢偏转）。【间接佐证】历史矛盾：与已知黑暗战争主战场时间刻度相差甚远。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：纪年落款整段碳化缺失；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：外围焦土折光残片（现场特征：低空灰雾呈环状静止，罗盘指针缓慢偏转）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：纪年落款整段碳化缺失；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：外围焦土折光残片（现场特征：低空灰雾呈环状静止，罗盘指针缓慢偏转）。",
    "indirectEvidence": "历史矛盾：与已知黑暗战争主战场时间刻度相差甚远。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：纪年落款整段碳化缺失；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h30_weird_emperor_seat_02",
    "title": "诡异仙帝第2席独立观测档案",
    "mapId": "xi_m11_black_mist_border",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H30】外围观测证据：断崖暗纹声波拓片（现场特征：崖壁回声延迟三息后自行衰减归零）。",
    "discoveryText": "【直接记录】外围观测证据：断崖暗纹声波拓片（现场特征：崖壁回声延迟三息后自行衰减归零）。【间接佐证】历史矛盾：不同抄本对其是否属于战后污染意见相反。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：记录者署名与观测地点原注被刮除；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：断崖暗纹声波拓片（现场特征：崖壁回声延迟三息后自行衰减归零）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：记录者署名与观测地点原注被刮除；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：断崖暗纹声波拓片（现场特征：崖壁回声延迟三息后自行衰减归零）。",
    "indirectEvidence": "历史矛盾：不同抄本对其是否属于战后污染意见相反。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：记录者署名与观测地点原注被刮除；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h31_weird_emperor_seat_03",
    "title": "诡异仙帝第3席独立观测档案",
    "mapId": "xi_m12_myriad_bones_plain",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H31】外围观测证据：黑雾边缘冷寂晶簇（现场特征：局部温度骤降且灵气流动呈现逆向漩涡）。",
    "discoveryText": "【直接记录】外围观测证据：黑雾边缘冷寂晶簇（现场特征：局部温度骤降且灵气流动呈现逆向漩涡）。【间接佐证】历史矛盾：前代注记归为空间异常，后世抄本却标为黑暗残留。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：中段连续七页观测数据完全空白；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：黑雾边缘冷寂晶簇（现场特征：局部温度骤降且灵气流动呈现逆向漩涡）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：中段连续七页观测数据完全空白；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：黑雾边缘冷寂晶簇（现场特征：局部温度骤降且灵气流动呈现逆向漩涡）。",
    "indirectEvidence": "历史矛盾：前代注记归为空间异常，后世抄本却标为黑暗残留。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：中段连续七页观测数据完全空白；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h32_weird_emperor_seat_04",
    "title": "诡异仙帝第4席独立观测档案",
    "mapId": "xi_m13_eternal_silence_valley",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H32】外围观测证据：古阵眼逆流灰烬层（现场特征：灰烬悬浮于半尺高处不随风势散落）。",
    "discoveryText": "【直接记录】外围观测证据：古阵眼逆流灰烬层（现场特征：灰烬悬浮于半尺高处不随风势散落）。【间接佐证】历史矛盾：其波形与无字碑林旧录局部吻合却无法对齐周期。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：最初发现者的原始测绘草图遗失；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：古阵眼逆流灰烬层（现场特征：灰烬悬浮于半尺高处不随风势散落）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：最初发现者的原始测绘草图遗失；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：古阵眼逆流灰烬层（现场特征：灰烬悬浮于半尺高处不随风势散落）。",
    "indirectEvidence": "历史矛盾：其波形与无字碑林旧录局部吻合却无法对齐周期。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：最初发现者的原始测绘草图遗失；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h33_weird_emperor_seat_05",
    "title": "诡异仙帝第5席独立观测档案",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H33】外围观测证据：万骨浅层蚀刻石板（现场特征：石板表面反光微弱，触之有轻微道韵滞涩感）。",
    "discoveryText": "【直接记录】外围观测证据：万骨浅层蚀刻石板（现场特征：石板表面反光微弱，触之有轻微道韵滞涩感）。【间接佐证】历史矛盾：部分记录称其早于大劫，另一些则疑为劫后余波。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：关键成因分析段落遭外围风化侵蚀；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：万骨浅层蚀刻石板（现场特征：石板表面反光微弱，触之有轻微道韵滞涩感）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：关键成因分析段落遭外围风化侵蚀；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：万骨浅层蚀刻石板（现场特征：石板表面反光微弱，触之有轻微道韵滞涩感）。",
    "indirectEvidence": "历史矛盾：部分记录称其早于大劫，另一些则疑为劫后余波。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：关键成因分析段落遭外围风化侵蚀；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h34_weird_emperor_seat_06",
    "title": "诡异仙帝第6席独立观测档案",
    "mapId": "xi_m11_black_mist_border",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H34】外围观测证据：断兵坑深处静默空腔（现场特征：空腔内一切器物鸣响皆被压低至极微）。",
    "discoveryText": "【直接记录】外围观测证据：断兵坑深处静默空腔（现场特征：空腔内一切器物鸣响皆被压低至极微）。【间接佐证】历史矛盾：虽毗邻古战场却未检出常规黑暗侵蚀残留。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：空腔外围封存阵法的布设年代无从查考；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：断兵坑深处静默空腔（现场特征：空腔内一切器物鸣响皆被压低至极微）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：空腔外围封存阵法的布设年代无从查考；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：断兵坑深处静默空腔（现场特征：空腔内一切器物鸣响皆被压低至极微）。",
    "indirectEvidence": "历史矛盾：虽毗邻古战场却未检出常规黑暗侵蚀残留。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：空腔外围封存阵法的布设年代无从查考；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h35_weird_emperor_seat_07",
    "title": "诡异仙帝第7席独立观测档案",
    "mapId": "xi_m12_myriad_bones_plain",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H35】外围观测证据：深谷风蚀铭文残柱（现场特征：残柱四周岩壁呈现规则同心裂纹）。",
    "discoveryText": "【直接记录】外围观测证据：深谷风蚀铭文残柱（现场特征：残柱四周岩壁呈现规则同心裂纹）。【间接佐证】历史矛盾：后世整理者强行将其并入战史却留下三处年代矛盾。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：铭文前半段使用无法破译的失传符号；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：深谷风蚀铭文残柱（现场特征：残柱四周岩壁呈现规则同心裂纹）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：铭文前半段使用无法破译的失传符号；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：深谷风蚀铭文残柱（现场特征：残柱四周岩壁呈现规则同心裂纹）。",
    "indirectEvidence": "历史矛盾：后世整理者强行将其并入战史却留下三处年代矛盾。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：铭文前半段使用无法破译的失传符号；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h36_weird_emperor_seat_08",
    "title": "诡异仙帝第8席独立观测档案",
    "mapId": "xi_m13_eternal_silence_valley",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H36】外围观测证据：暗流渡口旧式测频盘（现场特征：测频盘指针周期性轻颤，离场即复常）。",
    "discoveryText": "【直接记录】外围观测证据：暗流渡口旧式测频盘（现场特征：测频盘指针周期性轻颤，离场即复常）。【间接佐证】历史矛盾：两次相隔遥远纪元的读数竟完全重合，原因未明。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：校准基准片早已脱落遗失；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：暗流渡口旧式测频盘（现场特征：测频盘指针周期性轻颤，离场即复常）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：校准基准片早已脱落遗失；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：暗流渡口旧式测频盘（现场特征：测频盘指针周期性轻颤，离场即复常）。",
    "indirectEvidence": "历史矛盾：两次相隔遥远纪元的读数竟完全重合，原因未明。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：校准基准片早已脱落遗失；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h37_weird_emperor_seat_09",
    "title": "诡异仙帝第9席独立观测档案",
    "mapId": "xi_m10_broken_heaven_battlefield",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H37】外围观测证据：永寂谷底折叠光影录（现场特征：谷底薄雾偶现静止几何折影，无攻击性）。",
    "discoveryText": "【直接记录】外围观测证据：永寂谷底折叠光影录（现场特征：谷底薄雾偶现静止几何折影，无攻击性）。【间接佐证】历史矛盾：无法判断该折影为远距投影抑或环境折射。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：折影持续时长与衰减规律缺乏完整记录；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：永寂谷底折叠光影录（现场特征：谷底薄雾偶现静止几何折影，无攻击性）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：折影持续时长与衰减规律缺乏完整记录；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：永寂谷底折叠光影录（现场特征：谷底薄雾偶现静止几何折影，无攻击性）。",
    "indirectEvidence": "历史矛盾：无法判断该折影为远距投影抑或环境折射。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：折影持续时长与衰减规律缺乏完整记录；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h38_weird_emperor_seat_10",
    "title": "诡异仙帝第10席独立观测档案",
    "mapId": "xi_m11_black_mist_border",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H38】外围观测证据：深谷外围封存黑匣抄件（现场特征：黑匣周边法则波动极其微弱且高度稳定）。",
    "discoveryText": "【直接记录】外围观测证据：深谷外围封存黑匣抄件（现场特征：黑匣周边法则波动极其微弱且高度稳定）。【间接佐证】历史矛盾：目录所列异常分类与现有六类体系存在无法消弭的分歧。【历史推断】属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。【未知留白】记录缺失：匣内仅余目录索引，正文卷轴不知所踪；不确认具体个体姓名、身份及原著未公开经历。",
    "originalEvidence": "外围观测证据：深谷外围封存黑匣抄件（现场特征：黑匣周边法则波动极其微弱且高度稳定）。",
    "initialInterpretation": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：匣内仅余目录索引，正文卷轴不知所踪；不确认具体个体姓名、身份及原著未公开经历。"
    ],
    "directRecord": "外围观测证据：深谷外围封存黑匣抄件（现场特征：黑匣周边法则波动极其微弱且高度稳定）。",
    "indirectEvidence": "历史矛盾：目录所列异常分类与现有六类体系存在无法消弭的分歧。",
    "historicalInference": "属与诡异仙帝层次相关的独立外围历史记录，仅作文献与异常频谱考证。",
    "unknownInfo": "记录缺失：匣内仅余目录索引，正文卷轴不知所踪；不确认具体个体姓名、身份及原著未公开经历。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1400000000000000
  },
  {
    "id": "clue_xi_h39_weird_ancestor_seat_01",
    "title": "诡异始祖外围异常折射档案·第1席",
    "mapId": "xi_m14_beyond_shore_wilds",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H39】外围异常折射证据：彼岸外围高维折影残片（环境特征：岩台上方光影出现短暂水平拉抻，随即复原）。",
    "discoveryText": "【直接记录】外围异常折射证据：彼岸外围高维折影残片（环境特征：岩台上方光影出现短暂水平拉抻，随即复原）。【间接佐证】历史矛盾：残片标注的观测方位与后世星轨图存在显著偏角。【历史推断】该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。【未知留白】记录缺失：原始观测仪器的校准参数彻底遗失；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "originalEvidence": "外围异常折射证据：彼岸外围高维折影残片（环境特征：岩台上方光影出现短暂水平拉抻，随即复原）。",
    "initialInterpretation": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：原始观测仪器的校准参数彻底遗失；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。"
    ],
    "directRecord": "外围异常折射证据：彼岸外围高维折影残片（环境特征：岩台上方光影出现短暂水平拉抻，随即复原）。",
    "indirectEvidence": "历史矛盾：残片标注的观测方位与后世星轨图存在显著偏角。",
    "historicalInference": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "记录缺失：原始观测仪器的校准参数彻底遗失；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h40_weird_ancestor_seat_02",
    "title": "诡异始祖外围异常折射档案·第2席",
    "mapId": "xi_m14_beyond_shore_wilds",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H40】外围异常折射证据：彼岸静默裂隙远距回波（环境特征：裂隙边缘微风骤停，砂砾静止片刻后下落）。",
    "discoveryText": "【直接记录】外围异常折射证据：彼岸静默裂隙远距回波（环境特征：裂隙边缘微风骤停，砂砾静止片刻后下落）。【间接佐证】历史矛盾：两份不同年代的彼岸手记对其是否为同一异象各执一词。【历史推断】该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。【未知留白】记录缺失：回波起始纪年与持续跨度全部缺损；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "originalEvidence": "外围异常折射证据：彼岸静默裂隙远距回波（环境特征：裂隙边缘微风骤停，砂砾静止片刻后下落）。",
    "initialInterpretation": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：回波起始纪年与持续跨度全部缺损；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。"
    ],
    "directRecord": "外围异常折射证据：彼岸静默裂隙远距回波（环境特征：裂隙边缘微风骤停，砂砾静止片刻后下落）。",
    "indirectEvidence": "历史矛盾：两份不同年代的彼岸手记对其是否为同一异象各执一词。",
    "historicalInference": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "记录缺失：回波起始纪年与持续跨度全部缺损；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h41_weird_ancestor_seat_03",
    "title": "诡异始祖外围异常折射档案·第3席",
    "mapId": "xi_m14_beyond_shore_wilds",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H41】外围异常折射证据：三重遗址封存极远偏角读数（环境特征：石台刻痕在特定光线下浮现极淡灰线）。",
    "discoveryText": "【直接记录】外围异常折射证据：三重遗址封存极远偏角读数（环境特征：石台刻痕在特定光线下浮现极淡灰线）。【间接佐证】历史矛盾：读数与三帝观测残页并存却不属于同一套编号体系。【历史推断】该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。【未知留白】记录缺失：读数换算公式已随残页破损而失传；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "originalEvidence": "外围异常折射证据：三重遗址封存极远偏角读数（环境特征：石台刻痕在特定光线下浮现极淡灰线）。",
    "initialInterpretation": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：读数换算公式已随残页破损而失传；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。"
    ],
    "directRecord": "外围异常折射证据：三重遗址封存极远偏角读数（环境特征：石台刻痕在特定光线下浮现极淡灰线）。",
    "indirectEvidence": "历史矛盾：读数与三帝观测残页并存却不属于同一套编号体系。",
    "historicalInference": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "记录缺失：读数换算公式已随残页破损而失传；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h42_weird_ancestor_seat_04",
    "title": "诡异始祖外围异常折射档案·第4席",
    "mapId": "xi_m15_endless_ferry",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H42】外围异常折射证据：失落渡站断代暗潮间接读数（环境特征：渡口雾面出现极缓的长周期涟漪）。",
    "discoveryText": "【直接记录】外围异常折射证据：失落渡站断代暗潮间接读数（环境特征：渡口雾面出现极缓的长周期涟漪）。【间接佐证】历史矛盾：间接读数暗示外围曾有异常潮汐，但未见对应战史记载。【历史推断】该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。【未知留白】记录缺失：中段数个纪元的渡站日志完全断档；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "originalEvidence": "外围异常折射证据：失落渡站断代暗潮间接读数（环境特征：渡口雾面出现极缓的长周期涟漪）。",
    "initialInterpretation": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：中段数个纪元的渡站日志完全断档；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。"
    ],
    "directRecord": "外围异常折射证据：失落渡站断代暗潮间接读数（环境特征：渡口雾面出现极缓的长周期涟漪）。",
    "indirectEvidence": "历史矛盾：间接读数暗示外围曾有异常潮汐，但未见对应战史记载。",
    "historicalInference": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "记录缺失：中段数个纪元的渡站日志完全断档；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h43_weird_ancestor_seat_05",
    "title": "诡异始祖外围异常折射档案·第5席",
    "mapId": "xi_m15_endless_ferry",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H43】外围异常折射证据：古渡深层信匣未名压迫残录（环境特征：信匣开启瞬间周遭灯焰微伏，随即平稳）。",
    "discoveryText": "【直接记录】外围异常折射证据：古渡深层信匣未名压迫残录（环境特征：信匣开启瞬间周遭灯焰微伏，随即平稳）。【间接佐证】历史矛盾：前代注释将其视为自然衰变，后世批注则怀疑存在外围折射。【历史推断】该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。【未知留白】记录缺失：记录者未留下任何实体形态或名号描述；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "originalEvidence": "外围异常折射证据：古渡深层信匣未名压迫残录（环境特征：信匣开启瞬间周遭灯焰微伏，随即平稳）。",
    "initialInterpretation": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：记录者未留下任何实体形态或名号描述；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。"
    ],
    "directRecord": "外围异常折射证据：古渡深层信匣未名压迫残录（环境特征：信匣开启瞬间周遭灯焰微伏，随即平稳）。",
    "indirectEvidence": "历史矛盾：前代注释将其视为自然衰变，后世批注则怀疑存在外围折射。",
    "historicalInference": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "记录缺失：记录者未留下任何实体形态或名号描述；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h44_weird_ancestor_seat_06",
    "title": "诡异始祖外围异常折射档案·第6席",
    "mapId": "xi_m14_beyond_shore_wilds",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H44】外围异常折射证据：彼岸断层『空间法则远距碾平』静态残影（环境特征：断层岩面光滑如镜，无任何常规兵戈凿痕）。",
    "discoveryText": "【直接记录】外围异常折射证据：彼岸断层『空间法则远距碾平』静态残影（环境特征：断层岩面光滑如镜，无任何常规兵戈凿痕）。【间接佐证】历史矛盾：残影特征远异于常规仙帝战痕，但无法确认具体境界层级与归属。【历史推断】该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。【未知留白】记录缺失：残影形成年代与衰减过程记录缺失；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "originalEvidence": "外围异常折射证据：彼岸断层『空间法则远距碾平』静态残影（环境特征：断层岩面光滑如镜，无任何常规兵戈凿痕）。",
    "initialInterpretation": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：残影形成年代与衰减过程记录缺失；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。"
    ],
    "directRecord": "外围异常折射证据：彼岸断层『空间法则远距碾平』静态残影（环境特征：断层岩面光滑如镜，无任何常规兵戈凿痕）。",
    "indirectEvidence": "历史矛盾：残影特征远异于常规仙帝战痕，但无法确认具体境界层级与归属。",
    "historicalInference": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "记录缺失：残影形成年代与衰减过程记录缺失；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h45_weird_ancestor_seat_07",
    "title": "诡异始祖外围异常折射档案·第7席",
    "mapId": "xi_m15_endless_ferry",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H45】外围异常折射证据：古渡深层记录匣『纪元更迭暗潮异常加速』间接读数（环境特征：渡站石柱铭文在读档时出现轻微相位错位）。",
    "discoveryText": "【直接记录】外围异常折射证据：古渡深层记录匣『纪元更迭暗潮异常加速』间接读数（环境特征：渡站石柱铭文在读档时出现轻微相位错位）。【间接佐证】历史矛盾：不同渡站抄本对暗潮加速幅度的记载存在无法消除的出入。【历史推断】该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。【未知留白】记录缺失：原始采集站点早已毁坏，仅存转抄摘要；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "originalEvidence": "外围异常折射证据：古渡深层记录匣『纪元更迭暗潮异常加速』间接读数（环境特征：渡站石柱铭文在读档时出现轻微相位错位）。",
    "initialInterpretation": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "记录缺失：原始采集站点早已毁坏，仅存转抄摘要；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。"
    ],
    "directRecord": "外围异常折射证据：古渡深层记录匣『纪元更迭暗潮异常加速』间接读数（环境特征：渡站石柱铭文在读档时出现轻微相位错位）。",
    "indirectEvidence": "历史矛盾：不同渡站抄本对暗潮加速幅度的记载存在无法消除的出入。",
    "historicalInference": "该记录为与诡异始祖相关的外围异常折射记录，第1至第7席仅为档案编号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "记录缺失：原始采集站点早已毁坏，仅存转抄摘要；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  // =========================================================================
  // Stage XI-17-P2-F3-C2: Ch1 & Ch2 13 Side Clues + 10 Hidden Event Clues = 23 Clues
  // =========================================================================
  {
    "id": "clue_xi_s01_post_cataclysm_life",
    "title": "余烬灾后驻留日常遗存档案",
    "mapId": "xi_m01_ember_wasteland",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S01】余烬荒原旧营坑内出土大量灾后日常器皿与残破行囊。",
    "discoveryText": "【直接记录】余烬荒原旧营坑内出土大量灾后日常器皿与残破行囊。【间接佐证】器皿烧灼痕迹与常规战后余波一致，不含未知年代阵纹。【历史推断】灾变后曾有零散幸存者在荒原外围短暂驻留。【未知留白】这批驻留者的最终去向尚未查明。",
    "originalEvidence": "余烬荒原旧营坑内出土大量灾后日常器皿与残破行囊。",
    "initialInterpretation": "灾变后曾有零散幸存者在荒原外围短暂驻留。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "这批驻留者的最终去向尚未查明。"
    ],
    "directRecord": "余烬荒原旧营坑内出土大量灾后日常器皿与残破行囊。",
    "indirectEvidence": "器皿烧灼痕迹与常规战后余波一致，不含未知年代阵纹。",
    "historicalInference": "灾变后曾有零散幸存者在荒原外围短暂驻留。",
    "unknownInfo": "这批驻留者的最终去向尚未查明。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1500000000000000
  },
  {
    "id": "clue_xi_s02_coastal_expedition_logs",
    "title": "血色海岸早期探索队日志匣档案",
    "mapId": "xi_m02_crimson_coast",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S02】血色海岸防水日志匣记录早期探索队遭遇潮汐环境畸变与远距空间折射。",
    "discoveryText": "【直接记录】血色海岸防水日志匣记录早期探索队遭遇潮汐环境畸变与远距空间折射。【间接佐证】日志日期早于拾烬盟进驻海岸的时间。【历史推断】血色海岸在更早时期便已并存环境与空间两类异常。【未知留白】失踪探索队最终撤离或遇难的确切位置仍为空白。",
    "originalEvidence": "血色海岸防水日志匣记录早期探索队遭遇潮汐环境畸变与远距空间折射。",
    "initialInterpretation": "血色海岸在更早时期便已并存环境与空间两类异常。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "失踪探索队最终撤离或遇难的确切位置仍为空白。"
    ],
    "directRecord": "血色海岸防水日志匣记录早期探索队遭遇潮汐环境畸变与远距空间折射。",
    "indirectEvidence": "日志日期早于拾烬盟进驻海岸的时间。",
    "historicalInference": "血色海岸在更早时期便已并存环境与空间两类异常。",
    "unknownInfo": "失踪探索队最终撤离或遇难的确切位置仍为空白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1550000000000000
  },
  {
    "id": "clue_xi_s03_ancient_road_fracture",
    "title": "断界石原古代交通石道断裂档案",
    "mapId": "xi_m04_fractured_stone_plain",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S03】断界石原古代石道呈规则错位断裂，里程碑刻度发生空间折叠。",
    "discoveryText": "【直接记录】断界石原古代石道呈规则错位断裂，里程碑刻度发生空间折叠。【间接佐证】石道材质与后续失落天城外围接驳工艺存在微弱相似性。【历史推断】此地曾为古代外围交通要道，后因空间异常中断。【未知留白】导致石道断裂的空间异常触发时间仍未确定。",
    "originalEvidence": "断界石原古代石道呈规则错位断裂，里程碑刻度发生空间折叠。",
    "initialInterpretation": "此地曾为古代外围交通要道，后因空间异常中断。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "导致石道断裂的空间异常触发时间仍未确定。"
    ],
    "directRecord": "断界石原古代石道呈规则错位断裂，里程碑刻度发生空间折叠。",
    "indirectEvidence": "石道材质与后续失落天城外围接驳工艺存在微弱相似性。",
    "historicalInference": "此地曾为古代外围交通要道，后因空间异常中断。",
    "unknownInfo": "导致石道断裂的空间异常触发时间仍未确定。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1600000000000000
  },
  {
    "id": "clue_xi_s04_palace_defense_mechanism",
    "title": "外围古殿守护阵核机制档案",
    "mapId": "xi_m03_ancient_palace_ruins",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S04】古殿外廊机关门仅拦截失控异常波动，不主动攻击常规探索者。",
    "discoveryText": "【直接记录】古殿外廊机关门仅拦截失控异常波动，不主动攻击常规探索者。【间接佐证】守望阵核与测脉铜仪共用同一套外围低功耗供能纹路。【历史推断】古殿守护机制旨在保护古代观测记录免受侵蚀。【未知留白】布设守望阵核的原始工匠所属文明尚无铭文确认。",
    "originalEvidence": "古殿外廊机关门仅拦截失控异常波动，不主动攻击常规探索者。",
    "initialInterpretation": "古殿守护机制旨在保护古代观测记录免受侵蚀。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "布设守望阵核的原始工匠所属文明尚无铭文确认。"
    ],
    "directRecord": "古殿外廊机关门仅拦截失控异常波动，不主动攻击常规探索者。",
    "indirectEvidence": "守望阵核与测脉铜仪共用同一套外围低功耗供能纹路。",
    "historicalInference": "古殿守护机制旨在保护古代观测记录免受侵蚀。",
    "unknownInfo": "布设守望阵核的原始工匠所属文明尚无铭文确认。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1650000000000000
  },
  {
    "id": "clue_xi_s05_alliance_supply_record",
    "title": "拾烬盟余烬外围补给受损清册",
    "mapId": "xi_m01_ember_wasteland",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S05】余烬中继储物点发现蚀痕会外围小队劫掠常规观测补给的痕迹。",
    "discoveryText": "【直接记录】余烬中继储物点发现蚀痕会外围小队劫掠常规观测补给的痕迹。【间接佐证】劫掠者刻意破坏封存标识，却对核心测绘数据毫无兴趣。【历史推断】蚀痕会在第一篇仅关注易变现遗迹资源与表层异常器物。【未知留白】蚀痕会外围据点的完整分布图尚未掌握。",
    "originalEvidence": "余烬中继储物点发现蚀痕会外围小队劫掠常规观测补给的痕迹。",
    "initialInterpretation": "蚀痕会在第一篇仅关注易变现遗迹资源与表层异常器物。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "蚀痕会外围据点的完整分布图尚未掌握。"
    ],
    "directRecord": "余烬中继储物点发现蚀痕会外围小队劫掠常规观测补给的痕迹。",
    "indirectEvidence": "劫掠者刻意破坏封存标识，却对核心测绘数据毫无兴趣。",
    "historicalInference": "蚀痕会在第一篇仅关注易变现遗迹资源与表层异常器物。",
    "unknownInfo": "蚀痕会外围据点的完整分布图尚未掌握。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1700000000000000
  },
  {
    "id": "clue_xi_s06_pre_cataclysm_addendum",
    "title": "余烬与海岸早纪年代补遗档案",
    "mapId": "xi_m03_ancient_palace_ruins",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S06】古殿偏室纪年匣存有两段早于已知灾变年代的外围观测注脚。",
    "discoveryText": "【直接记录】古殿偏室纪年匣存有两段早于已知灾变年代的外围观测注脚。【间接佐证】拓片与血色海岸碑刻在时间刻度上形成弱互证。【历史推断】第一篇外围区域的异常观测传统可能早于已知灾变。【未知留白】这些异常是否与后续文明衰退存在同一源头仍无定论。",
    "originalEvidence": "古殿偏室纪年匣存有两段早于已知灾变年代的外围观测注脚。",
    "initialInterpretation": "第一篇外围区域的异常观测传统可能早于已知灾变。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "这些异常是否与后续文明衰退存在同一源头仍无定论。"
    ],
    "directRecord": "古殿偏室纪年匣存有两段早于已知灾变年代的外围观测注脚。",
    "indirectEvidence": "拓片与血色海岸碑刻在时间刻度上形成弱互证。",
    "historicalInference": "第一篇外围区域的异常观测传统可能早于已知灾变。",
    "unknownInfo": "这些异常是否与后续文明衰退存在同一源头仍无定论。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1750000000000000
  },
  {
    "id": "clue_xi_s07_sky_city_daily_life",
    "title": "失落天城旧民分批撤离手记",
    "mapId": "xi_m05_lost_sky_city",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S07】天城民居玉简记载普通修行者与工匠分批有序撤离城区的日常账目。",
    "discoveryText": "【直接记录】天城民居玉简记载普通修行者与工匠分批有序撤离城区的日常账目。【间接佐证】撤离记录跨越数代，而非单一日期的仓促弃城。【历史推断】失落天城的衰退呈现渐进断层特征。【未知留白】旧民撤离后的最终聚居去向已无记录。",
    "originalEvidence": "天城民居玉简记载普通修行者与工匠分批有序撤离城区的日常账目。",
    "initialInterpretation": "失落天城的衰退呈现渐进断层特征。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "旧民撤离后的最终聚居去向已无记录。"
    ],
    "directRecord": "天城民居玉简记载普通修行者与工匠分批有序撤离城区的日常账目。",
    "indirectEvidence": "撤离记录跨越数代，而非单一日期的仓促弃城。",
    "historicalInference": "失落天城的衰退呈现渐进断层特征。",
    "unknownInfo": "旧民撤离后的最终聚居去向已无记录。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_s08_forging_preservation",
    "title": "炼器文明材料封存工艺考",
    "mapId": "xi_m05_lost_sky_city",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S08】天城试材架保存炼器文明低温封存器胚与防腐淬火铭文。",
    "discoveryText": "【直接记录】天城试材架保存炼器文明低温封存器胚与防腐淬火铭文。【间接佐证】工艺体系完全独立于阵法、修行、生命与观测四脉。【历史推断】炼器文明侧重器物结构保存与材料稳定性技术。【未知留白】部分高阶古代合金的原始提纯配方已缺损。",
    "originalEvidence": "天城试材架保存炼器文明低温封存器胚与防腐淬火铭文。",
    "initialInterpretation": "炼器文明侧重器物结构保存与材料稳定性技术。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "部分高阶古代合金的原始提纯配方已缺损。"
    ],
    "directRecord": "天城试材架保存炼器文明低温封存器胚与防腐淬火铭文。",
    "indirectEvidence": "工艺体系完全独立于阵法、修行、生命与观测四脉。",
    "historicalInference": "炼器文明侧重器物结构保存与材料稳定性技术。",
    "unknownInfo": "部分高阶古代合金的原始提纯配方已缺损。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1850000000000000
  },
  {
    "id": "clue_xi_s09_stele_damage_causes",
    "title": "无字碑林三类损毁成因对照档案",
    "mapId": "xi_m06_wordless_stele_forest",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S09】无字碑林并存自然风化剥落、异常侵蚀模糊与主动石匣封存三类残碑。",
    "discoveryText": "【直接记录】无字碑林并存自然风化剥落、异常侵蚀模糊与主动石匣封存三类残碑。【间接佐证】主动封存碑面反倒保留了最完整的非文字观测刻度。【历史推断】记录断层由多重因素叠加造成，不能归咎于单一势力抹除。【未知留白】主动封存这批碑文的观测文明末期维护者去向未明。",
    "originalEvidence": "无字碑林并存自然风化剥落、异常侵蚀模糊与主动石匣封存三类残碑。",
    "initialInterpretation": "记录断层由多重因素叠加造成，不能归咎于单一势力抹除。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "主动封存这批碑文的观测文明末期维护者去向未明。"
    ],
    "directRecord": "无字碑林并存自然风化剥落、异常侵蚀模糊与主动石匣封存三类残碑。",
    "indirectEvidence": "主动封存碑面反倒保留了最完整的非文字观测刻度。",
    "historicalInference": "记录断层由多重因素叠加造成，不能归咎于单一势力抹除。",
    "unknownInfo": "主动封存这批碑文的观测文明末期维护者去向未明。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1900000000000000
  },
  {
    "id": "clue_xi_s10_cultivation_civ_theory",
    "title": "修行文明演武行气理念残卷",
    "mapId": "xi_m07_myriad_laws_ruins",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S10】万法遗墟碑廊保存修行文明关于气血运转与神念稳态的残缺行气图。",
    "discoveryText": "【直接记录】万法遗墟碑廊保存修行文明关于气血运转与神念稳态的残缺行气图。【间接佐证】其行气法门注重自身道基稳固，不依赖外在阵器或炼丹体系。【历史推断】修行文明探索以个体修行体系抵御外围异常扰动的独立道路。【未知留白】该文明最高阶传承残篇已随遗墟坍塌遗失。",
    "originalEvidence": "万法遗墟碑廊保存修行文明关于气血运转与神念稳态的残缺行气图。",
    "initialInterpretation": "修行文明探索以个体修行体系抵御外围异常扰动的独立道路。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "该文明最高阶传承残篇已随遗墟坍塌遗失。"
    ],
    "directRecord": "万法遗墟碑廊保存修行文明关于气血运转与神念稳态的残缺行气图。",
    "indirectEvidence": "其行气法门注重自身道基稳固，不依赖外在阵器或炼丹体系。",
    "historicalInference": "修行文明探索以个体修行体系抵御外围异常扰动的独立道路。",
    "unknownInfo": "该文明最高阶传承残篇已随遗墟坍塌遗失。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1950000000000000
  },
  {
    "id": "clue_xi_s11_life_civ_ecology",
    "title": "生命文明生态缓冲与灵种档案",
    "mapId": "xi_m08_silent_destruction_mts",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S11】寂灭山脉石室留存生命文明休眠灵种与生态缓冲古池结构。",
    "discoveryText": "【直接记录】寂灭山脉石室留存生命文明休眠灵种与生态缓冲古池结构。【间接佐证】缓冲古池在无人维护情况下仍维持着极低速率的自净循环。【历史推断】生命文明以生态韧性应对外围环境畸变，路线独立于其余四脉。【未知留白】部分沉眠灵种所需的原始地脉环境已不复存在。",
    "originalEvidence": "寂灭山脉石室留存生命文明休眠灵种与生态缓冲古池结构。",
    "initialInterpretation": "生命文明以生态韧性应对外围环境畸变，路线独立于其余四脉。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "部分沉眠灵种所需的原始地脉环境已不复存在。"
    ],
    "directRecord": "寂灭山脉石室留存生命文明休眠灵种与生态缓冲古池结构。",
    "indirectEvidence": "缓冲古池在无人维护情况下仍维持着极低速率的自净循环。",
    "historicalInference": "生命文明以生态韧性应对外围环境畸变，路线独立于其余四脉。",
    "unknownInfo": "部分沉眠灵种所需的原始地脉环境已不复存在。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 2000000000000000
  },
  {
    "id": "clue_xi_s12_five_civs_independence",
    "title": "古老祭坛五脉独立交流残账",
    "mapId": "xi_m09_ancient_altar",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S12】古老祭坛五方石柱各用独立历法与工艺标准，仅在交换残账中出现零星互借记录。",
    "discoveryText": "【直接记录】古老祭坛五方石柱各用独立历法与工艺标准，仅在交换残账中出现零星互借记录。【间接佐证】互借协议并无统一上级签署章印。【历史推断】五大文明曾存在阶段性技术交流，但始终各自独立，未曾组成统一组织。【未知留白】五脉在祭坛交汇时的具体历史契机仍待查证。",
    "originalEvidence": "古老祭坛五方石柱各用独立历法与工艺标准，仅在交换残账中出现零星互借记录。",
    "initialInterpretation": "五大文明曾存在阶段性技术交流，但始终各自独立，未曾组成统一组织。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "五脉在祭坛交汇时的具体历史契机仍待查证。"
    ],
    "directRecord": "古老祭坛五方石柱各用独立历法与工艺标准，仅在交换残账中出现零星互借记录。",
    "indirectEvidence": "互借协议并无统一上级签署章印。",
    "historicalInference": "五大文明曾存在阶段性技术交流，但始终各自独立，未曾组成统一组织。",
    "unknownInfo": "五脉在祭坛交汇时的具体历史契机仍待查证。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 2050000000000000
  },
  {
    "id": "clue_xi_s13_altar_substructure",
    "title": "古老祭坛地下早纪观测缝档案",
    "mapId": "xi_m09_ancient_altar",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S13】古老祭坛地下基室保留早于已知战争年代的阵法稳压结构与异常观测缝。",
    "discoveryText": "【直接记录】古老祭坛地下基室保留早于已知战争年代的阵法稳压结构与异常观测缝。【间接佐证】地下基室与地表五方祭坛属于不同时期叠建。【历史推断】在黑暗战争爆发前，祭坛所在区域便已受到异常波动影响。【未知留白】地下观测缝最初对准的异常源头方位尚未可知。",
    "originalEvidence": "古老祭坛地下基室保留早于已知战争年代的阵法稳压结构与异常观测缝。",
    "initialInterpretation": "在黑暗战争爆发前，祭坛所在区域便已受到异常波动影响。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "地下观测缝最初对准的异常源头方位尚未可知。"
    ],
    "directRecord": "古老祭坛地下基室保留早于已知战争年代的阵法稳压结构与异常观测缝。",
    "indirectEvidence": "地下基室与地表五方祭坛属于不同时期叠建。",
    "historicalInference": "在黑暗战争爆发前，祭坛所在区域便已受到异常波动影响。",
    "unknownInfo": "地下观测缝最初对准的异常源头方位尚未可知。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 2100000000000000
  },
  {
    "id": "clue_xi_h01_diluo_footprint",
    "title": "帝落者残堤脚印独立档案",
    "mapId": "xi_m01_ember_wasteland",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H01】残堤石面拓下清晰脚印轮廓，与古殿所录帝落时代遗痕存在时间呼应。",
    "discoveryText": "【直接记录】残堤石面拓下清晰脚印轮廓，与古殿所录帝落时代遗痕存在时间呼应。【间接佐证】焦痕不含常规黑暗污染特征，年代远早于近古战痕。【历史推断】帝落时代曾有绝世强者在界海与上苍外沿留下独行外围足迹（仅作历史痕迹记录，不补写未公开生平）。【未知留白】帝落者具体生平与未见诸原著史册的完整经历保持未知，绝不开放真身挑战。",
    "originalEvidence": "残堤石面拓下清晰脚印轮廓，与古殿所录帝落时代遗痕存在时间呼应。",
    "initialInterpretation": "帝落时代曾有绝世强者在界海与上苍外沿留下独行外围足迹（仅限外围历史痕迹记录）。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "帝落者具体生平与未见诸原著史册的完整经历保持未知，绝不补写或开放真身挑战。"
    ],
    "directRecord": "残堤石面拓下清晰脚印轮廓，与古殿所录帝落时代遗痕存在时间呼应。",
    "indirectEvidence": "焦痕不含常规黑暗污染特征，年代远早于近古战痕。",
    "historicalInference": "帝落时代曾有绝世强者在界海与上苍外沿留下独行外围足迹（仅限外围历史痕迹记录）。",
    "unknownInfo": "帝落者具体生平与未见诸原著史册的完整经历保持未知，绝不补写或开放真身挑战。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1800000000000000
  },
  {
    "id": "clue_xi_h02_first_expedition",
    "title": "拾烬盟第一次外围探索名册档案",
    "mapId": "xi_m01_ember_wasteland",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H02】远征名册记载沈砚最初仅率数名外围散修绘制余烬安全航路。",
    "discoveryText": "【直接记录】远征名册记载沈砚最初仅率数名外围散修绘制余烬安全航路。【间接佐证】草图上对未知异常已标出“绕行勿轻触”的克制守则。【历史推断】拾烬盟务实谨慎的探索传统源于第一次远征的惨痛教训。【未知留白】首批失联成员的最终下落已无从追查。",
    "originalEvidence": "远征名册记载沈砚最初仅率数名外围散修绘制余烬安全航路。",
    "initialInterpretation": "拾烬盟务实谨慎的探索传统源于第一次远征的惨痛教训。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "首批失联成员的最终下落已无从追查。"
    ],
    "directRecord": "远征名册记载沈砚最初仅率数名外围散修绘制余烬安全航路。",
    "indirectEvidence": "草图上对未知异常已标出“绕行勿轻触”的克制守则。",
    "historicalInference": "拾烬盟务实谨慎的探索传统源于第一次远征的惨痛教训。",
    "unknownInfo": "首批失联成员的最终下落已无从追查。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1600000000000000
  },
  {
    "id": "clue_xi_h03_ning_wei_notes",
    "title": "宁微早期史录原则手稿档案",
    "mapId": "xi_m02_crimson_coast",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H03】档案匣保存宁微最初确立“原始证词永不覆写、推论与史实分离”原则的手稿。",
    "discoveryText": "【直接记录】档案匣保存宁微最初确立“原始证词永不覆写、推论与史实分离”原则的手稿。【间接佐证】手稿边页已记有海岸时间错位的早期疑问。【历史推断】《上苍史录》的四层证据结构即脱胎于此份早期笔记。【未知留白】手稿中提及的一位早期同路史官去向未明。",
    "originalEvidence": "档案匣保存宁微最初确立“原始证词永不覆写、推论与史实分离”原则的手稿。",
    "initialInterpretation": "《上苍史录》的四层证据结构即脱胎于此份早期笔记。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "手稿中提及的一位早期同路史官去向未明。"
    ],
    "directRecord": "档案匣保存宁微最初确立“原始证词永不覆写、推论与史实分离”原则的手稿。",
    "indirectEvidence": "手稿边页已记有海岸时间错位的早期疑问。",
    "historicalInference": "《上苍史录》的四层证据结构即脱胎于此份早期笔记。",
    "unknownInfo": "手稿中提及的一位早期同路史官去向未明。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1650000000000000
  },
  {
    "id": "clue_xi_h04_gongshu_rig",
    "title": "公输朔古殿外围机括手记档案",
    "mapId": "xi_m03_ancient_palace_ruins",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H04】协助校准三枚错位铜枢后，机括恢复基础外围方位读数功能。",
    "discoveryText": "【直接记录】协助校准三枚错位铜枢后，机括恢复基础外围方位读数功能。【间接佐证】机括结构印证古代外围设施均严格限制在只读观测权限。【历史推断】公输朔此后修复失落天城与 M16 设施的工艺经验源于此次突破。【未知留白】机括原件所属古代工坊的确切年代仍为空白。",
    "originalEvidence": "协助校准三枚错位铜枢后，机括恢复基础外围方位读数功能。",
    "initialInterpretation": "公输朔此后修复失落天城与 M16 设施的工艺经验源于此次突破。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "机括原件所属古代工坊的确切年代仍为空白。"
    ],
    "directRecord": "协助校准三枚错位铜枢后，机括恢复基础外围方位读数功能。",
    "indirectEvidence": "机括结构印证古代外围设施均严格限制在只读观测权限。",
    "historicalInference": "公输朔此后修复失落天城与 M16 设施的工艺经验源于此次突破。",
    "unknownInfo": "机括原件所属古代工坊的确切年代仍为空白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 1750000000000000
  },
  {
    "id": "clue_xi_h05_skull_zone",
    "title": "禁区之主头骨禁区外围史闻档案",
    "mapId": "xi_m05_lost_sky_city",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H05】失落天城高塔残阁封存一份与头骨禁区相关的外围观测拓片及编号题注（传闻严格归入间接证据/推论）。",
    "discoveryText": "【直接记录】失落天城高塔残阁封存一份与头骨禁区相关的外围观测拓片及编号题注。【间接佐证】拓片旁注转引有『禁区之主曾遭黑暗重创、以残躯守护禁区旧域』之外围史闻传抄，其标注观测年代早于第三篇古战场主体遗迹。【历史推断】依据传闻旁注与观测年代推断，禁区旧域历史渊源远比表层废墟久远，但是否确曾遭特定时期重创仍属外围史闻推论。【未知留白】传闻实情、禁区之主过往未见诸文献的具体战况与细节严格留白，绝不开放真身挑战。",
    "originalEvidence": "失落天城高塔残阁封存一份与头骨禁区相关的外围观测拓片及编号题注。",
    "initialInterpretation": "依据传闻旁注与观测年代推断，禁区旧域的历史渊源远比表层废墟久远，相关重创传闻属外围史闻推论而非直接目击实证。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "传闻真伪与禁区之主过往未见诸原著文献的具体战况细节严格留白，绝不开放真身挑战。"
    ],
    "directRecord": "失落天城高塔残阁封存一份与头骨禁区相关的外围观测拓片及编号题注。",
    "indirectEvidence": "拓片旁注转引有『禁区之主曾遭黑暗重创、以残躯守护禁区旧域』之外围史闻传抄，标注观测年代早于第三篇古战场主体遗迹。",
    "historicalInference": "依据传闻旁注与观测年代推断，禁区旧域的历史渊源远比表层废墟久远，但相关重创传闻属外围史闻推论，不作为直接史实断言。",
    "unknownInfo": "传闻真伪与禁区之主过往未见诸原著文献的具体战况细节严格留白，绝不开放真身挑战。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 2000000000000000
  },
  {
    "id": "clue_xi_h06_hunyuan_log",
    "title": "混元仙王界海漂泊航录档案",
    "mapId": "xi_m05_lost_sky_city",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H06】玉简留存混元仙王早年于界海漂泊时期的外围航行见闻摘录。",
    "discoveryText": "【直接记录】玉简留存混元仙王早年于界海漂泊时期的外围航行见闻摘录。【间接佐证】航标刻度与天城观测设施存在跨地域呼应。【历史推断】界海诸域与上苍外围在古老年代曾偶有漂泊强者留下足迹。【未知留白】玉简缺失的后半卷所记界海深处见闻已不可考。",
    "originalEvidence": "玉简留存混元仙王早年于界海漂泊时期的外围航行见闻摘录。",
    "initialInterpretation": "界海诸域与上苍外围在古老年代曾偶有漂泊强者留下足迹。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "玉简缺失的后半卷所记界海深处见闻已不可考。"
    ],
    "directRecord": "玉简留存混元仙王早年于界海漂泊时期的外围航行见闻摘录。",
    "indirectEvidence": "航标刻度与天城观测设施存在跨地域呼应。",
    "historicalInference": "界海诸域与上苍外围在古老年代曾偶有漂泊强者留下足迹。",
    "unknownInfo": "玉简缺失的后半卷所记界海深处见闻已不可考。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 2050000000000000
  },
  {
    "id": "clue_xi_h07_kunpengzi_nest",
    "title": "鲲鹏子阴阳羽纹归途纪要",
    "mapId": "xi_m07_myriad_laws_ruins",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H07】石壁羽纹与残简记载鲲鹏子追寻一脉旧源的外围行迹。",
    "discoveryText": "【直接记录】石壁羽纹与残简记载鲲鹏子追寻一脉旧源的外围行迹。【间接佐证】刻痕旁留有修行文明后世学者对其阴阳道韵的旁注。【历史推断】鲲鹏一脉的远古传承曾与上苍外围留下零星历史交集。【未知留白】鲲鹏子后续归途的未公开细节保持未知。",
    "originalEvidence": "石壁羽纹与残简记载鲲鹏子追寻一脉旧源的外围行迹。",
    "initialInterpretation": "鲲鹏一脉的远古传承曾与上苍外围留下零星历史交集。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "鲲鹏子后续归途的未公开细节保持未知。"
    ],
    "directRecord": "石壁羽纹与残简记载鲲鹏子追寻一脉旧源的外围行迹。",
    "indirectEvidence": "刻痕旁留有修行文明后世学者对其阴阳道韵的旁注。",
    "historicalInference": "鲲鹏一脉的远古传承曾与上苍外围留下零星历史交集。",
    "unknownInfo": "鲲鹏子后续归途的未公开细节保持未知。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 2100000000000000
  },
  {
    "id": "clue_xi_h08_bird_elder_fragment",
    "title": "鸟爷断碑失忆口述残篇",
    "mapId": "xi_m06_wordless_stele_forest",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H08】口述残篇以零散片段提及昔年岁月沧桑与记忆失落之憾，与鸟爷旧史特征相符。",
    "discoveryText": "【直接记录】口述残篇以零散片段提及昔年岁月沧桑与记忆失落之憾，与鸟爷旧史特征相符。【间接佐证】残篇中多处纪年彼此错位，恰体现失忆者的主观记忆断层。【历史推断】漫长纪元更迭不仅毁坏器物，亦令亲历者的记忆产生难以弥合的残缺。【未知留白】鸟爷原著未详述之更早期身份细节绝不擅自补写。",
    "originalEvidence": "口述残篇以零散片段提及昔年岁月沧桑与记忆失落之憾，与鸟爷旧史特征相符。",
    "initialInterpretation": "漫长纪元更迭不仅毁坏器物，亦令亲历者的记忆产生难以弥合的残缺。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "鸟爷原著未详述之更早期身份细节绝不擅自补写。"
    ],
    "directRecord": "口述残篇以零散片段提及昔年岁月沧桑与记忆失落之憾，与鸟爷旧史特征相符。",
    "indirectEvidence": "残篇中多处纪年彼此错位，恰体现失忆者的主观记忆断层。",
    "historicalInference": "漫长纪元更迭不仅毁坏器物，亦令亲历者的记忆产生难以弥合的残缺。",
    "unknownInfo": "鸟爷原著未详述之更早期身份细节绝不擅自补写。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 2150000000000000
  },
  {
    "id": "clue_xi_h09_immortal_gold_record",
    "title": "仙金道人仙金年代鉴定旧录",
    "mapId": "xi_m05_lost_sky_city",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H09】旧录记载仙金道人相关的仙金遗物特征及界海往事旁证。",
    "discoveryText": "【直接记录】旧录记载仙金道人相关的仙金遗物特征及界海往事旁证。【间接佐证】公输朔以炼器文明尺度校验，确认其材质年代早于天城末期。【历史推断】仙金奇物与古代炼器体系在外围遗迹中留有独立的历史印记。【未知留白】仙金道人完整行迹与未见史册之秘辛保持未知。",
    "originalEvidence": "旧录记载仙金道人相关的仙金遗物特征及界海往事旁证。",
    "initialInterpretation": "仙金奇物与古代炼器体系在外围遗迹中留有独立的历史印记。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "仙金道人完整行迹与未见史册之秘辛保持未知。"
    ],
    "directRecord": "旧录记载仙金道人相关的仙金遗物特征及界海往事旁证。",
    "indirectEvidence": "公输朔以炼器文明尺度校验，确认其材质年代早于天城末期。",
    "historicalInference": "仙金奇物与古代炼器体系在外围遗迹中留有独立的历史印记。",
    "unknownInfo": "仙金道人完整行迹与未见史册之秘辛保持未知。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 2200000000000000
  },
  {
    "id": "clue_xi_h10_five_civ_parallel",
    "title": "祭坛五脉并行异常研究摘要",
    "mapId": "xi_m09_ancient_altar",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H10】五份摘要各自从炼器、阵法、修行、生命、观测角度描述外围异常。",
    "discoveryText": "【直接记录】五份摘要各自从炼器、阵法、修行、生命、观测角度描述外围异常。【间接佐证】五脉之间并无统属关系，却不约而同采用保守的外围研究策略。【历史推断】并行研究印证五大文明独立演进且各具局限。【未知留白】五脉未能彻底解开异常根源的具体障碍各自不同且多已失载。",
    "originalEvidence": "五份摘要各自从炼器、阵法、修行、生命、观测角度描述外围异常。",
    "initialInterpretation": "并行研究印证五大文明独立演进且各具局限。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "五脉未能彻底解开异常根源的具体障碍各自不同且多已失载。"
    ],
    "directRecord": "五份摘要各自从炼器、阵法、修行、生命、观测角度描述外围异常。",
    "indirectEvidence": "五脉之间并无统属关系，却不约而同采用保守的外围研究策略。",
    "historicalInference": "并行研究印证五大文明独立演进且各具局限。",
    "unknownInfo": "五脉未能彻底解开异常根源的具体障碍各自不同且多已失载。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 2250000000000000
  },
  // =========================================================================
  // Stage XI-17-P2-F3-C3: 第五篇 13 条历史线索（6 支线 + 7 隐藏事件）
  // =========================================================================
  {
    "id": "clue_xi_s27_aux_mirror_network",
    "title": "备用辅镜塔冗余校准档案",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S27】M16 主观测中枢之外分布着三座备用辅镜塔，用于分担外围长基线校准负荷。",
    "discoveryText": "【直接记录】M16 主观测中枢之外分布着三座备用辅镜塔，用于分担外围长基线校准负荷。【间接佐证】辅镜塔与主阵采用同源外围读档接口，无任何深域通道功能。【历史推断】古代观测体系刻意设计了多层外围冗余以防单点失效。【未知留白】辅镜塔停摆前的最后一次全网校准记录已缺失。",
    "originalEvidence": "M16 主观测中枢之外分布着三座备用辅镜塔，用于分担外围长基线校准负荷。",
    "initialInterpretation": "古代观测体系刻意设计了多层外围冗余以防单点失效。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "辅镜塔停摆前的最后一次全网校准记录已缺失。"
    ],
    "directRecord": "M16 主观测中枢之外分布着三座备用辅镜塔，用于分担外围长基线校准负荷。",
    "indirectEvidence": "辅镜塔与主阵采用同源外围读档接口，无任何深域通道功能。",
    "historicalInference": "古代观测体系刻意设计了多层外围冗余以防单点失效。",
    "unknownInfo": "辅镜塔停摆前的最后一次全网校准记录已缺失。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3400000000000000
  },
  {
    "id": "clue_xi_s28_last_sealed_plates",
    "title": "中断前夕三枚封存晶板记录",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S28】源头回响区边缘封存着三枚中断前夕的记录晶板，保留残缺时间戳。",
    "discoveryText": "【直接记录】源头回响区边缘封存着三枚中断前夕的记录晶板，保留残缺时间戳。【间接佐证】三枚晶板的封存时间并不重合，显示观测队系分批停止外围作业。【历史推断】古代调查中断并非单一瞬间的全面覆灭。【未知留白】三枚晶板之后是否还有未封存的草稿已无从查考。",
    "originalEvidence": "源头回响区边缘封存着三枚中断前夕的记录晶板，保留残缺时间戳。",
    "initialInterpretation": "古代调查中断并非单一瞬间的全面覆灭。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "三枚晶板之后是否还有未封存的草稿已无从查考。"
    ],
    "directRecord": "源头回响区边缘封存着三枚中断前夕的记录晶板，保留残缺时间戳。",
    "indirectEvidence": "三枚晶板的封存时间并不重合，显示观测队系分批停止外围作业。",
    "historicalInference": "古代调查中断并非单一瞬间的全面覆灭。",
    "unknownInfo": "三枚晶板之后是否还有未封存的草稿已无从查考。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3500000000000000
  },
  {
    "id": "clue_xi_s29_outer_silent_buffer",
    "title": "回响之外静默带缓冲界标档",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S29】M16 最外缘静默带连续十余里无异常波纹读数，界标刻文清晰。",
    "discoveryText": "【直接记录】M16 最外缘静默带连续十余里无异常波纹读数，界标刻文清晰。【间接佐证】界标连线恰好位于 M16 与 M17 受限参照边界之间。【历史推断】静默带为古代观测者预留的外围安全缓冲区。【未知留白】缓冲区外侧更深层的封印运行机制不可探知。",
    "originalEvidence": "M16 最外缘静默带连续十余里无异常波纹读数，界标刻文清晰。",
    "initialInterpretation": "静默带为古代观测者预留的外围安全缓冲区。",
    "confidenceLevel": "high",
    "unresolvedQuestions": [
      "缓冲区外侧更深层的封印运行机制不可探知。"
    ],
    "directRecord": "M16 最外缘静默带连续十余里无异常波纹读数，界标刻文清晰。",
    "indirectEvidence": "界标连线恰好位于 M16 与 M17 受限参照边界之间。",
    "historicalInference": "静默带为古代观测者预留的外围安全缓冲区。",
    "unknownInfo": "缓冲区外侧更深层的封印运行机制不可探知。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3600000000000000
  },
  {
    "id": "clue_xi_s30_scar_cult_dissolution",
    "title": "蚀痕会M16外围瓦解实证档案",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S30】M16 外围营地发现蚀痕会最后一批溃散成员遗弃的封存调查箱与简易警戒阵残骸。",
    "discoveryText": "【直接记录】M16 外围营地发现蚀痕会最后一批溃散成员遗弃的封存调查箱与简易警戒阵残骸。【间接佐证】箱内仅存外围盗掘账本，印证其已彻底丧失在 M16 的活动能力。【历史推断】蚀痕会因误判异常与内讧彻底瓦解，原创对立势力线正式收束。【未知留白】零散逃逸成员是否仍在外围边缘流窜已无组织威胁。",
    "originalEvidence": "M16 外围营地发现蚀痕会最后一批溃散成员遗弃的封存调查箱与简易警戒阵残骸。",
    "initialInterpretation": "蚀痕会因误判异常与内讧彻底瓦解，原创对立势力线正式收束。",
    "confidenceLevel": "high",
    "unresolvedQuestions": [
      "零散逃逸成员是否仍在外围边缘流窜已无组织威胁。"
    ],
    "directRecord": "M16 外围营地发现蚀痕会最后一批溃散成员遗弃的封存调查箱与简易警戒阵残骸。",
    "indirectEvidence": "箱内仅存外围盗掘账本，印证其已彻底丧失在 M16 的活动能力。",
    "historicalInference": "蚀痕会因误判异常与内讧彻底瓦解，原创对立势力线正式收束。",
    "unknownInfo": "零散逃逸成员是否仍在外围边缘流窜已无组织威胁。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3700000000000000
  },
  {
    "id": "clue_xi_s31_five_civ_parallel_epilogue",
    "title": "五文明终章并行校验总卷",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S31】炼器、阵法、修行、生命、观测五脉外围样本在 M16 校验台完成并列比对。",
    "discoveryText": "【直接记录】炼器、阵法、修行、生命、观测五脉外围样本在 M16 校验台完成并列比对。【间接佐证】五脉样本在抗蚀与观测校准上互有增益，但底层体系各自独立。【历史推断】五文明虽非统一组织，其外围技术成果在终章调查中具备并行参照价值。【未知留白】五文明各自鼎盛时期的完整传承全貌仍无法复原。",
    "originalEvidence": "炼器、阵法、修行、生命、观测五脉外围样本在 M16 校验台完成并列比对。",
    "initialInterpretation": "五文明虽非统一组织，其外围技术成果在终章调查中具备并行参照价值。",
    "confidenceLevel": "high",
    "unresolvedQuestions": [
      "五文明各自鼎盛时期的完整传承全貌仍无法复原。"
    ],
    "directRecord": "炼器、阵法、修行、生命、观测五脉外围样本在 M16 校验台完成并列比对。",
    "indirectEvidence": "五脉样本在抗蚀与观测校准上互有增益，但底层体系各自独立。",
    "historicalInference": "五文明虽非统一组织，其外围技术成果在终章调查中具备并行参照价值。",
    "unknownInfo": "五文明各自鼎盛时期的完整传承全貌仍无法复原。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3800000000000000
  },
  {
    "id": "clue_xi_s32_ash_alliance_watch",
    "title": "拾烬盟M16永久守望哨站封存录",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-S32】击败无名投影并显现高原坐标后，拾烬盟在 M16 外围立下永久观测哨站并封存总考正本。",
    "discoveryText": "【直接记录】击败无名投影并显现高原坐标后，拾烬盟在 M16 外围立下永久观测哨站并封存总考正本。【间接佐证】观测中枢已切换至低功耗长期守望模式，未触及任何深层封印。【历史推断】拾烬盟将在外围长期守望，等待属于未来的下一卷调查契机。【未知留白】诡异高原内部情形与何时启封坐标留待未来篇章。",
    "originalEvidence": "击败无名投影并显现高原坐标后，拾烬盟在 M16 外围立下永久观测哨站并封存总考正本。",
    "initialInterpretation": "拾烬盟将在外围长期守望，等待属于未来的下一卷调查契机。",
    "confidenceLevel": "high",
    "unresolvedQuestions": [
      "诡异高原内部情形与何时启封坐标留待未来篇章。"
    ],
    "directRecord": "击败无名投影并显现高原坐标后，拾烬盟在 M16 外围立下永久观测哨站并封存总考正本。",
    "indirectEvidence": "观测中枢已切换至低功耗长期守望模式，未触及任何深层封印。",
    "historicalInference": "拾烬盟将在外围长期守望，等待属于未来的下一卷调查契机。",
    "unknownInfo": "诡异高原内部情形与何时启封坐标留待未来篇章。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 4000000000000000
  },
  {
    "id": "clue_xi_h25_shen_yan_survey",
    "title": "沈砚：最后一次外围勘察档案",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H25】总勘测图精确标明十六张正式外围地图的探索路径与安全退守线。",
    "discoveryText": "【直接记录】总勘测图精确标明十六张正式外围地图的探索路径与安全退守线。【间接佐证】图末以红笔醒目圈出 M17 不可越界红线。【历史推断】沈砚与拾烬盟已完成本阶段外围探路者的勘察任务。【未知留白】边界更深处的地貌严格留白不画。",
    "originalEvidence": "总勘测图精确标明十六张正式外围地图的探索路径与安全退守线。",
    "initialInterpretation": "沈砚与拾烬盟已完成本阶段外围探路者的勘察任务。",
    "confidenceLevel": "high",
    "unresolvedQuestions": [
      "边界更深处的地貌严格留白不画。"
    ],
    "directRecord": "总勘测图精确标明十六张正式外围地图的探索路径与安全退守线。",
    "indirectEvidence": "图末以红笔醒目圈出 M17 不可越界红线。",
    "historicalInference": "沈砚与拾烬盟已完成本阶段外围探路者的勘察任务。",
    "unknownInfo": "边界更深处的地貌严格留白不画。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3600000000000000
  },
  {
    "id": "clue_xi_h26_ning_wei_master",
    "title": "宁微：上苍外围历史总考档案",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H26】总录完整保存直接记录、间接证据、历史推论与未知信息四栏架构。",
    "discoveryText": "【直接记录】总录完整保存直接记录、间接证据、历史推论与未知信息四栏架构。【间接佐证】全卷零删改任何第一至第五篇原始证据。【历史推断】客观保全不确定性与矛盾本身，正是外围史官留给后世最珍贵的遗产。【未知留白】全卷仍明确标出多项尚未证实的终极历史空白。",
    "originalEvidence": "总录完整保存直接记录、间接证据、历史推论与未知信息四栏架构。",
    "initialInterpretation": "客观保全不确定性与矛盾本身，正是外围史官留给后世最珍贵的遗产。",
    "confidenceLevel": "high",
    "unresolvedQuestions": [
      "全卷仍明确标出多项尚未证实的终极历史空白。"
    ],
    "directRecord": "总录完整保存直接记录、间接证据、历史推论与未知信息四栏架构。",
    "indirectEvidence": "全卷零删改任何第一至第五篇原始证据。",
    "historicalInference": "客观保全不确定性与矛盾本身，正是外围史官留给后世最珍贵的遗产。",
    "unknownInfo": "全卷仍明确标出多项尚未证实的终极历史空白。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3600000000000000
  },
  {
    "id": "clue_xi_h27_gongshu_overhaul",
    "title": "公输朔：观测中枢最后修复档案",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H27】维护铭文详载四座外围观测设施的日常保养与安全熔断阈值。",
    "discoveryText": "【直接记录】维护铭文详载四座外围观测设施的日常保养与安全熔断阈值。【间接佐证】公输朔刻意焊死所有疑似指向深域通道的废弃阵眼。【历史推断】修复设施的最高境界并非无限放大威能，而是守住安全边界。【未知留白】观测中枢最初建造时的全部原始设计蓝图仍缺损大半。",
    "originalEvidence": "维护铭文详载四座外围观测设施的日常保养与安全熔断阈值。",
    "initialInterpretation": "修复设施的最高境界并非无限放大威能，而是守住安全边界。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "观测中枢最初建造时的全部原始设计蓝图仍缺损大半。"
    ],
    "directRecord": "维护铭文详载四座外围观测设施的日常保养与安全熔断阈值。",
    "indirectEvidence": "公输朔刻意焊死所有疑似指向深域通道的废弃阵眼。",
    "historicalInference": "修复设施的最高境界并非无限放大威能，而是守住安全边界。",
    "unknownInfo": "观测中枢最初建造时的全部原始设计蓝图仍缺损大半。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3500000000000000
  },
  {
    "id": "clue_xi_h28_scar_last_deal",
    "title": "蚀痕会：最后交易伪图字据",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H28】交易字据暴露蚀痕会内部在溃散前夕仍靠拼凑假图骗取同伙资源。",
    "discoveryText": "【直接记录】交易字据暴露蚀痕会内部在溃散前夕仍靠拼凑假图骗取同伙资源。【间接佐证】伪图坐标彼此矛盾，完全不含任何真实观测数据。【历史推断】现存交易记录无法证明蚀痕会掌握任何真实诡异源头情报，其更接近趁乱逐利的外围松散团伙。【未知留白】少数携假图逃离外围的散众去向不具战略意义。",
    "originalEvidence": "交易字据暴露蚀痕会内部在溃散前夕仍靠拼凑假图骗取同伙资源。",
    "initialInterpretation": "现存交易记录无法证明蚀痕会掌握任何真实诡异源头情报，其更接近趁乱逐利的外围松散团伙。",
    "confidenceLevel": "medium",
    "unresolvedQuestions": [
      "少数携假图逃离外围的散众去向不具战略意义。"
    ],
    "directRecord": "交易字据暴露蚀痕会内部在溃散前夕仍靠拼凑假图骗取同伙资源。",
    "indirectEvidence": "伪图坐标彼此矛盾，完全不含任何真实观测数据。",
    "historicalInference": "现存交易记录无法证明蚀痕会掌握任何真实诡异源头情报，其更接近趁乱逐利的外围松散团伙。",
    "unknownInfo": "少数携假图逃离外围的散众去向不具战略意义。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3500000000000000
  },
  {
    "id": "clue_xi_h46_ancestor_refraction_08",
    "title": "诡异始祖相关外围折射记录·第8席档案",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H46】外围异常折射记录：主阵长曝光留存一段互不重叠的寂灭回响波形（档案编号第8席）。",
    "discoveryText": "【直接记录】外围异常折射记录：主阵长曝光留存一段互不重叠的寂灭回响波形（档案编号第8席）。【间接佐证】波形与战史常规记录存在年代出入，无法确认两者直接因果。【历史推断】该记录属于与诡异始祖相关的外围异常折射记录，第8席仅为归档流水号，不代表真实排名、实力或出场顺序。【未知留白】记录缺失原始采集方位；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "originalEvidence": "外围异常折射记录：主阵长曝光留存一段互不重叠的寂灭回响波形（档案编号第8席）。",
    "initialInterpretation": "该记录属于与诡异始祖相关的外围异常折射记录，第8席仅为归档流水号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "low",
    "unresolvedQuestions": [
      "记录缺失原始采集方位；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。"
    ],
    "directRecord": "外围异常折射记录：主阵长曝光留存一段互不重叠的寂灭回响波形（档案编号第8席）。",
    "indirectEvidence": "波形与战史常规记录存在年代出入，无法确认两者直接因果。",
    "historicalInference": "该记录属于与诡异始祖相关的外围异常折射记录，第8席仅为归档流水号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "记录缺失原始采集方位；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3800000000000000
  },
  {
    "id": "clue_xi_h47_ancestor_refraction_09",
    "title": "诡异始祖相关外围折射记录·第9席档案",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H47】外围异常折射记录：加密观测片录存一组独立于其他记录的极远偏角折影（档案编号第9席）。",
    "discoveryText": "【直接记录】外围异常折射记录：加密观测片录存一组独立于其他记录的极远偏角折影（档案编号第9席）。【间接佐证】其编号体系与三帝观测残页互不兼容，形成无法消除的史料差异。【历史推断】该记录属于与诡异始祖相关的外围异常折射记录，第9席仅为归档流水号，不代表真实排名、实力或出场顺序。【未知留白】观测者署名缺失；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "originalEvidence": "外围异常折射记录：加密观测片录存一组独立于其他记录的极远偏角折影（档案编号第9席）。",
    "initialInterpretation": "该记录属于与诡异始祖相关的外围异常折射记录，第9席仅为归档流水号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "low",
    "unresolvedQuestions": [
      "观测者署名缺失；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。"
    ],
    "directRecord": "外围异常折射记录：加密观测片录存一组独立于其他记录的极远偏角折影（档案编号第9席）。",
    "indirectEvidence": "其编号体系与三帝观测残页互不兼容，形成无法消除的史料差异。",
    "historicalInference": "该记录属于与诡异始祖相关的外围异常折射记录，第9席仅为归档流水号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "观测者署名缺失；不确认具体境界层级，不确认具体始祖身份，不出现本体，不产生高原坐标。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 3800000000000000
  },
  {
    "id": "clue_xi_h48_ancestor_refraction_10",
    "title": "诡异始祖相关外围折射记录·第10席档案",
    "mapId": "xi_m16_source_echo_land",
    "eraId": "luan_gu_sea_of_realms",
    "minRealmIndex": 27,
    "modId": "perfect_zhetian",
    "shortHint": "【XI-H48】外围异常折射记录：终章守望阵列补录第十份独立外围折影摘要（档案编号第10席）。",
    "discoveryText": "【直接记录】外围异常折射记录：终章守望阵列补录第十份独立外围折影摘要（档案编号第10席）。【间接佐证】该摘要仅构成外围归档闭环，未伴随任何深层通道或新坐标生成。【历史推断】该记录属于与诡异始祖相关的外围异常折射记录，第10席仅为归档流水号，不代表真实排名、实力或出场顺序。【未知留白】仅存外围频谱摘要；不确认具体境界层级，不确认具体始祖身份，不出现本体，亦不代表已掌握诡异高原完整真相。",
    "originalEvidence": "外围异常折射记录：终章守望阵列补录第十份独立外围折影摘要（档案编号第10席）。",
    "initialInterpretation": "该记录属于与诡异始祖相关的外围异常折射记录，第10席仅为归档流水号，不代表真实排名、实力或出场顺序。",
    "confidenceLevel": "low",
    "unresolvedQuestions": [
      "仅存外围频谱摘要；不确认具体境界层级，不确认具体始祖身份，不出现本体，亦不代表已掌握诡异高原完整真相。"
    ],
    "directRecord": "外围异常折射记录：终章守望阵列补录第十份独立外围折影摘要（档案编号第10席）。",
    "indirectEvidence": "该摘要仅构成外围归档闭环，未伴随任何深层通道或新坐标生成。",
    "historicalInference": "该记录属于与诡异始祖相关的外围异常折射记录，第10席仅为归档流水号，不代表真实排名、实力或出场顺序。",
    "unknownInfo": "仅存外围频谱摘要；不确认具体境界层级，不确认具体始祖身份，不出现本体，亦不代表已掌握诡异高原完整真相。",
    "relatedCharacterIds": [],
    "rewardCultivationXp": 4000000000000000
  }
];

export const VOLUME11_QUESTS: QuestDefinition[] = [
  // =========================================================================
  // 第一篇《余烬之境》（6 阶段：Ch1-01 ~ Ch1-06）
  // =========================================================================
  {
    id: 'q_v11_ch1_01_enter_ember',
    title: '第一篇·踏入余烬（Ch1-01）',
    type: 'main',
    chapter: 1,
    stageCode: 'Ch1-01',
    giverNpcId: 'npc_v11_shen_yan',
    requiredPlotFlags: ['flag_v11_entered_above_heavens'],
    description:
      '循第十卷所留坐标踏足上苍外沿第一片焦土「余烬荒原」，初遇驻守外围的散修组织拾烬盟，记录第一批灾变之外的异状证据（XI-E01 拾烬盟初识）。',
    summaryBrief: '踏足 XI-M01 余烬荒原完成初探，拾取残片并与沈砚、宁微会合开启《上苍史录》。',
    backgroundLore:
      '上苍外围大战的灰烬尚未彻底散尽，荒原上残碑林立、灰雾低垂。连仙王神识扫过此地，也能察觉几缕说不清来历的滞涩道韵——它们不像寻常厮杀留下的余威，倒像更久远岁月的余灰。',
    completionHint: '余烬荒原的初勘已毕，沈砚与宁微正在白玉锚界台等候你的回报。',
    settlementText:
      '灰烬之下并非一片死寂。你在拾烬盟立下了第一份勘测契约，而宁微笔下的第一页史录，也悄然记下了这片焦土不合常理的脉动。',
    stageCutscene:
      '风卷灰雪，残阳被高天之上的薄雾滤作惨白。沈砚收起堪舆玉简，抬手指向荒原更深处：「这片地界，寻常散修只敢拾些残兵碎甲便匆匆退去。道友既肯细看碑文年代，往后这余烬之外的风霜，咱们便同行一程。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: '01-03 遭遇拾烬盟',
        lines: [
          '沈砚：「止步，前方灰雾底下埋着暗裂。你能凭自身道行走到余烬荒原这处高坡，气息却丝毫不乱，倒不像寻常误闯上苍外沿的散修。」',
          '沈砚：「我叫沈砚，这几座营帐便是拾烬盟的落脚处。我们不争什么惊天造化，只干一件事——在荒原彻底塌碎之前，把各处山河脉络与异状摸清楚。方才看你怀中收着残片，若愿意互通有无，荒原的舆图和退路，拾烬盟随时向你敞开。」',
          '沈砚：「不过规矩得先说在前头：外围那处断碑灰坑近来常有蚀痕会的人鬼祟出没，拾烬盟人手紧，实地勘测还得劳烦道友亲自走一遭。拿回真凭实据，咱们再谈下一步。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: '01-04 记录第一份证据',
        lines: [
          '宁微：「这便是你在荒原断崖下拓回的残片？请稍候，容我将它先入《上苍史录》初卷。」',
          '宁微：「你看这道裂纹边缘的灼痕——寻常仙王大战留下的余烬，气机虽烈，却自有衰歇的年轮；可这一截底部的刻纹，像是早在大战之前便已风化干涸。眼下单凭一块残片，我还不能下任何断语，先原原本本记下来，留待日后与其他区域对证。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m01_arrival_survey', targetName: '完成 XI-M01 荒原外沿高坡初探', required: 1 },
      { type: 'explore', targetId: 'node_xi_m01_ember_relic', targetName: '在焦土断崖拾取「余烬残刻拓片」', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚确立拾烬盟外围合作契约', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '将残刻拓片交由宁微入录《上苍史录》', required: 1 },
      { type: 'explore', targetId: 'node_xi_m01_outer_pit', targetName: '完成断碑灰坑勘测并驱散蚀痕会探子', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.5e15,
      spiritStones: 3000,
      items: [
        { itemId: 'pill_v11_clear_source_dew', count: 2 },
        { itemId: 'mat_v11_pure_jade_ash', count: 3 },
        { itemId: 'mat_v11_sky_gold_grain', count: 3 },
      ],
      plotFlags: ['flag_xi_e01_ash_alliance', 'flag_xi_ch1_01_done'],
    },
  },
  {
    id: 'q_v11_ch1_02_remnant_traces',
    title: '第一篇·残存的痕迹（Ch1-02）',
    type: 'main',
    chapter: 1,
    stageCode: 'Ch1-02',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch1_01_enter_ember',
    description:
      '重返余烬荒原复查残留，再踏足新开放的「血色海岸」，对照两地残碑与异象，追问为何两处遗迹的时间脉络彼此错位（禁止草率认定同源）。',
    summaryBrief: '在 M01 与 M02 采集双地样本与残碑档案，于《上苍史录》完成跨图年代比对后向宁微汇报。',
    backgroundLore:
      '宁微连夜核对你在荒原带回的拓片，发现其中几处道纹的剥蚀程度远超近代大战。沈砚遂开放通往东侧血色海岸的路径——那里赤潮终年不息，岸边断崖上立着数块无人能辨其纪元的残碑。',
    completionHint: '荒原与海岸的记录已出现明显断代差异，请回报宁微完成本阶段考证。',
    settlementText:
      '两处残碑相距不过数万里，道韵剥蚀却仿佛隔了整整一个纪元。你与宁微都明白，单凭「大战余波」四字，已遮不住这片外围地界真正的来历。',
    stageCutscene:
      '赤红潮水拍击礁崖，却听不见半点涛声。宁微将两枚玉简并置案头，指尖轻点其间错开的年轮刻痕：「荒原的灰是焦灼撕裂之相，海岸的潮却是阴冷滞留之相。眼下还不能断定它们同源，但至少可以确信——我们踩着的，绝不止一场战争的废墟。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: '02-05 宁微的疑问',
        lines: [
          '宁微：「荒原焦层与血色海岸的残碑我都逐字核过了。果然不出所料——两处记载的历法刻痕根本对不上，连灵气剥蚀的纹理也一热一寒、截然相反。」',
          '宁微：「若是同一场大战波及所致，绝不该出现这般明显的断代错位。但我也必须提醒道友，时间对不上，并不等于它们背后就没有隐秘关联，只是我们手里的证据还远远不够。接下来，得先弄明白两地那些异象究竟是不是同一种东西。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m01_layered_ash', targetName: '在 XI-M01 古战焦层剖面采集双层灰样', required: 1 },
      { type: 'explore', targetId: 'node_xi_m02_shore_arrival', targetName: '踏入 XI-M02 血色海岸完成赤潮断崖初勘', required: 1 },
      { type: 'explore', targetId: 'node_xi_m02_crimson_stele', targetName: '清理并拓印海岸断代残碑录存环境记录', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch1_02_compare_done', targetName: '在【上苍史录】完成荒原与海岸跨图证据对照', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '返回锚台向宁微回报时间错位与双地对照结果', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.8e15,
      spiritStones: 3200,
      items: [
        { itemId: 'mat_v11_pure_jade_ash', count: 4 },
        { itemId: 'mat_v11_sky_gold_grain', count: 3 },
        { itemId: 'mat_v11_origin_rune_plate', count: 2 },
      ],
      plotFlags: ['flag_xi_m02_clue_done'],
    },
  },
  {
    id: 'q_v11_ch1_03_two_anomalies',
    title: '第一篇·两种异常（Ch1-03）',
    type: 'main',
    chapter: 1,
    stageCode: 'Ch1-03',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch1_02_remnant_traces',
    description:
      '在余烬荒原与血色海岸开展分层异常观测，识别「环境异常」与「空间异常」的本质分野，并选择合法处理策略（可深入 XI-M04 获取详录，或经 XI-M02 远望裂空台取得初步证据）。',
    summaryBrief: '辨析环境异常与空间异常（M02 保底路径或 M04 可选路径均可），并执行五选一合法处置策略。',
    backgroundLore:
      '沈砚的情报显示，外围多处异象正在加剧，而蚀痕会成员竟试图直接抽取异常灵气淬炼法器，险些引发区域崩塌。要稳妥推进探索，必须先分清异常的品类与应对之法，切忌一概蛮力硬撼。',
    completionHint: '环境与空间两类异常已分明入册，请回报沈砚与宁微确认下一步遗迹去向。',
    settlementText:
      '你不再将外围一切怪象统称为「诡异污染」。环境之变可净化或封存，空间之裂则宜压制、研究或暂且绕行——分寸既明，前路方不至盲行。',
    stageCutscene:
      '断崖之外，几块数丈巨石无风自悬，石隙间偶尔闪过一道无声折光，将天光切作两截。沈砚眯眼望着远处仓皇撤离的蚀痕会人影，冷声道：「那群只顾掠宝的家伙，连空间裂隙与毒雾都分不清就敢伸手。道友记住，这世上最要命的从不是看得见的凶兽，而是拿错法子去碰看不透的异象。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: '03-06 处理与记录（沈砚）',
        lines: [
          '沈砚：「好！荒原的灰雾、海岸的赤潮，再对照空间裂隙的折光，这两本账总算分开了。前些日子蚀痕会折了两个好手，就是把空间异常当成普通毒雾拿净灵符去硬冲，结果连人带阵一起被撕了个干净。」',
          '沈砚：「往后在外围行路，遇到异常先观其形、再辨其类，最后再决定是净化、封存、压制、留作研究，还是干脆绕行。能活下来把情报带回界台，比逞一时之勇重要得多。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: '03-05/06 两种异常归档（宁微）',
        lines: [
          '宁微：「我将你的实地观测记录与古籍残卷并排抄录了一遍。环境异常改变的是地脉与灵机流向，空间异常扭曲的则是界壁与方位尺规——两类记录分开归档后，许多原本互相矛盾的旧笔记反而说得通了。历史考证与现场处置本就是两回事，无论你选择净化还是绕行，这份原始观测记录我都会原样留存，绝不删改。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m01_env_anomaly', targetName: '完成 XI-M01 灰雾滞流点环境异常观测', required: 1 },
      { type: 'explore', targetId: 'node_xi_m02_env_echo', targetName: '完成 XI-M02 静默赤潮眼异常脉络调查', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch1_spatial_evid', targetName: '取得空间异常证据（M02 远望裂空台或 M04 断界石原任一路径）', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch1_anomaly_handled', targetName: '对指定异常执行一次五选一合法处置并留档', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '向沈砚汇报环境与空间异常分界及处理策略', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '请宁微入册分门归档的异常观测实录', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.0e15,
      spiritStones: 3500,
      items: [
        { itemId: 'mat_v11_origin_rune_plate', count: 4 },
        { itemId: 'mat_v11_sky_gold_grain', count: 3 },
      ],
      plotFlags: ['flag_xi_ch1_env_anomaly_id', 'flag_xi_ch1_03_done'],
    },
  },
  {
    id: 'q_v11_ch1_04_ancient_palace',
    title: '第一篇·古殿遗迹（Ch1-04）',
    type: 'main',
    chapter: 1,
    stageCode: 'Ch1-04',
    giverNpcId: 'npc_v11_gongshu_shuo',
    prereqQuestId: 'q_v11_ch1_03_two_anomalies',
    description:
      '循多地指向踏入原创外围遗址「古殿遗迹」（非原著接引古殿本体），邀公输朔首次正式介入，排查残存禁制、启动刻录碑匣、录存帝落时期外围遗痕（XI-E03 帝落遗痕）并初步修复测脉铜仪。',
    summaryBrief: '踏入 XI-M03 古殿遗迹，请公输朔介入启封刻录碑匣、录存帝落遗痕并完成测脉铜仪初步修复。',
    backgroundLore:
      '两类异常的脉络与残碑刻文共同指向荒原深处一座半埋于砂石中的残破古殿。需谨记，此殿乃上苍外围一座独立的古老遗址，并非传说中横亘界海的接引古殿本体；其断柱之间隐约可见精密阵枢，非精通古机关者不可轻动。',
    completionHint: '古殿外围观测设施已初步恢复运转，请确认后续考证安排。',
    settlementText:
      '公输朔拂去铜仪上的千年浮尘，确认这座古殿从建成之初便不是兵家堡垒，而是一座用来凝望远空的观星台。至于阶前那道帝落遗痕，它只留下沉默的余温，并未给出全部答案。',
    stageCutscene:
      '古殿穹顶早已崩裂，星辉却恰好顺着残缺的石梁，落在新近接续的铜仪刻度之上。公输朔围着基座缓步走完三圈，忽然长叹一声：「好精巧的榫卯与镇纹……这绝不是仓促应战搭出来的工事。筑这座殿的人，当年是打算坐在这里，看上整整几个纪元的。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: '04-04 公输朔正式介入',
        lines: [
          '公输朔：「拿来我瞧瞧……嗯？这铜枢的咬合齿距竟精确到毫厘，内壁还嵌着防雾镇纹！沈砚没夸大其词，那座古殿果然不是寻常修士盖的避难所。」',
          '公输朔：「先说清楚，外头有人瞎传那是界海传说里的接引古殿，纯属附会——看这石基制式与外围阵纹，它分明是一座独立建在上苍边缘的古老遗迹，里头摆的也不是攻伐杀器，而是用来测脉观星、刻录天象的器具。」',
          '公输朔：「残件既已凑齐，我教你一套解纹起枢的手法。殿里的刻录碑匣和测脉铜仪，还得道友亲自回古殿去启封与修复；老夫在这边帮你校准阵图，免得误触了残存的隔绝禁制。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m03_palace_gate', targetName: '踏入 XI-M03 古殿遗迹并驱散强拆禁制的蚀痕会小队', required: 1 },
      { type: 'explore', targetId: 'node_xi_m03_remnant_ward', targetName: '排查古殿外廊尚未失效的防雾隔绝禁制', required: 1 },
      { type: 'explore', targetId: 'node_xi_m03_broken_rig', targetName: '于古殿偏廊采集「断代观测铜枢×3」', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '返回界台与公输朔会谈开启【万古遗藏】设施研究', required: 1 },
      { type: 'explore', targetId: 'node_xi_m03_nameless_record', targetName: '启动古殿侧厅刻录碑匣获取无名观测记录', required: 1 },
      { type: 'explore', targetId: 'node_xi_m03_dilu_trace', targetName: '录存正厅石阶旁的帝落时代外围遗痕', required: 1 },
      { type: 'explore', targetId: 'node_xi_m03_initial_restore', targetName: '投入修复残件完成「外围测脉铜仪」初步恢复', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.4e15,
      spiritStones: 4000,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 3 }],
      plotFlags: ['flag_xi_e03_emperor_fall_traces', 'flag_xi_ch1_palace_restored'],
    },
  },
  {
    id: 'q_v11_ch1_05_beneath_embers',
    title: '第一篇·余烬之下（Ch1-05）',
    type: 'main',
    chapter: 1,
    stageCode: 'Ch1-05',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch1_04_ancient_palace',
    description:
      '汇总前四阶段四组永久证据，联动上苍史录、诡异观测与万古遗藏完成《余烬之下》首次正式历史总考（XI-E02 余烬之下），审慎保留因果与同源的不确定性。',
    summaryBrief: '完成四组证据汇考与古殿设施校验，依次与公输朔、宁微、沈砚确认保留不确定性的第一篇结论。',
    backgroundLore:
      '荒原的焦层、海岸的赤潮、石原的裂隙、古殿的铜仪，原本散落四方、彼此孤立。如今四份实证齐聚白玉锚界台，宁微准备执笔完成第一篇总考，公输朔负责校验设施年代，沈砚则从外围全局审视后续风险。',
    completionHint: '第一篇跨区域历史考证已成卷，请与沈砚确认《余烬之下》的阶段结论。',
    settlementText:
      '史录落笔之时，没有斩钉截铁的妄断，只有克制而冷峻的留白。我们终于证明了余烬之下另有更深的旧世，却也清醒地知道，眼前的拼图还远远不足以勾勒全貌。',
    stageCutscene:
      '案上四枚玉简依次亮起，映出四片残破山河的虚影。宁微合上史册，轻声念出末行判词：「既无实证，便不臆断同源；既有断层，便不可视而不见。」沈砚点了点头，望向古殿深处那道尚未完全熄灭的星纹指针。',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: '05-04 设施校验（公输朔）',
        lines: [
          '公输朔：「我把古殿铜仪的铸纹工艺、金属晶相和蚀痕会那群毛贼惯用的粗劣阵法逐一比对过了。可以拍胸脯担保：这套观测设施绝非近世伪造，也绝不是战时临时拼凑的玩意，它的器骨年代，实打实落在大战之前。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: '05-05 历史考证（宁微）',
        lines: [
          '宁微：「荒原焦层、海岸残碑、空间观测与古殿无名记录，四份实证已全部完成交叉校勘。我可以负责任地在《上苍史录》上写下第一篇的阶段判词：余烬之境的诸多异常，无法全部归入已知终极战争的遗留，部分设施与痕迹极可能早于那场灾变。」',
          '宁微：「但我也要把后半句写得同样明白——目前没有任何实证能说明这些异常出自同一源头，也不能证明它们与后世黑暗战争存在直接因果。留白不是软弱，而是不让妄断蒙蔽了后面的眼睛。」',
        ],
      },
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: '05-06 结论修订（沈砚）',
        lines: [
          '沈砚：「早于已知灾变，却还不能断定是否同源……听起来像没给个痛快话，但跑外围最怕的就是拿猜想当铁律。至少现在我们清楚了一件事：这片余烬之下，藏着比我们原先以为的更深的水。这就够我们把戒备提上一档了。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'plot_flag', targetId: 'flag_xi_ch1_beneath_embers_synthesis', targetName: '在【上苍史录】汇集四组证据与异常/设施档案完成《余烬总考》', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '请公输朔完成古殿测脉铜仪年代与结构校验', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微拼合《余烬之下》总考记录并保留不确定性', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '向沈砚通报审慎修订后的第一篇阶段结论', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.8e15,
      spiritStones: 4500,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 3 }],
      plotFlags: ['flag_xi_e02_beneath_embers', 'flag_xi_ch1_first_review'],
    },
  },
  {
    id: 'q_v11_ch1_06_road_to_lost_city',
    title: '第一篇·通往失落之城（Ch1-06）',
    type: 'main',
    chapter: 1,
    stageCode: 'Ch1-06',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch1_05_beneath_embers',
    description:
      '读取古殿铜仪稳定后浮现的远方坐标，听取公输朔、宁微、沈砚三人的独立研判并归档第一篇全部成果；领奖后正式解锁 XI-M05 失落天城。',
    summaryBrief: '读取古殿稳定星纹坐标，先后与三人完成研判归档，领奖后正式解锁第二篇《失落的文明》与 XI-M05 失落天城。',
    backgroundLore:
      '经过公输朔的修复与校验，古殿外围测脉铜仪不再只是漫无目的地记录灰雾，它的主指针稳稳停在了西北天际——那里云雾尽头，隐约指向一座规模远超外围残殿的古代城池遗址。',
    completionHint: '通往失落天城的外围坐标已校定，领取结算后即可正式踏入第二篇《失落的文明》。',
    settlementText:
      '余烬荒原只是上苍外围的一道门廊。穿过这片焦土与迷雾，一座曾承载成熟文明的失落天城已在云海尽头显露轮廓——而关于那些失落纪元的真正问询，此刻才刚刚开始。',
    stageCutscene:
      '白玉锚界台的古灯微微摇曳，远天云层被一道淡金色的残光撕开一隙。远处群山之上，隐约浮现出断壁连绵的巨城剪影。沈砚整了整衣袖：「外围的账算清了一小半。道友，下一程不再是荒原拾遗，我们要去看看，当年究竟是谁在这里筑起了天城。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: '06-03 公输朔研判',
        lines: [
          '公输朔：「古殿铜仪校准三日，指针分毫不偏，死死指着西北天际。这说明古殿原本只是外围的一座哨台，它所对准的那个方向，才藏着当年真正的主城工坊。老夫这把老骨头，说不定真能在失落天城里见着几套完整的上古机括！」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: '06-03 宁微研判',
        lines: [
          '宁微：「古殿观测记录里反复提及西北方一座曾有完整典章的古都，若那便是失落天城，那里留存的文献定然比外围零星残碑完整得多。第一篇的四组原始档案我已封存副本，往后即便找到新证，也只会续写修订，绝不抹去今日所见。」',
        ],
      },
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: '06-03 沈砚研判',
        lines: [
          '沈砚：「西北方向那片云海，拾烬盟早年派过两支探路队，都在外围被乱流逼了回来，没想到古殿铜仪竟然把坐标钉死了。失落天城的规模远非外围残殿可比，我已经把锚台补给线往前推了一截。道友整顿完毕，咱们便向天城进发。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m03_stable_reading', targetName: '返回古殿读取测脉铜仪稳定星纹并解算天城坐标', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔确认主城方向与观测指针可靠性', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微封存第一篇四组历史档案副本并确认文献方向', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚标定通往 XI-M05 失落天城的外围路线', required: 1 },
    ],
    rewards: {
      cultivationXp: 3.2e15,
      spiritStones: 5000,
      items: [
        { itemId: 'pill_v11_clear_source_dew', count: 2 },
        { itemId: 'mat_v11_seal_core_shard', count: 1 },
      ],
      plotFlags: ['flag_xi_ch1_lost_city_coords', 'flag_xi_ch1_complete'],
    },
  },

  // =========================================================================
  // 第二篇《失落的文明》（7 阶段：Ch2-01 ~ Ch2-07）
  // =========================================================================
  {
    id: 'q_v11_ch2_01_lost_sky_city',
    title: '第二篇·失落天城（Ch2-01）',
    type: 'main',
    chapter: 2,
    stageCode: 'Ch2-01',
    giverNpcId: 'npc_v11_gongshu_shuo',
    prereqQuestId: 'q_v11_ch1_06_road_to_lost_city',
    description:
      '踏入失落天城遗址，辨认炼器、阵法、修行、生命、观测五大古文明遗留设施（XI-E04 五文明遗产），证实并非同一时代废弃，领奖后解锁 XI-M06 无字碑林。',
    summaryBrief: '完成 M05 东阙初勘、五类技术遗痕辨识与停转落差勘验，分别向公输朔与宁微回报建档。',
    backgroundLore:
      '循古殿铜仪指针踏入云海深处的巨型古遗址「失落天城」。残破天街之中，百工铜炉、稳空阵柱、演武古台、枯荣药圃与观星残塔竟同城并立，且各区设施停转的年代落差极大。',
    completionHint: '天城外环初勘与五类技术档案已备齐，请与公输朔和宁微完成会谈归档。',
    settlementText:
      '云雾下的巨城并非一座孤坟，而是五种失落技术交错停驻的旧港。你与公输朔、宁微正式推开了通往失落文明的门扉。',
    stageCutscene:
      '残阳透过重重天宫倒影照亮断桥两侧。公输朔伏在炉基边缘细测尺规，宁微则提笔在《上苍史录》新页写下：「五脉遗存同港并峙，姑分卷各自存真。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch2-01 结构判读（公输朔）',
        lines: [
          '公输朔：「了不得……道友你看这座炼器残炉的导灵槽，再看隔壁那根稳空阵柱的嵌石手法——两套工艺连尺规度量都完全不同！它们虽立在同一座城里，却绝不像出自同一拨匠人之手。」',
          '公输朔：「还有各坊的停转落差：东侧百工铜炉早已冻毙万古，北角观星残塔上却还有明显晚了不知多少年的校星刻痕。这座城不是同一天荒废的，老夫敢拿半辈子行家眼光担保。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch2-01 档案建卷（宁微）',
        lines: [
          '宁微：「五类技术遗留同现一城，而停转年代却参差不齐。我先在《上苍史录》为它们各自单开一卷，绝不急着把它们揉成同一个古国。」',
          '宁微：「这卷暂定为『XI-E04 五文明遗产』初档。天城外围还有一处无字碑林与天城格局遥遥相望，待你领完此轮整备，咱们便能前去核对。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m05_city_gate_survey', targetName: '于失落天城外环完成初次区域勘测', required: 1 },
      { type: 'explore', targetId: 'node_xi_m05_five_traces_scan', targetName: '辨认天城内五类截然不同的古代技术遗痕', required: 1 },
      { type: 'explore', targetId: 'node_xi_m05_staggered_shutdown', targetName: '查验天城各区设施并非同时停转的实物证据', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔确认天城五大文明遗存结构', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '请宁微为五类技术遗痕建立初始历史档案', required: 1 },
    ],
    rewards: {
      cultivationXp: 3.6e15,
      spiritStones: 5500,
      items: [
        { itemId: 'mat_v11_sky_gold_grain', count: 4 },
        { itemId: 'mat_v11_origin_rune_plate', count: 3 },
      ],
      plotFlags: ['flag_xi_e04_five_civilizations', 'flag_xi_ch2_01_done'],
    },
  },
  {
    id: 'q_v11_ch2_02_civilization_division',
    title: '第二篇·文明的分野（Ch2-02）',
    type: 'main',
    chapter: 2,
    stageCode: 'Ch2-02',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch2_01_lost_sky_city',
    description:
      '分项查验天城五类遗构，完成 M05 封存类异常基础观察（不强制净化），建立五条独立、非互斥的文明研究索引。领奖后解锁 XI-M07 万法遗墟。',
    summaryBrief: '完成五脉分项档案与 M05 残炉异常【观察】，由宁微开启五文明独立并行研究索引。',
    backgroundLore:
      '对天城内五类遗构进行系统性分项查验（可与血色海岸百工沉船残片互作旁证，绝不修改第一篇既成记录），明确五大文明是五种相互独立的知识体系，既非职业锁定，亦非互斥宗门派系。',
    completionHint: '天城分项资料与封存异常观察已完成，请回报宁微正式开启五文明独立索引。',
    settlementText:
      '五道分野既明，失落天城不再是一团模糊的废墟，而化作五卷各自独立的古代技术残篇。',
    stageCutscene:
      '宁微将五枚不同形制的玉简隔开数尺排在案上，确保彼此气息不混：「无论先研炼器、阵法还是观测，其余四脉都不会因此锁死。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch2-02 建立五脉独立索引（宁微）',
        lines: [
          '宁微：「五条索引我已彼此隔开编目。道友日后无论先研哪一脉，都不会碍着其余四脉，更不必强求将五脉尽数复原——史录记的是实情，不是强凑圆满。」',
          '宁微：「百工残炉那处的封存滞留异常也暂且只录观察读数，切莫用蛮力硬拆。前方万法遗墟的外围坐标刚刚传回，你随时可去走走，不去也不打紧。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m05_artisan_array_audit', targetName: '分项查验天城百工炼器遗构与阵法稳空遗构', required: 1 },
      { type: 'explore', targetId: 'node_xi_m05_cultivation_life_obs_audit', targetName: '分项录存天城内修行、生命与观测三类残存资料', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch2_m05_anom_observed', targetName: '于失落天城完成一次基础异常观察（诡异观测）', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '协助宁微建立五大文明独立分类索引（不设互斥）', required: 1 },
    ],
    rewards: {
      cultivationXp: 4.0e15,
      spiritStones: 6000,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 4 }],
      plotFlags: ['flag_xi_ch2_02_done', 'flag_xi_ch2_five_civ_index_open'],
    },
  },
  {
    id: 'q_v11_ch2_03_wordless_stele',
    title: '第二篇·无字碑林（Ch2-03）',
    type: 'main',
    chapter: 2,
    stageCode: 'Ch2-03',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch2_02_civilization_division',
    description:
      '踏入 XI-M06 无字碑林，以非文字频谱读取阵纹、排列与空间投影记录，完成历史类异常识别并在《上苍史录》对照五脉分类与碑林记录。领奖后解锁 XI-M08 寂灭山脉。',
    summaryBrief: '读取无字碑非文字记录，完成断文回响碑【识别】及跨脉考证，向宁微回报第一批结果。',
    backgroundLore:
      '千丈石碑表面光滑无字，却并非空无一物——不同文明曾以阵纹排布、器物阵列、空间投影与观测频谱取代常规文字留史。但记录中断既可能是人为封存，也可能是历法失传。',
    completionHint: '无字碑林非文字刻录与跨脉考证已完成，请向宁微回报考证记录。',
    settlementText:
      '无字之碑并非无声。当你学会用阵纹与尺度去读它，失落纪元的回响便第一次跨过文字的断层传到了眼前。',
    stageCutscene:
      '校对石盘转动时，平滑如镜的巨碑骤然浮现出密密麻麻的阵纹与光影。宁微低声记道：「形式相异而读数相近，然绝不可借此妄断同源或单一势力抹杀。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch2-03 跨脉考证（宁微）',
        lines: [
          '宁微：「有几块石碑确实像是被外力封存过，但另一些却只是历法失传、无人能读。切记，记录中断不等于有人刻意抹杀；至于不同碑面映出的相似异常，我们目前也只能记下『表现相近』，远谈不上同源。」',
          '宁微：「原证我会原样封存在史录里，刚校出的一层对照修订只作追加。公输朔已在校验台备好了器具，下一步看看这五脉当年各自走到了怎样的境界与局限。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m06_stele_arrival', targetName: '踏入无字碑林并完成外围碑阵勘测', required: 1 },
      { type: 'explore', targetId: 'node_xi_m06_nonverbal_records', targetName: '辨识阵纹、器物排列与空间投影三类非文字记录', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch2_m06_anom_identified', targetName: '于无字碑林完成历史/封存类异常识别（诡异观测）', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch2_stele_compare_done', targetName: '于上苍史录完成第一批跨文明记录方式对照', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '向宁微回报无字碑林非文字记录考证结果', required: 1 },
    ],
    rewards: {
      cultivationXp: 4.4e15,
      spiritStones: 6500,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 4 }],
      plotFlags: ['flag_xi_ch2_03_done'],
    },
  },
  {
    id: 'q_v11_ch2_04_different_paths',
    title: '第二篇·文明的不同道路（Ch2-04）',
    type: 'main',
    chapter: 2,
    stageCode: 'Ch2-04',
    giverNpcId: 'npc_v11_gongshu_shuo',
    prereqQuestId: 'q_v11_ch2_03_wordless_stele',
    description:
      '取得修行与生命两条道路实证（既可前往可选 M07/M08 实地详录，也可使用 M05/M06 确定性替代路径），并初步修复天城外围百工校验台。领奖后开放 XI-M09 古老祭坛（绝不依赖 M07/M08）。',
    summaryBrief: '达成修行与生命双道路实证（可选实地或 M05/M06 保底均可）并修复天城外围校验台后与公输朔会谈。',
    backgroundLore:
      '走出纯文献视野后可知：五大文明各自选择破境、延生、铸器、固阵、留史等不同道路，各有独到成果，也各自存在无法逾越的技术局限。无论是否深入万法遗墟或寂灭山脉，都可在天城与碑林取得完备推进依据。',
    completionHint: '修行/生命道路实证与天城外围校验台均已落定，请与公输朔总评五文明道路差异。',
    settlementText:
      '五脉之路虽南辕北辙，校验台的微光却证实了它们各自止步的边界。古老祭坛的通道已在前方开启，只待进一步核查断代断层。',
    stageCutscene:
      '百工校验台炉火微温，映出五条并行的道路缩影。公输朔轻叹：「道路不同，高下难分；可你看，单靠哪一脉，都没能独自熬过后来那场大衰退。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch2-04 总评不同道路（公输朔）',
        lines: [
          '公输朔：「修行一脉求自身破境，生命一脉求生态延续，炼器与阵法求外物长存，观测一脉只求留史存真。道路不同，高下难分，可你看——单靠任何一脉的法子，都没能彻底挡住后来那场大衰退。」',
          '公输朔：「万法遗墟和寂灭山脉若你得空想去实地深挖，自然能多收几件器物与研究点；若眼下直奔古老祭坛，天城残卷馆与碑林枯荣刻也绝对够用，万不卡关。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'plot_flag', targetId: 'flag_xi_ch2_cultivation_evid', targetName: '取得修行文明道路实证（M07万法遗墟 OR M05演武残卷馆保底路径）', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch2_life_evid', targetName: '取得生命文明道路实证（M08寂灭山脉 OR M06枯荣残刻保底路径）', required: 1 },
      { type: 'explore', targetId: 'node_xi_m05_hearth_restore', targetName: '于失落天城完成外围百工校验台初步修复（万古遗藏）', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔探讨各文明应对未知的不同途径与局限', required: 1 },
    ],
    rewards: {
      cultivationXp: 4.8e15,
      spiritStones: 7000,
      items: [
        { itemId: 'mat_v11_weird_mist_crystal', count: 3 },
        { itemId: 'herb_v11_clear_dew_leaf', count: 3 },
      ],
      plotFlags: ['flag_xi_ch2_04_done'],
    },
  },
  {
    id: 'q_v11_ch2_05_lost_contact',
    title: '第二篇·失去联系（Ch2-05）',
    type: 'main',
    chapter: 2,
    stageCode: 'Ch2-05',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch2_04_different_paths',
    description:
      '汇总天城孤立空转设施与碑林中断断代证据，在《上苍史录》完成《文明断层》（XI-E05）年表校核，证实五文明非同步衰退且长期彼此失联。',
    summaryBrief: '核查天城失维护设施与碑林断层年表，完成《文明断层》考证并分别回报宁微、沈砚。',
    backgroundLore:
      '将天城、碑林及已采集的文明记录置入同一时间轴对照，发现五大文明的熄灭先后竟相隔不止一个纪元，且彼此之间的联系早已长久断绝。',
    completionHint: '《文明断层》年表校核已完成，请先后回报宁微与沈砚协调进入 XI-M09 古老祭坛。',
    settlementText:
      '彼此隔绝的五脉，竟在临末不约而同把指向留给了同一座古老祭坛。这份跨越漫长黑暗的同步指向，反倒显得愈发蹊跷。',
    stageCutscene:
      '宁微展开长达数丈的断代年表，其上五道年代线错落不齐，却在尽头同一枚古坛印记前戛然而止。',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch2-05 文明断层年表（宁微）',
        lines: [
          '宁微：「最令人心惊的不是它们都消失了，而是它们消失的先后竟差了不止一个纪元。有的文明早已沉寂时，另一脉的设施还在默默空转。它们偶尔有过技艺往来，更多时候却像隔着漫长黑夜各自独行。」',
          '宁微：「现有任何证据都不足以证明五大文明曾组成统一组织。『XI-E05 文明断层』我会标明非同步衰退且成因待考。」',
        ],
      },
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch2-05 协调祭坛行动（沈砚）',
        lines: [
          '沈砚：「既然彼此隔绝，那几条线索却又不约而同指向尽头的古老祭坛……这反倒更值得去亲眼看看。蚀痕会近来也在往祭坛外围聚拢，咱们得抢在他们乱动阵枢之前抵达。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m05_unattended_rig', targetName: '查验天城内仍在自转却已失维护者的孤立设施', required: 1 },
      { type: 'explore', targetId: 'node_xi_m06_isolation_gaps', targetName: '于无字碑林核查各文明记录中断与长期隔绝的断代证据', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch2_lost_contact_compare', targetName: '于上苍史录完成《文明断层》非同步衰退考证（保留不确定性）', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微完成《文明断层》年表校验', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '向沈砚通报各文明断层情况并协调古老祭坛行动', required: 1 },
    ],
    rewards: {
      cultivationXp: 5.2e15,
      spiritStones: 7500,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 4 }],
      plotFlags: ['flag_xi_e05_civilization_gap', 'flag_xi_ch2_05_done'],
    },
  },
  {
    id: 'q_v11_ch2_06_ancient_altar',
    title: '第二篇·古老祭坛（Ch2-06）',
    type: 'main',
    chapter: 2,
    stageCode: 'Ch2-06',
    giverNpcId: 'npc_v11_gongshu_shuo',
    prereqQuestId: 'q_v11_ch2_05_lost_contact',
    description:
      '踏入 XI-M09 古老祭坛，识别五方祭台技术交汇构件与测度中枢，完成因果类异常三阶观测并择一合法策略处置（不强制净化），归档《相似的异常》（XI-E06）。',
    summaryBrief: '勘测 M09 五方结构与测度中枢，完成因果异常五选一处置，先后向公输朔、宁微回报归档。',
    backgroundLore:
      '五方祭台分别朝向不同天域，底座嵌合了炼器、阵法与观测等多文明构件。接缝处的修补痕迹证明它乃不同年代接续添筑而成，技术交汇绝不等于五大文明曾合为一统。',
    completionHint: '古老祭坛技术交汇与相似异常已核实，请回报公输朔与宁微完成 XI-E06 归档。',
    settlementText:
      '古坛的刻度证实，相隔万古的文明确曾各自面对相似的异变共振；只是那道相似异常的背后究竟藏着什么，尚欠更早层位的实证。',
    stageCutscene:
      '五方祭坛中央刻度同时微震，映出与余烬荒原、血色海岸与无字碑林近似却又各异的频谱纹路。',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch2-06 校准祭坛基线（公输朔）',
        lines: [
          '公输朔：「这五方祭台真是奇观——台基用阵法稳空，嵌槽用百工秘金，中枢却留着观测文明的刻度盘！但道友细看接缝处的修补痕迹：这并非同一时期一次建成，更像是不同年代的后来者在旧基上接续添筑。绝不能据此说五大文明曾经合为一统。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch2-06 相似的异常归档（宁微）',
        lines: [
          '宁微：「祭坛录下的异常频谱，与天城、碑林乃至第一篇荒原的读数都有几分相似。我已按『XI-E06 相似的异常』入卷，但仍须写明：现象相似不等于来源相同，在拿到更早的断代实证前，绝不妄断幕后为同一股力量。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m09_altar_arrival', targetName: '踏入古老祭坛并勘测五方祭台技术交汇结构', required: 1 },
      { type: 'explore', targetId: 'node_xi_m09_hidden_outer_record', targetName: '于祭坛外围发掘确定性隐藏记录并识别五方中枢遗产属性', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch2_m09_anom_handled', targetName: '于古老祭坛完成残留异常观测与五选一合法处置（不强制净化）', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔校准古老祭坛结构基线（明确交汇不等于统一）', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '由宁微归档跨文明相似异常对照表（XI-E06）', required: 1 },
    ],
    rewards: {
      cultivationXp: 5.8e15,
      spiritStones: 8000,
      items: [
        { itemId: 'mat_v11_origin_rune_plate', count: 4 },
        { itemId: 'mat_v11_weird_mist_crystal', count: 4 },
      ],
      plotFlags: ['flag_xi_e06_similar_anomalies', 'flag_xi_ch2_06_done'],
    },
  },
  {
    id: 'q_v11_ch2_07_pre_war_traces',
    title: '第二篇·战争之前的痕迹（Ch2-07）',
    type: 'main',
    chapter: 2,
    stageCode: 'Ch2-07',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch2_06_ancient_altar',
    description:
      '于古老祭坛最底层提取早于已知黑暗战争的异常刻痕，完成第二篇最终考证并与三人会谈封存判词。仅当本任务变为 claimed 后，正式开放 XI-M10 断天古战场。',
    summaryBrief: '提取 M09 战前底层异常刻痕，完成《战争之前的痕迹》总考并与三人汇谈，领奖后开放 XI-M10。',
    backgroundLore:
      '在古老祭坛最底层石基中，发掘出明确早于已知黑暗战争年代的异常刻痕。第二篇全部证据在此汇流，将后续勘测方向稳步指向「断天古战场（XI-M10）」（因果与终极源头仍克制留白）。',
    completionHint: '早于战争的异常实证与第二篇终校已完成，请先后与宁微、公输朔、沈砚会谈结算。',
    settlementText:
      '底层石基早已给出了冷峻的证据：已知大战遮不住更早以前的异变。至于战血与异常究竟如何交缠，答案只藏在前方那片断天古战场之中。',
    stageCutscene:
      '古坛最外环的指向碑亮起微弱青芒，遥遥标定断天古战场的外围方位。三人立于界台前各自核定记录，准备迈入第三层风暴。',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch2-07 史录封存（宁微）',
        lines: [
          '宁微：「底层的异常刻痕，断代实打实落在已知黑暗大战之前。换言之，单凭战争本身，解释不了上苍外围所有的异变。可时间在前也不等于互为因果——想知道战争与这些更古老的异常究竟是什么关系，我们必须去真正的古战场看一看。」',
        ],
      },
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch2-07 方位校准（公输朔）',
        lines: [
          '公输朔：「祭坛外环的指向碑已经校定，正对着前方那片被称作『断天古战场』的疆域。第二篇的五文明残卷与外围设施老夫会继续留在界台整理，道友随时可以回来研习，不必急于一时。」',
        ],
      },
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch2-07 进军古战场（沈砚）',
        lines: [
          '沈砚：「前路的风声比失落天城更肃杀。道友领完这轮整备结算后，通往断天古战场的路便正式为你敞开——那里究竟埋着怎样的旧账，等踏上战场再一笔笔算清。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m09_pre_war_layer', targetName: '于古老祭坛底层提取早于已知战争年代的异常刻痕', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch2_pre_war_synthesis', targetName: '于上苍史录完成第二篇最终考证（确认部分异常早于已知战争）', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微封存第二篇《失落的文明》阶段判词', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔确认祭坛外围指向断天古战场的勘测方位', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚商议前往断天古战场（M10）的下一篇调查方向', required: 1 },
    ],
    rewards: {
      cultivationXp: 6.5e15,
      spiritStones: 8500,
      items: [
        { itemId: 'mat_v11_seal_core_shard', count: 2 },
        { itemId: 'pill_v11_clear_source_dew', count: 2 },
      ],
      plotFlags: ['flag_xi_ch2_complete', 'flag_xi_ch2_m10_direction_ready'],
    },
  },

  // =========================================================================
  // 第三篇《黑暗战争的另一面》（7 阶段：Ch3-01 ~ Ch3-07）
  // =========================================================================
  {
    id: 'q_v11_ch3_01_enter_battlefield',
    title: '第三篇·踏入古战场（Ch3-01）',
    type: 'main',
    chapter: 3,
    stageCode: 'Ch3-01',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch2_07_pre_war_traces',
    description:
      '跨过古老祭坛指向的界域踏入「断天古战场（XI-M10）」。勘测叠压残阵地貌与多层焦土碎岩，初步确认此地历经不止一个时代的战乱与异变。',
    summaryBrief: '勘测 XI-M10 外围阵线与多层战痕样本，并显式向沈砚通报古战场态势与风险。',
    backgroundLore:
      '断戟插天、战血凝霜的断天古战场远非余烬荒原可比；残破阵线层层叠压，焦土表层下三尺还埋着风化年代完全不同的旧世碎岩。',
    completionHint: '古战场外围勘测已毕，请显式回报沈砚推进下一阶段。',
    settlementText:
      '你亲眼见证了战争的惨烈规模，却也在第一脚踏入时便察觉：这片战场底下，压着不止一个时代的伤疤。',
    stageCutscene:
      '焦土荒风卷起断戟残影，沈砚率拾烬盟外围斥候在碎岩前立起界桩，指着土层剖面神色凝重。',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch3-01 断天古战场态势（沈砚）',
        lines: [
          '沈砚：「断天古战场不是荒原那种零星余烬，这里是真刀真枪打塌过天幕的死地。拾烬盟先替你划出外围安全廊道，你看脚下焦土——表层是黑血灼痕，底下三尺却压着另一套截然不同的断代碎岩。别急着给这场大战下定义，先把阵线和土层原样录下来。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m10_frontline_arrival', targetName: '踏入断天古战场外围并勘测残破阵线地貌', required: 1 },
      { type: 'explore', targetId: 'node_xi_m10_war_layers_survey', targetName: '采集古战场多段纪元叠加的初步战痕样本', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '向沈砚通报断天古战场初步勘测态势与区域风险', required: 1 },
    ],
    rewards: {
      cultivationXp: 7.5e15,
      spiritStones: 9000,
      items: [
        { itemId: 'mat_v11_sky_gold_grain', count: 4 },
        { itemId: 'mat_v11_pure_jade_ash', count: 4 },
      ],
      plotFlags: ['flag_xi_ch3_01_done'],
    },
  },
  {
    id: 'q_v11_ch3_02_war_records',
    title: '第三篇·战争留下的记录（Ch3-02）',
    type: 'main',
    chapter: 3,
    stageCode: 'Ch3-02',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch3_01_enter_battlefield',
    description:
      '收集古战场残壁铭文、阵图与古战留影，筛查不同来源战记互相矛盾的年代与阵向（不强行归为同一场战争）。领奖后开放可选分支 XI-M11 黑雾边境与 XI-M12 万骨战原。',
    summaryBrief: '采集 M10 战碑铭文并筛查多源矛盾战记，向宁微显式回报后开放 M11/M12 可选分支。',
    backgroundLore:
      '同一片高地上，北面铭文记的是界海大动乱时期的惨烈死守，南面断碑却刻着更古老的纪元号。互相打架的原证，反而拆穿了后世混乱合并战史的错漏。',
    completionHint: '多源战记矛盾已完整原样收录，请显式向宁微回报开启后续勘测。',
    settlementText:
      '互相矛盾的战记不是考证的失败，而是揭开历史层叠的第一把钥匙。',
    stageCutscene:
      '宁微将南北两面断碑拓片并置摊开，以朱笔分别框出彼此冲突的纪元编号而不涂改任何一字。',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch3-02 战记矛盾存真（宁微）',
        lines: [
          '宁微：「这三块战碑我都逐字抄录了——同一片高地，北面铭文记的是界海大动乱时期的惨烈死守，南面断碑却刻着更古老的纪元号。战争确实发生过，但后世把几段不同时期的战乱混成了一笔糊涂账。先把这些互相打架的原证原封不动留着，切莫替古人强行圆谎。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m10_war_inscriptions', targetName: '于断天古战场收集残存铭文、阵图与古战留影', required: 1 },
      { type: 'explore', targetId: 'node_xi_m10_contradictory_logs', targetName: '筛查古战场不同来源战记中的年代与阵线矛盾点', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '协助宁微区分古战场各时期战争记录（不强行归为同一场战争）', required: 1 },
    ],
    rewards: {
      cultivationXp: 8.2e15,
      spiritStones: 9500,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 4 }],
      plotFlags: ['flag_xi_ch3_02_done'],
    },
  },
  {
    id: 'q_v11_ch3_03_dark_erosion',
    title: '第三篇·黑暗侵蚀（Ch3-03）',
    type: 'main',
    chapter: 3,
    stageCode: 'Ch3-03',
    giverNpcId: 'npc_v11_gongshu_shuo',
    prereqQuestId: 'q_v11_ch3_02_war_records',
    description:
      '取得黑暗侵蚀实证（M10 战场焦黑阵壕保底路径 OR 可选 XI-M11 黑雾边境深入样本），并在【诡异观测】识别早于战争的非黑暗静默焦裂（不把二者混为一类）。',
    summaryBrief: '双路径取得黑暗侵蚀实证 + 识别 M10 早于战争的非黑暗焦裂，显式向公输朔核对物理差异。',
    backgroundLore:
      '阵壕中翻涌的黑雾带有明显腐蚀与污化气机，确是黑暗力量侵蚀产物；然而三里外的静默焦裂既无黑血气息也不染阴寒，其空间折纹早在大战之前就已刻入岩骨。',
    completionHint: '黑暗侵蚀与非黑暗异常已严格区隔，请向公输朔显式交谈推进。',
    settlementText:
      '黑暗侵蚀确有其事，但它绝非这片天地间唯一一种异变。',
    stageCutscene:
      '公输朔将两道不同观测灵镜并举，黑雾侵蚀与静默焦裂的折纹谱线在半空中截然分岔。',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch3-03 黑暗与非黑暗异常辨析（公输朔）',
        lines: [
          '公输朔：「瞧清楚没有？阵壕里那股黑雾带着明显的腐蚀与污化气机，确是黑暗力量留下的侵蚀；可三里外那道静默焦裂，既无黑血气息，也不染阴寒，它的空间折纹早在大战之前就刻在岩骨里了！蚀痕会那帮蠢材把两样东西混为一谈去炼煞，难怪死无葬身之地。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch3_dark_erosion_evid',
        targetName: '取得黑暗侵蚀实证（M10战场焦黑阵壕确定性保底 OR M11黑雾边境深入样本）',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch3_m10_non_dark_anom_id',
        targetName: '于诡异观测中区分黑暗侵蚀、战争遗留与早于战争的异常（不混为一类）',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔核对黑暗侵蚀与非黑暗异常的物理差异', required: 1 },
    ],
    rewards: {
      cultivationXp: 9.0e15,
      spiritStones: 10000,
      items: [{ itemId: 'mat_v11_origin_rune_plate', count: 4 }],
      plotFlags: ['flag_xi_ch3_03_done'],
    },
  },
  {
    id: 'q_v11_ch3_04_war_remains',
    title: '第三篇·战争遗骸（Ch3-04）',
    type: 'main',
    chapter: 3,
    stageCode: 'Ch3-04',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch3_03_dark_erosion',
    description:
      '取得战争遗骸三类断代实证（M10 古兵冢保底路径 OR 可选 XI-M12 万骨战原深入），查验柳神与小塔历史留影（仅作见证不替代原著战役），局部修复战痕校验台并由公输朔、宁微归档。',
    summaryBrief: '双路径完成遗骸断代、查验柳神/小塔历史留影、修复外围校验台，并与公输朔、宁微完成显式核对。',
    backgroundLore:
      '检验氧化层可见：上层确属黑暗动乱遗兵，中层年代待定，下层镇界残片铸造年代竟比已知黑暗战争早了半个纪元。外围那一缕青绿柳影与残塔回响，则属于不可替代的既定战史。',
    completionHint: '三类遗骸归档与历史见证校验已完成，请先与公输朔、宁微显式交谈结算。',
    settlementText:
      '断代校验台再次驳斥“单一战争论”，而柳神与小塔的余韵也在警示后人严守历史见证的边界。',
    stageCutscene:
      '战痕校验台投影亮起三层截然错位的年代年轮，一缕遥远青柳残影于残壁边缘无声散去。',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch3-04 三类断代与外围校验台（公输朔）',
        lines: [
          '公输朔：「校验台接通后，这批残兵的氧化层一清二楚——上层确属黑暗动乱遗兵，可下层那几块镇界残片，铸造年代比已知黑暗战争早了不止半个纪元。老夫只修外围校验基座，绝不去碰那些残留帝威的残阵。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch3-04 柳神与小塔历史见证（宁微）',
        lines: [
          '宁微：「那一缕青绿柳影与残塔回响，是当年绝代存在血战羽帝留下的历史余韵。我们只需怀着敬畏记录见证，历史早已写定，容不得后人妄加改写。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch3_war_remains_evid',
        targetName: '取得战争遗骸与断代分类实证（M10古兵冢确定性保底 OR M12万骨战原深入勘测）',
        required: 1,
      },
      {
        type: 'explore',
        targetId: 'node_xi_m10_willow_pagoda_echo',
        targetName: '于断天古战场外围查验柳神与小塔历史留影（仅作历史见证，不替代原著战役）',
        required: 1,
      },
      {
        type: 'explore',
        targetId: 'node_xi_m10_archive_beacon_restore',
        targetName: '局部修复古战场外围战痕校验台（万古遗藏，不复原原著战争兵器）',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '由公输朔完成战争产物、未定代遗物与非战异常遗留三类归档', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微校验断代结果与历史见证边界', required: 1 },
    ],
    rewards: {
      cultivationXp: 9.8e15,
      spiritStones: 10500,
      items: [{ itemId: 'mat_v11_sky_gold_grain', count: 5 }],
      plotFlags: ['flag_xi_ch3_04_done'],
    },
  },
  {
    id: 'q_v11_ch3_05_history_confusion',
    title: '第三篇·历史的混淆（Ch3-05）',
    type: 'main',
    chapter: 3,
    stageCode: 'Ch3-05',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch3_04_war_remains',
    description:
      '于残壁外围聆听界海三巨头（屠夫、养鸡的、卖假药的）阶段性历史见证（XI-E07），于【上苍史录】汇总前三篇证据完成《历史的混淆》考证（XI-E08）。领奖后开放 XI-M13 永寂深谷（零依赖 M11/M12）。',
    summaryBrief: '聆听界海三巨头阶段性见证、完成《历史的混淆》考证，先后向沈砚与宁微显式定稿，领奖解锁 XI-M13。',
    backgroundLore:
      '漂泊界海多年的三位旧日巨头扫过残碑点破实情，与实物断代严丝合缝：黑暗战争真实存在，然决不能以此遮蔽更古老的异常与无战争因果之异变。',
    completionHint: '三巨头见证与《历史的混淆》总校已完成，请向沈砚与宁微显式定稿开启永寂深谷。',
    settlementText:
      '《上苍史录》正式落定第三篇核心判词：黑暗战争真实发生，但黑暗战争不能解释所有异常。',
    stageCutscene:
      '屠夫冷眼扫过残碑、卖假药的摇头点拨数语后，三位仙王巨头各自隐入界海迷雾，既未介入战斗，亦不替代探索。',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch3-05 界海三巨头见证与蚀痕会动向（沈砚）',
        lines: [
          '界海三巨头（屠夫）：「界海打了多少万年，后世小辈只记得黑血滔天，却忘了有些怪事在我们踏入界海之前就已露过苗头。」',
          '界海三巨头（卖假药的）：「莫把什么脏水都往一场大战身上泼，也别急着追问尽头是什么——你们眼下的火候，看清脚下这层假象便够了。」（言罢与养鸡的一同各自隐入迷雾，绝不介入玩家战斗。）',
          '沈砚：「蚀痕会趁乱在战场外围撬走了一批残档，但他们连真假年代都分不清。既然深处还有解释不通的回响，下一步便进永寂深谷。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch3-05《历史的混淆》定稿（宁微）',
        lines: [
          '宁微：「三巨头的见证与我们的实物断代完全吻合。我在《上苍史录》落定第三篇核心判词：黑暗战争真实发生，但黑暗战争不能解释所有异常；部分异常早于已知战争，部分战后异常亦无明确战争因果。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'explore',
        targetId: 'node_xi_m10_sea_triad_witness',
        targetName: '于古战场残壁外围聆听界海三巨头（屠夫/养鸡的/卖假药的）阶段性历史见证（XI-E07）',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch3_compare_confusion_done',
        targetName: '于上苍史录对照前三篇证据，完成《历史的混淆》考证（保留矛盾原证）',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚记录界海三巨头历史见证并评估蚀痕会干扰风险', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微定稿阶段结论：黑暗战争真实发生，但无法解释全部异常（XI-E08）', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.05e16,
      spiritStones: 11000,
      items: [{ itemId: 'mat_v11_weird_mist_crystal', count: 5 }],
      plotFlags: ['flag_xi_e07_sea_triad_witness', 'flag_xi_e08_dark_war_truth', 'flag_xi_ch3_05_done'],
    },
  },
  {
    id: 'q_v11_ch3_06_eternal_silence',
    title: '第三篇·永寂深谷（Ch3-06）',
    type: 'main',
    chapter: 3,
    stageCode: 'Ch3-06',
    giverNpcId: 'npc_v11_gongshu_shuo',
    prereqQuestId: 'q_v11_ch3_05_history_confusion',
    description:
      '踏入汇合终点「永寂深谷（XI-M13）」，查验灭世老人、苍鸿羽三帝与尸骸仙帝外围档案（XI-E09，严禁真身挑战），在【诡异观测】五选一合法处置深谷因果异常（不强制净化）并研究外围静默回响石座。',
    summaryBrief: 'M13 初勘 + 查验尸骸仙帝枢纽档案 + 五选一处置谷底异常 + 研究静默石座，显式向公输朔回报归档。',
    backgroundLore:
      '石座档案印证灭世老人与苍、鸿、羽三帝的黑暗源流皆指向尸骸仙帝；然而连尸骸仙帝当年染上黑血的源头在刻度中依然留白，谷底另悬一道无法归类的深层异常。',
    completionHint: '深谷档案与无类异常处置已入卷，请显式向公输朔交谈解译跨区索引。',
    settlementText:
      '黑暗的枢纽止步于尸骸仙帝档案之外；在更深的迷雾之前，留白正是克制考证的底线。',
    stageCutscene:
      '永寂深谷石座浮出半残古纹，公输朔拂去尘霜，对着几道完全空白的源头刻度长叹一声。',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch3-06 尸骸枢纽档案与无类回响（公输朔）',
        lines: [
          '公输朔：「深谷石座里封存的档案极其沉重——灭世老人与苍、鸿、羽三帝的黑暗源流皆指向尸骸仙帝的堕落，可连尸骸仙帝当年染上黑血的源头本身，在石座刻度里依然是一片空白。至于谷底那道无类回响，无论你选择研究、压制还是暂且绕行，切记它既不像黑暗侵蚀，也不像普通战损。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m13_valley_arrival', targetName: '踏入永寂深谷并勘测深谷封存石廊（不依赖M11/M12）', required: 1 },
      {
        type: 'explore',
        targetId: 'node_xi_m13_corpse_emperor_archive',
        targetName: '查验尸骸仙帝与灭世老人/苍鸿羽四帝外围历史档案（XI-E09，严禁真身挑战）',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch3_m13_anom_handled',
        targetName: '于永寂深谷完成无法归类深层异常观测与五选一合法处置（不强制净化）',
        required: 1,
      },
      { type: 'explore', targetId: 'node_xi_m13_echo_relay_study', targetName: '研究深谷外围静默回响石座（万古遗藏，非终极禁区设施）', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔解译永寂深谷深层异常与外围遗迹归档', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.15e16,
      spiritStones: 12000,
      items: [
        { itemId: 'mat_v11_seal_core_shard', count: 2 },
        { itemId: 'mat_v11_origin_rune_plate', count: 4 },
      ],
      plotFlags: ['flag_xi_e09_corpse_emperor_record', 'flag_xi_ch3_06_done'],
    },
  },
  {
    id: 'q_v11_ch3_07_farther_shore',
    title: '第三篇·更远的彼岸（Ch3-07）',
    type: 'main',
    chapter: 3,
    stageCode: 'Ch3-07',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch3_06_eternal_silence',
    description:
      '于永寂深谷尽头对位未解异常读数与更早期观测，完成第三篇终考归档并与宁微、公输朔、沈砚会谈封卷。仅当本任务变为 claimed 后，正式解锁 XI-M14 彼岸荒域（绝不提前完成第四篇或揭露诡异高原坐标）。',
    summaryBrief: 'M13 对位彼岸航向、完成第三篇终考并与三人显式交谈封卷；仅 claimed 后解锁 XI-M14 彼岸荒域。',
    backgroundLore:
      '永寂深谷石座刻度与古殿铜仪、五方祭坛形成清晰三点对位，共同指向更遥远的彼岸荒域。第三篇所有调查归结于此，而未知之源依然静候前方。',
    completionHint: '第三篇《黑暗战争的另一面》终考已完成，请依次与宁微、公输朔、沈砚会谈结算。',
    settlementText:
      '黑暗战争只是漫长黑夜里最惨烈的一章，却不是全部异变的终点。通往彼岸荒域的路标已经点亮。',
    stageCutscene:
      '三枚远距测向仪的光线越过深谷迷雾交叠成一点，指向远方彼岸荒域，却丝毫未越过终极禁区边界。',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch3-07 史录封卷（宁微）',
        lines: [
          '宁微：「第三篇《黑暗战争的另一面》至此封卷。我们还原了黑暗动乱的惨烈，也终于拿到了推翻“单一战争论”的铁证——但所有异常是否同出一源、彼岸之外究竟藏着什么，目前仍是未解之问。」',
        ],
      },
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch3-07 三点对位彼岸（公输朔）',
        lines: [
          '公输朔：「深谷石座的指向刻度与古殿铜仪、五方祭坛三点成线，全都落在深谷尽头之外的彼岸荒域。那片地界或许留着比我们更早的观测者足迹。」',
        ],
      },
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch3-07 彼岸航向开启（沈砚）',
        lines: [
          '沈砚：「前路越往深处走，水越深。道友整备妥当领完这轮结算，通往彼岸荒域的路便正式敞开——至于彼岸之后的事，等咱们活着走过去再看。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'explore',
        targetId: 'node_xi_m13_farther_horizon_coords',
        targetName: '于深谷尽头将未解异常读数与更早期观测记录对位，取得彼岸荒域方向',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch3_final_synthesis_done',
        targetName: '于上苍史录完成第三篇终考归档（保留未解源头与彼岸关联留白）',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微封存第三篇《黑暗战争的另一面》史录定稿', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔校验越过深谷的彼岸观测方位', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚确认前往彼岸荒域（M14）的下一篇调查方向', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.25e16,
      spiritStones: 13000,
      items: [
        { itemId: 'mat_v11_seal_core_shard', count: 2 },
        { itemId: 'pill_v11_clear_source_dew', count: 2 },
      ],
      plotFlags: ['flag_xi_ch3_complete', 'flag_xi_ch3_m14_direction_ready'],
    },
  },

  // =========================================================================
  // 第四篇《彼岸的痕迹》（7 阶段：Ch4-01 ~ Ch4-07）
  // =========================================================================
  {
    id: 'q_v11_ch4_01_cross_valley',
    title: '第四篇·越过深谷（Ch4-01）',
    type: 'main',
    chapter: 4,
    stageCode: 'Ch4-01',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch3_07_farther_shore',
    description:
      '率拾烬盟前哨稳固彼岸荒域外围营地，整理第三篇战争与异常基准，查明彼岸遗迹曾被多个不同年代反复修筑与使用（XI-M14 外围启动）。',
    summaryBrief:
      '越过永寂深谷踏入 M14 彼岸荒域，与沈砚、宁微整理第三篇战争与异常基准，发现彼岸遗迹曾被多个不同年代反复修筑与使用。',
    backgroundLore:
      '第三篇已经证实黑暗战争无法解释全部异常。越过永寂深谷后，彼岸荒域呈现出与战原截然不同的地貌：此地并无单一战役的焦土层，反而叠压着至少三个不同纪年体系的石基、界标与观测刻痕。',
    completionHint:
      '依次完成彼岸荒域外围落脚勘察、与沈砚对话，并在多时期遗迹层取得《彼岸多时期遗迹》线索后，回交领取奖励以开启下一阶段。',
    settlementText:
      '宁微将第三篇的深谷记录与彼岸断层刻痕并列建档，确认这片区域在漫长岁月中曾被不同年代的调查者反复造访，但彼此使用的纪年与分类口径并不统一。',
    stageCutscene:
      '深谷彼岸的灰雾缓缓散开，残破的观测界碑层层叠压在风化岩台上。沈砚抬手按住罗盘，低声道：「这里不是战场，更像是一座被几代人接力留下的观察站。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch4-01 越谷建立基准（沈砚 · onAccept）',
        lines: [
          '沈砚：「永寂深谷那边的战争档案已经证明，单靠黑暗大战解释不了所有异常。」',
          '沈砚：「既然越过了深谷，这一程的目标就不再是找战场遗骸，而是查清谁在更早的年代里观测过这里。」',
          '沈砚：「先稳住落脚点，不要贸然深入未知裂隙，也别对蚀痕会掉以轻心。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-01 多时期遗迹考（宁微 · onProgress）',
        lines: [
          '宁微：「我把万骨战原和永寂深谷的原始抄件都带过来了，正好拿来和彼岸遗迹的铭文对照。」',
          '宁微：「你看这处地基的修补痕迹——底层是极古老的契刻，中层用了另一套历法，最上层甚至还保留着后世加固的阵纹。同一座遗迹，至少被三拨不同年代的人修过。」',
        ],
      },
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch4-01 基准落定（沈砚 · onClaim）',
        lines: [
          '沈砚：「不同年代的人盯着同一片区域做记录，绝不是巧合。基准建好了，接下来去看看那三座并立的残破观测构筑。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m14_landing_survey', targetName: '抵达 M14 彼岸荒域外围并完成落脚点勘察', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚确认第四篇调查基准与外围警戒边界', required: 1 },
      { type: 'explore', targetId: 'node_xi_m14_multiera_ruins', targetName: '勘察彼岸遗迹多时期修筑层并提取年代断层记录', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_clue_m14_multiera', targetName: '将彼岸多时期遗迹证据移交宁微归档（clue_xi_m14_multiera_foundations）', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.35e16,
      spiritStones: 13500,
      plotFlags: ['flag_xi_ch4_01_done'],
    },
  },
  {
    id: 'q_v11_ch4_02_beyond_relics',
    title: '第四篇·彼岸遗迹（Ch4-02）',
    type: 'main',
    chapter: 4,
    stageCode: 'Ch4-02',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch4_01_cross_valley',
    description:
      '调查彼岸残破三重观测遗址，发现叶凡发起、狠人大帝与无始大帝共同参与的古代观测记录残页，并观测历史叠层回响异常（XI-E10 彼岸观测遗迹；绝不擅补高原结论）。',
    summaryBrief:
      '深入 M14 发现三重观测遗址，确认其为叶凡发起、狠人大帝与无始大帝共同参与的古代观测活动遗留，但现存记录残缺，无法还原全部行动过程。',
    backgroundLore:
      '三重观测遗址由三座彼此呼应的古台构成，既非祭祀坛，也非防御阵垒。公输朔从构件中辨认出纯观测用途的校准基座，宁微则从残页中读出三套互为补充的异常分类记录——它们共同指向一场跨区域的古代联合观测。',
    completionHint: '依次调查三重观测遗址、观测外围叠层异常、提取三帝观测残页并与宁微核对后领取奖励。',
    settlementText:
      '《上苍史录》正式收录三重观测遗址档案：叶凡曾发起古代观测活动，狠人大帝与无始大帝共同参与，记录涉及多片外围区域，但现存残页不足以推断三人是否掌握诡异源头的完整真相。',
    stageCutscene:
      '三座残缺的观测石台呈三角遥望，台心仍残留着截然不同却彼此校准的刻痕。宁微轻拂石面尘埃，低声念出残页落款背后的旧史——那是一场跨越诸域的静默观测。',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch4-02 三重遗址鉴定（公输朔 · onAccept）',
        lines: [
          '公输朔：「这三座台基既没有聚灵祭槽，也没有攻伐阵眼，全是为长期观测和比对天象、空间波动而建的。」',
          '公输朔：「更奇特的是，三座台基的校准手法各有师承，却刻意留出了互相校验的接口。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-02 三帝残页释读（宁微 · onProgress）',
        lines: [
          '宁微：「残页里的措辞很克制，但脉络非常清楚：这场古代观测活动由叶凡发起，狠人大帝与无始大帝共同参与。」',
          '宁微：「他们留下的记录不止覆盖彼岸荒域，还提到了其他区域的异常样本。不过残页缺损太多，我们只能确认他们观测过什么，绝不能替古人补写他们没留下的结论。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-02 史观定界（宁微 · onClaim）',
        lines: [
          '宁微：「记住史官的底线：三帝的观测记录证明异常值得长期追踪，但现存资料既没给出终极答案，也没有任何坐标。下一步，我们得拿这些样本去和旧图记录做跨区比对。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m14_triple_obs_site', targetName: '勘察 M14 三重观测遗址的三处并列观测构筑', required: 1 },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch4_m14_layered_observed',
        targetName: '观测三重遗址外围的历史叠层回响异常（记录而不强行抹除）',
        required: 1,
      },
      { type: 'explore', targetId: 'node_xi_m14_three_emperors_fragments', targetName: '提取三重观测残页并核对三帝观测活动遗留', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微、公输朔复核三组观测构筑的结构与文本差异', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.45e16,
      spiritStones: 14000,
      plotFlags: ['flag_xi_e10_beyond_observation_relics'],
    },
  },
  {
    id: 'q_v11_ch4_03_similar_echoes',
    title: '第四篇·相似的回响（Ch4-03）',
    type: 'main',
    chapter: 4,
    stageCode: 'Ch4-03',
    giverNpcId: 'npc_v11_gongshu_shuo',
    prereqQuestId: 'q_v11_ch4_02_beyond_relics',
    description:
      '将 M06、M12、M13 与 M14 异常样本横向比对，确立『现象相似、记录有异、因果未定』原则并锁定古渡枢纽。领奖后解锁 XI-M15 无尽古渡（可选链 XI-X05 绝不卡主线）。',
    summaryBrief:
      '将无字碑林（M06）、万骨战原（M12）、永寂深谷（M13）与彼岸荒域（M14）的异常样本并列对照，确立『现象相似、记录有异、因果未定』的方法论，并开放 M15 无尽古渡。',
    backgroundLore:
      '多地异常记录呈现出令人在意的重复波形，但不同年代记录者给出的成因解释却大相径庭。公输朔指出，既然如此分散的观测档案能留下统一格式的比对编码，古代必然存在专门负责跨区汇集与传递资料的枢纽设施。',
    completionHint:
      '完成 M14 跨区异常样本对照、空间回响观测、首次第四篇线索比对并与公输朔对话；领取奖励后方可解锁 M15 无尽古渡。（注：XI-X05 为可选跨图链，非本阶段前置。）',
    settlementText:
      '三类结论正式写入《诡异观测》与《上苍史录》：相似现象可复现、不同年代解释存在冲突、现有证据不足以判定同源。公输朔据此锁定了古代信息枢纽——M15 无尽古渡的外围入口。',
    stageCutscene:
      '四枚来自不同地界的水晶拓片在观测盘上投影出近似的波纹，却在年代刻度处骤然错位。公输朔眯起眼：「这些记录不是在原地各自腐烂的，它们曾经被人从四面八方送往同一座渡口。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch4-03 跨区对齐（公输朔 · onAccept）',
        lines: [
          '公输朔：「把无字碑林、万骨战原、永寂深谷还有这里的数据摊开一起看，你会发现波形确实像，但注释口径完全对不上。」',
          '公输朔：「别急着把相似当成同源——先核对误差，再查这些档案是怎么跨区传到这里来的。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-03 因果未定界线（宁微 · onProgress）',
        lines: [
          '宁微：「比对结果很清楚：相似现象存在、记录差异存在、因果关系仍未确定。」',
          '宁微：「如果你顺路在彼岸荒域角落发现了那份『无法归类的记录』残卷，可以单独归入跨图档案，但不必为了它卡住主线进度。」',
        ],
      },
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch4-03 锁定无尽古渡（公输朔 · onClaim）',
        lines: [
          '公输朔：「封存石匣的转运印记都指向同一个地方——无尽古渡。航道已经校准完毕，可以启程前往 M15 了。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch4_cross_region_evid',
        targetName: '在 M14 跨区比对台或映照石脊调取 M06/M12/M13 与 M14 异常样本',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch4_m14_resonance_observed',
        targetName: '在诡异观测系统中完成跨区域空间回响观测并标注『相似但因果未定』',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch4_compare_cross_region_done',
        targetName: '完成《跨区域异常回响对照》阶段考证（compare_xi_ch4_cross_region_echo）',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '向公输朔汇报对照结果并锁定通往无尽古渡的外围航道', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.55e16,
      spiritStones: 14500,
      items: [{ itemId: 'mat_v11_seal_core_shard', count: 2 }],
      plotFlags: ['flag_xi_ch4_03_done'],
    },
  },
  {
    id: 'q_v11_ch4_04_endless_ferry',
    title: '第四篇·无尽古渡（Ch4-04）',
    type: 'main',
    chapter: 4,
    stageCode: 'Ch4-04',
    giverNpcId: 'npc_v11_gongshu_shuo',
    prereqQuestId: 'q_v11_ch4_03_similar_echoes',
    description:
      '勘察无尽古渡与核心调查点『失落渡站』，检视古渡资料封存坞，证实古渡曾承担跨区域信息传递与封存功能，绝非时间通道，也不通往终极禁区。',
    summaryBrief:
      '踏入 M15 无尽古渡与核心调查点『失落渡站』，证实古渡曾承担跨区域观测资料传递与封存功能，但并非时间通道，也不通往终极禁区或诡异高原。',
    backgroundLore:
      '无尽古渡的残破石栈悬浮在苍茫雾海边缘，渡站内残留着成排的铭文信匣与中继石柱。失落渡站中既保存了三帝观测之后整理者的抄本，也混杂着明显早于三帝时代的更古老残片，且存在大段无法衔接的断档。',
    completionHint:
      '依次勘察无尽古渡残骸、调查失落渡站、检视古渡资料封存坞并与公输朔对话，领取奖励后开启下一阶段。',
    settlementText:
      '公输朔完成结构鉴定：无尽古渡是古代跨区域信息传递与资料汇集枢纽，不具备时间穿越能力，也未连接终极禁区；其残存信匣为还原不同年代的历史断层提供了关键载体。',
    stageCutscene:
      '断折的古渡灯柱在雾霭中微微明灭，石匣上的转运编码横跨数个失落纪元。公输朔敲了敲空荡的渡桥基座：「别听蚀痕会胡扯什么时空古路，这里只渡信件与档案，不渡活人去往过去。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch4-04 古渡结构鉴定（公输朔 · onAccept）',
        lines: [
          '公输朔：「无尽古渡的名字容易让人误会，但从结构上看，它从来不是什么时间通道。」',
          '公输朔：「这里没有逆转光阴的阵核，也没有通往终极禁区的航路——它就是一座用来跨区转运和封存观测档案的古代渡站。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-04 失落渡站断代混存（宁微 · onProgress）',
        lines: [
          '宁微：「失落渡站里的残片跨度太大了：一部分明显出自三帝观测活动之后的整理者之手，另一部分却早于三帝时代，中间还缺了整整几段纪年。」',
          '宁微：「这说明它们并非由同一个组织统一编纂，而是不同年代的人先后借用过这座渡口留存资料。」',
        ],
      },
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch4-04 封存坞底层拆封（公输朔 · onClaim）',
        lines: [
          '公输朔：「渡站封存坞的底层还有几批未拆封的年代档案，甚至提到了更早以前主动叩击高原的强者。交给你和宁微去厘清时间线吧。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m15_ferry_ruins', targetName: '勘察 M15 无尽古渡渡口残骸与信息传递结构', required: 1 },
      { type: 'explore', targetId: 'node_xi_m15_lost_ferry_station', targetName: '深入『失落渡站』提取跨区域观测资料残片（确认古渡非时间通道）', required: 1 },
      { type: 'explore', targetId: 'node_xi_m15_ferry_archive_dock_entry', targetName: '检查古渡资料封存坞的跨区转运结构', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔确认古渡仅作跨区资料传递、不通向过去未来或终极禁区', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.65e16,
      spiritStones: 15000,
      plotFlags: ['flag_xi_ch4_04_done'],
    },
  },
  {
    id: 'q_v11_ch4_05_divided_history',
    title: '第四篇·被分隔的历史（Ch4-05）',
    type: 'main',
    chapter: 4,
    stageCode: 'Ch4-05',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch4_04_endless_ferry',
    description:
      '将叶凡发起、狠人与无始参与的观测活动、花粉帝主动进攻高原并陨落于高原之外的旧史遗留，以及更早期观测资料纳入同一时间轴框架（XI-E11 三帝观测遗产，严禁混同）。',
    summaryBrief:
      '将三帝观测活动、花粉帝主动进攻诡异高原并陨落于高原之外的历史遗留、以及更早期的观测资料纳入同一时间轴框架，厘清其独立年代与不可消除的记录冲突。',
    backgroundLore:
      '在失落渡站最深处的石匣中，一缕早已被岁月封存的枯败花粉道韵与古老战记被重新读出——它指向曾主动向诡异高原发起进攻、最终陨落于高原之外的花粉帝。宁微坚持将三条线索严格分栏，拒绝把不同时代强者的行动强行拼凑为同一场计划。',
    completionHint:
      '依次调查花粉帝历史遗留节点、梳理断代窖三条历史线并与宁微确认历史结论，领取奖励以进入 CH4-06。',
    settlementText:
      '第四篇核心史观确立：不同时期的探索者与强者曾以不同方式接触、观测或追寻异常现象；三帝观测活动与花粉帝进攻高原属于彼此独立的历史进程，现有遗留既存在相互印证，也保留无法消除的冲突，不能推出任何一方掌握了完整真相或高原坐标。',
    stageCutscene:
      '渡站封存匣开启的一瞬，半片失色的古花残影在空气中一闪而逝，旋即归于沉寂。宁微合上史册，神色肃然：「她曾独自叩击高原，最终陨落于高原之外。后世之人唯有如实记下这份孤勇，绝不可添枝加叶。」',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-05 三线并置分栏（宁微 · onAccept）',
        lines: [
          '宁微：「这批档案里同时出现了三组年代截然不同的记录：叶凡发起、狠人大帝与无始大帝参与的观测活动；更早之前主动进攻诡异高原并陨落于高原之外的花粉帝遗留；还有连纪年都无法对齐的更早期残片。」',
          '宁微：「我们必须把它们放在同一个框架里比对，但绝不能把不同时代的人混为一谈。」',
        ],
      },
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch4-05 斥驳臆测（沈砚 · onProgress）',
        lines: [
          '沈砚：「蚀痕会那帮人总想把古史剪碎了拼成他们想要的神话，甚至鼓吹花粉帝曾深入高原留下秘径。」',
          '沈砚：「记住我们手里实打实的证据：记录只证明她的进攻意志、行动方向与陨落于高原之外的结局，任何越界的臆测都必须剔除。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-05 分栏落档（宁微 · onClaim）',
        lines: [
          '宁微：「三条历史线已经分栏落档。现在我们有了足够多的跨纪元样本，下一步需要公输朔有限恢复外围观测设施，把这些彼此矛盾的记录做一次完整对照。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'explore',
        targetId: 'node_xi_m15_pollen_empress_memorial',
        targetName: '调查 M15 花粉帝历史遗留节点，核实其主动进攻诡异高原并陨落于高原之外的史实',
        required: 1,
      },
      {
        type: 'explore',
        targetId: 'node_xi_m15_divided_chronology_vault',
        targetName: '在渡站断代窖中并列梳理三帝观测、花粉帝遗留与更早期观测三条独立时间线',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微确认三条历史线不可混同，并记录年代冲突清单', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.75e16,
      spiritStones: 15500,
      plotFlags: ['flag_xi_e11_three_emperors_legacy'],
    },
  },
  {
    id: 'q_v11_ch4_06_beyond_observation',
    title: '第四篇·彼岸之上的观测（Ch4-06）',
    type: 'main',
    chapter: 4,
    stageCode: 'Ch4-06',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch4_05_divided_history',
    description:
      '有限恢复 M14/M15 外围观测与资料比对设施，稳控或研究古渡史录因果干扰异常，完成跨纪元综合对照考证（XI-E12 花粉帝遗留；绝不解除封印或产出高原坐标）。',
    summaryBrief:
      '由公输朔主持有限恢复 M14、M15 外围观测与资料比对设施，联动四系统产出跨纪元对照结果、历史矛盾清单与指向 M16 的进一步调查需求。',
    backgroundLore:
      '公输朔刻意截断了古设施中所有可能指向未知深域的冗余接口，只重启了外围读档与记录校准回路。四系统联动运转后，M14 与 M15 的跨纪元资料在比对盘上交汇，既凸显出无法调和的年代冲突，也指向了一片尚未充分调查的更深外围区域。',
    completionHint:
      '依次有限恢复 M14/M15 指定外围观测设施、处理古渡史录干扰、完成跨纪元综合对照考证并与宁微复核后领取奖励。',
    settlementText:
      '四项阶段产出已归档：跨纪元观测对照结果、历史矛盾清单、无法解释的异常关联报告，以及指向 M16 的外围调查需求。外围观测设施严格维持在读档与比对权限内，终极禁区封印完好无损。',
    stageCutscene:
      '两座跨越彼岸与古渡的外围观测台同时亮起微弱的校准辉光，光束只在记录碑面交织出密密麻麻的对照表与冲突标红，随后便在深雾边界之前戛然而止——那里没有坐标，只有一道值得继续追查的回响方向。',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch4-06 截断深域接口（公输朔 · onAccept）',
        lines: [
          '公输朔：「我把所有与通道、远距定位沾边的古阵眼全锁死了，这次只恢复外围观测、资料读取和记录比对三项功能。」',
          '公输朔：「终极禁区的封印一根毫毛都不会碰——我们要的是看清账本，不是拿命去撬门。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-06 七处矛盾出炉（宁微 · onProgress）',
        lines: [
          '宁微：「综合对照跑出来了：三帝观测残页、花粉帝遗留记录和更早期的异常波形确实存在交叉印证，但也留下了七处无法消除的年代与结论矛盾。」',
          '宁微：「没有坐标，也没有『万恶同源』的铁证——但所有线索的余波，都稳定地指向同一个尚未勘察的外围方向。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-06 汇总移交（宁微 · onClaim）',
        lines: [
          '宁微：「报告整理完毕，回营地找沈砚汇总第四篇的全部证据吧，看看下一步该怎么推进。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'explore',
        targetId: 'node_xi_m14_outer_obs_restore',
        targetName: '协助公输朔有限恢复 M14 三重外围观测台（仅恢复资料读取与记录比对）',
        required: 1,
      },
      {
        type: 'explore',
        targetId: 'node_xi_m15_ferry_relay_restore',
        targetName: '协助公输朔有限恢复 M15 古渡中继观测塔（不恢复任何通道或坐标定位）',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch4_m15_interference_handled',
        targetName: '在诡异观测系统中研究或稳控古渡史录干扰异常（支持 study/suppress/bypass 等五选一策略）',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch4_compare_synthesis_done',
        targetName: '完成《彼岸之上跨纪元综合对照》考证，生成矛盾清单与外围调查需求',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微复核综合对照报告并确认终极禁区封印未受触动', required: 1 },
    ],
    rewards: {
      cultivationXp: 1.85e16,
      spiritStones: 16000,
      plotFlags: ['flag_xi_e12_pollen_empress_legacy'],
    },
  },
  {
    id: 'q_v11_ch4_07_source_echo',
    title: '第四篇·源头回响（Ch4-07）',
    type: 'main',
    chapter: 4,
    stageCode: 'Ch4-07',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch4_06_beyond_observation',
    description:
      '汇总前四篇历史、文明与观测证据，校准通往 M16「源头回响之地」的外围方向信标。领奖后正式解锁 XI-M16（绝不生成高原坐标，亦不提前启动第五篇）。',
    summaryBrief:
      '与拾烬盟汇总第四篇全部跨纪元观测证据，确认更深处存在值得继续调查的外围区域，领取完成后正式开放 M16『源头回响之地』方向。',
    backgroundLore:
      '综合三帝观测遗产、花粉帝历史遗留、跨区域异常对照与古渡资料后，拾烬盟确认 M14 与 M15 的观测余波共同指向更深处的外围调查区『源头回响之地』。现有证据既不能证明那里就是诡异高原，也不包含高原坐标，但足以支撑下一阶段的外围历史总考。',
    completionHint:
      '校准无尽古渡边缘的外围方向信标并与沈砚汇总考证；领取奖励后正式开放 M16 源头回响之地（第五篇内容暂未开放）。',
    settlementText:
      '第四篇《彼岸的痕迹》结案：我们确认了不同纪元针对异常的长期观测与相互印证，保留了尚无法消除的史料冲突，并正式取得前往 M16『源头回响之地』的外围调查方向。',
    stageCutscene:
      '古渡尽头的风静了下来。沈砚收起标好外围航向的图卷，宁微合上第四篇史录，公输朔将观测台调回低功耗守望状态。前方迷雾深处仍有回响，但真正的历史总考，还在下一程等着众人。',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch4-07 第四篇史录定稿（宁微 · onAccept）',
        lines: [
          '宁微：「第四篇的阶段考证已经誊写完毕：三帝的跨区观测、花粉帝主动叩击高原而陨落于高原之外的旧史、以及古渡保存的多年代冲突记录，全都保留了原始证词与修订批注。」',
        ],
      },
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch4-07 设施低功耗守望（公输朔 · onProgress）',
        lines: [
          '公输朔：「M14 和 M15 的外围观测台已经稳定在有限运行状态，只能读档和校准方向，绝对不会越界触碰任何深层封印。」',
        ],
      },
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch4-07 开放 M16 外围航向（沈砚 · onClaim）',
        lines: [
          '沈砚：「现有证据不能证明前方就是诡异高原，我们手里也没有什么高原坐标。」',
          '沈砚：「但既然所有观测回响都指向『源头回响之地』，拾烬盟就先做好休整与外围布防——等时机成熟，再正式开启下一阶段调查。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'explore',
        targetId: 'node_xi_m15_m16_bearing_beacon',
        targetName: '在无尽古渡边缘校准指向 M16『源头回响之地』的外围调查方向（不含高原坐标）',
        required: 1,
      },
      {
        type: 'talk',
        targetId: 'npc_v11_shen_yan',
        targetName: '与沈砚、宁微、公输朔汇总第四篇阶段性考证并签署外围调查方向',
        required: 1,
      },
    ],
    rewards: {
      cultivationXp: 1.95e16,
      spiritStones: 16500,
      items: [{ itemId: 'pill_v11_clear_source_dew', count: 3 }],
      plotFlags: ['flag_xi_ch4_complete'],
    },
  },

  // =========================================================================
  // 第五篇《源头的回响》（8 阶段：Ch5-01 ~ Ch5-08）
  // =========================================================================
  {
    id: 'q_v11_ch5_01_reach_echo_land',
    title: '第五篇·抵达回响之地（Ch5-01）',
    type: 'main',
    chapter: 5,
    stageCode: 'Ch5-01',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch4_07_source_echo',
    requiredPlotFlags: ['flag_xi_ch4_complete'],
    description:
      '承接第四篇外围方向正式进入 M16 源头回响之地，与沈砚、宁微、公输朔完成初步勘察，提取首批源头回响记录。',
    summaryBrief:
      '承接第四篇外围方向正式进入 M16 源头回响之地，与沈砚、宁微、公输朔完成初步勘察，确认此处保存着跨越多个纪元的外围观测遗迹与首批回响记录。',
    backgroundLore:
      '源头回响之地既不是单一文明的城池，也不是某场战争的古战场，而是一片被不同纪元反复选作外围观测汇流点的古老荒台。残破的环形基座与石匣中保存着能与 M14、M15 呼应的刻痕，也夹杂着无法归入任何已知年表的空白片段。',
    completionHint: '依次完成 M16 外围勘察与观测遗迹调查，并与沈砚、宁微、公输朔分别完成显式对话后领取奖励。',
    settlementText: '第五篇调查营地已在 M16 外围稳固建立，首批源头回响记录归入《上苍史录》，团队正式转入全卷历史证据汇集阶段。',
    stageCutscene:
      '环形古台的断柱在苍灰雾霭中若隐若现，远方深处传来低沉而克制的回响。沈砚抬手示意众人止步于安全界桩之外：『这里就是外围的终点了，先把前四程带回来的每一张底稿都摊开核对一遍。』',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch5-01 外围定桩与分工（沈砚 · onAccept）',
        lines: [
          '沈砚：「从余烬荒原一路走到源头回响之地，拾烬盟的防线已经推到了极限。记住，我们的目标是查明外围历史与回响规律，不是拿命去闯未知禁区。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch5-01 编号对照初检（宁微 · onProgress）',
        lines: [
          '宁微：「这些刚拓下来的源头回响刻痕，有几段和彼岸荒域、无尽古渡的编号完全对得上，接下来得做一次真正意义上的《上苍外围历史总考》。」',
        ],
      },
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch5-01 环形基座测绘（公输朔 · onClaim）',
        lines: [
          '公输朔：「这片环形基座由观测主阵、记录核心、校准台和汇集坞四套外围构件组成。等史料与异常账本核清，老夫就带人把它们有限修起来。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m16_outer_arrival_camp', targetName: '完成 M16 源头回响之地外围初步勘察并建立联合营地', required: 1 },
      { type: 'explore', targetId: 'node_xi_m16_outer_obs_ruins', targetName: '发现 M16 外围古代观测遗迹并提取第一组源头回响记录', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚确认 M16 外围防线与第五篇调查分工', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微核对 M16 初次记录与 M14/M15 档案的对应关系', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '与公输朔确认外围观测中枢的受损结构', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.0e16,
      spiritStones: 17000,
      plotFlags: ['flag_xi_ch5_01_done'],
    },
  },
  {
    id: 'q_v11_ch5_02_gather_history',
    title: '第五篇·汇集历史（Ch5-02）',
    type: 'main',
    chapter: 5,
    stageCode: 'Ch5-02',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch5_01_reach_echo_land',
    requiredPlotFlags: ['flag_xi_ch5_01_done'],
    description:
      '汇总五大文明、黑暗战争、三帝与花粉帝彼岸历史、跨区域异常与 M16 源头回响五类核心证据，定稿《上苍外围历史总考》（XI-E13），达成终局前置一。',
    summaryBrief:
      '汇总五大文明、黑暗战争、三帝与花粉帝彼岸历史、跨区域异常与 M16 源头回响五类核心证据，由宁微定稿《上苍外围历史总考》，达成终局前置一。',
    backgroundLore:
      '总考并非为了编织一部无所不知的终极史诗，而是要将前四篇零散的证词置于同一张年表之下：五大文明各自独立、战争不能解释全部异常、三帝观测与花粉帝叩击高原彼此独立，而尚未证实的空白必须如实留白。',
    completionHint: '在 M16 汇档台归并五类核心证据、完成《上苍外围历史总考》比对并与宁微对话后领取奖励（不要求 54 件器物或全部支线）。',
    settlementText: '《上苍外围历史总考》（XI-E13）正式封卷：终局前置一 history_total_review 成立。所有原始证词与未解留白完整保留。',
    stageCutscene:
      '五卷来自余烬荒原、失落天城、断天古战场、彼岸荒域与源头回响之地的档案在案上依次展开。宁微在卷末落笔签注：『凡有实证者皆录，凡无定论者皆留白。』',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch5-02 五类档案归并（宁微 · onAccept）',
        lines: [
          '宁微：「这次总考只汇集前四篇已经确立的五类核心实证，绝不会强求你把所有藏品或偏门支线搜罗殆尽。五大文明各自独立、战争不能解释全部异常、所有空白如实留白。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'explore',
        targetId: 'node_xi_m16_history_convergence_desk',
        targetName: '在 M16 总考汇档台汇集五文明、黑暗战争、彼岸观测、跨区异常与 M16 五类核心证据',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch5_compare_grand_history_done',
        targetName: '完成《上苍外围历史总考》五类证据综合考证（保留历史空白与不确定性）',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微正式定稿《上苍外围历史总考》并写入终局前置一', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.1e16,
      spiritStones: 17500,
      plotFlags: ['flag_xi_e13_grand_history_audit', 'flag_xi_prep_history_audit'],
    },
  },
  {
    id: 'q_v11_ch5_03_anomaly_comparison',
    title: '第五篇·异常对照（Ch5-03）',
    type: 'main',
    chapter: 5,
    stageCode: 'Ch5-03',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch5_02_gather_history',
    requiredPlotFlags: ['flag_xi_prep_history_audit'],
    description:
      '将 M01–M04、M05–M09、M10–M13、M14–M15 与 M16 五大区段的关键异常纳入统一观测框架对照，严守『相似不等于同源』边界，达成终局前置二。',
    summaryBrief:
      '将 M01–M04、M05–M09、M10–M13、M14–M15 与 M16 五大区段的关键异常纳入统一观测框架比对，保留『相似不等于同源』边界，达成终局前置二。',
    backgroundLore:
      '当五大区段的六类异常频谱首次在同一座校准盘上并列展开时，部分跨年代波动呈现出清晰的相互印证，但也有大量局部环境与战争遗留异常彼此独立。团队坚守底线：现象关联绝不等于因果已定。',
    completionHint: '完成 M16 源头回响异常观测、五大区段矩阵汇入、异常对照考证，并分别与宁微、公输朔对话后领取奖励。',
    settlementText: '跨区域异常对照档案正式定稿：终局前置二 cross_region_anomaly_comparison 成立。频谱参数已交付公输朔用于下一步设施恢复。',
    stageCutscene:
      '五段跨越全卷的异常波纹在光幕上交错重叠，重合处亮起幽蓝标线，分歧处则标出醒目的留白刻度。公输朔点头道：『有了这套频谱基准，外围四座古设施总算能对准刻度了。』',
    stageDialogues: [
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch5-03 相似不等于同源（宁微 · onAccept）',
        lines: [
          '宁微：「把余烬荒原到源头回响之地的五个区段放在同一张表里看，绝不可看见相似波形就喊同源，更不要求强行净化所有旧图异常。」',
        ],
      },
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch5-03 频谱校准交接（公输朔 · onProgress）',
        lines: [
          '公输朔：「六类异常的频谱参数我都校核过了，单凭对照表还推不出什么高原坐标——必须把 M16 的四座外围古设施修起来才行。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch5_m16_resonance_observed',
        targetName: '在诡异观测中记录 M16 源头外围跨频回响异常（不要求强制净化）',
        required: 1,
      },
      {
        type: 'explore',
        targetId: 'node_xi_m16_five_band_anomaly_matrix',
        targetName: '将 M01–M04、M05–M09、M10–M13、M14–M15 与 M16 五大区段异常纳入统一对照矩阵',
        required: 1,
      },
      {
        type: 'plot_flag',
        targetId: 'flag_xi_ch5_compare_anomaly_matrix_done',
        targetName: '完成《全卷五大区段跨区域异常对照考证》，确立『相似不等于同源、关联不等于因果确定』边界',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微校验跨区域异常对照档案', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '由公输朔核对六类异常频谱校准参数', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.2e16,
      spiritStones: 18000,
      plotFlags: ['flag_xi_prep_anomaly_matrix'],
    },
  },
  {
    id: 'q_v11_ch5_04_observation_system',
    title: '第五篇·古代观测体系（Ch5-04）',
    type: 'main',
    chapter: 5,
    stageCode: 'Ch5-04',
    giverNpcId: 'npc_v11_gongshu_shuo',
    prereqQuestId: 'q_v11_ch5_03_anomaly_comparison',
    requiredPlotFlags: ['flag_xi_prep_anomaly_matrix'],
    description:
      '利用既有材料依次恢复 M16 四座指定外围观测设施（观测主阵、历史记录核心、回响校准设施、资料汇集设施），触发 XI-E14 并达成终局前置三。',
    summaryBrief:
      '在公输朔主持下，利用既有采集、炼器、阵法与探索所得确定性材料，依次恢复 M16 四座指定外围观测设施，达成终局前置三。',
    backgroundLore:
      '依据三帝观测遗址留下的校准法门与五大文明外围技术积累，观测主阵、历史记录核心、回响校准设施与资料汇集设施依次重归外围可运行状态。体系虽已能够稳定读档与比对，却仍无法直接输出诡异高原坐标。',
    completionHint: '依次完成 M16 四座指定外围观测设施的修复（材料均复用既有产出），随后与公输朔对话领取奖励。',
    settlementText: '古代外围观测体系恢复至可运行状态（XI-E14），终局前置三 ancient_observation_system_restored 成立。',
    stageCutscene:
      '四座环绕古台的外围设施依次亮起沉稳的青白微光，数据流在记录核心中顺畅流转，却在某一纪年节点齐齐戛然而止。公输朔皱眉敲击石案：『机器修好了，可当年用它的人，怎么像突然放下笔一样没了声息？』',
    stageDialogues: [
      {
        npcId: 'npc_v11_gongshu_shuo',
        stepLabel: 'Ch5-04 四设施有限恢复（公输朔 · onClaim）',
        lines: [
          '公输朔：「四座设施用的全是我们既有的源纹阵盘、晶核碎片、净灰、天金砂和雾源结晶，绝不新造货币、也不要求五文明全复原。只是刚读出来的日志到处是突然截断的空白，你和宁微得去查个明白。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m16_restore_main_array', targetName: '恢复 M16『观测主阵』（外围异常观测，复用既有材料体系）', required: 1 },
      { type: 'explore', targetId: 'node_xi_m16_restore_history_core', targetName: '恢复 M16『历史记录核心』（跨纪元档案读取与比对）', required: 1 },
      { type: 'explore', targetId: 'node_xi_m16_restore_echo_calibrator', targetName: '恢复 M16『回响校准设施』（跨区观测校准）', required: 1 },
      { type: 'explore', targetId: 'node_xi_m16_restore_archive_aggregator', targetName: '恢复 M16『资料汇集设施』（整合并读出外围观测资料）', required: 1 },
      { type: 'talk', targetId: 'npc_v11_gongshu_shuo', targetName: '协同公输朔验收四座外围观测设施并确认不具备直接定位高原能力', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.3e16,
      spiritStones: 18500,
      items: [{ itemId: 'mat_v11_seal_core_shard', count: 3 }],
      plotFlags: ['flag_xi_e14_observation_restored', 'flag_xi_prep_facility_restored'],
    },
  },
  {
    id: 'q_v11_ch5_05_interrupted_survey',
    title: '第五篇·中断的调查（Ch5-05）',
    type: 'main',
    chapter: 5,
    stageCode: 'Ch5-05',
    giverNpcId: 'npc_v11_ning_wei',
    prereqQuestId: 'q_v11_ch5_04_observation_system',
    requiredPlotFlags: ['flag_xi_prep_facility_restored'],
    description:
      '追查古代观测活动中断与设施停运年代差，拦截蚀痕会残余破坏，形成中断调查结论（flag_xi_ch5_interrupted_investigation）；不提前产出终局前置四或高原坐标。',
    summaryBrief:
      '追查古代观测活动中断、设施停运年代差与无法复现的历史留白，同时击退试图破坏设施的蚀痕会残余成员，完成蚀痕会原创势力收束。',
    backgroundLore:
      '读出的停运日志显示，不同设施并非在同一天被摧毁，而是历经数个漫长纪元因封存、撤离、失联与未知干扰陆续停摆。与此同时，已失去组织能力的蚀痕会残党趁虚而入，在沈砚与玩家的联合拦截下彻底溃散。',
    completionHint: '依次查明记录中断点、拦截蚀痕会残余冲突、观测断层异常并与宁微确立中断调查结论后领取奖励。',
    settlementText: '中断调查结论正式入档：拒绝将历史空白简单归咎为单一袭击，亦确认蚀痕会绝非终极幕后黑手。',
    stageCutscene:
      '最后几名蚀痕会残党丢下残破的盗掘法器仓皇遁入外围灰雾，再无重整旗鼓的可能。沈砚收剑而立，目光投向记录核心中大片空白的断代页：『外围的杂音清干净了，现在该直面真正横在前面的那道界限了。』',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch5-05 蚀痕会彻底溃散（沈砚 · onAccept）',
        lines: [
          '沈砚：「蚀痕会那帮残党根本不懂观测体系在记什么，只是贪心又短视的盗掘徒。清理掉他们，本卷的外围势力线也就彻底结束了。」',
        ],
      },
      {
        npcId: 'npc_v11_ning_wei',
        stepLabel: 'Ch5-05 保留历史留白（宁微 · onClaim）',
        lines: [
          '宁微：「我们绝不能臆断所有调查者都遭高原灭口——历史留白本身就是最真实的证据。接下来去边界石碑，由你和沈砚核验最终源头外围调查结论。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m16_interrupted_logs', targetName: '追查观测记录中断点、不同设施停运年代差与历史留白', required: 1 },
      { type: 'explore', targetId: 'node_xi_m16_scar_cult_remnant_clash', targetName: '阻止蚀痕会残余成员破坏观测设施与窃取资料（完成蚀痕会原创势力线收束）', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch5_m16_gap_observed', targetName: '观测记录断层处的不可复现历史异常', required: 1 },
      { type: 'talk', targetId: 'npc_v11_ning_wei', targetName: '与宁微确立『中断调查结论』（保留多种可能，不强行归因于单一袭击）', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.4e16,
      spiritStones: 19000,
      plotFlags: ['flag_xi_ch5_interrupted_investigation'],
    },
  },
  {
    id: 'q_v11_ch5_06_unpassable_boundary',
    title: '第五篇·不可越过的边界（Ch5-06）',
    type: 'main',
    chapter: 5,
    stageCode: 'Ch5-06',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch5_05_interrupted_survey',
    requiredPlotFlags: ['flag_xi_ch5_interrupted_investigation'],
    description:
      '测试已恢复外围观测体系在深层封印界限前的强干扰反应，确立源头外围调查结论（终局前置四 flag_xi_prep_source_conclusion）与 XI-M17 只读参照边界。',
    summaryBrief:
      '测试已恢复的外围观测体系在深层界限处的强干扰反应，确立源头外围调查结论（终局前置四）与不越界原则，完成 CH5-07 全部四项终局准备校验。',
    backgroundLore:
      '当观测体系试图穿透外围过渡带时，所有读数都在一道无形的法则边界前骤然受阻。四人达成共识：今世探索者只能在封印之外查证历史与回响，既无权跨越终极禁区，也不能替代原著先贤改写终极战争。',
    completionHint: '完成 M16 边界校验碑勘测、记录边界干扰异常并与沈砚签署不越界确认后领取奖励；四项终局前置齐全后开启 CH5-07。',
    settlementText: '终局前置四 source_investigation_conclusion 正式成立！四项独立终局准备均已齐备，XI-M17 严格维持受限只读参照权限。',
    stageCutscene:
      '观测光束在深渊边界前折散成漫天星屑，界碑上古旧的警示铭文静静亮起。沈砚、宁微与公输朔并肩停步于界线之内——越过此线非本卷之责，而在此线之内，最后的观测已经准备就绪。',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch5-06 边界确认与四前置收口（沈砚 · onClaim）',
        lines: [
          '沈砚：「终极禁区外围（M17）只作远眺参照，绝不越雷池半步。历史总考、异常对照、四座设施与源头调查结论四项准备已全部核验无误——下一步便启动外围观测体系。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m16_boundary_audit_pillar', targetName: '在 M16 边界校验碑测试外围观测极限并确认不可越过的封印界限', required: 1 },
      { type: 'plot_flag', targetId: 'flag_xi_ch5_m16_boundary_observed', targetName: '记录外围观测逼近深层边界时的强干扰回响', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚、宁微、公输朔共同确认源头外围调查结论与 M17 只读边界（形成终局前置四）', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.5e16,
      spiritStones: 19500,
      plotFlags: ['flag_xi_prep_source_conclusion', 'flag_xi_m17_boundary_confirmed'],
    },
  },
  {
    id: 'q_v11_ch5_07_plateau_echo',
    title: '第五篇·高原回响（Ch5-07）',
    type: 'main',
    chapter: 5,
    stageCode: 'Ch5-07',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch5_06_unpassable_boundary',
    requiredPlotFlags: [
      'flag_xi_prep_history_audit',
      'flag_xi_prep_anomaly_matrix',
      'flag_xi_prep_facility_restored',
      'flag_xi_prep_source_conclusion',
    ],
    description:
      '四项独立终局准备齐备后在线手动启动古代观测体系，引动跨纪元回响重叠——【高原始祖·无名投影】降临 M16 外围（XI-E15，严格禁止离线自动启动）。',
    summaryBrief:
      '四项终局前置齐全后手动启动 M16 古代观测体系，引发跨纪元回响重叠，一道身份未知的【高原始祖·无名投影】于外围降临。',
    backgroundLore:
      '观测主阵满载运转的一瞬，前四篇汇集的跨纪元记录同时震鸣，远方不可触及的深域投下一道冷寂无名的远距离投影。它既非始祖本体，也未显露名号与过往，却携带着远超外围一切生灵的法则压迫。',
    completionHint: '确认四项终局前置均已达成后，在线手动启动 M16 观测体系并与沈砚对话领取奖励，解锁终局投影挑战权限。',
    settlementText: '【高原始祖·无名投影】已降临于源头回响之地外围（XI-E15）。此战对象仅为远距离无名投影，战败绝不清除四项前置与历史成果。',
    stageCutscene:
      '四座外围设施轰然共鸣，苍灰天穹被一道无法辨识面容的巨大虚影撕开刹那的静默。宁微死死护住史册，公输朔稳住阵列核心，沈砚横剑低喝：『不是本体——只是跨越无尽距离投落的一道无名投影！守住阵眼，击退它！』',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch5-07 投影降临授权（沈砚 · onClaim）',
        lines: [
          '沈砚：「投影已经锁定在 M16 外围观测场内。就算一时受挫也无妨，四项前置和全部史料都会稳稳保留——整备好道兵与抗蚀准备，去击退它吧！」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'explore', targetId: 'node_xi_m16_activate_obs_system', targetName: '四项终局前置齐备后，在线手动启动 M16 古代外围观测体系（禁止离线自动启动）', required: 1 },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚确认观测体系异动并迎候【高原始祖·无名投影】降临', required: 1 },
    ],
    rewards: {
      cultivationXp: 2.6e16,
      spiritStones: 20000,
      plotFlags: ['flag_xi_e15_projection_descended'],
    },
  },
  {
    id: 'q_v11_ch5_08_source_coordinates',
    title: '第五篇·源头的坐标（Ch5-08）',
    type: 'main',
    chapter: 5,
    stageCode: 'Ch5-08',
    giverNpcId: 'npc_v11_shen_yan',
    prereqQuestId: 'q_v11_ch5_07_plateau_echo',
    requiredPlotFlags: [
      'flag_xi_prep_history_audit',
      'flag_xi_prep_anomaly_matrix',
      'flag_xi_prep_facility_restored',
      'flag_xi_prep_source_conclusion',
      'flag_xi_e15_projection_descended',
    ],
    description:
      '在 M16 授权终局事件中击败【高原始祖·无名投影】（XI-15 固定数值），借投影消散余波一次性封存『诡异高原坐标』（XI-E16）并收束第十一卷主线；绝不解锁高原地图或解除既有封印。',
    summaryBrief:
      '击败【高原始祖·无名投影】后，借助投影消散余波与古代观测体系共鸣，强行显现并封存『诡异高原坐标』，完成第十一卷《上苍之上·诡异源头》阶段性终章。',
    backgroundLore:
      '无名投影在道果余威中崩解，溃散的法则波动反向击穿了观测主阵的最后一层静默盲区，在记录核心上烙下一组冷峻的深域坐标。观测设施随之抵达承受极限，沈砚、宁微、公输朔各自归位守望——坐标已经显现，但封印依旧完好。',
    completionHint: '先在授权终局战斗中击败【高原始祖·无名投影】，随后在观测核心封存显现的高原坐标并与沈砚对话领取奖励，即可完成第十一卷主线。',
    settlementText:
      '第十一卷《上苍之上·诡异源头》圆满收束：诡异高原坐标已永久归档于当前槽位。坐标显现仅代表确立更深层方向，不代表进入高原或解除任何终极封印。',
    stageCutscene:
      '无名投影化作漫天灰烬消散，四座古观测台在剧烈震颤中同时吐出一道冰冷而清晰的坐标铭文，旋即归于低功耗沉寂。宁微合上终卷史录，公输朔轻抚发烫的阵盘，沈砚望向茫茫远方：『坐标我们拿到了。至于那片高原本身——就留给属于它的时代与未来吧。』',
    stageDialogues: [
      {
        npcId: 'npc_v11_shen_yan',
        stepLabel: 'Ch5-08 拾烬盟全卷收束（沈砚 · onClaim）',
        lines: [
          '沈砚：「拾烬盟的能力到此为止，更深处的险域不是外围调查队该擅闯的地方。坐标已归档，封印依旧完好——道友，第十一卷这一程，多谢并肩同行。」',
        ],
      },
    ],
    reqRealmIndex: 27,
    modId: MOD_ID,
    objectives: [
      { type: 'boss', targetId: XI_PROJECTION_BOSS_ID, targetName: '在 M16 授权终局事件中击败【高原始祖·无名投影】（XI-15 固定数值）', required: 1 },
      {
        type: 'explore',
        targetId: 'node_xi_m16_manifest_plateau_coords',
        targetName: '借投影消散余波于观测体系强行捕获并封存『诡异高原坐标』（仅执行一次，不解锁高原地图）',
        required: 1,
      },
      { type: 'talk', targetId: 'npc_v11_shen_yan', targetName: '与沈砚、宁微、公输朔完成第十一卷终章收束与坐标归档', required: 1 },
    ],
    rewards: {
      cultivationXp: 3.0e16,
      spiritStones: 25000,
      items: [{ itemId: 'eq_v11_seal_origin_sword', count: 1 }],
      plotFlags: [
        'flag_xi_e16_plateau_coords_manifested',
        'flag_v11_seal_stage_5_complete',
        'flag_v11_volume_completed',
      ],
    },
  },
  // =========================================================================
  // Stage XI-17-P2-F2: Ch3 & Ch4 13 Side Quests (XI-S14..XI-S26)
  // =========================================================================
  {
    "id": "q_v11_s14_broken_frontline_chronicle",
    "title": "第三篇支线·断天残阵校年（XI-S14）",
    "type": "side",
    "chapter": 3,
    "stageCode": "XI-S14",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m10_broken_heaven_battlefield",
    "prereqQuestId": "q_v11_ch3_02_war_records",
    "prereqQuestIds": [
      "q_v11_ch3_02_war_records"
    ],
    "description": "断天古战场外壕存在多层修筑痕迹，宁微与公输朔怀疑其底层防线早于已知黑暗战争时期。 目标：通过对两处残阵基座进行材质与铭文断代，确立『部分战场遗迹早于战争』的补充实证。",
    "summaryBrief": "解锁 XI-M10 且 Ch3-02《战争留下的记录》已领取（claimed）｜证实外壕底层防线早于黑暗大战主体纪年。",
    "backgroundLore": "断天古战场外壕存在多层修筑痕迹，宁微与公输朔怀疑其底层防线早于已知黑暗战争时期。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "通过对两处残阵基座进行材质与铭文断代，确立『部分战场遗迹早于战争』的补充实证。（断天残阵双层筑年考已归档，不影响任何主线推进）",
    "stageCutscene": "宁微将《断天残阵双层筑年考》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S14 断天残阵校年（宁微 · onTalk）",
        "lines": [
          "宁微：「通过对两处残阵基座进行材质与铭文断代，确立『部分战场遗迹早于战争』的补充实证。《断天残阵双层筑年考》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s14_frontline_stone_a",
        "targetName": "勘察断天外壕早纪阵基",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s14_frontline_stone_b",
        "targetName": "比对中段战时补筑碑并提取《断天残阵双层筑年考》",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微完成显式校年对话并领取奖励",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 11000000000000000,
      "spiritStones": 12000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 4
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s14_completed"
      ]
    }
  },
  {
    "id": "q_v11_s15_black_mist_boundary_watch",
    "title": "第三篇支线·黑雾旧哨巡测（XI-S15）",
    "type": "side",
    "chapter": 3,
    "stageCode": "XI-S15",
    "giverNpcId": "npc_v11_shen_yan",
    "requiredMapId": "xi_m11_black_mist_border",
    "prereqQuestId": "q_v11_ch3_03_dark_erosion",
    "prereqQuestIds": [
      "q_v11_ch3_03_dark_erosion"
    ],
    "description": "黑雾边境的旧哨监测桩频频报出不同频率的残雾波动，沈砚委托玩家核查其是否为同一类黑暗侵蚀。 目标：实地巡测南北两处旧哨，区分活性黑暗侵蚀与普通战后残雾。",
    "summaryBrief": "解锁 XI-M11 且 Ch3-03《黑暗侵蚀》已领取（claimed）｜证明黑雾边境并存活性黑暗侵蚀与非黑暗环境残雾。",
    "backgroundLore": "黑雾边境的旧哨监测桩频频报出不同频率的残雾波动，沈砚委托玩家核查其是否为同一类黑暗侵蚀。",
    "completionHint": "全部勘察步骤已完备，请前往与【沈砚】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "实地巡测南北两处旧哨，区分活性黑暗侵蚀与普通战后残雾。（黑雾边境双态残雾分辨录已归档，不影响任何主线推进）",
    "stageCutscene": "沈砚将《黑雾边境双态残雾分辨录》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_shen_yan",
        "stepLabel": "XI-S15 黑雾旧哨巡测（沈砚 · onTalk）",
        "lines": [
          "沈砚：「实地巡测南北两处旧哨，区分活性黑暗侵蚀与普通战后残雾。《黑雾边境双态残雾分辨录》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s15_mist_post_north",
        "targetName": "勘察黑雾北哨监测桩",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s15_mist_post_south",
        "targetName": "勘察黑雾南哨静默桩并取得《黑雾边境双态残雾分辨录》",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_shen_yan",
        "targetName": "向沈砚显式汇报巡测结果",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 11500000000000000,
      "spiritStones": 12500,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 3
        },
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_s15_completed"
      ]
    }
  },
  {
    "id": "q_v11_s16_bone_plain_relic_sorting",
    "title": "第三篇支线·万骨战原遗器归档（XI-S16）",
    "type": "side",
    "chapter": 3,
    "stageCode": "XI-S16",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m12_myriad_bones_plain",
    "prereqQuestId": "q_v11_ch3_04_war_remains",
    "prereqQuestIds": [
      "q_v11_ch3_04_war_remains"
    ],
    "description": "万骨战原散落着大量破碎战兵与来历不明的青灰构件，公输朔需要一份严格的材质断代清册。 目标：清点断兵坑与非战时构件堆，把战争产物与未知年代古器严格分栏归档。",
    "summaryBrief": "解锁 XI-M12 且 Ch3-04《战争遗骸》已领取（claimed）｜区分战争兵器与非战时冷锻构件。",
    "backgroundLore": "万骨战原散落着大量破碎战兵与来历不明的青灰构件，公输朔需要一份严格的材质断代清册。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "清点断兵坑与非战时构件堆，把战争产物与未知年代古器严格分栏归档。（万骨遗器材质断代清册已归档，不影响任何主线推进）",
    "stageCutscene": "公输朔将《万骨遗器材质断代清册》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S16 万骨战原遗器归档（公输朔 · onTalk）",
        "lines": [
          "公输朔：「清点断兵坑与非战时构件堆，把战争产物与未知年代古器严格分栏归档。《万骨遗器材质断代清册》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s16_bone_weapon_pit",
        "targetName": "检查万骨战原断兵坑",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s16_nonwar_alloy_cache",
        "targetName": "采样非战时合金构件堆并生成《万骨遗器材质断代清册》",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "交由公输朔显式归档",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 12000000000000000,
      "spiritStones": 13000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 5
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s16_completed"
      ]
    }
  },
  {
    "id": "q_v11_s17_sea_triad_old_footsteps",
    "title": "第三篇支线·界海旧客的旁证（XI-S17）",
    "type": "side",
    "chapter": 3,
    "stageCode": "XI-S17",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m10_broken_heaven_battlefield",
    "prereqQuestId": "q_v11_ch3_05_history_confusion",
    "prereqQuestIds": [
      "q_v11_ch3_05_history_confusion"
    ],
    "requiredPlotFlags": [
      "flag_xi_e07_sea_triad_witness"
    ],
    "description": "界海三巨头在断天古战场外围留下了互不隶属的零星见证，宁微希望将三份旁证抄件分栏整理。 目标：抄录三处外围旁证并为 XI-H11/H12/H13 三条独立人物事件建立史料索引。",
    "summaryBrief": "Ch3-05《历史的混淆》已领取（claimed）且触发 XI-E07 界海巨头现身｜为屠夫、养鸡的、卖假药的三条独立事件提供史料索引。",
    "backgroundLore": "界海三巨头在断天古战场外围留下了互不隶属的零星见证，宁微希望将三份旁证抄件分栏整理。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "抄录三处外围旁证并为 XI-H11/H12/H13 三条独立人物事件建立史料索引。（界海三巨头外围旁证摘录已归档，不影响任何主线推进）",
    "stageCutscene": "宁微将《界海三巨头外围旁证摘录》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S17 界海旧客的旁证（宁微 · onTalk）",
        "lines": [
          "宁微：「抄录三处外围旁证并为 XI-H11/H12/H13 三条独立人物事件建立史料索引。《界海三巨头外围旁证摘录》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s17_triad_note_tablet",
        "targetName": "拓印界海旧客外围旁证抄碑",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式核对三份独立旁证并确认不合并人物事件",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 12500000000000000,
      "spiritStones": 13200,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 5
        },
        {
          "itemId": "pill_v11_clear_source_dew",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_s17_completed"
      ]
    }
  },
  {
    "id": "q_v11_s18_dark_war_misattribution",
    "title": "第三篇支线·错归黑暗的旧档（XI-S18）",
    "type": "side",
    "chapter": 3,
    "stageCode": "XI-S18",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m12_myriad_bones_plain",
    "prereqQuestId": "q_v11_ch3_05_history_confusion",
    "prereqQuestIds": [
      "q_v11_ch3_05_history_confusion"
    ],
    "description": "宁微在核对万骨战原旧档时发现，数份缺乏黑暗特征的异常记录被后世笼统打上了『黑暗动乱』标签。 目标：复核两处误归残档匣，恢复原始『成因未明』标签，防止后世结论覆盖原始证据。",
    "summaryBrief": "解锁 XI-M12 且 Ch3-05《历史的混淆》已领取（claimed）｜纠正后世将非黑暗异常误归黑暗战争的史料偏差。",
    "backgroundLore": "宁微在核对万骨战原旧档时发现，数份缺乏黑暗特征的异常记录被后世笼统打上了『黑暗动乱』标签。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "复核两处误归残档匣，恢复原始『成因未明』标签，防止后世结论覆盖原始证据。（错归黑暗旧档勘误表已归档，不影响任何主线推进）",
    "stageCutscene": "宁微将《错归黑暗旧档勘误表》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S18 错归黑暗的旧档（宁微 · onTalk）",
        "lines": [
          "宁微：「复核两处误归残档匣，恢复原始『成因未明』标签，防止后世结论覆盖原始证据。《错归黑暗旧档勘误表》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s18_misfiled_ledger_1",
        "targetName": "核验误归黑暗残档匣·甲",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s18_misfiled_ledger_2",
        "targetName": "核验误归黑暗残档匣·乙并生成《错归黑暗旧档勘误表》",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式完成史录勘误",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 12500000000000000,
      "spiritStones": 13500,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 3
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s18_completed"
      ]
    }
  },
  {
    "id": "q_v11_s19_silence_valley_echo_probe",
    "title": "第三篇支线·永寂深谷静默测频（XI-S19）",
    "type": "side",
    "chapter": 3,
    "stageCode": "XI-S19",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m13_eternal_silence_valley",
    "prereqQuestId": "q_v11_ch3_06_eternal_silence",
    "prereqQuestIds": [
      "q_v11_ch3_06_eternal_silence"
    ],
    "description": "永寂深谷中存在无法归类为黑暗侵蚀的静默脉动，公输朔计划在东西两壁布设测频桩获取长基线读数。 目标：完成东西两壁静默测频，为跨图异常比对积累客观频谱数据。",
    "summaryBrief": "解锁 XI-M13 且 Ch3-06《永寂深谷》已领取（claimed）｜录得与黑暗侵蚀正交的低频静默背景脉动。",
    "backgroundLore": "永寂深谷中存在无法归类为黑暗侵蚀的静默脉动，公输朔计划在东西两壁布设测频桩获取长基线读数。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "完成东西两壁静默测频，为跨图异常比对积累客观频谱数据。（永寂深谷静默测频报告已归档，不影响任何主线推进）",
    "stageCutscene": "公输朔将《永寂深谷静默测频报告》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S19 永寂深谷静默测频（公输朔 · onTalk）",
        "lines": [
          "公输朔：「完成东西两壁静默测频，为跨图异常比对积累客观频谱数据。《永寂深谷静默测频报告》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s19_silence_probe_west",
        "targetName": "于永寂深谷西壁校准测频桩",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s19_silence_probe_east",
        "targetName": "于东壁采集静默脉动并产出《永寂深谷静默测频报告》",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "向公输朔显式提交测频数据",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 13000000000000000,
      "spiritStones": 14000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 2
        },
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_s19_completed"
      ]
    }
  },
  {
    "id": "q_v11_s20_scar_cult_war_loot_cleanup",
    "title": "第三篇支线·蚀痕会战原盗掘清理（XI-S20）",
    "type": "side",
    "chapter": 3,
    "stageCode": "XI-S20",
    "giverNpcId": "npc_v11_shen_yan",
    "requiredMapId": "xi_m13_eternal_silence_valley",
    "prereqQuestId": "q_v11_ch3_06_eternal_silence",
    "prereqQuestIds": [
      "q_v11_ch3_06_eternal_silence"
    ],
    "description": "蚀痕会残部潜入永寂深谷外围盗掘战争遗骸并试图篡改封存碑刻，沈砚请求玩家协助截断其补给线。 目标：击退外围盗掘成员、追回封存碑刻匣，并确认蚀痕会仅为外围原创对立势力。",
    "summaryBrief": "解锁 XI-M13 且 Ch3-06《永寂深谷》已领取（claimed）｜确认蚀痕会无高原深层背景，追回被盗外围碑刻。",
    "backgroundLore": "蚀痕会残部潜入永寂深谷外围盗掘战争遗骸并试图篡改封存碑刻，沈砚请求玩家协助截断其补给线。",
    "completionHint": "全部勘察步骤已完备，请前往与【沈砚】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "击退外围盗掘成员、追回封存碑刻匣，并确认蚀痕会仅为外围原创对立势力。（蚀痕会战原盗掘清册已归档，不影响任何主线推进）",
    "stageCutscene": "沈砚将《蚀痕会战原盗掘清册》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_shen_yan",
        "stepLabel": "XI-S20 蚀痕会战原盗掘清理（沈砚 · onTalk）",
        "lines": [
          "沈砚：「击退外围盗掘成员、追回封存碑刻匣，并确认蚀痕会仅为外围原创对立势力。《蚀痕会战原盗掘清册》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s20_scar_loot_camp",
        "targetName": "清理蚀痕会深谷盗掘营地",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s20_recovered_stele_box",
        "targetName": "追回封存碑刻匣并核验《蚀痕会战原盗掘清册》",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_shen_yan",
        "targetName": "向沈砚显式交付清剿报告",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 13200000000000000,
      "spiritStones": 14200,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 6
        },
        {
          "itemId": "herb_v11_clear_dew_leaf",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_s20_completed"
      ]
    }
  },
  {
    "id": "q_v11_s21_beyond_ruins_survey",
    "title": "第四篇支线·彼岸残迹测绘（XI-S21）",
    "type": "side",
    "chapter": 4,
    "stageCode": "XI-S21",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m14_beyond_shore_wilds",
    "prereqQuestId": "q_v11_ch4_02_beyond_relics",
    "prereqQuestIds": [
      "q_v11_ch4_02_beyond_relics"
    ],
    "requiredPlotFlags": [
      "flag_xi_e10_beyond_observation_relics"
    ],
    "description": "三重观测遗址外围仍散落着三处残破观测基座，沈砚与公输朔希望补全 M14 外围测绘图。 目标：定位三处残破观测基座并采集星轨读数，验证彼岸荒域多点交叉观测布局。",
    "summaryBrief": "解锁 XI-M14 且 Ch4-02《彼岸遗迹》（XI-E10）已领取（claimed）｜确认三基座仅用于外围波动捕捉，不含高原坐标。",
    "backgroundLore": "三重观测遗址外围仍散落着三处残破观测基座，沈砚与公输朔希望补全 M14 外围测绘图。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "定位三处残破观测基座并采集星轨读数，验证彼岸荒域多点交叉观测布局。（彼岸三基座星轨测绘图已归档，不影响任何主线推进）",
    "stageCutscene": "公输朔将《彼岸三基座星轨测绘图》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S21 彼岸残迹测绘（公输朔 · onTalk）",
        "lines": [
          "公输朔：「定位三处残破观测基座并采集星轨读数，验证彼岸荒域多点交叉观测布局。《彼岸三基座星轨测绘图》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s21_obs_base_1",
        "targetName": "勘测彼岸残破观测基座·甲",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s21_obs_base_2",
        "targetName": "勘测彼岸残破观测基座·乙",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s21_obs_base_3",
        "targetName": "勘测基座·丙并生成《彼岸三基座星轨测绘图》",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "向公输朔显式交付测绘图",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 14800000000000000,
      "spiritStones": 14500,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 5
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_s21_completed"
      ]
    }
  },
  {
    "id": "q_v11_s22_ferry_beacon_restart",
    "title": "第四篇支线·古渡信标重启（XI-S22）",
    "type": "side",
    "chapter": 4,
    "stageCode": "XI-S22",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m15_endless_ferry",
    "prereqQuestId": "q_v11_ch4_03_similar_echoes",
    "prereqQuestIds": [
      "q_v11_ch4_03_similar_echoes"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m15_endless_ferry",
      "minMapExplorationPct": 15
    },
    "description": "无尽古渡断桥处矗立着一座失能的古代传讯信标，公输朔计划回收传讯晶楔以重启外围档案中继。 目标：修复并重启古渡传讯信标，明确古渡仅为跨区域信息传递与资料汇集设施。",
    "summaryBrief": "解锁 XI-M15 且 M15 探索度 >= 15%（Ch4-03 claimed 后可接取）｜证实古渡信标仅作跨区档案传讯，绝非时间通道。",
    "backgroundLore": "无尽古渡断桥处矗立着一座失能的古代传讯信标，公输朔计划回收传讯晶楔以重启外围档案中继。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "修复并重启古渡传讯信标，明确古渡仅为跨区域信息传递与资料汇集设施。（古渡传讯信标重启日志已归档，不影响任何主线推进）",
    "stageCutscene": "公输朔将《古渡传讯信标重启日志》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S22 古渡信标重启（公输朔 · onTalk）",
        "lines": [
          "公输朔：「修复并重启古渡传讯信标，明确古渡仅为跨区域信息传递与资料汇集设施。《古渡传讯信标重启日志》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s22_broken_bridge_beacon",
        "targetName": "检查无尽古渡断桥传讯信标",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s22_crystal_wedges",
        "targetName": "回收古渡传讯晶楔并生成《古渡传讯信标重启日志》",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "与公输朔显式完成信标重启验收",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 15500000000000000,
      "spiritStones": 15000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 4
        },
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s22_completed"
      ]
    }
  },
  {
    "id": "q_v11_s23_lost_observer_notes",
    "title": "第四篇支线·失落观测者手记（XI-S23）",
    "type": "side",
    "chapter": 4,
    "stageCode": "XI-S23",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m14_beyond_shore_wilds",
    "prereqQuestId": "q_v11_ch4_02_beyond_relics",
    "prereqQuestIds": [
      "q_v11_ch4_02_beyond_relics"
    ],
    "requiredPlotFlags": [
      "flag_xi_e10_beyond_observation_relics"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m14_beyond_shore_wilds",
      "minNormalExplorationRounds": 3
    },
    "description": "玩家在彼岸荒域外围拾得署名『无名观测者』的古代手记残卷，其年代早于已知战争并与三帝观测残页存在耐人寻味的差异。 目标：集齐上下两卷残稿并交由宁微编入《上苍史录》，如实保留跨纪元记录间的相互印证与矛盾。",
    "summaryBrief": "完成 XI-E10（Ch4-02 claimed）且 M14 常规探索累计 >= 3 轮｜保留跨纪元记录的印证与无法消除的年代矛盾。",
    "backgroundLore": "玩家在彼岸荒域外围拾得署名『无名观测者』的古代手记残卷，其年代早于已知战争并与三帝观测残页存在耐人寻味的差异。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "集齐上下两卷残稿并交由宁微编入《上苍史录》，如实保留跨纪元记录间的相互印证与矛盾。（失落观测者上下残卷合抄已归档，不影响任何主线推进）",
    "stageCutscene": "宁微将《失落观测者上下残卷合抄》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S23 失落观测者手记（宁微 · onTalk）",
        "lines": [
          "宁微：「集齐上下两卷残稿并交由宁微编入《上苍史录》，如实保留跨纪元记录间的相互印证与矛盾。《失落观测者上下残卷合抄》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s23_observer_scroll_1",
        "targetName": "在 M14 确定性回收《无名观测者残卷·上》",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s23_observer_scroll_2",
        "targetName": "在观测回廊确定性回收《残卷·下》并合抄成档",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式完成断代校勘与矛盾批注",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 15200000000000000,
      "spiritStones": 14800,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 6
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s23_completed"
      ]
    }
  },
  {
    "id": "q_v11_s24_pollen_remnant_outside_plateau",
    "title": "第四篇支线·高原之外的花粉余韵（XI-S24）",
    "type": "side",
    "chapter": 4,
    "stageCode": "XI-S24",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m14_beyond_shore_wilds",
    "prereqQuestId": "q_v11_ch4_06_beyond_observation",
    "prereqQuestIds": [
      "q_v11_ch4_06_beyond_observation"
    ],
    "requiredPlotFlags": [
      "flag_xi_e12_pollen_empress_legacy"
    ],
    "description": "循着 XI-E12 档案中的外围记载，宁微在彼岸荒域边缘监测到两处极微弱的枯败花粉道韵。 目标：在严守高原之外的前提下采集两处外围样本，独立佐证花粉帝进攻高原并陨落于高原之外的史实。",
    "summaryBrief": "解锁 XI-M14 且 Ch4-06《彼岸之上的观测》（XI-E12）已领取（claimed）｜独立佐证花粉帝陨落于高原之外，不与三帝观测混同。",
    "backgroundLore": "循着 XI-E12 档案中的外围记载，宁微在彼岸荒域边缘监测到两处极微弱的枯败花粉道韵。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "在严守高原之外的前提下采集两处外围样本，独立佐证花粉帝进攻高原并陨落于高原之外的史实。（高原之外花粉灵质外围样本已归档，不影响任何主线推进）",
    "stageCutscene": "宁微将《高原之外花粉灵质外围样本》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S24 高原之外的花粉余韵（宁微 · onTalk）",
        "lines": [
          "宁微：「在严守高原之外的前提下采集两处外围样本，独立佐证花粉帝进攻高原并陨落于高原之外的史实。《高原之外花粉灵质外围样本》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s24_pollen_sample_1",
        "targetName": "采集彼岸边缘花粉灵质点·甲",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s24_pollen_sample_2",
        "targetName": "采集彼岸边缘花粉灵质点·乙并形成外围样本档案",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式复核花粉帝独立历史记录",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 16500000000000000,
      "spiritStones": 15500,
      "items": [
        {
          "itemId": "herb_v11_clear_dew_leaf",
          "count": 5
        },
        {
          "itemId": "pill_v11_clear_source_dew",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s24_completed"
      ]
    }
  },
  {
    "id": "q_v11_s25_ferry_sealed_manifest",
    "title": "第四篇支线·渡口封存清单（XI-S25）",
    "type": "side",
    "chapter": 4,
    "stageCode": "XI-S25",
    "giverNpcId": "npc_v11_shen_yan",
    "requiredMapId": "xi_m15_endless_ferry",
    "prereqQuestId": "q_v11_ch4_04_endless_ferry",
    "prereqQuestIds": [
      "q_v11_ch4_04_endless_ferry"
    ],
    "description": "古渡货栈废墟中发现了蚀痕会仓促遗弃的封存清单，显示该组织在第四篇起已明显失去外围掌控力。 目标：抢救两处被半拆解的古代储物阵台并清点封存清单，为第五篇蚀痕会收束留下线索。",
    "summaryBrief": "解锁 XI-M15 且 Ch4-04《无尽古渡》已领取（claimed）｜印证蚀痕会活动能力衰减，追回常规转运账册。",
    "backgroundLore": "古渡货栈废墟中发现了蚀痕会仓促遗弃的封存清单，显示该组织在第四篇起已明显失去外围掌控力。",
    "completionHint": "全部勘察步骤已完备，请前往与【沈砚】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "抢救两处被半拆解的古代储物阵台并清点封存清单，为第五篇蚀痕会收束留下线索。（古渡封存清单抢救纪要已归档，不影响任何主线推进）",
    "stageCutscene": "沈砚将《古渡封存清单抢救纪要》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_shen_yan",
        "stepLabel": "XI-S25 渡口封存清单（沈砚 · onTalk）",
        "lines": [
          "沈砚：「抢救两处被半拆解的古代储物阵台并清点封存清单，为第五篇蚀痕会收束留下线索。《古渡封存清单抢救纪要》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s25_ferry_warehouse_list",
        "targetName": "查验古渡货栈蚀痕会遗弃清单",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s25_storage_array_rescue",
        "targetName": "抢救半拆解古代储物阵台并形成抢救纪要",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_shen_yan",
        "targetName": "向沈砚显式汇报清点结果",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 15800000000000000,
      "spiritStones": 15200,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 6
        },
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_s25_completed"
      ]
    }
  },
  {
    "id": "q_v11_s26_cross_boundary_echo_tuning",
    "title": "第四篇支线·跨界回响校频（XI-S26）",
    "type": "side",
    "chapter": 4,
    "stageCode": "XI-S26",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m15_endless_ferry",
    "prereqQuestId": "q_v11_ch4_05_divided_history",
    "prereqQuestIds": [
      "q_v11_ch4_05_divided_history",
      "q_v11_s22_ferry_beacon_restart"
    ],
    "requiredPlotFlags": [
      "flag_xi_e11_three_emperors_legacy",
      "flag_xi_s22_completed"
    ],
    "description": "古渡信标重启后，宁微与公输朔希望借机对 M14 与 M15 两处异常波动进行一次跨区相位校频。 目标：完成 M14 与 M15 双点采样，形成既包含相位谐振又保留三处未解频差的校频对照表。",
    "summaryBrief": "完成 XI-S22《古渡信标重启》且 Ch4-05《被分隔的历史》（XI-E11）已领取（claimed）｜证实两域异常存在相位谐振与不可消除频差。",
    "backgroundLore": "古渡信标重启后，宁微与公输朔希望借机对 M14 与 M15 两处异常波动进行一次跨区相位校频。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "完成 M14 与 M15 双点采样，形成既包含相位谐振又保留三处未解频差的校频对照表。（彼岸—古渡跨界校频对照表已归档，不影响任何主线推进）",
    "stageCutscene": "宁微将《彼岸—古渡跨界校频对照表》收入拾烬盟外围档案，并保留原始矛盾与未知空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S26 跨界回响校频（宁微 · onTalk）",
        "lines": [
          "宁微：「完成 M14 与 M15 双点采样，形成既包含相位谐振又保留三处未解频差的校频对照表。《彼岸—古渡跨界校频对照表》已经校对无误，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s26_phase_tuning_m14",
        "targetName": "于 M14 跨界校频采样座取得彼岸基频",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s26_phase_tuning_m15",
        "targetName": "于 M15 古渡主桩完成双区校频对照",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式归档《彼岸—古渡跨界校频对照表》",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 17000000000000000,
      "spiritStones": 16000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 4
        },
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s26_completed"
      ]
    }
  },
  // =========================================================================
  // Stage XI-17-P2-F3-C2: 第一、第二篇 13 条支线（XI-S01 ~ XI-S13）
  // =========================================================================
  {
    "id": "q_v11_s01_ember_salvage",
    "title": "第一篇支线·余烬拾遗（XI-S01）",
    "type": "side",
    "chapter": 1,
    "stageCode": "XI-S01",
    "giverNpcId": "npc_v11_shen_yan",
    "requiredMapId": "xi_m01_ember_wasteland",
    "prereqQuestId": "q_v11_ch1_01_enter_ember",
    "prereqQuestIds": [
      "q_v11_ch1_01_enter_ember"
    ],
    "requiredPlotFlags": [
      "flag_xi_e01_ash_alliance"
    ],
    "description": "拾烬盟在余烬荒原旧营坑外围发现一批灾后生活器皿与残破行囊，沈砚希望厘清其与未知年代异常之间的界线。 目标：搜检旧营残物堆与灾后器皿坑，向沈砚汇报外围幸存者遗存实证。",
    "summaryBrief": "解锁 XI-M01 且 Ch1-01《初入余烬》（XI-E01）已领取（claimed）｜整理灾后生活器皿线索，严守外围调查边界。",
    "backgroundLore": "拾烬盟在余烬荒原旧营坑外围发现一批灾后生活器皿与残破行囊，沈砚希望厘清其与未知年代异常之间的界线。",
    "completionHint": "全部勘察步骤已完备，请前往与【沈砚】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "搜检旧营残物堆与灾后器皿坑，确认器皿烧灼痕迹与常规战后余波一致。（灾后幸存者外围生活遗物考已归档，不影响任何主线推进）",
    "stageCutscene": "沈砚将余烬旧营生活器皿清册纳入拾烬盟外围档案，并标注暂未查明去向的空白注脚。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_shen_yan",
        "stepLabel": "XI-S01 余烬拾遗（沈砚 · onTalk）",
        "lines": [
          "沈砚：「旧营坑里的破损陶器与石灶只带常规战后余烬，未见未知年代阵纹。幸存者曾在此短暂落脚，但最终去向还需保留空白，严守外围考察边界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s01_ash_camp_debris",
        "targetName": "搜检余烬旧营残物堆",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s01_survivor_utensils",
        "targetName": "清理灾后生活器皿坑并核对烧灼痕迹",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_shen_yan",
        "targetName": "与沈砚完成显式对话并提交《余烬拾遗》记录",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 6500000000000000,
      "spiritStones": 8000,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 4
        },
        {
          "itemId": "herb_v11_clear_dew_leaf",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_s01_completed"
      ]
    }
  },
  {
    "id": "q_v11_s02_shore_no_return",
    "title": "第一篇支线·无人归来的海岸（XI-S02）",
    "type": "side",
    "chapter": 1,
    "stageCode": "XI-S02",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m02_crimson_coast",
    "prereqQuestId": "q_v11_ch1_02_remnant_traces",
    "prereqQuestIds": [
      "q_v11_ch1_02_remnant_traces"
    ],
    "requiredPlotFlags": [
      "flag_xi_m02_clue_done"
    ],
    "description": "血色海岸礁滩遗留着更早期探索队的旧信标与防水日志匣，宁微委托你核实当年海岸同时出现的两类异常。 目标：回收失踪探索队旧信标与防水日志匣，与宁微核对海岸异常时序。",
    "summaryBrief": "解锁 XI-M02 且 Ch1-02《残痕与失落》（含海岸线索完成旗标）已领取｜确认海岸更早期即并存环境与空间两类异常。",
    "backgroundLore": "血色海岸礁滩遗留着更早期探索队的旧信标与防水日志匣，宁微委托你核实当年海岸同时出现的两类异常。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "回收旧信标与防水日志匣，确认日志日期早于拾烬盟进驻海岸之时。（早期海岸探索队失踪补充记录已归档，不改变 M03 双 OR 解锁拓扑）",
    "stageCutscene": "宁微将防水日志匣编号封存，确认环境畸变与空间折射在早期便已并存，而失踪者去向依然存疑。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S02 无人归来的海岸（宁微 · onTalk）",
        "lines": [
          "宁微：「防水日志匣的纪年确实早于拾烬盟初临海岸之时，潮汐畸变与空间折射也同时在案。至于那支小队最终去了何处，仍按现状保留空白。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s02_missing_team_beacon",
        "targetName": "检修失踪探索队旧信标",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s02_crimson_log_case",
        "targetName": "取回血岸防水日志匣并校对纪年",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微完成显式对话并归档海岸日志线索",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 7000000000000000,
      "spiritStones": 8500,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 4
        },
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_s02_completed"
      ]
    }
  },
  {
    "id": "q_v11_s03_fractured_road",
    "title": "第一篇支线·断裂的道路（XI-S03）",
    "type": "side",
    "chapter": 1,
    "stageCode": "XI-S03",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m04_fractured_stone_plain",
    "prereqQuestId": "q_v11_ch1_03_two_anomalies",
    "prereqQuestIds": [
      "q_v11_ch1_03_two_anomalies"
    ],
    "description": "断界石原（M04 可选分支）散落着呈规则错位断裂的古代石道与空间错位里程碑，公输朔希望补充外围交通路网测绘。 目标：勘测断界古道裂口与空间错位里程碑，向公输朔汇报道路中断实测。",
    "summaryBrief": "解锁可选地图 XI-M04 且 Ch1-03《两种异常》已领取（claimed）｜M04 严格保持可选，未进 M04 绝不影响主线推进。",
    "backgroundLore": "断界石原散落着呈规则错位断裂的古代石道与空间错位里程碑，公输朔希望补充外围交通路网测绘。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "完成断界古道裂口与空间错位里程碑实测，确认其石道材质与后续天城外围接驳工艺存在微弱相似性。（不设永久角色侵蚀，M04 保持可选分支）",
    "stageCutscene": "公输朔将里程碑空间折算刻度录入手册，同时注明触发断裂的具体年代仍无定论。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S03 断裂的道路（公输朔 · onTalk）",
        "lines": [
          "公输朔：「石道本身并无恶阵痕迹，只是在某次空间异常后被硬生生错断。石料切面虽与天城外围有些相近，但断代依据还不足以妄下定论。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s03_broken_causeway",
        "targetName": "测绘断界古道裂口断面",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s03_spatial_milestone",
        "targetName": "校核空间错位里程碑刻度",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "与公输朔显式核对古道断裂报告",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 7500000000000000,
      "spiritStones": 9000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        },
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_s03_completed"
      ]
    }
  },
  {
    "id": "q_v11_s04_palace_watcher",
    "title": "第一篇支线·古殿守望者（XI-S04）",
    "type": "side",
    "chapter": 1,
    "stageCode": "XI-S04",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m03_ancient_palace_ruins",
    "prereqQuestId": "q_v11_ch1_04_ancient_palace",
    "prereqQuestIds": [
      "q_v11_ch1_04_ancient_palace"
    ],
    "requiredPlotFlags": [
      "flag_xi_ch1_palace_restored"
    ],
    "description": "古殿核心节点修复后，公输朔发现外廊机关门与守望阵核仍在按古老规程运作。 目标：检视外廊机关门与守望阵核基座，向公输朔确认此地守望机制仅针对失控异常波动。",
    "summaryBrief": "解锁 XI-M03 且 Ch1-04《古殿遗迹》（XI-E03）已领取（claimed）｜厘清原创外围古殿防御阵列与测脉铜仪的供能共性。",
    "backgroundLore": "古殿核心节点修复后，公输朔发现外廊机关门与守望阵核仍在按古老规程运作。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "确认外廊机关门仅拦截失控异常波动，守望阵核与测脉铜仪共用一套低功耗外围供能纹路。（明确古殿为原创外围观测遗址，不重复触发 XI-AC02/DV03）",
    "stageCutscene": "公输朔记录下守望阵核的识别阈值，指出原布设工匠所属文明尚待铭文考证。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S04 古殿守望者（公输朔 · onTalk）",
        "lines": [
          "公输朔：「外廊机关并不针对普通探索者，它只拦失控紊流，意在护住这批外围观测档案。至于原本是哪支工匠布的阵，目前还没有铭文能指实。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s04_palace_mechanism_gate",
        "targetName": "检查古殿外廊机关门触发阈值",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s04_guard_array_core",
        "targetName": "测绘守望阵核基座供能纹路",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "与公输朔显式提交古殿防卫机制考证",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 8000000000000000,
      "spiritStones": 9500,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 5
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s04_completed"
      ]
    }
  },
  {
    "id": "q_v11_s05_ash_alliance_supply",
    "title": "第一篇支线·拾烬盟外围补给线（XI-S05）",
    "type": "side",
    "chapter": 1,
    "stageCode": "XI-S05",
    "giverNpcId": "npc_v11_shen_yan",
    "requiredMapId": "xi_m01_ember_wasteland",
    "prereqQuestId": "q_v11_ch1_05_beneath_embers",
    "prereqQuestIds": [
      "q_v11_ch1_05_beneath_embers"
    ],
    "requiredPlotFlags": [
      "flag_xi_ch1_beneath_embers_synthesis"
    ],
    "description": "余烬综合线收束期间，沈砚察觉一处中继储物点遭到不明外围小队袭扰，委托你查明来者行动特征。 目标：查验余烬中继储物点与蚀痕会劫掠残迹，向沈砚报告对方动向。",
    "summaryBrief": "解锁 XI-M01 且 Ch1-05《余烬之下》已领取（claimed）｜查明原创对立势力『蚀痕会』第一篇外围动向。",
    "backgroundLore": "余烬综合线收束期间，沈砚察觉一处中继储物点遭到不明外围小队袭扰，委托你查明来者行动特征。",
    "completionHint": "全部勘察步骤已完备，请前往与【沈砚】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "确认劫掠者为蚀痕会外围小队，其仅取走易变现补给而对核心测绘数据毫无兴趣。（战败不回滚进度，不影响任何主线推进）",
    "stageCutscene": "沈砚更新了拾烬盟外围补给警戒线，同时记下蚀痕会完整据点分布尚不明朗。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_shen_yan",
        "stepLabel": "XI-S05 拾烬盟外围补给线（沈砚 · onTalk）",
        "lines": [
          "沈砚：「他们专挑封存补给和表层残料下手，却把观测数据丢在原地。这伙自称蚀痕会的散兵眼下只在乎变现资源，但他们在荒原外围还有多少暗点，暂且未知。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s05_ember_relay_cache",
        "targetName": "清点余烬中继储物点损耗",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s05_scar_raider_tracks",
        "targetName": "追踪并查明蚀痕会劫掠残迹",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_shen_yan",
        "targetName": "与沈砚显式回报外围补给巡查结果",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 8200000000000000,
      "spiritStones": 9800,
      "items": [
        {
          "itemId": "pill_v11_clear_source_dew",
          "count": 2
        },
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 5
        }
      ],
      "plotFlags": [
        "flag_xi_s05_completed"
      ]
    }
  },
  {
    "id": "q_v11_s06_ember_chronology_addendum",
    "title": "第一篇支线·余烬纪年补遗（XI-S06）",
    "type": "side",
    "chapter": 1,
    "stageCode": "XI-S06",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m03_ancient_palace_ruins",
    "prereqQuestId": "q_v11_ch1_06_road_to_lost_city",
    "prereqQuestIds": [
      "q_v11_ch1_06_road_to_lost_city"
    ],
    "requiredPlotFlags": [
      "flag_xi_ch1_complete"
    ],
    "description": "第一篇主线收束后，宁微在整理古殿偏室档案时发现两段更早的外围观测注脚，与血色海岸碑刻隐约对应。 目标：核对古殿偏室纪年匣与海岸荒原对照拓片架，向宁微追加外围纪年补遗。",
    "summaryBrief": "解锁 XI-M03 且 Ch1-06《通往失落之城的道路》已领取（claimed）｜第一篇可选补遗，绝不阻塞第二篇开放。",
    "backgroundLore": "第一篇主线收束后，宁微在整理古殿偏室档案时发现两段更早的外围观测注脚，与血色海岸碑刻隐约对应。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "比对古殿偏室纪年匣与海岸拓片，追加保留外围早期观测补遗，未覆盖任何既有一篇线索。（不提前揭露五大文明完整历史，不阻塞 M05 开放）",
    "stageCutscene": "宁微在第一篇总录末尾添上这道补遗页，注明异常源头与文明衰退关系仍待后续实证。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S06 余烬纪年补遗（宁微 · onTalk）",
        "lines": [
          "宁微：「这两段早于已知灾变的观测注脚与海岸拓片在时间刻度上恰好对得上，说明外围异动留存的痕迹比我们以为的更早。至于背后是否同源，眼下绝不下早断。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s06_palace_side_vault",
        "targetName": "查验古殿偏室纪年匣注脚",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s06_coastal_ash_rubbing",
        "targetName": "比对海岸与荒原对照拓片架",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式归档《余烬纪年补遗》",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 8500000000000000,
      "spiritStones": 10000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        },
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_s06_completed"
      ]
    }
  },
  {
    "id": "q_v11_s07_sky_city_citizens",
    "title": "第二篇支线·天城旧民手记（XI-S07）",
    "type": "side",
    "chapter": 2,
    "stageCode": "XI-S07",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m05_lost_sky_city",
    "prereqQuestId": "q_v11_ch2_01_lost_sky_city",
    "prereqQuestIds": [
      "q_v11_ch2_01_lost_sky_city"
    ],
    "requiredPlotFlags": [
      "flag_xi_e04_five_civilizations"
    ],
    "description": "失落天城废墟的外环民居保留了普通修行者与工匠的日常玉简，宁微希望还原天城居民当年离城的生活图景。 目标：勘查天城民居残院与普通修行者日常玉简，与宁微汇总天城渐进撤离史实。",
    "summaryBrief": "解锁 XI-M05 且 Ch2-01《失落天城》（XI-E04）已领取（claimed）｜证实天城衰退跨越数代渐进撤离，而非单一日期仓促弃城。",
    "backgroundLore": "失落天城废墟的外环民居保留了普通修行者与工匠的日常玉简，宁微希望还原天城居民当年离城的生活图景。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "确认天城普通修行者与工匠分批有序撤离的日常账目跨越数代。（天城旧民手记考证已归档，不创造五大文明历史人物）",
    "stageCutscene": "宁微合上天城民居玉简，将旧民最终去向标记为现存史料空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S07 天城旧民手记（宁微 · onTalk）",
        "lines": [
          "宁微：「账目横跨数代，说明失落天城不是一夜空城，而是经历漫长渐进断层后分批有序退去。至于迁往何方，旧简里已经找不到下文。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s07_artisan_quarter_house",
        "targetName": "勘查天城民居残院生活区",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s07_daily_jade_slip",
        "targetName": "识读普通修行者日常玉简",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式归档《天城旧民手记》线索",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 9200000000000000,
      "spiritStones": 10500,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 5
        },
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_s07_completed"
      ]
    }
  },
  {
    "id": "q_v11_s08_forging_civ_craft",
    "title": "第二篇支线·炼器古炉余法（XI-S08）",
    "type": "side",
    "chapter": 2,
    "stageCode": "XI-S08",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m05_lost_sky_city",
    "prereqQuestId": "q_v11_ch2_02_civilization_division",
    "prereqQuestIds": [
      "q_v11_ch2_02_civilization_division"
    ],
    "description": "确认五大文明各自独立分化后，公输朔注意到天城西隅的炼器文明试材架仍封存着低温防腐器胚。 目标：勘查炼器文明试材架与低温封存淬火铭文，向公输朔总结炼器一脉保存工艺。",
    "summaryBrief": "解锁 XI-M05 且 Ch2-02《文明分化》已领取（claimed）｜阐明炼器文明独立技术传统，零职业互斥，不重复发放遗藏与神器。",
    "backgroundLore": "确认五大文明各自独立分化后，公输朔注意到天城西隅的炼器文明试材架仍封存着低温防腐器胚。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "完成试材架与低温封存淬火铭文比对，确认炼器文明独立于其余四脉且侧重结构与材料稳态。（不新增文明货币，不影响主线推进）",
    "stageCutscene": "公输朔将淬火防腐参数收入工坊参考卷，并对缺损的高阶古代合金配方留出空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S08 炼器古炉余法（公输朔 · onTalk）",
        "lines": [
          "公输朔：「炼器这一脉自成规矩，不靠阵脉也不依附丹药，专攻器胚稳态与防腐淬火。高阶合金的提纯古方虽有缺损，但已足见五脉独立之实。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s08_forging_alloy_rack",
        "targetName": "查验炼器文明试材架封存器胚",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s08_tempering_inscriptions",
        "targetName": "拓录低温封存淬火铭文",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "与公输朔显式探讨炼器古炉工艺边界",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 9500000000000000,
      "spiritStones": 10800,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 6
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s08_completed"
      ]
    }
  },
  {
    "id": "q_v11_s09_wordless_stele_damage",
    "title": "第二篇支线·无字碑损毁考（XI-S09）",
    "type": "side",
    "chapter": 2,
    "stageCode": "XI-S09",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m06_wordless_stele_forest",
    "prereqQuestId": "q_v11_ch2_03_wordless_stele",
    "prereqQuestIds": [
      "q_v11_ch2_03_wordless_stele"
    ],
    "description": "无字碑林内并非所有残碑都源于同一种毁坏，宁微邀请你对碑面的风化、侵蚀与封存状态作分类考证。 目标：勘查自然风化残碑列与主动封存石匣碑，向宁微呈交多因损毁报告。",
    "summaryBrief": "解锁 XI-M06 且 Ch2-03《无字碑》已领取（claimed）｜证实碑林记录断层由自然风化、异常侵蚀与主动封存叠加所致。",
    "backgroundLore": "无字碑林内并非所有残碑都源于同一种毁坏，宁微邀请你对碑面的风化、侵蚀与封存状态作分类考证。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "完成碑林风化与主动石匣封存对比考证，确立历史记录断层的多重成因。（严守审慎史观，不重复触发 XI-TR03/DV06）",
    "stageCutscene": "宁微记录下主动封存碑面所保留的非文字观测刻度，并对其末期维护者去向保持审慎留白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S09 无字碑损毁考（宁微 · onTalk）",
        "lines": [
          "宁微：「风化、侵蚀与主动封存三者并存，反倒是被石匣封起来的碑面留住了最完整的观测刻度。历史断层往往源自多重因素叠加，切忌简化归因。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s09_weathered_stele_row",
        "targetName": "勘验自然风化残碑列剥落形态",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s09_sealed_stele_cover",
        "targetName": "查验主动封存石匣碑观测刻度",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式归档《无字碑损毁考》",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 9800000000000000,
      "spiritStones": 11000,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        },
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 5
        }
      ],
      "plotFlags": [
        "flag_xi_s09_completed"
      ]
    }
  },
  {
    "id": "q_v11_s10_myriad_laws_scrolls",
    "title": "第二篇支线·万法演武残卷（XI-S10）",
    "type": "side",
    "chapter": 2,
    "stageCode": "XI-S10",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m07_myriad_laws_ruins",
    "prereqQuestId": "q_v11_ch2_04_different_paths",
    "prereqQuestIds": [
      "q_v11_ch2_04_different_paths"
    ],
    "description": "万法遗墟（M07 可选分支）保留着修行文明演武碑廊与行气稳态阵图，公输朔想从器修视角比对修行一脉的自立路线。 目标：查验演武碑廊与残缺行气阵图，向公输朔反馈修行文明独立脉络。",
    "summaryBrief": "解锁可选地图 XI-M07 且 Ch2-04《不同的路》已领取（claimed）｜M07 保持可选分支，不新增境界或突破条件。",
    "backgroundLore": "万法遗墟保留着修行文明演武碑廊与行气稳态阵图，公输朔想从器修视角比对修行一脉的自立路线。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "确认修行文明以个体气血运转与神念稳态抵御外围扰动，不依赖外在阵器或炼丹体系。（M07 保持可选，绝不回溯阻断第二篇主线）",
    "stageCutscene": "公输朔将行气图残影临摹在档，并注明高阶传承残篇已随遗墟坍塌散佚。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S10 万法演武残卷（公输朔 · onTalk）",
        "lines": [
          "公输朔：「修行文明不假外器、不赖丹鼎，专修自身道基稳态来抗住外围异常扰动。虽说最高阶的残卷已毁在坍塌里，但这条路确实自成一格。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s10_martial_stele_gallery",
        "targetName": "参详修行文明演武碑廊遗刻",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s10_technique_diagram",
        "targetName": "临摹残缺行气阵图稳态脉络",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "与公输朔显式回报万法演武考证",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 10000000000000000,
      "spiritStones": 11200,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 5
        },
        {
          "itemId": "pill_v11_clear_source_dew",
          "count": 1
        }
      ],
      "plotFlags": [
        "flag_xi_s10_completed"
      ]
    }
  },
  {
    "id": "q_v11_s11_silent_mountain_vitality",
    "title": "第二篇支线·寂灭古木生机（XI-S11）",
    "type": "side",
    "chapter": 2,
    "stageCode": "XI-S11",
    "giverNpcId": "npc_v11_shen_yan",
    "requiredMapId": "xi_m08_silent_destruction_mts",
    "prereqQuestId": "q_v11_ch2_04_different_paths",
    "prereqQuestIds": [
      "q_v11_ch2_04_different_paths"
    ],
    "description": "寂灭山脉（M08 可选分支）深处封存着生命文明留下的休眠灵种与生态缓冲古池，沈砚盼能记录其自净余脉。 目标：巡检休眠灵种石室与生态缓冲古池，向沈砚报告生命文明的韧性存续方式。",
    "summaryBrief": "解锁可选地图 XI-M08 且 Ch2-04《不同的路》已领取（claimed）｜M08 保持可选分支，确认生命文明独立于其余四脉。",
    "backgroundLore": "寂灭山脉深处封存着生命文明留下的休眠灵种与生态缓冲古池，沈砚盼能记录其自净余脉。",
    "completionHint": "全部勘察步骤已完备，请前往与【沈砚】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "确认生态缓冲古池在无人照料下仍保持极低速率的自净循环。（M08 保持可选分支，不重复触发 XI-TR05/DV08）",
    "stageCutscene": "沈砚细心封好石室观察孔，注明部分灵种所需的原始地脉环境已不复存在。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_shen_yan",
        "stepLabel": "XI-S11 寂灭古木生机（沈砚 · onTalk）",
        "lines": [
          "沈砚：「就算无人守候了不知多少岁月，那座缓冲古池仍在慢吞吞地自净水土。生命一脉选择靠生态韧性硬扛外围畸变，和炼器、修行都全然不同。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s11_dormant_seed_chamber",
        "targetName": "查验休眠灵种石室封存状态",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s11_eco_buffer_pond",
        "targetName": "观测生态缓冲古池自净循环",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_shen_yan",
        "targetName": "与沈砚显式归档寂灭古木生机报告",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 10200000000000000,
      "spiritStones": 11500,
      "items": [
        {
          "itemId": "herb_v11_clear_dew_leaf",
          "count": 6
        },
        {
          "itemId": "pill_v11_clear_source_dew",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s11_completed"
      ]
    }
  },
  {
    "id": "q_v11_s12_five_paths_parallel",
    "title": "第二篇支线·五道并流考（XI-S12）",
    "type": "side",
    "chapter": 2,
    "stageCode": "XI-S12",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m09_ancient_altar",
    "prereqQuestId": "q_v11_ch2_06_ancient_altar",
    "prereqQuestIds": [
      "q_v11_ch2_06_ancient_altar"
    ],
    "requiredPlotFlags": [
      "flag_xi_e06_similar_anomalies"
    ],
    "description": "古老祭坛的五方石柱铭文各自采用独立历法与工艺标准，宁微希望核实五脉交汇时的组织关系。 目标：比对五方文明石柱与跨文明技术交流残账，向宁微呈交独立并流考证。",
    "summaryBrief": "解锁 XI-M09 且 Ch2-06《古老祭坛》（XI-E06）已领取（claimed）｜严守五文明独立原则，不虚构统一文明领袖。",
    "backgroundLore": "古老祭坛的五方石柱铭文各自采用独立历法与工艺标准，宁微希望核实五脉交汇时的组织关系。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "确认跨文明技术交流残账并无任何统一上级签署章印，证实五脉仅曾阶段性交流而始终各自独立。（不要求五文明全恢复，不阻塞第二篇主线）",
    "stageCutscene": "宁微将《五道并流考》收入第二篇外围总卷，并在交汇历史契机栏保留待考空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S12 五道并流考（宁微 · onTalk）",
        "lines": [
          "宁微：「五方石柱各用各的历法和度量，连互借残账上都没有所谓总盟主签署的章印。五大文明确曾在此地短暂交汇交流，但至始至终各自独立。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s12_five_pillars_compare",
        "targetName": "比对五方文明石柱历法与标准",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s12_exchange_ledger",
        "targetName": "核验跨文明技术交流残账签印",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式归档《五道并流考》",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 10500000000000000,
      "spiritStones": 11800,
      "items": [
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 4
        },
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_s12_completed"
      ]
    }
  },
  {
    "id": "q_v11_s13_beneath_the_altar",
    "title": "第二篇支线·祭坛之下（XI-S13）",
    "type": "side",
    "chapter": 2,
    "stageCode": "XI-S13",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m09_ancient_altar",
    "prereqQuestId": "q_v11_ch2_07_pre_war_traces",
    "prereqQuestIds": [
      "q_v11_ch2_07_pre_war_traces"
    ],
    "requiredPlotFlags": [
      "flag_xi_ch2_complete"
    ],
    "description": "第二篇主线收束后，公输朔发现古老祭坛地基下方还叠建着更早时期的阵法稳压基室。 目标：勘查祭坛地下基室与地下早纪异常观测缝，向公输朔提交叠建年代实测。",
    "summaryBrief": "解锁 XI-M09 且 Ch2-07《战争前的痕迹》已领取（claimed）｜第二篇收束后可选支线，不影响 M10 解锁门禁。",
    "backgroundLore": "第二篇主线收束后，公输朔发现古老祭坛地基下方还叠建着更早时期的阵法稳压基室。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "确认地下基室与地表五方祭坛分属不同时期叠建，且此地早在战前便已受异常波动影响。（不提前剧透第三篇详情，不重复触发 XI-AC04/TR06/DV09）",
    "stageCutscene": "公输朔封住观测缝防护石盖，记录下其最初对准的异常源头方位尚未可知。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S13 祭坛之下（公输朔 · onTalk）",
        "lines": [
          "公输朔：「地下的稳压基室比地上五方祭坛更古，那道观测缝也不是后来凿的。说明早在黑暗战争之前，这片区域就已经在受异常波动影响——至于最初对着哪边，先留作空白吧。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s13_altar_subchamber",
        "targetName": "测绘古老祭坛地下基室稳压结构",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s13_prewar_anomaly_slit",
        "targetName": "查验地下早纪异常观测缝朝向",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "与公输朔显式归档《祭坛之下》工程实测",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 10800000000000000,
      "spiritStones": 12000,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 3
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_s13_completed"
      ]
    }
  },
  // =========================================================================
  // Stage XI-17-P2-F3-C3: 第五篇 6 条支线（XI-S27 ~ XI-S32）
  // =========================================================================
  {
    "id": "q_v11_s27_observer_outer_legacy",
    "title": "第五篇支线·观测者的外围遗产（XI-S27）",
    "type": "side",
    "chapter": 5,
    "stageCode": "XI-S27",
    "giverNpcId": "npc_v11_gongshu_shuo",
    "requiredMapId": "xi_m16_source_echo_land",
    "prereqQuestId": "q_v11_ch5_04_observation_system",
    "prereqQuestIds": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredPlotFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "description": "M16 主观测中枢恢复外围读档功能后，公输朔侦测到分布在外围的三座备用辅镜塔，用于分担外围长基线校准负荷。 目标：核验三座备用辅镜塔与主阵读档接口一致性，向公输朔确认其不具备任何深域通道功能。",
    "summaryBrief": "解锁 XI-M16 且 Ch5-04《古代观测体系》（XI-E14）已领取（claimed）｜核验三座备用辅镜塔外围冗余，不替代主线或终局前置。",
    "backgroundLore": "M16 主观测中枢恢复外围读档功能后，公输朔侦测到分布在外围的三座备用辅镜塔，用于分担外围长基线校准负荷。",
    "completionHint": "全部勘察步骤已完备，请前往与【公输朔】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "确认三座备用辅镜塔仅承担外围长基线冗余校准且无任何深域通道功能。（严格守望外围观测边界，不削弱无名投影、不提前产出高原坐标）",
    "stageCutscene": "公输朔将三座备用辅镜塔的只读参数并入外围运维清单，并注明停摆前的全网校准记录已散佚。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_gongshu_shuo",
        "stepLabel": "XI-S27 观测者的外围遗产（公输朔 · onTalk）",
        "lines": [
          "公输朔：「三座备用辅镜塔与主阵走的是同一套外围只读接口，半点越界通道都没有。当年的建造者刻意布下多层冗余，但最后一次全网校准记录已经缺损了。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s27_aux_mirror_tower_1",
        "targetName": "检修备用辅镜塔一号外围接口",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s27_aux_mirror_tower_2",
        "targetName": "校验备用辅镜塔二号校准负荷",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s27_aux_mirror_tower_3",
        "targetName": "封存备用辅镜塔三号冗余读数",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_gongshu_shuo",
        "targetName": "与公输朔显式核对辅镜塔冗余报告",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 21500000000000000,
      "spiritStones": 18000,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 6
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 4
        }
      ],
      "plotFlags": [
        "flag_xi_s27_completed"
      ]
    }
  },
  {
    "id": "q_v11_s28_final_interrupted_records",
    "title": "第五篇支线·中断的最后记录（XI-S28）",
    "type": "side",
    "chapter": 5,
    "stageCode": "XI-S28",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m16_source_echo_land",
    "prereqQuestId": "q_v11_ch5_02_gather_history",
    "prereqQuestIds": [
      "q_v11_ch5_02_gather_history"
    ],
    "requiredPlotFlags": [
      "flag_xi_e13_grand_history_audit"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minNormalExplorationRounds": 2
    },
    "description": "在源头回响区多轮稳态外围巡查后，宁微推算出三枚中断前夕封存晶板的残缺方位。 目标：完成至少 2 轮 M16 有效常规探索并回收三枚中断记录晶板，与宁微核对分批停摆时间戳。",
    "summaryBrief": "解锁 XI-M16、Ch5-02《汇集历史》（XI-E13）已领取（claimed）且 M16 累计有效常规探索 >= 2 轮｜证实古代观测队系分批停止外围作业。",
    "backgroundLore": "在源头回响区多轮稳态外围巡查后，宁微推算出三枚中断前夕封存晶板的残缺方位。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "完成三枚中断记录晶板比对，证实古代外围观测队系分批停止作业而非单一瞬间覆灭。（不强行编造袭击者，不替代 history_total_review）",
    "stageCutscene": "宁微将三枚晶板的时间差记入总录，并在末尾保留「是否有未封存草稿」的历史空白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S28 中断的最后记录（宁微 · onTalk）",
        "lines": [
          "宁微：「三枚晶板的封存时间戳前后错开，证明当时的调查队并非在同一瞬间遭难，而是分批有序收拢外围作业。至于这之后有没有未封存的草稿，史料已无法深考。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s28_crystal_plate_1",
        "targetName": "回收中断记录晶板·甲",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s28_crystal_plate_2",
        "targetName": "校验中断记录晶板·乙",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s28_crystal_plate_3",
        "targetName": "比对中断记录晶板·丙时间戳",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式归档《中断的最后记录》",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 22000000000000000,
      "spiritStones": 18200,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 8
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_s28_completed"
      ]
    }
  },
  {
    "id": "q_v11_s29_silence_beyond_echo",
    "title": "第五篇支线·回响之外的静默区（XI-S29）",
    "type": "side",
    "chapter": 5,
    "stageCode": "XI-S29",
    "giverNpcId": "npc_v11_shen_yan",
    "requiredMapId": "xi_m16_source_echo_land",
    "prereqQuestId": "q_v11_ch5_01_reach_echo_land",
    "prereqQuestIds": [
      "q_v11_ch5_01_reach_echo_land"
    ],
    "requiredPlotFlags": [
      "flag_xi_ch5_01_done"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minMapExplorationPct": 30
    },
    "description": "当 M16 外围探索推进至 30% 以上时，沈砚察觉源头回响区最外缘存在一圈异常波纹归零的静默带。 目标：测绘静默带三处安全界标，与沈砚确认其作为 M16 与 M17 受限边界缓冲区的定位。",
    "summaryBrief": "解锁 XI-M16、Ch5-01《抵达回响区》已领取（claimed）且 M16 探索度 >= 30%｜严守外围静默缓冲区边界，绝不越界 M17 深层。",
    "backgroundLore": "当 M16 外围探索推进至 30% 以上时，沈砚察觉源头回响区最外缘存在一圈异常波纹归零的静默带。",
    "completionHint": "全部勘察步骤已完备，请前往与【沈砚】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "确认静默带三处界标联结为古代观测者预留的外围安全缓冲区。（严格止步于 M17 受限边界外，不成为终局投影前置）",
    "stageCutscene": "沈砚在界外止步碑前停住脚步，嘱咐队员切勿试探静默带外侧任何不可探知之深层。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_shen_yan",
        "stepLabel": "XI-S29 回响之外的静默区（沈砚 · onTalk）",
        "lines": [
          "沈砚：「越往外走，异常波纹反而归零，恰恰卡在 M16 与 M17 之间。这说明前人当年也懂得替自己划一道外围安全缓冲区——更外头的封印机制，我们不该、也绝不会强行越界。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s29_silent_zone_a",
        "targetName": "测绘外围静默带·甲区界标",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s29_silent_zone_b",
        "targetName": "校验外围静默带·乙区缓冲桩",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s29_silent_zone_c",
        "targetName": "止步测录丙区界外止步碑",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_shen_yan",
        "targetName": "与沈砚显式确认外围静默缓冲界限",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 22500000000000000,
      "spiritStones": 18500,
      "items": [
        {
          "itemId": "mat_v11_weird_mist_crystal",
          "count": 5
        },
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s29_completed"
      ]
    }
  },
  {
    "id": "q_v11_s30_scar_cult_final_cleanup",
    "title": "第五篇支线·蚀痕会残档清理（XI-S30）",
    "type": "side",
    "chapter": 5,
    "stageCode": "XI-S30",
    "giverNpcId": "npc_v11_shen_yan",
    "requiredMapId": "xi_m16_source_echo_land",
    "prereqQuestId": "q_v11_ch5_05_interrupted_survey",
    "prereqQuestIds": [
      "q_v11_ch5_05_interrupted_survey",
      "q_v11_s25_ferry_sealed_manifest"
    ],
    "requiredPlotFlags": [
      "flag_xi_s25_completed"
    ],
    "requiredMapExploration": {
      "mapId": "xi_m16_source_echo_land",
      "minMapExplorationPct": 25
    },
    "description": "循着此前在无尽古渡截获的蚀痕会外围清单（XI-S25），沈砚发现这伙散修在 M16 边缘溃散后还留下一批仓促遗弃的调查箱与简易警戒阵。 目标：清理遗弃箱与简易警戒阵，与沈砚确认蚀痕会外围组织彻底瓦解。",
    "summaryBrief": "解锁 XI-M16、Ch5-05 与 XI-S25 已领取（claimed）且 M16 探索度 >= 25%｜可选跨篇收束，明确蚀痕会纯属外围逐利散团。",
    "backgroundLore": "循着此前在无尽古渡截获的蚀痕会外围清单，沈砚发现这伙散修在 M16 边缘溃散后还留下一批仓促遗弃的调查箱与简易警戒阵。",
    "completionHint": "全部勘察步骤已完备，请前往与【沈砚】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "清点蚀痕会遗弃箱与拆除的警戒阵，确认其因内讧与误判彻底瓦解，正式收束原创对立势力线。（不影响第五篇主线或投影挑战）",
    "stageCutscene": "沈砚合上最后一本残破的外围盗掘账本，注明蚀痕会与真正的高原源头毫无瓜葛。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_shen_yan",
        "stepLabel": "XI-S30 蚀痕会残档清理（沈砚 · onTalk）",
        "lines": [
          "沈砚：「对照你在古渡截回的那份清单，蚀痕会在 M16 的最后一点架子也彻底散了。他们自始至终只是一伙误闯外围的投机散修，与真正的诡异源头搭不上边。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s30_abandoned_scar_crate",
        "targetName": "清点蚀痕会溃散遗弃调查箱",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s30_dismantled_ward",
        "targetName": "清理已拆除的简易警戒阵残骸",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_shen_yan",
        "targetName": "与沈砚显式确认蚀痕会外围线收束",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 23000000000000000,
      "spiritStones": 18800,
      "items": [
        {
          "itemId": "mat_v11_pure_jade_ash",
          "count": 8
        },
        {
          "itemId": "pill_v11_clear_source_dew",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s30_completed"
      ]
    }
  },
  {
    "id": "q_v11_s31_five_civs_convergence",
    "title": "第五篇支线·五文明终章汇流（XI-S31）",
    "type": "side",
    "chapter": 5,
    "stageCode": "XI-S31",
    "giverNpcId": "npc_v11_ning_wei",
    "requiredMapId": "xi_m16_source_echo_land",
    "prereqQuestId": "q_v11_ch5_04_observation_system",
    "prereqQuestIds": [
      "q_v11_ch5_04_observation_system"
    ],
    "requiredPlotFlags": [
      "flag_xi_e14_observation_restored"
    ],
    "requiredCivTierCount": {
      "minCivs": 3,
      "minTier": 2
    },
    "description": "当你已有至少三个独立古代文明的研究达到二阶（已解锁且研究点 >= 60）后，宁微与公输朔邀请你在 M16 校验台并列比对五脉外围技术样本。 目标：检视五文明样本校验台与并行终章汇总卷，与宁微确认五脉独立参照价值。",
    "summaryBrief": "解锁 XI-M16、Ch5-04（XI-E14）已领取且至少 3 个文明达到二阶（已解锁且研究点 >= 60）｜严守五文明独立并行，绝不合并为统一组织。",
    "backgroundLore": "当已有至少三个独立古代文明的研究达到二阶后，宁微与公输朔邀请你在 M16 校验台并列比对五脉外围技术样本。",
    "completionHint": "全部勘察步骤已完备，请前往与【宁微】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "完成五脉外围样本并行比对，证实其在抗蚀与观测校准上互有参照但底层体系始终各自独立。（不新增文明货币，不影响主线或终局投影）",
    "stageCutscene": "宁微在五文明汇总卷末写下「各自独立、并行相照」八字批注，并在鼎盛全貌栏保持历史留白。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_ning_wei",
        "stepLabel": "XI-S31 五文明终章汇流（宁微 · onTalk）",
        "lines": [
          "宁微：「将炼器、阵法、修行、生命、观测五脉外围样本并置台面，才愈发看清它们各自成法、互不隶属，却又恰巧在抗蚀与外围校准上彼此映照。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s31_five_civ_sample_dock",
        "targetName": "核验五文明外围样本并行校验台",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s31_convergence_record",
        "targetName": "整理《五脉并行终章汇总卷》",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_ning_wei",
        "targetName": "与宁微显式归档五文明终章并列考",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 24000000000000000,
      "spiritStones": 19200,
      "items": [
        {
          "itemId": "mat_v11_sky_gold_grain",
          "count": 6
        },
        {
          "itemId": "mat_v11_origin_rune_plate",
          "count": 4
        },
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 2
        }
      ],
      "plotFlags": [
        "flag_xi_s31_completed"
      ]
    }
  },
  {
    "id": "q_v11_s32_ash_alliance_outpost",
    "title": "第五篇支线·拾烬盟的长期哨站（XI-S32）",
    "type": "side",
    "chapter": 5,
    "stageCode": "XI-S32",
    "giverNpcId": "npc_v11_shen_yan",
    "requiredMapId": "xi_m16_source_echo_land",
    "prereqQuestId": "q_v11_ch5_08_source_coordinates",
    "prereqQuestIds": [
      "q_v11_ch5_08_source_coordinates"
    ],
    "requiredPlotFlags": [
      "flag_xi_e16_plateau_coords_manifested"
    ],
    "description": "击败无名投影并显现高原外围坐标记录后，拾烬盟决定在 M16 外围立下长期观测哨站，封存总考正本并静候下一卷契机。 目标：启用永久守望灯桩并封存总考正本石龛，与沈砚立约外围长守（不进入高原）。",
    "summaryBrief": "解锁 XI-M16、Ch5-08《源头的坐标》（XI-E16）已领取且 flag_xi_e16_plateau_coords_manifested 已显现｜纯终章余韵，不开放诡异高原或 M17 深层。",
    "backgroundLore": "击败无名投影并显现高原外围坐标记录后，拾烬盟决定在 M16 外围立下长期观测哨站，封存总考正本并静候下一卷契机。",
    "completionHint": "全部勘察步骤已完备，请前往与【沈砚】显式对话后领取支线奖励（离线不自动完成）。",
    "settlementText": "完成拾烬盟外围永久观测哨站设立与总考正本封存，观测中枢切换至低功耗只读守望模式。（严格维持高原与终极核心封印）",
    "stageCutscene": "灯桩在外围灰雾边缘亮起稳定的孤灯。沈砚、宁微与公输朔并肩站在界桩内侧，将已显现的高原坐标静静封存入龛。",
    "stageDialogues": [
      {
        "npcId": "npc_v11_shen_yan",
        "stepLabel": "XI-S32 拾烬盟的长期哨站（沈砚 · onTalk）",
        "lines": [
          "沈砚：「坐标既已归档，咱们更要守住眼前这道边界。这座哨站会一直留在这里守望外围——高原深处的路，就交给未来的下一卷去回答吧。」"
        ]
      }
    ],
    "reqRealmIndex": 27,
    "modId": "perfect_zhetian",
    "objectives": [
      {
        "type": "explore",
        "targetId": "node_xi_s32_outpost_beacon",
        "targetName": "设立拾烬盟外围永久守望灯桩",
        "required": 1
      },
      {
        "type": "explore",
        "targetId": "node_xi_s32_final_archive_seal",
        "targetName": "封存第十一卷外围总考正本石龛",
        "required": 1
      },
      {
        "type": "talk",
        "targetId": "npc_v11_shen_yan",
        "targetName": "与沈砚显式完成终章哨站交接并领取余韵奖励",
        "required": 1
      }
    ],
    "rewards": {
      "cultivationXp": 26000000000000000,
      "spiritStones": 20000,
      "items": [
        {
          "itemId": "mat_v11_seal_core_shard",
          "count": 3
        },
        {
          "itemId": "pill_v11_clear_source_dew",
          "count": 3
        }
      ],
      "plotFlags": [
        "flag_xi_s32_completed"
      ]
    }
  }
];
