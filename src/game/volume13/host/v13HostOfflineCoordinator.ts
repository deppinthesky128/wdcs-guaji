/**
 * Stage XIII-IMPL-5 (WP-18): Dual-Track Offline Coordinator
 * - Track A (Ordinary Idle Offline): STRICTLY capped at 24h (86,400,000 ms) — NEVER expanded!
 * - Track B (Independent Reconstructed Worlds Offline): STRICTLY capped at 72h (259,200,000 ms).
 */

import { Volume13State, V13Currencies } from '../types';
import {
  V13_ORDINARY_OFFLINE_CAP_HOURS,
  V13_WORLD_OFFLINE_CAP_HOURS,
} from '../domain/worldReconstruction/worldRegistry';
import { settlePassiveReconstructedWorlds } from '../domain/worldReconstruction/worldSettlementService';
import { checkV13MapContentGate } from './v13ContentIntegrationContract';
import { buildV13UserFeedback, V13UserFeedback } from './v13ErrorFeedback';

export const V13_HOST_ORDINARY_OFFLINE_CAP_MS = V13_ORDINARY_OFFLINE_CAP_HOURS * 3600 * 1000;
export const V13_HOST_WORLD_OFFLINE_CAP_MS = V13_WORLD_OFFLINE_CAP_HOURS * 3600 * 1000;

export interface V13OrdinaryOfflineInput {
  readonly lastActiveAtMs: number;
  readonly nowMs: number;
  readonly activeMapId: string | null;
  readonly baseDaoOriginPerHour: number;
  readonly mapContentOpenOverride?: boolean;
}

export interface V13OrdinaryOfflineResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly rawElapsedMs: number;
  readonly cappedElapsedMs: number;
  readonly capHoursApplied: 24;
  readonly daoOriginGained: number;
  readonly breakthroughTriggered: false;
  readonly bossCleared: false;
  readonly pendingContentBlocked: boolean;
  readonly feedback: V13UserFeedback;
}

export function settleV13OrdinaryOfflineTrack(
  state: Volume13State,
  input: V13OrdinaryOfflineInput
): V13OrdinaryOfflineResult {
  if (!state.unlocked) {
    return {
      ok: false,
      errorCode: 'ERR_V13_NOT_UNLOCKED',
      rawElapsedMs: 0,
      cappedElapsedMs: 0,
      capHoursApplied: 24,
      daoOriginGained: 0,
      breakthroughTriggered: false,
      bossCleared: false,
      pendingContentBlocked: false,
      feedback: buildV13UserFeedback('ERR_V13_NOT_UNLOCKED'),
    };
  }
  if (input.nowMs < input.lastActiveAtMs) {
    return {
      ok: false,
      errorCode: 'ERR_CLOCK_ROLLBACK_DETECTED',
      rawElapsedMs: input.nowMs - input.lastActiveAtMs,
      cappedElapsedMs: 0,
      capHoursApplied: 24,
      daoOriginGained: 0,
      breakthroughTriggered: false,
      bossCleared: false,
      pendingContentBlocked: false,
      feedback: buildV13UserFeedback('ERR_CLOCK_ROLLBACK_DETECTED'),
    };
  }

  const rawElapsedMs = input.nowMs - input.lastActiveAtMs;
  const cappedElapsedMs = Math.min(rawElapsedMs, V13_HOST_ORDINARY_OFFLINE_CAP_MS);

  if (input.activeMapId && !input.mapContentOpenOverride) {
    const gate = checkV13MapContentGate(input.activeMapId);
    if (!gate.allowed) {
      return {
        ok: true,
        errorCode: 'ERR_CONTENT_PENDING',
        rawElapsedMs,
        cappedElapsedMs,
        capHoursApplied: 24,
        daoOriginGained: 0,
        breakthroughTriggered: false,
        bossCleared: false,
        pendingContentBlocked: true,
        feedback: buildV13UserFeedback('ERR_CONTENT_PENDING', gate.reason),
      };
    }
  }

  const hours = cappedElapsedMs / (3600 * 1000);
  const safeRate = Math.max(0, Math.min(input.baseDaoOriginPerHour, 10000));
  const daoOriginGained = Math.floor(hours * safeRate);

  return {
    ok: true,
    rawElapsedMs,
    cappedElapsedMs,
    capHoursApplied: 24,
    daoOriginGained,
    breakthroughTriggered: false,
    bossCleared: false,
    pendingContentBlocked: false,
    feedback: buildV13UserFeedback('OK', `常规离线结算 ${hours.toFixed(2)}h（上限24h），获得大道本源 +${daoOriginGained}`),
  };
}

