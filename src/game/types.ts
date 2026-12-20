import type { Volume13State } from './volume13/types';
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
  // Stage 6: Combat Style & Build Derived Metrics
  swordQiDmg: number;      // 剑修：剑气附加伤害
  comboRate: number;       // 剑修/身法：连击概率 (0..0.65)
  armorPen: number;        // 刀修：破甲比例 (0..0.6)
  executeDmg: number;      // 刀修：斩杀增伤比例 (敌方HP<35%)
  dmgReduction: number;    // 肉身：伤害减免 (0..0.55)
  counterDmg: number;      // 肉身：受击反击系数
  moveSpeed: number;       // 身法：身法移动/先手速度
  qiRegen: number;         // 五行：每秒灵气/内力恢复
  spellCrit: number;       // 五行：法术暴击率加成
  elementPen: number;      // 五行：属性穿透 (0..0.55)
  waterAdaptBonus: number; // 鲲鹏传承：水域/北海适应加成
  activeStyleId: CombatStyleId;
  kunpengStage: TenFiendStage;
  // Volume 11: Above Heavens isolated combat metrics (0 / 1 when Mod OFF or outside V11)
  v11CorruptionResist: number;     // 0..0.50 cap
  v11WeirdDmgBonus: number;        // extra damage multiplier vs V11 weird entities
  v11CorruptionPenaltyMult: number;// 1.0 when clear, decreases at higher corruption tiers
  /** Volume 12 R29 panel multiplier breakdown (optional; only populated when V12 active at R29) */
  v12Breakdown?: Volume12PanelBreakdown;
  // 仙途道树 (Dao Tree) derived metrics — optional for backward compatibility
  daoKeystones?: DaoKeystoneFlag[];
  daoHpRegenPctPerSec?: number;     // 每秒回复最大气血比例
  daoIgnoreDef?: number;            // 无视防御比例 (0..0.8)
  daoIgnoreCritRed?: number;        // 无视暴击抵抗 (预留)
  daoExecuteThreshold?: number;     // 斩杀阈值加成 (加到 35% 基线)
  daoIgnoreEnemyPen?: number;       // 抵抗敌方穿透 (0..0.6)
  daoIgnoreEnemyTrueHit?: number;   // 抵抗敌方必中 (0..0.6)
}

export interface Volume12PanelBreakdown {
  active: boolean;
  stageId: Volume12R29StageId;
  xiandiSubStage: Volume12XiandiInternalSubStage;
  jidaoSubStage: Volume12JidaoSubStage;
  mRealm: number;
  mGear: number;
  mSys: number;
  v12Multiplier: number;
  basePanel: { atk: number; def: number; maxHp: number };
  v11FixedDelta: { atk: number; def: number; maxHp: number };
  finalPanel: { atk: number; def: number; maxHp: number };
  c05PrimordialBonus?: {
    atk: number;
    def: number;
    maxHp: number;
    allocated: { attack: number; defense: number; health: number };
  };
  snapshotStatus: 'captured' | 'missing_safe_zero' | 'non_v12';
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

export type BossCategory =
  | 'zhenxian'
  | 'jinxian'
  | 'taiyi'
  | 'daluo'
  | 'xianzun'
  | 'xianwang'
  | 'quasidi'
  | 'xiandi'
  | 'jidao'
  | 'beyond_jidao';

/** Volume 12 dedicated boss classification isolated from base JIDAO_TIER counters & marrows */
export type Volume12BossCategory =
  | 'v12_ancestor'
  | 'v12_ten_fiend'
  | 'v12_anlan'
  | 'v12_netherworld';

export type TalentTier = 'R' | 'SR' | 'SSR' | 'UR' | 'EX' | 'EX+' | 'EX++' | 'EX+++' | 'UEX';

export interface TalentBonuses {
  atkPct?: number;             // e.g. 10 = +1000%
  maxHpPct?: number;
  hitRatePct?: number;
  skillXpMultPct?: number;
  defPct?: number;
  maxQiPct?: number;
  critDmgPct?: number;
  cultivationRatePct?: number;
  spiritSensePct?: number;
  dodgeRatePct?: number;
  critRateFlat?: number;
}

export interface TalentUnlockGate {
  requiredMapAllExploration?: string[];
  requiredExplorationNodes?: string[];
  requiredPuzzles?: string[];
  requiredClues?: string[];
  requiredPlotFlags?: string[];
  requiredDefeatedBosses?: string[];
  requiredMonsterKills?: { monsterId: string; count: number }[];
  requiredBossCategoryKills?: Partial<Record<BossCategory, number>>;
  requiredSkills?: Partial<Record<SkillId, number>>;
  requiredQuests?: string[];
  requiredKunpengStage?: number;
  requiredUnlockedMaps?: string[];
  requiredTechniqueLevel?: { minLevel: number; count?: number };
}

export interface TalentDefinition {
  id: string;
  name: string;
  tier: TalentTier;
  description: string;
  effectSummary: string;
  unique?: boolean;
  chainGroup?: string;
  chainOrder?: number;
  prereqTalentId?: string;
  prereqComprehension?: number; // 0..100 required on prereq talent
  minRealmIndex?: number;
  unlockSource: string;
  obtainMode:
    | 'chain_unlock'
    | 'boss_drop'
    | 'realm_unlock'
    | 'exploration_unlock'
    | 'challenge_unlock';
  dropBossId?: string;
  unlockGate?: TalentUnlockGate;
  bonuses: TalentBonuses;
  modId?: ModPackId;
}

export interface TalentProgress {
  id: string;
  unlocked: boolean;
  active: boolean;
  comprehension: number; // 0..100
  unlockedAt: number;
}

export interface TalentsState {
  entries: Record<string, TalentProgress>;
}

export interface BeyondDaoBonuses {
  atkPct: number;
  defPct: number;
  maxHpPct: number;
  maxQiPct: number;
  critDmgPct: number;
  hitRatePct: number;
  dodgeRatePct: number;
}

export interface RealmBreakthroughReq {
  cultivationXp: number;
  minAttrSum?: number;
  minInternalQiLevel?: number;
  minPlayerLevel?: number;
  requiredItems?: { itemId: string; count: number }[];
  requiredSkills?: Partial<Record<SkillId, number>>;
  requireAllGatheringMax?: boolean;
  requireAllCombatAndImmortalSkillsMax?: boolean;
  minEx3Talents?: number;
  minUexTalents?: number;
  requiredBossCategoryKills?: Partial<Record<BossCategory, number>>;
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
    | 'earthRes'
    // Stage 6: Style-specific affixes
    | 'swordQiDmg'
    | 'comboRate'
    | 'armorPen'
    | 'executeDmg'
    | 'dmgReduction'
    | 'counterDmg'
    | 'moveSpeed'
    | 'qiRegen'
    | 'spellCrit'
    | 'elementPen';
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
    // Stage 6: Style-specific innate stats on special build equipment
    swordQiDmg?: number;
    comboRate?: number;
    armorPen?: number;
    executeDmg?: number;
    dmgReduction?: number;
    counterDmg?: number;
    moveSpeed?: number;
    qiRegen?: number;
    spellCrit?: number;
    elementPen?: number;
  };
  /** Optional combat style affinity highlight for build-defining items */
  styleAffinity?: CombatStyleId;
  /** Volume 11 isolated gear bonuses (never pollutes global AFFIX_POOL for vanilla/V1-V10) */
  v11Bonuses?: {
    corruptionResist?: number;   // e.g. 0.06 (+6% resist, total capped at 50%)
    weirdDmgPct?: number;        // e.g. 0.12 (+12% damage vs V11 weird entities)
    sourceAffinityPct?: number;  // e.g. 0.08 (+8% source refinement / essence gain)
  };
  /** Optional Volume 12 structural gear tier resonance (1..3), independent of flat baseStats */
  v12GearResonanceTier?: 1 | 2 | 3;
  // Consumable fields
  consumeEffect?: {
    healHp?: number;
    healQi?: number;
    cultivationXp?: number;
    spiritStones?: number;
    permanentAttr?: Partial<BaseAttributes>;
    unlockTechniqueId?: string;
    /** Stage 7: 7种【祭道之上】境界丹药 — 每颗无视规则/上限永久提升对应属性 +1% */
    beyondDaoBonus?: keyof BeyondDaoBonuses;
    /** Temporary combat buff granted by buff pills */
    combatBuff?: {
      id: string;
      name: string;
      durationSec: number;
      atkPct?: number;
      defPct?: number;
      critRate?: number;
      dodgeRate?: number;
      elementDmgPct?: number;
    };
  };
  sourceHint: string;
  modId?: ModPackId;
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
  modId?: ModPackId;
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
  modId?: ModPackId;
  requiredV12Authority?: Volume12AuthorityLevel;
  requiredV12PlotFlags?: readonly string[];
  requiredV12CoreReturnVerified?: boolean;
}

export type MonsterTier = 'normal' | 'elite' | 'boss' | 'treasure';

export interface MonsterDrop {
  itemId: string;
  chance: number;
  minQty: number;
  maxQty: number;
  noPity?: boolean;
}

export interface MonsterTalentDrop {
  talentId: string;
  chance: number;
  noPity?: boolean;
}

export type DropEntry = MonsterDrop;

export interface BossSkillDefinition {
  id: string;
  name: string;
  cooldownSec: number;
  dmgMultiplier: number;
  corruptionGain?: number;
  ignoreDefBonus?: number;
  narrative: string;
}

export interface BossPhaseDefinition {
  playerOutputDebuff?: {
    cycleSec: number;
    durationSec: number;
    baseDropRatio: number;
    activeWhileShieldOnly?: boolean;
    startImmediately?: boolean;
    label: string;
  };
  periodicHeal?: { cycleSec: number; hpRatio: number; label: string };
  phaseIndex: number;
  name: string;
  /** Phase triggers when HP% drops to or below this ratio (1.0 for initial phase, e.g. 0.7 / 0.4 / 0.15) */
  hpThresholdPct: number;
  /** Clamps incoming hit to threshold so high-burst hits cannot skip phase mechanics */
  lockHpAtThreshold?: boolean;
  atkMult?: number;
  defMult?: number;
  dmgReductionBonus?: number;
  attackSpeedMult?: number;
  /** Shield spawned on entering this phase, as ratio of monster maxHp */
  shieldHpRatio?: number;
  /** Temporary invulnerability window in seconds upon entering this phase */
  invulnerableSec?: number;
  /** Optional percentage of monster maxHp healed upon entering this phase */
  onEnterHealRatio?: number;
  /** Direct v11Corruption burst applied upon phase transition */
  onEnterCorruptionGain?: number;
  onEnterNarrative?: string;
  skills?: BossSkillDefinition[];
}

export interface BossPhaseRuntimeState {
  mechElapsedSec?: number;
  periodicHealTimerSec?: number;
  channelTotals?: {
    hpDamage: number; shieldDamage: number; periodicHeal: number; revivalHeal: number; revivals: number;
  };
  monsterId: string;
  currentPhaseIndex: number;
  currentPhaseName: string;
  triggeredPhaseIndices: number[];
  shieldHp: number;
  shieldMaxHp: number;
  invulnerableRemainingSec: number;
  bossSkillCooldowns: Record<string, number>;
  lastPhaseBanner?: string;
  lastBossSkillText?: string;
}

export interface V11PowerAnchor {
  recommended: number;
  warning: number;
  hiddenChallenge?: boolean;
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
  /** Hidden combat stats — active in combat, visible ONLY in devModeUnlocked */
  ignoreDefRate?: number;
  ignoreDodgeRate?: number;
  critDmgReduction?: number;
  /** Fixed respawn cooldown in seconds (e.g. 60 elite, 600 boss, 3600 endgame boss, 21600 copper coffin lord) */
  respawnSec?: number;
  /** Strict sequential boss unlock prerequisites */
  prereqBossId?: string;
  prereqBossIds?: string[];
  /** Plot flags required to challenge this Boss (checked by checkBossAvailability) */
  requiredPlotFlags?: string[];
  /** Optional display labels for requiredPlotFlags when locked */
  requiredPlotFlagLabels?: Record<string, string>;
  bossCategory?: BossCategory;
  /** When true, prevents resolveBossCategory from mapping this Boss into breakthrough kills/marrows */
  excludeFromBossCategory?: boolean;
  /** Optional Volume 12 boss classification for dedicated tracking (e.g. v12_ancestor; null marks explicit non-ancestor) */
  v12BossCategory?: Volume12BossCategory | null;
  bossRealmLabel?: string;
  isSpecialBoss?: boolean;
  element?: ElementType;
  xpReward: number;
  /** Optional independent exact decimal integer string pet XP reward (overrides default 50% rule cleanly in BigInt) */
  petXpReward?: string;
  cultivationReward: number;
  copperReward: [number, number];
  spiritStoneChance?: number;
  drops: MonsterDrop[];
  talentDrops?: MonsterTalentDrop[];
  description: string;
  subAreaName?: string;
  modId?: ModPackId;
  /** Multi-phase Boss mechanics (shared by online combatSystem & offline offlineSystem) */
  phases?: BossPhaseDefinition[];
  /** Optional plot flags automatically granted on defeat */
  onDefeatPlotFlags?: string[];
  /** Marks Volume 11 weird-origin enemies affected by V11 weirdDmgBonus & independent curve */
  isV11WeirdEntity?: boolean;
  /** Marks Volume 12 plateau enemies/bosses preserving exact Gemini numerical specs without R00-R29 rescaling */
  isV12PlateauEntity?: boolean;
  /** Marks Volume 12 CONTENT-06 endgame enemies/bosses bypassing legacy global monster calibration (ANC-01) */
  isV12C06Entity?: boolean;
  /** Optional Volume 12 special boss mechanic summary label */
  v12MechanismTag?: string;
  /** Marks newly registered bosses whose runtime mechanics are deferred to a specific IMPL stage (blocked until cleared) */
  pendingMechanicStage?: 'IMPL-A' | 'IMPL-B' | 'IMPL-C';
  /** Volume 11 weird-damage resistance (0..0.75) reducing player weirdDmgBonus effectiveness on Bosses/elites */
  v11WeirdDmgResist?: number;
  /** Volume 11 multi-phase Boss soft per-hit damage compression threshold as fraction of maxHp */
  v11PhaseDamageCapPct?: number;
  /** Hard single-hit damage cap as fraction of maxHp (e.g. 0.035 = 3.5% MaxHP) */
  v11HardMaxHitPct?: number;
  /** Marks remote projection entity (distinct from canon true bodies) */
  isProjectionOnly?: boolean;
  /** Excludes authorized boss encounter from regular random map monster pool */
  excludeFromRandomMapPool?: boolean;
  /** Excludes entity from true-body codex recording & display */
  excludeFromTrueBodyCodex?: boolean;
  /** Read-only V11 power readiness anchor (never alters combat damage) */
  v11PowerAnchor?: V11PowerAnchor;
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
  modId?: ModPackId;
}

export type MapZoneType =
  | 'safe'
  | 'adventure'
  | 'secret_realm'
  | 'historical_trial'
  | 'forbidden_zone'
  | 'restricted_reference';

export interface MapSubArea {
  id: string;
  name: string;
  dangerHint: string;
  summary: string;
}

export interface MapUnlockBranchCondition {
  prereqMapIds?: string[];
  minRealmIndex?: number;
  defeatBossId?: string;
  completeQuestId?: string;
  requireImmortal?: boolean;
  requiredEraId?: WorldEraId;
  requiredExplorationMapId?: string;
  requiredPlotFlags?: string[];
}

export interface MapDefinition {
  id: string;
  name: string;
  type: 'safe' | 'adventure';
  zoneType?: MapZoneType;
  /** Read-only restricted reference region (e.g. XI-M17): blocks combat, gathering & auto-farm */
  restrictedReference?: boolean;
  /** Origin classification per Stage XI-6/XI-17 */
  sourceOrigin?: 'canon_confirmed' | 'canon_expanded' | 'game_original' | 'restricted_reference';
  /** Volume 11 primary chapter association (1..5) */
  chapterGroup?: 1 | 2 | 3 | 4 | 5;
  stage: GameStage;
  dangerLevel: number;
  recommendedRealmIndex: number;
  recommendedPower: number;
  description: string;
  flavorText: string;
  backdropImage?: string;
  eraId?: WorldEraId;
  modId?: ModPackId;
  prereqMapIds?: string[];
  specialRuleSummary?: string;
  subAreas?: MapSubArea[];
  unlockCondition: {
    minRealmIndex?: number;
    defeatBossId?: string;
    completeQuestId?: string;
    requireImmortal?: boolean;
    requiredEraId?: WorldEraId;
    requiredExplorationMapId?: string;
    requiredPlotFlags?: string[];
    /** Optional OR unlock branches (all top-level AND conditions + at least one branch satisfied) */
    anyOfConditions?: MapUnlockBranchCondition[];
  };
  gatheringIds?: string[];
  specialResources: string[];
  isEndgameBossMap?: boolean;
  bossRealmTierLabel?: string;
  regionGroup?:
    | 'volume1'
    | 'volume2'
    | 'eight_regions'
    | 'upper_provinces'
    | 'xiangu_ruins'
    | 'nine_heavens_borderland'
    | 'original_imperial_city'
    | 'exotic_realm'
    | 'border_war'
    | 'immortal_domain'
    | 'burial_ground'
    | 'longevity_road'
    | 'sea_of_realms'
    | 'dam_beyond'
    | 'dark_land'
    | 'ultimate_ancient_land'
    | 'above_heavens'
    | 'v12_soul_river'
    | 'v12_emperor_tomb'
    | 'v12_four_poles'
    | 'v12_plateau_periphery'
    | 'v12_plateau_buffer'
    | 'v12_plateau_core'
    | 'v12_c06_eternal_worlds'
    | 'v12_dark_altar'
    | 'v12_ancient_netherworld';
  regionOrder?: number;
  regionTheme?: string;
  /** Macro world hierarchy path (e.g. ['九天十地', '边荒区域', '帝关']) */
  worldHierarchyPath?: string[];
  /** Hidden maps (like Original Imperial City Ruins) remain invisible until discovered */
  hiddenUntilDiscovered?: boolean;
  /** Optional explicit tag for original game provinces/extensions to distinguish from canon locations */
  isOriginalProvince?: boolean;
  /** Major Upper Realm faction IDs influencing this map */
  factionIds?: string[];
  /** Volume 11 corruption rate R (points per minute, 0.5..5.0; 0 or undefined for safe/non-V11) */
  v11CorruptionRatePerMin?: number;
  /** Volume 11 base environmental multiplier M (default 1.0) */
  v11EnvMult?: number;
  /** Marks V11 safe hub where v11Corruption safely recedes & retreats land */
  v11SafeHub?: boolean;
  /** Volume 11 read-only power anchor */
  v11PowerAnchor?: V11PowerAnchor;
  /** Volume 12 official map code (e.g. 'XII-01', 'XII-H01') */
  v12MapCode?: string;
  /** Volume 12 independent corruption rate R (points per minute) */
  v12CorruptionRatePerMin?: number;
  /** Volume 12 base environmental multiplier M (default 1.0) */
  v12CorruptionEnvMult?: number;
  /** Volume 12 map group allows free return to unlocked periphery/buffer/netherworld maps */
  v12AllowFreeReturn?: boolean;
  /** Volume 12 non-repeatable boss/map role summary */
  v12MapRole?: 'main_channel' | 'periphery' | 'buffer' | 'core' | 'dark_altar' | 'netherworld';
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
  modId?: ModPackId;
}

export interface TechniqueProgress {
  id: string;
  level: number;
  proficiency: number;
  equipped: boolean;
}

export type QuestType = 'main' | 'side' | 'daily' | 'breakthrough' | 'sect';

