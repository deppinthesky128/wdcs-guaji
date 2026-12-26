import {
  V13_SETTLED_CYCLE_WINDOW_LIMIT,
  V13_TX_REPLAY_LOG_LIMIT,
  type V13ClosedCycleHighWater,
  type V13PermanentClaimCategory,
  type V13PermanentClaimsLedger,
  type V13RepeatableEventIdentity,
  type V13RepeatableReplayGuard,
  type V13TxReplayLogEntry,
} from '../types';

/**
 * D217: Deterministic parser for structured monotonic cycle keys (e.g. D017_C1, D365_C3, cycle_12, 2026-01-01#1).
 * Enables O(1) closed-cycle high-water compaction while permanently rejecting all closed historical cycles.
 */
export function parseV13StructuredCycleOrdinal(
  cycleKey: string
): { scheme: string; major: number; minor: number } | null {
  const dc = /^D(\d+)_C(\d+)$/i.exec(cycleKey);
  if (dc) {
    return { scheme: 'DC', major: Number(dc[1]), minor: Number(dc[2]) };
  }
  const iso = /^(\d{4})-(\d{2})-(\d{2})(?:[#_:-](\d+))?$/.exec(cycleKey);
  if (iso) {
    return {
      scheme: 'DATE',
      major: Number(`${iso[1]}${iso[2]}${iso[3]}`),
      minor: iso[4] ? Number(iso[4]) : 0,
    };
  }
  const seq = /^(cycle|c|seq|step|day|d|week|w|run)[_-]?(\d+)(?:[_-](?:c|cycle|s)?(\d+))?$/i.exec(cycleKey);
  if (seq) {
    return {
      scheme: `SEQ:${seq[1].toLowerCase()}`,
      major: Number(seq[2]),
      minor: seq[3] ? Number(seq[3]) : 0,
    };
  }
  return null;
}

function compareOrdinals(a: { major: number; minor: number }, b: { major: number; minor: number }): number {
  if (a.major !== b.major) return a.major - b.major;
  return a.minor - b.minor;
}

/**
 * D217: Compact `settledCyclesBySource` in-place to O(1) bounded memory per source,
 * folding evicted structured cycle keys into `closedCycleHighWaterBySource`.
 * Idempotent and preserves permanent rejection of all closed historical cycles.
 */
export function compactV13RepeatableReplayGuard(guard: V13RepeatableReplayGuard): void {
  if (!guard || typeof guard !== 'object') return;
  if (!guard.settledCyclesBySource || typeof guard.settledCyclesBySource !== 'object') {
    guard.settledCyclesBySource = {};
    return;
  }
  for (const [source, list] of Object.entries(guard.settledCyclesBySource)) {
    if (!Array.isArray(list) || list.length <= V13_SETTLED_CYCLE_WINDOW_LIMIT) continue;
    const overflowCount = list.length - V13_SETTLED_CYCLE_WINDOW_LIMIT;
    const evicted = list.slice(0, overflowCount);
    const kept = list.slice(overflowCount);
    let hw: V13ClosedCycleHighWater | undefined = guard.closedCycleHighWaterBySource?.[source];
    for (const k of evicted) {
      const ord = parseV13StructuredCycleOrdinal(k);
      if (!ord) continue;
      if (!hw || (hw.scheme === ord.scheme && compareOrdinals(ord, hw) > 0)) {
        hw = { scheme: ord.scheme, major: ord.major, minor: ord.minor, key: k };
      }
    }
    if (hw) {
      if (!guard.closedCycleHighWaterBySource) guard.closedCycleHighWaterBySource = {};
      guard.closedCycleHighWaterBySource[source] = hw;
    }
    guard.settledCyclesBySource[source] = kept;
  }
}

/**
 * Checks whether a permanent claim has already been granted in the unbounded PermanentClaimsLedger.
 * Completely independent of the bounded 512-entry txReplayLog ring buffer.
 */
export function hasPermanentClaim(
  ledger: V13PermanentClaimsLedger,
  category: V13PermanentClaimCategory,
  claimId: string
): boolean {
  if (category === 'authUnifyCert') {
    return ledger.authUnifyCert === true;
  }
  return ledger[category].includes(claimId);
}

/**
 * Records a permanent claim into the unbounded ledger.
 * Never truncates or prunes existing claims.
 */
export function recordPermanentClaim(
  ledger: V13PermanentClaimsLedger,
  category: V13PermanentClaimCategory,
  claimId: string
): void {
  if (category === 'authUnifyCert') {
    ledger.authUnifyCert = true;
    return;
  }
  if (!ledger[category].includes(claimId)) {
    ledger[category].push(claimId);
  }
  if (category === 'bossFirstClear' && !ledger.firstClearClaims.includes(claimId)) {
    ledger.firstClearClaims.push(claimId);
  }
}

export interface V13RepeatableCheckResult {
  ok: boolean;
  errorCode: 'TX_ERR_REPEATABLE_EVENT_REPLAYED' | 'TX_ERR_REPEATABLE_CLOCK_ROLLBACK' | null;
  errorDetail: string | null;
}

/**
 * WP-05 (P1-03): Long-term repeatable event replay & clock-rollback protection.
 * Completely independent of the bounded 512-entry txReplayLog ring buffer.
 * Supports 4 replay-protection modes:
 * - 'monotonic_seq': strictly increasing integer sequence per source (eventType)
 * - 'time_range': continuous settled time boundary per source (rejects overlapping/backdated windows & clock rollback)
 * - 'task_instance': unique completed task instance IDs per source
 * - 'unique_cycle' (default): unique cycleKey per source
 */
export function checkRepeatableEventAllowed(
  guard: V13RepeatableReplayGuard,
  event: V13RepeatableEventIdentity
): V13RepeatableCheckResult {
  const source = event.eventType;
  if (!source || typeof source !== 'string' || !event.cycleKey || typeof event.cycleKey !== 'string') {
    return {
      ok: false,
      errorCode: 'TX_ERR_REPEATABLE_EVENT_REPLAYED',
      errorDetail: 'Repeatable event must provide non-empty eventType and cycleKey',
    };
  }

  const mode = event.mode ?? (
    typeof event.seq === 'number'
      ? 'monotonic_seq'
      : typeof event.windowStartMs === 'number' && typeof event.windowEndMs === 'number'
        ? 'time_range'
        : typeof event.instanceId === 'string' && event.instanceId.length > 0
          ? 'task_instance'
          : 'unique_cycle'
  );

  if (mode === 'monotonic_seq') {
    if (typeof event.seq !== 'number' || !Number.isSafeInteger(event.seq) || event.seq < 1) {
      return {
        ok: false,
        errorCode: 'TX_ERR_REPEATABLE_EVENT_REPLAYED',
        errorDetail: `Invalid monotonic_seq value for ${source}: ${String(event.seq)}`,
      };
    }
    const lastSeq = guard.monotonicSeqBySource[source] ?? 0;
    if (event.seq <= lastSeq) {
      return {
        ok: false,
        errorCode: 'TX_ERR_REPEATABLE_EVENT_REPLAYED',
        errorDetail: `Repeatable monotonic_seq replayed/out-of-order for ${source}: seq=${event.seq} <= lastSeq=${lastSeq}`,
      };
    }
    return { ok: true, errorCode: null, errorDetail: null };
  }

  if (mode === 'time_range') {
    const startMs = event.windowStartMs;
    const endMs = event.windowEndMs;
    if (
      typeof startMs !== 'number' ||
      typeof endMs !== 'number' ||
      !Number.isSafeInteger(startMs) ||
      !Number.isSafeInteger(endMs) ||
      startMs < 0 ||
      endMs <= startMs
    ) {
      return {
        ok: false,
        errorCode: 'TX_ERR_REPEATABLE_CLOCK_ROLLBACK',
        errorDetail: `Invalid time_range window for ${source}: [${String(startMs)}, ${String(endMs)}]`,
      };
    }
    const boundary = guard.settledTimeBoundaryBySource[source] ?? 0;
    if (endMs <= boundary || startMs < boundary) {
      return {
        ok: false,
        errorCode: 'TX_ERR_REPEATABLE_CLOCK_ROLLBACK',
        errorDetail: `Time window [${startMs}, ${endMs}] violates settled boundary ${boundary} for ${source}`,
      };
    }
    return { ok: true, errorCode: null, errorDetail: null };
  }

  if (mode === 'task_instance') {
    const inst = event.instanceId || event.cycleKey;
    const completed = guard.completedTaskInstances[source] ?? [];
    if (completed.includes(inst)) {
      return {
        ok: false,
        errorCode: 'TX_ERR_REPEATABLE_EVENT_REPLAYED',
        errorDetail: `Task instance ${source}:${inst} already completed`,
      };
    }
    return { ok: true, errorCode: null, errorDetail: null };
  }

  // Default: 'unique_cycle' (bounded recent window + O(1) closed-cycle high-water mark)
  const settled = guard.settledCyclesBySource[source] ?? [];
  if (settled.includes(event.cycleKey)) {
    return {
      ok: false,
      errorCode: 'TX_ERR_REPEATABLE_EVENT_REPLAYED',
      errorDetail: `Repeatable cycle ${source}:${event.cycleKey} already settled`,
    };
  }
  const hw = guard.closedCycleHighWaterBySource?.[source];
  if (hw) {
    const ord = parseV13StructuredCycleOrdinal(event.cycleKey);
    if (ord && ord.scheme === hw.scheme && compareOrdinals(ord, hw) <= 0) {
      return {
        ok: false,
        errorCode: 'TX_ERR_REPEATABLE_EVENT_REPLAYED',
        errorDetail: `Repeatable cycle ${source}:${event.cycleKey} is at or below closed high-water mark ${hw.key}`,
      };
    }
  }
  return { ok: true, errorCode: null, errorDetail: null };
}

/**
 * Records a repeatable event into the long-term guard.
 * Must only be called on a cloned candidate state inside a transaction.
 */
export function recordRepeatableEvent(
  guard: V13RepeatableReplayGuard,
  event: V13RepeatableEventIdentity
): void {
  const source = event.eventType;
  const mode = event.mode ?? (
    typeof event.seq === 'number'
      ? 'monotonic_seq'
      : typeof event.windowStartMs === 'number' && typeof event.windowEndMs === 'number'
        ? 'time_range'
        : typeof event.instanceId === 'string' && event.instanceId.length > 0
          ? 'task_instance'
          : 'unique_cycle'
  );

  if (mode === 'monotonic_seq' && typeof event.seq === 'number') {
    guard.monotonicSeqBySource[source] = event.seq;
    return;
  }

  if (mode === 'time_range' && typeof event.windowEndMs === 'number') {
    guard.settledTimeBoundaryBySource[source] = event.windowEndMs;
    return;
  }

  if (mode === 'task_instance') {
    const inst = event.instanceId || event.cycleKey;
    if (!guard.completedTaskInstances[source]) {
      guard.completedTaskInstances[source] = [];
    }
    if (!guard.completedTaskInstances[source].includes(inst)) {
      guard.completedTaskInstances[source].push(inst);
    }
    return;
  }

  if (!guard.settledCyclesBySource[source]) {
    guard.settledCyclesBySource[source] = [];
  }
  if (!guard.settledCyclesBySource[source].includes(event.cycleKey)) {
    guard.settledCyclesBySource[source].push(event.cycleKey);
    if (guard.settledCyclesBySource[source].length > V13_SETTLED_CYCLE_WINDOW_LIMIT) {
      compactV13RepeatableReplayGuard(guard);
    }
  }
}

/**
 * Appends to the bounded recent txReplayLog (max 512 entries).
 * Evicting old entries from txReplayLog NEVER affects PermanentClaimsLedger or RepeatableReplayGuard.
 */
export function appendTxReplayLog(
  log: V13TxReplayLogEntry[],
  entry: V13TxReplayLogEntry
): V13TxReplayLogEntry[] {
  const next = [...log, entry];
  if (next.length > V13_TX_REPLAY_LOG_LIMIT) {
    return next.slice(next.length - V13_TX_REPLAY_LOG_LIMIT);
  }
  return next;
}

export function hasRecentTxId(log: V13TxReplayLogEntry[], txId: string): boolean {
  return log.some((e) => e.txId === txId);
}
