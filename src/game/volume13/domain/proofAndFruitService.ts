import type { V13PersistenceAdapter, V13ProofState, Volume13State } from '../types';
import { V13Registry } from '../registry';
import { executeV13Transaction } from '../transactions/txEngine';
import { mintV13DomainAuthSeal } from './authorityToken';
import { V13_POST_T12_MAX_DAO_FRUIT, V13_PRE_T12_MAX_DAO_FRUIT } from './realmConfig';

export interface V13DaoFruitGrantRequest {
  sourceId: string;
  sourceKind: 'CHAPTER_MILESTONE' | 'TRIAL_CLEAR' | 'BOSS_FIRST_CLEAR' | 'NORMAL_IDLE_FARM';
  amount: number;
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
  isTestFixtureContext?: boolean;
}

export interface V13DaoFruitGrantResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

/**
 * WP-06: Permanent DaoFruit growth service (0..300; pre-T12 max 285; T12 grants +15 -> 300).
 * - Non-consumable, non-regressive, strictly deduplicated by permanent claim.
 * - Strictly forbids infinite farming via NORMAL_IDLE_FARM.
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
  if (!Number.isSafeInteger(req.amount) || req.amount <= 0) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INVALID_DAO_FRUIT_AMOUNT',
      errorDetail: `DaoFruit grant amount must be a positive safe integer; got ${String(req.amount)}`,
      state,
    };
  }
  const cap = state.realmStage === 'T12' ? V13_POST_T12_MAX_DAO_FRUIT : V13_PRE_T12_MAX_DAO_FRUIT;
  if (state.daoFruit + req.amount > cap) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_FRUIT_CAP_EXCEEDED',
      errorDetail: `DaoFruit grant (${state.daoFruit} + ${req.amount}) exceeds cap ${cap} for stage ${state.realmStage}`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('proofAndFruitService', 'V13_DAO_FRUIT_GRANT', Boolean(req.isTestFixtureContext));
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_DAO_FRUIT_GRANT:${req.sourceId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_FRUIT_ADVANCE'],
      permanentClaim: {
        category: 'proofReward',
        claimId: `DAO_FRUIT_${req.sourceId}`,
      },
      applyStateMutation: (draft) => {
        draft.daoFruit += req.amount;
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

const PROOF_ORDER: readonly V13ProofState[] = ['S0', 'S1', 'S2', 'S3'];

export interface V13ProofAdvanceRequest {
  proofId: string;
  targetState: V13ProofState;
  sourceEventId: string;
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
  isTestFixtureContext?: boolean;
}

export interface V13ProofAdvanceResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

/**
 * WP-06: Seven Proofs state machine (S0 -> S1 -> S2; S3 ONLY via T12 atomic breakthrough).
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
      errorDetail: `Unknown proofId "${req.proofId}"`,
      state,
    };
  }
  if (req.targetState === 'S3') {
    return {
      ok: false,
      errorCode: 'ERR_V13_PROOF_S3_ONLY_VIA_T12_BREAKTHROUGH',
      errorDetail: 'Proof state S3 can ONLY be granted uniformly inside the atomic T12 breakthrough transaction',
      state,
    };
  }

  const cur = state.authoritiesAndProofs.proofStates[req.proofId];
  const curIdx = PROOF_ORDER.indexOf(cur);
  const tgtIdx = PROOF_ORDER.indexOf(req.targetState);
  if (tgtIdx !== curIdx + 1) {
    return {
      ok: false,
      errorCode: 'ERR_V13_PROOF_TRANSITION_INVALID',
      errorDetail: `Proof ${req.proofId} requires sequential S0->S1->S2 transition; current=${cur}, target=${req.targetState}`,
      state,
    };
  }

  const seal = mintV13DomainAuthSeal('proofAndFruitService', 'V13_PROOF_ADVANCE', Boolean(req.isTestFixtureContext));
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_PROOF_ADVANCE:${req.proofId}:${req.targetState}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_PROOF_UPGRADE'],
      permanentClaim: {
        category: 'proofReward',
        claimId: `PROOF_${req.proofId}_${req.targetState}_${req.sourceEventId}`,
      },
      applyStateMutation: (draft) => {
        draft.authoritiesAndProofs.proofStates[req.proofId] = req.targetState;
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
