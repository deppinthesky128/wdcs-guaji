import {
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_CATEGORY,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_AUTHORITY_LEVELS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_MIN,
  VOLUME12_ENDING_RULES,
  VOLUME12_HALF_JIDAO_MAX_LAYER,
  VOLUME12_JIDAO_SUB_STAGES,
  VOLUME12_MAPS,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_R29_INTERNAL_TIERS,
  VOLUME12_RESEARCH_PCT_MAX,
  VOLUME12_RESEARCH_PCT_MIN,
  VOLUME12_TEN_FIEND_IDS,
  Volume12R29CanonicalStageDef,
  Volume12R29TierConfigEntry,
} from '../data/volume12WorldData';
import { XI_COORDINATE_RESULT_ID } from '../data/aboveHeavensSystemsData';
import { ITEMS } from '../data/items';
import { MAPS } from '../data/maps';
import {
  GameState,
  MonsterDefinition,
  Volume12AltarFinalBattleState,
  Volume12AncestorRecord,
  Volume12AuthorityLevel,
  Volume12BossCategory,
  Volume12EndingType,
  Volume12JidaoSubStage,
  Volume12R29InternalTier,
  Volume12R29StageId,
  Volume12ResearchProgress,
  Volume12ResearchTrackKey,
  Volume12State,
  Volume12V11BaselineSnapshot,
  Volume12XiandiInternalSubStage,
} from '../types';
import { getItemCount, removeItemFromInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { acceptQuest, appendLog, checkAndGrantAchievements, syncQuestProgress, syncUnlockedMaps } from './questSystem';

export const V12_CORRUPTION_OFFLINE_CAP = 60;
export const V12_CORRUPTION_BAD_ENDING_THRESHOLD = 95;
export const V12_CORRUPTION_RESIST_CAP = 0.75;
export const V12_ALTAR_NODE_MAX_HP = 9.0e28;

const AUTHORITY_SET: ReadonlySet<string> = new Set(VOLUME12_AUTHORITY_LEVELS);
const VALID_JIDAO_SUBSTAGES: ReadonlySet<string> = new Set(['initial', 'steady', 'deep']);
const VALID_XIANDI_SUBSTAGES: ReadonlySet<string> = new Set(['entry', 'refined', 'peak']);
const VALID_V12_BOSS_CATEGORIES: ReadonlySet<string> = new Set([
  'v12_ancestor',
  'v12_ten_fiend',
  'v12_anlan',
  'v12_netherworld',
]);
const VALID_V12_ENDINGS: ReadonlySet<string> = new Set([
  'none',
  'seal_darkness',
  'shatter_origin',
  'fall_ominous',
  'corruption_ending',
]);

export function createDefaultAltarFinalBattleState(): Volume12AltarFinalBattleState {
  return {
    active: false,
    route: null,
    nodesRemaining: [true, true, true, true],
    nodeHp: [
      V12_ALTAR_NODE_MAX_HP,
      V12_ALTAR_NODE_MAX_HP,
      V12_ALTAR_NODE_MAX_HP,
      V12_ALTAR_NODE_MAX_HP,
    ],
    sourceBreakWindowSec: 0,
    interferenceBlocked: false,
    ancestorsTerminated: false,
    retreatCount: 0,
    triggeredAt: null,
    tenAncestorsDefeatedInFinal: false,
    playerDeliveredFinalShatter: false,
  };
}

export function createDefaultVolume12State(): Volume12State {
  return {
    enteredAt: null,
    r29InternalTier: 0,
    r29StageId: 'r29_xiandi_internal',
    xiandiInternalSubStage: 'entry',
    jidaoSubStage: 'none',
    daoTraceInsight: 0,
    daoTraceSourcesRecorded: [],
    authorityLevel: 'P0',
    researchProgress: {
      consciousnessPct: 0,
      primordialPct: 0,
      revivalPct: 0,
    },
    completedChannels: {
      soulRiver: false,
      emperorTomb: false,
      fourPoles: false,
    },
    v12Corruption: 0,
    v12CorruptionLastSettledAt: null,
    primordialResearch: {
      l1Fragments: 0,
      l2HighDensitySamples: 0,
      plateauConsciousnessStudied: false,
      revivalMechanismCracked: false,
      altarNodesLocated: false,
      consciousnessInterferenceBlocked: false,
      netherworldEvidenceFound: false,
      studiedNodes: [],
    },
    anlanState: {
      xiandiDefeated: false,
      enteredMist: false,
      jidaoDefeated: false,
      darkMarkObtained: false,
      altarProtectorCleared: false,
    },
    tenFiendsDefeated: [],
    ancestorsTracker: {},
    altarFinalBattle: createDefaultAltarFinalBattleState(),
    endingReached: 'none',
    endingHistory: [],
    endingLocked: false,
    badEndingLockedReason: null,
    copperCoffinLordPrereqUnlocked: false,
    copperCoffinLordUnlockMode: 'or_beyond_jidao_or_v12_true_ending',
    v11BaselineSnapshot: null,
    v12BossCategoryKills: {},
    sageMarks: [],
    exploredMapIds: [],
    v12ExploreStatBonuses: { atk: 0, def: 0, maxHp: 0 },
    v12Achievements: [],
    canonBeyondJidaoAutoBreakBlocked: true,
    lastActionNote: '循第十一卷【诡异高原空间坐标】可并行开辟魂河、天帝葬坑与四极浮土三条主通道。',
    logs: [],
  };
}

export function normalizeV12DaoTraceInsight(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= VOLUME12_DAO_TRACE_MIN) {
    return VOLUME12_DAO_TRACE_MIN;
  }
  if (num >= VOLUME12_DAO_TRACE_MAX) {
    return VOLUME12_DAO_TRACE_MAX;
  }
  return Math.floor(num);
}

export function normalizeV12ResearchPct(value: unknown): number {
  const num = Number(value);
  if (!Number.isFinite(num) || num <= VOLUME12_RESEARCH_PCT_MIN) {
    return VOLUME12_RESEARCH_PCT_MIN;
  }
  if (num >= VOLUME12_RESEARCH_PCT_MAX) {
    return VOLUME12_RESEARCH_PCT_MAX;
  }
  return Number(num.toFixed(4));
}

export function isValidV12AuthorityLevel(value: unknown): value is Volume12AuthorityLevel {
  return typeof value === 'string' && AUTHORITY_SET.has(value);
}

export function normalizeV12AuthorityLevel(value: unknown): Volume12AuthorityLevel {
  return isValidV12AuthorityLevel(value) ? value : 'P0';
}

