import type { GameState } from '../../types';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13Currencies,
  type V13PermissionLevel,
  type V13PersistenceAdapter,
  type V13RealmStage,
  type Volume13State,
} from '../types';
import { executeV13Transaction } from '../transactions/txEngine';
import {
  isValidV13TestFixtureSeal,
  mintV13DomainAuthSeal,
  type V13TestFixtureSeal,
} from './authorityToken';
import { getNextStageDaoExpRequirement } from './daoExpService';
import { V13_MAIN_OFFLINE_CAP_MS } from './realmConfig';

/**
 * WP-04 (P1-02): Strict 24-hour (86,400s / 86,400,000ms) normal idle offline cap.
 * NEVER 72 hours (72h belongs exclusively to future IMPL-4 reconstructed world warehouses).
 */
export const V13_MAIN_OFFLINE_CAP_SEC = 86_400;
export const V13_IDLE_SETTLEMENT_SOURCE_KEY = 'V13_MAIN_IDLE_SETTLEMENT';
const MS_PER_HOUR = 3_600_000;

export interface V13AuthorizedSettlementSourceDef {
  readonly sourceId: string;
  readonly mapId: string;
  readonly minStage: V13RealmStage;
  readonly minPermission: V13PermissionLevel;
  readonly daoExpPerHour: bigint;
  readonly hourlyRewards: Partial<V13Currencies>;
  readonly openStatus: 'OPEN_IN_IMPL1' | 'PENDING_CONTENT';
  readonly allowOnline: true;
  readonly allowOffline: true;
  readonly description: string;
}

/**
 * WP-04 (P1-02): Authoritative registered settlement source table.
 * Formal map sources are PENDING_CONTENT in IMPL-1-R1 (closed to formal players until IMPL-2+);
 * isolated tests with a Symbol-sealed V13TestFixtureSeal can verify exact conservation & cap rules.
 */
export const V13_AUTHORIZED_SETTLEMENT_SOURCES: Readonly<Record<string, V13AuthorizedSettlementSourceDef>> =
  Object.freeze({
    SRC_MAP_XIII_01_IDLE: {
      sourceId: 'SRC_MAP_XIII_01_IDLE',
      mapId: 'XIII-01',
      minStage: 'T00',
      minPermission: 'Q0',
      daoExpPerHour: 1_000_000n,
      hourlyRewards: { dao_origin: 10, primal_source: 1 },
      openStatus: 'PENDING_CONTENT',
      allowOnline: true,
      allowOffline: true,
      description: '第一篇XIII-01基础挂机收益来源（IMPL-2开放）',
    },
    SRC_MAP_XIII_05_IDLE: {
      sourceId: 'SRC_MAP_XIII_05_IDLE',
      mapId: 'XIII-05',
      minStage: 'T01',
      minPermission: 'Q2',
      daoExpPerHour: 1_200_000n,
      hourlyRewards: { dao_origin: 14, primal_source: 2 },
      openStatus: 'PENDING_CONTENT',
      allowOnline: true,
      allowOffline: true,
      description: '第二篇XIII-05岁月星域挂机收益来源（IMPL-2开放）',
    },
    SRC_MAP_XIII_13_IDLE: {
      sourceId: 'SRC_MAP_XIII_13_IDLE',
      mapId: 'XIII-13',
      minStage: 'T04',
      minPermission: 'Q6',
      daoExpPerHour: 1_500_000n,
      hourlyRewards: { dao_origin: 20, primal_source: 3 },
      openStatus: 'PENDING_CONTENT',
      allowOnline: true,
      allowOffline: true,
      description: '第四篇XIII-13大道界域挂机收益来源（IMPL-2开放）',
    },
  });

