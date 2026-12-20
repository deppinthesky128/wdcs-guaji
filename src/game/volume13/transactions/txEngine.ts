import {
  V13_CURRENCY_KEYS,
  type Volume13State,
  type V13TransactionRequest,
  type V13TransactionResult,
  type V13TxErrorCode,
  type V13PersistenceAdapter,
} from '../types';
import { cloneVolume13State } from '../state/defaultState';
import { validateVolume13State, permissionIndex, stageIndex } from '../validation/validator';
import { hasPermanentClaim, recordPermanentClaim, appendTxReplayLog, hasRecentTxId } from './claimLedger';

function failTx(
  original: Volume13State,
  txId: string,
  errorCode: V13TxErrorCode,
  errorDetail: string
): V13TransactionResult {
  return {
    ok: false,
    txId,
    errorCode,
    errorDetail,
    state: original,
    rolledBack: true,
    persisted: false,
    atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST',
  };
}

/**
 * Atomic Volume 13 Transaction Kernel (WP-06 & WP-07).
 *
 * Execution sequence:
 * 1. Reject quarantined state immediately (blocks unsafe writeback).
 * 2. Validate ALL preconditions BEFORE any deduction or mutation:
 *    - Duplicate txId in txReplayLog
 *    - Duplicate permanentClaim in unbounded PermanentClaimsLedger (even across different txIds & >512 evictions)
 *    - Stage & permission prerequisites
 *    - Cost & reward finiteness / non-negativity + currency balance sufficiency
 * 3. Build isolated candidate state clone & apply atomic deductions + rewards + claim + mutation.
 * 4. Validate candidate state against full V13 invariants (D09..D12).
 * 5. Persist via single-record persistence adapter (if provided); on failure, roll back completely to original state.
 */
export function executeV13Transaction(
  currentState: Volume13State,
  req: V13TransactionRequest,
  persistence?: V13PersistenceAdapter
): V13TransactionResult {
  // 1. Quarantine guard
  if (currentState.quarantine?.quarantined) {
    return failTx(currentState, req.txId, 'TX_ERR_QUARANTINED_STATE', 'Cannot execute transactions on quarantined V13 state');
  }

  // 2a. Duplicate txId guard
  if (!req.txId || hasRecentTxId(currentState.txReplayLog, req.txId)) {
    return failTx(currentState, req.txId, 'TX_ERR_DUPLICATE_TX_ID', `Duplicate or empty txId: ${req.txId}`);
  }

  // 2b. Unbounded permanent claim guard (independent of 512-entry txReplayLog)
  if (req.permanentClaim) {
    if (hasPermanentClaim(currentState.permanentClaims, req.permanentClaim.category, req.permanentClaim.claimId)) {
      return failTx(
        currentState,
        req.txId,
        'TX_ERR_DUPLICATE_PERMANENT_CLAIM',
        `Permanent claim already granted: ${req.permanentClaim.category}:${req.permanentClaim.claimId}`
      );
    }
  }

  // 2c. Permission check BEFORE any deduction
  if (req.requiredPermission && permissionIndex(currentState.authorityTier) < permissionIndex(req.requiredPermission)) {
    return failTx(
      currentState,
      req.txId,
      'TX_ERR_INSUFFICIENT_PERMISSION',
      `Required permission ${req.requiredPermission}, current ${currentState.authorityTier}`
    );
  }

  // 2d. Stage check BEFORE any deduction
  if (req.requiredStage && stageIndex(currentState.realmStage) < stageIndex(req.requiredStage)) {
    return failTx(
      currentState,
      req.txId,
      'TX_ERR_INSUFFICIENT_STAGE',
      `Required stage ${req.requiredStage}, current ${currentState.realmStage}`
    );
  }

  // 2e. Validate all costs & rewards + check balances BEFORE any mutation
  if (req.costs) {
    for (const [k, amount] of Object.entries(req.costs)) {
      if (!V13_CURRENCY_KEYS.includes(k as (typeof V13_CURRENCY_KEYS)[number])) {
        return failTx(currentState, req.txId, 'TX_ERR_INVALID_COST_OR_REWARD', `Unknown currency key in costs: ${k}`);
      }
      if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
        return failTx(currentState, req.txId, 'TX_ERR_INVALID_COST_OR_REWARD', `Invalid cost amount for ${k}: ${String(amount)}`);
      }
      const cur = currentState.currencies[k as keyof Volume13State['currencies']];
      if (cur < amount) {
        return failTx(currentState, req.txId, 'TX_ERR_INSUFFICIENT_CURRENCY', `Insufficient ${k}: need ${amount}, have ${cur}`);
      }
    }
  }

  if (req.rewards) {
    for (const [k, amount] of Object.entries(req.rewards)) {
      if (!V13_CURRENCY_KEYS.includes(k as (typeof V13_CURRENCY_KEYS)[number])) {
        return failTx(currentState, req.txId, 'TX_ERR_INVALID_COST_OR_REWARD', `Unknown currency key in rewards: ${k}`);
      }
      if (typeof amount !== 'number' || !Number.isFinite(amount) || amount < 0) {
        return failTx(currentState, req.txId, 'TX_ERR_INVALID_COST_OR_REWARD', `Invalid reward amount for ${k}: ${String(amount)}`);
      }
    }
  }

  // 3. Build isolated candidate state
  const candidate = cloneVolume13State(currentState);
  if (req.costs) {
    for (const [k, amount] of Object.entries(req.costs)) {
      if (typeof amount === 'number' && amount > 0) {
        candidate.currencies[k as keyof Volume13State['currencies']] -= amount;
      }
    }
  }
  if (req.rewards) {
    for (const [k, amount] of Object.entries(req.rewards)) {
      if (typeof amount === 'number' && amount > 0) {
        candidate.currencies[k as keyof Volume13State['currencies']] += amount;
      }
    }
  }
  if (req.permanentClaim) {
    recordPermanentClaim(candidate.permanentClaims, req.permanentClaim.category, req.permanentClaim.claimId);
  }
  if (req.applyStateMutation) {
    try {
      req.applyStateMutation(candidate);
    } catch (err) {
      return failTx(
        currentState,
        req.txId,
        'TX_ERR_MUTATION_THREW',
        err instanceof Error ? err.message : String(err)
      );
    }
  }

  candidate.txReplayLog = appendTxReplayLog(candidate.txReplayLog, {
    txId: req.txId,
    actionType: req.actionType,
    timestamp: req.timestamp,
    outcome: 'COMMITTED',
  });

  // 4. Validate candidate state invariants
  const validation = validateVolume13State(candidate);
  if (!validation.ok) {
    return failTx(
      currentState,
      req.txId,
      'TX_ERR_CANDIDATE_VALIDATION_FAILED',
      validation.diagnostics.filter((d) => d.severity === 'FATAL_QUARANTINE').map((d) => d.code).join(', ')
    );
  }

  // 5. Persist atomically as single record (if adapter supplied)
  if (persistence) {
    const pRes = persistence.persist(candidate);
    if (!pRes.ok) {
      return failTx(
        currentState,
        req.txId,
        'TX_ERR_PERSISTENCE_FAILED',
        pRes.error ?? 'Persistence adapter returned ok=false'
      );
    }
  }

  return {
    ok: true,
    txId: req.txId,
    errorCode: null,
    errorDetail: null,
    state: candidate,
    rolledBack: false,
    persisted: Boolean(persistence),
    atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST',
  };
}
