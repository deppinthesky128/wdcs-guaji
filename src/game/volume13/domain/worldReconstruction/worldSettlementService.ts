import {
  V13_TX_REPLAY_LOG_LIMIT,
  type Volume13State,
  type V13Currencies,
  type V13PerWorldSettlementCursor,
  type V13WorldEvolutionLevel,
} from '../../types';
import {
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_WL_OUTPUT_MULTIPLIERS,
  V13_WORLD_OFFLINE_CAP_HOURS,
  V13_ORDINARY_OFFLINE_CAP_HOURS,
  isOfficialWorldId,
  type V13WorldId,
} from './worldRegistry';

const MS_PER_HOUR = 3_600_000;
const MS_PER_DAY = 86_400_000;

export type V13WorldSettlementPersistenceOutcome =
  | { readonly status: 'COMMITTED' }
  | { readonly status: 'PRE_PERSIST_FAILED'; readonly reason: string }
  | { readonly status: 'MID_PERSIST_FAILED'; readonly reason: string }
  | { readonly status: 'COMMIT_UNKNOWN'; readonly reason: string };

export interface V13WorldSettlementPersistenceAdapter {
  persist(nextState: Volume13State, txId: string): V13WorldSettlementPersistenceOutcome;
}

export interface V13WorldSettlementResult {
  readonly ok: boolean;
  readonly status: 'COMMITTED' | 'REJECTED' | 'ROLLED_BACK' | 'COMMIT_UNKNOWN';
  readonly errorCode?: string;
  readonly settledWorldIds: readonly string[];
  readonly elapsedHoursAppliedByWorld: Readonly<Record<string, number>>;
  readonly mintedByCurrency: Readonly<Partial<V13Currencies>>;
  readonly ordinaryOfflineCapHoursUnchanged: 24;
  readonly worldWarehouseCapHours: 72;
  readonly state: Volume13State;
}

/**
 * WP-16: Independent 72-hour World Offline Yield Settlement.
 * - Strictly separate from 24h ordinary offline settlement.
 * - Per-world independent cursor & exact millisecond remainder conservation (never loses fractional yield across segmented settlements).
 * - Clock rollback protection, bounded 72h warehouse cap, zero retroactive yield before activation or after deactivation.
 * - Supports persistence fault injection (PRE/MID/COMMIT_UNKNOWN).
 */
