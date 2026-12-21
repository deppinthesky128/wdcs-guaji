/**
 * Stage XIII-IMPL-5-R1 (WP-05): Real Host Runtime Scheduler
 * Connects host online ticks, combat loop hooks, dual-track offline (24h ordinary + 72h world),
 * automation ticks, COMMIT_UNKNOWN-guarded auto-save, slot switching, and reload recovery.
 */

import type { GameState } from '../../types';
import type { Volume13State } from '../types';
import {
  type V13HostPersistenceAdapter,
  canAutoSaveOverwriteHostV13State,
  confirmOrRecoverPendingHostCommit,
} from '../adapters/productionPersistence';
import {
  coordinateV13DualTrackOfflineReturn,
  type V13DualTrackOfflineResult,
} from './v13HostOfflineCoordinator';
import {
  runV13AutomationTick,
  type V13AutomationConfig,
  type V13AutomationTickContext,
  type V13AutomationTickResult,
} from './v13AutomationEngine';
import {
  buildV13CombatHudSnapshot,
  type V13CombatHudSnapshot,
} from './v13HostCombatAdapter';
import { prepareV13ForHostPersist } from './v13HostSaveCoordinator';
import { buildV13UserFeedback, type V13UserFeedback } from './v13ErrorFeedback';

export interface V13HostSchedulerTickResult {
  readonly ok: boolean;
  readonly hostState: GameState;
  readonly combatHud: V13CombatHudSnapshot | null;
  readonly automationResult: V13AutomationTickResult | null;
  readonly autoSaveAttempted: boolean;
  readonly autoSaveAllowed: boolean;
  readonly autoSaveBlockedReason: string | null;
  readonly feedback: V13UserFeedback;
}

export function runV13HostOnlineSchedulerTick(
  hostState: GameState,
  opts: {
    readonly nowMs: number;
    readonly automationConfig?: V13AutomationConfig;
    readonly automationCtx?: V13AutomationTickContext;
    readonly hostPersistenceAdapter?: V13HostPersistenceAdapter;
    readonly triggerAutoSave?: boolean;
  }
): V13HostSchedulerTickResult {
  const v13 = hostState.volume13;
  if (!v13 || !v13.unlocked) {
    return {
      ok: true,
      hostState,
      combatHud: null,
      automationResult: null,
      autoSaveAttempted: false,
      autoSaveAllowed: true,
      autoSaveBlockedReason: null,
      feedback: buildV13UserFeedback('OK', '第十三卷未开启，宿主保持 V1～V12 正常运行。'),
    };
  }

  if (v13.pendingCommitGuard) {
    return {
      ok: false,
      hostState,
      combatHud: buildV13CombatHudSnapshot(v13),
      automationResult: null,
      autoSaveAttempted: false,
      autoSaveAllowed: false,
      autoSaveBlockedReason: 'ERR_V13_AUTOSAVE_BLOCKED_PENDING_COMMIT_UNKNOWN',
      feedback: buildV13UserFeedback('ERR_COMMIT_UNKNOWN', `待核对事务 ${v13.pendingCommitGuard.txId}`),
    };
  }

  const combatHud = buildV13CombatHudSnapshot(v13);
  const automationResult =
    opts.automationConfig && opts.automationCtx
      ? runV13AutomationTick(v13, opts.automationConfig, opts.automationCtx)
      : null;

  let autoSaveAttempted = false;
  let autoSaveAllowed = true;
  let autoSaveBlockedReason: string | null = null;
  let finalHost = hostState;

  if (opts.triggerAutoSave && opts.hostPersistenceAdapter) {
    autoSaveAttempted = true;
    const persistedHost = opts.hostPersistenceAdapter.readPersistedHostState();
    const guard = canAutoSaveOverwriteHostV13State(hostState, persistedHost);
    if (!guard.allowed) {
      autoSaveAllowed = false;
      autoSaveBlockedReason = guard.reason;
    } else {
      const prep = prepareV13ForHostPersist(v13);
      if (!prep.ok) {
        autoSaveAllowed = false;
        autoSaveBlockedReason = prep.feedback.code;
      } else {
        const candidateHost: GameState = { ...hostState, volume13: prep.state };
        const pRes = opts.hostPersistenceAdapter.persistHostState(candidateHost);
        if (pRes.ok) {
          finalHost = candidateHost;
        } else {
          autoSaveAllowed = false;
          autoSaveBlockedReason = pRes.error ?? 'ERR_AUTOSAVE_FAILED';
        }
      }
    }
  }

  return {
    ok: true,
    hostState: finalHost,
    combatHud,
    automationResult,
    autoSaveAttempted,
    autoSaveAllowed,
    autoSaveBlockedReason,
    feedback: buildV13UserFeedback('OK', '宿主在线调度帧完成。'),
  };
}

