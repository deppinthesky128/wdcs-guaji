import {
  V13_REALM_STAGES,
  type V13PersistenceAdapter,
  type V13RepeatableEventIdentity,
  type Volume13State,
} from '../types';
import { executeV13Transaction } from '../transactions/txEngine';
import { mintV13DomainAuthSeal } from './authorityToken';
import { V13_DAO_EXP_PER_NOMINAL_HOUR, V13_STAGE_CONFIG_MAP, V13_TOTAL_NOMINAL_EXP_HOURS } from './realmConfig';

export type V13DaoExpSourceType =
  | 'ONLINE_IDLE'
  | 'OFFLINE_IDLE'
  | 'MAP_COMBAT_EXPLORE'
  | 'CHAPTER_QUEST_BURST'
  | 'BOSS_FIRST_CLEAR_BURST'
  | 'RECONSTRUCTED_WORLD_OUTPUT';

export interface V13DaoExpGrantRequest {
  amount: bigint | string;
  source: V13DaoExpSourceType;
  txId: string;
  timestamp: number;
  repeatableEvent?: V13RepeatableEventIdentity;
  persistenceAdapter?: V13PersistenceAdapter;
}

export interface V13DaoExpGrantResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
  addedToActivePool: string;
  overflowedToReserve: string;
}

function parseBigIntNonNegative(val: bigint | string): bigint | null {
  try {
    const b = typeof val === 'bigint' ? val : BigInt(val);
    return b >= 0n ? b : null;
  } catch {
    return null;
  }
}

/**
 * Returns the DaoExp required for the next stage breakthrough, or 0n if already at T12.
 */
export function getNextStageDaoExpRequirement(state: Volume13State): bigint {
  const idx = V13_REALM_STAGES.indexOf(state.realmStage);
  if (idx < 0 || idx >= V13_REALM_STAGES.length - 1) {
    return 0n;
  }
  const nextStage = V13_REALM_STAGES[idx + 1];
  return BigInt(V13_STAGE_CONFIG_MAP[nextStage].daoExpRequired);
}

/**
 * WP-04: Exact BigInt DaoExp accumulation with legal overflow reserve.
 * - Zero floating-point precision loss.
 * - Pre-T12 strictly forbids RECONSTRUCTED_WORLD_OUTPUT.
 * - Caps active pool at next stage's requirement and legally routes overflow into daoExpReserve.
 * - Post-T12 accumulates into daoExpReserve without ever auto-breaking into a new realm.
 */
export function grantV13DaoExpAtomic(
  state: Volume13State,
  req: V13DaoExpGrantRequest
): V13DaoExpGrantResult {
  if (!state.unlocked) {
    return {
      ok: false,
      errorCode: 'ERR_V13_NOT_UNLOCKED',
      errorDetail: 'Volume 13 is not unlocked',
      state,
      addedToActivePool: '0',
      overflowedToReserve: '0',
    };
  }

  if (req.source === 'RECONSTRUCTED_WORLD_OUTPUT' && state.realmStage !== 'T12') {
    return {
      ok: false,
      errorCode: 'ERR_V13_WORLD_OUTPUT_FORBIDDEN_PRE_T12',
      errorDetail: 'Reconstructed world DaoExp output is strictly forbidden before T12',
      state,
      addedToActivePool: '0',
      overflowedToReserve: '0',
    };
  }

  const delta = parseBigIntNonNegative(req.amount);
  if (delta === null || delta === 0n) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INVALID_DAO_EXP_AMOUNT',
      errorDetail: `DaoExp grant must be a positive integer BigInt; got ${String(req.amount)}`,
      state,
      addedToActivePool: '0',
      overflowedToReserve: '0',
    };
  }

  const curPool = BigInt(state.daoExp);
  const curReserve = BigInt(state.daoExpReserve);
  const nextCap = getNextStageDaoExpRequirement(state);

  let nextPool = curPool;
  let nextReserve = curReserve;
  let addedPool = 0n;
  let addedReserve = 0n;

  if (state.realmStage === 'T12' || nextCap === 0n) {
    nextReserve = curReserve + delta;
    addedReserve = delta;
  } else if (curPool >= nextCap) {
    nextReserve = curReserve + delta;
    addedReserve = delta;
  } else {
    const room = nextCap - curPool;
    if (delta <= room) {
      nextPool = curPool + delta;
      addedPool = delta;
    } else {
      nextPool = nextCap;
      addedPool = room;
      addedReserve = delta - room;
      nextReserve = curReserve + addedReserve;
    }
  }

  const seal = mintV13DomainAuthSeal('daoExpService', 'V13_DAO_EXP_GRANT', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_DAO_EXP_GRANT:${req.source}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_EXP_SETTLE'],
      repeatableEvent: req.repeatableEvent,
      applyStateMutation: (draft) => {
        draft.daoExp = nextPool.toString();
        draft.daoExpReserve = nextReserve.toString();
      },
    },
    req.persistenceAdapter,
    seal
  );

  if (!txRes.ok) {
    return {
      ok: false,
      errorCode: txRes.errorCode,
      errorDetail: txRes.errorDetail,
      state: txRes.state,
      addedToActivePool: '0',
      overflowedToReserve: '0',
    };
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: txRes.state,
    addedToActivePool: addedPool.toString(),
    overflowedToReserve: addedReserve.toString(),
  };
}

/**
 * Theoretical progression pacing verification against frozen 720h nominal DaoExp scale.
 * Explicitly classified as THEORETICAL_MODEL (actual chapter play-time awaits IMPL-3/4/5).
 */
export function evaluateV13DaoExpPacingModel() {
  const totalNominalExp = BigInt(V13_TOTAL_NOMINAL_EXP_HOURS) * V13_DAO_EXP_PER_NOMINAL_HOUR;
  // Nominal hours divided by effective multiplier * active hours/day (or 24h idle + bursts)
  return {
    evidenceTier: 'THEORETICAL_MODEL' as const,
    nominalHours: V13_TOTAL_NOMINAL_EXP_HOURS,
    totalNominalDaoExp: totalNominalExp.toString(),
    profiles: [
      { profile: 'efficient', effectiveMultiplier: 1.75, targetDaysRange: [15, 20], modeledDays: +(720 / (24 * 1.75)).toFixed(2) },
      { profile: 'normal', effectiveMultiplier: 1.0, targetDaysRange: [25, 35], modeledDays: +(720 / (24 * 1.0)).toFixed(2) },
      { profile: 'casual', effectiveMultiplier: 0.6, targetDaysRange: [40, 60], modeledDays: +(720 / (24 * 0.6)).toFixed(2) },
    ],
  };
}
