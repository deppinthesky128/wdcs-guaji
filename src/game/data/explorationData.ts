import { ExplorationNodeDefinition, PuzzleDefinition } from '../types';
import {
  VOLUME2_EXPLORATION_NODES,
  VOLUME2_MAP_CHAIN,
  VOLUME2_PUZZLES,
} from './volume2Data';
import {
  VOLUME3_EIGHT_REGIONS_CHAIN,
  VOLUME3_EIGHT_REGIONS_NODES,
  VOLUME3_EIGHT_REGIONS_PUZZLES,
} from './eightRegionsData';
import {
  VOLUME4_ALL_MAP_CHAIN,
  VOLUME4_NODES,
  VOLUME4_PROVINCE_CHAIN,
  VOLUME4_PUZZLES,
  VOLUME4_XIANGU_RUINS_CHAIN,
} from './upperRealmWorldData';
import {
  VOLUME5_ALL_MAP_CHAIN,
  VOLUME5_BORDERLAND_CHAIN,
  VOLUME5_NODES,
  VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID,
  VOLUME5_PUZZLES,
} from './nineHeavensWorldData';
import {
  VOLUME6_MAP_CHAIN,
  VOLUME6_NODES,
  VOLUME6_PUZZLES,
} from './exoticRealmWorldData';
import {
  VOLUME7_MAP_CHAIN,
  VOLUME7_NODES,
  VOLUME7_PUZZLES,
} from './battlefieldData';
import {
  VOLUME8_ALL_MAP_CHAIN,
  VOLUME8_BURIAL_MAP_CHAIN,
  VOLUME8_IMMORTAL_MAP_CHAIN,
  VOLUME8_LONGEVITY_ROAD_MAP_ID,
  VOLUME8_NODES,
  VOLUME8_PUZZLES,
} from './immortalDomainWorldData';
import {
  VOLUME9_MAP_CHAIN,
  VOLUME9_NODES,
  VOLUME9_PUZZLES,
} from './seaOfRealmsWorldData';
import {
  VOLUME10_ALL_MAP_CHAIN,
  VOLUME10_DAM_MAP_CHAIN,
  VOLUME10_DARK_MAP_CHAIN,
  VOLUME10_NODES,
  VOLUME10_PUZZLES,
  VOLUME10_UAL_MAP_CHAIN,
} from './ultimateAncientLandWorldData';
import {
  VOLUME11_ALL_MAP_CHAIN,
  VOLUME11_MAIN_MAP_CHAIN,
  VOLUME11_NODES,
  VOLUME11_PUZZLES,
} from './aboveHeavensWorldData';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_NODES,
  VOLUME12_PUZZLES,
} from './volume12WorldData';

/**
 * 第一卷《石村与大荒》完整探索地图链路与 6 大类公平可解谜题数据
 * 分类严格遵循：
 * - main (A类)：核心主线推进必需
 * - side (B类)：支线/NPC扩展，跳过不影响主线推进
 * - hidden (C类)：隐藏奇遇与彩蛋，缺漏不卡关
 * - repeatable (D类)：可重复采集/探索奖励点
 */
export const VOLUME1_MAP_CHAIN: string[] = [
  'crimson_mountain',
  'stone_village',
  'great_wilderness',
  'baiduan_mountain',
  'kunpeng_nest',
];

export {
  VOLUME2_MAP_CHAIN,
  VOLUME3_EIGHT_REGIONS_CHAIN,
  VOLUME4_PROVINCE_CHAIN,
  VOLUME4_XIANGU_RUINS_CHAIN,
  VOLUME4_ALL_MAP_CHAIN,
  VOLUME5_BORDERLAND_CHAIN,
  VOLUME5_ORIGINAL_IMPERIAL_CITY_MAP_ID,
  VOLUME5_ALL_MAP_CHAIN,
  VOLUME6_MAP_CHAIN,
  VOLUME7_MAP_CHAIN,
  VOLUME8_IMMORTAL_MAP_CHAIN,
  VOLUME8_BURIAL_MAP_CHAIN,
  VOLUME8_LONGEVITY_ROAD_MAP_ID,
  VOLUME8_ALL_MAP_CHAIN,
  VOLUME9_MAP_CHAIN,
  VOLUME10_DAM_MAP_CHAIN,
  VOLUME10_DARK_MAP_CHAIN,
  VOLUME10_UAL_MAP_CHAIN,
  VOLUME10_ALL_MAP_CHAIN,
  VOLUME11_MAIN_MAP_CHAIN,
  VOLUME11_ALL_MAP_CHAIN,
  VOLUME12_ALL_MAP_IDS,
};

export const ALL_EXPLORATION_MAP_CHAINS: string[] = [
  ...VOLUME1_MAP_CHAIN,
  ...VOLUME2_MAP_CHAIN,
  ...VOLUME3_EIGHT_REGIONS_CHAIN,
  ...VOLUME4_ALL_MAP_CHAIN,
  ...VOLUME5_ALL_MAP_CHAIN,
  ...VOLUME6_MAP_CHAIN,
  ...VOLUME7_MAP_CHAIN,
  ...VOLUME8_ALL_MAP_CHAIN,
  ...VOLUME9_MAP_CHAIN,
  ...VOLUME10_ALL_MAP_CHAIN,
  ...VOLUME11_ALL_MAP_CHAIN,
  ...VOLUME12_ALL_MAP_IDS,
];

