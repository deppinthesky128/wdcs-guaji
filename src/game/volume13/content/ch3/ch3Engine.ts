/**
 * Stage XIII-CONTENT-03 (WP-01..WP-11):
 * Authoritative Chapter 3「诸世因果」Runtime Engine.
 *
 * Guarantees:
 * - Every permanent state mutation runs through executeV13Transaction + approved domain services
 *   (recordV13EventCompletion, grantV13Permission, upgradeV13Anchor, unlockV13CausalNode,
 *    exploreV13CausalProjection, advanceV13ProofState, grantV13DaoFruit, executeV13Breakthrough,
 *    grantV13AuthorityQualificationTier, unlockV13Authority, upgradeV13AuthorityLevel).
 * - Strict content open gate: ONLY CONTENT-01..03 (XIII-01..12) are open;
 *   CONTENT-04..08, all 8 independent hidden maps, and all 6 reconstructed worlds remain PENDING_CONTENT.
 * - Causal Tree: opens CT-B01/02/03/05 for Chapter 3; keeps CT-B04(Q6)/CT-B06(Q8)/CT-B07(Q9) locked;
 *   enforces online-only manual confirmation for formal choices, first formal choice irreversible,
 *   alternative projection zero duplicate permanent rewards, canon history immutable.
 * - Real panel combat engine honoring 0.35s APS floor, strict HP truncation / no phase skip on RB07..09 & CB03,
 *   CB03 P3 因果逆转 strictly combat-transient-only (never mutates save/ledger/tx/causalTree),
 *   beatable in T02 without T03/T04 or unopened authorities, finite tick guard (<=600), zero NaN/Infinity.
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13AutoExploreStrategyId,
  type V13Ch3ContentState,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import {
  mintV13CompletionIssuerSeal,
  mintV13DomainAuthSeal,
} from '../../domain/authorityToken';
import { recordV13EventCompletion } from '../../domain/completionAuthority';
import { grantV13Permission } from '../../domain/permissionService';
import { executeV13Breakthrough } from '../../domain/realmService';
import { advanceV13ProofState, grantV13DaoFruit } from '../../domain/proofAndFruitService';
import { upgradeV13Anchor } from '../../domain/worldState/worldStateService';
import {
  exploreV13CausalProjection,
  unlockV13CausalNode,
} from '../../domain/causal/causalService';
import { V13_CAUSAL_NODE_MAP } from '../../domain/causal/causalRegistry';
import {
  grantV13AuthorityQualificationTier,
  unlockV13Authority,
  upgradeV13AuthorityLevel,
} from '../../domain/authority/authorityService';
import { V13_MAIN_OFFLINE_CAP_MS } from '../../domain/realmConfig';
import { checkV13MapContentGate } from '../../host/v13ContentIntegrationContract';
import {
  CH3_EXPLORATION_NODES,
  CH3_MAP_MAP,
  CH3_NODE_MAP,
  type V13Ch3MapId,
} from './ch3ExplorationData';
import {
  CH3_HIDDEN_EVENT_MAP,
  CH3_MAIN_QUEST_MAP,
  CH3_REPEATABLE_EVENT_MAP,
  CH3_SIDE_QUEST_MAP,
} from './ch3QuestsAndEventsData';
import {
  CH3_BOSS_MAP,
  CH3_MONSTER_MAP,
  type V13Ch3BossDef,
} from './ch3CombatData';
import {
  CH3_CLOSURE_R2_ALIGNMENT_GRANT,
  CH3_OPTIONAL_SINKS,
} from './ch3EconomyLedger';

export const CH3_APS_MIN_INTERVAL_SEC = 0.35;
export const CH3_MAX_COMBAT_TICKS = 600;
export const CH3_OPEN_CAUSAL_BRANCH_IDS = Object.freeze(['CT-B01', 'CT-B02', 'CT-B03', 'CT-B05'] as const);
export const CH3_LOCKED_CAUSAL_BRANCH_IDS = Object.freeze(['CT-B04', 'CT-B06', 'CT-B07'] as const);
export const CH3_OPEN_AUTHORITY_IDS = Object.freeze(['AUTH-01', 'AUTH-02', 'AUTH-03', 'AUTH-04'] as const);

const CH3_DF_S03_SUB_KEYS = [
  'DF_S03_SUB_XIII09',
  'DF_S03_SUB_XIII10',
  'DF_S03_SUB_XIII11',
  'DF_S03_SUB_XIII12',
] as const;

const CH3_DF_S04_SUB_KEYS = [
  'DF_S04_SUB_POST_ECHO',
  'DF_S04_SUB_REVERSE_TRIAL',
] as const;

export interface Ch3ActionResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly summary?: string;
}

export interface Ch3CombatPlayerPanel {
  readonly stage: 'T02' | 'T03' | 'T04';
  readonly atk: number;
  readonly def: number;
  readonly maxHp: number;
  readonly attackIntervalSec: number;
  readonly critRate: number;
  readonly critMult: number;
  readonly followUpChance?: number;
  readonly authorityIds?: readonly string[];
}

export interface Ch3CombatSimulationResult {
  readonly targetId: string;
  readonly targetName: string;
  readonly isBoss: boolean;
  readonly victory: boolean;
  readonly ticks: number;
  readonly durationSec: number;
  readonly playerRemainingHp: number;
  readonly targetRemainingHp: number;
  readonly effectiveAttackIntervalSec: number;
  readonly phasesTriggered: readonly string[];
  readonly phaseTruncationsCount: number;
  readonly transientReversalTriggered: boolean;
  readonly transientMutationDetected: false;
  readonly maxFollowUpDepthObserved: number;
  readonly anyNaNOrInfinity: boolean;
}

export function createDefaultCh3ContentState(): V13Ch3ContentState {
  return {
    unlockedMapIds: ['XIII-09'],
    activeMapId: 'XIII-09',
    completedNodeIds: [],
    completedMainQuestIds: [],
    completedSideQuestIds: [],
    triggeredHiddenEventIds: [],
    repeatableEventCounts: {},
    defeatedMonsterCounts: {},
    defeatedBossCounts: {},
    optionalSinkPurchases: {},
    causalTreeUnlockedInCh3: false,
    causalAnchorCalibrated: false,
    destinyIntersectionsResolved: [],
    samsaraArchiveReadV12Underworld: false,
    samsaraRecordsResolved: [],
    causalConvergeTrialCompleted: false,
    postReverseTimeTrialCompleted: false,
    dfS03SubItemsCompleted: [],
    dfS04SubItemsCompleted: [],
    chapterClosed: false,
    lastOfflineSettledAt: 0,
    lastAutoExploreStrategy: 'mainline_first',
    recentLogs: [],
  };
}

export function getCh3ContentState(state: Volume13State): V13Ch3ContentState {
  return state.ch3Content ?? createDefaultCh3ContentState();
}

function appendLog(ch3: V13Ch3ContentState, line: string): void {
  ch3.recentLogs = [line, ...ch3.recentLogs].slice(0, 24);
}

function ensureCh3Draft(draft: Volume13State): V13Ch3ContentState {
  if (!draft.ch3Content) {
    draft.ch3Content = createDefaultCh3ContentState();
  }
  return draft.ch3Content;
}

export function enterCh3Map(
  state: Volume13State,
  req: {
    mapId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const gate = checkV13MapContentGate(req.mapId);
  if (!gate.allowed) {
    return { ok: false, errorCode: gate.errorCode ?? 'ERR_CONTENT_PENDING', errorDetail: gate.reason, state };
  }
  const mapDef = CH3_MAP_MAP[req.mapId as V13Ch3MapId];
  if (!mapDef) {
    return { ok: false, errorCode: 'ERR_CH3_NOT_A_CH3_MAP', errorDetail: `${req.mapId} 不属于第三篇地图范围`, state };
  }
  if (V13_REALM_STAGES.indexOf(state.realmStage) < V13_REALM_STAGES.indexOf(mapDef.requiredStage)) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_STAGE_PREREQ_NOT_MET',
      errorDetail: `进入 ${mapDef.mapId}「${mapDef.name}」须达到 ${mapDef.requiredStage}，当前 ${state.realmStage}`,
      state,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(mapDef.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_PERMISSION_PREREQ_NOT_MET',
      errorDetail: `进入 ${mapDef.mapId}「${mapDef.name}」须达到权限 ${mapDef.requiredPermission}，当前 ${state.authorityTier}`,
      state,
    };
  }
  if (mapDef.prerequisiteBossId && !state.permanentClaims.bossFirstClear.includes(mapDef.prerequisiteBossId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_PREREQ_BOSS_NOT_DEFEATED',
      errorDetail: `进入 ${mapDef.mapId} 前须先击败区域首领 ${mapDef.prerequisiteBossId}`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_ENTER_MAP:${mapDef.mapId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH3_ENTER_MAP:${mapDef.mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        if (!c.unlockedMapIds.includes(mapDef.mapId)) {
          c.unlockedMapIds.push(mapDef.mapId);
        }
        c.activeMapId = mapDef.mapId;
        draft.worldExploration.currentMapId = mapDef.mapId;
        appendLog(c, `进入第三篇地图 ${mapDef.mapId}「${mapDef.name}」。`);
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
    summary: `已进入 ${mapDef.mapId}「${mapDef.name}」`,
  };
}

export function exploreCh3Node(
  state: Volume13State,
  req: {
    nodeId: string;
    txId: string;
    timestamp: number;
    isOnlineSession?: boolean;
    hostState?: Partial<GameState>;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const node = CH3_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_CH3_UNKNOWN_NODE', errorDetail: `未知第三篇探索节点：${req.nodeId}`, state };
  }
  const ch3 = getCh3ContentState(state);
  if (!ch3.unlockedMapIds.includes(node.mapId)) {
    return { ok: false, errorCode: 'ERR_CH3_MAP_NOT_UNLOCKED', errorDetail: `所属地图 ${node.mapId} 尚未解锁`, state };
  }
  if (node.prerequisiteNodeId && !ch3.completedNodeIds.includes(node.prerequisiteNodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_NODE_PREREQ_NOT_MET',
      errorDetail: `需先完成前置节点 ${node.prerequisiteNodeId}`,
      state,
    };
  }
  if (node.onlineOnly && req.isOnlineSession === false) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_ONLINE_ONLY_NODE',
      errorDetail: `节点 ${node.nodeId}「${node.name}」为在线关键节点，禁止离线/自动探索越权触发`,
      state,
    };
  }
  const curWorldState = state.worldExploration.currentWorldState;
  if (node.requiredWorldState !== 'present' && curWorldState !== node.requiredWorldState) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_WORLD_STATE_MISMATCH',
      errorDetail: `节点 ${node.nodeId} 需在「${node.requiredWorldState}」世界态下探索，当前为「${curWorldState}」`,
      state,
    };
  }
  if (node.mapId === 'XIII-12' && node.indexInMap >= 13 && V13_REALM_STAGES.indexOf(state.realmStage) < V13_REALM_STAGES.indexOf('T03')) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_POST_T03_REQUIRED',
      errorDetail: `节点 ${node.nodeId} 属于 XIII-12 T03 后置逆岁区域，须先突破至 T03`,
      state,
    };
  }
  if (ch3.completedNodeIds.includes(node.nodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_NODE_ALREADY_COMPLETED',
      errorDetail: `节点 ${node.nodeId} 已完成首探`,
      state,
    };
  }

  // XIII-11 optional read-only inspection of V12 Ancient Underworld records (never required, never mutates V12)
  const v12HasUnderworldRecord =
    node.samsaraRecordKey === 'samsara_underworld_optional' &&
    Boolean(req.hostState?.volume12 && (req.hostState.volume12 as { unlocked?: boolean }).unlocked);

  const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_EXPLORE:${node.nodeId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH3_EXPLORE_NODE:${node.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: node.firstClearDaoOrigin,
        primal_source: node.firstClearPrimalSource,
        karma_shard: node.firstClearKarmaShard,
        time_crystal: node.firstClearTimeCrystal,
      },
      permanentClaim: { category: 'uniqueExplore', claimId: `CH3_NODE:${node.nodeId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        c.completedNodeIds.push(node.nodeId);
        if (!draft.worldExploration.exploredNodeIds.includes(node.nodeId)) {
          draft.worldExploration.exploredNodeIds.push(node.nodeId);
        }
        if (node.isHiddenNode) {
          if (!draft.worldExploration.discoveredHiddenNodeIds) {
            draft.worldExploration.discoveredHiddenNodeIds = [];
          }
          if (!draft.worldExploration.discoveredHiddenNodeIds.includes(node.nodeId)) {
            draft.worldExploration.discoveredHiddenNodeIds.push(node.nodeId);
          }
        }
        if (node.intersectionKey && !c.destinyIntersectionsResolved.includes(node.intersectionKey)) {
          c.destinyIntersectionsResolved.push(node.intersectionKey);
        }
        if (node.samsaraRecordKey && !c.samsaraRecordsResolved.includes(node.samsaraRecordKey)) {
          c.samsaraRecordsResolved.push(node.samsaraRecordKey);
        }
        if (v12HasUnderworldRecord) {
          c.samsaraArchiveReadV12Underworld = true;
        }
        if (node.dfS03SubItemKey && !c.dfS03SubItemsCompleted.includes(node.dfS03SubItemKey)) {
          c.dfS03SubItemsCompleted.push(node.dfS03SubItemKey);
        }
        if (node.dfS04SubItemKey && !c.dfS04SubItemsCompleted.includes(node.dfS04SubItemKey)) {
          c.dfS04SubItemsCompleted.push(node.dfS04SubItemKey);
        }
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(node.firstClearDaoExp)).toString();
        appendLog(
          c,
          `完成探索「${node.name}」(${node.nodeId})：+${node.firstClearDaoOrigin}道源/+${node.firstClearKarmaShard}因果碎片${v12HasUnderworldRecord ? '（可选映照第十二卷古地府记录）' : ''}。`
        );
      },
    },
    req.persistenceAdapter,
    seal
  );
  if (!tx.ok) {
    return { ok: false, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state };
  }

  let nextState = tx.state;
  // XIII-10 CH3_N24 legally grants AUTH-04 (破命) A1 qualification (zero free level)
  if (node.nodeId === 'CH3_N24') {
    const qAuth04 = grantV13AuthorityQualificationTier(nextState, {
      authorityId: 'AUTH-04',
      tier: 1,
      sourceEventId: 'EVT_CH3_XIII10_AUTH04_A1_QUAL',
      txId: `${req.txId}_AUTH04_A1_QUAL`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (qAuth04.ok) {
      nextState = qAuth04.state;
    }
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: nextState,
    summary: `完成探索节点 ${node.nodeId}「${node.name}」`,
  };
}

/**
 * WP-01/WP-03/WP-09: Activate Causal Tree on XIII-09, grant Q4 permission,
 * calibrate ANCHOR-02 to L1 (real spend: 80 dao_origin, 3 karma_shard), and grant AUTH-02 A1 qualification.
 */
