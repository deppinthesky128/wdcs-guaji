import type { GameState } from '../../types';
import {
  V13_CURRENCY_KEYS,
  type V13Currencies,
  type V13PermanentClaimCategory,
  type V13PersistenceAdapter,
  type V13RepeatableEventIdentity,
  type Volume13State,
} from '../types';
import { V13Registry, classifyContentId } from '../registry';
import { executeV13Transaction } from '../transactions/txEngine';
import { mintV13DomainAuthSeal } from './authorityToken';
import { V13_AUTH_UNIFY_CERT_CONTRACT } from './realmConfig';

export interface V13AuthUnifyCertRequest {
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
}

export interface V13AuthUnifyCertResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  volume13State: Volume13State | undefined;
}

/**
 * WP-08: Independent seven-authority unification certification transaction (`C_AUTH_UNIFY_CERT`).
 * - Verifies all 7 authorities >= A4 before charging 14 transcend_mark.
 * - Strictly idempotent / non-repeatable: failure, cancellation, or repeat confirmation
 *   NEVER charges extra transcend_mark.
 */
export function executeV13AuthUnifyCert(
  hostState: GameState,
  req: V13AuthUnifyCertRequest
): V13AuthUnifyCertResult {
  const v13 = hostState.volume13;
  if (!v13 || !v13.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', volume13State: v13 };
  }
  if (v13.permanentClaims.authUnifyCert || v13.authoritiesAndProofs.unificationCertCompleted) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTH_UNIFY_CERT_ALREADY_COMPLETED',
      errorDetail: 'C_AUTH_UNIFY_CERT is already completed; repeat charge blocked',
      volume13State: v13,
    };
  }
  const allA4 = V13Registry.authorities.every(
    (a) => (v13.authoritiesAndProofs.authorityLevels[a.id] ?? 0) >= V13_AUTH_UNIFY_CERT_CONTRACT.requiredAuthorityLevel
  );
  if (!allA4) {
    return {
      ok: false,
      errorCode: 'ERR_V13_AUTH_UNIFY_CERT_REQUIRES_7_A4',
      errorDetail: 'C_AUTH_UNIFY_CERT requires all 7 authorities at level >= A4',
      volume13State: v13,
    };
  }

  const seal = mintV13DomainAuthSeal('economyService', V13_AUTH_UNIFY_CERT_CONTRACT.txEventId, false);
  const txRes = executeV13Transaction(
    v13,
    {
      txId: req.txId,
      actionType: V13_AUTH_UNIFY_CERT_CONTRACT.txEventId,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      costs: { transcend_mark: V13_AUTH_UNIFY_CERT_CONTRACT.transcendMarkCost },
      permanentClaim: { category: 'authUnifyCert', claimId: V13_AUTH_UNIFY_CERT_CONTRACT.txEventId },
      authorizations: ['GRANT_AUTH_UNIFY_CERT'],
      applyStateMutation: (draft) => {
        draft.authoritiesAndProofs.unificationCertCompleted = true;
      },
    },
    req.persistenceAdapter,
    seal
  );

  if (txRes.ok) {
    hostState.volume13 = txRes.state;
  }
  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    volume13State: txRes.state,
  };
}

export interface V13EconomicEventRequest {
  eventType: string;
  sourceId: string;
  txId: string;
  timestamp: number;
  costs?: Partial<V13Currencies>;
  rewards?: Partial<V13Currencies>;
  copperCost?: number;
  permanentClaim?: { category: V13PermanentClaimCategory; claimId: string };
  repeatableEvent?: V13RepeatableEventIdentity;
  persistenceAdapter?: V13PersistenceAdapter;
  isTestFixtureContext?: boolean;
}

export interface V13EconomicEventResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  volume13State: Volume13State | undefined;
  copperDeducted: number;
}

/**
 * WP-07: Formal V13 + Host Copper cross-namespace atomic economic event processor.
 * - Rejects unopened budget-placeholder income sources in formal calls.
 * - Validates safe non-negative integers (blocks NaN, Infinity, negative).
 * - Checks BOTH host copper AND V13 materials BEFORE any deduction; persistence failure
 *   rolls back both namespaces cleanly (zero partial spend).
 */