function resolveCanonicalStageDef(
  tier: Volume12R29InternalTier,
  rawJidaoSubStage: unknown,
  rawStageId?: unknown
): { stageDef: Volume12R29CanonicalStageDef; jidaoSubStage: Volume12JidaoSubStage } {
  if (tier < 10) {
    const matched =
      VOLUME12_R29_CANONICAL_STAGES.find((entry) => entry.tier === tier) ??
      VOLUME12_R29_CANONICAL_STAGES[0];
    return { stageDef: matched, jidaoSubStage: 'none' };
  }

  let sub: Exclude<Volume12JidaoSubStage, 'none'> = 'initial';
  if (typeof rawJidaoSubStage === 'string' && VALID_JIDAO_SUBSTAGES.has(rawJidaoSubStage)) {
    sub = rawJidaoSubStage as Exclude<Volume12JidaoSubStage, 'none'>;
  } else if (typeof rawStageId === 'string') {
    const byId = VOLUME12_R29_CANONICAL_STAGES.find(
      (entry) => entry.id === rawStageId && entry.tier === 10
    );
    if (byId && byId.jidaoSubStage !== 'none') {
      sub = byId.jidaoSubStage;
    }
  }
  const matched =
    VOLUME12_R29_CANONICAL_STAGES.find(
      (entry) => entry.tier === 10 && entry.jidaoSubStage === sub
    ) ?? VOLUME12_R29_CANONICAL_STAGES[10];
  return { stageDef: matched, jidaoSubStage: sub };
}

