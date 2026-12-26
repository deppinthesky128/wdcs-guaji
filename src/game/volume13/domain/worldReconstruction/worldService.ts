import type { GameState } from '../../../types';
import {
  V13_TX_REPLAY_LOG_LIMIT,
  type Volume13State,
  type V13WorldCompletionStage,
  type V13WorldEvolutionLevel,
  type V13WorldFiveIndicators,
} from '../../types';
import {
  V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
} from '../../economy/authority02FrozenRegistry';
import { V13_FORMAL_PAYMENT_LEDGER_LIMIT } from '../../economy/atomicPaymentService';
import type { V13CombatPlayerProfile } from '../../combat/types';
import { simulateV13BossEncounter, type V13BossEncounterResult } from '../../combat/bossEngine';
import { issueAuthoritativeV13Completion } from '../completionAuthority';
import {
  V13_SIX_RECONSTRUCTED_WORLDS,
  V13_WORLD_DEVELOPMENT_ACTIONS,
  V13_FROZEN_WORLD_STARTUP_COSTS_9,
  getWorldEvolutionUpgradeCost,
  V13_MAX_PASSIVE_YIELD_WORLDS,
  V13_HORIZONTAL_GROWTH_CURVES,
  computeBoundedHorizontalMultiplier,
  isOfficialWorldId,
  type V13WorldId,
  type V13WorldDevelopmentActionType,
} from './worldRegistry';
import { settlePassiveReconstructedWorlds } from './worldSettlementService';
import {
  evaluateOriginReconstructionReserve,
  type V13OriginReserveEvaluation,
} from './originReserveService';

function getIndicators(state: Volume13State, worldId: V13WorldId): V13WorldFiveIndicators {
  return (
    state.reconstructedWorlds.worldIndicators?.[worldId] ?? {
      stability: 0,
      prosperity: 0,
      daoIntegrity: 0,
      causalOrder: 0,
      lifeEvolution: 0,
    }
  );
}

export function computeWsStageFromIndicators(
  ind: V13WorldFiveIndicators,
  worldBossCleared: boolean
): V13WorldCompletionStage {
  const vals = [ind.stability, ind.prosperity, ind.daoIntegrity, ind.causalOrder, ind.lifeEvolution];
  const avg = vals.reduce((a, b) => a + b, 0) / 5;
  const all100 = vals.every((v) => v >= 100);
  // WP-12: Reaching 100 indicators alone NEVER auto-completes WS5; World Boss victory + D14 is strictly required!
  if (all100 && worldBossCleared) return 'WS5';
  if (avg >= 80) return 'WS4';
  if (avg >= 60) return 'WS3';
  if (avg >= 40) return 'WS2';
  if (avg >= 20) return 'WS1';
  return 'WS0';
}

export function canAccessWorldForReconstruction(state: Volume13State, worldId: V13WorldId): { allowed: boolean; reason: string } {
  if (!state.unlocked) return { allowed: false, reason: 'ERR_V13_NOT_UNLOCKED' };
  const def = V13_SIX_RECONSTRUCTED_WORLDS.find((w) => w.worldId === worldId)!;
  const hasQ12Full = state.authorityTier === 'Q12' && state.realmStage === 'T12';
  const hasGuardian = state.endingsAndAchievements.endingHistory.some(
    (e) => e === 'eternal_guardian' || e === 'END-01'
  );
  if (hasQ12Full) return { allowed: true, reason: 'Q12_FULL_ACCESS' };
  if (hasGuardian && def.guardianLimitedAccessible) {
    return { allowed: true, reason: 'GUARDIAN_LIMITED_ACCESS' };
  }
  return { allowed: false, reason: 'ERR_WORLD_RECONSTRUCTION_PERMISSION_REQUIRED' };
}

export interface V13WorldActionOpResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly worldId: string;
  readonly indicators: V13WorldFiveIndicators;
  readonly wsStage: V13WorldCompletionStage;
  readonly wlLevel: V13WorldEvolutionLevel;
  readonly state: Volume13State;
}

/**
 * WP-11 & WP-12: Execute one of the 5 distinct world development actions on a reconstructed world.
 */
