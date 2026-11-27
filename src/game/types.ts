export type GameStage = 'mortal' | 'immortal';

export type ElementType = 'metal' | 'wood' | 'water' | 'fire' | 'earth';

export type RootQuality = 'mortal' | 'low' | 'mid' | 'high' | 'supreme' | 'heavenly';

export type ItemRarity =
  | 'common'
  | 'uncommon'
  | 'fine'
  | 'rare'
  | 'epic'
  | 'legendary'
  | 'artifact'
  | 'immortal'
  | 'primordial';

export type EquipmentSlot =
  | 'helmet'
  | 'necklace'
  | 'earring'
  | 'eyewear'
  | 'medal'
  | 'belt'
  | 'ring1'
  | 'ring2'
  | 'ring3'
  | 'ring4'
  | 'ring5'
  | 'ring6'
  | 'top'
  | 'bottom'
  | 'shoes'
  | 'gloves'
  | 'cloak'
  | 'shoulder'
  | 'weapon';

export type WeaponType =
  | 'fist'
  | 'sword'
  | 'dagger'
  | 'blade'
  | 'spear'
  | 'staff'
  | 'whip'
  | 'wand'
  | 'bow'
  | 'hidden';

export type SkillId =
  // Combat
  | 'swordsmanship'
  | 'fistcraft'
  | 'bladecraft'
  | 'footwork'
  | 'internalQi'
  | 'defense'
  // Gathering
  | 'mining'
  | 'woodcutting'
  | 'herbalism'
  | 'hunting'
  | 'fishing'
  // Crafting
  | 'forging'
  | 'alchemy'
  | 'cooking'
  // Immortal
  | 'qiBreathing'
  | 'fiveElements'
  | 'pillRefining'
  | 'artifactForging';

export type SkillCategory = 'combat' | 'gathering' | 'crafting' | 'immortal';

export interface BaseAttributes {
  strength: number;     // 力量: 物理攻击
  constitution: number; // 体魄: 生命与防御
  agility: number;      // 身法: 闪避与攻速
  boneRoot: number;     // 根骨: 修炼效率与灵气吸收
  comprehension: number;// 悟性: 技能经验与功法领悟
}

export interface DerivedStats {
  maxHp: number;
  maxQi: number;
  atk: number;
  def: number;
  critRate: number;      // 0..1
  critDmg: number;       // e.g. 1.5
  hitRate: number;       // 0..1
  dodgeRate: number;     // 0..1
  attackSpeed: number;   // attacks per second
  cultivationRate: number; // base cultivation XP per second
  skillXpMult: number;
  elementDmg: Record<ElementType, number>;
  elementRes: Record<ElementType, number>;
  combatPower: number;
  spiritSense: number;   // 神识 (修仙阶段生效)
  attributes: BaseAttributes;
}

export interface SpiritRootEntry {
  element: ElementType;
  quality: RootQuality;
  purity: number; // 1..100
}

export interface SpiritRootState {
  awakened: boolean;
  roots: SpiritRootEntry[];
  spiritQi: number;
  maxSpiritQi: number;
  spiritStones: number;
}

export interface RealmBreakthroughReq {
  cultivationXp: number;
  minAttrSum?: number;
  minInternalQiLevel?: number;
  minPlayerLevel?: number;
  requiredItems?: { itemId: string; count: number }[];
  trialBossId?: string;
  trialBossName?: string;
}

export interface RealmDefinition {
  id: string;
  index: number;
  stage: GameStage;
  majorName: string;
  subName: string;
  fullName: string;
  description: string;
  breakthroughReq: RealmBreakthroughReq;
  bonuses: {
    hp: number;
    qi: number;
    atk: number;
    def: number;
    attrPoints: number;
    cultivationMult: number;
    extraRingSlots?: number; // total ring slots unlocked (2..6)
    techniqueSlots?: number;
    unlockMaps?: string[];
    unlocksImmortal?: boolean;
  };
}

export interface EquipmentAffix {
  id: string;
  stat:
    | 'atk'
    | 'def'
    | 'maxHp'
    | 'critRate'
    | 'critDmg'
    | 'dodgeRate'
    | 'attackSpeed'
    | 'strength'
    | 'constitution'
    | 'agility'
    | 'boneRoot'
    | 'comprehension'
    | 'metalDmg'
    | 'woodDmg'
    | 'waterDmg'
    | 'fireDmg'
    | 'earthDmg'
    | 'metalRes'
    | 'woodRes'
    | 'waterRes'
    | 'fireRes'
    | 'earthRes';
  value: number;
  label: string;
}

export type ItemCategory =
  | 'equipment'
  | 'material'
  | 'herb'
  | 'ore'
  | 'wood'
  | 'food'
  | 'potion'
  | 'pill'
  | 'manual'
  | 'quest'
  | 'spirit';

