// Stage XII-CONTENT-06-DESIGN-02: Isolated Real-Engine Panel & Combat Calibration Harness
// Strictly read-only on production source files: temporary in-memory map/monster injection is
// always restored in `finally`, leaving zero mutations on disk or persistent registries.
import { MAPS, MONSTERS } from '../src/game/data/maps';
import { VOLUME12_ALTAR_FINAL_MAP_ID } from '../src/game/data/volume12WorldData';
import { V12_STRENGTHENING_MAX_LEVEL } from '../src/game/data/volume12StrengtheningData';
import { startCombatActivity, tickCombat } from '../src/game/systems/combatSystem';
import { computeDerivedStats } from '../src/game/systems/statsSystem';
import { V12_C05_ATTR_UNITS_PER_POINT, V12_C05_ATTR_VALUES } from '../src/game/systems/volume12Content05State';
import {
  executeV12EquipmentStrengthening,
  getV12EquipmentStrengtheningCost,
  isV12StrengtheningRegisteredItem,
} from '../src/game/systems/volume12EquipmentStrengtheningSystem';
import {
  claimV12C05AttributeEntitlements,
  executeV12C05AttributeAllocation,
  getV12C05AttributeEntitlementOverview,
} from '../src/game/systems/volume12PrimordialAttributeSystem';
import { V12_C05_PLATEAU_ID } from '../src/game/systems/volume12Content05TerminalSystem';
import {
  attackAltarSourceNode,
  reopenAltarBreakWindowWithSageResonance,
  resolveVolume12Ending,
  syncVolume12Progress,
  triggerAltarFinalBattle,
} from '../src/game/systems/volume12System';
import { buildDPanelState, PANEL_NOW } from '../src/game/testHelpers/volume12TerminalPanelFixture';
import type { GameState, MapDefinition, MonsterDefinition, Volume12C05AttributeDirection } from '../src/game/types';

export type EvidenceGrade =
  | 'PRODUCTION_ENGINE_BASELINE'
  | 'CANDIDATE_ENGINE_INJECTED'
  | 'MECHANISM_SIMULATION_ONLY'
  | 'THEORETICAL_PROJECTION';

export const FIXED_SEEDS = [7, 42, 99, 12345, 777] as const;

export function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export interface CombatRunResult {
  ok: boolean;
  won: boolean;
  reason: string;
  elapsedSec: number;
  minHpRatio: number;
  totalPlayerDamage: number;
  totalBossDamage: number;
  effectivePlayerDps: number;
  effectiveBossDps: number;
  evidenceGrade: EvidenceGrade;
  mechanismsTriggered?: Record<string, number>;
}

