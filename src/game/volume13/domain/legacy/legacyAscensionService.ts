import type { GameState } from '../../../types';
import {
  type Volume13State,
  type V13FormalPaymentLedgerEntry,
  type V13PersistenceAdapter,
  type V13RealmStage,
} from '../../types';
import {
  V13_LEGACY_ASCENSION_CONTRACT,
  isLegacyAscensionWhitelisted,
  evaluateV13LegacyAscensionCombatRights,
  type V13LegacyAscensionTier,
} from '../../combat/legacyAscensionContract';
import {
  V13_MAIN_RESONANCE_SLOT_IDS,
  type V13All9Cost,
  type V13MainResonanceSlotId,
} from '../../economy/authority02FrozenRegistry';
import { executeV13Atomic9ResourcePayment } from '../../economy/atomicPaymentService';

const STAGE_ORDER: readonly V13RealmStage[] = [
  'T00', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12',
];
const TIER_ORDER: readonly V13LegacyAscensionTier[] = ['H1', 'H2', 'H3', 'H4'];

export interface V13LegacyAscensionOpResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly itemId: string;
  readonly newTier?: V13LegacyAscensionTier;
  readonly activeCount: number;
  readonly paidAll9?: V13All9Cost | null;
  readonly hostCopperAfter?: number | null;
  readonly ledgerEntry?: V13FormalPaymentLedgerEntry | null;
  readonly state: Volume13State;
}

/**
 * WP-05 (RISK-02 / Option 4A):
 * Ascend one of the 10 whitelisted legacy items through H1(T01)->H2(T05)->H3(T10)->H4(T12).
 * Exact AUTHORITY-02 uniform base 4-stage total per item: 2200/15/0/0/0/0/0/0/17000.
 * Main resonance slot unlock (RES_SLOT_1..5) is strictly decoupled via `unlockMainResonanceSlot`.
 */
export function ascendLegacyEquipment(
  state: Volume13State,
  itemId: string,
  opts: {
    txId: string;
    timestamp?: number;
    hostState?: GameState;
    persistenceAdapter?: V13PersistenceAdapter;
    saveSlotId?: string;
  }
): V13LegacyAscensionOpResult {
  const activeCount = state.ringPolicyAndLegacyAscension.activeLegacyAscensionIds.length;
  const fail = (errorCode: string): V13LegacyAscensionOpResult => ({
    ok: false,
    errorCode,
    itemId,
    activeCount,
    paidAll9: null,
    hostCopperAfter: opts.hostState ? opts.hostState.copper : null,
    ledgerEntry: null,
    state,
  });

  if (!state.unlocked) return fail('ERR_V13_NOT_UNLOCKED');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return fail('ERR_DUPLICATE_TX_ID');
  if (!isLegacyAscensionWhitelisted(itemId)) return fail('ERR_LEGACY_NOT_IN_WHITELIST');

  const currentTier = state.ringPolicyAndLegacyAscension.ascensionTiers?.[itemId];
  const curIdx = currentTier ? TIER_ORDER.indexOf(currentTier) : -1;
  if (curIdx >= TIER_ORDER.length - 1) return fail('ERR_LEGACY_ALREADY_MAX_H4');

  const nextTier = TIER_ORDER[curIdx + 1];
  const tierSpec = V13_LEGACY_ASCENSION_CONTRACT.tiers.find((t) => t.tier === nextTier)!;
  if (STAGE_ORDER.indexOf(state.realmStage) < STAGE_ORDER.indexOf(tierSpec.unlockStage as V13RealmStage)) {
    return fail(`ERR_LEGACY_STAGE_REQUIRED_${tierSpec.unlockStage}`);
  }

  const ts = opts.timestamp ?? Date.now();
  const payRes = executeV13Atomic9ResourcePayment(state, {
    transactionId: opts.txId,
    actionId: `LEGACY_ASCEND_${itemId}_${nextTier}`,
    productionConfigId: `LEGACY_ITEM:${itemId}:${nextTier}`,
    fromLevel: currentTier ?? 'H0',
    targetLevel: nextTier,
    timestampMs: ts,
    callChain: 'legacyAscensionService.ascendLegacyEquipment',
    saveSlotId: opts.saveSlotId,
    reserveCategory: 'LEGACY_ASCENSION',
    hostState: opts.hostState,
    persistenceAdapter: opts.persistenceAdapter,
    applyGrowthMutation: (draft) => {
      draft.ringPolicyAndLegacyAscension.ascendedLegacyIds = Array.from(
        new Set([...draft.ringPolicyAndLegacyAscension.ascendedLegacyIds, itemId])
      );
      draft.ringPolicyAndLegacyAscension.ascensionTiers = {
        ...(draft.ringPolicyAndLegacyAscension.ascensionTiers ?? {}),
        [itemId]: nextTier,
      };
    },
  });

  if (!payRes.ok) {
    const mappedErr =
      payRes.errorCode === 'TX_ERR_INSUFFICIENT_CURRENCY'
        ? 'ERR_INSUFFICIENT_LEGACY_ASCENSION_CURRENCY'
        : payRes.errorCode ?? 'ERR_LEGACY_ASCENSION_FAILED';
    return fail(mappedErr);
  }

  return {
    ok: true,
    itemId,
    newTier: nextTier,
    activeCount,
    paidAll9: payRes.costAll9,
    hostCopperAfter: payRes.hostCopperAfter,
    ledgerEntry: payRes.ledgerEntry,
    state: payRes.state,
  };
}

export interface V13ResonanceSlotUnlockResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly slotId: string;
  readonly unlockedSlotIds: readonly string[];
  readonly paidAll9: V13All9Cost | null;
  readonly hostCopperAfter: number | null;
  readonly ledgerEntry: V13FormalPaymentLedgerEntry | null;
  readonly state: Volume13State;
}

/**
 * WP-05 (Option 4A): Permanently unlock one of the 5 main resonance slots (`RES_SLOT_1`..`RES_SLOT_5`).
 * Exact AUTHORITY-02 cost per slot: 0/3/0/0/0/0/1/0/1000. Strictly rejects 6th slot or duplicate unlock.
 */
export function unlockMainResonanceSlot(
  state: Volume13State,
  slotId: string,
  opts: {
    txId: string;
    timestamp?: number;
    hostState?: GameState;
    persistenceAdapter?: V13PersistenceAdapter;
    saveSlotId?: string;
  }
): V13ResonanceSlotUnlockResult {
  const curSlots = state.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds ?? [];
  const fail = (errorCode: string): V13ResonanceSlotUnlockResult => ({
    ok: false,
    errorCode,
    slotId,
    unlockedSlotIds: curSlots,
    paidAll9: null,
    hostCopperAfter: opts.hostState ? opts.hostState.copper : null,
    ledgerEntry: null,
    state,
  });

  if (!state.unlocked) return fail('ERR_V13_NOT_UNLOCKED');
  if (!V13_MAIN_RESONANCE_SLOT_IDS.includes(slotId as V13MainResonanceSlotId)) {
    return fail('ERR_RESONANCE_SLOT_INVALID_OR_EXCEEDS_5');
  }
  const typedSlotId = slotId as V13MainResonanceSlotId;
  if (curSlots.includes(typedSlotId)) {
    return fail('ERR_RESONANCE_SLOT_ALREADY_UNLOCKED');
  }
  if (curSlots.length >= V13_LEGACY_ASCENSION_CONTRACT.maxSimultaneouslyActiveRights) {
    return fail('ERR_RESONANCE_SLOT_MAX_5_REACHED');
  }

  const ts = opts.timestamp ?? Date.now();
  const payRes = executeV13Atomic9ResourcePayment(state, {
    transactionId: opts.txId,
    actionId: `UNLOCK_MAIN_RESONANCE_SLOT_${typedSlotId}`,
    productionConfigId: `RES_SLOT:${typedSlotId}`,
    fromLevel: 0,
    targetLevel: 1,
    timestampMs: ts,
    callChain: 'legacyAscensionService.unlockMainResonanceSlot',
    saveSlotId: opts.saveSlotId,
    reserveCategory: 'LEGACY_ASCENSION',
    hostState: opts.hostState,
    persistenceAdapter: opts.persistenceAdapter,
    applyGrowthMutation: (draft) => {
      const prev = draft.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds ?? [];
      draft.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds = [...prev, typedSlotId];
      if (!draft.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments) {
        draft.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments = {};
      }
      draft.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments[typedSlotId] = null;
    },
  });

  if (!payRes.ok) {
    return fail(payRes.errorCode ?? 'ERR_RESONANCE_SLOT_UNLOCK_FAILED');
  }

  return {
    ok: true,
    slotId,
    unlockedSlotIds: payRes.state.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds ?? [],
    paidAll9: payRes.costAll9,
    hostCopperAfter: payRes.hostCopperAfter,
    ledgerEntry: payRes.ledgerEntry,
    state: payRes.state,
  };
}

