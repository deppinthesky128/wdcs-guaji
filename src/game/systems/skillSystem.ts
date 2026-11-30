import { MasteryProgress, SkillId, SkillProgress } from '../types';

export const MAX_SKILL_LEVEL = 99;
export const MAX_GATHERING_SKILL_LEVEL = 999;
export const MAX_MASTERY_LEVEL = 99;
export const IMMORTAL_BRANCH_TRAIN_HOURS = 240;
export const IMMORTAL_BRANCH_TRAIN_SECONDS = IMMORTAL_BRANCH_TRAIN_HOURS * 3600;

export const GATHERING_SKILL_IDS: readonly SkillId[] = [
  'mining',
  'woodcutting',
  'herbalism',
  'hunting',
  'fishing',
];

export function isGatheringSkill(skillId?: SkillId): boolean {
  return Boolean(skillId && GATHERING_SKILL_IDS.includes(skillId));
}

export function getMaxSkillLevel(skillId?: SkillId): number {
  return isGatheringSkill(skillId) ? MAX_GATHERING_SKILL_LEVEL : MAX_SKILL_LEVEL;
}

export interface GatheringSkillBonuses {
  /** Additional multiplier on gathering output (e.g. 0.5 = +50% output, up to +200% at Lv.999) */
  yieldBonusPct: number;
  /** Additional gathering speed multiplier (up to +50% speed at Lv.999) */
  speedBonusPct: number;
  /** Additional rare drop chance bonus (up to +30% at Lv.999) */
  rareDropBonusPct: number;
}

/**
 * Progressive passive bonuses granted by life gathering skills (Lv.1 -> Lv.999)
 * so leveling past Lv.99 continues to meaningfully boost gathering output and speed.
 */
export function getGatheringSkillBonuses(level: number): GatheringSkillBonuses {
  const clamped = Math.max(1, Math.min(MAX_GATHERING_SKILL_LEVEL, Math.floor(level)));
  const effLevels = clamped - 1;
  return {
    yieldBonusPct: Math.min(2.0, Math.round(effLevels * 0.002 * 1000) / 1000),
    speedBonusPct: Math.min(0.5, Math.round(effLevels * 0.0005 * 10000) / 10000),
    rareDropBonusPct: Math.min(0.3, Math.round(effLevels * 0.0003 * 10000) / 10000),
  };
}

export function xpForSkillLevel(level: number, skillId?: SkillId): number {
  if (level <= 1) return 60;
  if (isGatheringSkill(skillId) && level >= MAX_SKILL_LEVEL) {
    const base99 = Math.floor(60 * Math.pow(MAX_SKILL_LEVEL, 1.48) + MAX_SKILL_LEVEL * 25);
    const delta = level - MAX_SKILL_LEVEL;
    const progress = delta / (MAX_GATHERING_SKILL_LEVEL - 1 - MAX_SKILL_LEVEL);
    // Steep strictly monotonic curve from Lv.99 -> Lv.999 (~2.79B total XP => ~24h at 10x speed on highest tier gather)
    return Math.floor(base99 + 1200 * delta + 11_500_000 * Math.pow(progress, 3.6));
  }
  return Math.floor(60 * Math.pow(level, 1.48) + level * 25);
}

/**
 * Diminishing-returns effective XP multiplier for life gathering skills so
 * late-game comprehension/talent skillXpMult inflation cannot trivialize the Lv.99 -> Lv.999 curve.
 * - Lv.1..98: smoothly soft-capped up to 3.0x
 * - Lv.99..998: smoothly soft-capped up to 1.5x (preserving ~24h @ 10x speed to Lv.999)
 */
export function getEffectiveGatheringXpMult(rawSkillXpMult: number, currentLevel: number): number {
  const safeMult = Number.isFinite(rawSkillXpMult) ? Math.max(1, rawSkillXpMult) : 1;
  const excess = Math.max(0, safeMult - 1);
  if (currentLevel >= MAX_SKILL_LEVEL) {
    return 1 + Math.min(0.5, 0.25 * Math.log1p(excess));
  }
  return 1 + Math.min(2.0, Math.log1p(excess));
}

/**
 * Total cumulative XP required to go from Lv.1 (0 xp) to Lv.999 for a gathering skill.
 */
export function getTotalGatheringXpToMax(skillId: SkillId = 'mining'): number {
  let total = 0;
  const maxLvl = getMaxSkillLevel(skillId);
  for (let lvl = 1; lvl < maxLvl; lvl++) {
    total += xpForSkillLevel(lvl, skillId);
  }
  return total;
}

