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
  VOLUME12_RESONANCE_INSCRIPTION_MAP,
  VOLUME12_SOUL_RIVER_MAP_IDS,
  VOLUME12_TEN_FIEND_IDS,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
} from '../game/data/volume12WorldData';
import { ITEMS, RARITY_META, SLOT_LABELS } from '../game/data/items';
import { MONSTERS } from '../game/data/maps';
import { SKILLS } from '../game/data/skills';
import { formatCompactCn } from '../game/format';
import {
  EquipInventoryItemOptions,
  getItemCount,
  resolveEquipmentTargetSlot,
} from '../game/systems/inventorySystem';
import { getMasteryBonuses } from '../game/systems/skillSystem';
import { computeDerivedStats } from '../game/systems/statsSystem';
import {
  checkGlobalSaveWriteAccess,
  checkV12R29InternalBreakthrough,
  checkVolume12EntryEligibility,
  evaluateV12PanelMultipliers,
  getCanonicalV12R29StageInfo,
  getDeterministicStateNow,
  getEffectiveRealmDisplay,
  getV12ActiveCorruptionResistance,
  getV12AuthorityOverview,
  getV12CoreAndNetherworldOverview,
  getV12CorruptionBreakdownOverview,
  getV12CorruptionResistance,
  getV12DaoTraceLedgerOverview,
  getV12EndgameOverview,
  getV12GatheringLedgerOverview,
  getV12KeyGearOverview,
  getV12PassiveRealmResistance,
  getV12ResearchActionStatus,
  getV12ResearchTrackStageInfo,
  getV12ResonanceOverview,
  hasAllThreeMainChannelsCompleted,
  normalizeV12DaoTraceInsight,
  normalizeV12EndingType,
  normalizeV12ResearchPct,
  V12_ALTAR_SAGE_REOPEN_MAX_USES,
  V12_CORRUPTION_RESIST_CAP,
} from '../game/systems/volume12System';
import { getV12AncestorLifecycleOverview } from '../game/systems/volume12AncestorLifecycleSystem';
import {
  V12_C05_ALTAR_SOURCES,
  V12_C05_PLATEAU_PHASE_NAMES,
  getV12C05PlateauWeakenModifiers,
  resolveV12C05TerminalPrepSnapshot,
} from '../game/systems/volume12Content05TerminalSystem';
import {
  VOLUME12_C03_CHAPTER_META,
  VOLUME12_C03_L2_CONTINUOUS_NODE_IDS,
  VOLUME12_C03_NODE_MAP,
  VOLUME12_C03_REPEAT_NODE_MAP,
  getV12C03CalmBreathStatus,
  getV12C03CollectionOverview,
  getV12C03MainQuestProgressSnapshot,
  getV12C03PendingEntitlementsOverview,
  getV12C03RepeatNodeCooldownState,
  isV12C03NodeCompleted,
} from '../game/systems/volume12Content03System';
import {
  VOLUME12_C04_CHAPTER_META,
  VOLUME12_C04_NODE_MAP,
  VOLUME12_C04_PUZZLES,
  getV12C04AllChapterChallengeStatuses,
  getV12C04CollectionOverview,
  getV12C04MainQuestProgressSnapshot,
  getV12C04PendingEntitlementsOverview,
  isV12C04NodeCompleted,
  isV12C04PuzzleSolved,
} from '../game/systems/volume12Content04System';
import { getV12C05ProgressOverview } from '../game/systems/volume12Content05System';
import {
  V12_C05_ALLOCATION_PRESETS,
  V12_C05_ATTR_DIRECTIONS,
  V12_C05_ATTR_DIRECTION_META,
  getV12C05AttributeAllocationEligibility,
  getV12C05AttributeAllocationPreview,
  getV12C05AttributeEntitlementOverview,
} from '../game/systems/volume12PrimordialAttributeSystem';
import { resolveVerifiedV12C05PrepSnapshot } from '../game/systems/volume12C05CombatMech';
import { getV12EquipmentStrengtheningOverview } from '../game/systems/volume12EquipmentStrengtheningSystem';
import { isNodePrereqMet, resolveExplorationNode } from '../game/systems/explorationSystem';
import {
  EquipmentSlot,
  GameState,
  InventoryItem,
  V12ResonanceInscriptionId,
  V12ResonanceSlotId,
  Volume12C05AttributeDirection,
} from '../game/types';
import { RingReplaceModal } from './RingReplaceModal';
import { Volume12C06StoryPanel } from './Volume12C06StoryPanel';

interface Volume12ViewProps {
  state: GameState;
  onEnterVolume12: () => void;
  onTravelMap: (mapId: string) => void;
  onAttemptR29Breakthrough?: () => void;
  onAdvanceResearch?: (actionId: string) => { ok: boolean; message: string } | void;
  onPurifyCorruption: () => void;
  onUsePurifyPill: (itemId: 'pill_v12_clear_origin_elixir' | 'pill_v12_pure_lotus_dew') => void;
  onClaimC03Pending?: () => void;
  onClaimC04Pending?: (sourceId?: string) => void;
  onTriggerAltarBattle: (route: 'force' | 'sages') => void;
  onAttackAltarNode?: (nodeIndex: 0 | 1 | 2 | 3) => void;
  onReopenAltarWindow?: () => void;
  onRetreatAltarBattle: () => void;
  onResolveEnding: (preferred: 'seal_darkness' | 'shatter_origin') => void;
  onExecuteWorldSeal?: () => void;
  onChallengeAncestor?: (ancestorId: string) => void;
  onAcceptC05SideQuest?: (questId: string) => void;
  onClaimC05SideQuest?: (questId: string) => void;
  onAnswerC05Puzzle?: (puzzleId: string, optionKey: string) => void;
  onStrengthenV12Equipment?: (uid: string, mode: 'next' | 'count' | 'target' | 'affordable', extra?: { count?: number; targetLevel?: number }) => void;
  onClaimC05Entitlement?: (entitlementId?: string) => void;
  onAllocateC05PrimordialAttr?: (request: {
    direction: Volume12C05AttributeDirection;
    mode?: 'points' | 'all';
    points?: number;
    expectedPreviewVersion?: string;
  }) => void;
  onEquipResonance?: (
    slotId: V12ResonanceSlotId,
    inscriptionId: V12ResonanceInscriptionId
  ) => { ok: boolean; message: string } | void;
  onUnequipResonance?: (slotId: V12ResonanceSlotId) => { ok: boolean; message: string } | void;
  onStartCraft?: (recipeId: string) => { ok: boolean; reason?: string } | void;
  onStopActivity?: () => void;
  onEquipItem?: (uid: string, options?: EquipInventoryItemOptions) => void;
  onUnequipSlot?: (slot: EquipmentSlot) => void;
  onStartGather?: (actionId: string) => { ok: boolean; reason?: string } | void;
  onGoToItemSource?: (itemId: string) => void;
  onTravelC06Map?: (mapId: string) => void;
  onDiscoverC06HiddenNode?: (nodeId: string) => void;
  onStartC06ExploreNode?: (nodeId: string) => void;
  onCompleteC06ExploreNode?: (nodeId: string) => void;
  onAcceptC06Quest?: (questId: string) => void;
  onCompleteC06Quest?: (questId: string) => void;
  onAnswerC06Puzzle?: (puzzleId: string, stageIndex: number, optionIndex: number) => void;
  onStartC06PurificationIdle?: (zoneId: 'EX-01' | 'EX-02' | 'EX-03' | 'EX-04') => void;
  onStopC06PurificationIdle?: () => void;
  onStartC06Combat?: (mapId: string, monsterId: string) => void;
  onStartC06CopperCoffin?: (mapId: string, tier: 1 | 2 | 3 | 4) => void;
  onExecuteC06Refinement?: (
    recipeId: string,
    mode: '1' | '10' | '100' | 'custom' | 'max',
    customCount?: number
  ) => void;
  onExchangeC06TerminalGear?: (
    itemId:
      | 'eq_mod_three_era_copper_coffin'
      | 'eq_v12_c06_past_dao_crown'
      | 'eq_v12_c06_present_dao_robe'
      | 'eq_v12_c06_future_dao_boots'
      | 'eq_v12_c06_wan_dao_origin_ring'
      | 'eq_v12_c06_three_era_origin_pendant'
  ) => void;
  onStrengthenC06TerminalGear?: (uid: string) => void;
  onClaimC06PendingDrops?: () => void;
  onExchangeC06BeyondPill?: (
    pillId:
      | 'pill_beyond_atk'
      | 'pill_beyond_def'
      | 'pill_beyond_hp'
      | 'pill_beyond_qi'
      | 'pill_beyond_critdmg'
      | 'pill_beyond_hit'
      | 'pill_beyond_dodge',
    quantity: number
  ) => void;
  onClaimC06Achievement?: (achievementId: string) => void;
  onClaimC06LegacyBackfill?: (achievementId?: string) => void;
  onClaimC06MemorialToken?: () => void;
}

