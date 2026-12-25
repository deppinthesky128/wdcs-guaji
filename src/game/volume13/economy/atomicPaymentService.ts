/**
 * WP-02 / D185: Unified 9-Resource Atomic Payment Engine (`XIII-ECONOMY-AUTHORITY-02`).
 *
 * Enforces the mandatory 10-step atomic transaction pipeline across V13 8 currencies + Host Copper:
 *  1. Read formal incremental 9-resource cost from `authority02FrozenRegistry.ts` (fail closed on missing/invalid).
 *  2. Validate real production permission & realm stage.
 *  3. Validate current growth state (no repeat upgrade, no illegal level jump, no already-max).
 *  4. Validate all 9 resource balances (8 V13 currencies + real host copper; NEVER a fake V13 copper balance).
 *  5. Validate D124 Origin Reconstruction Reserve (`V13_ORIGIN_RECONSTRUCTION_RESERVE`).
 *  6. Build isolated candidate state (cloned Volume13State + candidate host copper).
 *  7. Atomically deduct V13 8 currencies + host copper.
 *  8. Update growth state + append traceable `V13FormalPaymentLedgerEntry` + `txReplayLog` + `stateRevision + 1`.
 *  9. Commit via `persistenceAdapter` if provided (with optimistic `expectedStateRevision` concurrency check).
 * 10. Roll back BOTH Volume13State AND host copper completely on any error or persistence failure.
 */

import type { GameState } from '../../types';
import {
  V13_CURRENCY_KEYS,
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  V13_TX_REPLAY_LOG_LIMIT,
  type V13All9BalancesSnapshot,
  type V13ArchivedLedgerSummary,
  type V13FormalPaymentLedgerEntry,
  type V13PermanentPaymentProofEntry,
  type V13PermissionLevel,
  type V13PersistenceAdapter,
  type V13RealmStage,
  type V13TrustedRefundReceipt,
  type Volume13State,
} from '../types';
import { cloneVolume13State } from '../state/defaultState';
import {
  evaluateOriginReconstructionReserve,
  type V13ReserveSpendCategory,
} from '../domain/worldReconstruction/originReserveService';
import {
  V13_ALL9_RESOURCE_ORDER,
  V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
  isValidV13All9Cost,
  resolveV13FormalCostByConfigId,
  type V13All9Cost,
} from './authority02FrozenRegistry';

export const V13_FORMAL_PAYMENT_LEDGER_LIMIT = 1500 as const;

export function buildV13PermanentProofKey(
  actionId: string,
  productionConfigId: string,
  targetLevel: number | string
): string {
  return `${actionId}::${productionConfigId}::${String(targetLevel)}`;
}

function createZeroAll9Snapshot(): V13All9BalancesSnapshot {
  return Object.freeze({
    dao_origin: 0,
    primal_source: 0,
    time_crystal: 0,
    karma_shard: 0,
    void_essence: 0,
    true_self_mark: 0,
    world_heart: 0,
    transcend_mark: 0,
    copper: 0,
  });
}

function addAll9Snapshots(
  a: V13All9BalancesSnapshot,
  b: V13All9BalancesSnapshot
): V13All9BalancesSnapshot {
  return Object.freeze({
    dao_origin: a.dao_origin + b.dao_origin,
    primal_source: a.primal_source + b.primal_source,
    time_crystal: a.time_crystal + b.time_crystal,
    karma_shard: a.karma_shard + b.karma_shard,
    void_essence: a.void_essence + b.void_essence,
    true_self_mark: a.true_self_mark + b.true_self_mark,
    world_heart: a.world_heart + b.world_heart,
    transcend_mark: a.transcend_mark + b.transcend_mark,
    copper: a.copper + b.copper,
  });
}

/**
 * D197: Validate that hostState is a genuine, non-forged GameState object with safe copper balance.
 */
export function isValidV13HostStateForPayment(hostState: unknown): hostState is GameState {
  if (!hostState || typeof hostState !== 'object' || Array.isArray(hostState)) return false;
  const hs = hostState as Record<string, unknown>;
  if (!isSafeNonNegInt(hs.copper)) return false;
  if (hs.__forged === true || hs.forged === true || hs.isVirtualCopper === true) return false;
  const hasCoreHostShape =
    typeof hs.realmIndex === 'number' ||
    typeof hs.saveVersion === 'number' ||
    typeof hs.level === 'number' ||
    (hs.player !== undefined && typeof hs.player === 'object' && hs.player !== null);
  return hasCoreHostShape;
}

