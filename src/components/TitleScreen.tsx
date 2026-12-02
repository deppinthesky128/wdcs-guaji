import React, { useEffect, useState } from 'react';
import { TITLE_BG_IMAGE } from '../game/data/maps';
import { SaveLoadStatus } from '../game/systems/saveSystem';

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

export interface TitleScreenProps {
  hasSave: boolean;
  savedPlayerName?: string;
  savedRealmName?: string;
  saveLoadStatus?: SaveLoadStatus;
  saveErrorReason?: string | null;
  hasBackupRecoverable?: boolean;
  backupPreview?: { playerName: string; realmName: string } | null;
  rawSavePayload?: string | null;
  rawSaveSnippet?: string | null;
  onStartNew: (playerName: string) => { ok: boolean; message?: string } | void;
  onContinue: () => void;
  onResetAndStart: (playerName: string) => { ok: boolean; message?: string } | void;
  onRecoverBackup?: () => { ok: boolean; message: string } | void;
  onOverwriteCorruptedWithNew?: (playerName: string) => { ok: boolean; message?: string } | void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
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
}) => {
  const [nameInput, setNameInput] = useState('无名少侠');
  const [confirmNew, setConfirmNew] = useState(false);
  const [confirmCorruptedReset, setConfirmCorruptedReset] = useState(false);
  const [recoveryNotice, setRecoveryNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [imgError, setImgError] = useState(false);

  const isAbnormalSave =
    saveLoadStatus === 'CORRUPTED' ||
    saveLoadStatus === 'DECRYPT_FAILED' ||
    saveLoadStatus === 'UNSUPPORTED_VERSION' ||
    saveLoadStatus === 'MIGRATION_FAILED' ||
    saveLoadStatus === 'RECOVERY_REQUIRED';

  const diagInfo = buildDiagnosticRawInfo(rawSavePayload);
  const displayTruncatedPreview = diagInfo.previewPrefix ?? rawSaveSnippet;

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      const action = resolveTitleScreenKeyAction({
        key: e.key,
        isInput,
        isAbnormalSave,
        confirmNew,
        confirmCorruptedReset,
        hasSave,
        nameInput,
      });
      if (action.type === 'none') return;
      e.preventDefault();
      if (action.type === 'continue') {
        onContinue();
      } else if (action.type === 'reset_and_start') {
        const res = onResetAndStart(action.playerName);
        if (res && !res.ok && res.message) {
          setRecoveryNotice({ ok: false, text: res.message });
        }
      } else if (action.type === 'overwrite_corrupted') {
        const res = onOverwriteCorruptedWithNew
          ? onOverwriteCorruptedWithNew(action.playerName)
          : onResetAndStart(action.playerName);
        if (res && !res.ok && res.message) {
          setRecoveryNotice({ ok: false, text: res.message });
        }
      } else if (action.type === 'start_new') {
        const res = onStartNew(action.playerName);
        if (res && !res.ok && res.message) {
          setRecoveryNotice({ ok: false, text: res.message });
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [
    hasSave,
    confirmNew,
    confirmCorruptedReset,
    isAbnormalSave,
    nameInput,
    onContinue,
    onResetAndStart,
    onOverwriteCorruptedWithNew,
    onStartNew,
  ]);

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#0A0C10] flex flex-col justify-between select-none">
      {/* Key-Art Atmospheric Backdrop */}
      {!imgError ? (
        <img
          src={TITLE_BG_IMAGE}
          alt="武道长生录云海山亭水墨主视觉"
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-90"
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

      {/* Measured Ink Scrim on Left 45% Negative Space for Crisp Legibility */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(95deg, rgba(10,12,16,0.96) 0%, rgba(10,12,16,0.82) 38%, rgba(10,12,16,0.28) 68%, rgba(10,12,16,0.12) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-32 pointer-events-none"
        style={{
          background: 'linear-gradient(to top, rgba(10,12,16,0.92), transparent)',
        }}
      />

      {/* Main Left-Anchored Title Composition over Calm Negative Space */}
      <main className="relative z-10 flex flex-1 items-center px-6 sm:px-14 lg:px-20 py-12">
        <div className="w-full max-w-md space-y-8">
          {/* Bespoke Inline SVG Calligraphic Crest & Title Lockup */}
          <div className="space-y-4">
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
          </div>

          {/* Primary Action Zone */}
          <div className="space-y-4">
            {isAbnormalSave ? (
              <div className="space-y-4 p-4 bg-[#171214]/95 border border-[#C76C63]/55 rounded-sm">
                <div className="space-y-1.5">
                  <div className="text-sm font-semibold text-[#F2B8B2]">
                    {saveLoadStatus === 'RECOVERY_REQUIRED'
                      ? '检测到主存档缺失，已定位到本地原始备份'
                      : '检测到本地存档异常，已自动锁定防止覆盖'}
                  </div>
                  <p className="text-xs text-[#D6CEBE] leading-relaxed">
                    {saveErrorReason ?? `异常状态：${saveLoadStatus}`}
                  </p>
                  <p className="text-[11px] text-[#A8A090]">
                    系统已严格禁止自动保存到原始存档槽，不会静默覆写或重置您的数据。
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
                    {hasBackupRecoverable && onRecoverBackup && (
                      <button
                        type="button"
                        onClick={() => {
                          const res = onRecoverBackup();
                          if (res && !res.ok) {
                            setRecoveryNotice({ ok: false, text: res.message });
                          } else if (res?.ok) {
                            setRecoveryNotice({ ok: true, text: res.message });
                          }
                        }}
                        className="w-full px-5 py-3 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold text-sm rounded-sm transition-colors cursor-pointer"
                      >
                        {backupPreview
                          ? `从本地备份恢复（${backupPreview.playerName} · ${backupPreview.realmName}）`
                          : '从本地备份恢复存档'}
                      </button>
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
                      {diagInfo.hasFullPayload && diagInfo.fullPayload && (
                        <button
                          type="button"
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
                                a.download = `wdcs_abnormal_save_raw_${Date.now()}.txt`;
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
                      <button
                        type="button"
                        onClick={() => setConfirmCorruptedReset(true)}
                        className="flex-1 px-3 py-2.5 border border-[#C76C63]/45 text-[#E5988E] hover:text-[#F8C8C2] text-xs rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                      >
                        放弃异常存档并重开
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3 pt-1 border-t border-[#C76C63]/30">
                    <p className="text-xs text-[#F2B8B2]">
                      二次确认：此操作将先完整留存当前异常主档至恢复保护槽，并在新档写入且回读校验成功后开启新角色。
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
                        onClick={() => {
                          const res = onOverwriteCorruptedWithNew
                            ? onOverwriteCorruptedWithNew(nameInput)
                            : onResetAndStart(nameInput);
                          if (res && !res.ok && res.message) {
                            setRecoveryNotice({ ok: false, text: res.message });
                            setConfirmCorruptedReset(false);
                          }
                        }}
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
            ) : hasSave && !confirmNew ? (
              <div className="space-y-4">
                <div className="border-t border-b border-[#C9A96E]/20 py-3.5 text-sm text-[#D6CEBE] flex items-center justify-between">
                  <div>
                    <span className="text-[#8E8677]">当前存档 · </span>
                    <span className="font-semibold text-[#F5EFE3]">{savedPlayerName}</span>
                  </div>
                  <span className="text-[#C9A96E] font-medium">{savedRealmName}</span>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    type="button"
                    data-start="true"
                    onClick={onContinue}
                    className="flex-1 px-6 py-3.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold tracking-wider text-base rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    继续修行
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmNew(true)}
                    className="px-5 py-3.5 border border-[#C9A96E]/35 hover:border-[#C9A96E]/70 text-[#D6CEBE] hover:text-[#F5EFE3] text-sm rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    重开江湖
                  </button>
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
                    onClick={() => {
                      const res = hasSave ? onResetAndStart(nameInput) : onStartNew(nameInput);
                      if (res && !res.ok && res.message) {
                        setRecoveryNotice({ ok: false, text: res.message });
                      }
                    }}
                    className="flex-1 px-6 py-3.5 bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold tracking-wider text-base rounded-sm transition-colors cursor-pointer whitespace-nowrap"
                  >
                    {hasSave ? '覆盖存档并开启' : '开启江湖'}
                  </button>
                  {hasSave && (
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
      </main>

      {/* Single Flat Borderless Control Hint in Bottom Safe Margin */}
      <footer className="relative z-10 px-6 sm:px-14 lg:px-20 py-5 text-xs text-[#8E8677] tracking-wide">
        Enter / Space 进入江湖 · 自动战斗与采集挂机 · 最高支持 24 小时离线收益 · Esc 暂停与帮助
      </footer>
    </div>
  );
};
