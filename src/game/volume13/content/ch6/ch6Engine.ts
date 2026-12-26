/**
 * Stage XIII-CONTENT-06 (WP-01..WP-15):
 * Authoritative Chapter 6「真我唯一」Runtime Engine.
 *
 * Guarantees:
 * - Inherits real Chapter 5 closed save (T06 / Q8 / 154 DaoFruit / P01..P04=S2) without fabricating or resetting resources.
 * - Strict content open gate: ONLY CONTENT-01..06 (XIII-01..24) are open;
 *   CONTENT-07..08 (XIII-25..32), all 8 independent hidden maps (XIII-H01..H08),
 *   all 6 reconstructed worlds (RW01..RW06), T09/Q10/T12/FB01/CT-B07/ANCHOR-04/endings remain CLOSED.
 * - Dual-stage progression:
 *   1) XIII-21 pre-breakthrough zone reachable at T06/Q8 -> AUTH-06 A1 + AUTH-07 A1 -> RB16 -> DF_S07(+22->176) -> T07 breakthrough
 *   2) T07 -> XIII-21 post-zone + XIII-22 + XIII-23 -> TS-01..TS-06 (问道基础试炼 via trueSelfService, 证道/超脱 legally blocked at T07/T08)
 *      + 13 Legacy Steles (ST-01..ST-12 unlock/upgrade/fallback via steleService, ST-13 anti-cycle locked until ordinary ending)
 *      + CT-B06 causal branch anchor (CT-B07 locked) -> RB17 -> RB18
 *   3) XIII-24 -> AUTH-07 A2 -> 5-phase CB06 诸世真我 -> Q9 -> P06 S0->S1->S2 -> DF_S08(+28->204) -> T08 breakthrough -> Ch6 formal closure
 * - Real V12 host panel dataflow + monotonic normalization + zero XIII-18 cross-map combat penalty.
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13AutoExploreStrategyId,
  type V13AuthorityLevel,
  type V13Ch6ContentState,
  type V13DaoLevel,
  type V13PersistenceAdapter,
  type V13TrueSelfDifficulty,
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
type V13HostPersistenceAdapter = Parameters<typeof executeV13Breakthrough>[1]['hostPersistenceAdapter'];
import { V13_MAIN_OFFLINE_CAP_MS, V13_STAGE_CONFIG_MAP } from '../../domain/realmConfig';
import { getV13DaoEffectParameters } from '../../domain/dao/daoRegistry';
import { previewV13DaoBuildEffects } from '../../domain/loadout/buildService';
import {
  runTrueSelfTrialChallenge,
  type V13TrueSelfChallengeResult,
} from '../../domain/trueSelf/trueSelfService';
import type { V13TrueSelfTrialDef } from '../../domain/trueSelf/trueSelfRegistry';
import {
  upgradeLegacyStele,
  type V13HistoricalEvidenceInput,
  type V13SteleUpgradeResult,
} from '../../domain/legacy/steleService';
import type { V13CombatPlayerProfile } from '../../combat/types';
import { V13_FROZEN_SEVEN_TIER_BENCHMARKS } from '../../combat/data/frozenCombatData';
import { checkV13MapContentGate } from '../../host/v13ContentIntegrationContract';
import {
  extractV13HostCombatDataflow,
  type V13HostCombatDataflowTrace,
} from '../ch4/ch4Engine';
import {
  CH6_DF_S08_SUB_KEYS,
  CH6_EXPLORATION_NODES,
  CH6_MAP_MAP,
  CH6_NODE_MAP,
  type V13Ch6MapId,
} from './ch6ExplorationData';
import {
  CH6_HIDDEN_EVENT_MAP,
  CH6_MAIN_QUEST_MAP,
  CH6_MAIN_QUESTS,
  CH6_REPEATABLE_EVENT_MAP,
  CH6_SIDE_QUEST_MAP,
} from './ch6QuestsAndEventsData';
import {
  CH6_APS_MIN_INTERVAL_SEC,
  CH6_BOSS_MAP,
  CH6_MAX_COMBAT_TICKS,
  CH6_MONSTER_MAP,
  type V13Ch6BossDef,
} from './ch6CombatData';
import { CH6_OPTIONAL_SINK_MAP } from './ch6EconomyLedger';
import {
  buildCh6FutureProjectionSnapshot,
  buildCh6HistoricalProjectionSnapshot,
  type Ch6ProjectionSnapshot,
} from './ch6ProjectionEngine';

export interface Ch6ActionResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly summary?: string;
}

export interface Ch6CombatPlayerPanel {
  readonly stage: 'T06' | 'T07' | 'T08';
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
  readonly daoLevels: Readonly<Record<string, number>>;
  readonly authorityLevels: Readonly<Record<string, number>>;
  readonly steleResonanceBonusPct: number;
  readonly trueSelfStability: number;
  readonly activeCounterAuthorityOverride?: string | null;
  readonly dataflowTrace?: V13HostCombatDataflowTrace;
}

export interface Ch6CombatPhaseCounterRecord {
  readonly phaseId: string;
  readonly phaseName: string;
  readonly counterAuthorityId: string;
  readonly counterActive: boolean;
  readonly counterStatus: 'CORRECT_COUNTER' | 'LOW_LEVEL_COUNTER' | 'WRONG_AUTHORITY' | 'UNCOUNTERED';
  readonly selectedAuthorityId: string | null;
  readonly authorityLevel: number;
  readonly suppressionMult: number;
  readonly damageDeltaPct: number;
  readonly defOrHealDeltaPct: number;
  readonly counterSuccessCount: number;
  readonly authorityCost: number;
  readonly suppressionDurationSec: number;
  readonly dispelReason: string;
  readonly mitigationApplied: string;
}

export interface Ch6CombatSimulationResult {
  readonly targetId: string;
  readonly targetName: string;
  readonly isBoss: boolean;
  readonly victory: boolean;
  readonly defeatReason: 'NONE' | 'PLAYER_HP_ZERO' | 'TICK_CAP';
  readonly ticks: number;
  readonly durationSec: number;
  readonly playerRemainingHp: number;
  readonly targetRemainingHp: number;
  readonly effectiveAttackIntervalSec: number;
  readonly overflowDamageBonusPct: number;
  readonly phasesTriggered: readonly string[];
  readonly truncatedPhaseTransitions: number;
  readonly phaseCounterLog: readonly Ch6CombatPhaseCounterRecord[];
  readonly dao02TotalHealed: number;
  readonly dao03LowHpBonusTriggers: number;
  readonly dao03HealSuppressedTotal: number;
  readonly averageDps: number;
  readonly buildSignature: string;
  readonly projectionSnapshot?: Ch6ProjectionSnapshot | null;
  readonly maxReflectionChainDepth?: number;
}

export function createDefaultCh6ContentState(): V13Ch6ContentState {
  return {
    entered: false,
    currentMapId: 'XIII-21',
    unlockedMapIds: ['XIII-21'],
    completedNodeIds: [],
    activeMainQuestId: 'CH6_MQ01',
    completedMainQuestIds: [],
    completedSideQuestIds: [],
    triggeredHiddenEventIds: [],
    repeatableEventCounts: {},
    defeatedMonsterCounts: {},
    defeatedBossCounts: {},
    unlockedTrueSelfTrialIds: [],
    clearedTrueSelfTrialIds: [],
    steleFallbackVerifiedVolumes: [],
    t07Completed: false,
    t08Completed: false,
    q9Unlocked: false,
    p06Completed: false,
    dfS07Claimed: false,
    dfS08Claimed: false,
    auth06A1Qualified: false,
    auth07A1Qualified: false,
    auth07A2Qualified: false,
    ctB06Anchored: false,
    chapterClosed: false,
    chapterClosedAt: null,
    optionalSinkClaims: {},
    lastOfflineSettledAt: null,
    lastAutoExploreStrategy: 'mainline_first',
    recentLogs: [],
  };
}

export function ensureCh6ContentState(state: Volume13State): V13Ch6ContentState {
  return state.ch6Content ?? createDefaultCh6ContentState();
}

function appendLog(logs: readonly string[], entry: string): string[] {
  const next = [...logs, entry];
  return next.length > 40 ? next.slice(next.length - 40) : next;
}

function addBigIntDecimal(base: string, delta: string): string {
  return (BigInt(base || '0') + BigInt(delta || '0')).toString();
}

function hasStageAtLeast(cur: string, req: string): boolean {
  return V13_REALM_STAGES.indexOf(cur as Volume13State['realmStage']) >=
    V13_REALM_STAGES.indexOf(req as Volume13State['realmStage']);
}

function hasPermAtLeast(cur: string, req: string): boolean {
  return V13_PERMISSION_LEVELS.indexOf(cur as Volume13State['authorityTier']) >=
    V13_PERMISSION_LEVELS.indexOf(req as Volume13State['authorityTier']);
}

export function checkCh6EntryGate(state: Volume13State): {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
} {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_CH6_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked' };
  }
  if (!hasStageAtLeast(state.realmStage, 'T06')) {
    return { ok: false, errorCode: 'ERR_CH6_STAGE_TOO_LOW', errorDetail: `Chapter 6 requires >= T06, current=${state.realmStage}` };
  }
  if (!hasPermAtLeast(state.authorityTier, 'Q8')) {
    return { ok: false, errorCode: 'ERR_CH6_PERM_TOO_LOW', errorDetail: `Chapter 6 requires >= Q8, current=${state.authorityTier}` };
  }
  if (!state.ch5Content?.chapterClosed) {
    return { ok: false, errorCode: 'ERR_CH6_CH5_NOT_CLOSED', errorDetail: 'Chapter 5 must be formally closed before entering Chapter 6' };
  }
  return { ok: true, errorCode: null, errorDetail: null };
}

export function enterCh6Map(
  state: Volume13State,
  req: {
    mapId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };

  if (!['XIII-21', 'XIII-22', 'XIII-23', 'XIII-24'].includes(req.mapId)) {
    const gate = checkV13MapContentGate(req.mapId);
    return {
      ok: false,
      errorCode: gate.errorCode ?? 'ERR_CH6_MAP_NOT_IN_CHAPTER',
      errorDetail: gate.reason ?? `Map ${req.mapId} is not open in Stage XIII-CONTENT-06`,
      state,
    };
  }

  const mapId = req.mapId as V13Ch6MapId;
  const mapDef = CH6_MAP_MAP[mapId];
  const ch6 = ensureCh6ContentState(state);

  if (!hasStageAtLeast(state.realmStage, mapDef.requiredStage)) {
    return { ok: false, errorCode: 'ERR_CH6_MAP_STAGE_LOCKED', errorDetail: `Map ${mapId} requires ${mapDef.requiredStage}, current=${state.realmStage}`, state };
  }
  if (!hasPermAtLeast(state.authorityTier, mapDef.requiredPermission)) {
    return { ok: false, errorCode: 'ERR_CH6_MAP_PERM_LOCKED', errorDetail: `Map ${mapId} requires ${mapDef.requiredPermission}, current=${state.authorityTier}`, state };
  }
  if (mapId === 'XIII-22' && !ch6.completedNodeIds.includes('CH6_N14')) {
    return { ok: false, errorCode: 'ERR_CH6_XIII22_PREREQ', errorDetail: 'XIII-22 requires completing XIII-21 (CH6_N14)', state };
  }
  if (mapId === 'XIII-23' && ((ch6.defeatedBossCounts.RB17 ?? 0) < 1 || !ch6.completedNodeIds.includes('CH6_N30'))) {
    return { ok: false, errorCode: 'ERR_CH6_XIII23_PREREQ', errorDetail: 'XIII-23 requires defeating RB17 in XIII-22', state };
  }
  if (mapId === 'XIII-24' && ((ch6.defeatedBossCounts.RB18 ?? 0) < 1 || !ch6.completedNodeIds.includes('CH6_N46'))) {
    return { ok: false, errorCode: 'ERR_CH6_XIII24_PREREQ', errorDetail: 'XIII-24 requires defeating RB18 in XIII-23', state };
  }

  const seal = mintV13DomainAuthSeal('ch6Engine', `CH6_ENTER_MAP:${mapId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH6_ENTER_MAP:${mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.entered = true;
        draft.ch6Content.currentMapId = mapId;
        if (!draft.ch6Content.unlockedMapIds.includes(mapId)) {
          draft.ch6Content.unlockedMapIds.push(mapId);
        }
        draft.worldExploration.currentMapId = mapId;
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, `进入第六篇地图 ${mapId}「${mapDef.name}」`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    summary: tx.ok ? `已进入 ${mapId}「${mapDef.name}」` : undefined,
  };
}

export function exploreCh6Node(
  state: Volume13State,
  req: {
    nodeId: string;
    isOffline?: boolean;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };

  const node = CH6_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_CH6_UNKNOWN_NODE', errorDetail: `Unknown Chapter 6 node ${req.nodeId}`, state };
  }
  if (req.isOffline && node.onlineOnly) {
    return { ok: false, errorCode: 'ERR_CH6_NODE_ONLINE_ONLY', errorDetail: `Node ${node.nodeId} is online-only`, state };
  }
  const ch6 = ensureCh6ContentState(state);
  if (ch6.completedNodeIds.includes(node.nodeId)) {
    return { ok: false, errorCode: 'ERR_CH6_NODE_ALREADY_COMPLETED', errorDetail: `Node ${node.nodeId} already completed`, state };
  }
  if (!ch6.unlockedMapIds.includes(node.mapId)) {
    return { ok: false, errorCode: 'ERR_CH6_MAP_NOT_UNLOCKED', errorDetail: `Must enter map ${node.mapId} first`, state };
  }
  if (!hasStageAtLeast(state.realmStage, node.requiredStage)) {
    return { ok: false, errorCode: 'ERR_CH6_NODE_STAGE_LOCKED', errorDetail: `Node ${node.nodeId} requires ${node.requiredStage}`, state };
  }
  if (!hasPermAtLeast(state.authorityTier, node.requiredPermission)) {
    return { ok: false, errorCode: 'ERR_CH6_NODE_PERM_LOCKED', errorDetail: `Node ${node.nodeId} requires ${node.requiredPermission}`, state };
  }
  const missingPre = node.prerequisiteNodeIds.filter((id) => !ch6.completedNodeIds.includes(id));
  if (missingPre.length > 0) {
    return { ok: false, errorCode: 'ERR_CH6_NODE_PREREQ_MISSING', errorDetail: `Missing prerequisites: ${missingPre.join(', ')}`, state };
  }

  const seal = mintV13DomainAuthSeal('ch6Engine', `CH6_EXPLORE:${node.nodeId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH6_EXPLORE:${node.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: node.rewards,
      permanentClaim: { category: 'uniqueExplore', claimId: `CH6_NODE:${node.nodeId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.entered = true;
        draft.ch6Content.currentMapId = node.mapId;
        draft.ch6Content.completedNodeIds.push(node.nodeId);
        if (!draft.worldExploration.exploredNodeIds.includes(node.nodeId)) {
          draft.worldExploration.exploredNodeIds.push(node.nodeId);
        }
        draft.daoExp = addBigIntDecimal(draft.daoExp, node.daoExpReward);
        if (node.trueSelfTrialUnlockId && !draft.ch6Content.unlockedTrueSelfTrialIds.includes(node.trueSelfTrialUnlockId)) {
          draft.ch6Content.unlockedTrueSelfTrialIds.push(node.trueSelfTrialUnlockId);
        }
        if (node.nodeId === 'CH6_N38') {
          draft.ch6Content.ctB06Anchored = true;
        }
        if (node.nodeId === 'CH6_N19') {
          for (let v = 1; v <= 12; v++) {
            if (!draft.ch6Content.steleFallbackVerifiedVolumes.includes(v)) {
              draft.ch6Content.steleFallbackVerifiedVolumes.push(v);
            }
          }
        }
        draft.ch6Content.recentLogs = appendLog(
          draft.ch6Content.recentLogs,
          `完成探索节点 ${node.nodeId}「${node.name}」`
        );
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (!tx.ok) {
    return { ok: false, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state };
  }
  let curState = tx.state;

  // Authoritative D44 qualification grants: AUTH-06 A1 (XIII-21), AUTH-07 A1 (XIII-21), AUTH-07 A2 (XIII-24)
  if (node.grantsAuthorityQualification) {
    const { authorityId, tier } = node.grantsAuthorityQualification;
    const qRes = grantV13AuthorityQualificationTier(curState, {
      authorityId,
      tier,
      sourceEventId: `EVT_CH6_QUAL_${node.nodeId}_${authorityId}_A${tier}`,
      txId: `${req.txId}_qual_${authorityId}_A${tier}`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (qRes.ok) {
      curState = qRes.state;
      const flagSeal = mintV13DomainAuthSeal('ch6Engine', `CH6_QUAL_FLAG:${authorityId}:A${tier}`, false);
      const flagTx = executeV13Transaction(
        curState,
        {
          txId: `${req.txId}_qual_flag_${authorityId}_A${tier}`,
          actionType: `CH6_QUAL_FLAG:${authorityId}:A${tier}`,
          timestamp: req.timestamp + 2,
          callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
          authorizations: ['GRANT_EXPLORATION_PROGRESS'],
          applyStateMutation: (draft) => {
            if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
            if (authorityId === 'AUTH-06' && tier === 1) draft.ch6Content.auth06A1Qualified = true;
            if (authorityId === 'AUTH-07' && tier === 1) draft.ch6Content.auth07A1Qualified = true;
            if (authorityId === 'AUTH-07' && tier === 2) draft.ch6Content.auth07A2Qualified = true;
          },
        },
        req.persistenceAdapter,
        flagSeal
      );
      if (flagTx.ok) curState = flagTx.state;
    }
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: curState,
    summary: `完成节点 ${node.nodeId}「${node.name}」`,
  };
}

export function completeCh6MainQuest(
  state: Volume13State,
  req: { questId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const q = CH6_MAIN_QUEST_MAP[req.questId];
  if (!q) return { ok: false, errorCode: 'ERR_CH6_UNKNOWN_MQ', errorDetail: `Unknown MQ ${req.questId}`, state };
  const ch6 = ensureCh6ContentState(state);
  if (ch6.completedMainQuestIds.includes(q.questId)) {
    return { ok: false, errorCode: 'ERR_CH6_MQ_ALREADY_COMPLETED', errorDetail: `MQ ${q.questId} already completed`, state };
  }
  if (q.requiredPrevQuestId && !ch6.completedMainQuestIds.includes(q.requiredPrevQuestId)) {
    return { ok: false, errorCode: 'ERR_CH6_MQ_PREREQ', errorDetail: `Requires previous MQ ${q.requiredPrevQuestId}`, state };
  }
  const missingNodes = q.requiredNodeIds.filter((id) => !ch6.completedNodeIds.includes(id));
  if (missingNodes.length > 0) {
    return { ok: false, errorCode: 'ERR_CH6_MQ_NODES_MISSING', errorDetail: `Missing nodes: ${missingNodes.join(', ')}`, state };
  }
  const missingBosses = q.requiredBossIds.filter((id) => (ch6.defeatedBossCounts[id] ?? 0) < 1);
  if (missingBosses.length > 0) {
    return { ok: false, errorCode: 'ERR_CH6_MQ_BOSS_MISSING', errorDetail: `Missing bosses: ${missingBosses.join(', ')}`, state };
  }

  const nextMq = CH6_MAIN_QUESTS.find((x) => x.order === q.order + 1)?.questId ?? null;
  const seal = mintV13DomainAuthSeal('ch6Engine', `CH6_MQ:${q.questId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH6_MQ:${q.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: q.rewards,
      permanentClaim: { category: 'questOneTime', claimId: `CH6_MQ:${q.questId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.completedMainQuestIds.push(q.questId);
        draft.ch6Content.activeMainQuestId = nextMq;
        draft.daoExp = addBigIntDecimal(draft.daoExp, q.daoExpReward);
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, `完成主线 ${q.questId}「${q.title}」`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `完成主线 ${q.questId}「${q.title}」` : undefined };
}

export function completeCh6SideQuest(
  state: Volume13State,
  req: { questId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const sq = CH6_SIDE_QUEST_MAP[req.questId];
  if (!sq) return { ok: false, errorCode: 'ERR_CH6_UNKNOWN_SQ', errorDetail: `Unknown SQ ${req.questId}`, state };
  const ch6 = ensureCh6ContentState(state);
  if (ch6.completedSideQuestIds.includes(sq.questId)) {
    return { ok: false, errorCode: 'ERR_CH6_SQ_ALREADY_COMPLETED', errorDetail: `SQ ${sq.questId} already completed`, state };
  }
  if (!ch6.completedNodeIds.includes(sq.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH6_SQ_NODE_MISSING', errorDetail: `Requires node ${sq.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch6Engine', `CH6_SQ:${sq.questId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH6_SQ:${sq.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: sq.rewards,
      permanentClaim: { category: 'questOneTime', claimId: `CH6_SQ:${sq.questId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.completedSideQuestIds.push(sq.questId);
        draft.daoExp = addBigIntDecimal(draft.daoExp, sq.daoExpReward);
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, `完成支线 ${sq.questId}「${sq.title}」`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `完成支线 ${sq.questId}「${sq.title}」` : undefined };
}

export function triggerCh6HiddenEvent(
  state: Volume13State,
  req: { eventId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const he = CH6_HIDDEN_EVENT_MAP[req.eventId];
  if (!he) return { ok: false, errorCode: 'ERR_CH6_UNKNOWN_HE', errorDetail: `Unknown HE ${req.eventId}`, state };
  const ch6 = ensureCh6ContentState(state);
  if (ch6.triggeredHiddenEventIds.includes(he.eventId)) {
    return { ok: false, errorCode: 'ERR_CH6_HE_ALREADY_TRIGGERED', errorDetail: `HE ${he.eventId} already triggered`, state };
  }
  if (!ch6.completedNodeIds.includes(he.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH6_HE_NODE_MISSING', errorDetail: `Requires node ${he.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch6Engine', `CH6_HE:${he.eventId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH6_HE:${he.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: he.rewards,
      permanentClaim: { category: 'questOneTime', claimId: `CH6_HE:${he.eventId}` },
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.triggeredHiddenEventIds.push(he.eventId);
        draft.daoExp = addBigIntDecimal(draft.daoExp, he.daoExpReward);
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, `触发隐藏事件 ${he.eventId}「${he.title}」`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `触发隐藏事件 ${he.eventId}「${he.title}」` : undefined };
}

export function runCh6RepeatableEvent(
  state: Volume13State,
  req: { eventId: string; cycleKey: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const re = CH6_REPEATABLE_EVENT_MAP[req.eventId];
  if (!re) return { ok: false, errorCode: 'ERR_CH6_UNKNOWN_RE', errorDetail: `Unknown RE ${req.eventId}`, state };
  const ch6 = ensureCh6ContentState(state);
  if (!ch6.completedNodeIds.includes(re.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH6_RE_NODE_MISSING', errorDetail: `Requires node ${re.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch6Engine', `CH6_RE:${re.eventId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH6_RE:${re.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: re.rewards,
      repeatableEvent: {
        eventType: `CH6_RE:${re.eventId}`,
        cycleKey: req.cycleKey,
        repeatable: true,
        mode: 'unique_cycle',
      },
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.repeatableEventCounts[re.eventId] = (draft.ch6Content.repeatableEventCounts[re.eventId] ?? 0) + 1;
        draft.daoExp = addBigIntDecimal(draft.daoExp, re.daoExpReward);
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, `完成重复事件 ${re.eventId}「${re.title}」(${req.cycleKey})`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `完成重复事件 ${re.eventId}` : undefined };
}

export function claimCh6OptionalSink(
  state: Volume13State,
  req: { sinkId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const sink = CH6_OPTIONAL_SINK_MAP[req.sinkId];
  if (!sink) return { ok: false, errorCode: 'ERR_CH6_UNKNOWN_SINK', errorDetail: `Unknown sink ${req.sinkId}`, state };
  const ch6 = ensureCh6ContentState(state);
  const bought = ch6.optionalSinkClaims[sink.sinkId] ?? 0;
  if (bought >= sink.maxPurchases) {
    return { ok: false, errorCode: 'ERR_CH6_SINK_MAXED', errorDetail: `Sink ${sink.sinkId} reached max ${sink.maxPurchases}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch6Engine', `CH6_SINK:${sink.sinkId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH6_SINK:${sink.sinkId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      costs: sink.costs,
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.optionalSinkClaims[sink.sinkId] = (draft.ch6Content.optionalSinkClaims[sink.sinkId] ?? 0) + 1;
        draft.daoExp = addBigIntDecimal(draft.daoExp, sink.daoExpBonus);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? `完成可选消费 ${sink.name}` : undefined };
}

export function deriveCh6CombatPanelFromHost(
  hostState: GameState | null | undefined,
  v13State: Volume13State,
  override?: Partial<Ch6CombatPlayerPanel>
): Ch6CombatPlayerPanel {
  const effectiveBuild = {
    primaryDaoId: override?.primaryDaoId !== undefined ? override.primaryDaoId : (v13State.daosAndFusions.activeBuild?.primaryDaoId ?? null),
    secondaryDaoIds: override?.secondaryDaoIds !== undefined ? [...override.secondaryDaoIds] : [...(v13State.daosAndFusions.activeBuild?.secondaryDaoIds ?? [])],
    fusionId: override?.fusionId !== undefined ? override.fusionId : (v13State.daosAndFusions.activeBuild?.fusionId ?? null),
  };
  const effectiveDaoLevels = override?.daoLevels
    ? (override.daoLevels as Record<string, V13DaoLevel>)
    : v13State.daosAndFusions.daoLevels;

  const effectiveV13State: Volume13State = {
    ...v13State,
    daosAndFusions: {
      ...v13State.daosAndFusions,
      daoLevels: effectiveDaoLevels,
      activeBuild: effectiveBuild,
    },
  };

  const preview = previewV13DaoBuildEffects(effectiveV13State);
  const causalUnlocked = v13State.causalTree.unlockedNodeIds.length;
  const authLevels = v13State.authoritiesAndProofs.authorityLevels ?? {};
  const authLevelsSum = Object.values(authLevels).reduce<number>((a, b) => a + (b ?? 0), 0);
  const steleSum = Object.values(v13State.trueSelfAndSteles.steleLevels ?? {}).reduce<number>((a, b) => a + (b ?? 0), 0);
  const steleResonanceBonusPct = Number(Math.min(18, steleSum * 0.45).toFixed(2));
  const trueSelfStability = v13State.trueSelfAndSteles.trueSelfStability ?? 0;
  const hostFlow = extractV13HostCombatDataflow(hostState, effectiveV13State);

  const stageKey = (override?.stage ?? (v13State.realmStage === 'T08' ? 'T08' : v13State.realmStage === 'T07' ? 'T07' : 'T06')) as 'T06' | 'T07' | 'T08';
  const stageCfg = V13_STAGE_CONFIG_MAP[stageKey];
  const t06Cfg = V13_STAGE_CONFIG_MAP.T06;
  const stageAtkRatio = 1 + (stageCfg.atkMult / t06Cfg.atkMult - 1) * 0.36;
  const stageDefRatio = 1 + (stageCfg.defMult / t06Cfg.defMult - 1) * 0.34;
  const stageHpRatio = 1 + (stageCfg.hpMult / t06Cfg.hpMult - 1) * 0.36;

  const effectiveDaoBonusPct = preview.totalPrimaryStatBonusPct;
  const primaryId = effectiveBuild.primaryDaoId;
  const secondaryIds = effectiveBuild.secondaryDaoIds.slice(0, 2);

  let atkMult = (1.0 + effectiveDaoBonusPct / 175 + causalUnlocked * 0.002 + authLevelsSum * 0.015 + steleResonanceBonusPct / 120) * stageAtkRatio * hostFlow.hostAtkFactor;
  let defMult = (1.0 + effectiveDaoBonusPct / 230 + causalUnlocked * 0.0018 + steleResonanceBonusPct / 150) * stageDefRatio * hostFlow.hostDefFactor;
  let hpMult = (1.0 + effectiveDaoBonusPct / 195 + authLevelsSum * 0.012 + steleResonanceBonusPct / 140) * stageHpRatio * hostFlow.hostHpFactor;
  let baseInterval = 0.68;
  let critRate = 0.28;
  let critMult = 1.80;
  let dmgReductionPct = 0.14;
  let regenPctPerTick = 0.008;

  if (primaryId === 'DAO-01') {
    atkMult *= 1.15;
    critRate += 0.12;
    critMult += 0.25;
  } else if (primaryId === 'DAO-02') {
    hpMult *= 1.24;
    defMult *= 1.14;
    dmgReductionPct += 0.10;
    regenPctPerTick += 0.015;
  } else if (primaryId === 'DAO-08' || primaryId === 'DAO-03') {
    atkMult *= 1.09;
    critRate += 0.08;
    critMult += 0.16;
  } else if (primaryId === 'DAO-04') {
    baseInterval = 0.28;
    critRate += 0.06;
  } else if (primaryId === 'DAO-06') {
    atkMult *= 1.07;
    defMult *= 1.15;
    hpMult *= 1.16;
    dmgReductionPct += 0.09;
    regenPctPerTick += 0.01;
  } else if (primaryId === 'DAO-09') {
    atkMult *= 1.12;
    defMult *= 1.10;
    hpMult *= 1.12;
    critRate += 0.08;
  }

  if (secondaryIds.includes('DAO-02')) regenPctPerTick += 0.005;
  if (secondaryIds.includes('DAO-04') || secondaryIds.includes('DAO-05')) baseInterval = Math.min(baseInterval, 0.52);
  if (secondaryIds.includes('DAO-07')) hpMult *= 1.06;

  const finalAtk = Math.round(22500 * atkMult);
  const finalDef = Math.round(13200 * defMult);
  const finalMaxHp = Math.round(310000 * hpMult);
  const daoLevelsCount = Object.values(effectiveDaoLevels).filter((lv) => (lv ?? 0) > 0).length;

  const base: Ch6CombatPlayerPanel = {
    stage: stageKey,
    atk: finalAtk,
    def: finalDef,
    maxHp: finalMaxHp,
    attackIntervalSec: baseInterval,
    critRate: Math.min(0.85, critRate),
    critMult,
    dmgReductionPct: Math.min(0.50, dmgReductionPct),
    regenPctPerTick,
    primaryDaoId: primaryId,
    secondaryDaoIds: secondaryIds,
    fusionId: effectiveBuild.fusionId,
    fusionSynergyPct: preview.fusionEffect?.synergyBonusPct ?? 0,
    daoLevels: { ...effectiveDaoLevels },
    authorityLevels: { ...authLevels },
    steleResonanceBonusPct,
    trueSelfStability,
    dataflowTrace: {
      ...hostFlow.trace,
      postNormalization: { atk: finalAtk, def: finalDef, maxHp: finalMaxHp },
      daoBuild: {
        primaryDaoId: primaryId,
        secondaryDaoIds: secondaryIds,
        fusionId: effectiveBuild.fusionId,
        fusionSynergyPct: preview.fusionEffect?.synergyBonusPct ?? 0,
        daoLevelsCount,
        authorityLevelsSum: authLevelsSum,
        causalNodesUnlocked: causalUnlocked,
      },
    },
  };
  return { ...base, ...override };
}

export function simulateCh6Combat(
  panel: Ch6CombatPlayerPanel,
  targetId: string,
  opts?: { readonly projectionSnapshot?: Ch6ProjectionSnapshot | null }
): Ch6CombatSimulationResult {
  const boss: V13Ch6BossDef | undefined = (CH6_BOSS_MAP as Record<string, V13Ch6BossDef>)[targetId];
  const monster = CH6_MONSTER_MAP[targetId];
  if (!boss && !monster) {
    throw new Error(`Unknown Chapter 6 combat target: ${targetId}`);
  }

  const projSnap = opts?.projectionSnapshot ?? null;
  const targetName = boss ? boss.name : monster.name;
  const isBoss = Boolean(boss);
  const baseTargetHp = projSnap ? projSnap.effectiveHp : (boss ? boss.hp : monster.hp);
  const baseTargetAtk = projSnap ? projSnap.effectiveAtk : (boss ? boss.atk : monster.atk);
  const baseTargetDef = projSnap ? projSnap.effectiveDef : (boss ? boss.def : monster.def);
  const maxTargetHp = baseTargetHp;
  let targetHp = maxTargetHp;
  let playerHp = panel.maxHp;

  const rawInterval = Math.max(0.1, panel.attackIntervalSec);
  const effectiveInterval = Math.max(CH6_APS_MIN_INTERVAL_SEC, rawInterval);
  const overflowRatio = rawInterval < CH6_APS_MIN_INTERVAL_SEC ? (CH6_APS_MIN_INTERVAL_SEC / rawInterval - 1) : 0;
  const overflowDamageBonusPct = Number(Math.min(0.35, overflowRatio * 0.5).toFixed(4));

  const hasDao02Primary = panel.primaryDaoId === 'DAO-02';
  const hasDao02Secondary = panel.secondaryDaoIds.includes('DAO-02');
  const dao02Lv = panel.daoLevels['DAO-02'] ?? 0;
  const dao02Ratio = hasDao02Primary ? 1.0 : hasDao02Secondary ? 0.35 : 0;

  const hasDao03Primary = panel.primaryDaoId === 'DAO-03';
  const hasDao03Secondary = panel.secondaryDaoIds.includes('DAO-03');
  const dao03Ratio = hasDao03Primary ? 1.0 : hasDao03Secondary ? 0.35 : 0;
  const dao03Params = dao03Ratio > 0 ? getV13DaoEffectParameters('DAO-03', (panel.daoLevels['DAO-03'] ?? 1) as V13DaoLevel, hasDao03Primary ? 'primary' : 'secondary') : null;
  const dao03HealSuppressCap = dao03Ratio > 0 ? Number(dao03Params?.specialRuleParams.healSuppressionCapPct ?? 30) / 100 : 0;
  const dao03LowHpBonus = dao03Ratio > 0 ? Number(dao03Params?.specialRuleParams.lowHpDamageBonusPct ?? 25 * dao03Ratio) / 100 : 0;

  const phases = boss ? boss.phases : [];
  let phaseIdx = 0;
  const phasesTriggered: string[] = boss && phases.length > 0 ? [phases[0].phaseId] : [];
  const phaseCounterLog: Ch6CombatPhaseCounterRecord[] = [];
  const evalPhaseCounter = (ph: typeof phases[number]) => {
    const cid = ph.counterAuthorityId;
    const overrideAuth = panel.activeCounterAuthorityOverride;
    const selectedId = overrideAuth !== undefined ? overrideAuth : cid;
    const requiredFullLevel = cid === 'AUTH-06' ? 1 : 2;
    const rawLevel = selectedId === null ? 0 : (panel.authorityLevels[selectedId] ?? 0);
    let status: Ch6CombatPhaseCounterRecord['counterStatus'];
    let suppressionMult = 1.0;
    let damageDeltaPct = 0;
    let defOrHealDeltaPct = 0;
    let counterSuccessCount = 0;
    let authorityCost = 0;
    let suppressionDurationSec = 0;
    let dispelReason = '';
    if (selectedId === null) {
      status = 'UNCOUNTERED';
      suppressionMult = 1.0;
      damageDeltaPct = -16;
      defOrHealDeltaPct = -14;
      dispelReason = 'NO_AUTHORITY_INVOKED';
    } else if (selectedId !== cid) {
      status = 'WRONG_AUTHORITY';
      suppressionMult = 0.92;
      damageDeltaPct = -12;
      defOrHealDeltaPct = -10;
      authorityCost = 1;
      dispelReason = `WRONG_AUTHORITY_${selectedId}_EXPECTED_${cid}`;
    } else if (rawLevel <= 0) {
      status = 'UNCOUNTERED';
      suppressionMult = 1.0;
      damageDeltaPct = -16;
      defOrHealDeltaPct = -14;
      dispelReason = 'NO_AUTHORITY_INVOKED';
    } else if (rawLevel < requiredFullLevel) {
      status = 'LOW_LEVEL_COUNTER';
      suppressionMult = 0.55;
      damageDeltaPct = -4;
      defOrHealDeltaPct = -4;
      counterSuccessCount = 1;
      authorityCost = 1;
      suppressionDurationSec = 6;
      dispelReason = `PARTIAL_SUPPRESSION_A${rawLevel}_BELOW_A${requiredFullLevel}`;
    } else {
      status = 'CORRECT_COUNTER';
      suppressionMult = 0.2;
      damageDeltaPct = 10;
      defOrHealDeltaPct = 12;
      counterSuccessCount = 1;
      authorityCost = 1;
      suppressionDurationSec = 12;
      dispelReason = `COUNTERED_BY_${cid}_A${rawLevel}`;
    }
    return {
      cid,
      selectedId,
      rawLevel,
      status,
      active: status === 'CORRECT_COUNTER' || status === 'LOW_LEVEL_COUNTER',
      suppressionMult,
      damageDeltaPct,
      defOrHealDeltaPct,
      counterSuccessCount,
      authorityCost,
      suppressionDurationSec,
      dispelReason,
    };
  };
  const recordPhaseCounter = (ph: typeof phases[number]) => {
    const ev = evalPhaseCounter(ph);
    phaseCounterLog.push({
      phaseId: ph.phaseId,
      phaseName: ph.name,
      counterAuthorityId: ev.cid,
      counterActive: ev.active,
      counterStatus: ev.status,
      selectedAuthorityId: ev.selectedId,
      authorityLevel: ev.rawLevel,
      suppressionMult: ev.suppressionMult,
      damageDeltaPct: ev.damageDeltaPct,
      defOrHealDeltaPct: ev.defOrHealDeltaPct,
      counterSuccessCount: ev.counterSuccessCount,
      authorityCost: ev.authorityCost,
      suppressionDurationSec: ev.suppressionDurationSec,
      dispelReason: ev.dispelReason,
      mitigationApplied:
        ev.status === 'CORRECT_COUNTER'
          ? ph.counterDescription
          : ev.status === 'LOW_LEVEL_COUNTER'
            ? `低阶权能部分反制（${ph.counterDescription}）`
            : ev.status === 'WRONG_AUTHORITY'
              ? `错配权能 ${ev.selectedId} 未能瓦解阶段压制（需 ${ev.cid}）`
              : '未启用对应权能，承受全额阶段压制',
    });
  };
  if (boss && phases.length > 0) recordPhaseCounter(phases[0]);

  let truncatedPhaseTransitions = 0;
  let dao02TotalHealed = 0;
  let dao03LowHpBonusTriggers = 0;
  let dao03HealSuppressedTotal = 0;
  let totalDamageDealt = 0;
  let ticks = 0;
  let elapsedSec = 0;
  let enemySwingTimer = 0;
  const enemyInterval = boss ? boss.attackIntervalSec : monster.attackIntervalSec;
  let defeatReason: Ch6CombatSimulationResult['defeatReason'] = 'NONE';

  while (ticks < CH6_MAX_COMBAT_TICKS && targetHp > 0 && playerHp > 0) {
    ticks += 1;
    elapsedSec += effectiveInterval;
    enemySwingTimer += effectiveInterval;

    const activePhase = boss ? phases[phaseIdx] : null;
    const activeCounterEval = activePhase ? evalPhaseCounter(activePhase) : null;
    const isSuppressed = Boolean(activePhase?.transientDaoSuppression);
    const critStride = Math.max(2, Math.round(1 / Math.max(0.1, panel.critRate)));
    const isCrit = ticks % critStride === 0;

    const enemyDef = baseTargetDef * (activePhase?.defMult ?? 1.0);
    const dmgTakenMult = activePhase?.damageTakenMult ?? 1.0;
    const phaseCounterDmgFactor = activeCounterEval ? 1 + activeCounterEval.damageDeltaPct / 100 : 1.0;
    const shieldPenalty =
      activePhase?.trueSelfSplitShieldRatio
        ? activeCounterEval?.status === 'CORRECT_COUNTER'
          ? 1 - activePhase.trueSelfSplitShieldRatio * 0.25
          : activeCounterEval?.status === 'LOW_LEVEL_COUNTER'
            ? 1 - activePhase.trueSelfSplitShieldRatio * 0.55
            : 1 - activePhase.trueSelfSplitShieldRatio
        : 1.0;
    const fusionFactor = 1 + (panel.fusionSynergyPct / 100) * (isSuppressed ? 0.72 : 1.0);

    let dmg = Math.max(panel.atk * 0.28, panel.atk - enemyDef * 0.50);
    dmg *= (1 + overflowDamageBonusPct) * fusionFactor * shieldPenalty * dmgTakenMult * phaseCounterDmgFactor;
    if (isCrit) dmg *= panel.critMult;
    if (dao03Ratio > 0 && targetHp / maxTargetHp <= 0.25) {
      dmg *= 1 + dao03LowHpBonus;
      dao03LowHpBonusTriggers += 1;
    }

    let nextHp = targetHp - dmg;
    if (boss && phaseIdx + 1 < phases.length) {
      const nextPhase = phases[phaseIdx + 1];
      const thresholdHp = maxTargetHp * nextPhase.triggerHpRatio;
      if (nextHp <= thresholdHp) {
        nextHp = thresholdHp;
        phaseIdx += 1;
        phasesTriggered.push(nextPhase.phaseId);
        recordPhaseCounter(nextPhase);
        truncatedPhaseTransitions += 1;
      }
    }
    const dealt = Math.max(0, targetHp - Math.max(0, nextHp));
    totalDamageDealt += dealt;
    targetHp = Math.max(0, nextHp);

    // Mirror reflection self-damage (mitigated by counter)
    if (boss && targetHp > 0 && activePhase?.mirrorReflectionRatio && ticks % 10 === 0) {
      const reflMult = activeCounterEval?.status === 'CORRECT_COUNTER' ? 0.25 : activeCounterEval?.status === 'LOW_LEVEL_COUNTER' ? 0.55 : 1.0;
      const refl = dealt * activePhase.mirrorReflectionRatio * reflMult * (1 - panel.dmgReductionPct);
      playerHp = Math.max(0, playerHp - refl);
    }

    // Boss heal pulse
    if (boss && targetHp > 0 && activePhase?.healPulseRatio && ticks % 14 === 0) {
      const rawHeal = maxTargetHp * activePhase.healPulseRatio;
      const counterSuppress = activeCounterEval?.status === 'CORRECT_COUNTER' ? 0.16 : 0;
      const effectiveSuppress = Math.min(0.45, dao03HealSuppressCap + counterSuppress);
      const suppressed = rawHeal * effectiveSuppress;
      dao03HealSuppressedTotal += suppressed;
      targetHp = Math.min(maxTargetHp, targetHp + (rawHeal - suppressed));
    }

    // Enemy swing
    if (targetHp > 0 && enemySwingTimer >= enemyInterval) {
      enemySwingTimer -= enemyInterval;
      const enemyAtk = baseTargetAtk * (activePhase?.atkMult ?? 1.0);
      const incoming = Math.max(enemyAtk * 0.16, enemyAtk - panel.def * 0.45) * (1 - panel.dmgReductionPct);
      playerHp = Math.max(0, playerHp - incoming);
    }

    if (playerHp > 0 && targetHp > 0) {
      const baseRegen = panel.maxHp * panel.regenPctPerTick;
      const dao02Heal = dao02Ratio > 0 ? panel.maxHp * (0.004 + dao02Lv * 0.0012) * dao02Ratio : 0;
      const before = playerHp;
      playerHp = Math.min(panel.maxHp, playerHp + baseRegen + dao02Heal);
      if (dao02Heal > 0) {
        dao02TotalHealed += Math.max(0, Math.min(dao02Heal, playerHp - before));
      }
    }
  }

  if (targetHp > 0) {
    defeatReason = playerHp <= 0 ? 'PLAYER_HP_ZERO' : 'TICK_CAP';
  }

  const durationSec = Number(elapsedSec.toFixed(2));
  const averageDps = durationSec > 0 ? Number((totalDamageDealt / durationSec).toFixed(2)) : 0;

  return {
    targetId,
    targetName,
    isBoss,
    victory: targetHp <= 0 && playerHp > 0,
    defeatReason,
    ticks,
    durationSec,
    playerRemainingHp: Number(playerHp.toFixed(2)),
    targetRemainingHp: Number(targetHp.toFixed(2)),
    effectiveAttackIntervalSec: effectiveInterval,
    overflowDamageBonusPct,
    phasesTriggered,
    truncatedPhaseTransitions,
    phaseCounterLog,
    dao02TotalHealed: Number(dao02TotalHealed.toFixed(2)),
    dao03LowHpBonusTriggers,
    dao03HealSuppressedTotal: Number(dao03HealSuppressedTotal.toFixed(2)),
    averageDps,
    buildSignature: `${panel.primaryDaoId ?? 'NONE'}|${panel.secondaryDaoIds.join(',')}|${panel.fusionId ?? 'NO_FUSION'}`,
    projectionSnapshot: projSnap,
    maxReflectionChainDepth: 1,
  };
}

export function fightCh6Target(
  hostState: GameState | null | undefined,
  state: Volume13State,
  req: {
    targetId: string;
    txId: string;
    timestamp: number;
    panelOverride?: Partial<Ch6CombatPlayerPanel>;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch6ActionResult & { readonly combat?: Ch6CombatSimulationResult } {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const boss = (CH6_BOSS_MAP as Record<string, V13Ch6BossDef>)[req.targetId];
  const monster = CH6_MONSTER_MAP[req.targetId];
  if (!boss && !monster) {
    return { ok: false, errorCode: 'ERR_CH6_UNKNOWN_TARGET', errorDetail: `Unknown combat target ${req.targetId}`, state };
  }
  const ch6 = ensureCh6ContentState(state);
  if (monster && !ch6.unlockedMapIds.includes(monster.mapId)) {
    return { ok: false, errorCode: 'ERR_CH6_MONSTER_MAP_LOCKED', errorDetail: `Enter ${monster.mapId} first`, state };
  }
  if (boss) {
    if (!hasStageAtLeast(state.realmStage, boss.requiredStage)) {
      return { ok: false, errorCode: 'ERR_CH6_BOSS_STAGE', errorDetail: `${boss.bossId} requires ${boss.requiredStage}`, state };
    }
    if (!hasPermAtLeast(state.authorityTier, boss.requiredPermission)) {
      return { ok: false, errorCode: 'ERR_CH6_BOSS_PERM', errorDetail: `${boss.bossId} requires ${boss.requiredPermission}`, state };
    }
    if (!ch6.completedNodeIds.includes(boss.requiredGateNodeId)) {
      return { ok: false, errorCode: 'ERR_CH6_BOSS_GATE_NODE', errorDetail: `${boss.bossId} requires ${boss.requiredGateNodeId}`, state };
    }
  }

  const panel = deriveCh6CombatPanelFromHost(hostState, state, req.panelOverride);
  const projectionSnapshot: Ch6ProjectionSnapshot | null =
    req.targetId === 'RB17'
      ? buildCh6HistoricalProjectionSnapshot(hostState, state, {
          attemptInstanceId: `hist_${req.txId}`,
          timestamp: req.timestamp,
        })
      : req.targetId === 'RB18'
        ? buildCh6FutureProjectionSnapshot(state, {
            attemptInstanceId: `fut_${req.txId}`,
            timestamp: req.timestamp,
          })
        : null;
  const sim = simulateCh6Combat(panel, req.targetId, { projectionSnapshot });
  if (!sim.victory) {
    return {
      ok: false,
      errorCode: 'ERR_CH6_COMBAT_DEFEAT',
      errorDetail: `Defeated by ${sim.targetName} (${sim.defeatReason}) at ${sim.durationSec}s`,
      state,
      combat: sim,
    };
  }

  const isFirstBossClear = Boolean(boss && (ch6.defeatedBossCounts[boss.bossId] ?? 0) === 0);
  const rewards = boss
    ? isFirstBossClear
      ? {
          dao_origin: boss.firstClearDaoOrigin,
          primal_source: boss.firstClearPrimalSource,
          time_crystal: boss.firstClearTimeCrystal,
          true_self_mark: boss.firstClearTrueSelfMark,
        }
      : {
          dao_origin: Math.floor(boss.firstClearDaoOrigin * 0.25),
          time_crystal: 2,
        }
    : monster
      ? {
          dao_origin: monster.rewardDaoOrigin,
          primal_source: monster.rewardPrimalSource,
          time_crystal: monster.rewardTimeCrystal,
          true_self_mark: monster.rewardTrueSelfMark,
        }
      : undefined;

  const seal = mintV13DomainAuthSeal('ch6Engine', `CH6_COMBAT:${req.targetId}`, false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH6_COMBAT:${req.targetId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards,
      permanentClaim: isFirstBossClear ? { category: 'bossFirstClear', claimId: `CH6_BOSS_FIRST:${boss!.bossId}` } : undefined,
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        if (boss) {
          draft.ch6Content.defeatedBossCounts[boss.bossId] = (draft.ch6Content.defeatedBossCounts[boss.bossId] ?? 0) + 1;
          if (isFirstBossClear) {
            if (!draft.worldExploration.clearedOfficialMaps.includes(boss.mapId)) {
              draft.worldExploration.clearedOfficialMaps.push(boss.mapId);
            }
            draft.daoExp = addBigIntDecimal(draft.daoExp, boss.firstClearDaoExp);
          }
          draft.ch6Content.recentLogs = appendLog(
            draft.ch6Content.recentLogs,
            `击败首领 ${boss.bossId}「${boss.name}」（耗时 ${sim.durationSec}s，阶段 ${sim.phasesTriggered.join('→')}）`
          );
        } else if (monster) {
          draft.ch6Content.defeatedMonsterCounts[monster.monsterId] = (draft.ch6Content.defeatedMonsterCounts[monster.monsterId] ?? 0) + 1;
          draft.daoExp = addBigIntDecimal(draft.daoExp, monster.rewardDaoExp);
        }
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    combat: sim,
    summary: tx.ok ? `战胜 ${sim.targetName}（${sim.durationSec}s）` : undefined,
  };
}

/**
 * WP-05: Execute True Self Trial (TS-01..TS-06) using existing trueSelfService.ts (zero duplicate IDs).
 * - Basic difficulty ('问道', req T06) is legally open in Chapter 6 once its trial gate node is unlocked.
 * - Deep difficulties ('证道' req T10, '超脱' req T12) remain legally blocked in Chapter 6.
 */
