// Stage XII-CONTENT-06-IMPL-B (WP-B13):
// Independent C06 Region Boss combat mechanism runtime module.
// Strictly isolated from C03/C04/C05/C05Terminal boss state machines.
// NEVER reuses Ten Ancestors world-revival authority, NEVER modifies C05 break windows,
// NEVER mutates v12Corruption or triggers bad ending.

import type {
  CombatC06BossMechState,
  GameState,
  MonsterDefinition,
  Volume12C06RegionBossId,
} from '../types';
import {
  isV12C06RegionBossId,
  V12_C06_REGION_BOSS_MECH_MAP,
} from '../data/volume12Content06FrozenData';
import { getV12CorruptionResistance } from './volume12System';

export interface V12C06BossLogEntry {
  message: string;
  highlight?: 'gold' | 'jade' | 'cinnabar' | 'rare';
}

export function initV12C06BossMechState(
  _state: GameState,
  monster: MonsterDefinition | undefined | null
): CombatC06BossMechState | undefined {
  if (!monster || !isV12C06RegionBossId(monster.id)) {
    return undefined;
  }
  return {
    monsterId: monster.id,
    phase: 1,
    phaseTriggers: 0,
    shieldHp: 0,
    shieldTriggers: 0,
    totalShieldGenerated: 0,
    healTriggers: 0,
    totalHealAmount: 0,
    cycleTimerSec: 0,
    playerOutputSuppressRemainingSec: 0,
    playerOutputSuppressRatio: 0,
    totalPlayerSuppressSec: 0,
    bossDamageReductionRemainingSec: 0,
    bossDamageReductionRatio: 0,
    totalBossSuppressSec: 0,
    triggeredThresholds: [],
    counterTriggers: 0,
    pulseTriggers: 0,
    elapsedCombatSec: 0,
  };
}

export function clearV12C06CombatRuntime(state: GameState): void {
  if (state.combat) {
    state.combat.c06Mech = undefined;
  }
}

export function getV12C06BossRuntimeModifiers(
  monster: MonsterDefinition | undefined | null,
  mech: CombatC06BossMechState | undefined | null
): {
  playerOutputSuppressRatio: number;
  bossDamageReductionRatio: number;
} {
  if (!monster || !mech || mech.monsterId !== monster.id) {
    return { playerOutputSuppressRatio: 0, bossDamageReductionRatio: 0 };
  }
  return {
    playerOutputSuppressRatio:
      mech.playerOutputSuppressRemainingSec > 0 ? mech.playerOutputSuppressRatio : 0,
    bossDamageReductionRatio:
      mech.bossDamageReductionRemainingSec > 0 ? mech.bossDamageReductionRatio : 0,
  };
}

/**
 * Tick C06 Region Boss periodic & duration mechanics during active combat only.
 * Returns direct non-recursive player damage events (Boss 1 dark pulse / Boss 3 finite counter).
 */
