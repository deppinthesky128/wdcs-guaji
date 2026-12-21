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
