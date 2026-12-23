import {
  V13_PERMISSION_LEVELS,
  type V13PermissionLevel,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../types';
import { executeV13Transaction } from '../transactions/txEngine';
import { verifyV13EventCompletionForClaim, markV13CompletionRecordClaimed } from './completionAuthority';
import {
  isValidV13TestFixtureSeal,
  mintV13DomainAuthSeal,
  type V13TestFixtureSeal,
} from './authorityToken';

export interface V13PermissionGrantEventDef {
  readonly permission: V13PermissionLevel;
  readonly eventId: string;
  readonly mapId: string;
  readonly taskOrTrialId: string;
  readonly requiredCompletionVoucher: string;
  readonly sourceKind: 'entry' | 'research' | 'anchor' | 'trial' | 'causal_tree' | 'converge' | 'dao_construct' | 'proof' | 't12_breakthrough' | 'fb01_first_clear';
  readonly openStatus: 'OPEN_IN_IMPL1' | 'OPEN_IN_CONTENT_01' | 'OPEN_IN_CONTENT_02' | 'OPEN_IN_CONTENT_03' | 'OPEN_IN_CONTENT_04' | 'OPEN_IN_CONTENT_05' | 'OPEN_IN_CONTENT_06' | 'OPEN_IN_CONTENT_07' | 'PENDING_CONTENT';
  readonly openInImpl1: boolean;
  readonly requiresHiddenContent: false;
  readonly description: string;
}

/**
 * WP-05 (P1-03): Official chapter-aligned Q0..Q12 permission event authority registry.
 * - Q0: 正式入卷
 * - Q1: 第一篇核心研究
 * - Q2: XIII-05 岁月锚点
 * - Q3: XIII-08 岁月试炼
 * - Q4: XIII-09 因果树
 * - Q5: XIII-12 因果收束
 * - Q6: XIII-13 大道构筑
 * - Q7: XIII-16 大道试炼
 * - Q8: XIII-17 诸世边界试炼
 * - Q9: XIII-24 唯一真我收束
 * - Q10: XIII-28 原初证明
 * - Q11: T12 原子突破
 * - Q12: FB01 合法首胜
 * Zero cycles, zero premature grants, zero hidden content dependencies.
 */
export const V13_PERMISSION_EVENT_REGISTRY: readonly V13PermissionGrantEventDef[] = [
  { permission: 'Q0', eventId: 'V13_FORMAL_ENTRY', mapId: 'V12_GRADUATION', taskOrTrialId: 'ENTRY_V13_FORMAL', requiredCompletionVoucher: 'VOUCHER:Q0:V13_FORMAL_ENTRY', sourceKind: 'entry', openStatus: 'OPEN_IN_IMPL1', openInImpl1: true, requiresHiddenContent: false, description: '正式入卷' },
  { permission: 'Q1', eventId: 'EVT_V13_Q1_CH1_CORE_RESEARCH', mapId: 'XIII-01~04', taskOrTrialId: 'RESEARCH_CH1_CORE', requiredCompletionVoucher: 'VOUCHER:Q1:CH1_CORE_RESEARCH', sourceKind: 'research', openStatus: 'OPEN_IN_CONTENT_01', openInImpl1: false, requiresHiddenContent: false, description: '第一篇核心研究' },
  { permission: 'Q2', eventId: 'EVT_V13_Q2_XIII05_TIME_ANCHOR', mapId: 'XIII-05', taskOrTrialId: 'ANCHOR_XIII05_TIME', requiredCompletionVoucher: 'VOUCHER:Q2:XIII05_TIME_ANCHOR', sourceKind: 'anchor', openStatus: 'OPEN_IN_CONTENT_02', openInImpl1: false, requiresHiddenContent: false, description: 'XIII-05岁月锚点' },
  { permission: 'Q3', eventId: 'EVT_V13_Q3_XIII08_TIME_TRIAL', mapId: 'XIII-08', taskOrTrialId: 'TRIAL_XIII08_TIME', requiredCompletionVoucher: 'VOUCHER:Q3:XIII08_TIME_TRIAL', sourceKind: 'trial', openStatus: 'OPEN_IN_CONTENT_02', openInImpl1: false, requiresHiddenContent: false, description: 'XIII-08岁月试炼' },
  { permission: 'Q4', eventId: 'EVT_V13_Q4_XIII09_CAUSAL_TREE', mapId: 'XIII-09', taskOrTrialId: 'SYSTEM_XIII09_CAUSAL_TREE', requiredCompletionVoucher: 'VOUCHER:Q4:XIII09_CAUSAL_TREE', sourceKind: 'causal_tree', openStatus: 'OPEN_IN_CONTENT_03', openInImpl1: false, requiresHiddenContent: false, description: 'XIII-09因果树' },
  { permission: 'Q5', eventId: 'EVT_V13_Q5_XIII12_CAUSAL_CONVERGE', mapId: 'XIII-12', taskOrTrialId: 'TRIAL_XIII12_CAUSAL_CONVERGE', requiredCompletionVoucher: 'VOUCHER:Q5:XIII12_CAUSAL_CONVERGE', sourceKind: 'converge', openStatus: 'OPEN_IN_CONTENT_03', openInImpl1: false, requiresHiddenContent: false, description: 'XIII-12因果收束' },
  { permission: 'Q6', eventId: 'EVT_V13_Q6_XIII13_DAO_CONSTRUCT', mapId: 'XIII-13', taskOrTrialId: 'SYSTEM_XIII13_DAO_CONSTRUCT', requiredCompletionVoucher: 'VOUCHER:Q6:XIII13_DAO_CONSTRUCT', sourceKind: 'dao_construct', openStatus: 'OPEN_IN_CONTENT_04', openInImpl1: false, requiresHiddenContent: false, description: 'XIII-13大道构筑' },
  { permission: 'Q7', eventId: 'EVT_V13_Q7_XIII16_DAO_TRIAL', mapId: 'XIII-16', taskOrTrialId: 'TRIAL_XIII16_DAO', requiredCompletionVoucher: 'VOUCHER:Q7:XIII16_DAO_TRIAL', sourceKind: 'trial', openStatus: 'OPEN_IN_CONTENT_04', openInImpl1: false, requiresHiddenContent: false, description: 'XIII-16大道试炼' },
  { permission: 'Q8', eventId: 'EVT_V13_Q8_XIII17_REALM_BORDER_TRIAL', mapId: 'XIII-17', taskOrTrialId: 'TRIAL_XIII17_REALM_BORDER', requiredCompletionVoucher: 'VOUCHER:Q8:XIII17_REALM_BORDER_TRIAL', sourceKind: 'trial', openStatus: 'OPEN_IN_CONTENT_05', openInImpl1: false, requiresHiddenContent: false, description: 'XIII-17诸世边界试炼' },
  { permission: 'Q9', eventId: 'EVT_V13_Q9_XIII24_TRUE_SELF_CONVERGE', mapId: 'XIII-24', taskOrTrialId: 'TRIAL_XIII24_TRUE_SELF_CONVERGE', requiredCompletionVoucher: 'VOUCHER:Q9:XIII24_TRUE_SELF_CONVERGE', sourceKind: 'converge', openStatus: 'OPEN_IN_CONTENT_06', openInImpl1: false, requiresHiddenContent: false, description: 'XIII-24唯一真我收束' },
  { permission: 'Q10', eventId: 'EVT_V13_Q10_XIII28_PRIMAL_PROOF', mapId: 'XIII-28', taskOrTrialId: 'PROOF_XIII28_PRIMAL', requiredCompletionVoucher: 'VOUCHER:Q10:XIII28_PRIMAL_PROOF', sourceKind: 'proof', openStatus: 'OPEN_IN_CONTENT_07', openInImpl1: false, requiresHiddenContent: false, description: 'XIII-28原初证明' },
  { permission: 'Q11', eventId: 'C_BT_T12', mapId: 'XIII-30', taskOrTrialId: 'BREAKTHROUGH_T12_ATOMIC', requiredCompletionVoucher: 'VOUCHER:Q11:C_BT_T12', sourceKind: 't12_breakthrough', openStatus: 'PENDING_CONTENT', openInImpl1: false, requiresHiddenContent: false, description: 'T12原子突破' },
  { permission: 'Q12', eventId: 'EVT_V13_FB01_FIRST_CLEAR', mapId: 'XIII-31', taskOrTrialId: 'BOSS_FB01_FIRST_CLEAR', requiredCompletionVoucher: 'VOUCHER:Q12:FB01_FIRST_CLEAR', sourceKind: 'fb01_first_clear', openStatus: 'PENDING_CONTENT', openInImpl1: false, requiresHiddenContent: false, description: 'FB01合法首胜' },
] as const;

export const V13_PERMISSION_EVENT_MAP: Readonly<Record<V13PermissionLevel, V13PermissionGrantEventDef>> = Object.freeze(
  Object.fromEntries(V13_PERMISSION_EVENT_REGISTRY.map((d) => [d.permission, d])) as Record<
    V13PermissionLevel,
    V13PermissionGrantEventDef
  >
);

export interface V13GrantPermissionRequest {
  targetPermission: V13PermissionLevel;
  sourceEventId: string;
  completionVoucher?: string;
  completionId?: string;
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
  /** Legacy plain boolean object is explicitly REJECTED to close P0-01 */
  testFixtureContext?: {
    isContractFixture?: boolean;
    fb01VerifiedFirstClear?: boolean;
  };
  /** Unforgeable Symbol-sealed isolated test fixture token */
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13GrantPermissionResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

/**
 * WP-05 + WP-01: Strict monotonic Q0..Q12 permission state machine.
 * - Enforces official chapter event mapping (Q0..Q12) and completion voucher verification.
 * - Rejects plain boolean testFixtureContext bypasses; requires Symbol-sealed V13TestFixtureSeal for PENDING_CONTENT tests.
 * - Q11 strictly reserved for atomic T12 breakthrough; Q12 strictly reserved for verified FB01 first clear.
 */
export function grantV13Permission(
  state: Volume13State,
  req: V13GrantPermissionRequest
): V13GrantPermissionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }

  const hasValidSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  if (req.testFixtureContext?.isContractFixture === true && !hasValidSeal) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PLAIN_BOOLEAN_FIXTURE_FORBIDDEN',
      errorDetail: 'Plain boolean testFixtureContext cannot bypass formal permission event authority; Symbol-sealed V13TestFixtureSeal required',
      state,
    };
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
      !hasValidSeal ||
      req.testFixtureSeal?.fb01VerifiedFirstClear !== true ||
      req.sourceEventId !== 'EVT_V13_FB01_FIRST_CLEAR' ||
      req.completionVoucher !== V13_PERMISSION_EVENT_MAP.Q12.requiredCompletionVoucher ||
      state.realmStage !== 'T12' ||
      state.authorityTier !== 'Q11' ||
      !state.permanentClaims.bossFirstClear.includes('FB01')
    ) {
      return {
        ok: false,
        errorCode: 'ERR_V13_Q12_REQUIRES_VERIFIED_FB01_FIRST_CLEAR',
        errorDetail: 'Q12 is strictly blocked until T12 + Q11 + verified FB01 first-clear victory',
        state,
      };
    }
  }

  const curIdx = V13_PERMISSION_LEVELS.indexOf(state.authorityTier);
  const tgtIdx = V13_PERMISSION_LEVELS.indexOf(req.targetPermission);
  if (tgtIdx <= curIdx) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PERMISSION_REGRESSION_OR_DUPLICATE',
      errorDetail: `Permission cannot regress or duplicate: current=${state.authorityTier}, target=${req.targetPermission}`,
      state,
    };
  }
  if (tgtIdx !== curIdx + 1) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PERMISSION_SKIP_FORBIDDEN',
      errorDetail: `Permission must advance strictly sequentially: current=${state.authorityTier}, target=${req.targetPermission}`,
      state,
    };
  }

  const eventDef = V13_PERMISSION_EVENT_MAP[req.targetPermission];
  if (!eventDef || eventDef.eventId !== req.sourceEventId) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PERMISSION_EVENT_MISMATCH',
      errorDetail: `Permission ${req.targetPermission} requires official event ${eventDef?.eventId}, got ${req.sourceEventId}`,
      state,
    };
  }

  if (req.sourceEventId.startsWith('BUDGET_') || req.sourceEventId.includes('PLACEHOLDER')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PERMISSION_UNOPENED_PLACEHOLDER',
      errorDetail: `Budget-placeholder event ${req.sourceEventId} cannot grant ${req.targetPermission}`,
      state,
    };
  }

  const isOpenFormalPermission =
    eventDef.openStatus === 'OPEN_IN_IMPL1' ||
    eventDef.openStatus === 'OPEN_IN_CONTENT_01' ||
    eventDef.openStatus === 'OPEN_IN_CONTENT_02' ||
    eventDef.openStatus === 'OPEN_IN_CONTENT_03' ||
    eventDef.openStatus === 'OPEN_IN_CONTENT_04' ||
    eventDef.openStatus === 'OPEN_IN_CONTENT_05' ||
    eventDef.openStatus === 'OPEN_IN_CONTENT_06' ||
    eventDef.openStatus === 'OPEN_IN_CONTENT_07';
  if (!isOpenFormalPermission && !hasValidSeal) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PERMISSION_CONTENT_NOT_OPEN',
      errorDetail: `Event ${req.sourceEventId} (${eventDef.description}) is PENDING_CONTENT in IMPL-1-R1 and cannot grant ${req.targetPermission} to formal players`,
      state,
    };
  }

  if (req.targetPermission !== 'Q0') {
    const d13PermCheck = verifyV13EventCompletionForClaim(state, {
      eventId: eventDef.eventId,
      completionId: req.completionId,
      testFixtureSeal: req.testFixtureSeal,
    });
    if (!d13PermCheck.ok) {
      return {
        ok: false,
        errorCode: d13PermCheck.errorCode ?? 'ERR_D13_COMPLETION_RECORD_MISSING',
        errorDetail: d13PermCheck.errorDetail ?? `Permission ${req.targetPermission} requires an authoritative D13 completion record`,
        state,
      };
    }
  }
  if (req.completionVoucher !== undefined && req.completionVoucher !== eventDef.requiredCompletionVoucher) {
    return {
      ok: false,
      errorCode: 'ERR_V13_MISSING_COMPLETION_VOUCHER',
      errorDetail: `Permission ${req.targetPermission} requires completion voucher ${eventDef.requiredCompletionVoucher}`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('permissionService', `V13_GRANT_${req.targetPermission}`, hasValidSeal);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_GRANT_PERMISSION:${req.targetPermission}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_PERMISSION_UPGRADE'],
      permanentClaim: {
        category: 'questOneTime',
        claimId: `PERM:${req.targetPermission}:${req.sourceEventId}`,
      },
      applyStateMutation: (draft) => {
        draft.authorityTier = req.targetPermission;
        if (req.targetPermission !== 'Q0') {
          markV13CompletionRecordClaimed(draft, eventDef.eventId, req.txId, req.timestamp);
        }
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
