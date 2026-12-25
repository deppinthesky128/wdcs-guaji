/**
 * Stage XIII-IMPL-3 WP-15: Legacy Equipment Ascension Combat Contract (10 Whitelist Items).
 * - Exactly 10 whitelist items, tiers H1..H4 (100/300/600/1200 dao_origin; H4 = 4 transcend_mark).
 * - Maximum 5 simultaneously active rights (swappable, zero double-rights, zero dup/transfer exploit).
 * - Full ascension crafting/growth loop stays deferred to IMPL-4 (combat contract only here).
 */

import {
  V13_FROZEN_LEGACY_TIERS,
  V13_FROZEN_LEGACY_WHITELIST,
} from './data/frozenCombatData';
import type { V13CombatLegacyAscensionContribution } from './types';
import {
  V13_A02_LEGACY_ITEM_TIER_COSTS,
  V13_A02_MAIN_RESONANCE_SLOT_COSTS,
  V13_MAIN_RESONANCE_SLOT_IDS,
} from '../economy/authority02FrozenRegistry';

export type V13LegacyAscensionTier = 'H1' | 'H2' | 'H3' | 'H4';

export interface V13LegacyAscensionWhitelistItem {
  readonly id: string;
  readonly prodName: string;
  readonly slot: string;
  readonly group: string;
  readonly isRing?: boolean;
}

/**
 * AUTHORITY-02 Option 4A: Uniform base ascension tiers (H1..H4) per legacy item + 5 permanent main resonance slots.
 */
export const V13_LEGACY_ASCENSION_TIERS_AUTHORITY_02 = Object.freeze(
  V13_FROZEN_LEGACY_TIERS.map((t) => {
    const c = V13_A02_LEGACY_ITEM_TIER_COSTS[t.tier as V13LegacyAscensionTier];
    return Object.freeze({
      ...t,
      daoOrigin: c.dao_origin,
      primalSource: c.primal_source,
      timeCrystal: c.time_crystal,
      karmaShard: c.karma_shard,
      voidEssence: c.void_essence,
      trueSelfMark: c.true_self_mark,
      worldHeart: c.world_heart,
      transcendMark: c.transcend_mark,
      copper: c.copper,
    });
  })
);

export const V13_LEGACY_ASCENSION_CONTRACT = Object.freeze({
  whitelistCount: 10,
  maxSimultaneouslyActiveRights: 5,
  doubleRightsProhibited: true as const,
  fullAscensionGrowthDeferredToImpl4: true as const,
  option4AMainResonanceSlotSeparation: true as const,
  resonanceSlotIds: V13_MAIN_RESONANCE_SLOT_IDS,
  resonanceSlotCosts: V13_A02_MAIN_RESONANCE_SLOT_COSTS,
  tiers: V13_LEGACY_ASCENSION_TIERS_AUTHORITY_02,
  whitelistItems: V13_FROZEN_LEGACY_WHITELIST as readonly V13LegacyAscensionWhitelistItem[],
});

const WHITELIST_ID_SET = new Set(V13_LEGACY_ASCENSION_CONTRACT.whitelistItems.map((i) => i.id));

export function isLegacyAscensionWhitelisted(itemId: string): boolean {
  return WHITELIST_ID_SET.has(itemId);
}

export interface V13LegacyActiveSelectionResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly activeItemIds: readonly string[];
  readonly contribution: V13CombatLegacyAscensionContribution;
}

/**
 * Validates and evaluates the active Legacy Ascension combat rights (max 5 simultaneously).
 * Rejects non-whitelist items, duplicate IDs (dup/transfer exploit), and > 5 active items.
 */
export function evaluateV13LegacyAscensionCombatRights(
  selectedItemIds: readonly string[],
  itemTiers: Readonly<Record<string, V13LegacyAscensionTier>>
): V13LegacyActiveSelectionResult {
  const zero: V13CombatLegacyAscensionContribution = {
    activeCount: 0,
    dmgMultiplier: 1.0,
    mitigationBonusPct: 0,
    counterSpiritBonus: 0,
  };

  if (selectedItemIds.length > V13_LEGACY_ASCENSION_CONTRACT.maxSimultaneouslyActiveRights) {
    return {
      ok: false,
      errorCode: 'ERR_LEGACY_MAX_5_ACTIVE_EXCEEDED',
      activeItemIds: [],
      contribution: zero,
    };
  }

  const seen = new Set<string>();
  for (const id of selectedItemIds) {
    if (!isLegacyAscensionWhitelisted(id)) {
      return {
        ok: false,
        errorCode: 'ERR_LEGACY_NOT_IN_WHITELIST',
        activeItemIds: [],
        contribution: zero,
      };
    }
    if (seen.has(id)) {
      return {
        ok: false,
        errorCode: 'ERR_LEGACY_DUPLICATE_OR_TRANSFER_EXPLOIT',
        activeItemIds: [],
        contribution: zero,
      };
    }
    seen.add(id);
  }

  let dmgAdd = 0;
  let mitigationAdd = 0;
  let spiritBonus = 0;
  const tierPower: Record<V13LegacyAscensionTier, number> = {
    H1: 0.015,
    H2: 0.025,
    H3: 0.038,
    H4: 0.055,
  };

  for (const id of selectedItemIds) {
    const tier = itemTiers[id] ?? 'H1';
    const p = tierPower[tier];
    dmgAdd += p;
    mitigationAdd += p * 0.35;
    if (tier === 'H4') spiritBonus += 1;
  }

  return {
    ok: true,
    activeItemIds: [...selectedItemIds],
    contribution: {
      activeCount: selectedItemIds.length,
      dmgMultiplier: Number((1 + dmgAdd).toFixed(4)),
      mitigationBonusPct: Number(Math.min(0.15, mitigationAdd).toFixed(4)),
      counterSpiritBonus: spiritBonus,
    },
  };
}
