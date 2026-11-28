import {
  CraftingRecipe,
  ExplorationNodeDefinition,
  GatheringAction,
  HistoricalClueDefinition,
  ItemDefinition,
  LegendCharacterDefinition,
  MapDefinition,
  MonsterDefinition,
  NpcDefinition,
  PuzzleDefinition,
  QuestDefinition,
  TechniqueDefinition,
} from '../types';
import {
  UPPER_REALM_MIST_PROVINCES,
  UpperProvinceBlueprint,
  VOLUME4_ALL_MAP_CHAIN,
  VOLUME4_PROVINCE_BLUEPRINTS,
  VOLUME4_PROVINCE_CHAIN,
  VOLUME4_XIANGU_BLUEPRINTS,
  VOLUME4_XIANGU_RUINS_CHAIN,
} from './upperRealmBlueprints';

export {
  UPPER_REALM_MIST_PROVINCES,
  VOLUME4_ALL_MAP_CHAIN,
  VOLUME4_PROVINCE_BLUEPRINTS,
  VOLUME4_PROVINCE_CHAIN,
  VOLUME4_XIANGU_BLUEPRINTS,
  VOLUME4_XIANGU_RUINS_CHAIN,
};

const ALL_VOLUME4_BLUEPRINTS: UpperProvinceBlueprint[] = [
  ...VOLUME4_PROVINCE_BLUEPRINTS,
  ...VOLUME4_XIANGU_BLUEPRINTS,
];

const MOD_ID = 'perfect_zhetian' as const;

// -------------------------------------------------------------------------
// Extra Upper Realm Utility Items (Affix Crystal, Academy Jade, Dao Pill)
// -------------------------------------------------------------------------
const EXTRA_UPPER_ITEMS: Record<string, ItemDefinition> = {
  mat_upper_affix_crystal: {
    id: 'mat_upper_affix_crystal',
    name: '上界道纹淬炼晶',
    category: 'material',
    rarity: 'immortal',
    description: '三千道州与仙古遗地凝结的高纯道纹晶体，可用于高阶装备淬炼与词条强化。',
    sellPrice: 95000,
    buyPrice: 280000,
    stackable: true,
    sourceHint: '三千道州首领掉落 / 天才竞争 / 势力与书院兑换 / 炼器提纯',
    modId: MOD_ID,
  },
  item_upper_academy_jade: {
    id: 'item_upper_academy_jade',
    name: '天神书院·问道推荐令',
    category: 'quest',
    rarity: 'immortal',
    description: '天神书院考录长老颁发的青玉推荐信物，象征三千道州历练获得书院初步认可。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '完成天神书院外山终试 / 书院考核任务',
    modId: MOD_ID,
  },
  pill_upper_dao_enlighten: {
    id: 'pill_upper_dao_enlighten',
    name: '三千州·青莲悟道丹',
    category: 'pill',
    rarity: 'immortal',
    description: '以青药灵州青莲长生露与仙古灵材合炼的上界悟道灵丹，服用可获海量修为并临时增幅攻防。',
    sellPrice: 120000,
    buyPrice: 360000,
    stackable: true,
    consumeEffect: {
      cultivationXp: 2400000,
      healHp: 99999999,
      healQi: 99999999,
      combatBuff: {
        id: 'buff_upper_dao_enlighten',
        name: '青莲悟道气韵',
        durationSec: 600,
        atkPct: 0.14,
        defPct: 0.12,
        critRate: 0.05,
        elementDmgPct: 0.12,
      },
    },
    sourceHint: '青药灵州丹阁 / 炼丹合成 / 天神书院与势力商店',
    modId: MOD_ID,
  },
};

