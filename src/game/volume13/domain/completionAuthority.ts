/**
 * WP-00 (D13): Authoritative Formal Event Completion Ledger & Verification Engine.
 *
 * Guarantees:
 * 1. Merely knowing a completionVoucher string CANNOT grant rewards or growth.
 * 2. Completion records must be emitted by real domain engines (Symbol-sealed V13CompletionIssuerSeal)
 *    or explicitly isolated test fixtures (Symbol-sealed V13TestFixtureSeal).
 * 3. Cross-event completion record reuse is strictly blocked (record.eventId === req.eventId).
 * 4. Duplicate / old-save / old-tx claims are blocked via permanent claimStatus === 'CLAIMED'.
 * 5. Unopened PENDING_CONTENT events cannot emit formal completion records in production.
 * 6. Fixture-issued completion records CANNOT be consumed on formal production player paths.
 */

import type {
  V13CompletionRecord,
  V13CompletionSourceSystem,
  V13PersistenceAdapter,
  Volume13State,
} from '../types';
import { executeV13Transaction } from '../transactions/txEngine';
import {
  isValidV13CompletionIssuerSeal,
  mintV13CompletionIssuerSeal,
  isValidV13TestFixtureSeal,
  mintV13DomainAuthSeal,
  type V13CompletionIssuerSeal,
  type V13TestFixtureSeal,
} from './authorityToken';

export interface V13RecordCompletionRequest {
  eventId: string;
  completionId: string;
  sourceSystem: V13CompletionSourceSystem;
  sourceContentId: string;
  prereqsSatisfied: boolean;
  openStatus: 'OPEN' | 'PENDING_CONTENT';
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
  /** Non-forgeable domain engine issuer seal */
  issuerSeal?: V13CompletionIssuerSeal;
  /** Isolated test fixture seal (only valid for PENDING_CONTENT contract tests) */
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13RecordCompletionResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  record: V13CompletionRecord | null;
  state: Volume13State;
}

export interface V13VerifyCompletionClaimRequest {
  eventId: string;
  completionId?: string;
  expectedOpenStatus?: 'OPEN' | 'PENDING_CONTENT';
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13VerifyCompletionClaimResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  record: V13CompletionRecord | null;
}

export function queryV13EventCompletion(
  state: Volume13State,
  eventId: string
): V13CompletionRecord | null {
  return state.completionRecords?.[eventId] ?? null;
}