export function runProductionCombatMatch(
  baseState: GameState,
  mapId: string,
  monsterId: string,
  seed: number,
  maxSec: number,
  startNow: number,
  evidenceGrade: EvidenceGrade = 'PRODUCTION_ENGINE_BASELINE',
  mutateInPlace = false
): CombatRunResult {
  const state = mutateInPlace ? baseState : structuredClone(baseState);
  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  state.currentMapId = mapId;
  if (state.bossRespawns) delete state.bossRespawns[monsterId];

  const started = startCombatActivity(state, mapId, monsterId, false, startNow);
  if (!started.ok) {
    return {
      ok: false,
      won: false,
      reason: started.reason ?? 'START_FAILED',
      elapsedSec: 0,
      minHpRatio: 1,
      totalPlayerDamage: 0,
      totalBossDamage: 0,
      effectivePlayerDps: 0,
      effectiveBossDps: 0,
      evidenceGrade,
    };
  }

  const rng = makeSeededRng(seed);
  const dt = 0.1;
  let elapsed = 0;
  let t = startNow;
  let minHp = stats.maxHp;
  let won = false;
  let reopensUsed = 0;
  const initialKills = state.codex?.monsters?.[monsterId] ?? 0;
  let prevBossHp = state.combat.monsterHp;
  let prevPlayerHp = state.currentHp;
  let totalPlayerDamage = 0;
  let totalBossDamage = 0;

  while (elapsed < maxSec && state.combat.activeMonsterId === monsterId) {
    if (monsterId === V12_C05_PLATEAU_ID && state.volume12?.altarFinalBattle?.active) {
      const battle = state.volume12.altarFinalBattle;
      if (battle.sourceBreakWindowSec <= 0 && (battle.windowReopenCooldownSec ?? 0) <= 0 && reopensUsed < 2) {
        const reopen = reopenAltarBreakWindowWithSageResonance(state, t);
        if (reopen.ok) reopensUsed++;
      }
    }
    const res = tickCombat(state, dt, rng, t);
    t += Math.round(dt * 1000);
    elapsed = Number((elapsed + dt).toFixed(2));
    if (state.combat.monsterHp < prevBossHp) totalPlayerDamage += prevBossHp - state.combat.monsterHp;
    prevBossHp = state.combat.monsterHp;
    if (state.currentHp < prevPlayerHp) totalBossDamage += prevPlayerHp - state.currentHp;
    prevPlayerHp = state.currentHp;
    if (state.currentHp < minHp) minHp = state.currentHp;
    if (res.killed || (state.codex?.monsters?.[monsterId] ?? 0) > initialKills) {
      won = true;
      break;
    }
    if (state.activity.type !== 'combat' || state.currentHp <= 0) break;
  }

  return {
    ok: true,
    won,
    reason: won ? 'VICTORY' : state.currentHp <= 0 || state.activity.type !== 'combat' ? 'PLAYER_DEFEATED' : 'TIMEOUT',
    elapsedSec: elapsed,
    minHpRatio: Number((Math.max(0, minHp) / Math.max(1, stats.maxHp)).toFixed(6)),
    totalPlayerDamage,
    totalBossDamage,
    effectivePlayerDps: elapsed > 0 ? totalPlayerDamage / elapsed : 0,
    effectiveBossDps: elapsed > 0 ? totalBossDamage / elapsed : 0,
    evidenceGrade,
  };
}

/**
 * Temporarily injects a candidate C06 map & monster into in-memory MAPS/MONSTERS,
 * executes the REAL production combat engine, and unconditionally cleans up in `finally`.
 */
export function runCandidateInjectedCombatMatch(
  baseState: GameState,
  mapDef: MapDefinition,
  monsterDef: MonsterDefinition,
  seed: number,
  maxSec: number,
  startNow: number
): CombatRunResult {
  const hadMap = Object.prototype.hasOwnProperty.call(MAPS, mapDef.id);
  const hadMob = Object.prototype.hasOwnProperty.call(MONSTERS, monsterDef.id);
  const prevMap = MAPS[mapDef.id];
  const prevMob = MONSTERS[monsterDef.id];
  const curMobs = ((mapDef as any).monsters ?? []) as string[];
  MAPS[mapDef.id] = {
    ...mapDef,
    monsters: curMobs.includes(monsterDef.id) ? curMobs : [...curMobs, monsterDef.id],
  } as any;
  MONSTERS[monsterDef.id] = monsterDef;
  try {
    const injectedState = structuredClone(baseState);
    if (!injectedState.unlockedMaps.includes(mapDef.id)) {
      injectedState.unlockedMaps.push(mapDef.id);
    }
    return runProductionCombatMatch(injectedState, mapDef.id, monsterDef.id, seed, maxSec, startNow, 'CANDIDATE_ENGINE_INJECTED', true);
  } finally {
    if (hadMap) MAPS[mapDef.id] = prevMap;
    else delete MAPS[mapDef.id];
    if (hadMob) MONSTERS[monsterDef.id] = prevMob;
    else delete MONSTERS[monsterDef.id];
  }
}

export interface BossMechanismSpec {
  shieldAtHpPct?: number;
  shieldMaxHpRatio?: number;
  shieldMaxTriggers?: number;
  pulseIntervalSec?: number;
  pulsePlayerMaxHpRatio?: number;
  healAtHpPct?: number;
  healMaxHpRatio?: number;
  healMaxTriggers?: number;
  suppressIntervalSec?: number;
  suppressDurationSec?: number;
  suppressRatio?: number;
  phaseSuppressThresholdsPct?: number[];
  phaseSuppressDurationSec?: number;
  phaseSuppressRatio?: number;
  counterMaxTriggers?: number;
  counterIntervalSec?: number;
  counterPlayerMaxHpRatio?: number;
  threePhaseThresholdsPct?: [number, number];
}

