/**
 * Stage XIII-IMPL-5 (WP-11, WP-12, WP-14): Host Combat HUD & FB01 Modal Adapter
 * Bridges host combat ticks with V13 Dao/Fusion/Authority/Domain/FB01 kernels.
 */

import { Volume13State } from '../types';
import { V13CombatPlayerProfile } from '../combat/types';
import { evaluateV13DaoCombatEffects } from '../combat/daoCombat';
import { evaluateBuildCombatSnapshot } from '../combat/buildCombat';
import {
  V13Fb01LiveSession,
  V13Fb01RunResult,
  createV13Fb01Session,
  triggerFb01P5EnergySafeguardOnce,
  runV13Fb01Encounter,
  commitFb01FirstClearAtomic,
  recoverFb01AfterReload,
  V13Fb01FirstClearCommitOptions,
} from '../combat/fb01Engine';
import { getV13RealmPanelMultiplier } from '../domain/panelService';
import { checkV13MapContentGate } from './v13ContentIntegrationContract';
import { buildV13UserFeedback, V13UserFeedback } from './v13ErrorFeedback';

export interface V13CombatHudSnapshot {
  readonly v13Active: boolean;
  readonly realmStage: string;
  readonly authorityTier: string;
  readonly realmAtkMult: number;
  readonly activeDaoCount: number;
  readonly hastePct: number;
  readonly counterAmplifyPct: number;
  readonly activeDomainId: string | null;
  readonly e072Owned: boolean;
  readonly fb01FirstCleared: boolean;
  readonly activeBuildPreset: string;
}

export interface V13Fb01ModalSnapshot {
  readonly sessionActive: boolean;
  readonly currentPhase: 1 | 2 | 3 | 4 | 5;
  readonly p5Reached: boolean;
  readonly p5SafeguardUsed: boolean;
  readonly p5EnergyPct: number;
  readonly isOnlineRealRun: boolean;
  readonly canCommitQ12: boolean;
  readonly e072PaidCost: 0;
  readonly endingAutoSelected: false;
}

export function buildV13CombatHudSnapshot(
  state: Volume13State,
  profile?: V13CombatPlayerProfile
): V13CombatHudSnapshot {
  const panel = getV13RealmPanelMultiplier(state);
  const daoLevels = state.daosAndFusions?.daoLevels ?? {};
  const activeDaoCount = Object.values(daoLevels).filter((lv) => lv > 0).length;

  const secRaw = state.daosAndFusions?.activeBuild?.secondaryDaoIds;
  const secTuple: readonly [string, string] =
    Array.isArray(secRaw) && secRaw.length >= 2 ? [secRaw[0], secRaw[1]] : ['DAO-02', 'DAO-03'];
  const evalProfile = profile ?? {
    primaryDaoId: state.daosAndFusions?.activeBuild?.primaryDaoId ?? 'DAO-01',
    secondaryDaoIds: secTuple,
    daoLevels,
  };
  const daoEffects = evaluateV13DaoCombatEffects(evalProfile, {
    targetHpRatio: 0.5,
    targetCounterExposed: false,
    combatStacks: 0,
    targetActiveRuleWindow: false,
  });
  if (profile) {
    evaluateBuildCombatSnapshot(profile);
  }
  const fb01Cleared = Boolean(state.permanentClaims?.bossFirstClear?.includes('FB01'));

  return {
    v13Active: state.unlocked,
    realmStage: state.realmStage,
    authorityTier: state.authorityTier,
    realmAtkMult: panel.atkMult,
    activeDaoCount,
    hastePct: Number(daoEffects.hastePct.toFixed(4)),
    counterAmplifyPct: Number(daoEffects.counterAmplifyPct.toFixed(4)),
    activeDomainId: state.domainsState?.activeDomainId ?? null,
    e072Owned: Boolean(state.permanentClaims?.firstClearClaims?.includes('FB01_REWARD_E072')),
    fb01FirstCleared: fb01Cleared,
    activeBuildPreset: state.daosAndFusions?.buildPresets?.[0]?.id ?? 'BP-01',
  };
}

export function buildV13Fb01ModalSnapshot(
  state: Volume13State,
  session: V13Fb01LiveSession | null
): V13Fb01ModalSnapshot {
  const phase = session ? ((Math.min(5, Math.max(1, session.currentPhaseIdx + 1))) as 1 | 2 | 3 | 4 | 5) : 1;
  return {
    sessionActive: Boolean(session),
    currentPhase: phase,
    p5Reached: phase === 5,
    p5SafeguardUsed: session ? Boolean(session.p5SafeguardTriggered) : false,
    p5EnergyPct: session ? (session.p5EntrySpiritAfter ?? 0) : 0,
    isOnlineRealRun: session ? session.isOnlineRealRun : true,
    canCommitQ12: Boolean(state.unlocked && !state.permanentClaims.bossFirstClear.includes('FB01')),
    e072PaidCost: 0,
    endingAutoSelected: false,
  };
}

export function startHostV13CombatOnMap(
  state: Volume13State,
  mapId: string
): { allowed: boolean; rewardsMinted: 0; feedback: V13UserFeedback } {
  if (!state.unlocked) {
    return { allowed: false, rewardsMinted: 0, feedback: buildV13UserFeedback('ERR_V13_NOT_UNLOCKED') };
  }
  const gate = checkV13MapContentGate(mapId);
  if (!gate.allowed) {
    return {
      allowed: false,
      rewardsMinted: 0,
      feedback: buildV13UserFeedback('ERR_CONTENT_PENDING', gate.reason),
    };
  }
  return { allowed: true, rewardsMinted: 0, feedback: buildV13UserFeedback('OK') };
}

export function runAndCommitHostFb01Challenge(
  state: Volume13State,
  profile: V13CombatPlayerProfile,
  opts: {
    readonly txId: string;
    readonly isOnlineRealRun: boolean;
    readonly timestamp?: number;
    readonly commitOptions?: V13Fb01FirstClearCommitOptions;
  }
): {
  readonly runResult: V13Fb01RunResult;
  readonly commitResult: ReturnType<typeof commitFb01FirstClearAtomic>;
  readonly feedback: V13UserFeedback;
} {
  const runResult = runV13Fb01Encounter(profile, { isOnlineRealRun: opts.isOnlineRealRun });
  const commitResult = commitFb01FirstClearAtomic(
    state,
    runResult,
    opts.txId,
    opts.timestamp ?? Date.now(),
    opts.commitOptions
  );
  const feedback = commitResult.ok
    ? buildV13UserFeedback('OK', '三世铜棺之主（FB01）首通已原子提交：已获 Q12、D14 与 E072（实付 0）。')
    : buildV13UserFeedback(commitResult.errorCode ?? 'ERR_FB01_NOT_CLEARED', commitResult.errorDetail);
  return { runResult, commitResult, feedback };
}

export {
  createV13Fb01Session,
  triggerFb01P5EnergySafeguardOnce,
  recoverFb01AfterReload,
};
