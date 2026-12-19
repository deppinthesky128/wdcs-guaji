// Stage XII-CONTENT-05-IMPL-D — Four primordial altar sources + Plateau Consciousness terminal runtime.
// Authoritative constants & pure runtime helpers. No second HP/repair system:
// production authority remains v12.altarFinalBattle (nodesRemaining/nodeHp/nodeWindowExtended/sourceBreakWindowSec).
import type {
  CombatC05TerminalMechState,
  CombatC05TerminalPrepSnapshot,
  GameState,
  MonsterDefinition,
} from '../types';
import { VOLUME12_C05_PUZZLE_MAP } from '../data/volume12Content05Data';

export const V12_C05_PLATEAU_ID = 'v12_boss_plateau_consciousness' as const;

export interface V12C05AltarSourceDef {
  index: 0 | 1 | 2 | 3;
  candidateId: string;
  name: string;
  maxHp: number;
  rewardSourceId: string;
  firstAttrPoints: number;
  firstAttrUnits: number;
  effectSummary: string;
}

export const V12_C05_ALTAR_SOURCES: readonly V12C05AltarSourceDef[] = [
  {
    index: 0,
    candidateId: 'altar_source_flesh',
    name: '血肉本源祭柱',
    maxHp: 1.6e30,
    rewardSourceId: 'c05_ledger_altar_source_flesh_first',
    firstAttrPoints: 1600,
    firstAttrUnits: 16000,
    effectSummary: '高原意识阶段回血 -25%、护盾 -10%',
  },
  {
    index: 1,
    candidateId: 'altar_source_primordial',
    name: '原初物质祭柱',
    maxHp: 1.7e30,
    rewardSourceId: 'c05_ledger_altar_source_primordial_first',
    firstAttrPoints: 1600,
    firstAttrUnits: 16000,
    effectSummary: '高原意识 DEF -15%、原初共振伤害 -15%',
  },
  {
    index: 2,
    candidateId: 'altar_source_consciousness',
    name: '意识锚定祭柱',
    maxHp: 1.7e30,
    rewardSourceId: 'c05_ledger_altar_source_consciousness_first',
    firstAttrPoints: 1600,
    firstAttrUnits: 16000,
    effectSummary: '高原意识压制 debuff -30%、脉冲侵蚀 -25%',
  },
  {
    index: 3,
    candidateId: 'altar_source_restoration',
    name: '高原修复祭柱',
    maxHp: 1.6e30,
    rewardSourceId: 'c05_ledger_altar_source_restoration_first',
    firstAttrPoints: 1600,
    firstAttrUnits: 16000,
    effectSummary: '闭窗修复率 10%→5%、闭窗反击 -20%',
  },
] as const;

export const V12_C05_ALTAR_SOURCE_MAX_HP: readonly [number, number, number, number] = [
  V12_C05_ALTAR_SOURCES[0].maxHp,
  V12_C05_ALTAR_SOURCES[1].maxHp,
  V12_C05_ALTAR_SOURCES[2].maxHp,
  V12_C05_ALTAR_SOURCES[3].maxHp,
];

export const V12_C05_ALTAR_SOURCE_TOTAL_HP = 6.6e30;

// Frozen window constants (unchanged; re-exported for terminal verification assets/tests)
export const V12_C05_WINDOW_CONSTANTS = {
  forceWindowSec: 20,
  sagesWindowSec: 35,
  nodeDestroyExtendSec: 6,
  windowMaxSec: 55,
  sageReopenSec: 18,
  sageReopenMaxUses: 2,
  sageReopenCooldownSec: 12,
  closeCooldownFloorSec: 5,
  outsideWindowDmgMult: 0.001,
  nodeCloseRepairRatio: 0.1,
  nodeCloseRepairRatioRestoredPillar: 0.05,
  closeCounterBaseRatio: 0.08,
  closeCounterAnchorRatio: 0.06,
  closeCounterRestorationPillarMult: 0.8,
  closeShieldRatio: 0.15,
  closeShieldCapRatio: 0.35,
} as const;

export const V12_C05_PLATEAU_PREP_PUZZLE_IDS = {
  k08: 'puz_v12_c05_k08',
  k09: 'puz_v12_c05_k09',
  k10: 'puz_v12_c05_k10',
} as const;

export const V12_C05_PLATEAU_PHASE_NAMES = {
  1: '万古意识凝聚',
  2: '原初物质共振',
  3: '诸世意识压制',
  4: '高原最后意志',
} as const;

