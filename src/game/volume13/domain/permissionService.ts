import {
  V13_PERMISSION_LEVELS,
  type V13PermissionLevel,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../types';
import { classifyContentId } from '../registry';
import { executeV13Transaction } from '../transactions/txEngine';
import { mintV13DomainAuthSeal } from './authorityToken';

export interface V13PermissionGrantEventDef {
  readonly permission: V13PermissionLevel;
  readonly eventId: string;
  readonly sourceKind: 'map' | 'quest' | 'investigation' | 'trial' | 't12_breakthrough' | 'fb01_first_clear';
  readonly openInImpl1: boolean;
  readonly description: string;
}

/**
 * WP-05 (D12): Authoritative Q0..Q12 permission event registry.
 * Q1..Q10 are granted by official map/quest/investigation/trial events (never bound as same-index T-stage rewards).
 * Q11 is granted ONLY inside the atomic T12 breakthrough transaction.
 * Q12 is reserved exclusively for future FB01 first-clear victory (not open in IMPL-1).
 */
export const V13_PERMISSION_EVENT_REGISTRY: readonly V13PermissionGrantEventDef[] = [
  { permission: 'Q0', eventId: 'V13_FORMAL_ENTRY', sourceKind: 'quest', openInImpl1: true, description: '第十三卷正式入卷' },
  { permission: 'Q1', eventId: 'EVT_V13_Q1_MAP_XIII01_04', sourceKind: 'map', openInImpl1: false, description: '第一篇探索与调查事件' },
  { permission: 'Q2', eventId: 'EVT_V13_Q2_INVESTIGATION_CH1', sourceKind: 'investigation', openInImpl1: false, description: '第一篇深层线索调查' },
  { permission: 'Q3', eventId: 'EVT_V13_Q3_MAP_XIII05_08', sourceKind: 'map', openInImpl1: false, description: '第二篇因果星域调查' },
  { permission: 'Q4', eventId: 'EVT_V13_Q4_TRIAL_CH2', sourceKind: 'trial', openInImpl1: false, description: '第二篇因果试炼' },
  { permission: 'Q5', eventId: 'EVT_V13_Q5_MAP_XIII09_12', sourceKind: 'map', openInImpl1: false, description: '第三篇岁月长河调查' },
  { permission: 'Q6', eventId: 'EVT_V13_Q6_QUEST_CH3', sourceKind: 'quest', openInImpl1: false, description: '第三篇逆岁主线任务' },
  { permission: 'Q7', eventId: 'EVT_V13_Q7_MAP_XIII13_17', sourceKind: 'map', openInImpl1: false, description: '第四篇虚无离世探索' },
  { permission: 'Q8', eventId: 'EVT_V13_Q8_MAP_XIII18_21', sourceKind: 'map', openInImpl1: false, description: '第五篇破命寂灭试炼' },
  { permission: 'Q9', eventId: 'EVT_V13_Q9_MAP_XIII22_27', sourceKind: 'map', openInImpl1: false, description: '第六篇归真无相调查' },
  { permission: 'Q10', eventId: 'EVT_V13_Q10_MAP_XIII28_30', sourceKind: 'map', openInImpl1: false, description: '第七篇唯一半步终局前哨' },
  { permission: 'Q11', eventId: 'C_BT_T12', sourceKind: 't12_breakthrough', openInImpl1: false, description: '仅限 T12 原子突破事务授予' },
  { permission: 'Q12', eventId: 'EVT_V13_FB01_FIRST_CLEAR', sourceKind: 'fb01_first_clear', openInImpl1: false, description: '仅限未来 FB01 合法首胜事务授予' },
] as const;

export interface V13GrantPermissionRequest {
  targetPermission: V13PermissionLevel;
  sourceEventId: string;
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
  /** Isolated contract test fixture flag; NEVER allowed for formal player callers */
  testFixtureContext?: {
    isContractFixture: true;
    fb01VerifiedFirstClear?: boolean;
  };
}

export interface V13GrantPermissionResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

/**
 * WP-05: Strict monotonic Q0..Q12 permission state machine.
 * - Rejects regression and level skipping (strictly currentIndex + 1).
 * - Rejects unopened budget-placeholder content events in formal player calls.
 * - Strictly forbids granting Q11 outside the atomic T12 breakthrough transaction.
 * - Strictly forbids granting Q12 outside verified FB01 first-clear contract (blocked in formal IMPL-1).
 */
export function grantV13Permission(
  state: Volume13State,
  req: V13GrantPermissionRequest
): V13GrantPermissionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }

  if (req.targetPermission === 'Q11') {
    return {
      ok: false,
      errorCode: 'ERR_V13_Q11_ONLY_VIA_T12_BREAKTHROUGH',
      errorDetail: 'Q11 can ONLY be granted inside the atomic T12 breakthrough transaction',
      state,
    };
  }

  if (req.targetPermission === 'Q12') {
    if (
      !req.testFixtureContext?.isContractFixture ||
      req.testFixtureContext.fb01VerifiedFirstClear !== true ||
      req.sourceEventId !== 'EVT_V13_FB01_FIRST_CLEAR' ||
      state.realmStage !== 'T12' ||
      state.authorityTier !== 'Q11' ||
      !state.permanentClaims.bossFirstClear.includes('FB01')
    ) {
      return {
        ok: false,
        errorCode: 'ERR_V13_Q12_REQUIRES_FB01_FIRST_CLEAR',
        errorDetail: 'Q12 is strictly reserved for verified FB01 first-clear victory (pending content in IMPL-1)',
        state,
      };
    }
  }

  const curIdx = V13_PERMISSION_LEVELS.indexOf(state.authorityTier);
  const tgtIdx = V13_PERMISSION_LEVELS.indexOf(req.targetPermission);
  if (tgtIdx < curIdx) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PERMISSION_REGRESSION_FORBIDDEN',
      errorDetail: `Permission regression forbidden: current=${state.authorityTier}, target=${req.targetPermission}`,
      state,
    };
  }
  if (tgtIdx !== curIdx + 1) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PERMISSION_SKIP_FORBIDDEN',
      errorDetail: `Permission skip forbidden: current=${state.authorityTier}, target=${req.targetPermission}`,
      state,
    };
  }

  const def = V13_PERMISSION_EVENT_REGISTRY.find(
    (e) => e.permission === req.targetPermission && e.eventId === req.sourceEventId
  );
  if (!def) {
    // Also reject any raw budget-placeholder map/boss/stele/trial IDs
    const isUnopenedPlaceholder =
      classifyContentId('map', req.sourceEventId) === 'FROZEN_UNOPENED_PLACEHOLDER' ||
      classifyContentId('boss', req.sourceEventId) === 'FROZEN_UNOPENED_PLACEHOLDER' ||
      classifyContentId('trial', req.sourceEventId) === 'FROZEN_UNOPENED_PLACEHOLDER';
    return {
      ok: false,
      errorCode: isUnopenedPlaceholder
        ? 'ERR_V13_UNOPENED_CONTENT_PERMISSION_FORBIDDEN'
        : 'ERR_V13_INVALID_PERMISSION_EVENT',
      errorDetail: `Event "${req.sourceEventId}" is not an authorized grant source for ${req.targetPermission}`,
      state,
    };
  }

  if (!def.openInImpl1 && !req.testFixtureContext?.isContractFixture) {
    return {
      ok: false,
      errorCode: 'ERR_V13_UNOPENED_CONTENT_PERMISSION_FORBIDDEN',
      errorDetail: `Event "${req.sourceEventId}" for ${req.targetPermission} belongs to unopened chapter content in IMPL-1`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal(
    'permissionService',
    `GRANT_${req.targetPermission}`,
    Boolean(req.testFixtureContext?.isContractFixture)
  );

  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_PERMISSION_GRANT:${req.targetPermission}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_PERMISSION_UPGRADE'],
      permanentClaim: {
        category: 'questOneTime',
        claimId: `PERM_GRANT_${req.targetPermission}_${req.sourceEventId}`,
      },
      applyStateMutation: (draft) => {
        draft.authorityTier = req.targetPermission;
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
  };
}
