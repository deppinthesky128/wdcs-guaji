import React, { useState } from 'react';
import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_EMPEROR_TOMB_MAP_IDS,
  VOLUME12_FOUR_POLES_MAP_IDS,
  VOLUME12_MAPS,
  VOLUME12_NETHERWORLD_MAP_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_RESEARCH_MATERIAL_ACTIONS,
  VOLUME12_SOUL_RIVER_MAP_IDS,
  VOLUME12_TEN_FIEND_IDS,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
} from '../game/data/volume12WorldData';
import { MONSTERS } from '../game/data/maps';
import { formatCompactCn } from '../game/format';
import { computeDerivedStats } from '../game/systems/statsSystem';
import {
  checkGlobalSaveWriteAccess,
  checkV12CopperCoffinLordUnlock,
  checkV12R29InternalBreakthrough,
  checkVolume12EntryEligibility,
  evaluateV12PanelMultipliers,
  evaluateV12ShatterOriginReadiness,
  getCanonicalV12R29StageInfo,
  getDeterministicStateNow,
  getEffectiveRealmDisplay,
  getV12ActiveCorruptionResistance,
  getV12AuthorityOverview,
  getV12CoreAndNetherworldOverview,
  getV12CorruptionResistance,
  getV12PassiveRealmResistance,
  getV12ResearchActionStatus,
  getV12ResearchTrackStageInfo,
  hasAllThreeMainChannelsCompleted,
  normalizeV12DaoTraceInsight,
  normalizeV12EndingType,
  normalizeV12ResearchPct,
  V12_ALTAR_SAGE_REOPEN_MAX_USES,
  V12_CORRUPTION_RESIST_CAP,
} from '../game/systems/volume12System';
import { getItemCount } from '../game/systems/inventorySystem';
import { ITEMS } from '../game/data/items';
import { GameState } from '../game/types';

interface Volume12ViewProps {
  state: GameState;
  onEnterVolume12: () => void;
  onTravelMap: (mapId: string) => void;
  onAttemptR29Breakthrough?: () => void;
  onAdvanceResearch?: (actionId: string) => { ok: boolean; message: string } | void;
  onPurifyCorruption: () => void;
  onUsePurifyPill: (itemId: 'pill_v12_clear_origin_elixir' | 'pill_v12_pure_lotus_dew') => void;
  onTriggerAltarBattle: (route: 'force' | 'sages') => void;
  onAttackAltarNode?: (nodeIndex: 0 | 1 | 2 | 3) => void;
  onReopenAltarWindow?: () => void;
  onRetreatAltarBattle: () => void;
  onResolveEnding: (preferred: 'seal_darkness' | 'shatter_origin') => void;
}