export interface ItemDefinition {
  id: string;
  name: string;
  category: ItemCategory;
  rarity: ItemRarity;
  description: string;
  sellPrice: number;
  buyPrice?: number;
  stackable: boolean;
  // Equipment fields
  slot?: EquipmentSlot;
  weaponType?: WeaponType;
  reqRealmIndex?: number;
  reqLevel?: number;
  baseStats?: {
    atk?: number;
    def?: number;
    maxHp?: number;
    maxQi?: number;
    critRate?: number;
    attackSpeed?: number;
    dodgeRate?: number;
    strength?: number;
    constitution?: number;
    agility?: number;
    boneRoot?: number;
    comprehension?: number;
    element?: ElementType;
    elementDmg?: number;
  };
  // Consumable fields
  consumeEffect?: {
    healHp?: number;
    healQi?: number;
    cultivationXp?: number;
    spiritStones?: number;
    permanentAttr?: Partial<BaseAttributes>;
    unlockTechniqueId?: string;
  };
  sourceHint: string;
}

export interface InventoryItem {
  uid: string;
  itemId: string;
  quantity: number;
  rarity: ItemRarity;
  locked: boolean;
  affixes?: EquipmentAffix[];
  enhanceLevel?: number;
}

export interface SkillDefinition {
  id: SkillId;
  name: string;
  category: SkillCategory;
  description: string;
  stage: GameStage;
  statHint: string;
}

export interface SkillProgress {
  level: number;
  xp: number;
}

export interface MasteryProgress {
  level: number;
  xp: number;
}

export interface GatheringAction {
  id: string;
  skillId: SkillId;
  name: string;
  description: string;
  reqLevel: number;
  reqMapId?: string;
  durationSec: number;
  xpGain: number;
  masteryXpGain: number;
  outputItemId: string;
  outputQty: [number, number];
  rareDrop?: { itemId: string; chance: number };
}

export interface CraftingRecipe {
  id: string;
  skillId: SkillId;
  name: string;
  description: string;
  reqLevel: number;
  durationSec: number;
  xpGain: number;
  masteryXpGain: number;
  ingredients: { itemId: string; count: number }[];
  outputItemId: string;
  outputQty: number;
  categoryLabel: string;
}

export type MonsterTier = 'normal' | 'elite' | 'boss' | 'treasure';

export interface MonsterDrop {
  itemId: string;
  chance: number;
  minQty: number;
  maxQty: number;
}

export interface MonsterDefinition {
  id: string;
  name: string;
  title?: string;
  tier: MonsterTier;
  mapId: string;
  level: number;
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  hitRate: number;
  dodgeRate: number;
  element?: ElementType;
  xpReward: number;
  cultivationReward: number;
  copperReward: [number, number];
  spiritStoneChance?: number;
  drops: MonsterDrop[];
  description: string;
}

export interface NpcShopItem {
  itemId: string;
  price: number;
  currency: 'copper' | 'spiritStones' | 'contribution';
}

export interface NpcDefinition {
  id: string;
  name: string;
  role: string;
  mapId: string;
  greeting: string;
  services: ('quest' | 'shop' | 'heal' | 'teach' | 'immortal')[];
  shopItems?: NpcShopItem[];
}

export interface MapDefinition {
  id: string;
  name: string;
  type: 'safe' | 'adventure';
  stage: GameStage;
  dangerLevel: number;
  recommendedRealmIndex: number;
  recommendedPower: number;
  description: string;
  flavorText: string;
  backdropImage?: string;
  unlockCondition: {
    minRealmIndex?: number;
    defeatBossId?: string;
    completeQuestId?: string;
    requireImmortal?: boolean;
  };
  gatheringIds?: string[];
  specialResources: string[];
}

export type TechniqueCategory = 'external' | 'internal' | 'movement' | 'fiveElement' | 'spell';

export interface TechniqueDefinition {
  id: string;
  name: string;
  category: TechniqueCategory;
  stage: GameStage;
  rarity: ItemRarity;
  element?: ElementType;
  weaponType?: WeaponType;
  maxLevel: number;
  description: string;
  passivePerLevel: {
    atk?: number;
    def?: number;
    maxHp?: number;
    maxQi?: number;
    critRate?: number;
    dodgeRate?: number;
    cultivationMult?: number;
    elementDmg?: number;
  };
  activeSkill?: {
    name: string;
    qiCost: number;
    cooldownSec: number;
    dmgMultiplier: number;
    healRatio?: number;
    element?: ElementType;
    description: string;
  };
  unlockSource: string;
}

export interface TechniqueProgress {
  id: string;
  level: number;
  proficiency: number;
  equipped: boolean;
}

export type QuestType = 'main' | 'side' | 'daily' | 'breakthrough' | 'sect';

export interface QuestObjective {
  type: 'kill' | 'gather' | 'craft' | 'equip' | 'realm' | 'talk' | 'boss';
  targetId: string;
  targetName: string;
  required: number;
}

