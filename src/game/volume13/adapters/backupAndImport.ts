import { V13_SCHEMA_VERSION, type Volume13State } from '../types';
import { migrateVolume13Namespace } from '../migration/migrator';
import { decryptSavePayload, SAVE_CIPHER_PREFIX } from '../../systems/saveCrypto';

export const V13_PRE_ACTIVATION_BACKUP_PREFIX = 'wdcs_v13_pre_activation_backup_';
const VALID_SLOT_ID_PATTERN = /^slot_[1-6]$/;

export interface V13StorageBackend {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export type V13BackupErrorCode =
  | 'BACKUP_INVALID_SLOT'
  | 'BACKUP_INVALID_PAYLOAD'
  | 'BACKUP_IMMUTABLE_EXISTS'
  | 'BACKUP_WRITE_FAILED'
  | 'BACKUP_VERIFY_FAILED'
  | 'BACKUP_QUOTA_EXCEEDED'
  | 'BACKUP_NOT_FOUND';

export interface V13PreActivationBackupResult {
  ok: boolean;
  backupKey: string;
  verified: boolean;
  alreadyExists?: boolean;
  idempotentMatch?: boolean;
  errorCode: V13BackupErrorCode | null;
  errorDetail: string | null;
}

export const V13_HONEST_DOWNGRADE_NOTICE =
  'v12.0.0 旧版程序无法原生识别 volume13 数据；导出前请保留自动备份，切勿使用旧版覆盖保存。' as const;

/**
 * WP-00 (F02): Real host save validation for pre-V13 backups.
 * - If payload starts with `WDCS1.`, performs REAL host decryption via `decryptSavePayload`
 *   (rejecting forged/corrupt tokens such as `WDCS1.abcd` or `WDCS1.mockpayload`!).
 * - Parses the decrypted or plain JSON payload and verifies real host save structure.
 * - Rejects any save where `volume13.unlocked === true` so an already-activated V13 save
 *   can NEVER become the first pre-V13 recovery point.
 * - Zero circular dependency (`saveCrypto.ts` does not import `volume13`).
 */
export function validateRealPreV13HostSavePayload(
  rawPayload: unknown
): { ok: boolean; reason?: string; parsedHostSave?: Record<string, unknown> } {
  if (typeof rawPayload !== 'string' || rawPayload.trim().length === 0) {
    return { ok: false, reason: 'Pre-V13 save payload must be a non-empty string' };
  }

  const trimmed = rawPayload.trim();
  let jsonText = trimmed;

  if (trimmed.startsWith(SAVE_CIPHER_PREFIX)) {
    const dec = decryptSavePayload(trimmed);
    if (!dec.ok) {
      return {
        ok: false,
        reason: `WDCS1 host save decryption failed: ${dec.reason}`,
      };
    }
    jsonText = dec.plainJson;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch {
    return { ok: false, reason: 'Pre-V13 save payload is not valid JSON after decryption' };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, reason: 'Pre-V13 host save payload must decode to a plain object' };
  }

  const obj = parsed as Record<string, unknown>;
  // Handle export envelope { state: GameState } OR direct GameState object
  const candidateState =
    typeof obj.state === 'object' && obj.state !== null && !Array.isArray(obj.state)
      ? (obj.state as Record<string, unknown>)
      : obj;

  const hostVer =
    typeof candidateState.version === 'number'
      ? candidateState.version
      : typeof candidateState.saveVersion === 'number'
        ? candidateState.saveVersion
        : null;
  const hasValidHostShape =
    hostVer !== null &&
    hostVer >= 1 &&
    hostVer <= 2 &&
    (typeof candidateState.playerName === 'string' ||
      typeof candidateState.realmIndex === 'number' ||
      (typeof candidateState.player === 'object' && candidateState.player !== null));

  if (!hasValidHostShape) {
    return {
      ok: false,
      reason: 'Decoded payload lacks required host save structural fields (saveVersion, playerName/realmIndex)',
    };
  }

  if (
    typeof candidateState.volume13 === 'object' &&
    candidateState.volume13 !== null &&
    (candidateState.volume13 as Record<string, unknown>).unlocked === true
  ) {
    return {
      ok: false,
      reason: 'Save already has volume13.unlocked=true and cannot be used as first pre-V13 backup',
    };
  }

  return { ok: true, parsedHostSave: candidateState };
}

/**
 * WP-00 (F02) + IMPL-0-R1 WP-04: Hardened pre-V13 activation backup gate.
 * - Enforces valid 6-slot isolation (`slot_1` .. `slot_6`).
 * - Validates REAL host save decryption & structure before touching storage.
 * - Protects the first valid pre-V13 recovery point from being overwritten by a different payload
 *   (immutable first recovery point), while allowing idempotent retry of the exact identical payload.
 * - Never corrupts an existing valid backup on any failure.
 */
export function createAndVerifyPreV13Backup(
  slotId: string,
  rawPreV13SavePayload: string,
  storage: V13StorageBackend
): V13PreActivationBackupResult {
  const backupKey = `${V13_PRE_ACTIVATION_BACKUP_PREFIX}${slotId}`;

  if (typeof slotId !== 'string' || !VALID_SLOT_ID_PATTERN.test(slotId)) {
    return {
      ok: false,
      backupKey,
      verified: false,
      errorCode: 'BACKUP_INVALID_SLOT',
      errorDetail: `Invalid save slotId "${String(slotId)}"; expected slot_1..slot_6`,
    };
  }

  const payloadCheck = validateRealPreV13HostSavePayload(rawPreV13SavePayload);
  if (!payloadCheck.ok) {
    return {
      ok: false,
      backupKey,
      verified: false,
      errorCode: 'BACKUP_INVALID_PAYLOAD',
      errorDetail: payloadCheck.reason ?? 'Invalid pre-V13 save payload',
    };
  }

  // Check for existing immutable first recovery point BEFORE writing
  let existing: string | null = null;
  try {
    existing = storage.getItem(backupKey);
  } catch (err) {
    return {
      ok: false,
      backupKey,
      verified: false,
      errorCode: 'BACKUP_VERIFY_FAILED',
      errorDetail: err instanceof Error ? err.message : String(err),
    };
  }

  if (existing !== null && validateRealPreV13HostSavePayload(existing).ok) {
    if (existing === rawPreV13SavePayload) {
      return {
        ok: true,
        backupKey,
        verified: true,
        alreadyExists: true,
        idempotentMatch: true,
        errorCode: null,
        errorDetail: null,
      };
    }
    return {
      ok: false,
      backupKey,
      verified: true,
      alreadyExists: true,
      idempotentMatch: false,
      errorCode: 'BACKUP_IMMUTABLE_EXISTS',
      errorDetail: `Immutable first pre-V13 backup already exists for ${slotId} and cannot be overwritten`,
    };
  }

  try {
    storage.setItem(backupKey, rawPreV13SavePayload);
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const isQuota = /quota/i.test(msg);
    return {
      ok: false,
      backupKey,
      verified: false,
      errorCode: isQuota ? 'BACKUP_QUOTA_EXCEEDED' : 'BACKUP_WRITE_FAILED',
      errorDetail: msg,
    };
  }

  try {
    const readBack = storage.getItem(backupKey);
    if (readBack !== rawPreV13SavePayload) {
      return {
        ok: false,
        backupKey,
        verified: false,
        errorCode: 'BACKUP_VERIFY_FAILED',
        errorDetail: 'Read-back payload mismatch after backup write',
      };
    }
    return {
      ok: true,
      backupKey,
      verified: true,
      alreadyExists: false,
      idempotentMatch: false,
      errorCode: null,
      errorDetail: null,
    };
  } catch (err) {
    return {
      ok: false,
      backupKey,
      verified: false,
      errorCode: 'BACKUP_VERIFY_FAILED',
      errorDetail: err instanceof Error ? err.message : String(err),
    };
  }
}

export const createPreV13ActivationBackup = createAndVerifyPreV13Backup;

/**
 * WP-00 (F02): Reads and validates a stored pre-V13 recovery point for restoration.
 */
export function restorePreV13ActivationBackup(
  slotId: string,
  storage: V13StorageBackend
): {
  ok: boolean;
  backupKey: string;
  rawPayload: string | null;
  parsedHostSave: Record<string, unknown> | null;
  errorCode: V13BackupErrorCode | null;
  errorDetail: string | null;
} {
  const backupKey = `${V13_PRE_ACTIVATION_BACKUP_PREFIX}${slotId}`;
  if (typeof slotId !== 'string' || !VALID_SLOT_ID_PATTERN.test(slotId)) {
    return {
      ok: false,
      backupKey,
      rawPayload: null,
      parsedHostSave: null,
      errorCode: 'BACKUP_INVALID_SLOT',
      errorDetail: `Invalid save slotId "${String(slotId)}"`,
    };
  }
  const raw = storage.getItem(backupKey);
  if (raw === null) {
    return {
      ok: false,
      backupKey,
      rawPayload: null,
      parsedHostSave: null,
      errorCode: 'BACKUP_NOT_FOUND',
      errorDetail: `No pre-V13 backup found for ${slotId}`,
    };
  }
  const check = validateRealPreV13HostSavePayload(raw);
  if (!check.ok || !check.parsedHostSave) {
    return {
      ok: false,
      backupKey,
      rawPayload: null,
      parsedHostSave: null,
      errorCode: 'BACKUP_INVALID_PAYLOAD',
      errorDetail: check.reason ?? 'Stored backup payload failed host validation',
    };
  }
  return {
    ok: true,
    backupKey,
    rawPayload: raw,
    parsedHostSave: check.parsedHostSave,
    errorCode: null,
    errorDetail: null,
  };
}

export interface V13ImportInspectionResult {
  hasVolume13: boolean;
  supported: boolean;
  schemaVersion: number | null;
  blockImport: boolean;
  reason: string | null;
  migratedState: Volume13State | undefined;
}

/**
 * Inspects imported save payload for Volume 13 version & boundary safety.
 */
export function inspectV13ImportPayload(rawVolume13: unknown): V13ImportInspectionResult {
  if (rawVolume13 === undefined) {
    return {
      hasVolume13: false,
      supported: true,
      schemaVersion: null,
      blockImport: false,
      reason: null,
      migratedState: undefined,
    };
  }

  if (rawVolume13 === null) {
    const mig = migrateVolume13Namespace(null);
    return {
      hasVolume13: true,
      supported: false,
      schemaVersion: null,
      blockImport: true,
      reason: 'ERR_V13_EXPLICIT_NULL_NAMESPACE',
      migratedState: mig.state,
    };
  }

  const detectedVer =
    typeof rawVolume13 === 'object' &&
    rawVolume13 !== null &&
    typeof (rawVolume13 as Record<string, unknown>).schemaVersion === 'number'
      ? ((rawVolume13 as Record<string, unknown>).schemaVersion as number)
      : null;

  if (detectedVer !== null && detectedVer > V13_SCHEMA_VERSION) {
    return {
      hasVolume13: true,
      supported: false,
      schemaVersion: detectedVer,
      blockImport: true,
      reason: `Unsupported Volume 13 schemaVersion=${detectedVer} (max supported=${V13_SCHEMA_VERSION})`,
      migratedState: undefined,
    };
  }

  const mig = migrateVolume13Namespace(rawVolume13);
  if (mig.status === 'QUARANTINED_CORRUPT_OR_UNSUPPORTED') {
    return {
      hasVolume13: true,
      supported: false,
      schemaVersion: detectedVer,
      blockImport: true,
      reason: mig.diagnostics.map((d) => d.code).join(', '),
      migratedState: mig.state,
    };
  }

  return {
    hasVolume13: true,
    supported: true,
    schemaVersion: mig.state?.schemaVersion ?? V13_SCHEMA_VERSION,
    blockImport: false,
    reason: null,
    migratedState: mig.state,
  };
}
