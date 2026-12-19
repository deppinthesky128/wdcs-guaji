import { simulatePeriodicEncounter } from './combatSystem';
import { isV12C03CombatMechMonster } from './volume12C03CombatMech';
import { isV12C04CombatMechMonster } from './volume12C04CombatMech';
import { applyV12C05PostDamageHooks, isV12C05CombatMechMonster } from './volume12C05CombatMech';
import {
  V12_C05_PLATEAU_ID,
  getV12C05PlateauCondensationReduction,
  getV12C05PlateauOutputSuppressRatio,
  getV12C05PlateauShieldHealMults,
} from './volume12Content05TerminalSystem';
import { ITEMS } from '../data/items';
import { isV12OnlineOnlyEndgameTarget } from '../data/volume12WorldData';
import {
  BossPhaseDefinition,
  BossPhaseRuntimeState,
  BossSkillDefinition,
  DerivedStats,
  GameState,
  MonsterDefinition,
} from '../types';
import {
  applyV11HardMaxHitCap,
  applyV11PhaseDamageCompression,
  clampMonsterCritDmgReduction,
  computeExpectedActiveSkillMult,
  computeV11WeirdDamageMultiplier,
  getV11CorruptionDamageTakenMult,
} from './v11CombatBalance';
import {
  applyV11CorruptionBurst,
  computeV11CorruptionRatePerSec,
  settleV11CorruptionExposure,
} from './v11CorruptionSystem';
import {
  evaluateV12AncestorCounterAttenuation,
  evaluateV12ChannelBossAttenuation,
  checkGlobalSaveWriteAccess,
  evaluateV12CombatMechFactor,
  V12AncestorCounterAttenuation,
} from './volume12System';

/**
 * Shared Deterministic Multi-Phase Boss Engine (Online + Offline Unified Core)
 * - Online combatSystem.ts drives this engine at 10Hz ticks.
 * - Offline offlineSystem.ts drives simulateOfflineMultiPhaseBossEncounter using the EXACT
 *   same phase lock, shield absorption, invulnerability window, Boss skill rotation,
 *   V11 weirdDmgBonus, and v11Corruption 80-threshold safe retreat logic!
 */

export function isMultiPhaseMonster(monster: MonsterDefinition | undefined | null): boolean {
  return Boolean(monster && Array.isArray(monster.phases) && monster.phases.length > 0);
}

export function getSortedPhases(monster: MonsterDefinition): BossPhaseDefinition[] {
  if (!monster.phases || monster.phases.length === 0) return [];
  return [...monster.phases].sort((a, b) => a.phaseIndex - b.phaseIndex);
}

export function initBossPhaseRuntimeState(
  monster: MonsterDefinition,
  options?: { v12AncestorAttenuation?: V12AncestorCounterAttenuation }
): BossPhaseRuntimeState {
  const sorted = getSortedPhases(monster);
  const first = sorted[0];
  const initialCooldowns: Record<string, number> = {};
  for (const sk of first?.skills ?? []) {
    initialCooldowns[sk.id] = sk.cooldownSec * 0.5;
  }
  const shieldMult = options?.v12AncestorAttenuation?.shieldMult ?? 1;
  const rawShield = first?.shieldHpRatio ? Math.round(monster.hp * first.shieldHpRatio * shieldMult) : 0;
  return {
    ...(sorted.some(p => p.periodicHeal || p.playerOutputDebuff) && {
      mechElapsedSec: 0, periodicHealTimerSec: 0,
      channelTotals: { hpDamage: 0, shieldDamage: 0, periodicHeal: 0, revivalHeal: 0, revivals: 0 },
    }),
    monsterId: monster.id,
    currentPhaseIndex: first?.phaseIndex ?? 1,
    currentPhaseName: first?.name ?? '阶段一',
    triggeredPhaseIndices: first ? [first.phaseIndex] : [1],
    shieldHp: rawShield,
    shieldMaxHp: rawShield,
    invulnerableRemainingSec: first?.invulnerableSec ?? 0,
    bossSkillCooldowns: initialCooldowns,
    lastPhaseBanner: first?.onEnterNarrative,
  };
}

export function getActiveBossPhaseDef(
  monster: MonsterDefinition,
  runtime?: BossPhaseRuntimeState
): BossPhaseDefinition | null {
  const sorted = getSortedPhases(monster);
  if (sorted.length === 0) return null;
  if (!runtime) return sorted[0];
  return sorted.find((p) => p.phaseIndex === runtime.currentPhaseIndex) ?? sorted[0];
}