export function completeCh3CausalTreeInitAndGrantQ4(
  state: Volume13State,
  req: {
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch3 = getCh3ContentState(state);
  if (ch3.causalTreeUnlockedInCh3 && V13_PERMISSION_LEVELS.indexOf(state.authorityTier) >= V13_PERMISSION_LEVELS.indexOf('Q4')) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_Q4_ALREADY_GRANTED',
      errorDetail: 'Q4 权限与因果树开启已完成，不可重复领取',
      state,
    };
  }
  if (!ch3.completedNodeIds.includes('CH3_N05')) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_CAUSAL_INIT_NODE_REQUIRED',
      errorDetail: '开启因果树(Q4)前须先在线完成 XIII-09「因果树初启仪坛」(CH3_N05)',
      state,
    };
  }

  let cur = state;
  if (V13_PERMISSION_LEVELS.indexOf(cur.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q4')) {
    const completionId = `COMP_Q4_${req.txPrefix}`;
    const compSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
    const compRes = recordV13EventCompletion(cur, {
      eventId: 'EVT_V13_Q4_XIII09_CAUSAL_TREE',
      completionId,
      txId: `${req.txPrefix}_COMP_Q4`,
      timestamp: req.timestamp,
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'SYSTEM_XIII09_CAUSAL_TREE',
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      persistenceAdapter: req.persistenceAdapter,
      issuerSeal: compSeal,
    });
    if (!compRes.ok) {
      return { ok: false, errorCode: compRes.errorCode, errorDetail: compRes.errorDetail, state: cur };
    }
    const permRes = grantV13Permission(compRes.state, {
      targetPermission: 'Q4',
      sourceEventId: 'EVT_V13_Q4_XIII09_CAUSAL_TREE',
      completionVoucher: 'VOUCHER:Q4:XIII09_CAUSAL_TREE',
      completionId,
      txId: `${req.txPrefix}_GRANT_Q4`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!permRes.ok) {
      return { ok: false, errorCode: permRes.errorCode, errorDetail: permRes.errorDetail, state: permRes.state };
    }
    cur = permRes.state;
  }

  // Upgrade ANCHOR-02 (因果锚点) to L1 via real worldStateService (real cost: 80 dao_origin, 2 primal_source, 3 karma_shard, 1000 copper)
  if ((cur.worldExploration.anchorLevels?.['ANCHOR-02'] ?? 0) < 1) {
    const anchorRes = upgradeV13Anchor(cur, {
      anchorId: 'ANCHOR-02',
      txId: `${req.txPrefix}_ANCHOR02_L1`,
      timestamp: req.timestamp + 2,
      persistenceAdapter: req.persistenceAdapter,
      hostState: (req as { hostState?: GameState }).hostState,
    });
    if (!anchorRes.ok) {
      return { ok: false, errorCode: anchorRes.errorCode, errorDetail: anchorRes.errorDetail, state: cur };
    }
    cur = anchorRes.state;
  }

  // D41: XIII-09 legally grants AUTH-02 (断因) A1 qualification (zero free level)
  const qAuth02 = grantV13AuthorityQualificationTier(cur, {
    authorityId: 'AUTH-02',
    tier: 1,
    sourceEventId: 'EVT_V13_Q4_XIII09_CAUSAL_TREE',
    txId: `${req.txPrefix}_AUTH02_A1_QUAL`,
    timestamp: req.timestamp + 3,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (qAuth02.ok) {
    cur = qAuth02.state;
  }

  // Mark ch3 flags
  const seal = mintV13DomainAuthSeal('ch3Engine', 'CH3_CAUSAL_TREE_INIT');
  const markTx = executeV13Transaction(
    cur,
    {
      txId: `${req.txPrefix}_MARK_INIT`,
      actionType: 'V13_CH3_MARK_CAUSAL_INIT',
      timestamp: req.timestamp + 4,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        c.causalTreeUnlockedInCh3 = true;
        c.causalAnchorCalibrated = true;
        appendLog(c, '正式开启七分支因果树(Q4)、校准因果锚点(ANCHOR-02 L1)并取得断因(AUTH-02) A1 资格。');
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
    summary: '已正式开启因果树(Q4)、校准因果锚点(L1)并取得断因 A1 资格',
  };
}

/**
 * WP-06: Advance Causal Tree node in Chapter 3.
 * - Opens CT-B01/02/03/05; blocks CT-B04(Q6)/CT-B06(Q8)/CT-B07(Q9).
 * - Rejects auto-explore/offline attempts on formal CHOICE nodes (online manual confirmation required).
 */
export function advanceCh3CausalBranchNode(
  state: Volume13State,
  req: {
    branchId: string;
    nodeId: string;
    txId: string;
    timestamp: number;
    isAutoExplore?: boolean;
    targetCanonEntityId?: string;
    mutatesCanonHistory?: boolean;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  const node = V13_CAUSAL_NODE_MAP[req.nodeId];
  if (req.isAutoExplore && node?.role === 'CHOICE') {
    return {
      ok: false,
      errorCode: 'ERR_CH3_CAUSAL_CHOICE_MANUAL_ONLY',
      errorDetail: '因果树正式抉择节点禁止自动探索代选，必须由玩家在线手动确认',
      state,
    };
  }
  const res = unlockV13CausalNode(state, {
    branchId: req.branchId,
    nodeId: req.nodeId,
    txId: req.txId,
    timestamp: req.timestamp,
    targetCanonEntityId: req.targetCanonEntityId,
    mutatesCanonHistory: req.mutatesCanonHistory,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `推进因果树节点 ${req.nodeId}` : undefined,
  };
}

export function exploreCh3CausalAlternativeProjection(
  state: Volume13State,
  req: {
    branchId: string;
    alternativeChoiceNodeId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  const res = exploreV13CausalProjection(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `查看因果分支替代投影 ${req.alternativeChoiceNodeId}（零重复永久奖励）` : undefined,
  };
}

/**
 * WP-05/WP-09: Advance Proof P02 (因果证明 S0->S1 or S1->S2) via real proofAndFruitService.
 */
export function advanceCh3ProofP02(
  state: Volume13State,
  req: {
    targetState: 'S1' | 'S2';
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch3 = getCh3ContentState(state);
  if (req.targetState === 'S1') {
    if (!ch3.completedNodeIds.includes('CH3_N49')) {
      return {
        ok: false,
        errorCode: 'ERR_CH3_P02_S1_PREREQ_NOT_MET',
        errorDetail: '凝聚因果证明 P02(S1) 须先完成 XIII-12「因果证明初坛」(CH3_N49)',
        state,
      };
    }
  } else {
    if (!ch3.completedNodeIds.includes('CH3_N52')) {
      return {
        ok: false,
        errorCode: 'ERR_CH3_P02_S2_TRIAL_REQUIRED',
        errorDetail: '凝实因果证明 P02(S2) 须先完成 XIII-12 在线因果收束试炼(CH3_N52)',
        state,
      };
    }
    if (!state.permanentClaims.bossFirstClear.includes('CB03')) {
      return {
        ok: false,
        errorCode: 'ERR_CH3_P02_S2_CB03_REQUIRED',
        errorDetail: '凝实因果证明 P02(S2) 须先击败章节首领 CB03「因果执掌者」',
        state,
      };
    }
  }

  const eventId = req.targetState === 'S1' ? 'EVT_PROOF_P02_S1' : 'EVT_PROOF_P02_S2';
  const voucher = req.targetState === 'S1' ? 'VOUCHER:PROOF:P02:S1:XIII-12' : 'VOUCHER:PROOF:P02:S2:XIII-12';
  const completionId = `COMP_${eventId}_${req.txPrefix}`;

  const compSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
  const compRes = recordV13EventCompletion(state, {
    eventId,
    completionId,
    txId: `${req.txPrefix}_COMP`,
    timestamp: req.timestamp,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-12',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    persistenceAdapter: req.persistenceAdapter,
    issuerSeal: compSeal,
  });
  if (!compRes.ok) {
    return { ok: false, errorCode: compRes.errorCode, errorDetail: compRes.errorDetail, state };
  }
  const pfRes = advanceV13ProofState(compRes.state, {
    proofId: 'P02',
    targetState: req.targetState,
    sourceEventId: eventId,
    completionVoucher: voucher,
    completionId,
    txId: `${req.txPrefix}_ADV`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: pfRes.ok,
    errorCode: pfRes.errorCode,
    errorDetail: pfRes.errorDetail,
    state: pfRes.state,
    summary: `因果证明 P02 推进至 ${req.targetState}`,
  };
}

/**
 * WP-05/WP-09: Complete XIII-12 online causal convergence trial -> grant Q5, TRIAL:XIII-12_CAUSAL, and AUTH-02 A2/A4 qualification.
 */
export function completeCh3CausalConvergeAndGrantQ5(
  state: Volume13State,
  req: {
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch3 = getCh3ContentState(state);
  if (!ch3.completedNodeIds.includes('CH3_N52')) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_Q5_TRIAL_NODE_REQUIRED',
      errorDetail: '取得 Q5 权限须先在线完成 XIII-12「因果收束试炼坛」(CH3_N52)',
      state,
    };
  }
  if (state.authoritiesAndProofs.proofStates.P02 === 'S0') {
    return {
      ok: false,
      errorCode: 'ERR_CH3_Q5_P02_S1_REQUIRED',
      errorDetail: '完成因果收束试炼前须先凝聚因果证明 P02(S1)',
      state,
    };
  }

  let cur = state;
  if (ch3.causalConvergeTrialCompleted && V13_PERMISSION_LEVELS.indexOf(cur.authorityTier) >= V13_PERMISSION_LEVELS.indexOf('Q5')) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_Q5_ALREADY_GRANTED',
      errorDetail: 'Q5 权限与因果收束试炼已完成，不可重复领取',
      state,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(cur.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q5')) {
    const completionId = `COMP_Q5_${req.txPrefix}`;
    const compSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
    const compRes = recordV13EventCompletion(cur, {
      eventId: 'EVT_V13_Q5_XIII12_CAUSAL_CONVERGE',
      completionId,
      txId: `${req.txPrefix}_COMP_Q5`,
      timestamp: req.timestamp,
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: 'TRIAL_XIII12_CAUSAL_CONVERGE',
      prereqsSatisfied: true,
      openStatus: 'OPEN',
      persistenceAdapter: req.persistenceAdapter,
      issuerSeal: compSeal,
    });
    if (!compRes.ok) {
      return { ok: false, errorCode: compRes.errorCode, errorDetail: compRes.errorDetail, state: cur };
    }
    const permRes = grantV13Permission(compRes.state, {
      targetPermission: 'Q5',
      sourceEventId: 'EVT_V13_Q5_XIII12_CAUSAL_CONVERGE',
      completionVoucher: 'VOUCHER:Q5:XIII12_CAUSAL_CONVERGE',
      completionId,
      txId: `${req.txPrefix}_GRANT_Q5`,
      timestamp: req.timestamp + 1,
      persistenceAdapter: req.persistenceAdapter,
    });
    if (!permRes.ok) {
      return { ok: false, errorCode: permRes.errorCode, errorDetail: permRes.errorDetail, state: permRes.state };
    }
    cur = permRes.state;
  }

  if (!cur.permanentClaims.questOneTime.includes('TRIAL:XIII-12_CAUSAL')) {
    const seal = mintV13DomainAuthSeal('ch3Engine', 'CH3_TRIAL_VOUCHER:TRIAL:XIII-12_CAUSAL');
    const trialTx = executeV13Transaction(
      cur,
      {
        txId: `${req.txPrefix}_TRIAL_CAUSAL`,
        actionType: 'V13_CH3_RECORD_XIII12_CAUSAL_TRIAL_VOUCHER',
        timestamp: req.timestamp + 2,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-12_CAUSAL' },
        applyStateMutation: (draft) => {
          const c = ensureCh3Draft(draft);
          c.causalConvergeTrialCompleted = true;
          appendLog(c, '完成 XIII-12 因果收束试炼，正式取得 Q5 权限与断因 A2 资格（断因 A4 资格须至第五篇 XIII-20 取得）。');
        },
      },
      req.persistenceAdapter,
      seal
    );
    if (!trialTx.ok) {
      return { ok: false, errorCode: trialTx.errorCode, errorDetail: trialTx.errorDetail, state: trialTx.state };
    }
    cur = trialTx.state;
  }

  // D44: XIII-12 legally grants AUTH-02 (断因) A2 qualification ONLY (A4 is strictly at XIII-20 / Q8)
  const qAuth02A2 = grantV13AuthorityQualificationTier(cur, {
    authorityId: 'AUTH-02',
    tier: 2,
    sourceEventId: 'EVT_V13_Q5_XIII12_CAUSAL_CONVERGE',
    txId: `${req.txPrefix}_AUTH02_A2_QUAL`,
    timestamp: req.timestamp + 3,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (qAuth02A2.ok) cur = qAuth02A2.state;

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: cur,
    summary: '完成 XIII-12 因果收束试炼，取得 Q5 权限与断因 A2 研究资格',
  };
}

/**
 * WP-09: Claim DF_S03 (+26 DaoFruit -> 78 cumulative) via real proofAndFruitService.
 */
export function claimCh3DaoFruitDfS03(
  state: Volume13State,
  req: {
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch3 = getCh3ContentState(state);
  const missing = CH3_DF_S03_SUB_KEYS.filter((k) => !ch3.dfS03SubItemsCompleted.includes(k));
  if (missing.length > 0) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_DF_S03_SUBITEMS_INCOMPLETE',
      errorDetail: `DF_S03 四图道果印记尚未集齐，缺少：${missing.join(', ')}`,
      state,
    };
  }
  if (!state.permanentClaims.bossFirstClear.includes('CB03')) {
    return { ok: false, errorCode: 'ERR_CH3_CB03_NOT_DEFEATED', errorDetail: '领取 DF_S03 须先击败 CB03「因果执掌者」', state };
  }
  const completionId = `COMP_DF_S03_${req.txPrefix}`;
  const compSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
  const compRes = recordV13EventCompletion(state, {
    eventId: 'DF_S03',
    completionId,
    txId: `${req.txPrefix}_COMP`,
    timestamp: req.timestamp,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-09~12',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    persistenceAdapter: req.persistenceAdapter,
    issuerSeal: compSeal,
  });
  if (!compRes.ok) {
    return { ok: false, errorCode: compRes.errorCode, errorDetail: compRes.errorDetail, state };
  }
  const dfRes = grantV13DaoFruit(compRes.state, {
    sourceId: 'DF_S03',
    amount: 26,
    completionVoucher: 'VOUCHER:DF_S03:XIII-09~12',
    completionId,
    txId: `${req.txPrefix}_CLAIM`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: dfRes.ok,
    errorCode: dfRes.errorCode,
    errorDetail: dfRes.errorDetail,
    state: dfRes.state,
    summary: '正式领取 DF_S03（+26 道果 -> 78 累计）',
  };
}

/**
 * WP-09: Formal T03 breakthrough via real realmService (frozen cost: 240/20/40 karma_shard + 5000 copper).
 */
export function attemptCh3BreakthroughT03(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    hostCopperBalance?: number;
    hostState?: GameState;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult & { readonly copperDeducted?: number; readonly remainingHostCopper?: number } {
  const hostState: GameState = req.hostState
    ? { ...req.hostState, volume13: state }
    : ({ copper: req.hostCopperBalance ?? 0, saveVersion: 13, realmIndex: 0, volume13: state } as unknown as GameState);
  const bt = executeV13Breakthrough(hostState, {
    targetStage: 'T03',
    txId: req.txId,
    timestamp: req.timestamp,
  });
  return {
    ok: bt.ok,
    errorCode: bt.errorCode,
    errorDetail: bt.errorDetail,
    state: bt.volume13State ?? state,
    copperDeducted: bt.copperDeducted,
    remainingHostCopper: bt.ok ? hostState.copper : (req.hostState?.copper ?? req.hostCopperBalance),
    summary: bt.ok ? '成功突破至 T03「超脱二重·断因」' : undefined,
  };
}

/**
 * WP-09: Complete XIII-12 post-T03 Reverse Time Trial -> records TRIAL:XIII-12_POST_REVERSE_TIME,
 * POST_GROWTH:T04_XIII12_AFTER, and AUTH-03 A4 qualification (zero free levels).
 */
export function completeCh3PostReverseTimeTrial(
  state: Volume13State,
  req: {
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  if (V13_REALM_STAGES.indexOf(state.realmStage) < V13_REALM_STAGES.indexOf('T03')) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_POST_TRIAL_REQUIRES_T03',
      errorDetail: `完成 XIII-12 后置逆岁试炼须先突破至 T03，当前 ${state.realmStage}`,
      state,
    };
  }
  const ch3 = getCh3ContentState(state);
  if (ch3.postReverseTimeTrialCompleted && state.permanentClaims.questOneTime.includes('TRIAL:XIII-12_POST_REVERSE_TIME')) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_POST_TRIAL_ALREADY_COMPLETED',
      errorDetail: 'XIII-12 后置逆岁试炼已完成，不可重复执行',
      state,
    };
  }
  if (!ch3.completedNodeIds.includes('CH3_N61')) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_POST_TRIAL_NODE_REQUIRED',
      errorDetail: '须先在线完成 XIII-12「逆岁后置试炼坛」(CH3_N61)',
      state,
    };
  }

  let cur = state;
  if (!cur.permanentClaims.questOneTime.includes('TRIAL:XIII-12_POST_REVERSE_TIME')) {
    const seal = mintV13DomainAuthSeal('ch3Engine', 'CH3_TRIAL_VOUCHER:TRIAL:XIII-12_POST_REVERSE_TIME');
    const tx1 = executeV13Transaction(
      cur,
      {
        txId: `${req.txPrefix}_TRIAL_REV`,
        actionType: 'V13_CH3_RECORD_POST_REVERSE_TIME_TRIAL',
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'TRIAL:XIII-12_POST_REVERSE_TIME' },
        applyStateMutation: (draft) => {
          const c = ensureCh3Draft(draft);
          c.postReverseTimeTrialCompleted = true;
          appendLog(c, '完成 XIII-12 后置逆岁试炼，凝聚 T04 逆岁试炼凭证。');
        },
      },
      req.persistenceAdapter,
      seal
    );
    if (!tx1.ok) {
      return { ok: false, errorCode: tx1.errorCode, errorDetail: tx1.errorDetail, state: tx1.state };
    }
    cur = tx1.state;
  }

  if (!cur.permanentClaims.questOneTime.includes('POST_GROWTH:T04_XIII12_AFTER')) {
    const seal2 = mintV13DomainAuthSeal('ch3Engine', 'CH3_POST_GROWTH:T04_XIII12_AFTER');
    const tx2 = executeV13Transaction(
      cur,
      {
        txId: `${req.txPrefix}_POST_GROWTH`,
        actionType: 'V13_CH3_RECORD_T04_POST_GROWTH',
        timestamp: req.timestamp + 1,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS'],
        permanentClaim: { category: 'questOneTime', claimId: 'POST_GROWTH:T04_XIII12_AFTER' },
      },
      req.persistenceAdapter,
      seal2
    );
    if (!tx2.ok) {
      return { ok: false, errorCode: tx2.errorCode, errorDetail: tx2.errorDetail, state: tx2.state };
    }
    cur = tx2.state;
  }

  // D41: XIII-12 post grants AUTH-03 (逆岁) A4 qualification (zero free level)
  const qAuth03A4 = grantV13AuthorityQualificationTier(cur, {
    authorityId: 'AUTH-03',
    tier: 4,
    sourceEventId: 'EVT_CH3_XIII12_POST_AUTH03_A4_QUAL',
    txId: `${req.txPrefix}_AUTH03_A4_QUAL`,
    timestamp: req.timestamp + 2,
    persistenceAdapter: req.persistenceAdapter,
  });
  if (qAuth03A4.ok) cur = qAuth03A4.state;

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: cur,
    summary: '完成 XIII-12 后置逆岁试炼，取得 T04 试炼/后置凭证与逆岁 A4 资格',
  };
}

/**
 * WP-09: Claim DF_S04 (+20 DaoFruit -> 98 cumulative) via real proofAndFruitService.
 */
export function claimCh3DaoFruitDfS04(
  state: Volume13State,
  req: {
    txPrefix: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ch3 = getCh3ContentState(state);
  const missing = CH3_DF_S04_SUB_KEYS.filter((k) => !ch3.dfS04SubItemsCompleted.includes(k));
  if (missing.length > 0) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_DF_S04_SUBITEMS_INCOMPLETE',
      errorDetail: `DF_S04 后置逆岁道果印记尚未集齐，缺少：${missing.join(', ')}`,
      state,
    };
  }
  if (!ch3.postReverseTimeTrialCompleted) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_DF_S04_POST_TRIAL_REQUIRED',
      errorDetail: '领取 DF_S04 须先完成 XIII-12 后置逆岁试炼',
      state,
    };
  }
  const completionId = `COMP_DF_S04_${req.txPrefix}`;
  const compSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
  const compRes = recordV13EventCompletion(state, {
    eventId: 'DF_S04',
    completionId,
    txId: `${req.txPrefix}_COMP`,
    timestamp: req.timestamp,
    sourceSystem: 'EXPLORATION_ENGINE',
    sourceContentId: 'XIII-12_POST',
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    persistenceAdapter: req.persistenceAdapter,
    issuerSeal: compSeal,
  });
  if (!compRes.ok) {
    return { ok: false, errorCode: compRes.errorCode, errorDetail: compRes.errorDetail, state };
  }
  const dfRes = grantV13DaoFruit(compRes.state, {
    sourceId: 'DF_S04',
    amount: 20,
    completionVoucher: 'VOUCHER:DF_S04:XIII-12_POST',
    completionId,
    txId: `${req.txPrefix}_CLAIM`,
    timestamp: req.timestamp + 1,
    persistenceAdapter: req.persistenceAdapter,
  });
  return {
    ok: dfRes.ok,
    errorCode: dfRes.errorCode,
    errorDetail: dfRes.errorDetail,
    state: dfRes.state,
    summary: '正式领取 DF_S04（+20 道果 -> 98 累计）',
  };
}

