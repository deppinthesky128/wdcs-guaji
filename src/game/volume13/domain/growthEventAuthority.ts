import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13PermissionLevel,
  type V13ProofState,
  type V13RealmStage,
  type Volume13State,
} from '../types';
import { isValidV13TestFixtureSeal, type V13TestFixtureSeal } from './authorityToken';
import { verifyV13EventCompletionForClaim } from './completionAuthority';

export type V13GrowthEventCategory = 'DAO_FRUIT' | 'PROOF_ADVANCE' | 'PERMISSION_GRANT';
export type V13EventOpenStatus = 'OPEN_IN_IMPL1' | 'OPEN_IN_CONTENT_01' | 'OPEN_IN_CONTENT_02' | 'OPEN_IN_CONTENT_03' | 'OPEN_IN_CONTENT_04' | 'OPEN_IN_CONTENT_05' | 'OPEN_IN_CONTENT_06' | 'OPEN_IN_CONTENT_07' | 'OPEN_IN_CONTENT_08' | 'PENDING_CONTENT';
export type V13ClaimCategory = 'PERMANENT_ONCE' | 'REPEATABLE_BOUNDED';
export type V13ExecutionMode = 'ONLINE_ONLY' | 'ONLINE_AND_OFFLINE';

export interface V13FormalGrowthEventDef {
  readonly eventId: string;
  readonly category: V13GrowthEventCategory;
  readonly registrySource:
    | 'FROZEN_DAO_FRUIT_CONTRACT'
    | 'FROZEN_PROOF_REGISTRY'
    | 'FROZEN_PERMISSION_MATRIX';
  readonly openStatus: V13EventOpenStatus;
  readonly ownerSystemOrMap: string;
  readonly requiredCompletionVoucher: string;
  readonly requiredStage: V13RealmStage;
  readonly requiredPermission: V13PermissionLevel;
  readonly fixedReward: {
    readonly daoFruitAmount?: number;
    readonly proofId?: 'P01' | 'P02' | 'P03' | 'P04' | 'P05' | 'P06' | 'P07';
    readonly proofFromState?: V13ProofState;
    readonly proofToState?: V13ProofState;
    readonly permissionGrant?: V13PermissionLevel;
  };
  readonly claimCategory: V13ClaimCategory;
  readonly txActionType: string;
  readonly executionMode: V13ExecutionMode;
  readonly allowedStateTransitions: readonly string[];
}

/**
 * Frozen DaoFruit growth events (pre-T12 deterministic sum = 285; T12 grants +15 -> 300).
 * Matches docs/design/volume13/frozen-01/realm-progression.json daoFruitContract.r2PrefixTrace.
 */