/**
 * D199-A: Validate tiered formal payment ledger integrity (fail closed on corrupted ledger).
 */
export function validateV13PaymentLedgerIntegrity(
  state: Volume13State
): { ok: boolean; errorCode?: string; errorDetail?: string } {
  if (state.economicPaymentLedger !== undefined) {
    if (!Array.isArray(state.economicPaymentLedger)) {
      return { ok: false, errorCode: 'ERR_V13_CORRUPTED_LEDGER', errorDetail: 'economicPaymentLedger must be an array' };
    }
    for (const e of state.economicPaymentLedger) {
      if (
        !e ||
        typeof e !== 'object' ||
        typeof e.transactionId !== 'string' ||
        !e.transactionId ||
        typeof e.productionConfigId !== 'string' ||
        !isValidV13All9Cost(e.costAll9)
      ) {
        return { ok: false, errorCode: 'ERR_V13_CORRUPTED_LEDGER', errorDetail: 'Corrupted economicPaymentLedger entry' };
      }
    }
  }
  if (state.economicPaymentProofIndex !== undefined) {
    if (!state.economicPaymentProofIndex || typeof state.economicPaymentProofIndex !== 'object' || Array.isArray(state.economicPaymentProofIndex)) {
      return { ok: false, errorCode: 'ERR_V13_CORRUPTED_LEDGER', errorDetail: 'economicPaymentProofIndex must be a record object' };
    }
    for (const [k, p] of Object.entries(state.economicPaymentProofIndex)) {
      if (!p || typeof p !== 'object' || p.proofKey !== k || typeof p.transactionId !== 'string' || !p.transactionId || !isValidV13All9Cost(p.costAll9)) {
        return { ok: false, errorCode: 'ERR_V13_CORRUPTED_LEDGER', errorDetail: `Corrupted permanent proof entry: ${k}` };
      }
    }
  }
  if (state.economicCommittedTxIds !== undefined) {
    if (!Array.isArray(state.economicCommittedTxIds) || state.economicCommittedTxIds.some((id) => typeof id !== 'string' || !id)) {
      return { ok: false, errorCode: 'ERR_V13_CORRUPTED_LEDGER', errorDetail: 'economicCommittedTxIds must be an array of non-empty strings' };
    }
  }
  if (state.economicArchivedLedgerSummary !== undefined) {
    const s = state.economicArchivedLedgerSummary;
    if (!s || typeof s !== 'object' || !isSafeNonNegInt(s.archivedCount) || !isValidV13All9Cost(s.archivedCostTotalsAll9)) {
      return { ok: false, errorCode: 'ERR_V13_CORRUPTED_LEDGER', errorDetail: 'economicArchivedLedgerSummary is corrupted' };
    }
  }
  return { ok: true };
}

/**
 * D199-A: Find trusted original payment evidence by transactionId across both recent ledger and permanent proof index.
 */
export function findV13TrustedPaymentEvidence(
  state: Volume13State,
  transactionId: string
): { found: boolean; source: 'RECENT_LEDGER' | 'PERMANENT_PROOF_INDEX' | null; costAll9: V13All9Cost | null; alreadyRefunded: boolean } {
  const alreadyRefunded = Boolean(state.economicTrustedRefundReceipts?.[transactionId]);
  const recent = (state.economicPaymentLedger ?? []).find((e) => e.transactionId === transactionId);
  if (recent) {
    return { found: true, source: 'RECENT_LEDGER', costAll9: recent.costAll9, alreadyRefunded };
  }
  const proof = Object.values(state.economicPaymentProofIndex ?? {}).find((p) => p.transactionId === transactionId);
  if (proof) {
    return { found: true, source: 'PERMANENT_PROOF_INDEX', costAll9: proof.costAll9, alreadyRefunded };
  }
  return { found: false, source: null, costAll9: null, alreadyRefunded };
}

/**
 * D199-A: Record a trusted refund receipt idempotently (prevents double refund before or after compaction).
 */
