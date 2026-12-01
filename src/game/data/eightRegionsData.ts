import {
  CraftingRecipe,
  ElementType,
  ExplorationNodeDefinition,
  GatheringAction,
  HistoricalClueDefinition,
  ItemDefinition,
  MapDefinition,
  MonsterDefinition,
  NpcDefinition,
  PuzzleDefinition,
  QuestDefinition,
  SkillId,
} from '../types';

/**
 * Volume 3 — 下界八域独立区域数据库 (Lower Realm Eight Regions).
 *
 * Authentic Lower Realm Eight Regions progression chain:
 *   1. 荒域 (region_huang) — 古荒石林与太古遗脉
 *   2. 火域 (region_huo)   — 火桑炎原与火山灵脉
 *   3. 石域 (region_shi)   — 皇都古脉与青铜巨鼎
 *   4. 沧域 (region_cang)  — 沧溟古海与镇海潮渊
 *   5. 青域 (region_qing)  — 青木古林与万年药渊
 *   6. 雷域 (region_lei)   — 紫霄雷渊与劫雷古峡
 *   7. 魔域 (region_mo)    — 幽冥魔土与古战残渊
 *   8. 玄域 (region_xuan)  — 太玄古墟与下界天门
 *
 * Every single region contains:
 * - Safe Hub + Adventure Wilds + Secret Realm sub-areas
 * - 2 NPCs (guide + lore keeper)
 * - Normal monster + Archaic Ferocious Beast (太古遗种) elite + 1 Regional Core Boss
 * - 5 Main exploration nodes + 3 Side exploration nodes (original side stories tagged `isOriginalExtension: true`)
 *   + 2 Hidden events + 2 distinct Puzzles + 1 Unique Special Resource (with gathering + workshop crafting)
 *   + 1 Historical/Character Clue + 1 Main Quest + 1 Side Quest.
 *
 * Strictly Mod-scoped (`modId: 'perfect_zhetian'`) with zero endgame spoilers!
 */

export const VOLUME3_EIGHT_REGIONS_CHAIN: string[] = [
  'region_huang',
  'region_huo',
  'region_shi',
  'region_cang',
  'region_qing',
  'region_lei',
  'region_mo',
  'region_xuan',
];

interface RegionBlueprint {
  id: string;
  order: number;
  shortName: string;
  mapName: string;
  theme: string;
  element: ElementType;
  realmIndex: number;
  dangerLevel: number;
  recommendedPower: number;
  prereqMapId: string;
  prereqFlag: string;
  clearFlag: string;
  description: string;
  flavorText: string;
  safeSubName: string;
  advSubName: string;
  secretSubName: string;
  guideNpc: { id: string; name: string; role: string; greeting: string };
  keeperNpc: { id: string; name: string; role: string; greeting: string };
  resource: {
    itemId: string;
    name: string;
    desc: string;
    gatherId: string;
    gatherSkill: SkillId;
    gatherReqLv: number;
    gatherName: string;
    craftId: string;
    craftOutputId: string;
    craftOutputName: string;
    craftSlot: 'helmet' | 'earring' | 'eyewear' | 'gloves' | 'belt' | 'bottom' | 'medal' | 'cloak';
    craftDesc: string;
  };
  normalMob: { id: string; name: string; desc: string; level: number; hp: number; atk: number; def: number; speed: number; dodge: number };
  eliteMob: { id: string; name: string; desc: string; level: number; hp: number; atk: number; def: number; speed: number; dodge: number };
  bossMob: { id: string; name: string; title: string; desc: string; level: number; hp: number; atk: number; def: number; speed: number; dodge: number };
  clue: {
    id: string;
    title: string;
    shortHint: string;
    discoveryText: string;
    relatedCharacterIds: string[];
  };
  puzzle1: {
    id: string;
    title: string;
    type: PuzzleDefinition['type'];
    prompt: string;
    options: { id: string; label: string; detail: string }[];
    solution: string[];
    hints: [string, string, string];
  };
  puzzle2: {
    id: string;
    title: string;
    type: PuzzleDefinition['type'];
    prompt: string;
    options: { id: string; label: string; detail: string }[];
    solution: string[];
    hints: [string, string, string];
  };
  mainTitles: [string, string, string, string, string];
  sideTitles: [string, string, string];
  hiddenTitles: [string, string];
  mainQuestTitle: string;
  sideQuestTitle: string;
}

