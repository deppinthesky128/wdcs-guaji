import React, { useMemo, useState } from 'react';
import { ITEMS } from '../game/data/items';
import { MAPS, MONSTERS } from '../game/data/maps';
import {
  XI_ALL_ANOMALIES,
  XI_ALL_FACILITIES,
  XI_FIVE_CIVILIZATIONS,
  XI_M17_MAP_ID,
  XI_PROJECTION_BOSS_ID,
  VOLUME11_KEY_EVENTS,
  V11_CORRUPTION_CRITICAL_THRESHOLD,
  V11_CORRUPTION_RESIST_CAP,
  V11_FINAL_BOSS_ID,
  V11_HIDDEN_BOSS_ID,
  V11_PURIFY_METHODS,
  V11_REGION_PURIFICATIONS,
  V11_SAFE_HUB_MAP_ID,
  V11_SEAL_STAGES,
  V11_SHOP_ITEMS,
  V11_SOURCE_NODES,
  V11_SOURCE_REFINEMENT_PATHS,
} from '../game/data/aboveHeavensSystemsData';
import { formatCompactCn } from '../game/format';
import {
  canChallengeXiNamelessProjection,
  checkAboveHeavensEntryEligibility,
  ensureAboveHeavensState,
  evaluateAboveHeavensBonuses,
  getVolume11CompletionChecklist,
  getXiEndgamePrerequisiteStatuses,
} from '../game/systems/aboveHeavensSystem';
import { getItemCount } from '../game/systems/inventorySystem';
import {
  getV11CorruptionResistance,
  getV11CorruptionTierInfo,
} from '../game/systems/v11CorruptionSystem';
import { evaluateV11PowerReadiness } from '../game/systems/v11PowerAuditSystem';
import {
  GameState,
  V11PurifyMethodId,
  V11SourceRefinementId,
  XiAnomalyStrategy,
} from '../game/types';

type V11SubTab = 'overview' | 'purification' | 'refinement' | 'nodes' | 'seal' | 'shop';

interface AboveHeavensViewProps {
  state: GameState;
  onEnterAboveHeavens: () => void;
  onPurifyCorruption: (methodId: V11PurifyMethodId) => void;
  onPurifyRegion: (mapId: string) => void;
  onRefineSource: (pathId: V11SourceRefinementId) => void;
  onDiscoverNode: (nodeId: string) => void;
  onAdvanceSeal: () => void;
  onBuyShopItem: (shopItemId: string) => void;
  onTravelMap: (mapId: string) => void;
  onStartBossCombat: (mapId: string, monsterId: string) => void;
  onAdvanceXiAnomaly?: (
    anomalyId: string,
    action: 'observe' | 'identify' | 'investigate' | { strategy: XiAnomalyStrategy }
  ) => void;
  initialSubTab?: V11SubTab;
}

const NODE_CATEGORY_LABEL: Record<'origin_trace' | 'pioneer_relic' | 'gap_clue', string> = {
  origin_trace: '源雾古迹',
  pioneer_relic: '先驱遗碑',
  gap_clue: '无始隙坐标',
};

const READINESS_META: Record<
  'ready' | 'recommended' | 'warning' | 'hiddenChallenge',
  { label: string; colorClass: string }
> = {
  ready: { label: '战力充足', colorClass: 'text-[#67B996]' },
  recommended: { label: '可稳慎挑战', colorClass: 'text-[#E2C896]' },
  warning: { label: '低于警示线', colorClass: 'text-[#E07A68]' },
  hiddenChallenge: { label: '隐藏极限挑战', colorClass: 'text-[#D3A6D8]' },
};

