import {
  resolveVerifiedV12AnlanState,
  sanitizeValidV12SageMarks,
  sanitizeValidV12TenFiendIds,
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ANCESTOR_BOSS_CATEGORY,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_AUTHORITY_LEVELS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_MIN,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_DAO_TRACE_SOURCE_MAP,
  VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES,
  VOLUME12_RESEARCH_MATERIAL_ACTION_MAP,
  VOLUME12_RESEARCH_MATERIAL_ACTIONS,
  VOLUME12_RESEARCH_NATURAL_SOURCE_MAP,
  VOLUME12_RESEARCH_NATURAL_SOURCES,
  VOLUME12_RESEARCH_TRACK_STAGES,
  VOLUME12_ENDING_RULES,
  VOLUME12_HALF_JIDAO_MAX_LAYER,
  VOLUME12_JIDAO_SUB_STAGES,
  VOLUME12_MAPS,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_R29_INTERNAL_TIERS,
  VOLUME12_R29_STAGE_BREAKTHROUGH_REQS,
  VOLUME12_RESEARCH_PCT_MAX,
  VOLUME12_RESEARCH_PCT_MIN,
  VOLUME12_SAGE_MARK_FLAG_ENTRIES,
  VOLUME12_TEN_FIEND_IDS,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
  VOLUME12_XIANDI_SUBSTAGE_REQS,
  Volume12AnlanEvidenceContext,
  Volume12R29BreakthroughReqSpec,
  Volume12R29CanonicalStageDef,
  Volume12R29TierConfigEntry,
  Volume12ResearchMaterialAction,
  Volume12ResearchStageMeta,
  Volume12RewardTriggerType,
} from '../data/volume12WorldData';
import { XI_COORDINATE_RESULT_ID } from '../data/aboveHeavensSystemsData';
import { ITEMS } from '../data/items';
import { MAPS } from '../data/maps';
import { formatCompactCn } from '../format';
import {
  GameState,
  MonsterDefinition,
  Volume12AltarFinalBattleState,
  Volume12AncestorRecord,
  Volume12AuthorityLevel,
  Volume12BossCategory,
  Volume12EndingType,
  Volume12JidaoSubStage,
  Volume12PanelBreakdown,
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
import { computeDerivedStats, computeR29EntryV11Delta } from './statsSystem';
import { evaluateV12PanelMultipliers, getEffectiveRealmDisplay } from './v12ScalingSystem';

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
    researchSourcesRecorded: [],
    researchActionCounts: {},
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

export function cloneVolume12State(
  src?: Partial<Volume12State>,
  evidence?: Volume12AnlanEvidenceContext
): Volume12State {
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

  const hasExplicitResearchSources = Array.isArray(src.researchSourcesRecorded);
  const researchSourcesRecorded: string[] = hasExplicitResearchSources
    ? Array.from(new Set(src.researchSourcesRecorded!.filter((x) => typeof x === 'string')))
    : [];

  const researchActionCounts: Record<string, number> = {};
  if (src.researchActionCounts && typeof src.researchActionCounts === 'object') {
    for (const [actId, cnt] of Object.entries(src.researchActionCounts)) {
      if (VOLUME12_RESEARCH_MATERIAL_ACTION_MAP[actId]) {
        const n = Math.floor(Number(cnt) || 0);
        const cap = VOLUME12_RESEARCH_MATERIAL_ACTION_MAP[actId].maxRuns;
        if (n > 0) {
          researchActionCounts[actId] = Math.min(cap, n);
        }
      }
    }
  }

  // Stage XII-BATCH3-3A1: One-time idempotent legacy Schema 9 research migration.
  // Only applies when loading a pre-3A1 save (researchSourcesRecorded absent) AND corroborated evidence exists.
  // Never interprets a single legacy boolean as 100%, never fabricates progress without evidence,
  // never lowers existing progress, and never double-grants on subsequent loads or Mod toggles.
  if (!hasExplicitResearchSources && evidence) {
    const evFlags = Array.isArray(evidence.plotFlags) ? evidence.plotFlags : [];
    const evNodes = Array.isArray(evidence.completedNodes) ? evidence.completedNodes : [];
    let conFloor = 0;
    let priFloor = 0;
    let revFloor = 0;
    let revNetherCorroborated = false;
    let revCrackedCorroborated = false;

    for (const rule of VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES) {
      const legacyBoolOk =
        rule.legacyBooleanKey === 'none'
          ? true
          : Boolean(src.primordialResearch?.[rule.legacyBooleanKey]);
      if (!legacyBoolOk) continue;

      const flagOk = rule.requiredCorroboratingFlags.some((fl) => evFlags.includes(fl));
      const nodeOk = rule.requiredCorroboratingNodes.some((nd) => evNodes.includes(nd));
      if (!flagOk && !nodeOk) continue;

      if (rule.track === 'consciousness') {
        conFloor = Math.max(conFloor, rule.migratedFloorPct);
      } else if (rule.track === 'primordial') {
        priFloor = Math.max(priFloor, rule.migratedFloorPct);
      } else if (rule.track === 'revival') {
        revFloor = Math.max(revFloor, rule.migratedFloorPct);
        if (rule.id === 'legacy_rev_netherworld') revNetherCorroborated = true;
        if (rule.id === 'legacy_rev_cracked') revCrackedCorroborated = true;
      }
    }
    if (revNetherCorroborated && revCrackedCorroborated) {
      revFloor = Math.max(revFloor, 65);
    }

    if (conFloor > 0 && researchProgress.consciousnessPct < conFloor) {
      researchProgress.consciousnessPct = conFloor;
    }
    if (priFloor > 0 && researchProgress.primordialPct < priFloor) {
      researchProgress.primordialPct = priFloor;
    }
    if (revFloor > 0 && researchProgress.revivalPct < revFloor) {
      researchProgress.revivalPct = revFloor;
    }
    if (conFloor > 0 || priFloor > 0 || revFloor > 0) {
      researchSourcesRecorded.push('legacy_migration:schema9_v1');
    }
  }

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
    researchSourcesRecorded,
    researchActionCounts,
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
    anlanState: resolveVerifiedV12AnlanState(src.anlanState, evidence),
    tenFiendsDefeated: sanitizeValidV12TenFiendIds(src.tenFiendsDefeated),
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
    sageMarks: sanitizeValidV12SageMarks(src.sageMarks),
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

export function captureV11BaselineSnapshotOnR29Entry(state: GameState): Volume12V11BaselineSnapshot | null {
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29) {
    return null;
  }
  const v12 = ensureVolume12State(state);
  // Idempotent lock: once captured at R29.0, or if already past tier 0, never overwrite or re-amplify
  if (v12.v11BaselineSnapshot?.capturedAtR29Tier0 || v12.r29InternalTier > 0 || v12.enteredAt !== null) {
    return v12.v11BaselineSnapshot ?? null;
  }
  const delta = computeR29EntryV11Delta(state);
  const snap = createV11BaselineSnapshotCompatibility(
    state,
    delta.fixedAtkDelta,
    delta.fixedDefDelta,
    delta.fixedMaxHpDelta
  );
  v12.v11BaselineSnapshot = snap;
  return snap;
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
  captureV11BaselineSnapshotOnR29Entry(state);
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

/**
 * 生产环境已封闭直接覆写道痕的入口（Stage XII-BATCH3-3A1-R1）。
 * 道痕只能通过合法配置来源 recordV12DaoTraceSource / 真实战斗结算发放；无论是否传入任何 options 或伪造 caller，一律拒绝。
 */
export function setV12DaoTraceInsight(
  state: GameState,
  _value: unknown,
  _options?: unknown
): { ok: boolean; value: number; reason?: string } {
  void _value;
  void _options;
  const v12 = ensureVolume12State(state);
  return {
    ok: false,
    value: normalizeV12DaoTraceInsight(v12.daoTraceInsight),
    reason: '生产环境禁止直接覆写道痕数值，请通过合法配置来源 recordV12DaoTraceSource 发放。',
  };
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

/**
 * 生产环境已封闭直接覆写三条研究进度的入口（Stage XII-BATCH3-3A1-R1）。
 * 三条研究只能通过合法自然来源 recordV12ResearchSource 或主动耗材研究 advanceV12ResearchTrack 推进；无论是否传入任何 options 或伪造 caller，一律拒绝。
 */
export function setV12ResearchTrackProgress(
  state: GameState,
  track: Volume12ResearchTrackKey,
  _value: unknown,
  _options?: unknown
): { ok: boolean; value: number; reason?: string } {
  void _value;
  void _options;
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

  return {
    ok: false,
    value: normalizeV12ResearchPct(progress[key]),
    reason: '生产环境禁止直接覆写研究进度，请通过合法自然来源或主动耗材研究接口推进。',
  };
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
// Batch 2: R29 Internal 13-Stage Formal Breakthrough Engine (B2-01)
// =========================================================================

export {
  evaluateV12CombatMechFactor,
  evaluateV12GearMultiplier,
  evaluateV12PanelMultipliers,
  evaluateV12RealmMultiplier,
  evaluateV12SysMultiplier,
  getEffectiveRealmDisplay,
} from './v12ScalingSystem';

export interface Volume12BreakthroughChecklistItem {
  label: string;
  met: boolean;
  currentText: string;
  requiredText: string;
}

export interface Volume12R29BreakthroughCheckResult {
  canBreakthrough: boolean;
  isMaxInternalStage: boolean;
  currentStageId: Volume12R29StageId;
  currentLabel: string;
  nextTargetKind: 'xiandi_substage' | 'canonical_stage' | null;
  nextTargetKey: string | null;
  nextTargetLabel: string | null;
  nextStageDef: Volume12R29CanonicalStageDef | null;
  nextXiandiSubStage: Volume12XiandiInternalSubStage | null;
  reqSpec: Volume12R29BreakthroughReqSpec | null;
  checklist: Volume12BreakthroughChecklistItem[];
  unmetReasons: string[];
}

export function getV12NextBreakthroughTarget(state: GameState): {
  kind: 'xiandi_substage' | 'canonical_stage' | null;
  targetKey: string | null;
  nextXiandiSubStage: Volume12XiandiInternalSubStage | null;
  nextStageDef: Volume12R29CanonicalStageDef | null;
  reqSpec: Volume12R29BreakthroughReqSpec | null;
} {
  const v12 = state.volume12;
  if (!v12) {
    return {
      kind: null,
      targetKey: null,
      nextXiandiSubStage: null,
      nextStageDef: null,
      reqSpec: null,
    };
  }
  const curStage = getCanonicalV12R29StageInfo(state);
  if (curStage.id === 'r29_xiandi_internal') {
    const sub: Volume12XiandiInternalSubStage = v12.xiandiInternalSubStage ?? 'entry';
    if (sub === 'entry') {
      return {
        kind: 'xiandi_substage',
        targetKey: 'xiandi_refined',
        nextXiandiSubStage: 'refined',
        nextStageDef: null,
        reqSpec: VOLUME12_XIANDI_SUBSTAGE_REQS.refined,
      };
    }
    if (sub === 'refined') {
      return {
        kind: 'xiandi_substage',
        targetKey: 'xiandi_peak',
        nextXiandiSubStage: 'peak',
        nextStageDef: null,
        reqSpec: VOLUME12_XIANDI_SUBSTAGE_REQS.peak,
      };
    }
  }

  if (!curStage.nextStageId) {
    return {
      kind: null,
      targetKey: null,
      nextXiandiSubStage: null,
      nextStageDef: null,
      reqSpec: null,
    };
  }

  const nextDef =
    VOLUME12_R29_CANONICAL_STAGES.find((s) => s.id === curStage.nextStageId) ?? null;
  if (!nextDef || nextDef.id === 'r29_xiandi_internal') {
    return {
      kind: null,
      targetKey: null,
      nextXiandiSubStage: null,
      nextStageDef: null,
      reqSpec: null,
    };
  }
  return {
    kind: 'canonical_stage',
    targetKey: nextDef.id,
    nextXiandiSubStage: null,
    nextStageDef: nextDef,
    reqSpec: VOLUME12_R29_STAGE_BREAKTHROUGH_REQS[nextDef.id],
  };
}

export function checkV12R29InternalBreakthrough(
  state: GameState
): Volume12R29BreakthroughCheckResult {
  const display = getEffectiveRealmDisplay(state);
  const curStage = getCanonicalV12R29StageInfo(state);

  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29 || !state.volume12?.enteredAt) {
    return {
      canBreakthrough: false,
      isMaxInternalStage: false,
      currentStageId: curStage.id,
      currentLabel: display.fullName,
      nextTargetKind: null,
      nextTargetKey: null,
      nextTargetLabel: null,
      nextStageDef: null,
      nextXiandiSubStage: null,
      reqSpec: null,
      checklist: [],
      unmetReasons: ['需开启《完美遮天》Mod、达到仙帝境（R29）并先踏入第十二卷【诡异高原】。'],
    };
  }

  const v12 = state.volume12;
  const target = getV12NextBreakthroughTarget(state);
  if (!target.kind || !target.reqSpec) {
    return {
      canBreakthrough: false,
      isMaxInternalStage: true,
      currentStageId: curStage.id,
      currentLabel: display.fullName,
      nextTargetKind: null,
      nextTargetKey: null,
      nextTargetLabel: null,
      nextStageDef: null,
      nextXiandiSubStage: null,
      reqSpec: null,
      checklist: [],
      unmetReasons: [],
    };
  }

  const req = target.reqSpec;
  const checklist: Volume12BreakthroughChecklistItem[] = [];
  const unmetReasons: string[] = [];

  // 1. Cultivation XP
  const hasXp = state.cultivationXp >= req.cultivationXp;
  checklist.push({
    label: '修为沉淀',
    met: hasXp,
    currentText: formatCompactCn(state.cultivationXp),
    requiredText: formatCompactCn(req.cultivationXp),
  });
  if (!hasXp) {
    unmetReasons.push(`修为不足：需 ${formatCompactCn(req.cultivationXp)}`);
  }

  // 2. Materials
  for (const ir of req.requiredItems) {
    const owned = getItemCount(state, ir.itemId);
    const met = owned >= ir.count;
    const itemName = ITEMS[ir.itemId]?.name ?? ir.itemId;
    checklist.push({
      label: `突破资粮 · ${itemName}`,
      met,
      currentText: `${owned}`,
      requiredText: `${ir.count}`,
    });
    if (!met) {
      unmetReasons.push(`缺少【${itemName}】：${owned} / ${ir.count}`);
    }
  }

  // 3. Dao Trace Insight
  const trace = normalizeV12DaoTraceInsight(v12.daoTraceInsight);
  const traceMet = trace >= req.minDaoTraceInsight;
  checklist.push({
    label: '道痕感悟',
    met: traceMet,
    currentText: `${trace}`,
    requiredText: `${req.minDaoTraceInsight}`,
  });
  if (!traceMet) {
    unmetReasons.push(`道痕感悟不足：${trace} / ${req.minDaoTraceInsight}`);
  }

  // 4. Xiandi Peak check before Half-step 1
  if (req.requireXiandiPeak) {
    const isPeak = (v12.xiandiInternalSubStage ?? 'entry') === 'peak';
    checklist.push({
      label: '仙帝内部极巅沉淀',
      met: isPeak,
      currentText: isPeak ? '极巅临界' : (VOLUME12_XIANDI_INTERNAL_SUBSTAGES.find((s) => s.id === (v12.xiandiInternalSubStage ?? 'entry'))?.label ?? '初踏高原'),
      requiredText: '仙帝极巅·半步临界',
    });
    if (!isPeak) {
      unmetReasons.push('须先完成仙帝内部三阶段沉淀至【仙帝极巅·半步临界】。');
    }
  }

  // 5. Main Channels
  if (req.minChannelsCompleted !== undefined) {
    const doneCount =
      (v12.completedChannels.soulRiver ? 1 : 0) +
      (v12.completedChannels.emperorTomb ? 1 : 0) +
      (v12.completedChannels.fourPoles ? 1 : 0);
    const met = doneCount >= req.minChannelsCompleted;
    checklist.push({
      label: '三大黑暗主通道贯通',
      met,
      currentText: `${doneCount} 条`,
      requiredText: `${req.minChannelsCompleted} 条`,
    });
    if (!met) {
      unmetReasons.push(`黑暗主通道未贯通：${doneCount} / ${req.minChannelsCompleted}`);
    }
  }

  // 6. V12 Explored Maps
  if (req.minExploredV12Maps !== undefined) {
    const exploredCount = new Set([
      ...v12.exploredMapIds,
      ...VOLUME12_ALL_MAP_IDS.filter((id) => state.unlockedMaps.includes(id)),
    ]).size;
    const met = exploredCount >= req.minExploredV12Maps;
    checklist.push({
      label: '诡异高原探索度',
      met,
      currentText: `${exploredCount} 域`,
      requiredText: `${req.minExploredV12Maps} 域`,
    });
    if (!met) {
      unmetReasons.push(`已探索高原区域不足：${exploredCount} / ${req.minExploredV12Maps}`);
    }
  }

  // 7. Required Map Unlocked
  if (req.requiredUnlockedMapId) {
    const unlocked = state.unlockedMaps.includes(req.requiredUnlockedMapId);
    const mapName = MAPS[req.requiredUnlockedMapId]?.name ?? req.requiredUnlockedMapId;
    checklist.push({
      label: `区域解锁 · ${mapName}`,
      met: unlocked,
      currentText: unlocked ? '已抵达' : '未解锁',
      requiredText: '已解锁',
    });
    if (!unlocked) {
      unmetReasons.push(`需先解锁区域【${mapName}】`);
    }
  }

  // 8. Ten Fiends
  if (req.minTenFiendsDefeated !== undefined) {
    const count = sanitizeValidV12TenFiendIds(v12.tenFiendsDefeated).length;
    const met = count >= req.minTenFiendsDefeated;
    checklist.push({
      label: '古史十凶镇压',
      met,
      currentText: `${count}`,
      requiredText: `${req.minTenFiendsDefeated}`,
    });
    if (!met) {
      unmetReasons.push(`须先镇压至少 ${req.minTenFiendsDefeated} 位十凶（当前 ${count}）`);
    }
  }

  // 9. Anlan Milestones (verified against plotFlags / defeatedBosses)
  const verifiedAnlan = resolveVerifiedV12AnlanState(v12.anlanState, {
    plotFlags: state.lore?.plotFlags,
    defeatedBosses: state.defeatedBosses,
  });
  if (req.requireAnlanXiandiDefeated) {
    const met = verifiedAnlan.xiandiDefeated;
    checklist.push({
      label: '击破一阶段仙帝安澜',
      met,
      currentText: met ? '已击破' : '未达成',
      requiredText: '已击破',
    });
    if (!met) unmetReasons.push('须先击破【一阶段 · 仙帝安澜】。');
  }
  if (req.requireAnlanJidaoDefeated) {
    const met = verifiedAnlan.jidaoDefeated;
    checklist.push({
      label: '镇压二阶段准祭道安澜',
      met,
      currentText: met ? '已镇压' : '未达成',
      requiredText: '已镇压',
    });
    if (!met) unmetReasons.push('须先镇压【二阶段 · 准祭道安澜】。');
  }
  if (req.requireAltarProtectorCleared) {
    const met = verifiedAnlan.altarProtectorCleared;
    checklist.push({
      label: '扫清黑暗祭坛护道大阵',
      met,
      currentText: met ? '已扫清' : '未达成',
      requiredText: '已扫清',
    });
    if (!met) unmetReasons.push('须先击破【祭坛护道者 · 安澜投影】。');
  }

  // 10. Sage Marks
  if (req.minSageMarks !== undefined) {
    const cnt = sanitizeValidV12SageMarks(v12.sageMarks).length;
    const met = cnt >= req.minSageMarks;
    checklist.push({
      label: '先贤大道印记',
      met,
      currentText: `${cnt}`,
      requiredText: `${req.minSageMarks}`,
    });
    if (!met) unmetReasons.push(`先贤印记不足：${cnt} / ${req.minSageMarks}`);
  }

  // 11. Suppressed Ancestors
  if (req.minSuppressedAncestors !== undefined) {
    const cnt = VOLUME12_ANCESTOR_BOSS_IDS.filter(
      (id) => (v12.ancestorsTracker[id]?.suppressedCount ?? 0) >= 1
    ).length;
    const met = cnt >= req.minSuppressedAncestors;
    checklist.push({
      label: '压制十大诡异始祖',
      met,
      currentText: `${cnt} 尊`,
      requiredText: `${req.minSuppressedAncestors} 尊`,
    });
    if (!met) unmetReasons.push(`须至少压制 ${req.minSuppressedAncestors} 尊诡异始祖（当前 ${cnt} 尊）`);
  }

  // 12. Research Retention Gate (preserves >=75% without auto-filling 100%)
  if (req.minAllResearchPct !== undefined) {
    const rp = v12.researchProgress ?? { consciousnessPct: 0, primordialPct: 0, revivalPct: 0 };
    const minPct = Math.min(rp.consciousnessPct, rp.primordialPct, rp.revivalPct);
    const met = minPct >= req.minAllResearchPct;
    checklist.push({
      label: '原初三线研究沉淀（最低线）',
      met,
      currentText: `${minPct.toFixed(1)}%`,
      requiredText: `${req.minAllResearchPct}%`,
    });
    if (!met) {
      unmetReasons.push(`三条原初研究进度须全部达到 ${req.minAllResearchPct}%（当前最低 ${minPct.toFixed(1)}%）`);
    }
  }

  return {
    canBreakthrough: unmetReasons.length === 0,
    isMaxInternalStage: false,
    currentStageId: curStage.id,
    currentLabel: display.fullName,
    nextTargetKind: target.kind,
    nextTargetKey: target.targetKey,
    nextTargetLabel: req.targetLabel,
    nextStageDef: target.nextStageDef,
    nextXiandiSubStage: target.nextXiandiSubStage,
    reqSpec: req,
    checklist,
    unmetReasons,
  };
}

export function attemptV12R29InternalBreakthrough(
  state: GameState,
  now = Date.now()
): {
  ok: boolean;
  targetKey: string | null;
  targetLabel: string | null;
  message: string;
  unmetReasons: string[];
  realmIndex: number;
  breakdown?: Volume12PanelBreakdown;
} {
  const check = checkV12R29InternalBreakthrough(state);
  if (!check.canBreakthrough || !check.reqSpec || !check.nextTargetKind) {
    return {
      ok: false,
      targetKey: check.nextTargetKey,
      targetLabel: check.nextTargetLabel,
      message: check.unmetReasons[0] ?? (check.isMaxInternalStage ? '已臻至 R29【祭道深耕】巅峰。' : '尚未满足 R29 内部突破条件。'),
      unmetReasons: check.unmetReasons,
      realmIndex: state.realmIndex,
    };
  }

  const v12 = ensureVolume12State(state);
  const req = check.reqSpec;

  if (check.nextTargetKind === 'canonical_stage') {
    if (!check.nextStageDef) {
      return {
        ok: false,
        targetKey: null,
        targetLabel: null,
        message: '目标阶段定义异常。',
        unmetReasons: ['目标阶段定义异常'],
        realmIndex: state.realmIndex,
      };
    }
    const curStage = getCanonicalV12R29StageInfo(state);
    const trans = validateV12R29StageTransition(curStage.id, check.nextStageDef.id);
    if (!trans.ok) {
      return {
        ok: false,
        targetKey: check.nextTargetKey,
        targetLabel: check.nextTargetLabel,
        message: trans.reason ?? '违反 R29 单向跃迁限制。',
        unmetReasons: [trans.reason ?? '违反 R29 单向跃迁限制。'],
        realmIndex: state.realmIndex,
      };
    }
    if (
      check.nextStageDef.phaseCategory === 'half_step_jidao' &&
      check.nextStageDef.halfJidaoLayer > VOLUME12_HALF_JIDAO_MAX_LAYER
    ) {
      return {
        ok: false,
        targetKey: null,
        targetLabel: null,
        message: '半步祭道严格封顶九重。',
        unmetReasons: ['半步祭道严格封顶九重。'],
        realmIndex: state.realmIndex,
      };
    }
  }

  // Deduct cultivation XP and required items atomically AFTER all checks succeed
  state.cultivationXp = Math.max(0, state.cultivationXp - req.cultivationXp);
  for (const ir of req.requiredItems) {
    removeItemFromInventory(state, ir.itemId, ir.count);
  }

  // Advance internal state cleanly while ALWAYS preserving base realmIndex === 29
  state.realmIndex = 29;
  if (check.nextTargetKind === 'xiandi_substage' && check.nextXiandiSubStage) {
    v12.xiandiInternalSubStage = check.nextXiandiSubStage;
  } else if (check.nextTargetKind === 'canonical_stage' && check.nextStageDef) {
    const nextDef = check.nextStageDef;
    // Entering Jidao Initial MUST preserve >=75% research snapshot and NEVER auto-fill 100%
    if (nextDef.id === 'r29_jidao_initial') {
      const rp = v12.researchProgress ?? {
        consciousnessPct: 0,
        primordialPct: 0,
        revivalPct: 0,
      };
      v12.researchProgress = {
        ...rp,
        lockedBeforeJidaoPctFloor: Math.min(
          rp.consciousnessPct,
          rp.primordialPct,
          rp.revivalPct
        ),
      };
    }
    v12.r29InternalTier = nextDef.tier;
    v12.r29StageId = nextDef.id;
    v12.jidaoSubStage = nextDef.jidaoSubStage;
  }

  state.statsTracker.totalBreakthroughs += 1;
  syncVolume12Progress(state);

  // Recompute derived stats & restore HP / Qi cleanly
  const nextStats = computeDerivedStats(state);
  state.currentHp = nextStats.maxHp;
  state.currentQi = nextStats.maxQi;

  const multEval = evaluateV12PanelMultipliers(state);
  const msg = `【R29 内部蜕变成功】步入【${req.targetLabel}】！当前境界倍率 M_realm = ${multEval.mRealm.toFixed(2)}×，总倍率 M_panel = ${multEval.mPanel.toFixed(2)}×（基础境界仍保持 R29·仙帝底座）。`;
  pushV12Log(state, msg, now);
  appendLog(state, 'realm', msg, 'gold');

  return {
    ok: true,
    targetKey: check.nextTargetKey,
    targetLabel: req.targetLabel,
    message: msg,
    unmetReasons: [],
    realmIndex: state.realmIndex,
    breakdown: nextStats.v12Breakdown,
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

  // Stage XII-BATCH3-3A1: Settle one-time boss victory Dao Trace & Research rewards (idempotent)
  settleV12BossVictoryRewards(state, monsterId, now);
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
  v12.tenFiendsDefeated = sanitizeValidV12TenFiendIds(v12.tenFiendsDefeated);
  v12.sageMarks = sanitizeValidV12SageMarks(v12.sageMarks);
  if (route === 'sages' && v12.sageMarks.length < 3) {
    return { ok: false, message: '需集齐至少 3 枚合法先贤印记方可发动【路线B·借先贤之力】破局。' };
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

  v12.tenFiendsDefeated = sanitizeValidV12TenFiendIds(v12.tenFiendsDefeated);
  v12.sageMarks = sanitizeValidV12SageMarks(v12.sageMarks);
  for (const [fl, label] of VOLUME12_SAGE_MARK_FLAG_ENTRIES) {
    if (flags.includes(fl) && !v12.sageMarks.includes(label)) {
      v12.sageMarks.push(label);
    }
  }
  v12.anlanState = resolveVerifiedV12AnlanState(v12.anlanState, {
    plotFlags: flags,
    defeatedBosses: state.defeatedBosses,
  });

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

  // Stage XII-BATCH3-3A1: Settle one-time main channel Dao Trace rewards & converge research dual-source
  if (v12.enteredAt) {
    if (v12.completedChannels.soulRiver) {
      recordV12DaoTraceSource(state, 'dao_ch1_complete');
    }
    if (v12.completedChannels.emperorTomb) {
      recordV12DaoTraceSource(state, 'dao_ch2_complete');
    }
    if (v12.completedChannels.fourPoles) {
      recordV12DaoTraceSource(state, 'dao_ch3_complete');
    }
  }
  syncV12ResearchDualSource(state);

  v12.canonBeyondJidaoAutoBreakBlocked = true;
}

// =========================================================================
// Stage XII-BATCH3-3A1: Authoritative Dao Trace & Three Research Engines
// =========================================================================

interface V12TriggerVerifyOptions {
  verifiedCombatVictoryMonsterId?: string;
}

function getResearchTrackFieldKey(
  track: Volume12ResearchTrackKey
): 'consciousnessPct' | 'primordialPct' | 'revivalPct' {
  if (track === 'consciousness') return 'consciousnessPct';
  if (track === 'primordial') return 'primordialPct';
  return 'revivalPct';
}

function verifyV12TriggerEvidence(
  state: GameState,
  triggerType: Volume12RewardTriggerType,
  triggerTargetId: string,
  options?: V12TriggerVerifyOptions
): { ok: boolean; reason?: string } {
  if (triggerType === 'node') {
    const completed = state.exploration?.completedNodes ?? [];
    if (!completed.includes(triggerTargetId)) {
      return { ok: false, reason: `尚未完成对应探索节点（${triggerTargetId}），无法发放奖励。` };
    }
    return { ok: true };
  }
  if (triggerType === 'puzzle') {
    const solved = Boolean(state.exploration?.puzzles?.[triggerTargetId]?.solved);
    if (!solved) {
      return { ok: false, reason: `尚未破解对应机关解谜（${triggerTargetId}），无法发放奖励。` };
    }
    return { ok: true };
  }
  if (triggerType === 'quest') {
    const status = state.quests?.[triggerTargetId]?.status;
    if (status !== 'claimed' && status !== 'completed') {
      return { ok: false, reason: `尚未完成或领取对应任务（${triggerTargetId}），无法发放奖励。` };
    }
    return { ok: true };
  }
  if (triggerType === 'plot_flag') {
    const flags = state.lore?.plotFlags ?? [];
    if (!flags.includes(triggerTargetId)) {
      return { ok: false, reason: `尚未满足对应剧情里程碑标记（${triggerTargetId}）。` };
    }
    return { ok: true };
  }
  if (triggerType === 'boss') {
    const v12 = state.volume12;
    const defeated =
      options?.verifiedCombatVictoryMonsterId === triggerTargetId ||
      (state.defeatedBosses ?? []).includes(triggerTargetId) ||
      Boolean(v12?.tenFiendsDefeated?.includes(triggerTargetId)) ||
      (v12?.ancestorsTracker?.[triggerTargetId]?.suppressedCount ?? 0) >= 1 ||
      (triggerTargetId === 'v12_boss_anlan_xiandi' && Boolean(v12?.anlanState?.xiandiDefeated)) ||
      (triggerTargetId === 'v12_boss_anlan_jidao' && Boolean(v12?.anlanState?.jidaoDefeated)) ||
      (triggerTargetId === 'v12_boss_anlan_altar_protector' &&
        Boolean(v12?.anlanState?.altarProtectorCleared));
    if (!defeated) {
      return { ok: false, reason: `尚未击败对应第十二卷关键强敌（${triggerTargetId}）。` };
    }
    return { ok: true };
  }
  return { ok: false, reason: '未知触发校验类型。' };
}

export interface Volume12DaoTraceGrantResult {
  ok: boolean;
  granted: boolean;
  delta: number;
  total: number;
  sourceId: string;
  message: string;
}

/**
 * 权威一次性道痕来源结算接口。
 * 严格校验 Mod 状态、配置白名单、去重记录与权威游戏证据，不接受外部传入任意奖励数值。
 */
function recordV12DaoTraceSourceInternal(
  state: GameState,
  sourceId: string,
  internalCombatVictoryMonsterId?: string
): Volume12DaoTraceGrantResult {
  const options: V12TriggerVerifyOptions | undefined = internalCombatVictoryMonsterId
    ? { verifiedCombatVictoryMonsterId: internalCombatVictoryMonsterId }
    : undefined;
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      total: normalizeV12DaoTraceInsight(state.volume12?.daoTraceInsight ?? 0),
      sourceId: String(sourceId ?? ''),
      message: '第十二卷尚未开启或未启用《完美遮天》Mod，无法结算道痕。',
    };
  }
  if (typeof sourceId !== 'string' || !sourceId.trim()) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      total: normalizeV12DaoTraceInsight(state.volume12.daoTraceInsight),
      sourceId: '',
      message: '道痕来源 ID 不能为空。',
    };
  }
  const spec = VOLUME12_DAO_TRACE_SOURCE_MAP[sourceId];
  if (!spec) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      total: normalizeV12DaoTraceInsight(state.volume12.daoTraceInsight),
      sourceId,
      message: `非法或未登记的道痕来源 ID：${sourceId}。`,
    };
  }
  if (!Number.isInteger(spec.amount) || spec.amount <= 0) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      total: normalizeV12DaoTraceInsight(state.volume12.daoTraceInsight),
      sourceId,
      message: '道痕奖励配置异常。',
    };
  }

  const v12 = state.volume12;
  if (!Array.isArray(v12.daoTraceSourcesRecorded)) {
    v12.daoTraceSourcesRecorded = [];
  }
  if (v12.daoTraceSourcesRecorded.includes(sourceId)) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      total: normalizeV12DaoTraceInsight(v12.daoTraceInsight),
      sourceId,
      message: `一次性道痕来源【${spec.label}】已领取，不可重复发放。`,
    };
  }

  const evCheck = verifyV12TriggerEvidence(state, spec.triggerType, spec.triggerTargetId, options);
  if (!evCheck.ok) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      total: normalizeV12DaoTraceInsight(v12.daoTraceInsight),
      sourceId,
      message: evCheck.reason ?? '尚未满足道痕发放的权威游戏条件。',
    };
  }

  const before = normalizeV12DaoTraceInsight(v12.daoTraceInsight);
  const after = normalizeV12DaoTraceInsight(before + spec.amount);
  const delta = after - before;
  v12.daoTraceInsight = after;
  v12.daoTraceSourcesRecorded.push(sourceId);

  return {
    ok: true,
    granted: true,
    delta,
    total: after,
    sourceId,
    message: `【道痕感悟 +${delta}】来源：${spec.label}（当前 ${after} / ${VOLUME12_DAO_TRACE_MAX}）。`,
  };
}

