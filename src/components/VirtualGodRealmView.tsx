import React, { useEffect, useMemo, useState } from 'react';
import { COMBAT_STYLES } from '../game/data/combatStylesData';
import { getRealmByIndex } from '../game/data/realms';
import { TALENTS } from '../game/data/talentsData';
import {
  VIRTUAL_GOD_GENIUS_RIVALS,
  VIRTUAL_GOD_SHOP_ITEMS,
  VIRTUAL_GOD_TRIAL_MAP,
  VIRTUAL_GOD_ZONES,
} from '../game/data/virtualGodRealmData';
import { formatCompactCn } from '../game/format';
import { ensureCombatBuildState } from '../game/systems/combatBuildSystem';
import { ensureTalentsState } from '../game/systems/talentsSystem';
import { getKunpengActiveBonuses } from '../game/systems/tenFiendsSystem';
import { formatCountdownMmSs } from '../game/systems/explorationSystem';
import {
  checkVirtualGodEntry,
  ensureVirtualGodRealmState,
  getAllVirtualGodZonesStatus,
  getEffectiveVirtualGodFatigue,
  getVirtualGodLeaderboards,
  getVirtualGodRestCooldownRemainingSec,
  VirtualGodTrialRunResult,
} from '../game/systems/virtualGodRealmSystem';
import {
  CombatStyleId,
  GameState,
  VirtualGodTrialType,
  VirtualGodZoneId,
} from '../game/types';

interface VirtualGodRealmViewProps {
  state: GameState;
  onEnterVirtualGodRealm: () => { ok: boolean; message: string };
  onRestSpirit: () => { ok: boolean; message: string };
  onRunTrial: (trialId: string, puzzleAnswerId?: string) => VirtualGodTrialRunResult;
  onChallengeRival: (rivalId: string) => VirtualGodTrialRunResult;
  onLeaveRealmRecord: () => { ok: boolean; message: string };
  onChallengeRealmRecord: (targetRealmIndex: number) => VirtualGodTrialRunResult;
  onRunKunpengDrill: (styleId: CombatStyleId) => { ok: boolean; message: string };
  onPurchaseShopItem: (shopItemId: string, targetTalentId?: string) => { ok: boolean; message: string };
  onNavigateToExploration: () => void;
}

type VgrSubTab = 'zones' | 'rivals' | 'kunpeng' | 'shop' | 'records';

const TRIAL_TYPE_META: Record<VirtualGodTrialType, { label: string; colorClass: string }> = {
  basic_combat: { label: '基础战斗', colorClass: 'text-[#E2C896] bg-[#C9A96E]/15 border-[#C9A96E]/35' },
  gauntlet: { label: '连续车轮战', colorClass: 'text-[#E89B8E] bg-[#B84A39]/18 border-[#B84A39]/40' },
  survival: { label: '极限生存', colorClass: 'text-[#7EC8A7] bg-[#4C9A7A]/18 border-[#4C9A7A]/40' },
  agility: { label: '身法鲲鹏', colorClass: 'text-[#8AB8F5] bg-[#5B8FD6]/18 border-[#5B8FD6]/40' },
  puzzle: { label: '古碑解谜', colorClass: 'text-[#C8A6F0] bg-[#9E7AC4]/18 border-[#9E7AC4]/40' },
  comprehensive: { label: '综合殿试', colorClass: 'text-[#F3CE84] bg-[#C9A96E]/22 border-[#C9A96E]/50' },
};

const ALL_STYLES: CombatStyleId[] = ['sword', 'blade', 'body', 'agility', 'five_elements'];