/**
 * Total cumulative XP required to go from Lv.1 (0 xp) to Lv.99 (MAX_SKILL_LEVEL).
 */
export function getTotalSkillXpToMax(): number {
  let total = 0;
  for (let lvl = 1; lvl < MAX_SKILL_LEVEL; lvl++) {
    total += xpForSkillLevel(lvl);
  }
  return total;
}

/**
 * Exact XP/sec calibrated so idle training 灵气吐纳 or 五行修炼 from Lv.1 to Lv.99
 * takes precisely 240 hours (864,000 seconds) at 1x speed.
 */
export function getImmortalBranchXpPerSec(): number {
  return getTotalSkillXpToMax() / IMMORTAL_BRANCH_TRAIN_SECONDS;
}

export function xpForMasteryLevel(level: number): number {
  if (level <= 1) return 45;
  return Math.floor(45 * Math.pow(level, 1.4) + level * 15);
}

export function xpForPlayerLevel(level: number): number {
  return Math.floor(80 * Math.pow(level, 1.55) + level * 30);
}

export function addSkillXp(
  current: SkillProgress,
  amount: number,
  skillId?: SkillId
): { next: SkillProgress; levelsGained: number } {
  const maxLvl = getMaxSkillLevel(skillId);
  let level = current.level;
  let xp = current.xp + Math.max(0, amount);
  let levelsGained = 0;

  while (level < maxLvl) {
    const req = xpForSkillLevel(level, skillId);
    if (xp >= req) {
      xp -= req;
      level += 1;
      levelsGained += 1;
    } else {
      break;
    }
  }
  if (level >= maxLvl) {
    level = maxLvl;
    xp = 0;
  }
  const cleanXp = Math.round(xp * 10000) / 10000;
  return { next: { level, xp: cleanXp }, levelsGained };
}

export function addMasteryXp(
  current: MasteryProgress | undefined,
  amount: number
): { next: MasteryProgress; levelsGained: number } {
  const base = current ?? { level: 1, xp: 0 };
  let level = base.level;
  let xp = base.xp + Math.max(0, amount);
  let levelsGained = 0;

  while (level < MAX_MASTERY_LEVEL) {
    const req = xpForMasteryLevel(level);
    if (xp >= req) {
      xp -= req;
      level += 1;
      levelsGained += 1;
    } else {
      break;
    }
  }
  return { next: { level, xp: Math.floor(xp) }, levelsGained };
}

export interface MasteryBonuses {
  doubleYieldChance: number;     // 0..0.45
  preserveResourceChance: number;// 0..0.35
  rareDropBonus: number;         // 0..0.25
  speedMult: number;             // 1.0..1.45
  rarityUpgradeChance: number;   // 0..0.4
  unlockedMilestones: string[];
}

export function getMasteryBonuses(masteryLevel: number): MasteryBonuses {
  const lvl = Math.max(1, masteryLevel);
  const milestones: string[] = [];
  if (lvl >= 5) milestones.push('Lv.5: 耗时缩短 10%');
  if (lvl >= 15) milestones.push('Lv.15: 额外双倍产出 +10%');
  if (lvl >= 30) milestones.push('Lv.30: 材料节省 +12%');
  if (lvl >= 50) milestones.push('Lv.50: 稀有品质/掉落大幅提升');
  if (lvl >= 75) milestones.push('Lv.75: 宗师手艺（全加成跃升）');

  return {
    doubleYieldChance: Math.min(0.45, lvl * 0.004 + (lvl >= 15 ? 0.1 : 0) + (lvl >= 75 ? 0.08 : 0)),
    preserveResourceChance: Math.min(0.35, lvl * 0.003 + (lvl >= 30 ? 0.12 : 0)),
    rareDropBonus: Math.min(0.25, lvl * 0.002 + (lvl >= 50 ? 0.08 : 0)),
    speedMult: Math.min(1.5, 1 + lvl * 0.004 + (lvl >= 5 ? 0.1 : 0)),
    rarityUpgradeChance: Math.min(0.45, lvl * 0.005 + (lvl >= 50 ? 0.12 : 0)),
    unlockedMilestones: milestones,
  };
}

export function getWeaponSkillId(weaponType?: string): SkillId {
  switch (weaponType) {
    case 'sword':
      return 'swordsmanship';
    case 'blade':
      return 'bladecraft';
    case 'fist':
    default:
      return 'fistcraft';
  }
}
