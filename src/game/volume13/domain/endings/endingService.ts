import {
  V13_TX_REPLAY_LOG_LIMIT,
  type Volume13State,
  type V13RealmStage,
  type V13PermissionLevel,
} from '../../types';
import { evaluateLegacySteleResonances } from '../legacy/steleService';
import {
  V13_THREE_OFFICIAL_ENDINGS,
  canonicalizeEndingId,
  getEndingRank,
  type V13CanonicalEndingId,
} from './endingRegistry';

const STAGE_ORDER: readonly V13RealmStage[] = [
  'T00', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12',
];
const PERM_ORDER: readonly V13PermissionLevel[] = [
  'Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10', 'Q11', 'Q12',
];
const SEVEN_PROOFS = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07'] as const;
const EIGHT_HIDDEN_MAPS = [
  'XIII-H01', 'XIII-H02', 'XIII-H03', 'XIII-H04',
  'XIII-H05', 'XIII-H06', 'XIII-H07', 'XIII-H08',
] as const;
const SIX_TRIALS = ['TS-01', 'TS-02', 'TS-03', 'TS-04', 'TS-05', 'TS-06'] as const;
const NINE_DAOS = ['DAO-01', 'DAO-02', 'DAO-03', 'DAO-04', 'DAO-05', 'DAO-06', 'DAO-07', 'DAO-08', 'DAO-09'] as const;

export interface V13EndingConditionCheck {
  readonly code: string;
  readonly satisfied: boolean;
  readonly reason: string;
}

export interface V13EndingEvaluationResult {
  readonly endingId: V13CanonicalEndingId;
  readonly eligible: boolean;
  readonly checks: readonly V13EndingConditionCheck[];
  readonly blockedReasons: readonly string[];
}

