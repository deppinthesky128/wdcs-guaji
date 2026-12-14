import type { GameState } from '../types';
import { EXPLORATION_NODE_MAP } from '../data/explorationData';
import { NPCS } from '../data/maps';
import { stopActivityIfLeavingCombatMap } from './combatSystem';
import {
  interactNpcForExploration,
  investigateExplorationNode,
  isNodePrereqMet,
  startTimedExploration,
  type InvestigateNodeResult,
} from './explorationSystem';
import { interactNpcForQuest } from './questSystem';
import {
  canTravelVolume12Map,
  checkGlobalSaveWriteAccess,
  ensureV12BadEndingAuthorityNormalized,
} from './volume12System';

export interface GuardedStateActionOptions {
  persist?: boolean;
  operationLabel?: string;
  onBlocked?: (reason: string) => void;
}

export type GuardedStateActionFn = (
  fn: (draft: GameState) => boolean | void,
  options?: GuardedStateActionOptions
) => boolean;

export type GuardedActionPersistResult =
  | {
      ok: true;
      updatedLastSavedAt: number;
      fallbackUsed?: 'primary' | 'none';
    }
  | {
      ok: false;
      updatedLastSavedAt?: number;
      reason?: string;
    };

export interface GuardedStateActionExecutorDeps {
  getLatestState: () => GameState;
  setLatestState: (next: GameState) => void;
  setReactState: (next: GameState) => void;
  persistIfFormal: (
    state: GameState,
    opts?: { syncReactState?: boolean; now?: number }
  ) => GuardedActionPersistResult;
  showToast: (msg: string) => void;
  getNow: () => number;
  onTerminalPersistResult?: (res: GuardedActionPersistResult, next: GameState) => void;
  onAfterNormalCommit?: (next: GameState, now: number) => void;
}

/**
 * Minimal testable Stage A + Stage B guarded state transaction executor
 * matching App.tsx's `applyStateAction` global read-only gate contract.
 */
export function createGuardedStateActionExecutor(
  deps: GuardedStateActionExecutorDeps
): GuardedStateActionFn {
  return (fn, options) => {
    const actionNow = deps.getNow();
    const preGate = checkGlobalSaveWriteAccess(
      deps.getLatestState(),
      actionNow,
      options?.operationLabel ?? '修改游戏进度'
    );
    if (!preGate.allowed) {
      const reason = preGate.reason ?? '当前存档已进入全局只读状态，禁止修改进度。';
      options?.onBlocked?.(reason);
      deps.showToast(reason);
      return false;
    }

    const next = structuredClone(deps.getLatestState());
    const resFlag = fn(next);

    const postAuth = ensureV12BadEndingAuthorityNormalized(next, actionNow);
    if (postAuth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
      deps.setLatestState(next);
      deps.setReactState(next);
      deps.showToast(
        postAuth.isolationReason ?? '第十二卷终局证据冲突或不可验证，已进入只读隔离态。'
      );
      return false;
    }

    if (postAuth.lockedByBadEnding) {
      const saveRes = deps.persistIfFormal(next, { syncReactState: false, now: actionNow });
      if (saveRes.ok) {
        next.lastSavedAt = saveRes.updatedLastSavedAt;
      }
      deps.onTerminalPersistResult?.(saveRes, next);
      deps.setLatestState(next);
      deps.setReactState(next);
      return true;
    }

    if (resFlag === false) return false;
    deps.onAfterNormalCommit?.(next, actionNow);
    if (options?.persist) {
      const saveRes = deps.persistIfFormal(next, { syncReactState: false, now: actionNow });
      if (saveRes.ok) {
        next.lastSavedAt = saveRes.updatedLastSavedAt;
      }
    }
    deps.setLatestState(next);
    deps.setReactState(next);
    return true;
  };
}

