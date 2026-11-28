import type {
  BossCategory,
  ModPackId,
  SkillId,
  TalentBonuses,
  TalentDefinition,
  TalentTier,
  TalentUnlockGate,
} from '../types';

/**
 * Expanded Talent & Divine Ability Catalog Builder.
 *
 * Adds 372 uniquely named, gameplay-gated talents across all 9 tiers so the full
 * catalog reaches exact target counts:
 *   R: 100 | SR: 80 | SSR: 60 | UR: 50 | EX: 40 | EX+: 30 | EX++: 20 | EX+++: 30 | UEX: 4
 *
 * Strict Rules:
 * 1) ZERO talent strictly above SR (SSR, UR, EX, EX+, EX++, EX+++, UEX) uses realm-only unlock.
 *    Every SSR..UEX talent requires concrete exploration completion, hidden nodes, puzzles,
 *    historical clues, boss kills, skill mastery, or technique mastery.
 * 2) Zero crossover IP keywords appear in vanilla (!modId) talents.
 * 3) Every talent has a distinct Chinese name, cohesive flavor text, and balanced bonuses.
 */

interface BonusPreset {
  bonuses: TalentBonuses;
  summary: string;
}

function fmtBonuses(b: TalentBonuses): string {
  const parts: string[] = [];
  if (b.atkPct) parts.push(`ATK +${Math.round(b.atkPct * 100)}%`);
  if (b.defPct) parts.push(`DEF +${Math.round(b.defPct * 100)}%`);
  if (b.maxHpPct) parts.push(`HP +${Math.round(b.maxHpPct * 100)}%`);
  if (b.maxQiPct) parts.push(`灵力上限 +${Math.round(b.maxQiPct * 100)}%`);
  if (b.critDmgPct) parts.push(`暴击伤害 +${Math.round(b.critDmgPct * 100)}%`);
  if (b.hitRatePct) parts.push(`命中率 +${Math.round(b.hitRatePct * 100)}%`);
  if (b.dodgeRatePct) parts.push(`闪避率 +${Math.round(b.dodgeRatePct * 100)}%`);
  if (b.cultivationRatePct) parts.push(`基础修炼速率 +${Math.round(b.cultivationRatePct * 100)}%`);
  if (b.skillXpMultPct) parts.push(`技能经验倍率 +${Math.round(b.skillXpMultPct * 100)}%`);
  if (b.spiritSensePct) parts.push(`神识强度 +${Math.round(b.spiritSensePct * 100)}%`);
  if (b.critRateFlat) parts.push(`暴击率 +${(b.critRateFlat * 100).toFixed(1)}%`);
  return parts.join(' · ');
}

function makePreset(tier: TalentTier, archetypeIdx: number): BonusPreset {
  const scaleMap: Record<TalentTier, number> = {
    R: 0.03,
    SR: 0.07,
    SSR: 0.14,
    UR: 0.24,
    EX: 0.4,
    'EX+': 0.62,
    'EX++': 0.95,
    'EX+++': 1.65,
    UEX: 9.2,
  };
  const s = scaleMap[tier];
  const r2 = (v: number) => Math.round(v * 1000) / 1000;
  let b: TalentBonuses;
  switch (archetypeIdx % 8) {
    case 0:
      b = { atkPct: r2(s * 1.1), critDmgPct: r2(s * 0.8), hitRatePct: r2(s * 0.5) };
      break;
    case 1:
      b = { maxHpPct: r2(s * 1.2), defPct: r2(s * 1.0), maxQiPct: r2(s * 0.6) };
      break;
    case 2:
      b = { cultivationRatePct: r2(s * 1.15), skillXpMultPct: r2(s * 0.95), maxQiPct: r2(s * 0.7) };
      break;
    case 3:
      b = { atkPct: r2(s * 0.9), dodgeRatePct: r2(Math.min(0.45, s * 0.45)), hitRatePct: r2(s * 0.8) };
      break;
    case 4:
      b = { spiritSensePct: r2(s * 1.15), maxQiPct: r2(s * 0.95), critDmgPct: r2(s * 0.7) };
      break;
    case 5:
      b = { atkPct: r2(s * 0.85), defPct: r2(s * 0.85), maxHpPct: r2(s * 0.95) };
      break;
    case 6:
      b = { skillXpMultPct: r2(s * 1.2), spiritSensePct: r2(s * 0.9), cultivationRatePct: r2(s * 0.85) };
      break;
    default:
      b = {
        atkPct: r2(s * 0.95),
        maxHpPct: r2(s * 0.9),
        critDmgPct: r2(s * 0.85),
        critRateFlat: r2(Math.min(0.06, 0.005 + s * 0.025)),
      };
      break;
  }
  return { bonuses: b, summary: fmtBonuses(b) };
}

interface GateTemplate {
  obtainMode: TalentDefinition['obtainMode'];
  minRealmIndex?: number;
  unlockSource: string;
  unlockGate?: TalentUnlockGate;
}

// =========================================================================
// Name Banks — 100% distinct authentic Chinese Wuxia / Xianxia names
// =========================================================================