export function performWorldDevelopmentAction(
  state: Volume13State,
  worldId: string,
  actionType: V13WorldDevelopmentActionType,
  opts: { txId: string; timestamp?: number }
): V13WorldActionOpResult {
  const emptyInd: V13WorldFiveIndicators = { stability: 0, prosperity: 0, daoIntegrity: 0, causalOrder: 0, lifeEvolution: 0 };
  const fail = (errorCode: string, ind = emptyInd): V13WorldActionOpResult => ({
    ok: false,
    errorCode,
    worldId,
    indicators: ind,
    wsStage: 'WS0',
    wlLevel: 0,
    state,
  });

  if (!isOfficialWorldId(worldId)) return fail('ERR_UNKNOWN_WORLD_ONLY_SIX_ALLOWED');
  const ind = getIndicators(state, worldId);
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return fail('ERR_DUPLICATE_TX_ID', ind);

  const access = canAccessWorldForReconstruction(state, worldId);
  if (!access.allowed) return fail(access.reason, ind);

  const spec = V13_WORLD_DEVELOPMENT_ACTIONS.find((a) => a.actionType === actionType);
  if (!spec) return fail('ERR_UNKNOWN_WORLD_ACTION', ind);
  if (spec.daoOriginCost < 0 || spec.primalSourceCost < 0) return fail('ERR_NEGATIVE_COST_PROHIBITED', ind);

  if (ind[spec.targetIndicator] >= 100) {
    return fail('ERR_WORLD_INDICATOR_ALREADY_MAX_100', ind);
  }
  if (
    state.currencies.dao_origin < spec.daoOriginCost ||
    state.currencies.primal_source < spec.primalSourceCost
  ) {
    return fail('ERR_INSUFFICIENT_WORLD_ACTION_CURRENCY', ind);
  }

  const nextInd: V13WorldFiveIndicators = {
    ...ind,
    [spec.targetIndicator]: Math.min(100, ind[spec.targetIndicator] + spec.indicatorGain),
  };
  const bossCleared = Boolean(state.reconstructedWorlds.worldBossClearedIds?.includes(worldId));
  const nextWs = computeWsStageFromIndicators(nextInd, bossCleared);
  const existingWorld = state.reconstructedWorlds.worlds[worldId];
  const curWl: V13WorldEvolutionLevel = existingWorld?.worldEvolutionLevel ?? 0;

  // Permanent milestone deduplication key (e.g. RW01:stability:100)
  const milestoneKey = `${worldId}:${spec.targetIndicator}:${nextInd[spec.targetIndicator]}`;
  const prevKeys = state.reconstructedWorlds.permanentActionRewardKeys ?? [];
  const grantMilestoneMerit = nextInd[spec.targetIndicator] === 100 && !prevKeys.includes(milestoneKey);
  const ts = opts.timestamp ?? Date.now();

  const prevHg = state.endingsAndAchievements.horizontalGrowth ?? {
    daoMastery: 0,
    authorityMastery: 0,
    worldExperience: 0,
    reconstructionMerit: 0,
    longevityFoundation: 0,
  };

  const nextState: Volume13State = {
    ...state,
    stateRevision: state.stateRevision + 1,
    currencies: {
      ...state.currencies,
      dao_origin: state.currencies.dao_origin - spec.daoOriginCost,
      primal_source: state.currencies.primal_source - spec.primalSourceCost,
    },
    reconstructedWorlds: {
      ...state.reconstructedWorlds,
      worlds: {
        ...state.reconstructedWorlds.worlds,
        [worldId]: {
          worldId,
          completionStage: nextWs,
          worldEvolutionLevel: curWl,
          role: existingWorld?.role ?? 'active',
          fiveDimMetrics: {
            spiritDensity: nextInd.stability,
            lawStability: nextInd.daoIntegrity,
            timeFlow: nextInd.prosperity,
            karmaHarmony: nextInd.causalOrder,
            originResonance: nextInd.lifeEvolution,
          },
        },
      },
      worldIndicators: {
        ...(state.reconstructedWorlds.worldIndicators ?? {}),
        [worldId]: nextInd,
      },
      permanentActionRewardKeys: grantMilestoneMerit ? [...prevKeys, milestoneKey] : prevKeys,
    },
    endingsAndAchievements: {
      ...state.endingsAndAchievements,
      horizontalGrowth: grantMilestoneMerit
        ? { ...prevHg, reconstructionMerit: prevHg.reconstructionMerit + 10 }
        : prevHg,
    },
    txReplayLog: [
      ...state.txReplayLog,
      { txId: opts.txId, actionType: `WORLD_ACT_${worldId}_${actionType}`, timestamp: ts, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  return { ok: true, worldId, indicators: nextInd, wsStage: nextWs, wlLevel: curWl, state: nextState };
}

export interface V13WorldBossClearResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly worldId: string;
  readonly victory: boolean;
  readonly d14Issued: boolean;
  readonly d14CompletionId: string | null;
  readonly ws5Completed: boolean;
  readonly wl1Unlocked: boolean;
  readonly exclusiveTechniqueGranted: string | null;
  readonly combatResult: V13BossEncounterResult | null;
  readonly state: Volume13State;
}

/**
 * WP-12 & WP-14: Challenge World Boss at WS4+ -> real combat -> D14 completion ->
 * if all 5 indicators === 100, atomically complete WS5, unlock WL1, and grant world-exclusive technique (idempotent!).
 */
export function challengeWorldBossAndCompleteWs5(
  state: Volume13State,
  worldId: string,
  profile: V13CombatPlayerProfile,
  opts: { txId: string; timestamp?: number }
): V13WorldBossClearResult {
  const fail = (errorCode: string, combatResult: V13BossEncounterResult | null = null): V13WorldBossClearResult => ({
    ok: false,
    errorCode,
    worldId,
    victory: false,
    d14Issued: false,
    d14CompletionId: null,
    ws5Completed: false,
    wl1Unlocked: false,
    exclusiveTechniqueGranted: null,
    combatResult,
    state,
  });

  if (!isOfficialWorldId(worldId)) return fail('ERR_UNKNOWN_WORLD_ONLY_SIX_ALLOWED');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return fail('ERR_DUPLICATE_TX_ID');
  const access = canAccessWorldForReconstruction(state, worldId);
  if (!access.allowed) return fail(access.reason);

  const ind = getIndicators(state, worldId);
  const preStage = computeWsStageFromIndicators(ind, false);
  if (preStage !== 'WS4') {
    return fail('ERR_WORLD_BOSS_REQUIRES_WS4');
  }

  const def = V13_SIX_RECONSTRUCTED_WORLDS.find((w) => w.worldId === worldId)!;
  const combatResult = simulateV13BossEncounter(def.bossId, profile, { maxDurationSec: 900 });
  if (!combatResult.victory) {
    return fail('ERR_WORLD_BOSS_DEFEATED', combatResult);
  }

  const ts = opts.timestamp ?? Date.now();
  const alreadyFirstReconstructed = state.permanentClaims.worldFirstReconstruct.includes(worldId);

  let working = state;
  let d14Issued = false;
  let d14CompletionId: string | null = null;
  const eventId = `EV_WORLD_BOSS_${worldId}`;
  if (!state.completionRecords?.[eventId]) {
    const compId = `comp_wb_${worldId}_${opts.txId}`;
    const compRes = issueAuthoritativeV13Completion(state, {
      eventId,
      completionId: compId,
      sourceSystem: 'TRIAL_COMBAT_FUTURE',
      sourceContentId: worldId,
      expectedMapId: state.worldExploration.currentMapId ?? 'XIII-32',
      requiredPermission: state.authorityTier,
      contentOpenStatus: 'OPEN',
      expectedSaveRevision: state.stateRevision,
      txId: `${opts.txId}_d14`,
      timestamp: ts,
      bossId: def.bossId,
      bossVictoryVerified: true,
      challengeInstanceId: `wb_${worldId}_${opts.txId}`,
    });
    if (!compRes.ok) {
      return fail(compRes.errorCode ?? 'ERR_WORLD_BOSS_D14_FAILED', combatResult);
    }
    working = compRes.state;
    d14Issued = Boolean(working.completionRecords?.[eventId]?.completionId === compId);
    d14CompletionId = d14Issued ? compId : null;
  }

  const all100 =
    ind.stability >= 100 &&
    ind.prosperity >= 100 &&
    ind.daoIntegrity >= 100 &&
    ind.causalOrder >= 100 &&
    ind.lifeEvolution >= 100;

  const ws5Completed = all100;
  const prevWl = working.reconstructedWorlds.worlds[worldId]?.worldEvolutionLevel ?? 0;
  const nextWl: V13WorldEvolutionLevel = ws5Completed ? (Math.max(1, prevWl) as V13WorldEvolutionLevel) : prevWl;
  const wl1Unlocked = ws5Completed && prevWl === 0;

  const prevTechs = working.reconstructedWorlds.claimedWorldTechniqueIds ?? [];
  const grantTech = ws5Completed && !alreadyFirstReconstructed && !prevTechs.includes(def.exclusiveTechniqueId);
  const nextTechs = grantTech ? [...prevTechs, def.exclusiveTechniqueId] : prevTechs;

  const nextState: Volume13State = {
    ...working,
    stateRevision: working.stateRevision + 1,
    permanentClaims: {
      ...working.permanentClaims,
      bossFirstClear: Array.from(new Set([...working.permanentClaims.bossFirstClear, worldId])),
      firstClearClaims: Array.from(new Set([...(working.permanentClaims.firstClearClaims ?? []), worldId])),
      worldFirstReconstruct: ws5Completed
        ? Array.from(new Set([...working.permanentClaims.worldFirstReconstruct, worldId]))
        : working.permanentClaims.worldFirstReconstruct,
    },
    reconstructedWorlds: {
      ...working.reconstructedWorlds,
      worlds: {
        ...working.reconstructedWorlds.worlds,
        [worldId]: {
          worldId,
          completionStage: ws5Completed ? 'WS5' : 'WS4',
          worldEvolutionLevel: nextWl,
          role: working.reconstructedWorlds.worlds[worldId]?.role ?? 'inactive',
          fiveDimMetrics: {
            spiritDensity: ind.stability,
            lawStability: ind.daoIntegrity,
            timeFlow: ind.prosperity,
            karmaHarmony: ind.causalOrder,
            originResonance: ind.lifeEvolution,
          },
        },
      },
      worldBossClearedIds: Array.from(new Set([...(working.reconstructedWorlds.worldBossClearedIds ?? []), worldId])),
      claimedWorldTechniqueIds: nextTechs,
    },
    txReplayLog: [
      ...working.txReplayLog,
      { txId: opts.txId, actionType: `WORLD_BOSS_CLEAR_${worldId}`, timestamp: ts, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  return {
    ok: true,
    worldId,
    victory: true,
    d14Issued,
    d14CompletionId,
    ws5Completed,
    wl1Unlocked,
    exclusiveTechniqueGranted: grantTech ? def.exclusiveTechniqueId : null,
    combatResult,
    state: nextState,
  };
}

export interface V13WorldStartupPayResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly worldId: string;
  readonly paid: Readonly<Partial<Volume13State['currencies']>>;
  readonly copperFeePaid: number;
  readonly remainingCopperBalance?: number;
  readonly reserveBlock?: V13OriginReserveEvaluation;
  readonly state: Volume13State;
}

/**
 * D122 & D124: Atomic world startup payment (frozen 9-resource cost + copper fee).
 * Enforces V13_ORIGIN_RECONSTRUCTION_RESERVE on RW01..RW05 while exempting RW06's own startup.
 * Once RW06 startup is paid, worldStartupPaidIds includes 'RW06' and the reserve guard is automatically lifted.
 */
export function payWorldStartupCost(
  state: Volume13State,
  worldId: string,
  opts: { txId: string; timestamp?: number; hostCopperBalance?: number; hostState?: GameState }
): V13WorldStartupPayResult {
  const effectiveCopperBalance =
    opts.hostState !== undefined ? opts.hostState.copper : opts.hostCopperBalance;
  const fail = (errorCode: string, reserveBlock?: V13OriginReserveEvaluation): V13WorldStartupPayResult => ({
    ok: false,
    errorCode,
    worldId,
    paid: {},
    copperFeePaid: 0,
    remainingCopperBalance: effectiveCopperBalance,
    reserveBlock,
    state,
  });

  if (!isOfficialWorldId(worldId)) return fail('ERR_UNKNOWN_WORLD_ONLY_SIX_ALLOWED');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return fail('ERR_DUPLICATE_TX_ID');
  if (state.reconstructedWorlds.worldStartupPaidIds?.includes(worldId)) {
    return fail('ERR_WORLD_STARTUP_ALREADY_PAID');
  }
  const access = canAccessWorldForReconstruction(state, worldId);
  if (!access.allowed) return fail(access.reason);

  const spec = V13_FROZEN_WORLD_STARTUP_COSTS_9[worldId];
  if (typeof effectiveCopperBalance === 'number' && effectiveCopperBalance < spec.copperFee) {
    return fail('ERR_INSUFFICIENT_COPPER_FEE');
  }

  const nextCurrencies = { ...state.currencies };
  for (const [k, v] of Object.entries(spec.currencies) as [keyof Volume13State['currencies'], number][]) {
    if (typeof v !== 'number' || v < 0) return fail('ERR_INVALID_STARTUP_COST');
    if ((nextCurrencies[k] ?? 0) < v) return fail('ERR_INSUFFICIENT_WORLD_STARTUP_CURRENCY');
    nextCurrencies[k] = (nextCurrencies[k] ?? 0) - v;
  }

  const reserveEval = evaluateOriginReconstructionReserve(state, spec.currencies, {
    category: worldId === 'RW06' ? 'RW06_STARTUP' : 'WORLD_STARTUP_OTHER',
    targetWorldId: worldId,
    actionType: `WORLD_STARTUP_COST_${worldId}`,
  });
  if (!reserveEval.allowed) {
    return fail(reserveEval.errorCode!, reserveEval);
  }

  const ts = opts.timestamp ?? Date.now();
  const prevPaidIds = state.reconstructedWorlds.worldStartupPaidIds ?? [];
  const prevLedger = state.reconstructedWorlds.worldPaymentLedger ?? [];
  const copperBefore = typeof effectiveCopperBalance === 'number' ? effectiveCopperBalance : 0;
  const copperAfter = typeof effectiveCopperBalance === 'number' ? effectiveCopperBalance - spec.copperFee : 0;
  const formalLedger = [
    ...(state.economicPaymentLedger ?? []),
    {
      transactionId: opts.txId,
      timestampMs: ts,
      saveSlotId: 'active',
      actionId: `WORLD_STARTUP_COST_${worldId}`,
      productionConfigId: `WORLD_STARTUP:${worldId}`,
      fromLevel: 0,
      targetLevel: 1,
      costAll9: {
        dao_origin: spec.currencies.dao_origin ?? 0,
        primal_source: spec.currencies.primal_source ?? 0,
        time_crystal: spec.currencies.time_crystal ?? 0,
        karma_shard: spec.currencies.karma_shard ?? 0,
        void_essence: spec.currencies.void_essence ?? 0,
        true_self_mark: spec.currencies.true_self_mark ?? 0,
        world_heart: spec.currencies.world_heart ?? 0,
        transcend_mark: spec.currencies.transcend_mark ?? 0,
        copper: spec.copperFee,
      },
      balanceBefore: { ...state.currencies, copper: copperBefore },
      balanceAfter: { ...nextCurrencies, copper: copperAfter },
      stateRevision: state.stateRevision + 1,
      callChain: 'worldService.payWorldStartupCost',
      authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
    },
  ].slice(-V13_FORMAL_PAYMENT_LEDGER_LIMIT);
  const nextState: Volume13State = {
    ...state,
    stateRevision: state.stateRevision + 1,
    economicAuthorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
    economicPaymentLedger: formalLedger,
    currencies: nextCurrencies,
    reconstructedWorlds: {
      ...state.reconstructedWorlds,
      worldStartupPaidIds: Array.from(new Set([...prevPaidIds, worldId])),
      worldPaymentLedger: [
        ...prevLedger,
        {
          txId: opts.txId,
          worldId,
          kind: 'WORLD_STARTUP' as const,
          paidCurrencies: { ...spec.currencies },
          copperFeePaid: spec.copperFee,
          timestamp: ts,
          verifiable: true as const,
        },
      ].slice(-V13_FORMAL_PAYMENT_LEDGER_LIMIT),
    },
    txReplayLog: [
      ...state.txReplayLog,
      { txId: opts.txId, actionType: `WORLD_STARTUP_COST_${worldId}`, timestamp: ts, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  if (opts.hostState) {
    opts.hostState.copper = copperAfter;
    opts.hostState.volume13 = nextState;
  }

  return {
    ok: true,
    worldId,
    paid: spec.currencies,
    copperFeePaid: spec.copperFee,
    remainingCopperBalance:
      typeof effectiveCopperBalance === 'number' ? copperAfter : undefined,
    state: nextState,
  };
}

/**
 * WP-13 & D123 & D124: Upgrade World Evolution Level (WL1 -> WL10) using deterministic 54-row frozen table.
 * Always settles pending passive yield at the OLD multiplier BEFORE applying the new WL!
 */
export function upgradeWorldEvolutionLevel(
  state: Volume13State,
  worldId: string,
  opts: { txId: string; nowMs: number; hostCopperBalance?: number; hostState?: GameState }
): {
  ok: boolean;
  errorCode?: string;
  newWl: V13WorldEvolutionLevel;
  copperFeePaid?: number;
  remainingCopperBalance?: number;
  reserveBlock?: V13OriginReserveEvaluation;
  state: Volume13State;
} {
  const effectiveCopperBalance =
    opts.hostState !== undefined ? opts.hostState.copper : opts.hostCopperBalance;
  const curWorld = state.reconstructedWorlds.worlds[worldId];
  const curWl: V13WorldEvolutionLevel = curWorld?.worldEvolutionLevel ?? 0;
  const fail = (errorCode: string, reserveBlock?: V13OriginReserveEvaluation) => ({
    ok: false,
    errorCode,
    newWl: curWl,
    copperFeePaid: 0,
    remainingCopperBalance: effectiveCopperBalance,
    reserveBlock,
    state,
  });

  if (!isOfficialWorldId(worldId)) return fail('ERR_UNKNOWN_WORLD_ONLY_SIX_ALLOWED');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return fail('ERR_DUPLICATE_TX_ID');
  if (!curWorld || curWorld.completionStage !== 'WS5' || curWl < 1) return fail('ERR_WL_REQUIRES_WS5_AND_WL1');
  if (curWl >= 10) return fail('ERR_WL_ALREADY_MAX_10');

  // Settle OLD multiplier interval first if world is currently passive (no retroactive upgrade multiplier!)
  let working = state;
  if ((state.reconstructedWorlds.passiveWorldIds ?? []).includes(worldId)) {
    const settleRes = settlePassiveReconstructedWorlds(state, opts.nowMs, {
      txId: `${opts.txId}_pre_upgrade_settle`,
      worldIds: [worldId],
      claimToInventory: true,
    });
    if (!settleRes.ok) return fail(settleRes.errorCode ?? 'ERR_PRE_UPGRADE_SETTLE_FAILED');
    working = settleRes.state;
  }

  const targetWl = (curWl + 1) as 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;
  const cost = getWorldEvolutionUpgradeCost(worldId, targetWl);
  if (typeof effectiveCopperBalance === 'number' && effectiveCopperBalance < cost.copperFee) {
    return fail('ERR_INSUFFICIENT_COPPER_FEE');
  }
  if (
    working.currencies.dao_origin < cost.daoOrigin ||
    working.currencies.primal_source < cost.primalSource ||
    working.currencies.time_crystal < cost.timeCrystal ||
    working.currencies.karma_shard < cost.karmaShard ||
    working.currencies.void_essence < cost.voidEssence ||
    working.currencies.true_self_mark < cost.trueSelfMark ||
    working.currencies.world_heart < cost.worldHeart ||
    working.currencies.transcend_mark < cost.transcendMark
  ) {
    return fail('ERR_INSUFFICIENT_WL_UPGRADE_CURRENCY');
  }

  const spendMap: Partial<Volume13State['currencies']> = {
    dao_origin: cost.daoOrigin,
    primal_source: cost.primalSource,
    time_crystal: cost.timeCrystal,
    karma_shard: cost.karmaShard,
    void_essence: cost.voidEssence,
    true_self_mark: cost.trueSelfMark,
    world_heart: cost.worldHeart,
    transcend_mark: cost.transcendMark,
  };
  const reserveEval = evaluateOriginReconstructionReserve(working, spendMap, {
    category: 'WORLD_EVOLUTION',
    targetWorldId: worldId,
    actionType: `WORLD_WL_UPGRADE_${worldId}_WL${targetWl}`,
  });
  if (!reserveEval.allowed) {
    return fail(reserveEval.errorCode!, reserveEval);
  }

  const prevLedger = working.reconstructedWorlds.worldPaymentLedger ?? [];
  const nextCurrencies = {
    ...working.currencies,
    dao_origin: working.currencies.dao_origin - cost.daoOrigin,
    primal_source: working.currencies.primal_source - cost.primalSource,
    time_crystal: working.currencies.time_crystal - cost.timeCrystal,
    karma_shard: working.currencies.karma_shard - cost.karmaShard,
    void_essence: working.currencies.void_essence - cost.voidEssence,
    true_self_mark: working.currencies.true_self_mark - cost.trueSelfMark,
    world_heart: working.currencies.world_heart - cost.worldHeart,
    transcend_mark: working.currencies.transcend_mark - cost.transcendMark,
  };
  const copperBefore = typeof effectiveCopperBalance === 'number' ? effectiveCopperBalance : 0;
  const copperAfter = typeof effectiveCopperBalance === 'number' ? effectiveCopperBalance - cost.copperFee : 0;
  const formalLedger = [
    ...(working.economicPaymentLedger ?? []),
    {
      transactionId: opts.txId,
      timestampMs: opts.nowMs,
      saveSlotId: 'active',
      actionId: `WORLD_WL_UPGRADE_${worldId}_WL${targetWl}`,
      productionConfigId: `WORLD_EVO:${worldId}:WL${targetWl}`,
      fromLevel: curWl,
      targetLevel: targetWl,
      costAll9: {
        dao_origin: cost.daoOrigin,
        primal_source: cost.primalSource,
        time_crystal: cost.timeCrystal,
        karma_shard: cost.karmaShard,
        void_essence: cost.voidEssence,
        true_self_mark: cost.trueSelfMark,
        world_heart: cost.worldHeart,
        transcend_mark: cost.transcendMark,
        copper: cost.copperFee,
      },
      balanceBefore: { ...working.currencies, copper: copperBefore },
      balanceAfter: { ...nextCurrencies, copper: copperAfter },
      stateRevision: working.stateRevision + 1,
      callChain: 'worldService.upgradeWorldEvolutionLevel',
      authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
    },
  ].slice(-V13_FORMAL_PAYMENT_LEDGER_LIMIT);
  const nextState: Volume13State = {
    ...working,
    stateRevision: working.stateRevision + 1,
    economicAuthorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
    economicPaymentLedger: formalLedger,
    currencies: nextCurrencies,
    reconstructedWorlds: {
      ...working.reconstructedWorlds,
      worlds: {
        ...working.reconstructedWorlds.worlds,
        [worldId]: {
          ...working.reconstructedWorlds.worlds[worldId],
          worldEvolutionLevel: targetWl,
        },
      },
      worldPaymentLedger: [
        ...prevLedger,
        {
          txId: opts.txId,
          worldId,
          kind: 'WORLD_EVOLUTION' as const,
          targetWl,
          paidCurrencies: spendMap,
          copperFeePaid: cost.copperFee,
          timestamp: opts.nowMs,
          verifiable: true as const,
        },
      ].slice(-V13_FORMAL_PAYMENT_LEDGER_LIMIT),
    },
    txReplayLog: [
      ...working.txReplayLog,
      { txId: opts.txId, actionType: `WORLD_WL_UPGRADE_${worldId}_WL${targetWl}`, timestamp: opts.nowMs, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  if (opts.hostState) {
    opts.hostState.copper = copperAfter;
    opts.hostState.volume13 = nextState;
  }

  return {
    ok: true,
    newWl: targetWl,
    copperFeePaid: cost.copperFee,
    remainingCopperBalance:
      typeof effectiveCopperBalance === 'number' ? copperAfter : undefined,
    state: nextState,
  };
}

/**
 * WP-15: Set active reconstruction world (max 1) and passive yield worlds (max 3).
 * Settles old passive state before switching; blocks 4th passive world; prevents double yield.
 */
export function setActiveReconstructionWorld(
  state: Volume13State,
  worldId: V13WorldId | null
): { ok: boolean; errorCode?: string; state: Volume13State } {
  if (!state.unlocked) return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', state };
  if (worldId !== null) {
    const access = canAccessWorldForReconstruction(state, worldId);
    if (!access.allowed) return { ok: false, errorCode: access.reason, state };
  }
  return {
    ok: true,
    state: {
      ...state,
      stateRevision: state.stateRevision + 1,
      reconstructedWorlds: {
        ...state.reconstructedWorlds,
        activeWorldId: worldId,
      },
    },
  };
}

export function setPassiveYieldWorldSlots(
  state: Volume13State,
  targetPassiveIds: readonly string[],
  opts: { nowMs: number; txId: string }
): { ok: boolean; errorCode?: string; passiveWorldIds: readonly string[]; state: Volume13State } {
  const curPassive = state.reconstructedWorlds.passiveWorldIds ?? [];
  const fail = (errorCode: string) => ({ ok: false, errorCode, passiveWorldIds: curPassive, state });

  if (!state.unlocked) return fail('ERR_V13_NOT_UNLOCKED');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return fail('ERR_DUPLICATE_TX_ID');

  const uniqueIds = Array.from(new Set(targetPassiveIds));
  if (uniqueIds.length > V13_MAX_PASSIVE_YIELD_WORLDS) {
    return fail('ERR_WORLD_PASSIVE_MAX_3_EXCEEDED');
  }
  for (const wid of uniqueIds) {
    if (!isOfficialWorldId(wid)) return fail('ERR_UNKNOWN_WORLD_ONLY_SIX_ALLOWED');
    const w = state.reconstructedWorlds.worlds[wid];
    if (!w || w.completionStage !== 'WS5' || w.worldEvolutionLevel < 1) {
      return fail('ERR_WORLD_NOT_QUALIFIED_FOR_PASSIVE_YIELD');
    }
  }

  // Settle existing passive worlds BEFORE switching slots (zero time double-counting!)
  let working = state;
  if (curPassive.length > 0) {
    const settleRes = settlePassiveReconstructedWorlds(state, opts.nowMs, {
      txId: `${opts.txId}_pre_switch_settle`,
      claimToInventory: true,
    });
    if (!settleRes.ok) return fail(settleRes.errorCode ?? 'ERR_PRE_SWITCH_SETTLE_FAILED');
    working = settleRes.state;
  }

  // D113: Initialize cursor at nowMs for any newly activated passive world (zero retroactive pre-activation yield),
  // while strictly preserving previously accumulated millisecond remainders & pending warehouse items across switches!
  const nextCursors = { ...(working.reconstructedWorlds.worldCursors ?? {}) };
  for (const wid of uniqueIds) {
    if (!curPassive.includes(wid)) {
      const prevCursor = nextCursors[wid];
      nextCursors[wid] = {
        lastSettledAt: opts.nowMs,
        accumulatedHours: prevCursor?.accumulatedHours ?? 0,
        remainderMs: prevCursor?.remainderMs ?? 0,
        ...(prevCursor?.remainderMsByCurrency
          ? { remainderMsByCurrency: { ...prevCursor.remainderMsByCurrency } }
          : {}),
        warehousePending: { ...(prevCursor?.warehousePending ?? {}) },
      };
    }
  }

  const nextState: Volume13State = {
    ...working,
    stateRevision: working.stateRevision + 1,
    reconstructedWorlds: {
      ...working.reconstructedWorlds,
      passiveWorldIds: uniqueIds,
      worldCursors: nextCursors,
    },
    txReplayLog: [
      ...working.txReplayLog,
      { txId: opts.txId, actionType: 'WORLD_PASSIVE_SLOTS_UPDATE', timestamp: opts.nowMs, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  return { ok: true, passiveWorldIds: uniqueIds, state: nextState };
}

export function evaluateHorizontalGrowthMultipliers(state: Volume13State): Readonly<Record<string, number>> {
  const hg = state.endingsAndAchievements.horizontalGrowth ?? {
    daoMastery: 0,
    authorityMastery: 0,
    worldExperience: 0,
    reconstructionMerit: 0,
    longevityFoundation: 0,
  };
  const out: Record<string, number> = {};
  for (const c of V13_HORIZONTAL_GROWTH_CURVES) {
    out[c.metric] = computeBoundedHorizontalMultiplier(c.C, c.K, hg[c.metric] ?? 0);
  }
  return Object.freeze(out);
}
