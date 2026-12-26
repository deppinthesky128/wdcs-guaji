/**
 * WP-02 / D185 + R2 Hardening (D201 / D202 / D205):
 * Unified 9-Resource Atomic Payment Engine (`XIII-ECONOMY-AUTHORITY-02`).
 *
 * Enforces the mandatory atomic transaction pipeline across V13 8 currencies + Host Copper:
 *  1. Resolve formal incremental 9-resource cost strictly from `authority02FrozenRegistry.ts`
 *     (fail closed on missing/invalid; NO caller cost override — D202).
 *  2. Validate real production permission, realm stage, and canonical permanent proof non-duplication.
 *  3. Validate current growth state (no repeat upgrade, no illegal level jump, no already-max).
 *  4. Validate all 9 resource balances + genuine hostState binding (slot, revision, non-forged — D205).
 *  5. Validate D124 Origin Reconstruction Reserve (`V13_ORIGIN_RECONSTRUCTION_RESERVE`).
 *  6. Build isolated candidate state (`candidate` Volume13State + `candidateHostState`).
 *  7. Atomically deduct V13 8 currencies + candidate host copper.
 *  8. Apply growth mutation & verify non-noop mutation + 9-resource conservation (D202).
 *  9. Update bounded tiered ledger (D201: finite canonical proofs, O(1) repeatable watermark,
 *     bounded 64-entry recent ledger, archived summary; NO unbounded `economicCommittedTxIds`).
 * 10. Persist single atomic commit unit (`candidateHostState` via `persistHostState` when available,
 *     before mutating in-memory `hostState` — D205); full rollback on any error/failure/outcomeUnknown.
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
  type V13RepeatablePaymentWatermark,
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
  areV13All9CostsEqual,
  isCanonicalV13FiniteConfigId,
  isValidV13All9Cost,
  resolveV13FormalBatchCost,
  resolveV13FormalCostByConfigId,
  type V13All9Cost,
} from './authority02FrozenRegistry';

/** D201 / D222: Formal bounded recent detailed ledger window (32 entries). */
export const V13_FORMAL_PAYMENT_LEDGER_LIMIT = 32 as const;

/** D201: Bounded recent repeatable txId window inside O(1) watermark. */
export const V13_REPEATABLE_RECENT_TX_WINDOW = 64 as const;

/**
 * D201: Canonical finite permanent proof key is STRICTLY the whitelisted `productionConfigId`
 * (never an arbitrary caller `actionId` that could cause unbounded key growth).
 */
export function buildV13PermanentProofKey(
  _actionId: string,
  productionConfigId: string,
  _targetLevel?: number | string
): string {
  return productionConfigId;
}

function costToVec9(
  cost: V13All9Cost
): readonly [number, number, number, number, number, number, number, number, number] {
  return Object.freeze([
    cost.dao_origin,
    cost.primal_source,
    cost.time_crystal,
    cost.karma_shard,
    cost.void_essence,
    cost.true_self_mark,
    cost.world_heart,
    cost.transcend_mark,
    cost.copper,
  ]);
}

function vec9ToCost(
  vec: readonly [number, number, number, number, number, number, number, number, number]
): V13All9Cost {
  return Object.freeze({
    dao_origin: vec[0],
    primal_source: vec[1],
    time_crystal: vec[2],
    karma_shard: vec[3],
    void_essence: vec[4],
    true_self_mark: vec[5],
    world_heart: vec[6],
    transcend_mark: vec[7],
    copper: vec[8],
  });
}

function isValidCostVec9(
  v: unknown
): v is readonly [number, number, number, number, number, number, number, number, number] {
  return (
    Array.isArray(v) &&
    v.length === 9 &&
    v.every((n) => typeof n === 'number' && Number.isSafeInteger(n) && n >= 0)
  );
}

function isCanonicalAuthority02Proof(p: V13PermanentPaymentProofEntry): boolean {
  const versionOk =
    (p.authorityVersion === undefined || p.authorityVersion === V13_FORMAL_ECONOMIC_AUTHORITY_VERSION) &&
    (p.av === undefined || p.av === 'A02');
  const kindOk = p.proofKind === undefined || p.proofKind === 'canonical';
  return versionOk && kindOk;
}

