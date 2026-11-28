import React, { useState } from 'react';
import {
  Anchor,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  Flame,
  Hammer,
  Layers,
  Lock,
  MapPin,
  RefreshCw,
  ScrollText,
  Shield,
  Ship,
  Sparkles,
  Swords,
  Waves,
} from 'lucide-react';
import { ITEMS } from '../game/data/items';
import {
  DAM_STORM_STAGES,
  DARK_EROSION_RESEARCH_STAGES,
  GUIDING_PALACES,
  SEA_CHAPTERS,
  SEA_ROUTE_NODES,
  SEA_SHOP_ITEMS,
  SEA_SOVEREIGN_BOUNDARIES,
  SEA_TRIALS,
  SEA_VOYAGE_EVENTS,
  SEA_VOYAGER_ARCHIVES,
  WORLD_FRAGMENT_ANOMALIES,
} from '../game/data/seaOfRealmsSystemsData';
import { VOLUME9_MAPS } from '../game/data/seaOfRealmsWorldData';
import { formatCompactCn } from '../game/format';
import {
  DARK_EROSION_TIERS,
  DARK_PURIFY_METHODS,
  ensureSeaOfRealmsState,
  getDarkErosionResistance,
  getDarkErosionTierInfo,
} from '../game/systems/darkErosionSystem';
import { getItemCount } from '../game/systems/inventorySystem';
import {
  BOAT_UPGRADE_TIERS,
  checkSeaOfRealmsEntry,
  evaluateSeaOfRealmsBonuses,
  getVolume9CompletionChecklist,
} from '../game/systems/seaVoyageSystem';
import {
  evaluateOldSystemRevitalization,
  getRealmSeaCapabilities,
} from '../game/systems/worldLawAnomalySystem';
import {
  DarkPurifyMethod,
  GameState,
  SeaFragmentId,
  SeaVoyagePrepOptions,
} from '../game/types';

type V9Tab =
  | 'overview'
  | 'routeChart'
  | 'fragments'
  | 'voyagePrep'
  | 'darkErosion'
  | 'lawAnomalies'
  | 'guidingPalaces'
  | 'voyagerArchives'
  | 'damOverlook';

export interface SeaOfRealmsViewProps {
  state: GameState;
  onEnterSeaOfRealms: () => void;
  onAdvanceChapter: () => void;
  onCraftOrUpgradeBoat: () => void;
  onRepairBoat: (mode: 'kit' | 'harbor_copper') => void;
  onEmbarkVoyage: (targetRouteId: string, prep: SeaVoyagePrepOptions) => void;
  onFastTravelRoute: (targetRouteId: string) => void;
  onInteractFragment: (fragmentId: SeaFragmentId, action: string) => void;
  onPurifyDarkErosion: (method: DarkPurifyMethod) => void;
  onAdvanceDarkResearch: () => void;
  onRepairGuidingPalace: (palaceId: string) => void;
  onRunSeaTrial: (trialId: string) => void;
  onObserveBoundary: (
    boundaryId: 'v9_fallen_king_ruin' | 'v9_dam_footprints_echo' | 'v9_dark_origin_sealed_omen'
  ) => void;
  onRunDamStorm: () => void;
  onAdvanceArchive: (archiveId: string) => void;
  onBuyShopItem: (shopItemId: string) => void;
  onTravelMap: (mapId: string) => void;
  onOpenExplorationMap: (mapId: string) => void;
}

const V9_TABS: { id: V9Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: '界海总览', icon: <Waves className="w-3.5 h-3.5" /> },
  { id: 'routeChart', label: '航路星图', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'fragments', label: '世界碎片', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'voyagePrep', label: '航渡准备', icon: <Ship className="w-3.5 h-3.5" /> },
  { id: 'darkErosion', label: '黑暗侵蚀', icon: <Shield className="w-3.5 h-3.5" /> },
  { id: 'lawAnomalies', label: '法则异常', icon: <Sparkles className="w-3.5 h-3.5" /> },
  { id: 'guidingPalaces', label: '接引古殿', icon: <Anchor className="w-3.5 h-3.5" /> },
  { id: 'voyagerArchives', label: '远航者档案', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'damOverlook', label: '堤坝远眺', icon: <Eye className="w-3.5 h-3.5" /> },
];

const CORE_RESOURCE_IDS = [
  'mat_v9_sunken_gold',
  'mat_v9_time_shard',
  'mat_v9_space_shard',
  'mat_v9_dark_crystal',
  'mat_v9_world_origin_shard',
  'mat_v9_palace_remnant',
  'mat_v9_voyager_relic',
  'mat_v9_ancient_law_crystal',
];

const ROUTE_STATUS_META: Record<string, { label: string; cls: string }> = {
  unknown: { label: '未知海域', cls: 'bg-slate-800/80 text-slate-400 border-slate-700' },
  discovered: { label: '已发现星标', cls: 'bg-sky-900/60 text-sky-200 border-sky-500/40' },
  explored: { label: '已探索', cls: 'bg-indigo-900/60 text-indigo-200 border-indigo-400/40' },
  stabilized: { label: '已稳固锚点', cls: 'bg-emerald-900/60 text-emerald-200 border-emerald-400/50' },
  high_risk: { label: '高危暗潮区', cls: 'bg-rose-950/70 text-rose-200 border-rose-500/50' },
};

