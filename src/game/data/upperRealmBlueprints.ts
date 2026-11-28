import {
  ElementType,
  EquipmentSlot,
  PuzzleDefinition,
  SkillId,
  UpperProvinceMistEntry,
} from '../types';

export interface UpperProvinceBlueprint {
  id: string;
  order: number;
  group: 'upper_provinces' | 'xiangu_ruins';
  shortName: string;
  mapName: string;
  theme: string;
  isOriginalProvince?: boolean;
  factionIds: string[];
  element: ElementType;
  dangerLevel: number;
  realmIndex: number;
  recommendedPower: number;
  prereqMapId?: string;
  prereqFlag: string;
  clearFlag: string;
  description: string;
  flavorText: string;
  specialRule: string;
  subAreas: {
    cityOrSafe: { name: string; summary: string };
    sectOrClan: { name: string; summary: string };
    adventure: { name: string; summary: string };
    secretOrRuin: { name: string; summary: string };
  };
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
    craftSlot: EquipmentSlot;
    craftDesc: string;
  };
  normalMob: {
    id: string;
    name: string;
    desc: string;
    level: number;
    hp: number;
    atk: number;
    def: number;
    speed: number;
    dodge: number;
  };
  eliteMob: {
    id: string;
    name: string;
    title: string;
    desc: string;
    level: number;
    hp: number;
    atk: number;
    def: number;
    speed: number;
    dodge: number;
  };
  bossMob: {
    id: string;
    name: string;
    title: string;
    desc: string;
    level: number;
    hp: number;
    atk: number;
    def: number;
    speed: number;
    dodge: number;
  };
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
    stages: PuzzleDefinition['stages'];
    hints: [string, string, string];
  };
  puzzle2: {
    id: string;
    title: string;
    type: PuzzleDefinition['type'];
    stages: PuzzleDefinition['stages'];
    hints: [string, string, string];
  };
  mainTitles: [string, string, string, string, string];
  sideTitles: [string, string, string];
  hiddenTitles: [string, string];
}

export const VOLUME4_PROVINCE_CHAIN: string[] = [
  'upper_ascension_gate',
  'prov_fire_state',
  'prov_stone_state',
  'prov_herb_state',
  'prov_clan_state',
  'prov_beast_state',
  'prov_battle_state',
  'prov_sin_celestial',
  'upper_celestial_academy',
];

export const VOLUME4_XIANGU_RUINS_CHAIN: string[] = [
  'xiangu_layer1_outer',
  'xiangu_layer2_battlefield',
  'xiangu_layer3_inheritance',
  'xiangu_layer4_core',
];

export const VOLUME4_ALL_MAP_CHAIN: string[] = [
  ...VOLUME4_PROVINCE_CHAIN,
  ...VOLUME4_XIANGU_RUINS_CHAIN,
];

