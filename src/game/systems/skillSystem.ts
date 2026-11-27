import { MasteryProgress, SkillId, SkillProgress } from '../types';

export const MAX_SKILL_LEVEL = 99;
export const MAX_MASTERY_LEVEL = 99;

export function xpForSkillLevel(level: number): number {
  if (level <= 1) return 60;
  return Math.floor(60 * Math.pow(level, 1.48) + level * 25);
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
  amount: number
): { next: SkillProgress; levelsGained: number } {
  let level = current.level;
  let xp = current.xp + Math.max(0, amount);
  let levelsGained = 0;

  while (level < MAX_SKILL_LEVEL) {
    const req = xpForSkillLevel(level);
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