export const V12_C05_PLATEAU_PHASE_THRESHOLDS = [0.72, 0.42, 0.18] as const;
export const V12_C05_PLATEAU_PHASE_SHIELD_RATIOS = { 2: 0.14, 3: 0.16, 4: 0.18 } as const;
export const V12_C05_PLATEAU_PHASE_HEAL_RATIOS = { 2: 0.04, 3: 0.05, 4: 0.06 } as const;
export const V12_C05_PLATEAU_PHASE_INVULN_SEC = 1.2;

export const V12_C05_PLATEAU_MECH = {
  condensationCycleSec: 15,
  condensationDurationSec: 4,
  condensationDmgReduction: 0.15,
  resonancePulseCycleSec: 12,
  resonanceErosionBase: 9.0,
  suppressionCycleSec: 10,
  suppressionDurationSec: 5,
  suppressionOutputDrop: 0.2,
  suppressionPhase3AtkBonus: 0.15,
  phase4AtkBonus: 0.25,
  finalCounterMax: 2,
  finalCounterPlayerMaxHpRatio: 0.05,
  finalCounterCycleSec: 4,
} as const;

export const V12_C05_PLATEAU_PREP_EFFECTS = {
  k08ShieldMult: 0.85,
  k09HealMult: 0.75,
  k10CondensationAndResonanceMult: 0.7,
} as const;

export function getV12C05AltarSourceDef(index: number): V12C05AltarSourceDef | null {
  return V12_C05_ALTAR_SOURCES[index] ?? null;
}

export function getV12C05AltarSourceMaxHp(index: number): number {
  return V12_C05_ALTAR_SOURCE_MAX_HP[index] ?? V12_C05_ALTAR_SOURCE_MAX_HP[0];
}

function isPuzzleAuthoritativelyCleared(state: GameState, puzzleId: string): boolean {
  const cfg: any = (VOLUME12_C05_PUZZLE_MAP as any)[puzzleId];
  const total = cfg?.stages?.length ?? 0;
  if (!total) return false;
  const rec = state.volume12?.c05?.puzzleProgress?.[puzzleId];
  if (!rec || !rec.cleared) return false;
  const completed = Array.isArray(rec.completedStages) ? rec.completedStages : [];
  for (let i = 1; i <= total; i += 1) {
    if (!completed.includes(i)) return false;
  }
  return true;
}

/** Authoritative K08–K10 preparation snapshot from real cleared puzzle stages (never trusts flags). */
export function resolveV12C05TerminalPrepSnapshot(state: GameState): CombatC05TerminalPrepSnapshot {
  const k08Cleared = isPuzzleAuthoritativelyCleared(state, V12_C05_PLATEAU_PREP_PUZZLE_IDS.k08);
  const k09Cleared = isPuzzleAuthoritativelyCleared(state, V12_C05_PLATEAU_PREP_PUZZLE_IDS.k09);
  const k10Cleared = isPuzzleAuthoritativelyCleared(state, V12_C05_PLATEAU_PREP_PUZZLE_IDS.k10);
  const activePrepLabels: string[] = [];
  if (k08Cleared) activePrepLabels.push('K08');
  if (k09Cleared) activePrepLabels.push('K09');
  if (k10Cleared) activePrepLabels.push('K10');
  return { k08Cleared, k09Cleared, k10Cleared, activePrepLabels };
}

export interface V12C05PlateauWeakenModifiers {
  destroyed: [boolean, boolean, boolean, boolean];
  destroyedCount: number;
  healMult: number; // flesh destroyed -> 0.75
  shieldMult: number; // flesh destroyed -> 0.90
  defMult: number; // primordial destroyed -> 0.85
  resonanceDamageMult: number; // primordial destroyed -> 0.85
  suppressionDebuffMult: number; // consciousness destroyed -> 0.70
  erosionMult: number; // consciousness destroyed -> 0.75
  closeRepairRatio: number; // restoration destroyed -> 0.05 else 0.10
  closeCounterMult: number; // restoration destroyed -> 0.80 else 1.0
}