export const VOLUME4_PROVINCE_BLUEPRINTS: UpperProvinceBlueprint[] = [
  {
    id: 'upper_ascension_gate',
    order: 1,
    group: 'upper_provinces',
    shortName: '接引古殿',
    mapName: '三千道州·上界接引古殿',
    theme: '跨界空间通道 · 上界法则适应 · 初入道州立足',
    factionIds: ['fac_tianbao_guild', 'fac_butian'],
    element: 'metal',
    dangerLevel: 21,
    realmIndex: 19,
    recommendedPower: 2800000,
    prereqMapId: 'region_xuan',
    prereqFlag: 'flag_v4_upper_realm_entered',
    clearFlag: 'flag_v4_gate_cleared',
    description:
      '穿越下界八域太玄天门后踏足的第一处上界古殿。此处天地灵气浓郁十倍，法则威压远胜下界，来自三千道州的商行执事与古老道统巡察使皆在此甄别下界飞升者。',
    flavorText: '抬头望去，三千道州星图在苍穹缓缓流转——昔日下界强者，在此地不过初登浩瀚大舞台。',
    specialRule: '上界初入过渡区：普通怪强度平缓衔接下界玄域（不碾压下界终章首领），完成校准即开启火州。',
    subAreas: {
      cityOrSafe: { name: '接引古殿·青铜登仙坪（城池安全区）', summary: '调息适应上界法则，领取道州星图简册。' },
      sectOrClan: { name: '天宝商行接引驿站（商会驻地）', summary: '与商行管事互通有无，初识各大道统格局。' },
      adventure: { name: '虚空界壁裂谷（冒险区域）', summary: '清剿空间通道虚空异兽与界壁道傀。' },
      secretOrRuin: { name: '上古跨界碑林（古代遗迹）', summary: '勘察历代下界天骄留下的渡界铭文与传送祭坛。' },
    },
    guideNpc: {
      id: 'npc_v4_gate_envoy',
      name: '上界接引使·白衣执事',
      role: '三千道州接引古殿守阁人',
      greeting: '能持鲲鹏印记、过虚神试炼并踏破八域天门而上者百年难遇。先调伏上界灵压，再入火州历练！',
    },
    keeperNpc: {
      id: 'npc_v4_gate_merchant',
      name: '万州行商·金算盘',
      role: '天宝万州商行外事管事',
      greeting: '初来上界缺灵材？只要完成我行委托，三千道州各域特产皆有替代门路，绝不教修士困死一隅！',
    },
    resource: {
      itemId: 'mat_v4_ascension_crystal',
      name: '界壁星髓晶',
      desc: '上下界空间通道交汇凝结的星辉神晶，可中和上界法则威压并锻造上界初阶法宝。',
      gatherId: 'gather_v4_ascension_crystal',
      gatherSkill: 'mining',
      gatherReqLv: 62,
      gatherName: '开采界壁星髓晶',
      craftId: 'craft_v4_gate_cloak',
      craftOutputId: 'eq_v4_ascension_cloak',
      craftOutputName: '渡界星辉道袍',
      craftSlot: 'cloak',
      craftDesc: '以界壁星髓晶织就的上界披风，可平稳过渡下界与上界法则差异。',
    },
    normalMob: { id: 'mob_v4_gate_wraith', name: '界壁虚空灵傀', desc: '游荡于空间通道边缘的古老护殿道傀。', level: 214, hp: 19200000, atk: 535000, def: 295000, speed: 1.15, dodge: 0.18 },
    eliteMob: { id: 'mob_v4_gate_hound', name: '太古遗种·裂界星獒', title: '空间通道精英', desc: '吞吐空间碎片的太古星獒，擅长突袭闪击。', level: 218, hp: 28500000, atk: 720000, def: 390000, speed: 1.2, dodge: 0.21 },
    bossMob: { id: 'boss_v4_gate_warden', name: '青铜接引古尊影', title: '接引古殿守关首领', desc: '上古接引古殿留存的法则试炼战影，击败它即开启火州。', level: 222, hp: 41500000, atk: 980000, def: 530000, speed: 1.22, dodge: 0.2 },
    clue: {
      id: 'clue_v4_gate_map',
      title: '三千道州初览星碑',
      shortHint: '青铜登仙坪后方的星碑刻录着三千道州版图，以及先一步登临上界的下界年轻背影。',
      discoveryText: '星碑光影闪现：石昊已先一步跨界踏入上界，在火州掀起波澜；天神书院与仙古遗地名号自云端传来。',
      relatedCharacterIds: ['char_shi_hao', 'char_meng_tianzheng'],
    },
    puzzle1: {
      id: 'puz_v4_gate_calibrate',
      title: '上界法则·灵脉调频阵',
      type: 'array',
      stages: [{
        prompt: '初临上界灵压骤增，如何引导丹田灵力与上界十倍灵气达成平衡？',
        mode: 'select',
        options: [
          { id: 'c1', label: '先散去虚浮灵力，以五行吐纳循序引入界壁星髓', detail: '经脉温润通透，上界法则压制化为助力' },
          { id: 'c2', label: '强行吞噬狂暴上界灵潮冲击经脉', detail: '经脉震荡受损，调频失败' },
          { id: 'c3', label: '封闭灵海拒绝吐纳上界灵气', detail: '法则排斥愈烈，寸步难行' },
        ],
        solution: ['c1'],
      }],
      hints: ['方向提示：宜疏导不宜蛮冲。', '规则提示：循序吐纳并借界壁星髓调和。', '答案提示：选【先散去虚浮灵力，以五行吐纳循序引入界壁星髓】。'],
    },
    puzzle2: {
      id: 'puz_v4_gate_portal',
      title: '青铜界碑·道州星标定向',
      type: 'stele',
      stages: [{
        prompt: '接引祭坛刻有三大星标，哪一处是适合下界初入者落脚的首选道州？',
        mode: 'select',
        options: [
          { id: 'p1', label: '火州赤渊星标（灵气炽盛，多有下界来客与火桑故迹）', detail: '星门亮起赤金霞光，通往火州古路洞开！' },
          { id: 'p2', label: '无人荒寂死星标', detail: '通道坍塌无法落脚' },
          { id: 'p3', label: '直冲九天十地禁域星标', detail: '修为远未至彼境，被天道法则拒止' },
        ],
        solution: ['p1'],
      }],
      hints: ['方向提示：火州是诸多年轻天骄进入上界后的首站之一。', '规则提示：选择火州赤渊星标。', '答案提示：选【火州赤渊星标】。'],
    },
    mainTitles: ['青铜登仙坪·拜访上界接引使', '虚空裂谷·清剿界壁灵傀适应法则', '灵脉调频阵·化解上界十倍灵压', '青铜界碑·定向火州赤渊星标', '接引终考·击败青铜接引古尊影'],
    sideTitles: ['商行见闻·与金算盘商议三千州补给线', '古碑拓印·寻访先登者石昊的留字残痕', '星髓采掘·收集界壁星髓晶巩固道基'],
    hiddenTitles: ['通道暗纹·倾听跨界虚空中的仙古回响', '接引秘龛·发掘上古散修遗留的道州手札'],
  },
  {
    id: 'prov_fire_state',
    order: 2,
    group: 'upper_provinces',
    shortName: '火州',
    mapName: '三千道州·火州赤渊',
    theme: '离火圣土 · 补天教与炎道大教并立 · 火桑与青月焰线索',
    factionIds: ['fac_butian', 'fac_tianbao_guild'],
    element: 'fire',
    dangerLevel: 22,
    realmIndex: 19,
    recommendedPower: 3300000,
    prereqMapId: 'upper_ascension_gate',
    prereqFlag: 'flag_v4_gate_cleared',
    clearFlag: 'flag_v4_prov_fire_cleared',
    description:
      '三千道州中最负盛名的火道大州之一。赤色火山连绵万里，补天教外阁与赤炎古城鼎足而立，更有传闻称青月焰与昔日火桑林的气息曾在此州一闪而过。',
    flavorText: '火州赤云翻涌，城楼高悬补天教旗幡——初入上界的你，第一次直面道统林立的浩瀚气象。',
    specialRule: '火道共振区域：火行与阴阳流派在此战意激昂；完成火州主线开启石州太古矿域。',
    subAreas: {
      cityOrSafe: { name: '赤炎古城·离火客栈（城池安全区）', summary: '休整并听取火州天骄动向与各教悬赏。' },
      sectOrClan: { name: '补天教火州别院（宗门驻地）', summary: '拜会补天教执事，探寻月婵与清漪主次身传闻。' },
      adventure: { name: '赤渊焚火原（冒险区域）', summary: '狩猎火脉古兽与太古火鸦遗种，采集赤渊神火晶。' },
      secretOrRuin: { name: '青月古火坛（秘境遗迹）', summary: '破译古代离火阵法，印证青月焰与仙古火道残篇。' },
    },
    guideNpc: { id: 'npc_v4_fire_envoy', name: '赤炎城巡礼使·炎明轩', role: '火州古城引路人', greeting: '火州乃上界离火重地。近来传闻有下界少年天骄“荒”在火州掀起波澜，连补天教主次身之争都被牵动！' },
    keeperNpc: { id: 'npc_v4_fire_butian', name: '补天教外阁师姐·苏素月', role: '补天教火州别院执事', greeting: '我补天教素重道心圆融。主身月婵与次身清漪虽同源一脉，却各有因果机缘，外人切莫轻言偏袒。' },
    resource: {
      itemId: 'mat_v4_fire_divine_crystal',
      name: '赤渊神火晶',
      desc: '火州地火深处凝炼的赤金晶核，乃火州炼器与补天教委托核心特产。',
      gatherId: 'gather_v4_fire_divine_crystal',
      gatherSkill: 'mining',
      gatherReqLv: 64,
      gatherName: '开采赤渊神火晶',
      craftId: 'craft_v4_fire_ring',
      craftOutputId: 'eq_v4_fire_state_ring',
      craftOutputName: '赤渊离火道戒',
      craftSlot: 'ring1',
      craftDesc: '以赤渊神火晶与九天仙金精炼的上界火道法戒，爆发与火行穿透出众。',
    },
    normalMob: { id: 'mob_v4_fire_crow', name: '赤渊三足火鸦', desc: '栖息于火州火山岩浆湖畔的炽烈妖禽。', level: 220, hp: 22000000, atk: 610000, def: 335000, speed: 1.18, dodge: 0.19 },
    eliteMob: { id: 'mob_v4_fire_qilin', name: '太古遗种·焚天火麟', title: '火州赤渊精英', desc: '身披赤鳞火甲的太古遗种火麟，烈焰护体。', level: 224, hp: 33500000, atk: 830000, def: 460000, speed: 1.21, dodge: 0.2 },
    bossMob: { id: 'boss_v4_fire_sovereign', name: '赤渊古火尊影', title: '火州区域首领 · 青月古坛守灵', desc: '镇守火州青月古火坛的离火尊者战魂，周身流转青白与赤金双火。', level: 228, hp: 48000000, atk: 1120000, def: 615000, speed: 1.24, dodge: 0.21 },
    clue: {
      id: 'clue_v4_fire_yuechan_qingyi',
      title: '火州青月焰：主次身双影之谜',
      shortHint: '青月古火坛石壁上并立着两道容颜相似却气质迥异的月华残影。',
      discoveryText: '补天教密卷记载：月婵主身与清漪次身本出一源，却因下界荒域因果各自生出独立道心，既互为镜影又暗藏独立之争。',
      relatedCharacterIds: ['char_yue_chan', 'char_qing_yi', 'char_shi_hao'],
    },
    puzzle1: {
      id: 'puz_v4_fire_dual_flame',
      title: '青月古坛·赤青双火调和',
      type: 'environment',
      stages: [{
        prompt: '古坛同时涌出「赤渊地火」与「青月冷焰」，需选取哪两枚古符同时镇压阵眼？',
        mode: 'elements',
        options: [
          { id: 'f_water', label: '玄水柔符', detail: '以柔克刚，收敛赤渊狂火' },
          { id: 'f_moon', label: '太阴映月符', detail: '与青月冷焰同频共鸣' },
          { id: 'f_oil', label: '烈油爆燃符', detail: '引爆火坛反噬阵台' },
        ],
        solution: ['f_water', 'f_moon'],
      }],
      hints: ['方向提示：双火一炽一冷，兼顾收敛与共鸣。', '规则提示：选择「玄水柔符」与「太阴映月符」。', '答案提示：勾选【玄水柔符】和【太阴映月符】提交。'],
    },
    puzzle2: {
      id: 'puz_v4_fire_stele',
      title: '火州古道·火桑故人残笺',
      type: 'stele',
      stages: [{
        prompt: '石碑哪一句古训暗指通往石州太古矿域的秘密商路？',
        mode: 'select',
        options: [
          { id: 's1', label: '离火熔金，西行三万里入石州太古矿脉', detail: '石州星路坐标随之铭刻！' },
          { id: 's2', label: '焚尽一切外州行客', detail: '石碑毫无反应' },
          { id: 's3', label: '固守火山绝不外游', detail: '无法解锁外州路径' },
        ],
        solution: ['s1'],
      }],
      hints: ['方向提示：火能熔金铸器。', '规则提示：寻找指向石州矿脉的铭文。', '答案提示：选【离火熔金，西行三万里入石州太古矿脉】。'],
    },
    mainTitles: ['赤炎古城·拜访巡礼使探听上界局势', '赤渊焚火原·清剿三足火鸦稳固脚跟', '青月古坛·调和赤青双火古阵', '补天别院·破译火桑残笺获知石州通道', '赤渊决战·击败青月古坛赤渊古火尊影'],
    sideTitles: ['主次身见闻·与苏素月探询月婵与清漪旧事', '炎脉采晶·开采赤渊神火晶支援古城铁匠', '赤云论道·观摩火州年轻天骄切磋留痕'],
    hiddenTitles: ['火桑余烬·感应下界火国故人跨界留下的微光', '焚天秘窟·发掘太古火道散修遗落的器谱'],
  },
  {
    id: 'prov_stone_state',
    order: 3,
    group: 'upper_provinces',
    shortName: '石州',
    mapName: '三千道州·石州太古矿域',
    theme: '炼器圣地 · 仙金古矿脉 · 百工锻兵大州',
    isOriginalProvince: true,
    factionIds: ['fac_tianbao_guild', 'fac_sword_valley'],
    element: 'earth',
    dangerLevel: 23,
    realmIndex: 19,
    recommendedPower: 3900000,
    prereqMapId: 'prov_fire_state',
    prereqFlag: 'flag_v4_prov_fire_cleared',
    clearFlag: 'flag_v4_prov_stone_cleared',
    description:
      '【游戏原创扩展道州】以万里太古矿脉与千炉炼器城闻名三千道州。盛产太古玄黄母石，太初剑谷与天宝万州商行在此设有巨型炼兵工坊。',
    flavorText: '百里之外便听见锤铁洪音——石州修士以矿证道、以器入神，万千神兵胚胎流向三千道州。',
    specialRule: '【游戏原创扩展道州】炼器与采矿特化区：产出太古玄黄母石用于上界兵甲锻造与淬炼。',
    subAreas: {
      cityOrSafe: { name: '千炉天工城（城池安全区）', summary: '汇聚三千道州炼器大师，可接取锻兵委托。' },
      sectOrClan: { name: '太初剑谷铸剑别院（宗门驻地）', summary: '剑修与刀修试剑淬刃之地。' },
      adventure: { name: '万里太古矿渊（冒险区域）', summary: '清剿玄石战灵与噬金地龙，采集太古玄黄母石。' },
      secretOrRuin: { name: '上古天工炉遗迹（古代遗迹）', summary: '破译器纹熔铸古阵，迎战镇矿神傀。' },
    },
    guideNpc: { id: 'npc_v4_stone_smith', name: '天工大宗师·石铁岳', role: '千炉天工城执炉长老', greeting: '好兵配好侠！须以石州太古玄黄母石融炼器魂，方能抗衡上界大教神兵！' },
    keeperNpc: { id: 'npc_v4_stone_swordman', name: '太初剑谷执剑人·沈青锋', role: '太初剑谷驻石州采矿使', greeting: '我太初剑谷素喜以鲲鹏极速配无双剑意，道友不妨在此矿渊一试锋芒。' },
    resource: {
      itemId: 'mat_v4_xuanhuang_ore',
      name: '太古玄黄母石',
      desc: '石州深渊矿脉孕育的厚重玄黄神石，增幅防御与破甲威能。',
      gatherId: 'gather_v4_xuanhuang_ore',
      gatherSkill: 'mining',
      gatherReqLv: 66,
      gatherName: '挖掘太古玄黄母石',
      craftId: 'craft_v4_stone_gloves',
      craftOutputId: 'eq_v4_xuanhuang_gauntlets',
      craftOutputName: '玄黄天工破甲护手',
      craftSlot: 'gloves',
      craftDesc: '以石州太古玄黄母石合炼的上界战手套，重若山岳而破甲凌厉。',
    },
    normalMob: { id: 'mob_v4_stone_golem', name: '矿渊玄石战灵', desc: '吸纳万年矿脉灵气诞生的玄石生灵，防御厚重。', level: 225, hp: 25500000, atk: 690000, def: 410000, speed: 1.12, dodge: 0.16 },
    eliteMob: { id: 'mob_v4_stone_drake', name: '太古遗种·噬金地龙', title: '太古矿渊精英', desc: '专以仙金矿脉为食的地底古龙遗种。', level: 229, hp: 38500000, atk: 940000, def: 550000, speed: 1.17, dodge: 0.18 },
    bossMob: { id: 'boss_v4_stone_furnace_lord', name: '天工古炉·镇矿神傀', title: '石州区域首领 · 万炉器魂', desc: '上古天工炉残魂化形的千丈铁石神傀。', level: 233, hp: 55000000, atk: 1280000, def: 720000, speed: 1.2, dodge: 0.18 },
    clue: {
      id: 'clue_v4_stone_immortal_gold',
      title: '天工炉壁：九大仙金残谱',
      shortHint: '残破神炉内壁刻有仙泪绿金、凰血赤金等绝世仙金的残缺图谱。',
      discoveryText: '残谱批注：唯有仙古纪元以前天地才频繁孕育完整仙金，如今矿脉枯竭皆因那一战打碎古界祖脉。',
      relatedCharacterIds: ['char_shi_hao', 'char_meng_tianzheng'],
    },
    puzzle1: {
      id: 'puz_v4_stone_forge_seq',
      title: '上古天工炉·三段淬火工序',
      type: 'mechanism',
      stages: [{
        prompt: '重启上古天工神炉需依次执行三道铸兵古法，请按正确顺序点选：',
        mode: 'sequence',
        options: [
          { id: 'st_quench', label: '玄冰淬锋', detail: '收束剑气稳固兵魂' },
          { id: 'st_melt', label: '离火融矿', detail: '先以猛火化开矿石杂质' },
          { id: 'st_engrave', label: '刻铭道纹', detail: '于赤热胚胎铭刻骨文' },
        ],
        solution: ['st_melt', 'st_engrave', 'st_quench'],
      }],
      hints: ['方向提示：先融矿，再铭文，最后淬火。', '规则提示：离火融矿 → 刻铭道纹 → 玄冰淬锋。', '答案提示：依次选【离火融矿】【刻铭道纹】【玄冰淬锋】。'],
    },
    puzzle2: {
      id: 'puz_v4_stone_vein',
      title: '万里矿渊·寻龙定脉罗盘',
      type: 'combine',
      stages: [{
        prompt: '矿渊岔道纵横，如何定位通往「青药灵州」的地底古道？',
        mode: 'select',
        options: [
          { id: 'v1', label: '循“玄黄转青木、石缝渗灵泉”之湿润矿道前行', detail: '土生木灵，青药灵州已近在咫尺！' },
          { id: 'v2', label: '往干涸死矿深挖', detail: '岩石坍塌无路可走' },
          { id: 'v3', label: '引爆火药炸毁矿洞', detail: '震塌古道阻断前路' },
        ],
        solution: ['v1'],
      }],
      hints: ['方向提示：石州毗邻以灵药闻名的青药灵州。', '规则提示：寻找带青木生机与灵泉水汽的矿道。', '答案提示：选【循“玄黄转青木、石缝渗灵泉”之湿润矿道前行】。'],
    },
    mainTitles: ['千炉天工城·拜访执炉宗师石铁岳', '万里矿渊·清剿玄石战灵开路', '上古天工炉·完成三段淬火工序', '寻龙定脉·贯通青药灵州地脉通道', '炉心决战·击败天工古炉镇矿神傀'],
    sideTitles: ['剑谷论刃·协助沈青锋检验太初剑胚', '矿脉救急·向天工城交付太古玄黄母石', '残炉拾遗·收集古代神兵词条淬炼碎晶'],
    hiddenTitles: ['仙金矿心·偶遇半粒未成型的仙泪绿金微尘', '百工秘录·发掘失传的上界装备精炼手记'],
  },
  {
    id: 'prov_herb_state',
    order: 4,
    group: 'upper_provinces',
    shortName: '青药州',
    mapName: '三千道州·青药灵州',
    theme: '万药仙谷 · 古老药园 · 灵药丹道圣土',
    isOriginalProvince: true,
    factionIds: ['fac_butian', 'fac_tianbao_guild'],
    element: 'wood',
    dangerLevel: 24,
    realmIndex: 19,
    recommendedPower: 4600000,
    prereqMapId: 'prov_stone_state',
    prereqFlag: 'flag_v4_prov_stone_cleared',
    clearFlag: 'flag_v4_prov_herb_cleared',
    description:
      '【游戏原创扩展道州】整座道州灵脉如青龙盘卧，漫山遍野皆是万年圣药田与古丹宗遗址，亦隐藏着截天教圣女魔女现身的巧笑暗记。',
    flavorText: '步入青药灵州草木清香令人神台清明，然而药田深处毒瘴与守药古兽并存。',
    specialRule: '【游戏原创扩展道州】采药与炼丹特化区：盛产青莲长生露，是上界悟道丹核心原料。',
    subAreas: {
      cityOrSafe: { name: '百草灵集（城池安全区）', summary: '三千州最大灵药交易集市，丹师云集。' },
      sectOrClan: { name: '长生药阁分坛（商会与丹道驻地）', summary: '接取药材委托并换取高阶悟道丹。' },
      adventure: { name: '万古青莲药谷（冒险区域）', summary: '清剿嗜药妖兽并采摘青莲长生露。' },
      secretOrRuin: { name: '枯荣古药园遗迹（古代遗迹）', summary: '破译古药阵并探寻截天魔女线索。' },
    },
    guideNpc: { id: 'npc_v4_herb_elder', name: '百草药尊·柳青眉', role: '青药灵州丹阁阁主', greeting: '上界斗法动辄伤及本源，若愿助我清理药谷妖虫，本阁愿授你上界古丹配伍之秘。' },
    keeperNpc: { id: 'npc_v4_herb_witch_scout', name: '黑衣游方女子·截天暗使', role: '截天教暗线（魔女线索）', greeting: '嘻嘻，补天教盯着青药谷，却不知我家圣女早把真正有趣的古药园地图拓走了半份呢。' },
    resource: {
      itemId: 'mat_v4_azure_lotus_dew',
      name: '青莲长生露',
      desc: '青药灵州古药园晨曦凝结的灵露，生机盎然，兼具炼丹与滋养神识之效。',
      gatherId: 'gather_v4_azure_lotus_dew',
      gatherSkill: 'herbalism',
      gatherReqLv: 66,
      gatherName: '采收青莲长生露',
      craftId: 'craft_v4_herb_earring',
      craftOutputId: 'eq_v4_azure_dew_earring',
      craftOutputName: '青莲蕴神耳坠',
      craftSlot: 'earring',
      craftDesc: '以青莲长生露凝晶缀成的灵玉耳环，提升神识与五行法术威力。',
    },
    normalMob: { id: 'mob_v4_herb_mantis', name: '碧瘴噬药螳螂', desc: '长期吞食万年灵草异变的毒翼灵螳，身法迅捷。', level: 230, hp: 29000000, atk: 790000, def: 445000, speed: 1.24, dodge: 0.23 },
    eliteMob: { id: 'mob_v4_herb_treant', name: '太古遗种·枯荣古木妖', title: '青莲药谷精英', desc: '扎根古药园数万年的木道灵妖。', level: 234, hp: 44500000, atk: 1060000, def: 605000, speed: 1.18, dodge: 0.19 },
    bossMob: { id: 'boss_v4_herb_guardian', name: '古药园守灵·青木仙蛟', title: '青药州区域首领 · 万药护园尊兽', desc: '沉眠万古的青木仙蛟，木水双行生生不息。', level: 238, hp: 63500000, atk: 1460000, def: 810000, speed: 1.22, dodge: 0.21 },
    clue: {
      id: 'clue_v4_herb_witch_trace',
      title: '青药古园：截天魔女的巧笑残符',
      shortHint: '古药园玉碑旁留着一枚散发幽兰冷香的黑金残符。',
      discoveryText: '残符夹带半段截天古法感悟与指向长生世家古域的星图，证实截天教圣女魔女已在三千道州暗中落子。',
      relatedCharacterIds: ['char_witch', 'char_yue_chan', 'char_qing_yi'],
    },
    puzzle1: {
      id: 'puz_v4_herb_elixir',
      title: '古药园·五行药性配伍阵',
      type: 'combine',
      stages: [{
        prompt: '开启枯荣古药园结界需投入相生相济的两味药引，请选择正确组合：',
        mode: 'elements',
        options: [
          { id: 'h_dew', label: '青莲晨露（水润木生）', detail: '水生木，唤醒沉睡古药阵' },
          { id: 'h_wood', label: '建木枯枝（木灵归元）', detail: '承接灵露重焕生机' },
          { id: 'h_rot', label: '腐骨瘴泥（阴毒蚀脉）', detail: '污染药阵触发剧毒反扑' },
        ],
        solution: ['h_dew', 'h_wood'],
      }],
      hints: ['方向提示：依据水生木原理搭配。', '规则提示：选择「青莲晨露」与「建木枯枝」。', '答案提示：勾选【青莲晨露】与【建木枯枝】提交。'],
    },
    puzzle2: {
      id: 'puz_v4_herb_mist',
      title: '万药毒瘴·清风辨径',
      type: 'environment',
      stages: [{
        prompt: '古药园深处弥漫三色灵雾，哪一道雾径直通护园仙蛟所在的圣泉药台？',
        mode: 'select',
        options: [
          { id: 'm1', label: '伴随清泉微风与淡青莲香的东侧小径', detail: '瘴气自然退散，圣泉药台映入眼帘！' },
          { id: 'm2', label: '紫黑粘稠且虫鸣绝迹的深沟', detail: '剧毒沼泽寸步难行' },
          { id: 'm3', label: '炙热焦枯的乱石荒坡', detail: '偏离灵泉毫无所得' },
        ],
        solution: ['m1'],
      }],
      hints: ['方向提示：真正的圣药灵泉周边生机勃勃。', '规则提示：避开紫黑剧毒与枯石荒坡。', '答案提示：选【伴随清泉微风与淡青莲香的东侧小径】。'],
    },
    mainTitles: ['百草灵集·拜访药尊柳青眉', '青莲药谷·清剿碧瘴噬药螳螂', '枯荣药园·完成五行药性配伍阵', '万药毒瘴·清风辨径寻得圣泉药台', '药园决战·击败守灵青木仙蛟'],
    sideTitles: ['截天暗影·与黑衣暗使探听魔女动向', '采露济世·采集青莲长生露助百草阁炼丹', '古药辨真·鉴别三千州奇草图谱'],
    hiddenTitles: ['不死药影·在古园残土中感应一缕远古神药余韵', '魔女戏帖·破译截天圣女暗留的藏宝暗语'],
  },
  {
    id: 'prov_clan_state',
    order: 5,
    group: 'upper_provinces',
    shortName: '玄穹州',
    mapName: '三千道州·玄穹古世州',
    theme: '长生世家领地 · 古老道统博弈 · 曹雨生轮回线索',
    isOriginalProvince: true,
    factionIds: ['fac_immortal_clan', 'fac_jietian', 'fac_butian'],
    element: 'metal',
    dangerLevel: 25,
    realmIndex: 20,
    recommendedPower: 5400000,
    prereqMapId: 'prov_herb_state',
    prereqFlag: 'flag_v4_prov_herb_cleared',
    clearFlag: 'flag_v4_prov_clan_cleared',
    description:
      '【游戏原创扩展道州】由传承万古的长生世家「长生姬王古族」执掌的森严大州。浮空祖城悬浮云海，亦保存着关于胖少年曹雨生盗掘古阵的密档。',
    flavorText: '云海之上琼楼绵延百里，世家旌旗蔽空——在此州，拳头与谋略同样决定你的立足之地。',
    specialRule: '【游戏原创扩展道州】长生世家博弈区：外交抉择可影响势力声望，但绝不锁死主线。',
    subAreas: {
      cityOrSafe: { name: '玄穹云港（城池安全区）', summary: '外来修士落脚云港，查验通行符诏。' },
      sectOrClan: { name: '长生古族外议殿（世家核心）', summary: '拜会世家执事，参与道统调停与委托。' },
      adventure: { name: '星辉演武台原（冒险区域）', summary: '迎战金甲巡卫傀与古族客卿精英以战正名。' },
      secretOrRuin: { name: '世家封存古祠（古代遗迹）', summary: '查探仙古起源与曹雨生轮回密档。' },
    },
    guideNpc: { id: 'npc_v4_clan_steward', name: '长生古族外阁大管事·王玄策', role: '玄穹古世州世家执事', greeting: '下界飞升者能走到玄穹州，倒也颇有几分筋骨。先过演武考核再谈客卿之礼！' },
    keeperNpc: { id: 'npc_v4_clan_historian', name: '世家守卷老仆·姬伯言', role: '古祠记史人', greeting: '莫看世家如今风光无限，昔年仙古一战后，每一家血脉都背负着说不出口的旧约与隐忧……' },
    resource: {
      itemId: 'mat_v4_clan_star_jade',
      name: '玄穹星纹玉',
      desc: '长生世家星阵温养的无瑕星玉，内蕴护魂星辉。',
      gatherId: 'gather_v4_clan_star_jade',
      gatherSkill: 'mining',
      gatherReqLv: 68,
      gatherName: '采集玄穹星纹玉',
      craftId: 'craft_v4_clan_helmet',
      craftOutputId: 'eq_v4_clan_star_crown',
      craftOutputName: '玄穹长生星冠',
      craftSlot: 'helmet',
      craftDesc: '以玄穹星纹玉雕琢的世家礼冠，兼顾厚重防护与神识暴击。',
    },
    normalMob: { id: 'mob_v4_clan_guard', name: '玄穹金甲巡卫傀', desc: '长生世家按古法炼制的巡城金甲战傀。', level: 235, hp: 34000000, atk: 910000, def: 525000, speed: 1.2, dodge: 0.2 },
    eliteMob: { id: 'mob_v4_clan_general', name: '世家客卿·银枪战将影', title: '玄穹演武精英', desc: '铭刻世家枪道战意的银甲精英投影。', level: 240, hp: 52000000, atk: 1240000, def: 700000, speed: 1.25, dodge: 0.22 },
    bossMob: { id: 'boss_v4_clan_elder_shadow', name: '玄穹古祠·镇族尊影', title: '玄穹州区域首领 · 长生世家守祠大尊', desc: '长生古族封存于祖祠玉碑中的一缕巅峰战影。', level: 244, hp: 74000000, atk: 1680000, def: 940000, speed: 1.26, dodge: 0.22 },
    clue: {
      id: 'clue_v4_clan_cao_reincarnation',
      title: '世家密档：轮回胖道童与第三杀阵',
      shortHint: '古祠石卷夹着一张通缉令——画着专盗古墓阵纹的胖少年曹雨生。',
      discoveryText: '卷宗批注：曹雨生身负第三杀阵，口中常念“无量天尊，似曾埋过故人”——其魂魄深处藏着跨纪元轮回印记（为后世段德铺垫）。',
      relatedCharacterIds: ['char_cao_yusheng', 'char_duan_de'],
    },
    puzzle1: {
      id: 'puz_v4_clan_etiquette',
      title: '长生祖祠·三礼叩门阵',
      type: 'mechanism',
      stages: [{
        prompt: '推开玄穹古祠石门需按礼制依次激活三枚星印（敬天 → 尊祖 → 护道）：',
        mode: 'sequence',
        options: [
          { id: 'r_dao', label: '护道剑印', detail: '以武卫道，位列第三' },
          { id: 'r_sky', label: '敬天星印', detail: '叩问苍穹，位列第一' },
          { id: 'r_anc', label: '尊祖玄印', detail: '铭记先贤，位列第二' },
        ],
        solution: ['r_sky', 'r_anc', 'r_dao'],
      }],
      hints: ['方向提示：敬天、尊祖、护道。', '规则提示：敬天星印 → 尊祖玄印 → 护道剑印。', '答案提示：依次选【敬天星印】【尊祖玄印】【护道剑印】。'],
    },
    puzzle2: {
      id: 'puz_v4_clan_scroll',
      title: '古祠密卷·多阶星辰密码',
      type: 'multistage',
      stages: [
        {
          title: '第一重：辨识世家古徽',
          prompt: '哪一枚古徽象征长生世家与仙古断层之间的隐秘盟约？',
          mode: 'select',
          options: [
            { id: 'c_star', label: '残月双星徽（外守道州，内藏古史）', detail: '第一重石匣应声开启！' },
            { id: 'c_gold', label: '商行铜钱徽', detail: '石匣纹丝不动' },
          ],
          solution: ['c_star'],
        },
        {
          title: '第二重：解读通往万兽州的界标',
          prompt: '择一界标可直抵太古遗种盘踞的「太古万兽州」：',
          mode: 'select',
          options: [
            { id: 'c_beast', label: '白虎天角兽纹界标（通往太古万兽州）', detail: '古祠阵盘展开万兽州星路！' },
            { id: 'c_void', label: '碎裂无名荒碑', detail: '毫无星力回应' },
          ],
          solution: ['c_beast'],
        },
      ],
      hints: ['方向提示：先辨世家古徽，再选万兽州兽纹界标。', '规则提示：一重选【残月双星徽】，二重选【白虎天角兽纹界标】。', '答案提示：依次选两项正确答案破阵。'],
    },
    mainTitles: ['玄穹云港·拜会世家大管事王玄策', '星辉演武原·击败金甲巡卫立威', '长生祖祠·三礼叩门阵启封石殿', '古祠密卷·两阶破译万兽州星路', '祖祠决战·击败玄穹古祠镇族尊影'],
    sideTitles: ['古祠听史·向姬伯言追问仙古世家秘辛', '胖童奇案·顺着通缉令追寻曹雨生轮回线索', '星玉献礼·采掘玄穹星纹玉提升世家声望'],
    hiddenTitles: ['密室星盘·窥见长生世家暗中戒备异动的密信', '古族试剑碑·感悟一缕远古世家老祖留下的剑痕'],
  },
  {
    id: 'prov_beast_state',
    order: 6,
    group: 'upper_provinces',
    shortName: '万兽州',
    mapName: '三千道州·太古万兽州',
    theme: '太古神山聚集地 · 妖族势大 · 小天角蚁血脉力量试炼',
    isOriginalProvince: true,
    factionIds: ['fac_archaic_mountains', 'fac_celestial_academy'],
    element: 'earth',
    dangerLevel: 26,
    realmIndex: 20,
    recommendedPower: 6400000,
    prereqMapId: 'prov_clan_state',
    prereqFlag: 'flag_v4_prov_clan_cleared',
    clearFlag: 'flag_v4_prov_beast_cleared',
    description:
      '【游戏原创扩展道州】太古神山与妖族豪强盘踞的苍莽大州。隐秘的金蚁力之古坛正等待体修与强者叩问，小天角蚁血脉试炼由此展开。',
    flavorText: '万兽嘶鸣震动山河，一只拳头大小的金色幼蚁举起神岳仰天长啸——那是太古十凶天角蚁遗脉！',
    specialRule: '【游戏原创扩展道州】肉身力道与十凶血脉特化区：开启小天角蚁力量试炼。',
    subAreas: {
      cityOrSafe: { name: '镇兽关·人妖互市堡（城池安全区）', summary: '人族散修与妖族通商关隘，打探神山动向。' },
      sectOrClan: { name: '太古神山外盟台（妖族势力驻地）', summary: '以实力论尊卑的妖族议事石台。' },
      adventure: { name: '万兽奔雷原（冒险区域）', summary: '狩猎黄金幼狮与赤金神鹏，采集太古圣兽真髓。' },
      secretOrRuin: { name: '金蚁力之古坛（秘境遗迹）', summary: '触发小天角蚁血脉与纯粹力道试炼。' },
    },
    guideNpc: { id: 'npc_v4_beast_chief', name: '镇兽关守将·拓跋雷', role: '万兽州人族镇关统领', greeting: '万兽州纯血凶兽肉身惊人！最近有只金光灿灿的小天角蚁在古坛寻人切磋力道，切莫小瞧那小家伙！' },
    keeperNpc: { id: 'npc_v4_beast_ant_elder', name: '金色幼蚁·小天角蚁（初遇投影）', role: '太古十凶·天角蚁遗脉', greeting: '嘿！你身上有鲲鹏宝术的气息？本蚁这双金色小拳专治一切花里胡哨——敢不敢来力之古坛比试一番？！' },
    resource: {
      itemId: 'mat_v4_beast_true_marrow',
      name: '太古圣兽真髓',
      desc: '万兽州纯血太古遗种凝聚的赤金骨髓，蕴含磅礴气血与力道真意。',
      gatherId: 'gather_v4_beast_true_marrow',
      gatherSkill: 'hunting',
      gatherReqLv: 68,
      gatherName: '狩猎采集太古圣兽真髓',
      craftId: 'craft_v4_beast_belt',
      craftOutputId: 'eq_v4_sky_ant_force_belt',
      craftOutputName: '天角力道束腰战带',
      craftSlot: 'belt',
      craftDesc: '融合太古圣兽真髓铸就的战带，大幅提升肉身气血与力量爆发。',
    },
    normalMob: { id: 'mob_v4_beast_lion', name: '黄金太古幼狮', desc: '太古神山黄金狮子一族年轻猛兽。', level: 241, hp: 40000000, atk: 1060000, def: 615000, speed: 1.22, dodge: 0.2 },
    eliteMob: { id: 'mob_v4_beast_roc', name: '太古遗种·赤金神鹏', title: '万兽奔雷原精英', desc: '双翅遮天的纯血神鹏遗种，速度奇快。', level: 246, hp: 61000000, atk: 1450000, def: 820000, speed: 1.28, dodge: 0.24 },
    bossMob: { id: 'boss_v4_beast_ant_echo', name: '力之古坛·天角战意投影', title: '万兽州区域首领 · 太古力之极境考官', desc: '金蚁古坛凝聚的太古天角蚁少年期力道战影。', level: 250, hp: 86000000, atk: 1960000, def: 1080000, speed: 1.26, dodge: 0.21 },
    clue: {
      id: 'clue_v4_beast_sky_ant',
      title: '金蚁古坛：太古十凶力之血脉',
      shortHint: '古坛石柱深深印着一对尺许长的金色拳印。',
      discoveryText: '小天角蚁虽仍处于少年成长期，却背负着仙古十凶陨落的血仇，与石昊结伴探寻真相的因果正悄然展开。',
      relatedCharacterIds: ['char_sky_horn_ant', 'char_shi_hao'],
    },
    puzzle1: {
      id: 'puz_v4_beast_force_scale',
      title: '力之古坛·万钧石鼎称重阵',
      type: 'mechanism',
      stages: [{
        prompt: '古坛三座石鼎需以肉身与气血共鸣同时托举，采取哪种发力之道方可稳妥通过？',
        mode: 'select',
        options: [
          { id: 'b1', label: '沉腰蓄势、以鲲鹏阴阳劲化刚为柔再一举破极', detail: '三鼎齐鸣金光大作，力之古坛轰然开启！' },
          { id: 'b2', label: '单凭蛮力硬抬一鼎忽略两侧平衡', detail: '石鼎倾覆试炼重置' },
          { id: 'b3', label: '用外物绳索捆绑强拉', detail: '触犯力之古训，石鼎纹丝不动' },
        ],
        solution: ['b1'],
      }],
      hints: ['方向提示：纯力道亦需刚柔并济。', '规则提示：结合鲲鹏阴阳劲统筹发力。', '答案提示：选【沉腰蓄势、以鲲鹏阴阳劲化刚为柔再一举破极】。'],
    },
    puzzle2: {
      id: 'puz_v4_beast_totem',
      title: '神山古碑·十凶血脉辨识',
      type: 'stele',
      stages: [{
        prompt: '太古神山残碑刻有三种凶兽虚影，哪一尊以“纯粹力之极境”著称？',
        mode: 'select',
        options: [
          { id: 't_ant', label: '金色天角蚁（太古十凶·力之极境）', detail: '金蚁图腾亮起，开启残剑古战州之路！' },
          { id: 't_fox', label: '青丘幻灵狐', detail: '并非力道凶兽' },
          { id: 't_turtle', label: '沉眠玄水龟', detail: '石碑未生共鸣' },
        ],
        solution: ['t_ant'],
      }],
      hints: ['方向提示：回想你在万兽州遇见的金色小家伙。', '规则提示：天角蚁一族以纯粹肉身力道闻名。', '答案提示：选【金色天角蚁（太古十凶·力之极境）】。'],
    },
    mainTitles: ['镇兽关·拜访拓跋雷了解太古神山', '万兽奔雷原·猎杀黄金幼狮扬威', '力之古坛·破解万钧石鼎称重阵', '神山古碑·印证天角蚁十凶血脉', '古坛终试·击败天角战意投影'],
    sideTitles: ['幼蚁切磋·与小天角蚁交流鲲鹏与力之道', '妖盟互市·采集太古圣兽真髓换取神山善意', '神鹏竞速·以身法追逐赤金神鹏感悟遁速'],
    hiddenTitles: ['十凶泣血壁·感应天角蚁一族仙古陨落的悲怆残影', '万兽秘藏·发掘太古妖尊留下的淬体骨丹方'],
  },
  {
    id: 'prov_battle_state',
    order: 7,
    group: 'upper_provinces',
    shortName: '残剑州',
    mapName: '三千道州·残剑古战州',
    theme: '古代战场 · 多宗争夺秘地 · 剑意与刀魂交锋',
    isOriginalProvince: true,
    factionIds: ['fac_sword_valley', 'fac_jietian', 'fac_xiangu_alliance'],
    element: 'metal',
    dangerLevel: 27,
    realmIndex: 20,
    recommendedPower: 7600000,
    prereqMapId: 'prov_beast_state',
    prereqFlag: 'flag_v4_prov_beast_cleared',
    clearFlag: 'flag_v4_prov_battle_cleared',
    description:
      '【游戏原创扩展道州】遍地插满十万残剑断戟的苍凉古战场。太初剑谷、截天教与仙古遗民在此驻守角力，亦藏有一缕九叶剑草的古老传闻。',
    flavorText: '风过残剑原，十万断兵齐声轻鸣——每一道剑痕里，都封存着上古强者未曾熄灭的战意。',
    specialRule: '【游戏原创扩展道州】多宗争锋古战场：适合剑修、刀修与身法流验证破甲连击体系。',
    subAreas: {
      cityOrSafe: { name: '断戟盟营（城池安全区）', summary: '多宗临时停战休整营地。' },
      sectOrClan: { name: '太初剑谷演剑崖（宗门核心）', summary: '观摩十万剑冢意境，研习破甲剑道。' },
      adventure: { name: '十万残剑原（冒险区域）', summary: '清剿古战剑魂与兵煞精英，采集古战剑魄晶。' },
      secretOrRuin: { name: '断刃古将冢（古代遗迹）', summary: '破解战场双阶兵阵，追寻九叶剑草传闻。' },
    },
    guideNpc: { id: 'npc_v4_battle_sword_elder', name: '太初剑谷大剑首·孤星河', role: '残剑古战州守阵长老', greeting: '剑者一往无前，刀者断山裂海。残剑州是最能磨砺斗法杀伐与破甲锐气的宝地！' },
    keeperNpc: { id: 'npc_v4_battle_remnant_scout', name: '仙古遗民斥候·古沧澜', role: '仙古遗民盟联络人', greeting: '外州大教只把这里当夺宝战场，唯有我们仙古遗民还记得脚下埋着的是先祖忠骨。' },
    resource: {
      itemId: 'mat_v4_ancient_sword_shard',
      name: '古战剑魄晶',
      desc: '十万残剑剑气凝结的银青剑晶，用于祭炼高阶兵刃与淬炼破甲词条。',
      gatherId: 'gather_v4_ancient_sword_shard',
      gatherSkill: 'mining',
      gatherReqLv: 70,
      gatherName: '采集古战剑魄晶',
      craftId: 'craft_v4_battle_eyewear',
      craftOutputId: 'eq_v4_sword_soul_eyewear',
      craftOutputName: '剑魄洞微目镜',
      craftSlot: 'eyewear',
      craftDesc: '镶嵌古战剑魄晶的灵目宝饰，极大增强暴击与破甲。',
    },
    normalMob: { id: 'mob_v4_battle_blade_soul', name: '古战残兵剑魂', desc: '由上古战死修士佩剑凝聚的凌厉剑魂。', level: 247, hp: 47000000, atk: 1250000, def: 710000, speed: 1.26, dodge: 0.22 },
    eliteMob: { id: 'mob_v4_battle_halberdier', name: '兵煞古将·裂甲战傀', title: '十万残剑原精英', desc: '吞噬千柄残戟成精的兵煞古将。', level: 252, hp: 71500000, atk: 1700000, def: 950000, speed: 1.24, dodge: 0.21 },
    bossMob: { id: 'boss_v4_battle_sword_marshal', name: '断刃冢·古剑统帅残魂', title: '残剑州区域首领 · 百战剑煞大尊', desc: '陨落于上古争锋的绝代剑修残魂，击败它获罪州门户坐标。', level: 256, hp: 102000000, atk: 2300000, def: 1260000, speed: 1.28, dodge: 0.23 },
    clue: {
      id: 'clue_v4_battle_sword_grass',
      title: '残剑原石刻：九叶剑草的一缕旧影',
      shortHint: '剑冢中心断崖刻着一株形似草叶却斩断苍穹的奇异剑纹。',
      discoveryText: '传闻仙古十凶九叶剑草曾掠过此州，仅是一缕剑意余波便化作十万剑冢；真正剑道秘传仍藏于仙古深处。',
      relatedCharacterIds: ['char_shi_hao', 'char_meng_tianzheng'],
    },
    puzzle1: {
      id: 'puz_v4_battle_formation',
      title: '断刃古将冢·两阶兵阵推演',
      type: 'multistage',
      stages: [
        {
          title: '第一阶：破除锋矢剑阵',
          prompt: '正面万剑齐射锐不可当，应如何破开古战锋矢阵？',
          mode: 'select',
          options: [
            { id: 'bf1', label: '以身法绕侧断其阵眼令旗，避其锐锋', detail: '锋矢剑阵应声瓦解！' },
            { id: 'bf2', label: '原地硬接十万剑气冲锋', detail: '剑阵反击震退一步' },
          ],
          solution: ['bf1'],
        },
        {
          title: '第二阶：安抚兵煞忠魂',
          prompt: '以何礼仪可令兵煞平息并显露主墓入口？',
          mode: 'select',
          options: [
            { id: 'bf3', label: '按剑肃立、以古战剑魄晶敬献先贤英灵', detail: '十万残剑齐鸣伏低，断刃冢洞开！' },
            { id: 'bf4', label: '踏碎古将石碑强行撬门', detail: '剑煞暴走逼退来客' },
          ],
          solution: ['bf3'],
        },
      ],
      hints: ['方向提示：先绕侧断阵眼，再敬献先贤英灵。', '规则提示：一阶选绕侧断令旗，二阶选敬献先贤英灵。', '答案提示：依次选两项正确答案破阵。'],
    },
    puzzle2: {
      id: 'puz_v4_battle_key',
      title: '多宗密约·罪州门户星钥',
      type: 'stele',
      stages: [{
        prompt: '古营石柱记载了进入「罪州仙古门户」的条件，哪一项是唯一正道？',
        mode: 'select',
        options: [
          { id: 'bk1', label: '携古战剑魄印记，顺着仙古遗民指引渡过星雾关', detail: '罪州古门户坐标浮现于星图之上！' },
          { id: 'bk2', label: '挑动各宗混战趁乱闯关', detail: '反而被各宗联手拒止' },
        ],
        solution: ['bk1'],
      }],
      hints: ['方向提示：仙古遗民最熟悉罪州星路。', '规则提示：顺应仙古遗民指引过关。', '答案提示：选【携古战剑魄印记，顺着仙古遗民指引渡过星雾关】。'],
    },
    mainTitles: ['断戟盟营·拜访太初剑首孤星河', '十万残剑原·清剿古战残兵剑魂', '断刃古将冢·两阶推演破除兵煞阵', '多宗密约·破译罪州仙古门户坐标', '剑冢决战·击败古剑统帅残魂'],
    sideTitles: ['遗民托付·协助古沧澜收敛先祖断兵', '以战养刃·采掘古战剑魄晶淬炼神兵', '魔道借道·观察截天教探子在剑冢的行动'],
    hiddenTitles: ['草叶剑意·感应一缕似草非剑的无上斩道余韵', '百战残谱·拾得上古刀剑合流破甲秘记'],
  },
  {
    id: 'prov_sin_celestial',
    order: 8,
    group: 'upper_provinces',
    shortName: '罪州',
    mapName: '三千道州·罪州仙古门户',
    theme: '仙古花瓣降临地 · 天骄风云际会 · 天神书院引路之地',
    factionIds: ['fac_xiangu_alliance', 'fac_butian', 'fac_jietian', 'fac_celestial_academy'],
    element: 'water',
    dangerLevel: 28,
    realmIndex: 20,
    recommendedPower: 9000000,
    prereqMapId: 'prov_battle_state',
    prereqFlag: 'flag_v4_prov_battle_cleared',
    clearFlag: 'flag_v4_prov_sin_cleared',
    description:
      '三千道州最具沧桑与传奇色彩的古州。火桑林摇曳红霞，古老的仙古秘境门户绽放三千青石花瓣——月婵清漪、魔女、曹雨生与少年石昊的风云皆在此汇流。',
    flavorText: '三千青石花瓣漂浮虚空，云端之上天神书院的古老钟声已隐约可闻。',
    specialRule: '仙古与书院双枢纽：完成本州主线将同时解锁「天神书院外山」与四层「仙古遗地」第一层！',
    subAreas: {
      cityOrSafe: { name: '火桑古镇（城池安全区）', summary: '火桑花落如雨的古镇，下界故人与上界天骄交汇地。' },
      sectOrClan: { name: '仙古遗民长老坛（仙古传承驻地）', summary: '听取仙古覆灭的真实历史片段。' },
      adventure: { name: '青石花瓣天梯（冒险区域）', summary: '迎战花道守傀与火凰战影，采集仙古青石花玉。' },
      secretOrRuin: { name: '罪州仙古青铜古门（秘境入口）', summary: '通往四层仙古遗地的真正门户与书院评定碑。' },
    },
    guideNpc: { id: 'npc_v4_sin_elder', name: '仙古守门长老·青铜老人', role: '罪州仙古遗民代表', greeting: '莫信外州污蔑“罪血”之言！昔年边荒血战流尽真血护佑诸天者正是我等先祖——你既无偏见，便有资格入仙古！' },
    keeperNpc: { id: 'npc_v4_sin_observer', name: '书院外巡执事·云清尘', role: '天神书院招录观察使', greeting: '天神书院选才不唯战力，更重道心、历练与各州口碑。你在三千道州的每一步探索皆会被记入玉册。' },
    resource: {
      itemId: 'mat_v4_xiangu_petal_jade',
      name: '仙古青石花玉',
      desc: '青石花瓣飘落凝聚的温润仙玉，自带空间道纹。',
      gatherId: 'gather_v4_xiangu_petal_jade',
      gatherSkill: 'herbalism',
      gatherReqLv: 72,
      gatherName: '采集仙古青石花玉',
      craftId: 'craft_v4_sin_pants',
      craftOutputId: 'eq_v4_petal_cloud_pants',
      craftOutputName: '青石花纹凌虚战裤',
      craftSlot: 'bottom',
      craftDesc: '以仙古青石花玉织入灵纹的下裳战裤，遁速与闪避出众。',
    },
    normalMob: { id: 'mob_v4_sin_sentinel', name: '青石花道守傀', desc: '仙古青铜门户衍化的星石守傀。', level: 253, hp: 55000000, atk: 1460000, def: 830000, speed: 1.25, dodge: 0.22 },
    eliteMob: { id: 'mob_v4_sin_phoenix_echo', name: '太古遗种·赤羽火凰影', title: '青石花瓣天梯精英', desc: '火桑林古阵映照出的火凰遗种战影。', level: 258, hp: 84000000, atk: 1980000, def: 1100000, speed: 1.28, dodge: 0.24 },
    bossMob: { id: 'boss_v4_sin_gate_keeper', name: '仙古青铜门·守界古尊', title: '罪州区域首领 · 仙古门户考官', desc: '镇守仙古青铜古门的法则战尊，击败它即打开仙古遗地与天神书院外山！', level: 262, hp: 118000000, atk: 2650000, def: 1460000, speed: 1.3, dodge: 0.24 },
    clue: {
      id: 'clue_v4_sin_blood_truth',
      title: '罪州古碑：荣耀之血与书院密令',
      shortHint: '青铜古门下方埋着一面散发浩然正气的残缺战旗。',
      discoveryText: '所谓“罪血”实乃仙古功臣蒙冤的印记！碑旁更有孟天正大长老的历史传音残韵，邀浩气天骄赴天神书院一试。',
      relatedCharacterIds: ['char_meng_tianzheng', 'char_shi_hao', 'char_cao_yusheng'],
    },
    puzzle1: {
      id: 'puz_v4_sin_petals',
      title: '三千青石花·时空花瓣配位',
      type: 'array',
      stages: [{
        prompt: '青铜古门前漂浮着三枚青石花瓣，按“观史 → 铭志 → 破界”之序触碰方可开启通道：',
        mode: 'sequence',
        options: [
          { id: 'sp_break', label: '破界星瓣', detail: '引动空间通道开启' },
          { id: 'sp_hist', label: '观史青瓣', detail: '正视仙古功臣旧史' },
          { id: 'sp_will', label: '铭志赤瓣', detail: '坚定无畏道心' },
        ],
        solution: ['sp_hist', 'sp_will', 'sp_break'],
      }],
      hints: ['方向提示：观史 → 铭志 → 破界。', '规则提示：观史青瓣 → 铭志赤瓣 → 破界星瓣。', '答案提示：依次选【观史青瓣】【铭志赤瓣】【破界星瓣】。'],
    },
    puzzle2: {
      id: 'puz_v4_sin_mirror',
      title: '双影月潭·月婵与清漪的道心问答',
      type: 'stele',
      stages: [{
        prompt: '潭面映照出月婵主身与清漪次身的抉择：主次身同源却各自独立，旁观道友应持何种态度？',
        mode: 'select',
        options: [
          { id: 'ym1', label: '尊重二者独立道心，既敬主身道统之重，亦惜次身真情本我', detail: '双月同辉而不相噬，潭心凝出青月玉符！' },
          { id: 'ym2', label: '强行吞并次身抹杀其自我', detail: '潭水翻涌排斥强权执念' },
          { id: 'ym3', label: '挑拨二者死战渔翁得利', detail: '月华熄灭无所收获' },
        ],
        solution: ['ym1'],
      }],
      hints: ['方向提示：月婵与清漪设定核心在于同源异心、尊重各自成长。', '规则提示：尊重二者独立道心。', '答案提示：选【尊重二者独立道心，既敬主身道统之重，亦惜次身真情本我】。'],
    },
    mainTitles: ['火桑古镇·拜访仙古守门青铜老人', '青石花道·清剿守傀登临天梯', '三千青石花·排布时空花瓣阵', '双影月潭·印证月婵清漪主次身道心', '青铜古门·击败守界古尊启封仙古与书院'],
    sideTitles: ['书院评定·向云清尘呈报三千道州历练成绩', '花玉采收·采集仙古青石花玉加固门户', '故人同途·在火桑林听闻石昊独立闯关的传奇传闻'],
    hiddenTitles: ['战旗浩气·感悟仙古边荒功臣留下的不屈战意', '曹氏暗记·发现曹雨生在青铜门角落刻下的“道爷到此一游”'],
  },
  {
    id: 'upper_celestial_academy',
    order: 9,
    group: 'upper_provinces',
    shortName: '天神书院',
    mapName: '三千道州·天神书院外山',
    theme: '上界至高学府 · 五大流派导师 · 孟天正传闻石刻',
    factionIds: ['fac_celestial_academy'],
    element: 'metal',
    dangerLevel: 29,
    realmIndex: 20,
    recommendedPower: 10500000,
    prereqMapId: 'prov_sin_celestial',
    prereqFlag: 'flag_v4_prov_sin_cleared',
    clearFlag: 'flag_v4_academy_outer_cleared',
    description:
      '矗立于三千道州灵脉之巅的至高修炼学府外山。五大战斗流派皆有专属导师讲武，书院深处仅留大长老孟天正的历史石刻传闻（严守终极战力不剧透）。',
    flavorText: '青石阶前刻着八个古字：“海纳三千州，剑指长生路”。',
    specialRule: '天神书院外山演武区：完成探索大幅提升书院评估，并在【三千道州 → 天神书院】办理入院与拜师。',
    subAreas: {
      cityOrSafe: { name: '天神书院·山门迎客坪（学院安全区）', summary: '书院山门与外院集散地，检视入院资格。' },
      sectOrClan: { name: '外院五道讲武堂（学院教习区）', summary: '五大流派导师分设讲坛，自由转修不锁死。' },
      adventure: { name: '书院试炼古林（冒险区域）', summary: '迎战书院青铜试炼傀与外院考官影。' },
      secretOrRuin: { name: '以身为种·古碑参悟台（核心遗迹）', summary: '瞻仰孟天正历史石刻投影（绝不揭示终极战力）。' },
    },
    guideNpc: { id: 'npc_v4_academy_dean', name: '天神书院外院教习·严青松', role: '天神书院考录长老', greeting: '书院收徒不问出身、不锁流派，唯看道州历练、天才试炼、人物评价与境界根基！' },
    keeperNpc: { id: 'npc_v4_academy_librarian', name: '藏经阁守阁老儒·墨守真', role: '天神书院典籍总录', greeting: '切莫贪多嚼不烂，能把手中神通与流派融会贯通者方为大才！' },
    resource: {
      itemId: 'mat_v4_academy_dao_ink',
      name: '书院蕴道灵墨',
      desc: '天神书院藏经阁研墨灵池产出的淡金道墨。',
      gatherId: 'gather_v4_academy_dao_ink',
      gatherSkill: 'fishing',
      gatherReqLv: 72,
      gatherName: '灵墨池垂捞蕴道灵墨',
      craftId: 'craft_v4_academy_medal',
      craftOutputId: 'eq_v4_academy_jade_seal',
      craftOutputName: '天神书院·问道玉印',
      craftSlot: 'medal',
      craftDesc: '以书院蕴道灵墨与仙金精炼的学院勋章。',
    },
    normalMob: { id: 'mob_v4_academy_puppet', name: '书院青铜试炼傀', desc: '考核学子攻防节奏的书院机关战傀。', level: 258, hp: 63000000, atk: 1660000, def: 940000, speed: 1.26, dodge: 0.22 },
    eliteMob: { id: 'mob_v4_academy_senior', name: '外院执剑考官影', title: '天神书院演武精英', desc: '融合五行与剑道变化的外院执事投影。', level: 263, hp: 96000000, atk: 2280000, def: 1260000, speed: 1.29, dodge: 0.24 },
    bossMob: { id: 'boss_v4_academy_stone_guardian', name: '山门试炼碑·百艺镇院尊影', title: '天神书院外山首领 · 入院终试考官', desc: '书院山门石碑凝聚的历代英杰合击战影，击败它获推荐玉令。', level: 267, hp: 136000000, atk: 3050000, def: 1680000, speed: 1.31, dodge: 0.25 },
    clue: {
      id: 'clue_v4_academy_meng_rumor',
      title: '书院石刻：大长老“以身为种”传闻',
      shortHint: '参悟台石壁仅留一行古字：“唯以己身为种，方能开万古先河。”',
      discoveryText: '此乃书院大长老孟天正昔年论道的历史石刻投影，其深居禁地、功参造化，本卷仅以传闻与史录引出，不揭终极实力。',
      relatedCharacterIds: ['char_meng_tianzheng', 'char_shi_hao'],
    },
    puzzle1: {
      id: 'puz_v4_academy_five_paths',
      title: '五道讲武堂·流派融通考核',
      type: 'array',
      stages: [{
        prompt: '面对高防高反击首领时，何种治学思路最契合书院“不拘一格”之道？',
        mode: 'select',
        options: [
          { id: 'ap1', label: '依敌手弱点灵活调配流派、鲲鹏身法与破甲/五行神通，融会贯通', detail: '五座讲武铜钟齐鸣，导师们颔首赞许！' },
          { id: 'ap2', label: '死守单一招式永不调整配置', detail: '评语：不知变通' },
          { id: 'ap3', label: '放弃根基盲目堆叠杂学', detail: '评语：贪多失本' },
        ],
        solution: ['ap1'],
      }],
      hints: ['方向提示：书院重视融会贯通与因敌制宜。', '规则提示：灵活调配流派、鲲鹏与神通。', '答案提示：选【依敌手弱点灵活调配流派、鲲鹏身法与破甲/五行神通，融会贯通】。'],
    },
    puzzle2: {
      id: 'puz_v4_academy_seed_stele',
      title: '古碑参悟台·“以身为种”初悟',
      type: 'stele',
      stages: [{
        prompt: '瞻仰孟天正大长老留下的古碑残韵，哪一感悟最稳固自身道基？',
        mode: 'select',
        options: [
          { id: 'as1', label: '先夯实肉身、神通与五行本源，待未来真仙之上再窥以身为种全貌', detail: '碑文泛起温和金光，赐下书院评估加分！' },
          { id: 'as2', label: '立刻强行散去修为妄图一步成帝', detail: '道心躁动被轻柔震醒' },
        ],
        solution: ['as1'],
      }],
      hints: ['方向提示：循序渐进、夯实本源。', '规则提示：先固本培元。', '答案提示：选【先夯实肉身、神通与五行本源，待未来真仙之上再窥以身为种全貌】。'],
    },
    mainTitles: ['书院山门·拜访考录长老严青松', '试炼古林·击败青铜试炼傀验明根骨', '五道讲武堂·通过流派融通考核', '古碑参悟台·初悟大长老历史石刻残韵', '山门终试·击败百艺镇院尊影获推荐令'],
    sideTitles: ['藏经阁问典·向墨守真请教上界古史断代', '灵墨池采墨·获取书院蕴道灵墨助学', '同窗论剑·观摩三千州入院候补切磋'],
    hiddenTitles: ['长老禁地外韵·远观书院深处一道深不可测的温和目光', '残卷夹页·发现记载仙古遗地四层格局的古老秘图'],
  },
];

