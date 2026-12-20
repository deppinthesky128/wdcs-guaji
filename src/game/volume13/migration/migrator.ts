import {
  V13_TX_REPLAY_LOG_LIMIT,
  type Volume13State,
  type V13CorruptionDiagnostic,
} from '../types';
import {
  createDefaultVolume13State,
  createFreshCombatTransient,
  createDefaultUiPreferences,
  cloneVolume13State,
} from '../state/defaultState';
import { validateVolume13State } from '../validation/validator';

export interface V13MigrationResult {
  status: 'ABSENT_LEGACY_SAFE' | 'VALID_MIGRATED' | 'QUARANTINED_CORRUPT_OR_UNSUPPORTED';
  state: Volume13State | undefined;
  blockUnsafeWriteback: boolean;
  diagnostics: V13CorruptionDiagnostic[];
}

/**
 * Safely migrates/normalizes the optional `volume13` namespace on save load.
 *
 * Strict guarantees:
 * 1. Legacy saves without `volume13` return `state: undefined` — NEVER auto-activating V13.
 * 2. Unknown future `schemaVersion` or corrupted permanent fields are QUARANTINED with raw payload preserved,
 *    blocking unsafe writeback and NEVER silently zeroing, deleting, or truncating permanent rights.
 * 3. `combatTransient` is always cleanly reset on load (aborting stale FB01 attempts); `uiPreferences` safely rebuilt.
 */
export function migrateVolume13Namespace(raw: unknown): V13MigrationResult {
  if (raw === undefined || raw === null) {
    return {
      status: 'ABSENT_LEGACY_SAFE',
      state: undefined,
      blockUnsafeWriteback: false,
      diagnostics: [],
    };
  }

  const report = validateVolume13State(raw);
  if (!report.ok) {
    const quarantinedShell = createDefaultVolume13State();
    quarantinedShell.unlocked = false;
    quarantinedShell.quarantine = {
      quarantined: true,
      reason: report.diagnostics.filter((d) => d.severity === 'FATAL_QUARANTINE').map((d) => d.code).join(', '),
      preserveRawPayload: JSON.parse(JSON.stringify(raw)),
      diagnostics: report.diagnostics,
      blockUnsafeWriteback: true,
    };
    return {
      status: 'QUARANTINED_CORRUPT_OR_UNSUPPORTED',
      state: quarantinedShell,
      blockUnsafeWriteback: true,
      diagnostics: report.diagnostics,
    };
  }

  const normalized = cloneVolume13State(raw as Volume13State);
  // Always reset combat transient cleanly on load / reload (WP-04 & FB01 abnormal reload contract)
  normalized.combatTransient = createFreshCombatTransient();
  // Safely rebuild UI preferences if missing or malformed
  if (!normalized.uiPreferences || typeof normalized.uiPreferences !== 'object') {
    normalized.uiPreferences = createDefaultUiPreferences();
  }
  // Cap rebuildable txReplayLog to 512 entries while NEVER touching permanentClaims
  if (!Array.isArray(normalized.txReplayLog)) {
    normalized.txReplayLog = [];
  } else if (normalized.txReplayLog.length > V13_TX_REPLAY_LOG_LIMIT) {
    normalized.txReplayLog = normalized.txReplayLog.slice(-V13_TX_REPLAY_LOG_LIMIT);
  }
  delete normalized.quarantine;

  return {
    status: 'VALID_MIGRATED',
    state: normalized,
    blockUnsafeWriteback: false,
    diagnostics: report.diagnostics,
  };
}
