/**
 * WP-07: Seven Transcendence Authorities Growth & Unification Certification Engine.
 * - A4 qualification != free A4 (must qualify first, then pay valid A4 research costs).
 * - A1..A4 NEVER spend transcend_mark.
 * - C_AUTH_UNIFY_CERT spends 14 transcend_mark ONCE ONLY after all 7 reach A4.
 * - RB23 first clear cannot be forged in production (requires isolated test fixture seal).
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  type V13AuthorityLevel,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import {
  isValidV13TestFixtureSeal,
  mintV13DomainAuthSeal,
  type V13TestFixtureSeal,
} from '../authorityToken';
import {
  V13_AUTHORITY_MAP,
  V13_AUTHORITY_QUALIFICATION_SCHEDULE,
  V13_SEVEN_AUTHORITIES,
  V13_UNIFICATION_CERT_TRANSCEND_MARK_COST,
  V13_UNIFICATION_CERT_TX_EVENT_ID,
} from './authorityRegistry';
import { checkV13MapContentGate } from '../../host/v13ContentIntegrationContract';
import {
  V13_A02_AUTH_UNIFY_CERT_COST,
  V13_A02_AUTHORITY_COSTS,
  V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
} from '../../economy/authority02FrozenRegistry';
import {
  V13_FORMAL_PAYMENT_LEDGER_LIMIT,
  isValidV13HostStateForPayment,
} from '../../economy/atomicPaymentService';

export interface V13AuthorityOpResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  state: Volume13State;
}

export function unlockV13Authority(
  state: Volume13State,
  req: {
    authorityId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13AuthorityOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const def = V13_AUTHORITY_MAP[req.authorityId];
  if (!def) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_AUTHORITY', errorDetail: `Unknown authority ${req.authorityId}`, state };
  }
  const qualTier = state.authoritiesAndProofs.qualifiedAuthorityTiers?.[req.authorityId] ?? 0;
  const sched = V13_AUTHORITY_QUALIFICATION_SCHEDULE[def.authorityId];
  const effectiveReqPerm = qualTier >= 1 && sched ? sched.a1Permission : def.requiredPermission;
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(effectiveReqPerm)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTHORITY_PERMISSION_NOT_MET',
      errorDetail: `Authority ${req.authorityId} requires permission >= ${effectiveReqPerm}, current=${state.authorityTier}`,
      state,
    };
  }
  if ((state.authoritiesAndProofs.unlockedAuthorities ?? []).includes(req.authorityId)) {
    return { ok: false, errorCode: 'ERR_V13_AUTHORITY_ALREADY_UNLOCKED', errorDetail: `Authority ${req.authorityId} already unlocked`, state };
  }
  const authSeal = mintV13DomainAuthSeal('authorityService', `V13_UNLOCK_AUTH:${req.authorityId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_UNLOCK_AUTH:${req.authorityId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_AUTHORITY_ADVANCE'],
      applyStateMutation: (draft) => {
        if (!draft.authoritiesAndProofs.unlockedAuthorities) {
          draft.authoritiesAndProofs.unlockedAuthorities = [];
        }
        draft.authoritiesAndProofs.unlockedAuthorities.push(req.authorityId);
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

/**
 * Grants A4 qualification ONLY (does NOT freely advance authority level to A4).
 * Formal RB23 / trial first clears belong to IMPL-3/CONTENT; isolated test fixture seal required here.
 */
