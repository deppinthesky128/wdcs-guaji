/**
 * 仙途道树 (Dao Tree) — 309 节点辐射状 BD 构筑星盘数据
 *
 * 拓扑 (确定性生成，任何时候调用结果完全一致)：
 *   - 1   个中心【道根】  (Lv0，免费常亮)
 *   - 4   条主干 × 63 节点 / 203 点   (剑 225° / 刀 315° / 身法 45° / 肉身 135°)
 *         · 核心金字塔 35 节点 / 112 点   (Lv1..Lv7 = 8/7/6/5/4/3/2)
 *         · 基础属性分支 16 节点 / 35 点 (5×Lv1 + 5×Lv2 + 4×Lv3 + 2×Lv4)
 *         · 左右专精羽翼 12 节点 / 56 点 (每侧 3×Lv4 + 2×Lv5 + 1×Lv6)
 *   - 4   条混合流派 × 14 节点 / 60 点 (2×Lv2 + 2×Lv3 + 4×Lv4 + 3×Lv5 + 2×Lv6 + 1×Lv7)
 *   合计 309 节点 / 1,052 点。
 *
 * 坐标系：SVG 逻辑坐标，x = r·cos(θ)，y = r·sin(θ)（y 轴向下，270° 为正上方）。
 * 规则：节点等级上限 1；cost === tier；Lv2+ 节点需 2 个前置已点亮（严格 2 合 1）。
 */
import type {
  DaoKeystoneFlag,
  DaoNodeKind,
  DaoTreeBonuses,
  DaoTreeNode,
  DaoTreeSubGroup,
  DaoTrunkId,
} from '../types';

export const DAO_ROOT_ID = 'dao_root';

export const DAO_TIER_RADIUS: Record<number, number> = {
  0: 0,
  1: 210,
  2: 370,
  3: 540,
  4: 720,
  5: 920,
  6: 1130,
  7: 1350,
};

export type DaoMainTrunkId = 'sword' | 'blade' | 'body' | 'agility';
export type DaoHybridId =
  | 'hybrid_blade_sword'
  | 'hybrid_blade_agility'
  | 'hybrid_body_agility'
  | 'hybrid_sword_body';

export const DAO_MAIN_TRUNKS: { id: DaoMainTrunkId; name: string; baseDeg: number }[] = [
  { id: 'sword', name: '剑道', baseDeg: 225 },
  { id: 'blade', name: '刀道', baseDeg: 315 },
  { id: 'agility', name: '身法', baseDeg: 45 },
  { id: 'body', name: '肉身', baseDeg: 135 },
];

export const DAO_HYBRIDS: {
  id: DaoHybridId;
  name: string;
  baseDeg: number;
  left: DaoMainTrunkId;
  right: DaoMainTrunkId;
}[] = [
  { id: 'hybrid_blade_sword', name: '刀剑', baseDeg: 270, left: 'sword', right: 'blade' },
  { id: 'hybrid_blade_agility', name: '刀影', baseDeg: 360, left: 'blade', right: 'agility' },
  { id: 'hybrid_body_agility', name: '灵体', baseDeg: 90, left: 'agility', right: 'body' },
  { id: 'hybrid_sword_body', name: '剑骨', baseDeg: 180, left: 'body', right: 'sword' },
];

export const DAO_TRUNK_LABELS: Record<DaoTrunkId, string> = {
  root: '道根',
  sword: '剑道',
  blade: '刀道',
  body: '肉身',
  agility: '身法',
  hybrid_blade_sword: '刀剑合流',
  hybrid_blade_agility: '刀影合流',
  hybrid_body_agility: '灵体合流',
  hybrid_sword_body: '剑骨合流',
};

const CORE_COUNTS: Record<number, number> = { 1: 8, 2: 7, 3: 6, 4: 5, 5: 4, 6: 3, 7: 2 };

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function polar(r: number, deg: number): { x: number; y: number } {
  const rad = (deg * Math.PI) / 180;
  return { x: round2(r * Math.cos(rad)), y: round2(r * Math.sin(rad)) };
}

function coreDeg(baseDeg: number, tier: number, j: number): number {
  const count = CORE_COUNTS[tier];
  const span = 52 - (tier - 1) * 4;
  return baseDeg - span / 2 + (count > 1 ? (j / (count - 1)) * span : span / 2);
}

export function coreNodeId(trunk: DaoMainTrunkId, tier: number, j: number): string {
  return `dao_${trunk}_core_t${tier}_${j}`;
}

function mergeBonuses(...list: DaoTreeBonuses[]): DaoTreeBonuses {
  const out: DaoTreeBonuses = {};
  for (const b of list) {
    for (const [k, v] of Object.entries(b) as [keyof DaoTreeBonuses, number][]) {
      if (typeof v !== 'number' || v === 0) continue;
      out[k] = round4((out[k] ?? 0) + v);
    }
  }
  return out;
}

