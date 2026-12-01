import type { TalentDefinition, TalentTier } from '../types';
import { EXPANDED_TALENTS } from './talentsCatalogExpanded';
import { EXTRA_CHAIN_TALENTS, MOD_TALENT_CHAINS_META } from './talentChainsData';

export const TALENT_TIER_ORDER: TalentTier[] = [
  'R',
  'SR',
  'SSR',
  'UR',
  'EX',
  'EX+',
  'EX++',
  'EX+++',
  'UEX',
];

export const TALENT_TIER_META: Record<
  TalentTier,
  { label: string; badgeClass: string; borderClass: string; compreGainPerKill: number }
> = {
  R: {
    label: 'R · 凡阶灵赋',
    badgeClass: 'bg-stone-700/80 text-stone-200 border-stone-500/50',
    borderClass: 'border-stone-600/50',
    compreGainPerKill: 10,
  },
  SR: {
    label: 'SR · 真意神通',
    badgeClass: 'bg-emerald-900/70 text-emerald-200 border-emerald-500/50',
    borderClass: 'border-emerald-600/50',
    compreGainPerKill: 7,
  },
  SSR: {
    label: 'SSR · 绝世宝术',
    badgeClass: 'bg-sky-900/70 text-sky-200 border-sky-400/60',
    borderClass: 'border-sky-500/50',
    compreGainPerKill: 5,
  },
  UR: {
    label: 'UR · 劫雷仙法',
    badgeClass: 'bg-violet-900/70 text-violet-200 border-violet-400/60',
    borderClass: 'border-violet-500/50',
    compreGainPerKill: 4,
  },
  EX: {
    label: 'EX · 太古极道',
    badgeClass: 'bg-amber-900/70 text-amber-200 border-amber-400/60',
    borderClass: 'border-amber-500/50',
    compreGainPerKill: 3,
  },
  'EX+': {
    label: 'EX+ · 仙王秘典',
    badgeClass: 'bg-orange-900/70 text-orange-200 border-orange-400/60',
    borderClass: 'border-orange-500/50',
    compreGainPerKill: 2.5,
  },
  'EX++': {
    label: 'EX++ · 准帝禁术',
    badgeClass: 'bg-rose-900/70 text-rose-200 border-rose-400/60',
    borderClass: 'border-rose-500/50',
    compreGainPerKill: 2,
  },
  'EX+++': {
    label: 'EX+++ · 无上帝经',
    badgeClass: 'bg-red-950/80 text-amber-200 border-red-400/70',
    borderClass: 'border-red-500/60',
    compreGainPerKill: 1.5,
  },
  UEX: {
    label: 'UEX · 独断万古',
    badgeClass: 'bg-gradient-to-r from-amber-700/90 via-rose-700/90 to-amber-700/90 text-amber-100 border-amber-300/80',
    borderClass: 'border-amber-400/80',
    compreGainPerKill: 1,
  },
};

/**
 * Full Talent & Divine Abilities Catalog (414 uniquely named talents across R → UEX):
 *   R: 100 | SR: 80 | SSR: 60 | UR: 50 | EX: 40 | EX+: 30 | EX++: 20 | EX+++: 30 | UEX: 4
 *
 * Design Invariant:
 * - Zero talent strictly above SR (SSR, UR, EX, EX+, EX++, EX+++, UEX) can be unlocked directly by realm alone.
 * - Every talent above SR (and signature story SR talents like 柳神宝术) requires real gameplay
 *   achievements: full map exploration + hidden opportunities, puzzles, historical clues, boss defeats,
 *   skill mastery, or technique mastery.
 */
