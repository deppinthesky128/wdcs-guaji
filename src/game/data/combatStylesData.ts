import {
  AutoCombatStrategy,
  CombatBuildPreset,
  CombatStyleId,
  SkillCastCondition,
  TargetPriority,
  WeaponType,
} from '../types';

export interface CombatStyleDefinition {
  id: CombatStyleId;
  name: string;
  subtitle: string;
  coreAttributes: string[];
  coreWeapons: WeaponType[];
  coreWeaponLabels: string[];
  recommendedTechniqueIds: string[];
  activeSkillTrait: string;
  passiveTrait: string;
  signatureAffixes: string[];
  combatFeatures: string;
  advantageScenarios: string;
  weaknessScenarios: string;
  /** Passive stat modifiers applied when this style is active */
  passives: {
    atkPct?: number;
    defPct?: number;
    maxHpPct?: number;
    critRate?: number;
    critDmg?: number;
    dodgeRate?: number;
    attackSpeed?: number;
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
    elementDmgPct?: number;
  };
  /** Used by style-aware auto-equip to prioritize build-aligned gear over raw ATK */
  equipWeights: {
    atk: number;
    def: number;
    maxHp: number;
    critRate: number;
    dodgeRate: number;
    attackSpeed: number;
    elementDmg: number;
    swordQiDmg: number;
    comboRate: number;
    armorPen: number;
    executeDmg: number;
    dmgReduction: number;
    counterDmg: number;
    moveSpeed: number;
    qiRegen: number;
    spellCrit: number;
    elementPen: number;
  };
}

