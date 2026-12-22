/**
 * WP-04: Nine Daos Registry (DAO-01..DAO-09, D0..D10).
 * Strict frozen rules:
 * - Exactly 9 Daos (no 10th or 12th Dao).
 * - Life Dao (DAO-02) has NO extra dao_origin tax (removed in R2/FROZEN).
 * - Death Dao (DAO-03) keeps <=25% HP -> +25% dmg bonus, 30% heal suppression cap, no boss phase skip.
 * - D9 requires corresponding Dao trial clear; D10 is post-T12 only.
 */

import { V13Registry } from '../../registry';
import type { V13Currencies, V13DaoLevel } from '../../types';

export interface V13DaoPassiveParamDescriptor {
  readonly daoId: string;
  readonly slotRole: 'primary' | 'secondary';
  readonly effectivenessRatio: 1.0 | 0.35;
  readonly level: V13DaoLevel;
  readonly primaryStatBonusPct: number;
  readonly specialRuleParams: Readonly<Record<string, number | boolean | string>>;
}

export interface V13DaoContract {
  readonly daoId: string;
  readonly name: string;
  readonly shortName: string;
  readonly motto: string;
  readonly trialId: string;
  readonly extraLifeDaoOriginTaxRemoved: true;
  readonly upgradeCostsByTargetLevel: Readonly<Record<Exclude<V13DaoLevel, 0>, Partial<V13Currencies>>>;
}

const DAO_SHORT_AND_MAT: Record<string, { shortName: string; secondaryCurrency: keyof V13Currencies; motto: string }> = {
  'DAO-01': { shortName: '力', secondaryCurrency: 'primal_source', motto: '极致攻伐' },
  'DAO-02': { shortName: '生', secondaryCurrency: 'true_self_mark', motto: '生机不绝' },
  'DAO-03': { shortName: '死', secondaryCurrency: 'void_essence', motto: '万物寂灭' },
  'DAO-04': { shortName: '岁月', secondaryCurrency: 'time_crystal', motto: '古今无界' },
  'DAO-05': { shortName: '空间', secondaryCurrency: 'void_essence', motto: '诸世无距' },
  'DAO-06': { shortName: '因果', secondaryCurrency: 'karma_shard', motto: '万因归一' },
  'DAO-07': { shortName: '轮回', secondaryCurrency: 'karma_shard', motto: '生死循环' },
  'DAO-08': { shortName: '虚无', secondaryCurrency: 'void_essence', motto: '万法归墟' },
  'DAO-09': { shortName: '原初', secondaryCurrency: 'primal_source', motto: '万道之源' },
};

/**
 * Frozen per-level Dao upgrade costs (D1..D10) reconciled under D62:
 * - Frozen GPT authority: [0, 40, 60, 90, 130, 180, 250, 350, 500, 750, 1200]
 * - D1..D6 = 750, D1..D8 = 1600, D1..D9 = 2350, D1..D10 = 3550 (9 Daos = 31950)
 * Note: Life Dao (DAO-02) uses the exact standard dao_origin curve (no removed extra tax).
 */
export const V13_DAO_FROZEN_ORIGIN_CURVE: readonly number[] = Object.freeze([
  0, 40, 60, 90, 130, 180, 250, 350, 500, 750, 1200,
]);

/** Pre-D56 legacy curve preserved only for auditable overcharge refund reconciliation */
export const V13_DAO_LEGACY_ORIGIN_CURVE: readonly number[] = Object.freeze([
  0, 80, 110, 150, 200, 260, 340, 440, 560, 720, 960,
]);

function buildDaoUpgradeCosts(daoId: string): Readonly<Record<Exclude<V13DaoLevel, 0>, Partial<V13Currencies>>> {
  const sec = DAO_SHORT_AND_MAT[daoId]?.secondaryCurrency ?? 'primal_source';
  const baseOrigin = V13_DAO_FROZEN_ORIGIN_CURVE;
  const baseSec = [0, 0, 0, 2, 3, 4, 6, 8, 10, 14, 20];
  const out: Record<number, Partial<V13Currencies>> = {};
  for (let lv = 1; lv <= 10; lv++) {
    const cost: Partial<V13Currencies> = { dao_origin: baseOrigin[lv] };
    if (baseSec[lv] > 0) {
      // Life Dao true_self_mark per frozen R2 rule: ceil(x/5) (zero extra dao_origin tax)
      cost[sec] = sec === 'true_self_mark' ? Math.max(1, Math.ceil(baseSec[lv] / 5)) : baseSec[lv];
    }
    out[lv] = Object.freeze(cost);
  }
  return Object.freeze(out as Record<Exclude<V13DaoLevel, 0>, Partial<V13Currencies>>);
}

export const V13_NINE_DAOS: readonly V13DaoContract[] = Object.freeze(
  V13Registry.daos.map((d) => {
    const meta = DAO_SHORT_AND_MAT[d.id] ?? { shortName: d.name, secondaryCurrency: 'primal_source' as const, motto: '' };
    return Object.freeze({
      daoId: d.id,
      name: d.name,
      shortName: meta.shortName,
      motto: meta.motto,
      trialId: `TRIAL_${d.id}`,
      extraLifeDaoOriginTaxRemoved: true as const,
      upgradeCostsByTargetLevel: buildDaoUpgradeCosts(d.id),
    });
  })
);

export const V13_DAO_MAP: Readonly<Record<string, V13DaoContract>> = Object.freeze(
  Object.fromEntries(V13_NINE_DAOS.map((d) => [d.daoId, d]))
);

/**
 * Pure parameter descriptor for IMPL-3 combat integration (does NOT mutate host combat multipliers).
 */
export function getV13DaoEffectParameters(
  daoId: string,
  level: V13DaoLevel,
  slotRole: 'primary' | 'secondary'
): V13DaoPassiveParamDescriptor {
  const ratio: 1.0 | 0.35 = slotRole === 'primary' ? 1.0 : 0.35;
  const basePct = level * 4;
  const specialRuleParams: Record<string, number | boolean | string> = {};

  if (daoId === 'DAO-03') {
    // Frozen Death Dao contract: <=25% stage HP -> +25% dmg (scaled by slot ratio), 30% heal suppression cap, no boss phase skip
    specialRuleParams.lowHpThresholdPct = 25;
    specialRuleParams.lowHpDamageBonusPct = Number((25 * ratio).toFixed(2));
    specialRuleParams.healSuppressionCapPct = 30;
    specialRuleParams.canSkipBossPhase = false;
  } else if (daoId === 'DAO-02') {
    specialRuleParams.extraDaoOriginTaxRemoved = true;
    specialRuleParams.regenBonusPct = Number((level * 2 * ratio).toFixed(2));
  }

  return Object.freeze({
    daoId,
    slotRole,
    effectivenessRatio: ratio,
    level,
    primaryStatBonusPct: Number((basePct * ratio).toFixed(2)),
    specialRuleParams: Object.freeze(specialRuleParams),
  });
}