export function getEffectiveBossStats(
  monster: MonsterDefinition,
  runtime?: BossPhaseRuntimeState
): {
  atk: number;
  def: number;
  attackSpeed: number;
  dmgReductionBonus: number;
  ignoreDefRate: number;
} {
  const phase = getActiveBossPhaseDef(monster, runtime);
  return {
    atk: monster.atk * (phase?.atkMult ?? 1),
    def: monster.def * (phase?.defMult ?? 1),
    attackSpeed: monster.attackSpeed * (phase?.attackSpeedMult ?? 1),
    dmgReductionBonus: Math.max(0, Math.min(0.65, phase?.dmgReductionBonus ?? 0)),
    ignoreDefRate: monster.ignoreDefRate ?? 0,
  };
}

export interface PhaseDamageResult {
  nextMonsterHp: number;
  hpDamageDealt: number;
  shieldDamageDealt: number;
  blockedByInvulnerable: boolean;
  enteredPhase?: BossPhaseDefinition;
  phaseNarrative?: string;
  phaseCorruptionBurst: number;
  c05Logs?: Array<{ message: string; highlight?: 'gold' | 'jade' | 'cinnabar' | 'rare' }>;
}

/**
 * Applies incoming player damage to a multi-phase Boss with:
 * 1. Invulnerability check (blocks damage while invulnerableRemainingSec > 0)
 * 2. Phase dmgReductionBonus
 * 3. Shield absorption before HP
 * 4. Sequential HP threshold lock (high-burst hits clamp to next phase HP% so phase mechanics cannot be skipped)
 */
