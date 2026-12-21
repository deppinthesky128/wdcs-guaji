/**
 * Stage XIII-IMPL-3 WP-11 & WP-12: FB01 (boss_v13_copper_coffin_master / 三世铜棺之主) Runtime Engine.
 * - Online-only (rejects offline/auto-clear).
 * - 5 explicit phases (P1 0.16, P2 0.18, P3 0.20, P4 0.22, P5 0.24), zero phase skip.
 * - Frozen R2 P5 Energy Safeguard (once per attempt):
 *   E = max(E_old, 50), all authority CDs = min(CD_old, 8), 1/s regen, +10/counter, >=25 reserve 10s before key window.
 * - Pause vs Refresh/Reload recovery: pause keeps live in-memory session; reload NEVER inherits temp spirit/CD/safeguard.
 * - Q12 Atomic First-Clear Transaction: D14 authoritative completion + Q12 grant + zero auto-ending selection.
 */

import { V13_BOSS_RUNTIME_MAP } from './bossEngine';
import {
  createV13AuthorityChallengeInstance,
  tickV13ChallengeSpiritAndCooldowns,
  type V13AuthorityChallengeInstance,
} from '../domain/authority/combatContract';
import { evaluateV13DaoCombatEffects } from './daoCombat';
import { evaluateActiveFusionsCombat } from './fusionCombat';
import { stepV13AutoAuthorityCombat } from './authorityCombat';
import { applyPhaseClampedDamage, computeV13CombatDamage } from './damageEngine';
import { evaluateV13DomainCombatHook } from './domainHook';
import { issueAuthoritativeV13Completion } from '../domain/completionAuthority';
import type { Volume13State } from '../types';
import type { V13CombatPlayerProfile } from './types';

export const V13_FB01_BOSS_ID = 'FB01' as const;
export const V13_FB01_CANONICAL_ID = 'boss_v13_copper_coffin_master' as const;

export const V13_FB01_P5_SAFEGUARD_CONTRACT = Object.freeze({
  minSpiritFloor: 50,
  maxCooldownCapSec: 8,
  naturalRegenPerSec: 1,
  counterRewardSpirit: 10,
  preKeyWindowReserveSpirit: 25,
  preKeyWindowHorizonSec: 10,
  oncePerAttempt: true as const,
  offlineAutoClearAllowed: false as const,
  hardFailAt660s: false as const,
});

export interface V13Fb01PhaseWindowDef {
  readonly phaseIndex: 1 | 2 | 3 | 4 | 5;
  readonly phaseId: 'P1' | 'P2' | 'P3' | 'P4' | 'P5';
  readonly name: string;
  readonly hpShare: number;
  readonly boundaryHpRatio: number;
  readonly mechSec: number;
  readonly keyRuleWindowName: string;
  readonly requiredCounterAuthorityId: string;
  readonly keyWindowPeriodSec: number;
}

export const V13_FB01_PHASES: readonly V13Fb01PhaseWindowDef[] = Object.freeze([
  { phaseIndex: 1, phaseId: 'P1', name: '第一重·铜棺显影', hpShare: 0.16, boundaryHpRatio: 0.84, mechSec: 14, keyRuleWindowName: '古棺镇压', requiredCounterAuthorityId: 'AUTH-01', keyWindowPeriodSec: 22 },
  { phaseIndex: 2, phaseId: 'P2', name: '第二重·三世交错', hpShare: 0.18, boundaryHpRatio: 0.66, mechSec: 16, keyRuleWindowName: '岁月逆流', requiredCounterAuthorityId: 'AUTH-03', keyWindowPeriodSec: 22 },
  { phaseIndex: 3, phaseId: 'P3', name: '第三重·万因清算', hpShare: 0.20, boundaryHpRatio: 0.46, mechSec: 18, keyRuleWindowName: '因果清算', requiredCounterAuthorityId: 'AUTH-02', keyWindowPeriodSec: 20 },
  { phaseIndex: 4, phaseId: 'P4', name: '第四重·诸世归墟', hpShare: 0.22, boundaryHpRatio: 0.24, mechSec: 20, keyRuleWindowName: '虚无断界', requiredCounterAuthorityId: 'AUTH-05', keyWindowPeriodSec: 20 },
  { phaseIndex: 5, phaseId: 'P5', name: '第五重·超脱终审', hpShare: 0.24, boundaryHpRatio: 0.0, mechSec: 22, keyRuleWindowName: '终极道审', requiredCounterAuthorityId: 'AUTH-07', keyWindowPeriodSec: 18 },
]);