// -------------------------------------------------------------------------
// 5 Upper Realm Mod-Gated Techniques (Aligned to the 5 Combat Styles)
// -------------------------------------------------------------------------
export const VOLUME4_TECHNIQUES: Record<string, TechniqueDefinition> = {
  tech_v4_butian_moon_sutra: {
    id: 'tech_v4_butian_moon_sutra',
    name: '补天教·青月阴阳诀',
    category: 'fiveElement',
    stage: 'immortal',
    rarity: 'immortal',
    element: 'water',
    maxLevel: 100,
    description: '补天教上界秘传阴阳五行经义，融合青月冷焰与太阴水华，契合五行灵修高阶协同。',
    passivePerLevel: { atk: 12500, def: 8200, maxQi: 14000, elementDmg: 3200, cultivationMult: 0.14 },
    activeSkill: {
      name: '青月阴阳潮',
      qiCost: 180,
      cooldownSec: 7,
      dmgMultiplier: 3.15,
      element: 'water',
      description: '引动青月冷焰与五行灵潮合击敌手，触发高额属性穿透伤害。',
    },
    unlockSource: '补天教外阁声望兑换 / 天神书院藏经阁',
    modId: MOD_ID,
  },
  tech_v4_sword_valley_kunpeng: {
    id: 'tech_v4_sword_valley_kunpeng',
    name: '太初剑谷·扶摇斩星剑',
    category: 'external',
    stage: 'immortal',
    rarity: 'immortal',
    element: 'metal',
    weaponType: 'sword',
    maxLevel: 100,
    description: '太初剑谷结合鲲鹏极速身法演化的上界剑诀，瞬息九剑连斩，锋芒凌厉。',
    passivePerLevel: { atk: 16800, critRate: 0.004, dodgeRate: 0.003 },
    activeSkill: {
      name: '扶摇九霄剑',
      qiCost: 175,
      cooldownSec: 6.5,
      dmgMultiplier: 3.25,
      element: 'metal',
      description: '以极速身法绕袭斩出九道星河剑气，大幅提升连击与暴击威能。',
    },
    unlockSource: '太初剑谷势力兑换 / 残剑古战州探索',
    modId: MOD_ID,
  },
  tech_v4_jietian_armor_cleave: {
    id: 'tech_v4_jietian_armor_cleave',
    name: '截天教·截天裂甲刀典',
    category: 'external',
    stage: 'immortal',
    rarity: 'immortal',
    element: 'fire',
    weaponType: 'blade',
    maxLevel: 100,
    description: '截天教刚猛霸道的破甲重刀秘典，截取天地杀机一刀斩碎强敌护体罡气。',
    passivePerLevel: { atk: 18500, def: 6200, critRate: 0.0035 },
    activeSkill: {
      name: '截天断岳斩',
      qiCost: 190,
      cooldownSec: 7.5,
      dmgMultiplier: 3.4,
      element: 'fire',
      description: '蓄满截天刀煞重劈而下，对高防与残血首领造成致命破甲斩杀。',
    },
    unlockSource: '截天教势力兑换 / 仙古第二层探索',
    modId: MOD_ID,
  },
  tech_v4_sky_ant_force_body: {
    id: 'tech_v4_sky_ant_force_body',
    name: '太古神山·天角力之战体',
    category: 'internal',
    stage: 'immortal',
    rarity: 'immortal',
    element: 'earth',
    maxLevel: 100,
    description: '观摩太古万兽州小天角蚁血脉力道感悟所创的上界体修横炼真经，力拔山岳、不动如钟。',
    passivePerLevel: { atk: 12000, def: 15500, maxHp: 125000, cultivationMult: 0.1 },
    activeSkill: {
      name: '力极崩岳拳',
      qiCost: 165,
      cooldownSec: 7,
      dmgMultiplier: 3.05,
      healRatio: 0.08,
      element: 'earth',
      description: '凝聚纯粹力道挥出金光巨拳震慑敌手，同时运转气血回复自身伤势。',
    },
    unlockSource: '太古神山妖盟兑换 / 小天角蚁力量试炼',
    modId: MOD_ID,
  },
  tech_v4_academy_void_step: {
    id: 'tech_v4_academy_void_step',
    name: '天神书院·缩地流光步',
    category: 'movement',
    stage: 'immortal',
    rarity: 'immortal',
    element: 'wood',
    maxLevel: 100,
    description: '天神书院藏经阁收录的上界极速遁法，配合闪避反击可在毫厘间卸力还击。',
    passivePerLevel: { atk: 11200, def: 7800, dodgeRate: 0.005, critRate: 0.003 },
    activeSkill: {
      name: '流光幻影反击',
      qiCost: 150,
      cooldownSec: 6,
      dmgMultiplier: 2.95,
      element: 'wood',
      description: '瞬步留影避开锋芒并借势发动高频连环反刺。',
    },
    unlockSource: '天神书院藏经阁兑换 / 书院试炼场',
    modId: MOD_ID,
  },
};