export function evaluateEndingEligibility(
  state: Volume13State,
  endingId: V13CanonicalEndingId,
  opts: { playerConfirmedSelection?: boolean } = {}
): V13EndingEvaluationResult {
  const checks: V13EndingConditionCheck[] = [];
  const stageIdx = STAGE_ORDER.indexOf(state.realmStage);
  const permIdx = PERM_ORDER.indexOf(state.authorityTier);

  if (endingId === 'eternal_guardian') {
    checks.push({
      code: 'G_T11',
      satisfied: stageIdx >= STAGE_ORDER.indexOf('T11'),
      reason: 'Requires realmStage >= T11',
    });
    checks.push({
      code: 'G_Q10',
      satisfied: permIdx >= PERM_ORDER.indexOf('Q10'),
      reason: 'Requires authorityTier >= Q10',
    });
    const proofsPre = SEVEN_PROOFS.every((p) => {
      const ps = state.authoritiesAndProofs.proofStates[p];
      return ps === 'S1' || ps === 'S2' || ps === 'S3';
    });
    checks.push({
      code: 'G_SEVEN_PROOFS_PREREQ',
      satisfied: proofsPre,
      reason: 'Requires 7 proofs prerequisites (S1+)',
    });
    const xiii30Done =
      state.worldExploration.clearedOfficialMaps.includes('XIII-30') ||
      Boolean(state.completionRecords?.['EV_XIII_30_INVESTIGATION']);
    checks.push({
      code: 'G_XIII_30_INVESTIGATION',
      satisfied: xiii30Done,
      reason: 'Requires XIII-30 formal investigation completed',
    });
    checks.push({
      code: 'G_PLAYER_CHOICE',
      satisfied: opts.playerConfirmedSelection === true,
      reason: 'Requires explicit player choice to defer transcendence',
    });
  } else if (endingId === 'transcend_all_worlds') {
    checks.push({ code: 'T_T12', satisfied: state.realmStage === 'T12', reason: 'Requires realmStage === T12' });
    checks.push({ code: 'T_Q12', satisfied: state.authorityTier === 'Q12', reason: 'Requires authorityTier === Q12' });
    checks.push({ code: 'T_DAO_FRUIT_300', satisfied: state.daoFruit >= 300, reason: 'Requires daoFruit >= 300' });
    const allS3 = SEVEN_PROOFS.every((p) => state.authoritiesAndProofs.proofStates[p] === 'S3');
    checks.push({ code: 'T_SEVEN_PROOFS_S3', satisfied: allS3, reason: 'Requires all 7 proofs at S3' });
    const fb01Cleared = state.permanentClaims.bossFirstClear.includes('boss_v13_copper_coffin_master') || state.permanentClaims.bossFirstClear.includes('FB01');
    checks.push({ code: 'T_FB01_FIRST_CLEAR', satisfied: fb01Cleared, reason: 'Requires FB01 real first clear' });
    const d14Present = Boolean(state.completionRecords?.['EV_FB01_FIRST_CLEAR']);
    checks.push({ code: 'T_D14_RECORD', satisfied: d14Present, reason: 'Requires D14 authoritative completion record for FB01' });
    checks.push({ code: 'T_PLAYER_CHOICE', satisfied: opts.playerConfirmedSelection === true, reason: 'Requires explicit player selection (never auto-selected)' });
  } else {
    // WP-20: Exact 10 conditions E01..E10 for eternal_longevity (NEVER requires D10/72-equip/WL10/A5/18-trials)
    const hasTrueEnding = state.endingsAndAchievements.endingHistory.some(
      (e) => canonicalizeEndingId(e) === 'transcend_all_worlds'
    );
    checks.push({ code: 'E01', satisfied: hasTrueEnding, reason: 'E01: Must complete transcend_all_worlds true ending' });

    const all8Hidden = EIGHT_HIDDEN_MAPS.every((m) => state.worldExploration.clearedHiddenMaps.includes(m));
    checks.push({ code: 'E02', satisfied: all8Hidden, reason: 'E02: Must complete all 8 hidden maps core quests (XIII-H01..H08)' });

    const threeEmperors =
      Boolean(state.completionRecords?.['EV_THREE_EMPERORS_LEGACY']) ||
      state.permanentClaims.questOneTime.includes('EV_THREE_EMPERORS_LEGACY');
    checks.push({ code: 'E03', satisfied: threeEmperors, reason: 'E03: Must complete Three Emperors Dao-Intent legacy' });

    const sevenCausal =
      Object.values(state.causalTree.branchStages ?? {}).filter((st) => typeof st === 'number' && st >= 3).length >= 7;
    checks.push({ code: 'E04', satisfied: sevenCausal, reason: 'E04: Must complete all 7 causal branches' });

    const sixTrialsBase = SIX_TRIALS.every((t) => state.trueSelfAndSteles.clearedTrialIds.includes(t));
    checks.push({ code: 'E05', satisfied: sixTrialsBase, reason: 'E05: Must complete all 6 base True Self trials (问道 difficulty)' });

    const nineDaoTrials = NINE_DAOS.every((d) => (state.daosAndFusions.clearedDaoTrials ?? []).includes(d));
    checks.push({ code: 'E06', satisfied: nineDaoTrials, reason: 'E06: Must complete all 9 Dao base trials' });

    const steleSummary = evaluateLegacySteleResonances(state);
    checks.push({ code: 'E07', satisfied: steleSummary.allThirteenAtLeastL2, reason: 'E07: Must reach L2+ on all 13 Legacy Steles' });

    const primalCore =
      Boolean(state.completionRecords?.['EV_PRIMAL_CORE_RESEARCH']) ||
      state.permanentClaims.questOneTime.includes('EV_PRIMAL_CORE_RESEARCH');
    checks.push({ code: 'E08', satisfied: primalCore, reason: 'E08: Must complete Primal Core research' });

    const oneWorldDone = state.permanentClaims.worldFirstReconstruct.length >= 1;
    checks.push({ code: 'E09', satisfied: oneWorldDone, reason: 'E09: Must formally complete at least 1 reconstructed world (WS5)' });

    checks.push({ code: 'E10', satisfied: opts.playerConfirmedSelection === true, reason: 'E10: Must be explicitly selected by player' });
  }

  const blockedReasons = checks.filter((c) => !c.satisfied).map((c) => `${c.code}: ${c.reason}`);
  return {
    endingId,
    eligible: blockedReasons.length === 0,
    checks,
    blockedReasons,
  };
}