export interface QuestDefinition {
  id: string;
  title: string;
  type: QuestType;
  giverNpcId: string;
  description: string;
  prereqQuestId?: string;
  reqRealmIndex?: number;
  objectives: QuestObjective[];
  rewards: {
    copper?: number;
    xp?: number;
    cultivationXp?: number;
    spiritStones?: number;
    contribution?: number;
    items?: { itemId: string; count: number }[];
    techniqueId?: string;
  };
}

export interface QuestStateEntry {
  questId: string;
  status: 'active' | 'completed' | 'claimed';
  progress: number[]; // matches objectives index
}

export interface SectDefinition {
  id: string;
  name: string;
  stage: GameStage;
  alignment: string;
  description: string;
  reqRealmIndex: number;
  passiveBonus: {
    atkPct?: number;
    defPct?: number;
    cultivationPct?: number;
    alchemyPct?: number;
  };
  ranks: { name: string; minContribution: number; bonusMult: number }[];
  shopItems: { itemId: string; cost: number; reqRank: number }[];
  exclusiveTechniqueId: string;
}

export interface PetDefinition {
  id: string;
  name: string;
  stage: GameStage;
  rarity: ItemRarity;
  element?: ElementType;
  description: string;
  unlockSource: string;
  baseBonuses: {
    atk: number;
    def: number;
    maxHp: number;
    cultivationPct: number;
    dropRatePct: number;
  };
}

export interface PetInstance {
  id: string;
  level: number;
  xp: number;
  stageTier: number; // 进阶
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'combat' | 'realm' | 'skill' | 'collection';
  conditionText: string;
  rewardCopper: number;
  rewardAttrPoints: number;
}

export type ActiveActivity =
  | { type: 'idle' }
  | {
      type: 'combat';
      mapId: string;
      monsterId: string;
      targetTier: MonsterTier;
      autoContinue: boolean;
    }
  | {
      type: 'gathering';
      actionId: string;
      skillId: SkillId;
      progressSec: number;
    }
  | {
      type: 'crafting';
      recipeId: string;
      skillId: SkillId;
      progressSec: number;
    }
  | {
      type: 'cultivating';
      mode: 'mortalMeditation' | 'spiritAbsorption';
    };

export interface CombatRuntimeState {
  activeMonsterId: string | null;
  monsterHp: number;
  monsterMaxHp: number;
  playerAttackTimer: number;
  monsterAttackTimer: number;
  respawnTimer: number;
  skillCooldowns: Record<string, number>;
  lastPlayerHitAt: number;
  lastMonsterHitAt: number;
  lastDamageText: string;
  sessionKills: number;
  sessionXp: number;
  sessionCopper: number;
}

export interface CombatLogEntry {
  id: string;
  timestamp: number;
  category: 'combat' | 'loot' | 'skill' | 'realm' | 'system' | 'quest';
  message: string;
  highlight?: 'gold' | 'jade' | 'cinnabar' | 'rare';
}

export interface OfflineReport {
  durationSec: number;
  cappedAt24h: boolean;
  activitySummary: string;
  kills: number;
  xpGained: number;
  cultivationGained: number;
  copperGained: number;
  spiritStonesGained: number;
  itemsGained: { itemId: string; count: number }[];
  skillChanges: { skillId: SkillId; fromLevel: number; toLevel: number }[];
  retreatedSafely: boolean;
}

export interface AutoSettings {
  autoEatThreshold: number;   // 0..0.9 (e.g. 0.5)
  autoPotionItemId: string;   // itemId or 'auto'
  autoCastSkills: boolean;
  autoSellCommon: boolean;
  rareDropAlert: boolean;
  soundEnabled: boolean;
}

export interface GameState {
  version: number;
  createdAt: number;
  lastSavedAt: number;
  playerName: string;
  stage: GameStage;
  level: number;
  xp: number;
  copper: number;
  realmIndex: number;
  cultivationXp: number;
  unspentAttrPoints: number;
  baseAttributes: BaseAttributes;
  currentHp: number;
  currentQi: number;
  currentMapId: string;
  unlockedMaps: string[];
  defeatedBosses: string[];
  spiritRoot: SpiritRootState;
  skills: Record<SkillId, SkillProgress>;
  mastery: Record<string, MasteryProgress>;
  equipment: Partial<Record<EquipmentSlot, InventoryItem>>;
  inventory: InventoryItem[];
  techniques: Record<string, TechniqueProgress>;
  quests: Record<string, QuestStateEntry>;
  sect: {
    sectId: string | null;
    contribution: number;
    dailyTasksDone: number;
  };
  pets: {
    owned: Record<string, PetInstance>;
    activePetId: string | null;
  };
  codex: {
    monsters: Record<string, number>; // kill count
    items: string[];
    techniques: string[];
    pets: string[];
  };
  achievements: string[];
  statsTracker: {
    totalKills: number;
    totalGathered: number;
    totalCrafted: number;
    totalBreakthroughs: number;
    totalPlaySeconds: number;
  };
  activity: ActiveActivity;
  combat: CombatRuntimeState;
  settings: AutoSettings;
  logs: CombatLogEntry[];
}