const REGION_BLUEPRINTS: RegionBlueprint[] = [
  {
    id: 'region_huang',
    order: 1,
    shortName: '荒域',
    mapName: '下界八域·荒域古境',
    theme: '蛮荒古碑 · 太古遗种栖地',
    element: 'earth',
    realmIndex: 19,
    dangerLevel: 19,
    recommendedPower: 280000,
    prereqMapId: 'kunpeng_trial_sanctum',
    prereqFlag: 'flag_v2_kunpeng_trial_cleared',
    clearFlag: 'flag_r3_huang_cleared',
    description: '下界八域中最辽阔苍莽的古域，补天阁旧址、武王府外疆与无数太古山脉绵延千里。',
    flavorText: '荒域虽被上界视作灵气稀薄之地，却孕育出令八域震动的少年奇才与太古遗脉。',
    safeSubName: '荒域·补天古驿（安全区）',
    advSubName: '荒域·苍莽古林（冒险区）',
    secretSubName: '荒域·古碑残渊（秘境区）',
    guideNpc: {
      id: 'npc_r3_huang_guide',
      name: '荒域行脚长老·石苍',
      role: '荒域古驿向导',
      greeting: '你能自北海鲲鹏巢安然归来，已具备行走下界八域的资格。荒域乃八域起点，切记步步探查古碑与遗种动向。',
    },
    keeperNpc: {
      id: 'npc_r3_huang_keeper',
      name: '补天阁遗碑守史',
      role: '荒域秘史守卫',
      greeting: '荒域石碑曾刻下数位少年天骄的早年足迹，重瞳与至尊骨的传闻便自此蔓延至火域与石域。',
    },
    resource: {
      itemId: 'mat_r3_huang_bone_jade',
      name: '荒域太古骨玉',
      desc: '荒域古碑山脉深处析出的温润骨玉，蕴含原始兽纹，乃荒域独有炼器灵材。',
      gatherId: 'gather_r3_huang_bone_jade',
      gatherSkill: 'mining',
      gatherReqLv: 48,
      gatherName: '开采荒域太古骨玉',
      craftId: 'craft_r3_huang_helmet',
      craftOutputId: 'eq_r3_huang_bone_helmet',
      craftOutputName: '荒域古骨战盔',
      craftSlot: 'helmet',
      craftDesc: '以荒域太古骨玉与仙金淬炼的八域专属战盔，稳固元神。',
    },
    normalMob: {
      id: 'mob_r3_huang_wolf',
      name: '荒域赤瞳古狼',
      desc: '徘徊于苍莽古林的凶悍荒狼，嗅觉灵敏且群起而攻。',
      level: 138,
      hp: 2100000,
      atk: 64000,
      def: 35000,
      speed: 1.06,
      dodge: 0.14,
    },
    eliteMob: {
      id: 'mob_r3_huang_suanni',
      name: '太古遗种·荒域金电狻猊',
      desc: '身负太古狻猊血脉的荒域精英遗种，雷电绕鬃，咆哮裂石。',
      level: 142,
      hp: 3100000,
      atk: 88000,
      def: 49000,
      speed: 1.08,
      dodge: 0.15,
    },
    bossMob: {
      id: 'boss_r3_huang_lord',
      name: '荒域古尊·裂山神猿',
      title: '荒域核心首领 · 太古遗种王者',
      desc: '盘踞荒域古碑残渊的纯血神猿霸主，掌碎群峰，击败它方可打通前往火域的古传送阵。',
      level: 146,
      hp: 4200000,
      atk: 118000,
      def: 65000,
      speed: 1.1,
      dodge: 0.16,
    },
    clue: {
      id: 'clue_r3_huang_genius_trace',
      title: '荒域古驿：双星初锋传闻',
      shortHint: '荒域补天古驿的石柱上，留着关于荒域少年石昊与重瞳者石毅早年各自破境的模糊记载。',
      discoveryText: '古驿茶客谈起荒域近年最耀眼的两位少年：一人自偏僻石村走出却在虚神界屡破石碑纪录；另一人生来重瞳，被视作上古圣人气象。两人尚未正面决战，风云却已席卷八域。',
      relatedCharacterIds: ['char_shi_hao', 'char_shi_yi'],
    },
    puzzle1: {
      id: 'puz_r3_huang_stele',
      title: '荒域补天断碑铭文',
      type: 'stele',
      prompt: '补天古驿断碑上刻着荒域山川入域口诀：“北望北海鲲鹏影，南启____通火桑。”请选择正确的古域指向：',
      options: [
        { id: 'a', label: '火域赤桑古路', detail: '荒域南接火域火桑原' },
        { id: 'b', label: '无尽界海尽头', detail: '遥远上界之外的终极之地' },
        { id: 'c', label: '凡尘青溪竹林', detail: '早已远离的凡俗新手村' },
      ],
      solution: ['a'],
      hints: ['方向提示：荒域之后紧邻下界八域第二站。', '规则提示：口诀后半句明确提到了“火桑”。', '答案提示：选择【火域赤桑古路】。'],
    },
    puzzle2: {
      id: 'puz_r3_huang_array',
      title: '古碑残渊·太古兽纹阵',
      type: 'array',
      prompt: '启动荒域秘境古传送阵需依次点亮三枚荒域兽纹（土→金→火），请选出正确顺序：',
      options: [
        { id: 's1', label: '厚土稳基 → 庚金破障 → 离火启门', detail: '顺应相生破禁之序' },
        { id: 's2', label: '纯火硬冲 → 强毁石台', detail: '会触发残阵反噬' },
        { id: 's3', label: '闭目静坐 → 等待阵法自散', detail: '古阵永不自行消散' },
      ],
      solution: ['s1'],
      hints: ['方向提示：观察题干要求的“土→金→火”三步顺序。', '规则提示：先稳地基再破外障，最后点火启门。', '答案提示：选择【厚土稳基 → 庚金破障 → 离火启门】。'],
    },
    mainTitles: [
      '补天古驿·拜访荒域行脚长老',
      '苍莽古林·清剿赤瞳古狼群',
      '荒域断碑·破译八域南行铭文',
      '古碑残渊·解开太古兽纹古阵',
      '荒域终战·击败裂山神猿开启火域之路',
    ],
    sideTitles: [
      '[游戏原创扩展] 支线：荒域骨玉采集与驿站修缮',
      '[游戏原创扩展] 支线：猎杀金电狻猊守护商道',
      '[游戏原创扩展] 支线：拓印补天阁遗碑古史残章',
    ],
    hiddenTitles: [
      '隐藏奇遇：荒域雷击古坛的微弱共鸣',
      '隐藏事件：古猿巢穴深处的残缺重瞳碑影',
    ],
    mainQuestTitle: '八域首章：踏破荒域古境',
    sideQuestTitle: '[游戏原创扩展] 荒域骨玉补给委托',
  },
  {
    id: 'region_huo',
    order: 2,
    shortName: '火域',
    mapName: '下界八域·火域焚桑',
    theme: '火桑灵林 · 熔岩真炎脉',
    element: 'fire',
    realmIndex: 19,
    dangerLevel: 20,
    recommendedPower: 380000,
    prereqMapId: 'region_huang',
    prereqFlag: 'flag_r3_huang_cleared',
    clearFlag: 'flag_r3_huo_cleared',
    description: '漫山遍野盛开赤红火桑花的炽热古域，火国皇都遥立熔岩圣山之巅，火行大道最为鼎盛。',
    flavorText: '火桑花落如绯雨，绯衣少女曾于此地凝望远方，而火山深渊中亦有纯血朱雀遗种栖息。',
    safeSubName: '火域·火桑古镇（安全区）',
    advSubName: '火域·赤焰熔原（冒险区）',
    secretSubName: '火域·朱雀炎窟（秘境区）',
    guideNpc: {
      id: 'npc_r3_huo_guide',
      name: '火桑镇掌灯老妪',
      role: '火域引路人',
      greeting: '踏入火域须小心灼心炎毒，此地火桑真炎髓是锻造避火灵饰的上佳之材。',
    },
    keeperNpc: {
      id: 'npc_r3_huo_keeper',
      name: '火国司礼长史',
      role: '火国秘闻记史官',
      greeting: '公主殿下曾从百断山归来后于火桑林久坐沉思，如今皇都与石域之间暗流涌动。',
    },
    resource: {
      itemId: 'mat_r3_huo_mulberry_ember',
      name: '火桑真炎髓',
      desc: '千年火桑古树树心凝结的赤金炎髓，温和不燥，能极大增强火行灵力与神识。',
      gatherId: 'gather_r3_huo_mulberry_ember',
      gatherSkill: 'herbalism',
      gatherReqLv: 52,
      gatherName: '采集火桑真炎髓',
      craftId: 'craft_r3_huo_earring',
      craftOutputId: 'eq_r3_huo_ember_earring',
      craftOutputName: '火桑真炎耳环',
      craftSlot: 'earring',
      craftDesc: '以火桑真炎髓雕琢而成的火域仙器耳环，烈焰护神。',
    },
    normalMob: {
      id: 'mob_r3_huo_hound',
      name: '赤焰熔岩魔犬',
      desc: '奔行于熔原之上的炎兽，吐息带火星灼伤。',
      level: 148,
      hp: 2650000,
      atk: 82000,
      def: 44000,
      speed: 1.08,
      dodge: 0.14,
    },
    eliteMob: {
      id: 'mob_r3_huo_bird',
      name: '太古遗种·火域毕方妖禽',
      desc: '单足赤羽的太古火禽遗种，双翼扇动即掀火海狂澜。',
      level: 152,
      hp: 3900000,
      atk: 112000,
      def: 60000,
      speed: 1.12,
      dodge: 0.17,
    },
    bossMob: {
      id: 'boss_r3_huo_lord',
      name: '朱雀炎窟·赤羽炎尊',
      title: '火域核心首领 · 炎道霸主',
      desc: '承袭一丝太古朱雀遗血的炎窟尊者，焚天煮海，击败后方可借火域传送阵前往石域皇都古脉。',
      level: 156,
      hp: 5300000,
      atk: 146000,
      def: 79000,
      speed: 1.14,
      dodge: 0.18,
    },
    clue: {
      id: 'clue_r3_huo_mulberry_vow',
      title: '火桑林绯羽：火国明珠行踪',
      shortHint: '火桑林尽头的古亭石桌上，遗留着半片绯红火羽与前往石域的密函。',
      discoveryText: '火国司礼长史低声透露：火国公主火灵儿自百断山历练归来后修为精进甚速，正暗中筹备应对下界八域即将来临的古国动荡。',
      relatedCharacterIds: ['char_huo_linger', 'char_shi_hao'],
    },
    puzzle1: {
      id: 'puz_r3_huo_furnace',
      title: '火桑炎灯机关',
      type: 'mechanism',
      prompt: '火桑古镇避火石台熄灭了三盏炎灯，需按“生木助火→炎心聚灵”的顺序拨动铜阀：',
      options: [
        { id: 'm1', label: '先启青木风道，再燃赤桑炎心', detail: '木生火势，柔和点亮护镇炎灯' },
        { id: 'm2', label: '浇灌寒冰死水强行降温', detail: '会令火灯彻底崩碎' },
        { id: 'm3', label: '随意敲击炎台铜柱', detail: '毫无章法无法触发机关' },
      ],
      solution: ['m1'],
      hints: ['方向提示：五行之中木生火。', '规则提示：先通风引木气，再点炎心。', '答案提示：选择【先启青木风道，再燃赤桑炎心】。'],
    },
    puzzle2: {
      id: 'puz_r3_huo_env',
      title: '朱雀炎窟·地火潮汐感应',
      type: 'environment',
      prompt: '炎窟岩浆每隔七息涨落一次，何时踏入炎桥方可无伤接近炎尊石殿？',
      options: [
        { id: 'e1', label: '趁地火回落第三息，借寒水气劲掠过炎桥', detail: '避开喷发峰值并护体前行' },
        { id: 'e2', label: '迎着岩浆喷发最高峰硬冲', detail: '会被烈焰直接震退' },
        { id: 'e3', label: '原地滞留等待岩浆干涸', detail: '炎窟地脉万载不竭' },
      ],
      solution: ['e1'],
      hints: ['方向提示：顺应环境潮汐的回落窗口。', '规则提示：回落时配合护体气劲迅速通过。', '答案提示：选择【趁地火回落第三息，借寒水气劲掠过炎桥】。'],
    },
    mainTitles: [
      '火桑古镇·拜访掌灯老妪领避火诀',
      '赤焰熔原·击退熔岩魔犬群',
      '火桑石台·重启避火炎灯机关',
      '朱雀炎窟·借地火潮汐渡过炎桥',
      '炎窟终战·镇压赤羽炎尊开启石域古路',
    ],
    sideTitles: [
      '[游戏原创扩展] 支线：采撷火桑真炎髓抚平炎脉',
      '[游戏原创扩展] 支线：讨伐毕方妖禽护佑火桑林',
      '[游戏原创扩展] 支线：聆听火国司礼长史追忆古史',
    ],
    hiddenTitles: [
      '隐藏奇遇：火桑花海深处的绯衣残影',
      '隐藏事件：熔岩井底的远古凰羽灰烬',
    ],
    mainQuestTitle: '八域二章：踏炎火域焚桑',
    sideQuestTitle: '[游戏原创扩展] 火桑炎髓炼灯委托',
  },
  {
    id: 'region_shi',
    order: 3,
    shortName: '石域',
    mapName: '下界八域·石域皇脉',
    theme: '皇都石碑 · 青铜古鼎气运',
    element: 'metal',
    realmIndex: 20,
    dangerLevel: 21,
    recommendedPower: 520000,
    prereqMapId: 'region_huo',
    prereqFlag: 'flag_r3_huo_cleared',
    clearFlag: 'flag_r3_shi_cleared',
    description: '古国林立、石碑如林的雄厚古域，人皇气运与武王府旧脉交错，处处可见青铜巨鼎与古战台。',
    flavorText: '人皇殿外的龙气日夜轰鸣，重瞳之名与少年至尊的传说正在此地激荡碰撞。',
    safeSubName: '石域·皇都外坊（安全区）',
    advSubName: '石域·古鼎石原（冒险区）',
    secretSubName: '石域·人皇古陵外廊（秘境区）',
    guideNpc: {
      id: 'npc_r3_shi_guide',
      name: '石域铸鼎大师·石铁山',
      role: '皇都外坊宗师',
      greeting: '石域自古尚武重器，皇都古鼎青铜沉重如山，正是锻打绝世战器与护手的不二神材。',
    },
    keeperNpc: {
      id: 'npc_r3_shi_keeper',
      name: '石国藏书阁老儒',
      role: '古国典籍守护者',
      greeting: '武王府昔年风波与石国人皇传承牵动整个下界，切莫轻信市井流言，须亲探古陵石刻。',
    },
    resource: {
      itemId: 'mat_r3_shi_tripod_bronze',
      name: '皇都古鼎青铜',
      desc: '蕴藏古国人皇气运的沉重青铜神材，刻满山河鼎纹，防御与破甲兼具。',
      gatherId: 'gather_r3_shi_tripod_bronze',
      gatherSkill: 'mining',
      gatherReqLv: 55,
      gatherName: '开采皇都古鼎青铜',
      craftId: 'craft_r3_shi_gloves',
      craftOutputId: 'eq_r3_shi_tripod_gloves',
      craftOutputName: '古鼎镇岳手套',
      craftSlot: 'gloves',
      craftDesc: '皇都古鼎青铜与仙金合铸的重拳护手，举手投足隐带鼎威。',
    },
    normalMob: {
      id: 'mob_r3_shi_guard',
      name: '石原青铜战傀',
      desc: '守卫石原古祭坛的青铜傀儡，刀枪难入。',
      level: 158,
      hp: 3450000,
      atk: 105000,
      def: 62000,
      speed: 0.98,
      dodge: 0.1,
    },
    eliteMob: {
      id: 'mob_r3_shi_bull',
      name: '太古遗种·石域夔牛战兽',
      desc: '独足如雷、皮糙肉厚的太古夔牛遗种，一步踏出地动山摇。',
      level: 162,
      hp: 5100000,
      atk: 142000,
      def: 84000,
      speed: 1.0,
      dodge: 0.12,
    },
    bossMob: {
      id: 'boss_r3_shi_lord',
      name: '古陵守鼎尊·玄甲石皇影',
      title: '石域核心首领 · 人皇古卫',
      desc: '守护人皇古陵外廊的玄甲战魂，手擎青铜古鼎，检验闯入者是否配得上横渡八域之名。',
      level: 166,
      hp: 6900000,
      atk: 185000,
      def: 108000,
      speed: 1.06,
      dodge: 0.14,
    },
    clue: {
      id: 'clue_r3_shi_double_pupil_scroll',
      title: '皇都密卷：重瞳与古国暗流',
      shortHint: '石国藏书阁尘封的青铜匣中，记录着石域双骄宿命纠葛的早年渊源。',
      discoveryText: '密卷并未道尽未来结局，只写下当年武王府那场震撼石国的风波，以及重瞳少年孤身踏入虚神界磨砺无敌道心的背影。',
      relatedCharacterIds: ['char_shi_yi', 'char_shi_hao'],
    },
    puzzle1: {
      id: 'puz_r3_shi_tripod',
      title: '九鼎残纹组合',
      type: 'combine',
      prompt: '人皇外廊石台缺损三道鼎纹，需将“山川镇气”与“青铜铭文”相合方可启门：',
      options: [
        { id: 'c1', label: '嵌入皇都青铜纹 + 对齐山河龙脉位', detail: '以器载道、契合古陵气运' },
        { id: 'c2', label: '强行撬动青铜巨鼎', detail: '巨鼎重若万钧纹丝不动' },
        { id: 'c3', label: '以凡铁填充鼎纹缺口', detail: '凡铁无法承载人皇灵气' },
      ],
      solution: ['c1'],
      hints: ['方向提示：组合铭文与山河方位。', '规则提示：青铜古纹必须与山河龙脉重合。', '答案提示：选择【嵌入皇都青铜纹 + 对齐山河龙脉位】。'],
    },
    puzzle2: {
      id: 'puz_r3_shi_stele',
      title: '古陵石门·双阶镇国铭',
      type: 'multistage',
      prompt: '石门铭刻“非德不居，非勇不入”，请选出开启古陵外廊试炼的正统礼仪：',
      options: [
        { id: 'ms1', label: '执武道敬礼，以自身真元印证战心', detail: '获石皇古卫认可，开启试炼战台' },
        { id: 'ms2', label: '偷挖侧壁企图绕过守卫', detail: '触发陵墓杀阵被迫退回' },
        { id: 'ms3', label: '高喊退避弃战而走', detail: '石门彻底封闭' },
      ],
      solution: ['ms1'],
      hints: ['方向提示：人皇古陵重德重勇。', '规则提示：堂堂正正以真元印证武道战心。', '答案提示：选择【执武道敬礼，以自身真元印证战心】。'],
    },
    mainTitles: [
      '皇都外坊·拜访铸鼎宗师石铁山',
      '古鼎石原·击破青铜战傀巡阵',
      '外廊石台·合铸九鼎残纹开禁',
      '人皇古陵·以武道战心启封试炼门',
      '石域终战·击败玄甲石皇影通往沧域',
    ],
    sideTitles: [
      '[游戏原创扩展] 支线：采集皇都古鼎青铜助铸镇城鼎',
      '[游戏原创扩展] 支线：清剿石原暴走夔牛战兽',
      '[游戏原创扩展] 支线：协助老儒整理石国古碑拓本',
    ],
    hiddenTitles: [
      '隐藏奇遇：武王府外残墙上的剑痕与瞳印',
      '隐藏事件：古陵地宫角落的青铜残甲共鸣',
    ],
    mainQuestTitle: '八域三章：问道石域皇脉',
    sideQuestTitle: '[游戏原创扩展] 皇都青铜铸鼎委托',
  },
  {
    id: 'region_cang',
    order: 4,
    shortName: '沧域',
    mapName: '下界八域·沧域溟海',
    theme: '沧溟古海 · 潮汐海渊秘境',
    element: 'water',
    realmIndex: 20,
    dangerLevel: 22,
    recommendedPower: 720000,
    prereqMapId: 'region_shi',
    prereqFlag: 'flag_r3_shi_cleared',
    clearFlag: 'flag_r3_cang_cleared',
    description: '碧波万顷、岛礁星罗的浩瀚水域，远海潮汐暗藏与北海遥相呼应的太古海兽血脉与水行古阵。',
    flavorText: '沧海横流方显英雄本色，海渊深处的灵珠与潮汐阵纹对身法与鲲鹏水战尤为友好。',
    safeSubName: '沧域·听潮古港（安全区）',
    advSubName: '沧域·怒涛群礁（冒险区）',
    secretSubName: '沧域·沉海龙宫遗迹（秘境区）',
    guideNpc: {
      id: 'npc_r3_cang_guide',
      name: '听潮港老船主·沧伯',
      role: '沧域航路舵主',
      greeting: '沧域海况变幻莫测，唯有掌握潮汐节律或身怀北海水战底蕴的修士，方能在怒涛群礁间游刃有余。',
    },
    keeperNpc: {
      id: 'npc_r3_cang_keeper',
      name: '沉海观潮隐修',
      role: '海渊秘境守望者',
      greeting: '听闻天人族的紫衣少女曾借沧域水路探访古礁遗迹，海渊底部还沉睡着远古海皇的残碑。',
    },
    resource: {
      itemId: 'mat_r3_cang_abyss_pearl',
      name: '沧溟镇海灵珠',
      desc: '沧域深海玄蚌孕育千年的水行宝珠，佩戴可定风波、增幅闪避与身法灵动。',
      gatherId: 'gather_r3_cang_abyss_pearl',
      gatherSkill: 'fishing',
      gatherReqLv: 58,
      gatherName: '海渊垂钓沧溟镇海灵珠',
      craftId: 'craft_r3_cang_belt',
      craftOutputId: 'eq_r3_cang_tide_belt',
      craftOutputName: '沧溟定海腰带',
      craftSlot: 'belt',
      craftDesc: '镶嵌沧溟镇海灵珠的八域法带，气血浩瀚如海。',
    },
    normalMob: {
      id: 'mob_r3_cang_shark',
      name: '怒涛玄鳞海蛟',
      desc: '巡游群礁之间的水行凶蛟，擅借海浪突袭。',
      level: 168,
      hp: 4600000,
      atk: 138000,
      def: 76000,
      speed: 1.12,
      dodge: 0.17,
    },
    eliteMob: {
      id: 'mob_r3_cang_turtle',
      name: '太古遗种·沧溟玄龟魔兽',
      desc: '背负太古水纹石甲的巨龟遗种，防御惊人且擅控寒潮。',
      level: 172,
      hp: 6800000,
      atk: 176000,
      def: 112000,
      speed: 0.96,
      dodge: 0.1,
    },
    bossMob: {
      id: 'boss_r3_cang_lord',
      name: '沉海古皇·沧渊海蛟王',
      title: '沧域核心首领 · 潮汐霸主',
      desc: '盘踞沉海龙宫遗迹的太古海蛟王者，呼风唤雨，击败后方可借海路古阵抵达青域。',
      level: 176,
      hp: 9400000,
      atk: 238000,
      def: 136000,
      speed: 1.14,
      dodge: 0.18,
    },
    clue: {
      id: 'clue_r3_cang_yunxi_trace',
      title: '沧溟礁石：紫衣仙子留痕',
      shortHint: '怒涛群礁的一座玉亭中，留有天人族独有的紫云佩印与青域灵药图录。',
      discoveryText: '观潮隐修回忆：不久前确有一位温婉紫衣少女随神山长老途经沧域，留下半卷标注青域古林药脉的残图后便悄然离去。',
      relatedCharacterIds: ['char_yun_xi'],
    },
    puzzle1: {
      id: 'puz_r3_cang_tide',
      title: '听潮双汐罗盘',
      type: 'environment',
      prompt: '沉海龙宫入口仅在子午双汐交汇时显露，应如何校准沧域潮汐罗盘？',
      options: [
        { id: 't1', label: '指针归北冥水位，待退潮露礁瞬间启阵', detail: '顺应海汐退落显现沉海石阶' },
        { id: 't2', label: '顺狂涛涨潮时潜入暗流', detail: '漩涡暗流直接将人卷回岸边' },
        { id: 't3', label: '将罗盘掷入海中听天由命', detail: '海面毫无动静' },
      ],
      solution: ['t1'],
      hints: ['方向提示：海渊遗迹需在退潮时分显现入口。', '规则提示：北冥属水，退潮露礁即为最佳时机。', '答案提示：选择【指针归北冥水位，待退潮露礁瞬间启阵】。'],
    },
    puzzle2: {
      id: 'puz_r3_cang_array',
      title: '沉海龙宫·四海镇水阵',
      type: 'array',
      prompt: '龙宫水幕封锁了主殿，请依照“避水引流、化刚为柔”之理调整四座海兽石像：',
      options: [
        { id: 'a1', label: '四兽首皆朝外导流，中央灵珠顺旋聚水', detail: '水幕分流洞开，通路显现' },
        { id: 'a2', label: '四兽首对冲撞击', detail: '引起水柱炸裂反噬' },
        { id: 'a3', label: '以火石灼烧水幕', detail: '蒸汽弥漫反而封死视线' },
      ],
      solution: ['a1'],
      hints: ['方向提示：治水宜疏导而不宜硬堵。', '规则提示：让四座海兽石像朝外分流海潮。', '答案提示：选择【四兽首皆朝外导流，中央灵珠顺旋聚水】。'],
    },
    mainTitles: [
      '听潮古港·向老船主沧伯问询海图',
      '怒涛群礁·清剿玄鳞海蛟开航路',
      '礁石潮台·校准听潮双汐罗盘',
      '沉海龙宫·疏导四海镇水古阵',
      '沧域终战·击败沧渊海蛟王开启青域航线',
    ],
    sideTitles: [
      '[游戏原创扩展] 支线：海渊垂钓沧溟镇海灵珠稳固港堤',
      '[游戏原创扩展] 支线：镇压沧溟玄龟护航渔船',
      '[游戏原创扩展] 支线：整理沉海古礁天人族药图线索',
    ],
    hiddenTitles: [
      '隐藏奇遇：海渊深处回荡的北海鲲鹏浪鸣',
      '隐藏事件：沉海玉匣中的远古潮汐残符',
    ],
    mainQuestTitle: '八域四章：破浪沧域溟海',
    sideQuestTitle: '[游戏原创扩展] 听潮古港灵珠补给委托',
  },
  {
    id: 'region_qing',
    order: 5,
    shortName: '青域',
    mapName: '下界八域·青域道林',
    theme: '万年青木 · 灵泉古药生态',
    element: 'wood',
    realmIndex: 21,
    dangerLevel: 23,
    recommendedPower: 980000,
    prereqMapId: 'region_cang',
    prereqFlag: 'flag_r3_cang_cleared',
    clearFlag: 'flag_r3_qing_cleared',
    description: '古木参天遮蔽天日的生机古域，林间遍布万年灵泉与药谷，无数木行灵兽与古教药童隐居其中。',
    flavorText: '青域草木通灵，一株古树便可能蕴藏千载道韵，却也暗伏吞噬生机的古老藤妖。',
    safeSubName: '青域·青木药居（安全区）',
    advSubName: '青域·千障古林（冒险区）',
    secretSubName: '青域·太古药泉秘谷（秘境区）',
    guideNpc: {
      id: 'npc_r3_qing_guide',
      name: '青木药居主·木青云',
      role: '青域丹道隐士',
      greeting: '青域草木灵气充盈，若能采得万年木心，不仅可炼制护腿灵裳，更能大幅滋养寿元与神魂。',
    },
    keeperNpc: {
      id: 'npc_r3_qing_keeper',
      name: '古林听风道姑',
      role: '青域秘境守护人',
      greeting: '林间偶有来自大教的白衣仙子采药论道，她们对生命法则的领悟已远超寻常下界修士。',
    },
    resource: {
      itemId: 'mat_r3_qing_azure_heart',
      name: '青域万年木心',
      desc: '万年青木林核心凝结的碧绿木心，生机勃勃，是缝制灵纹护腿与炼丹的绝佳灵材。',
      gatherId: 'gather_r3_qing_azure_heart',
      gatherSkill: 'woodcutting',
      gatherReqLv: 62,
      gatherName: '采伐青域万年木心',
      craftId: 'craft_r3_qing_pants',
      craftOutputId: 'eq_r3_qing_wood_pants',
      craftOutputName: '青域生机御风战裤',
      craftSlot: 'bottom',
      craftDesc: '以青域万年木心织纹的八域战裤，身法轻捷且气血充盈。',
    },
    normalMob: {
      id: 'mob_r3_qing_vine',
      name: '千障噬灵古藤',
      desc: '盘绕参天巨木的妖化古藤，擅缠绕吸取敌手灵气。',
      level: 178,
      hp: 6200000,
      atk: 178000,
      def: 98000,
      speed: 1.08,
      dodge: 0.16,
    },
    eliteMob: {
      id: 'mob_r3_qing_stag',
      name: '太古遗种·青域九色神鹿',
      desc: '鹿角绽放生机灵光的太古遗种，奔行如电且能自愈创伤。',
      level: 182,
      hp: 9100000,
      atk: 235000,
      def: 128000,
      speed: 1.18,
      dodge: 0.22,
    },
    bossMob: {
      id: 'boss_r3_qing_lord',
      name: '药泉守护者·万载木灵王',
      title: '青域核心首领 · 生机古妖',
      desc: '吸纳万年药泉化形的太古树灵王者，生生不息，击败它方可借古林灵脉迈入雷域。',
      level: 186,
      hp: 12800000,
      atk: 312000,
      def: 172000,
      speed: 1.12,
      dodge: 0.16,
    },
    clue: {
      id: 'clue_r3_qing_white_robe_trace',
      title: '青木灵泉：月华仙子留香',
      shortHint: '太古药泉畔的青石案上，残留着一缕清冷月华焰息与补天教古纹。',
      discoveryText: '听风道姑颔首道：“那位月华笼罩的白衣仙子曾来此采摘青月灵露，她似乎正为某个关于主次道身的心结奔走于下界与三千道州之间。”',
      relatedCharacterIds: ['char_qing_yi', 'char_yue_chan'],
    },
    puzzle1: {
      id: 'puz_r3_qing_herbs',
      title: '千障迷林·草木辨途阵',
      type: 'combine',
      prompt: '千障古林瘴气重重，唯有借木青云所赠清心草与灵泉露调配破瘴香方可辨明秘谷方向：',
      options: [
        { id: 'h1', label: '青木叶配灵泉露，顺生机最盛之风前行', detail: '瘴雾自动退散，显露秘谷青石径' },
        { id: 'h2', label: '放火焚烧古林开路', detail: '引动古林灵树共愤反扑' },
        { id: 'h3', label: '闭气盲目乱闯瘴区', detail: '在迷林中兜圈回到原点' },
      ],
      solution: ['h1'],
      hints: ['方向提示：草木之地应以生机破瘴，切忌火攻。', '规则提示：融合清心草叶与灵泉露顺风寻生机。', '答案提示：选择【青木叶配灵泉露，顺生机最盛之风前行】。'],
    },
    puzzle2: {
      id: 'puz_r3_qing_spring',
      title: '药泉古门·枯荣轮转印',
      type: 'mechanism',
      prompt: '药泉秘谷石门刻有枯木与新芽双纹，需如何引动木行真意解锁石门？',
      options: [
        { id: 'sp1', label: '先触枯木感寂灭，再点新芽引勃发', detail: '枯荣相生，石门缓缓洞开' },
        { id: 'sp2', label: '以重剑猛劈新芽石刻', detail: '石门反弹震气将人震开' },
        { id: 'sp3', label: '将枯木纹彻底铲平', detail: '破坏枯荣平衡导致阵锁' },
      ],
      solution: ['sp1'],
      hints: ['方向提示：生命之道在于枯荣交替、绝处逢生。', '规则提示：由枯入荣，顺次点亮双纹。', '答案提示：选择【先触枯木感寂灭，再点新芽引勃发】。'],
    },
    mainTitles: [
      '青木药居·拜访隐士木青云识百草',
      '千障古林·斩除噬灵古藤清药道',
      '迷林瘴谷·调配草木清露破迷阵',
      '药泉古门·体悟枯荣双纹启秘谷',
      '青域终战·击败万载木灵王开启雷域古径',
    ],
    sideTitles: [
      '[游戏原创扩展] 支线：采伐万年木心修补药居灵阵',
      '[游戏原创扩展] 支线：切磋九色神鹿采集生机灵露',
      '[游戏原创扩展] 支线：向听风道姑请教月华古纹秘辛',
    ],
    hiddenTitles: [
      '隐藏奇遇：古林深处枯木逢春的古老绿意',
      '隐藏事件：药泉潭底的太古青木种子',
    ],
    mainQuestTitle: '八域五章：寻幽青域道林',
    sideQuestTitle: '[游戏原创扩展] 青域万年木心采集委托',
  },
  {
    id: 'region_lei',
    order: 6,
    shortName: '雷域',
    mapName: '下界八域·雷域紫渊',
    theme: '终年雷暴 · 紫霄劫雷古峡',
    element: 'metal',
    realmIndex: 21,
    dangerLevel: 24,
    recommendedPower: 1350000,
    prereqMapId: 'region_qing',
    prereqFlag: 'flag_r3_qing_cleared',
    clearFlag: 'flag_r3_lei_cleared',
    description: '苍穹常年翻涌紫黑劫云的雷霆古域，万丈雷峡电蛇狂舞，是最残酷也最绝佳的淬体悟道圣地。',
    flavorText: '敢在雷渊中迎劫而立者寥寥无几，而每一次承受天雷洗礼，都会让肉身与眼识蜕变升华。',
    safeSubName: '雷域·避雷古堡（安全区）',
    advSubName: '雷域·紫电雷峡（冒险区）',
    secretSubName: '雷域·太古雷池秘境（秘境区）',
    guideNpc: {
      id: 'npc_r3_lei_guide',
      name: '避雷堡主·雷千钧',
      role: '雷域淬体武痴',
      greeting: '哈哈！能活过前面五域走到雷域的都不是庸才！紫霄劫雷晶可是淬炼破虚天眼的无上雷材！',
    },
    keeperNpc: {
      id: 'npc_r3_lei_keeper',
      name: '雷池守碑老道',
      role: '雷道古史见证者',
      greeting: '雷池最深处曾有一道太古雷纹遗迹，传闻与十凶之中执掌雷霆的禁忌存在遥有关联，切勿强窥全貌。',
    },
    resource: {
      itemId: 'mat_r3_lei_violet_crystal',
      name: '紫霄劫雷晶',
      desc: '天劫紫雷劈落玄岩凝结的晶石，雷光内蕴，可炼制破妄雷瞳眼饰。',
      gatherId: 'gather_r3_lei_violet_crystal',
      gatherSkill: 'mining',
      gatherReqLv: 66,
      gatherName: '开采紫霄劫雷晶',
      craftId: 'craft_r3_lei_eyewear',
      craftOutputId: 'eq_r3_lei_violet_eyewear',
      craftOutputName: '紫霄破妄雷目镜',
      craftSlot: 'eyewear',
      craftDesc: '以紫霄劫雷晶磨制而成的雷道仙器眼饰，暴击与命中惊世骇俗。',
    },
    normalMob: {
      id: 'mob_r3_lei_spirit',
      name: '紫电雷灵兽',
      desc: '吸纳雷峡电光诞生的狂暴雷兽，攻速极快。',
      level: 188,
      hp: 8400000,
      atk: 245000,
      def: 128000,
      speed: 1.2,
      dodge: 0.2,
    },
    eliteMob: {
      id: 'mob_r3_lei_qilin',
      name: '太古遗种·紫电雷狮兽',
      desc: '身披紫色雷甲的太古雷系遗种，双爪带麻痹雷弧。',
      level: 192,
      hp: 12200000,
      atk: 325000,
      def: 172000,
      speed: 1.22,
      dodge: 0.2,
    },
    bossMob: {
      id: 'boss_r3_lei_lord',
      name: '太古雷池·紫霄雷尊影',
      title: '雷域核心首领 · 劫雷化身',
      desc: '太古雷池孕育的无上雷道战影，举手引动九霄神雷，唯有渡过雷劫试炼方可踏足魔域。',
      level: 196,
      hp: 17500000,
      atk: 430000,
      def: 225000,
      speed: 1.24,
      dodge: 0.22,
    },
    clue: {
      id: 'clue_r3_lei_thunder_rumor',
      title: '雷池残刻：雷道十凶微光',
      shortHint: '太古雷池边缘残碑上仅存“雷帝”二字模糊古篆，引动苍穹隐隐闷雷。',
      discoveryText: '守碑老道肃容告诫：“这不过是一缕岁月残纹，真正的十凶雷道宝术早已隐没于更高纪元，切莫急功近利。”（十凶雷帝传承仍严守封印，仅留传闻伏笔。）',
      relatedCharacterIds: ['char_shi_hao', 'char_meng_tianzheng'],
    },
    puzzle1: {
      id: 'puz_r3_lei_pillars',
      title: '雷峡引雷七柱阵',
      type: 'array',
      prompt: '雷峡七根青铜引雷柱电弧紊乱，如何排布方可导出过载天雷、开辟通往雷池的安全通道？',
      options: [
        { id: 'l1', label: '首尾串联引入深渊地脉，留出中路静雷通道', detail: '天雷顺铜柱入地，中路风平浪静' },
        { id: 'l2', label: '将全部雷弧汇聚至脚下', detail: '瞬间引来九道紫雷轰击' },
        { id: 'l3', label: '徒手掰断引雷铜柱', detail: '雷阵失衡无法通行' },
      ],
      solution: ['l1'],
      hints: ['方向提示：引雷柱的核心作用是“导流接地”。', '规则提示：把天雷导向深渊地脉，中路自然安全。', '答案提示：选择【首尾串联引入深渊地脉，留出中路静雷通道】。'],
    },
    puzzle2: {
      id: 'puz_r3_lei_stele',
      title: '雷池古碑·渡劫淬心问',
      type: 'stele',
      prompt: '雷池碑文考校渡雷之道：“雷霆既毁万物，亦生万物。若遇九霄劫雷临顶，当以何心迎之？”',
      options: [
        { id: 'ls1', label: '以雷淬体、纳电养神，借毁灭求新生', detail: '与雷池大道共鸣，护池雷幕散去' },
        { id: 'ls2', label: '畏惧退缩、弃道保命', detail: '雷池拒绝懦夫踏入' },
        { id: 'ls3', label: '怨天咒地、怒毁碑文', detail: '引动碑文反震之力' },
      ],
      solution: ['ls1'],
      hints: ['方向提示：雷霆毁灭之中藏着生机。', '规则提示：主动借天雷淬炼肉身与元神。', '答案提示：选择【以雷淬体、纳电养神，借毁灭求新生】。'],
    },
    mainTitles: [
      '避雷古堡·拜访堡主雷千钧',
      '紫电雷峡·镇压狂暴雷灵兽群',
      '引雷七柱·疏导过载天雷开道',
      '太古雷池·参悟渡劫淬心古碑',
      '雷域终战·击败紫霄雷尊影开启魔域裂隙',
    ],
    sideTitles: [
      '[游戏原创扩展] 支线：开采紫霄劫雷晶加固避雷塔',
      '[游戏原创扩展] 支线：猎杀紫电雷狮兽磨砺雷抗',
      '[游戏原创扩展] 支线：拓录太古雷池十凶模糊残闻',
    ],
    hiddenTitles: [
      '隐藏奇遇：雷云裂缝中的金色雷电残痕',
      '隐藏事件：雷池底部沉埋的太古避雷铜铃',
    ],
    mainQuestTitle: '八域六章：沐雷雷域紫渊',
    sideQuestTitle: '[游戏原创扩展] 避雷古堡雷晶补给委托',
  },
  {
    id: 'region_mo',
    order: 7,
    shortName: '魔域',
    mapName: '下界八域·魔域幽土',
    theme: '古战焦土 · 幽冥煞气遗渊',
    element: 'fire',
    realmIndex: 22,
    dangerLevel: 25,
    recommendedPower: 1850000,
    prereqMapId: 'region_lei',
    prereqFlag: 'flag_r3_lei_cleared',
    clearFlag: 'flag_r3_mo_cleared',
    description: '上古大战留下的漆黑焦土与残破古战场，阴风怒号，煞气凝而不散，却也孕育出稀世幽冥玄铁。',
    flavorText: '魔域并非天生邪土，而是昔年无数古修血战陨落之地；每一寸黑土之下皆埋藏着苍凉战意。',
    safeSubName: '魔域·镇魔烽火营（安全区）',
    advSubName: '魔域·幽冥古战原（冒险区）',
    secretSubName: '魔域·万骨魔渊（秘境区）',
    guideNpc: {
      id: 'npc_r3_mo_guide',
      name: '镇魔营老统领·墨镇北',
      role: '魔域镇守老将',
      greeting: '魔域煞气侵骨，唯有心志如铁的强者方能站稳脚跟。采集幽冥噬魂玄铁可锻造镇煞重器。',
    },
    keeperNpc: {
      id: 'npc_r3_mo_keeper',
      name: '古战原招魂散人',
      role: '魔域战史记录者',
      greeting: '此地曾埋葬过远古大战的英魂，亦曾有一名爱背残碑的胖少年来此探寻古墓遗址，口中总念叨着什么轮回。',
    },
    resource: {
      itemId: 'mat_r3_mo_abyss_iron',
      name: '幽冥噬魂玄铁',
      desc: '吸收古战场万年煞气异变的漆黑神铁，锋芒暗敛，最宜炼制镇魔披风与战甲。',
      gatherId: 'gather_r3_mo_abyss_iron',
      gatherSkill: 'hunting',
      gatherReqLv: 68,
      gatherName: '搜猎幽冥噬魂玄铁矿核',
      craftId: 'craft_r3_mo_cloak',
      craftOutputId: 'eq_r3_mo_abyss_cloak',
      craftOutputName: '幽冥镇煞披风',
      craftSlot: 'cloak',
      craftDesc: '以幽冥噬魂玄铁丝织炼的魔域仙器披风，护体镇煞。',
    },
    normalMob: {
      id: 'mob_r3_mo_wraith',
      name: '古战玄甲残魂',
      desc: '受古战煞气侵染而重聚的残破兵魂，攻防凌厉。',
      level: 198,
      hp: 11800000,
      atk: 340000,
      def: 185000,
      speed: 1.14,
      dodge: 0.16,
    },
    eliteMob: {
      id: 'mob_r3_mo_fiend',
      name: '太古遗种·魔域九幽魔狼',
      desc: '吞噬古战煞气异化的九幽魔狼遗种，双瞳幽绿，凶残无比。',
      level: 202,
      hp: 17500000,
      atk: 455000,
      def: 245000,
      speed: 1.18,
      dodge: 0.2,
    },
    bossMob: {
      id: 'boss_r3_mo_lord',
      name: '万骨魔渊·古战煞尊',
      title: '魔域核心首领 · 不屈战魂',
      desc: '无数古战英魂执念凝结的漆黑煞尊，戟碎星河，击败它即可平息魔渊动荡、解锁最后一座古域「玄域」。',
      level: 206,
      hp: 25500000,
      atk: 615000,
      def: 330000,
      speed: 1.18,
      dodge: 0.2,
    },
    clue: {
      id: 'clue_r3_mo_reincarnation_echo',
      title: '古战原残冢：胖少年盗墓印记',
      shortHint: '魔域古战原一座完好的石冢外，刻着与荒石古谷残碑如出一辙的歪斜道印。',
      discoveryText: '招魂散人忍俊不禁：“前些年有个圆滚滚的小胖子扛着杀阵罗盘来这儿掘宝，一边挖一边嘀咕道爷总觉得以前埋过熟人……真是古怪得很。”',
      relatedCharacterIds: ['char_cao_yusheng'],
    },
    puzzle1: {
      id: 'puz_r3_mo_beacon',
      title: '镇魔营·四方净煞烽火',
      type: 'mechanism',
      prompt: '魔渊黑雾逼近营地，需按四方镇煞法阵点燃烽火驱散迷雾，正确步骤是：',
      options: [
        { id: 'b1', label: '先以雷晶净坛，再顺东→南→西→北点燃四方圣火', detail: '阳火成环，魔雾瞬间退散百里' },
        { id: 'b2', label: '直接熄灭所有灯火躲藏', detail: '魔雾趁虚淹没通道' },
        { id: 'b3', label: '向魔雾倾倒妖血', detail: '激怒魔渊残魂疯狂反扑' },
      ],
      solution: ['b1'],
      hints: ['方向提示：净煞需借阳雷与顺时针四方圣火。', '规则提示：先净坛再顺东、南、西、北点火成环。', '答案提示：选择【先以雷晶净坛，再顺东→南→西→北点燃四方圣火】。'],
    },
    puzzle2: {
      id: 'puz_r3_mo_tomb',
      title: '万骨魔渊·古战残旗阵',
      type: 'multistage',
      prompt: '魔渊入口插着三面染血古战旗，唯有抚平英魂执念方可推开渊门：',
      options: [
        { id: 'mt1', label: '扶正残旗并刻录守土英名，引战意归寂', detail: '英魂颔首让路，古战煞尊现身邀战' },
        { id: 'mt2', label: '折断染血战旗当作柴薪', detail: '万骨暴怒封死渊门' },
        { id: 'mt3', label: '掠夺旗杆逃离现场', detail: '无法进入万骨魔渊核心' },
      ],
      solution: ['mt1'],
      hints: ['方向提示：魔域英魂昔年为护界而战，应予敬重。', '规则提示：扶正战旗、铭记英名以安抚战意。', '答案提示：选择【扶正残旗并刻录守土英名，引战意归寂】。'],
    },
    mainTitles: [
      '镇魔烽火营·拜访老统领墨镇北',
      '幽冥古战原·肃清玄甲残魂群',
      '四方烽火台·点燃净煞圣火驱迷雾',
      '万骨魔渊·扶正古战残旗安英魂',
      '魔域终战·击败古战煞尊开启玄域天门',
    ],
    sideTitles: [
      '[游戏原创扩展] 支线：搜集幽冥噬魂玄铁补铸营门',
      '[游戏原创扩展] 支线：清剿九幽魔狼稳固后勤线',
      '[游戏原创扩展] 支线：探查古战原胖少年杀阵遗痕',
    ],
    hiddenTitles: [
      '隐藏奇遇：黑土之下微弱跳动的上古战鼓',
      '隐藏事件：魔渊断戟上残留的跨界古史印记',
    ],
    mainQuestTitle: '八域七章：镇煞魔域幽土',
    sideQuestTitle: '[游戏原创扩展] 镇魔营玄铁军备委托',
  },
  {
    id: 'region_xuan',
    order: 8,
    shortName: '玄域',
    mapName: '下界八域·玄域太墟',
    theme: '太玄古阵 · 八域终极天门',
    element: 'earth',
    realmIndex: 22,
    dangerLevel: 26,
    recommendedPower: 2500000,
    prereqMapId: 'region_mo',
    prereqFlag: 'flag_r3_mo_cleared',
    clearFlag: 'flag_r3_xuan_cleared',
    description: '下界八域中最为神秘玄奥的终章古域，遍布太古传送阵遗址与通往上界三千道州的残破天门。',
    flavorText: '踏遍荒、火、石、沧、青、雷、魔七域之后，一切线索终在太玄古墟汇流——下界风云至此推向高潮！',
    safeSubName: '玄域·太玄问道亭（安全区）',
    advSubName: '玄域·星纹古阵原（冒险区）',
    secretSubName: '玄域·八域天门圣坛（秘境区）',
    guideNpc: {
      id: 'npc_r3_xuan_guide',
      name: '太玄守门大长老·玄沧海',
      role: '八域天门执掌者',
      greeting: '能横跨七域抵达太玄古墟者万中无一！唯有激活八域天门古阵、击败守门古尊，才算真正功成下界八域！',
    },
    keeperNpc: {
      id: 'npc_r3_xuan_keeper',
      name: '太玄星图观史者',
      role: '下界八域总录史官',
      greeting: '下界八域只是浩瀚乱古世界的起点，天门之外的三千道州与更遥远古史，正静候后来者揭开面纱。',
    },
    resource: {
      itemId: 'mat_r3_xuan_void_jade',
      name: '太玄道纹玄玉',
      desc: '太玄天门圣坛孕育的至玄道玉，铭刻天然空间道纹，乃八域绝巅炼器珍材。',
      gatherId: 'gather_r3_xuan_void_jade',
      gatherSkill: 'mining',
      gatherReqLv: 70,
      gatherName: '开采太玄道纹玄玉',
      craftId: 'craft_r3_xuan_medal',
      craftOutputId: 'eq_r3_xuan_eight_regions_medal',
      craftOutputName: '八域平定·太玄道印',
      craftSlot: 'medal',
      craftDesc: '以太玄道纹玄玉与仙金铸就的八域终极勋章，铭记横跨下界八域之功。',
    },
    normalMob: {
      id: 'mob_r3_xuan_puppet',
      name: '星纹护阵道傀',
      desc: '太玄古阵孕育的星辰道傀，精通五行轮转攻防。',
      level: 208,
      hp: 16200000,
      atk: 465000,
      def: 255000,
      speed: 1.18,
      dodge: 0.2,
    },
    eliteMob: {
      id: 'mob_r3_xuan_kirin',
      name: '太古遗种·太玄玉麟兽',
      desc: '踏云步星的太古瑞兽遗种，虽非纯血十凶，威势亦已震慑下界。',
      level: 212,
      hp: 24500000,
      atk: 620000,
      def: 345000,
      speed: 1.2,
      dodge: 0.22,
    },
    bossMob: {
      id: 'boss_r3_xuan_lord',
      name: '八域天门·太玄守界古尊',
      title: '玄域核心首领 · 下界八域终章试炼',
      desc: '镇守下界八域天门圣坛的古老尊者投影，囊括八域山川法则，击败它即圆满完成《第三卷：虚神界·八域风云》下界征程！',
      level: 218,
      hp: 36500000,
      atk: 840000,
      def: 465000,
      speed: 1.24,
      dodge: 0.22,
    },
    clue: {
      id: 'clue_r3_xuan_upper_gate',
      title: '太玄天门：八域归一与上界微光',
      shortHint: '八域天门圣坛之上，浮现出荒、火、石、沧、青、雷、魔、玄八域星图交汇的壮丽异象。',
      discoveryText: '星图映照出下界八域诸多年轻天骄各自奔赴天门的剪影——而天门之外的浩瀚三千道州与更古老的仙古迷雾，仍保留着无穷未知与悬念等待真正成长起来后再去直面。',
      relatedCharacterIds: ['char_shi_hao', 'char_shi_yi', 'char_huo_linger', 'char_yun_xi', 'char_qing_yi'],
    },
    puzzle1: {
      id: 'puz_r3_xuan_stars',
      title: '太玄八域星图归位',
      type: 'multistage',
      prompt: '欲启八域天门圣坛，需按你亲历的八域脉络（荒→火→石→沧→青→雷→魔→玄）激活星枢：',
      options: [
        { id: 'x1', label: '荒火石沧启前四象，青雷魔玄合后四极', detail: '八域星图璀璨相连，天门光柱冲霄' },
        { id: 'x2', label: '仅点亮荒域一星强行冲击天门', detail: '八域气运不足，天门纹丝不动' },
        { id: 'x3', label: '逆乱八域星序试图撕裂空间', detail: '星阵反噬震退神识' },
      ],
      solution: ['x1'],
      hints: ['方向提示：回忆你一路踏过的八域先后顺序。', '规则提示：前四域为荒火石沧，后四域为青雷魔玄。', '答案提示：选择【荒火石沧启前四象，青雷魔玄合后四极】。'],
    },
    puzzle2: {
      id: 'puz_r3_xuan_gate',
      title: '天门圣坛·虚实双界共鸣',
      type: 'combine',
      prompt: '天门最后一道禁制需同时印证「虚神界精神磨砺」与「下界八域实境历练」，如何启封？',
      options: [
        { id: 'g1', label: '以虚神精神道心呼应太玄道纹玄玉，虚实合一', detail: '天门禁制圆满洞开，守界古尊现身！' },
        { id: 'g2', label: '舍弃精神感悟仅凭肉身撞门', detail: '虚实失衡无法引动圣坛' },
        { id: 'g3', label: '转身退回荒域放弃登门', detail: '圣坛归于沉寂' },
      ],
      solution: ['g1'],
      hints: ['方向提示：第三卷核心在于虚神界与下界八域相辅相成。', '规则提示：虚实合一，以精神道心共鸣太玄道纹玄玉。', '答案提示：选择【以虚神精神道心呼应太玄道纹玄玉，虚实合一】。'],
    },
    mainTitles: [
      '太玄问道亭·拜访守门大长老玄沧海',
      '星纹古阵原·击败护阵道傀群',
      '八域星图台·令八域星枢次第归位',
      '天门圣坛·以虚实双界共鸣启封终门',
      '八域终章·击败太玄守界古尊圆满下界征程',
    ],
    sideTitles: [
      '[游戏原创扩展] 支线：开采太玄道纹玄玉修缮星枢',
      '[游戏原创扩展] 支线：与太玄玉麟兽切磋印证道法',
      '[游戏原创扩展] 支线：向观史者补全八域风物总录',
    ],
    hiddenTitles: [
      '隐藏奇遇：天门石缝中飘落的一缕上界青云',
      '隐藏事件：太玄古碑背面的神秘少年刻名',
    ],
    mainQuestTitle: '八域终章：问道玄域太墟',
    sideQuestTitle: '[游戏原创扩展] 太玄星枢玄玉补给委托',
  },
];

