/**
 * Stage XIII-CONTENT-10-R1 (D125):
 * Atomic, Idempotent Economic Migration Service.
 *
 * Strict guarantees:
 * - Atomic: either fully persisted with economicMigrationRecord or completely rolled back on failure.
 * - Idempotent: repeated loads / repeated migration calls NEVER double-refund or mutate state.
 * - Verifiable overpayment refunds ONLY: refunds strictly calculated from verifiable historical payment records
 *   (worldPaymentLedger or pre-D122 WORLD_ACT_* / pre-D123 WORLD_WL_UPGRADE_* entries); NEVER invents refunds.
 * - Zero clawback on underpayment: worlds upgraded under older lower-currency tables are NEVER clawed back;
 *   completed WS5 / WL10 states remain intact and are marked with LEGACY_COMPAT_EXEMPTION.
 * - New saves (no pre-D125 world upgrades/actions) NEVER receive LEGACY_COMPAT_EXEMPTION.
 */
import {
  V13_TX_REPLAY_LOG_LIMIT,
  type Volume13State,
  type V13Currencies,
  type V13PersistenceAdapter,
  type V13EconomicMigrationRecord,
} from '../../types';
import { cloneVolume13State } from '../../state/defaultState';
import { getWorldEvolutionUpgradeCost, isOfficialWorldId, type V13WorldId } from './worldRegistry';

export const V13_ECONOMIC_MIGRATION_VERSION = 'D125_CONTENT_10_R1_V1' as const;

// Historical pre-D123 evolution cost table (for verifiable overpayment / underpayment comparison ONLY)
const LEGACY_PRE_D123_WL_COSTS: Readonly<Record<number, { dao_origin: number; world_heart: number; transcend_mark: number }>> =
  Object.freeze({
    2: { dao_origin: 350, world_heart: 0, transcend_mark: 0 },
    3: { dao_origin: 450, world_heart: 0, transcend_mark: 0 },
    4: { dao_origin: 600, world_heart: 1, transcend_mark: 0 },
    5: { dao_origin: 750, world_heart: 1, transcend_mark: 1 },
    6: { dao_origin: 950, world_heart: 1, transcend_mark: 1 },
    7: { dao_origin: 1200, world_heart: 2, transcend_mark: 1 },
    8: { dao_origin: 1500, world_heart: 2, transcend_mark: 2 },
    9: { dao_origin: 1900, world_heart: 3, transcend_mark: 2 },
    10: { dao_origin: 2400, world_heart: 4, transcend_mark: 3 },
  });

export interface V13EconomicMigrationLedgerEntry {
  readonly migrationVersion: typeof V13_ECONOMIC_MIGRATION_VERSION;
  readonly migrationTxId: string;
  readonly historicalTransactionId: string;
  readonly worldId: string;
  readonly recordKind: string;
  readonly targetWl: number | null;
  readonly resourceId: keyof V13Currencies;
  readonly historicalVerifiablePaid: number;
  readonly newAuthorityCost: number;
  readonly actualOverpayment: number;
  readonly actualRefund: number;
  readonly legacyExemptionApplied: boolean;
  readonly balanceBefore: number;
  readonly balanceAfter: number;
}

export interface V13EconomicMigrationResult {
  readonly ok: boolean;
  readonly alreadyMigrated: boolean;
  readonly rolledBack: boolean;
  readonly errorCode: string | null;
  readonly state: Volume13State;
  readonly record: V13EconomicMigrationRecord | null;
  readonly ledgerEntries: readonly V13EconomicMigrationLedgerEntry[];
}

