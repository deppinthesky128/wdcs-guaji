import {
  BossCategory,
  CraftingRecipe,
  EquipmentSlot,
  GatheringAction,
  ItemDefinition,
  ItemRarity,
  ModPackId,
  SkillId,
} from '../types';

const MOD_ID: ModPackId = 'perfect_zhetian';

export type AscensionBossMarrowCategory =
  | 'zhenxian'
  | 'jinxian'
  | 'taiyi'
  | 'daluo'
  | 'xianzun'
  | 'xianwang'
  | 'quasidi'
  | 'xiandi';

export const BOSS_CATEGORY_TO_MARROW_ID: Partial<Record<BossCategory, string>> = {
  zhenxian: 'mat_marrow_zhenxian',
  jinxian: 'mat_marrow_jinxian',
  taiyi: 'mat_marrow_taiyi',
  daluo: 'mat_marrow_daluo',
  xianzun: 'mat_marrow_xianzun',
  xianwang: 'mat_marrow_xianwang',
  quasidi: 'mat_marrow_quasidi',
  xiandi: 'mat_marrow_xiandi',
};

interface MarrowSpec {
  category: AscensionBossMarrowCategory;
  id: string;
  name: string;
  realmLabel: string;
  rarity: ItemRarity;
  sellPrice: number;
}

const MARROW_SPECS: readonly MarrowSpec[] = [
  {
    category: 'zhenxian',
    id: 'mat_marrow_zhenxian',
    name: '真仙道髓',
    realmLabel: '真仙级首领',
    rarity: 'immortal',
    sellPrice: 5000,
  },
  {
    category: 'jinxian',
    id: 'mat_marrow_jinxian',
    name: '金仙道髓',
    realmLabel: '金仙级首领',
    rarity: 'immortal',
    sellPrice: 12000,
  },
  {
    category: 'taiyi',
    id: 'mat_marrow_taiyi',
    name: '太乙道髓',
    realmLabel: '太乙金仙级首领',
    rarity: 'immortal',
    sellPrice: 30000,
  },
  {
    category: 'daluo',
    id: 'mat_marrow_daluo',
    name: '大罗道髓',
    realmLabel: '大罗金仙级首领',
    rarity: 'immortal',
    sellPrice: 75000,
  },
  {
    category: 'xianzun',
    id: 'mat_marrow_xianzun',
    name: '仙尊道髓',
    realmLabel: '仙尊级首领',
    rarity: 'immortal',
    sellPrice: 180000,
  },
  {
    category: 'xianwang',
    id: 'mat_marrow_xianwang',
    name: '仙王道髓',
    realmLabel: '仙王级首领',
    rarity: 'primordial',
    sellPrice: 450000,
  },
  {
    category: 'quasidi',
    id: 'mat_marrow_quasidi',
    name: '准帝道髓',
    realmLabel: '准仙帝级首领',
    rarity: 'primordial',
    sellPrice: 1200000,
  },
  {
    category: 'xiandi',
    id: 'mat_marrow_xiandi',
    name: '仙帝道髓',
    realmLabel: '仙帝级首领',
    rarity: 'primordial',
    sellPrice: 3200000,
  },
];

export const ASCENSION_BOSS_MARROW_ITEMS: Record<string, ItemDefinition> = Object.fromEntries(
  MARROW_SPECS.map((spec) => [
    spec.id,
    {
      id: spec.id,
      name: spec.name,
      category: 'material',
      rarity: spec.rarity,
      description: `斩杀【${spec.realmLabel}】后必然凝结的仙道本源道髓，可用于法宝炼器工坊进阶仙道神装。`,
      sellPrice: spec.sellPrice,
      stackable: true,
      sourceHint: `击杀${spec.realmLabel} 100% 固定掉落 1 枚（在线与离线同源）`,
      modId: MOD_ID,
    } satisfies ItemDefinition,
  ])
);

export type AscensionGatheringSkillId =
  | 'mining'
  | 'woodcutting'
  | 'herbalism'
  | 'hunting'
  | 'fishing';

interface GatheringSkillMeta {
  skillId: AscensionGatheringSkillId;
  idSuffix: 'mining' | 'wood' | 'herb' | 'hunt' | 'fish';
  category: ItemDefinition['category'];
  verb: string;
  skillLabel: string;
}

