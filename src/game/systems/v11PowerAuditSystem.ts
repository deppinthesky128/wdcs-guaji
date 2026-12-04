import {
  V11_SAMPLE_A_ANCHOR,
  V11_SOURCE_REFINEMENT_PATHS,
} from '../data/aboveHeavensSystemsData';
import { ITEMS } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { GameState, MonsterDefinition, V11PowerAnchor } from '../types';
import { evaluateAboveHeavensBonuses } from './aboveHeavensSystem';
import { getSortedPhases } from './bossPhaseEngine';
import { computeDerivedStats } from './statsSystem';
import {
  applyV11HardMaxHitCap,
  applyV11PhaseDamageCompression,
  clampMonsterCritDmgReduction,
  computeExpectedActiveSkillMult,
  computeV11WeirdDamageMultiplier,
  getV11CorruptionDamageTakenMult,
} from './v11CombatBalance';
import {
  computeV11CorruptionRatePerSec,
  getV11CorruptionResistance,
} from './v11CorruptionSystem';

export type V11ReadinessStatus = 'ready' | 'recommended' | 'warning' | 'hiddenChallenge';

export type V11RecommendedTierLabel =
  | '稳妥压制'
  | '主力达标'
  | '可战需备药'
  | '越阶高危'
  | '极限隐藏挑战';

export interface V11PowerReadinessReport {
  targetLabel: string;
  playerCombatPower: number;
  recommendedPower: number;
  warningPower: number;
  isHiddenChallenge: boolean;
  status: V11ReadinessStatus;
  powerRatioToRecommended: number;
  sampleARatio: number;
  corruptionResistPct: number;
  refinementTotalLv: number;
  advice: string;
  // --- V11-R2 Calibrated Real-Combat Readiness Telemetry (strictly read-only) ---
  /** Estimated effective V11 DPS against the target (includes crit, speed, skill, weirdDmgBonus, resist & phase compression) */
  effectiveDps: number;
  /** Estimated incoming DPS from the target (includes Boss skills, ignoreDef, dmgReduction, dodge & corruption tier) */
  incomingDps: number;
  /** Effective HP pool to burn through (HP + sum of all multi-phase shields) */
  targetEffectiveHp: number;
  /** Estimated encounter time-to-kill in seconds (including phase invulnerability windows) */
  estimatedTtkSec: number;
  /** Estimated player survival time in seconds (base HP pool + conservative healing reserve) */
  survivalSec: number;
  /** Independent DPS readiness ratio (>= 1.0 meets target TTK budget) */
  dpsReadinessRatio: number;
  /** Independent survivability readiness ratio (>= 1.0 survives full TTK) */
  survivabilityRatio: number;
  /** Bottleneck-aware overall combat readiness score (never inflated by cultivationRate) */
  readinessScore: number;
  /** Uncapped raw additive weird-damage bonus (%) */
  weirdDmgRawPct: number;
  /** Effective capped weird-damage bonus (%) */
  weirdDmgEffectivePct: number;
  /** Net weird-damage multiplier against target after target v11WeirdDmgResist */
  weirdDmgNetMult: number;
  /** Human-readable challenge tier recommendation */
  recommendedTierLabel: V11RecommendedTierLabel;
}

function getRepresentativeMonsterForMap(mapId: string): MonsterDefinition | undefined {
  const candidates = Object.values(MONSTERS).filter((m) => m.mapId === mapId && m.isV11WeirdEntity);
  if (candidates.length === 0) return undefined;
  // Prefer Boss if present, else highest-HP mob on the map
  candidates.sort((a, b) => {
    const tierScore = (t: string) => (t === 'boss' ? 3 : t === 'elite' ? 2 : 1);
    const td = tierScore(b.tier) - tierScore(a.tier);
    return td !== 0 ? td : b.hp - a.hp;
  });
  return candidates[0];
}