export interface QuestObjective {
  type: 'kill' | 'gather' | 'craft' | 'equip' | 'realm' | 'talk' | 'boss' | 'explore' | 'puzzle' | 'plot_flag';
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
  /** Optional multi-prerequisite quests (all must be 'claimed') */
  prereqQuestIds?: string[];
  /** Optional required plot flags before quest can be accepted/auto-offered */
  requiredPlotFlags?: string[];
  /** Optional target map ID that must be unlocked before accepting the quest */
  requiredMapId?: string;
  /** Optional structured map exploration percentage / normal rounds prerequisite */
  requiredMapExploration?: {
    mapId: string;
    minMapExplorationPct?: number;
    minNormalExplorationRounds?: number;
  };
  /** Optional Volume 11 five-civilization tier gate (minCivs: 1..5 integer, minTier: 1|2) */
  requiredCivTierCount?: {
    minCivs: number;
    minTier: number;
  };
  /** Optional volume chapter index (1..5 for Volume 11) */
  chapter?: number;
  /** Optional stage code (e.g. 'Ch1-01', 'XI-E01') */
  stageCode?: string;
  reqRealmIndex?: number;
  modId?: ModPackId;
  isOriginalExtension?: boolean;
  summaryBrief?: string;
  backgroundLore?: string;
  completionHint?: string;
  settlementText?: string;
  stageCutscene?: string;
  stageDialogues?: { npcId: string; stepLabel: string; lines: string[] }[];
  objectives: QuestObjective[];
  rewards: {
    copper?: number;
    xp?: number;
    cultivationXp?: number;
    spiritStones?: number;
    contribution?: number;
    items?: { itemId: string; count: number }[];
    techniqueId?: string;
    plotFlags?: string[];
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

export type PetXpMigrationStrategy =
  | 'already_bigint'
  | 'decimal_string'
  | 'safe_integer_number'
  | 'unsafe_number_legacy_precision_lost'
  | 'fractional_number_floored'
  | 'scientific_string_migration'
  | 'missing_default_zero'
  | 'clamped_overflow'
  | 'persistence_rejected_overflow'
  | 'level_cap_reconciled'
  | 'level_domain_overflow'
  | 'solver_repair_bound_exceeded'
  | 'pet_xp_reward_overflow_rejected'
  | 'invalid_reset_zero';

export type PetXpPrecisionProvenance =
  | 'exact'
  | 'unknown_source_scientific'
  | 'fractional_truncated'
  | 'confirmed_number_precision_lost'
  | 'clamped_overflow'
  | 'sanitized_invalid';

export interface PetXpMigrationRecord {
  petId: string;
  sourceType: 'bigint' | 'number' | 'string' | 'undefined' | 'null' | 'other';
  rawRepresentation: string;
  exceedsSafeInteger: boolean;
  precisionRisk: boolean;
  legacyPrecisionLost: boolean;
  precisionProvenance: PetXpPrecisionProvenance;
  migrated: boolean;
  strategy: PetXpMigrationStrategy;
  migratedDecimal: string;
  warning?: string;
}

export interface PetXpMigrationSummary {
  formatVersion: number;
  migratedCount: number;
  safeIntegerCount: number;
  unsafeNumberCount: number;
  confirmedPrecisionLossCount: number;
  unknownProvenanceCount: number;
  precisionRiskCount: number;
  invalidCount: number;
  alreadyDecimalCount: number;
  records: PetXpMigrationRecord[];
}

export interface PetInstance {
  id: string;
  level: number;
  xp: bigint;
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
  modId?: ModPackId;
}

export type ActiveActivity =
  | { type: 'exploration'; nodeId: string; mapId: string }
  | {
      type: 'c06_purification_idle';
      zoneId: Volume12C06PurificationZoneId;
      mapId: Volume12C06MapId;
      startedAt: number;
    }
  | { type: 'idle' }
  | {
      type: 'combat';
      mapId: string;
      monsterId: string;
      targetTier: MonsterTier;
      autoContinue: boolean;
      /** IMPL-D: 三世铜棺之主当前挑战档位（1~4） */
      copperCoffinTier?: Volume12C06CopperCoffinTier;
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
      mode: 'mortalMeditation' | 'spiritAbsorption' | 'qiBreathingTrain' | 'fiveElementsTrain';
    };

export interface CombatC03RevivalState {
  classId: string;
  highestUnlockedTier: 'R0' | 'R1' | 'R2' | 'R3' | 'R4';
  maxRevivals: number;
  revivesUsed: number;
  healRatio: number;
  recondenseSec: number;
  recondensingRemainingSec: number;
  lastRevivalHealAmount: number;
}

export interface CombatC03MechState {
  monsterId: string;
  elapsedSec: number;
  prepSnapshot: {
    individualPrepActive: boolean;
    p08Active: boolean;
    p09Active: boolean;
    effectivePrepMultiplier: number;
    xiandiPhase2AtkMult?: number;
    jidaoRegenShieldHpRatio?: number;
    jidaoMarkAtkPctPerLayer?: number;
  };
  stacks: number;
  effectiveAttackCount: number;
  specialAttackPending: boolean;
  specialAttackCount: number;
  domainRemainingSec: number;
  playerOutputSuppressRemainingSec: number;
  playerOutputSuppressRatio: number;
  playerDefSuppressRemainingSec: number;
  playerDefSuppressRatio: number;
  godStoneSuppressTimerSec: number;
  godStoneSuppressIntervalSec: number;
  godStoneShieldTriggered: boolean;
  godStoneShieldBroken: boolean;
  kunpengForm?: 'taiyin' | 'taiyang';
  kunpengFormTimerSec: number;
  trueDragonShieldTriggered: boolean;
  trueDragonBerserkTriggered: boolean;
  phoenixNirvanaUsed: boolean;
  qilinHealTimerSec: number;
  qilinPhase2Entered: boolean;
  qilinPhase2SuppressClockSec: number;
  thunderPhase2Entered: boolean;
  thunderMode?: 'charge' | 'burst';
  thunderTimerSec: number;
  guThreshold60Used: boolean;
  guThreshold25Used: boolean;
  guRewindCount: number;
  nineLeafPhase2Entered: boolean;
  anlanRegenShieldTimerSec: number;
  anlanRegenShieldSuccessCount: number;
  shieldHp: number;
  shieldMaxHp: number;
  periodicTriggerCount: number;
  healTriggerCount: number;
  totalHealAmount: number;
}

export interface CombatC04MechPrepSnapshot {
  k03Cleared: boolean;
  side03Cleared: boolean;
  k05Partial2Cleared: boolean;
  k05FullCleared: boolean;
  k06Partial2Cleared: boolean;
  k06FullCleared: boolean;
  k09Cleared: boolean;
  k10Cleared: boolean;
  activePrepLabels: string[];
}

export interface CombatC04MechState {
  monsterId: string;
  elapsedSec: number;
  prepSnapshot: CombatC04MechPrepSnapshot;
  effectiveAttackCount: number;
  totalHealAmount: number;
  totalHealMaxHpRatio: number;
  healTriggerCount: number;
  periodicElapsedSec: number;
  periodicTriggerCount: number;
  playerOutputSuppressRemainingSec: number;
  playerOutputSuppressRatio: number;
  playerHealSuppressRemainingSec: number;
  playerHealSuppressRatio: number;
  stacks: number;
  specialAttackPending: boolean;
  specialAttackCount: number;
  revivesUsed: number;
  maxRevivals: number;
  reviveHpRatio: number;
  recondenseSec: number;
  recondensingRemainingSec: number;
  lastRevivalHealAmount: number;
  voidForm?: 'void' | 'solid';
  voidFormRemainingSec: number;
  reversalTriggered: boolean;
  erosionTriggerCount: number;
  totalRawErosionApplied: number;
  totalNetErosionApplied: number;
  shieldHp: number;
  shieldMaxHp: number;
  shieldsGeneratedCount: number;
  wardenResonanceStacks: number;
  wardenAtkMult: number;
  wardenDmgTakenMult: number;
  palaceEmperorAtkMult: number;
  palaceEmperorDmgTakenMult: number;
  echoPhase?: 'condense' | 'suppress' | 'unstable';
  echoPhaseRemainingSec: number;
  echoSuppressEntryCount: number;
  lastEchoCycleIndex: number;
}

export interface CombatC05MechPrepSnapshot {
  k02Cleared: boolean;
  k04Cleared: boolean;
  k05Cleared: boolean;
  k06Cleared: boolean;
  k07Cleared: boolean;
  activePrepLabels: string[];
}

/** CONTENT-05 IMPL-B: dedicated runtime state for altar protector & ten ancestors (isolated from C03/C04). */
export interface CombatC05MechState {
  monsterId: string;
  elapsedSec: number;
  prepSnapshot: CombatC05MechPrepSnapshot;
  effectiveAttackCount: number;
  lastPhaseIndex: number;
  // Altar protector (3-stage mechanic state)
  protectorPhase: number;
  intentStacks: number;
  darkMarkRemainingSec: number;
  darkMarkTimerSec: number;
  darkMarkTriggers: number;
  protectorFinalShieldUsed: boolean;
  // Shared finite shield
  shieldHp: number;
  shieldMaxHp: number;
  shieldTriggersUsed: number;
  // Shared finite heal budget
  totalHealAmount: number;
  totalHealMaxHpRatio: number;
  healTriggersUsed: number;
  healPoints: number;
  // Timed suppression windows
  playerOutputSuppressRemainingSec: number;
  playerOutputSuppressRatio: number;
  playerHealSuppressRemainingSec: number;
  playerHealSuppressRatio: number;
  // Stacks / special attack
  stacks: number;
  decayRemainingSec: number;
  specialPending: boolean;
  specialAttackCount: number;
  energySec: number;
  periodicTimerSec: number;
  periodicTriggers: number;
  domainRemainingSec: number;
  // Mingyan in-combat finite revival
  reviveUsed1: boolean;
  reviveUsed2: boolean;
  revivesUsed: number;
  // Xue unified corruption pulse
  corruptionPulseTimerSec: number;
  corruptionPulseCount: number;
  totalRawErosion: number;
  totalNetErosion: number;
  // Chaoji void/solid
  yinYangForm: 'void' | 'solid';
  yinYangRemainingSec: number;
  yinYangCycles: number;
  // Kuihuang
  kuihuangPhase: number;
  kuihuangP1ShieldUsed: boolean;
  kuihuangCounterTimerSec: number;
  kuihuangCounterUsed: number;
}

export interface CombatC05TerminalPrepSnapshot {
  k08Cleared: boolean;
  k09Cleared: boolean;
  k10Cleared: boolean;
  activePrepLabels: string[];
}

/** IMPL-D: 高原意识四阶段/四源祭柱削弱专用运行时状态（独立于 C03/C04 与 11 位 Boss 的 c05Mech） */
export interface CombatC05TerminalMechState {
  monsterId: string;
  prepSnapshot: CombatC05TerminalPrepSnapshot;
  elapsedSec: number;
  phaseIndex: number;
  condensationTimerSec: number;
  condensationRemainingSec: number;
  condensationTriggers: number;
  resonanceTimerSec: number;
  resonancePulseCount: number;
  totalRawErosion: number;
  totalNetErosion: number;
  suppressionTimerSec: number;
  suppressionRemainingSec: number;
  suppressionTriggers: number;
  finalCounterUsed: number;
  finalCounterMax: number;
  finalCounterTimerSec: number;
  totalFinalCounterDamage: number;
  healTriggersUsed: number;
  totalHealAmount: number;
  totalHealMaxHpRatio: number;
  shieldTriggersUsed: number;
  phaseShieldApplied: number[];
  phaseHealApplied: number[];
  windowCloseShieldCount: number;
  windowCloseRepairTotal: number;
  windowCloseCounterTotal: number;
}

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
  /** Active multi-phase Boss runtime state (undefined for single-phase / V1-V10 monsters) */
  bossPhaseState?: BossPhaseRuntimeState;
  /** IMPL-B C03 finite revival ephemeral runtime state */
  c03Revival?: CombatC03RevivalState;
  /** IMPL-B C03 Ten Fiends & Anlan independent mechanics ephemeral runtime state */
  c03Mech?: CombatC03MechState;
  /** IMPL-B C04 Core Five Maps 13 Boss independent mechanics ephemeral runtime state */
  c04Mech?: CombatC04MechState;
  /** IMPL-B CONTENT-05 altar protector & ten ancestors dedicated runtime state (isolated from C03/C04) */
  c05Mech?: CombatC05MechState;
  /** IMPL-D: 高原意识终局战斗运行时状态（四阶段机制/准备快照） */
  c05TerminalMech?: CombatC05TerminalMechState;
  /** IMPL-B: CONTENT-06 四尊净化区域首领独立运行时状态（完全隔离于 C03/C04/C05） */
  c06Mech?: CombatC06BossMechState;
  /** IMPL-D: 三世铜棺之主四档独立试炼运行时状态（开战重算并固化快照，退战/死亡/读档清空） */
  c06CopperCoffin?: CombatC06CopperCoffinState;
  /** 仙途道树 keystone runtime counters (ephemeral, optional for old saves) */
  daoRuntime?: DaoCombatRuntime;
}

export interface CombatC06BossMechState {
  monsterId: Volume12C06RegionBossId;
  /** 当前阶段（Boss 1/2/3 默认 1~2/3，Boss 4 明确 1/2/3） */
  phase: 1 | 2 | 3;
  phaseTriggers: number;
  /** 有限护盾当前剩余值与触发计数（Boss 1: 60%血触发1次12%最大生命护盾） */
  shieldHp: number;
  shieldTriggers: number;
  totalShieldGenerated: number;
  /** 有限回血触发计数与累计回血（Boss 2: 50%触发1次8%；Boss 4: 40%触发1次12%） */
  healTriggers: number;
  totalHealAmount: number;
  /** 周期性机制计时器（Boss 1 黑暗脉冲 15s / Boss 2 压制 18s / Boss 3 反击 20s） */
  cycleTimerSec: number;
  /** 玩家输出压制剩余秒数与比例（Boss 2: 15% 持续 5s） */
  playerOutputSuppressRemainingSec: number;
  playerOutputSuppressRatio: number;
  totalPlayerSuppressSec: number;
  /** 首领法则压制减伤剩余秒数与比例（Boss 3: 20% 8s / Boss 4: 18% 8s） */
  bossDamageReductionRemainingSec: number;
  bossDamageReductionRatio: number;
  totalBossSuppressSec: number;
  /** 已触发的血量阈值标记（如 ['70', '35']） */
  triggeredThresholds: string[];
  /** 有限反击次数（Boss 3 至多 3 次，绝不递归触发） */
  counterTriggers: number;
  /** Boss 1 黑暗脉冲触发次数 */
  pulseTriggers: number;
  /** 累计战斗运行秒数 */
  elapsedCombatSec: number;
}

export interface CombatC06CopperCoffinState {
  monsterId: 'special_boss_copper_coffin_lord';
  tier: Volume12C06CopperCoffinTier;
  tierCode: 'I' | 'II' | 'III' | 'IV';
  tierName: string;
  entryMapId: 'endgame_beyond_jidao_domain' | 'map_v12_c06_exb01_copper_coffin_arena';
  startedAt: number;
  /** 开战瞬间从实时 GameState 重算并固化的不可变准备快照（严禁战斗中动态重算） */
  prepSnapshot: Volume12C06CopperCoffinPrepSnapshot;
  /** 冻结四档静态战斗属性快照（绝无动态 Boss 膨胀） */
  frozenStats: Readonly<{
    hp: number;
    atk: number;
    def: number;
    attackSpeed: number;
    hitRate: number;
    dodgeRate: number;
    ignoreDefRate: number;
    ignoreDodgeRate: number;
    critDmgReduction: number;
  }>;
  /** 当前阶段（I=1, II=1~2, III=1~3, IV=1~4），单调递增、回血绝不回退 */
  phase: 1 | 2 | 3 | 4;
  phaseTransitions: number;
  /** 单调一次性阈值账本（含 phase/shield/heal/finalBoost 标记），绝不因回血重触发 */
  triggeredThresholds: string[];
  /** 有限护盾当前剩余值与统计 */
  shieldHp: number;
  shieldTriggers: number;
  totalShieldGenerated: number;
  /** 有限回血统计（II 档 55% 一次；IV 档 25% 一次） */
  healTriggers: number;
  totalHealAmount: number;
  /** 终段攻击增幅（III 档 +15%，IV 档 +25%，仅终段一次） */
  finalStageAtkBoostApplied: boolean;
  finalStageAtkBoostPct: number;
  /** 周期机制计时器与生效状态 */
  outputSuppressTimerSec: number;
  outputSuppressRemainingSec: number;
  outputSuppressRatio: number;
  outputSuppressTriggers: number;
  recoverySuppressTimerSec: number;
  recoverySuppressRemainingSec: number;
  recoverySuppressRatio: number;
  recoverySuppressTriggers: number;
  quakeTimerSec: number;
  quakeTriggers: number;
  counterTimerSec: number;
  counterTriggers: number;
  totalCounterDamage: number;
  elapsedCombatSec: number;
  /** 按冻结机制名称统计的触发次数 */
  triggerCounts: Record<string, number>;
}

export interface DaoCombatRuntime {
  /** 玩家出手计数（第三击/蓄力等） */
  hitCounter: number;
  /** 连续闪避计数（3 次闪避触发反击） */
  dodgeCounter: number;
  /** 闪避叠层 Buff 层数 */
  dodgeStacks: number;
  /** 闪避后必定连击窗口剩余秒数 */
  comboWindowSec: number;
  /** 闪避叠层 Buff 剩余秒数 */
  dodgeStackSec: number;
  /** 不动明王回复计时 */
  regenTimerSec: number;
  /** 疾影无间：闪避后待触发的强化命中次数 */
  empoweredHits: number;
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
  /** Specific reason & destination when safely retreating (e.g. V11 corruption critical retreat) */
  retreatReason?: string;
  retreatMapName?: string;
  /** Optional Volume 11 corruption delta summary */
  v11CorruptionSummary?: {
    start: number;
    end: number;
    tierLabel: string;
    triggeredCriticalRetreat: boolean;
  };
  /** Clarifies that exploration, puzzles, dialogues & trials are preserved for online play */
  offlineBoundaryNote?: string;
}

export type GameSpeed = 1 | 2 | 5 | 10;

export type ModPackId = 'perfect_zhetian';

export interface AutoSettings {
  autoEatThreshold: number;   // 0..0.9 (e.g. 0.5)
  autoPotionItemId: string;   // itemId or 'auto'
  autoCastSkills: boolean;
  autoSellCommon: boolean;
  rareDropAlert: boolean;
  soundEnabled: boolean;
  gameSpeed: GameSpeed;
  enabledMods: Record<ModPackId, boolean>;
}

export type WorldEraId =
  | 'mortal_jianghu'
  | 'luan_gu_wilderness'
  | 'luan_gu_three_thousand'
  | 'luan_gu_sea_of_realms'
  | 'zhetian_beidou'
  | 'zhetian_endgame';

export type PowerTier = 1 | 2 | 3 | 4 | 5 | 6;

export type CharacterRevealStage = 0 | 1 | 2 | 3 | 4 | 5;

export type CharacterCodexGroup = 'known' | 'rumor' | 'mystery' | 'historical' | 'unknown_supreme';

export interface EncounterGate {
  minRealmIndex?: number;
  requiredEraId?: WorldEraId;
  requiredMaps?: string[];
  requiredClues?: string[];
  requiredBosses?: string[];
  requiredPlotFlags?: string[];
  requiredItems?: { itemId: string; count: number }[];
  minCluesTotal?: number;
}

export interface CharacterStageContent {
  stage: Exclude<CharacterRevealStage, 0>;
  displayName: string;
  title: string;
  appearanceForm: string;
  powerDisplay: string;
  summary: string;
  codexGroup: CharacterCodexGroup;
  unlockGate: EncounterGate;
}

export interface LegendCharacterDefinition {
  id: string;
  trueName: string;
  worldLine: 'mortal' | 'perfect_world' | 'zhetian' | 'cross_era';
  eraId: WorldEraId;
  powerTier: PowerTier;
  firstAppearStage: Exclude<CharacterRevealStage, 0>;
  primaryMapId: string;
  relatedMapIds: string[];
  /** Custom atmospheric text shown when a weak player senses this figure */
  auraPressureScene?: {
    locationLabel: string;
    lines: string[];
    rewardClueId?: string;
  };
  /** Optional projection trial monster or narrative trial */
  projectionTrial?: {
    title: string;
    description: string;
    minRealmIndex: number;
    trialBossId?: string;
    rewardCultivationXp: number;
    rewardSpiritStones?: number;
    rewardPlotFlag: string;
  };
  /** Full inheritance unlocked at stage 4/5 once all dual conditions pass */
  inheritance?: {
    title: string;
    description: string;
    techniqueId?: string;
    rewardItemId?: string;
    rewardCultivationXp?: number;
    unlockGate: EncounterGate;
  };
  stages: CharacterStageContent[];
}

export interface HistoricalClueDefinition {
  id: string;
  title: string;
  mapId: string;
  eraId: WorldEraId;
  minRealmIndex: number;
  shortHint: string;
  discoveryText: string;
  relatedCharacterIds: string[];
  grantsPlotFlag?: string;
  rewardCultivationXp: number;
  /** If true, inspecting while underpowered triggers overwhelming aura-pressure retreat */
  pressureCharacterId?: string;
  modId?: ModPackId;
  originalEvidence?: string;
  initialInterpretation?: string;
  confidenceLevel?: string;
  unresolvedQuestions?: string[];
  directRecord?: string;
  indirectEvidence?: string;
  historicalInference?: string;
  unknownInfo?: string;
}

export interface WorldEraDefinition {
  id: WorldEraId;
  order: number;
  name: string;
  worldSystemName: string;
  subtitle: string;
  description: string;
  veiledHint: string;
  unlockGate: EncounterGate;
}

export interface CharacterSideQuestEntry {
  id: string;
  characterId: string;
  title: string;
  description: string;
  targetMapId: string;
  targetMonsterId: string;
  targetMonsterName: string;
  requiredKills: number;
  currentKills: number;
  rewardCopper: number;
  rewardCultivationXp: number;
  rewardSpiritStones: number;
  rewardAttrPoints: number;
  status: 'active' | 'completed' | 'claimed';
}

export interface WorldLoreState {
  unlockedEras: WorldEraId[];
  discoveredClues: string[];
  acceptedClues?: string[];
  characterSideQuests?: Record<string, CharacterSideQuestEntry>;
  plotFlags: string[];
  characterStages: Record<string, CharacterRevealStage>;
  completedProjections: string[];
  claimedInheritances: string[];
  triggeredPressureEvents: string[];
}

export type ExplorationCategory = 'main' | 'side' | 'hidden' | 'repeatable';

export type MapExplorationStatusCode =
  | 'undiscovered'
  | 'discovered'
  | 'exploring'
  | 'missing_clues'
  | 'missing_events'
  | 'main_completed'
  | 'fully_explored'
  | 'hidden_pending';

export type PuzzleType =
  | 'stele'
  | 'array'
  | 'mechanism'
  | 'combine'
  | 'environment'
  | 'multistage';

export interface PuzzleStageConfig {
  id?: string;
  stageFlag?: string;
  wrongFeedback?: string;
  successFeedback?: string;
  evidenceNote?: string;
  title?: string;
  prompt: string;
  mode: 'select' | 'sequence' | 'elements' | 'combine';
  options: { id: string; label: string; detail?: string }[];
  solution: string[];
  requiredItems?: { itemId: string; count: number }[];
}

export interface PuzzleDefinition {
  id: string;
  title: string;
  mapId: string;
  nodeId?: string;
  type: PuzzleType;
  category: ExplorationCategory;
  description: string;
  clueNotes: string[];
  /** Three progressive fairness hints: 1=direction, 2=rule, 3=specific answer guide */
  hints: [string, string, string];
  stages: PuzzleStageConfig[];
  rewards: {
    cultivationXp?: number;
    copper?: number;
    spiritStones?: number;
    items?: { itemId: string; count: number }[];
    plotFlags?: string[];
    clueIds?: string[];
    perfectBonusCopper?: number;
    randomStatBonusPct?: number;
  };
  modId?: ModPackId;
}

export type ExplorationActionType =
  | 'npc_dialogue'
  | 'npc_item_ritual'
  | 'sparring_combat'
  | 'gather_handin'
  | 'timed_observation'
  | 'puzzle_trial'
  | 'combat_clear'
  | 'repeatable_patrol';

export interface ExplorationNpcDialogueConfig {
  buttonLabel: string;
  speakerLine: string;
  replyLine: string;
  /** Optional prerequisite NPC interaction that hands over a special investigation item first */
  grantItemBeforeComplete?: {
    giverNpcId: string;
    giverButtonLabel: string;
    giverDialogue: string;
    itemId: string;
    count: number;
  };
}

export interface ExplorationNodeDefinition {
  requiredQuestStarted?: string;
  encounterReplies?: Record<string, string>;
  id: string;
  mapId: string;
  subAreaId?: string;
  title: string;
  category: ExplorationCategory;
  actionType?: ExplorationActionType;
  summary: string;
  narrative: string;
  requiredNodes?: string[];
  minRealmIndex?: number;
  requiredFlags?: string[];
  /** Optional prerequisite quests that must be in 'claimed' state */
  requiredQuestsClaimed?: string[];
  /** Optional structured map exploration percentage / normal rounds prerequisite */
  requiredMapExploration?: {
    mapId: string;
    minMapExplorationPct?: number;
    minNormalExplorationRounds?: number;
  };
  requiredKills?: { monsterId: string; count: number };
  requiredDefeatedBossId?: string;
  requiredItems?: { itemId: string; count: number; consume?: boolean }[];
  suggestedSkillId?: SkillId;
  requireOnMap?: boolean;
  targetNpcId?: string;
  npcDialogue?: ExplorationNpcDialogueConfig;
  observationDurationSec?: number;
  repeatRewards?: {
    copper: number;
    items: { itemId: string; count: number | [number, number]; chance?: number }[];
  };
  cooldownSec?: number;
  /** C-class hidden gate: entry only appears after ALL A+B nodes on this map are completed */
  requireMapABComplete?: boolean;
  /** Cross-map hidden chain gate: requires prior map's hidden node to be completed first */
  requiredHiddenChainNodeId?: string;
  puzzleId?: string;
  repeatable?: boolean;
  rewards: {
    cultivationXp?: number;
    copper?: number;
    spiritStones?: number;
    items?: { itemId: string; count: number }[];
    plotFlags?: string[];
    clueIds?: string[];
    randomStatBonusPct?: number;
  };
  isOriginalExtension?: boolean;
  skipV12StatSnapshotBonus?: boolean;
  requiredAuthority?: Volume12AuthorityLevel;
  modId?: ModPackId;
}

export interface PuzzleProgressEntry {
  puzzleId: string;
  solved: boolean;
  currentStage: number;
  attempts: number;
  hintsUnlocked: 0 | 1 | 2 | 3;
  perfectClear: boolean;
}

export interface ExplorationTimerEntry {
  nodeId: string;
  startedAt: number;
  durationSec: number;
  elapsedSec: number;
}

export interface RepeatableRunEntry {
  nodeId: string;
  monsterId: string;
  startKills: number;
  requiredKills: number;
  startedAt: number;
}

export interface AgilityTrialRuntimeState {
  started: boolean;
  currentWave: number; // 0..4
  integrity: number;   // 0..100
  cleared: boolean;
  attempts: number;
  lastLog?: string;
}

export interface ExplorationState {
  discoveredMaps: string[];
  completedNodes: string[];
  puzzles: Record<string, PuzzleProgressEntry>;
  collectedClueNotes: string[];
  secretRealmProgress: Record<string, number>;
  secretRealmEncounters: Record<string, number>;
  activeTimers?: Record<string, ExplorationTimerEntry>;
  activeRepeatableRuns?: Record<string, RepeatableRunEntry>;
  repeatableCooldowns?: Record<string, number>;
  npcDialogueTokens?: string[];
  /** Volume 2 Kunpeng Agility/Evasion Trial interactive state */
  kunpengAgilityTrial?: AgilityTrialRuntimeState;
}

// =========================================================================
// Stage 6: Combat Styles, Build Presets, Auto-Combat Strategy & Ten Fiends
// =========================================================================

export type CombatStyleId = 'sword' | 'blade' | 'body' | 'agility' | 'five_elements';

export type SkillCastCondition =
  | 'always'
  | 'boss_or_elite'
  | 'enemy_low_hp'
  | 'player_low_hp'
  | 'qi_above_50';

export interface SkillRuleEntry {
  techniqueId: string;
  enabled: boolean;
  condition: SkillCastCondition;
}

export type TargetPriority = 'normal_first' | 'elite_first' | 'boss_first';

export interface AutoCombatStrategy {
  skillOrder: SkillRuleEntry[];
  healThreshold: number;        // 0.2..0.85
  stopSkillBelowQiPct: number;  // 0..0.6
  targetPriority: TargetPriority;
  autoChallengeBoss: boolean;
  autoUseBuffPills: boolean;
  autoSwitchPresetOnBoss: boolean;
  bossPresetId?: string;
}

export interface CombatBuildPreset {
  id: string;
  name: string;
  styleId: CombatStyleId;
  weaponItemId?: string;
  equippedTechniqueIds: string[];
  strategy: AutoCombatStrategy;
}

export interface ActiveCombatBuff {
  id: string;
  name: string;
  remainingSec: number;
  atkPct?: number;
  defPct?: number;
  critRate?: number;
  dodgeRate?: number;
  elementDmgPct?: number;
}

export interface CombatBuildState {
  activeStyleId: CombatStyleId;
  strategy: AutoCombatStrategy;
  presets: CombatBuildPreset[];
  activePresetId: string | null;
  activeBuffs: ActiveCombatBuff[];
  unlockedTitles: string[];
  activeTitle: string | null;
}

export type TenFiendId =
  | 'kunpeng'
  | 'true_dragon'
  | 'immortal_phoenix'
  | 'qilin'
  | 'thunder_emperor'
  | 'nine_leaf_sword_grass'
  | 'sky_horn_ant'
  | 'nine_nether_ao'
  | 'beating_god_stone'
  | 'celestial_mantis';

export type TenFiendStage = 0 | 1 | 2 | 3 | 4 | 5;

export interface TenFiendProgressEntry {
  id: TenFiendId;
  stage: TenFiendStage;
  rumorDiscovered: boolean;
  discoveredClues: string[];
  masteryTrialCleared?: boolean;
}

export interface TenFiendsState {
  qualified: boolean;
  entries: Record<TenFiendId, TenFiendProgressEntry>;
}

// =========================================================================
// Stage 7 (Volume 3): Virtual God Realm (虚神界) & Lower Realm Eight Regions
// =========================================================================

export type VirtualGodZoneId =
  | 'vgr_initial_trial'
  | 'vgr_ancient_steles'
  | 'vgr_ferocious_beasts'
  | 'vgr_genius_arena'
  | 'vgr_ancient_ruins'
  | 'vgr_deep_sanctum'
  | 'vgr_hidden_void';

export type VirtualGodTrialType =
  | 'basic_combat'
  | 'gauntlet'
  | 'survival'
  | 'agility'
  | 'puzzle'
  | 'comprehensive';

export type VirtualGodLeaderboardCategory =
  | 'highest_zone'
  | 'fastest_clear'
  | 'least_damage'
  | 'win_streak'
  | 'special_puzzles'
  | 'style_score';

export interface VirtualGodZoneDef {
  id: VirtualGodZoneId;
  order: number;
  name: string;
  subtitle: string;
  description: string;
  minRealmIndex: number;
  requiredClearedZones?: VirtualGodZoneId[];
  requiredClearedTrials?: string[];
  requiredPlotFlags?: string[];
  requiredSolvedRuins?: number;
  recommendedPower: number;
  accentColor: string;
  modId: ModPackId;
}

export interface VirtualGodTrialDef {
  id: string;
  zoneId: VirtualGodZoneId;
  name: string;
  type: VirtualGodTrialType;
  standardizedStats: boolean;
  fatigueCost: number;
  minRealmIndex: number;
  recommendedPower: number;
  description: string;
  mechanicSummary: string;
  waves?: number;
  targetSurviveTurns?: number;
  enemyName: string;
  enemyTitle: string;
  enemyHp: number;
  enemyAtk: number;
  enemyDef: number;
  enemySpeed: number;
  enemyDodge: number;
  favoredStyles?: CombatStyleId[];
  kunpengSynergyBonus?: boolean;
  puzzleQuestion?: {
    prompt: string;
    options: { id: string; label: string; detail: string }[];
    correctId: string;
    hint: string;
  };
  rewards: {
    vgrPoints: number;
    firstClearPoints: number;
    cultivationXp: number;
    items?: { itemId: string; count: number }[];
    title?: string;
    plotFlag?: string;
  };
  modId: ModPackId;
}

export interface VirtualGodGeniusRival {
  id: string;
  name: string;
  title: string;
  eraTag: string;
  zoneId: VirtualGodZoneId;
  styleId: CombatStyleId;
  powerRating: number;
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  dodgeRate: number;
  critRate: number;
  traits: string[];
  weaknessHint: string;
  counterStyles: CombatStyleId[];
  signatureMove: string;
  loreNote: string;
  rewardPoints: number;
  firstClearTitle?: string;
  modId: ModPackId;
}

export interface VirtualGodShopItem {
  id: string;
  name: string;
  category: 'title' | 'comprehension' | 'material' | 'fragment' | 'clue';
  costPoints: number;
  maxPurchases?: number;
  description: string;
  rewardItemId?: string;
  rewardCount?: number;
  rewardTitle?: string;
  comprehensionBoostPct?: number;
  rewardPlotFlag?: string;
  modId: ModPackId;
}

export interface VirtualGodCombatRating {
  efficiencyScore: number;
  survivalScore: number;
  skillScore: number;
  resourceScore: number;
  styleSynergyScore: number;
  totalScore: number;
  grade: 'S+' | 'S' | 'A' | 'B' | 'C';
  breakdownNote: string;
}

export interface VirtualGodTrialRecord {
  trialId: string;
  clearedAt: number;
  bestTimeSec: number;
  lowestRemainingHpPct: number;
  highestRemainingHpPct: number;
  leastDamageTaken: number;
  bestScore: number;
  bestGrade: VirtualGodCombatRating['grade'];
  styleUsed: CombatStyleId;
  skillLoadout: string[];
  attempts: number;
  clears: number;
}

export interface VirtualGodRealmProjectionRecord {
  recordId: string;
  realmIndex: number;
  realmName: string;
  recordedAt: number;
  playerName: string;
  styleId: CombatStyleId;
  combatPower: number;
  hp: number;
  atk: number;
  def: number;
  attackSpeed: number;
  dodgeRate: number;
  critRate: number;
  activeSkillIds: string[];
  ratingScore: number;
  timesChallenged: number;
  beatenBySelf: boolean;
}

export interface VirtualGodKunpengDrillRecord {
  styleId: CombatStyleId;
  bestScore: number;
  synergyBonusPct: number;
  clearedAt: number;
}

export interface VirtualGodRealmState {
  enteredAt: number | null;
  points: number;
  totalPointsEarned: number;
  fatigue: number;
  maxFatigue: number;
  lastFatigueUpdateAt: number;
  lastRestAt?: number;
  currentStreak: number;
  bestStreak: number;
  unlockedZones: VirtualGodZoneId[];
  clearedTrials: string[];
  trialRecords: Record<string, VirtualGodTrialRecord>;
  defeatedRivals: string[];
  solvedRuins: string[];
  /** Enforces strictly ONE personal record projection per realmIndex */
  realmRecords: Record<number, VirtualGodRealmProjectionRecord>;
  brokenRecordIds: string[];
  purchasedShopCounts: Record<string, number>;
  specialAchievements: string[];
  kunpengSynergyDrills: Partial<Record<CombatStyleId, VirtualGodKunpengDrillRecord>>;
  /** Diminishing return counter for repeated clears of Lower Realm Eight Regions */
  regionalClearCounts: Record<string, { count: number; lastClearedAt: number; windowStartAt?: number }>;
  lastTrialSummary?: {
    trialId: string;
    trialName: string;
    won: boolean;
    timeSec: number;
    remainingHpPct: number;
    rating: VirtualGodCombatRating;
    pointsGained: number;
    narrative: string;
    timestamp: number;
  };
}

// =========================================================================
// Stage 8 (Volume 4): Three Thousand Dao Provinces (三千道州·上界风云)
// =========================================================================

export type UpperFactionType =
  | 'ancient_lineage'    // 古老道统
  | 'immortal_clan'      // 长生世家
  | 'xiangu_heritage'    // 仙古传承
  | 'cultivation_sect'   // 修炼宗门
  | 'academy'            // 学院
  | 'yaozu_alliance'     // 妖族势力
  | 'hidden_order'       // 特殊隐世势力
  | 'merchant_guild';    // 商会与资源组织

export type FactionStandingTier =
  | 'hostile'      // 敌对 (< -200)
  | 'wary'         // 戒备 (-200 .. -1)
  | 'neutral'      // 中立 (0 .. 199)
  | 'friendly'     // 友善 (200 .. 499)
  | 'trusted'      // 信赖 (500 .. 999)
  | 'honored';     // 客卿 / 尊崇 (>= 1000)

export type InterFactionRelationType =
  | 'alliance'
  | 'rivalry'
  | 'trade'
  | 'hostile'
  | 'ancient_grudge'
  | 'resource_contest'
  | 'historical_bond';

export interface UpperProvinceMistEntry {
  id: string;
  name: string;
  epithet: string;
  rumorSummary: string;
  historicalNote: string;
  plannedTheme: string;
  modId: ModPackId;
}

export interface AcademyZoneDef {
  id: string;
  order: number;
  name: string;
  subtitle: string;
  description: string;
  reqRankIndex: number;
  dailyFocusLabel: string;
  cultivationBonusPct: number;
  rewardContribution: number;
  rewardCultivationXp: number;
  modId: ModPackId;
}

export interface AcademyMentorDef {
  id: string;
  name: string;
  title: string;
  styleId: CombatStyleId;
  specialty: string;
  philosophy: string;
  bonusSummary: string;
  recommendedTechniqueIds: string[];
  passives: {
    atkPct?: number;
    defPct?: number;
    maxHpPct?: number;
    critRate?: number;
    dodgeRate?: number;
    armorPen?: number;
    elementDmgPct?: number;
    cultivationPct?: number;
  };
  modId: ModPackId;
}

export interface AcademyQuestDef {
  id: string;
  title: string;
  category: 'daily_study' | 'trial' | 'exploration' | 'hidden';
  description: string;
  reqRankIndex: number;
  reqKills?: { monsterId: string; count: number };
  reqItems?: { itemId: string; count: number; consume?: boolean }[];
  reqNodes?: string[];
  reqCompetitionWins?: number;
  rewardContribution: number;
  rewardEvaluation: number;
  rewardCultivationXp: number;
  rewardItems?: { itemId: string; count: number }[];
  rewardPlotFlag?: string;
  repeatable?: boolean;
  modId: ModPackId;
}

export interface AcademyShopItem {
  id: string;
  name: string;
  category: 'technique' | 'material' | 'comprehension' | 'equipment' | 'clue';
  costContribution: number;
  reqRankIndex: number;
  maxPurchases?: number;
  description: string;
  rewardItemId?: string;
  rewardCount?: number;
  rewardTechniqueId?: string;
  comprehensionBoostPct?: number;
  rewardPlotFlag?: string;
  modId: ModPackId;
}

export interface UpperFactionCommissionDef {
  id: string;
  factionId: string;
  title: string;
  description: string;
  reqItems?: { itemId: string; count: number; consume?: boolean }[];
  reqKills?: { monsterId: string; count: number };
  rewardReputation: number;
  rewardContribution: number;
  rewardCopper: number;
  rewardCultivationXp: number;
  rewardItems?: { itemId: string; count: number }[];
  /** Optional diplomatic ripple (mild, never softlocks main story) */
  rippleEffects?: { factionId: string; reputationDelta: number }[];
  modId: ModPackId;
}

export interface UpperFactionShopItem {
  id: string;
  factionId: string;
  name: string;
  reqStanding: FactionStandingTier;
  costContribution: number;
  maxPurchases?: number;
  description: string;
  rewardItemId?: string;
  rewardCount?: number;
  rewardTechniqueId?: string;
  rewardMapPermitId?: string;
  modId: ModPackId;
}

export interface FactionDiplomaticChoiceDef {
  id: string;
  title: string;
  summary: string;
  involvedFactionIds: string[];
  options: {
    id: string;
    label: string;
    detail: string;
    reputationChanges: Record<string, number>;
    rewardContribution?: number;
    rewardPlotFlag?: string;
    nonSoftlockNote: string;
  }[];
  modId: ModPackId;
}

export interface FactionRelationEdge {
  fromId: string;
  toId: string;
  relation: InterFactionRelationType;
  label: string;
  loreNote: string;
}

export interface UpperFactionDef {
  id: string;
  name: string;
  type: UpperFactionType;
  typeLabel: string;
  tierLabel: string;
  primaryMapId: string;
  coreCharacters: string[];
  specialtyResources: string[];
  exclusiveTechniqueId?: string;
  exclusiveItemId?: string;
  description: string;
  alternativeRouteNote: string;
  initialReputation: number;
  modId: ModPackId;
}

export type GeniusCompetitionType =
  | 'solo_duel'
  | 'secret_realm_speedrun'
  | 'timed_gathering'
  | 'array_puzzle'
  | 'survival'
  | 'boss_hunt'
  | 'comprehensive_eval';

export interface GeniusCompetitionEventDef {
  id: string;
  name: string;
  type: GeniusCompetitionType;
  typeLabel: string;
  provinceName: string;
  hostFactionId: string;
  minRealmIndex: number;
  recommendedPower: number;
  description: string;
  mechanicSummary: string;
  rivalName: string;
  rivalLineage: string;
  rivalStyleId: CombatStyleId;
  rivalPower: number;
  favoredStyles: CombatStyleId[];
  puzzlePrompt?: {
    question: string;
    options: { id: string; label: string; detail: string }[];
    correctId: string;
    hint: string;
  };
  rewards: {
    scorePoints: number;
    factionId: string;
    factionReputation: number;
    cultivationXp: number;
    items?: { itemId: string; count: number }[];
    title?: string;
    plotFlag?: string;
    comprehensionBoostPct?: number;
  };
  modId: ModPackId;
}

export interface UpperStyleSynergyDef {
  id: string;
  styleId: CombatStyleId;
  name: string;
  comboLabel: string;
  description: string;
  requirementText: string;
  bossCounterNote: string;
  minKunpengStage?: number;
  requiredElementOrTechHint: string;
  bonuses: {
    atkPct?: number;
    defPct?: number;
    maxHpPct?: number;
    critRate?: number;
    dodgeRate?: number;
    armorPen?: number;
    counterDmg?: number;
    elementDmgPct?: number;
    attackSpeed?: number;
  };
  modId: ModPackId;
}

export interface UpperFactionProgress {
  reputation: number;
  contribution: number;
  commissionsCompleted: number;
  purchasedShopCounts: Record<string, number>;
  grantedMapPermits: string[];
  trialCleared: boolean;
}

export interface UpperAcademyState {
  admitted: boolean;
  admittedAt: number | null;
  rankIndex: number; // 0..4
  contribution: number;
  evaluationScore: number;
  selectedMentorId: string | null;
  visitedZones: string[];
  completedQuests: string[];
  questRunCounts: Record<string, number>;
  purchasedShopCounts: Record<string, number>;
  trialRank: number; // starts 100, descends toward 1
  bestTrialScore: number;
}

export interface GeniusCompetitionRecord {
  eventId: string;
  bestScore: number;
  bestRank: number;
  clears: number;
  bestStyleId: CombatStyleId;
  lastClearedAt: number;
}

export interface UpperRealmState {
  enteredAt: number | null;
  discoveredProvinces: string[];
  academy: UpperAcademyState;
  factions: Record<string, UpperFactionProgress>;
  diplomaticChoicesMade: Record<string, string>;
  competitionPoints: number;
  competitionRecords: Record<string, GeniusCompetitionRecord>;
  /** Tracks Moon-Chan & Qing-Yi main/sub-body dual storyline resonance (0..100) */
  yuechanQingyiResonance: number;
  /** Tracks Cao Yusheng reincarnation clues accumulated in Upper Realm */
  caoYushengReincarnationClues: string[];
  /** Tracks Little Sky-Horn Ant bloodline trial stage (0..3) */
  skyHornAntTrialStage: number;
  lastActionNote?: string;
}

// =========================================================================
// Stage 9 (Volume 5): Nine Heavens & Ten Earths · Borderland Imperial Pass Prelude
// (九天十地·边荒帝关前奏 — 全部归属于 perfect_zhetian 独立 Mod)
// =========================================================================

export type NineHeavensAtlasBranchId =
  | 'three_thousand_provinces'
  | 'nine_heavens_mist'
  | 'ten_earths_mist'
  | 'xiangu_remnants'
  | 'borderland'
  | 'imperial_pass'
  | 'original_imperial_city';

export interface NineHeavensAtlasBranchDef {
  id: NineHeavensAtlasBranchId;
  order: number;
  name: string;
  subtitle: string;
  status: 'open' | 'mist' | 'hidden_until_discovered';
  description: string;
  historicalNote: string;
  linkedMapIds: string[];
  mistCoordinates?: { id: string; name: string; statusLabel: string; loreNote: string }[];
  modId: ModPackId;
}

export type RemnantClanAttitude = 'hostile' | 'wary' | 'neutral' | 'friendly' | 'trusted';

export type RemnantClanActionId =
  | 'locate_settlement'
  | 'investigate_buried_history'
  | 'recover_genealogy'
  | 'repair_altar'
  | 'decipher_stele'
  | 'restore_heritage';

export interface XianguRemnantClanDef {
  id: string;
  name: string;
  isOriginalExtension: boolean;
  initialAttitude: RemnantClanAttitude;
  initialTrust: number; // 0..100
  settlementName: string;
  settlementMapId: string;
  ruinSiteName: string;
  genealogyTitle: string;
  historicalMemory: string;
  exclusiveTechniqueHint: string;
  bloodlineHeritage: string;
  specialRelations: string[];
  description: string;
  stanceDialoguePrompt: string;
  stanceChoices: {
    id: string;
    label: string;
    detail: string;
    trustDelta: number;
    replyLine: string;
    nonSoftlockNote: string;
  }[];
  sinBloodClueContribution: number; // which Sin-Blood stage this clan helps unlock (1..4)
  modId: ModPackId;
}

export interface XianguRemnantClanProgress {
  clanId: string;
  trust: number; // 0..100
  attitude: RemnantClanAttitude;
  completedActions: RemnantClanActionId[];
  genealogyRecovered: boolean;
  altarRepaired: boolean;
  steleDeciphered: boolean;
  heritageRestored: boolean;
  dialogueChoicesHistory: string[];
  reconciledAfterMistake?: boolean;
}

export interface AncientFrontlineFormationDef {
  id: string;
  name: string;
  category: 'defense' | 'seal' | 'teleport' | 'warning' | 'boundary';
  categoryLabel: string;
  mapId: string;
  description: string;
  requiredItems: { itemId: string; count: number }[];
  /** Soft skill reference: lowers material cost when reached, never hard-locks mainline at Lv.99 */
  recommendedSkillId: SkillId;
  recommendedSkillLevel: number;
  requiredClueHint: string;
  requiredPlotFlags?: string[];
  rewardContribution: number;
  rewardCultivationXp: number;
  defenseBonusPct: number; // boosts Solo Borderland Defense Campaigns
  rewardPlotFlag: string;
  modId: ModPackId;
}

export interface ImperialPassZoneDef {
  id: string;
  order: number;
  name: string;
  subtitle: string;
  roleLabel: string;
  description: string;
  npcIds: string[];
  rewardContribution: number;
  rewardCultivationXp: number;
  grantsPlotFlag?: string;
  /** Strategic observation zone can sense distant Exotic Kings (never challengeable!) */
  sensesExoticKings?: boolean;
  modId: ModPackId;
}

export interface ImperialPassShopItem {
  id: string;
  name: string;
  category: 'supply' | 'material' | 'technique_fragment' | 'investigation' | 'forging_material' | 'title';
  costContribution: number;
  maxPurchases?: number;
  description: string;
  rewardItemId?: string;
  rewardCount?: number;
  rewardTechniqueId?: string;
  rewardTitle?: string;
  rewardPlotFlag?: string;
  /** Guard flag proving shop never sells Emperor-tier/top inheritances */
  isEmperorTier: false;
  modId: ModPackId;
}

export type BorderlandCampaignType =
  | 'wall_patrol'
  | 'outer_recon'
  | 'skirmish_clear'
  | 'supply_escort'
  | 'array_repair'
  | 'wounded_rescue'
  | 'ruin_survey'
  | 'scout_pursuit';

export type BorderlandTacticId = 'assault' | 'fortify' | 'maneuver' | 'formation';

export interface BorderlandCampaignDef {
  id: string;
  type: BorderlandCampaignType;
  typeLabel: string;
  name: string;
  description: string;
  objectiveSummary: string;
  alliedSquadName: string;
  enemySquadName: string;
  /** Guaranteed strictly prelude/skirmish enemies — NEVER Anlan/Yutuo */
  isPreludeSkirmishOnly: true;
  recommendedRealmIndex: number;
  recommendedPower: number;
  maxRounds: number;
  waves: number;
  favoredStyles: CombatStyleId[];
  favoredTactic: BorderlandTacticId;
  rewards: {
    contribution: number;
    garrisonSupply: number;
    npcEvaluation: number;
    cultivationXp: number;
    items: { itemId: string; count: number }[];
    plotFlag?: string;
    unlockClueId?: string;
  };
  modId: ModPackId;
}

export interface BorderlandCampaignRecord {
  campaignId: string;
  attempts: number;
  clears: number;
  failures: number;
  bestRoundsUsed: number;
  bestStyleId: CombatStyleId;
  lastRunAt: number;
  lastOutcome: 'victory' | 'retreat';
}

export interface OriginalImperialCityStageDef {
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  id: string;
  title: string;
  sourceLabel: string;
  summary: string;
  narrativeText: string;
  requiredPlotFlags?: string[];
  requiredPuzzles?: string[];
  requiredSinBloodStage?: number;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface NineHeavensState {
  enteredAt: number | null;
  /** Formal Imperial Pass qualification unlocked via Borderland prelude */
  imperialPassQualified: boolean;
  /** 0..4 progressive Sin-Blood & Seven Borderland Kings history stage */
  sinBloodTruthStage: 0 | 1 | 2 | 3 | 4;
  /** Xiangu Remnant Clans state */
  remnantClans: Record<string, XianguRemnantClanProgress>;
  /** Repaired Ancient Frontline formations */
  repairedFormations: string[];
  /** Visited Imperial Pass Citadel zones */
  visitedCitadelZones: string[];
  /** Imperial Pass Contribution currency & anti-exploit tracking */
  imperialContribution: number;
  totalContributionEarned: number;
  garrisonSupplyReserve: number;
  npcEvaluationScore: number;
  /** Tracks rapid repeatable cycle count for diminishing-return anti-exploit guard */
  contributionCycleCounter: number;
  lastContributionResetAt: number;
  purchasedShopCounts: Record<string, number>;
  /** Solo Borderland Defense Campaign records */
  campaignRecords: Record<string, BorderlandCampaignRecord>;
  lastCampaignReport?: {
    campaignId: string;
    campaignName: string;
    won: boolean;
    tacticUsed: BorderlandTacticId;
    styleUsed: CombatStyleId;
    roundsUsed: number;
    contributionGained: number;
    narrative: string;
    failureSafetyNote?: string;
    timestamp: number;
  };
  /** 0..6 Hidden Original Imperial City discovery progress (map stays hidden until stage >= 5) */
  originalImperialCityStage: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Independent exploration percentage (0..100) for Original Imperial City Ruins (separate from Imperial Pass!) */
  originalImperialCityExplorationPct: number;
  /** Independent exploration percentage (0..100) for Imperial Pass Citadel */
  imperialPassExplorationPct: number;
  /** Meng Tianzheng mentorship & Body-as-Seed guidance steps completed (0..3, no spoiler of final fate) */
  mengTianzhengGuidanceStage: number;
  /** Shi Hao cooperative interactions completed (0..3, never replaces canon storyline) */
  shiHaoInteractionStage: number;
  /** Distant Exotic King (Anlan/Yutuo) aura-pressure vision records observed (strictly non-combat) */
  observedExoticKingVisions: string[];
  /** Volume 6《异域·不朽王族》gateway unlocked upon Volume 5 completion */
  volume6GatewayUnlocked: boolean;
  lastActionNote?: string;
}

// =========================================================================
// Stage 10 (Volume 6): Exotic Realm · Immortal Royal Clans (异域·不朽王族)
// Strictly Mod-scoped (modId: 'perfect_zhetian') — zero base-game leakage!
// =========================================================================

export type ExoticIdentityStatus =
  | 'unknown'         // 未知身份
  | 'temporary_pass'  // 临时通行身份
  | 'suspected'       // 身份受到怀疑
  | 'high_risk'       // 暴露风险提高
  | 'exposed';        // 身份已经暴露

export type ExoticApproachMode = 'stealth' | 'frontal';

export type ExoticSocialTierId =
  | 'ordinary_race'
  | 'vassal_clan'
  | 'ancient_royal'
  | 'immortal_royal'
  | 'imperial_clan'
  | 'immortal_king';

export type ExoticManifestationLayerId =
  | 'ordinary_descendant'
  | 'law_fragment'
  | 'remnant_will'
  | 'historical_reflection'
  | 'true_sovereign';

export interface SkyAbyssCrossingStepDef {
  step: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  id: string;
  title: string;
  summary: string;
  narrativeText: string;
  requiredItems?: { itemId: string; count: number }[];
  requiredPuzzles?: string[];
  stabilityGain: number;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface ExoticClanArchiveDef {
  id: string;
  name: string;
  socialTier: ExoticSocialTierId;
  socialTierLabel: string;
  isOriginalExtension: boolean;
  territoryMapId: string;
  totemOrEmblem: string;
  genealogyNote: string;
  societyAndCulture: string;
  historicalStance: string;
  keyRelationNote: string;
  /** Clearly separates royal bloodline descendants from true Immortal Kings */
  notAnImmortalKingNote: string;
  modId: ModPackId;
}

export interface ImmortalKingRevealStageDef {
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  id: string;
  kingId: 'anlan' | 'yutuo';
  title: string;
  sourceLabel: string;
  manifestationLayer: ExoticManifestationLayerId;
  manifestationLabel: string;
  summary: string;
  narrativeText: string;
  requiredPlotFlags?: string[];
  requiredMapUnlocked?: string;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface ExoticArtifactSecretStageDef {
  stage: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  id: string;
  title: string;
  sourceLabel: string;
  isOriginalExtensionNote?: string;
  summary: string;
  narrativeText: string;
  requiredPlotFlags?: string[];
  requiredPuzzles?: string[];
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface ExoticDualRouteOpDef {
  id: string;
  chapterLabel: string;
  name: string;
  mapId: string;
  description: string;
  stealthSummary: string;
  frontalSummary: string;
  recommendedRealmIndex: number;
  recommendedPower: number;
  stealthAlertDelta: number;
  frontalAlertDelta: number;
  stealthFavoredStyles: CombatStyleId[];
  frontalFavoredStyles: CombatStyleId[];
  /** Restricted if alert >= maxAlertForStealth (frontal or alert reduction always stays open!) */
  maxAlertForStealth: number;
  rewards: {
    exoticMarks: number;
    cultivationXp: number;
    items: { itemId: string; count: number }[];
    plotFlag?: string;
  };
  modId: ModPackId;
}

export interface ExoticDualRouteRecord {
  opId: string;
  clears: number;
  stealthClears: number;
  frontalClears: number;
  failures: number;
  lastMode: ExoticApproachMode;
  lastOutcome: 'success' | 'retreat';
  lastRunAt: number;
}

export interface ExoticExchangeItemDef {
  id: string;
  name: string;
  category: 'material' | 'stealth_tool' | 'supply' | 'technique_research' | 'title';
  costMarks: number;
  maxPurchases?: number;
  description: string;
  rewardItemId?: string;
  rewardCount?: number;
  rewardTechniqueId?: string;
  rewardTitle?: string;
  /** Strictly false: Volume 6 NEVER sells Immortal King full artifacts or Emperor inheritances */
  isImmortalKingArtifact: false;
  modId: ModPackId;
}

export interface ExoticRealmState {
  enteredAt: number | null;
  /** Chapter 1: 0..7 Sky Abyss crossing progress */
  skyAbyssStep: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /** 0..100 Sky Abyss passage stability (affects spatial pressure & crossing cost, never softlocks) */
  channelStability: number;
  /** True once step 7 completes — enables two-way travel between Nine Heavens and Exotic Realm */
  stablePassageUnlocked: boolean;
  /** Number of two-way Sky Abyss crossings completed */
  crossingsCompleted: number;
  /** Identity & Alert System */
  identityStatus: ExoticIdentityStatus;
  alertLevel: number; // 0..100
  hasTemporaryPassSeal: boolean;
  /** Exotic Marks currency (earned via explorations, vassal commissions, dual-route ops) */
  exoticMarks: number;
  totalMarksEarned: number;
  /** 0..6 Anlan progressive identity reveal (strictly non-combat!) */
  anlanRevealStage: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** 0..6 Yutuo progressive identity reveal (strictly non-combat!) */
  yutuoRevealStage: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Observed Immortal King imprints/murals/reflections (never challengeable!) */
  observedKingImprints: string[];
  /** Royal Ancestral Ruins explored sub-sites */
  royalAncestralSitesExplored: string[];
  /** Imperial Archive Outer explored dossiers (Core strictly sealed!) */
  imperialArchiveDossiersExplored: string[];
  /** Chapter 4: 0..7 Exotic Ancient Artifacts & Historical Secrets stages */
  artifactSecretStage: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  /** Dual-route operation records */
  opRecords: Record<string, ExoticDualRouteRecord>;
  purchasedExchangeCounts: Record<string, number>;
  /** Tracks Ten Fiends historical clues discovered in Exotic Realm (never unlocks Kunpeng Stage 5!) */
  tenFiendExoticClues: string[];
  /** Volume 7《异域·不朽之王与全面战争》prelude unlocked upon Volume 6 completion */
  volume7PreludeUnlocked: boolean;
  lastOpReport?: {
    opId: string;
    opName: string;
    mode: ExoticApproachMode;
    won: boolean;
    alertDelta: number;
    marksGained: number;
    narrative: string;
    safetyNote?: string;
    timestamp: number;
  };
  lastActionNote?: string;
}

// =========================================================================
// Stage 11 (Volume 7): Exotic Realm · Borderland Beacon & Immortal King Shadows
// (《异域·边荒烽火与不朽王影》) — Strictly Mod-scoped (modId: 'perfect_zhetian')
// =========================================================================

export type WarBattlefieldStatus =
  | 'calm'       // 平静
  | 'alert'      // 警戒
  | 'skirmish'   // 冲突
  | 'fierce'     // 激战
  | 'critical'   // 危急
  | 'stabilized';// 暂时稳定

export type WarMissionCategory =
  | 'recon'            // 1. 情报侦查
  | 'escort_supply'    // 2. 物资运输
  | 'formation_repair' // 3. 防御阵法
  | 'enemy_purge'      // 4. 敌军清剿
  | 'rescue_wounded'   // 5. 伤员营救
  | 'hold_line'        // 6. 阵地防守
  | 'breakthrough'     // 7. 战场突破
  | 'post_war_survey'; // 8. 战后调查

export type WarTacticalApproach =
  | 'frontal_breakthrough' // A. 直接正面突破
  | 'rear_infiltration'    // B. 潜入敌方后方
  | 'ancient_formation'    // C. 修复古代阵法
  | 'npc_alliance';        // D. 营救/联手当地NPC获得协助

export type WarChapterId = 1 | 2 | 3 | 4 | 5 | 6;

export type WarStoryTag = 'canon_confirmed' | 'game_supplement' | 'original_extension';

export interface WarResources {
  warSupplies: number;          // 战场补给
  formationMaterials: number;   // 阵法修复材料
  specialSigils: number;        // 特殊符印
  warIntel: number;             // 战争情报
  garrisonContribution: number; // 守军贡献
  warMerit: number;             // 战场功勋
}

export interface WarChapterDef {
  chapter: WarChapterId;
  id: string;
  title: string;
  subtitle: string;
  storyTag: WarStoryTag;
  summary: string;
  narrativeText: string;
  unlocksMaps: string[];
  requiredMissionsMin?: number;
  requiredPlotFlags?: string[];
  requiredSinProvinceSteps?: number;
  requiredKingsRevealed?: boolean;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface WarApproachOptionDef {
  approach: WarTacticalApproach;
  code: 'A' | 'B' | 'C' | 'D';
  label: string;
  description: string;
  favoredStyles: CombatStyleId[];
  supplyCost: number;
  sigilCost: number;
  intelCost: number;
  meritMult: number;
  moraleDelta: number;
  pressureDelta: number;
}

export interface WarMissionDef {
  id: string;
  chapter: WarChapterId;
  category: WarMissionCategory;
  categoryLabel: string;
  name: string;
  mapId: string;
  storyTag: WarStoryTag;
  description: string;
  recommendedRealmIndex: number;
  recommendedPower: number;
  waves?: number;
  npcsToRescue?: number;
  /** Which approaches are supported (at least 3–4 per mission) */
  approaches: WarApproachOptionDef[];
  /** Optional prerequisite mission ID (zero cycles!) */
  prereqMissionId?: string;
  rewards: {
    warMerit: number;
    garrisonContribution: number;
    warSupplies?: number;
    formationMaterials?: number;
    specialSigils?: number;
    warIntel?: number;
    cultivationXp: number;
    items: { itemId: string; count: number }[];
    plotFlag?: string;
  };
  modId: ModPackId;
}

export interface WarFormationDef {
  id: string;
  name: string;
  mapId: string;
  description: string;
  integrityGain: number;
  pressureRelief: number;
  moraleGain: number;
  requiredWarFormationMaterials: number;
  requiredItems: { itemId: string; count: number }[];
  recommendedSkillId: SkillId;
  recommendedSkillLevel: number;
  rewardMerit: number;
  rewardContribution: number;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface WarCrisisEventDef {
  id: string;
  chapter: WarChapterId;
  title: string;
  mapId: string;
  storyTag: WarStoryTag;
  summary: string;
  choices: {
    id: string;
    label: string;
    resultText: string;
    moraleDelta: number;
    supplyDelta: number;
    pressureDelta: number;
    meritGain: number;
    intelGain: number;
  }[];
  modId: ModPackId;
}

export interface SinProvinceEventDef {
  step: 1 | 2 | 3 | 4;
  id: string;
  title: string;
  storyTag: WarStoryTag;
  summary: string;
  narrativeText: string;
  /** Explicitly documents that player supports outer front without replacing Shi Hao or altering canon fate */
  canonBoundaryNote: string;
  requiredPlotFlags?: string[];
  grantsPlotFlag: string;
  rewardMerit: number;
  rewardIntel: number;
  modId: ModPackId;
}

export interface WarLegendArcDef {
  id: string;
  characterId: string;
  displayName: string;
  roleTitle: string;
  storyTag: WarStoryTag;
  storyTagLabel: string;
  summary: string;
  canonBoundaryNote: string;
  stages: {
    stage: 1 | 2 | 3;
    title: string;
    dialogue: string;
    grantsPlotFlag: string;
    rewardXp: number;
    rewardIntel: number;
  }[];
  modId: ModPackId;
}

export interface ImmortalKingTrueProfileDef {
  kingKey: 'anlan' | 'yutuo';
  /** Canonical true character ID — strictly separated from imprint trial IDs! */
  trueCharacterId: 'char_anlan' | 'char_yutuo';
  name: string;
  title: string;
  realmLabel: string;
  signatureArtifacts: string[];
  storyTag: 'canon_confirmed';
  volume7SceneTitle: string;
  volume7Narrative: string[];
  canonBoundaryNote: string;
  challengeable: false;
  attackable: false;
  farmable: false;
  showCombatPanel: false;
  modId: ModPackId;
}

export interface ImmortalKingWarImprintTrialDef {
  /** Strictly separated from char_anlan / char_yutuo! */
  imprintId: 'anlan_war_imprint' | 'yutuo_war_imprint';
  linkedKingKey: 'anlan' | 'yutuo';
  name: string;
  manifestationBadge: string;
  isIncompleteHistoricalProjection: true;
  isTrueSovereign: false;
  dropsCompleteKingArtifact: false;
  trialModes: {
    id: 'pressure_survival' | 'array_resistance' | 'staged_retreat' | 'timed_defense' | 'protect_npcs' | 'hold_frontline';
    label: string;
    description: string;
    favoredStyles: CombatStyleId[];
    recommendedPower: number;
    wavesToSurvive: number;
  }[];
  rewards: {
    warMerit: number;
    garrisonContribution: number;
    warIntel: number;
    cultivationXp: number;
    items: { itemId: string; count: number }[];
    grantsPlotFlag: string;
  };
  modId: ModPackId;
}

export interface WarExchangeItemDef {
  id: string;
  name: string;
  category: 'war_material' | 'supply' | 'sigil' | 'technique' | 'title';
  costCurrency: 'warMerit' | 'garrisonContribution';
  costAmount: number;
  maxPurchases?: number;
  description: string;
  rewardItemId?: string;
  rewardCount?: number;
  rewardWarSupplies?: number;
  rewardFormationMaterials?: number;
  rewardSpecialSigils?: number;
  rewardTechniqueId?: string;
  rewardTitle?: string;
  /** Strictly false: Volume 7 NEVER sells or drops complete Immortal King artifacts */
  isImmortalKingArtifact: false;
  modId: ModPackId;
}

export interface WarMissionRecord {
  missionId: string;
  attempts: number;
  clears: number;
  failures: number;
  bestRating: 'S' | 'A' | 'B' | 'C';
  approachesUsed: WarTacticalApproach[];
  firstClearRewardClaimed: boolean;
  lastStyleId: CombatStyleId;
  lastOutcome: 'victory' | 'retreat';
  lastRunAt: number;
}

export interface WarLogEntry {
  id: string;
  timestamp: number;
  chapter: WarChapterId;
  kind: 'campaign' | 'mission' | 'morale' | 'formation' | 'crisis' | 'canon' | 'imprint';
  text: string;
}

export interface BorderWarState {
  enteredAt: number | null;
  currentChapter: WarChapterId;
  completedChapters: WarChapterId[];
  battlefieldStatus: WarBattlefieldStatus;
  /** 0..100 frontline stability & troop metrics */
  garrisonStrength: number; // e.g., 1000..10000 active garrison troops
  formationIntegrity: number; // 0..100
  morale: number; // 15..100 (bounded so it never drops infinitely!)
  enemyPressure: number; // 0..100
  frontlineStability: number; // 0..100
  resources: WarResources;
  totalMeritEarned: number;
  totalContributionEarned: number;
  /** Anti-exploit diminishing-returns cycle tracker for repeatable war missions */
  meritCycleCounter: number;
  lastMeritCycleResetAt: number;
  repairedFormations: string[];
  missionRecords: Record<string, WarMissionRecord>;
  resolvedCrises: Record<string, string>; // crisisId -> choiceId
  sinProvinceStep: 0 | 1 | 2 | 3 | 4;
  huoLingerClueStage: 0 | 1 | 2 | 3;
  caoYushengClueStage: 0 | 1 | 2 | 3;
  legendArcStages: Record<string, number>; // arcId -> 0..3
  /** Formal Volume 7 true sovereign identity confirmation (strictly non-combat!) */
  anlanTrueIdentityConfirmed: boolean;
  yutuoTrueIdentityConfirmed: boolean;
  /** Imprint trial clear records (strictly separate from true sovereigns!) */
  imprintTrialClears: Record<string, number>; // imprintId -> clears
  imprintModesCleared: Record<string, string[]>; // imprintId -> modeIds[]
  /** Rescued NPCs & convoy tallies */
  rescuedNpcCount: number;
  convoysDelivered: number;
  defenseWavesCleared: number;
  /** Tracks claimed one-time chapter/milestone rewards to prevent duplicate claim exploits */
  claimedMilestoneIds: string[];
  purchasedWarShopCounts: Record<string, number>;
  /** Next volume (Volume 8 Sea of Realms / Deeper Immortal History) prelude unlocked */
  volume8PreludeUnlocked: boolean;
  warLogs: WarLogEntry[];
  lastMissionReport?: {
    missionId: string;
    missionName: string;
    approach: WarTacticalApproach;
    styleId: CombatStyleId;
    won: boolean;
    rating: 'S' | 'A' | 'B' | 'C';
    meritGained: number;
    contributionGained: number;
    moraleDelta: number;
    narrative: string;
    safetyNote?: string;
    timestamp: number;
  };
  lastActionNote?: string;
}

// =========================================================================
// Volume 8: Immortal Domain, Burial Ground & Longevity Ancient Road Types
// 100% Mod-Scoped (modId: 'perfect_zhetian')
// =========================================================================

export type ImmortalLawId =
  | 'time'
  | 'space'
  | 'life'
  | 'destruction'
  | 'life_death'
  | 'five_elements';

export type BurialImprintId =
  | 'imprint_ten_thousand_earth'
  | 'imprint_samsara_echo'
  | 'imprint_ancient_slumber'
  | 'imprint_nirvana_ash';

export type ImmortalArtifactStage = 0 | 1 | 2 | 3 | 4 | 5;

export type ImmortalChapterId = 1 | 2 | 3 | 4 | 5;

export type ImmortalFactionId =
  | 'fac_v8_ancient_city_alliance'
  | 'fac_v8_medicine_peak_sect'
  | 'fac_v8_burial_guide_clan';

export interface ImmortalLawDef {
  id: ImmortalLawId;
  name: string;
  domainBranch: 'immortal_domain' | 'burial_ground' | 'dual';
  summary: string;
  maxLevel: 5;
  costItemId: string;
  baseCostQty: number;
  cultivationPctPerLevel: number;
  atkPctPerLevel: number;
  defPctPerLevel: number;
  hpPctPerLevel: number;
  adaptationMapIds: string[];
  unlocksTechniqueId?: string;
  isActiveCombatSkill: false;
  modId: ModPackId;
}

export interface BurialImprintDef {
  id: BurialImprintId;
  name: string;
  storyTag: WarStoryTag;
  originNote: string;
  unlockRequirementText: string;
  requiredItemId: string;
  requiredItemQty: number;
  /** Positive growth bonuses */
  positiveEffects: {
    lifeDeathResistPct: number;
    soulStabilityPct: number;
    hpRegenPct: number;
    defPct: number;
    burialAdaptationBonus: number;
    summary: string;
  };
  /** Explicit negative trade-off so Burial Imprints never unconditionally dominate all systems */
  negativeTradeoff: {
    atkPenaltyPct: number;
    immortalQiPenaltyPct: number;
    qiCostIncreasePct: number;
    summary: string;
  };
  unlocksMemoryTitle: string;
  unlocksMemoryText: string;
  modId: ModPackId;
}

export interface ImmortalArtifactDef {
  id: string;
  name: string;
  storyTag: WarStoryTag;
  artifactType: 'immortal_relic' | 'burial_relic' | 'dual_relic';
  description: string;
  isTopImmortalKingWeapon: false;
  stages: {
    stage: 1 | 2 | 3 | 4 | 5;
    stageLabel: '修复' | '认主' | '温养' | '法则共鸣' | '特殊觉醒';
    requiredItems: { itemId: string; count: number }[];
    requiredLawId?: ImmortalLawId;
    requiredLawLevel?: number;
    narrative: string;
    bonuses: {
      atkPct: number;
      defPct: number;
      hpPct: number;
      cultivationPct: number;
    };
  }[];
  modId: ModPackId;
}

export interface ImmortalDomainChapterDef {
  chapter: ImmortalChapterId;
  title: string;
  subtitle: string;
  themeBranch: 'immortal_domain' | 'burial_ground' | 'dual';
  summary: string;
  narrativeText: string;
  unlocksMaps: string[];
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface ImmortalFactionDef {
  id: ImmortalFactionId;
  name: string;
  realmSide: 'immortal_domain' | 'burial_ground';
  storyTag: WarStoryTag;
  leaderTitle: string;
  summary: string;
  commissionLabel: string;
  commissionRewardRep: number;
  commissionRewardTokens: number;
  commissionRewardItemId: string;
  modId: ModPackId;
}

export interface ImmortalDomainShopItemDef {
  id: string;
  name: string;
  costCurrency: 'immortalTokens' | 'burialTokens';
  costAmount: number;
  maxPurchases?: number;
  description: string;
  rewardItemId?: string;
  rewardItemCount?: number;
  rewardTechniqueId?: string;
  rewardTitle?: string;
  isTopImmortalKingWeapon: false;
  modId: ModPackId;
}

export interface ImmortalTrialDef {
  id: string;
  name: string;
  branch: 'immortal_domain' | 'burial_ground' | 'longevity_road';
  mapId: string;
  storyTag: WarStoryTag;
  description: string;
  recommendedRealmIndex: number;
  recommendedPower: number;
  favoredStyles: CombatStyleId[];
  favoredLawId?: ImmortalLawId;
  rewards: {
    immortalTokens?: number;
    burialTokens?: number;
    cultivationXp: number;
    items: { itemId: string; count: number }[];
    plotFlag?: string;
  };
  modId: ModPackId;
}

export interface Volume8SovereignProjectionDef {
  id: 'v8_ruined_dao_king_echo' | 'v8_burial_king_remnant_echo';
  sovereignName: string;
  trueSovereignId: string;
  projectionBadge: string;
  locationMapId: string;
  storyTag: WarStoryTag;
  narrativeLines: string[];
  canonBoundaryNote: string;
  /** Strictly non-challengeable true sovereign contract */
  challengeable: false;
  attackable: false;
  farmable: false;
  showCombatPanel: false;
  isTrueSovereign: false;
  dropsTopKingWeapon: false;
  grantsPlotFlag: string;
  rewardLawId: ImmortalLawId;
  modId: ModPackId;
}

export interface Volume8HistoricalArchiveDef {
  id: string;
  characterId: string;
  displayName: string;
  roleTitle: string;
  storyTag: WarStoryTag;
  summary: string;
  canonBoundaryNote: string;
  stages: {
    stage: 1 | 2 | 3;
    title: string;
    dialogue: string;
    grantsPlotFlag: string;
    rewardXp: number;
    rewardTokens: number;
  }[];
  modId: ModPackId;
}

export interface LongevityRoadStageDef {
  stage: 1 | 2 | 3 | 4 | 5;
  id: string;
  title: string;
  summary: string;
  narrativeText: string;
  requiredItems: { itemId: string; count: number }[];
  requiredLawTotalLevel: number;
  grantsPlotFlag: string;
  rewardXp: number;
  modId: ModPackId;
}

export interface ImmortalDomainState {
  enteredAt: number | null;
  burialEnteredAt: number | null;
  currentChapter: ImmortalChapterId;
  completedChapters: ImmortalChapterId[];
  immortalQiAdaptation: number; // 0..100
  burialAuraAdaptation: number; // 0..100
  immortalTokens: number;
  burialTokens: number;
  factionReputation: Record<ImmortalFactionId, number>;
  commissionCycleCount: number;
  lastCommissionCycleResetAt: number;
  lawLevels: Record<ImmortalLawId, number>;
  unlockedBurialImprints: BurialImprintId[];
  activeBurialImprints: BurialImprintId[]; // Max 2 active at once
  artifactStages: Record<string, ImmortalArtifactStage>;
  clearedTrials: Record<string, number>;
  observedProjections: string[];
  archiveStages: Record<string, number>;
  longevityRoadUnlocked: boolean;
  longevityRoadStage: number; // 0..5 (front section ONLY)
  seaOfRealmsCoordsDiscovered: boolean;
  fullSeaOfRealmsSealed: true;
  ultimateAncientLandSealed: true;
  purchasedShopCounts: Record<string, number>;
  claimedMilestoneIds: string[];
  chronicleLogs: { id: string; branch: 'immortal' | 'burial' | 'road' | 'canon'; text: string; timestamp: number }[];
  lastActionNote?: string;
}

// =========================================================================
// Stage 13 (Volume 9): 《界海·万界沉浮》 — Sea of Realms, Voyages,
// Broken World Fragments, Law Anomalies, Dark Erosion & Dam Frontier
// (100% Mod-Scoped: modId: 'perfect_zhetian')
// =========================================================================

export type SeaChapterId = 1 | 2 | 3 | 4 | 5 | 6;

export type SeaRouteLayer = 'prep' | 'shallow' | 'mid' | 'deep' | 'dam_frontier';

export type SeaRouteStatus =
  | 'unknown'
  | 'discovered'
  | 'explored'
  | 'stabilized'
  | 'high_risk';

export type SeaFragmentId =
  | 'frag_time_loop'
  | 'frag_floating_isles'
  | 'frag_withered_law'
  | 'frag_myriad_garden'
  | 'frag_mirror_ruins'
  | 'frag_oblivion_battlefield';

export type DarkErosionTier = 'stable' | 'mild' | 'moderate' | 'severe' | 'critical';

export type SeaStoryTag = '原著确认事件' | '游戏补充视角' | '游戏原创扩展';

export type DarkPurifyMethod =
  | 'purify_pill'
  | 'array_formation'
  | 'immortal_law'
  | 'life_resource'
  | 'burial_imprint'
  | 'safe_anchor'
  | 'harbor_npc';

export interface SeaVoyageBoatState {
  crafted: boolean;
  /** Strictly an exploration vessel facility, NOT a standard equipment-slot item */
  isEquipmentSlotItem: false;
  level: number; // 0..5
  stability: number; // 0..maxStability
  maxStability: number;
  spatialAdapt: number; // 0..100
  darkWard: number; // 0..100
  storageCap: number;
  arrayInscriptionLevel: number; // 0..5
  voyageRange: number; // 1..5 (prep=1, shallow=2, mid=3, deep=4, dam_frontier=5)
  recordedCoords: string[];
}

export interface SeaVoyagePrepOptions {
  useVoyageRation: boolean;
  usePurifyPill: boolean;
  useArrayStabilize: boolean;
  assistantId: 'none' | 'harbor_navigator' | 'meng_echo' | 'burial_guide';
}

export interface SeaRouteNodeDef {
  id: string;
  coordId: string;
  mapId: string;
  name: string;
  storyTag: SeaStoryTag;
  layer: SeaRouteLayer;
  worldType: 'harbor' | 'channel' | 'fragment' | 'guiding_palace' | 'dark_waters' | 'dam_frontier';
  fragmentId?: SeaFragmentId;
  environmentLaw: string;
  dangerLevel: number;
  requiredRealmIndex: number;
  requiredBoatRange: number;
  entryFrom: string[];
  exitsTo: string[];
  voyageStabilityCost: number;
  baseErosionGain: number;
  resourceIds: string[];
  historySnippet: string;
  defaultHighRisk?: boolean;
  modId: ModPackId;
}

export interface SeaVoyageEventDef {
  id: string;
  title: string;
  storyTag: SeaStoryTag;
  eventType:
    | 'spatial_turbulence'
    | 'time_tide'
    | 'sea_beast'
    | 'drifting_ruin'
    | 'world_entrance'
    | 'guiding_palace'
    | 'dark_aura'
    | 'ancient_relic';
  layer: SeaRouteLayer;
  narrative: string;
  stabilityDelta: number;
  erosionDelta: number;
  rewardMarks: number;
  rewardItemId: string;
  rewardItemCount: number;
  grantsClueNote: string;
  modId: ModPackId;
}

export interface WorldFragmentAnomalyDef {
  id: SeaFragmentId;
  mapId: string;
  name: string;
  storyTag: SeaStoryTag;
  themeTitle: string;
  anomalyRuleSummary: string;
  localScopeNote: string;
  affectedSystems: string[];
  styleAdaptationNotes: Record<CombatStyleId, string>;
  oldSystemSynergyHint: string;
  rewardItemId: string;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface GuidingPalaceDef {
  id: string;
  name: string;
  storyTag: SeaStoryTag;
  routeNodeId: string;
  initialCondition: 'damaged_array' | 'dark_tainted' | 'cracked_anchor' | 'deep_sealed';
  summary: string;
  historyRecord: string;
  requiredItems: { itemId: string; count: number }[];
  requiredMinSkillLevel: { skillId: SkillId; level: number };
  darkPurifyNeeded: boolean;
  stabilizesRouteIds: string[];
  grantsPlotFlag: string;
  rewardMarks: number;
  modId: ModPackId;
}

export interface DarkErosionResearchStageDef {
  stage: 1 | 2 | 3 | 4 | 5;
  id: string;
  title: string;
  summary: string;
  requiredItems: { itemId: string; count: number }[];
  requiredMinErosionExperienced: number;
  darkResistBonusPct: number;
  grantsDarkEmperorPower: false;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface SeaVoyagerArchiveDef {
  id: string;
  title: string;
  storyTag: SeaStoryTag;
  eraNote: string;
  summary: string;
  canonBoundaryNote: string;
  stages: {
    stage: 1 | 2 | 3;
    heading: string;
    recordText: string;
    grantsPlotFlag: string;
    rewardMarks: number;
    rewardXp: number;
  }[];
  modId: ModPackId;
}

export interface SeaSovereignBoundaryDef {
  id: 'v9_fallen_king_ruin' | 'v9_dam_footprints_echo' | 'v9_dark_origin_sealed_omen';
  sovereignLabel: string;
  storyTag: SeaStoryTag;
  locationMapId: string;
  badge: string;
  narrativeLines: string[];
  canonBoundaryNote: string;
  challengeable: false;
  attackable: false;
  farmable: false;
  showCombatPanel: false;
  dropsEmperorWeapon: false;
  revealsCorpseEmperorIdentity: false;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface SeaTrialDef {
  id: string;
  name: string;
  storyTag: SeaStoryTag;
  mapId: string;
  routeNodeId: string;
  category: 'sea_beast' | 'dark_creature' | 'king_ruin_guardian' | 'historical_projection';
  description: string;
  recommendedRealmIndex: number;
  recommendedPower: number;
  erosionRisk: number;
  favoredStyles: CombatStyleId[];
  rewards: {
    voyageMarks: number;
    cultivationXp: number;
    items: { itemId: string; count: number }[];
    plotFlag?: string;
  };
  modId: ModPackId;
}

export interface SeaShopItemDef {
  id: string;
  name: string;
  storyTag: SeaStoryTag;
  costMarks: number;
  maxPurchases?: number;
  description: string;
  rewardItemId?: string;
  rewardItemCount?: number;
  rewardTechniqueId?: string;
  rewardTitle?: string;
  isTopKingWeapon: false;
  isEmperorWeapon: false;
  modId: ModPackId;
}

export interface SeaChapterDef {
  chapter: SeaChapterId;
  title: string;
  subtitle: string;
  storyTag: SeaStoryTag;
  summary: string;
  narrativeText: string;
  unlocksRouteIds: string[];
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface SeaRouteRuntimeEntry {
  status: SeaRouteStatus;
  discoveredAt: number | null;
  exploredCount: number;
  anchorStabilized: boolean;
}

export interface SeaFragmentRuntimeState {
  timeLoopEra: 'ancient' | 'fracture' | 'ruin';
  timeLoopVisitedEras: ('ancient' | 'fracture' | 'ruin')[];
  floatingAnchorsCalibrated: number; // 0..3
  witheredLawStyleAdapted: CombatStyleId | null;
  myriadGardenPhase: 'sprout' | 'bloom' | 'wither';
  myriadGardenHarvestedPhases: ('sprout' | 'bloom' | 'wither')[];
  mirrorRealmFlipped: boolean;
  mirrorClueFound: boolean;
  mirrorSealOpened: boolean;
  oblivionEchoesSurveyed: number; // 0..3
  completedFragments: SeaFragmentId[];
}

export interface SeaOfRealmsState {
  enteredAt: number | null;
  currentChapter: SeaChapterId;
  completedChapters: SeaChapterId[];
  currentRouteNodeId: string;
  voyageMarks: number;
  boat: SeaVoyageBoatState;
  routes: Record<string, SeaRouteRuntimeEntry>;
  triggeredEventIds: string[];
  fragmentState: SeaFragmentRuntimeState;
  repairedPalaces: string[];
  darkErosion: number; // 0..100
  maxErosionExperienced: number;
  darkResearchStage: number; // 0..5
  totalSafeRetreats: number;
  damOverlookSurveyed: boolean;
  damStormTelemetryStage: number; // 0..3
  damFarSideCoordsFound: boolean;
  // Hard seal invariants for Volume 9
  damFarSideSealed: true;
  ultimateAncientLandSealed: true;
  aboveHeavensSealed: true;
  corpseEmperorIdentityLocked: true;
  observedBoundaries: string[];
  archiveStages: Record<string, number>;
  clearedTrials: Record<string, number>;
  purchasedShopCounts: Record<string, number>;
  voyageLogs: { id: string; tag: 'voyage' | 'fragment' | 'palace' | 'erosion' | 'dam'; text: string; timestamp: number }[];
  lastActionNote?: string;
}

// =========================================================================
// Stage 14 (Volume 10): 《堤坝彼岸·终极古地》 — Dam Crossing (7 Steps),
// Ancient Corpse Belt, Dark Land, Deep Guiding Palaces, Ultimate Ancient Land,
// Yuanshi Zhenjie Ultimate Clues, Dark Origin Research, Corpse Emperor Reveal
// (Non-Challengeable!), Immortal Emperor Historical Echo & Above Heavens Seal
// (100% Mod-Scoped: modId: 'perfect_zhetian')
// =========================================================================

export type Vol10ChapterId = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export type Vol10StoryTag = '原著确认事件' | '游戏补充视角' | '游戏原创扩展';

export type DarkOriginBranchId =
  | 'matter_structure'
  | 'dark_law'
  | 'erosion_source'
  | 'soul_interference'
  | 'emperor_law_trace'
  | 'dark_barrier';

export interface Vol10ChapterDef {
  chapter: Vol10ChapterId;
  title: string;
  subtitle: string;
  storyTag: Vol10StoryTag;
  summary: string;
  narrativeText: string;
  unlocksMaps: string[];
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface DamCrossingStepDef {
  step: 1 | 2 | 3 | 4 | 5 | 6 | 7;
  id: string;
  title: string;
  summary: string;
  narrativeText: string;
  recommendedSkillId: SkillId;
  recommendedSkillLevel: number;
  optionalBoostItemId: string;
  erosionPressure: number;
  stabilityWear: number;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface AncientCorpseSiteDef {
  id: string;
  mapId: string;
  name: string;
  storyTag: Vol10StoryTag;
  /** Unidentified ancient sovereigns stay strictly labeled as 未知强者 */
  recordedIdentityLabel: string;
  eraNote: string;
  summary: string;
  weaponFragmentNote: string;
  grantsCompleteKingWeapon: false;
  rewardItemId: string;
  rewardItemCount: number;
  rewardSeals: number;
  erosionRisk: number;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface DarkLandZoneRuleDef {
  id: string;
  mapId: string;
  name: string;
  storyTag: Vol10StoryTag;
  darkDensityLabel: string;
  darkDensityLevel: 1 | 2 | 3 | 4 | 5 | 6;
  baseErosionGain: number;
  arrayStabilizable: boolean;
  environmentRuleSummary: string;
  specialDiscoverySummary: string;
  rewardItemId: string;
  rewardSeals: number;
  /** Anti-infinite-erosion-farm cap per zone survey cycle */
  maxRewardedSurveysPerCycle: number;
  modId: ModPackId;
}

export interface DeepGuidingPalaceDef {
  id: string;
  tier: 'outer' | 'middle' | 'deep' | 'terminus';
  tierLabel: string;
  name: string;
  storyTag: Vol10StoryTag;
  hazardType: 'spatial_shift' | 'time_anomaly' | 'memory_interference' | 'dark_taint';
  hazardLabel: string;
  hazardCounterNote: string;
  prereqPalaceId?: string;
  requiredItems: { itemId: string; count: number }[];
  requiredSkill: { skillId: SkillId; level: number };
  /** Guaranteed NEVER to randomly teleport player to an unreturnable map */
  preventsUnreturnableTeleport: true;
  unlocksMaps: string[];
  grantsPlotFlag: string;
  rewardSeals: number;
  modId: ModPackId;
}

export interface UltimateLandLayerDef {
  layer: 1 | 2 | 3 | 4 | 5;
  id: string;
  name: string;
  mapId: string;
  storyTag: Vol10StoryTag;
  ordinaryIdleGrindingAllowed: boolean;
  summary: string;
  narrativeText: string;
  requiredPalacesMin: number;
  requiredDarkOriginTotalMin: number;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface YuanshiUltimateStageDef {
  stage: 1 | 2 | 3 | 4 | 5;
  id: string;
  title: string;
  summary: string;
  narrativeText: string;
  requiredItems: { itemId: string; count: number }[];
  passiveComprehensionBonusPct: number;
  /** Strictly preserves 491 talents as permanent passive */
  addsActiveSkillToBar: false;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface DarkOriginBranchDef {
  id: DarkOriginBranchId;
  name: string;
  summary: string;
  maxLevel: number; // 3
  requiredItemId: string;
  requiredItemCountPerLevel: number;
  darkResistBonusPerLevel: number;
  soulStabilityBonusPerLevel: number;
  /** Strictly false: NEVER grants Immortal Emperor power directly */
  grantsEmperorPower: false;
  modId: ModPackId;
}

export interface CorpseEmperorRevealStageDef {
  stage: 1 | 2 | 3 | 4 | 5 | 6;
  id: string;
  displayLabel: string;
  identityRevealed: boolean;
  summary: string;
  narrativeText: string;
  requiredLayerMin: number;
  requiredDarkOriginTotalMin: number;
  /** Hard canon locks on Corpse Emperor true form */
  challengeable: false;
  attackable: false;
  farmable: false;
  showCombatPanel: false;
  dropsEmperorArtifact: false;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface DarkQuasiEmperorArchiveDef {
  id: string;
  maskedTitle: string;
  storyTag: Vol10StoryTag;
  /** Locked figures remain strictly masked as 未知准仙帝级存在 */
  identityLocked: boolean;
  canonProtectionNote: string;
  summary: string;
  stages: {
    stage: 1 | 2 | 3;
    heading: string;
    recordText: string;
    grantsPlotFlag: string;
    rewardSeals: number;
    rewardXp: number;
  }[];
  modId: ModPackId;
}

export interface ImmortalEmperorEchoDef {
  id: string;
  title: string;
  storyTag: Vol10StoryTag;
  themeLabel: string;
  summary: string;
  narrativeLines: string[];
  playerRoleNote: string;
  /** Strictly non-combat historical event; NEVER replaces Shi Hao */
  isCombatBossFight: false;
  replacesShiHaoFinalBattle: false;
  requiredLayerMin: number;
  rewardSeals: number;
  rewardXp: number;
  grantsPlotFlag: string;
  modId: ModPackId;
}

export interface Vol10TrialDef {
  id: string;
  name: string;
  storyTag: Vol10StoryTag;
  mapId: string;
  description: string;
  recommendedRealmIndex: number;
  recommendedPower: number;
  erosionRisk: number;
  favoredStyles: CombatStyleId[];
  rewards: {
    ancientSeals: number;
    cultivationXp: number;
    items: { itemId: string; count: number }[];
    plotFlag?: string;
  };
  modId: ModPackId;
}

export interface Vol10ShopItemDef {
  id: string;
  name: string;
  storyTag: Vol10StoryTag;
  costSeals: number;
  maxPurchases?: number;
  description: string;
  rewardItemId?: string;
  rewardItemCount?: number;
  rewardTechniqueId?: string;
  rewardTitle?: string;
  isImmortalEmperorArtifact: false;
  isTopKingWeapon: false;
  modId: ModPackId;
}

export interface UltimateAncientLandState {
  enteredAt: number | null;
  currentChapter: Vol10ChapterId;
  completedChapters: Vol10ChapterId[];
  /** Ancient Seals (古地印记) currency for Volume 10 */
  ancientSeals: number;
  /** 0..7 Dam Crossing interactive steps completed */
  damCrossingStep: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
  damCrossingFailures: number;
  damBeyondAnchorStabilized: boolean;
  roundTripsCompleted: number;
  /** Investigated Ancient Corpse & Weapon Remnant sites */
  investigatedCorpseSites: string[];
  recoveredWeaponFragments: number;
  /** Dark Land zone survey counts (anti-infinite-erosion-farm bounded) */
  darkLandZoneSurveys: Record<string, number>;
  lastDarkSurveyResetAt?: number;
  stabilizedDarkZones: string[];
  /** Repaired Deep Guiding Palaces (outer/middle/deep/terminus) */
  repairedDeepPalaces: string[];
  /** 0..5 Ultimate Ancient Land layer progress */
  ultimateLandLayer: 0 | 1 | 2 | 3 | 4 | 5;
  /** 0..5 Yuanshi Zhenjie Ultimate Clue Study progress */
  yuanshiUltimateStage: 0 | 1 | 2 | 3 | 4 | 5;
  /** 6 High-Tier Dark Origin Research branches (each 0..3) */
  darkOriginBranches: Record<DarkOriginBranchId, number>;
  /** 0..6 Progressive Corpse Emperor Identity Reveal (stage >= 5 reveals identity; NEVER challengeable!) */
  corpseEmperorRevealStage: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Triggered IMMORTAL_EMPEROR_HISTORICAL_ECHO event IDs */
  triggeredEmperorEchoIds: string[];
  /** Locked Quasi-Emperor / Canon character archive progress */
  quasiArchiveStages: Record<string, number>;
  /** Above Heavens channel overlook state (strictly SEALED in Volume 10!) */
  aboveHeavensChannelObserved: boolean;
  aboveHeavensCoordsFound: boolean;
  /** Hard seal invariants for Volume 10 */
  aboveHeavensSealed: true;
  corpseEmperorTrueFormChallengeable: false;
  ultimateCoreDeepSealed: true;
  playerReplacesShiHaoFinalBattle: false;
  clearedTrials: Record<string, number>;
  purchasedShopCounts: Record<string, number>;
  chronicleLogs: { id: string; tag: 'dam' | 'corpse' | 'dark_land' | 'palace' | 'ual' | 'echo'; text: string; timestamp: number }[];
  lastActionNote?: string;
}

export type ModRealmFreezeStatus = 'unfrozen' | 'frozen_enabled' | 'frozen_disabled';

export interface ModRealmFreezeRecord {
  status: ModRealmFreezeStatus;
  frozenAtRealmIndex?: number;
  frozenAtTimestamp?: number;
}

export interface ModInstallRecord {
  enabled: boolean;
  version: string;
  schemaVersion?: number;
  lastToggledAt?: number;
  realmFreeze?: ModRealmFreezeRecord;
}

export interface ModConfigState {
  installedMods: Record<ModPackId, ModInstallRecord>;
}

export type V11CorruptionTierId = 'clear' | 'mild' | 'tainted' | 'deep' | 'imbalanced';

export type V11SourceRefinementId =
  | 'dao_heart_tempering'
  | 'source_vein_forging'
  | 'weird_bane_comprehension'
  | 'origin_barrier_array'
  | 'seal_inscription_mastery';

export type V11PurifyMethodId =
  | 'sanctuary_meditation'
  | 'source_dew_elixir'
  | 'seal_lantern_ritual';

export interface AboveHeavensLogEntry {
  id: string;
  timestamp: number;
  category: 'portal' | 'corruption' | 'refinement' | 'purification' | 'node' | 'seal' | 'combat';
  message: string;
}

export interface XiHistoricalClueRevision {
  stageCode: string;
  note: string;
  confidence: string;
  source?: string;
  recordedAt: number;
}

export type XiAnomalyType = 'environment' | 'spatial' | 'historical' | 'biological' | 'causal' | 'sealing';
export type XiAnomalyStrategy = 'purify' | 'seal' | 'suppress' | 'study' | 'bypass';

export interface XiAnomalyObservationRecord {
  anomalyId: string;
  anomalyType: XiAnomalyType;
  mapId: string;
  tierReached: 1 | 2 | 3;
  handlingStrategy?: XiAnomalyStrategy;
  routeMode?: 'm04_field' | 'm02_remote' | 'm14_archive' | 'm14_mirror_ridge';
  updatedAt: number;
}

export interface XiFacilityRestorationEntry {
  facilityId: string;
  mapId: string;
  stage: number;
  maxStage: number;
  restoredAt?: number;
}

export type XiCivilizationKey = 'forging' | 'formation' | 'cultivation' | 'life' | 'observation';

export interface XiCivilizationProgressEntry {
  indexUnlocked: boolean;
  researchPoints: number;
  discoveredNodeIds: string[];
}

export type XiRelicCategory = 'ancient' | 'treasure' | 'divine';

export interface XiEraRelicRecord {
  itemId: string;
  code: string;
  category: XiRelicCategory;
  acquiredAt: number;
  sourceId: string;
}

export interface XiCrossMapChainRecord {
  chainId: string;
  completedStations: string[];
  firstCompletedAt?: number;
  repeatClears: number;
}

export interface AboveHeavensState {
  enteredAt: number | null;
  currentChapter: number;
  completedChapters: number[];
  /** Independent Volume 11 corruption meter (0..100, critical safe retreat at 80) */
  v11Corruption: number;
  v11CorruptionSafeRetreats: number;
  lastCorruptionSettledAt: number | null;
  /** Source refinement path levels (5 paths, each 0..10) */
  v11SourceRefinement: Record<V11SourceRefinementId, number>;
  /** Region purification progress per V11 mapId (0..100) */
  v11RegionPurification: Record<string, number>;
  /** Discovered Volume 11 source anomaly / lore nodes */
  v11DiscoveredSourceNodes: string[];
  /** Completed local seal stages (1..5, culminating in sealing 源头映照之灵) */
  v11CompletedSealStages: number[];
  /** Dedicated V11 currency earned via purification, nodes & V11 combat */
  v11SourceEssence: number;
  v11PurchasedShopCounts: Record<string, number>;
  v11ClearedHiddenGap: boolean;
  /** Recorded Stage XI-12 key event IDs (XI-E01..XI-E16) */
  xiKeyEvents?: string[];
  /** Append-only historical clue revision layers (never deletes original evidence) */
  xiClueRevisions?: Record<string, XiHistoricalClueRevision[]>;
  /** Verified cross-map clue comparisons & synthesis records */
  xiVerifiedClueCompares?: string[];
  /** Multi-layer anomaly observation & strategy records (isolated from offline corruption timers) */
  xiAnomalyRecords?: Record<string, XiAnomalyObservationRecord>;
  /** Independent ancient facility restoration progress (separate from v11RegionPurification) */
  xiFacilityRestorations?: Record<string, XiFacilityRestorationEntry>;
  /** Independent five-civilization parallel research indices (non-mutually-exclusive, non-blocking) */
  xiCivilizationProgress?: Record<XiCivilizationKey, XiCivilizationProgressEntry>;
  /** Whether read-only peripheral observation on XI-M17 was logged (never opens core) */
  observedM17Peripheral?: boolean;
  /** Four independent traceable Ch5 endgame prerequisite completion flags */
  xiEndgamePrerequisites?: {
    historyTotalReview: boolean;
    crossRegionAnomalyComparison: boolean;
    ancientObservationSystemRestored: boolean;
    sourceInvestigationConclusion: boolean;
  };
  /** Whether boss_xi_plateau_nameless_projection has been defeated cleanly online */
  xiNamelessProjectionDefeated?: boolean;
  /** Single-time idempotent coordinate manifestation record for XI-E16 */
  xiCoordinateManifestation?: {
    resultId: 'result_xi_e16_weird_plateau_coordinates';
    manifestedAt: number;
    questId: 'q_v11_ch5_08_source_coordinates';
    nodeId: 'node_xi_m16_manifest_plateau_coords';
    projectionDefeated: true;
  };
  /** Decoupled permanent archive of acquired 54 Volume 11 Era Relics (never removed on inventory/sort/migration) */
  xiEraRelics?: Record<string, XiEraRelicRecord>;
  /** Data-driven tracking of 8 cross-map exploration chains (XI-X01..XI-X08) */
  xiCrossMapChains?: Record<string, XiCrossMapChainRecord>;
  /** Mod-isolated Volume 11 collection achievements (zero leak into vanilla state.achievements) */
  xiCollectionAchievements?: string[];
  /** Mod-isolated completed valid normal exploration rounds per V11 mapId (e.g., M14 rounds for XI-S23) */
  xiNormalExplorationRounds?: Record<string, number>;
  /** Fixed snapshot bonuses (+1% of current ATK/DEF/MaxHP on claim) from V11 non-repeatable exploration rewards */
  xiExploreStatBonuses?: {
    atk: number;
    def: number;
    maxHp: number;
  };
  /** Canon boundary invariant: V11 only performs local sealing; never challenges/kills/rewrites canon ultimate true bodies */
  canonUltimateTrueBodiesUntouched: true;
  lastActionNote: string;
  logs: AboveHeavensLogEntry[];
}

/** 0 = 仙帝境 (base R29), 1..9 = 半步祭道一重..九重, 10 = 祭道境 (breakthrough criteria remain configurable/unfrozen) */
export type Volume12R29InternalTier = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

/** 仙帝 R29.0 内部沉淀子阶段（不突破 30 境上限，映射至半步祭道一重前置） */
export type Volume12XiandiInternalSubStage = 'entry' | 'refined' | 'peak';

/** 祭道境三阶段细分（初成、稳固、深耕，严禁合并为单一普通阶段） */
export type Volume12JidaoSubStage = 'none' | 'initial' | 'steady' | 'deep';

export type Volume12R29PhaseCategory = 'xiandi_internal' | 'half_step_jidao' | 'jidao';

/** 权威结构化 R29 内部阶段标识（单向递增，禁止仅凭展示文案判定真实突破） */
export type Volume12R29StageId =
  | 'r29_xiandi_internal'
  | 'r29_half_jidao_1'
  | 'r29_half_jidao_2'
  | 'r29_half_jidao_3'
  | 'r29_half_jidao_4'
  | 'r29_half_jidao_5'
  | 'r29_half_jidao_6'
  | 'r29_half_jidao_7'
  | 'r29_half_jidao_8'
  | 'r29_half_jidao_9'
  | 'r29_jidao_initial'
  | 'r29_jidao_steady'
  | 'r29_jidao_deep';

/** 第十二卷 P0–P10 权威等级（严格可校验枚举） */
export type Volume12AuthorityLevel =
  | 'P0'
  | 'P1'
  | 'P2'
  | 'P3'
  | 'P4'
  | 'P5'
  | 'P6'
  | 'P7'
  | 'P8'
  | 'P9'
  | 'P10';

/** 第十二卷受 P0–P10 权限保护的核心操作域 */
export type Volume12AuthorityOperationDomain =
  | 'map_travel'
  | 'r29_breakthrough'
  | 'research_action'
  | 'exploration_node'
  | 'puzzle'
  | 'quest'
  | 'boss_combat'
  | 'altar_final'
  | 'equipment_strengthening';

export interface Volume12AuthorityTransitionRecord {
  from: Volume12AuthorityLevel;
  to: Volume12AuthorityLevel;
  timestamp: number;
  kind: 'advance' | 'fail_closed_reconcile';
  reason: string;
}

export type Volume12ResearchTrackKey = 'consciousness' | 'primordial' | 'revival';

/** 三条原初研究数值进度（各自严格限制在 0..100） */
export interface Volume12ResearchProgress {
  consciousnessPct: number;
  primordialPct: number;
  revivalPct: number;
  /** 破入祭道境时保留的研究最低下限快照（如 >=75%），严禁自动补满 100% */
  lockedBeforeJidaoPctFloor?: number;
}

/** V11 既有加成在 R29.0 仙帝裸面板的固定绝对值快照兼容结构（Batch 2 接入数值管线，严禁参与 M_realm/M_gear/M_sys 复利） */
export interface Volume12V11BaselineSnapshot {
  capturedAtR29Tier0: boolean;
  fixedAtkDelta: number;
  fixedDefDelta: number;
  fixedMaxHpDelta: number;
  source: 'r29_bare_panel_anchor';
}

export type Volume12ChapterKey =
  | 'soul_river'
  | 'emperor_tomb'
  | 'four_poles'
  | 'plateau_periphery'
  | 'plateau_buffer'
  | 'plateau_core'
  | 'dark_altar'
  | 'ancient_netherworld';

export type Volume12EndingType =
  | 'none'
  | 'seal_darkness'
  | 'shatter_origin'
  | 'fall_ominous'
  | 'corruption_ending';

export type Volume12BadEndingEvidenceKind =
  | 'online_corruption_100'
  | 'legacy_fall_ominous_migrated'
  | 'legacy_corruption_100_normalized';

export type Volume12LegacyFallOminousSource =
  | 'dual_fall_ominous_markers'
  | 'flag_v12_ending_fall_ominous'
  | 'ending_reached_fall_ominous'
  | 'ending_history_fall_ominous'
  | '3a3_2_r1_legacy_triad';

export type Volume12LegacyOriginMarker =
  | 'flag_v12_ending_fall_ominous'
  | 'ending_reached_fall_ominous'
  | 'ending_history_fall_ominous'
  | 'legacy_3a3_2_r1_bad_ending'
  | 'v12Corruption>=95'
  | 'endingLocked'
  | 'endingReached'
  | 'flag_v12_ending_corruption';

export interface Volume12LegacyMigrationProvenance {
  sourceType: Volume12LegacyFallOminousSource;
  /** 仅当存在真实可恢复的历史实测侵蚀值 (0..100) 时记录；绝不人为伪造 95 或填充推测值 */
  historicalCorruptionAtMigration?: number;
  /** 迁移时确实观察到的原始遗留来源标记列表（绝不伪造写入迁移产物） */
  preservedOriginMarkers: readonly Volume12LegacyOriginMarker[];
  migratedAt: number;
}

export interface Volume12BadEndingEvidence {
  kind: Volume12BadEndingEvidenceKind;
  /** online_corruption_100 / legacy_corruption_100_normalized 必为 100；legacy_fall_ominous_migrated 为实测值 (0..100) */
  corruptionAtTrigger: number;
  triggerMapId: string | null;
  triggeredAt: number;
  reason: string;
  /** 仅 kind === 'legacy_fall_ominous_migrated' 时必填且受严格校验 */
  legacyMigrationProvenance?: Volume12LegacyMigrationProvenance;
}

export interface Volume12AltarFinalBattleState {
  /** Only true after player explicitly triggers final altar combat in XII-24; entering XII-22 NEVER auto-locks */
  active: boolean;
  route: 'force' | 'sages' | null;
  /** Four primordial source nodes in XII-24 (destroyed = false) */
  nodesRemaining: [boolean, boolean, boolean, boolean];
  nodeHp: [number, number, number, number];
  /** Active source-break window duration in seconds (0 = shielded 99.9%) */
  sourceBreakWindowSec: number;
  interferenceBlocked: boolean;
  ancestorsTerminated: boolean;
  retreatCount: number;
  triggeredAt: number | null;
  previousSafeReturnMapId?: string;
  /** Batch 1 groundwork: XII-24 final combat ancestor defeat & interactive actor flags (enforced in Batch 4) */
  tenAncestorsDefeatedInFinal?: boolean;
  playerDeliveredFinalShatter?: boolean;
  /** Batch 4-B: XII-24 source-break window extension & sage reopen guards */
  nodeWindowExtended?: [boolean, boolean, boolean, boolean];
  sageReopenUsedCount?: number;
  sageReopenEventIds?: string[];
  windowReopenCooldownSec?: number;
  windowLastTickAt?: number | null;
  windowCloseCounterCount?: number;
}

export interface Volume12AncestorRecord {
  suppressedCount: number;
  /** IMPL-C: 真实合法复生观察次数（仅由复生周期到期协调增加；首杀/重复击败不增加） */
  revivalObservedCount: number;
  permanentlyTerminated: boolean;
  /** IMPL-C: 2 = 新生命周期语义；缺失/1 = 旧档语义（旧 revivalObservedCount 迁移为 legacyRevivalObservedCount） */
  lifecycleVersion?: number;
  legacyRevivalObservedCount?: number;
  /** IMPL-C: 旧档迁移基线（旧压制周期不产生新的观察事件） */
  baselineSuppressedCount?: number;
  revivalObservedCycle?: number;
  lastSuppressionAt?: number;
  lastObservedRespawnKey?: number;
  permanentlyTerminatedAt?: number;
}

export interface Volume12AncestorRevivalEvent {
  eventId: string;
  ancestorId: string;
  cycle: number;
  timestamp: number;
  source: 'runtime_reconcile';
}

export interface Volume12DaoTraceOverflowRecord {
  sourceId: string;
  overflowAmount: number;
  recordedAt: number;
  settledVia: 'online' | 'offline';
}

export interface Volume12State {
  xiiRelics?: Record<string, {
    itemId: string; code: string; channel: 'soul_river' | 'emperor_tomb' | 'four_poles';
    acquiredAt: number; sourceId: string;
  }>;
  xiiCollectionAchievements?: Record<string, { unlockedAt: number; rewarded: boolean }>;
  enteredAt: number | null;
  /** R29 internal stage skeleton: 0 = 仙帝境, 1..9 = 半步祭道一重..九重, 10 = 祭道境 */
  r29InternalTier: Volume12R29InternalTier;
  /** Batch 1: 权威结构化 R29 内部阶段 ID（不改变 realmIndex === 29） */
  r29StageId?: Volume12R29StageId;
  /** Batch 1: R29.0 仙帝内部沉淀子阶 */
  xiandiInternalSubStage?: Volume12XiandiInternalSubStage;
  /** Batch 1: 祭道三阶段细分（初成/稳固/深耕；r29InternalTier < 10 时恒为 'none'） */
  jidaoSubStage?: Volume12JidaoSubStage;
  /** Batch 1: 道痕感悟值（严格 0..150） */
  daoTraceInsight?: number;
  /** Batch 1: 已记录道痕采集来源 ID（去重防重复刷取） */
  daoTraceSourcesRecorded?: string[];
  /** Batch4-D-A: 道痕 150 封顶后单向溢出余痕幂等账本（不追溯补发、不反兑道痕） */
  daoTraceOverflowSourcesRecorded?: Volume12DaoTraceOverflowRecord[];
  /** Batch 1: P0–P10 权威等级 */
  authorityLevel?: Volume12AuthorityLevel;
  /** Batch 3A2: P0–P10 单向权限跃迁与 Fail-Closed 收敛审计记录 */
  authorityHistory?: Volume12AuthorityTransitionRecord[];
  /** Batch 1: 三条原初研究数值进度条（各自 0..100） */
  researchProgress?: Volume12ResearchProgress;
  /** Batch 3A1: 已记录的自然研究产出源 ID（去重防重复发放） */
  researchSourcesRecorded?: string[];
  /** Batch 3A1: 主动耗材研究动作执行次数记录（防超限与防重复扣除） */
  researchActionCounts?: Record<string, number>;
  /** All 3 main channels required before opening XII-10 */
  completedChannels: {
    soulRiver: boolean;
    emperorTomb: boolean;
    fourPoles: boolean;
  };
  /** Independent Volume 12 corruption meter (0..100; offline hard cap 60; online bad ending === 100) */
  v12Corruption: number;
  v12CorruptionLastSettledAt: number | null;
  /** 3A4-2-A: 最近一次 V12 侵蚀水位线来源诊断标记（不参与侵蚀计算与终局判定） */
  v12CorruptionLastSettledSource?: 'online' | 'offline' | null;
  /** Primordial matter L1..L4 & ending research state */
  primordialResearch: {
    l1Fragments: number;
    l2HighDensitySamples: number;
    plateauConsciousnessStudied: boolean;
    revivalMechanismCracked: boolean;
    altarNodesLocated: boolean;
    consciousnessInterferenceBlocked: boolean;
    netherworldEvidenceFound: boolean;
    studiedNodes: string[];
  };
  anlanState: {
    xiandiDefeated: boolean;
    enteredMist: boolean;
    jidaoDefeated: boolean;
    darkMarkObtained: boolean;
    altarProtectorCleared: boolean;
  };
  tenFiendsDefeated: string[];
  ancestorsTracker: Record<string, Volume12AncestorRecord>;
  /** IMPL-C: 合法复生重新出现事件（每压制周期最多一次；由 reconcileV12AncestorRevival 写入） */
  v12AncestorRevivalEvents?: Volume12AncestorRevivalEvent[];
  altarFinalBattle: Volume12AltarFinalBattleState;
  endingReached: Volume12EndingType;
  /** Batch 1 groundwork: 结局演进历史与终局锁（seal_darkness -> shatter_origin 单向可升级，真/坏结局不可逆） */
  endingHistory?: Volume12EndingType[];
  endingLocked?: boolean;
  badEndingLockedReason?: string | null;
  /** 3A4-1: 结构化坏结局权威锁定凭证（在线 100 / 历史 100 归一化 / legacy 迁移） */
  badEndingEvidence?: Volume12BadEndingEvidence | null;
  /** 3A4-1: 当存档证据存在矛盾或不可验证时的只读隔离原因（仅运行时/隔离保护） */
  authorityConflictReason?: string | null;
  /** True Ending grants challenge prerequisite for 【祭道之上·三世铜棺之主】 without auto-breaking or auto-clearing */
  copperCoffinLordPrereqUnlocked: boolean;
  /** Batch 1 groundwork: 铜棺之主挑战前置模式（与 BEYOND_JIDAO_TIER 呈 OR 关系，Batch 4 接入） */
  copperCoffinLordUnlockMode?: 'or_beyond_jidao_or_v12_true_ending';
  /** Batch 1 groundwork: V11 既有加成在 R29.0 的固定绝对值快照兼容容器（Batch 2 接入，绝不参与复利） */
  v11BaselineSnapshot?: Volume12V11BaselineSnapshot | null;
  /** Batch 1 groundwork: V12 独立 Boss 分类统计（与旧 JIDAO_TIER 隔离，Batch 3 接入） */
  v12BossCategoryKills?: Partial<Record<Volume12BossCategory, number>>;
  sageMarks: string[];
  exploredMapIds: string[];
  v12ExploreStatBonuses: {
    atk: number;
    def: number;
    maxHp: number;
  };
  v12Achievements: string[];
  /** Batch4-C: 高原核心三层探索纵深与可追溯证据记录 */
  coreProgression?: Volume12CoreProgressionState;
  /** Batch4-C: 古地府 XII-H04 暗线推进阶段与回流主线实证 */
  netherworldDarkLine?: Volume12NetherworldDarkLineState;
  /** Batch4-D-B: 道痕印刻共鸣三槽当前装配状态（仅保存当前装配 ID，解锁状态由权威进度实时派生） */
  resonance?: Volume12ResonanceState;
  /** Batch4-D-D: 玄渊析矿印确定性余数计数器（严格整数 0..4，满 5 进 1 发放合法副产） */
  v12GatherResonanceProgress?: number;
  /** Batch4-D-D-FIX-02: 已结算采集副产凭证与离线批次防重放流水 ID 列表 */
  v12GatherResonanceSettledIds?: string[];
  /** Batch4-D-D-FIX-02: 采集副产完成凭证单调递增序列号 */
  v12GatherResonanceNextSeq?: number;
  /** Batch4-D-D-FIX-03: 已消费采集副产凭证最高序号底线（200条淘汰后仍永久防重放） */
  v12GatherResonanceLastSettledSeq?: number;
  /** Batch4-D-D-FIX-03: 已结算采集副产最高时间戳水位线（200条淘汰后仍阻止旧离线窗口重放） */
  v12GatherResonanceLastSettledAt?: number;
  /** Batch4-D-D-FIX-04: 在线 V12 采集真实时钟水位线（wall_clock 模式阻止同一时间戳重复推进） */
  v12GatherOnlineLastTickAt?: number;
  /** Batch4-D-E: V12 采集次数、主产物、共鸣副产物与稀有掉落只读账本（由引擎/离线结算内部写入） */
  v12GatherLedger?: V12GatherLedgerState;
  /** CONTENT-03 IMPL-0 groundwork state (all optional, Schema 9 preserved) */
  c03CompletedNodes?: string[];
  c03SideQuests?: Record<string, Volume12C03SideQuestEntry>;
  c03HiddenEventsCompleted?: string[];
  c03PuzzleProgress?: Record<string, Volume12C03PuzzleProgressEntry>;
  c03RepeatCooldowns?: Record<string, number>;
  c03PrepFlags?: string[];
  /** Formal R1 calm breath cooldown ready-at timestamp (ms); disabled in IMPL-0 until IMPL-C */
  calmBreathReadyAtMs?: number | null;
  c03Relics?: Record<string, Volume12C03RelicRecord>;
  c03CollectionAchievements?: Record<string, Volume12C03CollectionAchievementRecord>;
  c03SettledSources?: Record<string, Volume12C03SettledSourceRecord>;
  /** CONTENT-04 IMPL-A groundwork & core five-map state (all optional, Schema 9 preserved) */
  c04CompletedNodes?: string[];
  c04SideQuests?: Record<string, Volume12C04SideQuestEntry>;
  c04HiddenEventsCompleted?: string[];
  c04PuzzleProgress?: Record<string, Volume12C04PuzzleProgressEntry>;
  c04RepeatCooldowns?: Record<string, number>;
  c04PrepFlags?: string[];
  c04ChapterChallenges?: Record<string, Volume12C04ChapterChallengeEntry>;
  c04Relics?: Record<string, Volume12C04RelicRecord>;
  c04CollectionAchievements?: Record<string, Volume12C04CollectionAchievementRecord>;
  c04SettledSources?: Record<string, Volume12C04SettledSourceRecord>;
  /** CONTENT-05 IMPL-A: frozen terminal exploration / pending attribute entitlements / world-seal proof */
  c05?: Volume12C05State;
  /** CONTENT-05 IMPL-E: 本源塑道永久属性成长账本（1点=10内部单位，独立于普通属性点与探索属性） */
  c05AttributeGrowth?: Volume12C05AttributeGrowthState;
  /** CONTENT-06 IMPL-0: 祭道终极篇·诸世长生 最小存档命名空间（Schema 9 兼容，不新增第二套本源余额或境界权威） */
  c06?: Volume12C06State;
  /** CONTENT-05 IMPL-A2: 祭道炼器·本源淬炼 操作幂等记录（强化等级本身存于 InventoryItem.enhanceLevel） */
  strengthening?: Volume12StrengtheningState;
  canonBeyondJidaoAutoBreakBlocked: true;
  lastActionNote: string;
  logs: { id: string; timestamp: number; message: string }[];
}

export type Volume12C03ActivationStage = 'LEGACY_ACTIVE' | 'IMPL-0' | 'IMPL-A' | 'IMPL-B' | 'IMPL-C';

export type Volume12C06ConfigVersion = 'v12.c06.frozen.1.0.0';

export type Volume12C06MapCode =
  | 'EX-01'
  | 'EX-02'
  | 'EX-03'
  | 'EX-04'
  | 'EX-05'
  | 'EX-06'
  | 'EX-07'
  | 'EX-08'
  | 'EX-B01';

export type Volume12C06MapId =
  | 'map_v12_c06_ex01_ember_plains'
  | 'map_v12_c06_ex02_ruined_realms_sea'
  | 'map_v12_c06_ex03_primordial_abyss'
  | 'map_v12_c06_ex04_myriad_annihilation_sky'
  | 'map_v12_c06_ex05_wan_dao_origin_hall'
  | 'map_v12_c06_ex06_past_burial_river'
  | 'map_v12_c06_ex07_present_heavens_silence'
  | 'map_v12_c06_ex08_future_originless_shore'
  | 'map_v12_c06_exb01_copper_coffin_arena';

export type Volume12C06PurificationZoneId = 'EX-01' | 'EX-02' | 'EX-03' | 'EX-04';

export type Volume12C06CopperCoffinTier = 1 | 2 | 3 | 4;

export type Volume12C06BeyondPillId =
  | 'pill_beyond_atk'
  | 'pill_beyond_def'
  | 'pill_beyond_hp'
  | 'pill_beyond_qi'
  | 'pill_beyond_critdmg'
  | 'pill_beyond_hit'
  | 'pill_beyond_dodge';

export type Volume12C06ModuleKey =
  | 'foundationAndSave'
  | 'mapAndStory'
  | 'purificationIdle'
  | 'purificationBattle'
  | 'regionBoss'
  | 'materialExchange'
  | 'threeEraInvestigation'
  | 'copperCoffinChallenge'
  | 'terminalEquipment'
  | 'beyondPillCap'
  | 'achievementBackfill'
  | 'ui';

export interface Volume12C06ZoneAuthEntry {
  zoneAccess: boolean;
  zoneCombat: boolean;
  purificationIdleCert: boolean;
  bossDefeatedRecord: boolean;
}

export type Volume12C06ZoneAuthMap = Record<Volume12C06PurificationZoneId, Volume12C06ZoneAuthEntry>;

export type Volume12C06RegionBossId =
  | 'c06_boss_ember_aggregate'
  | 'c06_boss_myriad_burial_spirit'
  | 'c06_boss_primordial_guixu_beast'
  | 'c06_boss_myriad_annihilation_avatar';

export interface Volume12C06RegionBossVictoryRecord {
  firstDefeatedAt: number;
  lastDefeatedAt: number;
  killCount: number;
}

export interface Volume12C06PurificationIdleState {
  activeMapId: Volume12C06PurificationZoneId | null;
  startedAt: number | null;
  lastWatermarkAt: number | null;
  /** 严格整数 0..59，60s 整数结算余数分子 */
  remainderNum: number;
  /** 严格整数 0..59，60s 整数材料产出余数分子 */
  materialRemainderNum?: number;
  lastSettlementBatchId: string | null;
  sessionVersion: number;
  /** 累计合法结算周期数与单位数（观测/UI 用） */
  settledCyclesTotal?: number;
  settledUnitsTotal?: number;
  /** 近期已结算批次 ID（幂等去重） */
  settledBatchIds?: string[];
}

export interface Volume12C06ThreeEraProofs {
  past: boolean;
  present: boolean;
  future: boolean;
  convergence: boolean;
}

export interface Volume12C06CopperCoffinState {
  highestClearedTier: 0 | Volume12C06CopperCoffinTier;
  tierFirstCleared: {
    1: boolean;
    2: boolean;
    3: boolean;
    4: boolean;
  };
  lastVictoryTier: Volume12C06CopperCoffinTier | null;
  /** 受控映射自唯一刷新权威 state.bossRespawns['special_boss_copper_coffin_lord'] */
  sharedRespawnUntil: number | null;
}

export type Volume12C06BeyondPillConsumedMap = Record<Volume12C06BeyondPillId, number>;

export interface Volume12C06BeyondPillMigrationMeta {
  migratedFromBeyondDaoBonuses: boolean;
  evidenceComplete: boolean;
  incompleteFields: Volume12C06BeyondPillId[];
  overCapFields: Volume12C06BeyondPillId[];
}

export interface Volume12C06PuzzleProgressEntry {
  solvedStages: number[];
  completed: boolean;
  completedAt: number | null;
}

export interface Volume12C06ActiveExploreRun {
  nodeId: string;
  mapId: Volume12C06MapId;
  startedAt: number;
  durationSec: number;
  isRepeat: boolean;
}

export interface Volume12C06ThreeEraStoryEvidence {
  past: boolean;
  present: boolean;
  future: boolean;
  convergence: boolean;
}

export interface Volume12C06RefinementTxRecord {
  txId: string;
  recipeId: string;
  batchCount: number;
  inputId: string;
  inputConsumed: number;
  outputId: string;
  outputProduced: number;
  executedAt: number;
}

export interface Volume12C06CopperCoffinPrepMultipliers {
  readonly outputSuppressMult: number;
  readonly recoverySuppressMult: number;
  readonly counterDamageMult: number;
  readonly shieldMult: number;
  readonly healMult: number;
}

export interface Volume12C06CopperCoffinPrepSnapshot {
  readonly schemaVersion: 'v12.c06.prep_snapshot.1';
  readonly capturedAt: number;
  readonly eligible: boolean;
  readonly proofs: Readonly<Volume12C06ThreeEraProofs>;
  readonly storyEvidence: Readonly<Volume12C06ThreeEraStoryEvidence>;
  readonly multipliers: Readonly<Volume12C06CopperCoffinPrepMultipliers>;
  readonly combinationMask: number;
  readonly activeLabels: readonly string[];
  readonly evidenceRefs: {
    readonly visitedMaps: readonly string[];
    readonly completedNodes: readonly string[];
    readonly completedQuests: readonly string[];
    readonly solvedPuzzles: readonly string[];
  };
  readonly signature: string;
}

export type Volume12C06TerminalEquipmentId =
  | 'eq_mod_three_era_copper_coffin'
  | 'eq_v12_c06_past_dao_crown'
  | 'eq_v12_c06_present_dao_robe'
  | 'eq_v12_c06_future_dao_boots'
  | 'eq_v12_c06_wan_dao_origin_ring'
  | 'eq_v12_c06_three_era_origin_pendant';

export interface Volume12C06PendingCopperCoffinDrop {
  dropTxId: string;
  tier: Volume12C06CopperCoffinTier;
  itemId: Volume12C06TerminalEquipmentId;
  rolledAt: number;
}

export interface Volume12C06TxReplayMeta {
  seq: number;
  ts: number;
  kind: string;
  paramsHash?: string;
}

export interface Volume12C06TxReplayGuardState {
  nextSeq: number;
  evictedCount: number;
  evictedHighWaterSeq: number;
  evictedHighWaterTs: number;
  recentTxIds: string[];
  recentTxMeta?: Record<string, Volume12C06TxReplayMeta>;
}

export interface Volume12C06State {
  configVersion: Volume12C06ConfigVersion;
  unlockedMaps: Volume12C06MapId[];
  zoneAuth: Volume12C06ZoneAuthMap;
  purificationIdle: Volume12C06PurificationIdleState;
  /** Formal combat-prep snapshot proofs (IMPL-C); derived strictly from verified evidence */
  threeEraProofs: Volume12C06ThreeEraProofs;
  /** IMPL-A: Three-era story investigation completion evidence (distinct from IMPL-C combat prep) */
  threeEraStoryEvidence?: Volume12C06ThreeEraStoryEvidence;
  copperCoffin: Volume12C06CopperCoffinState;
  beyondPillConsumed: Volume12C06BeyondPillConsumedMap;
  beyondPillMigrationMeta: Volume12C06BeyondPillMigrationMeta;
  /** Controlled projection synchronized with unified C05 primordial attribute ledger */
  claimedC06OnceRewardIds: string[];
  paidV12BaseAchievementIds: string[];
  /** IMPL-A raw persisted story/exploration/quest/puzzle evidence */
  visitedMaps?: Volume12C06MapId[];
  discoveredHiddenNodes?: string[];
  completedExploreNodes?: string[];
  repeatNodeLastCompletedAt?: Record<string, number>;
  repeatNodeCompletionCounts?: Record<string, number>;
  acceptedQuests?: string[];
  completedQuests?: string[];
  puzzleProgress?: Record<string, Volume12C06PuzzleProgressEntry>;
  activeExploreRun?: Volume12C06ActiveExploreRun | null;
  /** IMPL-B: 四尊净化区域首领真实胜利记录 */
  regionBossVictories?: Partial<Record<Volume12C06RegionBossId, Volume12C06RegionBossVictoryRecord>>;
  /** IMPL-C: 万道归源原子兑换事务幂等记录（上限 200 条） */
  refinementTxHistory?: Volume12C06RefinementTxRecord[];
  /** IMPL-E: 铜棺随机终极装备满包待领取队列（不重抽、不丢失） */
  pendingCopperCoffinDrops?: Volume12C06PendingCopperCoffinDrop[];
  /** IMPL-E: 统一有界事务防重放高水位守卫（覆盖材料兑换/装备兑换/装备强化/丹药兑换，关闭 C06-IC-A01） */
  txReplayGuard?: Volume12C06TxReplayGuardState;
  /** IMPL-E: 已实证解锁的 12 项 C06 新增成就 ID 投影 */
  unlockedC06AchievementIds?: string[];
  /** FINAL-FIX (C06-FINAL-A02): 零属性纪念信物永久已领取权威（每槽位独立、不可重置、跨地图/关Mod/归一化/事务淘汰均保留） */
  memorialTokenClaimed?: boolean;
  /** FINAL-FIX (C06-FINAL-A02): 纪念信物首次合法领取时间戳（可选元信息） */
  memorialTokenClaimedAt?: number | null;
}

export interface Volume12C06PermissionResult {
  module: Volume12C06ModuleKey;
  hasC06StoryEligibility: boolean;
  moduleWired: boolean;
  operationAllowed: boolean;
  settlementAllowed: boolean;
  isReadOnly: boolean;
  denialCode:
    | 'NONE'
    | 'READ_ONLY_BAD_ENDING'
    | 'MOD_DISABLED'
    | 'NO_V12_TRUE_ENDING'
    | 'MODULE_NOT_WIRED';
  reason: string;
}

export interface Volume12C03SideQuestEntry {
  status: 'active' | 'completed' | 'claimed';
  acceptedAt?: number;
  completedAt?: number;
  claimedAt?: number;
  pendingRelicId?: string | null;
}

export interface Volume12C03PuzzleProgressEntry {
  completedStages: number[];
  cleared: boolean;
  clearedAt?: number;
}

export interface Volume12C03RelicRecord {
  relicId: string;
  name: string;
  series: 'outer_epoch_relics' | 'buffer_dao_relics';
  sourceQuestId: string;
  acquiredAt: number;
}

export interface Volume12C03CollectionAchievementRecord {
  unlockedAt: number;
  rewarded: boolean;
}

export interface Volume12C03SettledSourceRecord {
  settlementSourceId: string;
  settledAt: number;
  copper: number;
  category: string;
  normalSettled?: boolean;
  l2Settled?: boolean;
  pendingL2Qty?: number;
  relicSettled?: boolean;
  pendingRelicId?: string | null;
}

export type Volume12C04ActivationStage = 'LEGACY_ACTIVE' | 'IMPL-A' | 'IMPL-B' | 'IMPL-C';

export interface Volume12C04SideQuestEntry {
  status: 'active' | 'completed' | 'claimed';
  acceptedAt?: number;
  completedAt?: number;
  claimedAt?: number;
  pendingRelicId?: string | null;
}

export interface Volume12C04PuzzleProgressEntry {
  completedStages: number[];
  cleared: boolean;
  clearedAt?: number;
}

export interface Volume12C04ChapterChallengeEntry {
  challengeId: string;
  defeatedMonsters: Record<string, number>;
  cleared: boolean;
  clearedAt?: number;
}

export interface Volume12C04RelicRecord {
  relicId: string;
  name: string;
  mapId: string;
  sourceQuestId: string;
  acquiredAt: number;
}

export interface Volume12C04CollectionAchievementRecord {
  unlockedAt: number;
  rewarded: boolean;
}

export interface Volume12C04SettledSourceRecord {
  settlementSourceId: string;
  settledAt: number;
  copper: number;
  category: string;
  normalSettled?: boolean;
  l2Settled?: boolean;
  pendingL2Qty?: number;
  relicSettled?: boolean;
  pendingRelicId?: string | null;
}

export type Volume12C05ActivationStage =
  | 'IMPL-A'
  | 'IMPL-A2'
  | 'IMPL-B'
  | 'IMPL-C'
  | 'IMPL-D'
  | 'IMPL-E';

export interface Volume12C05EntitlementRecord {
  entitlementId: string;
  sourceId: string;
  category: string;
  frequency: 'once' | 'repeat';
  eventId: string;
  amountUnits: number;
  createdAt: number;
  configVersion: 'c05-frozen-v1';
  activationStage: Volume12C05ActivationStage;
  settlementStatus: 'pending_impl_e' | 'claimed';
  claimedAt?: number;
}

export type Volume12C05AttributeDirection = 'attack' | 'defense' | 'health';

export interface Volume12C05AllocationAuditEntry {
  operationId: string;
  direction: Volume12C05AttributeDirection;
  points: number;
  unitsSpent: number;
  allocatedAt: number;
}

export interface Volume12C05AttributeGrowthState {
  totalEarnedUnits: number;
  unallocatedUnits: number;
  allocated: {
    attack: number;
    defense: number;
    health: number;
  };
  claimedEntitlementIds: string[];
  processedAllocationOpIds: string[];
  allocations: Volume12C05AllocationAuditEntry[];
}

export interface Volume12C05SideQuestEntry {
  status: 'active' | 'completed' | 'claimed';
  acceptedAt?: number;
  completedAt?: number;
  claimedAt?: number;
  pendingRelicId?: string | null;
}

export interface Volume12C05PuzzleProgressEntry {
  completedStages: number[];
  cleared: boolean;
  clearedAt?: number;
}

export interface Volume12C05RelicRecord {
  relicId: string;
  name: string;
  mapId: string;
  sourceQuestId: string;
  acquiredAt: number;
}

export interface Volume12C05PendingItems {
  sourceId: string;
  items: { itemId: string; count: number }[];
  createdAt: number;
}

export interface Volume12C05WorldSealProof {
  sealProofId: string;
  sealedAt: number;
  evidenceDigest: string;
}

export interface Volume12C05State {
  activationStage: Volume12C05ActivationStage;
  completedNodes: string[];
  hiddenEvents: string[];
  sideQuests: Record<string, Volume12C05SideQuestEntry>;
  puzzleProgress: Record<string, Volume12C05PuzzleProgressEntry>;
  repeatCooldowns: Record<string, number>;
  prepFlags: string[];
  relics: Record<string, Volume12C05RelicRecord>;
  mainQuestsSettled: Record<string, { settledAt: number; sourceId: string }>;
  settledSourceIds: string[];
  entitlements: Record<string, Volume12C05EntitlementRecord>;
  pendingItems: Record<string, Volume12C05PendingItems>;
  worldSeal?: Volume12C05WorldSealProof | null;
}

/** CONTENT-05 IMPL-A2: 祭道炼器·本源淬炼 持久化操作凭证（幂等防重放，仅记录状态，不保存数值成本） */
export interface Volume12StrengtheningState {
  processedOpIds: string[];
  totalOperations: number;
  lastOpAt: number | null;
}

export interface V12GatherLedgerState {
  totalV12Gathers: number;
  mainOutputs: Record<string, number>;
  byproducts: Record<string, number>;
  rareDrops: Record<string, number>;
}

export type V12GatherCompletionSource = 'online' | 'offline';

export interface V12GatherCompletionCredential {
  readonly credentialId: string;
  readonly saveId: string;
  readonly saveVersion: number;
  readonly modId: 'perfect_zhetian';
  readonly modEnabled: true;
  readonly actionId: string;
  readonly actionModId: 'perfect_zhetian';
  readonly mapId: string;
  readonly outputItemId: string;
  readonly source: V12GatherCompletionSource;
  readonly offlineBatchId: string | null;
  readonly verifiedCompletions: number;
  readonly issuedAt: number;
  readonly consumed: boolean;
}

export type V12ResonanceSlotId = 'slot_explore' | 'slot_corruption' | 'slot_combat';

export type V12ResonanceInscriptionId =
  | 'insc_exp_veil_step'
  | 'insc_exp_abyss_miner'
  | 'insc_exp_nether_compass'
  | 'insc_cor_amber_seal'
  | 'insc_cor_elixir_echo'
  | 'insc_cor_adversity_ward'
  | 'insc_cmb_ancestor_counter'
  | 'insc_cmb_window_anchor'
  | 'insc_cmb_jidao_pierce';

export interface V12ResonanceSlotSpec {
  id: V12ResonanceSlotId;
  name: string;
  minDaoTrace: number;
  minAuthority: Volume12AuthorityLevel;
  requiresLayer1Completed?: boolean;
  requiresLayer2Completed?: boolean;
  requiresCoreReturnVerified?: boolean;
  unlockSummary: string;
  roleSummary: string;
}

export interface V12ResonanceInscriptionSpec {
  id: V12ResonanceInscriptionId;
  name: string;
  slot: V12ResonanceSlotId;
  minDaoTrace: number;
  minAuthority: Volume12AuthorityLevel;
  requiredNodeId?: string;
  requiredPlotFlag?: string;
  requiresLayer1Completed?: boolean;
  requiresClearOriginElixirCrafted?: boolean;
  requiresCoreReturnVerified?: boolean;
  unlockSummary: string;
  mechanismSummary: string;
  scopeMaps?: readonly string[];
  mechanismParams: Readonly<Record<string, number | boolean | string | readonly [number, number]>>;
}

export interface Volume12ResonanceState {
  equipped: Partial<Record<V12ResonanceSlotId, V12ResonanceInscriptionId | null>>;
}

export type Volume12CoreLayerId =
  | 'layer1_periphery'
  | 'layer2_deep'
  | 'layer3_severed_vein';

export type Volume12NetherworldStage =
  | 'unstarted'
  | 'h01_gate_breached'
  | 'h02_roster_audited'
  | 'h03_pipeline_traced'
  | 'h04_archive_decoded'
  | 'returned_to_core';

export interface Volume12CoreEvidenceRecord {
  id: string;
  layer: Volume12CoreLayerId | 'netherworld_h04';
  sourceType: 'node' | 'quest' | 'puzzle' | 'boss';
  sourceId: string;
  linkedTrack: Volume12ResearchTrackKey;
  researchPctDelta: 0;
  recordedAt: number;
  settledVia: 'online' | 'offline';
}

export interface Volume12CoreProgressionState {
  layer1Completed: boolean;
  layer2Completed: boolean;
  layer3Completed: boolean;
  envSuppressionActive: boolean;
  evidenceIds: string[];
  evidenceRecords: Volume12CoreEvidenceRecord[];
}

export interface Volume12NetherworldDarkLineState {
  entered: boolean;
  stage: Volume12NetherworldStage;
  completedStages: Volume12NetherworldStage[];
  archiveDecoded: boolean;
  sovereignDefeated: boolean;
  coreReturnVerified: boolean;
  evidenceSummary: string;
}

/** 3A2-R2: 主动耗材研究交易完成凭证（独立存储于 GameState / ModPackSaveBucket 顶层，不存于 Volume12State） */
export interface Volume12ResearchActionTransaction {
  txId: string;
  actionId: string;
  runIndex: number;
  track: Volume12ResearchTrackKey;
  beforePct: number;
  afterPct: number;
  pctDelta: number;
  deductedItems: { itemId: string; count: number; beforeQty: number; afterQty: number }[];
  timestamp: number;
  authorityLevelAtExecution: Volume12AuthorityLevel;
  executionSource: 'advanceV12ResearchTrack';
}

/** 3A3-2: 十大始祖单次战斗胜利凭证明细（独立存储于 GameState / ModPackSaveBucket 顶层，不存于 Volume12State） */
export interface Volume12AncestorVictoryEvent {
  eventId: string;
  ancestorId: string;
  source: 'online_combat' | 'offline_combat' | 'legacy_migration';
  timestamp: number;
  /** IMPL-C: 该次胜利对应的压制周期序号（首次=1，之后每次合法复生后+1） */
  cycle?: number;
  /** IMPL-C: 非首发重复击败时是否已确认上一周期合法复生 */
  revivalCycleConfirmed?: boolean;
}

export interface ModPackSaveBucket {
  modId: ModPackId;
  modVersion: string;
  schemaVersion: number;
  lore: WorldLoreState;
  exploration: ExplorationState;
  tenFiends?: TenFiendsState;
  virtualGodRealm?: VirtualGodRealmState;
  upperRealm?: UpperRealmState;
  nineHeavens?: NineHeavensState;
  exoticRealm?: ExoticRealmState;
  borderWar?: BorderWarState;
  immortalDomain?: ImmortalDomainState;
  seaOfRealms?: SeaOfRealmsState;
  ultimateAncientLand?: UltimateAncientLandState;
  aboveHeavens?: AboveHeavensState;
  volume12?: Volume12State;
  /** Optional Volume 13 namespace (Stage XIII-IMPL-0). Absent on V12 and earlier saves. */
  volume13?: Volume13State;
  v12ResearchTransactions?: Volume12ResearchActionTransaction[];
  v12AncestorVictoryEvents?: Volume12AncestorVictoryEvent[];
  modQuests: Record<string, QuestStateEntry>;
  pityCounters: Record<string, number>;
  modTalents?: Record<string, TalentProgress>;
  modBossRespawns?: Record<string, number>;
  unlockedModMaps?: string[];
  modCodexItems?: string[];
  lastActiveMapId?: string;
  updatedAt?: number;
  savedAt?: number;
}

export interface OfflineSettlementMeta {
  lastSettledAt: number | null;
  lastDurationSec: number;
  totalSettlements?: number;
  lastActivitySummary?: string;
}

export interface AutoSaveMeta {
  lastAutoSavedAt: number | null;
  saveCount: number;
  lastResult: 'ok' | 'error' | 'sandbox';
}

export interface GameState {
  saveId: string;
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
  petXpFormatVersion?: number;
  petXpMigrationSummary?: PetXpMigrationSummary;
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
  lore: WorldLoreState;
  exploration: ExplorationState;
  tenFiends: TenFiendsState;
  virtualGodRealm?: VirtualGodRealmState;
  upperRealm?: UpperRealmState;
  nineHeavens?: NineHeavensState;
  exoticRealm?: ExoticRealmState;
  borderWar?: BorderWarState;
  immortalDomain?: ImmortalDomainState;
  seaOfRealms?: SeaOfRealmsState;
  ultimateAncientLand?: UltimateAncientLandState;
  aboveHeavens?: AboveHeavensState;
  volume12?: Volume12State;
  /** Optional Volume 13 namespace (Stage XIII-IMPL-0). Absent on V12 and earlier saves. */
  volume13?: Volume13State;
  v12ResearchTransactions?: Volume12ResearchActionTransaction[];
  v12AncestorVictoryEvents?: Volume12AncestorVictoryEvent[];
  combatBuild: CombatBuildState;
  talents: TalentsState;
  /** 仙途道树 BD 构筑系统 (原版/Mod 通用常驻核心系统；旧存档缺省时自动补齐) */
  daoTree?: DaoTreeState;
  beyondDaoBonuses: BeyondDaoBonuses;
  bossRespawns: Record<string, number>;
  bossCategoryKills: Record<BossCategory, number>;
  pityCounters: Record<string, number>;
  modConfig: ModConfigState;
  modSaves: Partial<Record<ModPackId, ModPackSaveBucket>>;
  redeemedCdks: string[];
  devModeUnlocked: boolean;
  offlineDemoUnlocked: boolean;
  leaderboard?: {
    displayName?: string;
    peakCombatPower: number;
    lastSubmittedAt?: number;
  };
  offlineMeta: OfflineSettlementMeta;
  autoSaveMeta: AutoSaveMeta;
  activity: ActiveActivity;
  combat: CombatRuntimeState;
  settings: AutoSettings;
  logs: CombatLogEntry[];
}

// ============================================================================
// 仙途道树 (Dao Tree) — PoE2 风格辐射状 BD 构筑系统
// ============================================================================

export type DaoTrunkId =
  | 'sword'
  | 'blade'
  | 'body'
  | 'agility'
  | 'hybrid_blade_sword'
  | 'hybrid_blade_agility'
  | 'hybrid_body_agility'
  | 'hybrid_sword_body'
  | 'root';

export type DaoNodeKind = 'root' | 'minor' | 'base_attr' | 'notable' | 'keystone';

export type DaoKeystoneFlag =
  | 'sword_blood_crit_leech'
  | 'sword_execute_lost_hp_15'
  | 'sword_qi_can_crit_double'
  | 'sword_def_to_atk_20'
  | 'blade_absolute_armor_pen'
  | 'blade_charge_8x_crit'
  | 'blade_overflow_pen_to_dmg'
  | 'blade_3rd_hit_450_crit'
  | 'body_no_crit_30hp_reflect'
  | 'body_def_hp_strike'
  | 'body_max_hit_cap_10pct'
  | 'body_hp_20pct_true_strike'
  | 'agility_dodge_3x240_strike'
  | 'agility_dodge_full_combo'
  | 'agility_shadow_double_hit'
  | 'agility_stack_dodge_buff'
  | 'hybrid_blade_sword_apex'
  | 'hybrid_blade_agility_apex'
  | 'hybrid_body_agility_apex'
  | 'hybrid_sword_body_apex';

export interface DaoTreeBonuses {
  atkPct?: number;
  defPct?: number;
  maxHpPct?: number;
  maxQiPct?: number;
  critRateFlat?: number;
  critDmgPct?: number;
  hitRatePct?: number;
  dodgeRateFlat?: number;
  attackSpeedFlat?: number;
  attackSpeedPct?: number;
  armorPenFlat?: number;
  ignoreDefFlat?: number;
  ignoreCritRedFlat?: number;
  executeThresholdFlat?: number;
  executeDmgFlat?: number;
  dmgReductionFlat?: number;
  comboRateFlat?: number;
  counterDmgFlat?: number;
  swordQiPct?: number;
  ignoreEnemyPenFlat?: number;
  ignoreEnemyTrueHitFlat?: number;
  hpRegenPctPerSec?: number;
  cultivationRatePct?: number;
  maxDodgeCap?: number;
  maxDmgReductionCap?: number;
  maxAttackSpeedCap?: number;
  maxArmorPenCap?: number;
  strength?: number;
  constitution?: number;
  agility?: number;
  boneRoot?: number;
  comprehension?: number;
  moveSpeed?: number;
}

export type DaoTreeSubGroup = 'root' | 'core' | 'base_attr' | 'spec_left' | 'spec_right' | 'hybrid';

export interface DaoTreeNode {
  id: string;
  name: string;
  trunk: DaoTrunkId;
  subGroup: DaoTreeSubGroup;
  /** 0 = 道根, 1..7 */
  tier: number;
  /** === tier (道根为 0) */
  cost: number;
  kind: DaoNodeKind;
  /** 逻辑坐标 (SVG, y 轴向下) */
  x: number;
  y: number;
  prereqNodeIds: string[];
  /** 已点亮前置数需 ≥ 该值 */
  minPrereqCount: number;
  bonuses: DaoTreeBonuses;
  keystoneFlags?: DaoKeystoneFlag[];
  description: string;
}

export type DaoTreePresetIndex = 0 | 1 | 2;

export interface DaoTreePreset {
  /** 自定义名称，严格限制 1~7 个字符（默认：方案一 / 方案二 / 方案三） */
  name: string;
  /** 该套方案已点亮的节点 ID 列表（始终包含 'dao_root'） */
  unlockedNodeIds: string[];
}

export interface DaoTreeState {
  /** 默认 ['dao_root'] */
  unlockedNodeIds: string[];
  /** 当前境界应得总点数 */
  totalPoints: number;
  /** 已花费点数 */
  spentPoints: number;
  /** 当前激活槽位，默认 0（第 1 套） */
  activePresetIndex?: DaoTreePresetIndex;
  /** 3 套 BD 预设方案 */
  presets?: [DaoTreePreset, DaoTreePreset, DaoTreePreset];
}

export interface DaoTreeEvaluatedBonuses {
  bonuses: Required<DaoTreeBonuses>;
  keystones: DaoKeystoneFlag[];
}

