/**
 * WP-07: Seven Transcendence Authorities Growth & Unification Certification Engine.
 * - A4 qualification != free A4 (must qualify first, then pay valid A4 research costs).
 * - A1..A4 NEVER spend transcend_mark.
 * - C_AUTH_UNIFY_CERT spends 14 transcend_mark ONCE ONLY after all 7 reach A4.
 * - RB23 first clear cannot be forged in production (requires isolated test fixture seal).
 */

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
  V13_SEVEN_AUTHORITIES,
  V13_UNIFICATION_CERT_TRANSCEND_MARK_COST,
  V13_UNIFICATION_CERT_TX_EVENT_ID,
} from './authorityRegistry';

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
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf(def.requiredPermission)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTHORITY_PERMISSION_NOT_MET',
      errorDetail: `Authority ${req.authorityId} requires permission >= ${def.requiredPermission}, current=${state.authorityTier}`,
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
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}

/**
 * WP-07: C_AUTH_UNIFY_CERT — Unified certification of all 7 Authorities at A4.
 * Spends exactly 14 transcend_mark ONCE ONLY.
 */
export function certifyV13AuthorityUnification(
  state: Volume13State,
  req: {
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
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
      },
    },
    req.persistenceAdapter,
    authSeal
  );
  return { ok: txRes.ok, errorCode: txRes.errorCode, errorDetail: txRes.errorDetail, state: txRes.state };
}