export function executeInvestigateNodeTransaction(
  runAction: GuardedStateActionFn,
  nodeId: string,
  reply?: string
): InvestigateNodeResult & { blockedByReadOnly?: boolean } {
  let result: InvestigateNodeResult | null = null;
  let blockedReason: string | undefined;
  runAction(
    (next) => {
      const node = EXPLORATION_NODE_MAP[nodeId];
      if (
        node &&
        !node.targetNpcId &&
        node.requireOnMap &&
        next.unlockedMaps.includes(node.mapId) &&
        next.currentMapId !== node.mapId &&
        isNodePrereqMet(next, node, { ignoreOnMap: true }).ok &&
        canTravelVolume12Map(next, node.mapId).ok
      ) {
        stopActivityIfLeavingCombatMap(next, node.mapId);
        next.currentMapId = node.mapId;
      }
      result = investigateExplorationNode(next, nodeId, Date.now(), Math.random, reply);
    },
    {
      persist: true,
      operationLabel: '探查探索节点',
      onBlocked: (reason) => {
        blockedReason = reason;
      },
    }
  );
  if (blockedReason !== undefined) {
    return { ok: false, message: blockedReason, blockedByReadOnly: true };
  }
  return result ?? { ok: false, message: '当前操作未执行。' };
}

export function executeNpcExplorationTransaction(
  runAction: GuardedStateActionFn,
  npcId: string,
  nodeId: string,
  kind: 'grant_item' | 'complete_dialogue' | 'handin_items'
): { ok: boolean; message: string; dialogueText?: string; blockedByReadOnly?: boolean } {
  let result: { ok: boolean; message: string; dialogueText?: string } | null = null;
  let blockedReason: string | undefined;
  runAction(
    (next) => {
      const npc = NPCS[npcId];
      if (
        npc &&
        next.unlockedMaps.includes(npc.mapId) &&
        next.currentMapId !== npc.mapId &&
        canTravelVolume12Map(next, npc.mapId).ok
      ) {
        stopActivityIfLeavingCombatMap(next, npc.mapId);
        next.currentMapId = npc.mapId;
      }
      result = interactNpcForExploration(next, npcId, nodeId, kind);
    },
    {
      persist: true,
      operationLabel: 'NPC探索交互',
      onBlocked: (reason) => {
        blockedReason = reason;
      },
    }
  );
  if (blockedReason !== undefined) {
    return { ok: false, message: blockedReason, blockedByReadOnly: true };
  }
  return result ?? { ok: false, message: '当前操作未执行。' };
}

export function executeTalkQuestNpcTransaction(
  runAction: GuardedStateActionFn,
  npcId: string,
  questId: string
): {
  ok: boolean;
  advanced: boolean;
  message: string;
  dialogueText?: string;
  blockedByReadOnly?: boolean;
} {
  let result: { ok: boolean; advanced: boolean; message: string; dialogueText?: string } | null =
    null;
  let blockedReason: string | undefined;
  runAction(
    (next) => {
      const npc = NPCS[npcId];
      if (
        npc &&
        next.unlockedMaps.includes(npc.mapId) &&
        next.currentMapId !== npc.mapId &&
        canTravelVolume12Map(next, npc.mapId).ok
      ) {
        stopActivityIfLeavingCombatMap(next, npc.mapId);
        next.currentMapId = npc.mapId;
      }
      result = interactNpcForQuest(next, npcId, questId);
    },
    {
      persist: true,
      operationLabel: 'NPC任务交谈',
      onBlocked: (reason) => {
        blockedReason = reason;
      },
    }
  );
  if (blockedReason !== undefined) {
    return { ok: false, advanced: false, message: blockedReason, blockedByReadOnly: true };
  }
  return result ?? { ok: false, advanced: false, message: '当前操作未执行。' };
}

export function executeStartTimedExplorationTransaction(
  runAction: GuardedStateActionFn,
  nodeId: string
): { ok: boolean; message: string; durationSec?: number; blockedByReadOnly?: boolean } {
  let result: { ok: boolean; message: string; durationSec?: number } | null = null;
  let blockedReason: string | undefined;
  runAction(
    (next) => {
      const node = EXPLORATION_NODE_MAP[nodeId];
      if (
        node &&
        node.requireOnMap &&
        next.unlockedMaps.includes(node.mapId) &&
        next.currentMapId !== node.mapId &&
        isNodePrereqMet(next, node, { ignoreOnMap: true }).ok &&
        canTravelVolume12Map(next, node.mapId).ok
      ) {
        stopActivityIfLeavingCombatMap(next, node.mapId);
        next.currentMapId = node.mapId;
      }
      result = startTimedExploration(next, nodeId);
    },
    {
      persist: true,
      operationLabel: '开启探索观摩',
      onBlocked: (reason) => {
        blockedReason = reason;
      },
    }
  );
  if (blockedReason !== undefined) {
    return { ok: false, message: blockedReason, blockedByReadOnly: true };
  }
  return result ?? { ok: false, message: '当前操作未执行。' };
}
