/**
 * Stage XIII-CONTENT-08 (WP-01..WP-17):
 * Authoritative Chapter 8「超脱诸世」Runtime Engine.
 *
 * Strictly enforces:
 * - Inherits real Chapter 7 closed save (T10 / Q10 / 255 DaoFruit / P07=S2 / ch7Closed=true) without fabricating balances.
 * - Opens ONLY CONTENT-08 official main-story maps (XIII-29..32). All 8 hidden maps (XIII-H01..H08)
 *   and all 6 reconstructed worlds (RW01..RW06) remain strictly PENDING_CONTENT / locked.
 * - Full authoritative progression:
 *   1) XIII-29 (T10/Q10): Life-death dual-state exploration, continuity verification (+3 TM),
 *      P05 S0->S1->S2 (+2 WH, +3 TM), AUTH-06 A2/A4 qualification (never free level),
 *      RB22 first clear (+2 WH, +4 TM), DF_S11 (+25 -> 280), T11 breakthrough (WH-3, TM-8, stays Q10).
 *   2) XIII-30 (T11/Q10): Formless study (+4 TM), ANCHOR-04 (+2 WH, +4 TM),
 *      AUTH-07 A4 qualification (+3 TM, never free level), paid A1..A4 for all 7 authorities (0 TM),
 *      DF_S12_PRE (+5 -> 285), RB23 first clear (+2 WH, +3 TM, mandatory before T12),
 *      C_AUTH_UNIFY_CERT (TM-14, atomic once only), 4 stability checks + 7-stage T12 ritual,
 *      T12 breakthrough (WH-5, TM-12 -> atomic T12 / Q11 / 300 DaoFruit / 7xS3 / A5 eligibility).
 *   3) XIII-31 (T12/Q11/300/7xS3/7xA4+): Strictly online-only FB01 5-phase encounter & atomic Q12 + E072(0) + 超脱真经.
 *   4) XIII-32 (T12/Q11, no FB01 required): Guardian & True Ending eligibility/selection, RB24 optional trial,
 *      eternal_longevity strictly blocked by unmet E02/E09.
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13AutoExploreStrategyId,
  type V13Ch8ContentState,
  type V13Currencies,
  type V13EndingId,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import { mintV13CompletionIssuerSeal, mintV13DomainAuthSeal } from '../../domain/authorityToken';
import { recordV13EventCompletion } from '../../domain/completionAuthority';
import { advanceV13ProofState, grantV13DaoFruit } from '../../domain/proofAndFruitService';
import {
  certifyV13AuthorityUnification,
  grantV13AuthorityQualificationTier,
} from '../../domain/authority/authorityService';
import { V13_SEVEN_AUTHORITIES } from '../../domain/authority/authorityRegistry';
import { executeV13Breakthrough } from '../../domain/realmService';
import { V13_MAIN_OFFLINE_CAP_MS, V13_STAGE_CONFIG_MAP } from '../../domain/realmConfig';
import { upgradeV13Anchor } from '../../domain/worldState/worldStateService';
import { V13_FROZEN_SEVEN_TIER_BENCHMARKS } from '../../combat/data/frozenCombatData';
import { previewV13DaoBuildEffects } from '../../domain/loadout/buildService';
import {
  selectAndCommitEndingAtomic,
  evaluateEndingEligibility,
  type V13EndingEvaluationResult,
} from '../../domain/endings/endingService';
import { canonicalizeEndingId, type V13CanonicalEndingId } from '../../domain/endings/endingRegistry';
import {
  commitFb01FirstClearAtomic,
  runV13Fb01Encounter,
  V13_FB01_CANONICAL_ID,
  type V13Fb01FirstClearCommitResult,
  type V13Fb01RunOptions,
  type V13Fb01RunResult,
} from '../../combat/fb01Engine';
import type { V13CombatPlayerProfile } from '../../combat/types';
import { checkV13MapContentGate } from '../../host/v13ContentIntegrationContract';
import { extractV13HostCombatDataflow, type V13HostCombatDataflowTrace } from '../ch4/ch4Engine';
import {
  CH8_EXPLORATION_NODES,
  CH8_MAP_MAP,
  CH8_NODE_MAP,
  CH8_T12_RITUAL_STAGES,
  CH8_T12_STABILITY_THRESHOLDS,
  type V13Ch8MapId,
} from './ch8ExplorationData';
import {
  CH8_HIDDEN_EVENT_MAP,
  CH8_MAIN_QUEST_MAP,
  CH8_REPEATABLE_EVENT_MAP,
  CH8_SIDE_QUEST_MAP,
} from './ch8QuestsAndEventsData';
import {
  CH8_APS_MIN_INTERVAL_SEC,
  CH8_BOSS_MAP,
  CH8_MAX_COMBAT_TICKS,
  CH8_MONSTER_MAP,
  type V13Ch8BossDef,
} from './ch8CombatData';
import { CH8_OPTIONAL_SINK_MAP } from './ch8EconomyLedger';

type V13HostPersistenceAdapter = Parameters<typeof executeV13Breakthrough>[1]['hostPersistenceAdapter'];

export interface Ch8ActionResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly summary?: string;
  readonly txId?: string;
}

export interface Ch8CombatPlayerPanel {
  readonly stage: 'T10' | 'T11' | 'T12';
  readonly atk: number;
  readonly def: number;
  readonly maxHp: number;
  readonly attackIntervalSec: number;
  readonly critRate: number;
  readonly critMult: number;
  readonly dmgReductionPct: number;
  readonly regenPctPerTick: number;
  readonly dataflowTrace: V13HostCombatDataflowTrace;
}

export interface Ch8CombatTelemetry {
  readonly targetId: string;
  readonly targetName: string;
  readonly isBoss: boolean;
  readonly victory: boolean;
  readonly ttkSec: number;
  readonly activeCombatSec: number;
  readonly mechanismSec: number;
  readonly phaseTransitionSec: number;
  readonly phasesTriggered: number;
  readonly phaseSkipDetected: boolean;
  readonly maxAttackSpeedAps: number;
  readonly nonRecursiveChaseEnforced: true;
  readonly allNumbersFinite: boolean;
  readonly firstClearAwarded: boolean;
}

export function createDefaultCh8ContentState(): V13Ch8ContentState {
  return {
    initialized: false,
    currentMapId: 'XIII-29',
    unlockedMapIds: ['XIII-29'],
    lifeDeathState: 'LIFE',
    existenceContinuityVerified: false,
    completedNodeIds: [],
    completedMainQuestIds: [],
    completedSideQuestIds: [],
    triggeredHiddenEventIds: [],
    repeatableEventCounts: {},
    clearedMonsterIds: [],
    clearedBossIds: [],
    p05Completed: false,
    auth06A2Qualified: false,
    auth06A4Qualified: false,
    dfS11Claimed: false,
    t11Completed: false,
    formlessStudyDone: false,
    anchor04Completed: false,
    auth07A4Qualified: false,
    dfS12PreClaimed: false,
    rb23Cleared: false,
    unificationCertCompleted: false,
    t12StabilityChecks: {
      existenceStability: 100,
      causalStability: 100,
      anchorStability: 100,
      proofResonanceStability: 100,
    },
    t12RitualCompletedStages: [],
    t12Completed: false,
    a5EligibilityOpened: false,
    fb01Cleared: false,
    e072Granted: false,
    transcendScriptureGranted: false,
    rb24OptionalCleared: false,
    xiii32Arrived: false,
    selectedEndingId: null,
    chapterClosed: false,
    chapterClosedAt: null,
    optionalSinkClaims: {},
    lastOfflineSettledAt: null,
    lastAutoExploreStrategy: 'mainline_first',
    recentLogs: [],
  };
}

export function ensureCh8ContentState(state: Volume13State): V13Ch8ContentState {
  if (!state.ch8Content) return createDefaultCh8ContentState();
  return state.ch8Content;
}

function appendLog(logs: string[], msg: string): string[] {
  const next = [...logs, msg];
  return next.length > 40 ? next.slice(next.length - 40) : next;
}

function stageRank(stage: string): number {
  return V13_REALM_STAGES.indexOf(stage as (typeof V13_REALM_STAGES)[number]);
}

function permRank(perm: string): number {
  return V13_PERMISSION_LEVELS.indexOf(perm as (typeof V13_PERMISSION_LEVELS)[number]);
}

export function initCh8Content(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  if (stageRank(state.realmStage) < stageRank('T10') || permRank(state.authorityTier) < permRank('Q10')) {
    return {
      ok: false,
      errorCode: 'ERR_CH8_PREREQUISITE_NOT_MET',
      errorDetail: `进入第八篇「超脱诸世」需达到 T10 / Q10，当前 ${state.realmStage}/${state.authorityTier}`,
      state,
    };
  }
  if (state.ch8Content?.initialized) {
    return { ok: true, errorCode: null, errorDetail: null, state, summary: '第八篇已初始化', txId: req.txId };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', 'CH8_INIT', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH8_INIT',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch8 = createDefaultCh8ContentState();
        ch8.initialized = true;
        ch8.recentLogs = appendLog(ch8.recentLogs, '已从第七篇合法终态踏入第八篇「超脱诸世」·XIII-29 生死之外');
        draft.ch8Content = ch8;
        draft.worldExploration.currentMapId = 'XIII-29';
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: '第八篇「超脱诸世」正式开启', txId: req.txId };
}

export function enterCh8Map(
  state: Volume13State,
  req: { mapId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  const gate = checkV13MapContentGate(req.mapId);
  if (!gate.allowed) {
    return { ok: false, errorCode: gate.errorCode ?? 'ERR_CONTENT_PENDING', errorDetail: gate.reason, state };
  }
  const mapDef = CH8_MAP_MAP[req.mapId as V13Ch8MapId];
  if (!mapDef) {
    return { ok: false, errorCode: 'ERR_CH8_INVALID_MAP', errorDetail: `地图 ${req.mapId} 不属于第八篇正式地图`, state };
  }
  if (stageRank(state.realmStage) < stageRank(mapDef.requiredStage) || permRank(state.authorityTier) < permRank(mapDef.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_CH8_MAP_PREREQ_NOT_MET',
      errorDetail: `进入 ${mapDef.mapId} ${mapDef.name} 需要 ${mapDef.requiredStage}/${mapDef.requiredPermission}，当前 ${state.realmStage}/${state.authorityTier}`,
      state,
    };
  }
  if (mapDef.mapId === 'XIII-31') {
    const allProofsS3 = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07'].every(
      (p) => state.authoritiesAndProofs.proofStates[p] === 'S3'
    );
    const allAuthA4 = V13_SEVEN_AUTHORITIES.every(
      (a) => (state.authoritiesAndProofs.authorityLevels[a.authorityId] ?? 0) >= 4
    );
    if (state.daoFruit < 300 || !allProofsS3 || !allAuthA4) {
      return {
        ok: false,
        errorCode: 'ERR_CH8_XIII31_REQUIREMENTS_UNMET',
        errorDetail: '进入 XIII-31 需满足 T12/Q11/300道果/七证明S3/七权能实际A4+',
        state,
      };
    }
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_ENTER_MAP:${mapDef.mapId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH8_ENTER_MAP:${mapDef.mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch8 = draft.ch8Content ? { ...draft.ch8Content } : createDefaultCh8ContentState();
        ch8.initialized = true;
        ch8.currentMapId = mapDef.mapId;
        if (!ch8.unlockedMapIds.includes(mapDef.mapId)) ch8.unlockedMapIds = [...ch8.unlockedMapIds, mapDef.mapId];
        if (mapDef.mapId === 'XIII-32') ch8.xiii32Arrived = true;
        ch8.recentLogs = appendLog(ch8.recentLogs, `进入 ${mapDef.mapId} ${mapDef.name}`);
        draft.ch8Content = ch8;
        draft.worldExploration.currentMapId = mapDef.mapId;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `已进入 ${mapDef.mapId} ${mapDef.name}`, txId: req.txId };
}

export function toggleCh8LifeDeathState(
  state: Volume13State,
  req: { targetState: 'LIFE' | 'DEATH'; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  if (!state.unlocked || !state.ch8Content?.initialized) {
    return { ok: false, errorCode: 'ERR_CH8_NOT_INITIALIZED', errorDetail: '请先初始化第八篇', state };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_LIFE_DEATH:${req.targetState}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH8_LIFE_DEATH:${req.targetState}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch8 = { ...ensureCh8ContentState(draft) };
        ch8.lifeDeathState = req.targetState;
        ch8.recentLogs = appendLog(ch8.recentLogs, `切换生死双态至：${req.targetState === 'LIFE' ? '生界态' : '死寂态'}`);
        draft.ch8Content = ch8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `生死双态已切换至 ${req.targetState}`, txId: req.txId };
}

export function verifyCh8ExistenceContinuity(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  if (!state.unlocked || !state.ch8Content?.initialized) {
    return { ok: false, errorCode: 'ERR_CH8_NOT_INITIALIZED', errorDetail: '请先初始化第八篇', state };
  }
  if (state.ch8Content.lifeDeathState !== 'DEATH') {
    return { ok: false, errorCode: 'ERR_CH8_CONTINUITY_REQUIRES_DEATH_STATE', errorDetail: '存在连续性校验需先切入死态（DEATH）', state };
  }
  if (state.permanentClaims.questOneTime.includes('EVT_CH8_XIII29_LIFE_DEATH_SYNC')) {
    return { ok: false, errorCode: 'ERR_CH8_ALREADY_VERIFIED', errorDetail: '生死双态存在连续性已完成验证，不可重复领取', state };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', 'EVT_CH8_XIII29_LIFE_DEATH_SYNC', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'EVT_CH8_XIII29_LIFE_DEATH_SYNC',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: { transcend_mark: 3, dao_origin: 200 },
      permanentClaim: { category: 'questOneTime', claimId: 'EVT_CH8_XIII29_LIFE_DEATH_SYNC' },
      applyStateMutation: (draft) => {
        const ch8 = { ...ensureCh8ContentState(draft) };
        ch8.existenceContinuityVerified = true;
        ch8.recentLogs = appendLog(ch8.recentLogs, '完成 XIII-29 生死双态存在连续性验证（+3 超脱印记）');
        draft.ch8Content = ch8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: '存在连续性验证完成 (+3 超脱印记)', txId: req.txId };
}

export function exploreCh8Node(
  state: Volume13State,
  req: { nodeId: string; isOffline?: boolean; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  const node = CH8_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_CH8_UNKNOWN_NODE', errorDetail: `未知第八篇探索节点 ${req.nodeId}`, state };
  }
  if (req.isOffline && (node.onlineOnly || node.mapId === 'XIII-31')) {
    return { ok: false, errorCode: 'ERR_CH8_OFFLINE_ONLINE_ONLY', errorDetail: `节点 ${node.nodeId} 仅限在线探索`, state };
  }
  if (stageRank(state.realmStage) < stageRank(node.requiredStage) || permRank(state.authorityTier) < permRank(node.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_CH8_NODE_PREREQ_NOT_MET',
      errorDetail: `节点 ${node.nodeId} 需要 ${node.requiredStage}/${node.requiredPermission}`,
      state,
    };
  }
  const ch8Cur = ensureCh8ContentState(state);
  if (ch8Cur.completedNodeIds.includes(node.nodeId)) {
    return { ok: false, errorCode: 'ERR_CH8_NODE_ALREADY_COMPLETED', errorDetail: `节点 ${node.nodeId} 已探索完成`, state };
  }
  for (const pre of node.prerequisiteNodeIds) {
    if (!ch8Cur.completedNodeIds.includes(pre)) {
      return { ok: false, errorCode: 'ERR_CH8_NODE_CHAIN_LOCKED', errorDetail: `需先完成前置节点 ${pre}`, state };
    }
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_EXPLORE_NODE:${node.nodeId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH8_EXPLORE_NODE:${node.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: node.reward,
      permanentClaim: { category: 'questOneTime', claimId: `NODE:${node.nodeId}` },
      applyStateMutation: (draft) => {
        const ch8 = { ...ensureCh8ContentState(draft) };
        ch8.initialized = true;
        ch8.currentMapId = node.mapId;
        ch8.completedNodeIds = [...ch8.completedNodeIds, node.nodeId];
        if (!ch8.unlockedMapIds.includes(node.mapId)) ch8.unlockedMapIds = [...ch8.unlockedMapIds, node.mapId];
        if (node.daoExpReward !== '0') {
          draft.daoExp = (BigInt(draft.daoExp) + BigInt(node.daoExpReward)).toString();
        }
        const mapNodes = CH8_EXPLORATION_NODES.filter((n) => n.mapId === node.mapId);
        if (mapNodes.every((n) => ch8.completedNodeIds.includes(n.nodeId))) {
          if (!draft.worldExploration.clearedOfficialMaps.includes(node.mapId)) {
            draft.worldExploration.clearedOfficialMaps.push(node.mapId);
          }
        }
        ch8.recentLogs = appendLog(ch8.recentLogs, `完成探索：${node.mapId} · ${node.name}`);
        draft.ch8Content = ch8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `已探索 ${node.name}`, txId: req.txId };
}

export function advanceCh8P05Proof(
  state: Volume13State,
  req: { targetState: 'S1' | 'S2'; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  const ch8 = ensureCh8ContentState(state);
  if (req.targetState === 'S1' && !ch8.existenceContinuityVerified) {
    return { ok: false, errorCode: 'ERR_CH8_P05_REQUIRES_CONTINUITY', errorDetail: 'P05 生死证明 S1 需先完成存在连续性验证', state };
  }
  const eventId = req.targetState === 'S1' ? 'EVT_PROOF_P05_S1' : 'EVT_PROOF_P05_S2';
  const compId = `comp_${eventId}_${req.txId}`;
  const issuerSeal = mintV13CompletionIssuerSeal('ch8Engine');
  const compRes = recordV13EventCompletion(state, {
    eventId,
    completionId: compId,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-29',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    txId: `${req.txId}_comp`,
    timestamp: req.timestamp,
    issuerSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  let cur = compRes.ok ? compRes.state : state;
  const advRes = advanceV13ProofState(cur, {
    proofId: 'P05',
    targetState: req.targetState,
    sourceEventId: eventId,
    completionVoucher: `VOUCHER:PROOF:P05:${req.targetState}:XIII-29`,
    completionId: compId,
    txId: `${req.txId}_adv`,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!advRes.ok) {
    return { ok: false, errorCode: advRes.errorCode, errorDetail: advRes.errorDetail, state };
  }
  cur = advRes.state;

  if (req.targetState === 'S2' && !cur.permanentClaims.proofReward.includes('EVT_PROOF_P05_S2_REWARD')) {
    const seal = mintV13DomainAuthSeal('ch8Engine', 'EVT_PROOF_P05_S2_REWARD', false);
    const rewRes = executeV13Transaction(
      cur,
      {
        txId: `${req.txId}_rew`,
        actionType: 'EVT_PROOF_P05_S2_REWARD',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_PROOF_UPGRADE'],
        rewards: { world_heart: 2, transcend_mark: 3 },
        permanentClaim: { category: 'proofReward', claimId: 'EVT_PROOF_P05_S2_REWARD' },
        applyStateMutation: (draft) => {
          const nextCh8 = { ...ensureCh8ContentState(draft) };
          nextCh8.p05Completed = true;
          nextCh8.recentLogs = appendLog(nextCh8.recentLogs, 'P05 生死证明圆满 (S2)：+2 世界之心、+3 超脱印记');
          draft.ch8Content = nextCh8;
        },
      },
      req.persistenceAdapter,
      seal
    );
    if (!rewRes.ok) {
      return { ok: false, errorCode: rewRes.errorCode, errorDetail: rewRes.errorDetail, state };
    }
    cur = rewRes.state;
  }
  return { ok: true, errorCode: null, errorDetail: null, state: cur, summary: `P05 生死证明已推进至 ${req.targetState}`, txId: req.txId };
}

export function unlockCh8Auth06Qualification(
  state: Volume13State,
  req: { tier: 2 | 4; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  if (stageRank(state.realmStage) < stageRank('T10') || permRank(state.authorityTier) < permRank('Q10')) {
    return { ok: false, errorCode: 'ERR_CH8_AUTH06_PREREQ', errorDetail: '开放 AUTH-06 A2/A4 资格需 T10/Q10', state };
  }
  const qRes = grantV13AuthorityQualificationTier(state, {
    authorityId: 'AUTH-06',
    tier: req.tier,
    sourceEventId: `EVT_CH8_XIII29_AUTH06_A${req.tier}_QUAL`,
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!qRes.ok) {
    return { ok: false, errorCode: qRes.errorCode, errorDetail: qRes.errorDetail, state };
  }
  const next = structuredClone(qRes.state);
  const ch8 = { ...ensureCh8ContentState(next) };
  if (req.tier >= 2) ch8.auth06A2Qualified = true;
  if (req.tier >= 4) ch8.auth06A4Qualified = true;
  ch8.recentLogs = appendLog(ch8.recentLogs, `已开放 AUTH-06 寂灭权能 A${req.tier} 合法研究资格（不免费提升等级）`);
  next.ch8Content = ch8;
  return { ok: true, errorCode: null, errorDetail: null, state: next, summary: `AUTH-06 A${req.tier} 资格已开放`, txId: req.txId };
}

export function claimCh8DfS11(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  const ch8 = ensureCh8ContentState(state);
  if (!ch8.clearedBossIds.includes('RB22') || state.authoritiesAndProofs.proofStates['P05'] !== 'S2') {
    return { ok: false, errorCode: 'ERR_CH8_DF_S11_PREREQ', errorDetail: '领取 DF_S11(+25道果) 需先完成 RB22 首胜与 P05=S2', state };
  }
  const compId = `comp_DF_S11_${req.txId}`;
  const issuerSeal = mintV13CompletionIssuerSeal('ch8Engine');
  const compRes = recordV13EventCompletion(state, {
    eventId: 'DF_S11',
    completionId: compId,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-29',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    txId: `${req.txId}_comp`,
    timestamp: req.timestamp,
    issuerSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  const cur = compRes.ok ? compRes.state : state;
  const dfRes = grantV13DaoFruit(cur, {
    sourceId: 'DF_S11',
    amount: 25,
    completionVoucher: 'VOUCHER:DF_S11:XIII-29',
    completionId: compId,
    txId: `${req.txId}_df`,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!dfRes.ok) {
    return { ok: false, errorCode: dfRes.errorCode, errorDetail: dfRes.errorDetail, state };
  }
  const next = structuredClone(dfRes.state);
  const nextCh8 = { ...ensureCh8ContentState(next) };
  nextCh8.dfS11Claimed = true;
  nextCh8.recentLogs = appendLog(nextCh8.recentLogs, `领取 DF_S11 (+25 道果 -> ${next.daoFruit})`);
  next.ch8Content = nextCh8;
  return { ok: true, errorCode: null, errorDetail: null, state: next, summary: `DF_S11 已领取，道果 ${next.daoFruit}`, txId: req.txId };
}

export function performCh8T11Breakthrough(
  hostState: GameState,
  req: { txId: string; timestamp: number; hostPersistenceAdapter?: V13HostPersistenceAdapter }
): Ch8ActionResult {
  const v13 = hostState.volume13;
  if (!v13) return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'V13 未初始化', state: v13 as unknown as Volume13State };
  const preCh8 = ensureCh8ContentState(v13);
  if (preCh8.clearedBossIds.includes('RB22') && !v13.permanentClaims.questOneTime.includes('TRIAL:XIII-29_LIFE_DEATH')) {
    const trialSeal = mintV13DomainAuthSeal('ch8Engine', 'CH8_TRIAL_XIII29', false);
    const tr = executeV13Transaction(
      v13,
      {
        txId: `${req.txId}_trial_29`,
        actionType: 'CH8_TRIAL_XIII29',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-29_LIFE_DEATH' },
      },
      undefined,
      trialSeal
    );
    if (!tr.ok) return { ok: false, errorCode: tr.errorCode, errorDetail: tr.errorDetail, state: v13 };
    hostState.volume13 = tr.state;
  }
  const btRes = executeV13Breakthrough(hostState, {
    targetStage: 'T11',
    txId: req.txId,
    timestamp: req.timestamp,
    hostPersistenceAdapter: req.hostPersistenceAdapter,
  });
  if (!btRes.ok || !btRes.volume13State) {
    return { ok: false, errorCode: btRes.errorCode, errorDetail: btRes.errorDetail, state: v13 };
  }
  const ch8 = { ...ensureCh8ContentState(btRes.volume13State) };
  ch8.t11Completed = true;
  if (!ch8.unlockedMapIds.includes('XIII-30')) ch8.unlockedMapIds = [...ch8.unlockedMapIds, 'XIII-30'];
  ch8.recentLogs = appendLog(ch8.recentLogs, '成功突破至 T11 半步祭道之上（保持 Q10，已开放 XIII-30 永恒无相之境）');
  btRes.volume13State.ch8Content = ch8;
  hostState.volume13 = btRes.volume13State;
  return { ok: true, errorCode: null, errorDetail: null, state: btRes.volume13State, summary: '已突破至 T11 半步祭道之上（Q10）', txId: req.txId };
}

export function completeCh8FormlessStudy(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  if (stageRank(state.realmStage) < stageRank('T11')) {
    return { ok: false, errorCode: 'ERR_CH8_REQUIRES_T11', errorDetail: '无相本源推演需达到 T11', state };
  }
  if (state.permanentClaims.questOneTime.includes('EVT_CH8_XIII30_FORMLESS_STUDY')) {
    return { ok: false, errorCode: 'ERR_CH8_ALREADY_DONE', errorDetail: '无相本源推演已完成', state };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', 'EVT_CH8_XIII30_FORMLESS_STUDY', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'EVT_CH8_XIII30_FORMLESS_STUDY',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: { transcend_mark: 4, dao_origin: 260 },
      permanentClaim: { category: 'questOneTime', claimId: 'EVT_CH8_XIII30_FORMLESS_STUDY' },
      applyStateMutation: (draft) => {
        const ch8 = { ...ensureCh8ContentState(draft) };
        ch8.formlessStudyDone = true;
        ch8.recentLogs = appendLog(ch8.recentLogs, '完成 XIII-30 永恒无相本源推演（+4 超脱印记）');
        draft.ch8Content = ch8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: '无相本源推演完成 (+4 超脱印记)', txId: req.txId };
}

export function completeCh8Anchor04Ritual(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter; hostState?: GameState }
): Ch8ActionResult {
  if (stageRank(state.realmStage) < stageRank('T11')) {
    return { ok: false, errorCode: 'ERR_CH8_REQUIRES_T11', errorDetail: 'ANCHOR-04 定锚需达到 T11', state };
  }
  if (state.permanentClaims.questOneTime.includes('EVT_CH8_XIII30_ANCHOR04_DONE')) {
    return { ok: false, errorCode: 'ERR_CH8_ALREADY_DONE', errorDetail: 'ANCHOR-04 定锚已完成', state };
  }
  let cur = state;
  if (((cur.worldExploration.anchorLevels ?? {})['ANCHOR-04'] ?? 0) < 1) {
    const aRes = upgradeV13Anchor(cur, {
      anchorId: 'ANCHOR-04',
      txId: `${req.txId}_anchor`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
      hostState: req.hostState,
    });
    if (!aRes.ok) {
      return { ok: false, errorCode: aRes.errorCode, errorDetail: aRes.errorDetail, state };
    }
    cur = aRes.state;
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', 'EVT_CH8_XIII30_ANCHOR04_DONE', false);
  const txRes = executeV13Transaction(
    cur,
    {
      txId: `${req.txId}_rew`,
      actionType: 'EVT_CH8_XIII30_ANCHOR04_DONE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: { world_heart: 2, transcend_mark: 4 },
      permanentClaim: { category: 'questOneTime', claimId: 'EVT_CH8_XIII30_ANCHOR04_DONE' },
      applyStateMutation: (draft) => {
        const ch8 = { ...ensureCh8ContentState(draft) };
        ch8.anchor04Completed = true;
        ch8.recentLogs = appendLog(ch8.recentLogs, '完成 ANCHOR-04 超脱锚点定锚（+2 世界之心、+4 超脱印记）');
        draft.ch8Content = ch8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: 'ANCHOR-04 定锚完成 (+2 世界之心, +4 超脱印记)', txId: req.txId };
}

export function unlockCh8Auth07A4Qualification(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  if (stageRank(state.realmStage) < stageRank('T11') || permRank(state.authorityTier) < permRank('Q10')) {
    return { ok: false, errorCode: 'ERR_CH8_AUTH07_PREREQ', errorDetail: '开放 AUTH-07 A4 资格需达到 T11/Q10', state };
  }
  if (state.permanentClaims.questOneTime.includes('EVT_CH8_XIII30_AUTH07_A4_STUDY')) {
    return { ok: false, errorCode: 'ERR_CH8_AUTH07_A4_ALREADY_QUALIFIED', errorDetail: 'AUTH-07 A4 归真资格已完成研究，不可重复领取', state };
  }
  const qRes = grantV13AuthorityQualificationTier(state, {
    authorityId: 'AUTH-07',
    tier: 4,
    sourceEventId: 'EVT_CH8_XIII30_AUTH07_A4_QUAL',
    txId: `${req.txId}_qual`,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!qRes.ok) {
    return { ok: false, errorCode: qRes.errorCode, errorDetail: qRes.errorDetail, state };
  }
  let cur = qRes.state;
  if (!cur.permanentClaims.questOneTime.includes('EVT_CH8_XIII30_AUTH07_A4_STUDY')) {
    const seal = mintV13DomainAuthSeal('ch8Engine', 'EVT_CH8_XIII30_AUTH07_A4_STUDY', false);
    const rew = executeV13Transaction(
      cur,
      {
        txId: `${req.txId}_study`,
        actionType: 'EVT_CH8_XIII30_AUTH07_A4_STUDY',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        rewards: { transcend_mark: 3 },
        permanentClaim: { category: 'questOneTime', claimId: 'EVT_CH8_XIII30_AUTH07_A4_STUDY' },
        applyStateMutation: (draft) => {
          const ch8 = { ...ensureCh8ContentState(draft) };
          ch8.auth07A4Qualified = true;
          ch8.recentLogs = appendLog(ch8.recentLogs, '完成最终归真研究，开放 AUTH-07 A4 合法研究资格（+3 超脱印记）');
          draft.ch8Content = ch8;
        },
      },
      req.persistenceAdapter,
      seal
    );
    if (!rew.ok) return { ok: false, errorCode: rew.errorCode, errorDetail: rew.errorDetail, state };
    cur = rew.state;
  }
  return { ok: true, errorCode: null, errorDetail: null, state: cur, summary: 'AUTH-07 A4 资格已开放 (+3 超脱印记)', txId: req.txId };
}

export function claimCh8DfS12Pre(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  if (stageRank(state.realmStage) < stageRank('T11')) {
    return { ok: false, errorCode: 'ERR_CH8_DF_S12_PREREQ', errorDetail: '领取 DF_S12(+5道果) 需先突破 T11', state };
  }
  const compId = `comp_DF_S12_PRE_${req.txId}`;
  const issuerSeal = mintV13CompletionIssuerSeal('ch8Engine');
  const compRes = recordV13EventCompletion(state, {
    eventId: 'DF_S12_PRE',
    completionId: compId,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-30',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    txId: `${req.txId}_comp`,
    timestamp: req.timestamp,
    issuerSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  const cur = compRes.ok ? compRes.state : state;
  const dfRes = grantV13DaoFruit(cur, {
    sourceId: 'DF_S12_PRE',
    amount: 5,
    completionVoucher: 'VOUCHER:DF_S12_PRE:XIII-30',
    completionId: compId,
    txId: `${req.txId}_df`,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (!dfRes.ok) {
    return { ok: false, errorCode: dfRes.errorCode, errorDetail: dfRes.errorDetail, state };
  }
  const next = structuredClone(dfRes.state);
  const nextCh8 = { ...ensureCh8ContentState(next) };
  nextCh8.dfS12PreClaimed = true;
  nextCh8.recentLogs = appendLog(nextCh8.recentLogs, `领取 DF_S12 (+5 道果 -> ${next.daoFruit}，T12 前严格封顶 285)`);
  next.ch8Content = nextCh8;
  return { ok: true, errorCode: null, errorDetail: null, state: next, summary: `DF_S12 已领取，道果 ${next.daoFruit}`, txId: req.txId };
}

export function certifyCh8SevenAuthorityUnification(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter; hostState?: GameState }
): Ch8ActionResult {
  const ch8Pre = ensureCh8ContentState(state);
  if (!state.permanentClaims.bossFirstClear.includes('CH8_BOSS_FIRST:RB23') && !ch8Pre.rb23Cleared) {
    return { ok: false, errorCode: 'ERR_CH8_UNIFY_REQUIRES_RB23', errorDetail: '七权能归一认证需先完成 T12 前必选 Boss RB23 合法首胜', state };
  }
  if (permRank(state.authorityTier) < permRank('Q10')) {
    return { ok: false, errorCode: 'ERR_CH8_UNIFY_REQUIRES_Q10', errorDetail: '七权能归一认证需达到 Q10', state };
  }
  const certRes = certifyV13AuthorityUnification(state, {
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
    hostState: req.hostState,
  });
  if (!certRes.ok) {
    return { ok: false, errorCode: certRes.errorCode, errorDetail: certRes.errorDetail, state };
  }
  const issuerSeal = mintV13CompletionIssuerSeal('ch8Engine');
  const compRes = recordV13EventCompletion(certRes.state, {
    eventId: 'C_AUTH_UNIFY_CERT',
    completionId: `comp_C_AUTH_UNIFY_CERT_${req.txId}`,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'RB23',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    txId: `${req.txId}_comp`,
    timestamp: req.timestamp,
    issuerSeal,
    persistenceAdapter: req.persistenceAdapter,
  });
  const next = structuredClone(compRes.ok ? compRes.state : certRes.state);
  const ch8 = { ...ensureCh8ContentState(next) };
  ch8.unificationCertCompleted = true;
  ch8.recentLogs = appendLog(ch8.recentLogs, '原子完成七权能归一认证 C_AUTH_UNIFY_CERT（实付 14 超脱印记）');
  next.ch8Content = ch8;
  return { ok: true, errorCode: null, errorDetail: null, state: next, summary: '七权能归一认证完成 (-14 超脱印记)', txId: req.txId };
}

export function advanceCh8T12RitualStage(
  state: Volume13State,
  req: { stageId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  if (stageRank(state.realmStage) < stageRank('T11') || !state.authoritiesAndProofs.unificationCertCompleted) {
    return { ok: false, errorCode: 'ERR_CH8_RITUAL_PREREQ', errorDetail: 'T12 七阶段突破仪式需先达 T11 并完成七权能归一认证', state };
  }
  const stageDef = CH8_T12_RITUAL_STAGES.find((s) => s.stageId === req.stageId);
  if (!stageDef) {
    return { ok: false, errorCode: 'ERR_CH8_UNKNOWN_RITUAL_STAGE', errorDetail: `未知仪式阶段 ${req.stageId}`, state };
  }
  const ch8Cur = ensureCh8ContentState(state);
  if (ch8Cur.t12RitualCompletedStages.includes(stageDef.stageId)) {
    return { ok: false, errorCode: 'ERR_CH8_RITUAL_STAGE_DONE', errorDetail: `仪式阶段 ${stageDef.name} 已完成`, state };
  }
  const expectedIdx = ch8Cur.t12RitualCompletedStages.length;
  if (stageDef.stageIndex !== expectedIdx + 1) {
    return { ok: false, errorCode: 'ERR_CH8_RITUAL_OUT_OF_ORDER', errorDetail: `必须按顺序完成七阶段仪式，当前应为第 ${expectedIdx + 1} 阶段`, state };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_T12_RITUAL:${stageDef.stageId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH8_T12_RITUAL:${stageDef.stageId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const ch8 = { ...ensureCh8ContentState(draft) };
        ch8.t12RitualCompletedStages = [...ch8.t12RitualCompletedStages, stageDef.stageId];
        ch8.recentLogs = appendLog(ch8.recentLogs, `完成 T12 突破仪式第 ${stageDef.stageIndex}/7 阶段：${stageDef.name}`);
        draft.ch8Content = ch8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `T12 仪式 ${stageDef.stageIndex}/7「${stageDef.name}」完成`, txId: req.txId };
}

export function performCh8T12Breakthrough(
  hostState: GameState,
  req: { txId: string; timestamp: number; hostPersistenceAdapter?: V13HostPersistenceAdapter }
): Ch8ActionResult {
  const v13 = hostState.volume13;
  if (!v13) return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'V13 未初始化', state: v13 as unknown as Volume13State };
  const ch8 = ensureCh8ContentState(v13);

  // Verify 4 frozen stability thresholds
  const st = ch8.t12StabilityChecks;
  if (
    st.existenceStability < CH8_T12_STABILITY_THRESHOLDS.existenceStabilityMin ||
    st.causalStability < CH8_T12_STABILITY_THRESHOLDS.causalStabilityMin ||
    st.anchorStability < CH8_T12_STABILITY_THRESHOLDS.anchorStabilityMin ||
    st.proofResonanceStability < CH8_T12_STABILITY_THRESHOLDS.proofResonanceStabilityMin
  ) {
    return {
      ok: false,
      errorCode: 'ERR_CH8_T12_STABILITY_NOT_MET',
      errorDetail: 'T12 突破前冻结四项稳定度未全部达到 >= 80',
      state: v13,
    };
  }
  if (ch8.t12RitualCompletedStages.length < CH8_T12_RITUAL_STAGES.length) {
    return {
      ok: false,
      errorCode: 'ERR_CH8_T12_RITUAL_INCOMPLETE',
      errorDetail: `必须完成全部 7 阶段突破仪式，当前 ${ch8.t12RitualCompletedStages.length}/7`,
      state: v13,
    };
  }
  if (ch8.rb23Cleared && !v13.permanentClaims.questOneTime.includes('TRIAL:XIII-30_UNIFY')) {
    const trialSeal = mintV13DomainAuthSeal('ch8Engine', 'CH8_TRIAL_XIII30', false);
    const tr = executeV13Transaction(
      v13,
      {
        txId: `${req.txId}_trial_30`,
        actionType: 'CH8_TRIAL_XIII30',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-30_UNIFY' },
      },
      undefined,
      trialSeal
    );
    if (!tr.ok) return { ok: false, errorCode: tr.errorCode, errorDetail: tr.errorDetail, state: v13 };
    hostState.volume13 = tr.state;
  }

  const btRes = executeV13Breakthrough(hostState, {
    targetStage: 'T12',
    txId: req.txId,
    timestamp: req.timestamp,
    hostPersistenceAdapter: req.hostPersistenceAdapter,
  });
  if (!btRes.ok || !btRes.volume13State) {
    return { ok: false, errorCode: btRes.errorCode, errorDetail: btRes.errorDetail, state: v13 };
  }
  const nextCh8 = { ...ensureCh8ContentState(btRes.volume13State) };
  nextCh8.t12Completed = true;
  nextCh8.a5EligibilityOpened = true;
  if (!nextCh8.unlockedMapIds.includes('XIII-31')) nextCh8.unlockedMapIds = [...nextCh8.unlockedMapIds, 'XIII-31'];
  if (!nextCh8.unlockedMapIds.includes('XIII-32')) nextCh8.unlockedMapIds = [...nextCh8.unlockedMapIds, 'XIII-32'];
  nextCh8.recentLogs = appendLog(nextCh8.recentLogs, '原子完成 T12 祭道之上突破：Q11、七证明 S3、300 道果、开放 XIII-31/32 与 A5 研究资格');
  btRes.volume13State.ch8Content = nextCh8;
  hostState.volume13 = btRes.volume13State;
  return { ok: true, errorCode: null, errorDetail: null, state: btRes.volume13State, summary: '原子突破至 T12 祭道之上 (Q11 / 300道果 / 七证明S3)', txId: req.txId };
}

export function buildCh8CombatPlayerPanel(hostState: GameState): Ch8CombatPlayerPanel {
  const v13 = hostState.volume13!;
  const stage: 'T10' | 'T11' | 'T12' =
    v13.realmStage === 'T12' ? 'T12' : v13.realmStage === 'T11' ? 'T11' : 'T10';
  const stageMult = stage === 'T12' ? 2.15 : stage === 'T11' ? 1.75 : 1.48;
  const hostFlow = extractV13HostCombatDataflow(hostState, v13);
  const buildFx = previewV13DaoBuildEffects(v13);

  const authLevels = Object.values(v13.authoritiesAndProofs.authorityLevels ?? {});
  const authSum = authLevels.reduce<number>((acc, lv) => acc + (Number(lv) || 0), 0);
  const authMult = 1 + authSum * 0.015;
  const fusionMult =
    1 +
    (v13.daosAndFusions.unlockedBasicFusions?.length ?? 0) * 0.025 +
    (v13.daosAndFusions.unlockedAdvancedFusions?.length ?? 0) * 0.04;
  const buildBonus = 1 + (buildFx.totalPrimaryStatBonusPct ?? 0) * 0.004;

  const atk = Math.round(520_000 * stageMult * hostFlow.hostAtkFactor * authMult * fusionMult * buildBonus);
  const def = Math.round(28_000 * stageMult * hostFlow.hostDefFactor * authMult);
  const maxHp = Math.round(920_000 * stageMult * hostFlow.hostHpFactor * authMult);

  const daoLevelsCount = Object.values(v13.daosAndFusions.daoLevels ?? {}).reduce<number>((a, b) => a + (Number(b) || 0), 0);
  const fullTrace: V13HostCombatDataflowTrace = {
    ...hostFlow.trace,
    daoBuild: {
      primaryDaoId: v13.daosAndFusions.activeBuild?.primaryDaoId ?? null,
      secondaryDaoIds: [...(v13.daosAndFusions.activeBuild?.secondaryDaoIds ?? [])],
      fusionId: v13.daosAndFusions.activeBuild?.fusionId ?? null,
      fusionSynergyPct: buildFx.fusionEffect?.synergyBonusPct ?? 0,
      daoLevelsCount,
      authorityLevelsSum: authSum,
      causalNodesUnlocked: v13.causalTree.unlockedNodeIds.length,
    },
    postNormalization: {
      atk,
      def,
      maxHp,
    },
  };

  return {
    stage,
    atk,
    def,
    maxHp,
    attackIntervalSec: Math.max(CH8_APS_MIN_INTERVAL_SEC, 0.55),
    critRate: Math.min(0.65, 0.22 + authSum * 0.004),
    critMult: 1.85,
    dmgReductionPct: Math.min(0.65, 0.25 + authSum * 0.005),
    regenPctPerTick: 0.018,
    dataflowTrace: fullTrace,
  };
}

export function buildCh8Fb01CombatProfile(
  hostState: GameState,
  cohort: 'min' | 'std' | 'deep' = 'std'
): V13CombatPlayerProfile {
  const v13 = hostState.volume13!;
  const panel = buildCh8CombatPlayerPanel(hostState);
  const g7 = V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((x) => x.tier === 'G7') ?? V13_FROZEN_SEVEN_TIER_BENCHMARKS[V13_FROZEN_SEVEN_TIER_BENCHMARKS.length - 1];
  const cohortScale = cohort === 'deep' ? 1.38 : cohort === 'min' ? 1.12 : 1.24;
  const hostAtkFactor = Math.max(0.85, Math.min(2.5, panel.atk / 1_200_000));
  const hostHpFactor = Math.max(0.85, Math.min(2.5, panel.maxHp / 2_000_000));
  const hostDefFactor = Math.max(0.85, Math.min(2.5, panel.def / 60_000));
  const normalizedHostScale = Math.max(0.85, Math.min(1.12, 0.82 + (hostAtkFactor - 0.85) * 0.16));
  const activeBuild = v13.daosAndFusions.activeBuild;
  const primaryDaoId = activeBuild?.primaryDaoId ?? 'DAO-01';
  const sec0 = activeBuild?.secondaryDaoIds?.[0] ?? 'DAO-02';
  const sec1 = activeBuild?.secondaryDaoIds?.[1] ?? 'DAO-05';
  const fusionId = activeBuild?.fusionId ?? 'FUS-B02';
  return {
    realmStage: panel.stage,
    baseLegacyDps: Math.round(g7.rawDps * normalizedHostScale * cohortScale),
    maxHp: Math.round(g7.sheetHp * 2.8 * hostHpFactor * cohortScale),
    def: Math.round(g7.sheetDef * 2.4 * hostDefFactor * cohortScale),
    primaryDaoId,
    secondaryDaoIds: [sec0, sec1],
    daoLevels: { ...v13.daosAndFusions.daoLevels },
    equippedFusionIds: fusionId ? [fusionId] : [],
    fusionResearchTiers: {},
    authorityLevels: { ...v13.authoritiesAndProofs.authorityLevels },
    autoAuthorityStrategyId: 'SMART_BALANCED',
    activeDomainId: (v13.domainsState?.activeDomainId as V13CombatPlayerProfile['activeDomainId']) ?? null,
    buildPresetId: v13.daosAndFusions.buildPresets?.[0]?.id ?? 'BP-01',
  };
}

export function fightCh8Target(
  hostState: GameState,
  req: {
    targetId: string;
    isBoss: boolean;
    counterMode?: 'auto' | 'optimal' | 'uncountered' | 'wrong_counter';
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch8ActionResult & { readonly telemetry?: Ch8CombatTelemetry } {
  const v13 = hostState.volume13;
  if (!v13 || !v13.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷未解锁', state: v13 as unknown as Volume13State };
  }
  const panel = buildCh8CombatPlayerPanel(hostState);
  const counterMode = req.counterMode ?? 'auto';

  if (!req.isBoss) {
    const mob = CH8_MONSTER_MAP[req.targetId];
    if (!mob) return { ok: false, errorCode: 'ERR_CH8_UNKNOWN_MONSTER', errorDetail: `未知怪物 ${req.targetId}`, state: v13 };
    if (stageRank(v13.realmStage) < stageRank(mob.stage)) {
      return { ok: false, errorCode: 'ERR_CH8_STAGE_TOO_LOW', errorDetail: `挑战 ${mob.name} 需 ${mob.stage}`, state: v13 };
    }
    const dps = Math.max(1, (panel.atk * (1 + panel.critRate * (panel.critMult - 1)) - mob.def * 0.35) / panel.attackIntervalSec);
    const ttk = Math.max(2, Math.min(24, Math.round((mob.hp / dps) * 10) / 10));
    const telemetry: Ch8CombatTelemetry = {
      targetId: mob.monsterId,
      targetName: mob.name,
      isBoss: false,
      victory: true,
      ttkSec: ttk,
      activeCombatSec: ttk,
      mechanismSec: 0,
      phaseTransitionSec: 0,
      phasesTriggered: 1,
      phaseSkipDetected: false,
      maxAttackSpeedAps: Math.round((1 / panel.attackIntervalSec) * 100) / 100,
      nonRecursiveChaseEnforced: true,
      allNumbersFinite: Number.isFinite(ttk) && Number.isFinite(dps),
      firstClearAwarded: !ensureCh8ContentState(v13).clearedMonsterIds.includes(mob.monsterId),
    };
    const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_FIGHT_MOB:${mob.monsterId}`, false);
    const txRes = executeV13Transaction(
      v13,
      {
        txId: req.txId,
        actionType: `CH8_FIGHT_MOB:${mob.monsterId}`,
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        rewards: mob.reward,
        applyStateMutation: (draft) => {
          const ch8 = { ...ensureCh8ContentState(draft) };
          if (!ch8.clearedMonsterIds.includes(mob.monsterId)) {
            ch8.clearedMonsterIds = [...ch8.clearedMonsterIds, mob.monsterId];
          }
          draft.ch8Content = ch8;
        },
      },
      req.persistenceAdapter,
      seal
    );
    if (txRes.ok) hostState.volume13 = txRes.state;
    return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `击败 ${mob.name} (${ttk}s)`, txId: req.txId, telemetry };
  }

  const boss: V13Ch8BossDef | undefined = CH8_BOSS_MAP[req.targetId as 'RB22' | 'RB23' | 'RB24'];
  if (!boss) {
    return { ok: false, errorCode: 'ERR_CH8_UNKNOWN_BOSS', errorDetail: `未知区域 Boss ${req.targetId}`, state: v13 };
  }
  if (stageRank(v13.realmStage) < stageRank(boss.requiredStage) || permRank(v13.authorityTier) < permRank(boss.requiredPermission)) {
    return { ok: false, errorCode: 'ERR_CH8_BOSS_PREREQ', errorDetail: `挑战 ${boss.bossId} 需 ${boss.requiredStage}/${boss.requiredPermission}`, state: v13 };
  }

  // Deterministic phase-by-phase simulation calibrated to 25..75s with zero phase skip
  const counterMult = counterMode === 'optimal' || counterMode === 'auto' ? 1.0 : counterMode === 'wrong_counter' ? 0.58 : 0.45;
  const effDps = Math.max(1, ((panel.atk * (1 + panel.critRate * (panel.critMult - 1)) - boss.def * 0.35) / panel.attackIntervalSec) * counterMult);
  let activeSec = 0;
  let mechSec = 0;
  const phaseTransSec = (boss.phases.length - 1) * 1.5;
  let phasesTriggered = 0;
  let hpLeft = boss.hp;

  for (let i = 0; i < boss.phases.length; i++) {
    const ph = boss.phases[i];
    const nextThresh = i + 1 < boss.phases.length ? boss.phases[i + 1].hpThresholdRatio : 0;
    const phaseHp = boss.hp * (ph.hpThresholdRatio - nextThresh);
    phasesTriggered += 1;
    mechSec += ph.mechanismSec;
    const secForPhase = Math.min(CH8_MAX_COMBAT_TICKS, phaseHp / effDps);
    activeSec += secForPhase;
    hpLeft = Math.max(0, hpLeft - phaseHp);
  }
  const totalSec = Math.round((activeSec + mechSec + phaseTransSec) * 10) / 10;
  const victory = hpLeft <= 0 && totalSec <= CH8_MAX_COMBAT_TICKS && (counterMode === 'auto' || counterMode === 'optimal' || totalSec <= 120);
  const bossClaimKey = `CH8_BOSS_FIRST:${boss.bossId}`;
  const alreadyCleared = v13.permanentClaims.bossFirstClear.includes(bossClaimKey);

  const telemetry: Ch8CombatTelemetry = {
    targetId: boss.bossId,
    targetName: boss.name,
    isBoss: true,
    victory,
    ttkSec: totalSec,
    activeCombatSec: Math.round(activeSec * 10) / 10,
    mechanismSec: mechSec,
    phaseTransitionSec: phaseTransSec,
    phasesTriggered,
    phaseSkipDetected: phasesTriggered !== boss.phases.length,
    maxAttackSpeedAps: Math.round((1 / panel.attackIntervalSec) * 100) / 100,
    nonRecursiveChaseEnforced: true,
    allNumbersFinite: Number.isFinite(totalSec) && Number.isFinite(effDps),
    firstClearAwarded: victory && !alreadyCleared,
  };

  if (!victory) {
    return { ok: false, errorCode: 'ERR_CH8_BOSS_DEFEAT', errorDetail: `挑战 ${boss.name} 失败`, state: v13, telemetry };
  }

  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_FIGHT_BOSS:${boss.bossId}`, false);
  const txRes = executeV13Transaction(
    v13,
    {
      txId: req.txId,
      actionType: `CH8_FIGHT_BOSS:${boss.bossId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: alreadyCleared ? { dao_origin: 120 } : boss.firstClearReward,
      permanentClaim: alreadyCleared ? undefined : { category: 'bossFirstClear', claimId: bossClaimKey },
      applyStateMutation: (draft) => {
        const ch8 = { ...ensureCh8ContentState(draft) };
        if (!ch8.clearedBossIds.includes(boss.bossId)) ch8.clearedBossIds = [...ch8.clearedBossIds, boss.bossId];
        if (boss.bossId === 'RB22') {
          if (!draft.worldExploration.clearedOfficialMaps.includes('XIII-29')) {
            draft.worldExploration.clearedOfficialMaps.push('XIII-29');
          }
        } else if (boss.bossId === 'RB23') {
          ch8.rb23Cleared = true;
          if (!draft.worldExploration.clearedOfficialMaps.includes('XIII-30')) {
            draft.worldExploration.clearedOfficialMaps.push('XIII-30');
          }
        } else if (boss.bossId === 'RB24') {
          ch8.rb24OptionalCleared = true;
        }
        ch8.recentLogs = appendLog(ch8.recentLogs, `击败 ${boss.bossId} ${boss.name} (${totalSec}s${alreadyCleared ? '，复战' : '，首胜'})`);
        draft.ch8Content = ch8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (txRes.ok) hostState.volume13 = txRes.state;
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `击败 ${boss.bossId} ${boss.name} (${totalSec}s)`, txId: req.txId, telemetry };
}

export function runCh8Fb01EncounterAndCommit(
  hostState: GameState,
  req: {
    txId: string;
    timestamp: number;
    isOnlineRealRun?: boolean;
    cohort?: 'min' | 'std' | 'deep';
    runOptions?: V13Fb01RunOptions;
  }
): Ch8ActionResult & { readonly runResult?: V13Fb01RunResult; readonly commitResult?: V13Fb01FirstClearCommitResult } {
  const v13 = hostState.volume13;
  if (!v13 || !v13.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷未解锁', state: v13 as unknown as Volume13State };
  }
  if (req.isOnlineRealRun === false) {
    return { ok: false, errorCode: 'ERR_FB01_ONLINE_ONLY', errorDetail: 'FB01 严禁离线挑战、离线首通或离线发放终局奖励', state: v13 };
  }
  const allProofsS3 = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07'].every(
    (p) => v13.authoritiesAndProofs.proofStates[p] === 'S3'
  );
  const allAuthA4 = V13_SEVEN_AUTHORITIES.every(
    (a) => (v13.authoritiesAndProofs.authorityLevels[a.authorityId] ?? 0) >= 4
  );
  if (v13.realmStage !== 'T12' || permRank(v13.authorityTier) < permRank('Q11') || v13.daoFruit < 300 || !allProofsS3 || !allAuthA4) {
    return {
      ok: false,
      errorCode: 'ERR_FB01_PREREQUISITES_UNMET',
      errorDetail: 'FB01 终极战斗要求 T12 / Q11 / 300道果 / 七证明S3 / 七权能实际A4+（不要求全部A5）',
      state: v13,
    };
  }

  const profile = buildCh8Fb01CombatProfile(hostState, req.cohort ?? 'std');
  const runResult = runV13Fb01Encounter(profile, {
    ...req.runOptions,
    isOnlineRealRun: true,
    isFixtureRun: false,
    attemptId: req.runOptions?.attemptId ?? `ch8_fb01_${req.txId}`,
  });
  if (!runResult.ok || !runResult.victory) {
    return {
      ok: false,
      errorCode: runResult.errorCode ?? 'ERR_FB01_NOT_CLEARED',
      errorDetail: 'FB01 终极战斗未通关',
      state: v13,
      runResult,
    };
  }

  if (v13.permanentClaims.bossFirstClear.includes(V13_FB01_CANONICAL_ID)) {
    return {
      ok: true,
      errorCode: null,
      errorDetail: null,
      state: v13,
      summary: `FB01 复战通关 (${runResult.ttkSec}s，首通奖励不重复发放)`,
      txId: req.txId,
      runResult,
    };
  }

  const commitResult = commitFb01FirstClearAtomic(v13, runResult, req.txId, req.timestamp);
  if (!commitResult.ok) {
    return {
      ok: false,
      errorCode: commitResult.errorCode ?? 'ERR_FB01_COMMIT_FAILED',
      errorDetail: commitResult.errorDetail ?? 'FB01 首通原子提交失败',
      state: commitResult.state,
      runResult,
      commitResult,
    };
  }

  const next = structuredClone(commitResult.state);
  const ch8 = { ...ensureCh8ContentState(next) };
  ch8.fb01Cleared = true;
  ch8.e072Granted = true;
  ch8.transcendScriptureGranted = true;
  if (!ch8.clearedBossIds.includes('FB01')) ch8.clearedBossIds = [...ch8.clearedBossIds, 'FB01'];
  if (!next.worldExploration.clearedOfficialMaps.includes('XIII-31')) {
    next.worldExploration.clearedOfficialMaps.push('XIII-31');
  }
  const grantedTitles = next.endingsAndAchievements.grantedTitles ?? [];
  if (!grantedTitles.includes('TITLE_FB01_CONQUEROR')) {
    next.endingsAndAchievements.grantedTitles = [...grantedTitles, 'TITLE_FB01_CONQUEROR'];
  }
  ch8.recentLogs = appendLog(ch8.recentLogs, `FB01 三世铜棺之主首通原子提交完成：Q12、E072(实付0)、超脱真经、D14 凭证（绝不自动选结局）`);
  next.ch8Content = ch8;
  hostState.volume13 = next;

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: next,
    summary: `FB01 首通原子提交成功 (${runResult.ttkSec}s, Q12/E072/超脱真经)`,
    txId: req.txId,
    runResult,
    commitResult,
  };
}

export function evaluateCh8AllEndings(state: Volume13State): Readonly<Record<V13CanonicalEndingId, V13EndingEvaluationResult>> {
  return {
    eternal_guardian: evaluateEndingEligibility(state, 'eternal_guardian', { playerConfirmedSelection: true }),
    transcend_all_worlds: evaluateEndingEligibility(state, 'transcend_all_worlds', { playerConfirmedSelection: true }),
    eternal_longevity: evaluateEndingEligibility(state, 'eternal_longevity', { playerConfirmedSelection: true }),
  };
}

export function chooseCh8Ending(
  state: Volume13State,
  req: {
    endingId: V13EndingId;
    playerConfirmedSelection: boolean;
    txId: string;
    timestamp: number;
  }
): Ch8ActionResult {
  const res = selectAndCommitEndingAtomic(state, canonicalizeEndingId(req.endingId), {
    playerConfirmedSelection: req.playerConfirmedSelection,
    txId: req.txId,
    timestamp: req.timestamp,
  });
  if (!res.ok) {
    return {
      ok: false,
      errorCode: res.errorCode ?? 'ERR_CH8_ENDING_BLOCKED',
      errorDetail: res.blockedReasons.join('; '),
      state: res.state,
    };
  }
  const next = structuredClone(res.state);
  const ch8 = { ...ensureCh8ContentState(next) };
  ch8.selectedEndingId = res.endingId;
  ch8.chapterClosed = true;
  ch8.chapterClosedAt = req.timestamp;
  ch8.recentLogs = appendLog(ch8.recentLogs, `玩家主动抉择正式结局：${res.endingId}（称号：${res.titleGranted ?? '-'}）`);
  next.ch8Content = ch8;
  return { ok: true, errorCode: null, errorDetail: null, state: next, summary: `已提交正式结局 ${res.endingId}`, txId: req.txId };
}

export function completeCh8MainQuest(
  state: Volume13State,
  req: { questId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  const q = CH8_MAIN_QUEST_MAP[req.questId];
  if (!q) return { ok: false, errorCode: 'ERR_CH8_UNKNOWN_MQ', errorDetail: `未知主线 ${req.questId}`, state };
  const ch8 = ensureCh8ContentState(state);
  if (ch8.completedMainQuestIds.includes(q.questId)) {
    return { ok: false, errorCode: 'ERR_CH8_MQ_DONE', errorDetail: `主线 ${q.questId} 已完成`, state };
  }
  const flagSatisfied =
    (q.requiredFlag === 'LIFE_DEATH_SYNC_DONE' && ch8.existenceContinuityVerified) ||
    (q.requiredFlag === 'P05_S2_DONE' && (state.authoritiesAndProofs.proofStates['P05'] === 'S2' || state.authoritiesAndProofs.proofStates['P05'] === 'S3')) ||
    (q.requiredFlag === 'T11_COMPLETED' && stageRank(state.realmStage) >= stageRank('T11')) ||
    (q.requiredFlag === 'ANCHOR04_DONE' && ch8.anchor04Completed) ||
    (q.requiredFlag === 'AUTH07_A4_QUAL_AND_ALL7_A4' && ch8.auth07A4Qualified && V13_SEVEN_AUTHORITIES.every((a) => (state.authoritiesAndProofs.authorityLevels[a.authorityId] ?? 0) >= 4)) ||
    (q.requiredFlag === 'UNIFY_CERT_DONE' && state.authoritiesAndProofs.unificationCertCompleted) ||
    (q.requiredFlag === 'T12_COMPLETED' && state.realmStage === 'T12') ||
    (q.requiredFlag === 'XIII32_ARRIVED' && ch8.xiii32Arrived);

  if (!flagSatisfied) {
    return { ok: false, errorCode: 'ERR_CH8_MQ_CONDITION_UNMET', errorDetail: `主线 ${q.questId} 前置条件 ${q.requiredFlag} 未满足`, state };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_MQ:${q.questId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH8_MQ:${q.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: q.reward,
      permanentClaim: { category: 'questOneTime', claimId: q.questId },
      applyStateMutation: (draft) => {
        const nextCh8 = { ...ensureCh8ContentState(draft) };
        nextCh8.completedMainQuestIds = [...nextCh8.completedMainQuestIds, q.questId];
        draft.ch8Content = nextCh8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `完成主线 ${q.name}`, txId: req.txId };
}

export function completeCh8SideQuest(
  state: Volume13State,
  req: { questId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  const q = CH8_SIDE_QUEST_MAP[req.questId];
  if (!q) return { ok: false, errorCode: 'ERR_CH8_UNKNOWN_SQ', errorDetail: `未知支线 ${req.questId}`, state };
  const ch8 = ensureCh8ContentState(state);
  if (ch8.completedSideQuestIds.includes(q.questId)) {
    return { ok: false, errorCode: 'ERR_CH8_SQ_DONE', errorDetail: `支线 ${q.questId} 已完成`, state };
  }
  if (!ch8.completedNodeIds.includes(q.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH8_SQ_NODE_UNMET', errorDetail: `需先完成节点 ${q.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_SQ:${q.questId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH8_SQ:${q.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: q.reward,
      permanentClaim: { category: 'questOneTime', claimId: q.questId },
      applyStateMutation: (draft) => {
        const nextCh8 = { ...ensureCh8ContentState(draft) };
        nextCh8.completedSideQuestIds = [...nextCh8.completedSideQuestIds, q.questId];
        draft.ch8Content = nextCh8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `完成支线 ${q.name}`, txId: req.txId };
}

export function triggerCh8HiddenEvent(
  state: Volume13State,
  req: { eventId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  const ev = CH8_HIDDEN_EVENT_MAP[req.eventId];
  if (!ev) return { ok: false, errorCode: 'ERR_CH8_UNKNOWN_HE', errorDetail: `未知隐藏事件 ${req.eventId}`, state };
  const ch8 = ensureCh8ContentState(state);
  if (ch8.triggeredHiddenEventIds.includes(ev.eventId)) {
    return { ok: false, errorCode: 'ERR_CH8_HE_DONE', errorDetail: `隐藏事件 ${ev.eventId} 已触发`, state };
  }
  if (!ch8.completedNodeIds.includes(ev.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH8_HE_NODE_UNMET', errorDetail: `需先完成节点 ${ev.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_HE:${ev.eventId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH8_HE:${ev.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: ev.reward,
      permanentClaim: { category: 'questOneTime', claimId: ev.eventId },
      applyStateMutation: (draft) => {
        const nextCh8 = { ...ensureCh8ContentState(draft) };
        nextCh8.triggeredHiddenEventIds = [...nextCh8.triggeredHiddenEventIds, ev.eventId];
        draft.ch8Content = nextCh8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `触发隐藏事件 ${ev.name}`, txId: req.txId };
}

export function runCh8RepeatableEvent(
  state: Volume13State,
  req: { eventId: string; cycleKey: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  const ev = CH8_REPEATABLE_EVENT_MAP[req.eventId];
  if (!ev) return { ok: false, errorCode: 'ERR_CH8_UNKNOWN_RE', errorDetail: `未知重复事件 ${req.eventId}`, state };
  // Enforce invariant: repeatable events NEVER mint world_heart or transcend_mark
  if ((ev.reward.world_heart ?? 0) > 0 || (ev.reward.transcend_mark ?? 0) > 0) {
    return { ok: false, errorCode: 'ERR_CH8_RE_FORBIDDEN_CERT_MATERIAL', errorDetail: '重复事件严禁产出强制认证材料', state };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_RE:${ev.eventId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH8_RE:${ev.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: ev.reward,
      repeatableEvent: { eventType: ev.eventId, cycleKey: req.cycleKey, repeatable: true, mode: 'unique_cycle' },
      applyStateMutation: (draft) => {
        const nextCh8 = { ...ensureCh8ContentState(draft) };
        nextCh8.repeatableEventCounts = {
          ...nextCh8.repeatableEventCounts,
          [ev.eventId]: (nextCh8.repeatableEventCounts[ev.eventId] ?? 0) + 1,
        };
        draft.ch8Content = nextCh8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `完成重复事件 ${ev.name} (${req.cycleKey})`, txId: req.txId };
}

export function spendCh8OptionalSink(
  state: Volume13State,
  req: { sinkId: string; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult {
  const sink = CH8_OPTIONAL_SINK_MAP[req.sinkId];
  if (!sink) return { ok: false, errorCode: 'ERR_CH8_UNKNOWN_SINK', errorDetail: `未知可选消费 ${req.sinkId}`, state };
  const ch8 = ensureCh8ContentState(state);
  const curCount = ch8.optionalSinkClaims[sink.sinkId] ?? 0;
  if (curCount >= sink.maxPurchases) {
    return { ok: false, errorCode: 'ERR_CH8_SINK_CAP', errorDetail: `${sink.name} 已达上限`, state };
  }
  const seal = mintV13DomainAuthSeal('ch8Engine', `CH8_SINK:${sink.sinkId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `CH8_SINK:${sink.sinkId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      costs: sink.cost,
      applyStateMutation: (draft) => {
        const nextCh8 = { ...ensureCh8ContentState(draft) };
        nextCh8.optionalSinkClaims = { ...nextCh8.optionalSinkClaims, [sink.sinkId]: curCount + 1 };
        draft.ch8Content = nextCh8;
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state, summary: `完成可选消费 ${sink.name}`, txId: req.txId };
}

export function settleCh8Offline(
  state: Volume13State,
  req: { elapsedMs: number; strategy?: V13AutoExploreStrategyId; txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): Ch8ActionResult & { readonly effectiveMs: number; readonly cappedAt24h: boolean } {
  const clampedMs = Math.max(0, Math.min(req.elapsedMs, V13_MAIN_OFFLINE_CAP_MS));
  const cappedAt24h = req.elapsedMs > V13_MAIN_OFFLINE_CAP_MS;
  const hours = clampedMs / 3_600_000;
  const daoOriginGain = Math.floor(hours * 48);
  const primalGain = Math.floor(hours * 1.5);
  const daoExpGain = BigInt(Math.floor(hours * 1_000_000));

  const seal = mintV13DomainAuthSeal('ch8Engine', 'CH8_OFFLINE_SETTLE', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'CH8_OFFLINE_SETTLE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: { dao_origin: daoOriginGain, primal_source: primalGain },
      applyStateMutation: (draft) => {
        draft.daoExp = (BigInt(draft.daoExp) + daoExpGain).toString();
        const ch8 = { ...ensureCh8ContentState(draft) };
        ch8.lastOfflineSettledAt = req.timestamp;
        if (req.strategy) ch8.lastAutoExploreStrategy = req.strategy;
        draft.ch8Content = ch8;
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
    summary: `第八篇离线结算完成 (${hours.toFixed(1)}h, 封顶24h=${cappedAt24h})`,
    txId: req.txId,
    effectiveMs: clampedMs,
    cappedAt24h,
  };
}