export function applyDamageWithPhaseLocks(
  monster: MonsterDefinition,
  runtime: BossPhaseRuntimeState,
  currentHp: number,
  rawDamage: number,
  options?: { state?: GameState; v12AncestorAttenuation?: V12AncestorCounterAttenuation }
): PhaseDamageResult {
  if (runtime.invulnerableRemainingSec > 0) {
    return {
      nextMonsterHp: currentHp,
      hpDamageDealt: 0,
      shieldDamageDealt: 0,
      blockedByInvulnerable: true,
      phaseCorruptionBurst: 0,
    };
  }

  const channel = options?.state && runtime.mechElapsedSec !== undefined
    ? evaluateV12ChannelBossAttenuation(options.state, monster) : undefined;
  let shieldMult = (options?.v12AncestorAttenuation?.shieldMult ?? 1) * (channel?.shieldMult ?? 1);
  const dmgReductionMult = (options?.v12AncestorAttenuation?.dmgReductionMult ?? 1) * (channel?.dmgReductionMult ?? 1);
  let healMult = (options?.v12AncestorAttenuation?.healMult ?? 1) * (channel?.reviveMult ?? 1);
  if (monster.id === V12_C05_PLATEAU_ID && options?.state) {
    // WP-D03/D05: four pillar weaken + frozen K08/K09 prep + P1 condensation + P3 suppression
    const sh = getV12C05PlateauShieldHealMults(options.state);
    shieldMult *= sh.shieldMult;
    healMult *= sh.healMult;
    const condRed = getV12C05PlateauCondensationReduction(options.state);
    const suppDrop = getV12C05PlateauOutputSuppressRatio(options.state);
    if (condRed > 0 || suppDrop > 0) {
      rawDamage = Math.max(1, Math.round(rawDamage * (1 - condRed) * (1 - suppDrop)));
    }
  }

  const phase = getActiveBossPhaseDef(monster, runtime);
  const window = phase?.playerOutputDebuff;
  if (window && (!window.activeWhileShieldOnly || runtime.shieldHp > 0)) {
    const t = runtime.mechElapsedSec ?? 0;
    const cycle = window.cycleSec;
    const duration = Math.max(monster.id === 'v12_boss_four_poles_emperor' ? 3 : 0,
      window.durationSec * (channel?.debuffDurationMult ?? 1));
    if (Number.isFinite(cycle) && cycle > 0 && (window.startImmediately || t >= cycle)
        && t % cycle < duration && Number.isFinite(window.baseDropRatio)) {
      rawDamage *= 1 - Math.min(1, Math.max(0, window.baseDropRatio * (channel?.debuffMult ?? 1)));
    }
  }
  const dmgAfterPhaseRes = Math.max(
    1,
    Math.round(rawDamage * (1 - (phase?.dmgReductionBonus ?? 0) * dmgReductionMult))
  );
  let remaining = dmgAfterPhaseRes;
  let shieldDamageDealt = 0;
  let effectiveCurrentHp = currentHp;

  if (runtime.shieldHp > 0) {
    shieldDamageDealt = Math.min(runtime.shieldHp, remaining);
    runtime.shieldHp = Math.max(0, runtime.shieldHp - shieldDamageDealt);
    remaining -= shieldDamageDealt;
    if (runtime.channelTotals) runtime.channelTotals.shieldDamage += shieldDamageDealt;
    if (
      monster.id === 'v12_boss_fiend_heavenly_phoenix' &&
      runtime.currentPhaseIndex === 2 &&
      runtime.shieldHp <= 0 &&
      options?.state?.combat.c03Mech &&
      !options.state.combat.c03Mech.phoenixNirvanaUsed
    ) {
      const c03 = options.state.combat.c03Mech;
      c03.phoenixNirvanaUsed = true;
      c03.healTriggerCount += 1;
      const nirvanaRatio = c03.prepSnapshot.individualPrepActive ? 0.15 : 0.2;
      const healAmt = Math.round(monster.hp * nirvanaRatio);
      const nextAfterHeal = Math.min(monster.hp, effectiveCurrentHp + healAmt);
      c03.totalHealAmount += Math.max(0, nextAfterHeal - effectiveCurrentHp);
      effectiveCurrentHp = nextAfterHeal;
    }
  }

  if (remaining <= 0) {
    return {
      nextMonsterHp: effectiveCurrentHp,
      hpDamageDealt: 0,
      shieldDamageDealt,
      blockedByInvulnerable: false,
      phaseCorruptionBurst: 0,
    };
  }

  // Find the next untriggered phase threshold below current HP
  const sorted = getSortedPhases(monster);
  const nextPhase = sorted.find(
    (p) => !runtime.triggeredPhaseIndices.includes(p.phaseIndex) && p.hpThresholdPct < 1.0
  );

  let nextHp = Math.max(0, effectiveCurrentHp - remaining);
  let revivalHeal = 0;
  let enteredPhase: BossPhaseDefinition | undefined;
  let phaseCorruptionBurst = 0;

  if (nextPhase) {
    const thresholdHp = Math.max(1, Math.floor(monster.hp * nextPhase.hpThresholdPct));
    if (nextHp <= thresholdHp) {
      if (nextPhase.lockHpAtThreshold !== false) {
        nextHp = thresholdHp;
      }
      runtime.triggeredPhaseIndices.push(nextPhase.phaseIndex);
      runtime.currentPhaseIndex = nextPhase.phaseIndex;
      if (runtime.periodicHealTimerSec !== undefined) runtime.periodicHealTimerSec = 0;
      runtime.currentPhaseName = nextPhase.name;
      const newShield = nextPhase.shieldHpRatio
        ? Math.round(monster.hp * nextPhase.shieldHpRatio * shieldMult)
        : 0;
      runtime.shieldHp = newShield;
      runtime.shieldMaxHp = newShield;
      runtime.invulnerableRemainingSec = nextPhase.invulnerableSec ?? 0;
      let plateauAppliedHeal = 0;
      if (typeof nextPhase.onEnterHealRatio === 'number' && Number.isFinite(nextPhase.onEnterHealRatio) && nextPhase.onEnterHealRatio > 0) {
        const clampedHealRatio = Math.min(0.35, Math.max(0, nextPhase.onEnterHealRatio));
        const healAmount = Math.round(monster.hp * clampedHealRatio * healMult);
        const hpBeforeHeal = nextHp;
        if (runtime.channelTotals) {
          revivalHeal = Math.min(monster.hp - nextHp, healAmount);
          runtime.channelTotals.revivalHeal += revivalHeal;
          runtime.channelTotals.revivals++;
        }
        nextHp = Math.min(monster.hp, nextHp + healAmount);
        plateauAppliedHeal = Math.max(0, nextHp - hpBeforeHeal);
      }
      if (monster.id === V12_C05_PLATEAU_ID && options?.state) {
        const tm = options.state.combat.c05TerminalMech;
        if (tm && tm.monsterId === monster.id) {
          tm.phaseIndex = Math.max(tm.phaseIndex, nextPhase.phaseIndex);
          tm.shieldTriggersUsed += 1;
          tm.phaseShieldApplied[nextPhase.phaseIndex] = newShield;
          if (plateauAppliedHeal > 0) {
            tm.healTriggersUsed += 1;
            tm.totalHealAmount += plateauAppliedHeal;
            tm.totalHealMaxHpRatio = tm.totalHealAmount / Math.max(1, monster.hp);
            tm.phaseHealApplied[nextPhase.phaseIndex] = plateauAppliedHeal;
          }

        }
      }
      for (const sk of nextPhase.skills ?? []) {
        runtime.bossSkillCooldowns[sk.id] = sk.cooldownSec * 0.6;
      }
      if (nextPhase.onEnterNarrative) {
        runtime.lastPhaseBanner = nextPhase.onEnterNarrative;
      }
      enteredPhase = nextPhase;
      phaseCorruptionBurst = nextPhase.onEnterCorruptionGain ?? 0;
    }
  }

  let c05Logs: PhaseDamageResult['c05Logs'];
  if (options?.state?.combat.c05Mech && options.state.combat.c05Mech.monsterId === monster.id) {
    const c05Hook = applyV12C05PostDamageHooks(options.state, monster, nextHp, options.state.combat.c05Mech);
    if (c05Hook.hp !== nextHp) nextHp = c05Hook.hp;
    if (c05Hook.logs.length > 0) c05Logs = c05Hook.logs;
  }
  const hpDamageDealt = Math.max(0, currentHp - nextHp + revivalHeal);
  if (runtime.channelTotals) runtime.channelTotals.hpDamage += hpDamageDealt;
  return {
    nextMonsterHp: nextHp,
    hpDamageDealt,
    shieldDamageDealt,
    blockedByInvulnerable: false,
    enteredPhase,
    phaseNarrative: enteredPhase?.onEnterNarrative,
    phaseCorruptionBurst,
    ...(c05Logs ? { c05Logs } : {}),
  };
}

