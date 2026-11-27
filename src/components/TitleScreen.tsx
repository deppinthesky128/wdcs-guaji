import React, { useEffect, useState } from 'react';
import { TITLE_BG_IMAGE } from '../game/data/maps';

interface TitleScreenProps {
  hasSave: boolean;
  savedPlayerName?: string;
  savedRealmName?: string;
  onStartNew: (playerName: string) => void;
  onContinue: () => void;
  onResetAndStart: (playerName: string) => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  hasSave,
  savedPlayerName,
  savedRealmName,
  onStartNew,
  onContinue,
  onResetAndStart,
}) => {
  const [nameInput, setNameInput] = useState('无名少侠');
  const [confirmNew, setConfirmNew] = useState(false);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';
      if (e.key === 'Enter') {
        e.preventDefault();
        if (hasSave && !confirmNew) {
          onContinue();
        } else if (hasSave && confirmNew) {
          onResetAndStart(nameInput);
        } else {
          onStartNew(nameInput);
        }
      } else if (e.key === ' ' && !isInput) {
        e.preventDefault();
        if (hasSave && !confirmNew) {
          onContinue();
        } else {
          onStartNew(nameInput);
        }
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [hasSave, confirmNew, nameInput, onContinue, onResetAndStart, onStartNew]);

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

          {/* Primary Action Zone (<= 3 actions) */}
          <div className="space-y-4">
            {hasSave && !confirmNew ? (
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
                      hasSave ? onResetAndStart(nameInput) : onStartNew(nameInput)
                    }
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