function buildCompactPermanentProofEntry(params: {
  readonly configId: string;
  readonly transactionId: string;
  readonly costAll9: V13All9Cost;
  readonly timestampMs?: number;
  readonly stateRevision?: number;
  readonly authorityVersion?: string;
  readonly proofKind?: V13PermanentPaymentProofEntry['proofKind'];
}): V13PermanentPaymentProofEntry {
  const isCurrentVersion =
    params.authorityVersion === undefined ||
    params.authorityVersion === V13_FORMAL_ECONOMIC_AUTHORITY_VERSION;
  const canonical = isCanonicalV13FiniteConfigId(params.configId)
    ? resolveV13FormalCostByConfigId(params.configId)
    : null;
  const matchesCanonical =
    isCurrentVersion &&
    (params.proofKind === undefined || params.proofKind === 'canonical') &&
    canonical !== null &&
    areV13All9CostsEqual(canonical, params.costAll9);
  if (matchesCanonical) {
    return Object.freeze({
      transactionId: params.transactionId,
      av: 'A02',
    });
  }
  const inferredKind: V13PermanentPaymentProofEntry['proofKind'] =
    params.proofKind ??
    (!isCurrentVersion
      ? 'historical_price'
      : params.configId.startsWith('DAO:DAO-02:D')
        ? 'dao02_substitution'
        : 'non_standard');
  return Object.freeze({
    transactionId: params.transactionId,
    ...(isCurrentVersion ? { av: 'A02' } : { authorityVersion: params.authorityVersion }),
    proofKind: inferredKind,
    costVec9: costToVec9(params.costAll9),
    ...(params.timestampMs !== undefined ? { timestampMs: params.timestampMs } : {}),
    ...(params.stateRevision !== undefined ? { stateRevision: params.stateRevision } : {}),
  });
}

export function extractProofCostAll9(p: V13PermanentPaymentProofEntry, proofKey?: string): V13All9Cost | null {
  if (p.costVec9 && isValidCostVec9(p.costVec9)) return vec9ToCost(p.costVec9);
  if (p.costAll9 && isValidV13All9Cost(p.costAll9)) return p.costAll9;
  // D222: Only canonical Authority-02 proofs may reconstruct cost from the immutable registry.
  // Historical / non-standard / substituted / overcharged / free-entitlement proofs without explicit cost fail closed.
  if (!isCanonicalAuthority02Proof(p)) return null;
  const cfgId = p.productionConfigId ?? proofKey;
  if (cfgId && isCanonicalV13FiniteConfigId(cfgId)) {
    const resolved = resolveV13FormalCostByConfigId(cfgId);
    if (resolved) return resolved;
  }
  return null;
}

/**
 * D217 / D222: Idempotently compacts permanent payment proofs:
 * - Standard canonical Authority-02 payments may omit redundant costVec9 while tagging `av: 'A02'`.
 * - Non-standard valid payments (historical prices, DAO-02 substitution, trusted overcharge,
 *   free entitlement, non-canonical deltas) ALWAYS preserve their actual `costVec9` & metadata.
 */
export function compactV13PermanentProofIndex(
  index: Record<string, V13PermanentPaymentProofEntry> | undefined
): Record<string, V13PermanentPaymentProofEntry> | undefined {
  if (!index || typeof index !== 'object') return index;
  const out: Record<string, V13PermanentPaymentProofEntry> = {};
  for (const [k, p] of Object.entries(index)) {
    if (!p || typeof p !== 'object') {
      out[k] = p;
      continue;
    }
    const cost = extractProofCostAll9(p, k);
    if (!cost) {
      // Preserve uncompacted so validator fails closed instead of silently fabricating current prices
      out[k] = p;
      continue;
    }
    out[k] = buildCompactPermanentProofEntry({
      configId: p.productionConfigId ?? k,
      transactionId: p.transactionId,
      costAll9: cost,
      timestampMs: p.timestampMs,
      stateRevision: p.stateRevision,
      authorityVersion: p.authorityVersion,
      proofKind: p.proofKind,
    });
  }
  return out;
}

/**
 * D201: Shared bounded ledger + canonical permanent proof + archived summary writer
 * for domain services that invoke lower-level atomic transactions.
 */