function estimateTargetCombatReadiness(
  state: GameState,
  monster: MonsterDefinition
): {
  effectiveDps: number;
  incomingDps: number;
  targetEffectiveHp: number;
  estimatedTtkSec: number;
  survivalSec: number;
  dpsReadinessRatio: number;
  survivabilityRatio: number;
  readinessScore: number;
  weirdDmgNetMult: number;
} {
  const stats = computeDerivedStats(state);
  const phases = getSortedPhases(monster);
  const isMultiPhase = phases.length > 0;

  // Phase averages for defense, dmgReduction, attack, shields, invulnerability, and skills
  let totalShieldHp = 0;
  let totalInvulnSec = 0;
  let avgDefMult = 1.0;
  let avgAtkMult = 1.0;
  let avgPhaseDr = 0;
  let avgSkillExtraDps = 0;
  let totalPhaseCorrBurst = 0;
  let avgSkillCorrPerSec = 0;

  if (isMultiPhase) {
    let defSum = 0;
    let atkSum = 0;
    let drSum = 0;
    let skillDpsSum = 0;
    let skillCorrSum = 0;
    for (const p of phases) {
      totalShieldHp += p.shieldHpRatio ? monster.hp * p.shieldHpRatio : 0;
      totalInvulnSec += p.invulnerableSec ?? 0;
      totalPhaseCorrBurst += p.onEnterCorruptionGain ?? 0;
      defSum += p.defMult ?? 1;
      atkSum += p.atkMult ?? 1;
      drSum += Math.max(0, Math.min(0.65, p.dmgReductionBonus ?? 0));
      for (const sk of p.skills ?? []) {
        const ignoreDef = Math.max(
          0,
          Math.min(0.95, (monster.ignoreDefRate ?? 0) + (sk.ignoreDefBonus ?? 0))
        );
        const effPlayerDef = Math.max(0, stats.def * (1 - ignoreDef));
        const rawSk = Math.max(
          1,
          monster.atk * (p.atkMult ?? 1) * sk.dmgMultiplier - effPlayerDef * 0.65
        );
        skillDpsSum += (rawSk * (1 - stats.dmgReduction)) / Math.max(1, sk.cooldownSec);
        if (sk.corruptionGain && sk.corruptionGain > 0) {
          skillCorrSum += sk.corruptionGain / Math.max(1, sk.cooldownSec);
        }
      }
    }
    avgDefMult = defSum / phases.length;
    avgAtkMult = atkSum / phases.length;
    avgPhaseDr = drSum / phases.length;
    avgSkillExtraDps = skillDpsSum / phases.length;
    avgSkillCorrPerSec = skillCorrSum / phases.length;
  }

  const targetEffectiveHp = Math.max(1, monster.hp + totalShieldHp);
  const weirdDmgNetMult = computeV11WeirdDamageMultiplier(stats.v11WeirdDmgBonus ?? 0, monster);
  const corruptCombatMult = monster.isV11WeirdEntity ? (stats.v11CorruptionPenaltyMult ?? 1) : 1;
  const dmgTakenMult = getV11CorruptionDamageTakenMult(state, monster, monster.mapId);

  const playerInterval = Math.max(0.35, 1 / Math.max(0.3, stats.attackSpeed));
  const attacksPerSec = 1 / playerInterval;
  const expectedSkillMult = computeExpectedActiveSkillMult(state, stats);
  const effectiveDefFactor = Math.max(0.15, 1 - stats.armorPen);
  const effTargetDef = monster.def * avgDefMult * 0.65 * effectiveDefFactor;

  const physicalPart = Math.max(1, stats.atk * corruptCombatMult * expectedSkillMult - effTargetDef);
  let baseMitigated = physicalPart * weirdDmgNetMult;

  const weaponDef = state.equipment.weapon ? ITEMS[state.equipment.weapon.itemId] : undefined;
  if (
    stats.swordQiDmg > 0 &&
    (stats.activeStyleId === 'sword' || weaponDef?.weaponType === 'sword')
  ) {
    baseMitigated += stats.swordQiDmg * (expectedSkillMult > 1.05 ? 1.2 : 1.0) * weirdDmgNetMult;
  }
  if (stats.waterAdaptBonus > 0) {
    baseMitigated *= 1 + stats.waterAdaptBonus;
  }

  const critReduction = clampMonsterCritDmgReduction(monster);
  const effCritMult = 1 + Math.max(0, stats.critDmg - 1) * (1 - critReduction);
  const expectedCritMult = 1 + Math.max(0, Math.min(1, stats.critRate)) * (effCritMult - 1);
  const comboWeight = stats.activeStyleId === 'sword' || stats.kunpengStage >= 4 ? 0.48 : 0.35;
  const expectedComboMult = 1 + Math.max(0, stats.comboRate) * comboWeight;
  const executeAvgMult = 1 + Math.max(0, stats.executeDmg) * 0.35;
  const effectiveHit = Math.max(0.55, Math.min(0.98, stats.hitRate - monster.dodgeRate * 0.6));

  const rawExpectedHit = Math.max(
    1,
    baseMitigated * executeAvgMult * expectedCritMult * expectedComboMult * effectiveHit
  );
  const compressedHit = applyV11HardMaxHitCap(
    applyV11PhaseDamageCompression(rawExpectedHit, monster),
    monster
  );
  const postPhaseDrHit = Math.max(1, compressedHit * (1 - avgPhaseDr));
  const effectiveDps = Math.max(1, postPhaseDrHit * attacksPerSec);
  const estimatedTtkSec = Number((targetEffectiveHp / effectiveDps + totalInvulnSec).toFixed(1));

  // Incoming DPS estimate
  const ignoreDodge = Math.max(0, Math.min(0.95, monster.ignoreDodgeRate ?? 0));
  const effDodge = Math.max(0, stats.dodgeRate * (1 - ignoreDodge));
  const dodgeChance = Math.max(0.03, Math.min(0.75, effDodge - (monster.hitRate - 0.85) * 0.5));
  const hitProb = Math.max(0.25, 1 - dodgeChance);
  const ignoreDef = Math.max(0, Math.min(0.95, monster.ignoreDefRate ?? 0));
  const effPlayerDef = Math.max(0, stats.def * (1 - ignoreDef));
  const totalMitigation = Math.min(0.78, stats.dmgReduction + stats.waterAdaptBonus * 0.4);
  const bossAtkPerSec = 1 / Math.max(0.5, 1 / Math.max(0.3, monster.attackSpeed));
  const basicIncomingDps =
    Math.max(1, monster.atk * avgAtkMult - effPlayerDef * 0.72) *
    (1 - totalMitigation) *
    hitProb *
    bossAtkPerSec;
  const incomingDps = Math.max(1, (basicIncomingDps + avgSkillExtraDps) * dmgTakenMult);

  // Strict unassisted survival pool (1.0x maxHp) + V11 corruption 80-threshold headroom
  const hpSurvivalSec = stats.maxHp / incomingDps;
  let corrSurvivalSec = Infinity;
  if (monster.isV11WeirdEntity) {
    const resist = getV11CorruptionResistance(state);
    const ambientCorrPerSec = computeV11CorruptionRatePerSec(state, monster.mapId);
    const effectiveCorrRate = ambientCorrPerSec + avgSkillCorrPerSec * (1 - resist);
    const currentCorr = state.aboveHeavens?.v11Corruption ?? 0;
    const headroom = Math.max(1, 80 - currentCorr - totalPhaseCorrBurst * (1 - resist));
    if (effectiveCorrRate > 0) {
      corrSurvivalSec = headroom / effectiveCorrRate;
    }
  }
  const survivalSec = Number(Math.min(hpSurvivalSec, corrSurvivalSec).toFixed(1));

  // Target TTK budget by enemy tier
  const targetTtkBudget =
    monster.v11PowerAnchor?.hiddenChallenge
      ? 110
      : monster.tier === 'boss'
        ? 90
        : monster.tier === 'elite'
          ? 22
          : 14;

  const dpsReadinessRatio = Number(
    Math.min(5, targetTtkBudget / Math.max(1, estimatedTtkSec)).toFixed(3)
  );
  const survivabilityRatio = Number(
    Math.min(5, survivalSec / Math.max(1, estimatedTtkSec)).toFixed(3)
  );
  const readinessScore = Number(Math.min(dpsReadinessRatio, survivabilityRatio).toFixed(3));

  return {
    effectiveDps: Math.round(effectiveDps),
    incomingDps: Math.round(incomingDps),
    targetEffectiveHp: Math.round(targetEffectiveHp),
    estimatedTtkSec,
    survivalSec,
    dpsReadinessRatio,
    survivabilityRatio,
    readinessScore,
    weirdDmgNetMult: Number(weirdDmgNetMult.toFixed(3)),
  };
}