// Count whole cycles in constant time. Round the clock, never the duration of a window.
export function advanceBossMechanics(state: GameState, monster: MonsterDefinition,
  runtime: BossPhaseRuntimeState, hp: number, dt: number): number {
  if (runtime.mechElapsedSec === undefined || !Number.isFinite(dt) || dt <= 0 || hp <= 0) return hp;
  const seconds = (n: number) => Math.round(n * 1e9) / 1e9;
  const t = seconds(runtime.mechElapsedSec + dt);
  if (!Number.isFinite(t)) return hp;
  runtime.mechElapsedSec = t;
  const heal = getActiveBossPhaseDef(monster, runtime)?.periodicHeal;
  if (!heal || !Number.isFinite(heal.cycleSec) || heal.cycleSec <= 0 ||
      !Number.isFinite(heal.hpRatio) || heal.hpRatio <= 0) return hp;
  const elapsed = seconds((runtime.periodicHealTimerSec ?? 0) + dt);
  const cycles = Math.floor(elapsed / heal.cycleSec + 1e-10);
  if (!Number.isSafeInteger(cycles)) return hp;
  runtime.periodicHealTimerSec = Math.max(0, seconds(elapsed - cycles * heal.cycleSec));
  if (!cycles) return hp;
  const mult = evaluateV12ChannelBossAttenuation(state, monster).periodicHealMult;
  const next = Math.min(monster.hp, hp + cycles * Math.round(monster.hp * heal.hpRatio * mult));
  if (runtime.channelTotals) runtime.channelTotals.periodicHeal += next - hp;
  return next;
}

export interface BossSkillTickResult {
  triggeredSkill?: BossSkillDefinition;
}

/**
 * Advances invulnerability timer & Boss active skill cooldowns by dt seconds.
 * Returns at most one ready Boss skill per tick for deterministic resolution.
 */
export function tickBossPhaseTimers(
  monster: MonsterDefinition,
  runtime: BossPhaseRuntimeState,
  dt: number
): BossSkillTickResult {
  if (runtime.invulnerableRemainingSec > 0) {
    runtime.invulnerableRemainingSec = Math.max(0, runtime.invulnerableRemainingSec - dt);
  }
  const phase = getActiveBossPhaseDef(monster, runtime);
  const skills = phase?.skills ?? [];
  let triggeredSkill: BossSkillDefinition | undefined;

  for (const sk of skills) {
    const prev = runtime.bossSkillCooldowns[sk.id] ?? sk.cooldownSec;
    const next = Math.max(0, prev - dt);
    if (!triggeredSkill && next <= 0 && runtime.invulnerableRemainingSec <= 0) {
      triggeredSkill = sk;
      runtime.bossSkillCooldowns[sk.id] = sk.cooldownSec;
      runtime.lastBossSkillText = `${sk.name}：${sk.narrative}`;
    } else {
      runtime.bossSkillCooldowns[sk.id] = next;
    }
  }

  return { triggeredSkill };
}

