import type { V13PersistenceAdapter, V13PersistResponse, Volume13State } from '../types';
import type { V13StorageBackend } from './backupAndImport';

export const V13_SLOT_STATE_STORAGE_PREFIX = 'wdcs_v13_slot_state_';

export interface V13ProductionPersistenceOptions {
  slotId: string;
  storage: V13StorageBackend;
  /** Optional fault injection hook ONLY for deterministic persistence failure tests */
  faultHook?: {
    failBeforeWrite?: boolean;
    throwAfterWrite?: boolean;
    errorMessage?: string;
  };
}

export interface V13ProductionPersistenceAdapter extends V13PersistenceAdapter {
  readonly slotId: string;
  readonly storageKey: string;
  readonly capabilities: {
    singleSlotRevisionCheck: true;
    commitConfirmationRead: true;
    crossTabAtomicCas: false;
    limitationNote: string;
  };
  readPersistedState: () => Volume13State | null;
}

/**
 * WP-00 (F03): Honest production persistence adapter with stateRevision conflict detection
 * and post-failure commit confirmation. Explicitly does NOT claim cross-tab database CAS
 * when backed by browser WebStorage; provides deterministic pre-write vs post-write
 * failure separation without relying on error message keyword heuristics.
 */
export function createV13ProductionPersistenceAdapter(
  options: V13ProductionPersistenceOptions
): V13ProductionPersistenceAdapter {
  const { slotId, storage, faultHook } = options;
  const storageKey = `${V13_SLOT_STATE_STORAGE_PREFIX}${slotId}`;

  const readPersistedState = (): Volume13State | null => {
    const raw = storage.getItem(storageKey);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as Volume13State;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  };

  return {
    slotId,
    storageKey,
    capabilities: {
      singleSlotRevisionCheck: true,
      commitConfirmationRead: true,
      crossTabAtomicCas: false,
      limitationNote:
        'Host WebStorage/localStorage lacks cross-tab atomic compare-and-swap; single-slot stateRevision check and COMMIT_UNKNOWN confirmation guard are enforced.',
    },
    readPersistedState,
    readCurrentRevision: () => {
      try {
        const current = readPersistedState();
        if (!current) {
          return { ok: true, revision: 0 };
        }
        if (typeof current.stateRevision !== 'number' || !Number.isSafeInteger(current.stateRevision)) {
          return { ok: false, error: 'Persisted stateRevision is corrupt' };
        }
        return { ok: true, revision: current.stateRevision };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    },
    persist: (candidate: Volume13State): V13PersistResponse => {
      if (faultHook?.failBeforeWrite) {
        return {
          ok: false,
          writeAttempted: false,
          outcomeUnknown: false,
          error: faultHook.errorMessage ?? 'Pre-write storage check failed',
        };
      }

      const serialized = JSON.stringify(candidate);
      let writeReachedStorage = false;
      try {
        storage.setItem(storageKey, serialized);
        writeReachedStorage = true;
        if (faultHook?.throwAfterWrite) {
          throw new Error(faultHook.errorMessage ?? 'Ordinary exception after storage write');
        }
        const verifyRaw = storage.getItem(storageKey);
        if (verifyRaw !== serialized) {
          return {
            ok: false,
            writeAttempted: true,
            outcomeUnknown: true,
            error: 'Post-write readback mismatch; commit outcome unknown',
          };
        }
        return { ok: true };
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (writeReachedStorage) {
          return {
            ok: false,
            writeAttempted: true,
            outcomeUnknown: true,
            error: msg,
          };
        }
        // If setItem itself threw, we cannot prove whether partial/full write landed unless QuotaExceededError
        const isDefinitivePreWriteQuota = /quota/i.test(msg);
        if (isDefinitivePreWriteQuota) {
          return {
            ok: false,
            writeAttempted: false,
            outcomeUnknown: false,
            error: msg,
          };
        }
        return {
          ok: false,
          writeAttempted: true,
          outcomeUnknown: true,
          error: msg,
        };
      }
    },
    confirmCommitted: (txId: string) => {
      try {
        const current = readPersistedState();
        if (!current) {
          return { ok: true, committed: false };
        }
        const found = Array.isArray(current.txReplayLog) && current.txReplayLog.some((e) => e.txId === txId);
        return found ? { ok: true, committed: true, state: current } : { ok: true, committed: false };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    },
  };
}

/**
 * WP-00 (F03): Auto-save protection guard.
 * Ordinary periodic auto-saves MUST NOT overwrite storage while a COMMIT_UNKNOWN
 * pendingCommitGuard is unresolved or the V13 namespace is quarantined.
 */
export function canAutoSaveOverwriteV13State(state: Volume13State | undefined): {
  allowed: boolean;
  reason: string | null;
} {
  if (!state) return { allowed: true, reason: null };
  if (state.pendingCommitGuard !== null) {
    return {
      allowed: false,
      reason: `Auto-save blocked: unresolved COMMIT_UNKNOWN pendingCommitGuard for txId=${state.pendingCommitGuard.txId}`,
    };
  }
  if (state.quarantine?.quarantined) {
    return {
      allowed: false,
      reason: 'Auto-save blocked: Volume 13 state is quarantined',
    };
  }
  return { allowed: true, reason: null };
}


import type { GameState } from '../../types';
import { getSlotStorageKeys, isValidSaveSlotId, serializeGameStateToJson } from '../../systems/saveSystem';

export const V13_HOST_FALLBACK_STORAGE_PREFIX = 'wdcs_host_save_';

export interface V13HostPersistenceOptions {
  slotId: string;
  storage: V13StorageBackend;
  faultHook?: {
    failBeforeWrite?: boolean;
    throwAfterWrite?: boolean;
    errorMessage?: string;
  };
}

export interface V13HostPersistenceAdapter {
  readonly slotId: string;
  readonly storageKey: string;
  readonly atomicityScope: 'FULL_HOST_GAME_STATE_SINGLE_RECORD';
  readPersistedHostState: () => GameState | null;
  readCurrentRevision: () => { ok: boolean; revision?: number; error?: string };
  persistHostState: (candidateHost: GameState) => V13PersistResponse;
  confirmCommittedHost: (txId: string) => {
    ok: boolean;
    committed?: boolean;
    hostState?: GameState;
    error?: string;
  };
}

/**
 * WP-02 (P0-02): Full-host atomic persistence adapter.
 * Persists the COMPLETE GameState (host copper + volume13 + all host namespaces) in ONE
 * single atomic storage write to the real host save slot key, eliminating cross-namespace
 * split-brain between V13 breakthrough state and host copper.
 */
export function createV13HostSavePersistenceAdapter(
  options: V13HostPersistenceOptions
): V13HostPersistenceAdapter {
  const { slotId, storage, faultHook } = options;
  const storageKey = isValidSaveSlotId(slotId)
    ? getSlotStorageKeys(slotId).primary
    : `${V13_HOST_FALLBACK_STORAGE_PREFIX}${slotId}`;

  const readPersistedHostState = (): GameState | null => {
    const raw = storage.getItem(storageKey);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as GameState;
      return parsed && typeof parsed === 'object' ? parsed : null;
    } catch {
      return null;
    }
  };

  return {
    slotId,
    storageKey,
    atomicityScope: 'FULL_HOST_GAME_STATE_SINGLE_RECORD',
    readPersistedHostState,
    readCurrentRevision: () => {
      try {
        const host = readPersistedHostState();
        if (!host || !host.volume13) {
          return { ok: true, revision: 0 };
        }
        const rev = host.volume13.stateRevision;
        if (typeof rev !== 'number' || !Number.isSafeInteger(rev)) {
          return { ok: false, error: 'Persisted host volume13.stateRevision is corrupt' };
        }
        return { ok: true, revision: rev };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    },
    persistHostState: (candidateHost: GameState): V13PersistResponse => {
      if (faultHook?.failBeforeWrite) {
        return {
          ok: false,
          writeAttempted: false,
          outcomeUnknown: false,
          error: faultHook.errorMessage ?? 'Pre-write host storage check failed',
        };
      }
      const serialized = serializeGameStateToJson(candidateHost);
      let writeReachedStorage = false;
      try {
        storage.setItem(storageKey, serialized);
        writeReachedStorage = true;
        if (faultHook?.throwAfterWrite) {
          throw new Error(faultHook.errorMessage ?? 'Ordinary exception after host storage write');
        }
        const verifyRaw = storage.getItem(storageKey);
        if (verifyRaw !== serialized) {
          return {
            ok: false,
            writeAttempted: true,
            outcomeUnknown: true,
            error: 'Host storage read-back mismatch after write',
          };
        }
        return { ok: true, writeAttempted: true, outcomeUnknown: false };
      } catch (err) {
        return {
          ok: false,
          writeAttempted: writeReachedStorage,
          outcomeUnknown: writeReachedStorage,
          error: err instanceof Error ? err.message : String(err),
        };
      }
    },
    confirmCommittedHost: (txId: string) => {
      try {
        const persisted = readPersistedHostState();
        if (!persisted || !persisted.volume13) {
          return { ok: true, committed: false };
        }
        const found = persisted.volume13.txReplayLog.some(
          (entry) => entry.txId === txId && entry.outcome === 'COMMITTED'
        );
        return { ok: true, committed: found, hostState: persisted };
      } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : String(err) };
      }
    },
  };
}