export const V13_DAO_FRUIT_EVENT_REGISTRY: readonly V13FormalGrowthEventDef[] = [
  { eventId: 'DF_S01', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_01', ownerSystemOrMap: 'XIII-01~04', requiredCompletionVoucher: 'VOUCHER:DF_S01:XIII-01~04', requiredStage: 'T00', requiredPermission: 'Q1', fixedReward: { daoFruitAmount: 26 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+26'] },
  { eventId: 'DF_S02', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_02', ownerSystemOrMap: 'XIII-05~08', requiredCompletionVoucher: 'VOUCHER:DF_S02:XIII-05~08', requiredStage: 'T01', requiredPermission: 'Q3', fixedReward: { daoFruitAmount: 26 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+26'] },
  { eventId: 'DF_S03', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_03', ownerSystemOrMap: 'XIII-09~12', requiredCompletionVoucher: 'VOUCHER:DF_S03:XIII-09~12', requiredStage: 'T02', requiredPermission: 'Q5', fixedReward: { daoFruitAmount: 26 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+26'] },
  { eventId: 'DF_S04', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_03', ownerSystemOrMap: 'XIII-12_POST', requiredCompletionVoucher: 'VOUCHER:DF_S04:XIII-12_POST', requiredStage: 'T03', requiredPermission: 'Q5', fixedReward: { daoFruitAmount: 20 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+20'] },
  { eventId: 'DF_S05', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_04', ownerSystemOrMap: 'XIII-13~17', requiredCompletionVoucher: 'VOUCHER:DF_S05:XIII-13~17', requiredStage: 'T04', requiredPermission: 'Q7', fixedReward: { daoFruitAmount: 28 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+28'] },
  { eventId: 'DF_S06', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_05', ownerSystemOrMap: 'XIII-18~20', requiredCompletionVoucher: 'VOUCHER:DF_S06:XIII-18~20', requiredStage: 'T05', requiredPermission: 'Q8', fixedReward: { daoFruitAmount: 28 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+28'] },
  { eventId: 'DF_S07', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_06', ownerSystemOrMap: 'XIII-21', requiredCompletionVoucher: 'VOUCHER:DF_S07:XIII-21', requiredStage: 'T06', requiredPermission: 'Q8', fixedReward: { daoFruitAmount: 22 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+22'] },
  { eventId: 'DF_S08', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_06', ownerSystemOrMap: 'XIII-22~24', requiredCompletionVoucher: 'VOUCHER:DF_S08:XIII-22~24', requiredStage: 'T07', requiredPermission: 'Q9', fixedReward: { daoFruitAmount: 28 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+28'] },
  { eventId: 'DF_S09', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_07', ownerSystemOrMap: 'XIII-25~27', requiredCompletionVoucher: 'VOUCHER:DF_S09:XIII-25~27', requiredStage: 'T08', requiredPermission: 'Q9', fixedReward: { daoFruitAmount: 26 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+26'] },
  { eventId: 'DF_S10', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_07', ownerSystemOrMap: 'XIII-28', requiredCompletionVoucher: 'VOUCHER:DF_S10:XIII-28', requiredStage: 'T09', requiredPermission: 'Q10', fixedReward: { daoFruitAmount: 25 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+25'] },
  { eventId: 'DF_S11', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_08', ownerSystemOrMap: 'XIII-29', requiredCompletionVoucher: 'VOUCHER:DF_S11:XIII-29', requiredStage: 'T10', requiredPermission: 'Q10', fixedReward: { daoFruitAmount: 25 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+25'] },
  { eventId: 'DF_S12_PRE', category: 'DAO_FRUIT', registrySource: 'FROZEN_DAO_FRUIT_CONTRACT', openStatus: 'OPEN_IN_CONTENT_08', ownerSystemOrMap: 'XIII-30_PRE', requiredCompletionVoucher: 'VOUCHER:DF_S12_PRE:XIII-30', requiredStage: 'T11', requiredPermission: 'Q10', fixedReward: { daoFruitAmount: 5 }, claimCategory: 'PERMANENT_ONCE', txActionType: 'V13_GRANT_DAO_FRUIT', executionMode: 'ONLINE_ONLY', allowedStateTransitions: ['daoFruit:+5'] },
] as const;

const PROOF_SPECS: readonly {
  readonly id: 'P01' | 'P02' | 'P03' | 'P04' | 'P05' | 'P06' | 'P07';
  readonly obtainMap: string;
  readonly reqPerm: V13PermissionLevel;
  readonly reqStage: V13RealmStage;
}[] = [
  { id: 'P01', obtainMap: 'XIII-16', reqPerm: 'Q6', reqStage: 'T04' },
  { id: 'P02', obtainMap: 'XIII-12', reqPerm: 'Q4', reqStage: 'T02' },
  { id: 'P03', obtainMap: 'XIII-08', reqPerm: 'Q2', reqStage: 'T01' },
  { id: 'P04', obtainMap: 'XIII-20', reqPerm: 'Q8', reqStage: 'T05' },
  { id: 'P05', obtainMap: 'XIII-29', reqPerm: 'Q10', reqStage: 'T10' },
  { id: 'P06', obtainMap: 'XIII-24', reqPerm: 'Q8', reqStage: 'T07' },
  { id: 'P07', obtainMap: 'XIII-28', reqPerm: 'Q9', reqStage: 'T09' },
];

/**
 * Frozen 7-Proof progression events (P01..P07, S0->S1->S2; S2->S3 reserved for T12 atomic breakthrough).
 */
