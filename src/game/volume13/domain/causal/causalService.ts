/**
 * WP-03: Seven-Branch Causal Tree Engine (C0..C6).
 * Enforces:
 * - Investigation prerequisites before choices
 * - Mutually exclusive formal choices (first formal choice is authoritative & irreversible)
 * - Alternative projection exploration (zero duplicate permanent rewards, never overwrites formal history)
 * - Protected canon character history immutability
 * - One-time inheritance rewards & D13 completion record issuance
 */

import {
  V13_PERMISSION_LEVELS,
  type V13CausalBranchStage,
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
import { V13_PROTECTED_CANON_ENTITIES } from '../worldState/worldStateConfig';
import { V13_CAUSAL_BRANCH_MAP, V13_CAUSAL_NODE_MAP } from './causalRegistry';

export interface V13CausalOpResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

export function unlockV13CausalNode(
  state: Volume13State,
  req: {
    branchId: string;
    nodeId: string;
    txId: string;
    timestamp: number;
    targetCanonEntityId?: string;
    mutatesCanonHistory?: boolean;
    emitsCompletionEventId?: string;
    persistenceAdapter?: V13PersistenceAdapter;
    testFixtureSeal?: V13TestFixtureSeal;
  }
): V13CausalOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  if (
    req.mutatesCanonHistory ||
    (req.targetCanonEntityId && V13_PROTECTED_CANON_ENTITIES.includes(req.targetCanonEntityId))
  ) {
    return {
      ok: false,
      errorCode: 'ERR_V13_CAUSAL_CANON_PROTECTED',
      errorDetail: 'Causal tree choices cannot rewrite protected canon character history',
      state,
    };
  }

  const branch = V13_CAUSAL_BRANCH_MAP[req.branchId];
  const node = V13_CAUSAL_NODE_MAP[req.nodeId];
  if (!branch || !node || node.branchId !== req.branchId) {
    return {
      ok: false,
      errorCode: 'ERR_V13_UNKNOWN_CAUSAL_NODE',
      errorDetail: `Invalid causal branch/node: ${req.branchId}/${req.nodeId}`,
      state,
    };
  }

  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(branch.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_CAUSAL_PERMISSION_NOT_MET',
      errorDetail: `Branch ${req.branchId} requires permission >= ${branch.requiredPermission}, current=${state.authorityTier}`,
      state,
    };
  }

  const unlocked = new Set(state.causalTree.unlockedNodeIds);
  if (unlocked.has(req.nodeId)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_CAUSAL_NODE_ALREADY_UNLOCKED',
      errorDetail: `Causal node ${req.nodeId} is already unlocked`,
      state,
    };
  }
  const formalChoice = state.causalTree.formalChoices?.[req.branchId];
  const originNode = branch.nodes[0];
  const invNodes = branch.nodes.slice(1, 4);
  const outcomeNodes = branch.nodes.slice(7, 10);
  const convNode = branch.nodes[10];

  if (node.role === 'INVESTIGATION' && !unlocked.has(originNode.nodeId)) {
    return { ok: false, errorCode: 'ERR_V13_CAUSAL_ORIGIN_REQUIRED', errorDetail: 'Origin node required before investigation', state };
  }
  if (node.role === 'CHOICE') {
    const allInvDone = invNodes.every((n) => unlocked.has(n.nodeId));
    if (!allInvDone) {
      return {
        ok: false,
        errorCode: 'ERR_V13_CAUSAL_INVESTIGATION_PREREQ_NOT_MET',
        errorDetail: `All 3 investigations on ${req.branchId} must be completed before formal choice`,
        state,
      };
    }
    if (formalChoice && formalChoice !== req.nodeId) {
      return {
        ok: false,
        errorCode: 'ERR_V13_CAUSAL_CHOICE_MUTUALLY_EXCLUSIVE',
        errorDetail: `Branch ${req.branchId} already locked authoritative formal choice ${formalChoice}; use projection exploration for alternatives`,
        state,
      };
    }
    if (formalChoice === req.nodeId) {
      return { ok: false, errorCode: 'ERR_V13_CAUSAL_CHOICE_ALREADY_MADE', errorDetail: `Formal choice ${req.nodeId} already recorded`, state };
    }
  }
  if (node.role === 'OUTCOME') {
    if (!formalChoice || node.pairedChoiceNodeId !== formalChoice) {
      return {
        ok: false,
        errorCode: 'ERR_V13_CAUSAL_OUTCOME_CHOICE_MISMATCH',
        errorDetail: `Outcome ${req.nodeId} does not match authoritative formal choice ${formalChoice ?? 'none'}`,
        state,
      };
    }
  }
  if (node.role === 'CONVERGENCE') {
    const hasOutcome = outcomeNodes.some((n) => unlocked.has(n.nodeId));
    if (!hasOutcome) {
      return { ok: false, errorCode: 'ERR_V13_CAUSAL_OUTCOME_REQUIRED', errorDetail: 'Formal outcome required before convergence', state };
    }
  }
  if (node.role === 'PERFECTION') {
    if (!unlocked.has(convNode.nodeId)) {
      return { ok: false, errorCode: 'ERR_V13_CAUSAL_CONVERGENCE_REQUIRED', errorDetail: 'Convergence required before perfection', state };
    }
  }

  const nextStageMap: Record<typeof node.role, V13CausalBranchStage> = {
    ORIGIN: 1,
    INVESTIGATION: 2,
    CHOICE: 3,
    OUTCOME: 4,
    CONVERGENCE: 5,
    PERFECTION: 6,
  };
  const targetStage = nextStageMap[node.role];
  const isPerfectionFirstTime =
    node.role === 'PERFECTION' && !(state.causalTree.claimedInheritances ?? []).includes(branch.inheritanceId);

  const hasSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  const authSeal = mintV13DomainAuthSeal('causalService', `V13_CAUSAL_NODE:${req.nodeId}`, hasSeal);

  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CAUSAL_NODE:${req.nodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_CAUSAL_ADVANCE'],
      rewards: isPerfectionFirstTime ? branch.inheritanceReward : undefined,
      permanentClaim: isPerfectionFirstTime
        ? { category: 'questOneTime', claimId: `CAUSAL_INHERITANCE:${branch.inheritanceId}` }
        : undefined,
      applyStateMutation: (draft) => {
        if (!draft.causalTree.unlockedNodeIds.includes(req.nodeId)) {
          draft.causalTree.unlockedNodeIds.push(req.nodeId);
        }
        if (!draft.causalTree.branchStages) draft.causalTree.branchStages = {};
        const prevStage = draft.causalTree.branchStages[req.branchId] ?? 0;
        draft.causalTree.branchStages[req.branchId] = Math.max(prevStage, targetStage) as V13CausalBranchStage;
        if (node.role === 'CHOICE') {
          if (!draft.causalTree.formalChoices) draft.causalTree.formalChoices = {};
          draft.causalTree.formalChoices[req.branchId] = req.nodeId;
        }
        if (isPerfectionFirstTime) {
          if (!draft.causalTree.claimedInheritances) draft.causalTree.claimedInheritances = [];
          if (!draft.causalTree.claimedInheritances.includes(branch.inheritanceId)) {
            draft.causalTree.claimedInheritances.push(branch.inheritanceId);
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
  if (req.emitsCompletionEventId) {
    const issuerSeal = mintV13CompletionIssuerSeal('CAUSAL_TREE_ENGINE');
    const recRes = recordV13EventCompletion(nextState, {
      eventId: req.emitsCompletionEventId,
      completionId: `COMP:CAUSAL:${req.nodeId}:${req.txId}`,
      sourceSystem: 'CAUSAL_TREE_ENGINE',
      sourceContentId: req.nodeId,
      prereqsSatisfied: true,
      openStatus: hasSeal ? 'PENDING_CONTENT' : 'OPEN',
      txId: `${req.txId}:d13`,
      timestamp: req.timestamp,
      persistenceAdapter: req.persistenceAdapter,
      issuerSeal,
      testFixtureSeal: req.testFixtureSeal,
    });
    if (!recRes.ok) {
      return { ok: false, errorCode: recRes.errorCode, errorDetail: recRes.errorDetail, state: nextState };
    }
    nextState = recRes.state;
  }

  return { ok: true, errorCode: null, errorDetail: null, state: nextState };
}

/**
 * WP-03: Alternative Projection Exploration.
 * Allows exploring non-chosen causal choices for lore/projection WITHOUT granting duplicate permanent rewards
 * and WITHOUT overwriting the authoritative formal choice history.
 */
export function exploreV13CausalProjection(
  state: Volume13State,
  req: {
    branchId: string;
    alternativeChoiceNodeId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13CausalOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const branch = V13_CAUSAL_BRANCH_MAP[req.branchId];
  const node = V13_CAUSAL_NODE_MAP[req.alternativeChoiceNodeId];
  if (!branch || !node || node.branchId !== req.branchId || node.role !== 'CHOICE') {
    return {
      ok: false,
      errorCode: 'ERR_V13_INVALID_PROJECTION_CHOICE',
      errorDetail: `Invalid causal choice node ${req.alternativeChoiceNodeId} for branch ${req.branchId}`,
      state,
    };
  }
  const formalChoice = state.causalTree.formalChoices?.[req.branchId];
  if (!formalChoice) {
    return {
      ok: false,
      errorCode: 'ERR_V13_FORMAL_CHOICE_REQUIRED_FIRST',
      errorDetail: `Branch ${req.branchId} must complete its authoritative formal choice before alternative projection`,
      state,
    };
  }
  if (formalChoice === req.alternativeChoiceNodeId) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PROJECTION_SAME_AS_FORMAL',
      errorDetail: `Node ${req.alternativeChoiceNodeId} is already the authoritative formal choice`,
      state,
    };
  }

  const authSeal = mintV13DomainAuthSeal('causalService', `V13_CAUSAL_PROJECTION:${req.alternativeChoiceNodeId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_CAUSAL_PROJECTION:${req.alternativeChoiceNodeId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_CAUSAL_ADVANCE'],
      // Strictly ZERO permanent rewards!
      applyStateMutation: (draft) => {
        if (!draft.causalTree.projectionExploredChoices) {
          draft.causalTree.projectionExploredChoices = {};
        }
        const list = draft.causalTree.projectionExploredChoices[req.branchId] ?? [];
        if (!list.includes(req.alternativeChoiceNodeId)) {
          list.push(req.alternativeChoiceNodeId);
        }
        draft.causalTree.projectionExploredChoices[req.branchId] = list;
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}