export const Volume12View: React.FC<Volume12ViewProps> = ({
  state,
  onEnterVolume12,
  onTravelMap,
  onAttemptR29Breakthrough,
  onAdvanceResearch,
  onPurifyCorruption,
  onUsePurifyPill,
  onClaimC03Pending,
  onClaimC04Pending,
  onTriggerAltarBattle,
  onAttackAltarNode,
  onReopenAltarWindow,
  onRetreatAltarBattle,
  onResolveEnding,
  onExecuteWorldSeal,
  onChallengeAncestor,
  onAcceptC05SideQuest,
  onClaimC05SideQuest,
  onAnswerC05Puzzle,
  onStrengthenV12Equipment,
  onClaimC05Entitlement,
  onAllocateC05PrimordialAttr,
  onEquipResonance,
  onUnequipResonance,
  onStartCraft,
  onStopActivity,
  onEquipItem,
  onUnequipSlot,
  onStartGather,
  onGoToItemSource,
  onTravelC06Map,
  onDiscoverC06HiddenNode,
  onStartC06ExploreNode,
  onCompleteC06ExploreNode,
  onAcceptC06Quest,
  onCompleteC06Quest,
  onAnswerC06Puzzle,
  onStartC06PurificationIdle,
  onStopC06PurificationIdle,
  onStartC06Combat,
  onStartC06CopperCoffin,
  onExecuteC06Refinement,
  onExchangeC06TerminalGear,
  onStrengthenC06TerminalGear,
  onClaimC06PendingDrops,
  onExchangeC06BeyondPill,
  onClaimC06Achievement,
  onClaimC06LegacyBackfill,
  onClaimC06MemorialToken,
}) => {
  const entryGate = checkVolume12EntryEligibility(state);
  const deterministicNow = getDeterministicStateNow(state);
  const writeAccess = checkGlobalSaveWriteAccess(state, deterministicNow, '第十二卷');
  const isTerminalReadOnly = !writeAccess.allowed;
  const v12 = state.volume12;
  const realmDisplay = getEffectiveRealmDisplay(state);
  const canonicalStage = getCanonicalV12R29StageInfo(state);
  const multEval = evaluateV12PanelMultipliers(state);
  const r29Check = checkV12R29InternalBreakthrough(state);
  const authorityOverview = getV12AuthorityOverview(state);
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

  const daoLedger = getV12DaoTraceLedgerOverview(state);
  const resonanceOverview = getV12ResonanceOverview(state, deterministicNow);
  const keyGearOverview = getV12KeyGearOverview(state);
  const gatherLedger = getV12GatheringLedgerOverview(state);
  const endgameOverview = getV12EndgameOverview(state);
  const c05Overview = getV12C05ProgressOverview(state);
  const strengthenOverview = getV12EquipmentStrengtheningOverview(state);
  const c05CombatPrep = resolveVerifiedV12C05PrepSnapshot(state);
  const c05Lifecycle = getV12AncestorLifecycleOverview(state, deterministicNow);
  const c05Seal = c05Overview.seal;
  const c05Ent = c05Overview.entitlements;
  const c05EntSourceSet = new Set<string>(
    ((c05Ent?.records ?? []) as Array<{ sourceId?: string }>).map((r) => String(r.sourceId ?? ''))
  );
  const terminalPrep = resolveV12C05TerminalPrepSnapshot(state);
  const terminalWeaken = getV12C05PlateauWeakenModifiers(state);
  const terminalPlateauMech =
    state.combat?.c05TerminalMech?.monsterId === 'v12_boss_plateau_consciousness'
      ? state.combat.c05TerminalMech
      : null;
  const shatterReadiness = endgameOverview.shatterReadiness;
  const copperCoffinStatus = endgameOverview.copperCoffinStatus;
  const calmBreathStatus = getV12C03CalmBreathStatus(state, deterministicNow);
  const c03PendingOverview = getV12C03PendingEntitlementsOverview(state);
  const c03Collection = getV12C03CollectionOverview(state);

  const [selectedEnvMapId, setSelectedEnvMapId] = useState<string>(() =>
    VOLUME12_MAPS[state.currentMapId] ? state.currentMapId : 'xii_m01_wan_hun_ferry'
  );
  const corruptionBreakdown = getV12CorruptionBreakdownOverview(
    state,
    VOLUME12_MAPS[state.currentMapId] ? state.currentMapId : selectedEnvMapId
  );

  const [researchFeedback, setResearchFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [resonanceFeedback, setResonanceFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [gearFeedback, setGearFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [gatherFeedback, setGatherFeedback] = useState<{ ok: boolean; message: string } | null>(null);
  const [daoSourceFilter, setDaoSourceFilter] = useState<'all' | 'unrecorded' | 'recorded' | 'overflow'>('unrecorded');
  const [showAllDaoSources, setShowAllDaoSources] = useState(false);
  const [pendingRingReplaceItem, setPendingRingReplaceItem] = useState<InventoryItem | null>(null);
  const [primordialDir, setPrimordialDir] = useState<Volume12C05AttributeDirection>('attack');
  const [primordialMode, setPrimordialMode] = useState<'points' | 'all'>('points');
  const [primordialPointsInput, setPrimordialPointsInput] = useState<string>('1');
  const [showAllC05PendingEnts, setShowAllC05PendingEnts] = useState(false);

  const primordialOverview = getV12C05AttributeEntitlementOverview(state);
  const primordialEligibility = getV12C05AttributeAllocationEligibility(state, deterministicNow);
  const parsedPrimordialPts = Number(primordialPointsInput.trim());
  const primordialPreview = getV12C05AttributeAllocationPreview(state, {
    direction: primordialDir,
    mode: primordialMode,
    ...(primordialMode === 'points' ? { points: parsedPrimordialPts } : {}),
  });

  const daoTraceVal = normalizeV12DaoTraceInsight(v12?.daoTraceInsight ?? 0);
  const daoTracePct = Math.min(100, Math.round((daoTraceVal / VOLUME12_DAO_TRACE_MAX) * 100));
  const consciousnessPct = normalizeV12ResearchPct(v12?.researchProgress?.consciousnessPct ?? 0);
  const primordialPct = normalizeV12ResearchPct(v12?.researchProgress?.primordialPct ?? 0);
  const revivalPct = normalizeV12ResearchPct(v12?.researchProgress?.revivalPct ?? 0);
  const l1Count = getItemCount(state, 'mat_v12_primordial_l1_fragment');
  const l2Count = getItemCount(state, 'mat_v12_primordial_l2_sample');
  const blackGoldCount = getItemCount(state, 'mat_v12_core_black_gold');
  const sealCount = getItemCount(state, 'item_v12_netherworld_broken_seal');
  const coreOverview = getV12CoreAndNetherworldOverview(state);

  const currentMapObj = VOLUME12_MAPS[state.currentMapId];
  const currentV12ChapterLabel = currentMapObj
    ? currentMapObj.regionTheme?.split('·')[0]?.trim() || currentMapObj.v12MapCode || currentMapObj.name
    : v12?.enteredAt
      ? '已开启第十二卷（当前未驻留高原图）'
      : '尚未开启';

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

  const filteredDaoSources = daoLedger.sources.filter((src) => {
    if (daoSourceFilter === 'unrecorded') return !src.recorded;
    if (daoSourceFilter === 'recorded') return src.recorded;
    if (daoSourceFilter === 'overflow') return src.overflowed;
    return true;
  });
  const visibleDaoSources = showAllDaoSources
    ? filteredDaoSources
    : filteredDaoSources.slice(0, 12);

  const handleRequestEquipKeyGear = (bagUid: string, itemId: string) => {
    if (isTerminalReadOnly || !onEquipItem) return;
    const item = state.inventory.find((i) => i.uid === bagUid);
    if (!item) return;
    const def = ITEMS[itemId];
    if (def?.slot?.startsWith('ring') && resolveEquipmentTargetSlot(state, def.slot) === null) {
      setPendingRingReplaceItem(item);
      return;
    }
    onEquipItem(bagUid);
    setGearFeedback({
      ok: true,
      message: `已穿戴【${def?.name ?? itemId}】并刷新面板属性。`,
    });
  };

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

      {/* Header */}
      <div className="p-5 bg-[#151921] border border-[#C9A96E]/35 rounded-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-[11px] tracking-[0.2em] text-[#C9A96E]">
              第十二卷《诡异高原》 · 统一操作终端（28 张正式地图 · 三槽印刻 · 五件关键装备 · 终局闭环）
            </div>
            <h1 className="font-serif-title text-2xl font-bold text-[#F5EFE3] mt-1">
              诡异高原总览 · 三道合流至终极破源
            </h1>
          </div>
          {!v12?.enteredAt ? (
            <button
              type="button"
              disabled={!entryGate.eligible || isTerminalReadOnly}
              onClick={onEnterVolume12}
              className={`px-4 py-2 text-xs font-semibold rounded-xs border transition-colors ${
                entryGate.eligible && !isTerminalReadOnly
                  ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] cursor-pointer hover:bg-[#DFC18A]'
                  : 'bg-[#1D222D] text-[#7D7668] border-[#E8E2D5]/10 cursor-not-allowed opacity-50'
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

        {/* Quick Section Anchors */}
        <div className="flex flex-wrap gap-1.5 pt-1 border-t border-[#E8E2D5]/8 text-[11px]">
          {[
            { href: '#v12-sec-overview', label: '终端总览' },
            { href: '#v12-sec-resonance', label: '道痕与印刻' },
            { href: '#v12-sec-gear', label: 'V12装备与打造' },
            { href: '#v12-sec-corruption', label: '抗蚀与探索' },
            { href: '#v12-sec-gather', label: '采集与材料账本' },
            { href: '#v12-sec-endgame', label: '十祖与XII-24终局' },
            { href: '#v12-sec-c06-story', label: '诸世长生(C06)' },
          ].map((anc) => (
            <a
              key={anc.href}
              href={anc.href}
              className="px-2.5 py-1 rounded-xs bg-[#10141C] border border-[#E8E2D5]/12 text-[#D6CEBE] hover:border-[#C9A96E]/60 hover:text-[#E2C896]"
            >
              {anc.label}
            </a>
          ))}
        </div>
      </div>

      {/* D-E-A: Unified V12 Terminal Overview (All 9 Required Live Metrics) */}
      <section
        id="v12-sec-overview"
        data-testid="v12-terminal-overview"
        className="p-4 bg-[#151921] border border-[#C9A96E]/30 rounded-xs space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-[#E2C896]">
            D-E-A · 第十二卷终端全局态势（实时生产数据）
          </h2>
          <span className="text-[11px] font-num text-[#9CA6B8]">
            当前：{realmDisplay.fullName}（baseRealmIndex={state.realmIndex} · 30 基础境界冻结）
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
          {/* 1. R29 Internal Stage */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="text-[10px] text-[#8E8677]">1. 当前 R29 内部阶段</div>
            <div className="font-semibold text-[#E2C896]">{canonicalStage.label}</div>
            <div className="text-[11px] font-num text-[#A8A090]">
              总倍率 {multEval.mPanel.toFixed(2)}×（境界 {multEval.mRealm.toFixed(1)}× · 装备 {multEval.mGear.toFixed(2)}×）
            </div>
          </div>

          {/* 2. V12 Map & Chapter Progress */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="text-[10px] text-[#8E8677]">2. 当前十二卷地图与章节进度</div>
            <div className="font-semibold text-[#F5EFE3] truncate">
              {currentMapObj ? currentMapObj.name : `当前不在高原图（驻留：${state.currentMapId}）`}
            </div>
            <div className="text-[11px] text-[#9CA6B8]">
              {currentV12ChapterLabel} · 已解锁 {unlockedV12Count}/28 图 · 三通道 {threeChannelsDone ? '已合流' : '推进中'}
            </div>
          </div>

          {/* 3. Dao Trace & 150 Cap */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="text-[10px] text-[#8E8677]">3. 道痕感悟及 150 上限</div>
            <div className="font-semibold font-num text-[#E2C896]">
              {daoLedger.verifiedDaoTrace} / {daoLedger.maxDaoTrace}（已实证 {daoLedger.recordedCount}/{daoLedger.totalOfficialSources} 来源）
            </div>
            <div className="text-[11px] text-[#9CA6B8]">只用于解锁共鸣槽与印刻，永久只增不减</div>
          </div>

          {/* 4. Overflow Material Stock */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="text-[10px] text-[#8E8677]">4. 溢出材料库存</div>
            <div className="font-semibold font-num text-[#67B996]">
              {daoLedger.residueItemName} ×{daoLedger.residueCount}
            </div>
            <div className="text-[11px] text-[#9CA6B8]">
              单向溢出账本 {daoLedger.overflowRecords.length} 条（不可反兑道痕）
            </div>
          </div>

          {/* 5. 3-Slot Resonance Status */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="text-[10px] text-[#8E8677]">5. 三槽印刻共鸣状态</div>
            <div className="font-semibold text-[#F5EFE3]">
              已装配 {resonanceOverview.equippedCount} / 3 枚印刻
            </div>
            <div className="text-[11px] text-[#9CA6B8] truncate">
              {resonanceOverview.slots
                .map((s) => {
                  const inscName = s.equippedInscriptionId
                    ? VOLUME12_RESONANCE_INSCRIPTION_MAP[s.equippedInscriptionId]?.name ?? '未知'
                    : s.unlocked
                      ? '空置'
                      : '未解锁';
                  return `${s.spec?.name.slice(0, 2)}:${inscName}`;
                })
                .join(' · ')}
            </div>
          </div>

          {/* 6. V12 Key Gear Equipped Status */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="text-[10px] text-[#8E8677]">6. V12 五件关键装备穿戴状态</div>
            <div className="font-semibold font-num text-[#E2C896]">
              已穿戴 {keyGearOverview.gearCountEquipped} / {keyGearOverview.totalKeyGearCount} 件 · M_gear {keyGearOverview.mGear.toFixed(2)}/{keyGearOverview.mGearMax}
            </div>
            <div className="text-[11px] text-[#9CA6B8] truncate">
              已开戒孔 {keyGearOverview.unlockedRingCount}/6（保护戒防自动覆盖）
            </div>
          </div>

          {/* 7. Corruption Resistance & Env Mult */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="text-[10px] text-[#8E8677]">7. 抗蚀能力与环境乘区</div>
            <div className="font-semibold font-num text-[#9FD6B9]">
              总抗蚀 {resistPct}% / {resistCapPct}% · 环境 {corruptionBreakdown.envMultEval.finalEnvMult.toFixed(2)}×（下限 0.55×）
            </div>
            <div className="text-[11px] text-[#A8A090]">
              当前侵蚀 {corruptionBreakdown.currentCorruption.toFixed(1)}/100 · 探索加速 +{corruptionBreakdown.explorationSpeed.bonusPct}%/{corruptionBreakdown.explorationSpeed.capPct}%
            </div>
          </div>

          {/* 8. Research, Altar & Endgame Progress */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="text-[10px] text-[#8E8677]">8. 研究、祭坛与终局进度</div>
            <div className="font-semibold font-num text-[#F5EFE3]">
              研究 {consciousnessPct}%/{primordialPct}%/{revivalPct}% · 十祖 {endgameOverview.suppressedAncestorCount}/10
            </div>
            <div className="text-[11px] text-[#9CA6B8]">
              祭坛条件 {shatterReadiness.conditions.filter((c) => c.met).length}/11 · 结局：{endgameOverview.endingStatus.endingLabel}
            </div>
          </div>

          {/* 9. Authority & Operation Lock Status */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="text-[10px] text-[#8E8677]">9. 关键权限与不可操作原因</div>
            <div className={`font-semibold ${isTerminalReadOnly ? 'text-[#E07A68]' : 'text-[#C9A96E]'}`}>
              权能 {authorityOverview.effectiveVerifiedLevel}（{authorityOverview.currentSpec.title}） · {isTerminalReadOnly ? '全局只读锁定' : '正常可操作'}
            </div>
            <div className="text-[11px] text-[#E07A68]/90 truncate">
              {isTerminalReadOnly
                ? writeAccess.reason ?? '终局只读态锁定所有写操作'
                : !resonanceOverview.switchAllowed
                  ? resonanceOverview.switchBlockedReason
                  : !v12?.enteredAt
                    ? entryGate.reason ?? '尚未进入第十二卷'
                    : '印刻切换/打造/采集等操作就绪'}
            </div>
          </div>
        </div>
      </section>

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
                {ch.done ? (ch.isOptional ? '已归流核心' : '已完成') : ch.isOptional ? '可选高价值暗线' : '进行中'}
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
              严格遵循 P5 外围校准 → P6 深层互证 → P7 核心断脉认知；古地府 XII-H04 为独立可选高价值暗线（归流可加速研究并解锁秘戒/镇祖印，不阻塞 P7 与终局）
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
              古地府 XII-H01~H04 独立可选支线（{coreOverview.netherworld.completedStages.length}/5 阶段）
            </span>
            <span className="text-[11px] text-[#9EB2EC]">{coreOverview.netherworld.evidenceSummary}</span>
          </div>
          <p className="text-[11px] text-[#A8A090]">
            不探索古地府亦可完整推进主线、达成 P7–P10 与真结局；完成古地府可获得 40% 先发复活研究加速、《幽冥定魂清露》免 L1 丹方、【幽冥归流戒】与【镇祖定岳印】等专属优势。
          </p>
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

      {/* R29 Internal Tiers & D-E-D Independent V12 Corruption + Resistance Panel */}
      <div id="v12-sec-corruption" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="p-4 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#E2C896]">R29 内部高阶进阶骨架（保留 30 基础境界）</h2>
            <span className="text-xs text-[#67B996] font-semibold" data-testid="v12-r29-current-label">
              当前：{realmDisplay.fullName}
            </span>
          </div>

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

          {/* Xiandi 3 Internal Substages */}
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
                      disabled={isTerminalReadOnly || !r29Check.canBreakthrough || !onAttemptR29Breakthrough}
                      onClick={() => {
                        if (isTerminalReadOnly) return;
                        onAttemptR29Breakthrough?.();
                      }}
                      className={`px-3 py-1.5 text-xs font-semibold rounded-xs transition-colors ${
                        isTerminalReadOnly || !r29Check.canBreakthrough || !onAttemptR29Breakthrough
                          ? 'bg-[#232833] text-[#6E685D] opacity-50 cursor-not-allowed'
                          : 'bg-[#C9A96E] hover:bg-[#DFC18A] text-[#111317] cursor-pointer'
                      }`}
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

        {/* D-E-D: Detailed Corruption Resistance, Env Multiplier, Pills & Exploration Speed */}
        <div
          data-testid="v12-corruption-env-panel"
          className="p-4 bg-[#151921] border border-[#E8E2D5]/10 rounded-xs space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#E2C896]">第十二卷独立不祥侵蚀与抗蚀拆解</h2>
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

          {/* Current Environment Hazard Pressure Banner */}
          <div
            data-testid="v12-corruption-pressure-box"
            className={`p-2.5 rounded-xs border text-[11px] space-y-1 ${
              corruptionBreakdown.currentCorruption >= 80
                ? 'bg-[#2B1516] border-[#E07A68]/65 text-[#F5C6C6]'
                : corruptionBreakdown.hasExtraCorruptionPressure
                  ? 'bg-[#231D15] border-[#D5A36A]/45 text-[#EAD2B0]'
                  : 'bg-[#10151E] border-[#E8E2D5]/10 text-[#C5BDAE]'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold">
                当前环境侵蚀压力（{corruptionBreakdown.targetMapName}）：
              </span>
              <span className="font-num">
                {corruptionBreakdown.hasExtraCorruptionPressure ? '存在额外高压侵蚀' : '常规可控压力'}
              </span>
            </div>
            <div>{corruptionBreakdown.pressureLabel}</div>
            <div className="text-[10px] opacity-85">
              离线挂机最终封顶于 {corruptionBreakdown.offlineCap}（起点 ≥60 保持原值，永不离线触发坏结局，且离线绝不自动服药）；在线达 100 触发不可逆坏结局并全局只读。
            </div>
          </div>

          {/* Permanent Resistance Sources */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1.5">
            <div className="text-[11px] font-semibold text-[#9FD6B9]">
              【一 · 永久能力贡献】（R29 阶段 + 功法/先贤/研究 · 合计上限 85%）
            </div>
            <div className="space-y-1 text-[11px]">
              {corruptionBreakdown.permanentContributors.map((c) => (
                <div key={c.id} className="flex items-center justify-between gap-2">
                  <span className={c.active ? 'text-[#DCEBE3]' : 'text-[#7C766A]'}>
                    {c.active ? '✓' : '○'} {c.label}
                  </span>
                  <span className={`font-num ${c.active ? 'text-[#67B996]' : 'text-[#6E685D]'}`}>
                    +{c.bonusPct}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Unified Environment Multiplier Breakdown */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-[#E2C896]">
                【二 · 统一环境折减乘区】（下限 0.55× · 在线离线一致）
              </span>
              <select
                aria-label="选择V12环境乘区预览地图"
                value={VOLUME12_MAPS[state.currentMapId] ? state.currentMapId : selectedEnvMapId}
                onChange={(e) => setSelectedEnvMapId(e.target.value)}
                disabled={Boolean(VOLUME12_MAPS[state.currentMapId])}
                className="px-2 py-0.5 text-[10px] bg-[#151921] border border-[#E8E2D5]/15 text-[#E8E2D5] rounded-xs"
              >
                {VOLUME12_ALL_MAP_IDS.map((mid) => (
                  <option key={mid} value={mid}>
                    {VOLUME12_MAPS[mid]?.name ?? mid}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 text-[10px] font-num">
              <div className="p-1.5 bg-[#151921] rounded-xs">
                <div className="text-[#8E8677]">基础环境</div>
                <div className="text-[#E8E2D5]">{corruptionBreakdown.envMultEval.baseEnvMult.toFixed(2)}×</div>
              </div>
              <div className="p-1.5 bg-[#151921] rounded-xs">
                <div className="text-[#8E8677]">L1 抑蚀阵</div>
                <div className={corruptionBreakdown.envMultEval.l1Factor < 1 ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                  {corruptionBreakdown.envMultEval.l1Factor.toFixed(2)}×
                </div>
              </div>
              <div className="p-1.5 bg-[#151921] rounded-xs">
                <div className="text-[#8E8677]">镇渊滤雾印</div>
                <div className={corruptionBreakdown.envMultEval.inscEnvFactor < 1 ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                  {corruptionBreakdown.envMultEval.inscEnvFactor.toFixed(2)}×
                </div>
              </div>
              <div className="p-1.5 bg-[#151921] rounded-xs">
                <div className="text-[#8E8677]">净世束心带</div>
                <div className={corruptionBreakdown.envMultEval.beltEnvFactor < 1 ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                  {corruptionBreakdown.envMultEval.beltEnvFactor.toFixed(2)}×
                </div>
              </div>
              <div className="p-1.5 bg-[#151921] rounded-xs">
                <div className="text-[#8E8677]">幽冥归流戒</div>
                <div className={corruptionBreakdown.envMultEval.ringEnvFactor < 1 ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                  {corruptionBreakdown.envMultEval.ringEnvFactor.toFixed(2)}×
                </div>
              </div>
            </div>
            <div className="text-[11px] font-num text-[#D6CEBE]">
              连乘：{corruptionBreakdown.envMultEval.calculatedEnvMult.toFixed(4)}× → 最终生效环境乘区：
              <strong className="text-[#67B996] ml-1">
                {corruptionBreakdown.envMultEval.finalEnvMult.toFixed(4)}×
              </strong>
              {corruptionBreakdown.isEnvFloored ? '（已触及 0.55× 保底）' : '（下限 0.55×）'}
            </div>
          </div>

          {/* Gear & Inscription Mechanics + Exploration Speed */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1.5">
            <div className="text-[11px] font-semibold text-[#C9A96E]">
              【三 · 装备/印刻抗蚀与探索加速】（探索加速 +{corruptionBreakdown.explorationSpeed.bonusPct}% / +{corruptionBreakdown.explorationSpeed.capPct}% 上限）
            </div>
            <div className="space-y-1 text-[11px]">
              {corruptionBreakdown.mechanisms.map((m) => (
                <div key={m.id} className="flex flex-wrap items-center justify-between gap-1">
                  <span className={m.active ? 'text-[#DCEBE3]' : 'text-[#8E8677]'}>
                    {m.active ? '●' : '○'} {m.name}
                  </span>
                  <span className={`text-[10px] ${m.active ? 'text-[#67B996]' : 'text-[#7C766A]'}`}>
                    {m.statusReason}
                  </span>
                </div>
              ))}
              <div className="pt-1 border-t border-[#E8E2D5]/8 flex flex-wrap items-center justify-between gap-1 text-[10px] text-[#9CA6B8]">
                <span>
                  探索计时倍速：{corruptionBreakdown.explorationSpeed.multiplier.toFixed(2)}×
                  （影步印 {corruptionBreakdown.explorationSpeed.veilStepActive ? '+15%' : '未装'} · 洞微冠 {corruptionBreakdown.explorationSpeed.crownActive && corruptionBreakdown.explorationSpeed.exploreSlotActive ? '+8%' : '未激活'}）
                </span>
                <span className="font-num text-[#E2C896]">上限 +25% (1.25×)</span>
              </div>
            </div>
          </div>

          {/* Consumable Pills Status & Action Buttons */}
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-2">
            <div className="text-[11px] font-semibold text-[#DFD3FA]">
              【四 · 一次性消耗品 · 净蚀丹药状态】（仅限在线主动使用，离线永不自动消耗）
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
              {corruptionBreakdown.consumables.map((pill) => (
                <div key={pill.itemId} className="px-2 py-1.5 bg-[#151921] rounded-xs space-y-0.5">
                  <div className="flex items-center justify-between font-num">
                    <span className="text-[#F5EFE3]">{pill.name}</span>
                    <span className="text-[#E2C896]">库存 ×{pill.count}</span>
                  </div>
                  <div className="text-[10px] text-[#9CA6B8]">
                    在线降蚀 -{pill.effectiveOnlineReduce}
                    {pill.beltBonusHealActive ? ' · 束心带额外回血 +5%' : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-2 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs text-[11px] flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#C8C0B0]">
              静心调息：当前侵蚀 <strong className="font-num text-[#E2C896]">{(v12?.v12Corruption ?? 0).toFixed(1)}</strong> · 单次净蚀 <strong className="font-num text-[#67B996]">-{calmBreathStatus.corruptionDrop}</strong> · 冷却 <strong className="font-num">600s</strong>
              {calmBreathStatus.cooldownRemainingSec > 0 ? `（剩余 ${calmBreathStatus.cooldownRemainingSec}s）` : ''}
            </span>
            <span className={calmBreathStatus.eligibleToExecute ? 'text-[#67B996]' : 'text-[#8E8677]'}>
              {calmBreathStatus.reason}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              data-testid="v12-calm-breath-button"
              disabled={isTerminalReadOnly || !calmBreathStatus.eligibleToExecute}
              onClick={() => {
                if (isTerminalReadOnly || !calmBreathStatus.eligibleToExecute) return;
                onPurifyCorruption();
              }}
              className={`px-3 py-1.5 text-xs border rounded-xs transition-colors ${
                isTerminalReadOnly || !calmBreathStatus.eligibleToExecute
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#1E2A23] text-[#67B996] border-[#67B996]/40 cursor-pointer hover:bg-[#25372D]'
              }`}
            >
              {calmBreathStatus.cooldownRemainingSec > 0
                ? `静心调息（冷却 ${calmBreathStatus.cooldownRemainingSec}s）`
                : '静心调息 (-15)'}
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

      {/* D-E-B: Dao Trace Ledger (72 Sources / 150 Cap / Overflow) & 3-Slot 9-Inscription Resonance */}
      <div
        id="v12-sec-resonance"
        className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-5"
        data-testid="v12-dao-research-panel"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#E2C896]">道痕感悟账本、三槽九印刻共鸣与原初三线研究</h2>
            <p className="text-[11px] text-[#9CA6B8] mt-0.5">
              正式道痕来源共 {daoLedger.totalOfficialSources} 条、总上限 {daoLedger.maxDaoTrace}；道痕只用于解锁印刻，解锁与切换严格 0 消耗道痕。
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
              className="px-2.5 py-1 rounded-xs bg-[#11141B] border border-[#67B996]/35 text-[#67B996]"
              data-testid="v12-dao-residue-counter"
            >
              {daoLedger.residueItemName}（溢出）：{daoLedger.residueCount}
            </span>
            <span
              className="px-2 py-1 rounded-xs bg-[#11141B] border border-[#E8E2D5]/10 text-[#C8C0B0]"
              data-testid="v12-research-materials"
            >
              L1 碎片：{l1Count} · L2 样本：{l2Count} · 万帝黑金：{blackGoldCount} · 轮回破妄印：{sealCount}
            </span>
          </div>
        </div>

        {/* Dao Trace Progress Bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-[#B8B0A0]">
            <span>
              道痕自然积累（已领取 {daoLedger.recordedCount} / {daoLedger.totalOfficialSources} 条正式来源 · 实证道痕 {daoLedger.verifiedDaoTrace} / {daoLedger.maxDaoTrace} · 超出部分单向转化为 {daoLedger.residueItemName}）
            </span>
            <span className="font-num text-[#E2C896]">{daoTracePct}%</span>
          </div>
          <div className="w-full h-2 bg-[#0E1117] rounded-xs overflow-hidden border border-[#E8E2D5]/10">
            <div className="h-full bg-[#C9A96E] transition-all" style={{ width: `${daoTracePct}%` }} />
          </div>
        </div>

        {/* 72 Official Sources & Overflow Ledger Viewer */}
        <div className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-2.5" data-testid="v12-dao-sources-ledger">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#F5EFE3]">
              72 条正式道痕来源与单向溢出台账
            </span>
            <div className="flex flex-wrap gap-1.5 text-[11px]">
              {(
                [
                  { id: 'unrecorded', label: `待获取 (${daoLedger.totalOfficialSources - daoLedger.recordedCount})` },
                  { id: 'recorded', label: `已领取 (${daoLedger.recordedCount})` },
                  { id: 'overflow', label: `溢出记录 (${daoLedger.overflowRecords.length})` },
                  { id: 'all', label: `全部 (${daoLedger.totalOfficialSources})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDaoSourceFilter(f.id)}
                  className={`px-2 py-0.5 rounded-xs border cursor-pointer ${
                    daoSourceFilter === f.id
                      ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] font-semibold'
                      : 'bg-[#151921] text-[#A8A090] border-[#E8E2D5]/10 hover:text-[#F5EFE3]'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredDaoSources.length === 0 ? (
            <div className="text-[11px] text-[#7C766A] py-2">当前筛选下暂无道痕来源记录。</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-1.5">
              {visibleDaoSources.map((src) => (
                <div
                  key={src.id}
                  className={`px-2.5 py-1.5 rounded-xs border text-[11px] space-y-0.5 ${
                    src.overflowed
                      ? 'bg-[#172129] border-[#67B996]/35'
                      : src.recorded
                        ? 'bg-[#15201B] border-[#4C9A7A]/35'
                        : 'bg-[#141821] border-[#E8E2D5]/8'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#F5EFE3] truncate">{src.label}</span>
                    <span className={`font-num shrink-0 ${src.recorded ? 'text-[#67B996]' : 'text-[#E2C896]'}`}>
                      {src.recorded ? '✓ ' : ''}+{src.amount}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[10px] text-[#8E8677]">
                    <span className="truncate">{src.chapterOrStage}</span>
                    {src.overflowed && (
                      <span className="text-[#7EC8A7] shrink-0">
                        溢出 +{src.overflowAmount} ({src.settledVia === 'offline' ? '离线' : '在线'})
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {filteredDaoSources.length > 12 && (
            <button
              type="button"
              onClick={() => setShowAllDaoSources((v) => !v)}
              className="text-[11px] text-[#C9A96E] hover:underline cursor-pointer"
            >
              {showAllDaoSources
                ? '收起部分来源'
                : `展开全部 ${filteredDaoSources.length} 条记录`}
            </button>
          )}
        </div>

        {/* D-E-B: 3 Resonance Slots & 9 Inscriptions Interactive Panel */}
        <div className="space-y-3 pt-2 border-t border-[#E8E2D5]/10" data-testid="v12-resonance-panel">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xs font-semibold text-[#E2C896]">
                道痕印刻共鸣（三槽结构 · 九枚注册印刻 · 至多同时装备 3 枚）
              </h3>
              <p className="text-[11px] text-[#9CA6B8]">
                道痕消耗：<strong className="text-[#67B996]">0（永久只增不减，达标即永久解锁）</strong>；当前可信校验上下文：道痕 {resonanceOverview.verifiedContext.verifiedDaoTrace} · 权能 {resonanceOverview.verifiedContext.effectiveAuthority}。
              </p>
            </div>
            <span
              data-testid="v12-resonance-switch-status"
              className={`text-[11px] px-2.5 py-1 rounded-xs border ${
                resonanceOverview.switchAllowed
                  ? 'bg-[#172821] text-[#67B996] border-[#67B996]/35'
                  : 'bg-[#2B1516] text-[#F2A090] border-[#E07A68]/50'
              }`}
            >
              {resonanceOverview.switchAllowed
                ? `可自由装配/切换（已装 ${resonanceOverview.equippedCount}/3）`
                : `切换已禁止：${resonanceOverview.switchBlockedReason ?? '当前状态不可切换'}`}
            </span>
          </div>

          {resonanceFeedback && (
            <div
              data-testid="v12-resonance-feedback"
              className={`text-xs px-3 py-2 rounded-xs border ${
                resonanceFeedback.ok
                  ? 'bg-[#17261F] text-[#7EC8A7] border-[#4C9A7A]/40'
                  : 'bg-[#291918] text-[#E89B8C] border-[#E07A68]/40'
              }`}
            >
              {resonanceFeedback.message}
            </div>
          )}

          {/* 3 Slots */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            {resonanceOverview.slots.map((slotInfo) => {
              const slotSpec = slotInfo.spec;
              if (!slotSpec) return null;
              const equippedSpec = slotInfo.equippedInscriptionId
                ? VOLUME12_RESONANCE_INSCRIPTION_MAP[slotInfo.equippedInscriptionId]
                : null;
              const slotInscriptions = resonanceOverview.inscriptions.filter(
                (ins) => ins.slotId === slotInfo.slotId
              );

              return (
                <div
                  key={slotInfo.slotId}
                  data-testid={`v12-resonance-slot-${slotInfo.slotId}`}
                  className={`p-3 rounded-xs border space-y-2.5 ${
                    slotInfo.unlocked
                      ? 'bg-[#11151E] border-[#C9A96E]/35'
                      : 'bg-[#101218] border-[#E8E2D5]/10 opacity-85'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F5EFE3]">{slotSpec.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-xs ${
                        slotInfo.unlocked
                          ? 'bg-[#1B2B23] text-[#67B996]'
                          : 'bg-[#261B1A] text-[#E07A68]'
                      }`}
                    >
                      {slotInfo.unlocked ? '槽位已解锁' : '槽位未解锁'}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#9CA6B8]">{slotSpec.roleSummary}</p>

                  {!slotInfo.unlocked && slotInfo.missingReasons.length > 0 && (
                    <div className="p-2 rounded-xs bg-[#1E1516] border border-[#E07A68]/30 text-[10px] text-[#F2A090] space-y-0.5">
                      <div className="font-semibold">槽位缺失条件：</div>
                      {slotInfo.missingReasons.map((r, idx) => (
                        <div key={idx}>• {r}</div>
                      ))}
                    </div>
                  )}

                  {/* Currently Equipped in This Slot */}
                  <div className="p-2 rounded-xs bg-[#0E1117] border border-[#E8E2D5]/10 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#8E8677]">当前槽位占用：</span>
                      <span className={equippedSpec ? 'text-[#67B996] font-semibold' : 'text-[#7C766A]'}>
                        {equippedSpec ? equippedSpec.name : '空槽（未装配）'}
                      </span>
                    </div>
                    {equippedSpec && (
                      <>
                        <div className="text-[10px] text-[#C5BDAE] leading-relaxed">
                          生效效果：{equippedSpec.mechanismSummary}
                        </div>
                        {onUnequipResonance && (
                          <button
                            type="button"
                            data-testid={`v12-unequip-slot-${slotInfo.slotId}`}
                            disabled={isTerminalReadOnly || !resonanceOverview.switchAllowed}
                            onClick={() => {
                              if (isTerminalReadOnly || !resonanceOverview.switchAllowed) return;
                              const res = onUnequipResonance(slotInfo.slotId);
                              if (res && typeof res.message === 'string') {
                                setResonanceFeedback({ ok: Boolean(res.ok), message: res.message });
                              }
                            }}
                            className={`mt-1 px-2.5 py-1 text-[10px] rounded-xs border ${
                              isTerminalReadOnly || !resonanceOverview.switchAllowed
                                ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                                : 'bg-[#251A19] text-[#E89B8C] border-[#E07A68]/40 hover:bg-[#342220] cursor-pointer'
                            }`}
                          >
                            卸下当前印刻
                          </button>
                        )}
                      </>
                    )}
                  </div>

                  {/* 3 Candidate Inscriptions for This Slot */}
                  <div className="space-y-2">
                    {slotInscriptions.map((ins) => {
                      const spec = ins.spec;
                      if (!spec) return null;
                      const canEquipThis =
                        !isTerminalReadOnly &&
                        resonanceOverview.switchAllowed &&
                        ins.equippable &&
                        !ins.equipped &&
                        Boolean(onEquipResonance);

                      return (
                        <div
                          key={ins.inscriptionId}
                          data-testid={`v12-inscription-${ins.inscriptionId}`}
                          className={`p-2 rounded-xs border space-y-1 ${
                            ins.equipped
                              ? 'bg-[#15241D] border-[#67B996]/55'
                              : ins.equippable
                                ? 'bg-[#161B25] border-[#C9A96E]/30'
                                : 'bg-[#12151C] border-[#E8E2D5]/8'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px]">
                            <span className="font-semibold text-[#F5EFE3]">{spec.name}</span>
                            <span
                              className={`text-[10px] font-num ${
                                ins.equipped
                                  ? 'text-[#67B996]'
                                  : ins.equippable
                                    ? 'text-[#E2C896]'
                                    : 'text-[#E07A68]'
                              }`}
                            >
                              {ins.equipped
                                ? '已装备生效中'
                                : ins.equippable
                                  ? '已解锁 · 消耗 0 道痕'
                                  : '未解锁'}
                            </span>
                          </div>
                          <div className="text-[10px] text-[#9CA6B8]">门槛：{spec.unlockSummary}</div>
                          <div className="text-[10px] text-[#C5BDAE] leading-relaxed">
                            效果：{spec.mechanismSummary}
                          </div>
                          {!ins.equippable && ins.missingReasons.length > 0 && (
                            <div className="text-[10px] text-[#E07A68]">
                              缺失条件：{ins.missingReasons.join('；')}
                            </div>
                          )}
                          <button
                            type="button"
                            data-testid={`v12-equip-inscription-${ins.inscriptionId}`}
                            disabled={!canEquipThis}
                            title={
                              isTerminalReadOnly
                                ? '终局只读已锁定'
                                : !resonanceOverview.switchAllowed
                                  ? resonanceOverview.switchBlockedReason
                                  : !ins.equippable
                                    ? ins.missingReasons.join('；')
                                    : undefined
                            }
                            onClick={() => {
                              if (!canEquipThis || !onEquipResonance) return;
                              const res = onEquipResonance(slotInfo.slotId, ins.inscriptionId);
                              if (res && typeof res.message === 'string') {
                                setResonanceFeedback({ ok: Boolean(res.ok), message: res.message });
                              }
                            }}
                            className={`w-full py-1 text-[11px] font-semibold rounded-xs border transition-colors ${
                              ins.equipped
                                ? 'bg-[#182B22] text-[#67B996] border-[#67B996]/40 opacity-80 cursor-default'
                                : canEquipThis
                                  ? 'bg-[#C9A96E] text-[#111317] border-[#C9A96E] hover:bg-[#DFC18A] cursor-pointer'
                                  : 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                            }`}
                          >
                            {ins.equipped
                              ? '已装备于此槽位'
                              : !resonanceOverview.switchAllowed
                                ? '当前状态禁止切换'
                                : !ins.equippable
                                  ? '条件未满足（0消耗解锁）'
                                  : slotInfo.equippedInscriptionId
                                    ? `切换替换为【${spec.name}】（消耗0道痕）`
                                    : `装配【${spec.name}】（消耗0道痕）`}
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
                <div className="h-full bg-[#67B996] transition-all" style={{ width: `${Math.min(100, tr.pct)}%` }} />
              </div>
              <div className="text-[11px] text-[#E2C896] font-medium">当前阶段：{tr.stage.title}</div>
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
              const canRun = Boolean(!isTerminalReadOnly && status?.canExecute && onAdvanceResearch);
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
                      if (!canRun || !onAdvanceResearch) return;
                      const res = onAdvanceResearch(act.id);
                      if (res && typeof res.message === 'string') {
                        setResearchFeedback({ ok: Boolean(res.ok), message: res.message });
                      }
                    }}
                    className={`w-full px-2.5 py-1.5 text-[11px] font-semibold rounded-xs border transition-colors ${
                      canRun
                        ? 'bg-[#1E2A23] hover:bg-[#27392F] text-[#7EC8A7] border-[#67B996]/35 cursor-pointer'
                        : 'bg-[#191D26] text-[#666056] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                    }`}
                  >
                    执行研究
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* D-E-C: Five Key V12 Equipments, Crafting & Ring Protection Interaction */}
      <section
        id="v12-sec-gear"
        data-testid="v12-key-gear-panel"
        className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#E2C896]">
              第十二卷五件核心装备 · 打造、属性对比与戒孔保护交互
            </h2>
            <p className="text-[11px] text-[#9CA6B8] mt-0.5">
              严格限定 5 件正式注册装备（3 T2 + 2 T3，无第六件披风），M_gear 上限 12.5；戒孔自动优先空槽序：{keyGearOverview.ringAutoPriority.join(' → ')}，严禁自动覆盖受保护历史关键戒。
            </p>
          </div>
          <div className="text-xs font-num px-2.5 py-1 rounded-xs bg-[#10141C] border border-[#C9A96E]/30 text-[#E2C896]">
            M_gear：{keyGearOverview.mGear.toFixed(2)}× / {keyGearOverview.mGearMax} · 戒孔 {keyGearOverview.unlockedRingCount}/6
          </div>
        </div>

        {/* Ring Slots Strip */}
        <div className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-2">
          <div className="text-xs font-semibold text-[#F5EFE3]">
            当前灵戒六孔占用与保护状态（优先空槽序：{keyGearOverview.ringAutoPriority.join(' → ')}）
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px]">
            {keyGearOverview.ringSlots.map((rs) => (
              <div
                key={rs.slot}
                data-testid={`v12-ring-slot-${rs.slot}`}
                className={`p-2 rounded-xs border space-y-0.5 ${
                  !rs.unlocked
                    ? 'bg-[#0E1117] border-[#E8E2D5]/5 text-[#6A655B]'
                    : rs.isProtected
                      ? 'bg-[#251718] border-[#E07A68]/45 text-[#F5EFE3]'
                      : rs.equippedName
                        ? 'bg-[#171C26] border-[#C9A96E]/30 text-[#E8E2D5]'
                        : 'bg-[#131F1A] border-[#67B996]/35 text-[#9FD6B9]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-[10px]">
                  <span className="font-num font-semibold">{rs.slot}</span>
                  <span>
                    {!rs.unlocked ? '未解锁' : rs.isProtected ? '受保护' : rs.equippedName ? '已占用' : '安全空槽'}
                  </span>
                </div>
                <div className="truncate font-medium">
                  {!rs.unlocked ? '待突破开启' : rs.equippedName ?? '空置'}
                </div>
              </div>
            ))}
          </div>
        </div>

        {gearFeedback && (
          <div
            data-testid="v12-gear-feedback"
            className={`text-xs px-3 py-2 rounded-xs border ${
              gearFeedback.ok
                ? 'bg-[#17261F] text-[#7EC8A7] border-[#4C9A7A]/40'
                : 'bg-[#291918] text-[#E89B8C] border-[#E07A68]/40'
            }`}
          >
            {gearFeedback.message}
          </div>
        )}

        {/* 5 Key Equipment Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
          {keyGearOverview.items.map((g) => {
            const isCraftingThis =
              state.activity.type === 'crafting' && state.activity.recipeId === g.recipe.id;
            const mastery = state.mastery[g.recipe.id] ?? { level: 1, xp: 0 };
            const mBonus = getMasteryBonuses(mastery.level);
            const effDur = Math.max(0.8, g.recipe.durationSec / mBonus.speedMult);
            const craftPct = isCraftingThis && state.activity.type === 'crafting'
              ? Math.min(100, (state.activity.progressSec / effDur) * 100)
              : 0;
            const canCraft =
              !isTerminalReadOnly &&
              g.recipeAuthority.ok &&
              g.levelOk &&
              g.matsOk &&
              Boolean(onStartCraft);
            const canEquipBag =
              !isTerminalReadOnly &&
              Boolean(g.bagItemUid) &&
              state.realmIndex >= (g.item.reqRealmIndex ?? 29) &&
              Boolean(onEquipItem);

            return (
              <div
                key={g.itemId}
                data-testid={`v12-key-gear-${g.itemId}`}
                className={`p-3.5 rounded-xs border space-y-2.5 flex flex-col justify-between ${
                  g.equippedSlot
                    ? 'bg-[#15201B] border-[#67B996]/45'
                    : 'bg-[#11141B] border-[#E8E2D5]/12'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span
                        className="text-sm font-bold"
                        style={{ color: RARITY_META[g.item.rarity]?.color ?? '#E2C896' }}
                      >
                        {g.item.name}
                      </span>
                      <span className="ml-2 text-[10px] px-1.5 py-0.5 rounded-xs bg-[#1C212C] text-[#E2C896]">
                        {g.tierLabel} · {g.isRing ? '戒孔' : SLOT_LABELS[g.item.slot!]}
                      </span>
                    </div>
                    <div className="text-[11px] font-num">
                      {g.equippedSlot ? (
                        <span className="text-[#67B996] font-semibold">
                          已穿戴于【{g.equippedSlotLabel} ({g.equippedSlot})】
                        </span>
                      ) : g.bagCount > 0 ? (
                        <span className="text-[#E2C896]">行囊持有 ×{g.bagCount}</span>
                      ) : (
                        <span className="text-[#8E8677]">尚未拥有</span>
                      )}
                    </div>
                  </div>

                  <p className="text-[11px] text-[#9FD6B9] leading-relaxed">{g.mechanismEffectText}</p>

                  {/* Stat Comparison vs Currently Equipped */}
                  <div className="p-2 bg-[#0D1017] border border-[#E8E2D5]/8 rounded-xs space-y-1">
                    <div className="text-[10px] text-[#A8A090]">
                      属性与当前槽位（{g.compareSlotLabel}：{g.currentlyEquippedItemName ?? '空置'}
                      {g.currentlyEquippedProtected ? ' · 受保护关键戒' : ''}）对比：
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-[10px] font-num">
                      {g.statDiffs.map((d) => (
                        <div key={d.label} className="flex items-center justify-between gap-1">
                          <span className="text-[#8E8677]">{d.label}</span>
                          <span>
                            <span className="text-[#E8E2D5]">{d.candidateText}</span>{' '}
                            <span
                              className={
                                d.neutral
                                  ? 'text-[#8E8677]'
                                  : d.positive
                                    ? 'text-[#67B996]'
                                    : 'text-[#E07A68]'
                              }
                            >
                              ({d.deltaText})
                            </span>
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Official Recipe, Materials & Authority Prerequisites */}
                  <div className="p-2 bg-[#0D1017] border border-[#E8E2D5]/8 rounded-xs space-y-1 text-[11px]">
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-semibold text-[#D6CEBE]">配方：{g.recipe.name}</span>
                      <span className="font-num text-[10px] text-[#A8A090]">
                        炼器 Lv.{g.recipe.reqLevel}（当前 Lv.{g.forgingSkillLevel}） · 权能 {g.recipe.requiredV12Authority}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-3 gap-y-1 font-num text-[11px]">
                      {g.ingredients.map((ing) =>
                        !ing.ok && onGoToItemSource ? (
                          <button
                            key={ing.itemId}
                            type="button"
                            onClick={() => onGoToItemSource(ing.itemId)}
                            className="text-[#E07A68] hover:text-[#F2A090] underline underline-offset-2 cursor-pointer"
                          >
                            {ing.name} {ing.have}/{ing.required}
                          </button>
                        ) : (
                          <span key={ing.itemId} className={ing.ok ? 'text-[#67B996]' : 'text-[#E07A68]'}>
                            {ing.name} {ing.have}/{ing.required}
                          </span>
                        )
                      )}
                    </div>
                    {!g.recipeAuthority.ok && g.recipeAuthority.reason && (
                      <div className="text-[10px] text-[#E07A68]">前置未满足：{g.recipeAuthority.reason}</div>
                    )}
                    {!g.levelOk && (
                      <div className="text-[10px] text-[#E07A68]">
                        需炼器达到 Lv.{g.recipe.reqLevel}（当前 Lv.{g.forgingSkillLevel}）
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  {isCraftingThis && (
                    <div className="h-1.5 bg-[#0A0C10] rounded-xs overflow-hidden">
                      <div
                        className="h-full bg-[#C9A96E] transition-transform duration-100 origin-left"
                        style={{ transform: `scaleX(${craftPct / 100})` }}
                      />
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2">
                    {isCraftingThis && onStopActivity ? (
                      <button
                        type="button"
                        disabled={isTerminalReadOnly}
                        onClick={() => {
                          if (isTerminalReadOnly) return;
                          onStopActivity();
                        }}
                        className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-xs border ${
                          isTerminalReadOnly
                            ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                            : 'border-[#B84A39]/50 text-[#E08A7C] hover:bg-[#B84A39]/15 cursor-pointer'
                        }`}
                      >
                        停止锻造
                      </button>
                    ) : (
                      <button
                        type="button"
                        data-testid={`v12-craft-btn-${g.itemId}`}
                        disabled={!canCraft}
                        onClick={() => {
                          if (!canCraft || !onStartCraft) return;
                          const res = onStartCraft(g.recipe.id);
                          setGearFeedback({
                            ok: res ? res.ok : true,
                            message: res?.reason ?? `已开启炼器制作【${g.item.name}】（需 ${g.recipe.durationSec}s）。`,
                          });
                        }}
                        className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-xs transition-colors ${
                          canCraft
                            ? 'bg-[#C9A96E] hover:bg-[#DFC18A] text-[#111317] cursor-pointer'
                            : 'bg-[#1B1F2A] text-[#6E685D] opacity-50 cursor-not-allowed'
                        }`}
                      >
                        {!g.recipeAuthority.ok
                          ? `需权能 ${g.recipeAuthority.requiredLevel ?? 'P0'} 及实证`
                          : !g.levelOk
                            ? `需炼器 Lv.${g.recipe.reqLevel}`
                            : !g.matsOk
                              ? '材料不足'
                              : '开始锻造'}
                      </button>
                    )}

                    {g.bagItemUid && (
                      <button
                        type="button"
                        data-testid={`v12-equip-btn-${g.itemId}`}
                        disabled={!canEquipBag}
                        onClick={() => handleRequestEquipKeyGear(g.bagItemUid!, g.itemId)}
                        className={`flex-1 py-1.5 px-3 text-xs font-semibold rounded-xs border transition-colors ${
                          canEquipBag
                            ? g.requiresRingReplaceChoice
                              ? 'bg-[#2A2018] text-[#E2C896] border-[#C9A96E]/55 hover:bg-[#382A1E] cursor-pointer'
                              : 'bg-[#1E2A23] text-[#7EC8A7] border-[#67B996]/45 hover:bg-[#27382F] cursor-pointer'
                            : 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                        }`}
                      >
                        {g.requiresRingReplaceChoice
                          ? '选择戒孔替换穿戴'
                          : g.ringAutoTargetSlot
                            ? `穿戴至空槽 ${g.ringAutoTargetSlot}`
                            : '穿戴此装备'}
                      </button>
                    )}

                    {g.equippedSlot && onUnequipSlot && (
                      <button
                        type="button"
                        data-testid={`v12-unequip-btn-${g.itemId}`}
                        disabled={isTerminalReadOnly}
                        onClick={() => {
                          if (isTerminalReadOnly) return;
                          onUnequipSlot(g.equippedSlot!);
                          setGearFeedback({
                            ok: true,
                            message: `已从【${g.equippedSlotLabel}】卸下【${g.item.name}】。`,
                          });
                        }}
                        className={`py-1.5 px-3 text-xs rounded-xs border ${
                          isTerminalReadOnly
                            ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                            : 'border-[#E8E2D5]/15 text-[#A8A090] hover:text-[#E07A68] cursor-pointer'
                        }`}
                      >
                        卸下
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* D-E-E: V12 Gathering Byproduct & Material Ledger */}
      <section
        id="v12-sec-gather"
        data-testid="v12-gathering-ledger-panel"
        className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#E2C896]">
              第十二卷采集副产与材料账本（只读统计 · 正常生产触发）
            </h2>
            <p className="text-[11px] text-[#9CA6B8] mt-0.5">
              在线与离线共享同一 20% 确定性副产余数计数器（每满 5 次有效 V12 采集析出 1 份合法副产，绝不产出 L2 样本或道痕）。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-num">
            <span className="px-2.5 py-1 rounded-xs bg-[#10141C] border border-[#E8E2D5]/12 text-[#F5EFE3]">
              V12 采集次数：{gatherLedger.totalV12Gathers}
            </span>
            <span
              data-testid="v12-byproduct-progress-badge"
              className="px-2.5 py-1 rounded-xs bg-[#10141C] border border-[#67B996]/35 text-[#67B996]"
            >
              副产余数进度：{gatherLedger.byproductProgress} / {gatherLedger.byproductInterval}
            </span>
            <span className="px-2.5 py-1 rounded-xs bg-[#10141C] border border-[#C9A96E]/35 text-[#E2C896]">
              余痕精魄：{gatherLedger.residueCount}
            </span>
          </div>
        </div>

        {/* 5-step Byproduct Remainder Meter + Records Summary */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <div className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#F5EFE3]">20% 副产余数进度</span>
              <span className={gatherLedger.abyssMinerEquipped ? 'text-[#67B996]' : 'text-[#D5A36A]'}>
                {gatherLedger.abyssMinerEquipped ? '玄渊析矿印已激活' : '未装备玄渊析矿印'}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5" data-testid="v12-byproduct-meter">
              {[0, 1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className={`h-2.5 rounded-xs border ${
                    idx < gatherLedger.byproductProgress
                      ? 'bg-[#67B996] border-[#67B996]'
                      : 'bg-[#171C26] border-[#E8E2D5]/10'
                  }`}
                />
              ))}
            </div>
            <div className="text-[10px] text-[#9CA6B8]">
              当前累计 {gatherLedger.byproductProgress} / 5 次；满 5 次自动进位 +1 合法副产并归零余数（禁止手动修改）。
            </div>
          </div>

          <div className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1.5">
            <div className="text-xs font-semibold text-[#E2C896]">主产物获取记录</div>
            {gatherLedger.mainOutputs.length === 0 ? (
              <div className="text-[11px] text-[#7C766A]">暂未记录 V12 主产物采集。</div>
            ) : (
              <div className="space-y-1 text-[11px] font-num">
                {gatherLedger.mainOutputs.map((m) => (
                  <div key={m.itemId} className="flex items-center justify-between">
                    <span className="text-[#D6CEBE]">{m.name}</span>
                    <span className="text-[#E2C896]">累计 +{m.count}（库存 {m.currentOwned}）</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1.5">
            <div className="text-xs font-semibold text-[#67B996]">已获取副产物与稀有发现</div>
            {gatherLedger.byproducts.length === 0 && gatherLedger.rareDrops.length === 0 ? (
              <div className="text-[11px] text-[#7C766A]">暂无共鸣副产物或稀有碎片记录。</div>
            ) : (
              <div className="space-y-1 text-[11px] font-num">
                {gatherLedger.byproducts.map((b) => (
                  <div key={`bp_${b.itemId}`} className="flex items-center justify-between">
                    <span className="text-[#9FD6B9]">[共鸣副产] {b.name}</span>
                    <span className="text-[#67B996]">+{b.count}（库存 {b.currentOwned}）</span>
                  </div>
                ))}
                {gatherLedger.rareDrops.map((r) => (
                  <div key={`rd_${r.itemId}`} className="flex items-center justify-between">
                    <span className="text-[#DFD3FA]">[稀有发现] {r.name}</span>
                    <span className="text-[#C8B2F5]">+{r.count}（库存 {r.currentOwned}）</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {gatherFeedback && (
          <div
            data-testid="v12-gather-feedback"
            className={`text-xs px-3 py-2 rounded-xs border ${
              gatherFeedback.ok
                ? 'bg-[#17261F] text-[#7EC8A7] border-[#4C9A7A]/40'
                : 'bg-[#291918] text-[#E89B8C] border-[#E07A68]/40'
            }`}
          >
            {gatherFeedback.message}
          </div>
        )}

        {/* 7 Official V12 Gathering Triggers */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2">
          {gatherLedger.actions.map((entry) => {
            const canStart =
              !isTerminalReadOnly &&
              entry.access.ok &&
              entry.skillOk &&
              Boolean(onStartGather);
            return (
              <div
                key={entry.action.id}
                data-testid={`v12-gather-action-${entry.action.id}`}
                className={`p-2.5 rounded-xs border flex flex-col justify-between gap-2 ${
                  entry.isRunning
                    ? 'bg-[#1B212C] border-[#C9A96E]'
                    : 'bg-[#10141C] border-[#E8E2D5]/10'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-1 text-xs">
                    <span className="font-semibold text-[#F5EFE3] truncate">{entry.action.name}</span>
                    <span className="text-[10px] font-num text-[#8E8677] shrink-0">
                      {SKILLS[entry.action.skillId]?.name} Lv.{entry.action.reqLevel}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#9CA6B8]">
                    区域：{entry.mapName} · 主产：{entry.outputName}（库存 {entry.outputOwned}）
                  </div>
                  {!entry.access.ok && entry.access.reason && (
                    <div className="text-[10px] text-[#E07A68]">{entry.access.reason}</div>
                  )}
                  {entry.access.ok && !entry.skillOk && (
                    <div className="text-[10px] text-[#E07A68]">
                      需 {SKILLS[entry.action.skillId]?.name} Lv.{entry.action.reqLevel}（当前 Lv.{entry.skillLevel}）
                    </div>
                  )}
                </div>
                {entry.isRunning && onStopActivity ? (
                  <button
                    type="button"
                    disabled={isTerminalReadOnly}
                    onClick={() => {
                      if (isTerminalReadOnly) return;
                      onStopActivity();
                    }}
                    className={`w-full py-1 text-[11px] font-semibold rounded-xs border ${
                      isTerminalReadOnly
                        ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                        : 'border-[#B84A39]/50 text-[#E08A7C] hover:bg-[#B84A39]/15 cursor-pointer'
                    }`}
                  >
                    采集中 · 点击停止
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!canStart}
                    onClick={() => {
                      if (!canStart || !onStartGather) return;
                      const res = onStartGather(entry.action.id);
                      setGatherFeedback({
                        ok: res ? res.ok : true,
                        message: res?.reason ?? `已开启正常生产采集【${entry.action.name}】。`,
                      });
                    }}
                    className={`w-full py-1 text-[11px] font-semibold rounded-xs transition-colors ${
                      canStart
                        ? 'bg-[#C9A96E] hover:bg-[#DFC18A] text-[#111317] cursor-pointer'
                        : 'bg-[#191D26] text-[#6E685D] opacity-50 cursor-not-allowed'
                    }`}
                  >
                    {!entry.access.ok
                      ? `需权能 ${entry.access.requiredLevel ?? 'P0'} 及地图解锁`
                      : !entry.skillOk
                        ? `需技能 Lv.${entry.action.reqLevel}`
                        : '开始正常采集'}
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Material Usage & Craftable Recipe Guide */}
        <div className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-2">
          <div className="text-xs font-semibold text-[#F5EFE3]">
            主要材料用途与可制作配方明细
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
            {gatherLedger.materialUsageGuide.map((mat) => (
              <div key={mat.itemId} className="p-2 bg-[#141821] border border-[#E8E2D5]/8 rounded-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#E2C896]">{mat.name}</span>
                  <span className="font-num text-[#67B996]">库存 {mat.owned}</span>
                </div>
                <div className="text-[10px] text-[#8E8677]">{mat.sourceHint}</div>
                {mat.usedInRecipes.length > 0 && (
                  <div className="text-[10px] text-[#C5BDAE] space-y-0.5">
                    {mat.usedInRecipes.map((r) => (
                      <div key={r.recipeId} className="flex items-center justify-between gap-1">
                        <span className="truncate">
                          配方：{r.recipeName} (×{r.requiredCount})
                        </span>
                        <span className={r.authorityOk && r.matsOk ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                          {r.authorityOk && r.matsOk
                            ? '可制作'
                            : r.authorityOk
                              ? '缺材'
                              : `需${r.requiredAuthority ?? 'P0'}`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                {mat.usedInResearch.length > 0 && (
                  <div className="text-[10px] text-[#9EB2EC]">
                    研究：{mat.usedInResearch.map((ur) => `${ur.actionLabel}(×${ur.requiredCount})`).join('、')}
                  </div>
                )}
                {mat.usedInRecipes.length === 0 && mat.usedInResearch.length === 0 && (
                  <div className="text-[10px] text-[#7C766A]">预留单向承接材料（无逆向或打造消耗）</div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* IMPL-C: Outer Plateau L2 Resources, Pending Entitlements, Collections & 7-Chapter Completion */}
      <section
        data-testid="v12-c03-overview-panel"
        className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#E2C896]">
              高原外围七章进程、原初 L2 持续采样与万古纪元收藏图鉴
            </h2>
            <p className="text-[11px] text-[#9CA6B8] mt-0.5">
              外围支线、遗物与收藏成就严格与主线及 XII-17 入口解耦；仅于真实探索与支线领奖后收录。
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-num">
            <span className="px-2.5 py-1 rounded-xs bg-[#11141B] border border-[#C9A96E]/35 text-[#E2C896]">
              L2 样本持有：{l2Count} / 199
            </span>
            <span className="px-2.5 py-1 rounded-xs bg-[#11141B] border border-[#67B996]/35 text-[#67B996]">
              外围遗物：{c03Collection.collectedRelicCount} / {c03Collection.totalRelicCount}
            </span>
          </div>
        </div>

        {/* Pending Entitlements Backfill */}
        {c03PendingOverview.hasPendingClaims && (
          <div
            data-testid="v12-c03-pending-box"
            className="p-3 bg-[#16241D] border border-[#4C9A7A]/45 rounded-xs flex flex-wrap items-center justify-between gap-2 text-xs"
          >
            <div className="text-[#9FD6B9] space-y-0.5">
              <div className="font-semibold">检测到已完成合法来源的待补发权益：</div>
              <div className="text-[11px] font-num">
                {c03PendingOverview.totalPendingL2Qty > 0 &&
                  `待补发 L2 样本×${c03PendingOverview.totalPendingL2Qty}（${c03PendingOverview.pendingL2Sources.length} 处来源） `}
                {c03PendingOverview.pendingRelicSources.length > 0 &&
                  `待收录支线遗物×${c03PendingOverview.pendingRelicSources.length} 件`}
              </div>
            </div>
            {onClaimC03Pending && (
              <button
                type="button"
                data-testid="v12-c03-claim-pending-btn"
                disabled={isTerminalReadOnly}
                onClick={() => {
                  if (isTerminalReadOnly) return;
                  onClaimC03Pending();
                }}
                className="px-3 py-1.5 text-xs font-semibold bg-[#4C9A7A] text-[#0D1114] disabled:opacity-45 rounded-xs cursor-pointer"
              >
                一键补领待结算权益
              </button>
            )}
          </div>
        )}

        {/* 3 Continuous L2 Nodes Status */}
        <div className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-2">
          <div className="text-xs font-semibold text-[#F5EFE3]">
            三处原初 L2 持续采样点（冷却均自探索完成后起算，无理论保底时薪）
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
            {Array.from(VOLUME12_C03_L2_CONTINUOUS_NODE_IDS).map((nId) => {
              const cfg = VOLUME12_C03_NODE_MAP[nId];
              const repCfg = VOLUME12_C03_REPEAT_NODE_MAP[nId];
              const runtimeDef = resolveExplorationNode(nId);
              const cd = getV12C03RepeatNodeCooldownState(state, nId, deterministicNow);
              const prereq = runtimeDef ? isNodePrereqMet(state, runtimeDef, { ignoreOnMap: true }) : { ok: false, missingReasons: ['未配置'] };
              const l2QtyText = Array.isArray(repCfg?.l2PerRun)
                ? `${repCfg.l2PerRun[0]}–${repCfg.l2PerRun[1]}`
                : String(repCfg?.l2PerRun ?? 1);
              return (
                <div
                  key={nId}
                  data-testid={`v12-c03-l2-node-${nId}`}
                  className="p-2.5 bg-[#141821] border border-[#E8E2D5]/8 rounded-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-1 font-semibold text-[#E2C896]">
                    <span>{cfg?.key} · {cfg?.name ?? nId}</span>
                    <span className="font-num text-[#67B996]">单次 {l2QtyText} 份</span>
                  </div>
                  <div className="text-[10px] text-[#9CA6B8] font-num">
                    探索耗时 {repCfg?.durationSec ?? 0}s · 冷却 {repCfg?.cooldownSec ?? 0}s
                  </div>
                  <div className="text-[10px]">
                    {!prereq.ok ? (
                      <span className="text-[#E07A68]">前置未满足：{prereq.missingReasons[0]}</span>
                    ) : cd.remainingSec > 0 ? (
                      <span className="text-[#E5A95E] font-num">冷却剩余：{cd.remainingSec}s</span>
                    ) : (
                      <span className="text-[#67B996]">已解锁 · 当前可前往对应地图采样</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 7 Chapters Distinction */}
        <div className="p-3 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-2">
          <div className="text-xs font-semibold text-[#F5EFE3]">
            外围七章完成度分类（主线必要 vs 可选支线 / 隐藏 / 重复）
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-[11px]">
            {VOLUME12_C03_CHAPTER_META.map((ch) => {
              const snap = getV12C03MainQuestProgressSnapshot(state, ch.questId);
              const chNodes = Object.values(VOLUME12_C03_NODE_MAP).filter((n) => n.mapId === ch.mapId);
              const doneByType = (t: 'main' | 'side' | 'hidden' | 'repeat') => {
                const list = chNodes.filter((n) => n.type === t);
                return {
                  done: list.filter((n) => isV12C03NodeCompleted(state, n.nodeId)).length,
                  total: list.length,
                };
              };
              const mStat = doneByType('main');
              const sStat = doneByType('side');
              const hStat = doneByType('hidden');
              const rStat = doneByType('repeat');
              return (
                <div key={ch.mapId} className="p-2 bg-[#141821] border border-[#E8E2D5]/8 rounded-xs space-y-1 font-num">
                  <div className="font-semibold text-[#E2C896]">{ch.chapterTitle}</div>
                  <div className="text-[10px] text-[#C8C0B0]">
                    [主线必要] 节点 {mStat.done}/{mStat.total} · 目标 {snap?.totalCompletedCount ?? 0}/{snap?.totalObjectiveCount ?? 0}
                  </div>
                  <div className="text-[10px] text-[#8E8677]">
                    [可选] 支线 {sStat.done}/{sStat.total} · 隐藏 {hStat.done}/{hStat.total} · 重复首次 {rStat.done}/{rStat.total}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 14 Relics + 3 Achievements + 2 Titles */}
        <div className="space-y-3" data-testid="v12-c03-collection-section">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
            {c03Collection.achievements.map((ach) => (
              <div
                key={ach.config.achievementId}
                className={`p-2.5 rounded-xs border space-y-1 ${
                  ach.rewarded
                    ? 'bg-[#15241D] border-[#4C9A7A]/45 text-[#CDECE0]'
                    : 'bg-[#10141C] border-[#E8E2D5]/10 text-[#C8C0B0]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-semibold">
                  <span>{ach.config.name}</span>
                  <span className="font-num text-[#E2C896]">
                    {ach.progressCount}/{ach.config.requiredCount} · +{formatCompactCn(ach.config.copper)} 铜钱
                  </span>
                </div>
                <div className="text-[10px] opacity-85">{ach.config.description}</div>
                <div className="text-[10px]">
                  {ach.rewarded ? '✓ 已达成并一次性结算' : '未达成（仅合法收录遗物后解锁）'}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
            {c03Collection.titles.map((t) => (
              <div
                key={t.config.titleId}
                className={`p-2 rounded-xs border flex items-center justify-between gap-2 ${
                  t.unlocked
                    ? 'bg-[#19231E] border-[#C9A96E]/45 text-[#F5EFE3]'
                    : 'bg-[#10141C] border-[#E8E2D5]/10 text-[#8E8677]'
                }`}
              >
                <div>
                  <span className="font-semibold text-[#E2C896]">【{t.config.name}】</span>
                  <span className="text-[10px] ml-1.5">零属性纪念称号 · {t.config.source}</span>
                </div>
                <span className="shrink-0 font-num">
                  {t.equipped ? '已佩戴' : t.unlocked ? '已解锁' : '未解锁'}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
            {c03Collection.relics.map((rel) => (
              <div
                key={rel.config.relicId}
                data-testid={`v12-c03-relic-${rel.config.relicId}`}
                className={`p-2 rounded-xs border space-y-0.5 ${
                  rel.collected
                    ? 'bg-[#141E1A] border-[#4C9A7A]/40 text-[#E8E2D5]'
                    : 'bg-[#10141C] border-[#E8E2D5]/8 text-[#7C766A]'
                }`}
              >
                <div className="flex items-center justify-between gap-1 font-semibold">
                  <span>{rel.collected ? rel.config.name : `未收录遗珍（${rel.config.mapKey}区）`}</span>
                  <span>{rel.collected ? '✓ 已收藏' : '未收藏'}</span>
                </div>
                <div className="text-[10px]">
                  {rel.collected
                    ? rel.config.description
                    : `来源：完成对应独立支线（${rel.config.sourceQuestId}）首次领奖后收录`}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stage XII-CONTENT-04 Core Five-Map Progress, Pending Backfill & Collection UI (IMPL-C) */}
      {(() => {
        const c04PendingOverview = getV12C04PendingEntitlementsOverview(state);
        const c04Collection = getV12C04CollectionOverview(state);
        const c04Challenges = getV12C04AllChapterChallengeStatuses(state);
        const c04PrepCount = v12?.c04PrepFlags?.length ?? 0;
        const c04SolvedPuzzles = VOLUME12_C04_PUZZLES.filter((p) =>
          isV12C04PuzzleSolved(state, p.puzzleId)
        ).length;
        const c04AchievedCount = c04Collection.achievements.filter((a) => a.rewarded).length;
        return (
          <section
            data-testid="v12-c04-overview-section"
            className="p-4 bg-[#151921] border border-[#C9A96E]/35 rounded-xs space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold text-[#F5EFE3]">
                  高原核心五图总览（XII-17～XII-21 · 万帝归寂、核心图鉴与终局前置）
                </h2>
                <p className="text-[11px] text-[#9CA6B8] mt-0.5">
                  86 探索节点、10 座机关、12 条独立支线、13 套首领机制及 12 件核心收藏已全面激活；所有支线与收藏不阻塞主线或 P5–P7 权能。
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs font-num">
                <span className="px-2.5 py-1 rounded-xs bg-[#11141B] border border-[#C9A96E]/35 text-[#E2C896]">
                  L2 样本持有：{l2Count} / 199
                </span>
                <span className="px-2.5 py-1 rounded-xs bg-[#11141B] border border-[#C9A96E]/35 text-[#E2C896]">
                  机关：{c04SolvedPuzzles} / {VOLUME12_C04_PUZZLES.length}
                </span>
                <span className="px-2.5 py-1 rounded-xs bg-[#11141B] border border-[#67B996]/35 text-[#67B996]">
                  战前准备：{c04PrepCount} 项
                </span>
                <span className="px-2.5 py-1 rounded-xs bg-[#11141B] border border-[#67B996]/35 text-[#67B996]">
                  核心遗物：{c04Collection.collectedRelicCount} / {c04Collection.totalRelicCount} · 成就 {c04AchievedCount} / {c04Collection.achievements.length}
                </span>
              </div>
            </div>

            {c04PendingOverview.hasPendingClaims && (
              <div
                data-testid="v12-c04-pending-box"
                className="p-3 bg-[#16241D] border border-[#4C9A7A]/45 rounded-xs space-y-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[#9FD6B9] space-y-0.5">
                    <div className="font-semibold">检测到核心五图已完成合法来源的待补领权益：</div>
                    <div className="text-[11px] font-num">
                      {c04PendingOverview.totalPendingL2Qty > 0 &&
                        `待补发 L2 样本×${c04PendingOverview.totalPendingL2Qty}（${c04PendingOverview.pendingL2Items.length} 处来源） `}
                      {c04PendingOverview.pendingRelicItems.length > 0 &&
                        `待收录核心支线遗物×${c04PendingOverview.pendingRelicItems.length} 件`}
                    </div>
                  </div>
                  {onClaimC04Pending && (
                    <button
                      type="button"
                      data-testid="v12-c04-claim-pending-btn"
                      disabled={isTerminalReadOnly}
                      onClick={() => {
                        if (isTerminalReadOnly) return;
                        onClaimC04Pending();
                      }}
                      className="px-3 py-1.5 text-xs font-semibold bg-[#4C9A7A] text-[#0D1114] disabled:opacity-45 rounded-xs cursor-pointer"
                    >
                      一键补领核心待结算权益
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1.5 text-[11px]">
                  {c04PendingOverview.pendingL2Items.map((item) => (
                    <div
                      key={item.settlementSourceId}
                      className="px-2.5 py-1.5 bg-[#101A15] border border-[#4C9A7A]/30 rounded-xs flex items-center justify-between gap-2"
                    >
                      <span className="text-[#CDECE0]">
                        [{item.displayIndex}] {item.title} · 原初 L2×{item.qty}
                      </span>
                      {onClaimC04Pending && (
                        <button
                          type="button"
                          data-testid={`v12-c04-claim-source-${item.settlementSourceId}`}
                          disabled={isTerminalReadOnly}
                          onClick={() => {
                            if (isTerminalReadOnly) return;
                            onClaimC04Pending(item.settlementSourceId);
                          }}
                          className="px-2 py-0.5 text-[10px] font-semibold bg-[#4C9A7A] text-[#0D1114] disabled:opacity-45 rounded-xs cursor-pointer shrink-0"
                        >
                          补领
                        </button>
                      )}
                    </div>
                  ))}
                  {c04PendingOverview.pendingRelicItems.map((item) => (
                    <div
                      key={item.settlementSourceId}
                      className="px-2.5 py-1.5 bg-[#101A15] border border-[#4C9A7A]/30 rounded-xs flex items-center justify-between gap-2"
                    >
                      <span className="text-[#CDECE0]">
                        遗物【{item.relicName}】· {item.questTitle}
                      </span>
                      {onClaimC04Pending && (
                        <button
                          type="button"
                          data-testid={`v12-c04-claim-source-${item.settlementSourceId}`}
                          disabled={isTerminalReadOnly}
                          onClick={() => {
                            if (isTerminalReadOnly) return;
                            onClaimC04Pending(item.settlementSourceId);
                          }}
                          className="px-2 py-0.5 text-[10px] font-semibold bg-[#4C9A7A] text-[#0D1114] disabled:opacity-45 rounded-xs cursor-pointer shrink-0"
                        >
                          收录
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2 text-[11px]">
              {VOLUME12_C04_CHAPTER_META.map((ch) => {
                const snap = getV12C04MainQuestProgressSnapshot(state, ch.mainQuestId);
                const chNodes = Object.values(VOLUME12_C04_NODE_MAP).filter((n) => n.mapId === ch.mapId);
                const doneByType = (t: 'main' | 'side' | 'hidden' | 'repeat') => {
                  const list = chNodes.filter((n) => n.nodeType === t);
                  return {
                    done: list.filter((n) => isV12C04NodeCompleted(state, n.nodeId)).length,
                    total: list.length,
                  };
                };
                const mStat = doneByType('main');
                const sStat = doneByType('side');
                const hStat = doneByType('hidden');
                const rStat = doneByType('repeat');
                const unlocked = state.unlockedMaps.includes(ch.mapId);
                return (
                  <div
                    key={ch.mapId}
                    data-testid={`v12-c04-chapter-${ch.mapId}`}
                    className="p-2.5 bg-[#141821] border border-[#E8E2D5]/10 rounded-xs space-y-1.5 font-num"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-[#E2C896]">
                        {ch.mapCode} · {ch.chapterTitle}
                      </span>
                      <span className="text-[10px] text-[#8E8677]">{ch.minAuthority}</span>
                    </div>
                    <div className="text-[10px] text-[#C8C0B0]">
                      [主线] 节点 {mStat.done}/{mStat.total} · 目标 {snap?.totalCompletedCount ?? 0}/{snap?.totalObjectiveCount ?? 0}
                    </div>
                    <div className="text-[10px] text-[#8E8677]">
                      [可选] 支线 {sStat.done}/{sStat.total} · 隐藏 {hStat.done}/{hStat.total} · 重复首次 {rStat.done}/{rStat.total}
                    </div>
                    {unlocked && (
                      <button
                        type="button"
                        onClick={() => onTravelMap(ch.mapId)}
                        className="w-full mt-1 py-1 text-[10px] bg-[#1E2430] hover:bg-[#C9A96E] text-[#E2C896] hover:text-[#111317] border border-[#C9A96E]/35 rounded-xs cursor-pointer transition-colors"
                      >
                        前往{ch.productionName}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]" data-testid="v12-c04-challenges-row">
              {c04Challenges.map((chg) => (
                <div
                  key={chg.config!.challengeId}
                  data-testid={`v12-c04-challenge-${chg.config!.challengeId}`}
                  className={`p-2.5 rounded-xs border space-y-1 ${
                    chg.cleared
                      ? 'bg-[#15241D] border-[#4C9A7A]/45 text-[#CDECE0]'
                      : 'bg-[#10141C] border-[#E8E2D5]/10 text-[#F5EFE3]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 font-semibold">
                    <span>{chg.config!.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-xs ${
                        chg.cleared
                          ? 'bg-[#1E352A] text-[#7EC8A7]'
                          : 'bg-[#242934] text-[#E2C896]'
                      }`}
                    >
                      {chg.cleared ? '✓ 已达成' : '挑战已激活'}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#9CA6B8] font-num">
                    进度：{chg.defeatedTargetCount} / {chg.requiredTargetCount} · 不阻塞主线与权能晋升
                  </div>
                </div>
              ))}
            </div>

            {/* 12 Relics (Grouped by 5 Maps) + 3 Achievements + 2 Titles */}
            <div className="space-y-3 pt-1" data-testid="v12-c04-collection-section">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[11px]">
                {c04Collection.achievements.map((ach) => (
                  <div
                    key={ach.achievementId}
                    data-testid={`v12-c04-ach-${ach.achievementId}`}
                    className={`p-2.5 rounded-xs border space-y-1 ${
                      ach.rewarded
                        ? 'bg-[#15241D] border-[#4C9A7A]/45 text-[#CDECE0]'
                        : 'bg-[#10141C] border-[#E8E2D5]/10 text-[#C8C0B0]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-semibold">
                      <span>{ach.name}</span>
                      <span className="font-num text-[#E2C896]">
                        {Math.min(c04Collection.collectedRelicCount, ach.requiredRelicCount)}/{ach.requiredRelicCount} · +{formatCompactCn(ach.rewardCopper)} 铜钱
                      </span>
                    </div>
                    <div className="text-[10px] opacity-85">{ach.description}</div>
                    <div className="text-[10px]">
                      {ach.rewarded ? '✓ 已达成并一次性结算' : '未达成（仅合法收录核心遗物后解锁）'}
                    </div>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                {c04Collection.titles.map((t) => (
                  <div
                    key={t.titleId}
                    data-testid={`v12-c04-title-${t.titleId}`}
                    className={`p-2 rounded-xs border flex items-center justify-between gap-2 ${
                      t.unlocked
                        ? 'bg-[#19231E] border-[#C9A96E]/45 text-[#F5EFE3]'
                        : 'bg-[#10141C] border-[#E8E2D5]/10 text-[#8E8677]'
                    }`}
                  >
                    <div>
                      <span className="font-semibold text-[#E2C896]">【{t.name}】</span>
                      <span className="text-[10px] ml-1.5">{t.unlockSummary}</span>
                    </div>
                    <span className="shrink-0 font-num">
                      {t.equipped ? '已佩戴' : t.unlocked ? '已解锁' : '未解锁'}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                {VOLUME12_C04_CHAPTER_META.map((ch) => {
                  const mapRelics = c04Collection.relics.filter((r) => r.mapId === ch.mapId);
                  return (
                    <div key={ch.mapId} className="space-y-1">
                      <div className="text-[11px] font-semibold text-[#C9A96E]">
                        {ch.mapCode} · {ch.chapterTitle} 核心遗物（{mapRelics.filter((r) => r.collected).length}/{mapRelics.length}）
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
                        {mapRelics.map((rel) => (
                          <div
                            key={rel.relicId}
                            data-testid={`v12-c04-relic-${rel.relicId}`}
                            className={`p-2 rounded-xs border space-y-0.5 ${
                              rel.collected
                                ? 'bg-[#141E1A] border-[#4C9A7A]/40 text-[#E8E2D5]'
                                : 'bg-[#10141C] border-[#E8E2D5]/8 text-[#7C766A]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1 font-semibold">
                              <span>
                                {rel.collected ? rel.name : `未收录核心遗物（${ch.mapCode}）`}
                              </span>
                              <span>
                                {rel.collected ? '✓ 已收藏' : rel.pendingClaim ? '可补领' : '未收藏'}
                              </span>
                            </div>
                            <div className="text-[10px]">
                              {rel.collected
                                ? rel.description
                                : `来源：完成独立支线（${rel.sourceQuestId}）首次领奖后收录`}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })()}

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

      {/* D-E-F: Ten Fiends / Anlan / 10 Ancestors / Live Boss Phase & Final Altar Control */}
      <div
        id="v12-sec-endgame"
        data-testid="v12-endgame-panel"
        className="p-4 bg-[#151921] border border-[#C9A96E]/25 rounded-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#F5EFE3]">
              十凶 · 安澜 · 十大始祖 · 当前 Boss 阶段与 XII-24 终极破源控制
            </h2>
            <p className="text-[11px] text-[#9CA6B8]">
              严格只读展示实证战斗与终局状态，禁止跳过前置或通过 UI 篡改击杀/结局状态。
            </p>
          </div>
          <span className="text-xs text-[#A8A090] font-num">
            十凶：{endgameOverview.tenFiendsDefeatedCount} / {VOLUME12_TEN_FIEND_IDS.length} · 始祖压制：
            {endgameOverview.suppressedAncestorCount} / 10 · 彻底寂灭：{endgameOverview.terminatedAncestorCount} / 10
          </span>
        </div>

        {/* Live Boss Phase & η_mech Readout + Anlan + 6 Sage Marks */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-[11px]">
          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="font-semibold text-[#E2C896]">当前首领战斗与机制阶段</div>
            {endgameOverview.activeBossCombat.inCombat ? (
              <>
                <div className="text-[#F5EFE3] font-semibold">
                  交战目标：{endgameOverview.activeBossCombat.monsterName}
                  {endgameOverview.activeBossCombat.phaseIndex !== null
                    ? `（第 ${endgameOverview.activeBossCombat.phaseIndex} 阶段）`
                    : ''}
                </div>
                {endgameOverview.activeBossCombat.shieldMaxHp > 0 && (
                  <div className="font-num text-[#E5A95E]">
                    阶段护盾：{formatCompactCn(endgameOverview.activeBossCombat.shieldHp)} /{' '}
                    {formatCompactCn(endgameOverview.activeBossCombat.shieldMaxHp)}
                  </div>
                )}
                {endgameOverview.activeBossCombat.mechFactor && (
                  <div className="font-num text-[#9FD6B9]">
                    η_mech：攻势 {endgameOverview.activeBossCombat.mechFactor.offenseMult.toFixed(2)}× · 承伤{' '}
                    {endgameOverview.activeBossCombat.mechFactor.defenseTakenMult.toFixed(2)}×
                    {endgameOverview.activeBossCombat.ancestorAttenuationActive ? ' · 镇祖印15%削弱生效' : ''}
                  </div>
                )}
              </>
            ) : (
              <div className="text-[#8E8677]">
                当前未在 XII 战斗中（可前往 XII-16/19/22/23/24 或古地府迎战）。
              </div>
            )}
          </div>

          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="font-semibold text-[#E2C896]">安澜两阶段与护法实证</div>
            <div className="grid grid-cols-2 gap-1 text-[10px]">
              <span className={endgameOverview.anlanStatus.xiandiDefeated ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                {endgameOverview.anlanStatus.xiandiDefeated ? '✓' : '○'} 仙帝·安澜
              </span>
              <span className={endgameOverview.anlanStatus.jidaoDefeated ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                {endgameOverview.anlanStatus.jidaoDefeated ? '✓' : '○'} 祭道·安澜
              </span>
              <span className={endgameOverview.anlanStatus.darkMarkObtained ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                {endgameOverview.anlanStatus.darkMarkObtained ? '✓' : '○'} 安澜黑暗烙印
              </span>
              <span className={endgameOverview.anlanStatus.altarProtectorCleared ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                {endgameOverview.anlanStatus.altarProtectorCleared ? '✓' : '○'} XII-22 祭坛护法
              </span>
            </div>
          </div>

          <div className="p-2.5 bg-[#10141C] border border-[#E8E2D5]/10 rounded-xs space-y-1">
            <div className="font-semibold text-[#E2C896]">
              六大先贤实证印记（{endgameOverview.sageMarks.filter((s) => s.obtained).length} / 6）
            </div>
            <div className="grid grid-cols-2 gap-1 text-[10px]">
              {endgameOverview.sageMarks.map((sm) => (
                <span key={sm.label} className={sm.obtained ? 'text-[#67B996]' : 'text-[#8E8677]'}>
                  {sm.obtained ? '✓' : '○'} {sm.label}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* 10 Ancestors Status Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
          {VOLUME12_ANCESTOR_BOSS_IDS.map((aid) => {
            const mon = MONSTERS[aid];
            const rec = v12?.ancestorsTracker[aid];
            const supCount = rec?.suppressedCount ?? 0;
            return (
              <div
                key={aid}
                className={`px-2 py-1.5 text-[11px] rounded-xs border ${
                  rec?.permanentlyTerminated
                    ? 'bg-[#13201B] border-[#67B996]/40'
                    : supCount > 0
                      ? 'bg-[#181C26] border-[#C9A96E]/30'
                      : 'bg-[#11141B] border-[#E8E2D5]/8'
                }`}
              >
                <div className="text-[#E8E2D5] truncate font-medium">{mon?.name ?? aid}</div>
                <div className="text-[10px] text-[#8E8677]">
                  {rec?.permanentlyTerminated
                    ? '已彻底寂灭'
                    : rec?.revivalObservedCount
                      ? `已压制 ${supCount} 次 · 复生 ${rec.revivalObservedCount} 次`
                      : supCount > 0
                        ? `已压制 ${supCount} 次`
                        : '待迎战'}
                </div>
              </div>
            );
          })}
        </div>

        {/* CONTENT-05 IMPL-A: terminal three-map exploration, quests, puzzles, relics, pending entitlements & 六先贤·诸世镇封 */}
        <div data-testid="v12-c05-impl-a-section" className="pt-3 border-t border-[#E8E2D5]/10 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#E8E2D5] text-xs font-semibold">终局三图 · 探索 / 支线 / 机关 / 收藏（CONTENT-05 IMPL-A）</span>
            <span className="font-num text-[11px] text-[#C9A96E]">
              探索节点 {c05Overview.nodes.completed} / {c05Overview.nodes.total} · 支线 {c05Overview.sideQuests.filter((q: any) => q.status === 'claimed').length} / {c05Overview.sideQuests.length} · 机关 {c05Overview.puzzles.filter((p: any) => p.cleared).length} / {c05Overview.puzzles.length} · 隐藏 {c05Overview.hidden.completed} / {c05Overview.hidden.total} · 遗物 {c05Overview.relics.collected} / {c05Overview.relics.total}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 text-[11px]">
            {Object.entries(c05Overview.nodes.byMap).map(([mapId, row]: any) => (
              <div key={mapId} className="px-2 py-1.5 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B]">
                <div className="text-[#D7DFEA] truncate">{VOLUME12_MAPS[mapId]?.v12MapCode ?? ''} · 探索 {row.completed} / {row.total}</div>
                <div className="text-[10px] text-[#8E8677]">主线 {row.main} · 支线 {row.side} · 隐藏 {row.hidden} · 重复 {row.repeat}</div>
              </div>
            ))}
          </div>

          <div className="text-[11px] text-[#D7DFEA] space-y-1">
            {c05Overview.mainQuests.map((mq: any) => (
              <div key={mq.questId} className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B]">
                <span className="text-[#E8E2D5]">{mq.title}</span>
                <span className="font-num text-[10px] text-[#8E8677]">
                  正式目标 {mq.objectives.filter((o: any) => o.met).length} / {mq.objectives.length}
                  {mq.allMet ? ' · 目标全达成' : ''}
                  {mq.settled ? ` · 本源属性点待领取权益 +${mq.rewardAttrPoints} 已记` : ''}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <div className="text-[11px] text-[#C9A96E]">十条独立支线（可选，不阻塞主线与真结局）</div>
            {c05Overview.sideQuests.map((sq: any) => (
              <div key={sq.questId} data-testid={`c05-side-${sq.questId}`} className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B] text-[11px]">
                <span className="text-[#E8E2D5]">{sq.title}（{sq.objectives.filter((o: any) => o.met).length}/{sq.objectives.length}）</span>
                <span className="flex items-center gap-1.5">
                  <span className="text-[10px] text-[#8E8677]">{sq.relicName ?? sq.linkedRelicId} · +{sq.rewardAttrPoints}点</span>
                  {!sq.accepted ? (
                    <button type="button" data-testid={`c05-side-accept-${sq.questId}`} disabled={isTerminalReadOnly} onClick={() => onAcceptC05SideQuest?.(sq.questId)} className="px-2 py-0.5 text-[10px] rounded-xs bg-[#1E2330] border border-[#8DA6CE]/30 text-[#D7DFEA] cursor-pointer disabled:opacity-40">接取</button>
                  ) : sq.status !== 'claimed' ? (
                    <button type="button" data-testid={`c05-side-claim-${sq.questId}`} disabled={isTerminalReadOnly || !sq.objectivesMet} onClick={() => onClaimC05SideQuest?.(sq.questId)} className="px-2 py-0.5 text-[10px] rounded-xs bg-[#2A2418] border border-[#C9A96E]/40 text-[#E8D2A4] cursor-pointer disabled:opacity-40">
                      {sq.objectivesMet ? '领取奖励' : '目标未完成'}
                    </button>
                  ) : (
                    <span className="text-[10px] text-[#67B996]">已领取 · 遗物已入藏</span>
                  )}
                </span>
              </div>
            ))}
          </div>

          <div className="space-y-1">
            <div className="text-[11px] text-[#C9A96E]">十座可选机关（41 阶段 · 全部可选，不阻塞主线与真结局）</div>
            {c05Overview.puzzles.map((p: any) => (
              <div key={p.puzzleId} data-testid={`c05-puzzle-${p.puzzleId}`} className="px-2 py-1 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B] text-[11px] space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span className="text-[#E8E2D5]">{p.code} · {p.name}（{p.completedCount}/{p.stageCount}）</span>
                  <span className="text-[10px] text-[#8E8677]">{p.cleared ? '已完整推演' : p.nextStage ? `当前第 ${p.nextStage.stage} 阶段` : ''}</span>
                </div>
                {!p.cleared && p.nextStage && (
                  <>
                    <div className="text-[10px] text-[#D7DFEA]">{p.nextStage.question}</div>
                    <div className="flex flex-wrap gap-1">
                      {p.nextStage.options.map((opt: any) => (
                        <button key={opt.key} type="button" data-testid={`c05-puzzle-opt-${p.puzzleId}-${opt.key}`} disabled={isTerminalReadOnly} onClick={() => onAnswerC05Puzzle?.(p.puzzleId, opt.key)} className="px-2 py-0.5 text-[10px] rounded-xs bg-[#1A212E] border border-[#E8E2D5]/15 text-[#E8E2D5] cursor-pointer disabled:opacity-40">
                          {opt.key}. {opt.text}
                        </button>
                      ))}
                    </div>
                    <div className="text-[10px] text-[#8E8677]">线索：{p.nextStage.clue}</div>
                  </>
                )}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px]">
            <div className="px-2 py-1.5 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B]">
              <div className="text-[#C9A96E]">十二隐藏事件</div>
              <div className="text-[10px] text-[#8E8677]">已发现 {c05Overview.hidden.completed} / {c05Overview.hidden.total}：{c05Overview.hidden.events.filter((e: any) => e.completed).map((e: any) => e.title).join('、') || '尚无'}</div>
            </div>
            <div className="px-2 py-1.5 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B]">
              <div className="text-[#C9A96E]">十件收藏遗物（零属性）</div>
              <div className="text-[10px] text-[#8E8677]">已入藏 {c05Overview.relics.collected} / {c05Overview.relics.total}：{c05Overview.relics.rows.filter((r: any) => r.collected).map((r: any) => r.name).join('、') || '尚无'}</div>
            </div>
          </div>

          <div className="px-2 py-1.5 rounded-xs border border-[#C9A96E]/25 bg-[#141822] text-[11px] space-y-1" data-testid="c05-combat-prep-panel">
            <div className="text-[#C9A96E]">终局战前准备（IMPL-B · 仅削弱对应 Boss 机制，不阻塞主线与真结局）</div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[10px]">
              <span className={c05CombatPrep.k02Cleared ? 'text-[#67B996]' : 'text-[#8E8677]'}>K02 黑暗祭阵逆演（护法安澜）：{c05CombatPrep.k02Cleared ? '已就绪' : '未取得'}</span>
              <span className={c05CombatPrep.k04Cleared ? 'text-[#67B996]' : 'text-[#8E8677]'}>K04 十祖道统辨识（高阳/沧渊/墨殊）：{c05CombatPrep.k04Cleared ? '已就绪' : '未取得'}</span>
              <span className={c05CombatPrep.k05Cleared ? 'text-[#67B996]' : 'text-[#8E8677]'}>K05 黑暗法则解构（祁烬/桓幽/娄殇）：{c05CombatPrep.k05Cleared ? '已就绪' : '未取得'}</span>
              <span className={c05CombatPrep.k06Cleared ? 'text-[#67B996]' : 'text-[#8E8677]'}>K06 高原复生逆演（冥衍/胥厄）：{c05CombatPrep.k06Cleared ? '已就绪' : '未取得'}</span>
              <span className={c05CombatPrep.k07Cleared ? 'text-[#67B996]' : 'text-[#8E8677]'}>K07 始祖意识交叉验证（晁寂/夔荒）：{c05CombatPrep.k07Cleared ? '已就绪' : '未取得'}</span>
              <span className={terminalPrep.k08Cleared ? 'text-[#67B996]' : 'text-[#8E8677]'}>K08 四源结构解构（四柱/阶段护盾 -15%）：{terminalPrep.k08Cleared ? '已就绪' : '未取得'}</span>
              <span className={terminalPrep.k09Cleared ? 'text-[#67B996]' : 'text-[#8E8677]'}>K09 高原修复逆演（阶段回血 -25%）：{terminalPrep.k09Cleared ? '已就绪' : '未取得'}</span>
              <span className={terminalPrep.k10Cleared ? 'text-[#67B996]' : 'text-[#8E8677]'}>K10 原初破源推演（凝缩/共振侵蚀 -30%）：{terminalPrep.k10Cleared ? '已就绪' : '未取得'}</span>
            </div>
            <div className="text-[10px] text-[#8E8677]">准备证据来自真实机关全阶段完成记录（XII-22 K02 / XII-23 K04~K07 / XII-24 K08~K10），开战冻结快照；K08~K10 不阻塞主线与真结局，不替代六先贤印记。</div>
          </div>

          <div className="px-2 py-1.5 rounded-xs border border-[#C9A96E]/25 bg-[#141822] text-[11px] space-y-1" data-testid="v12-c05-ancestor-lifecycle-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#C9A96E] font-semibold">十祖生灭录</span>
              <span className="text-[10px] text-[#8E8677]">历史压制 {c05Lifecycle.summary.suppressedHistory}/10 · 当前可挑战 {c05Lifecycle.summary.challengeEligible}/10 · 正在复生 {c05Lifecycle.summary.revivalCountdown}/10 · 永久寂灭 {c05Lifecycle.summary.permanentlyTerminated}/10</span>
            </div>
            {c05Lifecycle.endingMode.banner && (
              <div className="text-[11px] text-[#E8D2A4]" data-testid="v12-c05-lifecycle-ending-banner">{c05Lifecycle.endingMode.banner}</div>
            )}
            <div className="space-y-1">
              {c05Lifecycle.ancestors.map((a) => {
                const challengeDisabled = isTerminalReadOnly || !a.challengeEligible || a.inCombat;
                return (
                  <div key={a.id} data-testid={`v12-c05-lifecycle-row-${a.id}`} data-state={a.state} className="px-2 py-1 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B] space-y-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-[#E8E2D5]">{a.name} · <span className="text-[#C9A96E]">{a.stateLabel}</span></span>
                      <button
                        type="button"
                        data-testid={`v12-c05-lifecycle-challenge-${a.id}`}
                        disabled={challengeDisabled}
                        title={a.challengeBlockReason ?? '可挑战'}
                        onClick={() => {
                          if (!challengeDisabled) onChallengeAncestor?.(a.id);
                        }}
                        className={`px-2 py-0.5 text-[10px] rounded-xs border ${challengeDisabled ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-60 cursor-not-allowed' : 'bg-[#2A2418] text-[#E8D2A4] border-[#C9A96E]/45 cursor-pointer'}`}
                      >
                        {a.state === 'REVIVAL_COUNTDOWN' ? `复生中 ${a.revivalRemainingSec}s` : a.challengeEligible ? '可挑战' : a.stateLabel}
                      </button>
                    </div>
                    <div className="text-[10px] text-[#8E8677]">
                      历史压制 {a.suppressedCount} 次 · 复生观察 {a.revivalObservedCount} 次 · 首杀奖励 {a.firstEntitlementSettled ? '已结算' : '未结算'} · 重复奖励 +{a.repeatRewardPoints} 点（{a.permanentlyTerminated ? '永久寂灭·不可领取' : a.currentRepeatRewardAvailable ? '下次合法压制可结算' : '不可用'}）
                      {a.state === 'REVIVAL_COUNTDOWN' ? ` · 复生剩余 ${a.revivalRemainingSec}s` : ''}
                      {a.challengeBlockReason ? ` · ${a.challengeBlockReason}` : ''}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="text-[10px] text-[#8E8677]">状态由生产权威字段实时派生（ancestorsTracker / bossRespawns 5400s / v12AncestorVictoryEvents / 真结局永久寂灭）；无独立 UI 倒计时；UI 仅展示，不直接修改始祖状态。</div>
          </div>

          <div className="px-2 py-1.5 rounded-xs border border-[#67B996]/30 bg-[#12261E] text-[11px] space-y-0.5" data-testid="c05-pending-entitlements">
            <div className="text-[#CDECE0]">本源属性点 · 待领取权益：<span className="font-num">{c05Ent.totalPoints}</span> 点（{c05Ent.totalUnits} 内部单位 · {c05Ent.count} 条来源记录）</div>
            <div className="text-[10px] text-[#9FB8AE]">本源属性点正式分配功能将在后续阶段（IMPL-E）开放；当前待领取权益不计入战斗属性、不可分配、不可兑换铜钱或道痕。</div>
          </div>

          <div className="px-2 py-2 rounded-xs border border-[#C9A96E]/30 bg-[#1B1618] text-[11px] space-y-1" data-testid="c05-world-seal-panel">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[#E8D2A4] font-semibold">六先贤·诸世镇封（暂封黑暗结局的唯一合法入口）</span>
              <button
                type="button"
                data-testid="c05-world-seal-button"
                disabled={isTerminalReadOnly || !c05Seal?.ready}
                onClick={() => {
                  if (isTerminalReadOnly || !c05Seal?.ready) return;
                  onExecuteWorldSeal?.();
                }}
                className={`px-3 py-1 text-xs rounded-xs border ${isTerminalReadOnly || !c05Seal?.ready ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed' : 'bg-[#2A2418] text-[#E8D2A4] border-[#C9A96E]/45 cursor-pointer'}`}
              >
                {c05Seal?.alreadySealed ? '已达成暂封黑暗' : '执行六先贤·诸世镇封'}
              </button>
            </div>
            <div className="text-[10px] text-[#8E8677]">
              {(c05Seal?.conditions ?? []).slice(0, 5).map((c: any) => (
                <span key={c.id} className={`mr-2 ${c.met ? 'text-[#67B996]' : 'text-[#E07A68]'}`}>{c.met ? '✓' : '✗'} {c.label}</span>
              ))}
            </div>
            {c05Seal?.unmetReasons?.length > 0 && (
              <div className="text-[10px] text-[#E07A68]">{c05Seal.unmetReasons[0]}</div>
            )}
            <div className="text-[10px] text-[#8E8677]">不强制 P10 / 祭道深耕 / 三研究 100% / 四柱全毁 / 高原意识击败；镇封不发永久寂灭奖励、不解锁三世铜棺之主；仍可单向升级真结局。</div>
          </div>
        </div>

        {/* CONTENT-05 IMPL-A2: 祭道炼器·本源淬炼（合法装备强化） */}
        <div data-testid="c05-strengthening-panel" className="pt-3 border-t border-[#E8E2D5]/10 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[#E8E2D5] text-xs font-semibold">祭道炼器·本源淬炼（P4 起开放 · 权限上限 +{strengthenOverview.cap} · 当前 {strengthenOverview.authorityLevel}）</span>
            <span className="text-[10px] text-[#8E8677]">注册装备 {strengthenOverview.registeredCount} 件 · 成功率 100% · 无失败/降级/损毁 · 不消耗铜钱/L2/道痕/属性点</span>
          </div>
          {strengthenOverview.rows.length === 0 ? (
            <div className="text-[11px] text-[#8E8677]">尚未持有可强化的第十二卷注册高阶装备（前十一卷及普通装备不参与本源淬炼）。</div>
          ) : (
            <div className="space-y-1.5">
              {strengthenOverview.rows.map((row) => {
                const canNext = row.nextLevel !== null && row.nextAffordable;
                const blocked = row.atCap || row.nextLevel === null;
                return (
                  <div key={row.uid} data-testid={`c05-strengthen-row-${row.uid}`} className="px-2 py-1.5 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B] text-[11px] space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <span className="text-[#E8E2D5]">{row.name} <span className="text-[10px] text-[#8E8677]">T{row.tier} · {row.slot} · {row.equipped ? '已穿戴' : '行囊'}</span></span>
                      <span className="font-num text-[#C9A96E]">+{row.currentLevel} / +{row.cap} {row.stageName ? `· ${row.stageName}` : ''}</span>
                    </div>
                    {row.nextLevel !== null && (
                      <div className="text-[10px] text-[#9FB8AE]">
                        下一等级 +{row.nextLevel}（{row.nextStageName}）成本：
                        {row.nextCosts.map((c) => (
                          <span key={c.itemId} className={`mr-1.5 ${c.enough ? 'text-[#67B996]' : 'text-[#E07A68]'}`}>{c.name} {c.have}/{c.count}</span>
                        ))}
                        {row.equipped && row.previewNext && (
                          <span className="text-[#D7DFEA]">
                            · 预览 ATK +{row.previewNext.atk.toExponential(2)} / DEF +{row.previewNext.def.toExponential(2)} / HP +{row.previewNext.maxHp.toExponential(2)} / 战力 +{row.previewNext.combatPower.toExponential(2)}
                          </span>
                        )}
                        {!row.equipped && <span className="text-[#8E8677]"> · 行囊中（穿戴后计入面板）</span>}
                      </div>
                    )}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button type="button" data-testid={`c05-strengthen-next-${row.uid}`} disabled={isTerminalReadOnly || !canNext} onClick={() => { if (isTerminalReadOnly || !canNext) return; onStrengthenV12Equipment?.(row.uid, 'next'); }} className={`px-2 py-0.5 text-[10px] rounded-xs border ${isTerminalReadOnly || !canNext ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed' : 'bg-[#1E2330] text-[#D7DFEA] border-[#8DA6CE]/35 cursor-pointer'}`}>强化 +1</button>
                      <button type="button" data-testid={`c05-strengthen-five-${row.uid}`} disabled={isTerminalReadOnly || blocked} onClick={() => { if (isTerminalReadOnly || blocked) return; onStrengthenV12Equipment?.(row.uid, 'count', { count: 5 }); }} className={`px-2 py-0.5 text-[10px] rounded-xs border ${isTerminalReadOnly || blocked ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed' : 'bg-[#1E2330] text-[#D7DFEA] border-[#8DA6CE]/35 cursor-pointer'}`}>强化 +5</button>
                      <button type="button" data-testid={`c05-strengthen-affordable-${row.uid}`} disabled={isTerminalReadOnly || blocked} onClick={() => { if (isTerminalReadOnly || blocked) return; onStrengthenV12Equipment?.(row.uid, 'affordable'); }} className={`px-2 py-0.5 text-[10px] rounded-xs border ${isTerminalReadOnly || blocked ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed' : 'bg-[#1A212E] text-[#D7DFEA] border-[#8DA6CE]/30 cursor-pointer'}`}>强化至可负担上限</button>
                      {row.atCap && <span className="text-[10px] text-[#C9A96E]">已达当前权限上限 +{row.cap}</span>}
                      {row.nextLevel !== null && !row.nextAffordable && <span className="text-[10px] text-[#E07A68]">材料不足</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          <div className="text-[10px] text-[#8E8677]">强化由后端权威操作逐级计费并原子扣材；属性由生产 computeDerivedStats 重算（每级装备基础属性 ×(1+0.1×等级)，不新增乘区、不直接加属性）。前十一卷与普通装备不可强化；战斗中与终局祭坛战斗进行中禁止强化。</div>
        </div>

        {/* Final Altar Readiness & Irreversible Notice */}
        <div
          data-testid="v12-endgame-trigger-status"
          className={`p-3 rounded-xs border text-xs space-y-1.5 ${
            endgameOverview.endingStatus.isTerminalReadOnly
              ? 'bg-[#2A1416] border-[#E07A68]/60 text-[#F5C6C6]'
              : endgameOverview.endingStatus.isIrreversible
                ? 'bg-[#15241D] border-[#67B996]/50 text-[#CDECE0]'
                : shatterReadiness.readyForAltarTrigger
                  ? 'bg-[#1A201A] border-[#67B996]/40 text-[#DCEBE3]'
                  : 'bg-[#1B1618] border-[#D5A36A]/35 text-[#E8D2B0]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
            <span>
              最终战触发资格：
              {shatterReadiness.readyForAltarTrigger
                ? state.currentMapId === 'xii_m24_primordial_ultimate_altar'
                  ? '✓ 已满足 C01–C10 全部前置，可主动触发 XII-24 终局决战'
                  : '✓ 已满足 C01–C10 前置（请先前往 XII-24 原初终极祭坛）'
                : `✗ 暂未满足（缺失 ${shatterReadiness.conditions.slice(0, 10).filter((c) => !c.met).length} 项前置条件）`}
            </span>
            <span className="font-num">
              当前结局：{endgameOverview.endingStatus.endingLabel} · 终局只读：{isTerminalReadOnly ? '是（已锁定）' : '否'}
            </span>
          </div>
          {shatterReadiness.unmetReasons.length > 0 && !endgameOverview.endingStatus.isIrreversible && (
            <div className="text-[11px] text-[#E07A68] space-y-0.5">
              <div className="font-semibold">当前具体缺失项：</div>
              {shatterReadiness.unmetReasons.slice(0, 5).map((r, i) => (
                <div key={i}>• {r}</div>
              ))}
            </div>
          )}
          <div className="text-[10px] opacity-90">
            不可逆终局警示：【永久破源 (shatter_origin)】与【永寂堕化 (corruption_ending)】均为不可逆锁定状态（完成后不可回退）；真结局后仍保留 R29 境界封顶与正史终局保护，不自动替代石昊决战或突破祭道之上。
          </div>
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
          <div className="space-y-3 pt-2 border-t border-[#E8E2D5]/10" data-testid="v12-c05-altar-final-hud">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-[#E5A95E]">
                独立终局战斗状态进行中（路线：{battle.route === 'sages' ? '借先贤之力' : '强攻破源'}） · 当前攻击目标：{battle.nodesRemaining.findIndex(Boolean) >= 0 ? V12_C05_ALTAR_SOURCES[battle.nodesRemaining.findIndex(Boolean)]?.name : '高原意识'}
              </span>
              <span
                className={`text-[11px] px-2 py-0.5 rounded-xs border ${
                  windowIsOpen
                    ? 'bg-[#12261E] border-[#67B996]/40 text-[#67B996]'
                    : 'bg-[#2A1718] border-[#E07A68]/40 text-[#E07A68]'
                }`}
              >
                {windowIsOpen
                  ? `破源窗口开启（剩余 ${battle.sourceBreakWindowSec.toFixed(1)}s · 真实伤害）`
                  : reopenCooldown > 0
                    ? `本源护盾激活（非窗口伤害×0.001 · 重开冷却 ${reopenCooldown.toFixed(1)}s）`
                    : '本源护盾激活（非窗口伤害×0.001）'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {([0, 1, 2, 3] as const).map((nodeIdx) => {
                const remaining = Boolean(battle.nodesRemaining[nodeIdx]);
                const hp = battle.nodeHp[nodeIdx] ?? 0;
                const src = V12_C05_ALTAR_SOURCES[nodeIdx];
                const maxHp = src?.maxHp ?? 0;
                const rewardSettled = c05EntSourceSet.has(src?.rewardSourceId ?? '');
                const target = remaining && battle.nodesRemaining.findIndex(Boolean) === nodeIdx;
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
                      <span className="text-[#F5EFE3] font-medium">{src?.name ?? `本源节点 ${nodeIdx + 1}`}</span>
                      <span className={remaining ? (target ? 'text-[#E5A95E]' : 'text-[#A8A090]') : 'text-[#67B996]'}>
                        {remaining ? (target ? '当前目标' : '未击碎') : '已击碎'}
                      </span>
                    </div>
                    <div className="text-[11px] font-num text-[#A8A090]">
                      HP：{remaining ? formatCompactCn(hp) : '0'} / {formatCompactCn(maxHp)}
                    </div>
                    <div className="text-[10px] text-[#8E8677]">{src?.effectSummary}</div>
                    <div className="text-[10px] text-[#8E8677]">
                      首破权益（1,600 点）：{rewardSettled ? '已合法结算' : remaining ? '摧毁后结算' : '未结算'}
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

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[10px] text-[#A8A090]">
              <div className="px-2 py-1 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B]">
                四柱机制进度：已摧毁 {terminalWeaken.destroyedCount}/4 · 闭窗修复率 {(terminalWeaken.closeRepairRatio * 100).toFixed(0)}% · 闭窗反击 {(battle.windowCloseCounterCount ?? 0)} 次（累计 {(terminalPlateauMech?.windowCloseCounterTotal ?? 0)} 伤害） · 本次闭窗修复累计 {(terminalPlateauMech?.windowCloseRepairTotal ?? 0)}
              </div>
              <div className="px-2 py-1 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B]">
                战前准备：K08 {terminalPrep.k08Cleared ? '已冻结生效' : '未取得'} · K09 {terminalPrep.k09Cleared ? '已冻结生效' : '未取得'} · K10 {terminalPrep.k10Cleared ? '已冻结生效' : '未取得'} · 准备不改变 Boss 三围/窗口常量
              </div>
              <div className="px-2 py-1 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B]">
                {state.activity.type === 'combat' && state.combat.activeMonsterId === 'v12_boss_plateau_consciousness'
                  ? `高原意识阶段：${V12_C05_PLATEAU_PHASE_NAMES[(terminalPlateauMech?.phaseIndex ?? 1) as 1 | 2 | 3 | 4]} · 护盾 ${formatCompactCn(state.combat.bossPhaseState?.shieldHp ?? 0)} · 凝缩 ${terminalPlateauMech?.condensationTriggers ?? 0} 次 · 共振 ${terminalPlateauMech?.resonancePulseCount ?? 0} 次 · 压制 ${terminalPlateauMech?.suppressionTriggers ?? 0} 次 · 有限反击 ${terminalPlateauMech?.finalCounterUsed ?? 0}/2 · 侵蚀累计 +${(terminalPlateauMech?.totalNetErosion ?? 0).toFixed(1)}`
                  : '高原意识尚未现身：击碎全部 4 枚祭柱后可在 XII-24 挑战（在线终局专属，离线不可生成胜利）。'}
              </div>
              <div className="px-2 py-1 rounded-xs border border-[#E8E2D5]/10 bg-[#11141B]">
                高原意识首杀权益（6,500 点）：{c05EntSourceSet.has('c05_ledger_plateau_consciousness_first') ? '已合法结算' : '未结算'} · 真结局联合事务权益（13,000 点）：{c05EntSourceSet.has('c05_ledger_ten_ancestors_permanent_termination') ? '已合法结算' : '未结算'} · 真结局条件 {shatterReadiness.conditions.filter((c) => c.met).length}/11
              </div>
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
                data-testid="c05-world-seal-inline-button"
                disabled={isTerminalReadOnly || !c05Seal?.ready}
                onClick={() => {
                  if (isTerminalReadOnly || !c05Seal?.ready) return;
                  onExecuteWorldSeal?.();
                }}
                className={`px-3 py-1 text-xs rounded-xs border ${
                  isTerminalReadOnly || !c05Seal?.ready
                    ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                    : 'bg-[#1E2330] text-[#D7DFEA] border-[#8DA6CE]/35 cursor-pointer'
                }`}
              >
                六先贤·诸世镇封（暂封黑暗）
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
              data-testid="c05-world-seal-standalone-button"
              disabled={isTerminalReadOnly || !c05Seal?.ready}
              onClick={() => {
                if (isTerminalReadOnly || !c05Seal?.ready) return;
                onExecuteWorldSeal?.();
              }}
              className={`px-3 py-1 text-xs rounded-xs border ${
                isTerminalReadOnly || !c05Seal?.ready
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#1A212E] text-[#D7DFEA] border-[#8DA6CE]/30 cursor-pointer'
              }`}
            >
              六先贤·诸世镇封（暂封黑暗）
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
                className={`px-2.5 py-1.5 rounded-xs border text-[11px] space-y-0.5 ${
                  cond.met
                    ? 'bg-[#101C18] border-[#67B996]/30 text-[#CDECE0]'
                    : 'bg-[#181416] border-[#E07A68]/25 text-[#D8B9B3]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-medium">{cond.label}</span>
                  <span className="shrink-0 font-num">
                    {cond.met ? '✓' : `${cond.currentText} / ${cond.requiredText}`}
                  </span>
                </div>
                {!cond.met && cond.reason && (
                  <div className="text-[10px] text-[#E07A68]">{cond.reason}</div>
                )}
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

      {/* WP-E09: 本源塑道 · 正式本源属性权益领取与不可逆分配面板 */}
      <div
        id="v12-c05-primordial-attribute-panel"
        data-testid="v12-c05-primordial-attribute-panel"
        className="p-4 rounded-xs border border-[#C9A96E]/35 bg-[#12161E] space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#F5EFE3]">
              本源塑道 · 永久属性成长（本源属性点）
            </h3>
            <p className="text-[11px] text-[#A8A090]">
              1 本源属性点 = 10 内部单位；独立加法注入（不经 M_panel 重复乘算），本阶段不开放洗点。
            </p>
          </div>
          <span
            className={`px-2 py-0.5 text-[11px] rounded-xs border ${
              primordialOverview.conserved
                ? 'bg-[#101C18] text-[#67B996] border-[#67B996]/30'
                : 'bg-[#241416] text-[#E07A68] border-[#E07A68]/35'
            }`}
          >
            {primordialOverview.conserved ? '账本守恒校验正常' : '账本异常'}
          </span>
        </div>

        {/* 顶部五项核心余额汇总 */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
          <div className="p-2 rounded-xs bg-[#171C26] border border-[#E8E2D5]/10">
            <div className="text-[10px] text-[#A8A090]">累计已领取本源属性点</div>
            <div className="font-num text-[#F5EFE3] font-medium">
              {primordialOverview.totalEarnedPoints} 点（{primordialOverview.totalEarnedUnits} 单位）
            </div>
          </div>
          <div className="p-2 rounded-xs bg-[#171C26] border border-[#E8E2D5]/10">
            <div className="text-[10px] text-[#A8A090]">待领取本源属性点</div>
            <div className="font-num text-[#E8D2A4] font-medium">
              {primordialOverview.claimablePoints} 点（{primordialOverview.claimableUnits} 单位）
            </div>
          </div>
          <div className="p-2 rounded-xs bg-[#171C26] border border-[#C9A96E]/25">
            <div className="text-[10px] text-[#A8A090]">当前可分配本源属性点</div>
            <div className="font-num text-[#67B996] font-semibold">
              {primordialOverview.allocatablePoints} 点
            </div>
          </div>
          <div className="p-2 rounded-xs bg-[#171C26] border border-[#E8E2D5]/10">
            <div className="text-[10px] text-[#A8A090]">已分配总点数</div>
            <div className="font-num text-[#F5EFE3] font-medium">
              {primordialOverview.totalAllocatedPoints} 点
            </div>
          </div>
          <div className="p-2 rounded-xs bg-[#171C26] border border-[#E8E2D5]/10">
            <div className="text-[10px] text-[#A8A090]">不足1点剩余余额</div>
            <div className="font-num text-[#C9A96E] font-medium">
              {primordialOverview.remainderUnits} 单位（{(primordialOverview.remainderUnits / 10).toFixed(1)} 点）
            </div>
          </div>
        </div>

        {/* 三个正式成长方向 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
          {V12_C05_ATTR_DIRECTIONS.map((dir) => {
            const meta = V12_C05_ATTR_DIRECTION_META[dir];
            const invested = primordialOverview.allocated[dir];
            const totalBonus = invested * meta.perPoint;
            const statKey = dir === 'attack' ? 'atk' : dir === 'defense' ? 'def' : 'maxHp';
            const curVal = primordialPreview.currentStats[statKey];
            const prevVal =
              primordialPreview.ok && primordialPreview.direction === dir
                ? primordialPreview.previewStats[statKey]
                : curVal;
            const selected = primordialDir === dir;
            return (
              <button
                key={dir}
                type="button"
                onClick={() => setPrimordialDir(dir)}
                className={`text-left p-3 rounded-xs border transition-colors cursor-pointer space-y-1 ${
                  selected
                    ? 'bg-[#1D222E] border-[#C9A96E]/65'
                    : 'bg-[#151A23] border-[#E8E2D5]/12 hover:border-[#C9A96E]/35'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#F5EFE3]">{meta.label}</span>
                  <span className="font-num text-[#E8D2A4]">已投入 {invested} 点</span>
                </div>
                <div className="text-[11px] text-[#A8A090] font-num">
                  每点固定加成：{meta.statName} +{meta.perPoint.toExponential(1)}
                </div>
                <div className="text-[11px] text-[#CDECE0] font-num">
                  累计永久加成：+{formatCompactCn(totalBonus)}
                </div>
                <div className="text-[11px] text-[#B8B0A0] font-num">
                  当前{meta.statName}：{formatCompactCn(curVal)}
                </div>
                <div className="text-[11px] text-[#E8D2A4] font-num">
                  预览{meta.statName}：{formatCompactCn(prevVal)}
                </div>
              </button>
            );
          })}
        </div>

        {/* 分配操作栏 */}
        <div className="p-3 rounded-xs bg-[#151A23] border border-[#E8E2D5]/10 space-y-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {V12_C05_ALLOCATION_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  setPrimordialMode('points');
                  setPrimordialPointsInput(String(preset));
                }}
                className={`px-2.5 py-1 text-xs rounded-xs border cursor-pointer ${
                  primordialMode === 'points' && primordialPointsInput === String(preset)
                    ? 'bg-[#2A2418] text-[#E8D2A4] border-[#C9A96E]/60'
                    : 'bg-[#171B22] text-[#D8D0C0] border-[#E8E2D5]/15'
                }`}
              >
                +{preset} 点
              </button>
            ))}
            <input
              type="number"
              min={1}
              step={1}
              aria-label="自定义本源属性点数"
              value={primordialPointsInput}
              onChange={(e) => {
                setPrimordialMode('points');
                setPrimordialPointsInput(e.target.value);
              }}
              className="w-24 px-2 py-1 text-xs rounded-xs bg-[#0E1218] border border-[#E8E2D5]/20 text-[#F5EFE3] font-num"
              placeholder="自定义点数"
            />
            <button
              type="button"
              onClick={() => setPrimordialMode('all')}
              className={`px-2.5 py-1 text-xs rounded-xs border cursor-pointer ${
                primordialMode === 'all'
                  ? 'bg-[#2A2418] text-[#E8D2A4] border-[#C9A96E]/60'
                  : 'bg-[#171B22] text-[#D8D0C0] border-[#E8E2D5]/15'
              }`}
            >
              全部可分配（{primordialOverview.allocatablePoints} 点）
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#B8B0A0]">
            <span>
              当前操作消耗：
              <strong className="text-[#F5EFE3] font-num">
                {primordialPreview.ok
                  ? `${primordialPreview.points} 点（${primordialPreview.unitsCost} 内部单位）`
                  : primordialPreview.reason ?? '无可分配数量'}
              </strong>
              {primordialPreview.ok && (
                <>
                  {' '}
                  ｜ 分配后剩余：{primordialPreview.remainingPoints} 完整点 +{' '}
                  {primordialPreview.remainderUnits} 单位
                </>
              )}
            </span>
            <span className="text-[#E07A68]">
              不可逆提示：本源塑道分配永久生效，本阶段不开放洗点。
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] text-[#A8A090]">
              {!primordialEligibility.eligible
                ? primordialEligibility.reason
                : `准备投入【${V12_C05_ATTR_DIRECTION_META[primordialDir].label}】`}
            </span>
            <button
              type="button"
              data-testid="v12-c05-primordial-confirm-allocate"
              disabled={
                isTerminalReadOnly ||
                !primordialEligibility.eligible ||
                !primordialPreview.ok ||
                !onAllocateC05PrimordialAttr
              }
              onClick={() => {
                if (!onAllocateC05PrimordialAttr) return;
                onAllocateC05PrimordialAttr({
                  direction: primordialDir,
                  mode: primordialMode,
                  ...(primordialMode === 'points' ? { points: parsedPrimordialPts } : {}),
                  expectedPreviewVersion: primordialPreview.previewVersion,
                });
              }}
              className={`px-3.5 py-1.5 text-xs rounded-xs border font-medium ${
                isTerminalReadOnly ||
                !primordialEligibility.eligible ||
                !primordialPreview.ok ||
                !onAllocateC05PrimordialAttr
                  ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                  : 'bg-[#2A2418] text-[#E8D2A4] border-[#C9A96E]/55 cursor-pointer hover:bg-[#352D1E]'
              }`}
            >
              确认分配
            </button>
          </div>
        </div>

        {/* 待领取权益列表 */}
        <div className="space-y-2 pt-2 border-t border-[#E8E2D5]/10">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#F5EFE3]">
              待领取本源属性权益（{primordialOverview.pendingCount} 项，合法可领{' '}
              {primordialOverview.claimablePoints} 点 / {primordialOverview.claimableUnits} 单位）
            </span>
            <div className="flex items-center gap-2">
              {primordialOverview.pendingItems.length > 10 && (
                <button
                  type="button"
                  onClick={() => setShowAllC05PendingEnts((v) => !v)}
                  className="px-2 py-1 text-[11px] rounded-xs border border-[#E8E2D5]/15 bg-[#171B22] text-[#D8D0C0] cursor-pointer"
                >
                  {showAllC05PendingEnts
                    ? '折叠列表'
                    : `展开全部（${primordialOverview.pendingItems.length}）`}
                </button>
              )}
              <button
                type="button"
                data-testid="v12-c05-primordial-claim-all"
                disabled={
                  isTerminalReadOnly ||
                  primordialOverview.claimableCount <= 0 ||
                  !onClaimC05Entitlement
                }
                onClick={() => onClaimC05Entitlement?.()}
                className={`px-3 py-1 text-xs rounded-xs border ${
                  isTerminalReadOnly ||
                  primordialOverview.claimableCount <= 0 ||
                  !onClaimC05Entitlement
                    ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                    : 'bg-[#152822] text-[#67B996] border-[#67B996]/45 cursor-pointer hover:bg-[#1A332B]'
                }`}
              >
                全部领取
              </button>
            </div>
          </div>

          {primordialOverview.pendingItems.length === 0 ? (
            <div className="text-[11px] text-[#8D8678] py-1">
              当前暂无待领取的本源属性权益。
            </div>
          ) : (
            <div className="space-y-1.5">
              {(showAllC05PendingEnts
                ? primordialOverview.pendingItems
                : primordialOverview.pendingItems.slice(0, 10)
              ).map((item) => (
                <div
                  key={item.entitlementId}
                  className="flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-xs bg-[#151A23] border border-[#E8E2D5]/10 text-[11px]"
                >
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="text-[#F5EFE3] font-medium truncate">
                      {item.label}
                      <span className="ml-2 text-[10px] text-[#A8A090]">
                        [{item.categoryLabel} · {item.frequency === 'once' ? '一次性' : '重复'}]
                      </span>
                    </div>
                    <div className="text-[10px] text-[#A8A090] font-num">
                      合法金额：+{item.amountPoints} 点（{item.amountUnits} 单位）｜ 状态：
                      {item.claimable ? '待领取' : `不可领取（${item.invalidReason ?? '校验未通过'}）`}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={isTerminalReadOnly || !item.claimable || !onClaimC05Entitlement}
                    onClick={() => onClaimC05Entitlement?.(item.entitlementId)}
                    className={`px-2.5 py-1 text-[11px] rounded-xs border shrink-0 ${
                      isTerminalReadOnly || !item.claimable || !onClaimC05Entitlement
                        ? 'bg-[#171B22] text-[#6E685D] border-[#E8E2D5]/10 opacity-50 cursor-not-allowed'
                        : 'bg-[#152822] text-[#67B996] border-[#67B996]/40 cursor-pointer'
                    }`}
                  >
                    领取
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <Volume12C06StoryPanel
        state={state}
        isTerminalReadOnly={isTerminalReadOnly}
        onTravelC06Map={onTravelC06Map}
        onDiscoverC06HiddenNode={onDiscoverC06HiddenNode}
        onStartC06ExploreNode={onStartC06ExploreNode}
        onCompleteC06ExploreNode={onCompleteC06ExploreNode}
        onAcceptC06Quest={onAcceptC06Quest}
        onCompleteC06Quest={onCompleteC06Quest}
        onAnswerC06Puzzle={onAnswerC06Puzzle}
        onStartC06PurificationIdle={onStartC06PurificationIdle}
        onStopC06PurificationIdle={onStopC06PurificationIdle}
        onStartC06Combat={onStartC06Combat}
        onStartC06CopperCoffin={onStartC06CopperCoffin}
        onExecuteC06Refinement={onExecuteC06Refinement}
        onExchangeC06TerminalGear={onExchangeC06TerminalGear}
        onStrengthenC06TerminalGear={onStrengthenC06TerminalGear}
        onClaimC06PendingDrops={onClaimC06PendingDrops}
        onExchangeC06BeyondPill={onExchangeC06BeyondPill}
        onClaimC06Achievement={onClaimC06Achievement}
        onClaimC06LegacyBackfill={onClaimC06LegacyBackfill}
        onClaimC06MemorialToken={onClaimC06MemorialToken}
      />

      {pendingRingReplaceItem && onEquipItem && (
        <RingReplaceModal
          state={state}
          candidateItem={pendingRingReplaceItem}
          onConfirmReplace={(targetSlot, allowProtectedOverride) => {
            onEquipItem(pendingRingReplaceItem.uid, { targetSlot, allowProtectedOverride });
            setGearFeedback({
              ok: true,
              message: `已完成戒孔替换：装备已穿戴至【${SLOT_LABELS[targetSlot] ?? targetSlot}】。`,
            });
            setPendingRingReplaceItem(null);
          }}
          onCancel={() => setPendingRingReplaceItem(null)}
        />
      )}
    </div>
  );
};
