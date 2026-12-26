/**
 * WP-04: Nine Daos Growth & Research Engine (D0..D10).
 * All spends route through the single unified V13 transaction engine (no second balance).
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  type V13DaoLevel,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import {
  isValidV13TestFixtureSeal,
  mintV13DomainAuthSeal,
  type V13TestFixtureSeal,
} from '../authorityToken';
import {
  V13_DAO_FROZEN_ORIGIN_CURVE,
  V13_DAO_LEGACY_ORIGIN_CURVE,
  V13_DAO_MAP,
} from './daoRegistry';
import {
  V13_A02_DAO_LEVEL_COSTS,
  V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
} from '../../economy/authority02FrozenRegistry';
import {
  appendV13BoundedLedgerAndProof,
  isValidV13HostStateForPayment,
} from '../../economy/atomicPaymentService';

export interface V13DaoOpResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

export function recordV13DaoInsight(
  state: Volume13State,
  req: {
    daoId: string;
    insightGain: number;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13DaoOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  if (!V13_DAO_MAP[req.daoId]) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_DAO', errorDetail: `Unknown Dao ${req.daoId}`, state };
  }
  if (!Number.isSafeInteger(req.insightGain) || req.insightGain <= 0) {
    return { ok: false, errorCode: 'ERR_V13_INVALID_INSIGHT', errorDetail: 'insightGain must be a positive safe integer', state };
  }
  const authSeal = mintV13DomainAuthSeal('daoService', `V13_DAO_INSIGHT:${req.daoId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_DAO_INSIGHT:${req.daoId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_ADVANCE'],
      applyStateMutation: (draft) => {
        if (!draft.daosAndFusions.daoInsights) draft.daosAndFusions.daoInsights = {};
        draft.daosAndFusions.daoInsights[req.daoId] = (draft.daosAndFusions.daoInsights[req.daoId] ?? 0) + req.insightGain;
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export function recordV13DaoTrialClear(
  state: Volume13State,
  req: {
    daoId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    testFixtureSeal?: V13TestFixtureSeal;
  }
): V13DaoOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  if (!V13_DAO_MAP[req.daoId]) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_DAO', errorDetail: `Unknown Dao ${req.daoId}`, state };
  }
  const hasSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  if (!hasSeal) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_PENDING_CONTENT',
      errorDetail: `Formal Dao trial for ${req.daoId} is PENDING_CONTENT (IMPL-3/CONTENT); isolated test fixture seal required`,
      state,
    };
  }
  const authSeal = mintV13DomainAuthSeal('daoService', `V13_DAO_TRIAL_CLEAR:${req.daoId}`, hasSeal);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_DAO_TRIAL_CLEAR:${req.daoId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_ADVANCE'],
      permanentClaim: { category: 'questOneTime', claimId: `DAO_TRIAL_CLEAR:${req.daoId}` },
      applyStateMutation: (draft) => {
        if (!draft.daosAndFusions.clearedDaoTrials) draft.daosAndFusions.clearedDaoTrials = [];
        if (!draft.daosAndFusions.clearedDaoTrials.includes(req.daoId)) {
          draft.daosAndFusions.clearedDaoTrials.push(req.daoId);
        }
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export function upgradeV13DaoLevel(
  state: Volume13State,
  req: {
    daoId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): V13DaoOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const def = V13_DAO_MAP[req.daoId];
  if (!def) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_DAO', errorDetail: `Unknown Dao ${req.daoId} (only 9 Daos DAO-01..DAO-09 exist)`, state };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q6')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_PERMISSION_NOT_MET',
      errorDetail: `Dao research requires permission >= Q6, current=${state.authorityTier}`,
      state,
    };
  }

  const curLevel = (state.daosAndFusions.daoLevels[req.daoId] ?? 0) as V13DaoLevel;
  if (curLevel >= 10) {
    return { ok: false, errorCode: 'ERR_V13_DAO_MAX_LEVEL', errorDetail: `Dao ${req.daoId} is already at D10`, state };
  }
  const nextLevel = (curLevel + 1) as Exclude<V13DaoLevel, 0>;

  if (nextLevel === 9) {
    const cleared = state.daosAndFusions.clearedDaoTrials ?? [];
    if (!cleared.includes(req.daoId)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_DAO_D9_REQUIRES_TRIAL',
        errorDetail: `Dao ${req.daoId} D9 requires clearing its corresponding Dao trial first`,
        state,
      };
    }
  }
  if (nextLevel === 10 && state.realmStage !== 'T12') {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_D10_REQUIRES_T12',
      errorDetail: `Dao ${req.daoId} D10 is strictly post-T12 only (current=${state.realmStage})`,
      state,
    };
  }

  const formalAll9 = V13_A02_DAO_LEVEL_COSTS[nextLevel];
  const copperCost = formalAll9?.copper ?? 0;
  if (copperCost > 0) {
    if (!req.hostState || !isValidV13HostStateForPayment(req.hostState)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_HOST_STATE_REQUIRED_FOR_COPPER_PAYMENT',
        errorDetail: `Dao ${req.daoId} D${nextLevel} requires genuine hostState to validate and deduct copper=${copperCost}`,
        state,
      };
    }
    if (req.hostState.copper < copperCost) {
      return {
        ok: false,
        errorCode: 'ERR_V13_INSUFFICIENT_COPPER',
        errorDetail: `Dao ${req.daoId} D${nextLevel} requires host copper=${copperCost}, have=${req.hostState.copper}`,
        state,
      };
    }
  }

  let costs: Partial<Record<keyof Volume13State['currencies'], number>> = {
    ...def.upgradeCostsByTargetLevel[nextLevel],
  };
  // Chapter 4/5 early-stage deferral/alternative for DAO-02 (生道):
  // Before true_self_mark opens in Chapter 6 (authorityTier < Q9), D3..D5 may substitute primal_source
  // at 2:1 when true_self_mark is insufficient so Life Dao builds (BP-02 / BP-05) are never hard-blocked in Ch4/Ch5.
  if (
    req.daoId === 'DAO-02' &&
    nextLevel >= 3 &&
    nextLevel <= 5 &&
    (costs.true_self_mark ?? 0) > 0 &&
    state.currencies.true_self_mark < (costs.true_self_mark ?? 0) &&
    V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q9')
  ) {
    const subPrimal = (costs.true_self_mark ?? 1) * 2;
    delete costs.true_self_mark;
    costs.primal_source = (costs.primal_source ?? 0) + subPrimal;
  }
  const copperBefore = req.hostState ? req.hostState.copper : 0;
  const copperAfter = req.hostState ? copperBefore - copperCost : 0;
  const authSeal = mintV13DomainAuthSeal('daoService', `V13_DAO_UPGRADE:${req.daoId}:D${nextLevel}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_DAO_UPGRADE:${req.daoId}:D${nextLevel}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_ADVANCE'],
      costs,
      applyStateMutation: (draft) => {
        draft.daosAndFusions.daoLevels[req.daoId] = nextLevel;
        draft.economicAuthorityVersion = V13_FORMAL_ECONOMIC_AUTHORITY_VERSION;
        appendV13BoundedLedgerAndProof(draft, {
          transactionId: req.txId,
          timestampMs: req.timestamp,
          saveSlotId: 'active',
          actionId: `V13_DAO_UPGRADE:${req.daoId}:D${nextLevel}`,
          productionConfigId: `DAO:${req.daoId}:D${nextLevel}`,
          fromLevel: curLevel,
          targetLevel: nextLevel,
          costAll9: {
            dao_origin: costs.dao_origin ?? 0,
            primal_source: costs.primal_source ?? 0,
            time_crystal: costs.time_crystal ?? 0,
            karma_shard: costs.karma_shard ?? 0,
            void_essence: costs.void_essence ?? 0,
            true_self_mark: costs.true_self_mark ?? 0,
            world_heart: costs.world_heart ?? 0,
            transcend_mark: costs.transcend_mark ?? 0,
            copper: copperCost,
          },
          balanceBefore: { ...state.currencies, copper: copperBefore },
          balanceAfter: { ...draft.currencies, copper: copperAfter },
          stateRevision: draft.stateRevision,
          callChain: 'daoService.upgradeV13DaoLevel',
          authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
        });
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  if (txRes.ok && req.hostState) {
    req.hostState.copper = copperAfter;
    req.hostState.volume13 = txRes.state;
  }

  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export type V13DaoReconciliationMode =
  | 'VERIFIED_REFUND'
  | 'DETERMINISTIC_COMPAT_COMPENSATION'
  | 'NO_OP';

export interface V13DaoOverchargeReconcileResult extends V13DaoOpResult {
  readonly alreadyReconciled: boolean;
  readonly reconciliationMode: V13DaoReconciliationMode;
  readonly verifiedReceiptCount: number;
  readonly refundedDaoOrigin: number;
  readonly perDaoDiffs: Readonly<Record<string, { readonly level: number; readonly legacyPaid: number; readonly frozenCost: number; readonly refund: number }>>;
}

/**
 * D56 / D62 Idempotent & Auditable Legacy Dao Cost Overcharge Reconciliation:
 * - Strictly requires either verified historical spend receipts (`verifiedHistoricalTxIds` matched in txReplayLog)
 *   OR explicit legacy-version provenance (`legacyCurveConfirmed: true`, explicitly classified as
 *   `DETERMINISTIC_COMPAT_COMPENSATION` rather than verified historical spend).
 * - Never mints refunds solely from Dao levels when provenance is absent (`NO_OP`, refund = 0).
 * - Never deletes player Dao levels, never grants free levels, and enforces single-claim idempotency.
 */