export function recordV13TrustedRefundReceipt(
  state: Volume13State,
  receipt: V13TrustedRefundReceipt
): { ok: boolean; errorCode?: string; state: Volume13State } {
  const ev = findV13TrustedPaymentEvidence(state, receipt.originalTransactionId);
  if (!ev.found || !ev.costAll9) {
    return { ok: false, errorCode: 'ERR_V13_UNVERIFIABLE_REFUND_EVIDENCE', state };
  }
  if (ev.alreadyRefunded) {
    return { ok: false, errorCode: 'ERR_V13_DUPLICATE_REFUND_REJECTED', state };
  }
  const next = cloneVolume13State(state);
  next.economicTrustedRefundReceipts = {
    ...(next.economicTrustedRefundReceipts ?? {}),
    [receipt.originalTransactionId]: Object.freeze({ ...receipt }),
  };
  return { ok: true, state: next };
}

export interface V13Atomic9ResourcePaymentRequest {
  readonly transactionId: string;
  readonly actionId: string;
  readonly productionConfigId: string;
  /** Optional explicit cost override ONLY when aggregated across consecutive verified levels (e.g. batch upgrade). */
  readonly validatedBatchCostAll9?: V13All9Cost;
  readonly fromLevel: number | string;
  readonly targetLevel: number | string;
  readonly timestampMs: number;
  readonly callChain: string;
  readonly saveSlotId?: string;
  readonly requiredPermission?: V13PermissionLevel;
  readonly requiredStage?: V13RealmStage;
  readonly reserveCategory: V13ReserveSpendCategory;
  readonly reserveTargetWorldId?: string;
  readonly expectedStateRevision?: number;
  readonly hostState?: GameState;
  readonly persistenceAdapter?: V13PersistenceAdapter;
  readonly validateCurrentState?: (state: Volume13State) => { ok: boolean; errorCode?: string; errorDetail?: string };
  readonly applyGrowthMutation: (draft: Volume13State) => void;
}

export interface V13Atomic9ResourcePaymentResult {
  readonly ok: boolean;
  readonly rolledBack: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly hostCopperAfter: number | null;
  readonly costAll9: V13All9Cost | null;
  readonly ledgerEntry: V13FormalPaymentLedgerEntry | null;
}

function isSafeNonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

function snapshotBalances(v13: Volume13State, hostCopper: number): V13All9BalancesSnapshot {
  return Object.freeze({
    dao_origin: v13.currencies.dao_origin,
    primal_source: v13.currencies.primal_source,
    time_crystal: v13.currencies.time_crystal,
    karma_shard: v13.currencies.karma_shard,
    void_essence: v13.currencies.void_essence,
    true_self_mark: v13.currencies.true_self_mark,
    world_heart: v13.currencies.world_heart,
    transcend_mark: v13.currencies.transcend_mark,
    copper: hostCopper,
  });
}