export function executeV13EconomicEvent(
  hostState: GameState,
  req: V13EconomicEventRequest
): V13EconomicEventResult {
  const v13 = hostState.volume13;
  if (!v13 || !v13.unlocked) {
    return {
      ok: false,
      errorCode: 'ERR_V13_NOT_UNLOCKED',
      errorDetail: 'Volume 13 is not unlocked',
      volume13State: v13,
      copperDeducted: 0,
    };
  }

  // Block unopened budget-placeholder income sources in formal calls
  const isUnopenedPlaceholderSource =
    classifyContentId('map', req.sourceId) === 'FROZEN_UNOPENED_PLACEHOLDER' ||
    classifyContentId('boss', req.sourceId) === 'FROZEN_UNOPENED_PLACEHOLDER' ||
    classifyContentId('stele', req.sourceId) === 'FROZEN_UNOPENED_PLACEHOLDER' ||
    classifyContentId('trial', req.sourceId) === 'FROZEN_UNOPENED_PLACEHOLDER';

  if (isUnopenedPlaceholderSource && !req.isTestFixtureContext) {
    return {
      ok: false,
      errorCode: 'ERR_V13_UNOPENED_PLACEHOLDER_INCOME_FORBIDDEN',
      errorDetail: `Budget placeholder source "${req.sourceId}" cannot grant formal economic rewards in IMPL-1`,
      volume13State: v13,
      copperDeducted: 0,
    };
  }

  // Validate copperCost
  const copperCost = req.copperCost ?? 0;
  if (typeof copperCost !== 'number' || !Number.isSafeInteger(copperCost) || copperCost < 0) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INVALID_COPPER_COST',
      errorDetail: `Invalid copperCost: ${String(req.copperCost)}`,
      volume13State: v13,
      copperDeducted: 0,
    };
  }

  // Pre-validate V13 currency amounts (NaN / Infinity / negative rejected cleanly)
  for (const bag of [req.costs, req.rewards]) {
    if (!bag) continue;
    for (const [k, v] of Object.entries(bag)) {
      if (!V13_CURRENCY_KEYS.includes(k as keyof V13Currencies)) {
        return {
          ok: false,
          errorCode: 'TX_ERR_INVALID_COST_OR_REWARD',
          errorDetail: `Unknown V13 currency key: ${k}`,
          volume13State: v13,
          copperDeducted: 0,
        };
      }
      if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) {
        return {
          ok: false,
          errorCode: 'TX_ERR_INVALID_COST_OR_REWARD',
          errorDetail: `Currency ${k} must be a safe non-negative integer; got ${String(v)}`,
          volume13State: v13,
          copperDeducted: 0,
        };
      }
    }
  }

  const hostCopper = typeof hostState.copper === 'number' && Number.isFinite(hostState.copper) ? hostState.copper : 0;
  if (hostCopper < copperCost) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INSUFFICIENT_COPPER',
      errorDetail: `Insufficient host copper: need=${copperCost}, have=${hostCopper}`,
      volume13State: v13,
      copperDeducted: 0,
    };
  }

  const seal = mintV13DomainAuthSeal('economyService', req.eventType, Boolean(req.isTestFixtureContext));
  const txRes = executeV13Transaction(
    v13,
    {
      txId: req.txId,
      actionType: req.eventType,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      costs: req.costs,
      rewards: req.rewards,
      permanentClaim: req.permanentClaim,
      repeatableEvent: req.repeatableEvent,
      allowBudgetPlaceholderFixture: Boolean(req.isTestFixtureContext),
    },
    req.persistenceAdapter,
    seal
  );

  if (!txRes.ok) {
    return {
      ok: false,
      errorCode: txRes.errorCode,
      errorDetail: txRes.errorDetail,
      volume13State: txRes.state,
      copperDeducted: 0,
    };
  }

  if (copperCost > 0) {
    hostState.copper = hostCopper - copperCost;
  }
  hostState.volume13 = txRes.state;

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    volume13State: txRes.state,
    copperDeducted: copperCost,
  };
}