export const VOLUME4_XIANGU_BLUEPRINTS: UpperProvinceBlueprint[] = [
  {
    id: 'xiangu_layer1_outer',
    order: 1,
    group: 'xiangu_ruins',
    shortName: '仙古·外围遗迹',
    mapName: '仙古遗地·第一层：外围遗迹',
    theme: '古老石碑 · 残破仙殿 · 遗迹守卫与初阶线索',
    factionIds: ['fac_xiangu_alliance', 'fac_celestial_academy'],
    element: 'earth',
    dangerLevel: 28,
    realmIndex: 20,
    recommendedPower: 9600000,
    prereqMapId: 'prov_sin_celestial',
    prereqFlag: 'flag_v4_prov_sin_cleared',
    clearFlag: 'flag_v4_xiangu_l1_cleared',
    description: '仙古遗地第一层。残破琼楼斜插焦土，古老石碑记录着仙古纪元的昔日繁华，成群遗迹守卫仍在巡弋。',
    flavorText: '断柱残檐间飘荡着更古老纯粹的仙灵之气——这里曾是一个完整仙道纪元的碎裂一角。',
    specialRule: '仙古遗地多层探索（第 1/4 层）：完成调查、双谜题与守卫试炼，开启第二层【古代战场】。',
    subAreas: {
      cityOrSafe: { name: '遗迹前哨营（安全休整点）', summary: '仙古遗民与书院弟子搭设的临时石垒。' },
      sectOrClan: { name: '残破石碑林（古史勘察区）', summary: '遍布仙古纪元残碑与断代石刻。' },
      adventure: { name: '坍塌仙殿外廊（冒险区域）', summary: '清理古老遗迹守卫，采集仙古残碑灵石。' },
      secretOrRuin: { name: '青铜封尘秘室（隐藏遗迹）', summary: '破译外围石碑门禁，通往古代战场。' },
    },
    guideNpc: { id: 'npc_v4_xg1_guide', name: '遗迹考据师·玄墨子', role: '天神书院仙古考据执事', greeting: '仙古遗地绝非寻常刷怪之地！第一层每一通石碑都是通向核心遗迹的钥匙。' },
    keeperNpc: { id: 'npc_v4_xg1_remnant', name: '守碑遗民·石老七', role: '仙古外围引路人', greeting: '小心石像守卫，它们守了整整一个纪元，只认仙古令牌与纯粹战意。' },
    resource: {
      itemId: 'mat_v4_xiangu_stele_stone',
      name: '仙古残碑灵石',
      desc: '仙古外围断碑剥落的道纹灵石，蕴含上一纪元的沧桑法则残印。',
      gatherId: 'gather_v4_xiangu_stele_stone',
      gatherSkill: 'mining',
      gatherReqLv: 72,
      gatherName: '采集仙古残碑灵石',
      craftId: 'craft_v4_xg1_amulet',
      craftOutputId: 'eq_v4_xiangu_stele_amulet',
      craftOutputName: '仙古碑文护心符',
      craftSlot: 'necklace',
      craftDesc: '以仙古残碑灵石雕琢的护符，大幅增幅气血上限。',
    },
    normalMob: { id: 'mob_v4_xg1_warden', name: '仙古残殿石像守卫', desc: '守护外围遗迹的太古青石战偶。', level: 256, hp: 58000000, atk: 1540000, def: 890000, speed: 1.22, dodge: 0.19 },
    eliteMob: { id: 'mob_v4_xg1_gargoyle', name: '铭纹遗迹镇碑灵兽', title: '仙古第一层精英', desc: '自残破碑林苏醒的符文石兽。', level: 260, hp: 89000000, atk: 2120000, def: 1200000, speed: 1.25, dodge: 0.21 },
    bossMob: { id: 'boss_v4_xg1_gate_colossus', name: '外围遗迹·青铜碑灵巨像', title: '仙古第一层核心守卫', desc: '汇聚碑林残存法则的青铜巨像，击败它开启第二层【古代战场】。', level: 264, hp: 126000000, atk: 2820000, def: 1580000, speed: 1.26, dodge: 0.2 },
    clue: {
      id: 'clue_v4_xg1_prosperity',
      title: '仙古外围碑记：长生法鼎盛时代',
      shortHint: '半截玉碑描绘着仙古纪元天地法则完整的辉煌图景。',
      discoveryText: '碑文末尾笔锋骤转：“大变起于界外黑潮，苍穹崩裂，九天十地碎为残界，三千道州不过劫后余烬……”',
      relatedCharacterIds: ['char_meng_tianzheng', 'char_willow_god'],
    },
    puzzle1: {
      id: 'puz_v4_xg1_stele_read',
      title: '残破碑林·仙古断代拼合',
      type: 'stele',
      stages: [{
        prompt: '三块散落碑片记载仙古兴衰，请按先后顺序拼合（繁盛 → 大劫 → 封印）：',
        mode: 'sequence',
        options: [
          { id: 'x1_seal', label: '封存残界碑片', detail: '先贤封存遗地待后人' },
          { id: 'x1_boom', label: '仙道鼎盛碑片', detail: '十凶并存、长生法圆满' },
          { id: 'x1_war', label: '苍穹崩裂碑片', detail: '界外大劫突至' },
        ],
        solution: ['x1_boom', 'x1_war', 'x1_seal'],
      }],
      hints: ['方向提示：兴盛、大劫、封存。', '规则提示：仙道鼎盛 → 苍穹崩裂 → 封存残界。', '答案提示：依次选【仙道鼎盛】【苍穹崩裂】【封存残界】。'],
    },
    puzzle2: {
      id: 'puz_v4_xg1_pillar',
      title: '仙殿外廊·光影机关锁',
      type: 'mechanism',
      stages: [{
        prompt: '石殿门锁需要与残碑灵石共鸣，如何触发才不会惊动殿宇坍塌？',
        mode: 'select',
        options: [
          { id: 'x1_ok', label: '以轻柔神识引导灵石贴合门槽古纹', detail: '石门滑开，第二层古代战场雾气涌出！' },
          { id: 'x1_bad', label: '重拳轰塌石殿承重柱', detail: '碎石滚落门锁卡死' },
        ],
        solution: ['x1_ok'],
      }],
      hints: ['方向提示：以神识共鸣古纹。', '规则提示：轻柔引导灵石贴合门槽。', '答案提示：选【以轻柔神识引导灵石贴合门槽古纹】。'],
    },
    mainTitles: ['前哨石垒·拜访考据执事玄墨子', '仙殿外廊·清剿残殿石像守卫', '残破碑林·拼合仙古断代三碑', '青铜秘室·解开光影机关锁', '外围终战·击败青铜碑灵巨像'],
    sideTitles: ['守碑问旧·向石老七打听仙古遗民支脉', '灵石勘采·采集仙古残碑灵石辅助考据', '残檐搜寻·寻找遗落的古代器纹残图'],
    hiddenTitles: ['焦土柳痕·在外围古墙缝隙发现极淡的焦黑柳叶焦痕（伏笔）', '尘封石龛·开启仙古外围隐藏补给密窖'],
  },
  {
    id: 'xiangu_layer2_battlefield',
    order: 2,
    group: 'xiangu_ruins',
    shortName: '仙古·古代战场',
    mapName: '仙古遗地·第二层：古代战场',
    theme: '远古战斗残痕 · 古代兵器碎片 · 战斗映照与隐藏墓葬',
    factionIds: ['fac_xiangu_alliance', 'fac_sword_valley'],
    element: 'fire',
    dangerLevel: 29,
    realmIndex: 20,
    recommendedPower: 11200000,
    prereqMapId: 'xiangu_layer1_outer',
    prereqFlag: 'flag_v4_xiangu_l1_cleared',
    clearFlag: 'flag_v4_xiangu_l2_cleared',
    description: '仙古遗地第二层。满目暗红焦土与折断战旗，不时浮现远古强者厮杀的“战斗映照”，散落古代兵器碎片与无名英雄墓葬。',
    flavorText: '天穹血云低垂，跨越万古的残影在沙场重演昔日绝战。',
    specialRule: '仙古遗地多层探索（第 2/4 层）：产出「古代兵器碎片」，通过战斗映照开启第三层【传承区域】。',
    subAreas: {
      cityOrSafe: { name: '残垒休整壕（安全区）', summary: '古战壕护阵微光，整理古代兵器碎片。' },
      sectOrClan: { name: '无名英雄墓葬区（古史墓地）', summary: '祭奠仙古英杰，感应战斗映照感悟。' },
      adventure: { name: '赤血残兵荒原（冒险区域）', summary: '迎战焦土战煞与青铜战车，搜集兵器碎片。' },
      secretOrRuin: { name: '战斗映照古台（秘境遗迹）', summary: '直面仙古战斗烙印，推演两阶古阵破局。' },
    },
    guideNpc: { id: 'npc_v4_xg2_veteran', name: '战壕守墓人·断臂老卒影', role: '仙古战场记忆残影', greeting: '后来人莫要踩碎断刃，每一片碎铁都曾护过苍生。去战斗映照台接我等昔日一式战技吧！' },
    keeperNpc: { id: 'npc_v4_xg2_smith', name: '寻兵剑客·陆寒衣', role: '太初剑谷古战寻宝人', greeting: '古代兵器碎片残留仙古炼器大道，用来锻造上界主武器远胜寻常灵铁！' },
    resource: {
      itemId: 'mat_xiangu_weapon_shard',
      name: '古代兵器碎片',
      desc: '仙古古代战场散落的断矛残剑碎片，残留凌厉古战法则。',
      gatherId: 'gather_v4_xg2_weapon_shard',
      gatherSkill: 'mining',
      gatherReqLv: 74,
      gatherName: '搜寻古代兵器碎片',
      craftId: 'craft_v4_xg2_weapon',
      craftOutputId: 'eq_v4_xiangu_war_blade',
      craftOutputName: '仙古断尘战刃',
      craftSlot: 'weapon',
      craftDesc: '熔炼仙古古代兵器碎片重铸的上界神兵，破甲暴击锋锐无双。',
    },
    normalMob: { id: 'mob_v4_xg2_ash_soldier', name: '仙古焦土战煞', desc: '游荡于古代战场的残存战煞。', level: 260, hp: 68000000, atk: 1780000, def: 1010000, speed: 1.25, dodge: 0.21 },
    eliteMob: { id: 'mob_v4_xg2_war_chariot', name: '残破仙古青铜战车', title: '古代战场精英', desc: '依残阵冲锋的仙古青铜战车。', level: 265, hp: 104000000, atk: 2460000, def: 1380000, speed: 1.24, dodge: 0.19 },
    bossMob: { id: 'boss_v4_xg2_echo_general', name: '战斗映照·仙古百战骁将', title: '仙古第二层核心首领', desc: '重现昔日大将绝杀战阵的战斗映照，击败它开启第三层【传承区域】。', level: 269, hp: 148000000, atk: 3320000, def: 1840000, speed: 1.29, dodge: 0.23 },
    clue: {
      id: 'clue_v4_xg2_nine_heavens_foreshadow',
      title: '古代战场残甲：九天十地初闻',
      shortHint: '焦黑战甲护心镜背面刻着“守我十地，望断九天”八字血铭。',
      discoveryText: '你首次从遗物中读到「九天十地」名号——三千道州仅仅是「十地」之一域；更遥远天地仍被岁月封锁。',
      relatedCharacterIds: ['char_meng_tianzheng', 'char_shi_hao', 'char_cao_yusheng'],
    },
    puzzle1: {
      id: 'puz_v4_xg2_reflection',
      title: '战斗映照台·两阶战局推演',
      type: 'multistage',
      stages: [
        {
          title: '第一阶：识破虚实映照',
          prompt: '映照台浮现真假两道冲锋战影，如何分辨主影？',
          mode: 'select',
          options: [
            { id: 'x2_real', label: '锁定脚踏焦土留痕、枪尖引动火煞共鸣之影', detail: '虚影消散，主影露出破绽！' },
            { id: 'x2_fake', label: '追击凌空虚浮无声之幻影', detail: '落空反受余波震荡' },
          ],
          solution: ['x2_real'],
        },
        {
          title: '第二阶：承接古将遗志',
          prompt: '携哪一件残物可打开通往第三层传承区域的石桥？',
          mode: 'select',
          options: [
            { id: 'x2_flag', label: '半截刻有“传薪”古字的仙古战旗', detail: '石桥自血雾升起，传承区域在望！' },
            { id: 'x2_rust', label: '彻底朽坏的无名铁块', detail: '石桥毫无反应' },
          ],
          solution: ['x2_flag'],
        },
      ],
      hints: ['方向提示：先看实境留痕，再择“传薪”战旗。', '规则提示：一阶选留痕之影，二阶选传薪战旗。', '答案提示：依次选两项正确答案通过。'],
    },
    puzzle2: {
      id: 'puz_v4_xg2_tomb',
      title: '无名英雄墓葬·铭文镇魂',
      type: 'stele',
      stages: [{
        prompt: '无名战壕墓碑前煞气盘踞，应以何种方式祭拜平息英灵？',
        mode: 'select',
        options: [
          { id: 'tm1', label: '收剑鞠躬、敬立断刃为碑，誓不令仙古传承断绝', detail: '血煞化作金雨，古墓开启秘藏！' },
          { id: 'tm2', label: '趁乱掘开英雄衣冠冢夺宝', detail: '遭英灵怒意震退百丈' },
        ],
        solution: ['tm1'],
      }],
      hints: ['方向提示：对待战死先贤当以敬意祭奠。', '规则提示：收剑敬礼立誓续传薪火。', '答案提示：选【收剑鞠躬、敬立断刃为碑，誓不令仙古传承断绝】。'],
    },
    mainTitles: ['残垒休整壕·聆听断臂老卒残影述史', '赤血荒原·清剿焦土战煞开辟战道', '战斗映照台·两阶推演破除远古战局', '无名英雄墓·铭文镇魂感悟传薪意志', '古战终试·击败仙古百战骁将映照'],
    sideTitles: ['寻兵同行·助陆寒衣收集古代兵器碎片', '战车拆解·迎击青铜战车研习仙古机关', '残甲考证·拓印“九天十地”初现血铭'],
    hiddenTitles: ['轮回碎印·在无名战壕泥土中感应到与曹雨生相似的微弱轮回气息', '战壕秘匣·发掘仙古先贤藏匿的破甲神通感悟残页'],
  },
  {
    id: 'xiangu_layer3_inheritance',
    order: 3,
    group: 'xiangu_ruins',
    shortName: '仙古·传承区域',
    mapName: '仙古遗地·第三层：传承区域',
    theme: '古代阵法 · 三阶连环解谜 · 远古功法残篇与历史投影考核',
    factionIds: ['fac_xiangu_alliance', 'fac_celestial_academy', 'fac_butian'],
    element: 'water',
    dangerLevel: 30,
    realmIndex: 21,
    recommendedPower: 13200000,
    prereqMapId: 'xiangu_layer2_battlefield',
    prereqFlag: 'flag_v4_xiangu_l2_cleared',
    clearFlag: 'flag_v4_xiangu_l3_cleared',
    description: '星光流转的仙古传承古殿。布满古代多重阵法，留存远古功法残篇与温和考校后来者的历史人物投影。',
    flavorText: '星辉石阶直通九重道台，这里是筛选纪元薪火传人的庄严殿堂。',
    specialRule: '仙古遗地多层探索（第 3/4 层）：三阶连环解谜 + 历史投影考核，五大流派皆可通关！',
    subAreas: {
      cityOrSafe: { name: '星辉问道亭（安全区）', summary: '灵泉环绕的悟道亭，可随时切换流派预设。' },
      sectOrClan: { name: '残篇藏书石阁（传承研习区）', summary: '研读仙古阴阳与五行古法残篇。' },
      adventure: { name: '星阵试炼回廊（冒险区域）', summary: '迎战星阵道傀与剑意灵影，采集仙古传承玉髓。' },
      secretOrRuin: { name: '历史投影考核殿（核心试炼）', summary: '接受古代仙古贤者投影考核，解锁第四层核心遗迹。' },
    },
    guideNpc: { id: 'npc_v4_xg3_spirit', name: '传承殿守灵·白衣星官影', role: '仙古传承区域考官', greeting: '第三层传承考核看重「阵法悟性」与「流派融通」，请安心应考！' },
    keeperNpc: { id: 'npc_v4_xg3_scholar', name: '补天遗阁女修·凌霜月', role: '上界寻道同行者', greeting: '刚见清漪师姐与一位黑衣女子先后掠过星阵回廊——三千州奇才都在竞逐此殿机缘呢！' },
    resource: {
      itemId: 'mat_v4_xiangu_jade_marrow',
      name: '仙古传承玉髓',
      desc: '传承道台凝结的乳白玉髓，内蕴远古大道真韵。',
      gatherId: 'gather_v4_xg3_jade_marrow',
      gatherSkill: 'herbalism',
      gatherReqLv: 75,
      gatherName: '采撷仙古传承玉髓',
      craftId: 'craft_v4_xg3_necklace',
      craftOutputId: 'eq_v4_xiangu_dao_necklace',
      craftOutputName: '仙古阴阳悟道链',
      craftSlot: 'necklace',
      craftDesc: '以仙古传承玉髓串联的悟道宝链，大幅提升五行与悟性。',
    },
    normalMob: { id: 'mob_v4_xg3_array_puppet', name: '星阵演化道傀', desc: '仙古传承大阵投射出的五行道傀。', level: 265, hp: 80000000, atk: 2080000, def: 1180000, speed: 1.26, dodge: 0.22 },
    eliteMob: { id: 'mob_v4_xg3_sword_spirit', name: '仙古剑意灵影', title: '传承回廊精英', desc: '承袭仙古剑道残篇的青衣剑影。', level: 270, hp: 122000000, atk: 2860000, def: 1580000, speed: 1.3, dodge: 0.25 },
    bossMob: { id: 'boss_v4_xg3_sage_projection', name: '仙古贤者·传承考官投影', title: '仙古第三层核心首领 · 远古历史投影', desc: '仙古传道贤者留下的公平考核投影，击败它叩开第四层【核心遗迹】。', level: 274, hp: 172000000, atk: 3880000, def: 2140000, speed: 1.31, dodge: 0.24 },
    clue: {
      id: 'clue_v4_xg3_yinyang_script',
      title: '传承殿残篇：阴阳五行合道真解',
      shortHint: '石阁案几陈列着半卷黑白二气的仙古残经，与鲲鹏阴阳纹隐隐相通。',
      discoveryText: '残经点明：剑修借鲲鹏身法、体修融十凶力道、五行演阴阳轮转、刀修破甲、身法反击，大道殊途同归！',
      relatedCharacterIds: ['char_qing_yi', 'char_witch', 'char_shi_hao'],
    },
    puzzle1: {
      id: 'puz_v4_xg3_multistage_array',
      title: '仙古传承大阵·三阶连环解谜',
      type: 'multistage',
      stages: [
        {
          title: '第一阶：阴阳定基',
          prompt: '步入传承大阵需先定阴阳二气，请同时点亮哪两枚基石？',
          mode: 'elements',
          options: [
            { id: 'yy_sun', label: '太阳金乌符石', detail: '阳气升腾破除迷雾' },
            { id: 'yy_moon', label: '太阴玄水符石', detail: '阴气沉凝稳固阵盘' },
            { id: 'yy_chaos', label: '狂暴雷煞碎石', detail: '冲乱阵纹复位' },
          ],
          solution: ['yy_sun', 'yy_moon'],
        },
        {
          title: '第二阶：五行相生序',
          prompt: '按「木 → 火 → 土」五行相生之序贯通三座传承灯柱：',
          mode: 'sequence',
          options: [
            { id: 'el_earth', label: '厚土载物灯', detail: '火生土，第三' },
            { id: 'el_wood', label: '青木生发灯', detail: '生机之始，第一' },
            { id: 'el_fire', label: '离火明道灯', detail: '木生火，第二' },
          ],
          solution: ['el_wood', 'el_fire', 'el_earth'],
        },
        {
          title: '第三阶：承道问心',
          prompt: '大阵最后发问：求取仙古传承，所为何事？',
          mode: 'select',
          options: [
            { id: 'dao_open', label: '借前贤薪火印证己道，走通属于自己的长生路', detail: '三阶大阵圆满贯通，核心考核殿金门大开！' },
            { id: 'dao_copy', label: '照搬古法寸步不改以求捷径', detail: '刻舟求剑难成大器' },
          ],
          solution: ['dao_open'],
        },
      ],
      hints: ['方向提示：阴阳并济、木火土相生、借薪火印证己道。', '规则提示：太阳+太阴 → 青木离火厚土 → 印证己道。', '答案提示：依次完成三阶即可完美破阵。'],
    },
    puzzle2: {
      id: 'puz_v4_xg3_script_combine',
      title: '藏书石阁·残篇校勘',
      type: 'combine',
      stages: [{
        prompt: '哪一组合可校勘出《仙古阴阳合道诀》真意？',
        mode: 'select',
        options: [
          { id: 'sc1', label: '以「阴阳互济」统御「五行生克」，化繁为简', detail: '残篇金光流转，化作合道感悟！' },
          { id: 'sc2', label: '删去五行只留单一刚猛吐纳', detail: '经义断绝无法成篇' },
        ],
        solution: ['sc1'],
      }],
      hints: ['方向提示：阴阳统御五行。', '规则提示：化繁为简、阴阳互济。', '答案提示：选【以「阴阳互济」统御「五行生克」，化繁为简】。'],
    },
    mainTitles: ['星辉问道亭·拜见守灵白衣星官影', '星阵回廊·清剿演化道傀稳步推进', '仙古大阵·破除三阶连环传承谜题', '藏书石阁·校勘远古功法残篇', '投影考核·击败仙古贤者考官开启核心层'],
    sideTitles: ['同道相逢·向凌霜月打听清漪与魔女在遗地内的行踪', '玉髓采撷·采集仙古传承玉髓献礼藏书阁', '流派印证·在问道亭测试高阶流派协同威力'],
    hiddenTitles: ['残经夹注·发现一页记载模糊白衣背影（不显名讳）的远古残页', '星官密库·开启第三层隐藏淬器灵匣'],
  },
  {
    id: 'xiangu_layer4_core',
    order: 4,
    group: 'xiangu_ruins',
    shortName: '仙古·核心遗迹',
    mapName: '仙古遗地·第四层：核心遗迹',
    theme: '多层机关 · 传承终试 · 特殊守护者与九天十地伏笔',
    factionIds: ['fac_xiangu_alliance', 'fac_celestial_academy'],
    element: 'metal',
    dangerLevel: 31,
    realmIndex: 21,
    recommendedPower: 15800000,
    prereqMapId: 'xiangu_layer3_inheritance',
    prereqFlag: 'flag_v4_xiangu_l3_cleared',
    clearFlag: 'flag_v4_xiangu_l4_cleared',
    description:
      '《第四卷：三千道州·上界风云》高潮核心遗迹。巨型青铜祭坛悬浮于碎裂星海，多层古代机关拱卫着万古纪事石殿——仅揭示仙古与九天十地伏笔，绝不提前开放仙王级核心战争。',
    flavorText: '星穹尽头宏伟古关虚影一闪而逝，随即被无形界壁遮蔽——真正的风暴仍在更遥远的未来。',
    specialRule: '第四卷高潮终章（仙古第 4/4 层）：严守叙事边界，不提前开放九天十地、异域与仙王核心战争！',
    subAreas: {
      cityOrSafe: { name: '星海祭坛前坪（安全区）', summary: '直面核心石殿前的宁静平台。' },
      sectOrClan: { name: '万古仙古纪事壁（历史记录区）', summary: '阅读本卷允许揭示的仙古纪元断代古史。' },
      adventure: { name: '多层机关星桥（冒险区域）', summary: '突破巡殿神傀与星渊古蛟，采掘仙古本源星核。' },
      secretOrRuin: { name: '核心传承圣殿（本卷高潮终战）', summary: '破解多层机关并击败万古镇殿尊灵，圆满收官第四卷！' },
    },
    guideNpc: { id: 'npc_v4_xg4_keeper', name: '核心遗迹守誓灵·太古钟灵', role: '仙古核心殿守护者', greeting: '从下界荒村、北海、虚神界走到三千道州仙古核心，你已完成惊人蜕变。通过此殿终试，接过仙古薪火吧！' },
    keeperNpc: { id: 'npc_v4_xg4_chronicle', name: '书院密使·青莲长老投影', role: '天神书院核心接引使', greeting: '大长老嘱托：核心遗迹之后的天地远超三千道州想象，稳固当下根基，待未来篇章再踏九天之路。' },
    resource: {
      itemId: 'mat_v4_xiangu_star_core',
      name: '仙古本源星核',
      desc: '仙古核心星海凝聚的璀璨星核，本卷最高阶炼器珍材。',
      gatherId: 'gather_v4_xg4_star_core',
      gatherSkill: 'mining',
      gatherReqLv: 76,
      gatherName: '采掘仙古本源星核',
      craftId: 'craft_v4_xg4_armor',
      craftOutputId: 'eq_v4_xiangu_star_robe',
      craftOutputName: '仙古星海镇道战甲',
      craftSlot: 'top',
      craftDesc: '以仙古本源星核合炼的上界巅峰道甲，护体减伤卓越。',
    },
    normalMob: { id: 'mob_v4_xg4_star_warden', name: '星桥核心巡殿神傀', desc: '镇守多层机关桥的鎏金道傀。', level: 270, hp: 95000000, atk: 2450000, def: 1380000, speed: 1.28, dodge: 0.22 },
    eliteMob: { id: 'mob_v4_xg4_astral_dragon', name: '太古遗种·星渊古蛟', title: '仙古核心层精英', desc: '盘踞星海祭坛边缘的太古星蛟遗种。', level: 275, hp: 145000000, atk: 3350000, def: 1850000, speed: 1.3, dodge: 0.24 },
    bossMob: { id: 'boss_v4_xg4_core_guardian', name: '仙古核心守护者·万古镇殿尊灵', title: '第四卷终章首领 · 仙古遗地核心试炼', desc: '压制在渡劫极境的公平核心守护者投影，击败它圆满完成第四卷！', level: 280, hp: 205000000, atk: 4550000, def: 2520000, speed: 1.33, dodge: 0.25 },
    clue: {
      id: 'clue_v4_xg4_nine_heavens_prelude',
      title: '仙古核心密录：九天十地与无尽未来伏笔',
      shortHint: '核心石殿尽头青铜天门紧闭不启，门缝渗出一缕遥远苍茫气息。',
      discoveryText: '万古纪事壁写下第四卷终章启示：三千道州只是十地一隅，九天之上与界海彼岸的真正史诗静候未来篇章。',
      relatedCharacterIds: ['char_meng_tianzheng', 'char_shi_hao', 'char_willow_god', 'char_cao_yusheng'],
    },
    puzzle1: {
      id: 'puz_v4_xg4_core_mechanism',
      title: '核心圣殿·多层星轨机关',
      type: 'multistage',
      stages: [
        {
          title: '第一层机关：对齐三千道州星盘',
          prompt: '拨动外圈星环，使你亲历过的三千道州脉络归于一线：',
          mode: 'select',
          options: [
            { id: 'cm1', label: '以接引古殿为始，串联火石青玄兽剑罪七州归入书院星枢', detail: '外圈星盘发出宏大共鸣！' },
            { id: 'cm2', label: '打乱道州星位强行注入灵力', detail: '星环逆转重置' },
          ],
          solution: ['cm1'],
        },
        {
          title: '第二层机关：印证仙古四层探索',
          prompt: '按由外而内顺序点亮前三重仙古殿名：',
          mode: 'sequence',
          options: [
            { id: 'l_inh', label: '传承区域', detail: '第三层' },
            { id: 'l_out', label: '外围遗迹', detail: '第一层' },
            { id: 'l_war', label: '古代战场', detail: '第二层' },
          ],
          solution: ['l_out', 'l_war', 'l_inh'],
        },
      ],
      hints: ['方向提示：串联七州归入书院，再按外围→古代战场→传承区域点亮。', '规则提示：一层选七州归入书院，二层选外围→古代战场→传承。', '答案提示：依次完成两层机关即可开启核心终试！'],
    },
    puzzle2: {
      id: 'puz_v4_xg4_seal_respect',
      title: '青铜天门·界外封禁之谜',
      type: 'stele',
      stages: [{
        prompt: '面对通往九天十地的沉重青铜封印，此刻应当如何行事？',
        mode: 'select',
        options: [
          { id: 'sr1', label: '拓印仙古历史线索与星图伏笔，待日后踏入更高纪元再启天门', detail: '青铜门降下认可金印，赐予第四卷终章勋记！' },
          { id: 'sr2', label: '不顾因果强行轰击九天封禁', detail: '法则反震警告：尚未至彼纪元！' },
        ],
        solution: ['sr1'],
      }],
      hints: ['方向提示：本卷止步于三千道州与仙古伏笔。', '规则提示：拓印历史线索与伏笔，稳妥收官。', '答案提示：选【拓印仙古历史线索与星图伏笔，待日后踏入更高纪元再启天门】。'],
    },
    mainTitles: ['星海祭坛·拜见核心守誓太古钟灵', '星桥破阻·清剿核心巡殿神傀', '核心圣殿·破解多层星轨机关', '青铜天门·拓印九天十地历史伏笔', '第四卷终章·击败万古镇殿尊灵'],
    sideTitles: ['书院密嘱·听取青莲长老投影关于未来的告诫', '星核采掘·采掘仙古本源星核锻造巅峰道甲', '纪事壁抄录·整理仙古断代全卷送归书院藏经阁'],
    hiddenTitles: ['帝关遥鸣·于星海深处隐约听见一声遥远号角（后期伏笔）', '仙古秘匣·开启第四卷终极淬炼奇物宝箱'],
  },
];

