import { V13_HOST_EQUIPMENT_SLOT_IDS, V13HostEquipmentSlotId } from '../types';
/**
 * Stage XIII-IMPL-3 WP-13: 72-Equipment Runtime Service & Dual-Ring Primary Resonance.
 * - 72 equipments: E1(12), E2(18), E3(18), E4(15), E5(9).
 * - 19 host equipment slots, 6 ring slots, 8 V13 rings.
 * - Dual-Ring Rule: ALL 6 equipped rings contribute 100% of base stats;
 *   AT MOST 2 V13 rings may activate their special primary resonance (specialAffixPct).
 * - E072: actualCraftOriginCost = 0 (valuation = 1180), actualPaid = 0.
 */

import {
  V13_FROZEN_EQUIPMENTS,
  type V13FrozenEquipmentSpec,
} from './data/frozenCombatData';
import type { Volume13State } from '../types';
import type { V13CombatEquipmentContribution } from './types';

export const V13_EQUIPMENT_CONSTANTS = Object.freeze({
  TOTAL_EQUIPMENTS: 72,
  HOST_SLOTS: 19,
  HOST_RING_SLOTS: 6,
  V13_RING_COUNT: 8,
  MAX_SPECIAL_PRIMARY_RING_RESONANCES: 2,
  E072_ID: 'E072',
  E072_ACTUAL_PAID_ORIGIN: 0,
});

export const V13_EQUIPMENT_MAP: Readonly<Record<string, V13FrozenEquipmentSpec>> = Object.freeze(
  Object.fromEntries(V13_FROZEN_EQUIPMENTS.map((e) => [e.id, e]))
);

export function getV13EquipmentTierDistribution() {
  const dist: Record<'E1' | 'E2' | 'E3' | 'E4' | 'E5', number> = { E1: 0, E2: 0, E3: 0, E4: 0, E5: 0 };
  let ringCount = 0;
  for (const e of V13_FROZEN_EQUIPMENTS) {
    dist[e.tier]++;
    if (e.isV13Ring) ringCount++;
  }
  return {
    total: V13_FROZEN_EQUIPMENTS.length,
    ringCount,
    ...dist,
  };
}

export interface V13EquipmentLoadoutAudit {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly equippedIds: readonly string[];
  readonly equippedRingIds: readonly string[];
  readonly baseStatsCountedRingIds: readonly string[];
  readonly activeSpecialResonanceRingIds: readonly string[];
  readonly suppressedSpecialResonanceRingIds: readonly string[];
  readonly contribution: V13CombatEquipmentContribution;
}

/**
 * Evaluates a 19-slot equipment loadout (including up to 6 rings).
 * - Rejects > 19 total items, > 6 rings, or duplicate uniqueEffectId rings.
 * - Counts base stats (baseAtkPct) for ALL equipped rings (up to 6).
 * - Activates specialAffixPct on AT MOST 2 rings (designatedPrimaryRingIds or first 2 V13 rings).
 */
