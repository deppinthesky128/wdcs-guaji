import {
  isV12OnlineOnlyEndgameTarget,
  resolveStructuredV12R29Stage,
  resolveVerifiedV12AnlanState,
  sanitizeValidV12SageMarks,
  sanitizeValidV12TenFiendIds,
  VOLUME12_ALL_MAP_IDS,
  VOLUME12_ALTAR_FINAL_MAP_ID,
  VOLUME12_ALTAR_FINAL_MIN_AUTHORITY,
  VOLUME12_ANCESTOR_BOSS_CATEGORY,
  VOLUME12_ANCESTOR_BOSS_ID_SET,
  VOLUME12_ANCESTOR_BOSS_IDS,
  VOLUME12_AUTHORITY_LEVELS,
  VOLUME12_AUTHORITY_ORDER,
  VOLUME12_AUTHORITY_SPECS,
  VOLUME12_BOSS_MIN_AUTHORITY,
  VOLUME12_CORE_DEPTH_LAYERS,
  VOLUME12_CORE_EVIDENCE_SPEC_MAP,
  VOLUME12_CORE_EVIDENCE_SPECS,
  VOLUME12_CORE_MAP_IDS,
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_MIN,
  VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_DAO_TRACE_SOURCE_MAP,
  VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES,
  VOLUME12_LEGACY_H_DAO_COMPAT_MAP,
  VOLUME12_DARK_ALTAR_MAP_IDS,
  VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES,
  VOLUME12_MAP_MIN_AUTHORITY,
  VOLUME12_NETHERWORLD_MAP_IDS,
  VOLUME12_NETHERWORLD_STAGE_SPECS,
  VOLUME12_NODE_MIN_AUTHORITY,
  VOLUME12_NODES,
  VOLUME12_PUZZLES,
  VOLUME12_QUEST_MIN_AUTHORITY,
  VOLUME12_QUESTS,
  VOLUME12_R29_BREAKTHROUGH_MIN_AUTHORITY,
  VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY,
  VOLUME12_RESEARCH_MATERIAL_ACTION_MAP,
  VOLUME12_RESEARCH_MATERIAL_ACTIONS,
  VOLUME12_RESEARCH_NATURAL_SOURCE_MAP,
  VOLUME12_RESEARCH_NATURAL_SOURCES,
  VOLUME12_RESEARCH_TRACK_STAGES,
  VOLUME12_ENDING_RULES,
  VOLUME12_HALF_JIDAO_MAX_LAYER,
  VOLUME12_JIDAO_SUB_STAGES,
  VOLUME12_MAPS,
  VOLUME12_MONSTERS,
  VOLUME12_R29_CANONICAL_STAGES,
  VOLUME12_R29_INTERNAL_TIERS,
  VOLUME12_R29_STAGE_BREAKTHROUGH_REQS,
  VOLUME12_RESEARCH_PCT_MAX,
  VOLUME12_RESEARCH_PCT_MIN,
  VOLUME12_RESONANCE_INSCRIPTIONS,
  VOLUME12_RESONANCE_INSCRIPTION_MAP,
  VOLUME12_RESONANCE_SLOT_IDS,
  VOLUME12_RESONANCE_SLOT_MAP,
  VOLUME12_RESONANCE_SLOTS,
  VOLUME12_SAGE_MARK_EVIDENCE_SPECS,
  VOLUME12_TEN_FIEND_IDS,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
  VOLUME12_XIANDI_SUBSTAGE_REQS,
  Volume12AnlanEvidenceContext,
  Volume12AuthoritySpec,
  Volume12CoreDepthLayerConfig,
  VOLUME12_BATCH4_D_KEY_EQUIPMENT_ITEMS,
  VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES,
  VOLUME12_BUFFER_MAP_IDS,
  VOLUME12_EMPEROR_TOMB_MAP_IDS,
  VOLUME12_FOUR_POLES_MAP_IDS,
  VOLUME12_GATHERING_ACTIONS,
  VOLUME12_ITEMS,
  VOLUME12_PERIPHERY_MAP_IDS,
  VOLUME12_RECIPES,
  VOLUME12_SOUL_RIVER_MAP_IDS,
  Volume12R29BreakthroughReqSpec,
  Volume12R29CanonicalStageDef,
  Volume12R29TierConfigEntry,
  Volume12ResearchMaterialAction,
  Volume12ResearchStageMeta,
  Volume12RewardTriggerType,
  VOLUME12_C03_ACHIEVEMENT_MAP,
  VOLUME12_C03_CALM_BREATH_CONFIG,
  VOLUME12_C03_HIDDEN_EVENT_MAP,
  VOLUME12_C03_NODE_MAP,
  VOLUME12_C03_PREP_FLAGS,
  VOLUME12_C03_PUZZLE_MAP,
  VOLUME12_C03_RELIC_MAP,
  VOLUME12_C03_REPEAT_NODE_MAP,
  VOLUME12_C03_REWARD_LEDGER_MAP,
  VOLUME12_C03_SIDE_QUEST_MAP,
} from '../data/volume12WorldData';
import {
  VOLUME12_C04_ACHIEVEMENT_MAP,
  VOLUME12_C04_CHAPTER_CHALLENGES,
  VOLUME12_C04_CHAPTER_CHALLENGE_MAP,
  VOLUME12_C04_HIDDEN_EVENT_MAP,
  VOLUME12_C04_NODE_MAP,
  VOLUME12_C04_PUZZLE_MAP,
  VOLUME12_C04_RELIC_MAP,
  VOLUME12_C04_REPEAT_NODE_MAP,
  VOLUME12_C04_REWARD_LEDGER_MAP,
  VOLUME12_C04_SIDE_QUEST_MAP,
  VOLUME12_C04_TEN_PALACE_MECH_MAP,
  VOLUME12_C04_VALID_PREP_FLAG_SET,
} from '../data/volume12Content04Data';
import {
  applyV12AncestorPermanentTermination,
  reconcileV12AncestorRevival,
} from './volume12AncestorLifecycleSystem';
import {
  V12_C05_ALTAR_SOURCE_MAX_HP,
  getV12C05AltarSourceDef,
  getV12C05PlateauShieldHealMults,
  getV12C05PlateauWeakenModifiers,
} from './volume12Content05TerminalSystem';
import { settleV12C05SourceEntitlement } from './volume12Content05System';
import { ENDGAME_TIER_BOSS_IDS } from '../data/endgameBossData';
import { XI_COORDINATE_RESULT_ID } from '../data/aboveHeavensSystemsData';
import { EXTRA_RING_SLOTS, ITEMS, RARITY_META, SLOT_LABELS } from '../data/items';
import { MAPS } from '../data/maps';
import { GATHERING_ACTIONS } from '../data/skills';
import { formatCompactCn } from '../format';
import { TITLE_CATALOG, V12_THREE_CHANNELS_TITLE_NAME } from '../data/titlesData';
import {
  BossPhaseRuntimeState,
  CraftingRecipe,
  EquipmentSlot,
  GameState,
  GatheringAction,
  ItemDefinition,
  MonsterDefinition,
  V12GatherCompletionCredential,
  V12GatherCompletionSource,
  V12GatherLedgerState,
  V12ResonanceInscriptionId,
  V12ResonanceInscriptionSpec,
  V12ResonanceSlotId,
  V12ResonanceSlotSpec,
  Volume12AltarFinalBattleState,
  Volume12AncestorRecord,
  Volume12AncestorVictoryEvent,
  Volume12AncestorRevivalEvent,
  Volume12AuthorityLevel,
  Volume12AuthorityOperationDomain,
  Volume12AuthorityTransitionRecord,
  Volume12BadEndingEvidence,
  Volume12BadEndingEvidenceKind,
  Volume12BossCategory,
  Volume12C03CollectionAchievementRecord,
  Volume12C03PuzzleProgressEntry,
  Volume12C03RelicRecord,
  Volume12C03SettledSourceRecord,
  Volume12C03SideQuestEntry,
  Volume12C04ChapterChallengeEntry,
  Volume12C04CollectionAchievementRecord,
  Volume12C04PuzzleProgressEntry,
  Volume12C04RelicRecord,
  Volume12C04SettledSourceRecord,
  Volume12C04SideQuestEntry,
  Volume12DaoTraceOverflowRecord,
  Volume12EndingType,
  Volume12JidaoSubStage,
  Volume12LegacyFallOminousSource,
  Volume12LegacyMigrationProvenance,
  Volume12LegacyOriginMarker,
  Volume12NetherworldStage,
  Volume12PanelBreakdown,
  Volume12R29StageId,
  Volume12ResearchActionTransaction,
  Volume12ResearchProgress,
  Volume12ResearchTrackKey,
  Volume12ResonanceState,
  Volume12State,
  Volume12V11BaselineSnapshot,
  Volume12XiandiInternalSubStage,
} from '../types';
import {
  addItemToInventory,
  findEquippedSlotByItemId,
  getCraftingAvailableItemCount,
  getItemCount,
  isProtectedRingItemId,
  removeItemFromInventory,
  resolveEquipmentTargetSlot,
  V12_PROTECTED_RING_ITEM_IDS,
  V12_RING_AUTO_EQUIP_PRIORITY,
} from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { acceptQuest, appendLog, checkAndGrantAchievements, syncQuestProgress, syncUnlockedMaps } from './questSystem';
import { computeDerivedStats, computeR29EntryV11Delta, getUnlockedRingCount } from './statsSystem';
import {
  evaluateV12PanelMultipliers,
  getEffectiveRealmDisplay,
  resolveV12CanonicalStageDef,
  V12CombatMechFactorResult,
} from './v12ScalingMath';

import { VOLUME12_C05_LEDGER_MAP, VOLUME12_C05_NODE_MAP } from '../data/volume12Content05Data';
import {
  createDefaultV12C05AttributeGrowthState,
  createDefaultV12C05State,
  sanitizeV12C05AttributeGrowthState,
  sanitizeV12C05State,
} from './volume12Content05State';
import { isV12C06MapId } from '../data/volume12Content06FrozenData';
import {
  createDefaultV12C06State,
  resolveV12C06ModuleAccess,
  sanitizeV12C06State,
} from './volume12Content06State';
import {
  createDefaultV12StrengtheningState,
  sanitizeV12StrengtheningState,
} from './volume12StrengtheningState';
export const V12_CORRUPTION_OFFLINE_CAP = 60;
export const V12_CORRUPTION_BAD_ENDING_THRESHOLD = 100;
export const V12_CORRUPTION_RESIST_CAP = 0.85;
/** Legacy alias = node 0 max HP; per-node HP lives in V12_C05_ALTAR_SOURCE_MAX_HP. */
export const V12_ALTAR_NODE_MAX_HP = V12_C05_ALTAR_SOURCE_MAX_HP[0];
export const V12_ALTAR_NODE_MAX_HP_LIST = V12_C05_ALTAR_SOURCE_MAX_HP;
export const V12_ALTAR_FORCE_WINDOW_SEC = 20;
export const V12_ALTAR_SAGES_WINDOW_SEC = 35;
export const V12_ALTAR_NODE_EXTEND_SEC = 6;
export const V12_ALTAR_WINDOW_MAX_SEC = 55;
export const V12_ALTAR_SAGE_REOPEN_WINDOW_SEC = 18;
export const V12_ALTAR_SAGE_REOPEN_MAX_USES = 2;
export const V12_ALTAR_SAGE_REOPEN_COOLDOWN_SEC = 12;
export const V12_ALTAR_CLOSE_COOLDOWN_FLOOR_SEC = 5;
export const V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS = 300_000;
export const V12_WINDOW_MAX_CREDIBLE_CLOCK_MS = 4_102_444_800_000;

/**
 * 校验并归一化 XII-24 破源窗口水位线时间戳：
 * - 拒绝 NaN、Infinity、<= 0 及超出 2100-01-01 的极大未来时间戳；
 * - 严格或按可信偏斜校验其不超过当前结算/读档时间上限；
 * - 非法或未来时间戳统一归零为 null（绝不覆盖成当前 now 以防掩盖已逝窗口时间）。
 */
export function sanitizeV12WindowLastTickAt(
  rawTs: unknown,
  options?: {
    now?: number | null;
    strictNowCeiling?: boolean;
  }
): number | null {
  if (
    typeof rawTs !== 'number' ||
    !Number.isFinite(rawTs) ||
    rawTs <= 0 ||
    rawTs > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
  ) {
    return null;
  }
  const skewAllowance = options?.strictNowCeiling ? 0 : V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS;
  if (
    typeof options?.now === 'number' &&
    Number.isFinite(options.now) &&
    options.now > 0 &&
    rawTs > options.now + skewAllowance
  ) {
    return null;
  }
  return rawTs;
}

export const V12_BAD_ENDING_EVIDENCE_KINDS = [
  'online_corruption_100',
  'legacy_fall_ominous_migrated',
  'legacy_corruption_100_normalized',
] as const;

export const V12_BAD_ENDING_REASON_PREFIXES: Record<Volume12BadEndingEvidenceKind, readonly string[]> = {
  online_corruption_100: ['在第十二卷【', 'ONLINE_CORRUPTION_100:'],
  legacy_fall_ominous_migrated: [
    '在第七篇黑暗祭坛承受高浓度原初侵蚀同化',
    '由旧版 fall_ominous 坏结局存档迁移为不可逆侵蚀坏结局',
  ],
  legacy_corruption_100_normalized: [
    '历史存档第十二卷侵蚀值已达到 100（缺少坏结局标记），已自动归一化锁定为不可逆侵蚀坏结局',
  ],
} as const;

const AUTHORITY_SET: ReadonlySet<string> = new Set(VOLUME12_AUTHORITY_LEVELS);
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
      V12_C05_ALTAR_SOURCE_MAX_HP[0],
      V12_C05_ALTAR_SOURCE_MAX_HP[1],
      V12_C05_ALTAR_SOURCE_MAX_HP[2],
      V12_C05_ALTAR_SOURCE_MAX_HP[3],
    ],
    sourceBreakWindowSec: 0,
    interferenceBlocked: false,
    ancestorsTerminated: false,
    retreatCount: 0,
    triggeredAt: null,
    tenAncestorsDefeatedInFinal: false,
    playerDeliveredFinalShatter: false,
    nodeWindowExtended: [false, false, false, false],
    sageReopenUsedCount: 0,
    sageReopenEventIds: [],
    windowReopenCooldownSec: 0,
    windowLastTickAt: null,
    windowCloseCounterCount: 0,
  };
}

export function createDefaultVolume12ResonanceState(): Volume12ResonanceState {
  return {
    equipped: {
      slot_explore: null,
      slot_corruption: null,
      slot_combat: null,
    },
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
    daoTraceOverflowSourcesRecorded: [],
    authorityLevel: 'P0',
    authorityHistory: [],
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
    v12CorruptionLastSettledSource: null,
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
    badEndingEvidence: null,
    authorityConflictReason: null,
    copperCoffinLordPrereqUnlocked: false,
    copperCoffinLordUnlockMode: 'or_beyond_jidao_or_v12_true_ending',
    v11BaselineSnapshot: null,
    v12BossCategoryKills: {},
    sageMarks: [],
    exploredMapIds: [],
    v12ExploreStatBonuses: { atk: 0, def: 0, maxHp: 0 },
    v12Achievements: [],
    coreProgression: {
      layer1Completed: false,
      layer2Completed: false,
      layer3Completed: false,
      envSuppressionActive: false,
      evidenceIds: [],
      evidenceRecords: [],
    },
    netherworldDarkLine: {
      entered: false,
      stage: 'unstarted',
      completedStages: [],
      archiveDecoded: false,
      sovereignDefeated: false,
      coreReturnVerified: false,
      evidenceSummary: '尚未涉足古地府 XII-H01~H04 暗线。',
    },
    resonance: createDefaultVolume12ResonanceState(),
    v12GatherResonanceProgress: 0,
    v12GatherResonanceSettledIds: [],
    v12GatherResonanceNextSeq: 0,
    v12GatherResonanceLastSettledSeq: 0,
    v12GatherResonanceLastSettledAt: 0,
    v12GatherOnlineLastTickAt: 0,
    v12GatherLedger: createDefaultV12GatherLedgerState(),
    c03CompletedNodes: [],
    c03SideQuests: {},
    c03HiddenEventsCompleted: [],
    c03PuzzleProgress: {},
    c03RepeatCooldowns: {},
    c03PrepFlags: [],
    calmBreathReadyAtMs: null,
    c03Relics: {},
    c03CollectionAchievements: {},
    c03SettledSources: {},
    c04CompletedNodes: [],
    c04SideQuests: {},
    c04HiddenEventsCompleted: [],
    c04PuzzleProgress: {},
    c04RepeatCooldowns: {},
    c04PrepFlags: [],
    c04ChapterChallenges: {},
    c04Relics: {},
    c04CollectionAchievements: {},
    c04SettledSources: {},
    c05: createDefaultV12C05State(),
    c05AttributeGrowth: createDefaultV12C05AttributeGrowthState(),
    c06: createDefaultV12C06State(),
    strengthening: createDefaultV12StrengtheningState(),
    canonBeyondJidaoAutoBreakBlocked: true,
    lastActionNote: '循第十一卷【诡异高原空间坐标】可并行开辟魂河、天帝葬坑与四极浮土三条主通道。',
    logs: [],
  };
}

export function createDefaultV12GatherLedgerState(): V12GatherLedgerState {
  return {
    totalV12Gathers: 0,
    mainOutputs: {},
    byproducts: {},
    rareDrops: {},
  };
}

export function sanitizeV12GatherLedger(raw: unknown): V12GatherLedgerState {
  const empty = createDefaultV12GatherLedgerState();
  if (!raw || typeof raw !== 'object') return empty;
  const src = raw as Partial<V12GatherLedgerState>;
  const sanitizeMap = (m: unknown): Record<string, number> => {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return {};
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(m as Record<string, unknown>)) {
      if (typeof k !== 'string' || !ITEMS[k]) continue;
      if (typeof v !== 'number' || !Number.isFinite(v) || v <= 0) continue;
      const safe = Math.min(Number.MAX_SAFE_INTEGER, Math.floor(v));
      if (safe > 0) out[k] = safe;
    }
    return out;
  };
  const totalV12Gathers =
    typeof src.totalV12Gathers === 'number' &&
    Number.isFinite(src.totalV12Gathers) &&
    src.totalV12Gathers > 0
      ? Math.min(Number.MAX_SAFE_INTEGER, Math.floor(src.totalV12Gathers))
      : 0;
  return {
    totalV12Gathers,
    mainOutputs: sanitizeMap(src.mainOutputs),
    byproducts: sanitizeMap(src.byproducts),
    rareDrops: sanitizeMap(src.rareDrops),
  };
}

export const MAX_V12_OFFLINE_GATHER_COMPLETIONS = Math.floor(86400 / 0.6);
export const MAX_V12_GATHER_SETTLED_IDS = 200;

export function sanitizeV12GatherResonanceProgress(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw <= 0) {
    return 0;
  }
  const floored = Math.floor(raw);
  if (floored <= 0) return 0;
  return Math.min(4, floored);
}

export function sanitizeV12GatherResonanceSettledIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  if (out.length > MAX_V12_GATHER_SETTLED_IDS) {
    return out.slice(out.length - MAX_V12_GATHER_SETTLED_IDS);
  }
  return out;
}

export function sanitizeV12GatherResonanceNextSeq(raw: unknown): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
    return 0;
  }
  if (raw >= Number.MAX_SAFE_INTEGER) {
    return Number.MAX_SAFE_INTEGER;
  }
  if (!Number.isSafeInteger(raw)) {
    return 0;
  }
  return raw;
}

export function sanitizeV12GatherResonanceLastSettledSeq(raw: unknown, maxSeq?: number): number {
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 0) {
    return 0;
  }
  const cap =
    typeof maxSeq === 'number' && Number.isSafeInteger(maxSeq) && maxSeq >= 0
      ? maxSeq
      : Number.MAX_SAFE_INTEGER;
  if (raw >= Number.MAX_SAFE_INTEGER) {
    return cap;
  }
  if (!Number.isSafeInteger(raw)) {
    return 0;
  }
  return Math.min(cap, raw);
}

export function sanitizeV12GatherResonanceLastSettledAt(raw: unknown): number {
  if (
    typeof raw !== 'number' ||
    !Number.isFinite(raw) ||
    raw <= 0 ||
    raw > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
  ) {
    return 0;
  }
  return Math.floor(raw);
}

export function sanitizeV12GatherOnlineLastTickAt(raw: unknown): number {
  if (
    typeof raw !== 'number' ||
    !Number.isFinite(raw) ||
    raw <= 0 ||
    raw > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
  ) {
    return 0;
  }
  return Math.floor(raw);
}

function createEmptyBatch4CCoreProgression(): NonNullable<Volume12State['coreProgression']> {
  return {
    layer1Completed: false,
    layer2Completed: false,
    layer3Completed: false,
    envSuppressionActive: false,
    evidenceIds: [],
    evidenceRecords: [],
  };
}

function createEmptyBatch4CNetherworldState(): NonNullable<Volume12State['netherworldDarkLine']> {
  return {
    entered: false,
    stage: 'unstarted',
    completedStages: [],
    archiveDecoded: false,
    sovereignDefeated: false,
    coreReturnVerified: false,
    evidenceSummary: '尚未涉足古地府 XII-H01~H04 暗线。',
  };
}

function resolveVerifiedBatch4CCoreAndNetherworld(context: {
  completedNodes: readonly string[];
  solvedPuzzleIds: readonly string[];
  defeatedBosses: readonly string[];
  plotFlags: readonly string[];
  existingCoreProgression?: Partial<Volume12State['coreProgression']> | null;
  now: number;
  defaultSettledVia: 'online' | 'offline';
}): {
  coreProgression: NonNullable<Volume12State['coreProgression']>;
  netherworldDarkLine: NonNullable<Volume12State['netherworldDarkLine']>;
} {
  const nodes = new Set(context.completedNodes);
  const puzzles = new Set(context.solvedPuzzleIds);
  const bosses = new Set(context.defeatedBosses);
  const flags = new Set(context.plotFlags);

  // Layer 1 (Core Periphery P5)
  const l1SealOk =
    nodes.has('node_v12_m18_legion_orders_audit') &&
    nodes.has('node_v12_m18_perimeter_seal_telemetry');
  const l1AnomalyOk =
    l1SealOk &&
    nodes.has('node_v12_m19_palaces_survey') &&
    nodes.has('node_v12_m19_palace_anomaly_array');
  const layer1Completed = l1AnomalyOk;

  // Ancient Netherworld Dark Line (XII-H01 ~ XII-H04 -> Return to Core)
  const h01Ok = nodes.has('node_v12_h01_gate_survey');
  const h02Ok = h01Ok && nodes.has('node_v12_h02_legion_roster');
  const h03Ok = h02Ok && nodes.has('node_v12_h03_transport_pipeline');
  const archiveDecoded =
    nodes.has('node_v12_h04_decode_revival_proof') &&
    puzzles.has('puz_v12_netherworld_archive_decode');
  const sovereignDefeated = bosses.has('v12_boss_netherworld_sovereign');
  const h04Ok = h03Ok && archiveDecoded && sovereignDefeated;
  const coreReturnVerified =
    h04Ok &&
    l1AnomalyOk &&
    nodes.has('node_v12_h04_netherworld_core_conduit');

  // Layer 2 (Core Deep P6)
  const deepNodesOk =
    layer1Completed &&
    nodes.has('node_v12_m20_revival_circuit_study') &&
    nodes.has('node_v12_m21_consciousness_spectrum');
  const l2CrossVerifyOk =
    deepNodesOk &&
    nodes.has('node_v12_m21_deep_vein_cross_verify');
  const layer2Completed = l2CrossVerifyOk;

  // Layer 3 (Core Severed-Vein P7)
  const l3SeveredVeinOk =
    layer2Completed &&
    nodes.has('node_v12_m21_severed_vein_topology');
  const layer3Completed = l3SeveredVeinOk;

  const eligibilityByEvidenceId: Record<string, boolean> = {
    ev_core_l1_seal_matrix: l1SealOk,
    ev_core_l1_anomaly_vector: l1AnomalyOk,
    ev_netherworld_h04_revival_origin: archiveDecoded && sovereignDefeated,
    ev_netherworld_core_return_sync: coreReturnVerified,
    ev_core_l2_deep_cross_verify: l2CrossVerifyOk,
    ev_core_l3_severed_vein_map: l3SeveredVeinOk,
  };

  // Preserve valid, already-recorded immutable evidence timestamps (one-time dedup, fail-closed on forged entries)
  const existingMap = new Map<
    string,
    NonNullable<Volume12State['coreProgression']>['evidenceRecords'][number]
  >();
  const rawRecords = context.existingCoreProgression?.evidenceRecords;
  if (Array.isArray(rawRecords)) {
    for (const raw of rawRecords) {
      if (!raw || typeof raw !== 'object') continue;
      if (typeof raw.id !== 'string' || !eligibilityByEvidenceId[raw.id]) continue;
      const spec = VOLUME12_CORE_EVIDENCE_SPEC_MAP[raw.id];
      if (!spec || existingMap.has(raw.id)) continue;
      const recTs =
        typeof raw.recordedAt === 'number' && Number.isFinite(raw.recordedAt) && raw.recordedAt > 0
          ? raw.recordedAt
          : context.now;
      const recVia =
        raw.settledVia === 'offline' || raw.settledVia === 'online'
          ? raw.settledVia
          : context.defaultSettledVia;
      existingMap.set(raw.id, {
        id: spec.id,
        layer: spec.layer,
        sourceType: spec.sourceType,
        sourceId: spec.sourceId,
        linkedTrack: spec.linkedTrack,
        researchPctDelta: 0,
        recordedAt: recTs,
        settledVia: recVia,
      });
    }
  }

  const evidenceRecords: NonNullable<Volume12State['coreProgression']>['evidenceRecords'] = [];
  const evidenceIds: string[] = [];
  for (const spec of VOLUME12_CORE_EVIDENCE_SPECS) {
    if (!eligibilityByEvidenceId[spec.id]) continue;
    const rec = existingMap.get(spec.id) ?? {
      id: spec.id,
      layer: spec.layer,
      sourceType: spec.sourceType,
      sourceId: spec.sourceId,
      linkedTrack: spec.linkedTrack,
      researchPctDelta: 0 as const,
      recordedAt: context.now,
      settledVia: context.defaultSettledVia,
    };
    evidenceRecords.push(rec);
    evidenceIds.push(spec.id);
  }

  const completedStages: NonNullable<Volume12State['netherworldDarkLine']>['completedStages'] = [];
  if (h01Ok) completedStages.push('h01_gate_breached');
  if (h02Ok) completedStages.push('h02_roster_audited');
  if (h03Ok) completedStages.push('h03_pipeline_traced');
  if (h04Ok) completedStages.push('h04_archive_decoded');
  if (coreReturnVerified) completedStages.push('returned_to_core');

  const stage: NonNullable<Volume12State['netherworldDarkLine']>['stage'] =
    completedStages.length > 0
      ? completedStages[completedStages.length - 1]
      : 'unstarted';
  const entered =
    completedStages.length > 0 ||
    flags.has('flag_v12_netherworld_clue_found') ||
    flags.has('flag_v12_h01_gate_checked') ||
    flags.has('flag_v12_netherworld_evidence_verified');

  const evidenceSummary =
    stage === 'returned_to_core'
      ? '古地府 H01–H04 可选暗线已全通并归流核心脉图，已解锁幽冥归流戒、镇祖定岳印与研究加速收益。'
      : stage === 'h04_archive_decoded'
        ? '已完成轮回源室破译与轮回镇魂帝镇压，可启动【轮回残账并入核心脉图】解锁归流专属奖励（不阻塞主线）。'
        : stage === 'unstarted'
          ? '尚未涉足古地府 XII-H01~H04 可选暗线（不影响主线推进与 P7–P10 晋升）。'
          : `古地府可选暗线推进中（已完成 ${completedStages.length}/5 阶段，不阻塞主线）。`;

  return {
    coreProgression: {
      layer1Completed,
      layer2Completed,
      layer3Completed,
      envSuppressionActive: layer1Completed,
      evidenceIds,
      evidenceRecords,
    },
    netherworldDarkLine: {
      entered,
      stage,
      completedStages,
      archiveDecoded,
      sovereignDefeated,
      coreReturnVerified,
      evidenceSummary,
    },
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

/**
 * Batch4-D-A：单向溢出账本 Fail-Closed 归一化。
 * 仅保留正式白名单内、且在真实道痕来源凭证中已登记、overflowAmount 为合法正整数且不超过来源额度的唯一记录；
 * 绝不追溯补发、绝不篡改已存在合法记录、绝不产生材料入库副作用。
 */
export function sanitizeV12DaoTraceOverflowRecords(
  rawRecords: unknown,
  validRecordedSourceIds: ReadonlySet<string>
): Volume12DaoTraceOverflowRecord[] {
  if (!Array.isArray(rawRecords) || validRecordedSourceIds.size === 0) {
    return [];
  }
  const seen = new Set<string>();
  const sanitized: Volume12DaoTraceOverflowRecord[] = [];
  for (const raw of rawRecords) {
    if (!raw || typeof raw !== 'object') continue;
    const rec = raw as Partial<Volume12DaoTraceOverflowRecord>;
    if (typeof rec.sourceId !== 'string') continue;
    const sourceId = rec.sourceId.trim();
    if (!sourceId || seen.has(sourceId)) continue;
    const spec = VOLUME12_DAO_TRACE_SOURCE_MAP[sourceId] ?? VOLUME12_LEGACY_H_DAO_COMPAT_MAP[sourceId];
    if (!spec) continue;
    if (!validRecordedSourceIds.has(sourceId)) continue;
    if (
      typeof rec.overflowAmount !== 'number' ||
      !Number.isFinite(rec.overflowAmount) ||
      !Number.isInteger(rec.overflowAmount) ||
      rec.overflowAmount < 1 ||
      rec.overflowAmount > spec.amount ||
      rec.overflowAmount > VOLUME12_DAO_TRACE_MAX
    ) {
      continue;
    }
    const recordedAt =
      typeof rec.recordedAt === 'number' && Number.isFinite(rec.recordedAt) && rec.recordedAt > 0
        ? Math.floor(rec.recordedAt)
        : 1;
    const settledVia: 'online' | 'offline' = rec.settledVia === 'offline' ? 'offline' : 'online';
    seen.add(sourceId);
    sanitized.push({
      sourceId,
      overflowAmount: rec.overflowAmount,
      recordedAt,
      settledVia,
    });
  }
  return sanitized;
}

// =========================================================================
// Batch4-D-B: 道痕印刻共鸣只读解锁、禁切锁与 Fail-Closed 归一化
// =========================================================================

const offlineResonanceLockDepthByState = new WeakMap<GameState, number>();
let globalOfflineResonanceLockDepth = 0;

/**
 * 不可由外部参数伪造的离线结算执行上下文查询：
 * 仅当真实运行在 calculateAndApplyOfflineProgress -> runWithV12OfflineSettlementContext 内时返回 true。
 */
export function isV12OfflineSettlementInProgress(state?: GameState): boolean {
  if (state && (offlineResonanceLockDepthByState.get(state) ?? 0) > 0) {
    return true;
  }
  return globalOfflineResonanceLockDepth > 0;
}

export function runWithV12OfflineSettlementContext<T>(state: GameState, fn: () => T): T {
  const prev = offlineResonanceLockDepthByState.get(state) ?? 0;
  offlineResonanceLockDepthByState.set(state, prev + 1);
  globalOfflineResonanceLockDepth += 1;
  try {
    return fn();
  } finally {
    const cur = offlineResonanceLockDepthByState.get(state) ?? 1;
    if (cur <= 1) {
      offlineResonanceLockDepthByState.delete(state);
    } else {
      offlineResonanceLockDepthByState.set(state, cur - 1);
    }
    globalOfflineResonanceLockDepth = Math.max(0, globalOfflineResonanceLockDepth - 1);
  }
}

export function hasVerifiedV12ClearOriginElixirCraftedFromParts(
  mastery: unknown,
  pillRefiningLevel: unknown,
  totalCrafted: unknown
): boolean {
  if (!mastery || typeof mastery !== 'object') return false;
  const entry = (mastery as Record<string, { level?: unknown; xp?: unknown }>)[
    'craft_v12_clear_origin_elixir'
  ];
  if (!entry || typeof entry !== 'object') return false;
  const lvl = typeof entry.level === 'number' && Number.isFinite(entry.level) ? entry.level : 1;
  const xp = typeof entry.xp === 'number' && Number.isFinite(entry.xp) ? entry.xp : 0;
  const pillLvl =
    typeof pillRefiningLevel === 'number' && Number.isFinite(pillRefiningLevel)
      ? pillRefiningLevel
      : 1;
  const craftedCnt =
    typeof totalCrafted === 'number' && Number.isFinite(totalCrafted) ? totalCrafted : 0;
  return (lvl > 1 || xp > 0) && pillLvl >= 90 && craftedCnt >= 1;
}

export function hasVerifiedV12ClearOriginElixirCrafted(state: GameState): boolean {
  return hasVerifiedV12ClearOriginElixirCraftedFromParts(
    state.mastery,
    state.skills?.pillRefining?.level,
    state.statsTracker?.totalCrafted
  );
}

export interface V12ResonanceVerifiedContext {
  modEnabled: boolean;
  entered: boolean;
  realmIndex: number;
  verifiedDaoTrace: number;
  effectiveAuthority: Volume12AuthorityLevel;
  layer1Completed: boolean;
  layer2Completed: boolean;
  coreReturnVerified: boolean;
  completedNodes: ReadonlySet<string>;
  plotFlags: ReadonlySet<string>;
  clearOriginElixirCrafted: boolean;
}

function evaluateResonanceSlotUnlockFromContext(
  spec: V12ResonanceSlotSpec,
  ctx: V12ResonanceVerifiedContext
): { unlocked: boolean; missingReasons: string[] } {
  const missingReasons: string[] = [];
  if (!ctx.modEnabled || !ctx.entered || ctx.realmIndex < 29) {
    missingReasons.push('须启用《完美遮天》Mod、达到 R29 仙帝境并正式开启第十二卷。');
  }
  if (ctx.verifiedDaoTrace < spec.minDaoTrace) {
    missingReasons.push(`需要可验证道痕感悟 >= ${spec.minDaoTrace}（当前 ${ctx.verifiedDaoTrace}）。`);
  }
  if (!isV12AuthorityAtLeast(ctx.effectiveAuthority, spec.minAuthority)) {
    missingReasons.push(
      `需要可验证权威等级 >= ${spec.minAuthority}（当前 ${ctx.effectiveAuthority}）。`
    );
  }
  if (spec.requiresLayer1Completed && !ctx.layer1Completed) {
    missingReasons.push('需要先完成高原核心第一层（外围 L1）结构实证。');
  }
  if (spec.requiresLayer2Completed && !ctx.layer2Completed) {
    missingReasons.push('需要先完成高原核心第二层（深层 L2）结构实证。');
  }
  if (spec.requiresCoreReturnVerified && !ctx.coreReturnVerified) {
    missingReasons.push('需要先完成古地府暗线 XII-H04 归流主线实证。');
  }
  return {
    unlocked: missingReasons.length === 0,
    missingReasons,
  };
}

function evaluateResonanceInscriptionUnlockFromContext(
  spec: V12ResonanceInscriptionSpec,
  ctx: V12ResonanceVerifiedContext
): { unlocked: boolean; missingReasons: string[] } {
  const missingReasons: string[] = [];
  if (!ctx.modEnabled || !ctx.entered || ctx.realmIndex < 29) {
    missingReasons.push('须启用《完美遮天》Mod、达到 R29 仙帝境并正式开启第十二卷。');
  }
  if (ctx.verifiedDaoTrace < spec.minDaoTrace) {
    missingReasons.push(`需要可验证道痕感悟 >= ${spec.minDaoTrace}（当前 ${ctx.verifiedDaoTrace}）。`);
  }
  if (!isV12AuthorityAtLeast(ctx.effectiveAuthority, spec.minAuthority)) {
    missingReasons.push(
      `需要可验证权威等级 >= ${spec.minAuthority}（当前 ${ctx.effectiveAuthority}）。`
    );
  }
  if (spec.requiredNodeId && !ctx.completedNodes.has(spec.requiredNodeId)) {
    missingReasons.push(`需要先完成前置探索节点（${spec.requiredNodeId}）。`);
  }
  if (spec.requiredPlotFlag && !ctx.plotFlags.has(spec.requiredPlotFlag)) {
    missingReasons.push(`需要先达成剧情里程碑标记（${spec.requiredPlotFlag}）。`);
  }
  if (spec.requiresLayer1Completed && !ctx.layer1Completed) {
    missingReasons.push('需要先完成高原核心第一层（外围 L1）结构实证。');
  }
  if (spec.requiresCoreReturnVerified && !ctx.coreReturnVerified) {
    missingReasons.push('需要先完成古地府暗线 XII-H04 归流主线实证。');
  }
  if (spec.requiresClearOriginElixirCrafted && !ctx.clearOriginElixirCrafted) {
    missingReasons.push('需要先在丹道 Lv.90+ 下合法炼制过【清源稳神丹】（craft_v12_clear_origin_elixir）。');
  }
  return {
    unlocked: missingReasons.length === 0,
    missingReasons,
  };
}

export function sanitizeV12ResonanceState(
  rawResonance: unknown,
  authCtx: V12ResonanceVerifiedContext | null
): Volume12ResonanceState {
  const sanitized = createDefaultVolume12ResonanceState();
  if (!rawResonance || typeof rawResonance !== 'object') {
    return sanitized;
  }
  const rawEquipped = (rawResonance as { equipped?: unknown }).equipped;
  if (!rawEquipped || typeof rawEquipped !== 'object') {
    return sanitized;
  }
  const seenInscriptions = new Set<V12ResonanceInscriptionId>();
  const rawMap = rawEquipped as Record<string, unknown>;
  for (const slotId of VOLUME12_RESONANCE_SLOT_IDS) {
    const rawId = rawMap[slotId];
    if (typeof rawId !== 'string') {
      sanitized.equipped[slotId] = null;
      continue;
    }
    const cleanId = rawId.trim() as V12ResonanceInscriptionId;
    const inscSpec = VOLUME12_RESONANCE_INSCRIPTION_MAP[cleanId];
    if (!inscSpec || inscSpec.slot !== slotId || seenInscriptions.has(cleanId)) {
      sanitized.equipped[slotId] = null;
      continue;
    }
    if (authCtx) {
      // Mod 临时关闭时不得清空已有合法存档记录；仍强制校验道痕/权威/L1-L2/归流/节点/旗标/炼丹凭证
      const persistCheckCtx: V12ResonanceVerifiedContext = {
        ...authCtx,
        modEnabled: true,
      };
      const slotSpec = VOLUME12_RESONANCE_SLOT_MAP[slotId];
      const slotOk = evaluateResonanceSlotUnlockFromContext(slotSpec, persistCheckCtx).unlocked;
      const inscOk = evaluateResonanceInscriptionUnlockFromContext(inscSpec, persistCheckCtx).unlocked;
      if (!slotOk || !inscOk) {
        sanitized.equipped[slotId] = null;
        continue;
      }
    }
    seenInscriptions.add(cleanId);
    sanitized.equipped[slotId] = cleanId;
  }
  return sanitized;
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

export function getV12AuthorityOrder(level: Volume12AuthorityLevel): number {
  return VOLUME12_AUTHORITY_ORDER[level] ?? 0;
}

export function isV12AuthorityAtLeast(
  current: Volume12AuthorityLevel,
  required: Volume12AuthorityLevel
): boolean {
  return getV12AuthorityOrder(current) >= getV12AuthorityOrder(required);
}

export function sanitizeV12ResearchTransactions(
  raw: unknown
): Volume12ResearchActionTransaction[] {
  if (!Array.isArray(raw)) return [];
  const out: Volume12ResearchActionTransaction[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const tx = entry as Partial<Volume12ResearchActionTransaction>;
    if (
      typeof tx.txId !== 'string' ||
      !tx.txId.trim() ||
      typeof tx.actionId !== 'string' ||
      typeof tx.runIndex !== 'number' ||
      !Number.isInteger(tx.runIndex) ||
      typeof tx.track !== 'string' ||
      typeof tx.beforePct !== 'number' ||
      !Number.isFinite(tx.beforePct) ||
      typeof tx.afterPct !== 'number' ||
      !Number.isFinite(tx.afterPct) ||
      typeof tx.pctDelta !== 'number' ||
      !Number.isFinite(tx.pctDelta) ||
      !Array.isArray(tx.deductedItems) ||
      typeof tx.timestamp !== 'number' ||
      !Number.isFinite(tx.timestamp) ||
      tx.timestamp <= 0 ||
      !isValidV12AuthorityLevel(tx.authorityLevelAtExecution) ||
      tx.executionSource !== 'advanceV12ResearchTrack'
    ) {
      continue;
    }
    const cleanItems: { itemId: string; count: number; beforeQty: number; afterQty: number }[] = [];
    let itemsValid = true;
    for (const d of tx.deductedItems) {
      if (
        !d ||
        typeof d !== 'object' ||
        typeof d.itemId !== 'string' ||
        !d.itemId ||
        typeof d.count !== 'number' ||
        !Number.isInteger(d.count) ||
        d.count <= 0 ||
        typeof d.beforeQty !== 'number' ||
        !Number.isInteger(d.beforeQty) ||
        typeof d.afterQty !== 'number' ||
        !Number.isInteger(d.afterQty)
      ) {
        itemsValid = false;
        break;
      }
      cleanItems.push({
        itemId: d.itemId,
        count: d.count,
        beforeQty: d.beforeQty,
        afterQty: d.afterQty,
      });
    }
    if (!itemsValid || cleanItems.length === 0) continue;
    out.push({
      txId: tx.txId,
      actionId: tx.actionId,
      runIndex: tx.runIndex,
      track: tx.track as Volume12ResearchTrackKey,
      beforePct: tx.beforePct,
      afterPct: tx.afterPct,
      pctDelta: tx.pctDelta,
      deductedItems: cleanItems,
      timestamp: tx.timestamp,
      authorityLevelAtExecution: tx.authorityLevelAtExecution,
      executionSource: 'advanceV12ResearchTrack',
    });
  }
  return out;
}

const VALID_ANCESTOR_EVENT_SOURCES: ReadonlySet<string> = new Set([
  'online_combat',
  'offline_combat',
  'legacy_migration',
]);

export function sanitizeV12AncestorVictoryEvents(
  raw: unknown
): Volume12AncestorVictoryEvent[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const out: Volume12AncestorVictoryEvent[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const ev = entry as Partial<Volume12AncestorVictoryEvent>;
    if (
      typeof ev.eventId !== 'string' ||
      !ev.eventId.trim() ||
      typeof ev.ancestorId !== 'string' ||
      !VOLUME12_ANCESTOR_BOSS_ID_SET.has(ev.ancestorId) ||
      typeof ev.source !== 'string' ||
      !VALID_ANCESTOR_EVENT_SOURCES.has(ev.source) ||
      typeof ev.timestamp !== 'number' ||
      !Number.isFinite(ev.timestamp) ||
      ev.timestamp <= 0
    ) {
      continue;
    }
    const cleanId = ev.eventId.trim();
    if (seenIds.has(cleanId)) continue;
    seenIds.add(cleanId);
    out.push({
      eventId: cleanId,
      ancestorId: ev.ancestorId,
      source: ev.source as Volume12AncestorVictoryEvent['source'],
      timestamp: ev.timestamp,
      ...(typeof ev.cycle === 'number' && Number.isInteger(ev.cycle) && ev.cycle >= 1
        ? { cycle: ev.cycle }
        : {}),
      ...(typeof ev.revivalCycleConfirmed === 'boolean'
        ? { revivalCycleConfirmed: ev.revivalCycleConfirmed }
        : {}),
    });
  }
  return out;
}

/** IMPL-C: 合法复生重新出现事件清洗（每周期仅 1 次，cycle 为连续正整数）。 */
export function sanitizeV12AncestorRevivalEvents(
  raw: unknown
): Volume12AncestorRevivalEvent[] {
  if (!Array.isArray(raw)) return [];
  const seenIds = new Set<string>();
  const seenCycle = new Set<string>();
  const out: Volume12AncestorRevivalEvent[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const ev = entry as Partial<Volume12AncestorRevivalEvent>;
    if (
      typeof ev.eventId !== 'string' ||
      !ev.eventId.startsWith('v12_revival_') ||
      typeof ev.ancestorId !== 'string' ||
      !VOLUME12_ANCESTOR_BOSS_ID_SET.has(ev.ancestorId) ||
      typeof ev.cycle !== 'number' ||
      !Number.isInteger(ev.cycle) ||
      ev.cycle < 1 ||
      typeof ev.timestamp !== 'number' ||
      !Number.isFinite(ev.timestamp) ||
      ev.timestamp <= 0 ||
      ev.source !== 'runtime_reconcile'
    ) {
      continue;
    }
    const cleanId = ev.eventId.slice(0, 160);
    const cycKey = ev.ancestorId + '|cycle:' + ev.cycle;
    if (seenIds.has(cleanId) || seenCycle.has(cycKey)) continue;
    seenIds.add(cleanId);
    seenCycle.add(cycKey);
    out.push({
      eventId: cleanId,
      ancestorId: ev.ancestorId,
      cycle: ev.cycle,
      timestamp: Math.floor(ev.timestamp),
      source: 'runtime_reconcile',
    });
  }
  return out;
}

export interface V12AuthorityEvidenceInput {
  plotFlags: readonly string[];
  defeatedBosses: readonly string[];
  completedNodes: readonly string[];
  solvedPuzzleIds: readonly string[];
  claimedQuestIds: readonly string[];
  codexMonsterKills?: Readonly<Record<string, number>>;
  codexItems?: readonly string[];
  daoTraceInsight: number;
  daoTraceSourcesRecorded: readonly string[];
  hasExplicitDaoSources: boolean;
  researchProgress: Volume12ResearchProgress;
  researchSourcesRecorded: readonly string[];
  researchActionCounts: Readonly<Record<string, number>>;
  researchTransactions: readonly Volume12ResearchActionTransaction[];
  hasExplicitResearchTransactions: boolean;
  hasExplicitResearchSources: boolean;
  ancestorVictoryEvents?: readonly Volume12AncestorVictoryEvent[];
  hasExplicitAncestorVictoryEvents?: boolean;
  primordialResearch: Volume12State['primordialResearch'];
  altarOriginShattered: boolean;
  tenFiendsDefeated: readonly string[];
  anlanState: Volume12State['anlanState'];
  sageMarks: readonly string[];
  ancestorsTracker: Readonly<Record<string, Volume12AncestorRecord>>;
}

export interface V12VerifiedAuthorityEvidence {
  verifiedTenFiends: string[];
  verifiedSuppressedAncestors: string[];
  verifiedSageMarks: string[];
  verifiedDaoTraceInsight: number;
  verifiedDaoSourcesRecorded: string[];
  verifiedResearchProgress: Volume12ResearchProgress;
  verifiedResearchSourcesRecorded: string[];
  verifiedActionCounts: Record<string, number>;
  verifiedResearchTransactions: Volume12ResearchActionTransaction[];
  verifiedAnlanState: Volume12State['anlanState'];
}

export function isV12WorldTriggerVerified(
  ctx: {
    completedNodes: readonly string[];
    solvedPuzzleIds: readonly string[];
    claimedQuestIds: readonly string[];
    plotFlags: readonly string[];
    defeatedBosses: readonly string[];
  },
  triggerType: Volume12RewardTriggerType,
  triggerTargetId: string
): boolean {
  if (triggerType === 'node') {
    return ctx.completedNodes.includes(triggerTargetId);
  }
  if (triggerType === 'puzzle') {
    return ctx.solvedPuzzleIds.includes(triggerTargetId);
  }
  if (triggerType === 'quest') {
    return ctx.claimedQuestIds.includes(triggerTargetId);
  }
  if (triggerType === 'plot_flag') {
    return ctx.plotFlags.includes(triggerTargetId);
  }
  if (triggerType === 'boss') {
    return ctx.defeatedBosses.includes(triggerTargetId);
  }
  return false;
}

const LEGACY_RULE_OVERLAP_NATURAL_SOURCES: Readonly<Record<string, readonly string[]>> = {
  legacy_con_node_m21: ['res_con_m21_spectrum'],
  legacy_con_ch6_complete: [
    'res_con_m10_fog_obs',
    'res_con_m13_huang_proj',
    'res_con_m18_legion_audit',
    'res_con_m19_palaces_survey',
  ],
  legacy_rev_netherworld: [
    'res_rev_h01_gate',
    'res_rev_h03_pipeline',
    'res_rev_h04_decode',
    'res_rev_puz_netherworld',
  ],
  legacy_rev_cracked: [
    'res_rev_m06_duande',
    'res_rev_m11_cycle_audit',
    'res_rev_m20_circuit',
  ],
  legacy_pri_m14_sampled: ['res_pri_m05_illusion', 'res_pri_m14_sampling'],
};

function computeCorroboratedLegacyResearchSummary(
  primordialResearch: Partial<Volume12State['primordialResearch']> | undefined,
  plotFlags: readonly string[],
  completedNodes: readonly string[]
): {
  conFloor: number;
  priFloor: number;
  revFloor: number;
  overlappingNaturalSourceIds: Set<string>;
} {
  let conFloor = 0;
  let priFloor = 0;
  let revFloor = 0;
  let revNetherCorroborated = false;
  let revCrackedCorroborated = false;
  const overlappingNaturalSourceIds = new Set<string>();

  for (const rule of VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES) {
    const legacyBoolOk =
      rule.legacyBooleanKey === 'none'
        ? true
        : Boolean(primordialResearch?.[rule.legacyBooleanKey]);
    if (!legacyBoolOk) continue;

    const flagOk = rule.requiredCorroboratingFlags.some((fl) => plotFlags.includes(fl));
    const nodeOk = rule.requiredCorroboratingNodes.some((nd) => completedNodes.includes(nd));
    if (!flagOk && !nodeOk) continue;

    for (const sid of LEGACY_RULE_OVERLAP_NATURAL_SOURCES[rule.id] ?? []) {
      overlappingNaturalSourceIds.add(sid);
    }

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

  return { conFloor, priFloor, revFloor, overlappingNaturalSourceIds };
}

export function resolveVerifiedV12AuthorityEvidence(
  input: V12AuthorityEvidenceInput
): V12VerifiedAuthorityEvidence {
  const flags = input.plotFlags;
  const bosses = input.defeatedBosses;
  const nodes = input.completedNodes;
  const puzzles = input.solvedPuzzleIds;
  const quests = input.claimedQuestIds;
  const worldCtx = {
    completedNodes: nodes,
    solvedPuzzleIds: puzzles,
    claimedQuestIds: quests,
    plotFlags: flags,
    defeatedBosses: bosses,
  };

  // 1. Cross-verified Anlan state (flags / defeatedBosses)
  const verifiedAnlanState = resolveVerifiedV12AnlanState(input.anlanState, {
    plotFlags: flags,
    defeatedBosses: bosses,
    completedNodes: nodes,
  });

  // 2. Cross-verified Ten Fiends (MUST exist in both tenFiendsDefeated whitelist AND defeatedBosses)
  const sanitizedFiends = sanitizeValidV12TenFiendIds(input.tenFiendsDefeated);
  const verifiedTenFiends = sanitizedFiends.filter((id) => bosses.includes(id));

  // 3. Cross-verified Ten Ancestors (suppressedCount >= 1 AND defeatedBosses; revival/termination cannot spoof)
  const verifiedSuppressedAncestors = VOLUME12_ANCESTOR_BOSS_IDS.filter(
    (id) => (input.ancestorsTracker[id]?.suppressedCount ?? 0) >= 1 && bosses.includes(id)
  );

  // 4. Cross-verified Six Sage Marks (sageMarks AND flagId AND originating exploration nodeId)
  const sanitizedSageMarks = sanitizeValidV12SageMarks(input.sageMarks);
  const verifiedSageMarks = VOLUME12_SAGE_MARK_EVIDENCE_SPECS.filter(
    (spec) =>
      sanitizedSageMarks.includes(spec.label) &&
      flags.includes(spec.flagId) &&
      nodes.includes(spec.nodeId)
  ).map((spec) => spec.label);

  // 5. Cross-verified Dao Trace Sources & Explainable Dao Trace Total
  const rawDao = normalizeV12DaoTraceInsight(input.daoTraceInsight);
  const verifiedDaoSourcesRecorded: string[] = [];
  let explainableDaoTotal = 0;

  if (input.hasExplicitDaoSources) {
    const seenDao = new Set<string>();
    for (const srcId of input.daoTraceSourcesRecorded) {
      if (typeof srcId !== 'string' || seenDao.has(srcId)) continue;
      const spec = VOLUME12_DAO_TRACE_SOURCE_MAP[srcId] ?? VOLUME12_LEGACY_H_DAO_COMPAT_MAP[srcId];
      if (!spec) continue;
      if (!isV12WorldTriggerVerified(worldCtx, spec.triggerType, spec.triggerTargetId)) continue;
      seenDao.add(srcId);
      verifiedDaoSourcesRecorded.push(srcId);
      explainableDaoTotal += spec.amount;
    }
  } else if (rawDao > 0) {
    // Genuine pre-3A1 legacy save without daoTraceSourcesRecorded array:
    // conservatively credit only sources whose real world triggers exist in evidence (including legacy H compat).
    for (const spec of [...VOLUME12_DAO_TRACE_REWARD_SOURCES, ...VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES]) {
      if (!isV12WorldTriggerVerified(worldCtx, spec.triggerType, spec.triggerTargetId)) continue;
      verifiedDaoSourcesRecorded.push(spec.id);
      explainableDaoTotal += spec.amount;
    }
  }
  const verifiedDaoTraceInsight = Math.min(
    rawDao,
    Math.min(VOLUME12_DAO_TRACE_MAX, explainableDaoTotal)
  );

  // 6. Cross-verified Three Research Tracks (natural sources + corroborated legacy + tier-gated actions)
  const legacySummary = computeCorroboratedLegacyResearchSummary(
    input.primordialResearch,
    flags,
    nodes
  );
  const rawResearchIds = new Set(
    input.researchSourcesRecorded.filter((x): x is string => typeof x === 'string')
  );
  const hasCorroboratedLegacyFlag =
    (rawResearchIds.has('legacy_migration:schema9_v1') || !input.hasExplicitResearchSources) &&
    (legacySummary.conFloor > 0 || legacySummary.priFloor > 0 || legacySummary.revFloor > 0);

  const verifiedResearchSourcesRecorded: string[] = [];
  if (hasCorroboratedLegacyFlag) {
    verifiedResearchSourcesRecorded.push('legacy_migration:schema9_v1');
  }

  let naturalConAll = 0;
  let naturalConNonOverlap = 0;
  let naturalPriAll = 0;
  let naturalPriNonOverlap = 0;
  let naturalRevAll = 0;
  let naturalRevNonOverlap = 0;

  for (const srcId of rawResearchIds) {
    if (srcId === 'legacy_migration:schema9_v1') continue;
    const spec = VOLUME12_RESEARCH_NATURAL_SOURCE_MAP[srcId];
    if (!spec) continue;
    if (!isV12WorldTriggerVerified(worldCtx, spec.triggerType, spec.triggerTargetId)) continue;
    verifiedResearchSourcesRecorded.push(srcId);
    const nonOverlap = !legacySummary.overlappingNaturalSourceIds.has(srcId);
    if (spec.track === 'consciousness') {
      naturalConAll += spec.pctGain;
      if (nonOverlap) naturalConNonOverlap += spec.pctGain;
    } else if (spec.track === 'primordial') {
      naturalPriAll += spec.pctGain;
      if (nonOverlap) naturalPriNonOverlap += spec.pctGain;
    } else {
      naturalRevAll += spec.pctGain;
      if (nonOverlap) naturalRevNonOverlap += spec.pctGain;
    }
  }

  const conBase = hasCorroboratedLegacyFlag
    ? Math.max(naturalConAll, legacySummary.conFloor + naturalConNonOverlap)
    : naturalConAll;
  const priBase = hasCorroboratedLegacyFlag
    ? Math.max(naturalPriAll, legacySummary.priFloor + naturalPriNonOverlap)
    : naturalPriAll;
  const revBase = hasCorroboratedLegacyFlag
    ? Math.max(naturalRevAll, legacySummary.revFloor + naturalRevNonOverlap)
    : naturalRevAll;

  // Compute non-research authority prerequisites cleanly for tier-gated research action validation
  const ch1Ok =
    flags.includes('flag_v12_ch1_channel_complete') &&
    nodes.includes('node_v12_m03_counterflow_array') &&
    bosses.includes('v12_boss_soul_river_emperor');
  const ch2Ok =
    flags.includes('flag_v12_ch2_channel_complete') &&
    nodes.includes('node_v12_m06_duande_counsel') &&
    bosses.includes('v12_boss_tomb_coffin_emperor');
  const ch3Ok =
    flags.includes('flag_v12_ch3_channel_complete') &&
    nodes.includes('node_v12_m09_sever_four_chains') &&
    bosses.includes('v12_boss_four_poles_emperor');
  const doneChannels = (ch1Ok ? 1 : 0) + (ch2Ok ? 1 : 0) + (ch3Ok ? 1 : 0);

  const p1PrereqOk = doneChannels >= 1 && verifiedDaoTraceInsight >= 5;
  const p2PrereqOk = p1PrereqOk && doneChannels === 3 && verifiedDaoTraceInsight >= 15;
  const p3PrereqOk =
    p2PrereqOk &&
    flags.includes('flag_v12_ch4_periphery_complete') &&
    nodes.includes('node_v12_m13_huang_solitary_projection') &&
    bosses.includes('v12_boss_periphery_war_emperor') &&
    verifiedDaoTraceInsight >= 40;
  const p4PrereqOk =
    p3PrereqOk &&
    verifiedTenFiends.length >= 6 &&
    verifiedAnlanState.xiandiDefeated &&
    nodes.includes('node_v12_m14_isolation_sampling') &&
    nodes.includes('node_v12_m15_fiend_dao_analysis') &&
    verifiedDaoTraceInsight >= 55;
  const p5PrereqOk =
    p4PrereqOk &&
    verifiedTenFiends.length >= 10 &&
    verifiedAnlanState.jidaoDefeated &&
    flags.includes('flag_v12_ch5_buffer_complete') &&
    nodes.includes('node_v12_m17_unseal_core_gate') &&
    verifiedDaoTraceInsight >= 80;
  const p6PrereqOk =
    p5PrereqOk &&
    nodes.includes('node_v12_m18_legion_orders_audit') &&
    nodes.includes('node_v12_m18_perimeter_seal_telemetry') &&
    nodes.includes('node_v12_m19_palaces_survey') &&
    nodes.includes('node_v12_m19_palace_anomaly_array') &&
    bosses.includes('v12_boss_core_palace_emperor') &&
    verifiedDaoTraceInsight >= 90;
  const rawRp = input.researchProgress;
  const conPreDeepVerified = Math.min(normalizeV12ResearchPct(rawRp.consciousnessPct), Math.min(100, conBase));
  const priPreDeepVerified = Math.min(normalizeV12ResearchPct(rawRp.primordialPct), Math.min(100, priBase));
  const revPreDeepVerified = Math.min(normalizeV12ResearchPct(rawRp.revivalPct), Math.min(100, revBase));
  const p7PrereqOk =
    p6PrereqOk &&
    nodes.includes('node_v12_m20_revival_circuit_study') &&
    nodes.includes('node_v12_m21_consciousness_spectrum') &&
    nodes.includes('node_v12_m21_deep_vein_cross_verify') &&
    flags.includes('flag_v12_ch6_core_complete') &&
    flags.includes('flag_v12_revival_research_done') &&
    conPreDeepVerified >= 75 &&
    priPreDeepVerified >= 20 &&
    revPreDeepVerified >= 60 &&
    verifiedDaoTraceInsight >= 103;
  const p8PrereqOk =
    p7PrereqOk &&
    nodes.includes('node_v12_m22_sage_assembly_altar') &&
    verifiedAnlanState.altarProtectorCleared &&
    verifiedSageMarks.length >= 6 &&
    verifiedDaoTraceInsight >= 120;

  // Active Research Actions: NEVER trust mutable researchActionCounts; verify ONLY top-level material-consumption transactions
  const sanitizedTxs = sanitizeV12ResearchTransactions(input.researchTransactions);
  const codexSet = Array.isArray(input.codexItems) ? new Set(input.codexItems) : null;
  const seenTxIds = new Set<string>();
  const seenActionRunKeys = new Set<string>();
  const groupedCandidates: Record<string, Volume12ResearchActionTransaction[]> = {};

  for (const tx of sanitizedTxs) {
    const spec = VOLUME12_RESEARCH_MATERIAL_ACTION_MAP[tx.actionId];
    if (!spec || tx.track !== spec.track) continue;
    if (tx.runIndex < 1 || tx.runIndex > spec.maxRuns) continue;

    // Require minimum authority at execution
    const minAuth = VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY[tx.actionId] ?? 'P1';
    if (getV12AuthorityOrder(tx.authorityLevelAtExecution) < getV12AuthorityOrder(minAuth)) continue;

    // Validate research progression delta exactness
    if (tx.beforePct < 0 || tx.beforePct >= VOLUME12_RESEARCH_PCT_MAX) continue;
    if (spec.minTrackPct !== undefined && tx.beforePct < spec.minTrackPct) continue;
    const expectedAfter = Number(
      Math.min(VOLUME12_RESEARCH_PCT_MAX, tx.beforePct + spec.pctGainPerRun).toFixed(4)
    );
    const expectedDelta = Number((expectedAfter - tx.beforePct).toFixed(4));
    if (
      Math.abs(tx.afterPct - expectedAfter) > 1e-6 ||
      tx.pctDelta <= 0 ||
      tx.pctDelta > spec.pctGainPerRun + 1e-6 ||
      Math.abs(tx.pctDelta - expectedDelta) > 1e-6
    ) {
      continue;
    }

    // Validate deductedItems matches action.costItems 1-for-1 and item provenance in codex
    if (tx.deductedItems.length !== spec.costItems.length) continue;
    let itemsOk = true;
    for (let idx = 0; idx < spec.costItems.length; idx += 1) {
      const expectedCost = spec.costItems[idx];
      const actualDed = tx.deductedItems[idx];
      if (
        !actualDed ||
        actualDed.itemId !== expectedCost.itemId ||
        actualDed.count !== expectedCost.count ||
        actualDed.beforeQty < expectedCost.count ||
        actualDed.afterQty !== actualDed.beforeQty - expectedCost.count ||
        actualDed.afterQty < 0 ||
        !ITEMS[actualDed.itemId]
      ) {
        itemsOk = false;
        break;
      }
      if (codexSet && !codexSet.has(actualDed.itemId)) {
        itemsOk = false;
        break;
      }
    }
    if (!itemsOk) continue;

    // Reject duplicate txId OR duplicate (actionId, runIndex)
    if (seenTxIds.has(tx.txId)) continue;
    const actionRunKey = `${tx.actionId}#${tx.runIndex}`;
    if (seenActionRunKeys.has(actionRunKey)) continue;
    seenTxIds.add(tx.txId);
    seenActionRunKeys.add(actionRunKey);

    if (!groupedCandidates[tx.actionId]) groupedCandidates[tx.actionId] = [];
    groupedCandidates[tx.actionId].push(tx);
  }

  // Keep only contiguous 1..k runs with monotonically non-decreasing timestamps and non-decreasing track pct
  const takeContiguousTxs = (
    actionId: string,
    allowed: boolean
  ): Volume12ResearchActionTransaction[] => {
    if (!allowed) return [];
    const spec = VOLUME12_RESEARCH_MATERIAL_ACTION_MAP[actionId];
    if (!spec) return [];
    const list = (groupedCandidates[actionId] ?? []).slice().sort((a, b) => a.runIndex - b.runIndex);
    const out: Volume12ResearchActionTransaction[] = [];
    let expectedRun = 1;
    let prevTs = 0;
    let prevAfter = -1;
    for (const tx of list) {
      if (out.length >= spec.maxRuns) break;
      if (tx.runIndex !== expectedRun) break;
      if (tx.timestamp < prevTs) break;
      if (prevAfter >= 0 && tx.beforePct < prevAfter - 1e-6) break;
      out.push(tx);
      expectedRun += 1;
      prevTs = tx.timestamp;
      prevAfter = tx.afterPct;
    }
    return out;
  };

  // Consciousness action gain
  const conFinalTxs = takeContiguousTxs(
    'act_res_con_final_synthesis',
    p7PrereqOk && conBase >= 85 && nodes.includes('node_v12_m21_consciousness_spectrum')
  );
  const conFinalRuns = conFinalTxs.length;
  const explainableCon = Math.min(VOLUME12_RESEARCH_PCT_MAX, conBase + conFinalRuns * 5);

  // Primordial sequential action gain (L1 -> L2 -> Deep)
  const l1Txs = takeContiguousTxs('act_res_pri_l1_analysis', p1PrereqOk);
  const l1Runs = l1Txs.length;
  const priAfterL1 = priBase + l1Runs * 5;
  const l2Txs = takeContiguousTxs('act_res_pri_l2_analysis', p3PrereqOk && priAfterL1 >= 30);
  const l2Runs = l2Txs.length;
  const priAfterL2 = priAfterL1 + l2Runs * 8;
  const priDeepTxs = takeContiguousTxs(
    'act_res_pri_l2_deep_synthesis',
    p7PrereqOk && priAfterL2 >= 85
  );
  const priDeepRuns = priDeepTxs.length;
  const explainablePri = Math.min(VOLUME12_RESEARCH_PCT_MAX, priAfterL2 + priDeepRuns * 5);

  // Revival sequential action gain (Netherworld Seal -> Ancestor Ash Decode [P8] -> Final Cut)
  const hasSealSource =
    puzzles.includes('puz_v12_netherworld_archive_decode') ||
    bosses.includes('v12_boss_netherworld_sovereign') ||
    quests.includes('q_v12_h04_samsara_source');
  const sealTxs = takeContiguousTxs('act_res_rev_seal_analysis', p5PrereqOk && hasSealSource);
  const sealRuns = sealTxs.length;
  const revAfterSeal = revBase + sealRuns * 10;
  const ashTxs = takeContiguousTxs(
    'act_res_rev_ancestor_ash_decode',
    p8PrereqOk && revAfterSeal >= 60 && nodes.includes('node_v12_m20_revival_circuit_study')
  );
  const ashRuns = ashTxs.length;
  const revAfterAsh = revAfterSeal + ashRuns * 5;
  const revFinalTxs = takeContiguousTxs(
    'act_res_rev_final_cut',
    p7PrereqOk && revAfterAsh >= 85 && nodes.includes('node_v12_m20_revival_circuit_study')
  );
  const revFinalRuns = revFinalTxs.length;
  const explainableRev = Math.min(VOLUME12_RESEARCH_PCT_MAX, revAfterAsh + revFinalRuns * 5);

  const verifiedActionCounts: Record<string, number> = {};
  if (l1Runs > 0) verifiedActionCounts['act_res_pri_l1_analysis'] = l1Runs;
  if (l2Runs > 0) verifiedActionCounts['act_res_pri_l2_analysis'] = l2Runs;
  if (priDeepRuns > 0) verifiedActionCounts['act_res_pri_l2_deep_synthesis'] = priDeepRuns;
  if (sealRuns > 0) verifiedActionCounts['act_res_rev_seal_analysis'] = sealRuns;
  if (ashRuns > 0) verifiedActionCounts['act_res_rev_ancestor_ash_decode'] = ashRuns;
  if (revFinalRuns > 0) verifiedActionCounts['act_res_rev_final_cut'] = revFinalRuns;
  if (conFinalRuns > 0) verifiedActionCounts['act_res_con_final_synthesis'] = conFinalRuns;

  const verifiedResearchTransactions: Volume12ResearchActionTransaction[] = [
    ...l1Txs,
    ...l2Txs,
    ...priDeepTxs,
    ...sealTxs,
    ...ashTxs,
    ...revFinalTxs,
    ...conFinalTxs,
  ].sort((a, b) => a.timestamp - b.timestamp || a.actionId.localeCompare(b.actionId) || a.runIndex - b.runIndex);

  const verifiedResearchProgress: Volume12ResearchProgress = {
    consciousnessPct: Math.min(normalizeV12ResearchPct(rawRp.consciousnessPct), explainableCon),
    primordialPct: Math.min(normalizeV12ResearchPct(rawRp.primordialPct), explainablePri),
    revivalPct: Math.min(normalizeV12ResearchPct(rawRp.revivalPct), explainableRev),
    ...(rawRp.lockedBeforeJidaoPctFloor !== undefined
      ? { lockedBeforeJidaoPctFloor: normalizeV12ResearchPct(rawRp.lockedBeforeJidaoPctFloor) }
      : {}),
  };

  return {
    verifiedTenFiends,
    verifiedSuppressedAncestors,
    verifiedSageMarks,
    verifiedDaoTraceInsight,
    verifiedDaoSourcesRecorded,
    verifiedResearchProgress,
    verifiedResearchSourcesRecorded,
    verifiedActionCounts,
    verifiedResearchTransactions,
    verifiedAnlanState,
  };
}

export interface V12AuthorityCheckChecklistItem {
  label: string;
  met: boolean;
  currentText: string;
  requiredText: string;
}

export function evaluateV12AuthorityTierEvidence(
  input: V12AuthorityEvidenceInput,
  targetLevel: Volume12AuthorityLevel
): {
  met: boolean;
  checklist: V12AuthorityCheckChecklistItem[];
  unmetReasons: string[];
} {
  if (targetLevel === 'P0') {
    return { met: true, checklist: [], unmetReasons: [] };
  }

  const verified = resolveVerifiedV12AuthorityEvidence(input);
  const flags = input.plotFlags;
  const bosses = input.defeatedBosses;
  const nodes = input.completedNodes;
  const dao = verified.verifiedDaoTraceInsight;
  const rp = verified.verifiedResearchProgress;
  const fiends = verified.verifiedTenFiends;
  const anlan = verified.verifiedAnlanState;
  const sageMarks = verified.verifiedSageMarks;
  const suppressedAncestors = verified.verifiedSuppressedAncestors.length;

  const ch1Verified =
    flags.includes('flag_v12_ch1_channel_complete') &&
    nodes.includes('node_v12_m03_counterflow_array') &&
    bosses.includes('v12_boss_soul_river_emperor');
  const ch2Verified =
    flags.includes('flag_v12_ch2_channel_complete') &&
    nodes.includes('node_v12_m06_duande_counsel') &&
    bosses.includes('v12_boss_tomb_coffin_emperor');
  const ch3Verified =
    flags.includes('flag_v12_ch3_channel_complete') &&
    nodes.includes('node_v12_m09_sever_four_chains') &&
    bosses.includes('v12_boss_four_poles_emperor');

  const checklist: V12AuthorityCheckChecklistItem[] = [];
  const unmetReasons: string[] = [];

  const pushReq = (
    met: boolean,
    label: string,
    currentText: string,
    requiredText: string,
    reason: string
  ) => {
    checklist.push({ label, met, currentText, requiredText });
    if (!met) unmetReasons.push(reason);
  };

  switch (targetLevel) {
    case 'P1': {
      const doneChannels = (ch1Verified ? 1 : 0) + (ch2Verified ? 1 : 0) + (ch3Verified ? 1 : 0);
      pushReq(
        doneChannels >= 1,
        '任一主通道完整贯通（节点 + 首领 + 主线）',
        `${doneChannels} 条`,
        '1 条',
        '需先完整贯通魂河、天帝葬坑或四极浮土中至少 1 条通道。'
      );
      pushReq(dao >= 5, '实证道痕感悟积累', `${dao}`, '5', `可验证道痕感悟不足（${dao} / 5）。`);
      break;
    }
    case 'P2': {
      const doneChannels = (ch1Verified ? 1 : 0) + (ch2Verified ? 1 : 0) + (ch3Verified ? 1 : 0);
      pushReq(
        doneChannels === 3,
        '三条主通道全部贯通（三道合流）',
        `${doneChannels} / 3 条`,
        '3 / 3 条',
        `三大主通道尚未全部贯通（${doneChannels} / 3）。`
      );
      pushReq(dao >= 15, '实证道痕感悟积累', `${dao}`, '15', `可验证道痕感悟不足（${dao} / 15）。`);
      break;
    }
    case 'P3': {
      const ch4Flag = flags.includes('flag_v12_ch4_periphery_complete');
      const m13Done = nodes.includes('node_v12_m13_huang_solitary_projection');
      const peripheryBossDone = bosses.includes('v12_boss_periphery_war_emperor');
      pushReq(ch4Flag, '第四篇外围主线全通', ch4Flag ? '已达成' : '未达成', '已达成', '需先完成第四篇高原外围全部主线。');
      pushReq(m13Done, 'XII-13 荒之独战投影印证', m13Done ? '已完成' : '未完成', '已完成', '需先完成 XII-13【荒之独战投影】探索节点。');
      pushReq(peripheryBossDone, '击败外围终战首领', peripheryBossDone ? '已击败' : '未击败', '已击败', '需先在战斗中击败【万古终战 · 高原外围战帝】。');
      pushReq(dao >= 40, '实证道痕感悟积累', `${dao}`, '40', `可验证道痕感悟不足（${dao} / 40）。`);
      break;
    }
    case 'P4': {
      const m14Done = nodes.includes('node_v12_m14_isolation_sampling');
      const m15Done = nodes.includes('node_v12_m15_fiend_dao_analysis');
      pushReq(
        fiends.length >= 6,
        '十凶实证战绩',
        `${fiends.length} / 10`,
        '6 / 10',
        `可验证十凶击败不足 6 位（当前 ${fiends.length}）。`
      );
      pushReq(
        anlan.xiandiDefeated,
        '击退一阶段·仙帝安澜',
        anlan.xiandiDefeated ? '已验证' : '未击破',
        '已验证',
        '需在实证战斗中击败【一阶段 · 仙帝安澜】。'
      );
      pushReq(
        m14Done && m15Done,
        'XII-14 / XII-15 采样与道痕解析节点',
        `${(m14Done ? 1 : 0) + (m15Done ? 1 : 0)} / 2`,
        '2 / 2',
        '需先完成 XII-14 隔离采样与 XII-15 十凶道果解析节点。'
      );
      pushReq(dao >= 55, '实证道痕感悟积累', `${dao}`, '55', `可验证道痕感悟不足（${dao} / 55）。`);
      break;
    }
    case 'P5': {
      const ch5Done = flags.includes('flag_v12_ch5_buffer_complete');
      const m17Done = nodes.includes('node_v12_m17_unseal_core_gate');
      pushReq(
        fiends.length >= 10,
        '十凶实证全数镇压',
        `${fiends.length} / 10`,
        '10 / 10',
        `可验证十凶尚未全数镇压（${fiends.length} / 10）。`
      );
      pushReq(
        anlan.jidaoDefeated,
        '镇压二阶段·暗雾祭道安澜',
        anlan.jidaoDefeated ? '已镇压' : '未镇压',
        '已镇压',
        '需击败并验证【二阶段 · 暗雾祭道安澜】。'
      );
      pushReq(
        ch5Done && m17Done,
        '第五篇缓冲贯通与沉眠门户启封',
        ch5Done && m17Done ? '已贯通' : '未贯通',
        '已贯通',
        '需完成 XII-17 启封节点及第五篇全部主线。'
      );
      pushReq(dao >= 80, '实证道痕感悟积累', `${dao}`, '80', `可验证道痕感悟不足（${dao} / 80）。`);
      break;
    }
    case 'P6': {
      const m18Done = nodes.includes('node_v12_m18_legion_orders_audit');
      const m18Telemetry = nodes.includes('node_v12_m18_perimeter_seal_telemetry');
      const m19Done = nodes.includes('node_v12_m19_palaces_survey');
      const m19Anomaly = nodes.includes('node_v12_m19_palace_anomaly_array');
      const coreBossDone = bosses.includes('v12_boss_core_palace_emperor');
      const l1Count =
        (m18Done ? 1 : 0) +
        (m18Telemetry ? 1 : 0) +
        (m19Done ? 1 : 0) +
        (m19Anomaly ? 1 : 0);
      pushReq(
        l1Count === 4,
        'XII-18 / XII-19 核心外围全四项探查与校准',
        `${l1Count} / 4`,
        '4 / 4',
        '需先完成核心外围调令核查、封锁阵网遥测、石殿测绘及异常矢谱标定。'
      );
      pushReq(
        coreBossDone,
        '击败黑暗古殿镇守首领',
        coreBossDone ? '已击败' : '未击败',
        '已击败',
        '需先击败【黑暗古殿 · 核心仙帝首领】。'
      );
      pushReq(dao >= 90, '实证道痕感悟积累', `${dao}`, '90', `可验证道痕感悟不足（${dao} / 90）。`);
      break;
    }
    case 'P7': {
      const l1Done =
        nodes.includes('node_v12_m18_legion_orders_audit') &&
        nodes.includes('node_v12_m18_perimeter_seal_telemetry') &&
        nodes.includes('node_v12_m19_palaces_survey') &&
        nodes.includes('node_v12_m19_palace_anomaly_array');
      const m20Done = nodes.includes('node_v12_m20_revival_circuit_study');
      const m21Done = nodes.includes('node_v12_m21_consciousness_spectrum');
      const ch6Done = flags.includes('flag_v12_ch6_core_complete') && flags.includes('flag_v12_revival_research_done');
      const l2CrossVerified =
        l1Done &&
        m20Done &&
        m21Done &&
        nodes.includes('node_v12_m21_deep_vein_cross_verify');

      pushReq(
        m20Done && m21Done && ch6Done,
        '第六篇高原核心全通与频谱/回路测绘',
        m20Done && m21Done && ch6Done ? '已达成' : '未达成',
        '已达成',
        '需完成 XII-20 复活回路、XII-21 意识频谱测绘及第六篇全部主线。'
      );
      pushReq(
        l2CrossVerified,
        '核心深层双极互证闭环',
        l2CrossVerified ? '已互证' : '未互证',
        '已互证',
        '需完成核心外围 L1、XII-20 复活回路、XII-21 意识频谱测绘并完成 XII-21【回流与沉渊双极互证】。'
      );
      pushReq(
        rp.consciousnessPct >= 75 && rp.primordialPct >= 20 && rp.revivalPct >= 60,
        '三项研究实证前置（意识≥75% / 原初≥20% / 复活≥60%）',
        `${rp.consciousnessPct}% / ${rp.primordialPct}% / ${rp.revivalPct}%`,
        '75% / 20% / 60%',
        `可验证三研究未达 P7 阈值（当前 ${rp.consciousnessPct}% / ${rp.primordialPct}% / ${rp.revivalPct}%，要求 75% / 20% / 60%）。`
      );
      pushReq(dao >= 103, '实证道痕感悟积累', `${dao}`, '103', `可验证道痕感悟不足（${dao} / 103）。`);
      break;
    }
    case 'P8': {
      const m22Done = nodes.includes('node_v12_m22_sage_assembly_altar');
      pushReq(
        m22Done,
        'XII-22 圣贤会盟节点',
        m22Done ? '已完成' : '未完成',
        '已完成',
        '需先完成 XII-22 祭坛外围圣贤会盟节点。'
      );
      pushReq(
        anlan.altarProtectorCleared,
        '扫清护法安澜投影',
        anlan.altarProtectorCleared ? '已扫清' : '未扫清',
        '已扫清',
        '需先击败【原初护道 · 安澜祭坛化身】。'
      );
      pushReq(
        sageMarks.length >= 6,
        '六大先贤实证印记',
        `${sageMarks.length} / 6`,
        '6 / 6',
        `须集齐 6 枚实证先贤印记（当前 ${sageMarks.length}）。`
      );
      pushReq(dao >= 120, '实证道痕感悟积累', `${dao}`, '120', `可验证道痕感悟不足（${dao} / 120）。`);
      break;
    }
    case 'P9': {
      const minPct = Math.min(rp.consciousnessPct, rp.primordialPct, rp.revivalPct);
      pushReq(
        suppressedAncestors >= 1,
        '实证初镇诡异始祖战绩',
        `${suppressedAncestors} 尊`,
        '至少 1 尊',
        '须在实证战斗中至少镇压 1 尊诡异始祖。'
      );
      pushReq(
        minPct >= 75,
        '三条原初研究实证齐达 75%',
        `${minPct.toFixed(1)}%`,
        '75%',
        `三条原初研究可验证进度须全部达到 75%（当前最低 ${minPct.toFixed(1)}%）。`
      );
      pushReq(dao >= 130, '实证道痕感悟积累', `${dao}`, '130', `可验证道痕感悟不足（${dao} / 130）。`);
      break;
    }
    case 'P10': {
      const m23Done = nodes.includes('node_v12_m23_revival_trace_verify');
      const m24Done = nodes.includes('node_v12_m24_coffin_ash_probe');
      const minPct = Math.min(rp.consciousnessPct, rp.primordialPct, rp.revivalPct);
      pushReq(
        suppressedAncestors >= 10,
        '十大诡异始祖实证全数压制',
        `${suppressedAncestors} / 10 尊`,
        '10 / 10 尊',
        `须在实证战斗中全部压制十大诡异始祖（当前 ${suppressedAncestors} / 10）。`
      );
      pushReq(
        m23Done && m24Done,
        'XII-23 / XII-24 核心探索节点',
        `${(m23Done ? 1 : 0) + (m24Done ? 1 : 0)} / 2`,
        '2 / 2',
        '需先完成 XII-23 复生溯源与 XII-24 铜棺余烬探查节点。'
      );
      pushReq(
        minPct >= 90,
        '三条原初研究实证齐达 90%',
        `${minPct.toFixed(1)}%`,
        '90%',
        `三条原初研究可验证进度须全部达到 90%（当前最低 ${minPct.toFixed(1)}%）。`
      );
      pushReq(dao >= 150, '实证道痕感悟满盈', `${dao}`, '150', `可验证道痕感悟须达到满值 150（当前 ${dao}）。`);
      break;
    }
  }

  return {
    met: unmetReasons.length === 0,
    checklist,
    unmetReasons,
  };
}

export function computeVerifiedV12MaxAuthorityLevel(
  input: V12AuthorityEvidenceInput,
  hasExternalEvidence: boolean
): Volume12AuthorityLevel {
  if (!hasExternalEvidence) {
    return 'P0';
  }
  let highest: Volume12AuthorityLevel = 'P0';
  for (let i = 1; i < VOLUME12_AUTHORITY_LEVELS.length; i += 1) {
    const level = VOLUME12_AUTHORITY_LEVELS[i];
    const check = evaluateV12AuthorityTierEvidence(input, level);
    if (!check.met) {
      break;
    }
    highest = level;
  }
  return highest;
}

function reconcileV12AuthorityLevelFromContext(
  rawLevel: unknown,
  input: V12AuthorityEvidenceInput,
  hasExternalEvidence: boolean
): {
  level: Volume12AuthorityLevel;
  reconciled: boolean;
  fromLevel: Volume12AuthorityLevel;
  reason?: string;
} {
  const normalized = normalizeV12AuthorityLevel(rawLevel);
  if (normalized === 'P0') {
    return { level: 'P0', reconciled: false, fromLevel: 'P0' };
  }
  const verifiedMax = computeVerifiedV12MaxAuthorityLevel(input, hasExternalEvidence);
  if (getV12AuthorityOrder(normalized) > getV12AuthorityOrder(verifiedMax)) {
    return {
      level: verifiedMax,
      reconciled: true,
      fromLevel: normalized,
      reason: `[权能校验] 检测到缺少连续实证的高阶权能 ${normalized}（当前仅可核验至 ${verifiedMax}），已执行 Fail-Closed 安全收敛。`,
    };
  }
  return { level: normalized, reconciled: false, fromLevel: normalized };
}

function resolveCanonicalStageDef(
  rawTier: unknown,
  rawJidaoSubStage: unknown,
  rawStageId?: unknown
): { stageDef: Volume12R29CanonicalStageDef; jidaoSubStage: Volume12JidaoSubStage } {
  const resolved = resolveStructuredV12R29Stage({
    r29InternalTier: rawTier,
    jidaoSubStage: rawJidaoSubStage,
    r29StageId: rawStageId,
  });
  return { stageDef: resolved.stageDef, jidaoSubStage: resolved.jidaoSubStage };
}

export function resolveVerifiedV12AncestorVictoryEvents(
  rawEvents: unknown,
  defeatedBosses: readonly string[],
  codexMonsterKills?: Readonly<Record<string, number>>
): Volume12AncestorVictoryEvent[] {
  const sanitized = sanitizeV12AncestorVictoryEvents(rawEvents);
  const hasCodex =
    codexMonsterKills !== undefined &&
    codexMonsterKills !== null &&
    typeof codexMonsterKills === 'object';
  const perAncestorCount: Record<string, number> = {};
  const verified: Volume12AncestorVictoryEvent[] = [];
  for (const ev of sanitized) {
    if (!defeatedBosses.includes(ev.ancestorId)) continue;
    const codexLimit = hasCodex
      ? Math.max(0, Math.floor(Number(codexMonsterKills[ev.ancestorId]) || 0))
      : Number.POSITIVE_INFINITY;
    if (codexLimit < 1) continue;
    const curCount = perAncestorCount[ev.ancestorId] ?? 0;
    if (curCount >= codexLimit) continue;
    perAncestorCount[ev.ancestorId] = curCount + 1;
    verified.push(ev);
  }
  return verified;
}

function sanitizeV12AltarAndAncestors(
  rawBattle: Partial<Volume12State['altarFinalBattle']> | undefined,
  rawTracker: Readonly<Record<string, Partial<Volume12AncestorRecord>>> | undefined,
  evidence?: Pick<
    Volume12AnlanEvidenceContext,
    | 'now'
    | 'plotFlags'
    | 'defeatedBosses'
    | 'codexMonsterKills'
    | 'ancestorVictoryEvents'
    | 'hasExplicitAncestorVictoryEvents'
    | 'ancestorRevivalEvents'
    | 'hasExplicitAncestorRevivalEvents'
  >
): {
  altarFinalBattle: Volume12State['altarFinalBattle'];
  ancestorsTracker: Record<string, Volume12AncestorRecord>;
  altarOriginShattered: boolean;
  verifiedAncestorVictoryEvents: Volume12AncestorVictoryEvent[];
  verifiedAncestorRevivalEvents: Volume12AncestorRevivalEvent[];
} {
  const rawNodesRemaining: [boolean, boolean, boolean, boolean] =
    Array.isArray(rawBattle?.nodesRemaining) && rawBattle.nodesRemaining.length === 4
      ? [
          Boolean(rawBattle.nodesRemaining[0]),
          Boolean(rawBattle.nodesRemaining[1]),
          Boolean(rawBattle.nodesRemaining[2]),
          Boolean(rawBattle.nodesRemaining[3]),
        ]
      : [true, true, true, true];
  const rawNodeHpArr: unknown[] = Array.isArray(rawBattle?.nodeHp) ? rawBattle.nodeHp : [];
  // WP-D14: 伪造四柱完成状态清洗 —— 仅当 nodesRemaining=false 且 nodeHp<=0 同时一致时才认定为已毁；
  // 若两者矛盾（例如只伪造 nodesRemaining=false），恢复为未毁并钳制 HP。
  const nodesRemaining: [boolean, boolean, boolean, boolean] = [0, 1, 2, 3].map((i) => {
    const rem = rawNodesRemaining[i];
    if (rem) return true;
    const rawHp = Number(rawNodeHpArr[i]);
    return !(Number.isFinite(rawHp) && rawHp <= 0);
  }) as [boolean, boolean, boolean, boolean];
  const sanitizeNodeHpValue = (idx: 0 | 1 | 2 | 3, rawVal: unknown, remaining: boolean): number => {
    const maxHp = V12_C05_ALTAR_SOURCE_MAX_HP[idx];
    if (!remaining) return 0;
    const value = Number(rawVal);
    if (!Number.isFinite(value) || value <= 0) return maxHp;
    return Math.min(maxHp, value);
  };
  const nodeHp: [number, number, number, number] = [
    sanitizeNodeHpValue(0, rawNodeHpArr[0], nodesRemaining[0]),
    sanitizeNodeHpValue(1, rawNodeHpArr[1], nodesRemaining[1]),
    sanitizeNodeHpValue(2, rawNodeHpArr[2], nodesRemaining[2]),
    sanitizeNodeHpValue(3, rawNodeHpArr[3], nodesRemaining[3]),
  ];
  const rawWindowVal = Number(rawBattle?.sourceBreakWindowSec);
  const sanitizedSourceBreakWindowSec = Number.isFinite(rawWindowVal)
    ? Math.min(V12_ALTAR_WINDOW_MAX_SEC, Math.max(0, rawWindowVal))
    : 0;
  const nodeWindowExtended: [boolean, boolean, boolean, boolean] = [0, 1, 2, 3].map(
    (i) =>
      Boolean(Array.isArray(rawBattle?.nodeWindowExtended) ? rawBattle.nodeWindowExtended[i] : false) &&
      !nodesRemaining[i]
  ) as [boolean, boolean, boolean, boolean];
  const sageReopenEventIds: string[] = Array.isArray(rawBattle?.sageReopenEventIds)
    ? Array.from(
        new Set(
          rawBattle.sageReopenEventIds.filter(
            (id): id is string => typeof id === 'string' && id.trim().length > 0
          )
        )
      ).slice(0, V12_ALTAR_SAGE_REOPEN_MAX_USES)
    : [];
  const rawReopenUsed = Number(rawBattle?.sageReopenUsedCount);
  const flooredReopenUsed = Number.isFinite(rawReopenUsed) ? Math.max(0, Math.floor(rawReopenUsed)) : 0;
  const sageReopenUsedCount = Math.min(
    V12_ALTAR_SAGE_REOPEN_MAX_USES,
    Math.max(flooredReopenUsed, sageReopenEventIds.length)
  );
  const rawCooldownVal = Number(rawBattle?.windowReopenCooldownSec);
  const windowReopenCooldownSec = Number.isFinite(rawCooldownVal)
    ? Math.min(V12_ALTAR_SAGE_REOPEN_COOLDOWN_SEC, Math.max(0, rawCooldownVal))
    : 0;
  const windowLastTickAt = sanitizeV12WindowLastTickAt(rawBattle?.windowLastTickAt, {
    now: evidence?.now,
  });
  const rawCloseCount = Number(rawBattle?.windowCloseCounterCount);
  const windowCloseCounterCount = Number.isFinite(rawCloseCount)
    ? Math.max(0, Math.floor(rawCloseCount))
    : 0;

  const allNodesDestroyed = nodesRemaining.every((rem) => !rem);
  const hasEvidence = Boolean(evidence);

  // 3A3-2 (3A3-1 Legacy P2 #1): No-evidence Fail-Closed! Never preserve uncorroborated ancestor kills or endgame shatter flags.
  if (!hasEvidence) {
    return {
      altarOriginShattered: false,
      ancestorsTracker: {},
      verifiedAncestorVictoryEvents: [],
      verifiedAncestorRevivalEvents: [],
      altarFinalBattle: {
        active: Boolean(rawBattle?.active),
        route: rawBattle?.route === 'force' || rawBattle?.route === 'sages' ? rawBattle.route : null,
        nodesRemaining,
        nodeHp,
        sourceBreakWindowSec: sanitizedSourceBreakWindowSec,
        interferenceBlocked: false,
        ancestorsTerminated: false,
        retreatCount: Math.max(0, Math.floor(Number(rawBattle?.retreatCount) || 0)),
        triggeredAt:
          typeof rawBattle?.triggeredAt === 'number' && Number.isFinite(rawBattle.triggeredAt)
            ? rawBattle.triggeredAt
            : null,
        previousSafeReturnMapId:
          typeof rawBattle?.previousSafeReturnMapId === 'string'
            ? rawBattle.previousSafeReturnMapId
            : undefined,
        tenAncestorsDefeatedInFinal: false,
        playerDeliveredFinalShatter: false,
        nodeWindowExtended,
        sageReopenUsedCount,
        sageReopenEventIds,
        windowReopenCooldownSec,
        windowLastTickAt,
        windowCloseCounterCount,
      },
    };
  }

  const evFlags = Array.isArray(evidence?.plotFlags) ? evidence.plotFlags : [];
  const evBosses = Array.isArray(evidence?.defeatedBosses) ? evidence.defeatedBosses : [];
  const hasCodexKills =
    evidence?.codexMonsterKills !== undefined &&
    evidence.codexMonsterKills !== null &&
    typeof evidence.codexMonsterKills === 'object';
  const hasExplicitEvents =
    evidence?.hasExplicitAncestorVictoryEvents !== undefined
      ? Boolean(evidence.hasExplicitAncestorVictoryEvents)
      : Array.isArray(evidence?.ancestorVictoryEvents);

  const verifiedAncestorVictoryEvents = resolveVerifiedV12AncestorVictoryEvents(
    evidence?.ancestorVictoryEvents,
    evBosses,
    hasCodexKills ? evidence?.codexMonsterKills : undefined
  );
  const eventCountByAncestor: Record<string, number> = {};
  for (const ev of verifiedAncestorVictoryEvents) {
    eventCountByAncestor[ev.ancestorId] = (eventCountByAncestor[ev.ancestorId] ?? 0) + 1;
  }

  const ancestorsTerminated =
    Boolean(rawBattle?.ancestorsTerminated) &&
    allNodesDestroyed &&
    evFlags.includes('flag_v12_altar_origin_shattered') &&
    VOLUME12_ANCESTOR_BOSS_IDS.some((id) => evBosses.includes(id));

  const tenAncestorsDefeatedInFinal =
    Boolean(rawBattle?.tenAncestorsDefeatedInFinal) &&
    allNodesDestroyed &&
    evFlags.includes('flag_v12_altar_origin_shattered') &&
    evBosses.includes('v12_boss_plateau_consciousness') &&
    VOLUME12_ANCESTOR_BOSS_IDS.every((id) => evBosses.includes(id));

  const playerDeliveredFinalShatter =
    Boolean(rawBattle?.playerDeliveredFinalShatter) &&
    allNodesDestroyed &&
    evFlags.includes('flag_v12_altar_origin_shattered') &&
    evBosses.includes('v12_boss_plateau_consciousness');

  const altarOriginShattered =
    evFlags.includes('flag_v12_altar_origin_shattered') && ancestorsTerminated && allNodesDestroyed;

  const verifiedAncestorRevivalEvents: Volume12AncestorRevivalEvent[] = [];
  const sanitizedRevivalEvents = sanitizeV12AncestorRevivalEvents(evidence?.ancestorRevivalEvents);
  const hasShatterEndingFlag = evFlags.includes('flag_v12_ending_shatter_origin');
  const allTenAncestorEvidencePresent = VOLUME12_ANCESTOR_BOSS_IDS.every(
    (aid) => (eventCountByAncestor[aid] ?? 0) >= 1 || (!hasExplicitEvents && evBosses.includes(aid))
  );
  const trueTerminationAuthorized =
    hasShatterEndingFlag && altarOriginShattered && allTenAncestorEvidencePresent;

  const ancestorsTracker: Record<string, Volume12AncestorRecord> = {};
  if (rawTracker && typeof rawTracker === 'object') {
    for (const [id, rec] of Object.entries(rawTracker)) {
      if (!VOLUME12_ANCESTOR_BOSS_ID_SET.has(id) || !rec || typeof rec !== 'object') {
        continue;
      }
      const rawSup = Math.max(0, Math.floor(Number(rec.suppressedCount) || 0));
      const rawRev = Math.max(0, Math.floor(Number(rec.revivalObservedCount) || 0));
      const rawTerm = Boolean(rec.permanentlyTerminated);
      if (!evBosses.includes(id)) {
        ancestorsTracker[id] = {
          suppressedCount: 0,
          revivalObservedCount: 0,
          permanentlyTerminated: false,
        };
        continue;
      }
      const codexKills = hasCodexKills
        ? Math.max(0, Math.floor(Number(evidence!.codexMonsterKills![id]) || 0))
        : 0;
      const verifiedEventsForId = eventCountByAncestor[id] ?? 0;
      let maxCredible: number;
      if (verifiedEventsForId > 0) {
        maxCredible = verifiedEventsForId;
      } else if (hasCodexKills && codexKills < 1) {
        maxCredible = 0;
      } else if (!hasExplicitEvents) {
        // Legacy pre-3A3-2 save without v12AncestorVictoryEvents ledger
        maxCredible = hasCodexKills ? Math.max(1, codexKills) : 1;
      } else {
        // Boolean first-kill proof from defeatedBosses ONLY -> strictly max 1 (never inflated codexKills!)
        maxCredible = 1;
      }
      const suppressedCount = Math.min(rawSup, maxCredible);
      if (!hasExplicitEvents && verifiedEventsForId === 0 && suppressedCount > 0) {
        for (let k = 0; k < suppressedCount; k += 1) {
          verifiedAncestorVictoryEvents.push({
            eventId: `v12_legacy_${id}_${k + 1}`,
            ancestorId: id,
            source: 'legacy_migration',
            timestamp: 1,
            cycle: k + 1,
          });
        }
      }
      if (suppressedCount <= 0) {
        ancestorsTracker[id] = { suppressedCount: 0, revivalObservedCount: 0, permanentlyTerminated: false };
        continue;
      }
      const isNewLifecycle = Number(rec.lifecycleVersion) >= 2;
      const legacyObserved = isNewLifecycle
        ? Math.min(suppressedCount, Math.max(0, Math.floor(Number(rec.legacyRevivalObservedCount) || 0)))
        : Math.min(suppressedCount, rawRev);
      // 旧档无 lifecycleVersion：旧 revivalObservedCount 仅迁移为 legacy 统计，不认定为真实复生观察；
      // 旧压制周期整体记为 baseline，新观察必须来自 baseline 之后的真实复生事件。
      const baseline = isNewLifecycle
        ? Math.min(suppressedCount, Math.max(0, Math.floor(Number(rec.baselineSuppressedCount) || 0)))
        : suppressedCount;
      const candidateCycles = new Set(
        sanitizedRevivalEvents
          .filter((e) => e.ancestorId === id && e.cycle > baseline && e.cycle <= suppressedCount)
          .map((e) => e.cycle)
      );
      let observedCycles = 0;
      while (candidateCycles.has(baseline + observedCycles + 1)) observedCycles += 1;
      for (const e of sanitizedRevivalEvents) {
        if (e.ancestorId === id && e.cycle > baseline && e.cycle <= baseline + observedCycles) {
          verifiedAncestorRevivalEvents.push(e);
        }
      }
      const revivalObservedCount = Math.min(suppressedCount - baseline, observedCycles);
      const revivalObservedCycle = baseline + observedCycles;
      const lastSupp =
        typeof rec.lastSuppressionAt === 'number' && Number.isFinite(rec.lastSuppressionAt) && rec.lastSuppressionAt > 0
          ? Math.floor(rec.lastSuppressionAt)
          : undefined;
      const lastObsKey =
        typeof rec.lastObservedRespawnKey === 'number' && Number.isFinite(rec.lastObservedRespawnKey)
          ? Math.floor(rec.lastObservedRespawnKey)
          : undefined;
      const termAt =
        typeof rec.permanentlyTerminatedAt === 'number' &&
        Number.isFinite(rec.permanentlyTerminatedAt) &&
        rec.permanentlyTerminatedAt > 0
          ? Math.floor(rec.permanentlyTerminatedAt)
          : undefined;
      const termOk = rawTerm && trueTerminationAuthorized && suppressedCount >= 1;
      ancestorsTracker[id] = {
        suppressedCount,
        revivalObservedCount,
        permanentlyTerminated: termOk,
        lifecycleVersion: 2,
        legacyRevivalObservedCount: legacyObserved,
        baselineSuppressedCount: baseline,
        revivalObservedCycle,
        ...(lastSupp !== undefined ? { lastSuppressionAt: lastSupp } : {}),
        ...(lastObsKey !== undefined ? { lastObservedRespawnKey: lastObsKey } : {}),
        ...(termOk && termAt !== undefined ? { permanentlyTerminatedAt: termAt } : {}),
      };
    }
  }

  return {
    altarOriginShattered,
    ancestorsTracker,
    verifiedAncestorVictoryEvents,
    verifiedAncestorRevivalEvents,
    altarFinalBattle: {
      active: Boolean(rawBattle?.active),
      route: rawBattle?.route === 'force' || rawBattle?.route === 'sages' ? rawBattle.route : null,
      nodesRemaining,
      nodeHp,
      sourceBreakWindowSec: sanitizedSourceBreakWindowSec,
      interferenceBlocked: Boolean(rawBattle?.interferenceBlocked),
      ancestorsTerminated,
      retreatCount: Math.max(0, Math.floor(Number(rawBattle?.retreatCount) || 0)),
      triggeredAt:
        typeof rawBattle?.triggeredAt === 'number' && Number.isFinite(rawBattle.triggeredAt)
          ? rawBattle.triggeredAt
          : null,
      previousSafeReturnMapId:
        typeof rawBattle?.previousSafeReturnMapId === 'string'
          ? rawBattle.previousSafeReturnMapId
          : undefined,
      tenAncestorsDefeatedInFinal,
      playerDeliveredFinalShatter,
      nodeWindowExtended,
      sageReopenUsedCount,
      sageReopenEventIds,
      windowReopenCooldownSec,
      windowLastTickAt,
      windowCloseCounterCount,
    },
  };
}

export function normalizeV12EndingType(val: unknown): Volume12EndingType {
  if (typeof val !== 'string' || !VALID_V12_ENDINGS.has(val)) return 'none';
  if (val === 'fall_ominous') return 'corruption_ending';
  return val as Volume12EndingType;
}

export function sanitizeV12CorruptionValue(v: unknown): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(100, v));
}

export function inspectRawV12Corruption(v: unknown): {
  value: number;
  rawWasFinite: boolean;
} {
  if (typeof v !== 'number' || !Number.isFinite(v)) {
    return { value: 0, rawWasFinite: false };
  }
  return {
    value: Math.max(0, Math.min(100, v)),
    rawWasFinite: true,
  };
}

export function isValidNowTimestamp(ts: unknown): ts is number {
  return typeof ts === 'number' && Number.isFinite(ts) && ts > 0;
}

export function matchesLegacyReasonTemplate(reason: unknown): boolean {
  if (typeof reason !== 'string') return false;
  const trimmed = reason.trim();
  if (!trimmed || reason.length > 240) return false;
  for (const kind of V12_BAD_ENDING_EVIDENCE_KINDS) {
    const prefixes = V12_BAD_ENDING_REASON_PREFIXES[kind];
    for (const p of prefixes) {
      if (reason.startsWith(p)) {
        if (kind === 'online_corruption_100' && p === '在第十二卷【') {
          return reason.includes('在线侵蚀达到 100');
        }
        return true;
      }
    }
  }
  return false;
}

const VALID_LEGACY_ORIGIN_MARKERS: ReadonlySet<string> = new Set([
  'flag_v12_ending_fall_ominous',
  'ending_reached_fall_ominous',
  'ending_history_fall_ominous',
  'legacy_3a3_2_r1_bad_ending',
  'v12Corruption>=95',
  'endingLocked',
  'endingReached',
  'flag_v12_ending_corruption',
]);

const VALID_LEGACY_SOURCE_TYPES: ReadonlySet<string> = new Set([
  'dual_fall_ominous_markers',
  'flag_v12_ending_fall_ominous',
  'ending_reached_fall_ominous',
  'ending_history_fall_ominous',
  '3a3_2_r1_legacy_triad',
]);

export interface V12BadEndingEvidenceValidationContext {
  enteredAt?: unknown;
  plotFlags?: readonly string[];
  rawEndingReached?: unknown;
  rawEndingLocked?: unknown;
  rawEndingHistory?: unknown;
  rawBadEndingLockedReason?: unknown;
  enforceCorroboration?: boolean;
}

export interface V12BadEndingEvidenceValidationResult {
  valid: boolean;
  reason?: string;
  normalizedEvidence?: Volume12BadEndingEvidence;
}

export function validateV12BadEndingEvidence(
  evidence: unknown,
  expectedSaveId: string,
  now: number,
  ctx?: V12BadEndingEvidenceValidationContext
): V12BadEndingEvidenceValidationResult {
  if (!isValidNowTimestamp(now)) {
    return { valid: false, reason: 'invalid_now_timestamp' };
  }
  if (typeof expectedSaveId !== 'string' || !expectedSaveId.trim()) {
    return { valid: false, reason: 'missing_expected_save_id' };
  }
  if (!evidence || typeof evidence !== 'object' || Array.isArray(evidence)) {
    return { valid: false, reason: 'invalid_evidence_object' };
  }

  const raw = evidence as Record<string, unknown>;
  const kind = raw.kind;
  if (
    typeof kind !== 'string' ||
    !(V12_BAD_ENDING_EVIDENCE_KINDS as readonly string[]).includes(kind)
  ) {
    return { valid: false, reason: 'invalid_evidence_kind' };
  }
  const typedKind = kind as Volume12BadEndingEvidenceKind;

  if (typeof raw.corruptionAtTrigger !== 'number' || !Number.isFinite(raw.corruptionAtTrigger)) {
    return { valid: false, reason: 'invalid_corruption_at_trigger' };
  }
  if (typedKind === 'online_corruption_100' || typedKind === 'legacy_corruption_100_normalized') {
    if (raw.corruptionAtTrigger !== 100) {
      return { valid: false, reason: 'corruption_at_trigger_must_be_100' };
    }
  } else if (raw.corruptionAtTrigger < 0 || raw.corruptionAtTrigger > 100) {
    return { valid: false, reason: 'corruption_at_trigger_out_of_range' };
  }

  if (!isValidNowTimestamp(raw.triggeredAt)) {
    return { valid: false, reason: 'invalid_triggered_at' };
  }
  if (raw.triggeredAt > now + V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS) {
    return { valid: false, reason: 'triggered_at_in_future' };
  }

  let enteredAtNum: number | null = null;
  if (ctx && ctx.enteredAt !== undefined) {
    if (!isValidNowTimestamp(ctx.enteredAt)) {
      return { valid: false, reason: 'invalid_v12_entered_at' };
    }
    enteredAtNum = ctx.enteredAt;
    if (raw.triggeredAt < enteredAtNum) {
      return { valid: false, reason: 'triggered_at_before_entered_at' };
    }
  }

  if (typedKind === 'online_corruption_100') {
    if (typeof raw.triggerMapId !== 'string' || !isV12Map(raw.triggerMapId)) {
      return { valid: false, reason: 'online_evidence_requires_valid_v12_map' };
    }
  } else {
    if (
      raw.triggerMapId !== null &&
      (typeof raw.triggerMapId !== 'string' || !isV12Map(raw.triggerMapId))
    ) {
      return { valid: false, reason: 'legacy_evidence_invalid_trigger_map' };
    }
  }

  if (typeof raw.reason !== 'string' || !raw.reason.trim() || raw.reason.length > 240) {
    return { valid: false, reason: 'invalid_reason_string' };
  }
  const prefixes = V12_BAD_ENDING_REASON_PREFIXES[typedKind];
  const prefixMatched = prefixes.some((p) => (raw.reason as string).startsWith(p));
  if (!prefixMatched) {
    return { valid: false, reason: 'reason_prefix_mismatch' };
  }
  if (
    typedKind === 'online_corruption_100' &&
    (raw.reason as string).startsWith('在第十二卷【') &&
    !(raw.reason as string).includes('在线侵蚀达到 100')
  ) {
    return { valid: false, reason: 'online_reason_missing_100_marker' };
  }

  let normalizedProvenance: Volume12LegacyMigrationProvenance | undefined;
  if (typedKind !== 'legacy_fall_ominous_migrated') {
    if (raw.legacyMigrationProvenance !== undefined) {
      return { valid: false, reason: 'unexpected_legacy_migration_provenance' };
    }
  } else {
    const rawProv = raw.legacyMigrationProvenance;
    if (!rawProv || typeof rawProv !== 'object' || Array.isArray(rawProv)) {
      return { valid: false, reason: 'missing_legacy_migration_provenance' };
    }
    const prov = rawProv as Record<string, unknown>;
    if (
      typeof prov.sourceType !== 'string' ||
      !VALID_LEGACY_SOURCE_TYPES.has(prov.sourceType)
    ) {
      return { valid: false, reason: 'invalid_legacy_provenance_source_type' };
    }
    const sourceType = prov.sourceType as Volume12LegacyFallOminousSource;
    if (!isValidNowTimestamp(prov.migratedAt)) {
      return { valid: false, reason: 'invalid_legacy_migrated_at' };
    }
    if (prov.migratedAt > now + V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS) {
      return { valid: false, reason: 'legacy_migrated_at_in_future' };
    }
    if (enteredAtNum !== null && prov.migratedAt < enteredAtNum) {
      return { valid: false, reason: 'legacy_migrated_at_before_entered_at' };
    }
    if ((raw.triggeredAt as number) > prov.migratedAt + V12_BAD_ENDING_FUTURE_CLOCK_SKEW_MS) {
      return { valid: false, reason: 'triggered_at_after_migrated_at' };
    }

    let histCorrAtMig: number | undefined;
    if (prov.historicalCorruptionAtMigration !== undefined) {
      if (
        typeof prov.historicalCorruptionAtMigration !== 'number' ||
        !Number.isFinite(prov.historicalCorruptionAtMigration) ||
        prov.historicalCorruptionAtMigration < 0 ||
        prov.historicalCorruptionAtMigration > 100
      ) {
        return { valid: false, reason: 'invalid_historical_corruption_at_migration' };
      }
      if (prov.historicalCorruptionAtMigration !== raw.corruptionAtTrigger) {
        return { valid: false, reason: 'historical_corruption_mismatch_with_trigger' };
      }
      if (sourceType === '3a3_2_r1_legacy_triad' && prov.historicalCorruptionAtMigration < 95) {
        return { valid: false, reason: 'triad_historical_corruption_below_95' };
      }
      histCorrAtMig = prov.historicalCorruptionAtMigration;
    } else if (sourceType === '3a3_2_r1_legacy_triad') {
      return { valid: false, reason: 'triad_requires_historical_corruption' };
    }

    if (!Array.isArray(prov.preservedOriginMarkers) || prov.preservedOriginMarkers.length === 0) {
      return { valid: false, reason: 'missing_preserved_origin_markers' };
    }
    const markerSet = new Set<Volume12LegacyOriginMarker>();
    for (const m of prov.preservedOriginMarkers) {
      if (typeof m !== 'string' || !VALID_LEGACY_ORIGIN_MARKERS.has(m)) {
        return { valid: false, reason: 'invalid_origin_marker_entry' };
      }
      if (markerSet.has(m as Volume12LegacyOriginMarker)) {
        return { valid: false, reason: 'duplicate_origin_marker' };
      }
      markerSet.add(m as Volume12LegacyOriginMarker);
    }

    if (sourceType !== '3a3_2_r1_legacy_triad') {
      if (
        markerSet.has('flag_v12_ending_corruption') ||
        markerSet.has('endingLocked') ||
        markerSet.has('v12Corruption>=95') ||
        markerSet.has('endingReached') ||
        markerSet.has('legacy_3a3_2_r1_bad_ending')
      ) {
        return { valid: false, reason: 'derived_marker_forbidden_in_fo_provenance' };
      }
      if (sourceType === 'flag_v12_ending_fall_ominous' && !markerSet.has('flag_v12_ending_fall_ominous')) {
        return { valid: false, reason: 'provenance_source_marker_mismatch' };
      }
      if (sourceType === 'ending_reached_fall_ominous' && !markerSet.has('ending_reached_fall_ominous')) {
        return { valid: false, reason: 'provenance_source_marker_mismatch' };
      }
      if (sourceType === 'ending_history_fall_ominous' && !markerSet.has('ending_history_fall_ominous')) {
        return { valid: false, reason: 'provenance_source_marker_mismatch' };
      }
      if (sourceType === 'dual_fall_ominous_markers' && markerSet.size < 2) {
        return { valid: false, reason: 'dual_fo_provenance_requires_at_least_2_markers' };
      }
    } else {
      if (markerSet.size < 3) {
        return { valid: false, reason: 'triad_provenance_requires_at_least_3_markers' };
      }
    }

    if (ctx && ctx.enforceCorroboration !== false && ctx.plotFlags !== undefined) {
      const pf = ctx.plotFlags;
      const rh = Array.isArray(ctx.rawEndingHistory) ? ctx.rawEndingHistory : [];
      const a1 =
        ctx.rawEndingReached === 'corruption_ending' ||
        (sourceType !== '3a3_2_r1_legacy_triad' && ctx.rawEndingReached === 'fall_ominous');
      const a2 = ctx.rawEndingLocked === true;
      const a3 =
        pf.includes('flag_v12_ending_corruption') ||
        (sourceType !== '3a3_2_r1_legacy_triad' && pf.includes('flag_v12_ending_fall_ominous'));
      const a4 =
        rh.includes('corruption_ending') ||
        (sourceType !== '3a3_2_r1_legacy_triad' && rh.includes('fall_ominous'));
      const a5 = matchesLegacyReasonTemplate(ctx.rawBadEndingLockedReason);
      const corroborationCount = Number(a1) + Number(a2) + Number(a3) + Number(a4) + Number(a5);
      if (corroborationCount < 3) {
        return { valid: false, reason: 'insufficient_legacy_corroboration_anchors' };
      }
    }

    normalizedProvenance = {
      sourceType,
      ...(histCorrAtMig !== undefined ? { historicalCorruptionAtMigration: histCorrAtMig } : {}),
      preservedOriginMarkers: Array.from(markerSet),
      migratedAt: prov.migratedAt,
    };
  }

  return {
    valid: true,
    normalizedEvidence: {
      kind: typedKind,
      corruptionAtTrigger: raw.corruptionAtTrigger,
      triggerMapId: raw.triggerMapId as string | null,
      triggeredAt: raw.triggeredAt as number,
      reason: raw.reason as string,
      ...(normalizedProvenance ? { legacyMigrationProvenance: normalizedProvenance } : {}),
    },
  };
}

export function checkStep2BCrossFieldConsistency(params: {
  evidence: Volume12BadEndingEvidence;
  rawEndingReached: unknown;
  rawEndingHistory: unknown;
  rawEndingLocked: unknown;
  rawBadEndingLockedReason: unknown;
  plotFlags: readonly string[];
}): { allowed: boolean; isolationReason?: string } {
  const {
    evidence,
    rawEndingReached,
    rawEndingHistory,
    rawEndingLocked,
    rawBadEndingLockedReason,
    plotFlags,
  } = params;

  // 1.1 Generic top-level enum gate
  if (
    rawEndingReached !== 'corruption_ending' &&
    rawEndingReached !== 'fall_ominous' &&
    rawEndingReached !== 'none'
  ) {
    return {
      allowed: false,
      isolationReason: 'step2b_invalid_or_conflicting_ending_reached',
    };
  }

  // 1.2 R16 P1-01: kind-specific top-level origin consistency gate
  if (
    rawEndingReached === 'fall_ominous' &&
    evidence.kind !== 'legacy_fall_ominous_migrated'
  ) {
    return {
      allowed: false,
      isolationReason: 'step2b_non_legacy_kind_with_fall_ominous_ending_reached',
    };
  }
  if (
    rawEndingReached === 'fall_ominous' &&
    evidence.kind === 'legacy_fall_ominous_migrated' &&
    evidence.legacyMigrationProvenance?.sourceType === '3a3_2_r1_legacy_triad'
  ) {
    return {
      allowed: false,
      isolationReason: 'step2b_triad_kind_with_fall_ominous_ending_reached',
    };
  }

  const hasSealFlag = plotFlags.includes('flag_v12_ending_seal_darkness');
  const hasShatterFlag = plotFlags.includes('flag_v12_ending_shatter_origin');
  const hasCorruptionFlag = plotFlags.includes('flag_v12_ending_corruption');
  const hasFallFlag = plotFlags.includes('flag_v12_ending_fall_ominous');
  const hasDualBadFlags = hasCorruptionFlag && hasFallFlag;

  const historyState: 'absent' | 'empty' | 'populated' =
    rawEndingHistory === undefined
      ? 'absent'
      : Array.isArray(rawEndingHistory) && rawEndingHistory.length === 0
        ? 'empty'
        : 'populated';
  const hist: readonly string[] = Array.isArray(rawEndingHistory) ? rawEndingHistory : [];

  // 1.3 Generic shatter/seal cross-field conflict gate
  if (hasShatterFlag || hist.includes('shatter_origin')) {
    return {
      allowed: false,
      isolationReason: 'step2b_conflicting_shatter_origin_flag_or_history',
    };
  }
  if (hasSealFlag && hasDualBadFlags) {
    return {
      allowed: false,
      isolationReason: 'step2b_seal_flag_with_dual_bad_flags_conflict',
    };
  }

  // Branch I: legacy_fall_ominous_migrated (fall_ominous origin vs 3a3_2_r1_legacy_triad)
  if (
    evidence.kind === 'legacy_fall_ominous_migrated' &&
    evidence.legacyMigrationProvenance?.sourceType !== '3a3_2_r1_legacy_triad'
  ) {
    if (hasSealFlag || hist.includes('seal_darkness')) {
      return {
        allowed: false,
        isolationReason: 'step2b_legacy_fo_seal_darkness_conflict',
      };
    }

    const a1CoreReached =
      rawEndingReached === 'corruption_ending' || rawEndingReached === 'fall_ominous';
    const a2Locked = rawEndingLocked === true;
    const a3BadFlag = hasCorruptionFlag || hasFallFlag;
    const a5Reason = matchesLegacyReasonTemplate(rawBadEndingLockedReason);
    const externalAnchorCount =
      Number(a1CoreReached) + Number(a2Locked) + Number(a3BadFlag) + Number(a5Reason);

    if (historyState === 'populated') {
      if (
        hist.length === 2 &&
        hist[0] === 'fall_ominous' &&
        hist[1] === 'corruption_ending'
      ) {
        return externalAnchorCount >= 3
          ? { allowed: true }
          : {
              allowed: false,
              isolationReason: 'step2b_case_a_insufficient_external_anchors',
            };
      }
      if (
        hist.length === 1 &&
        hist[0] === 'fall_ominous' &&
        a1CoreReached &&
        a2Locked &&
        a3BadFlag
      ) {
        return { allowed: true };
      }
      return {
        allowed: false,
        isolationReason: 'step2b_legacy_fo_history_origin_mismatch',
      };
    }

    if (historyState === 'empty') {
      return a1CoreReached && a2Locked && a3BadFlag
        ? { allowed: true }
        : {
            allowed: false,
            isolationReason: 'step2b_legacy_fo_empty_history_insufficient_anchors',
          };
    }

    return externalAnchorCount >= 3
      ? { allowed: true }
      : {
          allowed: false,
          isolationReason: 'step2b_legacy_fo_missing_history_insufficient_anchors',
        };
  }

  // Branch II: online_corruption_100, legacy_corruption_100_normalized, or 3a3_2_r1_legacy_triad
  if (hist.includes('fall_ominous')) {
    return {
      allowed: false,
      isolationReason: 'step2b_non_legacy_fo_has_fall_ominous_history',
    };
  }
  if (hist.length === 1 && hist[0] === 'seal_darkness') {
    return {
      allowed: false,
      isolationReason: 'step2b_history_only_seal_darkness_without_corruption',
    };
  }

  const isSealThenCorruptionHistory =
    historyState === 'populated' &&
    hist.length === 2 &&
    hist[0] === 'seal_darkness' &&
    hist[1] === 'corruption_ending';

  if (hasSealFlag && !isSealThenCorruptionHistory) {
    return {
      allowed: false,
      isolationReason: 'step2b_seal_flag_without_seal_to_corruption_history',
    };
  }

  return { allowed: true };
}

export type V12AuthoritativeEndingStatus =
  | 'PLAYABLE'
  | 'TERMINAL_LOCKED'
  | 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE';

export interface AuthoritativeV12EndingResolution {
  status: V12AuthoritativeEndingStatus;
  authoritativeEnding: Volume12EndingType;
  endingHistory: Volume12EndingType[];
  endingLocked: boolean;
  isGlobalReadOnly: boolean;
  lockedByBadEnding: boolean;
  badEndingLockedReason: string | null;
  copperCoffinLordPrereqUnlocked: boolean;
  badEndingEvidence: Volume12BadEndingEvidence | null;
  isolationReason: string | null;
  shatterOriginVerified: boolean;
  corruptionVerified: boolean;
  sealDarknessVerified: boolean;
  sanitizedCorruption: number;
  migratedOrNormalized: boolean;
  keepBadFlags?: 'corruption_only';
  stripAllBadFlags?: boolean;
  stripForgedTrueFlags?: boolean;
  stripSealFlag?: boolean;
}

function isStep0HistoryStructureValid(rawEndingHistory: unknown): {
  valid: boolean;
  history: Exclude<Volume12EndingType, 'none'>[];
  reason?: string;
} {
  if (rawEndingHistory === undefined) {
    return { valid: true, history: [] };
  }
  if (!Array.isArray(rawEndingHistory)) {
    return { valid: false, history: [], reason: 'step0_ending_history_not_array' };
  }
  const allowedEntries = new Set(['seal_darkness', 'shatter_origin', 'corruption_ending', 'fall_ominous']);
  const arr: Exclude<Volume12EndingType, 'none'>[] = [];
  for (const item of rawEndingHistory) {
    if (typeof item !== 'string' || !allowedEntries.has(item)) {
      return { valid: false, history: [], reason: 'step0_unknown_or_invalid_history_entry' };
    }
    arr.push(item as Exclude<Volume12EndingType, 'none'>);
  }
  if (arr.length === 0) return { valid: true, history: [] };
  if (arr.length === 1) return { valid: true, history: arr };
  if (arr.length === 2) {
    const [a, b] = arr;
    if (
      (a === 'seal_darkness' && b === 'shatter_origin') ||
      (a === 'seal_darkness' && b === 'corruption_ending') ||
      (a === 'fall_ominous' && b === 'corruption_ending')
    ) {
      return { valid: true, history: arr };
    }
  }
  return { valid: false, history: [], reason: 'step0_illegal_history_sequence_or_duplicates' };
}

function makeConflictResolution(
  sanitizedCorruption: number,
  reason: string,
  _rawEndingReached?: Volume12EndingType,
  rawEndingHistory?: Volume12EndingType[],
  rawBadReason?: unknown,
  rawEvidence?: unknown
): AuthoritativeV12EndingResolution {
  return {
    status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
    authoritativeEnding: 'none',
    endingHistory: rawEndingHistory ?? [],
    endingLocked: true,
    isGlobalReadOnly: true,
    lockedByBadEnding: true,
    badEndingLockedReason:
      typeof rawBadReason === 'string' && rawBadReason.trim()
        ? rawBadReason
        : `坏结局/终局历史存在不可验证或相互冲突证据（${reason}），存档已进入全局只读安全隔离态。`,
    copperCoffinLordPrereqUnlocked: false,
    badEndingEvidence:
      rawEvidence && typeof rawEvidence === 'object' ? (rawEvidence as Volume12BadEndingEvidence) : null,
    isolationReason: reason,
    shatterOriginVerified: false,
    corruptionVerified: false,
    sealDarknessVerified: false,
    sanitizedCorruption,
    migratedOrNormalized: false,
  };
}

export function resolveV12AuthoritativeEndingState(
  rawV12: unknown,
  rawPlotFlags: unknown,
  context: {
    saveId: string;
    now: number;
    currentMapId?: string;
    hasExternalEvidence: boolean;
    stageId: Volume12R29StageId;
    authorityLevel: Volume12AuthorityLevel;
    primordialResearch: Volume12State['primordialResearch'];
    altarFinalBattle: Volume12State['altarFinalBattle'];
    verifiedEvidence: V12VerifiedAuthorityEvidence | null;
    defeatedBosses: readonly string[];
  }
): AuthoritativeV12EndingResolution {
  const src = rawV12 && typeof rawV12 === 'object' ? (rawV12 as Record<string, unknown>) : {};
  const corrInfo = inspectRawV12Corruption(src.v12Corruption);
  const sanitizedCorr = corrInfo.value;
  const plotFlags = Array.isArray(rawPlotFlags)
    ? rawPlotFlags.filter((x): x is string => typeof x === 'string')
    : [];

  if (!isValidNowTimestamp(context.now)) {
    return makeConflictResolution(sanitizedCorr, 'invalid_now_timestamp');
  }

  if (!context.hasExternalEvidence || !context.verifiedEvidence) {
    return {
      status: 'PLAYABLE',
      authoritativeEnding: 'none',
      endingHistory: [],
      endingLocked: false,
      isGlobalReadOnly: false,
      lockedByBadEnding: false,
      badEndingLockedReason: null,
      copperCoffinLordPrereqUnlocked: false,
      badEndingEvidence: null,
      isolationReason: null,
      shatterOriginVerified: false,
      corruptionVerified: false,
      sealDarknessVerified: false,
      sanitizedCorruption: sanitizedCorr,
      migratedOrNormalized: false,
      stripAllBadFlags: true,
      stripForgedTrueFlags: true,
      stripSealFlag: true,
    };
  }

  const rawEndingReached = src.endingReached;
  if (
    rawEndingReached !== undefined &&
    rawEndingReached !== null &&
    (typeof rawEndingReached !== 'string' || !VALID_V12_ENDINGS.has(rawEndingReached))
  ) {
    return makeConflictResolution(
      sanitizedCorr,
      'step0_malformed_ending_reached',
      'none',
      [],
      src.badEndingLockedReason,
      src.badEndingEvidence
    );
  }
  const typedRawReached: Volume12EndingType =
    typeof rawEndingReached === 'string' && VALID_V12_ENDINGS.has(rawEndingReached)
      ? (rawEndingReached as Volume12EndingType)
      : 'none';

  const histCheck = isStep0HistoryStructureValid(src.endingHistory);
  if (!histCheck.valid) {
    return makeConflictResolution(
      sanitizedCorr,
      histCheck.reason ?? 'step0_invalid_ending_history',
      typedRawReached,
      [],
      src.badEndingLockedReason,
      src.badEndingEvidence
    );
  }
  const hist = histCheck.history;
  const hasAnyBadEvidence = src.badEndingEvidence !== undefined && src.badEndingEvidence !== null;

  const hasCorruptionFlag = plotFlags.includes('flag_v12_ending_corruption');
  const hasFallFlag = plotFlags.includes('flag_v12_ending_fall_ominous');
  const hasDualBadFlags = hasCorruptionFlag && hasFallFlag;
  const hasShatterFlag = plotFlags.includes('flag_v12_ending_shatter_origin');
  const hasSealFlag = plotFlags.includes('flag_v12_ending_seal_darkness');

  const shatterWorldComplete = isV12ShatterOriginWorldEvidenceComplete({
    stageId: context.stageId,
    authorityLevel: context.authorityLevel,
    primordialResearch: context.primordialResearch,
    altarFinalBattle: context.altarFinalBattle,
    verifiedEvidence: context.verifiedEvidence,
    plotFlags,
    defeatedBosses: context.defeatedBosses,
  });
  const P1_World = hasShatterFlag && shatterWorldComplete;

  const hasBadHistory = hist.includes('corruption_ending') || hist.includes('fall_ominous');
  const hasBadCoreReached = typedRawReached === 'corruption_ending' || typedRawReached === 'fall_ominous';
  const isNoneVsSealHistory =
    typedRawReached === 'none' && hist.length === 1 && hist[0] === 'seal_darkness';
  const isSealVsShatterHistoryOnly =
    typedRawReached === 'seal_darkness' && hist.length === 1 && hist[0] === 'shatter_origin';

  if (P1_World) {
    if (hasAnyBadEvidence) {
      return makeConflictResolution(
        sanitizedCorr,
        'step1a_p1_world_with_bad_ending_evidence',
        typedRawReached,
        hist,
        src.badEndingLockedReason,
        src.badEndingEvidence
      );
    }
    if (hasBadHistory) {
      return makeConflictResolution(
        sanitizedCorr,
        'step1b_p1_world_with_bad_ending_history',
        typedRawReached,
        hist,
        src.badEndingLockedReason
      );
    }
    if (hasBadCoreReached) {
      return makeConflictResolution(
        sanitizedCorr,
        'step1c_p1_world_with_bad_ending_reached',
        typedRawReached,
        hist,
        src.badEndingLockedReason
      );
    }
    if (hasDualBadFlags) {
      return makeConflictResolution(
        sanitizedCorr,
        'step1d_dual_bad_flags_with_p1_world',
        typedRawReached,
        hist,
        src.badEndingLockedReason
      );
    }
    if (isNoneVsSealHistory || isSealVsShatterHistoryOnly) {
      return makeConflictResolution(
        sanitizedCorr,
        'step1e_p1_world_seal_shatter_history_contradiction',
        typedRawReached,
        hist,
        src.badEndingLockedReason
      );
    }

    const hadSealBefore = hasSealFlag || hist.includes('seal_darkness');
    return {
      status: 'PLAYABLE',
      authoritativeEnding: 'shatter_origin',
      endingHistory: hadSealBefore ? ['seal_darkness', 'shatter_origin'] : ['shatter_origin'],
      endingLocked: true,
      isGlobalReadOnly: false,
      lockedByBadEnding: false,
      badEndingLockedReason: null,
      copperCoffinLordPrereqUnlocked: true,
      badEndingEvidence: null,
      isolationReason: null,
      shatterOriginVerified: true,
      corruptionVerified: false,
      sealDarknessVerified: hasSealFlag,
      sanitizedCorruption: sanitizedCorr,
      migratedOrNormalized: false,
      stripAllBadFlags: true,
    };
  }

  if (hasAnyBadEvidence) {
    const step2ARes = validateV12BadEndingEvidence(src.badEndingEvidence, context.saveId, context.now, {
      enteredAt: src.enteredAt,
      plotFlags,
      rawEndingReached: typedRawReached,
      rawEndingLocked: src.endingLocked,
      rawEndingHistory: src.endingHistory,
      rawBadEndingLockedReason: src.badEndingLockedReason,
    });
    if (!step2ARes.valid || !step2ARes.normalizedEvidence) {
      return makeConflictResolution(
        sanitizedCorr,
        `step2a_${step2ARes.reason ?? 'invalid_evidence'}`,
        typedRawReached,
        hist,
        src.badEndingLockedReason,
        src.badEndingEvidence
      );
    }

    const ev = step2ARes.normalizedEvidence;
    const step2BRes = checkStep2BCrossFieldConsistency({
      evidence: ev,
      rawEndingReached: typedRawReached,
      rawEndingHistory: src.endingHistory,
      rawEndingLocked: src.endingLocked,
      rawBadEndingLockedReason: src.badEndingLockedReason,
      plotFlags,
    });
    if (!step2BRes.allowed) {
      return makeConflictResolution(
        sanitizedCorr,
        step2BRes.isolationReason ?? 'step2b_cross_field_conflict',
        typedRawReached,
        hist,
        src.badEndingLockedReason,
        ev
      );
    }

    let finalHistory: Volume12EndingType[];
    if (
      ev.kind === 'legacy_fall_ominous_migrated' &&
      ev.legacyMigrationProvenance?.sourceType !== '3a3_2_r1_legacy_triad'
    ) {
      finalHistory = ['fall_ominous', 'corruption_ending'];
    } else if (hist.includes('seal_darkness') || hasSealFlag) {
      finalHistory = ['seal_darkness', 'corruption_ending'];
    } else {
      finalHistory = ['corruption_ending'];
    }

    const finalCorruption =
      ev.kind === 'online_corruption_100' || ev.kind === 'legacy_corruption_100_normalized'
        ? 100
        : Math.max(sanitizedCorr, ev.corruptionAtTrigger);

    return {
      status: 'TERMINAL_LOCKED',
      authoritativeEnding: 'corruption_ending',
      endingHistory: finalHistory,
      endingLocked: true,
      isGlobalReadOnly: true,
      lockedByBadEnding: true,
      badEndingLockedReason: ev.reason,
      copperCoffinLordPrereqUnlocked: false,
      badEndingEvidence: ev,
      isolationReason: null,
      shatterOriginVerified: false,
      corruptionVerified: true,
      sealDarknessVerified: false,
      sanitizedCorruption: finalCorruption,
      migratedOrNormalized: false,
      keepBadFlags: 'corruption_only',
      stripForgedTrueFlags: true,
    };
  }

  const enteredAtValid = isValidNowTimestamp(src.enteredAt);
  const enteredAtNum = enteredAtValid ? (src.enteredAt as number) : 0;

  const m1ReachedFo = typedRawReached === 'fall_ominous';
  const m2FlagFo = hasFallFlag;
  const m3HistFo = hist.includes('fall_ominous');
  const hasAnyFoOrigin = m1ReachedFo || m2FlagFo || m3HistFo;

  if (
    enteredAtValid &&
    corrInfo.rawWasFinite &&
    sanitizedCorr >= 100 &&
    !hasShatterFlag &&
    typedRawReached !== 'shatter_origin' &&
    !hist.includes('shatter_origin') &&
    !hasDualBadFlags &&
    !hasAnyFoOrigin
  ) {
    const hadSealBefore = hasSealFlag || hist.includes('seal_darkness');
    const triggerMap =
      typeof context.currentMapId === 'string' && isV12Map(context.currentMapId)
        ? context.currentMapId
        : null;
    const normReason =
      '历史存档第十二卷侵蚀值已达到 100（缺少坏结局标记），已自动归一化锁定为不可逆侵蚀坏结局。';
    const normEv: Volume12BadEndingEvidence = {
      kind: 'legacy_corruption_100_normalized',
      corruptionAtTrigger: 100,
      triggerMapId: triggerMap,
      triggeredAt: context.now,
      reason: normReason,
    };
    return {
      status: 'TERMINAL_LOCKED',
      authoritativeEnding: 'corruption_ending',
      endingHistory: hadSealBefore ? ['seal_darkness', 'corruption_ending'] : ['corruption_ending'],
      endingLocked: true,
      isGlobalReadOnly: true,
      lockedByBadEnding: true,
      badEndingLockedReason: normReason,
      copperCoffinLordPrereqUnlocked: false,
      badEndingEvidence: normEv,
      isolationReason: null,
      shatterOriginVerified: false,
      corruptionVerified: true,
      sealDarknessVerified: false,
      sanitizedCorruption: 100,
      migratedOrNormalized: true,
      keepBadFlags: 'corruption_only',
      stripForgedTrueFlags: true,
    };
  }

  if (hasAnyFoOrigin) {
    const has4AConflict =
      !enteredAtValid ||
      hasShatterFlag ||
      hasSealFlag ||
      hasCorruptionFlag ||
      typedRawReached === 'shatter_origin' ||
      typedRawReached === 'seal_darkness' ||
      hist.includes('shatter_origin') ||
      hist.includes('seal_darkness') ||
      hist.includes('corruption_ending');

    const foSourceCount = Number(m1ReachedFo) + Number(m2FlagFo) + Number(m3HistFo);
    const foValidPair = !has4AConflict && foSourceCount >= 2;

    if (foValidPair) {
      const originMarkers: Volume12LegacyOriginMarker[] = [];
      if (m2FlagFo) originMarkers.push('flag_v12_ending_fall_ominous');
      if (m1ReachedFo) originMarkers.push('ending_reached_fall_ominous');
      if (m3HistFo) originMarkers.push('ending_history_fall_ominous');
      const sourceType: Volume12LegacyFallOminousSource = 'dual_fall_ominous_markers';
      const triggerMap =
        typeof context.currentMapId === 'string' && isV12Map(context.currentMapId)
          ? context.currentMapId
          : null;
      const foReason = '由旧版 fall_ominous 坏结局存档迁移为不可逆侵蚀坏结局。';
      const foEv: Volume12BadEndingEvidence = {
        kind: 'legacy_fall_ominous_migrated',
        corruptionAtTrigger: sanitizedCorr,
        triggerMapId: triggerMap,
        triggeredAt: context.now,
        reason: foReason,
        legacyMigrationProvenance: {
          sourceType,
          ...(corrInfo.rawWasFinite ? { historicalCorruptionAtMigration: sanitizedCorr } : {}),
          preservedOriginMarkers: originMarkers,
          migratedAt: context.now,
        },
      };
      return {
        status: 'TERMINAL_LOCKED',
        authoritativeEnding: 'corruption_ending',
        endingHistory: ['fall_ominous', 'corruption_ending'],
        endingLocked: true,
        isGlobalReadOnly: true,
        lockedByBadEnding: true,
        badEndingLockedReason: foReason,
        copperCoffinLordPrereqUnlocked: false,
        badEndingEvidence: foEv,
        isolationReason: null,
        shatterOriginVerified: false,
        corruptionVerified: true,
        sealDarknessVerified: false,
        sanitizedCorruption: sanitizedCorr,
        migratedOrNormalized: true,
        keepBadFlags: 'corruption_only',
        stripForgedTrueFlags: true,
      };
    }

    if (!has4AConflict && m2FlagFo && !m1ReachedFo && !m3HistFo && src.endingLocked !== true) {
      // Fall through to Step 6B isolated single flag strip
    } else {
      return makeConflictResolution(
        sanitizedCorr,
        'step4a_unverified_or_conflicting_fall_ominous',
        typedRawReached,
        hist,
        src.badEndingLockedReason
      );
    }
  }

  const aCorrHigh = corrInfo.rawWasFinite && sanitizedCorr >= 95;
  const bLocked = src.endingLocked === true;
  const cReachedCorr = typedRawReached === 'corruption_ending';
  const dCorrFlag = hasCorruptionFlag;
  const lastSettledAt = src.v12CorruptionLastSettledAt;
  const h2Watermark =
    enteredAtValid &&
    isValidNowTimestamp(lastSettledAt) &&
    lastSettledAt >= enteredAtNum;
  const hasSealThenCorrHist =
    hist.length === 2 && hist[0] === 'seal_darkness' && hist[1] === 'corruption_ending';
  const hasCorrHist = hist.includes('corruption_ending');
  const rawReachedStr = typedRawReached as string;
  const h3NoConflict =
    !hasShatterFlag &&
    !hasFallFlag &&
    rawReachedStr !== 'shatter_origin' &&
    rawReachedStr !== 'seal_darkness' &&
    rawReachedStr !== 'fall_ominous' &&
    !hist.includes('shatter_origin') &&
    !hist.includes('fall_ominous') &&
    (!hasSealFlag || hasSealThenCorrHist) &&
    (!hist.includes('seal_darkness') || hasSealThenCorrHist);
  const hasReasonTemplate = matchesLegacyReasonTemplate(src.badEndingLockedReason);
  const hasIndependentHistOrReason = hasCorrHist || hasReasonTemplate;

  const bcdCount = Number(bLocked) + Number(cReachedCorr) + Number(dCorrFlag);
  if (aCorrHigh && bcdCount >= 2 && h2Watermark && h3NoConflict && hasIndependentHistOrReason) {
    const markers: Volume12LegacyOriginMarker[] = ['v12Corruption>=95'];
    if (bLocked) markers.push('endingLocked');
    if (cReachedCorr) markers.push('endingReached');
    if (dCorrFlag) markers.push('flag_v12_ending_corruption');
    if (hasReasonTemplate) markers.push('legacy_3a3_2_r1_bad_ending');
    const triggerMap =
      typeof context.currentMapId === 'string' && isV12Map(context.currentMapId)
        ? context.currentMapId
        : null;
    const triadReason =
      typeof src.badEndingLockedReason === 'string' &&
      matchesLegacyReasonTemplate(src.badEndingLockedReason)
        ? src.badEndingLockedReason
        : '在第七篇黑暗祭坛承受高浓度原初侵蚀同化（3A3-2-R1 历史坏结局迁移锁定）。';
    const triadEv: Volume12BadEndingEvidence = {
      kind: 'legacy_fall_ominous_migrated',
      corruptionAtTrigger: sanitizedCorr,
      triggerMapId: triggerMap,
      triggeredAt: context.now,
      reason: triadReason,
      legacyMigrationProvenance: {
        sourceType: '3a3_2_r1_legacy_triad',
        historicalCorruptionAtMigration: sanitizedCorr,
        preservedOriginMarkers: markers,
        migratedAt: context.now,
      },
    };
    return {
      status: 'TERMINAL_LOCKED',
      authoritativeEnding: 'corruption_ending',
      endingHistory: hasSealThenCorrHist ? ['seal_darkness', 'corruption_ending'] : ['corruption_ending'],
      endingLocked: true,
      isGlobalReadOnly: true,
      lockedByBadEnding: true,
      badEndingLockedReason: triadReason,
      copperCoffinLordPrereqUnlocked: false,
      badEndingEvidence: triadEv,
      isolationReason: null,
      shatterOriginVerified: false,
      corruptionVerified: true,
      sealDarknessVerified: false,
      sanitizedCorruption: sanitizedCorr,
      migratedOrNormalized: true,
      keepBadFlags: 'corruption_only',
      stripForgedTrueFlags: true,
    };
  }

  if (!aCorrHigh && (bLocked || cReachedCorr || hasCorrHist)) {
    return makeConflictResolution(
      sanitizedCorr,
      'step4b_damaged_historical_corruption_cannot_fabricate_95',
      typedRawReached,
      hist,
      src.badEndingLockedReason
    );
  }

  if (src.endingLocked === true || hasBadCoreReached || hasBadHistory) {
    return makeConflictResolution(
      sanitizedCorr,
      'step5a_unverified_bad_ending_core_or_lock',
      typedRawReached,
      hist,
      src.badEndingLockedReason
    );
  }

  if (
    (typedRawReached === 'shatter_origin' &&
      (hasSealFlag || hasCorruptionFlag || hasFallFlag || hist.length > 0)) ||
    hist.includes('shatter_origin') ||
    (hasShatterFlag &&
      (hasSealFlag || hasCorruptionFlag || hasFallFlag || typedRawReached !== 'none'))
  ) {
    return makeConflictResolution(
      sanitizedCorr,
      'step5b_unauthenticated_shatter_origin_conflict',
      typedRawReached,
      hist,
      src.badEndingLockedReason
    );
  }

  if (hasDualBadFlags) {
    return makeConflictResolution(
      sanitizedCorr,
      'step5c_dual_bad_flags_conflict',
      typedRawReached,
      hist,
      src.badEndingLockedReason
    );
  }

  if (hist.includes('seal_darkness') && typedRawReached !== 'seal_darkness') {
    return makeConflictResolution(
      sanitizedCorr,
      'step5c_seal_history_without_seal_ending_reached',
      typedRawReached,
      hist,
      src.badEndingLockedReason
    );
  }

  if (
    typedRawReached === 'seal_darkness' &&
    ((hist.length === 0 && !hasSealFlag) || hasCorruptionFlag || hasFallFlag || hasShatterFlag)
  ) {
    return makeConflictResolution(
      sanitizedCorr,
      'step5c_conflicting_seal_darkness_state',
      typedRawReached,
      hist,
      src.badEndingLockedReason
    );
  }

  const totalFlagsCount =
    Number(hasSealFlag) + Number(hasShatterFlag) + Number(hasCorruptionFlag) + Number(hasFallFlag);
  if (typedRawReached === 'none' && totalFlagsCount >= 2) {
    return makeConflictResolution(
      sanitizedCorr,
      'step5c_multiple_conflicting_flags_on_none',
      typedRawReached,
      hist,
      src.badEndingLockedReason
    );
  }

  if (typedRawReached === 'shatter_origin' && hist.length === 0 && !hasSealFlag && !hasCorruptionFlag && !hasFallFlag) {
    return {
      status: 'PLAYABLE',
      authoritativeEnding: 'none',
      endingHistory: [],
      endingLocked: false,
      isGlobalReadOnly: false,
      lockedByBadEnding: false,
      badEndingLockedReason: null,
      copperCoffinLordPrereqUnlocked: false,
      badEndingEvidence: null,
      isolationReason: null,
      shatterOriginVerified: false,
      corruptionVerified: false,
      sealDarknessVerified: false,
      sanitizedCorruption: sanitizedCorr,
      migratedOrNormalized: false,
      stripForgedTrueFlags: true,
    };
  }

  if (typedRawReached === 'none' && totalFlagsCount === 1 && hist.length === 0) {
    return {
      status: 'PLAYABLE',
      authoritativeEnding: 'none',
      endingHistory: [],
      endingLocked: false,
      isGlobalReadOnly: false,
      lockedByBadEnding: false,
      badEndingLockedReason: null,
      copperCoffinLordPrereqUnlocked: false,
      badEndingEvidence: null,
      isolationReason: null,
      shatterOriginVerified: false,
      corruptionVerified: false,
      sealDarknessVerified: false,
      sanitizedCorruption: sanitizedCorr,
      migratedOrNormalized: false,
      stripAllBadFlags: true,
      stripForgedTrueFlags: true,
      stripSealFlag: true,
    };
  }

  if (typedRawReached === 'seal_darkness' && (hasSealFlag || hist.includes('seal_darkness'))) {
    return {
      status: 'PLAYABLE',
      authoritativeEnding: 'seal_darkness',
      endingHistory: ['seal_darkness'],
      endingLocked: false,
      isGlobalReadOnly: false,
      lockedByBadEnding: false,
      badEndingLockedReason: null,
      copperCoffinLordPrereqUnlocked: false,
      badEndingEvidence: null,
      isolationReason: null,
      shatterOriginVerified: false,
      corruptionVerified: false,
      sealDarknessVerified: true,
      sanitizedCorruption: sanitizedCorr,
      migratedOrNormalized: false,
    };
  }

  return {
    status: 'PLAYABLE',
    authoritativeEnding: 'none',
    endingHistory: [],
    endingLocked: false,
    isGlobalReadOnly: false,
    lockedByBadEnding: false,
    badEndingLockedReason: null,
    copperCoffinLordPrereqUnlocked: false,
    badEndingEvidence: null,
    isolationReason: null,
    shatterOriginVerified: false,
    corruptionVerified: false,
    sealDarknessVerified: false,
    sanitizedCorruption: sanitizedCorr,
    migratedOrNormalized: false,
  };
}

function applyAuthoritativeResolutionToState(
  state: GameState,
  res: AuthoritativeV12EndingResolution
): void {
  const v12 = state.volume12;
  if (!v12) return;
  v12.v12Corruption = res.sanitizedCorruption;
  if (res.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
    v12.endingReached = res.authoritativeEnding;
    v12.endingHistory = [...res.endingHistory];
    v12.endingLocked = true;
    v12.copperCoffinLordPrereqUnlocked = false;
    v12.badEndingLockedReason = res.badEndingLockedReason;
    v12.authorityConflictReason = res.isolationReason;
    v12.altarFinalBattle.active = false;
    if (state.lore && Array.isArray(state.lore.plotFlags)) {
      state.lore.plotFlags = state.lore.plotFlags.filter(
        (flag) =>
          flag !== 'flag_v12_ending_shatter_origin' &&
          flag !== 'flag_v12_copper_coffin_lord_prereq'
      );
    }
    if (state.activity.type !== 'idle') {
      state.activity = { type: 'idle' };
      state.combat.activeMonsterId = null;
      state.combat.bossPhaseState = undefined;
    }
    return;
  }

  v12.authorityConflictReason = null;
  v12.endingReached = res.authoritativeEnding;
  v12.endingHistory = [...res.endingHistory];
  v12.endingLocked = res.endingLocked;
  v12.badEndingLockedReason = res.badEndingLockedReason;
  v12.badEndingEvidence = res.badEndingEvidence ? { ...res.badEndingEvidence } : null;
  v12.copperCoffinLordPrereqUnlocked = res.copperCoffinLordPrereqUnlocked;

  if (res.isGlobalReadOnly) {
    v12.altarFinalBattle.active = false;
    if (state.activity.type !== 'idle') {
      state.activity = { type: 'idle' };
      state.combat.activeMonsterId = null;
      state.combat.bossPhaseState = undefined;
    }
  }

  if (state.lore && Array.isArray(state.lore.plotFlags)) {
    if (res.shatterOriginVerified) {
      grantPlotFlag(state, 'flag_v12_ending_shatter_origin');
      grantPlotFlag(state, 'flag_v12_copper_coffin_lord_prereq');
      state.lore.plotFlags = state.lore.plotFlags.filter(
        (fl) => fl !== 'flag_v12_ending_corruption' && fl !== 'flag_v12_ending_fall_ominous'
      );
    } else {
      state.lore.plotFlags = state.lore.plotFlags.filter(
        (fl) =>
          fl !== 'flag_v12_ending_shatter_origin' &&
          fl !== 'flag_v12_copper_coffin_lord_prereq'
      );
      if (res.corruptionVerified || res.keepBadFlags === 'corruption_only') {
        if (!state.lore.plotFlags.includes('flag_v12_ending_corruption')) {
          grantPlotFlag(state, 'flag_v12_ending_corruption');
        }
        state.lore.plotFlags = state.lore.plotFlags.filter(
          (fl) => fl !== 'flag_v12_ending_fall_ominous'
        );
      } else if (res.stripAllBadFlags) {
        state.lore.plotFlags = state.lore.plotFlags.filter(
          (fl) =>
            fl !== 'flag_v12_ending_corruption' && fl !== 'flag_v12_ending_fall_ominous'
        );
      }
      if (res.stripSealFlag) {
        state.lore.plotFlags = state.lore.plotFlags.filter(
          (fl) => fl !== 'flag_v12_ending_seal_darkness'
        );
      }
      if (res.sealDarknessVerified && !state.lore.plotFlags.includes('flag_v12_ending_seal_darkness')) {
        grantPlotFlag(state, 'flag_v12_ending_seal_darkness');
      }
    }
  }
}

export interface Volume12AuthorityNormalizationResult {
  lockedByBadEnding: boolean;
  isGlobalReadOnly: boolean;
  status: V12AuthoritativeEndingStatus;
  authoritativeEnding: Volume12EndingType;
  isolationReason: string | null;
  resolution: AuthoritativeV12EndingResolution;
}

export function ensureV12BadEndingAuthorityNormalized(
  state: GameState,
  now: number
): Volume12AuthorityNormalizationResult {
  if (!isValidNowTimestamp(now)) {
    const corr = sanitizeV12CorruptionValue(state.volume12?.v12Corruption);
    const conflictRes = makeConflictResolution(
      corr,
      'invalid_now_timestamp',
      normalizeV12EndingType(state.volume12?.endingReached),
      state.volume12?.endingHistory ?? [],
      state.volume12?.badEndingLockedReason,
      state.volume12?.badEndingEvidence
    );
    return {
      lockedByBadEnding: true,
      isGlobalReadOnly: true,
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      authoritativeEnding: conflictRes.authoritativeEnding,
      isolationReason: 'invalid_now_timestamp',
      resolution: conflictRes,
    };
  }

  const rawV12 = state.volume12;
  const modBucket = !rawV12 ? state.modSaves?.perfect_zhetian : undefined;
  const bucketV12 = modBucket?.volume12;
  const rawFlags = state.lore?.plotFlags ?? [];
  const hasAnyConflictSuspect =
    !rawV12 &&
    (rawFlags.includes('flag_v12_ending_corruption') ||
      rawFlags.includes('flag_v12_ending_fall_ominous'));

  if (!rawV12 && !bucketV12 && !hasAnyConflictSuspect) {
    const playableRes: AuthoritativeV12EndingResolution = {
      status: 'PLAYABLE',
      authoritativeEnding: 'none',
      endingHistory: [],
      endingLocked: false,
      isGlobalReadOnly: false,
      lockedByBadEnding: false,
      badEndingLockedReason: null,
      copperCoffinLordPrereqUnlocked: false,
      badEndingEvidence: null,
      isolationReason: null,
      shatterOriginVerified: false,
      corruptionVerified: false,
      sealDarknessVerified: false,
      sanitizedCorruption: 0,
      migratedOrNormalized: false,
    };
    return {
      lockedByBadEnding: false,
      isGlobalReadOnly: false,
      status: 'PLAYABLE',
      authoritativeEnding: 'none',
      isolationReason: null,
      resolution: playableRes,
    };
  }

  const evalState: GameState =
    !rawV12 && bucketV12 && modBucket
      ? {
          ...state,
          settings: {
            ...state.settings,
            enabledMods: {
              ...(state.settings?.enabledMods ?? { perfect_zhetian: true }),
              perfect_zhetian: true,
            },
          },
          lore: modBucket.lore ?? state.lore,
          exploration: modBucket.exploration ?? state.exploration,
          codex: state.codex
            ? {
                ...state.codex,
                items: Array.from(
                  new Set([...(state.codex.items ?? []), ...(modBucket.modCodexItems ?? [])])
                ),
              }
            : state.codex,
          quests: modBucket.modQuests ? { ...(state.quests ?? {}), ...modBucket.modQuests } : state.quests,
          v12ResearchTransactions: modBucket.v12ResearchTransactions ?? state.v12ResearchTransactions,
          v12AncestorVictoryEvents: modBucket.v12AncestorVictoryEvents ?? state.v12AncestorVictoryEvents,
          volume12: bucketV12,
        }
      : state;
  const effectiveRawV12 = rawV12 ?? bucketV12;
  const effectiveFlags = !rawV12 && bucketV12 ? (evalState.lore?.plotFlags ?? []) : rawFlags;

  const evInput = extractV12AuthorityEvidenceFromState(evalState);
  const sanitizedEndgame = sanitizeV12AltarAndAncestors(
    effectiveRawV12?.altarFinalBattle,
    effectiveRawV12?.ancestorsTracker,
    {
      plotFlags: evInput.plotFlags,
      defeatedBosses: evInput.defeatedBosses,
      codexMonsterKills: evInput.codexMonsterKills,
      ancestorVictoryEvents: evInput.ancestorVictoryEvents,
      hasExplicitAncestorVictoryEvents: evInput.hasExplicitAncestorVictoryEvents,
      ancestorRevivalEvents: effectiveRawV12?.v12AncestorRevivalEvents,
      hasExplicitAncestorRevivalEvents: Array.isArray(effectiveRawV12?.v12AncestorRevivalEvents),
    }
  );
  evInput.altarOriginShattered = sanitizedEndgame.altarOriginShattered;
  evInput.ancestorsTracker = sanitizedEndgame.ancestorsTracker;
  evInput.ancestorVictoryEvents = sanitizedEndgame.verifiedAncestorVictoryEvents;
  const verifiedEv = resolveVerifiedV12AuthorityEvidence(evInput);
  const stageDef = getCanonicalV12R29StageInfo(evalState);
  const authReconcile = reconcileV12AuthorityLevelFromContext(
    effectiveRawV12?.authorityLevel,
    evInput,
    true
  );

  const resolution = resolveV12AuthoritativeEndingState(effectiveRawV12 ?? {}, effectiveFlags, {
    saveId: typeof state.saveId === 'string' && state.saveId.trim() ? state.saveId : 'unknown_save',
    now,
    currentMapId: state.currentMapId,
    hasExternalEvidence: true,
    stageId: stageDef.id,
    authorityLevel: authReconcile.level,
    primordialResearch: effectiveRawV12?.primordialResearch ?? createDefaultVolume12State().primordialResearch,
    altarFinalBattle: sanitizedEndgame.altarFinalBattle,
    verifiedEvidence: verifiedEv,
    defeatedBosses: evInput.defeatedBosses,
  });

  if (rawV12) {
    applyAuthoritativeResolutionToState(state, resolution);
  } else if (
    !bucketV12 &&
    resolution.stripAllBadFlags &&
    state.lore &&
    Array.isArray(state.lore.plotFlags)
  ) {
    state.lore.plotFlags = state.lore.plotFlags.filter(
      (fl) => fl !== 'flag_v12_ending_corruption' && fl !== 'flag_v12_ending_fall_ominous'
    );
  }

  return {
    lockedByBadEnding: resolution.lockedByBadEnding,
    isGlobalReadOnly: resolution.isGlobalReadOnly,
    status: resolution.status,
    authoritativeEnding: resolution.authoritativeEnding,
    isolationReason: resolution.isolationReason,
    resolution,
  };
}

export function checkGlobalSaveWriteAccess(
  state: GameState,
  now: number,
  operationLabel?: string
): {
  allowed: boolean;
  lockedByBadEnding: boolean;
  status: V12AuthoritativeEndingStatus;
  reason?: string;
} {
  if (!isValidNowTimestamp(now)) {
    return {
      allowed: false,
      lockedByBadEnding: true,
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      reason: '系统时钟参数非法，已拒绝状态修改。',
    };
  }
  const auth = ensureV12BadEndingAuthorityNormalized(state, now);
  if (auth.isGlobalReadOnly) {
    const labelStr = operationLabel ? `【${operationLabel}】` : '';
    const prefix =
      auth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
        ? '存档终局证据存在冲突或不可验证，已进入全局只读安全隔离态'
        : '当前存档已永久锁入【侵蚀堕化（corruption_ending）】全局只读终局态';
    return {
      allowed: false,
      lockedByBadEnding: true,
      status: auth.status,
      reason: `${prefix}，禁止执行${labelStr}或继续推进游戏进度；仅允许查看、导出快照、切换其他槽位或创建独立新档。`,
    };
  }
  return {
    allowed: true,
    lockedByBadEnding: false,
    status: auth.status,
  };
}

export function checkGlobalStateMutationAllowed(
  state: GameState,
  operationLabel?: string,
  explicitNow?: number
) {
  const effectiveNow =
    explicitNow !== undefined ? explicitNow : getDeterministicStateNow(state);
  return checkGlobalSaveWriteAccess(state, effectiveNow, operationLabel);
}

function commitV12OnlineCorruption100Lock(
  state: GameState,
  proof: {
    settledEndCorruption: number;
    mapId: string;
    isOffline: boolean;
    now: number;
  }
): {
  ok: boolean;
  ending: Volume12EndingType;
  message: string;
} {
  if (!isValidNowTimestamp(proof.now)) {
    return { ok: false, ending: 'none', message: '系统时间参数非法，无法锁定终局。' };
  }
  if (proof.isOffline) {
    return {
      ok: false,
      ending: normalizeV12EndingType(state.volume12?.endingReached),
      message: '离线结算路径严禁生成在线侵蚀 100 坏结局证据或锁定存档。',
    };
  }
  if (
    typeof proof.settledEndCorruption !== 'number' ||
    !Number.isFinite(proof.settledEndCorruption) ||
    proof.settledEndCorruption < V12_CORRUPTION_BAD_ENDING_THRESHOLD
  ) {
    return {
      ok: false,
      ending: normalizeV12EndingType(state.volume12?.endingReached),
      message: '本次在线侵蚀结算未达到 100，禁止触发在线侵蚀坏结局。',
    };
  }
  if (
    typeof proof.mapId !== 'string' ||
    !isV12Map(proof.mapId) ||
    state.currentMapId !== proof.mapId
  ) {
    return {
      ok: false,
      ending: normalizeV12EndingType(state.volume12?.endingReached),
      message: '真实当前地图与结算触发地图不一致，禁止生成在线侵蚀坏结局证据。',
    };
  }
  const mapDef = VOLUME12_MAPS[proof.mapId];
  if (!mapDef) {
    return {
      ok: false,
      ending: normalizeV12EndingType(state.volume12?.endingReached),
      message: '触发地图不属于第十二卷有效地图，禁止生成在线坏结局证据。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !isValidNowTimestamp(state.volume12?.enteredAt)) {
    return {
      ok: false,
      ending: normalizeV12EndingType(state.volume12?.endingReached),
      message: '第十二卷未开启或缺少合法入卷时间戳，禁止生成在线坏结局证据。',
    };
  }

  const norm = ensureV12BadEndingAuthorityNormalized(state, proof.now);
  if (norm.isGlobalReadOnly) {
    return {
      ok: false,
      ending: norm.authoritativeEnding,
      message: '当前存档已处于全局只读终局态，不可重复触发或改写。',
    };
  }
  if (norm.authoritativeEnding === 'shatter_origin') {
    return {
      ok: false,
      ending: 'shatter_origin',
      message: '已达成不可逆真结局【永久破源】，禁止被侵蚀坏结局覆盖。',
    };
  }

  const evidence: Volume12BadEndingEvidence = {
    kind: 'online_corruption_100',
    corruptionAtTrigger: 100,
    triggerMapId: proof.mapId,
    triggeredAt: proof.now,
    reason: `在第十二卷【${mapDef.name}】在线侵蚀达到 ${V12_CORRUPTION_BAD_ENDING_THRESHOLD}，触发不可逆侵蚀坏结局。`,
  };
  const check = validateV12BadEndingEvidence(
    evidence,
    typeof state.saveId === 'string' && state.saveId.trim() ? state.saveId : 'unknown_save',
    proof.now,
    { enteredAt: state.volume12?.enteredAt }
  );
  if (!check.valid || !check.normalizedEvidence) {
    return {
      ok: false,
      ending: norm.authoritativeEnding,
      message: `坏结局证据未通过运行时验证：${check.reason ?? 'unknown'}`,
    };
  }

  const v12 = ensureVolume12State(state);
  const validEv = check.normalizedEvidence;
  const prevHistory = (v12.endingHistory ?? []).filter(
    (e): e is Exclude<Volume12EndingType, 'none'> => e !== 'none'
  );
  const nextHistory: Volume12EndingType[] = prevHistory.includes('seal_darkness')
    ? ['seal_darkness', 'corruption_ending']
    : ['corruption_ending'];

  v12.v12Corruption = 100;
  v12.endingReached = 'corruption_ending';
  v12.endingHistory = nextHistory;
  v12.endingLocked = true;
  v12.badEndingLockedReason = validEv.reason;
  v12.badEndingEvidence = { ...validEv };
  v12.authorityConflictReason = null;
  v12.altarFinalBattle.active = false;
  v12.copperCoffinLordPrereqUnlocked = false;
  state.activity = { type: 'idle' };
  state.combat.activeMonsterId = null;
  state.combat.bossPhaseState = undefined;
  state.combat.c03Revival = undefined;
  state.combat.c04Mech = undefined;
  state.combat.respawnTimer = 0;

  if (state.lore && Array.isArray(state.lore.plotFlags)) {
    if (!state.lore.plotFlags.includes('flag_v12_ending_corruption')) {
      grantPlotFlag(state, 'flag_v12_ending_corruption');
    }
    state.lore.plotFlags = state.lore.plotFlags.filter(
      (fl) => fl !== 'flag_v12_ending_fall_ominous' && fl !== 'flag_v12_ending_shatter_origin' && fl !== 'flag_v12_copper_coffin_lord_prereq'
    );
  }

  const msg = '【结局③ · 侵蚀堕化】在线侵蚀达到 100，触发不可逆终极坏结局，当前存档已永久进入全局只读终局态。';
  pushV12Log(state, msg, proof.now);
  return { ok: true, ending: 'corruption_ending', message: msg };
}

function isV12ShatterOriginWorldEvidenceComplete(params: {
  stageId: Volume12R29StageId;
  authorityLevel: Volume12AuthorityLevel;
  primordialResearch: Volume12State['primordialResearch'];
  altarFinalBattle: Volume12State['altarFinalBattle'];
  verifiedEvidence: V12VerifiedAuthorityEvidence;
  plotFlags: readonly string[];
  defeatedBosses: readonly string[];
}): boolean {
  const {
    stageId,
    authorityLevel,
    primordialResearch,
    altarFinalBattle,
    verifiedEvidence,
    plotFlags,
    defeatedBosses,
  } = params;
  return (
    stageId === 'r29_jidao_deep' &&
    authorityLevel === 'P10' &&
    verifiedEvidence.verifiedDaoTraceInsight >= VOLUME12_DAO_TRACE_MAX &&
    verifiedEvidence.verifiedResearchProgress.consciousnessPct >= 100 &&
    Boolean(primordialResearch.plateauConsciousnessStudied) &&
    Boolean(primordialResearch.consciousnessInterferenceBlocked) &&
    plotFlags.includes('flag_v12_plateau_consciousness_studied') &&
    plotFlags.includes('flag_v12_consciousness_interference_blocked') &&
    verifiedEvidence.verifiedResearchProgress.primordialPct >= 100 &&
    verifiedEvidence.verifiedResearchProgress.revivalPct >= 100 &&
    Boolean(primordialResearch.revivalMechanismCracked) &&
    (plotFlags.includes('flag_v12_revival_mechanism_cracked') ||
      plotFlags.includes('flag_v12_revival_research_done')) &&
    verifiedEvidence.verifiedTenFiends.length >= VOLUME12_TEN_FIEND_IDS.length &&
    verifiedEvidence.verifiedAnlanState.xiandiDefeated &&
    verifiedEvidence.verifiedAnlanState.jidaoDefeated &&
    verifiedEvidence.verifiedAnlanState.darkMarkObtained &&
    verifiedEvidence.verifiedAnlanState.altarProtectorCleared &&
    verifiedEvidence.verifiedSageMarks.length >= 6 &&
    verifiedEvidence.verifiedSuppressedAncestors.length >= VOLUME12_ANCESTOR_BOSS_IDS.length &&
    altarFinalBattle.nodesRemaining.every((rem) => !rem) &&
    plotFlags.includes('flag_v12_altar_origin_shattered') &&
    Boolean(altarFinalBattle.tenAncestorsDefeatedInFinal) &&
    Boolean(altarFinalBattle.playerDeliveredFinalShatter) &&
    defeatedBosses.includes('v12_boss_plateau_consciousness')
  );
}

// Only registered and claimed XII side quests may issue these records.
export const channelRelics = [
  { itemId: 'relic_xii_c01_broken_soul_lantern', code: 'XII-C01', channel: 'soul_river', sourceId: 'q_v12_side_m01_unreturned_ferry' },
  { itemId: 'relic_xii_c02_jiuqu_soul_stone', code: 'XII-C02', channel: 'soul_river', sourceId: 'q_v12_side_m02_forgotten_epoch' },
  { itemId: 'relic_xii_c03_counterflow_stele', code: 'XII-C03', channel: 'soul_river', sourceId: 'q_v12_side_m03_upstream_walker' },
  { itemId: 'relic_xii_c04_nameless_emperor_rubbing', code: 'XII-C04', channel: 'emperor_tomb', sourceId: 'q_v12_side_m04_nameless_emperor' },
  { itemId: 'relic_xii_c05_slumber_coffin_eulogy', code: 'XII-C05', channel: 'emperor_tomb', sourceId: 'q_v12_side_m05_last_voice_in_coffin' },
  { itemId: 'relic_xii_c06_black_coffin_seal_shard', code: 'XII-C06', channel: 'emperor_tomb', sourceId: 'q_v12_side_m06_beyond_black_coffin' },
  { itemId: 'relic_xii_c07_east_pole_boundary_stone', code: 'XII-C07', channel: 'four_poles', sourceId: 'q_v12_side_m07_unfalling_star' },
  { itemId: 'relic_xii_c08_broken_plain_stele_shard', code: 'XII-C08', channel: 'four_poles', sourceId: 'q_v12_side_m08_beyond_broken_plain' },
  { itemId: 'relic_xii_c09_four_poles_pillar_chart', code: 'XII-C09', channel: 'four_poles', sourceId: 'q_v12_side_m09_pillar_end_coords' },
] as const;

export const channelCollections = [
  { id: 'ach_v12_soul_river_seeker', relics: channelRelics.slice(0, 3), copper: 10000000,
    items: [['mat_v12_soul_sand', 10], ['pill_v12_clear_origin_elixir', 2]] },
  { id: 'ach_v12_tomb_guardian', relics: channelRelics.slice(3, 6), copper: 12000000,
    items: [['mat_v12_burial_iron', 10], ['pill_v12_clear_origin_elixir', 2]] },
  { id: 'ach_v12_four_poles_anchor', relics: channelRelics.slice(6, 9), copper: 15000000,
    items: [['mat_v12_star_vein_gold', 10], ['pill_v12_clear_origin_elixir', 2]] },
  { id: 'ach_v12_three_channels_origin', relics: channelRelics.slice(0, 9), copper: 30000000,
    items: [['mat_v12_primordial_l1_fragment', 10], ['pill_v12_pure_lotus_dew', 2]] },
] as const;

function cloneChannelCollections(src: Partial<Volume12State>) {
  const xiiRelics: NonNullable<Volume12State['xiiRelics']> = {};
  const xiiCollectionAchievements: NonNullable<Volume12State['xiiCollectionAchievements']> = {};
  for (const def of channelRelics) {
    const r = src.xiiRelics?.[def.itemId];
    if (r && r.itemId === def.itemId && r.code === def.code && r.sourceId === def.sourceId &&
        r.channel === def.channel && isValidNowTimestamp(r.acquiredAt)) {
      xiiRelics[def.itemId] = { ...def, acquiredAt: r.acquiredAt };
    }
  }
  for (const { id } of channelCollections) {
    const rec = src.xiiCollectionAchievements?.[id];
    if (rec && (rec.rewarded === true || isValidNowTimestamp(rec.unlockedAt))) {
      xiiCollectionAchievements[id] = { rewarded: rec.rewarded === true,
        unlockedAt: isValidNowTimestamp(rec.unlockedAt) ? rec.unlockedAt : 0 };
    }
  }
  // Do not materialize absent optional fields in old or read-only saves.
  return {
    ...(src.xiiRelics && { xiiRelics }),
    ...(src.xiiCollectionAchievements && { xiiCollectionAchievements }),
  };
}

function claimedRelicSource(state: GameState, sourceId: string) {
  return state.quests[sourceId]?.status === 'claimed' &&
    VOLUME12_QUESTS.some(q => q.type === 'side' && q.id === sourceId);
}

export function grantUniqueV12Relic(state: GameState, sourceId: string, now: number): boolean {
  const def = channelRelics.find(x => x.sourceId === sourceId);
  if (!def || !isValidNowTimestamp(now) || !state.volume12?.enteredAt ||
      !isModEnabled(state, 'perfect_zhetian') || !claimedRelicSource(state, sourceId) ||
      !checkGlobalSaveWriteAccess(state, now, '收藏遗物').allowed) return false;
  const records = state.volume12.xiiRelics ??= {};
  if (records[def.itemId] || state.inventory.some(i => i.itemId === def.itemId)) return false;
  records[def.itemId] = { ...def, acquiredAt: now };
  if (!state.codex.items.includes(def.itemId)) state.codex.items.push(def.itemId);
  syncV12CollectionAchievements(state, now);
  return true;
}

/**
 * Ensures the formal zero-attribute memorial title entitlement for the three-channel total collection.
 * This is a pure entitlement backfill/idempotent sync: it never pays copper/items/achievement rewards again,
 * never replaces an existing activeTitle, respects global read-only (bad ending) and Mod isolation, and
 * requires both the authoritative rewarded total achievement record and all 9 verified claimed-relic records.
 */
export function syncV12CollectionTitle(state: GameState, now?: number): boolean {
  const v = state.volume12;
  const effectiveNow = now ?? getDeterministicStateNow(state);
  if (!v?.enteredAt || !isValidNowTimestamp(effectiveNow) || !isModEnabled(state, 'perfect_zhetian')) return false;
  if (!checkGlobalSaveWriteAccess(state, effectiveNow, '同步收藏称号权益').allowed) return false;
  if (!v.xiiCollectionAchievements?.ach_v12_three_channels_origin?.rewarded) return false;
  if (!Object.prototype.hasOwnProperty.call(TITLE_CATALOG, V12_THREE_CHANNELS_TITLE_NAME)) return false;
  const { xiiRelics } = cloneChannelCollections(v);
  if (!channelRelics.every(r => xiiRelics?.[r.itemId] && claimedRelicSource(state, r.sourceId))) return false;
  const cb = state.combatBuild;
  if (!cb) return false;
  if (!Array.isArray(cb.unlockedTitles)) cb.unlockedTitles = [];
  if (cb.unlockedTitles.includes(V12_THREE_CHANNELS_TITLE_NAME)) return false;
  cb.unlockedTitles = [...cb.unlockedTitles, V12_THREE_CHANNELS_TITLE_NAME];
  return true;
}

export function syncV12CollectionAchievements(state: GameState, now: number): string[] {
  const v = state.volume12;
  if (!v?.enteredAt || !v.xiiRelics || !isValidNowTimestamp(now) || !isModEnabled(state, 'perfect_zhetian') ||
      !checkGlobalSaveWriteAccess(state, now, '收藏成就').allowed) return [];
  const verified = cloneChannelCollections(v);
  const paid: string[] = [];
  for (const { id, relics, copper, items } of channelCollections) {
    if (v.xiiCollectionAchievements?.[id]?.rewarded ||
        !relics.every(r => verified.xiiRelics?.[r.itemId] && claimedRelicSource(state, r.sourceId))) continue;
    const draft = { ...state, inventory: structuredClone(state.inventory),
      codex: { ...state.codex, items: [...state.codex.items] } };
    if (!items.every(([itemId, qty]) => addItemToInventory(draft, itemId, qty))) continue;
    state.inventory = draft.inventory;
    state.codex.items = draft.codex.items;
    state.copper += copper;
    (v.xiiCollectionAchievements ??= {})[id] = { unlockedAt: now, rewarded: true };
    paid.push(id);
  }
  // Backfill/attach the formal title entitlement after any legal achievement payout (or for already-paid old saves).
  syncV12CollectionTitle(state, now);
  return paid;
}

export function getV12CollectionTitle(state: GameState) {
  const v = state.volume12;
  if (!v?.xiiCollectionAchievements?.ach_v12_three_channels_origin?.rewarded) return undefined;
  if (!state.combatBuild?.unlockedTitles?.includes(V12_THREE_CHANNELS_TITLE_NAME)) return undefined;
  const { xiiRelics } = cloneChannelCollections(v);
  return channelRelics.every(r => xiiRelics?.[r.itemId] && claimedRelicSource(state, r.sourceId))
    ? V12_THREE_CHANNELS_TITLE_NAME : undefined;
}

const VALID_C03_PREP_FLAG_SET: ReadonlySet<string> = new Set(Object.values(VOLUME12_C03_PREP_FLAGS));

function sanitizeVolume12C03StateFields(
  src: Partial<Volume12State>,
  now?: number
): Pick<
  Volume12State,
  | 'c03CompletedNodes'
  | 'c03SideQuests'
  | 'c03HiddenEventsCompleted'
  | 'c03PuzzleProgress'
  | 'c03RepeatCooldowns'
  | 'c03PrepFlags'
  | 'calmBreathReadyAtMs'
  | 'c03Relics'
  | 'c03CollectionAchievements'
  | 'c03SettledSources'
> {
  const c03CompletedNodes = Array.isArray(src.c03CompletedNodes)
    ? Array.from(
        new Set(
          src.c03CompletedNodes.filter(
            (id): id is string =>
              typeof id === 'string' && Object.prototype.hasOwnProperty.call(VOLUME12_C03_NODE_MAP, id)
          )
        )
      )
    : [];

  const c03SideQuests: Record<string, Volume12C03SideQuestEntry> = {};
  if (src.c03SideQuests && typeof src.c03SideQuests === 'object' && !Array.isArray(src.c03SideQuests)) {
    for (const [qId, entry] of Object.entries(src.c03SideQuests)) {
      const sqSpec = VOLUME12_C03_SIDE_QUEST_MAP[qId];
      if (!sqSpec) continue;
      if (!entry || typeof entry !== 'object') continue;
      const status =
        entry.status === 'active' || entry.status === 'completed' || entry.status === 'claimed'
          ? entry.status
          : null;
      if (!status) continue;
      const pendingRelicId =
        typeof entry.pendingRelicId === 'string' &&
        entry.pendingRelicId === sqSpec.rewards.relicId &&
        Object.prototype.hasOwnProperty.call(VOLUME12_C03_RELIC_MAP, entry.pendingRelicId)
          ? entry.pendingRelicId
          : undefined;
      c03SideQuests[qId] = {
        status,
        ...(isValidNowTimestamp(entry.acceptedAt) ? { acceptedAt: Math.floor(entry.acceptedAt) } : {}),
        ...(isValidNowTimestamp(entry.completedAt) ? { completedAt: Math.floor(entry.completedAt) } : {}),
        ...(isValidNowTimestamp(entry.claimedAt) ? { claimedAt: Math.floor(entry.claimedAt) } : {}),
        ...(pendingRelicId ? { pendingRelicId } : {}),
      };
    }
  }

  const c03HiddenEventsCompleted = Array.isArray(src.c03HiddenEventsCompleted)
    ? Array.from(
        new Set(
          src.c03HiddenEventsCompleted.filter(
            (id): id is string =>
              typeof id === 'string' &&
              Object.prototype.hasOwnProperty.call(VOLUME12_C03_HIDDEN_EVENT_MAP, id)
          )
        )
      )
    : [];

  const c03PuzzleProgress: Record<string, Volume12C03PuzzleProgressEntry> = {};
  if (src.c03PuzzleProgress && typeof src.c03PuzzleProgress === 'object' && !Array.isArray(src.c03PuzzleProgress)) {
    for (const [pId, entry] of Object.entries(src.c03PuzzleProgress)) {
      const spec = VOLUME12_C03_PUZZLE_MAP[pId];
      if (!spec || !entry || typeof entry !== 'object') continue;
      const completedStages = Array.isArray(entry.completedStages)
        ? Array.from(
            new Set(
              entry.completedStages.filter(
                (st): st is number =>
                  typeof st === 'number' && Number.isInteger(st) && st >= 1 && st <= spec.stageCount
              )
            )
          ).sort((a, b) => a - b)
        : [];
      c03PuzzleProgress[pId] = {
        completedStages,
        cleared: Boolean(entry.cleared) && completedStages.length >= spec.stageCount,
        ...(isValidNowTimestamp(entry.clearedAt) ? { clearedAt: Math.floor(entry.clearedAt) } : {}),
      };
    }
  }

  const c03RepeatCooldowns: Record<string, number> = {};
  if (src.c03RepeatCooldowns && typeof src.c03RepeatCooldowns === 'object' && !Array.isArray(src.c03RepeatCooldowns)) {
    for (const [nId, readyAt] of Object.entries(src.c03RepeatCooldowns)) {
      if (!Object.prototype.hasOwnProperty.call(VOLUME12_C03_REPEAT_NODE_MAP, nId)) continue;
      if (isValidNowTimestamp(readyAt)) {
        c03RepeatCooldowns[nId] = Math.floor(readyAt);
      }
    }
  }

  const c03PrepFlags = Array.isArray(src.c03PrepFlags)
    ? Array.from(
        new Set(
          src.c03PrepFlags.filter((f): f is string => typeof f === 'string' && VALID_C03_PREP_FLAG_SET.has(f))
        )
      )
    : [];

  let calmBreathReadyAtMs: number | null = null;
  if (
    typeof src.calmBreathReadyAtMs === 'number' &&
    Number.isFinite(src.calmBreathReadyAtMs) &&
    src.calmBreathReadyAtMs > 0 &&
    src.calmBreathReadyAtMs <= Number.MAX_SAFE_INTEGER
  ) {
    const rawTs = Math.floor(src.calmBreathReadyAtMs);
    const maxAllowed =
      now !== undefined && isValidNowTimestamp(now)
        ? now + VOLUME12_C03_CALM_BREATH_CONFIG.cooldownMs
        : Number.MAX_SAFE_INTEGER;
    calmBreathReadyAtMs = Math.min(rawTs, maxAllowed);
  }

  const c03Relics: Record<string, Volume12C03RelicRecord> = {};
  if (src.c03Relics && typeof src.c03Relics === 'object' && !Array.isArray(src.c03Relics)) {
    for (const [rId, rec] of Object.entries(src.c03Relics)) {
      const def = VOLUME12_C03_RELIC_MAP[rId];
      if (!def || !rec || typeof rec !== 'object') continue;
      if (rec.relicId !== def.relicId || rec.sourceQuestId !== def.sourceQuestId) continue;
      if (!isValidNowTimestamp(rec.acquiredAt)) continue;
      c03Relics[rId] = {
        relicId: def.relicId,
        name: def.name,
        series: def.series,
        sourceQuestId: def.sourceQuestId,
        acquiredAt: Math.floor(rec.acquiredAt),
      };
    }
  }

  const c03CollectionAchievements: Record<string, Volume12C03CollectionAchievementRecord> = {};
  if (
    src.c03CollectionAchievements &&
    typeof src.c03CollectionAchievements === 'object' &&
    !Array.isArray(src.c03CollectionAchievements)
  ) {
    for (const [aId, rec] of Object.entries(src.c03CollectionAchievements)) {
      if (!Object.prototype.hasOwnProperty.call(VOLUME12_C03_ACHIEVEMENT_MAP, aId)) continue;
      if (!rec || typeof rec !== 'object') continue;
      if (rec.rewarded === true || isValidNowTimestamp(rec.unlockedAt)) {
        c03CollectionAchievements[aId] = {
          rewarded: rec.rewarded === true,
          unlockedAt: isValidNowTimestamp(rec.unlockedAt) ? Math.floor(rec.unlockedAt) : 0,
        };
      }
    }
  }

  const c03SettledSources: Record<string, Volume12C03SettledSourceRecord> = {};
  if (src.c03SettledSources && typeof src.c03SettledSources === 'object' && !Array.isArray(src.c03SettledSources)) {
    for (const [sId, rec] of Object.entries(src.c03SettledSources)) {
      const spec = VOLUME12_C03_REWARD_LEDGER_MAP[sId];
      if (!spec || !rec || typeof rec !== 'object') continue;
      if (!isValidNowTimestamp(rec.settledAt)) continue;
      const pendingL2Qty =
        typeof rec.pendingL2Qty === 'number' && Number.isFinite(rec.pendingL2Qty) && rec.pendingL2Qty >= 0
          ? Math.min(spec.l2Qty, Math.floor(rec.pendingL2Qty))
          : undefined;
      const pendingRelicId =
        typeof rec.pendingRelicId === 'string' &&
        spec.relicId &&
        rec.pendingRelicId === spec.relicId &&
        Object.prototype.hasOwnProperty.call(VOLUME12_C03_RELIC_MAP, rec.pendingRelicId)
          ? rec.pendingRelicId
          : undefined;
      c03SettledSources[sId] = {
        settlementSourceId: spec.settlementSourceId,
        settledAt: Math.floor(rec.settledAt),
        copper:
          typeof rec.copper === 'number' && Number.isFinite(rec.copper) && rec.copper >= 0
            ? Math.floor(rec.copper)
            : spec.copper,
        category: spec.category,
        ...(typeof rec.normalSettled === 'boolean' ? { normalSettled: rec.normalSettled } : {}),
        ...(typeof rec.l2Settled === 'boolean' ? { l2Settled: rec.l2Settled } : {}),
        ...(pendingL2Qty !== undefined ? { pendingL2Qty } : {}),
        ...(typeof rec.relicSettled === 'boolean' ? { relicSettled: rec.relicSettled } : {}),
        ...(pendingRelicId !== undefined ? { pendingRelicId } : {}),
      };
    }
  }

  return {
    c03CompletedNodes,
    c03SideQuests,
    c03HiddenEventsCompleted,
    c03PuzzleProgress,
    c03RepeatCooldowns,
    c03PrepFlags,
    calmBreathReadyAtMs,
    c03Relics,
    c03CollectionAchievements,
    c03SettledSources,
  };
}

function sanitizeVolume12C04StateFields(
  src: Partial<Volume12State>
): Pick<
  Volume12State,
  | 'c04CompletedNodes'
  | 'c04SideQuests'
  | 'c04HiddenEventsCompleted'
  | 'c04PuzzleProgress'
  | 'c04RepeatCooldowns'
  | 'c04PrepFlags'
  | 'c04ChapterChallenges'
  | 'c04Relics'
  | 'c04CollectionAchievements'
  | 'c04SettledSources'
> {
  const c04CompletedNodes = Array.isArray(src.c04CompletedNodes)
    ? Array.from(
        new Set(
          src.c04CompletedNodes.filter(
            (id): id is string =>
              typeof id === 'string' && Object.prototype.hasOwnProperty.call(VOLUME12_C04_NODE_MAP, id)
          )
        )
      )
    : [];

  const c04SideQuests: Record<string, Volume12C04SideQuestEntry> = {};
  if (src.c04SideQuests && typeof src.c04SideQuests === 'object' && !Array.isArray(src.c04SideQuests)) {
    for (const [qId, entry] of Object.entries(src.c04SideQuests)) {
      const sqSpec = VOLUME12_C04_SIDE_QUEST_MAP[qId];
      if (!sqSpec || !entry || typeof entry !== 'object') continue;
      const status =
        entry.status === 'active' || entry.status === 'completed' || entry.status === 'claimed'
          ? entry.status
          : null;
      if (!status) continue;
      const pendingRelicId =
        typeof entry.pendingRelicId === 'string' &&
        entry.pendingRelicId === sqSpec.rewards.relicId &&
        Object.prototype.hasOwnProperty.call(VOLUME12_C04_RELIC_MAP, entry.pendingRelicId)
          ? entry.pendingRelicId
          : undefined;
      c04SideQuests[qId] = {
        status,
        ...(isValidNowTimestamp(entry.acceptedAt) ? { acceptedAt: Math.floor(entry.acceptedAt) } : {}),
        ...(isValidNowTimestamp(entry.completedAt) ? { completedAt: Math.floor(entry.completedAt) } : {}),
        ...(isValidNowTimestamp(entry.claimedAt) ? { claimedAt: Math.floor(entry.claimedAt) } : {}),
        ...(pendingRelicId ? { pendingRelicId } : {}),
      };
    }
  }

  const c04HiddenEventsCompleted = Array.isArray(src.c04HiddenEventsCompleted)
    ? Array.from(
        new Set(
          src.c04HiddenEventsCompleted.filter(
            (id): id is string =>
              typeof id === 'string' &&
              Object.prototype.hasOwnProperty.call(VOLUME12_C04_HIDDEN_EVENT_MAP, id)
          )
        )
      )
    : [];

  const c04PuzzleProgress: Record<string, Volume12C04PuzzleProgressEntry> = {};
  if (src.c04PuzzleProgress && typeof src.c04PuzzleProgress === 'object' && !Array.isArray(src.c04PuzzleProgress)) {
    for (const [pId, entry] of Object.entries(src.c04PuzzleProgress)) {
      const spec = VOLUME12_C04_PUZZLE_MAP[pId];
      if (!spec || !entry || typeof entry !== 'object') continue;
      const completedStages = Array.isArray(entry.completedStages)
        ? Array.from(
            new Set(
              entry.completedStages.filter(
                (st): st is number =>
                  typeof st === 'number' && Number.isInteger(st) && st >= 1 && st <= spec.stagesCount
              )
            )
          ).sort((a, b) => a - b)
        : [];
      c04PuzzleProgress[pId] = {
        completedStages,
        cleared: Boolean(entry.cleared) && completedStages.length >= spec.stagesCount,
        ...(isValidNowTimestamp(entry.clearedAt) ? { clearedAt: Math.floor(entry.clearedAt) } : {}),
      };
    }
  }

  const c04RepeatCooldowns: Record<string, number> = {};
  if (src.c04RepeatCooldowns && typeof src.c04RepeatCooldowns === 'object' && !Array.isArray(src.c04RepeatCooldowns)) {
    for (const [nId, readyAt] of Object.entries(src.c04RepeatCooldowns)) {
      if (!Object.prototype.hasOwnProperty.call(VOLUME12_C04_REPEAT_NODE_MAP, nId)) continue;
      if (isValidNowTimestamp(readyAt)) {
        c04RepeatCooldowns[nId] = Math.floor(readyAt);
      }
    }
  }

  const c04PrepFlags = Array.isArray(src.c04PrepFlags)
    ? Array.from(
        new Set(
          src.c04PrepFlags.filter(
            (f): f is string => typeof f === 'string' && VOLUME12_C04_VALID_PREP_FLAG_SET.has(f)
          )
        )
      )
    : [];

  const c04ChapterChallenges: Record<string, Volume12C04ChapterChallengeEntry> = {};
  if (
    src.c04ChapterChallenges &&
    typeof src.c04ChapterChallenges === 'object' &&
    !Array.isArray(src.c04ChapterChallenges)
  ) {
    for (const [cId, entry] of Object.entries(src.c04ChapterChallenges)) {
      const cfg = VOLUME12_C04_CHAPTER_CHALLENGE_MAP[cId];
      if (!cfg || !entry || typeof entry !== 'object') continue;
      const validTargets = new Set<string>(cfg.targetMonsterIds);
      const defeatedMonsters: Record<string, number> = {};
      if (
        entry.defeatedMonsters &&
        typeof entry.defeatedMonsters === 'object' &&
        !Array.isArray(entry.defeatedMonsters)
      ) {
        for (const [mId, cnt] of Object.entries(entry.defeatedMonsters)) {
          if (!validTargets.has(mId)) continue;
          const n = Number(cnt);
          if (Number.isFinite(n) && n > 0) {
            defeatedMonsters[mId] = Math.floor(n);
          }
        }
      }
      const reqTargets = cfg.requiredCount ?? cfg.targetMonsterIds.length;
      const clearedTargets = Object.values(defeatedMonsters).filter((v) => v > 0).length;
      c04ChapterChallenges[cId] = {
        challengeId: cfg.challengeId,
        defeatedMonsters,
        cleared: Boolean(entry.cleared) && clearedTargets >= reqTargets,
        ...(isValidNowTimestamp(entry.clearedAt) ? { clearedAt: Math.floor(entry.clearedAt) } : {}),
      };
    }
  }

  const c04Relics: Record<string, Volume12C04RelicRecord> = {};
  if (src.c04Relics && typeof src.c04Relics === 'object' && !Array.isArray(src.c04Relics)) {
    for (const [rId, rec] of Object.entries(src.c04Relics)) {
      const def = VOLUME12_C04_RELIC_MAP[rId];
      if (!def || !rec || typeof rec !== 'object') continue;
      if (rec.relicId !== def.relicId || rec.sourceQuestId !== def.sourceQuestId) continue;
      if (!isValidNowTimestamp(rec.acquiredAt)) continue;
      c04Relics[rId] = {
        relicId: def.relicId,
        name: def.name,
        mapId: def.mapId,
        sourceQuestId: def.sourceQuestId,
        acquiredAt: Math.floor(rec.acquiredAt),
      };
    }
  }

  const c04CollectionAchievements: Record<string, Volume12C04CollectionAchievementRecord> = {};
  if (
    src.c04CollectionAchievements &&
    typeof src.c04CollectionAchievements === 'object' &&
    !Array.isArray(src.c04CollectionAchievements)
  ) {
    for (const [aId, rec] of Object.entries(src.c04CollectionAchievements)) {
      if (!Object.prototype.hasOwnProperty.call(VOLUME12_C04_ACHIEVEMENT_MAP, aId)) continue;
      if (!rec || typeof rec !== 'object') continue;
      if (rec.rewarded === true || isValidNowTimestamp(rec.unlockedAt)) {
        c04CollectionAchievements[aId] = {
          rewarded: rec.rewarded === true,
          unlockedAt: isValidNowTimestamp(rec.unlockedAt) ? Math.floor(rec.unlockedAt) : 0,
        };
      }
    }
  }

  const c04SettledSources: Record<string, Volume12C04SettledSourceRecord> = {};
  if (src.c04SettledSources && typeof src.c04SettledSources === 'object' && !Array.isArray(src.c04SettledSources)) {
    for (const [sId, rec] of Object.entries(src.c04SettledSources)) {
      const spec = VOLUME12_C04_REWARD_LEDGER_MAP[sId];
      if (!spec || !rec || typeof rec !== 'object') continue;
      if (!isValidNowTimestamp(rec.settledAt)) continue;
      const sqSpec = spec.sourceCategory === 'side_quest' ? VOLUME12_C04_SIDE_QUEST_MAP[spec.sourceRef] : null;
      const expectedRelicId = sqSpec?.rewards.relicId ?? null;
      const pendingL2Qty =
        typeof rec.pendingL2Qty === 'number' && Number.isFinite(rec.pendingL2Qty) && rec.pendingL2Qty >= 0
          ? Math.min(spec.l2Qty, Math.floor(rec.pendingL2Qty))
          : undefined;
      const pendingRelicId =
        typeof rec.pendingRelicId === 'string' &&
        expectedRelicId &&
        rec.pendingRelicId === expectedRelicId &&
        Object.prototype.hasOwnProperty.call(VOLUME12_C04_RELIC_MAP, rec.pendingRelicId)
          ? rec.pendingRelicId
          : undefined;
      c04SettledSources[sId] = {
        settlementSourceId: spec.settlementSourceId,
        settledAt: Math.floor(rec.settledAt),
        copper:
          typeof rec.copper === 'number' && Number.isFinite(rec.copper) && rec.copper >= 0
            ? Math.floor(rec.copper)
            : spec.copper,
        category: spec.sourceCategory,
        ...(typeof rec.normalSettled === 'boolean' ? { normalSettled: rec.normalSettled } : {}),
        ...(typeof rec.l2Settled === 'boolean' ? { l2Settled: rec.l2Settled } : {}),
        ...(pendingL2Qty !== undefined ? { pendingL2Qty } : {}),
        ...(typeof rec.relicSettled === 'boolean' ? { relicSettled: rec.relicSettled } : {}),
        ...(pendingRelicId !== undefined ? { pendingRelicId } : {}),
      };
    }
  }

  return {
    c04CompletedNodes,
    c04SideQuests,
    c04HiddenEventsCompleted,
    c04PuzzleProgress,
    c04RepeatCooldowns,
    c04PrepFlags,
    c04ChapterChallenges,
    c04Relics,
    c04CollectionAchievements,
    c04SettledSources,
  };
}

export function cloneVolume12State(
  src?: Partial<Volume12State>,
  evidence?: Volume12AnlanEvidenceContext
): Volume12State {
  const base = createDefaultVolume12State();
  if (!src) return base;

  const { stageDef, jidaoSubStage } = resolveCanonicalStageDef(
    src.r29InternalTier,
    src.jidaoSubStage,
    src.r29StageId
  );
  const r29InternalTier = stageDef.tier;

  const xiandiInternalSubStage: Volume12XiandiInternalSubStage =
    typeof src.xiandiInternalSubStage === 'string' && VALID_XIANDI_SUBSTAGES.has(src.xiandiInternalSubStage)
      ? (src.xiandiInternalSubStage as Volume12XiandiInternalSubStage)
      : 'entry';

  const evFlags = Array.isArray(evidence?.plotFlags) ? evidence.plotFlags : [];
  const evBosses = Array.isArray(evidence?.defeatedBosses) ? evidence.defeatedBosses : [];
  const evNodes = Array.isArray(evidence?.completedNodes) ? evidence.completedNodes : [];
  const evPuzzles = Array.isArray(evidence?.solvedPuzzleIds) ? evidence.solvedPuzzleIds : [];
  const evQuests = Array.isArray(evidence?.claimedQuestIds) ? evidence.claimedQuestIds : [];

  const sanitizeRevivalEvidence = evidence
    ? {
        ...evidence,
        ancestorRevivalEvents: (src as Partial<Volume12State>).v12AncestorRevivalEvents,
        hasExplicitAncestorRevivalEvents: Array.isArray(
          (src as Partial<Volume12State>).v12AncestorRevivalEvents
        ),
      }
    : undefined;
  const {
    altarFinalBattle: sanitizedAltarBattle,
    ancestorsTracker,
    altarOriginShattered,
    verifiedAncestorVictoryEvents,
    verifiedAncestorRevivalEvents,
  } = sanitizeV12AltarAndAncestors(
    src.altarFinalBattle,
    src.ancestorsTracker,
    sanitizeRevivalEvidence as any
  );

  const primordialResearch: Volume12State['primordialResearch'] = {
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
  };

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
  let researchSourcesRecorded: string[] = hasExplicitResearchSources
    ? Array.from(new Set(src.researchSourcesRecorded!.filter((x) => typeof x === 'string')))
    : [];

  let researchActionCounts: Record<string, number> = {};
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

  // Stage XII-BATCH3-3A1 / 3A2-R1: One-time idempotent legacy Schema 9 research migration.
  if (!hasExplicitResearchSources && evidence) {
    const legacy = computeCorroboratedLegacyResearchSummary(primordialResearch, evFlags, evNodes);
    if (legacy.conFloor > 0 && researchProgress.consciousnessPct < legacy.conFloor) {
      researchProgress.consciousnessPct = legacy.conFloor;
    }
    if (legacy.priFloor > 0 && researchProgress.primordialPct < legacy.priFloor) {
      researchProgress.primordialPct = legacy.priFloor;
    }
    if (legacy.revFloor > 0 && researchProgress.revivalPct < legacy.revFloor) {
      researchProgress.revivalPct = legacy.revFloor;
    }
    if (legacy.conFloor > 0 || legacy.priFloor > 0 || legacy.revFloor > 0) {
      researchSourcesRecorded.push('legacy_migration:schema9_v1');
    }
  }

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

  const daoTraceInsight = normalizeV12DaoTraceInsight(src.daoTraceInsight);
  const hasExplicitDaoSources = Array.isArray(src.daoTraceSourcesRecorded);
  let daoTraceSourcesRecorded = hasExplicitDaoSources
    ? Array.from(new Set(src.daoTraceSourcesRecorded!.filter((x) => typeof x === 'string')))
    : [];
  const verifiedAnlan = resolveVerifiedV12AnlanState(src.anlanState, evidence);
  const tenFiendsDefeated = sanitizeValidV12TenFiendIds(src.tenFiendsDefeated);
  const sageMarks = sanitizeValidV12SageMarks(src.sageMarks);
  const evTransactions = sanitizeV12ResearchTransactions(evidence?.researchTransactions);

  const authEvidenceInput: V12AuthorityEvidenceInput = {
    plotFlags: evFlags,
    defeatedBosses: evBosses,
    completedNodes: evNodes,
    solvedPuzzleIds: evPuzzles,
    claimedQuestIds: evQuests,
    ...(evidence?.codexMonsterKills !== undefined
      ? { codexMonsterKills: evidence.codexMonsterKills }
      : {}),
    ...(Array.isArray(evidence?.codexItems) ? { codexItems: evidence.codexItems } : {}),
    daoTraceInsight,
    daoTraceSourcesRecorded,
    hasExplicitDaoSources,
    researchProgress,
    researchSourcesRecorded,
    researchActionCounts,
    researchTransactions: evTransactions,
    hasExplicitResearchTransactions: Boolean(evidence?.hasExplicitResearchTransactions),
    hasExplicitResearchSources: hasExplicitResearchSources || researchSourcesRecorded.includes('legacy_migration:schema9_v1'),
    ancestorVictoryEvents: verifiedAncestorVictoryEvents,
    hasExplicitAncestorVictoryEvents:
      Boolean(evidence?.hasExplicitAncestorVictoryEvents) ||
      Array.isArray(evidence?.ancestorVictoryEvents),
    primordialResearch,
    altarOriginShattered,
    tenFiendsDefeated,
    anlanState: verifiedAnlan,
    sageMarks,
    ancestorsTracker,
  };

  let resolvedEvidenceForEnding: V12VerifiedAuthorityEvidence | null = null;
  if (evidence) {
    const resolvedEvidence = resolveVerifiedV12AuthorityEvidence(authEvidenceInput);
    resolvedEvidenceForEnding = resolvedEvidence;
    daoTraceSourcesRecorded = resolvedEvidence.verifiedDaoSourcesRecorded;
    researchSourcesRecorded = resolvedEvidence.verifiedResearchSourcesRecorded;
    researchActionCounts = { ...resolvedEvidence.verifiedActionCounts };
    authEvidenceInput.daoTraceSourcesRecorded = daoTraceSourcesRecorded;
    authEvidenceInput.researchSourcesRecorded = researchSourcesRecorded;
    authEvidenceInput.researchActionCounts = researchActionCounts;
    authEvidenceInput.researchTransactions = resolvedEvidence.verifiedResearchTransactions;
    authEvidenceInput.hasExplicitDaoSources = true;
    authEvidenceInput.hasExplicitResearchSources = true;
    authEvidenceInput.hasExplicitResearchTransactions = true;
  }
  const daoTraceOverflowSourcesRecorded = hasExplicitDaoSources
    ? sanitizeV12DaoTraceOverflowRecords(
        src.daoTraceOverflowSourcesRecorded,
        new Set(daoTraceSourcesRecorded)
      )
    : [];

  const authorityHistory: Volume12AuthorityTransitionRecord[] = Array.isArray(src.authorityHistory)
    ? src.authorityHistory
        .filter(
          (entry): entry is Volume12AuthorityTransitionRecord =>
            Boolean(entry) &&
            typeof entry === 'object' &&
            isValidV12AuthorityLevel(entry.from) &&
            isValidV12AuthorityLevel(entry.to) &&
            typeof entry.timestamp === 'number' &&
            Number.isFinite(entry.timestamp) &&
            (entry.kind === 'advance' || entry.kind === 'fail_closed_reconcile') &&
            typeof entry.reason === 'string'
        )
        .slice(-40)
        .map((entry) => ({ ...entry }))
    : [];

  const logs = Array.isArray(src.logs) ? src.logs.slice(0, 60).map((l) => ({ ...l })) : [];
  const authReconcile = reconcileV12AuthorityLevelFromContext(
    src.authorityLevel,
    authEvidenceInput,
    Boolean(evidence)
  );
  const evidenceNow = evidence?.now;
  if (authReconcile.reconciled && authReconcile.reason) {
    const ts = isValidNowTimestamp(evidenceNow) ? evidenceNow : 1;
    authorityHistory.push({
      from: authReconcile.fromLevel,
      to: authReconcile.level,
      timestamp: ts,
      kind: 'fail_closed_reconcile',
      reason: authReconcile.reason,
    });
    logs.unshift({
      id: `v12_auth_reconcile_${ts}`,
      timestamp: ts,
      message: authReconcile.reason,
    });
    if (logs.length > 60) logs.length = 60;
  }

  const effectiveNow = evidence
    ? isValidNowTimestamp(evidenceNow)
      ? evidenceNow
      : -1
    : 1;
  const authoritativeEndingRes = resolveV12AuthoritativeEndingState(src, evFlags, {
    saveId:
      typeof evidence?.saveId === 'string' && evidence.saveId.trim()
        ? evidence.saveId
        : 'unknown_save',
    now: effectiveNow,
    currentMapId: evidence?.currentMapId,
    hasExternalEvidence: Boolean(evidence),
    stageId: stageDef.id,
    authorityLevel: authReconcile.level,
    primordialResearch,
    altarFinalBattle: sanitizedAltarBattle,
    verifiedEvidence: resolvedEvidenceForEnding,
    defeatedBosses: evBosses,
  });

  return {
    enteredAt: typeof src.enteredAt === 'number' && Number.isFinite(src.enteredAt) ? src.enteredAt : null,
    r29InternalTier,
    r29StageId: stageDef.id,
    xiandiInternalSubStage,
    jidaoSubStage,
    daoTraceInsight,
    daoTraceSourcesRecorded,
    daoTraceOverflowSourcesRecorded,
    authorityLevel: authReconcile.level,
    authorityHistory,
    researchProgress,
    researchSourcesRecorded,
    researchActionCounts,
    completedChannels: {
      soulRiver: Boolean(src.completedChannels?.soulRiver),
      emperorTomb: Boolean(src.completedChannels?.emperorTomb),
      fourPoles: Boolean(src.completedChannels?.fourPoles),
    },
    v12Corruption: authoritativeEndingRes.sanitizedCorruption,
    v12CorruptionLastSettledAt:
      typeof src.v12CorruptionLastSettledAt === 'number' && Number.isFinite(src.v12CorruptionLastSettledAt)
        ? src.v12CorruptionLastSettledAt
        : null,
    v12CorruptionLastSettledSource:
      src.v12CorruptionLastSettledSource === 'online' || src.v12CorruptionLastSettledSource === 'offline'
        ? src.v12CorruptionLastSettledSource
        : null,
    primordialResearch,
    anlanState: verifiedAnlan,
    tenFiendsDefeated,
    ancestorsTracker,
    v12AncestorRevivalEvents: verifiedAncestorRevivalEvents,
    altarFinalBattle: sanitizedAltarBattle,
    endingReached: authoritativeEndingRes.authoritativeEnding,
    endingHistory: authoritativeEndingRes.endingHistory,
    endingLocked: authoritativeEndingRes.endingLocked,
    badEndingLockedReason: authoritativeEndingRes.badEndingLockedReason,
    badEndingEvidence: authoritativeEndingRes.badEndingEvidence
      ? { ...authoritativeEndingRes.badEndingEvidence }
      : null,
    authorityConflictReason: authoritativeEndingRes.isolationReason,
    copperCoffinLordPrereqUnlocked: authoritativeEndingRes.copperCoffinLordPrereqUnlocked,
    copperCoffinLordUnlockMode: 'or_beyond_jidao_or_v12_true_ending',
    v11BaselineSnapshot,
    v12BossCategoryKills,
    sageMarks,
    exploredMapIds: Array.isArray(src.exploredMapIds)
      ? Array.from(new Set(src.exploredMapIds.filter((x) => typeof x === 'string')))
      : [],
    v12ExploreStatBonuses: {
      atk: Math.max(0, Number(src.v12ExploreStatBonuses?.atk) || 0),
      def: Math.max(0, Number(src.v12ExploreStatBonuses?.def) || 0),
      maxHp: Math.max(0, Number(src.v12ExploreStatBonuses?.maxHp) || 0),
    },
    ...cloneChannelCollections(src),
    v12Achievements: Array.isArray(src.v12Achievements)
      ? Array.from(new Set(src.v12Achievements.filter((x) => typeof x === 'string')))
      : [],
    ...(() => {
      if (evidence) {
        const batch4CRes = resolveVerifiedBatch4CCoreAndNetherworld({
          completedNodes: evNodes,
          solvedPuzzleIds: evPuzzles,
          defeatedBosses: evBosses,
          plotFlags: evFlags,
          existingCoreProgression: src.coreProgression,
          now: effectiveNow > 0 ? effectiveNow : 1,
          defaultSettledVia: 'online',
        });
        const resonanceAuthCtx: V12ResonanceVerifiedContext = {
          modEnabled: evidence.modEnabled !== false,
          entered:
            typeof src.enteredAt === 'number' && Number.isFinite(src.enteredAt) && src.enteredAt > 0,
          realmIndex:
            typeof evidence.realmIndex === 'number' && Number.isFinite(evidence.realmIndex)
              ? evidence.realmIndex
              : 0,
          verifiedDaoTrace: resolvedEvidenceForEnding?.verifiedDaoTraceInsight ?? 0,
          effectiveAuthority: authReconcile.level,
          layer1Completed: batch4CRes.coreProgression.layer1Completed,
          layer2Completed: batch4CRes.coreProgression.layer2Completed,
          coreReturnVerified: batch4CRes.netherworldDarkLine.coreReturnVerified,
          completedNodes: new Set(evNodes),
          plotFlags: new Set(evFlags),
          clearOriginElixirCrafted: Boolean(evidence.clearOriginElixirCraftedVerified),
        };
        return {
          ...batch4CRes,
          resonance: sanitizeV12ResonanceState(src.resonance, resonanceAuthCtx),
        };
      }
      // Without external GameState evidence (e.g. lightweight snapshot clone), sanitize types/whitelist safely without inventing completion
      const rawCp = src.coreProgression;
      const sanitizedRecords: NonNullable<Volume12State['coreProgression']>['evidenceRecords'] = [];
      const seenEv = new Set<string>();
      if (rawCp && Array.isArray(rawCp.evidenceRecords)) {
        for (const r of rawCp.evidenceRecords) {
          if (!r || typeof r !== 'object' || typeof r.id !== 'string') continue;
          const spec = VOLUME12_CORE_EVIDENCE_SPEC_MAP[r.id];
          if (!spec || seenEv.has(r.id)) continue;
          seenEv.add(r.id);
          sanitizedRecords.push({
            id: spec.id,
            layer: spec.layer,
            sourceType: spec.sourceType,
            sourceId: spec.sourceId,
            linkedTrack: spec.linkedTrack,
            researchPctDelta: 0,
            recordedAt:
              typeof r.recordedAt === 'number' && Number.isFinite(r.recordedAt) && r.recordedAt > 0
                ? r.recordedAt
                : 1,
            settledVia: r.settledVia === 'offline' ? 'offline' : 'online',
          });
        }
      }
      const evIds = sanitizedRecords.map((r) => r.id);
      const l1Ok =
        Boolean(rawCp?.layer1Completed) &&
        evIds.includes('ev_core_l1_seal_matrix') &&
        evIds.includes('ev_core_l1_anomaly_vector');
      const l2Ok =
        l1Ok &&
        Boolean(rawCp?.layer2Completed) &&
        evIds.includes('ev_netherworld_core_return_sync') &&
        evIds.includes('ev_core_l2_deep_cross_verify');
      const l3Ok =
        l2Ok &&
        Boolean(rawCp?.layer3Completed) &&
        evIds.includes('ev_core_l3_severed_vein_map');
      const emptyNw = createEmptyBatch4CNetherworldState();
      const rawNw = src.netherworldDarkLine;
      const validNwStages = new Set([
        'unstarted',
        'h01_gate_breached',
        'h02_roster_audited',
        'h03_pipeline_traced',
        'h04_archive_decoded',
        'returned_to_core',
      ]);
      const completedStages: NonNullable<Volume12State['netherworldDarkLine']>['completedStages'] =
        Array.isArray(rawNw?.completedStages)
          ? rawNw.completedStages.filter(
              (s): s is Exclude<Volume12NetherworldStage, 'unstarted'> =>
                typeof s === 'string' && validNwStages.has(s) && s !== 'unstarted'
            )
          : [];
      const coreRet =
        Boolean(rawNw?.coreReturnVerified) &&
        evIds.includes('ev_netherworld_core_return_sync');
      return {
        coreProgression: {
          layer1Completed: l1Ok,
          layer2Completed: l2Ok,
          layer3Completed: l3Ok,
          envSuppressionActive: l1Ok,
          evidenceIds: evIds,
          evidenceRecords: sanitizedRecords,
        },
        netherworldDarkLine:
          rawNw && typeof rawNw === 'object'
            ? {
                entered: Boolean(rawNw.entered) || completedStages.length > 0,
                stage:
                  typeof rawNw.stage === 'string' && validNwStages.has(rawNw.stage)
                    ? (rawNw.stage as Volume12NetherworldStage)
                    : emptyNw.stage,
                completedStages: Array.from(new Set(completedStages)),
                archiveDecoded: Boolean(rawNw.archiveDecoded),
                sovereignDefeated: Boolean(rawNw.sovereignDefeated),
                coreReturnVerified: coreRet,
                evidenceSummary:
                  typeof rawNw.evidenceSummary === 'string'
                    ? rawNw.evidenceSummary
                    : emptyNw.evidenceSummary,
              }
            : emptyNw,
        // 无外部可信证据时 Fail-Closed 清空共鸣装配态，防止结构合法但未解锁的印刻经克隆进入持久化或运行态
        resonance: createDefaultVolume12ResonanceState(),
      };
    })(),
    v12GatherResonanceProgress: sanitizeV12GatherResonanceProgress(src.v12GatherResonanceProgress),
    v12GatherResonanceSettledIds: sanitizeV12GatherResonanceSettledIds(src.v12GatherResonanceSettledIds),
    ...(() => {
      const settledSeq = sanitizeV12GatherResonanceLastSettledSeq(
        src.v12GatherResonanceLastSettledSeq
      );
      const nextSeq = Math.max(
        settledSeq,
        sanitizeV12GatherResonanceNextSeq(src.v12GatherResonanceNextSeq)
      );
      return {
        v12GatherResonanceNextSeq: nextSeq,
        v12GatherResonanceLastSettledSeq: settledSeq,
        v12GatherResonanceLastSettledAt: sanitizeV12GatherResonanceLastSettledAt(
          src.v12GatherResonanceLastSettledAt
        ),
        v12GatherOnlineLastTickAt: sanitizeV12GatherOnlineLastTickAt(
          src.v12GatherOnlineLastTickAt
        ),
      };
    })(),
    v12GatherLedger: sanitizeV12GatherLedger(src.v12GatherLedger),
    ...sanitizeVolume12C03StateFields(src, isValidNowTimestamp(evidenceNow) ? evidenceNow : undefined),
    ...sanitizeVolume12C04StateFields(src),
    ...(() => {
      const sanitizedC05 = sanitizeV12C05State((src as any).c05);
      const sanitizedC05AttributeGrowth = sanitizeV12C05AttributeGrowthState(
        (src as any).c05AttributeGrowth,
        sanitizedC05
      );
      const preliminaryTrueEnding =
        src.endingReached === 'shatter_origin' &&
        src.altarFinalBattle?.ancestorsTerminated === true;
      return {
        c05: sanitizedC05,
        c05AttributeGrowth: sanitizedC05AttributeGrowth,
        c06: sanitizeV12C06State((src as Partial<Volume12State>).c06, {
          now: isValidNowTimestamp(evidenceNow) ? evidenceNow : undefined,
          hasVerifiedTrueEnding: preliminaryTrueEnding,
          unifiedClaimedEntitlementIds: sanitizedC05AttributeGrowth.claimedEntitlementIds,
        }),
      };
    })(),
    strengthening: sanitizeV12StrengtheningState((src as any).strengthening),
    canonBeyondJidaoAutoBreakBlocked: true,
    lastActionNote:
      authReconcile.reconciled && authReconcile.reason
        ? authReconcile.reason
        : typeof src.lastActionNote === 'string'
          ? src.lastActionNote
          : base.lastActionNote,
    logs,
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

export function getDeterministicStateNow(state: GameState): number {
  const candidates = [
    state.lastSavedAt,
    state.createdAt,
    state.volume12?.v12CorruptionLastSettledAt,
    state.volume12?.enteredAt,
    state.volume12?.badEndingEvidence?.triggeredAt,
  ];
  let best = 0;
  for (const c of candidates) {
    if (isValidNowTimestamp(c) && c > best) best = c;
  }
  return best > 0 ? best : 1_700_000_000_000;
}

function pushV12Log(state: GameState, message: string, now: number): void {
  const v12 = ensureVolume12State(state);
  const ts = isValidNowTimestamp(now) ? now : getDeterministicStateNow(state);
  v12.lastActionNote = message;
  v12.logs.unshift({
    id: `v12_${ts}_${v12.logs.length + 1}`,
    timestamp: ts,
    message,
  });
  if (v12.logs.length > 60) v12.logs.length = 60;
  appendLog(state, 'system', message, 'jade', ts);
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
  now?: number
): { ok: boolean; message: string } {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  if (!isValidNowTimestamp(effectiveNow)) {
    return { ok: false, message: '系统时间参数非法，无法开启第十二卷。' };
  }
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '开启第十二卷');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const gate = checkVolume12EntryEligibility(state);
  if (!gate.eligible) {
    return { ok: false, message: gate.reason ?? '尚未满足第十二卷开启条件。' };
  }
  const v12 = ensureVolume12State(state);
  captureV11BaselineSnapshotOnR29Entry(state);
  if (!v12.enteredAt) {
    v12.enteredAt = effectiveNow;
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
  syncVolume12Progress(state, effectiveNow);

  const msg = '【第十二卷·诡异高原开启】三条黑暗通道（魂河 / 天帝葬坑 / 四极浮土）同时开启，须全部贯通方可入高原外围！';
  pushV12Log(state, msg, effectiveNow);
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
  targetMapId: string,
  now?: number
): { ok: boolean; reason?: string } {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '前往第十二卷区域');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const map = MAPS[targetMapId];
  if (!map) return { ok: false, reason: '目标地图不存在。' };
  if (map.modId && !isModEnabled(state, map.modId)) {
    return { ok: false, reason: '需先启用《完美遮天》Mod 扩展包。' };
  }
  if (isV12C06MapId(targetMapId)) {
    const modPerm = resolveV12C06ModuleAccess(state, 'mapAndStory');
    if (!modPerm.operationAllowed) {
      return { ok: false, reason: modPerm.reason };
    }
    const c06Unlocked = state.volume12?.c06?.unlockedMaps ?? [];
    if (!c06Unlocked.includes(targetMapId)) {
      return { ok: false, reason: `【${map.name}】尚未满足诸世长生前置条件。` };
    }
    return { ok: true };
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
  if (isV12Map(targetMapId)) {
    const auth = checkV12OperationAuthority(state, 'map_travel', targetMapId, effectiveNow);
    if (!auth.ok) {
      return { ok: false, reason: auth.reason };
    }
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
  return resolveStructuredV12R29Stage({
    r29InternalTier: input.r29InternalTier,
    jidaoSubStage: input.jidaoSubStage,
    r29StageId: input.r29StageId,
  }).stageDef;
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

/**
 * 生产环境已封闭直接覆写权威等级的入口（Stage XII-BATCH3-3A2）。
 * P0–P10 只能经由受控单向状态机 advanceV12AuthorityLevel 随真实世界证据逐级跃迁，严禁跳过或直接设值。
 */
export function setV12AuthorityLevel(
  state: GameState,
  _value: unknown,
  _options?: unknown
): { ok: boolean; level: Volume12AuthorityLevel; reason?: string } {
  void _value;
  void _options;
  const v12 = ensureVolume12State(state);
  return {
    ok: false,
    level: normalizeV12AuthorityLevel(v12.authorityLevel),
    reason: '生产环境严禁直接设置权威等级 P0–P10，请通过真实世界进度逐级晋升。',
  };
}

export function extractV12AuthorityEvidenceFromState(state: GameState): V12AuthorityEvidenceInput {
  const v12 = state.volume12 ?? createDefaultVolume12State();
  const rp = v12.researchProgress ?? { consciousnessPct: 0, primordialPct: 0, revivalPct: 0 };
  const solvedPuzzleIds: string[] = [];
  if (state.exploration?.puzzles) {
    for (const [pId, rec] of Object.entries(state.exploration.puzzles)) {
      if (rec?.solved) solvedPuzzleIds.push(pId);
    }
  }
  const claimedQuestIds: string[] = [];
  if (state.quests) {
    for (const [qId, qEntry] of Object.entries(state.quests)) {
      if (qEntry?.status === 'claimed' || qEntry?.status === 'completed') {
        claimedQuestIds.push(qId);
      }
    }
  }
  const flags = state.lore?.plotFlags ?? [];
  const battle = v12.altarFinalBattle;
  const altarOriginShattered =
    flags.includes('flag_v12_altar_origin_shattered') &&
    Boolean(battle?.ancestorsTerminated) &&
    Array.isArray(battle?.nodesRemaining) &&
    battle.nodesRemaining.every((rem) => !rem);
  const verifiedAnlan = resolveVerifiedV12AnlanState(v12.anlanState, {
    plotFlags: flags,
    defeatedBosses: state.defeatedBosses,
  });
  return {
    plotFlags: flags,
    defeatedBosses: state.defeatedBosses ?? [],
    completedNodes: state.exploration?.completedNodes ?? [],
    solvedPuzzleIds,
    claimedQuestIds,
    codexMonsterKills: state.codex?.monsters ?? {},
    codexItems: state.codex?.items ?? [],
    daoTraceInsight: normalizeV12DaoTraceInsight(v12.daoTraceInsight),
    daoTraceSourcesRecorded: v12.daoTraceSourcesRecorded ?? [],
    hasExplicitDaoSources: Array.isArray(v12.daoTraceSourcesRecorded),
    researchProgress: {
      consciousnessPct: normalizeV12ResearchPct(rp.consciousnessPct),
      primordialPct: normalizeV12ResearchPct(rp.primordialPct),
      revivalPct: normalizeV12ResearchPct(rp.revivalPct),
      ...(rp.lockedBeforeJidaoPctFloor !== undefined
        ? { lockedBeforeJidaoPctFloor: normalizeV12ResearchPct(rp.lockedBeforeJidaoPctFloor) }
        : {}),
    },
    researchSourcesRecorded: v12.researchSourcesRecorded ?? [],
    researchActionCounts: v12.researchActionCounts ?? {},
    researchTransactions: sanitizeV12ResearchTransactions(state.v12ResearchTransactions),
    hasExplicitResearchTransactions: Array.isArray(state.v12ResearchTransactions),
    hasExplicitResearchSources: Array.isArray(v12.researchSourcesRecorded),
    ancestorVictoryEvents: Array.isArray(state.v12AncestorVictoryEvents)
      ? sanitizeV12AncestorVictoryEvents(state.v12AncestorVictoryEvents)
      : undefined,
    hasExplicitAncestorVictoryEvents: Array.isArray(state.v12AncestorVictoryEvents),
    primordialResearch: v12.primordialResearch,
    altarOriginShattered,
    tenFiendsDefeated: sanitizeValidV12TenFiendIds(v12.tenFiendsDefeated),
    anlanState: verifiedAnlan,
    sageMarks: sanitizeValidV12SageMarks(v12.sageMarks),
    ancestorsTracker: v12.ancestorsTracker ?? {},
  };
}

/**
 * 权威完整性收敛（Fail-Closed）：
 * 若当前存档或内存状态的 authorityLevel 超出了真实世界连续实证所能支持的最大等级，
 * 或存在无世界证据支撑的源记录/始祖越界数据/伪造主动研究次数与孤立交易，则立即清理并收敛，绝不允许无证据越级权限生效。
 */
export function reconcileV12AuthorityProgress(
  state: GameState,
  now?: number
): {
  reconciled: boolean;
  fromLevel: Volume12AuthorityLevel;
  currentLevel: Volume12AuthorityLevel;
  reason?: string;
} {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const v12 = ensureVolume12State(state);
  const evInput = extractV12AuthorityEvidenceFromState(state);

  // Sanitize altarFinalBattle & ancestorsTracker consistently against world/combat evidence
  const sanitizedEndgame = sanitizeV12AltarAndAncestors(v12.altarFinalBattle, v12.ancestorsTracker, {
    now: effectiveNow,
    plotFlags: evInput.plotFlags,
    defeatedBosses: evInput.defeatedBosses,
    codexMonsterKills: evInput.codexMonsterKills,
    ancestorVictoryEvents: evInput.ancestorVictoryEvents,
    hasExplicitAncestorVictoryEvents: evInput.hasExplicitAncestorVictoryEvents,
    ancestorRevivalEvents: v12.v12AncestorRevivalEvents,
    hasExplicitAncestorRevivalEvents: Array.isArray(v12.v12AncestorRevivalEvents),
  });
  v12.altarFinalBattle = sanitizedEndgame.altarFinalBattle;
  v12.ancestorsTracker = sanitizedEndgame.ancestorsTracker;
  if (
    Array.isArray(v12.v12AncestorRevivalEvents) ||
    sanitizedEndgame.verifiedAncestorRevivalEvents.length > 0
  ) {
    v12.v12AncestorRevivalEvents = sanitizedEndgame.verifiedAncestorRevivalEvents;
  } else {
    v12.v12AncestorRevivalEvents = sanitizedEndgame.verifiedAncestorRevivalEvents;
  }
  if (
    Array.isArray(state.v12AncestorVictoryEvents) ||
    sanitizedEndgame.verifiedAncestorVictoryEvents.length > 0
  ) {
    state.v12AncestorVictoryEvents = sanitizedEndgame.verifiedAncestorVictoryEvents;
    evInput.hasExplicitAncestorVictoryEvents = true;
  } else {
    evInput.hasExplicitAncestorVictoryEvents = false;
  }
  evInput.altarOriginShattered = sanitizedEndgame.altarOriginShattered;
  evInput.ancestorsTracker = sanitizedEndgame.ancestorsTracker;
  evInput.ancestorVictoryEvents = sanitizedEndgame.verifiedAncestorVictoryEvents;

  // Prune uncorroborated source IDs, invalid/duplicate/orphaned research transactions & calibrate researchActionCounts
  const verified = resolveVerifiedV12AuthorityEvidence(evInput);
  if (Array.isArray(v12.daoTraceSourcesRecorded)) {
    v12.daoTraceSourcesRecorded = verified.verifiedDaoSourcesRecorded;
    evInput.daoTraceSourcesRecorded = verified.verifiedDaoSourcesRecorded;
    v12.daoTraceOverflowSourcesRecorded = sanitizeV12DaoTraceOverflowRecords(
      v12.daoTraceOverflowSourcesRecorded,
      new Set(verified.verifiedDaoSourcesRecorded)
    );
  } else {
    v12.daoTraceOverflowSourcesRecorded = [];
  }
  if (Array.isArray(v12.researchSourcesRecorded)) {
    v12.researchSourcesRecorded = verified.verifiedResearchSourcesRecorded;
    evInput.researchSourcesRecorded = verified.verifiedResearchSourcesRecorded;
  }
  const cleanTxs = verified.verifiedResearchTransactions.map((tx) => ({
    ...tx,
    deductedItems: tx.deductedItems.map((d) => ({ ...d })),
  }));
  state.v12ResearchTransactions = cleanTxs;
  v12.researchActionCounts = { ...verified.verifiedActionCounts };
  evInput.researchTransactions = cleanTxs;
  evInput.researchActionCounts = v12.researchActionCounts;
  evInput.hasExplicitResearchTransactions = true;

  const res = reconcileV12AuthorityLevelFromContext(v12.authorityLevel, evInput, true);
  v12.authorityLevel = res.level;

  // Authoritative ending resolution & migration (Step 0 -> Step 7)
  const stageDef = getCanonicalV12R29StageInfo(state);
  const authEndingRes = resolveV12AuthoritativeEndingState(v12, evInput.plotFlags, {
    saveId: typeof state.saveId === 'string' && state.saveId.trim() ? state.saveId : 'unknown_save',
    now: effectiveNow,
    currentMapId: state.currentMapId,
    hasExternalEvidence: true,
    stageId: stageDef.id,
    authorityLevel: res.level,
    primordialResearch: v12.primordialResearch,
    altarFinalBattle: v12.altarFinalBattle,
    verifiedEvidence: verified,
    defeatedBosses: evInput.defeatedBosses,
  });
  applyAuthoritativeResolutionToState(state, authEndingRes);

  // Batch4-D-B: Fail-Closed 归一化共鸣槽（基于真实道痕/权威/L1-L2/归流/炼丹凭证与真实境界，保留暂存 Mod 合法记录）
  const resonancePersistCtx: V12ResonanceVerifiedContext = {
    ...resolveV12ResonanceVerifiedContext(state),
    modEnabled: true,
  };
  v12.resonance = sanitizeV12ResonanceState(v12.resonance, resonancePersistCtx);
  v12.v12GatherResonanceProgress = sanitizeV12GatherResonanceProgress(v12.v12GatherResonanceProgress);
  v12.v12GatherResonanceSettledIds = sanitizeV12GatherResonanceSettledIds(
    v12.v12GatherResonanceSettledIds
  );
  const cleanSettledSeq = sanitizeV12GatherResonanceLastSettledSeq(
    v12.v12GatherResonanceLastSettledSeq
  );
  v12.v12GatherResonanceLastSettledSeq = cleanSettledSeq;
  v12.v12GatherResonanceNextSeq = Math.max(
    cleanSettledSeq,
    sanitizeV12GatherResonanceNextSeq(v12.v12GatherResonanceNextSeq)
  );
  v12.v12GatherResonanceLastSettledAt = sanitizeV12GatherResonanceLastSettledAt(
    v12.v12GatherResonanceLastSettledAt
  );
  v12.v12GatherOnlineLastTickAt = sanitizeV12GatherOnlineLastTickAt(
    v12.v12GatherOnlineLastTickAt
  );

  // IMPL-C: 十祖复生命运协调（到期合法复生观察 + 刷新截止合法性；幂等/只读态拒绝）
  try {
    reconcileV12AncestorRevival(state, effectiveNow);
  } catch {
    // 生命周期协调失败不得破坏既有权威协调结果；具体事务在 applyV12AncestorPermanentTermination 中 Fail-Closed
  }

  if (res.reconciled && res.reason) {
    if (!Array.isArray(v12.authorityHistory)) {
      v12.authorityHistory = [];
    }
    v12.authorityHistory.push({
      from: res.fromLevel,
      to: res.level,
      timestamp: isValidNowTimestamp(effectiveNow) ? effectiveNow : 1,
      kind: 'fail_closed_reconcile',
      reason: res.reason,
    });
    pushV12Log(state, res.reason, effectiveNow);
    return {
      reconciled: true,
      fromLevel: res.fromLevel,
      currentLevel: res.level,
      reason: res.reason,
    };
  }
  return {
    reconciled: false,
    fromLevel: res.fromLevel,
    currentLevel: res.level,
  };
}

export interface Volume12NextAuthorityCheck {
  currentLevel: Volume12AuthorityLevel;
  nextLevel: Volume12AuthorityLevel | null;
  nextSpec: Volume12AuthoritySpec | null;
  canAdvance: boolean;
  isMaxLevel: boolean;
  checklist: V12AuthorityCheckChecklistItem[];
  unmetReasons: string[];
}

export function checkV12NextAuthorityUnlock(state: GameState): Volume12NextAuthorityCheck {
  const currentLevel = normalizeV12AuthorityLevel(state.volume12?.authorityLevel);
  const curOrder = getV12AuthorityOrder(currentLevel);
  if (curOrder >= VOLUME12_AUTHORITY_LEVELS.length - 1) {
    return {
      currentLevel: 'P10',
      nextLevel: null,
      nextSpec: null,
      canAdvance: false,
      isMaxLevel: true,
      checklist: [],
      unmetReasons: [],
    };
  }

  const nextLevel = VOLUME12_AUTHORITY_LEVELS[curOrder + 1];
  const nextSpec = VOLUME12_AUTHORITY_SPECS[nextLevel];

  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29 || !state.volume12?.enteredAt) {
    return {
      currentLevel,
      nextLevel,
      nextSpec,
      canAdvance: false,
      isMaxLevel: false,
      checklist: [],
      unmetReasons: [VOLUME12_AUTHORITY_SPECS.P0.denialReason],
    };
  }

  const verifiedCheck = evaluateV12AuthorityTierEvidence(
    extractV12AuthorityEvidenceFromState(state),
    nextLevel
  );
  return {
    currentLevel,
    nextLevel,
    nextSpec,
    canAdvance: verifiedCheck.met,
    isMaxLevel: false,
    checklist: verifiedCheck.checklist,
    unmetReasons: verifiedCheck.unmetReasons,
  };
}

export interface Volume12AdvanceAuthorityResult {
  ok: boolean;
  advanced: boolean;
  previousLevel: Volume12AuthorityLevel;
  currentLevel: Volume12AuthorityLevel;
  nextLevel: Volume12AuthorityLevel | null;
  unmetReasons: string[];
  message: string;
}

/**
 * 单向权能状态机推进接口：
 * - 严格从 P0 -> P1 -> ... -> P10 每次最多 +1 级（禁止跳级、降级与直接指定目标）
 * - 达 P10 后保持幂等
 */
export function advanceV12AuthorityLevel(
  state: GameState,
  options?: { now?: number }
): Volume12AdvanceAuthorityResult {
  const v12 = ensureVolume12State(state);
  const now = options?.now !== undefined ? options.now : getDeterministicStateNow(state);
  const currentLevel = normalizeV12AuthorityLevel(v12.authorityLevel);

  if (!isValidNowTimestamp(now)) {
    return {
      ok: false,
      advanced: false,
      previousLevel: currentLevel,
      currentLevel,
      nextLevel: null,
      unmetReasons: ['系统时间参数非法，已拒绝权能晋升。'],
      message: '系统时间参数非法，已拒绝权能晋升。',
    };
  }

  const writeGate = checkGlobalSaveWriteAccess(state, now, '晋升高原权能');
  if (!writeGate.allowed) {
    return {
      ok: false,
      advanced: false,
      previousLevel: currentLevel,
      currentLevel,
      nextLevel: null,
      unmetReasons: [writeGate.reason ?? '当前存档处于全局只读终局态。'],
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
    };
  }

  // Reject arbitrary options attempting to force/skip targetLevel at runtime
  if (options && typeof options === 'object' && 'targetLevel' in options) {
    return {
      ok: false,
      advanced: false,
      previousLevel: currentLevel,
      currentLevel,
      nextLevel:
        getV12AuthorityOrder(currentLevel) < VOLUME12_AUTHORITY_LEVELS.length - 1
          ? VOLUME12_AUTHORITY_LEVELS[getV12AuthorityOrder(currentLevel) + 1]
          : null,
      unmetReasons: ['权能状态机严格限制单向 +1 步推进，禁止指定跳过或回退等级。'],
      message: '权能状态机严格限制单向 +1 步推进，禁止指定跳过或回退等级。',
    };
  }

  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29 || !v12.enteredAt) {
    return {
      ok: false,
      advanced: false,
      previousLevel: currentLevel,
      currentLevel,
      nextLevel: 'P1',
      unmetReasons: [VOLUME12_AUTHORITY_SPECS.P0.denialReason],
      message: VOLUME12_AUTHORITY_SPECS.P0.denialReason,
    };
  }

  reconcileV12AuthorityProgress(state, now);
  const verifiedCur = normalizeV12AuthorityLevel(v12.authorityLevel);
  const check = checkV12NextAuthorityUnlock(state);

  if (check.isMaxLevel || verifiedCur === 'P10') {
    const maxSpec = VOLUME12_AUTHORITY_SPECS.P10;
    return {
      ok: true,
      advanced: false,
      previousLevel: verifiedCur,
      currentLevel: 'P10',
      nextLevel: null,
      unmetReasons: [],
      message: `已达最高权能等级【${maxSpec.code} · ${maxSpec.title}】，状态保持幂等。`,
    };
  }

  if (!check.canAdvance || !check.nextLevel || !check.nextSpec) {
    return {
      ok: false,
      advanced: false,
      previousLevel: verifiedCur,
      currentLevel: verifiedCur,
      nextLevel: check.nextLevel,
      unmetReasons: check.unmetReasons,
      message: check.unmetReasons[0] ?? check.nextSpec?.denialReason ?? '暂未满足下一权能解锁条件。',
    };
  }

  const nextLevel = check.nextLevel;
  const spec = check.nextSpec;
  v12.authorityLevel = nextLevel;
  if (!Array.isArray(v12.authorityHistory)) {
    v12.authorityHistory = [];
  }
  const msg = `【高原权能晋升】${verifiedCur} -> ${nextLevel}（${spec.title}）：${spec.summary}`;
  v12.authorityHistory.push({
    from: verifiedCur,
    to: nextLevel,
    timestamp: now,
    kind: 'advance',
    reason: msg,
  });
  pushV12Log(state, msg, now);

  const followingOrder = getV12AuthorityOrder(nextLevel) + 1;
  const followingLevel =
    followingOrder < VOLUME12_AUTHORITY_LEVELS.length ? VOLUME12_AUTHORITY_LEVELS[followingOrder] : null;

  return {
    ok: true,
    advanced: true,
    previousLevel: verifiedCur,
    currentLevel: nextLevel,
    nextLevel: followingLevel,
    unmetReasons: [],
    message: msg,
  };
}

function tryAdvanceV12AuthorityStep(state: GameState, now?: number): boolean {
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29 || !state.volume12?.enteredAt) {
    return false;
  }
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const res = advanceV12AuthorityLevel(state, { now: effectiveNow });
  return res.ok && res.advanced;
}

export interface Volume12OperationAuthorityResult {
  ok: boolean;
  domain: Volume12AuthorityOperationDomain;
  targetId?: string;
  currentLevel: Volume12AuthorityLevel;
  requiredLevel: Volume12AuthorityLevel;
  reason?: string;
}

export function getRequiredV12AuthorityForOperation(
  domain: Volume12AuthorityOperationDomain,
  targetId?: string
): Volume12AuthorityLevel {
  switch (domain) {
    case 'map_travel': {
      if (!targetId) return 'P10';
      return VOLUME12_MAP_MIN_AUTHORITY[targetId] ?? (targetId.startsWith('xii_') ? 'P10' : 'P0');
    }
    case 'r29_breakthrough': {
      if (!targetId) return 'P10';
      return VOLUME12_R29_BREAKTHROUGH_MIN_AUTHORITY[targetId] ?? 'P10';
    }
    case 'research_action': {
      if (!targetId) return 'P10';
      return (
        VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY[targetId] ??
        VOLUME12_RESEARCH_MATERIAL_ACTION_MAP[targetId]?.requiredAuthority ??
        'P10'
      );
    }
    case 'exploration_node': {
      if (!targetId) return 'P10';
      if (Object.prototype.hasOwnProperty.call(VOLUME12_C05_NODE_MAP, targetId)) {
        const c05N = VOLUME12_C05_NODE_MAP[targetId];
        return (c05N?.prereqAuthority as Volume12AuthorityLevel) ?? 'P10';
      }
      if (VOLUME12_NODE_MIN_AUTHORITY[targetId]) {
        return VOLUME12_NODE_MIN_AUTHORITY[targetId];
      }
      const node = VOLUME12_NODES.find((n) => n.id === targetId);
      if (node) {
        return VOLUME12_MAP_MIN_AUTHORITY[node.mapId] ?? 'P10';
      }
      const c03Node = VOLUME12_C03_NODE_MAP[targetId];
      if (c03Node) {
        return c03Node.prerequisites.minAuthority;
      }
      const c04Node = VOLUME12_C04_NODE_MAP[targetId];
      if (c04Node) {
        return c04Node.requiredAuthority;
      }
      return targetId.startsWith('node_v12_') ? 'P10' : 'P0';
    }
    case 'puzzle': {
      if (!targetId) return 'P10';
      const puz = VOLUME12_PUZZLES[targetId];
      if (puz) {
        return VOLUME12_MAP_MIN_AUTHORITY[puz.mapId] ?? 'P10';
      }
      const c03Puz = VOLUME12_C03_PUZZLE_MAP[targetId];
      if (c03Puz) {
        return c03Puz.minAuthority;
      }
      const c04Puz = VOLUME12_C04_PUZZLE_MAP[targetId];
      if (c04Puz) {
        return VOLUME12_MAP_MIN_AUTHORITY[c04Puz.mapId] ?? 'P10';
      }
      return targetId.startsWith('puz_v12_') ? 'P10' : 'P0';
    }
    case 'quest': {
      if (!targetId) return 'P10';
      if (VOLUME12_QUEST_MIN_AUTHORITY[targetId]) {
        return VOLUME12_QUEST_MIN_AUTHORITY[targetId];
      }
      const q = VOLUME12_QUESTS.find((item) => item.id === targetId);
      if (q) {
        if (q.requiredMapId && VOLUME12_MAP_MIN_AUTHORITY[q.requiredMapId]) {
          return VOLUME12_MAP_MIN_AUTHORITY[q.requiredMapId];
        }
        return 'P0';
      }
      const c03Side = VOLUME12_C03_SIDE_QUEST_MAP[targetId];
      if (c03Side) {
        return c03Side.acceptConditions.minAuthority;
      }
      const c04Side = VOLUME12_C04_SIDE_QUEST_MAP[targetId];
      if (c04Side) {
        return c04Side.minAuthority;
      }
      return targetId.startsWith('q_v12_') ? 'P10' : 'P0';
    }
    case 'boss_combat': {
      if (!targetId) return 'P10';
      if (VOLUME12_BOSS_MIN_AUTHORITY[targetId]) {
        return VOLUME12_BOSS_MIN_AUTHORITY[targetId];
      }
      const mon = VOLUME12_MONSTERS[targetId];
      if (mon) {
        return VOLUME12_MAP_MIN_AUTHORITY[mon.mapId] ?? 'P10';
      }
      return targetId.startsWith('v12_') ? 'P10' : 'P0';
    }
    case 'altar_final':
      return VOLUME12_ALTAR_FINAL_MIN_AUTHORITY;
    case 'equipment_strengthening':
      return 'P4';
  }
}

/**
 * 第十二卷执行层集中鉴权入口（Fail-Closed）：
 * 统一用于地图切换、R29内部突破、研究动作、探索节点/谜题、第十二卷任务、首领战斗及 XII-24 终局祭坛预留接口。
 */
export function checkV12OperationAuthority(
  state: GameState,
  domain: Volume12AuthorityOperationDomain,
  targetId?: string,
  now?: number
): Volume12OperationAuthorityResult {
  const requiredLevel = getRequiredV12AuthorityForOperation(domain, targetId);
  const rawCur = normalizeV12AuthorityLevel(state.volume12?.authorityLevel);
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '第十二卷操作');
  if (!writeGate.allowed) {
    return {
      ok: false,
      domain,
      targetId,
      currentLevel: rawCur,
      requiredLevel,
      reason: writeGate.reason,
    };
  }

  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex < 29 || !state.volume12?.enteredAt) {
    return {
      ok: false,
      domain,
      targetId,
      currentLevel: rawCur,
      requiredLevel,
      reason: VOLUME12_AUTHORITY_SPECS.P0.denialReason,
    };
  }

  // Verify against continuous world evidence so spoofed in-memory high level cannot bypass gates
  const verifiedMax = computeVerifiedV12MaxAuthorityLevel(
    extractV12AuthorityEvidenceFromState(state),
    true
  );
  const effectiveLevel =
    getV12AuthorityOrder(rawCur) > getV12AuthorityOrder(verifiedMax) ? verifiedMax : rawCur;

  if (!isV12AuthorityAtLeast(effectiveLevel, requiredLevel)) {
    const reqSpec = VOLUME12_AUTHORITY_SPECS[requiredLevel];
    return {
      ok: false,
      domain,
      targetId,
      currentLevel: effectiveLevel,
      requiredLevel,
      reason: `${reqSpec.denialReason}（当前权能 ${effectiveLevel}，操作要求 ${requiredLevel}）`,
    };
  }

  if (domain === 'exploration_node' && targetId === 'node_v12_m21_deep_vein_cross_verify') {
    const overview = getV12CoreAndNetherworldOverview(state);
    const completedNodes = state.exploration?.completedNodes ?? [];
    const hasCoreL2Prereqs =
      overview.coreProgression.layer1Completed &&
      completedNodes.includes('node_v12_m20_revival_circuit_study') &&
      completedNodes.includes('node_v12_m21_consciousness_spectrum');
    if (!hasCoreL2Prereqs) {
      return {
        ok: false,
        domain,
        targetId,
        currentLevel: effectiveLevel,
        requiredLevel,
        reason: '需先完成高原核心外围 L1、XII-20 复活回路与 XII-21 意识频谱测绘。',
      };
    }
  }
  if (domain === 'exploration_node' && targetId === 'node_v12_m21_severed_vein_topology') {
    const overview = getV12CoreAndNetherworldOverview(state);
    if (!overview.coreProgression.layer2Completed) {
      return {
        ok: false,
        domain,
        targetId,
        currentLevel: effectiveLevel,
        requiredLevel,
        reason: '需先完成高原核心深层 L2 互证（node_v12_m21_deep_vein_cross_verify）。',
      };
    }
  }

  return {
    ok: true,
    domain,
    targetId,
    currentLevel: effectiveLevel,
    requiredLevel,
  };
}

/**
 * 为后续 XII-24 终极祭坛系统（Batch 4）预留的高权限查询接口（不提前实现 11 条件破除状态机）。
 */
export function checkV12AltarAuthority(
  state: GameState,
  now?: number
): Volume12OperationAuthorityResult {
  return checkV12OperationAuthority(state, 'altar_final', VOLUME12_ALTAR_FINAL_MAP_ID, now);
}

/**
 * 第十二卷配方权能与世界实证只读鉴权（D-B4-01 / D-C）：
 * 复用与 checkV12OperationAuthority 相同的真实世界证据校验，绝不修改状态。
 */
export function checkV12RecipeAuthority(
  state: GameState,
  recipe: Pick<
    CraftingRecipe,
    'id' | 'name' | 'modId' | 'requiredV12Authority' | 'requiredV12PlotFlags' | 'requiredV12CoreReturnVerified'
  >
): {
  ok: boolean;
  requiredLevel?: Volume12AuthorityLevel;
  currentLevel?: Volume12AuthorityLevel;
  reason?: string;
} {
  const needsCoreReturn =
    Boolean(recipe.requiredV12CoreReturnVerified) ||
    recipe.id === 'craft_v12_t2_nether_account_ring';
  const requiredFlags = recipe.requiredV12PlotFlags ?? [];
  if (!recipe.requiredV12Authority && requiredFlags.length === 0 && !needsCoreReturn) {
    return { ok: true };
  }
  const req = recipe.requiredV12Authority ?? 'P0';
  const rawCur = normalizeV12AuthorityLevel(state.volume12?.authorityLevel);
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex < 29 || !state.volume12?.enteredAt) {
    return {
      ok: false,
      requiredLevel: req,
      currentLevel: rawCur,
      reason: `需要进入第十二卷并取得权能 ${req}（${VOLUME12_AUTHORITY_SPECS[req].title}）方可炼制【${recipe.name}】。`,
    };
  }
  const evInput = extractV12AuthorityEvidenceFromState(state);
  const verifiedMax = computeVerifiedV12MaxAuthorityLevel(evInput, true);
  const effectiveLevel =
    getV12AuthorityOrder(rawCur) > getV12AuthorityOrder(verifiedMax) ? verifiedMax : rawCur;
  if (!isV12AuthorityAtLeast(effectiveLevel, req)) {
    const reqSpec = VOLUME12_AUTHORITY_SPECS[req];
    return {
      ok: false,
      requiredLevel: req,
      currentLevel: effectiveLevel,
      reason: `${reqSpec.denialReason}（当前权能 ${effectiveLevel}，炼制【${recipe.name}】要求 ${req}）`,
    };
  }
  const flagSet = new Set(evInput.plotFlags);
  for (const flagId of requiredFlags) {
    if (!flagSet.has(flagId)) {
      return {
        ok: false,
        requiredLevel: req,
        currentLevel: effectiveLevel,
        reason: `炼制【${recipe.name}】须先达成真实世界里程碑【${flagId}】。`,
      };
    }
  }
  if (needsCoreReturn) {
    const solvedPuzzleIds = state.exploration?.puzzles
      ? Object.entries(state.exploration.puzzles)
          .filter(([, rec]) => Boolean(rec?.solved))
          .map(([pId]) => pId)
      : [];
    const batch4CVerified = resolveVerifiedBatch4CCoreAndNetherworld({
      completedNodes: evInput.completedNodes,
      solvedPuzzleIds,
      defeatedBosses: evInput.defeatedBosses,
      plotFlags: evInput.plotFlags,
      existingCoreProgression: state.volume12?.coreProgression,
      now: getDeterministicStateNow(state),
      defaultSettledVia: 'online',
    });
    if (
      !flagSet.has('flag_v12_netherworld_returned_to_core') ||
      !batch4CVerified.netherworldDarkLine.coreReturnVerified
    ) {
      return {
        ok: false,
        requiredLevel: req,
        currentLevel: effectiveLevel,
        reason: `炼制【${recipe.name}】须先完成古地府 XII-H04 暗线归流实证（coreReturnVerified 与 flag_v12_netherworld_returned_to_core）。`,
      };
    }
  }
  return {
    ok: true,
    requiredLevel: req,
    currentLevel: effectiveLevel,
  };
}

/**
 * 第十二卷采集区域与权能只读鉴权（R-B4-02）：
 * 对齐在线 startGatheringActivity、离线 calculateAndApplyOfflineProgress 与 UI 展示。
 */
export function checkV12GatheringAccess(
  state: GameState,
  action: Pick<GatheringAction, 'id' | 'name' | 'reqMapId' | 'modId'>
): {
  ok: boolean;
  requiredLevel?: Volume12AuthorityLevel;
  currentLevel?: Volume12AuthorityLevel;
  reason?: string;
} {
  if (!action.reqMapId || !isV12Map(action.reqMapId)) {
    return { ok: true };
  }
  const requiredLevel = getRequiredV12AuthorityForOperation('map_travel', action.reqMapId);
  const rawCur = normalizeV12AuthorityLevel(state.volume12?.authorityLevel);
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex < 29 || !state.volume12?.enteredAt) {
    return {
      ok: false,
      requiredLevel,
      currentLevel: rawCur,
      reason: VOLUME12_AUTHORITY_SPECS.P0.denialReason,
    };
  }
  const verifiedMax = computeVerifiedV12MaxAuthorityLevel(
    extractV12AuthorityEvidenceFromState(state),
    true
  );
  const effectiveLevel =
    getV12AuthorityOrder(rawCur) > getV12AuthorityOrder(verifiedMax) ? verifiedMax : rawCur;
  if (!isV12AuthorityAtLeast(effectiveLevel, requiredLevel)) {
    const reqSpec = VOLUME12_AUTHORITY_SPECS[requiredLevel];
    return {
      ok: false,
      requiredLevel,
      currentLevel: effectiveLevel,
      reason: `${reqSpec.denialReason}（当前权能 ${effectiveLevel}，采集【${action.name}】要求 ${requiredLevel}）`,
    };
  }
  if (!state.unlockedMaps.includes(action.reqMapId)) {
    const mapName = MAPS[action.reqMapId]?.name ?? action.reqMapId;
    return {
      ok: false,
      requiredLevel,
      currentLevel: effectiveLevel,
      reason: `【${mapName}】尚未解锁，无法采集【${action.name}】。`,
    };
  }
  return {
    ok: true,
    requiredLevel,
    currentLevel: effectiveLevel,
  };
}

export interface Volume12AuthorityTierSummary extends Volume12AuthoritySpec {
  unlocked: boolean;
  isCurrent: boolean;
  isNextTarget: boolean;
}

export interface Volume12AuthorityOverview {
  currentLevel: Volume12AuthorityLevel;
  effectiveVerifiedLevel: Volume12AuthorityLevel;
  currentSpec: Volume12AuthoritySpec;
  nextCheck: Volume12NextAuthorityCheck;
  tiers: Volume12AuthorityTierSummary[];
  restrictedOperations: {
    label: string;
    domain: Volume12AuthorityOperationDomain;
    targetId: string;
    requiredLevel: Volume12AuthorityLevel;
    permitted: boolean;
    reason?: string;
  }[];
}

export function getV12AuthorityOverview(state: GameState): Volume12AuthorityOverview {
  const rawLevel = normalizeV12AuthorityLevel(state.volume12?.authorityLevel);
  const vMax = computeVerifiedV12MaxAuthorityLevel(
    extractV12AuthorityEvidenceFromState(state),
    Boolean(isModEnabled(state, 'perfect_zhetian') && state.volume12?.enteredAt)
  );
  const effectiveVerifiedLevel =
    getV12AuthorityOrder(rawLevel) > getV12AuthorityOrder(vMax) ? vMax : rawLevel;
  const effectiveOrder = getV12AuthorityOrder(effectiveVerifiedLevel);
  const nextCheck = checkV12NextAuthorityUnlock(state);

  const tiers: Volume12AuthorityTierSummary[] = VOLUME12_AUTHORITY_LEVELS.map((lvl) => {
    const spec = VOLUME12_AUTHORITY_SPECS[lvl];
    return {
      ...spec,
      unlocked: effectiveOrder >= spec.order && Boolean(state.volume12?.enteredAt),
      isCurrent: effectiveVerifiedLevel === lvl && Boolean(state.volume12?.enteredAt),
      isNextTarget: nextCheck.nextLevel === lvl,
    };
  });

  const restrictedProbes: { label: string; domain: Volume12AuthorityOperationDomain; targetId: string }[] = [
    { label: '高原外围通行（XII-10）', domain: 'map_travel', targetId: 'xii_m10_grey_fog_border' },
    { label: '高密度 L2 原初样本解析', domain: 'research_action', targetId: 'act_res_pri_l2_analysis' },
    { label: '古地府轮回源室与解谜（XII-H04）', domain: 'map_travel', targetId: 'xii_h04_samsara_source_chamber' },
    { label: '深阶研究合成（L2/意识/复活终裁）', domain: 'research_action', targetId: 'act_res_con_final_synthesis' },
    { label: '终极祭坛准入（XII-24）', domain: 'map_travel', targetId: 'xii_m24_primordial_ultimate_altar' },
    { label: 'R29 最高阶突破（祭道深耕）', domain: 'r29_breakthrough', targetId: 'r29_jidao_deep' },
    { label: 'XII-24 终极祭坛破源权限接口', domain: 'altar_final', targetId: VOLUME12_ALTAR_FINAL_MAP_ID },
  ];

  const restrictedOperations = restrictedProbes.map((probe) => {
    const chk = checkV12OperationAuthority(state, probe.domain, probe.targetId);
    return {
      ...probe,
      requiredLevel: chk.requiredLevel,
      permitted: chk.ok,
      reason: chk.reason,
    };
  });

  return {
    currentLevel: rawLevel,
    effectiveVerifiedLevel,
    currentSpec: VOLUME12_AUTHORITY_SPECS[effectiveVerifiedLevel],
    nextCheck,
    tiers,
    restrictedOperations,
  };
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
  evaluateV12GearMultiplier,
  evaluateV12PanelMultipliers,
  evaluateV12RealmMultiplier,
  evaluateV12SysMultiplier,
  getEffectiveRealmDisplay,
} from './v12ScalingMath';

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

  const verifiedEv = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));

  // 3. Dao Trace Insight (cross-verified)
  const trace = verifiedEv.verifiedDaoTraceInsight;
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

  // 8. Ten Fiends (cross-verified against defeatedBosses)
  if (req.minTenFiendsDefeated !== undefined) {
    const count = verifiedEv.verifiedTenFiends.length;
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
  const verifiedAnlan = verifiedEv.verifiedAnlanState;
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

  // 10. Sage Marks (cross-verified against plotFlags + originating nodes)
  if (req.minSageMarks !== undefined) {
    const cnt = verifiedEv.verifiedSageMarks.length;
    const met = cnt >= req.minSageMarks;
    checklist.push({
      label: '先贤大道印记',
      met,
      currentText: `${cnt}`,
      requiredText: `${req.minSageMarks}`,
    });
    if (!met) unmetReasons.push(`先贤印记不足：${cnt} / ${req.minSageMarks}`);
  }

  // 11. Suppressed Ancestors (cross-verified against defeatedBosses)
  if (req.minSuppressedAncestors !== undefined) {
    const cnt = verifiedEv.verifiedSuppressedAncestors.length;
    const met = cnt >= req.minSuppressedAncestors;
    checklist.push({
      label: '压制十大诡异始祖',
      met,
      currentText: `${cnt} 尊`,
      requiredText: `${req.minSuppressedAncestors} 尊`,
    });
    if (!met) unmetReasons.push(`须至少压制 ${req.minSuppressedAncestors} 尊诡异始祖（当前 ${cnt} 尊）`);
  }

  // 12. Research Retention Gate (cross-verified, preserves >=75% without auto-filling 100%)
  if (req.minAllResearchPct !== undefined) {
    const rp = verifiedEv.verifiedResearchProgress;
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

  // 13. Authority Gate (Batch 3A2: P0-P10 Fail-Closed Enforcement)
  const r29Auth = checkV12OperationAuthority(state, 'r29_breakthrough', target.targetKey ?? '');
  checklist.push({
    label: '高原权能等级',
    met: r29Auth.ok,
    currentText: r29Auth.currentLevel,
    requiredText: r29Auth.requiredLevel,
  });
  if (!r29Auth.ok) {
    unmetReasons.push(
      r29Auth.reason ?? `权限不足：该阶段突破须先取得【${r29Auth.requiredLevel}】权能。`
    );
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
  now?: number
): {
  ok: boolean;
  targetKey: string | null;
  targetLabel: string | null;
  message: string;
  unmetReasons: string[];
  realmIndex: number;
  breakdown?: Volume12PanelBreakdown;
} {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  if (!isValidNowTimestamp(effectiveNow)) {
    return {
      ok: false,
      targetKey: null,
      targetLabel: null,
      message: '系统时间参数非法，已拒绝 R29 内部突破。',
      unmetReasons: ['系统时间参数非法，已拒绝 R29 内部突破。'],
      realmIndex: state.realmIndex,
    };
  }
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, 'R29 内部蜕变');
  if (!writeGate.allowed) {
    return {
      ok: false,
      targetKey: null,
      targetLabel: null,
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
      unmetReasons: [writeGate.reason ?? '当前存档处于全局只读终局态。'],
      realmIndex: state.realmIndex,
    };
  }
  reconcileV12AuthorityProgress(state, effectiveNow);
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
  syncVolume12Progress(state, effectiveNow);

  // Recompute derived stats & restore HP / Qi cleanly
  const nextStats = computeDerivedStats(state);
  state.currentHp = nextStats.maxHp;
  state.currentQi = nextStats.maxQi;

  const multEval = evaluateV12PanelMultipliers(state);
  const msg = `【R29 内部蜕变成功】步入【${req.targetLabel}】！当前境界倍率 M_realm = ${multEval.mRealm.toFixed(2)}×，总倍率 M_panel = ${multEval.mPanel.toFixed(2)}×（基础境界仍保持 R29·仙帝底座）。`;
  pushV12Log(state, msg, effectiveNow);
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

export function getV12PassiveRealmResistance(state: GameState): number {
  if (!isModEnabled(state, 'perfect_zhetian')) return 0;
  if (state.realmIndex !== 29) return 0;
  if (state.stage !== 'immortal') return 0;
  const enteredAt = state.volume12?.enteredAt;
  if (typeof enteredAt !== 'number' || !Number.isFinite(enteredAt) || enteredAt <= 0) {
    return 0;
  }
  const { stageDef, resolutionOk } = resolveV12CanonicalStageDef(state);
  if (!resolutionOk) return 0;
  return Math.max(0, Number(stageDef.passiveCorruptionResist.toFixed(4)));
}

export function getV12ActiveCorruptionResistance(state: GameState): number {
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
  return Math.max(0, Number(resist.toFixed(4)));
}

export function getV12CorruptionResistance(state: GameState): number {
  if (!isModEnabled(state, 'perfect_zhetian')) return 0;
  const passive = getV12PassiveRealmResistance(state);
  const active = getV12ActiveCorruptionResistance(state);
  return Math.max(0, Math.min(V12_CORRUPTION_RESIST_CAP, Number((passive + active).toFixed(4))));
}

export function evaluateV12CorruptionEnvMultiplier(
  state: GameState,
  mapId: string
): {
  baseEnvMult: number;
  l1Factor: number;
  inscEnvFactor: number;
  beltEnvFactor: number;
  ringEnvFactor: number;
  calculatedEnvMult: number;
  finalEnvMult: number;
} {
  const map = VOLUME12_MAPS[mapId];
  const baseEnvMult = map?.v12CorruptionEnvMult ?? 1.0;

  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex < 29 || !state.volume12?.enteredAt) {
    const calculatedEnvMult = baseEnvMult;
    return {
      baseEnvMult,
      l1Factor: 1.0,
      inscEnvFactor: 1.0,
      beltEnvFactor: 1.0,
      ringEnvFactor: 1.0,
      calculatedEnvMult,
      finalEnvMult: Math.max(0.55, Number(calculatedEnvMult.toFixed(4))),
    };
  }

  const completedNodesSet = new Set(state.exploration?.completedNodes ?? []);
  const isCorePeripheryMap =
    mapId === 'xii_m18_myriad_emperor_bastion' || mapId === 'xii_m19_dark_stone_palaces';
  const verifiedL1Suppression =
    isCorePeripheryMap &&
    completedNodesSet.has('node_v12_m18_legion_orders_audit') &&
    completedNodesSet.has('node_v12_m18_perimeter_seal_telemetry') &&
    completedNodesSet.has('node_v12_m19_palaces_survey') &&
    completedNodesSet.has('node_v12_m19_palace_anomaly_array');
  const l1Factor = verifiedL1Suppression ? 0.75 : 1.0;

  const snap = getVerifiedV12RuntimeResonanceSnapshot(state);
  const isAmberSealMap =
    (VOLUME12_CORE_MAP_IDS as readonly string[]).includes(mapId) ||
    (VOLUME12_DARK_ALTAR_MAP_IDS as readonly string[]).includes(mapId) ||
    mapId === 'xii_h04_samsara_source_chamber';
  const inscEnvFactor =
    snap.equipped.slot_corruption === 'insc_cor_amber_seal' && isAmberSealMap ? 0.82 : 1.0;

  const beltEnvFactor = hasVerifiedV12KeyEquipment(state, 'eq_v12_t2_samsara_purify_belt')
    ? 0.9
    : 1.0;

  const isRingEnvMap =
    (VOLUME12_NETHERWORLD_MAP_IDS as readonly string[]).includes(mapId) ||
    mapId === 'xii_m20_ancestor_slumber_court' ||
    mapId === 'xii_m21_plateau_consciousness_abyss';
  const ringEnvFactor =
    hasVerifiedV12KeyEquipment(state, 'eq_v12_t2_nether_account_ring') && isRingEnvMap ? 0.92 : 1.0;

  const calculatedEnvMult =
    baseEnvMult * l1Factor * inscEnvFactor * beltEnvFactor * ringEnvFactor;
  const finalEnvMult = Math.max(0.55, Number(calculatedEnvMult.toFixed(4)));

  return {
    baseEnvMult,
    l1Factor,
    inscEnvFactor,
    beltEnvFactor,
    ringEnvFactor,
    calculatedEnvMult,
    finalEnvMult,
  };
}

export function settleV12CorruptionExposure(
  state: GameState,
  elapsedSec: number,
  mapId: string,
  options: { isOffline?: boolean; now: number; timeMode?: 'wall_clock' | 'simulated' }
): {
  delta: number;
  endCorruption: number;
  terminalTriggered: boolean;
  terminalTransitioned: boolean;
} {
  const safeCurrent = sanitizeV12CorruptionValue(state.volume12?.v12Corruption);
  if (!isValidNowTimestamp(options?.now)) {
    return {
      delta: 0,
      endCorruption: safeCurrent,
      terminalTriggered: Boolean(state.volume12?.endingLocked && state.volume12?.endingReached !== 'shatter_origin'),
      terminalTransitioned: false,
    };
  }
  const norm = ensureV12BadEndingAuthorityNormalized(state, options.now);
  if (norm.isGlobalReadOnly) {
    return {
      delta: 0,
      endCorruption: norm.resolution.sanitizedCorruption,
      terminalTriggered: true,
      terminalTransitioned: false,
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return {
      delta: 0,
      endCorruption: sanitizeV12CorruptionValue(state.volume12?.v12Corruption),
      terminalTriggered: false,
      terminalTransitioned: false,
    };
  }
  const map = VOLUME12_MAPS[mapId];
  if (!map || !Number.isFinite(elapsedSec) || elapsedSec <= 0) {
    return {
      delta: 0,
      endCorruption: sanitizeV12CorruptionValue(state.volume12.v12Corruption),
      terminalTriggered: false,
      terminalTransitioned: false,
    };
  }
  if (!options.isOffline && state.currentMapId !== mapId) {
    return {
      delta: 0,
      endCorruption: sanitizeV12CorruptionValue(state.volume12.v12Corruption),
      terminalTriggered: false,
      terminalTransitioned: false,
    };
  }
  const ratePerMin = Math.max(0, map.v12CorruptionRatePerMin ?? 0);
  if (ratePerMin <= 0) {
    return {
      delta: 0,
      endCorruption: sanitizeV12CorruptionValue(state.volume12.v12Corruption),
      terminalTriggered: false,
      terminalTransitioned: false,
    };
  }

  const resist = getV12CorruptionResistance(state);
  const { finalEnvMult: envMult } = evaluateV12CorruptionEnvMultiplier(state, mapId);
  const rawDelta = (elapsedSec / 60) * ratePerMin * (1 - resist) * envMult;
  const start = sanitizeV12CorruptionValue(state.volume12.v12Corruption);

  let nextVal = start + rawDelta;
  if (options.isOffline) {
    // Hard offline cap 60: offline AFK never triggers critical failure or bad ending
    nextVal = start < V12_CORRUPTION_OFFLINE_CAP ? Math.min(V12_CORRUPTION_OFFLINE_CAP, nextVal) : start;
  } else {
    nextVal = Math.min(100, nextVal);
  }
  nextVal = Number(nextVal.toFixed(4));
  const delta = Number((nextVal - start).toFixed(4));

  const prevWatermark =
    typeof state.volume12.v12CorruptionLastSettledAt === 'number' &&
    Number.isFinite(state.volume12.v12CorruptionLastSettledAt)
      ? state.volume12.v12CorruptionLastSettledAt
      : 0;
  let settledAtTs = options.now;
  if (!options.isOffline && options.timeMode === 'simulated') {
    const simBase =
      prevWatermark > 0
        ? prevWatermark
        : isValidNowTimestamp(state.lastSavedAt)
          ? state.lastSavedAt
          : options.now;
    settledAtTs = Math.max(options.now, simBase + Math.max(1, Math.round(elapsedSec * 1000)));
  }
  state.volume12.v12CorruptionLastSettledAt = Math.max(prevWatermark, settledAtTs);
  if (settledAtTs >= prevWatermark) {
    state.volume12.v12CorruptionLastSettledSource = options.isOffline ? 'offline' : 'online';
  }

  if (
    !options.isOffline &&
    nextVal >= V12_CORRUPTION_BAD_ENDING_THRESHOLD &&
    norm.authoritativeEnding !== 'shatter_origin'
  ) {
    const lockRes = commitV12OnlineCorruption100Lock(state, {
      settledEndCorruption: nextVal,
      mapId,
      isOffline: false,
      now: options.now,
    });
    if (!lockRes.ok) {
      state.volume12.v12Corruption = nextVal;
    }
    return {
      delta,
      endCorruption: sanitizeV12CorruptionValue(state.volume12.v12Corruption),
      terminalTriggered: lockRes.ok || state.volume12.endingLocked === true,
      terminalTransitioned: lockRes.ok,
    };
  }

  state.volume12.v12Corruption = nextVal;
  return {
    delta,
    endCorruption: nextVal,
    terminalTriggered: false,
    terminalTransitioned: false,
  };
}

export function applyV12Corruption(
  state: GameState,
  rawBaseErosion: number,
  mapId: string,
  options: { isOffline?: boolean; now: number; sourceLabel?: string }
): {
  rawDelta: number;
  netDelta: number;
  endCorruption: number;
  terminalTriggered: boolean;
  terminalTransitioned: boolean;
} {
  const safeCurrent = sanitizeV12CorruptionValue(state.volume12?.v12Corruption);
  if (!isValidNowTimestamp(options?.now)) {
    return {
      rawDelta: 0,
      netDelta: 0,
      endCorruption: safeCurrent,
      terminalTriggered: Boolean(state.volume12?.endingLocked && state.volume12?.endingReached !== 'shatter_origin'),
      terminalTransitioned: false,
    };
  }
  const norm = ensureV12BadEndingAuthorityNormalized(state, options.now);
  if (norm.isGlobalReadOnly) {
    return {
      rawDelta: 0,
      netDelta: 0,
      endCorruption: norm.resolution.sanitizedCorruption,
      terminalTriggered: true,
      terminalTransitioned: false,
    };
  }
  if (
    !isModEnabled(state, 'perfect_zhetian') ||
    !state.volume12?.enteredAt ||
    !VOLUME12_MAPS[mapId] ||
    !Number.isFinite(rawBaseErosion) ||
    rawBaseErosion <= 0
  ) {
    return {
      rawDelta: 0,
      netDelta: 0,
      endCorruption: safeCurrent,
      terminalTriggered: false,
      terminalTransitioned: false,
    };
  }
  if (!options.isOffline && state.currentMapId !== mapId) {
    return {
      rawDelta: 0,
      netDelta: 0,
      endCorruption: safeCurrent,
      terminalTriggered: false,
      terminalTransitioned: false,
    };
  }

  const resist = getV12CorruptionResistance(state);
  const netRawDelta = rawBaseErosion * (1 - resist);
  const start = sanitizeV12CorruptionValue(state.volume12.v12Corruption);
  let nextVal = start + netRawDelta;
  if (options.isOffline) {
    nextVal =
      start < V12_CORRUPTION_OFFLINE_CAP
        ? Math.min(V12_CORRUPTION_OFFLINE_CAP, nextVal)
        : start;
  } else {
    nextVal = Math.min(100, nextVal);
  }
  nextVal = Number(nextVal.toFixed(4));
  const netDelta = Number((nextVal - start).toFixed(4));

  if (
    !options.isOffline &&
    nextVal >= V12_CORRUPTION_BAD_ENDING_THRESHOLD &&
    norm.authoritativeEnding !== 'shatter_origin'
  ) {
    const lockRes = commitV12OnlineCorruption100Lock(state, {
      settledEndCorruption: nextVal,
      mapId,
      isOffline: false,
      now: options.now,
    });
    if (!lockRes.ok) {
      state.volume12.v12Corruption = nextVal;
    }
    return {
      rawDelta: rawBaseErosion,
      netDelta,
      endCorruption: sanitizeV12CorruptionValue(state.volume12.v12Corruption),
      terminalTriggered: lockRes.ok || state.volume12.endingLocked === true,
      terminalTransitioned: lockRes.ok,
    };
  }

  state.volume12.v12Corruption = nextVal;
  return {
    rawDelta: rawBaseErosion,
    netDelta,
    endCorruption: nextVal,
    terminalTriggered: false,
    terminalTransitioned: false,
  };
}

export function purifyV12CorruptionSafely(
  state: GameState,
  _amount = 40,
  _now?: number
): { ok: boolean; value: number; message: string } {
  const cur = sanitizeV12CorruptionValue(state?.volume12?.v12Corruption);
  return {
    ok: false,
    value: cur,
    message: '旧免费无限净蚀入口已在 IMPL-C 正式废止，请使用静心调息（每次降低15点侵蚀，冷却600秒）。',
  };
}

export function useV12PurificationPill(
  state: GameState,
  itemId: 'pill_v12_clear_origin_elixir' | 'pill_v12_pure_lotus_dew',
  now?: number
): {
  ok: boolean;
  message: string;
  baseCorruptionDrop?: number;
  echoBonusDrop?: number;
  baseHealHp?: number;
  beltBonusHealHp?: number;
  hpHealed?: number;
} {
  if (itemId !== 'pill_v12_clear_origin_elixir' && itemId !== 'pill_v12_pure_lotus_dew') {
    return {
      ok: false,
      message: `非法的第十二卷净蚀丹药 ID：${String(itemId)}。`,
      baseCorruptionDrop: 0,
      echoBonusDrop: 0,
      baseHealHp: 0,
      beltBonusHealHp: 0,
      hpHealed: 0,
    };
  }
  if (isV12OfflineSettlementInProgress(state)) {
    return {
      ok: false,
      message: '离线结算期间严禁自动或代用净蚀丹药。',
      baseCorruptionDrop: 0,
      echoBonusDrop: 0,
      baseHealHp: 0,
      beltBonusHealHp: 0,
      hpHealed: 0,
    };
  }
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '服食净蚀丹药');
  if (!writeGate.allowed) {
    return {
      ok: false,
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
      baseCorruptionDrop: 0,
      echoBonusDrop: 0,
      baseHealHp: 0,
      beltBonusHealHp: 0,
      hpHealed: 0,
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12) {
    return {
      ok: false,
      message: '第十二卷尚未开启。',
      baseCorruptionDrop: 0,
      echoBonusDrop: 0,
      baseHealHp: 0,
      beltBonusHealHp: 0,
      hpHealed: 0,
    };
  }
  const itemDef = ITEMS[itemId];
  if (!itemDef || !itemDef.consumeEffect) {
    return {
      ok: false,
      message: `未找到合法的第十二卷净蚀丹药定义：${itemId}。`,
      baseCorruptionDrop: 0,
      echoBonusDrop: 0,
      baseHealHp: 0,
      beltBonusHealHp: 0,
      hpHealed: 0,
    };
  }
  if (getItemCount(state, itemId) < 1) {
    return {
      ok: false,
      message: `背包中缺少【${itemDef.name}】。`,
      baseCorruptionDrop: 0,
      echoBonusDrop: 0,
      baseHealHp: 0,
      beltBonusHealHp: 0,
      hpHealed: 0,
    };
  }

  // Pre-compute derived maxHp and base heal before deducting inventory so settlement cannot fail half-way.
  const baseDrop = itemId === 'pill_v12_pure_lotus_dew' ? 65 : 40;
  const snap = getVerifiedV12RuntimeResonanceSnapshot(state);
  const echoBonusDrop = snap.equipped.slot_corruption === 'insc_cor_elixir_echo' ? 8 : 0;
  const totalDrop = baseDrop + echoBonusDrop;

  const rawBaseHeal = itemDef.consumeEffect.healHp ?? 0;
  const configuredBaseHealHp =
    Number.isFinite(rawBaseHeal) && rawBaseHeal > 0 ? Math.floor(rawBaseHeal) : 0;
  const beltEquipped = hasVerifiedV12KeyEquipment(state, 'eq_v12_t2_samsara_purify_belt');
  const derived = computeDerivedStats(state);
  const maxHp = Math.max(0, Math.floor(Number.isFinite(derived.maxHp) ? derived.maxHp : 0));
  const configuredBeltBonusHealHp =
    beltEquipped && maxHp > 0 ? Math.max(1, Math.round(maxHp * 0.05)) : 0;

  const deducted = removeItemFromInventory(state, itemId, 1);
  if (!deducted) {
    return {
      ok: false,
      message: `扣除【${itemDef.name}】失败。`,
      baseCorruptionDrop: 0,
      echoBonusDrop: 0,
      baseHealHp: 0,
      beltBonusHealHp: 0,
      hpHealed: 0,
    };
  }

  const cur = sanitizeV12CorruptionValue(state.volume12.v12Corruption);
  state.volume12.v12Corruption = Math.max(0, Number((cur - totalDrop).toFixed(2)));

  let hpHealed = 0;
  let actualBaseHealHp = 0;
  let actualBeltBonusHealHp = 0;
  if (maxHp > 0 && (configuredBaseHealHp > 0 || configuredBeltBonusHealHp > 0)) {
    const baseHp = Number.isFinite(state.currentHp) ? Math.max(0, state.currentHp) : 0;
    const totalRawHeal = configuredBaseHealHp + configuredBeltBonusHealHp;
    const nextHp = baseHp >= maxHp ? maxHp : Math.min(maxHp, baseHp + totalRawHeal);
    hpHealed = Math.max(0, nextHp - baseHp);
    if (configuredBeltBonusHealHp <= 0) {
      actualBaseHealHp = hpHealed;
      actualBeltBonusHealHp = 0;
    } else {
      actualBaseHealHp = Math.min(hpHealed, configuredBaseHealHp);
      actualBeltBonusHealHp = Math.max(0, hpHealed - actualBaseHealHp);
    }
    state.currentHp = nextHp;
  }

  const extras: string[] = [];
  if (echoBonusDrop > 0) extras.push(`清源回甘印额外清降 ${echoBonusDrop} 点`);
  if (hpHealed > 0) {
    if (actualBeltBonusHealHp > 0) {
      extras.push(
        `丹药基础回血 +${formatCompactCn(actualBaseHealHp)}，净世束心带额外稳固气血 +${formatCompactCn(actualBeltBonusHealHp)}`
      );
    } else {
      extras.push(`恢复气血 +${formatCompactCn(hpHealed)}`);
    }
  }
  const extraSuffix = extras.length > 0 ? `（${extras.join('，')}）` : '';
  const msg = `服食【${itemDef.name}】，驱散 ${totalDrop} 点侵蚀${extraSuffix}，当前侵蚀：${state.volume12.v12Corruption.toFixed(1)}。`;
  pushV12Log(state, msg, effectiveNow);
  return {
    ok: true,
    message: msg,
    baseCorruptionDrop: baseDrop,
    echoBonusDrop,
    baseHealHp: actualBaseHealHp,
    beltBonusHealHp: actualBeltBonusHealHp,
    hpHealed,
  };
}

// =========================================================================
// Ten Fiends, Anlan 2-Phase, Ten Ancestors Revival & XII-24 Final Altar Battle
// =========================================================================

function isV12TrueAncestorTerminationEvidenceValid(state: GameState): boolean {
  const v12 = state.volume12;
  if (!v12) return false;
  const battle = v12.altarFinalBattle;
  const flags = state.lore?.plotFlags ?? [];
  const bosses = state.defeatedBosses ?? [];
  return (
    Boolean(v12.primordialResearch?.revivalMechanismCracked) &&
    Boolean(v12.primordialResearch?.plateauConsciousnessStudied) &&
    flags.includes('flag_v12_altar_origin_shattered') &&
    Boolean(battle?.ancestorsTerminated) &&
    Boolean(battle?.tenAncestorsDefeatedInFinal) &&
    Boolean(battle?.playerDeliveredFinalShatter) &&
    Array.isArray(battle?.nodesRemaining) &&
    battle.nodesRemaining.every((rem) => !rem) &&
    bosses.includes('v12_boss_plateau_consciousness') &&
    VOLUME12_ANCESTOR_BOSS_IDS.every((id) => bosses.includes(id))
  );
}

export interface Volume12RecordVictoryOptions {
  victoryEventId?: string;
  victorySource?: 'online_combat' | 'offline_combat';
}

export function recordV12CombatVictory(
  state: GameState,
  monsterId: string,
  now?: number,
  options?: Volume12RecordVictoryOptions
): void {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  if (!checkGlobalSaveWriteAccess(state, effectiveNow, '记录第十二卷首领胜果').allowed) {
    return;
  }
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const v12 = state.volume12;
  if (!v12) return;
  const monsterDef = VOLUME12_MONSTERS[monsterId];
  if (!monsterDef || !monsterDef.isV12PlateauEntity) return;
  if (!(state.defeatedBosses ?? []).includes(monsterId)) return;
  const codexKills = Math.max(0, Math.floor(Number(state.codex?.monsters?.[monsterId]) || 0));
  if (codexKills < 1) return;
  if (
    isV12OnlineOnlyEndgameTarget(monsterDef.mapId, monsterId, monsterDef.mapId) &&
    (state.currentMapId !== VOLUME12_ALTAR_FINAL_MAP_ID || options?.victorySource === 'offline_combat')
  ) {
    return;
  }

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
    const existingEvents = sanitizeV12AncestorVictoryEvents(state.v12AncestorVictoryEvents);
    const verifiedBefore = resolveVerifiedV12AncestorVictoryEvents(
      existingEvents,
      state.defeatedBosses ?? [],
      state.codex?.monsters
    );
    const eventsForAncestor = verifiedBefore.filter((e) => e.ancestorId === monsterId);
    const prevRaw = v12.ancestorsTracker[monsterId];
    const prevSuppressed = Math.max(0, Math.floor(Number(prevRaw?.suppressedCount) || 0));
    const prevObserved = Math.max(0, Math.floor(Number(prevRaw?.revivalObservedCount) || 0));
    const prevBaseline = Math.max(0, Math.floor(Number(prevRaw?.baselineSuppressedCount) || 0));
    const prevCycle = Math.max(0, Math.floor(Number(prevRaw?.revivalObservedCycle) || 0));
    const cur: Volume12AncestorRecord = {
      suppressedCount: prevSuppressed,
      revivalObservedCount: prevObserved,
      permanentlyTerminated: Boolean(prevRaw?.permanentlyTerminated),
      lifecycleVersion: 2,
      legacyRevivalObservedCount: Math.max(
        0,
        Math.floor(Number(prevRaw?.legacyRevivalObservedCount) || 0)
      ),
      baselineSuppressedCount: prevBaseline,
      revivalObservedCycle: prevCycle,
      ...(typeof prevRaw?.lastSuppressionAt === 'number' && Number.isFinite(prevRaw.lastSuppressionAt)
        ? { lastSuppressionAt: Math.floor(prevRaw.lastSuppressionAt) }
        : {}),
      ...(typeof prevRaw?.lastObservedRespawnKey === 'number' &&
      Number.isFinite(prevRaw.lastObservedRespawnKey)
        ? { lastObservedRespawnKey: Math.floor(prevRaw.lastObservedRespawnKey) }
        : {}),
      ...(typeof prevRaw?.permanentlyTerminatedAt === 'number' &&
      Number.isFinite(prevRaw.permanentlyTerminatedAt)
        ? { permanentlyTerminatedAt: Math.floor(prevRaw.permanentlyTerminatedAt) }
        : {}),
    };

    if (!cur.permanentlyTerminated) {
      const hasExplicitEventId =
        typeof options?.victoryEventId === 'string' && options.victoryEventId.trim().length > 0;
      const targetEventId = hasExplicitEventId
        ? options!.victoryEventId!.trim()
        : `v12_fallback_first_${monsterId}`;

      const duplicateEvent =
        existingEvents.some((e) => e.eventId === targetEventId) ||
        eventsForAncestor.some((e) => e.eventId === targetEventId);
      const fallbackBlocked =
        !hasExplicitEventId && (eventsForAncestor.length >= 1 || prevSuppressed >= 1);

      // IMPL-C: 首次压制与重复压制严格区分；重复击败必须发生在上一个压制周期合法复生观察之后
      const priorSuppressionForLifecycle = Math.max(prevSuppressed, prevBaseline);
      const isFirstVictory = eventsForAncestor.length === 0 && priorSuppressionForLifecycle === 0;
      const priorObservedFloor = Math.max(prevObserved, prevBaseline);
      const repeatLegallyRevived =
        !isFirstVictory && prevSuppressed >= 1 && priorObservedFloor >= prevSuppressed;

      const canRecord =
        !duplicateEvent &&
        !fallbackBlocked &&
        eventsForAncestor.length < codexKills &&
        (isFirstVictory || repeatLegallyRevived);

      if (canRecord) {
        const safeNow = isValidNowTimestamp(effectiveNow)
          ? effectiveNow
          : getDeterministicStateNow(state);
        const cycle = isFirstVictory ? 1 : Math.max(1, prevSuppressed + 1);
        const newEv: Volume12AncestorVictoryEvent = {
          eventId: targetEventId,
          ancestorId: monsterId,
          source: options?.victorySource ?? 'online_combat',
          timestamp: safeNow,
          cycle,
          revivalCycleConfirmed: !isFirstVictory,
        };
        state.v12AncestorVictoryEvents = [...existingEvents, newEv];
        cur.suppressedCount = Math.min(
          codexKills,
          Math.max(prevSuppressed + 1, eventsForAncestor.length + 1)
        );
        cur.lifecycleVersion = 2;
        cur.baselineSuppressedCount = prevBaseline;
        cur.lastSuppressionAt = safeNow;
        // WP-C04: 击败本身绝不增加 revivalObservedCount（仅合法复生到期协调增加）
        if (isV12TrueAncestorTerminationEvidenceValid(state)) {
          cur.permanentlyTerminated = true;
          cur.permanentlyTerminatedAt = safeNow;
        } else {
          cur.permanentlyTerminated = false;
        }
      } else if (!isV12TrueAncestorTerminationEvidenceValid(state)) {
        cur.permanentlyTerminated = false;
      }
    }
    v12.ancestorsTracker[monsterId] = cur;
  }

  if (monsterId === 'v12_boss_plateau_consciousness') {
    const battle = v12.altarFinalBattle;
    const readiness = evaluateV12ShatterOriginReadiness(state);
    if (
      Boolean(battle?.active) &&
      state.currentMapId === VOLUME12_ALTAR_FINAL_MAP_ID &&
      readiness.readyForFinalBoss
    ) {
      battle.tenAncestorsDefeatedInFinal = true;
      battle.playerDeliveredFinalShatter = true;
    }
  }

  // Stage XII-CONTENT-04-IMPL-B: Record independent chapter challenge progress on final legal defeat
  for (const chCfg of VOLUME12_C04_CHAPTER_CHALLENGES) {
    if (!chCfg.targetMonsterIds.includes(monsterId)) continue;
    if (!v12.c04ChapterChallenges) v12.c04ChapterChallenges = {};
    const cur = v12.c04ChapterChallenges[chCfg.challengeId] ?? {
      challengeId: chCfg.challengeId,
      defeatedMonsters: {},
      cleared: false,
    };
    const nextKills = Math.min(codexKills, (cur.defeatedMonsters[monsterId] ?? 0) + 1);
    cur.defeatedMonsters[monsterId] = Math.max(1, nextKills);
    const reqCount = chCfg.requiredCount ?? chCfg.targetMonsterIds.length;
    const distinctCleared = chCfg.targetMonsterIds.filter(
      (id) => (cur.defeatedMonsters[id] ?? 0) > 0
    ).length;
    if (distinctCleared >= reqCount && !cur.cleared) {
      cur.cleared = true;
      cur.clearedAt = isValidNowTimestamp(effectiveNow)
        ? Math.floor(effectiveNow)
        : getDeterministicStateNow(state);
    }
    v12.c04ChapterChallenges[chCfg.challengeId] = cur;
  }

  // Stage XII-BATCH3-3A1: Settle one-time boss victory Dao Trace & Research rewards (idempotent)
  const bossSettledVia: 'online' | 'offline' =
    options?.victorySource === 'offline_combat' ? 'offline' : 'online';
  settleV12BossVictoryRewards(state, monsterId, { now, settledVia: bossSettledVia });
}

export interface Volume12ShatterOriginCondition {
  id:
    | 'C01_V12_AND_R29'
    | 'C02_R29_JIDAO_DEEP'
    | 'C03_AUTHORITY_P10'
    | 'C04_DAO_TRACE_150'
    | 'C05_RESEARCH_CONSCIOUSNESS_100'
    | 'C06_RESEARCH_PRIMORDIAL_100'
    | 'C07_RESEARCH_REVIVAL_100'
    | 'C08_TEN_FIENDS_10'
    | 'C09_ANLAN_ALL_CLEARED'
    | 'C10_SAGE_MARKS_AND_ROUTE'
    | 'C11_ALTAR_NODES_AND_FINAL_BOSS';
  label: string;
  met: boolean;
  currentText: string;
  requiredText: string;
  reason?: string;
}

export interface Volume12ShatterOriginReadiness {
  ready: boolean;
  readyForAltarTrigger: boolean;
  readyForFinalBoss: boolean;
  endingBlockedByIrreversibleState: boolean;
  currentEnding: Volume12EndingType;
  conditions: Volume12ShatterOriginCondition[];
  unmetReasons: string[];
}

/**
 * 第十二卷真结局【永久破源（shatter_origin）】11 项冻结条件统一只读评估器（Fail-Closed）：
 * 所有条件均核验连续世界/战斗实证，绝不信任未证实 UI 布尔值。
 */
export function evaluateV12ShatterOriginReadiness(state: GameState): Volume12ShatterOriginReadiness {
  const v12 = state.volume12;
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const realmR29 = state.realmIndex === 29;
  const entered = Boolean(v12?.enteredAt);
  const currentEnding = normalizeV12EndingType(v12?.endingReached);
  const irreversibleLocked =
    currentEnding === 'corruption_ending' || currentEnding === 'shatter_origin';

  const stageDef = getCanonicalV12R29StageInfo(state);
  const altarAuth = checkV12AltarAuthority(state);
  const flags = state.lore?.plotFlags ?? [];
  const bosses = state.defeatedBosses ?? [];

  const evInput = v12 ? extractV12AuthorityEvidenceFromState(state) : null;
  const verified = evInput ? resolveVerifiedV12AuthorityEvidence(evInput) : null;

  const battle = v12?.altarFinalBattle;
  const nodesRemaining = Array.isArray(battle?.nodesRemaining) && battle.nodesRemaining.length === 4
    ? battle.nodesRemaining
    : [true, true, true, true];
  const brokenNodeCount = nodesRemaining.filter((rem) => !rem).length;
  const allNodesDestroyed = brokenNodeCount === 4 && flags.includes('flag_v12_altar_origin_shattered');
  const suppressedCount = verified?.verifiedSuppressedAncestors.length ?? 0;
  const plateauBossDefeated = bosses.includes('v12_boss_plateau_consciousness');
  const finalShatterDelivered =
    Boolean(battle?.tenAncestorsDefeatedInFinal) && Boolean(battle?.playerDeliveredFinalShatter);

  const c1 = modActive && realmR29 && entered;
  const c2 = Boolean(v12?.enteredAt) && stageDef.id === 'r29_jidao_deep';
  const c3 = altarAuth.ok;
  const dao = verified?.verifiedDaoTraceInsight ?? 0;
  const c4 = dao >= VOLUME12_DAO_TRACE_MAX;

  const conPct = verified?.verifiedResearchProgress.consciousnessPct ?? 0;
  const priPct = verified?.verifiedResearchProgress.primordialPct ?? 0;
  const revPct = verified?.verifiedResearchProgress.revivalPct ?? 0;

  const c5 =
    conPct >= 100 &&
    Boolean(v12?.primordialResearch?.plateauConsciousnessStudied) &&
    Boolean(v12?.primordialResearch?.consciousnessInterferenceBlocked) &&
    flags.includes('flag_v12_plateau_consciousness_studied') &&
    flags.includes('flag_v12_consciousness_interference_blocked');
  const c6 = priPct >= 100;
  const c7 =
    revPct >= 100 &&
    Boolean(v12?.primordialResearch?.revivalMechanismCracked) &&
    (flags.includes('flag_v12_revival_mechanism_cracked') ||
      flags.includes('flag_v12_revival_research_done'));

  const fiendsCount = verified?.verifiedTenFiends.length ?? 0;
  const c8 = fiendsCount >= VOLUME12_TEN_FIEND_IDS.length;

  const anlan = verified?.verifiedAnlanState;
  const c9 = Boolean(
    anlan?.xiandiDefeated &&
      anlan?.jidaoDefeated &&
      anlan?.darkMarkObtained &&
      anlan?.altarProtectorCleared
  );

  const sageCount = verified?.verifiedSageMarks.length ?? 0;
  const c10 = sageCount >= 6;

  const c11 =
    suppressedCount >= VOLUME12_ANCESTOR_BOSS_IDS.length &&
    allNodesDestroyed &&
    plateauBossDefeated &&
    finalShatterDelivered;

  const conditions: Volume12ShatterOriginCondition[] = [
    {
      id: 'C01_V12_AND_R29',
      label: '① 启用《完美遮天》且踏入 R29 第十二卷高原',
      met: c1,
      currentText: c1 ? '已开启' : '未开启',
      requiredText: 'Mod ON · R29 · 已入高原',
      ...(!c1 ? { reason: '须启用《完美遮天》Mod、达到仙帝境（R29）并已踏入第十二卷。' } : {}),
    },
    {
      id: 'C02_R29_JIDAO_DEEP',
      label: '② R29 内部阶段达至【祭道深耕】',
      met: c2,
      currentText: stageDef.label,
      requiredText: '祭道深耕（r29_jidao_deep）',
      ...(!c2 ? { reason: `须突破至【祭道深耕】（当前：${stageDef.label}）。` } : {}),
    },
    {
      id: 'C03_AUTHORITY_P10',
      label: '③ 高原权能达到实证 P10',
      met: c3,
      currentText: altarAuth.currentLevel,
      requiredText: 'P10',
      ...(!c3 ? { reason: altarAuth.reason ?? '须完成连续实证并晋升至 P10 权能。' } : {}),
    },
    {
      id: 'C04_DAO_TRACE_150',
      label: '④ 可验证道痕感悟满盈',
      met: c4,
      currentText: `${dao} / ${VOLUME12_DAO_TRACE_MAX}`,
      requiredText: `${VOLUME12_DAO_TRACE_MAX} / ${VOLUME12_DAO_TRACE_MAX}`,
      ...(!c4 ? { reason: `可验证道痕感悟须达到 ${VOLUME12_DAO_TRACE_MAX}（当前 ${dao}）。` } : {}),
    },
    {
      id: 'C05_RESEARCH_CONSCIOUSNESS_100',
      label: '⑤ 高原意识研究与意识阻断 100%',
      met: c5,
      currentText: `${conPct}%`,
      requiredText: '100% + 频谱/阻断实证',
      ...(!c5 ? { reason: `高原意识研究须实证达 100% 并完成 XII-21/XII-24 阻断推演（当前 ${conPct}%）。` } : {}),
    },
    {
      id: 'C06_RESEARCH_PRIMORDIAL_100',
      label: '⑥ 原初本质研究 100%',
      met: c6,
      currentText: `${priPct}%`,
      requiredText: '100%',
      ...(!c6 ? { reason: `原初本质研究须实证达 100%（当前 ${priPct}%）。` } : {}),
    },
    {
      id: 'C07_RESEARCH_REVIVAL_100',
      label: '⑦ 始祖复活机制研究 100%',
      met: c7,
      currentText: `${revPct}%`,
      requiredText: '100% + 复活机制破解实证',
      ...(!c7 ? { reason: `复活机制研究须实证达 100% 并破解回路（当前 ${revPct}%）。` } : {}),
    },
    {
      id: 'C08_TEN_FIENDS_10',
      label: '⑧ 十凶全数实证伏诛',
      met: c8,
      currentText: `${fiendsCount} / ${VOLUME12_TEN_FIEND_IDS.length}`,
      requiredText: `${VOLUME12_TEN_FIEND_IDS.length} / ${VOLUME12_TEN_FIEND_IDS.length}`,
      ...(!c8 ? { reason: `须实证击败全部十凶（当前 ${fiendsCount} / ${VOLUME12_TEN_FIEND_IDS.length}）。` } : {}),
    },
    {
      id: 'C09_ANLAN_ALL_CLEARED',
      label: '⑨ 安澜双阶段、黑暗烙印与护道化身全清',
      met: c9,
      currentText: c9 ? '全数完成' : '未完成',
      requiredText: '仙帝阶段+祭道阶段+暗印+祭坛护道',
      ...(!c9 ? { reason: '须完成安澜两阶段、祭坛护道化身及暗之印记实证。' } : {}),
    },
    {
      id: 'C10_SAGE_MARKS_AND_ROUTE',
      label: '⑩ 六大先贤实证印记集齐',
      met: c10,
      currentText: `${sageCount} / 6`,
      requiredText: '6 / 6',
      ...(!c10 ? { reason: `须集齐全部 6 枚实证先贤印记（当前 ${sageCount} / 6）。` } : {}),
    },
    {
      id: 'C11_ALTAR_NODES_AND_FINAL_BOSS',
      label: '⑪ 十祖实证压制 + 击碎 4 枚本源节点 + 在线斩破【高原意识】',
      met: c11,
      currentText: `始祖 ${suppressedCount}/10 · 节点 ${brokenNodeCount}/4 · 终局战 ${plateauBossDefeated && finalShatterDelivered ? '已斩破' : '未斩破'}`,
      requiredText: '10/10 始祖 + 4/4 节点 + 在线击败高原意识',
      ...(!c11
        ? {
            reason:
              suppressedCount < 10
                ? `须实证压制全部 10 尊诡异始祖（当前 ${suppressedCount}/10）。`
                : !allNodesDestroyed
                  ? `须在 XII-24 击碎全部 4 枚本源节点（已碎 ${brokenNodeCount}/4）。`
                  : '须在 XII-24 终局决战中在线击败【高原意识】完成破源一击。',
          }
        : {}),
    },
  ];

  const unmetReasons = conditions.filter((c) => !c.met && c.reason).map((c) => c.reason!);
  const ready = conditions.every((c) => c.met);
  const readyForAltarTrigger =
    c1 && c2 && c3 && c4 && c5 && c6 && c7 && c8 && c9 && c10 &&
    suppressedCount >= VOLUME12_ANCESTOR_BOSS_IDS.length;
  const readyForFinalBoss = readyForAltarTrigger && allNodesDestroyed;

  return {
    ready,
    readyForAltarTrigger,
    readyForFinalBoss,
    endingBlockedByIrreversibleState: irreversibleLocked,
    currentEnding,
    conditions,
    unmetReasons,
  };
}

export interface Volume12CopperCoffinLordUnlockStatus {
  unlocked: boolean;
  unlockedViaBeyondJidao: boolean;
  unlockedViaV12TrueEnding: boolean;
  beyondJidaoMissing: string[];
  v12MissingReason?: string;
}

/**
 * 铜棺之主挑战前置 OR 门控（P1-05）：
 * 满足以下任意一条即可解锁挑战资格（仅授予挑战资格，严禁自动破境/代战）：
 * - 分支 A：击败全部 BEYOND_JIDAO_TIER 首领（beyond_dao_1..10）
 * - 分支 B：完成第十二卷真结局【永久破源（shatter_origin）】且 11 项条件实证完备
 */
export function checkV12CopperCoffinLordUnlock(
  state: GameState
): Volume12CopperCoffinLordUnlockStatus {
  const defeated = state.defeatedBosses ?? [];
  const beyondJidaoMissing = ENDGAME_TIER_BOSS_IDS.beyond_jidao.filter(
    (id) => !defeated.includes(id)
  );
  const unlockedViaBeyondJidao = beyondJidaoMissing.length === 0;

  let unlockedViaV12TrueEnding = false;
  let v12MissingReason: string | undefined;
  if (isModEnabled(state, 'perfect_zhetian') && state.volume12?.enteredAt) {
    const curEnding = normalizeV12EndingType(state.volume12.endingReached);
    const hasEndingFlag = (state.lore?.plotFlags ?? []).includes('flag_v12_ending_shatter_origin');
    const readiness = evaluateV12ShatterOriginReadiness(state);
    if (curEnding === 'shatter_origin' && hasEndingFlag && readiness.ready) {
      unlockedViaV12TrueEnding = true;
    } else if (curEnding === 'corruption_ending') {
      v12MissingReason = '当前处于【侵蚀堕化（corruption_ending）】不可逆坏结局，无法通过真结局线解锁铜棺之主。';
    } else {
      v12MissingReason =
        readiness.unmetReasons[0] ?? '须正式达成第十二卷真结局【永久破源（shatter_origin）】。';
    }
  } else {
    v12MissingReason = '须开启《完美遮天》Mod 并达成第十二卷真结局，或击败全部十尊祭道之上源主。';
  }

  return {
    unlocked: unlockedViaBeyondJidao || unlockedViaV12TrueEnding,
    unlockedViaBeyondJidao,
    unlockedViaV12TrueEnding,
    beyondJidaoMissing,
    ...(!unlockedViaBeyondJidao && !unlockedViaV12TrueEnding ? { v12MissingReason } : {}),
  };
}

export function triggerAltarFinalBattle(
  state: GameState,
  route: 'force' | 'sages',
  now?: number
): { ok: boolean; message: string } {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '开启终局祭坛决战');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { ok: false, message: '第十二卷尚未开启。' };
  }
  reconcileV12AuthorityProgress(state, effectiveNow);
  const v12 = state.volume12;
  const curEnding = normalizeV12EndingType(v12.endingReached);
  if (curEnding !== 'none' && isV12EndingIrreversible(curEnding)) {
    return {
      ok: false,
      message: `已达成不可逆结局【${VOLUME12_ENDING_RULES[curEnding]?.label ?? curEnding}】，无法重新开启 XII-24 终局决战。`,
    };
  }
  const altarAuth = checkV12OperationAuthority(state, 'altar_final', VOLUME12_ALTAR_FINAL_MAP_ID, effectiveNow);
  if (!altarAuth.ok) {
    return { ok: false, message: altarAuth.reason ?? '需具备实证 P10 权能方可启动 XII-24 终局祭坛战斗。' };
  }
  const readiness = evaluateV12ShatterOriginReadiness(state);
  if (!readiness.readyForAltarTrigger) {
    const preReason =
      readiness.conditions.slice(0, 10).find((c) => !c.met && c.reason)?.reason ??
      readiness.unmetReasons[0] ??
      '须完成 C01–C10 全部前置实证条件（P10、祭道深耕、150 道痕、三线研究 100%、十凶、安澜、六印、十祖），方可开启 XII-24 终局祭坛战斗。';
    return { ok: false, message: preReason };
  }
  if (!state.unlockedMaps.includes(VOLUME12_ALTAR_FINAL_MAP_ID)) {
    return { ok: false, message: '需先解锁【XII-24 原初终极祭坛】方能触发终局决战。' };
  }
  if (state.currentMapId !== VOLUME12_ALTAR_FINAL_MAP_ID) {
    return { ok: false, message: '请先前往【XII-24 原初终极祭坛】，再主动开启最终祭坛战斗。' };
  }

  const verifiedEv = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
  v12.tenFiendsDefeated = verifiedEv.verifiedTenFiends;
  v12.sageMarks = verifiedEv.verifiedSageMarks;
  if (route === 'sages' && verifiedEv.verifiedSageMarks.length < 6) {
    return {
      ok: false,
      message: `需集齐 6 枚实证先贤印记方可发动【路线B·借先贤之力】破局（当前 ${verifiedEv.verifiedSageMarks.length} / 6）。`,
    };
  }

  const flags = state.lore?.plotFlags ?? [];
  const studiedOk =
    v12.primordialResearch.plateauConsciousnessStudied &&
    flags.includes('flag_v12_plateau_consciousness_studied');
  const crackedOk =
    v12.primordialResearch.revivalMechanismCracked &&
    (flags.includes('flag_v12_revival_mechanism_cracked') ||
      flags.includes('flag_v12_revival_research_done'));
  const interferenceBlockedOk =
    v12.primordialResearch.consciousnessInterferenceBlocked &&
    flags.includes('flag_v12_consciousness_interference_blocked');

  const breakWindow =
    studiedOk && crackedOk
      ? route === 'sages'
        ? V12_ALTAR_SAGES_WINDOW_SEC
        : V12_ALTAR_FORCE_WINDOW_SEC
      : 0;
  const existingBattle = v12.altarFinalBattle;
  const prevNodesRemaining = existingBattle?.nodesRemaining ?? [true, true, true, true];
  const prevExtended = existingBattle?.nodeWindowExtended ?? [false, false, false, false];
  const nodeWindowExtended: [boolean, boolean, boolean, boolean] = [0, 1, 2, 3].map(
    (i) => Boolean(prevExtended[i]) && !prevNodesRemaining[i]
  ) as [boolean, boolean, boolean, boolean];

  v12.altarFinalBattle = {
    ...existingBattle,
    active: true,
    route,
    interferenceBlocked: interferenceBlockedOk,
    sourceBreakWindowSec: breakWindow,
    triggeredAt: effectiveNow,
    previousSafeReturnMapId: 'xii_m22_myriad_ancestor_altar_periphery',
    nodeWindowExtended,
    sageReopenUsedCount: Math.min(
      V12_ALTAR_SAGE_REOPEN_MAX_USES,
      Math.max(
        Math.floor(Number(existingBattle?.sageReopenUsedCount) || 0),
        (existingBattle?.sageReopenEventIds ?? []).length
      )
    ),
    sageReopenEventIds: [...(existingBattle?.sageReopenEventIds ?? [])],
    windowReopenCooldownSec: Math.max(0, Number(existingBattle?.windowReopenCooldownSec) || 0),
    windowLastTickAt: effectiveNow,
    windowCloseCounterCount: Math.max(0, Math.floor(Number(existingBattle?.windowCloseCounterCount) || 0)),
  };
  const msg = `【原初终极祭坛决战启动（${route === 'sages' ? '路线B·先贤共鸣' : '路线A·强攻破源'}）】进入独立终局战斗状态，开启 ${breakWindow}s 破源窗口！`;
  pushV12Log(state, msg, effectiveNow);
  return { ok: true, message: msg };
}

export function retreatAltarFinalBattle(
  state: GameState,
  now?: number
): { ok: boolean; message: string } {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '撤出终局祭坛战斗');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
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
  pushV12Log(state, msg, effectiveNow);
  return { ok: true, message: msg };
}

export interface AltarBreakWindowAdvanceResult {
  ticked: boolean;
  windowClosedThisTick: boolean;
  prevWindowSec: number;
  nextWindowSec: number;
  counterDamage: number;
  nodesRecoveredCount: number;
}

/**
 * 权威推进 XII-24 终局祭坛破源窗口计时（在线与离线统一规则）：
 * - 仅在激活状态且处于 XII-24（或显式传入 inActiveBattleOverride）时递减；
 * - sourceBreakWindowSec = max(0, sourceBreakWindowSec - dt)；
 * - 窗口由正转零瞬间触发高原意识反制（恢复 99.9% 本源干扰、未碎节点 +10% 修复、在战高原意识补 15% 护盾、施加 8% 震荡反击），
 *   同时保留已破坏节点与已消耗的先贤共鸣重开次数。
 */
export function advanceAltarBreakWindow(
  state: GameState,
  dt: number,
  options?: {
    now?: number;
    isOffline?: boolean;
    source?: 'online_tick' | 'combat_tick' | 'offline_sim';
    inActiveBattleOverride?: boolean;
  }
): AltarBreakWindowAdvanceResult {
  const effectiveNow = options?.now !== undefined ? options.now : getDeterministicStateNow(state);
  const v12 = state.volume12;
  const battle = v12?.altarFinalBattle;
  const currentWin =
    battle && typeof battle.sourceBreakWindowSec === 'number' && Number.isFinite(battle.sourceBreakWindowSec)
      ? Math.max(0, battle.sourceBreakWindowSec)
      : 0;
  const noop: AltarBreakWindowAdvanceResult = {
    ticked: false,
    windowClosedThisTick: false,
    prevWindowSec: currentWin,
    nextWindowSec: currentWin,
    counterDamage: 0,
    nodesRecoveredCount: 0,
  };

  if (!isModEnabled(state, 'perfect_zhetian') || !v12?.enteredAt || !battle?.active) {
    return noop;
  }
  const inAltarMap =
    options?.inActiveBattleOverride === true || state.currentMapId === VOLUME12_ALTAR_FINAL_MAP_ID;
  if (!inAltarMap) {
    return noop;
  }
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, 'XII-24 破源窗口计时');
  if (!writeGate.allowed) {
    return noop;
  }
  const curEnding = normalizeV12EndingType(v12.endingReached);
  if (curEnding !== 'none' && isV12EndingIrreversible(curEnding)) {
    return noop;
  }
  if (typeof dt !== 'number' || !Number.isFinite(dt) || dt <= 0) {
    return noop;
  }

  const safeDt = Math.min(86400, Math.max(0, dt));
  const prevWindowSec = Math.min(V12_ALTAR_WINDOW_MAX_SEC, currentWin);
  const prevCooldownSec =
    typeof battle.windowReopenCooldownSec === 'number' && Number.isFinite(battle.windowReopenCooldownSec)
      ? Math.max(0, battle.windowReopenCooldownSec)
      : 0;

  let nextWindowSec = prevWindowSec;
  let nextCooldownSec = prevCooldownSec;
  let windowClosedThisTick = false;

  if (prevWindowSec > 0) {
    const rawNextWindow = prevWindowSec - safeDt;
    const roundedNextWindow = rawNextWindow <= 1e-6 ? 0 : Number(rawNextWindow.toFixed(4));
    if (roundedNextWindow <= 0) {
      const timeUntilClose = prevWindowSec;
      const postCloseDt = Math.max(0, Number((safeDt - timeUntilClose).toFixed(4)));
      const cooldownAtClose = Math.max(0, Number((prevCooldownSec - timeUntilClose).toFixed(4)));
      const cooldownAfterCloseFloor = Math.max(cooldownAtClose, V12_ALTAR_CLOSE_COOLDOWN_FLOOR_SEC);
      nextWindowSec = 0;
      nextCooldownSec = Math.max(0, Number((cooldownAfterCloseFloor - postCloseDt).toFixed(4)));
      windowClosedThisTick = true;
    } else {
      nextWindowSec = roundedNextWindow;
      nextCooldownSec = Math.max(0, Number((prevCooldownSec - safeDt).toFixed(4)));
    }
  } else {
    nextWindowSec = 0;
    nextCooldownSec = Math.max(0, Number((prevCooldownSec - safeDt).toFixed(4)));
  }

  battle.sourceBreakWindowSec = nextWindowSec;
  battle.windowReopenCooldownSec = nextCooldownSec;
  battle.windowLastTickAt = effectiveNow;

  let counterDamage = 0;
  let nodesRecoveredCount = 0;

  if (windowClosedThisTick) {
    battle.windowCloseCounterCount = Math.max(0, Math.floor(Number(battle.windowCloseCounterCount) || 0)) + 1;
    battle.interferenceBlocked = false;

    // WP-D03: 未毁节点修复（高原修复祭柱已毁时 10%→5%；绝不复活已毁节点；不超各柱最大HP）
    const weaken = getV12C05PlateauWeakenModifiers(state);
    const repairRatio = weaken.closeRepairRatio;
    let repairTotal = 0;
    for (let i = 0; i < 4; i += 1) {
      const maxHp = V12_C05_ALTAR_SOURCE_MAX_HP[i];
      if (battle.nodesRemaining[i] && battle.nodeHp[i] > 0 && battle.nodeHp[i] < maxHp) {
        const before = battle.nodeHp[i];
        const repair = Math.round(maxHp * repairRatio);
        battle.nodeHp[i] = Math.min(maxHp, before + repair);
        repairTotal += battle.nodeHp[i] - before;
        nodesRecoveredCount += 1;
      }
    }
    if (state.combat.c05TerminalMech?.monsterId === 'v12_boss_plateau_consciousness') {
      state.combat.c05TerminalMech.windowCloseRepairTotal += repairTotal;
    }

    // 若正在与高原意识本体交战，为其补充 15% 本源反制护盾（血肉祭柱/ K08 削弱护盾强度；上限 35% 保持）
    if (state.combat?.activeMonsterId === 'v12_boss_plateau_consciousness' && state.combat.bossPhaseState) {
      const shieldMults = getV12C05PlateauShieldHealMults(state);
      const bossMaxHp = state.combat.monsterMaxHp || VOLUME12_MONSTERS['v12_boss_plateau_consciousness']?.hp || 3.6e31;
      const shieldAdd = Math.max(1, Math.round(bossMaxHp * 0.15 * shieldMults.shieldMult));
      const maxShieldCap = Math.max(shieldAdd, Math.round(bossMaxHp * 0.35));
      const nextShield = Math.min(maxShieldCap, state.combat.bossPhaseState.shieldHp + shieldAdd);
      state.combat.bossPhaseState.shieldHp = nextShield;
      state.combat.bossPhaseState.shieldMaxHp = Math.max(
        state.combat.bossPhaseState.shieldMaxHp,
        nextShield
      );
      state.combat.bossPhaseState.lastPhaseBanner =
        '破源窗口耗尽！高原意识重聚 99.9% 本源防护并震荡反噬！';
      if (state.combat.c05TerminalMech?.monsterId === 'v12_boss_plateau_consciousness') {
        state.combat.c05TerminalMech.windowCloseShieldCount += 1;
      }
    }

    // 施加一次确定性震荡反击（在线与离线统一规则，封顶保留至少 1 点生命以免状态割裂）
    // Batch4-D-D: 刹那锚源印在线合法激活时，窗口闭合震荡反击由 8% 降至 6%
    const windowAnchorActive =
      options?.isOffline !== true &&
      !isV12OfflineSettlementInProgress(state) &&
      getVerifiedV12RuntimeResonanceSnapshot(state).equipped.slot_combat === 'insc_cmb_window_anchor';
    // 高原修复祭柱已毁：闭窗反击 -20%（相对乘算，非减百分点）
    const recoilRatio = (windowAnchorActive ? 0.06 : 0.08) * weaken.closeCounterMult;
    const derived = computeDerivedStats(state);
    const rawCounter = Math.max(1, Math.round(derived.maxHp * recoilRatio));
    counterDamage = Math.min(Math.max(0, Math.floor(state.currentHp) - 1), rawCounter);
    if (counterDamage > 0) {
      state.currentHp = Math.max(1, state.currentHp - counterDamage);
    }
    if (state.combat.c05TerminalMech?.monsterId === 'v12_boss_plateau_consciousness') {
      state.combat.c05TerminalMech.windowCloseCounterTotal += counterDamage;
    }

    pushV12Log(
      state,
      '【破源窗口关闭反制】破源窗口归零，高原意识恢复 99.9% 本源减伤并震荡反噬，须等待冷却后借先贤共鸣重开窗口。',
      effectiveNow
    );
  }

  return {
    ticked: true,
    windowClosedThisTick,
    prevWindowSec,
    nextWindowSec,
    counterDamage,
    nodesRecoveredCount,
  };
}

export function reopenAltarBreakWindowWithSageResonance(
  state: GameState,
  now?: number,
  options?: { eventId?: string }
): {
  ok: boolean;
  windowSec: number;
  remainingUses: number;
  message: string;
} {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const v12 = state.volume12;
  const battle = v12?.altarFinalBattle;
  const curUsed = battle
    ? Math.min(
        V12_ALTAR_SAGE_REOPEN_MAX_USES,
        Math.max(
          Math.floor(Number(battle.sageReopenUsedCount) || 0),
          (battle.sageReopenEventIds ?? []).length
        )
      )
    : 0;
  const curRemaining = Math.max(0, V12_ALTAR_SAGE_REOPEN_MAX_USES - curUsed);

  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '先贤共鸣重开破源窗口');
  if (!writeGate.allowed) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !v12?.enteredAt || !battle?.active) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: '须在【XII-24 原初终极祭坛】已启动终局决战时方可发动先贤共鸣。',
    };
  }
  if (state.currentMapId !== VOLUME12_ALTAR_FINAL_MAP_ID) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: '必须在【XII-24 原初终极祭坛】境内方可发动先贤共鸣。',
    };
  }
  const curEnding = normalizeV12EndingType(v12.endingReached);
  if (curEnding !== 'none' && isV12EndingIrreversible(curEnding)) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: '已达成不可逆结局，无法重开破源窗口。',
    };
  }
  const altarAuth = checkV12OperationAuthority(state, 'altar_final', VOLUME12_ALTAR_FINAL_MAP_ID, effectiveNow);
  if (!altarAuth.ok) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: altarAuth.reason ?? '需具备实证 P10 权能方可发动先贤共鸣。',
    };
  }
  const readiness = evaluateV12ShatterOriginReadiness(state);
  if (!readiness.readyForAltarTrigger) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: readiness.unmetReasons[0] ?? '须完成 C01–C10 全部前置条件方能发动先贤共鸣。',
    };
  }

  const verifiedEv = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
  v12.tenFiendsDefeated = verifiedEv.verifiedTenFiends;
  v12.sageMarks = verifiedEv.verifiedSageMarks;
  if (verifiedEv.verifiedSageMarks.length < 6) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: `需集齐 6 枚实证先贤印记方可发动先贤共鸣重开窗口（当前 ${verifiedEv.verifiedSageMarks.length} / 6）。`,
    };
  }
  const flags = state.lore?.plotFlags ?? [];
  const researchOk =
    v12.primordialResearch.plateauConsciousnessStudied &&
    flags.includes('flag_v12_plateau_consciousness_studied') &&
    v12.primordialResearch.revivalMechanismCracked &&
    (flags.includes('flag_v12_revival_mechanism_cracked') ||
      flags.includes('flag_v12_revival_research_done')) &&
    v12.primordialResearch.consciousnessInterferenceBlocked &&
    flags.includes('flag_v12_consciousness_interference_blocked');
  if (!researchOk) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: '须先完成原初祭坛研究并取得干扰阻断实证方能重开窗口。',
    };
  }

  if (battle.sourceBreakWindowSec > 0) {
    return {
      ok: false,
      windowSec: battle.sourceBreakWindowSec,
      remainingUses: curRemaining,
      message: `当前破源窗口仍余 ${battle.sourceBreakWindowSec.toFixed(1)}s，无需重复开启。`,
    };
  }
  const cdRemaining =
    typeof battle.windowReopenCooldownSec === 'number' && Number.isFinite(battle.windowReopenCooldownSec)
      ? Math.max(0, battle.windowReopenCooldownSec)
      : 0;
  if (cdRemaining > 0) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: `先贤共鸣尚在调息冷却中（剩余 ${cdRemaining.toFixed(1)}s）。`,
    };
  }
  if (curUsed >= V12_ALTAR_SAGE_REOPEN_MAX_USES) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: 0,
      message: `先贤共鸣重开次数已耗尽（${curUsed} / ${V12_ALTAR_SAGE_REOPEN_MAX_USES}）。`,
    };
  }

  const existingIds = Array.isArray(battle.sageReopenEventIds) ? [...battle.sageReopenEventIds] : [];
  const nextIndex = curUsed + 1;
  const eventId =
    options?.eventId && options.eventId.trim().length > 0
      ? options.eventId.trim()
      : `v12_sage_reopen_${effectiveNow}_${nextIndex}`;
  if (existingIds.includes(eventId)) {
    return {
      ok: false,
      windowSec: 0,
      remainingUses: curRemaining,
      message: '检测到重复的先贤共鸣重开凭证，已拒绝再次消费。',
    };
  }

  battle.sageReopenEventIds = [...existingIds, eventId];
  battle.sageReopenUsedCount = nextIndex;
  battle.sourceBreakWindowSec = V12_ALTAR_SAGE_REOPEN_WINDOW_SEC;
  battle.windowReopenCooldownSec = V12_ALTAR_SAGE_REOPEN_COOLDOWN_SEC;
  battle.interferenceBlocked = true;
  battle.windowLastTickAt = effectiveNow;

  const remainingAfter = Math.max(0, V12_ALTAR_SAGE_REOPEN_MAX_USES - nextIndex);
  const msg = `【先贤共鸣·重开破源窗口】六位先贤残意合鸣，撕开 ${V12_ALTAR_SAGE_REOPEN_WINDOW_SEC}s 破源窗口（剩余可重开 ${remainingAfter} 次）！`;
  pushV12Log(state, msg, effectiveNow);
  return {
    ok: true,
    windowSec: V12_ALTAR_SAGE_REOPEN_WINDOW_SEC,
    remainingUses: remainingAfter,
    message: msg,
  };
}

export function attackAltarSourceNode(
  state: GameState,
  nodeIndex: 0 | 1 | 2 | 3,
  rawDamage: number,
  now?: number
): {
  ok: boolean;
  effectiveDamage: number;
  nodeDestroyed: boolean;
  allNodesDestroyed: boolean;
  windowExtendedSec: number;
  message: string;
} {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '攻击本源节点');
  if (!writeGate.allowed) {
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
      windowExtendedSec: 0,
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt || !state.volume12?.altarFinalBattle?.active) {
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
      windowExtendedSec: 0,
      message: '须先在【XII-24 原初终极祭坛】主动开启最终决战状态。',
    };
  }
  if (state.currentMapId !== VOLUME12_ALTAR_FINAL_MAP_ID) {
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
      windowExtendedSec: 0,
      message: '必须在【XII-24 原初终极祭坛】境内方可攻击祭坛本源节点。',
    };
  }
  const altarAuth = checkV12OperationAuthority(state, 'altar_final', VOLUME12_ALTAR_FINAL_MAP_ID, effectiveNow);
  if (!altarAuth.ok) {
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
      windowExtendedSec: 0,
      message: altarAuth.reason ?? '需具备实证 P10 权能方可攻击祭坛本源节点。',
    };
  }
  const readiness = evaluateV12ShatterOriginReadiness(state);
  if (readiness.endingBlockedByIrreversibleState) {
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
      windowExtendedSec: 0,
      message: '已达成不可逆结局，终局祭坛战斗已永久关闭。',
    };
  }
  if (!readiness.readyForAltarTrigger) {
    const preReason =
      readiness.conditions.slice(0, 10).find((c) => !c.met && c.reason)?.reason ??
      readiness.unmetReasons[0] ??
      '尚未完成 C01–C10 全部前置条件，严禁直接攻击祭坛本源节点。';
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
      windowExtendedSec: 0,
      message: preReason,
    };
  }
  const battle = state.volume12.altarFinalBattle;
  if (!battle.nodesRemaining[nodeIndex]) {
    return {
      ok: true,
      effectiveDamage: 0,
      nodeDestroyed: true,
      allNodesDestroyed: battle.nodesRemaining.every((r) => !r),
      windowExtendedSec: 0,
      message: `第 ${nodeIndex + 1} 枚祭坛本源节点已被摧毁。`,
    };
  }
  const flags = state.lore?.plotFlags ?? [];
  const windowOpen =
    battle.sourceBreakWindowSec > 0 &&
    battle.interferenceBlocked &&
    flags.includes('flag_v12_consciousness_interference_blocked') &&
    flags.includes('flag_v12_plateau_consciousness_studied') &&
    (flags.includes('flag_v12_revival_mechanism_cracked') ||
      flags.includes('flag_v12_revival_research_done'));
  const safeRawDamage = Number.isFinite(rawDamage) && rawDamage > 0 ? rawDamage : 1;
  const windowAnchorActive =
    windowOpen &&
    !isV12OfflineSettlementInProgress(state) &&
    getVerifiedV12RuntimeResonanceSnapshot(state).equipped.slot_combat === 'insc_cmb_window_anchor';
  const ashDamageMult = windowAnchorActive ? 1.18 : 1;
  const effectiveDamage = windowOpen
    ? Math.max(1, Math.round(safeRawDamage * ashDamageMult))
    : Math.max(1, Math.round(safeRawDamage * 0.001)); // 99.9% shield mitigation when break window closed

  const nodeMaxHp = V12_C05_ALTAR_SOURCE_MAX_HP[nodeIndex] ?? V12_ALTAR_NODE_MAX_HP;
  const boundedBefore = Math.min(nodeMaxHp, Math.max(0, battle.nodeHp[nodeIndex] ?? 0));
  const nextHp = Math.max(0, boundedBefore - effectiveDamage);
  battle.nodeHp[nodeIndex] = nextHp;
  const nodeDestroyed = nextHp <= 0;
  let windowExtendedSec = 0;
  if (nodeDestroyed) {
    battle.nodesRemaining[nodeIndex] = false;
    battle.nodeHp[nodeIndex] = 0;
    // WP-D02/WP-D10: 每柱首次合法摧毁结算 1,600 点（16,000 单位），仅一次、与真实摧毁同一事务
    const sourceDef = getV12C05AltarSourceDef(nodeIndex);
    if (sourceDef) {
      const rewardRes = settleV12C05SourceEntitlement(state, sourceDef.rewardSourceId, {
        now: effectiveNow,
      });
      if (rewardRes.ok && rewardRes.created) {
        pushV12Log(
          state,
          `【祭柱首破·本源权益】${sourceDef.name} 首次合法摧毁：${sourceDef.rewardSourceId} +1,600 点（16,000 内部单位，IMPL-E 开放分配）。`,
          effectiveNow
        );
      }
    }
    if (!battle.nodeWindowExtended) {
      battle.nodeWindowExtended = [false, false, false, false];
    }
    if (windowOpen && !battle.nodeWindowExtended[nodeIndex]) {
      battle.nodeWindowExtended[nodeIndex] = true;
      const beforeWin = Math.max(0, battle.sourceBreakWindowSec);
      const afterWin = Math.min(V12_ALTAR_WINDOW_MAX_SEC, beforeWin + V12_ALTAR_NODE_EXTEND_SEC);
      battle.sourceBreakWindowSec = afterWin;
      windowExtendedSec = Number((afterWin - beforeWin).toFixed(4));
    }
  }
  const allNodesDestroyed = battle.nodesRemaining.every((rem) => !rem);
  if (allNodesDestroyed) {
    grantPlotFlag(state, 'flag_v12_altar_origin_shattered');
  }

  return {
    ok: true,
    effectiveDamage,
    nodeDestroyed,
    allNodesDestroyed,
    windowExtendedSec,
    message: windowOpen
      ? windowExtendedSec > 0
        ? `破源重击摧毁第 ${nodeIndex + 1} 枚本源节点，破源窗口延长 +${windowExtendedSec}s！`
        : `破源重击命中第 ${nodeIndex + 1} 枚本源节点，造成真实伤害！`
      : `本源护盾激活（99.9% 减伤），请先开启破源窗口并阻断高原意识修复！`,
  };
}

export function resolveVolume12Ending(
  state: GameState,
  requestedEnding: 'seal_darkness' | 'shatter_origin' = 'shatter_origin',
  now?: number
): { ok: boolean; ending: Volume12EndingType; message: string } {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { ok: false, ending: 'none', message: '第十二卷尚未开启。' };
  }
  const v12 = state.volume12;
  const norm = ensureV12BadEndingAuthorityNormalized(state, effectiveNow);
  if (norm.isGlobalReadOnly) {
    return {
      ok: false,
      ending: norm.authoritativeEnding,
      message:
        norm.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
          ? '存档终局证据存在冲突或不可验证，已进入全局只读安全隔离态，禁止决议结局。'
          : `已达成不可逆结局【${VOLUME12_ENDING_RULES.corruption_ending.label}】，不可覆写或改判。`,
    };
  }
  reconcileV12AuthorityProgress(state, effectiveNow);
  const curEnding = normalizeV12EndingType(v12.endingReached);

  // Irreversible endings never get overwritten or re-rewarded
  if (curEnding === 'corruption_ending') {
    return {
      ok: false,
      ending: 'corruption_ending',
      message: `已达成不可逆结局【${VOLUME12_ENDING_RULES.corruption_ending.label}】，不可覆写或改判。`,
    };
  }
  if (curEnding === 'shatter_origin') {
    return {
      ok: false,
      ending: 'shatter_origin',
      message:
        requestedEnding === 'seal_darkness'
          ? '已达成不可逆真结局【永久破源】，禁止降级退回暂封黑暗结局。'
          : '已达成不可逆真结局【永久破源】，状态已永久锁定且绝不重复结算。',
    };
  }

  // Bad ending priority when V12 corruption >= 100: online_corruption_100 is exclusively generated by settleV12CorruptionExposure;
  // historical >= 100 saves were already normalized/isolated by ensureV12BadEndingAuthorityNormalized above.
  const currentCorr = sanitizeV12CorruptionValue(v12.v12Corruption);
  if (isV12Map(state.currentMapId) && currentCorr >= V12_CORRUPTION_BAD_ENDING_THRESHOLD) {
    return {
      ok: false,
      ending: curEnding,
      message: '在线侵蚀达到 100 的坏结局证据只能由真实在线侵蚀结算链生成，禁止旁路直接锁定或覆写结局。',
    };
  }

  if (requestedEnding === 'shatter_origin') {
    const upgradeCheck = canUpgradeV12Ending(curEnding, 'shatter_origin');
    if (!upgradeCheck.ok) {
      return { ok: false, ending: curEnding, message: upgradeCheck.reason ?? '当前结局不允许切换为永久破源。' };
    }
    const readiness = evaluateV12ShatterOriginReadiness(state);
    if (!readiness.ready) {
      // Fail-Closed: never fall back to seal_darkness when shatter_origin was requested!
      return {
        ok: false,
        ending: curEnding,
        message: readiness.unmetReasons[0] ?? '尚未满足第十二卷真结局 11 项破源条件，禁止达成永久破源。',
      };
    }

    const prevEndingReached = v12.endingReached;
    const prevEndingHistory = Array.isArray(v12.endingHistory) ? [...v12.endingHistory] : v12.endingHistory;
    const prevEndingLocked = v12.endingLocked;
    const prevBadReason = v12.badEndingLockedReason;
    const prevBattleActive = v12.altarFinalBattle.active;
    const prevAncestorsTerminated = v12.altarFinalBattle.ancestorsTerminated;
    const prevCopperPrereq = v12.copperCoffinLordPrereqUnlocked;
    const prevTrackerRef = v12.ancestorsTracker;
    const prevRespawnsRef = state.bossRespawns;
    const prevLogsRef = Array.isArray(v12.logs) ? [...v12.logs] : v12.logs;
    const prevC05Snapshot = v12.c05 ? JSON.parse(JSON.stringify(v12.c05)) : v12.c05;
    const hadEndingFlag = (state.lore?.plotFlags ?? []).includes('flag_v12_ending_shatter_origin');
    const hadPrereqFlag = (state.lore?.plotFlags ?? []).includes('flag_v12_copper_coffin_lord_prereq');
    const rollbackShatterTransaction = (failMessage: string) => {
      v12.endingReached = prevEndingReached;
      v12.endingHistory = prevEndingHistory;
      v12.endingLocked = prevEndingLocked;
      v12.badEndingLockedReason = prevBadReason;
      v12.altarFinalBattle.active = prevBattleActive;
      v12.altarFinalBattle.ancestorsTerminated = prevAncestorsTerminated;
      v12.copperCoffinLordPrereqUnlocked = prevCopperPrereq;
      v12.ancestorsTracker = prevTrackerRef;
      state.bossRespawns = prevRespawnsRef;
      v12.logs = prevLogsRef;
      if (prevC05Snapshot !== undefined) v12.c05 = prevC05Snapshot;
      if (state.lore && Array.isArray(state.lore.plotFlags)) {
        state.lore.plotFlags = state.lore.plotFlags.filter((fl) => {
          if (!hadEndingFlag && fl === 'flag_v12_ending_shatter_origin') return false;
          if (!hadPrereqFlag && fl === 'flag_v12_copper_coffin_lord_prereq') return false;
          return true;
        });
      }
      return { ok: false as const, ending: curEnding, message: failMessage };
    };

    v12.endingReached = 'shatter_origin';
    const historySet = new Set(
      (v12.endingHistory ?? [])
        .map(normalizeV12EndingType)
        .filter((e): e is Exclude<Volume12EndingType, 'none'> => e !== 'none')
    );
    historySet.add('shatter_origin');
    v12.endingHistory = Array.from(historySet);
    v12.endingLocked = true;
    v12.badEndingLockedReason = null;
    v12.altarFinalBattle.active = false;
    v12.copperCoffinLordPrereqUnlocked = true;
    grantPlotFlag(state, 'flag_v12_ending_shatter_origin');
    grantPlotFlag(state, 'flag_v12_copper_coffin_lord_prereq');

    // WP-D11/WP-C07: 真结局 + 十祖永久寂灭 + 13,000 点联合权益 单一原子事务
    const terminationTx = applyV12AncestorPermanentTermination(state, effectiveNow);
    if (!terminationTx.ok) {
      return rollbackShatterTransaction(terminationTx.message);
    }
    const jointRewardRes = settleV12C05SourceEntitlement(
      state,
      'c05_ledger_ten_ancestors_permanent_termination',
      { now: effectiveNow }
    );
    if (!jointRewardRes.ok) {
      return rollbackShatterTransaction(
        jointRewardRes.reason === 'SOURCE_NOT_ACTIVATED_IN_IMPL_A'
          ? '真结局联合权益类别未激活，事务已回滚。'
          : `真结局联合权益结算失败（${jointRewardRes.reason}），事务已回滚。`
      );
    }
    const jointRow = VOLUME12_C05_LEDGER_MAP['c05_ledger_ten_ancestors_permanent_termination'];
    if (jointRewardRes.created) {
      pushV12Log(
        state,
        `【真结局联合权益】永久寂灭与真结局同事务结算：${jointRow?.sourceId ?? 'c05_ledger_ten_ancestors_permanent_termination'} +13,000 点（130,000 内部单位，仅一次；IMPL-E 开放分配）。`,
        effectiveNow
      );
    }
    syncVolume12Progress(state, effectiveNow);
    checkAndGrantAchievements(state);
    const msg =
      '【真结局② · 永久破源】四源破灭，高原意识归寂，十大始祖失去复生根基，万古黑暗大祭终止。11 项终局条件实证全通，正式解锁【祭道之上·三世铜棺之主】挑战前置（保留原著终局保护，玩家未突破祭道之上、未击败三世铜棺之主，未自动破境或代战）！';
    pushV12Log(state, msg, effectiveNow);
    return { ok: true, ending: 'shatter_origin', message: msg };
  }

  // requestedEnding === 'seal_darkness'
  // Stage XII-CONTENT-05-IMPL-A (WP-A01): Fail-Closed. Direct seal settlement is forbidden;
  // seal_darkness may only be reached through executeV12C05WorldSeal (SEAL_R1–R6 verified evidence).
  if (curEnding === 'seal_darkness') {
    return {
      ok: false,
      ending: 'seal_darkness',
      message: '已达成【暂封黑暗】结局，不可重复结算；仅可在补全全部 11 项条件后单向升级为【永久破源（shatter_origin）】。',
    };
  }
  return {
    ok: false,
    ending: curEnding,
    message:
      '【暂封黑暗】禁止直接结算：须在 XII-24 原初终极祭坛以实证 P9、已击败祭坛护法、十祖 10/10 压制、六枚先贤印记齐备并主动执行合法封印操作【六先贤·诸世镇封】（executeV12C05WorldSeal）。',
  };
}

export interface V12C05WorldSealCondition {
  id: 'SEAL_R1' | 'SEAL_R2' | 'SEAL_R3' | 'SEAL_R4' | 'SEAL_R5' | 'SEAL_R6';
  label: string;
  met: boolean;
  reason?: string;
}

export interface V12C05WorldSealReadiness {
  ready: boolean;
  alreadySealed: boolean;
  blockedByIrreversibleEnding: boolean;
  conditions: V12C05WorldSealCondition[];
  unmetReasons: string[];
}

/**
 * WP-A01 read-only Seal_R1–R6 readiness (fail-closed, reads corroborated production evidence,
 * never trusts forged booleans or raw authority strings).
 */
export function getV12C05WorldSealReadiness(state: GameState): V12C05WorldSealReadiness {
  const v12 = state.volume12;
  const modOn = isModEnabled(state, 'perfect_zhetian');
  const entered = Boolean(v12?.enteredAt);
  const curEnding = normalizeV12EndingType(v12?.endingReached);
  const irreversible =
    curEnding === 'corruption_ending' ||
    curEnding === 'shatter_origin' ||
    curEnding === 'fall_ominous';
  const alreadySealed = curEnding === 'seal_darkness';
  let verified: ReturnType<typeof resolveVerifiedV12AuthorityEvidence> | null = null;
  let p9Ok = false;
  try {
    const input = extractV12AuthorityEvidenceFromState(state);
    verified = resolveVerifiedV12AuthorityEvidence(input);
    p9Ok = evaluateV12AuthorityTierEvidence(input, 'P9').met;
  } catch {
    verified = null;
  }
  const onFinalMap =
    Boolean(v12?.enteredAt) &&
    state.currentMapId === VOLUME12_ALTAR_FINAL_MAP_ID &&
    state.unlockedMaps.includes(VOLUME12_ALTAR_FINAL_MAP_ID);
  const protectorCleared = Boolean(verified?.verifiedAnlanState?.altarProtectorCleared);
  const suppressed = verified?.verifiedSuppressedAncestors?.length ?? 0;
  const sageMarks = verified?.verifiedSageMarks?.length ?? 0;
  const conditions: V12C05WorldSealCondition[] = [
    {
      id: 'SEAL_R1',
      label: '实证 P9 权能（P9 权限证据全通）',
      met: modOn && entered && p9Ok && !irreversible,
      ...(!(modOn && entered)
        ? { reason: '须开启《完美遮天》Mod 并已踏入第十二卷。' }
        : irreversible
          ? { reason: '已达成不可逆结局，无法执行诸世镇封。' }
          : !p9Ok
            ? { reason: '实证 P9 权能证据尚未齐全（需完成对应主线、研究、道痕与始祖压制实证）。' }
            : {}),
    },
    {
      id: 'SEAL_R2',
      label: '合法位于 XII-24 原初终极祭坛',
      met: onFinalMap && !irreversible,
      ...(onFinalMap ? {} : { reason: '须已解锁并身处【XII-24 原初终极祭坛】。' }),
    },
    {
      id: 'SEAL_R3',
      label: '祭坛护法安澜已合法击败',
      met: protectorCleared,
      ...(protectorCleared ? {} : { reason: '须先合法击败【祭道·安澜（祭坛护法）】并留存实证。' }),
    },
    {
      id: 'SEAL_R4',
      label: '十大始祖 10/10 已实证压制',
      met: suppressed >= 10,
      ...(suppressed >= 10 ? {} : { reason: `须实证压制全部十位始祖（当前 ${suppressed} / 10）。` }),
    },
    {
      id: 'SEAL_R5',
      label: '六枚先贤印记齐备',
      met: sageMarks >= 6,
      ...(sageMarks >= 6 ? {} : { reason: `须集齐 6 枚实证先贤印记（当前 ${sageMarks} / 6）。` }),
    },
    {
      id: 'SEAL_R6',
      label: '合法执行【六先贤·诸世镇封】操作',
      met: false,
      reason: '需在满足 SEAL_R1–R5 后主动执行 executeV12C05WorldSeal。',
    },
  ];
  const pre = conditions.slice(0, 5);
  const ready = pre.every((c) => c.met) && !irreversible && !alreadySealed;
  return {
    ready,
    alreadySealed,
    blockedByIrreversibleEnding: irreversible || alreadySealed,
    conditions,
    unmetReasons: [...pre.filter((c) => !c.met && c.reason).map((c) => c.reason!), ...(alreadySealed ? ['已达成【暂封黑暗】结局，不可重复结算。'] : [])],
  };
}

/**
 * WP-A01 formal seal operation: 六先贤·诸世镇封 (op_v12_c05_world_seal).
 * Only legal way to reach seal_darkness. Does NOT grant permanent-termination rewards,
 * does NOT unlock the copper coffin lord, keeps upgrade path to shatter_origin.
 */
export function executeV12C05WorldSeal(
  state: GameState,
  now?: number
): { ok: boolean; message: string; ending?: Volume12EndingType } {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '六先贤·诸世镇封');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { ok: false, message: '第十二卷尚未开启。' };
  }
  if (isV12OfflineSettlementInProgress(state)) {
    return { ok: false, message: '【六先贤·诸世镇封】仅支持在线主动执行，离线结算不可自动触发。' };
  }
  const v12 = state.volume12;
  const curEnding = normalizeV12EndingType(v12.endingReached);
  if (curEnding === 'seal_darkness') {
    return {
      ok: false,
      ending: 'seal_darkness',
      message: '已达成【暂封黑暗】结局，不可重复结算；仍可在补全全部 11 项条件后单向升级为【永久破源】。',
    };
  }
  if (curEnding === 'corruption_ending' || curEnding === 'shatter_origin' || isV12EndingIrreversible(curEnding as any)) {
    return { ok: false, message: '已达成不可逆结局，无法执行【六先贤·诸世镇封】。' };
  }
  const readiness = getV12C05WorldSealReadiness(state);
  const pre = readiness.conditions.slice(0, 5);
  const firstUnmet = pre.find((c) => !c.met);
  if (firstUnmet) {
    return { ok: false, message: firstUnmet.reason ?? '诸世镇封前置条件未满足。' };
  }
  if (state.combat?.activeMonsterId || state.activity?.type === 'combat') {
    return { ok: false, message: '战斗中无法执行诸世镇封，请先结束战斗。' };
  }
  // corroborated evidence snapshot
  const verified = resolveVerifiedV12AuthorityEvidence(extractV12AuthorityEvidenceFromState(state));
  const sealedAt = Number.isFinite(effectiveNow) && effectiveNow > 0 ? Math.floor(effectiveNow) : Date.now();
  const evidenceDigest = `seal_v1|p9=1|protector=1|ancestors=${verified.verifiedSuppressedAncestors.length}|sages=${verified.verifiedSageMarks.length}|at=${sealedAt}`;
  const historySet = new Set(
    (v12.endingHistory ?? []).map(normalizeV12EndingType).filter((e): e is Exclude<Volume12EndingType, 'none'> => e !== 'none')
  );
  historySet.add('seal_darkness');
  v12.endingReached = 'seal_darkness';
  v12.endingHistory = Array.from(historySet);
  v12.endingLocked = false;
  v12.badEndingLockedReason = null;
  v12.copperCoffinLordPrereqUnlocked = false;
  v12.altarFinalBattle.active = false;
  const c05 = v12.c05 ?? createDefaultV12C05State();
  c05.worldSeal = { sealProofId: `v12_world_seal_${sealedAt}`, sealedAt, evidenceDigest };
  v12.c05 = c05;
  grantPlotFlag(state, 'flag_v12_ending_seal_darkness');
  const msg =
    '【结局① · 暂封黑暗｜六先贤·诸世镇封】诸世暂得安宁，黑暗本源尚未真正断绝。六道先贤残意合鸣，以诸世镇封暂镇黑暗祭坛循环；始祖退回沉眠，永久寂灭未启、铜棺之主未解锁（仍可在补全 11 项条件后单向升级为【永久破源】）。';
  pushV12Log(state, msg, sealedAt);
  return { ok: true, message: msg, ending: 'seal_darkness' };
}

export function syncVolume12Progress(
  state: GameState,
  nowOrOptions?: number | { now?: number; settledVia?: 'online' | 'offline' }
): void {
  const effectiveNow =
    typeof nowOrOptions === 'number'
      ? nowOrOptions
      : nowOrOptions?.now !== undefined
        ? nowOrOptions.now
        : getDeterministicStateNow(state);
  const settledVia: 'online' | 'offline' =
    typeof nowOrOptions === 'object' && nowOrOptions?.settledVia === 'offline'
      ? 'offline'
      : 'online';
  const norm = ensureV12BadEndingAuthorityNormalized(state, effectiveNow);
  if (norm.isGlobalReadOnly) {
    return;
  }
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const v12 = state.volume12;
  if (!v12) return;

  const flags = state.lore?.plotFlags ?? [];
  if (v12.xiiRelics && Object.keys(v12.xiiRelics).length) syncV12CollectionAchievements(state, effectiveNow);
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
  const completedNodes = state.exploration?.completedNodes ?? [];
  for (const spec of VOLUME12_SAGE_MARK_EVIDENCE_SPECS) {
    if (
      flags.includes(spec.flagId) &&
      completedNodes.includes(spec.nodeId) &&
      !v12.sageMarks.includes(spec.label)
    ) {
      v12.sageMarks.push(spec.label);
    }
  }
  v12.anlanState = resolveVerifiedV12AnlanState(v12.anlanState, {
    plotFlags: flags,
    defeatedBosses: state.defeatedBosses,
    completedNodes,
  });

  for (const mId of VOLUME12_ALL_MAP_IDS) {
    if (state.unlockedMaps.includes(mId) && !v12.exploredMapIds.includes(mId)) {
      v12.exploredMapIds.push(mId);
    }
  }

  // Stage XII-BATCH3-3A1: Settle one-time main channel Dao Trace rewards & converge research dual-source
  if (v12.enteredAt) {
    if (v12.completedChannels.soulRiver) {
      recordV12DaoTraceSource(state, 'dao_ch1_complete', { settledVia, now: effectiveNow });
    }
    if (v12.completedChannels.emperorTomb) {
      recordV12DaoTraceSource(state, 'dao_ch2_complete', { settledVia, now: effectiveNow });
    }
    if (v12.completedChannels.fourPoles) {
      recordV12DaoTraceSource(state, 'dao_ch3_complete', { settledVia, now: effectiveNow });
    }
    // Stage XII-CONTENT-01: One-time idempotent backfill for newly added mainline boss revival sources on legacy saves
    const defeatedBosses = state.defeatedBosses ?? [];
    const recordedRes = v12.researchSourcesRecorded ?? [];
    if (
      defeatedBosses.includes('v12_boss_core_palace_emperor') &&
      !recordedRes.includes('res_rev_boss_core_palace')
    ) {
      recordV12ResearchSourceInternal(state, 'res_rev_boss_core_palace', 'v12_boss_core_palace_emperor');
    }
    if (
      defeatedBosses.includes('v12_boss_ancestor_01_gaoyang') &&
      !(v12.researchSourcesRecorded ?? []).includes('res_rev_anc_first_revival')
    ) {
      recordV12ResearchSourceInternal(state, 'res_rev_anc_first_revival', 'v12_boss_ancestor_01_gaoyang');
    }
    // Stage XII-CONTENT-01: One-time idempotent backfill for the 7 redistributed mainline dao trace sources on legacy saves
    const claimedQuests = state.quests ?? {};
    const redistributedMainlineDaoBackfills: readonly [string, boolean][] = [
      ['dao_quest_ch4_03', claimedQuests['q_v12_ch4_03_samsara_sea']?.status === 'claimed'],
      ['dao_quest_ch5_01', claimedQuests['q_v12_ch5_01_infection_plain']?.status === 'claimed'],
      ['dao_quest_ch5_02', claimedQuests['q_v12_ch5_02_ten_fiends_domain']?.status === 'claimed'],
      ['dao_quest_ch6_01', claimedQuests['q_v12_ch6_01_bastion']?.status === 'claimed'],
      ['dao_quest_ch6_02', claimedQuests['q_v12_ch6_02_stone_palaces']?.status === 'claimed'],
      ['dao_node_m20_dissect', completedNodes.includes('node_v12_m20_coffin_reunion_dissection')],
      ['dao_quest_ch6_05', claimedQuests['q_v12_ch6_05_severed_vein_survey']?.status === 'claimed'],
    ];
    for (const [daoSrcId, isEligible] of redistributedMainlineDaoBackfills) {
      if (isEligible && !(v12.daoTraceSourcesRecorded ?? []).includes(daoSrcId)) {
        recordV12DaoTraceSource(state, daoSrcId, { settledVia, now: effectiveNow });
      }
    }
  }
  const solvedPuzzleIds = state.exploration?.puzzles
    ? Object.entries(state.exploration.puzzles)
        .filter(([, rec]) => Boolean(rec?.solved))
        .map(([pId]) => pId)
    : [];
  const batch4CVerified = resolveVerifiedBatch4CCoreAndNetherworld({
    completedNodes,
    solvedPuzzleIds,
    defeatedBosses: state.defeatedBosses ?? [],
    plotFlags: flags,
    existingCoreProgression: v12.coreProgression,
    now: effectiveNow,
    defaultSettledVia: settledVia,
  });
  v12.coreProgression = batch4CVerified.coreProgression;
  v12.netherworldDarkLine = batch4CVerified.netherworldDarkLine;
  syncV12ResearchDualSource(state);
  reconcileV12AuthorityProgress(state, effectiveNow);

  // Unlock Copper Coffin Lord arena map ONLY when V12 true ending is corroborated (challenge eligibility only)
  const copperStatus = checkV12CopperCoffinLordUnlock(state);
  if (
    copperStatus.unlockedViaV12TrueEnding &&
    MAPS['endgame_beyond_jidao_domain'] &&
    !state.unlockedMaps.includes('endgame_beyond_jidao_domain')
  ) {
    state.unlockedMaps.push('endgame_beyond_jidao_domain');
    if (state.exploration && !state.exploration.discoveredMaps.includes('endgame_beyond_jidao_domain')) {
      state.exploration.discoveredMaps.push('endgame_beyond_jidao_domain');
    }
  }

  // Sync V12 Achievements cleanly AFTER reconcileV12AuthorityProgress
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
    const defeated =
      options?.verifiedCombatVictoryMonsterId === triggerTargetId ||
      (state.defeatedBosses ?? []).includes(triggerTargetId);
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
  overflowAmount?: number;
  residueGranted?: number;
  settledVia?: 'online' | 'offline';
  sourceId: string;
  message: string;
}

export interface Volume12DaoTraceSettleOptions {
  settledVia?: 'online' | 'offline';
  now?: number;
}

/**
 * 权威一次性道痕来源结算接口（Batch3-3A1 / Batch4-D-A-FIX-01）。
 * 严格校验 Mod 状态、VOLUME12_DAO_TRACE_SOURCE_MAP 正式白名单、去重凭证、权威触发证据，
 * 并在纯状态事务内完成道痕封顶（0–150）、单向溢出账本写入与余痕精魄入库（失败完整回滚）；
 * 严禁任何外部自定义来源对象、回调或材料注入器接入。
 */
function recordV12DaoTraceSourceInternal(
  state: GameState,
  sourceId: string,
  internalCombatVictoryMonsterId?: string,
  options?: Volume12DaoTraceSettleOptions
): Volume12DaoTraceGrantResult {
  const effectiveNow = options?.now !== undefined ? options.now : getDeterministicStateNow(state);
  const safeRecordedAt =
    typeof effectiveNow === 'number' && Number.isFinite(effectiveNow) && effectiveNow > 0
      ? Math.floor(effectiveNow)
      : 1;
  const settledVia: 'online' | 'offline' = options?.settledVia === 'offline' ? 'offline' : 'online';
  const normalizedId = typeof sourceId === 'string' ? sourceId.trim() : '';

  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '结算第十二卷道痕');
  if (!writeGate.allowed) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      overflowAmount: 0,
      residueGranted: 0,
      settledVia,
      total: normalizeV12DaoTraceInsight(state.volume12?.daoTraceInsight ?? 0),
      sourceId: normalizedId,
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
    };
  }
  const verifyOpts: V12TriggerVerifyOptions | undefined = internalCombatVictoryMonsterId
    ? { verifiedCombatVictoryMonsterId: internalCombatVictoryMonsterId }
    : undefined;
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      overflowAmount: 0,
      residueGranted: 0,
      settledVia,
      total: normalizeV12DaoTraceInsight(state.volume12?.daoTraceInsight ?? 0),
      sourceId: normalizedId,
      message: '第十二卷尚未开启或未启用《完美遮天》Mod，无法结算道痕。',
    };
  }
  if (!normalizedId) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      overflowAmount: 0,
      residueGranted: 0,
      settledVia,
      total: normalizeV12DaoTraceInsight(state.volume12.daoTraceInsight),
      sourceId: '',
      message: '道痕来源 ID 不能为空。',
    };
  }
  const spec = VOLUME12_DAO_TRACE_SOURCE_MAP[normalizedId];
  if (!spec) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      overflowAmount: 0,
      residueGranted: 0,
      settledVia,
      total: normalizeV12DaoTraceInsight(state.volume12.daoTraceInsight),
      sourceId: normalizedId,
      message: `非法或未登记的道痕来源 ID：${normalizedId}。`,
    };
  }
  if (!Number.isInteger(spec.amount) || spec.amount <= 0 || spec.amount > VOLUME12_DAO_TRACE_MAX) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      overflowAmount: 0,
      residueGranted: 0,
      settledVia,
      total: normalizeV12DaoTraceInsight(state.volume12.daoTraceInsight),
      sourceId: normalizedId,
      message: '道痕奖励配置异常。',
    };
  }

  const v12 = state.volume12;
  const currentSources = Array.isArray(v12.daoTraceSourcesRecorded)
    ? v12.daoTraceSourcesRecorded
    : [];
  const currentOverflow = Array.isArray(v12.daoTraceOverflowSourcesRecorded)
    ? v12.daoTraceOverflowSourcesRecorded
    : [];
  if (
    currentSources.includes(normalizedId) ||
    currentOverflow.some((rec) => rec && rec.sourceId === normalizedId)
  ) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      overflowAmount: 0,
      residueGranted: 0,
      settledVia,
      total: normalizeV12DaoTraceInsight(v12.daoTraceInsight),
      sourceId: normalizedId,
      message: `一次性道痕来源【${spec.label}】已领取，不可重复发放。`,
    };
  }

  const evCheck = verifyV12TriggerEvidence(state, spec.triggerType, spec.triggerTargetId, verifyOpts);
  if (!evCheck.ok) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      overflowAmount: 0,
      residueGranted: 0,
      settledVia,
      total: normalizeV12DaoTraceInsight(v12.daoTraceInsight),
      sourceId: normalizedId,
      message: evCheck.reason ?? '尚未满足道痕发放的权威游戏条件。',
    };
  }

  const before = normalizeV12DaoTraceInsight(v12.daoTraceInsight);
  const rawAfter = before + spec.amount;
  const after = normalizeV12DaoTraceInsight(rawAfter);
  const delta = Math.max(0, after - before);
  const overflow = Math.max(0, rawAfter - VOLUME12_DAO_TRACE_MAX);
  const residueGranted = overflow;

  const hadExplicitSources = Array.isArray(v12.daoTraceSourcesRecorded);
  const hadExplicitOverflow = Array.isArray(v12.daoTraceOverflowSourcesRecorded);
  const prevDaoTraceInsight = v12.daoTraceInsight;
  const prevSources = hadExplicitSources ? [...v12.daoTraceSourcesRecorded!] : undefined;
  const prevOverflow = hadExplicitOverflow
    ? v12.daoTraceOverflowSourcesRecorded!.map((rec) => ({ ...rec }))
    : undefined;
  const prevInventory = Array.isArray(state.inventory)
    ? state.inventory.map((it) => ({
        ...it,
        ...(it.affixes ? { affixes: [...it.affixes] } : {}),
      }))
    : state.inventory;
  const prevCodexItems =
    state.codex && Array.isArray(state.codex.items) ? [...state.codex.items] : undefined;

  const rollback = () => {
    try {
      v12.daoTraceInsight = prevDaoTraceInsight;
    } catch {
      // ignore if read-only
    }
    try {
      if (hadExplicitSources && prevSources) {
        v12.daoTraceSourcesRecorded = prevSources;
      } else if (!hadExplicitSources) {
        delete v12.daoTraceSourcesRecorded;
      }
    } catch {
      // ignore if read-only
    }
    try {
      if (hadExplicitOverflow && prevOverflow) {
        v12.daoTraceOverflowSourcesRecorded = prevOverflow;
      } else if (!hadExplicitOverflow) {
        delete v12.daoTraceOverflowSourcesRecorded;
      }
    } catch {
      // ignore if read-only
    }
    try {
      if (Array.isArray(prevInventory)) {
        state.inventory = prevInventory;
      }
    } catch {
      // ignore if read-only
    }
    try {
      if (state.codex && prevCodexItems) {
        state.codex.items = prevCodexItems;
      }
    } catch {
      // ignore if read-only
    }
  };

  try {
    if (!Array.isArray(v12.daoTraceSourcesRecorded)) {
      v12.daoTraceSourcesRecorded = [];
    }
    v12.daoTraceSourcesRecorded.push(normalizedId);
    v12.daoTraceInsight = after;

    if (overflow > 0) {
      if (!Array.isArray(v12.daoTraceOverflowSourcesRecorded)) {
        v12.daoTraceOverflowSourcesRecorded = [];
      }
      v12.daoTraceOverflowSourcesRecorded.push({
        sourceId: normalizedId,
        overflowAmount: overflow,
        recordedAt: safeRecordedAt,
        settledVia,
      });
      const beforeResidue = getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID);
      const added = addItemToInventory(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID, overflow);
      const afterResidue = getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID);
      if (!added || afterResidue - beforeResidue !== overflow) {
        throw new Error('余痕精魄入库失败，已回滚本次道痕与溢出账本结算。');
      }
    }
  } catch (err) {
    rollback();
    return {
      ok: false,
      granted: false,
      delta: 0,
      overflowAmount: 0,
      residueGranted: 0,
      settledVia,
      total: normalizeV12DaoTraceInsight(prevDaoTraceInsight),
      sourceId: normalizedId,
      message: err instanceof Error ? err.message : '道痕结算事务异常，已安全回滚。',
    };
  }

  return {
    ok: true,
    granted: true,
    delta,
    total: after,
    overflowAmount: overflow,
    residueGranted,
    settledVia,
    sourceId: normalizedId,
    message:
      overflow > 0
        ? `【道痕感悟 +${delta}｜余痕精魄 +${residueGranted}】来源：${spec.label}（当前道痕 ${after} / ${VOLUME12_DAO_TRACE_MAX}）。`
        : `【道痕感悟 +${delta}】来源：${spec.label}（当前 ${after} / ${VOLUME12_DAO_TRACE_MAX}）。`,
  };
}

/**
 * 对外公开的唯一正式一次性道痕来源结算接口（Stage XII-BATCH3-3A1-R1 / Batch4-D-A-FIX-01）。
 * 仅允许消费 VOLUME12_DAO_TRACE_REWARD_SOURCES 正式白名单来源，绝不接受外部自定义来源对象、战斗凭证或材料注入器。
 */
export function recordV12DaoTraceSource(
  state: GameState,
  sourceId: string,
  options?: Volume12DaoTraceSettleOptions
): Volume12DaoTraceGrantResult {
  const safeOptions: Volume12DaoTraceSettleOptions | undefined =
    options && typeof options === 'object'
      ? {
          ...(options.settledVia === 'offline' || options.settledVia === 'online'
            ? { settledVia: options.settledVia }
            : {}),
          ...(typeof options.now === 'number' ? { now: options.now } : {}),
        }
      : undefined;
  return recordV12DaoTraceSourceInternal(state, sourceId, undefined, safeOptions);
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
  const effectiveNow = getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '推进第十二卷自然研究');
  if (!writeGate.allowed) {
    return {
      ok: false,
      granted: false,
      delta: 0,
      value: 0,
      sourceId: String(sourceId ?? ''),
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
    };
  }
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
  const verifiedEv = resolveVerifiedV12AuthorityEvidence(
    extractV12AuthorityEvidenceFromState(state)
  );
  const usedRuns = Math.max(0, Math.floor(verifiedEv.verifiedActionCounts[actionId] ?? 0));
  const remainingRuns = Math.max(0, action.maxRuns - usedRuns);
  const fieldKey = getResearchTrackFieldKey(action.track);
  const curPct = normalizeV12ResearchPct(verifiedEv.verifiedResearchProgress[fieldKey] ?? 0);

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
  const auth = checkV12OperationAuthority(state, 'research_action', actionId);
  if (!auth.ok) {
    return {
      action,
      usedRuns,
      remainingRuns,
      canExecute: false,
      missingItems,
      reason: auth.reason ?? `权限不足，执行该研究动作需要 ${auth.requiredLevel}。`,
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
 * 主动耗材研究接口：
 * 校验合法动作与真实实证计数 -> 全量库存/进度快照 -> 原子扣除材料并核验差额 ->
 * 推进研究路线并生成唯一顶层交易凭证 -> 校验事务一致性（失败全量回滚）-> 收敛双真源。
 * 绝不接受任何外部调用方传入的完成声明或预置凭证。
 */
export function advanceV12ResearchTrack(
  state: GameState,
  actionId: string,
  now: number | undefined = undefined
): Volume12AdvanceResearchResult {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '推进第十二卷原初研究');
  if (!writeGate.allowed) {
    return {
      ok: false,
      actionId: typeof actionId === 'string' ? actionId : '',
      delta: 0,
      value: 0,
      remainingRuns: 0,
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
    };
  }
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
  const verifiedBefore = resolveVerifiedV12AuthorityEvidence(
    extractV12AuthorityEvidenceFromState(state)
  );
  const currentVerifiedVal = normalizeV12ResearchPct(
    verifiedBefore.verifiedResearchProgress[fieldKey] ?? 0
  );
  const verifiedRunsBefore = Math.max(
    0,
    Math.floor(verifiedBefore.verifiedActionCounts[actionId] ?? 0)
  );

  if (!status.canExecute) {
    return {
      ok: false,
      actionId,
      track: action.track,
      delta: 0,
      value: currentVerifiedVal,
      remainingRuns: status.remainingRuns,
      message: status.reason ?? '尚未满足该项研究执行条件。',
    };
  }

  // Verify every required material belongs to known item registry before deducting
  const beforeQtyByItem: { itemId: string; count: number; beforeQty: number }[] = [];
  for (const ci of action.costItems) {
    const qty = getItemCount(state, ci.itemId);
    if (!ITEMS[ci.itemId] || !Number.isInteger(ci.count) || ci.count <= 0 || qty < ci.count) {
      return {
        ok: false,
        actionId,
        track: action.track,
        delta: 0,
        value: currentVerifiedVal,
        remainingRuns: status.remainingRuns,
        message: `研究材料校验失败：${ITEMS[ci.itemId]?.name ?? ci.itemId} 数量不足或非法。`,
      };
    }
    beforeQtyByItem.push({ itemId: ci.itemId, count: ci.count, beforeQty: qty });
  }

  const nextRunIndex = verifiedRunsBefore + 1;
  if (nextRunIndex > action.maxRuns) {
    return {
      ok: false,
      actionId,
      track: action.track,
      delta: 0,
      value: currentVerifiedVal,
      remainingRuns: 0,
      message: '该阶段研究推演已达上限。',
    };
  }

  const nextVal = normalizeV12ResearchPct(currentVerifiedVal + action.pctGainPerRun);
  const delta = Number((nextVal - currentVerifiedVal).toFixed(4));
  if (delta <= 0) {
    return {
      ok: false,
      actionId,
      track: action.track,
      delta: 0,
      value: currentVerifiedVal,
      remainingRuns: status.remainingRuns,
      message: '研究进度未产生有效增量，操作已中止。',
    };
  }

  const v12 = ensureVolume12State(state);
  // Pre-mutation full atomic snapshots for zero-leak rollback on any deduction/settlement failure
  const inventorySnapshot = state.inventory.map((entry) => ({
    ...entry,
    ...(entry.affixes ? { affixes: entry.affixes.map((af) => ({ ...af })) } : {}),
  }));
  const prevTransactions = Array.isArray(state.v12ResearchTransactions)
    ? state.v12ResearchTransactions.map((tx) => ({
        ...tx,
        deductedItems: tx.deductedItems.map((d) => ({ ...d })),
      }))
    : [];
  const prevProgress: Volume12ResearchProgress = {
    consciousnessPct: normalizeV12ResearchPct(v12.researchProgress?.consciousnessPct ?? 0),
    primordialPct: normalizeV12ResearchPct(v12.researchProgress?.primordialPct ?? 0),
    revivalPct: normalizeV12ResearchPct(v12.researchProgress?.revivalPct ?? 0),
    ...(v12.researchProgress?.lockedBeforeJidaoPctFloor !== undefined
      ? { lockedBeforeJidaoPctFloor: v12.researchProgress.lockedBeforeJidaoPctFloor }
      : {}),
  };
  const prevActionCounts = { ...(v12.researchActionCounts ?? {}) };
  const prevPrimordialResearch = {
    ...v12.primordialResearch,
    studiedNodes: [...v12.primordialResearch.studiedNodes],
  };
  const prevCodexItems = Array.isArray(state.codex?.items) ? [...state.codex.items] : undefined;

  const rollback = () => {
    state.inventory = inventorySnapshot;
    state.v12ResearchTransactions = prevTransactions;
    v12.researchProgress = prevProgress;
    v12.researchActionCounts = prevActionCounts;
    v12.primordialResearch = prevPrimordialResearch;
    if (prevCodexItems && state.codex) {
      state.codex.items = prevCodexItems;
    }
  };

  try {
    // Atomic deduction + post-deduction quantity delta check
    const deductedItems: { itemId: string; count: number; beforeQty: number; afterQty: number }[] =
      [];
    for (const reqCost of beforeQtyByItem) {
      const removed = removeItemFromInventory(state, reqCost.itemId, reqCost.count);
      const afterQty = getItemCount(state, reqCost.itemId);
      if (!removed || afterQty !== reqCost.beforeQty - reqCost.count || afterQty < 0) {
        rollback();
        return {
          ok: false,
          actionId,
          track: action.track,
          delta: 0,
          value: currentVerifiedVal,
          remainingRuns: status.remainingRuns,
          message: '材料扣除失败，研究操作已安全回滚。',
        };
      }
      deductedItems.push({
        itemId: reqCost.itemId,
        count: reqCost.count,
        beforeQty: reqCost.beforeQty,
        afterQty,
      });
    }

    // Ensure codex records consumed V12 research materials if initialized
    if (state.codex && Array.isArray(state.codex.items)) {
      for (const ded of deductedItems) {
        if (!state.codex.items.includes(ded.itemId)) {
          state.codex.items.push(ded.itemId);
        }
      }
    }

    const baseList = verifiedBefore.verifiedResearchTransactions.map((tx) => ({
      ...tx,
      deductedItems: tx.deductedItems.map((d) => ({ ...d })),
    }));
    const usedTxIds = new Set(baseList.map((tx) => tx.txId));
    if (baseList.some((tx) => tx.actionId === actionId && tx.runIndex === nextRunIndex)) {
      rollback();
      return {
        ok: false,
        actionId,
        track: action.track,
        delta: 0,
        value: currentVerifiedVal,
        remainingRuns: status.remainingRuns,
        message: '检测到重复研究操作流水，已拒绝重复记账并回滚。',
      };
    }

    const baseTs = isValidNowTimestamp(effectiveNow) ? Math.floor(effectiveNow) : getDeterministicStateNow(state);
    const maxActionPrevTs = baseList
      .filter((tx) => tx.actionId === actionId)
      .reduce((mx, tx) => Math.max(mx, tx.timestamp), 0);
    const txTimestamp = Math.max(baseTs, maxActionPrevTs);
    let seq = baseList.length + 1;
    let txId = `v12tx_${actionId}_r${nextRunIndex}_${txTimestamp}_${seq}`;
    while (usedTxIds.has(txId)) {
      seq += 1;
      txId = `v12tx_${actionId}_r${nextRunIndex}_${txTimestamp}_${seq}`;
    }

    const newTx: Volume12ResearchActionTransaction = {
      txId,
      actionId,
      runIndex: nextRunIndex,
      track: action.track,
      beforePct: currentVerifiedVal,
      afterPct: nextVal,
      pctDelta: delta,
      deductedItems,
      timestamp: txTimestamp,
      authorityLevelAtExecution: normalizeV12AuthorityLevel(v12.authorityLevel),
      executionSource: 'advanceV12ResearchTrack',
    };

    state.v12ResearchTransactions = [...baseList, newTx];
    if (!v12.researchProgress) {
      v12.researchProgress = { consciousnessPct: 0, primordialPct: 0, revivalPct: 0 };
    }
    v12.researchProgress[fieldKey] = nextVal;
    v12.researchActionCounts = {
      ...verifiedBefore.verifiedActionCounts,
      [actionId]: nextRunIndex,
    };
    v12.primordialResearch.l1Fragments = getItemCount(state, 'mat_v12_primordial_l1_fragment');
    v12.primordialResearch.l2HighDensitySamples = getItemCount(
      state,
      'mat_v12_primordial_l2_sample'
    );

    syncV12ResearchDualSource(state);

    // Post-settlement invariant check: newly minted transaction must be recognized & accepted cleanly
    const postVerified = resolveVerifiedV12AuthorityEvidence(
      extractV12AuthorityEvidenceFromState(state)
    );
    if (
      (postVerified.verifiedActionCounts[actionId] ?? 0) !== nextRunIndex ||
      !postVerified.verifiedResearchTransactions.some((t) => t.txId === txId)
    ) {
      rollback();
      return {
        ok: false,
        actionId,
        track: action.track,
        delta: 0,
        value: currentVerifiedVal,
        remainingRuns: status.remainingRuns,
        message: '研究完成凭证一致性核验未通过，操作已回滚。',
      };
    }

    tryAdvanceV12AuthorityStep(state, txTimestamp);

    const trackLabel =
      action.track === 'consciousness'
        ? '高原意识研究'
        : action.track === 'primordial'
          ? '原初本质研究'
          : '复活机制研究';
    const remainingRuns = Math.max(0, action.maxRuns - nextRunIndex);
    const msg = `【${action.label}完成】${trackLabel} +${delta}%（当前 ${nextVal}%，剩余可执行 ${remainingRuns} 次）。`;
    pushV12Log(state, msg, txTimestamp);

    return {
      ok: true,
      actionId,
      track: action.track,
      delta,
      value: nextVal,
      remainingRuns,
      message: msg,
    };
  } catch {
    rollback();
    return {
      ok: false,
      actionId,
      track: action.track,
      delta: 0,
      value: currentVerifiedVal,
      remainingRuns: status.remainingRuns,
      message: '研究结算出现异常，已原子回滚材料与状态。',
    };
  }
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
  targetId: string,
  nowOrOptions?: number | { now?: number; settledVia?: 'online' | 'offline' }
): string[] {
  const effectiveNow =
    typeof nowOrOptions === 'number'
      ? nowOrOptions
      : nowOrOptions?.now !== undefined
        ? nowOrOptions.now
        : getDeterministicStateNow(state);
  const settledVia: 'online' | 'offline' =
    typeof nowOrOptions === 'object' && nowOrOptions?.settledVia === 'offline'
      ? 'offline'
      : 'online';
  if (!checkGlobalSaveWriteAccess(state, effectiveNow, '结算第十二卷探索奖励').allowed) {
    return [];
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) return [];
  const parts: string[] = [];
  for (const src of VOLUME12_DAO_TRACE_REWARD_SOURCES) {
    if ((src.triggerType === 'node' || src.triggerType === 'puzzle') && src.triggerTargetId === targetId) {
      const res = recordV12DaoTraceSource(state, src.id, { settledVia, now: effectiveNow });
      if (res.ok && res.granted) {
        if (res.delta > 0) parts.push(`道痕感悟 +${res.delta}`);
        if ((res.residueGranted ?? 0) > 0) parts.push(`余痕精魄 +${res.residueGranted}`);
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
  const priorEvIds = new Set(state.volume12.coreProgression?.evidenceIds ?? []);
  const solvedPuzzleIds = state.exploration?.puzzles
    ? Object.entries(state.exploration.puzzles)
        .filter(([, rec]) => Boolean(rec?.solved))
        .map(([pId]) => pId)
    : [];
  const nextBatch4C = resolveVerifiedBatch4CCoreAndNetherworld({
    completedNodes: state.exploration?.completedNodes ?? [],
    solvedPuzzleIds,
    defeatedBosses: state.defeatedBosses ?? [],
    plotFlags: state.lore?.plotFlags ?? [],
    existingCoreProgression: state.volume12.coreProgression,
    now: effectiveNow,
    defaultSettledVia: settledVia,
  });
  state.volume12.coreProgression = nextBatch4C.coreProgression;
  state.volume12.netherworldDarkLine = nextBatch4C.netherworldDarkLine;
  for (const rec of nextBatch4C.coreProgression.evidenceRecords) {
    if (!priorEvIds.has(rec.id)) {
      const spec = VOLUME12_CORE_EVIDENCE_SPEC_MAP[rec.id];
      if (spec) {
        parts.push(`研究实证归档【${spec.title}】`);
      }
    }
  }
  tryAdvanceV12AuthorityStep(state, effectiveNow);
  return parts;
}

export function settleV12QuestRewards(
  state: GameState,
  questId: string,
  nowOrOptions?: number | { now?: number; settledVia?: 'online' | 'offline' }
): string[] {
  const effectiveNow =
    typeof nowOrOptions === 'number'
      ? nowOrOptions
      : nowOrOptions?.now !== undefined
        ? nowOrOptions.now
        : getDeterministicStateNow(state);
  const settledVia: 'online' | 'offline' =
    typeof nowOrOptions === 'object' && nowOrOptions?.settledVia === 'offline'
      ? 'offline'
      : 'online';
  if (!checkGlobalSaveWriteAccess(state, effectiveNow, '结算第十二卷任务奖励').allowed) {
    return [];
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) return [];
  const parts: string[] = [];
  for (const src of VOLUME12_DAO_TRACE_REWARD_SOURCES) {
    if (src.triggerType === 'quest' && src.triggerTargetId === questId) {
      const res = recordV12DaoTraceSource(state, src.id, { settledVia, now: effectiveNow });
      if (res.ok && res.granted) {
        if (res.delta > 0) parts.push(`道痕感悟 +${res.delta}`);
        if ((res.residueGranted ?? 0) > 0) parts.push(`余痕精魄 +${res.residueGranted}`);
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
  const flags = state.lore?.plotFlags ?? [];
  if (flags.includes('flag_v12_ch1_channel_complete')) {
    recordV12DaoTraceSource(state, 'dao_ch1_complete', { settledVia, now: effectiveNow });
  }
  if (flags.includes('flag_v12_ch2_channel_complete')) {
    recordV12DaoTraceSource(state, 'dao_ch2_complete', { settledVia, now: effectiveNow });
  }
  if (flags.includes('flag_v12_ch3_channel_complete')) {
    recordV12DaoTraceSource(state, 'dao_ch3_complete', { settledVia, now: effectiveNow });
  }
  tryAdvanceV12AuthorityStep(state, effectiveNow);
  return parts;
}

function settleV12BossVictoryRewards(
  state: GameState,
  monsterId: string,
  nowOrOptions?: number | { now?: number; settledVia?: 'online' | 'offline' }
): void {
  const effectiveNow =
    typeof nowOrOptions === 'number'
      ? nowOrOptions
      : nowOrOptions?.now !== undefined
        ? nowOrOptions.now
        : getDeterministicStateNow(state);
  const settledVia: 'online' | 'offline' =
    typeof nowOrOptions === 'object' && nowOrOptions?.settledVia === 'offline'
      ? 'offline'
      : 'online';
  if (!checkGlobalSaveWriteAccess(state, effectiveNow, '结算第十二卷首领奖励').allowed) {
    return;
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) return;
  for (const src of VOLUME12_DAO_TRACE_REWARD_SOURCES) {
    if (src.triggerType === 'boss' && src.triggerTargetId === monsterId) {
      const res = recordV12DaoTraceSourceInternal(state, src.id, monsterId, {
        settledVia,
        now: effectiveNow,
      });
      if (res.ok && res.granted && (res.delta > 0 || (res.residueGranted ?? 0) > 0)) {
        pushV12Log(state, res.message, effectiveNow);
      }
    }
  }
  for (const src of VOLUME12_RESEARCH_NATURAL_SOURCES) {
    if (src.triggerType === 'boss' && src.triggerTargetId === monsterId) {
      const res = recordV12ResearchSourceInternal(state, src.id, monsterId);
      if (res.ok && res.granted && res.delta > 0) {
        pushV12Log(state, res.message, effectiveNow);
      }
    }
  }
  const solvedPuzzleIds = state.exploration?.puzzles
    ? Object.entries(state.exploration.puzzles)
        .filter(([, rec]) => Boolean(rec?.solved))
        .map(([pId]) => pId)
    : [];
  const nextBatch4C = resolveVerifiedBatch4CCoreAndNetherworld({
    completedNodes: state.exploration?.completedNodes ?? [],
    solvedPuzzleIds,
    defeatedBosses: state.defeatedBosses ?? [],
    plotFlags: state.lore?.plotFlags ?? [],
    existingCoreProgression: state.volume12.coreProgression,
    now: effectiveNow,
    defaultSettledVia: settledVia,
  });
  state.volume12.coreProgression = nextBatch4C.coreProgression;
  state.volume12.netherworldDarkLine = nextBatch4C.netherworldDarkLine;
  tryAdvanceV12AuthorityStep(state, effectiveNow);
}

export interface V12CoreAndNetherworldOverview {
  layers: {
    id: Volume12CoreDepthLayerConfig['id'];
    order: 1 | 2 | 3;
    title: string;
    requiredAuthority: Volume12AuthorityLevel;
    unlocked: boolean;
    completed: boolean;
    mechanicRule: string;
    advancesGoalSummary: string;
    nodeStatuses: { id: string; title: string; completed: boolean }[];
  }[];
  netherworld: {
    entered: boolean;
    stage: Volume12NetherworldStage;
    completedStages: Volume12NetherworldStage[];
    archiveDecoded: boolean;
    sovereignDefeated: boolean;
    coreReturnVerified: boolean;
    evidenceSummary: string;
    stageStatuses: {
      stage: Exclude<Volume12NetherworldStage, 'unstarted'>;
      title: string;
      mapId: string;
      minAuthority: Volume12AuthorityLevel;
      done: boolean;
      unlocked: boolean;
    }[];
  };
  coreProgression: NonNullable<Volume12State['coreProgression']>;
}

export function getV12CoreAndNetherworldOverview(state: GameState): V12CoreAndNetherworldOverview {
  const effectiveNow = getDeterministicStateNow(state);
  const completedNodes = state.exploration?.completedNodes ?? [];
  const solvedPuzzleIds = state.exploration?.puzzles
    ? Object.entries(state.exploration.puzzles)
        .filter(([, rec]) => Boolean(rec?.solved))
        .map(([pId]) => pId)
    : [];
  const verified = resolveVerifiedBatch4CCoreAndNetherworld({
    completedNodes,
    solvedPuzzleIds,
    defeatedBosses: state.defeatedBosses ?? [],
    plotFlags: state.lore?.plotFlags ?? [],
    existingCoreProgression: state.volume12?.coreProgression,
    now: effectiveNow,
    defaultSettledVia: 'online',
  });
  const verifiedMaxAuth =
    isModEnabled(state, 'perfect_zhetian') && state.realmIndex >= 29 && state.volume12?.enteredAt
      ? computeVerifiedV12MaxAuthorityLevel(extractV12AuthorityEvidenceFromState(state), true)
      : 'P0';
  const curAuth = normalizeV12AuthorityLevel(state.volume12?.authorityLevel);
  const effectiveAuth =
    getV12AuthorityOrder(curAuth) > getV12AuthorityOrder(verifiedMaxAuth) ? verifiedMaxAuth : curAuth;

  const layers = VOLUME12_CORE_DEPTH_LAYERS.map((layer) => {
    const authOk =
      Boolean(state.volume12?.enteredAt) &&
      isV12AuthorityAtLeast(effectiveAuth, layer.requiredAuthority);
    const completed =
      layer.id === 'layer1_periphery'
        ? verified.coreProgression.layer1Completed
        : layer.id === 'layer2_deep'
          ? verified.coreProgression.layer2Completed
          : verified.coreProgression.layer3Completed;
    const nodeStatuses = layer.requiredNodeIds.map((nid) => {
      const def = VOLUME12_NODES.find((n) => n.id === nid);
      return {
        id: nid,
        title: def?.title ?? nid,
        completed: completedNodes.includes(nid),
      };
    });
    return {
      id: layer.id,
      order: layer.order,
      title: layer.title,
      requiredAuthority: layer.requiredAuthority,
      unlocked: authOk,
      completed,
      mechanicRule: layer.mechanicRule,
      advancesGoalSummary: layer.advancesGoalSummary,
      nodeStatuses,
    };
  });

  const stageStatuses = VOLUME12_NETHERWORLD_STAGE_SPECS.map((sp) => ({
    stage: sp.stage,
    title: sp.title,
    mapId: sp.mapId,
    minAuthority: sp.minAuthority,
    done: verified.netherworldDarkLine.completedStages.includes(sp.stage),
    unlocked:
      Boolean(state.volume12?.enteredAt) &&
      isV12AuthorityAtLeast(effectiveAuth, sp.minAuthority),
  }));

  return {
    layers,
    netherworld: {
      ...verified.netherworldDarkLine,
      stageStatuses,
    },
    coreProgression: verified.coreProgression,
  };
}

// =========================================================================
// Batch4-D-B: 道痕印刻共鸣只读查询、硬禁切锁与装配/卸下 API（仅结构与切换安全，不接入机制生效）
// =========================================================================

export function resolveV12ResonanceVerifiedContext(state: GameState): V12ResonanceVerifiedContext {
  const modEnabled = isModEnabled(state, 'perfect_zhetian');
  const entered = Boolean(state.volume12?.enteredAt);
  const realmIndex = typeof state.realmIndex === 'number' && Number.isFinite(state.realmIndex)
    ? state.realmIndex
    : 0;
  const evInput = extractV12AuthorityEvidenceFromState(state);
  const verified = resolveVerifiedV12AuthorityEvidence(evInput);
  const verifiedMaxAuth =
    modEnabled && entered && realmIndex >= 29
      ? computeVerifiedV12MaxAuthorityLevel(evInput, true)
      : 'P0';
  const rawAuth = normalizeV12AuthorityLevel(state.volume12?.authorityLevel);
  const effectiveAuthority =
    getV12AuthorityOrder(rawAuth) > getV12AuthorityOrder(verifiedMaxAuth)
      ? verifiedMaxAuth
      : rawAuth;

  const solvedPuzzleIds = state.exploration?.puzzles
    ? Object.entries(state.exploration.puzzles)
        .filter(([, rec]) => Boolean(rec?.solved))
        .map(([pId]) => pId)
    : [];
  const batch4C = resolveVerifiedBatch4CCoreAndNetherworld({
    completedNodes: evInput.completedNodes,
    solvedPuzzleIds,
    defeatedBosses: evInput.defeatedBosses,
    plotFlags: evInput.plotFlags,
    existingCoreProgression: state.volume12?.coreProgression,
    now: getDeterministicStateNow(state),
    defaultSettledVia: 'online',
  });

  return {
    modEnabled,
    entered,
    realmIndex,
    verifiedDaoTrace: modEnabled && entered ? verified.verifiedDaoTraceInsight : 0,
    effectiveAuthority,
    layer1Completed: modEnabled && entered ? batch4C.coreProgression.layer1Completed : false,
    layer2Completed: modEnabled && entered ? batch4C.coreProgression.layer2Completed : false,
    coreReturnVerified: modEnabled && entered ? batch4C.netherworldDarkLine.coreReturnVerified : false,
    completedNodes: new Set(evInput.completedNodes),
    plotFlags: new Set(evInput.plotFlags),
    clearOriginElixirCrafted: hasVerifiedV12ClearOriginElixirCrafted(state),
  };
}

export interface V12ResonanceSwitchCheckResult {
  allowed: boolean;
  reason?: string;
}

export function checkV12ResonanceSwitchAllowed(
  state: GameState,
  now?: number
): V12ResonanceSwitchCheckResult {
  const effectiveNow = now !== undefined ? now : getDeterministicStateNow(state);
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { allowed: false, reason: '《完美遮天》Mod 当前未启用，禁止装配或切换道痕印刻。' };
  }
  if (!state.volume12?.enteredAt || state.realmIndex < 29) {
    return { allowed: false, reason: '尚未进入第十二卷《诡异高原》，无法操作道痕印刻共鸣槽。' };
  }
  if (isV12OfflineSettlementInProgress(state)) {
    return { allowed: false, reason: '离线结算执行期间严禁切换道痕印刻共鸣。' };
  }
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '切换道痕印刻共鸣');
  if (!writeGate.allowed) {
    return { allowed: false, reason: writeGate.reason ?? '当前存档处于全局只读态，禁止切换印刻。' };
  }
  if (state.volume12?.altarFinalBattle?.active) {
    return {
      allowed: false,
      reason: 'XII-24 原初终极祭坛终局战进行中，禁止切换道痕印刻共鸣。',
    };
  }
  if (state.activity?.type === 'combat' || Boolean(state.combat?.activeMonsterId)) {
    return { allowed: false, reason: '战斗进行中禁止切换道痕印刻共鸣，请先退出战斗。' };
  }
  const activeTimers = state.exploration?.activeTimers;
  if (activeTimers && Object.keys(activeTimers).length > 0) {
    return { allowed: false, reason: '存在进行中的探索计时器，禁止切换道痕印刻共鸣。' };
  }
  return { allowed: true };
}

export interface V12ResonanceSlotUnlockStatus {
  ok: boolean;
  slotId: V12ResonanceSlotId;
  spec: V12ResonanceSlotSpec | null;
  unlocked: boolean;
  missingReasons: string[];
  equippedInscriptionId: V12ResonanceInscriptionId | null;
}

export function getV12ResonanceSlotUnlockStatus(
  state: GameState,
  slotId: V12ResonanceSlotId
): V12ResonanceSlotUnlockStatus {
  const spec = VOLUME12_RESONANCE_SLOT_MAP[slotId] ?? null;
  if (!spec) {
    return {
      ok: false,
      slotId,
      spec: null,
      unlocked: false,
      missingReasons: [`未知共鸣槽位：${String(slotId)}`],
      equippedInscriptionId: null,
    };
  }
  const ctx = resolveV12ResonanceVerifiedContext(state);
  const evalRes = evaluateResonanceSlotUnlockFromContext(spec, ctx);
  const sanitized = sanitizeV12ResonanceState(state.volume12?.resonance, ctx);
  return {
    ok: true,
    slotId,
    spec,
    unlocked: evalRes.unlocked,
    missingReasons: evalRes.missingReasons,
    equippedInscriptionId: sanitized.equipped[slotId] ?? null,
  };
}

export interface V12ResonanceInscriptionUnlockStatus {
  ok: boolean;
  inscriptionId: V12ResonanceInscriptionId;
  spec: V12ResonanceInscriptionSpec | null;
  slotId: V12ResonanceSlotId | null;
  unlocked: boolean;
  slotUnlocked: boolean;
  equippable: boolean;
  equipped: boolean;
  missingReasons: string[];
}

export function getV12ResonanceInscriptionUnlockStatus(
  state: GameState,
  inscriptionId: V12ResonanceInscriptionId
): V12ResonanceInscriptionUnlockStatus {
  const spec = VOLUME12_RESONANCE_INSCRIPTION_MAP[inscriptionId] ?? null;
  if (!spec) {
    return {
      ok: false,
      inscriptionId,
      spec: null,
      slotId: null,
      unlocked: false,
      slotUnlocked: false,
      equippable: false,
      equipped: false,
      missingReasons: [`未知共鸣印刻：${String(inscriptionId)}`],
    };
  }
  const ctx = resolveV12ResonanceVerifiedContext(state);
  const slotSpec = VOLUME12_RESONANCE_SLOT_MAP[spec.slot];
  const slotEval = evaluateResonanceSlotUnlockFromContext(slotSpec, ctx);
  const inscEval = evaluateResonanceInscriptionUnlockFromContext(spec, ctx);
  const sanitized = sanitizeV12ResonanceState(state.volume12?.resonance, ctx);
  const equipped = sanitized.equipped[spec.slot] === spec.id;
  const combinedMissing = Array.from(
    new Set([...inscEval.missingReasons, ...slotEval.missingReasons])
  );
  return {
    ok: true,
    inscriptionId,
    spec,
    slotId: spec.slot,
    unlocked: inscEval.unlocked,
    slotUnlocked: slotEval.unlocked,
    equippable: inscEval.unlocked && slotEval.unlocked,
    equipped,
    missingReasons: combinedMissing,
  };
}

export interface V12ResonanceOverview {
  modEnabled: boolean;
  entered: boolean;
  switchAllowed: boolean;
  switchBlockedReason?: string;
  verifiedContext: V12ResonanceVerifiedContext;
  slots: V12ResonanceSlotUnlockStatus[];
  inscriptions: V12ResonanceInscriptionUnlockStatus[];
  equipped: Record<V12ResonanceSlotId, V12ResonanceInscriptionId | null>;
  equippedCount: number;
}

export function getV12ResonanceOverview(state: GameState, now?: number): V12ResonanceOverview {
  const ctx = resolveV12ResonanceVerifiedContext(state);
  const switchCheck = checkV12ResonanceSwitchAllowed(state, now);
  const sanitized = sanitizeV12ResonanceState(state.volume12?.resonance, ctx);
  const equipped: Record<V12ResonanceSlotId, V12ResonanceInscriptionId | null> = {
    slot_explore: sanitized.equipped.slot_explore ?? null,
    slot_corruption: sanitized.equipped.slot_corruption ?? null,
    slot_combat: sanitized.equipped.slot_combat ?? null,
  };
  const slots = VOLUME12_RESONANCE_SLOTS.map((s) => getV12ResonanceSlotUnlockStatus(state, s.id));
  const inscriptions = VOLUME12_RESONANCE_INSCRIPTIONS.map((i) =>
    getV12ResonanceInscriptionUnlockStatus(state, i.id)
  );
  const equippedCount = VOLUME12_RESONANCE_SLOT_IDS.reduce(
    (cnt, sid) => cnt + (equipped[sid] ? 1 : 0),
    0
  );
  return {
    modEnabled: ctx.modEnabled,
    entered: ctx.entered,
    switchAllowed: switchCheck.allowed,
    ...(switchCheck.reason ? { switchBlockedReason: switchCheck.reason } : {}),
    verifiedContext: ctx,
    slots,
    inscriptions,
    equipped,
    equippedCount,
  };
}

export interface V12ResonanceEquipResult {
  ok: boolean;
  slotId: V12ResonanceSlotId;
  inscriptionId: V12ResonanceInscriptionId | null;
  equipped: Record<V12ResonanceSlotId, V12ResonanceInscriptionId | null>;
  message: string;
}

function readCurrentEquippedSnapshot(
  state: GameState
): Record<V12ResonanceSlotId, V12ResonanceInscriptionId | null> {
  const raw = state.volume12?.resonance?.equipped;
  return {
    slot_explore: raw?.slot_explore ?? null,
    slot_corruption: raw?.slot_corruption ?? null,
    slot_combat: raw?.slot_combat ?? null,
  };
}

export function equipV12ResonanceInscription(
  state: GameState,
  slotId: V12ResonanceSlotId,
  inscriptionId: V12ResonanceInscriptionId,
  now?: number
): V12ResonanceEquipResult {
  const prevEquipped = readCurrentEquippedSnapshot(state);
  const switchCheck = checkV12ResonanceSwitchAllowed(state, now);
  if (!switchCheck.allowed) {
    return {
      ok: false,
      slotId,
      inscriptionId,
      equipped: prevEquipped,
      message: switchCheck.reason ?? '当前状态禁止切换道痕印刻共鸣。',
    };
  }
  const slotSpec = VOLUME12_RESONANCE_SLOT_MAP[slotId];
  if (!slotSpec) {
    return {
      ok: false,
      slotId,
      inscriptionId,
      equipped: prevEquipped,
      message: `非法的共鸣槽位 ID：${String(slotId)}。`,
    };
  }
  if (typeof inscriptionId !== 'string' || !inscriptionId.trim()) {
    return {
      ok: false,
      slotId,
      inscriptionId,
      equipped: prevEquipped,
      message: '印刻 ID 不能为空。',
    };
  }
  const cleanId = inscriptionId.trim() as V12ResonanceInscriptionId;
  const inscSpec = VOLUME12_RESONANCE_INSCRIPTION_MAP[cleanId];
  if (!inscSpec) {
    return {
      ok: false,
      slotId,
      inscriptionId: cleanId,
      equipped: prevEquipped,
      message: `未登记的道痕印刻 ID：${cleanId}。`,
    };
  }
  if (inscSpec.slot !== slotId) {
    return {
      ok: false,
      slotId,
      inscriptionId: cleanId,
      equipped: prevEquipped,
      message: `印刻【${inscSpec.name}】归属于【${VOLUME12_RESONANCE_SLOT_MAP[inscSpec.slot].name}】，不可装配至【${slotSpec.name}】。`,
    };
  }

  const ctx = resolveV12ResonanceVerifiedContext(state);
  const slotEval = evaluateResonanceSlotUnlockFromContext(slotSpec, ctx);
  if (!slotEval.unlocked) {
    return {
      ok: false,
      slotId,
      inscriptionId: cleanId,
      equipped: prevEquipped,
      message: `共鸣槽【${slotSpec.name}】尚未解锁：${slotEval.missingReasons.join(' ')}`,
    };
  }
  const inscEval = evaluateResonanceInscriptionUnlockFromContext(inscSpec, ctx);
  if (!inscEval.unlocked) {
    return {
      ok: false,
      slotId,
      inscriptionId: cleanId,
      equipped: prevEquipped,
      message: `印刻【${inscSpec.name}】尚未解锁：${inscEval.missingReasons.join(' ')}`,
    };
  }

  // 跨槽去重后写入目标槽位
  const sanitizedBefore = sanitizeV12ResonanceState(state.volume12?.resonance, ctx);
  for (const otherSlotId of VOLUME12_RESONANCE_SLOT_IDS) {
    if (otherSlotId !== slotId && sanitizedBefore.equipped[otherSlotId] === cleanId) {
      sanitizedBefore.equipped[otherSlotId] = null;
    }
  }
  sanitizedBefore.equipped[slotId] = cleanId;
  const finalResonance = sanitizeV12ResonanceState(sanitizedBefore, ctx);
  const v12 = ensureVolume12State(state);
  v12.resonance = finalResonance;

  const finalEquipped: Record<V12ResonanceSlotId, V12ResonanceInscriptionId | null> = {
    slot_explore: finalResonance.equipped.slot_explore ?? null,
    slot_corruption: finalResonance.equipped.slot_corruption ?? null,
    slot_combat: finalResonance.equipped.slot_combat ?? null,
  };
  return {
    ok: true,
    slotId,
    inscriptionId: cleanId,
    equipped: finalEquipped,
    message: `已将【${inscSpec.name}】装配至【${slotSpec.name}】（道痕零消耗）。`,
  };
}

export function unequipV12ResonanceInscription(
  state: GameState,
  slotId: V12ResonanceSlotId,
  now?: number
): V12ResonanceEquipResult {
  const prevEquipped = readCurrentEquippedSnapshot(state);
  const switchCheck = checkV12ResonanceSwitchAllowed(state, now);
  if (!switchCheck.allowed) {
    return {
      ok: false,
      slotId,
      inscriptionId: prevEquipped[slotId] ?? null,
      equipped: prevEquipped,
      message: switchCheck.reason ?? '当前状态禁止卸下道痕印刻共鸣。',
    };
  }
  const slotSpec = VOLUME12_RESONANCE_SLOT_MAP[slotId];
  if (!slotSpec) {
    return {
      ok: false,
      slotId,
      inscriptionId: null,
      equipped: prevEquipped,
      message: `非法的共鸣槽位 ID：${String(slotId)}。`,
    };
  }
  const ctx = resolveV12ResonanceVerifiedContext(state);
  const sanitized = sanitizeV12ResonanceState(state.volume12?.resonance, ctx);
  sanitized.equipped[slotId] = null;
  const v12 = ensureVolume12State(state);
  v12.resonance = sanitized;

  const finalEquipped: Record<V12ResonanceSlotId, V12ResonanceInscriptionId | null> = {
    slot_explore: sanitized.equipped.slot_explore ?? null,
    slot_corruption: sanitized.equipped.slot_corruption ?? null,
    slot_combat: sanitized.equipped.slot_combat ?? null,
  };
  return {
    ok: true,
    slotId,
    inscriptionId: null,
    equipped: finalEquipped,
    message: `已从【${slotSpec.name}】卸下当前印刻。`,
  };
}

// =========================================================================
// Batch4-D-D: 运行时联动机制（探索加速、战斗机制系数、十祖削弱、采集确定性计数器）
// =========================================================================

const V12_NETHER_COMPASS_COMBAT_MAPS: ReadonlySet<string> = new Set([
  ...VOLUME12_NETHERWORLD_MAP_IDS,
  ...VOLUME12_CORE_MAP_IDS,
]);

const V12_NETHER_RING_COMBAT_MAPS: ReadonlySet<string> = new Set([
  ...VOLUME12_NETHERWORLD_MAP_IDS,
  'xii_m20_ancestor_slumber_court',
  'xii_m21_plateau_consciousness_abyss',
]);

export function hasVerifiedV12KeyEquipment(state: GameState, itemId: string): boolean {
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex < 29 || !state.volume12?.enteredAt) {
    return false;
  }
  const def = ITEMS[itemId];
  if (!def || def.category !== 'equipment' || !def.slot) return false;
  if (state.realmIndex < (def.reqRealmIndex ?? 29)) return false;
  if (def.modId && !isModEnabled(state, def.modId)) return false;

  if (def.slot.startsWith('ring')) {
    const unlockedCount = getUnlockedRingCount(state.realmIndex);
    const ringSlots: EquipmentSlot[] = ['ring1', 'ring2', 'ring3', 'ring4', 'ring5', 'ring6'];
    return ringSlots
      .slice(0, unlockedCount)
      .some((slot) => state.equipment?.[slot]?.itemId === itemId);
  }

  return state.equipment?.[def.slot]?.itemId === itemId;
}

export function getVerifiedV12RuntimeResonanceSnapshot(state: GameState): {
  ctx: V12ResonanceVerifiedContext;
  equipped: Record<V12ResonanceSlotId, V12ResonanceInscriptionId | null>;
  slotExploreUnlocked: boolean;
  slotCorruptionUnlocked: boolean;
  slotCombatUnlocked: boolean;
  equippedCount: number;
} {
  const ctx = resolveV12ResonanceVerifiedContext(state);
  const sanitized = sanitizeV12ResonanceState(state.volume12?.resonance, ctx);
  const equipped: Record<V12ResonanceSlotId, V12ResonanceInscriptionId | null> = {
    slot_explore: sanitized.equipped.slot_explore ?? null,
    slot_corruption: sanitized.equipped.slot_corruption ?? null,
    slot_combat: sanitized.equipped.slot_combat ?? null,
  };
  const slotExploreUnlocked = evaluateResonanceSlotUnlockFromContext(
    VOLUME12_RESONANCE_SLOT_MAP.slot_explore,
    ctx
  ).unlocked;
  const slotCorruptionUnlocked = evaluateResonanceSlotUnlockFromContext(
    VOLUME12_RESONANCE_SLOT_MAP.slot_corruption,
    ctx
  ).unlocked;
  const slotCombatUnlocked = evaluateResonanceSlotUnlockFromContext(
    VOLUME12_RESONANCE_SLOT_MAP.slot_combat,
    ctx
  ).unlocked;
  const equippedCount = VOLUME12_RESONANCE_SLOT_IDS.filter(
    (s) => equipped[s] !== null
  ).length;
  return {
    ctx,
    equipped,
    slotExploreUnlocked,
    slotCorruptionUnlocked,
    slotCombatUnlocked,
    equippedCount,
  };
}

export function getV12ExplorationSpeedMultiplier(
  state: GameState,
  node: { mapId?: string } | undefined | null
): number {
  if (!node || typeof node.mapId !== 'string' || !node.mapId.startsWith('xii_')) {
    return 1.0;
  }
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex < 29 || !state.volume12?.enteredAt) {
    return 1.0;
  }
  const snap = getVerifiedV12RuntimeResonanceSnapshot(state);
  const hasExploreVeilStep = snap.equipped.slot_explore === 'insc_exp_veil_step';
  const hasAbyssGazeCrownWithExploreSlot =
    snap.equipped.slot_explore !== null &&
    hasVerifiedV12KeyEquipment(state, 'eq_v12_t2_abyss_gaze_crown');
  const rawMult =
    1 +
    (hasExploreVeilStep ? 0.15 : 0) +
    (hasAbyssGazeCrownWithExploreSlot ? 0.08 : 0);
  return Math.min(1.25, Number(rawMult.toFixed(4)));
}

export interface V12AncestorCounterAttenuation {
  shieldMult: number;
  dmgReductionMult: number;
  healMult: number;
}

export function evaluateV12ChannelBossAttenuation(state: GameState, monster: MonsterDefinition) {
  const has = (id: string) => state.lore.plotFlags.includes('flag_v12_' + id);
  const m = { shieldMult: 1, debuffMult: 1, reviveMult: 1, periodicHealMult: 1,
    dmgReductionMult: 1, debuffDurationMult: 1 };
  switch (monster.id) {
    case 'v12_boss_soul_river_emperor':
      if (has('puz_m02_jiuqu_cleared')) {
        m.shieldMult *= 0.70;
        m.debuffMult *= 0.55;
      }
      if (has('m03_hub_suppressed')) m.shieldMult *= 0.85;
      if (has('prep_soul_river_ready')) m.debuffMult *= 0.70;
      m.shieldMult = Math.max(0.45, m.shieldMult);
      m.debuffMult = Math.max(0.30, m.debuffMult);
      break;
    case 'v12_boss_tomb_coffin_emperor':
      if (has('puz_m05_coffins_sealed')) {
        m.reviveMult *= 0.65;
        m.periodicHealMult *= 0.55;
      }
      if (has('m06_revival_hub_cut')) m.reviveMult *= 0.80;
      if (has('prep_tomb_coffin_ready')) m.dmgReductionMult *= 0.65;
      m.reviveMult = Math.max(0.45, m.reviveMult);
      m.periodicHealMult = Math.max(0.40, m.periodicHealMult);
      m.dmgReductionMult = Math.max(0.50, m.dmgReductionMult);
      break;
    case 'v12_boss_four_poles_emperor':
      if (has('puz_m08_coords_calibrated')) {
        m.debuffMult *= 0.60;
        m.dmgReductionMult *= 0.70;
      }
      if (has('m09_law_hub_vented')) m.dmgReductionMult *= 0.80;
      if (has('prep_four_poles_ready')) m.debuffDurationMult *= 0.70;
      m.debuffMult = Math.max(0.35, m.debuffMult);
      m.dmgReductionMult = Math.max(0.45, m.dmgReductionMult);
  }
  return m;
}

export function evaluateV12AncestorCounterAttenuation(
  state: GameState,
  monster: MonsterDefinition | undefined | null
): V12AncestorCounterAttenuation {
  if (
    !monster ||
    !VOLUME12_ANCESTOR_BOSS_ID_SET.has(monster.id) ||
    !isModEnabled(state, 'perfect_zhetian') ||
    state.realmIndex < 29 ||
    !state.volume12?.enteredAt
  ) {
    return { shieldMult: 1, dmgReductionMult: 1, healMult: 1 };
  }
  const snap = getVerifiedV12RuntimeResonanceSnapshot(state);
  if (snap.equipped.slot_combat === 'insc_cmb_ancestor_counter') {
    // Section 三 复核：phaseShieldHp (shieldHpRatio) 为护盾生命值池而非百分比减伤，
    // 镇祖定岳印仅对十祖阶段百分比减伤 (dmgReductionBonus) 与转阶段回血 (onEnterHealRatio) 削弱 15%，不额外叠加削减护盾生命值。
    return { shieldMult: 1, dmgReductionMult: 0.85, healMult: 0.85 };
  }
  return { shieldMult: 1, dmgReductionMult: 1, healMult: 1 };
}

/**
 * B2-06 + Batch4-D-D: 统一独立战斗机制系数 η_mech（绝不写入 computeDerivedStats 静态面板或 M_sys）。
 * 先计算全部合法机制修正项，再统一收束至 offenseMult ∈ [0.55, 1.20]、defenseTakenMult ∈ [0.80, 1.15]。
 */
export function evaluateV12CombatMechFactor(
  state: GameState,
  monster: MonsterDefinition | undefined,
  options?: { bossPhaseRuntime?: BossPhaseRuntimeState }
): V12CombatMechFactorResult {
  if (
    !monster?.isV12PlateauEntity ||
    state.realmIndex < 29 ||
    !isModEnabled(state, 'perfect_zhetian') ||
    !state.volume12?.enteredAt
  ) {
    return {
      active: false,
      offenseMult: 1.0,
      defenseTakenMult: 1.0,
      reasonTag: 'non_v12',
    };
  }

  const v12 = state.volume12;
  const { stageDef } = resolveV12CanonicalStageDef(state);
  const isAncestor = VOLUME12_ANCESTOR_BOSS_ID_SET.has(monster.id);
  const isCoreOrAltarBoss =
    monster.id === 'v12_boss_core_palace_emperor' ||
    monster.id === 'v12_boss_anlan_altar_protector' ||
    monster.id === 'v12_boss_plateau_consciousness';

  let targetOrder = 0;
  if (monster.id === 'v12_boss_plateau_consciousness') {
    targetOrder = 11;
  } else if (isAncestor) {
    targetOrder = 10;
  } else if (isCoreOrAltarBoss) {
    targetOrder = 8;
  } else if (monster.id === 'v12_boss_core_consciousness_echo') {
    targetOrder = 7;
  } else if (
    monster.id === 'v12_boss_core_city_warden' ||
    Object.prototype.hasOwnProperty.call(VOLUME12_C04_TEN_PALACE_MECH_MAP, monster.id)
  ) {
    targetOrder = 6;
  } else if (monster.level >= 340) {
    targetOrder = 5;
  } else if (monster.level >= 325) {
    targetOrder = 2;
  }

  const orderDelta = stageDef.order - targetOrder;
  let baseOffense = 1.0;
  let baseDefenseTaken = 1.0;
  let reasonTag = '机制平衡';

  if (orderDelta >= 0) {
    baseOffense = Math.min(1.2, 1.0 + orderDelta * 0.04);
    baseDefenseTaken = Math.max(0.84, 1.0 - orderDelta * 0.025);
    reasonTag = '祭道机制适应';
  } else {
    const gap = Math.min(6, Math.abs(orderDelta));
    baseOffense = Math.max(0.55, 1.0 - gap * 0.065);
    baseDefenseTaken = Math.min(1.15, 1.0 + gap * 0.025);
    reasonTag = '高原机制压制';
  }

  let offenseDelta = 0;
  let defenseTakenDelta = 0;

  if ((isAncestor || monster.id === 'v12_boss_plateau_consciousness') && v12.primordialResearch.revivalMechanismCracked) {
    offenseDelta += 0.08;
    defenseTakenDelta -= 0.04;
  }
  if (sanitizeValidV12SageMarks(v12.sageMarks).length >= 3) {
    offenseDelta += 0.03;
  }

  // Batch4-D-D: 已验证道痕印刻与关键装备 η_mech 机制项（先求和，最后统一裁剪硬边界）
  const snap = getVerifiedV12RuntimeResonanceSnapshot(state);
  const isEndgameAltarTarget =
    isV12OnlineOnlyEndgameTarget(monster.mapId, monster.id, monster.mapId) ||
    monster.id === 'v12_boss_plateau_consciousness';

  // 1. 幽冥定盘印：限定区域（XII-H01~H04 与 XII-M18~M21）普通/精英敌人 offenseMult +0.10
  if (
    snap.equipped.slot_explore === 'insc_exp_nether_compass' &&
    (monster.tier === 'normal' || monster.tier === 'elite') &&
    !isAncestor &&
    !isEndgameAltarTarget &&
    V12_NETHER_COMPASS_COMBAT_MAPS.has(monster.mapId)
  ) {
    offenseDelta += 0.1;
  }

  // 2. 厄境淬体印：V12 危险侵蚀区间 [35, 75] 时 defenseTakenMult -0.06
  const curCorruption = sanitizeV12CorruptionValue(v12.v12Corruption);
  if (
    snap.equipped.slot_corruption === 'insc_cor_adversity_ward' &&
    curCorruption >= 35 &&
    curCorruption <= 75
  ) {
    defenseTakenDelta -= 0.06;
  }

  // 3. 断脉裂穹印：非 XII-24 高难首领 offenseMult +0.08（不写静态 armorPen）
  if (
    snap.equipped.slot_combat === 'insc_cmb_jidao_pierce' &&
    monster.tier === 'boss' &&
    !isEndgameAltarTarget
  ) {
    offenseDelta += 0.08;
  }

  // 4. V12-T2·幽冥归流戒：XII-H01~H04、XII-M20、XII-M21 战斗减伤 defenseTakenMult -0.05
  if (
    hasVerifiedV12KeyEquipment(state, 'eq_v12_t2_nether_account_ring') &&
    V12_NETHER_RING_COMBAT_MAPS.has(monster.mapId)
  ) {
    defenseTakenDelta -= 0.05;
  }

  // 5. V12-T3·震源裂岳腕：穿戴且战斗槽激活时，对多阶段首领护盾态 offenseMult +0.06
  const isMultiPhaseTarget = Array.isArray(monster.phases) && monster.phases.length > 0;
  const activeBossRuntime =
    options?.bossPhaseRuntime && options.bossPhaseRuntime.monsterId === monster.id
      ? options.bossPhaseRuntime
      : state.combat?.activeMonsterId === monster.id &&
          state.combat?.bossPhaseState?.monsterId === monster.id
        ? state.combat.bossPhaseState
        : undefined;
  if (
    hasVerifiedV12KeyEquipment(state, 'eq_v12_t3_primal_shatter_gauntlets') &&
    snap.equipped.slot_combat !== null &&
    isMultiPhaseTarget &&
    (activeBossRuntime?.shieldHp ?? 0) > 0
  ) {
    offenseDelta += 0.06;
  }

  // 6. V12-T3·源初共鸣珏：三槽全部解锁且至少装配两枚合法印刻时，defenseTakenMult -0.04
  if (
    hasVerifiedV12KeyEquipment(state, 'eq_v12_t3_celestial_origin_pendant') &&
    snap.slotExploreUnlocked &&
    snap.slotCorruptionUnlocked &&
    snap.slotCombatUnlocked &&
    snap.equippedCount >= 2
  ) {
    defenseTakenDelta -= 0.04;
  }

  const finalOffense = Math.max(0.55, Math.min(1.2, baseOffense + offenseDelta));
  const finalDefenseTaken = Math.max(0.8, Math.min(1.15, baseDefenseTaken + defenseTakenDelta));

  return {
    active: true,
    offenseMult: Number(finalOffense.toFixed(4)),
    defenseTakenMult: Number(finalDefenseTaken.toFixed(4)),
    reasonTag,
  };
}

const V12_OFFICIAL_GATHERING_ACTION_MAP: ReadonlyMap<string, GatheringAction> = new Map(
  GATHERING_ACTIONS.filter((a) => a.modId === 'perfect_zhetian').map((a) => [a.id, a])
);

function resolveWhitelistedV12GatherBonusItemId(action: GatheringAction): string {
  const candidate = action.outputItemId;
  const def = ITEMS[candidate];
  if (
    def &&
    def.stackable &&
    candidate !== 'mat_v12_primordial_l2_sample' &&
    candidate !== VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID &&
    !candidate.includes('l2') &&
    !candidate.includes('dao_trace') &&
    (def.category === 'material' || def.category === 'herb')
  ) {
    return candidate;
  }
  return 'mat_v12_primordial_l1_fragment';
}

export function isOfficialV12GatheringAction(action: GatheringAction | undefined | null): boolean {
  if (!action || typeof action.id !== 'string') return false;
  const officialAction = V12_OFFICIAL_GATHERING_ACTION_MAP.get(action.id);
  return (
    !!officialAction &&
    officialAction.id === action.id &&
    action.modId === 'perfect_zhetian' &&
    typeof officialAction.reqMapId === 'string' &&
    isV12Map(officialAction.reqMapId)
  );
}

const unpopulatedV12GatherCredentials = new WeakMap<V12GatherCompletionCredential, never>();

export function validateV12GatherSettlePermissions(
  state: GameState,
  action: GatheringAction | undefined | null,
  effectiveNow: number
): { ok: true; officialAction: GatheringAction } | { ok: false } {
  if (
    !action ||
    typeof action.id !== 'string' ||
    !isValidNowTimestamp(effectiveNow) ||
    effectiveNow > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS ||
    !isModEnabled(state, 'perfect_zhetian') ||
    state.realmIndex < 29 ||
    !state.volume12?.enteredAt
  ) {
    return { ok: false };
  }
  const officialAction = V12_OFFICIAL_GATHERING_ACTION_MAP.get(action.id);
  if (
    !officialAction ||
    officialAction.id !== action.id ||
    action.modId !== officialAction.modId ||
    action.reqMapId !== officialAction.reqMapId ||
    action.outputItemId !== officialAction.outputItemId ||
    officialAction.modId !== 'perfect_zhetian' ||
    typeof officialAction.reqMapId !== 'string' ||
    !isV12Map(officialAction.reqMapId)
  ) {
    return { ok: false };
  }
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '玄渊析矿印采集共鸣结算');
  if (!writeGate.allowed) {
    return { ok: false };
  }
  const gatherAccess = checkV12GatheringAccess(state, officialAction);
  if (!gatherAccess.ok) {
    return { ok: false };
  }
  const mapAuth = checkV12OperationAuthority(
    state,
    'map_travel',
    officialAction.reqMapId,
    effectiveNow
  );
  if (!mapAuth.ok || !state.unlockedMaps.includes(officialAction.reqMapId)) {
    return { ok: false };
  }
  const snap = getVerifiedV12RuntimeResonanceSnapshot(state);
  if (snap.equipped.slot_explore !== 'insc_exp_abyss_miner') {
    return { ok: false };
  }
  return { ok: true, officialAction };
}

export interface PreparedV12GatherResonancePlan {
  readonly credentialId: string;
  readonly seq: number;
  readonly saveId: string;
  readonly saveVersion: number;
  readonly actionId: string;
  readonly actionModId: 'perfect_zhetian';
  readonly mapId: string;
  readonly outputItemId: string;
  readonly source: V12GatherCompletionSource;
  readonly offlineBatchId: string | null;
  readonly batchEndAt: number | null;
  readonly verifiedCompletions: number;
  readonly issuedAt: number;
  readonly bonusItemId: string;
  readonly bonusCount: number;
  readonly prevProgress: number;
  readonly nextProgress: number;
  readonly nextSettledIds: readonly string[];
  readonly prevNextSeq: number;
  readonly prevLastSettledSeq: number;
  readonly prevLastSettledAt: number;
  readonly watermarkAdvance: number;
}

/**
 * 严格纯只读共鸣结算规划计算函数（不修改任何存档状态、不入库、不签发凭证）：
 * 仅在内部计算所有边界、防重放序号、时间水位线与余数校验通过后返回不可变计划。
 */
export function prepareV12GatherResonancePlan(
  state: GameState,
  action: GatheringAction | undefined | null,
  params: {
    source: V12GatherCompletionSource;
    verifiedCompletions: number;
    offlineBatchId?: string | null;
    batchEndAt?: number | null;
    now: number;
  }
): PreparedV12GatherResonancePlan | null {
  if (!params || (params.source !== 'online' && params.source !== 'offline')) {
    return null;
  }
  const effectiveNow = params.now;
  if (!isValidNowTimestamp(effectiveNow) || effectiveNow > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS) {
    return null;
  }
  if (
    typeof params.verifiedCompletions !== 'number' ||
    !Number.isSafeInteger(params.verifiedCompletions) ||
    params.verifiedCompletions < 1 ||
    params.verifiedCompletions > MAX_V12_OFFLINE_GATHER_COMPLETIONS
  ) {
    return null;
  }
  if (params.source === 'online') {
    if (
      params.verifiedCompletions !== 1 ||
      params.offlineBatchId != null ||
      state.activity?.type !== 'gathering' ||
      state.activity.actionId !== action?.id
    ) {
      return null;
    }
  } else {
    if (typeof params.offlineBatchId !== 'string' || !params.offlineBatchId.trim()) {
      return null;
    }
  }

  const perm = validateV12GatherSettlePermissions(state, action, effectiveNow);
  if (!perm.ok) {
    return null;
  }
  const { officialAction } = perm;
  const saveId =
    typeof state.saveId === 'string' && state.saveId.trim() ? state.saveId.trim() : '';
  if (!saveId) {
    return null;
  }
  const saveVersion =
    typeof state.version === 'number' && Number.isSafeInteger(state.version) ? state.version : 0;

  const v12 = state.volume12!;
  const prevSettledIds = sanitizeV12GatherResonanceSettledIds(v12.v12GatherResonanceSettledIds);
  const offlineBatchId =
    params.source === 'offline' ? params.offlineBatchId!.trim() : null;
  const batchMarker = offlineBatchId ? `batch:${offlineBatchId}` : null;
  if (batchMarker !== null && prevSettledIds.includes(batchMarker)) {
    return null;
  }

  const prevNextSeq = sanitizeV12GatherResonanceNextSeq(v12.v12GatherResonanceNextSeq);
  const prevLastSettledSeq = sanitizeV12GatherResonanceLastSettledSeq(
    v12.v12GatherResonanceLastSettledSeq,
    prevNextSeq
  );
  const seqBase = Math.max(prevNextSeq, prevLastSettledSeq);
  if (seqBase >= Number.MAX_SAFE_INTEGER || !Number.isSafeInteger(seqBase + 1)) {
    return null;
  }
  const seq = seqBase + 1;

  const rawBatchEndAt =
    params.source === 'offline'
      ? Math.floor(params.batchEndAt !== undefined && params.batchEndAt !== null ? params.batchEndAt : effectiveNow)
      : null;
  if (
    rawBatchEndAt !== null &&
    (!Number.isFinite(rawBatchEndAt) || rawBatchEndAt > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS)
  ) {
    return null;
  }
  const prevLastSettledAt = sanitizeV12GatherResonanceLastSettledAt(v12.v12GatherResonanceLastSettledAt);
  if (params.source === 'offline' && rawBatchEndAt !== null && rawBatchEndAt <= prevLastSettledAt) {
    return null;
  }

  const credentialId = `v12gc_${params.source}_${saveId}_${seq}_${Math.floor(effectiveNow)}`;
  if (prevSettledIds.includes(credentialId) || seq <= prevLastSettledSeq) {
    return null;
  }

  const prevProgress = sanitizeV12GatherResonanceProgress(v12.v12GatherResonanceProgress);
  const bonusItemId = resolveWhitelistedV12GatherBonusItemId(officialAction);
  const totalTicks = prevProgress + params.verifiedCompletions;
  if (!Number.isSafeInteger(totalTicks) || totalTicks < 1) {
    return null;
  }
  const bonusCount = Math.floor(totalTicks / 5);
  const nextProgress = totalTicks % 5;
  if (!Number.isSafeInteger(bonusCount) || bonusCount < 0) {
    return null;
  }

  const beforeQty = getItemCount(state, bonusItemId);
  if (
    !Number.isSafeInteger(beforeQty) ||
    beforeQty < 0 ||
    bonusCount > Number.MAX_SAFE_INTEGER - beforeQty
  ) {
    return null;
  }

  const nextIds = [...prevSettledIds, credentialId];
  if (batchMarker !== null) {
    nextIds.push(batchMarker);
  }
  const boundedNextIds =
    nextIds.length > MAX_V12_GATHER_SETTLED_IDS
      ? nextIds.slice(nextIds.length - MAX_V12_GATHER_SETTLED_IDS)
      : nextIds;

  const issuedAt = Math.floor(effectiveNow);
  const watermarkAdvance = rawBatchEndAt ?? issuedAt;

  return Object.freeze({
    credentialId,
    seq,
    saveId,
    saveVersion,
    actionId: officialAction.id,
    actionModId: 'perfect_zhetian',
    mapId: officialAction.reqMapId!,
    outputItemId: officialAction.outputItemId,
    source: params.source,
    offlineBatchId,
    batchEndAt: rawBatchEndAt,
    verifiedCompletions: params.verifiedCompletions,
    issuedAt,
    bonusItemId,
    bonusCount,
    prevProgress,
    nextProgress,
    nextSettledIds: Object.freeze(boundedNextIds),
    prevNextSeq,
    prevLastSettledSeq,
    prevLastSettledAt,
    watermarkAdvance,
  });
}

/**
 * 对外仅暴露严格 fail-closed 的凭证核销防绕过检测口：
 * 本模块不导出也不内部填充任何外部可获取凭证，所有外部构造/伪造/数字入参一律安全拒绝（零状态修改）。
 */
export function settleV12GatherResonanceBonus(
  state: GameState,
  _action: GatheringAction | undefined | null,
  credential: V12GatherCompletionCredential | null | undefined,
  _now?: number
): {
  triggered: boolean;
  bonusCount: number;
  itemId: string | null;
  prevProgress: number;
  nextProgress: number;
} {
  const prevProgress = sanitizeV12GatherResonanceProgress(state.volume12?.v12GatherResonanceProgress);
  if (credential && typeof credential === 'object') {
    void unpopulatedV12GatherCredentials.get(credential);
  }
  return {
    triggered: false,
    bonusCount: 0,
    itemId: null,
    prevProgress,
    nextProgress: prevProgress,
  };
}

export interface UnifiedOfflineWindowResult {
  effectiveStart: number;
  durationSec: number;
  cappedAt24h: boolean;
  prevGlobalWatermark: number;
}

const UNIFIED_MAX_OFFLINE_SECONDS = 24 * 60 * 60;

/**
 * 统一在线/离线全局水位线有效窗口计算（有显式 windowStartAt 与无显式窗口共享同一规则）：
 * effectiveStart = Math.max(requestedStart, previousGlobalWatermark)
 */
export function resolveUnifiedOfflineWindow(
  state: GameState,
  elapsedSecondsRaw: number,
  options: {
    now: number;
    windowStartAt?: number;
  }
): UnifiedOfflineWindowResult | null {
  if (
    !options ||
    !isValidNowTimestamp(options.now) ||
    options.now > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
  ) {
    return null;
  }
  const settlementNow = options.now;
  if (!Number.isFinite(elapsedSecondsRaw) || elapsedSecondsRaw <= 0) {
    return null;
  }

  const prevGlobalWatermark =
    typeof state.offlineMeta?.lastSettledAt === 'number' &&
    Number.isFinite(state.offlineMeta.lastSettledAt) &&
    state.offlineMeta.lastSettledAt > 0 &&
    state.offlineMeta.lastSettledAt <= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
      ? state.offlineMeta.lastSettledAt
      : 0;

  const hasExplicitWindow = options.windowStartAt !== undefined;
  let effectiveStart = 0;

  if (hasExplicitWindow) {
    const windowStart = options.windowStartAt!;
    if (
      typeof windowStart !== 'number' ||
      !Number.isFinite(windowStart) ||
      windowStart < 0 ||
      windowStart > settlementNow
    ) {
      return null;
    }
    effectiveStart = Math.max(windowStart, prevGlobalWatermark);
  } else {
    if (elapsedSecondsRaw < 10) return null; // Ignore trivial <10s reloads
    const requestedSec = Math.floor(elapsedSecondsRaw);
    const requestedStart = Math.max(0, settlementNow - requestedSec * 1000);
    effectiveStart = Math.max(requestedStart, prevGlobalWatermark);
  }

  const unconsumedMs = settlementNow - effectiveStart;
  if (unconsumedMs < 10_000) {
    return null;
  }
  const unconsumedSecRaw = Math.floor(unconsumedMs / 1000);
  const cappedAt24h = unconsumedSecRaw > UNIFIED_MAX_OFFLINE_SECONDS;
  const durationSec = Math.min(UNIFIED_MAX_OFFLINE_SECONDS, unconsumedSecRaw);
  return {
    effectiveStart,
    durationSec,
    cappedAt24h,
    prevGlobalWatermark,
  };
}

// =========================================================================
// Batch4-D-E: Read-only UI Overview Builders (reuse D-A..D-D authoritative rules)
// =========================================================================

export interface V12DaoTraceSourceEntryView {
  id: string;
  category: string;
  amount: number;
  chapterOrStage: string;
  mapId?: string;
  label: string;
  recorded: boolean;
  overflowed: boolean;
  overflowAmount: number;
  settledVia?: 'online' | 'offline';
}

export interface V12DaoTraceLedgerOverview {
  rawDaoTrace: number;
  verifiedDaoTrace: number;
  maxDaoTrace: number;
  pct: number;
  residueItemId: string;
  residueItemName: string;
  residueCount: number;
  recordedCount: number;
  totalOfficialSources: number;
  overflowRecords: (Volume12DaoTraceOverflowRecord & { label: string })[];
  sources: V12DaoTraceSourceEntryView[];
}

export function getV12DaoTraceLedgerOverview(state: GameState): V12DaoTraceLedgerOverview {
  const v12 = state.volume12;
  const rawDaoTrace = normalizeV12DaoTraceInsight(v12?.daoTraceInsight ?? 0);
  const evInput = v12 ? extractV12AuthorityEvidenceFromState(state) : null;
  const verified = evInput ? resolveVerifiedV12AuthorityEvidence(evInput) : null;
  const verifiedDaoTrace =
    isModEnabled(state, 'perfect_zhetian') && v12?.enteredAt
      ? normalizeV12DaoTraceInsight(verified?.verifiedDaoTraceInsight ?? 0)
      : 0;
  const recordedSet = new Set(v12?.daoTraceSourcesRecorded ?? []);
  const overflowBySource = new Map<string, Volume12DaoTraceOverflowRecord>();
  const overflowRecords: (Volume12DaoTraceOverflowRecord & { label: string })[] = [];

  for (const rec of v12?.daoTraceOverflowSourcesRecorded ?? []) {
    if (!rec || typeof rec.sourceId !== 'string') continue;
    const spec = VOLUME12_DAO_TRACE_SOURCE_MAP[rec.sourceId];
    if (!spec) continue;
    overflowBySource.set(rec.sourceId, rec);
    overflowRecords.push({
      ...rec,
      label: spec.label,
    });
  }

  const sources: V12DaoTraceSourceEntryView[] = VOLUME12_DAO_TRACE_REWARD_SOURCES.map((spec) => {
    const ov = overflowBySource.get(spec.id);
    return {
      id: spec.id,
      category: spec.category,
      amount: spec.amount,
      chapterOrStage: spec.chapterOrStage,
      mapId: spec.mapId,
      label: spec.label,
      recorded: recordedSet.has(spec.id),
      overflowed: Boolean(ov),
      overflowAmount: ov?.overflowAmount ?? 0,
      settledVia: ov?.settledVia,
    };
  });

  const residueItemId = VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID;
  const residueItemName = ITEMS[residueItemId]?.name ?? '余痕精魄';
  const residueCount = getItemCount(state, residueItemId);

  return {
    rawDaoTrace,
    verifiedDaoTrace,
    maxDaoTrace: VOLUME12_DAO_TRACE_MAX,
    pct: Math.min(100, Math.round((verifiedDaoTrace / VOLUME12_DAO_TRACE_MAX) * 100)),
    residueItemId,
    residueItemName,
    residueCount,
    recordedCount: sources.filter((s) => s.recorded).length,
    totalOfficialSources: VOLUME12_DAO_TRACE_REWARD_SOURCES.length,
    overflowRecords,
    sources,
  };
}

export interface V12KeyGearStatDiffLine {
  label: string;
  candidateText: string;
  currentText: string;
  deltaText: string;
  positive: boolean;
  neutral: boolean;
}

export interface V12KeyGearEntryView {
  itemId: string;
  item: ItemDefinition;
  tierLabel: 'T2' | 'T3';
  mechanismEffectText: string;
  recipe: CraftingRecipe;
  recipeAuthority: ReturnType<typeof checkV12RecipeAuthority>;
  forgingSkillLevel: number;
  levelOk: boolean;
  ingredients: {
    itemId: string;
    name: string;
    have: number;
    required: number;
    ok: boolean;
  }[];
  matsOk: boolean;
  equippedSlot: EquipmentSlot | null;
  equippedSlotLabel: string | null;
  bagItemUid: string | null;
  bagCount: number;
  isRing: boolean;
  ringAutoTargetSlot: EquipmentSlot | null;
  requiresRingReplaceChoice: boolean;
  compareSlot: EquipmentSlot;
  compareSlotLabel: string;
  currentlyEquippedItemName: string | null;
  currentlyEquippedProtected: boolean;
  statDiffs: V12KeyGearStatDiffLine[];
}

export interface V12KeyGearOverview {
  gearCountEquipped: number;
  totalKeyGearCount: number;
  mGear: number;
  mGearMax: number;
  unlockedRingCount: number;
  ringSlots: {
    slot: EquipmentSlot;
    label: string;
    unlocked: boolean;
    equippedItemId: string | null;
    equippedName: string | null;
    isProtected: boolean;
  }[];
  ringAutoPriority: readonly EquipmentSlot[];
  protectedRingIds: readonly string[];
  items: V12KeyGearEntryView[];
}

const V12_KEY_GEAR_MECHANISM_TEXT: Record<string, string> = {
  eq_v12_t2_samsara_purify_belt:
    'D-D 机制：危险 V12 地图统一环境乘区 0.90（先乘后封底 ≥0.55）；在线使用净蚀丹药额外恢复 5% 最大气血（离线不自动消耗）。',
  eq_v12_t2_abyss_gaze_crown:
    'D-D 机制：穿戴且探索共鸣槽激活时，V12 计时观摩探索加速 +8%（与影步溯源印共享 +25% 封顶）。',
  eq_v12_t2_nether_account_ring:
    'D-D 机制：古地府（XII-H01~H04）与深渊核心（XII-M20/M21）环境乘区 0.92，且战斗机制减伤 defenseTakenMult -0.05。',
  eq_v12_t3_primal_shatter_gauntlets:
    'D-D 机制：穿戴且战斗共鸣槽激活时，对多阶段首领护盾态提供 offenseMult +0.06。',
  eq_v12_t3_celestial_origin_pendant:
    'D-D 机制：三槽全解锁且已装配 ≥2 枚合法印刻时，战斗机制减伤 defenseTakenMult -0.04（不改 M_sys 与祭坛窗口）。',
};

function buildGearDiffLines(
  candidateDef: ItemDefinition,
  currentItem: { itemId: string; rarity: keyof typeof RARITY_META; enhanceLevel?: number } | undefined
): V12KeyGearStatDiffLine[] {
  const candMult = RARITY_META[candidateDef.rarity]?.statMult ?? 1;
  const curDef = currentItem ? ITEMS[currentItem.itemId] : undefined;
  const curMult = currentItem
    ? (RARITY_META[currentItem.rarity]?.statMult ?? 1) * (1 + (currentItem.enhanceLevel ?? 0) * 0.1)
    : 0;

  const specs: {
    key: keyof NonNullable<ItemDefinition['baseStats']>;
    label: string;
    isPct?: boolean;
    scaled?: boolean;
  }[] = [
    { key: 'atk', label: '攻击力', scaled: true },
    { key: 'def', label: '防御力', scaled: true },
    { key: 'maxHp', label: '气血上限', scaled: true },
    { key: 'maxQi', label: '内力上限', scaled: true },
    { key: 'dmgReduction', label: '伤害减免', isPct: true },
    { key: 'critRate', label: '暴击率', isPct: true },
    { key: 'armorPen', label: '破甲率', isPct: true },
    { key: 'attackSpeed', label: '攻速加成', isPct: true },
    { key: 'comboRate', label: '连击率', isPct: true },
    { key: 'comprehension', label: '悟性', scaled: true },
  ];

  const lines: V12KeyGearStatDiffLine[] = [];
  for (const sp of specs) {
    const rawCand = candidateDef.baseStats?.[sp.key];
    const rawCur = curDef?.baseStats?.[sp.key];
    const candRaw = typeof rawCand === 'number' ? rawCand : 0;
    const curRaw = typeof rawCur === 'number' ? rawCur : 0;
    if (candRaw === 0 && curRaw === 0) continue;

    const candVal = sp.scaled ? Math.round(candRaw * candMult) : candRaw;
    const curVal = curDef ? (sp.scaled ? Math.round(curRaw * curMult) : curRaw) : 0;
    const diff = candVal - curVal;

    const fmt = (v: number): string =>
      sp.isPct ? `${(v * 100).toFixed(1)}%` : formatCompactCn(v);
    const fmtDelta = (d: number): string => {
      if (Math.abs(d) < 1e-9) return '持平';
      const sign = d > 0 ? '+' : '-';
      return sp.isPct
        ? `${sign}${(Math.abs(d) * 100).toFixed(1)}%`
        : `${sign}${formatCompactCn(Math.abs(d))}`;
    };

    lines.push({
      label: sp.label,
      candidateText: fmt(candVal),
      currentText: curDef ? fmt(curVal) : '空位 (0)',
      deltaText: fmtDelta(diff),
      positive: diff > 0,
      neutral: Math.abs(diff) < 1e-9,
    });
  }
  return lines;
}

export function getV12KeyGearOverview(state: GameState): V12KeyGearOverview {
  const unlockedRingCount = getUnlockedRingCount(state.realmIndex);
  const allRingSlots: EquipmentSlot[] = ['ring1', 'ring2', ...EXTRA_RING_SLOTS];
  const ringSlots = allRingSlots.map((slot, idx) => {
    const unlocked = idx < unlockedRingCount;
    const eq = state.equipment[slot];
    const def = eq ? ITEMS[eq.itemId] : undefined;
    return {
      slot,
      label: SLOT_LABELS[slot] ?? slot,
      unlocked,
      equippedItemId: eq?.itemId ?? null,
      equippedName: def?.name ?? null,
      isProtected: isProtectedRingItemId(eq?.itemId),
    };
  });

  const multEval = evaluateV12PanelMultipliers(state);
  const forgingSkillLevel = state.skills.artifactForging?.level ?? 1;

  const items: V12KeyGearEntryView[] = VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES.map((recipe) => {
    const itemId = recipe.outputItemId;
    const item = VOLUME12_BATCH4_D_KEY_EQUIPMENT_ITEMS[itemId] ?? ITEMS[itemId];
    const isRing = Boolean(item.slot?.startsWith('ring'));
    const equippedSlot = findEquippedSlotByItemId(state, itemId);
    const bagMatches = state.inventory.filter((i) => i.itemId === itemId);
    const bagItemUid = bagMatches[0]?.uid ?? null;
    const ringAutoTargetSlot = isRing ? resolveEquipmentTargetSlot(state, 'ring2') : null;
    const compareSlot: EquipmentSlot =
      equippedSlot ??
      (isRing ? ringAutoTargetSlot ?? 'ring2' : (item.slot ?? 'helmet'));
    const currentEq = state.equipment[compareSlot];
    const currentEqDef = currentEq ? ITEMS[currentEq.itemId] : undefined;

    const recipeAuthority = checkV12RecipeAuthority(state, recipe);
    const ingredients = recipe.ingredients.map((ing) => {
      const avail = getCraftingAvailableItemCount(state, ing.itemId);
      return {
        itemId: ing.itemId,
        name: ITEMS[ing.itemId]?.name ?? ing.itemId,
        have: avail.total,
        required: ing.count,
        ok: avail.total >= ing.count,
      };
    });

    return {
      itemId,
      item,
      tierLabel: item.v12GearResonanceTier === 3 ? 'T3' : 'T2',
      mechanismEffectText: V12_KEY_GEAR_MECHANISM_TEXT[itemId] ?? item.description,
      recipe,
      recipeAuthority,
      forgingSkillLevel,
      levelOk: forgingSkillLevel >= recipe.reqLevel,
      ingredients,
      matsOk: ingredients.every((i) => i.ok),
      equippedSlot,
      equippedSlotLabel: equippedSlot ? SLOT_LABELS[equippedSlot] ?? equippedSlot : null,
      bagItemUid,
      bagCount: bagMatches.reduce((sum, e) => sum + e.quantity, 0),
      isRing,
      ringAutoTargetSlot,
      requiresRingReplaceChoice: isRing && ringAutoTargetSlot === null,
      compareSlot,
      compareSlotLabel: SLOT_LABELS[compareSlot] ?? compareSlot,
      currentlyEquippedItemName: currentEqDef?.name ?? null,
      currentlyEquippedProtected: isProtectedRingItemId(currentEq?.itemId),
      statDiffs: buildGearDiffLines(item, currentEq),
    };
  });

  return {
    gearCountEquipped: items.filter((i) => i.equippedSlot !== null).length,
    totalKeyGearCount: items.length,
    mGear: multEval.mGear,
    mGearMax: 12.5,
    unlockedRingCount,
    ringSlots,
    ringAutoPriority: V12_RING_AUTO_EQUIP_PRIORITY,
    protectedRingIds: V12_PROTECTED_RING_ITEM_IDS,
    items,
  };
}

export interface V12CorruptionBreakdownOverview {
  currentCorruption: number;
  offlineCap: number;
  badEndingThreshold: number;
  resistCap: number;
  passiveResist: number;
  passiveStageLabel: string;
  activeResist: number;
  uncappedTotalResist: number;
  totalResist: number;
  isResistCapped: boolean;
  permanentContributors: {
    id: string;
    label: string;
    kind: 'realm_passive' | 'technique_or_sage';
    bonusPct: number;
    active: boolean;
    sourceNote: string;
  }[];
  targetMapId: string;
  targetMapName: string;
  isTargetMapV12: boolean;
  baseRatePerMin: number;
  envMultEval: ReturnType<typeof evaluateV12CorruptionEnvMultiplier>;
  isEnvFloored: boolean;
  effectiveRatePerMin: number;
  hasExtraCorruptionPressure: boolean;
  pressureLabel: string;
  mechanisms: {
    id: string;
    name: string;
    category: 'inscription' | 'equipment';
    active: boolean;
    effectText: string;
    statusReason: string;
  }[];
  consumables: {
    itemId: 'pill_v12_clear_origin_elixir' | 'pill_v12_pure_lotus_dew';
    name: string;
    count: number;
    baseReduce: number;
    effectiveOnlineReduce: number;
    beltBonusHealActive: boolean;
    offlineAutoConsume: false;
  }[];
  explorationSpeed: {
    multiplier: number;
    bonusPct: number;
    capPct: number;
    veilStepActive: boolean;
    crownActive: boolean;
    exploreSlotActive: boolean;
  };
}

export function getV12CorruptionBreakdownOverview(
  state: GameState,
  targetMapId?: string
): V12CorruptionBreakdownOverview {
  const v12 = state.volume12;
  const currentCorruption = sanitizeV12CorruptionValue(v12?.v12Corruption ?? 0);
  const { stageDef } = resolveV12CanonicalStageDef(state);
  const passiveResist = getV12PassiveRealmResistance(state);
  const activeResist = getV12ActiveCorruptionResistance(state);
  const uncappedTotalResist = Number((passiveResist + activeResist).toFixed(4));
  const totalResist = getV12CorruptionResistance(state);
  const isResistCapped = uncappedTotalResist > V12_CORRUPTION_RESIST_CAP + 1e-6;

  const flags = state.lore?.plotFlags ?? [];
  const permanentContributors: V12CorruptionBreakdownOverview['permanentContributors'] = [
    {
      id: 'r29_passive',
      label: `R29 境界被动抗蚀（${stageDef.label}）`,
      kind: 'realm_passive',
      bonusPct: Math.round(passiveResist * 100),
      active: passiveResist > 0,
      sourceNote: '随 R29 内部 13 阶突破永久提升（最高 25%）',
    },
    {
      id: 'tech_immortal_sutra',
      label: '《天帝经》 / 《源碑真经》',
      kind: 'technique_or_sage',
      bonusPct: 25,
      active: Boolean(
        state.techniques['tech_immortal_sutra'] || state.techniques['tech_v10_origin_stele_sutra']
      ),
      sourceNote: '功法永久抗蚀 +25%',
    },
    {
      id: 'tech_eternal_immortality',
      label: '《不灭经》 / 帝关石昊先贤印记',
      kind: 'technique_or_sage',
      bonusPct: 25,
      active: Boolean(
        state.techniques['tech_eternal_immortality'] ||
          flags.includes('flag_v12_sage_diguan_shihao_mark')
      ),
      sourceNote: '功法或先贤印记永久抗蚀 +25%',
    },
    {
      id: 'tech_tahua_free_method',
      label: '《他化自在法》 / 荒天帝印记',
      kind: 'technique_or_sage',
      bonusPct: 20,
      active: Boolean(
        state.techniques['tech_tahua_free_method'] || flags.includes('flag_v12_sage_huang_mark')
      ),
      sourceNote: '功法或先贤印记永久抗蚀 +20%',
    },
    {
      id: 'research_consciousness',
      label: '高原意识研究实证',
      kind: 'technique_or_sage',
      bonusPct: 5,
      active: Boolean(v12?.primordialResearch?.plateauConsciousnessStudied),
      sourceNote: '研究里程碑永久抗蚀 +5%',
    },
  ];

  const resolvedMapId =
    targetMapId && VOLUME12_MAPS[targetMapId]
      ? targetMapId
      : isV12Map(state.currentMapId)
        ? state.currentMapId
        : 'xii_m01_wan_hun_ferry';
  const mapDef = VOLUME12_MAPS[resolvedMapId];
  const isTargetMapV12 = Boolean(mapDef);
  const baseRatePerMin = mapDef?.v12CorruptionRatePerMin ?? 0;
  const envMultEval = evaluateV12CorruptionEnvMultiplier(state, resolvedMapId);
  const isEnvFloored = envMultEval.calculatedEnvMult < 0.55 - 1e-6;
  const effectiveRatePerMin = Number(
    (baseRatePerMin * (1 - totalResist) * envMultEval.finalEnvMult).toFixed(4)
  );

  const inDangerZone = currentCorruption >= 35 && currentCorruption <= 75;
  const hasExtraCorruptionPressure =
    baseRatePerMin >= 3.6 || currentCorruption >= 35 || envMultEval.baseEnvMult > 1;
  const pressureLabel =
    currentCorruption >= 80
      ? '极危警戒（接近在线 100 永寂堕化线，请立即净蚀！）'
      : baseRatePerMin >= 5.0
        ? `核心高压侵蚀带（基础 ${baseRatePerMin.toFixed(1)}/min，折减后 ${effectiveRatePerMin.toFixed(2)}/min）`
        : baseRatePerMin >= 3.6
          ? `缓冲高浓侵蚀带（基础 ${baseRatePerMin.toFixed(1)}/min，折减后 ${effectiveRatePerMin.toFixed(2)}/min）`
          : inDangerZone
            ? '处于 [35, 75] 危险侵蚀区间'
            : `常规高原侵蚀压力（折减后 ${effectiveRatePerMin.toFixed(2)}/min）`;

  const snap = getVerifiedV12RuntimeResonanceSnapshot(state);
  const beltEquipped = hasVerifiedV12KeyEquipment(state, 'eq_v12_t2_samsara_purify_belt');
  const ringEquipped = hasVerifiedV12KeyEquipment(state, 'eq_v12_t2_nether_account_ring');
  const crownEquipped = hasVerifiedV12KeyEquipment(state, 'eq_v12_t2_abyss_gaze_crown');
  const echoEquipped = snap.equipped.slot_corruption === 'insc_cor_elixir_echo';

  const mechanisms: V12CorruptionBreakdownOverview['mechanisms'] = [
    {
      id: 'insc_cor_amber_seal',
      name: '镇渊滤雾印（侵蚀共鸣槽）',
      category: 'inscription',
      active: envMultEval.inscEnvFactor < 1,
      effectText: 'XII-M18~M24 与 XII-H04 环境乘区 ×0.82（统一连乘后封底 0.55）',
      statusReason:
        snap.equipped.slot_corruption === 'insc_cor_amber_seal'
          ? envMultEval.inscEnvFactor < 1
            ? '当前地图已生效（×0.82）'
            : '已装备，但仅在核心/祭坛/XII-H04 生效'
          : '未在澄源抗蚀槽装备',
    },
    {
      id: 'insc_cor_elixir_echo',
      name: '清源回甘印（侵蚀共鸣槽）',
      category: 'inscription',
      active: echoEquipped,
      effectText: '在线主动服用净蚀丹药额外降蚀 +8（离线不生效、不自动使用）',
      statusReason: echoEquipped ? '已装备 · 在线服用丹药额外 -8' : '未在澄源抗蚀槽装备',
    },
    {
      id: 'insc_cor_adversity_ward',
      name: '厄境淬体印（侵蚀共鸣槽）',
      category: 'inscription',
      active: snap.equipped.slot_corruption === 'insc_cor_adversity_ward' && inDangerZone,
      effectText: '侵蚀值位于 [35, 75] 区间时，战斗受击倍率 defenseTakenMult -0.06',
      statusReason:
        snap.equipped.slot_corruption === 'insc_cor_adversity_ward'
          ? inDangerZone
            ? `已触发（当前侵蚀 ${currentCorruption.toFixed(1)} ∈ [35, 75]）`
            : `已装备待机（当前侵蚀 ${currentCorruption.toFixed(1)} 不在 [35, 75]）`
          : '未在澄源抗蚀槽装备',
    },
    {
      id: 'eq_v12_t2_samsara_purify_belt',
      name: 'V12-T2·净世束心带（腰带）',
      category: 'equipment',
      active: beltEquipped,
      effectText: '全 V12 环境乘区 ×0.90；在线服用净蚀丹额外恢复 5% 最大气血',
      statusReason: beltEquipped ? '已穿戴于腰带 · 环境 ×0.90 & 丹药回血生效' : '未穿戴',
    },
    {
      id: 'eq_v12_t2_nether_account_ring',
      name: 'V12-T2·幽冥归流戒（戒孔）',
      category: 'equipment',
      active: envMultEval.ringEnvFactor < 1,
      effectText: 'XII-H01~H04 与 XII-M20/M21 环境乘区 ×0.92，战斗机制减伤 -0.05',
      statusReason: ringEquipped
        ? envMultEval.ringEnvFactor < 1
          ? '当前地图已生效（×0.92 & -0.05）'
          : '已穿戴，仅在古地府及 XII-M20/M21 生效'
        : '未穿戴于已解锁戒孔',
    },
  ];

  const consumables: V12CorruptionBreakdownOverview['consumables'] = [
    {
      itemId: 'pill_v12_clear_origin_elixir',
      name: ITEMS.pill_v12_clear_origin_elixir?.name ?? '清源稳神丹',
      count: getItemCount(state, 'pill_v12_clear_origin_elixir'),
      baseReduce: 40,
      effectiveOnlineReduce: 40 + (echoEquipped ? 8 : 0),
      beltBonusHealActive: beltEquipped,
      offlineAutoConsume: false,
    },
    {
      itemId: 'pill_v12_pure_lotus_dew',
      name: ITEMS.pill_v12_pure_lotus_dew?.name ?? '净世莲心露',
      count: getItemCount(state, 'pill_v12_pure_lotus_dew'),
      baseReduce: 65,
      effectiveOnlineReduce: 65 + (echoEquipped ? 8 : 0),
      beltBonusHealActive: beltEquipped,
      offlineAutoConsume: false,
    },
  ];

  const speedMult = getV12ExplorationSpeedMultiplier(state, { mapId: resolvedMapId });
  const veilStepActive = snap.equipped.slot_explore === 'insc_exp_veil_step';
  const exploreSlotActive = snap.equipped.slot_explore !== null;

  return {
    currentCorruption,
    offlineCap: V12_CORRUPTION_OFFLINE_CAP,
    badEndingThreshold: V12_CORRUPTION_BAD_ENDING_THRESHOLD,
    resistCap: V12_CORRUPTION_RESIST_CAP,
    passiveResist,
    passiveStageLabel: stageDef.label,
    activeResist,
    uncappedTotalResist,
    totalResist,
    isResistCapped,
    permanentContributors,
    targetMapId: resolvedMapId,
    targetMapName: mapDef?.name ?? resolvedMapId,
    isTargetMapV12,
    baseRatePerMin,
    envMultEval,
    isEnvFloored,
    effectiveRatePerMin,
    hasExtraCorruptionPressure,
    pressureLabel,
    mechanisms,
    consumables,
    explorationSpeed: {
      multiplier: speedMult,
      bonusPct: Math.round((speedMult - 1) * 100),
      capPct: 25,
      veilStepActive,
      crownActive: crownEquipped,
      exploreSlotActive,
    },
  };
}

export interface V12MaterialUsageEntryView {
  itemId: string;
  name: string;
  owned: number;
  sourceHint: string;
  usedInRecipes: {
    recipeId: string;
    recipeName: string;
    requiredCount: number;
    authorityOk: boolean;
    requiredAuthority?: Volume12AuthorityLevel;
    matsOk: boolean;
  }[];
  usedInResearch: {
    actionId: string;
    actionLabel: string;
    requiredCount: number;
  }[];
}

export interface V12GatheringLedgerOverview {
  totalV12Gathers: number;
  byproductProgress: number;
  byproductInterval: 5;
  abyssMinerEquipped: boolean;
  residueCount: number;
  mainOutputs: { itemId: string; name: string; count: number; currentOwned: number }[];
  byproducts: { itemId: string; name: string; count: number; currentOwned: number }[];
  rareDrops: { itemId: string; name: string; count: number; currentOwned: number }[];
  actions: {
    action: GatheringAction;
    mapName: string;
    outputName: string;
    outputOwned: number;
    access: ReturnType<typeof checkV12GatheringAccess>;
    skillLevel: number;
    skillOk: boolean;
    isRunning: boolean;
  }[];
  materialUsageGuide: V12MaterialUsageEntryView[];
}

export function getV12GatheringLedgerOverview(state: GameState): V12GatheringLedgerOverview {
  const v12 = state.volume12;
  const ledger = sanitizeV12GatherLedger(v12?.v12GatherLedger);
  const byproductProgress = sanitizeV12GatherResonanceProgress(v12?.v12GatherResonanceProgress);
  const snap = getVerifiedV12RuntimeResonanceSnapshot(state);
  const abyssMinerEquipped = snap.equipped.slot_explore === 'insc_exp_abyss_miner';
  const residueCount = getItemCount(state, VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID);

  const mapLedgerEntries = (rec: Record<string, number>) =>
    Object.entries(rec).map(([itemId, count]) => ({
      itemId,
      name: ITEMS[itemId]?.name ?? itemId,
      count,
      currentOwned: getItemCount(state, itemId),
    }));

  const actions = VOLUME12_GATHERING_ACTIONS.map((action) => {
    const access = checkV12GatheringAccess(state, action);
    const skillLevel = state.skills[action.skillId]?.level ?? 1;
    const isRunning =
      state.activity.type === 'gathering' && state.activity.actionId === action.id;
    return {
      action,
      mapName: MAPS[action.reqMapId ?? '']?.name ?? action.reqMapId ?? '未知区域',
      outputName: ITEMS[action.outputItemId]?.name ?? action.outputItemId,
      outputOwned: getItemCount(state, action.outputItemId),
      access,
      skillLevel,
      skillOk: skillLevel >= action.reqLevel,
      isRunning,
    };
  });

  const allV12Recipes: CraftingRecipe[] = [
    ...VOLUME12_RECIPES,
    ...VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES,
  ];
  const trackedMaterialIds = [
    'mat_v12_soul_sand',
    'mat_v12_burial_iron',
    'mat_v12_star_vein_gold',
    'mat_v12_grey_fog_wood',
    'herb_v12_soul_calming_grass',
    'mat_v12_fiend_bone_shard',
    'mat_v12_core_black_gold',
    'mat_v12_primordial_l1_fragment',
    'mat_v12_primordial_l2_sample',
    'item_v12_netherworld_broken_seal',
    VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
  ];

  const materialUsageGuide: V12MaterialUsageEntryView[] = trackedMaterialIds.map((itemId) => {
    const def = ITEMS[itemId] ?? VOLUME12_ITEMS[itemId];
    const usedInRecipes = allV12Recipes
      .filter((r) => r.ingredients.some((ing) => ing.itemId === itemId))
      .map((r) => {
        const ing = r.ingredients.find((i) => i.itemId === itemId)!;
        const auth = checkV12RecipeAuthority(state, r);
        const matsOk = r.ingredients.every(
          (i) => getCraftingAvailableItemCount(state, i.itemId).total >= i.count
        );
        return {
          recipeId: r.id,
          recipeName: r.name,
          requiredCount: ing.count,
          authorityOk: auth.ok,
          requiredAuthority: r.requiredV12Authority,
          matsOk,
        };
      });
    const usedInResearch = VOLUME12_RESEARCH_MATERIAL_ACTIONS.filter((act) =>
      act.costItems.some((c) => c.itemId === itemId)
    ).map((act) => {
      const ci = act.costItems.find((c) => c.itemId === itemId)!;
      return {
        actionId: act.id,
        actionLabel: act.label,
        requiredCount: ci.count,
      };
    });

    return {
      itemId,
      name: def?.name ?? itemId,
      owned: getItemCount(state, itemId),
      sourceHint: def?.sourceHint ?? '第十二卷产出材料',
      usedInRecipes,
      usedInResearch,
    };
  });

  return {
    totalV12Gathers: ledger.totalV12Gathers,
    byproductProgress,
    byproductInterval: 5,
    abyssMinerEquipped,
    residueCount,
    mainOutputs: mapLedgerEntries(ledger.mainOutputs),
    byproducts: mapLedgerEntries(ledger.byproducts),
    rareDrops: mapLedgerEntries(ledger.rareDrops),
    actions,
    materialUsageGuide,
  };
}

export interface V12EndgameOverview {
  ancestors: {
    id: string;
    name: string;
    suppressedCount: number;
    revivalObservedCount: number;
    permanentlyTerminated: boolean;
    verifiedVictoryRecorded: boolean;
  }[];
  suppressedAncestorCount: number;
  terminatedAncestorCount: number;
  tenFiendsDefeatedCount: number;
  tenFiendsTotal: number;
  anlanStatus: {
    xiandiDefeated: boolean;
    jidaoDefeated: boolean;
    darkMarkObtained: boolean;
    altarProtectorCleared: boolean;
  };
  sageMarks: {
    label: string;
    obtained: boolean;
  }[];
  activeBossCombat: {
    inCombat: boolean;
    monsterId: string | null;
    monsterName: string | null;
    phaseIndex: number | null;
    phaseLabel: string | null;
    shieldHp: number;
    shieldMaxHp: number;
    mechFactor: ReturnType<typeof evaluateV12CombatMechFactor> | null;
    ancestorAttenuationActive: boolean;
  };
  endingStatus: {
    endingReached: Volume12EndingType;
    endingLabel: string;
    endingLocked: boolean;
    isTerminalReadOnly: boolean;
    readOnlyReason?: string;
    isIrreversible: boolean;
  };
  shatterReadiness: ReturnType<typeof evaluateV12ShatterOriginReadiness>;
  copperCoffinStatus: ReturnType<typeof checkV12CopperCoffinLordUnlock>;
}

export function getV12EndgameOverview(state: GameState): V12EndgameOverview {
  const v12 = state.volume12;
  const evInput = v12 ? extractV12AuthorityEvidenceFromState(state) : null;
  const verified = evInput ? resolveVerifiedV12AuthorityEvidence(evInput) : null;
  const verifiedAncestorSet = new Set(verified?.verifiedSuppressedAncestors ?? []);

  const ancestors = VOLUME12_ANCESTOR_BOSS_IDS.map((id) => {
    const mon = VOLUME12_MONSTERS[id];
    const rec = v12?.ancestorsTracker[id];
    return {
      id,
      name: mon?.name ?? id,
      suppressedCount: rec?.suppressedCount ?? 0,
      revivalObservedCount: rec?.revivalObservedCount ?? 0,
      permanentlyTerminated: Boolean(rec?.permanentlyTerminated),
      verifiedVictoryRecorded: verifiedAncestorSet.has(id),
    };
  });

  const verifiedSageSet = new Set(verified?.verifiedSageMarks ?? []);
  const sageMarks = VOLUME12_SAGE_MARK_EVIDENCE_SPECS.map((sp) => ({
    label: sp.label,
    obtained: verifiedSageSet.has(sp.label),
  }));

  const anlan = verified?.verifiedAnlanState ?? {
    xiandiDefeated: Boolean(v12?.anlanState?.xiandiDefeated),
    jidaoDefeated: Boolean(v12?.anlanState?.jidaoDefeated),
    darkMarkObtained: Boolean(v12?.anlanState?.darkMarkObtained),
    altarProtectorCleared: Boolean(v12?.anlanState?.altarProtectorCleared),
  };

  const activeMonId =
    state.activity?.type === 'combat' ? (state.combat?.activeMonsterId ?? state.activity.monsterId) : null;
  const activeMon = activeMonId ? VOLUME12_MONSTERS[activeMonId] : undefined;
  const bossPhase = state.combat?.bossPhaseState;
  const mechFactor = activeMon ? evaluateV12CombatMechFactor(state, activeMon) : null;
  const atten = activeMon ? evaluateV12AncestorCounterAttenuation(state, activeMon) : null;

  const writeAccess = checkGlobalSaveWriteAccess(state, getDeterministicStateNow(state), '第十二卷终局');
  const endingReached = normalizeV12EndingType(v12?.endingReached);
  const endingLabel =
    endingReached === 'none' ? '尚未决议' : (VOLUME12_ENDING_RULES[endingReached]?.label ?? '尚未决议');
  const isIrreversible = isV12EndingIrreversible(endingReached);

  return {
    ancestors,
    suppressedAncestorCount: ancestors.filter((a) => a.verifiedVictoryRecorded || a.suppressedCount > 0).length,
    terminatedAncestorCount: ancestors.filter((a) => a.permanentlyTerminated).length,
    tenFiendsDefeatedCount: verified?.verifiedTenFiends.length ?? 0,
    tenFiendsTotal: VOLUME12_TEN_FIEND_IDS.length,
    anlanStatus: {
      xiandiDefeated: Boolean(anlan.xiandiDefeated),
      jidaoDefeated: Boolean(anlan.jidaoDefeated),
      darkMarkObtained: Boolean(anlan.darkMarkObtained),
      altarProtectorCleared: Boolean(anlan.altarProtectorCleared),
    },
    sageMarks,
    activeBossCombat: {
      inCombat: Boolean(activeMon),
      monsterId: activeMon?.id ?? null,
      monsterName: activeMon?.name ?? null,
      phaseIndex: bossPhase ? bossPhase.currentPhaseIndex + 1 : null,
      phaseLabel: bossPhase?.lastPhaseBanner ?? null,
      shieldHp: bossPhase?.shieldHp ?? 0,
      shieldMaxHp: bossPhase?.shieldMaxHp ?? 0,
      mechFactor,
      ancestorAttenuationActive: Boolean(atten && atten.dmgReductionMult < 1),
    },
    endingStatus: {
      endingReached,
      endingLabel,
      endingLocked: Boolean(v12?.endingLocked),
      isTerminalReadOnly: !writeAccess.allowed,
      readOnlyReason: writeAccess.reason,
      isIrreversible,
    },
    shatterReadiness: evaluateV12ShatterOriginReadiness(state),
    copperCoffinStatus: checkV12CopperCoffinLordUnlock(state),
  };
}