const GATHERING_SKILLS_META: readonly GatheringSkillMeta[] = [
  { skillId: 'mining', idSuffix: 'mining', category: 'ore', verb: '开采', skillLabel: '采矿' },
  { skillId: 'woodcutting', idSuffix: 'wood', category: 'wood', verb: '采伐', skillLabel: '伐木' },
  { skillId: 'herbalism', idSuffix: 'herb', category: 'herb', verb: '采摘', skillLabel: '采药' },
  { skillId: 'hunting', idSuffix: 'hunt', category: 'material', verb: '狩猎', skillLabel: '狩猎' },
  { skillId: 'fishing', idSuffix: 'fish', category: 'material', verb: '垂钓', skillLabel: '钓鱼' },
];

export interface AscensionTierSpec {
  tierIdx: number; // 1..9
  tierKey: string; // 'T1'..'T9'
  tierLabel: string;
  realmName: string;
  reqRealmIndex: number;
  gatherLevel: number; // 100..900
  gatherDurationSec: number; // 60..140
  marrowCategory: AscensionBossMarrowCategory | null;
  marrowCount: number; // 0 for T1
  gatherMatCount: number; // non-weapon base count
  weaponBaseAtk: number;
  armorBaseDef: number;
  armorBaseHp: number;
  craftReqLevel: number;
  craftDurationSec: number;
  craftXpGain: number;
  rarity: ItemRarity;
  equipPrefix: string;
  gatheringNames: Record<AscensionGatheringSkillId, string>;
}

