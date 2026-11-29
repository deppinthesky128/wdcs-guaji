import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  Eye,
  Flame,
  Hammer,
  HeartHandshake,
  Lock,
  MapPin,
  Package,
  ScrollText,
  Shield,
  Swords,
  Users,
} from 'lucide-react';
import {
  VOLUME7_MAP_CHAIN,
  VOLUME7_MAPS,
} from '../game/data/battlefieldData';
import { ITEMS } from '../game/data/items';
import {
  IMMORTAL_KING_TRUE_PROFILES,
  IMMORTAL_KING_WAR_IMPRINT_TRIALS,
  SIN_PROVINCE_EVENTS,
  WAR_CHAPTERS,
  WAR_CRISIS_EVENTS,
  WAR_EXCHANGE_SHOP,
  WAR_FRONT_FORMATIONS,
  WAR_LEGEND_ARCS,
  WAR_MISSIONS,
  WAR_STATUS_META,
  WAR_STORY_TAG_META,
} from '../game/data/warCampaignData';
import { formatCompactCn } from '../game/format';
import {
  checkBorderWarEntry,
  ensureBorderWarState,
  getVolume7CompletionChecklist,
} from '../game/systems/borderWarSystem';
import { getItemCount } from '../game/systems/inventorySystem';
import { getMoraleModifiers } from '../game/systems/warResourceSystems';
import { GameState, WarTacticalApproach } from '../game/types';

type WarTab =
  | 'overview'
  | 'battlefields'
  | 'missions'
  | 'supplies'
  | 'formations'
  | 'records'
  | 'legends'
  | 'kingShadows';

interface BorderWarViewProps {
  state: GameState;
  onEnterBorderWar: () => void;
  onAdvanceChapter: () => void;
  onExecuteMission: (missionId: string, approach: WarTacticalApproach) => void;
  onRecoveryAction: (action: 'rally_garrison' | 'emergency_supplies' | 'field_triage') => void;
  onRepairFormation: (formationId: string) => void;
  onRespondCrisis: (crisisId: string, choiceId: string) => void;
  onAdvanceSinProvince: () => void;
  onAdvanceLegendArc: (arcId: string) => void;
  onConfirmKingIdentity: (king: 'anlan' | 'yutuo') => void;
  onRunImprintTrial: (
    imprintId: 'anlan_war_imprint' | 'yutuo_war_imprint',
    modeId: 'pressure_survival' | 'array_resistance' | 'staged_retreat' | 'timed_defense' | 'protect_npcs' | 'hold_frontline'
  ) => void;
  onBuyWarShop: (shopItemId: string) => void;
  onTravelMap: (mapId: string) => void;
  onOpenExplorationMap: (mapId: string) => void;
}

