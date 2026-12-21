import type { V13PersistenceAdapter, V13ProofState, Volume13State } from '../types';
import { V13Registry } from '../registry';
import { executeV13Transaction } from '../transactions/txEngine';
import { mintV13DomainAuthSeal, type V13TestFixtureSeal } from './authorityToken';
import { verifyV13FormalGrowthEvent } from './growthEventAuthority';
import { markV13CompletionRecordClaimed } from './completionAuthority';
import { V13_PRE_T12_MAX_DAO_FRUIT } from './realmConfig';

export interface V13DaoFruitGrantRequest {
  sourceId: string;
  sourceKind?: 'CHAPTER_MILESTONE' | 'TRIAL_CLEAR' | 'BOSS_FIRST_CLEAR' | 'NORMAL_IDLE_FARM';
  /** Optional assertion check only; actual reward ALWAYS comes from frozen event config */
  amount?: number;
  completionVoucher?: string;
  completionId?: string;
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
  /** Plain boolean is REJECTED; must pass Symbol-sealed testFixtureSeal in isolated tests */
  isTestFixtureContext?: boolean;
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13DaoFruitGrantResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

/**
 * WP-01 (P0-01) + WP-06: Permanent DaoFruit growth service (0..300; pre-T12 max 285; T12 grants +15 -> 300).
 * - Reward amount is strictly determined by frozen event registry (never caller-supplied).
 * - Requires verified completion voucher and open event (or Symbol-sealed isolated test fixture).
 * - Strictly forbids NORMAL_IDLE_FARM, unknown events, unopened events, wrong amounts, and duplicate claims.
 */
export function grantV13DaoFruit(
  state: Volume13State,
  req: V13DaoFruitGrantRequest
): V13DaoFruitGrantResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  if (req.sourceKind === 'NORMAL_IDLE_FARM') {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_FRUIT_IDLE_FARM_FORBIDDEN',
      errorDetail: 'DaoFruit cannot be obtained via repeatable normal idle farming',
      state,
    };
  }
  if (req.amount !== undefined && (!Number.isSafeInteger(req.amount) || req.amount <= 0)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INVALID_DAO_FRUIT_AMOUNT',
      errorDetail: `DaoFruit grant amount must be a positive safe integer; got ${String(req.amount)}`,
      state,
    };
  }

  const check = verifyV13FormalGrowthEvent(state, {
    eventId: req.sourceId,
    expectedCategory: 'DAO_FRUIT',
    completionVoucher: req.completionVoucher,
    completionId: req.completionId,
    requestedDaoFruitAmount: req.amount,
    isTestFixtureContext: req.isTestFixtureContext,
    testFixtureSeal: req.testFixtureSeal,
  });
  if (!check.ok || !check.eventDef || typeof check.eventDef.fixedReward.daoFruitAmount !== 'number') {
    return {
      ok: false,
      errorCode: check.errorCode ?? 'ERR_V13_GROWTH_EVENT_REJECTED',
      errorDetail: check.errorDetail ?? 'Formal DaoFruit event verification failed',
      state,
    };
  }

  const frozenAmount = check.eventDef.fixedReward.daoFruitAmount;
  const maxAllowed = state.realmStage === 'T12' ? 300 : V13_PRE_T12_MAX_DAO_FRUIT;
  if (state.daoFruit + frozenAmount > maxAllowed) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_FRUIT_CAP_EXCEEDED',
      errorDetail: `Granting +${frozenAmount} DaoFruit would exceed stage cap ${maxAllowed} (current=${state.daoFruit})`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('proofAndFruitService', 'V13_GRANT_DAO_FRUIT', check.usedSealedFixture);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: check.eventDef.txActionType,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_FRUIT_ADVANCE'],
      permanentClaim: {
        category: 'questOneTime',
        claimId: `DAO_FRUIT:${check.eventDef.eventId}`,
      },
      applyStateMutation: (draft) => {
        draft.daoFruit += frozenAmount;
        markV13CompletionRecordClaimed(draft, check.eventDef!.eventId, req.txId, req.timestamp);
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

export interface V13ProofAdvanceRequest {
  proofId: string;
  targetState: V13ProofState;
  sourceEventId: string;
  completionVoucher?: string;
  completionId?: string;
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
  isTestFixtureContext?: boolean;
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13ProofAdvanceResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

const PROOF_ORDER: readonly V13ProofState[] = ['S0', 'S1', 'S2', 'S3'];

/**
 * WP-01 (P0-01) + WP-06: 7-Proof state machine (P01..P07, S0 -> S1 -> S2 -> S3).
 * - Requires formal growth event verification & completion voucher matching exact proofId ownership.
 * - S3 can ONLY be reached inside the atomic T12 breakthrough transaction.
 */
export function advanceV13ProofState(
  state: Volume13State,
  req: V13ProofAdvanceRequest
): V13ProofAdvanceResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  if (!V13Registry.hasProof(req.proofId)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_UNKNOWN_PROOF_ID',
      errorDetail: `Unknown proof ID: ${req.proofId}`,
      state,
    };
  }
  if (req.targetState === 'S3') {
    return {
      ok: false,
      errorCode: 'ERR_V13_PROOF_S3_ONLY_VIA_T12',
      errorDetail: 'Proof S3 unification is exclusively granted inside the atomic T12 breakthrough transaction',
      state,
    };
  }

  const check = verifyV13FormalGrowthEvent(state, {
    eventId: req.sourceEventId,
    expectedCategory: 'PROOF_ADVANCE',
    completionVoucher: req.completionVoucher,
    completionId: req.completionId,
    requestedProofId: req.proofId,
    requestedProofTargetState: req.targetState,
    isTestFixtureContext: req.isTestFixtureContext,
    testFixtureSeal: req.testFixtureSeal,
  });
  if (!check.ok || !check.eventDef) {
    return {
      ok: false,
      errorCode: check.errorCode ?? 'ERR_V13_PROOF_EVENT_REJECTED',
      errorDetail: check.errorDetail ?? 'Formal proof event verification failed',
      state,
    };
  }

  const current = state.authoritiesAndProofs.proofStates[req.proofId];
  const curIdx = PROOF_ORDER.indexOf(current);
  const tgtIdx = PROOF_ORDER.indexOf(req.targetState);
  if (tgtIdx <= curIdx) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PROOF_REGRESSION_OR_DUPLICATE',
      errorDetail: `Proof ${req.proofId} cannot regress or duplicate: current=${current}, target=${req.targetState}`,
      state,
    };
  }
  if (tgtIdx !== curIdx + 1) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PROOF_SKIP_FORBIDDEN',
      errorDetail: `Proof ${req.proofId} must advance sequentially: current=${current}, target=${req.targetState}`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('proofAndFruitService', `V13_PROOF_${req.proofId}_${req.targetState}`, check.usedSealedFixture);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: check.eventDef.txActionType,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_PROOF_UPGRADE'],
      permanentClaim: {
        category: 'proofReward',
        claimId: `PROOF:${req.proofId}:${req.targetState}:${check.eventDef.eventId}`,
      },
      applyStateMutation: (draft) => {
        draft.authoritiesAndProofs.proofStates[req.proofId] = req.targetState;
        markV13CompletionRecordClaimed(draft, check.eventDef!.eventId, req.txId, req.timestamp);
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
