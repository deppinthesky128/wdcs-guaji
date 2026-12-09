import { MAPS } from '../data/maps';
import { LEGEND_CHARACTERS } from '../data/worldLore';
import { GameState } from '../types';
import { toggleModPack } from './characterAppearanceSystem';
import { addItemToInventory } from './inventorySystem';
import { isModEnabled, MOD_PACKS } from './modSystem';
import { appendLog } from './questSystem';
import {
  getSaveSlotIndex,
  getSlotStorageKeys,
  inspectSlotBadEndingProtection,
  isValidSaveSlotId,
  parseSaveJson,
  SaveSlotId,
  serializeGameStateToJson,
} from './saveSystem';
import { decryptSavePayload, encryptSavePayload, isEncryptedSaveToken } from './saveCrypto';
import {
  checkGlobalStateMutationAllowed,
  getDeterministicStateNow,
  isValidNowTimestamp,
} from './volume12System';

export interface CdkDefinition {
  code: string;
  title: string;
  description: string;
  copper?: number;
  spiritStones?: number;
  cultivationXp?: number;
  items?: { itemId: string; count: number }[];
  requiresMod?: boolean;
}

export const CDK_DEFINITIONS: Record<string, CdkDefinition> = {
  WUDAO2026: {
    code: 'WUDAO2026',
    title: '武道启程礼',
    description: '铜钱 +1,500、烤肉 ×10、聚气散 ×3',
    copper: 1500,
    items: [
      { itemId: 'food_roast_meat', count: 10 },
      { itemId: 'pill_qi_gather', count: 3 },
    ],
  },
  CHANGSHENG: {
    code: 'CHANGSHENG',
    title: '长生问道补给',
    description: '铜钱 +3,000、灵石 +15、修为 +5,000、九花玉露丸 ×5',
    copper: 3000,
    spiritStones: 15,
    cultivationXp: 5000,
    items: [{ itemId: 'potion_major_heal', count: 5 }],
  },
  JIANXIA888: {
    code: 'JIANXIA888',
    title: '剑侠江湖补给',
    description: '铜钱 +2,200、青铜矿石 ×10、止血草 ×10、淬体灵液 ×2',
    copper: 2200,
    items: [
      { itemId: 'ore_copper', count: 10 },
      { itemId: 'herb_blood_grass', count: 10 },
      { itemId: 'pill_body_temper', count: 2 },
    ],
  },
  SHICUN666: {
    code: 'SHICUN666',
    title: '石村大荒行囊礼',
    description: '需开启 Mod：太古凶兽骨 ×4、赤血宝药 ×3、荒血锻体丹 ×2',
    copper: 8000,
    requiresMod: true,
    items: [
      { itemId: 'mat_wilderness_bone', count: 4 },
      { itemId: 'herb_baiduan_elixir', count: 3 },
      { itemId: 'pill_wilderness_blood', count: 2 },
    ],
  },
};

export const DEV_CDK_CODE = 'eccoo';
export const FORCE_ENABLE_MOD_CDK_CODE = '三十年河东三十年河西，莫欺少年穷';
export const OFFLINE_DEMO_CDK_CODE = '冰菓！！！';
export const DEV_BACKUP_STORAGE_KEY = 'wudao_changshenglu_dev_sandbox_backup_v1';