/**
 * Isolated mechanism simulator built on top of the real production combat engine tick.
 * Strictly marked MECHANISM_SIMULATION_ONLY because C06 boss mechanisms are not yet wired into production source.
 */
export function runBossWithC06MechanismSim(
  baseState: GameState,
  mapDef: MapDefinition,
  monsterDef: MonsterDefinition,
  mech: BossMechanismSpec,
  seed: number,
  maxSec: number,
  startNow: number
): CombatRunResult {
  const hadMap = Object.prototype.hasOwnProperty.call(MAPS, mapDef.id);
  const hadMob = Object.prototype.hasOwnProperty.call(MONSTERS, monsterDef.id);
  const prevMap = MAPS[mapDef.id];
  const prevMob = MONSTERS[monsterDef.id];
  const curMobs = ((mapDef as any).monsters ?? []) as string[];
  MAPS[mapDef.id] = {
    ...mapDef,
    monsters: curMobs.includes(monsterDef.id) ? curMobs : [...curMobs, monsterDef.id],
  } as any;
  MONSTERS[monsterDef.id] = monsterDef;

  try {
    const state = structuredClone(baseState);
    if (!state.unlockedMaps.includes(mapDef.id)) {
      state.unlockedMaps.push(mapDef.id);
    }
    const stats = computeDerivedStats(state);
    state.currentHp = stats.maxHp;
    state.currentQi = stats.maxQi;
    state.currentMapId = mapDef.id;
    if (state.bossRespawns) delete state.bossRespawns[monsterDef.id];

    const started = startCombatActivity(state, mapDef.id, monsterDef.id, false, startNow);
    if (!started.ok) {
      return {
        ok: false,
        won: false,
        reason: started.reason ?? 'START_FAILED',
        elapsedSec: 0,
        minHpRatio: 1,
        totalPlayerDamage: 0,
        totalBossDamage: 0,
        effectivePlayerDps: 0,
        effectiveBossDps: 0,
        evidenceGrade: 'MECHANISM_SIMULATION_ONLY',
      };
    }

    const rng = makeSeededRng(seed);
    const dt = 0.1;
    let elapsed = 0;
    let t = startNow;
    let minHp = stats.maxHp;
    let won = false;
    const initialKills = state.codex?.monsters?.[monsterDef.id] ?? 0;
    const bossMaxHp = monsterDef.hp;

    // Mechanism runtime state (isolated)
    let activeShield = 0;
    let shieldTriggers = 0;
    let healTriggers = 0;
    let pulseTimer = 0;
    let suppressTimer = 0;
    let suppressActiveLeft = 0;
    let suppressRatioActive = 0;
    let counterTimer = 0;
    let counterTriggers = 0;
    const triggeredPhaseThresholds = new Set<number>();
    const triggersLog: Record<string, number> = {
      shield: 0,
      pulse: 0,
      heal: 0,
      suppress: 0,
      counter: 0,
      phaseShift: 0,
    };

    let prevBossHp = state.combat.monsterHp;
    let prevPlayerHp = state.currentHp;
    let totalPlayerDamage = 0;
    let totalBossDamage = 0;

    while (elapsed < maxSec && state.combat.activeMonsterId === monsterDef.id) {
      const hpBeforeTick = state.combat.monsterHp;
      const res = tickCombat(state, dt, rng, t);
      t += Math.round(dt * 1000);
      elapsed = Number((elapsed + dt).toFixed(2));

      // Apply damage suppression & shield absorption cleanly on top of raw tick damage
      const rawDealt = Math.max(0, hpBeforeTick - state.combat.monsterHp);
      let effectiveDealt = rawDealt;
      if (suppressActiveLeft > 0 && suppressRatioActive > 0 && rawDealt > 0) {
        const reduced = rawDealt * suppressRatioActive;
        effectiveDealt = Math.max(0, rawDealt - reduced);
        state.combat.monsterHp = Math.min(bossMaxHp, state.combat.monsterHp + reduced);
      }
      if (activeShield > 0 && effectiveDealt > 0) {
        const absorbed = Math.min(activeShield, effectiveDealt);
        activeShield -= absorbed;
        state.combat.monsterHp = Math.min(bossMaxHp, state.combat.monsterHp + absorbed);
        effectiveDealt -= absorbed;
      }
      totalPlayerDamage += effectiveDealt;

      // Update timers
      if (suppressActiveLeft > 0) suppressActiveLeft = Math.max(0, suppressActiveLeft - dt);

      const hpPct = (state.combat.monsterHp / bossMaxHp) * 100;

      // Shield trigger
      if (
        mech.shieldAtHpPct !== undefined &&
        mech.shieldMaxHpRatio &&
        shieldTriggers < (mech.shieldMaxTriggers ?? 1) &&
        hpPct <= mech.shieldAtHpPct &&
        state.combat.monsterHp > 0
      ) {
        activeShield += bossMaxHp * mech.shieldMaxHpRatio;
        shieldTriggers++;
        triggersLog.shield++;
      }

      // Heal trigger
      if (
        mech.healAtHpPct !== undefined &&
        mech.healMaxHpRatio &&
        healTriggers < (mech.healMaxTriggers ?? 1) &&
        hpPct <= mech.healAtHpPct &&
        state.combat.monsterHp > 0
      ) {
        const healAmt = bossMaxHp * mech.healMaxHpRatio;
        state.combat.monsterHp = Math.min(bossMaxHp, state.combat.monsterHp + healAmt);
        healTriggers++;
        triggersLog.heal++;
      }

      // Periodic pulse (respects 0.85 corrosion resist cap)
      if (mech.pulseIntervalSec && mech.pulsePlayerMaxHpRatio && state.combat.monsterHp > 0) {
        pulseTimer += dt;
        if (pulseTimer >= mech.pulseIntervalSec) {
          pulseTimer -= mech.pulseIntervalSec;
          const resist = Math.min(0.85, (stats as any).v12CorrosionResist ?? stats.v11CorruptionResist ?? 0.5);
          const pulseDmg = stats.maxHp * mech.pulsePlayerMaxHpRatio * (1 - resist * 0.5);
          state.currentHp = Math.max(0, state.currentHp - pulseDmg);
          triggersLog.pulse++;
        }
      }

      // Periodic output suppression
      if (mech.suppressIntervalSec && mech.suppressDurationSec && mech.suppressRatio && state.combat.monsterHp > 0) {
        suppressTimer += dt;
        if (suppressTimer >= mech.suppressIntervalSec) {
          suppressTimer -= mech.suppressIntervalSec;
          suppressActiveLeft = Math.max(suppressActiveLeft, mech.suppressDurationSec);
          suppressRatioActive = mech.suppressRatio;
          triggersLog.suppress++;
        }
      }

      // Threshold output suppression
      if (mech.phaseSuppressThresholdsPct && mech.phaseSuppressDurationSec && mech.phaseSuppressRatio && state.combat.monsterHp > 0) {
        for (const th of mech.phaseSuppressThresholdsPct) {
          if (hpPct <= th && !triggeredPhaseThresholds.has(th)) {
            triggeredPhaseThresholds.add(th);
            suppressActiveLeft = Math.max(suppressActiveLeft, mech.phaseSuppressDurationSec);
            suppressRatioActive = mech.phaseSuppressRatio;
            triggersLog.suppress++;
            triggersLog.phaseShift++;
          }
        }
      }

      // Three-phase tracking
      if (mech.threePhaseThresholdsPct && state.combat.monsterHp > 0) {
        for (const th of mech.threePhaseThresholdsPct) {
          if (hpPct <= th && !triggeredPhaseThresholds.has(th + 1000)) {
            triggeredPhaseThresholds.add(th + 1000);
            triggersLog.phaseShift++;
          }
        }
      }

      // Finite counter
      if (
        mech.counterMaxTriggers &&
        mech.counterIntervalSec &&
        mech.counterPlayerMaxHpRatio &&
        counterTriggers < mech.counterMaxTriggers &&
        state.combat.monsterHp > 0
      ) {
        counterTimer += dt;
        if (counterTimer >= mech.counterIntervalSec) {
          counterTimer -= mech.counterIntervalSec;
          const cDmg = stats.maxHp * mech.counterPlayerMaxHpRatio;
          state.currentHp = Math.max(0, state.currentHp - cDmg);
          counterTriggers++;
          triggersLog.counter++;
        }
      }

      if (state.currentHp < prevPlayerHp) totalBossDamage += prevPlayerHp - state.currentHp;
      prevPlayerHp = state.currentHp;
      prevBossHp = state.combat.monsterHp;
      if (state.currentHp < minHp) minHp = state.currentHp;

      if (state.combat.monsterHp <= 0 || res.killed || (state.codex?.monsters?.[monsterDef.id] ?? 0) > initialKills) {
        if (activeShield <= 0) {
          won = true;
          break;
        }
      }
      if (state.activity.type !== 'combat' || state.currentHp <= 0) break;
    }

    return {
      ok: true,
      won,
      reason: won ? 'VICTORY' : state.currentHp <= 0 || state.activity.type !== 'combat' ? 'PLAYER_DEFEATED' : 'TIMEOUT',
      elapsedSec: elapsed,
      minHpRatio: Number((Math.max(0, minHp) / Math.max(1, stats.maxHp)).toFixed(6)),
      totalPlayerDamage,
      totalBossDamage,
      effectivePlayerDps: elapsed > 0 ? totalPlayerDamage / elapsed : 0,
      effectiveBossDps: elapsed > 0 ? totalBossDamage / elapsed : 0,
      evidenceGrade: 'MECHANISM_SIMULATION_ONLY',
      mechanismsTriggered: triggersLog,
    };
  } finally {
    if (hadMap) MAPS[mapDef.id] = prevMap;
    else delete MAPS[mapDef.id];
    if (hadMob) MONSTERS[monsterDef.id] = prevMob;
    else delete MONSTERS[monsterDef.id];
  }
}