export const ASCENSION_TIER_SPECS: readonly AscensionTierSpec[] = [
  {
    tierIdx: 1,
    tierKey: 'T1',
    tierLabel: 'T1 · 真仙母坯',
    realmName: '真仙',
    reqRealmIndex: 22,
    gatherLevel: 100,
    gatherDurationSec: 60,
    marrowCategory: null,
    marrowCount: 0,
    gatherMatCount: 8888,
    weaponBaseAtk: 2.0e6,
    armorBaseDef: 5.5e6,
    armorBaseHp: 5.5e7,
    craftReqLevel: 15,
    craftDurationSec: 8,
    craftXpGain: 3200,
    rarity: 'immortal',
    equipPrefix: '真仙·玄冥',
    gatheringNames: {
      mining: '玄冥仙金矿',
      woodcutting: '百炼扶桑木',
      herbalism: '九叶真仙草',
      hunting: '太古仙兽骨',
      fishing: '沧溟玉髓鱼',
    },
  },
  {
    tierIdx: 2,
    tierKey: 'T2',
    tierLabel: 'T2 · 金仙境',
    realmName: '金仙',
    reqRealmIndex: 23,
    gatherLevel: 200,
    gatherDurationSec: 70,
    marrowCategory: 'zhenxian',
    marrowCount: 30,
    gatherMatCount: 999,
    weaponBaseAtk: 1.25e7,
    armorBaseDef: 3.4e7,
    armorBaseHp: 3.4e8,
    craftReqLevel: 22,
    craftDurationSec: 10,
    craftXpGain: 6800,
    rarity: 'immortal',
    equipPrefix: '金仙·不朽',
    gatheringNames: {
      mining: '不朽赤金矿',
      woodcutting: '金乌栖神木',
      herbalism: '不朽金莲蕊',
      hunting: '金鹏妖皇羽',
      fishing: '星河金鳞鲤',
    },
  },
  {
    tierIdx: 3,
    tierKey: 'T3',
    tierLabel: 'T3 · 太乙金仙',
    realmName: '太乙金仙',
    reqRealmIndex: 24,
    gatherLevel: 300,
    gatherDurationSec: 80,
    marrowCategory: 'jinxian',
    marrowCount: 50,
    gatherMatCount: 1222,
    weaponBaseAtk: 8.2e7,
    armorBaseDef: 2.2e8,
    armorBaseHp: 2.2e9,
    craftReqLevel: 30,
    craftDurationSec: 12,
    craftXpGain: 14000,
    rarity: 'immortal',
    equipPrefix: '太乙·混沌',
    gatheringNames: {
      mining: '太乙混沌铁',
      woodcutting: '建木残枝',
      herbalism: '太乙悟道芝',
      hunting: '真龙逆鳞髓',
      fishing: '光阴琉璃鲲',
    },
  },
  {
    tierIdx: 4,
    tierKey: 'T4',
    tierLabel: 'T4 · 大罗金仙',
    realmName: '大罗金仙',
    reqRealmIndex: 25,
    gatherLevel: 400,
    gatherDurationSec: 90,
    marrowCategory: 'taiyi',
    marrowCount: 80,
    gatherMatCount: 1555,
    weaponBaseAtk: 6.8e8,
    armorBaseDef: 1.85e9,
    armorBaseHp: 1.85e10,
    craftReqLevel: 38,
    craftDurationSec: 14,
    craftXpGain: 28000,
    rarity: 'immortal',
    equipPrefix: '大罗·星辰',
    gatheringNames: {
      mining: '大罗星辰砂',
      woodcutting: '世界树心木',
      herbalism: '大罗岁月花',
      hunting: '麒麟镇岳角',
      fishing: '虚空映月蛟',
    },
  },
  {
    tierIdx: 5,
    tierKey: 'T5',
    tierLabel: 'T5 · 仙尊境',
    realmName: '仙尊',
    reqRealmIndex: 26,
    gatherLevel: 500,
    gatherDurationSec: 100,
    marrowCategory: 'daluo',
    marrowCount: 120,
    gatherMatCount: 1888,
    weaponBaseAtk: 8.55e10,
    armorBaseDef: 2.36e11,
    armorBaseHp: 2.36e12,
    craftReqLevel: 46,
    craftDurationSec: 16,
    craftXpGain: 56000,
    rarity: 'immortal',
    equipPrefix: '仙尊·九天',
    gatheringNames: {
      mining: '九天仙尊晶',
      woodcutting: '雷劫古桐木',
      herbalism: '仙尊魂元果',
      hunting: '白虎裂空牙',
      fishing: '界海玄渊鳌',
    },
  },
  {
    tierIdx: 6,
    tierKey: 'T6',
    tierLabel: 'T6 · 仙王境',
    realmName: '仙王',
    reqRealmIndex: 27,
    gatherLevel: 600,
    gatherDurationSec: 110,
    marrowCategory: 'xianzun',
    marrowCount: 170,
    gatherMatCount: 2222,
    weaponBaseAtk: 4.82e13,
    armorBaseDef: 1.31e14,
    armorBaseHp: 1.31e15,
    craftReqLevel: 54,
    craftDurationSec: 18,
    craftXpGain: 110000,
    rarity: 'primordial',
    equipPrefix: '仙王·万古',
    gatheringNames: {
      mining: '万古仙王玉',
      woodcutting: '不死神柳枝',
      herbalism: '仙王长生药',
      hunting: '鲲鹏极道骨',
      fishing: '暗渊噬星鲸',
    },
  },
  {
    tierIdx: 7,
    tierKey: 'T7',
    tierLabel: 'T7 · 准仙帝',
    realmName: '准仙帝',
    reqRealmIndex: 28,
    gatherLevel: 700,
    gatherDurationSec: 120,
    marrowCategory: 'xianwang',
    marrowCount: 230,
    gatherMatCount: 2888,
    weaponBaseAtk: 3.6e16,
    armorBaseDef: 9.66e16,
    armorBaseHp: 9.66e17,
    craftReqLevel: 64,
    craftDurationSec: 20,
    craftXpGain: 220000,
    rarity: 'primordial',
    equipPrefix: '准帝·法则',
    gatheringNames: {
      mining: '准帝法则金',
      woodcutting: '纪元青铜木',
      herbalism: '准帝涅槃莲',
      hunting: '帝兽原始血',
      fishing: '终极古海龙',
    },
  },
  {
    tierIdx: 8,
    tierKey: 'T8',
    tierLabel: 'T8 · 仙帝境',
    realmName: '仙帝',
    reqRealmIndex: 29,
    gatherLevel: 800,
    gatherDurationSec: 130,
    marrowCategory: 'quasidi',
    marrowCount: 600,
    gatherMatCount: 3999,
    weaponBaseAtk: 1.4e20,
    armorBaseDef: 3.78e20,
    armorBaseHp: 3.78e21,
    craftReqLevel: 76,
    craftDurationSec: 22,
    craftXpGain: 450000,
    rarity: 'primordial',
    equipPrefix: '仙帝·映照',
    gatheringNames: {
      mining: '映照仙帝源',
      woodcutting: '鸿蒙道祖木',
      herbalism: '仙帝万古芝',
      hunting: '太初祖龙髓',
      fishing: '时间长河灵',
    },
  },
  {
    tierIdx: 9,
    tierKey: 'T9',
    tierLabel: 'T9 · 仙帝极巅',
    realmName: '仙帝极巅',
    reqRealmIndex: 29,
    gatherLevel: 900,
    gatherDurationSec: 140,
    marrowCategory: 'xiandi',
    marrowCount: 1000,
    gatherMatCount: 6666,
    weaponBaseAtk: 1.4e21,
    armorBaseDef: 3.78e21,
    armorBaseHp: 3.78e22,
    craftReqLevel: 88,
    craftDurationSec: 24,
    craftXpGain: 900000,
    rarity: 'primordial',
    equipPrefix: '极巅·祭道',
    gatheringNames: {
      mining: '祭道归墟金',
      woodcutting: '上苍源初木',
      herbalism: '祭道不灭草',
      hunting: '始祖诡源核',
      fishing: '超脱混沌鱼',
    },
  },
];

