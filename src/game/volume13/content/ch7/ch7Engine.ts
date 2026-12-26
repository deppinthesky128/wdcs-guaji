/**
 * Stage XIII-CONTENT-07 (WP-01..WP-16):
 * Authoritative Chapter 7「原初之地」Runtime Engine.
 *
 * Guarantees:
 * - Inherits real Chapter 6 closed save (T08 / Q9 / 204 DaoFruit / P06=S2) without resetting or fabricating resources.
 * - Strict content open gate: ONLY CONTENT-01..07 (XIII-01..28) are open;
 *   CONTENT-08 (XIII-29..32), all 8 independent hidden maps (XIII-H01..H08),
 *   all 6 reconstructed worlds (RW01..RW06) active state, T11/T12, Q11/Q12,
 *   ANCHOR-04, P05, FB01, RB22..RB24, and all formal endings remain CLOSED.
 * - Dual-stage progression:
 *   1) XIII-25~27 reachable at T08/Q9 -> legal claim of deferred XIII-24 1 world_heart -> Primordial Research PR-01..PR-09
 *      (+6 transcend_mark) -> RB19/RB20/RB21 (+3 world_heart) -> DF_S09 (+26 -> 230 DaoFruit) -> T09 breakthrough
 *   2) T09 -> XIII-28 -> CT-B07 causal branch -> AUTH-04 (破命) A4 qualification (NOT free A4) ->
 *      5-phase CB07 原初残响 (+2 world_heart, +4 transcend_mark; legal T09 playable) ->
 *      Q10 (+3 transcend_mark) -> P07 S0->S1->S2 (+2 world_heart, +3 transcend_mark) ->
 *      DF_S10 (+25 -> 255 DaoFruit) -> T10 breakthrough -> Ch7 formal closure (ch7Closed=true)
 * - Canon Protection: NEVER allows history rewrite, unique relic duplication, or Nameless Patient / Copper Coffin Master lethal fight.
 * - Real V12 host panel dataflow + monotonic V13 normalization + 0.35s APS floor + zero NaN/Infinity.
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13AutoExploreStrategyId,
  type V13Ch7ContentState,
  type V13Currencies,
  type V13PersistenceAdapter,
  type V13PrimordialResearchEntryState,
  type V13PrimordialResearchStage,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import {
  mintV13CompletionIssuerSeal,
  mintV13DomainAuthSeal,
} from '../../domain/authorityToken';
import { recordV13EventCompletion } from '../../domain/completionAuthority';
import { grantV13Permission } from '../../domain/permissionService';
import { advanceV13ProofState, grantV13DaoFruit } from '../../domain/proofAndFruitService';
import { grantV13AuthorityQualificationTier } from '../../domain/authority/authorityService';
import { executeV13Breakthrough } from '../../domain/realmService';
import { V13_MAIN_OFFLINE_CAP_MS, V13_STAGE_CONFIG_MAP } from '../../domain/realmConfig';
import { previewV13DaoBuildEffects } from '../../domain/loadout/buildService';
import {
  exploreV13CausalProjection,
  unlockV13CausalNode,
} from '../../domain/causal/causalService';
import { checkV13MapContentGate } from '../../host/v13ContentIntegrationContract';
import {
  extractV13HostCombatDataflow,
  type V13HostCombatDataflowTrace,
} from '../ch4/ch4Engine';
import {
  CH7_EXPLORATION_NODES,
  CH7_MAP_MAP,
  CH7_NODE_MAP,
  CH7_PRIMORDIAL_RESEARCH,
  CH7_PRIMORDIAL_RESEARCH_MAP,
  CH7_PROTECTED_CANON_ENTITIES,
  type V13Ch7MapId,
} from './ch7ExplorationData';
import {
  CH7_HIDDEN_EVENT_MAP,
  CH7_MAIN_QUEST_MAP,
  CH7_MAIN_QUESTS,
  CH7_REPEATABLE_EVENT_MAP,
  CH7_SIDE_QUEST_MAP,
} from './ch7QuestsAndEventsData';
import {
  CH7_APS_MIN_INTERVAL_SEC,
  CH7_BOSS_MAP,
  CH7_MAX_COMBAT_TICKS,
  CH7_MONSTER_MAP,
  type V13Ch7BossDef,
} from './ch7CombatData';
import { CH7_OPTIONAL_SINK_MAP } from './ch7EconomyLedger';

type V13HostPersistenceAdapter = Parameters<typeof executeV13Breakthrough>[1]['hostPersistenceAdapter'];

export interface Ch7ActionResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly summary?: string;
  readonly txId?: string;
}

export interface Ch7CombatPlayerPanel {
  readonly stage: 'T08' | 'T09' | 'T10';
  readonly atk: number;
  readonly def: number;
  readonly maxHp: number;
  readonly attackIntervalSec: number;
  readonly critRate: number;
  readonly critMult: number;
  readonly dmgReductionPct: number;
  readonly regenPctPerTick: number;
  readonly primaryDaoId: string | null;
  readonly secondaryDaoIds: readonly string[];
  readonly fusionId: string | null;
  readonly fusionSynergyPct: number;
  readonly authorityLevels: Readonly<Record<string, number>>;
  readonly steleResonanceBonusPct: number;
  readonly dataflowTrace?: V13HostCombatDataflowTrace;
}

export interface Ch7CombatPhaseRecord {
  readonly phaseIndex: number;
  readonly phaseId: string;
  readonly phaseName: string;
  readonly counterAuthorityId: string;
  readonly counterApplied: boolean;
  readonly wrongCounterTriggered: boolean;
  readonly ticksSpent: number;
  readonly damageDealt: number;
  readonly damageTaken: number;
}

export interface Ch7CombatResult extends Ch7ActionResult {
  readonly targetId: string;
  readonly targetName: string;
  readonly isBoss: boolean;
  readonly victory: boolean;
  readonly elapsedSec: number;
  readonly ticksExecuted: number;
  readonly totalDamageDealt: number;
  readonly totalDamageTaken: number;
  readonly remainingPlayerHpRatio: number;
  readonly remainingEnemyHpRatio: number;
  readonly effectiveAttackIntervalSec: number;
  readonly apsClamped: boolean;
  readonly phaseRecords: readonly Ch7CombatPhaseRecord[];
  readonly firstClearGranted: boolean;
  readonly rewardApplied: Partial<V13Currencies>;
  readonly panelSnapshot: Ch7CombatPlayerPanel;
}

export interface Ch7OfflineResult extends Ch7ActionResult {
  readonly requestedElapsedMs: number;
  readonly effectiveElapsedMs: number;
  readonly cappedAt24h: boolean;
  readonly rewardApplied: Partial<V13Currencies>;
  readonly daoExpDelta: string;
}

function stageIndex(stage: string): number {
  return V13_REALM_STAGES.indexOf(stage as (typeof V13_REALM_STAGES)[number]);
}

function permIndex(perm: string): number {
  return V13_PERMISSION_LEVELS.indexOf(perm as (typeof V13_PERMISSION_LEVELS)[number]);
}

function isCh7MapId(mapId: string): mapId is V13Ch7MapId {
  return mapId === 'XIII-25' || mapId === 'XIII-26' || mapId === 'XIII-27' || mapId === 'XIII-28';
}

function canAfford(cur: V13Currencies, cost: Partial<V13Currencies>): boolean {
  if ((cost.dao_origin ?? 0) > cur.dao_origin) return false;
  if ((cost.primal_source ?? 0) > cur.primal_source) return false;
  if ((cost.time_crystal ?? 0) > cur.time_crystal) return false;
  if ((cost.karma_shard ?? 0) > cur.karma_shard) return false;
  if ((cost.void_essence ?? 0) > cur.void_essence) return false;
  if ((cost.true_self_mark ?? 0) > cur.true_self_mark) return false;
  if ((cost.world_heart ?? 0) > cur.world_heart) return false;
  if ((cost.transcend_mark ?? 0) > cur.transcend_mark) return false;
  return true;
}

function appendLog(logs: string[], entry: string): void {
  logs.push(entry);
  if (logs.length > 80) {
    logs.splice(0, logs.length - 80);
  }
}

export function createDefaultCh7ContentState(): V13Ch7ContentState {
  const primordialResearch: Record<string, V13PrimordialResearchEntryState> = {};
  for (const r of CH7_PRIMORDIAL_RESEARCH) {
    primordialResearch[r.researchId] = {
      researchId: r.researchId,
      stage: 'undiscovered',
      evidenceIds: [],
      crossVerified: false,
      classification: r.classification,
      rewardClaimed: false,
      completionId: null,
      updatedAt: null,
    };
  }
  return {
    initialized: false,
    currentMapId: 'XIII-25',
    unlockedMapIds: ['XIII-25'],
    completedNodeIds: [],
    completedMainQuestIds: [],
    completedSideQuestIds: [],
    triggeredHiddenEventIds: [],
    repeatableEventCounts: {},
    primordialResearch,
    crossVerifiedEvidenceIds: [],
    clearedMonsterIds: [],
    clearedBossIds: [],
    xiii24DeferredWorldHeartClaimed: false,
    auth04A4Qualified: false,
    ctB07FormalChoiceId: null,
    ctB07ProjectionExploredIds: [],
    dfS09Claimed: false,
    dfS10Claimed: false,
    t09Completed: false,
    t10Completed: false,
    q10Unlocked: false,
    p07Completed: false,
    chapterClosed: false,
    chapterClosedAt: null,
    optionalSinkClaims: {},
    lastOfflineSettledAt: null,
    lastAutoExploreStrategy: 'mainline_first',
    recentLogs: [],
  };
}

export function ensureCh7ContentState(state: Volume13State): V13Ch7ContentState {
  if (!state.ch7Content) {
    return createDefaultCh7ContentState();
  }
  const merged = createDefaultCh7ContentState();
  const src = state.ch7Content;
  return {
    ...merged,
    ...src,
    unlockedMapIds: [...(src.unlockedMapIds ?? ['XIII-25'])],
    completedNodeIds: [...(src.completedNodeIds ?? [])],
    completedMainQuestIds: [...(src.completedMainQuestIds ?? [])],
    completedSideQuestIds: [...(src.completedSideQuestIds ?? [])],
    triggeredHiddenEventIds: [...(src.triggeredHiddenEventIds ?? [])],
    repeatableEventCounts: { ...(src.repeatableEventCounts ?? {}) },
    primordialResearch: {
      ...merged.primordialResearch,
      ...(src.primordialResearch ?? {}),
    },
    crossVerifiedEvidenceIds: [...(src.crossVerifiedEvidenceIds ?? [])],
    clearedMonsterIds: [...(src.clearedMonsterIds ?? [])],
    clearedBossIds: [...(src.clearedBossIds ?? [])],
    ctB07ProjectionExploredIds: [...(src.ctB07ProjectionExploredIds ?? [])],
    optionalSinkClaims: { ...(src.optionalSinkClaims ?? {}) },
    recentLogs: [...(src.recentLogs ?? [])],
  };
}

function checkCh7EntryPrereqs(state: Volume13State): { ok: boolean; errorCode: string | null; errorDetail: string | null } {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked' };
  }
  if (!state.ch6Content?.chapterClosed) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_REQUIRES_CH6_CLOSURE',
      errorDetail: 'Chapter 7 requires formal Chapter 6 closure (ch6Content.chapterClosed === true)',
    };
  }
  if (stageIndex(state.realmStage) < stageIndex('T08')) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_REQUIRES_T08',
      errorDetail: `Chapter 7 requires realmStage >= T08, current=${state.realmStage}`,
    };
  }
  if (permIndex(state.authorityTier) < permIndex('Q9')) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_REQUIRES_Q9',
      errorDetail: `Chapter 7 requires authorityTier >= Q9, current=${state.authorityTier}`,
    };
  }
  return { ok: true, errorCode: null, errorDetail: null };
}

export function initCh7Content(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) {
    return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  }
  if (state.ch7Content?.initialized) {
    return { ok: true, errorCode: null, errorDetail: null, state, summary: 'Chapter 7 already initialized' };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', 'V13_CH7_INIT', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'V13_CH7_INIT',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.initialized = true;
        ch7.currentMapId = 'XIII-25';
        if (!ch7.unlockedMapIds.includes('XIII-25')) ch7.unlockedMapIds.push('XIII-25');
        appendLog(ch7.recentLogs, '已继承第六篇终态（T08 / Q9 / 204道果），正式踏入第七篇「原初之地」·XIII-25 原初物质之海。');
        draft.ch7Content = ch7;
        draft.worldExploration.currentMapId = 'XIII-25';
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    txId: req.txId,
    summary: txRes.ok ? '已正式开启第七篇「原初之地」（零资源重置）' : undefined,
  };
}

export function enterCh7Map(
  state: Volume13State,
  req: { mapId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const gate = checkV13MapContentGate(req.mapId);
  if (!gate.allowed) {
    return {
      ok: false,
      errorCode: gate.errorCode ?? 'ERR_CONTENT_PENDING',
      errorDetail: gate.reason,
      state,
    };
  }
  if (!isCh7MapId(req.mapId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_INVALID_MAP_ID',
      errorDetail: `Map ${req.mapId} is not a Chapter 7 official map (XIII-25..XIII-28)`,
      state,
    };
  }
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) {
    return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  }
  const mapDef = CH7_MAP_MAP[req.mapId];
  const ch7Prev = ensureCh7ContentState(state);

  if (stageIndex(state.realmStage) < stageIndex(mapDef.requiredStage)) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_MAP_STAGE_NOT_MET',
      errorDetail: `Map ${req.mapId} requires stage >= ${mapDef.requiredStage}, current=${state.realmStage}`,
      state,
    };
  }
  if (permIndex(state.authorityTier) < permIndex(mapDef.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_MAP_PERMISSION_NOT_MET',
      errorDetail: `Map ${req.mapId} requires permission >= ${mapDef.requiredPermission}, current=${state.authorityTier}`,
      state,
    };
  }
  if (req.mapId === 'XIII-26' && !ch7Prev.clearedBossIds.includes('RB19')) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_PREREQ_BOSS_NOT_CLEARED',
      errorDetail: 'XIII-26 requires defeating RB19 in XIII-25 first',
      state,
    };
  }
  if (req.mapId === 'XIII-27' && !ch7Prev.clearedBossIds.includes('RB20')) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_PREREQ_BOSS_NOT_CLEARED',
      errorDetail: 'XIII-27 requires defeating RB20 in XIII-26 first',
      state,
    };
  }
  if (req.mapId === 'XIII-28' && !ch7Prev.clearedBossIds.includes('RB21')) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_PREREQ_BOSS_NOT_CLEARED',
      errorDetail: 'XIII-28 requires defeating RB21 in XIII-27 and completing T09 breakthrough',
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_ENTER_MAP:${req.mapId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_ENTER_MAP:${req.mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.initialized = true;
        ch7.currentMapId = req.mapId as V13Ch7MapId;
        if (!ch7.unlockedMapIds.includes(req.mapId as V13Ch7MapId)) {
          ch7.unlockedMapIds.push(req.mapId as V13Ch7MapId);
        }
        appendLog(ch7.recentLogs, `已进入 ${req.mapId} ${mapDef.name}`);
        draft.ch7Content = ch7;
        draft.worldExploration.currentMapId = req.mapId;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    txId: req.txId,
    summary: txRes.ok ? `已进入 ${req.mapId} ${mapDef.name}` : undefined,
  };
}

/**
 * WP-12: Legal deferred claim of XIII-24's frozen 1 world_heart upon entering Chapter 7.
 * Strictly gated by Ch6 formal closure + CB06 first clear + T08/Q9, PERMANENT_ONCE.
 */
