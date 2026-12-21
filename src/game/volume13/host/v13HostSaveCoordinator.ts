/**
 * Stage XIII-IMPL-5 (WP-19 & WP-00-E): Host Save, Migration, 6-Slot, WDCS1,
 * COMMIT_UNKNOWN Recovery & 20KB Candidate Target / 256KB Hard Ceiling Coordinator.
 */

import {
  Volume13State,
  V13_SAVE_CANDIDATE_TARGET_BYTES,
  V13_SAVE_HARD_CEILING_BYTES,
} from '../types';
import { createDefaultVolume13State } from '../state/defaultState';
import { migrateVolume13Namespace } from '../migration/migrator';
import { validateVolume13State } from '../validation/validator';
import {
  createAndVerifyPreV13Backup,
  inspectV13ImportPayload,
  V13StorageBackend,
} from '../adapters/backupAndImport';
import { buildV13UserFeedback, V13UserFeedback } from './v13ErrorFeedback';

export interface V13SaveSizeReport {
  readonly serializedBytes: number;
  readonly candidateTargetBytes: number;
  readonly hardCeilingBytes: number;
  readonly withinCandidateTarget: boolean;
  readonly withinHardCeiling: boolean;
  readonly warningTriggered: boolean;
}

export function measureV13SaveSize(state: Volume13State): V13SaveSizeReport {
  const json = JSON.stringify(state);
  const serializedBytes = new TextEncoder().encode(json).length;
  return {
    serializedBytes,
    candidateTargetBytes: V13_SAVE_CANDIDATE_TARGET_BYTES,
    hardCeilingBytes: V13_SAVE_HARD_CEILING_BYTES,
    withinCandidateTarget: serializedBytes <= V13_SAVE_CANDIDATE_TARGET_BYTES,
    withinHardCeiling: serializedBytes <= V13_SAVE_HARD_CEILING_BYTES,
    warningTriggered: serializedBytes > V13_SAVE_CANDIDATE_TARGET_BYTES,
  };
}

/**
 * Safely compacts ONLY rolling telemetry/replay logs to stay within the 20KB candidate target.
 * NEVER deletes permanentClaims, completionRecords, endingHistory, reconstructedWorlds, or authoritiesAndProofs.
 */
export function compactV13StateForSaveBudget(
  state: Volume13State,
  maxReplayEntries = 32
): { state: Volume13State; beforeBytes: number; afterBytes: number; permanentClaimsUntouched: true } {
  const beforeBytes = measureV13SaveSize(state).serializedBytes;
  const trimmedLog =
    state.txReplayLog.length > maxReplayEntries
      ? state.txReplayLog.slice(-maxReplayEntries)
      : state.txReplayLog;
  const compacted: Volume13State = {
    ...state,
    txReplayLog: trimmedLog,
  };
  const afterBytes = measureV13SaveSize(compacted).serializedBytes;
  return {
    state: compacted,
    beforeBytes,
    afterBytes,
    permanentClaimsUntouched: true,
  };
}

export interface V13HostSaveLoadResult {
  readonly ok: boolean;
  readonly state: Volume13State;
  readonly migratedFromLegacy: boolean;
  readonly quarantineReadOnly: boolean;
  readonly blockUnsafeWriteback: boolean;
  readonly hasPendingCommitUnknown: boolean;
  readonly sizeReport: V13SaveSizeReport;
  readonly feedback: V13UserFeedback;
}