export function reconcileV13LegacyDaoOvercharge(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    legacyCurveConfirmed: boolean;
    verifiedHistoricalTxIds?: readonly string[];
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13DaoOverchargeReconcileResult {
  const claimId = 'MIGRATION:D56_DAO_COST_RECONCILE';
  if (state.permanentClaims.questOneTime.includes(claimId)) {
    return {
      ok: true,
      errorCode: null,
      errorDetail: null,
      state,
      alreadyReconciled: true,
      reconciliationMode: 'NO_OP',
      verifiedReceiptCount: 0,
      refundedDaoOrigin: 0,
      perDaoDiffs: {},
    };
  }

  const matchedReceipts = (req.verifiedHistoricalTxIds ?? []).filter((id) =>
    state.txReplayLog.some((entry) => entry.txId === id && entry.outcome === 'COMMITTED')
  );
  const hasVerifiedReceipts = matchedReceipts.length > 0;
  const mode: V13DaoReconciliationMode = hasVerifiedReceipts
    ? 'VERIFIED_REFUND'
    : req.legacyCurveConfirmed
      ? 'DETERMINISTIC_COMPAT_COMPENSATION'
      : 'NO_OP';

  const perDaoDiffs: Record<string, { level: number; legacyPaid: number; frozenCost: number; refund: number }> = {};
  let totalRefund = 0;

  if (mode !== 'NO_OP') {
    for (const [daoId, lvRaw] of Object.entries(state.daosAndFusions.daoLevels ?? {})) {
      const lv = Math.max(0, Math.min(10, Number(lvRaw ?? 0)));
      if (lv <= 0 || !V13_DAO_MAP[daoId]) continue;
      let legacyPaid = 0;
      let frozenCost = 0;
      for (let i = 1; i <= lv; i++) {
        legacyPaid += V13_DAO_LEGACY_ORIGIN_CURVE[i] ?? 0;
        frozenCost += V13_DAO_FROZEN_ORIGIN_CURVE[i] ?? 0;
      }
      const diff = Math.max(0, legacyPaid - frozenCost);
      perDaoDiffs[daoId] = { level: lv, legacyPaid, frozenCost, refund: diff };
      totalRefund += diff;
    }
  }

  const authSeal = mintV13DomainAuthSeal('daoService', 'V13_D56_DAO_COST_RECONCILE', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'V13_D56_DAO_COST_RECONCILE',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_ADVANCE'],
      rewards: totalRefund > 0 ? { dao_origin: totalRefund } : undefined,
      permanentClaim: { category: 'questOneTime', claimId },
    },
    req.persistenceAdapter,
    authSeal
  );

  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    alreadyReconciled: false,
    reconciliationMode: txRes.ok ? mode : 'NO_OP',
    verifiedReceiptCount: matchedReceipts.length,
    refundedDaoOrigin: txRes.ok ? totalRefund : 0,
    perDaoDiffs,
  };
}