// Vanilla R: 79 names (total R = 1 base + 1 mod + 79 vanilla + 19 mod = 100)
const VANILLA_R_NAMES: string[] = [
  '清风疾步', '铁骨初成', '青竹剑意', '灵犀吐息', '松涛凝神', '寒潭静心', '赤阳暖脉', '厚土承力',
  '百草识香', '金石辨脉', '长林听风', '沧浪渔心', '山野猎踪', '烈火锻魂', '丹炉初悟', '烟火烹灵',
  '疾风拂袖', '铜皮铁筋', '幽谷听泉', '落叶步法', '青霜掌劲', '流云身姿', '磐石桩功', '晨露淬目',
  '寒鸦夜视', '灵猿攀岩', '奔马耐力', '虎啸震气', '鹤翼轻身', '龟息藏神', '蛇行诡步', '鹰击长空',
  '赤铜护体', '精铁凝锋', '青木回春', '玄水润脉', '离火焚浊', '戊土镇岳', '太白剑芒', '苍松劲气',
  '流沙卸力', '冰心澄澈', '霹雳指劲', '开碑裂石', '分水断流', '御风轻跃', '沉渊蓄势', '惊鸿一瞥',
  '明察秋毫', '气贯长虹', '百炼筋骨', '七星踏斗', '八方藏锋', '九曲回肠', '十步一杀', '千斤坠势',
  '灵泉涤尘', '紫竹听雨', '孤峰观雪', '晓月凝华', '暮鼓醒神', '晨钟固元', '飞花摘叶', '踏雪无痕',
  '铁砂磨掌', '金钟雏形', '回风拂柳', '拨云见日', '枯木逢春', '滴水穿石', '聚沙成塔', '火中取栗',
  '寒梅傲骨', '翠柏长青', '白驹过隙', '沧海遗珠', '灵台微光', '丹田初温', '经脉通泰',
];

// Mod R: 19 names (tied to Stone Village / Crimson Mountain / early exploration)
const MOD_R_NAMES: string[] = [
  '焦柳微芒', '骨汤锻体', '石屋引气', '祭坛观纹', '古鼎淬血', '猎兽辨踪', '荒狼敏觉', '赤猪蛮力',
  '青铜残息', '山林潜影', '兽骨刻符', '村口听风', '幼鹏初啼', '赤焰残火', '断碑感气', '药鼎暖脉',
  '太古蛮劲', '石林疾行', '荒村守心',
];

// Vanilla SR: 63 names (total SR = 1 base + 1 mod + 63 vanilla + 15 mod = 80)
const VANILLA_SR_NAMES: string[] = [
  '百锻剑骨', '玄铁重锋', '凌波微影', '紫气东来', '青莲护体', '寒冰真气', '烈焰掌罡', '厚土玄盾',
  '神农百草眼', '寻龙点矿脉', '御木灵心', '沧溟钓月手', '万兽伏威', '天工淬器魂', '九转控火术', '玉膳养元诀',
  '七杀刀意', '惊雷剑势', '金刚伏魔身', '魅影鬼步', '归元吐纳法', '五行调和诀', '剑气化虹', '刀芒断岳',
  '拳意崩山', '步踏星辉', '灵脉贯通', '气海扩张', '破甲锥锋', '卸甲柔劲', '冰魄寒霜体', '纯阳赤血脉',
  '苍穹鹰瞳', '灵狐幻影', '玄龟镇海甲', '白虎庚金爪', '青龙乙木息', '朱雀离火羽', '玄武癸水幕', '麒麟祥瑞步',
  '追风夺命刺', '落日挽弓势', '星火燎原诀', '碧海潮生曲', '高山流水意', '孤松立崖志', '雷动九天响', '电掣长空闪',
  '剑鸣龙吟', '刀劈华山', '掌镇四海', '指碎星河', '元气生生', '真罡护脉', '灵台清明', '慧眼识宝',
  '玄阴聚灵', '天罡正气', '地煞重压', '风雷双翼', '水火既济', '金木交锋', '灵光灌顶',
];

// Mod SR: 15 names (Stone Village / Great Wilderness early nodes)
const MOD_SR_NAMES: string[] = [
  '焦柳护魂纹', '药谷赤血息', '荒林狩王意', '铁猿碎石劲', '金狮裂空吼', '青鹏掠风翼', '恶蛟翻江力', '石村祭坛印',
  '古莽踏荒步', '兽骨宝纹身', '赤血淬灵脉', '石昊切磋悟', '裂空初感应', '太古遗种血', '古柳嫩芽生',
];

// Vanilla SSR: 43 names (total SSR = 1 base + 1 mod + 43 vanilla + 15 mod = 60)
const VANILLA_SSR_NAMES: string[] = [
  '青莲剑歌', '霸刀斩海', '不动明王身', '缩地游龙步', '紫霄引灵决', '太阴玄冰体', '太阳真火脉', '五行生灭环',
  '万剑归宗势', '断浪绝空刀', '碎星霸王拳', '踏虚无影遁', '九幽凝神眸', '玉清蕴灵海', '天工铸圣心', '丹道通玄悟',
  '山海采集灵', '玄黄护道罡', '天雷淬骨体', '沧溟御水诀', '焚天煮海意', '乙木长青树', '庚金破妄剑', '戊土乾坤印',
  '星斗移形步', '北斗七星阵', '南斗注生符', '太极两仪盾', '八卦演天机', '四象镇魔印', '剑心澄明境', '刀魂不灭意',
  '气血狼烟体', '灵识化丝术', '御风凌绝顶', '寒渊锁龙印', '赤霞映日身', '灵台映星河', '百脉归源诀', '万法破邪瞳',
  '玄霜裂地斩', '烈阳焚空枪', '苍穹御剑魂',
];

// Mod SSR: 15 names (Great Wilderness / Baiduan Mountain / Beihai Outer explorations & hidden nodes)
const MOD_SSR_NAMES: string[] = [
  '大荒兽纹秘印', '赤血药谷真元', '裂空妖尊爪意', '百断药田灵息', '断山五行古印', '骨镜映照神瞳', '太古金鹏羽影',
  '十凶遗脉初醒', '北海踏浪寒罡', '沉船古图灵识', '海兽巢穴狩魂', '沉碑潮汐符文', '海底阵纹共鸣', '火国赤羽真炎',
  '银鹏破空羽芒',
];

// Vanilla UR: 35 names (total UR = 1 base + 1 mod + 35 vanilla + 13 mod = 50)
const VANILLA_UR_NAMES: string[] = [
  '太虚剑域', '天刀破界', '不朽金刚体', '九霄御风遁', '五行造化灵', '星辰引渡法', '九幽冥火瞳', '碧落黄泉掌',
  '混元一气罩', '玄天斩灵剑', '万象森罗印', '太古神山身', '天河倒卷诀', '紫薇帝星眸', '青帝长生木', '白帝杀伐金',
  '黑帝玄冥水', '赤帝焚世火', '黄帝厚德土', '两仪微尘阵', '三才聚灵台', '六合归元功', '七魄镇魂灯', '八荒六合劲',
  '九霄引雷旗', '天罡北斗剑', '太素凝神镜', '太始化气炉', '无极生灭指', '乾坤颠倒步', '山河社稷图', '日月同辉体',
  '寒星破晓枪', '焚城灭国刀', '万法归流脉',
];