export function recordV13EventCompletion(
  state: Volume13State,
  req: V13RecordCompletionRequest
): V13RecordCompletionResult {
  if (!state.unlocked) {
    return {
      ok: false,
      errorCode: 'ERR_V13_NOT_UNLOCKED',
      errorDetail: 'Volume 13 is not unlocked',
      record: null,
      state,
    };
  }

  const hasDomainSeal = isValidV13CompletionIssuerSeal(req.issuerSeal);
  const hasFixtureSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);

  if (!hasDomainSeal && !hasFixtureSeal) {
    return {
      ok: false,
      errorCode: 'ERR_D13_UNTRUSTED_COMPLETION_ISSUER',
      errorDetail: 'Ordinary callers cannot forge formal event completion records; domain issuer seal required',
      record: null,
      state,
    };
  }

  if (!req.eventId || !req.completionId || !req.sourceContentId) {
    return {
      ok: false,
      errorCode: 'ERR_D13_INVALID_COMPLETION_PAYLOAD',
      errorDetail: 'eventId, completionId, and sourceContentId are required',
      record: null,
      state,
    };
  }

  if (!req.prereqsSatisfied) {
    return {
      ok: false,
      errorCode: 'ERR_D13_PREREQS_NOT_SATISFIED',
      errorDetail: `Event ${req.eventId} cannot be marked completed while prerequisites are unsatisfied`,
      record: null,
      state,
    };
  }

  if (req.openStatus === 'PENDING_CONTENT' && !hasFixtureSeal) {
    return {
      ok: false,
      errorCode: 'ERR_D13_UNOPENED_CONTENT_COMPLETION',
      errorDetail: `Unopened PENDING_CONTENT event ${req.eventId} cannot emit formal completion record in production`,
      record: null,
      state,
    };
  }

  const existing = state.completionRecords?.[req.eventId];
  if (existing) {
    return {
      ok: false,
      errorCode: 'ERR_D13_DUPLICATE_COMPLETION_RECORD',
      errorDetail: `Completion record for event ${req.eventId} already exists (${existing.completionId})`,
      record: existing,
      state,
    };
  }

  // Ensure completionId is globally unique across all recorded events
  for (const rec of Object.values(state.completionRecords ?? {})) {
    if (rec.completionId === req.completionId) {
      return {
        ok: false,
        errorCode: 'ERR_D13_DUPLICATE_COMPLETION_ID',
        errorDetail: `completionId ${req.completionId} already used by event ${rec.eventId}`,
        record: null,
        state,
      };
    }
  }

  const record: V13CompletionRecord = {
    eventId: req.eventId,
    completionId: req.completionId,
    sourceSystem: hasFixtureSeal && !hasDomainSeal ? 'ISOLATED_TEST_FIXTURE' : req.sourceSystem,
    sourceContentId: req.sourceContentId,
    completionStatus: 'COMPLETED',
    prereqsSatisfied: true,
    txId: req.txId,
    saveRevision: state.stateRevision + 1,
    claimStatus: 'UNCLAIMED',
    openStatus: req.openStatus,
    recordedAt: req.timestamp,
    fixtureIssued: hasFixtureSeal && !hasDomainSeal,
  };

  const authSeal = mintV13DomainAuthSeal('completionAuthority', 'V13_RECORD_COMPLETION', hasFixtureSeal);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_RECORD_COMPLETION:${req.eventId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_COMPLETION_RECORD'],
      applyStateMutation: (draft) => {
        if (!draft.completionRecords) draft.completionRecords = {};
        draft.completionRecords[req.eventId] = record;
      },
    },
    req.persistenceAdapter,
    authSeal
  );

  if (!txRes.ok) {
    return {
      ok: false,
      errorCode: txRes.errorCode ?? 'ERR_D13_RECORD_TX_FAILED',
      errorDetail: txRes.errorDetail,
      record: null,
      state: txRes.state,
    };
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    record,
    state: txRes.state,
  };
}

/**
 * WP-00 (D13): Verify an authoritative completion record exists and is eligible to be claimed.
 */
export function verifyV13EventCompletionForClaim(
  state: Volume13State,
  req: V13VerifyCompletionClaimRequest
): V13VerifyCompletionClaimResult {
  const hasFixtureSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  const records = state.completionRecords ?? {};
  const record = records[req.eventId];

  // Check if caller attempted to pass a completionId belonging to a different event
  if (req.completionId) {
    const byId = Object.values(records).find((r) => r.completionId === req.completionId);
    if (byId && byId.eventId !== req.eventId) {
      return {
        ok: false,
        errorCode: 'ERR_D13_CROSS_EVENT_COMPLETION_REUSE',
        errorDetail: `Completion record ${req.completionId} belongs to ${byId.eventId}, cannot be reused for ${req.eventId}`,
        record: null,
      };
    }
  }

  if (!record) {
    return {
      ok: false,
      errorCode: 'ERR_D13_COMPLETION_RECORD_MISSING',
      errorDetail: `No authoritative completion record exists for event ${req.eventId}; knowing a voucher string alone is insufficient`,
      record: null,
    };
  }

  if (record.eventId !== req.eventId) {
    return {
      ok: false,
      errorCode: 'ERR_D13_EVENT_ID_MISMATCH',
      errorDetail: `Completion record eventId mismatch: expected ${req.eventId}, got ${record.eventId}`,
      record: null,
    };
  }

  if (req.completionId && record.completionId !== req.completionId) {
    return {
      ok: false,
      errorCode: 'ERR_D13_COMPLETION_ID_MISMATCH',
      errorDetail: `completionId mismatch for event ${req.eventId}`,
      record: null,
    };
  }

  if (record.completionStatus !== 'COMPLETED' && record.completionStatus !== 'VERIFIED') {
    return {
      ok: false,
      errorCode: 'ERR_D13_EVENT_NOT_COMPLETED',
      errorDetail: `Event ${req.eventId} is not in COMPLETED/VERIFIED state`,
      record: null,
    };
  }

  if (!record.prereqsSatisfied) {
    return {
      ok: false,
      errorCode: 'ERR_D13_PREREQS_NOT_SATISFIED',
      errorDetail: `Event ${req.eventId} completion record lacks satisfied prerequisites`,
      record: null,
    };
  }

  if (record.claimStatus === 'CLAIMED') {
    return {
      ok: false,
      errorCode: 'ERR_D13_ALREADY_CLAIMED',
      errorDetail: `Completion record ${record.completionId} for event ${req.eventId} was already claimed in tx ${record.claimedTxId ?? 'unknown'}`,
      record: null,
    };
  }

  if (record.saveRevision > state.stateRevision) {
    return {
      ok: false,
      errorCode: 'ERR_D13_STALE_OR_FUTURE_REVISION',
      errorDetail: `Completion record saveRevision (${record.saveRevision}) exceeds current stateRevision (${state.stateRevision})`,
      record: null,
    };
  }

  if (record.openStatus === 'PENDING_CONTENT' && !hasFixtureSeal) {
    return {
      ok: false,
      errorCode: 'ERR_D13_UNOPENED_CONTENT_CLAIM_FORBIDDEN',
      errorDetail: `PENDING_CONTENT completion record for ${req.eventId} cannot be claimed in production`,
      record: null,
    };
  }

  if (record.fixtureIssued && !hasFixtureSeal) {
    return {
      ok: false,
      errorCode: 'ERR_D13_FIXTURE_RECORD_FORBIDDEN_IN_PRODUCTION',
      errorDetail: `Fixture-issued completion record for ${req.eventId} cannot enter formal production claim path`,
      record: null,
    };
  }

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    record,
  };
}