export const SeaOfRealmsView: React.FC<SeaOfRealmsViewProps> = ({
  state,
  onEnterSeaOfRealms,
  onAdvanceChapter,
  onCraftOrUpgradeBoat,
  onRepairBoat,
  onEmbarkVoyage,
  onFastTravelRoute,
  onInteractFragment,
  onPurifyDarkErosion,
  onAdvanceDarkResearch,
  onRepairGuidingPalace,
  onRunSeaTrial,
  onObserveBoundary,
  onRunDamStorm,
  onAdvanceArchive,
  onBuyShopItem,
  onTravelMap,
  onOpenExplorationMap,
}) => {
  const [activeTab, setActiveTab] = useState<V9Tab>('overview');
  const [prep, setPrep] = useState<SeaVoyagePrepOptions>({
    useVoyageRation: true,
    usePurifyPill: false,
    useArrayStabilize: true,
    assistantId: 'harbor_navigator',
  });

  const sea = ensureSeaOfRealmsState(state);
  const entry = checkSeaOfRealmsEntry(state);
  const caps = getRealmSeaCapabilities(state.realmIndex);
  const oldSynergy = evaluateOldSystemRevitalization(state);
  const erosionInfo = getDarkErosionTierInfo(sea.darkErosion);
  const erosionResist = getDarkErosionResistance(state);
  const seaBonus = evaluateSeaOfRealmsBonuses(state);
  const checklist = getVolume9CompletionChecklist(state);
  const nextBoatSpec = BOAT_UPGRADE_TIERS.find((t) => t.level === sea.boat.level + 1);
  const nextResearchDef = DARK_EROSION_RESEARCH_STAGES.find((s) => s.stage === sea.darkResearchStage + 1);
  const nextStormDef = DAM_STORM_STAGES.find((s) => s.stage === sea.damStormTelemetryStage + 1);

  return (
    <div data-testid="sea-of-realms-view" className="space-y-4">
      {/* Header Banner */}
      <div className="rounded-xl border border-cyan-500/30 bg-gradient-to-br from-slate-950 via-cyan-950/40 to-indigo-950/50 p-4 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-900/40 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-200">
                <Waves className="w-3 h-3" /> 第九卷 · 完美世界独立 Mod (v9.0.0)
              </span>
              <span className="rounded-full border border-amber-400/30 bg-amber-950/40 px-2.5 py-0.5 text-[11px] text-amber-200">
                {sea.enteredAt ? `第 ${sea.currentChapter}/6 章 · ${SEA_CHAPTERS[sea.currentChapter - 1]?.title}` : '未启航'}
              </span>
              <span className="rounded-full border border-rose-500/40 bg-rose-950/50 px-2.5 py-0.5 text-[11px] text-rose-200">
                <Lock className="inline w-3 h-3 mr-1" />
                堤坝彼岸 / 终极古地 / 尸骸仙帝严封
              </span>
            </div>
            <h2 className="mt-1.5 text-xl font-bold tracking-wide text-cyan-100">
              《界海·万界沉浮》跨界远航中枢
            </h2>
            <p className="mt-0.5 text-xs text-slate-300">
              浪花拍碎万界，古殿指引星途。依托渡舟、独立世界法则、旧系统反哺与多维净暗，远眺古老堤坝却严守终极封印。
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="rounded-lg border border-cyan-500/30 bg-slate-900/70 px-3 py-1.5 text-right">
              <div className="text-[10px] text-slate-400">远航印记 / 渡舟稳度</div>
              <div className="text-sm font-bold text-cyan-200">
                {sea.voyageMarks} 印记 · 舟 {sea.boat.crafted ? `Lv.${sea.boat.level} (${sea.boat.stability}/${sea.boat.maxStability})` : '未建'}
              </div>
            </div>
            <div className="rounded-lg border border-rose-500/30 bg-slate-900/70 px-3 py-1.5 text-right">
              <div className="text-[10px] text-slate-400">黑暗侵蚀 / 总抗性</div>
              <div className="text-sm font-bold text-rose-200">
                {sea.darkErosion}/100（{erosionInfo.label}）· 抗 {Math.round(erosionResist.totalResistPct * 100)}%
              </div>
            </div>
          </div>
        </div>

        {/* Entry Gate or Last Action Note */}
        {!sea.enteredAt ? (
          <div className="mt-3 rounded-lg border border-amber-500/40 bg-amber-950/30 p-3 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs text-amber-100">
              {entry.eligible
                ? '已具备进入界海的全部前置条件（金仙境 + 第八卷界海初步星标），可即刻启程抵达【远航渡口筹备港】！'
                : `开启前置：${entry.reasons.join(' ')}`}
            </div>
            <button
              data-testid="v9-enter-sea-btn"
              disabled={!entry.eligible}
              onClick={onEnterSeaOfRealms}
              className="rounded-lg border border-cyan-400/60 bg-cyan-700/80 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-cyan-600 disabled:opacity-40"
            >
              开启第九卷 · 抵达远航筹备港
            </button>
          </div>
        ) : (
          sea.lastActionNote && (
            <div className="mt-3 rounded-lg border border-cyan-500/20 bg-slate-900/70 px-3 py-2 text-xs text-cyan-100">
              {sea.lastActionNote}
            </div>
          )
        )}

        {/* 9-Tab Bar */}
        <div className="mt-3 flex flex-wrap gap-1.5">
          {V9_TABS.map((t) => (
            <button
              key={t.id}
              data-testid={`v9-tab-${t.id}`}
              onClick={() => setActiveTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                activeTab === t.id
                  ? 'border-cyan-400/70 bg-cyan-800/70 text-white shadow'
                  : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-cyan-500/40 hover:text-cyan-100'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* ==================== TAB 1: OVERVIEW ==================== */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Chapter & Realm Capability */}
            <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-cyan-200 flex items-center gap-1.5">
                  <ScrollText className="w-4 h-4" /> 第九卷六大章节与境界承载力
                </h3>
                {sea.enteredAt && sea.currentChapter < 6 && (
                  <button
                    data-testid="v9-advance-chapter-btn"
                    onClick={onAdvanceChapter}
                    className="rounded-md border border-cyan-400/50 bg-cyan-800/70 px-2.5 py-1 text-xs font-semibold text-white hover:bg-cyan-700"
                  >
                    推进至第 {sea.currentChapter + 1} 章
                  </button>
                )}
              </div>

              <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/30 p-2.5 text-xs space-y-1">
                <div className="font-semibold text-indigo-200">
                  当前境界机制权限：{caps.realmName}（最大可抵层级：{caps.maxVoyageLayer}）
                </div>
                <div className="text-slate-300">{caps.capabilitySummary}</div>
                <div className="text-[11px] text-cyan-300">
                  时空抗压 {Math.round(caps.timeAnomalyToleration * 100)}% · 暗潮基础抗性 {Math.round(caps.darkResistBasePct * 100)}% · 航渡损耗减免 {Math.round(caps.stabilityDiscountPct * 100)}% · 堤坝外围权限：{caps.canSurveyDamFrontier ? '已解锁（严禁越坝）' : '需仙王境'}
                </div>
              </div>

              <div className="space-y-1.5">
                {SEA_CHAPTERS.map((ch) => {
                  const done = sea.completedChapters.includes(ch.chapter);
                  const current = sea.currentChapter === ch.chapter;
                  return (
                    <div
                      key={ch.chapter}
                      className={`rounded-lg border px-2.5 py-2 text-xs ${
                        done
                          ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-100'
                          : current
                            ? 'border-cyan-400/50 bg-cyan-950/30 text-cyan-100'
                            : 'border-slate-800 bg-slate-950/50 text-slate-400'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold">
                          第 {ch.chapter} 章 · {ch.title}（{ch.subtitle}）
                        </span>
                        <span className="text-[10px] opacity-80">[{ch.storyTag}]</span>
                      </div>
                      <p className="mt-0.5 text-[11px] opacity-85">{ch.summary}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 10-Milestone Completion Checklist & Core Resources */}
            <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-amber-200 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" /> 第九卷十项完成度 ({checklist.completedCount}/{checklist.totalCount})
                </h3>
                <span className="text-[11px] text-cyan-300">
                  攻 +{Math.round(seaBonus.atkPct * 100)}% / 防 +{Math.round(seaBonus.defPct * 100)}% / 血 +{Math.round(seaBonus.hpPct * 100)}%
                </span>
              </div>

              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {checklist.items.map((item) => (
                  <div
                    key={item.id}
                    className={`flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs ${
                      item.done
                        ? 'border-emerald-500/40 bg-emerald-950/25 text-emerald-200'
                        : 'border-slate-800 bg-slate-950/50 text-slate-300'
                    }`}
                  >
                    <span>{item.done ? '✓ ' : '○ '}{item.label}</span>
                    <span className="text-[11px] text-slate-400 shrink-0">{item.detail}</span>
                  </div>
                ))}
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">八大界海核心资源库存</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {CORE_RESOURCE_IDS.map((id) => (
                    <div key={id} className="rounded-md border border-slate-800 bg-slate-950/60 px-2 py-1 text-[11px]">
                      <div className="truncate text-slate-300">{ITEMS[id]?.name.replace('[游戏原创扩展] ', '') ?? id}</div>
                      <div className="font-bold text-cyan-300">×{getItemCount(state, id)}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Six Sea Trials (5 Combat Styles Compatible) */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-2.5">
            <h3 className="text-sm font-bold text-cyan-200 flex items-center gap-1.5">
              <Swords className="w-4 h-4" /> 界海核心战斗试炼（五大流派全通关 · 战败自动安全撤回筹备港）
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {SEA_TRIALS.map((tr) => {
                const clears = sea.clearedTrials[tr.id] ?? 0;
                return (
                  <div key={tr.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-bold text-cyan-100">{tr.name}</span>
                        <span className="text-[10px] text-emerald-300">已通 {clears} 次</span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">{tr.description}</p>
                      <div className="mt-1 text-[10px] text-amber-300">
                        推荐战力 {formatCompactCn(tr.recommendedPower)} · 侵蚀风险 +{tr.erosionRisk} · 奖励 +{tr.rewards.voyageMarks} 印记
                      </div>
                    </div>
                    <button
                      data-testid={`v9-trial-${tr.id}`}
                      disabled={!sea.enteredAt}
                      onClick={() => onRunSeaTrial(tr.id)}
                      className="w-full rounded-md border border-cyan-500/40 bg-cyan-900/50 py-1.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-800/70 disabled:opacity-40"
                    >
                      发起试炼演武
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Exchange Shop (ZERO Top King / Emperor Weapons!) */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-amber-200">
                界海远航印记兑换殿（常规材料与护道功法 · 严禁售卖顶级仙王兵器/仙帝器）
              </h3>
              <span className="text-xs font-bold text-cyan-200">当前印记：{sea.voyageMarks}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {SEA_SHOP_ITEMS.map((sh) => {
                const bought = sea.purchasedShopCounts[sh.id] ?? 0;
                const maxed = Boolean(sh.maxPurchases && bought >= sh.maxPurchases);
                return (
                  <div key={sh.id} className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 flex flex-col justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-slate-100">{sh.name}</div>
                      <p className="mt-0.5 text-[11px] text-slate-400">{sh.description}</p>
                    </div>
                    <button
                      data-testid={`v9-shop-${sh.id}`}
                      disabled={!sea.enteredAt || maxed || sea.voyageMarks < sh.costMarks}
                      onClick={() => onBuyShopItem(sh.id)}
                      className="w-full rounded-md border border-amber-500/40 bg-amber-900/40 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-800/60 disabled:opacity-40"
                    >
                      {maxed ? '已兑换完毕' : `兑换（${sh.costMarks} 印记）`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: ROUTE CHART ==================== */}
      {activeTab === 'routeChart' && (
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-cyan-200">界海连通航路星图（11 节点无循环 DAG · 稳定锚点可零损耗快速往返）</h3>
              <p className="text-xs text-slate-400">
                当前位置：{SEA_ROUTE_NODES.find((n) => n.id === sea.currentRouteNodeId)?.name ?? sea.currentRouteNodeId} · 已记录坐标 {sea.boat.recordedCoords.length}/{SEA_ROUTE_NODES.length}
              </p>
            </div>
            <span className="text-xs text-cyan-300">
              渡舟航程 {sea.boat.voyageRange}/5 · 稳度 {sea.boat.stability}/{sea.boat.maxStability}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SEA_ROUTE_NODES.map((node) => {
              const rt = sea.routes[node.id];
              const stMeta = ROUTE_STATUS_META[rt?.status ?? 'unknown'];
              const isHere = sea.currentRouteNodeId === node.id;
              return (
                <div
                  key={node.id}
                  data-testid={`v9-route-card-${node.id}`}
                  className={`rounded-xl border p-3 space-y-2 ${
                    isHere
                      ? 'border-cyan-400/70 bg-cyan-950/35'
                      : 'border-slate-800 bg-slate-950/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs font-bold text-cyan-100">
                        {isHere && '★ '}{node.name}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {node.coordId} · 层级：{node.layer} · 需渡舟 ≥ {node.requiredBoatRange}阶 · 需境界 ≥ #{node.requiredRealmIndex}
                      </div>
                    </div>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] ${stMeta.cls}`}>
                      {stMeta.label}
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-300">{node.environmentLaw}</div>
                  <div className="text-[11px] text-slate-400">
                    航渡消耗：稳度 -{node.voyageStabilityCost} · 基础侵蚀 +{node.baseErosionGain} · 已探索 {rt?.exploredCount ?? 0} 次
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <button
                      data-testid={`v9-embark-${node.id}`}
                      disabled={!sea.enteredAt || !sea.boat.crafted}
                      onClick={() => onEmbarkVoyage(node.id, prep)}
                      className="rounded-md border border-cyan-500/50 bg-cyan-800/60 px-2.5 py-1 text-xs font-semibold text-white hover:bg-cyan-700 disabled:opacity-40"
                    >
                      启航航渡
                    </button>
                    {rt?.anchorStabilized && (
                      <button
                        data-testid={`v9-fasttravel-${node.id}`}
                        onClick={() => onFastTravelRoute(node.id)}
                        className="rounded-md border border-emerald-500/50 bg-emerald-900/50 px-2.5 py-1 text-xs font-semibold text-emerald-100 hover:bg-emerald-800/70"
                      >
                        稳定锚点快传（零损耗）
                      </button>
                    )}
                    {state.unlockedMaps.includes(node.mapId) && (
                      <>
                        <button
                          onClick={() => onTravelMap(node.mapId)}
                          className="rounded-md border border-slate-600 bg-slate-800/70 px-2 py-1 text-[11px] text-slate-200 hover:bg-slate-700"
                        >
                          <MapPin className="inline w-3 h-3 mr-0.5" />进入地图
                        </button>
                        <button
                          onClick={() => onOpenExplorationMap(node.mapId)}
                          className="rounded-md border border-indigo-500/40 bg-indigo-900/40 px-2 py-1 text-[11px] text-indigo-200 hover:bg-indigo-800/60"
                        >
                          探索解谜
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 3: WORLD FRAGMENTS ==================== */}
      {activeTab === 'fragments' && (
        <div className="space-y-3">
          <div className="rounded-lg border border-indigo-500/30 bg-indigo-950/30 px-3 py-2 text-xs text-indigo-100">
            原则二（独立局部世界法则）：六大破碎世界各有独立机制与解谜交互，严格仅在各自残界局部生效，绝不修改全局真实时间、离线收益或自动存档计时；已完成 {sea.fragmentState.completedFragments.length}/6 方残界。
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {WORLD_FRAGMENT_ANOMALIES.map((frag) => {
              const done = sea.fragmentState.completedFragments.includes(frag.id);
              const fs = sea.fragmentState;
              return (
                <div
                  key={frag.id}
                  data-testid={`v9-fragment-card-${frag.id}`}
                  className={`rounded-xl border p-3.5 space-y-2 ${
                    done ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-slate-700/80 bg-slate-900/70'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-cyan-100">{frag.name}</div>
                      <div className="text-[11px] text-amber-300">{frag.themeTitle}</div>
                    </div>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] ${done ? 'border-emerald-400/60 bg-emerald-900/50 text-emerald-200' : 'border-slate-700 bg-slate-800 text-slate-300'}`}>
                      {done ? '已勘明' : '待探索'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{frag.anomalyRuleSummary}</p>
                  <div className="text-[11px] text-cyan-300/90">隔离承诺：{frag.localScopeNote}</div>

                  {/* Per-fragment custom localized interactions */}
                  {frag.id === 'frag_time_loop' && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] text-slate-300">
                        当前局部映象：{fs.timeLoopEra} · 已勘 {fs.timeLoopVisitedEras.length}/3
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(['era_ancient', 'era_fracture', 'era_ruin'] as const).map((act, idx) => (
                          <button
                            key={act}
                            data-testid={`v9-frag-time-${act}`}
                            disabled={!sea.enteredAt}
                            onClick={() => onInteractFragment('frag_time_loop', act)}
                            className="rounded-md border border-cyan-500/40 bg-cyan-900/50 px-2.5 py-1 text-xs text-cyan-100 hover:bg-cyan-800 disabled:opacity-40"
                          >
                            {['切至古昔态', '切至崩裂态', '切至残墟态'][idx]}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {frag.id === 'frag_floating_isles' && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-300">已校准空间锚点：{fs.floatingAnchorsCalibrated}/3</span>
                      <button
                        data-testid="v9-frag-floating-calibrate"
                        disabled={!sea.enteredAt}
                        onClick={() => onInteractFragment('frag_floating_isles', 'calibrate_anchor')}
                        className="rounded-md border border-cyan-500/40 bg-cyan-900/50 px-3 py-1 text-xs font-semibold text-cyan-100 hover:bg-cyan-800 disabled:opacity-40"
                      >
                        校准浮陆空间锚点
                      </button>
                    </div>
                  )}

                  {frag.id === 'frag_withered_law' && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-300">
                        当前适配流派：{fs.witheredLawStyleAdapted ?? '未适配'}（当前激活：{state.combatBuild.activeStyleId}）
                      </span>
                      <button
                        data-testid="v9-frag-withered-adapt"
                        disabled={!sea.enteredAt}
                        onClick={() => onInteractFragment('frag_withered_law', 'adapt_style')}
                        className="rounded-md border border-amber-500/40 bg-amber-900/50 px-3 py-1 text-xs font-semibold text-amber-100 hover:bg-amber-800 disabled:opacity-40"
                      >
                        执行当前流派自洽适配
                      </button>
                    </div>
                  )}

                  {frag.id === 'frag_myriad_garden' && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-300">
                        当前生机态：{fs.myriadGardenPhase} · 已收 {fs.myriadGardenHarvestedPhases.length}/3（即时轮转）
                      </span>
                      <button
                        data-testid="v9-frag-garden-harvest"
                        disabled={!sea.enteredAt}
                        onClick={() => onInteractFragment('frag_myriad_garden', 'cycle_harvest')}
                        className="rounded-md border border-emerald-500/40 bg-emerald-900/50 px-3 py-1 text-xs font-semibold text-emerald-100 hover:bg-emerald-800 disabled:opacity-40"
                      >
                        即时催动并采收本态
                      </button>
                    </div>
                  )}

                  {frag.id === 'frag_mirror_ruins' && (
                    <div className="space-y-1.5 pt-1">
                      <div className="text-[11px] text-slate-300">
                        当前视角：{fs.mirrorRealmFlipped ? '镜面界（倒文）' : '实界（正序石锁）'} · 倒文线索：{fs.mirrorClueFound ? '已获' : '未获'} · 石锁：{fs.mirrorSealOpened ? '已开' : '封存'}
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          data-testid="v9-frag-mirror-flip"
                          disabled={!sea.enteredAt}
                          onClick={() => onInteractFragment('frag_mirror_ruins', 'flip_mirror')}
                          className="rounded-md border border-indigo-400/50 bg-indigo-900/50 px-2.5 py-1 text-xs text-indigo-100 hover:bg-indigo-800 disabled:opacity-40"
                        >
                          翻转表里视角
                        </button>
                        <button
                          data-testid="v9-frag-mirror-clue"
                          disabled={!sea.enteredAt}
                          onClick={() => onInteractFragment('frag_mirror_ruins', 'inspect_mirror_clue')}
                          className="rounded-md border border-cyan-400/50 bg-cyan-900/50 px-2.5 py-1 text-xs text-cyan-100 hover:bg-cyan-800 disabled:opacity-40"
                        >
                          镜面读倒文
                        </button>
                        <button
                          data-testid="v9-frag-mirror-open"
                          disabled={!sea.enteredAt}
                          onClick={() => onInteractFragment('frag_mirror_ruins', 'open_real_seal')}
                          className="rounded-md border border-emerald-400/50 bg-emerald-900/50 px-2.5 py-1 text-xs text-emerald-100 hover:bg-emerald-800 disabled:opacity-40"
                        >
                          实界启古禁
                        </button>
                      </div>
                    </div>
                  )}

                  {frag.id === 'frag_oblivion_battlefield' && (
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[11px] text-slate-300">已查历史战影：{fs.oblivionEchoesSurveyed}/3</span>
                      <button
                        data-testid="v9-frag-oblivion-survey"
                        disabled={!sea.enteredAt}
                        onClick={() => onInteractFragment('frag_oblivion_battlefield', 'survey_echo')}
                        className="rounded-md border border-rose-500/40 bg-rose-900/50 px-3 py-1 text-xs font-semibold text-rose-100 hover:bg-rose-800 disabled:opacity-40"
                      >
                        查勘一处历史战影
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 4: VOYAGE PREP & BOAT & OLD SYSTEMS ==================== */}
      {activeTab === 'voyagePrep' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Voyage Boat Facility */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-cyan-200 flex items-center gap-1.5">
                <Ship className="w-4 h-4" /> [游戏原创扩展] 界海渡舟（专属设施 · 不占装备栏）
              </h3>
              <span className="rounded-full border border-cyan-500/40 bg-cyan-950/60 px-2 py-0.5 text-[11px] text-cyan-200">
                Lv.{sea.boat.level}/5
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2">
                <div className="text-[10px] text-slate-400">渡舟稳度</div>
                <div className="font-bold text-cyan-200">{sea.boat.stability} / {sea.boat.maxStability}</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2">
                <div className="text-[10px] text-slate-400">可航层级</div>
                <div className="font-bold text-emerald-300">航程 {sea.boat.voyageRange}/5</div>
              </div>
              <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-2">
                <div className="text-[10px] text-slate-400">抗黑暗/空间适配</div>
                <div className="font-bold text-amber-200">{sea.boat.darkWard}% / {sea.boat.spatialAdapt}%</div>
              </div>
            </div>

            {nextBoatSpec ? (
              <div className="rounded-lg border border-cyan-500/30 bg-cyan-950/20 p-3 space-y-2 text-xs">
                <div className="font-bold text-cyan-100">
                  下一阶：{nextBoatSpec.title}（航程 {nextBoatSpec.voyageRange} · 稳度 {nextBoatSpec.maxStability}+）
                </div>
                <p className="text-[11px] text-slate-300">{nextBoatSpec.description}</p>
                <div className="flex flex-wrap gap-2 text-[11px]">
                  {nextBoatSpec.requiredItems.map((req) => {
                    const have = getItemCount(state, req.itemId);
                    return (
                      <span
                        key={req.itemId}
                        className={have >= req.count ? 'text-emerald-300' : 'text-rose-300'}
                      >
                        {ITEMS[req.itemId]?.name ?? req.itemId}: {have}/{req.count}
                      </span>
                    );
                  })}
                </div>
                <button
                  data-testid="v9-boat-upgrade-btn"
                  disabled={!sea.enteredAt}
                  onClick={onCraftOrUpgradeBoat}
                  className="w-full rounded-lg border border-cyan-400/60 bg-cyan-700/80 py-1.5 text-xs font-semibold text-white hover:bg-cyan-600 disabled:opacity-40"
                >
                  {sea.boat.crafted ? `升级至 ${nextBoatSpec.title}` : `建造 ${nextBoatSpec.title}`}
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/25 p-2.5 text-xs text-emerald-200">
                ✓ 界海渡舟已达五阶巅峰（望坝御风玄金舟），支持全界海远航与堤坝外围观测！
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              <button
                data-testid="v9-boat-repair-kit-btn"
                disabled={!sea.boat.crafted || sea.boat.stability >= sea.boat.maxStability}
                onClick={() => onRepairBoat('kit')}
                className="flex-1 rounded-lg border border-amber-500/40 bg-amber-900/40 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-800/60 disabled:opacity-40"
              >
                <Hammer className="inline w-3.5 h-3.5 mr-1" />
                套件修补（库存 {getItemCount(state, 'item_v9_boat_repair_kit')}）
              </button>
              <button
                data-testid="v9-boat-repair-copper-btn"
                disabled={!sea.boat.crafted || sea.boat.stability >= sea.boat.maxStability}
                onClick={() => onRepairBoat('harbor_copper')}
                className="flex-1 rounded-lg border border-slate-600 bg-slate-800/70 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
              >
                <RefreshCw className="inline w-3.5 h-3.5 mr-1" />
                筹备港灵钱修补
              </button>
            </div>

            {/* Prep Toggles */}
            <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-2 text-xs">
              <div className="font-semibold text-slate-200">默认启航补给配置</div>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prep.useVoyageRation}
                  onChange={(e) => setPrep((p) => ({ ...p, useVoyageRation: e.target.checked }))}
                />
                携带【界海定心灵鱼羹】（库存 {getItemCount(state, 'food_v9_voyage_ration')}，稳度损耗 -25%）
              </label>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prep.usePurifyPill}
                  onChange={(e) => setPrep((p) => ({ ...p, usePurifyPill: e.target.checked }))}
                />
                启航服【清明祛暗净心丹】（库存 {getItemCount(state, 'pill_v9_dark_purify_pill')}，侵蚀 -35%）
              </label>
              <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={prep.useArrayStabilize}
                  onChange={(e) => setPrep((p) => ({ ...p, useArrayStabilize: e.target.checked }))}
                />
                启用渡舟护阵稳定校准
              </label>
            </div>
          </div>

          {/* Principle 5: Old-System Revitalization Dashboard */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-emerald-200">
                原则五 · 旧系统全面反哺评估 ({oldSynergy.activeCount}/{oldSynergy.totalCategories})
              </h3>
              <span className="text-[11px] text-emerald-300">
                舟稳 +{oldSynergy.voyageStabilityBonus} · 暗抗 +{Math.round(oldSynergy.erosionResistBonusPct * 100)}% · 法则 +{Math.round(oldSynergy.anomalyPowerBonusPct * 100)}%
              </span>
            </div>
            <div className="space-y-2">
              {oldSynergy.details.map((d) => (
                <div
                  key={d.id}
                  className={`rounded-lg border p-2.5 text-xs ${
                    d.active
                      ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-100'
                      : 'border-slate-800 bg-slate-950/50 text-slate-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold">{d.active ? '✓ ' : '○ '}{d.label}</span>
                    <span className="text-[11px] opacity-85">{d.metricText}</span>
                  </div>
                  <div className="mt-0.5 text-[11px] opacity-85">{d.bonusText}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 5: DARK EROSION ==================== */}
      {activeTab === 'darkErosion' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
            <h3 className="text-sm font-bold text-rose-200 flex items-center gap-1.5">
              <Shield className="w-4 h-4" /> 黑暗侵蚀监测与七渠道可靠净化
            </h3>
            <div className="rounded-lg border border-rose-500/40 bg-rose-950/25 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-rose-100">
                  当前侵蚀：{sea.darkErosion} / 100（{erosionInfo.label}）
                </span>
                <span className="text-rose-200">
                  历史峰值：{sea.maxErosionExperienced} · 安全自动撤离：{sea.totalSafeRetreats} 次
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 via-amber-500 to-rose-600 transition-all"
                  style={{ width: `${Math.min(100, sea.darkErosion)}%` }}
                />
              </div>
              <p className="text-[11px] text-slate-300">{erosionInfo.summary}</p>
              <div className="grid grid-cols-5 gap-1 pt-1 text-[10px]">
                {Object.values(DARK_EROSION_TIERS).map((t) => (
                  <div
                    key={t.tier}
                    className={`rounded border px-1.5 py-1 text-center ${
                      erosionInfo.tier === t.tier
                        ? 'border-rose-400 bg-rose-900/60 text-white'
                        : 'border-slate-800 bg-slate-950/60 text-slate-400'
                    }`}
                  >
                    <div>{t.rangeLabel}</div>
                    <div className="truncate">{t.label}</div>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              {DARK_PURIFY_METHODS.map((pm) => (
                <div
                  key={pm.id}
                  className="rounded-lg border border-slate-800 bg-slate-950/60 p-2.5 flex items-center justify-between gap-2 text-xs"
                >
                  <div>
                    <div className="font-semibold text-cyan-100">
                      {pm.name}（-{pm.reduceAmount} 侵蚀）
                    </div>
                    <div className="text-[11px] text-slate-400">{pm.costSummary}</div>
                  </div>
                  <button
                    data-testid={`v9-purify-${pm.id}`}
                    disabled={sea.darkErosion <= 0}
                    onClick={() => onPurifyDarkErosion(pm.id)}
                    className="shrink-0 rounded-md border border-emerald-500/50 bg-emerald-900/50 px-2.5 py-1 text-xs font-semibold text-emerald-100 hover:bg-emerald-800 disabled:opacity-40"
                  >
                    执行净化
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 5-Stage Dark Erosion Defensive Research */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-indigo-200 flex items-center gap-1.5">
                <Flame className="w-4 h-4" /> 黑暗侵蚀防护研究 ({sea.darkResearchStage}/5 · 严禁黑暗帝力)
              </h3>
              <span className="text-xs text-cyan-300">
                总抗性 {Math.round(erosionResist.totalResistPct * 100)}%
              </span>
            </div>

            <div className="space-y-2">
              {DARK_EROSION_RESEARCH_STAGES.map((st) => {
                const done = sea.darkResearchStage >= st.stage;
                const isNext = sea.darkResearchStage + 1 === st.stage;
                return (
                  <div
                    key={st.id}
                    className={`rounded-lg border p-2.5 text-xs ${
                      done
                        ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-100'
                        : isNext
                          ? 'border-indigo-400/50 bg-indigo-950/30 text-indigo-100'
                          : 'border-slate-800 bg-slate-950/50 text-slate-400'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{done ? '✓ ' : ''}{st.title}</span>
                      <span className="text-[10px]">研究抗性 {Math.round(st.darkResistBonusPct * 100)}%</span>
                    </div>
                    <p className="mt-0.5 text-[11px] opacity-85">{st.summary}</p>
                    {isNext && (
                      <div className="mt-1.5 flex flex-wrap gap-2 text-[11px] text-amber-200">
                        <span>需侵蚀峰值 ≥ {st.requiredMinErosionExperienced}（当前 {sea.maxErosionExperienced}）</span>
                        {st.requiredItems.map((r) => (
                          <span key={r.itemId}>
                            {ITEMS[r.itemId]?.name ?? r.itemId}: {getItemCount(state, r.itemId)}/{r.count}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {nextResearchDef && (
              <button
                data-testid="v9-advance-dark-research-btn"
                disabled={!sea.enteredAt}
                onClick={onAdvanceDarkResearch}
                className="w-full rounded-lg border border-indigo-400/60 bg-indigo-800/70 py-2 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-40"
              >
                推进研究：{nextResearchDef.title}
              </button>
            )}
          </div>
        </div>
      )}

      {/* ==================== TAB 6: LAW ANOMALIES MATRIX ==================== */}
      {activeTab === 'lawAnomalies' && (
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
          <h3 className="text-sm font-bold text-cyan-200">六大破碎世界局部法则与五大战斗流派适配总览</h3>
          <div className="space-y-3">
            {WORLD_FRAGMENT_ANOMALIES.map((frag) => (
              <div key={frag.id} className="rounded-xl border border-slate-800 bg-slate-950/60 p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-cyan-100">{frag.name} — {frag.themeTitle}</span>
                  <span className="text-[11px] text-emerald-300">{frag.oldSystemSynergyHint}</span>
                </div>
                <div className="text-[11px] text-slate-300">{frag.localScopeNote}</div>
                <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5 text-[11px]">
                  {(
                    [
                      ['sword', '剑修'],
                      ['blade', '刀修'],
                      ['body', '体修'],
                      ['agility', '身法'],
                      ['five_elements', '五行'],
                    ] as const
                  ).map(([styleKey, styleLabel]) => (
                    <div
                      key={styleKey}
                      className={`rounded border p-1.5 ${
                        state.combatBuild.activeStyleId === styleKey
                          ? 'border-cyan-400/60 bg-cyan-950/40 text-cyan-100'
                          : 'border-slate-800 bg-slate-900/60 text-slate-300'
                      }`}
                    >
                      <div className="font-semibold">{styleLabel}</div>
                      <div className="text-[10px] opacity-85">{frag.styleAdaptationNotes[styleKey]}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ==================== TAB 7: GUIDING PALACES ==================== */}
      {activeTab === 'guidingPalaces' && (
        <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
          <div>
            <h3 className="text-sm font-bold text-amber-200">
              四大古代【接引古殿】修复网络（已修复 {sea.repairedPalaces.length}/4 · 非普通安全区，需先涤暗补阵）
            </h3>
            <p className="text-xs text-slate-400">
              复用原有【锻造】【法宝炼器】【仙丹炼制】与仙金材料修复青铜古殿，永久点亮跨海稳定锚点！
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {GUIDING_PALACES.map((pal) => {
              const repaired = sea.repairedPalaces.includes(pal.id);
              const skLv = state.skills[pal.requiredMinSkillLevel.skillId]?.level ?? 1;
              return (
                <div
                  key={pal.id}
                  data-testid={`v9-palace-card-${pal.id}`}
                  className={`rounded-xl border p-3.5 space-y-2 text-xs ${
                    repaired ? 'border-emerald-500/50 bg-emerald-950/20' : 'border-slate-800 bg-slate-950/60'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-amber-100">{pal.name}</div>
                      <div className="text-[10px] text-slate-400">
                        [{pal.storyTag}] · 初始状态：{pal.initialCondition}{pal.darkPurifyNeeded ? ' · 含暗雾需净心净化' : ''}
                      </div>
                    </div>
                    <span className={`rounded-full border px-2 py-0.5 text-[10px] ${repaired ? 'border-emerald-400/60 bg-emerald-900/50 text-emerald-200' : 'border-amber-500/40 bg-amber-950/40 text-amber-200'}`}>
                      {repaired ? '已修复亮灯' : '待修复'}
                    </span>
                  </div>
                  <p className="text-slate-300">{pal.summary}</p>
                  <div className="italic text-[11px] text-amber-200/80">{pal.historyRecord}</div>
                  <div className="text-[11px] text-slate-300 space-y-0.5">
                    <div>
                      技能要求：{pal.requiredMinSkillLevel.skillId} ≥ Lv.{pal.requiredMinSkillLevel.level}（当前 Lv.{skLv}）
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {pal.requiredItems.map((r) => {
                        const have = getItemCount(state, r.itemId);
                        return (
                          <span key={r.itemId} className={have >= r.count ? 'text-emerald-300' : 'text-rose-300'}>
                            {ITEMS[r.itemId]?.name ?? r.itemId}: {have}/{r.count}
                          </span>
                        );
                      })}
                    </div>
                    <div className="text-cyan-300">稳固航路：{pal.stabilizesRouteIds.join(' / ')}</div>
                  </div>
                  <button
                    data-testid={`v9-repair-palace-${pal.id}`}
                    disabled={!sea.enteredAt || repaired}
                    onClick={() => onRepairGuidingPalace(pal.id)}
                    className="w-full rounded-md border border-amber-400/60 bg-amber-800/60 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
                  >
                    {repaired ? '古殿锚点已永久点亮' : `修复古殿（+${pal.rewardMarks} 印记）`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 8: VOYAGER ARCHIVES ==================== */}
      {activeTab === 'voyagerArchives' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {SEA_VOYAGER_ARCHIVES.map((arch) => {
              const stage = sea.archiveStages[arch.id] ?? 0;
              return (
                <div key={arch.id} className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-3.5 space-y-2 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold text-cyan-100">{arch.title}</div>
                      <div className="text-[10px] text-amber-300">[{arch.storyTag}] · {arch.eraNote}</div>
                    </div>
                    <span className="text-[11px] text-emerald-300">{stage}/3</span>
                  </div>
                  <p className="text-slate-300">{arch.summary}</p>
                  <div className="text-[11px] text-rose-300/90">边界说明：{arch.canonBoundaryNote}</div>
                  <div className="space-y-1">
                    {arch.stages.map((st) => (
                      <div
                        key={st.stage}
                        className={`rounded border px-2 py-1 text-[11px] ${
                          stage >= st.stage
                            ? 'border-cyan-500/30 bg-cyan-950/30 text-cyan-100'
                            : 'border-slate-800 bg-slate-950/50 text-slate-500'
                        }`}
                      >
                        <span className="font-semibold">{st.stage}. {st.heading}：</span>
                        {stage >= st.stage ? st.recordText : '（待归档解锁）'}
                      </div>
                    ))}
                  </div>
                  <button
                    data-testid={`v9-archive-${arch.id}`}
                    disabled={!sea.enteredAt || stage >= 3}
                    onClick={() => onAdvanceArchive(arch.id)}
                    className="w-full rounded-md border border-cyan-500/40 bg-cyan-900/50 py-1.5 text-xs font-semibold text-cyan-100 hover:bg-cyan-800 disabled:opacity-40"
                  >
                    {stage >= 3 ? '三段古史已完整归档' : `归档下一卷残记 (${stage + 1}/3)`}
                  </button>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-2">
            <h4 className="text-xs font-bold text-slate-200">
              持久航渡事件记录（防刷新刷取 · 已触发 {sea.triggeredEventIds.length}/{SEA_VOYAGE_EVENTS.length}）
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
              {SEA_VOYAGE_EVENTS.map((ev) => {
                const seen = sea.triggeredEventIds.includes(ev.id);
                return (
                  <div
                    key={ev.id}
                    className={`rounded-lg border p-2 ${
                      seen ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-100' : 'border-slate-800 bg-slate-950/50 text-slate-500'
                    }`}
                  >
                    <div className="font-semibold">{seen ? '✓ ' : '○ '}{ev.title}</div>
                    <div className="text-[10px] opacity-80">{seen ? ev.grantsClueNote : `层域：${ev.layer}（航渡触发）`}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 9: DAM OVERLOOK & SEALED BOUNDARIES ==================== */}
      {activeTab === 'damOverlook' && (
        <div className="space-y-4">
          {/* Hard Seal Notice */}
          <div
            data-testid="v9-dam-seal-banner"
            className="rounded-xl border border-rose-500/50 bg-gradient-to-r from-rose-950/60 via-slate-950 to-indigo-950/60 p-4 space-y-1.5 text-xs"
          >
            <div className="font-bold text-rose-200 flex items-center gap-1.5">
              <Lock className="w-4 h-4" />
              第九卷最高封印边界：望见堤坝，但绝不可越过彼岸！
            </div>
            <p className="text-slate-300">
              堤坝彼岸（{String(sea.damFarSideSealed)}）、终极古地（{String(sea.ultimateAncientLandSealed)}）、上苍之上（{String(sea.aboveHeavensSealed)}）与尸骸仙帝真实身份（{String(sea.corpseEmperorIdentityLocked)}）在本卷 100% 严格保持封印。仅开放外围远眺、历史映照与禁忌风暴撤离推演。
            </p>
          </div>

          {/* 3 Strictly Non-Challengeable Sovereign Boundaries */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {Object.values(SEA_SOVEREIGN_BOUNDARIES).map((b) => {
              const observed = sea.observedBoundaries.includes(b.id);
              return (
                <div
                  key={b.id}
                  data-testid={`v9-boundary-card-${b.id}`}
                  className="rounded-xl border border-rose-500/35 bg-slate-900/75 p-3.5 flex flex-col justify-between gap-2.5 text-xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="rounded bg-rose-950/80 border border-rose-500/40 px-2 py-0.5 text-[10px] text-rose-200">
                        {b.badge}
                      </span>
                      {observed && <span className="text-[10px] text-emerald-300">已远观</span>}
                    </div>
                    <div className="font-bold text-rose-100">{b.sovereignLabel}</div>
                    <p className="text-[11px] text-slate-300">{b.canonBoundaryNote}</p>
                    <div className="text-[10px] text-amber-300">
                      严禁攻击 / 严禁挑战 / 无战斗面板 / 绝不掉落帝器
                    </div>
                  </div>
                  <button
                    data-testid={`v9-observe-boundary-${b.id}`}
                    onClick={() => onObserveBoundary(b.id)}
                    className="w-full rounded-md border border-rose-400/60 bg-rose-900/50 py-1.5 text-xs font-semibold text-rose-100 hover:bg-rose-800/70"
                  >
                    <Eye className="inline w-3.5 h-3.5 mr-1" />
                    远观历史映照（非战斗）
                  </button>
                </div>
              );
            })}
          </div>

          {/* 3-Stage Dam Frontier Forbidden Dark Law Storm */}
          <div className="rounded-xl border border-slate-700/80 bg-slate-900/70 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-amber-200">
                堤坝前沿 · 黑暗法则禁忌风暴外围观测 ({sea.damStormTelemetryStage}/3)
              </h3>
              <span className="text-xs text-cyan-300">
                后续篇章坐标：{sea.damFarSideCoordsFound ? '已封存归档（彼岸仍严封）' : '待完成三阶段观测'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
              {DAM_STORM_STAGES.map((st) => {
                const done = sea.damStormTelemetryStage >= st.stage;
                return (
                  <div
                    key={st.stage}
                    className={`rounded-lg border p-3 space-y-1 ${
                      done ? 'border-emerald-500/40 bg-emerald-950/20 text-emerald-100' : 'border-slate-800 bg-slate-950/60 text-slate-300'
                    }`}
                  >
                    <div className="font-bold">{done ? '✓ ' : ''}{st.stage}. {st.title}</div>
                    <p className="text-[11px] opacity-85">{st.summary}</p>
                    <div className="text-[10px] text-amber-300">
                      需渡舟 ≥ {st.requiredBoatLevel}阶 · 研究 ≥ {st.requiredResearchStage}阶 · 稳度 -{st.stabilityCost}
                    </div>
                  </div>
                );
              })}
            </div>

            <button
              data-testid="v9-dam-storm-btn"
              disabled={!sea.enteredAt || !nextStormDef}
              onClick={onRunDamStorm}
              className="w-full rounded-lg border border-amber-400/60 bg-amber-800/70 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-40"
            >
              {nextStormDef
                ? `执行第 ${nextStormDef.stage} 阶段外围观测：${nextStormDef.title}`
                : '三阶段外围风暴观测已全部圆满完成（严禁越过堤坝）'}
            </button>

            <div className="flex flex-wrap gap-2 text-[11px] text-slate-400">
              <span>提示：望见堤坝即标志着第九卷《界海·万界沉浮》圆满收官。</span>
              {state.unlockedMaps.includes('v9_dam_frontier_overlook') && (
                <button
                  onClick={() => onTravelMap('v9_dam_frontier_overlook')}
                  className="text-cyan-300 underline hover:text-cyan-200"
                >
                  前往 {VOLUME9_MAPS.v9_dam_frontier_overlook.name}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