export const UPPER_REALM_MIST_PROVINCES: UpperProvinceMistEntry[] = [
  { id: 'mist_prov_thunder', name: '雷州·九霄劫域', epithet: '雷道圣土（迷雾未探）', rumorSummary: '苍穹终年雷海翻涌，藏有太古雷帝十凶零星雷纹残迹。', historicalNote: '仅渡劫与雷道宗师可安然涉足深处。', plannedTheme: '雷道劫池与太古雷帝线索（后续扩展）', modId: 'perfect_zhetian' },
  { id: 'mist_prov_demon', name: '魔州·暗渊古域', epithet: '截天与魔道故地（迷雾未探）', rumorSummary: '截天教总坛隐匿于群峰之间，时常传出魔女奇闻。', historicalNote: '正魔大教历代交锋的灰色地带。', plannedTheme: '截天教总坛与魔道试炼（后续扩展）', modId: 'perfect_zhetian' },
  { id: 'mist_prov_celestial_race', name: '天州·天人古族域', epithet: '天人族祖地（迷雾未探）', rumorSummary: '云曦所属的天人族祖脉坐落于此，皇道法则森严。', historicalNote: '与下界天人族分支存在复杂羁绊。', plannedTheme: '天人族祖地与云曦后续剧情（后续扩展）', modId: 'perfect_zhetian' },
  { id: 'mist_prov_five_elements', name: '五行州·太极灵域', epithet: '五行山秘境（迷雾未探）', rumorSummary: '传闻坐落着五行山不老神泉，五行灵修圣地。', historicalNote: '五行相生相克之法在此演至极致。', plannedTheme: '五行灵修高阶秘境（后续扩展）', modId: 'perfect_zhetian' },
  { id: 'mist_prov_immortal_mountain', name: '玄州·不老山域', epithet: '古老长生道统（迷雾未探）', rumorSummary: '秦族不老山雄踞此州，仙雾缭绕。', historicalNote: '长生世家格局中的重要一极。', plannedTheme: '不老山与长生法探讨（后续扩展）', modId: 'perfect_zhetian' },
  { id: 'mist_prov_yuantian', name: '元天州·秘境古域', epithet: '元天至尊遗迹（迷雾未探）', rumorSummary: '每逢大世开启元天秘境，各州天骄争夺圣果。', historicalNote: '年轻石昊初登三千道州扬名之地。', plannedTheme: '元天秘境限时争夺战（后续扩展）', modId: 'perfect_zhetian' },
  { id: 'mist_prov_sword', name: '剑州·万古剑海', epithet: '上界剑修圣域（迷雾未探）', rumorSummary: '整州山川宛若横卧巨剑，云端剑气十万里。', historicalNote: '太初剑谷总坛与剑草伏笔所在地。', plannedTheme: '高阶剑道总坛与剑草伏笔（后续扩展）', modId: 'perfect_zhetian' },
  { id: 'mist_prov_azure_abyss', name: '冥州·九幽葬土', epithet: '轮回与葬士传闻（迷雾未探）', rumorSummary: '大雾终年不散，偶有轮回碑少年与葬士踪影。', historicalNote: '埋藏跨纪元诡谲因果，现阶段严禁涉足。', plannedTheme: '曹雨生轮回线与葬域伏笔（后续扩展）', modId: 'perfect_zhetian' },
];
