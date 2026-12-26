import React, { useEffect, useState } from 'react';
import { TITLE_BG_IMAGE } from '../game/data/maps';
import { APP_VERSION_LABEL } from '../game/version';
import { getRealmByIndex } from '../game/data/realms';
import { getEffectiveRealmDisplay } from '../game/systems/v12ScalingSystem';
import {
  LegacyMigrationOverallStatus,
  SaveLoadStatus,
  SaveSlotId,
  SaveSlotInspectionEntry,
} from '../game/systems/saveSystem';

export type TitleKeyAction =
  | { type: 'none' }
  | { type: 'continue' }
  | { type: 'start_new'; playerName: string }
  | { type: 'reset_and_start'; playerName: string }
  | { type: 'overwrite_corrupted'; playerName: string };

export function resolveTitleScreenKeyAction(params: {
  key: string;
  isInput: boolean;
  isAbnormalSave: boolean;
  confirmNew: boolean;
  confirmCorruptedReset: boolean;
  hasSave: boolean;
  nameInput: string;
}): TitleKeyAction {
  const { key, isInput, isAbnormalSave, confirmNew, confirmCorruptedReset, hasSave, nameInput } = params;
  const isEnter = key === 'Enter';
  const isSpaceOutsideInput = key === ' ' && !isInput;
  if (!isEnter && !isSpaceOutsideInput) {
    return { type: 'none' };
  }

  if (isAbnormalSave) {
    // Shortcuts never bypass secondary confirmation when abnormal save is locked
    if (!confirmCorruptedReset) {
      return { type: 'none' };
    }
    return { type: 'overwrite_corrupted', playerName: nameInput };
  }

  if (hasSave && !confirmNew) {
    return { type: 'continue' };
  }
  if (hasSave && confirmNew) {
    return { type: 'reset_and_start', playerName: nameInput };
  }
  return { type: 'start_new', playerName: nameInput };
}

export function buildDiagnosticRawInfo(rawPayload: string | null | undefined, previewLimit = 240): {
  hasFullPayload: boolean;
  fullPayload: string | null;
  previewPrefix: string | null;
  isTruncated: boolean;
  totalLength: number;
} {
  if (typeof rawPayload !== 'string' || rawPayload.length === 0) {
    return {
      hasFullPayload: false,
      fullPayload: null,
      previewPrefix: null,
      isTruncated: false,
      totalLength: 0,
    };
  }
  const isTruncated = rawPayload.length > previewLimit;
  return {
    hasFullPayload: true,
    fullPayload: rawPayload,
    previewPrefix: isTruncated ? rawPayload.slice(0, previewLimit) : rawPayload,
    isTruncated,
    totalLength: rawPayload.length,
  };
}

function isAbnormalSaveStatus(status: SaveLoadStatus | undefined): boolean {
  return (
    status === 'CORRUPTED' ||
    status === 'DECRYPT_FAILED' ||
    status === 'UNSUPPORTED_VERSION' ||
    status === 'MIGRATION_FAILED' ||
    status === 'RECOVERY_REQUIRED' ||
    status === 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE' ||
    status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
  );
}

function isTerminalLockedSaveStatus(status: SaveLoadStatus | undefined): boolean {
  return (
    status === 'TERMINAL_LOCKED_WITH_STATE' ||
    status === 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE' ||
    status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
  );
}