export function settlePassiveReconstructedWorlds(
  state: Volume13State,
  nowMs: number,
  opts: {
    txId: string;
    worldIds?: readonly V13WorldId[];
    claimToInventory?: boolean;
    persistenceAdapter?: V13WorldSettlementPersistenceAdapter;
  }
): V13WorldSettlementResult {
  const claimToInventory = opts.claimToInventory !== false;
  const reject = (
    errorCode: string,
    status: 'REJECTED' | 'ROLLED_BACK' | 'COMMIT_UNKNOWN' = 'REJECTED',
    outState: Volume13State = state
  ): V13WorldSettlementResult => ({
    ok: false,
    status,
    errorCode,
    settledWorldIds: [],
    elapsedHoursAppliedByWorld: {},
    mintedByCurrency: {},
    ordinaryOfflineCapHoursUnchanged: V13_ORDINARY_OFFLINE_CAP_HOURS,
    worldWarehouseCapHours: V13_WORLD_OFFLINE_CAP_HOURS,
    state: outState,
  });

  if (!state.unlocked) return reject('ERR_V13_NOT_UNLOCKED');
  if (!Number.isFinite(nowMs) || nowMs < 0) return reject('ERR_INVALID_TIMESTAMP');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return reject('ERR_DUPLICATE_TX_ID');

  const passiveIds = state.reconstructedWorlds.passiveWorldIds ?? [];
  const targetIds = (opts.worldIds ?? passiveIds).filter(
    (id): id is V13WorldId => isOfficialWorldId(id) && passiveIds.includes(id)
  );

  const prevCursors = state.reconstructedWorlds.worldCursors ?? {};
  const nextCursors: Record<string, V13PerWorldSettlementCursor> = { ...prevCursors };
  const elapsedHoursAppliedByWorld: Record<string, number> = {};
  const totalMinted: Partial<V13Currencies> = {};
  const nextCurrencies: V13Currencies = { ...state.currencies };

  for (const wid of targetIds) {
    const worldState = state.reconstructedWorlds.worlds[wid];
    if (!worldState || worldState.completionStage !== 'WS5' || worldState.worldEvolutionLevel < 1) {
      continue;
    }
    const def = V13_SIX_RECONSTRUCTED_WORLDS.find((w) => w.worldId === wid)!;
    const wl = worldState.worldEvolutionLevel as V13WorldEvolutionLevel;
    const mult = V13_WL_OUTPUT_MULTIPLIERS[wl] ?? 1.0;

    const cursor: V13PerWorldSettlementCursor = prevCursors[wid] ?? {
      lastSettledAt: nowMs,
      accumulatedHours: 0,
      remainderMs: 0,
      warehousePending: {},
    };

    // Clock rollback protection
    if (nowMs < cursor.lastSettledAt) {
      return reject('ERR_CLOCK_ROLLBACK_DETECTED');
    }

    const rawDeltaMs = nowMs - cursor.lastSettledAt;
    const remainingCapHours = Math.max(0, V13_WORLD_OFFLINE_CAP_HOURS - cursor.accumulatedHours);
    const maxDeltaMs = Math.floor(remainingCapHours * MS_PER_HOUR);
    const appliedMs = Math.min(rawDeltaMs, maxDeltaMs);
    const appliedHours = Number((appliedMs / MS_PER_HOUR).toFixed(6));
    elapsedHoursAppliedByWorld[wid] = appliedHours;

    // WP-00-B (D23) Exact per-currency conservation:
    // Each currency tracks its own remainderMsByCurrency[ckey] so multi-currency worlds
    // (RW03, RW04, RW06) never drop slow-currency fractional time when a fast currency mints.
    const nextPending: Partial<V13Currencies> = { ...cursor.warehousePending };
    const prevRemMap: Partial<Record<keyof V13Currencies, number>> = cursor.remainderMsByCurrency ?? {};
    const nextRemMap: Partial<Record<keyof V13Currencies, number>> = {};
    let maxRemainderMs = 0;

    const entries = Object.entries(def.baseDailyYield) as Array<[keyof V13Currencies, number]>;
    for (const [ckey, dailyAmt] of entries) {
      if (!dailyAmt || dailyAmt <= 0) continue;
      const prevCurrencyRem = prevRemMap[ckey] !== undefined ? Number(prevRemMap[ckey]) : cursor.remainderMs;
      const currencyTotalMs = prevCurrencyRem + appliedMs;
      const scaledRate = Math.round(dailyAmt * Math.round(mult * 100));
      const denom = MS_PER_DAY * 100;
      const wholeUnits = Math.floor((currencyTotalMs * scaledRate) / denom);
      // Exact rational remainder in ms: (currencyTotalMs * scaledRate - wholeUnits * denom) / scaledRate
      const remNumerator = currencyTotalMs * scaledRate - wholeUnits * denom;
      const currencyNextRemMs = remNumerator / scaledRate;
      nextRemMap[ckey] = currencyNextRemMs;
      if (currencyNextRemMs > maxRemainderMs) maxRemainderMs = currencyNextRemMs;

      if (wholeUnits > 0) {
        if (claimToInventory) {
          nextCurrencies[ckey] = (nextCurrencies[ckey] ?? 0) + wholeUnits;
          totalMinted[ckey] = (totalMinted[ckey] ?? 0) + wholeUnits;
        } else {
          nextPending[ckey] = (nextPending[ckey] ?? 0) + wholeUnits;
        }
      }
    }

    const nextRemainderMs = Math.max(0, maxRemainderMs);
    const nextAccumHours = claimToInventory
      ? 0
      : Math.min(V13_WORLD_OFFLINE_CAP_HOURS, Number((cursor.accumulatedHours + appliedHours).toFixed(6)));

    nextCursors[wid] = {
      lastSettledAt: nowMs,
      accumulatedHours: nextAccumHours,
      remainderMs: nextRemainderMs,
      remainderMsByCurrency: nextRemMap,
      warehousePending: claimToInventory ? {} : nextPending,
    };

    // If claiming pending warehouse balance too
    if (claimToInventory) {
      for (const [ckey, amt] of Object.entries(cursor.warehousePending) as Array<[keyof V13Currencies, number]>) {
        if (amt && amt > 0) {
          nextCurrencies[ckey] = (nextCurrencies[ckey] ?? 0) + amt;
          totalMinted[ckey] = (totalMinted[ckey] ?? 0) + amt;
        }
      }
    }
  }

  const candidateState: Volume13State = {
    ...state,
    stateRevision: state.stateRevision + 1,
    currencies: nextCurrencies,
    reconstructedWorlds: {
      ...state.reconstructedWorlds,
      worldCursors: nextCursors,
      worldSettlementState: {
        ...state.reconstructedWorlds.worldSettlementState,
        warehouseCapHours: V13_WORLD_OFFLINE_CAP_HOURS,
        lastSettledAt: nowMs,
      },
    },
    txReplayLog: [
      ...state.txReplayLog,
      { txId: opts.txId, actionType: 'WORLD_PASSIVE_SETTLE_72H', timestamp: nowMs, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  if (opts.persistenceAdapter) {
    const pRes = opts.persistenceAdapter.persist(candidateState, opts.txId);
    if (pRes.status === 'PRE_PERSIST_FAILED' || pRes.status === 'MID_PERSIST_FAILED') {
      return reject(`ERR_WORLD_SETTLE_${pRes.status}`, 'ROLLED_BACK', state);
    }
    if (pRes.status === 'COMMIT_UNKNOWN') {
      const guardState: Volume13State = {
        ...state,
        pendingCommitGuard: {
          txId: opts.txId,
          expectedRevision: state.stateRevision,
          actionType: 'WORLD_PASSIVE_SETTLE_72H',
          recordedAt: nowMs,
        },
      };
      return reject('ERR_WORLD_SETTLE_COMMIT_UNKNOWN', 'COMMIT_UNKNOWN', guardState);
    }
  }

  return {
    ok: true,
    status: 'COMMITTED',
    settledWorldIds: targetIds,
    elapsedHoursAppliedByWorld,
    mintedByCurrency: totalMinted,
    ordinaryOfflineCapHoursUnchanged: V13_ORDINARY_OFFLINE_CAP_HOURS,
    worldWarehouseCapHours: V13_WORLD_OFFLINE_CAP_HOURS,
    state: candidateState,
  };
}