// Mod UR: 13 names (Baiduan Mountain full / Kunpeng Nest / Beihai Outer full / Kunpeng Outer Nest)
const MOD_UR_NAMES: string[] = [
  '百断星碑道纹', '鲲鹏外巢羽铠', '古祭坛符阵心', '残碑太古剑痕', '海眼潮汐真解', '阴阳鱼阵悟道', '鲲鹏残翼极速',
  '百断古猿神力', '仙古残魂战意', '火桑林赤霞印', '大荒十凶残谱', '北冥玄冰寒瞳', '太古秘库金羽',
];

// Vanilla EX: 27 names (total EX = 1 base + 1 mod + 27 vanilla + 11 mod = 40)
const VANILLA_EX_NAMES: string[] = [
  '周天剑道法域', '裂空绝灭圣刀', '不灭圣躯法相', '虚空瞬影神遁', '五行混沌灵海', '九天十地神雷', '太初剑骨觉醒', '万法不侵玄甲',
  '星海吞灵大法', '阴阳逆转神轮', '天罚灭世剑光', '沧溟镇海仙印', '大日如来金身', '玄冰封界仙瞳', '乾坤炼天大阵', '诸天星斗剑阵',
  '混沌青莲法身', '太虚神识天网', '万道熔炉心法', '破界穿云神枪', '斩因果绝情刀', '九转涅槃圣体', '归墟吞噬黑洞', '太上忘情道心',
  '造化玉碟残悟', '三千大道剑心', '星河璀璨灵躯',
];

// Mod EX: 11 names (Volume 2 Outer Hall / Core Zone / Trials / Clues)
const MOD_EX_NAMES: string[] = [
  '阴阳石门阵韵', '图腾石柱极意', '鲲鹏遗魂试炼', '核心传承碑悟', '极速扶摇九万', '力撼沧溟古印', '真凰秘痕火种',
  '鲲鹏阴阳双相', '仙古断代战血', '天神书院古法', '边荒古矛杀气',
];

// Vanilla EX+: 19 names (total EX+ = 1 base + 3 mod + 19 vanilla + 7 mod = 30)
const VANILLA_EX1_NAMES: string[] = [
  '太上仙剑道果', '混元斩仙魔刀', '不朽仙金圣体', '光阴缩地神通', '五行本源仙脉', '紫霄都天神雷', '万劫金身不坏', '星穹大道法眼',
  '太虚归墟剑意', '鸿蒙紫气护道', '三清造化仙胎', '九幽黄泉剑域', '大罗法则烙印', '乾坤鼎镇仙体', '太一东皇钟韵', '无量劫火神通',
  '星海无涯灵识', '万古剑冢共鸣', '太极混沌仙图',
];

// Mod EX+: 7 names (Volume 2 Trial Sanctum / Ten Fiends Kunpeng Stage 3 / Imperial Pass / Clues)
const MOD_EX1_NAMES: string[] = [
  '十凶鲲鹏真羽', '帝关血战枪魂', '界海堤坝脚印', '紫山古钟余音', '禁区荒古道印', '乱古斩我明道', '仙王临九天相',
];

// Vanilla EX++: 11 names (total EX++ = 1 base + 2 mod + 11 vanilla + 6 mod = 20)
const VANILLA_EX2_NAMES: string[] = [
  '诛仙四剑真意', '开天辟地斧魂', '永恒不灭道躯', '时空褶皱神步', '万法归源仙海', '九霄混沌劫雷',
  '诸天星域剑图', '太初元始道瞳', '阴阳太极圣境', '乾坤无极法印', '不朽神识天穹',
];

// Mod EX++: 6 names (Zhetian / Sea of Realms / High Clues & Bosses)
const MOD_EX2_NAMES: string[] = [
  '青铜仙殿古韵', '万物母气鼎意', '虚空大帝镜纹', '轮回古印真解', '原始帝城碑影', '黑暗动乱平劫',
];

// Vanilla EX+++: 5 names (total EX+++ = 10 base + 12 mod + 5 vanilla + 3 mod = 30)
const VANILLA_EX3_NAMES: string[] = [
  '鸿蒙开天剑典', '永恒不朽帝躯', '太初时空道轮', '诸天因果律令', '万界归墟神瞳',
];

// Mod EX+++: 3 names
const MOD_EX3_NAMES: string[] = [
  '苍帝灭世劫指', '鸿帝寂灭剑光', '灭世紫电神印',
];

// =========================================================================
// Gate Libraries (100% real verified IDs from maps, exploration, clues, bosses)
// =========================================================================

const VANILLA_SKILLS_ALL: { id: SkillId; label: string }[] = [
  { id: 'mining', label: '采矿' },
  { id: 'woodcutting', label: '伐木' },
  { id: 'herbalism', label: '采药' },
  { id: 'hunting', label: '狩猎' },
  { id: 'fishing', label: '垂钓' },
  { id: 'alchemy', label: '炼丹' },
  { id: 'forging', label: '锻造' },
  { id: 'cooking', label: '烹饪' },
  { id: 'swordsmanship', label: '剑法' },
  { id: 'bladecraft', label: '刀法' },
  { id: 'fistcraft', label: '拳掌' },
  { id: 'footwork', label: '身法' },
  { id: 'internalQi', label: '内功' },
  { id: 'qiBreathing', label: '灵气吐纳' },
  { id: 'fiveElements', label: '五行修炼' },
];

