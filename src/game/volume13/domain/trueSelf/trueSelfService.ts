import {
  V13_TX_REPLAY_LOG_LIMIT,
  type Volume13State,
  type V13RealmStage,
  type V13TrueSelfDifficulty,
  type V13TrueSelfTrialProgress,
} from '../../types';
import type { V13CombatPlayerProfile } from '../../combat/types';
import { simulateV13BossEncounter, type V13BossEncounterResult } from '../../combat/bossEngine';
import { issueAuthoritativeV13Completion } from '../completionAuthority';
import {
  V13_SIX_TRUE_SELF_TRIALS,
  V13_TRUE_SELF_DIFFICULTY_SPECS,
  type V13TrueSelfTrialDef,
} from './trueSelfRegistry';

const STAGE_ORDER: readonly V13RealmStage[] = [
  'T00', 'T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'T09', 'T10', 'T11', 'T12',
];

function stageIndex(s: V13RealmStage): number {
  return Math.max(0, STAGE_ORDER.indexOf(s));
}

export interface V13TrueSelfScaledPanel {
  readonly trialId: V13TrueSelfTrialDef['trialId'];
  readonly difficulty: V13TrueSelfDifficulty;
  readonly baseTemplateHp: number;
  readonly difficultyMultiplier: number;
  readonly boundedGrowthFactor: number;
  readonly effectiveHp: number;
  readonly effectiveAtk: number;
  readonly effectiveDef: number;
  readonly mirrorsLivePlayerPanel: false;
  readonly immuneToUnequipExploit: true;
}

/**
 * WP-02: True Self trial panel = fixedBaseTemplate * difficultyMultiplier * boundedPlayerGrowthMapping.
 * Uses ONLY permanent realmStage & max permanent Dao level (bounded [0.90, 1.30]);
 * NEVER copies live equipped panel 100%, so unequipping gear or switching builds CANNOT weaken trials.
 */
export function computeTrueSelfTrialPanel(
  state: Volume13State,
  trialId: V13TrueSelfTrialDef['trialId'],
  difficulty: V13TrueSelfDifficulty
): V13TrueSelfScaledPanel {
  const trial = V13_SIX_TRUE_SELF_TRIALS.find((t) => t.trialId === trialId);
  const diffSpec = V13_TRUE_SELF_DIFFICULTY_SPECS.find((d) => d.difficulty === difficulty);
  if (!trial || !diffSpec) {
    throw new Error(`Invalid True Self trial/difficulty: ${trialId}/${difficulty}`);
  }
  const stIdx = stageIndex(state.realmStage);
  const maxDaoLv = Math.max(0, ...Object.values(state.daosAndFusions.daoLevels ?? {}));
  // Strictly bounded [0.90, 1.30] derived solely from permanent realm & Dao progression
  const rawGrowth = 0.90 + (stIdx / 12) * 0.25 + (Math.min(10, maxDaoLv) / 10) * 0.15;
  const boundedGrowthFactor = Number(Math.max(0.90, Math.min(1.30, rawGrowth)).toFixed(4));

  return {
    trialId: trial.trialId,
    difficulty,
    baseTemplateHp: trial.baseHpTemplate,
    difficultyMultiplier: diffSpec.statMultiplier,
    boundedGrowthFactor,
    effectiveHp: trial.baseHpTemplate * diffSpec.statMultiplier * boundedGrowthFactor,
    effectiveAtk: trial.baseAtkTemplate * diffSpec.statMultiplier * boundedGrowthFactor,
    effectiveDef: trial.baseDefTemplate * diffSpec.statMultiplier * boundedGrowthFactor,
    mirrorsLivePlayerPanel: false,
    immuneToUnequipExploit: true,
  };
}

export interface V13TrueSelfEligibilityResult {
  readonly eligible: boolean;
  readonly reason: string;
}