// -------------------------------------------------------------------------
// Upper Realm New Legend Character: 小天角蚁 (Strict Anti-Spoiler Staged Reveal)
// -------------------------------------------------------------------------
export const VOLUME4_LEGEND_CHARACTERS: LegendCharacterDefinition[] = [
  {
    id: 'char_sky_horn_ant',
    trueName: '小天角蚁',
    worldLine: 'perfect_world',
    eraId: 'luan_gu_three_thousand',
    powerTier: 4,
    firstAppearStage: 1,
    primaryMapId: 'prov_beast_state',
    relatedMapIds: ['prov_beast_state', 'upper_celestial_academy', 'xiangu_layer2_battlefield', 'xiangu_layer4_core'],
    projectionTrial: {
      title: '金蚁古坛 · 力之极境试炼',
      description: '与太古十凶天角蚁幼脉在力之古坛正面切磋纯粹力道与实战抗压。',
      minRealmIndex: 20,
      trialBossId: 'boss_v4_beast_ant_echo',
      rewardCultivationXp: 3600000,
      rewardSpiritStones: 65,
      rewardPlotFlag: 'flag_proj_sky_horn_ant',
    },
    inheritance: {
      title: '天角力道印记',
      description: '通过小天角蚁血脉与力量考核，领悟十凶肉身协同奥义。',
      techniqueId: 'tech_v4_sky_ant_force_body',
      rewardCultivationXp: 4200000,
      unlockGate: {
        minRealmIndex: 20,
        requiredEraId: 'luan_gu_three_thousand',
        requiredClues: ['clue_v4_beast_sky_ant'],
        requiredPlotFlags: ['flag_proj_sky_horn_ant', 'flag_v4_prov_beast_cleared'],
      },
    },
    stages: [
      {
        stage: 1,
        displayName: '金色小蚁 · 神山奇闻',
        title: '太古万兽州异闻',
        appearanceForm: '拳头大小的金色幼蚁虚影',
        powerDisplay: '传闻：能徒手举起万钧神岳',
        summary: '万兽州妖族间流传着一只暴躁却豪爽的金色小蚁传闻，常在力之古坛寻找体修强者切磋。',
        codexGroup: 'rumor',
        unlockGate: { minRealmIndex: 19, requiredPlotFlags: ['flag_v4_upper_realm_entered'] },
      },
      {
        stage: 2,
        displayName: '金蚁幼童 · 古坛寻战',
        title: '太古遗脉初显',
        appearanceForm: '金光缭绕的金色幼蚁',
        powerDisplay: '乱古法 · 神火境极境力道',
        summary: '在太古万兽州金蚁古坛留下深刻金色拳印，对身负鲲鹏传承之人格外投缘。',
        codexGroup: 'mystery',
        unlockGate: { minRealmIndex: 20, requiredClues: ['clue_v4_beast_sky_ant'] },
      },
      {
        stage: 3,
        displayName: '小天角蚁 · 十凶遗脉',
        title: '太古十凶天角蚁之后',
        appearanceForm: '少年期天角蚁战影',
        powerDisplay: '纯粹肉身力之极境',
        summary: '仙古十凶天角蚁一脉最后遗孤，虽年幼却背负查明仙古血战真相与为兄姐复仇之志。',
        codexGroup: 'known',
        unlockGate: { minRealmIndex: 20, requiredPlotFlags: ['flag_proj_sky_horn_ant'] },
      },
      {
        stage: 4,
        displayName: '小天角蚁 · 仙古同袍',
        title: '力破万法 · 十凶同行者',
        appearanceForm: '金色战铠少年力神影',
        powerDisplay: '力道极境（成长期）',
        summary: '与石昊及三千道州英杰并肩探索仙古遗地，其真正巅峰战力仍将在更遥远的未来纪元绽放。',
        codexGroup: 'known',
        unlockGate: { minRealmIndex: 21, requiredPlotFlags: ['flag_proj_sky_horn_ant', 'flag_v4_xiangu_l4_cleared'] },
      },
    ],
  },
];

// -------------------------------------------------------------------------
// Procedural Builders From UpperProvinceBlueprint (13 Formal Playable Maps)
// -------------------------------------------------------------------------
const VOLUME4_ITEMS_MAP: Record<string, ItemDefinition> = { ...EXTRA_UPPER_ITEMS };
const VOLUME4_GATHERING_MAP: Record<string, GatheringAction> = {};
const VOLUME4_RECIPES_LIST: CraftingRecipe[] = [];
const VOLUME4_MAPS_MAP: Record<string, MapDefinition> = {};
const VOLUME4_NPCS_MAP: Record<string, NpcDefinition> = {};
const VOLUME4_MONSTERS_MAP: Record<string, MonsterDefinition> = {};
const VOLUME4_PUZZLES_MAP: Record<string, PuzzleDefinition> = {};
const VOLUME4_NODES_LIST: ExplorationNodeDefinition[] = [];
const VOLUME4_QUESTS_MAP: Record<string, QuestDefinition> = {};
const VOLUME4_CLUES_LIST: HistoricalClueDefinition[] = [];

function buildEquipmentStatsForBlueprint(bp: UpperProvinceBlueprint, idx: number): ItemDefinition['baseStats'] {
  const tier = idx + 1;
  const baseAtk = 68000 + tier * 24000;
  const baseDef = 42000 + tier * 15500;
  const baseHp = 520000 + tier * 195000;
  const slot = bp.resource.craftSlot;
  if (slot === 'weapon') {
    return {
      atk: Math.round(baseAtk * 2.1),
      critRate: 0.09,
      armorPen: 0.14,
      attackSpeed: 0.12,
      element: bp.element,
      elementDmg: 0.18,
    };
  }
  if (slot === 'top' || slot === 'cloak' || slot === 'helmet' || slot === 'belt' || slot === 'bottom') {
    return {
      def: Math.round(baseDef * 1.45),
      maxHp: Math.round(baseHp * 1.4),
      atk: Math.round(baseAtk * 0.55),
      dmgReduction: 0.06,
      dodgeRate: slot === 'bottom' || slot === 'cloak' ? 0.07 : 0.03,
    };
  }
  return {
    atk: Math.round(baseAtk * 1.15),
    def: Math.round(baseDef * 0.85),
    maxHp: Math.round(baseHp * 0.9),
    critRate: 0.06,
    element: bp.element,
    elementDmg: 0.14,
    armorPen: slot === 'gloves' || slot === 'eyewear' ? 0.09 : 0.04,
  };
}