export interface V13ResonanceSlotAssignResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly slotId: string;
  readonly itemId: string | null;
  readonly activeLegacyAscensionIds: readonly string[];
  readonly state: Volume13State;
}

/**
 * WP-05 (Option 4A): Freely assign or clear an ascended legacy item in an unlocked main resonance slot.
 * Zero resource cost, zero refund, zero duplicate item across slots, strictly <= 5 active simultaneously.
 */
export function assignLegacyEquipmentToResonanceSlot(
  state: Volume13State,
  slotId: string,
  itemId: string | null
): V13ResonanceSlotAssignResult {
  const curActive = state.ringPolicyAndLegacyAscension.activeLegacyAscensionIds;
  const fail = (errorCode: string): V13ResonanceSlotAssignResult => ({
    ok: false,
    errorCode,
    slotId,
    itemId,
    activeLegacyAscensionIds: curActive,
    state,
  });

  if (!state.unlocked) return fail('ERR_V13_NOT_UNLOCKED');
  if (!V13_MAIN_RESONANCE_SLOT_IDS.includes(slotId as V13MainResonanceSlotId)) {
    return fail('ERR_RESONANCE_SLOT_INVALID_OR_EXCEEDS_5');
  }
  const typedSlotId = slotId as V13MainResonanceSlotId;
  const unlockedSlots = state.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds ?? [];
  if (!unlockedSlots.includes(typedSlotId)) {
    return fail('ERR_RESONANCE_SLOT_NOT_UNLOCKED');
  }

  const prevAssignments = { ...(state.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments ?? {}) };

  if (itemId !== null) {
    if (!isLegacyAscensionWhitelisted(itemId)) return fail('ERR_LEGACY_NOT_IN_WHITELIST');
    if (!state.ringPolicyAndLegacyAscension.ascendedLegacyIds.includes(itemId)) {
      return fail('ERR_LEGACY_NOT_ASCENDED');
    }
    for (const [otherSlot, assigned] of Object.entries(prevAssignments)) {
      if (otherSlot !== typedSlotId && assigned === itemId) {
        return fail('ERR_LEGACY_ITEM_ALREADY_ASSIGNED_TO_ANOTHER_SLOT');
      }
    }
  }

  prevAssignments[typedSlotId] = itemId;
  const nextActive: string[] = [];
  for (const sid of V13_MAIN_RESONANCE_SLOT_IDS) {
    const assigned = prevAssignments[sid];
    if (assigned && unlockedSlots.includes(sid)) {
      nextActive.push(assigned);
    }
  }

  const check = evaluateV13LegacyAscensionCombatRights(
    nextActive,
    state.ringPolicyAndLegacyAscension.ascensionTiers ?? {}
  );
  if (!check.ok) {
    return fail(check.errorCode ?? 'ERR_LEGACY_ACTIVATION_REJECTED');
  }

  const nextState: Volume13State = {
    ...state,
    stateRevision: state.stateRevision + 1,
    ringPolicyAndLegacyAscension: {
      ...state.ringPolicyAndLegacyAscension,
      mainResonanceSlotAssignments: prevAssignments,
      activeLegacyAscensionIds: nextActive,
    },
  };
  return {
    ok: true,
    slotId,
    itemId,
    activeLegacyAscensionIds: nextActive,
    state: nextState,
  };
}