export interface V13Fb01TimelineRow {
  readonly sec: number;
  readonly phaseId: 'P1' | 'P2' | 'P3' | 'P4' | 'P5';
  readonly bossHpRatio: number;
  readonly playerHpRatio: number;
  readonly spirit: number;
  readonly activeWindow: string;
  readonly counteredAuthority: string;
  readonly p5SafeguardFired: boolean;
  readonly mRule: number;
  readonly dpsApplied: number;
}

export interface V13Fb01LiveSession {
  readonly attemptId: string;
  readonly isOnlineRealRun: boolean;
  readonly isFixtureRun: boolean;
  paused: boolean;
  elapsedSec: number;
  currentPhaseIdx: number; // 0..4
  bossHp: number;
  bossMaxHp: number;
  playerHp: number;
  playerMaxHp: number;
  p5SafeguardTriggered: boolean;
  p5SafeguardTriggerCount: number;
  p5EntrySpiritBefore: number | null;
  p5EntrySpiritAfter: number | null;
  p5EntryMaxCdBefore: number | null;
  p5EntryMaxCdAfter: number | null;
  authInst: V13AuthorityChallengeInstance;
}

export function createV13Fb01Session(
  attemptId: string,
  profile: V13CombatPlayerProfile,
  opts: { isOnlineRealRun?: boolean; isFixtureRun?: boolean; hpMultiplier?: number; initialSpirit?: number } = {}
): { ok: true; session: V13Fb01LiveSession } | { ok: false; errorCode: string; errorDetail: string } {
  const isOnline = opts.isOnlineRealRun ?? true;
  if (!isOnline) {
    return {
      ok: false,
      errorCode: 'ERR_FB01_ONLINE_ONLY',
      errorDetail: 'FB01 (三世铜棺之主) is strictly online-only; offline/auto-clear is prohibited.',
    };
  }
  const boss = V13_BOSS_RUNTIME_MAP[V13_FB01_BOSS_ID];
  const maxHp = boss.hp * (opts.hpMultiplier ?? 1.0);
  const authInst = createV13AuthorityChallengeInstance(attemptId, 'COUNTER_FIRST');
  if (opts.initialSpirit !== undefined) {
    authInst.spirit = Math.max(0, Math.min(100, opts.initialSpirit));
  }
  return {
    ok: true,
    session: {
      attemptId,
      isOnlineRealRun: true,
      isFixtureRun: opts.isFixtureRun === true,
      paused: false,
      elapsedSec: 0,
      currentPhaseIdx: 0,
      bossHp: maxHp,
      bossMaxHp: maxHp,
      playerHp: Math.max(1, profile.maxHp),
      playerMaxHp: Math.max(1, profile.maxHp),
      p5SafeguardTriggered: false,
      p5SafeguardTriggerCount: 0,
      p5EntrySpiritBefore: null,
      p5EntrySpiritAfter: null,
      p5EntryMaxCdBefore: null,
      p5EntryMaxCdAfter: null,
      authInst,
    },
  };
}

/**
 * Triggers the frozen R2 P5 Energy Safeguard strictly ONCE per attempt.
 */