export interface V13SettlementRequest {
  mode: 'online' | 'offline';
  sourceId: string;
  currentMapId: string;
  windowStartMs: number;
  windowEndMs: number;
  txId: string;
  timestamp: number;
  /** Simulated time flag — strictly rejected on formal online/offline production calls */
  simulatedTimeMode?: boolean;
  /** Forbidden auto-action inside idle settlement — strictly rejected */
  requestedAutoAction?: 'AUTO_BREAKTHROUGH' | 'AUTO_PROOF_CLAIM' | 'AUTO_BOSS_KILL' | 'WORLD_72H_OUTPUT' | 'AUTO_ENTRY' | 'AUTO_Q11' | 'AUTO_Q12';
  /** Forbidden caller-supplied overrides — explicitly rejected if provided! */
  daoExpPerHour?: bigint;
  hourlyRewards?: Partial<V13Currencies>;
  extraMultiplier?: number;
  persistenceAdapter?: V13PersistenceAdapter;
  isTestFixtureContext?: boolean;
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13SettlementResult {
  ok: boolean;
  skippedInactive: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  effectiveDurationMs: number;
  daoExpGranted: string;
  materialsGranted: Partial<V13Currencies>;
  volume13State: Volume13State | undefined;
}

/**
 * WP-04 (P1-02): Authorized online/offline settlement service.
 * - Rates are derived strictly from V13_AUTHORIZED_SETTLEMENT_SOURCES (never caller-supplied).
 * - Enforces 24h (86,400,000ms) offline cap (never 72h).
 * - Rejects simulatedTimeMode bypass, unopened sources for formal players, clock rollback,
 *   and overlapping double settlement.
 * - Conserves exact fractional DaoExp & material remainders across arbitrary segmentation
 *   (e.g., 30m + 30m === 60m, 10m * 6 === 60m) with zero loss and zero duplication.
 */
export function settleV13OnlineOrOffline(
  hostState: GameState,
  req: V13SettlementRequest
): V13SettlementResult {
  const v13 = hostState.volume13;
  if (!v13 || v13.unlocked !== true) {
    return {
      ok: true,
      skippedInactive: true,
      errorCode: null,
      errorDetail: null,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  // Reject caller-supplied rate overrides
  if (req.daoExpPerHour !== undefined) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_CALLER_DAO_EXP_RATE_FORBIDDEN',
      errorDetail: 'Callers cannot specify daoExpPerHour; rates must come from V13_AUTHORIZED_SETTLEMENT_SOURCES',
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }
  if (req.hourlyRewards !== undefined) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_CALLER_MATERIAL_RATE_FORBIDDEN',
      errorDetail: 'Callers cannot specify hourlyRewards; rates must come from V13_AUTHORIZED_SETTLEMENT_SOURCES',
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }
  if (req.extraMultiplier !== undefined && req.extraMultiplier !== 1) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_CALLER_MULTIPLIER_FORBIDDEN',
      errorDetail: 'Callers cannot inject arbitrary extraMultiplier into formal settlement',
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  // Reject forbidden auto-actions during settlement (offline/online idle NEVER auto-breaks through or claims proofs/bosses)
  if (req.requestedAutoAction) {
    const isWorld72 = req.requestedAutoAction === 'WORLD_72H_OUTPUT';
    return {
      ok: false,
      skippedInactive: false,
      errorCode: isWorld72 ? 'ERR_V13_WORLD_OUTPUT_NOT_OPEN_IN_IMPL1' : 'ERR_V13_SETTLEMENT_AUTO_ACTION_FORBIDDEN',
      errorDetail: `Auto action ${req.requestedAutoAction} is forbidden during idle settlement`,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  // Reject simulated time mode bypassing formal online/offline authority
  if (req.simulatedTimeMode === true) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_SIMULATED_TIME_BYPASS_FORBIDDEN',
      errorDetail: 'Simulated time mode cannot bypass formal online/offline settlement authority',
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  // Reject plain boolean fixture bypass
  const hasValidSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  if (req.isTestFixtureContext === true && !hasValidSeal) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_PLAIN_BOOLEAN_FIXTURE_FORBIDDEN',
      errorDetail: 'Plain boolean isTestFixtureContext cannot authorize unopened settlement sources',
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  // Lookup registered settlement source
  const sourceDef = V13_AUTHORIZED_SETTLEMENT_SOURCES[req.sourceId];
  if (!sourceDef) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_UNKNOWN_SETTLEMENT_SOURCE',
      errorDetail: `Settlement source ${req.sourceId} is not registered`,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  if (sourceDef.openStatus === 'PENDING_CONTENT' && !hasValidSeal) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_SETTLEMENT_SOURCE_NOT_OPEN',
      errorDetail: `Settlement source ${req.sourceId} (${sourceDef.mapId}) is PENDING_CONTENT and closed to formal players in IMPL-1-R1`,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  if (req.currentMapId !== sourceDef.mapId) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_SETTLEMENT_MAP_MISMATCH',
      errorDetail: `Settlement source ${req.sourceId} requires currentMapId=${sourceDef.mapId}, got ${req.currentMapId}`,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  if (V13_REALM_STAGES.indexOf(v13.realmStage) < V13_REALM_STAGES.indexOf(sourceDef.minStage)) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_SETTLEMENT_STAGE_PREREQ_NOT_MET',
      errorDetail: `Source ${req.sourceId} requires stage >= ${sourceDef.minStage}, current=${v13.realmStage}`,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  if (
    V13_PERMISSION_LEVELS.indexOf(v13.authorityTier) <
    V13_PERMISSION_LEVELS.indexOf(sourceDef.minPermission)
  ) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'ERR_V13_SETTLEMENT_PERMISSION_PREREQ_NOT_MET',
      errorDetail: `Source ${req.sourceId} requires permission >= ${sourceDef.minPermission}, current=${v13.authorityTier}`,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  if (
    !Number.isFinite(req.windowStartMs) ||
    !Number.isFinite(req.windowEndMs) ||
    req.windowEndMs <= req.windowStartMs
  ) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: 'TX_ERR_REPEATABLE_CLOCK_ROLLBACK',
      errorDetail: `Invalid settlement window [${req.windowStartMs}, ${req.windowEndMs}]`,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: v13,
    };
  }

  const rawDurationMs = req.windowEndMs - req.windowStartMs;
  const effectiveDurationMs =
    req.mode === 'offline' ? Math.min(rawDurationMs, V13_MAIN_OFFLINE_CAP_MS) : rawDurationMs;

  // Exact remainder-conserving BigInt DaoExp calculation
  const prevRemainders: Record<string, number> = { ...(v13.settlementRemainders ?? {}) };
  const prevDaoRem = BigInt(prevRemainders['daoExp'] ?? 0);
  const totalDaoNum = prevDaoRem + sourceDef.daoExpPerHour * BigInt(effectiveDurationMs);
  const daoExpDelta = totalDaoNum / BigInt(MS_PER_HOUR);
  const nextDaoRem = Number(totalDaoNum % BigInt(MS_PER_HOUR));
  const nextRemainders: Record<string, number> = { ...prevRemainders, daoExp: nextDaoRem };

  // Exact remainder-conserving integer material calculation (zero loss on 10m/30m segments!)
  const computedRewards: Partial<V13Currencies> = {};
  for (const [k, rate] of Object.entries(sourceDef.hourlyRewards)) {
    if (typeof rate === 'number' && Number.isSafeInteger(rate) && rate > 0) {
      const remKey = `mat:${k}`;
      const prevMatRem = prevRemainders[remKey] ?? 0;
      const totalMatNum = prevMatRem + rate * effectiveDurationMs;
      const whole = Math.floor(totalMatNum / MS_PER_HOUR);
      const nextMatRem = totalMatNum % MS_PER_HOUR;
      nextRemainders[remKey] = nextMatRem;
      if (whole > 0) {
        computedRewards[k as keyof V13Currencies] = whole;
      }
    }
  }

  const curPool = BigInt(v13.daoExp);
  const curReserve = BigInt(v13.daoExpReserve);
  const nextCap = getNextStageDaoExpRequirement(v13);

  let nextPool = curPool;
  let nextReserve = curReserve;
  if (v13.realmStage === 'T12' || nextCap === 0n || curPool >= nextCap) {
    nextReserve = curReserve + daoExpDelta;
  } else {
    const room = nextCap - curPool;
    if (daoExpDelta <= room) {
      nextPool = curPool + daoExpDelta;
    } else {
      nextPool = nextCap;
      nextReserve = curReserve + (daoExpDelta - room);
    }
  }

  const seal = mintV13DomainAuthSeal('settlementService', `V13_SETTLE_${req.mode.toUpperCase()}`, hasValidSeal);
  const txRes = executeV13Transaction(
    v13,
    {
      txId: req.txId,
      actionType: `V13_SETTLEMENT:${req.mode}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      rewards: computedRewards,
      authorizations: ['GRANT_DAO_EXP_SETTLE'],
      repeatableEvent: {
        eventType: V13_IDLE_SETTLEMENT_SOURCE_KEY,
        cycleKey: `${req.mode}_${req.windowStartMs}_${req.windowEndMs}`,
        repeatable: true,
        mode: 'time_range',
        windowStartMs: req.windowStartMs,
        windowEndMs: req.windowEndMs,
      },
      applyStateMutation: (draft) => {
        draft.daoExp = nextPool.toString();
        draft.daoExpReserve = nextReserve.toString();
        draft.settlementRemainders = nextRemainders;
      },
    },
    req.persistenceAdapter,
    seal
  );

  if (!txRes.ok) {
    return {
      ok: false,
      skippedInactive: false,
      errorCode: txRes.errorCode,
      errorDetail: txRes.errorDetail,
      effectiveDurationMs: 0,
      daoExpGranted: '0',
      materialsGranted: {},
      volume13State: txRes.state,
    };
  }

  hostState.volume13 = txRes.state;
  return {
    ok: true,
    skippedInactive: false,
    errorCode: null,
    errorDetail: null,
    effectiveDurationMs,
    daoExpGranted: daoExpDelta.toString(),
    materialsGranted: computedRewards,
    volume13State: txRes.state,
  };
}
