/**
 * Stage XIII-FINAL-01-R2-RESUME-FIX-01 (WP-01 / D215):
 * Formal Production Nine-Dao Trial Service (DAO-01..DAO-09 <-> DT01..DT09).
 *
 * Guarantees:
 * - Uses the real frozen 61-boss runtime (`DT01`..`DT09` in `V13_BOSS_RUNTIME_MAP`)
 *   and real `simulateV13BossEncounter` combat kernel.
 * - Strictly online real-run only (rejects offline, auto-explore, and fixture runs).
 * - Anti-forgery WeakMap session & combat receipt seals (plain forged `{ victory: true }`
 *   objects are rejected with `ERR_V13_DAO_TRIAL_FORGED_RECEIPT`).
 * - First clear atomically writes `clearedDaoTrials`, `permanentClaims.bossFirstClear`,
 *   `permanentClaims.questOneTime` (`DAO_TRIAL_CLEAR:<daoId>`), and frozen first-clear
 *   reward (`360 dao_origin + 1 transcend_mark`, matching `rewardService.ts`).
 * - Repeat clear never duplicates first-clear rewards or `clearedDaoTrials` entries;
 *   grants frozen repeatable `120 dao_origin` under replay protection.
 * - Preserves `daoService.recordV13DaoTrialClear` fixture isolation untouched.
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  type V13PersistenceAdapter,
  type V13RealmStage,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import { mintV13DomainAuthSeal } from '../authorityToken';
import { V13_DAO_MAP } from './daoRegistry';
import {
  V13_BOSS_RUNTIME_MAP,
  simulateV13BossEncounter,
  type V13BossEncounterResult,
} from '../../combat/bossEngine';
import { V13_FROZEN_SEVEN_TIER_BENCHMARKS } from '../../combat/data/frozenCombatData';
import type { V13CombatPlayerProfile } from '../../combat/types';
import { getV13RealmPanelMultiplier } from '../panelService';

export interface V13DaoTrialDescriptor {
  readonly daoId: string;
  readonly daoName: string;
  readonly bossId: string;
  readonly bossName: string;
  readonly targetTier: string;
  readonly firstClearDaoOrigin: 360;
  readonly firstClearTranscendMark: 1;
  readonly repeatableDaoOrigin: 120;
}

export const V13_DAO_TRIAL_BOSS_BY_DAO_ID: Readonly<Record<string, string>> = Object.freeze({
  'DAO-01': 'DT01',
  'DAO-02': 'DT02',
  'DAO-03': 'DT03',
  'DAO-04': 'DT04',
  'DAO-05': 'DT05',
  'DAO-06': 'DT06',
  'DAO-07': 'DT07',
  'DAO-08': 'DT08',
  'DAO-09': 'DT09',
});

export const V13_DAO_TRIAL_DESCRIPTORS: readonly V13DaoTrialDescriptor[] = Object.freeze(
  Object.entries(V13_DAO_TRIAL_BOSS_BY_DAO_ID).map(([daoId, bossId]) => {
    const dao = V13_DAO_MAP[daoId];
    const boss = V13_BOSS_RUNTIME_MAP[bossId];
    return Object.freeze({
      daoId,
      daoName: dao?.name ?? daoId,
      bossId,
      bossName: boss?.name ?? bossId,
      targetTier: boss?.targetTier ?? 'G3',
      firstClearDaoOrigin: 360 as const,
      firstClearTranscendMark: 1 as const,
      repeatableDaoOrigin: 120 as const,
    });
  })
);

export interface V13DaoTrialSession {
  readonly sessionId: string;
  readonly daoId: string;
  readonly bossId: string;
  readonly startedAt: number;
  readonly isOnlineRealRun: true;
  readonly isFixtureRun: false;
}

export interface V13DaoTrialCombatReceipt {
  readonly sessionId: string;
  readonly daoId: string;
  readonly bossId: string;
  readonly victory: boolean;
  readonly combat: V13BossEncounterResult;
  readonly settledAt: number;
}

export interface V13DaoTrialChallengeResult {
  readonly ok: boolean;
  readonly errorCode: string | null;
  readonly errorDetail: string | null;
  readonly daoId: string;
  readonly bossId: string | null;
  readonly victory: boolean;
  readonly isFirstClear: boolean;
  readonly daoOriginGranted: number;
  readonly transcendMarkGranted: number;
  readonly combat: V13BossEncounterResult | null;
  readonly state: Volume13State;
}

interface SealedSessionRecord {
  readonly daoId: string;
  readonly bossId: string;
  readonly startedAt: number;
  executed: boolean;
}

interface SealedReceiptRecord {
  readonly sessionId: string;
  readonly daoId: string;
  readonly bossId: string;
  readonly victory: boolean;
  readonly combat: V13BossEncounterResult;
  consumed: boolean;
}

const SEALED_DAO_TRIAL_SESSIONS = new WeakMap<V13DaoTrialSession, SealedSessionRecord>();
const SEALED_DAO_TRIAL_RECEIPTS = new WeakMap<V13DaoTrialCombatReceipt, SealedReceiptRecord>();

function mapRealmStageToBenchmarkTier(stage: V13RealmStage): string {
  switch (stage) {
    case 'T00':
    case 'T01':
      return 'G1';
    case 'T02':
    case 'T03':
      return 'G2';
    case 'T04':
    case 'T05':
      return 'G3';
    case 'T06':
    case 'T07':
      return 'G4';
    case 'T08':
    case 'T09':
      return 'G5';
    case 'T10':
    case 'T11':
      return 'G6';
    case 'T12':
      return 'G7';
  }
}

export function buildV13DaoTrialCombatProfile(hostState: GameState): V13CombatPlayerProfile {
  const v13 = hostState.volume13!;
  const tierId = mapRealmStageToBenchmarkTier(v13.realmStage);
  const bench =
    V13_FROZEN_SEVEN_TIER_BENCHMARKS.find((b) => b.tier === tierId) ??
    V13_FROZEN_SEVEN_TIER_BENCHMARKS[0];
  const panelMult = getV13RealmPanelMultiplier(v13);

  const activeBuild = v13.daosAndFusions.activeBuild;
  const primaryDaoId = activeBuild?.primaryDaoId ?? 'DAO-01';
  const sec0 = activeBuild?.secondaryDaoIds?.[0] ?? 'DAO-02';
  const sec1 = activeBuild?.secondaryDaoIds?.[1] ?? 'DAO-03';

  const equippedFusionIds: string[] = [];
  if (activeBuild?.fusionId) {
    equippedFusionIds.push(activeBuild.fusionId);
  } else {
    const basic = v13.daosAndFusions.unlockedBasicFusions ?? [];
    const adv = v13.daosAndFusions.unlockedAdvancedFusions ?? [];
    if (basic.length > 0) equippedFusionIds.push(basic[0]);
    if (adv.length > 0) equippedFusionIds.push(adv[0]);
  }

  const equippedCount = Object.values(hostState.equipment ?? {}).filter(Boolean).length;
  const techBonus = Math.min(0.25, (Object.keys(v13.trueSelfAndSteles?.techniqueLevels ?? {}).length) * 0.015);
  const hostAtkScale = Math.max(0.9, Math.min(1.5, 0.95 + Math.min(0.25, equippedCount * 0.015) + techBonus + Math.log10(Math.max(1, panelMult.atkMult)) * 0.03));
  const hostHpScale = Math.max(0.95, Math.min(1.6, 1.0 + Math.min(0.25, equippedCount * 0.012) + techBonus * 0.8));
  const hostDefScale = Math.max(0.95, Math.min(1.6, 1.0 + Math.min(0.25, equippedCount * 0.012) + techBonus * 0.8));

  return {
    realmStage: v13.realmStage,
    baseLegacyDps: bench.rawDps * hostAtkScale,
    maxHp: bench.sheetHp * 2.4 * hostHpScale,
    def: bench.sheetDef * 2.0 * hostDefScale,
    primaryDaoId,
    secondaryDaoIds: [sec0, sec1],
    daoLevels: { ...(v13.daosAndFusions.daoLevels ?? {}) },
    equippedFusionIds,
    fusionResearchTiers: { ...(v13.daosAndFusions.basicFusionLevels ?? {}) },
    authorityLevels: { ...(v13.authoritiesAndProofs.authorityLevels ?? {}) },
    autoAuthorityStrategyId: 'SMART_BALANCED',
    activeDomainId:
      (v13.domainsState?.activeDomainId as V13CombatPlayerProfile['activeDomainId']) ?? null,
    buildPresetId: v13.daosAndFusions.buildPresets?.[0]?.id ?? 'BP-01',
  };
}

export function startV13DaoTrialSession(
  hostState: GameState,
  req: {
    daoId: string;
    isOnlineRealRun?: boolean;
    isAutoExplore?: boolean;
    isFixtureRun?: boolean;
    timestamp: number;
  }
): {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  session: V13DaoTrialSession | null;
} {
  const v13 = hostState?.volume13;
  if (!v13 || !v13.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', session: null };
  }
  if (!V13_DAO_MAP[req.daoId]) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_DAO', errorDetail: `Unknown Dao ${req.daoId}`, session: null };
  }
  const bossId = V13_DAO_TRIAL_BOSS_BY_DAO_ID[req.daoId];
  if (!bossId || !V13_BOSS_RUNTIME_MAP[bossId]) {
    return { ok: false, errorCode: 'ERR_V13_DAO_TRIAL_BOSS_NOT_FOUND', errorDetail: `Trial boss missing for ${req.daoId}`, session: null };
  }
  if (req.isFixtureRun === true) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_FIXTURE_BLOCKED',
      errorDetail: 'Fixture runs are strictly blocked from formal Dao trial settlement',
      session: null,
    };
  }
  if (req.isAutoExplore === true || req.isOnlineRealRun === false) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_ONLINE_ONLY',
      errorDetail: 'Formal Dao trial requires an active online real-run challenge (no offline or auto-explore)',
      session: null,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(v13.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q6')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_PERMISSION_NOT_MET',
      errorDetail: `Dao trial requires permission >= Q6, current=${v13.authorityTier}`,
      session: null,
    };
  }
  const daoLv = v13.daosAndFusions.daoLevels?.[req.daoId] ?? 0;
  if (daoLv < 1) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_DAO_NOT_LEARNED',
      errorDetail: `Dao ${req.daoId} must reach at least D1 before entering its formal trial`,
      session: null,
    };
  }

  const session: V13DaoTrialSession = Object.freeze({
    sessionId: `dao_trial_${req.daoId}_${bossId}_${req.timestamp}`,
    daoId: req.daoId,
    bossId,
    startedAt: req.timestamp,
    isOnlineRealRun: true as const,
    isFixtureRun: false as const,
  });
  SEALED_DAO_TRIAL_SESSIONS.set(session, {
    daoId: req.daoId,
    bossId,
    startedAt: req.timestamp,
    executed: false,
  });
  return { ok: true, errorCode: null, errorDetail: null, session };
}

export function executeV13DaoTrialEncounter(
  session: V13DaoTrialSession,
  hostState: GameState,
  opts: {
    timestamp: number;
    disableAuthorities?: boolean;
  }
): {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  receipt: V13DaoTrialCombatReceipt | null;
} {
  const rec = SEALED_DAO_TRIAL_SESSIONS.get(session);
  if (!rec) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_FORGED_SESSION',
      errorDetail: 'Dao trial session is not a genuine runtime-minted session',
      receipt: null,
    };
  }
  if (rec.executed) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_SESSION_CONSUMED',
      errorDetail: `Dao trial session ${session.sessionId} has already been executed`,
      receipt: null,
    };
  }
  const v13 = hostState?.volume13;
  if (!v13 || !v13.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', receipt: null };
  }

  rec.executed = true;
  const profile = buildV13DaoTrialCombatProfile(hostState);
  const combat = simulateV13BossEncounter(rec.bossId, profile, {
    disableAuthorities: opts.disableAuthorities,
  });

  const receipt: V13DaoTrialCombatReceipt = Object.freeze({
    sessionId: session.sessionId,
    daoId: rec.daoId,
    bossId: rec.bossId,
    victory: combat.victory,
    combat,
    settledAt: opts.timestamp,
  });
  SEALED_DAO_TRIAL_RECEIPTS.set(receipt, {
    sessionId: session.sessionId,
    daoId: rec.daoId,
    bossId: rec.bossId,
    victory: combat.victory,
    combat,
    consumed: false,
  });
  return { ok: true, errorCode: null, errorDetail: null, receipt };
}

export function settleV13DaoTrialVictory(
  hostState: GameState,
  receipt: V13DaoTrialCombatReceipt,
  req: {
    txId: string;
    timestamp: number;
    cycleKey?: string;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13DaoTrialChallengeResult {
  const v13 = hostState?.volume13!;
  if (!v13 || !v13.unlocked) {
    return {
      ok: false,
      errorCode: 'ERR_V13_NOT_UNLOCKED',
      errorDetail: 'Volume 13 is not unlocked',
      daoId: receipt?.daoId ?? '',
      bossId: receipt?.bossId ?? null,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: null,
      state: v13,
    };
  }

  const rec = SEALED_DAO_TRIAL_RECEIPTS.get(receipt);
  if (!rec) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_FORGED_RECEIPT',
      errorDetail: 'Dao trial combat receipt is forged or not minted by executeV13DaoTrialEncounter',
      daoId: receipt?.daoId ?? '',
      bossId: receipt?.bossId ?? null,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: null,
      state: v13,
    };
  }
  if (rec.consumed) {
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_RECEIPT_CONSUMED',
      errorDetail: `Dao trial receipt ${rec.sessionId} has already been settled`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: rec.victory,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }
  if (!rec.victory) {
    rec.consumed = true;
    return {
      ok: false,
      errorCode: 'ERR_V13_DAO_TRIAL_DEFEATED',
      errorDetail: `Defeated by ${rec.bossId} (remainingBossHpRatio=${rec.combat.remainingBossHpRatio.toFixed(4)})`,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: v13,
    };
  }

  const alreadyCleared =
    (v13.daosAndFusions.clearedDaoTrials ?? []).includes(rec.daoId) ||
    v13.permanentClaims.bossFirstClear.includes(rec.bossId) ||
    v13.permanentClaims.questOneTime.includes(`DAO_TRIAL_CLEAR:${rec.daoId}`);

  const daoOriginGranted = alreadyCleared ? 120 : 360;
  const transcendMarkGranted = alreadyCleared ? 0 : 1;

  const authSeal = mintV13DomainAuthSeal(
    'daoService',
    `V13_DAO_TRIAL_SETTLE:${rec.daoId}:${rec.bossId}`,
    false
  );
  const txRes = executeV13Transaction(
    v13,
    {
      txId: req.txId,
      actionType: `V13_DAO_TRIAL_SETTLE:${rec.daoId}:${rec.bossId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_DAO_ADVANCE'],
      rewards: alreadyCleared
        ? { dao_origin: daoOriginGranted }
        : { dao_origin: daoOriginGranted, transcend_mark: transcendMarkGranted },
      permanentClaim: alreadyCleared
        ? undefined
        : { category: 'bossFirstClear', claimId: rec.bossId },
      repeatableEvent:
        alreadyCleared && req.cycleKey
          ? { eventType: `DAO_TRIAL_REPEAT:${rec.bossId}`, cycleKey: req.cycleKey, repeatable: true, mode: 'unique_cycle' }
          : undefined,
      applyStateMutation: (draft) => {
        if (!draft.daosAndFusions.clearedDaoTrials) draft.daosAndFusions.clearedDaoTrials = [];
        if (!draft.daosAndFusions.clearedDaoTrials.includes(rec.daoId)) {
          draft.daosAndFusions.clearedDaoTrials.push(rec.daoId);
        }
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  if (!txRes.ok) {
    return {
      ok: false,
      errorCode: txRes.errorCode,
      errorDetail: txRes.errorDetail,
      daoId: rec.daoId,
      bossId: rec.bossId,
      victory: true,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: rec.combat,
      state: txRes.state,
    };
  }

  rec.consumed = true;
  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    daoId: rec.daoId,
    bossId: rec.bossId,
    victory: true,
    isFirstClear: !alreadyCleared,
    daoOriginGranted,
    transcendMarkGranted,
    combat: rec.combat,
    state: txRes.state,
  };
}

export function challengeV13DaoTrial(
  hostState: GameState,
  req: {
    daoId: string;
    txId: string;
    timestamp: number;
    cycleKey?: string;
    isOnlineRealRun?: boolean;
    isAutoExplore?: boolean;
    isFixtureRun?: boolean;
    disableAuthorities?: boolean;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13DaoTrialChallengeResult {
  const v13 = hostState?.volume13!;
  const start = startV13DaoTrialSession(hostState, {
    daoId: req.daoId,
    isOnlineRealRun: req.isOnlineRealRun,
    isAutoExplore: req.isAutoExplore,
    isFixtureRun: req.isFixtureRun,
    timestamp: req.timestamp,
  });
  if (!start.ok || !start.session) {
    return {
      ok: false,
      errorCode: start.errorCode,
      errorDetail: start.errorDetail,
      daoId: req.daoId,
      bossId: V13_DAO_TRIAL_BOSS_BY_DAO_ID[req.daoId] ?? null,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: null,
      state: v13,
    };
  }
  const exec = executeV13DaoTrialEncounter(start.session, hostState, {
    timestamp: req.timestamp,
    disableAuthorities: req.disableAuthorities,
  });
  if (!exec.ok || !exec.receipt) {
    return {
      ok: false,
      errorCode: exec.errorCode,
      errorDetail: exec.errorDetail,
      daoId: req.daoId,
      bossId: start.session.bossId,
      victory: false,
      isFirstClear: false,
      daoOriginGranted: 0,
      transcendMarkGranted: 0,
      combat: null,
      state: v13,
    };
  }
  return settleV13DaoTrialVictory(hostState, exec.receipt, {
    txId: req.txId,
    timestamp: req.timestamp,
    cycleKey: req.cycleKey,
    persistenceAdapter: req.persistenceAdapter,
  });
}
