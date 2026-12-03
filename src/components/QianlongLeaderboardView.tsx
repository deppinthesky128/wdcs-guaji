import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { formatCompactCn } from '../game/format';
import {
  computeExplorationProgressSnapshot,
  getDefaultLeaderboardDisplayName,
  getLeaderboardCooldownRemainingSec,
  getLeaderboardMode,
  getLeaderboardModeLabel,
  getRealmDisplayNameForLeaderboard,
  LeaderboardMode,
  LeaderboardSortTab,
  QianlongLeaderboardEntry,
  sanitizeLeaderboardPlayerName,
  syncLeaderboardPeakCombatPower,
} from '../game/systems/leaderboardSystem';
import { computeDerivedStats } from '../game/systems/statsSystem';
import { GameState } from '../game/types';
import {
  fetchLeaderboardEntries,
  getCachedAnonymousUid,
  submitToLeaderboard,
} from '../services/leaderboardService';

interface QianlongLeaderboardViewProps {
  state: GameState;
  onUpdateLeaderboardMeta: (patch: {
    displayName?: string;
    peakCombatPower?: number;
    lastSubmittedAt?: number;
  }) => void;
}

const SORT_TABS: ReadonlyArray<{ id: LeaderboardSortTab; label: string; desc: string }> = [
  { id: 'power', label: '最高战力榜', desc: '按历史最高战力降序（对数精度排序）' },
  { id: 'realm', label: '最高境界榜', desc: '按最高境界降序，同境按战力' },
  { id: 'exploration', label: '探索进度榜', desc: '按模式探索度降序，同度按境界' },
];

function formatUpdatedTime(tsMs: number): string {
  if (!tsMs || !Number.isFinite(tsMs) || tsMs <= 0) return '刚刚';
  const diffSec = Math.max(0, Math.floor((Date.now() - tsMs) / 1000));
  if (diffSec < 60) return `${diffSec}秒前`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}分钟前`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}小时前`;
  const d = new Date(tsMs);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mi = String(d.getMinutes()).padStart(2, '0');
  return `${mm}-${dd} ${hh}:${mi}`;
}