export function evaluateV13EquipmentLoadout(
  equippedIds: readonly string[],
  designatedPrimaryRingIds: readonly string[] = []
): V13EquipmentLoadoutAudit {
  const empty: V13CombatEquipmentContribution = {
    atkMultiplier: 1,
    hpMultiplier: 1,
    defMultiplier: 1,
    critDmgBonus: 0,
    dmgBonusPct: 0,
    dmgReductionPct: 0,
    activeRingCount: 0,
    activeRingSpecialResonanceCount: 0,
    setBonusesActive: [],
  };

  if (equippedIds.length > V13_EQUIPMENT_CONSTANTS.HOST_SLOTS) {
    return {
      ok: false,
      errorCode: 'ERR_EQUIP_EXCEEDS_19_SLOTS',
      equippedIds,
      equippedRingIds: [],
      baseStatsCountedRingIds: [],
      activeSpecialResonanceRingIds: [],
      suppressedSpecialResonanceRingIds: [],
      contribution: empty,
    };
  }

  const items: V13FrozenEquipmentSpec[] = [];
  for (const id of equippedIds) {
    const spec = V13_EQUIPMENT_MAP[id];
    if (!spec) {
      return {
        ok: false,
        errorCode: 'ERR_EQUIP_NOT_FOUND',
        equippedIds,
        equippedRingIds: [],
        baseStatsCountedRingIds: [],
        activeSpecialResonanceRingIds: [],
        suppressedSpecialResonanceRingIds: [],
        contribution: empty,
      };
    }
    items.push(spec);
  }

  const rings = items.filter((i) => i.isV13Ring || i.slot === 'ring');
  if (rings.length > V13_EQUIPMENT_CONSTANTS.HOST_RING_SLOTS) {
    return {
      ok: false,
      errorCode: 'ERR_EQUIP_EXCEEDS_6_RINGS',
      equippedIds,
      equippedRingIds: rings.map((r) => r.id),
      baseStatsCountedRingIds: [],
      activeSpecialResonanceRingIds: [],
      suppressedSpecialResonanceRingIds: [],
      contribution: empty,
    };
  }

  // Reject duplicate uniqueEffectId across equipped items
  const seenUnique = new Set<string>();
  for (const it of items) {
    if (seenUnique.has(it.uniqueEffectId)) {
      return {
        ok: false,
        errorCode: 'ERR_EQUIP_DUPLICATE_UNIQUE_EFFECT',
        equippedIds,
        equippedRingIds: rings.map((r) => r.id),
        baseStatsCountedRingIds: [],
        activeSpecialResonanceRingIds: [],
        suppressedSpecialResonanceRingIds: [],
        contribution: empty,
      };
    }
    seenUnique.add(it.uniqueEffectId);
  }

  // Determine at most 2 active special resonance rings
  const ringIdSet = new Set(rings.map((r) => r.id));
  const chosenSpecial: string[] = [];
  for (const rid of designatedPrimaryRingIds) {
    if (
      ringIdSet.has(rid) &&
      !chosenSpecial.includes(rid) &&
      chosenSpecial.length < V13_EQUIPMENT_CONSTANTS.MAX_SPECIAL_PRIMARY_RING_RESONANCES
    ) {
      chosenSpecial.push(rid);
    }
  }
  for (const r of rings) {
    if (
      !chosenSpecial.includes(r.id) &&
      chosenSpecial.length < V13_EQUIPMENT_CONSTANTS.MAX_SPECIAL_PRIMARY_RING_RESONANCES
    ) {
      chosenSpecial.push(r.id);
    }
  }

  const chosenSpecialSet = new Set(chosenSpecial);
  const suppressedRings = rings.filter((r) => !chosenSpecialSet.has(r.id)).map((r) => r.id);

  let baseAtkAdd = 0;
  let specialDmgAdd = 0;
  let defAdd = 0;
  let hpAdd = 0;
  const tierCounts: Record<string, number> = {};

  for (const it of items) {
    tierCounts[it.tier] = (tierCounts[it.tier] ?? 0) + 1;
    // ALL equipped items (including all 6 rings) contribute 100% base stats
    baseAtkAdd += it.baseAtkPct;
    defAdd += it.baseAtkPct * 0.75;
    hpAdd += it.baseAtkPct * 0.85;

    if (it.isV13Ring || it.slot === 'ring') {
      // ONLY the <= 2 active primary resonance rings activate specialAffixPct
      if (chosenSpecialSet.has(it.id)) {
        specialDmgAdd += it.specialAffixPct;
      }
    } else {
      specialDmgAdd += it.specialAffixPct;
    }
  }

  const setBonusesActive: string[] = [];
  for (const [tier, cnt] of Object.entries(tierCounts)) {
    if (cnt >= 4) {
      setBonusesActive.push(`${tier}_4PC`);
      specialDmgAdd += 0.06;
    }
  }

  return {
    ok: true,
    equippedIds,
    equippedRingIds: rings.map((r) => r.id),
    baseStatsCountedRingIds: rings.map((r) => r.id),
    activeSpecialResonanceRingIds: chosenSpecial,
    suppressedSpecialResonanceRingIds: suppressedRings,
    contribution: {
      atkMultiplier: Number((1 + baseAtkAdd).toFixed(4)),
      hpMultiplier: Number((1 + hpAdd).toFixed(4)),
      defMultiplier: Number((1 + defAdd).toFixed(4)),
      critDmgBonus: Number((specialDmgAdd * 0.25).toFixed(4)),
      dmgBonusPct: Number(specialDmgAdd.toFixed(4)),
      dmgReductionPct: Number(Math.min(0.25, defAdd * 0.12).toFixed(4)),
      activeRingCount: rings.length,
      activeRingSpecialResonanceCount: chosenSpecial.length,
      setBonusesActive,
    },
  };
}