export function upgradeRegisteredGearToLevel(state: GameState, targetLevel: number, now: number) {
  const clamped = Math.min(V12_STRENGTHENING_MAX_LEVEL, Math.max(0, Math.floor(targetLevel)));
  for (const [slot, eq] of Object.entries(state.equipment)) {
    if (!eq || !isV12StrengtheningRegisteredItem(eq.itemId)) continue;
    const cur = eq.enhanceLevel ?? 0;
    if (cur >= clamped) continue;
    const plan = getV12EquipmentStrengtheningCost(state, eq.uid, clamped);
    if (!plan.ok || !plan.eligibility.ok) continue;
    for (const c of plan.cumulativeCosts) {
      state.inventory.push({
        uid: `d02_mat_${slot}_${c.itemId}_${clamped}`,
        itemId: c.itemId,
        quantity: c.count,
        rarity: 'primordial',
        locked: false,
        enhanceLevel: 0,
        affixes: [],
      });
    }
    const res = executeV12EquipmentStrengthening(
      state,
      { uid: eq.uid, mode: 'target', targetLevel: clamped, opId: `d02_str_${slot}_${clamped}` },
      now
    );
    if (!res.ok) {
      throw new Error(`Strengthen failed for ${slot} -> +${clamped}: ${res.message}`);
    }
  }
}

