import React, { useState } from 'react';
import {
  Anchor,
  BookOpen,
  CheckCircle2,
  Compass,
  Eye,
  Flame,
  Landmark,
  Layers,
  Lock,
  MapPin,
  RefreshCw,
  ScrollText,
  Shield,
  Skull,
  Sparkles,
  Swords,
} from 'lucide-react';
import { ITEMS } from '../game/data/items';
import {
  ANCIENT_CORPSE_SITES,
  CORPSE_EMPEROR_REVEAL_STAGES,
  DAM_CROSSING_STEPS,
  DARK_LAND_ZONE_RULES,
  DARK_ORIGIN_BRANCHES,
  DARK_QUASI_EMPEROR_ARCHIVES,
  DEEP_GUIDING_PALACES,
  IMMORTAL_EMPEROR_HISTORICAL_ECHO,
  ULTIMATE_LAND_LAYERS,
  VOL10_CHAPTERS,
  VOL10_SHOP_ITEMS,
  VOL10_TRIALS,
  YUANSHI_ULTIMATE_STAGES,
} from '../game/data/ultimateAncientLandSystemsData';
import { VOLUME10_MAPS } from '../game/data/ultimateAncientLandWorldData';
import { formatCompactCn } from '../game/format';
import {
  DARK_PURIFY_METHODS,
  ensureSeaOfRealmsState,
  getDarkErosionResistance,
  getDarkErosionTierInfo,
} from '../game/systems/darkErosionSystem';
import { getItemCount } from '../game/systems/inventorySystem';
import {
  checkDamCrossingEligibility,
  ensureUltimateAncientLandState,
  evaluateUltimateAncientLandBonuses,
  getPostDamRealmCapabilities,
  getTotalDarkOriginLevel,
  getVolume10CompletionChecklist,
} from '../game/systems/ultimateAncientLandSystem';
import {
  DarkOriginBranchId,
  DarkPurifyMethod,
  GameState,
  Vol10StoryTag,
} from '../game/types';

type V10Tab =
  | 'damBeyond'
  | 'corpseBelt'
  | 'darkLand'
  | 'deepPalaces'
  | 'ultimateLand'
  | 'yuanshi'
  | 'darkOrigin'
  | 'emperorArchives'
  | 'aboveHeavens';

export interface UltimateAncientLandViewProps {
  state: GameState;
  onEnterPrelude: () => void;
  onExecuteDamStep: (prep: { useBoostItem: boolean }) => void;
  onTravelDamSide: (target: 'harbor' | 'dam_beyond') => void;
  onAdvanceChapter: () => void;
  onInvestigateCorpse: (siteId: string) => void;
  onExploreDarkZone: (zoneId: string, useArrayStabilize: boolean) => void;
  onPurifyDarkErosion: (method: DarkPurifyMethod) => void;
  onRepairDeepPalace: (palaceId: string) => void;
  onAdvanceUalLayer: () => void;
  onAdvanceYuanshiStage: () => void;
  onAdvanceDarkOrigin: (branchId: DarkOriginBranchId) => void;
  onAdvanceCorpseEmperorReveal: () => void;
  onTriggerEmperorEcho: (echoId: string) => void;
  onAdvanceQuasiArchive: (archiveId: string) => void;
  onObserveAboveHeavens: () => void;
  onRunTrial: (trialId: string) => void;
  onBuyShopItem: (shopItemId: string) => void;
  onTravelMap: (mapId: string) => void;
  onOpenExplorationMap: (mapId: string) => void;
}

const V10_TABS: { id: V10Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'damBeyond', label: '堤坝彼岸', icon: <Compass className="w-3.5 h-3.5" /> },
  { id: 'corpseBelt', label: '古代尸骸带', icon: <Skull className="w-3.5 h-3.5" /> },
  { id: 'darkLand', label: '黑暗之地', icon: <Flame className="w-3.5 h-3.5" /> },
  { id: 'deepPalaces', label: '接引古殿群', icon: <Landmark className="w-3.5 h-3.5" /> },
  { id: 'ultimateLand', label: '终极古地', icon: <Layers className="w-3.5 h-3.5" /> },
  { id: 'yuanshi', label: '原始真解', icon: <ScrollText className="w-3.5 h-3.5" /> },
  { id: 'darkOrigin', label: '黑暗本源研究', icon: <Shield className="w-3.5 h-3.5" /> },
  { id: 'emperorArchives', label: '帝级历史档案', icon: <BookOpen className="w-3.5 h-3.5" /> },
  { id: 'aboveHeavens', label: '上苍通道远眺', icon: <Eye className="w-3.5 h-3.5" /> },
];

const CORE_V10_MATERIALS = [
  'mat_v10_ultimate_gold',
  'mat_v10_seal_array_mat',
  'mat_v10_ancient_corpse_shard',
  'mat_v10_dark_origin_sample',
  'mat_v10_palace_core_shard',
  'mat_v10_time_law_shard',
  'mat_v10_origin_bone_shard',
  'mat_v10_emperor_rune_crystal',
];

const STORY_TAG_STYLES: Record<Vol10StoryTag, string> = {
  原著确认事件: 'bg-amber-950/70 text-amber-200 border-amber-700/50',
  游戏补充视角: 'bg-stone-800/90 text-stone-200 border-stone-600/60',
  游戏原创扩展: 'bg-zinc-900/90 text-zinc-300 border-zinc-700/70',
};

const DENSITY_BADGE_STYLES: Record<number, string> = {
  1: 'bg-stone-800 text-stone-300 border-stone-600/60',
  2: 'bg-amber-950/60 text-amber-200 border-amber-700/50',
  3: 'bg-orange-950/70 text-orange-200 border-orange-700/50',
  4: 'bg-rose-950/70 text-rose-200 border-rose-700/50',
  5: 'bg-red-950/80 text-red-200 border-red-800/60',
  6: 'bg-zinc-950 text-zinc-200 border-zinc-600/70',
};