export const COMBAT_STYLES: Record<CombatStyleId, CombatStyleDefinition> = {
  sword: {
    id: 'sword',
    name: '剑修流',
    subtitle: '高速连击 · 剑气暴击 · 单体爆发',
    coreAttributes: ['身法', '悟性', '力量'],
    coreWeapons: ['sword'],
    coreWeaponLabels: ['长剑', '灵剑', '仙金剑胎'],
    recommendedTechniqueIds: ['tech_qingfeng_sword', 'tech_kunpeng_swift_step', 'tech_cloud_step'],
    activeSkillTrait: '剑系主动技附加剑气连斩，触发暴击时额外迸发剑气贯穿伤害',
    passiveTrait: '攻速 +12%、暴击率 +8%、连击率 +14%、基础剑气伤害 +18%',
    signatureAffixes: ['剑气伤害', '暴击率', '连击概率', '攻击速度'],
    combatFeatures: '高频出招叠加剑气与连击，单体爆发极快，能在短时间内压低敌方血线。',
    advantageScenarios: '单体精英怪、低甲高闪敌手、速刷挂机与爆发试炼。',
    weaknessScenarios: '高反震/极厚重甲重锤首领（身板偏脆，需靠闪避或回血阈值兜底）。',
    passives: {
      atkPct: 0.08,
      attackSpeed: 0.12,
      critRate: 0.08,
      critDmg: 0.18,
      comboRate: 0.14,
      swordQiDmg: 35,
    },
    equipWeights: {
      atk: 3.4,
      def: 1.4,
      maxHp: 0.16,
      critRate: 480,
      dodgeRate: 140,
      attackSpeed: 280,
      elementDmg: 1.4,
      swordQiDmg: 6.5,
      comboRate: 780,
      armorPen: 160,
      executeDmg: 120,
      dmgReduction: 120,
      counterDmg: 80,
      moveSpeed: 120,
      qiRegen: 10,
      spellCrit: 100,
      elementPen: 80,
    },
  },
  blade: {
    id: 'blade',
    name: '刀修流',
    subtitle: '重击破甲 · 残血斩杀 · 攻防转换',
    coreAttributes: ['力量', '体魄'],
    coreWeapons: ['blade', 'spear'],
    coreWeaponLabels: ['重刀', '荒骨战刀', '帝道战戟'],
    recommendedTechniqueIds: ['tech_iron_palm', 'tech_crimson_qi', 'tech_basic_fist'],
    activeSkillTrait: '重击主动技无视部分护甲；敌方气血低于 35% 时触发「断岳斩杀」巨额增伤',
    passiveTrait: '攻击 +16%、破甲 +22%、残血斩杀 +28%、防御 +6%（攻防兼备）',
    signatureAffixes: ['破甲穿透', '残血斩杀', '暴击伤害', '力量'],
    combatFeatures: '势大力沉，专克高防铁龟与重甲首领，越到斩杀阶段输出越恐怖。',
    advantageScenarios: '高防御区域首领、石傀/重甲守护者、力量试炼神将。',
    weaknessScenarios: '极高闪避的高速身法敌手（出招偏慢，未命中损失单轮高额伤害）。',
    passives: {
      atkPct: 0.16,
      defPct: 0.06,
      critDmg: 0.22,
      armorPen: 0.22,
      executeDmg: 0.28,
    },
    equipWeights: {
      atk: 4.1,
      def: 2.2,
      maxHp: 0.2,
      critRate: 240,
      dodgeRate: 80,
      attackSpeed: 120,
      elementDmg: 1.2,
      swordQiDmg: 1.0,
      comboRate: 180,
      armorPen: 820,
      executeDmg: 720,
      dmgReduction: 240,
      counterDmg: 180,
      moveSpeed: 60,
      qiRegen: 8,
      spellCrit: 60,
      elementPen: 60,
    },
  },
  body: {
    id: 'body',
    name: '肉身流',
    subtitle: '气血如海 · 减伤反击 · 持久肉身爆发',
    coreAttributes: ['体魄', '力量', '根骨'],
    coreWeapons: ['fist', 'staff', 'blade'],
    coreWeaponLabels: ['拳套/徒手', '重棍', '荒兽鳞甲'],
    recommendedTechniqueIds: ['tech_iron_palm', 'tech_crimson_qi', 'tech_basic_fist'],
    activeSkillTrait: '承受攻击时自动触发「金刚反震」按体魄与反击词条回敬敌人，低血时气血爆发增伤',
    passiveTrait: '气血上限 +28%、防御 +24%、伤害减免 +12%、受击反击 +26%',
    signatureAffixes: ['生命上限', '伤害减免', '反击伤害', '体魄'],
    combatFeatures: '极高容错与续航，受击即可反打，长期挂机几乎不消耗伤药，越战高攻首领稳健。',
    advantageScenarios: '高攻重锤首领、长时间无人值守挂机、高压持久拉锯战。',
    weaknessScenarios: '依赖极速闪避与机动时机的身法试炼或高回复消耗型首领（爆发偏慢）。',
    passives: {
      maxHpPct: 0.28,
      defPct: 0.24,
      dmgReduction: 0.12,
      counterDmg: 0.26,
    },
    equipWeights: {
      atk: 2.2,
      def: 4.2,
      maxHp: 0.45,
      critRate: 120,
      dodgeRate: 100,
      attackSpeed: 80,
      elementDmg: 0.8,
      swordQiDmg: 0.8,
      comboRate: 100,
      armorPen: 140,
      executeDmg: 100,
      dmgReduction: 920,
      counterDmg: 860,
      moveSpeed: 60,
      qiRegen: 12,
      spellCrit: 50,
      elementPen: 50,
    },
  },
  agility: {
    id: 'agility',
    name: '身法流',
    subtitle: '极速先手 · 灵巧闪避 · 掠影连击',
    coreAttributes: ['身法', '悟性'],
    coreWeapons: ['dagger', 'sword', 'hidden'],
    coreWeaponLabels: ['短刃', '轻剑', '踏风羽靴'],
    recommendedTechniqueIds: ['tech_cloud_step', 'tech_qingfeng_sword', 'tech_kunpeng_swift_step'],
    activeSkillTrait: '每次闪避敌人攻击后触发「掠影先机」，下次出手必附带极速追击（开启古史扩展后可与十凶身法深度联动）',
    passiveTrait: '闪避率 +14%、攻击速度 +18%、身法移速 +22、连击率 +12%',
    signatureAffixes: ['闪避率', '攻击速度', '移动速度', '连击概率'],
    combatFeatures: '先手高频出招并规避大量致命一击，化极致身法与闪避为迅捷反掠输出。',
    advantageScenarios: '单次伤害极高但攻速慢的巨兽、高难闪避试炼与水域战场。',
    weaknessScenarios: '高命中必中型法阵或大范围持续灼烧敌手（一旦未闪避承伤压力较大）。',
    passives: {
      dodgeRate: 0.14,
      attackSpeed: 0.18,
      moveSpeed: 22,
      comboRate: 0.12,
    },
    equipWeights: {
      atk: 2.8,
      def: 1.3,
      maxHp: 0.16,
      critRate: 240,
      dodgeRate: 880,
      attackSpeed: 540,
      elementDmg: 1.4,
      swordQiDmg: 2.0,
      comboRate: 640,
      armorPen: 120,
      executeDmg: 140,
      dmgReduction: 120,
      counterDmg: 120,
      moveSpeed: 24,
      qiRegen: 12,
      spellCrit: 100,
      elementPen: 80,
    },
  },
  five_elements: {
    id: 'five_elements',
    name: '五行法术流',
    subtitle: '五行克制 · 法术暴击 · 灵气连携',
    coreAttributes: ['根骨', '悟性'],
    coreWeapons: ['wand', 'staff', 'sword'],
    coreWeaponLabels: ['五行法剑', '灵杖', '五行灵枢戒'],
    recommendedTechniqueIds: ['tech_five_elements', 'tech_crimson_qi', 'tech_kunpeng_yinyang_wing'],
    activeSkillTrait: '法术主动技享受法术暴击与属性穿透，命中五行相克目标时触发「五行连携」额外灵爆',
    passiveTrait: '全五行伤害 +24%、属性穿透 +20%、法术暴击 +12%、灵气恢复 +6/秒',
    signatureAffixes: ['五行伤害', '灵气恢复', '法术暴击', '属性穿透'],
    combatFeatures: '以高灵气续航高频倾泻五行术法，穿透高物防并放大五行克制倍率，附带属性状态增伤。',
    advantageScenarios: '物防极高的石傀/重甲怪、有明确五行弱点的妖兽与仙古战魂。',
    weaknessScenarios: '全五行高抗性或高灵力消耗拉锯战（需注意设置停技灵气阈值防空蓝）。',
    passives: {
      elementDmgPct: 0.24,
      elementPen: 0.2,
      spellCrit: 0.12,
      qiRegen: 6,
    },
    equipWeights: {
      atk: 2.0,
      def: 1.5,
      maxHp: 0.18,
      critRate: 200,
      dodgeRate: 120,
      attackSpeed: 160,
      elementDmg: 4.5,
      swordQiDmg: 1.0,
      comboRate: 140,
      armorPen: 100,
      executeDmg: 100,
      dmgReduction: 140,
      counterDmg: 80,
      moveSpeed: 80,
      qiRegen: 45,
      spellCrit: 780,
      elementPen: 840,
    },
  },
};

