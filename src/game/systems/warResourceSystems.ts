import {
  BorderWarState,
  CombatStyleId,
  WarApproachOptionDef,
  WarBattlefieldStatus,
  WarMissionDef,
} from '../types';

export const MIN_WAR_MORALE = 15;
export const MAX_WAR_MORALE = 100;
export const WAR_MERIT_CYCLE_WINDOW_MS = 10 * 60 * 1000; // 10-minute anti-exploit diminishing cycle

/**
 * Dynamically computes current battlefield status from live campaign metrics.
 * Never a static label: responds to enemyPressure, morale, formationIntegrity, supplies, and chapter!
 */
export function computeBattlefieldStatus(bw: BorderWarState): WarBattlefieldStatus {
  if (bw.volume8PreludeUnlocked || (bw.currentChapter >= 6 && bw.enemyPressure <= 35 && bw.morale >= 65)) {
    return 'stabilized';
  }
  if (bw.enemyPressure >= 80 || bw.morale <= 25 || bw.formationIntegrity <= 20) {
    return 'critical';
  }
  if (bw.enemyPressure >= 62 || (bw.currentChapter >= 3 && bw.enemyPressure >= 55)) {
    return 'fierce';
  }
  if (bw.enemyPressure >= 42 || (bw.currentChapter >= 2 && bw.enemyPressure >= 34)) {
    return 'skirmish';
  }
  if (bw.enemyPressure >= 22) {
    return 'alert';
  }
  return 'calm';
}

export function computeFrontlineStability(bw: BorderWarState): number {
  const supplyFactor = Math.min(100, Math.round((bw.resources.warSupplies / 120) * 100));
  const raw =
    bw.formationIntegrity * 0.35 +
    bw.morale * 0.3 +
    (100 - bw.enemyPressure) * 0.25 +
    supplyFactor * 0.1;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

/**
 * Bounded morale adjustment: morale NEVER drops below MIN_WAR_MORALE (15)
 * and ALWAYS has free/reliable recovery avenues so mainline can NEVER softlock!
 */
export function adjustWarMorale(bw: BorderWarState, delta: number): number {
  bw.morale = Math.max(MIN_WAR_MORALE, Math.min(MAX_WAR_MORALE, Math.round(bw.morale + delta)));
  bw.frontlineStability = computeFrontlineStability(bw);
  bw.battlefieldStatus = computeBattlefieldStatus(bw);
  return bw.morale;
}

export interface MoraleModifiers {
  tierLabel: string;
  npcPerformanceMult: number;
  difficultyFactor: number;
  rewardMult: number;
  supportLabel: string;
}

export function getMoraleModifiers(morale: number): MoraleModifiers {
  if (morale >= 80) {
    return {
      tierLabel: '气吞山河',
      npcPerformanceMult: 1.18,
      difficultyFactor: 0.92,
      rewardMult: 1.15,
      supportLabel: '帝关全线支援就绪（守军协战强化）',
    };
  }
  if (morale >= 55) {
    return {
      tierLabel: '军心稳固',
      npcPerformanceMult: 1.06,
      difficultyFactor: 1.0,
      rewardMult: 1.05,
      supportLabel: '常规守军支援可用',
    };
  }
  if (morale >= 35) {
    return {
      tierLabel: '士气受挫',
      npcPerformanceMult: 0.94,
      difficultyFactor: 1.08,
      rewardMult: 0.95,
      supportLabel: '局部支援受限（建议护粮或振军恢复）',
    };
  }
  return {
    tierLabel: '战意低迷（可随时振军恢复）',
    npcPerformanceMult: 0.86,
    difficultyFactor: 1.15,
    rewardMult: 0.85,
    supportLabel: '仅应急退守支援可用（请立即前往大营振奋军心或护粮！）',
  };
}

/**
 * Grants War Merit & Garrison Contribution with anti-exploit diminishing returns on repeatable farming.
 * Milestone / first-clear rewards always grant 100%.
 */
export function grantWarMeritAndContribution(
  bw: BorderWarState,
  baseMerit: number,
  baseContribution: number,
  kind: 'milestone' | 'repeatable',
  now = Date.now()
): { meritGained: number; contributionGained: number; diminishingFactor: number } {
  let factor = 1.0;
  if (kind === 'repeatable') {
    if (
      now < bw.lastMeritCycleResetAt ||
      now - bw.lastMeritCycleResetAt >= WAR_MERIT_CYCLE_WINDOW_MS
    ) {
      bw.meritCycleCounter = 0;
      bw.lastMeritCycleResetAt = now;
    }
    bw.meritCycleCounter += 1;
    if (bw.meritCycleCounter > 12) factor = 0.2;
    else if (bw.meritCycleCounter > 8) factor = 0.35;
    else if (bw.meritCycleCounter > 4) factor = 0.6;
  }

  const moraleMult = getMoraleModifiers(bw.morale).rewardMult;
  const meritGained = baseMerit > 0 ? Math.max(1, Math.round(baseMerit * factor * moraleMult)) : 0;
  const contributionGained =
    baseContribution > 0 ? Math.max(1, Math.round(baseContribution * factor * moraleMult)) : 0;

  bw.resources.warMerit += meritGained;
  bw.resources.garrisonContribution += contributionGained;
  bw.totalMeritEarned += meritGained;
  bw.totalContributionEarned += contributionGained;

  return { meritGained, contributionGained, diminishingFactor: factor };
}

/**
 * Evaluates 5-Combat-Style tactical synergy for a War Mission + Approach.
 * Every combat style has meaningful strengths across categories while ALL 5 styles stay viable!
 */
export function evaluateWarStyleSynergy(
  styleId: CombatStyleId,
  mission: WarMissionDef,
  approach: WarApproachOptionDef
): { multiplier: number; styleHighlight: string } {
  const categoryFit: Record<CombatStyleId, WarMissionDef['category'][]> = {
    sword: ['enemy_purge', 'breakthrough', 'recon'],
    blade: ['breakthrough', 'enemy_purge', 'hold_line'],
    body: ['hold_line', 'escort_supply', 'rescue_wounded'],
    agility: ['recon', 'rescue_wounded', 'escort_supply'],
    five_elements: ['formation_repair', 'post_war_survey', 'hold_line'],
  };

  const approachFit = approach.favoredStyles.includes(styleId);
  const catFit = categoryFit[styleId].includes(mission.category);

  let mult = 1.06; // Universal baseline so no style is ever locked out
  if (approachFit && catFit) {
    mult = 1.24;
  } else if (approachFit || catFit) {
    mult = 1.16;
  }

  const labels: Record<CombatStyleId, string> = {
    sword: '剑修·斩首破敌协同',
    blade: '刀修·破阵反击协同',
    body: '体修·守垒护粮协同',
    agility: '身法流·侦查营救协同',
    five_elements: '五行灵修·修阵控场协同',
  };

  return { multiplier: mult, styleHighlight: labels[styleId] };
}

export function getFormationIntegrityPowerBonus(formationIntegrity: number): number {
  return Number((Math.max(0, Math.min(100, formationIntegrity)) * 0.0022).toFixed(3)); // up to +22% frontline combat assist
}

export function appendWarLog(
  bw: BorderWarState,
  kind: BorderWarState['warLogs'][number]['kind'],
  text: string,
  now = Date.now()
): void {
  bw.warLogs.unshift({
    id: `wlog_${now}_${bw.warLogs.length + 1}`,
    timestamp: now,
    chapter: bw.currentChapter,
    kind,
    text,
  });
  if (bw.warLogs.length > 40) {
    bw.warLogs.length = 40;
  }
}