export interface V13CraftEquipmentResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly equipmentId: string;
  readonly actualPaidDaoOrigin: number;
  readonly valuationDaoOrigin: number;
  readonly state: Volume13State;
}

/**
 * Crafts/obtains a V13 equipment item. Strictly honors E072 actualCraftOriginCost = 0.
 */
export function craftV13Equipment(
  state: Volume13State,
  equipmentId: string
): V13CraftEquipmentResult {
  const spec = V13_EQUIPMENT_MAP[equipmentId];
  if (!spec) {
    return {
      ok: false,
      errorCode: 'ERR_EQUIP_NOT_FOUND',
      equipmentId,
      actualPaidDaoOrigin: 0,
      valuationDaoOrigin: 0,
      state,
    };
  }
  const actualPaid = spec.actualCraftOriginCost;
  if (state.currencies.dao_origin < actualPaid) {
    return {
      ok: false,
      errorCode: 'ERR_INSUFFICIENT_DAO_ORIGIN',
      equipmentId,
      actualPaidDaoOrigin: 0,
      valuationDaoOrigin: spec.valuationOriginCost,
      state,
    };
  }
  const nextState: Volume13State = {
    ...state,
    currencies: {
      ...state.currencies,
      dao_origin: state.currencies.dao_origin - actualPaid,
    },
  };
  return {
    ok: true,
    equipmentId,
    actualPaidDaoOrigin: actualPaid,
    valuationDaoOrigin: spec.valuationOriginCost,
    state: nextState,
  };
}

export const V13_HOST_19_SLOT_IDS = V13_HOST_EQUIPMENT_SLOT_IDS;

export const V13_HOST_RING_SLOT_IDS: readonly V13HostEquipmentSlotId[] = Object.freeze([
  'ring1',
  'ring2',
  'ring3',
  'ring4',
  'ring5',
  'ring6',
]);

/**
 * Maps a V13 equipment slot category to the exact host 19-slot EquipmentSlot IDs
 * defined in src/game/types.ts.
 */
export function mapV13SlotToHostEquipmentSlots(v13Slot: string): readonly V13HostEquipmentSlotId[] {
  const s = v13Slot.toLowerCase();
  if (s === 'ring' || s.startsWith('ring')) return V13_HOST_RING_SLOT_IDS;
  if (s === 'weapon') return ['weapon'];
  if (s === 'helmet' || s === 'head') return ['helmet'];
  if (s === 'necklace' || s === 'amulet') return ['necklace'];
  if (s === 'earring') return ['earring'];
  if (s === 'eyewear') return ['eyewear'];
  if (s === 'medal' || s === 'token' || s === 'artifact' || s === 'charm') return ['medal'];
  if (s === 'belt' || s === 'waist') return ['belt'];
  if (s === 'top' || s === 'armor' || s === 'chest' || s === 'robe') return ['top'];
  if (s === 'bottom' || s === 'legs' || s === 'pants') return ['bottom'];
  if (s === 'shoes' || s === 'boots' || s === 'feet') return ['shoes'];
  if (s === 'gloves' || s === 'hands' || s === 'bracer') return ['gloves'];
  if (s === 'cloak' || s === 'back' || s === 'mantle') return ['cloak'];
  if (s === 'shoulder' || s === 'pauldron') return ['shoulder'];
  return ['medal'];
}