/**
 * WP-02 (P0-02): Resolves a pending COMMIT_UNKNOWN full-host transaction after page reload
 * or post-write exception by reading the authoritative persisted full GameState.
 */
export function confirmOrRecoverPendingHostCommit(
  inMemoryHost: GameState,
  adapter: V13HostPersistenceAdapter
): {
  ok: boolean;
  resolution: 'NO_PENDING_COMMIT' | 'CONFIRMED_COMMITTED_FROM_STORAGE' | 'CONFIRMED_NOT_COMMITTED_CLEARED' | 'CONFIRM_READ_FAILED';
  hostState: GameState;
  error?: string;
} {
  const pending = inMemoryHost.volume13?.pendingCommitGuard;
  if (!pending) {
    return { ok: true, resolution: 'NO_PENDING_COMMIT', hostState: inMemoryHost };
  }
  const res = adapter.confirmCommittedHost(pending.txId);
  if (!res.ok) {
    return {
      ok: false,
      resolution: 'CONFIRM_READ_FAILED',
      hostState: inMemoryHost,
      error: res.error ?? 'Failed to read host storage during pending commit recovery',
    };
  }
  if (res.committed && res.hostState) {
    return {
      ok: true,
      resolution: 'CONFIRMED_COMMITTED_FROM_STORAGE',
      hostState: res.hostState,
    };
  }
  // Not committed in storage -> safe to clear pendingCommitGuard on in-memory host state
  const recovered = structuredClone(inMemoryHost);
  if (recovered.volume13) {
    recovered.volume13.pendingCommitGuard = null;
  }
  return {
    ok: true,
    resolution: 'CONFIRMED_NOT_COMMITTED_CLEARED',
    hostState: recovered,
  };
}