export function migrateV13Content10R1EconomyAtomic(
  state: Volume13State,
  opts: {
    readonly txId?: string;
    readonly timestamp?: number;
    readonly persistenceAdapter?: V13PersistenceAdapter;
    /** Explicit test/fault hook simulating interruption mid-migration before commit */
    readonly simulateInterruptBeforePersist?: boolean;
  } = {}
): V13EconomicMigrationResult {
  const existing = state.reconstructedWorlds.economicMigrationRecord;
  if (existing && existing.version === V13_ECONOMIC_MIGRATION_VERSION) {
    return {
      ok: true,
      alreadyMigrated: true,
      rolledBack: false,
      errorCode: null,
      state,
      record: existing,
      ledgerEntries: [],
    };
  }

  const ts = opts.timestamp ?? Date.now();
  const txId = opts.txId ?? `tx_d125_econ_mig_${state.stateRevision}_${ts}`;
  const candidate = cloneVolume13State(state);

  const refunds: Partial<Record<keyof V13Currencies, number>> = {};
  const ledgerEntries: V13EconomicMigrationLedgerEntry[] = [];
  const runningBalances: Record<keyof V13Currencies, number> = { ...state.currencies };
  const addRefund = (
    k: keyof V13Currencies,
    amount: number,
    meta: { historicalTransactionId: string; worldId: string; recordKind: string; targetWl: number | null; paid: number; newCost: number; exempt: boolean }
  ) => {
    const before = runningBalances[k] ?? 0;
    const actualRefund = Math.max(0, amount);
    if (actualRefund > 0) {
      refunds[k] = (refunds[k] ?? 0) + actualRefund;
      runningBalances[k] = before + actualRefund;
    }
    ledgerEntries.push({
      migrationVersion: V13_ECONOMIC_MIGRATION_VERSION,
      migrationTxId: txId,
      historicalTransactionId: meta.historicalTransactionId,
      worldId: meta.worldId,
      recordKind: meta.recordKind,
      targetWl: meta.targetWl,
      resourceId: k,
      historicalVerifiablePaid: meta.paid,
      newAuthorityCost: meta.newCost,
      actualOverpayment: actualRefund,
      actualRefund,
      legacyExemptionApplied: meta.exempt,
      balanceBefore: before,
      balanceAfter: runningBalances[k] ?? before,
    });
  };

  const exemptionWorlds = new Set<string>();
  const verifiableLedger = candidate.reconstructedWorlds.worldPaymentLedger ?? [];
  let verifiableRecordCount = 0;

  // 1. Inspect verifiable explicit payment records first
  for (const rec of verifiableLedger) {
    if (!rec.verifiable || !isOfficialWorldId(rec.worldId)) continue;
    verifiableRecordCount++;

    if (rec.kind === 'WORLD_DEV_ACTION') {
      // D122: Dev actions now have 0 currency cost; any verifiable historical dev-action payment is an overpayment
      const paidDao = rec.paidCurrencies.dao_origin ?? 0;
      const paidPrimal = rec.paidCurrencies.primal_source ?? 0;
      if (paidDao > 0) {
        addRefund('dao_origin', paidDao, { historicalTransactionId: rec.txId, worldId: rec.worldId, recordKind: rec.kind, targetWl: null, paid: paidDao, newCost: 0, exempt: false });
      }
      if (paidPrimal > 0) {
        addRefund('primal_source', paidPrimal, { historicalTransactionId: rec.txId, worldId: rec.worldId, recordKind: rec.kind, targetWl: null, paid: paidPrimal, newCost: 0, exempt: false });
      }
    } else if (rec.kind === 'WORLD_EVOLUTION' && rec.targetWl && rec.targetWl >= 2 && rec.targetWl <= 10) {
      const targetWl = rec.targetWl as 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
      const newCost = getWorldEvolutionUpgradeCost(rec.worldId as V13WorldId, targetWl);
      const paidWh = rec.paidCurrencies.world_heart ?? 0;
      const paidTm = rec.paidCurrencies.transcend_mark ?? 0;
      const paidDao = rec.paidCurrencies.dao_origin ?? 0;

      // Underpayment check -> NEVER claw back; mark LEGACY_COMPAT_EXEMPTION
      const underpaid =
        (rec.paidCurrencies.primal_source ?? 0) < newCost.primalSource ||
        (rec.paidCurrencies.time_crystal ?? 0) < newCost.timeCrystal ||
        (rec.paidCurrencies.karma_shard ?? 0) < newCost.karmaShard ||
        (rec.paidCurrencies.void_essence ?? 0) < newCost.voidEssence ||
        (rec.paidCurrencies.true_self_mark ?? 0) < newCost.trueSelfMark ||
        paidDao < newCost.daoOrigin;
      if (underpaid) {
        exemptionWorlds.add(rec.worldId);
      }

      // Overpayment refund (e.g. old WL4..WL10 charged up to 14 world_heart / 10 transcend_mark vs new 2 / 4)
      addRefund('world_heart', Math.max(0, paidWh - newCost.worldHeart), {
        historicalTransactionId: rec.txId, worldId: rec.worldId, recordKind: rec.kind, targetWl, paid: paidWh, newCost: newCost.worldHeart, exempt: underpaid,
      });
      addRefund('transcend_mark', Math.max(0, paidTm - newCost.transcendMark), {
        historicalTransactionId: rec.txId, worldId: rec.worldId, recordKind: rec.kind, targetWl, paid: paidTm, newCost: newCost.transcendMark, exempt: underpaid,
      });
      addRefund('dao_origin', Math.max(0, paidDao - newCost.daoOrigin), {
        historicalTransactionId: rec.txId, worldId: rec.worldId, recordKind: rec.kind, targetWl, paid: paidDao, newCost: newCost.daoOrigin, exempt: underpaid,
      });
    }
  }

  // 2. If a world already has WS5 or WL >= 2 without verifiable ledger records,
  // NEVER invent refunds! Preserve WS5 / WL10 intact and mark LEGACY_COMPAT_EXEMPTION for WL >= 2.
  const paidSet = new Set<string>(candidate.reconstructedWorlds.worldStartupPaidIds ?? []);
  for (const [wid, entry] of Object.entries(candidate.reconstructedWorlds.worlds)) {
    if (!isOfficialWorldId(wid)) continue;
    if (entry.completionStage === 'WS5' || entry.worldEvolutionLevel >= 1) {
      paidSet.add(wid);
    }
    if (entry.worldEvolutionLevel >= 2) {
      const hasLedgerForWorld = verifiableLedger.some((r) => r.worldId === wid && r.kind === 'WORLD_EVOLUTION');
      if (!hasLedgerForWorld) {
        // Legacy completed evolution without ledger -> zero invented refund, keep WL intact, mark exemption
        exemptionWorlds.add(wid);
      }
    }
  }

  // 3. Apply verified overpayment refunds only (never subtract / never claw back)
  for (const [k, v] of Object.entries(refunds) as [keyof V13Currencies, number][]) {
    if (v > 0) {
      candidate.currencies[k] = (candidate.currencies[k] ?? 0) + v;
    }
  }

  const exemptionList = Array.from(exemptionWorlds).sort();
  const hasAnyRefund = Object.values(refunds).some((v) => (v ?? 0) > 0);
  const record: V13EconomicMigrationRecord = {
    version: V13_ECONOMIC_MIGRATION_VERSION,
    migratedAt: ts,
    migrationTxId: txId,
    refundedCurrencies: Object.freeze({ ...refunds }),
    legacyCompatExemptionWorlds: Object.freeze(exemptionList),
    exemptionCode: exemptionList.length > 0 ? 'LEGACY_COMPAT_EXEMPTION' : 'NONE',
    verifiablePaymentRecordCount: verifiableRecordCount,
    refundReason: hasAnyRefund
      ? 'VERIFIABLE_HISTORICAL_OVERPAYMENT_REFUNDED'
      : verifiableRecordCount === 0
        ? 'NO_VERIFIABLE_PAYMENT_RECORD_ZERO_REFUND'
        : 'NO_OVERPAYMENT_DETECTED',
  };

  candidate.reconstructedWorlds = {
    ...candidate.reconstructedWorlds,
    worldStartupPaidIds: Array.from(paidSet).sort(),
    economicMigrationRecord: record,
  };
  candidate.stateRevision = state.stateRevision + 1;
  candidate.txReplayLog = [
    ...candidate.txReplayLog,
    { txId, actionType: 'V13_D125_ECONOMIC_MIGRATION', timestamp: ts, outcome: 'COMMITTED' as const },
  ].slice(-V13_TX_REPLAY_LOG_LIMIT);

  // Simulated interruption before commit -> strict zero-mutation rollback
  if (opts.simulateInterruptBeforePersist) {
    return {
      ok: false,
      alreadyMigrated: false,
      rolledBack: true,
      errorCode: 'ERR_MIGRATION_INTERRUPTED_ROLLED_BACK',
      state,
      record: null,
      ledgerEntries: [],
    };
  }

  if (opts.persistenceAdapter) {
    try {
      const pRes = opts.persistenceAdapter.persist(candidate);
      if (!pRes.ok) {
        return {
          ok: false,
          alreadyMigrated: false,
          rolledBack: true,
          errorCode: 'ERR_MIGRATION_PERSIST_FAILED',
          state,
          record: null,
          ledgerEntries: [],
        };
      }
    } catch {
      return {
        ok: false,
        alreadyMigrated: false,
        rolledBack: true,
        errorCode: 'ERR_MIGRATION_PERSIST_THREW',
        state,
        record: null,
        ledgerEntries: [],
      };
    }
  }

  return {
    ok: true,
    alreadyMigrated: false,
    rolledBack: false,
    errorCode: null,
    state: candidate,
    record,
    ledgerEntries,
  };
}

export { LEGACY_PRE_D123_WL_COSTS };