function formatSlotTime(ts: number | null | undefined): string {
  if (typeof ts !== 'number' || !Number.isFinite(ts) || ts <= 0) {
    return '尚未记录';
  }
  try {
    return new Date(ts).toLocaleString('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return new Date(ts).toISOString();
  }
}

function getSlotStatusBadge(status: SaveLoadStatus): {
  label: string;
  cls: string;
} {
  if (status === 'VALID' || status === 'NEW_INITIALIZED') {
    return {
      label: '已有存档 · 正常',
      cls: 'bg-[#4C9A7A]/18 border-[#4C9A7A]/45 text-[#7EC8A7]',
    };
  }
  if (status === 'TERMINAL_LOCKED_WITH_STATE') {
    return {
      label: '终局锁定 · 全局只读',
      cls: 'bg-[#8B2E2E]/28 border-[#D46B6B]/65 text-[#F4B8B8]',
    };
  }
  if (status === 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE') {
    return {
      label: '终局封存 · 缺可恢复态',
      cls: 'bg-[#7A2222]/30 border-[#D46B6B]/70 text-[#F4B8B8]',
    };
  }
  if (status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
    return {
      label: '证据冲突 · 只读隔离',
      cls: 'bg-[#7D4B1D]/30 border-[#D99B52]/65 text-[#F4D0A4]',
    };
  }
  if (status === 'MISSING') {
    return {
      label: '空槽位',
      cls: 'bg-[#1D222D] border-[#E8E2D5]/12 text-[#9A9284]',
    };
  }
  if (status === 'RECOVERY_REQUIRED') {
    return {
      label: '待恢复备份',
      cls: 'bg-[#C9A96E]/20 border-[#C9A96E]/55 text-[#E8CF96]',
    };
  }
  return {
    label: '异常锁定',
    cls: 'bg-[#B84A39]/25 border-[#C76C63]/60 text-[#F2B8B2]',
  };
}

export interface TitleScreenProps {
  // Legacy / single-slot compatibility props (used by Stage 18.6-B0 tests)
  hasSave?: boolean;
  savedPlayerName?: string;
  savedRealmName?: string;
  saveLoadStatus?: SaveLoadStatus;
  saveErrorReason?: string | null;
  hasBackupRecoverable?: boolean;
  backupPreview?: { playerName: string; realmName: string } | null;
  rawSavePayload?: string | null;
  rawSaveSnippet?: string | null;
  onStartNew?: (playerName: string) => { ok: boolean; message?: string } | void;
  onContinue?: () => void;
  onResetAndStart?: (playerName: string) => { ok: boolean; message?: string } | void;
  onRecoverBackup?: () => { ok: boolean; message: string } | void;
  onOverwriteCorruptedWithNew?: (playerName: string) => { ok: boolean; message?: string } | void;

  // Stage 18.8 Six-Slot Props
  slots?: SaveSlotInspectionEntry[];
  selectedSlotId?: SaveSlotId;
  onSelectSlot?: (slotId: SaveSlotId) => void;
  migrationNotice?: {
    status: LegacyMigrationOverallStatus;
    migratedFromLegacy: boolean;
    error: string | null;
  } | null;
  onContinueSlot?: (slotId: SaveSlotId) => { ok: boolean; message?: string } | void;
  onCreateNewSlot?: (slotId: SaveSlotId, playerName: string) => { ok: boolean; message?: string } | void;
  onResetSlot?: (slotId: SaveSlotId, playerName: string) => { ok: boolean; message?: string } | void;
  onRecoverSlotBackup?: (slotId: SaveSlotId) => { ok: boolean; message: string } | void;
  onRecoverSlotBackupToEmptySlot?: (
    srcSlotId: SaveSlotId,
    targetEmptySlotId: SaveSlotId
  ) => { ok: boolean; message: string } | void;
  onOverwriteCorruptedSlot?: (
    slotId: SaveSlotId,
    playerName: string
  ) => { ok: boolean; message?: string } | void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave = false,
  savedPlayerName,
  savedRealmName,
  saveLoadStatus = hasSave ? 'VALID' : 'MISSING',
  saveErrorReason = null,
  hasBackupRecoverable = false,
  backupPreview = null,
  rawSavePayload = null,
  rawSaveSnippet = null,
  onStartNew,
  onContinue,
  onResetAndStart,
  onRecoverBackup,
  onOverwriteCorruptedWithNew,
  slots,
  selectedSlotId: controlledSelectedSlotId,
  onSelectSlot,
  migrationNotice = null,
  onContinueSlot,
  onCreateNewSlot,
  onResetSlot,
  onRecoverSlotBackup,
  onRecoverSlotBackupToEmptySlot,
  onOverwriteCorruptedSlot,
}) => {
  const isSixSlotMode = Array.isArray(slots) && slots.length === 6;

  const [internalSelectedSlotId, setInternalSelectedSlotId] = useState<SaveSlotId>(
    controlledSelectedSlotId ?? 'slot_1'
  );
  const activeSelectedSlotId = controlledSelectedSlotId ?? internalSelectedSlotId;

  const [nameInput, setNameInput] = useState('无名少侠');
  const [confirmNew, setConfirmNew] = useState(false);
  const [confirmCreateEmpty, setConfirmCreateEmpty] = useState(false);
  const [confirmCorruptedReset, setConfirmCorruptedReset] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [imgError, setImgError] = useState(false);

  const selectedEntry = isSixSlotMode
    ? (slots.find((s) => s.slotId === activeSelectedSlotId) ?? slots[0])
    : null;

  const effectiveStatus: SaveLoadStatus = selectedEntry
    ? selectedEntry.inspection.status
    : saveLoadStatus;
  const effectiveIsTerminalReadOnlyView = effectiveStatus === 'TERMINAL_LOCKED_WITH_STATE';
  const effectiveHasSave = selectedEntry
    ? effectiveStatus === 'VALID' ||
      effectiveStatus === 'NEW_INITIALIZED' ||
      effectiveStatus === 'TERMINAL_LOCKED_WITH_STATE'
    : hasSave;
  const effectiveIsAbnormal = isAbnormalSaveStatus(effectiveStatus);
  const emptySlotEntries = isSixSlotMode
    ? slots.filter((s) => s.inspection.status === 'MISSING')
    : [];
  const effectiveErrorReason = selectedEntry
    ? selectedEntry.inspection.errorReason
    : saveErrorReason;
  const effectiveHasBackup = selectedEntry
    ? Boolean(selectedEntry.inspection.backup.exists && selectedEntry.inspection.backup.valid)
    : hasBackupRecoverable;
  const effectiveBackupPreview = selectedEntry
    ? selectedEntry.inspection.backup.state
      ? {
          playerName: selectedEntry.inspection.backup.state.playerName,
          realmName: getEffectiveRealmDisplay(selectedEntry.inspection.backup.state).fullName,
        }
      : null
    : backupPreview;
  const effectiveRawPayload = selectedEntry
    ? selectedEntry.inspection.rawPayload
    : rawSavePayload;
  const effectiveRawSnippet = selectedEntry
    ? selectedEntry.inspection.rawPayload
      ? selectedEntry.inspection.rawPayload.slice(0, 240)
      : null
    : rawSaveSnippet;

  const diagInfo = buildDiagnosticRawInfo(effectiveRawPayload);
  const displayTruncatedPreview = diagInfo.previewPrefix ?? effectiveRawSnippet;

  const selectSlot = (slotId: SaveSlotId) => {
    setInternalSelectedSlotId(slotId);
    onSelectSlot?.(slotId);
    setConfirmNew(false);
    setConfirmCreateEmpty(false);
    setConfirmCorruptedReset(false);
    setRecoveryNotice(null);
  };

  const triggerContinue = () => {
    if (selectedEntry && onContinueSlot) {
      const res = onContinueSlot(selectedEntry.slotId);
      if (res && !res.ok && res.message) {
        setRecoveryNotice({ ok: false, text: res.message });
      }
      return;
    }
    onContinue?.();
  };

  const triggerCreateEmpty = (playerName: string) => {
    if (selectedEntry && onCreateNewSlot) {
      const res = onCreateNewSlot(selectedEntry.slotId, playerName);
      if (res && !res.ok && res.message) {
        setRecoveryNotice({ ok: false, text: res.message });
      }
      return res;
    }
    const res = onStartNew?.(playerName);
    if (res && !res.ok && res.message) {
      setRecoveryNotice({ ok: false, text: res.message });
    }
    return res;
  };

  const triggerReset = (playerName: string) => {
    if (selectedEntry && onResetSlot) {
      const res = onResetSlot(selectedEntry.slotId, playerName);
      if (res && !res.ok && res.message) {
        setRecoveryNotice({ ok: false, text: res.message });
      }
      return res;
    }
    const res = onResetAndStart?.(playerName);
    if (res && !res.ok && res.message) {
      setRecoveryNotice({ ok: false, text: res.message });
    }
    return res;
  };

  const triggerOverwriteCorrupted = (playerName: string) => {
    if (selectedEntry && onOverwriteCorruptedSlot) {
      const res = onOverwriteCorruptedSlot(selectedEntry.slotId, playerName);
      if (res && !res.ok && res.message) {
        setRecoveryNotice({ ok: false, text: res.message });
        setConfirmCorruptedReset(false);
      }
      return res;
    }
    const res = onOverwriteCorruptedWithNew
      ? onOverwriteCorruptedWithNew(playerName)
      : onResetAndStart?.(playerName);
    if (res && !res.ok && res.message) {
      setRecoveryNotice({ ok: false, text: res.message });
      setConfirmCorruptedReset(false);
    }
    return res;
  };

  const triggerRecoverBackup = () => {
    if (selectedEntry && onRecoverSlotBackup) {
      const res = onRecoverSlotBackup(selectedEntry.slotId);
      if (res && !res.ok) {
        setRecoveryNotice({ ok: false, text: res.message });
      } else if (res?.ok) {
        setRecoveryNotice({ ok: true, text: res.message });
      }
      return res;
    }
    const res = onRecoverBackup?.();
    if (res && !res.ok) {
      setRecoveryNotice({ ok: false, text: res.message });
    } else if (res?.ok) {
      setRecoveryNotice({ ok: true, text: res.message });
    }
    return res;
  };

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      // In six-slot mode, empty slot requires explicit confirmation step (or confirmCreateEmpty) before Enter/Space creates a save
      if (isSixSlotMode && !effectiveHasSave && !effectiveIsAbnormal && !confirmCreateEmpty) {
        return;
      }
      const action = resolveTitleScreenKeyAction({
        key: e.key,
        isInput,
        isAbnormalSave: effectiveIsAbnormal,
        confirmNew: effectiveIsTerminalReadOnlyView ? false : confirmNew,
        confirmCorruptedReset:
          isTerminalLockedSaveStatus(effectiveStatus) ||
          selectedEntry?.inspection.protection?.canAbandonCorrupted === false
            ? false
            : confirmCorruptedReset,
        hasSave: effectiveHasSave,
        nameInput,
      });
      if (action.type === 'none') return;
      e.preventDefault();
      if (action.type === 'continue') {
        triggerContinue();
      } else if (action.type === 'reset_and_start') {
        triggerReset(action.playerName);
      } else if (action.type === 'overwrite_corrupted') {
        triggerOverwriteCorrupted(action.playerName);
      } else if (action.type === 'start_new') {
        triggerCreateEmpty(action.playerName);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  });

  const renderAbnormalPanel = (slotLabelPrefix?: string) => {
    const protection = selectedEntry?.inspection.protection;
    const canInPlaceRecover = protection ? protection.canInPlaceRecover : true;
    const canRecoverToEmptySlot = Boolean(protection?.canRecoverToEmptySlot);
    const canAbandonCorrupted =
      !isTerminalLockedSaveStatus(effectiveStatus) &&
      (protection ? protection.canAbandonCorrupted : true);
    const diagnosticPayload = selectedEntry?.inspection.diagnosticPayload ?? null;

    return (
      <div
        data-testid="abnormal-save-panel"
        className="space-y-4 p-4 bg-[#171214]/95 border border-[#C76C63]/55 rounded-sm"
      >
        <div className="space-y-1.5">
          <div className="text-sm font-semibold text-[#F2B8B2]">
            {effectiveStatus === 'RECOVERY_REQUIRED'
              ? `${slotLabelPrefix ? `${slotLabelPrefix} · ` : ''}检测到主存档缺失，已定位到本地原始备份`
              : effectiveStatus === 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE'
                ? `${slotLabelPrefix ? `${slotLabelPrefix} · ` : ''}已锁定第十二卷坏结局（缺可恢复主档状态）`
                : effectiveStatus === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
                  ? `${slotLabelPrefix ? `${slotLabelPrefix} · ` : ''}第十二卷终局证据冲突或不可验证（只读隔离）`
                  : `${slotLabelPrefix ? `${slotLabelPrefix} · ` : ''}检测到本地存档异常，已自动锁定防止覆盖`}
          </div>
          <p className="text-xs text-[#D6CEBE] leading-relaxed">
            {effectiveErrorReason ?? `异常状态：${effectiveStatus}`}
          </p>
          <p className="text-[11px] text-[#A8A090]">
            {isTerminalLockedSaveStatus(effectiveStatus)
              ? '本槽位已进入不可逆终局保护，禁止通过应用内恢复、导入或重置解锁；您可导出诊断载荷，或切换至其他独立空槽位新建档案。'
              : '系统已严格禁止自动保存到原始存档槽，不会静默覆写或重置您的数据（其他槽位不受影响）。'}
          </p>
        </div>

        {recoveryNotice && (
          <div
            className={`px-3 py-2 text-xs rounded-xs border ${
              recoveryNotice.ok
                ? 'bg-[#13241D] border-[#4C9A7A]/50 text-[#7EC8A7]'
                : 'bg-[#281515] border-[#C76C63]/50 text-[#F2B8B2]'
            }`}
          >
            {recoveryNotice.text}
          </div>
        )}

        {!confirmCorruptedReset ? (
          <div className="space-y-2.5">
            {effectiveHasBackup && canInPlaceRecover && (onRecoverSlotBackup || onRecoverBackup) && (
              <button
                type="button"
                data-testid="slot-recover-backup-btn"
                onClick={triggerRecoverBackup}
                className="w-full px-5 py-3 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold text-sm rounded-sm transition-colors cursor-pointer"
              >
                {effectiveBackupPreview
                  ? `从本槽备份恢复（${effectiveBackupPreview.playerName} · ${effectiveBackupPreview.realmName}）`
                  : '从本槽本地备份恢复存档'}
              </button>
            )}

            {effectiveHasBackup && effectiveBackupPreview && !canInPlaceRecover && (
              <div
                data-testid="slot-backup-preview-readonly"
                className="p-2.5 bg-[#121922] border border-[#C9A96E]/30 rounded-xs text-xs text-[#E2C896]"
              >
                已定位到本地原始备份：{effectiveBackupPreview.playerName} · {effectiveBackupPreview.realmName}
              </div>
            )}

            {effectiveHasBackup &&
              !canInPlaceRecover &&
              canRecoverToEmptySlot &&
              selectedEntry &&
              onRecoverSlotBackupToEmptySlot &&
              emptySlotEntries.length > 0 && (
                <div className="space-y-1.5 p-2.5 bg-[#121922] border border-[#C9A96E]/35 rounded-xs">
                  <div className="text-[11px] text-[#E2C896]">
                    由于原槽位存在受保护的坏结局锁或高风险痕迹，禁止原地覆盖；可将验证清白的备份安全迁移至独立空槽位：
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {emptySlotEntries.map((emptySlot) => (
                      <button
                        key={emptySlot.slotId}
                        type="button"
                        data-testid={`slot-recover-to-empty-${emptySlot.slotId}`}
                        onClick={() => {
                          const res = onRecoverSlotBackupToEmptySlot(
                            selectedEntry.slotId,
                            emptySlot.slotId
                          );
                          if (res) {
                            setRecoveryNotice({ ok: res.ok, text: res.message });
                          }
                        }}
                        className="px-3 py-1.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold text-xs rounded-xs cursor-pointer"
                      >
                        恢复备份至空槽【存档 {emptySlot.slotIndex}】
                      </button>
                    ))}
                  </div>
                </div>
              )}

            {(diagInfo.hasFullPayload || displayTruncatedPreview) && (
              <div className="space-y-1.5 p-2.5 bg-[#0F1218]/90 border border-[#C9A96E]/20 rounded-xs">
                {displayTruncatedPreview && (
                  <div className="text-[11px] text-[#8E8677] break-all font-mono">
                    <span className="text-[#A8A090]">
                      {diagInfo.isTruncated || !diagInfo.hasFullPayload
                        ? `诊断截断预览（仅展示前 ${displayTruncatedPreview.length} / 总 ${diagInfo.totalLength || displayTruncatedPreview.length} 字符，非完整存档）：`
                        : `原始异常数据（共 ${diagInfo.totalLength} 字符）：`}
                    </span>
                    {displayTruncatedPreview}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {diagnosticPayload && (
                <button
                  type="button"
                  data-testid="slot-export-diagnostic-btn"
                  onClick={() => {
                    if (navigator.clipboard?.writeText) {
                      navigator.clipboard.writeText(diagnosticPayload).catch(() => {});
                    }
                    try {
                      if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
                        const blob = new Blob([diagnosticPayload], { type: 'application/json;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `wdcs_v12_diag_${selectedEntry?.slotId ?? 'save'}_${Date.now()}.json`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }
                    } catch {
                      // ignore in non-DOM test envs
                    }
                    setRecoveryNotice({
                      ok: true,
                      text: `已导出终局/冲突只读诊断信息（共 ${diagnosticPayload.length} 字符）。`,
                    });
                  }}
                  className="flex-1 px-3 py-2.5 border border-[#C9A96E]/45 text-[#E2C896] text-xs rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  导出终局冲突诊断记录
                </button>
              )}
              {diagInfo.hasFullPayload && diagInfo.fullPayload && (
                <button
                  type="button"
                  data-testid="slot-export-abnormal-btn"
                  onClick={() => {
                    const fullText = diagInfo.fullPayload!;
                    if (navigator.clipboard?.writeText) {
                      navigator.clipboard.writeText(fullText).catch(() => {});
                    }
                    try {
                      if (typeof Blob !== 'undefined' && typeof URL !== 'undefined' && URL.createObjectURL) {
                        const blob = new Blob([fullText], { type: 'text/plain;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `wdcs_abnormal_${selectedEntry?.slotId ?? 'save'}_raw_${Date.now()}.txt`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }
                    } catch {
                      // fallback clipboard only in non-DOM test environments
                    }
                    setRecoveryNotice({
                      ok: true,
                      text: `已导出完整异常原始载荷（共 ${fullText.length} 字符，未截断；仅用于离线排查/手工恢复，非正常导入备份）。`,
                    });
                  }}
                  className="flex-1 px-3 py-2.5 border border-[#C9A96E]/35 text-[#E2C896] text-xs rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  导出完整异常原始载荷
                </button>
              )}
              {canAbandonCorrupted && (
                <button
                  type="button"
                  data-testid="slot-abandon-abnormal-btn"
                  onClick={() => setConfirmCorruptedReset(true)}
                  className="flex-1 px-3 py-2.5 border border-[#C76C63]/45 text-[#E5988E] hover:text-[#F8C8C2] text-xs rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                >
                  放弃异常存档并重开
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-3 pt-1 border-t border-[#C76C63]/30">
            <p className="text-xs text-[#F2B8B2]">
              二次确认：此操作将先完整留存{slotLabelPrefix ? `【${slotLabelPrefix}】` : ''}当前异常主档至恢复保护槽，并在新档写入且回读校验成功后开启新角色（不影响其他槽位）。
            </p>
            <input
              id="corrupted-reset-name-input"
              type="text"
              maxLength={12}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="请输入新角色名号"
              className="w-full px-3 py-2.5 bg-[#111317] border border-[#C9A96E]/30 focus:border-[#C9A96E] focus:outline-none text-[#F5EFE3] text-sm rounded-sm"
            />
            <div className="flex gap-2">
              <button
                type="button"
                data-testid="slot-abandon-abnormal-confirm-btn"
                onClick={() => triggerOverwriteCorrupted(nameInput)}
                className="flex-1 px-4 py-2.5 bg-[#9E3326] hover:bg-[#B43D2E] text-[#F7EFE4] font-semibold text-xs rounded-sm cursor-pointer"
              >
                确认放弃原档并开启新档
              </button>
              <button
                type="button"
                onClick={() => setConfirmCorruptedReset(false)}
                className="px-4 py-2.5 border border-[#E8E2D5]/20 text-[#A8A090] text-xs rounded-sm cursor-pointer"
              >
                取消返回
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#0A0C10] flex flex-col justify-between select-none">
      {/* Key-Art Atmospheric Backdrop */}
      {!imgError ? (
        <img
          src={TITLE_BG_IMAGE}
          alt="武道长生录云海山亭水墨主视觉"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-85"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 75% 40%, rgba(201,169,110,0.18), rgba(12,14,18,0.98) 65%)',
          }}
        />
      )}

      {/* Measured Ink Scrim */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: isSixSlotMode
            ? 'linear-gradient(100deg, rgba(10,12,16,0.96) 0%, rgba(10,12,16,0.88) 55%, rgba(10,12,16,0.58) 100%)'
            : 'linear-gradient(95deg, rgba(10,12,16,0.96) 0%, rgba(10,12,16,0.82) 38%, rgba(10,12,16,0.28) 68%, rgba(10,12,16,0.12) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(10,12,16,0.92), transparent)',
        }}
      />

      <main className="relative z-10 flex flex-1 items-center px-6 sm:px-12 lg:px-16 py-8">
        {!isSixSlotMode ? (
          /* Legacy Single-Slot View (preserves Stage 18.6-B0 TitleScreen unit test contracts) */
          <div className="w-full max-w-md space-y-8">
            <div className="space-y-4">
              <TitleCrestSvg />
            </div>

            <div className="space-y-4">
              {effectiveIsAbnormal ? (
                renderAbnormalPanel()
              ) : effectiveHasSave && (!confirmNew || effectiveIsTerminalReadOnlyView || isTerminalLockedSaveStatus(effectiveStatus)) ? (
                <div className="space-y-4">
                  <div className="border-t border-b border-[#C9A96E]/20 py-3.5 text-sm text-[#D6CEBE] flex items-center justify-between">
                    <div>
                      <span className="text-[#8E8677]">当前存档 · </span>
                      <span className="font-semibold text-[#F5EFE3]">{savedPlayerName}</span>
                    </div>
                    <span className="text-[#C9A96E] font-medium">{savedRealmName}</span>
                  </div>

                  {effectiveIsTerminalReadOnlyView && (
                    <div
                      data-testid="legacy-terminal-readonly-banner"
                      className="p-2.5 bg-[#2A1416] border border-[#D46B6B]/50 rounded-xs text-[11px] text-[#F4B8B8]"
                    >
                      当前存档已触发第十二卷坏结局全局只读锁：可点击「继续修行」只读查看，禁止重开并覆盖当前存档。
                    </div>
                  )}

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      data-start="true"
                      onClick={triggerContinue}
                      className="flex-1 px-6 py-3.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold tracking-wider text-base rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      继续修行
                    </button>
                    {!effectiveIsTerminalReadOnlyView && !isTerminalLockedSaveStatus(effectiveStatus) && (
                      <button
                        type="button"
                        onClick={() => {
                          if (effectiveIsTerminalReadOnlyView || isTerminalLockedSaveStatus(effectiveStatus)) {
                            return;
                          }
                          setConfirmNew(true);
                        }}
                        className="px-5 py-3.5 border border-[#C9A96E]/35 hover:border-[#C9A96E]/70 text-[#D6CEBE] hover:text-[#F5EFE3] text-sm rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        重开江湖
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-4">
                  {recoveryNotice && (
                    <div
                      className={`px-3 py-2 text-xs rounded-xs border ${
                        recoveryNotice.ok
                          ? 'bg-[#13241D] border-[#4C9A7A]/50 text-[#7EC8A7]'
                          : 'bg-[#281515] border-[#C76C63]/50 text-[#F2B8B2]'
                      }`}
                    >
                      {recoveryNotice.text}
                    </div>
                  )}
                  <div>
                    <label
                      htmlFor="player-name-input"
                      className="block text-xs text-[#A8A090] mb-1.5 tracking-wide"
                    >
                      道号 / 侠名
                    </label>
                    <input
                      id="player-name-input"
                      type="text"
                      maxLength={12}
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="请输入你的江湖名号"
                      className="w-full px-4 py-3 bg-[#14171D]/90 border border-[#C9A96E]/30 focus:border-[#C9A96E] focus:outline-none text-[#F5EFE3] text-sm rounded-sm"
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      data-start="true"
                      onClick={() =>
                        effectiveHasSave
                          ? triggerReset(nameInput)
                          : triggerCreateEmpty(nameInput)
                      }
                      className="flex-1 px-6 py-3.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold tracking-wider text-base rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                    >
                      {effectiveHasSave ? '覆盖存档并开启' : '开启江湖'}
                    </button>
                    {effectiveHasSave && (
                      <button
                        type="button"
                        onClick={() => setConfirmNew(false)}
                        className="px-4 py-3.5 border border-[#E8E2D5]/20 text-[#A8A090] hover:text-[#F5EFE3] text-sm rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        返回
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Stage 18.8 Six-Slot Selection Workspace */
          <div className="w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1.35fr_0.95fr] gap-8 items-start">
            {/* Left Column: Crest + 6 Independent Save Slots */}
            <div className="space-y-5">
              <div className="max-w-md">
                <TitleCrestSvg />
              </div>

              {migrationNotice && migrationNotice.migratedFromLegacy && (
                <div
                  data-testid="legacy-migration-banner"
                  className={`px-3.5 py-2.5 text-xs rounded-xs border ${
                    migrationNotice.status === 'failed'
                      ? 'bg-[#281515]/95 border-[#C76C63]/55 text-[#F2B8B2]'
                      : 'bg-[#13241D]/90 border-[#4C9A7A]/50 text-[#8FD4B6]'
                  }`}
                >
                  {migrationNotice.status === 'completed_migrated' &&
                    '已将原单存档完整迁移至【存档 1】，存档 2–6 保持独立空槽位，原存档历史键已保留只读保护。'}
                  {migrationNotice.status === 'completed_abnormal' &&
                    '原单存档异常状态已原样锁定迁移至【存档 1】，未自动覆盖或清空；请在右侧面板恢复备份或导出诊断。'}
                  {migrationNotice.status === 'failed' &&
                    `旧存档迁移未完成（原始旧档未受损）：${migrationNotice.error ?? '未知错误'}`}
                </div>
              )}

              <section aria-label="六槽位独立存档列表" className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-[#A8A090]">
                  <span>六槽位独立存档（各槽位数据、备份与恢复严格隔离）</span>
                  <span className="font-num text-[#8E8677]">共 6 个固定槽位</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {slots.map((slot) => {
                    const isSelected = slot.slotId === selectedEntry?.slotId;
                    const st = slot.inspection.status;
                    const badge = getSlotStatusBadge(st);
                    const isValid =
                      st === 'VALID' ||
                      st === 'NEW_INITIALIZED' ||
                      st === 'TERMINAL_LOCKED_WITH_STATE';
                    const isMissing = st === 'MISSING';
                    const realmName =
                      slot.inspection.state
                        ? getEffectiveRealmDisplay(slot.inspection.state).fullName
                        : slot.meta.realmIndex !== null
                          ? getRealmByIndex(slot.meta.realmIndex).fullName
                          : null;

                    return (
                      <div
                        key={slot.slotId}
                        role="button"
                        tabIndex={0}
                        data-testid={`save-slot-card-${slot.slotId}`}
                        data-slot-id={slot.slotId}
                        data-slot-status={st}
                        aria-pressed={isSelected}
                        onClick={() => selectSlot(slot.slotId)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            selectSlot(slot.slotId);
                          }
                        }}
                        className={`p-3.5 rounded-sm border transition-colors cursor-pointer text-left space-y-2 ${
                          isSelected
                            ? 'bg-[#171C26]/95 border-[#C9A96E] shadow-[0_0_0_1px_rgba(201,169,110,0.35)]'
                            : 'bg-[#11141B]/90 border-[#E8E2D5]/12 hover:border-[#C9A96E]/55'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-serif-title text-sm font-bold text-[#F5EFE3]">
                            存档 {slot.slotIndex}
                          </span>
                          <span className={`px-2 py-0.5 text-[11px] rounded-xs border ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>

                        {isValid && slot.inspection.state ? (
                          <div className="space-y-1">
                            <div className="flex items-baseline justify-between gap-2 text-xs">
                              <span className="font-semibold text-[#F5EFE3] truncate">
                                {slot.meta.displayName ?? slot.inspection.state.playerName}
                              </span>
                              <span
                                data-testid={`title-slot-realm-${slot.slotId}`}
                                className="text-[#C9A96E] font-medium shrink-0"
                              >
                                {realmName ?? '炼体境'} · Lv.{slot.meta.playerLevel ?? slot.inspection.state.level}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#8E8677] font-num">
                              保存时间：{formatSlotTime(slot.meta.lastSavedAt)}
                            </div>
                          </div>
                        ) : isMissing ? (
                          <div className="text-xs text-[#8E8677] py-1">
                            空槽位 · 点击可创建全新独立存档
                          </div>
                        ) : (
                          <div className="text-xs text-[#E89B8E] py-1">
                            {st === 'RECOVERY_REQUIRED'
                              ? '主档缺失，可从本槽备份恢复'
                              : '存档异常已锁定，禁止覆盖'}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>

            {/* Right Column: Selected Slot Action & Confirmation Panel */}
            {selectedEntry && (
              <div
                data-testid="selected-slot-panel"
                className="p-5 bg-[#12151C]/95 border border-[#C9A96E]/35 rounded-sm space-y-4 lg:mt-10"
              >
                <div className="flex items-center justify-between border-b border-[#E8E2D5]/10 pb-3">
                  <div>
                    <div className="text-[11px] text-[#C9A96E] tracking-wider uppercase">
                      SELECTED SLOT · {selectedEntry.slotId}
                    </div>
                    <h2 className="font-serif-title text-xl font-bold text-[#F5EFE3] mt-0.5">
                      存档 {selectedEntry.slotIndex}
                    </h2>
                  </div>
                  <span
                    className={`px-2.5 py-1 text-xs rounded-xs border ${
                      getSlotStatusBadge(effectiveStatus).cls
                    }`}
                  >
                    {getSlotStatusBadge(effectiveStatus).label}
                  </span>
                </div>

                {recoveryNotice && !effectiveIsAbnormal && (
                  <div
                    data-testid="slot-action-notice"
                    className={`px-3 py-2 text-xs rounded-xs border ${
                      recoveryNotice.ok
                        ? 'bg-[#13241D] border-[#4C9A7A]/50 text-[#7EC8A7]'
                        : 'bg-[#281515] border-[#C76C63]/50 text-[#F2B8B2]'
                    }`}
                  >
                    {recoveryNotice.text}
                  </div>
                )}

                {effectiveIsAbnormal ? (
                  renderAbnormalPanel(`存档 ${selectedEntry.slotIndex}`)
                ) : effectiveHasSave && selectedEntry.inspection.state ? (
                  !confirmNew ? (
                    <div className="space-y-4">
                      <div className="p-3.5 bg-[#171B24] border border-[#E8E2D5]/8 rounded-xs space-y-2 text-xs">
                        <div className="flex justify-between">
                          <span className="text-[#8E8677]">角色名号</span>
                          <span className="font-semibold text-[#F5EFE3]">
                            {selectedEntry.inspection.state.playerName}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#8E8677]">当前境界</span>
                          <span
                            data-testid="title-selected-slot-realm"
                            className="text-[#C9A96E] font-medium"
                          >
                            {getEffectiveRealmDisplay(selectedEntry.inspection.state).fullName}
                          </span>
                        </div>
                        <div className="flex justify-between font-num">
                          <span className="text-[#8E8677]">角色等级</span>
                          <span className="text-[#ECE6D9]">
                            Lv.{selectedEntry.inspection.state.level}
                          </span>
                        </div>
                        <div className="flex justify-between font-num">
                          <span className="text-[#8E8677]">最后保存</span>
                          <span className="text-[#A8A090]">
                            {formatSlotTime(selectedEntry.inspection.state.lastSavedAt)}
                          </span>
                        </div>
                        <div className="flex justify-between font-num">
                          <span className="text-[#8E8677]">存档标识</span>
                          <span className="text-[#787266]">
                            {selectedEntry.inspection.state.saveId.slice(0, 18)}
                          </span>
                        </div>
                      </div>

                      {effectiveIsTerminalReadOnlyView && (
                        <div className="p-2.5 bg-[#2A1416] border border-[#D46B6B]/50 rounded-xs text-[11px] text-[#F4B8B8]">
                          此槽位已触发第十二卷坏结局全局只读锁：可进入查看角色、背包、地图与历史结局并导出存档，禁止重置、覆盖或继续推进进度。
                        </div>
                      )}

                      <div className="flex flex-col sm:flex-row gap-3">
                        <button
                          type="button"
                          data-start="true"
                          data-testid={`slot-continue-${selectedEntry.slotId}`}
                          onClick={triggerContinue}
                          className="flex-1 px-6 py-3.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold tracking-wider text-base rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                        >
                          {effectiveIsTerminalReadOnlyView ? '只读查看存档（终局锁定）' : '继续修行'}
                        </button>
                        {!effectiveIsTerminalReadOnlyView &&
                          selectedEntry.inspection.protection?.canResetOrOverwriteInPlace !== false && (
                            <button
                              type="button"
                              data-testid={`slot-reset-open-${selectedEntry.slotId}`}
                              onClick={() => setConfirmNew(true)}
                              className="px-4 py-3.5 border border-[#C9A96E]/35 hover:border-[#C9A96E]/70 text-[#D6CEBE] hover:text-[#F5EFE3] text-xs rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                            >
                              重置此槽位
                            </button>
                          )}
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      <p className="text-xs text-[#E2C896] leading-relaxed">
                        二次确认：仅重置【存档 {selectedEntry.slotIndex}（{selectedEntry.inspection.state.playerName}）】，原档将先受保护快照备份，不会影响其余 5 个槽位。
                      </p>
                      <div>
                        <label
                          htmlFor="player-name-input"
                          className="block text-xs text-[#A8A090] mb-1.5 tracking-wide"
                        >
                          新角色道号 / 侠名
                        </label>
                        <input
                          id="player-name-input"
                          type="text"
                          maxLength={12}
                          value={nameInput}
                          onChange={(e) => setNameInput(e.target.value)}
                          placeholder="请输入你的江湖名号"
                          className="w-full px-4 py-3 bg-[#14171D]/90 border border-[#C9A96E]/30 focus:border-[#C9A96E] focus:outline-none text-[#F5EFE3] text-sm rounded-sm"
                        />
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          data-testid={`slot-reset-confirm-${selectedEntry.slotId}`}
                          onClick={() => triggerReset(nameInput)}
                          className="flex-1 px-5 py-3 bg-[#9E3326] hover:bg-[#B43D2E] text-[#F7EFE4] font-semibold text-sm rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                        >
                          确认重置存档 {selectedEntry.slotIndex} 并开启
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmNew(false)}
                          className="px-4 py-3 border border-[#E8E2D5]/20 text-[#A8A090] hover:text-[#F5EFE3] text-sm rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                        >
                          取消
                        </button>
                      </div>
                    </div>
                  )
                ) : !confirmCreateEmpty ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-[#171B24] border border-[#E8E2D5]/8 rounded-xs space-y-1.5">
                      <div className="text-sm font-semibold text-[#F5EFE3]">
                        存档 {selectedEntry.slotIndex} 当前为空槽位
                      </div>
                      <p className="text-xs text-[#A8A090] leading-relaxed">
                        可在此槽位创建完全独立的新修行档案，拥有独立的存档编号、备份与离线进度，不会影响其他任何槽位。
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`slot-empty-new-btn-${selectedEntry.slotId}`}
                      onClick={() => {
                        setConfirmCreateEmpty(true);
                        setRecoveryNotice(null);
                      }}
                      className="w-full px-6 py-3.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold tracking-wider text-base rounded-sm transition-colors cursor-pointer"
                    >
                      在存档 {selectedEntry.slotIndex} 新建存档
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="text-xs text-[#E2C896] leading-relaxed">
                      新建确认：将在【存档 {selectedEntry.slotIndex}】创建全新独立存档。
                    </div>
                    <div>
                      <label
                        htmlFor="player-name-input"
                        className="block text-xs text-[#A8A090] mb-1.5 tracking-wide"
                      >
                        道号 / 侠名
                      </label>
                      <input
                        id="player-name-input"
                        type="text"
                        maxLength={12}
                        value={nameInput}
                        onChange={(e) => setNameInput(e.target.value)}
                        placeholder="请输入你的江湖名号"
                        className="w-full px-4 py-3 bg-[#14171D]/90 border border-[#C9A96E]/30 focus:border-[#C9A96E] focus:outline-none text-[#F5EFE3] text-sm rounded-sm"
                      />
                    </div>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        data-start="true"
                        data-testid={`slot-create-confirm-${selectedEntry.slotId}`}
                        onClick={() => triggerCreateEmpty(nameInput)}
                        className="flex-1 px-5 py-3 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold text-sm rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        确认创建并进入江湖
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmCreateEmpty(false)}
                        className="px-4 py-3 border border-[#E8E2D5]/20 text-[#A8A090] hover:text-[#F5EFE3] text-sm rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        取消
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </main>

      <footer className="relative z-10 px-6 sm:px-14 lg:px-20 py-5 text-xs text-[#8E8677] tracking-wide">
        <span data-testid="app-version-badge">{APP_VERSION_LABEL}</span> · 六槽位独立存档 · 自动战斗与采集挂机 · 最高支持 24 小时离线收益 · Esc 暂停与切换槽位
      </footer>
    </div>
  );
};

const TitleCrestSvg: React.FC = () => (
  <svg
    viewBox="0 0 380 134"
    className="w-full max-w-[368px] h-auto overflow-visible"
    role="img"
    aria-label="武道长生录"
  >
    {/* Delicate Ink-Gold Frame Line */}
    <path
      d="M 4 14 L 4 4 L 24 4 M 356 4 L 376 4 L 376 14 M 4 120 L 4 130 L 24 130 M 356 130 L 376 130 L 376 120"
      fill="none"
      stroke="#C9A96E"
      strokeWidth="1.4"
      strokeOpacity="0.65"
    />
    {/* Sword Motif Hairline Divider */}
    <line
      x1="16"
      y1="94"
      x2="262"
      y2="94"
      stroke="#C9A96E"
      strokeWidth="1"
      strokeOpacity="0.45"
    />
    <polygon points="262,91 282,94 262,97" fill="#C9A96E" fillOpacity="0.7" />
    <circle cx="16" cy="94" r="2.2" fill="#C9A96E" />

    {/* Main Title */}
    <text
      x="16"
      y="68"
      fill="#F5EFE3"
      fontFamily="'Noto Serif SC', Georgia, serif"
      fontWeight="900"
      fontSize="54"
      letterSpacing="7"
    >
      武道长生录
    </text>

    {/* Cinnabar Traditional Chop Seal */}
    <g transform="translate(324, 22)">
      <rect
        x="0"
        y="0"
        width="36"
        height="52"
        rx="2"
        fill="#9E3326"
        stroke="#D96B59"
        strokeWidth="1.2"
      />
      <text
        x="18"
        y="22"
        textAnchor="middle"
        fill="#F7EFE4"
        fontFamily="'Noto Serif SC', serif"
        fontWeight="700"
        fontSize="15"
      >
        长
      </text>
      <text
        x="18"
        y="42"
        textAnchor="middle"
        fill="#F7EFE4"
        fontFamily="'Noto Serif SC', serif"
        fontWeight="700"
        fontSize="15"
      >
        生
      </text>
    </g>

    {/* Subtitle */}
    <text
      x="18"
      y="116"
      fill="#B8AE9A"
      fontFamily="'Noto Sans SC', sans-serif"
      fontSize="13"
      letterSpacing="4"
    >
      凡人淬体入江湖 · 破武觉醒五行仙
    </text>
  </svg>
);