export interface V13DualTrackOfflineResult {
  readonly ok: boolean;
  readonly ordinaryTrack: V13OrdinaryOfflineResult;
  readonly worldTrack: {
    readonly ok: boolean;
    readonly errorCode?: string;
    readonly capHoursApplied: 72;
    readonly mintedByCurrency: Readonly<Partial<V13Currencies>>;
    readonly elapsedHoursAppliedByWorld: Readonly<Record<string, number>>;
  };
  readonly state: Volume13State;
  readonly feedback: V13UserFeedback;
}

export function coordinateV13DualTrackOfflineReturn(
  state: Volume13State,
  opts: {
    readonly lastActiveAtMs: number;
    readonly nowMs: number;
    readonly activeMapId: string | null;
    readonly baseDaoOriginPerHour: number;
    readonly txId: string;
    readonly claimWorldWarehouse?: boolean;
    readonly mapContentOpenOverride?: boolean;
  }
): V13DualTrackOfflineResult {
  const ordinary = settleV13OrdinaryOfflineTrack(state, {
    lastActiveAtMs: opts.lastActiveAtMs,
    nowMs: opts.nowMs,
    activeMapId: opts.activeMapId,
    baseDaoOriginPerHour: opts.baseDaoOriginPerHour,
    mapContentOpenOverride: opts.mapContentOpenOverride,
  });

  if (!ordinary.ok && ordinary.errorCode === 'ERR_CLOCK_ROLLBACK_DETECTED') {
    return {
      ok: false,
      ordinaryTrack: ordinary,
      worldTrack: {
        ok: false,
        errorCode: 'ERR_CLOCK_ROLLBACK_DETECTED',
        capHoursApplied: 72,
        mintedByCurrency: {},
        elapsedHoursAppliedByWorld: {},
      },
      state,
      feedback: ordinary.feedback,
    };
  }

  let working = state;
  if (ordinary.ok && ordinary.daoOriginGained > 0) {
    working = {
      ...working,
      stateRevision: working.stateRevision + 1,
      currencies: {
        ...working.currencies,
        dao_origin: working.currencies.dao_origin + ordinary.daoOriginGained,
      },
    };
  }

  const worldRes = settlePassiveReconstructedWorlds(working, opts.nowMs, {
    txId: `${opts.txId}_world72h`,
    claimToInventory: opts.claimWorldWarehouse ?? false,
  });

  const finalState = worldRes.ok ? worldRes.state : working;
  return {
    ok: ordinary.ok && worldRes.ok,
    ordinaryTrack: ordinary,
    worldTrack: {
      ok: worldRes.ok,
      errorCode: worldRes.errorCode,
      capHoursApplied: 72,
      mintedByCurrency: worldRes.mintedByCurrency,
      elapsedHoursAppliedByWorld: worldRes.elapsedHoursAppliedByWorld,
    },
    state: finalState,
    feedback: worldRes.ok
      ? buildV13UserFeedback('OK', '常规24h与独立世界72h双轨离线结算完成。')
      : buildV13UserFeedback(worldRes.errorCode ?? 'ERR_V13_UNKNOWN'),
  };
}