export function loadOrMigrateV13FromHostSave(rawHostSave: Record<string, unknown>): V13HostSaveLoadResult {
  const hasKey = Object.prototype.hasOwnProperty.call(rawHostSave ?? {}, 'volume13');
  const rawV13 = hasKey ? rawHostSave.volume13 : undefined;
  const mig = migrateVolume13Namespace(rawV13);

  if (mig.status === 'ABSENT_LEGACY_SAFE') {
    const def = createDefaultVolume13State();
    return {
      ok: true,
      state: def,
      migratedFromLegacy: true,
      quarantineReadOnly: false,
      blockUnsafeWriteback: false,
      hasPendingCommitUnknown: false,
      sizeReport: measureV13SaveSize(def),
      feedback: buildV13UserFeedback('OK', '旧版存档已安全初始化默认未解锁第十三卷命名空间。'),
    };
  }

  if (mig.status === 'QUARANTINED_CORRUPT_OR_UNSUPPORTED' || !mig.state) {
    const fallback = createDefaultVolume13State();
    const codes = mig.diagnostics.map((d) => d.code).join(',');
    return {
      ok: false,
      state: fallback,
      migratedFromLegacy: false,
      quarantineReadOnly: true,
      blockUnsafeWriteback: true,
      hasPendingCommitUnknown: false,
      sizeReport: measureV13SaveSize(fallback),
      feedback: buildV13UserFeedback('ERR_QUARANTINE_READ_ONLY', codes || '迁移隔离'),
    };
  }

  const val = validateVolume13State(mig.state);
  const hasPending = Boolean(mig.state.pendingCommitGuard);
  const sizeReport = measureV13SaveSize(mig.state);

  if (!val.ok) {
    return {
      ok: false,
      state: mig.state,
      migratedFromLegacy: false,
      quarantineReadOnly: true,
      blockUnsafeWriteback: true,
      hasPendingCommitUnknown: hasPending,
      sizeReport,
      feedback: buildV13UserFeedback(
        'ERR_QUARANTINE_READ_ONLY',
        val.diagnostics.filter((d) => d.severity === 'FATAL_QUARANTINE').map((d) => d.code).join(',')
      ),
    };
  }

  return {
    ok: true,
    state: mig.state,
    migratedFromLegacy: false,
    quarantineReadOnly: false,
    blockUnsafeWriteback: mig.blockUnsafeWriteback,
    hasPendingCommitUnknown: hasPending,
    sizeReport,
    feedback: hasPending
      ? buildV13UserFeedback('ERR_COMMIT_UNKNOWN', `待核对事务 ${mig.state.pendingCommitGuard?.txId ?? ''}`)
      : buildV13UserFeedback('OK'),
  };
}

export function prepareV13ForHostPersist(state: Volume13State): {
  readonly ok: boolean;
  readonly state: Volume13State;
  readonly sizeReport: V13SaveSizeReport;
  readonly feedback: V13UserFeedback;
} {
  let candidate = state;
  let report = measureV13SaveSize(candidate);
  if (!report.withinCandidateTarget) {
    candidate = compactV13StateForSaveBudget(candidate, 24).state;
    report = measureV13SaveSize(candidate);
  }
  if (!report.withinHardCeiling) {
    return {
      ok: false,
      state,
      sizeReport: report,
      feedback: buildV13UserFeedback('ERR_SAVE_BUDGET_CEILING_EXCEEDED', `${report.serializedBytes} bytes`),
    };
  }
  return {
    ok: true,
    state: candidate,
    sizeReport: report,
    feedback: buildV13UserFeedback('OK'),
  };
}

export function reconcileV13PendingCommitGuard(
  state: Volume13State,
  resolution: 'CONFIRMED_ON_STORAGE' | 'CONFIRMED_ROLLED_BACK'
): { ok: boolean; state: Volume13State; resolution: string; feedback: V13UserFeedback } {
  if (!state.pendingCommitGuard) {
    return {
      ok: true,
      state,
      resolution: 'NO_PENDING_GUARD',
      feedback: buildV13UserFeedback('OK', '当前无挂起事务守卫。'),
    };
  }
  const cleared: Volume13State = {
    ...state,
    pendingCommitGuard: null,
    stateRevision: state.stateRevision + 1,
  };
  return {
    ok: true,
    state: cleared,
    resolution,
    feedback: buildV13UserFeedback('OK', `已按 ${resolution} 解除 COMMIT_UNKNOWN 守卫。`),
  };
}

export function createHostPreV13Backup(
  slotId: string,
  hostSavePayloadJson: string,
  storage: V13StorageBackend
) {
  return createAndVerifyPreV13Backup(slotId, hostSavePayloadJson, storage);
}

export function inspectHostWdcs1V13Import(rawV13: unknown) {
  return inspectV13ImportPayload(rawV13);
}