export const EXPLORATION_PUZZLES: Record<string, PuzzleDefinition> = {
  // 1. 序章·环境互动谜题 (environment)
  puz_v1_relic_resonance: {
    id: 'puz_v1_relic_resonance',
    mapId: 'crimson_mountain',
    title: '古铜残器·天地灵机共鸣',
    type: 'environment',
    category: 'main',
    description:
      '赤焰山古岩裂隙中的斑驳青铜残器隐隐震颤。四周岩壁留有三处截然不同的天地气息——炽热地火、清冽山风与沉寂古石。需择一最契合残器脉动的环境媒介引动共鸣。',
    clueNotes: [
      '【残器触感】表面虽被火山灰覆盖，内里却毫无燥热，反而带着一股润物无声的清冽生机。',
      '【石缝铭刻】半句风化古语：“火灼表皮，石封其形，唯清风携灵雾方启远古之径。”',
    ],
    stages: [
      {
        prompt: '请选择用来引动无名古铜残器共鸣的环境灵机：',
        mode: 'select',
        options: [
          { id: 'env_lava', label: '地火岩浆', detail: '炽烈狂暴，易灼毁残器表层古纹' },
          { id: 'env_wind_mist', label: '清风灵雾', detail: '温润清冽，与残器内部脉动同频呼应' },
          { id: 'env_dead_stone', label: '死寂玄岩', detail: '沉重滞涩，毫无灵机流动' },
        ],
        solution: ['env_wind_mist'],
      },
    ],
    hints: [
      '【一级方向提示】细读残器触感与石缝铭刻，排除会使古纹受损或死寂无息的环境。',
      '【二级规则提示】铭文点出“火灼表皮，石封其形”，暗示真正契合的既非火焰亦非岩石。',
      '【三级具体解法】直接选择「清风灵雾」并提交，即可稳定引动空间共鸣。',
    ],
    rewards: {
      copper: 1500,
      cultivationXp: 4500,
      items: [{ itemId: 'item_ancient_bronze_relic', count: 1 }],
      plotFlags: ['flag_v1_relic_resonance'],
      perfectBonusCopper: 1200,
    },
    modId: 'perfect_zhetian',
  },

  // 2. 石村·机关类谜题 (mechanism)
  puz_sv_altar_pillars: {
    id: 'puz_sv_altar_pillars',
    mapId: 'stone_village',
    title: '石村古祭坛·三兽石柱机关',
    type: 'mechanism',
    category: 'main',
    description:
      '石村南口祭坛伫立着三尊风化石柱，分别刻着「苍狼」「巨禽」「老柳」图腾。老族长记得村中祖训：按“先敬庇护村落之木，再观凌空巡猎之羽，最后震慑林莽之爪”的顺序轻叩石柱，方可显露大荒安全古径。',
    clueNotes: [
      '【族长口述】“老柳护村居首，苍鹰巡天居次，荒狼镇林殿后。”',
      '【石柱刻痕】顺序错误只会令石纹复位，绝不会损毁祭坛机关，可放心反复尝试。',
    ],
    stages: [
      {
        prompt: '请按正确先后顺序依次点选三尊图腾石柱（共 3 步）：',
        mode: 'sequence',
        options: [
          { id: 'pillar_wolf', label: '荒狼石柱', detail: '刻有林莽恶狼爪纹' },
          { id: 'pillar_bird', label: '巨禽石柱', detail: '刻有展翅凌空羽纹' },
          { id: 'pillar_willow', label: '古柳石柱', detail: '刻有垂枝庇村木纹' },
        ],
        solution: ['pillar_willow', 'pillar_bird', 'pillar_wolf'],
      },
    ],
    hints: [
      '【一级方向提示】对照族长祖训，依次找出代表“庇村之木、凌空之羽、林莽之爪”的三尊石柱。',
      '【二级规则提示】第一位是「古柳石柱」，第二位是「巨禽石柱」，第三位是「荒狼石柱」。',
      '【三级具体解法】按顺序点击：古柳石柱 → 巨禽石柱 → 荒狼石柱，然后点击提交。',
    ],
    rewards: {
      copper: 4500,
      cultivationXp: 15000,
      items: [{ itemId: 'pill_wilderness_blood', count: 1 }],
      plotFlags: ['flag_v1_shicun_gate_open'],
      perfectBonusCopper: 2500,
    },
    modId: 'perfect_zhetian',
  },

  // 3. 大荒·碑文解谜 (stele)
  puz_gw_ancient_stele: {
    id: 'puz_gw_ancient_stele',
    mapId: 'great_wilderness',
    title: '荒古残碑·兽纹断句拼读',
    type: 'stele',
    category: 'main',
    description:
      '大荒深处的残破石碑刻有四段错乱古字，记载着通往百断山秘境的古诀。唯有按照时间与方位脉络还原正确读序，方能拓下完整碑文。',
    clueNotes: [
      '【碑首残字】首句写明大荒起势：“十万莽山起苍茫”。',
      '【中段对仗】次句点出山脉裂变“百峰断处开古界”，三句说明入界凭信“执令踏云寻真药”。',
      '【末句收束】终句遥指远方：“更向北海望鲲鹏”。',
    ],
    stages: [
      {
        prompt: '请按古诀逻辑依次排序四段碑文残句：',
        mode: 'sequence',
        options: [
          { id: 'stele_3', label: '执令踏云寻真药', detail: '第三段：凭令入山' },
          { id: 'stele_1', label: '十万莽山起苍茫', detail: '起句：大荒起势' },
          { id: 'stele_4', label: '更向北海望鲲鹏', detail: '终句：遥指北海' },
          { id: 'stele_2', label: '百峰断处开古界', detail: '承句：百断开启' },
        ],
        solution: ['stele_1', 'stele_2', 'stele_3', 'stele_4'],
      },
    ],
    hints: [
      '【一级方向提示】先找出起句（描写十万大荒山势），再顺着“裂峰开界 → 执令寻药 → 遥望北海”的脉络排列。',
      '【二级规则提示】正确句首字依次为：十 → 百 → 执 → 更。',
      '【三级具体解法】依次选择：十万莽山起苍茫 → 百峰断处开古界 → 执令踏云寻真药 → 更向北海望鲲鹏。',
    ],
    rewards: {
      copper: 12000,
      cultivationXp: 48000,
      items: [{ itemId: 'item_stele_rubbing', count: 1 }],
      plotFlags: ['flag_v1_stele_decoded'],
      perfectBonusCopper: 6000,
    },
    modId: 'perfect_zhetian',
  },

  // 4. 大荒·物品组合谜题 (combine)
  puz_gw_baiduan_key: {
    id: 'puz_gw_baiduan_key',
    mapId: 'great_wilderness',
    title: '古令合铸·秘境钥匙组合',
    type: 'combine',
    category: 'main',
    description:
      '残碑指明进入百断山需以古老信物激发空间裂缝。请在石台上放入两件能彼此共鸣的关键物品，凝铸「百断古令」。（注：若暂缺凶兽骨，可在大荒采集、战斗保底掉落或找石林虎兑换）',
    clueNotes: [
      '【拓片注记】“以大荒残碑拓片为引，融太古凶兽骨之宝纹，方可铸成百断古令。”',
      '【防卡关提示】组合过程无需消耗额外稀有矿石，只需集齐对应物品或正确辨识配方即可；提交正确后将直接生成百断古令。',
    ],
    stages: [
      {
        prompt: '请选择合铸「百断古令」所需的两件核心物品（共选 2 项）：',
        mode: 'combine',
        options: [
          { id: 'item_stele_rubbing', label: '大荒残碑拓片', detail: '记载百断山方位古纹' },
          { id: 'mat_wilderness_bone', label: '太古凶兽骨', detail: '蕴含大荒太古宝纹的兽骨' },
          { id: 'mat_raw_meat', label: '野兽精肉', detail: '普通食材，无阵法纹路' },
          { id: 'wood_bamboo', label: '青竹', detail: '凡俗竹材，难以承载秘境空间之力' },
        ],
        solution: ['item_stele_rubbing', 'mat_wilderness_bone'],
      },
    ],
    hints: [
      '【一级方向提示】选出同时具备“残碑秘境指引”与“太古兽骨宝纹”的两件大荒物品。',
      '【二级规则提示】普通精肉与凡俗青竹均无法承受空间法则，排除这两项。',
      '【三级具体解法】选中「大荒残碑拓片」与「太古凶兽骨」两项后提交即可。',
    ],
    rewards: {
      copper: 16000,
      cultivationXp: 65000,
      items: [{ itemId: 'item_baiduan_token', count: 1 }],
      plotFlags: ['flag_v1_baiduan_key_forged'],
      perfectBonusCopper: 8000,
    },
    modId: 'perfect_zhetian',
  },

  // 5. 百断山·多阶段谜题 #1：五行古印阵 (multistage)
  puz_bd_five_elements_seal: {
    id: 'puz_bd_five_elements_seal',
    mapId: 'baiduan_mountain',
    title: '百断五行古印·双阶破阵',
    type: 'multistage',
    category: 'main',
    description:
      '百断山药园外围被一座太古五行石印封锁，共分两重阵局：第一重需按五行相生循环点亮三枚主印；第二重需以相克之力镇压暴走的炎火核心。',
    clueNotes: [
      '【第一重阵纹】石盘刻着“木生火，火生土”，顺势引灵方可点亮外阵。',
      '【第二重阵纹】内阵火煞过盛，铭文警示：“水克火，寒泉可熄地炎。”',
    ],
    stages: [
      {
        prompt: '【第一阶段】请按“木 → 火 → 土”相生顺序激活外阵三印：',
        mode: 'sequence',
        options: [
          { id: 'el_earth', label: '厚土印', detail: '土行阵眼' },
          { id: 'el_wood', label: '青木印', detail: '木行阵眼' },
          { id: 'el_fire', label: '离火印', detail: '火行阵眼' },
        ],
        solution: ['el_wood', 'el_fire', 'el_earth'],
      },
      {
        prompt: '【第二阶段】内阵赤炎暴走，请选择克制烈火的阵眼完成封印：',
        mode: 'elements',
        options: [
          { id: 'el_water', label: '玄水寒印', detail: '水行之力，克制烈火' },
          { id: 'el_wood_2', label: '枯木印', detail: '木生火，会助长炎势' },
          { id: 'el_metal_2', label: '赤金印', detail: '火克金，反遭熔融' },
        ],
        solution: ['el_water'],
      },
    ],
    hints: [
      '【一级方向提示】第一阶段遵循五行相生（木生火生土），第二阶段遵循五行相克（以水制火）。',
      '【二级规则提示】第一阶依次选青木→离火→厚土；第二阶选水行阵眼。',
      '【三级具体解法】阶段1顺序：青木印 → 离火印 → 厚土印；阶段2选择：玄水寒印。',
    ],
    rewards: {
      copper: 45000,
      cultivationXp: 420000,
      items: [
        { itemId: 'herb_baiduan_elixir', count: 3 },
        { itemId: 'ore_immortal_gold', count: 2 },
      ],
      plotFlags: ['flag_v1_bd_puzzle1_done'],
      perfectBonusCopper: 20000,
    },
    modId: 'perfect_zhetian',
  },

  // 6. 百断山·多阶段谜题 #2：星碑归位 (multistage)
  puz_bd_ancient_stele_align: {
    id: 'puz_bd_ancient_stele_align',
    mapId: 'baiduan_mountain',
    title: '百断星碑归位·双阶古试',
    type: 'multistage',
    category: 'main',
    description:
      '断崖古殿前的双层星象石台记载着百断山通往北海的秘钥。第一阶段须选出与“北海寒渊”呼应的双星方位；第二阶段按古兽苏醒之序拨动石轮。',
    clueNotes: [
      '【星台前铭】“坎北主寒水，玄冥指沧溟；避南离赤火，择北冥双星。”',
      '【石轮后铭】“先鲲游于渊，后鹏展于天。”',
    ],
    stages: [
      {
        prompt: '【第一阶段】请选择与北海秘径共鸣的两处星象铭刻（共选 2 项）：',
        mode: 'combine',
        options: [
          { id: 'star_kan', label: '坎北寒星', detail: '北方水德，直指寒海' },
          { id: 'star_xuanming', label: '玄冥沧星', detail: '深渊波涛之象' },
          { id: 'star_nanli', label: '南离炎星', detail: '南方烈火，与寒海相悖' },
        ],
        solution: ['star_kan', 'star_xuanming'],
      },
      {
        prompt: '【第二阶段】请按“由渊入天”的顺序拨动太古石轮（共 2 步）：',
        mode: 'sequence',
        options: [
          { id: 'wheel_peng', label: '扶摇金鹏轮', detail: '展翅九万里，属天象' },
          { id: 'wheel_kun', label: '北冥巨鲲轮', detail: '潜游寒渊底，属水象' },
        ],
        solution: ['wheel_kun', 'wheel_peng'],
      },
    ],
    hints: [
      '【一级方向提示】第一阶避开南方火象，选取北方寒水双星；第二阶先潜渊再凌天。',
      '【二级规则提示】阶段1选坎北寒星+玄冥沧星；阶段2先鲲后鹏。',
      '【三级具体解法】阶段1勾选中「坎北寒星」「玄冥沧星」；阶段2按顺序点「北冥巨鲲轮」→「扶摇金鹏轮」。',
    ],
    rewards: {
      copper: 55000,
      cultivationXp: 580000,
      items: [{ itemId: 'herb_immortal_medicine', count: 2 }],
      plotFlags: ['flag_v1_bd_puzzle2_done'],
      perfectBonusCopper: 25000,
    },
    modId: 'perfect_zhetian',
  },

  // 7. 北海鲲鹏巢·阴阳法阵谜题 (array)
  puz_kp_yinyang_array: {
    id: 'puz_kp_yinyang_array',
    mapId: 'kunpeng_nest',
    title: '鲲鹏遗殿·阴阳双鱼法阵',
    type: 'array',
    category: 'main',
    description:
      '鲲鹏残巢内门刻有一幅浩瀚的太古阴阳鱼阵图。纯阳金鹏符文与至阴黑鲲符文交错排布，须按「至阴蓄势 → 阳极化翼 → 阴阳合流」三步依次引动阵枢，方可推开遗殿石门。',
    clueNotes: [
      '【石门古语】“孤阴不生，独阳不长；先凝玄冰阴脉，再燃太阳金焰，终合太极阴阳鱼。”',
      '【试炼提醒】法阵解开后将直面守卫战影，请提前备足丹药与装备。',
    ],
    stages: [
      {
        prompt: '请按阴阳流转之序依次点亮三处法阵枢纽（共 3 步）：',
        mode: 'sequence',
        options: [
          { id: 'arr_yang', label: '太阳金鹏枢', detail: '炽盛纯阳，化翼凌空' },
          { id: 'arr_balance', label: '阴阳合流枢', detail: '黑金交融，太极归元' },
          { id: 'arr_yin', label: '太阴黑鲲枢', detail: '深沉至阴，蓄势渊底' },
        ],
        solution: ['arr_yin', 'arr_yang', 'arr_balance'],
      },
    ],
    hints: [
      '【一级方向提示】细读“先凝阴脉，再燃阳焰，终合太极”三句口诀。',
      '【二级规则提示】顺序为：太阴 → 太阳 → 阴阳合流。',
      '【三级具体解法】按顺序点选：太阴黑鲲枢 → 太阳金鹏枢 → 阴阳合流枢，提交破阵。',
    ],
    rewards: {
      copper: 120000,
      cultivationXp: 1600000,
      items: [{ itemId: 'item_kunpeng_feather', count: 2 }],
      plotFlags: ['flag_v1_kp_array_done'],
      perfectBonusCopper: 50000,
    },
    modId: 'perfect_zhetian',
  },

  // 8. 隐藏链第一环（石村）：焦柳夜雨·太古生机印 (multistage)
  puz_sv_hidden_willow_rain: {
    id: 'puz_sv_hidden_willow_rain',
    mapId: 'stone_village',
    title: '焦柳夜雨·太古生机印',
    type: 'multistage',
    category: 'hidden',
    description:
      '子夜时分，完成石村全部历练后携焦黑柳枝立于老柳树下，焦木表皮浮现两重尘封古印：一重考校雷劫涅槃之序，二重须辨识光雨汇流之窍。',
    clueNotes: [
      '【夜雨柳纹·上】“雷劫焚身成焦炭，寂灭藏生抽翠芽，光雨垂落润八荒。”',
      '【夜雨柳纹·下】“以焦黑柳枝为引，借荒血宝药之阳，方聚夜半光雨露晶。”',
    ],
    stages: [
      {
        prompt: '【第一阶段】请按古柳涅槃重生的先后脉络排列三道意象（共 3 步）：',
        mode: 'sequence',
        options: [
          { id: 'w_rain', label: '翠芒光雨润村', detail: '生机勃发，惠泽四方' },
          { id: 'w_thunder', label: '天雷焦木寂灭', detail: '雷劫加身，枯寂封形' },
          { id: 'w_sprout', label: '枯枝独抽嫩芽', detail: '死极生阳，微芒初现' },
        ],
        solution: ['w_thunder', 'w_sprout', 'w_rain'],
      },
      {
        prompt: '【第二阶段】请选择凝聚「古柳光雨露晶」的两项共鸣之物（共选 2 项）：',
        mode: 'combine',
        options: [
          { id: 'item_willow_twig', label: '焦黑柳枝·生机微芒', detail: '蕴含古柳本源气息' },
          { id: 'pill_wilderness_blood', label: '荒血锻体丹', detail: '澎湃气血引动灵韵' },
          { id: 'mat_ironheart_wood', label: '铁心箭木', detail: '普通硬木，无法承接太古生机' },
        ],
        solution: ['item_willow_twig', 'pill_wilderness_blood'],
      },
    ],
    hints: [
      '【一级方向提示】先雷劫枯焦，再抽嫩芽，终化光雨；共鸣之物取自古柳与荒血丹药。',
      '【二级规则提示】阶段1顺序：天雷→嫩芽→光雨；阶段2排除普通箭木。',
      '【三级具体解法】阶段1：天雷焦木寂灭→枯枝独抽嫩芽→翠芒光雨润村；阶段2：焦黑柳枝·生机微芒 + 荒血锻体丹。',
    ],
    rewards: {
      copper: 8000,
      cultivationXp: 35000,
      spiritStones: 30,
      items: [{ itemId: 'item_willow_dew_crystal', count: 1 }],
      plotFlags: ['flag_hidden_chain_1_willow'],
      perfectBonusCopper: 5000,
    },
    modId: 'perfect_zhetian',
  },

  // 9. 隐藏链第二环（大荒）：十凶残铭·断碑星位 (multistage)
  puz_gw_hidden_ten_fiends: {
    id: 'puz_gw_hidden_ten_fiends',
    mapId: 'great_wilderness',
    title: '十凶残铭·断碑星位',
    type: 'multistage',
    category: 'hidden',
    description:
      '以「古柳光雨露晶」拂去大荒断碑青苔，碑底显露两重远古禁制：须先辨明太古十凶残影所属疆域，再以真血与露晶共鸣剥离玉片。',
    clueNotes: [
      '【断碑隐铭】“柳露启封，血祭古碑；北冥游鲲，南荒栖凰，山海之外别有天。”',
      '【隐藏链指引】唯先完成石村「夜半焦柳光雨」获露晶，方可触动此碑第二环。',
    ],
    stages: [
      {
        prompt: '【第一阶段】请按断碑隐铭选出相互呼应的两道太古遗脉（共选 2 项）：',
        mode: 'combine',
        options: [
          { id: 'fiend_kun', label: '北冥鲲鹏遗脉', detail: '掌阴阳寒海之力' },
          { id: 'fiend_phoenix', label: '南荒真凰遗脉', detail: '涅槃不死真火' },
          { id: 'fiend_boar', label: '普通赤鳞野猪', detail: '寻常荒兽，非太古十凶' },
        ],
        solution: ['fiend_kun', 'fiend_phoenix'],
      },
      {
        prompt: '【第二阶段】请按“露晶启封 → 真血显纹 → 剥离玉片”顺序激发石碑（共 3 步）：',
        mode: 'sequence',
        options: [
          { id: 'step_shard', label: '神念剥离玉片', detail: '收摄残铭核心' },
          { id: 'step_dew', label: '古柳露晶启封', detail: '涤荡碑面岁月尘埃' },
          { id: 'step_blood', label: '太古真血显纹', detail: '以宝血唤醒残缺大道纹' },
        ],
        solution: ['step_dew', 'step_blood', 'step_shard'],
      },
    ],
    hints: [
      '【一级方向提示】第一阶选北冥鲲鹏与南荒真凰；第二阶按露晶→真血→玉片顺序操作。',
      '【二级规则提示】普通野猪非十凶；剥离玉片必定在最后一步。',
      '【三级具体解法】阶段1选「北冥鲲鹏遗脉」「南荒真凰遗脉」；阶段2按古柳露晶启封→太古真血显纹→神念剥离玉片。',
    ],
    rewards: {
      copper: 24000,
      cultivationXp: 95000,
      spiritStones: 45,
      items: [{ itemId: 'item_ancient_fiend_shard', count: 1 }],
      plotFlags: ['flag_hidden_chain_2_tablet'],
      perfectBonusCopper: 12000,
    },
    modId: 'perfect_zhetian',
  },

  // 10. 隐藏链第三环（百断山）：残破骨镜·三千道州投影 (multistage)
  puz_bd_hidden_mirror_echo: {
    id: 'puz_bd_hidden_mirror_echo',
    mapId: 'baiduan_mountain',
    title: '残破骨镜·三千道州投影',
    type: 'multistage',
    category: 'hidden',
    description:
      '持大荒十凶残铭玉片踏入百断深渊，半面裂纹骨镜骤然悬浮。需以仙金稳固镜框、按界域层次校准镜面，方能凝成「残破骨镜核心」。',
    clueNotes: [
      '【骨镜残语】“下界八域为基，虚神星海为桥，三千道州悬于九天之上。”',
      '【隐藏链指引】承接大荒隐秘古洞线索，直指北海羽库终极秘藏。',
    ],
    stages: [
      {
        prompt: '【第一阶段】请按“由下界至上界”的界域层次依次校准镜光（共 3 步）：',
        mode: 'sequence',
        options: [
          { id: 'realm_3000', label: '上界三千道州', detail: '浩瀚仙山悬空之域' },
          { id: 'realm_lower8', label: '下界八域荒州', detail: '石村与百断山所在之界' },
          { id: 'realm_bridge', label: '虚空界壁星桥', detail: '连接上下两界的通道' },
        ],
        solution: ['realm_lower8', 'realm_bridge', 'realm_3000'],
      },
      {
        prompt: '【第二阶段】请选择用来锁住骨镜残核的两项媒介（共选 2 项）：',
        mode: 'combine',
        options: [
          { id: 'item_ancient_fiend_shard', label: '十凶残铭玉片', detail: '大荒隐藏链所得信物' },
          { id: 'ore_immortal_gold', label: '九天仙金', detail: '稳固碎裂古镜之躯' },
          { id: 'wood_bamboo', label: '凡俗青竹', detail: '无法承载仙镜道韵' },
        ],
        solution: ['item_ancient_fiend_shard', 'ore_immortal_gold'],
      },
    ],
    hints: [
      '【一级方向提示】先下界八域，经星桥通往三千道州；媒介选择玉片与仙金。',
      '【二级规则提示】阶段1从下界起步；阶段2排除凡俗青竹。',
      '【三级具体解法】阶段1：下界八域荒州→虚空界壁星桥→上界三千道州；阶段2：十凶残铭玉片 + 九天仙金。',
    ],
    rewards: {
      copper: 80000,
      cultivationXp: 850000,
      spiritStones: 140,
      items: [{ itemId: 'item_bone_mirror_shard', count: 1 }],
      plotFlags: ['flag_hidden_chain_3_mirror'],
      perfectBonusCopper: 35000,
    },
    modId: 'perfect_zhetian',
  },

  // 11. 隐藏链第四环（北海·鲲鹏巢）：北海羽库·十凶真印 (multistage)
  puz_kp_hidden_vault_seal: {
    id: 'puz_kp_hidden_vault_seal',
    mapId: 'kunpeng_nest',
    title: '北海羽库·十凶真印',
    type: 'multistage',
    category: 'hidden',
    description:
      '三环信物齐聚，鲲鹏巢祭台后方的海盐石壁悄然退开，露出沉睡无尽岁月的太古羽库。需以残破骨镜核心照破虚妄，再按鲲鹏搏天之序启封羽匣。',
    clueNotes: [
      '【羽库封铭】“镜照太阴黑鲲，羽引太阳金鹏，四环圆满方得十凶遗珍。”',
      '【隐藏链终章】串联石村、大荒、百断山三处隐藏奇遇之终极回响。',
    ],
    stages: [
      {
        prompt: '【第一阶段】请按“镜破海雾 → 阴鲲蓄渊 → 阳鹏裂空”依次启印（共 3 步）：',
        mode: 'sequence',
        options: [
          { id: 'kp_peng', label: '阳鹏振翼裂空', detail: '纯阳法则破开石匣' },
          { id: 'kp_mirror', label: '骨镜核心照雾', detail: '显露隐藏羽库真门' },
          { id: 'kp_kun', label: '阴鲲沉渊蓄海', detail: '太阴水脉镇压海盐封印' },
        ],
        solution: ['kp_mirror', 'kp_kun', 'kp_peng'],
      },
      {
        prompt: '【第二阶段】请选出开启羽匣所需的两件核心信物（共选 2 项）：',
        mode: 'combine',
        options: [
          { id: 'item_bone_mirror_shard', label: '残破骨镜核心', detail: '第三环隐藏奇遇信物' },
          { id: 'item_kunpeng_feather', label: '鲲鹏残羽', detail: '同源太古神禽羽纹' },
          { id: 'mat_raw_meat', label: '野兽精肉', detail: '凡俗食材，无共鸣' },
        ],
        solution: ['item_bone_mirror_shard', 'item_kunpeng_feather'],
      },
    ],
    hints: [
      '【一级方向提示】先以骨镜照雾，再阴鲲、后阳鹏；信物取骨镜核心与鲲鹏残羽。',
      '【二级规则提示】阶段1骨镜最先；阶段2排除野兽精肉。',
      '【三级具体解法】阶段1：骨镜核心照雾→阴鲲沉渊蓄海→阳鹏振翼裂空；阶段2：残破骨镜核心 + 鲲鹏残羽。',
    ],
    rewards: {
      copper: 220000,
      cultivationXp: 3200000,
      spiritStones: 280,
      items: [
        { itemId: 'item_kunpeng_feather', count: 3 },
        { itemId: 'ore_immortal_gold', count: 4 },
      ],
      plotFlags: ['flag_hidden_chain_4_vault'],
      perfectBonusCopper: 80000,
    },
    modId: 'perfect_zhetian',
  },
  ...VOLUME2_PUZZLES,
  ...VOLUME3_EIGHT_REGIONS_PUZZLES,
  ...VOLUME4_PUZZLES,
  ...VOLUME5_PUZZLES,
  ...VOLUME6_PUZZLES,
  ...VOLUME7_PUZZLES,
  ...VOLUME8_PUZZLES,
  ...VOLUME9_PUZZLES,
  ...VOLUME10_PUZZLES,
  ...VOLUME11_PUZZLES,
  ...VOLUME12_PUZZLES,
};

