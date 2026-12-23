import { validateVolume13State } from '../validation/validator';
/**
 * Stage XIII-IMPL-3-R1 WP-02, WP-03 & WP-06: FB01 (boss_v13_copper_coffin_master / 三世铜棺之主) Runtime Engine.
 * - Online-only (rejects offline/auto-clear).
 * - 5 explicit phases (P1 0.16, P2 0.18, P3 0.20, P4 0.22, P5 0.24), zero phase skip.
 * - Frozen R2 P5 Energy Safeguard (once per attempt):
 *   E = max(E_old, 50), all authority CDs = min(CD_old, 8), 1/s regen, +10/counter, >=25 reserve 10s before key window.
 * - Full per-phase / per-second time breakdown (activeDamage, mechanismWait, phaseTransition, cdWait, spiritWait).
 * - WP-06 Trusted Live-Attempt Completion Registry: commitFb01FirstClearAtomic NEVER trusts caller-supplied
 *   { victory: true } alone; verifies live attempt registration, P5 completion & mechanisms, saveRevision,
 *   reload invalidation, persistence fault injection (pre/mid/COMMIT_UNKNOWN), and atomic Q12 + E072 grant.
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
  readonly maxAuthorityCdSec: number;
  readonly activeWindow: string;
  readonly counteredAuthority: string;
  readonly p5SafeguardFired: boolean;
  readonly mRule: number;
  readonly dpsApplied: number;
}

export interface V13Fb01LiveSession {
  readonly attemptId: string;
  readonly bossId: typeof V13_FB01_BOSS_ID;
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

// Module-private trusted live attempt verification registry (WP-06)
interface V13TrustedFb01CompletionProof {
  readonly attemptId: string;
  readonly bossId: typeof V13_FB01_BOSS_ID;
  readonly isOnlineRealRun: boolean;
  readonly isFixtureRun: boolean;
  readonly victory: boolean;
  readonly phasesTriggered: number;
  readonly p5Reached: boolean;
  readonly p5MechanismsSatisfied: boolean;
  consumed: boolean;
  invalidatedByReload: boolean;
}

const TRUSTED_FB01_COMPLETIONS = new Map<string, V13TrustedFb01CompletionProof>();

export function invalidateAllLiveFb01Attempts(): void {
  for (const rec of TRUSTED_FB01_COMPLETIONS.values()) {
    rec.invalidatedByReload = true;
  }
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
      bossId: V13_FB01_BOSS_ID,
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

export function recoverFb01AfterReload(state: Volume13State): {
  recoveredCleanly: true;
  inheritedTempSpirit: false;
  inheritedCooldowns: false;
  inheritedP5Safeguard: false;
  activeSessionCleared: true;
  state: Volume13State;
} {
  invalidateAllLiveFb01Attempts();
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
  readonly disableP5Safeguard?: boolean;
  readonly recordTimeline?: boolean;
}

export interface V13Fb01RunResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly attemptId: string;
  readonly bossId: typeof V13_FB01_BOSS_ID;
  readonly isOnlineRealRun: boolean;
  readonly isFixtureRun: boolean;
  readonly victory: boolean;
  readonly ttkSec: number;
  readonly activeDamageTimeSec: number;
  readonly mechanismWaitTimeSec: number;
  readonly phaseTransitionTimeSec: number;
  readonly authorityCdWaitSec: number;
  readonly spiritWaitSec: number;
  readonly counterWindowActiveSec: number;
  readonly phaseDurationsSec: Readonly<Record<'P1' | 'P2' | 'P3' | 'P4' | 'P5', number>>;
  readonly phasesTriggered: number;
  readonly phaseSkipped: false;
  readonly p5Reached: boolean;
  readonly p5MechanismsSatisfied: boolean;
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
  const attemptId = opts.attemptId ?? `fb01_attempt_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const created = createV13Fb01Session(attemptId, profile, {
    isOnlineRealRun: opts.isOnlineRealRun,
    isFixtureRun: opts.isFixtureRun,
    hpMultiplier: opts.hpMultiplier,
  });
  const emptyPhaseDur = { P1: 0, P2: 0, P3: 0, P4: 0, P5: 0 };
  if (!created.ok) {
    return {
      ok: false,
      errorCode: created.errorCode,
      attemptId,
      bossId: V13_FB01_BOSS_ID,
      isOnlineRealRun: false,
      isFixtureRun: opts.isFixtureRun === true,
      victory: false,
      ttkSec: 0,
      activeDamageTimeSec: 0,
      mechanismWaitTimeSec: 0,
      phaseTransitionTimeSec: 0,
      authorityCdWaitSec: 0,
      spiritWaitSec: 0,
      counterWindowActiveSec: 0,
      phaseDurationsSec: emptyPhaseDur,
      phasesTriggered: 0,
      phaseSkipped: false,
      p5Reached: false,
      p5MechanismsSatisfied: false,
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

  let activeDamageTimeSec = 0;
  let mechanismWaitTimeSec = 0;
  let phaseTransitionTimeSec = 0;
  let authorityCdWaitSec = 0;
  let spiritWaitSec = 0;
  let counterWindowActiveSec = 0;
  const phaseDurationsSec = { P1: 0, P2: 0, P3: 0, P4: 0, P5: 0 };

  // Calibrated against frozen R2 FB01 envelope: G6 all 6 builds inside [420, 660]s (median 540..600s, spread <=30%),
  // G7 all 6 builds inside [180, 420]s, with zero A5/E072/domain/artificial waits.
  const NORMALIZATION_DIVISOR = 8.75;

  while (session.elapsedSec < maxDuration && session.bossHp > 0 && session.playerHp > 0) {
    session.elapsedSec++;
    const sec = session.elapsedSec;
    tickV13ChallengeSpiritAndCooldowns(session.authInst, 1);

    const phase = V13_FB01_PHASES[session.currentPhaseIdx];
    phaseDurationsSec[phase.phaseId]++;
    const boundaryHp = session.bossMaxHp * phase.boundaryHpRatio;
    let p5SafeguardFiredThisSec = false;
    let counteredAuthority = '';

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

    // Track authority wait reasons when a rule window is active
    if (hasActiveRule && activeWin) {
      const reqId = activeWin.requiredCounterAuthorityId;
      if ((session.authInst.cooldownsSec[reqId] ?? 0) > 0) authorityCdWaitSec++;
      if (session.authInst.spirit < 25) spiritWaitSec++;
    }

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
        // Counter expose window duration scales slightly with DAO-06 counter mastery
        counterExposeRemaining = daoEval.counterAmplifyPct >= 0.25 ? 8 : 6;
      }
    }

    if (counterExposeRemaining > 0) counterWindowActiveSec++;

    const domainHook = evaluateV13DomainCombatHook(profile.activeDomainId, {
      isRealmT12Unlocked: profile.realmStage === 'T12',
      inActiveCombat: true,
    });

    // Properly wire daoEval.counterAmplifyPct during counterExpose window (fixes WP-02 BP-05 bug!)
    const mRuleBase = hasActiveRule
      ? 0.65
      : counterExposeRemaining > 0
        ? 1.18 + daoEval.counterAmplifyPct * 0.65
        : 1.0;
    const mRule = mRuleBase + daoEval.ruleShredPct * 0.5 + fusionEval.ruleShredBonus * 0.5 + authRuleBonus * 0.4;

    let dpsApplied = 0;
    if (mechLockRemaining > 0) {
      mechLockRemaining--;
      mechanismWaitTimeSec++;
      if (session.currentPhaseIdx > 0) phaseTransitionTimeSec++;
    } else {
      activeDamageTimeSec++;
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
          if (opts.forceP5EntrySpirit !== undefined) {
            session.authInst.spirit = Math.max(0, Math.min(100, opts.forceP5EntrySpirit));
          }
          if (opts.forceP5EntryCooldownSec !== undefined) {
            for (let i = 1; i <= 7; i++) {
              session.authInst.cooldownsSec[`AUTH-0${i}`] = opts.forceP5EntryCooldownSec;
            }
          }
          if (!opts.disableP5Safeguard) {
            const sg = triggerFb01P5EnergySafeguardOnce(session);
            p5SafeguardFiredThisSec = sg.triggered;
          }
        }
      }
    }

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
      const cds = Object.values(session.authInst.cooldownsSec);
      timeline.push({
        sec,
        phaseId: V13_FB01_PHASES[session.currentPhaseIdx].phaseId,
        bossHpRatio: Number(Math.max(0, session.bossHp / session.bossMaxHp).toFixed(6)),
        playerHpRatio: Number(Math.max(0, session.playerHp / session.playerMaxHp).toFixed(6)),
        spirit: Number(session.authInst.spirit.toFixed(2)),
        maxAuthorityCdSec: cds.length > 0 ? Number(Math.max(...cds).toFixed(1)) : 0,
        activeWindow: activeWin ? activeWin.mechanismType : '',
        counteredAuthority,
        p5SafeguardFired: p5SafeguardFiredThisSec,
        mRule: Number(mRule.toFixed(4)),
        dpsApplied: Number(dpsApplied.toExponential(4)),
      });
    }
  }

  const victory = session.bossHp <= 1e-6 && session.playerHp > 0;
  const p5MechanismsSatisfied = p5Reached && phasesTriggered === 5 && p5CountersExecuted >= 1;

  // Register in module-private trusted registry ONLY for real online victories with full P5 completion
  if (victory && session.isOnlineRealRun && !session.isFixtureRun && phasesTriggered === 5 && p5MechanismsSatisfied) {
    TRUSTED_FB01_COMPLETIONS.set(attemptId, {
      attemptId,
      bossId: V13_FB01_BOSS_ID,
      isOnlineRealRun: true,
      isFixtureRun: false,
      victory: true,
      phasesTriggered,
      p5Reached,
      p5MechanismsSatisfied,
      consumed: false,
      invalidatedByReload: false,
    });
  }

  return {
    ok: true,
    attemptId,
    bossId: V13_FB01_BOSS_ID,
    isOnlineRealRun: session.isOnlineRealRun,
    isFixtureRun: session.isFixtureRun,
    victory,
    ttkSec: session.elapsedSec,
    activeDamageTimeSec,
    mechanismWaitTimeSec,
    phaseTransitionTimeSec,
    authorityCdWaitSec,
    spiritWaitSec,
    counterWindowActiveSec,
    phaseDurationsSec,
    phasesTriggered,
    phaseSkipped: false,
    p5Reached,
    p5MechanismsSatisfied,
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

export type V13Fb01PersistenceOutcome =
  | { readonly status: 'COMMITTED' }
  | { readonly status: 'PRE_PERSIST_FAILED'; readonly reason: string }
  | { readonly status: 'MID_PERSIST_FAILED'; readonly reason: string }
  | { readonly status: 'COMMIT_UNKNOWN'; readonly reason: string };

export interface V13Fb01PersistenceAdapter {
  persist(nextState: Volume13State, txId: string): V13Fb01PersistenceOutcome;
}

export interface V13Fb01FirstClearCommitOptions {
  readonly expectedSaveRevision?: number;
  readonly persistenceAdapter?: V13Fb01PersistenceAdapter;
  readonly completionIssuer?: typeof issueAuthoritativeV13Completion;
  readonly injectBossFirstClearWriteFailure?: boolean;
  readonly injectRewardWriteFailure?: boolean;
}

export interface V13Fb01FirstClearCommitResult {
  readonly ok: boolean;
  readonly status: 'COMMITTED' | 'REJECTED' | 'ROLLED_BACK' | 'COMMIT_UNKNOWN';
  readonly errorCode?: string;
  readonly errorDetail?: string;
  readonly d14Issued: boolean;
  readonly d14CompletionId: string | null;
  readonly bossFirstClearRecorded: boolean;
  readonly firstClearRewardClaimRecorded: boolean;
  readonly q12Granted: boolean;
  readonly e072Granted: boolean;
  readonly e072ActualPaidDaoOrigin: 0;
  readonly endingAutoSelected: false;
  readonly firstClearRewardMinted: boolean;
  readonly state: Volume13State;
}

/**
 * WP-06 Hardened Q12 Atomic First-Clear Transaction:
 * - Independently verifies TRUSTED_FB01_COMPLETIONS (never trusts caller-supplied victory=true alone!).
 * - Blocks unstarted attempt, wrong boss, incomplete P5, unmet P5 mechanisms, failed attempt,
 *   fixture/offline runs, post-reload stale attempts, stale saveRevision, old attempt replay,
 *   and already-claimed first clear (even with a different txId).
 * - Handles pre-persist failure (rollback), mid-persist failure (rollback), and COMMIT_UNKNOWN
 *   (adhering to existing pendingCommitGuard COMMIT_UNKNOWN recovery contract).
 * - Legitimate first clear atomically commits: permanent first-clear + D14 completion + Q12 + E072 (actualPaid=0) + frozen rewards.
 */
