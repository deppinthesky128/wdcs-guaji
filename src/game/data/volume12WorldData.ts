import { soulRiverPhases, soulRiverNodes, soulRiverQuests, jiuqu } from './soulRiverData';
import { tombCryptPhases, tombCryptNodes, tombCryptQuests, threeCoffinSeal } from './tombCryptData';
import { fourPolesPhases, fourPolesNodes, fourPolesQuests, fourPolesCoordArray } from './fourPolesData';
import {
  AchievementDefinition,
  CraftingRecipe,
  ExplorationNodeDefinition,
  GatheringAction,
  HistoricalClueDefinition,
  ItemDefinition,
  MapDefinition,
  ModPackId,
  MonsterDefinition,
  NpcDefinition,
  PuzzleDefinition,
  QuestDefinition,
  TechniqueDefinition,
  V12ResonanceInscriptionId,
  V12ResonanceInscriptionSpec,
  V12ResonanceSlotId,
  V12ResonanceSlotSpec,
  Volume12AuthorityLevel,
  Volume12AncestorRevivalEvent,
  Volume12BossCategory,
  Volume12CoreLayerId,
  Volume12EndingType,
  Volume12JidaoSubStage,
  Volume12NetherworldStage,
  Volume12R29InternalTier,
  Volume12R29PhaseCategory,
  Volume12R29StageId,
  Volume12AncestorVictoryEvent,
  Volume12ResearchActionTransaction,
  Volume12ResearchTrackKey,
  Volume12XiandiInternalSubStage,
} from '../types';
import {
  VOLUME12_C04_CORE_BOSS_MECH_MAP,
  VOLUME12_C04_NEW_MONSTERS,
  VOLUME12_C04_TEN_PALACE_MECH_MAP,
} from './volume12Content04Data';

const TITLE_BG_IMAGE = '/src/assets/images/title_bg_1795761139417.jpg';
const BAMBOO_BG_IMAGE = '/src/assets/images/map_bamboo_forest_1795761139688.jpg';
const CRIMSON_BG_IMAGE = '/src/assets/images/map_crimson_peak_1795761140785.jpg';

const MOD_ID: ModPackId = 'perfect_zhetian';

// =========================================================================
// 1. Volume 12 Formal Map IDs & Chapter Groups (28 Official Maps)
// =========================================================================

export const VOLUME12_SOUL_RIVER_MAP_IDS = [
  'xii_m01_wan_hun_ferry',
  'xii_m02_jiu_qu_soul_river',
  'xii_m03_counterflow_abyss',
] as const;

export const VOLUME12_EMPEROR_TOMB_MAP_IDS = [
  'xii_m04_emperor_burial_waste',
  'xii_m05_myriad_emperor_mausoleum',
  'xii_m06_black_coffin_sacrifice_cavern',
] as const;

export const VOLUME12_FOUR_POLES_MAP_IDS = [
  'xii_m07_east_pole_sunken_star',
  'xii_m08_four_poles_broken_plain',
  'xii_m09_prison_pillar_abyss',
] as const;

export const VOLUME12_PERIPHERY_MAP_IDS = [
  'xii_m10_grey_fog_border',
  'xii_m11_eternal_sacrifice_war_plain',
  'xii_m12_era_samsara_sea',
  'xii_m13_huang_solitary_battle_ruins',
] as const;

export const VOLUME12_BUFFER_MAP_IDS = [
  'xii_m14_ominous_infection_plain',
  'xii_m15_ten_fiends_corruption_domain',
  'xii_m16_jidao_severed_mountain',
  'xii_m17_ancestor_slumber_gate',
] as const;

export const VOLUME12_CORE_MAP_IDS = [
  'xii_m18_myriad_emperor_bastion',
  'xii_m19_dark_stone_palaces',
  'xii_m20_ancestor_slumber_court',
  'xii_m21_plateau_consciousness_abyss',
] as const;

export const VOLUME12_DARK_ALTAR_MAP_IDS = [
  'xii_m22_myriad_ancestor_altar_periphery',
  'xii_m23_ten_ancestor_oblivion_hall',
  'xii_m24_primordial_ultimate_altar',
] as const;

export const VOLUME12_NETHERWORLD_MAP_IDS = [
  'xii_h01_netherworld_ancient_gate',
  'xii_h02_dead_heavenly_city',
  'xii_h03_corpse_transport_passage',
  'xii_h04_samsara_source_chamber',
] as const;

export const VOLUME12_MAINLINE_MAP_IDS: string[] = [
  ...VOLUME12_SOUL_RIVER_MAP_IDS,
  ...VOLUME12_EMPEROR_TOMB_MAP_IDS,
  ...VOLUME12_FOUR_POLES_MAP_IDS,
  ...VOLUME12_PERIPHERY_MAP_IDS,
  ...VOLUME12_BUFFER_MAP_IDS,
  ...VOLUME12_CORE_MAP_IDS,
  ...VOLUME12_DARK_ALTAR_MAP_IDS,
];

export const VOLUME12_ALL_MAP_IDS: string[] = [
  ...VOLUME12_MAINLINE_MAP_IDS,
  ...VOLUME12_NETHERWORLD_MAP_IDS,
];

export const VOLUME12_MAIN_CHANNEL_COMPLETION_FLAGS = [
  'flag_v12_ch1_channel_complete',
  'flag_v12_ch2_channel_complete',
  'flag_v12_ch3_channel_complete',
] as const;

export const VOLUME12_ALTAR_FINAL_MAP_ID = 'xii_m24_primordial_ultimate_altar';

export const VOLUME12_ONLINE_ONLY_ENDGAME_BOSS_IDS = ['v12_boss_plateau_consciousness'] as const;

export const VOLUME12_ONLINE_ONLY_ENDGAME_BOSS_ID_SET: ReadonlySet<string> = new Set(
  VOLUME12_ONLINE_ONLY_ENDGAME_BOSS_IDS
);

export function isV12OnlineOnlyEndgameTarget(
  mapId?: string | null,
  monsterId?: string | null,
  monsterMapId?: string | null
): boolean {
  return (
    mapId === VOLUME12_ALTAR_FINAL_MAP_ID ||
    monsterMapId === VOLUME12_ALTAR_FINAL_MAP_ID ||
    Boolean(monsterId && VOLUME12_ONLINE_ONLY_ENDGAME_BOSS_ID_SET.has(monsterId))
  );
}

export interface Volume12R29TierConfigEntry {
  tier: Volume12R29InternalTier;
  label: string;
  chapterHint: string;
  /** Placeholder only — NEVER consumed by computeDerivedStats before Batch 2 numeric freeze integration */
  multiplier: number;
  isPlaceholderMultiplier: true;
  multiplierStatus: 'placeholder_pending_batch2';
  /** R-03: breakthrough requirements remain data-driven/unfrozen placeholders pending main designer freeze */
  conditionsFrozen: boolean;
}

export const VOLUME12_R29_INTERNAL_TIERS: readonly Volume12R29TierConfigEntry[] = [
  { tier: 0, label: '仙帝境', chapterHint: '第一至第三篇（主通道沉淀）', multiplier: 1.0, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: true },
  { tier: 1, label: '半步祭道一重', chapterHint: '第四篇·诡异高原外围', multiplier: 2.2, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
  { tier: 2, label: '半步祭道二重', chapterHint: '第四篇·诡异高原外围', multiplier: 4.5, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
  { tier: 3, label: '半步祭道三重', chapterHint: '第五篇·高原缓冲地带', multiplier: 9.0, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
  { tier: 4, label: '半步祭道四重', chapterHint: '第五篇·高原缓冲地带', multiplier: 18.0, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
  { tier: 5, label: '半步祭道五重', chapterHint: '第五篇·高原缓冲地带', multiplier: 36.0, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
  { tier: 6, label: '半步祭道六重', chapterHint: '第六篇·诡异高原核心', multiplier: 75.0, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
  { tier: 7, label: '半步祭道七重', chapterHint: '第六篇·诡异高原核心', multiplier: 160.0, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
  { tier: 8, label: '半步祭道八重', chapterHint: '第七篇·黑暗祭坛前段', multiplier: 360.0, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
  { tier: 9, label: '半步祭道九重', chapterHint: '第七篇·终局战前门槛', multiplier: 840.0, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
  { tier: 10, label: '祭道境', chapterHint: '第七篇·终局蜕变', multiplier: 2560.0, isPlaceholderMultiplier: true, multiplierStatus: 'placeholder_pending_batch2', conditionsFrozen: false },
];

export const VOLUME12_HALF_JIDAO_MAX_LAYER = 9;
export const VOLUME12_DAO_TRACE_MIN = 0;
export const VOLUME12_DAO_TRACE_MAX = 150;
export const VOLUME12_RESEARCH_PCT_MIN = 0;
export const VOLUME12_RESEARCH_PCT_MAX = 100;
export const VOLUME12_ANCESTOR_BOSS_CATEGORY: Volume12BossCategory = 'v12_ancestor';

export const VOLUME12_AUTHORITY_LEVELS: readonly Volume12AuthorityLevel[] = [
  'P0',
  'P1',
  'P2',
  'P3',
  'P4',
  'P5',
  'P6',
  'P7',
  'P8',
  'P9',
  'P10',
] as const;

export const VOLUME12_R29_MULTIPLIER_CEILINGS = {
  M_REALM_MAX: 300,
  M_GEAR_MAX: 12.5,
  M_SYS_MAX: 1.62,
  M_PANEL_MAX: 6075.0,
} as const;

export interface Volume12XiandiSubStageConfig {
  id: Volume12XiandiInternalSubStage;
  order: number;
  label: string;
  description: string;
  /** Calibrated Batch 2 M_realm within R29.0 (1.00 -> 1.55) */
  realmMultiplier: number;
  /** Mapped strictly inside R29 (realmIndex === 29) before advancing to half-step Jidao 1 */
  parentTier: 0;
  nextSubStage: Volume12XiandiInternalSubStage | null;
  leadsToStageId: Volume12R29StageId;
}

export const VOLUME12_XIANDI_INTERNAL_SUBSTAGES: readonly Volume12XiandiSubStageConfig[] = [
  {
    id: 'entry',
    order: 0,
    label: '仙帝初踏高原',
    description: '维持基础第30境（realmIndex === 29）锚点，初入魂河/葬坑/四极主通道。',
    realmMultiplier: 1.0,
    parentTier: 0,
    nextSubStage: 'refined',
    leadsToStageId: 'r29_xiandi_internal',
  },
  {
    id: 'refined',
    order: 1,
    label: '仙帝三道沉淀',
    description: '三条暗通道渐次贯通，在不改变 realmIndex === 29 的前提下磨砺仙帝极境底蕴。',
    realmMultiplier: 1.25,
    parentTier: 0,
    nextSubStage: 'peak',
    leadsToStageId: 'r29_xiandi_internal',
  },
  {
    id: 'peak',
    order: 2,
    label: '仙帝极巅·半步临界',
    description: '三条主通道齐备并锚定半步祭道一重前置门槛（单向衔接 r29_half_jidao_1）。',
    realmMultiplier: 1.55,
    parentTier: 0,
    nextSubStage: null,
    leadsToStageId: 'r29_half_jidao_1',
  },
] as const;

export interface Volume12JidaoSubStageConfig {
  id: Exclude<Volume12JidaoSubStage, 'none'>;
  order: number;
  label: string;
  description: string;
  realmMultiplier: number;
  parentTier: 10;
  nextSubStage: Exclude<Volume12JidaoSubStage, 'none'> | null;
}

/** 祭道境三大独立阶段定义（初成 / 稳固 / 深耕），严禁合并为单一普通阶段 */
export const VOLUME12_JIDAO_SUB_STAGES: readonly Volume12JidaoSubStageConfig[] = [
  {
    id: 'initial',
    order: 0,
    label: '祭道初成',
    description: '初破半步九重限制、点燃祭道道果的初成阶段（保留破境前 >=75% 研究进度，不自动补满100%）。',
    realmMultiplier: 190.0,
    parentTier: 10,
    nextSubStage: 'steady',
  },
  {
    id: 'steady',
    order: 1,
    label: '祭道稳固',
    description: '稳固祭道大道秩序、对抗原初反噬的中段深修阶段。',
    realmMultiplier: 245.0,
    parentTier: 10,
    nextSubStage: 'deep',
  },
  {
    id: 'deep',
    order: 2,
    label: '祭道深耕',
    description: 'R29 祭道境极限深耕阶段，直面 XII-24 原初终极祭坛破源之战。',
    realmMultiplier: 300.0,
    parentTier: 10,
    nextSubStage: null,
  },
] as const;

export interface Volume12R29CanonicalStageDef {
  id: Volume12R29StageId;
  order: number;
  baseRealmIndex: 29;
  phaseCategory: Volume12R29PhaseCategory;
  tier: Volume12R29InternalTier;
  halfJidaoLayer: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  jidaoSubStage: Volume12JidaoSubStage;
  label: string;
  nextStageId: Volume12R29StageId | null;
  /** Batch 2 frozen/calibrated M_realm target (1.00 .. 300.00 ceiling; Xiandi substages scale within 1.00..1.55) */
  realmMultiplier: number;
  /** Batch 3-3A4-3 frozen R29 13-stage passive corruption resistance: 0.10 + 0.05 * order */
  readonly passiveCorruptionResist: number;
}

/** Batch 2 校准 13 阶权威 R29 内部阶段定义表（1 + 9 + 3 = 13，单向递增，M_realm 上限 300） */
export const VOLUME12_R29_CANONICAL_STAGES: readonly Volume12R29CanonicalStageDef[] = [
  { id: 'r29_xiandi_internal', order: 0, baseRealmIndex: 29, phaseCategory: 'xiandi_internal', tier: 0, halfJidaoLayer: 0, jidaoSubStage: 'none', label: '仙帝境', nextStageId: 'r29_half_jidao_1', realmMultiplier: 1.0, passiveCorruptionResist: 0.10 },
  { id: 'r29_half_jidao_1', order: 1, baseRealmIndex: 29, phaseCategory: 'half_step_jidao', tier: 1, halfJidaoLayer: 1, jidaoSubStage: 'none', label: '半步祭道一重', nextStageId: 'r29_half_jidao_2', realmMultiplier: 2.4, passiveCorruptionResist: 0.15 },
  { id: 'r29_half_jidao_2', order: 2, baseRealmIndex: 29, phaseCategory: 'half_step_jidao', tier: 2, halfJidaoLayer: 2, jidaoSubStage: 'none', label: '半步祭道二重', nextStageId: 'r29_half_jidao_3', realmMultiplier: 4.0, passiveCorruptionResist: 0.20 },
  { id: 'r29_half_jidao_3', order: 3, baseRealmIndex: 29, phaseCategory: 'half_step_jidao', tier: 3, halfJidaoLayer: 3, jidaoSubStage: 'none', label: '半步祭道三重', nextStageId: 'r29_half_jidao_4', realmMultiplier: 6.8, passiveCorruptionResist: 0.25 },
  { id: 'r29_half_jidao_4', order: 4, baseRealmIndex: 29, phaseCategory: 'half_step_jidao', tier: 4, halfJidaoLayer: 4, jidaoSubStage: 'none', label: '半步祭道四重', nextStageId: 'r29_half_jidao_5', realmMultiplier: 11.5, passiveCorruptionResist: 0.30 },
  { id: 'r29_half_jidao_5', order: 5, baseRealmIndex: 29, phaseCategory: 'half_step_jidao', tier: 5, halfJidaoLayer: 5, jidaoSubStage: 'none', label: '半步祭道五重', nextStageId: 'r29_half_jidao_6', realmMultiplier: 19.0, passiveCorruptionResist: 0.35 },
  { id: 'r29_half_jidao_6', order: 6, baseRealmIndex: 29, phaseCategory: 'half_step_jidao', tier: 6, halfJidaoLayer: 6, jidaoSubStage: 'none', label: '半步祭道六重', nextStageId: 'r29_half_jidao_7', realmMultiplier: 31.0, passiveCorruptionResist: 0.40 },
  { id: 'r29_half_jidao_7', order: 7, baseRealmIndex: 29, phaseCategory: 'half_step_jidao', tier: 7, halfJidaoLayer: 7, jidaoSubStage: 'none', label: '半步祭道七重', nextStageId: 'r29_half_jidao_8', realmMultiplier: 50.0, passiveCorruptionResist: 0.45 },
  { id: 'r29_half_jidao_8', order: 8, baseRealmIndex: 29, phaseCategory: 'half_step_jidao', tier: 8, halfJidaoLayer: 8, jidaoSubStage: 'none', label: '半步祭道八重', nextStageId: 'r29_half_jidao_9', realmMultiplier: 80.0, passiveCorruptionResist: 0.50 },
  { id: 'r29_half_jidao_9', order: 9, baseRealmIndex: 29, phaseCategory: 'half_step_jidao', tier: 9, halfJidaoLayer: 9, jidaoSubStage: 'none', label: '半步祭道九重', nextStageId: 'r29_jidao_initial', realmMultiplier: 128.0, passiveCorruptionResist: 0.55 },
  { id: 'r29_jidao_initial', order: 10, baseRealmIndex: 29, phaseCategory: 'jidao', tier: 10, halfJidaoLayer: 0, jidaoSubStage: 'initial', label: '祭道初成', nextStageId: 'r29_jidao_steady', realmMultiplier: 190.0, passiveCorruptionResist: 0.60 },
  { id: 'r29_jidao_steady', order: 11, baseRealmIndex: 29, phaseCategory: 'jidao', tier: 10, halfJidaoLayer: 0, jidaoSubStage: 'steady', label: '祭道稳固', nextStageId: 'r29_jidao_deep', realmMultiplier: 245.0, passiveCorruptionResist: 0.65 },
  { id: 'r29_jidao_deep', order: 12, baseRealmIndex: 29, phaseCategory: 'jidao', tier: 10, halfJidaoLayer: 0, jidaoSubStage: 'deep', label: '祭道深耕', nextStageId: null, realmMultiplier: 300.0, passiveCorruptionResist: 0.70 },
] as const;

export interface StructuredV12R29StageResolution {
  ok: boolean;
  conflict: boolean;
  source:
    | 'consistent'
    | 'tier_only'
    | 'stage_id_fallback'
    | 'conflict_fallback'
    | 'invalid_stage_id_fallback'
    | 'missing_fallback';
  stageDef: Volume12R29CanonicalStageDef;
  jidaoSubStage: Volume12JidaoSubStage;
}

export function resolveStructuredV12R29Stage(input: {
  r29InternalTier?: unknown;
  jidaoSubStage?: unknown;
  r29StageId?: unknown;
}): StructuredV12R29StageResolution {
  const rawTier = input.r29InternalTier;
  const hasRawTier =
    rawTier !== undefined &&
    rawTier !== null &&
    rawTier !== '' &&
    typeof rawTier !== 'boolean';
  const numTier = hasRawTier ? Number(rawTier) : Number.NaN;
  const validTier =
    Number.isInteger(numTier) && numTier >= 0 && numTier <= 10
      ? (numTier as Volume12R29InternalTier)
      : null;

  const rawStageId = input.r29StageId;
  const isStageIdMissing =
    rawStageId === undefined ||
    rawStageId === null ||
    (typeof rawStageId === 'string' && rawStageId.length === 0);
  const rawStageIdStr = typeof rawStageId === 'string' ? rawStageId.trim() : '';
  const stageById =
    rawStageIdStr.length > 0
      ? VOLUME12_R29_CANONICAL_STAGES.find((s) => s.id === rawStageIdStr)
      : undefined;

  if (!isStageIdMissing && stageById === undefined) {
    return {
      ok: false,
      conflict: false,
      source: 'invalid_stage_id_fallback',
      stageDef: VOLUME12_R29_CANONICAL_STAGES[0],
      jidaoSubStage: 'none',
    };
  }

  const validJidaoSub: Exclude<Volume12JidaoSubStage, 'none'> | null =
    input.jidaoSubStage === 'initial' ||
    input.jidaoSubStage === 'steady' ||
    input.jidaoSubStage === 'deep'
      ? input.jidaoSubStage
      : null;

  if (validTier !== null && stageById !== undefined) {
    if (stageById.tier !== validTier) {
      return {
        ok: false,
        conflict: true,
        source: 'conflict_fallback',
        stageDef: VOLUME12_R29_CANONICAL_STAGES[0],
        jidaoSubStage: 'none',
      };
    }
    if (
      validTier === 10 &&
      validJidaoSub !== null &&
      validJidaoSub !== stageById.jidaoSubStage
    ) {
      return {
        ok: false,
        conflict: true,
        source: 'conflict_fallback',
        stageDef: VOLUME12_R29_CANONICAL_STAGES[0],
        jidaoSubStage: 'none',
      };
    }
    return {
      ok: true,
      conflict: false,
      source: 'consistent',
      stageDef: stageById,
      jidaoSubStage: stageById.jidaoSubStage,
    };
  }

  if (validTier === null && stageById !== undefined) {
    if (
      stageById.tier === 10 &&
      validJidaoSub !== null &&
      validJidaoSub !== stageById.jidaoSubStage
    ) {
      return {
        ok: false,
        conflict: true,
        source: 'conflict_fallback',
        stageDef: VOLUME12_R29_CANONICAL_STAGES[0],
        jidaoSubStage: 'none',
      };
    }
    return {
      ok: true,
      conflict: false,
      source: 'stage_id_fallback',
      stageDef: stageById,
      jidaoSubStage: stageById.jidaoSubStage,
    };
  }

  if (validTier !== null) {
    if (validTier < 10) {
      const matched =
        VOLUME12_R29_CANONICAL_STAGES.find((entry) => entry.tier === validTier) ??
        VOLUME12_R29_CANONICAL_STAGES[0];
      return {
        ok: true,
        conflict: false,
        source: 'tier_only',
        stageDef: matched,
        jidaoSubStage: 'none',
      };
    }
    const sub: Exclude<Volume12JidaoSubStage, 'none'> = validJidaoSub ?? 'initial';
    const matched =
      VOLUME12_R29_CANONICAL_STAGES.find(
        (entry) => entry.tier === 10 && entry.jidaoSubStage === sub
      ) ?? VOLUME12_R29_CANONICAL_STAGES[10];
    return {
      ok: true,
      conflict: false,
      source: 'tier_only',
      stageDef: matched,
      jidaoSubStage: sub,
    };
  }

  return {
    ok: false,
    conflict: false,
    source: 'missing_fallback',
    stageDef: VOLUME12_R29_CANONICAL_STAGES[0],
    jidaoSubStage: 'none',
  };
}

export interface Volume12R29BreakthroughReqSpec {
  targetKey: string;
  targetLabel: string;
  cultivationXp: number;
  requiredItems: { itemId: string; count: number }[];
  minDaoTraceInsight: number;
  minExploredV12Maps?: number;
  minChannelsCompleted?: 1 | 3;
  requiredUnlockedMapId?: string;
  minTenFiendsDefeated?: number;
  requireAnlanXiandiDefeated?: boolean;
  requireAnlanJidaoDefeated?: boolean;
  requireAltarProtectorCleared?: boolean;
  minSageMarks?: number;
  minSuppressedAncestors?: number;
  /** All three research progress tracks must meet this minimum % (preserves >=75% without auto-filling 100%) */
  minAllResearchPct?: number;
  requireXiandiPeak?: boolean;
}

export const VOLUME12_XIANDI_SUBSTAGE_REQS: Record<
  'refined' | 'peak',
  Volume12R29BreakthroughReqSpec
> = {
  refined: {
    targetKey: 'xiandi_refined',
    targetLabel: '仙帝三道沉淀',
    cultivationXp: 1e16,
    requiredItems: [{ itemId: 'mat_v12_primordial_l1_fragment', count: 2 }],
    minDaoTraceInsight: 5,
    minExploredV12Maps: 3,
    minChannelsCompleted: 1,
  },
  peak: {
    targetKey: 'xiandi_peak',
    targetLabel: '仙帝极巅·半步临界',
    cultivationXp: 2.5e16,
    requiredItems: [{ itemId: 'mat_v12_primordial_l1_fragment', count: 4 }],
    minDaoTraceInsight: 12,
    minExploredV12Maps: 9,
    minChannelsCompleted: 3,
  },
};

export const VOLUME12_R29_STAGE_BREAKTHROUGH_REQS: Record<
  Exclude<Volume12R29StageId, 'r29_xiandi_internal'>,
  Volume12R29BreakthroughReqSpec
> = {
  r29_half_jidao_1: {
    targetKey: 'r29_half_jidao_1',
    targetLabel: '半步祭道一重',
    cultivationXp: 5e16,
    requiredItems: [{ itemId: 'mat_v12_primordial_l1_fragment', count: 5 }],
    minDaoTraceInsight: 20,
    minChannelsCompleted: 3,
    requiredUnlockedMapId: 'xii_m10_grey_fog_border',
    requireXiandiPeak: true,
  },
  r29_half_jidao_2: {
    targetKey: 'r29_half_jidao_2',
    targetLabel: '半步祭道二重',
    cultivationXp: 1e17,
    requiredItems: [{ itemId: 'mat_v12_primordial_l1_fragment', count: 10 }],
    minDaoTraceInsight: 30,
    minTenFiendsDefeated: 2,
  },
  r29_half_jidao_3: {
    targetKey: 'r29_half_jidao_3',
    targetLabel: '半步祭道三重',
    cultivationXp: 2.5e17,
    requiredItems: [{ itemId: 'mat_v12_primordial_l1_fragment', count: 15 }],
    minDaoTraceInsight: 42,
    minTenFiendsDefeated: 4,
    requiredUnlockedMapId: 'xii_m14_ominous_infection_plain',
  },
  r29_half_jidao_4: {
    targetKey: 'r29_half_jidao_4',
    targetLabel: '半步祭道四重',
    cultivationXp: 5e17,
    requiredItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 2 }],
    minDaoTraceInsight: 55,
    minTenFiendsDefeated: 6,
    requireAnlanXiandiDefeated: true,
  },
  r29_half_jidao_5: {
    targetKey: 'r29_half_jidao_5',
    targetLabel: '半步祭道五重',
    cultivationXp: 1e18,
    requiredItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 4 }],
    minDaoTraceInsight: 68,
    minTenFiendsDefeated: 8,
  },
  r29_half_jidao_6: {
    targetKey: 'r29_half_jidao_6',
    targetLabel: '半步祭道六重',
    cultivationXp: 2.5e18,
    requiredItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 6 }],
    minDaoTraceInsight: 80,
    minTenFiendsDefeated: 10,
    requireAnlanJidaoDefeated: true,
    requiredUnlockedMapId: 'xii_m18_myriad_emperor_bastion',
  },
  r29_half_jidao_7: {
    targetKey: 'r29_half_jidao_7',
    targetLabel: '半步祭道七重',
    cultivationXp: 5e18,
    requiredItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 10 }],
    minDaoTraceInsight: 92,
    minSageMarks: 2,
    requiredUnlockedMapId: 'xii_m20_ancestor_slumber_court',
  },
  r29_half_jidao_8: {
    targetKey: 'r29_half_jidao_8',
    targetLabel: '半步祭道八重',
    cultivationXp: 1e19,
    requiredItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 15 }],
    minDaoTraceInsight: 105,
    minSageMarks: 4,
    requiredUnlockedMapId: 'xii_m22_myriad_ancestor_altar_periphery',
  },
  r29_half_jidao_9: {
    targetKey: 'r29_half_jidao_9',
    targetLabel: '半步祭道九重',
    cultivationXp: 2.5e19,
    requiredItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 20 }],
    minDaoTraceInsight: 120,
    requireAltarProtectorCleared: true,
    requiredUnlockedMapId: 'xii_m23_ten_ancestor_oblivion_hall',
  },
  r29_jidao_initial: {
    targetKey: 'r29_jidao_initial',
    targetLabel: '祭道初成',
    cultivationXp: 6e19,
    requiredItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 30 }],
    minDaoTraceInsight: 130,
    minSuppressedAncestors: 1,
    minAllResearchPct: 75,
  },
  r29_jidao_steady: {
    targetKey: 'r29_jidao_steady',
    targetLabel: '祭道稳固',
    cultivationXp: 1.5e20,
    requiredItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 40 }],
    minDaoTraceInsight: 140,
    minSuppressedAncestors: 5,
    minAllResearchPct: 85,
  },
  r29_jidao_deep: {
    targetKey: 'r29_jidao_deep',
    targetLabel: '祭道深耕',
    cultivationXp: 3.5e20,
    requiredItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 50 }],
    minDaoTraceInsight: 150,
    minSuppressedAncestors: 10,
    minSageMarks: 6,
    minAllResearchPct: 90,
  },
};

export interface Volume12EndingRuleMeta {
  ending: Exclude<Volume12EndingType, 'none'>;
  label: string;
  irreversible: boolean;
  allowedUpgrades: readonly Exclude<Volume12EndingType, 'none'>[];
}

export const VOLUME12_ENDING_RULES: Record<Exclude<Volume12EndingType, 'none'>, Volume12EndingRuleMeta> = {
  seal_darkness: {
    ending: 'seal_darkness',
    label: '暂封黑暗',
    irreversible: false,
    allowedUpgrades: ['shatter_origin'],
  },
  shatter_origin: {
    ending: 'shatter_origin',
    label: '永久破源（真结局）',
    irreversible: true,
    allowedUpgrades: [],
  },
  corruption_ending: {
    ending: 'corruption_ending',
    label: '侵蚀堕化（终极坏结局）',
    irreversible: true,
    allowedUpgrades: [],
  },
  fall_ominous: {
    ending: 'fall_ominous',
    label: '堕入不祥（兼容旧版坏结局标识）',
    irreversible: true,
    allowedUpgrades: [],
  },
};

export const VOLUME12_TEN_FIEND_IDS = [
  'v12_boss_fiend_nine_nether',
  'v12_boss_fiend_god_stone',
  'v12_boss_fiend_horned_ant',
  'v12_boss_fiend_kunpeng',
  'v12_boss_fiend_true_dragon',
  'v12_boss_fiend_heavenly_phoenix',
  'v12_boss_fiend_qilin',
  'v12_boss_fiend_thunder_emperor',
  'v12_boss_fiend_gu',
  'v12_boss_fiend_nine_leaf_grass',
] as const;

export const VOLUME12_SAGE_MARK_EVIDENCE_SPECS = [
  {
    label: '无始印记',
    flagId: 'flag_v12_sage_wushi_mark',
    nodeId: 'node_v12_m02_wushi_sword_trace',
  },
  {
    label: '段德印记',
    flagId: 'flag_v12_sage_duande_mark',
    nodeId: 'node_v12_m06_duande_counsel',
  },
  {
    label: '四极地脉印记',
    flagId: 'flag_v12_sage_four_poles_mark',
    nodeId: 'node_v12_m09_sever_four_chains',
  },
  {
    label: '荒天帝印记',
    flagId: 'flag_v12_sage_huang_mark',
    nodeId: 'node_v12_m13_huang_solitary_projection',
  },
  {
    label: '叶凡·狠人印记',
    flagId: 'flag_v12_sage_yefan_henren_mark',
    nodeId: 'node_v12_m12_yefan_henren_and_diguan',
  },
  {
    label: '帝关石昊印记',
    flagId: 'flag_v12_sage_diguan_shihao_mark',
    nodeId: 'node_v12_m12_yefan_henren_and_diguan',
  },
] as const;

export const VOLUME12_SAGE_MARK_FLAG_ENTRIES = [
  ['flag_v12_sage_wushi_mark', '无始印记'],
  ['flag_v12_sage_duande_mark', '段德印记'],
  ['flag_v12_sage_four_poles_mark', '四极地脉印记'],
  ['flag_v12_sage_huang_mark', '荒天帝印记'],
  ['flag_v12_sage_yefan_henren_mark', '叶凡·狠人印记'],
  ['flag_v12_sage_diguan_shihao_mark', '帝关石昊印记'],
] as const;

export const VOLUME12_SAGE_MARK_LABELS = [
  '无始印记',
  '段德印记',
  '四极地脉印记',
  '荒天帝印记',
  '叶凡·狠人印记',
  '帝关石昊印记',
] as const;

export const VOLUME12_TEN_FIEND_ID_SET: ReadonlySet<string> = new Set(VOLUME12_TEN_FIEND_IDS);
export const VOLUME12_SAGE_MARK_LABEL_SET: ReadonlySet<string> = new Set(VOLUME12_SAGE_MARK_LABELS);

export function sanitizeValidV12TenFiendIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && VOLUME12_TEN_FIEND_ID_SET.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export function sanitizeValidV12SageMarks(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item === 'string' && VOLUME12_SAGE_MARK_LABEL_SET.has(item) && !seen.has(item)) {
      seen.add(item);
      out.push(item);
    }
  }
  return out;
}

export interface Volume12AnlanEvidenceContext {
  plotFlags?: readonly string[];
  defeatedBosses?: readonly string[];
  completedNodes?: readonly string[];
  solvedPuzzleIds?: readonly string[];
  claimedQuestIds?: readonly string[];
  codexMonsterKills?: Readonly<Record<string, number>>;
  codexItems?: readonly string[];
  researchTransactions?: readonly Volume12ResearchActionTransaction[];
  hasExplicitResearchTransactions?: boolean;
  ancestorVictoryEvents?: readonly Volume12AncestorVictoryEvent[];
  hasExplicitAncestorVictoryEvents?: boolean;
  ancestorRevivalEvents?: readonly Volume12AncestorRevivalEvent[];
  hasExplicitAncestorRevivalEvents?: boolean;
  clearOriginElixirCraftedVerified?: boolean;
  modEnabled?: boolean;
  realmIndex?: number;
  saveId?: string;
  currentMapId?: string;
  now?: number;
}

export function resolveVerifiedV12AnlanState(
  rawAnlan: Partial<{
    xiandiDefeated: boolean;
    enteredMist: boolean;
    jidaoDefeated: boolean;
    darkMarkObtained: boolean;
    altarProtectorCleared: boolean;
  }> | null | undefined,
  evidence?: Volume12AnlanEvidenceContext
): {
  xiandiDefeated: boolean;
  enteredMist: boolean;
  jidaoDefeated: boolean;
  darkMarkObtained: boolean;
  altarProtectorCleared: boolean;
} {
  if (!evidence) {
    return {
      xiandiDefeated: false,
      enteredMist: false,
      jidaoDefeated: false,
      darkMarkObtained: false,
      altarProtectorCleared: false,
    };
  }
  const flags = Array.isArray(evidence.plotFlags) ? evidence.plotFlags : [];
  const bosses = Array.isArray(evidence.defeatedBosses) ? evidence.defeatedBosses : [];

  const hasP1Evidence =
    flags.includes('flag_v12_anlan_p1_defeated') || bosses.includes('v12_boss_anlan_xiandi');
  const hasMistEvidence = flags.includes('flag_v12_anlan_entered_mist') || hasP1Evidence;
  const hasP2Evidence =
    flags.includes('flag_v12_jidao_anlan_defeated') || bosses.includes('v12_boss_anlan_jidao');
  const hasDarkMarkEvidence = flags.includes('flag_v12_anlan_dark_mark') || hasP2Evidence;
  const hasAltarEvidence =
    flags.includes('flag_v12_altar_anlan_cleared') ||
    bosses.includes('v12_boss_anlan_altar_protector');

  return {
    xiandiDefeated: Boolean(rawAnlan?.xiandiDefeated && hasP1Evidence),
    enteredMist: Boolean(rawAnlan?.enteredMist && hasMistEvidence),
    jidaoDefeated: Boolean(rawAnlan?.jidaoDefeated && hasP2Evidence),
    darkMarkObtained: Boolean(rawAnlan?.darkMarkObtained && hasDarkMarkEvidence),
    altarProtectorCleared: Boolean(rawAnlan?.altarProtectorCleared && hasAltarEvidence),
  };
}

export const VOLUME12_ANCESTOR_BOSS_IDS = [
  'v12_boss_ancestor_01_gaoyang',
  'v12_boss_ancestor_02_cangyuan',
  'v12_boss_ancestor_03_moshu',
  'v12_boss_ancestor_04_qijin',
  'v12_boss_ancestor_05_huanyou',
  'v12_boss_ancestor_06_loushang',
  'v12_boss_ancestor_07_mingyan',
  'v12_boss_ancestor_08_xue',
  'v12_boss_ancestor_09_chaoji',
  'v12_boss_ancestor_10_kuihuang',
] as const;

export const VOLUME12_ANCESTOR_BOSS_ID_SET: ReadonlySet<string> = new Set(VOLUME12_ANCESTOR_BOSS_IDS);

// =========================================================================
// 2. Volume 12 Official 28 Maps
// =========================================================================