export const V13_PROOF_EVENT_REGISTRY: readonly V13FormalGrowthEventDef[] = PROOF_SPECS.flatMap((p) => {
  const proofOpenStatus: V13EventOpenStatus =
    p.id === 'P03'
      ? 'OPEN_IN_CONTENT_02'
      : p.id === 'P02'
        ? 'OPEN_IN_CONTENT_03'
        : p.id === 'P01'
          ? 'OPEN_IN_CONTENT_04'
          : p.id === 'P04'
            ? 'OPEN_IN_CONTENT_05'
            : p.id === 'P06'
              ? 'OPEN_IN_CONTENT_06'
              : p.id === 'P07'
                ? 'OPEN_IN_CONTENT_07'
                : p.id === 'P05'
                  ? 'OPEN_IN_CONTENT_08'
                  : 'PENDING_CONTENT';
  return [
    {
      eventId: `EVT_PROOF_${p.id}_S1`,
      category: 'PROOF_ADVANCE' as const,
      registrySource: 'FROZEN_PROOF_REGISTRY' as const,
      openStatus: proofOpenStatus,
      ownerSystemOrMap: p.obtainMap,
      requiredCompletionVoucher: `VOUCHER:PROOF:${p.id}:S1:${p.obtainMap}`,
      requiredStage: p.reqStage,
      requiredPermission: p.reqPerm,
      fixedReward: { proofId: p.id, proofFromState: 'S0' as const, proofToState: 'S1' as const },
      claimCategory: 'PERMANENT_ONCE' as const,
      txActionType: `V13_PROOF_ADVANCE:${p.id}:S1`,
      executionMode: 'ONLINE_ONLY' as const,
      allowedStateTransitions: ['S0->S1'],
    },
    {
      eventId: `EVT_PROOF_${p.id}_S2`,
      category: 'PROOF_ADVANCE' as const,
      registrySource: 'FROZEN_PROOF_REGISTRY' as const,
      openStatus: proofOpenStatus,
      ownerSystemOrMap: p.obtainMap,
      requiredCompletionVoucher: `VOUCHER:PROOF:${p.id}:S2:${p.obtainMap}`,
      requiredStage: p.reqStage,
      requiredPermission: p.reqPerm,
      fixedReward: { proofId: p.id, proofFromState: 'S1' as const, proofToState: 'S2' as const },
      claimCategory: 'PERMANENT_ONCE' as const,
      txActionType: `V13_PROOF_ADVANCE:${p.id}:S2`,
      executionMode: 'ONLINE_ONLY' as const,
      allowedStateTransitions: ['S1->S2'],
    },
  ];
});

export const V13_FORMAL_GROWTH_EVENT_MAP: Readonly<Record<string, V13FormalGrowthEventDef>> = Object.freeze(
  Object.fromEntries(
    [...V13_DAO_FRUIT_EVENT_REGISTRY, ...V13_PROOF_EVENT_REGISTRY].map((e) => [e.eventId, e])
  )
);

export interface V13VerifyGrowthEventRequest {
  eventId: string;
  expectedCategory: V13GrowthEventCategory;
  completionVoucher?: string;
  /** WP-00 (D13): Optional explicit completionId to bind against state.completionRecords */
  completionId?: string;
  requestedDaoFruitAmount?: number;
  requestedProofId?: string;
  requestedProofTargetState?: V13ProofState;
  /** Plain boolean flags are explicitly rejected if passed by untrusted callers */
  isTestFixtureContext?: boolean;
  /** Symbol-sealed isolated test fixture token (only way to test PENDING_CONTENT contracts) */
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13VerifyGrowthEventResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  eventDef: V13FormalGrowthEventDef | null;
  usedSealedFixture: boolean;
}

/**
 * WP-01 (P0-01): Unified reusable formal growth event validator (reusable by IMPL-2+).
 * Rejects unknown events, unopened events for formal players, plain boolean fixture bypasses,
 * missing completion vouchers, mismatched reward amounts, wrong proof ownership, and budget placeholders.
 */
