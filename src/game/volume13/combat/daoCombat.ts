/**
 * Stage XIII-IMPL-3 WP-03: Nine Daos Combat Effect Engine (DAO-01..DAO-09, D0..D10).
 * - Primary slot: 100% effectiveness; Secondary slots: 35% effectiveness.
 * - Death Dao (DAO-03): target HP <= 25% -> +25% dmg (scaled), heal suppression cap 30%, no phase skip.
 * - Life Dao (DAO-02): zero extra dao_origin tax (verified via daoRegistry).
 */

import { V13_DAO_MAP, V13_NINE_DAOS } from '../domain/dao/daoRegistry';
import type { V13DaoLevel } from '../types';
import {
  V13_COMBAT_CONSTANTS,
  type V13CombatPlayerProfile,
  type V13CombatTickContext,
} from './types';

export interface V13SingleDaoCombatContribution {
  readonly daoId: string;
  readonly name: string;
  readonly slotRole: 'primary' | 'secondary';
  readonly effectivenessRatio: 1.0 | 0.35;
  readonly level: V13DaoLevel;
  readonly dmgMultContribution: number;
  readonly hasteContribution: number;
  readonly cdrContribution: number;
  readonly chaseBonusContribution: number;
  readonly damageReductionContribution: number;
  readonly healSuppressionContribution: number;
  readonly counterAmplifyContribution: number;
  readonly ruleShredContribution: number;
  readonly executeTriggered: boolean;
  readonly canSkipBossPhase: false;
}

export interface V13DaoCombatEvaluation {
  readonly mDao: number;
  readonly hastePct: number;
  readonly cdrPct: number;
  readonly chaseBonusRatio: number;
  readonly damageReductionPct: number;
  readonly healSuppressionPct: number;
  readonly counterAmplifyPct: number;
  readonly ruleShredPct: number;
  readonly lifeRegenPerSecPct: number;
  readonly lethalSaveBarrierAvailable: boolean;
  readonly deathExecuteTriggered: boolean;
  readonly contributions: readonly V13SingleDaoCombatContribution[];
}

export function evaluateSingleDaoCombatEffect(
  daoId: string,
  level: V13DaoLevel,
  slotRole: 'primary' | 'secondary',
  ctx: Pick<V13CombatTickContext, 'targetHpRatio' | 'targetCounterExposed' | 'combatStacks' | 'targetActiveRuleWindow'>
): V13SingleDaoCombatContribution {
  const def = V13_DAO_MAP[daoId];
  const ratio: 1.0 | 0.35 = slotRole === 'primary' ? 1.0 : 0.35;
  const lv = Math.max(0, Math.min(10, Math.floor(level))) as V13DaoLevel;
  const scale = (lv / 10) * ratio;

  let dmgMultContribution = 0;
  let hasteContribution = 0;
  let cdrContribution = 0;
  let chaseBonusContribution = 0;
  let damageReductionContribution = 0;
  let healSuppressionContribution = 0;
  let counterAmplifyContribution = 0;
  let ruleShredContribution = 0;
  let executeTriggered = false;

  switch (daoId) {
    case 'DAO-01': // 力道：极致攻伐
      dmgMultContribution = 0.52 * scale;
      ruleShredContribution = 0.08 * scale;
      break;
    case 'DAO-02': // 生道：生机不绝 (sustained vitality & vitality-to-force conversion)
      dmgMultContribution = 0.56 * scale;
      chaseBonusContribution = 0.14 * scale;
      damageReductionContribution = 0.18 * scale;
      break;
    case 'DAO-03': { // 死道：万物寂灭 (<=25% HP -> +25%, heal suppression <= 30%, no phase skip)
      dmgMultContribution = 0.32 * scale;
      if (lv > 0 && ctx.targetHpRatio <= V13_COMBAT_CONSTANTS.DEATH_DAO_EXECUTE_HP_THRESHOLD) {
        executeTriggered = true;
        dmgMultContribution += V13_COMBAT_CONSTANTS.DEATH_DAO_EXECUTE_BONUS_PCT * ratio;
      }
      healSuppressionContribution = Math.min(
        V13_COMBAT_CONSTANTS.DEATH_DAO_HEAL_SUPPRESSION_CAP,
        0.30 * scale
      );
      break;
    }
    case 'DAO-04': // 岁月道：古今无界 (bounded haste so haste*chase does not double-dip past envelope)
      dmgMultContribution = 0.24 * scale;
      hasteContribution = 0.16 * scale;
      cdrContribution = 0.16 * scale;
      break;
    case 'DAO-05': // 空间道：诸世无距
      dmgMultContribution = 0.24 * scale;
      chaseBonusContribution = 0.26 * scale;
      damageReductionContribution = 0.08 * scale;
      break;
    case 'DAO-06': // 因果道：万因归一 (active counter-window amp + karma retribution)
      dmgMultContribution = 0.52 * scale + (ctx.targetCounterExposed ? 0.38 * scale : 0);
      chaseBonusContribution = 0.14 * scale;
      counterAmplifyContribution = 0.42 * scale;
      break;
    case 'DAO-07': { // 轮回道：生死循环
      const stackFactor = Math.min(10, Math.max(0, ctx.combatStacks)) / 10;
      dmgMultContribution = (0.38 + 0.30 * stackFactor) * scale;
      chaseBonusContribution = 0.08 * scale;
      damageReductionContribution = 0.12 * scale;
      break;
    }
    case 'DAO-08': // 虚无道：万法归墟
      dmgMultContribution = 0.34 * scale;
      ruleShredContribution = 0.24 * scale;
      break;
    case 'DAO-09': // 原初道：万道之源
      dmgMultContribution = 0.36 * scale;
      hasteContribution = 0.10 * scale;
      cdrContribution = 0.08 * scale;
      chaseBonusContribution = 0.12 * scale;
      damageReductionContribution = 0.10 * scale;
      break;
    default:
      dmgMultContribution = 0.15 * scale;
      break;
  }

  return {
    daoId,
    name: def?.name ?? daoId,
    slotRole,
    effectivenessRatio: ratio,
    level: lv,
    dmgMultContribution,
    hasteContribution,
    cdrContribution,
    chaseBonusContribution,
    damageReductionContribution,
    healSuppressionContribution,
    counterAmplifyContribution,
    ruleShredContribution,
    executeTriggered,
    canSkipBossPhase: false,
  };
}