/**
 * 对外公开的一次性道痕来源结算接口（Stage XII-BATCH3-3A1-R1）。
 * 不接受调用方自行传入任何 Boss 战斗凭证参数，仅信任权威游戏状态。
 */
export function recordV12DaoTraceSource(
  state: GameState,
  sourceId: string
): Volume12DaoTraceGrantResult {
  return recordV12DaoTraceSourceInternal(state, sourceId);
}

export interface Volume12ResearchGrantResult {
  ok: boolean;
  granted: boolean;
  track?: Volume12ResearchTrackKey;
  delta: number;
  value: number;
  sourceId: string;
  message: string;
}

/**
 * 权威一次性自然研究来源结算接口（探索节点 / 解谜 / 任务 / 关键 Boss 首杀）。
 * 三条研究严格独立推进，互不串扰，严格限制在 0..100%，不接受外部传入任意数值。
 */
function recordV12ResearchSourceInternal(
  state: GameState,
  sourceId: string,
  internalCombatVictoryMonsterId?: string
): Volume12ResearchGrantResult {
  const options: V12TriggerVerifyOptions | undefined = internalCombatVictoryMonsterId
    ? { verifiedCombatVictoryMonsterId: internalCombatVictoryMonsterId }
    : undefined;
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      value: 0,
      sourceId: String(sourceId ?? ''),
      message: '第十二卷尚未开启或未启用《完美遮天》Mod，无法推进研究进度。',
    };
  }
  if (typeof sourceId !== 'string' || !sourceId.trim()) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      value: 0,
      sourceId: '',
      message: '研究来源 ID 不能为空。',
    };
  }
  const spec = VOLUME12_RESEARCH_NATURAL_SOURCE_MAP[sourceId];
  if (!spec) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      value: 0,
      sourceId,
      message: `非法或未登记的研究来源 ID：${sourceId}。`,
    };
  }

  const v12 = state.volume12;
  if (!v12.researchProgress) {
    v12.researchProgress = { consciousnessPct: 0, primordialPct: 0, revivalPct: 0 };
  }
  if (!Array.isArray(v12.researchSourcesRecorded)) {
    v12.researchSourcesRecorded = [];
  }
  const fieldKey = getResearchTrackFieldKey(spec.track);
  const currentVal = normalizeV12ResearchPct(v12.researchProgress[fieldKey]);

  if (v12.researchSourcesRecorded.includes(sourceId)) {
    return {
      ok: false,
      granted: false,
      track: spec.track,
      delta: 0,
      value: currentVal,
      sourceId,
      message: `一次性研究来源【${spec.label}】已记录，不可重复领取。`,
    };
  }

  const evCheck = verifyV12TriggerEvidence(state, spec.triggerType, spec.triggerTargetId, options);
  if (!evCheck.ok) {
    return {
      ok: false,
      granted: false,
      track: spec.track,
      delta: 0,
      value: currentVal,
      sourceId,
      message: evCheck.reason ?? '尚未满足研究推进的权威游戏条件。',
    };
  }

  const nextVal = normalizeV12ResearchPct(currentVal + spec.pctGain);
  const delta = Number((nextVal - currentVal).toFixed(4));
  v12.researchProgress[fieldKey] = nextVal;
  v12.researchSourcesRecorded.push(sourceId);
  syncV12ResearchDualSource(state);

  const trackLabel =
    spec.track === 'consciousness'
      ? '高原意识研究'
      : spec.track === 'primordial'
        ? '原初本质研究'
        : '复活机制研究';

  return {
    ok: true,
    granted: true,
    track: spec.track,
    delta,
    value: nextVal,
    sourceId,
    message: `【${trackLabel} +${delta}%】来源：${spec.label}（当前 ${nextVal}%）。`,
  };
}