export function runV13HostOfflineReturn(
  hostState: GameState,
  opts: {
    readonly lastActiveAtMs: number;
    readonly nowMs: number;
    readonly activeMapId: string | null;
    readonly baseDaoOriginPerHour: number;
    readonly txId: string;
    readonly claimWorldWarehouse?: boolean;
    readonly mapContentOpenOverride?: boolean;
    readonly hostPersistenceAdapter?: V13HostPersistenceAdapter;
  }
): {
  readonly ok: boolean;
  readonly hostState: GameState;
  readonly dualTrack: V13DualTrackOfflineResult | null;
  readonly persisted: boolean;
  readonly feedback: V13UserFeedback;
} {
  const v13 = hostState.volume13;
  if (!v13 || !v13.unlocked) {
    return {
      ok: false,
      hostState,
      dualTrack: null,
      persisted: false,
      feedback: buildV13UserFeedback('ERR_V13_NOT_UNLOCKED'),
    };
  }
  if (v13.pendingCommitGuard) {
    return {
      ok: false,
      hostState,
      dualTrack: null,
      persisted: false,
      feedback: buildV13UserFeedback('ERR_COMMIT_UNKNOWN'),
    };
  }
  const dualTrack = coordinateV13DualTrackOfflineReturn(v13, {
    lastActiveAtMs: opts.lastActiveAtMs,
    nowMs: opts.nowMs,
    activeMapId: opts.activeMapId,
    baseDaoOriginPerHour: opts.baseDaoOriginPerHour,
    txId: opts.txId,
    claimWorldWarehouse: opts.claimWorldWarehouse,
    mapContentOpenOverride: opts.mapContentOpenOverride,
  });
  if (!dualTrack.ok) {
    return {
      ok: false,
      hostState,
      dualTrack,
      persisted: false,
      feedback: dualTrack.feedback,
    };
  }
  const nextHost: GameState = { ...hostState, volume13: dualTrack.state };
  let persisted = false;
  if (opts.hostPersistenceAdapter) {
    const pRes = opts.hostPersistenceAdapter.persistHostState(nextHost);
    persisted = pRes.ok;
  }
  return {
    ok: true,
    hostState: nextHost,
    dualTrack,
    persisted,
    feedback: dualTrack.feedback,
  };
}

export function reloadAndRecoverHostV13Slot(
  inMemoryHost: GameState,
  hostPersistenceAdapter: V13HostPersistenceAdapter
): {
  readonly ok: boolean;
  readonly hostState: GameState;
  readonly v13State: Volume13State | undefined;
  readonly resolution: string;
} {
  if (inMemoryHost.volume13?.pendingCommitGuard) {
    const rec = confirmOrRecoverPendingHostCommit(inMemoryHost, hostPersistenceAdapter);
    return {
      ok: rec.ok,
      hostState: rec.hostState,
      v13State: rec.hostState.volume13,
      resolution: rec.resolution,
    };
  }
  const persisted = hostPersistenceAdapter.readPersistedHostState();
  if (!persisted) {
    return {
      ok: true,
      hostState: inMemoryHost,
      v13State: inMemoryHost.volume13,
      resolution: 'NO_PERSISTED_SLOT_FALLBACK',
    };
  }
  return {
    ok: true,
    hostState: persisted,
    v13State: persisted.volume13,
    resolution: 'RELOADED_FROM_PERSISTED_HOST_SLOT',
  };
}