function scaleBonuses(b: DaoTreeBonuses, mult: number): DaoTreeBonuses {
  const out: DaoTreeBonuses = {};
  for (const [k, v] of Object.entries(b) as [keyof DaoTreeBonuses, number][]) {
    if (typeof v !== 'number' || v === 0) continue;
    const isFlatAttr =
      k === 'strength' ||
      k === 'constitution' ||
      k === 'agility' ||
      k === 'boneRoot' ||
      k === 'comprehension' ||
      k === 'moveSpeed';
    out[k] = isFlatAttr ? Math.round(v * mult) : round4(v * mult);
  }
  return out;
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

// ----------------------------------------------------------------------------
// 文案格式化 (UI 与描述共用)
// ----------------------------------------------------------------------------

const BONUS_LABELS: Record<keyof DaoTreeBonuses, { label: string; pct: boolean; digits?: number }> = {
  atkPct: { label: '攻击', pct: true },
  defPct: { label: '防御', pct: true },
  maxHpPct: { label: '最大气血', pct: true },
  maxQiPct: { label: '最大内力', pct: true },
  critRateFlat: { label: '暴击率', pct: true, digits: 1 },
  critDmgPct: { label: '暴击伤害', pct: true },
  hitRatePct: { label: '命中', pct: true },
  dodgeRateFlat: { label: '闪避率', pct: true, digits: 1 },
  attackSpeedFlat: { label: '攻速', pct: false, digits: 2 },
  attackSpeedPct: { label: '攻速', pct: true },
  armorPenFlat: { label: '破甲', pct: true, digits: 1 },
  ignoreDefFlat: { label: '无视防御', pct: true, digits: 1 },
  ignoreCritRedFlat: { label: '无视暴伤抵抗', pct: true, digits: 1 },
  executeThresholdFlat: { label: '斩杀阈值', pct: true, digits: 1 },
  executeDmgFlat: { label: '斩杀增伤', pct: true },
  dmgReductionFlat: { label: '伤害减免', pct: true, digits: 1 },
  comboRateFlat: { label: '连击率', pct: true, digits: 1 },
  counterDmgFlat: { label: '反震系数', pct: true },
  swordQiPct: { label: '剑气伤害', pct: true },
  ignoreEnemyPenFlat: { label: '抵御敌方破防', pct: true, digits: 1 },
  ignoreEnemyTrueHitFlat: { label: '抵御敌方必中', pct: true, digits: 1 },
  hpRegenPctPerSec: { label: '每秒回复气血', pct: true, digits: 2 },
  cultivationRatePct: { label: '修炼速度', pct: true },
  maxDodgeCap: { label: '闪避上限', pct: true, digits: 1 },
  maxDmgReductionCap: { label: '减伤上限', pct: true, digits: 1 },
  maxAttackSpeedCap: { label: '攻速上限', pct: false, digits: 2 },
  maxArmorPenCap: { label: '破甲上限', pct: true, digits: 1 },
  strength: { label: '力量', pct: false },
  constitution: { label: '体魄', pct: false },
  agility: { label: '身法', pct: false },
  boneRoot: { label: '根骨', pct: false },
  comprehension: { label: '悟性', pct: false },
  moveSpeed: { label: '移速', pct: false },
};

export interface DaoBonusLine {
  key: keyof DaoTreeBonuses;
  text: string;
  positive: boolean;
}

export function describeDaoBonuses(b: DaoTreeBonuses): DaoBonusLine[] {
  const lines: DaoBonusLine[] = [];
  for (const [k, v] of Object.entries(b) as [keyof DaoTreeBonuses, number][]) {
    if (typeof v !== 'number' || v === 0) continue;
    const meta = BONUS_LABELS[k];
    if (!meta) continue;
    const sign = v > 0 ? '+' : '-';
    const abs = Math.abs(v);
    const valueText = meta.pct
      ? `${Number((abs * 100).toFixed(meta.digits ?? 0))}%`
      : `${Number(abs.toFixed(meta.digits ?? 0))}`;
    lines.push({ key: k, text: `${meta.label} ${sign}${valueText}`, positive: v > 0 });
  }
  return lines;
}

export function formatDaoBonuses(b: DaoTreeBonuses): string {
  return describeDaoBonuses(b)
    .map((l) => l.text)
    .join('，');
}

// ----------------------------------------------------------------------------
// 数值模板
// ----------------------------------------------------------------------------

interface MinorTpl {
  name: string;
  b: DaoTreeBonuses;
}

/** 核心 Lv1–Lv4 小节点模板（按 j 轮换；Lv3/Lv4 含代价） */
const CORE_MINOR_TEMPLATES: Record<DaoMainTrunkId, Record<1 | 2 | 3 | 4, MinorTpl[]>> = {
  sword: {
    1: [
      { name: '剑锋', b: { critRateFlat: 0.01 } },
      { name: '剑气', b: { swordQiPct: 0.04 } },
      { name: '剑势', b: { atkPct: 0.02 } },
    ],
    2: [
      { name: '剑芒', b: { critDmgPct: 0.06 } },
      { name: '剑罡', b: { swordQiPct: 0.06 } },
      { name: '剑影', b: { comboRateFlat: 0.01 } },
    ],
    3: [
      { name: '舍守', b: { atkPct: 0.04, defPct: -0.02 } },
      { name: '剑心', b: { critRateFlat: 0.015 } },
      { name: '剑魄', b: { critDmgPct: 0.08 } },
    ],
    4: [
      { name: '决绝', b: { atkPct: 0.06, defPct: -0.03 } },
      { name: '血锋', b: { critDmgPct: 0.12, maxHpPct: -0.02 } },
      { name: '剑潮', b: { swordQiPct: 0.12 } },
    ],
  },
  blade: {
    1: [
      { name: '刀锋', b: { armorPenFlat: 0.01 } },
      { name: '刀势', b: { atkPct: 0.02 } },
      { name: '刀煞', b: { executeDmgFlat: 0.03 } },
    ],
    2: [
      { name: '刀劲', b: { atkPct: 0.03 } },
      { name: '裂甲', b: { armorPenFlat: 0.015 } },
      { name: '断命', b: { executeThresholdFlat: 0.01 } },
    ],
    3: [
      { name: '沉刀', b: { atkPct: 0.05, attackSpeedPct: -0.02 } },
      { name: '碎甲', b: { armorPenFlat: 0.02 } },
      { name: '透骨', b: { ignoreDefFlat: 0.02 } },
    ],
    4: [
      { name: '重刀', b: { atkPct: 0.08, attackSpeedPct: -0.03 } },
      { name: '屠戮', b: { executeDmgFlat: 0.08 } },
      { name: '刀罡', b: { armorPenFlat: 0.03, critDmgPct: 0.05 } },
    ],
  },
  body: {
    1: [
      { name: '铜皮', b: { maxHpPct: 0.03 } },
      { name: '铁骨', b: { defPct: 0.03 } },
      { name: '血气', b: { hpRegenPctPerSec: 0.0005 } },
    ],
    2: [
      { name: '金身', b: { maxHpPct: 0.04 } },
      { name: '卸劲', b: { dmgReductionFlat: 0.005 } },
      { name: '震劲', b: { counterDmgFlat: 0.03 } },
    ],
    3: [
      { name: '沉身', b: { defPct: 0.06, attackSpeedPct: -0.02 } },
      { name: '气海', b: { maxHpPct: 0.05 } },
      { name: '护脉', b: { ignoreEnemyPenFlat: 0.02 } },
    ],
    4: [
      { name: '山岳', b: { maxHpPct: 0.08, dodgeRateFlat: -0.01 } },
      { name: '罡壁', b: { dmgReductionFlat: 0.01 } },
      { name: '反噬', b: { counterDmgFlat: 0.06, defPct: 0.04 } },
    ],
  },
  agility: {
    1: [
      { name: '轻身', b: { dodgeRateFlat: 0.005 } },
      { name: '迅捷', b: { attackSpeedPct: 0.02 } },
      { name: '眼明', b: { hitRatePct: 0.01 } },
    ],
    2: [
      { name: '飘忽', b: { dodgeRateFlat: 0.008 } },
      { name: '疾手', b: { attackSpeedFlat: 0.03 } },
      { name: '连影', b: { comboRateFlat: 0.01 } },
    ],
    3: [
      { name: '弃甲', b: { attackSpeedPct: 0.04, defPct: -0.02 } },
      { name: '流光', b: { dodgeRateFlat: 0.01 } },
      { name: '踏风', b: { moveSpeed: 3 } },
    ],
    4: [
      { name: '幻步', b: { dodgeRateFlat: 0.015, maxHpPct: -0.02 } },
      { name: '电闪', b: { attackSpeedPct: 0.05 } },
      { name: '连环', b: { comboRateFlat: 0.02, critRateFlat: 0.01 } },
    ],
  },
};

interface NamedTpl {
  name: string;
  b: DaoTreeBonuses;
  flag?: DaoKeystoneFlag;
  text?: string;
}

/** 核心 Lv5 ×4 / Lv6 ×3 / Lv7 ×2 命名大点 */
const CORE_NAMED: Record<DaoMainTrunkId, { 5: NamedTpl[]; 6: NamedTpl[]; 7: NamedTpl[] }> = {
  sword: {
    5: [
      { name: '剑意通明', b: { critRateFlat: 0.03, critDmgPct: 0.15 } },
      { name: '万剑归宗', b: { swordQiPct: 0.25, comboRateFlat: 0.02 } },
      { name: '一剑光寒', b: { atkPct: 0.1, hitRatePct: 0.03 } },
      { name: '剑心无垢', b: { critDmgPct: 0.2, defPct: -0.05 } },
    ],
    6: [
      {
        name: '血魔剑心',
        b: { critDmgPct: 0.35, maxHpPct: -0.7 },
        flag: 'sword_blood_crit_leech',
        text: '暴击时回复本次伤害 8% 的气血（单次至多 15% 最大气血）。代价：最大气血 -70%。',
      },
      { name: '剑域', b: { critRateFlat: 0.04, swordQiPct: 0.3, attackSpeedPct: 0.05 } },
      {
        name: '斩念剑',
        b: { atkPct: 0.08 },
        flag: 'sword_execute_lost_hp_15',
        text: '每次命中额外造成目标已损失气血 15% 的伤害（至多 3 倍攻击力）。',
      },
    ],
    7: [
      {
        name: '剑气化神',
        b: { swordQiPct: 0.6, critRateFlat: 0.03 },
        flag: 'sword_qi_can_crit_double',
        text: '剑气可随攻击暴击，且暴击时剑气伤害再翻倍；剑气至少附加 25% 攻击力。',
      },
      {
        name: '舍身剑道',
        b: { atkPct: 0.25, defPct: -0.85 },
        flag: 'sword_def_to_atk_20',
        text: '以身为剑：防御的 20%（扣减前）转化为攻击。代价：防御 -85%。',
      },
    ],
  },
  blade: {
    5: [
      { name: '霸刀', b: { atkPct: 0.12, attackSpeedPct: -0.04 } },
      { name: '破军', b: { armorPenFlat: 0.05 } },
      { name: '断头台', b: { executeDmgFlat: 0.15, executeThresholdFlat: 0.03 } },
      { name: '刀罡护体', b: { critDmgPct: 0.15, ignoreDefFlat: 0.04 } },
    ],
    6: [
      {
        name: '溢锋',
        b: { armorPenFlat: 0.1 },
        flag: 'blade_overflow_pen_to_dmg',
        text: '破甲超出上限的部分，按 1 : 2.5 转化为攻击增幅。',
      },
      { name: '修罗刀意', b: { atkPct: 0.15, armorPenFlat: 0.05, maxArmorPenCap: 0.1 } },
      {
        name: '三叠浪',
        b: { critDmgPct: 0.2 },
        flag: 'blade_3rd_hit_450_crit',
        text: '每第 3 次命中必定暴击，且该击伤害固定为 450%。',
      },
    ],
    7: [
      {
        name: '开天',
        b: { atkPct: 0.2 },
        flag: 'blade_absolute_armor_pen',
        text: '绝对破甲：攻击完全无视敌方防御，伤害 ×3。代价：攻速锁定为 1.0。',
      },
      {
        name: '一刀斩',
        b: { atkPct: 0.3 },
        flag: 'blade_charge_8x_crit',
        text: '蓄力一刀：每击必定暴击，伤害固定 ×8。代价：攻速锁定为 0.5。',
      },
    ],
  },
  body: {
    5: [
      { name: '金刚体', b: { maxHpPct: 0.15 } },
      { name: '铁壁', b: { defPct: 0.15, attackSpeedPct: -0.03 } },
      { name: '卸力', b: { dmgReductionFlat: 0.03 } },
      { name: '怒反', b: { counterDmgFlat: 0.15 } },
    ],
    6: [
      {
        name: '不灭金身',
        b: { maxHpPct: 0.3 },
        flag: 'body_no_crit_30hp_reflect',
        text: '最大气血 +30%；受击时反震 20% 最大气血的伤害（至多 4 倍攻击力）。代价：无法暴击。',
      },
      { name: '龟息', b: { hpRegenPctPerSec: 0.003, maxDmgReductionCap: 0.05, dmgReductionFlat: 0.03 } },
      {
        name: '血神真罡',
        b: { maxHpPct: 0.1 },
        flag: 'body_hp_20pct_true_strike',
        text: '气血高于 20% 时，每次命中附加 10% 最大气血的真实伤害（至多 2.5 倍攻击力）。',
      },
    ],
    7: [
      {
        name: '不动明王',
        b: { defPct: 0.3, maxHpPct: 0.15 },
        flag: 'body_def_hp_strike',
        text: '每次命中附加「防御 ×100% + 2% 最大气血」的伤害；每 5 秒回复 15% 最大气血。',
      },
      {
        name: '万劫不磨',
        b: { maxHpPct: 0.2, attackSpeedPct: -0.15 },
        flag: 'body_max_hit_cap_10pct',
        text: '单次受到的伤害不超过最大气血的 10%。代价：攻速 -15%。',
      },
    ],
  },
  agility: {
    5: [
      { name: '惊鸿', b: { dodgeRateFlat: 0.03 } },
      { name: '疾风', b: { attackSpeedPct: 0.1 } },
      { name: '连环踢', b: { comboRateFlat: 0.04 } },
      { name: '踏雪无痕', b: { moveSpeed: 10, hitRatePct: 0.04 } },
    ],
    6: [
      {
        name: '三影反杀',
        b: { dodgeRateFlat: 0.02 },
        flag: 'agility_dodge_3x240_strike',
        text: '每闪避 3 次，立即反击一次 240% 攻击力的伤害。',
      },
      { name: '鬼魅', b: { dodgeRateFlat: 0.03, maxDodgeCap: 0.04, attackSpeedFlat: 0.1 } },
      {
        name: '回风流雪',
        b: { comboRateFlat: 0.03 },
        flag: 'agility_dodge_full_combo',
        text: '闪避后 2 秒内，所有攻击必定触发连击。',
      },
    ],
    7: [
      {
        name: '分光化影',
        b: { attackSpeedPct: 0.1, maxHpPct: -0.3 },
        flag: 'agility_shadow_double_hit',
        text: '每次命中额外打出一道 60% 伤害的影击。代价：最大气血 -30%。',
      },
      {
        name: '千幻身',
        b: { dodgeRateFlat: 0.03, maxDodgeCap: 0.05 },
        flag: 'agility_stack_dodge_buff',
        text: '闪避叠加幻身：每层伤害 +6%、闪避 +2%，至多 10 层，持续 8 秒。',
      },
    ],
  },
};

type AttrKey = 'strength' | 'constitution' | 'agility' | 'boneRoot' | 'comprehension';
const TRUNK_ATTRS: Record<DaoMainTrunkId, { primary: AttrKey; secondary: AttrKey }> = {
  sword: { primary: 'strength', secondary: 'agility' },
  blade: { primary: 'strength', secondary: 'constitution' },
  body: { primary: 'constitution', secondary: 'strength' },
  agility: { primary: 'agility', secondary: 'comprehension' },
};

const ATTR_NAMES: Record<AttrKey, string> = {
  strength: '筋力',
  constitution: '体魄',
  agility: '灵动',
  boneRoot: '根骨',
  comprehension: '悟性',
};

function baseAttrBonuses(trunk: DaoMainTrunkId, tier: number, j: number): { name: string; b: DaoTreeBonuses } {
  const { primary: P, secondary: S } = TRUNK_ATTRS[trunk];
  const one = (k: AttrKey, v: number): DaoTreeBonuses => ({ [k]: v });
  if (tier === 1) {
    const opts: [AttrKey, number][] = [
      [P, 6],
      [S, 5],
      ['boneRoot', 5],
      ['comprehension', 5],
      [P, 6],
    ];
    const [k, v] = opts[j];
    return { name: `${ATTR_NAMES[k]}·初`, b: one(k, v) };
  }
  if (tier === 2) {
    const list: { name: string; b: DaoTreeBonuses }[] = [
      { name: `${ATTR_NAMES[P]}·进`, b: one(P, 10) },
      { name: `${ATTR_NAMES[S]}·进`, b: one(S, 8) },
      { name: '根骨·进', b: { boneRoot: 8, moveSpeed: 2 } },
      { name: '悟性·进', b: { comprehension: 8 } },
      { name: `${ATTR_NAMES[P]}·疾`, b: mergeBonuses(one(P, 10), { moveSpeed: 3 }) },
    ];
    return list[j];
  }
  if (tier === 3) {
    const list: { name: string; b: DaoTreeBonuses }[] = [
      { name: `${ATTR_NAMES[P]}·精`, b: mergeBonuses(one(P, 15), one(S, 6)) },
      { name: `${ATTR_NAMES[S]}·精`, b: mergeBonuses(one(S, 12), { boneRoot: 6 }) },
      { name: '灵台·精', b: { comprehension: 12, moveSpeed: 4 } },
      { name: '体魄·精', b: mergeBonuses(one(P, 15), { constitution: 6 }) },
    ];
    return list[j];
  }
  const list: { name: string; b: DaoTreeBonuses }[] = [
    { name: `${ATTR_NAMES[P]}·圆满`, b: mergeBonuses(one(P, 24), one(S, 12), { moveSpeed: 5 }) },
    {
      name: '五气朝元',
      b: { strength: 8, constitution: 8, agility: 8, boneRoot: 8, comprehension: 8 },
    },
  ];
  return list[j];
}

/** 专精羽翼模板：每侧 Lv4×3 / Lv5×2 / Lv6×1 */
const WING_TEMPLATES: Record<
  DaoMainTrunkId,
  Record<'left' | 'right', { theme: string; t4: MinorTpl[]; t5: MinorTpl[]; t6: MinorTpl }>
> = {
  sword: {
    left: {
      theme: '流云剑气',
      t4: [
        { name: '流云·起', b: { swordQiPct: 0.1, comboRateFlat: 0.01 } },
        { name: '流云·承', b: { swordQiPct: 0.12 } },
        { name: '流云·转', b: { comboRateFlat: 0.015, attackSpeedPct: 0.02 } },
      ],
      t5: [
        { name: '流云·合', b: { swordQiPct: 0.18, comboRateFlat: 0.02 } },
        { name: '流云·破', b: { swordQiPct: 0.15, hitRatePct: 0.03 } },
      ],
      t6: { name: '流云万剑', b: { swordQiPct: 0.35, comboRateFlat: 0.04, defPct: -0.05 } },
    },
    right: {
      theme: '孤锋剑意',
      t4: [
        { name: '孤锋·凝', b: { critRateFlat: 0.015 } },
        { name: '孤锋·利', b: { critDmgPct: 0.1 } },
        { name: '孤锋·寒', b: { critRateFlat: 0.01, critDmgPct: 0.06 } },
      ],
      t5: [
        { name: '孤锋·绝', b: { critDmgPct: 0.18, maxHpPct: -0.03 } },
        { name: '孤锋·冥', b: { critRateFlat: 0.025 } },
      ],
      t6: { name: '孤锋绝影', b: { critRateFlat: 0.04, critDmgPct: 0.3, maxHpPct: -0.06 } },
    },
  },
  blade: {
    left: {
      theme: '狂澜刀势',
      t4: [
        { name: '狂澜·涌', b: { atkPct: 0.06 } },
        { name: '狂澜·噬', b: { executeDmgFlat: 0.06 } },
        { name: '狂澜·压', b: { atkPct: 0.04, executeThresholdFlat: 0.01 } },
      ],
      t5: [
        { name: '狂澜·吞', b: { atkPct: 0.1, attackSpeedPct: -0.03 } },
        { name: '狂澜·灭', b: { executeDmgFlat: 0.12 } },
      ],
      t6: {
        name: '狂澜怒斩',
        b: { atkPct: 0.18, executeDmgFlat: 0.15, executeThresholdFlat: 0.03, attackSpeedPct: -0.06 },
      },
    },
    right: {
      theme: '破岳刀罡',
      t4: [
        { name: '破岳·裂', b: { armorPenFlat: 0.02 } },
        { name: '破岳·透', b: { ignoreDefFlat: 0.02 } },
        { name: '破岳·崩', b: { armorPenFlat: 0.015, critDmgPct: 0.05 } },
      ],
      t5: [
        { name: '破岳·摧', b: { armorPenFlat: 0.03, maxArmorPenCap: 0.02 } },
        { name: '破岳·穿', b: { ignoreDefFlat: 0.04 } },
      ],
      t6: { name: '破岳开山', b: { armorPenFlat: 0.05, ignoreDefFlat: 0.06, maxArmorPenCap: 0.05 } },
    },
  },
  body: {
    left: {
      theme: '磐石罡体',
      t4: [
        { name: '磐石·坚', b: { defPct: 0.06 } },
        { name: '磐石·卸', b: { dmgReductionFlat: 0.01 } },
        { name: '磐石·震', b: { defPct: 0.04, counterDmgFlat: 0.04 } },
      ],
      t5: [
        { name: '磐石·固', b: { defPct: 0.1, dmgReductionFlat: 0.01 } },
        { name: '磐石·返', b: { counterDmgFlat: 0.1 } },
      ],
      t6: {
        name: '磐石不移',
        b: { defPct: 0.2, dmgReductionFlat: 0.03, maxDmgReductionCap: 0.03, attackSpeedPct: -0.05 },
      },
    },
    right: {
      theme: '长生血脉',
      t4: [
        { name: '长生·盈', b: { maxHpPct: 0.06 } },
        { name: '长生·续', b: { hpRegenPctPerSec: 0.0008 } },
        { name: '长生·护', b: { maxHpPct: 0.04, ignoreEnemyPenFlat: 0.02 } },
      ],
      t5: [
        { name: '长生·沛', b: { maxHpPct: 0.1 } },
        { name: '长生·愈', b: { hpRegenPctPerSec: 0.0015, ignoreEnemyTrueHitFlat: 0.02 } },
      ],
      t6: { name: '长生不死', b: { maxHpPct: 0.2, hpRegenPctPerSec: 0.003, dodgeRateFlat: -0.02 } },
    },
  },
  agility: {
    left: {
      theme: '幻身影步',
      t4: [
        { name: '影步·虚', b: { dodgeRateFlat: 0.01 } },
        { name: '影步·移', b: { dodgeRateFlat: 0.008, moveSpeed: 3 } },
        { name: '影步·察', b: { hitRatePct: 0.02, dodgeRateFlat: 0.006 } },
      ],
      t5: [
        { name: '影步·幻', b: { dodgeRateFlat: 0.02, maxDodgeCap: 0.01 } },
        { name: '影步·遁', b: { dodgeRateFlat: 0.015, moveSpeed: 5 } },
      ],
      t6: { name: '镜花水月', b: { dodgeRateFlat: 0.04, maxDodgeCap: 0.03, defPct: -0.06 } },
    },
    right: {
      theme: '疾风连斩',
      t4: [
        { name: '疾风·快', b: { attackSpeedPct: 0.04 } },
        { name: '疾风·连', b: { comboRateFlat: 0.015 } },
        { name: '疾风·骤', b: { attackSpeedFlat: 0.05 } },
      ],
      t5: [
        { name: '疾风·狂', b: { attackSpeedPct: 0.07, maxAttackSpeedCap: 0.1 } },
        { name: '疾风·乱', b: { comboRateFlat: 0.03 } },
      ],
      t6: {
        name: '疾风骤雨',
        b: { attackSpeedPct: 0.12, comboRateFlat: 0.04, maxAttackSpeedCap: 0.2, maxHpPct: -0.05 },
      },
    },
  },
};

const HYBRID_TIER_NAMES: Record<number, string> = {
  2: '初合',
  3: '相济',
  4: '交辉',
  5: '同鸣',
  6: '通玄',
};

const HYBRID_APEX: Record<DaoHybridId, NamedTpl & { flag: DaoKeystoneFlag; text: string }> = {
  hybrid_blade_sword: {
    name: '刀剑归一',
    b: { swordQiPct: 0.8, ignoreDefFlat: 0.3, armorPenFlat: 0.05 },
    flag: 'hybrid_blade_sword_apex',
    text: '刀剑合一：剑气伤害 +80%，无视 30% 防御；攻速锁定为 2.5（若同时持有刀道蓄力类大点，以更低者为准）。',
  },
  hybrid_blade_agility: {
    name: '疾影无间',
    b: { critRateFlat: 0.05, attackSpeedPct: 0.1, dodgeRateFlat: 0.02 },
    flag: 'hybrid_blade_agility_apex',
    text: '闪避后的下一次命中必定暴击，且伤害 +150%。',
  },
  hybrid_body_agility: {
    name: '灵体不灭',
    b: { maxHpPct: 0.15, dodgeRateFlat: 0.03, maxDodgeCap: 0.05 },
    flag: 'hybrid_body_agility_apex',
    text: '闪避时回复 3% 最大气血；受击时有 15% 概率完全化解本次伤害。',
  },
  hybrid_sword_body: {
    name: '剑骨通神',
    b: { critRateFlat: 0.03, maxHpPct: 0.1, defPct: 0.1 },
    flag: 'hybrid_sword_body_apex',
    text: '防御的 25% 转化为攻击；暴击时回复 2% 最大气血。',
  },
};

function hybridTierBonuses(
  left: DaoMainTrunkId,
  right: DaoMainTrunkId,
  tier: number,
  frac: number,
  idx: number
): DaoTreeBonuses {
  const srcTier = (Math.min(4, tier) as 1 | 2 | 3 | 4);
  const tierMult = 1.2 + Math.max(0, tier - 4) * 0.5;
  const lt = CORE_MINOR_TEMPLATES[left][srcTier];
  const rt = CORE_MINOR_TEMPLATES[right][srcTier];
  const l = lt[idx % lt.length].b;
  const r = rt[(idx + 1) % rt.length].b;
  const wL = 1 - frac;
  const wR = frac;
  // 两侧均至少贡献 40%，确保"混合"体感
  return mergeBonuses(
    scaleBonuses(l, tierMult * (0.4 + wL * 0.6)),
    scaleBonuses(r, tierMult * (0.4 + wR * 0.6))
  );
}

// ----------------------------------------------------------------------------
// 生成器
// ----------------------------------------------------------------------------

function kindForCore(tier: number, flag?: DaoKeystoneFlag): DaoNodeKind {
  if (tier === 7) return 'keystone';
  if (tier >= 5) return flag ? 'keystone' : 'notable';
  return 'minor';
}

function buildDescription(b: DaoTreeBonuses, text?: string): string {
  const bonusText = formatDaoBonuses(b);
  if (text && bonusText) return `${bonusText}。${text}`;
  return text ?? (bonusText ? `${bonusText}。` : '');
}

export function generateDaoTreeNodes(): DaoTreeNode[] {
  const nodes: DaoTreeNode[] = [];
  const push = (n: DaoTreeNode) => nodes.push(n);

  push({
    id: DAO_ROOT_ID,
    name: '道根',
    trunk: 'root',
    subGroup: 'root',
    tier: 0,
    cost: 0,
    kind: 'root',
    x: 0,
    y: 0,
    prereqNodeIds: [],
    minPrereqCount: 0,
    bonuses: {},
    description: '万道之源。仙途伊始，自带点亮，四方大道由此辐射而出。',
  });

  for (const trunk of DAO_MAIN_TRUNKS) {
    const t = trunk.id;
    const base = trunk.baseDeg;

    // --- 核心金字塔 ---
    for (let tier = 1; tier <= 7; tier += 1) {
      const count = CORE_COUNTS[tier];
      for (let j = 0; j < count; j += 1) {
        const pos = polar(DAO_TIER_RADIUS[tier], coreDeg(base, tier, j));
        let name: string;
        let bonuses: DaoTreeBonuses;
        let flag: DaoKeystoneFlag | undefined;
        let text: string | undefined;
        if (tier <= 4) {
          const tpls = CORE_MINOR_TEMPLATES[t][tier as 1 | 2 | 3 | 4];
          const tpl = tpls[j % tpls.length];
          name = tpl.name;
          bonuses = tpl.b;
        } else {
          const tpl = CORE_NAMED[t][tier as 5 | 6 | 7][j];
          name = tpl.name;
          bonuses = tpl.b;
          flag = tpl.flag;
          text = tpl.text;
        }
        push({
          id: coreNodeId(t, tier, j),
          name,
          trunk: t,
          subGroup: 'core',
          tier,
          cost: tier,
          kind: kindForCore(tier, flag),
          x: pos.x,
          y: pos.y,
          prereqNodeIds:
            tier === 1 ? [DAO_ROOT_ID] : [coreNodeId(t, tier - 1, j), coreNodeId(t, tier - 1, j + 1)],
          minPrereqCount: tier === 1 ? 1 : 2,
          bonuses,
          ...(flag ? { keystoneFlags: [flag] } : {}),
          description: buildDescription(bonuses, text),
        });
      }
    }

    // --- 基础属性分支 (16 节点 / 35 点) ---
    const baseId = (tier: number, j: number) => `dao_${t}_base_t${tier}_${j}`;
    const baseLayout: { tier: number; count: number; angleIdx: (j: number) => number }[] = [
      { tier: 1, count: 5, angleIdx: (j) => j + 1 },
      { tier: 2, count: 5, angleIdx: (j) => j + 1 },
      { tier: 3, count: 4, angleIdx: (j) => j + 1 },
      { tier: 4, count: 2, angleIdx: (j) => (j === 0 ? 1 : 3) },
    ];
    for (const layer of baseLayout) {
      for (let j = 0; j < layer.count; j += 1) {
        const tier = layer.tier;
        const pos = polar(DAO_TIER_RADIUS[tier] + 75, coreDeg(base, tier, layer.angleIdx(j)));
        let prereqs: string[];
        let minPrereq: number;
        if (tier === 1) {
          prereqs = [coreNodeId(t, 1, j + 1)];
          minPrereq = 1;
        } else if (tier === 2) {
          prereqs = [baseId(1, j), j < 4 ? baseId(1, j + 1) : coreNodeId(t, 1, 6)];
          minPrereq = 2;
        } else if (tier === 3) {
          prereqs = [baseId(2, j), baseId(2, j + 1)];
          minPrereq = 2;
        } else {
          prereqs = [baseId(3, 2 * j), baseId(3, 2 * j + 1)];
          minPrereq = 2;
        }
        const { name, b } = baseAttrBonuses(t, tier, j);
        push({
          id: baseId(tier, j),
          name,
          trunk: t,
          subGroup: 'base_attr',
          tier,
          cost: tier,
          kind: 'base_attr',
          x: pos.x,
          y: pos.y,
          prereqNodeIds: prereqs,
          minPrereqCount: minPrereq,
          bonuses: b,
          description: buildDescription(b),
        });
      }
    }

    // --- 左右专精羽翼 (每侧 6 节点 / 28 点) ---
    for (const side of ['left', 'right'] as const) {
      const sign = side === 'left' ? -1 : 1;
      const center = base + sign * 29;
      const c3 = side === 'left' ? [0, 1, 2] : [3, 4, 5];
      const wtpl = WING_TEMPLATES[t][side];
      const wingId = (tier: number, j: number) => `dao_${t}_spec_${side}_t${tier}_${j}`;
      const sub: DaoTreeSubGroup = side === 'left' ? 'spec_left' : 'spec_right';
      // 从主干外侧向内排列 (j=0 最靠外)
      const t4Angles = [center + sign * 3.5, center, center - sign * 3.5];
      const t4Prereqs = [
        [coreNodeId(t, 3, c3[0]), coreNodeId(t, 3, c3[1])],
        [coreNodeId(t, 3, c3[1]), coreNodeId(t, 3, c3[2])],
        [coreNodeId(t, 3, c3[0]), coreNodeId(t, 3, c3[2])],
      ];
      for (let j = 0; j < 3; j += 1) {
        const pos = polar(DAO_TIER_RADIUS[4] + 35, t4Angles[j]);
        const tpl = wtpl.t4[j];
        push({
          id: wingId(4, j),
          name: tpl.name,
          trunk: t,
          subGroup: sub,
          tier: 4,
          cost: 4,
          kind: 'minor',
          x: pos.x,
          y: pos.y,
          prereqNodeIds: t4Prereqs[j],
          minPrereqCount: 2,
          bonuses: tpl.b,
          description: buildDescription(tpl.b, `【${wtpl.theme}】专精。`),
        });
      }
      const t5Angles = [center + sign * 2.5, center - sign * 2.5];
      for (let j = 0; j < 2; j += 1) {
        const pos = polar(DAO_TIER_RADIUS[5] + 35, t5Angles[j]);
        const tpl = wtpl.t5[j];
        push({
          id: wingId(5, j),
          name: tpl.name,
          trunk: t,
          subGroup: sub,
          tier: 5,
          cost: 5,
          kind: 'minor',
          x: pos.x,
          y: pos.y,
          prereqNodeIds: [wingId(4, j), wingId(4, j + 1)],
          minPrereqCount: 2,
          bonuses: tpl.b,
          description: buildDescription(tpl.b, `【${wtpl.theme}】专精。`),
        });
      }
      {
        const pos = polar(DAO_TIER_RADIUS[6] + 35, center);
        const tpl = wtpl.t6;
        push({
          id: wingId(6, 0),
          name: tpl.name,
          trunk: t,
          subGroup: sub,
          tier: 6,
          cost: 6,
          kind: 'notable',
          x: pos.x,
          y: pos.y,
          prereqNodeIds: [wingId(5, 0), wingId(5, 1)],
          minPrereqCount: 2,
          bonuses: tpl.b,
          description: buildDescription(tpl.b, `【${wtpl.theme}】专精终式。`),
        });
      }
    }
  }

  // --- 混合流派 (4 × 14 节点 / 60 点) ---
  for (const h of DAO_HYBRIDS) {
    const hid = (tier: number, j: number) => `dao_${h.id}_t${tier}_${j}`;
    const L = h.left;
    const R = h.right;
    const add = (
      tier: number,
      j: number,
      radius: number,
      offsetDeg: number,
      prereqs: string[],
      frac: number
    ) => {
      const pos = polar(radius, h.baseDeg + offsetDeg);
      const b = hybridTierBonuses(L, R, tier, frac, j);
      push({
        id: hid(tier, j),
        name: `${h.name}·${HYBRID_TIER_NAMES[tier]}`,
        trunk: h.id,
        subGroup: 'hybrid',
        tier,
        cost: tier,
        kind: tier >= 5 ? 'notable' : 'minor',
        x: pos.x,
        y: pos.y,
        prereqNodeIds: prereqs,
        minPrereqCount: 2,
        bonuses: b,
        description: buildDescription(
          b,
          `${DAO_TRUNK_LABELS[L]}与${DAO_TRUNK_LABELS[R]}交汇之处。`
        ),
      });
    };

    add(2, 0, 430, -12, [coreNodeId(L, 1, 6), coreNodeId(L, 1, 7)], 0);
    add(2, 1, 430, 12, [coreNodeId(R, 1, 0), coreNodeId(R, 1, 1)], 1);
    add(3, 0, 585, -10, [hid(2, 0), coreNodeId(L, 2, 6)], 0.1);
    add(3, 1, 585, 10, [hid(2, 1), coreNodeId(R, 2, 0)], 0.9);
    add(4, 0, 745, -8, [coreNodeId(L, 3, 5), hid(3, 0)], 0.15);
    add(4, 1, 745, -8 / 3, [hid(3, 0), hid(3, 1)], 0.4);
    add(4, 2, 745, 8 / 3, [hid(3, 0), hid(3, 1)], 0.6);
    add(4, 3, 745, 8, [coreNodeId(R, 3, 0), hid(3, 1)], 0.85);
    add(5, 0, 940, -7, [hid(4, 0), hid(4, 1)], 0.25);
    add(5, 1, 940, 0, [hid(4, 1), hid(4, 2)], 0.5);
    add(5, 2, 940, 7, [hid(4, 2), hid(4, 3)], 0.75);
    add(6, 0, 1145, -4, [hid(5, 0), hid(5, 1)], 0.35);
    add(6, 1, 1145, 4, [hid(5, 1), hid(5, 2)], 0.65);

    const apex = HYBRID_APEX[h.id];
    const pos = polar(DAO_TIER_RADIUS[7] + 10, h.baseDeg);
    push({
      id: hid(7, 0),
      name: apex.name,
      trunk: h.id,
      subGroup: 'hybrid',
      tier: 7,
      cost: 7,
      kind: 'keystone',
      x: pos.x,
      y: pos.y,
      prereqNodeIds: [hid(6, 0), hid(6, 1)],
      minPrereqCount: 2,
      bonuses: apex.b,
      keystoneFlags: [apex.flag],
      description: buildDescription(apex.b, apex.text),
    });
  }

  return nodes;
}

export const DAO_TREE_NODES: DaoTreeNode[] = generateDaoTreeNodes();

export const DAO_TREE_NODE_MAP: Record<string, DaoTreeNode> = Object.fromEntries(
  DAO_TREE_NODES.map((n) => [n.id, n])
);

export interface DaoTreeEdge {
  id: string;
  from: string;
  to: string;
}

export const DAO_TREE_EDGES: DaoTreeEdge[] = DAO_TREE_NODES.flatMap((n) =>
  n.prereqNodeIds.map((p) => ({ id: `${p}->${n.id}`, from: p, to: n.id }))
);

/** 子节点索引：prereqId -> 依赖它的节点 id 列表 */
export const DAO_TREE_CHILDREN: Record<string, string[]> = (() => {
  const map: Record<string, string[]> = {};
  for (const n of DAO_TREE_NODES) {
    for (const p of n.prereqNodeIds) {
      (map[p] ??= []).push(n.id);
    }
  }
  return map;
})();

export const DAO_TREE_META = {
  nodeCount: DAO_TREE_NODES.length,
  totalCost: DAO_TREE_NODES.reduce((s, n) => s + n.cost, 0),
  /** 30 境界累计可得总点数 (R00=1 … R29=465) */
  maxRealmPoints: 465,
  tierRadius: DAO_TIER_RADIUS,
  bounds: (() => {
    let minX = 0;
    let maxX = 0;
    let minY = 0;
    let maxY = 0;
    for (const n of DAO_TREE_NODES) {
      minX = Math.min(minX, n.x);
      maxX = Math.max(maxX, n.x);
      minY = Math.min(minY, n.y);
      maxY = Math.max(maxY, n.y);
    }
    return { minX, maxX, minY, maxY };
  })(),
} as const;