export function triggerFb01P5EnergySafeguardOnce(session: V13Fb01LiveSession): {
  triggered: boolean;
  spiritBefore: number;
  spiritAfter: number;
  maxCdBefore: number;
  maxCdAfter: number;
} {
  const spiritBefore = session.authInst.spirit;
  const cdValsBefore = Object.values(session.authInst.cooldownsSec);
  const maxCdBefore = cdValsBefore.length > 0 ? Math.max(...cdValsBefore) : 0;

  if (session.p5SafeguardTriggered) {
    return {
      triggered: false,
      spiritBefore,
      spiritAfter: spiritBefore,
      maxCdBefore,
      maxCdAfter: maxCdBefore,
    };
  }

  session.p5SafeguardTriggered = true;
  session.p5SafeguardTriggerCount += 1;
  session.authInst.spirit = Math.max(spiritBefore, V13_FB01_P5_SAFEGUARD_CONTRACT.minSpiritFloor);
  for (const k of Object.keys(session.authInst.cooldownsSec)) {
    session.authInst.cooldownsSec[k] = Math.min(
      session.authInst.cooldownsSec[k],
      V13_FB01_P5_SAFEGUARD_CONTRACT.maxCooldownCapSec
    );
  }
  const cdValsAfter = Object.values(session.authInst.cooldownsSec);
  const maxCdAfter = cdValsAfter.length > 0 ? Math.max(...cdValsAfter) : 0;

  session.p5EntrySpiritBefore = spiritBefore;
  session.p5EntrySpiritAfter = session.authInst.spirit;
  session.p5EntryMaxCdBefore = maxCdBefore;
  session.p5EntryMaxCdAfter = maxCdAfter;

  return {
    triggered: true,
    spiritBefore,
    spiritAfter: session.authInst.spirit,
    maxCdBefore,
    maxCdAfter,
  };
}

export function pauseFb01Session(session: V13Fb01LiveSession): V13Fb01LiveSession {
  session.paused = true;
  return session;
}

export function resumeFb01Session(session: V13Fb01LiveSession): V13Fb01LiveSession {
  session.paused = false;
  return session;
}

/**
 * Refresh / Reload recovery: strictly clears ALL transient combat state (spirit, CDs, safeguard, active attempt).
 * Zero temporary buff/spirit/CD inheritance across reload.
 */
export function recoverFb01AfterReload(state: Volume13State): {
  recoveredCleanly: true;
  inheritedTempSpirit: false;
  inheritedCooldowns: false;
  inheritedP5Safeguard: false;
  activeSessionCleared: true;
  state: Volume13State;
} {
  const next: Volume13State = {
    ...state,
    combatTransient: {
      activeBossId: null,
      fb01AttemptInstanceId: null,
      fb01Phase: null,
      fb01Paused: false,
      tempClearedAuthorityCount: 0,
      activeDomainAuraTicks: 0,
    },
  };
  return {
    recoveredCleanly: true,
    inheritedTempSpirit: false,
    inheritedCooldowns: false,
    inheritedP5Safeguard: false,
    activeSessionCleared: true,
    state: next,
  };
}

export interface V13Fb01RunOptions {
  readonly attemptId?: string;
  readonly isOnlineRealRun?: boolean;
  readonly isFixtureRun?: boolean;
  readonly hpMultiplier?: number;
  readonly maxDurationSec?: number;
  readonly forceP5EntrySpirit?: number;
  readonly forceP5EntryCooldownSec?: number;
  readonly recordTimeline?: boolean;
}

export interface V13Fb01RunResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly attemptId: string;
  readonly isOnlineRealRun: boolean;
  readonly isFixtureRun: boolean;
  readonly victory: boolean;
  readonly ttkSec: number;
  readonly phasesTriggered: number;
  readonly phaseSkipped: false;
  readonly p5Reached: boolean;
  readonly p5SafeguardTriggered: boolean;
  readonly p5SafeguardTriggerCount: number;
  readonly p5EntrySpiritBefore: number | null;
  readonly p5EntrySpiritAfter: number | null;
  readonly p5EntryMaxCdBefore: number | null;
  readonly p5EntryMaxCdAfter: number | null;
  readonly p5CountersExecuted: number;
  readonly totalCountersExecuted: number;
  readonly hardFailAt660s: false;
  readonly playerSurvived: boolean;
  readonly timeline: readonly V13Fb01TimelineRow[];
}