/**
 * 对外公开的一次性自然研究来源结算接口（Stage XII-BATCH3-3A1-R1）。
 * 不接受调用方自行传入任何 Boss 战斗凭证参数，仅信任权威游戏状态。
 */
export function recordV12ResearchSource(
  state: GameState,
  sourceId: string
): Volume12ResearchGrantResult {
  return recordV12ResearchSourceInternal(state, sourceId);
}

export interface Volume12ResearchActionStatus {
  action: Volume12ResearchMaterialAction;
  usedRuns: number;
  remainingRuns: number;
  canExecute: boolean;
  missingItems: { itemId: string; itemName: string; owned: number; required: number }[];
  reason?: string;
}

export function getV12ResearchActionStatus(
  state: GameState,
  actionId: string
): Volume12ResearchActionStatus | null {
  const action = VOLUME12_RESEARCH_MATERIAL_ACTION_MAP[actionId];
  if (!action) return null;

  const v12 = state.volume12;
  const usedRuns = Math.max(0, Math.floor(v12?.researchActionCounts?.[actionId] ?? 0));
  const remainingRuns = Math.max(0, action.maxRuns - usedRuns);
  const fieldKey = getResearchTrackFieldKey(action.track);
  const curPct = normalizeV12ResearchPct(v12?.researchProgress?.[fieldKey] ?? 0);

  const missingItems = action.costItems
    .map((ci) => {
      const owned = getItemCount(state, ci.itemId);
      return {
        itemId: ci.itemId,
        itemName: ITEMS[ci.itemId]?.name ?? ci.itemId,
        owned,
        required: ci.count,
      };
    })
    .filter((entry) => entry.owned < entry.required);

  if (!isModEnabled(state, 'perfect_zhetian') || !v12?.enteredAt) {
    return {
      action,
      usedRuns,
      remainingRuns,
      canExecute: false,
      missingItems,
      reason: '需先启用《完美遮天》Mod 并踏入第十二卷。',
    };
  }
  if (remainingRuns <= 0) {
    return {
      action,
      usedRuns,
      remainingRuns: 0,
      canExecute: false,
      missingItems,
      reason: '该阶段研究推演已达上限。',
    };
  }
  if (curPct >= VOLUME12_RESEARCH_PCT_MAX) {
    return {
      action,
      usedRuns,
      remainingRuns,
      canExecute: false,
      missingItems,
      reason: '该研究路线已达 100%。',
    };
  }
  if (action.minTrackPct !== undefined && curPct < action.minTrackPct) {
    return {
      action,
      usedRuns,
      remainingRuns,
      canExecute: false,
      missingItems,
      reason: `需先将该研究推进至 ${action.minTrackPct}%（当前 ${curPct}%）。`,
    };
  }
  if (
    action.requiredCompletedNodeId &&
    !(state.exploration?.completedNodes ?? []).includes(action.requiredCompletedNodeId)
  ) {
    return {
      action,
      usedRuns,
      remainingRuns,
      canExecute: false,
      missingItems,
      reason: '需先完成对应核心探索节点的实地测绘。',
    };
  }
  if (missingItems.length > 0) {
    const first = missingItems[0];
    return {
      action,
      usedRuns,
      remainingRuns,
      canExecute: false,
      missingItems,
      reason: `材料不足：需【${first.itemName}】×${first.required}（当前 ${first.owned}）。`,
    };
  }

  return {
    action,
    usedRuns,
    remainingRuns,
    canExecute: true,
    missingItems: [],
  };
}