export function claimCh7Xiii24DeferredWorldHeart(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) {
    return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  }
  const eventId = 'EVT_V13_XIII24_WORLD_HEART_CLAIM';
  if (
    state.permanentClaims.questOneTime.includes(eventId) ||
    state.ch7Content?.xiii24DeferredWorldHeartClaimed
  ) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_XIII24_WORLD_HEART_ALREADY_CLAIMED',
      errorDetail: 'XIII-24 deferred world_heart (1) has already been claimed',
      state,
    };
  }
  const hasCb06Clear =
    state.permanentClaims.bossFirstClear.includes('CH6_BOSS_FIRST:CB06') ||
    state.permanentClaims.bossFirstClear.includes('CB06') ||
    (state.ch6Content?.defeatedBossCounts?.['CB06'] ?? 0) > 0;
  if (!hasCb06Clear) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_REQUIRES_CB06_CLEAR',
      errorDetail: 'XIII-24 world_heart claim requires verified CB06 first clear',
      state,
    };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_CLAIM:${eventId}`, false);
  const compSeal = mintV13CompletionIssuerSeal('ch7Engine');
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_CLAIM:${eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: { world_heart: 1 },
      permanentClaim: { category: 'questOneTime', claimId: eventId },
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.initialized = true;
        ch7.xiii24DeferredWorldHeartClaimed = true;
        appendLog(ch7.recentLogs, '凭第六篇 XIII-24 / CB06 可信完成记录，合法补领冻结世界之心 +1。');
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (!txRes.ok) {
    return { ok: false, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
  }
  const comp = recordV13EventCompletion(txRes.state, {
    eventId,
    completionId: `COMP_CH7_XIII24_WH_${req.txId}`,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-24',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    timestamp: req.timestamp,
    txId: `${req.txId}:comp`,
    issuerSeal: compSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: comp.ok,
    errorCode: comp.errorCode,
    errorDetail: comp.errorDetail,
    state: comp.state,
    txId: req.txId,
    summary: '已凭 XIII-24/CB06 可信记录补领冻结世界之心 +1',
  };
}

export function exploreCh7Node(
  state: Volume13State,
  req: {
    nodeId: string;
    isOffline?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) {
    return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  }
  const node = CH7_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_CH7_UNKNOWN_NODE', errorDetail: `Unknown Ch7 node ${req.nodeId}`, state };
  }
  const ch7Prev = ensureCh7ContentState(state);
  if (!ch7Prev.unlockedMapIds.includes(node.mapId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_MAP_NOT_UNLOCKED',
      errorDetail: `Map ${node.mapId} must be entered before exploring ${req.nodeId}`,
      state,
    };
  }
  if (ch7Prev.completedNodeIds.includes(req.nodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_NODE_ALREADY_COMPLETED',
      errorDetail: `Node ${req.nodeId} is already completed`,
      state,
    };
  }
  if (req.isOffline && node.onlineOnly) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_NODE_ONLINE_ONLY',
      errorDetail: `Node ${req.nodeId} is ONLINE_ONLY and cannot be completed offline`,
      state,
    };
  }
  if (stageIndex(state.realmStage) < stageIndex(node.requiredStage)) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_NODE_STAGE_NOT_MET',
      errorDetail: `Node ${req.nodeId} requires stage >= ${node.requiredStage}`,
      state,
    };
  }
  if (permIndex(state.authorityTier) < permIndex(node.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_NODE_PERMISSION_NOT_MET',
      errorDetail: `Node ${req.nodeId} requires permission >= ${node.requiredPermission}`,
      state,
    };
  }
  for (const prereq of node.prerequisiteNodeIds) {
    if (!ch7Prev.completedNodeIds.includes(prereq)) {
      return {
        ok: false,
        errorCode: 'ERR_CH7_NODE_PREREQ_MISSING',
        errorDetail: `Node ${req.nodeId} requires prerequisite node ${prereq}`,
        state,
      };
    }
  }

  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_EXPLORE_NODE:${req.nodeId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_EXPLORE_NODE:${req.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: node.reward,
      permanentClaim: { category: 'uniqueExplore', claimId: `CH7_NODE:${req.nodeId}` },
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.initialized = true;
        ch7.currentMapId = node.mapId;
        ch7.completedNodeIds.push(req.nodeId);
        if (!draft.worldExploration.exploredNodeIds.includes(req.nodeId)) {
          draft.worldExploration.exploredNodeIds.push(req.nodeId);
        }
        const curExp = BigInt(draft.daoExp || '0');
        draft.daoExp = (curExp + BigInt(node.daoExpReward)).toString();
        appendLog(ch7.recentLogs, `完成探索节点 ${req.nodeId}「${node.name}」`);
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    txId: req.txId,
    summary: txRes.ok ? `已探索 ${req.nodeId}「${node.name}」` : undefined,
  };
}

/**
 * WP-06: 4-Stage Primordial Research Domain Engine.
 * Enforces:
 * - Canon protection (blocks history rewrite, unique relic copy, lethal action against Nameless Patient / Copper Coffin Master).
 * - Strict 4-stage transition: undiscovered -> evidence_collected -> analyzed -> verified.
 * - Cross-evidence verification when requiresCrossVerification === true.
 * - One-time reward + trusted D13 completion record at 'verified'.
 */
export function advanceCh7PrimordialResearch(
  state: Volume13State,
  req: {
    researchId: string;
    targetStage: Exclude<V13PrimordialResearchStage, 'undiscovered'>;
    evidenceIds?: readonly string[];
    crossVerified?: boolean;
    attemptCanonMutation?: boolean;
    attemptDuplicateUniqueRelic?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch7ActionResult {
  if (req.attemptCanonMutation || req.attemptDuplicateUniqueRelic) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_CANON_PROTECTION_VIOLATION',
      errorDetail: 'Primordial research strictly forbids rewriting canon history or duplicating unique canon relics',
      state,
    };
  }
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) {
    return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  }
  const def = CH7_PRIMORDIAL_RESEARCH_MAP[req.researchId];
  if (!def) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_UNKNOWN_RESEARCH',
      errorDetail: `Unknown primordial research ${req.researchId}`,
      state,
    };
  }
  const ch7Prev = ensureCh7ContentState(state);
  for (const nid of def.requiredNodeIds) {
    if (!ch7Prev.completedNodeIds.includes(nid)) {
      return {
        ok: false,
        errorCode: 'ERR_CH7_RESEARCH_NODE_MISSING',
        errorDetail: `Research ${req.researchId} requires explored node ${nid}`,
        state,
      };
    }
  }
  const entry = ch7Prev.primordialResearch[req.researchId] ?? {
    researchId: req.researchId,
    stage: 'undiscovered' as const,
    evidenceIds: [],
    crossVerified: false,
    classification: def.classification,
    rewardClaimed: false,
    completionId: null,
    updatedAt: null,
  };
  const order: readonly V13PrimordialResearchStage[] = ['undiscovered', 'evidence_collected', 'analyzed', 'verified'];
  const curIdx = order.indexOf(entry.stage);
  const tgtIdx = order.indexOf(req.targetStage);
  if (tgtIdx !== curIdx + 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_RESEARCH_INVALID_STAGE_TRANSITION',
      errorDetail: `Research ${req.researchId} must advance sequentially (${entry.stage} -> ${order[curIdx + 1] ?? 'done'}), got ${req.targetStage}`,
      state,
    };
  }
  const suppliedEvidence = new Set([...entry.evidenceIds, ...(req.evidenceIds ?? [])]);
  for (const ev of def.requiredEvidenceIds) {
    if (!suppliedEvidence.has(ev)) {
      return {
        ok: false,
        errorCode: 'ERR_CH7_RESEARCH_EVIDENCE_MISSING',
        errorDetail: `Research ${req.researchId} missing required evidence ${ev}`,
        state,
      };
    }
  }
  const isCrossVerified = Boolean(entry.crossVerified || req.crossVerified);
  if (req.targetStage === 'verified' && def.requiresCrossVerification && !isCrossVerified) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_RESEARCH_CROSS_VERIFICATION_REQUIRED',
      errorDetail: `Research ${req.researchId} requires cross-evidence verification before reaching verified stage`,
      state,
    };
  }
  if (req.targetStage === 'verified' && entry.rewardClaimed) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_RESEARCH_ALREADY_VERIFIED',
      errorDetail: `Research ${req.researchId} is already verified`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_RESEARCH:${req.researchId}:${req.targetStage}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_RESEARCH:${req.researchId}:${req.targetStage}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: req.targetStage === 'verified' ? def.reward : undefined,
      permanentClaim: req.targetStage === 'verified' ? { category: 'questOneTime', claimId: def.eventId } : undefined,
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        const nextEntry: V13PrimordialResearchEntryState = {
          researchId: req.researchId,
          stage: req.targetStage,
          evidenceIds: [...suppliedEvidence],
          crossVerified: isCrossVerified,
          classification: def.classification,
          rewardClaimed: req.targetStage === 'verified' ? true : entry.rewardClaimed,
          completionId: entry.completionId,
          updatedAt: req.timestamp,
        };
        ch7.primordialResearch[req.researchId] = nextEntry;
        if (isCrossVerified) {
          for (const ev of suppliedEvidence) {
            if (!ch7.crossVerifiedEvidenceIds.includes(ev)) {
              ch7.crossVerifiedEvidenceIds.push(ev);
            }
          }
        }
        if (req.targetStage === 'verified') {
          appendLog(ch7.recentLogs, `原初研究 ${req.researchId}「${def.name}」已印证完成（分类：${def.classification}）。`);
        }
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (!txRes.ok || req.targetStage !== 'verified') {
    return {
      ok: txRes.ok,
      errorCode: txRes.errorCode,
      errorDetail: txRes.errorDetail,
      state: txRes.state,
      txId: req.txId,
      summary: txRes.ok ? `原初研究 ${req.researchId} 推进至 ${req.targetStage}` : undefined,
    };
  }
  const compSeal = mintV13CompletionIssuerSeal('ch7Engine');
  const comp = recordV13EventCompletion(txRes.state, {
    eventId: def.eventId,
    completionId: `COMP_${def.researchId}_${req.txId}`,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: def.mapId,
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    timestamp: req.timestamp,
    txId: `${req.txId}:comp`,
    issuerSeal: compSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (comp.ok && comp.state.ch7Content?.primordialResearch[req.researchId]) {
    comp.state.ch7Content.primordialResearch[req.researchId].completionId = `COMP_${def.researchId}_${req.txId}`;
  }
  return {
    ok: comp.ok,
    errorCode: comp.errorCode,
    errorDetail: comp.errorDetail,
    state: comp.state,
    txId: req.txId,
    summary: `原初研究 ${req.researchId}「${def.name}」印证完成`,
  };
}

export function completeCh7MainQuest(
  state: Volume13State,
  req: { questId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const q = CH7_MAIN_QUEST_MAP[req.questId];
  if (!q) return { ok: false, errorCode: 'ERR_CH7_UNKNOWN_MAIN_QUEST', errorDetail: `Unknown MQ ${req.questId}`, state };
  const ch7Prev = ensureCh7ContentState(state);
  if (ch7Prev.completedMainQuestIds.includes(req.questId)) {
    return { ok: false, errorCode: 'ERR_CH7_MQ_ALREADY_COMPLETED', errorDetail: `MQ ${req.questId} already completed`, state };
  }
  for (const nid of q.requiredNodeIds) {
    if (!ch7Prev.completedNodeIds.includes(nid)) {
      return { ok: false, errorCode: 'ERR_CH7_MQ_NODE_MISSING', errorDetail: `MQ ${req.questId} requires node ${nid}`, state };
    }
  }
  for (const bid of q.requiredBossIds) {
    if (!ch7Prev.clearedBossIds.includes(bid)) {
      return { ok: false, errorCode: 'ERR_CH7_MQ_BOSS_MISSING', errorDetail: `MQ ${req.questId} requires boss ${bid}`, state };
    }
  }
  for (const rid of q.requiredResearchIds) {
    if (ch7Prev.primordialResearch[rid]?.stage !== 'verified') {
      return { ok: false, errorCode: 'ERR_CH7_MQ_RESEARCH_MISSING', errorDetail: `MQ ${req.questId} requires verified research ${rid}`, state };
    }
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_MQ:${req.questId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_MQ:${req.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: q.reward,
      permanentClaim: { category: 'questOneTime', claimId: req.questId },
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.completedMainQuestIds.push(req.questId);
        appendLog(ch7.recentLogs, `完成主线 ${req.questId}「${q.name}」`);
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, txId: req.txId };
}

export function completeCh7SideQuest(
  state: Volume13State,
  req: { questId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const q = CH7_SIDE_QUEST_MAP[req.questId];
  if (!q) return { ok: false, errorCode: 'ERR_CH7_UNKNOWN_SIDE_QUEST', errorDetail: `Unknown SQ ${req.questId}`, state };
  const ch7Prev = ensureCh7ContentState(state);
  if (ch7Prev.completedSideQuestIds.includes(req.questId)) {
    return { ok: false, errorCode: 'ERR_CH7_SQ_ALREADY_COMPLETED', errorDetail: `SQ ${req.questId} already completed`, state };
  }
  if (!ch7Prev.completedNodeIds.includes(q.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH7_SQ_NODE_MISSING', errorDetail: `SQ ${req.questId} requires node ${q.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_SQ:${req.questId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_SQ:${req.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: q.reward,
      permanentClaim: { category: 'questOneTime', claimId: req.questId },
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.completedSideQuestIds.push(req.questId);
        appendLog(ch7.recentLogs, `完成支线 ${req.questId}「${q.name}」`);
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, txId: req.txId };
}

export function triggerCh7HiddenEvent(
  state: Volume13State,
  req: { eventId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const ev = CH7_HIDDEN_EVENT_MAP[req.eventId];
  if (!ev) return { ok: false, errorCode: 'ERR_CH7_UNKNOWN_HIDDEN_EVENT', errorDetail: `Unknown hidden event ${req.eventId}`, state };
  const ch7Prev = ensureCh7ContentState(state);
  if (ch7Prev.triggeredHiddenEventIds.includes(req.eventId)) {
    return { ok: false, errorCode: 'ERR_CH7_HIDDEN_EVENT_ALREADY_TRIGGERED', errorDetail: `Hidden event ${req.eventId} already triggered`, state };
  }
  if (!ch7Prev.completedNodeIds.includes(ev.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH7_HIDDEN_EVENT_NODE_MISSING', errorDetail: `Hidden event ${req.eventId} requires node ${ev.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_HE:${req.eventId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_HE:${req.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: ev.reward,
      permanentClaim: { category: 'uniqueExplore', claimId: `CH7_HE:${req.eventId}` },
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.triggeredHiddenEventIds.push(req.eventId);
        appendLog(ch7.recentLogs, `触发隐藏事件 ${req.eventId}「${ev.name}」`);
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, txId: req.txId };
}

export function runCh7RepeatableEvent(
  state: Volume13State,
  req: { eventId: string; cycleKey: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const ev = CH7_REPEATABLE_EVENT_MAP[req.eventId];
  if (!ev) return { ok: false, errorCode: 'ERR_CH7_UNKNOWN_REPEATABLE_EVENT', errorDetail: `Unknown repeatable event ${req.eventId}`, state };
  const ch7Prev = ensureCh7ContentState(state);
  if (!ch7Prev.completedNodeIds.includes(ev.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH7_REPEATABLE_NODE_MISSING', errorDetail: `Repeatable event ${req.eventId} requires node ${ev.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_RE:${req.eventId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_RE:${req.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      // Strictly regular currencies only — NEVER daoFruit, proof, permission, authority, world_heart, transcend_mark
      rewards: {
        dao_origin: ev.reward.dao_origin,
        primal_source: ev.reward.primal_source,
        ...(ev.reward.void_essence ? { void_essence: ev.reward.void_essence } : {}),
      },
      repeatableEvent: {
        eventType: `V13_CH7_RE:${req.eventId}`,
        cycleKey: req.cycleKey,
        repeatable: true,
        mode: 'unique_cycle',
      },
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.repeatableEventCounts[req.eventId] = (ch7.repeatableEventCounts[req.eventId] ?? 0) + 1;
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, txId: req.txId };
}

export function spendCh7OptionalSink(
  state: Volume13State,
  req: { sinkId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const sink = CH7_OPTIONAL_SINK_MAP[req.sinkId];
  if (!sink) return { ok: false, errorCode: 'ERR_CH7_UNKNOWN_OPTIONAL_SINK', errorDetail: `Unknown sink ${req.sinkId}`, state };
  const ch7Prev = ensureCh7ContentState(state);
  const claimed = ch7Prev.optionalSinkClaims[req.sinkId] ?? 0;
  if (claimed >= sink.maxClaims) {
    return { ok: false, errorCode: 'ERR_CH7_SINK_MAX_CLAIMS', errorDetail: `Optional sink ${req.sinkId} reached max claims (${sink.maxClaims})`, state };
  }
  if (!canAfford(state.currencies, sink.cost)) {
    return { ok: false, errorCode: 'ERR_CH7_INSUFFICIENT_FUNDS', errorDetail: `Insufficient resources for optional sink ${req.sinkId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_SINK:${req.sinkId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_SINK:${req.sinkId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      costs: sink.cost,
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.optionalSinkClaims[req.sinkId] = (ch7.optionalSinkClaims[req.sinkId] ?? 0) + 1;
        appendLog(ch7.recentLogs, `完成可选消费「${sink.name}」（${ch7.optionalSinkClaims[req.sinkId]}/${sink.maxClaims}）`);
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, txId: req.txId };
}

/**
 * WP-08 & WP-09: Real V12 host panel dataflow -> monotonic V13 combat panel for Chapter 7.
 * Strictly zero XIII-18 cross-map penalty, 0.35s APS floor, zero NaN/Infinity.
 */
export function buildCh7CombatPlayerPanel(
  state: Volume13State,
  hostGameState?: GameState,
  overrides?: {
    lowGrowthMode?: boolean;
    attackIntervalOverrideSec?: number;
  }
): Ch7CombatPlayerPanel {
  const stage: 'T08' | 'T09' | 'T10' =
    stageIndex(state.realmStage) >= stageIndex('T10')
      ? 'T10'
      : stageIndex(state.realmStage) >= stageIndex('T09')
        ? 'T09'
        : 'T08';

  const hostFlow = hostGameState
    ? extractV13HostCombatDataflow(hostGameState, state)
    : undefined;

  const hostAtkFactor = hostFlow?.hostAtkFactor ?? 1.0;
  const hostDefFactor = hostFlow?.hostDefFactor ?? 1.0;
  const hostHpFactor = hostFlow?.hostHpFactor ?? 1.0;
  const stageMult = stage === 'T10' ? 1.52 : stage === 'T09' ? 1.24 : 1.0;

  const buildPreview = previewV13DaoBuildEffects(state);
  const activeBuild = state.daosAndFusions.activeBuild;
  const primaryDaoId = activeBuild?.primaryDaoId ?? null;
  const secondaryDaoIds = activeBuild?.secondaryDaoIds ? [...activeBuild.secondaryDaoIds] : [];
  const fusionId = activeBuild?.fusionId ?? null;
  const fusionSynergyPct = buildPreview.fusionEffect?.synergyBonusPct ?? (fusionId ? 14 : 0);

  let steleCount = 0;
  for (const lvl of Object.values(state.trueSelfAndSteles?.steleLevels ?? {})) {
    if (lvl > 0) steleCount += lvl;
  }
  const steleResonanceBonusPct = Math.min(24, steleCount * 1.5);

  const authLevels: Record<string, number> = {};
  let authLevelsSum = 0;
  for (const [k, v] of Object.entries(state.authoritiesAndProofs.authorityLevels ?? {})) {
    const n = Number(v) || 0;
    authLevels[k] = n;
    authLevelsSum += n;
  }
  const unlockedAuthCount = (state.authoritiesAndProofs.unlockedAuthorities ?? []).length;
  const daoLevelsCount = Object.values(state.daosAndFusions.daoLevels ?? {}).reduce<number>((a, b) => a + (Number(b) || 0), 0);
  const causalUnlocked = state.causalTree.unlockedNodeIds.length;

  const buildBonus = 1 + (fusionSynergyPct + steleResonanceBonusPct + Math.min(20, unlockedAuthCount * 2.5)) / 100;
  const lowGrowthFactor = overrides?.lowGrowthMode ? 0.28 : 1.0;

  const finalAtk = Math.round(460_000 * stageMult * hostAtkFactor * buildBonus * lowGrowthFactor);
  const finalDef = Math.round(22_000 * stageMult * hostDefFactor * buildBonus * lowGrowthFactor);
  const finalMaxHp = Math.round(980_000 * stageMult * hostHpFactor * buildBonus * lowGrowthFactor);

  const rawInterval = overrides?.attackIntervalOverrideSec ?? (stage === 'T10' ? 0.56 : stage === 'T09' ? 0.62 : 0.68);
  const attackIntervalSec = Math.max(CH7_APS_MIN_INTERVAL_SEC, Number.isFinite(rawInterval) ? rawInterval : 0.68);

  const dataflowTrace: V13HostCombatDataflowTrace | undefined = hostFlow
    ? {
        ...hostFlow.trace,
        postNormalization: { atk: finalAtk, def: finalDef, maxHp: finalMaxHp },
        daoBuild: {
          primaryDaoId,
          secondaryDaoIds,
          fusionId,
          fusionSynergyPct,
          daoLevelsCount,
          authorityLevelsSum: authLevelsSum,
          causalNodesUnlocked: causalUnlocked,
        },
      }
    : undefined;

  return {
    stage,
    atk: finalAtk,
    def: finalDef,
    maxHp: finalMaxHp,
    attackIntervalSec,
    critRate: Math.min(0.75, 0.34 + (primaryDaoId ? 0.08 : 0)),
    critMult: 1.85,
    dmgReductionPct: Math.min(0.55, 0.22 + (stage === 'T10' ? 0.08 : stage === 'T09' ? 0.04 : 0)),
    regenPctPerTick: overrides?.lowGrowthMode ? 0.002 : 0.016,
    primaryDaoId,
    secondaryDaoIds,
    fusionId,
    fusionSynergyPct,
    authorityLevels: authLevels,
    steleResonanceBonusPct,
    dataflowTrace,
  };}

export function fightCh7Target(
  state: Volume13State,
  req: {
    targetId: string;
    isBoss: boolean;
    hostGameState?: GameState;
    counterMode?: 'auto' | 'optimal' | 'uncountered' | 'wrong_counter';
    lowGrowthMode?: boolean;
    attackIntervalOverrideSec?: number;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch7CombatResult {
  const emptyPanel = buildCh7CombatPlayerPanel(state, req.hostGameState, {
    lowGrowthMode: req.lowGrowthMode,
    attackIntervalOverrideSec: req.attackIntervalOverrideSec,
  });

  const makeFail = (errorCode: string, errorDetail: string): Ch7CombatResult => ({
    ok: false,
    errorCode,
    errorDetail,
    state,
    targetId: req.targetId,
    targetName: req.targetId,
    isBoss: req.isBoss,
    victory: false,
    elapsedSec: 0,
    ticksExecuted: 0,
    totalDamageDealt: 0,
    totalDamageTaken: 0,
    remainingPlayerHpRatio: 1,
    remainingEnemyHpRatio: 1,
    effectiveAttackIntervalSec: emptyPanel.attackIntervalSec,
    apsClamped: (req.attackIntervalOverrideSec ?? emptyPanel.attackIntervalSec) < CH7_APS_MIN_INTERVAL_SEC,
    phaseRecords: [],
    firstClearGranted: false,
    rewardApplied: {},
    panelSnapshot: emptyPanel,
  });

  if (
    CH7_PROTECTED_CANON_ENTITIES.includes(req.targetId) ||
    req.targetId === 'FB01' ||
    req.targetId === 'RB22' ||
    req.targetId === 'RB23' ||
    req.targetId === 'RB24' ||
    req.targetId === 'CB08'
  ) {
    return makeFail(
      'ERR_CH7_FORBIDDEN_COMBAT_TARGET',
      `Target ${req.targetId} is canon-protected or locked until Chapter 8`
    );
  }

  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return makeFail(pre.errorCode!, pre.errorDetail!);

  const ch7Prev = ensureCh7ContentState(state);
  const apsClamped = (req.attackIntervalOverrideSec ?? emptyPanel.attackIntervalSec) < CH7_APS_MIN_INTERVAL_SEC;

  if (!req.isBoss) {
    const mon = CH7_MONSTER_MAP[req.targetId];
    if (!mon) return makeFail('ERR_CH7_UNKNOWN_MONSTER', `Unknown Ch7 monster ${req.targetId}`);
    if (!ch7Prev.unlockedMapIds.includes(mon.mapId)) {
      return makeFail('ERR_CH7_MAP_NOT_UNLOCKED', `Map ${mon.mapId} not unlocked`);
    }

    let playerHp = emptyPanel.maxHp;
    let enemyHp = mon.hp;
    let totalDealt = 0;
    let totalTaken = 0;
    let ticks = 0;
    let elapsed = 0;
    const dt = emptyPanel.attackIntervalSec;

    while (playerHp > 0 && enemyHp > 0 && ticks < CH7_MAX_COMBAT_TICKS) {
      ticks += 1;
      elapsed += dt;
      const isCrit = ticks % 3 === 0;
      const rawDmg = Math.max(1, emptyPanel.atk - mon.def * 0.45) * (isCrit ? emptyPanel.critMult : 1.0);
      const dealt = Math.round(rawDmg);
      enemyHp = Math.max(0, enemyHp - dealt);
      totalDealt += dealt;
      if (enemyHp <= 0) break;

      const enemyHitFreq = dt / mon.attackIntervalSec;
      const taken = Math.max(1, Math.round((mon.atk - emptyPanel.def * 0.35) * (1 - emptyPanel.dmgReductionPct) * enemyHitFreq));
      playerHp = Math.max(0, playerHp - taken);
      totalTaken += taken;
      if (playerHp > 0) {
        playerHp = Math.min(emptyPanel.maxHp, playerHp + Math.round(emptyPanel.maxHp * emptyPanel.regenPctPerTick));
      }
    }

    const victory = enemyHp <= 0 && playerHp > 0;
    const firstClear = victory && !ch7Prev.clearedMonsterIds.includes(mon.monsterId);
    const reward: Partial<V13Currencies> = victory
      ? firstClear
        ? mon.firstClearReward
        : mon.repeatReward
      : {};

    if (!victory) {
      return {
        ok: true,
        errorCode: null,
        errorDetail: null,
        state,
        targetId: mon.monsterId,
        targetName: mon.name,
        isBoss: false,
        victory: false,
        elapsedSec: Number(elapsed.toFixed(2)),
        ticksExecuted: ticks,
        totalDamageDealt: totalDealt,
        totalDamageTaken: totalTaken,
        remainingPlayerHpRatio: Number((playerHp / emptyPanel.maxHp).toFixed(4)),
        remainingEnemyHpRatio: Number((enemyHp / mon.hp).toFixed(4)),
        effectiveAttackIntervalSec: emptyPanel.attackIntervalSec,
        apsClamped,
        phaseRecords: [],
        firstClearGranted: false,
        rewardApplied: {},
        panelSnapshot: emptyPanel,
      };
    }

    const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_FIGHT_MONSTER:${mon.monsterId}`, false);
    const txRes = executeV13Transaction(
      state,
      {
        txId: req.txId,
        actionType: `V13_CH7_FIGHT_MONSTER:${mon.monsterId}`,
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        rewards: reward,
        applyStateMutation: (draft) => {
          const ch7 = ensureCh7ContentState(draft);
          if (!ch7.clearedMonsterIds.includes(mon.monsterId)) {
            ch7.clearedMonsterIds.push(mon.monsterId);
          }
          draft.ch7Content = ch7;
        },
      },
      req.persistenceAdapter,
      seal
    );

    return {
      ok: txRes.ok,
      errorCode: txRes.errorCode,
      errorDetail: txRes.errorDetail,
      state: txRes.state,
      txId: req.txId,
      targetId: mon.monsterId,
      targetName: mon.name,
      isBoss: false,
      victory: true,
      elapsedSec: Number(elapsed.toFixed(2)),
      ticksExecuted: ticks,
      totalDamageDealt: totalDealt,
      totalDamageTaken: totalTaken,
      remainingPlayerHpRatio: Number((playerHp / emptyPanel.maxHp).toFixed(4)),
      remainingEnemyHpRatio: 0,
      effectiveAttackIntervalSec: emptyPanel.attackIntervalSec,
      apsClamped,
      phaseRecords: [],
      firstClearGranted: firstClear,
      rewardApplied: reward,
      panelSnapshot: emptyPanel,
    };
  }

  // Boss combat (RB19 / RB20 / RB21 / CB07)
  const boss: V13Ch7BossDef | undefined = CH7_BOSS_MAP[req.targetId as keyof typeof CH7_BOSS_MAP];
  if (!boss) return makeFail('ERR_CH7_UNKNOWN_BOSS', `Unknown Ch7 boss ${req.targetId}`);
  if (!ch7Prev.unlockedMapIds.includes(boss.mapId)) {
    return makeFail('ERR_CH7_MAP_NOT_UNLOCKED', `Map ${boss.mapId} not unlocked`);
  }
  if (stageIndex(state.realmStage) < stageIndex(boss.requiredStage)) {
    return makeFail('ERR_CH7_BOSS_STAGE_NOT_MET', `Boss ${boss.bossId} requires stage >= ${boss.requiredStage}`);
  }
  if (!ch7Prev.completedNodeIds.includes(boss.requiredNodeId)) {
    return makeFail('ERR_CH7_BOSS_NODE_MISSING', `Boss ${boss.bossId} requires node ${boss.requiredNodeId}`);
  }

  const counterMode = req.counterMode ?? 'auto';
  let playerHp = emptyPanel.maxHp;
  let totalDealt = 0;
  let totalTaken = 0;
  let totalTicks = 0;
  let elapsed = 0;
  const dt = emptyPanel.attackIntervalSec;
  const phaseRecords: Ch7CombatPhaseRecord[] = [];
  let enemyRemainingTotal = boss.hp;

  for (const phase of boss.phases) {
    let phaseHp = Math.round(boss.hp * phase.hpShare);
    const hasCounterAuth =
      (state.authoritiesAndProofs.unlockedAuthorities ?? []).includes(phase.counterAuthorityId) ||
      (emptyPanel.authorityLevels[phase.counterAuthorityId] ?? 0) >= 1;

    const counterApplied =
      counterMode === 'optimal'
        ? true
        : counterMode === 'uncountered' || counterMode === 'wrong_counter'
          ? false
          : hasCounterAuth;
    const wrongCounterTriggered = counterMode === 'wrong_counter';

    let phaseTicks = 0;
    let phaseDealt = 0;
    let phaseTaken = 0;

    while (playerHp > 0 && phaseHp > 0 && totalTicks < CH7_MAX_COMBAT_TICKS) {
      totalTicks += 1;
      phaseTicks += 1;
      elapsed += dt;

      const isCrit = totalTicks % 3 === 0;
      const basePlayerDmg = Math.max(1, emptyPanel.atk - boss.def * 0.45) * (isCrit ? emptyPanel.critMult : 1.0);
      const counterMult = counterApplied ? 1.0 : 1 - phase.uncounteredDamageReduction;
      const dealt = Math.max(1, Math.round(basePlayerDmg * phase.dmgTakenMult * counterMult));
      const actualDealt = Math.min(phaseHp, dealt);
      phaseHp -= actualDealt;
      enemyRemainingTotal = Math.max(0, enemyRemainingTotal - actualDealt);
      phaseDealt += actualDealt;
      totalDealt += actualDealt;
      if (phaseHp <= 0) break;

      const enemyHitFreq = dt / boss.attackIntervalSec;
      const wrongMult = wrongCounterTriggered ? phase.wrongCounterPenaltyMult * 2.2 : counterApplied ? 1.0 : 1.38;
      const bossRawHit = Math.max(1, boss.atk * phase.bossAtkMult * wrongMult - emptyPanel.def * 0.35);
      const taken = Math.max(1, Math.round(bossRawHit * (1 - emptyPanel.dmgReductionPct) * enemyHitFreq));
      playerHp = Math.max(0, playerHp - taken);
      phaseTaken += taken;
      totalTaken += taken;

      if (playerHp > 0) {
        playerHp = Math.min(emptyPanel.maxHp, playerHp + Math.round(emptyPanel.maxHp * emptyPanel.regenPctPerTick));
      }
    }

    phaseRecords.push({
      phaseIndex: phase.phaseIndex,
      phaseId: phase.phaseId,
      phaseName: phase.name,
      counterAuthorityId: phase.counterAuthorityId,
      counterApplied,
      wrongCounterTriggered,
      ticksSpent: phaseTicks,
      damageDealt: phaseDealt,
      damageTaken: phaseTaken,
    });

    if (playerHp <= 0 || totalTicks >= CH7_MAX_COMBAT_TICKS) {
      break;
    }
  }

  const victory = enemyRemainingTotal <= 0 && playerHp > 0;
  const bossClaimKey = `CH7_BOSS_FIRST:${boss.bossId}`;
  const firstClear =
    victory &&
    !state.permanentClaims.bossFirstClear.includes(bossClaimKey) &&
    !ch7Prev.clearedBossIds.includes(boss.bossId);
  const reward: Partial<V13Currencies> = victory
    ? firstClear
      ? boss.firstClearReward
      : { dao_origin: 60, primal_source: 2 }
    : {};

  if (!victory) {
    return {
      ok: true,
      errorCode: null,
      errorDetail: null,
      state,
      targetId: boss.bossId,
      targetName: boss.name,
      isBoss: true,
      victory: false,
      elapsedSec: Number(elapsed.toFixed(2)),
      ticksExecuted: totalTicks,
      totalDamageDealt: totalDealt,
      totalDamageTaken: totalTaken,
      remainingPlayerHpRatio: Number((playerHp / emptyPanel.maxHp).toFixed(4)),
      remainingEnemyHpRatio: Number((enemyRemainingTotal / boss.hp).toFixed(4)),
      effectiveAttackIntervalSec: emptyPanel.attackIntervalSec,
      apsClamped,
      phaseRecords,
      firstClearGranted: false,
      rewardApplied: {},
      panelSnapshot: emptyPanel,
    };
  }

  const seal = mintV13DomainAuthSeal('ch7Engine', `V13_CH7_FIGHT_BOSS:${boss.bossId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH7_FIGHT_BOSS:${boss.bossId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: reward,
      permanentClaim: firstClear ? { category: 'bossFirstClear', claimId: bossClaimKey } : undefined,
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        if (!ch7.clearedBossIds.includes(boss.bossId)) ch7.clearedBossIds.push(boss.bossId);
        if (!draft.worldExploration.clearedOfficialMaps.includes(boss.mapId)) {
          draft.worldExploration.clearedOfficialMaps.push(boss.mapId);
        }
        appendLog(
          ch7.recentLogs,
          `击败 ${boss.bossId}「${boss.name}」${firstClear ? '（首胜奖励已入账）' : '（复战常规奖励）'}`
        );
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (!txRes.ok) {
    return makeFail(txRes.errorCode ?? 'ERR_CH7_BOSS_TX_FAILED', txRes.errorDetail ?? 'Boss tx failed');
  }

  let nextState = txRes.state;
  if (firstClear) {
    const bossEventId = `BOSS_FIRST_CLEAR:${boss.bossId}`;
    const compSeal = mintV13CompletionIssuerSeal('ch7Engine');
    const comp = recordV13EventCompletion(nextState, {
      eventId: bossEventId,
      completionId: `COMP_${boss.bossId}_${req.txId}`,
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: boss.mapId,
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      timestamp: req.timestamp,
      txId: `${req.txId}:comp`,
      issuerSeal: compSeal,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (comp.ok) nextState = comp.state;
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: nextState,
    txId: req.txId,
    targetId: boss.bossId,
    targetName: boss.name,
    isBoss: true,
    victory: true,
    elapsedSec: Number(elapsed.toFixed(2)),
    ticksExecuted: totalTicks,
    totalDamageDealt: totalDealt,
    totalDamageTaken: totalTaken,
    remainingPlayerHpRatio: Number((playerHp / emptyPanel.maxHp).toFixed(4)),
    remainingEnemyHpRatio: 0,
    effectiveAttackIntervalSec: emptyPanel.attackIntervalSec,
    apsClamped,
    phaseRecords,
    firstClearGranted: firstClear,
    rewardApplied: reward,
    panelSnapshot: emptyPanel,
  };
}

/**
 * WP-10: Unlock AUTH-04 (破命) A4 qualification in XIII-28 (strictly qualification ONLY, NOT free A4 level).
 */
export function unlockCh7Auth04A4Qualification(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  if (stageIndex(state.realmStage) < stageIndex('T09')) {
    return { ok: false, errorCode: 'ERR_CH7_AUTH04_A4_REQUIRES_T09', errorDetail: 'AUTH-04 A4 qualification requires T09 in XIII-28', state };
  }
  const ch7Prev = ensureCh7ContentState(state);
  if (!ch7Prev.completedNodeIds.includes('CH7_N51') || ch7Prev.primordialResearch['PR-10']?.stage !== 'verified') {
    return {
      ok: false,
      errorCode: 'ERR_CH7_AUTH04_A4_PREREQ_MISSING',
      errorDetail: 'AUTH-04 A4 qualification requires CH7_N51 and verified PR-10',
      state,
    };
  }
  const qualRes = grantV13AuthorityQualificationTier(state, {
    authorityId: 'AUTH-04',
    tier: 4,
    sourceEventId: 'EVT_CH7_XIII28_AUTH04_A4_QUAL',
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!qualRes.ok) {
    return { ok: false, errorCode: qualRes.errorCode, errorDetail: qualRes.errorDetail, state: qualRes.state };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', 'V13_CH7_MARK_AUTH04_A4', false);
  const txRes = executeV13Transaction(
    qualRes.state,
    {
      txId: `${req.txId}:mark`,
      actionType: 'V13_CH7_MARK_AUTH04_A4',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.auth04A4Qualified = true;
        appendLog(ch7.recentLogs, '已于 XIII-28 取得【破命（AUTH-04）】A4 资格（仍须另行支付 A4 研究成本）。');
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, txId: req.txId };
}

export function executeCh7CtB07Node(
  state: Volume13State,
  req: {
    nodeId: string;
    txId: string;
    timestamp: number;
    targetCanonEntityId?: string;
    mutatesCanonHistory?: boolean;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  if (stageIndex(state.realmStage) < stageIndex('T09')) {
    return { ok: false, errorCode: 'ERR_CH7_CT_B07_REQUIRES_T09', errorDetail: 'CT-B07 requires T09 in XIII-28', state };
  }
  const res = unlockV13CausalNode(state, {
    branchId: 'CT-B07',
    nodeId: req.nodeId,
    txId: req.txId,
    timestamp: req.timestamp,
    targetCanonEntityId: req.targetCanonEntityId,
    mutatesCanonHistory: req.mutatesCanonHistory,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!res.ok) {
    return { ok: false, errorCode: res.errorCode, errorDetail: res.errorDetail, state: res.state };
  }
  const chosenId = res.state.causalTree.formalChoices?.['CT-B07'] ?? null;
  if (chosenId && res.state.ch7Content) {
    res.state.ch7Content.ctB07FormalChoiceId = chosenId;
  }
  return { ok: true, errorCode: null, errorDetail: null, state: res.state, txId: req.txId };
}

export function exploreCh7CtB07Projection(
  state: Volume13State,
  req: { alternativeChoiceNodeId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const res = exploreV13CausalProjection(state, {
    branchId: 'CT-B07',
    alternativeChoiceNodeId: req.alternativeChoiceNodeId,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!res.ok) {
    return { ok: false, errorCode: res.errorCode, errorDetail: res.errorDetail, state: res.state };
  }
  if (res.state.ch7Content && !res.state.ch7Content.ctB07ProjectionExploredIds.includes(req.alternativeChoiceNodeId)) {
    res.state.ch7Content.ctB07ProjectionExploredIds.push(req.alternativeChoiceNodeId);
  }
  return { ok: true, errorCode: null, errorDetail: null, state: res.state, txId: req.txId };
}

export function claimCh7DfS09(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const ch7Prev = ensureCh7ContentState(state);
  for (const b of ['RB19', 'RB20', 'RB21']) {
    if (!ch7Prev.clearedBossIds.includes(b)) {
      return { ok: false, errorCode: 'ERR_CH7_DFS09_BOSS_MISSING', errorDetail: `DF_S09 requires clearing ${b}`, state };
    }
  }
  for (let i = 1; i <= 9; i += 1) {
    const rid = `PR-0${i}`;
    if (ch7Prev.primordialResearch[rid]?.stage !== 'verified') {
      return { ok: false, errorCode: 'ERR_CH7_DFS09_RESEARCH_MISSING', errorDetail: `DF_S09 requires verified ${rid}`, state };
    }
  }
  const compId = `COMP_DF_S09_${req.txId}`;
  const compSeal = mintV13CompletionIssuerSeal('ch7Engine');
  const comp = recordV13EventCompletion(state, {
    eventId: 'DF_S09',
    completionId: compId,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-25~27',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    timestamp: req.timestamp,
    txId: `${req.txId}:comp`,
    issuerSeal: compSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!comp.ok) return { ok: false, errorCode: comp.errorCode, errorDetail: comp.errorDetail, state: comp.state };

  const grant = grantV13DaoFruit(comp.state, {
    sourceId: 'DF_S09',
    amount: 26,
    completionVoucher: 'VOUCHER:DF_S09:XIII-25~27',
    completionId: compId,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!grant.ok) return { ok: false, errorCode: grant.errorCode, errorDetail: grant.errorDetail, state: grant.state };
  if (grant.state.ch7Content) {
    grant.state.ch7Content.dfS09Claimed = true;
    appendLog(grant.state.ch7Content.recentLogs, `DF_S09 正式入账 +26 道果（当前 ${grant.state.daoFruit}）。`);
  }
  return { ok: true, errorCode: null, errorDetail: null, state: grant.state, txId: req.txId };
}

export function performCh7T09Breakthrough(
  state: Volume13State,
  hostGameState: GameState,
  req: {
    txId: string;
    timestamp: number;
    hostPersistenceAdapter?: V13HostPersistenceAdapter;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch7ActionResult & { hostState: GameState } {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state, hostState: hostGameState };
  const ch7Prev = ensureCh7ContentState(state);
  if (!ch7Prev.dfS09Claimed || !ch7Prev.clearedBossIds.includes('RB21')) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_T09_PREREQ',
      errorDetail: 'T09 requires DF_S09 (+26 -> 230) and RB21 clear in XIII-27',
      state,
      hostState: hostGameState,
    };
  }
  let cur = state;
  if (!cur.permanentClaims.questOneTime.includes('TRIAL:XIII-27_FORMLESS')) {
    const vSeal = mintV13DomainAuthSeal('ch7Engine', 'CH7_ISSUE_T09_TRIAL_VOUCHER', false);
    const vTx = executeV13Transaction(
      cur,
      {
        txId: `${req.txId}_voucher_t09`,
        actionType: 'CH7_ISSUE_T09_TRIAL_VOUCHER',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-27_FORMLESS' },
      },
      req.persistenceAdapter,
      vSeal
    );
    if (!vTx.ok) return { ok: false, errorCode: vTx.errorCode, errorDetail: vTx.errorDetail, state: cur, hostState: hostGameState };
    cur = vTx.state;
  }

  const t09Cfg = V13_STAGE_CONFIG_MAP['T09'];
  const candidateHost: GameState = { ...hostGameState, volume13: cur };
  const res = executeV13Breakthrough(
    candidateHost,
    {
      targetStage: 'T09',
      txId: `${req.txId}_bt_t09`,
      timestamp: req.timestamp + 1,
      hostPersistenceAdapter: req.hostPersistenceAdapter,
    }
  );
  if (!res.ok || !res.volume13State) {
    return {
      ok: false,
      errorCode: res.errorCode ?? 'ERR_CH7_T09_FAILED',
      errorDetail: res.errorDetail ?? `T09 requires ${t09Cfg.daoFruitRequired} DaoFruit and frozen costs`,
      state: res.volume13State ?? cur,
      hostState: hostGameState,
    };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', 'CH7_MARK_T09', false);
  const mTx = executeV13Transaction(
    res.volume13State,
    {
      txId: `${req.txId}_mark_t09`,
      actionType: 'CH7_MARK_T09',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.t09Completed = true;
        if (!ch7.unlockedMapIds.includes('XIII-28')) ch7.unlockedMapIds.push('XIII-28');
        appendLog(ch7.recentLogs, '已正式突破至 T09【无相超脱】，开放 XIII-28 一切起始之地。');
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  const finalHost: GameState = mTx.ok ? { ...candidateHost, volume13: mTx.state } : hostGameState;
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, hostState: finalHost, txId: req.txId };
}

export function grantCh7Q10Permission(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const ch7Prev = ensureCh7ContentState(state);
  if (!ch7Prev.clearedBossIds.includes('CB07')) {
    return { ok: false, errorCode: 'ERR_CH7_Q10_REQUIRES_CB07', errorDetail: 'Q10 requires defeating CB07 in XIII-28', state };
  }
  const eventId = 'EVT_V13_Q10_XIII28_PRIMAL_PROOF';
  const compId = `COMP_Q10_${req.txId}`;
  const compSeal = mintV13CompletionIssuerSeal('ch7Engine');
  const comp = recordV13EventCompletion(state, {
    eventId,
    completionId: compId,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-28',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    timestamp: req.timestamp,
    txId: `${req.txId}:comp`,
    issuerSeal: compSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!comp.ok) return { ok: false, errorCode: comp.errorCode, errorDetail: comp.errorDetail, state: comp.state };

  const permRes = grantV13Permission(comp.state, {
    targetPermission: 'Q10',
    sourceEventId: eventId,
    completionVoucher: 'VOUCHER:Q10:XIII28_PRIMAL_PROOF',
    completionId: compId,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!permRes.ok) {
    return { ok: false, errorCode: permRes.errorCode, errorDetail: permRes.errorDetail, state: permRes.state };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', 'V13_CH7_Q10_REWARD', false);
  const alreadyRewarded = permRes.state.permanentClaims.questOneTime.includes('EVT_Q10_TRANSCEND_MARK');
  const txRes = executeV13Transaction(
    permRes.state,
    {
      txId: `${req.txId}:reward`,
      actionType: 'V13_CH7_Q10_REWARD',
      timestamp: req.timestamp + 1,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: alreadyRewarded ? undefined : { transcend_mark: 3 },
      permanentClaim: alreadyRewarded ? undefined : { category: 'questOneTime', claimId: 'EVT_Q10_TRANSCEND_MARK' },
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.q10Unlocked = true;
        appendLog(ch7.recentLogs, '已证得 Q10【原初证明权限】（超脱印记 +3）。');
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, txId: req.txId };
}

export function advanceCh7P07Proof(
  state: Volume13State,
  req: { targetState: 'S1' | 'S2'; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const ch7Prev = ensureCh7ContentState(state);
  if (req.targetState === 'S1' && !ch7Prev.completedNodeIds.includes('CH7_N56')) {
    return { ok: false, errorCode: 'ERR_CH7_P07_S1_PREREQ', errorDetail: 'P07 S1 requires CH7_N56', state };
  }
  if (req.targetState === 'S2' && (!ch7Prev.clearedBossIds.includes('CB07') || !ch7Prev.q10Unlocked)) {
    return { ok: false, errorCode: 'ERR_CH7_P07_S2_PREREQ', errorDetail: 'P07 S2 requires CB07 clear and Q10 permission', state };
  }
  const eventId = `EVT_PROOF_P07_${req.targetState}`;
  const voucher = `VOUCHER:PROOF:P07:${req.targetState}:XIII-28`;
  const compId = `COMP_P07_${req.targetState}_${req.txId}`;
  const compSeal = mintV13CompletionIssuerSeal('ch7Engine');
  const comp = recordV13EventCompletion(state, {
    eventId,
    completionId: compId,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-28',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    timestamp: req.timestamp,
    txId: `${req.txId}:comp`,
    issuerSeal: compSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!comp.ok) return { ok: false, errorCode: comp.errorCode, errorDetail: comp.errorDetail, state: comp.state };

  const adv = advanceV13ProofState(comp.state, {
    proofId: 'P07',
    targetState: req.targetState,
    sourceEventId: eventId,
    completionVoucher: voucher,
    completionId: compId,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!adv.ok) return { ok: false, errorCode: adv.errorCode, errorDetail: adv.errorDetail, state: adv.state };

  if (req.targetState === 'S2') {
    const seal = mintV13DomainAuthSeal('ch7Engine', 'V13_CH7_P07_S2_REWARD', false);
    const alreadyRewarded = adv.state.permanentClaims.questOneTime.includes('EVT_PROOF_P07_S2_SCARCE_REWARD');
    const txRes = executeV13Transaction(
      adv.state,
      {
        txId: `${req.txId}:reward`,
        actionType: 'V13_CH7_P07_S2_REWARD',
        timestamp: req.timestamp + 1,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        rewards: alreadyRewarded ? undefined : { world_heart: 2, transcend_mark: 3 },
        permanentClaim: alreadyRewarded ? undefined : { category: 'questOneTime', claimId: 'EVT_PROOF_P07_S2_SCARCE_REWARD' },
        applyStateMutation: (draft) => {
          const ch7 = ensureCh7ContentState(draft);
          ch7.p07Completed = true;
          appendLog(ch7.recentLogs, 'P07【原初证道证明】已达 S2 圆满（世界之心 +2，超脱印记 +3）。');
          draft.ch7Content = ch7;
        },
      },
      req.persistenceAdapter,
      seal
    );
    return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, txId: req.txId };
  }
  return { ok: true, errorCode: null, errorDetail: null, state: adv.state, txId: req.txId };
}

export function claimCh7DfS10(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const ch7Prev = ensureCh7ContentState(state);
  if (!ch7Prev.q10Unlocked || state.authoritiesAndProofs.proofStates['P07'] !== 'S2' || !ch7Prev.clearedBossIds.includes('CB07')) {
    return { ok: false, errorCode: 'ERR_CH7_DFS10_PREREQ_MISSING', errorDetail: 'DF_S10 requires Q10, P07=S2, and CB07 clear', state };
  }
  if (ch7Prev.primordialResearch['PR-12']?.stage !== 'verified') {
    return { ok: false, errorCode: 'ERR_CH7_DFS10_RESEARCH_MISSING', errorDetail: 'DF_S10 requires verified PR-12', state };
  }
  const compId = `COMP_DF_S10_${req.txId}`;
  const compSeal = mintV13CompletionIssuerSeal('ch7Engine');
  const comp = recordV13EventCompletion(state, {
    eventId: 'DF_S10',
    completionId: compId,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-28',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    timestamp: req.timestamp,
    txId: `${req.txId}:comp`,
    issuerSeal: compSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!comp.ok) return { ok: false, errorCode: comp.errorCode, errorDetail: comp.errorDetail, state: comp.state };

  const grant = grantV13DaoFruit(comp.state, {
    sourceId: 'DF_S10',
    amount: 25,
    completionVoucher: 'VOUCHER:DF_S10:XIII-28',
    completionId: compId,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!grant.ok) return { ok: false, errorCode: grant.errorCode, errorDetail: grant.errorDetail, state: grant.state };
  if (grant.state.ch7Content) {
    grant.state.ch7Content.dfS10Claimed = true;
    appendLog(grant.state.ch7Content.recentLogs, `DF_S10 正式入账 +25 道果（当前 ${grant.state.daoFruit}）。`);
  }
  return { ok: true, errorCode: null, errorDetail: null, state: grant.state, txId: req.txId };
}

export function performCh7T10Breakthrough(
  state: Volume13State,
  hostGameState: GameState,
  req: {
    txId: string;
    timestamp: number;
    hostPersistenceAdapter?: V13HostPersistenceAdapter;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch7ActionResult & { hostState: GameState } {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state, hostState: hostGameState };
  const ch7Prev = ensureCh7ContentState(state);
  if (!ch7Prev.dfS10Claimed || !ch7Prev.p07Completed || !ch7Prev.q10Unlocked) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_T10_PREREQ',
      errorDetail: 'T10 requires DF_S10 (+25 -> 255), P07=S2, and Q10',
      state,
      hostState: hostGameState,
    };
  }
  let cur = state;
  if (!cur.permanentClaims.questOneTime.includes('TRIAL:XIII-28_PRIMAL')) {
    const vSeal = mintV13DomainAuthSeal('ch7Engine', 'CH7_ISSUE_T10_TRIAL_VOUCHER', false);
    const vTx = executeV13Transaction(
      cur,
      {
        txId: `${req.txId}_voucher_t10`,
        actionType: 'CH7_ISSUE_T10_TRIAL_VOUCHER',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-28_PRIMAL' },
      },
      req.persistenceAdapter,
      vSeal
    );
    if (!vTx.ok) return { ok: false, errorCode: vTx.errorCode, errorDetail: vTx.errorDetail, state: cur, hostState: hostGameState };
    cur = vTx.state;
  }

  const candidateHost: GameState = { ...hostGameState, volume13: cur };
  const res = executeV13Breakthrough(
    candidateHost,
    {
      targetStage: 'T10',
      txId: `${req.txId}_bt_t10`,
      timestamp: req.timestamp + 1,
      hostPersistenceAdapter: req.hostPersistenceAdapter,
    }
  );
  if (!res.ok || !res.volume13State) {
    return {
      ok: false,
      errorCode: res.errorCode ?? 'ERR_CH7_T10_FAILED',
      errorDetail: res.errorDetail ?? 'T10 breakthrough failed',
      state: res.volume13State ?? cur,
      hostState: hostGameState,
    };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', 'CH7_MARK_T10', false);
  const mTx = executeV13Transaction(
    res.volume13State,
    {
      txId: `${req.txId}_mark_t10`,
      actionType: 'CH7_MARK_T10',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.t10Completed = true;
        appendLog(ch7.recentLogs, '已正式突破至 T10【原初超脱】（道果 255 / 权限 Q10 / P07=S2）。');
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  const finalHost: GameState = mTx.ok ? { ...candidateHost, volume13: mTx.state } : hostGameState;
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, hostState: finalHost, txId: req.txId };
}

export function closeCh7Chapter(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch7ActionResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) return { ok: false, errorCode: pre.errorCode, errorDetail: pre.errorDetail, state };
  const ch7Prev = ensureCh7ContentState(state);
  if (stageIndex(state.realmStage) < stageIndex('T10')) {
    return { ok: false, errorCode: 'ERR_CH7_CLOSE_REQUIRES_T10', errorDetail: 'Ch7 closure requires T10', state };
  }
  if (permIndex(state.authorityTier) < permIndex('Q10')) {
    return { ok: false, errorCode: 'ERR_CH7_CLOSE_REQUIRES_Q10', errorDetail: 'Ch7 closure requires Q10', state };
  }
  if (state.daoFruit < 255) {
    return { ok: false, errorCode: 'ERR_CH7_CLOSE_REQUIRES_255_DAO_FRUIT', errorDetail: `Ch7 closure requires daoFruit >= 255, current=${state.daoFruit}`, state };
  }
  if (state.authoritiesAndProofs.proofStates['P07'] !== 'S2') {
    return { ok: false, errorCode: 'ERR_CH7_CLOSE_REQUIRES_P07_S2', errorDetail: 'Ch7 closure requires P07=S2', state };
  }
  if (ch7Prev.completedMainQuestIds.length < CH7_MAIN_QUESTS.length) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_CLOSE_MAIN_QUESTS_INCOMPLETE',
      errorDetail: `Ch7 closure requires all ${CH7_MAIN_QUESTS.length} main quests`,
      state,
    };
  }
  const seal = mintV13DomainAuthSeal('ch7Engine', 'V13_CH7_CLOSE_CHAPTER', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'V13_CH7_CLOSE_CHAPTER',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        ch7.chapterClosed = true;
        ch7.chapterClosedAt = req.timestamp;
        appendLog(ch7.recentLogs, '第七篇「原初之地」已正式收束（T10 / Q10 / 255道果 / P07=S2）；第八篇与重构世界仍保持严密封锁。');
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, txId: req.txId };
}

/**
 * WP-16: Chapter 7 Offline Settlement (24h cap, clock rollback guard, zero scarce/permanent rewards).
 */
export function settleCh7Offline(
  state: Volume13State,
  req: {
    elapsedMs: number;
    strategy?: V13AutoExploreStrategyId;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch7OfflineResult {
  const pre = checkCh7EntryPrereqs(state);
  if (!pre.ok) {
    return {
      ok: false,
      errorCode: pre.errorCode,
      errorDetail: pre.errorDetail,
      state,
      requestedElapsedMs: req.elapsedMs,
      effectiveElapsedMs: 0,
      cappedAt24h: false,
      rewardApplied: {},
      daoExpDelta: '0',
    };
  }
  if (!Number.isFinite(req.elapsedMs) || req.elapsedMs < 0) {
    return {
      ok: false,
      errorCode: 'ERR_CH7_OFFLINE_CLOCK_ROLLBACK',
      errorDetail: `Invalid or negative offline duration: ${req.elapsedMs}`,
      state,
      requestedElapsedMs: req.elapsedMs,
      effectiveElapsedMs: 0,
      cappedAt24h: false,
      rewardApplied: {},
      daoExpDelta: '0',
    };
  }
  const cappedAt24h = req.elapsedMs > V13_MAIN_OFFLINE_CAP_MS;
  const effectiveElapsedMs = Math.min(req.elapsedMs, V13_MAIN_OFFLINE_CAP_MS);
  const hours = effectiveElapsedMs / 3_600_000;
  // Strictly regular resources only — ZERO daoFruit, proof, permission, authority, world_heart, transcend_mark
  const daoOriginGain = Math.floor(hours * 16);
  const primalGain = Math.floor(hours * 1.2);
  const daoExpDelta = BigInt(Math.floor(hours * 1500)).toString();
  const rewardApplied: Partial<V13Currencies> = {
    dao_origin: daoOriginGain,
    primal_source: primalGain,
  };

  const seal = mintV13DomainAuthSeal('ch7Engine', 'V13_CH7_OFFLINE_SETTLE', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'V13_CH7_OFFLINE_SETTLE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: rewardApplied,
      applyStateMutation: (draft) => {
        const ch7 = ensureCh7ContentState(draft);
        draft.daoExp = (BigInt(draft.daoExp || '0') + BigInt(daoExpDelta)).toString();
        ch7.lastOfflineSettledAt = req.timestamp;
        if (req.strategy) ch7.lastAutoExploreStrategy = req.strategy;
        appendLog(
          ch7.recentLogs,
          `第七篇离线结算完成（有效 ${(effectiveElapsedMs / 3_600_000).toFixed(2)}h${cappedAt24h ? '，已24h封顶' : ''}，常规资源 +${daoOriginGain} 大道本源）`
        );
        draft.ch7Content = ch7;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    txId: req.txId,
    requestedElapsedMs: req.elapsedMs,
    effectiveElapsedMs,
    cappedAt24h,
    rewardApplied,
    daoExpDelta,
  };
}

export function getCh7ProgressSummary(state: Volume13State) {
  const ch7 = ensureCh7ContentState(state);
  const verifiedResearchCount = Object.values(ch7.primordialResearch).filter((r) => r.stage === 'verified').length;
  return {
    initialized: ch7.initialized,
    currentMapId: ch7.currentMapId,
    unlockedMapCount: ch7.unlockedMapIds.length,
    completedNodes: ch7.completedNodeIds.length,
    totalNodes: CH7_EXPLORATION_NODES.length,
    completedMainQuests: ch7.completedMainQuestIds.length,
    totalMainQuests: CH7_MAIN_QUESTS.length,
    completedSideQuests: ch7.completedSideQuestIds.length,
    triggeredHiddenEvents: ch7.triggeredHiddenEventIds.length,
    verifiedResearchCount,
    totalResearchCount: CH7_PRIMORDIAL_RESEARCH.length,
    clearedMonsters: ch7.clearedMonsterIds.length,
    clearedBosses: ch7.clearedBossIds.length,
    xiii24DeferredWorldHeartClaimed: ch7.xiii24DeferredWorldHeartClaimed,
    auth04A4Qualified: ch7.auth04A4Qualified,
    ctB07FormalChoiceId: ch7.ctB07FormalChoiceId,
    dfS09Claimed: ch7.dfS09Claimed,
    dfS10Claimed: ch7.dfS10Claimed,
    t09Completed: ch7.t09Completed,
    t10Completed: ch7.t10Completed,
    q10Unlocked: ch7.q10Unlocked,
    p07Completed: ch7.p07Completed,
    chapterClosed: ch7.chapterClosed,
  };
}