/** Reads real destroyed pillars from single authoritative v12.altarFinalBattle state. */
export function getV12C05PlateauWeakenModifiers(state: GameState): V12C05PlateauWeakenModifiers {
  const nodes = state.volume12?.altarFinalBattle?.nodesRemaining;
  const destroyed: [boolean, boolean, boolean, boolean] = [
    Boolean(Array.isArray(nodes) && nodes[0] === false),
    Boolean(Array.isArray(nodes) && nodes[1] === false),
    Boolean(Array.isArray(nodes) && nodes[2] === false),
    Boolean(Array.isArray(nodes) && nodes[3] === false),
  ];
  const [flesh, primordial, consciousness, restoration] = destroyed;
  return {
    destroyed,
    destroyedCount: destroyed.filter(Boolean).length,
    healMult: flesh ? 0.75 : 1,
    shieldMult: flesh ? 0.9 : 1,
    defMult: primordial ? 0.85 : 1,
    resonanceDamageMult: primordial ? 0.85 : 1,
    suppressionDebuffMult: consciousness ? 0.7 : 1,
    erosionMult: consciousness ? 0.75 : 1,
    closeRepairRatio: restoration
      ? V12_C05_WINDOW_CONSTANTS.nodeCloseRepairRatioRestoredPillar
      : V12_C05_WINDOW_CONSTANTS.nodeCloseRepairRatio,
    closeCounterMult: restoration ? 0.8 : 1,
  };
}

export function getV12C05TerminalPrepEffectMults(prep: CombatC05TerminalPrepSnapshot | undefined): {
  shieldMult: number;
  healMult: number;
  condensationMult: number;
  erosionMult: number;
} {
  return {
    shieldMult: prep?.k08Cleared ? V12_C05_PLATEAU_PREP_EFFECTS.k08ShieldMult : 1,
    healMult: prep?.k09Cleared ? V12_C05_PLATEAU_PREP_EFFECTS.k09HealMult : 1,
    condensationMult: prep?.k10Cleared ? V12_C05_PLATEAU_PREP_EFFECTS.k10CondensationAndResonanceMult : 1,
    erosionMult: prep?.k10Cleared ? V12_C05_PLATEAU_PREP_EFFECTS.k10CondensationAndResonanceMult : 1,
  };
}

export function resolvePlateauPhaseIndex(hpRatio: number): 1 | 2 | 3 | 4 {
  if (hpRatio <= V12_C05_PLATEAU_PHASE_THRESHOLDS[2]) return 4;
  if (hpRatio <= V12_C05_PLATEAU_PHASE_THRESHOLDS[1]) return 3;
  if (hpRatio <= V12_C05_PLATEAU_PHASE_THRESHOLDS[0]) return 2;
  return 1;
}

export function initV12C05TerminalMechState(
  state: GameState,
  monster: MonsterDefinition | undefined
): CombatC05TerminalMechState | undefined {
  if (!monster || monster.id !== V12_C05_PLATEAU_ID) return undefined;
  const prep = resolveV12C05TerminalPrepSnapshot(state);
  return {
    monsterId: monster.id,
    prepSnapshot: prep,
    elapsedSec: 0,
    phaseIndex: 1,
    condensationTimerSec: 0,
    condensationRemainingSec: 0,
    condensationTriggers: 0,
    resonanceTimerSec: 0,
    resonancePulseCount: 0,
    totalRawErosion: 0,
    totalNetErosion: 0,
    suppressionTimerSec: 0,
    suppressionRemainingSec: 0,
    suppressionTriggers: 0,
    finalCounterUsed: 0,
    finalCounterMax: V12_C05_PLATEAU_MECH.finalCounterMax,
    finalCounterTimerSec: 0,
    totalFinalCounterDamage: 0,
    healTriggersUsed: 0,
    totalHealAmount: 0,
    totalHealMaxHpRatio: 0,
    shieldTriggersUsed: 0,
    phaseShieldApplied: [0, 0, 0, 0, 0],
    phaseHealApplied: [0, 0, 0, 0, 0],
    windowCloseShieldCount: 0,
    windowCloseRepairTotal: 0,
    windowCloseCounterTotal: 0,
  };
}

export function getV12C05TerminalMech(state: GameState, monsterId: string): CombatC05TerminalMechState | undefined {
  const mech = state.combat.c05TerminalMech;
  return mech && mech.monsterId === monsterId ? mech : undefined;
}

function roundSec(n: number): number {
  return Math.round(n * 1e9) / 1e9;
}