export function grantV13AuthorityA4Qualification(
  state: Volume13State,
  req: {
    authorityId: string;
    sourceTrialOrBossId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    testFixtureSeal?: V13TestFixtureSeal;
  }
): V13AuthorityOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  if (!V13_AUTHORITY_MAP[req.authorityId]) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_AUTHORITY', errorDetail: `Unknown authority ${req.authorityId}`, state };
  }
  const hasSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  if (!hasSeal) {
    return {
      ok: false,
      errorCode: 'ERR_V13_A4_QUALIFICATION_TRIAL_PENDING',
      errorDetail: `Formal Boss/Trial qualification (${req.sourceTrialOrBossId}) cannot be forged in IMPL-2 production; isolated test fixture seal required`,
      state,
    };
  }
  const authSeal = mintV13DomainAuthSeal('authorityService', `V13_AUTH_A4_QUAL:${req.authorityId}`, hasSeal);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_AUTH_A4_QUAL:${req.authorityId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_AUTHORITY_ADVANCE'],
      permanentClaim: { category: 'questOneTime', claimId: `AUTH_A4_QUAL:${req.authorityId}` },
      applyStateMutation: (draft) => {
        if (!draft.authoritiesAndProofs.a4QualifiedAuthorities) {
          draft.authoritiesAndProofs.a4QualifiedAuthorities = [];
        }
        if (!draft.authoritiesAndProofs.a4QualifiedAuthorities.includes(req.authorityId)) {
          draft.authoritiesAndProofs.a4QualifiedAuthorities.push(req.authorityId);
        }
        if (!draft.authoritiesAndProofs.qualifiedAuthorityTiers) {
          draft.authoritiesAndProofs.qualifiedAuthorityTiers = {};
        }
        draft.authoritiesAndProofs.qualifiedAuthorityTiers[req.authorityId] = 4;
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

/**
 * D41: Grants formal chapter-verified authority qualification tier (A1 / A2 / A4).
 * Strictly NEVER modifies authorityLevels or grants free upgrades; player must still unlock & pay research costs.
 */
export function grantV13AuthorityQualificationTier(
  state: Volume13State,
  req: {
    authorityId: string;
    tier: 1 | 2 | 4;
    sourceEventId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13AuthorityOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const def = V13_AUTHORITY_MAP[req.authorityId];
  if (!def) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_AUTHORITY', errorDetail: `Unknown authority ${req.authorityId}`, state };
  }
  const sched = V13_AUTHORITY_QUALIFICATION_SCHEDULE[def.authorityId];
  if (req.tier !== 1 && req.tier !== 2 && req.tier !== 4) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INVALID_AUTHORITY_QUALIFICATION_TIER',
      errorDetail: `Qualification tier A${String(req.tier)} is not legal in CONTENT-07 (only A1/A2/A4 allowed; A5 strictly blocked)`,
      state,
    };
  }
  const reqMapId = req.tier === 1 ? sched.a1MapId : req.tier === 2 ? sched.a2MapId : sched.a4MapId;
  const mapGate = checkV13MapContentGate(reqMapId);
  if (!mapGate.allowed) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTHORITY_QUALIFICATION_MAP_NOT_OPEN',
      errorDetail: `Authority ${req.authorityId} A${req.tier} qualification map ${reqMapId} is not yet open (${mapGate.stageId ?? mapGate.status})`,
      state,
    };
  }
  const reqPerm = req.tier === 1 ? sched.a1Permission : req.tier === 2 ? sched.a2Permission : sched.a4Permission;
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(reqPerm)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTHORITY_QUALIFICATION_PERMISSION_NOT_MET',
      errorDetail: `Authority ${req.authorityId} A${req.tier} qualification requires permission >= ${reqPerm}, current=${state.authorityTier}`,
      state,
    };
  }
  const curTier = state.authoritiesAndProofs.qualifiedAuthorityTiers?.[req.authorityId] ?? 0;
  if (curTier >= req.tier) {
    return {
      ok: true,
      errorCode: null,
      errorDetail: null,
      state,
    };
  }
  const authSeal = mintV13DomainAuthSeal('authorityService', `V13_AUTH_QUAL_A${req.tier}:${req.authorityId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_AUTH_QUAL_A${req.tier}:${req.authorityId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_AUTHORITY_ADVANCE'],
      permanentClaim: { category: 'questOneTime', claimId: `AUTH_QUAL:${req.authorityId}:A${req.tier}` },
      applyStateMutation: (draft) => {
        if (!draft.authoritiesAndProofs.qualifiedAuthorityTiers) {
          draft.authoritiesAndProofs.qualifiedAuthorityTiers = {};
        }
        draft.authoritiesAndProofs.qualifiedAuthorityTiers[req.authorityId] = req.tier;
        if (req.tier === 4) {
          if (!draft.authoritiesAndProofs.a4QualifiedAuthorities) {
            draft.authoritiesAndProofs.a4QualifiedAuthorities = [];
          }
          if (!draft.authoritiesAndProofs.a4QualifiedAuthorities.includes(req.authorityId)) {
            draft.authoritiesAndProofs.a4QualifiedAuthorities.push(req.authorityId);
          }
        }
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export function upgradeV13AuthorityLevel(
  state: Volume13State,
  req: {
    authorityId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): V13AuthorityOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  const def = V13_AUTHORITY_MAP[req.authorityId];
  if (!def) {
    return { ok: false, errorCode: 'ERR_V13_UNKNOWN_AUTHORITY', errorDetail: `Unknown authority ${req.authorityId}`, state };
  }
  if (!(state.authoritiesAndProofs.unlockedAuthorities ?? []).includes(req.authorityId)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTHORITY_NOT_UNLOCKED',
      errorDetail: `Authority ${req.authorityId} must be unlocked before research`,
      state,
    };
  }
  const curLevel = (state.authoritiesAndProofs.authorityLevels[req.authorityId] ?? 0) as V13AuthorityLevel;
  if (curLevel >= 5) {
    return { ok: false, errorCode: 'ERR_V13_AUTHORITY_MAX_LEVEL', errorDetail: `Authority ${req.authorityId} already at A5`, state };
  }
  const nextLevel = (curLevel + 1) as Exclude<V13AuthorityLevel, 0>;

  // D41: If chapter qualification tier is tracked for this authority, enforce max reachable tier (A1 -> max 1, A2 -> max 3, A4 -> max 4)
  const trackedQualTier = state.authoritiesAndProofs.qualifiedAuthorityTiers?.[req.authorityId];
  if (trackedQualTier !== undefined && nextLevel <= 4) {
    const maxAllowedByQual = trackedQualTier === 1 ? 1 : trackedQualTier === 2 ? 3 : trackedQualTier === 4 ? 4 : 0;
    if (nextLevel > maxAllowedByQual) {
      return {
        ok: false,
        errorCode: 'ERR_V13_AUTHORITY_QUALIFICATION_TIER_NOT_MET',
        errorDetail: `Authority ${req.authorityId} current qualification tier A${trackedQualTier} allows up to A${maxAllowedByQual}; cannot research A${nextLevel}`,
        state,
      };
    }
  }

  if (nextLevel === 4) {
    const qualified = state.authoritiesAndProofs.a4QualifiedAuthorities ?? [];
    if (!qualified.includes(req.authorityId)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_AUTHORITY_A4_QUALIFICATION_REQUIRED',
        errorDetail: `Authority ${req.authorityId} requires A4 qualification before A4 research`,
        state,
      };
    }
  }
  if (nextLevel === 5 && !state.authoritiesAndProofs.unificationCertCompleted) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTH_A5_REQUIRES_UNIFICATION_CERT',
      errorDetail: 'Authority A5 requires C_AUTH_UNIFY_CERT completion',
      state,
    };
  }
  if (nextLevel === 5 && state.realmStage !== 'T12') {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTHORITY_A5_REQUIRES_T12',
      errorDetail: `Authority ${req.authorityId} A5 is strictly post-T12 only (current=${state.realmStage})`,
      state,
    };
  }

  const costs = def.upgradeCostsByTargetLevel[nextLevel];
  const formalAll9 = V13_A02_AUTHORITY_COSTS[req.authorityId]?.[nextLevel];
  const copperCost = formalAll9?.copper ?? 0;
  if (copperCost > 0) {
    if (!req.hostState || !isValidV13HostStateForPayment(req.hostState)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_HOST_STATE_REQUIRED_FOR_COPPER_PAYMENT',
        errorDetail: `Authority ${req.authorityId} A${nextLevel} requires genuine hostState to validate and deduct copper=${copperCost}`,
        state,
      };
    }
    if (req.hostState.copper < copperCost) {
      return {
        ok: false,
        errorCode: 'ERR_V13_INSUFFICIENT_COPPER',
        errorDetail: `Authority ${req.authorityId} A${nextLevel} requires host copper=${copperCost}, have=${req.hostState.copper}`,
        state,
      };
    }
  }
  const copperBefore = req.hostState ? req.hostState.copper : 0;
  const copperAfter = req.hostState ? copperBefore - copperCost : 0;
  const authSeal = mintV13DomainAuthSeal('authorityService', `V13_AUTH_UPGRADE:${req.authorityId}:A${nextLevel}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_AUTH_UPGRADE:${req.authorityId}:A${nextLevel}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_AUTHORITY_ADVANCE'],
      costs,
      applyStateMutation: (draft) => {
        draft.authoritiesAndProofs.authorityLevels[req.authorityId] = nextLevel;
        draft.economicAuthorityVersion = V13_FORMAL_ECONOMIC_AUTHORITY_VERSION;
        const ledger = draft.economicPaymentLedger ?? [];
        ledger.push({
          transactionId: req.txId,
          timestampMs: req.timestamp,
          saveSlotId: 'active',
          actionId: `V13_AUTH_UPGRADE:${req.authorityId}:A${nextLevel}`,
          productionConfigId: `AUTHORITY:${req.authorityId}:A${nextLevel}`,
          fromLevel: curLevel,
          targetLevel: nextLevel,
          costAll9: formalAll9 ?? {
            dao_origin: costs.dao_origin ?? 0,
            primal_source: costs.primal_source ?? 0,
            time_crystal: costs.time_crystal ?? 0,
            karma_shard: costs.karma_shard ?? 0,
            void_essence: costs.void_essence ?? 0,
            true_self_mark: costs.true_self_mark ?? 0,
            world_heart: costs.world_heart ?? 0,
            transcend_mark: costs.transcend_mark ?? 0,
            copper: copperCost,
          },
          balanceBefore: { ...state.currencies, copper: copperBefore },
          balanceAfter: { ...draft.currencies, copper: copperAfter },
          stateRevision: draft.stateRevision,
          callChain: 'authorityService.upgradeV13AuthorityLevel',
          authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
        });
        draft.economicPaymentLedger = ledger.slice(-V13_FORMAL_PAYMENT_LEDGER_LIMIT);
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  if (txRes.ok && req.hostState) {
    req.hostState.copper = copperAfter;
    req.hostState.volume13 = txRes.state;
  }
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

/**
 * WP-07: C_AUTH_UNIFY_CERT — Unified certification of all 7 Authorities at A4.
 * Spends exactly 14 transcend_mark + 50,000 copper ONCE ONLY (AUTHORITY-02).
 */
export function certifyV13AuthorityUnification(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): V13AuthorityOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', state };
  }
  if (state.authoritiesAndProofs.unificationCertCompleted || state.permanentClaims.authUnifyCert) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTH_UNIFY_CERT_ALREADY_COMPLETED',
      errorDetail: 'C_AUTH_UNIFY_CERT is strictly one-time only and already completed',
      state,
    };
  }
  const notReady = V13_SEVEN_AUTHORITIES.filter(
    (a) => (state.authoritiesAndProofs.authorityLevels[a.authorityId] ?? 0) < 4
  );
  if (notReady.length > 0) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTH_UNIFY_REQUIRES_ALL_SEVEN_A4',
      errorDetail: `All 7 authorities must reach A4 before C_AUTH_UNIFY_CERT; missing: ${notReady.map((a) => a.authorityId).join(', ')}`,
      state,
    };
  }

  const copperCost = V13_A02_AUTH_UNIFY_CERT_COST.copper;
  if (copperCost > 0) {
    if (!req.hostState || !isValidV13HostStateForPayment(req.hostState)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_HOST_STATE_REQUIRED_FOR_COPPER_PAYMENT',
        errorDetail: `C_AUTH_UNIFY_CERT requires genuine hostState to validate and deduct copper=${copperCost}`,
        state,
      };
    }
    if (req.hostState.copper < copperCost) {
      return {
        ok: false,
        errorCode: 'ERR_V13_INSUFFICIENT_COPPER',
        errorDetail: `C_AUTH_UNIFY_CERT requires host copper=${copperCost}, have=${req.hostState.copper}`,
        state,
      };
    }
  }
  const copperBefore = req.hostState ? req.hostState.copper : 0;
  const copperAfter = req.hostState ? copperBefore - copperCost : 0;

  const authSeal = mintV13DomainAuthSeal('authorityService', V13_UNIFICATION_CERT_TX_EVENT_ID, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: V13_UNIFICATION_CERT_TX_EVENT_ID,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_AUTH_UNIFY_CERT'],
      costs: { transcend_mark: V13_UNIFICATION_CERT_TRANSCEND_MARK_COST },
      applyStateMutation: (draft) => {
        draft.authoritiesAndProofs.unificationCertCompleted = true;
        draft.permanentClaims.authUnifyCert = true;
        draft.economicAuthorityVersion = V13_FORMAL_ECONOMIC_AUTHORITY_VERSION;
        const ledger = draft.economicPaymentLedger ?? [];
        ledger.push({
          transactionId: req.txId,
          timestampMs: req.timestamp,
          saveSlotId: 'active',
          actionId: V13_UNIFICATION_CERT_TX_EVENT_ID,
          productionConfigId: 'C_AUTH_UNIFY_CERT',
          fromLevel: 0,
          targetLevel: 1,
          costAll9: V13_A02_AUTH_UNIFY_CERT_COST,
          balanceBefore: { ...state.currencies, copper: copperBefore },
          balanceAfter: { ...draft.currencies, copper: copperAfter },
          stateRevision: draft.stateRevision,
          callChain: 'authorityService.certifyV13AuthorityUnification',
          authorityVersion: V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
        });
        draft.economicPaymentLedger = ledger.slice(-V13_FORMAL_PAYMENT_LEDGER_LIMIT);
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  if (txRes.ok && req.hostState) {
    req.hostState.copper = copperAfter;
    req.hostState.volume13 = txRes.state;
  }
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

export interface V13D44LegacyMigrationResult extends V13AuthorityOpResult {
  readonly migrated: boolean;
  readonly downgradedQualifications: readonly string[];
  readonly compensatedOverlevels: readonly {
    readonly authorityId: string;
    readonly previousLevel: number;
    readonly reconciledLevel: number;
    readonly refundedCosts: Partial<Record<string, number>>;
  }[];
}

/**
 * WP-00A (D44): Atomic, idempotent legacy save migration for premature AUTH-02 A4 qualification / over-level.
 * - If a legacy Ch3 save holds premature AUTH-02 A4 qualification before Q8 (XIII-20), clamps qualification tier to A2
 *   and removes AUTH-02 from a4QualifiedAuthorities.
 * - If a legacy save had already paid for AUTH-02 A4 before Q8, NEVER silently deletes player resources:
 *   atomically reconciles level to legal A3 cap and refunds exact frozen A4 research cost ONCE ONLY via permanent claim.
 * - Strictly idempotent: repeated calls return migrated=false with zero duplicate compensation.
 */
export function reconcileD44LegacyAuthorityQualificationsAndLevels(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
  }
): V13D44LegacyMigrationResult {
  if (!state.unlocked) {
    return {
      ok: true,
      errorCode: null,
      errorDetail: null,
      state,
      migrated: false,
      downgradedQualifications: [],
      compensatedOverlevels: [],
    };
  }
  const curPermIdx = V13_PERMISSION_LEVELS.indexOf(state.authorityTier);
  const q8Idx = V13_PERMISSION_LEVELS.indexOf('Q8');
  if (curPermIdx >= q8Idx) {
    return {
      ok: true,
      errorCode: null,
      errorDetail: null,
      state,
      migrated: false,
      downgradedQualifications: [],
      compensatedOverlevels: [],
    };
  }

  const curQual = state.authoritiesAndProofs.qualifiedAuthorityTiers?.['AUTH-02'] ?? 0;
  const inA4List = (state.authoritiesAndProofs.a4QualifiedAuthorities ?? []).includes('AUTH-02');
  const curLevel = state.authoritiesAndProofs.authorityLevels['AUTH-02'] ?? 0;
  const hasPrematureQual = curQual > 2 || inA4List;
  const hasPrematureLevel = curLevel > 3;

  if (!hasPrematureQual && !hasPrematureLevel) {
    return {
      ok: true,
      errorCode: null,
      errorDetail: null,
      state,
      migrated: false,
      downgradedQualifications: [],
      compensatedOverlevels: [],
    };
  }

  const alreadyCompensated = state.permanentClaims.questOneTime.includes('D44_AUTH02_A4_COMPENSATED');
  const auth02Def = V13_AUTHORITY_MAP['AUTH-02'];
  const refundCosts = hasPrematureLevel && !alreadyCompensated ? auth02Def.upgradeCostsByTargetLevel[4] : undefined;
  const claimId = hasPrematureLevel
    ? 'D44_AUTH02_A4_COMPENSATED'
    : 'D44_AUTH02_QUAL_RECONCILED';

  const seal = mintV13DomainAuthSeal('authorityService', 'V13_D44_LEGACY_AUTH_MIGRATION', false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: 'V13_D44_LEGACY_AUTH_MIGRATION',
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_AUTHORITY_ADVANCE'],
      rewards: refundCosts,
      permanentClaim: state.permanentClaims.questOneTime.includes(claimId)
        ? undefined
        : { category: 'questOneTime', claimId },
      applyStateMutation: (draft) => {
        if (!draft.authoritiesAndProofs.qualifiedAuthorityTiers) {
          draft.authoritiesAndProofs.qualifiedAuthorityTiers = {};
        }
        if ((draft.authoritiesAndProofs.qualifiedAuthorityTiers['AUTH-02'] ?? 0) > 2) {
          draft.authoritiesAndProofs.qualifiedAuthorityTiers['AUTH-02'] =
            V13_PERMISSION_LEVELS.indexOf(draft.authorityTier) >= V13_PERMISSION_LEVELS.indexOf('Q5') ? 2 : 1;
        }
        if (draft.authoritiesAndProofs.a4QualifiedAuthorities) {
          draft.authoritiesAndProofs.a4QualifiedAuthorities = draft.authoritiesAndProofs.a4QualifiedAuthorities.filter(
            (id) => id !== 'AUTH-02'
          );
        }
        if (hasPrematureLevel) {
          draft.authoritiesAndProofs.authorityLevels['AUTH-02'] = 3;
        }
      },
    },
    req.persistenceAdapter,
    seal
  );

  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    state: txRes.state,
    migrated: txRes.ok,
    downgradedQualifications: hasPrematureQual ? ['AUTH-02:A4->A2'] : [],
    compensatedOverlevels: hasPrematureLevel
      ? [
          {
            authorityId: 'AUTH-02',
            previousLevel: curLevel,
            reconciledLevel: 3,
            refundedCosts: refundCosts ? { ...refundCosts } : {},
          },
        ]
      : [],
  };
}