export const VOLUME12_MAPS: Record<string, MapDefinition> = {
  // ---------- 第一篇：魂河（XII-01 ~ XII-03）----------
  xii_m01_wan_hun_ferry: {
    id: 'xii_m01_wan_hun_ferry',
    v12MapCode: 'XII-01',
    name: 'XII-01 万魂渡口',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 161,
    recommendedRealmIndex: 29,
    recommendedPower: 1.25e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_soul_river',
    regionOrder: 1,
    v12MapRole: 'main_channel',
    regionTheme: '第一篇·魂河入口 · 摆渡残魂与轮回通道初探',
    worldHierarchyPath: ['诡异高原通道', '第一篇·魂河', 'XII-01 万魂渡口'],
    description: '依循第十一卷终章所得【诡异高原空间坐标】落足的黑水渡口，渡船破败，游魂随献祭水脉飘向深渊。',
    flavorText: '黑水无波，残灯映照出万古献祭之舟，隐约可见古地府分岔的幽冥潮痕。',
    backdropImage: CRIMSON_BG_IMAGE,
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      requiredPlotFlags: ['flag_v12_entered_plateau_routes'],
    },
    gatheringIds: ['gather_v12_soul_sand'],
    specialResources: ['沉魂砂', '冥河残灯屑', '无始断剑残痕线索', '古地府入口感应'],
    specialRuleSummary: '主通道一起点（侵蚀 R=0.8/min）；调查摆渡人异常并解锁古地府支线线索。',
    v12CorruptionRatePerMin: 0.8,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m02_jiu_qu_soul_river: {
    id: 'xii_m02_jiu_qu_soul_river',
    v12MapCode: 'XII-02',
    name: 'XII-02 九曲沉魂河',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 162,
    recommendedRealmIndex: 29,
    recommendedPower: 1.6e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_soul_river',
    regionOrder: 2,
    v12MapRole: 'main_channel',
    regionTheme: '第一篇·魂河主体 · 轮回漩涡与无始断后遗迹',
    worldHierarchyPath: ['诡异高原通道', '第一篇·魂河', 'XII-02 九曲沉魂河'],
    description: '魂河九曲回环之处，无数纪元帝骨与仙王兵器碎屑在黑水漩涡中沉浮，显露本源输运端倪。',
    flavorText: '断剑寒光穿透万古黑浪，昔日无始大帝在此孤身断后、拖住黑暗大军的剑意犹存。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m01_wan_hun_ferry'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch1_01_wan_hun_ferry',
    },
    gatheringIds: ['gather_v12_soul_sand'],
    specialResources: ['破碎帝骨片', '轮回泥', '普通污染碎片（Lv1）', '无始断后先贤印记'],
    specialRuleSummary: '主通道一中段（侵蚀 R=1.0/min）；收集生灵本源转运实证与无始断剑残痕。',
    v12CorruptionRatePerMin: 1.0,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m03_counterflow_abyss: {
    id: 'xii_m03_counterflow_abyss',
    v12MapCode: 'XII-03',
    name: 'XII-03 逆流古阵渊',
    type: 'adventure',
    zoneType: 'historical_trial',
    stage: 'immortal',
    dangerLevel: 163,
    recommendedRealmIndex: 29,
    recommendedPower: 2.2e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_soul_river',
    regionOrder: 3,
    v12MapRole: 'main_channel',
    regionTheme: '第一篇·魂河终局 · 逆流阵眼与魂河守御仙帝',
    worldHierarchyPath: ['诡异高原通道', '第一篇·魂河', 'XII-03 逆流古阵渊'],
    description: '魂河最底层，座座古阵驱动诸天灵性与残魂倒流直抵高原，由魂河守御仙帝亲自镇守。',
    flavorText: '破除上游三阶逆流阵眼并击败守御仙帝，方能切断魂河对大祭的局部输血。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m02_jiu_qu_soul_river'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch1_02_jiu_qu_river',
    },
    specialResources: ['逆流阵纹核', '魂河本源露', '魂河帝兵胚', '《镇魂逆流阵》残卷'],
    specialRuleSummary: '主通道一终局（侵蚀 R=1.2/min）；通关并破坏逆流阵眼后确立魂河通道完结。',
    v12CorruptionRatePerMin: 1.2,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },

  // ---------- 第二篇：天帝葬坑（XII-04 ~ XII-06）----------
  xii_m04_emperor_burial_waste: {
    id: 'xii_m04_emperor_burial_waste',
    v12MapCode: 'XII-04',
    name: 'XII-04 葬帝荒原',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 164,
    recommendedRealmIndex: 29,
    recommendedPower: 2.0e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_emperor_tomb',
    regionOrder: 4,
    v12MapRole: 'main_channel',
    regionTheme: '第二篇·葬坑外围 · 诸帝残骸与焦土墓群',
    worldHierarchyPath: ['诡异高原通道', '第二篇·天帝葬坑', 'XII-04 葬帝荒原'],
    description: '天帝葬坑外缘的残冢荒原，无数纪元战死强者的帝骸被拖入此地，沾染黑雾化作尸傀。',
    flavorText: '断碑下隐约留有段德寻觅三生药的足迹与古地府转运尸骸的密径气息。',
    backdropImage: BAMBOO_BG_IMAGE,
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      requiredPlotFlags: ['flag_v12_entered_plateau_routes'],
    },
    gatheringIds: ['gather_v12_burial_iron'],
    specialResources: ['葬土玄铁', '古帝残甲屑', '帝陵守心香', '段德行踪线索'],
    specialRuleSummary: '主通道二起点（侵蚀 R=1.1/min）；与魂河、四极浮土并行开放，须全部完成方入高原外围。',
    v12CorruptionRatePerMin: 1.1,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m05_myriad_emperor_mausoleum: {
    id: 'xii_m05_myriad_emperor_mausoleum',
    v12MapCode: 'XII-05',
    name: 'XII-05 万帝沉眠陵',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 165,
    recommendedRealmIndex: 29,
    recommendedPower: 2.8e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_emperor_tomb',
    regionOrder: 5,
    v12MapRole: 'main_channel',
    regionTheme: '第二篇·葬坑腹地 · 棺椁幻梦与尸骸异化',
    worldHierarchyPath: ['诡异高原通道', '第二篇·天帝葬坑', 'XII-05 万帝沉眠陵'],
    description: '一座座古帝陵深处黑棺林立，幻梦中重演昔日大祭诸天之战，尸骸随时异化苏醒。',
    flavorText: '帝国旧梦化雾绕棺，莫被幻境拖入往昔战场时空。',
    backdropImage: BAMBOO_BG_IMAGE,
    prereqMapIds: ['xii_m04_emperor_burial_waste'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch2_01_burial_waste',
    },
    gatheringIds: ['gather_v12_burial_iron'],
    specialResources: ['帝陵封魂玉', '三生药残叶线索', '普通污染碎片（Lv1）', '幻梦抵抗阵图'],
    specialRuleSummary: '主通道二中段（侵蚀 R=1.3/min）；调查帝陵幻梦并识别原初物质侵染尸骸规律。',
    v12CorruptionRatePerMin: 1.3,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m06_black_coffin_sacrifice_cavern: {
    id: 'xii_m06_black_coffin_sacrifice_cavern',
    v12MapCode: 'XII-06',
    name: 'XII-06 黑棺献祭窟',
    type: 'adventure',
    zoneType: 'historical_trial',
    stage: 'immortal',
    dangerLevel: 166,
    recommendedRealmIndex: 29,
    recommendedPower: 3.6e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_emperor_tomb',
    regionOrder: 6,
    v12MapRole: 'main_channel',
    regionTheme: '第二篇·葬坑底层 · 帝骨献祭台与守棺仙帝',
    worldHierarchyPath: ['诡异高原通道', '第二篇·天帝葬坑', 'XII-06 黑棺献祭窟'],
    description: '天帝葬坑最深处，四极帝骨筑成巨大献祭坛，葬坑守棺仙帝护卫黑色古门通向深处。',
    flavorText: '段德残魂留话：“高原之敌，杀一次不算完，根源尽在原初物质与复活根基。”',
    backdropImage: BAMBOO_BG_IMAGE,
    prereqMapIds: ['xii_m05_myriad_emperor_mausoleum'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch2_02_emperor_mausoleum',
    },
    specialResources: ['帝骨晶髓', '高浓度原初碎片初样', '段德先贤印记', '复活机制初阶证据'],
    specialRuleSummary: '主通道二终局（侵蚀 R=1.5/min）；击破献祭窟封门与守棺仙帝后完成葬坑通道。',
    v12CorruptionRatePerMin: 1.5,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },

  // ---------- 第三篇：四极浮土（XII-07 ~ XII-09）----------
  xii_m07_east_pole_sunken_star: {
    id: 'xii_m07_east_pole_sunken_star',
    v12MapCode: 'XII-07',
    name: 'XII-07 东极沉星土',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 167,
    recommendedRealmIndex: 29,
    recommendedPower: 3.2e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_four_poles',
    regionOrder: 7,
    v12MapRole: 'main_channel',
    regionTheme: '第三篇·浮土入口 · 东方地脉枢纽与诸天汲取口',
    worldHierarchyPath: ['诡异高原通道', '第三篇·四极浮土', 'XII-07 东极沉星土'],
    description: '灰黑沉星岩悬浮于虚空，东方地脉巨柱在此扎根，源源不断地抽离万域先天精气。',
    flavorText: '第一、二根地脉锁链自东方沉星深井延伸而出，脉动频率竟与黑暗大祭一致。',
    backdropImage: TITLE_BG_IMAGE,
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      requiredPlotFlags: ['flag_v12_entered_plateau_routes'],
    },
    gatheringIds: ['gather_v12_star_vein_gold'],
    specialResources: ['沉星地脉金', '浮土玄砂', '稳脉镇心石', '地脉节点测绘图'],
    specialRuleSummary: '主通道三起点（侵蚀 R=1.4/min）；需与魂河、天帝葬坑全部完成后才开启高原外围。',
    v12CorruptionRatePerMin: 1.4,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m08_four_poles_broken_plain: {
    id: 'xii_m08_four_poles_broken_plain',
    v12MapCode: 'XII-08',
    name: 'XII-08 四极断界原',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 168,
    recommendedRealmIndex: 29,
    recommendedPower: 4.2e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_four_poles',
    regionOrder: 8,
    v12MapRole: 'main_channel',
    regionTheme: '第三篇·浮土交汇 · 四极锁链与纪元轮回预警',
    worldHierarchyPath: ['诡异高原通道', '第三篇·四极浮土', 'XII-08 四极断界原'],
    description: '四方地脉汇聚的断裂大原，苍穹深处不时浮现纪元破灭与诸天献祭的预警天象。',
    flavorText: '漫长纪元轮回，一次次黑暗大祭的余波在空间裂纹中回响。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xii_m07_east_pole_sunken_star'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch3_01_east_pole',
    },
    gatheringIds: ['gather_v12_star_vein_gold'],
    specialResources: ['断界星髓', '纪元大祭残录', '普通污染碎片（Lv1）', '跨界稳固符'],
    specialRuleSummary: '主通道三中段（侵蚀 R=1.6/min）；同步定位四极地脉锁链并观摩大祭预警。',
    v12CorruptionRatePerMin: 1.6,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m09_prison_pillar_abyss: {
    id: 'xii_m09_prison_pillar_abyss',
    v12MapCode: 'XII-09',
    name: 'XII-09 镇狱天柱渊',
    type: 'adventure',
    zoneType: 'historical_trial',
    stage: 'immortal',
    dangerLevel: 169,
    recommendedRealmIndex: 29,
    recommendedPower: 5.5e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_four_poles',
    regionOrder: 9,
    v12MapRole: 'main_channel',
    regionTheme: '第三篇·浮土终局 · 四根地脉巨柱与四极镇狱仙帝',
    worldHierarchyPath: ['诡异高原通道', '第三篇·四极浮土', 'XII-09 镇狱天柱渊'],
    description: '四根擎天地脉巨柱合拢于深渊中央，由四极镇狱仙帝坐镇，封锁着通向高原外围的空间裂隙。',
    flavorText: '斩断四根地脉锁链、击败镇狱仙帝后，与魂河、葬坑两条路径共鸣方能撕开外围灰幕。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xii_m08_four_poles_broken_plain'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch3_02_four_poles_plain',
    },
    specialResources: ['天柱镇狱核', '清源稳神丹材', '四极地脉先贤印记', '高原外围裂隙坐标'],
    specialRuleSummary: '主通道三终局（侵蚀 R=1.8/min）；斩断四链并合流三通道开启 XII-10 高原外围。',
    v12CorruptionRatePerMin: 1.8,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },

  // ---------- 第四篇：诡异高原外围（XII-10 ~ XII-13）----------
  xii_m10_grey_fog_border: {
    id: 'xii_m10_grey_fog_border',
    v12MapCode: 'XII-10',
    name: 'XII-10 灰雾边境',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 171,
    recommendedRealmIndex: 29,
    recommendedPower: 8.5e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_periphery',
    regionOrder: 10,
    v12MapRole: 'periphery',
    regionTheme: '第四篇·高原外围起点 · 原初灰雾与复生诡异',
    worldHierarchyPath: ['诡异高原', '第四篇·高原外围', 'XII-10 灰雾边境'],
    description: '正式踏足诡异高原边疆！天地灰蒙无日月，淡灰色原初物质雾气弥漫，诡异敌人倒下后可借灰雾重组复生。',
    flavorText: '三条主通道皆已洞开，然而眼前仅仅是这片不祥高原的最外缘。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: [
      'xii_m03_counterflow_abyss',
      'xii_m06_black_coffin_sacrifice_cavern',
      'xii_m09_prison_pillar_abyss',
    ],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      requiredPlotFlags: [...VOLUME12_MAIN_CHANNEL_COMPLETION_FLAGS],
    },
    gatheringIds: ['gather_v12_grey_fog_wood'],
    specialResources: ['灰雾凝晶', '高浓度原初物质（Lv2）', '驱雾灵木', '半步祭道初阶锻材'],
    specialRuleSummary: '必须三条主通道全部完成后方解锁（侵蚀 R=2.2/min）；复生怪物防无限刷战利品。',
    v12CorruptionRatePerMin: 2.2,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m11_eternal_sacrifice_war_plain: {
    id: 'xii_m11_eternal_sacrifice_war_plain',
    v12MapCode: 'XII-11',
    name: 'XII-11 万古祭战原',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 172,
    recommendedRealmIndex: 29,
    recommendedPower: 1.3e24,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_periphery',
    regionOrder: 11,
    v12MapRole: 'periphery',
    regionTheme: '第四篇·古战场 · 历代黑暗大祭兵戈残痕',
    worldHierarchyPath: ['诡异高原', '第四篇·高原外围', 'XII-11 万古祭战原'],
    description: '历代黑暗大祭掀起时诸天强者与诡异大军血战的广袤焦原，破碎兵器层层叠压跨越数个纪元。',
    flavorText: '每隔一段漫长岁月便有大祭开启，仙帝骸骨在此堆作长堤。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m10_grey_fog_border'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch4_01_grey_fog',
    },
    gatheringIds: ['gather_v12_grey_fog_wood'],
    specialResources: ['万古战骨金', '大祭纪年残碑', '镇魂清心草', '外围考证线索'],
    specialRuleSummary: '高原外围独立战场（侵蚀 R=2.5/min）；多纪元大祭周期证据链。',
    v12CorruptionRatePerMin: 2.5,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m12_era_samsara_sea: {
    id: 'xii_m12_era_samsara_sea',
    v12MapCode: 'XII-12',
    name: 'XII-12 纪元轮回海',
    type: 'adventure',
    zoneType: 'historical_trial',
    stage: 'immortal',
    dangerLevel: 173,
    recommendedRealmIndex: 29,
    recommendedPower: 2.0e24,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_periphery',
    regionOrder: 12,
    v12MapRole: 'periphery',
    regionTheme: '第四篇·轮回投影 · 叶凡狠人逆乱时空与帝关石昊支线',
    worldHierarchyPath: ['诡异高原', '第四篇·高原外围', 'XII-12 纪元轮回海'],
    description: '大祭轮回掀起的灰海在此倒映时光投影：叶凡与狠人大帝各自迎战始祖后，携手踏岁月长河回溯帝关。',
    flavorText: '可借独立跨时空支线窥见【帝关·昔年荒 / 帝关·石昊】，但不篡改原著主线大势。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m11_eternal_sacrifice_war_plain'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch4_02_war_plain',
    },
    gatheringIds: ['gather_v12_spirit_herb'],
    specialResources: ['轮回溯光砂', '不灭经感悟碎片', '荒古圣体道痕', '叶凡/狠人/石昊先贤印记'],
    specialRuleSummary: '高原外围中枢（侵蚀 R=2.9/min）；迎战万古祭战诡异仙帝，触发叶凡狠人时光投影。',
    v12CorruptionRatePerMin: 2.9,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m13_huang_solitary_battle_ruins: {
    id: 'xii_m13_huang_solitary_battle_ruins',
    v12MapCode: 'XII-13',
    name: 'XII-13 荒帝独战遗址',
    type: 'adventure',
    zoneType: 'historical_trial',
    stage: 'immortal',
    dangerLevel: 174,
    recommendedRealmIndex: 29,
    recommendedPower: 3.0e24,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_periphery',
    regionOrder: 13,
    v12MapRole: 'periphery',
    regionTheme: '第四篇·史诗投影 · 荒天帝独战八大始祖百万年遗址',
    worldHierarchyPath: ['诡异高原', '第四篇·高原外围', 'XII-13 荒帝独战遗址'],
    description: '遗留最深沉他化自在剑意的破败战域：百万年间，荒天帝曾独持断剑鏖战八尊始祖而不退。',
    flavorText: '荒之留音回荡长空：“此土不祥，杀之不尽，除非断其根源。”',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m12_era_samsara_sea'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch4_03_samsara_sea',
    },
    specialResources: ['他化自在残韵', '始祖重组实证录', '净世莲心', '荒天帝先贤印记'],
    specialRuleSummary: '外围终段（侵蚀 R=3.2/min）；见证荒独战八祖投影后开启高原缓冲地带入口。',
    v12CorruptionRatePerMin: 3.2,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },

  // ---------- 第五篇：高原缓冲地带（XII-14 ~ XII-17）----------
  xii_m14_ominous_infection_plain: {
    id: 'xii_m14_ominous_infection_plain',
    v12MapCode: 'XII-14',
    name: 'XII-14 不祥侵染原',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 175,
    recommendedRealmIndex: 29,
    recommendedPower: 5.5e24,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_buffer',
    regionOrder: 14,
    v12MapRole: 'buffer',
    regionTheme: '第五篇·缓冲入口 · 高浓原初碎片与首批堕化十凶',
    worldHierarchyPath: ['诡异高原', '第五篇·高原缓冲地带', 'XII-14 不祥侵染原'],
    description: '缓冲地带外沿，原初灰雾骤然浓稠，太古凶灵被不祥侵染暴走，诡异·九幽獓与诡异·打神石栖踞此原。',
    flavorText: '杀伐之气与不祥陨石交织坠落，侵蚀速率跃升，须配置净蚀功法与圣药稳住心神。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m13_huang_solitary_battle_ruins'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch4_04_huang_projection',
      requiredPlotFlags: ['flag_v12_ch4_periphery_complete'],
    },
    gatheringIds: ['gather_v12_spirit_herb', 'gather_v12_demon_core_hunt'],
    specialResources: ['凶兽诡核', '高浓度原初物质（Lv2）', '抗蚀圣药材', '诡异·九幽獓 / 打神石试炼'],
    specialRuleSummary: '缓冲地带入口（侵蚀 R=3.6/min）；与外围严格分离成图。',
    v12CorruptionRatePerMin: 3.6,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m15_ten_fiends_corruption_domain: {
    id: 'xii_m15_ten_fiends_corruption_domain',
    v12MapCode: 'XII-15',
    name: 'XII-15 十凶堕化域',
    type: 'adventure',
    zoneType: 'forbidden_zone',
    stage: 'immortal',
    dangerLevel: 176,
    recommendedRealmIndex: 29,
    recommendedPower: 9.0e24,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_buffer',
    regionOrder: 15,
    v12MapRole: 'buffer',
    regionTheme: '第五篇·十凶试炼 · 天角蚁/鲲鹏/真龙/天凤扭曲大道',
    worldHierarchyPath: ['诡异高原', '第五篇·高原缓冲地带', 'XII-15 十凶堕化域'],
    description: '原初碎片压垮大道法则之处，诡异·天角蚁、鲲鹏、真龙与天凤各自据守试炼道坛。',
    flavorText: '四座堕化道坛展示原初物质如何逆转十凶本源，唯有破其独立机制方可胜之。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m14_ominous_infection_plain'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch5_01_infection_plain',
    },
    gatheringIds: ['gather_v12_demon_core_hunt'],
    specialResources: ['十凶扭曲道骨', '高浓度原初物质（Lv2）', '涅槃清灰露', 'V12-T2 堕化十凶武装'],
    specialRuleSummary: '缓冲地带中段（侵蚀 R=4.0/min）；依次击败天角蚁、鲲鹏、真龙、天凤四尊堕化十凶。',
    v12CorruptionRatePerMin: 4.0,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m16_jidao_severed_mountain: {
    id: 'xii_m16_jidao_severed_mountain',
    v12MapCode: 'XII-16',
    name: 'XII-16 祭道断界山',
    type: 'adventure',
    zoneType: 'forbidden_zone',
    stage: 'immortal',
    dangerLevel: 177,
    recommendedRealmIndex: 29,
    recommendedPower: 1.4e25,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_buffer',
    regionOrder: 16,
    v12MapRole: 'buffer',
    regionTheme: '第五篇·断界防线 · 终段十凶与安澜双阶段蜕变战',
    worldHierarchyPath: ['诡异高原', '第五篇·高原缓冲地带', 'XII-16 祭道断界山'],
    description: '通向始祖核心前的最后断界天险！麒麟、雷帝、蛄、九叶剑草镇山，而异域仙帝安澜持赤锋矛、背不朽盾独立迎敌。',
    flavorText: '败于仙帝之战后，安澜甘愿投身原初灰雾蜕变为【祭道·安澜】；败亦留印：“高原不灭，我便不灭。”',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m15_ten_fiends_corruption_domain'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch5_02_ten_fiends_domain',
    },
    specialResources: ['异域帝道残片', '原初转化样本', '断界寂雷晶', '安澜黑暗印记'],
    specialRuleSummary: '缓冲地带高潮（侵蚀 R=4.5/min）；清完后段四位十凶并击败仙帝·安澜→祭道·安澜。',
    v12CorruptionRatePerMin: 4.5,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m17_ancestor_slumber_gate: {
    id: 'xii_m17_ancestor_slumber_gate',
    v12MapCode: 'XII-17',
    name: 'XII-17 始祖沉眠门庭',
    type: 'adventure',
    zoneType: 'adventure',
    stage: 'immortal',
    dangerLevel: 178,
    recommendedRealmIndex: 29,
    recommendedPower: 2.2e25,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_buffer',
    regionOrder: 17,
    v12MapRole: 'buffer',
    regionTheme: '第五篇·缓冲收束 · 十凶与安澜全清后的核心大门',
    worldHierarchyPath: ['诡异高原', '第五篇·高原缓冲地带', 'XII-17 始祖沉眠门庭'],
    description: '缓冲地带尽头的高大暗门，核验全部十凶堕化档案与祭道·安澜留印后开启高原核心通道。',
    flavorText: '推开此门便是始祖沉睡地——但前路与来路皆可通达，不必担忧退路绝断。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m16_jidao_severed_mountain'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch5_03_anlan_severed_mt',
      requiredPlotFlags: ['flag_v12_ten_fiends_all_cleared', 'flag_v12_jidao_anlan_defeated'],
    },
    specialResources: ['核心通行道印', '门庭净心玉', '半步祭道七重锻材'],
    specialRuleSummary: '缓冲终点门户（侵蚀 R=4.8/min）；通关后开启第六篇高原核心 XII-18。',
    v12CorruptionRatePerMin: 4.8,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },

  // ---------- 第六篇：诡异高原核心（XII-18 ~ XII-21，允许自由往返）----------
  xii_m18_myriad_emperor_bastion: {
    id: 'xii_m18_myriad_emperor_bastion',
    v12MapCode: 'XII-18',
    name: 'XII-18 万帝镇守城',
    type: 'adventure',
    zoneType: 'forbidden_zone',
    stage: 'immortal',
    dangerLevel: 180,
    recommendedRealmIndex: 29,
    recommendedPower: 4.5e25,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_core',
    regionOrder: 18,
    v12MapRole: 'core',
    v12AllowFreeReturn: true,
    regionTheme: '第六篇·核心外城 · 诡异仙帝军团驻地（支持自由往返）',
    worldHierarchyPath: ['诡异高原', '第六篇·高原核心', 'XII-18 万帝镇守城'],
    description: '高原腹地首城，由受高原意识增幅的诡异仙帝军团拱卫。此处进退自如，可随时返抵外围、缓冲地带及古地府。',
    flavorText: '万帝黑甲如林，城墙尽头的石殿深处传来始祖沉眠的呼吸。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xii_m17_ancestor_slumber_gate'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch5_04_slumber_gate',
    },
    gatheringIds: ['gather_v12_core_black_gold'],
    specialResources: ['万帝黑金', '军团调令档案', '高原意识干预记录', 'V12-T3 核心锻材'],
    specialRuleSummary: '高原核心门户（侵蚀 R=5.0/min）；核心区域允许随时自由返回外围、缓冲及已开放古地府。',
    v12CorruptionRatePerMin: 5.0,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m19_dark_stone_palaces: {
    id: 'xii_m19_dark_stone_palaces',
    v12MapCode: 'XII-19',
    name: 'XII-19 黑暗石殿群',
    type: 'adventure',
    zoneType: 'forbidden_zone',
    stage: 'immortal',
    dangerLevel: 181,
    recommendedRealmIndex: 29,
    recommendedPower: 6.8e25,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_core',
    regionOrder: 19,
    v12MapRole: 'core',
    v12AllowFreeReturn: true,
    regionTheme: '第六篇·十殿护卫 · 十大始祖亲随仙帝镇殿区域',
    worldHierarchyPath: ['诡异高原', '第六篇·高原核心', 'XII-19 黑暗石殿群'],
    description: '十座巍峨黑暗石殿连绵百万里，殿前镇守着始祖亲手滋养、掌握局部不祥道则的亲随镇殿仙帝。',
    flavorText: '必先清理十殿镇殿护卫，方可迫近始祖古棺观测其滋养脉络。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xii_m18_myriad_emperor_bastion'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch6_01_bastion',
    },
    gatheringIds: ['gather_v12_core_black_gold'],
    specialResources: ['石殿祭道黑晶', '始祖护卫道痕', '原初滋养观测录', 'V12-T3 毕业神装胚'],
    specialRuleSummary: '核心中段（侵蚀 R=5.4/min）；允许自由返回；击败始祖亲随镇殿仙帝。',
    v12CorruptionRatePerMin: 5.4,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m20_ancestor_slumber_court: {
    id: 'xii_m20_ancestor_slumber_court',
    v12MapCode: 'XII-20',
    name: 'XII-20 始祖沉眠之庭',
    type: 'adventure',
    zoneType: 'historical_trial',
    stage: 'immortal',
    dangerLevel: 182,
    recommendedRealmIndex: 29,
    recommendedPower: 9.2e25,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_core',
    regionOrder: 20,
    v12MapRole: 'core',
    v12AllowFreeReturn: true,
    regionTheme: '第六篇·沉眠古棺 · 原初物质滋养始祖与复活回路调查',
    worldHierarchyPath: ['诡异高原', '第六篇·高原核心', 'XII-20 始祖沉眠之庭'],
    description: '十座庞大黑石古棺安静蛰伏于大庭中央，原初物质宛若血脉般自地底源源输入棺中，维系始祖大祭周期。',
    flavorText: '始祖沉睡绝非休憩，而是依托高原滋养与重置复活之胎。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xii_m19_dark_stone_palaces'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch6_02_stone_palaces',
    },
    specialResources: ['沉眠古棺残屑', '原初滋养回路图（研究关键）', '清魂道果', '始祖复活回路实证'],
    specialRuleSummary: '核心深度调查区（侵蚀 R=5.8/min）；允许自由返回外围/缓冲/古地府。',
    v12CorruptionRatePerMin: 5.8,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m21_plateau_consciousness_abyss: {
    id: 'xii_m21_plateau_consciousness_abyss',
    v12MapCode: 'XII-21',
    name: 'XII-21 高原意识深渊',
    type: 'adventure',
    zoneType: 'historical_trial',
    stage: 'immortal',
    dangerLevel: 183,
    recommendedRealmIndex: 29,
    recommendedPower: 1.2e26,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_plateau_core',
    regionOrder: 21,
    v12MapRole: 'core',
    v12AllowFreeReturn: true,
    regionTheme: '第六篇·意识本源 · 聚合意志波谱测绘与破源研究准备',
    worldHierarchyPath: ['诡异高原', '第六篇·高原核心', 'XII-21 高原意识深渊'],
    description: '深渊回荡无情感、无完整人格却贪婪维系循环的低语——整个诡异高原依附三世铜棺主人骨灰诞生的聚合意志。',
    flavorText: '完成高原意识首次系统研究，方能看穿大祭祭坛与始祖重聚之间的本源共鸣。',
    backdropImage: TITLE_BG_IMAGE,
    prereqMapIds: ['xii_m20_ancestor_slumber_court'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch6_03_slumber_court',
    },
    specialResources: ['高原意识波谱录', '三世铜棺骨灰样本（研究级）', '终极净心丹材', '黑暗祭坛通行凭证'],
    specialRuleSummary: '核心终点（侵蚀 R=6.2/min）；允许自由返回；完成研究开启第七篇黑暗祭坛。',
    v12CorruptionRatePerMin: 6.2,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },

  // ---------- 第七篇：献祭诸天黑暗祭坛（XII-22 ~ XII-24，非锁定入口）----------
  xii_m22_myriad_ancestor_altar_periphery: {
    id: 'xii_m22_myriad_ancestor_altar_periphery',
    v12MapCode: 'XII-22',
    name: 'XII-22 万祖祭坛外围',
    type: 'adventure',
    zoneType: 'forbidden_zone',
    stage: 'immortal',
    dangerLevel: 185,
    recommendedRealmIndex: 29,
    recommendedPower: 2.5e26,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_dark_altar',
    regionOrder: 22,
    v12MapRole: 'dark_altar',
    v12AllowFreeReturn: true,
    regionTheme: '第七篇·终局外围 · 祭道·安澜护法再临与先贤集结坛（可自由出入）',
    worldHierarchyPath: ['诡异高原', '第七篇·黑暗祭坛', 'XII-22 万祖祭坛外围'],
    description: '至高黑暗祭坛外围防线。祭道·安澜兑现「高原不灭、我便不灭」之言作为护法挡关；初入本区不永久锁定角色。',
    flavorText: '可在外围从容整备、集结先贤印记或随时退回高原核心休整，直到在 XII-24 主动叩启终局决战。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m21_plateau_consciousness_abyss'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch6_04_consciousness_abyss',
    },
    specialResources: ['祭坛外围道痕', '先贤共鸣阵基', '高阶净蚀圣露', '祭道安澜护法战'],
    specialRuleSummary: '终局序幕（侵蚀 R=6.5/min）；进入 XII-22 绝不永久锁定玩家，可自由进出整备。',
    v12CorruptionRatePerMin: 6.5,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m23_ten_ancestor_oblivion_hall: {
    id: 'xii_m23_ten_ancestor_oblivion_hall',
    v12MapCode: 'XII-23',
    name: 'XII-23 十祖寂灭殿',
    type: 'adventure',
    zoneType: 'forbidden_zone',
    stage: 'immortal',
    dangerLevel: 188,
    recommendedRealmIndex: 29,
    recommendedPower: 5.0e26,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_dark_altar',
    regionOrder: 23,
    v12MapRole: 'dark_altar',
    v12AllowFreeReturn: true,
    regionTheme: '第七篇·始祖王座 · 高阳至夔荒十祖本体挑战与复活机制实证',
    worldHierarchyPath: ['诡异高原', '第七篇·黑暗祭坛', 'XII-23 十祖寂灭殿'],
    description: '十座祭道王座并峙于灰红雾海，高阳至夔荒十位始祖次第苏醒。在 XII-24 本源未断前，普通击杀会触发始祖重聚复活。',
    flavorText: '单斩始祖不足彻底终结其存在，需于 XII-24 击碎四枚本源节点斩断复活锁链。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m22_myriad_ancestor_altar_periphery'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch7_01_altar_periphery',
    },
    specialResources: ['始祖原初源灰', '复活媒介实证', 'EX++/UEX 神通残卷', '十大始祖独立机制战'],
    specialRuleSummary: '十祖殿（侵蚀 R=7.2/min）；使用独立 v12_boss_ancestor_* 体系，完全不冲突旧 JIDAO_TIER。',
    v12CorruptionRatePerMin: 7.2,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_m24_primordial_ultimate_altar: {
    id: 'xii_m24_primordial_ultimate_altar',
    v12MapCode: 'XII-24',
    name: 'XII-24 原初终极祭坛',
    type: 'adventure',
    zoneType: 'forbidden_zone',
    stage: 'immortal',
    dangerLevel: 192,
    recommendedRealmIndex: 29,
    recommendedPower: 1.0e27,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_dark_altar',
    regionOrder: 24,
    v12MapRole: 'dark_altar',
    v12AllowFreeReturn: true,
    regionTheme: '第七篇·终极破源 · 骨灰本源、高原意识与三结局判定场',
    worldHierarchyPath: ['诡异高原', '第七篇·黑暗祭坛', 'XII-24 原初终极祭坛'],
    description: '三世铜棺残片矗立，骨灰本源与四枚祭坛本源节点在此流淌。仅当玩家主动触发「最终祭坛决战」时才进入独立终局战斗状态。',
    flavorText: '破局双路线（强攻破源 / 借先贤印记破局）；真结局后仅解锁【三世铜棺之主】挑战前置，不自动突破祭道之上。',
    backdropImage: CRIMSON_BG_IMAGE,
    prereqMapIds: ['xii_m23_ten_ancestor_oblivion_hall'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_ch7_02_ten_ancestors',
    },
    specialResources: ['4 枚原初本源节点', '真结局典藏印记', '【三世铜棺之主】挑战前置密钥'],
    specialRuleSummary: '终极破源场（侵蚀 R=8.0/min）；主动触发终局战进入独立状态，支持安全退出与状态恢复。',
    v12CorruptionRatePerMin: 8.0,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },

  // ---------- 古地府独立隐藏地图群（XII-H01 ~ XII-H04，完全独立、不阻塞主线/真结局）----------
  xii_h01_netherworld_ancient_gate: {
    id: 'xii_h01_netherworld_ancient_gate',
    v12MapCode: 'XII-H01',
    name: 'XII-H01 幽冥古门',
    type: 'adventure',
    zoneType: 'secret_realm',
    stage: 'immortal',
    dangerLevel: 165,
    recommendedRealmIndex: 29,
    recommendedPower: 2.5e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_ancient_netherworld',
    regionOrder: 25,
    v12MapRole: 'netherworld',
    hiddenUntilDiscovered: true,
    regionTheme: '古地府隐藏线·一 · 《地府轮回·大祭遗痕》入口（独立副通道）',
    worldHierarchyPath: ['诡异高原通道', '古地府隐藏线', 'XII-H01 幽冥古门'],
    description: '通向古地府的幽冥门户，显露黑暗大祭与诸天轮回被暗中篡改的分岔痕迹。本线完全独立，不影响主通道判定。',
    flavorText: '幽冥铜门后鬼火凄清，却并非诸天正统轮回所辖。',
    backdropImage: BAMBOO_BG_IMAGE,
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      requiredPlotFlags: ['flag_v12_entered_plateau_routes', 'flag_v12_netherworld_clue_found'],
    },
    specialResources: ['幽冥古铜', '异常轮回残页', '定魂冥香', '《地府轮回·大祭遗痕》开启凭证'],
    specialRuleSummary: '古地府独立副线起点（侵蚀 R=1.0/min）；不计入三条主通道、非祭道与真结局唯一前置。',
    v12CorruptionRatePerMin: 1.0,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_h02_dead_heavenly_city: {
    id: 'xii_h02_dead_heavenly_city',
    v12MapCode: 'XII-H02',
    name: 'XII-H02 亡者天城',
    type: 'adventure',
    zoneType: 'secret_realm',
    stage: 'immortal',
    dangerLevel: 168,
    recommendedRealmIndex: 29,
    recommendedPower: 6.0e23,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_ancient_netherworld',
    regionOrder: 26,
    v12MapRole: 'netherworld',
    hiddenUntilDiscovered: true,
    regionTheme: '古地府隐藏线·二 · 历代黑暗大祭军团调度档',
    worldHierarchyPath: ['诡异高原通道', '古地府隐藏线', 'XII-H02 亡者天城'],
    description: '荒废的亡者帝城，城库玉简中完整记录着各纪元黑暗大祭军团如何从古地府副通道外派诸天。',
    flavorText: '每一支远征大军的调令，都在印证漫长轮回背后严密的调度秩序。',
    backdropImage: BAMBOO_BG_IMAGE,
    prereqMapIds: ['xii_h01_netherworld_ancient_gate'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_h01_netherworld_gate',
    },
    specialResources: ['大祭调度玉简', '冥城玄石', '清冥草', '军团调度历史证据'],
    specialRuleSummary: '古地府第二环（侵蚀 R=1.2/min）；完全独立副本链。',
    v12CorruptionRatePerMin: 1.2,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_h03_corpse_transport_passage: {
    id: 'xii_h03_corpse_transport_passage',
    v12MapCode: 'XII-H03',
    name: 'XII-H03 尸骸转运道',
    type: 'adventure',
    zoneType: 'secret_realm',
    stage: 'immortal',
    dangerLevel: 171,
    recommendedRealmIndex: 29,
    recommendedPower: 1.5e24,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_ancient_netherworld',
    regionOrder: 27,
    v12MapRole: 'netherworld',
    hiddenUntilDiscovered: true,
    regionTheme: '古地府隐藏线·三 · 原初物质转运暗渠与骸骨回收',
    worldHierarchyPath: ['诡异高原通道', '古地府隐藏线', 'XII-H03 尸骸转运道'],
    description: '幽深暗渠横贯地下，战陨强者的骸骨与原初物质残渣沿着秘渠逆流送返高原。',
    flavorText: '暗渠内壁刻满转运道纹，揭露战死诡异如何借道重组。',
    backdropImage: BAMBOO_BG_IMAGE,
    prereqMapIds: ['xii_h02_dead_heavenly_city'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_h02_dead_city',
    },
    specialResources: ['尸骸转运密录', '原初转运残渣', '净渠符', '复活媒介辅助证据'],
    specialRuleSummary: '古地府第三环（侵蚀 R=1.5/min）；追踪原初转运管线。',
    v12CorruptionRatePerMin: 1.5,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
  xii_h04_samsara_source_chamber: {
    id: 'xii_h04_samsara_source_chamber',
    v12MapCode: 'XII-H04',
    name: 'XII-H04 轮回源室',
    type: 'adventure',
    zoneType: 'secret_realm',
    stage: 'immortal',
    dangerLevel: 175,
    recommendedRealmIndex: 29,
    recommendedPower: 3.2e24,
    eraId: 'luan_gu_sea_of_realms',
    regionGroup: 'v12_ancient_netherworld',
    regionOrder: 28,
    v12MapRole: 'netherworld',
    hiddenUntilDiscovered: true,
    regionTheme: '古地府隐藏线·终 · 始祖复活历史铁证与《轮回破妄印》',
    worldHierarchyPath: ['诡异高原通道', '古地府隐藏线', 'XII-H04 轮回源室'],
    description: '古地府最深密室，封存着太古年间数尊始祖战碎后经暗渠回收、依原初骨灰重新凝聚的历史铁证。',
    flavorText: '破译完整源室档案，虽非真结局唯一门槛，却可大幅折减最终篇破源研究压力！',
    backdropImage: BAMBOO_BG_IMAGE,
    prereqMapIds: ['xii_h03_corpse_transport_passage'],
    unlockCondition: {
      minRealmIndex: 29,
      requireImmortal: true,
      completeQuestId: 'q_v12_h03_transport_passage',
    },
    specialResources: ['始祖复活历史铁证', '轮回源晶', '《轮回破妄印》宝物', '历史研究成果加成'],
    specialRuleSummary: '古地府终章（侵蚀 R=1.8/min）；击败古地府·轮回镇魂帝，获取复活铁证。',
    v12CorruptionRatePerMin: 1.8,
    v12CorruptionEnvMult: 1.0,
    modId: MOD_ID,
  },
};

// =========================================================================
// 3. Volume 12 NPCs
// =========================================================================

export const VOLUME12_NPCS: Record<string, NpcDefinition> = {
  npc_v12_ferry_watcher: {
    id: 'npc_v12_ferry_watcher',
    name: '魂河引渡残魂·顾渊',
    role: '高原通道引路人 / 古阵考证使',
    mapId: 'xii_m01_wan_hun_ferry',
    greeting: '三条黑暗通道尽头皆指向诡异高原，莫漏任何一脉；若觉幽冥潮痕异样，亦可探古地府旁支。',
    services: ['quest', 'heal'],
    modId: MOD_ID,
  },
  npc_v12_duande_remnant: {
    id: 'npc_v12_duande_remnant',
    name: '段德残魂投影',
    role: '三生药寻觅者 / 先贤线索留痕',
    mapId: 'xii_m06_black_coffin_sacrifice_cavern',
    greeting: '高原的敌人，杀一次不算完，根源全在原初物质与复活锁链。',
    services: ['quest'],
    modId: MOD_ID,
  },
  npc_v12_plateau_envoy: {
    id: 'npc_v12_plateau_envoy',
    name: '先贤遗音碑灵',
    role: '高原外围与先贤印记共鸣使',
    mapId: 'xii_m10_grey_fog_border',
    greeting: '此乃灰雾边境，荒、叶凡、狠人之历史残影尚存，集其印记或可照破终局迷雾。',
    services: ['quest', 'shop'],
    shopItems: [
      { itemId: 'pill_v12_clear_origin_elixir', price: 5000000, currency: 'copper' },
      { itemId: 'pill_v12_pure_lotus_dew', price: 800, currency: 'spiritStones' },
    ],
    modId: MOD_ID,
  },
  npc_v12_netherworld_scribe: {
    id: 'npc_v12_netherworld_scribe',
    name: '冥门旧录残灵',
    role: '《地府轮回·大祭遗痕》书记',
    mapId: 'xii_h01_netherworld_ancient_gate',
    greeting: '古地府自成一局，藏着大祭调度与尸骸回收之证；非必由之路，却是照穿始祖复生谜题的一盏灯。',
    services: ['quest'],
    modId: MOD_ID,
  },
};

// =========================================================================
// 4. Volume 12 Items, Materials, Research Samples & V12-T1~T3 Gear
// =========================================================================

export const VOLUME12_ITEMS: Record<string, ItemDefinition> = {
  // L1 & L2 Primordial / Channel Materials
  mat_v12_soul_sand: {
    id: 'mat_v12_soul_sand',
    name: '沉魂砂',
    category: 'material',
    rarity: 'immortal',
    description: '万魂渡口与九曲沉魂河凝出的幽邃沙砾，用于阵法稳魂与初阶净蚀附魔。',
    sellPrice: 1200000,
    stackable: true,
    sourceHint: '魂河（XII-01~02）采集或击败魂河守卫',
    modId: MOD_ID,
  },
  mat_v12_burial_iron: {
    id: 'mat_v12_burial_iron',
    name: '葬土玄铁',
    category: 'material',
    rarity: 'immortal',
    description: '天帝葬坑积年浸泡于黑暗与残兵煞气中的厚重神铁。',
    sellPrice: 1500000,
    stackable: true,
    sourceHint: '天帝葬坑（XII-04~05）采矿',
    modId: MOD_ID,
  },
  mat_v12_star_vein_gold: {
    id: 'mat_v12_star_vein_gold',
    name: '沉星地脉金',
    category: 'material',
    rarity: 'immortal',
    description: '四极浮土东方地脉凝聚的高纯金属，可稳固跨界法阵。',
    sellPrice: 1800000,
    stackable: true,
    sourceHint: '四极浮土（XII-07~08）采矿',
    modId: MOD_ID,
  },
  mat_v12_grey_fog_wood: {
    id: 'mat_v12_grey_fog_wood',
    name: '驱雾灵木',
    category: 'material',
    rarity: 'primordial',
    description: '在灰雾边境极端环境下仍存清气的古木，可雕作稳脉隔雾阵盘。',
    sellPrice: 2500000,
    stackable: true,
    sourceHint: '高原外围（XII-10~11）伐木',
    modId: MOD_ID,
  },
  herb_v12_soul_calming_grass: {
    id: 'herb_v12_soul_calming_grass',
    name: '镇魂清心草',
    category: 'herb',
    rarity: 'primordial',
    description: '生长在诡异高原边缘稀少清灵脉上的灵草，乃炼制清源稳神丹主材。',
    sellPrice: 2400000,
    stackable: true,
    sourceHint: '高原外围/缓冲地带（XII-12/XII-14）草药采集',
    modId: MOD_ID,
  },
  mat_v12_fiend_bone_shard: {
    id: 'mat_v12_fiend_bone_shard',
    name: '十凶扭曲道骨',
    category: 'material',
    rarity: 'primordial',
    description: '自堕化十凶遗躯落下的残骨，交织半步祭道大道纹理与凶戾煞气。',
    sellPrice: 4800000,
    stackable: true,
    sourceHint: '缓冲地带（XII-14~16）猎取或击败十凶',
    modId: MOD_ID,
  },
  mat_v12_core_black_gold: {
    id: 'mat_v12_core_black_gold',
    name: '万帝黑金',
    category: 'material',
    rarity: 'primordial',
    description: '万帝镇守城与黑暗石殿中流传的高阶帝锻矿材。',
    sellPrice: 7200000,
    stackable: true,
    sourceHint: '高原核心（XII-18~19）采矿与军团首领',
    modId: MOD_ID,
  },
  mat_v12_primordial_l1_fragment: {
    id: 'mat_v12_primordial_l1_fragment',
    name: '普通污染碎片（L1）',
    category: 'material',
    rarity: 'immortal',
    description: '原初物质最外层极稀薄碎屑（L1），可常规收纳，用于炼器抗蚀附魔与阵法初阶研究。',
    sellPrice: 2000000,
    stackable: true,
    sourceHint: '三条主通道/高原外围精英或探索节点',
    modId: MOD_ID,
  },
  mat_v12_primordial_l2_sample: {
    id: 'mat_v12_primordial_l2_sample',
    name: '高浓度原初物质样本（L2）',
    category: 'material',
    rarity: 'primordial',
    description: '须隔绝封印采集的高浓度原初物质（L2），不可当普通矿材滥采，仅作破源关键研究之用。',
    sellPrice: 9000000,
    stackable: true,
    sourceHint: '缓冲地带/高原核心研究节点与安澜/十凶战',
    modId: MOD_ID,
  },
  item_v12_netherworld_broken_seal: {
    id: 'item_v12_netherworld_broken_seal',
    name: '轮回破妄印',
    category: 'material',
    rarity: 'primordial',
    description: '完成古地府隐藏线《地府轮回·大祭遗痕》在轮回源室获得的唯一历史证据宝印。',
    sellPrice: 0,
    stackable: false,
    sourceHint: 'XII-H04 轮回源室唯一获取',
    modId: MOD_ID,
  },

  // Purification & Recovery Consumables
  pill_v12_clear_origin_elixir: {
    id: 'pill_v12_clear_origin_elixir',
    name: '清源稳神丹',
    category: 'pill',
    rarity: 'primordial',
    description: '第十二卷常规净蚀灵丹（可复原配方：镇魂清心草+沉魂砂），服用可净除 40 点第十二卷不祥侵蚀并大幅稳固气血。',
    consumeEffect: { healHp: 5e22 },
    sellPrice: 600000,
    stackable: true,
    sourceHint: '先贤遗音碑灵商店 / 丹道炼制',
    modId: MOD_ID,
  },
  pill_v12_pure_lotus_dew: {
    id: 'pill_v12_pure_lotus_dew',
    name: '净世莲心露',
    category: 'pill',
    rarity: 'primordial',
    description: '高阶清源圣露，在高原缓冲地带至黑暗祭坛危机时刻压降 65 点侵蚀并大幅回稳气血。',
    consumeEffect: { healHp: 2.5e23 },
    sellPrice: 1200000,
    stackable: true,
    sourceHint: '高原外围商店 / 丹道炼制',
    modId: MOD_ID,
  },

  // Approved Gemini V12-T1~T3 Gear (Weapon ATK: 1.2e22 / 6.5e22 / 4.2e23; Armor slots <= 25% weapon ATK; Boots flat moveSpeed 95-115)
  eq_v12_t1_soul_river_blade: {
    id: 'eq_v12_t1_soul_river_blade',
    name: 'V12-T1·镇魂渡渊剑',
    category: 'equipment',
    slot: 'weapon',
    weaponType: 'sword',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 1,
    baseStats: { atk: 1.2e22, def: 3.0e21, maxHp: 3.0e22, critRate: 0.36, armorPen: 0.36 },
    description: '第十二卷一阶武器（半步祭道 1~3 重适配），平缓承接 R29 校准终局武器。',
    sourceHint: '三条主通道 Boss 掉落 / 炼器锻造',
    sellPrice: 30000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t1_grey_mist_armor: {
    id: 'eq_v12_t1_grey_mist_armor',
    name: 'V12-T1·隔雾仙帝战甲',
    category: 'equipment',
    slot: 'top',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 1,
    baseStats: { atk: 2.5e21, def: 2.6e22, maxHp: 2.6e23, dmgReduction: 0.28 },
    description: '第十二卷一阶防具，攻击力严格低于武器 25%，专为高原外围高抗压配装设计。',
    sourceHint: '第十二卷外围主线 / 四极镇狱仙帝',
    sellPrice: 28000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t2_ten_fiends_halberd: {
    id: 'eq_v12_t2_ten_fiends_halberd',
    name: 'V12-T2·十凶破劫戟',
    category: 'equipment',
    slot: 'weapon',
    weaponType: 'spear',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 2,
    baseStats: { atk: 6.5e22, def: 1.5e22, maxHp: 1.4e23, critRate: 0.38, armorPen: 0.42 },
    description: '第十二卷二阶武器（半步祭道 4~6 重 / 十凶与安澜蜕变适配），兼具破甲与帝威。',
    sourceHint: '高原缓冲地带（十凶/安澜）掉落 / 炼器锻造',
    sellPrice: 90000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t2_fiends_guard_cloak: {
    id: 'eq_v12_t2_fiends_guard_cloak',
    name: 'V12-T2·十凶道韵战氅',
    category: 'equipment',
    slot: 'cloak',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 2,
    baseStats: { atk: 1.4e22, def: 1.4e23, maxHp: 1.4e24, dmgReduction: 0.32, dodgeRate: 0.22 },
    description: '第十二卷二阶披风防具，副攻击严格 <= 22% 同阶武器，杜绝属性倒挂。',
    sourceHint: '十凶堕化域主线 / 二阶段祭道安澜',
    sellPrice: 82000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t3_jidao_origin_sword: {
    id: 'eq_v12_t3_jidao_origin_sword',
    name: 'V12-T3·断源祭道剑',
    category: 'equipment',
    slot: 'weapon',
    weaponType: 'sword',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    baseStats: { atk: 4.2e23, def: 9.0e22, maxHp: 9.0e23, critRate: 0.42, armorPen: 0.48, comboRate: 0.25 },
    description: '第十二卷三阶终局神兵（半步祭道 7~9 重 → 祭道境），留足功法、道树与强化成长余量。',
    sourceHint: '第十二卷炼器锻造 / 高原核心终局',
    sellPrice: 300000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t3_ancestor_crown_armor: {
    id: 'eq_v12_t3_ancestor_crown_armor',
    name: 'V12-T3·万帝寂灭道铠',
    category: 'equipment',
    slot: 'top',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    baseStats: { atk: 9.5e22, def: 9.0e23, maxHp: 9.0e24, dmgReduction: 0.36 },
    description: '第十二卷三阶祭道重铠，副攻占同阶武器约 22.6%，承担十大始祖终局承伤重任。',
    sourceHint: '十祖寂灭殿（XII-23） / 第七篇主线',
    sellPrice: 280000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t3_void_step_greaves: {
    id: 'eq_v12_t3_void_step_greaves',
    name: 'V12-T3·踏雾断界靴',
    category: 'equipment',
    slot: 'shoes',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    baseStats: { atk: 8.8e22, def: 6.2e23, maxHp: 5.5e24, attackSpeed: 0.34, moveSpeed: 112 },
    description: '第十二卷三阶战靴，采用平坦身法点数 moveSpeed = 112，无误乘百分比问题。',
    sourceHint: '黑暗石殿群（XII-19） / 炼器锻造',
    sellPrice: 240000000,
    stackable: false,
    modId: MOD_ID,
  },
};

export const VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID = 'mat_v12_dao_trace_residue' as const;

/**
 * Batch4-D-A：道痕 150 点封顶后单向溢出材料定义（独立导出以保持历史 VOLUME12_ITEMS 19 项基线不变）。
 * 严禁反向兑换为道痕，亦不作为五件关键装备的必需锻材。
 */
export const VOLUME12_DAO_TRACE_OVERFLOW_ITEMS: Record<string, ItemDefinition> = {
  [VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID]: {
    id: VOLUME12_DAO_TRACE_RESIDUE_ITEM_ID,
    name: '余痕精魄',
    category: 'material',
    rarity: 'primordial',
    description:
      '道痕感悟达到 150 点权威上限后，由合法未领取权威来源单向溢出凝成的精魄（只增不逆转、不可反兑道痕、非关键装备必需材料）。',
    sellPrice: 0,
    stackable: true,
    sourceHint: '第十二卷道痕 150 点封顶后合法溢出单向转化（预留）',
    modId: MOD_ID,
  },
};

/**
 * Batch4-D-C：第十二卷严格限定的五件关键装备（3 T2 + 2 T3，独立导出以保持历史 VOLUME12_ITEMS 19 项基线不变）。
 * 本阶段仅定义基础属性、合法打造获取与安全穿戴，D-D 阶段再接入探索/侵蚀/战斗机制联动。
 */
export const VOLUME12_BATCH4_D_KEY_EQUIPMENT_ITEMS: Record<string, ItemDefinition> = {
  eq_v12_t2_abyss_gaze_crown: {
    id: 'eq_v12_t2_abyss_gaze_crown',
    name: 'V12-T2·深渊洞微冠',
    category: 'equipment',
    slot: 'helmet',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 2,
    baseStats: {
      atk: 1.3e22,
      def: 1.25e23,
      maxHp: 1.25e24,
      dmgReduction: 0.24,
      comprehension: 4200,
    },
    description:
      '第十二卷二阶探索道冠（副攻 ≤20% 同阶武器）。【D-D 联动预留】穿戴且探索共鸣槽激活时，V12 探索计时加速 +8%（与影步溯源印共享 +25% 封顶）。',
    sourceHint: '第十二卷炼器 Lv.97（需 P5 权能｜万帝黑金 + 驱雾灵木）',
    sellPrice: 78000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t2_nether_account_ring: {
    id: 'eq_v12_t2_nether_account_ring',
    name: 'V12-T2·幽冥归流戒',
    category: 'equipment',
    slot: 'ring2',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 2,
    baseStats: {
      atk: 1.5e22,
      def: 8.5e22,
      maxHp: 8.5e23,
      critRate: 0.24,
      armorPen: 0.28,
    },
    description:
      '第十二卷二阶古地府秘戒（自动优先入 ring2/ring5/ring6，严禁覆盖历史关键戒）。【D-D 联动预留】古地府与核心深层环境乘区 0.92 与机制减伤 -0.05。',
    sourceHint: '第十二卷炼器 Lv.97（需 P6 权能 + 古地府归流实证｜沉魂砂 + 葬土玄铁 + 沉星地脉金）',
    sellPrice: 84000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t2_samsara_purify_belt: {
    id: 'eq_v12_t2_samsara_purify_belt',
    name: 'V12-T2·净世束心带',
    category: 'equipment',
    slot: 'belt',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 2,
    baseStats: {
      atk: 1.1e22,
      def: 1.35e23,
      maxHp: 1.35e24,
      dmgReduction: 0.28,
      maxQi: 9.0e23,
    },
    description:
      '第十二卷二阶净蚀束心腰带（副攻 ≤17% 同阶武器）。【D-D 联动预留】危险 V12 地图统一环境乘区 0.90（先乘后封底 >=0.55）及在线净蚀丹额外稳固气血。',
    sourceHint: '第十二卷炼器 Lv.96（需 P4 权能｜驱雾灵木 + 镇魂清心草）',
    sellPrice: 74000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t3_primal_shatter_gauntlets: {
    id: 'eq_v12_t3_primal_shatter_gauntlets',
    name: 'V12-T3·震源裂岳腕',
    category: 'equipment',
    slot: 'gloves',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    baseStats: {
      atk: 9.8e22,
      def: 5.2e23,
      maxHp: 4.8e24,
      critRate: 0.32,
      armorPen: 0.36,
      attackSpeed: 0.26,
    },
    description:
      '第十二卷三阶裂岳重腕（副攻 9.8e22 严格 ≤ 同阶武器 25%）。【D-D 联动预留】穿戴且战斗槽激活时，对多阶段首领护盾态提供 offenseMult +0.06。',
    sourceHint: '第十二卷炼器 Lv.99（需 P7 权能｜万帝黑金 + 十凶扭曲道骨）',
    sellPrice: 260000000,
    stackable: false,
    modId: MOD_ID,
  },
  eq_v12_t3_celestial_origin_pendant: {
    id: 'eq_v12_t3_celestial_origin_pendant',
    name: 'V12-T3·源初共鸣珏',
    category: 'equipment',
    slot: 'necklace',
    rarity: 'primordial',
    reqRealmIndex: 29,
    v12GearResonanceTier: 3,
    baseStats: {
      atk: 9.2e22,
      def: 4.8e23,
      maxHp: 6.2e24,
      maxQi: 4.5e24,
      critRate: 0.3,
      comboRate: 0.2,
    },
    description:
      '第十二卷三阶源初共鸣圣珏（副攻 ≤22% 同阶武器）。【D-D 联动预留】三槽全解锁且已装配至少两枚合法印刻时，η_mech.defenseTakenMult -0.04（不改 M_sys 与祭坛窗口）。',
    sourceHint: '第十二卷炼器 Lv.99（需 P8 权能｜万帝黑金 + 沉星地脉金）',
    sellPrice: 290000000,
    stackable: false,
    modId: MOD_ID,
  },
};

// =========================================================================
// 5. Volume 12 Gathering & Crafting / Array Recipes
// =========================================================================

export const VOLUME12_GATHERING_ACTIONS: GatheringAction[] = [
  {
    id: 'gather_v12_soul_sand',
    skillId: 'fishing',
    name: '黑水捞魂（魂河）',
    reqMapId: 'xii_m01_wan_hun_ferry',
    reqLevel: 90,
    durationSec: 6.0,
    xpGain: 4500,
    masteryXpGain: 150,
    outputItemId: 'mat_v12_soul_sand',
    outputQty: [1, 2],
    rareDrop: { itemId: 'mat_v12_primordial_l1_fragment', chance: 0.18 },
    description: '于魂河渡口打捞沉魂砂与低浓度污染碎片。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v12_burial_iron',
    skillId: 'mining',
    name: '采掘葬土玄铁',
    reqMapId: 'xii_m04_emperor_burial_waste',
    reqLevel: 92,
    durationSec: 6.2,
    xpGain: 4800,
    masteryXpGain: 160,
    outputItemId: 'mat_v12_burial_iron',
    outputQty: [1, 2],
    rareDrop: { itemId: 'mat_v12_primordial_l1_fragment', chance: 0.2 },
    description: '自天帝葬坑采集历代帝甲熔铸遗留的葬土玄铁。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v12_star_vein_gold',
    skillId: 'mining',
    name: '开采沉星地脉金',
    reqMapId: 'xii_m07_east_pole_sunken_star',
    reqLevel: 95,
    durationSec: 6.5,
    xpGain: 5000,
    masteryXpGain: 170,
    outputItemId: 'mat_v12_star_vein_gold',
    outputQty: [1, 2],
    rareDrop: { itemId: 'mat_v12_primordial_l1_fragment', chance: 0.22 },
    description: '于四极浮土剥取稳固阵法的沉星地脉金。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v12_grey_fog_wood',
    skillId: 'woodcutting',
    name: '采伐驱雾灵木',
    reqMapId: 'xii_m10_grey_fog_border',
    reqLevel: 98,
    durationSec: 6.8,
    xpGain: 5200,
    masteryXpGain: 180,
    outputItemId: 'mat_v12_grey_fog_wood',
    outputQty: [1, 2],
    description: '在灰雾边境采集高抗蚀性的驱雾灵木。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v12_spirit_herb',
    skillId: 'herbalism',
    name: '采撷镇魂清心草',
    reqMapId: 'xii_m12_era_samsara_sea',
    reqLevel: 100,
    durationSec: 7.0,
    xpGain: 5400,
    masteryXpGain: 190,
    outputItemId: 'herb_v12_soul_calming_grass',
    outputQty: [1, 2],
    description: '采集炼制清源稳神丹的主药镇魂清心草。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v12_demon_core_hunt',
    skillId: 'hunting',
    name: '狩猎堕化凶兽收集道骨',
    reqMapId: 'xii_m14_ominous_infection_plain',
    reqLevel: 105,
    durationSec: 7.2,
    xpGain: 5600,
    masteryXpGain: 200,
    outputItemId: 'mat_v12_fiend_bone_shard',
    outputQty: [1, 2],
    description: '于不祥侵染原猎取凶兽诡核与十凶残骨。',
    modId: MOD_ID,
  },
  {
    id: 'gather_v12_core_black_gold',
    skillId: 'mining',
    name: '提炼万帝黑金',
    reqMapId: 'xii_m18_myriad_emperor_bastion',
    reqLevel: 112,
    durationSec: 7.5,
    xpGain: 6000,
    masteryXpGain: 220,
    outputItemId: 'mat_v12_core_black_gold',
    outputQty: [1, 2],
    description: '于万帝镇守城矿脉采炼核心终局帝材。',
    modId: MOD_ID,
  },
];

export const VOLUME12_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_v12_clear_origin_elixir',
    skillId: 'pillRefining',
    categoryLabel: '第十二卷 · 净蚀丹道',
    name: '炼制清源稳神丹',
    description: '以镇魂清心草与沉魂砂合炼净蚀丹药，清除 40 点不祥侵蚀。',
    reqLevel: 90,
    durationSec: 5.0,
    xpGain: 3200,
    masteryXpGain: 120,
    ingredients: [
      { itemId: 'herb_v12_soul_calming_grass', count: 2 },
      { itemId: 'mat_v12_soul_sand', count: 2 },
    ],
    outputItemId: 'pill_v12_clear_origin_elixir',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P0',
  },
  {
    id: 'craft_v12_pure_lotus_dew',
    skillId: 'pillRefining',
    categoryLabel: '第十二卷 · 净蚀丹道',
    name: '合炼净世莲心露',
    description: '以镇魂清心草与普通污染碎片催化提纯高阶净蚀圣露（降蚀 65 点）。',
    reqLevel: 95,
    durationSec: 6.0,
    xpGain: 4000,
    masteryXpGain: 150,
    ingredients: [
      { itemId: 'herb_v12_soul_calming_grass', count: 3 },
      { itemId: 'mat_v12_primordial_l1_fragment', count: 2 },
    ],
    outputItemId: 'pill_v12_pure_lotus_dew',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P2',
  },
  {
    id: 'craft_v12_h_mingxin_lotus_pill',
    skillId: 'pillRefining',
    categoryLabel: '第十二卷 · 净蚀丹道',
    name: '炼制幽冥定魂清露',
    description: '古地府支线独家秘方：以沉魂砂与镇魂清心草合炼既有【净世莲心露】（降蚀 65 点），完全省去 L1 污染碎片消耗。',
    reqLevel: 95,
    durationSec: 7.5,
    xpGain: 4200,
    masteryXpGain: 160,
    ingredients: [
      { itemId: 'mat_v12_soul_sand', count: 4 },
      { itemId: 'herb_v12_soul_calming_grass', count: 2 },
    ],
    outputItemId: 'pill_v12_pure_lotus_dew',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P5',
    requiredV12PlotFlags: ['flag_v12_netherworld_evidence_found'],
  },
  {
    id: 'craft_v12_t1_soul_river_blade',
    skillId: 'artifactForging',
    categoryLabel: '第十二卷 · 破源炼器',
    name: '锻造 V12-T1·镇魂渡渊剑',
    description: '炼制第十二卷一阶神兵，接轨外围半步祭道战斗强度。',
    reqLevel: 95,
    durationSec: 8.0,
    xpGain: 5000,
    masteryXpGain: 200,
    ingredients: [
      { itemId: 'mat_v12_soul_sand', count: 6 },
      { itemId: 'mat_v12_burial_iron', count: 6 },
      { itemId: 'mat_v12_star_vein_gold', count: 6 },
    ],
    outputItemId: 'eq_v12_t1_soul_river_blade',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P1',
  },
  {
    id: 'craft_v12_t2_ten_fiends_halberd',
    skillId: 'artifactForging',
    categoryLabel: '第十二卷 · 破源炼器',
    name: '锻造 V12-T2·十凶破劫戟',
    description: '融合十凶扭曲道骨与驱雾灵木，炼成缓冲地带二阶战戟。',
    reqLevel: 97,
    durationSec: 9.0,
    xpGain: 6200,
    masteryXpGain: 240,
    ingredients: [
      { itemId: 'mat_v12_fiend_bone_shard', count: 8 },
      { itemId: 'mat_v12_grey_fog_wood', count: 6 },
    ],
    outputItemId: 'eq_v12_t2_ten_fiends_halberd',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P3',
  },
  {
    id: 'craft_v12_t3_jidao_origin_sword',
    skillId: 'artifactForging',
    categoryLabel: '第十二卷 · 破源炼器',
    name: '锻造 V12-T3·断源祭道剑',
    description: '融汇万帝黑金与十凶残骨锻成三阶断源终局剑胚。',
    reqLevel: 99,
    durationSec: 10.0,
    xpGain: 7800,
    masteryXpGain: 300,
    ingredients: [
      { itemId: 'mat_v12_core_black_gold', count: 10 },
      { itemId: 'mat_v12_fiend_bone_shard', count: 6 },
    ],
    outputItemId: 'eq_v12_t3_jidao_origin_sword',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P5',
  },
  {
    id: 'craft_v12_t3_void_step_greaves',
    skillId: 'artifactForging',
    categoryLabel: '第十二卷 · 破源炼器',
    name: '锻造 V12-T3·踏雾断界靴',
    description: '炼成具备平坦身法增速（+112）的三阶断界战靴。',
    reqLevel: 99,
    durationSec: 9.5,
    xpGain: 7200,
    masteryXpGain: 280,
    ingredients: [
      { itemId: 'mat_v12_core_black_gold', count: 8 },
      { itemId: 'mat_v12_grey_fog_wood', count: 6 },
    ],
    outputItemId: 'eq_v12_t3_void_step_greaves',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P5',
  },
];

/**
 * Batch4-D-C：五件关键装备打造配方（独立导出以保持历史 VOLUME12_RECIPES 6 项基线不变，并统一并入 CRAFTING_RECIPES）。
 * 严禁依赖 mat_v12_dao_trace_residue 作为必需材料；幽冥归流戒严格验证 P6 + 古地府归流双条件。
 */
export const VOLUME12_BATCH4_D_KEY_EQUIPMENT_RECIPES: CraftingRecipe[] = [
  {
    id: 'craft_v12_t2_samsara_purify_belt',
    skillId: 'artifactForging',
    categoryLabel: '第十二卷 · 破源炼器',
    name: '锻造 V12-T2·净世束心带',
    description: '以驱雾灵木与镇魂清心草编织二阶净蚀束心腰带。',
    reqLevel: 96,
    durationSec: 8.5,
    xpGain: 5600,
    masteryXpGain: 220,
    ingredients: [
      { itemId: 'mat_v12_grey_fog_wood', count: 6 },
      { itemId: 'herb_v12_soul_calming_grass', count: 6 },
    ],
    outputItemId: 'eq_v12_t2_samsara_purify_belt',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P4',
  },
  {
    id: 'craft_v12_t2_abyss_gaze_crown',
    skillId: 'artifactForging',
    categoryLabel: '第十二卷 · 破源炼器',
    name: '锻造 V12-T2·深渊洞微冠',
    description: '以万帝黑金与驱雾灵木锻铸二阶探索洞察道冠。',
    reqLevel: 97,
    durationSec: 9.0,
    xpGain: 6400,
    masteryXpGain: 250,
    ingredients: [
      { itemId: 'mat_v12_core_black_gold', count: 6 },
      { itemId: 'mat_v12_grey_fog_wood', count: 8 },
    ],
    outputItemId: 'eq_v12_t2_abyss_gaze_crown',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P5',
  },
  {
    id: 'craft_v12_t2_nether_account_ring',
    skillId: 'artifactForging',
    categoryLabel: '第十二卷 · 破源炼器',
    name: '锻造 V12-T2·幽冥归流戒',
    description: '熔炼沉魂砂、葬土玄铁与沉星地脉金，铸就古地府归流二阶秘戒。',
    reqLevel: 97,
    durationSec: 9.2,
    xpGain: 6600,
    masteryXpGain: 260,
    ingredients: [
      { itemId: 'mat_v12_soul_sand', count: 8 },
      { itemId: 'mat_v12_burial_iron', count: 6 },
      { itemId: 'mat_v12_star_vein_gold', count: 6 },
    ],
    outputItemId: 'eq_v12_t2_nether_account_ring',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P6',
    requiredV12PlotFlags: ['flag_v12_netherworld_returned_to_core'],
    requiredV12CoreReturnVerified: true,
  },
  {
    id: 'craft_v12_t3_primal_shatter_gauntlets',
    skillId: 'artifactForging',
    categoryLabel: '第十二卷 · 破源炼器',
    name: '锻造 V12-T3·震源裂岳腕',
    description: '融汇万帝黑金与十凶扭曲道骨铸成三阶破盾重腕。',
    reqLevel: 99,
    durationSec: 10.0,
    xpGain: 7800,
    masteryXpGain: 300,
    ingredients: [
      { itemId: 'mat_v12_core_black_gold', count: 9 },
      { itemId: 'mat_v12_fiend_bone_shard', count: 8 },
    ],
    outputItemId: 'eq_v12_t3_primal_shatter_gauntlets',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P7',
  },
  {
    id: 'craft_v12_t3_celestial_origin_pendant',
    skillId: 'artifactForging',
    categoryLabel: '第十二卷 · 破源炼器',
    name: '锻造 V12-T3·源初共鸣珏',
    description: '凝铸万帝黑金与沉星地脉金，炼成三阶共鸣圣珏。',
    reqLevel: 99,
    durationSec: 10.5,
    xpGain: 8200,
    masteryXpGain: 320,
    ingredients: [
      { itemId: 'mat_v12_core_black_gold', count: 10 },
      { itemId: 'mat_v12_star_vein_gold', count: 8 },
    ],
    outputItemId: 'eq_v12_t3_celestial_origin_pendant',
    outputQty: 1,
    modId: MOD_ID,
    requiredV12Authority: 'P8',
  },
];

// =========================================================================
// 6. Volume 12 Monsters, Region Bosses, Ten Fiends, Anlan, 10 Ancestors & Plateau Consciousness
//    All use approved Gemini specs and `isV12PlateauEntity: true`
// =========================================================================

export const VOLUME12_MONSTERS: Record<string, MonsterDefinition> = {
  // Normal & Elite ecology per chapter group (approved Gemini suggestions)
  v12_mob_soul_river_spirit: {
    id: 'v12_mob_soul_river_spirit',
    name: '渡口残魂兵',
    tier: 'normal',
    mapId: 'xii_m01_wan_hun_ferry',
    level: 301,
    hp: 4.5e23,
    atk: 8.5e22,
    def: 6.0e22,
    attackSpeed: 1.0,
    hitRate: 0.98,
    dodgeRate: 0.14,
    element: 'water',
    xpReward: 1e18,
    cultivationReward: 2e19,
    copperReward: [500000, 900000],
    spiritStoneChance: 0.8,
    drops: [{ itemId: 'mat_v12_soul_sand', chance: 0.6, minQty: 1, maxQty: 2 }],
    description: '迷失于魂河渡口的残魂守卫，攻击附带轻微灵魂滞涩。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_elite_soul_ferry_envoy: {
    id: 'v12_elite_soul_ferry_envoy',
    name: '诡异摆渡使',
    tier: 'elite',
    mapId: 'xii_m02_jiu_qu_soul_river',
    level: 304,
    hp: 1.5e24,
    atk: 1.4e23,
    def: 9.5e22,
    attackSpeed: 1.05,
    hitRate: 0.98,
    dodgeRate: 0.16,
    ignoreDefRate: 0.35,
    element: 'water',
    xpReward: 3e18,
    cultivationReward: 6e19,
    copperReward: [1200000, 2000000],
    spiritStoneChance: 0.95,
    drops: [
      { itemId: 'mat_v12_soul_sand', chance: 0.85, minQty: 2, maxQty: 3 },
      { itemId: 'mat_v12_primordial_l1_fragment', chance: 0.45, minQty: 1, maxQty: 1 },
    ],
    description: '驱动魂河九曲漩涡收割灵性的诡异使者。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_mob_tomb_corpse_puppet: {
    id: 'v12_mob_tomb_corpse_puppet',
    name: '葬土尸傀',
    tier: 'normal',
    mapId: 'xii_m04_emperor_burial_waste',
    level: 306,
    hp: 9.5e23,
    atk: 1.6e23,
    def: 1.1e23,
    attackSpeed: 0.95,
    hitRate: 0.98,
    dodgeRate: 0.12,
    element: 'earth',
    xpReward: 2e18,
    cultivationReward: 4e19,
    copperReward: [800000, 1400000],
    drops: [{ itemId: 'mat_v12_burial_iron', chance: 0.65, minQty: 1, maxQty: 2 }],
    description: '天帝葬坑中沾染黑雾的古老战躯尸傀，身披重甲。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_elite_tomb_corpse_king: {
    id: 'v12_elite_tomb_corpse_king',
    name: '尸道诡异仙王',
    tier: 'elite',
    mapId: 'xii_m05_myriad_emperor_mausoleum',
    level: 309,
    hp: 3.2e24,
    atk: 2.6e23,
    def: 1.7e23,
    attackSpeed: 1.05,
    hitRate: 0.99,
    dodgeRate: 0.15,
    ignoreDefRate: 0.38,
    element: 'earth',
    xpReward: 5e18,
    cultivationReward: 1e20,
    copperReward: [2000000, 3200000],
    drops: [
      { itemId: 'mat_v12_burial_iron', chance: 0.85, minQty: 2, maxQty: 3 },
      { itemId: 'mat_v12_primordial_l1_fragment', chance: 0.5, minQty: 1, maxQty: 2 },
    ],
    description: '自万帝陵幻梦中苏醒的异化仙王尸躯。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_mob_pole_vein_puppet: {
    id: 'v12_mob_pole_vein_puppet',
    name: '地脉诡傀',
    tier: 'normal',
    mapId: 'xii_m07_east_pole_sunken_star',
    level: 311,
    hp: 2.0e24,
    atk: 3.0e23,
    def: 2.0e23,
    attackSpeed: 1.0,
    hitRate: 0.99,
    dodgeRate: 0.16,
    element: 'metal',
    xpReward: 4e18,
    cultivationReward: 8e19,
    copperReward: [1400000, 2200000],
    drops: [{ itemId: 'mat_v12_star_vein_gold', chance: 0.65, minQty: 1, maxQty: 2 }],
    description: '依附四极地脉而生的诡异傀儡。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_elite_pole_ominous_dao: {
    id: 'v12_elite_pole_ominous_dao',
    name: '不祥道祖',
    tier: 'elite',
    mapId: 'xii_m08_four_poles_broken_plain',
    level: 314,
    hp: 6.8e24,
    atk: 4.8e23,
    def: 3.1e23,
    attackSpeed: 1.1,
    hitRate: 0.99,
    dodgeRate: 0.18,
    ignoreDefRate: 0.4,
    element: 'metal',
    xpReward: 9e18,
    cultivationReward: 2e20,
    copperReward: [3200000, 4800000],
    drops: [
      { itemId: 'mat_v12_star_vein_gold', chance: 0.85, minQty: 2, maxQty: 3 },
      { itemId: 'mat_v12_primordial_l1_fragment', chance: 0.55, minQty: 1, maxQty: 2 },
    ],
    description: '统御四极断界原的地脉诡异道祖，善使周期地脉护盾。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_mob_grey_fog_trooper: {
    id: 'v12_mob_grey_fog_trooper',
    name: '灰雾诡卒',
    tier: 'normal',
    mapId: 'xii_m10_grey_fog_border',
    level: 318,
    hp: 4.8e24,
    atk: 6.2e23,
    def: 4.0e23,
    attackSpeed: 1.08,
    hitRate: 0.99,
    dodgeRate: 0.18,
    element: 'metal',
    xpReward: 1.5e19,
    cultivationReward: 3e20,
    copperReward: [4000000, 6000000],
    drops: [{ itemId: 'mat_v12_grey_fog_wood', chance: 0.65, minQty: 1, maxQty: 2 }],
    description: '驻守灰雾边境的高原士卒，战败后常借淡灰雾气重组一次（限单份主掉落防刷漏洞）。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_elite_reviving_xianwang: {
    id: 'v12_elite_reviving_xianwang',
    name: '复生诡异仙王',
    tier: 'elite',
    mapId: 'xii_m11_eternal_sacrifice_war_plain',
    level: 322,
    hp: 2.8e25,
    atk: 1.8e24,
    def: 1.0e24,
    attackSpeed: 1.15,
    hitRate: 0.99,
    dodgeRate: 0.2,
    ignoreDefRate: 0.45,
    element: 'fire',
    xpReward: 3.5e19,
    cultivationReward: 7e20,
    copperReward: [6500000, 9500000],
    drops: [
      { itemId: 'mat_v12_primordial_l1_fragment', chance: 0.8, minQty: 2, maxQty: 3 },
      { itemId: 'eq_v12_t1_grey_mist_armor', chance: 0.08, minQty: 1, maxQty: 1 },
    ],
    description: '在万古祭战原借高原灰雾往复复生的诡异仙王。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_mob_corrupted_fiend_beast: {
    id: 'v12_mob_corrupted_fiend_beast',
    name: '侵染凶兽',
    tier: 'normal',
    mapId: 'xii_m14_ominous_infection_plain',
    level: 328,
    hp: 2.8e25,
    atk: 2.8e24,
    def: 1.8e24,
    attackSpeed: 1.15,
    hitRate: 0.99,
    dodgeRate: 0.22,
    element: 'fire',
    xpReward: 8e19,
    cultivationReward: 1.5e21,
    copperReward: [9000000, 14000000],
    drops: [{ itemId: 'mat_v12_fiend_bone_shard', chance: 0.7, minQty: 1, maxQty: 2 }],
    description: '缓冲地带原初浓郁区受侵染的凶猛遗种。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_mob_core_legion_xianwang: {
    id: 'v12_mob_core_legion_xianwang',
    name: '军团诡异仙王',
    tier: 'normal',
    mapId: 'xii_m18_myriad_emperor_bastion',
    level: 338,
    hp: 2.5e26,
    atk: 2.2e25,
    def: 1.3e25,
    attackSpeed: 1.25,
    hitRate: 0.99,
    dodgeRate: 0.25,
    element: 'metal',
    xpReward: 4e20,
    cultivationReward: 8e21,
    copperReward: [20000000, 30000000],
    drops: [{ itemId: 'mat_v12_core_black_gold', chance: 0.75, minQty: 1, maxQty: 2 }],
    description: '受高原意识光环增幅的核心外城军团王族。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_mob_altar_zealot_emperor: {
    id: 'v12_mob_altar_zealot_emperor',
    name: '祭坛狂信诡帝',
    tier: 'normal',
    mapId: 'xii_m22_myriad_ancestor_altar_periphery',
    level: 345,
    hp: 2.5e27,
    atk: 2.0e26,
    def: 1.2e26,
    attackSpeed: 1.35,
    hitRate: 0.99,
    dodgeRate: 0.28,
    element: 'fire',
    xpReward: 2e21,
    cultivationReward: 4e22,
    copperReward: [0, 0],
    drops: [{ itemId: 'mat_v12_primordial_l2_sample', chance: 0.4, minQty: 1, maxQty: 1 }],
    description: '守护万祖祭坛外围阵列的狂信诡异仙帝。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_mob_netherworld_trooper: {
    id: 'v12_mob_netherworld_trooper',
    name: '幽冥诡卒',
    tier: 'normal',
    mapId: 'xii_h01_netherworld_ancient_gate',
    level: 308,
    hp: 1.1e24,
    atk: 1.8e23,
    def: 1.2e23,
    attackSpeed: 1.02,
    hitRate: 0.98,
    dodgeRate: 0.16,
    element: 'water',
    xpReward: 2.5e18,
    cultivationReward: 5e19,
    copperReward: [1000000, 1800000],
    drops: [{ itemId: 'mat_v12_soul_sand', chance: 0.65, minQty: 1, maxQty: 2 }],
    description: '把守幽冥古门的古地府哨兵。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },

  // Region Bosses (Channels 1-3, Netherworld, Periphery)
  v12_boss_soul_river_emperor: {
    id: 'v12_boss_soul_river_emperor',
    name: '魂河守御仙帝',
    title: '第一篇·魂河守关仙帝（仙帝初期）',
    v12MechanismTag: 'v12_mech_soul_river_convergence',
    phases: soulRiverPhases,
    tier: 'boss',
    mapId: 'xii_m03_counterflow_abyss',
    level: 315,
    hp: 6.0e24,
    atk: 2.5e23,
    def: 1.5e23,
    attackSpeed: 1.15,
    hitRate: 0.99,
    dodgeRate: 0.22,
    ignoreDefRate: 0.5,
    ignoreDodgeRate: 0.45,
    critDmgReduction: 0.55,
    respawnSec: 1800,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝初期',
    element: 'water',
    xpReward: 5e19,
    cultivationReward: 1e21,
    copperReward: [12000000, 20000000],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v12_primordial_l1_fragment', chance: 1.0, minQty: 2, maxQty: 4 },
      { itemId: 'pill_v12_clear_origin_elixir', chance: 0.75, minQty: 1, maxQty: 2 },
    ],
    onDefeatPlotFlags: ['flag_v12_ch1_boss_defeated'],
    description: '镇守魂河逆流古阵渊的诡异仙帝，驱使轮回黑潮阻断来者。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_tomb_coffin_emperor: {
    id: 'v12_boss_tomb_coffin_emperor',
    name: '葬坑守棺仙帝',
    title: '第二篇·天帝葬坑守关仙帝（仙帝中期）',
    v12MechanismTag: 'v12_mech_tomb_coffin_revival',
    phases: tombCryptPhases,
    tier: 'boss',
    mapId: 'xii_m06_black_coffin_sacrifice_cavern',
    level: 320,
    hp: 1.3e25,
    atk: 4.4e23,
    def: 2.6e23,
    attackSpeed: 1.18,
    hitRate: 0.99,
    dodgeRate: 0.22,
    ignoreDefRate: 0.52,
    ignoreDodgeRate: 0.48,
    critDmgReduction: 0.56,
    respawnSec: 1800,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝中期',
    element: 'earth',
    xpReward: 8e19,
    cultivationReward: 1.6e21,
    copperReward: [18000000, 28000000],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v12_burial_iron', chance: 1.0, minQty: 4, maxQty: 6 },
      { itemId: 'pill_v12_clear_origin_elixir', chance: 0.85, minQty: 1, maxQty: 2 },
    ],
    onDefeatPlotFlags: ['flag_v12_ch2_boss_defeated'],
    description: '镇守黑棺献祭窟的葬坑守棺仙帝，擅借万帝陵棺椁重重布防。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_four_poles_emperor: {
    id: 'v12_boss_four_poles_emperor',
    name: '四极镇狱仙帝',
    title: '第三篇·四极浮土守关仙帝（仙帝后期）',
    v12MechanismTag: 'v12_mech_four_poles_suppression',
    phases: fourPolesPhases,
    tier: 'boss',
    mapId: 'xii_m09_prison_pillar_abyss',
    level: 325,
    hp: 2.8e25,
    atk: 7.8e23,
    def: 4.5e23,
    attackSpeed: 1.22,
    hitRate: 0.99,
    dodgeRate: 0.24,
    ignoreDefRate: 0.54,
    ignoreDodgeRate: 0.5,
    critDmgReduction: 0.57,
    respawnSec: 1800,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝后期',
    element: 'metal',
    xpReward: 1.5e20,
    cultivationReward: 3e21,
    copperReward: [25000000, 40000000],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v12_star_vein_gold', chance: 1.0, minQty: 4, maxQty: 7 },
      { itemId: 'eq_v12_t1_soul_river_blade', chance: 0.3, minQty: 1, maxQty: 1 },
    ],
    onDefeatPlotFlags: ['flag_v12_ch3_boss_defeated'],
    description: '守御四极天柱与空间封锁的诡异仙帝，三主通道最后一关。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_netherworld_sovereign: {
    id: 'v12_boss_netherworld_sovereign',
    name: '古地府·轮回镇魂帝',
    title: '古地府隐藏线终极首领（独立副线）',
    tier: 'boss',
    mapId: 'xii_h04_samsara_source_chamber',
    level: 332,
    hp: 2.4e26,
    atk: 6.5e24,
    def: 3.8e24,
    attackSpeed: 1.28,
    hitRate: 0.99,
    dodgeRate: 0.26,
    ignoreDefRate: 0.56,
    ignoreDodgeRate: 0.52,
    critDmgReduction: 0.58,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '诡异仙帝 · 独立副线',
    element: 'water',
    xpReward: 5e20,
    cultivationReward: 1e22,
    copperReward: [40000000, 60000000],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v12_primordial_l1_fragment', chance: 1.0, minQty: 2, maxQty: 3 },
      { itemId: 'pill_v12_pure_lotus_dew', chance: 0.9, minQty: 1, maxQty: 2 },
    ],
    onDefeatPlotFlags: ['flag_v12_netherworld_boss_defeated'],
    description: '守卫轮回源室秘密档案的古地府镇魂诡帝。击败后呈露始祖复活历史铁证。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_periphery_war_emperor: {
    id: 'v12_boss_periphery_war_emperor',
    name: '万古祭战诡异仙帝',
    title: '第四篇·外围统帅仙帝',
    tier: 'boss',
    mapId: 'xii_m12_era_samsara_sea',
    level: 330,
    hp: 1.4e26,
    atk: 3.4e24,
    def: 1.9e24,
    attackSpeed: 1.25,
    hitRate: 0.99,
    dodgeRate: 0.25,
    ignoreDefRate: 0.55,
    ignoreDodgeRate: 0.5,
    critDmgReduction: 0.58,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '高原外围仙帝',
    element: 'fire',
    xpReward: 3.5e20,
    cultivationReward: 7e21,
    copperReward: [32000000, 50000000],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v12_grey_fog_wood', chance: 1.0, minQty: 4, maxQty: 8 },
      { itemId: 'eq_v12_t1_grey_mist_armor', chance: 0.25, minQty: 1, maxQty: 1 },
    ],
    onDefeatPlotFlags: ['flag_v12_ch4_war_emperor_defeated'],
    description: '镇压纪元轮回海的历代大祭先行军诡异统帅。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_remnant_shadow: {
    id: 'v12_boss_ancestor_remnant_shadow',
    name: '始祖残力道影',
    title: '第四篇·荒帝遗址道影（始祖残力凝形）',
    tier: 'boss',
    mapId: 'xii_m13_huang_solitary_battle_ruins',
    level: 337,
    hp: 2.1e26,
    atk: 7.4e24,
    def: 4.4e24,
    attackSpeed: 1.25,
    hitRate: 0.99,
    dodgeRate: 0.26,
    ignoreDefRate: 0.56,
    ignoreDodgeRate: 0.52,
    critDmgReduction: 0.58,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    v12BossCategory: null,
    bossRealmLabel: '高原外围 · 始祖残力道影',
    element: 'earth',
    xpReward: 4.5e20,
    cultivationReward: 9e21,
    copperReward: [38000000, 58000000],
    spiritStoneChance: 1.0,
    drops: [
      { itemId: 'mat_v12_grey_fog_wood', chance: 1.0, minQty: 5, maxQty: 9 },
      { itemId: 'mat_v12_primordial_l1_fragment', chance: 1.0, minQty: 2, maxQty: 4 },
      { itemId: 'pill_v12_clear_origin_elixir', chance: 0.75, minQty: 1, maxQty: 1 },
    ],
    onDefeatPlotFlags: [],
    v12MechanismTag: '外围有限复生 · 始祖残力重凝（第4类：1次复生/35%HP/1.5s重凝）',
    pendingMechanicStage: 'IMPL-B',
    excludeFromRandomMapPool: true,
    description: '荒帝独战遗址中由始祖残余力量凝聚而成的道影，并非十大始祖本体，战败后可依灰雾短暂重凝一次。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },

  // Corrupted Ten Fiends (10 distinct corrupted Dao entities distributed across XII-14, XII-15, XII-16)
  v12_boss_fiend_nine_nether: {
    id: 'v12_boss_fiend_nine_nether',
    name: '诡异·九幽獓',
    title: '堕化十凶 #01 · 血煞狂躁（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m14_ominous_infection_plain',
    level: 335,
    hp: 3.0e26,
    atk: 6.2e24,
    def: 3.5e24,
    attackSpeed: 1.32,
    hitRate: 0.99,
    dodgeRate: 0.28,
    ignoreDefRate: 0.57,
    ignoreDodgeRate: 0.54,
    critDmgReduction: 0.59,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '血煞狂躁：有效攻击叠层（+3%×10），满10层触发6s杀域压制输出25%',
    element: 'fire',
    xpReward: 8e20,
    cultivationReward: 1.5e22,
    copperReward: [45000000, 70000000],
    drops: [{ itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 4, maxQty: 6 }],
    description: '九首尽染黑血的堕化九幽獓，狂躁杀戮之意随时间层层暴涨。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_fiend_god_stone: {
    id: 'v12_boss_fiend_god_stone',
    name: '诡异·打神石',
    title: '堕化十凶 #02 · 陨石镇压（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m14_ominous_infection_plain',
    level: 336,
    hp: 3.3e26,
    atk: 6.5e24,
    def: 4.1e24,
    attackSpeed: 1.15,
    hitRate: 0.99,
    dodgeRate: 0.2,
    ignoreDefRate: 0.57,
    ignoreDodgeRate: 0.52,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '万法镇封：8s/12s防御压制20%（5s）；50%锁血25%护盾及额外减伤15%',
    element: 'earth',
    xpReward: 9e20,
    cultivationReward: 1.7e22,
    copperReward: [48000000, 75000000],
    drops: [{ itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 4, maxQty: 7 }],
    description: '灵智沉沦于黑暗的顽石，召落携带着原初不祥的星陨。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_fiend_horned_ant: {
    id: 'v12_boss_fiend_horned_ant',
    name: '诡异·天角蚁',
    title: '堕化十凶 #03 · 极力崩星（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m15_ten_fiends_corruption_domain',
    level: 338,
    hp: 3.6e26,
    atk: 7.0e24,
    def: 4.0e24,
    attackSpeed: 1.25,
    hitRate: 0.99,
    dodgeRate: 0.25,
    ignoreDefRate: 0.58,
    ignoreDodgeRate: 0.54,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '极力崩星：有效攻击叠层（+6%×5），满层下一击1.35×重击；30%血以下1.5×叠层',
    element: 'earth',
    xpReward: 1e21,
    cultivationReward: 2e22,
    copperReward: [50000000, 80000000],
    drops: [{ itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 5, maxQty: 8 }],
    description: '极境巨力法则遭原初扭曲的堕化天角蚁，一拳足可轰裂星河。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_fiend_kunpeng: {
    id: 'v12_boss_fiend_kunpeng',
    name: '诡异·鲲鹏',
    title: '堕化十凶 #04 · 阴阳暗暴（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m15_ten_fiends_corruption_domain',
    level: 339,
    hp: 4.2e26,
    atk: 8.0e24,
    def: 4.6e24,
    attackSpeed: 1.38,
    hitRate: 0.99,
    dodgeRate: 0.34,
    ignoreDefRate: 0.58,
    ignoreDodgeRate: 0.56,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '阴阳暗暴：8s太阴（减伤30%）/ 8s太阳（攻击+30%、攻速+15%）互斥轮转',
    element: 'water',
    xpReward: 1.1e21,
    cultivationReward: 2.2e22,
    copperReward: [55000000, 85000000],
    drops: [{ itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 5, maxQty: 8 }],
    description: '阴阳混沌宝术堕化为暗金风暴的诡异鲲鹏，穿梭灰雾虚空。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_fiend_true_dragon: {
    id: 'v12_boss_fiend_true_dragon',
    name: '诡异·真龙',
    title: '堕化十凶 #05 · 腐朽龙威（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m15_ten_fiends_corruption_domain',
    level: 340,
    hp: 4.8e26,
    atk: 9.0e24,
    def: 5.2e24,
    attackSpeed: 1.3,
    hitRate: 0.99,
    dodgeRate: 0.28,
    ignoreDefRate: 0.59,
    ignoreDodgeRate: 0.56,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '腐朽龙威：12s/6s龙威压制输出25%；60%护盾20%；25%狂暴（攻击×1.25、攻速×1.15）',
    element: 'fire',
    xpReward: 1.3e21,
    cultivationReward: 2.5e22,
    copperReward: [60000000, 90000000],
    drops: [{ itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 6, maxQty: 9 }],
    description: '黑鳞流淌漆黑龙血的堕化真龙，真龙大道被原初彻底污浊。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_fiend_heavenly_phoenix: {
    id: 'v12_boss_fiend_heavenly_phoenix',
    name: '诡异·天凤',
    title: '堕化十凶 #06 · 不祥涅槃（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m15_ten_fiends_corruption_domain',
    level: 341,
    hp: 5.4e26,
    atk: 9.8e24,
    def: 5.6e24,
    attackSpeed: 1.34,
    hitRate: 0.99,
    dodgeRate: 0.3,
    ignoreDefRate: 0.59,
    ignoreDodgeRate: 0.56,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '不祥涅槃：35%锁血20%护盾（攻击/攻速×1.2）；破盾瞬间单次恢复20%最大HP',
    element: 'fire',
    xpReward: 1.5e21,
    cultivationReward: 2.8e22,
    copperReward: [65000000, 95000000],
    drops: [
      { itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 6, maxQty: 10 },
      { itemId: 'eq_v12_t2_fiends_guard_cloak', chance: 0.25, minQty: 1, maxQty: 1 },
    ],
    phases: [
      { phaseIndex: 1, name: '黑羽焚宙', hpThresholdPct: 1.0, atkMult: 1.0, defMult: 1.0 },
      {
        phaseIndex: 2,
        name: '不祥涅槃·黑炎重生',
        hpThresholdPct: 0.35,
        lockHpAtThreshold: true,
        atkMult: 1.2,
        attackSpeedMult: 1.2,
        shieldHpRatio: 0.2,
        onEnterNarrative: '黑炎卷天而起，堕化天凤借不祥灰雾完成畸变涅槃！',
      },
    ],
    description: '将不死涅槃真凰法扭曲为黑炎重生的诡异·天凤。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_fiend_qilin: {
    id: 'v12_boss_fiend_qilin',
    name: '诡异·麒麟',
    title: '堕化十凶 #07 · 祥瑞反转（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m16_jidao_severed_mountain',
    level: 342,
    hp: 6.2e26,
    atk: 1.12e25,
    def: 6.4e24,
    attackSpeed: 1.3,
    hitRate: 0.99,
    dodgeRate: 0.28,
    ignoreDefRate: 0.59,
    ignoreDodgeRate: 0.57,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '祥瑞反转：每10s回血2.5%；40%锁血停回血并立即转入10s/6s压制输出20%',
    element: 'wood',
    xpReward: 1.8e21,
    cultivationReward: 3.2e22,
    copperReward: [70000000, 100000000],
    drops: [{ itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 7, maxQty: 10 }],
    description: '祥瑞大道反转凋零万物的堕化麒麟。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_fiend_thunder_emperor: {
    id: 'v12_boss_fiend_thunder_emperor',
    name: '诡异·雷帝',
    title: '堕化十凶 #08 · 寂灭黑雷（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m16_jidao_severed_mountain',
    level: 343,
    hp: 6.8e26,
    atk: 1.22e25,
    def: 6.9e24,
    attackSpeed: 1.4,
    hitRate: 0.99,
    dodgeRate: 0.3,
    ignoreDefRate: 0.6,
    ignoreDodgeRate: 0.58,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '寂灭黑雷：一阶段无雷劫；55%锁血即刻爆发4s并进入4s蓄/4s爆循环（攻+40%、降防15%）',
    element: 'fire',
    xpReward: 2e21,
    cultivationReward: 3.6e22,
    copperReward: [75000000, 110000000],
    drops: [{ itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 7, maxQty: 10 }],
    description: '紫霄雷道化作死寂黑雷的堕化雷帝。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_fiend_gu: {
    id: 'v12_boss_fiend_gu',
    name: '诡异·蛄',
    title: '堕化十凶 #09 · 错乱光阴（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m16_jidao_severed_mountain',
    level: 344,
    hp: 7.4e26,
    atk: 1.28e25,
    def: 7.3e24,
    attackSpeed: 1.38,
    hitRate: 0.99,
    dodgeRate: 0.34,
    ignoreDefRate: 0.6,
    ignoreDodgeRate: 0.58,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '错乱光阴：60%与25%阈值各触发一次生命回溯（每次上限15%最大HP，禁致死跳过）',
    element: 'water',
    xpReward: 2.2e21,
    cultivationReward: 4e22,
    copperReward: [80000000, 120000000],
    drops: [{ itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 8, maxQty: 12 }],
    description: '时空光阴大道沦入错乱黑潮的诡异·蛄。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_fiend_nine_leaf_grass: {
    id: 'v12_boss_fiend_nine_leaf_grass',
    name: '诡异·九叶剑草',
    title: '堕化十凶 #10 · 斩道邪剑（仙帝巅峰 / 半步祭道）',
    tier: 'boss',
    mapId: 'xii_m16_jidao_severed_mountain',
    level: 345,
    hp: 8.0e26,
    atk: 1.35e25,
    def: 7.8e24,
    attackSpeed: 1.45,
    hitRate: 0.99,
    dodgeRate: 0.32,
    ignoreDefRate: 0.6,
    ignoreDodgeRate: 0.6,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰 / 半步祭道',
    v12MechanismTag: '斩道邪剑：9层剑意下一击1.5×斩道附20%压制4s；30%锁血攻击×1.15、叠层×1.5',
    element: 'metal',
    xpReward: 2.5e21,
    cultivationReward: 4.5e22,
    copperReward: [85000000, 130000000],
    drops: [
      { itemId: 'mat_v12_fiend_bone_shard', chance: 1.0, minQty: 8, maxQty: 12 },
      { itemId: 'eq_v12_t2_ten_fiends_halberd', chance: 0.3, minQty: 1, maxQty: 1 },
    ],
    description: '九叶化作九柄绝世邪剑、斩因断果的堕化九叶剑草，位列十凶压轴。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },

  // Anlan Independent 2-Phase Special Boss + Altar Protector
  v12_boss_anlan_xiandi: {
    id: 'v12_boss_anlan_xiandi',
    name: '仙帝·安澜',
    title: '独立特殊首领一阶段 · 异域帝道（仙帝巅峰）',
    tier: 'boss',
    mapId: 'xii_m16_jidao_severed_mountain',
    level: 346,
    hp: 9.5e26,
    atk: 1.45e25,
    def: 8.2e24,
    attackSpeed: 1.38,
    hitRate: 0.99,
    dodgeRate: 0.32,
    ignoreDefRate: 0.6,
    ignoreDodgeRate: 0.6,
    critDmgReduction: 0.6,
    respawnSec: 2400,
    bossCategory: 'xiandi',
    bossRealmLabel: '仙帝巅峰（独立一阶段）',
    v12MechanismTag: '不朽盾守（35%减伤）→ 50%锁血赤锋矛（攻击×1.25；P09准备→×1.20）',
    element: 'metal',
    xpReward: 3e21,
    cultivationReward: 6e22,
    copperReward: [100000000, 150000000],
    drops: [{ itemId: 'mat_v12_primordial_l2_sample', chance: 1.0, minQty: 1, maxQty: 2 }],
    onDefeatPlotFlags: ['flag_v12_anlan_p1_defeated', 'flag_v12_anlan_entered_mist'],
    phases: [
      { phaseIndex: 1, name: '不朽盾守态势', hpThresholdPct: 1.0, dmgReductionBonus: 0.35 },
      {
        phaseIndex: 2,
        name: '赤锋矛绝伐',
        hpThresholdPct: 0.5,
        lockHpAtThreshold: true,
        atkMult: 1.25,
        onEnterNarrative: '“赤锋矛，不朽盾，斩尽仙王灭九天！”安澜切换矛伐强攻！',
      },
    ],
    description: '保留昔年绝世风采的异域仙帝·安澜。一旦落败，将不甘投身高原灰雾。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_anlan_jidao: {
    id: 'v12_boss_anlan_jidao',
    name: '祭道·安澜',
    title: '独立特殊首领二阶段 · 原初转化（祭道初期）',
    tier: 'boss',
    mapId: 'xii_m16_jidao_severed_mountain',
    level: 348,
    hp: 2.1e27,
    atk: 2.85e25,
    def: 1.6e25,
    attackSpeed: 1.45,
    hitRate: 0.99,
    dodgeRate: 0.35,
    ignoreDefRate: 0.62,
    ignoreDodgeRate: 0.62,
    critDmgReduction: 0.62,
    respawnSec: 2400,
    prereqBossId: 'v12_boss_anlan_xiandi',
    requiredPlotFlags: ['flag_v12_anlan_p1_defeated'],
    requiredPlotFlagLabels: {
      flag_v12_anlan_p1_defeated: '需先击败一阶段【仙帝·安澜】触发其投身高原灰雾',
    },
    bossCategory: 'jidao',
    bossRealmLabel: '祭道初期（原初转化）',
    v12MechanismTag: '原初再生盾（8%HP/8s/限2次）+ 裂界矛印记（有效攻击+6%×5，乘算阶段倍率）',
    element: 'fire',
    xpReward: 6e21,
    cultivationReward: 1.2e23,
    copperReward: [150000000, 220000000],
    drops: [{ itemId: 'mat_v12_primordial_l2_sample', chance: 1.0, minQty: 2, maxQty: 4 }],
    onDefeatPlotFlags: ['flag_v12_jidao_anlan_defeated', 'flag_v12_anlan_dark_mark'],
    phases: [
      {
        phaseIndex: 1,
        name: '原初不朽再生盾',
        hpThresholdPct: 1.0,
        shieldHpRatio: 0.15,
        onEnterNarrative: '灰雾灌入安澜神魂，原初不朽盾吸纳骨灰雾气成型！',
      },
      {
        phaseIndex: 2,
        name: '原初裂界矛·祭道之威',
        hpThresholdPct: 0.55,
        lockHpAtThreshold: true,
        atkMult: 1.3,
        onEnterNarrative: '祭道·安澜引爆黑暗印记：“高原不灭，我便不灭！”',
      },
    ],
    description: '自愿献祭承接原初物质后蜕变的祭道·安澜；战败化作黑暗印记，于最终祭坛护法再战。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_anlan_altar_protector: {
    id: 'v12_boss_anlan_altar_protector',
    name: '祭道·安澜（祭坛护法）',
    title: '第七篇·万祖祭坛护法再战',
    tier: 'boss',
    mapId: 'xii_m22_myriad_ancestor_altar_periphery',
    level: 350,
    hp: 3.6e+29,
    atk: 3.7e27,
    def: 1.6e+28,
    attackSpeed: 1.55,
    hitRate: 0.99,
    dodgeRate: 0.36,
    ignoreDefRate: 0.64,
    ignoreDodgeRate: 0.64,
    critDmgReduction: 0.65,
    respawnSec: 2400,
    bossCategory: 'jidao',
    bossRealmLabel: '祭道境·祭坛护法',
    v12MechanismTag: '于黑暗祭坛外围再临围攻，须至终局破源方真正消逝',
    element: 'fire',
    xpReward: 7e21,
    cultivationReward: 1.4e23,
    copperReward: [0, 0],
    drops: [{ itemId: 'mat_v12_primordial_l2_sample', chance: 1.0, minQty: 3, maxQty: 5 }],
    onDefeatPlotFlags: ['flag_v12_altar_anlan_cleared'],
    description: '借黑暗印记于十二章万祖祭坛外围复苏的祭坛护法。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },

  // Chapter 6 Core Garrison Boss
  v12_boss_core_palace_emperor: {
    id: 'v12_boss_core_palace_emperor',
    name: '始祖亲随镇殿仙帝',
    title: '第六篇·十殿亲随仙帝统帅',
    tier: 'boss',
    mapId: 'xii_m19_dark_stone_palaces',
    level: 352,
    hp: 8.0e27,
    atk: 9.5e25,
    def: 5.2e25,
    attackSpeed: 1.45,
    hitRate: 0.99,
    dodgeRate: 0.35,
    ignoreDefRate: 0.64,
    ignoreDodgeRate: 0.62,
    critDmgReduction: 0.62,
    respawnSec: 3600,
    bossCategory: 'xiandi',
    bossRealmLabel: '始祖亲随仙帝',
    v12MechanismTag: '承载始祖局部道则护卫石殿，未破意识干预前获 20% 增幅',
    element: 'metal',
    xpReward: 1.2e22,
    cultivationReward: 2.5e23,
    copperReward: [260000000, 380000000],
    drops: [
      { itemId: 'mat_v12_core_black_gold', chance: 1.0, minQty: 6, maxQty: 10 },
      { itemId: 'eq_v12_t3_void_step_greaves', chance: 0.25, minQty: 1, maxQty: 1 },
    ],
    onDefeatPlotFlags: ['flag_v12_ch6_palace_guard_cleared'],
    description: '十大始祖亲自滋养的亲随镇殿仙帝。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  ...Object.fromEntries(
    VOLUME12_C04_NEW_MONSTERS.map((m): [string, MonsterDefinition] => {
      const palaceMech = VOLUME12_C04_TEN_PALACE_MECH_MAP[m.id];
      const coreMech = VOLUME12_C04_CORE_BOSS_MECH_MAP[m.id];
      const mechLabel = palaceMech?.mechName ?? coreMech?.mechName ?? '核心五图专属机制';
      const bossTitle = m.title ?? m.name;
      return [
        m.id,
        {
          id: m.id,
          name: m.name,
          title: bossTitle,
          tier: m.tier,
          mapId: m.mapId,
          level: m.level,
          hp: m.hp,
          atk: m.atk,
          def: m.def,
          attackSpeed: m.attackSpeed,
          hitRate: m.hitRate,
          dodgeRate: m.dodgeRate,
          ignoreDefRate: m.ignoreDefRate ?? 0,
          ignoreDodgeRate: m.ignoreDodgeRate ?? 0,
          critDmgReduction: m.critDmgReduction ?? 0,
          respawnSec: m.respawnSec ?? 2400,
          bossCategory: 'xiandi',
          v12BossCategory: null,
          excludeFromBossCategory: m.excludeFromBossCategory,
          bossRealmLabel: bossTitle,
          v12MechanismTag: `${mechLabel}（正式机制）`,
          element: m.element,
          xpReward: m.xpReward,
          cultivationReward: m.cultivationReward,
          copperReward: [m.copperMin, m.copperMax],
          spiritStoneChance: 1.0,
          drops: m.drops.map((d) => ({
            itemId: d.itemId,
            chance: d.chance,
            minQty: d.minQty,
            maxQty: d.maxQty,
          })),
          onDefeatPlotFlags: [...m.onDefeatPlotFlags],
          pendingMechanicStage: 'IMPL-B',
          description: `${bossTitle}，正式激活核心五图专属战斗机制（${mechLabel}）。`,
          modId: MOD_ID,
          isV12PlateauEntity: true,
        },
      ];
    })
  ),

  // Ten Ancestors (SEPARATE IDs v12_boss_ancestor_* preserving endgameBossData.ts JIDAO_TIER untouched!)
  v12_boss_ancestor_01_gaoyang: {
    id: 'v12_boss_ancestor_01_gaoyang',
    name: '诡异始祖·高阳',
    title: '第十二卷·十大始祖 第1席（灰阳焚道）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 355,
    hp: 2.2099009900990102e+30,
    atk: 1.55e+28,
    def: 3.1e+28,
    attackSpeed: 1.56,
    hitRate: 0.99,
    dodgeRate: 0.38,
    ignoreDefRate: 0.66,
    ignoreDodgeRate: 0.66,
    critDmgReduction: 0.66,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第一席',
    v12MechanismTag: '灰阳焚道：未斩断祭坛复活锁链前击杀仍可依灰雾重聚',
    element: 'fire',
    xpReward: 5e22,
    cultivationReward: 1e24,
    copperReward: [0, 0],
    drops: [],
    phases: [
      {
        phaseIndex: 1,
        name: '黑日悬天·灰阳初曜',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        onEnterNarrative: '第一席始祖高阳升起墨色大日，灰雾随烈焰沸腾。',
      },
      {
        phaseIndex: 2,
        name: '焚道烬域·烈焰压境',
        hpThresholdPct: 0.72,
        lockHpAtThreshold: true,
        atkMult: 1.16,
        attackSpeedMult: 1.12,
        shieldHpRatio: 0.14,
        invulnerableSec: 1.2,
        onEnterNarrative: '黑日骤然坍缩复张，高阳催动焚道火环重铸骨甲！',
        skills: [
          {
            id: 'sk_anc01_black_sun_burn',
            name: '灰阳黑日焚道诀',
            cooldownSec: 7.5,
            dmgMultiplier: 1.55,
            ignoreDefBonus: 0.08,
            narrative: '黑日垂落一缕焚道劫火，直炙诸天道基！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '灰雾重聚·余烬反扑',
        hpThresholdPct: 0.36,
        lockHpAtThreshold: true,
        atkMult: 1.32,
        attackSpeedMult: 1.2,
        dmgReductionBonus: 0.08,
        shieldHpRatio: 0.16,
        invulnerableSec: 1.5,
        onEnterHealRatio: 0.06,
        onEnterNarrative: '残躯引动高原死灰，黑日暴涨为终末烈阳！',
        skills: [
          {
            id: 'sk_anc01_ash_solar_flare',
            name: '末日灰阳爆裂',
            cooldownSec: 6.5,
            dmgMultiplier: 1.8,
            ignoreDefBonus: 0.12,
            narrative: '灰阳祖火炸裂虚空，强行燃尽周天灵机！',
          },
        ],
      },
    ],
    description: '十大始祖第一席，周身黑日悬天焚烧灰雾；须破本源方能彻底终结。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_02_cangyuan: {
    id: 'v12_boss_ancestor_02_cangyuan',
    name: '诡异始祖·沧渊',
    title: '第十二卷·十大始祖 第2席（渊潮吞灵）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 356,
    hp: 1.8838304552590264e+30,
    atk: 1.68e+28,
    def: 3.4e+28,
    attackSpeed: 1.56,
    hitRate: 0.99,
    dodgeRate: 0.38,
    ignoreDefRate: 0.66,
    ignoreDodgeRate: 0.66,
    critDmgReduction: 0.66,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第二席',
    v12MechanismTag: '渊潮吞灵：周期吸收灵力转化为渊潮护盾',
    element: 'water',
    xpReward: 6e22,
    cultivationReward: 1.2e24,
    copperReward: [0, 0],
    drops: [],
    phases: [
      {
        phaseIndex: 1,
        name: '黑暗渊潮·沉渊初涌',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
      },
      {
        phaseIndex: 2,
        name: '吞灵海幕·潮汐壁垒',
        hpThresholdPct: 0.7,
        lockHpAtThreshold: true,
        defMult: 1.18,
        dmgReductionBonus: 0.08,
        shieldHpRatio: 0.18,
        invulnerableSec: 1.0,
        onEnterNarrative: '渊底黒水倒卷九天，沧渊凝出吞灵厚潮护持本体！',
        skills: [
          {
            id: 'sk_anc02_abyss_swallow',
            name: '渊潮吞灵涡',
            cooldownSec: 8.0,
            dmgMultiplier: 1.48,
            narrative: '无底黑暗旋涡卷动道韵，强行摄取护体玄光！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '终末暗海·重潮再生',
        hpThresholdPct: 0.35,
        lockHpAtThreshold: true,
        atkMult: 1.22,
        defMult: 1.28,
        dmgReductionBonus: 0.12,
        shieldHpRatio: 0.22,
        onEnterHealRatio: 0.08,
        onEnterNarrative: '沉渊死水逆流灌顶，沧渊依托潮汐余韵复生部分道躯！',
        skills: [
          {
            id: 'sk_anc02_dark_tide_crush',
            name: '覆天黑渊劫潮',
            cooldownSec: 6.5,
            dmgMultiplier: 1.72,
            ignoreDefBonus: 0.10,
            narrative: '整片黑渊掀起万丈重压拍落！',
          },
        ],
      },
    ],
    description: '沉于无底黑暗渊潮之中的第二席始祖。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_03_moshu: {
    id: 'v12_boss_ancestor_03_moshu',
    name: '诡异始祖·墨殊',
    title: '第十二卷·十大始祖 第3席（墨域改则）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 357,
    hp: 2.257565890862068e+30,
    atk: 1.82e+28,
    def: 3.7e+28,
    attackSpeed: 1.58,
    hitRate: 0.99,
    dodgeRate: 0.39,
    ignoreDefRate: 0.67,
    ignoreDodgeRate: 0.67,
    critDmgReduction: 0.67,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第三席',
    v12MechanismTag: '墨域改则：短暂反转暴击与闪避效益',
    element: 'earth',
    xpReward: 7e22,
    cultivationReward: 1.4e24,
    copperReward: [0, 0],
    drops: [],
    phases: [
      {
        phaseIndex: 1,
        name: '诡篆初落·墨域展开',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
      },
      {
        phaseIndex: 2,
        name: '乾坤改则·道痕颠倒',
        hpThresholdPct: 0.7,
        lockHpAtThreshold: true,
        atkMult: 1.15,
        dmgReductionBonus: 0.10,
        shieldHpRatio: 0.14,
        invulnerableSec: 1.2,
        onEnterNarrative: '墨殊挥毫重写虚空规矩，正反道果瞬间倒转！',
        skills: [
          {
            id: 'sk_anc03_ink_rule_flip',
            name: '诡篆改则印',
            cooldownSec: 7.5,
            dmgMultiplier: 1.52,
            ignoreDefBonus: 0.12,
            narrative: '漆黑古篆化作禁制法印镇压，强破护身罡气！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '墨渊禁书·终卷反噬',
        hpThresholdPct: 0.35,
        lockHpAtThreshold: true,
        atkMult: 1.28,
        defMult: 1.22,
        dmgReductionBonus: 0.14,
        shieldHpRatio: 0.16,
        invulnerableSec: 1.2,
        onEnterNarrative: '墨色大典全卷展开，万法皆受不祥规矩束缚！',
        skills: [
          {
            id: 'sk_anc03_forbidden_script',
            name: '祭道禁书·抹名',
            cooldownSec: 6.2,
            dmgMultiplier: 1.78,
            ignoreDefBonus: 0.15,
            narrative: '诡篆笔锋直指真名因果，带来凛冽抹除之力！',
          },
        ],
      },
    ],
    description: '以诡异墨篆书定不祥规矩的第三席始祖。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_04_qijin: {
    id: 'v12_boss_ancestor_04_qijin',
    name: '诡异始祖·祁烬',
    title: '第十二卷·十大始祖 第4席（烬火叠爆）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 358,
    hp: 3.1594285454581574e+30,
    atk: 2.15e+28,
    def: 4.4e+28,
    attackSpeed: 1.6,
    hitRate: 0.99,
    dodgeRate: 0.39,
    ignoreDefRate: 0.67,
    ignoreDodgeRate: 0.67,
    critDmgReduction: 0.67,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第四席',
    v12MechanismTag: '烬火叠爆：灰烬受骨灰本源牵引蓄势反扑',
    element: 'fire',
    xpReward: 8e22,
    cultivationReward: 1.6e24,
    copperReward: [0, 0],
    drops: [],
    phases: [
      {
        phaseIndex: 1,
        name: '死烬沉眠·灰火潜行',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
      },
      {
        phaseIndex: 2,
        name: '余烬复燃·攻速叠升',
        hpThresholdPct: 0.7,
        lockHpAtThreshold: true,
        atkMult: 1.18,
        attackSpeedMult: 1.18,
        shieldHpRatio: 0.14,
        onEnterNarrative: '散落殿中的灰烬受骨灰本源牵引，瞬间连成暴烈火线！',
        skills: [
          {
            id: 'sk_anc04_cinder_burst',
            name: '死烬叠爆裂',
            cooldownSec: 6.8,
            dmgMultiplier: 1.56,
            ignoreDefBonus: 0.10,
            narrative: '层层死烬连环引爆，火星如瀑倾泻！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '极燃烬域·焚世狂潮',
        hpThresholdPct: 0.34,
        lockHpAtThreshold: true,
        atkMult: 1.34,
        attackSpeedMult: 1.3,
        shieldHpRatio: 0.16,
        invulnerableSec: 1.2,
        onEnterNarrative: '祁烬彻底点燃祖血残渣，招招如爆裂星陨！',
        skills: [
          {
            id: 'sk_anc04_eternal_ash_nova',
            name: '原初烬星爆',
            cooldownSec: 5.8,
            dmgMultiplier: 1.85,
            ignoreDefBonus: 0.14,
            narrative: '死烬极尽升华，轰出贯穿战场的灰火新星！',
          },
        ],
      },
    ],
    description: '掌控死烬复燃之力的第四席始祖。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_05_huanyou: {
    id: 'v12_boss_ancestor_05_huanyou',
    name: '诡异始祖·桓幽',
    title: '第十二卷·十大始祖 第5席（幽影分身）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 359,
    hp: 2.0775885178074884e+30,
    atk: 1.95e+28,
    def: 4.7e+28,
    attackSpeed: 1.6,
    hitRate: 0.99,
    dodgeRate: 0.4,
    ignoreDefRate: 0.68,
    ignoreDodgeRate: 0.67,
    critDmgReduction: 0.67,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第五席',
    v12MechanismTag: '幽影分身：召唤幽影替命分摊伤害',
    element: 'wood',
    xpReward: 9e22,
    cultivationReward: 1.8e24,
    copperReward: [0, 0],
    drops: [],
    phases: [
      {
        phaseIndex: 1,
        name: '暗幕潜游·孤影现身',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
      },
      {
        phaseIndex: 2,
        name: '千影分摊·虚实莫测',
        hpThresholdPct: 0.68,
        lockHpAtThreshold: true,
        atkMult: 1.12,
        defMult: 1.15,
        dmgReductionBonus: 0.12,
        shieldHpRatio: 0.16,
        invulnerableSec: 1.0,
        onEnterNarrative: '万千幽影从暗幕中分离而出，轮流替本体承担致命剑气！',
        skills: [
          {
            id: 'sk_anc05_shadow_swap',
            name: '幽影替命袭',
            cooldownSec: 7.2,
            dmgMultiplier: 1.54,
            ignoreDefBonus: 0.10,
            narrative: '数道幽影同时自死角扑出，冷冽杀意封锁退路！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '百幽合流·影茧复生',
        hpThresholdPct: 0.34,
        lockHpAtThreshold: true,
        atkMult: 1.28,
        dmgReductionBonus: 0.16,
        shieldHpRatio: 0.18,
        onEnterHealRatio: 0.06,
        onEnterNarrative: '散落幽影强行合流归体，桓幽重聚破损祭道灵光！',
        skills: [
          {
            id: 'sk_anc05_oblivion_phantom',
            name: '暗幕万影诀',
            cooldownSec: 6.0,
            dmgMultiplier: 1.76,
            ignoreDefBonus: 0.14,
            narrative: '整座湮灭殿化作无形暗影牢笼合围绞杀！',
          },
        ],
      },
    ],
    description: '身化万千幽影潜游大祭暗幕的第五席始祖。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_06_loushang: {
    id: 'v12_boss_ancestor_06_loushang',
    name: '诡异始祖·娄殇',
    title: '第十二卷·十大始祖 第6席（殇鸣削防）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 360,
    hp: 2.775526516327521e+30,
    atk: 2.156e+28,
    def: 5e+28,
    attackSpeed: 1.62,
    hitRate: 0.99,
    dodgeRate: 0.4,
    ignoreDefRate: 0.68,
    ignoreDodgeRate: 0.68,
    critDmgReduction: 0.68,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第六席',
    v12MechanismTag: '殇鸣削防：高频祭道音浪削弱护御与回复',
    element: 'metal',
    xpReward: 1e23,
    cultivationReward: 2e24,
    copperReward: [0, 0],
    drops: [],
    phases: [
      {
        phaseIndex: 1,
        name: '哀钟初叩·殇音起调',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
      },
      {
        phaseIndex: 2,
        name: '高频殇鸣·破甲共振',
        hpThresholdPct: 0.68,
        lockHpAtThreshold: true,
        atkMult: 1.16,
        attackSpeedMult: 1.2,
        shieldHpRatio: 0.14,
        onEnterNarrative: '祭道哀鸣骤然拔高，刺耳音浪震裂诸天战甲纹路！',
        skills: [
          {
            id: 'sk_anc06_lament_wave',
            name: '大祭殇鸣波',
            cooldownSec: 6.8,
            dmgMultiplier: 1.6,
            ignoreDefBonus: 0.18,
            narrative: '高频殇鸣直透护御阵纹，削弱防御屏障！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '葬界绝响·终音狂轰',
        hpThresholdPct: 0.32,
        lockHpAtThreshold: true,
        atkMult: 1.32,
        attackSpeedMult: 1.32,
        shieldHpRatio: 0.16,
        invulnerableSec: 1.2,
        onEnterNarrative: '娄殇以己身为钟敲响葬界绝响，攻势密若急雨！',
        skills: [
          {
            id: 'sk_anc06_funeral_resonance',
            name: '诸天葬道钟响',
            cooldownSec: 5.5,
            dmgMultiplier: 1.82,
            ignoreDefBonus: 0.22,
            narrative: '绝响余震穿心刺骨，几乎无视寻常物法护甲！',
          },
        ],
      },
    ],
    description: '奏响诸天陨落哀殇的第六席始祖。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_07_mingyan: {
    id: 'v12_boss_ancestor_07_mingyan',
    name: '诡异始祖·冥衍',
    title: '第十二卷·十大始祖 第7席（冥衍推演）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 361,
    hp: 1.7770464984418524e+30,
    atk: 2.2704e+28,
    def: 5.2e+28,
    attackSpeed: 1.62,
    hitRate: 0.99,
    dodgeRate: 0.41,
    ignoreDefRate: 0.69,
    ignoreDodgeRate: 0.68,
    critDmgReduction: 0.68,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第七席',
    v12MechanismTag: '冥衍推演：每 20s 适应高输出道法获得局部抗性',
    element: 'water',
    xpReward: 1.1e23,
    cultivationReward: 2.2e24,
    copperReward: [0, 0],
    drops: [],
    phases: [
      {
        phaseIndex: 1,
        name: '大道初演算·玄机微显',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
      },
      {
        phaseIndex: 2,
        name: '冥衍解析·道法抗衡',
        hpThresholdPct: 0.66,
        lockHpAtThreshold: true,
        defMult: 1.22,
        dmgReductionBonus: 0.12,
        shieldHpRatio: 0.15,
        invulnerableSec: 1.2,
        onEnterNarrative: '冥衍双眸流转大祭推演之光，针对来袭剑意构筑局部法盾！',
        skills: [
          {
            id: 'sk_anc07_dark_deduction',
            name: '冥衍大道推演',
            cooldownSec: 7.5,
            dmgMultiplier: 1.55,
            ignoreDefBonus: 0.10,
            narrative: '推演阵列提前预判真身轨跡并施以反制重击！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '全盘适配·死律金身',
        hpThresholdPct: 0.3,
        lockHpAtThreshold: true,
        atkMult: 1.24,
        defMult: 1.35,
        dmgReductionBonus: 0.18,
        shieldHpRatio: 0.18,
        onEnterHealRatio: 0.05,
        onEnterNarrative: '所有攻伐术数皆入大祭演算，冥衍凝出高抗铁律壁垒！',
        skills: [
          {
            id: 'sk_anc07_causal_lock',
            name: '死律因果算杀',
            cooldownSec: 6.2,
            dmgMultiplier: 1.8,
            ignoreDefBonus: 0.15,
            narrative: '冷酷的因果死律循推演结果直斩破绽！',
          },
        ],
      },
    ],
    description: '以大祭法则反复推演并重铸残躯的第七席始祖。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_08_xue: {
    id: 'v12_boss_ancestor_08_xue',
    name: '诡异始祖·胥厄',
    title: '第十二卷·十大始祖 第8席（厄运诅咒）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 362,
    hp: 2.220531735760837e+30,
    atk: 2.0103424e+28,
    def: 6e+28,
    attackSpeed: 1.64,
    hitRate: 0.99,
    dodgeRate: 0.42,
    ignoreDefRate: 0.69,
    ignoreDodgeRate: 0.69,
    critDmgReduction: 0.68,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第八席',
    v12MechanismTag: '厄运诅咒：周期施加减益，依托厄茧破茧重生',
    element: 'earth',
    xpReward: 1.2e23,
    cultivationReward: 2.4e24,
    copperReward: [0, 0],
    drops: [],
    phases: [
      {
        phaseIndex: 1,
        name: '大厄萦身·灰雾缠茧',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
      },
      {
        phaseIndex: 2,
        name: '厄运丝茧·首次涅生',
        hpThresholdPct: 0.68,
        lockHpAtThreshold: true,
        atkMult: 1.15,
        dmgReductionBonus: 0.10,
        shieldHpRatio: 0.16,
        invulnerableSec: 1.3,
        onEnterHealRatio: 0.08,
        onEnterNarrative: '黑丝缠卷成巨型厄茧，胥厄破茧而出抹去部分重伤！',
        skills: [
          {
            id: 'sk_anc08_calamity_curse',
            name: '大厄破茧蚀',
            cooldownSec: 7.4,
            dmgMultiplier: 1.58,
            ignoreDefBonus: 0.12,
            narrative: '不祥厄运随咒纹炸开，侵蚀战躯生机！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '终极厄茧·绝厄降世',
        hpThresholdPct: 0.33,
        lockHpAtThreshold: true,
        atkMult: 1.30,
        attackSpeedMult: 1.18,
        shieldHpRatio: 0.20,
        invulnerableSec: 1.5,
        onEnterHealRatio: 0.10,
        onEnterNarrative: '双层绝厄古茧轰然崩裂，胥厄借绝厄之源再次强行续命！',
        skills: [
          {
            id: 'sk_anc08_doom_cocoon_lash',
            name: '终末厄丝绞杀',
            cooldownSec: 6.0,
            dmgMultiplier: 1.84,
            ignoreDefBonus: 0.16,
            narrative: '漫天漆黑厄丝横扫而出，绞碎沿途虚空！',
          },
        ],
      },
    ],
    description: '司掌大厄之茧、屡灭屡生的第八席始祖。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_09_chaoji: {
    id: 'v12_boss_ancestor_09_chaoji',
    name: '诡异始祖·晁寂',
    title: '第十二卷·十大始祖 第9席（万寂领域）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 363,
    hp: 1.6471954420811402e+30,
    atk: 1.8890403840000002e+28,
    def: 6.4e+28,
    attackSpeed: 1.66,
    hitRate: 0.99,
    dodgeRate: 0.42,
    ignoreDefRate: 0.7,
    ignoreDodgeRate: 0.69,
    critDmgReduction: 0.69,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第九席',
    v12MechanismTag: '万寂领域：周期展开寂灭域降速抑疗',
    element: 'metal',
    xpReward: 1.4e23,
    cultivationReward: 2.6e24,
    copperReward: [0, 0],
    drops: [],
    phases: [
      {
        phaseIndex: 1,
        name: '寂尘初落·暗殿无声',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
      },
      {
        phaseIndex: 2,
        name: '万寂展开·生机凝滞',
        hpThresholdPct: 0.66,
        lockHpAtThreshold: true,
        atkMult: 1.18,
        defMult: 1.2,
        dmgReductionBonus: 0.12,
        shieldHpRatio: 0.18,
        invulnerableSec: 1.4,
        onEnterNarrative: '晁寂张开无声万寂域，天地灵韵仿佛瞬间归于死寂！',
        skills: [
          {
            id: 'sk_anc09_silence_domain',
            name: '万寂永暗域',
            cooldownSec: 7.2,
            dmgMultiplier: 1.62,
            ignoreDefBonus: 0.14,
            narrative: '死寂领域向内坍缩碾压，吞没护体霞光！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '原初寂尘·死灰再临',
        hpThresholdPct: 0.32,
        lockHpAtThreshold: true,
        atkMult: 1.32,
        defMult: 1.3,
        dmgReductionBonus: 0.15,
        shieldHpRatio: 0.20,
        invulnerableSec: 1.6,
        onEnterHealRatio: 0.06,
        onEnterNarrative: '高原死寂尘埃响应召唤涌入战躯，晁寂强行重塑本源护壁！',
        skills: [
          {
            id: 'sk_anc09_primordial_stillness',
            name: '大祭寂灭印',
            cooldownSec: 5.8,
            dmgMultiplier: 1.88,
            ignoreDefBonus: 0.18,
            narrative: '一枚沉重死寂古印自天穹砸落，诸道皆哑！',
          },
        ],
      },
    ],
    description: '借高原意识唤醒死寂尘埃重生的第九席始祖。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
  v12_boss_ancestor_10_kuihuang: {
    id: 'v12_boss_ancestor_10_kuihuang',
    name: '诡异始祖·夔荒',
    title: '第十二卷·十大始祖 第10席压轴（荒古原初震荡）',
    tier: 'boss',
    mapId: 'xii_m23_ten_ancestor_oblivion_hall',
    level: 365,
    hp: 1.159643103733221e+30,
    atk: 1.6021940994047999e+28,
    def: 7e+28,
    attackSpeed: 1.68,
    hitRate: 0.99,
    dodgeRate: 0.43,
    ignoreDefRate: 0.72,
    ignoreDodgeRate: 0.7,
    critDmgReduction: 0.7,
    v11HardMaxHitPct: 0.04,
    respawnSec: 3600,
    excludeFromBossCategory: true,
    v12BossCategory: 'v12_ancestor',
    bossRealmLabel: '祭道境·第十席压轴',
    v12MechanismTag: '荒古原初震荡（4% 单击上限）：须至 XII-24 击碎本源彻底终结',
    element: 'fire',
    xpReward: 1.8e23,
    cultivationReward: 3.2e24,
    copperReward: [0, 0],
    drops: [
      { itemId: 'eq_v12_t3_ancestor_crown_armor', chance: 0.35, minQty: 1, maxQty: 1 },
    ],
    phases: [
      {
        phaseIndex: 1,
        name: '第十席压轴·荒古坐镇',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        onEnterNarrative: '十祖压轴夔荒立于大殿深处，周身萦绕三世铜棺散落的古老灰雾。',
      },
      {
        phaseIndex: 2,
        name: '铜棺余韵·荒古震荡',
        hpThresholdPct: 0.68,
        lockHpAtThreshold: true,
        atkMult: 1.2,
        defMult: 1.18,
        attackSpeedMult: 1.15,
        dmgReductionBonus: 0.10,
        shieldHpRatio: 0.18,
        invulnerableSec: 1.4,
        onEnterNarrative: '夔荒引动铜棺残韵，大殿内涌起摧折万道的荒古震波！',
        skills: [
          {
            id: 'sk_anc10_primordial_tremor',
            name: '荒古余韵震荡',
            cooldownSec: 7.0,
            dmgMultiplier: 1.65,
            ignoreDefBonus: 0.14,
            narrative: '铜棺余韵随重拳荡开，激荡出穿透古今的震波！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '原初锁链·十祖合祭',
        hpThresholdPct: 0.34,
        lockHpAtThreshold: true,
        atkMult: 1.35,
        defMult: 1.28,
        attackSpeedMult: 1.25,
        dmgReductionBonus: 0.15,
        shieldHpRatio: 0.22,
        invulnerableSec: 1.6,
        onEnterHealRatio: 0.08,
        onEnterNarrative: '祭坛暗处伸出九道血灰锁链汇入夔荒体内，唯有直入 XII-24 击碎本源方能永绝其生！',
        skills: [
          {
            id: 'sk_anc10_coffin_ash_decree',
            name: '铜棺灰烬敕令',
            cooldownSec: 5.5,
            dmgMultiplier: 1.92,
            ignoreDefBonus: 0.20,
            narrative: '压轴始祖倾尽祖印余威斩下，大殿壁垒齐齐震鸣！',
          },
        ],
      },
    ],
    onDefeatPlotFlags: ['flag_v12_ten_ancestors_suppressed'],
    description: '十位祭道始祖压轴存在，紧扣铜棺残片余韵。普通斩杀可压制其态并揭示复活锁链，真结局破源后永久寂灭。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },

  // Plateau Consciousness (XII-24 Environmental Mechanism Boss)
  v12_boss_plateau_consciousness: {
    id: 'v12_boss_plateau_consciousness',
    name: '高原意识（原初终极祭坛）',
    title: '第十二卷·终极环境机制型 Boss',
    tier: 'boss',
    mapId: 'xii_m24_primordial_ultimate_altar',
    level: 370,
    hp: 3.6e29, // Sum of 4 primordial altar source nodes (9.0e28 * 4)
    atk: 2.2e27,
    def: 1.8e27,
    attackSpeed: 1.5,
    hitRate: 0.99,
    dodgeRate: 0.35,
    ignoreDefRate: 0.7,
    ignoreDodgeRate: 0.7,
    critDmgReduction: 0.7,
    respawnSec: 3600,
    bossCategory: 'jidao',
    bossRealmLabel: '环境机制型 Boss · 骨灰聚合意志',
    v12MechanismTag: '祭坛修复 + 始祖召回 + 军团增幅 + 骨灰潮汐 + 99.9% 本源防护（须开启破源窗口破坏 4 枚节点）',
    element: 'fire',
    xpReward: 2.5e23,
    cultivationReward: 5e24,
    copperReward: [900000000, 999999999],
    drops: [{ itemId: 'mat_v12_primordial_l2_sample', chance: 1.0, minQty: 5, maxQty: 8 }],
    phases: [
      {
        phaseIndex: 1,
        name: '原初意志·骨灰聚合体',
        hpThresholdPct: 1.0,
        atkMult: 1.0,
        defMult: 1.0,
        onEnterNarrative: '高原自身化出的蒙昧延续本能苏醒，祭坛四枚本源节点同时轰鸣！',
      },
      {
        phaseIndex: 2,
        name: '祭坛修复律动·军团同频',
        hpThresholdPct: 0.72,
        lockHpAtThreshold: true,
        atkMult: 1.14,
        defMult: 1.15,
        shieldHpRatio: 0.14,
        invulnerableSec: 0.8,
        onEnterHealRatio: 0.04,
        onEnterNarrative: '原初祭坛纹路律动加速，高原试图以剩余节点与黑暗潮汐修补意志核！',
        skills: [
          {
            id: 'sk_plat_legion_resonate',
            name: '军团灰雾同频',
            cooldownSec: 7.5,
            dmgMultiplier: 1.58,
            ignoreDefBonus: 0.12,
            narrative: '高原整片雾海齐齐震荡，化作滚滚黑色骨灰怒涛拍来！',
          },
        ],
      },
      {
        phaseIndex: 3,
        name: '铜棺灰烬震荡·本能反噬',
        hpThresholdPct: 0.42,
        lockHpAtThreshold: true,
        atkMult: 1.26,
        attackSpeedMult: 1.18,
        dmgReductionBonus: 0.10,
        shieldHpRatio: 0.16,
        invulnerableSec: 0.8,
        onEnterHealRatio: 0.05,
        onEnterNarrative: '铜棺残存骨灰深处爆出刺目黑芒，高原意识本能进入猛烈反噬！',
        skills: [
          {
            id: 'sk_plat_coffin_ash_shock',
            name: '铜棺骨灰震荡',
            cooldownSec: 6.2,
            dmgMultiplier: 1.78,
            ignoreDefBonus: 0.16,
            narrative: '一缕源自三世铜棺散落骨灰的沉重余威横扫祭坛核心！',
          },
        ],
      },
      {
        phaseIndex: 4,
        name: '高原绝望临终·本源坍缩',
        hpThresholdPct: 0.18,
        lockHpAtThreshold: true,
        atkMult: 1.38,
        defMult: 1.25,
        attackSpeedMult: 1.25,
        dmgReductionBonus: 0.14,
        shieldHpRatio: 0.18,
        invulnerableSec: 1.0,
        onEnterHealRatio: 0.06,
        onEnterNarrative: '破源窗口直逼终点，高原意识发出无声哀鸣并倾尽残存本源作困兽之斗！',
        skills: [
          {
            id: 'sk_plat_final_collapse_backlash',
            name: '大祭终焉反噬',
            cooldownSec: 5.5,
            dmgMultiplier: 1.95,
            ignoreDefBonus: 0.22,
            narrative: '整座原初终极祭坛剧烈坍缩震颤，掀动灭世余波！',
          },
        ],
      },
    ],
    description: '并非完整人格生命，而是整片不祥高原依附铜棺骨灰诞生的延续本能，常态自带 99.9% 减伤免疫直杀。',
    modId: MOD_ID,
    isV12PlateauEntity: true,
  },
};

// =========================================================================
// 7. Volume 12 Puzzles & Exploration Nodes (All 28 Maps Covered)
// =========================================================================

export const VOLUME12_PUZZLES: Record<string, PuzzleDefinition> = {
  puz_v12_soul_counterflow_array: {
    id: 'puz_v12_soul_counterflow_array',
    mapId: 'xii_m03_counterflow_abyss',
    title: '魂河三阶逆流阵眼校准',
    type: 'array',
    category: 'main',
    description: '识别魂河底层输送诸天灵性至高原的逆流节点，逐层切断阵纹连接。',
    clueNotes: ['【碑纹】“先封下流残灯，再断中枢漩涡，终锁上游逆泉。”'],
    hints: [
      '循碑纹自下流逆溯阵眼。',
      '沉魂下流节点是全阵第一阶供能开关。',
      '选择“沉魂下流残灯枢”即可关闭首环逆流。',
    ],
    stages: [
      {
        mode: 'select',
        prompt: '择出应当优先关闭的逆流源枢顺序第一环：',
        options: [
          { id: 'ferry_lantern', label: '沉魂下流残灯枢' },
          { id: 'altar_main', label: '伪祭坛虚像' },
          { id: 'blood_vortex', label: '外围水雾' },
        ],
        solution: ['ferry_lantern'],
      },
    ],
    rewards: {
      copper: 3000000,
      items: [{ itemId: 'mat_v12_soul_sand', count: 3 }],
      plotFlags: ['flag_v12_soul_counterflow_broken'],
    },
    modId: MOD_ID,
  },
  puz_v12_four_poles_chains: {
    id: 'puz_v12_four_poles_chains',
    mapId: 'xii_m09_prison_pillar_abyss',
    title: '四极镇狱地脉锁链解封',
    type: 'mechanism',
    category: 'main',
    description: '四根地脉巨柱同频抽取诸天精气，须按四极方位同步震断其锁链共鸣。',
    clueNotes: ['【地脉密录】“四方同时断流，空间裂隙方能对准高原外围。”'],
    hints: [
      '单点破柱会触发四极互补回充。',
      '须令四极地脉锁链在同一瞬息同频震断。',
      '选择“四极同步镇断印”。',
    ],
    stages: [
      {
        mode: 'select',
        prompt: '启动四极共振锁链截断印契：',
        options: [
          { id: 'four_pole_sync', label: '四极同步镇断印' },
          { id: 'single_east', label: '单点东极强破' },
          { id: 'reverse_fog', label: '引灰雾倒灌' },
        ],
        solution: ['four_pole_sync'],
      },
    ],
    rewards: {
      copper: 5000000,
      items: [{ itemId: 'mat_v12_star_vein_gold', count: 3 }],
      plotFlags: ['flag_v12_four_poles_chains_cut'],
    },
    modId: MOD_ID,
  },
  puz_v12_netherworld_archive_decode: {
    id: 'puz_v12_netherworld_archive_decode',
    mapId: 'xii_h04_samsara_source_chamber',
    title: '轮回源室·始祖复生档案破译',
    type: 'stele',
    category: 'side',
    description: '比对古地府大祭调度名册与尸骸转运暗渠密录，锁定始祖复生核心依据。',
    clueNotes: ['【源室档案】“死亡→暗渠回收→依原初骨灰重聚，皆循大祭周期。”'],
    hints: [
      '追踪尸骸转运道尽头的能源核心。',
      '普通灵气无法重塑祭道始祖真身。',
      '选择“高原骨灰本源与转运暗渠”。',
    ],
    stages: [
      {
        mode: 'select',
        prompt: '拼合始祖复活三大核心环节中的关键驱动源：',
        options: [
          { id: 'primordial_ashes', label: '高原骨灰本源与转运暗渠' },
          { id: 'ordinary_qi', label: '常规诸天灵气' },
          { id: 'sect_array', label: '外门护宗剑阵' },
        ],
        solution: ['primordial_ashes'],
      },
    ],
    rewards: {
      copper: 8000000,
      items: [{ itemId: 'item_v12_netherworld_broken_seal', count: 1 }],
      plotFlags: ['flag_v12_netherworld_evidence_verified'],
    },
    modId: MOD_ID,
  },
  [jiuqu.id]: jiuqu,
  [threeCoffinSeal.id]: threeCoffinSeal,
  [fourPolesCoordArray.id]: fourPolesCoordArray,
};

function makeV12SurveyNode(
  id: string,
  mapId: string,
  title: string,
  summary: string,
  narrative: string,
  opts?: {
    category?: 'main' | 'side' | 'hidden';
    plotFlags?: string[];
    requiredNodes?: string[];
    requiredDefeatedBossId?: string;
    targetNpcId?: string;
    puzzleId?: string;
    actionType?: ExplorationNodeDefinition['actionType'];
    requiredQuestStarted?: string;
    items?: { itemId: string; count: number }[];
  }
): ExplorationNodeDefinition {
  return {
    id,
    mapId,
    title,
    category: opts?.category ?? 'main',
    actionType: opts?.actionType ?? 'timed_observation',
    observationDurationSec: (opts?.actionType ?? 'timed_observation') === 'timed_observation' ? 2 : undefined,
    puzzleId: opts?.puzzleId,
    targetNpcId: opts?.targetNpcId,
    requiredNodes: opts?.requiredNodes,
    requiredQuestStarted: opts?.requiredQuestStarted,
    requiredDefeatedBossId: opts?.requiredDefeatedBossId,
    summary,
    narrative,
    rewards: {
      copper: 1500000,
      items: opts?.items,
      plotFlags: opts?.plotFlags,
      // Keep V12 non-repeatable exploration reward pattern aligned with V11 1% stat snapshot rule (computed at claim)
      cultivationXp: 0,
      randomStatBonusPct: 0.01,
    },
    modId: MOD_ID,
  };
}

function makeV12CoreDepthNode(
  id: string,
  mapId: string,
  title: string,
  summary: string,
  narrative: string,
  opts: {
    category?: 'main' | 'side' | 'hidden';
    requiredAuthority: Volume12AuthorityLevel;
    observationDurationSec: number;
    plotFlags?: string[];
    requiredNodes?: string[];
    requiredFlags?: string[];
    requiredDefeatedBossId?: string;
    requiredQuestsClaimed?: string[];
  }
): ExplorationNodeDefinition {
  return {
    id,
    mapId,
    title,
    category: opts.category ?? 'main',
    actionType: 'timed_observation',
    observationDurationSec: opts.observationDurationSec,
    requiredNodes: opts.requiredNodes,
    requiredFlags: opts.requiredFlags,
    requiredDefeatedBossId: opts.requiredDefeatedBossId,
    requiredQuestsClaimed: opts.requiredQuestsClaimed,
    requiredAuthority: opts.requiredAuthority,
    // Runtime stat snapshot remains 0 via skipV12StatSnapshotBonus; 0.01 metadata preserves XI.17 V12-node schema invariant.
    skipV12StatSnapshotBonus: true,
    summary,
    narrative,
    rewards: {
      copper: 0,
      cultivationXp: 0,
      randomStatBonusPct: 0.01,
      plotFlags: opts.plotFlags,
    },
    modId: MOD_ID,
  };
}

export const VOLUME12_NODES: ExplorationNodeDefinition[] = [
  // Channel 1: Soul River (XII-01 ~ XII-03)
  ...soulRiverNodes.filter(n => n.rewards.randomStatBonusPct), // preserve historical survey order
  // Channel 2: Emperor Tomb (XII-04 ~ XII-06)
  makeV12SurveyNode(
    'node_v12_m04_tomb_survey',
    'xii_m04_emperor_burial_waste',
    '帝尸异常调查',
    '调查完毕',
    '荒原帝尸并未自然腐朽，反而呈现被收容转化迹象。',
    {
      plotFlags: ['flag_v12_m04_tomb_surveyed', 'flag_v12_netherworld_clue_found'],
      items: [{ itemId: 'mat_v12_burial_iron', count: 2 }],
    }
  ),
  makeV12SurveyNode(
    'node_v12_m05_illusion_guard',
    'xii_m05_myriad_emperor_mausoleum',
    '沉眠古棺调查',
    '调查完毕',
    '探查万帝沉眠陵棺群，辨别三类截然不同的古棺状态。',
    {
      plotFlags: ['flag_v12_m05_illusion_resisted'],
    }
  ),
  makeV12SurveyNode(
    'node_v12_m06_duande_counsel',
    'xii_m06_black_coffin_sacrifice_cavern',
    '黑棺献祭阵（段德示警）',
    '与段德残影对话',
    '段德残影点破黑棺献祭窟正在抽取帝尸余温。',
    {
      actionType: 'npc_dialogue',
      targetNpcId: 'npc_v12_duande_remnant',
      plotFlags: ['flag_v12_sage_duande_mark', 'flag_v12_m06_altar_broken'],
    }
  ),

  // Channel 3: Four Poles (XII-07 ~ XII-09)
  makeV12SurveyNode(
    'node_v12_m07_east_pole_flow',
    'xii_m07_east_pole_sunken_star',
    '东极法则观测',
    '观测完毕',
    '东极浮土星辰法则呈人工锚定特征，牵引周天坐标。',
    {
      plotFlags: ['flag_v12_m07_east_mapped'],
      items: [{ itemId: 'mat_v12_star_vein_gold', count: 2 }],
    }
  ),
  makeV12SurveyNode(
    'node_v12_m08_epoch_warning',
    'xii_m08_four_poles_broken_plain',
    '断界坐标调查',
    '调查完毕',
    '断界原空间裂谷密布，四极坐标呈系统性偏移。',
    { plotFlags: ['flag_v12_m08_warning_seen'] }
  ),
  makeV12SurveyNode(
    'node_v12_m09_sever_four_chains',
    'xii_m09_prison_pillar_abyss',
    '天柱镇锁调查',
    '破既有单阶锁',
    '既有镇狱天柱渊主锁链解封与调查。',
    {
      actionType: 'puzzle_trial',
      puzzleId: 'puz_v12_four_poles_chains',
      plotFlags: ['flag_v12_sage_four_poles_mark', 'flag_v12_m09_chains_cut'],
    }
  ),

  // Chapter 4: Plateau Periphery (XII-10 ~ XII-13)
  makeV12SurveyNode(
    'node_v12_m10_grey_fog_observation',
    'xii_m10_grey_fog_border',
    '灰雾边境·初次原初物质观测',
    '立桩记录高原外围灰雾浓度与诡异敌人复生频率，取得初阶研究实证。',
    '你首次承受并稳住原初物质外溢压迫，证实普通击杀在外围无法根除复活循环。',
    { plotFlags: ['flag_v12_m10_fog_observed'] }
  ),
  makeV12SurveyNode(
    'node_v12_m11_sacrifice_cycle_audit',
    'xii_m11_eternal_sacrifice_war_plain',
    '万古祭战原·大祭周期战痕考证',
    '对照多层帝骸年代，建立黑暗大祭周期性规律档案。',
    '一次次黑暗大祭周而复始，皆为始祖补充养分。',
    { plotFlags: ['flag_v12_m11_cycle_verified'] }
  ),
  makeV12SurveyNode(
    'node_v12_m12_yefan_henren_and_diguan',
    'xii_m12_era_samsara_sea',
    '逆乱时空残影·帝关石昊跨时空支线',
    '见证叶凡与狠人大帝各自独对两大始祖后回溯帝关，借受限时空投影感悟荒古圣体与不灭经道痕（不篡改原著主线）。',
    '时光长河彼岸少年石昊屹立边荒帝关，你收获【叶凡·狠人·石昊先贤印记】与不灭经感悟，未干涉主线大势。',
    { plotFlags: ['flag_v12_sage_yefan_henren_mark', 'flag_v12_sage_diguan_shihao_mark', 'flag_v12_m12_projection_viewed'] }
  ),
  makeV12SurveyNode(
    'node_v12_m13_huang_solitary_projection',
    'xii_m13_huang_solitary_battle_ruins',
    '史诗投影·荒天帝独战八大始祖',
    '踏入荒帝独战遗址观摩百万年鏖战投影，记录始祖依灰雾重组的直接实证。',
    '断剑挥斩八祖而不息！你明悟「断源」乃唯一破局，获取【荒天帝先贤印记】并开启高原缓冲地带入口。',
    { plotFlags: ['flag_v12_sage_huang_mark', 'flag_v12_m13_huang_viewed'] }
  ),

  // Chapter 5: Plateau Buffer (XII-14 ~ XII-17)
  makeV12SurveyNode(
    'node_v12_m14_isolation_sampling',
    'xii_m14_ominous_infection_plain',
    '高浓原初碎片隔离采样',
    '使用隔离器皿采集高浓度原初物质（L2）研究样本，防止侵蚀暴走。',
    '样本安稳入匣，你的抗蚀与大道重塑认知再进一步。',
    {
      plotFlags: ['flag_v12_m14_l2_sampled'],
      items: [{ itemId: 'mat_v12_primordial_l2_sample', count: 2 }],
    }
  ),
  makeV12SurveyNode(
    'node_v12_m15_fiend_dao_analysis',
    'xii_m15_ten_fiends_corruption_domain',
    '十凶堕化道坛解析',
    '逐一解析十凶原有大道遭原初扭曲后的畸变脉络。',
    '纵然十凶之力被不祥扭曲，依旧能够通过解析源流寻出破绽。',
    { plotFlags: ['flag_v12_m15_fiends_analyzed'] }
  ),
  makeV12SurveyNode(
    'node_v12_m16_anlan_mist_record',
    'xii_m16_jidao_severed_mountain',
    '封存安澜投雾转化档案',
    '记录安澜自愿承接原初物质从仙帝跃迁至祭道·安澜的原初转化路径。',
    '原初物质不仅赋予复生，亦能强行拔升强敌至祭道境界，化作极度危险的祭坛护法。',
    { plotFlags: ['flag_v12_m16_anlan_archived'] }
  ),
  makeV12SurveyNode(
    'node_v12_m17_unseal_core_gate',
    'xii_m17_ancestor_slumber_gate',
    '核验档案·启封始祖沉眠门庭',
    '将十凶档案与安澜印记写入门庭符锁，畅通往返高原核心与外围缓冲之路。',
    '暗门重重开启，前方正是高原核心腹地，随时可进退自如。',
    { plotFlags: ['flag_v12_m17_core_gate_opened'] }
  ),

  // Chapter 6: Plateau Core (XII-18 ~ XII-21)
  makeV12SurveyNode(
    'node_v12_m18_legion_orders_audit',
    'xii_m18_myriad_emperor_bastion',
    '截取万帝军团增幅调令',
    '拆解万帝镇守城增幅基站，获取高原意识干扰初阶证据。',
    '军团力量的隐形支撑果然源自高原深处那股无形意志。',
    { plotFlags: ['flag_v12_m18_legion_audited'] }
  ),
  makeV12CoreDepthNode(
    'node_v12_m18_perimeter_seal_telemetry',
    'xii_m18_myriad_emperor_bastion',
    '核心外围 · 封锁阵网遥测校准',
    '测绘万帝镇守城外围压制阵纹与侵蚀折减回路，构建第一层核心外围抑蚀阵列。',
    '封锁阵网的拓扑脉络被成功剥离，高原核心外围环境侵蚀增压得到有效遏制，并指向黑暗石殿内的异常标定节点。',
    {
      requiredAuthority: 'P5',
      observationDurationSec: 15,
      requiredNodes: ['node_v12_m18_legion_orders_audit'],
      plotFlags: ['flag_v12_core_l1_seal_mapped'],
    }
  ),
  makeV12SurveyNode(
    'node_v12_m19_palaces_survey',
    'xii_m19_dark_stone_palaces',
    '测绘十大石殿道则差异',
    '记下十座黑暗石殿各自的护卫体系与本源流向。',
    '十殿分别连接高阳至夔荒十位始祖的古棺位置。',
    { plotFlags: ['flag_v12_m19_palaces_mapped'] }
  ),
  makeV12CoreDepthNode(
    'node_v12_m19_palace_anomaly_array',
    'xii_m19_dark_stone_palaces',
    '核心外围 · 石殿异常规则矢谱标定',
    '结合石殿护卫体系与要塞封锁阵网，完成高原核心外围异常规则双点印证。',
    '核心外围第一层探查闭环！十座石殿的异化波谱与外围封锁线合一，正式开启通往高原核心深层（XII-20/21）与古地府归流印证的前路。',
    {
      requiredAuthority: 'P5',
      observationDurationSec: 18,
      requiredNodes: ['node_v12_m19_palaces_survey', 'node_v12_m18_perimeter_seal_telemetry'],
      plotFlags: ['flag_v12_core_l1_anomaly_calibrated'],
    }
  ),
  makeV12SurveyNode(
    'node_v12_m20_revival_circuit_study',
    'xii_m20_ancestor_slumber_court',
    '破译始祖沉眠原初滋养回路',
    '在始祖沉眠之庭查明十祖与原初物质之间「死亡—回流—重聚」的回路结构。',
    '你正式拼接完成关键研究【破解始祖复活机制】，距真结局破源仅一步之遥！',
    { plotFlags: ['flag_v12_revival_mechanism_cracked'] }
  ),
  makeV12CoreDepthNode(
    'node_v12_m20_coffin_reunion_dissection',
    'xii_m20_ancestor_slumber_court',
    '始祖沉眠庭 · 十棺原初输液脉管与骨灰重聚剖解',
    '顶着高原腹地高压侵蚀耗时 25 秒，实地剖解古棺阵中「残骸—原初输液管—骨灰凝核」三段重聚结构，取得主线独立复活研究实证。',
    '你直接从十口沉眠古棺的输液脉管中测出了骨灰重聚的完整物理链路！即便未涉足古地府暗线，复活机制研究也已取得主线级独立闭环凭证。',
    {
      category: 'main',
      requiredAuthority: 'P6',
      observationDurationSec: 25,
      requiredNodes: ['node_v12_m20_revival_circuit_study'],
      plotFlags: ['flag_v12_m20_coffin_dissected'],
    }
  ),
  makeV12SurveyNode(
    'node_v12_m21_consciousness_spectrum',
    'xii_m21_plateau_consciousness_abyss',
    '测绘高原朦胧意识波谱',
    '系统分析高原深渊聚合意识对祭坛修复和始祖复活的干预规律。',
    '高原深渊意识频谱记录完成，已可与 XII-20 复活回路交叉互证以定位核心断脉（若已探古地府暗线亦可额外印证）！',
    { plotFlags: ['flag_v12_plateau_consciousness_studied', 'flag_v12_altar_nodes_located'] }
  ),
  makeV12CoreDepthNode(
    'node_v12_m21_deep_vein_cross_verify',
    'xii_m21_plateau_consciousness_abyss',
    '核心深层 · 回流与沉渊双极互证',
    '将外围 L1 标定数据、沉眠之庭复活回路与意识深渊波谱交叉核验，确认核心断脉所在（不要求古地府支线前置）。',
    '主线核心线索终于在同一坐标重合！原初回路与高原意识深渊实为同源共震，核心断脉区域（第三层）测绘权限随之明晰。',
    {
      requiredAuthority: 'P6',
      observationDurationSec: 20,
      requiredNodes: [
        'node_v12_m20_revival_circuit_study',
        'node_v12_m21_consciousness_spectrum',
      ],
      requiredFlags: ['flag_v12_core_l1_anomaly_calibrated'],
      plotFlags: ['flag_v12_core_l2_cross_verified'],
    }
  ),
  makeV12CoreDepthNode(
    'node_v12_m21_severed_vein_topology',
    'xii_m21_plateau_consciousness_abyss',
    '核心断脉区域 · 断脉坐标与封锁枢纽测绘',
    '以 P7 权能深入高原核心断脉区域，完整记录核心网络结构、断脉节点与外围封锁枢机（止步于破网前夕，不提前惊动终极祭坛）。',
    '断脉枢纽的完整结构图已铭刻于核心研究档案，后续高阶突破与祭坛外围通行再无阻塞；然终极破源仍待聚齐先贤印记与十祖试炼。',
    {
      requiredAuthority: 'P7',
      observationDurationSec: 25,
      requiredNodes: ['node_v12_m21_deep_vein_cross_verify'],
      requiredFlags: ['flag_v12_core_l2_cross_verified'],
      plotFlags: ['flag_v12_core_l3_severed_vein_mapped'],
    }
  ),

  // Chapter 7: Dark Altar (XII-22 ~ XII-24)
  makeV12SurveyNode(
    'node_v12_m22_sage_assembly_altar',
    'xii_m22_myriad_ancestor_altar_periphery',
    '外围共鸣阵·集结先贤印记',
    '在万祖祭坛外围布下护道共振阵基，清整开战前状态（本区随时自由出入）。',
    '无论选择强攻破源还是共鸣先贤投影，此地阵基皆已就绪。',
    { plotFlags: ['flag_v12_m22_altar_prep_done'] }
  ),
  makeV12SurveyNode(
    'node_v12_m23_revival_trace_verify',
    'xii_m23_ten_ancestor_oblivion_hall',
    '十祖寂灭殿·观测始祖复生回流轨迹',
    '跟踪高阳至夔荒被击退后的灰雾回流通道，精确标定 XII-24 四枚本源节点坐标。',
    '一切回流路线均指向前方【原初终极祭坛】中央的四枚骨灰本源节点！',
    { plotFlags: ['flag_v12_m23_revival_traced'] }
  ),
  makeV12SurveyNode(
    'node_v12_m24_coffin_ash_probe',
    'xii_m24_primordial_ultimate_altar',
    '观测铜棺残片与意识干预阻断点',
    '在主动触发最终决战前先行探明高原意识阻断位点（绝不触发自动锁死或误战三世铜棺之主）。',
    '四枚本源节点坐标已悉数锁定；只待主动开启【最终祭坛决战】便可一决终局！',
    { plotFlags: ['flag_v12_consciousness_interference_blocked'] }
  ),

  // Ancient Netherworld Hidden Chain (XII-H01 ~ XII-H04)
  makeV12SurveyNode(
    'node_v12_h01_gate_survey',
    'xii_h01_netherworld_ancient_gate',
    '勘破幽冥古门异常轮回岔道',
    '记录古地府截留诸天残魂分流向黑暗通道的门印规制。',
    '确认古地府乃大祭隐秘副道，独立成链、毫不阻塞诸天主通道。',
    { category: 'side', plotFlags: ['flag_v12_h01_gate_checked'] }
  ),
  makeV12SurveyNode(
    'node_v12_h02_legion_roster',
    'xii_h02_dead_heavenly_city',
    '调阅亡者天城大祭兵册',
    '翻查古地府调度历代诡异军团前往诸天的原始玉简档案。',
    '获得确凿历史成果，还原黑暗大祭多线并进的兵力编排。',
    { category: 'side', plotFlags: ['flag_v12_h02_roster_copied'] }
  ),
  makeV12SurveyNode(
    'node_v12_h03_transport_pipeline',
    'xii_h03_corpse_transport_passage',
    '追踪尸骸转运暗渠与原初回流',
    '勘验战死强敌尸骸如何顺着转运暗渠回流至高原重塑。',
    '原初转运管线与十祖复活回路严丝合缝，为你呈上辅助铁证。',
    { category: 'side', plotFlags: ['flag_v12_h03_pipeline_traced'] }
  ),
  makeV12SurveyNode(
    'node_v12_h04_decode_revival_proof',
    'xii_h04_samsara_source_chamber',
    '破译轮回源室·始祖复活铁证',
    '完成古地府解谜获取《轮回破妄印》，圆满收束《地府轮回·大祭遗痕》。',
    '此铁证并非真结局唯一前置，却令你在最终祭坛破源之战中如虎添翼！',
    {
      category: 'side',
      actionType: 'puzzle_trial',
      puzzleId: 'puz_v12_netherworld_archive_decode',
      plotFlags: ['flag_v12_netherworld_chain_complete'],
    }
  ),
  makeV12CoreDepthNode(
    'node_v12_h04_netherworld_core_conduit',
    'xii_h04_samsara_source_chamber',
    '古地府暗线归流 · 轮回残账并入核心脉图',
    '将 H01–H04 全链实证与轮回镇魂帝遗留密钥并入高原核心研究档案，反哺第六篇核心深层推演。',
    '古地府历经数个纪元建立的尸骸回流账册，竟与高原核心石殿下的原初脉管首尾相衔；暗线铁证正式回归主线，成为解锁 P7 断脉区域的关键凭证！',
    {
      category: 'side',
      requiredAuthority: 'P6',
      observationDurationSec: 20,
      requiredNodes: [
        'node_v12_h01_gate_survey',
        'node_v12_h02_legion_roster',
        'node_v12_h03_transport_pipeline',
        'node_v12_h04_decode_revival_proof',
        'node_v12_m19_palace_anomaly_array',
      ],
      requiredDefeatedBossId: 'v12_boss_netherworld_sovereign',
      requiredFlags: ['flag_v12_netherworld_evidence_verified'],
      plotFlags: ['flag_v12_netherworld_returned_to_core'],
    }
  ),
  ...soulRiverNodes.filter(n => !n.rewards.randomStatBonusPct),
  ...tombCryptNodes,
  ...fourPolesNodes,
];

// =========================================================================
// 8. Volume 12 Quests (Mainline across 7 Chapters + Ancient Netherworld Chain)
// =========================================================================

export const VOLUME12_QUESTS: QuestDefinition[] = [
  // Ch1 Soul River
  {
    id: 'q_v12_ch1_01_wan_hun_ferry',
    title: '第十二卷·魂河渡口初探',
    type: 'main',
    chapter: 1,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_ferry_watcher',
    requiredMapId: 'xii_m01_wan_hun_ferry',
    description: '调查【XII-01 万魂渡口】摆渡人异常并剿灭 2 名渡口残魂兵，迈出魂河探索第一步。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m01_ferry_anomaly', targetName: '调查万魂渡口异常', required: 1 },
      { type: 'kill', targetId: 'v12_mob_soul_river_spirit', targetName: '击败渡口残魂兵', required: 2 },
    ],
    rewards: {
      copper: 3000000,
      items: [{ itemId: 'mat_v12_soul_sand', count: 3 }],
    },
  },
  {
    id: 'q_v12_ch1_02_jiu_qu_river',
    title: '九曲沉魂·无始断后遗痕',
    type: 'main',
    chapter: 1,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_ferry_watcher',
    prereqQuestId: 'q_v12_ch1_01_wan_hun_ferry',
    requiredMapId: 'xii_m02_jiu_qu_soul_river',
    description: '深入【XII-02 九曲沉魂河】，收复无始断剑残痕先贤印记、破解九曲回流阵并击败诡异摆渡使。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m02_wushi_sword_trace', targetName: '寻访无始断剑残痕', required: 1 },
      { type: 'kill', targetId: 'v12_elite_soul_ferry_envoy', targetName: '击败诡异摆渡使', required: 1 },
      { type: 'explore', targetId: 'node_v12_m02_jiuqu_return_array', targetName: '沉魂回流阵', required: 1 },
    ],
    rewards: {
      copper: 4000000,
      items: [{ itemId: 'pill_v12_clear_origin_elixir', count: 1 }],
    },
  },
  {
    id: 'q_v12_ch1_03_counterflow_abyss',
    title: '魂河终局·击破逆流古阵',
    type: 'main',
    chapter: 1,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_ferry_watcher',
    prereqQuestId: 'q_v12_ch1_02_jiu_qu_river',
    requiredMapId: 'xii_m03_counterflow_abyss',
    description: '校准关闭【XII-03 逆流古阵渊】古阵阵眼、切断分流枢纽并击败【魂河守御仙帝】，贯通第一条主通道。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m03_counterflow_array', targetName: '破除逆流古阵', required: 1 },
      { type: 'boss', targetId: 'v12_boss_soul_river_emperor', targetName: '击败魂河守御仙帝', required: 1 },
      { type: 'explore', targetId: 'node_v12_m03_array_control_hub', targetName: '古阵控制枢纽', required: 1 },
    ],
    rewards: {
      copper: 6000000,
      techniqueId: 'tech_immortal_sutra',
      plotFlags: ['flag_v12_ch1_channel_complete'],
    },
  },

  // Ch2 Emperor Tomb
  {
    id: 'q_v12_ch2_01_burial_waste',
    title: '第十二卷·葬帝荒原勘测',
    type: 'main',
    chapter: 2,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_ferry_watcher',
    requiredMapId: 'xii_m04_emperor_burial_waste',
    description: '与魂河并行推进第二主通道：前往【XII-04 葬帝荒原】勘测古骸年代并清理葬土尸傀。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m04_tomb_survey', targetName: '勘测葬帝荒原尸骸', required: 1 },
      { type: 'kill', targetId: 'v12_mob_tomb_corpse_puppet', targetName: '击败葬土尸傀', required: 2 },
    ],
    rewards: {
      copper: 3500000,
      items: [{ itemId: 'mat_v12_burial_iron', count: 3 }],
    },
  },
  {
    id: 'q_v12_ch2_02_emperor_mausoleum',
    title: '万帝沉眠·识破帝陵幻梦',
    type: 'main',
    chapter: 2,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_ferry_watcher',
    prereqQuestId: 'q_v12_ch2_01_burial_waste',
    requiredMapId: 'xii_m05_myriad_emperor_mausoleum',
    description: '于【XII-05 万帝沉眠陵】稳住心神抵抗幻梦并击败尸道诡异仙王。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m05_illusion_guard', targetName: '解析帝陵幻梦', required: 1 },
      { type: 'kill', targetId: 'v12_elite_tomb_corpse_king', targetName: '击败尸道诡异仙王', required: 1 },
      { type: 'explore', targetId: 'node_v12_m05_three_coffin_seal', targetName: '三棺封印阵', required: 1 },
    ],
    rewards: {
      copper: 4500000,
      items: [{ itemId: 'pill_v12_clear_origin_elixir', count: 1 }],
    },
  },
  {
    id: 'q_v12_ch2_03_coffin_cavern',
    title: '葬坑终局·段德留话与守棺战',
    type: 'main',
    chapter: 2,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_duande_remnant',
    prereqQuestId: 'q_v12_ch2_02_emperor_mausoleum',
    requiredMapId: 'xii_m06_black_coffin_sacrifice_cavern',
    description: '在【XII-06 黑棺献祭窟】接取段德残魂提示并击败【葬坑守棺仙帝】，贯通第二条主通道。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m06_duande_counsel', targetName: '对话段德残魂', required: 1 },
      { type: 'boss', targetId: 'v12_boss_tomb_coffin_emperor', targetName: '击败葬坑守棺仙帝', required: 1 },
      { type: 'explore', targetId: 'node_v12_m06_revival_altar_hub', targetName: '回生祭阵枢纽', required: 1 },
    ],
    rewards: {
      copper: 7000000,
      plotFlags: ['flag_v12_ch2_channel_complete'],
    },
  },

  // Ch3 Four Poles
  {
    id: 'q_v12_ch3_01_east_pole',
    title: '第十二卷·东极沉星地脉',
    type: 'main',
    chapter: 3,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_ferry_watcher',
    requiredMapId: 'xii_m07_east_pole_sunken_star',
    description: '探索第三主通道【XII-07 东极沉星土】，测绘诸天本源抽取端口并击溃地脉诡傀。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m07_east_pole_flow', targetName: '测绘东极地脉流向', required: 1 },
      { type: 'kill', targetId: 'v12_mob_pole_vein_puppet', targetName: '击败地脉诡傀', required: 2 },
    ],
    rewards: {
      copper: 4000000,
      items: [{ itemId: 'mat_v12_star_vein_gold', count: 3 }],
    },
  },
  {
    id: 'q_v12_ch3_02_four_poles_plain',
    title: '四极断界·纪元大祭预警',
    type: 'main',
    chapter: 3,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_ferry_watcher',
    prereqQuestId: 'q_v12_ch3_01_east_pole',
    requiredMapId: 'xii_m08_four_poles_broken_plain',
    description: '在【XII-08 四极断界原】校准四极锁链并斩杀不祥道祖。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m08_epoch_warning', targetName: '观摩纪元大祭预警', required: 1 },
      { type: 'kill', targetId: 'v12_elite_pole_ominous_dao', targetName: '击败不祥道祖', required: 1 },
      { type: 'explore', targetId: 'node_v12_m08_four_poles_coord_array', targetName: '四极坐标阵', required: 1 },
    ],
    rewards: {
      copper: 5500000,
      items: [{ itemId: 'pill_v12_clear_origin_elixir', count: 1 }],
    },
  },
  {
    id: 'q_v12_ch3_03_prison_pillar',
    title: '四极终局·斩链开高原裂隙',
    type: 'main',
    chapter: 3,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_ferry_watcher',
    prereqQuestId: 'q_v12_ch3_02_four_poles_plain',
    requiredMapId: 'xii_m09_prison_pillar_abyss',
    description: '在【XII-09 镇狱天柱渊】同步斩断四根地脉锁链并击败【四极镇狱仙帝】，完成第三主通道！',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m09_sever_four_chains', targetName: '斩断四根地脉锁链', required: 1 },
      { type: 'boss', targetId: 'v12_boss_four_poles_emperor', targetName: '击败四极镇狱仙帝', required: 1 },
      { type: 'explore', targetId: 'node_v12_m09_four_poles_law_hub', targetName: '四极法则枢纽', required: 1 },
    ],
    rewards: {
      copper: 8000000,
      plotFlags: ['flag_v12_ch3_channel_complete'],
    },
  },

  // Ch4 Plateau Periphery (unlocked ONLY when ALL 3 main channels are done!)
  {
    id: 'q_v12_ch4_01_grey_fog',
    title: '高原外围·踏足灰雾边境',
    type: 'main',
    chapter: 4,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    requiredMapId: 'xii_m10_grey_fog_border',
    description: '三条主通道皆已贯通！正式踏入【XII-10 灰雾边境】，观测原初灰雾并迎战灰雾诡卒。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m10_grey_fog_observation', targetName: '完成灰雾边境初测', required: 1 },
      { type: 'kill', targetId: 'v12_mob_grey_fog_trooper', targetName: '击败灰雾诡卒', required: 2 },
    ],
    rewards: {
      copper: 9000000,
      items: [{ itemId: 'eq_v12_t1_grey_mist_armor', count: 1 }],
    },
  },
  {
    id: 'q_v12_ch4_02_war_plain',
    title: '万古祭战·复生诡异考证',
    type: 'main',
    chapter: 4,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch4_01_grey_fog',
    requiredMapId: 'xii_m11_eternal_sacrifice_war_plain',
    description: '于【XII-11 万古祭战原】考证黑暗大祭周期并击败复生诡异仙王。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m11_sacrifice_cycle_audit', targetName: '考证大祭周期战痕', required: 1 },
      { type: 'kill', targetId: 'v12_elite_reviving_xianwang', targetName: '击败复生诡异仙王', required: 1 },
    ],
    rewards: {
      copper: 10000000,
      items: [{ itemId: 'mat_v12_grey_fog_wood', count: 4 }],
    },
  },
  {
    id: 'q_v12_ch4_03_samsara_sea',
    title: '纪元轮回·叶凡狠人帝关残影',
    type: 'main',
    chapter: 4,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch4_02_war_plain',
    requiredMapId: 'xii_m12_era_samsara_sea',
    description: '于【XII-12 纪元轮回海】见证叶凡与狠人逆乱时空投影、获取【帝关·石昊】感悟并击败【万古祭战诡异仙帝】。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m12_yefan_henren_and_diguan', targetName: '参悟叶凡狠人与帝关投影', required: 1 },
      { type: 'boss', targetId: 'v12_boss_periphery_war_emperor', targetName: '击败万古祭战诡异仙帝', required: 1 },
    ],
    rewards: {
      copper: 12000000,
      techniqueId: 'tech_eternal_immortality',
      items: [{ itemId: 'pill_v12_pure_lotus_dew', count: 1 }],
    },
  },
  {
    id: 'q_v12_ch4_04_huang_projection',
    title: '外围终局·荒帝独战八祖实证',
    type: 'main',
    chapter: 4,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch4_03_samsara_sea',
    requiredMapId: 'xii_m13_huang_solitary_battle_ruins',
    description: '踏入【XII-13 荒帝独战遗址】见证百万年投影、录下始祖灰雾重组实证，开启高原缓冲地带！',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m13_huang_solitary_projection', targetName: '见证荒独战八祖投影', required: 1 },
    ],
    rewards: {
      copper: 15000000,
      techniqueId: 'tech_tahua_free_method',
      plotFlags: ['flag_v12_ch4_periphery_complete'],
    },
  },

  // Ch5 Plateau Buffer (Ten Fiends + Anlan 2-phase)
  {
    id: 'q_v12_ch5_01_infection_plain',
    title: '缓冲地带·压制首批堕化十凶',
    type: 'main',
    chapter: 5,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch4_04_huang_projection',
    requiredMapId: 'xii_m14_ominous_infection_plain',
    description: '于【XII-14 不祥侵染原】取样 L2 原初样本并击破首批堕化十凶【诡异·九幽獓】【诡异·打神石】。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m14_isolation_sampling', targetName: '完成 L2 原初样本隔离采集', required: 1 },
      { type: 'boss', targetId: 'v12_boss_fiend_nine_nether', targetName: '击败诡异·九幽獓', required: 1 },
      { type: 'boss', targetId: 'v12_boss_fiend_god_stone', targetName: '击败诡异·打神石', required: 1 },
    ],
    rewards: {
      copper: 18000000,
      items: [{ itemId: 'mat_v12_fiend_bone_shard', count: 5 }],
    },
  },
  {
    id: 'q_v12_ch5_02_ten_fiends_domain',
    title: '十凶堕化域·平定中段四凶',
    type: 'main',
    chapter: 5,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch5_01_infection_plain',
    requiredMapId: 'xii_m15_ten_fiends_corruption_domain',
    description: '平定【XII-15 十凶堕化域】天角蚁、鲲鹏、真龙、天凤四座试炼道坛。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m15_fiend_dao_analysis', targetName: '解析十凶大道扭曲', required: 1 },
      { type: 'boss', targetId: 'v12_boss_fiend_horned_ant', targetName: '击败诡异·天角蚁', required: 1 },
      { type: 'boss', targetId: 'v12_boss_fiend_kunpeng', targetName: '击败诡异·鲲鹏', required: 1 },
      { type: 'boss', targetId: 'v12_boss_fiend_true_dragon', targetName: '击败诡异·真龙', required: 1 },
      { type: 'boss', targetId: 'v12_boss_fiend_heavenly_phoenix', targetName: '击败诡异·天凤', required: 1 },
    ],
    rewards: {
      copper: 25000000,
      items: [{ itemId: 'eq_v12_t2_fiends_guard_cloak', count: 1 }],
    },
  },
  {
    id: 'q_v12_ch5_03_anlan_severed_mt',
    title: '祭道断界山·十凶终战与安澜两阶段',
    type: 'main',
    chapter: 5,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch5_02_ten_fiends_domain',
    requiredMapId: 'xii_m16_jidao_severed_mountain',
    description: '平定【XII-16 祭道断界山】终段四位十凶，再相继击败一阶段【仙帝·安澜】与原初蜕变二阶段【祭道·安澜】。',
    objectives: [
      { type: 'boss', targetId: 'v12_boss_fiend_qilin', targetName: '击败诡异·麒麟', required: 1 },
      { type: 'boss', targetId: 'v12_boss_fiend_thunder_emperor', targetName: '击败诡异·雷帝', required: 1 },
      { type: 'boss', targetId: 'v12_boss_fiend_gu', targetName: '击败诡异·蛄', required: 1 },
      { type: 'boss', targetId: 'v12_boss_fiend_nine_leaf_grass', targetName: '击败诡异·九叶剑草', required: 1 },
      { type: 'boss', targetId: 'v12_boss_anlan_xiandi', targetName: '击败一阶段·仙帝安澜', required: 1 },
      { type: 'boss', targetId: 'v12_boss_anlan_jidao', targetName: '击败二阶段·祭道安澜', required: 1 },
      { type: 'explore', targetId: 'node_v12_m16_anlan_mist_record', targetName: '封存安澜投雾转化档案', required: 1 },
    ],
    rewards: {
      copper: 40000000,
      plotFlags: ['flag_v12_ten_fiends_all_cleared', 'flag_v12_ch5_anlan_done'],
    },
  },
  {
    id: 'q_v12_ch5_04_slumber_gate',
    title: '始祖沉眠门庭·启封高原核心',
    type: 'main',
    chapter: 5,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch5_03_anlan_severed_mt',
    requiredMapId: 'xii_m17_ancestor_slumber_gate',
    description: '在【XII-17 始祖沉眠门庭】核验全部十凶与祭道安澜记录，开启第六篇高原核心！',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m17_unseal_core_gate', targetName: '核验启封核心大门', required: 1 },
    ],
    rewards: {
      copper: 45000000,
      plotFlags: ['flag_v12_ch5_buffer_complete'],
    },
  },

  // Ch6 Plateau Core (XII-18 ~ XII-21, free return allowed)
  {
    id: 'q_v12_ch6_01_bastion',
    title: '高原核心·瓦解万帝镇守城',
    type: 'main',
    chapter: 6,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch5_04_slumber_gate',
    requiredMapId: 'xii_m18_myriad_emperor_bastion',
    description: '踏入【XII-18 万帝镇守城】，拆解仙帝军团调令并击溃军团诡异仙王（可随时返回外围/缓冲/古地府整备）。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m18_legion_orders_audit', targetName: '截取万帝军团增幅调令', required: 1 },
      { type: 'kill', targetId: 'v12_mob_core_legion_xianwang', targetName: '击败军团诡异仙王', required: 2 },
    ],
    rewards: {
      copper: 50000000,
      items: [{ itemId: 'mat_v12_core_black_gold', count: 5 }],
    },
  },
  {
    id: 'q_v12_ch6_02_stone_palaces',
    title: '黑暗石殿·清剿始祖亲随护卫',
    type: 'main',
    chapter: 6,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch6_01_bastion',
    requiredMapId: 'xii_m19_dark_stone_palaces',
    description: '清理【XII-19 黑暗石殿群】十座石殿外卫与始祖亲随镇殿仙帝。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m19_palaces_survey', targetName: '测绘十殿道则差异', required: 1 },
      { type: 'boss', targetId: 'v12_boss_core_palace_emperor', targetName: '击败始祖亲随镇殿仙帝', required: 1 },
    ],
    rewards: {
      copper: 65000000,
      items: [{ itemId: 'eq_v12_t3_void_step_greaves', count: 1 }],
    },
  },
  {
    id: 'q_v12_ch6_03_slumber_court',
    title: '始祖沉眠庭·破解复活滋养回路',
    type: 'main',
    chapter: 6,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch6_02_stone_palaces',
    requiredMapId: 'xii_m20_ancestor_slumber_court',
    description: '深入【XII-20 始祖沉眠之庭】查明十座黑石古棺如何凭原初物质无限重聚复生。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m20_revival_circuit_study', targetName: '破译沉眠原初滋养回路', required: 1 },
    ],
    rewards: {
      copper: 80000000,
      plotFlags: ['flag_v12_revival_research_done'],
    },
  },
  {
    id: 'q_v12_ch6_04_consciousness_abyss',
    title: '高原深渊·洞悉聚合意识本源',
    type: 'main',
    chapter: 6,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch6_03_slumber_court',
    requiredMapId: 'xii_m21_plateau_consciousness_abyss',
    description: '于【XII-21 高原意识深渊】完成意识干预规律测绘，打开第七篇献祭诸天黑暗祭坛！',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m21_consciousness_spectrum', targetName: '测绘高原意识波谱', required: 1 },
    ],
    rewards: {
      copper: 100000000,
      plotFlags: ['flag_v12_ch6_core_complete'],
    },
  },
  {
    id: 'q_v12_ch6_05_severed_vein_survey',
    title: '高原核心 · 断脉坐标与封锁枢纽定标',
    type: 'main',
    chapter: 6,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch6_04_consciousness_abyss',
    prereqQuestIds: ['q_v12_ch6_04_consciousness_abyss'],
    requiredMapId: 'xii_m21_plateau_consciousness_abyss',
    requiredPlotFlags: ['flag_v12_core_l2_cross_verified'],
    description: '于 P7 权能下进入高原核心第三层断脉区域，完整测绘断脉结构枢纽并归档核心研究（不提前惊动终极祭坛与 P8 印记会盟）。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m21_severed_vein_topology', targetName: '完成核心断脉坐标测绘', required: 1 },
    ],
    rewards: {
      copper: 0,
      plotFlags: ['flag_v12_core_l3_survey_archived'],
    },
  },

  // Ch7 Dark Altar Endgame (XII-22 ~ XII-24)
  {
    id: 'q_v12_ch7_01_altar_periphery',
    title: '黑暗祭坛·再破护法祭道安澜',
    type: 'main',
    chapter: 7,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch6_04_consciousness_abyss',
    requiredMapId: 'xii_m22_myriad_ancestor_altar_periphery',
    description: '于【XII-22 万祖祭坛外围】整备先贤共鸣阵并再度击溃祭坛护法【祭道·安澜】（本图自由出入）。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m22_sage_assembly_altar', targetName: '整备先贤共鸣阵', required: 1 },
      { type: 'boss', targetId: 'v12_boss_anlan_altar_protector', targetName: '击退护法祭道·安澜', required: 1 },
    ],
    rewards: {
      // CONTENT-05 IMPL-A: copper replaced by pending 本源属性点 entitlement (c05_ledger_q_v12_ch7_01_altar_periphery)
      copper: 0,
      items: [{ itemId: 'pill_v12_pure_lotus_dew', count: 2 }],
    },
  },
  {
    id: 'q_v12_ch7_02_ten_ancestors',
    title: '十祖寂灭殿·迎战十大始祖本体',
    type: 'main',
    chapter: 7,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch7_01_altar_periphery',
    requiredMapId: 'xii_m23_ten_ancestor_oblivion_hall',
    description: '于【XII-23 十祖寂灭殿】压制高阳与压轴始祖夔荒，追踪灰雾重聚轨迹锁定最终祭坛本源。',
    objectives: [
      { type: 'boss', targetId: 'v12_boss_ancestor_01_gaoyang', targetName: '压制诡异始祖·高阳', required: 1 },
      { type: 'boss', targetId: 'v12_boss_ancestor_10_kuihuang', targetName: '压制诡异始祖·夔荒', required: 1 },
      { type: 'explore', targetId: 'node_v12_m23_revival_trace_verify', targetName: '标定祭坛本源坐标', required: 1 },
    ],
    rewards: {
      // CONTENT-05 IMPL-A: copper replaced by pending 本源属性点 entitlement (c05_ledger_q_v12_ch7_02_ten_ancestors)
      copper: 0,
      items: [{ itemId: 'eq_v12_t3_ancestor_crown_armor', count: 1 }],
    },
  },
  {
    id: 'q_v12_ch7_03_ultimate_altar_finale',
    title: '终极破源·原初终极祭坛决战',
    type: 'main',
    chapter: 7,
    modId: MOD_ID,
    giverNpcId: 'npc_v12_plateau_envoy',
    prereqQuestId: 'q_v12_ch7_02_ten_ancestors',
    requiredMapId: 'xii_m24_primordial_ultimate_altar',
    description: '探明【XII-24 原初终极祭坛】阻断位点，主动触发最终祭坛战，重创高原意识并彻底斩断始祖复活根基！',
    objectives: [
      { type: 'explore', targetId: 'node_v12_m24_coffin_ash_probe', targetName: '探明祭坛本源干预点', required: 1 },
      { type: 'boss', targetId: 'v12_boss_plateau_consciousness', targetName: '打破高原意识本源护盾', required: 1 },
    ],
    rewards: {
      // CONTENT-05 IMPL-A: copper replaced by pending 本源属性点 entitlement (c05_ledger_q_v12_ch7_03_ultimate_altar_finale)
      copper: 0,
      plotFlags: ['flag_v12_ch7_altar_climax_done'],
    },
  },

  // Ancient Netherworld Hidden Storyline 《地府轮回·大祭遗痕》(Completely independent!)
  {
    id: 'q_v12_h01_netherworld_gate',
    title: '古地府·《地府轮回·大祭遗痕》序',
    type: 'side',
    modId: MOD_ID,
    giverNpcId: 'npc_v12_netherworld_scribe',
    requiredMapId: 'xii_h01_netherworld_ancient_gate',
    description: '独立探索古地府第一站【XII-H01 幽冥古门】，记录异常轮回岔口（绝不阻塞任何主线与真结局）。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_h01_gate_survey', targetName: '勘破幽冥古门异常岔道', required: 1 },
      { type: 'kill', targetId: 'v12_mob_netherworld_trooper', targetName: '击败幽冥诡卒', required: 2 },
    ],
    rewards: {
      copper: 4000000,
      items: [{ itemId: 'pill_v12_clear_origin_elixir', count: 1 }],
    },
  },
  {
    id: 'q_v12_h02_dead_city',
    title: '亡者天城·调兵名册考证',
    type: 'side',
    modId: MOD_ID,
    giverNpcId: 'npc_v12_netherworld_scribe',
    prereqQuestId: 'q_v12_h01_netherworld_gate',
    requiredMapId: 'xii_h02_dead_heavenly_city',
    description: '探查【XII-H02 亡者天城】，梳理历代大祭兵团外派档案。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_h02_legion_roster', targetName: '调阅亡者天城兵册', required: 1 },
    ],
    rewards: {
      copper: 6000000,
      plotFlags: ['flag_v12_h02_history_recorded'],
    },
  },
  {
    id: 'q_v12_h03_transport_passage',
    title: '尸骸转运道·追踪原初暗渠',
    type: 'side',
    modId: MOD_ID,
    giverNpcId: 'npc_v12_netherworld_scribe',
    prereqQuestId: 'q_v12_h02_dead_city',
    requiredMapId: 'xii_h03_corpse_transport_passage',
    description: '在【XII-H03 尸骸转运道】核实始祖骸骨与原初残渣回收路径。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_h03_transport_pipeline', targetName: '追踪转运暗渠', required: 1 },
    ],
    rewards: {
      copper: 8000000,
      items: [{ itemId: 'mat_v12_primordial_l1_fragment', count: 3 }],
    },
  },
  {
    id: 'q_v12_h04_samsara_source',
    title: '轮回源室·古地府隐藏线终章',
    type: 'side',
    modId: MOD_ID,
    giverNpcId: 'npc_v12_netherworld_scribe',
    prereqQuestId: 'q_v12_h03_transport_passage',
    requiredMapId: 'xii_h04_samsara_source_chamber',
    description: '破译【XII-H04 轮回源室】档案并击败【古地府·轮回镇魂帝】，获得始祖复活历史铁证！',
    objectives: [
      { type: 'explore', targetId: 'node_v12_h04_decode_revival_proof', targetName: '破译始祖复活铁证', required: 1 },
      { type: 'boss', targetId: 'v12_boss_netherworld_sovereign', targetName: '击败古地府·轮回镇魂帝', required: 1 },
    ],
    rewards: {
      copper: 15000000,
      plotFlags: ['flag_v12_netherworld_evidence_found'],
    },
  },
  {
    id: 'q_v12_h04_core_return',
    title: '古地府暗线归流 · 轮回铁证并入核心',
    type: 'side',
    modId: MOD_ID,
    giverNpcId: 'npc_v12_netherworld_scribe',
    prereqQuestId: 'q_v12_h04_samsara_source',
    requiredMapId: 'xii_h04_samsara_source_chamber',
    requiredPlotFlags: ['flag_v12_netherworld_evidence_verified', 'flag_v12_core_l1_anomaly_calibrated'],
    description: '将古地府 H01–H04 全线档案与轮回源室实证并入高原核心脉图，解锁【幽冥归流戒】【镇祖定岳印】与归流实惠（可选支线，不阻塞 P7 主线）。',
    objectives: [
      { type: 'explore', targetId: 'node_v12_h04_netherworld_core_conduit', targetName: '轮回残账并入核心脉图', required: 1 },
    ],
    rewards: {
      copper: 30000000,
      items: [
        { itemId: 'pill_v12_pure_lotus_dew', count: 2 },
        { itemId: 'mat_v12_dao_trace_residue', count: 3 },
      ],
      plotFlags: ['flag_v12_netherworld_core_quest_returned'],
    },
  },
  ...soulRiverQuests,
  ...tombCryptQuests,
  ...fourPolesQuests,
];

