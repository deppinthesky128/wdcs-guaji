import type { GameState } from '../../types';
import type { V13Currencies, V13PersistenceAdapter, Volume13State } from '../types';
import { executeV13Transaction } from '../transactions/txEngine';
import { mintV13DomainAuthSeal } from './authorityToken';
import { getNextStageDaoExpRequirement } from './daoExpService';
import { V13_MAIN_OFFLINE_CAP_MS } from './realmConfig';

export const V13_IDLE_SETTLEMENT_SOURCE_KEY = 'v13_idle_settlement' as const;

export interface V13SettlementRequest {
  mode: 'online' | 'offline';
  windowStartMs: number;
  windowEndMs: number;
  /** Authorized base DaoExp rate per hour (exact BigInt) */
  daoExpPerHour: bigint;
  /** Optional authorized repeatable currency rewards per hour (integer) */
  hourlyRewards?: Partial<V13Currencies>;
  /** Strictly forbidden actions in offline mode (explicitly rejected if caller attempts) */
  requestedAutoAction?:
    | 'NONE'
    | 'AUTO_ENTRY'
    | 'AUTO_BREAKTHROUGH'
    | 'AUTO_AUTH_UNIFY_CERT'
    | 'AUTO_T12_UNIFY'
    | 'AUTO_Q11_OR_Q12'
    | 'WORLD_72H_OUTPUT';
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
}

export interface V13SettlementResult {
  ok: boolean;
  skippedInactive: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  effectiveDurationMs: number;
  daoExpGranted: string;
  volume13State: Volume13State | undefined;
}

/**
 * WP-10: Formal online & offline V13 DaoExp + authorized resource settlement.
 * - V13 inactive -> pure no-op (V12 untouched).
 * - Offline mode enforces 24h main idle cap (86,400,000 ms) and strictly forbids
 *   auto-entry, auto-breakthrough, auto-unify-cert, auto-T12, auto-Q11/Q12, or 72h world output.
 * - Uses shared repeatableReplayGuard time_range boundary so online & offline CANNOT
 *   double-settle overlapping intervals and clock rollback is strictly rejected.
 */
export function settleV13OnlineOrOffline(
  hostState: GameState,
  req: V13SettlementRequest
): V13SettlementResult {
  const v13 = hostState.volume13;
  if (!v13 || v13.unlocked !== true) {
    return {
      ok: true,
      skippedInactive: true,
      errorCode: null,
      errorDetail: null,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      volume13State: v13,
    };
  }

  if (req.requestedAutoAction && req.requestedAutoAction !== 'NONE') {
    const code =
      req.requestedAutoAction === 'WORLD_72H_OUTPUT'
        ? 'ERR_V13_WORLD_OUTPUT_NOT_OPEN_IN_IMPL1'
        : 'ERR_V13_OFFLINE_AUTO_PROGRESSION_FORBIDDEN';
    return {
      ok: false,
      skippedInactive: false,
      errorCode: code,
      errorDetail: `Action "${req.requestedAutoAction}" is strictly forbidden in ${req.mode} settlement`,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      volume13State: v13,
    };
  }

  if (
    !Number.isSafeInteger(req.windowStartMs) ||
    !Number.isSafeInteger(req.windowEndMs) ||
    req.windowStartMs < 0 ||
    req.windowEndMs <= req.windowStartMs
  ) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'TX_ERR_REPEATABLE_CLOCK_ROLLBACK',
      errorDetail: `Invalid settlement window [${req.windowStartMs}, ${req.windowEndMs}]`,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      volume13State: v13,
    };
  }

  const rawDurationMs = req.windowEndMs - req.windowStartMs;
  const effectiveDurationMs =
    req.mode === 'offline' ? Math.min(rawDurationMs, V13_MAIN_OFFLINE_CAP_MS) : rawDurationMs;

  // Exact BigInt DaoExp calculation: floor(daoExpPerHour * effectiveDurationMs / 3_600_000)
  const daoExpDelta = (req.daoExpPerHour * BigInt(effectiveDurationMs)) / 3_600_000n;

  const computedRewards: Partial<V13Currencies> = {};
  if (req.hourlyRewards) {
    const fullHours = Math.floor(effectiveDurationMs / 3_600_000);
    for (const [k, rate] of Object.entries(req.hourlyRewards)) {
      if (typeof rate === 'number' && Number.isSafeInteger(rate) && rate > 0 && fullHours > 0) {
        computedRewards[k as keyof V13Currencies] = rate * fullHours;
      }
    }
  }

  const curPool = BigInt(v13.daoExp);
  const curReserve = BigInt(v13.daoExpReserve);
  const nextCap = getNextStageDaoExpRequirement(v13);

  let nextPool = curPool;
  let nextReserve = curReserve;
  if (v13.realmStage === 'T12' || nextCap === 0n || curPool >= nextCap) {
    nextReserve = curReserve + daoExpDelta;
  } else {
    const room = nextCap - curPool;
    if (daoExpDelta <= room) {
      nextPool = curPool + daoExpDelta;
    } else {
      nextPool = nextCap;
      nextReserve = curReserve + (daoExpDelta - room);
    }
  }

  const seal = mintV13DomainAuthSeal('settlementService', `V13_SETTLE_${req.mode.toUpperCase()}`, false);
  const txRes = executeV13Transaction(
    v13,
    {
      txId: req.txId,
      actionType: `V13_SETTLEMENT:${req.mode}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      rewards: computedRewards,
      authorizations: ['GRANT_DAO_EXP_SETTLE'],
      repeatableEvent: {
        eventType: V13_IDLE_SETTLEMENT_SOURCE_KEY,
        cycleKey: `${req.mode}_${req.windowStartMs}_${req.windowEndMs}`,
        repeatable: true,
        mode: 'time_range',
        windowStartMs: req.windowStartMs,
        windowEndMs: req.windowEndMs,
      },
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
      skippedInactive: false,
      errorCode: txRes.errorCode,
      errorDetail: txRes.errorDetail,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      volume13State: txRes.state,
    };
  }

  hostState.volume13 = txRes.state;
  return {
    ok: true,
    skippedInactive: false,
    errorCode: null,
    errorDetail: null,
    effectiveDurationMs,
    daoExpGranted: daoExpDelta.toString(),
    volume13State: txRes.state,
  };
}