const VANILLA_EARLY_MOBS: { id: string; label: string }[] = [
  { id: 'wild_rabbit', label: '野兔' },
  { id: 'mountain_pheasant', label: '山鸡' },
  { id: 'bamboo_wolf', label: '青竹恶狼' },
  { id: 'wild_boar', label: '獠牙野猪' },
  { id: 'bandit_scout', label: '黑风喽啰' },
  { id: 'bandit_elite', label: '黑风头目' },
  { id: 'mine_rat', label: '噬铁地鼠' },
  { id: 'mine_sentry', label: '矿洞傀儡' },
  { id: 'rock_wolf', label: '玄岩孤狼' },
  { id: 'crimson_beast', label: '赤焰妖兽' },
  { id: 'spirit_wood_treant', label: '灵雾树妖' },
];

const VANILLA_MID_BOSSES: { id: string; label: string }[] = [
  { id: 'venom_snake_boss', label: '青竹毒蟒王' },
  { id: 'bandit_chief', label: '黑风寨主' },
  { id: 'mine_guardian', label: '矿脉石守卫' },
  { id: 'stone_golem_king', label: '玄石傀儡王' },
  { id: 'crimson_demon_lord', label: '赤焰妖王' },
  { id: 'mist_jade_dragon', label: '灵雾青蛟' },
];

const VANILLA_HIGH_BOSSES: { id: string; label: string }[] = [
  { id: 'xiangu_war_remnant', label: '古仙战场残影' },
  { id: 'exotic_supreme_projection', label: '域外至尊投影' },
  { id: 'anlan_projection', label: '天外古王虚影' },
  { id: 'forbidden_zone_shadow', label: '禁地古尊暗影' },
  { id: 'sea_king_remnant', label: '瀚海古王残影' },
  { id: 'dark_quasi_emperor_echo', label: '暗渊准帝回响' },
  { id: 'corpse_emperor_remnant', label: '太初道劫·无上仙帝投影' },
];

function buildVanillaRGate(idx: number): GateTemplate {
  const mode = idx % 4;
  if (mode === 0) {
    const sk = VANILLA_SKILLS_ALL[idx % 13];
    const lvl = 3 + ((idx * 3) % 18);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `将【${sk.label}】修炼至 Lv.${lvl} 后觉醒`,
      unlockGate: { requiredSkills: { [sk.id]: lvl } },
    };
  }
  if (mode === 1) {
    const mob = VANILLA_EARLY_MOBS[idx % VANILLA_EARLY_MOBS.length];
    const cnt = 5 + ((idx * 5) % 25);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `累计击败 ${cnt} 只【${mob.label}】后领悟觉醒`,
      unlockGate: { requiredMonsterKills: [{ monsterId: mob.id, count: cnt }] },
    };
  }
  if (mode === 2) {
    const realmReq = 1 + (idx % 9);
    return {
      obtainMode: 'realm_unlock',
      minRealmIndex: realmReq,
      unlockSource: `凡人武侠历练达对应境界即可于天赋神通界面感悟觉醒`,
    };
  }
  const qIds = [
    { id: 'q_main_1_first_weapon', label: '初入江湖：趁手兵器' },
    { id: 'q_main_2_bamboo_hunt', label: '竹林除害' },
    { id: 'q_side_gather_craft', label: '百工之始：采矿锻造' },
    { id: 'q_main_3_realm_break', label: '破境淬体' },
    { id: 'q_main_4_bandit_chief', label: '清剿黑风寨' },
  ];
  const q = qIds[idx % qIds.length];
  return {
    obtainMode: 'challenge_unlock',
    unlockSource: `完成江湖任务【${q.label}】后领悟觉醒`,
    unlockGate: { requiredQuests: [q.id] },
  };
}

function buildModRGate(idx: number): GateTemplate {
  const svNodes = [
    { id: 'node_v1_prologue_relic', label: '赤焰山脉·无名古铜残器' },
    { id: 'node_sv_chief_talk', label: '石村·拜访石云峰老族长' },
    { id: 'node_sv_willow_core', label: '石村·核心调查焦黑老柳' },
    { id: 'node_sv_gate_altar', label: '石村·村南古石祭坛' },
    { id: 'node_sv_side_shihao', label: '石村·与少年石昊演武切磋' },
    { id: 'node_sv_side_hunter_prep', label: '石村·协助石林虎整备猎具' },
    { id: 'node_sv_side_bone_cauldron', label: '石村·青铜药鼎洗礼观摩' },
  ];
  const n = svNodes[idx % svNodes.length];
  return {
    obtainMode: 'exploration_unlock',
    unlockSource: `完成【古迹探索】节点「${n.label}」后领悟觉醒`,
    unlockGate: { requiredExplorationNodes: [n.id] },
  };
}

function buildVanillaSRGate(idx: number): GateTemplate {
  const mode = idx % 4;
  if (mode === 0) {
    const boss = VANILLA_MID_BOSSES[idx % VANILLA_MID_BOSSES.length];
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `击败区域首领【${boss.label}】后领悟觉醒`,
      unlockGate: { requiredDefeatedBosses: [boss.id] },
    };
  }
  if (mode === 1) {
    const sk = VANILLA_SKILLS_ALL[idx % 13];
    const lvl = 15 + ((idx * 4) % 25);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `将【${sk.label}】修炼至 Lv.${lvl} 后觉醒`,
      unlockGate: { requiredSkills: { [sk.id]: lvl } },
    };
  }
  if (mode === 2) {
    const mob = VANILLA_EARLY_MOBS[idx % VANILLA_EARLY_MOBS.length];
    const cnt = 30 + ((idx * 7) % 60);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `累计击败 ${cnt} 只【${mob.label}】磨砺战意后觉醒`,
      unlockGate: { requiredMonsterKills: [{ monsterId: mob.id, count: cnt }] },
    };
  }
  const techLvl = 10 + ((idx * 3) % 20);
  return {
    obtainMode: 'challenge_unlock',
    unlockSource: `将任意 1 门武学功法参悟至 ${techLvl} 重后觉醒`,
    unlockGate: { requiredTechniqueLevel: { minLevel: techLvl, count: 1 } },
  };
}

