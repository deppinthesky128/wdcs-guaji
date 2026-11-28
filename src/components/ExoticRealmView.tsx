import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  CheckCircle2,
  Compass,
  Crown,
  Eye,
  Lock,
  MapPin,
  ScrollText,
  Shield,
  Sparkles,
  Swords,
  Users,
} from 'lucide-react';
import {
  ANLAN_REVEAL_STAGES,
  EXOTIC_ARTIFACT_SECRET_STAGES,
  EXOTIC_CLAN_ARCHIVES,
  EXOTIC_DUAL_ROUTE_OPS,
  EXOTIC_EXCHANGE_ITEMS,
  EXOTIC_IDENTITY_META,
  EXOTIC_MANIFESTATION_LAYERS,
  EXOTIC_SOCIAL_HIERARCHY,
  IMPERIAL_ARCHIVE_OUTER_DOSSIERS,
  ROYAL_ANCESTRAL_SITES,
  SKY_ABYSS_CROSSING_STEPS,
  YUTUO_REVEAL_STAGES,
} from '../game/data/exoticRealmSystemsData';
import {
  VOLUME6_MAP_CHAIN,
  VOLUME6_MAPS,
  VOLUME6_NPCS,
} from '../game/data/exoticRealmWorldData';
import { ITEMS } from '../game/data/items';
import { formatCompactCn } from '../game/format';
import {
  checkExoticRealmEntry,
  ensureExoticRealmState,
  getSkyAbyssMetrics,
  getVolume6CompletionChecklist,
} from '../game/systems/exoticRealmSystem';
import { getItemCount } from '../game/systems/inventorySystem';
import { ExoticApproachMode, GameState } from '../game/types';

type ExoticSubTab =
  | 'skyAbyss'
  | 'maps'
  | 'identity'
  | 'hierarchy'
  | 'kings'
  | 'secrets';

interface ExoticRealmViewProps {
  state: GameState;
  onEnterExoticPrelude: () => void;
  onAdvanceSkyAbyssStep: () => void;
  onStabilizeChannel: () => void;
  onTravelAcrossAbyss: (dest: 'nine_heavens' | 'exotic_border' | 'vassal_settlement') => void;
  onTravelMap: (mapId: string) => void;
  onOpenExplorationMap: (mapId: string) => void;
  onRunDualRouteOp: (opId: string, mode: ExoticApproachMode) => void;
  onReduceAlert: (method: 'retreat_sky_abyss' | 'hide_vassal_settlement' | 'vassal_commission') => void;
  onExploreRoyalSite: (siteId: string) => void;
  onExploreImperialDossier: (dossierId: string) => void;
  onAdvanceKingReveal: (king: 'anlan' | 'yutuo') => void;
  onObserveKingImprint: (king: 'anlan' | 'yutuo') => void;
  onAdvanceArtifactSecret: () => void;
  onBuyExoticShop: (shopItemId: string) => void;
}