export interface OfflineMultiPhaseResult {
  won: boolean;
  retreatedByHp: boolean;
  retreatedByCorruption: boolean;
  elapsedSec: number;
  phasesTriggered: number;
  healingItemsConsumed: number;
  totals?: BossPhaseRuntimeState['channelTotals'];
  retreatMessage?: string;
}

/**
 * Deterministic Offline Multi-Phase Boss Simulator (Decision Q2: shared full multi-phase logic!).
 * Simulates a complete single encounter against a multi-phase Boss using discrete 0.5s steps
 * (capped at 1800s max encounter time so offline settlement always runs in < 10ms)
 * while applying identical phase locks, shields, invulnerability windows, Boss skills,
 * V11 weirdDmgBonus, auto-heal consumption, and v11Corruption 80-threshold safe retreat!
 */
export function simulateOfflineMultiPhaseBossEncounter(
  state: GameState,
  monster: MonsterDefinition,
  stats: DerivedStats,
  maxDurationSec: number,
  now = Date.now(),
  rng: () => number = Math.random
): OfflineMultiPhaseResult {
  if (
    isV12OnlineOnlyEndgameTarget(
      state.activity.type === 'combat' ? state.activity.mapId : undefined,
      monster.id,
      monster.mapId
    )
  ) {
    return {
      won: false,
      retreatedByHp: false,
      retreatedByCorruption: false,
      elapsedSec: 0,
      phasesTriggered: 0,
      healingItemsConsumed: 0,
    };
  }
  if (
    monster.phases?.some(p => p.periodicHeal || p.playerOutputDebuff) ||
    isV12C03CombatMechMonster(monster.id) ||
    isV12C04CombatMechMonster(monster.id) ||
    isV12C05CombatMechMonster(monster.id)
  ) {
    if (!checkGlobalSaveWriteAccess(state, now, '周期首领离线结算').allowed) {
      return { won: false, retreatedByHp: false, retreatedByCorruption: false,
        elapsedSec: 0, phasesTriggered: 0, healingItemsConsumed: 0 };
    }
    const { hp, qi, inventory, v12CorruptionAfter, ...result } = simulatePeriodicEncounter(state, monster, stats, maxDurationSec, now, rng, 'offline');
    state.currentHp = hp;
    state.currentQi = qi;
    state.inventory = inventory;
    if (typeof v12CorruptionAfter === 'number' && Number.isFinite(v12CorruptionAfter) && state.volume12) {
      state.volume12.v12Corruption = v12CorruptionAfter;
    }
    return result;
  }
  const ancestorAttn = evaluateV12AncestorCounterAttenuation(state, monster);
  const runtime = initBossPhaseRuntimeState(monster, { v12AncestorAttenuation: ancestorAttn });
  let monsterHp = monster.hp;
  let playerHp = Math.max(1, state.currentHp);
  let playerAtkTimer = 0;
  let bossAtkTimer = 0;
  let elapsed = 0;
  let healingItemsConsumed = 0;

  const stepSec = 0.5;
  const simCapSec = Math.min(Math.max(1, maxDurationSec), 1800);
  const playerInterval = Math.max(0.35, 1 / Math.max(0.3, stats.attackSpeed));
  const v11WeirdMult = computeV11WeirdDamageMultiplier(stats.v11WeirdDmgBonus ?? 0, monster);
  const critReduction = clampMonsterCritDmgReduction(monster);
  const effectiveCritMult = 1 + Math.max(0, stats.critDmg - 1) * (1 - critReduction);
  const expectedCritMult = 1 + Math.max(0, Math.min(1, stats.critRate)) * (effectiveCritMult - 1);
  const comboWeight = stats.activeStyleId === 'sword' || stats.kunpengStage >= 4 ? 0.48 : 0.35;
  const expectedComboMult = 1 + Math.max(0, stats.comboRate) * comboWeight;
  const expectedSkillMult = computeExpectedActiveSkillMult(state, stats);
  const effectiveHit = Math.max(0.55, Math.min(0.98, stats.hitRate - monster.dodgeRate * 0.6));
  const effectiveDefFactor = Math.max(0.15, 1 - stats.armorPen);
  const weaponDef = state.equipment.weapon ? ITEMS[state.equipment.weapon.itemId] : undefined;
  const hasSwordQi =
    stats.swordQiDmg > 0 && (stats.activeStyleId === 'sword' || weaponDef?.weaponType === 'sword');
  const mapRatePerSec = computeV11CorruptionRatePerSec(state, monster.mapId);

  const tryAutoHeal = (): boolean => {
    const threshold = state.combatBuild?.strategy?.healThreshold ?? state.settings.autoEatThreshold ?? 0.5;
    if (playerHp > stats.maxHp * threshold) return false;
    const healItem = state.inventory.find(
      (i) =>
        i.quantity > 0 &&
        i.itemId !== 'pill_v12_clear_origin_elixir' &&
        i.itemId !== 'pill_v12_pure_lotus_dew' &&
        (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0
    );
    if (!healItem) return false;
    const healAmt = ITEMS[healItem.itemId]?.consumeEffect?.healHp ?? 0;
    if (healAmt <= 0) return false;
    healItem.quantity -= 1;
    if (healItem.quantity <= 0) {
      const idx = state.inventory.indexOf(healItem);
      if (idx >= 0) state.inventory.splice(idx, 1);
    }
    playerHp = Math.min(stats.maxHp, playerHp + healAmt);
    healingItemsConsumed += 1;
    return true;
  };

  while (elapsed < simCapSec && monsterHp > 0 && playerHp > 0) {
    const dt = Math.min(stepSec, simCapSec - elapsed);
    elapsed += dt;
    const v12Mech = evaluateV12CombatMechFactor(state, monster, { bossPhaseRuntime: runtime });

    // 1. Ambient V11 corruption exposure during encounter
    if (mapRatePerSec > 0) {
      const expRes = settleV11CorruptionExposure(state, dt, monster.mapId, {
        now,
        sourceLabel: `离线激战·${monster.name}`,
      });
      if (expRes.triggeredCriticalRetreat) {
        return {
          won: false,
          retreatedByHp: false,
          retreatedByCorruption: true,
          elapsedSec: elapsed,
          phasesTriggered: runtime.triggeredPhaseIndices.length,
          healingItemsConsumed,
          retreatMessage: expRes.retreatMessage,
        };
      }
    }

    // Dynamic V11 corruption combat & incoming damage multipliers
    const v11CorruptPenalty = monster.isV11WeirdEntity
      ? (stats.v11CorruptionPenaltyMult ?? 1)
      : 1;
    const v11DmgTakenMult = getV11CorruptionDamageTakenMult(state, monster, monster.mapId);

    // 2. Tick Boss invulnerability & active skills
    const effStats = getEffectiveBossStats(monster, runtime);
    const skillTick = tickBossPhaseTimers(monster, runtime, dt);
    if (skillTick.triggeredSkill) {
      const sk = skillTick.triggeredSkill;
      const ignoreDef = Math.max(0, Math.min(0.95, effStats.ignoreDefRate + (sk.ignoreDefBonus ?? 0)));
      const effPlayerDef = Math.max(0, stats.def * (1 - ignoreDef));
      const rawBossDmg = Math.max(
        1,
        (effStats.atk * sk.dmgMultiplier - effPlayerDef * 0.65) *
          (1 - stats.dmgReduction) *
          v11DmgTakenMult *
          v12Mech.defenseTakenMult
      );
      playerHp = Math.max(0, playerHp - Math.round(rawBossDmg));
      if (sk.corruptionGain && sk.corruptionGain > 0) {
        const burst = applyV11CorruptionBurst(state, sk.corruptionGain, `${monster.name}·${sk.name}`, now);
        if (burst.triggeredCriticalRetreat) {
          return {
            won: false,
            retreatedByHp: false,
            retreatedByCorruption: true,
            elapsedSec: elapsed,
            phasesTriggered: runtime.triggeredPhaseIndices.length,
            healingItemsConsumed,
            retreatMessage: burst.retreatMessage,
          };
        }
      }
      tryAutoHeal();
      if (playerHp <= 0) break;
    }

    // 3. Player attack step (aligned with online combatSystem.ts)
    playerAtkTimer += dt;
    while (playerAtkTimer >= playerInterval && monsterHp > 0) {
      playerAtkTimer -= playerInterval;
      const stepMech = evaluateV12CombatMechFactor(state, monster, { bossPhaseRuntime: runtime });
      const physicalPart = Math.max(
        1,
        stats.atk * v11CorruptPenalty * expectedSkillMult - effStats.def * 0.65 * effectiveDefFactor
      );
      let baseMitigated = physicalPart * v11WeirdMult;
      if (hasSwordQi) {
        baseMitigated += stats.swordQiDmg * (expectedSkillMult > 1.05 ? 1.2 : 1.0) * v11WeirdMult;
      }
      if (stepMech.active) {
        baseMitigated *= stepMech.offenseMult;
      }
      if (stats.waterAdaptBonus > 0) {
        baseMitigated *= 1 + stats.waterAdaptBonus;
      }
      const executeMult = monsterHp <= monster.hp * 0.35 ? 1 + stats.executeDmg : 1;
      const rawHitDmg = Math.max(
        1,
        Math.round(baseMitigated * executeMult * expectedCritMult * expectedComboMult * effectiveHit)
      );
      const compressed = applyV11PhaseDamageCompression(rawHitDmg, monster);
      const hitDmg = Math.max(1, Math.round(applyV11HardMaxHitCap(compressed, monster)));
      const dmgRes = applyDamageWithPhaseLocks(monster, runtime, monsterHp, hitDmg, {
        v12AncestorAttenuation: ancestorAttn,
      });
      monsterHp = dmgRes.nextMonsterHp;

      if (dmgRes.phaseCorruptionBurst > 0) {
        const burst = applyV11CorruptionBurst(
          state,
          dmgRes.phaseCorruptionBurst,
          `${monster.name}·${dmgRes.enteredPhase?.name ?? '阶段转换'}`,
          now
        );
        if (burst.triggeredCriticalRetreat) {
          return {
            won: false,
            retreatedByHp: false,
            retreatedByCorruption: true,
            elapsedSec: elapsed,
            phasesTriggered: runtime.triggeredPhaseIndices.length,
            healingItemsConsumed,
            retreatMessage: burst.retreatMessage,
          };
        }
      }
    }

    if (monsterHp <= 0) break;

    // 4. Boss basic attack step (aligned with online combatSystem.ts)
    const bossInterval = Math.max(0.5, 1 / Math.max(0.3, effStats.attackSpeed));
    bossAtkTimer += dt;
    while (bossAtkTimer >= bossInterval && playerHp > 0) {
      bossAtkTimer -= bossInterval;
      const ignoreDodge = Math.max(0, Math.min(0.95, monster.ignoreDodgeRate ?? 0));
      const effDodge = Math.max(0, stats.dodgeRate * (1 - ignoreDodge));
      const dodgeChance = Math.max(0.03, Math.min(0.75, effDodge - (monster.hitRate - 0.85) * 0.5));
      const hitProb = Math.max(0.25, 1 - dodgeChance);
      const ignoreDef = Math.max(0, Math.min(0.95, effStats.ignoreDefRate));
      const effPlayerDef = Math.max(0, stats.def * (1 - ignoreDef));
      const totalMitigation = Math.min(0.78, stats.dmgReduction + stats.waterAdaptBonus * 0.4);
      const defCoeff = monster.isV11WeirdEntity ? 0.72 : 0.65;
      const dmgPerHit = Math.max(
        1,
        (effStats.atk - effPlayerDef * defCoeff) *
          (1 - totalMitigation) *
          v11DmgTakenMult *
          v12Mech.defenseTakenMult *
          hitProb
      );
      playerHp = Math.max(0, playerHp - Math.round(dmgPerHit));
      tryAutoHeal();
    }
  }

  state.currentHp = Math.max(1, playerHp);
  if (monsterHp <= 0) {
    return {
      won: true,
      retreatedByHp: false,
      retreatedByCorruption: false,
      elapsedSec: elapsed,
      phasesTriggered: runtime.triggeredPhaseIndices.length,
      healingItemsConsumed,
    };
  }

  return {
    won: false,
    retreatedByHp: true,
    retreatedByCorruption: false,
    elapsedSec: elapsed,
    phasesTriggered: runtime.triggeredPhaseIndices.length,
    healingItemsConsumed,
  };
}