export function appendV13BoundedLedgerAndProof(
  draft: Volume13State,
  entry: V13FormalPaymentLedgerEntry
): void {
  if (isCanonicalV13FiniteConfigId(entry.productionConfigId)) {
    draft.economicPaymentProofIndex = {
      ...(draft.economicPaymentProofIndex ?? {}),
      [entry.productionConfigId]: buildCompactPermanentProofEntry({
        configId: entry.productionConfigId,
        transactionId: entry.transactionId,
        costAll9: entry.costAll9,
        timestampMs: entry.timestampMs,
        stateRevision: entry.stateRevision,
        authorityVersion: entry.authorityVersion,
      }),
    };
  }
  const combined = [...(draft.economicPaymentLedger ?? []), entry];
  if (combined.length > V13_FORMAL_PAYMENT_LEDGER_LIMIT) {
    const overflowCount = combined.length - V13_FORMAL_PAYMENT_LEDGER_LIMIT;
    const evicted = combined.slice(0, overflowCount);
    const prevSummary: V13ArchivedLedgerSummary = draft.economicArchivedLedgerSummary ?? {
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
    }
    draft.economicArchivedLedgerSummary = Object.freeze({
      archivedCount: prevSummary.archivedCount + evicted.length,
      firstArchivedAtMs: prevSummary.firstArchivedAtMs ?? evicted[0].timestampMs,
      lastArchivedAtMs: evicted[evicted.length - 1].timestampMs,
      firstArchivedTxId: prevSummary.firstArchivedTxId ?? evicted[0].transactionId,
      lastArchivedTxId: evicted[evicted.length - 1].transactionId,
      archivedCostTotalsAll9: archivedTotals,
    });
    draft.economicPaymentLedger = combined.slice(overflowCount);
  } else {
    draft.economicPaymentLedger = combined;
  }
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

function isSafeNonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

/**
 * D197 / D205: Validate that hostState is a genuine, non-forged GameState object with safe copper balance.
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
 * D199-A / D201: Validate tiered formal payment ledger integrity (fail closed on corrupted ledger).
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
    if (
      !state.economicPaymentProofIndex ||
      typeof state.economicPaymentProofIndex !== 'object' ||
      Array.isArray(state.economicPaymentProofIndex)
    ) {
      return { ok: false, errorCode: 'ERR_V13_CORRUPTED_LEDGER', errorDetail: 'economicPaymentProofIndex must be a record object' };
    }
    for (const [k, p] of Object.entries(state.economicPaymentProofIndex)) {
      const proofCost = p && typeof p === 'object' ? extractProofCostAll9(p, k) : null;
      if (
        !p ||
        typeof p !== 'object' ||
        (p.proofKey !== undefined && p.proofKey !== k) ||
        typeof p.transactionId !== 'string' ||
        !p.transactionId ||
        !proofCost
      ) {
        return { ok: false, errorCode: 'ERR_V13_CORRUPTED_LEDGER', errorDetail: `Corrupted permanent proof entry: ${k}` };
      }
    }
  }
  if (state.economicCommittedTxIds !== undefined) {
    if (
      !Array.isArray(state.economicCommittedTxIds) ||
      state.economicCommittedTxIds.some((id) => typeof id !== 'string' || !id)
    ) {
      return {
        ok: false,
        errorCode: 'ERR_V13_CORRUPTED_LEDGER',
        errorDetail: 'economicCommittedTxIds must be an array of non-empty strings',
      };
    }
  }
  if (state.economicRepeatableWatermark !== undefined) {
    const w = state.economicRepeatableWatermark;
    if (
      !w ||
      typeof w !== 'object' ||
      !isSafeNonNegInt(w.lastSequenceId) ||
      !isSafeNonNegInt(w.totalCommittedCount) ||
      (w.recentTransactionIds !== undefined &&
        (!Array.isArray(w.recentTransactionIds) ||
          w.recentTransactionIds.some((id) => typeof id !== 'string' || !id)))
    ) {
      return {
        ok: false,
        errorCode: 'ERR_V13_CORRUPTED_LEDGER',
        errorDetail: 'economicRepeatableWatermark is corrupted',
      };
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
 * D199-A / D201: Find trusted original payment evidence by transactionId across recent ledger,
 * permanent proof index, and trusted refund receipts.
 */
export function findV13TrustedPaymentEvidence(
  state: Volume13State,
  transactionId: string
): {
  found: boolean;
  source: 'RECENT_LEDGER' | 'PERMANENT_PROOF_INDEX' | 'TRUSTED_REFUND_RECEIPT' | null;
  costAll9: V13All9Cost | null;
  productionConfigId: string | null;
  alreadyRefunded: boolean;
} {
  const existingReceipt = state.economicTrustedRefundReceipts?.[transactionId];
  const alreadyRefunded = Boolean(existingReceipt);
  const recent = (state.economicPaymentLedger ?? []).find((e) => e.transactionId === transactionId);
  if (recent) {
    return {
      found: true,
      source: 'RECENT_LEDGER',
      costAll9: recent.costAll9,
      productionConfigId: recent.productionConfigId,
      alreadyRefunded,
    };
  }
  for (const [key, proof] of Object.entries(state.economicPaymentProofIndex ?? {})) {
    if (proof.transactionId === transactionId) {
      const costAll9 = extractProofCostAll9(proof, key);
      if (costAll9) {
        return {
          found: true,
          source: 'PERMANENT_PROOF_INDEX',
          costAll9,
          productionConfigId: proof.productionConfigId ?? key,
          alreadyRefunded,
        };
      }
    }
  }
  if (existingReceipt && existingReceipt.originalCostAll9 && isValidV13All9Cost(existingReceipt.originalCostAll9)) {
    return {
      found: true,
      source: 'TRUSTED_REFUND_RECEIPT',
      costAll9: existingReceipt.originalCostAll9,
      productionConfigId: existingReceipt.productionConfigId ?? null,
      alreadyRefunded: true,
    };
  }
  return { found: false, source: null, costAll9: null, productionConfigId: null, alreadyRefunded };
}

/**
 * D199-A / D201: Record a trusted refund receipt idempotently (preserves original cost & configId
 * permanently without relying on recent ledger retention; prevents double refund).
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
    [receipt.originalTransactionId]: Object.freeze({
      ...receipt,
      productionConfigId: receipt.productionConfigId ?? ev.productionConfigId ?? undefined,
      originalCostAll9: receipt.originalCostAll9 ?? ev.costAll9,
    }),
  };
  return { ok: true, state: next };
}

function buildDomainMutationFingerprint(state: Volume13State): string {
  const {
    currencies: _c,
    economicPaymentLedger: _l,
    economicPaymentProofIndex: _p,
    economicArchivedLedgerSummary: _a,
    economicRepeatableWatermark: _w,
    economicCommittedTxIds: _t,
    economicTrustedRefundReceipts: _r,
    txReplayLog: _x,
    stateRevision: _rev,
    economicAuthorityVersion: _av,
    ...domainFields
  } = state;
  return JSON.stringify(domainFields);
}

export interface V13Atomic9ResourcePaymentRequest {
  readonly transactionId: string;
  readonly actionId: string;
  readonly productionConfigId: string;
  /**
   * D202: Optional consecutive ascending batch of canonical productionConfigIds
   * resolved independently from `authority02FrozenRegistry.ts` (NO caller cost override).
   */
  readonly batchConfigIds?: readonly string[];
  /**
   * D202: Optional strict equality assertion only — NEVER overrides the authoritative frozen cost.
   */
  readonly expectedCostAssertionAll9?: V13All9Cost;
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
  /** D205: Optional optimistic concurrency check against host save revision */
  readonly expectedHostRevision?: number;
  /** D201: Marks legitimate repeatable transactions tracked via O(1) monotonic watermark */
  readonly isRepeatableTransaction?: boolean;
  /** D201: Strictly increasing positive integer sequence for repeatable transactions */
  readonly repeatableSequence?: number;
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
  readonly hostStateAfter: GameState | null;
  readonly hostCopperAfter: number | null;
  readonly costAll9: V13All9Cost | null;
  readonly ledgerEntry: V13FormalPaymentLedgerEntry | null;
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
    hostStateAfter: req.hostState ?? null,
    hostCopperAfter: hostCopperBefore,
    costAll9: null,
    ledgerEntry: null,
  });

  // D202: Hard fail-closed if any caller attempts to smuggle legacy `validatedBatchCostAll9`
  if (
    'validatedBatchCostAll9' in (req as unknown as Record<string, unknown>) &&
    (req as unknown as Record<string, unknown>).validatedBatchCostAll9 !== undefined
  ) {
    return fail(
      'ERR_V13_COST_OVERRIDE_FORBIDDEN',
      'Caller cost override (validatedBatchCostAll9) is strictly prohibited under D202'
    );
  }

  // 0. Basic guards: unlocked, quarantine, ledger integrity, txId, concurrency revision
  if (!originalState.unlocked) {
    return fail('ERR_V13_NOT_UNLOCKED', 'Volume 13 is not unlocked');
  }
  if (originalState.quarantine?.quarantined) {
    return fail('TX_ERR_QUARANTINED_STATE', 'Volume 13 state is quarantined read-only');
  }
  const ledgerCheck = validateV13PaymentLedgerIntegrity(originalState);
  if (!ledgerCheck.ok) {
    return fail(
      ledgerCheck.errorCode ?? 'ERR_V13_CORRUPTED_LEDGER',
      ledgerCheck.errorDetail ?? 'Corrupted payment ledger'
    );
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

  // D201: Duplicate transactionId & O(1) repeatable watermark checks
  if (originalState.txReplayLog.some((e) => e.txId === req.transactionId)) {
    return fail('TX_ERR_DUPLICATE_TX_ID', `Duplicate transactionId rejected: ${req.transactionId}`);
  }
  if (
    (originalState.economicPaymentLedger ?? []).some((e) => e.transactionId === req.transactionId) ||
    (originalState.economicCommittedTxIds ?? []).includes(req.transactionId) ||
    (originalState.economicRepeatableWatermark?.recentTransactionIds ?? []).includes(req.transactionId) ||
    Object.values(originalState.economicPaymentProofIndex ?? {}).some((p) => p.transactionId === req.transactionId)
  ) {
    return fail('TX_ERR_DUPLICATE_TX_ID', `Duplicate formal ledger transactionId: ${req.transactionId}`);
  }
  if (req.isRepeatableTransaction) {
    const seq = req.repeatableSequence;
    if (typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq <= 0) {
      return fail(
        'ERR_V13_INVALID_REPEATABLE_SEQUENCE',
        'Repeatable transactions require a positive safe integer repeatableSequence'
      );
    }
    const lastSeq = originalState.economicRepeatableWatermark?.lastSequenceId ?? 0;
    if (seq <= lastSeq) {
      return fail(
        'TX_ERR_DUPLICATE_TX_ID',
        `Repeatable sequence ${seq} <= committed watermark ${lastSeq} (replay rejected in O(1))`
      );
    }
  }

  // 1. D202: Resolve formal incremental 9-resource cost STRICTLY from authority02FrozenRegistry
  let resolvedCost: V13All9Cost | null = null;
  let resolvedBatchSteps: readonly { configId: string; cost: V13All9Cost }[] = [];
  if (req.batchConfigIds !== undefined) {
    const batchRes = resolveV13FormalBatchCost(req.batchConfigIds);
    if (!batchRes.ok) {
      return fail(batchRes.errorCode, batchRes.errorDetail);
    }
    const lastBatchId = req.batchConfigIds[req.batchConfigIds.length - 1];
    if (lastBatchId !== req.productionConfigId) {
      return fail(
        'ERR_V13_BATCH_TARGET_MISMATCH',
        `Batch final configId "${lastBatchId}" does not match productionConfigId "${req.productionConfigId}"`
      );
    }
    resolvedCost = batchRes.totalCost;
    resolvedBatchSteps = req.batchConfigIds.map((configId, i) => ({
      configId,
      cost: batchRes.perStepCosts[i],
    }));
  } else {
    resolvedCost = resolveV13FormalCostByConfigId(req.productionConfigId);
  }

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

  // D202: Optional strict cost equality assertion (NEVER overrides formal cost)
  if (req.expectedCostAssertionAll9 !== undefined) {
    if (
      !isValidV13All9Cost(req.expectedCostAssertionAll9) ||
      !areV13All9CostsEqual(resolvedCost, req.expectedCostAssertionAll9)
    ) {
      return fail(
        'ERR_V13_COST_ASSERTION_MISMATCH',
        `Caller expectedCostAssertionAll9 does not match formal AUTHORITY-02 cost for "${req.productionConfigId}"`
      );
    }
  }

  // D201/D202: Finite canonical permanent proof duplicate rejection
  if (!req.isRepeatableTransaction) {
    const idsToCheck =
      resolvedBatchSteps.length > 0
        ? resolvedBatchSteps.map((s) => s.configId)
        : isCanonicalV13FiniteConfigId(req.productionConfigId)
        ? [req.productionConfigId]
        : [];
    for (const cid of idsToCheck) {
      const existingProof = originalState.economicPaymentProofIndex?.[cid];
      if (existingProof && !originalState.economicTrustedRefundReceipts?.[existingProof.transactionId]) {
        return fail(
          'ERR_V13_ALREADY_PURCHASED_PERMANENT_PROOF',
          `Canonical growth item "${cid}" already has a committed permanent proof (${existingProof.transactionId})`
        );
      }
    }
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

  // 4b. D197 / D205: Strict real hostState validation + slot/revision ownership binding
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
      return fail('TX_ERR_INVALID_HOST_STATE', 'Invalid or forged hostState supplied');
    }
  }

  if (req.hostState) {
    const hsRec = req.hostState as unknown as Record<string, unknown>;
    if (
      req.hostState.volume13 &&
      req.hostState.volume13.stateRevision !== originalState.stateRevision
    ) {
      return fail(
        'TX_ERR_STALE_HOST_V13_MISMATCH',
        `hostState.volume13 revision (${req.hostState.volume13.stateRevision}) does not match originalState (${originalState.stateRevision})`
      );
    }
    if (
      req.saveSlotId &&
      typeof hsRec.saveSlotId === 'string' &&
      hsRec.saveSlotId &&
      hsRec.saveSlotId !== req.saveSlotId
    ) {
      return fail(
        'TX_ERR_FOREIGN_HOST_SLOT_MISMATCH',
        `hostState slot "${hsRec.saveSlotId}" does not match target slot "${req.saveSlotId}"`
      );
    }
    if (
      req.expectedHostRevision !== undefined &&
      typeof hsRec.saveRevision === 'number' &&
      hsRec.saveRevision !== req.expectedHostRevision
    ) {
      return fail(
        'TX_ERR_STALE_HOST_REVISION_CONFLICT',
        `hostState saveRevision (${hsRec.saveRevision}) does not match expectedHostRevision (${req.expectedHostRevision})`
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

  // 8. Apply growth mutation & verify non-noop mutation (D202) + zero currency tampering
  const preMutationFingerprint = buildDomainMutationFingerprint(candidate);
  try {
    req.applyGrowthMutation(candidate);
  } catch (err) {
    return fail(
      'TX_ERR_MUTATION_THREW',
      `Growth mutation threw: ${err instanceof Error ? err.message : String(err)}`,
      true
    );
  }

  const postMutationFingerprint = buildDomainMutationFingerprint(candidate);
  if (!req.isRepeatableTransaction && postMutationFingerprint === preMutationFingerprint) {
    return fail(
      'ERR_V13_NOOP_GROWTH_MUTATION',
      `Growth mutation produced no domain state change for "${req.productionConfigId}" (rolled back)`,
      true
    );
  }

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

  // 9a. D201: Bounded tiered ledger update (NO unbounded `economicCommittedTxIds`)
  if (req.isRepeatableTransaction) {
    const prevW = candidate.economicRepeatableWatermark;
    const nextRecent = [
      ...(prevW?.recentTransactionIds ?? []),
      req.transactionId,
    ].slice(-V13_REPEATABLE_RECENT_TX_WINDOW);
    const nextWatermark: V13RepeatablePaymentWatermark = Object.freeze({
      lastSequenceId: req.repeatableSequence!,
      totalCommittedCount: (prevW?.totalCommittedCount ?? 0) + 1,
      lastTransactionId: req.transactionId,
      lastTimestampMs: req.timestampMs,
      recentTransactionIds: nextRecent,
    });
    candidate.economicRepeatableWatermark = nextWatermark;
  } else {
    const nextProofIndex: Record<string, V13PermanentPaymentProofEntry> = {
      ...(candidate.economicPaymentProofIndex ?? {}),
    };
    if (resolvedBatchSteps.length > 0) {
      for (const step of resolvedBatchSteps) {
        if (isCanonicalV13FiniteConfigId(step.configId)) {
          nextProofIndex[step.configId] = buildCompactPermanentProofEntry({
            configId: step.configId,
            transactionId: req.transactionId,
            costAll9: step.cost,
            timestampMs: req.timestampMs,
            stateRevision: candidate.stateRevision,
            authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
          });
        }
      }
    } else if (isCanonicalV13FiniteConfigId(req.productionConfigId)) {
      nextProofIndex[req.productionConfigId] = buildCompactPermanentProofEntry({
        configId: req.productionConfigId,
        transactionId: req.transactionId,
        costAll9: resolvedCost,
        timestampMs: req.timestampMs,
        stateRevision: candidate.stateRevision,
        authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
      });
    }
    candidate.economicPaymentProofIndex = nextProofIndex;
  }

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
      if (isCanonicalV13FiniteConfigId(ev.productionConfigId)) {
        const proofs = candidate.economicPaymentProofIndex ?? {};
        if (!proofs[ev.productionConfigId]) {
          candidate.economicPaymentProofIndex = {
            ...proofs,
            [ev.productionConfigId]: buildCompactPermanentProofEntry({
              configId: ev.productionConfigId,
              transactionId: ev.transactionId,
              costAll9: ev.costAll9,
              timestampMs: ev.timestampMs,
              stateRevision: ev.stateRevision,
              authorityVersion: ev.authorityVersion,
            }),
          };
        }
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

  // 9b. D205: Build isolated candidateHostState containing BOTH deducted copper AND updated volume13
  const candidateHostState: GameState | null = req.hostState
    ? ({
        ...req.hostState,
        copper: copperAfter,
        volume13: candidate,
      } as GameState)
    : null;

  // 10. D205: Commit single atomic unit BEFORE mutating in-memory hostState
  if (req.persistenceAdapter) {
    if (req.persistenceAdapter.readCurrentHostSnapshot) {
      const snap = req.persistenceAdapter.readCurrentHostSnapshot();
      if (!snap.ok) {
        return fail(
          'TX_ERR_STALE_HOST_SNAPSHOT',
          snap.error ?? 'Failed to read current persisted host snapshot',
          true
        );
      }
      if (snap.v13Revision !== undefined && snap.v13Revision !== originalState.stateRevision) {
        return fail(
          'TX_ERR_STALE_SNAPSHOT_CONFLICT',
          `Persisted V13 revision mismatch: expected ${originalState.stateRevision}, got ${snap.v13Revision}`,
          true
        );
      }
      if (req.saveSlotId && snap.slotId !== undefined && snap.slotId !== req.saveSlotId) {
        return fail(
          'TX_ERR_FOREIGN_HOST_SLOT_MISMATCH',
          `Persisted slot "${snap.slotId}" does not match target slot "${req.saveSlotId}"`,
          true
        );
      }
      if (
        req.expectedHostRevision !== undefined &&
        snap.hostRevision !== undefined &&
        snap.hostRevision !== req.expectedHostRevision
      ) {
        return fail(
          'TX_ERR_STALE_HOST_REVISION_CONFLICT',
          `Persisted host revision mismatch: expected ${req.expectedHostRevision}, got ${snap.hostRevision}`,
          true
        );
      }
      if (req.hostState && snap.copper !== undefined && snap.copper !== copperBefore) {
        return fail(
          'TX_ERR_STALE_HOST_COPPER_CONFLICT',
          `Persisted host copper (${snap.copper}) diverged from in-memory hostState (${copperBefore})`,
          true
        );
      }
    } else if (req.persistenceAdapter.readCurrentRevision) {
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
      const persistRes =
        candidateHostState && req.persistenceAdapter.persistHostState
          ? req.persistenceAdapter.persistHostState(candidateHostState)
          : req.persistenceAdapter.persist(candidate);
      if (!persistRes.ok) {
        // Full rollback: neither hostState.copper nor hostState.volume13 was mutated!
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

  // Only publish to in-memory hostState AFTER unified atomic persistence succeeds!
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
    hostStateAfter: candidateHostState,
    hostCopperAfter: req.hostState ? copperAfter : null,
    costAll9: resolvedCost,
    ledgerEntry,
  };
}