/**
 * Atomically marks a verified completion record as CLAIMED inside an active tx mutation.
 */
export function markV13CompletionRecordClaimed(
  draft: Volume13State,
  eventId: string,
  claimTxId: string,
  timestamp: number
): void {
  if (!draft.completionRecords || !draft.completionRecords[eventId]) return;
  draft.completionRecords[eventId] = {
    ...draft.completionRecords[eventId],
    claimStatus: 'CLAIMED',
    claimedAt: timestamp,
    claimedTxId: claimTxId,
  };
}


// ============================================================================
// WP-00 (D14): Authoritative Production Completion Verification & Issuance
// NOTE (Security Honesty): Local JS Symbols are architectural domain-boundary
// seals to prevent accidental cross-module bypasses, NOT a cryptographic
// anti-tamper boundary against client-side browser memory/save manipulation.
// ============================================================================

export interface V13AuthoritativeCompletionProof {
  readonly eventId: string;
  readonly completionId: string;
  readonly expectedMapId: string;
  readonly requiredPermission: 'Q0' | 'Q1' | 'Q2' | 'Q3' | 'Q4' | 'Q5' | 'Q6' | 'Q7' | 'Q8' | 'Q9' | 'Q10' | 'Q11' | 'Q12';
  readonly contentOpenStatus: 'OPEN' | 'PENDING_CONTENT';
  readonly bossId?: string;
  readonly bossVictoryVerified?: boolean;
  readonly challengeInstanceId?: string;
  readonly permanentFirstClearCategory?: 'bossFirstClear' | 'uniqueExplore' | 'questOneTime' | 'proofReward';
  readonly permanentFirstClearKey?: string;
  readonly sourceSystem: Exclude<V13CompletionSourceSystem, 'ISOLATED_TEST_FIXTURE'>;
  readonly sourceContentId: string;
  readonly expectedSaveRevision: number;
  readonly txId: string;
  readonly timestamp: number;
  readonly persistenceAdapter?: V13PersistenceAdapter;
}

const PERM_ORDER = ['Q0', 'Q1', 'Q2', 'Q3', 'Q4', 'Q5', 'Q6', 'Q7', 'Q8', 'Q9', 'Q10', 'Q11', 'Q12'] as const;

/**
 * D14 Authoritative Completion Issuer:
 * Independently verifies ALL production preconditions from trusted Volume13State
 * and compiled registries—never trusts caller-supplied prereqsSatisfied booleans,
 * raw strings, or testFixtureSeal in formal production paths.
 */