export const BorderWarView: React.FC<BorderWarViewProps> = ({
  state,
  onEnterBorderWar,
  onAdvanceChapter,
  onExecuteMission,
  onRecoveryAction,
  onRepairFormation,
  onRespondCrisis,
  onAdvanceSinProvince,
  onAdvanceLegendArc,
  onConfirmKingIdentity,
  onRunImprintTrial,
  onBuyWarShop,
  onTravelMap,
  onOpenExplorationMap,
}) => {
  const [tab, setTab] = useState<WarTab>('overview');
  const [selectedApproaches, setSelectedApproaches] = useState<Record<string, WarTacticalApproach>>({});

  const bw = ensureBorderWarState(state);
  const entryCheck = checkBorderWarEntry(state);
  const entered = Boolean(bw.enteredAt);
  const statusMeta = WAR_STATUS_META[bw.battlefieldStatus];
  const moraleMod = getMoraleModifiers(bw.morale);
  const currentChapterDef =
    WAR_CHAPTERS.find((c) => c.chapter === bw.currentChapter) ?? WAR_CHAPTERS[0];
  const checklist = getVolume7CompletionChecklist(state);
  const unfinishedMissions = WAR_MISSIONS.filter((m) => (bw.missionRecords[m.id]?.clears ?? 0) === 0);

  const tabs: { id: WarTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: '战争总览', icon: <Flame className="w-4 h-4" /> },
    { id: 'battlefields', label: '战线地图', icon: <Compass className="w-4 h-4" /> },
    { id: 'missions', label: '任务中心', icon: <Swords className="w-4 h-4" /> },
    { id: 'supplies', label: '战争物资', icon: <Package className="w-4 h-4" /> },
    { id: 'formations', label: '阵法修复', icon: <Hammer className="w-4 h-4" /> },
    { id: 'records', label: '战场记录', icon: <ScrollText className="w-4 h-4" /> },
    { id: 'legends', label: '历史强者', icon: <Users className="w-4 h-4" /> },
    { id: 'kingShadows', label: '不朽王影', icon: <Crown className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-4" data-testid="border-war-view">
      {/* Header Banner */}
      <div className="rounded-xl border border-amber-700/50 bg-gradient-to-br from-[#231412] via-[#191212] to-[#12100f] p-5 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-2 py-0.5 rounded bg-rose-900/50 border border-rose-500/40 text-rose-200 font-medium">
                第七卷 · 独立扩展 Mod (perfect_zhetian)
              </span>
              <span
                className={`px-2 py-0.5 rounded border text-xs font-semibold ${statusMeta.badgeClass}`}
                data-testid="war-battlefield-status"
              >
                战场状态：{statusMeta.label}
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-900/40 border border-amber-500/30 text-amber-200">
                第 {bw.currentChapter} / 6 章 · {currentChapterDef.title}
              </span>
            </div>
            <h2 className="text-2xl font-bold text-amber-100 tracking-wide">
              第七卷：《异域·边荒烽火与不朽王影》
            </h2>
            <p className="text-sm text-stone-300 max-w-3xl leading-relaxed">
              从孤身潜探迈入席卷两界的全面边荒烽火：统筹情报、护粮、修阵、守垒、营救与罪州救援，直面不朽之王「安澜」「俞陀」的盖世威压与独立历史投影试炼（本尊严禁挑战，原著主线结局严格保留）。
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center min-w-[280px]">
            <div className="rounded-lg bg-black/40 border border-[#3a2f27] px-3 py-2">
              <div className="text-[11px] text-stone-400">军心士气</div>
              <div className="text-sm font-bold text-emerald-300" data-testid="war-morale-val">
                {bw.morale} / 100
              </div>
            </div>
            <div className="rounded-lg bg-black/40 border border-[#3a2f27] px-3 py-2">
              <div className="text-[11px] text-stone-400">阵法完整</div>
              <div className="text-sm font-bold text-sky-300">{bw.formationIntegrity}%</div>
            </div>
            <div className="rounded-lg bg-black/40 border border-[#3a2f27] px-3 py-2">
              <div className="text-[11px] text-stone-400">敌军压力</div>
              <div className="text-sm font-bold text-rose-300">{bw.enemyPressure}%</div>
            </div>
            <div className="rounded-lg bg-black/40 border border-[#3a2f27] px-3 py-2">
              <div className="text-[11px] text-stone-400">战场功勋</div>
              <div className="text-sm font-bold text-amber-200" data-testid="war-merit-val">
                {bw.resources.warMerit}
              </div>
            </div>
          </div>
        </div>

        {bw.lastActionNote && (
          <div className="mt-3 rounded-lg bg-black/45 border border-amber-500/25 px-3 py-2 text-xs text-stone-200">
            <span className="text-amber-300 font-semibold mr-1.5">最新战报：</span>
            {bw.lastActionNote}
          </div>
        )}
      </div>

      {/* Entry Gate if not entered */}
      {!entered ? (
        <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-5 space-y-4">
          <div className="flex items-center gap-2 text-amber-200 font-semibold text-lg">
            <Flame className="w-5 h-5 text-rose-400" />
            开启第七卷：《异域·边荒烽火与不朽王影》前置检核
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {entryCheck.checks.map((c, idx) => (
              <div
                key={idx}
                className={`rounded-lg border p-3 text-sm ${
                  c.met
                    ? 'border-emerald-700/60 bg-emerald-950/20 text-emerald-200'
                    : 'border-amber-800/60 bg-amber-950/20 text-amber-200'
                }`}
              >
                <div className="flex items-center gap-1.5 font-medium">
                  {c.met ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  ) : (
                    <Lock className="w-4 h-4 text-amber-400" />
                  )}
                  {c.label}
                </div>
                <div className="text-xs opacity-80 mt-1">{c.detail}</div>
              </div>
            ))}
          </div>
          <button
            type="button"
            data-testid="enter-border-war-btn"
            disabled={!entryCheck.eligible}
            onClick={onEnterBorderWar}
            className="px-5 py-2.5 rounded-lg bg-rose-700 hover:bg-rose-600 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm transition"
          >
            {entryCheck.eligible ? '奔赴【帝关·前线大营】· 投入边荒烽火' : '尚未满足第七卷开启条件'}
          </button>
        </div>
      ) : (
        <>
          {/* 8 Sub-Tabs */}
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`war-tab-${t.id}`}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs sm:text-sm font-medium border transition ${
                  tab === t.id
                    ? 'bg-rose-900/60 border-amber-400/70 text-amber-100 shadow'
                    : 'bg-[#171311] border-[#3a2f27] text-stone-300 hover:border-rose-500/45'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* 1. OVERVIEW (战争总览) */}
          {tab === 'overview' && (
            <div className="space-y-4">
              {/* Live War Metrics Grid */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-amber-200">
                      边荒战局沙盘 · {currentChapterDef.title}（{currentChapterDef.subtitle}）
                    </h3>
                    <p className="text-xs text-stone-400 mt-0.5">{statusMeta.desc}</p>
                  </div>
                  <button
                    type="button"
                    data-testid="advance-war-chapter-btn"
                    onClick={onAdvanceChapter}
                    className="px-4 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-600 text-white text-xs font-semibold"
                  >
                    {bw.currentChapter < 6
                      ? `推进至第 ${bw.currentChapter + 1} 章战役`
                      : bw.volume8PreludeUnlocked
                        ? '第七卷终章已圆满达成'
                        : '结案第六章 · 开启下一卷前奏'}
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">守军兵力</div>
                    <div className="text-base font-bold text-amber-100">{bw.garrisonStrength} 人</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">战场补给</div>
                    <div className="text-base font-bold text-emerald-300">{bw.resources.warSupplies}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">阵法完整度</div>
                    <div className="text-base font-bold text-sky-300">{bw.formationIntegrity}%</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">军心士气</div>
                    <div className="text-base font-bold text-emerald-200">
                      {bw.morale} ({moraleMod.tierLabel})
                    </div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">敌军压力</div>
                    <div className="text-base font-bold text-rose-300">{bw.enemyPressure}%</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">战线稳定度</div>
                    <div className="text-base font-bold text-amber-200">{bw.frontlineStability}%</div>
                  </div>
                </div>

                <div className="text-xs text-stone-300 bg-black/30 rounded-lg px-3 py-2 border border-[#2e261f] flex flex-wrap items-center justify-between gap-2">
                  <span>
                    士气效果：NPC 协战 ×{moraleMod.npcPerformanceMult} · 功勋倍率 ×{moraleMod.rewardMult} · {moraleMod.supportLabel}
                  </span>
                  <span className="text-amber-200">
                    护送车队 {bw.convoysDelivered} 次 · 营救守军 {bw.rescuedNpcCount} 人 · 抵御波次 {bw.defenseWavesCleared} 波
                  </span>
                </div>

                {/* Non-Softlock Morale & Supply Recovery Bar */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="war-recover-rally"
                    onClick={() => onRecoveryAction('rally_garrison')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-900/60 hover:bg-emerald-800/70 text-emerald-100 text-xs border border-emerald-500/40"
                  >
                    大营誓师振军（士气 +16）
                  </button>
                  <button
                    type="button"
                    data-testid="war-recover-supplies"
                    onClick={() => onRecoveryAction('emergency_supplies')}
                    className="px-3 py-1.5 rounded-lg bg-amber-900/60 hover:bg-amber-800/70 text-amber-100 text-xs border border-amber-500/40"
                  >
                    应急调拨补给（补给 +28 · 阵材 +8）
                  </button>
                  <button
                    type="button"
                    data-testid="war-recover-triage"
                    onClick={() => onRecoveryAction('field_triage')}
                    className="px-3 py-1.5 rounded-lg bg-sky-900/60 hover:bg-sky-800/70 text-sky-100 text-xs border border-sky-500/40"
                  >
                    医帐疗伤整备（满血蓝 · 士气 +10）
                  </button>
                </div>
              </div>

              {/* 6-Chapter Campaign Roadmap */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-amber-200">第七卷六大战役阶段</h3>
                <div className="grid gap-2.5 md:grid-cols-2 lg:grid-cols-3">
                  {WAR_CHAPTERS.map((ch) => {
                    const done = bw.completedChapters.includes(ch.chapter);
                    const active = bw.currentChapter === ch.chapter;
                    const tagMeta = WAR_STORY_TAG_META[ch.storyTag];
                    return (
                      <div
                        key={ch.id}
                        className={`rounded-lg border p-3 text-xs space-y-1 ${
                          done
                            ? 'border-emerald-700/60 bg-emerald-950/20'
                            : active
                              ? 'border-amber-500/70 bg-amber-950/25'
                              : 'border-[#2e261f] bg-black/25 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-bold text-amber-100">{ch.title}</span>
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] ${tagMeta.badgeClass}`}>
                            {tagMeta.label}
                          </span>
                        </div>
                        <p className="text-stone-300 leading-relaxed">{ch.summary}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chapter 3 Multi-Front Crisis Alerts */}
              <div className="rounded-xl border border-orange-800/50 bg-[#181210] p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-orange-200 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-orange-400" />
                    多线战场急报（自由抉择驰援方向 · 不强迫同时全清）
                  </h3>
                  <span className="text-xs text-stone-400">
                    已处置 {Object.keys(bw.resolvedCrises).length} / {WAR_CRISIS_EVENTS.length}
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-3">
                  {WAR_CRISIS_EVENTS.map((cr) => {
                    const resolvedChoice = bw.resolvedCrises[cr.id];
                    return (
                      <div key={cr.id} className="rounded-lg border border-[#2e261f] bg-black/35 p-3 text-xs space-y-2">
                        <div className="font-semibold text-amber-100">{cr.title}</div>
                        <p className="text-stone-300 leading-relaxed">{cr.summary}</p>
                        {resolvedChoice ? (
                          <div className="text-emerald-300 text-[11px] font-medium">已处置完成</div>
                        ) : (
                          <div className="space-y-1.5">
                            {cr.choices.map((ch) => (
                              <button
                                key={ch.id}
                                type="button"
                                data-testid={`crisis-${cr.id}-${ch.id}`}
                                onClick={() => onRespondCrisis(cr.id, ch.id)}
                                className="w-full text-left px-2.5 py-1.5 rounded bg-orange-950/60 hover:bg-orange-900/70 border border-orange-600/40 text-orange-100"
                              >
                                {ch.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Unfinished Missions + 10-Item Checklist */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-2">
                  <h3 className="text-sm font-bold text-amber-200">
                    待完成战场任务（{unfinishedMissions.length} 项）
                  </h3>
                  {unfinishedMissions.length === 0 ? (
                    <div className="text-xs text-emerald-300">全部 8 大类别战争任务均已首通！</div>
                  ) : (
                    <div className="space-y-1.5 text-xs">
                      {unfinishedMissions.slice(0, 5).map((m) => (
                        <div key={m.id} className="flex items-center justify-between bg-black/30 border border-[#2e261f] rounded px-2.5 py-1.5">
                          <span className="text-stone-200">
                            [{m.categoryLabel}] {m.name}
                          </span>
                          <button
                            type="button"
                            onClick={() => setTab('missions')}
                            className="text-amber-300 hover:underline shrink-0"
                          >
                            前往执行
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-amber-200">
                      第七卷总里程碑（{checklist.completedCount}/{checklist.totalCount}）
                    </h3>
                    <span className="text-[11px] text-amber-300">{checklist.nextVolumeLabel}</span>
                  </div>
                  <div className="grid gap-1.5 sm:grid-cols-2">
                    {checklist.items.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded border px-2 py-1.5 text-[11px] flex items-center justify-between gap-1 ${
                          item.done
                            ? 'border-emerald-700/50 bg-emerald-950/20 text-emerald-200'
                            : 'border-[#2e261f] bg-black/25 text-stone-300'
                        }`}
                      >
                        <span className="truncate">{item.label}</span>
                        <span className="opacity-80 shrink-0">{item.detail}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 2. BATTLEFIELDS (战线地图) */}
          {tab === 'battlefields' && (
            <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-amber-200">
                  第七卷 · 八大边荒战争地图（ID 独立于前六卷）
                </h3>
                <span className="text-xs text-stone-400">
                  随六章战役逐步解锁 · 帝关前线大营为永久安全指挥枢纽
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {VOLUME7_MAP_CHAIN.map((mapId) => {
                  const m = VOLUME7_MAPS[mapId];
                  const unlocked = state.unlockedMaps.includes(mapId);
                  return (
                    <div
                      key={mapId}
                      className={`rounded-lg border p-3.5 text-xs space-y-2 ${
                        unlocked
                          ? 'border-[#3a2f27] bg-black/35'
                          : 'border-[#29211d] bg-black/20 opacity-65'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm text-amber-100 flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5 text-rose-400" />
                            {m.name}
                            {m.type === 'safe' && (
                              <span className="px-1.5 py-0.5 text-[10px] rounded bg-emerald-900/60 text-emerald-200 border border-emerald-500/40">
                                安全大营
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-amber-300/85 mt-0.5">{m.regionTheme}</div>
                        </div>
                        <span className="text-[11px] text-stone-400 shrink-0">
                          {unlocked ? '已解锁' : '随章节解锁'}
                        </span>
                      </div>
                      <p className="text-stone-300 leading-relaxed">{m.description}</p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onTravelMap(mapId)}
                          className="px-3 py-1 rounded bg-rose-800/75 hover:bg-rose-700 disabled:opacity-40 text-white"
                        >
                          前往战区
                        </button>
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onOpenExplorationMap(mapId)}
                          className="px-3 py-1 rounded bg-[#27201b] hover:bg-[#342a23] disabled:opacity-40 text-amber-200 border border-amber-700/40"
                        >
                          战区古迹与解谜
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 3. MISSIONS (任务中心 — 8 Categories x A/B/C/D Approaches) */}
          {tab === 'missions' && (
            <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-amber-200">
                  边荒战争任务中心 · 八大类别 · A/B/C/D 四方案自由抉择
                </h3>
                <span className="text-xs text-stone-400">
                  剑/刀/体/身法/五行皆可通关 · 失败安全撤回大营绝不扣除唯一道具
                </span>
              </div>

              {bw.lastMissionReport && (
                <div
                  className={`rounded-lg border p-3 text-xs ${
                    bw.lastMissionReport.won
                      ? 'border-emerald-700/50 bg-emerald-950/20 text-emerald-100'
                      : 'border-amber-700/50 bg-amber-950/25 text-amber-100'
                  }`}
                >
                  {bw.lastMissionReport.narrative}
                </div>
              )}

              <div className="grid gap-3 md:grid-cols-2">
                {WAR_MISSIONS.map((m) => {
                  const rec = bw.missionRecords[m.id];
                  const prereqMission = m.prereqMissionId
                    ? WAR_MISSIONS.find((x) => x.id === m.prereqMissionId)
                    : undefined;
                  const prereqMet =
                    !m.prereqMissionId || (bw.missionRecords[m.prereqMissionId]?.clears ?? 0) > 0;
                  const chosenApproach =
                    selectedApproaches[m.id] ?? m.approaches[0].approach;
                  const appDef =
                    m.approaches.find((a) => a.approach === chosenApproach) ?? m.approaches[0];
                  const tagMeta = WAR_STORY_TAG_META[m.storyTag];

                  return (
                    <div
                      key={m.id}
                      className={`rounded-lg border p-3.5 text-xs space-y-2 ${
                        prereqMet
                          ? 'border-[#2e261f] bg-black/35'
                          : 'border-[#29211d] bg-black/20 opacity-80'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded bg-rose-950/70 border border-rose-500/40 text-rose-200 text-[10px]">
                              {m.categoryLabel}
                            </span>
                            <span className={`px-1.5 py-0.5 rounded border text-[10px] ${tagMeta.badgeClass}`}>
                              {tagMeta.label}
                            </span>
                            <span className="text-[11px] text-stone-400">第{m.chapter}章</span>
                          </div>
                          <div className="font-bold text-sm text-amber-100 mt-1">{m.name}</div>
                        </div>
                        {rec && rec.clears > 0 ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-900/50 text-emerald-200 text-[11px] shrink-0">
                            通关 {rec.clears} · 最佳 {rec.bestRating}
                          </span>
                        ) : !prereqMet ? (
                          <span className="px-2 py-0.5 rounded bg-amber-950/60 border border-amber-700/50 text-amber-200 text-[11px] shrink-0 flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            前置未破
                          </span>
                        ) : null}
                      </div>
                      <p className="text-stone-300 leading-relaxed">{m.description}</p>
                      {!prereqMet && prereqMission && (
                        <div className="text-[11px] text-amber-300/90 bg-amber-950/30 border border-amber-800/40 rounded px-2 py-1">
                          需先完成前置战线任务：【{prereqMission.name}】
                        </div>
                      )}
                      <div className="grid grid-cols-2 gap-1.5">
                        {m.approaches.map((a) => (
                          <button
                            key={a.approach}
                            type="button"
                            onClick={() =>
                              setSelectedApproaches((prev) => ({ ...prev, [m.id]: a.approach }))
                            }
                            className={`px-2 py-1 rounded text-left text-[11px] border transition ${
                              chosenApproach === a.approach
                                ? 'bg-amber-900/60 border-amber-400 text-amber-100 font-semibold'
                                : 'bg-black/30 border-[#2e261f] text-stone-300 hover:border-amber-500/40'
                            }`}
                          >
                            {a.label}
                          </button>
                        ))}
                      </div>
                      <div className="text-[11px] text-stone-400">
                        方案详情：{appDef.description}（耗补给 {appDef.supplyCost} / 符印 {appDef.sigilCost} / 情报 {appDef.intelCost} · 推荐战力 {formatCompactCn(m.recommendedPower)}）
                      </div>
                      <button
                        type="button"
                        data-testid={`exec-mission-${m.id}`}
                        disabled={!prereqMet}
                        onClick={() => onExecuteMission(m.id, chosenApproach)}
                        className="w-full py-1.5 rounded bg-rose-800/80 hover:bg-rose-700 disabled:bg-stone-800 disabled:text-stone-500 disabled:cursor-not-allowed text-white font-semibold"
                      >
                        {prereqMet
                          ? `以【${appDef.label}】执行任务（首通战功 +${m.rewards.warMerit}）`
                          : `需先完成前置任务【${prereqMission?.name ?? m.prereqMissionId}】`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. SUPPLIES & EXCHANGE (战争物资) */}
          {tab === 'supplies' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <h3 className="text-base font-bold text-amber-200">
                  六大独立战争资源库存（与普通铜钱灵石严格分离）
                </h3>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-3">
                    <div className="text-stone-400">战场补给</div>
                    <div className="text-lg font-bold text-emerald-300">{bw.resources.warSupplies}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-3">
                    <div className="text-stone-400">阵法修复材料</div>
                    <div className="text-lg font-bold text-sky-300">{bw.resources.formationMaterials}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-3">
                    <div className="text-stone-400">特殊符印</div>
                    <div className="text-lg font-bold text-purple-300">{bw.resources.specialSigils}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-3">
                    <div className="text-stone-400">战争情报</div>
                    <div className="text-lg font-bold text-amber-300">{bw.resources.warIntel}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-3">
                    <div className="text-stone-400">守军贡献</div>
                    <div className="text-lg font-bold text-teal-300">{bw.resources.garrisonContribution}</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-3">
                    <div className="text-stone-400">战场功勋</div>
                    <div className="text-lg font-bold text-amber-200">{bw.resources.warMerit}</div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-amber-200">
                    帝关前线大营 · 战场功勋与守军贡献兑换廊
                  </h3>
                  <span className="text-xs text-rose-300">
                    严守边界：绝不出售完整安澜之矛、不朽盾或炼仙壶！
                  </span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {WAR_EXCHANGE_SHOP.map((item) => {
                    const bought = bw.purchasedWarShopCounts[item.id] ?? 0;
                    const maxed = item.maxPurchases !== undefined && bought >= item.maxPurchases;
                    const bal =
                      item.costCurrency === 'warMerit'
                        ? bw.resources.warMerit
                        : bw.resources.garrisonContribution;
                    const curLabel = item.costCurrency === 'warMerit' ? '战场功勋' : '守军贡献';
                    return (
                      <div key={item.id} className="rounded-lg border border-[#2e261f] bg-black/35 p-3 text-xs flex flex-col justify-between gap-2">
                        <div>
                          <div className="font-semibold text-amber-100">{item.name}</div>
                          <p className="text-stone-400 mt-1 leading-relaxed">{item.description}</p>
                        </div>
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-amber-300 font-semibold">
                            {item.costAmount} {curLabel}
                          </span>
                          <button
                            type="button"
                            data-testid={`war-shop-${item.id}`}
                            disabled={maxed || bal < item.costAmount}
                            onClick={() => onBuyWarShop(item.id)}
                            className="px-2.5 py-1 rounded bg-amber-800/80 hover:bg-amber-700 disabled:opacity-40 text-white"
                          >
                            {maxed ? '已兑完' : '兑换'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* 5. FORMATIONS (阵法修复) */}
          {tab === 'formations' && (
            <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-amber-200">
                  边荒五大防御大阵修复（当前阵法完整度：{bw.formationIntegrity}%）
                </h3>
                <span className="text-xs text-stone-400">
                  修复可显著降低敌军压力、提振士气并强化前线战力辅助
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {WAR_FRONT_FORMATIONS.map((f) => {
                  const done = bw.repairedFormations.includes(f.id);
                  return (
                    <div
                      key={f.id}
                      className={`rounded-lg border p-3.5 text-xs space-y-2 ${
                        done
                          ? 'border-emerald-700/60 bg-emerald-950/20'
                          : 'border-[#2e261f] bg-black/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-amber-100">{f.name}</span>
                        <span className={done ? 'text-emerald-400' : 'text-amber-300'}>
                          {done ? '已稳固修复' : `完整度 +${f.integrityGain}%`}
                        </span>
                      </div>
                      <p className="text-stone-300 leading-relaxed">{f.description}</p>
                      <div className="text-[11px] text-amber-200/85">
                        消耗：阵法修复材料 {f.requiredWarFormationMaterials}（当前 {bw.resources.formationMaterials}）·{' '}
                        {f.requiredItems
                          .map((r) => `${ITEMS[r.itemId]?.name ?? r.itemId} ×${r.count}（已有 ${getItemCount(state, r.itemId)}）`)
                          .join(' · ')}
                      </div>
                      {!done && (
                        <button
                          type="button"
                          data-testid={`repair-war-form-${f.id}`}
                          onClick={() => onRepairFormation(f.id)}
                          className="px-3.5 py-1.5 rounded bg-sky-800/80 hover:bg-sky-700 text-white font-semibold"
                        >
                          立即抢修此阵（压力 -{f.pressureRelief} · 士气 +{f.moraleGain}）
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 6. RECORDS & SIN PROVINCE (战场记录与罪州大事件) */}
          {tab === 'records' && (
            <div className="space-y-4">
              {/* Chapter 4 Sin Province & Huo Ling'er Canon Chain */}
              <div className="rounded-xl border border-amber-700/50 bg-[#181210] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-amber-200 flex items-center gap-2">
                      <HeartHandshake className="w-4 h-4 text-rose-400" />
                      第四章 · 罪州烽火与火灵儿原著历史事件（{bw.sinProvinceStep}/4）
                    </h3>
                    <p className="text-xs text-stone-400 mt-0.5">
                      严格保护石昊与火灵儿之原著主线宿命与后续黑暗火凰伏笔；玩家负责外围情报、民众撤离与守军救援！
                    </p>
                  </div>
                  {bw.sinProvinceStep < 4 && (
                    <button
                      type="button"
                      data-testid="advance-sin-province-btn"
                      onClick={onAdvanceSinProvince}
                      className="px-4 py-1.5 rounded-lg bg-rose-700 hover:bg-rose-600 text-white text-xs font-semibold"
                    >
                      推进罪州历史事件（第 {bw.sinProvinceStep + 1} 步）
                    </button>
                  )}
                </div>
                <div className="grid gap-2.5 md:grid-cols-2">
                  {SIN_PROVINCE_EVENTS.map((ev) => {
                    const done = bw.sinProvinceStep >= ev.step;
                    const tagMeta = WAR_STORY_TAG_META[ev.storyTag];
                    return (
                      <div
                        key={ev.id}
                        className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                          done
                            ? 'border-emerald-700/60 bg-emerald-950/20'
                            : 'border-[#2e261f] bg-black/30 opacity-80'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-amber-100">{ev.title}</span>
                          <span className={`px-1.5 py-0.5 rounded border text-[10px] ${tagMeta.badgeClass}`}>
                            {tagMeta.label}
                          </span>
                        </div>
                        <p className="text-stone-300 leading-relaxed">{ev.summary}</p>
                        <div className="text-[11px] text-amber-300/85">{ev.canonBoundaryNote}</div>
                        {done && <p className="text-emerald-200/85 italic">{ev.narrativeText}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chronological War Logs */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-amber-200">边荒战场实录（最新 {bw.warLogs.length} 条）</h3>
                {bw.warLogs.length === 0 ? (
                  <div className="text-xs text-stone-400">暂无战场记录。</div>
                ) : (
                  <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
                    {bw.warLogs.map((log) => (
                      <div key={log.id} className="rounded bg-black/35 border border-[#2e261f] px-3 py-2 text-xs text-stone-200">
                        <span className="text-amber-300 mr-2">[第{log.chapter}章]</span>
                        {log.text}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* 7. LEGENDS (历史强者) */}
          {tab === 'legends' && (
            <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-amber-200 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-300" />
                  第七卷原著核心人物与 [游戏原创扩展] 守军支线
                </h3>
                <span className="text-xs text-stone-400">
                  严格区分原著确认事件、游戏补充视角与 [游戏原创扩展] 支线
                </span>
              </div>
              <div className="grid gap-3 md:grid-cols-2">
                {WAR_LEGEND_ARCS.map((arc) => {
                  const stage = bw.legendArcStages[arc.id] ?? 0;
                  const tagMeta = WAR_STORY_TAG_META[arc.storyTag];
                  return (
                    <div key={arc.id} className="rounded-lg border border-[#2e261f] bg-black/35 p-3.5 text-xs space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-bold text-sm text-amber-100">{arc.displayName}</span>
                            <span className={`px-1.5 py-0.5 rounded border text-[10px] ${tagMeta.badgeClass}`}>
                              {tagMeta.label}
                            </span>
                          </div>
                          <div className="text-[11px] text-amber-300/85 mt-0.5">{arc.roleTitle}</div>
                        </div>
                        {stage < arc.stages.length ? (
                          <button
                            type="button"
                            data-testid={`advance-legend-${arc.id}`}
                            onClick={() => onAdvanceLegendArc(arc.id)}
                            className="px-2.5 py-1 rounded bg-amber-800/80 hover:bg-amber-700 text-white shrink-0"
                          >
                            推进 ({stage}/{arc.stages.length})
                          </button>
                        ) : (
                          <span className="text-emerald-400 shrink-0">已归档 ({stage}/3)</span>
                        )}
                      </div>
                      <p className="text-stone-300 leading-relaxed">{arc.summary}</p>
                      <div className="text-[11px] text-rose-300/85">{arc.canonBoundaryNote}</div>
                      {stage > 0 && (
                        <div className="space-y-1 pt-1 border-t border-white/5">
                          {arc.stages.slice(0, stage).map((st) => (
                            <div key={st.stage} className="text-emerald-200/90">
                              · <span className="font-semibold">{st.title}：</span>
                              {st.dialogue}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* 8. IMMORTAL KING SHADOWS (不朽王影: True Sovereigns Strictly Unchallengeable vs Independent Imprint Trials!) */}
          {tab === 'kingShadows' && (
            <div className="space-y-4">
              {/* STRICT BOUNDARY WARNING */}
              <div className="rounded-xl border border-rose-700/60 bg-rose-950/25 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-100 space-y-1 leading-relaxed">
                  <div className="font-bold text-sm text-rose-200">
                    【第七卷不朽之王铁律】真实本尊严禁挑战 · 独立历史投影仅限生存/抵抗/撤退/护民试炼
                  </div>
                  <p>
                    本卷正式解除第六卷展示封印，确认「安澜（char_anlan）」与「俞陀（char_yutuo）」之至高身份，但真身档案绝不提供挑战/攻击/刷取按钮；下方独立历史投影（anlan_war_imprint / yutuo_war_imprint）与真身 ID 完全隔离，且严禁掉落完整安澜之矛、不朽盾或炼仙壶！
                  </p>
                </div>
              </div>

              {/* SECTION A: True Sovereigns (NO Challenge / NO Attack / NO Combat Panel!) */}
              <div className="grid gap-4 lg:grid-cols-2">
                {(['anlan', 'yutuo'] as const).map((kingKey) => {
                  const prof = IMMORTAL_KING_TRUE_PROFILES[kingKey];
                  const confirmed =
                    kingKey === 'anlan'
                      ? bw.anlanTrueIdentityConfirmed
                      : bw.yutuoTrueIdentityConfirmed;
                  return (
                    <div
                      key={prof.trueCharacterId}
                      data-testid={`true-king-card-${kingKey}`}
                      className="rounded-xl border border-amber-700/55 bg-[#17120f] p-4 space-y-3 text-xs"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-base font-bold text-amber-200">{prof.name}</span>
                            <span className="px-2 py-0.5 rounded bg-rose-950/80 border border-rose-500/50 text-rose-200 text-[10px]">
                              真实本尊 · 严禁挑战 ({prof.trueCharacterId})
                            </span>
                          </div>
                          <div className="text-amber-300/85 mt-0.5">{prof.title}</div>
                          <div className="text-stone-400 mt-0.5">
                            境界：{prof.realmLabel} · 标志王器：{prof.signatureArtifacts.join(' / ')}
                          </div>
                        </div>
                        <button
                          type="button"
                          data-testid={`confirm-true-king-${kingKey}`}
                          onClick={() => onConfirmKingIdentity(kingKey)}
                          className="px-3 py-1.5 rounded-lg bg-rose-900/75 hover:bg-rose-800 text-rose-100 font-semibold border border-rose-500/50 flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          {confirmed ? '重温真身威压（仅观不战）' : '正式定尊并观真身威压'}
                        </button>
                      </div>
                      <div className="space-y-1 text-stone-300 leading-relaxed bg-black/30 rounded-lg p-3 border border-[#2e261f]">
                        {prof.volume7Narrative.map((line, i) => (
                          <p key={i}>{line}</p>
                        ))}
                      </div>
                      <div className="text-[11px] text-amber-300/85">{prof.canonBoundaryNote}</div>
                    </div>
                  );
                })}
              </div>

              {/* SECTION B: Independent Historical War Imprint Trials (Strictly Separated IDs!) */}
              <div className="rounded-xl border border-purple-700/50 bg-[#15111a] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-purple-200 flex items-center gap-2">
                    <Shield className="w-4 h-4 text-purple-300" />
                    独立历史投影威压试炼（不完整历史残影 · 与真实本尊彻底分离）
                  </h3>
                  <span className="text-xs text-rose-300">
                    目标为生存 / 抗压 / 撤退 / 护民，非击杀真身，绝不掉落完整王器
                  </span>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                  {(['anlan_war_imprint', 'yutuo_war_imprint'] as const).map((impId) => {
                    const trial = IMMORTAL_KING_WAR_IMPRINT_TRIALS[impId];
                    const clears = bw.imprintTrialClears[impId] ?? 0;
                    const clearedModes = bw.imprintModesCleared[impId] ?? [];
                    return (
                      <div key={impId} className="rounded-lg border border-purple-500/35 bg-black/35 p-3.5 text-xs space-y-2.5">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm text-purple-100">{trial.name}</div>
                            <div className="text-[11px] text-rose-300 mt-0.5">
                              ID: {trial.imprintId} · {trial.manifestationBadge}
                            </div>
                          </div>
                          <span className="text-emerald-300 shrink-0">通过 {clears} 次</span>
                        </div>
                        <div className="space-y-2">
                          {trial.trialModes.map((mode) => {
                            const done = clearedModes.includes(mode.id);
                            return (
                              <div key={mode.id} className="rounded border border-white/10 bg-black/30 p-2.5 flex flex-wrap items-center justify-between gap-2">
                                <div className="space-y-0.5 max-w-md">
                                  <div className="font-semibold text-amber-100">
                                    {mode.label} {done && <span className="text-emerald-400">(已撑过)</span>}
                                  </div>
                                  <div className="text-stone-400 text-[11px]">
                                    {mode.description}（撑过 {mode.wavesToSurvive} 波 · 推荐战力 {formatCompactCn(mode.recommendedPower)}）
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  data-testid={`imprint-trial-${impId}-${mode.id}`}
                                  onClick={() => onRunImprintTrial(impId, mode.id)}
                                  className="px-3 py-1.5 rounded bg-purple-800/80 hover:bg-purple-700 text-white font-medium shrink-0"
                                >
                                  演练试炼
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
