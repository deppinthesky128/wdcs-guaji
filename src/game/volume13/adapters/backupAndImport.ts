import { V13_SCHEMA_VERSION, type Volume13State } from '../types';
import { migrateVolume13Namespace } from '../migration/migrator';

export const V13_PRE_ACTIVATION_BACKUP_PREFIX = 'wdcs_v13_pre_activation_backup_';

export interface V13StorageBackend {
  getItem: (key: string) => string | null;
  setItem: (key: string, value: string) => void;
}

export interface V13PreActivationBackupResult {
  ok: boolean;
  backupKey: string;
  verified: boolean;
  errorCode: 'BACKUP_WRITE_FAILED' | 'BACKUP_VERIFY_FAILED' | 'BACKUP_QUOTA_EXCEEDED' | null;
  errorDetail: string | null;
}

export const V13_HONEST_DOWNGRADE_NOTICE =
  'v12.0.0 旧版程序无法原生识别 volume13 数据；导出前请保留自动备份，切勿使用旧版覆盖保存。' as const;

/**
 * WP-05: Pre-V13 activation backup gate.
 * Must successfully persist AND read-back verify the pre-V13 snapshot BEFORE future activation may proceed.
 * Any write error, quota error, or read-back mismatch blocks activation cleanly.
 */
export function createAndVerifyPreV13Backup(
  slotId: string,
  rawPreV13SavePayload: string,
  storage: V13StorageBackend
): V13PreActivationBackupResult {
  const backupKey = `${V13_PRE_ACTIVATION_BACKUP_PREFIX}${slotId}`;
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
 * WP-05: Inspects imported save payload for Volume 13 version safety.
 * - Legacy saves without `volume13` pass cleanly with `hasVolume13=false, supported=true`.
 * - Future unknown `schemaVersion > 1` or corrupted permanent V13 fields are blocked from destructive overwrite.
 */
export function inspectV13ImportPayload(rawVolume13: unknown): V13ImportInspectionResult {
  if (rawVolume13 === undefined || rawVolume13 === null) {
    return {
      hasVolume13: false,
      supported: true,
      schemaVersion: null,
      blockImport: false,
      reason: null,
      migratedState: undefined,
    };
  }

  const detectedVer =
    typeof rawVolume13 === 'object' && rawVolume13 !== null && typeof (rawVolume13 as Record<string, unknown>).schemaVersion === 'number'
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