function buildModSRGate(idx: number): GateTemplate {
  const gates: GateTemplate[] = [
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成【古迹探索】第2站「石村」所有探索与隐藏机缘后解锁',
      unlockGate: { requiredMapAllExploration: ['stone_village'] },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '破解石村隐藏谜题「夜半焦柳光雨」与「古石祭坛」后解锁',
      unlockGate: { requiredPuzzles: ['puz_sv_altar_pillars', 'puz_sv_hidden_willow_rain'] },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成大荒主线节点「大荒古道初探」与「狩猎营地整备」后解锁',
      unlockGate: { requiredExplorationNodes: ['node_gw_enter_trail', 'node_gw_hunt_camp'] },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成大荒支线「少年指引的赤血药谷」与「金鬃狮巢」后解锁',
      unlockGate: { requiredExplorationNodes: ['node_gw_side_herb_valley', 'node_gw_side_lion_nest'] },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '实地勘破历史异象「村口焦黑老柳」与「石林轮回碑」后解锁',
      unlockGate: { requiredClues: ['clue_stone_village_willow', 'clue_stone_valley_reincarnation_stele'] },
    },
  ];
  return gates[idx % gates.length];
}

// Strict Non-Realm Gates for SSR (NO realm_unlock!)
function buildVanillaSSRGate(idx: number): GateTemplate {
  const mode = idx % 4;
  if (mode === 0) {
    const boss = VANILLA_MID_BOSSES[idx % VANILLA_MID_BOSSES.length];
    const sk = VANILLA_SKILLS_ALL[idx % VANILLA_SKILLS_ALL.length];
    const lvl = 28 + ((idx * 3) % 22);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `击败【${boss.label}】并将【${sk.label}】修至 Lv.${lvl} 后解锁`,
      unlockGate: {
        requiredDefeatedBosses: [boss.id],
        requiredSkills: { [sk.id]: lvl },
      },
    };
  }
  if (mode === 1) {
    const boss = VANILLA_MID_BOSSES[(idx + 2) % VANILLA_MID_BOSSES.length];
    const mob = VANILLA_EARLY_MOBS[idx % VANILLA_EARLY_MOBS.length];
    const cnt = 60 + ((idx * 11) % 90);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `击败【${boss.label}】并累计斩杀 ${cnt} 只【${mob.label}】后解锁`,
      unlockGate: {
        requiredDefeatedBosses: [boss.id],
        requiredMonsterKills: [{ monsterId: mob.id, count: cnt }],
      },
    };
  }
  if (mode === 2) {
    const techLvl = 25 + ((idx * 3) % 25);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `完成主线任务【破武入道】且将 2 门功法参悟至 ${techLvl} 重后解锁`,
      unlockGate: {
        requiredQuests: ['q_main_5_immortal_path'],
        requiredTechniqueLevel: { minLevel: techLvl, count: 2 },
      },
    };
  }
  const sk1 = VANILLA_SKILLS_ALL[idx % 5]; // gathering
  const sk2 = VANILLA_SKILLS_ALL[5 + (idx % 10)];
  const l1 = 30 + ((idx * 2) % 20);
  const l2 = 25 + ((idx * 3) % 20);
  return {
    obtainMode: 'challenge_unlock',
    unlockSource: `将【${sk1.label}】修至 Lv.${l1} 且【${sk2.label}】修至 Lv.${l2} 后解锁`,
    unlockGate: { requiredSkills: { [sk1.id]: l1, [sk2.id]: l2 } },
  };
}