/**
 * Pure Read-Only Volume 11 Power Readiness Evaluator (V11-R2 Calibrated).
 * - Evaluates REAL effective V11 DPS (including attackSpeed, crit, combo, armorPen, skills,
 *   capped weirdDmgBonus, target v11WeirdDmgResist, phase shields & soft compression) AND
 *   REAL survivability vs target ATK/skills (never polluted by cultivationRate).
 * - STRICTLY READ-ONLY: never mutates state, never scales monster stats, never gates combat.
 */
export function evaluateV11PowerReadiness(
  state: GameState,
  target: { mapId?: string; monsterId?: string }
): V11PowerReadinessReport {
  const stats = computeDerivedStats(state);
  const v11Bonuses = evaluateAboveHeavensBonuses(state);
  const playerPower = Math.max(1, stats.combatPower);

  let anchor: V11PowerAnchor | undefined;
  let targetLabel = '上苍外沿基准';
  let resolvedMonster: MonsterDefinition | undefined;

  if (target.monsterId && MONSTERS[target.monsterId]) {
    resolvedMonster = MONSTERS[target.monsterId];
    targetLabel = resolvedMonster.name;
    anchor = resolvedMonster.v11PowerAnchor;
  } else if (target.mapId && MAPS[target.mapId]) {
    const map = MAPS[target.mapId];
    targetLabel = map.name;
    anchor = map.v11PowerAnchor;
    resolvedMonster = getRepresentativeMonsterForMap(target.mapId);
  }

  const recommendedPower = anchor?.recommended ?? V11_SAMPLE_A_ANCHOR.combatPower;
  const warningPower = anchor?.warning ?? Math.round(recommendedPower * 0.68);
  const isHiddenChallenge = Boolean(anchor?.hiddenChallenge);

  const sampleARatio = Number((playerPower / V11_SAMPLE_A_ANCHOR.combatPower).toFixed(3));
  const corruptionResistPct = Number((getV11CorruptionResistance(state) * 100).toFixed(1));
  const refinementTotalLv = V11_SOURCE_REFINEMENT_PATHS.reduce(
    (sum, p) => sum + (state.aboveHeavens?.v11SourceRefinement[p.id] ?? 0),
    0
  );
  const weirdDmgRawPct = Number((v11Bonuses.rawWeirdDmgBonus * 100).toFixed(1));
  const weirdDmgEffectivePct = Number((v11Bonuses.weirdDmgBonus * 100).toFixed(1));

  // Fall back to combatPower ratio only for safe hubs with no enemy
  const fallbackRatio = Number((playerPower / Math.max(1, recommendedPower)).toFixed(3));
  const combatEval = resolvedMonster
    ? estimateTargetCombatReadiness(state, resolvedMonster)
    : {
        effectiveDps: 0,
        incomingDps: 0,
        targetEffectiveHp: 0,
        estimatedTtkSec: 0,
        survivalSec: 0,
        dpsReadinessRatio: fallbackRatio,
        survivabilityRatio: fallbackRatio,
        readinessScore: fallbackRatio,
        weirdDmgNetMult: Number((1 + v11Bonuses.weirdDmgBonus).toFixed(3)),
      };

  const powerRatioToRecommended = resolvedMonster ? combatEval.readinessScore : fallbackRatio;

  let status: V11ReadinessStatus;
  let recommendedTierLabel: V11RecommendedTierLabel;
  let advice: string;

  if (isHiddenChallenge && combatEval.readinessScore < 0.95) {
    status = 'hiddenChallenge';
    recommendedTierLabel = '极限隐藏挑战';
    advice =
      `此为独立隐藏极限挑战（预估耗时 ${combatEval.estimatedTtkSec}s，生存窗口 ${combatEval.survivalSec}s，不卡主线）。` +
      '当前实效输出或承压尚未达标，建议完善源质淬炼、堆高破诡增伤并备足清源净心露后再行挑战。';
  } else if (combatEval.readinessScore >= 1.0) {
    status = 'ready';
    recommendedTierLabel = combatEval.readinessScore >= 1.55 ? '稳妥压制' : '主力达标';
    advice =
      corruptionResistPct < 20
        ? `当前实效输出与生存均已达标（预估击杀 ${combatEval.estimatedTtkSec}s），建议再补抗蚀至 20% 以上防长战侵蚀触及 80。`
        : `输出、生存与抗蚀均处理想区间（预估击杀 ${combatEval.estimatedTtkSec}s），可稳步推进挂机与多阶段首领战。`;
  } else if (combatEval.readinessScore >= 0.65) {
    status = 'recommended';
    recommendedTierLabel = '可战需备药';
    advice =
      combatEval.survivabilityRatio < combatEval.dpsReadinessRatio
        ? `输出接近达标但承压偏紧（预估 ${combatEval.estimatedTtkSec}s，生存窗口 ${combatEval.survivalSec}s），建议补足防具、回血丹与清源净心露后尝试。`
        : `生存稳健但破盾效率略缓（预估 ${combatEval.estimatedTtkSec}s），建议提升破诡增伤与源质淬炼以缩短战程。`;
  } else {
    status = 'warning';
    recommendedTierLabel = '越阶高危';
    advice =
      `当前实效战力低于目标安全线（预估 ${combatEval.estimatedTtkSec}s，生存窗口 ${combatEval.survivalSec}s），强行挑战易重伤撤离；建议先在低阶上苍域积累抗蚀装备与源质淬炼。`;
  }

  return {
    targetLabel,
    playerCombatPower: playerPower,
    recommendedPower,
    warningPower,
    isHiddenChallenge,
    status,
    powerRatioToRecommended,
    sampleARatio,
    corruptionResistPct,
    refinementTotalLv,
    advice,
    effectiveDps: combatEval.effectiveDps,
    incomingDps: combatEval.incomingDps,
    targetEffectiveHp: combatEval.targetEffectiveHp,
    estimatedTtkSec: combatEval.estimatedTtkSec,
    survivalSec: combatEval.survivalSec,
    dpsReadinessRatio: combatEval.dpsReadinessRatio,
    survivabilityRatio: combatEval.survivabilityRatio,
    readinessScore: combatEval.readinessScore,
    weirdDmgRawPct,
    weirdDmgEffectivePct,
    weirdDmgNetMult: combatEval.weirdDmgNetMult,
    recommendedTierLabel,
  };
}
