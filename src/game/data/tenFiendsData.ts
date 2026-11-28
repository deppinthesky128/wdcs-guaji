import { TenFiendId, TenFiendStage } from '../types';

export interface TenFiendStageSpec {
  stage: Exclude<TenFiendStage, 0>;
  name: string;
  subtitle: string;
  requirementText: string;
  effectSummary: string;
  minRealmIndex: number;
  requiredFlags?: string[];
  requiredItems?: { itemId: string; count: number; consume?: boolean }[];
  minFootworkLevel?: number;
  requiresMasteryTrial?: boolean;
  /** Future locked cap (Stage 5 cannot be prematurely completed in Volume 2) */
  futureLocked?: boolean;
  bonuses: {
    dodgeRate?: number;
    attackSpeed?: number;
    moveSpeed?: number;
    comboRate?: number;
    waterAdaptBonus?: number;
    agilityToAtkRatio?: number;
    kunpengSkillMult?: number;
  };
}

export interface TenFiendDefinition {
  id: TenFiendId;
  name: string;
  veiledName: string;
  epithet: string;
  domain: string;
  /** Only Kunpeng is open for full growth in Volume 2; others remain rumor/stele traces */
  openInCurrentVolume: boolean;
  rumorSummary: string;
  steleTraceHint: string;
  preferredStyle?: 'agility' | 'sword' | 'blade' | 'body' | 'five_elements';
  stages: TenFiendStageSpec[];
}

