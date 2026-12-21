/**
 * WP-02: World State Switching, Anchor Activation/Upgrade (L1..L5),
 * Abnormal State Recovery & Protected Canon History Immutability Guard.
 */

import {
  V13_PERMISSION_LEVELS,
  type V13AnchorLevel,
  type V13PersistenceAdapter,
  type V13WorldStateMode,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import {
  isValidV13TestFixtureSeal,
  mintV13DomainAuthSeal,
  type V13TestFixtureSeal,
} from '../authorityToken';
import { V13_MAP_CONTRACT_MAP } from '../exploration/mapRegistry';
import {
  V13_ANCHOR_MAP,
  V13_PROTECTED_CANON_ENTITIES,
  V13_WORLD_STATE_MAP,
} from './worldStateConfig';

export interface V13WorldStateOpResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

export function upgradeV13Anchor(
  state: Volume13State,
  req: {
    anchorId: 'ANCHOR-01' | 'ANCHOR-02' | 'ANCHOR-03' | 'ANCHOR-04';
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    testFixtureSeal?: V13TestFixtureSeal;
  }
): V13WorldStateOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const def = V13_ANCHOR_MAP[req.anchorId];
  if (!def) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_ANCHOR', errorDetail: `Unknown anchor ${req.anchorId}`, state };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(def.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ANCHOR_PERMISSION_NOT_MET',
      errorDetail: `Anchor ${req.anchorId} requires permission >= ${def.requiredPermission}, current=${state.authorityTier}`,
      state,
    };
  }
  const curLevel = (state.worldExploration.anchorLevels?.[req.anchorId] ?? 0) as V13AnchorLevel;
  if (curLevel >= def.maxLevel) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ANCHOR_MAX_LEVEL',
      errorDetail: `Anchor ${req.anchorId} is already at max level L${def.maxLevel}`,
      state,
    };
  }
  const nextLevel = (curLevel + 1) as 1 | 2 | 3 | 4 | 5;
  const costs = def.upgradeCostsByTargetLevel[nextLevel];
  const hasSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  const authSeal = mintV13DomainAuthSeal('worldStateService', `V13_UPGRADE_ANCHOR:${req.anchorId}:L${nextLevel}`, hasSeal);

  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_UPGRADE_ANCHOR:${req.anchorId}:L${nextLevel}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_WORLD_STATE_CHANGE'],
      costs,
      applyStateMutation: (draft) => {
        if (!draft.worldExploration.anchorLevels) {
          draft.worldExploration.anchorLevels = { 'ANCHOR-01': 0, 'ANCHOR-02': 0, 'ANCHOR-03': 0, 'ANCHOR-04': 0 };
        }
        draft.worldExploration.anchorLevels[req.anchorId] = nextLevel;
        if (!draft.worldExploration.unlockedAnchors.includes(req.anchorId)) {
          draft.worldExploration.unlockedAnchors.push(req.anchorId);
        }
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export function switchV13WorldState(
  state: Volume13State,
  req: {
    targetWorldState: V13WorldStateMode;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13WorldStateOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const wsDef = V13_WORLD_STATE_MAP[req.targetWorldState];
  if (!wsDef) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INVALID_WORLD_STATE',
      errorDetail: `Invalid world state: ${String(req.targetWorldState)}`,
      state,
    };
  }

  const currentMapId = state.worldExploration.currentMapId ?? 'XIII-32';
  const mapDef = V13_MAP_CONTRACT_MAP[currentMapId];
  if (mapDef && !mapDef.allowedWorldStates.includes(req.targetWorldState)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_WORLD_STATE_NOT_ALLOWED_ON_MAP',
      errorDetail: `World state ${req.targetWorldState} is not allowed on map ${currentMapId}`,
      state,
    };
  }

  if (wsDef.requiredAnchorId) {
    const anchorLvl = state.worldExploration.anchorLevels?.[wsDef.requiredAnchorId] ?? 0;
    const anchorUnlocked = state.worldExploration.unlockedAnchors.includes(wsDef.requiredAnchorId);
    const hasTranscendAnchor = (state.worldExploration.anchorLevels?.['ANCHOR-04'] ?? 0) >= 1;
    if (!hasTranscendAnchor && (!anchorUnlocked || anchorLvl < wsDef.requiredAnchorMinLevel)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_WORLD_STATE_ANCHOR_LOCKED',
        errorDetail: `World state ${req.targetWorldState} requires ${wsDef.requiredAnchorId} >= L${wsDef.requiredAnchorMinLevel}`,
        state,
      };
    }
  }

  const authSeal = mintV13DomainAuthSeal('worldStateService', `V13_SWITCH_WORLD_STATE:${req.targetWorldState}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_SWITCH_WORLD_STATE:${req.targetWorldState}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_WORLD_STATE_CHANGE'],
      applyStateMutation: (draft) => {
        draft.worldExploration.currentWorldState = req.targetWorldState;
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export function recoverV13WorldStateToPresent(
  state: Volume13State,
  req: { txId: string; timestamp: number; persistenceAdapter?: V13PersistenceAdapter }
): V13WorldStateOpResult {
  return switchV13WorldState(state, {
    targetWorldState: 'present',
    txId: req.txId,
    timestamp: req.timestamp,
    persistenceAdapter: req.persistenceAdapter,
  });
}

/**
 * WP-02: Hard guard preventing past/future state interactions from rewriting protected canon history
 * or duplicating true self, permanent equipment, or unique rewards.
 */
export function guardV13TemporalInteraction(req: {
  worldState: V13WorldStateMode;
  targetEntityId?: string;
  mutatesCanonHistory?: boolean;
  duplicatesTrueSelfOrUniqueAsset?: boolean;
}): { ok: boolean; errorCode: string | null; errorDetail: string | null } {
  if (req.duplicatesTrueSelfOrUniqueAsset) {
    return {
      ok: false,
      errorCode: 'ERR_V13_TEMPORAL_DUPLICATION_FORBIDDEN',
      errorDetail: 'Temporal world states cannot duplicate player true self, permanent equipment, or unique rewards',
    };
  }
  if (
    req.mutatesCanonHistory ||
    (req.targetEntityId && V13_PROTECTED_CANON_ENTITIES.includes(req.targetEntityId))
  ) {
    return {
      ok: false,
      errorCode: 'ERR_V13_CANON_HISTORY_PROTECTED',
      errorDetail: `Protected canon history (${req.targetEntityId ?? 'canon'}) cannot be overwritten in ${req.worldState} state`,
    };
  }
  return { ok: true, errorCode: null, errorDetail: null };
}