/** Condensation damage reduction (P1 every 15s, 4s; K10 reduces 30%). */
export function getV12C05PlateauCondensationReduction(state: GameState): number {
  const mech = state.combat.c05TerminalMech;
  if (!mech || mech.monsterId !== V12_C05_PLATEAU_ID) return 0;
  if (mech.condensationRemainingSec <= 0) return 0;
  const prep = getV12C05TerminalPrepEffectMults(mech.prepSnapshot);
  return V12_C05_PLATEAU_MECH.condensationDmgReduction * prep.condensationMult;
}

/** P3 suppression player output drop (base 20%, consciousness pillar -30%). */
export function getV12C05PlateauOutputSuppressRatio(state: GameState): number {
  const mech = state.combat.c05TerminalMech;
  if (!mech || mech.monsterId !== V12_C05_PLATEAU_ID) return 0;
  if (mech.suppressionRemainingSec <= 0) return 0;
  const weaken = getV12C05PlateauWeakenModifiers(state);
  return V12_C05_PLATEAU_MECH.suppressionOutputDrop * weaken.suppressionDebuffMult;
}

/** P2 resonance damage -15% from primordial pillar (applies to Plateau damage in P2). */
export function getV12C05PlateauPhaseDamageDealtMult(
  state: GameState,
  phaseIndex: number
): number {
  if (phaseIndex !== 2) return 1;
  return getV12C05PlateauWeakenModifiers(state).resonanceDamageMult;
}

/** Combined phase shield / heal multipliers (pillars + frozen K08/K09 prep). */
export function getV12C05PlateauShieldHealMults(
  state: GameState,
  prepOverride?: CombatC05TerminalPrepSnapshot
): { shieldMult: number; healMult: number } {
  const w = getV12C05PlateauWeakenModifiers(state);
  const prep =
    prepOverride ??
    state.combat.c05TerminalMech?.prepSnapshot ??
    resolveV12C05TerminalPrepSnapshot(state);
  const p = getV12C05TerminalPrepEffectMults(prep);
  return {
    shieldMult: w.shieldMult * p.shieldMult,
    healMult: w.healMult * p.healMult,
  };
}

export interface V12C05TerminalTickResult {
  logs: Array<{ message: string; highlight?: 'gold' | 'jade' | 'cinnabar' | 'rare' }>;
  erosionPulses: Array<{ baseAmount: number; label: string }>;
  finalCounterTriggered: boolean;
  phaseChanged: boolean;
}

/**
 * Advances Plateau four-phase mechanics. Frozen/shield/heal phase entry itself is handled by
 * bossPhaseEngine; this function owns timed windows, erosion pulses, finite phase-4 counters.
 */