export const Volume12View: React.FC<Volume12ViewProps> = ({
  state,
  onEnterVolume12,
  onTravelMap,
  onAttemptR29Breakthrough,
  onAdvanceResearch,
  onPurifyCorruption,
  onUsePurifyPill,
  onTriggerAltarBattle,
  onAttackAltarNode,
  onReopenAltarWindow,
  onRetreatAltarBattle,
  onResolveEnding,
}) => {
  const entryGate = checkVolume12EntryEligibility(state);
  const writeAccess = checkGlobalSaveWriteAccess(state, getDeterministicStateNow(state), '第十二卷');
  const isTerminalReadOnly = !writeAccess.allowed;
  const v12 = state.volume12;
  const realmDisplay = getEffectiveRealmDisplay(state);
  const canonicalStage = getCanonicalV12R29StageInfo(state);
  const multEval = evaluateV12PanelMultipliers(state);
  const r29Check = checkV12R29InternalBreakthrough(state);
  const authorityOverview = getV12AuthorityOverview(state);
  const shatterReadiness = evaluateV12ShatterOriginReadiness(state);
  const copperCoffinStatus = checkV12CopperCoffinLordUnlock(state);
  const breakdown = computeDerivedStats(state).v12Breakdown;
  const threeChannelsDone = hasAllThreeMainChannelsCompleted(state);
  const passiveResist = getV12PassiveRealmResistance(state);
  const activeResist = getV12ActiveCorruptionResistance(state);
  const totalResist = getV12CorruptionResistance(state);
  const passiveResistPct = Math.round(passiveResist * 100);
  const activeResistPct = Math.round(activeResist * 100);
  const resistPct = Math.round(totalResist * 100);
  const resistCapPct = Math.round(V12_CORRUPTION_RESIST_CAP * 100);
  const unlockedV12Count = VOLUME12_ALL_MAP_IDS.filter((id) => state.unlockedMaps.includes(id)).length;
  const [researchFeedback, setResearchFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const daoTraceVal = normalizeV12DaoTraceInsight(v12?.daoTraceInsight ?? 0);
  const daoTracePct = Math.min(100, Math.round((daoTraceVal / VOLUME12_DAO_TRACE_MAX) * 100));
  const consciousnessPct = normalizeV12ResearchPct(v12?.researchProgress?.consciousnessPct ?? 0);
  const primordialPct = normalizeV12ResearchPct(v12?.researchProgress?.primordialPct ?? 0);
  const revivalPct = normalizeV12ResearchPct(v12?.researchProgress?.revivalPct ?? 0);
  const l1Count = getItemCount(state, 'mat_v12_primordial_l1_fragment');
  const l2Count = getItemCount(state, 'mat_v12_primordial_l2_sample');
  const sealCount = getItemCount(state, 'item_v12_netherworld_broken_seal');
  const coreOverview = getV12CoreAndNetherworldOverview(state);

  const researchTracks = [
    {
      key: 'consciousness' as const,
      label: '高原意识研究',
      pct: consciousnessPct,
      stage: getV12ResearchTrackStageInfo('consciousness', consciousnessPct),
    },
    {
      key: 'primordial' as const,
      label: '原初本质研究',
      pct: primordialPct,
      stage: getV12ResearchTrackStageInfo('primordial', primordialPct),
    },
    {
      key: 'revival' as const,
      label: '复活机制研究',
      pct: revivalPct,
      stage: getV12ResearchTrackStageInfo('revival', revivalPct),
    },
  ];

  return (
    <div className="space-y-6" data-testid="volume12-view">
      {!writeAccess.allowed && (
        <div
          data-testid="v12-global-readonly-banner"
          className="p-4 bg-[#2A1416] border border-[#D46B6B]/65 text-xs text-[#F5C6C6] rounded-xs space-y-1"
        >
          <div className="font-semibold text-[#FFE0E0]">
            {writeAccess.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
              ? '第十二卷终局证据存在冲突或不可验证 · 当前存档已进入全局只读隔离态'
              : '第十二卷坏结局【永寂堕化】已锁定 · 当前存档已进入全局只读终局态'}
          </div>
          <p className="text-[#E6B8B8]">
            {writeAccess.reason ?? '所有游戏进度推进、奖励结算与状态修改入口已禁用，仅保留查看统计、导出加密存档与切换其他独立槽位。'}
          </p>
        </div>
      )}
      <div className="p-5 bg-[#151921] border border-[#C9A96E]/35 rounded-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] tracking-[0.2em] text-[#C9A96E]">
              第十二卷《诡异高原》 · 28 张正式地图（七篇主线 24 图 + 古地府隐藏 4 图）
            </div>
            <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-1">
              诡异高原总览 · 三道合流至终极破源
            </h1>
          </div>
          {!v12?.enteredAt ? (
            <button
              type="button"
              disabled={!entryGate.eligible}
              onClick={onEnterVolume12}
              className={`px-4 py-2 text-xs font-semibold rounded-xs border transition-colors ${
                entryGate.eligible
                  ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] cursor-pointer hover:bg-[#DFC18A]'
                  : 'bg-[#1D222D] text-[#7D7668] border-[#E8E2D5]/10 cursor-not-allowed'
              }`}
            >
              循坐标开启三条主通道
            </button>
          ) : (
            <span className="px-3 py-1 text-xs rounded-xs bg-[#1E2A23] text-[#67B996] border border-[#67B996]/35">
              已解锁 {unlockedV12Count} / 28 张第十二卷地图
            </span>
          )}
        </div>

        {!v12?.enteredAt && !entryGate.eligible && (
          <div className="text-xs text-[#D5A36A] bg-[#211A14] border border-[#D5A36A]/30 px-3 py-2 rounded-xs">
            开启条件提示：{entryGate.reason}
          </div>
        )}
      </div>

      {/* Main Channels & Ancient Netherworld Gate Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          {
            title: '主通道一 · 魂河',
            done: Boolean(v12?.completedChannels.soulRiver),
            maps: VOLUME12_SOUL_RIVER_MAP_IDS,
          },
          {
            title: '主通道二 · 天帝葬坑',
            done: Boolean(v12?.completedChannels.emperorTomb),
            maps: VOLUME12_EMPEROR_TOMB_MAP_IDS,
          },
          {
            title: '主通道三 · 四极浮土',
            done: Boolean(v12?.completedChannels.fourPoles),
            maps: VOLUME12_FOUR_POLES_MAP_IDS,
          },
          {
            title: '暗线 · 古地府轮回线',
            done: coreOverview.netherworld.coreReturnVerified,
            maps: VOLUME12_NETHERWORLD_MAP_IDS,
            isOptional: true,
          },
        ].map((ch) => (
          <div key={ch.title} className="p-3.5 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F5EFE3]">{ch.title}</span>
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded-xs ${
                  ch.done
                    ? 'bg-[#1B2B23] text-[#67B996]'
                    : ch.isOptional
                      ? 'bg-[#1D2030] text-[#9EB2EC]'
                      : 'bg-[#221D18] text-[#D9A76A]'
                }`}
              >
                {ch.done ? (ch.isOptional ? '已归流核心' : '已完成') : ch.isOptional ? 'P6→P7实证暗线' : '进行中'}
              </span>
            </div>
            <div className="space-y-1">
              {ch.maps.map((mid) => {
                const m = VOLUME12_MAPS[mid];
                const unlocked = state.unlockedMaps.includes(mid);
                return (
                  <button
                    key={mid}
                    type="button"
                    disabled={!unlocked}
                    onClick={() => onTravelMap(mid)}
                    className={`w-full text-left px-2 py-1 text-[11px] rounded-xs border transition-colors ${
                      state.currentMapId === mid
                        ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                        : unlocked
                          ? 'bg-[#191E28] text-[#E8E2D5] border-[#E8E2D5]/10 hover:border-[#C9A96E]/60 cursor-pointer'
                          : 'bg-[#11141B] text-[#6A655B] border-transparent cursor-not-allowed'
                    }`}
                  >
                    {m.name} {!unlocked ? '(未解锁)' : ''}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Batch4-C: Core 3-Layer Depth Progression & Ancient Netherworld XII-H04 Dark Line */}
      <div
        data-testid="v12-core-depth-panel"
        className="p-4 bg-[#151921] border border-[#C9A96E]/20 rounded-xs space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#E2C896]">
              高原核心三层探索纵深与古地府 XII-H04 暗线归流
            </h2>
            <p className="text-[11px] text-[#A8A090]">
              严格遵循 P5 外围校准 → 古地府暗线取证与 P6 深层互证 → P7 核心断脉认知（止步于 P7，不越权开放 P8+ 或祭坛破源）
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-[11px]">
            <span
              className={`px-2 py-0.5 rounded-xs border ${
                coreOverview.coreProgression.envSuppressionActive
                  ? 'bg-[#172821] text-[#67B996] border-[#67B996]/35'
                  : 'bg-[#171A21] text-[#8E877B] border-[#E8E2D5]/10'
              }`}
            >
              外围抑蚀阵列：{coreOverview.coreProgression.envSuppressionActive ? '已激活（核心外围侵蚀×0.75）' : '未校准'}
            </span>
            <span className="px-2 py-0.5 rounded-xs bg-[#191E28] text-[#D7DFEA] border border-[#E8E2D5]/10">
              实证档案：{coreOverview.coreProgression.evidenceIds.length} / 6
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          {coreOverview.layers.map((layer) => (
            <div
              key={layer.id}
              data-testid={`v12-core-layer-${layer.id}`}
              className={`p-3 rounded-xs border space-y-2 ${
                layer.completed
                  ? 'bg-[#15201B] border-[#67B996]/35'
                  : layer.unlocked
                    ? 'bg-[#181C26] border-[#C9A96E]/35'
                    : 'bg-[#12151C] border-[#E8E2D5]/10 opacity-80'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#F5EFE3]">{layer.title}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.5 rounded-xs ${
                    layer.completed
                      ? 'bg-[#1B2B23] text-[#67B996]'
                      : layer.unlocked
                        ? 'bg-[#292218] text-[#E2C896]'
                        : 'bg-[#22181A] text-[#C87E74]'
                  }`}
                >
                  {layer.completed ? '已贯通' : layer.unlocked ? '可推进' : `需 ${layer.requiredAuthority}`}
                </span>
              </div>
              <p className="text-[11px] text-[#A8A090] leading-relaxed">{layer.mechanicRule}</p>
              <div className="space-y-1">
                {layer.nodeStatuses.map((ns) => (
                  <div
                    key={ns.id}
                    className="flex items-center justify-between gap-2 text-[11px] px-2 py-0.5 rounded-xs bg-[#101319]"
                  >
                    <span className={ns.completed ? 'text-[#DCEBE3]' : 'text-[#8E877B]'}>{ns.title}</span>
                    <span className={ns.completed ? 'text-[#67B996]' : 'text-[#7F786C]'}>
                      {ns.completed ? '✓' : '待探'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="p-3 bg-[#12151E] border border-[#E8E2D5]/10 rounded-xs space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#D7DFEA]">
              古地府 XII-H04 暗线链（{coreOverview.netherworld.completedStages.length}/5 阶段）
            </span>
            <span className="text-[11px] text-[#9EB2EC]">{coreOverview.netherworld.evidenceSummary}</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
            {coreOverview.netherworld.stageStatuses.map((st) => (
              <div
                key={st.stage}
                className={`p-2 rounded-xs border text-[11px] space-y-0.5 ${
                  st.done
                    ? 'bg-[#15201B] border-[#67B996]/35 text-[#DCEBE3]'
                    : st.unlocked
                      ? 'bg-[#181C26] border-[#9EB2EC]/30 text-[#CBD4E6]'
                      : 'bg-[#11141B] border-[#E8E2D5]/10 text-[#6A655B]'
                }`}
              >
                <div className="font-semibold flex items-center justify-between gap-1">
                  <span>{st.minAuthority}</span>
                  <span>{st.done ? '✓' : st.unlocked ? '开放' : '锁定'}</span>
                </div>
                <div className="leading-snug">{st.title}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* R29 Internal Tiers & Independent V12 Corruption */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#E2C896]">R29 内部高阶进阶骨架（保留 30 基础境界）</h2>
            <span className="text-xs text-[#67B996] font-semibold" data-testid="v12-r29-current-label">
              当前：{realmDisplay.fullName}
            </span>
          </div>

          {/* Live Multiplier Strip */}
          <div
            className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-num"
            data-testid="v12-multiplier-strip"
          >
            <div className="p-2 bg-[#11141B] border border-[#E8E2D5]/8 rounded-xs">
              <div className="text-[#8E8677]">境界倍率 M_realm</div>
              <div className="text-[#E2C896] font-semibold">{multEval.mRealm.toFixed(2)}× / 300</div>
            </div>
            <div className="p-2 bg-[#11141B] border border-[#E8E2D5]/8 rounded-xs">
              <div className="text-[#8E8677]">装备倍率 M_gear</div>
              <div className="text-[#E2C896] font-semibold">{multEval.mGear.toFixed(2)}× / 12.5</div>
            </div>
            <div className="p-2 bg-[#11141B] border border-[#E8E2D5]/8 rounded-xs">
              <div className="text-[#8E8677]">系统倍率 M_sys</div>
              <div className="text-[#E2C896] font-semibold">{multEval.mSys.toFixed(2)}× / 1.62</div>
            </div>
            <div className="p-2 bg-[#11141B] border border-[#C9A96E]/30 rounded-xs">
              <div className="text-[#C9A96E]">总面板 M_panel</div>
              <div className="text-[#67B996] font-bold">{multEval.mPanel.toFixed(2)}× / 6075.0×</div>
            </div>
          </div>

          {breakdown && (
            <div className="text-[11px] text-[#9CA6B8] font-num">
              R29.0 V11 固定基线增量状态：
              <strong className="text-[#7EC8A7] ml-1">
                {breakdown.snapshotStatus === 'captured' ? '已锁定（单次加算不复利）' : '安全零基线（无未捕获加成）'}
              </strong>
            </div>
          )}

          {/* Xiandi 3 Internal Substages (within stage 0) */}
          <div className="space-y-1">
            <div className="text-[11px] text-[#A8A090]">仙帝 R29.0 内部沉淀子阶：</div>
            <div className="grid grid-cols-3 gap-1.5">
              {VOLUME12_XIANDI_INTERNAL_SUBSTAGES.map((sub) => {
                const curSubOrder =
                  canonicalStage.order > 0
                    ? 99
                    : (VOLUME12_XIANDI_INTERNAL_SUBSTAGES.find((s) => s.id === (v12?.xiandiInternalSubStage ?? 'entry'))?.order ?? 0);
                const isCurrent = canonicalStage.id === 'r29_xiandi_internal' && sub.id === (v12?.xiandiInternalSubStage ?? 'entry');
                const isReached = sub.order < curSubOrder;
                return (
                  <div
                    key={sub.id}
                    className={`px-2 py-1 text-[10px] rounded-xs border ${
                      isCurrent
                        ? 'bg-[#C9A96E]/25 border-[#C9A96E] text-[#F5EFE3] font-semibold'
                        : isReached
                          ? 'bg-[#192822] border-[#4C9A7A]/40 text-[#7EC8A7]'
                          : 'bg-[#11141B] border-[#E8E2D5]/8 text-[#7C766A]'
                    }`}
                  >
                    {sub.label}（{sub.realmMultiplier.toFixed(2)}×）
                  </div>
                );
              })}
            </div>
          </div>

          {/* 13 Formal R29 Stages */}
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5" data-testid="v12-13-stages-grid">
            {VOLUME12_R29_CANONICAL_STAGES.map((entry) => {
              const isCurrent = entry.id === canonicalStage.id;
              const isAchieved = entry.order < canonicalStage.order;
              return (
                <div
                  key={entry.id}
                  data-stage-status={isCurrent ? 'current' : isAchieved ? 'achieved' : 'locked'}
                  className={`px-2 py-1 text-[10px] rounded-xs border ${
                    isCurrent
                      ? 'bg-[#C9A96E]/25 border-[#C9A96E] text-[#F5EFE3] font-semibold'
                      : isAchieved
                        ? 'bg-[#192822] border-[#4C9A7A]/40 text-[#7EC8A7]'
                        : 'bg-[#11141B] border-[#E8E2D5]/8 text-[#7C766A]'
                  }`}
                >
                  <div>{entry.label}</div>
                  <div className="font-num text-[9px] opacity-80">{entry.realmMultiplier.toFixed(1)}×</div>
                </div>
              );
            })}
          </div>

          {/* Formal Next Stage Breakthrough Checklist & Action Button */}
          {v12?.enteredAt && (
            <div className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-2">
              {r29Check.isMaxInternalStage ? (
                <div className="text-xs text-[#67B996] font-semibold">
                  已登临 R29【祭道深耕】巅峰（M_realm 300.0×，baseRealmIndex 保持 29）。
                </div>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#C9A96E]">
                      下一突破目标：{r29Check.nextTargetLabel ?? '未知'}
                    </span>
                    <button
                      type="button"
                      data-testid="v12-r29-breakthrough-btn"
                      disabled={!r29Check.canBreakthrough || !onAttemptR29Breakthrough}
                      onClick={() => onAttemptR29Breakthrough?.()}
                      className="px-3 py-1.5 text-xs font-semibold rounded-xs bg-[#C9A96E] hover:bg-[#DFC18A] disabled:bg-[#232833] disabled:text-[#6E685D] text-[#111317] cursor-pointer disabled:cursor-not-allowed transition-colors"
                    >
                      正式内部破境 · {r29Check.nextTargetLabel}
                    </button>
                  </div>
                  <ul className="space-y-1 text-[11px]">
                    {r29Check.checklist.map((item) => (
                      <li key={item.label} className="flex items-center justify-between gap-2">
                        <span className="text-[#B8B0A0]">{item.label}</span>
                        <span className={`font-num ${item.met ? 'text-[#67B996]' : 'text-[#E07A68]'}`}>
                          {item.met ? '✓' : '✗'} {item.currentText} / {item.requiredText}
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}

          <div className="text-[11px] text-[#9CA6B8]">
            三条主通道合流开启高原外围状态：
            <strong className={threeChannelsDone ? 'text-[#67B996] ml-1' : 'text-[#D5A36A] ml-1'}>
              {threeChannelsDone ? '已满足（可入 XII-10~13）' : '须魂河+葬坑+四极全部完成'}
            </strong>
          </div>
        </div>

        <div className="p-4 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#E2C896]">第十二卷独立不祥侵蚀监测</h2>
            <span className="text-xs font-num text-[#E8E2D5]">
              {(v12?.v12Corruption ?? 0).toFixed(1)} / 100（抗性 {resistPct}%）
            </span>
          </div>
          <div
            data-testid="v12-resistance-breakdown"
            className="text-[11px] font-num text-[#C5BDAE] bg-[#0F1319] border border-[#E8E2D5]/10 px-2.5 py-1.5 rounded-xs"
          >
            抗蚀构成：境界被动 <strong className="text-[#E2C896]">{passiveResistPct}%</strong> + 功法先贤主动{' '}
            <strong className="text-[#9FD6B9]">{activeResistPct}%</strong> → 合并总抗蚀{' '}
            <strong className="text-[#E8E2D5]">{resistPct}%</strong>（上限 {resistCapPct}%
            {passiveResist + activeResist > V12_CORRUPTION_RESIST_CAP ? ' · 已触达封顶' : ''}）
          </div>
          <p className="text-[11px] text-[#A8A090]">
            与 V9-V10 黑暗侵蚀、V11 上苍侵蚀严格隔离；离线挂机最终封顶于 60（起点 ≥60 保持原值，永不离线触发坏结局）；第十二卷全 28 张地图在线侵蚀达到 100 立即触发不可逆坏结局并进入全局只读终局态。
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={isTerminalReadOnly}
              onClick={() => {
                if (isTerminalReadOnly) return;
                onPurifyCorruption();
              }}
              className={`px-3 py-1.5 text-xs border rounded-xs transition-colors ${
                isTerminalReadOnly
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#1E2A23] text-[#67B996] border-[#67B996]/40 cursor-pointer hover:bg-[#25372D]'
              }`}
            >
              免费静心净蚀 (-40)
            </button>
            <button
              type="button"
              disabled={isTerminalReadOnly}
              onClick={() => {
                if (isTerminalReadOnly) return;
                onUsePurifyPill('pill_v12_clear_origin_elixir');
              }}
              className={`px-3 py-1.5 text-xs border rounded-xs transition-colors ${
                isTerminalReadOnly
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#1A202D] text-[#DFD3FA] border-[#B496EC]/35 cursor-pointer hover:bg-[#232B3D]'
              }`}
            >
              清源稳神丹 (-40)
            </button>
            <button
              type="button"
              disabled={isTerminalReadOnly}
              onClick={() => {
                if (isTerminalReadOnly) return;
                onUsePurifyPill('pill_v12_pure_lotus_dew');
              }}
              className={`px-3 py-1.5 text-xs border rounded-xs transition-colors ${
                isTerminalReadOnly
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#1A202D] text-[#E2C896] border-[#C9A96E]/35 cursor-pointer hover:bg-[#232B3D]'
              }`}
            >
              净世莲心露 (-65)
            </button>
          </div>
        </div>
      </div>

      {/* Dao Trace (0..150) & Three Research Tracks (0..100%) Panel */}
      <div
        className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-4"
        data-testid="v12-dao-research-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#E2C896]">道痕感悟与原初三线研究</h2>
            <p className="text-[11px] text-[#9CA6B8] mt-0.5">
              祭道初成 / 稳固 / 深耕分别要求三线研究达到 75% / 85% / 90%（破境保留实际进度，不自动补满 100%）。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-num">
            <span
              className="px-2.5 py-1 rounded-xs bg-[#11141B] border border-[#C9A96E]/35 text-[#E2C896]"
              data-testid="v12-dao-trace-counter"
            >
              道痕感悟：{daoTraceVal} / {VOLUME12_DAO_TRACE_MAX}
            </span>
            <span
              className="px-2 py-1 rounded-xs bg-[#11141B] border border-[#E8E2D5]/10 text-[#C8C0B0]"
              data-testid="v12-research-materials"
            >
              L1 碎片：{l1Count} · L2 样本：{l2Count} · 轮回破妄印：{sealCount}
            </span>
          </div>
        </div>

        {/* Dao Trace Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#B8B0A0]">
            <span>道痕自然积累（来自 28 图探索、解谜、主线任务、三通道贯通与关键 Boss 首杀）</span>
            <span className="font-num text-[#E2C896]">{daoTracePct}%</span>
          </div>
          <div className="w-full h-2 bg-[#0E1117] rounded-xs overflow-hidden border border-[#E8E2D5]/10">
            <div
              className="h-full bg-[#C9A96E] transition-all"
              style={{ width: `${daoTracePct}%` }}
            />
          </div>
        </div>

        {/* Three Independent Research Tracks */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3" data-testid="v12-research-tracks-grid">
          {researchTracks.map((tr) => (
            <div
              key={tr.key}
              data-testid={`v12-research-track-${tr.key}`}
              className="p-3 bg-[#11141B] border border-[#E8E2D5]/10 rounded-xs space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-[#F5EFE3]">{tr.label}</span>
                <span className="text-xs font-num font-semibold text-[#67B996]">
                  {tr.pct.toFixed(0)}% / 100%
                </span>
              </div>
              <div className="w-full h-1.5 bg-[#0A0C10] rounded-xs overflow-hidden">
                <div
                  className="h-full bg-[#67B996] transition-all"
                  style={{ width: `${Math.min(100, tr.pct)}%` }}
                />
              </div>
              <div className="text-[11px] text-[#E2C896] font-medium">
                当前阶段：{tr.stage.title}
              </div>
              <p className="text-[11px] text-[#9CA6B8] leading-relaxed">{tr.stage.summary}</p>
            </div>
          ))}
        </div>

        {/* Active Material Research Actions */}
        <div className="space-y-2 pt-2 border-t border-[#E8E2D5]/10">
          <div className="text-xs font-semibold text-[#E8E2D5]">
            主动耗材研究操作（校验库存后扣除材料并推进对应路线）
          </div>
          {researchFeedback && (
            <div
              data-testid="v12-research-feedback"
              className={`text-xs px-3 py-2 rounded-xs border ${
                researchFeedback.ok
                  ? 'bg-[#17261F] text-[#7EC8A7] border-[#4C9A7A]/40'
                  : 'bg-[#291918] text-[#E89B8C] border-[#E07A68]/40'
              }`}
            >
              {researchFeedback.message}
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {VOLUME12_RESEARCH_MATERIAL_ACTIONS.map((act) => {
              const status = getV12ResearchActionStatus(state, act.id);
              const costText = act.costItems
                .map((ci) => `${ITEMS[ci.itemId]?.name ?? ci.itemId}×${ci.count}`)
                .join('、');
              const canRun = Boolean(status?.canExecute && onAdvanceResearch);
              return (
                <div
                  key={act.id}
                  data-testid={`v12-research-action-${act.id}`}
                  className="p-2.5 bg-[#11141B] border border-[#E8E2D5]/10 rounded-xs flex flex-col justify-between gap-2"
                >
                  <div className="space-y-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-[#F5EFE3]">{act.label}</span>
                      <span className="text-[10px] font-num text-[#67B996]">+{act.pctGainPerRun}%</span>
                    </div>
                    <div className="text-[10px] text-[#D5A36A]">消耗：{costText}</div>
                    <div className="text-[10px] text-[#8E8677]">
                      剩余次数：{status?.remainingRuns ?? 0} / {act.maxRuns}
                    </div>
                    {!status?.canExecute && status?.reason && (
                      <div className="text-[10px] text-[#E07A68]">{status.reason}</div>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={!canRun}
                    onClick={() => {
                      if (!onAdvanceResearch) return;
                      const res = onAdvanceResearch(act.id);
                      if (res && typeof res.message === 'string') {
                        setResearchFeedback({ ok: Boolean(res.ok), message: res.message });
                      }
                    }}
                    className="w-full px-2.5 py-1.5 text-[11px] font-semibold rounded-xs bg-[#1E2A23] hover:bg-[#27392F] disabled:bg-[#191D26] disabled:text-[#666056] text-[#7EC8A7] border border-[#67B996]/35 disabled:border-[#E8E2D5]/10 cursor-pointer disabled:cursor-not-allowed transition-colors"
                  >
                    执行研究
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* P0-P10 Authority State Machine Overview (Read-Only Display) */}
      <div
        className="p-4 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-3"
        data-testid="v12-authority-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#F5EFE3]">
              高原权能体系（P0–P10 单向权限状态 · 只读）
            </h2>
            <p className="text-[11px] text-[#A8A090] mt-0.5">
              {authorityOverview.currentSpec.summary}
            </p>
          </div>
          <div className="text-right">
            <div className="text-xs font-num font-semibold text-[#C9A96E]" data-testid="v12-authority-current">
              当前权能：{authorityOverview.effectiveVerifiedLevel} · {authorityOverview.currentSpec.title}
            </div>
            <div className="text-[10px] text-[#8E8677]">
              仅随真实世界主线、首领、探索与研究进度单向逐级晋升
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-1.5" data-testid="v12-authority-tiers-grid">
          {authorityOverview.tiers.map((tier) => (
            <div
              key={tier.level}
              data-testid={`v12-authority-tier-${tier.level}`}
              data-authority-status={tier.isCurrent ? 'current' : tier.unlocked ? 'unlocked' : 'locked'}
              className={`px-2 py-1.5 text-[10px] rounded-xs border ${
                tier.isCurrent
                  ? 'bg-[#C9A96E]/25 border-[#C9A96E] text-[#F5EFE3] font-semibold'
                  : tier.unlocked
                    ? 'bg-[#192822] border-[#4C9A7A]/40 text-[#7EC8A7]'
                    : 'bg-[#11141B] border-[#E8E2D5]/8 text-[#7C766A]'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-num font-semibold">{tier.code}</span>
                <span className="text-[9px] opacity-85">
                  {tier.isCurrent ? '当前' : tier.unlocked ? '已解锁' : '未解锁'}
                </span>
              </div>
              <div className="truncate mt-0.5">{tier.title}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1.5">
            <div className="text-xs font-semibold text-[#67B996]">已解锁核心权限</div>
            <ul className="space-y-1 text-[11px] text-[#C8C0B0]">
              {authorityOverview.tiers
                .filter((t) => t.unlocked)
                .flatMap((t) =>
                  t.grantedCapabilities.map((cap, idx) => (
                    <li key={`${t.level}_${idx}`}>
                      <span className="text-[#C9A96E] font-num">[{t.code}]</span> {cap}
                    </li>
                  ))
                )}
            </ul>
          </div>

          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1.5" data-testid="v12-authority-next-box">
            {authorityOverview.nextCheck.isMaxLevel ? (
              <div className="text-xs font-semibold text-[#67B996]">
                已臻【P10 · 终极祭坛与破源统御权能】，全部十阶高原权限已获授权。
              </div>
            ) : (
              <>
                <div className="text-xs font-semibold text-[#C9A96E]">
                  下一权能目标：{authorityOverview.nextCheck.nextLevel} ·{' '}
                  {authorityOverview.nextCheck.nextSpec?.title}
                </div>
                <div className="text-[10px] text-[#8E8677]">
                  解锁要求：{authorityOverview.nextCheck.nextSpec?.evidenceSummary}
                </div>
                <ul className="space-y-1 text-[11px]">
                  {authorityOverview.nextCheck.checklist.map((item) => (
                    <li key={item.label} className="flex items-center justify-between gap-2">
                      <span className="text-[#B8B0A0]">{item.label}</span>
                      <span className={`font-num ${item.met ? 'text-[#67B996]' : 'text-[#E07A68]'}`}>
                        {item.met ? '✓' : '✗'} {item.currentText} / {item.requiredText}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>

        <div className="pt-2 border-t border-[#E8E2D5]/10 space-y-1.5" data-testid="v12-authority-ops-box">
          <div className="text-xs font-semibold text-[#E8E2D5]">关键受限操作权限检查</div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
            {authorityOverview.restrictedOperations.map((op) => (
              <div
                key={`${op.domain}_${op.targetId}`}
                className="px-2.5 py-1.5 bg-[#11141B] border border-[#E8E2D5]/8 rounded-xs text-[11px] space-y-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#E8E2D5]">{op.label}</span>
                  <span className={`font-num ${op.permitted ? 'text-[#67B996]' : 'text-[#E07A68]'}`}>
                    {op.permitted ? `✓ 已授权 (${op.requiredLevel})` : `✗ 受限 (需 ${op.requiredLevel})`}
                  </span>
                </div>
                {!op.permitted && op.reason && (
                  <div className="text-[10px] text-[#E07A68]/90">{op.reason}</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Ten Fiends / Anlan / 10 Ancestors & Final Altar Control */}
      <div className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#F5EFE3]">十凶 · 安澜 · 十大始祖与终极破源控制</h2>
          <span className="text-xs text-[#A8A090]">
            十凶：{v12?.tenFiendsDefeated.length ?? 0} / {VOLUME12_TEN_FIEND_IDS.length} · 始祖：
            {VOLUME12_ANCESTOR_BOSS_IDS.filter((id) => v12?.ancestorsTracker[id]?.permanentlyTerminated).length} / 10 寂灭
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {VOLUME12_ANCESTOR_BOSS_IDS.map((aid) => {
            const mon = MONSTERS[aid];
            const rec = v12?.ancestorsTracker[aid];
            return (
              <div
                key={aid}
                className="px-2 py-1.5 text-[11px] bg-[#11141B] border border-[#E8E2D5]/8 rounded-xs"
              >
                <div className="text-[#E8E2D5] truncate">{mon?.name ?? aid}</div>
                <div className="text-[10px] text-[#8E8677]">
                  {rec?.permanentlyTerminated
                    ? '已彻底寂灭'
                    : rec?.revivalObservedCount
                      ? `已复生 ${rec.revivalObservedCount} 次`
                      : '待迎战'}
                </div>
              </div>
            );
          })}
        </div>

        {v12?.altarFinalBattle?.active ? (() => {
          const battle = v12.altarFinalBattle;
          const sageUsed = Math.min(
            V12_ALTAR_SAGE_REOPEN_MAX_USES,
            Math.max(
              Math.floor(Number(battle.sageReopenUsedCount) || 0),
              (battle.sageReopenEventIds ?? []).length
            )
          );
          const sageRemaining = Math.max(0, V12_ALTAR_SAGE_REOPEN_MAX_USES - sageUsed);
          const reopenCooldown = Math.max(0, Number(battle.windowReopenCooldownSec) || 0);
          const windowIsOpen = battle.sourceBreakWindowSec > 0 && battle.interferenceBlocked;
          const canReopenWindow =
            !isTerminalReadOnly &&
            battle.sourceBreakWindowSec <= 0 &&
            reopenCooldown <= 0 &&
            sageRemaining > 0;
          return (
          <div className="space-y-3 pt-2 border-t border-[#E8E2D5]/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#E5A95E]">
                独立终局战斗状态进行中（路线：{battle.route === 'sages' ? '借先贤之力' : '强攻破源'}）
              </span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-xs border ${
                  windowIsOpen
                    ? 'bg-[#12261E] border-[#67B996]/40 text-[#67B996]'
                    : 'bg-[#2A1718] border-[#E07A68]/40 text-[#E07A68]'
                }`}
              >
                {windowIsOpen
                  ? `破源窗口开启（${battle.sourceBreakWindowSec.toFixed(1)}s · 真实伤害）`
                  : reopenCooldown > 0
                    ? `本源护盾激活（99.9% 减伤 · 重开冷却 ${reopenCooldown.toFixed(1)}s）`
                    : '本源护盾激活（99.9% 减伤）'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {([0, 1, 2, 3] as const).map((nodeIdx) => {
                const remaining = Boolean(battle.nodesRemaining[nodeIdx]);
                const hp = battle.nodeHp[nodeIdx] ?? 0;
                return (
                  <div
                    key={nodeIdx}
                    className={`p-2.5 rounded-xs border space-y-1.5 ${
                      remaining
                        ? 'bg-[#11141B] border-[#C9A96E]/30'
                        : 'bg-[#101A16] border-[#67B996]/30'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#F5EFE3] font-medium">本源节点 {nodeIdx + 1}</span>
                      <span className={remaining ? 'text-[#E5A95E]' : 'text-[#67B996]'}>
                        {remaining ? '未击碎' : '已击碎'}
                      </span>
                    </div>
                    <div className="text-[11px] font-num text-[#A8A090]">
                      剩余耐久：{remaining ? formatCompactCn(hp) : '0'}
                    </div>
                    <button
                      type="button"
                      disabled={!remaining || isTerminalReadOnly}
                      onClick={() => {
                        if (!remaining || isTerminalReadOnly) return;
                        onAttackAltarNode?.(nodeIdx);
                      }}
                      className={`w-full px-2.5 py-1 text-xs rounded-xs border ${
                        remaining && !isTerminalReadOnly
                          ? 'bg-[#30201C] text-[#F5CBA7] border-[#E07A68]/45 hover:bg-[#3F2720] cursor-pointer'
                          : 'bg-[#141A18] text-[#6E7773] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      {remaining ? `攻击第 ${nodeIdx + 1} 枚节点` : '节点已碎裂'}
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={!canReopenWindow}
                onClick={() => {
                  if (!canReopenWindow) return;
                  onReopenAltarWindow?.();
                }}
                className={`px-3 py-1 text-xs rounded-xs border ${
                  canReopenWindow
                    ? 'bg-[#16272B] text-[#8CE6D4] border-[#5AC8B8]/45 hover:bg-[#1E353A] cursor-pointer'
                    : 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                }`}
              >
                先贤共鸣重开窗口（{sageRemaining}/{V12_ALTAR_SAGE_REOPEN_MAX_USES}）
              </button>
              <button
                type="button"
                disabled={isTerminalReadOnly}
                onClick={() => {
                  if (isTerminalReadOnly) return;
                  onRetreatAltarBattle();
                }}
                className={`px-3 py-1 text-xs rounded-xs border ${
                  isTerminalReadOnly
                    ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                    : 'bg-[#2A2018] text-[#F0B27A] border-[#F0B27A]/40 cursor-pointer'
                }`}
              >
                安全撤回祭坛外围
              </button>
              <button
                type="button"
                disabled={isTerminalReadOnly}
                onClick={() => {
                  if (isTerminalReadOnly) return;
                  onResolveEnding('seal_darkness');
                }}
                className={`px-3 py-1 text-xs rounded-xs border ${
                  isTerminalReadOnly
                    ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                    : 'bg-[#1E2330] text-[#D7DFEA] border-[#8DA6CE]/35 cursor-pointer'
                }`}
              >
                结算结局①·暂封黑暗
              </button>
              <button
                type="button"
                disabled={isTerminalReadOnly}
                onClick={() => {
                  if (isTerminalReadOnly) return;
                  onResolveEnding('shatter_origin');
                }}
                className={`px-3 py-1 text-xs rounded-xs ${
                  isTerminalReadOnly
                    ? 'bg-[#171B22] text-[#6E685D] border border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                    : 'bg-[#C9A96E] text-[#111317] font-semibold cursor-pointer'
                }`}
              >
                结算真结局②·永久破源
              </button>
            </div>
          </div>
          );
        })() : (
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#E8E2D5]/10">
            <button
              type="button"
              disabled={isTerminalReadOnly}
              onClick={() => {
                if (isTerminalReadOnly) return;
                onTriggerAltarBattle('force');
              }}
              className={`px-3 py-1 text-xs rounded-xs border ${
                isTerminalReadOnly
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#1E2330] text-[#E8E2D5] border-[#E8E2D5]/20 cursor-pointer'
              }`}
            >
              XII-24 主动触发最终战（路线A·强攻破源）
            </button>
            <button
              type="button"
              disabled={isTerminalReadOnly}
              onClick={() => {
                if (isTerminalReadOnly) return;
                onTriggerAltarBattle('sages');
              }}
              className={`px-3 py-1 text-xs rounded-xs border ${
                isTerminalReadOnly
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#212738] text-[#DFD3FA] border-[#B496EC]/35 cursor-pointer'
              }`}
            >
              XII-24 主动触发最终战（路线B·借先贤之力）
            </button>
            <button
              type="button"
              disabled={isTerminalReadOnly}
              onClick={() => {
                if (isTerminalReadOnly) return;
                onResolveEnding('seal_darkness');
              }}
              className={`px-3 py-1 text-xs rounded-xs border ${
                isTerminalReadOnly
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#1A212E] text-[#D7DFEA] border-[#8DA6CE]/30 cursor-pointer'
              }`}
            >
              结算结局①·暂封黑暗
            </button>
            <button
              type="button"
              disabled={isTerminalReadOnly}
              onClick={() => {
                if (isTerminalReadOnly) return;
                onResolveEnding('shatter_origin');
              }}
              className={`px-3 py-1 text-xs rounded-xs border ${
                isTerminalReadOnly
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#2A2418] text-[#E8D2A4] border-[#C9A96E]/45 cursor-pointer'
              }`}
            >
              结算真结局②·永久破源
            </button>
          </div>
        )}

        {/* 11-Condition True Ending Readiness & Copper Coffin OR Gate Status */}
        <div className="pt-3 border-t border-[#E8E2D5]/10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#F5EFE3] font-medium">
              XII-24 真结局 11 项破源条件核验（{shatterReadiness.conditions.filter((c) => c.met).length} / 11）
            </span>
            <span className="text-[#A8A090]">
              当前结局：{normalizeV12EndingType(v12?.endingReached)}
              {v12?.endingLocked ? '（不可逆锁定）' : ''}
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5">
            {shatterReadiness.conditions.map((cond) => (
              <div
                key={cond.id}
                className={`px-2.5 py-1.5 rounded-xs border text-[11px] flex items-center justify-between gap-2 ${
                  cond.met
                    ? 'bg-[#101C18] border-[#67B996]/30 text-[#CDECE0]'
                    : 'bg-[#181416] border-[#E07A68]/25 text-[#D8B9B3]'
                }`}
              >
                <span className="truncate">{cond.label}</span>
                <span className="shrink-0 font-num">{cond.met ? '✓' : cond.currentText}</span>
              </div>
            ))}
          </div>
          <div className="text-xs pt-1">
            {copperCoffinStatus.unlocked ? (
              <span className="text-[#67B996]">
                【三世铜棺之主】挑战资格已解锁（
                {copperCoffinStatus.unlockedViaV12TrueEnding ? '第十二卷真结局线' : '祭道之上源主全清线'}
                ，仅授予挑战资格，未自动破境或代战）
              </span>
            ) : (
              <span className="text-[#A8A090]">
                【三世铜棺之主】未解锁（OR 条件：击败十尊祭道之上源主 或 达成第十二卷真结局 shatter_origin）
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