export function cloneVolume12State(src?: Partial<Volume12State>): Volume12State {
  const base = createDefaultVolume12State();
  if (!src) return base;

  const ancestorsTracker: Record<string, Volume12AncestorRecord> = {};
  if (src.ancestorsTracker && typeof src.ancestorsTracker === 'object') {
    for (const [id, rec] of Object.entries(src.ancestorsTracker)) {
      if (rec && typeof rec === 'object') {
        ancestorsTracker[id] = {
          suppressedCount: Math.max(0, Math.floor(Number(rec.suppressedCount) || 0)),
          revivalObservedCount: Math.max(0, Math.floor(Number(rec.revivalObservedCount) || 0)),
          permanentlyTerminated: Boolean(rec.permanentlyTerminated),
        };
      }
    }
  }

  const rawTier = Number(src.r29InternalTier);
  const r29InternalTier = (
    Number.isInteger(rawTier) && rawTier >= 0 && rawTier <= 10 ? rawTier : 0
  ) as Volume12R29InternalTier;

  const { stageDef, jidaoSubStage } = resolveCanonicalStageDef(
    r29InternalTier,
    src.jidaoSubStage,
    src.r29StageId
  );

  const xiandiInternalSubStage: Volume12XiandiInternalSubStage =
    typeof src.xiandiInternalSubStage === 'string' && VALID_XIANDI_SUBSTAGES.has(src.xiandiInternalSubStage)
      ? (src.xiandiInternalSubStage as Volume12XiandiInternalSubStage)
      : 'entry';

  const rawResearch = src.researchProgress;
  const lockedFloorNum = Number(rawResearch?.lockedBeforeJidaoPctFloor);
  const researchProgress: Volume12ResearchProgress = {
    consciousnessPct: normalizeV12ResearchPct(rawResearch?.consciousnessPct),
    primordialPct: normalizeV12ResearchPct(rawResearch?.primordialPct),
    revivalPct: normalizeV12ResearchPct(rawResearch?.revivalPct),
    ...(rawResearch &&
    rawResearch.lockedBeforeJidaoPctFloor !== undefined &&
    Number.isFinite(lockedFloorNum)
      ? { lockedBeforeJidaoPctFloor: normalizeV12ResearchPct(lockedFloorNum) }
      : {}),
  };

  const endingReached: Volume12EndingType =
    typeof src.endingReached === 'string' && VALID_V12_ENDINGS.has(src.endingReached)
      ? (src.endingReached as Volume12EndingType)
      : 'none';

  const rawHistory = Array.isArray(src.endingHistory)
    ? src.endingHistory.filter(
        (e): e is Volume12EndingType =>
          typeof e === 'string' && VALID_V12_ENDINGS.has(e) && e !== 'none'
      )
    : [];
  const endingHistory: Volume12EndingType[] = Array.from(new Set(rawHistory));
  if (endingReached !== 'none' && !endingHistory.includes(endingReached)) {
    endingHistory.push(endingReached);
  }
  const endingLocked =
    Boolean(src.endingLocked) ||
    endingReached === 'shatter_origin' ||
    endingReached === 'corruption_ending' ||
    endingReached === 'fall_ominous';

  const rawSnap = src.v11BaselineSnapshot;
  const v11BaselineSnapshot: Volume12V11BaselineSnapshot | null =
    rawSnap && typeof rawSnap === 'object'
      ? {
          capturedAtR29Tier0: Boolean(rawSnap.capturedAtR29Tier0),
          fixedAtkDelta: Number.isFinite(Number(rawSnap.fixedAtkDelta))
            ? Math.max(0, Number(rawSnap.fixedAtkDelta))
            : 0,
          fixedDefDelta: Number.isFinite(Number(rawSnap.fixedDefDelta))
            ? Math.max(0, Number(rawSnap.fixedDefDelta))
            : 0,
          fixedMaxHpDelta: Number.isFinite(Number(rawSnap.fixedMaxHpDelta))
            ? Math.max(0, Number(rawSnap.fixedMaxHpDelta))
            : 0,
          source: 'r29_bare_panel_anchor',
        }
      : null;

  const v12BossCategoryKills: Partial<Record<Volume12BossCategory, number>> = {};
  if (src.v12BossCategoryKills && typeof src.v12BossCategoryKills === 'object') {
    for (const [cat, cnt] of Object.entries(src.v12BossCategoryKills)) {
      if (VALID_V12_BOSS_CATEGORIES.has(cat)) {
        const n = Number(cnt);
        v12BossCategoryKills[cat as Volume12BossCategory] =
          Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
      }
    }
  }

  const rawBattle = src.altarFinalBattle;
  const nodesRemaining: [boolean, boolean, boolean, boolean] = Array.isArray(rawBattle?.nodesRemaining) &&
    rawBattle.nodesRemaining.length === 4
    ? [
        Boolean(rawBattle.nodesRemaining[0]),
        Boolean(rawBattle.nodesRemaining[1]),
        Boolean(rawBattle.nodesRemaining[2]),
        Boolean(rawBattle.nodesRemaining[3]),
      ]
    : [true, true, true, true];
  const nodeHp: [number, number, number, number] = Array.isArray(rawBattle?.nodeHp) &&
    rawBattle.nodeHp.length === 4
    ? [
        Math.max(0, Number(rawBattle.nodeHp[0]) || 0),
        Math.max(0, Number(rawBattle.nodeHp[1]) || 0),
        Math.max(0, Number(rawBattle.nodeHp[2]) || 0),
        Math.max(0, Number(rawBattle.nodeHp[3]) || 0),
      ]
    : [V12_ALTAR_NODE_MAX_HP, V12_ALTAR_NODE_MAX_HP, V12_ALTAR_NODE_MAX_HP, V12_ALTAR_NODE_MAX_HP];

  return {
    enteredAt: typeof src.enteredAt === 'number' && Number.isFinite(src.enteredAt) ? src.enteredAt : null,
    r29InternalTier,
    r29StageId: stageDef.id,
    xiandiInternalSubStage,
    jidaoSubStage,
    daoTraceInsight: normalizeV12DaoTraceInsight(src.daoTraceInsight),
    daoTraceSourcesRecorded: Array.isArray(src.daoTraceSourcesRecorded)
      ? Array.from(new Set(src.daoTraceSourcesRecorded.filter((x) => typeof x === 'string')))
      : [],
    authorityLevel: normalizeV12AuthorityLevel(src.authorityLevel),
    researchProgress,
    completedChannels: {
      soulRiver: Boolean(src.completedChannels?.soulRiver),
      emperorTomb: Boolean(src.completedChannels?.emperorTomb),
      fourPoles: Boolean(src.completedChannels?.fourPoles),
    },
    v12Corruption: Math.max(0, Math.min(100, Number(src.v12Corruption) || 0)),
    v12CorruptionLastSettledAt:
      typeof src.v12CorruptionLastSettledAt === 'number' && Number.isFinite(src.v12CorruptionLastSettledAt)
        ? src.v12CorruptionLastSettledAt
        : null,
    primordialResearch: {
      l1Fragments: Math.max(0, Math.floor(Number(src.primordialResearch?.l1Fragments) || 0)),
      l2HighDensitySamples: Math.max(0, Math.floor(Number(src.primordialResearch?.l2HighDensitySamples) || 0)),
      plateauConsciousnessStudied: Boolean(src.primordialResearch?.plateauConsciousnessStudied),
      revivalMechanismCracked: Boolean(src.primordialResearch?.revivalMechanismCracked),
      altarNodesLocated: Boolean(src.primordialResearch?.altarNodesLocated),
      consciousnessInterferenceBlocked: Boolean(src.primordialResearch?.consciousnessInterferenceBlocked),
      netherworldEvidenceFound: Boolean(src.primordialResearch?.netherworldEvidenceFound),
      studiedNodes: Array.isArray(src.primordialResearch?.studiedNodes)
        ? Array.from(new Set(src.primordialResearch.studiedNodes.filter((x) => typeof x === 'string')))
        : [],
    },
    anlanState: {
      xiandiDefeated: Boolean(src.anlanState?.xiandiDefeated),
      enteredMist: Boolean(src.anlanState?.enteredMist),
      jidaoDefeated: Boolean(src.anlanState?.jidaoDefeated),
      darkMarkObtained: Boolean(src.anlanState?.darkMarkObtained),
      altarProtectorCleared: Boolean(src.anlanState?.altarProtectorCleared),
    },
    tenFiendsDefeated: Array.isArray(src.tenFiendsDefeated)
      ? Array.from(new Set(src.tenFiendsDefeated.filter((x) => typeof x === 'string')))
      : [],
    ancestorsTracker,
    altarFinalBattle: {
      active: Boolean(rawBattle?.active),
      route: rawBattle?.route === 'force' || rawBattle?.route === 'sages' ? rawBattle.route : null,
      nodesRemaining,
      nodeHp,
      sourceBreakWindowSec: Math.max(0, Number(rawBattle?.sourceBreakWindowSec) || 0),
      interferenceBlocked: Boolean(rawBattle?.interferenceBlocked),
      ancestorsTerminated: Boolean(rawBattle?.ancestorsTerminated),
      retreatCount: Math.max(0, Math.floor(Number(rawBattle?.retreatCount) || 0)),
      triggeredAt:
        typeof rawBattle?.triggeredAt === 'number' && Number.isFinite(rawBattle.triggeredAt)
          ? rawBattle.triggeredAt
          : null,
      previousSafeReturnMapId:
        typeof rawBattle?.previousSafeReturnMapId === 'string'
          ? rawBattle.previousSafeReturnMapId
          : undefined,
      tenAncestorsDefeatedInFinal: Boolean(rawBattle?.tenAncestorsDefeatedInFinal),
      playerDeliveredFinalShatter: Boolean(rawBattle?.playerDeliveredFinalShatter),
    },
    endingReached,
    endingHistory,
    endingLocked,
    badEndingLockedReason: typeof src.badEndingLockedReason === 'string' ? src.badEndingLockedReason : null,
    copperCoffinLordPrereqUnlocked: Boolean(src.copperCoffinLordPrereqUnlocked),
    copperCoffinLordUnlockMode: 'or_beyond_jidao_or_v12_true_ending',
    v11BaselineSnapshot,
    v12BossCategoryKills,
    sageMarks: Array.isArray(src.sageMarks)
      ? Array.from(new Set(src.sageMarks.filter((x) => typeof x === 'string')))
      : [],
    exploredMapIds: Array.isArray(src.exploredMapIds)
      ? Array.from(new Set(src.exploredMapIds.filter((x) => typeof x === 'string')))
      : [],
    v12ExploreStatBonuses: {
      atk: Math.max(0, Number(src.v12ExploreStatBonuses?.atk) || 0),
      def: Math.max(0, Number(src.v12ExploreStatBonuses?.def) || 0),
      maxHp: Math.max(0, Number(src.v12ExploreStatBonuses?.maxHp) || 0),
    },
    v12Achievements: Array.isArray(src.v12Achievements)
      ? Array.from(new Set(src.v12Achievements.filter((x) => typeof x === 'string')))
      : [],
    canonBeyondJidaoAutoBreakBlocked: true,
    lastActionNote: typeof src.lastActionNote === 'string' ? src.lastActionNote : base.lastActionNote,
    logs: Array.isArray(src.logs) ? src.logs.slice(0, 60).map((l) => ({ ...l })) : [],
  };
}

export function ensureVolume12State(state: GameState): Volume12State {
  if (!state.volume12) {
    state.volume12 = createDefaultVolume12State();
  }
  return state.volume12;
}

export function isV12Map(mapId: string | undefined | null): boolean {
  if (!mapId) return false;
  return Boolean(VOLUME12_MAPS[mapId]);
}