export const TALENTS: Record<string, TalentDefinition> = {
  // =========================================================================
  // PART A: 《完美世界 × 遮天》MOD — 13阶核心进阶链（绑定对应剧情线探索、隐藏机缘与解谜）
  // =========================================================================
  tal_mod_hand_of_heaven: {
    id: 'tal_mod_hand_of_heaven',
    name: '上苍之手',
    tier: 'R',
    chainGroup: 'tahua_chain',
    chainOrder: 1,
    minRealmIndex: 10,
    obtainMode: 'exploration_unlock',
    unlockSource: '完成【古迹探索】序章「赤焰山脉·古铜器残片异象」勘察后觉醒（他化自在链 第 1 阶）',
    unlockGate: {
      requiredExplorationNodes: ['node_v1_prologue_relic'],
    },
    description: '至尊骨孕育的初阶攻伐神通，祭出如苍穹倾覆，一掌镇压万钧煞气。',
    effectSummary: 'ATK +18% · DEF +12% · 命中率 +8%',
    bonuses: { atkPct: 0.18, defPct: 0.12, hitRatePct: 0.08 },
    modId: 'perfect_zhetian',
  },
  tal_mod_willow_art: {
    id: 'tal_mod_willow_art',
    name: '柳神宝术',
    tier: 'SR',
    chainGroup: 'tahua_chain',
    chainOrder: 2,
    prereqTalentId: 'tal_mod_hand_of_heaven',
    prereqComprehension: 60,
    minRealmIndex: 13,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '必须完成【古迹探索】第2站「石村」所有探索、隐藏机缘（含夜半焦柳光雨）与古石祭坛解谜，且「上苍之手」感悟≥60%后解锁（他化自在链 第 2 阶）',
    unlockGate: {
      requiredMapAllExploration: ['stone_village'],
      requiredPuzzles: ['puz_sv_altar_pillars', 'puz_sv_hidden_willow_rain'],
    },
    description: '古柳新生枝条蕴含的秩序神链，生机与伐戮并存，垂落万千青霞护体。',
    effectSummary: 'HP +35% · DEF +30% · 基础修炼速率 +25% · 灵力上限 +25%',
    bonuses: { maxHpPct: 0.35, defPct: 0.3, cultivationRatePct: 0.25, maxQiPct: 0.25 },
    modId: 'perfect_zhetian',
  },
  tal_mod_kunpeng_art: {
    id: 'tal_mod_kunpeng_art',
    name: '鲲鹏宝术',
    tier: 'SSR',
    chainGroup: 'tahua_chain',
    chainOrder: 3,
    prereqTalentId: 'tal_mod_willow_art',
    prereqComprehension: 65,
    minRealmIndex: 16,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成【古迹探索】第5站「北海鲲鹏巢外海」全部探索与隐藏宝库解谜，且「柳神宝术」感悟≥65%后解锁（他化自在链 第 3 阶）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_nest'],
      requiredPuzzles: ['puz_kp_yinyang_array', 'puz_kp_hidden_vault_seal'],
    },
    description: '太古十凶鲲鹏无上极速与阴阳双相宝术，化鲲潜渊、振鹏裂空，攻伐迅疾无双。',
    effectSummary: 'ATK +65% · 暴击伤害 +45% · 命中率 +25% · 技能经验倍率 +35%',
    bonuses: { atkPct: 0.65, critDmgPct: 0.45, hitRatePct: 0.25, skillXpMultPct: 0.35 },
    modId: 'perfect_zhetian',
  },
  tal_mod_thunder_emperor_art: {
    id: 'tal_mod_thunder_emperor_art',
    name: '雷帝宝术',
    tier: 'UR',
    chainGroup: 'tahua_chain',
    chainOrder: 4,
    prereqTalentId: 'tal_mod_kunpeng_art',
    prereqComprehension: 70,
    minRealmIndex: 18,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成【古迹探索】第3站「大荒深处」全部探索、隐藏十凶残碑解谜，且「鲲鹏宝术」感悟≥70%后解锁（他化自在链 第 4 阶）',
    unlockGate: {
      requiredMapAllExploration: ['great_wilderness'],
      requiredPuzzles: ['puz_gw_ancient_stele', 'puz_gw_baiduan_key', 'puz_gw_hidden_ten_fiends'],
    },
    description: '执掌诸天劫雷的无上雷道宝术，引九霄天罚洗礼肉身与神识，破尽一切邪妄。',
    effectSummary: 'ATK +110% · 暴击伤害 +80% · 神识强度 +70% · 基础修炼速率 +55%',
    bonuses: { atkPct: 1.1, critDmgPct: 0.8, spiritSensePct: 0.7, cultivationRatePct: 0.55 },
    modId: 'perfect_zhetian',
  },
  tal_mod_true_dragon_art: {
    id: 'tal_mod_true_dragon_art',
    name: '真龙宝术',
    tier: 'EX',
    chainGroup: 'tahua_chain',
    chainOrder: 5,
    prereqTalentId: 'tal_mod_thunder_emperor_art',
    prereqComprehension: 75,
    minRealmIndex: 20,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成【古迹探索】第4站「百断山秘境」全部探索与五行封印/古镜隐藏解谜，且「雷帝宝术」感悟≥75%后解锁（他化自在链 第 5 阶）',
    unlockGate: {
      requiredMapAllExploration: ['baiduan_mountain'],
      requiredPuzzles: ['puz_bd_five_elements_seal', 'puz_bd_ancient_stele_align', 'puz_bd_hidden_mirror_echo'],
    },
    description: '十凶之首真龙一脉散手与逆鳞大道，龙威震慑万域，肉身气血与攻击倍增。',
    effectSummary: 'ATK +180% · HP +160% · DEF +140% · 暴击伤害 +110%',
    bonuses: { atkPct: 1.8, maxHpPct: 1.6, defPct: 1.4, critDmgPct: 1.1 },
    modId: 'perfect_zhetian',
  },
  tal_mod_qilin_art: {
    id: 'tal_mod_qilin_art',
    name: '麒麟宝术',
    tier: 'EX+',
    chainGroup: 'tahua_chain',
    chainOrder: 6,
    prereqTalentId: 'tal_mod_true_dragon_art',
    prereqComprehension: 75,
    minRealmIndex: 22,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成第二卷「北海外围」与「鲲鹏巢外围」全部探索与隐藏机缘，且「真龙宝术」感悟≥75%后解锁（他化自在链 第 6 阶）',
    unlockGate: {
      requiredMapAllExploration: ['beihai_outer', 'kunpeng_outer_nest'],
    },
    description: '瑞兽麒麟所承仙古圣道，踏步生莲，祥瑞加身，大幅催升修为吸纳与技能领悟。',
    effectSummary: 'HP +220% · 灵力上限 +220% · 基础修炼速率 +160% · 技能经验倍率 +140%',
    bonuses: { maxHpPct: 2.2, maxQiPct: 2.2, cultivationRatePct: 1.6, skillXpMultPct: 1.4 },
    modId: 'perfect_zhetian',
  },
  tal_mod_body_as_seed: {
    id: 'tal_mod_body_as_seed',
    name: '以身为种',
    tier: 'EX+',
    chainGroup: 'tahua_chain',
    chainOrder: 7,
    prereqTalentId: 'tal_mod_qilin_art',
    prereqComprehension: 80,
    minRealmIndex: 23,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成第二卷「鲲鹏外殿」全探索并勘破「百断山十凶残纹」与「仙古纪元断代碑文」古史线索，且「麒麟宝术」感悟≥80%后解锁（他化自在链 第 7 阶）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_outer_hall'],
      requiredClues: ['clue_baiduan_ten_vicious', 'clue_xiangu_war_stele'],
    },
    description: '摒弃外借仙种之法，以自身肉壳为道种、开启人体无穷门户，万劫不磨。',
    effectSummary: 'ATK +240% · DEF +260% · HP +280% · 神识强度 +180%',
    bonuses: { atkPct: 2.4, defPct: 2.6, maxHpPct: 2.8, spiritSensePct: 1.8 },
    modId: 'perfect_zhetian',
  },
  tal_mod_immortal_scripture: {
    id: 'tal_mod_immortal_scripture',
    name: '不灭经',
    tier: 'EX+',
    chainGroup: 'tahua_chain',
    chainOrder: 8,
    prereqTalentId: 'tal_mod_body_as_seed',
    prereqComprehension: 80,
    minRealmIndex: 24,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成第二卷「鲲鹏核心区域」全探索与传承古碑解谜，且「以身为种」感悟≥80%后解锁（他化自在链 第 8 阶）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_core_zone'],
      requiredPuzzles: ['puz_v2_kpc_inheritance_stele'],
    },
    description: '乱古炼体至高古经，锤炼不朽元神与金刚仙骨，肉身成帝之基。',
    effectSummary: 'HP +320% · DEF +320% · 灵力上限 +240% · 命中率 +120%',
    bonuses: { maxHpPct: 3.2, defPct: 3.2, maxQiPct: 2.4, hitRatePct: 1.2 },
    modId: 'perfect_zhetian',
  },
  tal_mod_grass_sword_art: {
    id: 'tal_mod_grass_sword_art',
    name: '草灭剑诀',
    tier: 'EX++',
    chainGroup: 'tahua_chain',
    chainOrder: 9,
    prereqTalentId: 'tal_mod_immortal_scripture',
    prereqComprehension: 85,
    minRealmIndex: 25,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '完成「鲲鹏试炼秘殿」全探索、十凶鲲鹏传承达 3 阶并勘破「帝关边荒战矛」线索，且「不灭经」感悟≥85%后解锁（他化自在链 第 9 阶）',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_trial_sanctum'],
      requiredKunpengStage: 3,
      requiredClues: ['clue_imperial_pass_spear'],
    },
    description: '九叶剑草绝世杀伐剑诀，一株草斩尽日月星辰，剑意贯穿诸天星域。',
    effectSummary: 'ATK +420% · 暴击伤害 +320% · 命中率 +200% · 神识强度 +240%',
    bonuses: { atkPct: 4.2, critDmgPct: 3.2, hitRatePct: 2.0, spiritSensePct: 2.4 },
    modId: 'perfect_zhetian',
  },
  tal_mod_bell_of_time: {
    id: 'tal_mod_bell_of_time',
    name: '岁月之钟',
    tier: 'EX++',
    chainGroup: 'tahua_chain',
    chainOrder: 10,
    prereqTalentId: 'tal_mod_grass_sword_art',
    prereqComprehension: 85,
    minRealmIndex: 26,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '勘破「紫山帝钟回响」与「界海堤坝脚印」古史线索、击败「安澜投影」与「苍帝」，且「草灭剑诀」感悟≥85%后解锁（他化自在链 第 10 阶）',
    unlockGate: {
      requiredClues: ['clue_purple_mountain_bell', 'clue_sea_dam_footprints'],
      requiredDefeatedBosses: ['anlan_projection', 'special_boss_cangdi'],
    },
    description: '叩响时光长河之古钟，凝滞敌手纪元寿元，加速自身万载苦修一瞬悟道。',
    effectSummary: '基础修炼速率 +380% · 技能经验倍率 +350% · DEF +360% · 灵力上限 +380%',
    bonuses: { cultivationRatePct: 3.8, skillXpMultPct: 3.5, defPct: 3.6, maxQiPct: 3.8 },
    modId: 'perfect_zhetian',
  },
  tal_mod_willow_method: {
    id: 'tal_mod_willow_method',
    name: '柳神法',
    tier: 'EX+++',
    chainGroup: 'tahua_chain',
    chainOrder: 11,
    prereqTalentId: 'tal_mod_bell_of_time',
    prereqComprehension: 90,
    minRealmIndex: 27,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '贯通石村全探索、勘破「石村焦柳异象」与「终极古地」古史线索并击败「鸿帝」「羽帝」，且「岁月之钟」感悟≥90%后解锁（他化自在链 第 11 阶）',
    unlockGate: {
      requiredMapAllExploration: ['stone_village'],
      requiredClues: ['clue_stone_village_willow', 'clue_ultimate_ancient_land'],
      requiredDefeatedBosses: ['special_boss_hongdi', 'special_boss_yudi'],
    },
    description: '祖祭灵演化诸天轮回之极道帝法，涅槃重生、万法不侵，撑开一方古界生灭。',
    effectSummary: 'ATK +560% · HP +600% · DEF +560% · 基础修炼速率 +480% · 神识强度 +480%',
    bonuses: {
      atkPct: 5.6,
      maxHpPct: 6.0,
      defPct: 5.6,
      cultivationRatePct: 4.8,
      spiritSensePct: 4.8,
    },
    modId: 'perfect_zhetian',
  },
  tal_mod_tahua_quasi: {
    id: 'tal_mod_tahua_quasi',
    name: '他化自在大法-准帝版',
    tier: 'EX+++',
    chainGroup: 'tahua_chain',
    chainOrder: 12,
    prereqTalentId: 'tal_mod_willow_method',
    prereqComprehension: 95,
    minRealmIndex: 28,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '斩灭界海黑暗四巨头（苍帝、鸿帝、羽帝、灭世老人）、十凶鲲鹏传承达 4 阶，且「柳神法」感悟≥95%后解锁（他化自在链 第 12 阶）',
    unlockGate: {
      requiredDefeatedBosses: [
        'special_boss_cangdi',
        'special_boss_hongdi',
        'special_boss_yudi',
        'special_boss_mieshi',
      ],
      requiredKunpengStage: 4,
    },
    description: '初具雏形的无上帝法，可化古今强敌、借岁月留影助战，已隐隐触及时间长河因果。',
    effectSummary: 'ATK +720% · HP +720% · DEF +700% · 暴击伤害 +600% · 灵力上限 +650% · 命中率 +500%',
    bonuses: {
      atkPct: 7.2,
      maxHpPct: 7.2,
      defPct: 7.0,
      critDmgPct: 6.0,
      maxQiPct: 6.5,
      hitRatePct: 5.0,
    },
    modId: 'perfect_zhetian',
  },
  tal_mod_tahua_eternal: {
    id: 'tal_mod_tahua_eternal',
    name: '他化自在大法-独断万古版',
    tier: 'UEX',
    unique: true,
    chainGroup: 'tahua_chain',
    chainOrder: 13,
    prereqTalentId: 'tal_mod_tahua_quasi',
    prereqComprehension: 100,
    minRealmIndex: 28,
    obtainMode: 'exploration_unlock',
    unlockSource:
      '击败终极古地「尸骸仙帝」、完成鲲鹏核心区与试炼秘殿全探索并勘破「终极古地」古史，且「他化自在大法-准帝版」感悟 100% 后觉醒（唯一，不可重复获取）',
    unlockGate: {
      requiredDefeatedBosses: ['special_boss_corpse_emperor'],
      requiredClues: ['clue_ultimate_ancient_land'],
      requiredMapAllExploration: ['kunpeng_core_zone', 'kunpeng_trial_sanctum'],
    },
    description:
      '《完美世界》中荒天帝石昊修炼并最终完善的无上帝法，能够化万物、化岁月、化强者，突破时空与因果限制，堪称玄幻界最强神通。（唯一，不可重复获取，仙帝 / 祭道级底牌）他化万古，召 4 尊自身投影，古今同伐，可借时光重聚肉身。',
    effectSummary:
      'ATK+1000% · 气血上限+1000% · 命中率+1000% · 技能经验倍率+1000% · DEF+1000% · 灵力上限+1000% · 暴击伤害+1000% · 基础修炼速率+1000% · 神识强度+1000%',
    bonuses: {
      atkPct: 10.0,
      maxHpPct: 10.0,
      hitRatePct: 10.0,
      skillXpMultPct: 10.0,
      defPct: 10.0,
      maxQiPct: 10.0,
      critDmgPct: 10.0,
      cultivationRatePct: 10.0,
      spiritSensePct: 10.0,
    },
    modId: 'perfect_zhetian',
  },

  // =========================================================================
  // PART B: 《完美世界 × 遮天》MOD — 仙帝秘境特殊 BOSS 掉落与古史探索 EX+++ & UEX 神通
  // =========================================================================
  tal_mod_tutian_secret: {
    id: 'tal_mod_tutian_secret',
    name: '屠天秘术',
    tier: 'EX+++',
    obtainMode: 'boss_drop',
    dropBossId: 'special_boss_butcher',
    unlockSource: '击败仙帝级特殊 BOSS「屠夫」概率掉落',
    description: '屠夫以杀证道所悟之绝世秘术，一刀剖开诸天界壁，专克不朽诡异源血。',
    effectSummary: 'ATK +620% · 暴击伤害 +580% · 命中率 +420%',
    bonuses: { atkPct: 6.2, critDmgPct: 5.8, hitRatePct: 4.2 },
    modId: 'perfect_zhetian',
  },
  tal_mod_burial_origin: {
    id: 'tal_mod_burial_origin',
    name: '葬土始源',
    tier: 'EX+++',
    obtainMode: 'boss_drop',
    dropBossId: 'special_boss_burial_lord',
    unlockSource: '击败仙帝级特殊 BOSS「葬主」概率掉落',
    description: '起源古葬地的无上葬经，埋葬纪元、孕育新生，令肉身与灵海近乎不死不灭。',
    effectSummary: 'HP +680% · DEF +640% · 灵力上限 +520%',
    bonuses: { maxHpPct: 6.8, defPct: 6.4, maxQiPct: 5.2 },
    modId: 'perfect_zhetian',
  },
  tal_mod_swallow_heaven: {
    id: 'tal_mod_swallow_heaven',
    name: '吞天魔功',
    tier: 'EX+++',
    obtainMode: 'boss_drop',
    dropBossId: 'special_boss_ruthless_empress',
    unlockSource: '击败仙帝级特殊 BOSS「狠人大帝」概率掉落',
    description: '以凡体吞纳万道本源、逆天蜕变混沌体的禁忌帝经，修炼与攻伐齐飞。',
    effectSummary: 'ATK +660% · 基础修炼速率 +620% · 技能经验倍率 +550%',
    bonuses: { atkPct: 6.6, cultivationRatePct: 6.2, skillXpMultPct: 5.5 },
    modId: 'perfect_zhetian',
  },
  tal_mod_undying_heaven: {
    id: 'tal_mod_undying_heaven',
    name: '不灭天功',
    tier: 'EX+++',
    obtainMode: 'boss_drop',
    dropBossId: 'special_boss_ruthless_empress',
    unlockSource: '击败仙帝级特殊 BOSS「狠人大帝」概率掉落',
    description: '自旧壳中蜕出新生仙胎，一念花开、君临天下，万古血脉重塑不朽。',
    effectSummary: 'HP +660% · DEF +620% · 暴击伤害 +540% · 神识强度 +520%',
    bonuses: { maxHpPct: 6.6, defPct: 6.2, critDmgPct: 5.4, spiritSensePct: 5.2 },
    modId: 'perfect_zhetian',
  },
  tal_mod_wushi_scripture: {
    id: 'tal_mod_wushi_scripture',
    name: '无始经',
    tier: 'EX+++',
    obtainMode: 'boss_drop',
    dropBossId: 'special_boss_wushi_emperor',
    unlockSource: '击败仙帝级特殊 BOSS「无始大帝」概率掉落',
    description: '先天圣体道胎至高无上帝经，仙路尽头谁为峰，一见无始道成空。',
    effectSummary: 'ATK +680% · DEF +640% · 灵力上限 +640% · 神识强度 +600%',
    bonuses: { atkPct: 6.8, defPct: 6.4, maxQiPct: 6.4, spiritSensePct: 6.0 },
    modId: 'perfect_zhetian',
  },
  tal_mod_wushi_bell: {
    id: 'tal_mod_wushi_bell',
    name: '无始钟',
    tier: 'EX+++',
    obtainMode: 'boss_drop',
    dropBossId: 'special_boss_wushi_emperor',
    unlockSource: '击败仙帝级特殊 BOSS「无始大帝」概率掉落',
    description: '镇压时光与万界虚空的先天混沌帝钟神通，钟波所过万物归寂。',
    effectSummary: 'HP +640% · DEF +700% · 命中率 +540% · 暴击伤害 +520%',
    bonuses: { maxHpPct: 6.4, defPct: 7.0, hitRatePct: 5.4, critDmgPct: 5.2 },
    modId: 'perfect_zhetian',
  },
  tal_mod_reincarnation_art: {
    id: 'tal_mod_reincarnation_art',
    name: '轮回天功',
    tier: 'EX+++',
    obtainMode: 'boss_drop',
    dropBossId: 'special_boss_cao_yusheng',
    unlockSource: '击败仙帝级特殊 BOSS「曹雨生」概率掉落',
    description: '九世轮回印凝成的长生天功，每一世皆刻道果，生生不息、越战越强。',
    effectSummary: 'HP +650% · 基础修炼速率 +640% · 技能经验倍率 +600% · 灵力上限 +580%',
    bonuses: { maxHpPct: 6.5, cultivationRatePct: 6.4, skillXpMultPct: 6.0, maxQiPct: 5.8 },
    modId: 'perfect_zhetian',
  },
  tal_mod_pollen_path: {
    id: 'tal_mod_pollen_path',
    name: '花粉路',
    tier: 'UEX',
    unique: true,
    obtainMode: 'boss_drop',
    dropBossId: 'special_boss_pollen_empress',
    unlockSource: '击败仙帝级特殊 BOSS「花粉帝」概率掉落（唯一，不可重复获取）',
    description:
      '花粉帝所创映照诸天万界的进化大道，以一株花粉圣树接引诸天能量，一念花开即演化无尽大世界，与荒之体系并立万古。',
    effectSummary:
      'ATK+920% · HP+950% · DEF+920% · 灵力上限+960% · 暴击伤害+900% · 命中率+900% · 修炼速率+960% · 技能经验+900% · 神识+950%',
    bonuses: {
      atkPct: 9.2,
      maxHpPct: 9.5,
      defPct: 9.2,
      maxQiPct: 9.6,
      critDmgPct: 9.0,
      hitRatePct: 9.0,
      cultivationRatePct: 9.6,
      skillXpMultPct: 9.0,
      spiritSensePct: 9.5,
    },
    modId: 'perfect_zhetian',
  },

  // Extra Mod EX+++ lore talents — strictly exploration/clue/boss gated (zero realm-only unlocks!)
  tal_mod_six_reincarnation_fist: {
    id: 'tal_mod_six_reincarnation_fist',
    name: '六道轮回天功',
    tier: 'EX+++',
    obtainMode: 'exploration_unlock',
    unlockSource: '勘破「轮回印记残碑」与「仙古纪元断代碑文」线索并击败黑暗准仙帝「苍帝」后解锁',
    unlockGate: {
      requiredClues: ['clue_duande_reincarnation_seal', 'clue_xiangu_war_stele'],
      requiredDefeatedBosses: ['special_boss_cangdi'],
    },
    description: '融合六种极道宝术的盖世拳印，六道齐转可碾碎仙王法身。',
    effectSummary: 'ATK +580% · 暴击伤害 +500% · 命中率 +400%',
    bonuses: { atkPct: 5.8, critDmgPct: 5.0, hitRatePct: 4.0 },
    modId: 'perfect_zhetian',
  },
  tal_mod_phoenix_nirvana: {
    id: 'tal_mod_phoenix_nirvana',
    name: '真凰不死涅槃术',
    tier: 'EX+++',
    obtainMode: 'exploration_unlock',
    unlockSource: '完成「鲲鹏核心区域」全探索与隐藏机缘、十凶传承达 3 阶并击败「鸿帝」后解锁',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_core_zone'],
      requiredKunpengStage: 3,
      requiredDefeatedBosses: ['special_boss_hongdi'],
    },
    description: '真凰浴火重生的无上长生神通，气血越盛战意愈狂。',
    effectSummary: 'HP +620% · DEF +540% · 基础修炼速率 +460%',
    bonuses: { maxHpPct: 6.2, defPct: 5.4, cultivationRatePct: 4.6 },
    modId: 'perfect_zhetian',
  },
  tal_mod_xingtian_battle_soul: {
    id: 'tal_mod_xingtian_battle_soul',
    name: '天角蚁极力神通',
    tier: 'EX+++',
    obtainMode: 'exploration_unlock',
    unlockSource: '通关「鲲鹏试炼秘殿」全探索与终极悟道解谜，并击败「灭世老人」后解锁',
    unlockGate: {
      requiredMapAllExploration: ['kunpeng_trial_sanctum'],
      requiredPuzzles: ['puz_v2_kpt_final_comprehension'],
      requiredDefeatedBosses: ['special_boss_mieshi'],
    },
    description: '十凶天角蚁一脉的纯力极境，举手投足崩裂星河。',
    effectSummary: 'ATK +640% · DEF +580% · HP +560%',
    bonuses: { atkPct: 6.4, defPct: 5.8, maxHpPct: 5.6 },
    modId: 'perfect_zhetian',
  },

  // =========================================================================
  // PART C: 基础游戏原版核心天赋神通（R/SR 可境界领悟，SSR 及以上全部绑定实战/技能/功法试炼）
  // =========================================================================
  tal_base_sword_heart: {
    id: 'tal_base_sword_heart',
    name: '先天剑心通明',
    tier: 'R',
    minRealmIndex: 2,
    obtainMode: 'realm_unlock',
    unlockSource: '炼气境起于天赋神通界面觉醒',
    description: '生具澄澈剑心，挥刃凝锋，领悟武学与剑道事半功倍。',
    effectSummary: 'ATK +15% · 命中率 +8% · 技能经验倍率 +12%',
    bonuses: { atkPct: 0.15, hitRatePct: 0.08, skillXpMultPct: 0.12 },
  },
  tal_base_iron_marrow: {
    id: 'tal_base_iron_marrow',
    name: '玄骨易髓体',
    tier: 'SR',
    minRealmIndex: 6,
    obtainMode: 'realm_unlock',
    unlockSource: '后天圆满起觉醒',
    description: '筋骨如玄铁铸就，气血浑厚，抗击打能力远胜同阶武者。',
    effectSummary: 'HP +32% · DEF +28% · 基础修炼速率 +18%',
    bonuses: { maxHpPct: 0.32, defPct: 0.28, cultivationRatePct: 0.18 },
  },
  tal_base_five_el_spirit: {
    id: 'tal_base_five_el_spirit',
    name: '五行通灵道体',
    tier: 'SSR',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败【云雾灵脉】首领「云雾蛟龙」且「五行修炼」技能达 Lv.15 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['mist_jade_dragon'],
      requiredSkills: { fiveElements: 15 },
    },
    description: '金木水火土五行灵气自发环绕周身，吐纳修炼与法力池大幅扩张。',
    effectSummary: '灵力上限 +60% · 基础修炼速率 +55% · 神识强度 +45%',
    bonuses: { maxQiPct: 0.6, cultivationRatePct: 0.55, spiritSensePct: 0.45 },
  },
  tal_base_astral_eye: {
    id: 'tal_base_astral_eye',
    name: '太虚破妄神瞳',
    tier: 'UR',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败高阶古墟首领「九州古战残灵」、身法达 Lv.40 且 2 门功法达 30 重后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['xiangu_war_remnant'],
      requiredSkills: { footwork: 40 },
      requiredTechniqueLevel: { minLevel: 30, count: 2 },
    },
    description: '一眼洞穿虚空阵纹与敌手破绽，攻伐精准致命。',
    effectSummary: 'ATK +105% · 暴击伤害 +85% · 命中率 +65% · 神识强度 +80%',
    bonuses: { atkPct: 1.05, critDmgPct: 0.85, hitRatePct: 0.65, spiritSensePct: 0.8 },
  },
  tal_base_star_river_body: {
    id: 'tal_base_star_river_body',
    name: '周天星辰法身',
    tier: 'EX',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「天外古王虚影」、炼体与引气达 Lv.55 且 3 门功法达 45 重后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['anlan_projection'],
      requiredSkills: { defense: 55, qiBreathing: 55 },
      requiredTechniqueLevel: { minLevel: 45, count: 3 },
    },
    description: '引三百六十五颗主星之力淬炼法身，攻防一体、气吞星海。',
    effectSummary: 'ATK +170% · DEF +160% · HP +175% · 灵力上限 +140%',
    bonuses: { atkPct: 1.7, defPct: 1.6, maxHpPct: 1.75, maxQiPct: 1.4 },
  },
  tal_base_chaos_embryo: {
    id: 'tal_base_chaos_embryo',
    name: '鸿蒙混沌道胎',
    tier: 'EX+',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「古星禁区黑影」与「诡异仙尊·第一尊」且丹道达 Lv.70 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['forbidden_zone_shadow', 'end_xianzun_1'],
      requiredSkills: { alchemy: 70 },
    },
    description: '胸腹蕴养一缕鸿蒙清气，万法亲和，修炼与悟道一日千里。',
    effectSummary: 'ATK +250% · HP +260% · 基础修炼速率 +220% · 技能经验倍率 +200%',
    bonuses: { atkPct: 2.5, maxHpPct: 2.6, cultivationRatePct: 2.2, skillXpMultPct: 2.0 },
  },
  tal_base_sky_sever_intent: {
    id: 'tal_base_sky_sever_intent',
    name: '斩道裂穹剑意',
    tier: 'EX++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「无尽星海残王」与「诡异仙王·第一尊」且剑术达 Lv.80 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['sea_king_remnant', 'end_xianwang_1'],
      requiredSkills: { swordsmanship: 80 },
    },
    description: '斩断枷锁与法则束缚的极道剑意，破防凌厉无匹。',
    effectSummary: 'ATK +400% · 暴击伤害 +340% · 命中率 +220% · 神识强度 +260%',
    bonuses: { atkPct: 4.0, critDmgPct: 3.4, hitRatePct: 2.2, spiritSensePct: 2.6 },
  },

  // 10 原版核心 EX+++ 神通（全部绑定高阶诡异首领战果与技能/功法试炼，纯净模式可独立闭环达成仙帝前置）
  tal_base_ex3_taiyi_sword: {
    id: 'tal_base_ex3_taiyi_sword',
    name: '太乙诛邪御剑典',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异仙尊·第一尊」至「第三尊」且剑术达 Lv.85 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_xianzun_1', 'end_xianzun_3'],
      requiredSkills: { swordsmanship: 85 },
    },
    description: '以仙尊道果化生万千飞剑，剑光纵横九天十地。',
    effectSummary: 'ATK +520% · 暴击伤害 +420% · 命中率 +360%',
    bonuses: { atkPct: 5.2, critDmgPct: 4.2, hitRatePct: 3.6 },
  },
  tal_base_ex3_xuanhuang_aegis: {
    id: 'tal_base_ex3_xuanhuang_aegis',
    name: '玄黄母气镇世诀',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异仙尊·第五尊」且锻造与炼体达 Lv.85 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_xianzun_5'],
      requiredSkills: { forging: 85, defense: 85 },
    },
    description: '垂落玄黄母气瀑布护体，万法难伤其分毫。',
    effectSummary: 'DEF +560% · HP +580% · 灵力上限 +420%',
    bonuses: { defPct: 5.6, maxHpPct: 5.8, maxQiPct: 4.2 },
  },
  tal_base_ex3_nine_heavens_thunder: {
    id: 'tal_base_ex3_nine_heavens_thunder',
    name: '九霄紫薇神雷律',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异仙尊·第七尊」与「天外古王虚影」且引气达 Lv.85 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_xianzun_7', 'anlan_projection'],
      requiredSkills: { qiBreathing: 85 },
    },
    description: '代天行罚、号令紫薇天雷，涤荡诸天诡异煞气。',
    effectSummary: 'ATK +540% · 神识强度 +480% · 暴击伤害 +440%',
    bonuses: { atkPct: 5.4, spiritSensePct: 4.8, critDmgPct: 4.4 },
  },
  tal_base_ex3_yin_yang_furnace: {
    id: 'tal_base_ex3_yin_yang_furnace',
    name: '阴阳造化熔天炉',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异仙尊·第十尊」且炼丹与五行吐纳达 Lv.88 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_xianzun_10'],
      requiredSkills: { alchemy: 88, fiveElements: 88 },
    },
    description: '以天地为炉、阴阳为炭，炼化敌手攻势反哺自身修为。',
    effectSummary: 'HP +580% · 灵力上限 +560% · 基础修炼速率 +480%',
    bonuses: { maxHpPct: 5.8, maxQiPct: 5.6, cultivationRatePct: 4.8 },
  },
  tal_base_ex3_void_dominion: {
    id: 'tal_base_ex3_void_dominion',
    name: '太虚空间真解',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异仙王·第三尊」且身法达 Lv.90 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_xianwang_3'],
      requiredSkills: { footwork: 90 },
    },
    description: '缩地成寸、咫尺天涯，以空间法则折叠杀机。',
    effectSummary: '命中率 +480% · 闪避率 +180% · ATK +550%',
    bonuses: { hitRatePct: 4.8, dodgeRatePct: 1.8, atkPct: 5.5 },
  },
  tal_base_ex3_five_virtues_cycle: {
    id: 'tal_base_ex3_five_virtues_cycle',
    name: '五行大衍归藏录',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异仙王·第六尊」且采矿/采药/伐木均达 Lv.88 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_xianwang_6'],
      requiredSkills: { mining: 88, herbalism: 88, woodcutting: 88 },
    },
    description: '五行相生永动不绝，令技艺熟练与功法参悟暴涨。',
    effectSummary: '技能经验倍率 +520% · 基础修炼速率 +500% · 灵力上限 +540%',
    bonuses: { skillXpMultPct: 5.2, cultivationRatePct: 5.0, maxQiPct: 5.4 },
  },
  tal_base_ex3_primordial_soul: {
    id: 'tal_base_ex3_primordial_soul',
    name: '太素元神不朽篇',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异仙王·第十尊」且引气与五行达 Lv.92 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_xianwang_10'],
      requiredSkills: { qiBreathing: 92, fiveElements: 92 },
    },
    description: '元神寄托虚空大道，一念覆盖星海，神识镇压万邪。',
    effectSummary: '神识强度 +640% · 灵力上限 +600% · DEF +560%',
    bonuses: { spiritSensePct: 6.4, maxQiPct: 6.0, defPct: 5.6 },
  },
  tal_base_ex3_blood_ocean_body: {
    id: 'tal_base_ex3_blood_ocean_body',
    name: '万劫不磨圣血经',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异准仙帝·第三尊」与「暗渊准帝回影」且炼体达 Lv.95 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_quasidi_3', 'dark_quasi_emperor_echo'],
      requiredSkills: { defense: 95 },
    },
    description: '滴血重生、气血如汪洋沸腾，强横体魄硬撼道祖神威。',
    effectSummary: 'HP +660% · DEF +620% · ATK +540%',
    bonuses: { maxHpPct: 6.6, defPct: 6.2, atkPct: 5.4 },
  },
  tal_base_ex3_time_sands: {
    id: 'tal_base_ex3_time_sands',
    name: '光阴长河定世书',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异准仙帝·第七尊」且至少 3 门功法修至 80 重后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_quasidi_7'],
      requiredTechniqueLevel: { minLevel: 80, count: 3 },
    },
    description: '借光阴流速凝练道果，刹那芳华抵得上凡俗万载苦修。',
    effectSummary: '基础修炼速率 +620% · 技能经验倍率 +580% · 暴击伤害 +500%',
    bonuses: { cultivationRatePct: 6.2, skillXpMultPct: 5.8, critDmgPct: 5.0 },
  },
  tal_base_ex3_myriad_dao_blade: {
    id: 'tal_base_ex3_myriad_dao_blade',
    name: '万道归一斩天诀',
    tier: 'EX+++',
    obtainMode: 'challenge_unlock',
    unlockSource: '击败「诡异准仙帝·第十尊」且剑术与刀法达 Lv.95 后解锁',
    unlockGate: {
      requiredDefeatedBosses: ['end_quasidi_10'],
      requiredSkills: { swordsmanship: 95, bladecraft: 95 },
    },
    description: '融汇三千大道于一锋，所向披靡，破尽准仙帝之壁垒。',
    effectSummary: 'ATK +660% · 暴击伤害 +580% · 命中率 +520%',
    bonuses: { atkPct: 6.6, critDmgPct: 5.8, hitRatePct: 5.2 },
  },

  // 原版核心 UEX 神通（绑定终极试炼 + 前置圆满，绝非直接境界觉醒）
  tal_base_uex_primordial_origin: {
    id: 'tal_base_uex_primordial_origin',
    name: '太初万道归元诀',
    tier: 'UEX',
    unique: true,
    prereqTalentId: 'tal_base_ex3_myriad_dao_blade',
    prereqComprehension: 100,
    obtainMode: 'challenge_unlock',
    unlockSource:
      '击败「诡异准仙帝·第十尊」与「枯寂古帝残影」、累计斩灭 100 名准仙帝级首领，且「万道归一斩天诀」感悟 100% 后觉醒（唯一，不可重复获取）',
    unlockGate: {
      requiredDefeatedBosses: ['end_quasidi_10', 'corpse_emperor_remnant'],
      requiredBossCategoryKills: { quasidi: 100 },
      requiredTechniqueLevel: { minLevel: 80, count: 4 },
    },
    description:
      '立足太初未分之境，执掌万道归元与时空本源的无上神通，演化四象化身同伐诸敌，乃原版修仙体系登临仙帝之终极底牌。',
    effectSummary:
      'ATK+950% · 气血上限+950% · 命中率+950% · 技能经验倍率+950% · DEF+950% · 灵力上限+950% · 暴击伤害+950% · 基础修炼速率+950% · 神识强度+950%',
    bonuses: {
      atkPct: 9.5,
      maxHpPct: 9.5,
      hitRatePct: 9.5,
      skillXpMultPct: 9.5,
      defPct: 9.5,
      maxQiPct: 9.5,
      critDmgPct: 9.5,
      cultivationRatePct: 9.5,
      spiritSensePct: 9.5,
    },
  },

  // =========================================================================
  // PART D: 全九阶扩充神通库（补足基础九阶库）
  // =========================================================================
  ...EXPANDED_TALENTS,

  // =========================================================================
  // PART E: 《完美世界 × 遮天》MOD — 七大新增十一阶演化主线（原始真解/不灭肉身/荒芜剑主/六道轮回/仙道天帝/不灭天功/仙道无始，共77门）
  // =========================================================================
  ...EXTRA_CHAIN_TALENTS,
};