export function getAscensionGatherItemId(
  gatherLevel: number,
  skillId: AscensionGatheringSkillId
): string {
  const meta = GATHERING_SKILLS_META.find((m) => m.skillId === skillId)!;
  return `mat_g${gatherLevel}_${meta.idSuffix}`;
}

export function getAscensionGatherActionId(
  gatherLevel: number,
  skillId: AscensionGatheringSkillId
): string {
  const meta = GATHERING_SKILLS_META.find((m) => m.skillId === skillId)!;
  return `gather_g${gatherLevel}_${meta.idSuffix}`;
}

export const ASCENSION_GATHERING_ITEMS: Record<string, ItemDefinition> = {};
export const ASCENSION_GATHERING_ACTIONS: GatheringAction[] = [];

for (const tier of ASCENSION_TIER_SPECS) {
  for (const skMeta of GATHERING_SKILLS_META) {
    const itemId = getAscensionGatherItemId(tier.gatherLevel, skMeta.skillId);
    const actionId = getAscensionGatherActionId(tier.gatherLevel, skMeta.skillId);
    const matName = tier.gatheringNames[skMeta.skillId];
    const itemRarity: ItemRarity = tier.tierIdx >= 6 ? 'primordial' : 'immortal';
    const sellPrice = Math.round(450 * Math.pow(2.4, tier.tierIdx - 1));
    // Calibrated so Lv.900 (950 XP/s) stays within globalBalance Lv.999 ~24h @ 10x curve
    const xpPerSec = 390 + (tier.tierIdx - 1) * 70;
    const xpGain = Math.round(tier.gatherDurationSec * xpPerSec);
    const minOut = 120 + (tier.tierIdx - 1) * 15;
    const maxOut = 180 + (tier.tierIdx - 1) * 25;

    ASCENSION_GATHERING_ITEMS[itemId] = {
      id: itemId,
      name: matName,
      category: skMeta.category,
      rarity: itemRarity,
      description: `${tier.realmName}阶高阶生活采集材，炼制【${tier.tierKey}】仙道进阶装备的五大本源材料之一。`,
      sellPrice,
      stackable: true,
      sourceHint: `生活采集·${skMeta.skillLabel} Lv.${tier.gatherLevel}（基础耗时 ${tier.gatherDurationSec}s）`,
      modId: MOD_ID,
    };

    ASCENSION_GATHERING_ACTIONS.push({
      id: actionId,
      skillId: skMeta.skillId as SkillId,
      name: `${skMeta.verb}${matName}`,
      description: `Lv.${tier.gatherLevel} 仙道采集点：基础耗时 ${tier.gatherDurationSec}s，稳定产出【${matName}】供 ${tier.tierKey} 装备锻造。`,
      reqLevel: tier.gatherLevel,
      durationSec: tier.gatherDurationSec,
      xpGain,
      masteryXpGain: 120 * tier.tierIdx,
      outputItemId: itemId,
      outputQty: [minOut, maxOut],
      modId: MOD_ID,
    });
  }
}