export function buildBaseTrueEndingState(
  dPanelId: 'D3' | 'D4' | 'D5' | 'D6',
  targetEnhanceLevel?: number
): GameState {
  const built = buildDPanelState(dPanelId);
  const state = built.state;
  const now = PANEL_NOW + 5000;

  if (targetEnhanceLevel !== undefined && targetEnhanceLevel > 12) {
    upgradeRegisteredGearToLevel(state, targetEnhanceLevel, now);
  }

  state.currentMapId = VOLUME12_ALTAR_FINAL_MAP_ID;
  const trig = triggerAltarFinalBattle(state, 'sages', now + 1000);
  if (!trig.ok) throw new Error(`triggerAltarFinalBattle(${dPanelId}) failed: ${trig.message}`);
  const derivedForAltar = computeDerivedStats(state);
  let attackT = now + 2000;
  for (const idx of [3, 0, 1, 2] as const) {
    let guard = 0;
    while (state.volume12!.altarFinalBattle!.nodesRemaining[idx] && guard < 200) {
      const atkRes = attackAltarSourceNode(state, idx, derivedForAltar.atk * 1.5, attackT);
      if (!atkRes.ok) throw new Error(`attackAltarSourceNode(${dPanelId}, ${idx}) failed: ${atkRes.message}`);
      attackT += 100;
      guard++;
    }
  }
  state.currentHp = computeDerivedStats(state).maxHp;
  const plateau = runProductionCombatMatch(state, VOLUME12_ALTAR_FINAL_MAP_ID, V12_C05_PLATEAU_ID, 42, 600, attackT + 1000, 'PRODUCTION_ENGINE_BASELINE', true);
  if (!plateau.won) throw new Error(`Plateau combat failed for ${dPanelId}: ${plateau.reason}`);
  state.activity = { type: 'idle' } as any;
  const endRes = resolveVolume12Ending(state, 'shatter_origin', attackT + 120_000);
  if (!endRes.ok || state.volume12?.endingReached !== 'shatter_origin') {
    throw new Error(`resolveVolume12Ending(${dPanelId}) failed: ${endRes.message}`);
  }
  syncVolume12Progress(state, attackT + 121_000);

  // For low-spec combat test panels (<+12), adjust enhance level AFTER true ending is reached so Plateau replay succeeds
  if (targetEnhanceLevel !== undefined && targetEnhanceLevel < 12) {
    for (const eq of Object.values(state.equipment)) {
      if (eq && isV12StrengtheningRegisteredItem(eq.itemId)) {
        eq.enhanceLevel = targetEnhanceLevel;
      }
    }
  }
  return state;
}