function pushV12Log(state: GameState, message: string, now = Date.now()): void {
  const v12 = ensureVolume12State(state);
  v12.lastActionNote = message;
  v12.logs.unshift({
    id: `v12_${now}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    message,
  });
  if (v12.logs.length > 60) v12.logs.length = 60;
  appendLog(state, 'system', message, 'jade');
}

export interface Volume12EntryEligibility {
  eligible: boolean;
  modEnabled: boolean;
  realmOk: boolean;
  v11CoordsReady: boolean;
  reason?: string;
}

export function checkVolume12EntryEligibility(state: GameState): Volume12EntryEligibility {
  const modEnabled = isModEnabled(state, 'perfect_zhetian');
  const realmOk = state.realmIndex >= 29 && state.stage === 'immortal';
  const flags = state.lore?.plotFlags ?? [];
  const v11CoordsReady =
    flags.includes('flag_v11_volume_completed') ||
    state.aboveHeavens?.xiCoordinateManifestation?.resultId === XI_COORDINATE_RESULT_ID;

  if (!modEnabled) {
    return { eligible: false, modEnabled, realmOk, v11CoordsReady, reason: '需先在扩展管理中启用《完美遮天》Mod。' };
  }
  if (!realmOk) {
    return { eligible: false, modEnabled, realmOk, v11CoordsReady, reason: '踏入第十二卷诡异高原通道需达到【仙帝境（R29）】。' };
  }
  if (!v11CoordsReady) {
    return {
      eligible: false,
      modEnabled,
      realmOk,
      v11CoordsReady,
      reason: '需先在第十一卷终章显现【诡异高原空间坐标】并完成终章前置。',
    };
  }
  return { eligible: true, modEnabled, realmOk, v11CoordsReady };
}

export function enterVolume12(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const gate = checkVolume12EntryEligibility(state);
  if (!gate.eligible) {
    return { ok: false, message: gate.reason ?? '尚未满足第十二卷开启条件。' };
  }
  const v12 = ensureVolume12State(state);
  if (!v12.enteredAt) {
    v12.enteredAt = now;
    v12.v12CorruptionLastSettledAt = now;
  }

  grantPlotFlag(state, 'flag_v12_entered_plateau_routes');
  // Unlock all 3 parallel main channel entry maps simultaneously (none pre-completes the others)
  for (const mapId of [
    'xii_m01_wan_hun_ferry',
    'xii_m04_emperor_burial_waste',
    'xii_m07_east_pole_sunken_star',
  ]) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
    if (state.exploration && !state.exploration.discoveredMaps.includes(mapId)) {
      state.exploration.discoveredMaps.push(mapId);
    }
  }

  syncUnlockedMaps(state);
  for (const starterQ of [
    'q_v12_ch1_01_wan_hun_ferry',
    'q_v12_ch2_01_burial_waste',
    'q_v12_ch3_01_east_pole',
  ]) {
    if (!state.quests[starterQ]) {
      acceptQuest(state, starterQ, { bypassPrereqs: true });
    }
  }
  syncQuestProgress(state);
  syncVolume12Progress(state);

  const msg = '【第十二卷·诡异高原开启】三条黑暗通道（魂河 / 天帝葬坑 / 四极浮土）同时开启，须全部贯通方可入高原外围！';
  pushV12Log(state, msg, now);
  return { ok: true, message: msg };
}

export function hasAllThreeMainChannelsCompleted(state: GameState): boolean {
  const flags = state.lore?.plotFlags ?? [];
  return (
    flags.includes('flag_v12_ch1_channel_complete') &&
    flags.includes('flag_v12_ch2_channel_complete') &&
    flags.includes('flag_v12_ch3_channel_complete')
  );
}

/**
 * Validates V12 travel and return rules:
 * - Core maps (XII-18~21) allow free return to periphery (XII-10~13), buffer (XII-14~17), and unlocked Netherworld (XII-H01~H04).
 * - Entering XII-22 does NOT lock player.
 * - Only active triggered altarFinalBattle in XII-24 locks map travel until retreated or won.
 */
export function canTravelVolume12Map(
  state: GameState,
  targetMapId: string
): { ok: boolean; reason?: string } {
  const map = MAPS[targetMapId];
  if (!map) return { ok: false, reason: '目标地图不存在。' };
  if (map.modId && !isModEnabled(state, map.modId)) {
    return { ok: false, reason: '需先启用《完美遮天》Mod 扩展包。' };
  }
  if (!state.unlockedMaps.includes(targetMapId)) {
    return { ok: false, reason: `【${map.name}】尚未解锁。` };
  }
  if (
    state.volume12?.altarFinalBattle?.active &&
    state.currentMapId === VOLUME12_ALTAR_FINAL_MAP_ID &&
    targetMapId !== VOLUME12_ALTAR_FINAL_MAP_ID
  ) {
    return {
      ok: false,
      reason: '当前处于【原初终极祭坛】主动开启的独立终局战斗状态，请先执行战局撤退或完成破源。',
    };
  }
  return { ok: true };
}

// =========================================================================
// R29 Internal Tiers Read-Only Skeleton (preserves REALMS.length === 30)
// =========================================================================

export function getVolume12R29TierInfo(state: GameState): Volume12R29TierConfigEntry {
  const tier = state.volume12?.r29InternalTier ?? 0;
  return VOLUME12_R29_INTERNAL_TIERS[tier] ?? VOLUME12_R29_INTERNAL_TIERS[0];
}

export function getR29InternalTierAdvanceReadiness(): {
  ready: boolean;
  frozen: boolean;
  reason: string;
} {
  // Per Stage XII-MAP-01 Section VII & R-03: 9-tier breakthrough conditions remain unfrozen until main designer freezes them.
  return {
    ready: false,
    frozen: false,
    reason: '半步祭道九重具体突破条件待主策划正式定稿，本阶段仅保留 R29 内部只读层级接口。',
  };
}

// =========================================================================
// Batch 1: Foundation Data Validators, Boundaries & Compatibility Helpers
// =========================================================================

export function getCanonicalV12R29StageInfo(state: GameState): Volume12R29CanonicalStageDef {
  const v12 = state.volume12;
  if (!v12) {
    return VOLUME12_R29_CANONICAL_STAGES[0];
  }
  const { stageDef } = resolveCanonicalStageDef(
    v12.r29InternalTier,
    v12.jidaoSubStage,
    v12.r29StageId
  );
  return stageDef;
}

/** Resolves R29 stage ONLY from structured canonical fields — explicitly ignores display strings */
export function resolveV12R29StageFromStructuredInput(input: {
  r29StageId?: unknown;
  r29InternalTier?: unknown;
  jidaoSubStage?: unknown;
  displayLabel?: string;
}): Volume12R29CanonicalStageDef {
  void input.displayLabel;
  const rawTier = Number(input.r29InternalTier);
  const tier = (
    Number.isInteger(rawTier) && rawTier >= 0 && rawTier <= 10 ? rawTier : 0
  ) as Volume12R29InternalTier;
  return resolveCanonicalStageDef(tier, input.jidaoSubStage, input.r29StageId).stageDef;
}

export function validateHalfStepJidaoLayer(layer: unknown): {
  ok: boolean;
  layer?: number;
  reason?: string;
} {
  const num = Number(layer);
  if (!Number.isInteger(num) || num < 1 || num > VOLUME12_HALF_JIDAO_MAX_LAYER) {
    return {
      ok: false,
      reason: `半步祭道层级必须在 1 至 ${VOLUME12_HALF_JIDAO_MAX_LAYER} 之间，不存在第十重或非法层数。`,
    };
  }
  return { ok: true, layer: num };
}

export function validateV12R29StageTransition(
  fromStageId: Volume12R29StageId,
  toStageId: Volume12R29StageId
): { ok: boolean; reason?: string } {
  const fromDef = VOLUME12_R29_CANONICAL_STAGES.find((s) => s.id === fromStageId);
  const toDef = VOLUME12_R29_CANONICAL_STAGES.find((s) => s.id === toStageId);
  if (!fromDef || !toDef) {
    return { ok: false, reason: '存在未知的 R29 内部阶段标识。' };
  }
  if (toDef.order <= fromDef.order) {
    return { ok: false, reason: 'R29 内部阶段严格单向递增，禁止停滞或回退。' };
  }
  if (fromDef.nextStageId !== toDef.id) {
    return {
      ok: false,
      reason: `阶段跃迁须逐阶单向推进（下一合法阶段为 ${fromDef.nextStageId ?? '已达深耕顶点'}），禁止跳阶或跨界直破。`,
    };
  }
  return { ok: true };
}

export function getJidaoSubStagesBaseline() {
  return VOLUME12_JIDAO_SUB_STAGES;
}

export function validateV12DaoTraceInsight(value: unknown): {
  ok: boolean;
  value?: number;
  reason?: string;
} {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { ok: false, reason: '道痕感悟值必须为有限数值。' };
  }
  if (value < VOLUME12_DAO_TRACE_MIN || value > VOLUME12_DAO_TRACE_MAX) {
    return {
      ok: false,
      reason: `道痕感悟值超出合法范围 [${VOLUME12_DAO_TRACE_MIN}, ${VOLUME12_DAO_TRACE_MAX}]。`,
    };
  }
  return { ok: true, value: Math.floor(value) };
}

export function setV12DaoTraceInsight(
  state: GameState,
  value: unknown
): { ok: boolean; value: number; reason?: string } {
  const v12 = ensureVolume12State(state);
  const check = validateV12DaoTraceInsight(value);
  if (!check.ok || check.value === undefined) {
    return {
      ok: false,
      value: normalizeV12DaoTraceInsight(v12.daoTraceInsight),
      reason: check.reason,
    };
  }
  v12.daoTraceInsight = check.value;
  return { ok: true, value: check.value };
}

export function validateV12ResearchPct(value: unknown): {
  ok: boolean;
  value?: number;
  reason?: string;
} {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return { ok: false, reason: '研究进度必须为有限数值。' };
  }
  if (value < VOLUME12_RESEARCH_PCT_MIN || value > VOLUME12_RESEARCH_PCT_MAX) {
    return {
      ok: false,
      reason: `研究进度超出合法范围 [${VOLUME12_RESEARCH_PCT_MIN}, ${VOLUME12_RESEARCH_PCT_MAX}]。`,
    };
  }
  return { ok: true, value: Number(value.toFixed(4)) };
}

export function setV12ResearchTrackProgress(
  state: GameState,
  track: Volume12ResearchTrackKey,
  value: unknown
): { ok: boolean; value: number; reason?: string } {
  const v12 = ensureVolume12State(state);
  const progress = v12.researchProgress ?? {
    consciousnessPct: 0,
    primordialPct: 0,
    revivalPct: 0,
  };
  v12.researchProgress = progress;

  const key =
    track === 'consciousness'
      ? 'consciousnessPct'
      : track === 'primordial'
        ? 'primordialPct'
        : 'revivalPct';

  const check = validateV12ResearchPct(value);
  if (!check.ok || check.value === undefined) {
    return {
      ok: false,
      value: progress[key],
      reason: check.reason,
    };
  }
  progress[key] = check.value;
  return { ok: true, value: check.value };
}

export function validateV12AuthorityLevel(value: unknown): {
  ok: boolean;
  level?: Volume12AuthorityLevel;
  reason?: string;
} {
  if (!isValidV12AuthorityLevel(value)) {
    return { ok: false, reason: '权威等级仅允许 P0 至 P10。' };
  }
  return { ok: true, level: value };
}

export function setV12AuthorityLevel(
  state: GameState,
  value: unknown
): { ok: boolean; level: Volume12AuthorityLevel; reason?: string } {
  const v12 = ensureVolume12State(state);
  const check = validateV12AuthorityLevel(value);
  if (!check.ok || !check.level) {
    return {
      ok: false,
      level: normalizeV12AuthorityLevel(v12.authorityLevel),
      reason: check.reason,
    };
  }
  v12.authorityLevel = check.level;
  return { ok: true, level: check.level };
}

export function isV12EndingIrreversible(ending: Volume12EndingType): boolean {
  if (ending === 'none') return false;
  return VOLUME12_ENDING_RULES[ending]?.irreversible ?? false;
}

export function canUpgradeV12Ending(
  currentEnding: Volume12EndingType,
  targetEnding: Exclude<Volume12EndingType, 'none'>
): { ok: boolean; reason?: string } {
  if (currentEnding === 'none') {
    return { ok: true };
  }
  const meta = VOLUME12_ENDING_RULES[currentEnding];
  if (meta.irreversible) {
    return {
      ok: false,
      reason: `结局【${meta.label}】为不可逆终局，禁止改写或覆写。`,
    };
  }
  if ((meta.allowedUpgrades as readonly string[]).includes(targetEnding)) {
    return { ok: true };
  }
  return {
    ok: false,
    reason: `当前结局【${meta.label}】仅允许单向升级为永久破源（shatter_origin）。`,
  };
}

export function resolveVolume12BossCategory(
  monster: Pick<MonsterDefinition, 'id' | 'v12BossCategory'> | null | undefined
): Volume12BossCategory | undefined {
  if (!monster) return undefined;
  if (monster.v12BossCategory) return monster.v12BossCategory;
  if ((VOLUME12_ANCESTOR_BOSS_IDS as readonly string[]).includes(monster.id)) {
    return VOLUME12_ANCESTOR_BOSS_CATEGORY;
  }
  if ((VOLUME12_TEN_FIEND_IDS as readonly string[]).includes(monster.id)) {
    return 'v12_ten_fiend';
  }
  if (monster.id.startsWith('v12_boss_anlan')) {
    return 'v12_anlan';
  }
  return undefined;
}

/** Rule 2 compatibility interface: captures V11 fixed delta at R29.0 without feeding M_realm/M_gear/M_sys multipliers */
export function createV11BaselineSnapshotCompatibility(
  state: GameState,
  fixedAtkDelta: number,
  fixedDefDelta: number,
  fixedMaxHpDelta: number
): Volume12V11BaselineSnapshot {
  return {
    capturedAtR29Tier0: (state.volume12?.r29InternalTier ?? 0) === 0 && state.realmIndex === 29,
    fixedAtkDelta: Number.isFinite(fixedAtkDelta) ? Math.max(0, fixedAtkDelta) : 0,
    fixedDefDelta: Number.isFinite(fixedDefDelta) ? Math.max(0, fixedDefDelta) : 0,
    fixedMaxHpDelta: Number.isFinite(fixedMaxHpDelta) ? Math.max(0, fixedMaxHpDelta) : 0,
    source: 'r29_bare_panel_anchor',
  };
}

// =========================================================================
// V12 Independent Corruption Engine (isolated from V11 & V9-V10)
// =========================================================================

export function getV12CorruptionResistance(state: GameState): number {
  if (!isModEnabled(state, 'perfect_zhetian')) return 0;
  const flags = state.lore?.plotFlags ?? [];
  let resist = 0;

  // Techniques: 天帝经 / 不灭经 / 他化自在 style resonance (or unlocked V12 research & sage marks)
  if (state.techniques['tech_immortal_sutra'] || state.techniques['tech_v10_origin_stele_sutra']) {
    resist += 0.25;
  }
  if (state.techniques['tech_eternal_immortality'] || flags.includes('flag_v12_sage_diguan_shihao_mark')) {
    resist += 0.25;
  }
  if (state.techniques['tech_tahua_free_method'] || flags.includes('flag_v12_sage_huang_mark')) {
    resist += 0.2;
  }
  if (state.volume12?.primordialResearch?.plateauConsciousnessStudied) {
    resist += 0.05;
  }
  return Math.max(0, Math.min(V12_CORRUPTION_RESIST_CAP, Number(resist.toFixed(4))));
}

export function settleV12CorruptionExposure(
  state: GameState,
  elapsedSec: number,
  mapId: string,
  options?: { isOffline?: boolean; now?: number }
): { delta: number; endCorruption: number } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { delta: 0, endCorruption: state.volume12?.v12Corruption ?? 0 };
  }
  const map = VOLUME12_MAPS[mapId];
  if (!map || !Number.isFinite(elapsedSec) || elapsedSec <= 0) {
    return { delta: 0, endCorruption: state.volume12.v12Corruption };
  }
  const ratePerMin = Math.max(0, map.v12CorruptionRatePerMin ?? 0);
  if (ratePerMin <= 0) {
    return { delta: 0, endCorruption: state.volume12.v12Corruption };
  }

  const resist = getV12CorruptionResistance(state);
  const envMult = map.v12CorruptionEnvMult ?? 1.0;
  const rawDelta = (elapsedSec / 60) * ratePerMin * (1 - resist) * envMult;
  const start = state.volume12.v12Corruption;

  let nextVal = start + rawDelta;
  if (options?.isOffline) {
    // Hard offline cap 60: offline AFK never triggers critical failure or bad ending
    nextVal = start < V12_CORRUPTION_OFFLINE_CAP ? Math.min(V12_CORRUPTION_OFFLINE_CAP, nextVal) : start;
  } else {
    nextVal = Math.min(100, nextVal);
  }
  nextVal = Number(nextVal.toFixed(4));
  state.volume12.v12Corruption = nextVal;
  state.volume12.v12CorruptionLastSettledAt = options?.now ?? Date.now();
  return { delta: Number((nextVal - start).toFixed(4)), endCorruption: nextVal };
}

export function purifyV12CorruptionSafely(
  state: GameState,
  amount = 40
): { ok: boolean; value: number; message: string } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12) {
    return { ok: false, value: 0, message: '第十二卷尚未开启。' };
  }
  state.volume12.v12Corruption = Math.max(0, Number((state.volume12.v12Corruption - Math.max(0, amount)).toFixed(2)));
  const msg = `调息运转护道清气，第十二卷不祥侵蚀值已稳步回落至 ${state.volume12.v12Corruption.toFixed(1)}。`;
  state.volume12.lastActionNote = msg;
  return { ok: true, value: state.volume12.v12Corruption, message: msg };
}

export function useV12PurificationPill(
  state: GameState,
  itemId: 'pill_v12_clear_origin_elixir' | 'pill_v12_pure_lotus_dew'
): { ok: boolean; message: string } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12) {
    return { ok: false, message: '第十二卷尚未开启。' };
  }
  if (getItemCount(state, itemId) < 1) {
    return { ok: false, message: `背包中缺少【${ITEMS[itemId]?.name ?? itemId}】。` };
  }
  removeItemFromInventory(state, itemId, 1);
  const drop = itemId === 'pill_v12_pure_lotus_dew' ? 65 : 40;
  state.volume12.v12Corruption = Math.max(0, Number((state.volume12.v12Corruption - drop).toFixed(2)));
  const msg = `服食【${ITEMS[itemId]?.name}】，驱散 ${drop} 点侵蚀，当前侵蚀：${state.volume12.v12Corruption.toFixed(1)}。`;
  pushV12Log(state, msg);
  return { ok: true, message: msg };
}

// =========================================================================
// Ten Fiends, Anlan 2-Phase, Ten Ancestors Revival & XII-24 Final Altar Battle
// =========================================================================

export function recordV12CombatVictory(
  state: GameState,
  monsterId: string,
  now = Date.now()
): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const v12 = state.volume12;
  if (!v12) return;

  if ((VOLUME12_TEN_FIEND_IDS as readonly string[]).includes(monsterId)) {
    if (!v12.tenFiendsDefeated.includes(monsterId)) {
      v12.tenFiendsDefeated.push(monsterId);
    }
    if (VOLUME12_TEN_FIEND_IDS.every((id) => v12.tenFiendsDefeated.includes(id))) {
      grantPlotFlag(state, 'flag_v12_ten_fiends_all_cleared');
    }
  }

  if (monsterId === 'v12_boss_anlan_xiandi') {
    v12.anlanState.xiandiDefeated = true;
    v12.anlanState.enteredMist = true;
    grantPlotFlag(state, 'flag_v12_anlan_p1_defeated');
    grantPlotFlag(state, 'flag_v12_anlan_entered_mist');
  } else if (monsterId === 'v12_boss_anlan_jidao') {
    v12.anlanState.jidaoDefeated = true;
    v12.anlanState.darkMarkObtained = true;
    grantPlotFlag(state, 'flag_v12_jidao_anlan_defeated');
    grantPlotFlag(state, 'flag_v12_anlan_dark_mark');
  } else if (monsterId === 'v12_boss_anlan_altar_protector') {
    v12.anlanState.altarProtectorCleared = true;
    grantPlotFlag(state, 'flag_v12_altar_anlan_cleared');
  }

  if ((VOLUME12_ANCESTOR_BOSS_IDS as readonly string[]).includes(monsterId)) {
    const cur = v12.ancestorsTracker[monsterId] ?? {
      suppressedCount: 0,
      revivalObservedCount: 0,
      permanentlyTerminated: false,
    };
    cur.suppressedCount += 1;
    // Ancestors ONLY permanently terminate after altar nodes shattered & revival chain severed!
    if (v12.primordialResearch.revivalMechanismCracked && v12.altarFinalBattle.ancestorsTerminated) {
      cur.permanentlyTerminated = true;
    } else {
      cur.revivalObservedCount += 1;
    }
    v12.ancestorsTracker[monsterId] = cur;
    v12.v12CorruptionLastSettledAt = now;
  }
}

export function triggerAltarFinalBattle(
  state: GameState,
  route: 'force' | 'sages',
  now = Date.now()
): { ok: boolean; message: string } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12) {
    return { ok: false, message: '第十二卷尚未开启。' };
  }
  if (!state.unlockedMaps.includes(VOLUME12_ALTAR_FINAL_MAP_ID)) {
    return { ok: false, message: '需先解锁【XII-24 原初终极祭坛】方能触发终局决战。' };
  }
  if (state.currentMapId !== VOLUME12_ALTAR_FINAL_MAP_ID) {
    return { ok: false, message: '请先前往【XII-24 原初终极祭坛】，再主动开启最终祭坛战斗。' };
  }
  const v12 = state.volume12;
  if (route === 'sages' && v12.sageMarks.length < 3) {
    return { ok: false, message: '需集齐至少 3 枚先贤印记方可发动【路线B·借先贤之力】破局。' };
  }

  const breakWindow =
    v12.primordialResearch.plateauConsciousnessStudied &&
    v12.primordialResearch.revivalMechanismCracked
      ? route === 'sages'
        ? 35
        : 20
      : 0;

  v12.altarFinalBattle = {
    ...v12.altarFinalBattle,
    active: true,
    route,
    interferenceBlocked: v12.primordialResearch.consciousnessInterferenceBlocked,
    sourceBreakWindowSec: breakWindow,
    triggeredAt: now,
    previousSafeReturnMapId: 'xii_m22_myriad_ancestor_altar_periphery',
  };
  const msg = `【原初终极祭坛决战启动（${route === 'sages' ? '路线B·先贤共鸣' : '路线A·强攻破源'}）】进入独立终局战斗状态，可击碎四枚本源节点斩断始祖复活根基！`;
  pushV12Log(state, msg, now);
  return { ok: true, message: msg };
}

export function retreatAltarFinalBattle(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12) {
    return { ok: false, message: '第十二卷尚未开启。' };
  }
  const v12 = state.volume12;
  const targetReturnMap =
    v12.altarFinalBattle.previousSafeReturnMapId &&
    state.unlockedMaps.includes(v12.altarFinalBattle.previousSafeReturnMapId)
      ? v12.altarFinalBattle.previousSafeReturnMapId
      : state.unlockedMaps.includes('xii_m18_myriad_emperor_bastion')
        ? 'xii_m18_myriad_emperor_bastion'
        : 'xii_m01_wan_hun_ferry';

  v12.altarFinalBattle.active = false;
  v12.altarFinalBattle.retreatCount += 1;
  state.activity = { type: 'idle' };
  state.combat.activeMonsterId = null;
  state.combat.bossPhaseState = undefined;
  if (state.unlockedMaps.includes(targetReturnMap)) {
    state.currentMapId = targetReturnMap;
  }
  const msg = `已安全撤出终局祭坛独立战斗状态并返回【${MAPS[state.currentMapId]?.name ?? state.currentMapId}】，完整保留研究进度与战备状态以供重试。`;
  pushV12Log(state, msg, now);
  return { ok: true, message: msg };
}

export function attackAltarSourceNode(
  state: GameState,
  nodeIndex: 0 | 1 | 2 | 3,
  rawDamage: number
): { ok: boolean; effectiveDamage: number; nodeDestroyed: boolean; allNodesDestroyed: boolean; message: string } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.altarFinalBattle?.active) {
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
      message: '须先在【XII-24 原初终极祭坛】主动开启最终决战状态。',
    };
  }
  const battle = state.volume12.altarFinalBattle;
  if (!battle.nodesRemaining[nodeIndex]) {
    return {
      ok: true,
      effectiveDamage: 0,
      nodeDestroyed: true,
      allNodesDestroyed: battle.nodesRemaining.every((r) => !r),
      message: `第 ${nodeIndex + 1} 枚祭坛本源节点已被摧毁。`,
    };
  }
  const windowOpen = battle.sourceBreakWindowSec > 0 && battle.interferenceBlocked;
  const effectiveDamage = windowOpen
    ? Math.max(1, rawDamage)
    : Math.max(1, Math.round(rawDamage * 0.001)); // 99.9% shield mitigation when break window closed

  const nextHp = Math.max(0, battle.nodeHp[nodeIndex] - effectiveDamage);
  battle.nodeHp[nodeIndex] = nextHp;
  const nodeDestroyed = nextHp <= 0;
  if (nodeDestroyed) {
    battle.nodesRemaining[nodeIndex] = false;
  }
  const allNodesDestroyed = battle.nodesRemaining.every((rem) => !rem);
  if (allNodesDestroyed) {
    battle.ancestorsTerminated = true;
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      const rec = state.volume12.ancestorsTracker[aid] ?? {
        suppressedCount: 1,
        revivalObservedCount: 0,
        permanentlyTerminated: false,
      };
      rec.permanentlyTerminated = true;
      state.volume12.ancestorsTracker[aid] = rec;
    }
    grantPlotFlag(state, 'flag_v12_altar_origin_shattered');
  }

  return {
    ok: true,
    effectiveDamage,
    nodeDestroyed,
    allNodesDestroyed,
    message: windowOpen
      ? `破源重击命中第 ${nodeIndex + 1} 枚本源节点，造成真实伤害！`
      : `本源护盾激活（99.9% 减伤），请先完成破源研究并阻断高原意识修复！`,
  };
}

export function resolveVolume12Ending(
  state: GameState,
  requestedEnding: 'seal_darkness' | 'shatter_origin' = 'shatter_origin'
): { ok: boolean; ending: Volume12EndingType; message: string } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12) {
    return { ok: false, ending: 'none', message: '第十二卷尚未开启。' };
  }
  const v12 = state.volume12;
  if (v12.endingReached !== 'none') {
    return { ok: false, ending: v12.endingReached, message: `已达成结局【${v12.endingReached}】，三种结局互斥不可覆写。` };
  }

  // Bad ending priority if corruption >= 95 in Chapter 7
  const inCh7 =
    state.currentMapId === 'xii_m22_myriad_ancestor_altar_periphery' ||
    state.currentMapId === 'xii_m23_ten_ancestor_oblivion_hall' ||
    state.currentMapId === 'xii_m24_primordial_ultimate_altar';
  if (inCh7 && v12.v12Corruption >= V12_CORRUPTION_BAD_ENDING_THRESHOLD) {
    v12.endingReached = 'fall_ominous';
    v12.altarFinalBattle.active = false;
    v12.copperCoffinLordPrereqUnlocked = false;
    grantPlotFlag(state, 'flag_v12_ending_fall_ominous');
    const msg = '【结局③ · 堕入不祥】在黑暗祭坛受高浓度原初侵蚀同化，坠入隐藏坏结局路线。';
    pushV12Log(state, msg);
    return { ok: true, ending: 'fall_ominous', message: msg };
  }

  const allNodesDestroyed = v12.altarFinalBattle.nodesRemaining.every((rem) => !rem);
  if (
    requestedEnding === 'shatter_origin' &&
    allNodesDestroyed &&
    v12.primordialResearch.revivalMechanismCracked &&
    v12.primordialResearch.plateauConsciousnessStudied
  ) {
    v12.endingReached = 'shatter_origin';
    v12.altarFinalBattle.active = false;
    v12.altarFinalBattle.ancestorsTerminated = true;
    v12.copperCoffinLordPrereqUnlocked = true;
    grantPlotFlag(state, 'flag_v12_ending_shatter_origin');
    grantPlotFlag(state, 'flag_v12_copper_coffin_lord_prereq');
    syncVolume12Progress(state);
    checkAndGrantAchievements(state);
    const msg =
      '【真结局② · 重创本源】击碎四枚祭坛本源节点、彻底斩断十大始祖复活根基，正式解锁【祭道之上·三世铜棺之主】挑战前置（未自动突破或代战）！';
    pushV12Log(state, msg);
    return { ok: true, ending: 'shatter_origin', message: msg };
  }

  v12.endingReached = 'seal_darkness';
  v12.altarFinalBattle.active = false;
  grantPlotFlag(state, 'flag_v12_ending_seal_darkness');
  const msg = '【结局① · 暂封黑暗】重创外围黑暗祭坛令大祭循环暂时休止，始祖退回沉眠。';
  pushV12Log(state, msg);
  return { ok: true, ending: 'seal_darkness', message: msg };
}

export function syncVolume12Progress(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const v12 = state.volume12;
  if (!v12) return;

  const flags = state.lore?.plotFlags ?? [];
  v12.completedChannels.soulRiver = flags.includes('flag_v12_ch1_channel_complete');
  v12.completedChannels.emperorTomb = flags.includes('flag_v12_ch2_channel_complete');
  v12.completedChannels.fourPoles = flags.includes('flag_v12_ch3_channel_complete');

  if (flags.includes('flag_v12_plateau_consciousness_studied')) {
    v12.primordialResearch.plateauConsciousnessStudied = true;
  }
  if (flags.includes('flag_v12_revival_mechanism_cracked') || flags.includes('flag_v12_revival_research_done')) {
    v12.primordialResearch.revivalMechanismCracked = true;
  }
  if (flags.includes('flag_v12_altar_nodes_located')) {
    v12.primordialResearch.altarNodesLocated = true;
  }
  if (flags.includes('flag_v12_consciousness_interference_blocked')) {
    v12.primordialResearch.consciousnessInterferenceBlocked = true;
  }
  if (flags.includes('flag_v12_netherworld_chain_complete') || flags.includes('flag_v12_netherworld_evidence_found')) {
    v12.primordialResearch.netherworldEvidenceFound = true;
  }

  v12.primordialResearch.l1Fragments = getItemCount(state, 'mat_v12_primordial_l1_fragment');
  v12.primordialResearch.l2HighDensitySamples = getItemCount(state, 'mat_v12_primordial_l2_sample');

  const markMap: [string, string][] = [
    ['flag_v12_sage_wushi_mark', '无始印记'],
    ['flag_v12_sage_duande_mark', '段德印记'],
    ['flag_v12_sage_four_poles_mark', '四极地脉印记'],
    ['flag_v12_sage_huang_mark', '荒天帝印记'],
    ['flag_v12_sage_yefan_henren_mark', '叶凡·狠人印记'],
    ['flag_v12_sage_diguan_shihao_mark', '帝关石昊印记'],
  ];
  for (const [fl, label] of markMap) {
    if (flags.includes(fl) && !v12.sageMarks.includes(label)) {
      v12.sageMarks.push(label);
    }
  }

  for (const mId of VOLUME12_ALL_MAP_IDS) {
    if (state.unlockedMaps.includes(mId) && !v12.exploredMapIds.includes(mId)) {
      v12.exploredMapIds.push(mId);
    }
  }

  // Sync V12 Achievements cleanly (guarded under perfect_zhetian Mod)
  const grantV12Ach = (achId: string, cond: boolean) => {
    if (!cond || state.achievements.includes(achId)) return;
    state.achievements.push(achId);
    if (!v12.v12Achievements.includes(achId)) {
      v12.v12Achievements.push(achId);
    }
  };
  grantV12Ach(
    'ach_v12_three_channels_done',
    v12.completedChannels.soulRiver &&
      v12.completedChannels.emperorTomb &&
      v12.completedChannels.fourPoles
  );
  grantV12Ach('ach_v12_netherworld_archive', v12.primordialResearch.netherworldEvidenceFound);
  grantV12Ach(
    'ach_v12_ten_fiends_and_anlan',
    VOLUME12_TEN_FIEND_IDS.every((id) => v12.tenFiendsDefeated.includes(id)) &&
      v12.anlanState.jidaoDefeated
  );
  grantV12Ach('ach_v12_true_ending_shatter_origin', v12.endingReached === 'shatter_origin');

  v12.canonBeyondJidaoAutoBreakBlocked = true;
}