// Build all strongly typed registries from the 8 distinct regional blueprints
export const VOLUME3_EIGHT_REGIONS_MAPS: Record<string, MapDefinition> = {};
export const VOLUME3_EIGHT_REGIONS_NPCS: Record<string, NpcDefinition> = {};
export const VOLUME3_EIGHT_REGIONS_MONSTERS: Record<string, MonsterDefinition> = {};
export const VOLUME3_EIGHT_REGIONS_ITEMS: Record<string, ItemDefinition> = {};
export const VOLUME3_EIGHT_REGIONS_GATHERING: GatheringAction[] = [];
export const VOLUME3_EIGHT_REGIONS_RECIPES: CraftingRecipe[] = [];
export const VOLUME3_EIGHT_REGIONS_PUZZLES: Record<string, PuzzleDefinition> = {};
export const VOLUME3_EIGHT_REGIONS_NODES: ExplorationNodeDefinition[] = [];
export const VOLUME3_EIGHT_REGIONS_QUESTS: QuestDefinition[] = [];
export const VOLUME3_EIGHT_REGIONS_CLUES: HistoricalClueDefinition[] = [];

for (const bp of REGION_BLUEPRINTS) {
  const safeSubId = `${bp.id}_safe`;
  const advSubId = `${bp.id}_adv`;
  const secretSubId = `${bp.id}_secret`;

  // 1. Unique regional resource item + exclusive regional crafted equipment
  VOLUME3_EIGHT_REGIONS_ITEMS[bp.resource.itemId] = {
    id: bp.resource.itemId,
    name: bp.resource.name,
    category: 'material',
    rarity: bp.order >= 6 ? 'immortal' : 'legendary',
    description: bp.resource.desc,
    sellPrice: 1800 + bp.order * 450,
    stackable: true,
    sourceHint: `${bp.mapName}采集 / 怪物掉落`,
    modId: 'perfect_zhetian',
  };

  const gearScale = 1 + (bp.order - 1) * 0.45;
  VOLUME3_EIGHT_REGIONS_ITEMS[bp.resource.craftOutputId] = {
    id: bp.resource.craftOutputId,
    name: bp.resource.craftOutputName,
    category: 'equipment',
    rarity: bp.order >= 6 ? 'immortal' : 'legendary',
    slot: bp.resource.craftSlot,
    reqRealmIndex: Math.min(22, bp.realmIndex),
    description: bp.resource.craftDesc,
    sellPrice: Math.round(38000 * gearScale),
    stackable: false,
    baseStats: {
      atk: Math.round(8500 * gearScale),
      def: Math.round(7800 * gearScale),
      maxHp: Math.round(78000 * gearScale),
      maxQi: Math.round(24000 * gearScale),
      critRate: Number((0.06 + bp.order * 0.008).toFixed(3)),
      dodgeRate: Number((0.05 + bp.order * 0.007).toFixed(3)),
      element: bp.element,
      elementDmg: Math.round(3200 * gearScale),
    },
    sourceHint: `工坊炼器（${bp.mapName}特产：${bp.resource.name}）`,
    modId: 'perfect_zhetian',
  };

  // 2. Gathering action for unique regional resource
  VOLUME3_EIGHT_REGIONS_GATHERING.push({
    id: bp.resource.gatherId,
    skillId: bp.resource.gatherSkill,
    name: bp.resource.gatherName,
    description: `在【${bp.mapName}】采集独有特产「${bp.resource.name}」。`,
    reqLevel: bp.resource.gatherReqLv,
    durationSec: 5.5 + bp.order * 0.3,
    xpGain: 420 + bp.order * 95,
    masteryXpGain: 68 + bp.order * 12,
    outputItemId: bp.resource.itemId,
    outputQty: [1, 2],
    rareDrop: { itemId: 'ore_immortal_gold', chance: 0.14 },
    modId: 'perfect_zhetian',
  });

  // 3. Crafting recipe using the unique regional resource
  VOLUME3_EIGHT_REGIONS_RECIPES.push({
    id: bp.resource.craftId,
    skillId: 'artifactForging',
    name: bp.resource.craftOutputName,
    description: `以【${bp.shortName}】独有灵材「${bp.resource.name}」与九天仙金精炼而成。`,
    reqLevel: 14 + bp.order * 2,
    durationSec: 8.5 + bp.order * 0.4,
    xpGain: 2600 + bp.order * 480,
    masteryXpGain: 240 + bp.order * 35,
    ingredients: [
      { itemId: bp.resource.itemId, count: 4 },
      { itemId: 'ore_immortal_gold', count: 3 },
    ],
    outputItemId: bp.resource.craftOutputId,
    outputQty: 1,
    categoryLabel: `八域专属·${bp.shortName}`,
    modId: 'perfect_zhetian',
  });

  // 4. Map definition with Safe + Adventure + Secret Realm sub-areas
  VOLUME3_EIGHT_REGIONS_MAPS[bp.id] = {
    id: bp.id,
    name: bp.mapName,
    type: 'adventure',
    zoneType: bp.order === 8 ? 'historical_trial' : 'adventure',
    stage: 'immortal',
    dangerLevel: bp.dangerLevel,
    recommendedRealmIndex: bp.order <= 2 ? 18 : bp.realmIndex,
    recommendedPower: bp.recommendedPower,
    description: bp.description,
    flavorText: bp.flavorText,
    eraId: 'luan_gu_wilderness',
    modId: 'perfect_zhetian',
    regionGroup: 'eight_regions',
    regionOrder: bp.order,
    regionTheme: bp.theme,
    prereqMapIds: [bp.prereqMapId],
    specialRuleSummary: `下界八域第 ${bp.order} 域（含安全区 / 冒险区 / 秘境区）；已通关后重复探索存在递减收益，防止无限刷取。`,
    subAreas: [
      {
        id: safeSubId,
        name: bp.safeSubName,
        dangerHint: '安全休整 · NPC向导与补给',
        summary: '休整回复气血灵气，并与区域向导及记史官交谈接取任务。',
      },
      {
        id: advSubId,
        name: bp.advSubName,
        dangerHint: '野外探索 · 普通怪与太古遗种',
        summary: '清剿区域妖兽与太古遗种，采集独有特产并触发解谜与支线。',
      },
      {
        id: secretSubId,
        name: bp.secretSubName,
        dangerHint: '秘境深处 · 核心首领与隐藏事件',
        summary: '迎战区域核心首领、破解第二重古禁并探寻隐藏机缘。',
      },
    ],
    unlockCondition: {
      minRealmIndex: bp.realmIndex - 1,
      requireImmortal: true,
      requiredPlotFlags: [bp.prereqFlag],
    },
    gatheringIds: [bp.resource.gatherId],
    specialResources: [bp.resource.name, '九天仙金', '太古遗种精血'],
  };

  // 5. NPCs (2 per region)
  VOLUME3_EIGHT_REGIONS_NPCS[bp.guideNpc.id] = {
    id: bp.guideNpc.id,
    name: bp.guideNpc.name,
    role: bp.guideNpc.role,
    mapId: bp.id,
    greeting: bp.guideNpc.greeting,
    services: ['quest', 'heal', 'shop'],
    shopItems: [
      { itemId: 'potion_major_heal', price: 18000, currency: 'copper' },
      { itemId: bp.resource.itemId, price: 6500 + bp.order * 1200, currency: 'copper' },
    ],
    modId: 'perfect_zhetian',
  };
  VOLUME3_EIGHT_REGIONS_NPCS[bp.keeperNpc.id] = {
    id: bp.keeperNpc.id,
    name: bp.keeperNpc.name,
    role: bp.keeperNpc.role,
    mapId: bp.id,
    greeting: bp.keeperNpc.greeting,
    services: ['quest'],
    modId: 'perfect_zhetian',
  };

  // 6. Monsters (Normal + Archaic Ferocious Beast Elite + Core Regional Boss)
  const xpBase = 780000 * Math.pow(1.32, bp.order - 1);
  const cultBase = 6500000 * Math.pow(1.38, bp.order - 1);
  const copperBase = 240000 * Math.pow(1.28, bp.order - 1);

  VOLUME3_EIGHT_REGIONS_MONSTERS[bp.normalMob.id] = {
    id: bp.normalMob.id,
    name: bp.normalMob.name,
    tier: 'normal',
    mapId: bp.id,
    level: bp.normalMob.level,
    hp: bp.normalMob.hp,
    atk: bp.normalMob.atk,
    def: bp.normalMob.def,
    attackSpeed: bp.normalMob.speed,
    hitRate: 0.97,
    dodgeRate: bp.normalMob.dodge,
    element: bp.element,
    xpReward: Math.round(xpBase),
    cultivationReward: Math.round(cultBase),
    copperReward: [Math.round(copperBase * 0.8), Math.round(copperBase * 1.25)],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: bp.resource.itemId, chance: 0.6, minQty: 1, maxQty: 2 },
      { itemId: 'ore_immortal_gold', chance: 0.45, minQty: 1, maxQty: 2 },
      { itemId: 'mat_primordial_blood', chance: 0.55, minQty: 1, maxQty: 2 },
    ],
    description: bp.normalMob.desc,
    modId: 'perfect_zhetian',
  };

  VOLUME3_EIGHT_REGIONS_MONSTERS[bp.eliteMob.id] = {
    id: bp.eliteMob.id,
    name: bp.eliteMob.name,
    title: '太古遗种',
    tier: 'elite',
    mapId: bp.id,
    level: bp.eliteMob.level,
    hp: bp.eliteMob.hp,
    atk: bp.eliteMob.atk,
    def: bp.eliteMob.def,
    attackSpeed: bp.eliteMob.speed,
    hitRate: 0.98,
    dodgeRate: bp.eliteMob.dodge,
    element: bp.element,
    xpReward: Math.round(xpBase * 1.65),
    cultivationReward: Math.round(cultBase * 1.8),
    copperReward: [Math.round(copperBase * 1.5), Math.round(copperBase * 2.2)],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: bp.resource.itemId, chance: 0.88, minQty: 2, maxQty: 3 },
      { itemId: 'mat_xiangu_essence', chance: 0.48, minQty: 1, maxQty: 2 },
      { itemId: 'item_vgr_stele_fragment', chance: 0.35, minQty: 1, maxQty: 1 },
    ],
    description: bp.eliteMob.desc,
    modId: 'perfect_zhetian',
  };

  VOLUME3_EIGHT_REGIONS_MONSTERS[bp.bossMob.id] = {
    id: bp.bossMob.id,
    name: bp.bossMob.name,
    title: bp.bossMob.title,
    tier: 'boss',
    mapId: bp.id,
    level: bp.bossMob.level,
    hp: bp.bossMob.hp,
    atk: bp.bossMob.atk,
    def: bp.bossMob.def,
    attackSpeed: bp.bossMob.speed,
    hitRate: 0.98,
    dodgeRate: bp.bossMob.dodge,
    element: bp.element,
    xpReward: Math.round(xpBase * 2.8),
    cultivationReward: Math.round(cultBase * 3.4),
    copperReward: [Math.round(copperBase * 2.8), Math.round(copperBase * 4.2)],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: bp.resource.itemId, chance: 1.0, minQty: 3, maxQty: 5 },
      { itemId: 'mat_xiangu_essence', chance: 0.85, minQty: 2, maxQty: 3 },
      { itemId: bp.resource.craftOutputId, chance: 0.22, minQty: 1, maxQty: 1 },
      { itemId: 'item_vgr_comprehension_scroll', chance: 0.35, minQty: 1, maxQty: 1 },
    ],
    description: bp.bossMob.desc,
    modId: 'perfect_zhetian',
  };

  // 7. Historical / Character Clue (1 per region)
  VOLUME3_EIGHT_REGIONS_CLUES.push({
    id: bp.clue.id,
    title: bp.clue.title,
    mapId: bp.id,
    eraId: 'luan_gu_wilderness',
    minRealmIndex: bp.realmIndex - 1,
    shortHint: bp.clue.shortHint,
    discoveryText: bp.clue.discoveryText,
    relatedCharacterIds: bp.clue.relatedCharacterIds,
    grantsPlotFlag: `flag_${bp.clue.id}`,
    rewardCultivationXp: Math.round(cultBase * 1.4),
  });

  // 8. Two distinct Puzzles per region (16 puzzles total)
  VOLUME3_EIGHT_REGIONS_PUZZLES[bp.puzzle1.id] = {
    id: bp.puzzle1.id,
    title: bp.puzzle1.title,
    mapId: bp.id,
    nodeId: `node_${bp.id}_m3`,
    type: bp.puzzle1.type,
    category: 'main',
    description: bp.puzzle1.prompt,
    clueNotes: [`${bp.shortName}解谜线索一：${bp.puzzle1.hints[0]}`],
    hints: bp.puzzle1.hints,
    stages: [
      {
        title: bp.puzzle1.title,
        prompt: bp.puzzle1.prompt,
        mode: 'select',
        options: bp.puzzle1.options,
        solution: bp.puzzle1.solution,
      },
    ],
    rewards: {
      copper: Math.round(copperBase * 0.9),
      cultivationXp: Math.round(cultBase * 0.9),
      items: [{ itemId: bp.resource.itemId, count: 1 }],
      perfectBonusCopper: Math.round(copperBase * 0.4),
    },
    modId: 'perfect_zhetian',
  };

  VOLUME3_EIGHT_REGIONS_PUZZLES[bp.puzzle2.id] = {
    id: bp.puzzle2.id,
    title: bp.puzzle2.title,
    mapId: bp.id,
    nodeId: `node_${bp.id}_m4`,
    type: bp.puzzle2.type,
    category: 'main',
    description: bp.puzzle2.prompt,
    clueNotes: [`${bp.shortName}解谜线索二：${bp.puzzle2.hints[0]}`],
    hints: bp.puzzle2.hints,
    stages: [
      {
        title: bp.puzzle2.title,
        prompt: bp.puzzle2.prompt,
        mode: 'select',
        options: bp.puzzle2.options,
        solution: bp.puzzle2.solution,
      },
    ],
    rewards: {
      copper: Math.round(copperBase * 1.1),
      cultivationXp: Math.round(cultBase * 1.2),
      items: [{ itemId: bp.resource.itemId, count: 2 }],
      perfectBonusCopper: Math.round(copperBase * 0.5),
    },
    modId: 'perfect_zhetian',
  };

  // 9. Exploration Nodes: 5 Main + 3 Side (explicitly tagged original extension) + 2 Hidden = 10 per region!
  const m1 = `node_${bp.id}_m1`;
  const m2 = `node_${bp.id}_m2`;
  const m3 = `node_${bp.id}_m3`;
  const m4 = `node_${bp.id}_m4`;
  const m5 = `node_${bp.id}_m5`;

  VOLUME3_EIGHT_REGIONS_NODES.push(
    // Main 1: Safe hub NPC dialogue
    {
      id: m1,
      mapId: bp.id,
      subAreaId: safeSubId,
      title: bp.mainTitles[0],
      category: 'main',
      actionType: 'npc_dialogue',
      requireOnMap: true,
      targetNpcId: bp.guideNpc.id,
      requiredFlags: [bp.prereqFlag],
      npcDialogue: {
        buttonLabel: `拜访${bp.guideNpc.name}`,
        speakerLine: bp.guideNpc.greeting,
        replyLine: `多谢指点，我这便深入${bp.shortName}查探古迹与遗种动向。`,
      },
      summary: `亲赴【${bp.safeSubName}】拜访【${bp.guideNpc.name}】，了解${bp.shortName}地脉与特产分布。`,
      narrative: `在${bp.guideNpc.name}的指引下，你摸清了${bp.shortName}安全区、冒险区与秘境的格局。`,
      rewards: {
        copper: Math.round(copperBase * 0.6),
        cultivationXp: Math.round(cultBase * 0.6),
        items: [{ itemId: bp.resource.itemId, count: 1 }],
      },
      modId: 'perfect_zhetian',
    },
    // Main 2: Adventure area normal combat clear
    {
      id: m2,
      mapId: bp.id,
      subAreaId: advSubId,
      title: bp.mainTitles[1],
      category: 'main',
      actionType: 'combat_clear',
      requiredNodes: [m1],
      requiredKills: { monsterId: bp.normalMob.id, count: 3 },
      summary: `在【${bp.advSubName}】击败 3 只「${bp.normalMob.name}」，开辟深入秘境的通路。`,
      narrative: `经历一番激战，${bp.advSubName}的阻碍已清，通往古阵遗迹的道路清晰浮现。`,
      rewards: {
        copper: Math.round(copperBase * 0.85),
        cultivationXp: Math.round(cultBase * 0.9),
      },
      modId: 'perfect_zhetian',
    },
    // Main 3: Puzzle 1
    {
      id: m3,
      mapId: bp.id,
      subAreaId: advSubId,
      title: bp.mainTitles[2],
      category: 'main',
      actionType: 'puzzle_trial',
      requiredNodes: [m2],
      puzzleId: bp.puzzle1.id,
      summary: `破解【${bp.puzzle1.title}】，获取深入【${bp.secretSubName}】的指引。`,
      narrative: `第一重古禁迎刃而解，${bp.shortName}秘境入口的灵光冲天而起。`,
      rewards: {
        copper: Math.round(copperBase * 1.0),
        cultivationXp: Math.round(cultBase * 1.1),
        clueIds: [bp.clue.id],
      },
      modId: 'perfect_zhetian',
    },
    // Main 4: Puzzle 2
    {
      id: m4,
      mapId: bp.id,
      subAreaId: secretSubId,
      title: bp.mainTitles[3],
      category: 'main',
      actionType: 'puzzle_trial',
      requiredNodes: [m3],
      puzzleId: bp.puzzle2.id,
      summary: `在【${bp.secretSubName}】破解【${bp.puzzle2.title}】，唤醒区域核心首领战台。`,
      narrative: `秘境古禁彻底打开，【${bp.bossMob.name}】的浩瀚威压自深殿涌出！`,
      rewards: {
        copper: Math.round(copperBase * 1.2),
        cultivationXp: Math.round(cultBase * 1.3),
      },
      modId: 'perfect_zhetian',
    },
    // Main 5: Core Regional Boss Clear -> unlocks next region!
    {
      id: m5,
      mapId: bp.id,
      subAreaId: secretSubId,
      title: bp.mainTitles[4],
      category: 'main',
      actionType: 'combat_clear',
      requiredNodes: [m4],
      requiredKills: { monsterId: bp.bossMob.id, count: 1 },
      summary: `击败【${bp.bossMob.name}】，彻底贯通【${bp.mapName}】并解锁下一古域通路！`,
      narrative: `【${bp.bossMob.name}】轰然伏诛，${bp.shortName}古阵重归清明，通往下一古域的星光古道正式点亮！`,
      rewards: {
        copper: Math.round(copperBase * 2.4),
        spiritStones: 180 + bp.order * 40,
        cultivationXp: Math.round(cultBase * 2.8),
        items: [{ itemId: bp.resource.itemId, count: 3 }],
        plotFlags: [bp.clearFlag],
      },
      modId: 'perfect_zhetian',
    },
    // Side 1: Resource gather hand-in [游戏原创扩展]
    {
      id: `node_${bp.id}_s1`,
      mapId: bp.id,
      subAreaId: safeSubId,
      title: bp.sideTitles[0],
      category: 'side',
      actionType: 'gather_handin',
      requireOnMap: true,
      targetNpcId: bp.guideNpc.id,
      suggestedSkillId: bp.resource.gatherSkill,
      requiredNodes: [m1],
      requiredItems: [{ itemId: bp.resource.itemId, count: 2, consume: true }],
      npcDialogue: {
        buttonLabel: `交付${bp.resource.name}×2`,
        speakerLine: `这正是${bp.shortName}最纯净的「${bp.resource.name}」，有了它，营地防线与传送阵便稳固多了！`,
        replyLine: '举手之劳，愿八域安宁。',
      },
      summary: `[游戏原创扩展] 采集或搜集「${bp.resource.name}」×2，交付给【${bp.guideNpc.name}】获取额外报酬。`,
      narrative: `交付特产后，${bp.guideNpc.name}向你回赠了丰厚修为与灵石。`,
      rewards: {
        copper: Math.round(copperBase * 1.1),
        cultivationXp: Math.round(cultBase * 1.0),
        spiritStones: 60 + bp.order * 15,
      },
      isOriginalExtension: true,
      modId: 'perfect_zhetian',
    },
    // Side 2: Archaic Ferocious Beast Elite hunt [游戏原创扩展]
    {
      id: `node_${bp.id}_s2`,
      mapId: bp.id,
      subAreaId: advSubId,
      title: bp.sideTitles[1],
      category: 'side',
      actionType: 'combat_clear',
      requiredNodes: [m1],
      requiredKills: { monsterId: bp.eliteMob.id, count: 2 },
      summary: `[游戏原创扩展] 讨伐 2 头「${bp.eliteMob.name}」，收集太古遗种血脉历练心得。`,
      narrative: `连克两头太古遗种，你在实战中对${bp.shortName}凶兽的搏杀节律有了更深体悟。`,
      rewards: {
        copper: Math.round(copperBase * 1.35),
        cultivationXp: Math.round(cultBase * 1.4),
        items: [{ itemId: 'item_vgr_stele_fragment', count: 1 }],
      },
      isOriginalExtension: true,
      modId: 'perfect_zhetian',
    },
    // Side 3: Lore Keeper NPC dialogue [游戏原创扩展]
    {
      id: `node_${bp.id}_s3`,
      mapId: bp.id,
      subAreaId: secretSubId,
      title: bp.sideTitles[2],
      category: 'side',
      actionType: 'npc_dialogue',
      requireOnMap: true,
      targetNpcId: bp.keeperNpc.id,
      requiredNodes: [m2],
      npcDialogue: {
        buttonLabel: `与${bp.keeperNpc.name}论古史`,
        speakerLine: bp.keeperNpc.greeting,
        replyLine: '多谢前辈告知，这些秘辛我定铭记于心。',
      },
      summary: `[游戏原创扩展] 拜访【${bp.keeperNpc.name}】，收集${bp.shortName}风物秘闻与人物线索。`,
      narrative: `从${bp.keeperNpc.name}口中，你补全了${bp.shortName}的一段珍贵古史见闻。`,
      rewards: {
        copper: Math.round(copperBase * 0.9),
        cultivationXp: Math.round(cultBase * 0.95),
        clueIds: [bp.clue.id],
      },
      isOriginalExtension: true,
      modId: 'perfect_zhetian',
    },
    // Hidden 1: Timed observation hidden event
    {
      id: `node_${bp.id}_h1`,
      mapId: bp.id,
      subAreaId: secretSubId,
      title: bp.hiddenTitles[0],
      category: 'hidden',
      actionType: 'timed_observation',
      requireMapABComplete: true,
      requireOnMap: true,
      observationDurationSec: 180,
      requiredNodes: [m5],
      summary: `【${bp.shortName}全 A/B 完成后显现】亲赴【${bp.secretSubName}】静心感应远古气机 3 分钟，发掘隐秘奇遇。`,
      narrative: `三分钟潜心感应后，一道跨越岁月的微弱道韵落入识海，赋予你意外的虚神悟道收获。`,
      rewards: {
        copper: Math.round(copperBase * 1.8),
        spiritStones: 120 + bp.order * 25,
        cultivationXp: Math.round(cultBase * 2.0),
        items: [{ itemId: 'item_vgr_comprehension_scroll', count: 1 }],
        plotFlags: [`flag_${bp.id}_hidden1`],
      },
      modId: 'perfect_zhetian',
    },
    // Hidden 2: Second hidden event (elite + resource resonance)
    {
      id: `node_${bp.id}_h2`,
      mapId: bp.id,
      subAreaId: secretSubId,
      title: bp.hiddenTitles[1],
      category: 'hidden',
      actionType: 'gather_handin',
      requireMapABComplete: true,
      requireOnMap: true,
      targetNpcId: bp.keeperNpc.id,
      requiredNodes: [`node_${bp.id}_h1`],
      requiredItems: [{ itemId: bp.resource.itemId, count: 2, consume: true }],
      npcDialogue: {
        buttonLabel: `以${bp.resource.name}印证隐藏秘刻`,
        speakerLine: `竟然能引动${bp.shortName}最深处的隐藏古刻！这枚珍藏多年的虚神悟道玉简与仙金便赠予有缘人吧！`,
        replyLine: '原来八域深处竟暗藏如此遥远的因果伏笔……',
      },
      summary: `【完成本域第一重隐藏后显现】携「${bp.resource.name}」×2 寻【${bp.keeperNpc.name}】开启第二重隐藏事件。`,
      narrative: `隐藏秘刻彻底显现，你收获了珍稀灵材与一段指向更高古史的悬念伏笔。`,
      rewards: {
        copper: Math.round(copperBase * 2.1),
        spiritStones: 160 + bp.order * 30,
        cultivationXp: Math.round(cultBase * 2.4),
        items: [
          { itemId: 'ore_immortal_gold', count: 2 },
          { itemId: 'item_vgr_stele_fragment', count: 2 },
        ],
        plotFlags: [`flag_${bp.id}_hidden2`],
      },
      modId: 'perfect_zhetian',
    }
  );

  // 10. Main + Side Quests (16 quests across the 8 regions)
  VOLUME3_EIGHT_REGIONS_QUESTS.push(
    {
      id: `q_r3_${bp.id}_main`,
      title: bp.mainQuestTitle,
      type: 'main',
      giverNpcId: bp.guideNpc.id,
      description: `深入【${bp.mapName}】，清剿魔物、解开古禁并击败核心首领【${bp.bossMob.name}】。`,
      reqRealmIndex: bp.realmIndex - 1,
      modId: 'perfect_zhetian',
      objectives: [
        { type: 'kill', targetId: bp.normalMob.id, targetName: bp.normalMob.name, required: 3 },
        { type: 'boss', targetId: bp.bossMob.id, targetName: bp.bossMob.name, required: 1 },
      ],
      rewards: {
        copper: Math.round(copperBase * 2.0),
        cultivationXp: Math.round(cultBase * 2.2),
        spiritStones: 150 + bp.order * 35,
        items: [{ itemId: bp.resource.itemId, count: 2 }],
        plotFlags: [bp.clearFlag],
      },
    },
    {
      id: `q_r3_${bp.id}_side`,
      title: bp.sideQuestTitle,
      type: 'side',
      giverNpcId: bp.guideNpc.id,
      description: `[游戏原创扩展] 协助【${bp.guideNpc.name}】收集【${bp.resource.name}】×3 并讨伐 2 头太古遗种【${bp.eliteMob.name}】。`,
      reqRealmIndex: bp.realmIndex - 1,
      modId: 'perfect_zhetian',
      isOriginalExtension: true,
      objectives: [
        { type: 'gather', targetId: bp.resource.itemId, targetName: bp.resource.name, required: 3 },
        { type: 'kill', targetId: bp.eliteMob.id, targetName: bp.eliteMob.name, required: 2 },
      ],
      rewards: {
        copper: Math.round(copperBase * 1.6),
        cultivationXp: Math.round(cultBase * 1.6),
        spiritStones: 90 + bp.order * 20,
        items: [{ itemId: 'item_vgr_stele_fragment', count: 2 }],
      },
    }
  );
}