export function runCh6TrueSelfTrial(
  hostState: GameState | null | undefined,
  state: Volume13State,
  req: {
    trialId: V13TrueSelfTrialDef['trialId'];
    difficulty: V13TrueSelfDifficulty;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch6ActionResult & { readonly trialResult?: V13TrueSelfChallengeResult } {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch6 = ensureCh6ContentState(state);
  if (!ch6.unlockedTrueSelfTrialIds.includes(req.trialId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH6_TRIAL_GATE_LOCKED',
      errorDetail: `True Self trial ${req.trialId} gate node not yet unlocked in Chapter 6`,
      state,
    };
  }
  const panel = deriveCh6CombatPanelFromHost(hostState, state);
  const g4 = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((b) => b.tier === 'G4') ?? V13_FROZEN_SEVEN_TIER_BENCHMARKS[0];
  const cohortDpsScale = Math.max(0.75, Math.min(3.5, panel.atk / 14_000));
  const cohortHpScale = Math.max(0.75, Math.min(3.5, panel.maxHp / 140_000));
  const cohortDefScale = Math.max(0.75, Math.min(3.5, panel.def / 5_500));
  const profile: V13CombatPlayerProfile = {
    realmStage: state.realmStage,
    baseLegacyDps: g4.rawDps * 2.2 * cohortDpsScale,
    maxHp: g4.sheetHp * 2.0 * cohortHpScale,
    def: g4.sheetDef * 1.8 * cohortDefScale,
    primaryDaoId: panel.primaryDaoId ?? 'DAO-01',
    secondaryDaoIds: [
      panel.secondaryDaoIds[0] ?? 'DAO-02',
      panel.secondaryDaoIds[1] ?? 'DAO-03',
    ] as const,
    daoLevels: { ...panel.daoLevels } as Readonly<Record<string, V13DaoLevel>>,
    equippedFusionIds: panel.fusionId ? [panel.fusionId] : [],
    fusionResearchTiers: { ...(state.daosAndFusions.basicFusionLevels ?? {}) },
    authorityLevels: { ...panel.authorityLevels } as Readonly<Record<string, V13AuthorityLevel>>,
    autoAuthorityStrategyId: 'SMART_BALANCED',
    activeDomainId: null,
  };
  const res = runTrueSelfTrialChallenge(state, req.trialId, req.difficulty, profile, {
    txId: req.txId,
    timestamp: req.timestamp,
    contentOpenStatus: 'OPEN',
  });
  if (!res.ok) {
    return {
      ok: false,
      errorCode: res.errorCode ?? 'ERR_CH6_TRUE_SELF_FAILED',
      errorDetail: `True Self trial ${req.trialId}/${req.difficulty} rejected: ${res.errorCode}`,
      state: res.state,
      trialResult: res,
    };
  }
  const seal = mintV13DomainAuthSeal('ch6Engine', `CH6_TS_MARK:${req.trialId}`, false);
  const markTx = executeV13Transaction(
    res.state,
    {
      txId: `${req.txId}_ch6_ts`,
      actionType: `CH6_TS_MARK:${req.trialId}`,
      timestamp: req.timestamp + 1,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        if (!draft.ch6Content.clearedTrueSelfTrialIds.includes(req.trialId)) {
          draft.ch6Content.clearedTrueSelfTrialIds.push(req.trialId);
        }
        draft.ch6Content.recentLogs = appendLog(
          draft.ch6Content.recentLogs,
          `通关真我试炼 ${req.trialId}（${req.difficulty}，D14凭证 ${res.d14CompletionId ?? 'repeat'}）`
        );
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: markTx.ok,
    errorCode: markTx.errorCode,
    errorDetail: markTx.errorDetail,
    state: markTx.state,
    trialResult: res,
    summary: markTx.ok ? `已通关真我试炼 ${req.trialId}（${req.difficulty}）` : undefined,
  };
}

/**
 * WP-06: Unlock & upgrade Legacy Steles (ST-01..ST-13) via existing steleService.ts.
 * Supports trusted history, verifiable achievement, and formal fallback trial (CH6_N19) for old saves.
 */
export function upgradeCh6LegacyStele(
  state: Volume13State,
  req: {
    steleId: string;
    evidenceInput?: V13HistoricalEvidenceInput;
    txId: string;
    timestamp: number;
    hostState?: GameState;
  }
): Ch6ActionResult & { readonly steleResult?: V13SteleUpgradeResult } {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch6 = ensureCh6ContentState(state);
  const mergedEvidence: V13HistoricalEvidenceInput = {
    trustedCompletedVolumes: req.evidenceInput?.trustedCompletedVolumes,
    verifiableAchievementIds: req.evidenceInput?.verifiableAchievementIds,
    fallbackTrialCompletedVolumes: [
      ...(req.evidenceInput?.fallbackTrialCompletedVolumes ?? []),
      ...ch6.steleFallbackVerifiedVolumes,
    ],
  };
  const res = upgradeLegacyStele(state, req.steleId, mergedEvidence, {
    txId: req.txId,
    timestamp: req.timestamp,
    hostState: req.hostState,
  });
  return {
    ok: res.ok,
    errorCode: res.errorCode ?? null,
    errorDetail: res.ok ? null : `Legacy stele ${req.steleId} upgrade rejected: ${res.errorCode}`,
    state: res.state,
    steleResult: res,
    summary: res.ok ? `遗碑 ${req.steleId} 进阶至 L${res.newLevel}` : undefined,
  };
}

export function claimCh6DfS07(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch6 = ensureCh6ContentState(state);
  if (!ch6.completedNodeIds.includes('CH6_N06') || (ch6.defeatedBossCounts.RB16 ?? 0) < 1) {
    return { ok: false, errorCode: 'ERR_CH6_DF_S07_PREREQ', errorDetail: 'DF_S07 requires CH6_N06 and RB16 clear', state };
  }
  if (ch6.dfS07Claimed) {
    return { ok: false, errorCode: 'ERR_CH6_DF_S07_ALREADY_CLAIMED', errorDetail: 'DF_S07 already claimed', state };
  }

  let cur = state;
  const compSeal = mintV13CompletionIssuerSeal('ch6Engine');
  const cRes = recordV13EventCompletion(cur, {
    eventId: 'DF_S07',
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-21',
    completionId: `COMP_DF_S07_${req.txId}`,
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    issuerSeal: compSeal,
    txId: `${req.txId}_comp_dfs07`,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!cRes.ok) return { ok: false, errorCode: cRes.errorCode, errorDetail: cRes.errorDetail, state: cur };
  cur = cRes.state;

  const dfRes = grantV13DaoFruit(cur, {
    sourceId: 'DF_S07',
    amount: 22,
    completionVoucher: 'VOUCHER:DF_S07:XIII-21',
    completionId: `COMP_DF_S07_${req.txId}`,
    txId: `${req.txId}_grant_dfs07`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!dfRes.ok) return { ok: false, errorCode: dfRes.errorCode, errorDetail: dfRes.errorDetail, state: cur };
  cur = dfRes.state;

  const seal = mintV13DomainAuthSeal('ch6Engine', 'CH6_MARK_DFS07', false);
  const mTx = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}_mark_dfs07`,
      actionType: 'CH6_MARK_DFS07',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.dfS07Claimed = true;
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, `已领取 DF_S07（+22 道果，累计 ${draft.daoFruit}）`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, summary: mTx.ok ? `已领取 DF_S07（+22，当前道果 ${mTx.state.daoFruit}）` : undefined };
}

export function performCh6T07Breakthrough(
  hostState: GameState,
  req: {
    txId: string;
    timestamp: number;
    hostPersistenceAdapter?: V13HostPersistenceAdapter;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch6ActionResult {
  const v13 = hostState.volume13;
  if (!v13) return { ok: false, errorCode: 'ERR_CH6_NO_V13', errorDetail: 'Missing volume13 state', state: v13! };
  const entry = checkCh6EntryGate(v13);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state: v13 };
  const ch6 = ensureCh6ContentState(v13);
  if (!ch6.completedNodeIds.includes('CH6_N06') || (ch6.defeatedBossCounts.RB16 ?? 0) < 1 || !ch6.dfS07Claimed) {
    return {
      ok: false,
      errorCode: 'ERR_CH6_T07_PREREQ',
      errorDetail: 'T07 requires CH6_N06, RB16 clear, and DF_S07 (+22 -> 176)',
      state: v13,
    };
  }

  let cur = v13;
  if (!cur.permanentClaims.questOneTime.includes('TRIAL:XIII-21_EXTINCTION')) {
    const vSeal = mintV13DomainAuthSeal('ch6Engine', 'CH6_ISSUE_T07_TRIAL_VOUCHER', false);
    const vTx = executeV13Transaction(
      cur,
      {
        txId: `${req.txId}_voucher_t07`,
        actionType: 'CH6_ISSUE_T07_TRIAL_VOUCHER',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-21_EXTINCTION' },
      },
      req.persistenceAdapter,
      vSeal
    );
    if (!vTx.ok) return { ok: false, errorCode: vTx.errorCode, errorDetail: vTx.errorDetail, state: cur };
    cur = vTx.state;
  }

  const hostWithVoucher: GameState = { ...hostState, volume13: cur };
  const bt = executeV13Breakthrough(hostWithVoucher, {
    targetStage: 'T07',
    txId: `${req.txId}_bt_t07`,
    timestamp: req.timestamp + 1,
    hostPersistenceAdapter: req.hostPersistenceAdapter,
  });
  if (!bt.ok || !bt.volume13State) {
    return { ok: false, errorCode: bt.errorCode ?? 'ERR_CH6_T07_FAILED', errorDetail: bt.errorDetail ?? 'T07 failed', state: bt.volume13State ?? cur };
  }

  const seal = mintV13DomainAuthSeal('ch6Engine', 'CH6_MARK_T07', false);
  const mTx = executeV13Transaction(
    bt.volume13State,
    {
      txId: `${req.txId}_mark_t07`,
      actionType: 'CH6_MARK_T07',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.t07Completed = true;
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, '成功突破至 T07 超脱六重·不朽');
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (mTx.ok) {
    hostState.copper = hostWithVoucher.copper;
    hostState.volume13 = mTx.state;
  }
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, summary: mTx.ok ? '已合法突破至 T07 超脱六重·不朽' : undefined };
}

export function unlockCh6Q9Permission(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch6 = ensureCh6ContentState(state);
  if ((ch6.defeatedBossCounts.CB06 ?? 0) < 1 || !ch6.completedNodeIds.includes('CH6_N60')) {
    return { ok: false, errorCode: 'ERR_CH6_Q9_PREREQ', errorDetail: 'Q9 requires CB06 clear and CH6_N60 completion', state };
  }
  let cur = state;
  if (!hasPermAtLeast(cur.authorityTier, 'Q9')) {
    const compSeal = mintV13CompletionIssuerSeal('ch6Engine');
    const cRes = recordV13EventCompletion(cur, {
      eventId: 'EVT_V13_Q9_XIII24_TRUE_SELF_CONVERGE',
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'CH6_N60',
      completionId: `COMP_Q9_${req.txId}`,
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      issuerSeal: compSeal,
      txId: `${req.txId}_comp_q9`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!cRes.ok) return { ok: false, errorCode: cRes.errorCode, errorDetail: cRes.errorDetail, state: cur };
    cur = cRes.state;

    const pRes = grantV13Permission(cur, {
      targetPermission: 'Q9',
      sourceEventId: 'EVT_V13_Q9_XIII24_TRUE_SELF_CONVERGE',
      completionVoucher: 'VOUCHER:Q9:XIII24_TRUE_SELF_CONVERGE',
      completionId: `COMP_Q9_${req.txId}`,
      txId: `${req.txId}_grant_q9`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!pRes.ok) return { ok: false, errorCode: pRes.errorCode, errorDetail: pRes.errorDetail, state: cur };
    cur = pRes.state;
  }

  // Authoritative D44: AUTH-07 A2 requires XIII-24 + Q9, so grant it cleanly once Q9 is unlocked on XIII-24
  const a7Qual = grantV13AuthorityQualificationTier(cur, {
    authorityId: 'AUTH-07',
    tier: 2,
    sourceEventId: 'EVT_CH6_QUAL_XIII24_AUTH07_A2',
    txId: `${req.txId}_qual_auth07_a2`,
    timestamp: req.timestamp + 2,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (a7Qual.ok) cur = a7Qual.state;

  const seal = mintV13DomainAuthSeal('ch6Engine', 'CH6_MARK_Q9', false);
  const mTx = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}_mark_q9`,
      actionType: 'CH6_MARK_Q9',
      timestamp: req.timestamp + 3,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.q9Unlocked = true;
        draft.ch6Content.auth07A2Qualified = true;
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, '已解锁 Q9 唯一真我权限与 AUTH-07 归真 A2 资格');
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, summary: mTx.ok ? '已解锁 Q9 唯一真我权限' : undefined };
}

export function completeCh6P06Proof(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch6 = ensureCh6ContentState(state);
  if ((ch6.defeatedBossCounts.CB06 ?? 0) < 1 || !ch6.completedNodeIds.includes('CH6_N61')) {
    return { ok: false, errorCode: 'ERR_CH6_P06_PREREQ', errorDetail: 'P06 requires CB06 clear and CH6_N61', state };
  }
  let cur = state;
  if ((cur.authoritiesAndProofs.proofStates.P06 ?? 'S0') === 'S0') {
    const s1Seal = mintV13CompletionIssuerSeal('ch6Engine');
    const c1 = recordV13EventCompletion(cur, {
      eventId: 'EVT_PROOF_P06_S1',
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'CH6_N61',
      completionId: `COMP_P06_S1_${req.txId}`,
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      issuerSeal: s1Seal,
      txId: `${req.txId}_comp_s1`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!c1.ok) return { ok: false, errorCode: c1.errorCode, errorDetail: c1.errorDetail, state: cur };
    cur = c1.state;

    const a1 = advanceV13ProofState(cur, {
      proofId: 'P06',
      targetState: 'S1',
      sourceEventId: 'EVT_PROOF_P06_S1',
      completionVoucher: 'VOUCHER:PROOF:P06:S1:XIII-24',
      completionId: `COMP_P06_S1_${req.txId}`,
      txId: `${req.txId}_p06_s1`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!a1.ok) return { ok: false, errorCode: a1.errorCode, errorDetail: a1.errorDetail, state: cur };
    cur = a1.state;
  }

  if ((cur.authoritiesAndProofs.proofStates.P06 ?? 'S0') === 'S1') {
    const s2Seal = mintV13CompletionIssuerSeal('ch6Engine');
    const c2 = recordV13EventCompletion(cur, {
      eventId: 'EVT_PROOF_P06_S2',
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'CH6_N61',
      completionId: `COMP_P06_S2_${req.txId}`,
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      issuerSeal: s2Seal,
      txId: `${req.txId}_comp_s2`,
      timestamp: req.timestamp + 2,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!c2.ok) return { ok: false, errorCode: c2.errorCode, errorDetail: c2.errorDetail, state: cur };
    cur = c2.state;

    const a2 = advanceV13ProofState(cur, {
      proofId: 'P06',
      targetState: 'S2',
      sourceEventId: 'EVT_PROOF_P06_S2',
      completionVoucher: 'VOUCHER:PROOF:P06:S2:XIII-24',
      completionId: `COMP_P06_S2_${req.txId}`,
      txId: `${req.txId}_p06_s2`,
      timestamp: req.timestamp + 3,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!a2.ok) return { ok: false, errorCode: a2.errorCode, errorDetail: a2.errorDetail, state: cur };
    cur = a2.state;
  }

  const seal = mintV13DomainAuthSeal('ch6Engine', 'CH6_MARK_P06', false);
  const mTx = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}_mark_p06`,
      actionType: 'CH6_MARK_P06',
      timestamp: req.timestamp + 4,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.p06Completed = true;
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, '已铸就 P06 真我之证（S2）');
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, summary: mTx.ok ? '已取得 P06 真我之证（S2）' : undefined };
}

export function claimCh6DfS08(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch6 = ensureCh6ContentState(state);
  const completedSubKeys = CH6_EXPLORATION_NODES
    .filter((n) => n.grantsDfS08SubKey && ch6.completedNodeIds.includes(n.nodeId))
    .map((n) => n.grantsDfS08SubKey!);
  const missing = CH6_DF_S08_SUB_KEYS.filter((k) => !completedSubKeys.includes(k));
  if (missing.length > 0 || (ch6.defeatedBossCounts.CB06 ?? 0) < 1 || !hasPermAtLeast(state.authorityTier, 'Q9')) {
    return { ok: false, errorCode: 'ERR_CH6_DF_S08_PREREQ', errorDetail: `DF_S08 requires all 3 sub-vouchers (${missing.join(', ')}), CB06, and Q9`, state };
  }
  if (ch6.dfS08Claimed) {
    return { ok: false, errorCode: 'ERR_CH6_DF_S08_ALREADY_CLAIMED', errorDetail: 'DF_S08 already claimed', state };
  }

  let cur = state;
  const compSeal = mintV13CompletionIssuerSeal('ch6Engine');
  const cRes = recordV13EventCompletion(cur, {
    eventId: 'DF_S08',
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-22~24',
    completionId: `COMP_DF_S08_${req.txId}`,
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    issuerSeal: compSeal,
    txId: `${req.txId}_comp_dfs08`,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!cRes.ok) return { ok: false, errorCode: cRes.errorCode, errorDetail: cRes.errorDetail, state: cur };
  cur = cRes.state;

  const dfRes = grantV13DaoFruit(cur, {
    sourceId: 'DF_S08',
    amount: 28,
    completionVoucher: 'VOUCHER:DF_S08:XIII-22~24',
    completionId: `COMP_DF_S08_${req.txId}`,
    txId: `${req.txId}_grant_dfs08`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!dfRes.ok) return { ok: false, errorCode: dfRes.errorCode, errorDetail: dfRes.errorDetail, state: cur };
  cur = dfRes.state;

  const seal = mintV13DomainAuthSeal('ch6Engine', 'CH6_MARK_DFS08', false);
  const mTx = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}_mark_dfs08`,
      actionType: 'CH6_MARK_DFS08',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.dfS08Claimed = true;
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, `已领取 DF_S08（+28 道果，累计 ${draft.daoFruit}）`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, summary: mTx.ok ? `已领取 DF_S08（+28，当前道果 ${mTx.state.daoFruit}）` : undefined };
}

export function performCh6T08Breakthrough(
  hostState: GameState,
  req: {
    txId: string;
    timestamp: number;
    hostPersistenceAdapter?: V13HostPersistenceAdapter;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch6ActionResult {
  const v13 = hostState.volume13;
  if (!v13) return { ok: false, errorCode: 'ERR_CH6_NO_V13', errorDetail: 'Missing volume13 state', state: v13! };
  const ch6 = ensureCh6ContentState(v13);
  if ((ch6.defeatedBossCounts.CB06 ?? 0) < 1 || !ch6.p06Completed || !ch6.dfS08Claimed || !ch6.completedNodeIds.includes('CH6_N63')) {
    return {
      ok: false,
      errorCode: 'ERR_CH6_T08_PREREQ',
      errorDetail: 'T08 requires CB06, P06 S2, DF_S08 (+28 -> 204), and CH6_N63',
      state: v13,
    };
  }

  let cur = v13;
  if (!cur.permanentClaims.questOneTime.includes('TRIAL:XIII-24_TRUE_SELF')) {
    const vSeal = mintV13DomainAuthSeal('ch6Engine', 'CH6_ISSUE_T08_TRIAL_VOUCHER', false);
    const vTx = executeV13Transaction(
      cur,
      {
        txId: `${req.txId}_voucher_t08`,
        actionType: 'CH6_ISSUE_T08_TRIAL_VOUCHER',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-24_TRUE_SELF' },
      },
      req.persistenceAdapter,
      vSeal
    );
    if (!vTx.ok) return { ok: false, errorCode: vTx.errorCode, errorDetail: vTx.errorDetail, state: cur };
    cur = vTx.state;
  }

  const hostWithVoucher: GameState = { ...hostState, volume13: cur };
  const bt = executeV13Breakthrough(hostWithVoucher, {
    targetStage: 'T08',
    txId: `${req.txId}_bt_t08`,
    timestamp: req.timestamp + 1,
    hostPersistenceAdapter: req.hostPersistenceAdapter,
  });
  if (!bt.ok || !bt.volume13State) {
    return { ok: false, errorCode: bt.errorCode ?? 'ERR_CH6_T08_FAILED', errorDetail: bt.errorDetail ?? 'T08 failed', state: bt.volume13State ?? cur };
  }

  const seal = mintV13DomainAuthSeal('ch6Engine', 'CH6_MARK_T08', false);
  const mTx = executeV13Transaction(
    bt.volume13State,
    {
      txId: `${req.txId}_mark_t08`,
      actionType: 'CH6_MARK_T08',
      timestamp: req.timestamp + 2,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.t08Completed = true;
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, '成功突破至 T08 超脱七重·唯一');
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (mTx.ok) {
    hostState.copper = hostWithVoucher.copper;
    hostState.volume13 = mTx.state;
  }
  return { ok: mTx.ok, errorCode: mTx.errorCode, errorDetail: mTx.errorDetail, state: mTx.state, summary: mTx.ok ? '已合法突破至 T08 超脱七重·唯一' : undefined };
}

export function closeCh6Chapter(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch6 = ensureCh6ContentState(state);
  if (ch6.chapterClosed) {
    return { ok: true, errorCode: null, errorDetail: null, state, summary: '第六篇「真我唯一」已完成正式收束' };
  }
  if (
    !hasStageAtLeast(state.realmStage, 'T08') ||
    !hasPermAtLeast(state.authorityTier, 'Q9') ||
    state.daoFruit < 204 ||
    (state.authoritiesAndProofs.proofStates.P06 ?? 'S0') !== 'S2' ||
    !ch6.completedNodeIds.includes('CH6_N64')
  ) {
    return {
      ok: false,
      errorCode: 'ERR_CH6_CLOSURE_PREREQ',
      errorDetail: 'Ch6 closure requires T08, Q9, >=204 DaoFruit, P06=S2, and CH6_N64',
      state,
    };
  }
  const seal = mintV13DomainAuthSeal('ch6Engine', 'CH6_FORMAL_CLOSURE', false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH6_FORMAL_CLOSURE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      permanentClaim: { category: 'questOneTime', claimId: 'CH6_FORMAL_CLOSURE' },
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.ch6Content.chapterClosed = true;
        draft.ch6Content.chapterClosedAt = req.timestamp;
        draft.ch6Content.recentLogs = appendLog(
          draft.ch6Content.recentLogs,
          '第六篇「真我唯一」正式收束（T08 / Q9 / 204 道果 / P01~P04&P06=S2；第七篇 XIII-25 保持锁定）'
        );
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: tx.ok ? '第六篇「真我唯一」正式收束完成' : undefined };
}

export function settleCh6Offline(
  state: Volume13State,
  req: { elapsedMs: number; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult & { readonly effectiveHours: number; readonly cappedMs: number; readonly daoExpGained: string; readonly daoOriginGained: number } {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) {
    return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state, effectiveHours: 0, cappedMs: 0, daoExpGained: '0', daoOriginGained: 0 };
  }
  const clampedMs = Math.max(0, Math.min(V13_MAIN_OFFLINE_CAP_MS, Math.floor(req.elapsedMs)));
  const effectiveHours = Number((clampedMs / 3_600_000).toFixed(4));
  const daoOriginGained = Math.floor(effectiveHours * 6);
  const daoExpGained = (BigInt(Math.floor(effectiveHours * 1000)) * 2400n).toString();

  const seal = mintV13DomainAuthSeal('ch6Engine', 'CH6_OFFLINE_SETTLE', false);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH6_OFFLINE_SETTLE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_EXP_SETTLE'],
      rewards: daoOriginGained > 0 ? { dao_origin: daoOriginGained } : undefined,
      applyStateMutation: (draft) => {
        if (!draft.ch6Content) draft.ch6Content = createDefaultCh6ContentState();
        draft.daoExp = addBigIntDecimal(draft.daoExp, daoExpGained);
        draft.ch6Content.lastOfflineSettledAt = req.timestamp;
        draft.ch6Content.recentLogs = appendLog(draft.ch6Content.recentLogs, `第六篇离线结算 ${effectiveHours}h（封顶24h）：+${daoOriginGained} 本源`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return {
    ok: tx.ok,
    errorCode: tx.errorCode,
    errorDetail: tx.errorDetail,
    state: tx.state,
    effectiveHours,
    cappedMs: clampedMs,
    daoExpGained,
    daoOriginGained,
    summary: tx.ok ? `离线结算完成（${effectiveHours}h，封顶24h）` : undefined,
  };
}

export function runCh6AutoExploreStep(
  state: Volume13State,
  req: { strategy: V13AutoExploreStrategyId; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch6ActionResult & { readonly executedNodeId?: string; readonly waitingOnlineNodeId?: string } {
  const entry = checkCh6EntryGate(state);
  if (!entry.ok) return { ok: false, errorCode: entry.errorCode, errorDetail: entry.errorDetail, state };
  const ch6 = ensureCh6ContentState(state);
  const nextNode = CH6_EXPLORATION_NODES.find(
    (n) =>
      ch6.unlockedMapIds.includes(n.mapId) &&
      !ch6.completedNodeIds.includes(n.nodeId) &&
      hasStageAtLeast(state.realmStage, n.requiredStage) &&
      hasPermAtLeast(state.authorityTier, n.requiredPermission) &&
      n.prerequisiteNodeIds.every((p) => ch6.completedNodeIds.includes(p))
  );
  if (!nextNode) {
    return { ok: true, errorCode: null, errorDetail: null, state, summary: '当前无更多可自动探索的第六篇节点' };
  }
  if (nextNode.onlineOnly) {
    return {
      ok: true,
      errorCode: null,
      errorDetail: null,
      state,
      waitingOnlineNodeId: nextNode.nodeId,
      summary: `挂起等待在线交互：${nextNode.nodeId}「${nextNode.name}」`,
    };
  }
  const ex = exploreCh6Node(state, { nodeId: nextNode.nodeId, txId: req.txId, timestamp: req.timestamp, persistenceAdapter: req.persistenceAdapter });
  return { ...ex, executedNodeId: ex.ok ? nextNode.nodeId : undefined };
}