export function commitFb01FirstClearAtomic(
  state: Volume13State,
  runResult: V13Fb01RunResult,
  txId: string,
  timestamp = Date.now(),
  opts: V13Fb01FirstClearCommitOptions = {}
): V13Fb01FirstClearCommitResult {
  const reject = (errorCode: string, errorDetail: string, status: 'REJECTED' | 'ROLLED_BACK' = 'REJECTED'): V13Fb01FirstClearCommitResult => ({
    ok: false,
    status,
    errorCode,
    errorDetail,
    d14Issued: false,
    d14CompletionId: null,
    bossFirstClearRecorded: Boolean(
      state.permanentClaims?.bossFirstClear?.includes(V13_FB01_BOSS_ID) &&
      state.permanentClaims?.bossFirstClear?.includes(V13_FB01_CANONICAL_ID)
    ),
    firstClearRewardClaimRecorded: Boolean(state.permanentClaims?.proofReward?.includes('FB01_REWARD_E072')),
    q12Granted: state.authorityTier === 'Q12',
    e072Granted: false,
    e072ActualPaidDaoOrigin: 0,
    endingAutoSelected: false,
    firstClearRewardMinted: false,
    state,
  });

  if (runResult.bossId !== V13_FB01_BOSS_ID) {
    return reject('ERR_FB01_WRONG_BOSS_INSTANCE', `Expected bossId=${V13_FB01_BOSS_ID}, got ${String(runResult.bossId)}`);
  }
  if (!runResult.isOnlineRealRun || runResult.isFixtureRun) {
    return reject('ERR_FB01_FIXTURE_OR_OFFLINE_BLOCKED', 'Fixture or offline runs cannot mint production Q12 or FB01 first-clear rewards.');
  }
  if (!runResult.ok || !runResult.victory) {
    return reject('ERR_FB01_NOT_CLEARED', 'FB01 encounter did not achieve victory.');
  }
  if (runResult.phasesTriggered < 5 || !runResult.p5Reached) {
    return reject('ERR_FB01_PHASE5_INCOMPLETE', 'FB01 Phase 5 was not completed.');
  }
  if (!runResult.p5MechanismsSatisfied) {
    return reject('ERR_FB01_PHASE5_MECHANISM_UNMET', 'FB01 Phase 5 mandatory mechanisms were not satisfied.');
  }
  if (state.permanentClaims?.bossFirstClear?.includes(V13_FB01_CANONICAL_ID)) {
    return reject('ERR_FB01_FIRST_CLEAR_ALREADY_CLAIMED', 'FB01 first clear has already been claimed (blocked across all txIds).');
  }
  if (opts.expectedSaveRevision !== undefined && opts.expectedSaveRevision !== state.stateRevision) {
    return reject('ERR_FB01_STALE_SAVE_REVISION', `Expected saveRevision ${opts.expectedSaveRevision} !== current ${state.stateRevision}`);
  }

  // WP-06: Independent trusted live-attempt verification (blocks forged caller objects & post-reload stale attempts!)
  const trusted = TRUSTED_FB01_COMPLETIONS.get(runResult.attemptId);
  if (!trusted) {
    return reject('ERR_FB01_UNVERIFIED_OR_UNSTARTED_ATTEMPT', `Attempt ${runResult.attemptId} has no trusted live completion proof.`);
  }
  if (trusted.invalidatedByReload) {
    return reject('ERR_FB01_STALE_ATTEMPT_AFTER_RELOAD', `Attempt ${runResult.attemptId} was invalidated by reload recovery.`);
  }
  if (trusted.consumed) {
    return reject('ERR_FB01_ATTEMPT_REPLAY_BLOCKED', `Attempt ${runResult.attemptId} was already consumed.`);
  }

  // 1. Authoritative D14 completion record (atomic; if issuance fails, abort without Q12 or rewards)
  const completionId = `comp_fb01_${runResult.attemptId}`;
  const issuer = opts.completionIssuer ?? issueAuthoritativeV13Completion;
  const compRes = issuer(state, {
    eventId: 'EV_FB01_FIRST_CLEAR',
    completionId,
    sourceSystem: 'TRIAL_COMBAT_FUTURE',
    sourceContentId: V13_FB01_CANONICAL_ID,
    expectedMapId: state.worldExploration.currentMapId === 'XIII-24' ? 'XIII-24' : 'XIII-31',
    requiredPermission: 'Q11',
    contentOpenStatus: 'OPEN',
    expectedSaveRevision: state.stateRevision,
    txId: `${txId}_comp`,
    timestamp,
  });
  if (!compRes.ok) {
    return reject(compRes.errorCode ?? 'ERR_FB01_COMPLETION_FAILED', compRes.errorDetail ?? 'D14 completion verification failed', 'ROLLED_BACK');
  }
  const afterComp = compRes.state;
  const d14Rec = afterComp.completionRecords?.['EV_FB01_FIRST_CLEAR'];
  const d14Recorded = Boolean(d14Rec && d14Rec.completionId === completionId);
  if (!d14Recorded) {
    return reject('ERR_FB01_D14_NOT_RECORDED', 'D14 authoritative completion record was not persisted in candidate state.', 'ROLLED_BACK');
  }

  // 2. Construct atomic candidate state (permanent bossFirstClear <-> firstClearClaims synced + D14 + proofReward E072 + Q12 + frozen rewards, NO ending auto-select)
  if (opts.injectBossFirstClearWriteFailure) {
    return reject('ERR_FB01_BOSS_FIRST_CLEAR_WRITE_FAILED', 'Injected bossFirstClear write failure rolled back atomically.', 'ROLLED_BACK');
  }
  if (opts.injectRewardWriteFailure) {
    return reject('ERR_FB01_REWARD_WRITE_FAILED', 'Injected first-clear reward write failure rolled back atomically.', 'ROLLED_BACK');
  }

  const nextBossFirstClear = Array.from(
    new Set([...(afterComp.permanentClaims.bossFirstClear ?? []), V13_FB01_BOSS_ID, V13_FB01_CANONICAL_ID])
  );
  // Keep permanentClaims.firstClearClaims in exact set-sync with bossFirstClear per validator invariant NC-I0R1-06
  const nextFirstClearClaims = Array.from(
    new Set([...(afterComp.permanentClaims.firstClearClaims ?? []), ...nextBossFirstClear, 'FB01_REWARD_E072'])
  );
  const nextProofReward = Array.from(
    new Set([...(afterComp.permanentClaims.proofReward ?? []), 'FB01_REWARD_E072'])
  );

  const candidateState: Volume13State = {
    ...afterComp,
    stateRevision: afterComp.stateRevision + 1,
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
      firstClearClaims: nextFirstClearClaims,
      proofReward: nextProofReward,
    },
  };

  // Atomic pre-persist invariant verification (WP-00-A D22: all 6 invariants must hold simultaneously)
  const bossFirstClearRecorded =
    candidateState.permanentClaims.bossFirstClear.includes(V13_FB01_BOSS_ID) &&
    candidateState.permanentClaims.bossFirstClear.includes(V13_FB01_CANONICAL_ID) &&
    candidateState.permanentClaims.firstClearClaims.includes(V13_FB01_BOSS_ID) &&
    candidateState.permanentClaims.firstClearClaims.includes(V13_FB01_CANONICAL_ID);
  const firstClearRewardClaimRecorded = candidateState.permanentClaims.firstClearClaims.includes('FB01_REWARD_E072') && candidateState.permanentClaims.proofReward.includes('FB01_REWARD_E072');
  const validation = validateVolume13State(candidateState);
  const fatalIssues = validation.diagnostics.filter((e) => e.severity === 'FATAL_QUARANTINE');
  const firstClearLedgerMismatch = fatalIssues.some(
    (e) => e.code === 'ERR_V13_FIRST_CLEAR_LEDGER_MISMATCH' || e.code === 'ERR_V13_PREMATURE_Q12'
  );
  if (!bossFirstClearRecorded || !firstClearRewardClaimRecorded || firstClearLedgerMismatch) {
    const errSummary = fatalIssues.map((e) => `${e.code}:${e.field}`).join(', ');
    return reject(
      'ERR_FB01_ATOMIC_INVARIANT_VIOLATION',
      `Candidate FB01 first-clear state failed invariant validation (${errSummary || 'missing claim'})`,
      'ROLLED_BACK'
    );
  }

  // 3. Persistence boundary & fault injection handling
  if (opts.persistenceAdapter) {
    const pRes = opts.persistenceAdapter.persist(candidateState, txId);
    if (pRes.status === 'PRE_PERSIST_FAILED' || pRes.status === 'MID_PERSIST_FAILED') {
      return reject(`ERR_FB01_${pRes.status}`, pRes.reason, 'ROLLED_BACK');
    }
    if (pRes.status === 'COMMIT_UNKNOWN') {
      const unknownState: Volume13State = {
        ...state,
        pendingCommitGuard: {
          txId,
          expectedRevision: state.stateRevision,
          actionType: 'FB01_FIRST_CLEAR_Q12_ATOMIC',
          recordedAt: timestamp,
        },
      };
      return {
        ok: false,
        status: 'COMMIT_UNKNOWN',
        errorCode: 'ERR_FB01_PERSISTENCE_COMMIT_UNKNOWN',
        errorDetail: pRes.reason,
        d14Issued: false,
        d14CompletionId: null,
        bossFirstClearRecorded: false,
        firstClearRewardClaimRecorded: false,
        q12Granted: false,
        e072Granted: false,
        e072ActualPaidDaoOrigin: 0,
        endingAutoSelected: false,
        firstClearRewardMinted: false,
        state: unknownState,
      };
    }
  }

  trusted.consumed = true;

  return {
    ok: true,
    status: 'COMMITTED',
    d14Issued: true,
    d14CompletionId: completionId,
    bossFirstClearRecorded: true,
    firstClearRewardClaimRecorded: true,
    q12Granted: true,
    e072Granted: true,
    e072ActualPaidDaoOrigin: 0,
    endingAutoSelected: false,
    firstClearRewardMinted: true,
    state: candidateState,
  };
}