export const UltimateAncientLandView: React.FC<UltimateAncientLandViewProps> = ({
  state,
  onEnterPrelude,
  onExecuteDamStep,
  onTravelDamSide,
  onAdvanceChapter,
  onInvestigateCorpse,
  onExploreDarkZone,
  onPurifyDarkErosion,
  onRepairDeepPalace,
  onAdvanceUalLayer,
  onAdvanceYuanshiStage,
  onAdvanceDarkOrigin,
  onAdvanceCorpseEmperorReveal,
  onTriggerEmperorEcho,
  onAdvanceQuasiArchive,
  onObserveAboveHeavens,
  onRunTrial,
  onBuyShopItem,
  onTravelMap,
  onOpenExplorationMap,
}) => {
  const [activeTab, setActiveTab] = useState<V10Tab>('damBeyond');
  const [useBoostItem, setUseBoostItem] = useState(true);
  const [useDarkArray, setUseDarkArray] = useState(true);

  const ual = ensureUltimateAncientLandState(state);
  const sea = ensureSeaOfRealmsState(state);
  const eligibility = checkDamCrossingEligibility(state);
  const caps = getPostDamRealmCapabilities(state);
  const bonuses = evaluateUltimateAncientLandBonuses(state);
  const checklist = getVolume10CompletionChecklist(state);
  const darkTotal = getTotalDarkOriginLevel(ual);
  const erosionInfo = getDarkErosionTierInfo(sea.darkErosion);
  const erosionResist = getDarkErosionResistance(state);

  const currentChapterDef =
    VOL10_CHAPTERS.find((c) => c.chapter === ual.currentChapter) ?? VOL10_CHAPTERS[0];
  const nextDamStep = DAM_CROSSING_STEPS.find((s) => s.step === ual.damCrossingStep + 1);
  const nextUalLayer = ULTIMATE_LAND_LAYERS.find((l) => l.layer === ual.ultimateLandLayer + 1);
  const nextYuanshi = YUANSHI_ULTIMATE_STAGES.find((s) => s.stage === ual.yuanshiUltimateStage + 1);
  const nextCorpseReveal = CORPSE_EMPEROR_REVEAL_STAGES.find(
    (s) => s.stage === ual.corpseEmperorRevealStage + 1
  );

  return (
    <div
      data-testid="ultimate-ancient-land-view"
      className="space-y-4 text-stone-200"
    >
      {/* Stark Low-Saturation Volume 10 Banner */}
      <div className="rounded-xl border border-stone-700/70 bg-gradient-to-br from-stone-950 via-zinc-950 to-slate-950 p-4 shadow-lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded border border-stone-600/80 bg-stone-900 px-2 py-0.5 text-[11px] font-medium text-stone-300">
                第十卷 · 独立 Mod 扩展 v10.0.0
              </span>
              <span className="rounded border border-amber-800/60 bg-amber-950/40 px-2 py-0.5 text-[11px] text-amber-200/90">
                堤坝彼岸 · 黑暗之地 · 终极古地
              </span>
              <span className="rounded border border-zinc-700 bg-zinc-900/90 px-2 py-0.5 text-[11px] text-zinc-400">
                上苍严封 · 帝尊真身永不可战
              </span>
            </div>
            <h2 className="mt-1.5 font-serif text-xl font-bold tracking-wide text-stone-100">
              堤坝彼岸 · 终极古地
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-stone-400">
              跨过界海古老堤坝，步入灰雾古骸带、黑暗之地、深层接引古殿群与苍白沉寂的终极古地。
              一切推进遵循敬畏古史、严守境界边界、旧系统反哺与零永久损坏安全原则。
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="rounded-lg border border-stone-800 bg-stone-900/70 px-3 py-2">
              <div className="text-[11px] text-stone-400">跨坝阶段</div>
              <div className="mt-0.5 font-semibold text-stone-100">
                {ual.damCrossingStep}/7 {ual.damBeyondAnchorStabilized ? '· 已稳固' : ''}
              </div>
            </div>
            <div className="rounded-lg border border-stone-800 bg-stone-900/70 px-3 py-2">
              <div className="text-[11px] text-stone-400">彼岸古印</div>
              <div className="mt-0.5 font-semibold text-amber-200">{formatCompactCn(ual.ancientSeals)}</div>
            </div>
            <div className="rounded-lg border border-stone-800 bg-stone-900/70 px-3 py-2">
              <div className="text-[11px] text-stone-400">黑暗侵蚀</div>
              <div className="mt-0.5 font-semibold text-stone-100">
                {sea.darkErosion}/100 · {erosionInfo.label}
              </div>
            </div>
            <div className="rounded-lg border border-stone-800 bg-stone-900/70 px-3 py-2">
              <div className="text-[11px] text-stone-400">十卷收束进度</div>
              <div className="mt-0.5 font-semibold text-emerald-300">
                {checklist.completedCount}/{checklist.totalCount}
              </div>
            </div>
          </div>
        </div>

        {/* Active Volume 10 Passive Bonus Strip */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-800/80 bg-stone-900/50 px-3 py-2 text-[11px] text-stone-300">
          <div className="flex flex-wrap items-center gap-3">
            <span>当前章节：第 {ual.currentChapter}/7 章 · {currentChapterDef.title}</span>
            <span>终极古地：第 {ual.ultimateLandLayer}/5 层</span>
            <span>深层古殿：{ual.repairedDeepPalaces.length}/4</span>
            <span>黑暗本源研究：{darkTotal}/18</span>
            <span>原始真解终极篇：{ual.yuanshiUltimateStage}/5</span>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-amber-200/90">
            <span>攻 +{(bonuses.atkPct * 100).toFixed(1)}%</span>
            <span>防 +{(bonuses.defPct * 100).toFixed(1)}%</span>
            <span>血 +{(bonuses.hpPct * 100).toFixed(1)}%</span>
            <span>修炼 +{(bonuses.cultivationPct * 100).toFixed(1)}%</span>
          </div>
        </div>

        {/* Material Strip */}
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {CORE_V10_MATERIALS.map((itemId) => (
            <span
              key={itemId}
              className="rounded border border-stone-800 bg-stone-950/80 px-2 py-0.5 text-[11px] text-stone-300"
            >
              {ITEMS[itemId]?.name ?? itemId}：
              <strong className="text-amber-200">{getItemCount(state, itemId)}</strong>
            </span>
          ))}
        </div>

        {ual.lastActionNote && (
          <div className="mt-2.5 rounded-lg border border-stone-700/70 bg-stone-900/80 px-3 py-1.5 text-xs text-stone-200">
            {ual.lastActionNote}
          </div>
        )}
      </div>

      {/* 9-Tab Navigation Bar */}
      <div className="flex flex-wrap gap-1.5 rounded-xl border border-stone-800 bg-stone-950/90 p-2">
        {V10_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              data-testid={`v10-tab-${tab.id}`}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
                isActive
                  ? 'border-amber-600/70 bg-stone-800 text-amber-100 shadow-sm'
                  : 'border-stone-800 bg-stone-900/50 text-stone-400 hover:border-stone-700 hover:text-stone-200'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: 堤坝彼岸 (Dam Crossing, Anchor Travel, 7-Dim Capabilities, Chapters, Trials, Shop) */}
      {activeTab === 'damBeyond' && (
        <div className="space-y-4">
          {/* Entry Eligibility & 7-Step Dam Crossing */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-serif text-base font-bold text-stone-100">
                  跨越界海堤坝 · 七步高危仪式
                </h3>
                <span className="rounded border border-stone-700 bg-stone-900 px-2 py-0.5 text-[11px] text-stone-300">
                  失败安全保护 · 0 唯一物损毁
                </span>
              </div>

              {!ual.enteredAt && (
                <div className="space-y-2 rounded-lg border border-stone-800 bg-stone-900/60 p-3">
                  <div className="text-xs font-medium text-stone-200">跨坝前置校验：</div>
                  <div className="space-y-1">
                    {eligibility.checks.map((ck) => (
                      <div key={ck.label} className="flex items-center justify-between text-xs">
                        <span className={ck.met ? 'text-emerald-300' : 'text-stone-400'}>
                          {ck.met ? '✓' : '○'} {ck.label}
                        </span>
                        <span className="text-stone-400">{ck.detail}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    data-testid="v10-enter-btn"
                    onClick={onEnterPrelude}
                    className="mt-2 w-full rounded-lg border border-amber-700/70 bg-amber-950/60 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-900/60 transition"
                  >
                    开启第十卷《堤坝彼岸·终极古地》跨坝筹备
                  </button>
                </div>
              )}

              {/* 7 Steps List */}
              <div className="space-y-1.5">
                {DAM_CROSSING_STEPS.map((st) => {
                  const done = ual.damCrossingStep >= st.step;
                  const isCurrent = ual.damCrossingStep + 1 === st.step;
                  return (
                    <div
                      key={st.id}
                      className={`rounded-lg border px-3 py-2 text-xs ${
                        done
                          ? 'border-emerald-900/70 bg-emerald-950/20 text-stone-300'
                          : isCurrent
                            ? 'border-amber-700/70 bg-stone-900 text-stone-100'
                            : 'border-stone-800/70 bg-stone-950/60 text-stone-500'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium">
                          {done ? '✓' : isCurrent ? '▶' : '·'} {st.title}
                        </span>
                        <span className="text-[11px] text-stone-400">
                          暗蚀 +{st.erosionPressure} · 稳度损耗 {st.stabilityWear}
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] text-stone-400">{st.summary}</p>
                    </div>
                  );
                })}
              </div>

              {nextDamStep && (() => {
                const boostItemName =
                  ITEMS[nextDamStep.optionalBoostItemId]?.name ?? nextDamStep.optionalBoostItemId;
                const boostCount = getItemCount(state, nextDamStep.optionalBoostItemId);
                return (
                  <div className="space-y-2 rounded-lg border border-stone-800 bg-stone-900/70 p-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-300">
                      <label className="flex items-center gap-1.5 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={useBoostItem}
                          onChange={(e) => setUseBoostItem(e.target.checked)}
                        />
                        <span>
                          携行本步辅助稳固物：【{boostItemName}】×1（消耗以提升准备度 +30 并降蚀）
                        </span>
                      </label>
                      <span
                        className={`text-[11px] font-num ${
                          boostCount > 0 ? 'text-emerald-300' : 'text-amber-300'
                        }`}
                      >
                        当前持有：{boostCount}
                      </span>
                    </div>
                    <button
                      type="button"
                      data-testid="v10-dam-step-btn"
                      onClick={() => onExecuteDamStep({ useBoostItem })}
                      className="w-full rounded-lg border border-amber-700/70 bg-amber-950/60 px-3 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-900/60 transition"
                    >
                      执行跨坝第 {nextDamStep.step}/7 步：{nextDamStep.title}
                    </button>
                  </div>
                );
              })()}

              {/* Stabilized Anchor Roundtrip */}
              <div className="rounded-lg border border-stone-800 bg-stone-900/60 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-stone-200 flex items-center gap-1.5">
                    <Anchor className="w-3.5 h-3.5 text-amber-300" />
                    双向稳定锚点（筹备港 ⇄ 堤坝彼岸营地）
                  </span>
                  <span className="text-[11px] text-stone-400">
                    往返次数：{ual.roundTripsCompleted} · 跨坝受阻撤回：{ual.damCrossingFailures}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="v10-travel-harbor-btn"
                    onClick={() => onTravelDamSide('harbor')}
                    disabled={!ual.damBeyondAnchorStabilized}
                    className="rounded-lg border border-stone-700 bg-stone-900 px-3 py-1.5 text-xs text-stone-200 hover:bg-stone-800 disabled:opacity-40"
                  >
                    <RefreshCw className="inline w-3 h-3 mr-1" />
                    快速返回界海筹备港
                  </button>
                  <button
                    type="button"
                    data-testid="v10-travel-dam-beyond-btn"
                    onClick={() => onTravelDamSide('dam_beyond')}
                    disabled={!ual.damBeyondAnchorStabilized}
                    className="rounded-lg border border-amber-800/70 bg-amber-950/40 px-3 py-1.5 text-xs text-amber-100 hover:bg-amber-900/40 disabled:opacity-40"
                  >
                    <MapPin className="inline w-3 h-3 mr-1" />
                    锚点直达堤坝彼岸营地
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: 7-Dim Post-Dam Capabilities & Chapters & 10-Milestone Checklist */}
            <div className="space-y-4">
              {/* 7-Dimensional Post-Dam Immortal King Capabilities */}
              <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-serif text-base font-bold text-stone-100">
                    堤坝后高阶境界适应力（七维仙王深化）
                  </h3>
                  <span className="rounded border border-stone-700 bg-stone-900 px-2 py-0.5 text-[11px] text-amber-200">
                    {caps.realmName}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="rounded border border-stone-800 bg-stone-900/60 p-2">
                    <div className="text-[11px] text-stone-400">堤坝法则承受</div>
                    <div className="font-semibold text-stone-100">{Math.round(caps.damLawBearingPct * 100)}%</div>
                  </div>
                  <div className="rounded border border-stone-800 bg-stone-900/60 p-2">
                    <div className="text-[11px] text-stone-400">终极黑暗抗性</div>
                    <div className="font-semibold text-stone-100">{Math.round(caps.ultimateDarkResistPct * 100)}%</div>
                  </div>
                  <div className="rounded border border-stone-800 bg-stone-900/60 p-2">
                    <div className="text-[11px] text-stone-400">帝级威压感知</div>
                    <div className="font-semibold text-stone-100">Lv.{caps.emperorAuraSenseLevel}/5</div>
                  </div>
                  <div className="rounded border border-stone-800 bg-stone-900/60 p-2">
                    <div className="text-[11px] text-stone-400">元神稳定度</div>
                    <div className="font-semibold text-stone-100">{caps.soulStabilityScore}/100</div>
                  </div>
                  <div className="rounded border border-stone-800 bg-stone-900/60 p-2">
                    <div className="text-[11px] text-stone-400">高阶岁月耐受</div>
                    <div className="font-semibold text-stone-100">{Math.round(caps.highTimeEndurancePct * 100)}%</div>
                  </div>
                  <div className="rounded border border-stone-800 bg-stone-900/60 p-2">
                    <div className="text-[11px] text-stone-400">原始骨文参悟</div>
                    <div className="font-semibold text-stone-100">{Math.round(caps.originBoneComprehensionPct * 100)}%</div>
                  </div>
                </div>
                <div className="rounded-lg border border-stone-800 bg-stone-900/50 px-3 py-2 text-[11px] text-stone-300">
                  <div>世界本源感知：{Math.round(caps.worldOriginPerceptionPct * 100)}%</div>
                  <div className="mt-1 text-amber-200/90">准仙帝前置认知：{caps.quasiEmperorClueStatus}</div>
                </div>
              </div>

              {/* Chapters & Checklist */}
              <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-serif text-base font-bold text-stone-100">
                    十卷七章脉络与收束清单
                  </h3>
                  <button
                    type="button"
                    data-testid="v10-advance-chapter-btn"
                    onClick={onAdvanceChapter}
                    className="rounded-lg border border-amber-700/70 bg-amber-950/50 px-3 py-1 text-xs font-medium text-amber-100 hover:bg-amber-900/50"
                  >
                    推进章节（当前 {ual.currentChapter}/7）
                  </button>
                </div>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1">
                  {VOL10_CHAPTERS.map((ch) => {
                    const done = ual.completedChapters.includes(ch.chapter);
                    const active = ual.currentChapter === ch.chapter;
                    return (
                      <div
                        key={ch.chapter}
                        className={`rounded border px-2.5 py-1.5 text-xs ${
                          done
                            ? 'border-emerald-900/60 bg-emerald-950/20 text-stone-300'
                            : active
                              ? 'border-amber-700/60 bg-stone-900 text-stone-100'
                              : 'border-stone-800/60 bg-stone-950/50 text-stone-500'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-medium">
                            第 {ch.chapter} 章 · {ch.title}
                          </span>
                          <span className={`rounded border px-1.5 py-0.5 text-[10px] ${STORY_TAG_STYLES[ch.storyTag]}`}>
                            {ch.storyTag}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-stone-400">{ch.summary}</div>
                      </div>
                    );
                  })}
                </div>

                <div className="border-t border-stone-800 pt-2 space-y-1">
                  <div className="text-xs font-semibold text-stone-200">
                    第十卷终局收束清单（{checklist.completedCount}/{checklist.totalCount}）
                  </div>
                  <div className="grid grid-cols-1 gap-1 max-h-44 overflow-y-auto pr-1">
                    {checklist.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded border border-stone-800/70 bg-stone-900/40 px-2.5 py-1 text-[11px]"
                      >
                        <span className={item.done ? 'text-emerald-300' : 'text-stone-400'}>
                          {item.done ? '✓' : '○'} {item.label}
                        </span>
                        <span className="text-stone-500">{item.detail}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* 6 Outer Trials & 8 Exchange Shop Items */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-stone-100 flex items-center gap-1.5">
                  <Swords className="w-4 h-4 text-amber-300" />
                  彼岸外围试炼（全五流派可通 · 战败安全撤退）
                </h3>
                <span className="text-[11px] text-stone-400">6 项外围试炼</span>
              </div>
              <div className="space-y-2">
                {VOL10_TRIALS.map((tr) => {
                  const clears = ual.clearedTrials[tr.id] ?? 0;
                  return (
                    <div
                      key={tr.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-stone-800 bg-stone-900/60 p-2.5 text-xs"
                    >
                      <div>
                        <div className="font-medium text-stone-100">
                          {tr.name}{' '}
                          <span className="text-[11px] text-stone-400">（已通关 {clears} 次）</span>
                        </div>
                        <div className="text-[11px] text-stone-400">
                          {tr.description} · 推荐战力 {formatCompactCn(tr.recommendedPower)}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid={`v10-trial-${tr.id}`}
                        onClick={() => onRunTrial(tr.id)}
                        className="shrink-0 rounded-lg border border-amber-700/70 bg-amber-950/50 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-900/50"
                      >
                        出战试炼
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-base font-bold text-stone-100">
                  彼岸印记兑换库（严禁出售仙帝器与完整王器）
                </h3>
                <span className="text-[11px] text-amber-200">
                  持有古印：{formatCompactCn(ual.ancientSeals)}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {VOL10_SHOP_ITEMS.map((sh) => {
                  const bought = ual.purchasedShopCounts[sh.id] ?? 0;
                  const limit = sh.maxPurchases ?? 0;
                  const maxed = limit > 0 && bought >= limit;
                  return (
                    <div
                      key={sh.id}
                      className="rounded-lg border border-stone-800 bg-stone-900/60 p-2.5 text-xs flex flex-col justify-between gap-2"
                    >
                      <div>
                        <div className="font-medium text-stone-100">{sh.name}</div>
                        <div className="mt-0.5 text-[11px] text-stone-400">{sh.description}</div>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-amber-200">
                          {sh.costSeals} 古印 · {limit > 0 ? `${bought}/${limit}` : `已换 ${bought}`}
                        </span>
                        <button
                          type="button"
                          data-testid={`v10-shop-${sh.id}`}
                          disabled={maxed}
                          onClick={() => onBuyShopItem(sh.id)}
                          className="rounded border border-stone-700 bg-stone-800 px-2.5 py-1 text-[11px] text-stone-100 hover:bg-stone-700 disabled:opacity-40"
                        >
                          {maxed ? '已换满' : '兑换'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: 古代尸骸带 (5 Sites — Unknown Identity Policy, 0 Complete King Weapons) */}
      {activeTab === 'corpseBelt' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-stone-100">
                堤坝彼岸 · 古代尸骸与兵器残骸带（{ual.investigatedCorpseSites.length}/5）
              </h3>
              <span className="rounded border border-stone-700 bg-stone-900 px-2 py-0.5 text-[11px] text-stone-300">
                古史考证原则：未证实一律记为「未知强者」· 0 完整仙王器掉落
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-400">
              堤坝背侧静默陈列着跨纪元陨落强者的坐化遗骸与断兵残片。调查遗迹可获得研究样本与阵纹碎片，绝不随意捏造原著角色死亡或直接掉落完整顶级王器。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ANCIENT_CORPSE_SITES.map((site) => {
              const done = ual.investigatedCorpseSites.includes(site.id);
              const mapDef = VOLUME10_MAPS[site.mapId];
              return (
                <div
                  key={site.id}
                  className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-stone-100">{site.name}</span>
                        <span className={`rounded border px-1.5 py-0.5 text-[10px] ${STORY_TAG_STYLES[site.storyTag]}`}>
                          {site.storyTag}
                        </span>
                      </div>
                      <div className="mt-0.5 text-[11px] text-stone-400">
                        所在区域：{mapDef?.name ?? site.mapId} · 身份判定：{site.recordedIdentityLabel}
                      </div>
                    </div>
                    {done && (
                      <span className="flex items-center gap-1 rounded border border-emerald-800/60 bg-emerald-950/40 px-2 py-0.5 text-[11px] text-emerald-300">
                        <CheckCircle2 className="w-3 h-3" /> 已勘查
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-300 leading-relaxed">{site.summary}</p>
                  <div className="rounded border border-stone-800/80 bg-stone-900/60 px-2.5 py-1.5 text-[11px] text-stone-400">
                    <div>可回收研究品：{ITEMS[site.rewardItemId]?.name ?? site.rewardItemId} ×{site.rewardItemCount}</div>
                    <div>掉落约束：绝不产出完整仙王器或仙帝兵器（仅残片研究价值）</div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      data-testid={`v10-corpse-${site.id}`}
                      disabled={done}
                      onClick={() => onInvestigateCorpse(site.id)}
                      className="flex-1 rounded-lg border border-amber-700/70 bg-amber-950/50 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-900/50 disabled:opacity-40"
                    >
                      {done ? '已完成古骸勘查' : '实地勘查并拓印遗痕'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onTravelMap(site.mapId)}
                      className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-300 hover:bg-stone-800"
                    >
                      前往地图
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: 黑暗之地 (6 Zone Rules, Anti-Farm Cap, 7-Channel Purification) */}
      {activeTab === 'darkLand' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-stone-800 bg-gradient-to-r from-stone-950 via-zinc-950 to-amber-950/20 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-base font-bold text-stone-100">
                  独立大域 · 黑暗之地（6 级梯度暗度法则）
                </h3>
                <p className="mt-0.5 text-xs text-stone-400">
                  黑暗之地绝非单一高侵蚀地图，而是由灰暗荒原至终极边缘的 6 阶独立法则带。每区设有防无限刷侵蚀上限，配合阵法稳固与 7 渠道净化安全推进。
                </p>
              </div>
              <div className="text-right text-xs">
                <div className="text-stone-300">
                  当前侵蚀：<strong className="text-amber-200">{sea.darkErosion}/100</strong>（{erosionInfo.label}）
                </div>
                <div className="text-[11px] text-stone-400">
                  综合抗性：{Math.round(erosionResist.totalResistPct * 100)}%（上限 78% · 临界自动安全撤离）
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-stone-800 bg-stone-900/60 px-3 py-2 text-xs">
              <label className="flex items-center gap-2 cursor-pointer text-stone-200">
                <input
                  type="checkbox"
                  checked={useDarkArray}
                  onChange={(e) => setUseDarkArray(e.target.checked)}
                />
                <span>勘测时同步布设【彼岸定锚阵盘 / 稳固阵法】（消耗阵材以大幅降蚀并稳固分域）</span>
              </label>
              <span className="text-[11px] text-stone-400">
                已稳固分域：{ual.stabilizedDarkZones.length}/6
              </span>
            </div>

            {/* 7-Channel Purification Quick Bar */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-stone-300">
                七渠道黑暗侵蚀净化（绝不单点卡关）：
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DARK_PURIFY_METHODS.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    data-testid={`v10-purify-${pm.id}`}
                    onClick={() => onPurifyDarkErosion(pm.id)}
                    className="rounded border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] text-stone-200 hover:border-amber-700 hover:bg-stone-800"
                    title={pm.costSummary}
                  >
                    {pm.name} (-{pm.reduceAmount})
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {DARK_LAND_ZONE_RULES.map((zone) => {
              const surveys = ual.darkLandZoneSurveys[zone.id] ?? 0;
              const stabilized = ual.stabilizedDarkZones.includes(zone.id);
              const capped = surveys >= zone.maxRewardedSurveysPerCycle;
              return (
                <div
                  key={zone.id}
                  className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-semibold text-sm text-stone-100">{zone.name}</div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                        <span className={`rounded border px-1.5 py-0.5 ${DENSITY_BADGE_STYLES[zone.darkDensityLevel]}`}>
                          暗度：{zone.darkDensityLabel}
                        </span>
                        <span className="text-stone-400">基础侵蚀 +{zone.baseErosionGain}</span>
                        {stabilized && (
                          <span className="rounded border border-emerald-800/60 bg-emerald-950/40 px-1.5 py-0.5 text-emerald-300">
                            阵法已稳固
                          </span>
                        )}
                      </div>
                    </div>
                    <span className="text-[11px] text-stone-400">
                      有效勘测 {surveys}/{zone.maxRewardedSurveysPerCycle}
                    </span>
                  </div>
                  <p className="text-xs text-stone-300">{zone.environmentRuleSummary}</p>
                  <div className="text-[11px] text-stone-400">
                    产出：{ITEMS[zone.rewardItemId]?.name ?? zone.rewardItemId} · 古印 +{zone.rewardSeals}
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      data-testid={`v10-darkzone-${zone.id}`}
                      disabled={capped}
                      onClick={() => onExploreDarkZone(zone.id, useDarkArray)}
                      className="flex-1 rounded-lg border border-amber-700/70 bg-amber-950/50 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-900/50 disabled:opacity-40"
                    >
                      {capped ? '已达防刷上限（勘测圆满）' : '展开黑暗分域勘测'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onTravelMap(zone.mapId)}
                      className="rounded-lg border border-stone-700 bg-stone-900 px-2.5 py-1.5 text-xs text-stone-300 hover:bg-stone-800"
                    >
                      前往地图
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 4: 接引古殿群 (4 Deep Guiding Palaces Ordered Repair) */}
      {activeTab === 'deepPalaces' && (
        <div className="space-y-3">
          <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-stone-100">
                深层接引古殿群（{ual.repairedDeepPalaces.length}/4 · 依序由外向内修复）
              </h3>
              <span className="rounded border border-emerald-800/60 bg-emerald-950/30 px-2 py-0.5 text-[11px] text-emerald-300">
                空间保护生效 · 绝不出现无法返回的致命传送
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-400">
              外围殿 → 中层殿 → 深层殿 → 古殿终点四重石殿逐次破解空间错位、时间异常、记忆干扰与暗雾污染，串联直抵终极古地的安全通道。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {DEEP_GUIDING_PALACES.map((pal, idx) => {
              const repaired = ual.repairedDeepPalaces.includes(pal.id);
              const prereqMet = !pal.prereqPalaceId || ual.repairedDeepPalaces.includes(pal.prereqPalaceId);
              return (
                <div
                  key={pal.id}
                  className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded border border-stone-700 bg-stone-900 px-1.5 py-0.5 text-[10px] text-amber-200">
                          第 {idx + 1} 重 · {pal.tierLabel}
                        </span>
                        <span className="font-semibold text-sm text-stone-100">{pal.name}</span>
                      </div>
                      <div className="mt-1 text-[11px] text-stone-400">
                        异象风险：{pal.hazardLabel}
                      </div>
                    </div>
                    {repaired && (
                      <span className="rounded border border-emerald-800/60 bg-emerald-950/40 px-2 py-0.5 text-[11px] text-emerald-300">
                        已修复
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-stone-300">{pal.hazardCounterNote}</p>
                  <div className="rounded border border-stone-800 bg-stone-900/60 p-2 text-[11px] text-stone-400 space-y-1">
                    <div>
                      所需材料：
                      {pal.requiredItems
                        .map((r) => `${ITEMS[r.itemId]?.name ?? r.itemId} ×${r.count}（有 ${getItemCount(state, r.itemId)}）`)
                        .join(' + ')}
                    </div>
                    <div>
                      技能要求：{pal.requiredSkill.skillId} Lv.{pal.requiredSkill.level} · 古印奖励 +{pal.rewardSeals}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid={`v10-dpal-${pal.id}`}
                    disabled={repaired || !prereqMet}
                    onClick={() => onRepairDeepPalace(pal.id)}
                    className="w-full rounded-lg border border-amber-700/70 bg-amber-950/50 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-900/50 disabled:opacity-40"
                  >
                    {repaired
                      ? '深层古殿已完全修复'
                      : !prereqMet
                        ? '需先修复前一重深层古殿'
                        : `修复第 ${idx + 1} 重古殿并稳固星标`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 5: 终极古地 (5 Layers — Layers 4 & 5 Strictly Non-Grinding!) */}
      {activeTab === 'ultimateLand' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-stone-700/80 bg-gradient-to-b from-stone-950 to-zinc-950 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-stone-100">
                终极古地 · 五层递进勘测（当前第 {ual.ultimateLandLayer}/5 层）
              </h3>
              <button
                type="button"
                data-testid="v10-advance-ual-layer-btn"
                disabled={!nextUalLayer}
                onClick={onAdvanceUalLayer}
                className="rounded-lg border border-amber-700/70 bg-amber-950/50 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-900/50 disabled:opacity-40"
              >
                {nextUalLayer ? `推进至第 ${nextUalLayer.layer} 层` : '已抵达第五层封存外沿'}
              </button>
            </div>
            <p className="text-xs text-stone-400">
              苍白沉寂的终极古地共分五层：前三层承载外围历练与古史碑林，第四层（终极黑暗屏障）与第五层（尸骸仙帝封存外沿与上苍远眺台）严禁布置普通挂机怪，纯以调查、解谜、研究与历史映照推进。
            </p>
          </div>

          <div className="space-y-2.5">
            {ULTIMATE_LAND_LAYERS.map((layer) => {
              const reached = ual.ultimateLandLayer >= layer.layer;
              const isNext = ual.ultimateLandLayer + 1 === layer.layer;
              return (
                <div
                  key={layer.id}
                  className={`rounded-xl border p-4 space-y-2 ${
                    reached
                      ? 'border-stone-700 bg-stone-900/60'
                      : isNext
                        ? 'border-amber-700/70 bg-stone-950'
                        : 'border-stone-800/70 bg-stone-950/60 opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-sm text-stone-100">{layer.name}</span>
                      <span className={`rounded border px-1.5 py-0.5 text-[10px] ${STORY_TAG_STYLES[layer.storyTag]}`}>
                        {layer.storyTag}
                      </span>
                      {!layer.ordinaryIdleGrindingAllowed && (
                        <span className="rounded border border-zinc-600 bg-zinc-900 px-1.5 py-0.5 text-[10px] text-zinc-200">
                          非普通挂机刷怪区 · 0 普通怪
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-stone-400">
                      {reached ? '✓ 已抵达' : `需古殿 ≥ ${layer.requiredPalacesMin} · 黑暗本源 ≥ ${layer.requiredDarkOriginTotalMin}`}
                    </span>
                  </div>
                  <p className="text-xs text-stone-300">{layer.summary}</p>
                  <p className="text-[11px] italic text-stone-400">「{layer.narrativeText}」</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onTravelMap(layer.mapId)}
                      className="rounded border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] text-stone-200 hover:bg-stone-800"
                    >
                      前往地图
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenExplorationMap(layer.mapId)}
                      className="rounded border border-stone-700 bg-stone-900 px-2.5 py-1 text-[11px] text-stone-200 hover:bg-stone-800"
                    >
                      打开古迹探索与解谜
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: 原始真解 (5-Stage Ultimate Clue Study — Strictly Passive, 0 Active Skills) */}
      {activeTab === 'yuanshi' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="font-serif text-base font-bold text-stone-100">
                  原始真解 · 终极篇线索研读（{ual.yuanshiUltimateStage}/5）
                </h3>
                <p className="mt-0.5 text-xs text-stone-400">
                  延续原有 `yuanshi_chain` 与 458 门天赋神通，本卷仅深化终极篇骨文被动感悟，绝不向技能栏塞入任何主动技能、绝不破坏 458 门永久纯被动边界。
                </p>
              </div>
              <button
                type="button"
                data-testid="v10-advance-yuanshi-btn"
                disabled={!nextYuanshi}
                onClick={onAdvanceYuanshiStage}
                className="rounded-lg border border-amber-700/70 bg-amber-950/50 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-900/50 disabled:opacity-40"
              >
                {nextYuanshi ? `研读第 ${nextYuanshi.stage} 阶段` : '五阶段线索已全部参透'}
              </button>
            </div>
            <div className="flex flex-wrap gap-2 text-[11px]">
              <span className="rounded border border-emerald-800/60 bg-emerald-950/30 px-2 py-0.5 text-emerald-300">
                458 门天赋神通：永久纯被动（0 装备位 · 0 冷却）
              </span>
              <span className="rounded border border-stone-700 bg-stone-900 px-2 py-0.5 text-stone-300">
                新增主动技能栏：0（addsActiveSkillToBar = false）
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {YUANSHI_ULTIMATE_STAGES.map((st) => {
              const done = ual.yuanshiUltimateStage >= st.stage;
              return (
                <div
                  key={st.id}
                  className={`rounded-xl border p-4 space-y-2 ${
                    done ? 'border-emerald-900/70 bg-emerald-950/15' : 'border-stone-800 bg-stone-950/80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm text-stone-100">{st.title}</span>
                    <span className="text-[11px] text-amber-200">
                      {done ? '✓ 已参透' : `被动感悟 +${Math.round(st.passiveComprehensionBonusPct * 100)}%`}
                    </span>
                  </div>
                  <p className="text-xs text-stone-300">{st.summary}</p>
                  <p className="text-[11px] italic text-stone-400">「{st.narrativeText}」</p>
                  <div className="text-[11px] text-stone-400">
                    研读材料：
                    {st.requiredItems
                      .map((r) => `${ITEMS[r.itemId]?.name ?? r.itemId} ×${r.count}（有 ${getItemCount(state, r.itemId)}）`)
                      .join(' + ')}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 7: 黑暗本源研究 (6 High-Tier Branches — Defense/Analysis ONLY, 0 Emperor Power) */}
      {activeTab === 'darkOrigin' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-stone-100">
                高阶黑暗本源研究（总级数 {darkTotal}/18）
              </h3>
              <span className="rounded border border-rose-800/60 bg-rose-950/30 px-2 py-0.5 text-[11px] text-rose-200">
                铁律：纯防护与溯源研究 · 绝不赋予仙帝级黑暗力量
              </span>
            </div>
            <p className="mt-1 text-xs text-stone-400">
              六大独立分支分别对应源质解析、法则剥离、侵蚀溯源、元神防护、帝纹观测与终极屏障修补。研究仅提升抗性与元神稳定度，严禁吸收黑血成帝。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {DARK_ORIGIN_BRANCHES.map((br) => {
              const lv = ual.darkOriginBranches[br.id] ?? 0;
              const maxed = lv >= br.maxLevel;
              const needCount = br.requiredItemCountPerLevel * (lv + 1);
              const haveCount = getItemCount(state, br.requiredItemId);
              return (
                <div
                  key={br.id}
                  className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm text-stone-100">{br.name}</span>
                      <span className="rounded border border-stone-700 bg-stone-900 px-2 py-0.5 text-[11px] text-amber-200">
                        Lv.{lv}/{br.maxLevel}
                      </span>
                    </div>
                    <p className="text-xs text-stone-300">{br.summary}</p>
                    <div className="text-[11px] text-stone-400">
                      每级：暗抗 +{Math.round(br.darkResistBonusPerLevel * 100)}% · 元神稳定 +{br.soulStabilityBonusPerLevel}
                    </div>
                    {!maxed && (
                      <div className="text-[11px] text-stone-400">
                        下级消耗：{ITEMS[br.requiredItemId]?.name ?? br.requiredItemId} ×{needCount}（有 {haveCount}）
                      </div>
                    )}
                  </div>
                  <button
                    type="button"
                    data-testid={`v10-darkorigin-${br.id}`}
                    disabled={maxed}
                    onClick={() => onAdvanceDarkOrigin(br.id)}
                    className="w-full rounded-lg border border-amber-700/70 bg-amber-950/50 px-3 py-1.5 text-xs font-medium text-amber-100 hover:bg-amber-900/50 disabled:opacity-40"
                  >
                    {maxed ? '本分支已满级' : `推演至 Lv.${lv + 1}`}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 8: 帝级历史档案 (6-Stage Corpse Emperor Reveal, 6 Non-Combat Echoes, 3 Locked Quasi Archives) */}
      {activeTab === 'emperorArchives' && (
        <div className="space-y-4">
          {/* Section A: 6-Stage Corpse Emperor Progressive Identity Reveal (NEVER Challengeable!) */}
          <div className="rounded-xl border border-stone-700/80 bg-stone-950/90 p-4 space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-serif text-base font-bold text-stone-100">
                    终极古史档案 · 黑暗源头六阶段渐进揭示（{ual.corpseEmperorRevealStage}/6）
                  </h3>
                  <span className="rounded border border-rose-800/70 bg-rose-950/50 px-2 py-0.5 text-[11px] text-rose-200 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> 尸骸仙帝真身永不可挑战 · 0 战斗按钮 · 0 帝兵掉落
                  </span>
                </div>
                <p className="mt-1 text-xs text-stone-400">
                  第 1–4 阶段严格遮罩名讳，直至第 5 阶段方确认「尸骸仙帝」身份，第 6 阶段完整还原黑血侵蚀与自斩元神的万古悲剧。每次推进均触发 Tier 6 帝级威压震慑，绝不提供任何攻击或刷怪面板。
                </p>
              </div>
              <button
                type="button"
                data-testid="v10-corpse-emperor-reveal-btn"
                disabled={!nextCorpseReveal}
                onClick={onAdvanceCorpseEmperorReveal}
                className="rounded-lg border border-amber-700/70 bg-amber-950/60 px-3 py-1.5 text-xs font-semibold text-amber-100 hover:bg-amber-900/60 disabled:opacity-40"
              >
                {nextCorpseReveal ? `考证揭示第 ${nextCorpseReveal.stage}/6 阶` : '六阶段古史档案已全数揭示'}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {CORPSE_EMPEROR_REVEAL_STAGES.map((st) => {
                const unlocked = ual.corpseEmperorRevealStage >= st.stage;
                return (
                  <div
                    key={st.id}
                    className={`rounded-lg border p-3 text-xs space-y-1 ${
                      unlocked
                        ? 'border-stone-700 bg-stone-900/70 text-stone-200'
                        : 'border-stone-800/70 bg-stone-950/60 text-stone-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-stone-100">
                        阶段 {st.stage} · {unlocked ? st.displayLabel : '？？？【尚未考证】'}
                      </span>
                      <span className="text-[10px] text-stone-400">
                        {st.identityRevealed && unlocked ? '身份已确认' : '名讳遮罩'}
                      </span>
                    </div>
                    <p className="text-[11px] leading-relaxed">
                      {unlocked ? st.narrativeText : st.summary}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section B: 6 IMMORTAL_EMPEROR_HISTORICAL_ECHO Events (Non-Combat!) */}
          <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-serif text-base font-bold text-stone-100 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-amber-300" />
                仙帝级历史映照事件（{ual.triggeredEmperorEchoIds.length}/6 · 纯观测非战斗）
              </h3>
              <span className="rounded border border-amber-800/60 bg-amber-950/40 px-2 py-0.5 text-[11px] text-amber-200">
                玩家绝不替代石昊原著终极之战
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {IMMORTAL_EMPEROR_HISTORICAL_ECHO.map((echo) => {
                const done = ual.triggeredEmperorEchoIds.includes(echo.id);
                return (
                  <div
                    key={echo.id}
                    className="rounded-lg border border-stone-800 bg-stone-900/60 p-3 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-stone-100">{echo.title}</div>
                        <span className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] ${STORY_TAG_STYLES[echo.storyTag]}`}>
                          {echo.storyTag}
                        </span>
                      </div>
                      {done && (
                        <span className="text-[11px] text-emerald-300">✓ 已观映照</span>
                      )}
                    </div>
                    <p className="text-[11px] text-stone-300 leading-relaxed">{echo.summary}</p>
                    <button
                      type="button"
                      data-testid={`v10-echo-${echo.id}`}
                      onClick={() => onTriggerEmperorEcho(echo.id)}
                      className="w-full rounded border border-stone-700 bg-stone-800 px-2.5 py-1.5 text-[11px] font-medium text-stone-100 hover:border-amber-700 hover:bg-stone-700"
                    >
                      {done ? '重温历史映照（触发威压观测）' : '观测历史映照（非战斗事件）'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section C: 3 Identity-Locked Dark Quasi-Emperor & Canon Character Archives */}
          <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-3">
            <h3 className="font-serif text-base font-bold text-stone-100">
              未知准仙帝级存在与原著人物保护档案
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
              {DARK_QUASI_EMPEROR_ARCHIVES.map((arch) => {
                const curStage = ual.quasiArchiveStages[arch.id] ?? 0;
                const maxStage = arch.stages.length;
                const maxed = curStage >= maxStage;
                const latestStage = curStage > 0 ? arch.stages[curStage - 1] : null;
                return (
                  <div
                    key={arch.id}
                    className="rounded-lg border border-stone-800 bg-stone-900/60 p-3 flex flex-col justify-between gap-2 text-xs"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-stone-100">{arch.maskedTitle}</span>
                        <span className="text-[11px] text-amber-200">
                          阶 {curStage}/{maxStage}
                        </span>
                      </div>
                      <div className="text-[11px] text-stone-400">
                        {arch.identityLocked ? '🔒 身份严格锁定 · 不直曝未证实名讳' : '古史保护档案'}
                      </div>
                      <p className="text-[11px] text-stone-300 leading-relaxed">
                        {latestStage ? `${latestStage.heading}：${latestStage.recordText}` : arch.summary}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid={`v10-qarch-${arch.id}`}
                      disabled={maxed}
                      onClick={() => onAdvanceQuasiArchive(arch.id)}
                      className="w-full rounded border border-stone-700 bg-stone-800 px-2.5 py-1 text-[11px] text-stone-100 hover:bg-stone-700 disabled:opacity-40"
                    >
                      {maxed ? '档案考证已满阶' : `推进考证（${curStage + 1}/${maxStage}）`}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: 上苍通道远眺 (Sealed Boundary Banner & Above Heavens Overlook) */}
      {activeTab === 'aboveHeavens' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-stone-700 bg-gradient-to-b from-slate-950 via-stone-950 to-zinc-950 p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded border border-zinc-600 bg-zinc-900 px-2 py-0.5 text-[11px] text-zinc-200 flex items-center gap-1">
                    <Lock className="w-3 h-3" /> 第十卷终极封印边界
                  </span>
                  <span className="rounded border border-amber-800/60 bg-amber-950/40 px-2 py-0.5 text-[11px] text-amber-200">
                    原著确认事件 · 上苍之上远眺
                  </span>
                </div>
                <h3 className="mt-2 font-serif text-lg font-bold text-stone-100">
                  上苍通道远眺台 · 下一纪元坐标封存
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-stone-300">
                  立于终极古地第五层外沿，可遥望苍穹裂隙背后那座超越诸天万界的【上苍之上】神秘通道。
                  本卷仅允许观测异象、铭记大道境界高度并安全封存坐标（`flag_v11_above_heavens_coords`），绝不提前开放上苍之上或强行展开仙帝决战。
                </p>
              </div>
              <button
                type="button"
                data-testid="v10-observe-above-heavens-btn"
                onClick={onObserveAboveHeavens}
                className="rounded-lg border border-amber-700/70 bg-amber-950/60 px-4 py-2 text-xs font-semibold text-amber-100 hover:bg-amber-900/60"
              >
                {ual.aboveHeavensCoordsFound
                  ? '重温上苍通道远眺（坐标已封存）'
                  : '远眺上苍通道并封存下一卷坐标'}
              </button>
            </div>

            {/* Hard Seal Status Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-3">
                <div className="text-[11px] text-stone-400">上苍之上通道</div>
                <div className="mt-1 font-semibold text-amber-200">
                  {ual.aboveHeavensSealed ? '🔒 严格封印（不可踏入）' : '异常'}
                </div>
              </div>
              <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-3">
                <div className="text-[11px] text-stone-400">尸骸仙帝本尊</div>
                <div className="mt-1 font-semibold text-rose-300">
                  {!ual.corpseEmperorTrueFormChallengeable ? '🔒 100% 不可挑战' : '异常'}
                </div>
              </div>
              <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-3">
                <div className="text-[11px] text-stone-400">终极古地核心深处</div>
                <div className="mt-1 font-semibold text-zinc-200">
                  {ual.ultimateCoreDeepSealed ? '🔒 严格封印（仅外沿观测）' : '异常'}
                </div>
              </div>
              <div className="rounded-lg border border-stone-800 bg-stone-900/70 p-3">
                <div className="text-[11px] text-stone-400">原著主线保护</div>
                <div className="mt-1 font-semibold text-emerald-300">
                  {!ual.playerReplacesShiHaoFinalBattle ? '✓ 绝不替代石昊终极之战' : '异常'}
                </div>
              </div>
            </div>

            {ual.aboveHeavensCoordsFound && (
              <div className="rounded-lg border border-emerald-900/70 bg-emerald-950/20 px-3 py-2 text-xs text-emerald-200">
                ✓ 已安全封存第十一卷前瞻坐标（`flag_v11_above_heavens_coords`）：{checklist.nextVolumeLabel}
              </div>
            )}

            {state.aboveHeavens?.enteredAt && (
              <div className="rounded-lg border border-[#C9A96E]/45 bg-[#191E28] px-3 py-2 text-xs text-[#E2C896]">
                提示：第十卷终极古地本卷档案保持严格封印状态；第十一卷独立外沿通道已在左侧导航「上苍之上」开启，可前往白玉锚界台推进封源主线。
              </div>
            )}
          </div>

          {/* Volume 10 Chronicle Log */}
          <div className="rounded-xl border border-stone-800 bg-stone-950/80 p-4 space-y-2">
            <h4 className="font-serif text-sm font-bold text-stone-200">
              第十卷 · 彼岸与终极古地纪事录（{ual.chronicleLogs.length} 条）
            </h4>
            {ual.chronicleLogs.length === 0 ? (
              <div className="text-xs text-stone-500">尚未记录堤坝彼岸纪事。</div>
            ) : (
              <div className="space-y-1 max-h-56 overflow-y-auto pr-1 text-xs">
                {ual.chronicleLogs.slice(0, 20).map((log) => (
                  <div
                    key={log.id}
                    className="rounded border border-stone-800/70 bg-stone-900/50 px-2.5 py-1.5 text-stone-300"
                  >
                    <span className="mr-2 rounded bg-stone-800 px-1.5 py-0.5 text-[10px] text-stone-400">
                      {log.tag}
                    </span>
                    {log.text}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