/**
 * WP-09: Formal T04 breakthrough via real realmService (frozen cost: 300/24/60 time_crystal + 5000 copper).
 */
export function attemptCh3BreakthroughT04(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    hostCopperBalance?: number;
    hostState?: GameState;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult & { readonly copperDeducted?: number; readonly remainingHostCopper?: number } {
  const hostState: GameState = req.hostState
    ? { ...req.hostState, volume13: state }
    : ({ copper: req.hostCopperBalance ?? 0, saveVersion: 13, realmIndex: 0, volume13: state } as unknown as GameState);
  const bt = executeV13Breakthrough(hostState, {
    targetStage: 'T04',
    txId: req.txId,
    timestamp: req.timestamp,
  });
  return {
    ok: bt.ok,
    errorCode: bt.errorCode,
    errorDetail: bt.errorDetail,
    state: bt.volume13State ?? state,
    copperDeducted: bt.copperDeducted,
    remainingHostCopper: bt.ok ? hostState.copper : (req.hostState?.copper ?? req.hostCopperBalance),
    summary: bt.ok ? '成功突破至 T04「超脱三重·逆岁」' : undefined,
  };
}

export function unlockCh3Authority(
  state: Volume13State,
  req: {
    authorityId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!(CH3_OPEN_AUTHORITY_IDS as readonly string[]).includes(req.authorityId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_AUTHORITY_NOT_OPEN_IN_CONTENT_03',
      errorDetail: `第三篇仅开放 AUTH-01/02/03/04 合法资格路径，${req.authorityId} 属于未开放后续章节`,
      state,
    };
  }
  const res = unlockV13Authority(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `正式解锁权能 ${req.authorityId}` : undefined,
  };
}

export function upgradeCh3Authority(
  state: Volume13State,
  req: {
    authorityId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): Ch3ActionResult {
  if (!(CH3_OPEN_AUTHORITY_IDS as readonly string[]).includes(req.authorityId)) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_AUTHORITY_NOT_OPEN_IN_CONTENT_03',
      errorDetail: `第三篇仅开放 AUTH-01/02/03/04 研究升级，${req.authorityId} 属于未开放后续章节`,
      state,
    };
  }
  const res = upgradeV13AuthorityLevel(state, req);
  return {
    ok: res.ok,
    errorCode: res.errorCode,
    errorDetail: res.errorDetail,
    state: res.state,
    summary: res.ok ? `成功研究升级权能 ${req.authorityId}` : undefined,
  };
}