// =========================================================================
// 9. Historical Clues & Achievements
// =========================================================================

export const VOLUME12_HISTORICAL_CLUES: HistoricalClueDefinition[] = [
  {
    id: 'clue_v12_soul_river_tribute',
    title: '第十二卷 · 魂河献祭逆流实证',
    eraId: 'luan_gu_sea_of_realms',
    mapId: 'xii_m02_jiu_qu_soul_river',
    minRealmIndex: 29,
    shortHint: '魂河深处的诸天残魂逆流轨迹异样。',
    discoveryText: '魂河并非单纯阴间长河，而是诸天万域生灵本源逆流上供诡异高原的三主道之一。',
    relatedCharacterIds: ['char_wushi_emperor'],
    grantsPlotFlag: 'flag_v12_m02_flow_verified',
    rewardCultivationXp: 0,
    modId: MOD_ID,
  },
  {
    id: 'clue_v12_netherworld_revival_proof',
    title: '古地府密录 · 《地府轮回·大祭遗痕》',
    eraId: 'luan_gu_sea_of_realms',
    mapId: 'xii_h04_samsara_source_chamber',
    minRealmIndex: 29,
    shortHint: '古地府最深处残留大祭调度与转运暗渠印记。',
    discoveryText: '始祖陨灭后经古地府暗渠回收并依骨灰重聚之历史铁证（显著折减最终破源难度）。',
    relatedCharacterIds: ['char_duan_de'],
    grantsPlotFlag: 'flag_v12_netherworld_chain_complete',
    rewardCultivationXp: 0,
    modId: MOD_ID,
  },
  {
    id: 'clue_v12_huang_eight_ancestors_truth',
    title: '第十二卷 · 荒帝独战八祖重组之谜',
    eraId: 'luan_gu_sea_of_realms',
    mapId: 'xii_m13_huang_solitary_battle_ruins',
    minRealmIndex: 29,
    shortHint: '高原外围尽头回荡着他化自在法独战八祖的剑意残响。',
    discoveryText: '荒天帝以他化自在连碎始祖肉身仍见其于灰雾重生，揭示“斩断高原根基方能真终结”。',
    relatedCharacterIds: ['char_shi_hao'],
    grantsPlotFlag: 'flag_v12_m13_huang_viewed',
    rewardCultivationXp: 0,
    modId: MOD_ID,
  },
];