export function executeV13Atomic9ResourcePayment(
  originalState: Volume13State,
  req: V13Atomic9ResourcePaymentRequest
): V13Atomic9ResourcePaymentResult {
  const hostCopperBefore = req.hostState ? req.hostState.copper : null;
  const fail = (
    errorCode: string,
    errorDetail: string,
    rolledBack = false
  ): V13Atomic9ResourcePaymentResult => ({
    ok: false,
    rolledBack,
    errorCode,
    errorDetail,
    state: originalState,
    hostCopperAfter: hostCopperBefore,
    costAll9: null,
    ledgerEntry: null,
  });

  // 0. Basic guards: unlocked, quarantine, ledger integrity, txId, concurrency revision
  if (!originalState.unlocked) {
    return fail('ERR_V13_NOT_UNLOCKED', 'Volume 13 is not unlocked');
  }
  if (originalState.quarantine?.quarantined) {
    return fail('TX_ERR_QUARANTINED_STATE', 'Volume 13 state is quarantined read-only');
  }
  const ledgerCheck = validateV13PaymentLedgerIntegrity(originalState);
  if (!ledgerCheck.ok) {
    return fail(ledgerCheck.errorCode ?? 'ERR_V13_CORRUPTED_LEDGER', ledgerCheck.errorDetail ?? 'Corrupted payment ledger');
  }
  if (!req.transactionId || typeof req.transactionId !== 'string') {
    return fail('ERR_V13_INVALID_TX_ID', 'transactionId must be a non-empty string');
  }
  if (!Number.isSafeInteger(req.timestampMs) || req.timestampMs < 0) {
    return fail('ERR_V13_INVALID_TIMESTAMP', 'timestampMs must be a non-negative safe integer');
  }
  if (
    req.expectedStateRevision !== undefined &&
    req.expectedStateRevision !== originalState.stateRevision
  ) {
    return fail(
      'TX_ERR_STALE_SNAPSHOT_CONFLICT',
      `Concurrent modification detected: expected revision ${req.expectedStateRevision}, actual ${originalState.stateRevision}`
    );
  }
  if (originalState.txReplayLog.some((e) => e.txId === req.transactionId)) {
    return fail('TX_ERR_DUPLICATE_TX_ID', `Duplicate transactionId rejected: ${req.transactionId}`);
  }
  if (
    (originalState.economicPaymentLedger ?? []).some((e) => e.transactionId === req.transactionId) ||
    (originalState.economicCommittedTxIds ?? []).includes(req.transactionId) ||
    Object.values(originalState.economicPaymentProofIndex ?? {}).some((p) => p.transactionId === req.transactionId)
  ) {
    return fail('TX_ERR_DUPLICATE_TX_ID', `Duplicate formal ledger transactionId: ${req.transactionId}`);
  }

  // 1. Resolve formal incremental 9-resource cost (fail closed — NEVER default to free)
  const resolvedCost = req.validatedBatchCostAll9 ?? resolveV13FormalCostByConfigId(req.productionConfigId);
  if (!resolvedCost) {
    return fail(
      'ERR_V13_MISSING_FORMAL_COST_CONFIG',
      `Formal economic cost config not found for productionConfigId="${req.productionConfigId}"`
    );
  }
  if (!isValidV13All9Cost(resolvedCost)) {
    return fail(
      'ERR_V13_INVALID_COST_VECTOR',
      `Cost vector for "${req.productionConfigId}" contains NaN, Infinity, negative, or non-integer value`
    );
  }

  // 2. Validate real production permission & realm stage
  if (req.requiredPermission) {
    if (
      V13_PERMISSION_LEVELS.indexOf(originalState.authorityTier) <
      V13_PERMISSION_LEVELS.indexOf(req.requiredPermission)
    ) {
      return fail(
        'TX_ERR_INSUFFICIENT_PERMISSION',
        `Requires permission >= ${req.requiredPermission}, actual=${originalState.authorityTier}`
      );
    }
  }
  if (req.requiredStage) {
    if (
      V13_REALM_STAGES.indexOf(originalState.realmStage) <
      V13_REALM_STAGES.indexOf(req.requiredStage)
    ) {
      return fail(
        'TX_ERR_INSUFFICIENT_STAGE',
        `Requires realmStage >= ${req.requiredStage}, actual=${originalState.realmStage}`
      );
    }
  }

  // 3. Validate current growth state (no repeat upgrade, no illegal level jump)
  if (req.validateCurrentState) {
    const check = req.validateCurrentState(originalState);
    if (!check.ok) {
      return fail(
        check.errorCode ?? 'ERR_V13_INVALID_GROWTH_STATE',
        check.errorDetail ?? 'Current growth state rejected transaction'
      );
    }
  }

  // 4. Validate all 9 resource balances (8 V13 currencies + real host copper)
  for (const key of V13_CURRENCY_KEYS) {
    const bal = originalState.currencies[key];
    if (!isSafeNonNegInt(bal)) {
      return fail(
        'ERR_V13_INVALID_BALANCE_VALUE',
        `Corrupted V13 currency balance ${key}=${String(bal)}`
      );
    }
    if (bal < resolvedCost[key]) {
      return fail(
        'TX_ERR_INSUFFICIENT_CURRENCY',
        `Insufficient ${key}: need ${resolvedCost[key]}, have ${bal}`
      );
    }
  }
  // 4b. D197: Strict real hostState copper validation whenever copper > 0 (NEVER bypass or fabricate virtual copper)
  if (resolvedCost.copper > 0) {
    if (req.hostState === undefined || req.hostState === null) {
      return fail(
        'TX_ERR_MISSING_HOST_STATE',
        `Formal cost requires ${resolvedCost.copper} host copper, but hostState is missing`
      );
    }
    if (!isValidV13HostStateForPayment(req.hostState)) {
      return fail(
        'TX_ERR_INVALID_HOST_STATE',
        `Invalid or forged hostState supplied for copper payment (${resolvedCost.copper})`
      );
    }
    if (req.hostState.copper < resolvedCost.copper) {
      return fail(
        'ERR_V13_INSUFFICIENT_COPPER',
        `Insufficient host copper: need ${resolvedCost.copper}, have ${req.hostState.copper}`
      );
    }
  } else if (req.hostState !== undefined && req.hostState !== null) {
    if (!isValidV13HostStateForPayment(req.hostState)) {
      return fail(
        'TX_ERR_INVALID_HOST_STATE',
        'Invalid or forged hostState supplied'
      );
    }
  }

  // 5. Validate D124 Origin Reconstruction Reserve
  const reserveEval = evaluateOriginReconstructionReserve(
    originalState,
    {
      world_heart: resolvedCost.world_heart,
      transcend_mark: resolvedCost.transcend_mark,
    },
    {
      category: req.reserveCategory,
      targetWorldId: req.reserveTargetWorldId,
      actionType: req.actionId,
    }
  );
  if (!reserveEval.allowed) {
    return fail(
      reserveEval.errorCode ?? 'ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE',
      reserveEval.reasonZh
    );
  }

  // 6. Build isolated candidate state
  const candidate = cloneVolume13State(originalState);
  const copperBefore = req.hostState ? req.hostState.copper : 0;
  const copperAfter = req.hostState ? copperBefore - resolvedCost.copper : 0;
  const balanceBefore = snapshotBalances(originalState, copperBefore);

  // 7. Atomically deduct V13 8 currencies in candidate
  for (const key of V13_CURRENCY_KEYS) {
    candidate.currencies[key] = originalState.currencies[key] - resolvedCost[key];
  }

  // 8. Apply growth mutation & stamp traceable formal ledger + txReplayLog
  try {
    req.applyGrowthMutation(candidate);
  } catch (err) {
    return fail(
      'TX_ERR_MUTATION_THREW',
      `Growth mutation threw: ${err instanceof Error ? err.message : String(err)}`,
      true
    );
  }

  // Verify mutation did not tamper with V13 currencies
  for (const key of V13_CURRENCY_KEYS) {
    const expected = originalState.currencies[key] - resolvedCost[key];
    if (candidate.currencies[key] !== expected) {
      return fail(
        'TX_ERR_TRANSITION_INVARIANT_VIOLATION',
        `Mutation tampered with ${key}: expected=${expected}, actual=${candidate.currencies[key]}`,
        true
      );
    }
  }

  candidate.stateRevision = originalState.stateRevision + 1;
  candidate.economicAuthorityVersion = V13_FORMAL_ECONOMIC_AUTHORITY_VERSION;

  const balanceAfter = snapshotBalances(candidate, copperAfter);
  for (const k of V13_ALL9_RESOURCE_ORDER) {
    if (balanceBefore[k] - resolvedCost[k] !== balanceAfter[k]) {
      return fail(
        'TX_ERR_TRANSITION_INVARIANT_VIOLATION',
        `9-resource conservation violation on ${k}`,
        true
      );
    }
  }

  const ledgerEntry: V13FormalPaymentLedgerEntry = Object.freeze({
    transactionId: req.transactionId,
    actionId: req.actionId,
    productionConfigId: req.productionConfigId,
    authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
    fromLevel: req.fromLevel,
    targetLevel: req.targetLevel,
    costAll9: resolvedCost,
    balanceBefore,
    balanceAfter,
    timestampMs: req.timestampMs,
    callChain: req.callChain,
    saveSlotId: req.saveSlotId ?? 'slot_0',
    stateRevision: candidate.stateRevision,
  });

  // D199-A: Tiered ledger (recent full window + permanent growth proof index + archived summary + committed txId dedup index)
  const proofKey = buildV13PermanentProofKey(req.actionId, req.productionConfigId, req.targetLevel);
  const proofEntry: V13PermanentPaymentProofEntry = Object.freeze({
    proofKey,
    transactionId: req.transactionId,
    actionId: req.actionId,
    productionConfigId: req.productionConfigId,
    fromLevel: req.fromLevel,
    targetLevel: req.targetLevel,
    costAll9: resolvedCost,
    timestampMs: req.timestampMs,
    stateRevision: candidate.stateRevision,
    authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
  });
  candidate.economicPaymentProofIndex = {
    ...(candidate.economicPaymentProofIndex ?? {}),
    [proofKey]: proofEntry,
  };

  const committedTxIds = new Set<string>(candidate.economicCommittedTxIds ?? []);
  committedTxIds.add(req.transactionId);
  candidate.economicCommittedTxIds = Array.from(committedTxIds);

  const combinedLedger = [...(candidate.economicPaymentLedger ?? []), ledgerEntry];
  if (combinedLedger.length > V13_FORMAL_PAYMENT_LEDGER_LIMIT) {
    const overflowCount = combinedLedger.length - V13_FORMAL_PAYMENT_LEDGER_LIMIT;
    const evicted = combinedLedger.slice(0, overflowCount);
    const prevSummary: V13ArchivedLedgerSummary = candidate.economicArchivedLedgerSummary ?? {
      archivedCount: 0,
      firstArchivedAtMs: null,
      lastArchivedAtMs: null,
      firstArchivedTxId: null,
      lastArchivedTxId: null,
      archivedCostTotalsAll9: createZeroAll9Snapshot(),
    };
    let archivedTotals = prevSummary.archivedCostTotalsAll9;
    for (const ev of evicted) {
      archivedTotals = addAll9Snapshots(archivedTotals, ev.costAll9);
      const evProofKey = buildV13PermanentProofKey(ev.actionId, ev.productionConfigId, ev.targetLevel);
      if (!candidate.economicPaymentProofIndex[evProofKey]) {
        candidate.economicPaymentProofIndex[evProofKey] = Object.freeze({
          proofKey: evProofKey,
          transactionId: ev.transactionId,
          actionId: ev.actionId,
          productionConfigId: ev.productionConfigId,
          fromLevel: ev.fromLevel,
          targetLevel: ev.targetLevel,
          costAll9: ev.costAll9,
          timestampMs: ev.timestampMs,
          stateRevision: ev.stateRevision,
          authorityVersion: ev.authorityVersion,
        });
      }
    }
    candidate.economicArchivedLedgerSummary = Object.freeze({
      archivedCount: prevSummary.archivedCount + evicted.length,
      firstArchivedAtMs: prevSummary.firstArchivedAtMs ?? evicted[0].timestampMs,
      lastArchivedAtMs: evicted[evicted.length - 1].timestampMs,
      firstArchivedTxId: prevSummary.firstArchivedTxId ?? evicted[0].transactionId,
      lastArchivedTxId: evicted[evicted.length - 1].transactionId,
      archivedCostTotalsAll9: archivedTotals,
    });
    candidate.economicPaymentLedger = combinedLedger.slice(overflowCount);
  } else {
    candidate.economicPaymentLedger = combinedLedger;
  }

  candidate.txReplayLog = [
    ...candidate.txReplayLog,
    {
      txId: req.transactionId,
      actionType: req.actionId,
      timestamp: req.timestampMs,
      outcome: 'COMMITTED' as const,
    },
  ].slice(-V13_TX_REPLAY_LOG_LIMIT);

  // 9. Commit via persistenceAdapter if supplied
  if (req.persistenceAdapter) {
    if (req.persistenceAdapter.readCurrentRevision) {
      const revRes = req.persistenceAdapter.readCurrentRevision();
      if (!revRes.ok || revRes.revision !== originalState.stateRevision) {
        return fail(
          'TX_ERR_STALE_SNAPSHOT_CONFLICT',
          `Persistence revision mismatch: expected ${originalState.stateRevision}, got ${String(revRes.revision)}`,
          true
        );
      }
    }
    try {
      const persistRes = req.persistenceAdapter.persist(candidate);
      if (!persistRes.ok) {
        // 10. Full rollback (hostState was NOT mutated yet)
        return fail(
          persistRes.outcomeUnknown
            ? 'TX_ERR_PERSISTENCE_OUTCOME_UNKNOWN'
            : 'TX_ERR_PERSISTENCE_FAILED',
          persistRes.error ?? 'Persistence failed; rolled back atomically',
          true
        );
      }
    } catch (err) {
      return fail(
        'TX_ERR_PERSISTENCE_FAILED',
        `Persistence threw: ${err instanceof Error ? err.message : String(err)}`,
        true
      );
    }
  }

  // Only mutate hostState AFTER persistence succeeds (guarantees zero partial deduction on failure!)
  if (req.hostState) {
    req.hostState.copper = copperAfter;
    req.hostState.volume13 = candidate;
  }

  return {
    ok: true,
    rolledBack: false,
    errorCode: null,
    errorDetail: null,
    state: candidate,
    hostCopperAfter: req.hostState ? copperAfter : null,
    costAll9: resolvedCost,
    ledgerEntry,
  };
}