export type AscensionEquipSlot =
  | 'weapon'
  | 'top'
  | 'bottom'
  | 'shoulder'
  | 'cloak'
  | 'helmet'
  | 'gloves'
  | 'belt'
  | 'shoes'
  | 'necklace'
  | 'earring'
  | 'eyewear'
  | 'medal'
  | 'ring1';

interface SlotTemplateMeta {
  slot: AscensionEquipSlot;
  nameSuffix: string;
  roleGroup: 'weapon' | 'core_armor' | 'func_armor' | 'accessory' | 'ring';
}

export const ASCENSION_14_SLOT_TEMPLATES: readonly SlotTemplateMeta[] = [
  { slot: 'weapon', nameSuffix: '道剑', roleGroup: 'weapon' },
  { slot: 'top', nameSuffix: '道袍', roleGroup: 'core_armor' },
  { slot: 'bottom', nameSuffix: '战裤', roleGroup: 'core_armor' },
  { slot: 'shoulder', nameSuffix: '护肩', roleGroup: 'core_armor' },
  { slot: 'cloak', nameSuffix: '战氅', roleGroup: 'core_armor' },
  { slot: 'helmet', nameSuffix: '道冠', roleGroup: 'func_armor' },
  { slot: 'gloves', nameSuffix: '护手', roleGroup: 'func_armor' },
  { slot: 'belt', nameSuffix: '玉带', roleGroup: 'func_armor' },
  { slot: 'shoes', nameSuffix: '道靴', roleGroup: 'func_armor' },
  { slot: 'necklace', nameSuffix: '道链', roleGroup: 'accessory' },
  { slot: 'earring', nameSuffix: '灵坠', roleGroup: 'accessory' },
  { slot: 'eyewear', nameSuffix: '道眸', roleGroup: 'accessory' },
  { slot: 'medal', nameSuffix: '仙印', roleGroup: 'accessory' },
  { slot: 'ring1', nameSuffix: '道戒', roleGroup: 'ring' },
];

export function getAscensionEquipItemId(tierIdx: number, slot: AscensionEquipSlot): string {
  return `eq_asc_t${tierIdx}_${slot}`;
}

export function getAscensionRecipeId(tierIdx: number, slot: AscensionEquipSlot): string {
  return `forge_asc_t${tierIdx}_${slot}`;
}

function buildAscensionEquipStats(
  tier: AscensionTierSpec,
  roleGroup: SlotTemplateMeta['roleGroup']
): NonNullable<ItemDefinition['baseStats']> {
  const t0 = tier.tierIdx - 1; // 0..8
  const wAtk = tier.weaponBaseAtk;
  const fDef = tier.armorBaseDef;
  const fHp = tier.armorBaseHp;

  switch (roleGroup) {
    case 'weapon':
      return {
        atk: Math.round(1.0 * wAtk),
        maxHp: Math.round(0.5 * fHp),
        critRate: Number((0.12 + t0 * 0.02).toFixed(3)), // 0.12 -> 0.28
        attackSpeed: Number((0.15 + t0 * 0.025).toFixed(3)), // 0.15 -> 0.35
      };
    case 'core_armor':
      return {
        def: Math.round(1.0 * fDef),
        maxHp: Math.round(1.0 * fHp),
        dmgReduction: Number((0.02 + t0 * 0.005).toFixed(3)), // 0.02 -> 0.06
      };
    case 'func_armor':
      return {
        def: Math.round(0.65 * fDef),
        maxHp: Math.round(0.65 * fHp),
        atk: Math.round(0.18 * wAtk),
        dodgeRate: Number((0.03 + t0 * 0.005).toFixed(3)),
        critRate: Number((0.02 + t0 * 0.005).toFixed(3)),
        moveSpeed: 30 + t0 * 10,
      };
    case 'accessory':
      return {
        atk: Math.round(0.22 * wAtk),
        maxHp: Math.round(0.55 * fHp),
        maxQi: Math.round(0.45 * fHp),
        armorPen: Number((0.04 + t0 * 0.01).toFixed(3)),
        qiRegen: Math.max(10, Math.round(fHp * 0.001)),
        critRate: Number((0.03 + t0 * 0.005).toFixed(3)),
      };
    case 'ring':
      return {
        atk: Math.round(0.16 * wAtk),
        def: Math.round(0.35 * fDef),
        maxHp: Math.round(0.45 * fHp),
        critRate: Number((0.03 + t0 * 0.005).toFixed(3)),
        dodgeRate: Number((0.03 + t0 * 0.005).toFixed(3)),
      };
  }
}