export const AboveHeavensView: React.FC<AboveHeavensViewProps> = ({
  state,
  onEnterAboveHeavens,
  onPurifyCorruption,
  onPurifyRegion,
  onRefineSource,
  onDiscoverNode,
  onAdvanceSeal,
  onBuyShopItem,
  onTravelMap,
  onStartBossCombat,
  onAdvanceXiAnomaly,
  initialSubTab = 'overview',
}) => {
  const [subTab, setSubTab] = useState<V11SubTab>(initialSubTab);

  const eligibility = useMemo(() => checkAboveHeavensEntryEligibility(state), [state]);
  const ah = state.aboveHeavens ?? ensureAboveHeavensState(structuredClone(state));
  const entered = Boolean(state.aboveHeavens?.enteredAt);

  const corruption = ah.v11Corruption;
  const tier = getV11CorruptionTierInfo(corruption);
  const resist = getV11CorruptionResistance(state);
  const bonuses = useMemo(() => evaluateAboveHeavensBonuses(state), [state]);
  const checklist = useMemo(() => getVolume11CompletionChecklist(state), [state]);

  const finalBossReadiness = useMemo(
    () => evaluateV11PowerReadiness(state, { monsterId: V11_FINAL_BOSS_ID }),
    [state]
  );
  const hiddenBossReadiness = useMemo(
    () => evaluateV11PowerReadiness(state, { monsterId: V11_HIDDEN_BOSS_ID }),
    [state]
  );

  const purifiedCount = V11_REGION_PURIFICATIONS.filter(
    (r) => (ah.v11RegionPurification[r.mapId] ?? 0) >= 100
  ).length;
  const totalRefLv = V11_SOURCE_REFINEMENT_PATHS.reduce(
    (sum, p) => sum + (ah.v11SourceRefinement[p.id] ?? 0),
    0
  );
  const xiKeyEventsDone = ah.xiKeyEvents?.length ?? 0;
  const observedM17 = Boolean(ah.observedM17Peripheral);
  const ch5Prereqs = useMemo(() => getXiEndgamePrerequisiteStatuses(state), [state]);
  const projectionAuth = useMemo(() => canChallengeXiNamelessProjection(state), [state]);
  const coordsManifested = Boolean(ah.xiCoordinateManifestation);
  const isInSafeHub = state.currentMapId === V11_SAFE_HUB_MAP_ID;

  // Entry Gate View before Volume 11 is opened
  if (!entered) {
    return (
      <div className="space-y-6" data-testid="v11-entry-gate">
        <header className="space-y-2 border-b border-[#C9A96E]/20 pb-4">
          <div className="text-[11px] tracking-[0.2em] text-[#C9A96E] uppercase">
            VOLUME XI · 上苍之上外沿通道
          </div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3]">
            第十一卷 · 上苍之上·诡异源头
          </h1>
          <p className="text-xs text-[#A8A090] leading-relaxed max-w-2xl">
            超越终极古地外沿裂隙，踏足诸天之上的白玉锚界台。本卷在保留三十境仙王体系的基础上，引入独立「上苍侵蚀」机制、九域区域净化、五条源质淬炼、多阶段原创诡异首领与五重局部封源终章，严守原著至高源头与终极真身边界。
          </p>
        </header>

        <section className="p-5 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-4">
          <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
            开启上苍外沿通道前置条件
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs space-y-1">
              <div className="text-[#8E8677]">条件一 · 扩展包</div>
              <div className={eligibility.modEnabled ? 'text-[#67B996] font-semibold' : 'text-[#E07A68]'}>
                {eligibility.modEnabled ? '已启用《完美遮天》Mod' : '未启用《完美遮天》Mod'}
              </div>
            </div>

            <div className="p-3.5 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs space-y-1">
              <div className="text-[#8E8677]">条件二 · 境界位格</div>
              <div className={eligibility.realmOk ? 'text-[#67B996] font-semibold' : 'text-[#E07A68]'}>
                {eligibility.realmOk ? '已达仙王境及以上' : '需突破至仙王境（第 28 境）'}
              </div>
            </div>

            <div className="p-3.5 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs space-y-1">
              <div className="text-[#8E8677]">条件三 · 第十卷坐标交接</div>
              <div className={eligibility.coordsFlagOk ? 'text-[#67B996] font-semibold' : 'text-[#E07A68]'}>
                {eligibility.coordsFlagOk
                  ? '已封存上苍通道坐标'
                  : '需在第十卷终极古地封存上苍坐标'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E8E2D5]/8">
            <span className="text-xs text-[#A8A090]">
              {eligibility.eligible
                ? '前置条件全部圆满，可正式锚定【上苍·白玉锚界台】并开启第十一卷主线。'
                : eligibility.reason}
            </span>
            <button
              type="button"
              data-testid="v11-enter-btn"
              disabled={!eligibility.eligible}
              onClick={onEnterAboveHeavens}
              className="px-5 py-2.5 bg-[#C9A96E] hover:bg-[#D8BC87] disabled:opacity-40 text-[#111317] font-semibold text-xs rounded-xs cursor-pointer transition-colors"
            >
              启程踏入上苍·白玉锚界台
            </button>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-5" data-testid="v11-main-view">
      {/* Header + Quick Hub Return */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-[#C9A96E]/20 pb-4">
        <div>
          <div className="text-[11px] tracking-[0.2em] text-[#C9A96E] uppercase">
            VOLUME XI · 上苍之上·诡异源头
          </div>
          <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-0.5">
            白玉锚界台 · 封源中枢
          </h1>
          <p className="text-xs text-[#A8A090] mt-1 font-num">
            源质精华 {formatCompactCn(ah.v11SourceEssence)} · 九域净化 {purifiedCount}/9 · 源质淬炼 Lv.{totalRefLv}/50 · 局部封印 {ah.v11CompletedSealStages.length}/5
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {!isInSafeHub && (
            <button
              type="button"
              data-testid="v11-return-hub-btn"
              onClick={() => onTravelMap(V11_SAFE_HUB_MAP_ID)}
              className="px-3.5 py-2 text-xs font-semibold bg-[#191E28] hover:bg-[#232A38] border border-[#C9A96E]/45 text-[#E2C896] rounded-xs cursor-pointer"
            >
              返回白玉锚界台休整
            </button>
          )}
          <span className="text-xs text-[#8E8677] font-num">
            安全撤离记录：{ah.v11CorruptionSafeRetreats} 次
          </span>
        </div>
      </header>

      {/* Live V11 Corruption Status Bar */}
      <section
        data-testid="v11-corruption-bar"
        className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-2.5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold text-[#F5EFE3]">上苍侵蚀度</span>
            <span className={`font-num font-bold ${tier.colorClass}`}>
              {corruption.toFixed(1)} / 100 · {tier.label}
            </span>
            <span className="text-[#8E8677] font-num">
              抗蚀率 {(resist * 100).toFixed(1)}% / {(V11_CORRUPTION_RESIST_CAP * 100).toFixed(0)}% 上限
            </span>
            <span className="text-[#8E8677] font-num">
              破诡增伤 +{(bonuses.weirdDmgBonus * 100).toFixed(1)}%
            </span>
          </div>
          <span className="text-[11px] text-[#E07A68] font-num">
            临界线 {V11_CORRUPTION_CRITICAL_THRESHOLD}（达线自动无损撤回白玉锚界台）
          </span>
        </div>

        <div className="relative h-2.5 bg-[#0F1218] rounded-xs overflow-hidden">
          <div
            className="h-full transition-all duration-200"
            style={{
              width: `${Math.min(100, Math.max(0, corruption))}%`,
              backgroundColor:
                corruption >= 80
                  ? '#D45E4B'
                  : corruption >= 60
                    ? '#E07A68'
                    : corruption >= 40
                      ? '#E0A96D'
                      : corruption >= 20
                        ? '#C9A96E'
                        : '#67B996',
            }}
          />
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-[#F5EFE3]/80"
            style={{ left: `${V11_CORRUPTION_CRITICAL_THRESHOLD}%` }}
            title="80 临界安全撤离线"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#A8A090]">
          <span>{tier.summary}</span>
          <span className="font-num">
            当前位置：{MAPS[state.currentMapId]?.name ?? state.currentMapId}
            {isInSafeHub ? '（安全锚点 · 自然净蚀）' : ''}
          </span>
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <nav aria-label="第十一卷子模块" className="flex flex-wrap gap-2 border-b border-[#E8E2D5]/10 pb-3">
        {(
          [
            { id: 'overview', label: '净蚀与总览' },
            { id: 'purification', label: `九域净化 (${purifiedCount}/9)` },
            { id: 'refinement', label: `源质淬炼 (${totalRefLv}/50)` },
            { id: 'nodes', label: `源质节点 (${ah.v11DiscoveredSourceNodes.length}/9)` },
            { id: 'seal', label: `五重封源 (${ah.v11CompletedSealStages.length}/5)` },
            { id: 'shop', label: '源质兑换' },
          ] as { id: V11SubTab; label: string }[]
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={`v11-tab-${t.id}`}
            onClick={() => setSubTab(t.id)}
            className={`px-3.5 py-1.5 text-xs rounded-xs transition-colors cursor-pointer ${
              subTab === t.id
                ? 'bg-[#C9A96E] text-[#111317] font-semibold'
                : 'bg-[#151921] text-[#BDB5A5] hover:text-[#F5EFE3] border border-[#E8E2D5]/10'
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* SUBTAB 1: Overview & Purification Methods */}
      {subTab === 'overview' && (
        <div className="space-y-5">
          <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              上苍侵蚀净化法门
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {V11_PURIFY_METHODS.map((m) => {
                const needHubBlock = m.requireSafeHub && !isInSafeHub;
                const enoughEssence = ah.v11SourceEssence >= m.costEssence;
                const enoughItems = m.costItems.every(
                  (ci) => getItemCount(state, ci.itemId) >= ci.count
                );
                const canUse = corruption > 0 && !needHubBlock && enoughEssence && enoughItems;

                return (
                  <div
                    key={m.id}
                    className="p-4 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-sm text-[#F5EFE3]">{m.name}</span>
                        <span className="font-num text-xs text-[#67B996]">
                          -{m.reduceAmount >= 100 ? '清零' : m.reduceAmount}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#A8A090] leading-relaxed">{m.description}</p>
                      <div className="text-[11px] text-[#8E8677] font-num">
                        {m.requireSafeHub ? '需在白玉锚界台' : '任意区域可用'}
                        {m.costEssence > 0 ? ` · 源质 ${m.costEssence}` : ''}
                        {m.costItems.map((ci) => {
                          const have = getItemCount(state, ci.itemId);
                          const itemName = ITEMS[ci.itemId]?.name ?? ci.itemId;
                          return ` · ${itemName} ${have}/${ci.count}`;
                        })}
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`v11-purify-${m.id}`}
                      disabled={!canUse}
                      onClick={() => onPurifyCorruption(m.id)}
                      className="w-full py-2 text-xs font-semibold bg-[#202735] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] border border-[#C9A96E]/35 rounded-xs cursor-pointer transition-colors"
                    >
                      {corruption <= 0
                        ? '当前道心清明'
                        : needHubBlock
                          ? '需先返回白玉锚界台'
                          : '立即净化'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Checklist & Logs */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
              <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                第十一卷进度清单
              </h2>
              <div className="space-y-2 text-xs">
                {checklist.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 py-2 border-b border-[#E8E2D5]/6 last:border-b-0"
                  >
                    <span className={item.done ? 'text-[#67B996]' : 'text-[#D6CEBE]'}>
                      {item.done ? '✓ ' : '○ '}
                      {item.label}
                    </span>
                    <span className="font-num text-[11px] text-[#8E8677] shrink-0">
                      {item.detail}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
              <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                上苍近期纪事（{ah.logs.length}）
              </h2>
              {ah.logs.length === 0 ? (
                <div className="text-xs text-[#787266]">尚未产生上苍之上历练记录。</div>
              ) : (
                <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 text-xs">
                  {ah.logs.slice(0, 14).map((lg) => (
                    <div
                      key={lg.id}
                      className="p-2.5 bg-[#191E28] border border-[#E8E2D5]/6 rounded-xs text-[#D6CEBE] leading-relaxed"
                    >
                      {lg.message}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* SUBTAB 2: 9-Region Purification */}
      {subTab === 'purification' && (
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-4">
          <div>
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              上苍九域区域净化
            </h2>
            <p className="text-xs text-[#A8A090] mt-1">
              每次净化提升 25% 净化度，可逐步降低该域环境侵蚀系数 M（满 100% 降至 0.50x）并解锁下一重上苍险域。
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {V11_REGION_PURIFICATIONS.map((reg) => {
              const pct = ah.v11RegionPurification[reg.mapId] ?? 0;
              const unlocked = state.unlockedMaps.includes(reg.mapId);
              const matCount = getItemCount(state, reg.costItemId);
              const matName = ITEMS[reg.costItemId]?.name ?? reg.costItemId;
              const canPurify = unlocked && pct < 100 && matCount >= reg.costPerStep;

              return (
                <div
                  key={reg.mapId}
                  className="p-4 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-sm text-[#F5EFE3]">
                        {reg.order}. {reg.regionName}
                      </span>
                      <span
                        className={`font-num text-xs font-semibold ${
                          pct >= 100 ? 'text-[#67B996]' : unlocked ? 'text-[#E2C896]' : 'text-[#787266]'
                        }`}
                      >
                        {pct}%
                      </span>
                    </div>

                    <div className="h-1.5 bg-[#0F1218] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-[#67B996] transition-all"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>

                    <div className="text-[11px] text-[#A8A090] font-num">
                      基础侵蚀 {reg.baseRatePerMin}/分 · 消耗 {matName} {matCount}/{reg.costPerStep} · 奖励 +{reg.rewardEssencePerStep} 源质
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      data-testid={`v11-purify-region-${reg.mapId}`}
                      disabled={!canPurify}
                      onClick={() => onPurifyRegion(reg.mapId)}
                      className="flex-1 py-1.5 text-xs font-semibold bg-[#202735] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] border border-[#C9A96E]/35 rounded-xs cursor-pointer"
                    >
                      {pct >= 100 ? '已彻底净化' : !unlocked ? '区域未解锁' : '净化 +25%'}
                    </button>
                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => onTravelMap(reg.mapId)}
                        className="px-3 py-1.5 text-xs bg-[#151921] hover:bg-[#232A38] text-[#D6CEBE] border border-[#E8E2D5]/15 rounded-xs cursor-pointer"
                      >
                        前往
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SUBTAB 3: 5 Source Refinement Paths */}
      {subTab === 'refinement' && (
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-4">
          <div>
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              五重上苍源质淬炼（共 50 阶）
            </h2>
            <p className="text-xs text-[#A8A090] mt-1 font-num">
              当前总加成：攻 +{(bonuses.atkPct * 100).toFixed(1)}% · 防 +{(bonuses.defPct * 100).toFixed(1)}% · 气血 +{(bonuses.hpPct * 100).toFixed(1)}% · 抗蚀 +{(bonuses.v11CorruptionResist * 100).toFixed(1)}% · 破诡 +{(bonuses.weirdDmgBonus * 100).toFixed(1)}%
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {V11_SOURCE_REFINEMENT_PATHS.map((path) => {
              const lv = ah.v11SourceRefinement[path.id] ?? 0;
              const isMax = lv >= path.maxLevel;
              const itemCost = path.costPerLevel * (lv + 1);
              const essCost = path.costEssencePerLevel * (lv + 1);
              const haveItem = getItemCount(state, path.costItemId);
              const matName = ITEMS[path.costItemId]?.name ?? path.costItemId;
              const canUpgrade = !isMax && haveItem >= itemCost && ah.v11SourceEssence >= essCost;

              return (
                <div
                  key={path.id}
                  className="p-4 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="font-semibold text-sm text-[#F5EFE3]">{path.name}</span>
                        <span className="ml-2 text-[11px] text-[#C9A96E]">{path.subtitle}</span>
                      </div>
                      <span className="font-num text-xs text-[#67B996] font-semibold">
                        Lv.{lv} / {path.maxLevel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A8A090] leading-relaxed">{path.description}</p>
                    <div className="text-[11px] text-[#8E8677] font-num">
                      每级：攻 +{(path.atkPctPerLv * 100).toFixed(1)}% · 防 +{(path.defPctPerLv * 100).toFixed(1)}% · 血 +{(path.hpPctPerLv * 100).toFixed(1)}% · 抗蚀 +{(path.corruptionResistPerLv * 100).toFixed(1)}% · 破诡 +{(path.weirdDmgPctPerLv * 100).toFixed(1)}%
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E8E2D5]/8">
                    <span className="text-[11px] font-num text-[#BDB5A5]">
                      {isMax
                        ? '已达圆满'
                        : `消耗 ${matName} ${haveItem}/${itemCost} · 源质 ${essCost}`}
                    </span>
                    <button
                      type="button"
                      data-testid={`v11-refine-${path.id}`}
                      disabled={!canUpgrade}
                      onClick={() => onRefineSource(path.id)}
                      className="px-4 py-1.5 text-xs font-semibold bg-[#202735] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] border border-[#C9A96E]/35 rounded-xs cursor-pointer shrink-0"
                    >
                      {isMax ? '圆满' : '淬炼进阶'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* SUBTAB 4: 9 Source Nodes & Hidden Gap */}
      {subTab === 'nodes' && (
        <div className="space-y-5">
          {/* XI-M16 Challenge & XI-M17 Restricted Reference Banner */}
          <section className="p-4 bg-[#191E28] border border-[#C9A96E]/30 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-semibold text-[#E2C896]">
                {MAPS[XI_M17_MAP_ID]?.name ?? 'XI-M17 终极禁区外围'}对照与终局挑战（大事记 {xiKeyEventsDone}/{VOLUME11_KEY_EVENTS.length}）
              </div>
              <p className="text-[11px] text-[#A8A090]">
                极限首领【源隙古影】（5000T HP）位于【XI-M16 源质回响之地】；{MAPS[XI_M17_MAP_ID]?.name ?? XI_M17_MAP_ID} 仅作受限参照观测（{observedM17 ? '已记录外围观测' : '严禁战斗与采集'}）。
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {state.unlockedMaps.includes('xi_m16_source_echo_land') ? (
                <>
                  <button
                    type="button"
                    onClick={() => onTravelMap('xi_m16_source_echo_land')}
                    className="px-3.5 py-1.5 text-xs bg-[#202735] hover:bg-[#2B3447] text-[#E2C896] border border-[#C9A96E]/40 rounded-xs cursor-pointer"
                  >
                    前往源质回响之地
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartBossCombat('xi_m16_source_echo_land', V11_HIDDEN_BOSS_ID)}
                    className="px-3.5 py-1.5 text-xs bg-[#C9A96E] hover:bg-[#D8BC87] text-[#111317] font-semibold rounded-xs cursor-pointer"
                  >
                    挑战源隙古影
                  </button>
                </>
              ) : (
                <span className="text-xs font-num text-[#8E8677]">尚未解锁源质回响之地</span>
              )}
            </div>
          </section>

          <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
            <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
              九大上苍源质节点
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {V11_SOURCE_NODES.map((node) => {
                const done = ah.v11DiscoveredSourceNodes.includes(node.id);
                const mapUnlocked = state.unlockedMaps.includes(node.mapId);
                const regPct = ah.v11RegionPurification[node.mapId] ?? 0;
                const canDiscover =
                  !done && mapUnlocked && regPct >= node.requiredPurificationMin;
                const mapName = MAPS[node.mapId]?.name ?? node.mapId;
                const rewardItemName = ITEMS[node.rewardItemId]?.name ?? node.rewardItemId;

                return (
                  <div
                    key={node.id}
                    className="p-4 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="font-semibold text-sm text-[#F5EFE3]">{node.title}</span>
                        <span className="text-[11px] text-[#C9A96E]">
                          {NODE_CATEGORY_LABEL[node.category]}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#8E8677] font-num">
                        所在：{mapName} · 需求净化 ≥{node.requiredPurificationMin}%（当前 {regPct}%）
                      </div>
                      <p className="text-[11px] text-[#A8A090] leading-relaxed">{node.narrative}</p>
                      <div className="text-[11px] text-[#67B996] font-num">
                        奖励：源质 +{node.rewardEssence} · {rewardItemName} ×{node.rewardItemCount}
                      </div>
                    </div>

                    <button
                      type="button"
                      data-testid={`v11-node-${node.id}`}
                      disabled={!canDiscover}
                      onClick={() => onDiscoverNode(node.id)}
                      className="w-full py-1.5 text-xs font-semibold bg-[#202735] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] border border-[#C9A96E]/35 rounded-xs cursor-pointer"
                    >
                      {done ? '已勘察归档' : !mapUnlocked ? '需先解锁该区域' : regPct < node.requiredPurificationMin ? `净化度不足 (${regPct}%)` : '勘察源质节点'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-[#F5EFE3]">
                第一至四篇 · 诡异观测与万古遗藏（独立于离线侵蚀计时）
              </h2>
              <span className="text-[11px] text-[#8E8677]">
                外围设施：{XI_ALL_FACILITIES.filter((f) => (ah.xiFacilityRestorations?.[f.id]?.stage ?? 0) >= f.maxStage).length}/{XI_ALL_FACILITIES.length} · 藏品：{[
                  'flag_xi_relic_ac02_acquired',
                  'flag_xi_relic_dv03_acquired',
                  'flag_xi_relic_ac03_acquired',
                  'flag_xi_relic_tr01_acquired',
                  'flag_xi_relic_tr02_acquired',
                  'flag_xi_relic_dv05_acquired',
                  'flag_xi_relic_tr03_acquired',
                  'flag_xi_relic_dv06_acquired',
                  'flag_xi_relic_tr04_acquired',
                  'flag_xi_relic_dv07_acquired',
                  'flag_xi_relic_tr05_acquired',
                  'flag_xi_relic_dv08_acquired',
                  'flag_xi_relic_ac04_acquired',
                  'flag_xi_relic_tr06_acquired',
                  'flag_xi_relic_dv09_acquired',
                  'flag_xi_relic_ac05_acquired',
                  'flag_xi_relic_tr07_acquired',
                  'flag_xi_relic_tr08_acquired',
                  'flag_xi_relic_tr09_acquired',
                  'flag_xi_relic_dv10_acquired',
                  'flag_xi_relic_dv11_acquired',
                  'flag_xi_relic_dv12_acquired',
                  'flag_xi_relic_dv13_acquired',
                  'flag_xi_x04_completed',
                  'flag_xi_relic_ac06_acquired',
                  'flag_xi_relic_tr10_acquired',
                  'flag_xi_relic_tr11_acquired',
                  'flag_xi_relic_dv14_acquired',
                  'flag_xi_relic_dv15_acquired',
                  'flag_xi_x05_completed',
                ].filter((f) => state.lore.plotFlags.includes(f)).length}/30（均不卡主线）
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {XI_FIVE_CIVILIZATIONS.map((civ) => {
                const entry = ah.xiCivilizationProgress?.[civ.key];
                return (
                  <div
                    key={civ.id}
                    className="p-3 bg-[#161B24] border border-[#C9A96E]/20 rounded-xs space-y-1 text-xs"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#E2C896]">{civ.name}</span>
                      <span className="text-[10px] text-[#67B996] font-num">
                        {entry?.indexUnlocked ? `已建档 · 研究点 ${entry.researchPoints}` : '待天城勘测建档'}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A8A090]">{civ.focus}</p>
                    <div className="text-[10px] text-[#787266]">
                      独立并行 · 非互斥 · 不强制全复原
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {XI_ALL_ANOMALIES.map((anom) => {
                const rec = ah.xiAnomalyRecords?.[anom.id];
                const mapUnlocked = state.unlockedMaps.includes(anom.mapId);
                const typeLabelMap = {
                  environment: '环境异常',
                  spatial: '空间异常',
                  historical: '历史异常',
                  biological: '生物异常',
                  causal: '因果异常',
                  sealing: '封存异常',
                } as const;
                return (
                  <div
                    key={anom.id}
                    className="p-3.5 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs space-y-2 text-xs"
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-[#F5EFE3]">{anom.title}</span>
                      <span className="text-[11px] text-[#C9A96E]">
                        {typeLabelMap[anom.anomalyType]} · 阶层 {rec?.tierReached ?? 0}/3
                      </span>
                    </div>
                    <p className="text-[11px] text-[#A8A090] leading-relaxed">
                      {(rec?.tierReached ?? 0) >= 3
                        ? anom.investigationSummary
                        : (rec?.tierReached ?? 0) >= 2
                          ? anom.identificationSummary
                          : anom.observationSummary}
                    </p>
                    {rec?.handlingStrategy && (
                      <div className="text-[11px] text-[#67B996]">
                        已执行处置：{rec.handlingStrategy}（原始历史证据不变）
                      </div>
                    )}
                    {onAdvanceXiAnomaly && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          disabled={!mapUnlocked}
                          onClick={() => onAdvanceXiAnomaly(anom.id, 'observe')}
                          className="px-2 py-1 text-[11px] bg-[#202735] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] rounded-xs cursor-pointer"
                        >
                          观察
                        </button>
                        <button
                          type="button"
                          disabled={!mapUnlocked}
                          onClick={() => onAdvanceXiAnomaly(anom.id, 'identify')}
                          className="px-2 py-1 text-[11px] bg-[#202735] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] rounded-xs cursor-pointer"
                        >
                          识别
                        </button>
                        <button
                          type="button"
                          disabled={!mapUnlocked}
                          onClick={() => onAdvanceXiAnomaly(anom.id, 'investigate')}
                          className="px-2 py-1 text-[11px] bg-[#202735] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] rounded-xs cursor-pointer"
                        >
                          调查
                        </button>
                        {(['purify', 'seal', 'suppress', 'study', 'bypass'] as XiAnomalyStrategy[]).map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={!mapUnlocked}
                            onClick={() => onAdvanceXiAnomaly(anom.id, { strategy: st })}
                            className="px-2 py-1 text-[11px] bg-[#161B24] hover:bg-[#4C9A7A] hover:text-[#0D1114] disabled:opacity-40 text-[#BDB5A5] border border-[#E8E2D5]/10 rounded-xs cursor-pointer"
                          >
                            {st === 'purify' ? '净化' : st === 'seal' ? '封存' : st === 'suppress' ? '压制' : st === 'study' ? '研究' : '绕行'}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Fifth Chapter CH5-01..CH5-08: Four Independent Endgame Prerequisites & Projection Auth */}
          <section className="p-5 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                第五篇《源头的回响》· 四项独立终局前置与高原坐标测绘
              </h2>
              <span className="text-[11px] font-num text-[#67B996]">
                {ch5Prereqs.filter((p) => p.satisfied).length} / 4 项独立前置已齐备
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs">
              {ch5Prereqs.map((item) => (
                <div
                  key={item.semanticKey}
                  className={`p-3 rounded-xs border space-y-1 ${
                    item.satisfied
                      ? 'bg-[#151C1A] border-[#4C9A7A]/40'
                      : 'bg-[#191E28] border-[#E8E2D5]/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-[#F5EFE3]">{item.label}</span>
                    <span className={item.satisfied ? 'text-[#67B996] text-[11px]' : 'text-[#8E8677] text-[11px]'}>
                      {item.satisfied ? '已达成' : '待完成'}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#A8A090]">
                    阶段：{item.producingStage} · 标志：{item.sourcePlotFlag}
                  </div>
                </div>
              ))}
            </div>
            <div className="p-3.5 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 text-xs">
                <div className="font-semibold text-[#F5EFE3]">
                  独立终局挑战 · 【高原始祖·无名投影】（非始祖本体 · 单次受击上限 3.5% MaxHP）
                </div>
                <p className="text-[11px] text-[#A8A090]">
                  {coordsManifested
                    ? '已封存【result_xi_e16_weird_plateau_coordinates】：诡异高原坐标已显现（严守不进入高原，不解除既有封印）。'
                    : projectionAuth.ok
                      ? '四项终局前置及 Ch5-07 均已就绪，可由玩家在线手动发起无名投影挑战（战败不回滚前置）。'
                      : projectionAuth.reason}
                </p>
              </div>
              <button
                type="button"
                data-testid="v11-challenge-nameless-projection-btn"
                disabled={!projectionAuth.ok}
                onClick={() => onStartBossCombat('xi_m16_source_echo_land', XI_PROJECTION_BOSS_ID)}
                className="px-4 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:opacity-40 text-[#111317] rounded-xs cursor-pointer shrink-0"
              >
                {coordsManifested
                  ? '高原坐标已归档'
                  : state.defeatedBosses.includes(XI_PROJECTION_BOSS_ID)
                    ? '投影已击退'
                    : projectionAuth.ok
                      ? '迎战高原始祖·无名投影'
                      : '未满足投影挑战授权'}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 5: 5-Stage Local Seal & Boss Readiness */}
      {subTab === 'seal' && (
        <div className="space-y-5">
          {/* Canon Boundary Declaration */}
          <section className="p-4 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-serif-title text-sm font-bold text-[#E2C896]">
                原著红线守护 · 局部封源誓约
              </span>
              <span className="text-xs text-[#67B996] font-semibold">
                {ah.canonUltimateTrueBodiesUntouched
                  ? '原著至高源头与终极真身完好无扰'
                  : '状态异常'}
              </span>
            </div>
            <p className="text-xs text-[#A8A090] leading-relaxed">
              第十一卷终局仅针对外溢至苍穹外沿的原创首领【源头映照之灵】实施五重局部封印，绝不提前挑战、击杀或改写原著至高源头与终极真身。
            </p>
          </section>

          {/* Read-Only Boss Power Readiness Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {[
              {
                bossId: V11_FINAL_BOSS_ID,
                mapId: 'xi_m16_source_echo_land',
                report: finalBossReadiness,
                tag: '主线终局首领 · 4 阶段 · 1000T HP',
              },
              {
                bossId: V11_HIDDEN_BOSS_ID,
                mapId: 'xi_m16_source_echo_land',
                report: hiddenBossReadiness,
                tag: '独立隐藏极限挑战 · 4 阶段 · 5000T HP',
              },
            ].map((entry) => {
              const meta = READINESS_META[entry.report.status];
              const defeated = state.defeatedBosses.includes(entry.bossId);
              const unlocked = state.unlockedMaps.includes(entry.mapId);
              return (
                <div
                  key={entry.bossId}
                  className="p-4 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs space-y-2.5"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <div className="font-serif-title text-base font-bold text-[#F5EFE3]">
                        {entry.report.targetLabel}
                      </div>
                      <div className="text-[11px] text-[#8E8677]">{entry.tag}</div>
                    </div>
                    <span className={`text-xs font-semibold ${meta.colorClass}`}>
                      {defeated ? '已击败 · ' : ''}
                      {meta.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px] font-num bg-[#141821] p-2.5 rounded-xs">
                    <div>
                      <div className="text-[#8E8677]">当前战力</div>
                      <div className="text-[#F5EFE3] font-semibold">
                        {formatCompactCn(entry.report.playerCombatPower)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8E8677]">推荐战力</div>
                      <div className="text-[#E2C896] font-semibold">
                        {formatCompactCn(entry.report.recommendedPower)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[#8E8677]">抗蚀 / 淬炼</div>
                      <div className="text-[#67B996] font-semibold">
                        {entry.report.corruptionResistPct}% · Lv.{entry.report.refinementTotalLv}
                      </div>
                    </div>
                  </div>

                  <p className="text-[11px] text-[#BDB5A5] leading-relaxed">
                    {entry.report.advice}
                  </p>

                  <div className="flex justify-end">
                    <button
                      type="button"
                      disabled={!unlocked}
                      onClick={() => onStartBossCombat(entry.mapId, entry.bossId)}
                      className="px-4 py-1.5 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:opacity-40 text-[#111317] rounded-xs cursor-pointer"
                    >
                      {unlocked ? '前往迎战首领' : '区域尚未解锁'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 5 Local Seal Stages */}
          <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
                五重局部封源大阵（{ah.v11CompletedSealStages.length} / 5）
              </h2>
              <button
                type="button"
                data-testid="v11-advance-seal-btn"
                disabled={ah.v11CompletedSealStages.length >= 5}
                onClick={onAdvanceSeal}
                className="px-4 py-2 text-xs font-semibold bg-[#C9A96E] hover:bg-[#D8BC87] disabled:opacity-40 text-[#111317] rounded-xs cursor-pointer"
              >
                {ah.v11CompletedSealStages.length >= 5
                  ? '五重局部封印已圆满'
                  : `推进第 ${ah.v11CompletedSealStages.length + 1} 重局部封印`}
              </button>
            </div>

            <div className="space-y-2.5">
              {V11_SEAL_STAGES.map((st) => {
                const done = ah.v11CompletedSealStages.includes(st.stage);
                const reqBossName = st.requiredDefeatedBossId
                  ? MONSTERS[st.requiredDefeatedBossId]?.name ?? st.requiredDefeatedBossId
                  : null;
                const bossDefeated =
                  !st.requiredDefeatedBossId ||
                  state.defeatedBosses.includes(st.requiredDefeatedBossId);

                return (
                  <div
                    key={st.stage}
                    className={`p-3.5 rounded-xs border space-y-1 ${
                      done
                        ? 'bg-[#17211D] border-[#4C9A7A]/35'
                        : 'bg-[#191E28] border-[#E8E2D5]/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[#F5EFE3]">
                        {done ? '✓ ' : ''}
                        {st.title}
                      </span>
                      <span className="text-[11px] font-num text-[#8E8677]">
                        奖励源质 +{st.rewardEssence}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#C9A96E]">{st.subtitle}</div>
                    <div className="text-[11px] text-[#A8A090] font-num">
                      要求：净化区域 {purifiedCount}/{st.requiredPurifiedRegionsMin} · 源质节点{' '}
                      {ah.v11DiscoveredSourceNodes.length}/{st.requiredNodesMin}
                      {reqBossName ? ` · 击退【${reqBossName}】(${bossDefeated ? '已达成' : '未达成'})` : ''}
                      {' · 消耗 '}
                      {st.costItems
                        .map(
                          (ci) =>
                            `${ITEMS[ci.itemId]?.name ?? ci.itemId} ${getItemCount(state, ci.itemId)}/${ci.count}`
                        )
                        .join('、')}
                    </div>
                    {done && (
                      <p className="text-[11px] text-[#7EC8A7] pt-1 leading-relaxed">
                        {st.narrative}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SUBTAB 6: Source Essence Exchange Shop */}
      {subTab === 'shop' && (
        <section className="p-5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif-title text-base font-bold text-[#E2C896]">
              白玉锚台 · 上苍源质兑换
            </h2>
            <span className="font-num text-xs text-[#E2C896]">
              持有源质精华：{formatCompactCn(ah.v11SourceEssence)}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {V11_SHOP_ITEMS.map((si) => {
              const bought = ah.v11PurchasedShopCounts[si.id] ?? 0;
              const soldOut = si.maxPurchases !== undefined && bought >= si.maxPurchases;
              const canBuy = !soldOut && ah.v11SourceEssence >= si.costEssence;

              return (
                <div
                  key={si.id}
                  className="p-4 bg-[#191E28] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-sm text-[#F5EFE3]">{si.name}</span>
                      <span className="font-num text-xs text-[#E2C896]">{si.costEssence} 源质</span>
                    </div>
                    <p className="text-[11px] text-[#A8A090] leading-relaxed">{si.description}</p>
                    {si.maxPurchases !== undefined && (
                      <div className="text-[11px] text-[#8E8677] font-num">
                        限购：{bought} / {si.maxPurchases}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    data-testid={`v11-shop-${si.id}`}
                    disabled={!canBuy}
                    onClick={() => onBuyShopItem(si.id)}
                    className="w-full py-1.5 text-xs font-semibold bg-[#202735] hover:bg-[#C9A96E] hover:text-[#111317] disabled:opacity-40 text-[#E2C896] border border-[#C9A96E]/35 rounded-xs cursor-pointer"
                  >
                    {soldOut ? '已兑罄' : '兑换'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