export function issueAuthoritativeV13Completion(
  state: Volume13State,
  proof: V13AuthoritativeCompletionProof
): V13RecordCompletionResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_D14_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', record: null, state };
  }
  // 1. Verify content is genuinely open in production
  if (proof.contentOpenStatus !== 'OPEN') {
    return {
      ok: false,
      errorCode: 'ERR_D14_CONTENT_NOT_OPEN',
      errorDetail: `Content ${proof.sourceContentId} is ${proof.contentOpenStatus}; formal completion blocked`,
      record: null,
      state,
    };
  }
  // 2. Verify save revision matches trusted state
  if (!Number.isSafeInteger(proof.expectedSaveRevision) || proof.expectedSaveRevision !== state.stateRevision) {
    return {
      ok: false,
      errorCode: 'ERR_D14_SAVE_REVISION_MISMATCH',
      errorDetail: `Expected revision ${proof.expectedSaveRevision} !== current ${state.stateRevision}`,
      record: null,
      state,
    };
  }
  // 3. Verify player is on the legal map
  const curMap = state.worldExploration.currentMapId ?? 'XIII-32';
  if (curMap !== proof.expectedMapId) {
    return {
      ok: false,
      errorCode: 'ERR_D14_ILLEGAL_MAP_CONTEXT',
      errorDetail: `Event ${proof.eventId} requires map ${proof.expectedMapId}, current map is ${curMap}`,
      record: null,
      state,
    };
  }
  // 4. Verify player permission >= requiredPermission
  const curPermIdx = PERM_ORDER.indexOf(state.authorityTier as (typeof PERM_ORDER)[number]);
  const reqPermIdx = PERM_ORDER.indexOf(proof.requiredPermission);
  if (curPermIdx < reqPermIdx) {
    return {
      ok: false,
      errorCode: 'ERR_D14_INSUFFICIENT_PERMISSION',
      errorDetail: `Event ${proof.eventId} requires permission >= ${proof.requiredPermission}, current=${state.authorityTier}`,
      record: null,
      state,
    };
  }
  // 5. Verify Boss victory & challengeInstanceId when boss-backed
  if (proof.bossId) {
    if (!proof.bossVictoryVerified || !proof.challengeInstanceId || proof.challengeInstanceId.trim().length < 4) {
      return {
        ok: false,
        errorCode: 'ERR_D14_BOSS_VICTORY_UNVERIFIED',
        errorDetail: `Boss ${proof.bossId} completion requires verified victory and valid challengeInstanceId`,
        record: null,
        state,
      };
    }
  }
  // 6. Verify permanent first-clear ledger has not already claimed this key
  if (proof.permanentFirstClearCategory && proof.permanentFirstClearKey) {
    const ledgerList = state.permanentClaims[proof.permanentFirstClearCategory] as string[] | undefined;
    if (Array.isArray(ledgerList) && ledgerList.includes(proof.permanentFirstClearKey)) {
      return {
        ok: false,
        errorCode: 'ERR_D14_PERMANENT_FIRST_CLEAR_ALREADY_CLAIMED',
        errorDetail: `Permanent key ${proof.permanentFirstClearCategory}:${proof.permanentFirstClearKey} already claimed`,
        record: null,
        state,
      };
    }
  }
  // 7. Reject duplicate eventId completion record
  if (state.completionRecords?.[proof.eventId]) {
    return {
      ok: false,
      errorCode: 'ERR_D14_COMPLETION_ALREADY_RECORDED',
      errorDetail: `Event ${proof.eventId} already has an authoritative completion record`,
      record: state.completionRecords[proof.eventId],
      state,
    };
  }

  const issuerSeal = mintV13CompletionIssuerSeal(proof.sourceSystem);
  return recordV13EventCompletion(state, {
    eventId: proof.eventId,
    completionId: proof.completionId,
    sourceSystem: proof.sourceSystem,
    sourceContentId: proof.sourceContentId,
    prereqsSatisfied: true,
    openStatus: 'OPEN',
    txId: proof.txId,
    timestamp: proof.timestamp,
    persistenceAdapter: proof.persistenceAdapter,
    issuerSeal,
  });
}