export function evaluateV13DaoCombatEffects(
  profile: Pick<V13CombatPlayerProfile, 'primaryDaoId' | 'secondaryDaoIds' | 'daoLevels'>,
  ctx: Pick<V13CombatTickContext, 'targetHpRatio' | 'targetCounterExposed' | 'combatStacks' | 'targetActiveRuleWindow'>
): V13DaoCombatEvaluation {
  const slots: Array<{ daoId: string; role: 'primary' | 'secondary' }> = [
    { daoId: profile.primaryDaoId, role: 'primary' },
    { daoId: profile.secondaryDaoIds[0], role: 'secondary' },
    { daoId: profile.secondaryDaoIds[1], role: 'secondary' },
  ];

  const contributions: V13SingleDaoCombatContribution[] = [];
  let dmgAdd = 0;
  let hastePct = 0;
  let cdrPct = 0;
  let chaseBonusRatio = 0;
  let damageReductionPct = 0;
  let healSuppressionPct = 0;
  let counterAmplifyPct = 0;
  let ruleShredPct = 0;
  let lifeRegenPerSecPct = 0;
  let lethalSaveBarrierAvailable = false;
  let deathExecuteTriggered = false;

  for (const s of slots) {
    const lv = (profile.daoLevels[s.daoId] ?? 0) as V13DaoLevel;
    const c = evaluateSingleDaoCombatEffect(s.daoId, lv, s.role, ctx);
    contributions.push(c);
    dmgAdd += c.dmgMultContribution;
    hastePct += c.hasteContribution;
    cdrPct += c.cdrContribution;
    chaseBonusRatio += c.chaseBonusContribution;
    damageReductionPct += c.damageReductionContribution;
    healSuppressionPct += c.healSuppressionContribution;
    counterAmplifyPct += c.counterAmplifyContribution;
    ruleShredPct += c.ruleShredContribution;
    if (s.daoId === 'DAO-02' && lv > 0) {
      lifeRegenPerSecPct += 0.025 * (lv / 10) * c.effectivenessRatio;
    }
    if (s.daoId === 'DAO-07' && lv >= 4) {
      lethalSaveBarrierAvailable = true;
    }
    if (c.executeTriggered) {
      deathExecuteTriggered = true;
    }
  }

  return {
    mDao: 1 + dmgAdd,
    hastePct,
    cdrPct: Math.min(V13_COMBAT_CONSTANTS.MAX_CDR_RATIO, cdrPct),
    chaseBonusRatio: Math.min(V13_COMBAT_CONSTANTS.MAX_CHASE_BONUS_RATIO, chaseBonusRatio),
    damageReductionPct: Math.min(V13_COMBAT_CONSTANTS.MAX_DAMAGE_REDUCTION_RATIO, damageReductionPct),
    healSuppressionPct: Math.min(V13_COMBAT_CONSTANTS.DEATH_DAO_HEAL_SUPPRESSION_CAP, healSuppressionPct),
    counterAmplifyPct,
    ruleShredPct,
    lifeRegenPerSecPct,
    lethalSaveBarrierAvailable,
    deathExecuteTriggered,
    contributions,
  };
}

export function getAllNineDaoIdsForCombat(): readonly string[] {
  return V13_NINE_DAOS.map((d) => d.daoId);
}