export type V13EndingPersistenceOutcome =
  | { readonly status: 'COMMITTED' }
  | { readonly status: 'PRE_PERSIST_FAILED'; readonly reason: string }
  | { readonly status: 'MID_PERSIST_FAILED'; readonly reason: string }
  | { readonly status: 'COMMIT_UNKNOWN'; readonly reason: string };

export interface V13EndingPersistenceAdapter {
  persist(nextState: Volume13State, txId: string): V13EndingPersistenceOutcome;
}

export interface V13EndingCommitResult {
  readonly ok: boolean;
  readonly status: 'COMMITTED' | 'REJECTED' | 'ROLLED_BACK' | 'COMMIT_UNKNOWN';
  readonly errorCode?: string;
  readonly blockedReasons: readonly string[];
  readonly endingId: V13CanonicalEndingId;
  readonly titleGranted: string | null;
  readonly rewardMinted: boolean;
  readonly transcendMarkDelta: number;
  readonly cumulativeTranscendMarkAfter: number;
  readonly legacyExcessPreserved: boolean;
  readonly highestEndingAfter: V13CanonicalEndingId | null;
  readonly state: Volume13State;
}

/**
 * D93: Resolve cumulative ending transcend_mark tier already granted on a save.
 * Legacy saves that previously claimed both eternal_guardian (+2) and transcend_all_worlds (+4)
 * without cumulative tiering (total 6 > 4) are preserved without clawback, and future claims grant +0.
 */
export function resolveEndingCumulativeTranscendMarkState(state: Volume13State): {
  readonly cumulativeTranscendMark: number;
  readonly legacyExcessDetected: boolean;
  readonly legacyExcessAmount: number;
} {
  const claimed = new Set(state.permanentClaims.endingReward.map((e) => canonicalizeEndingId(e as any)));
  const recorded = state.endingsAndAchievements.endingRewardCumulativeTranscendMark;
  if (typeof recorded === 'number' && Number.isFinite(recorded) && recorded >= 0) {
    const legacyExcessDetected = Boolean(state.endingsAndAchievements.legacyExcessEndingRewardPreserved);
    const legacyExcessAmount = state.endingsAndAchievements.legacyExcessEndingRewardAmount ?? 0;
    return { cumulativeTranscendMark: recorded, legacyExcessDetected, legacyExcessAmount };
  }
  const hasG = claimed.has('eternal_guardian');
  const hasT = claimed.has('transcend_all_worlds');
  const hasH = claimed.has('eternal_longevity');
  // Legacy save compatibility: if both Guardian and True were claimed under pre-D93 additive rules
  // (no cumulative tracker persisted), preserve total 6 without clawback.
  if (hasG && hasT && !hasH) {
    return { cumulativeTranscendMark: 6, legacyExcessDetected: true, legacyExcessAmount: 2 };
  }
  if (hasH) {
    const legacySum = (hasG ? 2 : 0) + (hasT ? 4 : 0) + 6;
    return {
      cumulativeTranscendMark: legacySum,
      legacyExcessDetected: legacySum > 6,
      legacyExcessAmount: Math.max(0, legacySum - 6),
    };
  }
  if (hasT) return { cumulativeTranscendMark: 4, legacyExcessDetected: false, legacyExcessAmount: 0 };
  if (hasG) return { cumulativeTranscendMark: 2, legacyExcessDetected: false, legacyExcessAmount: 0 };
  return { cumulativeTranscendMark: 0, legacyExcessDetected: false, legacyExcessAmount: 0 };
}

/**
 * WP-21 + D93: Atomically commit player-selected ending, title, achievement, cumulative-tiered reward
 * (0->Guardian +2, 0->True +4, Guardian->True +2, True->Guardian +0, repeat +0; legacy excess preserved),
 * independent endingHistory, and strictly monotonic highestEnding.
 */