export const VirtualGodRealmView: React.FC<VirtualGodRealmViewProps> = ({
  state,
  onEnterVirtualGodRealm,
  onRestSpirit,
  onRunTrial,
  onChallengeRival,
  onLeaveRealmRecord,
  onChallengeRealmRecord,
  onRunKunpengDrill,
  onPurchaseShopItem,
  onNavigateToExploration,
}) => {
  ensureCombatBuildState(state);
  ensureTalentsState(state);
  const vgr = ensureVirtualGodRealmState(state);
  const entryCheck = useMemo(() => checkVirtualGodEntry(state), [state]);
  const zonesStatus = useMemo(() => getAllVirtualGodZonesStatus(state), [state]);
  const leaderboards = useMemo(() => getVirtualGodLeaderboards(state), [state]);
  const kpBonus = useMemo(() => getKunpengActiveBonuses(state), [state]);

  const [subTab, setSubTab] = useState<VgrSubTab>('zones');
  const [selectedZoneId, setSelectedZoneId] = useState<VirtualGodZoneId>('vgr_initial_trial');
  const [puzzleChoices, setPuzzleChoices] = useState<Record<string, string>>({});
  const [selectedTalentId, setSelectedTalentId] = useState<string>('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const activeStyleId = state.combatBuild.activeStyleId;
  const activeStyleName = COMBAT_STYLES[activeStyleId]?.name ?? activeStyleId;
  const currentRealm = getRealmByIndex(state.realmIndex);

  const ownedComprehendableTalents = useMemo(
    () =>
      Object.values(state.talents.entries)
        .filter((e) => e.unlocked && e.comprehension < 100 && TALENTS[e.id])
        .map((e) => ({
          id: e.id,
          name: TALENTS[e.id].name,
          tier: TALENTS[e.id].tier,
          comprehension: e.comprehension,
        })),
    [state.talents.entries]
  );

  const effectiveTargetTalentId =
    selectedTalentId && ownedComprehendableTalents.some((t) => t.id === selectedTalentId)
      ? selectedTalentId
      : (ownedComprehendableTalents[0]?.id ?? '');

  const activeZoneBundle =
    zonesStatus.find((z) => z.zone.id === selectedZoneId) ?? zonesStatus[0];

  const realmRecordList = useMemo(
    () => Object.values(vgr.realmRecords).sort((a, b) => a.realmIndex - b.realmIndex),
    [vgr.realmRecords]
  );

  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const alreadyRecordedCurrentRealm = Boolean(vgr.realmRecords[state.realmIndex]);
  const effectiveFatigue = getEffectiveVirtualGodFatigue(state, nowMs);
  const fatiguePct = Math.min(100, Math.round((effectiveFatigue / Math.max(1, vgr.maxFatigue)) * 100));
  const restCooldownSec = getVirtualGodRestCooldownRemainingSec(state, nowMs);

  return (
    <div data-testid="virtual-god-realm-view" className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <div className="text-[11px] text-[#C9A96E] tracking-[0.2em]">
            第三卷核心体系 · 精神投影试炼与下界八域天骄交锋
          </div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-1">
            虚神界 · 精神投影试炼殿
          </h1>
          <p className="text-xs text-[#A8A090] mt-1">
            精神投影入界：继承功法、流派、神通与部分装备加成；挑战失败绝不损毁现实装备、行囊与修为。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onNavigateToExploration}
            className="px-3 py-1.5 text-xs border border-[#C9A96E]/40 text-[#E2C896] hover:bg-[#C9A96E]/12 rounded-xs cursor-pointer"
          >
            前往第三卷《下界八域》
          </button>
          {entryCheck.eligible && (
            <button
              type="button"
              data-testid="vgr-rest-spirit-btn"
              disabled={restCooldownSec > 0}
              onClick={() => {
                const res = onRestSpirit();
                setNowMs(Date.now());
                setFeedback({ ok: res.ok, text: res.message });
              }}
              className="px-3.5 py-1.5 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] disabled:bg-[#242934] disabled:text-[#8E8677] disabled:cursor-not-allowed text-[#0D1114] rounded-xs cursor-pointer font-num"
            >
              {restCooldownSec > 0
                ? `静心调神冷却中 (${formatCountdownMmSs(restCooldownSec)})`
                : '静心调神恢复疲劳 (30分冷却)'}
            </button>
          )}
        </div>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`px-4 py-2.5 rounded-xs border text-xs leading-relaxed ${
            feedback.ok
              ? 'bg-[#4C9A7A]/12 border-[#4C9A7A]/40 text-[#9AD9BC]'
              : 'bg-[#B84A39]/12 border-[#B84A39]/40 text-[#E89B8E]'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Entry Gate (if prerequisites not yet fulfilled OR not yet formally entered) */}
      {!entryCheck.eligible ? (
        <section
          data-testid="vgr-entry-gate-locked"
          className="p-5 bg-[#151921] border border-[#C9A96E]/35 rounded-xs space-y-4"
        >
          <div>
            <h2 className="font-serif-title text-lg font-bold text-[#E2C896]">
              虚神界精神接引尚未开启
            </h2>
            <p className="text-xs text-[#BDB5A5] mt-1 leading-relaxed">
              须完成第一卷《石村与大荒》、第二卷《北海鲲鹏巢》传承试炼获得鲲鹏传承印记，并踏足炼虚期以上，方可引动青石古殿精神接引。
            </p>
          </div>

          <div className="space-y-2">
            {entryCheck.checks.map((chk) => (
              <div
                key={chk.label}
                className="px-3.5 py-2.5 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <div className="font-semibold text-[#F5EFE3]">{chk.label}</div>
                  <div className="text-[11px] text-[#9A9386] mt-0.5">{chk.detail}</div>
                </div>
                <span
                  className={`font-num font-bold shrink-0 ${
                    chk.met ? 'text-[#7EC8A7]' : 'text-[#E07A68]'
                  }`}
                >
                  {chk.met ? '✓ 已达成' : '✗ 未达成'}
                </span>
              </div>
            ))}
          </div>
        </section>
      ) : (
        <>
          {/* First-time entry callout if eligible but not yet entered */}
          {!vgr.enteredAt && (
            <section className="p-4 bg-[#182120] border border-[#4C9A7A]/45 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="font-serif-title text-base font-bold text-[#7EC8A7]">
                  虚神界接引条件已全部圆满！
                </div>
                <div className="text-xs text-[#D6CEBE]">
                  点击开启精神投影，将首次踏足青石古殿并解锁下界八域古史交互线。
                </div>
              </div>
              <button
                type="button"
                data-testid="vgr-enter-btn"
                onClick={() => {
                  const res = onEnterVirtualGodRealm();
                  setFeedback({ ok: res.ok, text: res.message });
                }}
                className="px-4 py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] rounded-xs cursor-pointer shrink-0"
              >
                开启精神投影入界
              </button>
            </section>
          )}

          {/* Top Status Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-3.5 bg-[#151921] border border-[#C9A96E]/25 rounded-xs">
              <div className="text-[11px] text-[#8E8677]">虚神试炼积分</div>
              <div className="text-lg font-bold font-num text-[#E2C896] mt-0.5">
                {formatCompactCn(vgr.points)}
              </div>
              <div className="text-[11px] text-[#787266] font-num">
                累计获取 {formatCompactCn(vgr.totalPointsEarned)}
              </div>
            </div>

            <div className="p-3.5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs">
              <div className="flex items-center justify-between text-[11px] text-[#8E8677]">
                <span>精神投影疲劳</span>
                <span className="font-num text-[#D6CEBE]">
                  {effectiveFatigue}/{vgr.maxFatigue}
                </span>
              </div>
              <div className="h-2 bg-[#0F1218] rounded-xs overflow-hidden mt-2">
                <div
                  className={`h-full transition-all ${
                    fatiguePct >= 80 ? 'bg-[#B84A39]' : 'bg-[#4C9A7A]'
                  }`}
                  style={{ width: `${fatiguePct}%` }}
                />
              </div>
              <div className="text-[11px] text-[#787266] mt-1">满值暂停挑战 · 绝不损现实</div>
            </div>

            <div className="p-3.5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs">
              <div className="text-[11px] text-[#8E8677]">已开启区域 / 试炼</div>
              <div className="text-lg font-bold font-num text-[#7EC8A7] mt-0.5">
                {vgr.unlockedZones.length} / {VIRTUAL_GOD_ZONES.length} 域
              </div>
              <div className="text-[11px] text-[#787266] font-num">
                通关试炼 {vgr.clearedTrials.length} 场 · 击败天骄 {vgr.defeatedRivals.length} 位
              </div>
            </div>

            <div className="p-3.5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs">
              <div className="text-[11px] text-[#8E8677]">当前流派与鲲鹏协同</div>
              <div className="text-sm font-bold text-[#F5EFE3] mt-1 truncate">
                {activeStyleName}
              </div>
              <div className="text-[11px] text-[#8AB8F5] font-num mt-0.5">
                鲲鹏传承：第 {Math.min(4, kpBonus.stage)} 阶（五阶封印）
              </div>
            </div>

            <div className="p-3.5 bg-[#151921] border border-[#E8E2D5]/8 rounded-xs">
              <div className="text-[11px] text-[#8E8677]">连胜与石碑破极</div>
              <div className="text-lg font-bold font-num text-[#F3CE84] mt-0.5">
                {vgr.currentStreak} 连胜
              </div>
              <div className="text-[11px] text-[#787266] font-num">
                最高 {vgr.bestStreak} 连胜 · 破碑 {vgr.brokenRecordIds.length}/6
              </div>
            </div>
          </section>

          {/* Sub-Tab Bar */}
          <div className="flex flex-wrap gap-1.5 border-b border-[#E8E2D5]/10 pb-3">
            {(
              [
                { id: 'zones', label: '试炼七域' },
                { id: 'rivals', label: `天骄论道与破极榜（${vgr.defeatedRivals.length}/6）` },
                { id: 'kunpeng', label: '鲲鹏×流派协同演武' },
                { id: 'shop', label: '虚神兑换殿' },
                { id: 'records', label: '永久战绩档案' },
              ] as { id: VgrSubTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`vgr-tab-${t.id}`}
                onClick={() => setSubTab(t.id)}
                className={`px-3.5 py-1.5 text-xs rounded-xs border transition-colors cursor-pointer ${
                  subTab === t.id
                    ? 'bg-[#C9A96E] text-[#111317] font-semibold border-[#C9A96E]'
                    : 'bg-[#151921] text-[#A8A090] border-[#E8E2D5]/12 hover:text-[#F5EFE3]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {/* Last Trial Multi-Dimensional Combat Rating Card */}
          {vgr.lastTrialSummary && (
            <section
              data-testid="vgr-last-rating-card"
              className="p-4 bg-[#171C26] border border-[#C9A96E]/35 rounded-xs space-y-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-[#E2C896]">
                    最近投影评定 · {vgr.lastTrialSummary.trialName}
                  </span>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-bold rounded-xs font-num ${
                      vgr.lastTrialSummary.won
                        ? 'bg-[#4C9A7A]/20 text-[#7EC8A7]'
                        : 'bg-[#B84A39]/20 text-[#E89B8E]'
                    }`}
                  >
                    {vgr.lastTrialSummary.won ? '胜出' : '投影溃散'} · 评级{' '}
                    {vgr.lastTrialSummary.rating.grade} ({vgr.lastTrialSummary.rating.totalScore}/1000)
                  </span>
                </div>
                <span className="text-[11px] font-num text-[#A8A090]">
                  耗时 {vgr.lastTrialSummary.timeSec}s · 剩余气血{' '}
                  {vgr.lastTrialSummary.remainingHpPct}% · 积分 +{vgr.lastTrialSummary.pointsGained}
                </span>
              </div>
              <p className="text-xs text-[#D6CEBE]">{vgr.lastTrialSummary.narrative}</p>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-1 text-[11px] font-num">
                <div className="px-2.5 py-1.5 bg-[#12161F] rounded-xs text-[#E2C896]">
                  战斗效率 {vgr.lastTrialSummary.rating.efficiencyScore}/220
                </div>
                <div className="px-2.5 py-1.5 bg-[#12161F] rounded-xs text-[#7EC8A7]">
                  生存表现 {vgr.lastTrialSummary.rating.survivalScore}/220
                </div>
                <div className="px-2.5 py-1.5 bg-[#12161F] rounded-xs text-[#C8A6F0]">
                  功法神通 {vgr.lastTrialSummary.rating.skillScore}/200
                </div>
                <div className="px-2.5 py-1.5 bg-[#12161F] rounded-xs text-[#8AB8F5]">
                  底蕴配装 {vgr.lastTrialSummary.rating.resourceScore}/180
                </div>
                <div className="px-2.5 py-1.5 bg-[#12161F] rounded-xs text-[#F3CE84]">
                  流派协同 {vgr.lastTrialSummary.rating.styleSynergyScore}/180
                </div>
              </div>
            </section>
          )}

          {/* TAB 1: Seven Independent Trial Zones */}
          {subTab === 'zones' && (
            <div className="space-y-5">
              {/* 7-Zone Selector */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {zonesStatus.map(({ zone, unlocked, trials, clearedCount }) => {
                  const selected = zone.id === activeZoneBundle.zone.id;
                  return (
                    <button
                      key={zone.id}
                      type="button"
                      data-testid={`vgr-zone-${zone.id}`}
                      onClick={() => setSelectedZoneId(zone.id)}
                      className={`p-3 rounded-xs border text-left transition-colors cursor-pointer space-y-1 ${
                        selected
                          ? 'bg-[#1F2531] border-[#C9A96E]'
                          : unlocked
                            ? 'bg-[#151921] border-[#E8E2D5]/10 hover:border-[#C9A96E]/45'
                            : 'bg-[#11141A] border-[#E8E2D5]/6 opacity-70 hover:opacity-95'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1 text-[10px] font-num">
                        <span className="text-[#C9A96E]">第 {zone.order} 域</span>
                        <span className={unlocked ? 'text-[#7EC8A7]' : 'text-[#8E8677]'}>
                          {unlocked
                            ? `已通 ${clearedCount}/${trials.length}`
                            : '未开启'}
                        </span>
                      </div>
                      <div className="text-sm font-bold text-[#F5EFE3] truncate">{zone.name}</div>
                      <div className="text-[11px] text-[#9A9386] truncate">{zone.subtitle}</div>
                    </button>
                  );
                })}
              </div>

              {/* Active Zone Details + Trial Cards */}
              <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2 border-b border-[#E8E2D5]/8 pb-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-serif-title text-xl font-bold text-[#E2C896]">
                        {activeZoneBundle.zone.name}
                      </h2>
                      <span className="text-xs text-[#A8A090]">
                        {activeZoneBundle.zone.subtitle}
                      </span>
                    </div>
                    <p className="text-xs text-[#BDB5A5] mt-1 leading-relaxed">
                      {activeZoneBundle.zone.description}
                    </p>
                  </div>
                  <div className="text-xs font-num text-[#8E8677] shrink-0">
                    境界门槛：{getRealmByIndex(activeZoneBundle.zone.minRealmIndex).fullName}
                  </div>
                </div>

                {!activeZoneBundle.unlocked && (
                  <div className="p-3.5 bg-[#221718] border border-[#B84A39]/40 rounded-xs text-xs text-[#E89B8E]">
                    该虚神界区域尚未开启：需境界达到【
                    {getRealmByIndex(activeZoneBundle.zone.minRealmIndex).fullName}】
                    {activeZoneBundle.zone.requiredClearedTrials?.length
                      ? `并通关前置试炼【${activeZoneBundle.zone.requiredClearedTrials
                          .map((tid) => VIRTUAL_GOD_TRIAL_MAP[tid]?.name ?? tid)
                          .join('、')}】`
                      : ''}
                    {activeZoneBundle.zone.requiredPlotFlags?.length
                      ? '，并查明隐藏空间坐标线索'
                      : ''}
                    。
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {activeZoneBundle.trials.map((trial) => {
                    const rec = vgr.trialRecords[trial.id];
                    const typeMeta = TRIAL_TYPE_META[trial.type];
                    const styleFavored = trial.favoredStyles?.includes(activeStyleId);
                    const pickedOpt = puzzleChoices[trial.id] ?? '';

                    return (
                      <div
                        key={trial.id}
                        data-testid={`vgr-trial-${trial.id}`}
                        className="p-4 bg-[#1A1F29] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-3"
                      >
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className={`px-2 py-0.5 text-[10px] font-semibold rounded-xs border ${typeMeta.colorClass}`}
                              >
                                {typeMeta.label}
                              </span>
                              {trial.standardizedStats && (
                                <span className="px-1.5 py-0.5 text-[10px] rounded-xs bg-[#212A38] text-[#8AB8F5] border border-[#5B8FD6]/35">
                                  属性标准化公平试炼
                                </span>
                              )}
                              {trial.kunpengSynergyBonus && (
                                <span className="px-1.5 py-0.5 text-[10px] rounded-xs bg-[#182723] text-[#7EC8A7] border border-[#4C9A7A]/35">
                                  鲲鹏传承协同+
                                </span>
                              )}
                            </div>
                            <span className="font-num text-[11px] text-[#A8A090]">
                              疲劳 -{trial.fatigueCost}
                            </span>
                          </div>

                          <div className="font-serif-title text-base font-bold text-[#F5EFE3]">
                            {trial.name}
                          </div>
                          <p className="text-xs text-[#BDB5A5] leading-relaxed">
                            {trial.description}
                          </p>
                          <div className="text-[11px] text-[#7EC8A7] bg-[#141A21] px-2.5 py-1.5 rounded-xs border border-[#4C9A7A]/25">
                            机制要点：{trial.mechanicSummary}
                          </div>

                          {trial.type !== 'puzzle' ? (
                            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] font-num text-[#A8A090]">
                              <span>对手：{trial.enemyName}</span>
                              <span>HP {formatCompactCn(trial.enemyHp)}</span>
                              <span>攻 {formatCompactCn(trial.enemyAtk)}</span>
                              {trial.waves && trial.waves > 1 && <span>共 {trial.waves} 波</span>}
                              {trial.targetSurviveTurns && (
                                <span>存活 {trial.targetSurviveTurns} 息</span>
                              )}
                            </div>
                          ) : (
                            trial.puzzleQuestion && (
                              <div className="space-y-2 pt-1">
                                <div className="text-xs text-[#E2C896] leading-relaxed">
                                  古碑命题：{trial.puzzleQuestion.prompt}
                                </div>
                                <div className="space-y-1.5">
                                  {trial.puzzleQuestion.options.map((opt) => (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() =>
                                        setPuzzleChoices((prev) => ({ ...prev, [trial.id]: opt.id }))
                                      }
                                      className={`w-full text-left px-3 py-2 text-xs rounded-xs border cursor-pointer transition-colors ${
                                        pickedOpt === opt.id
                                          ? 'bg-[#262E3E] border-[#C9A96E] text-[#F5EFE3]'
                                          : 'bg-[#131720] border-[#E8E2D5]/10 text-[#BDB5A5] hover:border-[#C9A96E]/40'
                                      }`}
                                    >
                                      {opt.label}
                                    </button>
                                  ))}
                                </div>
                                <div className="text-[11px] text-[#8E8677]">
                                  推演提示：{trial.puzzleQuestion.hint}
                                </div>
                              </div>
                            )
                          )}

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-num text-[#8E8677] pt-1 border-t border-[#E8E2D5]/6">
                            <span>
                              首通积分 +{trial.rewards.firstClearPoints} · 重刷 +{trial.rewards.vgrPoints}
                            </span>
                            {rec ? (
                              <span className="text-[#7EC8A7]">
                                最佳：{rec.bestGrade} ({rec.bestScore}) · {rec.bestTimeSec}s
                              </span>
                            ) : (
                              <span>尚未通关</span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] text-[#E2C896]">
                            {styleFavored ? `当前【${activeStyleName}】契合本试炼` : '支持全流派自由迎战'}
                          </span>
                          <button
                            type="button"
                            data-testid={`vgr-run-trial-${trial.id}`}
                            disabled={
                              !activeZoneBundle.unlocked ||
                              state.realmIndex < trial.minRealmIndex ||
                              (trial.type === 'puzzle' && !pickedOpt)
                            }
                            onClick={() => {
                              const res = onRunTrial(trial.id, pickedOpt || undefined);
                              setFeedback({ ok: res.won, text: res.message });
                            }}
                            className="px-4 py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer shrink-0"
                          >
                            {trial.type === 'puzzle' ? '提交古碑推演' : '发起投影试炼'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: Once-per-Realm Stone Stele Projections + 6 Historical Genius Rivals + 6-Category Leaderboards */}
          {subTab === 'rivals' && (
            <div className="space-y-6">
              {/* Once-per-Realm Stone Stele Projection Panel */}
              <section className="p-5 bg-[#151921] border border-[#C9A96E]/35 rounded-xs space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h2 className="font-serif-title text-lg font-bold text-[#E2C896]">
                      古老石碑 · 每境界一次个人留影纪录
                    </h2>
                    <p className="text-xs text-[#BDB5A5] mt-1">
                      每个修行境界仅可向古老石碑铭刻 1 份当下战力与流派投影（不可覆盖刷取），此后可随时回溯挑战昔日留影以印证成长破极。
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="vgr-leave-realm-record-btn"
                    disabled={alreadyRecordedCurrentRealm}
                    onClick={() => {
                      const res = onLeaveRealmRecord();
                      setFeedback({ ok: res.ok, text: res.message });
                    }}
                    className="px-4 py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer shrink-0"
                  >
                    {alreadyRecordedCurrentRealm
                      ? `【${currentRealm.fullName}】已留名石碑`
                      : `铭刻【${currentRealm.fullName}】石碑留影（限1次）`}
                  </button>
                </div>

                {realmRecordList.length === 0 ? (
                  <div className="p-3 bg-[#1A1F29] rounded-xs text-xs text-[#8E8677]">
                    尚未在石碑留下任何境界投影。点击右上角按钮，即可为当前境界永久封存一份可挑战的自身投影纪录。
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {realmRecordList.map((rec) => (
                      <div
                        key={rec.recordId}
                        className="p-3.5 bg-[#1A1F29] border border-[#E8E2D5]/10 rounded-xs flex items-center justify-between gap-3"
                      >
                        <div className="space-y-1 text-xs">
                          <div className="font-bold text-[#F5EFE3]">
                            {rec.realmName} · {rec.playerName}
                            {rec.beatenBySelf && (
                              <span className="ml-2 text-[10px] text-[#7EC8A7]">已破极超越</span>
                            )}
                          </div>
                          <div className="font-num text-[11px] text-[#A8A090]">
                            流派：{COMBAT_STYLES[rec.styleId]?.name ?? rec.styleId} · 战力{' '}
                            {formatCompactCn(rec.combatPower)} · 综评 {rec.ratingScore}
                          </div>
                          <div className="font-num text-[11px] text-[#787266]">
                            已挑战 {rec.timesChallenged} 次 · HP {formatCompactCn(rec.hp)} / 攻{' '}
                            {formatCompactCn(rec.atk)}
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid={`vgr-challenge-realm-rec-${rec.realmIndex}`}
                          onClick={() => {
                            const res = onChallengeRealmRecord(rec.realmIndex);
                            setFeedback({ ok: res.won, text: res.message });
                          }}
                          className="px-3.5 py-1.5 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] text-[#0D1114] rounded-xs cursor-pointer shrink-0"
                        >
                          挑战留影
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* 6 Historical Genius Projections */}
              <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-4">
                <div>
                  <h2 className="font-serif-title text-lg font-bold text-[#F5EFE3]">
                    下界八域天骄投影（切换克制流派可获 +18% 战术破招增幅）
                  </h2>
                  <p className="text-xs text-[#A8A090] mt-1">
                    每位天骄拥有独立战斗流派与绝技特性，请先观察弱点提示再调整自身流派与功法应战。
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {VIRTUAL_GOD_GENIUS_RIVALS.map((rival) => {
                    const zoneUnlocked = vgr.unlockedZones.includes(rival.zoneId);
                    const defeated = vgr.defeatedRivals.includes(rival.id);
                    const counterMatched = rival.counterStyles.includes(activeStyleId);

                    return (
                      <div
                        key={rival.id}
                        data-testid={`vgr-rival-${rival.id}`}
                        className={`p-4 rounded-xs border flex flex-col justify-between gap-3 ${
                          defeated
                            ? 'bg-[#17211F] border-[#4C9A7A]/40'
                            : 'bg-[#1A1F29] border-[#E8E2D5]/10'
                        }`}
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <div>
                              <span className="font-serif-title text-base font-bold text-[#E2C896]">
                                {rival.name}
                              </span>
                              <span className="ml-2 text-xs text-[#A8A090]">{rival.title}</span>
                            </div>
                            <span className="text-[11px] font-num text-[#7EC8A7]">
                              {defeated ? '已击败' : rival.eraTag}
                            </span>
                          </div>

                          <div className="text-xs text-[#D6CEBE]">
                            流派：{COMBAT_STYLES[rival.styleId]?.name ?? rival.styleId} · 绝学「
                            {rival.signatureMove}」
                          </div>
                          <div className="flex flex-wrap gap-1.5 text-[10px]">
                            {rival.traits.map((tr) => (
                              <span
                                key={tr}
                                className="px-1.5 py-0.5 bg-[#232936] text-[#BDB5A5] rounded-xs"
                              >
                                {tr}
                              </span>
                            ))}
                          </div>
                          <div className="text-[11px] text-[#8AB8F5]">
                            破招提示：{rival.weaknessHint}
                          </div>
                          <div className="text-[11px] font-num text-[#9A9386]">
                            HP {formatCompactCn(rival.hp)} · 攻 {formatCompactCn(rival.atk)} · 防{' '}
                            {formatCompactCn(rival.def)} · 首胜称号：{rival.firstClearTitle ?? '无'}
                          </div>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E8E2D5]/8">
                          <span
                            className={`text-[11px] ${
                              counterMatched ? 'text-[#7EC8A7] font-semibold' : 'text-[#8E8677]'
                            }`}
                          >
                            {counterMatched
                              ? `当前【${activeStyleName}】触发克制 +18%`
                              : `推荐克制：${rival.counterStyles
                                  .map((s) => COMBAT_STYLES[s]?.name ?? s)
                                  .join(' / ')}`}
                          </span>
                          <button
                            type="button"
                            data-testid={`vgr-challenge-rival-${rival.id}`}
                            disabled={!zoneUnlocked}
                            onClick={() => {
                              const res = onChallengeRival(rival.id);
                              setFeedback({ ok: res.won, text: res.message });
                            }}
                            className="px-3.5 py-1.5 text-xs font-semibold bg-[#B84A39] hover:bg-[#CA5947] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#F5EFE3] rounded-xs cursor-pointer shrink-0"
                          >
                            {zoneUnlocked ? '发起天骄论道' : '区域未开启'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* 6-Category Breakable Leaderboards */}
              <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
                <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                  虚神界六维破极石碑榜（打破基准纪录即获额外虚神积分）
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {leaderboards.map((row) => (
                    <div
                      key={row.category}
                      className={`p-3.5 rounded-xs border space-y-1.5 text-xs ${
                        row.playerBeatBaseline
                          ? 'bg-[#17231E] border-[#4C9A7A]/45'
                          : 'bg-[#1A1F29] border-[#E8E2D5]/10'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#F5EFE3]">{row.categoryLabel}</span>
                        <span
                          className={`text-[10px] font-semibold ${
                            row.playerBeatBaseline ? 'text-[#7EC8A7]' : 'text-[#E2C896]'
                          }`}
                        >
                          {row.playerBeatBaseline ? '已破碑留名' : `破碑 +${row.breakRewardPoints}`}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#9A9386]">
                        石碑原主：{row.baselineHolder}（{row.baselineDisplay}）
                      </div>
                      <div className="font-num text-xs text-[#E2C896]">
                        我的当前纪录：{row.playerDisplay}
                      </div>
                      <div className="text-[11px] text-[#787266]">{row.note}</div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: Kunpeng 1..4 x 5 Combat Styles Synergy Drill */}
          {subTab === 'kunpeng' && (
            <section className="p-5 bg-[#151921] border border-[#4C9A7A]/35 rounded-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E8E2D5]/8 pb-3">
                <div>
                  <h2 className="font-serif-title text-lg font-bold text-[#7EC8A7]">
                    太古鲲鹏（一至四阶）× 五大战斗流派协同演武场
                  </h2>
                  <p className="text-xs text-[#BDB5A5] mt-1">
                    在虚神界实战演练鲲鹏阴阳双翼与剑道、霸刀、炼体、身法、五行灵法五大流派的协同增幅。第五阶「完整传承」仍严格封印，留待上界仙域篇章开放。
                  </p>
                </div>
                <div className="text-xs font-num text-[#E2C896] shrink-0">
                  当前鲲鹏阶位：第 {Math.min(4, kpBonus.stage)} / 4 阶（五阶封印）
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
                {ALL_STYLES.map((styleId) => {
                  const styleDef = COMBAT_STYLES[styleId];
                  const drillRec = vgr.kunpengSynergyDrills[styleId];
                  return (
                    <div
                      key={styleId}
                      className="p-4 bg-[#1A1F29] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="font-serif-title text-base font-bold text-[#F5EFE3]">
                            {styleDef.name}
                          </span>
                          {drillRec && (
                            <span className="text-[11px] font-num text-[#7EC8A7]">
                              +{drillRec.synergyBonusPct}% · {drillRec.bestScore}分
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-[#A8A090] leading-relaxed">{styleDef.combatFeatures}</p>
                      </div>
                      <button
                        type="button"
                        data-testid={`vgr-kunpeng-drill-${styleId}`}
                        disabled={kpBonus.stage <= 0}
                        onClick={() => {
                          const res = onRunKunpengDrill(styleId);
                          setFeedback({ ok: res.ok, text: res.message });
                        }}
                        className="w-full py-2 text-xs font-semibold bg-[#4C9A7A] hover:bg-[#5DAE8C] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#0D1114] rounded-xs cursor-pointer"
                      >
                        {kpBonus.stage <= 0 ? '需先获鲲鹏一阶以上传承' : `演练【${styleDef.name}】鲲鹏协同`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB 4: Virtual God Realm Exchange Shop */}
          {subTab === 'shop' && (
            <section className="p-5 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h2 className="font-serif-title text-lg font-bold text-[#E2C896]">
                    虚神界兑换殿（绝不直售完整顶级传承或跳过神通剧情链）
                  </h2>
                  <p className="text-xs text-[#A8A090] mt-1">
                    提供专属称号、试炼材料、流派印记、已觉醒神通催悟，以及隐秘虚空线索。
                  </p>
                </div>
                <div className="font-num text-sm font-bold text-[#E2C896] shrink-0">
                  可用积分：{formatCompactCn(vgr.points)}
                </div>
              </div>

              {/* Owned Talent Picker for Comprehension Boost */}
              <div className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/10 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                <span className="text-[#BDB5A5]">
                  神通催悟目标（仅限已按剧情链觉醒且未满 100% 的神通）：
                </span>
                {ownedComprehendableTalents.length > 0 ? (
                  <select
                    value={effectiveTargetTalentId}
                    onChange={(e) => setSelectedTalentId(e.target.value)}
                    aria-label="选择催悟目标神通"
                    className="px-3 py-1.5 bg-[#101319] border border-[#C9A96E]/35 text-[#F5EFE3] rounded-xs text-xs"
                  >
                    {ownedComprehendableTalents.map((t) => (
                      <option key={t.id} value={t.id}>
                        [{t.tier}] {t.name}（当前感悟 {Math.floor(t.comprehension)}%）
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-[#8E8677]">暂无未满 100% 的已觉醒神通</span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {VIRTUAL_GOD_SHOP_ITEMS.map((item) => {
                  const bought = vgr.purchasedShopCounts[item.id] ?? 0;
                  const maxed = Boolean(item.maxPurchases && bought >= item.maxPurchases);
                  const canAfford = vgr.points >= item.costPoints;
                  const needsTalent = item.category === 'comprehension';

                  return (
                    <div
                      key={item.id}
                      data-testid={`vgr-shop-${item.id}`}
                      className="p-4 bg-[#1A1F29] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-sm text-[#F5EFE3]">{item.name}</span>
                          <span className="font-num text-xs text-[#E2C896]">
                            {item.costPoints} 积分
                          </span>
                        </div>
                        <p className="text-xs text-[#A8A090] leading-relaxed">
                          {item.description}
                        </p>
                        <div className="text-[11px] font-num text-[#787266]">
                          已兑换 {bought}
                          {item.maxPurchases ? ` / ${item.maxPurchases}` : ' 次'}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={
                          maxed || !canAfford || (needsTalent && !effectiveTargetTalentId)
                        }
                        onClick={() => {
                          const res = onPurchaseShopItem(
                            item.id,
                            needsTalent ? effectiveTargetTalentId : undefined
                          );
                          setFeedback({ ok: res.ok, text: res.message });
                        }}
                        className="w-full py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:bg-[#242934] disabled:text-[#6E685D] text-[#111317] rounded-xs cursor-pointer"
                      >
                        {maxed ? '已达兑换上限' : canAfford ? '消耗积分兑换' : '虚神积分不足'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* TAB 5: Permanent Historical Records */}
          {subTab === 'records' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
                <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                  试炼永久战绩（{Object.keys(vgr.trialRecords).length} 场）
                </h2>
                {Object.keys(vgr.trialRecords).length === 0 ? (
                  <p className="text-xs text-[#8E8677]">尚未留下试炼通关战绩。</p>
                ) : (
                  <div className="space-y-2">
                    {Object.values(vgr.trialRecords).map((rec) => {
                      const def = VIRTUAL_GOD_TRIAL_MAP[rec.trialId];
                      return (
                        <div
                          key={rec.trialId}
                          className="p-3 bg-[#1A1F29] border border-[#E8E2D5]/8 rounded-xs text-xs space-y-1"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-[#F5EFE3]">
                              {def?.name ?? rec.trialId}
                            </span>
                            <span className="font-num text-[#7EC8A7]">
                              {rec.bestGrade} · {rec.bestScore}分
                            </span>
                          </div>
                          <div className="font-num text-[11px] text-[#A8A090]">
                            最快 {rec.bestTimeSec}s · 最高余血 {rec.highestRemainingHpPct}% · 通关{' '}
                            {rec.clears}/{rec.attempts} 次 · 流派{' '}
                            {COMBAT_STYLES[rec.styleUsed]?.name ?? rec.styleUsed}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
                <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                  虚神界个人里程碑与破碑成就
                </h2>
                <div className="text-xs font-num text-[#BDB5A5] space-y-1.5">
                  <div>
                    首次踏足虚神界：
                    {vgr.enteredAt ? new Date(vgr.enteredAt).toLocaleString() : '尚未正式入界'}
                  </div>
                  <div>已破译古碑遗迹：{vgr.solvedRuins.length} 座</div>
                  <div>已击败下界天骄投影：{vgr.defeatedRivals.length} / 6 位</div>
                  <div>已封存境界石碑留影：{realmRecordList.length} 份</div>
                </div>
                <div className="pt-2 border-t border-[#E8E2D5]/8 space-y-1.5">
                  <div className="text-xs font-semibold text-[#E2C896]">特殊成就记录</div>
                  {vgr.specialAchievements.length === 0 ? (
                    <div className="text-xs text-[#787266]">打破六维破极石碑榜后将永久刻录于此。</div>
                  ) : (
                    <ul className="space-y-1 text-xs text-[#7EC8A7]">
                      {vgr.specialAchievements.map((ach) => (
                        <li key={ach} className="px-2.5 py-1.5 bg-[#1A1F29] rounded-xs">
                          ★ {ach}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            </div>
          )}
        </>
      )}
    </div>
  );
};