export function verifyV13FormalGrowthEvent(
  state: Volume13State,
  req: V13VerifyGrowthEventRequest
): V13VerifyGrowthEventResult {
  if (req.isTestFixtureContext === true && !isValidV13TestFixtureSeal(req.testFixtureSeal)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PLAIN_BOOLEAN_FIXTURE_FORBIDDEN',
      errorDetail: 'Plain boolean testFixtureContext cannot authorize formal or future growth events; Symbol-sealed V13TestFixtureSeal required',
      eventDef: null,
      usedSealedFixture: false,
    };
  }

  if (req.eventId.startsWith('BUDGET_') || req.eventId.includes('PLACEHOLDER')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_BUDGET_PLACEHOLDER_EVENT_FORBIDDEN',
      errorDetail: `Budget placeholder event ${req.eventId} cannot grant formal progression`,
      eventDef: null,
      usedSealedFixture: false,
    };
  }

  const def = V13_FORMAL_GROWTH_EVENT_MAP[req.eventId];
  if (!def) {
    return {
      ok: false,
      errorCode: 'ERR_V13_UNKNOWN_GROWTH_EVENT',
      errorDetail: `Growth event ${req.eventId} is not registered in V13_FORMAL_GROWTH_EVENT_MAP`,
      eventDef: null,
      usedSealedFixture: false,
    };
  }

  if (def.category !== req.expectedCategory) {
    return {
      ok: false,
      errorCode: 'ERR_V13_GROWTH_EVENT_CATEGORY_MISMATCH',
      errorDetail: `Event ${req.eventId} belongs to ${def.category}, expected ${req.expectedCategory}`,
      eventDef: null,
      usedSealedFixture: false,
    };
  }

  const hasValidSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  if (def.openStatus === 'PENDING_CONTENT' && !hasValidSeal) {
    return {
      ok: false,
      errorCode: 'ERR_V13_GROWTH_EVENT_NOT_OPEN',
      errorDetail: `Formal growth event ${req.eventId} (${def.ownerSystemOrMap}) is PENDING_CONTENT and closed to formal players in IMPL-1-R1`,
      eventDef: null,
      usedSealedFixture: false,
    };
  }

  // Verify completion voucher format first (knowing voucher string alone is STILL rejected by D13 below)
  const voucherProvided = typeof req.completionVoucher === 'string' && req.completionVoucher === def.requiredCompletionVoucher;
  if (!voucherProvided) {
    return {
      ok: false,
      errorCode: 'ERR_V13_MISSING_COMPLETION_VOUCHER',
      errorDetail: `Event ${req.eventId} requires verified completion voucher ${def.requiredCompletionVoucher}`,
      eventDef: null,
      usedSealedFixture: hasValidSeal,
    };
  }

  // Verify realm stage & permission prerequisites
  if (V13_REALM_STAGES.indexOf(state.realmStage) < V13_REALM_STAGES.indexOf(def.requiredStage)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_GROWTH_EVENT_STAGE_PREREQ_NOT_MET',
      errorDetail: `Event ${req.eventId} requires stage >= ${def.requiredStage}, current=${state.realmStage}`,
      eventDef: null,
      usedSealedFixture: hasValidSeal,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(def.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_GROWTH_EVENT_PERMISSION_PREREQ_NOT_MET',
      errorDetail: `Event ${req.eventId} requires permission >= ${def.requiredPermission}, current=${state.authorityTier}`,
      eventDef: null,
      usedSealedFixture: hasValidSeal,
    };
  }

  if (def.category === 'DAO_FRUIT') {
    if (
      req.requestedDaoFruitAmount !== undefined &&
      req.requestedDaoFruitAmount !== def.fixedReward.daoFruitAmount
    ) {
      return {
        ok: false,
        errorCode: 'ERR_V13_GROWTH_EVENT_AMOUNT_MISMATCH',
        errorDetail: `Event ${req.eventId} has frozen DaoFruit reward=${def.fixedReward.daoFruitAmount}, caller passed ${String(req.requestedDaoFruitAmount)}`,
        eventDef: null,
        usedSealedFixture: hasValidSeal,
      };
    }
  }

  if (def.category === 'PROOF_ADVANCE') {
    if (req.requestedProofId !== def.fixedReward.proofId) {
      return {
        ok: false,
        errorCode: 'ERR_V13_PROOF_EVENT_OWNERSHIP_MISMATCH',
        errorDetail: `Event ${req.eventId} belongs to proof ${def.fixedReward.proofId}, cannot advance ${String(req.requestedProofId)}`,
        eventDef: null,
        usedSealedFixture: hasValidSeal,
      };
    }
    if (req.requestedProofTargetState !== def.fixedReward.proofToState) {
      return {
        ok: false,
        errorCode: 'ERR_V13_PROOF_EVENT_TRANSITION_MISMATCH',
        errorDetail: `Event ${req.eventId} only authorizes transition to ${def.fixedReward.proofToState}, requested ${String(req.requestedProofTargetState)}`,
        eventDef: null,
        usedSealedFixture: hasValidSeal,
      };
    }
  }

  // WP-00 (D13): Knowing a completionVoucher string alone is NEVER sufficient.
  // Must verify an authoritative V13CompletionRecord emitted by a real domain system (or sealed fixture for PENDING_CONTENT).
  const d13Check = verifyV13EventCompletionForClaim(state, {
    eventId: req.eventId,
    completionId: req.completionId,
    testFixtureSeal: req.testFixtureSeal,
  });
  if (!d13Check.ok) {
    return {
      ok: false,
      errorCode: d13Check.errorCode ?? 'ERR_D13_COMPLETION_RECORD_MISSING',
      errorDetail: d13Check.errorDetail ?? `Event ${req.eventId} lacks an authoritative D13 completion record`,
      eventDef: null,
      usedSealedFixture: hasValidSeal,
    };
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    eventDef: def,
    usedSealedFixture: hasValidSeal,
  };
}
