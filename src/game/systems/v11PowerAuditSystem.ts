import {
  V11_SAMPLE_A_ANCHOR,
  V11_SOURCE_REFINEMENT_PATHS,
} from '../data/aboveHeavensSystemsData';
import { MAPS, MONSTERS } from '../data/maps';
import { GameState, V11PowerAnchor } from '../types';
import { computeDerivedStats } from './statsSystem';
import { getV11CorruptionResistance } from './v11CorruptionSystem';

export type V11ReadinessStatus = 'ready' | 'recommended' | 'warning' | 'hiddenChallenge';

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
}

/**
 * Pure Read-Only Volume 11 Power Readiness Evaluator.
 * - Anchored against Sample A (regular Immortal King: 1.66e13 combatPower) and map/boss v11PowerAnchor.
 * - STRICTLY READ-ONLY: never mutates state, never scales monster HP/ATK/DEF, never gates combat.
 */
export function evaluateV11PowerReadiness(
  state: GameState,
  target: { mapId?: string; monsterId?: string }
): V11PowerReadinessReport {
  const stats = computeDerivedStats(state);
  const playerPower = Math.max(1, stats.combatPower);

  let anchor: V11PowerAnchor | undefined;
  let targetLabel = '上苍外沿基准';

  if (target.monsterId && MONSTERS[target.monsterId]) {
    const mon = MONSTERS[target.monsterId];
    targetLabel = mon.name;
    anchor = mon.v11PowerAnchor;
  } else if (target.mapId && MAPS[target.mapId]) {
    const map = MAPS[target.mapId];
    targetLabel = map.name;
    anchor = map.v11PowerAnchor;
  }

  const recommendedPower = anchor?.recommended ?? V11_SAMPLE_A_ANCHOR.combatPower;
  const warningPower = anchor?.warning ?? Math.round(recommendedPower * 0.68);
  const isHiddenChallenge = Boolean(anchor?.hiddenChallenge);

  const powerRatioToRecommended = Number((playerPower / Math.max(1, recommendedPower)).toFixed(3));
  const sampleARatio = Number((playerPower / V11_SAMPLE_A_ANCHOR.combatPower).toFixed(3));
  const corruptionResistPct = Number((getV11CorruptionResistance(state) * 100).toFixed(1));
  const refinementTotalLv = V11_SOURCE_REFINEMENT_PATHS.reduce(
    (sum, p) => sum + (state.aboveHeavens?.v11SourceRefinement[p.id] ?? 0),
    0
  );

  let status: V11ReadinessStatus;
  let advice: string;

  if (isHiddenChallenge && powerRatioToRecommended < 0.85) {
    status = 'hiddenChallenge';
    advice =
      '此为独立隐藏极限挑战（不卡主线与五重局部封印）。当前战力尚未达极限推荐线，建议先圆满源质淬炼并配齐上苍破诡套装再行尝试。';
  } else if (playerPower >= recommendedPower) {
    status = 'ready';
    advice =
      corruptionResistPct < 20
        ? '当前正面战力已达推荐线，建议再提升抗蚀至 20% 以上并备足清源净心露以防长战侵蚀触及 80。'
        : '战力与抗蚀均处于理想备战状态，可稳步推进挂机与多阶段首领战。';
  } else if (playerPower >= warningPower) {
    status = 'recommended';
    advice =
      '已超过最低警示线，可尝试挑战；建议先净化当前区域降低环境系数 M、携带自动回血丹与清源净心露。';
  } else {
    status = 'warning';
    advice =
      '当前战力低于该目标警示线，强行越阶易在多阶段护盾或高侵蚀下触发撤离；建议先在低阶上苍域积累源质淬炼与抗蚀装备。';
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
  };
}