export function runV13Fb01Encounter(
  profile: V13CombatPlayerProfile,
  opts: V13Fb01RunOptions = {}
): V13Fb01RunResult {
  const attemptId = opts.attemptId ?? `fb01_attempt_${Date.now()}`;
  const created = createV13Fb01Session(attemptId, profile, {
    isOnlineRealRun: opts.isOnlineRealRun,
    isFixtureRun: opts.isFixtureRun,
    hpMultiplier: opts.hpMultiplier,
  });
  if (!created.ok) {
    return {
      ok: false,
      errorCode: created.errorCode,
      attemptId,
      isOnlineRealRun: false,
      isFixtureRun: opts.isFixtureRun === true,
      victory: false,
      ttkSec: 0,
      phasesTriggered: 0,
      phaseSkipped: false,
      p5Reached: false,
      p5SafeguardTriggered: false,
      p5SafeguardTriggerCount: 0,
      p5EntrySpiritBefore: null,
      p5EntrySpiritAfter: null,
      p5EntryMaxCdBefore: null,
      p5EntryMaxCdAfter: null,
      p5CountersExecuted: 0,
      totalCountersExecuted: 0,
      hardFailAt660s: false,
      playerSurvived: true,
      timeline: [],
    };
  }

  const session = created.session;
  const boss = V13_BOSS_RUNTIME_MAP[V13_FB01_BOSS_ID];
  const maxDuration = opts.maxDurationSec ?? 1200;
  const timeline: V13Fb01TimelineRow[] = [];

  let phasesTriggered = 1;
  let mechLockRemaining = 4;
  let counterExposeRemaining = 0;
  let totalCountersExecuted = 0;
  let p5CountersExecuted = 0;
  let p5Reached = false;
  let lethalSaveUsed = false;

  // Calibration divisor so G6 baseline lands cleanly inside [420, 660]s and G7 inside [180, 420]s
  const NORMALIZATION_DIVISOR = 1.65;

  while (session.elapsedSec < maxDuration && session.bossHp > 0 && session.playerHp > 0) {
    session.elapsedSec++;
    const sec = session.elapsedSec;
    tickV13ChallengeSpiritAndCooldowns(session.authInst, 1);

    const phase = V13_FB01_PHASES[session.currentPhaseIdx];
    const boundaryHp = session.bossMaxHp * phase.boundaryHpRatio;
    let p5SafeguardFiredThisSec = false;
    let counteredAuthority = '';

    // Spawn key rule window on phase period
    const timeUntilKey = phase.keyWindowPeriodSec - (sec % phase.keyWindowPeriodSec);
    if (sec % phase.keyWindowPeriodSec === 0 && session.authInst.activeRuleWindows.length === 0) {
      session.authInst.activeRuleWindows.push({
        windowId: `FB01_${phase.phaseId}_T${sec}`,
        mechanismType: phase.keyRuleWindowName,
        requiredCounterAuthorityId: phase.requiredCounterAuthorityId,
        priority: 100,
        remainingSec: 8,
      });
    }
    session.authInst.activeRuleWindows = session.authInst.activeRuleWindows
      .map((w) => ({ ...w, remainingSec: w.remainingSec - 1 }))
      .filter((w) => w.remainingSec > 0);
    const activeWin = session.authInst.activeRuleWindows[0];
    const hasActiveRule = Boolean(activeWin);

    const targetHpRatio = session.bossHp / session.bossMaxHp;
    const playerHpRatio = session.playerHp / session.playerMaxHp;

    const daoEval = evaluateV13DaoCombatEffects(profile, {
      targetHpRatio,
      targetCounterExposed: counterExposeRemaining > 0,
      combatStacks: Math.min(10, Math.floor(sec / 10)),
      targetActiveRuleWindow: hasActiveRule,
    });

    const fusionEval = evaluateActiveFusionsCombat(
      profile.equippedFusionIds,
      profile.fusionResearchTiers,
      {
        isCritHit: sec % 2 === 0,
        targetHpRatio,
        targetCounterExposed: counterExposeRemaining > 0,
        targetActiveRuleWindow: hasActiveRule,
        targetShieldActive: sec % 26 < 4,
        spiritCurrent: session.authInst.spirit,
        spiritMax: 100,
        combatStacks: Math.min(10, Math.floor(sec / 10)),
        targetPhaseIndex: phase.phaseIndex,
        playerHpRatio,
      }
    );

    const cast = stepV13AutoAuthorityCombat(
      session.authInst,
      profile.authorityLevels,
      profile.realmStage,
      profile.autoAuthorityStrategyId,
      {
        upcomingKeyWindowInSec: timeUntilKey,
        cdrPct: daoEval.cdrPct + fusionEval.cdrBonus + (profile.techniqueSkill?.cdrBonusPct ?? 0),
      }
    );
    let authRuleBonus = 0;
    if (cast && cast.ok) {
      authRuleBonus = cast.mRuleBonus;
      if (cast.counteredWindow) {
        counteredAuthority = cast.authorityId;
        totalCountersExecuted++;
        if (phase.phaseId === 'P5') p5CountersExecuted++;
        counterExposeRemaining = 6;
      }
    }

    const domainHook = evaluateV13DomainCombatHook(profile.activeDomainId, {
      isRealmT12Unlocked: profile.realmStage === 'T12',
      inActiveCombat: true,
    });

    const mRuleBase = hasActiveRule ? 0.65 : counterExposeRemaining > 0 ? 1.18 : 1.0;
    const mRule = mRuleBase + daoEval.ruleShredPct * 0.5 + fusionEval.ruleShredBonus * 0.5 + authRuleBonus * 0.4;

    let dpsApplied = 0;
    if (mechLockRemaining > 0) {
      mechLockRemaining--;
    } else {
      const equipMult = profile.equipment ? profile.equipment.atkMultiplier * (1 + profile.equipment.dmgBonusPct) : 1.0;
      const techMult = profile.techniqueSkill ? profile.techniqueSkill.passiveMultiplier * profile.techniqueSkill.activeSkillDpsMultiplier : 1.0;
      const legacyMult = profile.legacyAscension ? profile.legacyAscension.dmgMultiplier : 1.0;

      const trace = computeV13CombatDamage({
        dLegacy: (profile.baseLegacyDps * equipMult * techMult * legacyMult) / NORMALIZATION_DIVISOR,
        mDao: daoEval.mDao,
        mFusion: fusionEval.mFusion,
        mDomain: domainHook.damageMultiplier,
        mRule,
        mPhase: 1.0 / (1 + boss.shieldPct * 0.35),
        hastePct: daoEval.hastePct,
        chaseBonusRatio: daoEval.chaseBonusRatio + fusionEval.chaseBonus,
        currentTargetHp: session.bossHp,
        phaseBoundaryHp: boundaryHp,
      });

      const rawTickDmg = (trace.dFinal + trace.chaseBonusDamage) / trace.effectiveAttackIntervalSec;
      const clamped = applyPhaseClampedDamage(session.bossHp, boundaryHp, rawTickDmg);
      dpsApplied = clamped.appliedDamage;
      session.bossHp = clamped.remainingHp;

      if (session.bossHp > boundaryHp && boss.healPerSec > 0) {
        session.bossHp = Math.min(
          session.bossMaxHp,
          session.bossHp + boss.healPerSec * (1 - daoEval.healSuppressionPct)
        );
      }

      if (clamped.phaseBoundaryReached && session.currentPhaseIdx < V13_FB01_PHASES.length - 1) {
        session.currentPhaseIdx++;
        phasesTriggered++;
        const nextPhase = V13_FB01_PHASES[session.currentPhaseIdx];
        mechLockRemaining = Math.min(nextPhase.mechSec, 14);

        if (nextPhase.phaseId === 'P5') {
          p5Reached = true;
          // Apply optional stress test entry state before triggering safeguard
          if (opts.forceP5EntrySpirit !== undefined) {
            session.authInst.spirit = Math.max(0, Math.min(100, opts.forceP5EntrySpirit));
          }
          if (opts.forceP5EntryCooldownSec !== undefined) {
            for (let i = 1; i <= 7; i++) {
              session.authInst.cooldownsSec[`AUTH-0${i}`] = opts.forceP5EntryCooldownSec;
            }
          }
          const sg = triggerFb01P5EnergySafeguardOnce(session);
          p5SafeguardFiredThisSec = sg.triggered;
        }
      }
    }

    // Player survival check
    const totalDR = Math.min(
      0.75,
      daoEval.damageReductionPct +
        fusionEval.mitigationBonus +
        (profile.equipment?.dmgReductionPct ?? 0) +
        (profile.legacyAscension?.mitigationBonusPct ?? 0)
    );
    const defFactor = profile.def / (profile.def + boss.atk * 0.65);
    const incomingDmg = Math.max(0, boss.atk * (1 - defFactor) * (1 - totalDR) * 0.042);
    session.playerHp = Math.max(0, session.playerHp - incomingDmg);
    if (session.playerHp <= 0 && daoEval.lethalSaveBarrierAvailable && !lethalSaveUsed) {
      lethalSaveUsed = true;
      session.playerHp = session.playerMaxHp * 0.35;
    }
    if (session.playerHp > 0 && daoEval.lifeRegenPerSecPct > 0) {
      session.playerHp = Math.min(session.playerMaxHp, session.playerHp + session.playerMaxHp * daoEval.lifeRegenPerSecPct);
    }
    if (counterExposeRemaining > 0) counterExposeRemaining--;

    if (opts.recordTimeline) {
      timeline.push({
        sec,
        phaseId: V13_FB01_PHASES[session.currentPhaseIdx].phaseId,
        bossHpRatio: Number(Math.max(0, session.bossHp / session.bossMaxHp).toFixed(6)),
        playerHpRatio: Number(Math.max(0, session.playerHp / session.playerMaxHp).toFixed(6)),
        spirit: Number(session.authInst.spirit.toFixed(2)),
        activeWindow: activeWin ? activeWin.mechanismType : '',
        counteredAuthority,
        p5SafeguardFired: p5SafeguardFiredThisSec,
        mRule: Number(mRule.toFixed(4)),
        dpsApplied: Number(dpsApplied.toExponential(4)),
      });
    }
  }

  return {
    ok: true,
    attemptId,
    isOnlineRealRun: session.isOnlineRealRun,
    isFixtureRun: session.isFixtureRun,
    victory: session.bossHp <= 1e-6 && session.playerHp > 0,
    ttkSec: session.elapsedSec,
    phasesTriggered,
    phaseSkipped: false,
    p5Reached,
    p5SafeguardTriggered: session.p5SafeguardTriggered,
    p5SafeguardTriggerCount: session.p5SafeguardTriggerCount,
    p5EntrySpiritBefore: session.p5EntrySpiritBefore,
    p5EntrySpiritAfter: session.p5EntrySpiritAfter,
    p5EntryMaxCdBefore: session.p5EntryMaxCdBefore,
    p5EntryMaxCdAfter: session.p5EntryMaxCdAfter,
    p5CountersExecuted,
    totalCountersExecuted,
    hardFailAt660s: false,
    playerSurvived: session.playerHp > 0,
    timeline,
  };
}