export interface Volume12AdvanceResearchResult {
  ok: boolean;
  actionId: string;
  track?: Volume12ResearchTrackKey;
  delta: number;
  value: number;
  remainingRuns: number;
  message: string;
}

/**
 * 主动耗材研究接口：校验合法动作与材料库存 -> 原子扣除材料 -> 推进单一研究路线 -> 写入可追踪计数 -> 收敛双真源。
 */
export function advanceV12ResearchTrack(
  state: GameState,
  actionId: string,
  now = Date.now()
): Volume12AdvanceResearchResult {
  if (typeof actionId !== 'string' || !actionId.trim()) {
    return {
      ok: false,
      actionId: '',
      delta: 0,
      value: 0,
      remainingRuns: 0,
      message: '研究动作 ID 不能为空。',
    };
  }
  const status = getV12ResearchActionStatus(state, actionId);
  if (!status) {
    return {
      ok: false,
      actionId,
      delta: 0,
      value: 0,
      remainingRuns: 0,
      message: `非法或未登记的研究动作：${actionId}。`,
    };
  }
  const { action } = status;
  const fieldKey = getResearchTrackFieldKey(action.track);
  const currentVal = normalizeV12ResearchPct(state.volume12?.researchProgress?.[fieldKey] ?? 0);

  if (!status.canExecute) {
    return {
      ok: false,
      actionId,
      track: action.track,
      delta: 0,
      value: currentVal,
      remainingRuns: status.remainingRuns,
      message: status.reason ?? '尚未满足该项研究执行条件。',
    };
  }

  // Verify every required material belongs to known item registry before deducting
  for (const ci of action.costItems) {
    if (!ITEMS[ci.itemId] || ci.count <= 0 || getItemCount(state, ci.itemId) < ci.count) {
      return {
        ok: false,
        actionId,
        track: action.track,
        delta: 0,
        value: currentVal,
        remainingRuns: status.remainingRuns,
        message: `研究材料校验失败：${ITEMS[ci.itemId]?.name ?? ci.itemId} 数量不足或非法。`,
      };
    }
  }

  // Atomic deduction after all validations pass
  for (const ci of action.costItems) {
    const removed = removeItemFromInventory(state, ci.itemId, ci.count);
    if (!removed) {
      return {
        ok: false,
        actionId,
        track: action.track,
        delta: 0,
        value: currentVal,
        remainingRuns: status.remainingRuns,
        message: '材料扣除失败，研究操作已中止。',
      };
    }
  }

  const v12 = ensureVolume12State(state);
  if (!v12.researchProgress) {
    v12.researchProgress = { consciousnessPct: 0, primordialPct: 0, revivalPct: 0 };
  }
  if (!v12.researchActionCounts) {
    v12.researchActionCounts = {};
  }

  const nextVal = normalizeV12ResearchPct(currentVal + action.pctGainPerRun);
  const delta = Number((nextVal - currentVal).toFixed(4));
  v12.researchProgress[fieldKey] = nextVal;
  v12.researchActionCounts[actionId] = status.usedRuns + 1;
  v12.primordialResearch.l1Fragments = getItemCount(state, 'mat_v12_primordial_l1_fragment');
  v12.primordialResearch.l2HighDensitySamples = getItemCount(state, 'mat_v12_primordial_l2_sample');

  syncV12ResearchDualSource(state);

  const trackLabel =
    action.track === 'consciousness'
      ? '高原意识研究'
      : action.track === 'primordial'
        ? '原初本质研究'
        : '复活机制研究';
  const remainingRuns = Math.max(0, action.maxRuns - v12.researchActionCounts[actionId]);
  const msg = `【${action.label}完成】${trackLabel} +${delta}%（当前 ${nextVal}%，剩余可执行 ${remainingRuns} 次）。`;
  pushV12Log(state, msg, now);

  return {
    ok: true,
    actionId,
    track: action.track,
    delta,
    value: nextVal,
    remainingRuns,
    message: msg,
  };
}