export const ASCENSION_CHAIN_EQUIPMENT: Record<string, ItemDefinition> = {};
export const ASCENSION_CHAIN_RECIPES: CraftingRecipe[] = [];

for (const tier of ASCENSION_TIER_SPECS) {
  for (const tpl of ASCENSION_14_SLOT_TEMPLATES) {
    const equipId = getAscensionEquipItemId(tier.tierIdx, tpl.slot);
    const recipeId = getAscensionRecipeId(tier.tierIdx, tpl.slot);
    const equipName = `${tier.equipPrefix}${tpl.nameSuffix}`;
    const isWeapon = tpl.slot === 'weapon';
    const matMult = isWeapon ? 5 : 1;
    const baseStats = buildAscensionEquipStats(tier, tpl.roleGroup);
    const sellPrice = Math.round(50000 * Math.pow(3.2, tier.tierIdx - 1) * (isWeapon ? 2.5 : 1));

    ASCENSION_CHAIN_EQUIPMENT[equipId] = {
      id: equipId,
      name: equipName,
      category: 'equipment',
      rarity: tier.rarity,
      slot: tpl.slot as EquipmentSlot,
      ...(isWeapon ? { weaponType: 'sword' as const } : {}),
      reqRealmIndex: tier.reqRealmIndex,
      description: `【${tier.tierKey}·${tier.realmName}】仙道工坊进阶神装，${
        tier.tierIdx === 1
          ? '由 Lv.100 五大生活采集灵材铸成的初始母坯，可逐阶向上蜕变至 T9。'
          : `由 T${tier.tierIdx - 1} 同部位装备融炼对应首领道髓与 Lv.${tier.gatherLevel} 五大采集灵材蜕变而成。`
      }`,
      sellPrice,
      stackable: false,
      baseStats,
      sourceHint: `工坊·法宝炼器 Lv.${tier.craftReqLevel}（${tier.tierKey} 进阶链）`,
      modId: MOD_ID,
    };

    const ingredients: { itemId: string; count: number }[] = [];
    if (tier.tierIdx > 1) {
      ingredients.push({
        itemId: getAscensionEquipItemId(tier.tierIdx - 1, tpl.slot),
        count: 1,
      });
      if (tier.marrowCategory) {
        const marrowId = BOSS_CATEGORY_TO_MARROW_ID[tier.marrowCategory]!;
        ingredients.push({
          itemId: marrowId,
          count: tier.marrowCount * matMult,
        });
      }
    }
    for (const skMeta of GATHERING_SKILLS_META) {
      ingredients.push({
        itemId: getAscensionGatherItemId(tier.gatherLevel, skMeta.skillId),
        count: tier.gatherMatCount * matMult,
      });
    }

    ASCENSION_CHAIN_RECIPES.push({
      id: recipeId,
      skillId: 'artifactForging',
      name: equipName,
      description:
        tier.tierIdx === 1
          ? `打造 ${tier.tierKey}（${tier.realmName}）母坯神装，消耗五大 Lv.100 采集材各 ${
              tier.gatherMatCount * matMult
            }。`
          : `消耗 T${tier.tierIdx - 1} 同部位装备（支持已穿戴原地进阶）+ 首领道髓 ×${
              tier.marrowCount * matMult
            } + 五大 Lv.${tier.gatherLevel} 采集材各 ${tier.gatherMatCount * matMult}。`,
      reqLevel: tier.craftReqLevel,
      durationSec: tier.craftDurationSec,
      xpGain: tier.craftXpGain * (isWeapon ? 2 : 1),
      masteryXpGain: 150 * tier.tierIdx,
      ingredients,
      outputItemId: equipId,
      outputQty: 1,
      categoryLabel: `仙道进阶·${tier.tierKey}`,
      modId: MOD_ID,
    });
  }
}