export const VOLUME12_ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'ach_v12_three_channels_done',
    title: '三道合流 · 直面高原',
    description: '全部贯通魂河、天帝葬坑、四极浮土三条主通道，踏入诡异高原外围。',
    category: 'collection',
    conditionText: '全部贯通三条主通道（XII-03 / XII-06 / XII-09）',
    rewardCopper: 20000000,
    rewardAttrPoints: 50,
    modId: MOD_ID,
  },
  {
    id: 'ach_v12_netherworld_archive',
    title: '地府破妄 · 大祭遗痕',
    description: '独立完成古地府隐藏线《地府轮回·大祭遗痕》（XII-H01 ~ XII-H04）。',
    category: 'collection',
    conditionText: '破译轮回源室档案并击败古地府·轮回镇魂帝',
    rewardCopper: 25000000,
    rewardAttrPoints: 60,
    modId: MOD_ID,
  },
  {
    id: 'ach_v12_ten_fiends_and_anlan',
    title: '断界斩凶 · 祭道安澜',
    description: '平定缓冲地带十位堕化太古十凶，并击败一/二阶段安澜。',
    category: 'combat',
    conditionText: '击败十位堕化十凶与一/二阶段安澜',
    rewardCopper: 50000000,
    rewardAttrPoints: 100,
    modId: MOD_ID,
  },
  {
    id: 'ach_v12_true_ending_shatter_origin',
    title: '重创本源 · 寂灭十祖',
    description: '达成第十二卷真结局：击碎四枚祭坛本源节点、彻底终结十大始祖并开启【三世铜棺之主】挑战前置。',
    category: 'combat',
    conditionText: '达成第十二卷真结局',
    rewardCopper: 200000000,
    rewardAttrPoints: 300,
    modId: MOD_ID,
  },
];