export function checkTrueSelfTrialEligibility(
  state: Volume13State,
  trialId: V13TrueSelfTrialDef['trialId'],
  difficulty: V13TrueSelfDifficulty
): V13TrueSelfEligibilityResult {
  if (!state.unlocked) {
    return { eligible: false, reason: 'ERR_V13_NOT_UNLOCKED' };
  }
  const trial = V13_SIX_TRUE_SELF_TRIALS.find((t) => t.trialId === trialId);
  const diffSpec = V13_TRUE_SELF_DIFFICULTY_SPECS.find((d) => d.difficulty === difficulty);
  if (!trial || !diffSpec) {
    return { eligible: false, reason: 'ERR_UNKNOWN_TRIAL_OR_DIFFICULTY' };
  }
  if (stageIndex(state.realmStage) < stageIndex(diffSpec.requiredStage)) {
    return { eligible: false, reason: `ERR_STAGE_REQUIRED_${diffSpec.requiredStage}` };
  }
  const progress = state.trueSelfAndSteles.trialProgress?.[trialId];
  const cleared = progress?.clearedDifficulties ?? [];
  if (difficulty === '证道' && !cleared.includes('问道')) {
    return { eligible: false, reason: 'ERR_PREVIOUS_DIFFICULTY_问道_REQUIRED' };
  }
  if (difficulty === '超脱' && !cleared.includes('证道')) {
    return { eligible: false, reason: 'ERR_PREVIOUS_DIFFICULTY_证道_REQUIRED' };
  }
  return { eligible: true, reason: 'OK' };
}

export interface V13TrueSelfChallengeResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly trialId: V13TrueSelfTrialDef['trialId'];
  readonly bossId: V13TrueSelfTrialDef['bossId'];
  readonly difficulty: V13TrueSelfDifficulty;
  readonly victory: boolean;
  readonly isFirstClearForDifficulty: boolean;
  readonly d14Issued: boolean;
  readonly d14CompletionId: string | null;
  readonly daoFruitDelta: 0;
  readonly stabilityDelta: number;
  readonly daoOriginReward: number;
  readonly trueSelfMarkReward: number;
  readonly panelUsed: V13TrueSelfScaledPanel | null;
  readonly combatResult: V13BossEncounterResult | null;
  readonly state: Volume13State;
}

