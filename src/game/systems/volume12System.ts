import {
  isV12OnlineOnlyEndgameTarget,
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
  VOLUME12_DAO_TRACE_MAX,
  VOLUME12_DAO_TRACE_MIN,
  VOLUME12_DAO_TRACE_REWARD_SOURCES,
  VOLUME12_DAO_TRACE_SOURCE_MAP,
  VOLUME12_LEGACY_RESEARCH_MIGRATION_RULES,
  VOLUME12_MAP_MIN_AUTHORITY,
  VOLUME12_NODES,
  VOLUME12_PUZZLES,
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
  VOLUME12_SAGE_MARK_EVIDENCE_SPECS,
  VOLUME12_TEN_FIEND_IDS,
  VOLUME12_XIANDI_INTERNAL_SUBSTAGES,
  VOLUME12_XIANDI_SUBSTAGE_REQS,
  Volume12AnlanEvidenceContext,
  Volume12AuthoritySpec,
  Volume12R29BreakthroughReqSpec,
  Volume12R29CanonicalStageDef,
  Volume12R29TierConfigEntry,
  Volume12ResearchMaterialAction,
  Volume12ResearchStageMeta,
  Volume12RewardTriggerType,
} from '../data/volume12WorldData';
import { ENDGAME_TIER_BOSS_IDS } from '../data/endgameBossData';
import { XI_COORDINATE_RESULT_ID } from '../data/aboveHeavensSystemsData';
import { ITEMS } from '../data/items';
import { MAPS } from '../data/maps';
import { formatCompactCn } from '../format';
import {
  GameState,
  MonsterDefinition,
  Volume12AltarFinalBattleState,
  Volume12AncestorRecord,
  Volume12AncestorVictoryEvent,
  Volume12AuthorityLevel,
  Volume12AuthorityOperationDomain,
  Volume12AuthorityTransitionRecord,
  Volume12BossCategory,
  Volume12EndingType,
  Volume12JidaoSubStage,
  Volume12PanelBreakdown,
  Volume12R29InternalTier,
  Volume12R29StageId,
  Volume12ResearchActionTransaction,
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
      const spec = VOLUME12_DAO_TRACE_SOURCE_MAP[srcId];
      if (!spec) continue;
      if (!isV12WorldTriggerVerified(worldCtx, spec.triggerType, spec.triggerTargetId)) continue;
      seenDao.add(srcId);
      verifiedDaoSourcesRecorded.push(srcId);
      explainableDaoTotal += spec.amount;
    }
  } else if (rawDao > 0) {
    // Genuine pre-3A1 legacy save without daoTraceSourcesRecorded array:
    // conservatively credit only sources whose real world triggers exist in evidence.
    for (const spec of VOLUME12_DAO_TRACE_REWARD_SOURCES) {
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
    nodes.includes('node_v12_m19_palaces_survey') &&
    bosses.includes('v12_boss_core_palace_emperor') &&
    verifiedDaoTraceInsight >= 90;
  const rawRp = input.researchProgress;
  const conPreDeepVerified = Math.min(normalizeV12ResearchPct(rawRp.consciousnessPct), Math.min(100, conBase));
  const p7PrereqOk =
    p6PrereqOk &&
    nodes.includes('node_v12_m20_revival_circuit_study') &&
    nodes.includes('node_v12_m21_consciousness_spectrum') &&
    flags.includes('flag_v12_ch6_core_complete') &&
    flags.includes('flag_v12_revival_research_done') &&
    conPreDeepVerified >= 75 &&
    verifiedDaoTraceInsight >= 103;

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

  // Revival sequential action gain (Netherworld Seal -> Final Cut)
  const hasSealSource =
    puzzles.includes('puz_v12_netherworld_archive_decode') ||
    bosses.includes('v12_boss_netherworld_sovereign') ||
    quests.includes('q_v12_h04_samsara_source');
  const sealTxs = takeContiguousTxs('act_res_rev_seal_analysis', p5PrereqOk && hasSealSource);
  const sealRuns = sealTxs.length;
  const revAfterSeal = revBase + sealRuns * 10;
  const revFinalTxs = takeContiguousTxs(
    'act_res_rev_final_cut',
    p7PrereqOk && revAfterSeal >= 85 && nodes.includes('node_v12_m20_revival_circuit_study')
  );
  const revFinalRuns = revFinalTxs.length;
  const explainableRev = Math.min(VOLUME12_RESEARCH_PCT_MAX, revAfterSeal + revFinalRuns * 5);

  const verifiedActionCounts: Record<string, number> = {};
  if (l1Runs > 0) verifiedActionCounts['act_res_pri_l1_analysis'] = l1Runs;
  if (l2Runs > 0) verifiedActionCounts['act_res_pri_l2_analysis'] = l2Runs;
  if (priDeepRuns > 0) verifiedActionCounts['act_res_pri_l2_deep_synthesis'] = priDeepRuns;
  if (sealRuns > 0) verifiedActionCounts['act_res_rev_seal_analysis'] = sealRuns;
  if (revFinalRuns > 0) verifiedActionCounts['act_res_rev_final_cut'] = revFinalRuns;
  if (conFinalRuns > 0) verifiedActionCounts['act_res_con_final_synthesis'] = conFinalRuns;

  const verifiedResearchTransactions: Volume12ResearchActionTransaction[] = [
    ...l1Txs,
    ...l2Txs,
    ...priDeepTxs,
    ...sealTxs,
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
      const m19Done = nodes.includes('node_v12_m19_palaces_survey');
      const coreBossDone = bosses.includes('v12_boss_core_palace_emperor');
      pushReq(
        m18Done && m19Done,
        'XII-18 / XII-19 核心外殿探查',
        `${(m18Done ? 1 : 0) + (m19Done ? 1 : 0)} / 2`,
        '2 / 2',
        '需先完成 XII-18 与 XII-19 核心外殿探索节点。'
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
      const m20Done = nodes.includes('node_v12_m20_revival_circuit_study');
      const m21Done = nodes.includes('node_v12_m21_consciousness_spectrum');
      const ch6Done = flags.includes('flag_v12_ch6_core_complete') && flags.includes('flag_v12_revival_research_done');
      pushReq(
        m20Done && m21Done && ch6Done,
        '第六篇高原核心全通与频谱/回路测绘',
        m20Done && m21Done && ch6Done ? '已达成' : '未达成',
        '已达成',
        '需完成 XII-20 复活回路、XII-21 意识频谱测绘及第六篇全部主线。'
      );
      pushReq(
        rp.consciousnessPct >= 75,
        '实证高原意识研究进度',
        `${rp.consciousnessPct}%`,
        '75%',
        `可验证高原意识研究需达到 75%（当前 ${rp.consciousnessPct}%）。`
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
    'plotFlags' | 'defeatedBosses' | 'codexMonsterKills' | 'ancestorVictoryEvents' | 'hasExplicitAncestorVictoryEvents'
  >
): {
  altarFinalBattle: Volume12State['altarFinalBattle'];
  ancestorsTracker: Record<string, Volume12AncestorRecord>;
  altarOriginShattered: boolean;
  verifiedAncestorVictoryEvents: Volume12AncestorVictoryEvent[];
} {
  const nodesRemaining: [boolean, boolean, boolean, boolean] =
    Array.isArray(rawBattle?.nodesRemaining) && rawBattle.nodesRemaining.length === 4
      ? [
          Boolean(rawBattle.nodesRemaining[0]),
          Boolean(rawBattle.nodesRemaining[1]),
          Boolean(rawBattle.nodesRemaining[2]),
          Boolean(rawBattle.nodesRemaining[3]),
        ]
      : [true, true, true, true];
  const nodeHp: [number, number, number, number] =
    Array.isArray(rawBattle?.nodeHp) && rawBattle.nodeHp.length === 4
      ? [
          Math.max(0, Number(rawBattle.nodeHp[0]) || 0),
          Math.max(0, Number(rawBattle.nodeHp[1]) || 0),
          Math.max(0, Number(rawBattle.nodeHp[2]) || 0),
          Math.max(0, Number(rawBattle.nodeHp[3]) || 0),
        ]
      : [V12_ALTAR_NODE_MAX_HP, V12_ALTAR_NODE_MAX_HP, V12_ALTAR_NODE_MAX_HP, V12_ALTAR_NODE_MAX_HP];

  const allNodesDestroyed = nodesRemaining.every((rem) => !rem);
  const hasEvidence = Boolean(evidence);

  // 3A3-2 (3A3-1 Legacy P2 #1): No-evidence Fail-Closed! Never preserve uncorroborated ancestor kills or endgame shatter flags.
  if (!hasEvidence) {
    return {
      altarOriginShattered: false,
      ancestorsTracker: {},
      verifiedAncestorVictoryEvents: [],
      altarFinalBattle: {
        active: Boolean(rawBattle?.active),
        route: rawBattle?.route === 'force' || rawBattle?.route === 'sages' ? rawBattle.route : null,
        nodesRemaining,
        nodeHp,
        sourceBreakWindowSec: Math.max(0, Number(rawBattle?.sourceBreakWindowSec) || 0),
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
      } else {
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
        const revivalObservedCount = Math.min(suppressedCount, rawRev);
        if (!hasExplicitEvents && verifiedEventsForId === 0 && suppressedCount > 0) {
          for (let k = 0; k < suppressedCount; k += 1) {
            verifiedAncestorVictoryEvents.push({
              eventId: `v12_legacy_${id}_${k + 1}`,
              ancestorId: id,
              source: 'legacy_migration',
              timestamp: 1,
            });
          }
        }
        ancestorsTracker[id] = {
          suppressedCount,
          revivalObservedCount,
          permanentlyTerminated: rawTerm && altarOriginShattered && suppressedCount >= 1,
        };
      }
    }
  }

  return {
    altarOriginShattered,
    ancestorsTracker,
    verifiedAncestorVictoryEvents,
    altarFinalBattle: {
      active: Boolean(rawBattle?.active),
      route: rawBattle?.route === 'force' || rawBattle?.route === 'sages' ? rawBattle.route : null,
      nodesRemaining,
      nodeHp,
      sourceBreakWindowSec: Math.max(0, Number(rawBattle?.sourceBreakWindowSec) || 0),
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
    },
  };
}

export function normalizeV12EndingType(val: unknown): Volume12EndingType {
  if (typeof val !== 'string' || !VALID_V12_ENDINGS.has(val)) return 'none';
  if (val === 'fall_ominous') return 'corruption_ending';
  return val as Volume12EndingType;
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

function convergeV12EndingsFromContext(params: {
  rawEndingHistory?: unknown;
  rawBadEndingLockedReason: unknown;
  hasExternalEvidence: boolean;
  stageId: Volume12R29StageId;
  authorityLevel: Volume12AuthorityLevel;
  primordialResearch: Volume12State['primordialResearch'];
  altarFinalBattle: Volume12State['altarFinalBattle'];
  verifiedEvidence: V12VerifiedAuthorityEvidence | null;
  plotFlags: readonly string[];
  defeatedBosses: readonly string[];
}): {
  endingReached: Volume12EndingType;
  endingHistory: Volume12EndingType[];
  endingLocked: boolean;
  badEndingLockedReason: string | null;
  copperCoffinLordPrereqUnlocked: boolean;
  shatterOriginVerified: boolean;
  corruptionVerified: boolean;
  sealDarknessVerified: boolean;
} {
  const {
    rawEndingHistory,
    rawBadEndingLockedReason,
    hasExternalEvidence,
    verifiedEvidence,
    plotFlags,
    defeatedBosses,
  } = params;

  if (!hasExternalEvidence || !verifiedEvidence) {
    return {
      endingReached: 'none',
      endingHistory: [],
      endingLocked: false,
      badEndingLockedReason: null,
      copperCoffinLordPrereqUnlocked: false,
      shatterOriginVerified: false,
      corruptionVerified: false,
      sealDarknessVerified: false,
    };
  }

  const normalizedRawHistory = Array.isArray(rawEndingHistory)
    ? rawEndingHistory
        .map(normalizeV12EndingType)
        .filter((e): e is Exclude<Volume12EndingType, 'none'> => e !== 'none')
    : [];

  const hasCorruptionFlag =
    plotFlags.includes('flag_v12_ending_corruption') ||
    plotFlags.includes('flag_v12_ending_fall_ominous');
  const hasShatterFlag = plotFlags.includes('flag_v12_ending_shatter_origin');
  const hasSealFlag = plotFlags.includes('flag_v12_ending_seal_darkness');

  const shatterWorldComplete = isV12ShatterOriginWorldEvidenceComplete({
    stageId: params.stageId,
    authorityLevel: params.authorityLevel,
    primordialResearch: params.primordialResearch,
    altarFinalBattle: params.altarFinalBattle,
    verifiedEvidence,
    plotFlags,
    defeatedBosses,
  });

  const shatterOriginVerified = hasShatterFlag && shatterWorldComplete;
  const corruptionVerified = hasCorruptionFlag;
  const sealDarknessVerified = hasSealFlag;

  // Irreversible canonical true ending ALWAYS outranks any conflicting/legacy bad-ending flag
  if (shatterOriginVerified) {
    const hadSealBefore =
      sealDarknessVerified || normalizedRawHistory.includes('seal_darkness');
    const history: Volume12EndingType[] = hadSealBefore
      ? ['seal_darkness', 'shatter_origin']
      : ['shatter_origin'];
    return {
      endingReached: 'shatter_origin',
      endingHistory: history,
      endingLocked: true,
      badEndingLockedReason: null,
      copperCoffinLordPrereqUnlocked: true,
      shatterOriginVerified: true,
      corruptionVerified: false,
      sealDarknessVerified,
    };
  }

  if (corruptionVerified) {
    const hadSealBefore =
      sealDarknessVerified || normalizedRawHistory.includes('seal_darkness');
    const history: Volume12EndingType[] = hadSealBefore
      ? ['seal_darkness', 'corruption_ending']
      : ['corruption_ending'];
    return {
      endingReached: 'corruption_ending',
      endingHistory: history,
      endingLocked: true,
      badEndingLockedReason:
        typeof rawBadEndingLockedReason === 'string' && rawBadEndingLockedReason.trim()
          ? rawBadEndingLockedReason
          : '在第七篇黑暗祭坛承受高浓度原初侵蚀同化（>=95），坠入不可逆侵蚀坏结局。',
      copperCoffinLordPrereqUnlocked: false,
      shatterOriginVerified: false,
      corruptionVerified: true,
      sealDarknessVerified,
    };
  }

  if (sealDarknessVerified) {
    return {
      endingReached: 'seal_darkness',
      endingHistory: ['seal_darkness'],
      endingLocked: false,
      badEndingLockedReason: null,
      copperCoffinLordPrereqUnlocked: false,
      shatterOriginVerified: false,
      corruptionVerified: false,
      sealDarknessVerified: true,
    };
  }

  return {
    endingReached: 'none',
    endingHistory: [],
    endingLocked: false,
    badEndingLockedReason: null,
    copperCoffinLordPrereqUnlocked: false,
    shatterOriginVerified: false,
    corruptionVerified: false,
    sealDarknessVerified: false,
  };
}

export function cloneVolume12State(
  src?: Partial<Volume12State>,
  evidence?: Volume12AnlanEvidenceContext
): Volume12State {
  const base = createDefaultVolume12State();
  if (!src) return base;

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

  const evFlags = Array.isArray(evidence?.plotFlags) ? evidence.plotFlags : [];
  const evBosses = Array.isArray(evidence?.defeatedBosses) ? evidence.defeatedBosses : [];
  const evNodes = Array.isArray(evidence?.completedNodes) ? evidence.completedNodes : [];
  const evPuzzles = Array.isArray(evidence?.solvedPuzzleIds) ? evidence.solvedPuzzleIds : [];
  const evQuests = Array.isArray(evidence?.claimedQuestIds) ? evidence.claimedQuestIds : [];

  const {
    altarFinalBattle: sanitizedAltarBattle,
    ancestorsTracker,
    altarOriginShattered,
    verifiedAncestorVictoryEvents,
  } = sanitizeV12AltarAndAncestors(src.altarFinalBattle, src.ancestorsTracker, evidence);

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
  if (authReconcile.reconciled && authReconcile.reason) {
    const now = Date.now();
    authorityHistory.push({
      from: authReconcile.fromLevel,
      to: authReconcile.level,
      timestamp: now,
      kind: 'fail_closed_reconcile',
      reason: authReconcile.reason,
    });
    logs.unshift({
      id: `v12_auth_reconcile_${now}`,
      timestamp: now,
      message: authReconcile.reason,
    });
    if (logs.length > 60) logs.length = 60;
  }

  const convergedEnding = convergeV12EndingsFromContext({
    rawEndingHistory: src.endingHistory,
    rawBadEndingLockedReason: src.badEndingLockedReason,
    hasExternalEvidence: Boolean(evidence),
    stageId: stageDef.id,
    authorityLevel: authReconcile.level,
    primordialResearch,
    altarFinalBattle: sanitizedAltarBattle,
    verifiedEvidence: resolvedEvidenceForEnding,
    plotFlags: evFlags,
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
    v12Corruption: Math.max(0, Math.min(100, Number(src.v12Corruption) || 0)),
    v12CorruptionLastSettledAt:
      typeof src.v12CorruptionLastSettledAt === 'number' && Number.isFinite(src.v12CorruptionLastSettledAt)
        ? src.v12CorruptionLastSettledAt
        : null,
    primordialResearch,
    anlanState: verifiedAnlan,
    tenFiendsDefeated,
    ancestorsTracker,
    altarFinalBattle: sanitizedAltarBattle,
    endingReached: convergedEnding.endingReached,
    endingHistory: convergedEnding.endingHistory,
    endingLocked: convergedEnding.endingLocked,
    badEndingLockedReason: convergedEnding.badEndingLockedReason,
    copperCoffinLordPrereqUnlocked: convergedEnding.copperCoffinLordPrereqUnlocked,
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
    v12Achievements: Array.isArray(src.v12Achievements)
      ? Array.from(new Set(src.v12Achievements.filter((x) => typeof x === 'string')))
      : [],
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
  if (isV12Map(targetMapId)) {
    const auth = checkV12OperationAuthority(state, 'map_travel', targetMapId);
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
  now = Date.now()
): {
  reconciled: boolean;
  fromLevel: Volume12AuthorityLevel;
  currentLevel: Volume12AuthorityLevel;
  reason?: string;
} {
  const v12 = ensureVolume12State(state);
  const evInput = extractV12AuthorityEvidenceFromState(state);

  // Sanitize altarFinalBattle & ancestorsTracker consistently against world/combat evidence
  const sanitizedEndgame = sanitizeV12AltarAndAncestors(v12.altarFinalBattle, v12.ancestorsTracker, {
    plotFlags: evInput.plotFlags,
    defeatedBosses: evInput.defeatedBosses,
    codexMonsterKills: evInput.codexMonsterKills,
    ancestorVictoryEvents: evInput.ancestorVictoryEvents,
    hasExplicitAncestorVictoryEvents: evInput.hasExplicitAncestorVictoryEvents,
  });
  v12.altarFinalBattle = sanitizedEndgame.altarFinalBattle;
  v12.ancestorsTracker = sanitizedEndgame.ancestorsTracker;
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

  // Converge endings, legacy fall_ominous migration, & forged ending flag stripping
  const stageDef = getCanonicalV12R29StageInfo(state);
  const convergedEnding = convergeV12EndingsFromContext({
    rawEndingHistory: v12.endingHistory,
    rawBadEndingLockedReason: v12.badEndingLockedReason,
    hasExternalEvidence: true,
    stageId: stageDef.id,
    authorityLevel: res.level,
    primordialResearch: v12.primordialResearch,
    altarFinalBattle: v12.altarFinalBattle,
    verifiedEvidence: verified,
    plotFlags: evInput.plotFlags,
    defeatedBosses: evInput.defeatedBosses,
  });
  v12.endingReached = convergedEnding.endingReached;
  v12.endingHistory = convergedEnding.endingHistory;
  v12.endingLocked = convergedEnding.endingLocked;
  v12.badEndingLockedReason = convergedEnding.badEndingLockedReason;
  v12.copperCoffinLordPrereqUnlocked = convergedEnding.copperCoffinLordPrereqUnlocked;

  if (state.lore && Array.isArray(state.lore.plotFlags)) {
    if (convergedEnding.shatterOriginVerified) {
      grantPlotFlag(state, 'flag_v12_ending_shatter_origin');
      grantPlotFlag(state, 'flag_v12_copper_coffin_lord_prereq');
      state.lore.plotFlags = state.lore.plotFlags.filter(
        (fl) => fl !== 'flag_v12_ending_corruption' && fl !== 'flag_v12_ending_fall_ominous'
      );
    } else {
      state.lore.plotFlags = state.lore.plotFlags.filter(
        (fl) => fl !== 'flag_v12_ending_shatter_origin' && fl !== 'flag_v12_copper_coffin_lord_prereq'
      );
      if (convergedEnding.corruptionVerified) {
        if (!state.lore.plotFlags.includes('flag_v12_ending_corruption')) {
          grantPlotFlag(state, 'flag_v12_ending_corruption');
        }
        state.lore.plotFlags = state.lore.plotFlags.filter(
          (fl) => fl !== 'flag_v12_ending_fall_ominous'
        );
      }
    }
  }

  if (res.reconciled && res.reason) {
    if (!Array.isArray(v12.authorityHistory)) {
      v12.authorityHistory = [];
    }
    v12.authorityHistory.push({
      from: res.fromLevel,
      to: res.level,
      timestamp: now,
      kind: 'fail_closed_reconcile',
      reason: res.reason,
    });
    pushV12Log(state, res.reason, now);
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
  const now = typeof options?.now === 'number' && Number.isFinite(options.now) ? options.now : Date.now();
  const currentLevel = normalizeV12AuthorityLevel(v12.authorityLevel);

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

function tryAdvanceV12AuthorityStep(state: GameState, now = Date.now()): boolean {
  if (!isModEnabled(state, 'perfect_zhetian') || state.realmIndex !== 29 || !state.volume12?.enteredAt) {
    return false;
  }
  const res = advanceV12AuthorityLevel(state, { now });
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
      return VOLUME12_RESEARCH_ACTION_MIN_AUTHORITY[targetId] ?? 'P10';
    }
    case 'exploration_node': {
      if (!targetId) return 'P10';
      const node = VOLUME12_NODES.find((n) => n.id === targetId);
      if (!node) return targetId.startsWith('node_v12_') ? 'P10' : 'P0';
      return VOLUME12_MAP_MIN_AUTHORITY[node.mapId] ?? 'P10';
    }
    case 'puzzle': {
      if (!targetId) return 'P10';
      const puz = VOLUME12_PUZZLES[targetId];
      if (!puz) return targetId.startsWith('puz_v12_') ? 'P10' : 'P0';
      return VOLUME12_MAP_MIN_AUTHORITY[puz.mapId] ?? 'P10';
    }
    case 'quest': {
      if (!targetId) return 'P10';
      const q = VOLUME12_QUESTS.find((item) => item.id === targetId);
      if (!q) return targetId.startsWith('q_v12_') ? 'P10' : 'P0';
      if (q.requiredMapId && VOLUME12_MAP_MIN_AUTHORITY[q.requiredMapId]) {
        return VOLUME12_MAP_MIN_AUTHORITY[q.requiredMapId];
      }
      return 'P0';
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
  }
}

/**
 * 第十二卷执行层集中鉴权入口（Fail-Closed）：
 * 统一用于地图切换、R29内部突破、研究动作、探索节点/谜题、第十二卷任务、首领战斗及 XII-24 终局祭坛预留接口。
 */
export function checkV12OperationAuthority(
  state: GameState,
  domain: Volume12AuthorityOperationDomain,
  targetId?: string
): Volume12OperationAuthorityResult {
  const requiredLevel = getRequiredV12AuthorityForOperation(domain, targetId);
  const rawCur = normalizeV12AuthorityLevel(state.volume12?.authorityLevel);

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
export function checkV12AltarAuthority(state: GameState): Volume12OperationAuthorityResult {
  return checkV12OperationAuthority(state, 'altar_final', VOLUME12_ALTAR_FINAL_MAP_ID);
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
  reconcileV12AuthorityProgress(state, now);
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
  now = Date.now(),
  options?: Volume12RecordVictoryOptions
): void {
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
    const cur = v12.ancestorsTracker[monsterId] ?? {
      suppressedCount: 0,
      revivalObservedCount: 0,
      permanentlyTerminated: false,
    };
    const existingEvents = sanitizeV12AncestorVictoryEvents(state.v12AncestorVictoryEvents);
    const verifiedBefore = resolveVerifiedV12AncestorVictoryEvents(
      existingEvents,
      state.defeatedBosses ?? [],
      state.codex?.monsters
    );
    const eventsForAncestor = verifiedBefore.filter((e) => e.ancestorId === monsterId);

    const hasExplicitEventId =
      typeof options?.victoryEventId === 'string' && options.victoryEventId.trim().length > 0;
    const targetEventId = hasExplicitEventId
      ? options!.victoryEventId!.trim()
      : `v12_fallback_first_${monsterId}`;

    const duplicateEvent = existingEvents.some((e) => e.eventId === targetEventId);
    const fallbackBlocked =
      !hasExplicitEventId && (eventsForAncestor.length >= 1 || cur.suppressedCount >= 1);

    if (!duplicateEvent && !fallbackBlocked && eventsForAncestor.length < codexKills) {
      const safeNow = typeof now === 'number' && Number.isFinite(now) && now > 0 ? now : Date.now();
      const newEv: Volume12AncestorVictoryEvent = {
        eventId: targetEventId,
        ancestorId: monsterId,
        source: options?.victorySource ?? 'online_combat',
        timestamp: safeNow,
      };
      state.v12AncestorVictoryEvents = [...existingEvents, newEv];
      cur.suppressedCount = Math.min(codexKills, Math.max(cur.suppressedCount + 1, eventsForAncestor.length + 1));
      if (isV12TrueAncestorTerminationEvidenceValid(state)) {
        cur.permanentlyTerminated = true;
      } else {
        cur.revivalObservedCount = Math.min(cur.suppressedCount, cur.revivalObservedCount + 1);
        cur.permanentlyTerminated = false;
      }
    } else if (!isV12TrueAncestorTerminationEvidenceValid(state)) {
      cur.permanentlyTerminated = false;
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

  // Stage XII-BATCH3-3A1: Settle one-time boss victory Dao Trace & Research rewards (idempotent)
  settleV12BossVictoryRewards(state, monsterId, now);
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
  now = Date.now()
): { ok: boolean; message: string } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { ok: false, message: '第十二卷尚未开启。' };
  }
  reconcileV12AuthorityProgress(state, now);
  const v12 = state.volume12;
  const curEnding = normalizeV12EndingType(v12.endingReached);
  if (curEnding !== 'none' && isV12EndingIrreversible(curEnding)) {
    return {
      ok: false,
      message: `已达成不可逆结局【${VOLUME12_ENDING_RULES[curEnding]?.label ?? curEnding}】，无法重新开启 XII-24 终局决战。`,
    };
  }
  const altarAuth = checkV12AltarAuthority(state);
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

  const breakWindow = studiedOk && crackedOk ? (route === 'sages' ? 35 : 20) : 0;

  v12.altarFinalBattle = {
    ...v12.altarFinalBattle,
    active: true,
    route,
    interferenceBlocked: interferenceBlockedOk,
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
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt || !state.volume12?.altarFinalBattle?.active) {
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
      message: '须先在【XII-24 原初终极祭坛】主动开启最终决战状态。',
    };
  }
  if (state.currentMapId !== VOLUME12_ALTAR_FINAL_MAP_ID) {
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
      message: '必须在【XII-24 原初终极祭坛】境内方可攻击祭坛本源节点。',
    };
  }
  const altarAuth = checkV12AltarAuthority(state);
  if (!altarAuth.ok) {
    return {
      ok: false,
      effectiveDamage: 0,
      nodeDestroyed: false,
      allNodesDestroyed: false,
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
  const effectiveDamage = windowOpen
    ? Math.max(1, safeRawDamage)
    : Math.max(1, Math.round(safeRawDamage * 0.001)); // 99.9% shield mitigation when break window closed

  const nextHp = Math.max(0, battle.nodeHp[nodeIndex] - effectiveDamage);
  battle.nodeHp[nodeIndex] = nextHp;
  const nodeDestroyed = nextHp <= 0;
  if (nodeDestroyed) {
    battle.nodesRemaining[nodeIndex] = false;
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
    message: windowOpen
      ? `破源重击命中第 ${nodeIndex + 1} 枚本源节点，造成真实伤害！`
      : `本源护盾激活（99.9% 减伤），请先完成破源研究并阻断高原意识修复！`,
  };
}

export function resolveVolume12Ending(
  state: GameState,
  requestedEnding: 'seal_darkness' | 'shatter_origin' = 'shatter_origin',
  now = Date.now()
): { ok: boolean; ending: Volume12EndingType; message: string } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.volume12?.enteredAt) {
    return { ok: false, ending: 'none', message: '第十二卷尚未开启。' };
  }
  const v12 = state.volume12;
  reconcileV12AuthorityProgress(state, now);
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

  // Bad ending priority when Chapter 7 corruption >= 95 (overrides none OR seal_darkness)
  const inCh7 =
    state.currentMapId === 'xii_m22_myriad_ancestor_altar_periphery' ||
    state.currentMapId === 'xii_m23_ten_ancestor_oblivion_hall' ||
    state.currentMapId === 'xii_m24_primordial_ultimate_altar';
  if (inCh7 && v12.v12Corruption >= V12_CORRUPTION_BAD_ENDING_THRESHOLD) {
    v12.endingReached = 'corruption_ending';
    const historySet = new Set(
      (v12.endingHistory ?? [])
        .map(normalizeV12EndingType)
        .filter((e): e is Exclude<Volume12EndingType, 'none'> => e !== 'none')
    );
    historySet.add('corruption_ending');
    v12.endingHistory = Array.from(historySet);
    v12.endingLocked = true;
    v12.badEndingLockedReason = '在第七篇黑暗祭坛承受高浓度原初侵蚀同化（>=95），坠入不可逆侵蚀坏结局。';
    v12.altarFinalBattle.active = false;
    v12.copperCoffinLordPrereqUnlocked = false;
    grantPlotFlag(state, 'flag_v12_ending_corruption');
    const msg = '【结局③ · 侵蚀堕化】在黑暗祭坛受高浓度原初侵蚀同化，坠入不可逆终极坏结局路线。';
    pushV12Log(state, msg, now);
    return { ok: true, ending: 'corruption_ending', message: msg };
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
    v12.altarFinalBattle.ancestorsTerminated = true;
    for (const aid of VOLUME12_ANCESTOR_BOSS_IDS) {
      const rec = v12.ancestorsTracker[aid] ?? {
        suppressedCount: 1,
        revivalObservedCount: 0,
        permanentlyTerminated: true,
      };
      rec.permanentlyTerminated = true;
      v12.ancestorsTracker[aid] = rec;
    }
    v12.copperCoffinLordPrereqUnlocked = true;
    grantPlotFlag(state, 'flag_v12_ending_shatter_origin');
    grantPlotFlag(state, 'flag_v12_copper_coffin_lord_prereq');
    syncVolume12Progress(state);
    checkAndGrantAchievements(state);
    const msg =
      '【真结局② · 永久破源】11 项终局条件实证全通，斩断十大始祖复活根基，正式解锁【祭道之上·三世铜棺之主】挑战前置（保留原著终局保护，未自动破境或代战）！';
    pushV12Log(state, msg, now);
    return { ok: true, ending: 'shatter_origin', message: msg };
  }

  // requestedEnding === 'seal_darkness'
  if (curEnding === 'seal_darkness') {
    return {
      ok: false,
      ending: 'seal_darkness',
      message: '已达成【暂封黑暗】结局，不可重复结算；仅可在补全全部 11 项条件后单向升级为【永久破源（shatter_origin）】。',
    };
  }

  v12.endingReached = 'seal_darkness';
  v12.endingHistory = ['seal_darkness'];
  v12.endingLocked = false;
  v12.badEndingLockedReason = null;
  v12.copperCoffinLordPrereqUnlocked = false;
  v12.altarFinalBattle.active = false;
  grantPlotFlag(state, 'flag_v12_ending_seal_darkness');
  const msg = '【结局① · 暂封黑暗】重创外围黑暗祭坛令大祭循环暂时休止，始祖退回沉眠（仍可单向升级为永久破源）。';
  pushV12Log(state, msg, now);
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
  reconcileV12AuthorityProgress(state);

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

    const baseTs = typeof now === 'number' && Number.isFinite(now) && now > 0 ? Math.floor(now) : Date.now();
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
  tryAdvanceV12AuthorityStep(state);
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
  const flags = state.lore?.plotFlags ?? [];
  if (flags.includes('flag_v12_ch1_channel_complete')) {
    recordV12DaoTraceSource(state, 'dao_ch1_complete');
  }
  if (flags.includes('flag_v12_ch2_channel_complete')) {
    recordV12DaoTraceSource(state, 'dao_ch2_complete');
  }
  if (flags.includes('flag_v12_ch3_channel_complete')) {
    recordV12DaoTraceSource(state, 'dao_ch3_complete');
  }
  tryAdvanceV12AuthorityStep(state);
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
  tryAdvanceV12AuthorityStep(state, now);
}