export function selectAndCommitEndingAtomic(
  state: Volume13State,
  endingId: V13CanonicalEndingId,
  opts: {
    txId: string;
    playerConfirmedSelection: boolean;
    timestamp?: number;
    persistenceAdapter?: V13EndingPersistenceAdapter;
  }
): V13EndingCommitResult {
  const curHighest = state.endingsAndAchievements.highestEnding
    ? canonicalizeEndingId(state.endingsAndAchievements.highestEnding)
    : null;
  const cumBefore = resolveEndingCumulativeTranscendMarkState(state);
  const reject = (
    errorCode: string,
    blockedReasons: readonly string[] = [],
    status: 'REJECTED' | 'ROLLED_BACK' | 'COMMIT_UNKNOWN' = 'REJECTED',
    outState: Volume13State = state
  ): V13EndingCommitResult => ({
    ok: false,
    status,
    errorCode,
    blockedReasons,
    endingId,
    titleGranted: null,
    rewardMinted: false,
    transcendMarkDelta: 0,
    cumulativeTranscendMarkAfter: cumBefore.cumulativeTranscendMark,
    legacyExcessPreserved: cumBefore.legacyExcessDetected,
    highestEndingAfter: curHighest,
    state: outState,
  });

  if (!state.unlocked) return reject('ERR_V13_NOT_UNLOCKED');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return reject('ERR_DUPLICATE_TX_ID');

  const evalRes = evaluateEndingEligibility(state, endingId, {
    playerConfirmedSelection: opts.playerConfirmedSelection,
  });
  if (!evalRes.eligible) {
    return reject('ERR_ENDING_PREREQUISITES_UNMET', evalRes.blockedReasons);
  }

  const def = V13_THREE_OFFICIAL_ENDINGS.find((e) => e.endingId === endingId)!;
  const ts = opts.timestamp ?? Date.now();
  const alreadyClaimed = state.permanentClaims.endingReward.some((e) => canonicalizeEndingId(e as any) === endingId);

  // D93 cumulative tier delta: never claws back legacy excess, never double-mints across Guardian/True.
  const targetTierTranscendMark = def.rewardTranscendMark;
  const deltaTranscendMark = alreadyClaimed
    ? 0
    : Math.max(0, targetTierTranscendMark - cumBefore.cumulativeTranscendMark);
  const deltaDaoOrigin = alreadyClaimed ? 0 : def.rewardDaoOrigin;
  const nextCumulativeTranscendMark = Math.max(cumBefore.cumulativeTranscendMark, targetTierTranscendMark);
  const rewardMinted = deltaTranscendMark > 0 || deltaDaoOrigin > 0;

  const prevHistory = state.endingsAndAchievements.endingHistory;
  const nextHistory = prevHistory.some((e) => canonicalizeEndingId(e) === endingId)
    ? prevHistory
    : [...prevHistory, endingId];

  // Strictly monotonic highestEnding (never downgrades!)
  const nextHighest: V13CanonicalEndingId =
    getEndingRank(endingId) >= getEndingRank(state.endingsAndAchievements.highestEnding)
      ? endingId
      : curHighest!;

  const achKey = `ACH_ENDING_${endingId.toUpperCase()}`;
  const candidateState: Volume13State = {
    ...state,
    stateRevision: state.stateRevision + 1,
    currencies: rewardMinted
      ? {
          ...state.currencies,
          dao_origin: state.currencies.dao_origin + deltaDaoOrigin,
          transcend_mark: state.currencies.transcend_mark + deltaTranscendMark,
        }
      : state.currencies,
    permanentClaims: {
      ...state.permanentClaims,
      endingReward: alreadyClaimed
        ? state.permanentClaims.endingReward
        : [...state.permanentClaims.endingReward, endingId],
    },
    endingsAndAchievements: {
      ...state.endingsAndAchievements,
      endingHistory: nextHistory,
      highestEnding: nextHighest,
      unlockedAchievements: Array.from(new Set([...state.endingsAndAchievements.unlockedAchievements, achKey])),
      grantedTitles: Array.from(new Set([...(state.endingsAndAchievements.grantedTitles ?? []), def.titleGranted])),
      endingRewardCumulativeTranscendMark: nextCumulativeTranscendMark,
      legacyExcessEndingRewardPreserved: cumBefore.legacyExcessDetected || undefined,
      legacyExcessEndingRewardAmount: cumBefore.legacyExcessAmount > 0 ? cumBefore.legacyExcessAmount : undefined,
    },
    txReplayLog: [
      ...state.txReplayLog,
      { txId: opts.txId, actionType: `ENDING_COMMIT_${endingId}`, timestamp: ts, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  if (opts.persistenceAdapter) {
    const pRes = opts.persistenceAdapter.persist(candidateState, opts.txId);
    if (pRes.status === 'PRE_PERSIST_FAILED' || pRes.status === 'MID_PERSIST_FAILED') {
      return reject(`ERR_ENDING_${pRes.status}`, [], 'ROLLED_BACK', state);
    }
    if (pRes.status === 'COMMIT_UNKNOWN') {
      const guardState: Volume13State = {
        ...state,
        pendingCommitGuard: {
          txId: opts.txId,
          expectedRevision: state.stateRevision,
          actionType: `ENDING_COMMIT_${endingId}`,
          recordedAt: ts,
        },
      };
      return reject('ERR_ENDING_COMMIT_UNKNOWN', [], 'COMMIT_UNKNOWN', guardState);
    }
  }

  return {
    ok: true,
    status: 'COMMITTED',
    blockedReasons: [],
    endingId,
    titleGranted: def.titleGranted,
    rewardMinted,
    transcendMarkDelta: deltaTranscendMark,
    cumulativeTranscendMarkAfter: nextCumulativeTranscendMark,
    legacyExcessPreserved: cumBefore.legacyExcessDetected,
    highestEndingAfter: nextHighest,
    state: candidateState,
  };
}

export type V13HubPermissionTier =
  | 'LOCKED'
  | 'LIMITED_GUARDIAN_HUB'
  | 'T12_Q11_BASE_HUB'
  | 'Q12_FULL_HUB'
  | 'HIDDEN_ENDING_LEGACY_HUB';

export interface V13HubXiii32PermissionSummary {
  readonly mapId: 'XIII-32';
  readonly tier: V13HubPermissionTier;
  readonly isPermanentSafeHub: true;
  readonly autoCombatEnabled: false;
  readonly rb24EntrySeparatedFromSafeHub: true;
  readonly canAccessRb24OptionalChallenge: boolean;
  readonly accessibleWorldIds: readonly string[];
  readonly canSwitchDomains: boolean;
  readonly canAccessLegacyHall: boolean;
  readonly grantsUncompletedWorldProgress: false;
}

/**
 * WP-22: XIII-32 Permanent Safe Hub business permissions (no full UI, zero auto-combat, RB24 separated).
 */
export function evaluateHubXiii32Permissions(state: Volume13State): V13HubXiii32PermissionSummary {
  const history = state.endingsAndAchievements.endingHistory.map(canonicalizeEndingId);
  const hasHidden = history.includes('eternal_longevity');
  const hasGuardian = history.includes('eternal_guardian');
  const isT12 = state.realmStage === 'T12';
  const isQ12 = state.authorityTier === 'Q12';
  const isQ11 = state.authorityTier === 'Q11';

  let tier: V13HubPermissionTier = 'LOCKED';
  let accessibleWorldIds: string[] = [];
  if (!state.unlocked) {
    tier = 'LOCKED';
  } else if (hasHidden && isT12 && isQ12) {
    tier = 'HIDDEN_ENDING_LEGACY_HUB';
    accessibleWorldIds = ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'];
  } else if (isT12 && isQ12) {
    tier = 'Q12_FULL_HUB';
    accessibleWorldIds = ['RW01', 'RW02', 'RW03', 'RW04', 'RW05', 'RW06'];
  } else if (isT12 && isQ11) {
    tier = 'T12_Q11_BASE_HUB';
    accessibleWorldIds = hasGuardian ? ['RW01', 'RW02'] : [];
  } else if (hasGuardian) {
    tier = 'LIMITED_GUARDIAN_HUB';
    accessibleWorldIds = ['RW01', 'RW02'];
  }

  return {
    mapId: 'XIII-32',
    tier,
    isPermanentSafeHub: true,
    autoCombatEnabled: false,
    rb24EntrySeparatedFromSafeHub: true,
    canAccessRb24OptionalChallenge: isT12 && isQ12,
    accessibleWorldIds,
    canSwitchDomains: isT12,
    canAccessLegacyHall: tier !== 'LOCKED',
    grantsUncompletedWorldProgress: false,
  };
}