export const QianlongLeaderboardView: React.FC<QianlongLeaderboardViewProps> = ({
  state,
  onUpdateLeaderboardMeta,
}) => {
  const playerMode = getLeaderboardMode(state);
  const [boardMode, setBoardMode] = useState<LeaderboardMode>(playerMode);
  const [sortTab, setSortTab] = useState<LeaderboardSortTab>('power');
  const [displayNameInput, setDisplayNameInput] = useState<string>(() =>
    getDefaultLeaderboardDisplayName(state)
  );
  const [entries, setEntries] = useState<QianlongLeaderboardEntry[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [degradedNotice, setDegradedNotice] = useState<string | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [myUid, setMyUid] = useState<string | null>(() => getCachedAnonymousUid());
  const [nowMs, setNowMs] = useState<number>(() => Date.now());

  // Sync default board mode when player toggles Mod in another tab and returns
  useEffect(() => {
    setBoardMode(playerMode);
  }, [playerMode]);

  // 1-second timer only while cooldown is active
  const cooldownSec = getLeaderboardCooldownRemainingSec(state, nowMs);
  useEffect(() => {
    if (cooldownSec <= 0) return;
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, [cooldownSec]);

  const currentStats = useMemo(() => computeDerivedStats(state), [state]);
  const localPeakPower = Math.max(
    state.leaderboard?.peakCombatPower ?? 0,
    Number.isFinite(currentStats.combatPower) ? Math.round(currentStats.combatPower) : 0
  );
  const localRealmName = getRealmDisplayNameForLeaderboard(state.realmIndex);
  const localExploration = useMemo(() => computeExplorationProgressSnapshot(state), [state]);

  const loadEntries = useCallback(
    async (targetMode: LeaderboardMode, targetSort: LeaderboardSortTab, force = false) => {
      setLoading(true);
      setFetchError(null);
      setDegradedNotice(null);
      const res = await fetchLeaderboardEntries(targetMode, targetSort, force);
      setLoading(false);
      setMyUid(getCachedAnonymousUid());
      if (res.entries.length > 0 || res.ok) {
        setEntries(res.entries);
      } else {
        setEntries([]);
      }
      if (res.degradedNotice) {
        setDegradedNotice(res.degradedNotice);
      }
      if (!res.ok && res.errorMessage) {
        setFetchError(res.errorMessage);
      }
    },
    []
  );

  // Read-only initial fetch and tab switch fetch (NEVER auto-uploads player data)
  useEffect(() => {
    void loadEntries(boardMode, sortTab, false);
  }, [boardMode, sortTab, loadEntries]);

  const myRank = useMemo(() => {
    if (!myUid || boardMode !== playerMode) return null;
    const idx = entries.findIndex((e) => e.uid === myUid);
    return idx >= 0 ? idx + 1 : null;
  }, [entries, myUid, boardMode, playerMode]);

  const handleSaveDisplayNameBlur = () => {
    const check = sanitizeLeaderboardPlayerName(
      displayNameInput,
      getDefaultLeaderboardDisplayName(state)
    );
    if (check.ok && check.name !== state.leaderboard?.displayName) {
      setDisplayNameInput(check.name);
      onUpdateLeaderboardMeta({ displayName: check.name });
    }
  };

  const handleManualSubmit = async () => {
    if (submitting) return;
    const currentNow = Date.now();
    setNowMs(currentNow);
    const cd = getLeaderboardCooldownRemainingSec(state, currentNow);
    if (cd > 0) {
      setFeedback({ ok: false, text: `上传冷却中，请在 ${cd} 秒后再更新榜位。` });
      return;
    }

    const nameCheck = sanitizeLeaderboardPlayerName(displayNameInput, '');
    if (!nameCheck.ok) {
      setFeedback({ ok: false, text: nameCheck.reason ?? '上榜道号不合法。' });
      return;
    }

    // Clone minimal draft so syncLeaderboardPeakCombatPower doesn't mutate React state directly
    const snapshotState: GameState = {
      ...state,
      leaderboard: {
        ...(state.leaderboard ?? { peakCombatPower: localPeakPower }),
        displayName: nameCheck.name,
        peakCombatPower: localPeakPower,
      },
    };
    const refreshedPeak = syncLeaderboardPeakCombatPower(snapshotState, currentStats.combatPower);

    setSubmitting(true);
    setFeedback(null);
    const res = await submitToLeaderboard(snapshotState, nameCheck.name);
    setSubmitting(false);

    if (!res.ok) {
      setFeedback({ ok: false, text: res.reason ?? '登榜上传失败，请稍后重试。' });
      return;
    }

    if (res.uid) {
      setMyUid(res.uid);
    }
    const submittedAt = res.submittedAt ?? Date.now();
    setNowMs(submittedAt);
    setDisplayNameInput(nameCheck.name);
    onUpdateLeaderboardMeta({
      displayName: nameCheck.name,
      peakCombatPower: refreshedPeak,
      lastSubmittedAt: submittedAt,
    });
    setFeedback({
      ok: true,
      text: `已成功登临【${getLeaderboardModeLabel(playerMode)}】！仅本次手动点击已同步云端。`,
    });

    if (boardMode !== playerMode) {
      setBoardMode(playerMode);
    }
    await loadEntries(playerMode, sortTab, true);
  };

  const hasSubmittedBefore = Boolean(state.leaderboard?.lastSubmittedAt);

  return (
    <div className="space-y-5">
      {/* Page Title */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">潜龙榜</h1>
            <span
              className={`px-2 py-0.5 text-[11px] rounded-xs border ${
                playerMode === 'perfect_zhetian'
                  ? 'bg-[#C9A96E]/15 border-[#C9A96E]/45 text-[#E2C896]'
                  : 'bg-[#4C9A7A]/15 border-[#4C9A7A]/45 text-[#7EC8A7]'
              }`}
            >
              当前存档：{getLeaderboardModeLabel(playerMode)}
            </span>
          </div>
          <p className="text-xs text-[#A8A090] mt-1">
            双站互通全服天骄榜单 · 原版与《完美世界 × 遮天》Mod 自动分榜 · 仅玩家手动点击「登临潜龙榜」时上传数据。
          </p>
        </div>
      </div>

      {/* Top Personal Card */}
      <section className="p-4 sm:p-5 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <label
                htmlFor="qianlong-display-name"
                className="text-xs text-[#A8A090] shrink-0"
              >
                上榜道号（2–12字）：
              </label>
              <input
                id="qianlong-display-name"
                type="text"
                maxLength={12}
                value={displayNameInput}
                onChange={(e) => setDisplayNameInput(e.target.value)}
                onBlur={handleSaveDisplayNameBlur}
                placeholder="输入上榜道号（默认存档名）"
                className="px-2.5 py-1 text-xs bg-[#101319] border border-[#C9A96E]/35 text-[#F5EFE3] rounded-xs focus:border-[#E2C896] focus:outline-none w-48"
              />
              <span className="px-2 py-0.5 text-[11px] bg-[#1C212B] border border-[#E8E2D5]/12 text-[#D6CEBE] rounded-xs font-num">
                {myRank !== null
                  ? `当前榜内：第 ${myRank} 名`
                  : boardMode === playerMode
                    ? '尚未登榜'
                    : `本档属${getLeaderboardModeLabel(playerMode)}`}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div className="p-2.5 bg-[#101319] border border-[#E8E2D5]/8 rounded-xs">
                <div className="text-[11px] text-[#8E8677]">历史最高战力</div>
                <div
                  className="font-num text-sm font-bold text-[#E2C896] mt-0.5"
                  title={localPeakPower.toLocaleString()}
                >
                  {formatCompactCn(localPeakPower)}
                </div>
              </div>
              <div className="p-2.5 bg-[#101319] border border-[#E8E2D5]/8 rounded-xs">
                <div className="text-[11px] text-[#8E8677]">最高境界</div>
                <div className="text-sm font-semibold text-[#F5EFE3] mt-0.5">
                  {localRealmName}{' '}
                  <span className="font-num text-[11px] text-[#8E8677]">
                    (R{state.realmIndex})
                  </span>
                </div>
              </div>
              <div className="p-2.5 bg-[#101319] border border-[#E8E2D5]/8 rounded-xs">
                <div className="text-[11px] text-[#8E8677]">
                  探索进度（{localExploration.done}/{localExploration.total}）
                </div>
                <div className="text-xs font-semibold text-[#7EC8A7] mt-0.5 truncate">
                  <span className="font-num text-sm">{localExploration.pct.toFixed(1)}%</span> ·{' '}
                  {localExploration.highestTitle}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={submitting || cooldownSec > 0}
              onClick={() => void handleManualSubmit()}
              className={`px-4 py-2 text-xs font-semibold rounded-xs transition-colors whitespace-nowrap ${
                submitting || cooldownSec > 0
                  ? 'bg-[#252B36] text-[#8E8677] border border-[#E8E2D5]/10 cursor-not-allowed'
                  : 'bg-[#C9A96E] hover:bg-[#DFC086] text-[#111317] cursor-pointer'
              }`}
            >
              {submitting
                ? '正在刻名登榜...'
                : cooldownSec > 0
                  ? `冷却中 (${cooldownSec}s)`
                  : hasSubmittedBefore
                    ? '更新我的榜位'
                    : '登临潜龙榜'}
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadEntries(boardMode, sortTab, true)}
              className="px-3.5 py-2 text-xs border border-[#C9A96E]/40 text-[#E2C896] hover:bg-[#C9A96E]/10 rounded-xs cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {loading ? '刷新中...' : '刷新榜单'}
            </button>
          </div>
        </div>

        {boardMode !== playerMode && (
          <div className="text-[11px] text-[#C9A96E]/90 bg-[#C9A96E]/8 border border-[#C9A96E]/25 px-3 py-1.5 rounded-xs">
            提示：您正在浏览【{getLeaderboardModeLabel(boardMode)}】；当前存档属于【
            {getLeaderboardModeLabel(playerMode)}】，点击「登临潜龙榜」将自动提交至【
            {getLeaderboardModeLabel(playerMode)}】。
          </div>
        )}

        {feedback && (
          <div
            className={`text-xs px-3 py-2 rounded-xs border ${
              feedback.ok
                ? 'bg-[#4C9A7A]/12 border-[#4C9A7A]/40 text-[#7EC8A7]'
                : 'bg-[#A8483E]/15 border-[#A8483E]/45 text-[#F09A90]'
            }`}
          >
            {feedback.text}
          </div>
        )}
      </section>

      {/* Two-Tier Switcher */}
      <div className="space-y-2.5">
        {/* Row 1: Mode Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#8E8677] mr-1">分榜切换：</span>
          {(['vanilla', 'perfect_zhetian'] as LeaderboardMode[]).map((m) => {
            const active = boardMode === m;
            return (
              <button
                key={m}
                type="button"
                onClick={() => setBoardMode(m)}
                className={`px-3.5 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                    : 'bg-[#151921] text-[#D6CEBE] border-[#E8E2D5]/12 hover:border-[#C9A96E]/40'
                }`}
              >
                {getLeaderboardModeLabel(m)}
                {m === playerMode ? '（本档模式）' : ''}
              </button>
            );
          })}
        </div>

        {/* Row 2: Sort Dimension Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#8E8677] mr-1">排序维度：</span>
            {SORT_TABS.map((t) => {
              const active = sortTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSortTab(t.id)}
                  className={`px-3 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1E2531] text-[#E2C896] border-[#C9A96E]/60 font-semibold'
                      : 'bg-[#12161E] text-[#A8A090] border-[#E8E2D5]/10 hover:text-[#ECE6D9]'
                  }`}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[#8E8677]">
            {SORT_TABS.find((t) => t.id === sortTab)?.desc} · 展示前 100 名
          </span>
        </div>
      </div>

      {/* Notices / Degraded / Error Banners */}
      {degradedNotice && (
        <div className="text-xs px-3.5 py-2 bg-[#C9A96E]/10 border border-[#C9A96E]/35 text-[#E2C896] rounded-xs">
          {degradedNotice}
        </div>
      )}

      {fetchError && (
        <div className="p-4 bg-[#1A1517] border border-[#A8483E]/40 text-xs text-[#F09A90] rounded-xs space-y-1">
          <div className="font-semibold">云端榜单暂时无法访问（已启用离线保护）</div>
          <div>{fetchError}</div>
        </div>
      )}

      {/* Top 100 Table */}
      <section className="bg-[#151921] border border-[#E8E2D5]/10 rounded-xs overflow-hidden">
        {loading && entries.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#A8A090]">
            正在探查天机榜卷，请稍候...
          </div>
        ) : entries.length === 0 ? (
          <div className="py-12 text-center text-xs text-[#8E8677] space-y-1.5">
            <div>【{getLeaderboardModeLabel(boardMode)}】暂未收录任何天骄记录。</div>
            <div>点击上方「登临潜龙榜」即可成为首位留名修士！</div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#101319] text-[#8E8677] border-b border-[#E8E2D5]/10">
                  <th className="py-2.5 px-3 font-medium w-16">排名</th>
                  <th className="py-2.5 px-3 font-medium">道号</th>
                  <th className="py-2.5 px-3 font-medium">最高境界</th>
                  <th className="py-2.5 px-3 font-medium">最高战力</th>
                  <th className="py-2.5 px-3 font-medium min-w-[180px]">探索进度</th>
                  <th className="py-2.5 px-3 font-medium text-right">更新时间</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E8E2D5]/6">
                {entries.map((entry, idx) => {
                  const rank = idx + 1;
                  const isMe = Boolean(myUid && entry.uid === myUid);
                  const badgeClass =
                    rank === 1
                      ? 'bg-[#E2C896]/20 text-[#F3D999] border-[#E2C896]/60'
                      : rank === 2
                        ? 'bg-[#D6DCE5]/15 text-[#E3E8F0] border-[#D6DCE5]/45'
                        : rank === 3
                          ? 'bg-[#D49A6A]/18 text-[#E8B388] border-[#D49A6A]/50'
                          : 'bg-[#1B2029] text-[#8E8677] border-[#E8E2D5]/10';

                  return (
                    <tr
                      key={`${entry.mode}_${entry.uid}`}
                      className={`transition-colors ${
                        isMe
                          ? 'bg-[#C9A96E]/10 hover:bg-[#C9A96E]/15'
                          : 'hover:bg-[#1B202A]/60'
                      }`}
                    >
                      <td className="py-2.5 px-3 font-num">
                        <span
                          className={`inline-flex items-center justify-center min-w-[28px] px-1.5 py-0.5 text-[11px] font-bold border rounded-xs ${badgeClass}`}
                        >
                          {rank}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-[#F5EFE3] truncate max-w-[140px]">
                            {entry.playerName}
                          </span>
                          {isMe && (
                            <span className="px-1.5 py-0.2 text-[10px] bg-[#4C9A7A]/20 border border-[#4C9A7A]/50 text-[#7EC8A7] rounded-xs">
                              我
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-[#D6CEBE] whitespace-nowrap">
                        {entry.realmName}
                        <span className="ml-1 font-num text-[10px] text-[#8E8677]">
                          (R{entry.realmIndex})
                        </span>
                      </td>
                      <td
                        className="py-2.5 px-3 font-num font-semibold text-[#E2C896] whitespace-nowrap"
                        title={entry.peakCombatPowerStr}
                      >
                        {formatCompactCn(entry.peakCombatPower)}
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-num text-[#7EC8A7]">
                              {entry.explorationPct.toFixed(1)}%
                            </span>
                            <span className="text-[#8E8677] truncate max-w-[150px]">
                              {entry.highestExplorationTitle}
                            </span>
                          </div>
                          <div className="w-full h-1.5 bg-[#101319] rounded-xs overflow-hidden">
                            <div
                              className="h-full bg-[#4C9A7A]"
                              style={{
                                width: `${Math.min(100, Math.max(0, entry.explorationPct))}%`,
                              }}
                            />
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-right font-num text-[11px] text-[#8E8677] whitespace-nowrap">
                        {formatUpdatedTime(entry.updatedAtMs)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