export function redeemCdkCode(
  state: GameState,
  rawCode: string,
  now?: number
): {
  ok: boolean;
  unlockedDevMode?: boolean;
  forceEnabledMod?: boolean;
  unlockedOfflineDemo?: boolean;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '兑换礼码', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const trimmed = rawCode.trim();
  if (!trimmed) {
    return { ok: false, message: '请输入有效的兑换码。' };
  }

  // Hidden developer diagnostics unlock code (exact match case-insensitive 'eccoo')
  if (trimmed.toLowerCase() === DEV_CDK_CODE) {
    state.devModeUnlocked = true;
    const msg = '已解锁隐藏【开发诊断】模式！左侧导航已新增「开发诊断」入口（沙盒操作与正式存档严格隔离）。';
    appendLog(state, 'system', msg, 'rare');
    return { ok: true, unlockedDevMode: true, message: msg };
  }

  // Hidden force-enable Mod CDK (bypasses realm freeze lock state)
  if (trimmed === FORCE_ENABLE_MOD_CDK_CODE) {
    const res = toggleModPack(state, 'perfect_zhetian', true, { bypassRealmLock: true });
    if (!res.ok) {
      return { ok: false, message: res.message };
    }
    const msg = `隐藏兑换码生效！已强行启用【${MOD_PACKS.perfect_zhetian.name}】Mod 扩展包（无视当前锁定状态）。`;
    appendLog(state, 'system', msg, 'rare');
    return { ok: true, forceEnabledMod: true, message: msg };
  }

  // Hidden unlock CDK for 1-hour offline simulation demo button
  if (trimmed === OFFLINE_DEMO_CDK_CODE) {
    state.offlineDemoUnlocked = true;
    const msg = '隐藏兑换码生效！当前存档已解锁「体验 1 小时闭关速演」按钮。';
    appendLog(state, 'system', msg, 'rare');
    return { ok: true, unlockedOfflineDemo: true, message: msg };
  }

  const normalized = trimmed.toUpperCase();
  const def = CDK_DEFINITIONS[normalized];
  if (!def) {
    return { ok: false, message: '兑换码无效或已过期，请核对后重试。' };
  }

  if (!state.redeemedCdks) state.redeemedCdks = [];
  if (state.redeemedCdks.includes(normalized)) {
    return { ok: false, message: `兑换码【${normalized}】已领取过，不可重复兑换。` };
  }

  if (def.requiresMod && !isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      message: `兑换码【${normalized}】包含扩展包物资，请先在上方启用《完美世界 × 遮天》Mod 后再兑换。`,
    };
  }

  state.redeemedCdks.push(normalized);
  if (def.copper) state.copper += def.copper;
  if (def.spiritStones) state.spiritRoot.spiritStones += def.spiritStones;
  if (def.cultivationXp) state.cultivationXp += def.cultivationXp;
  for (const it of def.items ?? []) {
    addItemToInventory(state, it.itemId, it.count);
  }

  const msg = `兑换成功【${def.title}】：${def.description}！`;
  appendLog(state, 'loot', msg, 'gold');
  return { ok: true, message: msg };
}

