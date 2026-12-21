/**
 * WP-01: Volume 13 Exploration Engine.
 * Supports map entry permissions, node open checks, investigation/mechanism completion,
 * hidden node discovery, one-time vs repeatable separation, map completion %, first-clear,
 * safe return to XIII-32, online/offline permission enforcement, and D13 completion issuance.
 */

import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13Currencies,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import {
  isValidV13TestFixtureSeal,
  mintV13CompletionIssuerSeal,
  mintV13DomainAuthSeal,
  type V13TestFixtureSeal,
} from '../authorityToken';
import { recordV13EventCompletion } from '../completionAuthority';
import {
  V13_EXPLORE_NODE_BUDGET_SLOTS,
  V13_EXPLORE_NODE_MAP,
  V13_MAP_CONTRACT_MAP,
} from './mapRegistry';

export interface V13MapEntryRequest {
  mapId: string;
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13ExplorationOpResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
  emittedCompletionEventId?: string | null;
}

export interface V13ExploreNodeRequest {
  nodeId: string;
  mode: 'ONLINE' | 'OFFLINE';
  txId: string;
  timestamp: number;
  rewards?: Partial<V13Currencies>;
  /** Optional formal eventId emitted upon node completion (e.g. DF_S01 in sealed loop tests) */
  emitsCompletionEventId?: string;
  persistenceAdapter?: V13PersistenceAdapter;
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13MapCompletionProgress {
  mapId: string;
  totalOneTimeNodes: number;
  completedOneTimeNodes: number;
  repeatableNodesExcluded: number;
  completionRatio: number;
  firstCleared: boolean;
}

export function enterV13Map(
  state: Volume13State,
  req: V13MapEntryRequest
): V13ExplorationOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const mapDef = V13_MAP_CONTRACT_MAP[req.mapId];
  if (!mapDef) {
    return {
      ok: false,
      errorCode: 'ERR_V13_UNKNOWN_MAP_ID',
      errorDetail: `Map ${req.mapId} is not in the 40-map V13 registry`,
      state,
    };
  }
  const hasSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  if (mapDef.openStatus === 'PENDING_CONTENT' && !hasSeal) {
    return {
      ok: false,
      errorCode: 'ERR_V13_MAP_PENDING_CONTENT',
      errorDetail: `Map ${req.mapId} (${mapDef.name}) is PENDING_CONTENT and closed to formal players`,
      state,
    };
  }
  if (mapDef.isUltimateTrialEntry && state.authorityTier !== 'Q11' && state.authorityTier !== 'Q12') {
    return {
      ok: false,
      errorCode: 'ERR_V13_ULTIMATE_TRIAL_LOCKED',
      errorDetail: 'XIII-31 ultimate trial entry requires T12 + Q11 authority',
      state,
    };
  }
  if (V13_REALM_STAGES.indexOf(state.realmStage) < V13_REALM_STAGES.indexOf(mapDef.requiredStage)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_MAP_STAGE_PREREQ_NOT_MET',
      errorDetail: `Map ${req.mapId} requires stage >= ${mapDef.requiredStage}, current=${state.realmStage}`,
      state,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(mapDef.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_MAP_PERMISSION_PREREQ_NOT_MET',
      errorDetail: `Map ${req.mapId} requires permission >= ${mapDef.requiredPermission}, current=${state.authorityTier}`,
      state,
    };
  }

  const authSeal = mintV13DomainAuthSeal('explorationService', `V13_ENTER_MAP:${req.mapId}`, hasSeal);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_ENTER_MAP:${req.mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        draft.worldExploration.currentMapId = req.mapId;
        if (!mapDef.allowedWorldStates.includes(draft.worldExploration.currentWorldState)) {
          draft.worldExploration.currentWorldState = 'present';
        }
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
  };
}