export const TEN_FIENDS: Record<TenFiendId, TenFiendDefinition> = {
  kunpeng: {
    id: 'kunpeng',
    name: '太古鲲鹏',
    veiledName: '北冥太古神禽',
    epithet: '阴阳极速 · 搏击九万里',
    domain: '北海寒渊 · 太阴太阳',
    openInCurrentVolume: true,
    rumorSummary:
      '太古十凶之一，潜于北冥化鲲御海，振翅扶摇化鹏裂空，执掌阴阳极速与空间身法之道。',
    steleTraceHint: '通过第一卷鲲鹏巢初探与第二卷《北海鲲鹏巢》传承试炼逐步唤醒。',
    preferredStyle: 'agility',
    stages: [
      {
        stage: 1,
        name: '初识',
        subtitle: '残碑寻迹 · 北海听潮',
        requirementText: '获得第一卷鲲鹏初探资格（或集齐北海沉没石碑线索）',
        effectSummary: '水域适应 +10%（北海与鲲鹏巢全伤害/减伤提升）、闪避 +3%、移速 +8',
        minRealmIndex: 18,
        requiredFlags: ['flag_v1_kunpeng_qualified'],
        bonuses: {
          waterAdaptBonus: 0.1,
          dodgeRate: 0.03,
          moveSpeed: 8,
        },
      },
      {
        stage: 2,
        name: '入门',
        subtitle: '传承印记 · 掠影化风',
        requirementText: '通关第二卷《鲲鹏传承试炼》并持有「鲲鹏传承印记」',
        effectSummary:
          '攻速 +0.16、闪避 +6%、移速 +18、水域适应 +22%，解锁战斗特效「闪避后触发鲲鹏极速反掠」',
        minRealmIndex: 18,
        requiredFlags: ['flag_v2_kunpeng_trial_cleared'],
        requiredItems: [{ itemId: 'item_kunpeng_inheritance_mark', count: 1, consume: false }],
        bonuses: {
          waterAdaptBonus: 0.22,
          dodgeRate: 0.06,
          attackSpeed: 0.16,
          moveSpeed: 18,
          comboRate: 0.06,
        },
      },
      {
        stage: 3,
        name: '领悟',
        subtitle: '扶摇宝术 · 身攻合一',
        requirementText: '合体境以上 · 轻功身法 Lv.20 · 消耗「鲲鹏残羽×6」「鲲鹏源晶×3」',
        effectSummary:
          '解锁专属功法【鲲鹏扶摇步】与【太阴太阳化翼诀】；身法属性按 18% 转化为攻击力，连击 +10%',
        minRealmIndex: 19,
        minFootworkLevel: 20,
        requiredFlags: ['flag_v2_kunpeng_trial_cleared'],
        requiredItems: [
          { itemId: 'item_kunpeng_feather', count: 6, consume: true },
          { itemId: 'mat_kunpeng_essence', count: 3, consume: true },
        ],
        bonuses: {
          waterAdaptBonus: 0.32,
          dodgeRate: 0.09,
          attackSpeed: 0.24,
          moveSpeed: 30,
          comboRate: 0.1,
          agilityToAtkRatio: 0.18,
        },
      },
      {
        stage: 4,
        name: '精通',
        subtitle: '阴阳双翼 · 搏天斩浪',
        requirementText: '大乘境以上 · 完成鲲鹏巢核心守护者精通印证 · 消耗「鲲鹏源晶×6」「九天仙金×4」',
        effectSummary:
          '鲲鹏专属技能威力 +35%，身法转攻提升至 32%，闪避 +12%，水域适应 +45%，空战突袭附加阴阳双段伤害',
        minRealmIndex: 20,
        requiredFlags: ['flag_v2_kunpeng_trial_cleared'],
        requiresMasteryTrial: true,
        requiredItems: [
          { itemId: 'mat_kunpeng_essence', count: 6, consume: true },
          { itemId: 'ore_immortal_gold', count: 4, consume: true },
        ],
        bonuses: {
          waterAdaptBonus: 0.45,
          dodgeRate: 0.12,
          attackSpeed: 0.32,
          moveSpeed: 44,
          comboRate: 0.14,
          agilityToAtkRatio: 0.32,
          kunpengSkillMult: 0.35,
        },
      },
      {
        stage: 5,
        name: '完整传承',
        subtitle: '十凶圆满 · 独步仙域',
        requirementText: '【未来高阶开放】需臻至仙王境（境界≥27）并于上界仙域重续十凶真血古史',
        effectSummary: '完整执掌太古鲲鹏宝术真谛，阴阳极速法则贯穿诸天（待后续纪元卷开放解锁）',
        minRealmIndex: 27,
        requiredFlags: ['flag_future_upper_ten_fiends_unlock'],
        futureLocked: true,
        bonuses: {
          waterAdaptBonus: 0.65,
          dodgeRate: 0.16,
          attackSpeed: 0.42,
          moveSpeed: 65,
          comboRate: 0.2,
          agilityToAtkRatio: 0.5,
          kunpengSkillMult: 0.65,
        },
      },
    ],
  },
  true_dragon: {
    id: 'true_dragon',
    name: '太古真龙',
    veiledName: '龙渊残铭 · 未知十凶',
    epithet: '散手裂天 · 万鳞之祖',
    domain: '上界龙巢 · 仙古遗脉',
    openInCurrentVolume: false,
    rumorSummary: '北海沉船残碑偶有提及真龙散手曾与鲲鹏并论，其真身道统隐于更遥远的上界古渊。',
    steleTraceHint: '可在【北海外围】隐藏奇遇中发现残缺石碑传闻（本卷暂不开放正式传承）。',
    preferredStyle: 'body',
    stages: [],
  },
  immortal_phoenix: {
    id: 'immortal_phoenix',
    name: '不死真凰',
    veiledName: '涅槃炎羽 · 未知十凶',
    epithet: '真火涅槃 · 不灭神禽',
    domain: '南荒火域 · 仙古焚天',
    openInCurrentVolume: false,
    rumorSummary: '鲲鹏巢核心古壁曾留有一道与太阴相对的涅槃火羽痕迹，疑为真凰遗留之讯。',
    steleTraceHint: '可在【鲲鹏巢核心区域】隐藏事件中发现残羽传闻（本卷暂不开放正式传承）。',
    preferredStyle: 'five_elements',
    stages: [],
  },
  qilin: {
    id: 'qilin',
    name: '太古麒麟',
    veiledName: '瑞兽残纹 · 未知十凶',
    epithet: '步踏祥云 · 万法不侵',
    domain: '三千道州 · 仙古药园',
    openInCurrentVolume: false,
    rumorSummary: '古籍残页载其曾现身仙古药园，脚踏步法玄妙莫测，目下仅存于古史传闻之中。',
    steleTraceHint: '待后续上界篇章开放探索。',
    stages: [],
  },
  thunder_emperor: {
    id: 'thunder_emperor',
    name: '太古雷帝',
    veiledName: '九霄雷印 · 未知十凶',
    epithet: '执掌天劫 · 极道雷罚',
    domain: '天劫雷池 · 域外苍穹',
    openInCurrentVolume: false,
    rumorSummary: '渡劫天雷深处偶现古老雷印残影，传闻乃执掌雷霆大道的十凶遗威。',
    steleTraceHint: '待后续仙古与雷池篇章开放探索。',
    preferredStyle: 'five_elements',
    stages: [],
  },
  nine_leaf_sword_grass: {
    id: 'nine_leaf_sword_grass',
    name: '九叶剑草',
    veiledName: '斩星剑意 · 未知十凶',
    epithet: '草字剑诀 · 一叶斩星辰',
    domain: '太古剑谷 · 仙古战场',
    openInCurrentVolume: false,
    rumorSummary: '鲲鹏巢外殿剑痕旁偶有一缕凌厉剑意残存，传闻一株九叶神草曾以草叶斩落星辰。',
    steleTraceHint: '待后续剑修十凶传承卷开放（剑修流终极方向）。',
    preferredStyle: 'sword',
    stages: [],
  },
  sky_horn_ant: {
    id: 'sky_horn_ant',
    name: '天角蚁',
    veiledName: '力之极尽 · 未知十凶',
    epithet: '金躯撼天 · 肉身无双',
    domain: '力之古界 · 仙古遗迹',
    openInCurrentVolume: false,
    rumorSummary: '体虽微而力可搬山填海，乃肉身流修士梦寐以求的太古力道传说。',
    steleTraceHint: '待后续上界篇章开放探索（肉身流终极方向）。',
    preferredStyle: 'body',
    stages: [],
  },
  nine_nether_ao: {
    id: 'nine_nether_ao',
    name: '九幽獓',
    veiledName: '灭世凶影 · 未知十凶',
    epithet: '九幽啸月 · 战意滔天',
    domain: '边荒古地 · 异域战线',
    openInCurrentVolume: false,
    rumorSummary: '仅在残破战史中留下凶名，其踪迹似乎与帝关之外的古老血战有关。',
    steleTraceHint: '待后续边荒篇章开放探索。',
    preferredStyle: 'blade',
    stages: [],
  },
  beating_god_stone: {
    id: 'beating_god_stone',
    name: '打神石',
    veiledName: '奇石古语 · 未知十凶',
    epithet: '专攻元神 · 百发百中',
    domain: '大荒秘境 · 奇石灵脉',
    openInCurrentVolume: false,
    rumorSummary: '据传天地间曾诞生过可震慑元神的太古奇石，灵智诡谲，至今未见真容。',
    steleTraceHint: '待后续篇章开放探索。',
    stages: [],
  },
  celestial_mantis: {
    id: 'celestial_mantis',
    name: '蛄族古祖',
    veiledName: '虚空古兽 · 未知十凶',
    epithet: '执掌空间 · 岁月穿梭',
    domain: '界壁虚空 · 仙古深处',
    openInCurrentVolume: false,
    rumorSummary: '鲲鹏巢外殿空间阵纹中隐现一丝异样空间波动，似与另一支精通虚空大道的十凶有关。',
    steleTraceHint: '待后续空间秘境篇章开放探索。',
    stages: [],
  },
};

export const TEN_FIEND_LIST: TenFiendDefinition[] = Object.values(TEN_FIENDS);