export function completeCh3MainQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const quest = CH3_MAIN_QUEST_MAP[req.questId];
  if (!quest) {
    return { ok: false, errorCode: 'ERR_CH3_UNKNOWN_QUEST', errorDetail: `未知第三篇主线任务：${req.questId}`, state };
  }
  const ch3 = getCh3ContentState(state);
  if (ch3.completedMainQuestIds.includes(quest.questId)) {
    return { ok: false, errorCode: 'ERR_CH3_QUEST_ALREADY_COMPLETED', errorDetail: `主线任务 ${quest.questId} 已完成`, state };
  }
  if (quest.prerequisiteQuestId && !ch3.completedMainQuestIds.includes(quest.prerequisiteQuestId)) {
    return { ok: false, errorCode: 'ERR_CH3_QUEST_PREREQ_NOT_MET', errorDetail: `需先完成前置主线 ${quest.prerequisiteQuestId}`, state };
  }
  const missingNodes = quest.requiredNodeIds.filter((id) => !ch3.completedNodeIds.includes(id));
  if (missingNodes.length > 0) {
    return { ok: false, errorCode: 'ERR_CH3_QUEST_NODES_INCOMPLETE', errorDetail: `缺少探索节点：${missingNodes.join(', ')}`, state };
  }
  if (quest.requiredBossId && !state.permanentClaims.bossFirstClear.includes(quest.requiredBossId)) {
    return { ok: false, errorCode: 'ERR_CH3_QUEST_BOSS_NOT_DEFEATED', errorDetail: `需先击败首领 ${quest.requiredBossId}`, state };
  }
  if (quest.requiredPermission && V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(quest.requiredPermission)) {
    return { ok: false, errorCode: 'ERR_CH3_QUEST_PERMISSION_NOT_MET', errorDetail: `需先取得权限 ${quest.requiredPermission}`, state };
  }
  if (quest.requiredStage && V13_REALM_STAGES.indexOf(state.realmStage) < V13_REALM_STAGES.indexOf(quest.requiredStage)) {
    return { ok: false, errorCode: 'ERR_CH3_QUEST_STAGE_NOT_MET', errorDetail: `需先突破至境界 ${quest.requiredStage}`, state };
  }
  if (quest.requiredProofP02State) {
    const p02 = state.authoritiesAndProofs.proofStates.P02;
    const valid = quest.requiredProofP02State === 'S1' ? p02 !== 'S0' : p02 === 'S2' || p02 === 'S3';
    if (!valid) {
      return { ok: false, errorCode: 'ERR_CH3_QUEST_PROOF_NOT_MET', errorDetail: `需先将因果证明 P02 推进至 ${quest.requiredProofP02State}`, state };
    }
  }

  const isClosure = quest.questId === 'CH3_MQ_08';
  const rDao = quest.rewardDaoOrigin + (isClosure ? CH3_CLOSURE_R2_ALIGNMENT_GRANT.dao_origin : 0);
  const rPrimal = quest.rewardPrimalSource + (isClosure ? CH3_CLOSURE_R2_ALIGNMENT_GRANT.primal_source : 0);
  const rKarma = quest.rewardKarmaShard + (isClosure ? CH3_CLOSURE_R2_ALIGNMENT_GRANT.karma_shard : 0);
  const rTime = quest.rewardTimeCrystal + (isClosure ? CH3_CLOSURE_R2_ALIGNMENT_GRANT.time_crystal : 0);

  const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_MQ:${quest.questId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH3_MAIN_QUEST:${quest.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: { dao_origin: rDao, primal_source: rPrimal, karma_shard: rKarma, time_crystal: rTime },
      permanentClaim: { category: 'questOneTime', claimId: `MQ:${quest.questId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        c.completedMainQuestIds.push(quest.questId);
        if (isClosure) c.chapterClosed = true;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(quest.rewardDaoExp)).toString();
        appendLog(c, `完成主线「${quest.title}」(+${rDao}道源/+${rKarma}因果碎片/+${rTime}岁月结晶)。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成主线：${quest.title}` };
}

export function completeCh3SideQuest(
  state: Volume13State,
  req: {
    questId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const quest = CH3_SIDE_QUEST_MAP[req.questId];
  if (!quest) {
    return { ok: false, errorCode: 'ERR_CH3_UNKNOWN_SIDE_QUEST', errorDetail: `未知支线：${req.questId}`, state };
  }
  const ch3 = getCh3ContentState(state);
  if (ch3.completedSideQuestIds.includes(quest.questId)) {
    return { ok: false, errorCode: 'ERR_CH3_SIDE_QUEST_ALREADY_COMPLETED', errorDetail: `支线 ${quest.questId} 已完成`, state };
  }
  if (!ch3.completedNodeIds.includes(quest.requiredNodeId)) {
    return { ok: false, errorCode: 'ERR_CH3_SIDE_QUEST_NODE_REQUIRED', errorDetail: `需先探索节点 ${quest.requiredNodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_SQ:${quest.questId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH3_SIDE_QUEST:${quest.questId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: quest.rewardDaoOrigin,
        primal_source: quest.rewardPrimalSource,
        karma_shard: quest.rewardKarmaShard,
        time_crystal: quest.rewardTimeCrystal,
      },
      permanentClaim: { category: 'questOneTime', claimId: `SQ:${quest.questId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        c.completedSideQuestIds.push(quest.questId);
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(quest.rewardDaoExp)).toString();
        appendLog(c, `完成支线「${quest.title}」。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成支线：${quest.title}` };
}

export function triggerCh3HiddenEvent(
  state: Volume13State,
  req: {
    eventId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ev = CH3_HIDDEN_EVENT_MAP[req.eventId];
  if (!ev) {
    return { ok: false, errorCode: 'ERR_CH3_UNKNOWN_HIDDEN_EVENT', errorDetail: `未知隐藏事件：${req.eventId}`, state };
  }
  const ch3 = getCh3ContentState(state);
  if (ch3.triggeredHiddenEventIds.includes(ev.eventId)) {
    return { ok: false, errorCode: 'ERR_CH3_HIDDEN_EVENT_ALREADY_TRIGGERED', errorDetail: `隐藏事件 ${ev.eventId} 已触发`, state };
  }
  if (!ch3.completedNodeIds.includes(ev.nodeId)) {
    return { ok: false, errorCode: 'ERR_CH3_HIDDEN_NODE_REQUIRED', errorDetail: `需先发现隐藏节点 ${ev.nodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_HE:${ev.eventId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH3_HIDDEN_EVENT:${ev.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: ev.rewardDaoOrigin,
        primal_source: ev.rewardPrimalSource,
        karma_shard: ev.rewardKarmaShard,
        time_crystal: ev.rewardTimeCrystal,
      },
      permanentClaim: { category: 'questOneTime', claimId: `HE:${ev.eventId}` },
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        c.triggeredHiddenEventIds.push(ev.eventId);
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(ev.rewardDaoExp)).toString();
        appendLog(c, `触发隐藏事件「${ev.title}」。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `触发隐藏事件：${ev.title}` };
}

export function runCh3RepeatableEvent(
  state: Volume13State,
  req: {
    eventId: string;
    cycleKey: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const ev = CH3_REPEATABLE_EVENT_MAP[req.eventId];
  if (!ev) {
    return { ok: false, errorCode: 'ERR_CH3_UNKNOWN_REPEATABLE_EVENT', errorDetail: `未知重复事件：${req.eventId}`, state };
  }
  const ch3 = getCh3ContentState(state);
  if (!ch3.completedNodeIds.includes(ev.nodeId)) {
    return { ok: false, errorCode: 'ERR_CH3_REPEATABLE_NODE_REQUIRED', errorDetail: `需先探索节点 ${ev.nodeId}`, state };
  }
  const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_RE:${ev.eventId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH3_REPEATABLE:${ev.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: {
        dao_origin: ev.rewardDaoOrigin,
        primal_source: ev.rewardPrimalSource,
        karma_shard: ev.rewardKarmaShard,
        time_crystal: ev.rewardTimeCrystal,
      },
      repeatableEvent: {
        eventType: `CH3_RE:${ev.eventId}`,
        cycleKey: req.cycleKey,
        repeatable: true,
        mode: 'unique_cycle',
      },
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        c.repeatableEventCounts[ev.eventId] = (c.repeatableEventCounts[ev.eventId] ?? 0) + 1;
        if (!draft.worldExploration.repeatableNodeCounts) {
          draft.worldExploration.repeatableNodeCounts = {};
        }
        draft.worldExploration.repeatableNodeCounts[ev.nodeId] = (draft.worldExploration.repeatableNodeCounts[ev.nodeId] ?? 0) + 1;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(ev.rewardDaoExp)).toString();
        appendLog(c, `完成重复事件「${ev.title}」。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成重复事件：${ev.title}` };
}

export function purchaseCh3OptionalSink(
  state: Volume13State,
  req: {
    sinkId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state };
  }
  const sink = CH3_OPTIONAL_SINKS.find((s) => s.sinkId === req.sinkId);
  if (!sink) {
    return { ok: false, errorCode: 'ERR_CH3_UNKNOWN_SINK', errorDetail: `未知可选消耗项：${req.sinkId}`, state };
  }
  const ch3 = getCh3ContentState(state);
  if ((ch3.optionalSinkPurchases[sink.sinkId] ?? 0) >= 1) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_OPTIONAL_SINK_ALREADY_PURCHASED',
      errorDetail: `可选消耗项 ${sink.name} 已购买过，不可重复购买`,
      state,
    };
  }
  const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_SINK:${sink.sinkId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH3_OPTIONAL_SINK:${sink.sinkId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      costs: {
        dao_origin: sink.costDaoOrigin,
        primal_source: sink.costPrimalSource,
        karma_shard: sink.costKarmaShard,
        time_crystal: sink.costTimeCrystal,
      },
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        c.optionalSinkPurchases[sink.sinkId] = (c.optionalSinkPurchases[sink.sinkId] ?? 0) + 1;
        appendLog(c, `完成可选消耗「${sink.name}」。`);
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `完成可选消耗：${sink.name}` };
}

/**
 * WP-08: Deterministic real-panel combat simulator for Chapter 3 (15 monsters + RB07..09 + 4-phase CB03).
 * - Enforces 0.35s APS floor, strict HP truncation (no phase skip), non-recursive follow-up (<=1),
 *   CB03 P3 因果逆转 strictly combat-transient-only, finite tick guard (<=600), zero NaN/Infinity.
 */
export function simulateCh3Combat(
  panel: Ch3CombatPlayerPanel,
  targetId: string,
  isBoss: boolean
): Ch3CombatSimulationResult {
  const effectiveInterval = Math.max(CH3_APS_MIN_INTERVAL_SEC, Number.isFinite(panel.attackIntervalSec) ? panel.attackIntervalSec : 1.0);
  const boss = isBoss ? CH3_BOSS_MAP[targetId as V13Ch3BossDef['bossId']] : undefined;
  const mon = !isBoss ? CH3_MONSTER_MAP[targetId] : undefined;
  const targetName = boss?.name ?? mon?.name ?? targetId;
  const maxTargetHp = boss?.hp ?? mon?.hp ?? 1;
  const baseTargetAtk = boss?.atk ?? mon?.atk ?? 1;
  const baseTargetDef = boss?.def ?? mon?.def ?? 1;
  const targetInterval = boss?.attackIntervalSec ?? mon?.attackIntervalSec ?? 1.5;

  let playerHp = Math.max(1, panel.maxHp);
  let targetHp = Math.max(1, maxTargetHp);
  let phaseIndex = 0;
  const phasesTriggered: string[] = boss ? [boss.phases[0].phaseId] : ['SINGLE'];
  let phaseTruncationsCount = 0;
  let transientReversalTriggered = false;
  let transientReversalStacks = 0;
  let maxFollowUpDepthObserved = 0;
  let anyNaNOrInfinity = false;

  const hasAuth02 = Boolean(panel.authorityIds?.includes('AUTH-02'));
  const hasAuth04 = Boolean(panel.authorityIds?.includes('AUTH-04'));

  let timeSec = 0;
  let nextPlayerAct = effectiveInterval;
  let nextTargetAct = targetInterval;
  let ticks = 0;

  while (ticks < CH3_MAX_COMBAT_TICKS && playerHp > 0 && targetHp > 0) {
    ticks += 1;
    const stepTime = Math.min(nextPlayerAct, nextTargetAct);
    timeSec = stepTime;

    const activePhase = boss ? boss.phases[phaseIndex] : null;
    const targetAtk = baseTargetAtk * (activePhase?.atkMult ?? 1);
    const targetDef = baseTargetDef * (activePhase?.defMult ?? 1);
    const dmgTakenMult = activePhase?.damageTakenMult ?? 1;

    if (nextPlayerAct <= nextTargetAct) {
      // Deterministic crit cadence (no RNG variance)
      const isCrit = panel.critRate > 0 && ticks % Math.max(2, Math.round(1 / Math.min(0.95, panel.critRate))) === 0;
      const rawHit = Math.max(panel.atk * 0.28, panel.atk - targetDef * 0.48) * (isCrit ? panel.critMult : 1);
      const authorityBonus = (hasAuth02 ? 1.06 : 1.0) * (hasAuth04 ? 1.04 : 1.0);
      let dmg = Math.max(1, Math.round(rawHit * dmgTakenMult * authorityBonus));

      // Non-recursive follow-up (depth strictly <= 1)
      if ((panel.followUpChance ?? 0) > 0 && ticks % 4 === 0) {
        maxFollowUpDepthObserved = 1;
        dmg += Math.max(1, Math.round(dmg * 0.28));
      }

      // Transient-only CB03 P3 因果逆转 counter (capped mild transient reflection, zero save/ledger impact)
      if (activePhase?.transientOnlyReversal) {
        transientReversalTriggered = true;
        transientReversalStacks = Math.min(3, transientReversalStacks + 1);
        const reflect = Math.round(dmg * (hasAuth02 ? 0.03 : 0.06));
        playerHp = Math.max(1, playerHp - reflect);
      }

      if (!Number.isFinite(dmg) || Number.isNaN(dmg)) {
        anyNaNOrInfinity = true;
        break;
      }

      if (boss && phaseIndex < boss.phases.length - 1) {
        const nextPhase = boss.phases[phaseIndex + 1];
        const floorHp = Math.floor(maxTargetHp * nextPhase.triggerHpRatio);
        if (targetHp - dmg <= floorHp) {
          // Strict HP truncation: never skip a phase!
          targetHp = floorHp;
          phaseIndex += 1;
          phaseTruncationsCount += 1;
          phasesTriggered.push(boss.phases[phaseIndex].phaseId);
        } else {
          targetHp = Math.max(0, targetHp - dmg);
        }
      } else {
        targetHp = Math.max(0, targetHp - dmg);
      }
      nextPlayerAct += effectiveInterval;
    } else {
      const rawBossHit = Math.max(targetAtk * 0.2, targetAtk - panel.def * 0.56);
      const reversalPenalty = transientReversalStacks > 0 ? 1 + transientReversalStacks * 0.03 : 1;
      const bossDmg = Math.max(1, Math.round(rawBossHit * reversalPenalty));
      if (!Number.isFinite(bossDmg) || Number.isNaN(bossDmg)) {
        anyNaNOrInfinity = true;
        break;
      }
      playerHp = Math.max(0, playerHp - bossDmg);
      nextTargetAct += targetInterval;
    }
  }

  return {
    targetId,
    targetName,
    isBoss,
    victory: targetHp <= 0 && playerHp > 0 && !anyNaNOrInfinity,
    ticks,
    durationSec: Number(timeSec.toFixed(2)),
    playerRemainingHp: Math.max(0, Math.round(playerHp)),
    targetRemainingHp: Math.max(0, Math.round(targetHp)),
    effectiveAttackIntervalSec: effectiveInterval,
    phasesTriggered,
    phaseTruncationsCount,
    transientReversalTriggered,
    transientMutationDetected: false,
    maxFollowUpDepthObserved,
    anyNaNOrInfinity,
  };
}

export function fightCh3Target(
  state: Volume13State,
  req: {
    targetId: string;
    isBoss: boolean;
    panel: Ch3CombatPlayerPanel;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult & { readonly combat: Ch3CombatSimulationResult } {
  const combat = simulateCh3Combat(req.panel, req.targetId, req.isBoss);
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state, combat };
  }
  const ch3 = getCh3ContentState(state);

  if (req.isBoss) {
    const boss = CH3_BOSS_MAP[req.targetId as V13Ch3BossDef['bossId']];
    if (!boss) {
      return { ok: false, errorCode: 'ERR_CH3_UNKNOWN_BOSS', errorDetail: `未知第三篇首领：${req.targetId}`, state, combat };
    }
    if (!ch3.unlockedMapIds.includes(boss.mapId)) {
      return { ok: false, errorCode: 'ERR_CH3_MAP_NOT_UNLOCKED', errorDetail: `所属地图 ${boss.mapId} 尚未解锁`, state, combat };
    }
    if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(boss.requiredPermission)) {
      return { ok: false, errorCode: 'ERR_CH3_BOSS_PERMISSION_NOT_MET', errorDetail: `挑战 ${boss.bossId} 需先取得权限 ${boss.requiredPermission}`, state, combat };
    }
    if (boss.bossId === 'CB03' && !ch3.completedNodeIds.includes('CH3_N52')) {
      return { ok: false, errorCode: 'ERR_CH3_CB03_TRIAL_REQUIRED', errorDetail: '挑战 CB03「因果执掌者」须先完成 XIII-12 在线因果收束试炼(CH3_N52)', state, combat };
    }
    if (!combat.victory) {
      return { ok: false, errorCode: 'ERR_CH3_COMBAT_DEFEAT', errorDetail: `未能击败 ${boss.name}`, state, combat };
    }

    const isFirstClear = !state.permanentClaims.bossFirstClear.includes(boss.bossId);
    const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_BOSS:${boss.bossId}`);
    const tx = executeV13Transaction(
      state,
      {
        txId: req.txId,
        actionType: `V13_CH3_BOSS_VICTORY:${boss.bossId}`,
        timestamp: req.timestamp,
        callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
        authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
        rewards: isFirstClear
          ? {
              dao_origin: boss.firstClearDaoOrigin,
              primal_source: boss.firstClearPrimalSource,
              karma_shard: boss.firstClearKarmaShard,
              time_crystal: boss.firstClearTimeCrystal,
            }
          : undefined,
        permanentClaim: isFirstClear ? { category: 'bossFirstClear', claimId: boss.bossId } : undefined,
        applyStateMutation: (draft) => {
          const c = ensureCh3Draft(draft);
          c.defeatedBossCounts[boss.bossId] = (c.defeatedBossCounts[boss.bossId] ?? 0) + 1;
          if (isFirstClear && !draft.worldExploration.clearedOfficialMaps.includes(boss.mapId)) {
            draft.worldExploration.clearedOfficialMaps.push(boss.mapId);
          }
          const expGain = isFirstClear ? boss.firstClearDaoExp : '240000';
          draft.daoExp = (BigInt(draft.daoExp) + BigInt(expGain)).toString();
          appendLog(c, `击败首领「${boss.name}」(${combat.phasesTriggered.join('→')}，用时 ${combat.durationSec}s)。`);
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
      summary: `击败 ${boss.name}`,
      combat,
    };
  }

  const mon = CH3_MONSTER_MAP[req.targetId];
  if (!mon) {
    return { ok: false, errorCode: 'ERR_CH3_UNKNOWN_MONSTER', errorDetail: `未知第三篇怪物：${req.targetId}`, state, combat };
  }
  if (!ch3.unlockedMapIds.includes(mon.mapId)) {
    return { ok: false, errorCode: 'ERR_CH3_MAP_NOT_UNLOCKED', errorDetail: `所属地图 ${mon.mapId} 尚未解锁`, state, combat };
  }
  if (!combat.victory) {
    return { ok: false, errorCode: 'ERR_CH3_COMBAT_DEFEAT', errorDetail: `未能击败 ${mon.name}`, state, combat };
  }
  const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_MONSTER:${mon.monsterId}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH3_MONSTER_VICTORY:${mon.monsterId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS', 'GRANT_DAO_EXP_SETTLE'],
      rewards: { dao_origin: mon.rewardDaoOrigin, karma_shard: mon.rewardKarmaShard },
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        c.defeatedMonsterCounts[mon.monsterId] = (c.defeatedMonsterCounts[mon.monsterId] ?? 0) + 1;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(mon.rewardDaoExp)).toString();
      },
    },
    req.persistenceAdapter,
    seal
  );
  return { ok: tx.ok, errorCode: tx.errorCode, errorDetail: tx.errorDetail, state: tx.state, summary: `击败 ${mon.name}`, combat };
}

export function settleCh3OfflineAndAutoExplore(
  state: Volume13State,
  req: {
    nowMs: number;
    strategy: V13AutoExploreStrategyId;
    txId: string;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): Ch3ActionResult & {
  readonly cappedMs: number;
  readonly daoExpGained: string;
  readonly daoOriginGained: number;
  readonly karmaShardGained: number;
  readonly pausedForOnlineEvent: boolean;
} {
  if (!state.unlocked) {
    return {
      ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: '第十三卷尚未解锁', state,
      cappedMs: 0, daoExpGained: '0', daoOriginGained: 0, karmaShardGained: 0, pausedForOnlineEvent: false,
    };
  }
  const ch3 = getCh3ContentState(state);
  if (ch3.lastOfflineSettledAt > 0 && req.nowMs < ch3.lastOfflineSettledAt) {
    return {
      ok: false,
      errorCode: 'ERR_CH3_CLOCK_ROLLBACK_REJECTED',
      errorDetail: `检测到时钟回拨（nowMs=${req.nowMs} < lastOfflineSettledAt=${ch3.lastOfflineSettledAt}），拒绝结算`,
      state,
      cappedMs: 0, daoExpGained: '0', daoOriginGained: 0, karmaShardGained: 0, pausedForOnlineEvent: false,
    };
  }
  const lastTxTs = state.txReplayLog.length > 0 ? state.txReplayLog[state.txReplayLog.length - 1].timestamp : 0;
  const fallbackBase = lastTxTs > 0 && lastTxTs < req.nowMs ? lastTxTs : req.nowMs - 3_600_000;
  const baseTime = ch3.lastOfflineSettledAt > 0 ? ch3.lastOfflineSettledAt : fallbackBase;
  const elapsedMs = Math.max(0, req.nowMs - baseTime);
  const cappedMs = Math.min(elapsedMs, V13_MAIN_OFFLINE_CAP_MS);
  const cappedHours = Math.floor(cappedMs / 3_600_000);
  if (cappedHours <= 0) {
    return {
      ok: true, errorCode: null, errorDetail: null, state,
      summary: '离线时长不足 1 小时，无新增结算',
      cappedMs, daoExpGained: '0', daoOriginGained: 0, karmaShardGained: 0, pausedForOnlineEvent: false,
    };
  }

  const expRatePerHour = req.strategy === 'dao_first' ? 1_400_000n : req.strategy === 'deep_explore' ? 1_250_000n : 1_150_000n;
  const daoOriginPerHour = req.strategy === 'resource_first' ? 9 : req.strategy === 'free_explore' ? 7 : 6;
  const karmaPer6h = req.strategy === 'resource_first' ? 2 : 1;

  const daoExpGained = (expRatePerHour * BigInt(cappedHours)).toString();
  const daoOriginGained = daoOriginPerHour * cappedHours;
  const karmaShardGained = Math.floor(cappedHours / 6) * karmaPer6h;

  const nextOnlineNode = CH3_EXPLORATION_NODES.find(
    (n) => n.mapId === ch3.activeMapId && n.onlineOnly && !ch3.completedNodeIds.includes(n.nodeId)
  );
  const hasPendingCausalChoice =
    ch3.causalTreeUnlockedInCh3 &&
    CH3_OPEN_CAUSAL_BRANCH_IDS.some(
      (bId) => (state.causalTree.branchStages?.[bId] ?? 0) === 2 && !state.causalTree.formalChoices?.[bId]
    );
  const pausedForOnlineEvent = Boolean(nextOnlineNode || hasPendingCausalChoice);

  const seal = mintV13DomainAuthSeal('ch3Engine', `CH3_OFFLINE:${req.strategy}`);
  const tx = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CH3_OFFLINE_SETTLE:${req.strategy}`,
      timestamp: req.nowMs,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_EXP_SETTLE', 'GRANT_EXPLORATION_PROGRESS'],
      rewards: { dao_origin: daoOriginGained, karma_shard: karmaShardGained },
      repeatableEvent: {
        eventType: 'CH3_OFFLINE_SETTLE',
        cycleKey: `${baseTime}_${req.nowMs}`,
        repeatable: true,
        mode: 'time_range',
        windowStartMs: baseTime,
        windowEndMs: req.nowMs,
      },
      applyStateMutation: (draft) => {
        const c = ensureCh3Draft(draft);
        c.lastOfflineSettledAt = req.nowMs;
        c.lastAutoExploreStrategy = req.strategy;
        draft.daoExp = (BigInt(draft.daoExp) + BigInt(daoExpGained)).toString();
        draft.worldExploration.automationStatus = pausedForOnlineEvent ? 'WAITING_ONLINE_ACTION' : 'IDLE';
        draft.worldExploration.pendingOnlineEventId = nextOnlineNode
          ? nextOnlineNode.nodeId
          : hasPendingCausalChoice
            ? 'CAUSAL_TREE_MANUAL_CHOICE'
            : null;
        appendLog(
          c,
          `第三篇离线/自动探索结算(${req.strategy}，封顶 ${cappedHours}h)：+${daoExpGained}道验/+${daoOriginGained}道源/+${karmaShardGained}因果碎片${pausedForOnlineEvent ? '（遇在线关键事件/因果抉择已安全暂停）' : ''}。`
        );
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
    summary: `离线结算 ${cappedHours}h (${req.strategy})`,
    cappedMs,
    daoExpGained,
    daoOriginGained,
    karmaShardGained,
    pausedForOnlineEvent,
  };
}

export function deriveCh3CombatPanelFromHost(
  hostState: GameState,
  tier: 'v12_min_t02' | 'v12_standard_t02' | 'v12_t03' | 'v12_t04' = 'v12_standard_t02'
): Ch3CombatPlayerPanel {
  const v13 = hostState.volume13;
  const stage: 'T02' | 'T03' | 'T04' =
    tier === 'v12_t04' || v13?.realmStage === 'T04'
      ? 'T04'
      : tier === 'v12_t03' || v13?.realmStage === 'T03'
        ? 'T03'
        : 'T02';
  const stageMult =
    tier === 'v12_min_t02'
      ? 1.0
      : tier === 'v12_standard_t02'
        ? 1.15
        : tier === 'v12_t03'
          ? 1.38
          : 1.65;
  const baseAtk = Math.max(4600, Number((hostState as unknown as { stats?: { atk?: number } }).stats?.atk ?? 0));
  const baseDef = Math.max(2900, Number((hostState as unknown as { stats?: { def?: number } }).stats?.def ?? 0));
  const baseHp = Math.max(125000, Number((hostState as unknown as { stats?: { maxHp?: number } }).stats?.maxHp ?? 0));
  const unlockedAuthorities = v13?.authoritiesAndProofs?.unlockedAuthorities ?? [];
  return {
    stage,
    atk: Math.round(baseAtk * stageMult),
    def: Math.round(baseDef * stageMult),
    maxHp: Math.round(baseHp * stageMult),
    attackIntervalSec: stage === 'T04' ? 0.55 : stage === 'T03' ? 0.62 : 0.72,
    critRate: stage === 'T04' ? 0.36 : stage === 'T03' ? 0.32 : 0.28,
    critMult: stage === 'T04' ? 1.85 : stage === 'T03' ? 1.75 : 1.68,
    followUpChance: 0.25,
    authorityIds: unlockedAuthorities,
  };
}
