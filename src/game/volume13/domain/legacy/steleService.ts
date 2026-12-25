import type { GameState } from '../../../types';
import {
  type Volume13State,
  type V13FormalPaymentLedgerEntry,
  type V13PersistenceAdapter,
  type V13SteleLevel,
  type V13HistoricalEvidenceSource,
  type V13SteleEvidenceRecord,
} from '../../types';
import {
  V13_THIRTEEN_LEGACY_STELES,
  type V13SteleResonanceCategory,
} from './steleRegistry';
import type { V13All9Cost } from '../../economy/authority02FrozenRegistry';
import { executeV13Atomic9ResourcePayment } from '../../economy/atomicPaymentService';

export interface V13HistoricalEvidenceInput {
  readonly trustedCompletedVolumes?: readonly number[];
  readonly verifiableAchievementIds?: readonly string[];
  readonly fallbackTrialCompletedVolumes?: readonly number[];
}

export interface V13SteleEligibilityEvaluation {
  readonly steleId: string;
  readonly volumeNumber: number;
  readonly qualified: boolean;
  readonly source: V13HistoricalEvidenceSource | null;
  readonly isFallback: boolean;
  readonly reason: string;
}

/**
 * WP-05: Strict 3-tier historical evidence priority:
 * 1. TRUSTED_HISTORY_RECORD
 * 2. VERIFIABLE_CURRENT_ACHIEVEMENT
 * 3. FALLBACK_INVESTIGATION_TRIAL (independently tagged isFallback=true; never forges history)
 * Anti-cycle rule: ST-13 (Volume 13) L2 base qualification is satisfied by ordinary ending (eternal_guardian / transcend_all_worlds / END-01 / END-02).
 */
export function evaluateLegacySteleHistoricalQualification(
  state: Volume13State,
  steleId: string,
  input: V13HistoricalEvidenceInput
): V13SteleEligibilityEvaluation {
  const def = V13_THIRTEEN_LEGACY_STELES.find((s) => s.steleId === steleId);
  if (!def) {
    return { steleId, volumeNumber: 0, qualified: false, source: null, isFallback: false, reason: 'ERR_UNKNOWN_STELE' };
  }
  const vol = def.volumeNumber;

  // ST-13 anti-cycle check: ordinary ending unlocks ST-13
  if (vol === 13) {
    const hasOrdinaryEnding = state.endingsAndAchievements.endingHistory.some((e) =>
      e === 'eternal_guardian' || e === 'transcend_all_worlds' || e === 'END-01' || e === 'END-02'
    );
    if (hasOrdinaryEnding) {
      return {
        steleId,
        volumeNumber: 13,
        qualified: true,
        source: 'TRUSTED_HISTORY_RECORD',
        isFallback: false,
        reason: 'ST13_SATISFIED_BY_ORDINARY_ENDING',
      };
    }
    return {
      steleId,
      volumeNumber: 13,
      qualified: false,
      source: null,
      isFallback: false,
      reason: 'ERR_ST13_REQUIRES_ORDINARY_ENDING',
    };
  }

  // Priority 1: Trusted historical completion record
  if (input.trustedCompletedVolumes?.includes(vol)) {
    return {
      steleId,
      volumeNumber: vol,
      qualified: true,
      source: 'TRUSTED_HISTORY_RECORD',
      isFallback: false,
      reason: 'QUALIFIED_BY_TRUSTED_HISTORY',
    };
  }
  // Priority 2: Verifiable current historical achievement
  const expectedAch = `ACH_VOL_${String(vol).padStart(2, '0')}_CLEAR`;
  if (input.verifiableAchievementIds?.includes(expectedAch)) {
    return {
      steleId,
      volumeNumber: vol,
      qualified: true,
      source: 'VERIFIABLE_CURRENT_ACHIEVEMENT',
      isFallback: false,
      reason: 'QUALIFIED_BY_VERIFIABLE_ACHIEVEMENT',
    };
  }
  // Priority 3: Formal fallback investigation or legacy trial (old save compatibility)
  if (input.fallbackTrialCompletedVolumes?.includes(vol)) {
    return {
      steleId,
      volumeNumber: vol,
      qualified: true,
      source: 'FALLBACK_INVESTIGATION_TRIAL',
      isFallback: true,
      reason: 'QUALIFIED_BY_FORMAL_FALLBACK_TRIAL',
    };
  }
  return {
    steleId,
    volumeNumber: vol,
    qualified: false,
    source: null,
    isFallback: false,
    reason: 'ERR_HISTORICAL_EVIDENCE_MISSING_FALLBACK_AVAILABLE',
  };
}

export interface V13SteleUpgradeResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly steleId: string;
  readonly previousLevel: V13SteleLevel;
  readonly newLevel: V13SteleLevel;
  readonly evidenceRecord: V13SteleEvidenceRecord | null;
  readonly paidAll9?: V13All9Cost | null;
  readonly hostCopperAfter?: number | null;
  readonly ledgerEntry?: V13FormalPaymentLedgerEntry | null;
  readonly state: Volume13State;
}