export function runTrueSelfTrialChallenge(
  state: Volume13State,
  trialId: V13TrueSelfTrialDef['trialId'],
  difficulty: V13TrueSelfDifficulty,
  profile: V13CombatPlayerProfile,
  opts: {
    txId: string;
    timestamp?: number;
    contentOpenStatus?: 'OPEN' | 'PENDING_CONTENT';
  }
): V13TrueSelfChallengeResult {
  const trial = V13_SIX_TRUE_SELF_TRIALS.find((t) => t.trialId === trialId)!;
  const diffSpec = V13_TRUE_SELF_DIFFICULTY_SPECS.find((d) => d.difficulty === difficulty)!;
  const ts = opts.timestamp ?? Date.now();

  const fail = (errorCode: string, combatResult: V13BossEncounterResult | null = null, panelUsed: V13TrueSelfScaledPanel | null = null): V13TrueSelfChallengeResult => ({
    ok: false,
    errorCode,
    trialId,
    bossId: trial.bossId,
    difficulty,
    victory: false,
    isFirstClearForDifficulty: false,
    d14Issued: false,
    d14CompletionId: null,
    daoFruitDelta: 0,
    stabilityDelta: 0,
    daoOriginReward: 0,
    trueSelfMarkReward: 0,
    panelUsed,
    combatResult,
    state,
  });

  if (opts.contentOpenStatus === 'PENDING_CONTENT') {
    return fail('ERR_TRUE_SELF_CONTENT_PENDING');
  }
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) {
    return fail('ERR_DUPLICATE_TX_ID');
  }

  const elig = checkTrueSelfTrialEligibility(state, trialId, difficulty);
  if (!elig.eligible) {
    return fail(elig.reason);
  }

  const panelUsed = computeTrueSelfTrialPanel(state, trialId, difficulty);
  const combatResult = simulateV13BossEncounter(trial.bossId, profile, {
    hpMultiplier: diffSpec.statMultiplier * panelUsed.boundedGrowthFactor,
    maxDurationSec: 900,
  });

  if (!combatResult.victory) {
    // Failure recovery: zero permanent stat loss, clean combatTransient reset
    return fail('ERR_TRUE_SELF_TRIAL_DEFEATED', combatResult, panelUsed);
  }

  const firstClearKey = `${trialId}:${difficulty}`;
  const prevProgress: V13TrueSelfTrialProgress = state.trueSelfAndSteles.trialProgress?.[trialId] ?? {
    trialId,
    clearedDifficulties: [],
    repeatClears: 0,
    lastClearedAt: null,
    lastCompletionId: null,
  };
  const alreadyClaimed =
    prevProgress.clearedDifficulties.includes(difficulty) ||
    state.permanentClaims.bossFirstClear.includes(firstClearKey);
  const isFirstClear = !alreadyClaimed;

  let workingState = state;
  let d14Issued = false;
  let d14CompletionId: string | null = null;

  if (isFirstClear) {
    const compId = `comp_ts_${trialId}_${diffSpec.order}_${opts.txId}`;
    const eventId = `EV_TRUE_SELF_${trialId}_${diffSpec.order}`;
    const compRes = issueAuthoritativeV13Completion(state, {
      eventId,
      completionId: compId,
      sourceSystem: 'TRIAL_COMBAT_FUTURE',
      sourceContentId: trial.bossId,
      expectedMapId: state.worldExploration.currentMapId ?? 'XIII-32',
      requiredPermission: state.authorityTier,
      contentOpenStatus: 'OPEN',
      expectedSaveRevision: state.stateRevision,
      txId: `${opts.txId}_d14`,
      timestamp: ts,
      bossId: trial.bossId,
      bossVictoryVerified: true,
      challengeInstanceId: `${trial.bossId}_${opts.txId}`,
    });
    if (!compRes.ok) {
      return fail(compRes.errorCode ?? 'ERR_TRUE_SELF_D14_FAILED', combatResult, panelUsed);
    }
    workingState = compRes.state;
    d14Issued = Boolean(workingState.completionRecords?.[eventId]?.completionId === compId);
    d14CompletionId = d14Issued ? compId : null;
  }

  const stabilityDelta = isFirstClear ? diffSpec.stabilityGainFirstClear : 0;
  const daoOriginReward = isFirstClear ? diffSpec.daoOriginFirstClearReward : diffSpec.repeatDaoOriginReward;
  const trueSelfMarkReward = isFirstClear ? diffSpec.trueSelfMarkFirstClearReward : 0;

  const nextClearedDiffs = isFirstClear
    ? Array.from(new Set([...prevProgress.clearedDifficulties, difficulty]))
    : prevProgress.clearedDifficulties;
  const nextClearedTrialIds =
    difficulty === '问道'
      ? Array.from(new Set([...workingState.trueSelfAndSteles.clearedTrialIds, trialId]))
      : workingState.trueSelfAndSteles.clearedTrialIds;

  const nextState: Volume13State = {
    ...workingState,
    stateRevision: workingState.stateRevision + 1,
    currencies: {
      ...workingState.currencies,
      dao_origin: workingState.currencies.dao_origin + daoOriginReward,
      true_self_mark: workingState.currencies.true_self_mark + trueSelfMarkReward,
    },
    permanentClaims: {
      ...workingState.permanentClaims,
      bossFirstClear: isFirstClear
        ? Array.from(new Set([...workingState.permanentClaims.bossFirstClear, firstClearKey]))
        : workingState.permanentClaims.bossFirstClear,
    },
    trueSelfAndSteles: {
      ...workingState.trueSelfAndSteles,
      clearedTrialIds: nextClearedTrialIds,
      trueSelfStability: (workingState.trueSelfAndSteles.trueSelfStability ?? 0) + stabilityDelta,
      trialProgress: {
        ...(workingState.trueSelfAndSteles.trialProgress ?? {}),
        [trialId]: {
          trialId,
          clearedDifficulties: nextClearedDiffs,
          repeatClears: prevProgress.repeatClears + (isFirstClear ? 0 : 1),
          lastClearedAt: ts,
          lastCompletionId: d14CompletionId ?? prevProgress.lastCompletionId,
        },
      },
    },
    txReplayLog: [
      ...workingState.txReplayLog,
      { txId: opts.txId, actionType: `TRUE_SELF_${trialId}_${diffSpec.order}`, timestamp: ts, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  return {
    ok: true,
    trialId,
    bossId: trial.bossId,
    difficulty,
    victory: true,
    isFirstClearForDifficulty: isFirstClear,
    d14Issued,
    d14CompletionId,
    daoFruitDelta: 0,
    stabilityDelta,
    daoOriginReward,
    trueSelfMarkReward,
    panelUsed,
    combatResult,
    state: nextState,
  };
}
