/**
 * WP-09: Exploration Automation Strategy Selector & Online/Offline Permission Matrix.
 * Pure domain strategy engine (UI & host loop scheduling belong to IMPL-5).
 */

import type {
  V13AutoExploreStrategyId,
  V13ExploreNodeCategory,
  V13PersistenceAdapter,
  Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import { mintV13DomainAuthSeal } from '../authorityToken';
import { V13_EXPLORE_NODE_BUDGET_SLOTS, V13_MAP_CONTRACT_MAP } from '../exploration/mapRegistry';

export interface V13AutoExploreStrategyDef {
  readonly id: V13AutoExploreStrategyId;
  readonly name: string;
  readonly frozenAlias: string;
  readonly priorityCategories: readonly V13ExploreNodeCategory[];
}

export const V13_AUTO_EXPLORE_STRATEGIES: readonly V13AutoExploreStrategyDef[] = Object.freeze([
  { id: 'mainline_first', name: '主线优先', frozenAlias: '主线优先', priorityCategories: ['regular', 'mechanism', 'echo'] },
  { id: 'resource_first', name: '资源优先', frozenAlias: '资源优先', priorityCategories: ['repeatable', 'regular', 'mechanism'] },
  { id: 'dao_first', name: '大道优先', frozenAlias: '大道优先', priorityCategories: ['dao', 'echo', 'regular'] },
  { id: 'deep_explore', name: '深度探索', frozenAlias: '深度探索', priorityCategories: ['echo', 'mechanism', 'dao', 'regular'] },
  { id: 'free_explore', name: '自由探索', frozenAlias: '自由挂机', priorityCategories: ['repeatable', 'regular', 'dao', 'echo'] },
]);

export type V13AutomationActionKind =
  | 'SAFE_EXPLORE_NODE'
  | 'REPEATABLE_EXPLORE_NODE'
  | 'FORMAL_CAUSAL_CHOICE'
  | 'ONLINE_ONLY_TRIAL'
  | 'PROOF_FINAL_CERT'
  | 'REALM_BREAKTHROUGH'
  | 'T12_UNIFICATION'
  | 'ULTIMATE_TRIAL'
  | 'UNOPENED_MAP_ENTRY'
  | 'UNOPENED_NODE_REWARD'
  | 'HIDDEN_ENDING_CONFIRM'
  | 'SCARCE_IRREVERSIBLE_CHOICE';

export const V13_AUTOMATION_FORBIDDEN_ACTIONS: ReadonlySet<V13AutomationActionKind> = new Set([
  'FORMAL_CAUSAL_CHOICE',
  'ONLINE_ONLY_TRIAL',
  'PROOF_FINAL_CERT',
  'REALM_BREAKTHROUGH',
  'T12_UNIFICATION',
  'ULTIMATE_TRIAL',
  'UNOPENED_MAP_ENTRY',
  'UNOPENED_NODE_REWARD',
  'HIDDEN_ENDING_CONFIRM',
  'SCARCE_IRREVERSIBLE_CHOICE',
]);

export interface V13AutomationDecision {
  allowed: boolean;
  status: 'ALLOWED' | 'BLOCKED_FORBIDDEN_AUTO_ACTION' | 'WAITING_ONLINE_ACTION';
  errorCode: string | null;
  reason: string;
}

export function evaluateV13AutomationAction(req: {
  actionKind: V13AutomationActionKind;
  isOnlineOnlyEvent?: boolean;
  consumesScarceMaterialIrreversibly?: boolean;
}): V13AutomationDecision {
  if (req.consumesScarceMaterialIrreversibly) {
    return {
      allowed: false,
      status: 'BLOCKED_FORBIDDEN_AUTO_ACTION',
      errorCode: 'ERR_V13_AUTO_SCARCE_IRREVERSIBLE_FORBIDDEN',
      reason: 'Auto-exploration cannot consume scarce materials on irreversible choices',
    };
  }
  if (req.isOnlineOnlyEvent || req.actionKind === 'ONLINE_ONLY_TRIAL') {
    return {
      allowed: false,
      status: 'WAITING_ONLINE_ACTION',
      errorCode: 'ERR_V13_AUTO_WAITING_ONLINE_ACTION',
      reason: 'Online-only event encountered; auto-exploration paused in WAITING_ONLINE_ACTION state',
    };
  }
  if (V13_AUTOMATION_FORBIDDEN_ACTIONS.has(req.actionKind)) {
    return {
      allowed: false,
      status: 'BLOCKED_FORBIDDEN_AUTO_ACTION',
      errorCode: `ERR_V13_AUTO_ACTION_FORBIDDEN:${req.actionKind}`,
      reason: `Auto-exploration is strictly prohibited from executing ${req.actionKind}`,
    };
  }
  return {
    allowed: true,
    status: 'ALLOWED',
    errorCode: null,
    reason: 'Action permitted under V13 automation contract',
  };
}

export function selectV13AutoExploreTarget(
  state: Volume13State,
  strategyId: V13AutoExploreStrategyId,
  opts?: { allowPendingFixtureNodes?: boolean }
): {
  strategy: V13AutoExploreStrategyDef;
  selectedNodeId: string | null;
  automationStatus: 'IDLE' | 'RUNNING' | 'WAITING_ONLINE_ACTION';
  waitingOnlineNodeId: string | null;
} {
  const strategy =
    V13_AUTO_EXPLORE_STRATEGIES.find((s) => s.id === strategyId) ?? V13_AUTO_EXPLORE_STRATEGIES[0];
  const mapId = state.worldExploration.currentMapId ?? 'XIII-32';
  const mapDef = V13_MAP_CONTRACT_MAP[mapId];
  if (!mapDef || (mapDef.openStatus === 'PENDING_CONTENT' && !opts?.allowPendingFixtureNodes)) {
    return { strategy, selectedNodeId: null, automationStatus: 'IDLE', waitingOnlineNodeId: null };
  }

  const explored = new Set(state.worldExploration.exploredNodeIds);
  const candidates = V13_EXPLORE_NODE_BUDGET_SLOTS.filter(
    (n) =>
      n.mapId === mapId &&
      n.requiredWorldState === state.worldExploration.currentWorldState &&
      (n.repeatable || !explored.has(n.nodeId))
  );

  for (const cat of strategy.priorityCategories) {
    const match = candidates.find((n) => n.category === cat);
    if (match) {
      if (match.onlineOnly) {
        return {
          strategy,
          selectedNodeId: null,
          automationStatus: 'WAITING_ONLINE_ACTION',
          waitingOnlineNodeId: match.nodeId,
        };
      }
      return {
        strategy,
        selectedNodeId: match.nodeId,
        automationStatus: 'RUNNING',
        waitingOnlineNodeId: null,
      };
    }
  }

  const onlineOnlyFallback = candidates.find((n) => n.onlineOnly);
  if (onlineOnlyFallback) {
    return {
      strategy,
      selectedNodeId: null,
      automationStatus: 'WAITING_ONLINE_ACTION',
      waitingOnlineNodeId: onlineOnlyFallback.nodeId,
    };
  }

  return { strategy, selectedNodeId: null, automationStatus: 'IDLE', waitingOnlineNodeId: null };
}

export function setV13AutomationWaitingOnlineState(
  state: Volume13State,
  req: {
    pendingOnlineEventId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): { ok: boolean; errorCode: string | null; state: Volume13State } {
  const authSeal = mintV13DomainAuthSeal('automationService', 'V13_AUTO_WAIT_ONLINE', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'V13_AUTO_WAIT_ONLINE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_EXPLORATION_PROGRESS'],
      applyStateMutation: (draft) => {
        draft.worldExploration.automationStatus = 'WAITING_ONLINE_ACTION';
        draft.worldExploration.pendingOnlineEventId = req.pendingOnlineEventId;
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, state: txRes.state };
}