export const COMBAT_STYLE_LIST: CombatStyleDefinition[] = [
  COMBAT_STYLES.sword,
  COMBAT_STYLES.blade,
  COMBAT_STYLES.body,
  COMBAT_STYLES.agility,
  COMBAT_STYLES.five_elements,
];

export const SKILL_CONDITION_LABELS: Record<SkillCastCondition, string> = {
  always: '冷却即放',
  boss_or_elite: '仅精英/首领',
  enemy_low_hp: '敌血<35%斩杀',
  player_low_hp: '己血<60%救急',
  qi_above_50: '内力>50%释放',
};

export const TARGET_PRIORITY_LABELS: Record<TargetPriority, string> = {
  normal_first: '优先普通怪（稳健刷材）',
  elite_first: '优先精英怪（高掉率）',
  boss_first: '优先区域首领（破境冲榜）',
};

export function createDefaultAutoCombatStrategy(): AutoCombatStrategy {
  return {
    skillOrder: [],
    healThreshold: 0.5,
    stopSkillBelowQiPct: 0.15,
    targetPriority: 'normal_first',
    autoChallengeBoss: false,
    autoUseBuffPills: true,
    autoSwitchPresetOnBoss: false,
  };
}

export function createDefaultCombatPresets(): CombatBuildPreset[] {
  return [
    {
      id: 'preset_sword_default',
      name: '剑修爆发方案',
      styleId: 'sword',
      equippedTechniqueIds: ['tech_qingfeng_sword', 'tech_basic_qi'],
      strategy: {
        skillOrder: [],
        healThreshold: 0.55,
        stopSkillBelowQiPct: 0.1,
        targetPriority: 'normal_first',
        autoChallengeBoss: false,
        autoUseBuffPills: true,
        autoSwitchPresetOnBoss: false,
      },
    },
    {
      id: 'preset_blade_default',
      name: '刀修破甲方案',
      styleId: 'blade',
      equippedTechniqueIds: ['tech_iron_palm', 'tech_crimson_qi'],
      strategy: {
        skillOrder: [],
        healThreshold: 0.5,
        stopSkillBelowQiPct: 0.15,
        targetPriority: 'elite_first',
        autoChallengeBoss: true,
        autoUseBuffPills: true,
        autoSwitchPresetOnBoss: false,
      },
    },
    {
      id: 'preset_body_default',
      name: '肉身反击方案',
      styleId: 'body',
      equippedTechniqueIds: ['tech_iron_palm', 'tech_basic_qi'],
      strategy: {
        skillOrder: [],
        healThreshold: 0.35,
        stopSkillBelowQiPct: 0.2,
        targetPriority: 'boss_first',
        autoChallengeBoss: true,
        autoUseBuffPills: true,
        autoSwitchPresetOnBoss: false,
      },
    },
    {
      id: 'preset_kunpeng_agility',
      name: '踏风身法方案',
      styleId: 'agility',
      equippedTechniqueIds: ['tech_kunpeng_swift_step', 'tech_kunpeng_yinyang_wing', 'tech_cloud_step'],
      strategy: {
        skillOrder: [],
        healThreshold: 0.5,
        stopSkillBelowQiPct: 0.15,
        targetPriority: 'elite_first',
        autoChallengeBoss: false,
        autoUseBuffPills: true,
        autoSwitchPresetOnBoss: false,
      },
    },
    {
      id: 'preset_five_elements',
      name: '五行法术方案',
      styleId: 'five_elements',
      equippedTechniqueIds: ['tech_five_elements', 'tech_crimson_qi'],
      strategy: {
        skillOrder: [],
        healThreshold: 0.55,
        stopSkillBelowQiPct: 0.25,
        targetPriority: 'normal_first',
        autoChallengeBoss: false,
        autoUseBuffPills: true,
        autoSwitchPresetOnBoss: false,
      },
    },
  ];
}