ALL_VOLUME4_BLUEPRINTS.forEach((bp, idx) => {
  const stepNum = idx + 1;
  const copperBase = 48000 + stepNum * 12000;
  const xpBase = 240000 + stepNum * 78000;
  const cultBase = 360000 + stepNum * 115000;
  const themeColor =
    bp.group === 'xiangu_ruins'
      ? '#c084fc'
      : bp.element === 'fire'
        ? '#f97316'
        : bp.element === 'wood'
          ? '#34d399'
          : bp.element === 'water'
            ? '#38bdf8'
            : bp.element === 'earth'
              ? '#eab308'
              : '#cbd5e1';

  // 1. Unique regional resource item + crafted equipment
  VOLUME4_ITEMS_MAP[bp.resource.itemId] = {
    id: bp.resource.itemId,
    name: bp.resource.name,
    category: bp.resource.gatherSkill === 'herbalism' ? 'herb' : bp.resource.gatherSkill === 'mining' ? 'ore' : 'material',
    rarity: bp.group === 'xiangu_ruins' ? 'immortal' : 'artifact',
    description: bp.resource.desc,
    sellPrice: 28000 + stepNum * 6500,
    buyPrice: 95000 + stepNum * 18000,
    stackable: true,
    sourceHint: `${bp.mapName}采集 / 怪物保底掉落 / 驻地NPC与势力商铺`,
    modId: MOD_ID,
  };

  VOLUME4_ITEMS_MAP[bp.resource.craftOutputId] = {
    id: bp.resource.craftOutputId,
    name: bp.resource.craftOutputName,
    category: 'equipment',
    rarity: bp.group === 'xiangu_ruins' || stepNum >= 8 ? 'immortal' : 'artifact',
    description: bp.resource.craftDesc,
    sellPrice: 165000 + stepNum * 38000,
    stackable: false,
    slot: bp.resource.craftSlot,
    weaponType: bp.resource.craftSlot === 'weapon' ? 'blade' : undefined,
    reqRealmIndex: Math.max(19, bp.realmIndex),
    baseStats: buildEquipmentStatsForBlueprint(bp, idx),
    sourceHint: `工坊炼制（${bp.resource.name}） / ${bp.mapName}首领掉落`,
    modId: MOD_ID,
  };

  // 2. Gathering action
  VOLUME4_GATHERING_MAP[bp.resource.gatherId] = {
    id: bp.resource.gatherId,
    skillId: bp.resource.gatherSkill,
    name: bp.resource.gatherName,
    description: `在${bp.mapName}采集区域特产【${bp.resource.name}】，有几率伴生上界道纹淬炼晶。`,
    reqLevel: bp.resource.gatherReqLv,
    reqMapId: bp.id,
    durationSec: 6.5,
    xpGain: 1200 + stepNum * 180,
    masteryXpGain: 140 + stepNum * 18,
    outputItemId: bp.resource.itemId,
    outputQty: [1, 3],
    rareDrop: { itemId: 'mat_upper_affix_crystal', chance: 0.14 },
    modId: MOD_ID,
  };

  // 3. Crafting recipe using the regional resource
  VOLUME4_RECIPES_LIST.push({
    id: bp.resource.craftId,
    skillId: 'artifactForging',
    name: `炼制·${bp.resource.craftOutputName}`,
    description: `以${bp.shortName}特产【${bp.resource.name}】融合上界道纹淬炼晶锻造${bp.resource.craftOutputName}。`,
    reqLevel: Math.max(55, bp.resource.gatherReqLv - 4),
    durationSec: 9,
    xpGain: 2800 + stepNum * 420,
    masteryXpGain: 260 + stepNum * 25,
    ingredients: [
      { itemId: bp.resource.itemId, count: 4 },
      { itemId: 'mat_upper_affix_crystal', count: 1 },
    ],
    outputItemId: bp.resource.craftOutputId,
    outputQty: 1,
    categoryLabel: bp.group === 'xiangu_ruins' ? '仙古炼器' : '三千道州神兵',
    modId: MOD_ID,
  });

  // 4. Monsters (Normal / Elite / Boss)
  VOLUME4_MONSTERS_MAP[bp.normalMob.id] = {
    id: bp.normalMob.id,
    name: bp.normalMob.name,
    tier: 'normal',
    mapId: bp.id,
    level: bp.normalMob.level,
    hp: bp.normalMob.hp,
    atk: bp.normalMob.atk,
    def: bp.normalMob.def,
    attackSpeed: bp.normalMob.speed,
    hitRate: 0.94,
    dodgeRate: bp.normalMob.dodge,
    element: bp.element,
    xpReward: Math.round(xpBase * 0.6),
    cultivationReward: Math.round(cultBase * 0.65),
    copperReward: [Math.round(copperBase * 0.55), Math.round(copperBase * 0.85)],
    spiritStoneChance: 0.35,
    drops: [
      { itemId: bp.resource.itemId, chance: 0.34, minQty: 1, maxQty: 2 },
      { itemId: 'mat_upper_affix_crystal', chance: 0.08, minQty: 1, maxQty: 1 },
    ],
    description: bp.normalMob.desc,
    subAreaName: bp.subAreas.adventure.name,
    modId: MOD_ID,
  };

  VOLUME4_MONSTERS_MAP[bp.eliteMob.id] = {
    id: bp.eliteMob.id,
    name: bp.eliteMob.name,
    title: bp.eliteMob.title,
    tier: 'elite',
    mapId: bp.id,
    level: bp.eliteMob.level,
    hp: bp.eliteMob.hp,
    atk: bp.eliteMob.atk,
    def: bp.eliteMob.def,
    attackSpeed: bp.eliteMob.speed,
    hitRate: 0.95,
    dodgeRate: bp.eliteMob.dodge,
    element: bp.element,
    xpReward: Math.round(xpBase * 1.45),
    cultivationReward: Math.round(cultBase * 1.55),
    copperReward: [Math.round(copperBase * 1.3), Math.round(copperBase * 1.9)],
    spiritStoneChance: 0.65,
    drops: [
      { itemId: bp.resource.itemId, chance: 0.58, minQty: 2, maxQty: 3 },
      { itemId: 'mat_upper_affix_crystal', chance: 0.22, minQty: 1, maxQty: 1 },
      { itemId: 'pill_upper_dao_enlighten', chance: 0.14, minQty: 1, maxQty: 1 },
    ],
    description: bp.eliteMob.desc,
    subAreaName: bp.subAreas.adventure.name,
    modId: MOD_ID,
  };

  VOLUME4_MONSTERS_MAP[bp.bossMob.id] = {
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
    hitRate: 0.97,
    dodgeRate: bp.bossMob.dodge,
    element: bp.element,
    xpReward: Math.round(xpBase * 3.6),
    cultivationReward: Math.round(cultBase * 3.8),
    copperReward: [Math.round(copperBase * 3.2), Math.round(copperBase * 4.6)],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: bp.resource.itemId, chance: 0.92, minQty: 3, maxQty: 5 },
      { itemId: 'mat_upper_affix_crystal', chance: 0.55, minQty: 1, maxQty: 2 },
      { itemId: bp.resource.craftOutputId, chance: 0.28, minQty: 1, maxQty: 1 },
      { itemId: 'pill_upper_dao_enlighten', chance: 0.32, minQty: 1, maxQty: 1 },
    ],
    description: bp.bossMob.desc,
    subAreaName: bp.subAreas.secretOrRuin.name,
    modId: MOD_ID,
  };

  // 5. NPCs (2 per map, with alternative regional material shop so zero material softlocks exist)
  VOLUME4_NPCS_MAP[bp.guideNpc.id] = {
    id: bp.guideNpc.id,
    name: bp.guideNpc.name,
    role: bp.guideNpc.role,
    mapId: bp.id,
    greeting: bp.guideNpc.greeting,
    services: ['quest', 'heal'],
    modId: MOD_ID,
  };

  VOLUME4_NPCS_MAP[bp.keeperNpc.id] = {
    id: bp.keeperNpc.id,
    name: bp.keeperNpc.name,
    role: bp.keeperNpc.role,
    mapId: bp.id,
    greeting: bp.keeperNpc.greeting,
    services: ['quest', 'shop', 'teach'],
    shopItems: [
      { itemId: bp.resource.itemId, price: 88000 + stepNum * 15000, currency: 'copper' },
      { itemId: 'mat_upper_affix_crystal', price: 260000, currency: 'copper' },
      { itemId: 'pill_upper_dao_enlighten', price: 320000, currency: 'copper' },
    ],
    modId: MOD_ID,
  };

  // 6. MapDefinition
  VOLUME4_MAPS_MAP[bp.id] = {
    id: bp.id,
    name: bp.mapName,
    type: 'adventure',
    zoneType: bp.group === 'xiangu_ruins' ? 'secret_realm' : 'adventure',
    stage: 'immortal',
    dangerLevel: bp.dangerLevel,
    recommendedRealmIndex: bp.realmIndex,
    recommendedPower: bp.recommendedPower,
    description: bp.description,
    flavorText: bp.flavorText,
    eraId: 'luan_gu_three_thousand',
    modId: MOD_ID,
    prereqMapIds: bp.prereqMapId ? [bp.prereqMapId] : undefined,
    specialRuleSummary: bp.specialRule,
    subAreas: [
      { id: `${bp.id}_sub_city`, name: bp.subAreas.cityOrSafe.name, dangerHint: '安全休整', summary: bp.subAreas.cityOrSafe.summary },
      { id: `${bp.id}_sub_sect`, name: bp.subAreas.sectOrClan.name, dangerHint: '势力据点', summary: bp.subAreas.sectOrClan.summary },
      { id: `${bp.id}_sub_adv`, name: bp.subAreas.adventure.name, dangerHint: '激战冒险', summary: bp.subAreas.adventure.summary },
      { id: `${bp.id}_sub_ruin`, name: bp.subAreas.secretOrRuin.name, dangerHint: '秘境遗迹', summary: bp.subAreas.secretOrRuin.summary },
    ],
    unlockCondition: {
      minRealmIndex: bp.realmIndex,
      requiredEraId: 'luan_gu_three_thousand',
      requiredPlotFlags: [bp.prereqFlag],
    },
    gatheringIds: [bp.resource.gatherId],
    specialResources: [bp.resource.name, bp.resource.craftOutputName],
    regionGroup: bp.group,
    regionOrder: bp.order,
    regionTheme: bp.theme,
    isOriginalProvince: bp.isOriginalProvince,
    factionIds: bp.factionIds,
  };

  // 7. Historical Clue
  VOLUME4_CLUES_LIST.push({
    id: bp.clue.id,
    title: bp.clue.title,
    mapId: bp.id,
    eraId: 'luan_gu_three_thousand',
    minRealmIndex: bp.realmIndex,
    shortHint: bp.clue.shortHint,
    discoveryText: bp.clue.discoveryText,
    relatedCharacterIds: bp.clue.relatedCharacterIds,
    grantsPlotFlag: `flag_clue_${bp.id}`,
    rewardCultivationXp: Math.round(cultBase * 0.9),
  });

  // 8. Two Puzzles per Map
  VOLUME4_PUZZLES_MAP[bp.puzzle1.id] = {
    id: bp.puzzle1.id,
    title: bp.puzzle1.title,
    mapId: bp.id,
    nodeId: `node_v4_${bp.id}_m3`,
    type: bp.puzzle1.type,
    category: 'main',
    description: `${bp.mapName}核心互动谜题（一）：依据区域线索与法则规律破阵前行。`,
    clueNotes: [bp.clue.shortHint, bp.specialRule],
    hints: bp.puzzle1.hints,
    stages: bp.puzzle1.stages,
    rewards: {
      cultivationXp: Math.round(cultBase * 1.1),
      copper: Math.round(copperBase * 1.2),
      spiritStones: 8 + stepNum,
      items: [{ itemId: bp.resource.itemId, count: 2 }],
      perfectBonusCopper: Math.round(copperBase * 0.5),
    },
    modId: MOD_ID,
  };

  VOLUME4_PUZZLES_MAP[bp.puzzle2.id] = {
    id: bp.puzzle2.id,
    title: bp.puzzle2.title,
    mapId: bp.id,
    nodeId: `node_v4_${bp.id}_m4`,
    type: bp.puzzle2.type,
    category: 'main',
    description: `${bp.mapName}核心互动谜题（二）：贯通深层秘境与下一站星路坐标。`,
    clueNotes: [bp.subAreas.secretOrRuin.summary, bp.flavorText],
    hints: bp.puzzle2.hints,
    stages: bp.puzzle2.stages,
    rewards: {
      cultivationXp: Math.round(cultBase * 1.25),
      copper: Math.round(copperBase * 1.3),
      spiritStones: 10 + stepNum,
      items: [{ itemId: 'mat_upper_affix_crystal', count: 1 }],
      perfectBonusCopper: Math.round(copperBase * 0.6),
    },
    modId: MOD_ID,
  };

  // 9. 10 Exploration Nodes per Map (5 Main + 3 Side + 2 Hidden)
  const m1 = `node_v4_${bp.id}_m1`;
  const m2 = `node_v4_${bp.id}_m2`;
  const m3 = `node_v4_${bp.id}_m3`;
  const m4 = `node_v4_${bp.id}_m4`;
  const m5 = `node_v4_${bp.id}_m5`;
  const s1 = `node_v4_${bp.id}_s1`;
  const s2 = `node_v4_${bp.id}_s2`;
  const s3 = `node_v4_${bp.id}_s3`;
  const h1 = `node_v4_${bp.id}_h1`;
  const h2 = `node_v4_${bp.id}_h2`;

  const m5PlotFlags = [bp.clearFlag];
  const m5RewardItems: { itemId: string; count: number }[] = [
    { itemId: bp.resource.itemId, count: 3 },
    { itemId: 'mat_upper_affix_crystal', count: 1 },
  ];
  if (bp.id === 'upper_celestial_academy') {
    m5RewardItems.push({ itemId: 'item_upper_academy_jade', count: 1 });
  }
  if (bp.id === 'xiangu_layer4_core') {
    m5PlotFlags.push('flag_v4_volume4_cleared');
  }

  VOLUME4_NODES_LIST.push(
    {
      id: m1,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_city`,
      title: bp.mainTitles[0],
      category: 'main',
      actionType: 'npc_dialogue',
      summary: `前往${bp.subAreas.cityOrSafe.name}与${bp.guideNpc.name}会面，了解本州形势。`,
      narrative: bp.guideNpc.greeting,
      requiredFlags: [bp.prereqFlag],
      minRealmIndex: bp.realmIndex,
      requireOnMap: true,
      targetNpcId: bp.guideNpc.id,
      npcDialogue: {
        buttonLabel: `拜访${bp.guideNpc.name}`,
        speakerLine: bp.guideNpc.greeting,
        replyLine: `我已明晰${bp.shortName}局势，定当步步为营、勘破此地秘辛！`,
      },
      rewards: {
        cultivationXp: Math.round(cultBase * 0.7),
        copper: Math.round(copperBase * 0.8),
        spiritStones: 6 + stepNum,
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    },
    {
      id: m2,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_adv`,
      title: bp.mainTitles[1],
      category: 'main',
      actionType: 'combat_clear',
      summary: `在${bp.subAreas.adventure.name}清剿 3 只【${bp.normalMob.name}】，适应本州威压。`,
      narrative: `经历数场硬仗，你已彻底摸清${bp.shortName}灵兽与道傀的攻伐节奏。`,
      requiredNodes: [m1],
      requiredKills: { monsterId: bp.normalMob.id, count: 3 },
      requireOnMap: true,
      rewards: {
        cultivationXp: Math.round(cultBase * 0.95),
        copper: Math.round(copperBase * 1.0),
        items: [{ itemId: bp.resource.itemId, count: 2 }],
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    },
    {
      id: m3,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_ruin`,
      title: bp.mainTitles[2],
      category: 'main',
      actionType: 'puzzle_trial',
      summary: `破解【${bp.puzzle1.title}】，打开${bp.subAreas.secretOrRuin.name}外层禁制。`,
      narrative: `随着阵纹归位，${bp.shortName}深处的古老秘境缓缓显露真容。`,
      requiredNodes: [m2],
      puzzleId: bp.puzzle1.id,
      requireOnMap: true,
      rewards: {
        cultivationXp: Math.round(cultBase * 1.1),
        copper: Math.round(copperBase * 1.1),
        clueIds: [bp.clue.id],
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    },
    {
      id: m4,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_ruin`,
      title: bp.mainTitles[3],
      category: 'main',
      actionType: 'puzzle_trial',
      summary: `解开【${bp.puzzle2.title}】，锁定核心守卫与后续道州星标。`,
      narrative: `古碑与阵图彼此呼应，核心守关强敌的战意已自秘境深处升腾。`,
      requiredNodes: [m3],
      puzzleId: bp.puzzle2.id,
      requireOnMap: true,
      rewards: {
        cultivationXp: Math.round(cultBase * 1.25),
        copper: Math.round(copperBase * 1.25),
        items: [{ itemId: 'pill_upper_dao_enlighten', count: 1 }],
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    },
    {
      id: m5,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_ruin`,
      title: bp.mainTitles[4],
      category: 'main',
      actionType: 'combat_clear',
      summary: `正面击败区域首领【${bp.bossMob.name}】，完成${bp.shortName}主线征服！`,
      narrative: `随着${bp.bossMob.name}战影散作漫天灵辉，${bp.shortName}核心传承印记落入你掌心，更广阔的前路就此洞开！`,
      requiredNodes: [m4],
      requiredKills: { monsterId: bp.bossMob.id, count: 1 },
      requireOnMap: true,
      rewards: {
        cultivationXp: Math.round(cultBase * 2.2),
        copper: Math.round(copperBase * 2.4),
        spiritStones: 16 + stepNum * 2,
        items: m5RewardItems,
        plotFlags: m5PlotFlags,
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    },
    // 3 Side Nodes
    {
      id: s1,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_sect`,
      title: bp.sideTitles[0],
      category: 'side',
      actionType: 'npc_dialogue',
      summary: `拜访${bp.keeperNpc.name}，深入了解本州道统秘辛与资源渠道。`,
      narrative: bp.keeperNpc.greeting,
      requiredNodes: [m1],
      requireOnMap: true,
      targetNpcId: bp.keeperNpc.id,
      npcDialogue: {
        buttonLabel: `请教${bp.keeperNpc.name}`,
        speakerLine: bp.keeperNpc.greeting,
        replyLine: `多谢指点！三千道州浩瀚无边，正需广结善缘、互通有无。`,
      },
      rewards: {
        cultivationXp: Math.round(cultBase * 0.8),
        copper: Math.round(copperBase * 0.9),
        items: [{ itemId: bp.resource.itemId, count: 1 }],
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    },
    {
      id: s2,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_adv`,
      title: bp.sideTitles[1],
      category: 'side',
      actionType: 'gather_handin',
      summary: `收集 2 份【${bp.resource.name}】（采集、怪落或商铺皆可）支援本州执事。`,
      narrative: `交付特产灵材后，本州执事欣然回赠丰厚灵石与道纹淬炼材料。`,
      requiredNodes: [m1],
      requiredItems: [{ itemId: bp.resource.itemId, count: 2, consume: true }],
      suggestedSkillId: bp.resource.gatherSkill,
      requireOnMap: true,
      rewards: {
        cultivationXp: Math.round(cultBase * 0.95),
        copper: Math.round(copperBase * 1.15),
        spiritStones: 10 + stepNum,
        items: [{ itemId: 'mat_upper_affix_crystal', count: 1 }],
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    },
    {
      id: s3,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_adv`,
      title: bp.sideTitles[2],
      category: 'side',
      actionType: 'combat_clear',
      summary: `击退 1 只精英强敌【${bp.eliteMob.name}】，验证自身流派实战成色。`,
      narrative: `在精英强敌的重压下，你的战斗流派与神通衔接愈发纯熟圆融。`,
      requiredNodes: [m2],
      requiredKills: { monsterId: bp.eliteMob.id, count: 1 },
      requireOnMap: true,
      rewards: {
        cultivationXp: Math.round(cultBase * 1.2),
        copper: Math.round(copperBase * 1.35),
        items: [{ itemId: 'pill_upper_dao_enlighten', count: 1 }],
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    },
    // 2 Hidden Nodes (Unlocked after all A+B nodes on this map complete)
    {
      id: h1,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_ruin`,
      title: bp.hiddenTitles[0],
      category: 'hidden',
      actionType: 'timed_observation',
      summary: `在完成本州主支线后静心感应隐藏异象，揭开深层历史伏笔。`,
      narrative: `尘埃落定之际，一缕跨越漫长岁月的上界回响映入灵台，让你对三千道州与仙古真相多了一分洞察。`,
      requireMapABComplete: true,
      observationDurationSec: 4,
      requireOnMap: true,
      rewards: {
        cultivationXp: Math.round(cultBase * 1.45),
        spiritStones: 14 + stepNum,
        items: [{ itemId: 'mat_upper_affix_crystal', count: 1 }],
        plotFlags: [`flag_hidden_${bp.id}_1`],
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    },
    {
      id: h2,
      mapId: bp.id,
      subAreaId: `${bp.id}_sub_ruin`,
      title: bp.hiddenTitles[1],
      category: 'hidden',
      actionType: 'npc_dialogue',
      summary: `探查秘境暗龛，收取先贤遗留的上界秘藏与淬炼奇物。`,
      narrative: `暗龛石匣轻启，蕴含古老道韵的奇珍与手札尽归囊中。`,
      requireMapABComplete: true,
      requiredNodes: [h1],
      requireOnMap: true,
      targetNpcId: bp.keeperNpc.id,
      npcDialogue: {
        buttonLabel: '启封隐藏秘龛',
        speakerLine: `能将${bp.shortName}内外脉络尽数走通者屈指可数，这份隐藏秘藏理应归你所有！`,
        replyLine: `谨记前贤嘱托，继续探寻三千道州与仙古深处！`,
      },
      rewards: {
        cultivationXp: Math.round(cultBase * 1.65),
        copper: Math.round(copperBase * 1.8),
        spiritStones: 18 + stepNum,
        items: [
          { itemId: bp.resource.itemId, count: 3 },
          { itemId: 'mat_upper_affix_crystal', count: 2 },
        ],
        plotFlags: [`flag_hidden_${bp.id}_2`],
      },
      isOriginalExtension: bp.isOriginalProvince,
      modId: MOD_ID,
    }
  );

  // 10. Regional Quest
  VOLUME4_QUESTS_MAP[`quest_v4_${bp.id}`] = {
    id: `quest_v4_${bp.id}`,
    title: `第四卷 · ${bp.shortName}开拓录`,
    type: 'main',
    giverNpcId: bp.guideNpc.id,
    description: `在${bp.mapName}完成主线探索并击败区域首领【${bp.bossMob.name}】，稳固上界立足之基。`,
    reqRealmIndex: bp.realmIndex,
    modId: MOD_ID,
    isOriginalExtension: bp.isOriginalProvince,
    objectives: [
      { type: 'boss', targetId: bp.bossMob.id, targetName: bp.bossMob.name, required: 1 },
      { type: 'explore', targetId: m5, targetName: bp.mainTitles[4], required: 1 },
    ],
    rewards: {
      copper: Math.round(copperBase * 2.5),
      cultivationXp: Math.round(cultBase * 2.1),
      spiritStones: 18 + stepNum * 2,
      items: [{ itemId: bp.resource.itemId, count: 3 }],
      plotFlags: [bp.clearFlag],
    },
  };
});

// Add 2 extra universal Upper Realm crafting recipes (Pill + Affix Crystal refinement)
VOLUME4_RECIPES_LIST.push(
  {
    id: 'craft_v4_dao_enlighten_pill',
    skillId: 'pillRefining',
    name: '炼丹·三千州青莲悟道丹',
    description: '以青药灵州青莲长生露与界壁星髓晶合炼上界悟道丹。',
    reqLevel: 64,
    durationSec: 8,
    xpGain: 3400,
    masteryXpGain: 320,
    ingredients: [
      { itemId: 'mat_v4_azure_lotus_dew', count: 2 },
      { itemId: 'mat_v4_ascension_crystal', count: 1 },
    ],
    outputItemId: 'pill_upper_dao_enlighten',
    outputQty: 1,
    categoryLabel: '上界丹道',
    modId: MOD_ID,
  },
  {
    id: 'craft_v4_affix_crystal_refine',
    skillId: 'artifactForging',
    name: '提纯·上界道纹淬炼晶',
    description: '熔炼火州赤渊神火晶与石州太古玄黄母石提纯出高纯道纹淬炼晶。',
    reqLevel: 64,
    durationSec: 7.5,
    xpGain: 3100,
    masteryXpGain: 290,
    ingredients: [
      { itemId: 'mat_v4_fire_divine_crystal', count: 2 },
      { itemId: 'mat_v4_xuanhuang_ore', count: 2 },
    ],
    outputItemId: 'mat_upper_affix_crystal',
    outputQty: 1,
    categoryLabel: '上界炼材',
    modId: MOD_ID,
  }
);

export const VOLUME4_ITEMS: Record<string, ItemDefinition> = VOLUME4_ITEMS_MAP;
export const VOLUME4_GATHERING: Record<string, GatheringAction> = VOLUME4_GATHERING_MAP;
export const VOLUME4_RECIPES: CraftingRecipe[] = VOLUME4_RECIPES_LIST;
export const VOLUME4_MAPS: Record<string, MapDefinition> = VOLUME4_MAPS_MAP;
export const VOLUME4_NPCS: Record<string, NpcDefinition> = VOLUME4_NPCS_MAP;
export const VOLUME4_MONSTERS: Record<string, MonsterDefinition> = VOLUME4_MONSTERS_MAP;
export const VOLUME4_PUZZLES: Record<string, PuzzleDefinition> = VOLUME4_PUZZLES_MAP;
export const VOLUME4_NODES: ExplorationNodeDefinition[] = VOLUME4_NODES_LIST;
export const VOLUME4_QUESTS: Record<string, QuestDefinition> = VOLUME4_QUESTS_MAP;
export const VOLUME4_CLUES: HistoricalClueDefinition[] = VOLUME4_CLUES_LIST;