function buildModSSRGate(idx: number): GateTemplate {
  const gates: GateTemplate[] = [
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成【古迹探索】第3站「大荒」所有探索与隐藏机缘后解锁',
      unlockGate: { requiredMapAllExploration: ['great_wilderness'] },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '破解大荒全部古碑解谜与隐藏十凶谜题后解锁',
      unlockGate: {
        requiredPuzzles: ['puz_gw_ancient_stele', 'puz_gw_baiduan_key', 'puz_gw_hidden_ten_fiends'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成大荒隐藏探索「古碑暗刻」与「裂空崖底药窟」后解锁',
      unlockGate: { requiredExplorationNodes: ['node_gw_hidden_ancient_tablet', 'node_gw_hidden_cave'] },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成【古迹探索】第4站「百断山」入口与五行古印探索后解锁',
      unlockGate: {
        requiredExplorationNodes: ['node_bd_entry_gate', 'node_bd_puzzle_five_elements'],
        requiredPuzzles: ['puz_bd_five_elements_seal'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '击败大荒首领「裂空妖尊」并实地勘破「百断山十凶残痕」异象后解锁',
      unlockGate: {
        requiredDefeatedBosses: ['void_spirit_sovereign'],
        requiredClues: ['clue_baiduan_ten_vicious'],
      },
    },
  ];
  return gates[idx % gates.length];
}

// Strict Non-Realm Gates for UR
function buildVanillaURGate(idx: number): GateTemplate {
  const mode = idx % 3;
  if (mode === 0) {
    const boss = VANILLA_HIGH_BOSSES[idx % 4];
    const sk = VANILLA_SKILLS_ALL[idx % VANILLA_SKILLS_ALL.length];
    const lvl = 45 + ((idx * 3) % 25);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `击败高阶强敌【${boss.label}】并将【${sk.label}】修至 Lv.${lvl} 后解锁`,
      unlockGate: {
        requiredDefeatedBosses: [boss.id],
        requiredSkills: { [sk.id]: lvl },
      },
    };
  }
  if (mode === 1) {
    const boss = VANILLA_MID_BOSSES[3 + (idx % 3)];
    const techLvl = 45 + ((idx * 3) % 20);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `击败【${boss.label}】并将 3 门功法修炼至 ${techLvl} 重后解锁`,
      unlockGate: {
        requiredDefeatedBosses: [boss.id],
        requiredTechniqueLevel: { minLevel: techLvl, count: 3 },
      },
    };
  }
  const sk1 = VANILLA_SKILLS_ALL[idx % 5];
  const sk2 = VANILLA_SKILLS_ALL[8 + (idx % 7)];
  const l1 = 50 + ((idx * 2) % 20);
  const l2 = 45 + ((idx * 3) % 25);
  return {
    obtainMode: 'challenge_unlock',
    unlockSource: `将【${sk1.label}】修至 Lv.${l1} 且【${sk2.label}】修至 Lv.${l2} 后解锁`,
    unlockGate: { requiredSkills: { [sk1.id]: l1, [sk2.id]: l2 } },
  };
}

function buildModURGate(idx: number): GateTemplate {
  const gates: GateTemplate[] = [
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成【古迹探索】第4站「百断山」所有探索与隐藏骨镜机缘后解锁',
      unlockGate: {
        requiredMapAllExploration: ['baiduan_mountain'],
        requiredPuzzles: ['puz_bd_hidden_mirror_echo'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成第一卷终站「北海鲲鹏遗巢」全部探索与隐藏金羽秘库后解锁',
      unlockGate: {
        requiredMapAllExploration: ['kunpeng_nest'],
        requiredPuzzles: ['puz_kp_yinyang_array', 'puz_kp_hidden_vault_seal'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成第二卷「北海外围」所有海域探索与沉没石碑/阵纹解谜后解锁',
      unlockGate: {
        requiredMapAllExploration: ['beihai_outer'],
        requiredPuzzles: ['puz_v2_bh_sunken_stele', 'puz_v2_bh_seafloor_array'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '击败「百断山石猿」并实地勘破「仙古纪元断代碑文」异象后解锁',
      unlockGate: {
        requiredDefeatedBosses: ['baiduan_stone_ape'],
        requiredClues: ['clue_xiangu_war_stele'],
      },
    },
  ];
  return gates[idx % gates.length];
}

// Strict Non-Realm Gates for EX
function buildVanillaEXGate(idx: number): GateTemplate {
  const mode = idx % 3;
  if (mode === 0) {
    const xzIdx = 1 + (idx % 10);
    const bossId = `end_xianzun_${xzIdx}`;
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `击败诡异仙尊厄域第 ${xzIdx} 尊守关首领后领悟解锁`,
      unlockGate: { requiredDefeatedBosses: [bossId] },
    };
  }
  if (mode === 1) {
    const boss = VANILLA_HIGH_BOSSES[idx % VANILLA_HIGH_BOSSES.length];
    const techLvl = 60 + ((idx * 2) % 20);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `击败【${boss.label}】并将 3 门功法参悟至 ${techLvl} 重后解锁`,
      unlockGate: {
        requiredDefeatedBosses: [boss.id],
        requiredTechniqueLevel: { minLevel: techLvl, count: 3 },
      },
    };
  }
  const sk1 = VANILLA_SKILLS_ALL[idx % 5];
  const sk2 = VANILLA_SKILLS_ALL[13 + (idx % 2)]; // qiBreathing / fiveElements
  const l1 = 68 + ((idx * 2) % 18);
  const l2 = 45 + ((idx * 3) % 25);
  return {
    obtainMode: 'challenge_unlock',
    unlockSource: `将【${sk1.label}】修至 Lv.${l1} 且【${sk2.label}】修至 Lv.${l2} 后解锁`,
    unlockGate: { requiredSkills: { [sk1.id]: l1, [sk2.id]: l2 } },
  };
}

function buildModEXGate(idx: number): GateTemplate {
  const gates: GateTemplate[] = [
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成第二卷「鲲鹏巢外围」全部探索、古阵解谜与隐藏宝箱后解锁',
      unlockGate: {
        requiredMapAllExploration: ['kunpeng_outer_nest'],
        requiredPuzzles: ['puz_v2_kpo_altar_feathers', 'puz_v2_kpo_ancient_array'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成第二卷「鲲鹏巢外殿」全部探索与阴阳石门/图腾解谜后解锁',
      unlockGate: {
        requiredMapAllExploration: ['kunpeng_outer_hall'],
        requiredPuzzles: ['puz_v2_kph_yinyang_door', 'puz_v2_kph_totem_path'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '达成十凶鲲鹏传承第 2 阶并完成「北海外围」全探索后解锁',
      unlockGate: {
        requiredKunpengStage: 2,
        requiredMapAllExploration: ['beihai_outer'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '实地勘破「帝关残矛」与「界海堤坝脚印」古史异象后解锁',
      unlockGate: { requiredClues: ['clue_imperial_pass_spear', 'clue_sea_dam_footprints'] },
    },
  ];
  return gates[idx % gates.length];
}

// Strict Non-Realm Gates for EX+
function buildVanillaEX1Gate(idx: number): GateTemplate {
  if (idx % 2 === 0) {
    const xwIdx = 1 + (idx % 10);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `击败诡异仙王古渊第 ${xwIdx} 尊守关首领并将任意 4 门功法修至 70 重后解锁`,
      unlockGate: {
        requiredDefeatedBosses: [`end_xianwang_${xwIdx}`],
        requiredTechniqueLevel: { minLevel: 70, count: 4 },
      },
    };
  }
  const xzKills = 5 + (idx % 5) * 5;
  const sk = VANILLA_SKILLS_ALL[idx % VANILLA_SKILLS_ALL.length];
  return {
    obtainMode: 'challenge_unlock',
    unlockSource: `累计诛灭 ${xzKills} 次诡异仙尊首领且【${sk.label}】达 Lv.80 后解锁`,
    unlockGate: {
      requiredBossCategoryKills: { xianzun: xzKills },
      requiredSkills: { [sk.id]: 80 },
    },
  };
}

function buildModEX1Gate(idx: number): GateTemplate {
  const gates: GateTemplate[] = [
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成第二卷「鲲鹏巢核心区」全探索（含隐藏真凰秘痕）与传承古碑解谜后解锁',
      unlockGate: {
        requiredMapAllExploration: ['kunpeng_core_zone'],
        requiredPuzzles: ['puz_v2_kpc_inheritance_stele'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '通关第二卷「鲲鹏传承试炼殿」三大试炼并达成鲲鹏传承第 3 阶后解锁',
      unlockGate: {
        requiredMapAllExploration: ['kunpeng_trial_sanctum'],
        requiredKunpengStage: 3,
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '实地勘破「紫山古钟」与「荒古禁地鬼面」异象并击败「不朽之王·安澜历史投影」后解锁',
      unlockGate: {
        requiredClues: ['clue_purple_mountain_bell', 'clue_forbidden_ghost_mask'],
        requiredDefeatedBosses: ['anlan_projection'],
      },
    },
  ];
  return gates[idx % gates.length];
}

// Strict Non-Realm Gates for EX++
function buildVanillaEX2Gate(idx: number): GateTemplate {
  if (idx % 2 === 0) {
    const qdIdx = 1 + (idx % 10);
    return {
      obtainMode: 'challenge_unlock',
      unlockSource: `击败诡异道祖黑域第 ${qdIdx} 尊准仙帝首领且【灵气吐纳】达 Lv.85 后解锁`,
      unlockGate: {
        requiredDefeatedBosses: [`end_quasidi_${qdIdx}`],
        requiredSkills: { qiBreathing: 85 },
      },
    };
  }
  const xwKills = 10 + (idx % 5) * 10;
  return {
    obtainMode: 'challenge_unlock',
    unlockSource: `累计诛灭 ${xwKills} 次诡异仙王首领并将 4 门功法修至 85 重后解锁`,
    unlockGate: {
      requiredBossCategoryKills: { xianwang: xwKills },
      requiredTechniqueLevel: { minLevel: 85, count: 4 },
    },
  };
}

function buildModEX2Gate(idx: number): GateTemplate {
  const gates: GateTemplate[] = [
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '完成第二卷「鲲鹏巢核心区」与「试炼殿」全探索并击败「黑暗四帝·苍帝」后解锁',
      unlockGate: {
        requiredMapAllExploration: ['kunpeng_core_zone', 'kunpeng_trial_sanctum'],
        requiredDefeatedBosses: ['special_boss_cangdi'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '实地勘破「虚空血镜」与「轮回古印」并击败「黑暗四帝·鸿帝」后解锁',
      unlockGate: {
        requiredClues: ['clue_void_blood_mirror', 'clue_duande_reincarnation_seal'],
        requiredDefeatedBosses: ['special_boss_hongdi'],
      },
    },
    {
      obtainMode: 'exploration_unlock',
      unlockSource: '达成十凶鲲鹏传承第 4 阶并击败「黑暗四帝·羽帝」后解锁',
      unlockGate: {
        requiredKunpengStage: 4,
        requiredDefeatedBosses: ['special_boss_yudi'],
      },
    },
  ];
  return gates[idx % gates.length];
}

// Strict Non-Realm Gates for EX+++ (5 vanilla + 3 Mod)
function buildVanillaEX3Gate(idx: number): GateTemplate {
  const xdIdx = 1 + (idx % 5) * 2;
  const cat: BossCategory = idx % 2 === 0 ? 'quasidi' : 'xianwang';
  const catLabel = cat === 'quasidi' ? '准仙帝' : '仙王';
  return {
    obtainMode: 'challenge_unlock',
    unlockSource: `击败诡异仙帝荒墟第 ${xdIdx} 尊首领且累计诛灭 50 次诡异${catLabel}后解锁`,
    unlockGate: {
      requiredDefeatedBosses: [`end_xiandi_${xdIdx}`],
      requiredBossCategoryKills: { [cat]: 50 },
    },
  };
}

function buildModEX3Gate(idx: number): GateTemplate {
  const specials: { id: string; name: string }[] = [
    { id: 'special_boss_cangdi', name: '黑暗四帝·苍帝' },
    { id: 'special_boss_hongdi', name: '黑暗四帝·鸿帝' },
    { id: 'special_boss_mieshi', name: '黑暗四帝·灭世老人' },
  ];
  const sp = specials[idx % specials.length];
  return {
    obtainMode: 'exploration_unlock',
    unlockSource: `击败【${sp.name}】并完成第一卷「石村」与第二卷「鲲鹏传承试炼殿」全部探索后解锁`,
    unlockGate: {
      requiredDefeatedBosses: [sp.id],
      requiredMapAllExploration: ['stone_village', 'kunpeng_trial_sanctum'],
    },
  };
}

function buildGroup(
  names: string[],
  tier: TalentTier,
  idPrefix: string,
  descTemplate: (name: string) => string,
  gateBuilder: (idx: number) => GateTemplate,
  modId?: ModPackId
): Record<string, TalentDefinition> {
  const out: Record<string, TalentDefinition> = {};
  names.forEach((name, idx) => {
    const id = `${idPrefix}_${idx + 1}`;
    const preset = makePreset(tier, idx);
    const gate = gateBuilder(idx);
    out[id] = {
      id,
      name,
      tier,
      description: descTemplate(name),
      effectSummary: preset.summary,
      minRealmIndex: gate.minRealmIndex,
      unlockSource: gate.unlockSource,
      obtainMode: gate.obtainMode,
      unlockGate: gate.unlockGate,
      bonuses: preset.bonuses,
      ...(modId ? { modId } : {}),
    };
  });
  return out;
}

export const EXPANDED_TALENTS: Record<string, TalentDefinition> = {
  ...buildGroup(
    VANILLA_R_NAMES,
    'R',
    'tal_exp_base_r',
    (n) => `凡尘江湖历练中领悟的基础神通「${n}」，积微成著，稳固武道长生之基。`,
    buildVanillaRGate
  ),
  ...buildGroup(
    MOD_R_NAMES,
    'R',
    'tal_exp_mod_r',
    (n) => `于石村与赤焰遗迹探索中感悟的太古灵赋「${n}」，隐约带着一丝远古兽纹道韵。`,
    buildModRGate,
    'perfect_zhetian'
  ),
  ...buildGroup(
    VANILLA_SR_NAMES,
    'SR',
    'tal_exp_base_sr',
    (n) => `历经江湖厮杀与技艺淬炼成就的真意神通「${n}」，攻守兼备、威力不俗。`,
    buildVanillaSRGate
  ),
  ...buildGroup(
    MOD_SR_NAMES,
    'SR',
    'tal_exp_mod_sr',
    (n) => `深入石村秘境与大荒外林发掘出的太古真意「${n}」，蕴含苍莽遗种气血之力。`,
    buildModSRGate,
    'perfect_zhetian'
  ),
  ...buildGroup(
    VANILLA_SSR_NAMES,
    'SSR',
    'tal_exp_base_ssr',
    (n) => `唯经强敌试炼与百艺兼修方能触及的绝世神通「${n}」，令战力与悟道跃升。`,
    buildVanillaSSRGate
  ),
  ...buildGroup(
    MOD_SSR_NAMES,
    'SSR',
    'tal_exp_mod_ssr',
    (n) => `破解大荒古碑与百断山遗迹后传承的太古宝术「${n}」，可引动荒古符文镇压诸敌。`,
    buildModSSRGate,
    'perfect_zhetian'
  ),
  ...buildGroup(
    VANILLA_UR_NAMES,
    'UR',
    'tal_exp_base_ur',
    (n) => `横跨仙凡之隔、历经劫难试炼方成的高阶仙法「${n}」，一经催动气象万千。`,
    buildVanillaURGate
  ),
  ...buildGroup(
    MOD_UR_NAMES,
    'UR',
    'tal_exp_mod_ur',
    (n) => `于百断山秘境与北海遗巢深处寻获的远古仙法「${n}」，折射出乱古岁月的辉煌战意。`,
    buildModURGate,
    'perfect_zhetian'
  ),
  ...buildGroup(
    VANILLA_EX_NAMES,
    'EX',
    'tal_exp_base_ex',
    (n) => `斩灭高阶强敌、功法登峰造极方能开启的极道神通「${n}」，触及大道法则真谛。`,
    buildVanillaEXGate
  ),
  ...buildGroup(
    MOD_EX_NAMES,
    'EX',
    'tal_exp_mod_ex',
    (n) => `贯通北海鲲鹏巢外围与外殿秘阵后感悟的极道古法「${n}」，威力撼动星海。`,
    buildModEXGate,
    'perfect_zhetian'
  ),
  ...buildGroup(
    VANILLA_EX1_NAMES,
    'EX+',
    'tal_exp_base_ex1',
    (n) => `于诡异仙王古渊血战悟出的仙王级秘典「${n}」，全面拔升攻防与长生根基。`,
    buildVanillaEX1Gate
  ),
  ...buildGroup(
    MOD_EX1_NAMES,
    'EX+',
    'tal_exp_mod_ex1',
    (n) => `历尽鲲鹏核心试炼与帝关古史勘破后觉醒的仙王秘术「${n}」，映照太古十凶余威。`,
    buildModEX1Gate,
    'perfect_zhetian'
  ),
  ...buildGroup(
    VANILLA_EX2_NAMES,
    'EX++',
    'tal_exp_base_ex2',
    (n) => `直面准仙帝级黑暗强敌后凝炼出的禁断神通「${n}」，一念可断星河因果。`,
    buildVanillaEX2Gate
  ),
  ...buildGroup(
    MOD_EX2_NAMES,
    'EX++',
    'tal_exp_mod_ex2',
    (n) => `跨越乱古与后世古史禁区、击败黑暗巨头后领悟的准帝禁术「${n}」，镇压诸天动乱。`,
    buildModEX2Gate,
    'perfect_zhetian'
  ),
  ...buildGroup(
    VANILLA_EX3_NAMES,
    'EX+++',
    'tal_exp_base_ex3',
    (n) => `踏破诡异仙帝荒墟、历经万战淬炼而成的无上帝经「${n}」，乃证道仙帝之无上底牌。`,
    buildVanillaEX3Gate
  ),
  ...buildGroup(
    MOD_EX3_NAMES,
    'EX+++',
    'tal_exp_mod_ex3',
    (n) => `逆斩黑暗准仙帝并贯通石村至鲲鹏殿全古史探索后感悟的帝级秘经「${n}」。`,
    buildModEX3Gate,
    'perfect_zhetian'
  ),

  // Extra vanilla UEX (total UEX = 2 vanilla + 2 Mod = 4)
  tal_base_uex_chaos_origin: {
    id: 'tal_base_uex_chaos_origin',
    name: '鸿蒙太初混元帝经',
    tier: 'UEX',
    unique: true,
    obtainMode: 'challenge_unlock',
    unlockSource: '击败高原祭道厄土首领「诡异始祖·第一尊」、全采集与仙道技能达 Lv.90 且 5 门功法达 90 重后解锁（唯一，不可重复获取）',
    unlockGate: {
      requiredDefeatedBosses: ['end_jidao_1'],
      requiredSkills: { qiBreathing: 90, fiveElements: 90, mining: 90, alchemy: 90 },
      requiredTechniqueLevel: { minLevel: 90, count: 5 },
    },
    description:
      '立足鸿蒙未判、太初混元之极境，总纲诸天大道生灭循环，乃纯净修仙体系直面祭道厄土之无上底牌。',
    effectSummary:
      'ATK+920% · 气血上限+920% · 命中率+920% · 技能经验倍率+920% · DEF+920% · 灵力上限+920% · 暴击伤害+920% · 基础修炼速率+920% · 神识强度+920%',
    bonuses: {
      atkPct: 9.2,
      maxHpPct: 9.2,
      hitRatePct: 9.2,
      skillXpMultPct: 9.2,
      defPct: 9.2,
      maxQiPct: 9.2,
      critDmgPct: 9.2,
      cultivationRatePct: 9.2,
      spiritSensePct: 9.2,
    },
  },
};