export function allocatePointsByRatio(
  state: GameState,
  ratio: { attack: number; defense: number; health: number },
  now: number,
  extraCandidateC06Points = 0
): { totalAllocatedPoints: number; split: { attack: number; defense: number; health: number } } {
  // Claim all real legal entitlements first
  claimV12C05AttributeEntitlements(state, { now });
  const ov = getV12C05AttributeEntitlementOverview(state);
  let avail = ov.allocatablePoints;

  // If this is an isolated candidate growth fixture (never production!), add candidate C06 points cleanly
  // via the isolated attributeGrowth ledger ONLY when explicitly requested and tagged.
  if (extraCandidateC06Points > 0 && state.volume12?.c05AttributeGrowth) {
    const extraUnits = Math.round(extraCandidateC06Points * V12_C05_ATTR_UNITS_PER_POINT);
    state.volume12.c05AttributeGrowth.totalEarnedUnits += extraUnits;
    state.volume12.c05AttributeGrowth.unallocatedUnits += extraUnits;
    avail += Math.floor(extraUnits / V12_C05_ATTR_UNITS_PER_POINT);
  }

  if (avail <= 0) return { totalAllocatedPoints: 0, split: { attack: 0, defense: 0, health: 0 } };
  const atkPts = Math.floor(avail * ratio.attack);
  const defPts = Math.floor(avail * ratio.defense);
  const hpPts = avail - atkPts - defPts;

  const steps: Array<[Volume12C05AttributeDirection, number]> = [
    ['attack', atkPts],
    ['defense', defPts],
    ['health', hpPts],
  ];
  let idx = 0;
  for (const [dir, pts] of steps) {
    if (pts <= 0) continue;
    const res = executeV12C05AttributeAllocation(state, { direction: dir, points: pts, now: now + (++idx) * 100 });
    if (!res.ok) throw new Error(`Allocation failed (${dir}/${pts}): ${res.message}`);
  }
  return { totalAllocatedPoints: avail, split: { attack: atkPts, defense: defPts, health: hpPts } };
}

export function computeProjectedStatsWithExtraPoints(
  baseStats: { atk: number; def: number; maxHp: number },
  extraPoints: number,
  ratio: { attack: number; defense: number; health: number }
) {
  const atkPts = Math.floor(extraPoints * ratio.attack);
  const defPts = Math.floor(extraPoints * ratio.defense);
  const hpPts = extraPoints - atkPts - defPts;
  return {
    atk: baseStats.atk + atkPts * V12_C05_ATTR_VALUES.attack,
    def: baseStats.def + defPts * V12_C05_ATTR_VALUES.defense,
    maxHp: baseStats.maxHp + hpPts * V12_C05_ATTR_VALUES.health,
    split: { attack: atkPts, defense: defPts, health: hpPts },
  };
}