export function tickV12C06BossMechanics(
  state: GameState,
  monster: MonsterDefinition,
  dt: number,
  playerMaxHp: number
): {
  directPlayerDamage: number;
  logs: V12C06BossLogEntry[];
} {
  const logs: V12C06BossLogEntry[] = [];
  const mech = state.combat.c06Mech;
  if (!mech || mech.monsterId !== monster.id || !Number.isFinite(dt) || dt <= 0) {
    return { directPlayerDamage: 0, logs };
  }

  mech.elapsedCombatSec += dt;

  // Tick active suppression durations
  if (mech.playerOutputSuppressRemainingSec > 0) {
    const step = Math.min(dt, mech.playerOutputSuppressRemainingSec);
    mech.totalPlayerSuppressSec += step;
    mech.playerOutputSuppressRemainingSec = Math.max(0, mech.playerOutputSuppressRemainingSec - dt);
    if (mech.playerOutputSuppressRemainingSec <= 0) {
      mech.playerOutputSuppressRatio = 0;
    }
  }
  if (mech.bossDamageReductionRemainingSec > 0) {
    const step = Math.min(dt, mech.bossDamageReductionRemainingSec);
    mech.totalBossSuppressSec += step;
    mech.bossDamageReductionRemainingSec = Math.max(0, mech.bossDamageReductionRemainingSec - dt);
    if (mech.bossDamageReductionRemainingSec <= 0) {
      mech.bossDamageReductionRatio = 0;
    }
  }

  const cfg = V12_C06_REGION_BOSS_MECH_MAP[mech.monsterId];
  const params = cfg.parameters;
  let directPlayerDamage = 0;

  if (mech.monsterId === 'c06_boss_ember_aggregate') {
    // Boss 1: every 15s dark pulse (8% player maxHp mitigated by 0.85 corruption resistance cap; NO corruption write / NO bad ending)
    const interval = Number(params.pulseIntervalSec ?? 15);
    const ratio = Number(params.pulsePlayerMaxHpRatio ?? 0.08);
    mech.cycleTimerSec += dt;
    while (mech.cycleTimerSec >= interval) {
      mech.cycleTimerSec -= interval;
      mech.pulseTriggers += 1;
      const resist = Math.min(0.85, Math.max(0, getV12CorruptionResistance(state)));
      const dmg = Math.max(1, Math.round(playerMaxHp * ratio * (1 - resist)));
      directPlayerDamage += dmg;
      logs.push({
        message: `【余烬暗脉】${monster.name} 释放黑暗脉冲（受 ${Math.round(resist * 100)}% 抗蚀折减），造成 ${dmg.toExponential(2)} 点伤害！`,
        highlight: 'cinnabar',
      });
    }
  } else if (mech.monsterId === 'c06_boss_myriad_burial_spirit') {
    // Boss 2: every 18s suppress player output by 15% for 5s
    const interval = Number(params.suppressIntervalSec ?? 18);
    const dur = Number(params.suppressDurationSec ?? 5);
    const ratio = Number(params.suppressRatio ?? 0.15);
    mech.cycleTimerSec += dt;
    if (mech.cycleTimerSec >= interval) {
      mech.cycleTimerSec -= interval;
      mech.playerOutputSuppressRemainingSec = dur;
      mech.playerOutputSuppressRatio = ratio;
      logs.push({
        message: `【葬世道压】${monster.name} 施展破碎法则压制，你的输出降低 ${Math.round(ratio * 100)}%，持续 ${dur} 秒！`,
        highlight: 'gold',
      });
    }
  } else if (mech.monsterId === 'c06_boss_primordial_guixu_beast') {
    // Boss 3: up to 3 finite counters (every 20s, 4% player maxHp, strictly non-recursive)
    const maxCounters = Number(params.counterMaxTriggers ?? 3);
    const interval = Number(params.counterIntervalSec ?? 20);
    const ratio = Number(params.counterPlayerMaxHpRatio ?? 0.04);
    if (mech.counterTriggers < maxCounters) {
      mech.cycleTimerSec += dt;
      while (mech.cycleTimerSec >= interval && mech.counterTriggers < maxCounters) {
        mech.cycleTimerSec -= interval;
        mech.counterTriggers += 1;
        const dmg = Math.max(1, Math.round(playerMaxHp * ratio));
        directPlayerDamage += dmg;
        logs.push({
          message: `【归墟反震 ${mech.counterTriggers}/${maxCounters}】${monster.name} 发动有限反击，造成 ${dmg.toExponential(2)} 点伤害！`,
          highlight: 'cinnabar',
        });
      }
    }
  }

  return { directPlayerDamage, logs };
}

/**
 * Apply player damage to a C06 Region Boss, handling active damage reduction,
 * finite shield absorption, and one-time HP-threshold triggers (shield / heal / phase suppression).
 */