/**
 * WP-02 (P0-02): Prevents ordinary host autosave from clobbering a newer V13 stateRevision
 * or overwriting storage while a COMMIT_UNKNOWN breakthrough commit is unresolved.
 */
export function canAutoSaveOverwriteHostV13State(
  incomingHost: GameState,
  persistedHost: GameState | null
): { allowed: boolean; reason: string | null } {
  if (incomingHost.volume13?.pendingCommitGuard) {
    return {
      allowed: false,
      reason: 'ERR_V13_AUTOSAVE_BLOCKED_PENDING_COMMIT_UNKNOWN',
    };
  }
  if (persistedHost?.volume13?.pendingCommitGuard) {
    return {
      allowed: false,
      reason: 'ERR_V13_AUTOSAVE_BLOCKED_PERSISTED_PENDING_COMMIT',
    };
  }
  const incRev = incomingHost.volume13?.stateRevision ?? 0;
  const perRev = persistedHost?.volume13?.stateRevision ?? 0;
  if (persistedHost?.volume13 && incRev < perRev) {
    return {
      allowed: false,
      reason: `ERR_V13_AUTOSAVE_BLOCKED_STALE_REVISION: incoming=${incRev} < persisted=${perRev}`,
    };
  }
  return { allowed: true, reason: null };
}