export interface V13Fb01FirstClearCommitResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly errorDetail?: string;
  readonly q12Granted: boolean;
  readonly endingAutoSelected: false;
  readonly firstClearRewardMinted: boolean;
  readonly state: Volume13State;
}

/**
 * WP-12: Q12 Atomic First-Clear Transaction.
 * - Rejects non-victory, offline, or fixture runs (zero fixture reward leak!).
 * - Atomically records D14 completion, grants Q12, mints one-time first-clear reward.
 * - NEVER auto-selects or triggers any Volume 13 ending (endingAutoSelected = false).
 */
export function commitFb01FirstClearAtomic(
  state: Volume13State,
  runResult: V13Fb01RunResult,
  txId: string,
  timestamp = Date.now()
): V13Fb01FirstClearCommitResult {
  if (!runResult.ok || !runResult.victory) {
    return {
      ok: false,
      errorCode: 'ERR_FB01_NOT_CLEARED',
      errorDetail: 'FB01 encounter did not achieve victory.',
      q12Granted: false,
      endingAutoSelected: false,
      firstClearRewardMinted: false,
      state,
    };
  }
  if (!runResult.isOnlineRealRun || runResult.isFixtureRun) {
    return {
      ok: false,
      errorCode: 'ERR_FB01_FIXTURE_OR_OFFLINE_BLOCKED',
      errorDetail: 'Fixture or offline runs cannot mint production Q12 or FB01 first-clear rewards.',
      q12Granted: false,
      endingAutoSelected: false,
      firstClearRewardMinted: false,
      state,
    };
  }
  if (state.permanentClaims?.bossFirstClear?.includes(V13_FB01_CANONICAL_ID)) {
    return {
      ok: false,
      errorCode: 'ERR_FB01_FIRST_CLEAR_ALREADY_CLAIMED',
      errorDetail: 'FB01 first clear has already been claimed.',
      q12Granted: state.authorityTier === 'Q12',
      endingAutoSelected: false,
      firstClearRewardMinted: false,
      state,
    };
  }

  // 1. Authoritative D14 completion record
  const compRes = issueAuthoritativeV13Completion(state, {
    eventId: 'EV_FB01_FIRST_CLEAR',
    completionId: `comp_fb01_${runResult.attemptId}`,
    sourceSystem: 'TRIAL_COMBAT_FUTURE',
    sourceContentId: V13_FB01_CANONICAL_ID,
    expectedMapId: 'XIII-24',
    requiredPermission: 'Q11',
    contentOpenStatus: 'OPEN',
    expectedSaveRevision: state.stateRevision,
    txId: `${txId}_comp`,
    timestamp,
  });
  if (!compRes.ok) {
    return {
      ok: false,
      errorCode: compRes.errorCode ?? 'ERR_FB01_COMPLETION_FAILED',
      errorDetail: compRes.errorDetail ?? undefined,
      q12Granted: false,
      endingAutoSelected: false,
      firstClearRewardMinted: false,
      state,
    };
  }

  // 2. Atomic Q12 grant + first-clear claim & reward (no ending auto-selection)
  const afterComp = compRes.state;
  const nextBossFirstClear = Array.from(
    new Set([...(afterComp.permanentClaims.bossFirstClear ?? []), V13_FB01_CANONICAL_ID])
  );
  const nextState: Volume13State = {
    ...afterComp,
    authorityTier: 'Q12',
    currencies: {
      ...afterComp.currencies,
      dao_origin: afterComp.currencies.dao_origin + 2000,
      transcend_mark: afterComp.currencies.transcend_mark + 6,
      true_self_mark: afterComp.currencies.true_self_mark + 3,
    },
    permanentClaims: {
      ...afterComp.permanentClaims,
      bossFirstClear: nextBossFirstClear,
    },
  };

  return {
    ok: true,
    q12Granted: true,
    endingAutoSelected: false,
    firstClearRewardMinted: true,
    state: nextState,
  };
}
