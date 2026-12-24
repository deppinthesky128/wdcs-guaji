import {
  V13_TX_REPLAY_LOG_LIMIT,
  type Volume13State,
  type V13RealmStage,
} from '../../types';
import {
  V13_LEGACY_ASCENSION_CONTRACT,
  isLegacyAscensionWhitelisted,
  evaluateV13LegacyAscensionCombatRights,
  type V13LegacyAscensionTier,
} from '../../combat/legacyAscensionContract';
import { evaluateOriginReconstructionReserve } from '../worldReconstruction/originReserveService';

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
  readonly state: Volume13State;
}

/**
 * WP-08: Ascend one of the 10 whitelisted legacy items through H1(T01)->H2(T05)->H3(T10)->H4(T12).
 * Exact frozen 4-stage total cost per item: primal_source 148, dao_origin 2200, void_essence 140, world_heart 4, transcend_mark 4.
 * All 10 items may be ascended for collection; at most 5 may be active simultaneously.
 */
export function ascendLegacyEquipment(
  state: Volume13State,
  itemId: string,
  opts: { txId: string; timestamp?: number }
): V13LegacyAscensionOpResult {
  const activeCount = state.ringPolicyAndLegacyAscension.activeLegacyAscensionIds.length;
  const fail = (errorCode: string): V13LegacyAscensionOpResult => ({
    ok: false,
    errorCode,
    itemId,
    activeCount,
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

  if (
    state.currencies.primal_source < tierSpec.primalSource ||
    state.currencies.dao_origin < tierSpec.daoOrigin ||
    state.currencies.void_essence < tierSpec.voidEssence ||
    state.currencies.world_heart < tierSpec.worldHeart ||
    state.currencies.transcend_mark < tierSpec.transcendMark
  ) {
    return fail('ERR_INSUFFICIENT_LEGACY_ASCENSION_CURRENCY');
  }

  const reserveEval = evaluateOriginReconstructionReserve(
    state,
    { world_heart: tierSpec.worldHeart, transcend_mark: tierSpec.transcendMark },
    { category: 'LEGACY_ASCENSION', actionType: `LEGACY_ASCEND_${itemId}_${nextTier}` }
  );
  if (!reserveEval.allowed) {
    return fail(reserveEval.errorCode!);
  }

  const ts = opts.timestamp ?? Date.now();
  const nextAscendedIds = Array.from(new Set([...state.ringPolicyAndLegacyAscension.ascendedLegacyIds, itemId]));
  const nextState: Volume13State = {
    ...state,
    stateRevision: state.stateRevision + 1,
    currencies: {
      ...state.currencies,
      primal_source: state.currencies.primal_source - tierSpec.primalSource,
      dao_origin: state.currencies.dao_origin - tierSpec.daoOrigin,
      void_essence: state.currencies.void_essence - tierSpec.voidEssence,
      world_heart: state.currencies.world_heart - tierSpec.worldHeart,
      transcend_mark: state.currencies.transcend_mark - tierSpec.transcendMark,
    },
    ringPolicyAndLegacyAscension: {
      ...state.ringPolicyAndLegacyAscension,
      ascendedLegacyIds: nextAscendedIds,
      ascensionTiers: {
        ...(state.ringPolicyAndLegacyAscension.ascensionTiers ?? {}),
        [itemId]: nextTier,
      },
    },
    txReplayLog: [
      ...state.txReplayLog,
      { txId: opts.txId, actionType: `LEGACY_ASCEND_${itemId}_${nextTier}`, timestamp: ts, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  return { ok: true, itemId, newTier: nextTier, activeCount, state: nextState };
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