// =========================================================================
// Stage XII-BATCH3-3A1: Dao Trace (0..150) & Three Research Tracks (0..100%)
// Centralized, Auditable Natural Progression Configuration Tables
// =========================================================================

export type Volume12DaoTraceSourceCategory =
  | 'exploration_node'
  | 'puzzle'
  | 'quest'
  | 'main_channel'
  | 'boss_victory';

export type Volume12RewardTriggerType = 'node' | 'puzzle' | 'quest' | 'plot_flag' | 'boss';

export interface Volume12DaoTraceRewardSource {
  id: string;
  category: Volume12DaoTraceSourceCategory;
  amount: number;
  triggerType: Volume12RewardTriggerType;
  triggerTargetId: string;
  oneTime: true;
  chapterOrStage: string;
  mapId?: string;
  label: string;
}

/**
 * 集中、可审计的第十二卷道痕奖励配置表（合计精确 150，覆盖全部 28 图、3 主通道、3 解谜、核心任务与关键首杀 Boss）。
 * 严禁由普通重复怪物/重复刷 Boss 或 UI 任意值绕过。
 */
export const VOLUME12_DAO_TRACE_REWARD_SOURCES: readonly Volume12DaoTraceRewardSource[] = [
  // ---------- 第一篇：魂河（XII-01 ~ XII-03，小计 7） ----------
  { id: 'dao_node_m01', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_m01_ferry_anomaly', oneTime: true, chapterOrStage: '第一篇·魂河（仙帝三道沉淀）', mapId: 'xii_m01_wan_hun_ferry', label: '万魂渡口摆渡异象勘察' },
  { id: 'dao_node_m02', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_m02_wushi_sword_trace', oneTime: true, chapterOrStage: '第一篇·魂河（仙帝三道沉淀）', mapId: 'xii_m02_jiu_qu_soul_river', label: '九曲沉魂河·无始断剑残痕' },
  { id: 'dao_node_m03', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_m03_counterflow_array', oneTime: true, chapterOrStage: '第一篇·魂河（仙帝三道沉淀）', mapId: 'xii_m03_counterflow_abyss', label: '逆流古阵渊·阵眼破除' },
  { id: 'dao_puz_m03', category: 'puzzle', amount: 1, triggerType: 'puzzle', triggerTargetId: 'puz_v12_soul_counterflow_array', oneTime: true, chapterOrStage: '第一篇·魂河（仙帝三道沉淀）', mapId: 'xii_m03_counterflow_abyss', label: '解谜·魂河三阶逆流阵眼校准' },
  { id: 'dao_boss_soul_river', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_soul_river_emperor', oneTime: true, chapterOrStage: '第一篇·魂河（仙帝三道沉淀）', mapId: 'xii_m03_counterflow_abyss', label: '首破·魂河守御仙帝' },
  { id: 'dao_ch1_complete', category: 'main_channel', amount: 2, triggerType: 'plot_flag', triggerTargetId: 'flag_v12_ch1_channel_complete', oneTime: true, chapterOrStage: '第一篇·魂河贯通（仙帝三道沉淀）', mapId: 'xii_m03_counterflow_abyss', label: '主通道一·魂河全线贯通' },

  // ---------- 第二篇：天帝葬坑（XII-04 ~ XII-06，小计 6） ----------
  { id: 'dao_node_m04', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_m04_tomb_survey', oneTime: true, chapterOrStage: '第二篇·天帝葬坑（仙帝极巅）', mapId: 'xii_m04_emperor_burial_waste', label: '葬帝荒原残冢勘测' },
  { id: 'dao_node_m05', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_m05_illusion_guard', oneTime: true, chapterOrStage: '第二篇·天帝葬坑（仙帝极巅）', mapId: 'xii_m05_myriad_emperor_mausoleum', label: '万帝沉眠陵·幻梦守心' },
  { id: 'dao_node_m06', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_m06_duande_counsel', oneTime: true, chapterOrStage: '第二篇·天帝葬坑（仙帝极巅）', mapId: 'xii_m06_black_coffin_sacrifice_cavern', label: '黑棺献祭窟·段德残魂留话' },
  { id: 'dao_boss_tomb_coffin', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_tomb_coffin_emperor', oneTime: true, chapterOrStage: '第二篇·天帝葬坑（仙帝极巅）', mapId: 'xii_m06_black_coffin_sacrifice_cavern', label: '首破·葬坑守棺仙帝' },
  { id: 'dao_ch2_complete', category: 'main_channel', amount: 2, triggerType: 'plot_flag', triggerTargetId: 'flag_v12_ch2_channel_complete', oneTime: true, chapterOrStage: '第二篇·葬坑贯通（仙帝极巅）', mapId: 'xii_m06_black_coffin_sacrifice_cavern', label: '主通道二·天帝葬坑全线贯通' },

  // ---------- 第三篇：四极浮土（XII-07 ~ XII-09，小计 7；前三篇累计 20） ----------
  { id: 'dao_node_m07', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_m07_east_pole_flow', oneTime: true, chapterOrStage: '第三篇·四极浮土（半步祭道一重）', mapId: 'xii_m07_east_pole_sunken_star', label: '东极沉星土·地脉勘测' },
  { id: 'dao_node_m08', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_m08_epoch_warning', oneTime: true, chapterOrStage: '第三篇·四极浮土（半步祭道一重）', mapId: 'xii_m08_four_poles_broken_plain', label: '四极断界原·纪元预警' },
  { id: 'dao_node_m09', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_m09_sever_four_chains', oneTime: true, chapterOrStage: '第三篇·四极浮土（半步祭道一重）', mapId: 'xii_m09_prison_pillar_abyss', label: '镇狱神柱渊·斩断四极锁链' },
  { id: 'dao_puz_m09', category: 'puzzle', amount: 1, triggerType: 'puzzle', triggerTargetId: 'puz_v12_four_poles_chains', oneTime: true, chapterOrStage: '第三篇·四极浮土（半步祭道一重）', mapId: 'xii_m09_prison_pillar_abyss', label: '解谜·四极镇狱地脉锁链解封' },
  { id: 'dao_boss_four_poles', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_four_poles_emperor', oneTime: true, chapterOrStage: '第三篇·四极浮土（半步祭道一重）', mapId: 'xii_m09_prison_pillar_abyss', label: '首破·四极镇狱仙帝' },
  { id: 'dao_ch3_complete', category: 'main_channel', amount: 2, triggerType: 'plot_flag', triggerTargetId: 'flag_v12_ch3_channel_complete', oneTime: true, chapterOrStage: '第三篇·四极贯通（半步祭道一重）', mapId: 'xii_m09_prison_pillar_abyss', label: '主通道三·四极浮土全线贯通' },

  // ---------- 第四篇：诡异高原外围（XII-10 ~ XII-13，小计 22；累计 42） ----------
  { id: 'dao_node_m10', category: 'exploration_node', amount: 3, triggerType: 'node', triggerTargetId: 'node_v12_m10_grey_fog_observation', oneTime: true, chapterOrStage: '第四篇·高原外围（半步祭道二至三重）', mapId: 'xii_m10_grey_fog_border', label: '灰雾边境观测' },
  { id: 'dao_quest_ch4_01', category: 'quest', amount: 2, triggerType: 'quest', triggerTargetId: 'q_v12_ch4_01_grey_fog', oneTime: true, chapterOrStage: '第四篇·高原外围（半步祭道二至三重）', mapId: 'xii_m10_grey_fog_border', label: '主线·高原外围踏足灰雾边境' },
  { id: 'dao_node_m11', category: 'exploration_node', amount: 3, triggerType: 'node', triggerTargetId: 'node_v12_m11_sacrifice_cycle_audit', oneTime: true, chapterOrStage: '第四篇·高原外围（半步祭道二至三重）', mapId: 'xii_m11_eternal_sacrifice_war_plain', label: '万古祭战原·复生周期考证' },
  { id: 'dao_node_m12', category: 'exploration_node', amount: 4, triggerType: 'node', triggerTargetId: 'node_v12_m12_yefan_henren_and_diguan', oneTime: true, chapterOrStage: '第四篇·高原外围（半步祭道二至三重）', mapId: 'xii_m12_era_samsara_sea', label: '纪元轮回海·叶凡狠人帝关残影' },
  { id: 'dao_boss_periphery', category: 'boss_victory', amount: 3, triggerType: 'boss', triggerTargetId: 'v12_boss_periphery_war_emperor', oneTime: true, chapterOrStage: '第四篇·高原外围（半步祭道二至三重）', mapId: 'xii_m12_era_samsara_sea', label: '首破·万古祭战诡异仙帝' },
  { id: 'dao_quest_ch4_03', category: 'quest', amount: 1, triggerType: 'quest', triggerTargetId: 'q_v12_ch4_03_samsara_sea', oneTime: true, chapterOrStage: '第四篇·高原外围（半步祭道二至三重）', mapId: 'xii_m12_era_samsara_sea', label: '主线·纪元轮回海先贤残影印证' },
  { id: 'dao_node_m13', category: 'exploration_node', amount: 4, triggerType: 'node', triggerTargetId: 'node_v12_m13_huang_solitary_projection', oneTime: true, chapterOrStage: '第四篇·高原外围（半步祭道三重）', mapId: 'xii_m13_huang_solitary_battle_ruins', label: '荒帝独战遗墟·他化自在残响' },
  { id: 'dao_quest_ch4_04', category: 'quest', amount: 3, triggerType: 'quest', triggerTargetId: 'q_v12_ch4_04_huang_projection', oneTime: true, chapterOrStage: '第四篇·高原外围（半步祭道三重）', mapId: 'xii_m13_huang_solitary_battle_ruins', label: '主线·外围终局荒帝独战八祖实证' },

  // ---------- 第五篇：高原缓冲地带（XII-14 ~ XII-17，小计 40；累计 82） ----------
  { id: 'dao_node_m14', category: 'exploration_node', amount: 2, triggerType: 'node', triggerTargetId: 'node_v12_m14_isolation_sampling', oneTime: true, chapterOrStage: '第五篇·缓冲地带（半步祭道四至六重）', mapId: 'xii_m14_ominous_infection_plain', label: '不祥感染原·原初隔离采样' },
  { id: 'dao_node_m15', category: 'exploration_node', amount: 2, triggerType: 'node', triggerTargetId: 'node_v12_m15_fiend_dao_analysis', oneTime: true, chapterOrStage: '第五篇·缓冲地带（半步祭道四至六重）', mapId: 'xii_m15_ten_fiends_corruption_domain', label: '十凶堕化域·道果解析' },
  { id: 'dao_node_m16', category: 'exploration_node', amount: 2, triggerType: 'node', triggerTargetId: 'node_v12_m16_anlan_mist_record', oneTime: true, chapterOrStage: '第五篇·缓冲地带（半步祭道五至六重）', mapId: 'xii_m16_jidao_severed_mountain', label: '祭道断界山·安澜入雾档案' },
  { id: 'dao_node_m17', category: 'exploration_node', amount: 2, triggerType: 'node', triggerTargetId: 'node_v12_m17_unseal_core_gate', oneTime: true, chapterOrStage: '第五篇·缓冲地带（半步祭道六重）', mapId: 'xii_m17_ancestor_slumber_gate', label: '始祖沉眠门庭·启封核心门户' },
  { id: 'dao_boss_fiend_01', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_nine_nether', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道四至六重）', mapId: 'xii_m14_ominous_infection_plain', label: '首破·诡异九幽獓' },
  { id: 'dao_boss_fiend_02', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_god_stone', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道四至六重）', mapId: 'xii_m14_ominous_infection_plain', label: '首破·诡异打神石' },
  { id: 'dao_boss_fiend_03', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_horned_ant', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道四至六重）', mapId: 'xii_m15_ten_fiends_corruption_domain', label: '首破·诡异天角蚁' },
  { id: 'dao_boss_fiend_04', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_kunpeng', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道四至六重）', mapId: 'xii_m15_ten_fiends_corruption_domain', label: '首破·诡异鲲鹏' },
  { id: 'dao_boss_fiend_05', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_true_dragon', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道四至六重）', mapId: 'xii_m15_ten_fiends_corruption_domain', label: '首破·诡异真龙' },
  { id: 'dao_boss_fiend_06', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_heavenly_phoenix', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道四至六重）', mapId: 'xii_m15_ten_fiends_corruption_domain', label: '首破·诡异天凤' },
  { id: 'dao_boss_fiend_07', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_qilin', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道五至六重）', mapId: 'xii_m16_jidao_severed_mountain', label: '首破·诡异麒麟' },
  { id: 'dao_boss_fiend_08', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_thunder_emperor', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道五至六重）', mapId: 'xii_m16_jidao_severed_mountain', label: '首破·诡异雷帝' },
  { id: 'dao_boss_fiend_09', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_gu', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道五至六重）', mapId: 'xii_m16_jidao_severed_mountain', label: '首破·诡异蛄' },
  { id: 'dao_boss_fiend_10', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_fiend_nine_leaf_grass', oneTime: true, chapterOrStage: '第五篇·十凶镇压（半步祭道六重）', mapId: 'xii_m16_jidao_severed_mountain', label: '首破·诡异九叶剑草' },
  { id: 'dao_boss_anlan_p1', category: 'boss_victory', amount: 4, triggerType: 'boss', triggerTargetId: 'v12_boss_anlan_xiandi', oneTime: true, chapterOrStage: '第五篇·安澜一阶段（半步祭道四重）', mapId: 'xii_m16_jidao_severed_mountain', label: '首破·仙帝安澜' },
  { id: 'dao_boss_anlan_p2', category: 'boss_victory', amount: 4, triggerType: 'boss', triggerTargetId: 'v12_boss_anlan_jidao', oneTime: true, chapterOrStage: '第五篇·安澜二阶段（半步祭道六重）', mapId: 'xii_m16_jidao_severed_mountain', label: '首破·祭道安澜' },
  { id: 'dao_quest_ch5_01', category: 'quest', amount: 1, triggerType: 'quest', triggerTargetId: 'q_v12_ch5_01_infection_plain', oneTime: true, chapterOrStage: '第五篇·缓冲地带（半步祭道四重）', mapId: 'xii_m14_ominous_infection_plain', label: '主线·不祥感染原首批十凶清剿' },
  { id: 'dao_quest_ch5_02', category: 'quest', amount: 1, triggerType: 'quest', triggerTargetId: 'q_v12_ch5_02_ten_fiends_domain', oneTime: true, chapterOrStage: '第五篇·缓冲地带（半步祭道五重）', mapId: 'xii_m15_ten_fiends_corruption_domain', label: '主线·十凶堕化域中段破阵' },
  { id: 'dao_quest_ch5_03', category: 'quest', amount: 2, triggerType: 'quest', triggerTargetId: 'q_v12_ch5_03_anlan_severed_mt', oneTime: true, chapterOrStage: '第五篇·缓冲地带（半步祭道六重）', mapId: 'xii_m16_jidao_severed_mountain', label: '主线·祭道断界山十凶与安澜终战' },
  { id: 'dao_quest_ch5_04', category: 'quest', amount: 2, triggerType: 'quest', triggerTargetId: 'q_v12_ch5_04_slumber_gate', oneTime: true, chapterOrStage: '第五篇·缓冲地带（半步祭道六重）', mapId: 'xii_m17_ancestor_slumber_gate', label: '主线·始祖沉眠门庭启封高原核心' },

  // ---------- 第六篇：诡异高原核心（XII-18 ~ XII-21，小计 31；累计 116） ----------
  { id: 'dao_node_m18', category: 'exploration_node', amount: 3, triggerType: 'node', triggerTargetId: 'node_v12_m18_legion_orders_audit', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道七重）', mapId: 'xii_m18_myriad_emperor_bastion', label: '万帝镇守城·调兵令核查' },
  { id: 'dao_quest_ch6_01', category: 'quest', amount: 1, triggerType: 'quest', triggerTargetId: 'q_v12_ch6_01_bastion', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道七重）', mapId: 'xii_m18_myriad_emperor_bastion', label: '主线·万帝镇守城外围贯通' },
  { id: 'dao_node_m19', category: 'exploration_node', amount: 3, triggerType: 'node', triggerTargetId: 'node_v12_m19_palaces_survey', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道七重）', mapId: 'xii_m19_dark_stone_palaces', label: '黑暗石殿·始祖宫阙测绘' },
  { id: 'dao_boss_core_palace', category: 'boss_victory', amount: 4, triggerType: 'boss', triggerTargetId: 'v12_boss_core_palace_emperor', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道七重）', mapId: 'xii_m19_dark_stone_palaces', label: '首破·始祖亲随镇殿仙帝' },
  { id: 'dao_quest_ch6_02', category: 'quest', amount: 1, triggerType: 'quest', triggerTargetId: 'q_v12_ch6_02_stone_palaces', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道七重）', mapId: 'xii_m19_dark_stone_palaces', label: '主线·黑暗石殿群外围闭环' },
  { id: 'dao_node_m20', category: 'exploration_node', amount: 4, triggerType: 'node', triggerTargetId: 'node_v12_m20_revival_circuit_study', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道七至八重）', mapId: 'xii_m20_ancestor_slumber_court', label: '始祖沉眠庭·复活回路解析' },
  { id: 'dao_node_m20_dissect', category: 'exploration_node', amount: 3, triggerType: 'node', triggerTargetId: 'node_v12_m20_coffin_reunion_dissection', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道八重）', mapId: 'xii_m20_ancestor_slumber_court', label: '始祖沉眠庭·古棺复活回路深剖' },
  { id: 'dao_quest_ch6_03', category: 'quest', amount: 3, triggerType: 'quest', triggerTargetId: 'q_v12_ch6_03_slumber_court', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道八重）', mapId: 'xii_m20_ancestor_slumber_court', label: '主线·始祖沉眠庭破解复活回路' },
  { id: 'dao_node_m21', category: 'exploration_node', amount: 4, triggerType: 'node', triggerTargetId: 'node_v12_m21_consciousness_spectrum', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道八重）', mapId: 'xii_m21_plateau_consciousness_abyss', label: '高原深渊·聚合意识频谱测绘' },
  { id: 'dao_quest_ch6_04', category: 'quest', amount: 3, triggerType: 'quest', triggerTargetId: 'q_v12_ch6_04_consciousness_abyss', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道八重）', mapId: 'xii_m21_plateau_consciousness_abyss', label: '主线·高原深渊洞悉聚合意识本源' },
  { id: 'dao_quest_ch6_05', category: 'quest', amount: 2, triggerType: 'quest', triggerTargetId: 'q_v12_ch6_05_severed_vein_survey', oneTime: true, chapterOrStage: '第六篇·高原核心（半步祭道八重）', mapId: 'xii_m21_plateau_consciousness_abyss', label: '主线·P7 断脉坐标与封锁枢纽定标' },

  // ---------- 第七篇：黑暗祭坛与十祖寂灭殿（XII-22 ~ XII-24，小计 34；主线累计 140） ----------
  { id: 'dao_node_m22', category: 'exploration_node', amount: 4, triggerType: 'node', triggerTargetId: 'node_v12_m22_sage_assembly_altar', oneTime: true, chapterOrStage: '第七篇·祭坛外围（半步祭道九重）', mapId: 'xii_m22_myriad_ancestor_altar_periphery', label: '万祖祭坛外围·先贤共鸣备战' },
  { id: 'dao_boss_anlan_altar', category: 'boss_victory', amount: 6, triggerType: 'boss', triggerTargetId: 'v12_boss_anlan_altar_protector', oneTime: true, chapterOrStage: '第七篇·祭坛外围（半步祭道九重）', mapId: 'xii_m22_myriad_ancestor_altar_periphery', label: '首破·祭道安澜（祭坛护法）' },
  { id: 'dao_quest_ch7_01', category: 'quest', amount: 4, triggerType: 'quest', triggerTargetId: 'q_v12_ch7_01_altar_periphery', oneTime: true, chapterOrStage: '第七篇·祭坛外围（半步祭道九重）', mapId: 'xii_m22_myriad_ancestor_altar_periphery', label: '主线·黑暗祭坛再破护法安澜' },
  { id: 'dao_node_m23', category: 'exploration_node', amount: 5, triggerType: 'node', triggerTargetId: 'node_v12_m23_revival_trace_verify', oneTime: true, chapterOrStage: '第七篇·十祖寂灭殿（祭道初成至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '十祖寂灭殿·复生溯源实测' },
  { id: 'dao_boss_anc_01', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_01_gaoyang', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道初成至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖高阳' },
  { id: 'dao_boss_anc_02', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_02_cangyuan', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道初成至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖沧渊' },
  { id: 'dao_boss_anc_03', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_03_moshu', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道初成至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖墨殊' },
  { id: 'dao_boss_anc_04', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_04_qijin', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道初成至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖祁烬' },
  { id: 'dao_boss_anc_05', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_05_huanyou', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道初成至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖桓幽' },
  { id: 'dao_boss_anc_06', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_06_loushang', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道稳固至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖娄殇' },
  { id: 'dao_boss_anc_07', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_07_mingyan', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道稳固至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖冥衍' },
  { id: 'dao_boss_anc_08', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_08_xue', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道稳固至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖胥厄' },
  { id: 'dao_boss_anc_09', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_09_chaoji', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道稳固至深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖晁寂' },
  { id: 'dao_boss_anc_10', category: 'boss_victory', amount: 1, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_10_kuihuang', oneTime: true, chapterOrStage: '第七篇·十祖压制（祭道深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '首压·诡异始祖夔荒' },
  { id: 'dao_quest_ch7_02', category: 'quest', amount: 3, triggerType: 'quest', triggerTargetId: 'q_v12_ch7_02_ten_ancestors', oneTime: true, chapterOrStage: '第七篇·十祖寂灭殿（祭道深耕）', mapId: 'xii_m23_ten_ancestor_oblivion_hall', label: '主线·十祖寂灭殿迎战十大始祖本体' },
  { id: 'dao_node_m24', category: 'exploration_node', amount: 2, triggerType: 'node', triggerTargetId: 'node_v12_m24_coffin_ash_probe', oneTime: true, chapterOrStage: '第七篇·祭坛战前探察（祭道深耕）', mapId: 'xii_m24_primordial_ultimate_altar', label: '原初终极祭坛·骨灰盒外围探察' },

] as const;

export const VOLUME12_DAO_TRACE_SOURCE_MAP: Readonly<Record<string, Volume12DaoTraceRewardSource>> =
  Object.fromEntries(VOLUME12_DAO_TRACE_REWARD_SOURCES.map((entry) => [entry.id, entry]));

/**
 * 只读历史兼容映射（Stage XII-CONTENT-01）：
 * 仅用于在 resolveVerifiedV12AuthorityEvidence / 溢出账本校验中承认旧存档已合法获得的古地府 7 条（10 点）历史道痕，
 * 绝不加入 VOLUME12_DAO_TRACE_REWARD_SOURCES 或 VOLUME12_DAO_TRACE_SOURCE_MAP，新存档完成 H 地图不再发放这些道痕。
 */
export const VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES: readonly Volume12DaoTraceRewardSource[] = [
  { id: 'dao_node_h01', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_h01_gate_survey', oneTime: true, chapterOrStage: '历史兼容·古地府（只读）', mapId: 'xii_h01_netherworld_ancient_gate', label: '古地府幽门勘察（历史兼容）' },
  { id: 'dao_node_h02', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_h02_legion_roster', oneTime: true, chapterOrStage: '历史兼容·古地府（只读）', mapId: 'xii_h02_dead_heavenly_city', label: '亡者天城·调兵名册拓印（历史兼容）' },
  { id: 'dao_node_h03', category: 'exploration_node', amount: 1, triggerType: 'node', triggerTargetId: 'node_v12_h03_transport_pipeline', oneTime: true, chapterOrStage: '历史兼容·古地府（只读）', mapId: 'xii_h03_corpse_transport_passage', label: '尸骸转运道·原初暗渠追踪（历史兼容）' },
  { id: 'dao_node_h04', category: 'exploration_node', amount: 2, triggerType: 'node', triggerTargetId: 'node_v12_h04_decode_revival_proof', oneTime: true, chapterOrStage: '历史兼容·古地府（只读）', mapId: 'xii_h04_samsara_source_chamber', label: '轮回源室·始祖复生铁证破译（历史兼容）' },
  { id: 'dao_puz_h04', category: 'puzzle', amount: 2, triggerType: 'puzzle', triggerTargetId: 'puz_v12_netherworld_archive_decode', oneTime: true, chapterOrStage: '历史兼容·古地府（只读）', mapId: 'xii_h04_samsara_source_chamber', label: '解谜·轮回源室始祖复生档案破译（历史兼容）' },
  { id: 'dao_boss_netherworld', category: 'boss_victory', amount: 2, triggerType: 'boss', triggerTargetId: 'v12_boss_netherworld_sovereign', oneTime: true, chapterOrStage: '历史兼容·古地府（只读）', mapId: 'xii_h04_samsara_source_chamber', label: '首破·古地府轮回镇魂帝（历史兼容）' },
  { id: 'dao_quest_h04', category: 'quest', amount: 1, triggerType: 'quest', triggerTargetId: 'q_v12_h04_samsara_source', oneTime: true, chapterOrStage: '历史兼容·古地府（只读）', mapId: 'xii_h04_samsara_source_chamber', label: '支线·轮回源室古地府隐藏线终章（历史兼容）' },
] as const;

export const VOLUME12_LEGACY_H_DAO_COMPAT_MAP: Readonly<Record<string, Volume12DaoTraceRewardSource>> =
  Object.fromEntries(VOLUME12_LEGACY_H_DAO_COMPAT_SOURCES.map((entry) => [entry.id, entry]));

export interface Volume12ResearchNaturalSource {
  id: string;
  track: Volume12ResearchTrackKey;
  pctGain: number;
  triggerType: Volume12RewardTriggerType;
  triggerTargetId: string;
  oneTime: true;
  phase: 'early_discovery' | 'mid_analysis' | 'late_research' | 'pre_endgame';
  chapterOrStage: string;
  label: string;
}

/**
 * 三条研究自然产出源（探索节点 / 解谜 / 任务 / Boss 首杀）。
 * 与主动耗材研究动作配合，每条研究总计精确 100%，互不串扰。
 */
export const VOLUME12_RESEARCH_NATURAL_SOURCES: readonly Volume12ResearchNaturalSource[] = [
  // ---------- 1. 高原意识研究 consciousnessPct（自然来源合计 95% + 主动终局推演 5% = 100%） ----------
  { id: 'res_con_m10_fog_obs', track: 'consciousness', pctGain: 10, triggerType: 'node', triggerTargetId: 'node_v12_m10_grey_fog_observation', oneTime: true, phase: 'early_discovery', chapterOrStage: '第四篇·灰雾边境', label: '初测高原意志波动' },
  { id: 'res_con_m13_huang_proj', track: 'consciousness', pctGain: 15, triggerType: 'node', triggerTargetId: 'node_v12_m13_huang_solitary_projection', oneTime: true, phase: 'early_discovery', chapterOrStage: '第四篇·荒帝独战遗墟', label: '记录荒帝独战高原意志压迫特征' },
  { id: 'res_con_m18_legion_audit', track: 'consciousness', pctGain: 15, triggerType: 'node', triggerTargetId: 'node_v12_m18_legion_orders_audit', oneTime: true, phase: 'mid_analysis', chapterOrStage: '第六篇·万帝镇守城', label: '解析高原意识调兵层级' },
  { id: 'res_con_m19_palaces_survey', track: 'consciousness', pctGain: 15, triggerType: 'node', triggerTargetId: 'node_v12_m19_palaces_survey', oneTime: true, phase: 'mid_analysis', chapterOrStage: '第六篇·黑暗石殿', label: '测绘黑暗石殿意志覆盖范围' },
  { id: 'res_con_m21_spectrum', track: 'consciousness', pctGain: 15, triggerType: 'node', triggerTargetId: 'node_v12_m21_consciousness_spectrum', oneTime: true, phase: 'late_research', chapterOrStage: '第六篇·高原深渊', label: '测绘聚合意识频谱结构' },
  { id: 'res_con_q_ch6_04', track: 'consciousness', pctGain: 15, triggerType: 'quest', triggerTargetId: 'q_v12_ch6_04_consciousness_abyss', oneTime: true, phase: 'late_research', chapterOrStage: '第六篇·高原深渊终章', label: '建立聚合意识控制机制模型' },
  { id: 'res_con_m24_coffin_probe', track: 'consciousness', pctGain: 10, triggerType: 'node', triggerTargetId: 'node_v12_m24_coffin_ash_probe', oneTime: true, phase: 'pre_endgame', chapterOrStage: '第七篇·原初终极祭坛外围', label: '探查骨灰盒意识修复干扰节点' },

  // ---------- 2. 原初本质研究 primordialPct（自然来源合计 20% + L1/L2 主动耗材研究 80% = 100%） ----------
  { id: 'res_pri_m05_illusion', track: 'primordial', pctGain: 5, triggerType: 'node', triggerTargetId: 'node_v12_m05_illusion_guard', oneTime: true, phase: 'early_discovery', chapterOrStage: '第二篇·万帝沉眠陵', label: '识别原初物质侵染尸骸初期规律' },
  { id: 'res_pri_m14_sampling', track: 'primordial', pctGain: 10, triggerType: 'node', triggerTargetId: 'node_v12_m14_isolation_sampling', oneTime: true, phase: 'early_discovery', chapterOrStage: '第五篇·不祥感染原', label: '原初物质 L1/L2 隔离采样建档' },
  { id: 'res_pri_anlan_jidao', track: 'primordial', pctGain: 5, triggerType: 'boss', triggerTargetId: 'v12_boss_anlan_jidao', oneTime: true, phase: 'pre_endgame', chapterOrStage: '第五篇·祭道断界山', label: '解析祭道安澜高阶原初污染印记' },

  // ---------- 3. 复活机制研究 revivalPct（主线自然 80% + 主线主动 20% = 100%；古地府额外池 40%，双线严格封顶 100%） ----------
  { id: 'res_rev_m06_duande', track: 'revival', pctGain: 5, triggerType: 'node', triggerTargetId: 'node_v12_m06_duande_counsel', oneTime: true, phase: 'early_discovery', chapterOrStage: '第二篇·黑棺献祭窟', label: '段德留话：始祖复生初阶线索' },
  { id: 'res_rev_m11_cycle_audit', track: 'revival', pctGain: 10, triggerType: 'node', triggerTargetId: 'node_v12_m11_sacrifice_cycle_audit', oneTime: true, phase: 'early_discovery', chapterOrStage: '第四篇·万古祭战原', label: '考证万古祭战诡异周期复生' },
  { id: 'res_rev_boss_core_palace', track: 'revival', pctGain: 5, triggerType: 'boss', triggerTargetId: 'v12_boss_core_palace_emperor', oneTime: true, phase: 'mid_analysis', chapterOrStage: '第六篇·黑暗石殿', label: '解析镇殿仙帝残躯回灌古棺供能符纹' },
  { id: 'res_rev_h01_gate', track: 'revival', pctGain: 5, triggerType: 'node', triggerTargetId: 'node_v12_h01_gate_survey', oneTime: true, phase: 'early_discovery', chapterOrStage: '隐藏篇·古地府幽门', label: '古地府幽门复生潮痕勘察' },
  { id: 'res_rev_h03_pipeline', track: 'revival', pctGain: 5, triggerType: 'node', triggerTargetId: 'node_v12_h03_transport_pipeline', oneTime: true, phase: 'early_discovery', chapterOrStage: '隐藏篇·尸骸转运道', label: '追踪尸骸与原初供能暗渠' },
  { id: 'res_rev_h04_decode', track: 'revival', pctGain: 10, triggerType: 'node', triggerTargetId: 'node_v12_h04_decode_revival_proof', oneTime: true, phase: 'mid_analysis', chapterOrStage: '隐藏篇·轮回源室', label: '破译古地府始祖复生铁证' },
  { id: 'res_rev_puz_netherworld', track: 'revival', pctGain: 10, triggerType: 'puzzle', triggerTargetId: 'puz_v12_netherworld_archive_decode', oneTime: true, phase: 'mid_analysis', chapterOrStage: '隐藏篇·轮回源室解谜', label: '解开轮回源室始祖复生档案机关' },
  { id: 'res_rev_m20_circuit', track: 'revival', pctGain: 15, triggerType: 'node', triggerTargetId: 'node_v12_m20_revival_circuit_study', oneTime: true, phase: 'late_research', chapterOrStage: '第六篇·始祖沉眠庭', label: '测绘始祖沉眠庭复活滋养回路' },
  { id: 'res_rev_q_ch6_03', track: 'revival', pctGain: 15, triggerType: 'quest', triggerTargetId: 'q_v12_ch6_03_slumber_court', oneTime: true, phase: 'late_research', chapterOrStage: '第六篇·始祖沉眠庭主线', label: '完成复活滋养回路主线解析' },
  { id: 'res_rev_m20_coffin_dissect', track: 'revival', pctGain: 15, triggerType: 'node', triggerTargetId: 'node_v12_m20_coffin_reunion_dissection', oneTime: true, phase: 'late_research', chapterOrStage: '第六篇·始祖沉眠庭深剖', label: '实地剖解十棺原初输液脉管与骨灰重聚' },
  { id: 'res_rev_m23_trace', track: 'revival', pctGain: 10, triggerType: 'node', triggerTargetId: 'node_v12_m23_revival_trace_verify', oneTime: true, phase: 'pre_endgame', chapterOrStage: '第七篇·十祖寂灭殿', label: '实测十大始祖复生溯源链路' },
  { id: 'res_rev_anc_first_revival', track: 'revival', pctGain: 5, triggerType: 'boss', triggerTargetId: 'v12_boss_ancestor_01_gaoyang', oneTime: true, phase: 'late_research', chapterOrStage: '第七篇·十祖寂灭殿', label: '目击高阳始祖灰雾重聚并取样实证' },
] as const;

export const VOLUME12_RESEARCH_NATURAL_SOURCE_MAP: Readonly<Record<string, Volume12ResearchNaturalSource>> =
  Object.fromEntries(VOLUME12_RESEARCH_NATURAL_SOURCES.map((entry) => [entry.id, entry]));

export interface Volume12ResearchMaterialAction {
  id: string;
  track: Volume12ResearchTrackKey;
  label: string;
  description: string;
  phase: 'mid_analysis' | 'late_research' | 'pre_endgame';
  costItems: readonly { itemId: string; count: number }[];
  pctGainPerRun: number;
  maxRuns: number;
  minTrackPct?: number;
  requiredCompletedNodeId?: string;
  requiredAuthority?: Volume12AuthorityLevel;
}

/**
 * 主动耗材研究动作定义表：
 * - 原初本质：L1 碎片解析（6×5%=30%） -> L2 样本解析（5×8%=40%） -> L2 终局深析（2×5%=10%）
 * - 复活机制：轮回破妄印实证解析（1×10%=10%） -> 终局断供斩链推演（1×5%=5%）
 * - 高原意识：终局前意识阻断推演（1×5%=5%）
 */
export const VOLUME12_RESEARCH_MATERIAL_ACTIONS: readonly Volume12ResearchMaterialAction[] = [
  {
    id: 'act_res_pri_l1_analysis',
    track: 'primordial',
    label: '解析 L1 污染碎片',
    description: '消耗 3 枚【普通污染碎片（L1）】提纯原初表层结构，推进原初本质研究 +5%（上限 6 次）。',
    phase: 'mid_analysis',
    costItems: [{ itemId: 'mat_v12_primordial_l1_fragment', count: 3 }],
    pctGainPerRun: 5,
    maxRuns: 6,
  },
  {
    id: 'act_res_pri_l2_analysis',
    track: 'primordial',
    label: '析解 L2 原初样本',
    description: '消耗 2 份【高浓度原初物质样本（L2）】剖析核心污染机理，推进原初本质研究 +8%（上限 5 次，需先完成 XII-14 隔离采样或原初研究 ≥30%）。',
    phase: 'late_research',
    costItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 2 }],
    pctGainPerRun: 8,
    maxRuns: 5,
    minTrackPct: 30,
  },
  {
    id: 'act_res_pri_l2_deep_synthesis',
    track: 'primordial',
    label: '终局前原初本质总成',
    description: '消耗 4 份【高浓度原初物质样本（L2）】完成原初物质彻底解构，推进原初本质研究 +5%（上限 2 次，需原初研究 ≥85%）。',
    phase: 'pre_endgame',
    costItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 4 }],
    pctGainPerRun: 5,
    maxRuns: 2,
    minTrackPct: 85,
  },
  {
    id: 'act_res_rev_seal_analysis',
    track: 'revival',
    label: '剖析轮回破妄印',
    description: '消耗 1 枚【轮回破妄印】逆向解析古地府复生纹路，推进复活机制研究 +10%（限 1 次，古地府可选加速）。',
    phase: 'mid_analysis',
    costItems: [{ itemId: 'item_v12_netherworld_broken_seal', count: 1 }],
    pctGainPerRun: 10,
    maxRuns: 1,
    requiredAuthority: 'P5',
  },
  {
    id: 'act_res_rev_ancestor_ash_decode',
    track: 'revival',
    label: '逆推十祖源灰重聚纹路',
    description: '消耗 4 枚【万帝黑金】与 5 枚【普通污染碎片（L1）】逆向解析十祖骨灰重聚纹路，推进复活机制研究 +5%（上限 3 次，需 P8、复活研究 ≥60% 且完成始祖沉眠庭回路测绘）。',
    phase: 'late_research',
    costItems: [
      { itemId: 'mat_v12_core_black_gold', count: 4 },
      { itemId: 'mat_v12_primordial_l1_fragment', count: 5 },
    ],
    pctGainPerRun: 5,
    maxRuns: 3,
    minTrackPct: 60,
    requiredCompletedNodeId: 'node_v12_m20_revival_circuit_study',
    requiredAuthority: 'P8',
  },
  {
    id: 'act_res_rev_final_cut',
    track: 'revival',
    label: '推演终局断供斩链',
    description: '消耗 2 份【高浓度原初物质样本（L2）】完成始祖复活断供方案，推进复活机制研究 +5%（限 1 次，需复活研究 ≥85% 且完成始祖沉眠庭回路测绘）。',
    phase: 'pre_endgame',
    costItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 2 }],
    pctGainPerRun: 5,
    maxRuns: 1,
    minTrackPct: 85,
    requiredCompletedNodeId: 'node_v12_m20_revival_circuit_study',
  },
  {
    id: 'act_res_con_final_synthesis',
    track: 'consciousness',
    label: '推演意识阻断协议',
    description: '消耗 2 份【高浓度原初物质样本（L2）】演算聚合意识阻断方案，推进高原意识研究 +5%（限 1 次，需意识研究 ≥85% 且完成高原深渊频谱测绘）。',
    phase: 'pre_endgame',
    costItems: [{ itemId: 'mat_v12_primordial_l2_sample', count: 2 }],
    pctGainPerRun: 5,
    maxRuns: 1,
    minTrackPct: 85,
    requiredCompletedNodeId: 'node_v12_m21_consciousness_spectrum',
  },
] as const;

export const VOLUME12_RESEARCH_MATERIAL_ACTION_MAP: Readonly<Record<string, Volume12ResearchMaterialAction>> =
  Object.fromEntries(VOLUME12_RESEARCH_MATERIAL_ACTIONS.map((entry) => [entry.id, entry]));

export interface Volume12ResearchStageMeta {
  minPct: number;
  title: string;
  summary: string;
}

export const VOLUME12_RESEARCH_TRACK_STAGES: Readonly<
  Record<Volume12ResearchTrackKey, readonly Volume12ResearchStageMeta[]>
> = {
  consciousness: [
    { minPct: 0, title: '初探雾兆', summary: '尚未系统观测诡异高原聚合意识，建议前往灰雾边境与荒帝遗墟勘察。' },
    { minPct: 25, title: '脉络初显', summary: '已感知高原意志压迫，需深入万帝镇守城与黑暗石殿查明其调兵与覆盖范围。' },
    { minPct: 55, title: '频谱建构', summary: '已摸清意志影响范围，需于高原深渊测绘频谱并完成主线解析。' },
    { minPct: 75, title: '祭道可承', summary: '已达祭道突破基础研究门槛，可继续深入 XII-24 外围探查并推演终局阻断方案。' },
    { minPct: 100, title: '洞悉全貌', summary: '彻底洞悉高原聚合意识结构与阻断路径，为终局破源就绪。' },
  ],
  primordial: [
    { minPct: 0, title: '表征初识', summary: '尚未系统采样原初物质，建议在沉眠陵与不祥感染原完成初期采集与隔离采样。' },
    { minPct: 15, title: 'L1 碎片析解', summary: '可消耗【普通污染碎片（L1）】逐步剖析原初表层结构，衔接高阶样本研究。' },
    { minPct: 45, title: 'L2 高阶样本研究', summary: '可消耗【高浓度原初物质样本（L2）】剖析核心污染本质，冲刺祭道研究门槛。' },
    { minPct: 75, title: '祭道可承', summary: '已达祭道突破基础门槛，可结合祭道安澜印记与终局总成推演至 100%。' },
    { minPct: 100, title: '本质洞穿', summary: '完全掌握原初物质L1至L2污染转化机理，达到终局破源标准。' },
  ],
  revival: [
    { minPct: 0, title: '复生疑云', summary: '仅闻始祖难以常规寂灭，可沿主线葬坑、祭战原与高原核心搜集实证（古地府暗线可提供可选加速）。' },
    { minPct: 25, title: '回路初证', summary: '已掌握复生回流初阶证据，可推进核心主线沉眠庭剖解，或选探古地府剖析【轮回破妄印】加速解析。' },
    { minPct: 55, title: '回路测绘', summary: '于始祖沉眠庭测绘复活滋养回路与古棺输液脉管，完成核心主线复活解析。' },
    { minPct: 75, title: '祭道可承', summary: '已达祭道突破基础门槛，可于十祖寂灭殿溯源实测并通过【逆推十祖源灰重聚纹路】/终局断供方案冲刺 100%。' },
    { minPct: 100, title: '断源斩链', summary: '彻底解析十大始祖复生机制与断供关键，为终局永寂做好准备。' },
  ],
};

export interface Volume12LegacyResearchMigrationRule {
  id: string;
  track: Volume12ResearchTrackKey;
  legacyBooleanKey: 'plateauConsciousnessStudied' | 'revivalMechanismCracked' | 'netherworldEvidenceFound' | 'none';
  requiredCorroboratingFlags: readonly string[];
  requiredCorroboratingNodes: readonly string[];
  migratedFloorPct: number;
  note: string;
}

/**
 * 旧 Schema 9 存档布尔研究字段迁移映射表（绝不把单个旧布尔无条件解释为 100%，缺可信证据时绝不补造）。
 */
export const VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES: readonly Volume12LegacyResearchMigrationRule[] = [
  {
    id: 'legacy_con_node_m21',
    track: 'consciousness',
    legacyBooleanKey: 'plateauConsciousnessStudied',
    requiredCorroboratingFlags: ['flag_v12_plateau_consciousness_studied'],
    requiredCorroboratingNodes: ['node_v12_m21_consciousness_spectrum'],
    migratedFloorPct: 40,
    note: '旧档 plateauConsciousnessStudied=true 且有可信剧情/节点证据，迁移最低合理进度 40%（不直接补满 100%）',
  },
  {
    id: 'legacy_con_ch6_complete',
    track: 'consciousness',
    legacyBooleanKey: 'plateauConsciousnessStudied',
    requiredCorroboratingFlags: ['flag_v12_ch6_core_complete'],
    requiredCorroboratingNodes: [],
    migratedFloorPct: 60,
    note: '旧档 plateauConsciousnessStudied=true 且已完成第六篇高原核心主线，迁移最低合理进度 60%',
  },
  {
    id: 'legacy_rev_netherworld',
    track: 'revival',
    legacyBooleanKey: 'netherworldEvidenceFound',
    requiredCorroboratingFlags: ['flag_v12_netherworld_evidence_found', 'flag_v12_netherworld_chain_complete'],
    requiredCorroboratingNodes: ['node_v12_h04_decode_revival_proof'],
    migratedFloorPct: 25,
    note: '旧档 netherworldEvidenceFound=true 且有古地府铁证，迁移最低合理进度 25%',
  },
  {
    id: 'legacy_rev_cracked',
    track: 'revival',
    legacyBooleanKey: 'revivalMechanismCracked',
    requiredCorroboratingFlags: ['flag_v12_revival_mechanism_cracked', 'flag_v12_revival_research_done'],
    requiredCorroboratingNodes: ['node_v12_m20_revival_circuit_study'],
    migratedFloorPct: 50,
    note: '旧档 revivalMechanismCracked=true 且有始祖沉眠庭回路证据，迁移最低合理进度 50%',
  },
  {
    id: 'legacy_pri_m14_sampled',
    track: 'primordial',
    legacyBooleanKey: 'none',
    requiredCorroboratingFlags: ['flag_v12_m14_l2_sampled'],
    requiredCorroboratingNodes: ['node_v12_m14_isolation_sampling'],
    migratedFloorPct: 15,
    note: '旧档已完成 XII-14 隔离采样，迁移原初本质最低合理进度 15%',
  },
] as const;

// =========================================================================
// 13. Batch 3A2: P0–P10 权能等级定义表与受保护操作矩阵
// =========================================================================

export interface Volume12AuthoritySpec {
  level: Volume12AuthorityLevel;
  order: number;
  code: Volume12AuthorityLevel;
  title: string;
  summary: string;
  grantedCapabilities: readonly string[];
  prerequisiteLevel: Volume12AuthorityLevel | null;
  evidenceSummary: string;
  denialReason: string;
}

export const VOLUME12_AUTHORITY_ORDER: Readonly<Record<Volume12AuthorityLevel, number>> = {
  P0: 0,
  P1: 1,
  P2: 2,
  P3: 3,
  P4: 4,
  P5: 5,
  P6: 6,
  P7: 7,
  P8: 8,
  P9: 9,
  P10: 10,
} as const;

export const VOLUME12_AUTHORITY_SPECS: Readonly<Record<Volume12AuthorityLevel, Volume12AuthoritySpec>> = {
  P0: {
    level: 'P0',
    order: 0,
    code: 'P0',
    title: '基础观测权能',
    summary: '初抵诡异高原外缘，开放三条并行主通道基础进入、探索与首领讨伐资格。',
    grantedCapabilities: [
      '开启第十二卷《诡异高原》',
      '通行与探索三条并行主通道（XII-01~09）及通道谜题/主线任务',
      '保持 R29.0 仙帝初踏高原观测态',
    ],
    prerequisiteLevel: null,
    evidenceSummary: '启用《完美遮天》Mod 且达到 R29 仙帝境并正式踏入第十二卷。',
    denialReason: '需先启用《完美遮天》Mod、登临 R29 仙帝境并正式开启第十二卷。',
  },
  P1: {
    level: 'P1',
    order: 1,
    code: 'P1',
    title: '通道破封权能',
    summary: '至少彻底贯通一条黑暗通道后授予，解锁仙帝内部沉淀、L1 原初碎片研究与古地府外段通行。',
    grantedCapabilities: [
      '执行 R29 内部蜕变：【仙帝三道沉淀】与【仙帝极巅·半步临界】',
      '执行原初研究主动动作：【原初碎片 L1 析出推演】',
      '通行与探索古地府浅中层（XII-H01~H03）',
    ],
    prerequisiteLevel: 'P0',
    evidenceSummary: '至少完成 1 条主通道主线并击败对应通道镇守首领，且道痕感悟 ≥ 5。',
    denialReason: '权限不足（需 P1 通道破封权能）：请先在三条主通道中任一贯通并击败镇守首领、道痕 ≥ 5。',
  },
  P2: {
    level: 'P2',
    order: 2,
    code: 'P2',
    title: '外围越界权能',
    summary: '三条主通道全数合流后授予，准许越过灰雾边界进入高原外围并冲击半步祭道一重。',
    grantedCapabilities: [
      '通行与探索高原外围区域（XII-10~13）及对应主线任务与节点',
      '执行 R29 内部突破：【半步祭道一重】',
    ],
    prerequisiteLevel: 'P1',
    evidenceSummary: '三条主通道全数贯通且三名镇守首领全部击败，道痕感悟 ≥ 15。',
    denialReason: '权限不足（需 P2 外围越界权能）：须先贯通魂河/天帝葬坑/四极浮土全部三条通道，道痕 ≥ 15。',
  },
  P3: {
    level: 'P3',
    order: 3,
    code: 'P3',
    title: '古史印证权能',
    summary: '清查高原外围并见证荒之投影后授予，开放缓冲地带深探、L2 样本分析与半步二/三重突破。',
    grantedCapabilities: [
      '通行与探索缓冲地带前段（XII-14~16）及前六名十凶与仙帝态安澜交锋',
      '执行 R29 内部突破：【半步祭道二重】【半步祭道三重】',
      '执行原初研究主动动作：【高密度原初样本 L2 解析】',
    ],
    prerequisiteLevel: 'P2',
    evidenceSummary: '完成 XII-13 荒影节点、击败外围战帝首领、完成第四篇外围主线，且道痕感悟 ≥ 40。',
    denialReason: '权限不足（需 P3 古史印证权能）：须完成高原外围（XII-10~13）全部主线、击败战帝且道痕 ≥ 40。',
  },
  P4: {
    level: 'P4',
    order: 4,
    code: 'P4',
    title: '十凶试锋权能',
    summary: '连破六凶并击退安澜仙帝态后授予，授权迎战祭道态安澜、启封祖庭门户并冲刺半步四/五重。',
    grantedCapabilities: [
      '迎战【暗雾祭道 · 安澜】与剩余十凶，通行 XII-17 祖庭沉眠门户',
      '执行 R29 内部突破：【半步祭道四重】【半步祭道五重】',
    ],
    prerequisiteLevel: 'P3',
    evidenceSummary: '击败至少 6 位十凶、击退安澜仙帝态、完成 XII-14/15 采样解析节点，且道痕感悟 ≥ 55。',
    denialReason: '权限不足（需 P4 十凶试锋权能）：须先击败 ≥6 位十凶、击退仙帝态安澜、完成采样分析且道痕 ≥ 55。',
  },
  P5: {
    level: 'P5',
    order: 5,
    code: 'P5',
    title: '轮回调查与核心准入权能',
    summary: '肃清十凶与祭道安澜后授予，准入高原核心外殿、古地府轮回源室谜题及半步祭道六重。',
    grantedCapabilities: [
      '通行与探索古地府轮回源室（XII-H04）、破解古地府档案谜题并讨伐轮回伪主',
      '执行复活研究主动动作：【古地府残印破译】',
      '通行与探索高原核心前段（XII-18~19）并执行【半步祭道六重】突破',
    ],
    prerequisiteLevel: 'P4',
    evidenceSummary: '十凶全部肃清（10/10）、击退祭道安澜、完成 XII-17 门户启封，且道痕感悟 ≥ 80。',
    denialReason: '权限不足（需 P5 轮回调查与核心准入权能）：须完成十凶全部镇压、击退祭道安澜与第五篇缓冲主线。',
  },
  P6: {
    level: 'P6',
    order: 6,
    code: 'P6',
    title: '复活机制解析权能',
    summary: '完成核心外围双层测绘并攻破核心古殿首领后授予，准入核心深层（XII-20/21）与古地府归流互证。',
    grantedCapabilities: [
      '通行与探索高原核心深层（XII-20~21）以解析复活回路与高原意识频谱',
      '执行古地府暗线归流并入核心脉图（XII-H04）与核心双极互证',
      '执行 R29 内部突破：【半步祭道七重】',
    ],
    prerequisiteLevel: 'P5',
    evidenceSummary: '完成 XII-18/19 核心外围全节点（含封锁阵网遥测与石殿矢谱标定）、击败核心古殿首领、主线 CH6 前段通关，且道痕感悟 ≥ 90。',
    denialReason: '权限不足（需 P6 复活机制解析权能）：须完成核心外围全探查闭环、击败核心古殿之主且道痕 ≥ 90。',
  },
  P7: {
    level: 'P7',
    order: 7,
    code: 'P7',
    title: '核心断脉认知与祭坛外围权能',
    summary: '完成核心外围 L1 与核心深层 L2 双极互证后授予，开放核心第三层断脉区域与祭坛外围通行（古地府为独立可选支线，不阻塞 P7）。',
    grantedCapabilities: [
      '深入高原核心第三层【核心断脉区域】完成断脉坐标与封锁枢纽测绘',
      '执行三路线高阶研究合成动作（原初深阶/复活终裁/高原意识终阶合成）',
      '通行与探索黑暗祭坛外围（XII-22）并迎战祭坛护法安澜；执行【半步祭道八重】突破',
    ],
    prerequisiteLevel: 'P6',
    evidenceSummary: '完成 XII-18/19 核心外围 L1、XII-20/21 核心深层及双极互证、第六篇主线通关、意识 ≥ 75%、原初 ≥ 20%、复活 ≥ 60% 且道痕 ≥ 103（古地府支线可选）。',
    denialReason: '权限不足（需 P7 核心断脉与祭坛外围权能）：须完成核心外围 L1 与核心深层 L2 双极互证、第六篇主线、研究门槛且道痕 ≥ 103。',
  },
  P8: {
    level: 'P8',
    order: 8,
    code: 'P8',
    title: '六印会盟与十祖殿堂权能',
    summary: '集齐六大圣贤真印并清扫祭坛护法后授予，开放十祖遗忘殿堂与半步祭道九重极境。',
    grantedCapabilities: [
      '通行与探索十祖遗忘殿堂（XII-23）并直面十大始祖',
      '执行 R29 内部突破：【半步祭道九重】',
    ],
    prerequisiteLevel: 'P7',
    evidenceSummary: '完成 XII-22 圣贤会盟节点、击败护法安澜、集齐 6 枚圣贤印记，且道痕感悟 ≥ 120。',
    denialReason: '权限不足（需 P8 十祖殿堂权能）：须完成祭坛外围会盟、击败护法安澜、集齐 6 枚圣贤印记且道痕 ≥ 120。',
  },
  P9: {
    level: 'P9',
    order: 9,
    code: 'P9',
    title: '祭道初阶与终极祭坛准入权能',
    summary: '研究悉数跨过 75% 且镇压初尊始祖后授予，正式踏入祭道领域并取得终极祭坛准入资格。',
    grantedCapabilities: [
      '执行 R29 内部突破：【祭道初成】【祭道稳固】',
      '通行与探索终极地点【XII-24 原初终极祭坛】并探查铜棺余烬节点',
    ],
    prerequisiteLevel: 'P8',
    evidenceSummary: '至少镇压 1 位十大始祖、三条研究路线均 ≥ 75%，且道痕感悟 ≥ 130。',
    denialReason: '权限不足（需 P9 终极祭坛准入权能）：须镇压至少 1 位始祖、三项研究均 ≥ 75% 且道痕 ≥ 130。',
  },
  P10: {
    level: 'P10',
    order: 10,
    code: 'P10',
    title: '终极祭坛与破源统御权能',
    summary: '十祖悉数镇压、道痕满盈 150 且三项研究齐达深阶后授予最高权能，解锁祭道深耕与祭坛破源权限接口。',
    grantedCapabilities: [
      '执行 R29 终阶突破：【祭道深耕】',
      '满足未来【XII-24 原初终极祭坛】最高破源权限查询校验（待 Batch 4 祭坛状态机接入）',
    ],
    prerequisiteLevel: 'P9',
    evidenceSummary: '十位始祖全数镇压、完成 XII-23/24 核心探索、三项研究均 ≥ 90%，且道痕感悟达 150。',
    denialReason: '权限不足（需 P10 终极破源统御权能）：须十祖全数镇压、完成 XII-23/24 探查、三项研究均 ≥ 90% 且道痕达 150。',
  },
} as const;

/** 第十二卷 28 张地图最低通行/交互权限等级 */
export const VOLUME12_MAP_MIN_AUTHORITY: Readonly<Record<string, Volume12AuthorityLevel>> = {
  xii_m01_wan_hun_ferry: 'P0',
  xii_m02_jiu_qu_soul_river: 'P0',
  xii_m03_counterflow_abyss: 'P0',
  xii_m04_emperor_burial_waste: 'P0',
  xii_m05_myriad_emperor_mausoleum: 'P0',
  xii_m06_black_coffin_sacrifice_cavern: 'P0',
  xii_m07_east_pole_sunken_star: 'P0',
  xii_m08_four_poles_broken_plain: 'P0',
  xii_m09_prison_pillar_abyss: 'P0',
  xii_h01_netherworld_ancient_gate: 'P1',
  xii_h02_dead_heavenly_city: 'P1',
  xii_h03_corpse_transport_passage: 'P1',
  xii_m10_grey_fog_border: 'P2',
  xii_m11_eternal_sacrifice_war_plain: 'P2',
  xii_m12_era_samsara_sea: 'P2',
  xii_m13_huang_solitary_battle_ruins: 'P2',
  xii_m14_ominous_infection_plain: 'P3',
  xii_m15_ten_fiends_corruption_domain: 'P3',
  xii_m16_jidao_severed_mountain: 'P3',
  xii_m17_ancestor_slumber_gate: 'P4',
  xii_h04_samsara_source_chamber: 'P5',
  xii_m18_myriad_emperor_bastion: 'P5',
  xii_m19_dark_stone_palaces: 'P5',
  xii_m20_ancestor_slumber_court: 'P6',
  xii_m21_plateau_consciousness_abyss: 'P6',
  xii_m22_myriad_ancestor_altar_periphery: 'P7',
  xii_m23_ten_ancestor_oblivion_hall: 'P8',
  xii_m24_primordial_ultimate_altar: 'P9',
} as const;

/** Batch4-C: 精细到节点级的高原核心与古地府归流权限覆盖（优先于地图默认权能） */
export const VOLUME12_NODE_MIN_AUTHORITY: Readonly<Record<string, Volume12AuthorityLevel>> = {
  node_v12_m18_perimeter_seal_telemetry: 'P5',
  node_v12_m19_palace_anomaly_array: 'P5',
  node_v12_h04_netherworld_core_conduit: 'P6',
  node_v12_m20_coffin_reunion_dissection: 'P6',
  node_v12_m21_deep_vein_cross_verify: 'P6',
  node_v12_m21_severed_vein_topology: 'P7',
} as const;

/** Batch4-C: 任务级权限覆盖（确保核心断脉任务严格要求 P7、古地府归流严格要求 P6） */
export const VOLUME12_QUEST_MIN_AUTHORITY: Readonly<Record<string, Volume12AuthorityLevel>> = {
  q_v12_h04_core_return: 'P6',
  q_v12_ch6_05_severed_vein_survey: 'P7',
} as const;

export interface Volume12CoreEvidenceSpec {
  id: string;
  layer: Volume12CoreLayerId | 'netherworld_h04';
  title: string;
  sourceType: 'node' | 'quest' | 'puzzle' | 'boss';
  sourceId: string;
  linkedTrack: Volume12ResearchTrackKey;
  researchPctDelta: 0;
  summary: string;
}

/** Batch4-C: 一次性核心与古地府研究证据注册表（仅产出认知/剧情证据，绝不绕过研究百分比账本） */
export const VOLUME12_CORE_EVIDENCE_SPECS: readonly Volume12CoreEvidenceSpec[] = [
  {
    id: 'ev_core_l1_seal_matrix',
    layer: 'layer1_periphery',
    title: '核心外围 · 封锁阵网拓扑实证',
    sourceType: 'node',
    sourceId: 'node_v12_m18_perimeter_seal_telemetry',
    linkedTrack: 'consciousness',
    researchPctDelta: 0,
    summary: '测绘万帝镇守城封锁纹路并构建外围抑蚀阵列（核心外围环境侵蚀率折减 25%）。',
  },
  {
    id: 'ev_core_l1_anomaly_vector',
    layer: 'layer1_periphery',
    title: '核心外围 · 石殿异常规则矢谱实证',
    sourceType: 'node',
    sourceId: 'node_v12_m19_palace_anomaly_array',
    linkedTrack: 'primordial',
    researchPctDelta: 0,
    summary: '完成十座黑暗石殿异常规则与核心外围封锁线的双点校准，开启核心深层与古地府归流入口。',
  },
  {
    id: 'ev_netherworld_h04_revival_origin',
    layer: 'netherworld_h04',
    title: '古地府暗线 · 轮回源室复生档案实证',
    sourceType: 'node',
    sourceId: 'node_v12_h04_decode_revival_proof',
    linkedTrack: 'revival',
    researchPctDelta: 0,
    summary: '破译古地府轮回源室档案并镇压轮回镇魂帝，坐实尸骸暗渠与原初复生回路的历史联系。',
  },
  {
    id: 'ev_netherworld_core_return_sync',
    layer: 'netherworld_h04',
    title: '古地府暗线归流 · 轮回核心并网凭证',
    sourceType: 'node',
    sourceId: 'node_v12_h04_netherworld_core_conduit',
    linkedTrack: 'revival',
    researchPctDelta: 0,
    summary: '将古地府 H01–H04 实证反哺汇入第六篇核心脉图，解锁幽冥归流戒、镇祖定岳印与可选研究加速收益（不阻塞 P7）。',
  },
  {
    id: 'ev_core_l2_deep_cross_verify',
    layer: 'layer2_deep',
    title: '核心深层 · 回流与沉渊双极互证实证',
    sourceType: 'node',
    sourceId: 'node_v12_m21_deep_vein_cross_verify',
    linkedTrack: 'consciousness',
    researchPctDelta: 0,
    summary: '将外围 L1 标定、始祖复活回路与意识深渊波谱交叉互证，锁定核心断脉坐标。',
  },
  {
    id: 'ev_core_l3_severed_vein_map',
    layer: 'layer3_severed_vein',
    title: '核心断脉 · 核心断脉结构与封锁枢机图谱',
    sourceType: 'node',
    sourceId: 'node_v12_m21_severed_vein_topology',
    linkedTrack: 'primordial',
    researchPctDelta: 0,
    summary: '于 P7 阶段完成核心断脉结构测绘与关键认知归档（严守边界，不破坏核心网络且不提前授 P8）。',
  },
] as const;

export const VOLUME12_CORE_EVIDENCE_SPEC_MAP: Readonly<Record<string, Volume12CoreEvidenceSpec>> =
  Object.fromEntries(VOLUME12_CORE_EVIDENCE_SPECS.map((spec) => [spec.id, spec]));

export interface Volume12CoreDepthLayerConfig {
  id: Volume12CoreLayerId;
  order: 1 | 2 | 3;
  title: string;
  requiredAuthority: Volume12AuthorityLevel;
  mapIds: readonly string[];
  requiredNodeIds: readonly string[];
  requiredEvidenceIds: readonly string[];
  mechanicRule: string;
  advancesGoalSummary: string;
}

/** Batch4-C: 高原核心三层探索结构定义（核心外围 P5 -> 核心深层 P6 -> 核心断脉区域 P7） */
export const VOLUME12_CORE_DEPTH_LAYERS: readonly Volume12CoreDepthLayerConfig[] = [
  {
    id: 'layer1_periphery',
    order: 1,
    title: '第一层 · 核心外围（P5）',
    requiredAuthority: 'P5',
    mapIds: ['xii_m18_myriad_emperor_bastion', 'xii_m19_dark_stone_palaces'],
    requiredNodeIds: [
      'node_v12_m18_legion_orders_audit',
      'node_v12_m18_perimeter_seal_telemetry',
      'node_v12_m19_palaces_survey',
      'node_v12_m19_palace_anomaly_array',
    ],
    requiredEvidenceIds: ['ev_core_l1_seal_matrix', 'ev_core_l1_anomaly_vector'],
    mechanicRule: '封锁遥测校准：完成外围遥测与石殿矢谱标定后激活外围抑蚀阵列（核心外围环境侵蚀率折减 25%）。',
    advancesGoalSummary: '形成进入核心深层（P6）及启动古地府归流印证的必要结构前置。',
  },
  {
    id: 'layer2_deep',
    order: 2,
    title: '第二层 · 核心深层（P6）',
    requiredAuthority: 'P6',
    mapIds: ['xii_m20_ancestor_slumber_court', 'xii_m21_plateau_consciousness_abyss'],
    requiredNodeIds: [
      'node_v12_m20_revival_circuit_study',
      'node_v12_m21_consciousness_spectrum',
      'node_v12_m21_deep_vein_cross_verify',
    ],
    requiredEvidenceIds: ['ev_core_l2_deep_cross_verify'],
    mechanicRule: '主线双极互证：联合核心外围 L1、XII-20 复活回路与 XII-21 高原意识波谱交叉验真（古地府暗线为可选加速支线）。',
    advancesGoalSummary: '形成进入核心断脉区域（P7）的闭环依据，推动 P6→P7 权威晋升。',
  },
  {
    id: 'layer3_severed_vein',
    order: 3,
    title: '第三层 · 核心断脉区域（P7）',
    requiredAuthority: 'P7',
    mapIds: ['xii_m21_plateau_consciousness_abyss'],
    requiredNodeIds: ['node_v12_m21_severed_vein_topology'],
    requiredEvidenceIds: ['ev_core_l3_severed_vein_map'],
    mechanicRule: '断脉拓扑认知：严格限定于 P7 权能下测绘断脉节点与封锁机制，不破坏核心网络且绝不提前授予 P8。',
    advancesGoalSummary: '圆满收束 Batch4-C 核心认知成果，为后续高阶进程保留结构接口。',
  },
] as const;

export const VOLUME12_NETHERWORLD_STAGE_SPECS: readonly {
  stage: Exclude<Volume12NetherworldStage, 'unstarted'>;
  title: string;
  mapId: string;
  minAuthority: Volume12AuthorityLevel;
  description: string;
}[] = [
  {
    stage: 'h01_gate_breached',
    title: '阶段一 · 幽冥古门异常勘破',
    mapId: 'xii_h01_netherworld_ancient_gate',
    minAuthority: 'P1',
    description: '由主线分岔踏入古地府幽门，勘察大祭隐秘副道与复生潮痕。',
  },
  {
    stage: 'h02_roster_audited',
    title: '阶段二 · 亡者天城兵册校核',
    mapId: 'xii_h02_dead_heavenly_city',
    minAuthority: 'P1',
    description: '查明历代诡异军团跨界调度名册，还原古地府在黑暗大祭中的军需枢纽角色。',
  },
  {
    stage: 'h03_pipeline_traced',
    title: '阶段三 · 尸骸转运暗渠溯源',
    mapId: 'xii_h03_corpse_transport_passage',
    minAuthority: 'P1',
    description: '追踪战死强敌尸骸如何顺暗渠回流至高原重塑，印证原初供能管线。',
  },
  {
    stage: 'h04_archive_decoded',
    title: '阶段四 · 轮回源室破译与镇魂帝镇压',
    mapId: 'xii_h04_samsara_source_chamber',
    minAuthority: 'P5',
    description: '完成轮回源室节点、破译古地府档案谜题并击败古地府·轮回镇魂帝。',
  },
  {
    stage: 'returned_to_core',
    title: '阶段五 · 暗线归流反哺高原核心主线',
    mapId: 'xii_h04_samsara_source_chamber',
    minAuthority: 'P6',
    description: '将古地府实证并入高原核心脉图，解锁幽冥归流戒与镇祖定岳印等可选高价值收益（不阻塞 P7，暗线单独不授 P6/P7/P8）。',
  },
] as const;

/** R29 内部 14 个突破跃迁节点最低权限等级 */
export const VOLUME12_R29_BREAKTHROUGH_MIN_AUTHORITY: Readonly<Record<string, Volume12AuthorityLevel>> = {
  xiandi_refined: 'P1',
  xiandi_peak: 'P1',
  r29_half_jidao_1: 'P2',
  r29_half_jidao_2: 'P3',
  r29_half_jidao_3: 'P3',
  r29_half_jidao_4: 'P4',
  r29_half_jidao_5: 'P4',
  r29_half_jidao_6: 'P5',
  r29_half_jidao_7: 'P6',
  r29_half_jidao_8: 'P7',
  r29_half_jidao_9: 'P8',
  r29_jidao_initial: 'P9',
  r29_jidao_steady: 'P9',
  r29_jidao_deep: 'P10',
} as const;

/** 第十二卷 7 项主动耗材研究动作最低权限等级 */
export const VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY: Readonly<Record<string, Volume12AuthorityLevel>> = {
  act_res_pri_l1_analysis: 'P1',
  act_res_pri_l2_analysis: 'P3',
  act_res_rev_seal_analysis: 'P5',
  act_res_pri_l2_deep_synthesis: 'P7',
  act_res_rev_final_cut: 'P7',
  act_res_con_final_synthesis: 'P7',
  act_res_rev_ancestor_ash_decode: 'P8',
} as const;

/** 第十二卷重点首领战最低权威门槛 */
export const VOLUME12_BOSS_MIN_AUTHORITY: Readonly<Record<string, Volume12AuthorityLevel>> = {
  v12_boss_soul_river_emperor: 'P0',
  v12_boss_tomb_coffin_emperor: 'P0',
  v12_boss_four_poles_emperor: 'P0',
  v12_boss_periphery_war_emperor: 'P2',
  v12_boss_ancestor_remnant_shadow: 'P2',
  v12_boss_fiend_nine_nether: 'P3',
  v12_boss_fiend_god_stone: 'P3',
  v12_boss_fiend_horned_ant: 'P3',
  v12_boss_fiend_kunpeng: 'P3',
  v12_boss_fiend_true_dragon: 'P3',
  v12_boss_fiend_heavenly_phoenix: 'P3',
  v12_boss_anlan_xiandi: 'P3',
  v12_boss_fiend_qilin: 'P4',
  v12_boss_fiend_thunder_emperor: 'P4',
  v12_boss_fiend_gu: 'P4',
  v12_boss_fiend_nine_leaf_grass: 'P4',
  v12_boss_anlan_jidao: 'P4',
  v12_boss_netherworld_sovereign: 'P5',
  v12_boss_core_palace_emperor: 'P5',
  ...Object.fromEntries(
    VOLUME12_C04_NEW_MONSTERS.map((m): [string, Volume12AuthorityLevel] => [m.id, m.minAuthority])
  ),
  v12_boss_anlan_altar_protector: 'P7',
  v12_boss_ancestor_01_gaoyang: 'P8',
  v12_boss_ancestor_02_cangyuan: 'P8',
  v12_boss_ancestor_03_moshu: 'P8',
  v12_boss_ancestor_04_qijin: 'P8',
  v12_boss_ancestor_05_huanyou: 'P8',
  v12_boss_ancestor_06_loushang: 'P8',
  v12_boss_ancestor_07_mingyan: 'P8',
  v12_boss_ancestor_08_xue: 'P8',
  v12_boss_ancestor_09_chaoji: 'P8',
  v12_boss_ancestor_10_kuihuang: 'P8',
  v12_boss_plateau_consciousness: 'P10',
} as const;

export const VOLUME12_ALTAR_FINAL_MIN_AUTHORITY: Volume12AuthorityLevel = 'P10';

export const VOLUME12_TECHNIQUES: Record<string, TechniqueDefinition> = {
  tech_immortal_sutra: {
    id: 'tech_immortal_sutra',
    name: '天帝经·渡厄古篇',
    category: 'internal',
    stage: 'immortal',
    rarity: 'primordial',
    element: 'fire',
    maxLevel: 100,
    description: '叶天帝镇压黑暗动乱、横推万古的无上天帝心经，可显著抵御第十二卷不祥侵蚀（主动抗蚀 +25%）。',
    passivePerLevel: {
      atk: 6500000,
      def: 5000000,
      maxHp: 50000000,
      maxQi: 18000000,
      cultivationMult: 5.5,
      elementDmg: 1800000,
    },
    activeSkill: {
      name: '天帝拳·万古独尊',
      qiCost: 2200,
      cooldownSec: 6.2,
      dmgMultiplier: 6.8,
      healRatio: 0.25,
      element: 'fire',
      description: '拳意横贯诸天万域，造成 680% 帝道破厄伤害并稳固 25% 气血。',
    },
    unlockSource: '第十二卷第一篇终局任务【魂河终局·击破逆流古阵】奖励解锁',
    modId: MOD_ID,
  },
  tech_eternal_immortality: {
    id: 'tech_eternal_immortality',
    name: '不灭经·残缺秘卷',
    category: 'internal',
    stage: 'immortal',
    rarity: 'primordial',
    element: 'earth',
    maxLevel: 100,
    description: '纪元轮回尽头留存的不灭经残卷与帝关护道真意共振，淬炼不朽元神以抗衡高原灰雾（主动抗蚀 +25%）。',
    passivePerLevel: {
      atk: 5800000,
      def: 6200000,
      maxHp: 64000000,
      maxQi: 20000000,
      cultivationMult: 5.8,
      elementDmg: 1600000,
    },
    activeSkill: {
      name: '不灭金身镇高原',
      qiCost: 2400,
      cooldownSec: 6.5,
      dmgMultiplier: 6.4,
      healRatio: 0.32,
      element: 'earth',
      description: '不灭道躯镇压诡异波澜，造成 640% 厚重反震伤害并回复 32% 气血。',
    },
    unlockSource: '第十二卷第四篇任务【纪元轮回·叶凡狠人帝关残影】奖励解锁',
    modId: MOD_ID,
  },
  tech_tahua_free_method: {
    id: 'tech_tahua_free_method',
    name: '他化自在大法·高原真意',
    category: 'spell',
    stage: 'immortal',
    rarity: 'primordial',
    element: 'metal',
    maxLevel: 100,
    description: '荒天帝独战八祖所留他化自在无上大法真意，万法皆可映照破妄，守御本我灵台不受始祖灰雾同化（主动抗蚀 +20%）。',
    passivePerLevel: {
      atk: 7200000,
      def: 5400000,
      maxHp: 56000000,
      maxQi: 22000000,
      cultivationMult: 6.2,
      elementDmg: 2000000,
    },
    activeSkill: {
      name: '一剑独断万古',
      qiCost: 2600,
      cooldownSec: 6.0,
      dmgMultiplier: 7.2,
      healRatio: 0.28,
      element: 'metal',
      description: '唤动跨纪元自在他化剑意斩断灰雾因果，造成 720% 绝世伤害并重塑 28% 气血。',
    },
    unlockSource: '第十二卷第四篇终局任务【外围终局·荒帝独战八祖实证】奖励解锁',
    modId: MOD_ID,
  },
};

// =========================================================================
// 9. Batch4-D-B: Dao Trace Resonance Slots (3) & Inscriptions (9) Registry
// =========================================================================

export const VOLUME12_RESONANCE_SLOT_IDS: readonly V12ResonanceSlotId[] = Object.freeze([
  'slot_explore',
  'slot_corruption',
  'slot_combat',
]);

export const VOLUME12_RESONANCE_SLOTS: readonly V12ResonanceSlotSpec[] = Object.freeze([
  Object.freeze({
    id: 'slot_explore',
    name: '行道巡域槽',
    minDaoTrace: 30,
    minAuthority: 'P2',
    unlockSummary: '道痕感悟 >= 30 且权威阶段 >= P2（只读校验，不消耗道痕）',
    roleSummary: '专注探索节奏、V12 采掘周期副产与外域巡猎清杂取舍。',
  }),
  Object.freeze({
    id: 'slot_corruption',
    name: '澄源抗蚀槽',
    minDaoTrace: 70,
    minAuthority: 'P5',
    requiresLayer1Completed: true,
    unlockSummary: '道痕感悟 >= 70 且权威阶段 >= P5 且高原核心外围 L1 完成（只读校验，不消耗道痕）',
    roleSummary: '专注核心高压环境抑蚀、在线净蚀丹回甘与危险侵蚀带承伤平衡。',
  }),
  Object.freeze({
    id: 'slot_combat',
    name: '破源祭道槽',
    minDaoTrace: 103,
    minAuthority: 'P7',
    requiresLayer2Completed: true,
    unlockSummary: '道痕感悟 >= 103 且权威阶段 >= P7 且核心深层 L2 完成（只读校验，不消耗道痕）',
    roleSummary: '专注十祖压制、非祭坛高难破防与 XII-24 破源窗口协同取舍。',
  }),
]);

export const VOLUME12_RESONANCE_SLOT_MAP: Readonly<
  Record<V12ResonanceSlotId, V12ResonanceSlotSpec>
> = Object.freeze(
  Object.fromEntries(VOLUME12_RESONANCE_SLOTS.map((s) => [s.id, s])) as Record<
    V12ResonanceSlotId,
    V12ResonanceSlotSpec
  >
);

export const VOLUME12_RESONANCE_INSCRIPTIONS: readonly V12ResonanceInscriptionSpec[] =
  Object.freeze([
    // ---------- 探索槽（slot_explore） ----------
    Object.freeze({
      id: 'insc_exp_veil_step',
      name: '影步溯源印',
      slot: 'slot_explore',
      minDaoTrace: 30,
      minAuthority: 'P2',
      unlockSummary: '道痕 >= 30，P2',
      mechanismSummary:
        'V12 计时观摩节点加速 +15%，与 V12-T2·深渊洞微冠共享同一探索总加速上限 +25%。',
      mechanismParams: Object.freeze({
        timedObserveSpeedBonus: 0.15,
        sharedExploreSpeedCapBonus: 0.25,
      }),
    }),
    Object.freeze({
      id: 'insc_exp_abyss_miner',
      name: '玄渊析矿印',
      slot: 'slot_explore',
      minDaoTrace: 45,
      minAuthority: 'P4',
      requiredNodeId: 'node_v12_m14_isolation_sampling',
      unlockSummary: '道痕 >= 45，P4，完成 node_v12_m14_isolation_sampling',
      mechanismSummary:
        '有效 V12 采集每满 5 次额外产出 1 份合法副产；仅允许本图普通产出或 mat_v12_primordial_l1_fragment，严禁产出 L2 样本与道痕。',
      mechanismParams: Object.freeze({
        gatherInterval: 5,
        bonusOutputCount: 1,
        allowL1Fragment: true,
        forbidL2Sample: true,
        forbidDaoTrace: true,
      }),
    }),
    Object.freeze({
      id: 'insc_exp_nether_compass',
      name: '幽冥定盘印',
      slot: 'slot_explore',
      minDaoTrace: 60,
      minAuthority: 'P5',
      requiredPlotFlag: 'flag_v12_netherworld_chain_complete',
      scopeMaps: Object.freeze([...VOLUME12_NETHERWORLD_MAP_IDS, ...VOLUME12_CORE_MAP_IDS]),
      unlockSummary: '道痕 >= 60，P5，完成 flag_v12_netherworld_chain_complete',
      mechanismSummary:
        '限定区域（XII-H01~H04 与 XII-M18~M21）普通/精英敌人 offenseMult +0.10，不影响首领与十祖。',
      mechanismParams: Object.freeze({
        nonBossOffenseMultBonus: 0.1,
        excludesBossAndAncestor: true,
      }),
    }),

    // ---------- 侵蚀槽（slot_corruption） ----------
    Object.freeze({
      id: 'insc_cor_amber_seal',
      name: '镇渊滤雾印',
      slot: 'slot_corruption',
      minDaoTrace: 70,
      minAuthority: 'P5',
      requiresLayer1Completed: true,
      scopeMaps: Object.freeze([
        ...VOLUME12_CORE_MAP_IDS,
        ...VOLUME12_DARK_ALTAR_MAP_IDS,
        'xii_h04_samsara_source_chamber',
      ]),
      unlockSummary: '道痕 >= 70，P5，L1 完成',
      mechanismSummary:
        '限定区域（XII-M18~M24 与 XII-H04）环境乘区 0.82，统一乘算后封底 max(0.55, calculatedEnvMult)。',
      mechanismParams: Object.freeze({
        envMult: 0.82,
        envMultFloor: 0.55,
      }),
    }),
    Object.freeze({
      id: 'insc_cor_elixir_echo',
      name: '清源回甘印',
      slot: 'slot_corruption',
      minDaoTrace: 82,
      minAuthority: 'P5',
      requiresClearOriginElixirCrafted: true,
      unlockSummary: '道痕 >= 82，P5，曾合法炼制清源丹',
      mechanismSummary:
        '在线合法使用指定净蚀丹时额外清降 8 点侵蚀；离线不生效、不自动使用丹药。',
      mechanismParams: Object.freeze({
        onlinePurifyBonusReduce: 8,
        offlineDisabled: true,
        forbidAutoUse: true,
      }),
    }),
    Object.freeze({
      id: 'insc_cor_adversity_ward',
      name: '厄境淬体印',
      slot: 'slot_corruption',
      minDaoTrace: 90,
      minAuthority: 'P6',
      requiresLayer1Completed: true,
      unlockSummary: '道痕 >= 90，P6，L1 完成',
      mechanismSummary:
        'V12 危险侵蚀区间 [35, 75] 时 defenseTakenMult -0.06，硬下限 0.80。',
      mechanismParams: Object.freeze({
        corruptionRange: Object.freeze([35, 75]) as readonly [number, number],
        defenseTakenMultDelta: -0.06,
        defenseTakenFloor: 0.8,
      }),
    }),

    // ---------- 战斗槽（slot_combat） ----------
    Object.freeze({
      id: 'insc_cmb_ancestor_counter',
      name: '镇祖定岳印',
      slot: 'slot_combat',
      minDaoTrace: 103,
      minAuthority: 'P7',
      requiresCoreReturnVerified: true,
      scopeMaps: Object.freeze(['xii_m23_ten_ancestor_oblivion_hall']),
      unlockSummary: '道痕 >= 103，P7，coreReturnVerified === true',
      mechanismSummary:
        '对十祖阶段护盾减伤/回血效能削弱 15%，不改变十祖分类、阶段、胜利凭证。',
      mechanismParams: Object.freeze({
        ancestorShieldMitigationAndHealWeakenPct: 0.15,
        preserveAncestorMetaAndPhases: true,
      }),
    }),
    Object.freeze({
      id: 'insc_cmb_window_anchor',
      name: '刹那锚源印',
      slot: 'slot_combat',
      minDaoTrace: 120,
      minAuthority: 'P8',
      scopeMaps: Object.freeze(['xii_m24_primordial_ultimate_altar']),
      unlockSummary: '道痕 >= 120，P8',
      mechanismSummary:
        '仅 XII-24 窗口内骨灰节点受击伤害 ×1.18，窗口闭合震荡反击从 8% 降至 6%；不得改变窗口时间、冷却、重开次数或最后一击规则。',
      mechanismParams: Object.freeze({
        altarWindowAshNodeDmgMult: 1.18,
        windowCloseCounterPctFrom: 0.08,
        windowCloseCounterPctTo: 0.06,
        onlineOnly: true,
        preserveWindowTimersAndFinalBlow: true,
      }),
    }),
    Object.freeze({
      id: 'insc_cmb_jidao_pierce',
      name: '断脉裂穹印',
      slot: 'slot_combat',
      minDaoTrace: 103,
      minAuthority: 'P7',
      requiredPlotFlag: 'flag_v12_core_l3_severed_vein_mapped',
      unlockSummary: '道痕 >= 103，P7，完成 flag_v12_core_l3_severed_vein_mapped',
      mechanismSummary: '非 XII-24 高难首领 offenseMult +0.08，不写静态 armorPen。',
      mechanismParams: Object.freeze({
        nonAltarHighBossOffenseMultBonus: 0.08,
        excludesXii24: true,
        forbidStaticArmorPen: true,
      }),
    }),
  ]);

export const VOLUME12_RESONANCE_INSCRIPTION_MAP: Readonly<
  Record<V12ResonanceInscriptionId, V12ResonanceInscriptionSpec>
> = Object.freeze(
  Object.fromEntries(VOLUME12_RESONANCE_INSCRIPTIONS.map((i) => [i.id, i])) as Record<
    V12ResonanceInscriptionId,
    V12ResonanceInscriptionSpec
  >
);

export * from './volume12Content03Data';

