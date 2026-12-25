/**
 * WP-06: 36 Basic Fusions (C(9,2) unordered pairs) + 12 Advanced Fusions = 48 Fusion Registry.
 * Strictly prohibits A+A self-fusion and A+B/B+A duplicates.
 */

import { V13Registry } from '../../registry';
import { V13_DAO_MAP } from '../dao/daoRegistry';
import type { V13Currencies, V13FusionResearchTier } from '../../types';
import {
  V13_A02_ADVANCED_FUSION_COSTS,
  V13_A02_BASIC_FUSION_COSTS,
  toV13CurrencyBagFromAll9,
  type V13All9Cost,
} from '../../economy/authority02FrozenRegistry';

export interface V13BasicFusionContract {
  readonly fusionId: string;
  readonly daoA: string;
  readonly daoB: string;
  readonly canonicalPairKey: string;
  readonly name: string;
  readonly tierMinDaoLevels: Readonly<Record<1 | 2 | 3, number>>; // 1=初悟(D3), 2=精通(D5), 3=圆满(D8)
  readonly tierCosts: Readonly<Record<1 | 2 | 3, Partial<V13Currencies>>>;
}

export interface V13AdvancedFusionContract {
  readonly fusionId: string;
  readonly derivedFromBasicFusionId: string;
  readonly daoA: string;
  readonly daoB: string;
  readonly name: string;
  readonly requiredBasicTier: 3;
  readonly unlockDaoLevel: number; // Frozen: D7
  readonly unlockMap: string; // Frozen: XIII-16
  readonly requiresT12: boolean; // Frozen: false for FUS-A01..A12 (not all forced to T12!)
  readonly cost: Partial<V13Currencies>;
}

export function makeCanonicalDaoPairKey(daoA: string, daoB: string): string {
  return daoA < daoB ? `${daoA}+${daoB}` : `${daoB}+${daoA}`;
}

export const V13_BASIC_FUSIONS: readonly V13BasicFusionContract[] = Object.freeze(
  V13Registry.basicFusions.map((f) => {
    const [a, b] = f.daoA < f.daoB ? [f.daoA, f.daoB] : [f.daoB, f.daoA];
    return Object.freeze({
      fusionId: f.id,
      daoA: a,
      daoB: b,
      canonicalPairKey: `${a}+${b}`,
      name: `${V13_DAO_MAP[a]?.shortName ?? a}·${V13_DAO_MAP[b]?.shortName ?? b}融合`,
      tierMinDaoLevels: Object.freeze({ 1: 3, 2: 5, 3: 8 }),
      tierCosts: Object.freeze({
        1: Object.freeze(toV13CurrencyBagFromAll9(V13_A02_BASIC_FUSION_COSTS[f.id][1])),
        2: Object.freeze(toV13CurrencyBagFromAll9(V13_A02_BASIC_FUSION_COSTS[f.id][2])),
        3: Object.freeze(toV13CurrencyBagFromAll9(V13_A02_BASIC_FUSION_COSTS[f.id][3])),
      }),
    });
  })
);

export const V13_BASIC_FUSION_MAP: Readonly<Record<string, V13BasicFusionContract>> = Object.freeze(
  Object.fromEntries(V13_BASIC_FUSIONS.map((f) => [f.fusionId, f]))
);

export const V13_BASIC_FUSION_BY_PAIR: Readonly<Record<string, V13BasicFusionContract>> = Object.freeze(
  Object.fromEntries(V13_BASIC_FUSIONS.map((f) => [f.canonicalPairKey, f]))
);

export const V13_ADVANCED_FUSIONS: readonly V13AdvancedFusionContract[] = Object.freeze(
  V13Registry.advancedFusions.map((af) => {
    const base = V13_BASIC_FUSION_MAP[af.derivedFromBasicFusionId];
    return Object.freeze({
      fusionId: af.id,
      derivedFromBasicFusionId: af.derivedFromBasicFusionId,
      daoA: base?.daoA ?? 'DAO-01',
      daoB: base?.daoB ?? 'DAO-02',
      name: `${base?.name ?? af.derivedFromBasicFusionId}·高阶奥义`,
      requiredBasicTier: 3 as const,
      unlockDaoLevel: 7,
      unlockMap: 'XIII-16',
      requiresT12: false,
      cost: Object.freeze(toV13CurrencyBagFromAll9(V13_A02_ADVANCED_FUSION_COSTS[af.id])),
    });
  })
);

export function getV13BasicFusionCostAll9(fusionId: string, tier: 1 | 2 | 3): V13All9Cost | null {
  return V13_A02_BASIC_FUSION_COSTS[fusionId]?.[tier] ?? null;
}

export function getV13AdvancedFusionCostAll9(fusionId: string): V13All9Cost | null {
  return V13_A02_ADVANCED_FUSION_COSTS[fusionId] ?? null;
}

export const V13_ADVANCED_FUSION_MAP: Readonly<Record<string, V13AdvancedFusionContract>> = Object.freeze(
  Object.fromEntries(V13_ADVANCED_FUSIONS.map((f) => [f.fusionId, f]))
);

export function getV13FusionEffectParameters(
  fusionId: string,
  basicTier: V13FusionResearchTier,
  isAdvanced: boolean
): Readonly<{ fusionId: string; isAdvanced: boolean; tier: number; synergyBonusPct: number }> {
  const synergyBonusPct = isAdvanced ? 36 : basicTier * 8;
  return Object.freeze({ fusionId, isAdvanced, tier: isAdvanced ? 4 : basicTier, synergyBonusPct });
}