export function applyV12C06BossDamage(
  monster: MonsterDefinition,
  currentHp: number,
  rawDmg: number,
  mech: CombatC06BossMechState
): {
  nextMonsterHp: number;
  hpDamageDealt: number;
  shieldDamageDealt: number;
  logs: V12C06BossLogEntry[];
} {
  const logs: V12C06BossLogEntry[] = [];
  if (rawDmg <= 0 || currentHp <= 0) {
    return { nextMonsterHp: Math.max(0, currentHp), hpDamageDealt: 0, shieldDamageDealt: 0, logs };
  }

  const maxHp = Math.max(1, monster.hp);
  const dmgRed = mech.bossDamageReductionRemainingSec > 0 ? mech.bossDamageReductionRatio : 0;
  let remainingDmg = Math.max(1, Math.round(rawDmg * (1 - dmgRed)));

  let shieldDamageDealt = 0;
  if (mech.shieldHp > 0) {
    const absorbed = Math.min(mech.shieldHp, remainingDmg);
    mech.shieldHp = Math.max(0, mech.shieldHp - absorbed);
    remainingDmg -= absorbed;
    shieldDamageDealt = absorbed;
  }

  let nextHp = Math.max(0, currentHp - remainingDmg);
  const hpDamageDealt = Math.max(0, currentHp - nextHp);

  // Threshold mechanisms NEVER trigger if the boss is already defeated (nextHp <= 0)
  if (nextHp <= 0) {
    return { nextMonsterHp: 0, hpDamageDealt, shieldDamageDealt, logs };
  }

  const hpPct = (nextHp / maxHp) * 100;
  const cfg = V12_C06_REGION_BOSS_MECH_MAP[mech.monsterId as Volume12C06RegionBossId];
  const params = cfg.parameters;

  if (mech.monsterId === 'c06_boss_ember_aggregate') {
    const thresh = Number(params.shieldAtHpPct ?? 60);
    const maxTriggers = Number(params.shieldMaxTriggers ?? 1);
    const shieldRatio = Number(params.shieldMaxHpRatio ?? 0.12);
    if (hpPct <= thresh && mech.shieldTriggers < maxTriggers && !mech.triggeredThresholds.includes('60')) {
      mech.triggeredThresholds.push('60');
      mech.phase = 2;
      mech.phaseTriggers += 1;
      mech.shieldTriggers += 1;
      const shieldAmt = Math.round(maxHp * shieldRatio);
      mech.shieldHp = shieldAmt; // finite single shield, never stacks infinitely
      mech.totalShieldGenerated += shieldAmt;
      logs.push({
        message: `【余烬凝壳】${monster.name} 生命降至 60%，展开一次性 12% 有限护盾！`,
        highlight: 'gold',
      });
    }
  } else if (mech.monsterId === 'c06_boss_myriad_burial_spirit') {
    const thresh = Number(params.healAtHpPct ?? 50);
    const maxTriggers = Number(params.healMaxTriggers ?? 1);
    const healRatio = Number(params.healMaxHpRatio ?? 0.08);
    if (hpPct <= thresh && mech.healTriggers < maxTriggers && !mech.triggeredThresholds.includes('50')) {
      mech.triggeredThresholds.push('50');
      mech.phase = 2;
      mech.phaseTriggers += 1;
      mech.healTriggers += 1;
      const healAmt = Math.round(maxHp * healRatio);
      nextHp = Math.min(maxHp, nextHp + healAmt);
      mech.totalHealAmount += healAmt;
      logs.push({
        message: `【葬灵聚源】${monster.name} 生命降至 50%，触发一次性 8% 有限恢复！`,
        highlight: 'gold',
      });
    }
  } else if (mech.monsterId === 'c06_boss_primordial_guixu_beast') {
    const dur = Number(params.phaseSuppressDurationSec ?? 8);
    const ratio = Number(params.phaseSuppressRatio ?? 0.2);
    if (hpPct <= 70 && !mech.triggeredThresholds.includes('70')) {
      mech.triggeredThresholds.push('70');
      mech.phase = 2;
      mech.phaseTriggers += 1;
      mech.bossDamageReductionRemainingSec = dur;
      mech.bossDamageReductionRatio = ratio;
      logs.push({
        message: `【原初压制·一重】${monster.name} 生命降至 70%，获得 20% 法则减伤（持续 ${dur} 秒）！`,
        highlight: 'gold',
      });
    }
    if (hpPct <= 35 && !mech.triggeredThresholds.includes('35')) {
      mech.triggeredThresholds.push('35');
      mech.phase = 3;
      mech.phaseTriggers += 1;
      mech.bossDamageReductionRemainingSec = dur;
      mech.bossDamageReductionRatio = ratio;
      logs.push({
        message: `【原初压制·二重】${monster.name} 生命降至 35%，再次获得 20% 法则减伤（持续 ${dur} 秒）！`,
        highlight: 'gold',
      });
    }
  } else if (mech.monsterId === 'c06_boss_myriad_annihilation_avatar') {
    const dur = Number(params.phaseSuppressDurationSec ?? 8);
    const ratio = Number(params.phaseSuppressRatio ?? 0.18);
    if (hpPct <= 70 && !mech.triggeredThresholds.includes('70')) {
      mech.triggeredThresholds.push('70');
      mech.phase = 2;
      mech.phaseTriggers += 1;
      mech.bossDamageReductionRemainingSec = dur;
      mech.bossDamageReductionRatio = ratio;
      logs.push({
        message: `【万道二相】${monster.name} 切换至第二阶段，触发 8 秒 18% 法则压制！`,
        highlight: 'gold',
      });
    }
    const healThresh = Number(params.healAtHpPct ?? 40);
    const maxHeals = Number(params.healMaxTriggers ?? 1);
    const healRatio = Number(params.healMaxHpRatio ?? 0.12);
    if (hpPct <= healThresh && mech.healTriggers < maxHeals && !mech.triggeredThresholds.includes('40')) {
      mech.triggeredThresholds.push('40');
      mech.healTriggers += 1;
      const healAmt = Math.round(maxHp * healRatio);
      nextHp = Math.min(maxHp, nextHp + healAmt);
      mech.totalHealAmount += healAmt;
      logs.push({
        message: `【寂灭归源】${monster.name} 生命降至 40%，触发一次性 12% 有限恢复！`,
        highlight: 'gold',
      });
    }
    if (hpPct <= 35 && !mech.triggeredThresholds.includes('35')) {
      mech.triggeredThresholds.push('35');
      mech.phase = 3;
      mech.phaseTriggers += 1;
      mech.bossDamageReductionRemainingSec = dur;
      mech.bossDamageReductionRatio = ratio;
      logs.push({
        message: `【万道三相】${monster.name} 切换至终极阶段，触发 8 秒 18% 法则压制！`,
        highlight: 'gold',
      });
    }
  }

  return { nextMonsterHp: nextHp, hpDamageDealt, shieldDamageDealt, logs };
}
