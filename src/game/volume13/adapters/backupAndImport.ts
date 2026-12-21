import { V13_SCHEMA_VERSION, type Volume13State } from '../types';
import { migrateVolume13Namespace } from '../migration/migrator';

export const V13_PRE_ACTIVATION_BACKUP_PREFIX = 'wdcs_v13_pre_activation_backup_';
const VALID_SLOT_ID_PATTERN = /^slot_[1-6]$/;
const HOST_SAVE_CIPHER_PREFIX = 'WDCS1.';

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
  | 'BACKUP_QUOTA_EXCEEDED';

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
 * Validates that a candidate pre-V13 save payload is non-empty, structurally valid
 * (either WDCS1. encrypted cipher string or valid JSON host save object), and NOT
 * already unlocked in Volume 13.
 */
function validatePreV13SavePayload(rawPayload: unknown): { ok: boolean; reason?: string } {
  if (typeof rawPayload !== 'string' || rawPayload.trim().length === 0) {
    return { ok: false, reason: 'Pre-V13 save payload must be a non-empty string' };
  }

  const trimmed = rawPayload.trim();
  if (trimmed.startsWith(HOST_SAVE_CIPHER_PREFIX)) {
    const body = trimmed.slice(HOST_SAVE_CIPHER_PREFIX.length);
    if (body.length < 4) {
      return { ok: false, reason: 'Encrypted WDCS1 payload body is too short or corrupted' };
    }
    return { ok: true };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    return { ok: false, reason: 'Pre-V13 save payload is neither valid WDCS1 cipher nor valid JSON' };
  }

  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    return { ok: false, reason: 'Pre-V13 JSON save payload must be a non-null plain object' };
  }

  const obj = parsed as Record<string, unknown>;
  const hasHostAnchor =
    typeof obj.saveVersion === 'number' ||
    typeof obj.playerName === 'string' ||
    typeof obj.realmIndex === 'number' ||
    (typeof obj.player === 'object' && obj.player !== null);

  if (!hasHostAnchor) {
    return { ok: false, reason: 'Pre-V13 JSON payload lacks recognizable host save fields' };
  }

  if (
    typeof obj.volume13 === 'object' &&
    obj.volume13 !== null &&
    (obj.volume13 as Record<string, unknown>).unlocked === true
  ) {
    return { ok: false, reason: 'Payload already has volume13.unlocked=true; cannot use as pre-V13 backup' };
  }

  return { ok: true };
}

/**
 * WP-04 (P1-02): Hardened pre-V13 activation backup gate.
 * - Enforces valid 6-slot isolation (`slot_1` .. `slot_6`).
 * - Validates host save payload before touching storage.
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

  const payloadCheck = validatePreV13SavePayload(rawPreV13SavePayload);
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

  if (existing !== null && validatePreV13SavePayload(existing).ok) {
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

export interface V13ImportInspectionResult {
  hasVolume13: boolean;
  supported: boolean;
  schemaVersion: number | null;
  blockImport: boolean;
  reason: string | null;
  migratedState: Volume13State | undefined;
}

/**
 * WP-04 (P1-02): Inspects imported save payload for Volume 13 version & boundary safety.
 * - Legacy saves without `volume13` (`undefined`) pass cleanly with `hasVolume13=false, supported=true`.
 * - Explicit `volume13: null` is NOT treated as legacy absent; it is blocked as `ERR_V13_EXPLICIT_NULL_NAMESPACE`.
 * - Future unknown `schemaVersion > 1` or corrupted permanent V13 fields are blocked from destructive overwrite.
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

export const createPreV13ActivationBackup = createAndVerifyPreV13Backup;