export const EXPLORATION_NODES: ExplorationNodeDefinition[] = [
  // ===== 序章：赤焰山古迹异象 =====
  {
    id: 'node_v1_prologue_relic',
    mapId: 'crimson_mountain',
    title: '山崖裂隙·无名古铜残器',
    category: 'main',
    actionType: 'puzzle_trial',
    summary: '赤焰山背阴断崖下震出一枚斑驳古铜残器，需亲赴感应并破解天地灵机共鸣谜题。',
    narrative:
      '你在赤焰山灵脉震荡处拾起这枚非金非玉的古铜残器。它沉静微温，绝口不提任何纪元名号，却在夜雾起时隐约投映出一片陌生苍茫山林的虚影。',
    minRealmIndex: 13,
    puzzleId: 'puz_v1_relic_resonance',
    rewards: {
      copper: 1800,
      cultivationXp: 5000,
      plotFlags: ['flag_v1_prologue_discovered'],
    },
    modId: 'perfect_zhetian',
  },

  // ===== 石村（安全区：3主线 + 3支线 + 1隐藏 + 1可重复） =====
  {
    id: 'node_sv_chief_talk',
    mapId: 'stone_village',
    subAreaId: 'sv_hunter_yard',
    title: '拜访石云峰老族长',
    category: 'main',
    actionType: 'npc_dialogue',
    requireOnMap: true,
    targetNpcId: 'npc_shi_yunfeng',
    npcDialogue: {
      buttonLabel: '拜访老族长 · 问询大荒风土',
      speakerLine:
        '「远道而来的道友请喝一碗温热兽骨汤！村外十万大山凶兽横行，太古遗种时常出没。我们石村能在此立足千年，全仰仗村口那株焦黑老柳庇护，以及狩猎队日夜齐心守望。」',
      replyLine: '晚辈铭记族长教诲，这就去村口瞻仰古柳并熟悉石村防务。',
    },
    summary: '需先切换至【石村】地图，在世界舆图中找到并点击老族长【石云峰】完成拜访对话。',
    narrative:
      '老族长递来一碗温热的兽骨汤，指着村外连绵十万大山告诫你：此间山林常有太古遗种出没，唯有依仗村口古柳庇护与村民齐心狩猎方能立足。',
    requiredFlags: ['flag_v1_relic_resonance'],
    rewards: {
      copper: 2400,
      cultivationXp: 8000,
      items: [{ itemId: 'food_roast_meat', count: 5 }],
      plotFlags: ['flag_v1_met_chief'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_sv_willow_core',
    mapId: 'stone_village',
    subAreaId: 'sv_willow_square',
    title: '核心调查：村口焦黑老柳',
    category: 'main',
    actionType: 'npc_item_ritual',
    requireOnMap: true,
    targetNpcId: 'npc_charred_willow',
    requiredItems: [{ itemId: 'item_willow_incense', count: 1, consume: true }],
    npcDialogue: {
      buttonLabel: '燃香敬柳 · 触发古柳特殊感应',
      speakerLine:
        '你将清露祭香轻插于焦黑树根前，袅袅青烟升起之际，焦枯残枝尽头那缕翠绿嫩芽轻轻摇曳，一截蕴含无尽生机的焦黑柳枝悄然飘落掌心……',
      replyLine: '收好「焦黑柳枝·生机微芒」，敬谢古树庇护之恩。',
      grantItemBeforeComplete: {
        giverNpcId: 'npc_shi_yunfeng',
        giverButtonLabel: '请领「古柳祭香·清露」（调查焦黑老柳用）',
        giverDialogue:
          '「你想近距离查探老柳？切不可冒失惊扰祭灵！拿上这柱【古柳祭香·清露】，去村口焦黑老柳前燃香诚敬，兴许能得它赐下一缕机缘。」',
        itemId: 'item_willow_incense',
        count: 1,
      },
    },
    summary:
      '需先在【石村】与【石云峰】对话领取特殊道具「古柳祭香·清露」，再前往【焦黑老柳】处燃香触发特殊对话方可完成。',
    narrative:
      '老柳主干焦黑皲裂，仿佛早已枯死多年，却在残枝尽头抽出一缕翠绿嫩芽。微风拂过，一截掉落的焦黑柳枝落入你掌心——它的来历仍深藏迷雾，但那股浩瀚宁静的生机令你心神剧震。',
    requiredNodes: ['node_sv_chief_talk'],
    rewards: {
      copper: 3500,
      cultivationXp: 14000,
      items: [{ itemId: 'item_willow_twig', count: 1 }],
      plotFlags: ['flag_v1_willow_investigated'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_sv_gate_altar',
    mapId: 'stone_village',
    subAreaId: 'sv_altar_gate',
    title: '村南古祭坛·开启大荒古径',
    category: 'main',
    actionType: 'puzzle_trial',
    requireOnMap: true,
    summary: '前往石村南口古祭坛，破解三兽图腾石柱机关，辨明穿越瘴林步入大荒深处的安全路径。',
    narrative:
      '三尊石柱依次亮起古朴微光，祭坛脚下浮现一条隐蔽的石板猎道，直通大荒边缘。',
    requiredNodes: ['node_sv_willow_core'],
    puzzleId: 'puz_sv_altar_pillars',
    rewards: {
      copper: 4000,
      cultivationXp: 16000,
      plotFlags: ['flag_v1_shicun_complete'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_sv_side_shihao',
    mapId: 'stone_village',
    subAreaId: 'sv_hunter_yard',
    title: '支线：与少年石昊演武切磋',
    category: 'side',
    actionType: 'sparring_combat',
    targetNpcId: 'npc_young_shihao',
    requiredKills: { monsterId: 'sparring_young_shihao', count: 1 },
    summary:
      '前往【石村】找到【石昊（少年）】发起实战演武切磋（其肉身战力远超赤焰妖王十倍以上！），必须战斗胜利后方可完成本支线。',
    narrative:
      '历经苦战终于在演武场与这位天生神力的少年分出高下。少年拍了拍衣袖哈哈大笑，热情地将自己常去采药的岩缝画在兽皮上送给了你。',
    requiredNodes: ['node_sv_chief_talk'],
    rewards: {
      copper: 18000,
      cultivationXp: 85000,
      items: [{ itemId: 'herb_baiduan_elixir', count: 2 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_sv_side_hunter_prep',
    mapId: 'stone_village',
    subAreaId: 'sv_hunter_yard',
    title: '支线：协助石林虎整备猎具',
    category: 'side',
    actionType: 'gather_handin',
    requireOnMap: true,
    targetNpcId: 'npc_stone_hunter',
    suggestedSkillId: 'woodcutting',
    requiredItems: [
      { itemId: 'mat_ironheart_wood', count: 3, consume: true },
      { itemId: 'mat_obsidian_edge', count: 3, consume: true },
    ],
    npcDialogue: {
      buttonLabel: '交付「铁心箭木×3、黑曜石锋矿×3」整备猎具',
      speakerLine:
        '「好家伙，这批铁心箭木与黑曜石锋矿成色极佳！有了它们，弓臂与骨矛枪头又能扛住大荒独角狼的扑咬。这两根打磨好的太古凶兽骨你拿去防身！」',
      replyLine: '愿石村狩猎队平安归来！',
    },
    summary:
      '需通过【生活采集】伐木(Lv.15)获取「铁心箭木」×3、采矿(Lv.16)获取「黑曜石锋矿」×3，再回【石村】交付给【石林虎】。',
    narrative:
      '石林虎接过铁心箭木与黑曜石锋矿，拍着你的肩膀大笑，传授了辨认独角荒狼与赤鳞野猪踪迹的经验，并塞给你两根打磨好的太古凶兽骨。',
    requiredNodes: ['node_sv_chief_talk'],
    rewards: {
      copper: 6800,
      cultivationXp: 24000,
      items: [{ itemId: 'mat_wilderness_bone', count: 2 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_sv_side_bone_cauldron',
    mapId: 'stone_village',
    subAreaId: 'sv_willow_square',
    title: '支线：青铜药鼎洗礼观摩',
    category: 'side',
    actionType: 'timed_observation',
    requireOnMap: true,
    targetNpcId: 'npc_bronze_cauldron',
    observationDurationSec: 600,
    summary:
      '前往【石村】访问【青铜药鼎】开启洗礼观摩，静心体悟 10 分钟（受游戏倍速与离线结算推进）后自动完成任务。',
    narrative:
      '历经十分钟静心观摩，药鼎热气蒸腾，兽骨宝纹在汤液中隐约浮沉。你彻底领悟其中气血共鸣之妙，收获颇丰。',
    requiredNodes: ['node_sv_chief_talk'],
    rewards: {
      copper: 4800,
      cultivationXp: 26000,
      items: [{ itemId: 'pill_wilderness_blood', count: 1 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_sv_hidden_dew',
    mapId: 'stone_village',
    subAreaId: 'sv_willow_square',
    title: '隐藏奇遇：夜半焦柳光雨（隐藏链·一）',
    category: 'hidden',
    actionType: 'puzzle_trial',
    requireMapABComplete: true,
    requireOnMap: true,
    targetNpcId: 'npc_charred_willow',
    requiredItems: [
      { itemId: 'item_willow_twig', count: 1, consume: false },
      { itemId: 'pill_wilderness_blood', count: 2, consume: true },
    ],
    puzzleId: 'puz_sv_hidden_willow_rain',
    summary:
      '【石村全 A/B 探索完成后显现】携「焦黑柳枝·生机微芒」与「荒血锻体丹」×2 在石村老柳下破解双阶古印，凝成开启大荒隐藏链的「古柳光雨露晶」。',
    narrative:
      '万籁俱寂之时，嫩绿柳条轻轻一颤，点点细雨般的荧光融入你丹田经脉并凝出一枚「古柳光雨露晶」——它正隐隐与大荒深处某块古碑遥相呼应。',
    requiredNodes: ['node_sv_willow_core'],
    rewards: {
      copper: 12000,
      spiritStones: 35,
      cultivationXp: 56000,
      plotFlags: ['flag_v1_willow_dew_seen', 'flag_hidden_chain_1_willow'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_sv_repeat_patrol',
    mapId: 'stone_village',
    subAreaId: 'sv_altar_gate',
    title: '日常巡村·协助守卫石墙',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    requiredKills: { monsterId: 'sv_border_wolf', count: 5 },
    cooldownSec: 1800,
    summary:
      '接取巡村任务后前往石村外墙击杀 5 只「村外流窜荒狼」方可交付领奖，每次完成后进入 30 分钟冷却。',
    narrative: '你随石林虎巡查村外石墙一圈，亲手斩退五头流窜荒狼，换得村中犒赏。',
    requiredNodes: ['node_sv_chief_talk'],
    repeatable: true,
    rewards: {
      copper: 3200,
      cultivationXp: 12000,
      items: [{ itemId: 'mat_wilderness_pelt', count: 1 }],
    },
    modId: 'perfect_zhetian',
  },

  // ===== 大荒（冒险区：5主线 + 3支线 + 2隐藏 + 1可重复） =====
  {
    id: 'node_gw_enter_trail',
    mapId: 'great_wilderness',
    subAreaId: 'gw_outer_woods',
    title: '踏入大荒·勘察兽踪古道',
    category: 'main',
    actionType: 'combat_clear',
    requiredKills: { monsterId: 'wilderness_horn_wolf', count: 3 },
    summary: '沿石村古径进入大荒外林，击败 3 只「大荒独角荒狼」清出安全勘察营地。',
    narrative:
      '古木遮天蔽日，驱散外林独角荒狼后，你记下水源与高崖方位，正式展开大荒探索。',
    requiredFlags: ['flag_v1_shicun_complete'],
    rewards: {
      copper: 6000,
      cultivationXp: 24000,
      items: [{ itemId: 'mat_wilderness_bone', count: 1 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_hunt_camp',
    mapId: 'great_wilderness',
    subAreaId: 'gw_outer_woods',
    title: '清理外围兽群·检验荒野战力',
    category: 'main',
    actionType: 'combat_clear',
    summary: '在大荒外林击败至少 3 只「大荒赤鳞野猪」，磨砺实战并收集凶兽骨材。',
    narrative: '经历数场酣战，你逐渐适应大荒凶兽的狂暴搏杀方式，骨血与灵气更加凝练。',
    requiredNodes: ['node_gw_enter_trail'],
    requiredKills: { monsterId: 'wilderness_scaled_boar', count: 3 },
    rewards: {
      copper: 8500,
      cultivationXp: 36000,
      items: [{ itemId: 'mat_wilderness_pelt', count: 2 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_ancient_stele',
    mapId: 'great_wilderness',
    subAreaId: 'gw_stele_ridge',
    title: '荒古残碑·破译百断山方位',
    category: 'main',
    actionType: 'puzzle_trial',
    summary: '登上残碑岭，还原四段错乱兽纹铭文并拓下完整拓片。',
    narrative: '石碑经风霜剥蚀却灵韵未绝，还原断句的刹那，百断山开启的方位在拓片上熠熠生辉。',
    requiredNodes: ['node_gw_enter_trail'],
    puzzleId: 'puz_gw_ancient_stele',
    rewards: {
      copper: 12000,
      cultivationXp: 48000,
      plotFlags: ['flag_v1_stele_decoded'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_baiduan_key',
    mapId: 'great_wilderness',
    subAreaId: 'gw_stele_ridge',
    title: '残碑石台·合铸百断古令',
    category: 'main',
    actionType: 'puzzle_trial',
    summary: '结合残碑拓片与太古凶兽骨，于古石台上凝铸开启百断山的秘境石令。',
    narrative: '拓片古纹渗入凶兽骨髓，化作一枚沉重温热的百断古令，隐隐指向远方裂峰。',
    requiredNodes: ['node_gw_ancient_stele'],
    puzzleId: 'puz_gw_baiduan_key',
    rewards: {
      copper: 14000,
      cultivationXp: 58000,
      plotFlags: ['flag_v1_baiduan_key_forged'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_sovereign_trial',
    mapId: 'great_wilderness',
    subAreaId: 'gw_sovereign_crag',
    title: '裂空悬崖·击败大荒区域首领',
    category: 'main',
    actionType: 'combat_clear',
    summary: '击败大荒霸主「裂空魔禽 / 裂空妖尊」，证明足以踏入百断山秘境的实力。',
    narrative: '区域首领伏诛，断崖云雾尽散，百断山秘境入口已在前方山脉深处浮现。',
    requiredNodes: ['node_gw_baiduan_key'],
    requiredKills: { monsterId: 'void_spirit_sovereign', count: 1 },
    rewards: {
      copper: 24000,
      spiritStones: 45,
      cultivationXp: 110000,
      plotFlags: ['flag_v1_baiduan_qualified'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_side_herb_valley',
    mapId: 'great_wilderness',
    subAreaId: 'gw_outer_woods',
    title: '支线：少年指引的赤血药谷',
    category: 'side',
    actionType: 'gather_handin',
    requireOnMap: true,
    targetNpcId: 'npc_gw_herb_elder',
    suggestedSkillId: 'herbalism',
    requiredItems: [{ itemId: 'herb_baiduan_elixir', count: 3, consume: true }],
    npcDialogue: {
      buttonLabel: '向药谷隐老交付赤血宝药',
      speakerLine: '难得有人循着少年画的兽皮路线寻来！这三株赤血宝药火气内敛，老夫替你将药引洒入泉眼，这二枚荒血锻体丹便赠予你！',
      replyLine: '多谢前辈相助，药谷灵泉果真玄妙。',
    },
    summary: '通过生活采集（采药 Lv.24）或大荒历练集齐「赤血宝药」×3，前往大荒交付给【药谷隐老】完成药谷灵脉勘定。',
    narrative: '藏在瀑布水帘后的小谷灵气氤氲，药谷隐老接过赤血宝药炼成药引洒入泉眼，回赠你丰厚宝丹与修为。',
    requiredNodes: ['node_gw_enter_trail'],
    rewards: {
      copper: 12000,
      cultivationXp: 48000,
      items: [{ itemId: 'pill_wilderness_blood', count: 2 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_side_lion_nest',
    mapId: 'great_wilderness',
    subAreaId: 'gw_stele_ridge',
    title: '支线：清剿金鬃古狮领地',
    category: 'side',
    actionType: 'combat_clear',
    summary: '击败残碑岭外游荡的精英遗种「金鬃太古狮」×2，守护石村猎路安全。',
    narrative: '金鬃古狮败退，留下数枚珍稀兽骨与真血精华。',
    requiredNodes: ['node_gw_enter_trail'],
    requiredKills: { monsterId: 'wilderness_golden_lion', count: 2 },
    rewards: {
      copper: 18000,
      cultivationXp: 78000,
      items: [{ itemId: 'mat_primordial_blood', count: 2 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_side_hunter_signal',
    mapId: 'great_wilderness',
    subAreaId: 'gw_outer_woods',
    title: '支线：设立大荒烽烟路标',
    category: 'side',
    actionType: 'timed_observation',
    requireOnMap: true,
    observationDurationSec: 300,
    requiredItems: [{ itemId: 'mat_ironheart_wood', count: 2, consume: true }],
    suggestedSkillId: 'woodcutting',
    summary: '携带「铁心箭木」×2 亲赴大荒高岩刻录石村猎队暗记，耗时 5 分钟后自动完成设立。',
    narrative: '五分钟后三处烽烟路标全部铭刻完毕，日后进出大荒便再无迷途之忧。',
    requiredNodes: ['node_gw_enter_trail'],
    rewards: {
      copper: 11000,
      cultivationXp: 42000,
      items: [{ itemId: 'pill_wilderness_blood', count: 1 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_hidden_ancient_tablet',
    mapId: 'great_wilderness',
    subAreaId: 'gw_stele_ridge',
    title: '隐藏事件：苔藓下的远古断碑（隐藏链·二）',
    category: 'hidden',
    actionType: 'puzzle_trial',
    requireMapABComplete: true,
    requiredHiddenChainNodeId: 'node_sv_hidden_dew',
    requiredKills: { monsterId: 'wilderness_flood_dragon', count: 2 },
    requiredItems: [
      { itemId: 'item_willow_dew_crystal', count: 1, consume: false },
      { itemId: 'mat_primordial_blood', count: 3, consume: true },
    ],
    puzzleId: 'puz_gw_hidden_ten_fiends',
    summary:
      '【大荒全 A/B + 石村隐藏链一完成后显现】击败赤鳞大蛟×2 并携「古柳光雨露晶」与「太古真血」×3 破解断碑双阶星位。',
    narrative:
      '碑面仅余“十凶遗脉……北海潮汐”寥寥数语，随玉片剥离，大荒崖底的另一处隐秘古洞也随之震动开启。',
    requiredNodes: ['node_gw_ancient_stele'],
    rewards: {
      copper: 28000,
      spiritStones: 50,
      cultivationXp: 120000,
      plotFlags: ['flag_v1_hidden_tablet_found', 'flag_hidden_chain_2_tablet'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_hidden_cave',
    mapId: 'great_wilderness',
    subAreaId: 'gw_sovereign_crag',
    title: '隐藏事件：裂空崖底隐秘古洞（隐藏链·二续）',
    category: 'hidden',
    actionType: 'timed_observation',
    requireMapABComplete: true,
    requiredHiddenChainNodeId: 'node_gw_hidden_ancient_tablet',
    requireOnMap: true,
    requiredKills: { monsterId: 'void_spirit_sovereign', count: 2 },
    observationDurationSec: 300,
    summary:
      '【大荒全 A/B + 远古断碑完成后显现】再斩裂空妖尊（累计2次）并深入崖底古洞耗费 5 分钟破禁查探，解锁通往百断山隐藏链的线索。',
    narrative: '洞中枯骨早已化灰，唯余一只石匣完好无损，内藏灵玉宝药与指向百断深渊骨镜的密语。',
    requiredNodes: ['node_gw_hidden_ancient_tablet'],
    rewards: {
      copper: 35000,
      spiritStones: 60,
      cultivationXp: 150000,
      items: [
        { itemId: 'ore_spirit_jade', count: 3 },
        { itemId: 'herb_baiduan_elixir', count: 2 },
      ],
      plotFlags: ['flag_hidden_chain_2b_cave'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_gw_repeat_forage',
    mapId: 'great_wilderness',
    subAreaId: 'gw_outer_woods',
    title: '大荒寻宝·重复搜掠兽骨灵草',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    requiredKills: { monsterId: 'wilderness_iron_ape', count: 5 },
    cooldownSec: 2700,
    summary:
      '接取任务后前往大荒击杀 5 只「太古铁臂猿」即可交付领奖，每次完成后进入 45 分钟冷却。',
    narrative: '你击退铁臂猿群并搜掠其巢穴兽骨与灵草，满载而归。',
    requiredNodes: ['node_gw_enter_trail'],
    repeatable: true,
    rewards: {
      copper: 8500,
      cultivationXp: 32000,
      items: [{ itemId: 'mat_wilderness_bone', count: 2 }],
    },
    modId: 'perfect_zhetian',
  },

  // ===== 百断山（秘境探索区：5核心主线 + 1支线 + 1隐藏 + 1可重复） =====
  {
    id: 'node_bd_entry_gate',
    mapId: 'baiduan_mountain',
    subAreaId: 'bd_outer_gate',
    title: '执令入界·初抵百断山',
    category: 'main',
    actionType: 'combat_clear',
    requiredKills: { monsterId: 'baiduan_silver_roc', count: 3 },
    summary: '以百断古令步入秘境后，击退外围 3 只「百断银翼鸾」稳固立足点。',
    narrative: '千峰如被神剑齐腰斩断，击退外围银翼鸾后，远方诸多年轻天才争锋的轰鸣愈发清晰。',
    requiredFlags: ['flag_v1_baiduan_qualified'],
    rewards: {
      copper: 30000,
      cultivationXp: 240000,
      items: [{ itemId: 'herb_baiduan_elixir', count: 2 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_bd_genius_trial',
    mapId: 'baiduan_mountain',
    subAreaId: 'bd_outer_gate',
    title: '百断古擂·下界天才试炼',
    category: 'main',
    actionType: 'combat_clear',
    requiredKills: { monsterId: 'baiduan_ancient_beast', count: 2 },
    summary: '在百断古擂外围镇压 2 头「古山紫金狻猊」异兽，赢得深层探索资格。',
    narrative: '古擂符文流转，你连斩两头紫金狻猊，以硬实力赢得古擂认可。',
    requiredNodes: ['node_bd_entry_gate'],
    rewards: {
      copper: 42000,
      spiritStones: 60,
      cultivationXp: 360000,
      plotFlags: ['flag_v1_bd_genius_passed'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_bd_puzzle_five_elements',
    mapId: 'baiduan_mountain',
    subAreaId: 'bd_seal_ruins',
    title: '古印废墟·破解五行双阶阵',
    category: 'main',
    actionType: 'puzzle_trial',
    summary: '破解百断山第一座多阶段谜题「百断五行古印」，打开核心药园通路。',
    narrative: '两重五行石印次第归寂，通往秘境深处的断崖石桥缓缓升起。',
    requiredNodes: ['node_bd_entry_gate'],
    puzzleId: 'puz_bd_five_elements_seal',
    rewards: {
      copper: 48000,
      cultivationXp: 440000,
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_bd_puzzle_stele_align',
    mapId: 'baiduan_mountain',
    subAreaId: 'bd_seal_ruins',
    title: '断崖星台·双阶星碑归位',
    category: 'main',
    actionType: 'puzzle_trial',
    summary: '破解百断山第二座多阶段谜题「百断星碑归位」，定位北海古巢星图。',
    narrative: '北冥双星与鲲鹏石轮共鸣，断崖深渊中传来古老守殿兽王的低沉咆哮。',
    requiredNodes: ['node_bd_puzzle_five_elements'],
    puzzleId: 'puz_bd_ancient_stele_align',
    rewards: {
      copper: 56000,
      cultivationXp: 560000,
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_bd_boss_clear',
    mapId: 'baiduan_mountain',
    subAreaId: 'bd_inner_abyss',
    title: '秘境通关·击败百断古猿王',
    category: 'main',
    actionType: 'combat_clear',
    summary: '击败百断山秘境核心首领「百断古猿王」，取得秘境通关宝物「北海古图残卷」。',
    narrative:
      '随着百断古猿王轰然倒下，深渊古匣应声开启——一卷绘有北海怒涛与沉浮石巢的兽皮古图落入你手中！',
    requiredNodes: ['node_bd_genius_trial', 'node_bd_puzzle_stele_align'],
    requiredKills: { monsterId: 'baiduan_stone_ape', count: 1 },
    rewards: {
      copper: 120000,
      spiritStones: 180,
      cultivationXp: 1500000,
      items: [{ itemId: 'item_northsea_chart', count: 1 }],
      plotFlags: ['flag_v1_northsea_chart'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_bd_side_medicine_garden',
    mapId: 'baiduan_mountain',
    subAreaId: 'bd_outer_gate',
    title: '支线：分神药园遗株',
    category: 'side',
    actionType: 'gather_handin',
    suggestedSkillId: 'herbalism',
    requiredItems: [{ itemId: 'herb_baiduan_elixir', count: 4, consume: true }],
    summary: '筹集「赤血宝药」×4 滋养残破药田，唤醒深埋石缝的不死药碎叶。',
    narrative: '以四株赤血宝药为引，废墟药田灵光一闪，两片珍稀不死药碎叶破土而出。',
    requiredNodes: ['node_bd_entry_gate'],
    rewards: {
      copper: 45000,
      cultivationXp: 380000,
      items: [{ itemId: 'herb_immortal_medicine', count: 2 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_bd_hidden_bone_mirror',
    mapId: 'baiduan_mountain',
    subAreaId: 'bd_inner_abyss',
    title: '隐藏奇遇：残破骨镜残影（隐藏链·三）',
    category: 'hidden',
    actionType: 'puzzle_trial',
    requireMapABComplete: true,
    requiredHiddenChainNodeId: 'node_gw_hidden_cave',
    requiredKills: { monsterId: 'kunpeng_remnant', count: 2 },
    requiredItems: [
      { itemId: 'item_ancient_fiend_shard', count: 1, consume: false },
      { itemId: 'ore_immortal_gold', count: 3, consume: true },
    ],
    puzzleId: 'puz_bd_hidden_mirror_echo',
    summary:
      '【百断山全 A/B + 大荒隐藏链二完成后显现】击败玄冥妖皇残魂×2、携「十凶残铭玉片」与「九天仙金」×3 破解骨镜双阶禁制。',
    narrative: '镜中浮现万千仙山悬空之景，凝成一枚「残破骨镜核心」，指向北海羽库的终极隐藏秘藏。',
    requiredNodes: ['node_bd_puzzle_stele_align'],
    rewards: {
      copper: 95000,
      spiritStones: 160,
      cultivationXp: 1100000,
      plotFlags: ['flag_v1_upper_realm_glimpse', 'flag_hidden_chain_3_mirror'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_bd_repeat_encounter',
    mapId: 'baiduan_mountain',
    subAreaId: 'bd_outer_gate',
    title: '秘境机缘巡游（可重复）',
    category: 'repeatable',
    actionType: 'repeatable_patrol',
    requiredKills: { monsterId: 'baiduan_silver_roc', count: 6 },
    cooldownSec: 3600,
    summary:
      '接取秘境巡游后在百断山击败 6 只「百断银翼鸾」即可领奖，每次完成后进入 60 分钟冷却。',
    narrative: '你驱散药谷盘旋的银翼鸾群，搜掠到数株宝药与灵石。',
    requiredNodes: ['node_bd_entry_gate'],
    repeatable: true,
    rewards: {
      copper: 35000,
      cultivationXp: 240000,
      items: [{ itemId: 'herb_baiduan_elixir', count: 2 }],
    },
    modId: 'perfect_zhetian',
  },

  // ===== 北海·鲲鹏巢（历史试炼区：4核心主线 + 1隐藏） =====
  {
    id: 'node_kp_northsea_entry',
    mapId: 'kunpeng_nest',
    subAreaId: 'kp_northsea_gate',
    title: '北海入口·循图破浪',
    category: 'main',
    actionType: 'combat_clear',
    requiredKills: { monsterId: 'kunpeng_sea_serpent', count: 3 },
    summary: '依据北海古图踏入冰渊外廊，斩杀 3 条「北海玄冰海蛇」开辟登巢之路。',
    narrative: '黑浪排空，斩退玄冰海蛇群后，庞大无朋的太古石巢完整展现在眼前。',
    requiredFlags: ['flag_v1_northsea_chart'],
    rewards: {
      copper: 60000,
      cultivationXp: 850000,
      items: [{ itemId: 'item_kunpeng_feather', count: 1 }],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_kp_ruins_survey',
    mapId: 'kunpeng_nest',
    subAreaId: 'kp_yinyang_hall',
    title: '鲲鹏遗迹·参悟外殿残壁',
    category: 'main',
    actionType: 'timed_observation',
    requireOnMap: true,
    requiredKills: { monsterId: 'kunpeng_rune_warden', count: 1 },
    observationDurationSec: 300,
    summary:
      '先击败 1 名「阴阳石阵守卫」，再亲赴鲲鹏巢外殿静心参悟太古壁画 5 分钟（到期自动完成）。',
    narrative: '五分钟潜心参悟后，鲲鹏击水三千里的阴阳流转真意尽数印入脑海，法阵脉络清晰可见。',
    requiredNodes: ['node_kp_northsea_entry'],
    rewards: {
      copper: 75000,
      cultivationXp: 1100000,
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_kp_yinyang_puzzle',
    mapId: 'kunpeng_nest',
    subAreaId: 'kp_yinyang_hall',
    title: '阴阳法阵·开启内殿石门',
    category: 'main',
    actionType: 'puzzle_trial',
    summary: '按太阴→太阳→阴阳合流之序激活法阵，推开鲲鹏残巢祭台之门。',
    narrative: '黑金双鱼徐徐旋转合一，沉重石门轰然洞开，内殿试炼守卫战影随之苏醒。',
    requiredNodes: ['node_kp_ruins_survey'],
    puzzleId: 'puz_kp_yinyang_array',
    rewards: {
      copper: 110000,
      cultivationXp: 1500000,
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_kp_guardian_clear',
    mapId: 'kunpeng_nest',
    subAreaId: 'kp_inner_sanctum',
    title: '守卫战终试·获赐鲲鹏初步传承资格',
    category: 'main',
    actionType: 'combat_clear',
    summary: '击败「鲲鹏巢守卫战影」，获赐鲲鹏残纹玉简并奠定后续完整传承资格。',
    narrative:
      '守卫战影散作万点黑金流光，凝成一枚「鲲鹏残纹玉简」飞入你眉心。你已正式通过初审、获得鲲鹏传承初步资格——待日后修为臻至合体境并凑齐更多古史线索，方能领悟完整十凶宝术！',
    requiredNodes: ['node_kp_yinyang_puzzle'],
    requiredKills: { monsterId: 'kunpeng_trial_avatar', count: 1 },
    rewards: {
      copper: 280000,
      spiritStones: 350,
      cultivationXp: 4800000,
      items: [{ itemId: 'item_kunpeng_jade_slip', count: 1 }],
      plotFlags: ['flag_v1_kunpeng_qualified'],
    },
    modId: 'perfect_zhetian',
  },
  {
    id: 'node_kp_hidden_feather_vault',
    mapId: 'kunpeng_nest',
    subAreaId: 'kp_inner_sanctum',
    title: '隐藏遗珍：残巢羽库秘藏（隐藏链·终）',
    category: 'hidden',
    actionType: 'puzzle_trial',
    requireMapABComplete: true,
    requiredHiddenChainNodeId: 'node_bd_hidden_bone_mirror',
    requiredKills: { monsterId: 'kunpeng_trial_avatar', count: 2 },
    requiredItems: [
      { itemId: 'item_bone_mirror_shard', count: 1, consume: false },
      { itemId: 'item_kunpeng_feather', count: 4, consume: true },
    ],
    puzzleId: 'puz_kp_hidden_vault_seal',
    summary:
      '【鲲鹏巢全 A/B + 百断山隐藏链三完成后显现】再斩守卫战影（累计2次）、携「残破骨镜核心」与「鲲鹏残羽」×4 破解十凶真印，启封最终羽库！',
    narrative: '羽匣内静卧数根完整度极高的鲲鹏残羽与九天仙金，四环隐藏古史终于合璧圆满。',
    requiredNodes: ['node_kp_yinyang_puzzle'],
    rewards: {
      copper: 260000,
      spiritStones: 320,
      cultivationXp: 4200000,
      items: [
        { itemId: 'item_kunpeng_feather', count: 3 },
        { itemId: 'ore_immortal_gold', count: 4 },
      ],
      plotFlags: ['flag_hidden_chain_4_vault'],
    },
    modId: 'perfect_zhetian',
  },
  ...VOLUME2_EXPLORATION_NODES,
  ...VOLUME3_EIGHT_REGIONS_NODES,
  ...VOLUME4_NODES,
  ...VOLUME5_NODES,
  ...VOLUME6_NODES,
  ...VOLUME7_NODES,
  ...VOLUME8_NODES,
  ...VOLUME9_NODES,
  ...VOLUME10_NODES,
  ...VOLUME11_NODES,
  ...VOLUME12_NODES,
];

export const EXPLORATION_NODE_MAP: Record<string, ExplorationNodeDefinition> = Object.fromEntries(
  EXPLORATION_NODES.map((n) => [n.id, n]),
);

export function getMapExplorationNodes(mapId: string): ExplorationNodeDefinition[] {
  return EXPLORATION_NODES.filter((n) => n.mapId === mapId);
}

export function getMapPuzzles(mapId: string): PuzzleDefinition[] {
  return Object.values(EXPLORATION_PUZZLES).filter((p) => p.mapId === mapId);
}
