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
import { validateVolume13State, isPlainObject } from '../validation/validator';

export interface V13MigrationResult {
  status: 'ABSENT_LEGACY_SAFE' | 'VALID_MIGRATED' | 'QUARANTINED_CORRUPT_OR_UNSUPPORTED';
  state: Volume13State | undefined;
  blockUnsafeWriteback: boolean;
  diagnostics: V13CorruptionDiagnostic[];
}

/**
 * Safely migrates/normalizes the optional `volume13` namespace on save load.
 *
 * Strict guarantees (WP-01 & WP-04):
 * 1. Truly absent `volume13` (`undefined`) returns `ABSENT_LEGACY_SAFE` — NEVER auto-activates V13.
 * 2. Explicit `volume13: null` is QUARANTINED (`ERR_V13_EXPLICIT_NULL_NAMESPACE`) and NEVER silently discarded!
 * 3. Unknown future `schemaVersion` or corrupted permanent fields are QUARANTINED with raw payload preserved.
 * 4. `combatTransient` is always cleanly reset on load; `uiPreferences` safely rebuilt.
 */
export function migrateVolume13Namespace(raw: unknown): V13MigrationResult {
  if (raw === undefined) {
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
      preserveRawPayload: raw === null ? null : JSON.parse(JSON.stringify(raw)),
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
  normalized.combatTransient = createFreshCombatTransient();
  if (!isPlainObject(normalized.uiPreferences)) {
    normalized.uiPreferences = createDefaultUiPreferences();
  }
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