/**
 * 研究双真源收敛：
 * 1. researchProgress.*Pct 为唯一权威研究数值。
 * 2. 达到正式完成条件（100%）时同步兼容布尔，绝不反向伪造 plotFlags 或任务完成状态。
 * 3. 旧布尔绝不能反向抬高新百分比以绕过研究门槛。
 */
export function syncV12ResearchDualSource(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12) return;
  const v12 = state.volume12;
  const rp = v12.researchProgress ?? {
    consciousnessPct: 0,
    primordialPct: 0,
    revivalPct: 0,
  };
  v12.researchProgress = {
    ...rp,
    consciousnessPct: normalizeV12ResearchPct(rp.consciousnessPct),
    primordialPct: normalizeV12ResearchPct(rp.primordialPct),
    revivalPct: normalizeV12ResearchPct(rp.revivalPct),
  };

  if (v12.researchProgress.consciousnessPct >= VOLUME12_RESEARCH_PCT_MAX) {
    v12.primordialResearch.plateauConsciousnessStudied = true;
  }
  if (v12.researchProgress.revivalPct >= VOLUME12_RESEARCH_PCT_MAX) {
    v12.primordialResearch.revivalMechanismCracked = true;
  }
}

export function getV12ResearchTrackStageInfo(
  track: Volume12ResearchTrackKey,
  pct: number
): Volume12ResearchStageMeta {
  const safePct = normalizeV12ResearchPct(pct);
  const stages = VOLUME12_RESEARCH_TRACK_STAGES[track];
  let matched = stages[0];
  for (const st of stages) {
    if (safePct >= st.minPct) {
      matched = st;
    }
  }
  return matched;
}

