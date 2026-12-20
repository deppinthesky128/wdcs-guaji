// Stage XII-CONTENT-06-IMPL-B (WP-B13):
// Independent C06 Region Boss combat mechanism runtime module.
// Strictly isolated from C03/C04/C05/C05Terminal boss state machines.
// NEVER reuses Ten Ancestors world-revival authority, NEVER modifies C05 break windows,
// NEVER mutates v12Corruption or triggers bad ending.

import type {
  CombatC06BossMechState,
  CombatC06CopperCoffinState,
  DerivedStats,
  GameState,
  MonsterDefinition,
  Volume12C06CopperCoffinPrepSnapshot,
  Volume12C06CopperCoffinTier,
  Volume12C06RegionBossId,
} from '../types';
import {
  isV12C06CopperCoffinBossId,
  isV12C06RegionBossId,
  V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID,
  V12_C06_COPPER_COFFIN_TIER_MECHS,
  V12_C06_COPPER_COFFIN_TIER_STATS,
  V12_C06_LEGACY_COPPER_COFFIN_MAP_ID,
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
    state.combat.c06CopperCoffin = undefined;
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

// ============================================================================
// IMPL-D (WP-D07 ~ WP-D14 / ANC-02):
// Four-Tier Copper Coffin Lord Independent Mechanism Runtime Engine
// - Strictly isolated from C03/C04/C05/C05Terminal and Ten Ancestors revival.
// - Never mutates v12Corruption or triggers bad ending.
// - Consumes immutable per-battle prepSnapshot frozen at combat start (WP-D07).
// ============================================================================

function incTrigger(coffin: CombatC06CopperCoffinState, name: string): void {
  coffin.triggerCounts[name] = (coffin.triggerCounts[name] ?? 0) + 1;
}

export function initV12C06CopperCoffinState(
  tier: Volume12C06CopperCoffinTier,
  entryMapId: string,
  prepSnapshot: Volume12C06CopperCoffinPrepSnapshot,
  startedAt: number
): CombatC06CopperCoffinState {
  const statCfg = V12_C06_COPPER_COFFIN_TIER_STATS[tier];
  const resolvedEntry: 'endgame_beyond_jidao_domain' | 'map_v12_c06_exb01_copper_coffin_arena' =
    entryMapId === V12_C06_LEGACY_COPPER_COFFIN_MAP_ID
      ? V12_C06_LEGACY_COPPER_COFFIN_MAP_ID
      : V12_C06_CANONICAL_COPPER_COFFIN_MAP_ID;
  return {
    monsterId: 'special_boss_copper_coffin_lord',
    tier,
    tierCode: statCfg.code,
    tierName: statCfg.name,
    entryMapId: resolvedEntry,
    startedAt,
    prepSnapshot,
    frozenStats: statCfg.stats,
    phase: 1,
    phaseTransitions: 0,
    triggeredThresholds: [],
    shieldHp: 0,
    shieldTriggers: 0,
    totalShieldGenerated: 0,
    healTriggers: 0,
    totalHealAmount: 0,
    finalStageAtkBoostApplied: false,
    finalStageAtkBoostPct: 0,
    outputSuppressTimerSec: 0,
    outputSuppressRemainingSec: 0,
    outputSuppressRatio: 0,
    outputSuppressTriggers: 0,
    recoverySuppressTimerSec: 0,
    recoverySuppressRemainingSec: 0,
    recoverySuppressRatio: 0,
    recoverySuppressTriggers: 0,
    quakeTimerSec: 0,
    quakeTriggers: 0,
    counterTimerSec: 0,
    counterTriggers: 0,
    totalCounterDamage: 0,
    elapsedCombatSec: 0,
    triggerCounts: {},
  };
}

export function getV12C06CopperCoffinRuntimeModifiers(
  monster: MonsterDefinition | undefined | null,
  coffin: CombatC06CopperCoffinState | undefined | null
): {
  playerOutputSuppressRatio: number;
  playerHealSuppressRatio: number;
  bossAtkMult: number;
} {
  if (!monster || !coffin || !isV12C06CopperCoffinBossId(monster.id)) {
    return { playerOutputSuppressRatio: 0, playerHealSuppressRatio: 0, bossAtkMult: 1 };
  }
  return {
    playerOutputSuppressRatio:
      coffin.outputSuppressRemainingSec > 0 ? coffin.outputSuppressRatio : 0,
    playerHealSuppressRatio:
      coffin.recoverySuppressRemainingSec > 0 ? coffin.recoverySuppressRatio : 0,
    bossAtkMult: coffin.finalStageAtkBoostApplied ? 1 + coffin.finalStageAtkBoostPct : 1,
  };
}

/**
 * Tick Copper Coffin periodic mechanisms (outputSuppress, recoverySuppress, quakeBurst, counterAttack).
 * Uses ONLY frozen per-battle prepSnapshot multipliers; strictly non-recursive; capped counters.
 */
export function tickV12C06CopperCoffinMechanics(
  state: GameState,
  monster: MonsterDefinition,
  dt: number,
  stats: DerivedStats
): {
  directPlayerDamage: number;
  logs: V12C06BossLogEntry[];
} {
  const logs: V12C06BossLogEntry[] = [];
  const coffin = state.combat.c06CopperCoffin;
  if (!coffin || !isV12C06CopperCoffinBossId(monster.id) || !Number.isFinite(dt) || dt <= 0) {
    return { directPlayerDamage: 0, logs };
  }

  coffin.elapsedCombatSec += dt;

  // Tick active debuff durations
  if (coffin.outputSuppressRemainingSec > 0) {
    coffin.outputSuppressRemainingSec = Math.max(0, coffin.outputSuppressRemainingSec - dt);
    if (coffin.outputSuppressRemainingSec <= 0) {
      coffin.outputSuppressRatio = 0;
    }
  }
  if (coffin.recoverySuppressRemainingSec > 0) {
    coffin.recoverySuppressRemainingSec = Math.max(0, coffin.recoverySuppressRemainingSec - dt);
    if (coffin.recoverySuppressRemainingSec <= 0) {
      coffin.recoverySuppressRatio = 0;
    }
  }

  const mechCfg = V12_C06_COPPER_COFFIN_TIER_MECHS[coffin.tier];
  const mults = coffin.prepSnapshot.multipliers;
  let directPlayerDamage = 0;

  // 1. Periodic Output Suppress (T1 / T2 / T4)
  if (mechCfg.outputSuppress) {
    const { intervalSec, ratio, durationSec, name } = mechCfg.outputSuppress;
    coffin.outputSuppressTimerSec += dt;
    while (coffin.outputSuppressTimerSec >= intervalSec) {
      coffin.outputSuppressTimerSec -= intervalSec;
      const effRatio = Math.max(0, Math.min(0.95, ratio * mults.outputSuppressMult));
      coffin.outputSuppressRemainingSec = durationSec;
      coffin.outputSuppressRatio = effRatio;
      coffin.outputSuppressTriggers += 1;
      incTrigger(coffin, name);
      logs.push({
        message: `【${name}】${monster.name} 施展输出压制，你的输出降低 ${(effRatio * 100).toFixed(1)}%，持续 ${durationSec} 秒！`,
        highlight: 'gold',
      });
    }
  }

  // 2. Periodic Recovery Suppress (T3 / T4)
  if (mechCfg.recoverySuppress) {
    const { intervalSec, ratio, durationSec, name } = mechCfg.recoverySuppress;
    coffin.recoverySuppressTimerSec += dt;
    while (coffin.recoverySuppressTimerSec >= intervalSec) {
      coffin.recoverySuppressTimerSec -= intervalSec;
      const effRatio = Math.max(0, Math.min(0.95, ratio * mults.recoverySuppressMult));
      coffin.recoverySuppressRemainingSec = durationSec;
      coffin.recoverySuppressRatio = effRatio;
      coffin.recoverySuppressTriggers += 1;
      incTrigger(coffin, name);
      logs.push({
        message: `【${name}】${monster.name} 截断气血回复，你的治疗效果降低 ${(effRatio * 100).toFixed(1)}%，持续 ${durationSec} 秒！`,
        highlight: 'gold',
      });
    }
  }

  // 3. Periodic Quake Burst (T1: 1.5x ATK mitigated by player DEF & mitigation, non-recursive)
  if (mechCfg.quakeBurst) {
    const { intervalSec, atkMult, name } = mechCfg.quakeBurst;
    coffin.quakeTimerSec += dt;
    while (coffin.quakeTimerSec >= intervalSec) {
      coffin.quakeTimerSec -= intervalSec;
      coffin.quakeTriggers += 1;
      incTrigger(coffin, name);
      const bossAtk =
        coffin.frozenStats.atk *
        (coffin.finalStageAtkBoostApplied ? 1 + coffin.finalStageAtkBoostPct : 1) *
        atkMult;
      const effDef = Math.max(0, stats.def * (1 - coffin.frozenStats.ignoreDefRate));
      const rawDmg = Math.max(1, bossAtk - effDef * 0.65);
      const mit = Math.min(0.78, Math.max(0, stats.dmgReduction + stats.waterAdaptBonus * 0.4));
      const dmg = Math.max(1, Math.round(rawDmg * (1 - mit)));
      directPlayerDamage += dmg;
      logs.push({
        message: `【${name}】${monster.name} 引发万古道震，造成 ${dmg.toExponential(2)} 点直接冲击伤害！`,
        highlight: 'cinnabar',
      });
    }
  }

  // 4. Finite Non-Recursive Counter Attack (T3 / T4, max 3 triggers)
  if (mechCfg.counterAttack && coffin.counterTriggers < mechCfg.counterAttack.maxTriggers) {
    const { maxTriggers, intervalSec, playerMaxHpRatio, name } = mechCfg.counterAttack;
    coffin.counterTimerSec += dt;
    while (coffin.counterTimerSec >= intervalSec && coffin.counterTriggers < maxTriggers) {
      coffin.counterTimerSec -= intervalSec;
      coffin.counterTriggers += 1;
      incTrigger(coffin, name);
      const effRatio = playerMaxHpRatio * mults.counterDamageMult;
      const dmg = Math.max(1, Math.round(stats.maxHp * effRatio));
      coffin.totalCounterDamage += dmg;
      directPlayerDamage += dmg;
      logs.push({
        message: `【${name} ${coffin.counterTriggers}/${maxTriggers}】${monster.name} 发动有限反击（${(effRatio * 100).toFixed(1)}% 最大气血），造成 ${dmg.toExponential(2)} 点伤害！`,
        highlight: 'cinnabar',
      });
    }
  }

  return { directPlayerDamage, logs };
}

/**
 * Apply player damage to Copper Coffin Lord, handling finite shield absorption,
 * monotonic phase transitions, one-time shields, one-time heals (no phase retrigger!),
 * and final-stage ATK boost.
 */
export function applyV12C06CopperCoffinDamage(
  monster: MonsterDefinition,
  currentHp: number,
  rawDmg: number,
  coffin: CombatC06CopperCoffinState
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

  const maxHp = Math.max(1, coffin.frozenStats.hp);
  let remainingDmg = Math.max(1, Math.round(rawDmg));

  let shieldDamageDealt = 0;
  if (coffin.shieldHp > 0) {
    const absorbed = Math.min(coffin.shieldHp, remainingDmg);
    coffin.shieldHp = Math.max(0, coffin.shieldHp - absorbed);
    remainingDmg -= absorbed;
    shieldDamageDealt = absorbed;
  }

  let nextHp = Math.max(0, currentHp - remainingDmg);
  const hpDamageDealt = Math.max(0, currentHp - nextHp);

  // Thresholds NEVER trigger on lethal blow (nextHp <= 0)
  if (nextHp <= 0) {
    return { nextMonsterHp: 0, hpDamageDealt, shieldDamageDealt, logs };
  }

  const hpPct = (nextHp / maxHp) * 100;
  const mechCfg = V12_C06_COPPER_COFFIN_TIER_MECHS[coffin.tier];
  const mults = coffin.prepSnapshot.multipliers;

  // 1. Monotonic phase transitions (phaseThresholdsPct sorted descending, e.g. [75, 50, 25])
  for (let idx = 0; idx < mechCfg.phaseThresholdsPct.length; idx++) {
    const thresh = mechCfg.phaseThresholdsPct[idx];
    const targetPhase = (idx + 2) as 2 | 3 | 4;
    const key = `phase_${targetPhase}_${thresh}`;
    if (hpPct <= thresh && !coffin.triggeredThresholds.includes(key)) {
      coffin.triggeredThresholds.push(key);
      if (targetPhase > coffin.phase) {
        coffin.phase = targetPhase;
      }
      coffin.phaseTransitions += 1;
      incTrigger(coffin, `phase_transition_${targetPhase}`);
      logs.push({
        message: `【阶段切换·P${targetPhase}】${monster.name} 生命降至 ${thresh}%，步入第 ${targetPhase}/${mechCfg.stageCount} 阶段！`,
        highlight: 'gold',
      });
      if (
        targetPhase === mechCfg.stageCount &&
        mechCfg.finalStageAtkBoostPct > 0 &&
        !coffin.finalStageAtkBoostApplied
      ) {
        coffin.finalStageAtkBoostApplied = true;
        coffin.finalStageAtkBoostPct = mechCfg.finalStageAtkBoostPct;
        incTrigger(coffin, 'final_stage_atk_boost');
        logs.push({
          message: `【终段狂压】${monster.name} 进入终段，攻击提升 +${Math.round(mechCfg.finalStageAtkBoostPct * 100)}%！`,
          highlight: 'cinnabar',
        });
      }
    }
  }

  // 2. Finite one-time shield triggers (scaled by prepSnapshot.multipliers.shieldMult)
  for (const st of mechCfg.shieldTriggers) {
    const key = `shield_${st.atHpPct}_${st.name}`;
    if (hpPct <= st.atHpPct && !coffin.triggeredThresholds.includes(key)) {
      coffin.triggeredThresholds.push(key);
      coffin.shieldTriggers += 1;
      incTrigger(coffin, st.name);
      const shieldAmt = Math.max(1, Math.round(maxHp * st.maxHpRatio * mults.shieldMult));
      coffin.shieldHp = shieldAmt; // finite replacement, never stacks infinitely
      coffin.totalShieldGenerated += shieldAmt;
      logs.push({
        message: `【${st.name}】${monster.name} 展开有限护盾（${(st.maxHpRatio * mults.shieldMult * 100).toFixed(1)}% 最大生命）！`,
        highlight: 'gold',
      });
    }
  }

  // 3. Finite one-time heal triggers (scaled by prepSnapshot.multipliers.healMult; NEVER resets phase!)
  for (const ht of mechCfg.healTriggers) {
    const key = `heal_${ht.atHpPct}_${ht.name}`;
    if (hpPct <= ht.atHpPct && !coffin.triggeredThresholds.includes(key)) {
      coffin.triggeredThresholds.push(key);
      coffin.healTriggers += 1;
      incTrigger(coffin, ht.name);
      const healAmt = Math.max(1, Math.round(maxHp * ht.maxHpRatio * mults.healMult));
      nextHp = Math.min(maxHp, nextHp + healAmt);
      coffin.totalHealAmount += healAmt;
      logs.push({
        message: `【${ht.name}】${monster.name} 触发一次性有限复苏（+${(ht.maxHpRatio * mults.healMult * 100).toFixed(1)}% 最大生命，阶段不回退）！`,
        highlight: 'gold',
      });
    }
  }

  return { nextMonsterHp: nextHp, hpDamageDealt, shieldDamageDealt, logs };
}