export function returnToV13SafeHub(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): V13ExplorationOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const authSeal = mintV13DomainAuthSeal('explorationService', 'V13_RETURN_SAFE_HUB', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'V13_RETURN_SAFE_HUB:XIII-32',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        draft.worldExploration.currentMapId = 'XIII-32';
        draft.worldExploration.currentWorldState = 'present';
        draft.worldExploration.automationStatus = 'IDLE';
        draft.worldExploration.pendingOnlineEventId = null;
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export function discoverV13HiddenNode(
  state: Volume13State,
  req: {
    nodeId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    testFixtureSeal?: V13TestFixtureSeal;
  }
): V13ExplorationOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const node = V13_EXPLORE_NODE_MAP[req.nodeId];
  if (!node || !node.isHiddenNode) {
    return { ok: false, errorCode: 'ERR_V13_NOT_A_HIDDEN_NODE', errorDetail: `Node ${req.nodeId} is not a hidden node`, state };
  }
  const hasSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  if (node.openStatus === 'PENDING_CONTENT' && !hasSeal) {
    return { ok: false, errorCode: 'ERR_V13_NODE_PENDING_CONTENT', errorDetail: `Hidden node ${req.nodeId} is PENDING_CONTENT`, state };
  }
  const discovered = state.worldExploration.discoveredHiddenNodeIds ?? [];
  if (discovered.includes(req.nodeId)) {
    return { ok: true, errorCode: null, errorDetail: null, state };
  }
  const authSeal = mintV13DomainAuthSeal('explorationService', `V13_DISCOVER_HIDDEN:${req.nodeId}`, hasSeal);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_DISCOVER_HIDDEN:${req.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        if (!draft.worldExploration.discoveredHiddenNodeIds) {
          draft.worldExploration.discoveredHiddenNodeIds = [];
        }
        if (!draft.worldExploration.discoveredHiddenNodeIds.includes(req.nodeId)) {
          draft.worldExploration.discoveredHiddenNodeIds.push(req.nodeId);
        }
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export function exploreV13Node(
  state: Volume13State,
  req: V13ExploreNodeRequest
): V13ExplorationOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const node = V13_EXPLORE_NODE_MAP[req.nodeId];
  if (!node) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_EXPLORE_NODE', errorDetail: `Unknown explore node ${req.nodeId}`, state };
  }
  const hasSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  if (node.openStatus === 'PENDING_CONTENT' && !hasSeal) {
    return {
      ok: false,
      errorCode: 'ERR_V13_NODE_PENDING_CONTENT',
      errorDetail: `Explore node ${req.nodeId} is PENDING_CONTENT (budget placeholder) and cannot be completed in production`,
      state,
    };
  }
  if (req.mode === 'OFFLINE' && node.onlineOnly) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ONLINE_ONLY_NODE',
      errorDetail: `Explore node ${req.nodeId} (${node.category}) requires ONLINE mode`,
      state,
    };
  }
  if (state.worldExploration.currentMapId !== node.mapId) {
    return {
      ok: false,
      errorCode: 'ERR_V13_WRONG_MAP_FOR_NODE',
      errorDetail: `Node ${req.nodeId} is on ${node.mapId}, current map is ${state.worldExploration.currentMapId ?? 'none'}`,
      state,
    };
  }
  if (state.worldExploration.currentWorldState !== node.requiredWorldState) {
    return {
      ok: false,
      errorCode: 'ERR_V13_WRONG_WORLD_STATE_FOR_NODE',
      errorDetail: `Node ${req.nodeId} requires worldState=${node.requiredWorldState}, current=${state.worldExploration.currentWorldState}`,
      state,
    };
  }
  if (node.isHiddenNode && !(state.worldExploration.discoveredHiddenNodeIds ?? []).includes(req.nodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_HIDDEN_NODE_NOT_DISCOVERED',
      errorDetail: `Hidden node ${req.nodeId} must be discovered before exploration`,
      state,
    };
  }

  const authSeal = mintV13DomainAuthSeal('explorationService', `V13_EXPLORE_NODE:${req.nodeId}`, hasSeal);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_EXPLORE_NODE:${req.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: req.rewards,
      permanentClaim: node.repeatable
        ? undefined
        : { category: 'uniqueExplore', claimId: req.nodeId },
      repeatableEvent: node.repeatable
        ? {
            eventType: `EXPLORE_REPEATABLE:${req.nodeId}`,
            cycleKey: `${req.nodeId}:${req.txId}`,
            repeatable: true,
            mode: 'task_instance',
            instanceId: req.txId,
          }
        : undefined,
      applyStateMutation: (draft) => {
        if (node.repeatable) {
          if (!draft.worldExploration.repeatableNodeCounts) {
            draft.worldExploration.repeatableNodeCounts = {};
          }
          draft.worldExploration.repeatableNodeCounts[req.nodeId] =
            (draft.worldExploration.repeatableNodeCounts[req.nodeId] ?? 0) + 1;
        } else {
          if (!draft.worldExploration.exploredNodeIds.includes(req.nodeId)) {
            draft.worldExploration.exploredNodeIds.push(req.nodeId);
          }
        }
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  if (!txRes.ok) {
    return { ok: false, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
  }

  let nextState = txRes.state;
  const emitEventId = req.emitsCompletionEventId ?? node.emitsCompletionEventId;
  if (emitEventId) {
    const issuerSeal = mintV13CompletionIssuerSeal('EXPLORATION_ENGINE');
    const recRes = recordV13EventCompletion(nextState, {
      eventId: emitEventId,
      completionId: `COMP:EXPLORE:${req.nodeId}:${req.txId}`,
      sourceSystem: 'EXPLORATION_ENGINE',
      sourceContentId: req.nodeId,
      prereqsSatisfied: true,
      openStatus: node.openStatus,
      txId: `${req.txId}:d13`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
      issuerSeal,
      testFixtureSeal: req.testFixtureSeal,
    });
    if (!recRes.ok) {
      return {
        ok: false,
        errorCode: recRes.errorCode,
        errorDetail: recRes.errorDetail,
        state: nextState,
      };
    }
    nextState = recRes.state;
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    state: nextState,
    emittedCompletionEventId: emitEventId,
  };
}

export function getV13MapCompletionProgress(
  state: Volume13State,
  mapId: string
): V13MapCompletionProgress {
  const mapNodes = V13_EXPLORE_NODE_BUDGET_SLOTS.filter((n) => n.mapId === mapId);
  const oneTimeNodes = mapNodes.filter((n) => n.countsTowardOneTimeCompletion);
  const repeatableNodes = mapNodes.filter((n) => !n.countsTowardOneTimeCompletion);
  const exploredSet = new Set(state.worldExploration.exploredNodeIds);
  const completedOneTimeNodes = oneTimeNodes.filter((n) => exploredSet.has(n.nodeId)).length;
  const firstCleared =
    state.worldExploration.clearedOfficialMaps.includes(mapId) ||
    state.worldExploration.clearedHiddenMaps.includes(mapId);

  return {
    mapId,
    totalOneTimeNodes: oneTimeNodes.length,
    completedOneTimeNodes,
    repeatableNodesExcluded: repeatableNodes.length,
    completionRatio: oneTimeNodes.length > 0 ? completedOneTimeNodes / oneTimeNodes.length : 0,
    firstCleared,
  };
}

export function recordV13MapFirstClear(
  state: Volume13State,
  req: {
    mapId: string;
    txId: string;
    timestamp: number;
    rewards?: Partial<V13Currencies>;
    persistenceAdapter?: V13PersistenceAdapter;
    testFixtureSeal?: V13TestFixtureSeal;
  }
): V13ExplorationOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const mapDef = V13_MAP_CONTRACT_MAP[req.mapId];
  if (!mapDef) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_MAP_ID', errorDetail: `Unknown map ${req.mapId}`, state };
  }
  const hasSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  if (mapDef.openStatus === 'PENDING_CONTENT' && !hasSeal) {
    return { ok: false, errorCode: 'ERR_V13_MAP_PENDING_CONTENT', errorDetail: `Map ${req.mapId} is PENDING_CONTENT`, state };
  }

  const authSeal = mintV13DomainAuthSeal('explorationService', `V13_MAP_FIRST_CLEAR:${req.mapId}`, hasSeal);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_MAP_FIRST_CLEAR:${req.mapId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      rewards: req.rewards,
      permanentClaim: {
        category: 'uniqueExplore',
        claimId: `MAP_FIRST_CLEAR:${req.mapId}`,
      },
      applyStateMutation: (draft) => {
        if (mapDef.kind === 'official') {
          if (!draft.worldExploration.clearedOfficialMaps.includes(req.mapId)) {
            draft.worldExploration.clearedOfficialMaps.push(req.mapId);
          }
        } else {
          if (!draft.worldExploration.clearedHiddenMaps.includes(req.mapId)) {
            draft.worldExploration.clearedHiddenMaps.push(req.mapId);
          }
        }
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}
