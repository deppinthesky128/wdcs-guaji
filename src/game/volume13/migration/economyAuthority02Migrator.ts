/**
 * WP-06 / D189: XIII-ECONOMY-AUTHORITY-02 Save Migration & Trusted Refund Service.
 *
 * Strict guarantees:
 * 1. Preserves all completed legal legacy growth (mastered techniques -> L5, mastered skills -> L10,
 *    ascended legacy items H1..H4, WS5/WL10 worlds, endings).
 * 2. Zero clawback on historical underpayments; zero re-charging for already-earned effects.
 * 3. Option 4A Main Resonance Slots: NEVER auto-grants 5 slots merely from owning 10 legacy items!
 *    Only grants slots backed by legally active historical `activeLegacyAscensionIds` (0 active -> 0 slots; capped at 5).
 * 4. Trusted refunds ONLY:
 *    - Verifiable duplicate charges or verifiable D125 historical overpayments -> exact atomic refund.
 *    - Legal old-version price vs new lower price -> ZERO automatic refund (explicitly rejected).
 *    - Never double-refunds already-settled D125 `economicMigrationRecord`.
 * 5. Atomic persistence + full rollback on failure + corrupt ledger rejection + idempotency on repeat calls.
 */

import type { GameState } from '../../types';
import {
  V13_CURRENCY_KEYS,
  V13_TX_REPLAY_LOG_LIMIT,
  type V13Currencies,
  type V13EconomicAuthorityMigrationRecord,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../types';
import { cloneVolume13State } from '../state/defaultState';
import {
  V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
  V13_MAIN_RESONANCE_SLOT_IDS,
  type V13MainResonanceSlotId,
} from '../economy/authority02FrozenRegistry';
import { validateV13PaymentLedgerIntegrity } from '../economy/atomicPaymentService';
import {
  V13_ECONOMIC_MIGRATION_VERSION,
  migrateV13Content10R1EconomyAtomic,
} from '../domain/worldReconstruction/economicMigrationService';

export interface V13HistoricalClaimReviewInput {
  readonly txId: string;
  readonly kind:
    | 'VERIFIABLE_DUPLICATE_CHARGE'
    | 'VERIFIABLE_ERROR_OVERCHARGE'
    | 'LEGAL_OLD_PRICE_VS_NEW_LOWER_PRICE';
  readonly verifiable: boolean;
  readonly overchargedCurrencies?: Readonly<Partial<V13Currencies>>;
  readonly overchargedCopper?: number;
}

export interface V13Authority02MigrationRequest {
  readonly txId?: string;
  readonly timestampMs?: number;
  readonly legacyMasteredTechniqueIds?: readonly string[];
  readonly legacyMasteredSkillIds?: readonly string[];
  readonly historicalClaims?: readonly V13HistoricalClaimReviewInput[];
  readonly hostState?: GameState;
  readonly persistenceAdapter?: V13PersistenceAdapter;
  readonly simulateInterruptBeforePersist?: boolean;
}

export interface V13Authority02MigrationResult {
  readonly ok: boolean;
  readonly alreadyMigrated: boolean;
  readonly rolledBack: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly state: Volume13State;
  readonly record: V13EconomicAuthorityMigrationRecord | null;
}

function isSafeNonNegInt(v: unknown): v is number {
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0;
}

export function migrateV13ToEconomyAuthority02Atomic(
  originalState: Volume13State,
  req: V13Authority02MigrationRequest = {}
): V13Authority02MigrationResult {
  if (originalState.quarantine?.quarantined) {
    return {
      ok: false,
      alreadyMigrated: false,
      rolledBack: false,
      errorCode: 'ERR_MIGRATION_QUARANTINED_STATE',
      errorDetail: 'Cannot migrate quarantined Volume13State',
      state: originalState,
      record: null,
    };
  }

  // Idempotent no-op if already migrated to AUTHORITY-02
  if (
    originalState.economicAuthorityMigrationRecord?.migrationVersion ===
      'AUTHORITY_02_MIGRATION_V1' &&
    originalState.economicAuthorityVersion === V13_FORMAL_ECONOMIC_AUTHORITY_VERSION
  ) {
    return {
      ok: true,
      alreadyMigrated: true,
      rolledBack: false,
      errorCode: null,
      errorDetail: null,
      state: originalState,
      record: originalState.economicAuthorityMigrationRecord,
    };
  }

  // Corrupt ledger detection before any mutation
  if (
    originalState.economicPaymentLedger !== undefined &&
    !Array.isArray(originalState.economicPaymentLedger)
  ) {
    return {
      ok: false,
      alreadyMigrated: false,
      rolledBack: false,
      errorCode: 'ERR_MIGRATION_CORRUPT_PAYMENT_LEDGER',
      errorDetail: 'economicPaymentLedger is corrupted (not an array)',
      state: originalState,
      record: null,
    };
  }
  if (
    originalState.reconstructedWorlds.worldPaymentLedger !== undefined &&
    !Array.isArray(originalState.reconstructedWorlds.worldPaymentLedger)
  ) {
    return {
      ok: false,
      alreadyMigrated: false,
      rolledBack: false,
      errorCode: 'ERR_MIGRATION_CORRUPT_WORLD_LEDGER',
      errorDetail: 'worldPaymentLedger is corrupted (not an array)',
      state: originalState,
      record: null,
    };
  }
  for (const entry of originalState.reconstructedWorlds.worldPaymentLedger ?? []) {
    if (!entry || typeof entry !== 'object' || typeof entry.txId !== 'string' || !entry.txId) {
      return {
        ok: false,
        alreadyMigrated: false,
        rolledBack: false,
        errorCode: 'ERR_MIGRATION_CORRUPT_WORLD_LEDGER_ENTRY',
        errorDetail: 'Corrupted worldPaymentLedger entry missing valid txId',
        state: originalState,
        record: null,
      };
    }
  }
  const formalLedgerCheck = validateV13PaymentLedgerIntegrity(originalState);
  if (!formalLedgerCheck.ok) {
    return {
      ok: false,
      alreadyMigrated: false,
      rolledBack: false,
      errorCode: formalLedgerCheck.errorCode ?? 'ERR_V13_CORRUPTED_LEDGER',
      errorDetail: formalLedgerCheck.errorDetail ?? 'Corrupted formal payment ledger',
      state: originalState,
      record: null,
    };
  }
  // D198 Section 7: Reject corrupted techniqueLevels / skillLevels (NaN, Infinity, negative, out-of-range)
  if (originalState.techniquesAndSkills?.techniqueLevels) {
    for (const [tid, lv] of Object.entries(originalState.techniquesAndSkills.techniqueLevels)) {
      if (typeof lv !== 'number' || !Number.isSafeInteger(lv) || lv < 0 || lv > 5) {
        return {
          ok: false,
          alreadyMigrated: false,
          rolledBack: false,
          errorCode: 'ERR_MIGRATION_CORRUPT_TECH_SKILL_LEVEL',
          errorDetail: `Corrupted technique level for ${tid}: ${String(lv)}`,
          state: originalState,
          record: null,
        };
      }
    }
  }
  if (originalState.techniquesAndSkills?.skillLevels) {
    for (const [sid, lv] of Object.entries(originalState.techniquesAndSkills.skillLevels)) {
      if (typeof lv !== 'number' || !Number.isSafeInteger(lv) || lv < 0 || lv > 10) {
        return {
          ok: false,
          alreadyMigrated: false,
          rolledBack: false,
          errorCode: 'ERR_MIGRATION_CORRUPT_TECH_SKILL_LEVEL',
          errorDetail: `Corrupted skill level for ${sid}: ${String(lv)}`,
          state: originalState,
          record: null,
        };
      }
    }
  }
  // D198 Section 7: New-version saves MUST NOT re-trigger legacy max-level migration even if levels were deleted
  if (originalState.economicAuthorityVersion === V13_FORMAL_ECONOMIC_AUTHORITY_VERSION) {
    return {
      ok: true,
      alreadyMigrated: true,
      rolledBack: false,
      errorCode: null,
      errorDetail: null,
      state: originalState,
      record: originalState.economicAuthorityMigrationRecord ?? null,
    };
  }

  const ts = req.timestampMs ?? Date.now();
  const txId = req.txId ?? `tx_auth02_mig_${originalState.stateRevision}_${ts}`;
  const candidate = cloneVolume13State(originalState);

  // 1. Preserve or run D125 world economic migration WITHOUT double-refunding
  const d125AlreadySettled =
    candidate.reconstructedWorlds.economicMigrationRecord?.version === V13_ECONOMIC_MIGRATION_VERSION;
  const refundedCurrencies: Partial<Record<keyof V13Currencies, number>> = {};
  let refundedCopper = 0;
  const refundTxIds = new Set<string>();

  if (!d125AlreadySettled && (candidate.reconstructedWorlds.worldPaymentLedger?.length ?? 0) > 0) {
    const d125Res = migrateV13Content10R1EconomyAtomic(candidate, {
      txId: `${txId}_d125`,
      timestamp: ts,
    });
    if (!d125Res.ok) {
      return {
        ok: false,
        alreadyMigrated: false,
        rolledBack: true,
        errorCode: d125Res.errorCode ?? 'ERR_D125_SUB_MIGRATION_FAILED',
        errorDetail: 'D125 migration failed; rolled back atomically',
        state: originalState,
        record: null,
      };
    }
    candidate.currencies = { ...d125Res.state.currencies };
    candidate.reconstructedWorlds = JSON.parse(JSON.stringify(d125Res.state.reconstructedWorlds));
    if (d125Res.record) {
      for (const [k, v] of Object.entries(d125Res.record.refundedCurrencies) as [keyof V13Currencies, number][]) {
        if (v > 0) {
          refundedCurrencies[k] = (refundedCurrencies[k] ?? 0) + v;
          refundTxIds.add(d125Res.record.migrationTxId);
        }
      }
    }
  }

  // 2. Migrate legacy mastered techniques -> L5, legacy mastered skills -> L10 (zero downgrade, zero re-charge)
  if (!candidate.techniquesAndSkills) {
    candidate.techniquesAndSkills = {
      techniqueLevels: {},
      skillLevels: {},
      worldExclusiveUnlockedIds: [],
    };
  }
  let migratedTechCount = 0;
  for (const tid of req.legacyMasteredTechniqueIds ?? []) {
    if ((candidate.techniquesAndSkills.techniqueLevels[tid] ?? 0) < 5) {
      candidate.techniquesAndSkills.techniqueLevels[tid] = 5;
      migratedTechCount++;
    }
  }
  // Also preserve any claimed world-exclusive techniques
  for (const wtid of candidate.reconstructedWorlds.claimedWorldTechniqueIds ?? []) {
    if (!candidate.techniquesAndSkills.worldExclusiveUnlockedIds) {
      candidate.techniquesAndSkills.worldExclusiveUnlockedIds = [];
    }
    if (!candidate.techniquesAndSkills.worldExclusiveUnlockedIds.includes(wtid)) {
      candidate.techniquesAndSkills.worldExclusiveUnlockedIds.push(wtid);
    }
  }
  let migratedSkillCount = 0;
  for (const sid of req.legacyMasteredSkillIds ?? []) {
    if ((candidate.techniquesAndSkills.skillLevels[sid] ?? 0) < 10) {
      candidate.techniquesAndSkills.skillLevels[sid] = 10;
      migratedSkillCount++;
    }
  }

  // 3. Option 4A Main Resonance Slots migration:
  // STRICT: NEVER auto-grant 5 slots just because player owns 10 legacy items!
  // Only unlock slots matching legally active historical `activeLegacyAscensionIds` (capped at 5).
  const activeLegacy = (candidate.ringPolicyAndLegacyAscension.activeLegacyAscensionIds ?? []).filter(
    (id) => (candidate.ringPolicyAndLegacyAscension.ascendedLegacyIds ?? []).includes(id)
  );
  const legalSlotCount = Math.min(5, activeLegacy.length);
  const existingSlots = new Set<V13MainResonanceSlotId>(
    candidate.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds ?? []
  );
  const assignments: Partial<Record<V13MainResonanceSlotId, string | null>> = {
    ...(candidate.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments ?? {}),
  };
  for (let i = 0; i < legalSlotCount; i++) {
    const slotId = V13_MAIN_RESONANCE_SLOT_IDS[i];
    existingSlots.add(slotId);
    if (!assignments[slotId]) {
      assignments[slotId] = activeLegacy[i];
    }
  }
  candidate.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds = V13_MAIN_RESONANCE_SLOT_IDS.filter(
    (s) => existingSlots.has(s)
  );
  candidate.ringPolicyAndLegacyAscension.mainResonanceSlotAssignments = assignments;

  // 4. Review explicit historical claims: ONLY refund verifiable duplicate/error overcharges;
  // REJECT price-drop refund claims (legal old price vs new lower price != refund).
  let rejectedPriceDropRefundClaims = 0;
  const seenClaimTx = new Set<string>();
  for (const claim of req.historicalClaims ?? []) {
    if (claim.kind === 'LEGAL_OLD_PRICE_VS_NEW_LOWER_PRICE') {
      rejectedPriceDropRefundClaims++;
      continue;
    }
    if (!claim.verifiable || !claim.txId || seenClaimTx.has(claim.txId)) {
      continue;
    }
    seenClaimTx.add(claim.txId);
    for (const k of V13_CURRENCY_KEYS) {
      const amt = claim.overchargedCurrencies?.[k] ?? 0;
      if (isSafeNonNegInt(amt) && amt > 0) {
        candidate.currencies[k] += amt;
        refundedCurrencies[k] = (refundedCurrencies[k] ?? 0) + amt;
        refundTxIds.add(claim.txId);
      }
    }
    const copAmt = claim.overchargedCopper ?? 0;
    if (isSafeNonNegInt(copAmt) && copAmt > 0) {
      refundedCopper += copAmt;
      refundTxIds.add(claim.txId);
    }
  }

  const hasAnyRefund =
    Object.values(refundedCurrencies).some((v) => (v ?? 0) > 0) || refundedCopper > 0;
  const record: V13EconomicAuthorityMigrationRecord = Object.freeze({
    authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
    migrationVersion: 'AUTHORITY_02_MIGRATION_V1',
    migratedAt: ts,
    migrationTxId: txId,
    migratedTechniqueCount: migratedTechCount,
    migratedSkillCount: migratedSkillCount,
    migratedMainResonanceSlotCount: candidate.ringPolicyAndLegacyAscension.unlockedMainResonanceSlotIds.length,
    d125AlreadySettledPreserved: d125AlreadySettled,
    refundedCurrencies: Object.freeze({ ...refundedCurrencies }),
    refundedCopper,
    refundTxIdsDeduplicated: Object.freeze(Array.from(refundTxIds).sort()),
    refundReason: hasAnyRefund
      ? 'VERIFIABLE_DUPLICATE_OR_D125_OVERPAYMENT_REFUNDED'
      : d125AlreadySettled
        ? 'D125_ALREADY_SETTLED_ZERO_REPEAT_REFUND'
        : 'NO_VERIFIABLE_OVERCHARGE_OR_DUPLICATE',
    rejectedPriceDropRefundClaims,
  });

  candidate.economicAuthorityVersion = V13_FORMAL_ECONOMIC_AUTHORITY_VERSION;
  candidate.economicAuthorityMigrationRecord = record;
  candidate.stateRevision = originalState.stateRevision + 1;
  candidate.txReplayLog = [
    ...candidate.txReplayLog,
    { txId, actionType: 'V13_AUTHORITY_02_MIGRATION', timestamp: ts, outcome: 'COMMITTED' as const },
  ].slice(-V13_TX_REPLAY_LOG_LIMIT);

  if (req.simulateInterruptBeforePersist) {
    return {
      ok: false,
      alreadyMigrated: false,
      rolledBack: true,
      errorCode: 'ERR_MIGRATION_INTERRUPTED_ROLLED_BACK',
      errorDetail: 'Migration interrupted before persist; rolled back cleanly',
      state: originalState,
      record: null,
    };
  }

  if (req.persistenceAdapter) {
    try {
      const pRes = req.persistenceAdapter.persist(candidate);
      if (!pRes.ok) {
        return {
          ok: false,
          alreadyMigrated: false,
          rolledBack: true,
          errorCode: 'ERR_MIGRATION_PERSIST_FAILED',
          errorDetail: pRes.error ?? 'Persistence failed; migration rolled back',
          state: originalState,
          record: null,
        };
      }
    } catch (err) {
      return {
        ok: false,
        alreadyMigrated: false,
        rolledBack: true,
        errorCode: 'ERR_MIGRATION_PERSIST_FAILED',
        errorDetail: err instanceof Error ? err.message : String(err),
        state: originalState,
        record: null,
      };
    }
  }

  if (req.hostState) {
    if (refundedCopper > 0) {
      req.hostState.copper += refundedCopper;
    }
    req.hostState.volume13 = candidate;
  }

  return {
    ok: true,
    alreadyMigrated: false,
    rolledBack: false,
    errorCode: null,
    errorDetail: null,
    state: candidate,
    record,
  };
}