export function upgradeLegacyStele(
  state: Volume13State,
  steleId: string,
  evidenceInput: V13HistoricalEvidenceInput,
  opts: {
    txId: string;
    timestamp?: number;
    hostState?: GameState;
    persistenceAdapter?: V13PersistenceAdapter;
    saveSlotId?: string;
  }
): V13SteleUpgradeResult {
  const currentLevel: V13SteleLevel = state.trueSelfAndSteles.steleLevels?.[steleId] ?? 0;
  const fail = (errorCode: string): V13SteleUpgradeResult => ({
    ok: false,
    errorCode,
    steleId,
    previousLevel: currentLevel,
    newLevel: currentLevel,
    evidenceRecord: null,
    paidAll9: null,
    hostCopperAfter: opts.hostState ? opts.hostState.copper : null,
    ledgerEntry: null,
    state,
  });

  if (!state.unlocked) return fail('ERR_V13_NOT_UNLOCKED');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return fail('ERR_DUPLICATE_TX_ID');
  const def = V13_THIRTEEN_LEGACY_STELES.find((s) => s.steleId === steleId);
  if (!def) return fail('ERR_UNKNOWN_STELE');
  if (currentLevel >= 4) return fail('ERR_STELE_ALREADY_MAX_L4');

  const qual = evaluateLegacySteleHistoricalQualification(state, steleId, evidenceInput);
  if (!qual.qualified || !qual.source) {
    return fail(qual.reason);
  }

  const targetLevel = (currentLevel + 1) as 1 | 2 | 3 | 4;
  const ts = opts.timestamp ?? Date.now();
  const existingEv = state.trueSelfAndSteles.steleEvidences?.[steleId];
  const evidenceRecord: V13SteleEvidenceRecord = existingEv ?? {
    steleId,
    source: qual.source,
    evidenceId: `ev_stele_${steleId}_${qual.source}_${opts.txId}`,
    verifiedAt: ts,
    isFallback: qual.isFallback,
  };
  const claimKey = `STELE_${steleId}_L${targetLevel}`;

  const payRes = executeV13Atomic9ResourcePayment(state, {
    transactionId: opts.txId,
    actionId: `STELE_UPGRADE_${steleId}_L${targetLevel}`,
    productionConfigId: `STELE:${steleId}:L${targetLevel}`,
    fromLevel: currentLevel,
    targetLevel,
    timestampMs: ts,
    callChain: 'steleService.upgradeLegacyStele',
    saveSlotId: opts.saveSlotId,
    reserveCategory: 'EQUIPMENT_OR_TX',
    hostState: opts.hostState,
    persistenceAdapter: opts.persistenceAdapter,
    applyGrowthMutation: (draft) => {
      draft.permanentClaims.steleReward = Array.from(
        new Set([...draft.permanentClaims.steleReward, claimKey])
      );
      draft.trueSelfAndSteles.unlockedResonances[steleId] = targetLevel;
      if (!draft.trueSelfAndSteles.steleLevels) {
        draft.trueSelfAndSteles.steleLevels = {};
      }
      draft.trueSelfAndSteles.steleLevels[steleId] = targetLevel;
      if (!draft.trueSelfAndSteles.steleEvidences) {
        draft.trueSelfAndSteles.steleEvidences = {};
      }
      draft.trueSelfAndSteles.steleEvidences[steleId] = evidenceRecord;
    },
  });

  if (!payRes.ok) {
    const mappedErr =
      payRes.errorCode === 'TX_ERR_INSUFFICIENT_CURRENCY'
        ? 'ERR_INSUFFICIENT_STELE_UPGRADE_CURRENCY'
        : payRes.errorCode ?? 'ERR_STELE_UPGRADE_FAILED';
    return fail(mappedErr);
  }

  return {
    ok: true,
    steleId,
    previousLevel: currentLevel,
    newLevel: targetLevel,
    evidenceRecord,
    paidAll9: payRes.costAll9,
    hostCopperAfter: payRes.hostCopperAfter,
    ledgerEntry: payRes.ledgerEntry,
    state: payRes.state,
  };
}

export interface V13SteleResonanceSummary {
  readonly stelesAtLeastL2: number;
  readonly allThirteenAtLeastL2: boolean;
  readonly categoryTotals: Readonly<Record<V13SteleResonanceCategory, number>>;
  readonly comboSetsUnlocked: readonly string[];
  readonly totalLongevityPoints: number;
  readonly fallbackEvidenceCount: number;
}

export function evaluateLegacySteleResonances(state: Volume13State): V13SteleResonanceSummary {
  const levels = state.trueSelfAndSteles.steleLevels ?? {};
  const evidences = state.trueSelfAndSteles.steleEvidences ?? {};
  const categoryTotals: Record<V13SteleResonanceCategory, number> = {
    COMBAT_TEMPERING: 0,
    DAO_COMPREHENSION: 0,
    KARMA_INHERITANCE: 0,
    LONGEVITY_FOUNDATION: 0,
  };
  let stelesAtLeastL2 = 0;
  let totalLongevityPoints = 0;
  let fallbackEvidenceCount = 0;

  for (const s of V13_THIRTEEN_LEGACY_STELES) {
    const lv = levels[s.steleId] ?? 0;
    if (lv >= 2) stelesAtLeastL2++;
    categoryTotals[s.primaryCategory] += lv;
    totalLongevityPoints += lv * s.longevityPointsPerLevel;
    if (evidences[s.steleId]?.isFallback) fallbackEvidenceCount++;
  }

  const comboSetsUnlocked: string[] = [];
  if (stelesAtLeastL2 >= 4) comboSetsUnlocked.push('SET_4_MORTAL_TO_IMMORTAL');
  if (stelesAtLeastL2 >= 9) comboSetsUnlocked.push('SET_9_NINE_ERAS_ECHO');
  if (stelesAtLeastL2 >= 13) comboSetsUnlocked.push('SET_13_ETERNAL_HALL_COMPLETE');

  return {
    stelesAtLeastL2,
    allThirteenAtLeastL2: stelesAtLeastL2 === 13,
    categoryTotals,
    comboSetsUnlocked,
    totalLongevityPoints,
    fallbackEvidenceCount,
  };
}