export const TALENT_LIST: TalentDefinition[] = Object.values(TALENTS);

export { MOD_TALENT_CHAINS_META };

export function getTalentChainIds(chainGroup: string): string[] {
  return TALENT_LIST.filter((t) => t.chainGroup === chainGroup)
    .sort((a, b) => (a.chainOrder ?? 0) - (b.chainOrder ?? 0))
    .map((t) => t.id);
}

export const TAHUA_CHAIN_IDS: string[] = getTalentChainIds('tahua_chain');
export const YUANSHI_CHAIN_IDS: string[] = getTalentChainIds('yuanshi_chain');
export const BUMIE_CHAIN_IDS: string[] = getTalentChainIds('bumie_chain');
export const HUANGWU_SWORD_CHAIN_IDS: string[] = getTalentChainIds('huangwu_sword_chain');
export const LIUDAO_CHAIN_IDS: string[] = getTalentChainIds('liudao_chain');
export const TIANDI_CHAIN_IDS: string[] = getTalentChainIds('tiandi_chain');
export const BUMIE_TIANGONG_CHAIN_IDS: string[] = getTalentChainIds('bumie_tiangong_chain');
export const WUSHI_CHAIN_IDS: string[] = getTalentChainIds('wushi_chain');

export const TALENT_CHAIN_IDS_MAP: Record<string, string[]> = {
  tahua_chain: TAHUA_CHAIN_IDS,
  yuanshi_chain: YUANSHI_CHAIN_IDS,
  bumie_chain: BUMIE_CHAIN_IDS,
  huangwu_sword_chain: HUANGWU_SWORD_CHAIN_IDS,
  liudao_chain: LIUDAO_CHAIN_IDS,
  tiandi_chain: TIANDI_CHAIN_IDS,
  bumie_tiangong_chain: BUMIE_TIANGONG_CHAIN_IDS,
  wushi_chain: WUSHI_CHAIN_IDS,
};