export const ExoticRealmView: React.FC<ExoticRealmViewProps> = ({
  state,
  onEnterExoticPrelude,
  onAdvanceSkyAbyssStep,
  onStabilizeChannel,
  onTravelAcrossAbyss,
  onTravelMap,
  onOpenExplorationMap,
  onRunDualRouteOp,
  onReduceAlert,
  onExploreRoyalSite,
  onExploreImperialDossier,
  onAdvanceKingReveal,
  onObserveKingImprint,
  onAdvanceArtifactSecret,
  onBuyExoticShop,
}) => {
  const [subTab, setSubTab] = useState<ExoticSubTab>('skyAbyss');

  const er = ensureExoticRealmState(state);
  const entryCheck = checkExoticRealmEntry(state);
  const entered = Boolean(er.enteredAt);
  const metrics = getSkyAbyssMetrics(state);
  const idMeta = EXOTIC_IDENTITY_META[er.identityStatus];
  const checklist = getVolume6CompletionChecklist(state);
  const vassalNpcs = Object.values(VOLUME6_NPCS).filter(
    (n) => n.mapId === 'v6_vassal_settlement'
  );

  const subTabs: { id: ExoticSubTab; label: string; icon: React.ReactNode }[] = [
    { id: 'skyAbyss', label: '跨越天渊', icon: <ArrowLeftRight className="w-4 h-4" /> },
    { id: 'maps', label: '异域八图', icon: <Compass className="w-4 h-4" /> },
    { id: 'identity', label: '身份警戒与双路线', icon: <Shield className="w-4 h-4" /> },
    { id: 'hierarchy', label: '王族与帝族', icon: <Crown className="w-4 h-4" /> },
    { id: 'kings', label: '安澜与俞陀', icon: <Eye className="w-4 h-4" /> },
    { id: 'secrets', label: '古器秘史', icon: <ScrollText className="w-4 h-4" /> },
  ];

  return (
    <div className="space-y-4" data-testid="exotic-realm-view">
      {/* Header Banner */}
      <div className="rounded-xl border border-[#4a3748] bg-gradient-to-br from-[#1d1421] via-[#171219] to-[#13100e] p-5 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-purple-300/90">
              <span className="px-2 py-0.5 rounded bg-purple-900/50 border border-purple-500/40 font-medium">
                第六卷 · 独立扩展 Mod (perfect_zhetian)
              </span>
              <span className="px-2 py-0.5 rounded bg-amber-900/40 border border-amber-500/30 text-amber-200">
                前五卷九天十地与下界进度 100% 完整保留
              </span>
            </div>
            <h2 className="text-2xl font-bold text-amber-100 tracking-wide">
              第六卷：《异域·不朽王族》
            </h2>
            <p className="text-sm text-stone-300 max-w-3xl leading-relaxed">
              认识异域真实社会生态、辨明六大阶层与五层实力呈现、体验潜入与正面双路线，并在敬畏与考据中循序揭开不朽之王「安澜」「俞陀」的历史地位与异域古器秘史（本卷严禁挑战不朽之王本尊）。
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center min-w-[260px]">
            <div className="rounded-lg bg-black/35 border border-[#3a2f27] px-3 py-2">
              <div className="text-[11px] text-stone-400">天渊工序</div>
              <div className="text-sm font-bold text-amber-200">{er.skyAbyssStep} / 7</div>
            </div>
            <div className="rounded-lg bg-black/35 border border-[#3a2f27] px-3 py-2">
              <div className="text-[11px] text-stone-400">通道稳定度</div>
              <div className="text-sm font-bold text-sky-300">{er.channelStability}%</div>
            </div>
            <div className="rounded-lg bg-black/35 border border-[#3a2f27] px-3 py-2">
              <div className="text-[11px] text-stone-400">异域身份</div>
              <div className={`text-sm font-bold ${idMeta.colorClass}`} data-testid="exotic-identity-label">
                {idMeta.label}
              </div>
            </div>
            <div className="rounded-lg bg-black/35 border border-[#3a2f27] px-3 py-2">
              <div className="text-[11px] text-stone-400">异域印记 / 警戒</div>
              <div className="text-sm font-bold text-purple-200">
                {er.exoticMarks} · <span className="text-amber-300">{er.alertLevel}/100</span>
              </div>
            </div>
          </div>
        </div>

        {er.lastActionNote && (
          <div className="mt-3 rounded-lg bg-black/40 border border-purple-500/25 px-3 py-2 text-xs text-stone-200">
            <span className="text-purple-300 font-semibold mr-1.5">最新纪要：</span>
            {er.lastActionNote}
          </div>
        )}
      </div>

      {/* Entry Gate if not yet entered */}
      {!entered ? (
        <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-5 space-y-4">
          <div className="flex items-center gap-2 text-amber-200 font-semibold text-lg">
            <Compass className="w-5 h-5" />
            开启第六卷：《异域·不朽王族》跨越天渊前置检核
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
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
                  {c.met ? <CheckCircle2 className="w-4 h-4 text-emerald-400" /> : <Lock className="w-4 h-4 text-amber-400" />}
                  {c.label}
                </div>
                <div className="text-xs opacity-80 mt-1">{c.detail}</div>
              </div>
            ))}
          </div>
          <button
            type="button"
            data-testid="enter-exotic-prelude-btn"
            disabled={!entryCheck.eligible}
            onClick={onEnterExoticPrelude}
            className="px-5 py-2.5 rounded-lg bg-purple-700 hover:bg-purple-600 disabled:opacity-45 disabled:cursor-not-allowed text-white font-semibold text-sm transition"
          >
            {entryCheck.eligible ? '启程前往【天渊·跨界古裂隙】' : '尚未满足跨越天渊开启条件'}
          </button>
        </div>
      ) : (
        <>
          {/* Sub-Tab Navigation */}
          <div className="flex flex-wrap gap-2">
            {subTabs.map((t) => (
              <button
                key={t.id}
                type="button"
                data-testid={`exotic-tab-${t.id}`}
                onClick={() => setSubTab(t.id)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium border transition ${
                  subTab === t.id
                    ? 'bg-purple-900/60 border-purple-400/70 text-amber-100 shadow'
                    : 'bg-[#171311] border-[#3a2f27] text-stone-300 hover:border-purple-500/40'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>

          {/* SUB-TAB 1: Chapter 1 Crossing the Sky Abyss */}
          {subTab === 'skyAbyss' && (
            <div className="space-y-4">
              {/* Sky Abyss Mechanics Bar */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-amber-200 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-sky-400" />
                      天渊跨界环境机制 · {metrics.stabilityTierLabel}
                    </h3>
                    <p className="text-xs text-stone-400 mt-0.5">
                      天渊受空间不稳定、法则压力、跨界消耗与异域气息干扰影响；绝不可一键空手瞬移，修复通道后支持自由往返九天十地与异域。
                    </p>
                  </div>
                  <button
                    type="button"
                    data-testid="stabilize-channel-btn"
                    onClick={onStabilizeChannel}
                    className="px-3 py-1.5 rounded-lg bg-sky-800/80 hover:bg-sky-700 text-sky-100 text-xs font-medium border border-sky-500/40"
                  >
                    稳固跨界通道（稳固盘/界壁残晶）
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">临时通道稳定度</div>
                    <div className="text-base font-bold text-sky-300">{metrics.channelStability}%</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">空间不稳定度</div>
                    <div className="text-base font-bold text-amber-300">{metrics.spatialInstability}%</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">天渊法则压力</div>
                    <div className="text-base font-bold text-orange-300">{metrics.lawPressurePct}%</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">异域气息干扰</div>
                    <div className="text-base font-bold text-purple-300">{metrics.auraInterferencePct}%</div>
                  </div>
                  <div className="rounded-lg bg-black/35 border border-[#2e261f] p-2.5">
                    <div className="text-stone-400">单次跨界维护消耗</div>
                    <div className="text-base font-bold text-amber-200">{formatCompactCn(metrics.crossingCopperCost)} 铜钱</div>
                  </div>
                </div>

                {/* Two-way Travel Controls */}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="text-xs text-stone-400 mr-1">
                    双向跨界往返（已穿行 {er.crossingsCompleted} 次）：
                  </span>
                  <button
                    type="button"
                    data-testid="travel-to-nine-heavens-btn"
                    disabled={!er.stablePassageUnlocked}
                    onClick={() => onTravelAcrossAbyss('nine_heavens')}
                    className="px-3 py-1.5 rounded-lg bg-amber-900/50 hover:bg-amber-800/70 disabled:opacity-40 text-amber-100 text-xs border border-amber-500/40"
                  >
                    返回九天十地·帝关
                  </button>
                  <button
                    type="button"
                    data-testid="travel-to-exotic-border-btn"
                    disabled={!er.stablePassageUnlocked}
                    onClick={() => onTravelAcrossAbyss('exotic_border')}
                    className="px-3 py-1.5 rounded-lg bg-purple-900/60 hover:bg-purple-800/70 disabled:opacity-40 text-purple-100 text-xs border border-purple-500/40"
                  >
                    跨越至异域·边境荒原
                  </button>
                  <button
                    type="button"
                    data-testid="travel-to-vassal-hub-btn"
                    disabled={!er.stablePassageUnlocked}
                    onClick={() => onTravelAcrossAbyss('vassal_settlement')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-900/50 hover:bg-emerald-800/70 disabled:opacity-40 text-emerald-100 text-xs border border-emerald-500/40"
                  >
                    直抵黑砂集（安全聚落）
                  </button>
                </div>
              </div>

              {/* 7-Step Crossing Sequence */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-amber-200">
                    第一章：跨越天渊七步跨界流程（{er.skyAbyssStep}/7）
                  </h3>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenExplorationMap('v6_sky_abyss_rift')}
                      className="px-3 py-1.5 rounded-lg bg-[#241d19] hover:bg-[#312620] text-amber-200 text-xs border border-amber-600/40"
                    >
                      前往天渊古迹解谜
                    </button>
                    {er.skyAbyssStep < 7 && (
                      <button
                        type="button"
                        data-testid="advance-sky-abyss-btn"
                        onClick={onAdvanceSkyAbyssStep}
                        className="px-4 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-xs font-semibold"
                      >
                        推进第 {er.skyAbyssStep + 1} 步跨界工序
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid gap-2.5 md:grid-cols-2">
                  {SKY_ABYSS_CROSSING_STEPS.map((st) => {
                    const done = er.skyAbyssStep >= st.step;
                    const isNext = er.skyAbyssStep + 1 === st.step;
                    return (
                      <div
                        key={st.id}
                        className={`rounded-lg border p-3 text-xs space-y-1.5 ${
                          done
                            ? 'border-emerald-700/60 bg-emerald-950/20'
                            : isNext
                              ? 'border-purple-500/60 bg-purple-950/25'
                              : 'border-[#2e261f] bg-black/25 opacity-75'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-amber-100">{st.title}</span>
                          <span className={done ? 'text-emerald-400' : isNext ? 'text-purple-300' : 'text-stone-500'}>
                            {done ? '已完成' : isNext ? '当前可推进' : '待前置'}
                          </span>
                        </div>
                        <p className="text-stone-300 leading-relaxed">{st.summary}</p>
                        {st.requiredItems && st.requiredItems.length > 0 && (
                          <div className="text-[11px] text-amber-300/90">
                            材料需求：
                            {st.requiredItems
                              .map((r) => `${ITEMS[r.itemId]?.name ?? r.itemId} ×${r.count}（已有 ${getItemCount(state, r.itemId)}）`)
                              .join(' · ')}
                          </div>
                        )}
                        {st.requiredPuzzles && st.requiredPuzzles.length > 0 && (
                          <div className="text-[11px] text-sky-300">
                            前置解谜：天渊古代封印阵纹三阶解析（
                            {state.exploration?.puzzles?.[st.requiredPuzzles[0]]?.solved ? '已破解' : '待破解'}）
                          </div>
                        )}
                        {done && <p className="text-emerald-200/80 italic">{st.narrativeText}</p>}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Volume 6 10-Item Completion Checklist */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-amber-200">
                    第六卷总进度里程碑（{checklist.completedCount}/{checklist.totalCount}）
                  </h3>
                  <span className="text-xs text-purple-300">{checklist.nextVolumeLabel}</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  {checklist.items.map((item) => (
                    <div
                      key={item.id}
                      className={`rounded-lg border px-3 py-2 text-xs flex items-center justify-between gap-2 ${
                        item.done
                          ? 'border-emerald-700/50 bg-emerald-950/20 text-emerald-200'
                          : 'border-[#2e261f] bg-black/20 text-stone-300'
                      }`}
                    >
                      <span className="font-medium">{item.label}</span>
                      <span className="text-[11px] opacity-80 shrink-0">{item.detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 2: All 8 Volume 6 Exotic Realm Maps */}
          {subTab === 'maps' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-amber-200">
                    第六卷 · 异域八大区域生态星图
                  </h3>
                  <span className="text-xs text-stone-400">
                    包含安全聚落【黑砂集】（6 类 NPC）、灵脉生态、王族疆域与帝族外围封存区
                  </span>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {VOLUME6_MAP_CHAIN.map((mapId) => {
                    const m = VOLUME6_MAPS[mapId];
                    const unlocked = state.unlockedMaps.includes(mapId);
                    const isHere = state.currentMapId === mapId;
                    return (
                      <div
                        key={mapId}
                        className={`rounded-lg border p-3.5 space-y-2 ${
                          isHere
                            ? 'border-amber-400/70 bg-amber-950/20'
                            : unlocked
                              ? 'border-[#3a2f27] bg-black/30'
                              : 'border-[#2a221d] bg-black/20 opacity-65'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-bold text-sm text-amber-100 flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-purple-300" />
                              {m.name}
                              {m.type === 'safe' && (
                                <span className="px-1.5 py-0.5 text-[10px] rounded bg-emerald-900/60 text-emerald-200 border border-emerald-500/40">
                                  安全聚落
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-purple-300/90 mt-0.5">{m.regionTheme}</div>
                          </div>
                          <span className="text-[11px] text-stone-400 shrink-0">
                            {unlocked ? (isHere ? '当前所在' : '已解锁') : '未解锁'}
                          </span>
                        </div>
                        <p className="text-xs text-stone-300 leading-relaxed">{m.description}</p>
                        <div className="text-[11px] text-amber-200/80">
                          特产与机制：{m.specialResources.join(' · ')}
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onTravelMap(mapId)}
                            className="px-3 py-1 rounded bg-purple-800/70 hover:bg-purple-700 disabled:opacity-40 text-xs text-white"
                          >
                            前往此域
                          </button>
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onOpenExplorationMap(mapId)}
                            className="px-3 py-1 rounded bg-[#27201b] hover:bg-[#352b24] disabled:opacity-40 text-xs text-amber-200 border border-amber-700/40"
                          >
                            古迹与解谜
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Vassal Settlement 6 NPC Showcase */}
              <div className="rounded-xl border border-emerald-800/40 bg-[#131814] p-4 space-y-2.5">
                <h3 className="text-sm font-bold text-emerald-200 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  附庸族群安全聚落【黑砂集】· 六大职能人物名录（展现真实异域底层社会）
                </h3>
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {vassalNpcs.map((npc) => (
                    <div key={npc.id} className="rounded-lg border border-emerald-900/50 bg-black/30 p-2.5 text-xs space-y-1">
                      <div className="font-semibold text-emerald-100">{npc.name}</div>
                      <div className="text-[11px] text-amber-300">{npc.role}</div>
                      <p className="text-stone-300 leading-relaxed">{npc.greeting}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 3: Identity & Alert System + Dual-Route Gameplay + Exchange Shop */}
          {subTab === 'identity' && (
            <div className="space-y-4">
              {/* Identity & Alert Card */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-amber-200 flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-400" />
                      异域身份与警戒系统 ·{' '}
                      <span className={idMeta.colorClass}>{idMeta.label}</span>
                    </h3>
                    <p className="text-xs text-stone-300 mt-1">{idMeta.desc}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-stone-400">当前警戒值</div>
                    <div className="text-lg font-bold text-amber-200" data-testid="exotic-alert-value">
                      {er.alertLevel} / 100
                    </div>
                  </div>
                </div>

                {/* Alert Bar */}
                <div className="h-2.5 w-full rounded-full bg-black/50 overflow-hidden border border-[#2e261f]">
                  <div
                    className={`h-full transition-all ${
                      er.alertLevel >= 80
                        ? 'bg-rose-500'
                        : er.alertLevel >= 55
                          ? 'bg-orange-400'
                          : er.alertLevel >= 25
                            ? 'bg-amber-400'
                            : 'bg-emerald-400'
                    }`}
                    style={{ width: `${er.alertLevel}%` }}
                  />
                </div>

                {/* Alert Reduction Controls (Non-Softlock Guarantee) */}
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="reduce-alert-retreat"
                    disabled={!er.stablePassageUnlocked}
                    onClick={() => onReduceAlert('retreat_sky_abyss')}
                    className="px-3 py-1.5 rounded-lg bg-sky-900/60 hover:bg-sky-800/70 disabled:opacity-40 text-xs text-sky-100 border border-sky-500/40"
                  >
                    暂避天渊裂隙（警戒 -35）
                  </button>
                  <button
                    type="button"
                    data-testid="reduce-alert-hide"
                    disabled={!er.stablePassageUnlocked}
                    onClick={() => onReduceAlert('hide_vassal_settlement')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-900/60 hover:bg-emerald-800/70 disabled:opacity-40 text-xs text-emerald-100 border border-emerald-500/40"
                  >
                    黑砂集暗巷潜藏（警戒 -28 · 满血蓝）
                  </button>
                  <button
                    type="button"
                    data-testid="reduce-alert-commission"
                    disabled={!er.stablePassageUnlocked}
                    onClick={() => onReduceAlert('vassal_commission')}
                    className="px-3 py-1.5 rounded-lg bg-amber-900/50 hover:bg-amber-800/70 disabled:opacity-40 text-xs text-amber-100 border border-amber-500/40"
                  >
                    黑砂角族护矿委托（警戒 -22 · 异域印记 +30）
                  </button>
                </div>
              </div>

              {/* Dual-Route Operations (Stealth vs Frontal) */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-amber-200 flex items-center gap-2">
                    <Swords className="w-4 h-4 text-purple-300" />
                    潜入路线 vs 正面路线 · 双路线异域行动（兼容五大战斗流派）
                  </h3>
                  <span className="text-xs text-stone-400">
                    潜入省警戒 · 正面硬核突破 · 战败自动安全撤回黑砂集绝不卡死主线
                  </span>
                </div>

                {er.lastOpReport && (
                  <div
                    className={`rounded-lg border p-3 text-xs ${
                      er.lastOpReport.won
                        ? 'border-emerald-700/50 bg-emerald-950/20 text-emerald-100'
                        : 'border-amber-700/50 bg-amber-950/25 text-amber-100'
                    }`}
                  >
                    {er.lastOpReport.narrative}
                  </div>
                )}

                <div className="grid gap-3 md:grid-cols-2">
                  {EXOTIC_DUAL_ROUTE_OPS.map((op) => {
                    const rec = er.opRecords[op.id];
                    return (
                      <div key={op.id} className="rounded-lg border border-[#2e261f] bg-black/30 p-3.5 space-y-2 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="text-[11px] text-purple-300">{op.chapterLabel}</div>
                            <div className="font-bold text-sm text-amber-100">{op.name}</div>
                          </div>
                          {rec && rec.clears > 0 && (
                            <span className="px-2 py-0.5 rounded bg-emerald-900/50 text-emerald-200 text-[11px] shrink-0">
                              通关 {rec.clears} 次（潜:{rec.stealthClears}/正:{rec.frontalClears}）
                            </span>
                          )}
                        </div>
                        <p className="text-stone-300 leading-relaxed">{op.description}</p>
                        <div className="space-y-1 text-[11px]">
                          <div className="text-emerald-300/90">{op.stealthSummary}（警戒上限 &lt; {op.maxAlertForStealth}）</div>
                          <div className="text-amber-300/90">{op.frontalSummary}</div>
                          <div className="text-stone-400">
                            推荐战力：{formatCompactCn(op.recommendedPower)} · 首通异域印记 +{op.rewards.exoticMarks}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 pt-1">
                          <button
                            type="button"
                            data-testid={`op-stealth-${op.id}`}
                            disabled={!er.stablePassageUnlocked}
                            onClick={() => onRunDualRouteOp(op.id, 'stealth')}
                            className="flex-1 px-3 py-1.5 rounded bg-emerald-800/70 hover:bg-emerald-700 disabled:opacity-40 text-emerald-50 font-medium"
                          >
                            潜入路线 (+{op.stealthAlertDelta}警戒)
                          </button>
                          <button
                            type="button"
                            data-testid={`op-frontal-${op.id}`}
                            disabled={!er.stablePassageUnlocked}
                            onClick={() => onRunDualRouteOp(op.id, 'frontal')}
                            className="flex-1 px-3 py-1.5 rounded bg-amber-800/70 hover:bg-amber-700 disabled:opacity-40 text-amber-50 font-medium"
                          >
                            正面路线 (+{op.frontalAlertDelta}警戒)
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Exotic Exchange Shop */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-base font-bold text-amber-200">
                    黑砂集 · 异域印记兑换坊（当前可用：{er.exoticMarks} 印记）
                  </h3>
                  <span className="text-xs text-rose-300/90">
                    严守边界：绝不出售任何不朽之王完整神器或帝族终极传承
                  </span>
                </div>
                <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {EXOTIC_EXCHANGE_ITEMS.map((item) => {
                    const bought = er.purchasedExchangeCounts[item.id] ?? 0;
                    const maxed = item.maxPurchases !== undefined && bought >= item.maxPurchases;
                    return (
                      <div key={item.id} className="rounded-lg border border-[#2e261f] bg-black/30 p-3 text-xs space-y-1.5 flex flex-col justify-between">
                        <div>
                          <div className="font-semibold text-amber-100">{item.name}</div>
                          <p className="text-stone-400 mt-1 leading-relaxed">{item.description}</p>
                        </div>
                        <div className="flex items-center justify-between pt-2">
                          <span className="text-purple-300 font-semibold">{item.costMarks} 异域印记</span>
                          <button
                            type="button"
                            disabled={maxed || er.exoticMarks < item.costMarks}
                            onClick={() => onBuyExoticShop(item.id)}
                            className="px-2.5 py-1 rounded bg-purple-800/70 hover:bg-purple-700 disabled:opacity-40 text-white"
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

          {/* SUB-TAB 4: Royal & Imperial Hierarchy, Clan Archives, Ancestral Ruins & Imperial Outer */}
          {subTab === 'hierarchy' && (
            <div className="space-y-4">
              {/* 6-Tier Hierarchy + 5-Layer Manifestation */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-2.5">
                  <h3 className="text-sm font-bold text-amber-200">
                    异域六大社会阶层（严格区分，绝不混为一谈）
                  </h3>
                  <div className="space-y-2">
                    {EXOTIC_SOCIAL_HIERARCHY.map((tier) => (
                      <div key={tier.id} className="rounded-lg border border-[#2e261f] bg-black/25 p-2.5 text-xs">
                        <div className="flex items-center justify-between font-semibold text-amber-100">
                          <span>{tier.order}. {tier.label}</span>
                          <span className="text-[11px] text-purple-300">{tier.powerScope}</span>
                        </div>
                        <p className="text-stone-300 mt-1">{tier.summary}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-2.5">
                  <h3 className="text-sm font-bold text-amber-200">
                    实力表现五重层级（普通后裔 ≠ 不朽之王本尊）
                  </h3>
                  <div className="space-y-2">
                    {EXOTIC_MANIFESTATION_LAYERS.map((layer) => (
                      <div key={layer.id} className="rounded-lg border border-[#2e261f] bg-black/25 p-2.5 text-xs">
                        <div className="flex items-center justify-between font-semibold">
                          <span className="text-amber-100">{layer.order}. {layer.label}</span>
                          <span className={layer.challengeableInVol6 ? 'text-emerald-400 text-[11px]' : 'text-rose-400 text-[11px]'}>
                            {layer.challengeableInVol6 ? '本卷可公平交锋' : '本卷严禁挑战/刷取'}
                          </span>
                        </div>
                        <p className="text-stone-300 mt-1">{layer.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 5 Exotic Clan Archives */}
              <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                <h3 className="text-sm font-bold text-amber-200 flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-purple-300" />
                  异域族群与王族/帝族考据档案
                </h3>
                <div className="grid gap-3 md:grid-cols-2">
                  {EXOTIC_CLAN_ARCHIVES.map((clan) => (
                    <div key={clan.id} className="rounded-lg border border-[#2e261f] bg-black/30 p-3 text-xs space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-amber-100">{clan.name}</span>
                        <span className="px-2 py-0.5 rounded bg-purple-900/50 text-purple-200 text-[11px]">
                          {clan.socialTierLabel}
                        </span>
                      </div>
                      <div className="text-[11px] text-amber-300">图腾徽记：{clan.totemOrEmblem}</div>
                      <p className="text-stone-300">{clan.genealogyNote}</p>
                      <p className="text-stone-400">{clan.societyAndCulture}</p>
                      <div className="text-[11px] text-rose-300/90 border-t border-white/5 pt-1">
                        层级警示：{clan.notAnImmortalKingNote}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Royal Ancestral Ruins + Imperial Archive Outer */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-3">
                  <h3 className="text-sm font-bold text-amber-200">
                    王族祖地遗迹 · 三处秘境遗址（残篇考据与十凶线索）
                  </h3>
                  <div className="space-y-2.5">
                    {ROYAL_ANCESTRAL_SITES.map((site) => {
                      const done = er.royalAncestralSitesExplored.includes(site.id);
                      return (
                        <div key={site.id} className="rounded-lg border border-[#2e261f] bg-black/30 p-3 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-amber-100">{site.name}</span>
                            <button
                              type="button"
                              data-testid={`explore-royal-${site.id}`}
                              onClick={() => onExploreRoyalSite(site.id)}
                              className="px-2.5 py-1 rounded bg-purple-800/70 hover:bg-purple-700 text-white"
                            >
                              {done ? '重新研读' : '考据遗址'}
                            </button>
                          </div>
                          <p className="text-stone-300 leading-relaxed">{site.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-rose-900/50 bg-[#171112] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-sm font-bold text-rose-200">
                      帝族历史封存区（外围）· 史档勘察
                    </h3>
                    <span className="px-2 py-0.5 rounded bg-rose-950 text-rose-300 border border-rose-600/40 text-[11px] flex items-center gap-1">
                      <Lock className="w-3 h-3" /> 帝族核心祖庭严封至第七卷
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {IMPERIAL_ARCHIVE_OUTER_DOSSIERS.map((d) => {
                      const done = er.imperialArchiveDossiersExplored.includes(d.id);
                      return (
                        <div key={d.id} className="rounded-lg border border-rose-900/35 bg-black/30 p-3 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-amber-100">{d.name}</span>
                            <button
                              type="button"
                              data-testid={`explore-imperial-${d.id}`}
                              onClick={() => onExploreImperialDossier(d.id)}
                              className="px-2.5 py-1 rounded bg-rose-900/70 hover:bg-rose-800 text-rose-100"
                            >
                              {done ? '复核档案' : '外围勘察'}
                            </button>
                          </div>
                          <p className="text-stone-300 leading-relaxed">{d.description}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 5: Anlan & Yutuo 6-Stage Progressive Reveals (STRICTLY NON-COMBAT!) */}
          {subTab === 'kings' && (
            <div className="space-y-4">
              <div className="rounded-xl border border-rose-700/60 bg-rose-950/25 p-4 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                <div className="text-xs text-rose-100 space-y-1 leading-relaxed">
                  <div className="font-bold text-sm text-rose-200">
                    【至高不朽之王规则边界】严格只观不战 · 绝无挑战或挂机刷取按钮
                  </div>
                  <p>
                    安澜（执掌安澜之矛、不朽盾）与俞陀（执掌炼仙壶）皆为立于异域绝巅的不朽之王。本卷中玩家仅能循六阶段古史考据逐步认识其身份地位，并远观壁画岁月残念、法则碎片与历史映照——严禁弹出战斗面板、严禁主动攻击、严禁作为普通 NPC 或挂机怪物！
                  </p>
                </div>
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {/* Anlan Column */}
                <div className="rounded-xl border border-amber-700/50 bg-[#17120f] p-4 space-y-3" data-testid="anlan-reveal-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-amber-200">
                        安澜 · 不朽之王（{er.anlanRevealStage}/6）
                      </h3>
                      <div className="text-[11px] text-amber-300/80">原著标志王器：安澜之矛 · 不朽盾</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="observe-anlan-imprint"
                        onClick={() => onObserveKingImprint('anlan')}
                        className="px-3 py-1.5 rounded-lg bg-rose-900/70 hover:bg-rose-800 text-rose-100 text-xs font-medium border border-rose-500/50 flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> 远观历史映照（仅观不战）
                      </button>
                      {er.anlanRevealStage < 6 && (
                        <button
                          type="button"
                          data-testid="advance-anlan-reveal"
                          onClick={() => onAdvanceKingReveal('anlan')}
                          className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-600 text-white text-xs font-semibold"
                        >
                          推进第 {er.anlanRevealStage + 1} 阶段
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    {ANLAN_REVEAL_STAGES.map((st) => {
                      const done = er.anlanRevealStage >= st.stage;
                      return (
                        <div
                          key={st.id}
                          className={`rounded-lg border p-2.5 text-xs space-y-1 ${
                            done
                              ? 'border-amber-600/50 bg-amber-950/25 text-amber-100'
                              : 'border-[#2e261f] bg-black/25 text-stone-400'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{st.title}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-purple-300">
                              {st.manifestationLabel}
                            </span>
                          </div>
                          <p>{st.summary}</p>
                          {done && <p className="text-amber-200/80 italic">{st.narrativeText}</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Yutuo Column */}
                <div className="rounded-xl border border-purple-700/50 bg-[#15111a] p-4 space-y-3" data-testid="yutuo-reveal-card">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-purple-200">
                        俞陀 · 不朽之王（{er.yutuoRevealStage}/6）
                      </h3>
                      <div className="text-[11px] text-purple-300/80">原著标志王器：炼仙壶</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        data-testid="observe-yutuo-imprint"
                        onClick={() => onObserveKingImprint('yutuo')}
                        className="px-3 py-1.5 rounded-lg bg-rose-900/70 hover:bg-rose-800 text-rose-100 text-xs font-medium border border-rose-500/50 flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" /> 远观历史映照（仅观不战）
                      </button>
                      {er.yutuoRevealStage < 6 && (
                        <button
                          type="button"
                          data-testid="advance-yutuo-reveal"
                          onClick={() => onAdvanceKingReveal('yutuo')}
                          className="px-3 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-xs font-semibold"
                        >
                          推进第 {er.yutuoRevealStage + 1} 阶段
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="space-y-2">
                    {YUTUO_REVEAL_STAGES.map((st) => {
                      const done = er.yutuoRevealStage >= st.stage;
                      return (
                        <div
                          key={st.id}
                          className={`rounded-lg border p-2.5 text-xs space-y-1 ${
                            done
                              ? 'border-purple-500/50 bg-purple-950/30 text-purple-100'
                              : 'border-[#2e261f] bg-black/25 text-stone-400'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold">{st.title}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/40 text-amber-300">
                              {st.manifestationLabel}
                            </span>
                          </div>
                          <p>{st.summary}</p>
                          {done && <p className="text-purple-200/80 italic">{st.narrativeText}</p>}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SUB-TAB 6: Chapter 4 Exotic Ancient Artifacts & Historical Secrets */}
          {subTab === 'secrets' && (
            <div className="rounded-xl border border-[#3a2f27] bg-[#161210] p-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-amber-200">
                    第四章：异域古器与历史秘密（{er.artifactSecretStage}/7）
                  </h3>
                  <p className="text-xs text-stone-400 mt-0.5">
                    层层追索异域古器传闻、古战场铭文、王族档案与帝族起源残碑，保留终局悬念并开启第七卷《异域·不朽之王与全面战争》前奏资格！
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenExplorationMap('v6_imperial_archive_outer')}
                    className="px-3 py-1.5 rounded-lg bg-[#241d19] hover:bg-[#312620] text-amber-200 text-xs border border-amber-600/40"
                  >
                    前往起源残碑解谜
                  </button>
                  {er.artifactSecretStage < 7 && (
                    <button
                      type="button"
                      data-testid="advance-artifact-secret-btn"
                      onClick={onAdvanceArtifactSecret}
                      className="px-4 py-1.5 rounded-lg bg-purple-700 hover:bg-purple-600 text-white text-xs font-semibold"
                    >
                      推进第 {er.artifactSecretStage + 1} 阶段古器秘史
                    </button>
                  )}
                </div>
              </div>

              {er.volume7PreludeUnlocked && (
                <div className="rounded-lg border border-amber-500/60 bg-amber-950/30 p-3 text-xs text-amber-100">
                  <span className="font-bold text-amber-300">【第七卷前奏已开启】</span>
                  第六卷全部主脉与古器起源考据已归档，下一卷《异域·不朽之王与全面战争》调查资格已就绪！
                </div>
              )}

              <div className="space-y-2.5">
                {EXOTIC_ARTIFACT_SECRET_STAGES.map((st) => {
                  const done = er.artifactSecretStage >= st.stage;
                  const isNext = er.artifactSecretStage + 1 === st.stage;
                  return (
                    <div
                      key={st.id}
                      className={`rounded-lg border p-3 text-xs space-y-1 ${
                        done
                          ? 'border-emerald-700/50 bg-emerald-950/20'
                          : isNext
                            ? 'border-purple-500/60 bg-purple-950/25'
                            : 'border-[#2e261f] bg-black/25 opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-amber-100">{st.title}</span>
                        <span className="text-[11px] text-stone-400">{st.sourceLabel}</span>
                      </div>
                      <p className="text-stone-300 leading-relaxed">{st.summary}</p>
                      {st.isOriginalExtensionNote && (
                        <div className="text-[11px] text-purple-300">{st.isOriginalExtensionNote}</div>
                      )}
                      {done && <p className="text-emerald-200/85 italic">{st.narrativeText}</p>}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};
