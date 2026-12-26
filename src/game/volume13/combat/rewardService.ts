/**
 * Stage XIII-IMPL-3 WP-18: Unified Combat Reward & Economy Settlement Service.
 * - Boss first-clear rewards are one-time permanent claims (zero duplicate minting).
 * - Fixture runs are strictly blocked from minting production rewards.
 * - All currency mutations flow through Volume13State.currencies without out-of-band leaks.
 */

import { V13_BOSS_RUNTIME_MAP } from './bossEngine';
import type { Volume13State } from '../types';

export interface V13CombatBossRewardSettlementRequest {
  readonly bossId: string;
  readonly victory: boolean;
  readonly isFixtureRun: boolean;
  readonly txId: string;
  readonly timestamp?: number;
}

export interface V13CombatBossRewardSettlementResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly bossId: string;
  readonly isFirstClear: boolean;
  readonly daoOriginGranted: number;
  readonly transcendMarkGranted: number;
  readonly state: Volume13State;
}

export interface V13BossRewardSpec {
  readonly ok: boolean;
  readonly bossId: string;
  readonly category: string | null;
  readonly firstClearDaoOrigin: number;
  readonly firstClearTranscendMark: number;
  readonly repeatableDaoOrigin: number;
}

/**
 * D221-A: Single authoritative combat boss reward resolver (used by both rewardService & daoTrialService).
 */
export function resolveV13BossRewardSpec(bossId: string): V13BossRewardSpec {
  const boss = V13_BOSS_RUNTIME_MAP[bossId];
  if (!boss) {
    return {
      ok: false,
      bossId,
      category: null,
      firstClearDaoOrigin: 0,
      firstClearTranscendMark: 0,
      repeatableDaoOrigin: 0,
    };
  }
  const repeatableDaoOrigin =
    boss.category === 'final_trial_boss'
      ? 240
      : boss.category === 'chapter_boss'
        ? 140
        : boss.category === 'dao_trial_boss'
          ? 120
          : 80;
  const firstClearDaoOrigin = repeatableDaoOrigin * 3;
  const firstClearTranscendMark =
    boss.category === 'chapter_boss' || boss.category === 'final_trial_boss' ? 2 : 1;
  return {
    ok: true,
    bossId,
    category: boss.category,
    firstClearDaoOrigin,
    firstClearTranscendMark,
    repeatableDaoOrigin,
  };
}

export function settleV13BossCombatReward(
  state: Volume13State,
  req: V13CombatBossRewardSettlementRequest
): V13CombatBossRewardSettlementResult {
  if (!req.victory) {
    return {
      ok: false,
      errorCode: 'ERR_COMBAT_NOT_VICTORY',
      bossId: req.bossId,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      state,
    };
  }
  if (req.isFixtureRun) {
    return {
      ok: false,
      errorCode: 'ERR_COMBAT_FIXTURE_REWARD_BLOCKED',
      bossId: req.bossId,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      state,
    };
  }
  const spec = resolveV13BossRewardSpec(req.bossId);
  if (!spec.ok) {
    return {
      ok: false,
      errorCode: 'ERR_COMBAT_BOSS_NOT_FOUND',
      bossId: req.bossId,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      state,
    };
  }

  const alreadyFirstCleared = state.permanentClaims.bossFirstClear.includes(req.bossId);
  const repeatableOrigin = spec.repeatableDaoOrigin;

  if (alreadyFirstCleared) {
    return {
      ok: true,
      bossId: req.bossId,
      isFirstClear: false,
      daoOriginGranted: repeatableOrigin,
      transcendMarkGranted: 0,
      state: {
        ...state,
        currencies: {
          ...state.currencies,
          dao_origin: state.currencies.dao_origin + repeatableOrigin,
        },
      },
    };
  }

  const firstClearOrigin = spec.firstClearDaoOrigin;
  const firstClearTranscendMark = spec.firstClearTranscendMark;

  return {
    ok: true,
    bossId: req.bossId,
    isFirstClear: true,
    daoOriginGranted: firstClearOrigin,
    transcendMarkGranted: firstClearTranscendMark,
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        dao_origin: state.currencies.dao_origin + firstClearOrigin,
        transcend_mark: state.currencies.transcend_mark + firstClearTranscendMark,
      },
      permanentClaims: {
        ...state.permanentClaims,
        bossFirstClear: [...state.permanentClaims.bossFirstClear, req.bossId],
      },
    },
  };
}