export interface SaveIntegrityCheckItem {
  id: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export function runSaveIntegrityAudit(
  state: GameState,
  slotId?: SaveSlotId | null
): SaveIntegrityCheckItem[] {
  const checks: SaveIntegrityCheckItem[] = [];
  const slotPrefix = slotId && isValidSaveSlotId(slotId) ? `槽位 ${getSaveSlotIndex(slotId)} (${slotId}) · ` : '';

  checks.push({
    id: 'save_id',
    label: '存档标识与版本号',
    status: state.saveId && state.version >= 1 ? 'pass' : 'fail',
    detail: `${slotPrefix}saveId=${state.saveId || '缺失'} · version=v${state.version}`,
  });

  const modEnabled = isModEnabled(state, 'perfect_zhetian');
  const modMeta = state.modConfig?.installedMods?.perfect_zhetian;
  checks.push({
    id: 'mod_isolation',
    label: 'Mod 扩展包与基础存档隔离',
    status: state.modConfig && state.modSaves ? 'pass' : 'warn',
    detail: `状态=${modEnabled ? '已启用' : '已停用'} · Mod版本=${modMeta?.version ?? MOD_PACKS.perfect_zhetian.version} · 分桶备份=${state.modSaves?.perfect_zhetian ? '已建立' : '待首次切换/同步'}`,
  });

  const hasValidNumbers =
    Number.isFinite(state.copper) &&
    Number.isFinite(state.cultivationXp) &&
    Number.isFinite(state.currentHp) &&
    Number.isFinite(state.currentQi);
  checks.push({
    id: 'numeric_health',
    label: '核心数值合法性（无 NaN/Infinity）',
    status: hasValidNumbers ? 'pass' : 'fail',
    detail: hasValidNumbers ? '气血、真气、修为与铜钱全部正常' : '检测到异常数值，请修复存档',
  });

  const allCharsRegistered = LEGEND_CHARACTERS.every(
    (c) => typeof (state.lore?.characterStages?.[c.id] ?? 0) === 'number'
  );
  checks.push({
    id: 'character_stages',
    label: '18 位古史人物揭示阶段完整性',
    status: allCharsRegistered ? 'pass' : 'warn',
    detail: `已登记 ${LEGEND_CHARACTERS.length} 位人物，揭示≥1阶共 ${LEGEND_CHARACTERS.filter((c) => (state.lore?.characterStages?.[c.id] ?? 0) >= 1).length} 位`,
  });

  const activeMapSafe = modEnabled || !MAPS[state.currentMapId]?.modId;
  checks.push({
    id: 'map_safety',
    label: '当前地图与活动安全性',
    status: activeMapSafe ? 'pass' : 'fail',
    detail: `currentMap=${state.currentMapId} · activity=${state.activity.type}`,
  });

  const pityCount = Object.keys(state.pityCounters ?? {}).length;
  checks.push({
    id: 'pity_persistence',
    label: '掉落保底计数器持久化',
    status: state.pityCounters ? 'pass' : 'warn',
    detail: `当前已追踪 ${pityCount} 条保底记录`,
  });

  const kpStage = state.tenFiends?.entries?.kunpeng?.stage ?? 0;
  checks.push({
    id: 'stage6_systems',
    label: '第二卷十凶传承与战斗流派完整性',
    status: state.tenFiends && state.combatBuild ? 'pass' : 'warn',
    detail: `当前流派=${state.combatBuild?.activeStyleId ?? '未初始化'} · 方案数=${state.combatBuild?.presets?.length ?? 0} · 鲲鹏阶位=${kpStage}/5`,
  });

  checks.push({
    id: 'offline_autosave',
    label: '离线结算与自动存档防重',
    status: state.offlineMeta && state.autoSaveMeta ? 'pass' : 'warn',
    detail: `自动存档次数=${state.autoSaveMeta?.saveCount ?? 0} · 最近离线结算=${state.offlineMeta?.lastDurationSec ?? 0}秒`,
  });

  return checks;
}

export interface DevSandboxBackupEnvelope {
  kind: 'wdcs_dev_sandbox_backup';
  backupVersion: 2 | 3;
  slotId?: SaveSlotId;
  sourceSaveId: string;
  createdAt: number;
  payload: string;
}

export function cloneStateForSandbox(state: GameState): GameState {
  return structuredClone(state);
}

type SandboxEnvelopeCheckResult =
  | {
      kind: 'valid_envelope';
      envelope: DevSandboxBackupEnvelope;
      state: GameState;
    }
  | {
      kind: 'invalid_envelope';
      reason: string;
      sourceSaveId?: string;
      slotId?: SaveSlotId;
    }
  | {
      kind: 'legacy_valid';
      state: GameState;
    }
  | {
      kind: 'corrupted_other';
      reason: string;
    };

function getDiagStorageOrNull(): Storage | null {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) return null;
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function inspectSandboxBackupRaw(
  raw: string,
  requiredSlotId?: SaveSlotId,
  now?: number
): SandboxEnvelopeCheckResult {
  try {
    const trimmed = raw.trim();
    if (!trimmed) {
      return { kind: 'corrupted_other', reason: 'sandbox_backup_empty' };
    }

    if (trimmed.startsWith('{')) {
      let parsedObj: Partial<DevSandboxBackupEnvelope> | null = null;
      try {
        parsedObj = JSON.parse(trimmed) as Partial<DevSandboxBackupEnvelope> | null;
      } catch {
        return { kind: 'corrupted_other', reason: 'sandbox_backup_invalid_json' };
      }

      if (parsedObj && typeof parsedObj === 'object' && parsedObj.kind === 'wdcs_dev_sandbox_backup') {
        const srcId =
          typeof parsedObj.sourceSaveId === 'string' && parsedObj.sourceSaveId.trim()
            ? parsedObj.sourceSaveId
            : undefined;
        const envSlotId = parsedObj.slotId;
        if (parsedObj.backupVersion !== 2 && parsedObj.backupVersion !== 3) {
          return {
            kind: 'invalid_envelope',
            sourceSaveId: srcId,
            reason: `unsupported_sandbox_envelope_version:${String(parsedObj.backupVersion)}`,
          };
        }
        if (parsedObj.backupVersion === 3) {
          if (!isValidSaveSlotId(envSlotId)) {
            return {
              kind: 'invalid_envelope',
              sourceSaveId: srcId,
              reason: `invalid_sandbox_envelope_slot_id:${String(envSlotId)}`,
            };
          }
          if (requiredSlotId && envSlotId !== requiredSlotId) {
            return {
              kind: 'invalid_envelope',
              sourceSaveId: srcId,
              slotId: envSlotId,
              reason: `sandbox_slot_id_mismatch:${envSlotId}!=${requiredSlotId}`,
            };
          }
        } else if (requiredSlotId) {
          return {
            kind: 'invalid_envelope',
            sourceSaveId: srcId,
            reason: 'slot_sandbox_requires_v3_envelope_with_slot_id',
          };
        }
        if (!srcId || typeof parsedObj.payload !== 'string') {
          return {
            kind: 'invalid_envelope',
            sourceSaveId: srcId,
            reason: 'malformed_sandbox_envelope_fields',
          };
        }
        if (!isEncryptedSaveToken(parsedObj.payload)) {
          return {
            kind: 'invalid_envelope',
            sourceSaveId: srcId,
            reason: 'sandbox_payload_not_encrypted_wdcs1',
          };
        }
        const dec = decryptSavePayload(parsedObj.payload);
        if (!dec.ok) {
          return {
            kind: 'invalid_envelope',
            sourceSaveId: srcId,
            reason: `sandbox_decrypt_failed:${dec.reason}`,
          };
        }
        const resolvedNow = isValidNowTimestamp(now)
          ? now
          : isValidNowTimestamp(parsedObj.createdAt)
            ? parsedObj.createdAt
            : 1_700_000_000_000;
        const restored = parseSaveJson(dec.plainJson, resolvedNow);
        if (!restored) {
          return {
            kind: 'invalid_envelope',
            sourceSaveId: srcId,
            reason: 'sandbox_decrypted_json_corrupted',
          };
        }
        if (restored.saveId !== srcId) {
          return {
            kind: 'invalid_envelope',
            sourceSaveId: srcId,
            reason: `sandbox_inner_save_id_mismatch:${restored.saveId}!=${srcId}`,
          };
        }
        return {
          kind: 'valid_envelope',
          envelope: parsedObj as DevSandboxBackupEnvelope,
          state: restored,
        };
      }
    }

    if (requiredSlotId) {
      return {
        kind: 'corrupted_other',
        reason: 'slot_sandbox_rejects_unbound_legacy_payload',
      };
    }

    // Legacy compatibility fallback: strictly validate via parseSaveJson (never raw cast)
    const legacyNow = isValidNowTimestamp(now) ? now : 1_700_000_000_000;
    const legacy = parseSaveJson(trimmed, legacyNow);
    if (legacy) {
      return { kind: 'legacy_valid', state: legacy };
    }
    return { kind: 'corrupted_other', reason: 'sandbox_legacy_or_unknown_corrupted' };
  } catch (err) {
    return {
      kind: 'corrupted_other',
      reason: err instanceof Error ? err.message : 'sandbox_inspect_failed',
    };
  }
}

function hasSandboxBackupAtKey(
  storageKey: string,
  expectedSaveId?: string,
  requiredSlotId?: SaveSlotId
): boolean {
  try {
    const storage = getDiagStorageOrNull();
    if (!storage) return false;
    const raw = storage.getItem(storageKey);
    if (!raw) return false;
    const inspected = inspectSandboxBackupRaw(raw, requiredSlotId);
    if (inspected.kind === 'valid_envelope') {
      if (requiredSlotId && inspected.envelope.slotId !== requiredSlotId) {
        return false;
      }
      if (expectedSaveId && inspected.envelope.sourceSaveId !== expectedSaveId) {
        return false;
      }
      return true;
    }
    if (!requiredSlotId && inspected.kind === 'legacy_valid') {
      if (expectedSaveId && inspected.state.saveId !== expectedSaveId) {
        return false;
      }
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

function saveSandboxBackupAtKey(
  storageKey: string,
  state: GameState,
  slotId?: SaveSlotId
): { ok: boolean; reason?: string } {
  try {
    const storage = getDiagStorageOrNull();
    if (!storage) return { ok: false, reason: 'localStorage_unavailable' };
    if (!state || typeof state.saveId !== 'string' || !state.saveId.trim()) {
      return { ok: false, reason: 'invalid_state_missing_save_id' };
    }

    const existingRaw = storage.getItem(storageKey);
    if (existingRaw !== null) {
      const inspected = inspectSandboxBackupRaw(existingRaw, slotId);
      if (inspected.kind === 'valid_envelope') {
        if (
          inspected.envelope.sourceSaveId === state.saveId &&
          (!slotId || inspected.envelope.slotId === slotId)
        ) {
          // Only reuse existing same-(slotId, saveId) backup AFTER full version/decrypt/schema/identity verification
          return { ok: true };
        }
        return {
          ok: false,
          reason: `existing_sandbox_backup_save_id_conflict:${inspected.envelope.sourceSaveId}`,
        };
      }
      if (inspected.kind === 'invalid_envelope') {
        return {
          ok: false,
          reason: `existing_sandbox_backup_invalid_refused_reuse:${inspected.reason}`,
        };
      }
      if (inspected.kind === 'legacy_valid') {
        if (!slotId && inspected.state.saveId === state.saveId) {
          return { ok: true };
        }
        return {
          ok: false,
          reason: slotId
            ? `existing_sandbox_backup_unbound_legacy_conflict:${inspected.state.saveId}`
            : `existing_sandbox_backup_save_id_conflict:${inspected.state.saveId}`,
        };
      }
      return {
        ok: false,
        reason: `existing_sandbox_backup_corrupted_refused_reuse:${inspected.reason}`,
      };
    }

    const createdTs = getDeterministicStateNow(state);
    const plainJson = serializeGameStateToJson(state);
    const encryptedPayload = encryptSavePayload(plainJson);
    const envelope: DevSandboxBackupEnvelope = slotId
      ? {
          kind: 'wdcs_dev_sandbox_backup',
          backupVersion: 3,
          slotId,
          sourceSaveId: state.saveId,
          createdAt: createdTs,
          payload: encryptedPayload,
        }
      : {
          kind: 'wdcs_dev_sandbox_backup',
          backupVersion: 2,
          sourceSaveId: state.saveId,
          createdAt: createdTs,
          payload: encryptedPayload,
        };
    const serialized = JSON.stringify(envelope);
    storage.setItem(storageKey, serialized);
    const readback = storage.getItem(storageKey);
    if (readback !== serialized) {
      try {
        storage.removeItem(storageKey);
      } catch {
        // ignore rollback cleanup
      }
      return { ok: false, reason: 'sandbox_backup_readback_mismatch' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'sandbox_backup_write_failed',
    };
  }
}

function restoreSandboxBackupAtKey(
  storageKey: string,
  expectedSaveId?: string,
  requiredSlotId?: SaveSlotId,
  now?: number
): GameState | null {
  try {
    const storage = getDiagStorageOrNull();
    if (!storage) return null;
    const raw = storage.getItem(storageKey);
    if (!raw) return null;

    const inspected = inspectSandboxBackupRaw(raw, requiredSlotId, now);
    if (inspected.kind === 'valid_envelope') {
      if (requiredSlotId && inspected.envelope.slotId !== requiredSlotId) {
        return null;
      }
      if (expectedSaveId && inspected.envelope.sourceSaveId !== expectedSaveId) {
        return null;
      }
      if (requiredSlotId) {
        const resolvedNow = isValidNowTimestamp(now)
          ? now
          : Math.max(
              inspected.envelope.createdAt ?? 0,
              getDeterministicStateNow(inspected.state),
              1
            );
        const protection = inspectSlotBadEndingProtection(requiredSlotId, resolvedNow);
        if (!protection.canRestoreSandboxInPlace) {
          return null;
        }
      }
      storage.removeItem(storageKey);
      return inspected.state;
    }

    if (!requiredSlotId && inspected.kind === 'legacy_valid') {
      if (expectedSaveId && inspected.state.saveId !== expectedSaveId) {
        return null;
      }
      storage.removeItem(storageKey);
      return inspected.state;
    }

    return null;
  } catch {
    return null;
  }
}

export function hasSandboxBackup(expectedSaveId?: string): boolean {
  return hasSandboxBackupAtKey(DEV_BACKUP_STORAGE_KEY, expectedSaveId);
}

export function clearSandboxBackup(): void {
  try {
    getDiagStorageOrNull()?.removeItem(DEV_BACKUP_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function saveSandboxBackup(state: GameState): { ok: boolean; reason?: string } {
  return saveSandboxBackupAtKey(DEV_BACKUP_STORAGE_KEY, state);
}

export function restoreSandboxBackup(expectedSaveId?: string): GameState | null {
  return restoreSandboxBackupAtKey(DEV_BACKUP_STORAGE_KEY, expectedSaveId);
}

export function hasSlotSandboxBackup(slotId: SaveSlotId, expectedSaveId?: string): boolean {
  if (!isValidSaveSlotId(slotId)) return false;
  return hasSandboxBackupAtKey(getSlotStorageKeys(slotId).devSandboxBackup, expectedSaveId, slotId);
}

export function clearSlotSandboxBackup(slotId: SaveSlotId): void {
  if (!isValidSaveSlotId(slotId)) return;
  try {
    getDiagStorageOrNull()?.removeItem(getSlotStorageKeys(slotId).devSandboxBackup);
  } catch {
    // ignore storage errors
  }
}

export function saveSlotSandboxBackup(
  slotId: SaveSlotId,
  state: GameState
): { ok: boolean; reason?: string } {
  if (!isValidSaveSlotId(slotId)) {
    return { ok: false, reason: 'invalid_slot_id' };
  }
  return saveSandboxBackupAtKey(getSlotStorageKeys(slotId).devSandboxBackup, state, slotId);
}

export function restoreSlotSandboxBackup(
  slotId: SaveSlotId,
  expectedSaveId?: string,
  now?: number
): GameState | null {
  if (!isValidSaveSlotId(slotId)) return null;
  return restoreSandboxBackupAtKey(
    getSlotStorageKeys(slotId).devSandboxBackup,
    expectedSaveId,
    slotId,
    now
  );
}

export function migrateLegacySandboxBackupToSlotIfMatch(
  slotId: SaveSlotId,
  expectedSaveId: string
): { migrated: boolean; reason?: string } {
  try {
    if (!isValidSaveSlotId(slotId) || !expectedSaveId) {
      return { migrated: false, reason: 'invalid_args' };
    }
    const storage = getDiagStorageOrNull();
    if (!storage) return { migrated: false, reason: 'localStorage_unavailable' };
    const slotKey = getSlotStorageKeys(slotId).devSandboxBackup;
    if (storage.getItem(slotKey) !== null) {
      return { migrated: false };
    }
    const legacyRaw = storage.getItem(DEV_BACKUP_STORAGE_KEY);
    if (!legacyRaw) return { migrated: false };
    const inspected = inspectSandboxBackupRaw(legacyRaw);
    if (inspected.kind === 'valid_envelope' && inspected.envelope.sourceSaveId === expectedSaveId) {
      const res = saveSlotSandboxBackup(slotId, inspected.state);
      return { migrated: res.ok, reason: res.reason };
    }
    if (inspected.kind === 'legacy_valid' && inspected.state.saveId === expectedSaveId) {
      const res = saveSlotSandboxBackup(slotId, inspected.state);
      return { migrated: res.ok, reason: res.reason };
    }
    return { migrated: false };
  } catch (err) {
    return {
      migrated: false,
      reason: err instanceof Error ? err.message : 'legacy_sandbox_migration_failed',
    };
  }
}
