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
import { compactV13RepeatableReplayGuard } from '../transactions/claimLedger';
import { V13_FORMAL_PAYMENT_LEDGER_LIMIT, compactV13PermanentProofIndex } from '../economy/atomicPaymentService';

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
  // D217: Idempotent O(1) compaction of long-term repeatable replay guard & bounded ledgers
  if (normalized.repeatableReplayGuard) {
    compactV13RepeatableReplayGuard(normalized.repeatableReplayGuard);
  }
  if (
    Array.isArray(normalized.economicPaymentLedger) &&
    normalized.economicPaymentLedger.length > V13_FORMAL_PAYMENT_LEDGER_LIMIT
  ) {
    normalized.economicPaymentLedger = normalized.economicPaymentLedger.slice(-V13_FORMAL_PAYMENT_LEDGER_LIMIT);
  }
  if (normalized.economicPaymentProofIndex) {
    normalized.economicPaymentProofIndex = compactV13PermanentProofIndex(normalized.economicPaymentProofIndex);
  }
  if (
    normalized.reconstructedWorlds &&
    Array.isArray(normalized.reconstructedWorlds.worldPaymentLedger) &&
    normalized.reconstructedWorlds.worldPaymentLedger.length > V13_FORMAL_PAYMENT_LEDGER_LIMIT
  ) {
    normalized.reconstructedWorlds.worldPaymentLedger =
      normalized.reconstructedWorlds.worldPaymentLedger.slice(-V13_FORMAL_PAYMENT_LEDGER_LIMIT);
  }
  if (!isPlainObject(normalized.completionRecords)) {
    normalized.completionRecords = {};
  }
  if (!normalized.worldExploration.currentMapId) {
    normalized.worldExploration.currentMapId = 'XIII-32';
  }
  if (!isPlainObject(normalized.worldExploration.anchorLevels)) {
    normalized.worldExploration.anchorLevels = { 'ANCHOR-01': 0, 'ANCHOR-02': 0, 'ANCHOR-03': 0, 'ANCHOR-04': 0 };
  }
  if (!Array.isArray(normalized.worldExploration.discoveredHiddenNodeIds)) {
    normalized.worldExploration.discoveredHiddenNodeIds = [];
  }
  if (!isPlainObject(normalized.worldExploration.repeatableNodeCounts)) {
    normalized.worldExploration.repeatableNodeCounts = {};
  }
  if (!normalized.worldExploration.automationStatus) {
    normalized.worldExploration.automationStatus = 'IDLE';
  }
  if (normalized.worldExploration.pendingOnlineEventId === undefined) {
    normalized.worldExploration.pendingOnlineEventId = null;
  }
  if (!isPlainObject(normalized.causalTree.branchStages)) {
    normalized.causalTree.branchStages = {
      'CT-B01': 0, 'CT-B02': 0, 'CT-B03': 0, 'CT-B04': 0, 'CT-B05': 0, 'CT-B06': 0, 'CT-B07': 0,
    };
  }
  if (!isPlainObject(normalized.causalTree.formalChoices)) {
    normalized.causalTree.formalChoices = {};
  }
  if (!isPlainObject(normalized.causalTree.projectionExploredChoices)) {
    normalized.causalTree.projectionExploredChoices = {};
  }
  if (!Array.isArray(normalized.causalTree.claimedInheritances)) {
    normalized.causalTree.claimedInheritances = [];
  }
  if (!isPlainObject(normalized.daosAndFusions.daoExpMap)) {
    normalized.daosAndFusions.daoExpMap = {};
  }
  if (!isPlainObject(normalized.daosAndFusions.daoInsights)) {
    normalized.daosAndFusions.daoInsights = {};
  }
  if (!Array.isArray(normalized.daosAndFusions.clearedDaoTrials)) {
    normalized.daosAndFusions.clearedDaoTrials = [];
  }
  if (!isPlainObject(normalized.daosAndFusions.basicFusionLevels)) {
    normalized.daosAndFusions.basicFusionLevels = {};
  }
  if (!isPlainObject(normalized.daosAndFusions.activeBuild)) {
    normalized.daosAndFusions.activeBuild = { primaryDaoId: null, secondaryDaoIds: [], fusionId: null };
  }
  if (!Array.isArray(normalized.authoritiesAndProofs.unlockedAuthorities)) {
    normalized.authoritiesAndProofs.unlockedAuthorities = [];
  }
  if (!Array.isArray(normalized.authoritiesAndProofs.a4QualifiedAuthorities)) {
    normalized.authoritiesAndProofs.a4QualifiedAuthorities = [];
  }
  if (!isPlainObject(normalized.techniquesAndSkills)) {
    normalized.techniquesAndSkills = {
      techniqueLevels: {},
      skillLevels: {},
      worldExclusiveUnlockedIds: [],
    };
  }
  if (!Array.isArray(normalized.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds)) {
    normalized.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds = [];
  }
  if (!isPlainObject(normalized.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments)) {
    normalized.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments = {};
  }
  if (!Array.isArray(normalized.economicPaymentLedger)) {
    normalized.economicPaymentLedger = [];
  }
  delete normalized.quarantine;

  return {
    status: 'VALID_MIGRATED',
    state: normalized,
    blockUnsafeWriteback: false,
    diagnostics: report.diagnostics,
  };
}