export function tickV12C05TerminalMechanics(
  state: GameState,
  monster: MonsterDefinition,
  dt: number
): V12C05TerminalTickResult {
  const logs: V12C05TerminalTickResult['logs'] = [];
  const erosionPulses: V12C05TerminalTickResult['erosionPulses'] = [];
  const out: V12C05TerminalTickResult = {
    logs,
    erosionPulses,
    finalCounterTriggered: false,
    phaseChanged: false,
  };
  if (monster.id !== V12_C05_PLATEAU_ID) return out;
  if (!Number.isFinite(dt) || dt <= 0) return out;
  let mech = state.combat.c05TerminalMech;
  if (!mech || mech.monsterId !== monster.id) {
    mech = initV12C05TerminalMechState(state, monster);
    if (!mech) return out;
    state.combat.c05TerminalMech = mech;
  }
  const hp = state.combat.monsterHp;
  if (!Number.isFinite(hp) || hp <= 0) return out;
  mech.elapsedSec = roundSec(mech.elapsedSec + dt);

  const hpRatio = hp / Math.max(1, monster.hp);
  const nextPhase = resolvePlateauPhaseIndex(hpRatio);
  if (nextPhase > mech.phaseIndex) {
    mech.phaseIndex = nextPhase;
    out.phaseChanged = true;
  }

  // P1: 意识凝缩 every 15s for 4s (only Phase 1).
  if (mech.condensationRemainingSec > 0) {
    mech.condensationRemainingSec = Math.max(0, roundSec(mech.condensationRemainingSec - dt));
  }
  if (mech.phaseIndex === 1) {
    mech.condensationTimerSec = roundSec(mech.condensationTimerSec + dt);
    while (mech.condensationTimerSec >= V12_C05_PLATEAU_MECH.condensationCycleSec) {
      mech.condensationTimerSec = roundSec(
        mech.condensationTimerSec - V12_C05_PLATEAU_MECH.condensationCycleSec
      );
      mech.condensationRemainingSec = V12_C05_PLATEAU_MECH.condensationDurationSec;
      mech.condensationTriggers += 1;
      const prep = getV12C05TerminalPrepEffectMults(mech.prepSnapshot);
      const reduction = V12_C05_PLATEAU_MECH.condensationDmgReduction * prep.condensationMult;
      logs.push({
        message: `【万古意识凝聚】${monster.name} 意识凝缩，减伤 +${Math.round(reduction * 100)}%（${V12_C05_PLATEAU_MECH.condensationDurationSec}s，第 ${mech.condensationTriggers} 次）！`,
        highlight: 'gold',
      });
      break;
    }
  } else {
    mech.condensationRemainingSec = 0;
  }

  // P2: 原初物质共振 pulse every 12s -> erosion 9.0*(1-res)*mods (via unified applyV12Corruption caller).
  if (mech.phaseIndex === 2) {
    mech.resonanceTimerSec = roundSec(mech.resonanceTimerSec + dt);
    if (mech.resonanceTimerSec >= V12_C05_PLATEAU_MECH.resonancePulseCycleSec) {
      mech.resonanceTimerSec = roundSec(
        mech.resonanceTimerSec - V12_C05_PLATEAU_MECH.resonancePulseCycleSec
      );
      mech.resonancePulseCount += 1;
      const w = getV12C05PlateauWeakenModifiers(state);
      const prep = getV12C05TerminalPrepEffectMults(mech.prepSnapshot);
      const baseAmount =
        V12_C05_PLATEAU_MECH.resonanceErosionBase * prep.erosionMult * w.erosionMult;
      mech.totalRawErosion += baseAmount;
      erosionPulses.push({
        baseAmount,
        label: `${monster.name}·原初物质共振`,
      });
      logs.push({
        message: `【原初物质共振】${monster.name} 释放共振脉冲（第 ${mech.resonancePulseCount} 次），附加 ${baseAmount.toFixed(2)}×(1-抗蚀) 侵蚀！`,
        highlight: 'cinnabar',
      });
    }
  }

  // P3: 诸世意识压制 every 15s for 5s (output -20%, consciousness pillar -30%).
  if (mech.suppressionRemainingSec > 0) {
    mech.suppressionRemainingSec = Math.max(0, roundSec(mech.suppressionRemainingSec - dt));
  }
  if (mech.phaseIndex === 3) {
    mech.suppressionTimerSec = roundSec(mech.suppressionTimerSec + dt);
    if (mech.suppressionTimerSec >= V12_C05_PLATEAU_MECH.suppressionCycleSec) {
      mech.suppressionTimerSec = roundSec(
        mech.suppressionTimerSec - V12_C05_PLATEAU_MECH.suppressionCycleSec
      );
      mech.suppressionRemainingSec = V12_C05_PLATEAU_MECH.suppressionDurationSec;
      mech.suppressionTriggers += 1;
      const w = getV12C05PlateauWeakenModifiers(state);
      const drop = V12_C05_PLATEAU_MECH.suppressionOutputDrop * w.suppressionDebuffMult;
      logs.push({
        message: `【诸世意识压制】${monster.name} 压制诸世，玩家输出 -${Math.round(drop * 100)}%（${V12_C05_PLATEAU_MECH.suppressionDurationSec}s，第 ${mech.suppressionTriggers} 次）！`,
        highlight: 'cinnabar',
      });
    }
  } else {
    mech.suppressionRemainingSec = 0;
  }

  // P4: 高原最后意志 finite counter, max 2 times, each 5% player MaxHP, every 18s.
  if (mech.phaseIndex === 4 && mech.finalCounterUsed < mech.finalCounterMax) {
    mech.finalCounterTimerSec = roundSec(mech.finalCounterTimerSec + dt);
    if (mech.finalCounterTimerSec >= V12_C05_PLATEAU_MECH.finalCounterCycleSec) {
      mech.finalCounterTimerSec = roundSec(
        mech.finalCounterTimerSec - V12_C05_PLATEAU_MECH.finalCounterCycleSec
      );
      mech.finalCounterUsed += 1;
      out.finalCounterTriggered = true;
      logs.push({
        message: `【高原最后意志】有限反击 ${mech.finalCounterUsed}/${mech.finalCounterMax}：反噬玩家 ${Math.round(V12_C05_PLATEAU_MECH.finalCounterPlayerMaxHpRatio * 100)}% 最大生命！`,
        highlight: 'cinnabar',
      });
    }
  }

  return out;
}