/**
 * WP-09: Activate, deactivate, unequip, or legally transfer a legacy ascended equipment.
 * Enforces max 5 simultaneously active items, unique identity, zero unequip stat leak, and zero duplicate transfer.
 */
export function setLegacyEquipmentActive(
  state: Volume13State,
  itemId: string,
  activate: boolean
): V13LegacyAscensionOpResult {
  const curActive = state.ringPolicyAndLegacyAscension.activeLegacyAscensionIds;
  const fail = (errorCode: string): V13LegacyAscensionOpResult => ({
    ok: false,
    errorCode,
    itemId,
    activeCount: curActive.length,
    state,
  });

  if (!isLegacyAscensionWhitelisted(itemId)) return fail('ERR_LEGACY_NOT_IN_WHITELIST');
  if (!state.ringPolicyAndLegacyAscension.ascendedLegacyIds.includes(itemId)) {
    return fail('ERR_LEGACY_NOT_ASCENDED');
  }

  if (!activate) {
    const nextActive = curActive.filter((x) => x !== itemId);
    const nextState: Volume13State = {
      ...state,
      stateRevision: state.stateRevision + 1,
      ringPolicyAndLegacyAscension: {
        ...state.ringPolicyAndLegacyAscension,
        activeLegacyAscensionIds: nextActive,
      },
    };
    return { ok: true, itemId, activeCount: nextActive.length, state: nextState };
  }

  if (curActive.includes(itemId)) {
    return fail('ERR_LEGACY_ALREADY_ACTIVE');
  }
  if (curActive.length >= V13_LEGACY_ASCENSION_CONTRACT.maxSimultaneouslyActiveRights) {
    return fail('ERR_LEGACY_MAX_5_ACTIVE_EXCEEDED');
  }

  const nextActive = [...curActive, itemId];
  const check = evaluateV13LegacyAscensionCombatRights(
    nextActive,
    state.ringPolicyAndLegacyAscension.ascensionTiers ?? {}
  );
  if (!check.ok) {
    return fail(check.errorCode ?? 'ERR_LEGACY_ACTIVATION_REJECTED');
  }

  const nextState: Volume13State = {
    ...state,
    stateRevision: state.stateRevision + 1,
    ringPolicyAndLegacyAscension: {
      ...state.ringPolicyAndLegacyAscension,
      activeLegacyAscensionIds: nextActive,
    },
  };
  return { ok: true, itemId, activeCount: nextActive.length, state: nextState };
}

export function transferLegacyAscensionSameSlot(
  state: Volume13State,
  fromItemId: string,
  toTargetSlotKey: string
): V13LegacyAscensionOpResult {
  const activeCount = state.ringPolicyAndLegacyAscension.activeLegacyAscensionIds.length;
  const fail = (errorCode: string): V13LegacyAscensionOpResult => ({
    ok: false,
    errorCode,
    itemId: fromItemId,
    activeCount,
    state,
  });

  if (!isLegacyAscensionWhitelisted(fromItemId)) return fail('ERR_LEGACY_NOT_IN_WHITELIST');
  const itemSpec = V13_LEGACY_ASCENSION_CONTRACT.whitelistItems.find((w) => w.id === fromItemId)!;
  if (!state.ringPolicyAndLegacyAscension.ascendedLegacyIds.includes(fromItemId)) {
    return fail('ERR_LEGACY_NOT_ASCENDED');
  }
  if (!toTargetSlotKey.startsWith(itemSpec.slot)) {
    return fail('ERR_LEGACY_TRANSFER_SLOT_MISMATCH');
  }

  // Unique identity preserved: no currency refund, no duplication, only slot binding moves
  const nextState: Volume13State = {
    ...state,
    stateRevision: state.stateRevision + 1,
    ringPolicyAndLegacyAscension: {
      ...state.ringPolicyAndLegacyAscension,
      transferredSlotMap: {
        ...(state.ringPolicyAndLegacyAscension.transferredSlotMap ?? {}),
        [fromItemId]: toTargetSlotKey,
      },
    },
  };
  return { ok: true, itemId: fromItemId, activeCount, state: nextState };
}