export function settleV12ExplorationRewards(
  state: GameState,
  targetId: string
): string[] {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) return [];
  const parts: string[] = [];
  for (const src of VOLUME12_DAO_TRACE_REWARD_SOURCES) {
    if ((src.triggerType === 'node' || src.triggerType === 'puzzle') && src.triggerTargetId === targetId) {
      const res = recordV12DaoTraceSource(state, src.id);
      if (res.ok && res.granted && res.delta > 0) {
        parts.push(`道痕感悟 +${res.delta}`);
      }
    }
  }
  for (const src of VOLUME12_RESEARCH_NATURAL_SOURCES) {
    if ((src.triggerType === 'node' || src.triggerType === 'puzzle') && src.triggerTargetId === targetId) {
      const res = recordV12ResearchSource(state, src.id);
      if (res.ok && res.granted && res.delta > 0) {
        const label =
          src.track === 'consciousness'
            ? '高原意识研究'
            : src.track === 'primordial'
              ? '原初本质研究'
              : '复活机制研究';
        parts.push(`${label} +${res.delta}%`);
      }
    }
  }
  return parts;
}

export function settleV12QuestRewards(state: GameState, questId: string): string[] {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) return [];
  const parts: string[] = [];
  for (const src of VOLUME12_DAO_TRACE_REWARD_SOURCES) {
    if (src.triggerType === 'quest' && src.triggerTargetId === questId) {
      const res = recordV12DaoTraceSource(state, src.id);
      if (res.ok && res.granted && res.delta > 0) {
        parts.push(`道痕感悟 +${res.delta}`);
      }
    }
  }
  for (const src of VOLUME12_RESEARCH_NATURAL_SOURCES) {
    if (src.triggerType === 'quest' && src.triggerTargetId === questId) {
      const res = recordV12ResearchSource(state, src.id);
      if (res.ok && res.granted && res.delta > 0) {
        const label =
          src.track === 'consciousness'
            ? '高原意识研究'
            : src.track === 'primordial'
              ? '原初本质研究'
              : '复活机制研究';
        parts.push(`${label} +${res.delta}%`);
      }
    }
  }
  return parts;
}

function settleV12BossVictoryRewards(
  state: GameState,
  monsterId: string,
  now = Date.now()
): void {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) return;
  for (const src of VOLUME12_DAO_TRACE_REWARD_SOURCES) {
    if (src.triggerType === 'boss' && src.triggerTargetId === monsterId) {
      const res = recordV12DaoTraceSourceInternal(state, src.id, monsterId);
      if (res.ok && res.granted && res.delta > 0) {
        pushV12Log(state, res.message, now);
      }
    }
  }
  for (const src of VOLUME12_RESEARCH_NATURAL_SOURCES) {
    if (src.triggerType === 'boss' && src.triggerTargetId === monsterId) {
      const res = recordV12ResearchSourceInternal(state, src.id, monsterId);
      if (res.ok && res.granted && res.delta > 0) {
        pushV12Log(state, res.message, now);
      }
    }
  }
}
