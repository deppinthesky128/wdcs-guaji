import {
  V13_CURRENCY_KEYS,
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13EndingId,
  type V13PermissionLevel,
  type V13PersistenceAdapter,
  type V13ProofState,
  type V13RealmStage,
  type V13TransactionRequest,
  type V13TransactionResult,
  type V13TxAuthorizationGrant,
  type V13TxErrorCode,
  type Volume13State,
} from '../types';
import { isBudgetPlaceholderClaimId } from '../registry';
import { isValidV13DomainAuthSeal } from '../domain/authorityToken';
import { evaluateOriginReconstructionReserve } from '../domain/worldReconstruction/originReserveService';
import { validateVolume13State } from '../validation/validator';
import {
  appendTxReplayLog,
  checkRepeatableEventAllowed,
  hasPermanentClaim,
  hasRecentTxId,
  recordPermanentClaim,
  recordRepeatableEvent,
} from './claimLedger';

const ENDING_ORDER: readonly (V13EndingId | null)[] = [null, 'END-01', 'END-02', 'END-03'];
const PROOF_ORDER: readonly V13ProofState[] = ['S0', 'S1', 'S2', 'S3'];

function permissionIndex(level: V13PermissionLevel): number {
  return V13_PERMISSION_LEVELS.indexOf(level);
}

function stageIndex(stage: V13RealmStage): number {
  return V13_REALM_STAGES.indexOf(stage);
}

function endingIndex(ending: V13EndingId | null): number {
  return ENDING_ORDER.indexOf(ending);
}

function proofIndex(proof: V13ProofState): number {
  return PROOF_ORDER.indexOf(proof);
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function hasAuth(req: V13TransactionRequest, grant: V13TxAuthorizationGrant): boolean {
  return Array.isArray(req.authorizations) && req.authorizations.includes(grant);
}

export interface V13StateTransitionValidationResult {
  ok: boolean;
  violations: string[];
}

/**
 * WP-02 (P0-02): Dedicated pre/post state-transition invariant validator.
 * Runs AFTER structural validateVolume13State(candidate) and BEFORE persistence.
 * Guarantees that applyStateMutation callbacks cannot bypass transaction authority,
 * delete permanent claims, forge currency/boss/stage/permission/proof transitions,
 * regress permanent progression, or tamper with replay logs / replay guards.
 */
export function validateV13StateTransition(
  before: Volume13State,
  after: Volume13State,
  req: V13TransactionRequest,
  expectedTxReplayLogJson: string,
  expectedRepeatableGuardJson: string
): V13StateTransitionValidationResult {
  const violations: string[] = [];

  // 1. Schema version immutable & stateRevision strictly +1
  if (after.schemaVersion !== before.schemaVersion) {
    violations.push(`schemaVersion mutated from ${before.schemaVersion} to ${after.schemaVersion}`);
  }
  if (after.stateRevision !== before.stateRevision + 1) {
    violations.push(`stateRevision must increment by 1 (${before.stateRevision} -> ${after.stateRevision})`);
  }

  // 2. Currencies MUST match exact before - costs + rewards (callbacks cannot mutate currencies directly)
  for (const key of V13_CURRENCY_KEYS) {
    const cost = req.costs?.[key] ?? 0;
    const reward = req.rewards?.[key] ?? 0;
    const expected = before.currencies[key] - cost + reward;
    if (after.currencies[key] !== expected) {
      violations.push(`Currency ${key} unauthorized mutation: expected=${expected}, actual=${after.currencies[key]}`);
    }
  }

  // 3. Permanent claims ledger monotonicity & anti-forgery
  const arrayClaimCats = [
    'uniqueExplore',
    'questOneTime',
    'proofReward',
    'breakthroughReward',
    'bossFirstClear',
    'steleReward',
    'endingReward',
    'worldFirstReconstruct',
    'firstClearClaims',
  ] as const;

  for (const cat of arrayClaimCats) {
    const beforeSet = new Set(before.permanentClaims[cat]);
    const afterSet = new Set(after.permanentClaims[cat]);
    for (const prevId of beforeSet) {
      if (!afterSet.has(prevId)) {
        violations.push(`Permanent claim deleted from permanentClaims.${cat}: ${prevId}`);
      }
    }
    for (const nextId of afterSet) {
      if (!beforeSet.has(nextId)) {
        const allDeclaredClaims = [
          ...(req.permanentClaim ? [req.permanentClaim] : []),
          ...(req.additionalPermanentClaims ?? []),
        ];
        const isAllowedBossSync =
          cat === 'firstClearClaims' &&
          allDeclaredClaims.some((c) => c.category === 'bossFirstClear' && c.claimId === nextId);
        const isDeclaredClaim = allDeclaredClaims.some(
          (c) => c.category === cat && c.claimId === nextId
        );
        if (!isDeclaredClaim && !isAllowedBossSync) {
          violations.push(`Unauthorized permanent claim forged in permanentClaims.${cat}: ${nextId}`);
        }
      }
    }
  }

  if (before.permanentClaims.authUnifyCert && !after.permanentClaims.authUnifyCert) {
    violations.push('permanentClaims.authUnifyCert regressed from true to false');
  }
  if (!before.permanentClaims.authUnifyCert && after.permanentClaims.authUnifyCert) {
    const allowed =
      req.permanentClaim?.category === 'authUnifyCert' || hasAuth(req, 'GRANT_AUTH_UNIFY_CERT');
    if (!allowed) {
      violations.push('Unauthorized authUnifyCert activation without claim or GRANT_AUTH_UNIFY_CERT');
    }
  }

  // 4. txReplayLog & repeatableReplayGuard tamper protection
  if (JSON.stringify(after.txReplayLog) !== expectedTxReplayLogJson) {
    violations.push('txReplayLog was tampered with by state mutation callback');
  }
  if (JSON.stringify(after.repeatableReplayGuard) !== expectedRepeatableGuardJson) {
    violations.push('repeatableReplayGuard was tampered with by state mutation callback');
  }

  // 5. Monotonic progression & explicit authorization for privileged transitions
  if (after.daoFruit < before.daoFruit) {
    violations.push(`daoFruit regressed from ${before.daoFruit} to ${after.daoFruit}`);
  } else if (after.daoFruit > before.daoFruit && !hasAuth(req, 'GRANT_DAO_FRUIT_ADVANCE')) {
    violations.push(`Unauthorized daoFruit advance (${before.daoFruit} -> ${after.daoFruit}) without GRANT_DAO_FRUIT_ADVANCE`);
  }

  if (stageIndex(after.realmStage) < stageIndex(before.realmStage)) {
    violations.push(`realmStage regressed from ${before.realmStage} to ${after.realmStage}`);
  } else if (stageIndex(after.realmStage) > stageIndex(before.realmStage) && !hasAuth(req, 'GRANT_STAGE_BREAKTHROUGH')) {
    violations.push(`Unauthorized realmStage advance (${before.realmStage} -> ${after.realmStage}) without GRANT_STAGE_BREAKTHROUGH`);
  }

  if (permissionIndex(after.authorityTier) < permissionIndex(before.authorityTier)) {
    violations.push(`authorityTier regressed from ${before.authorityTier} to ${after.authorityTier}`);
  } else if (permissionIndex(after.authorityTier) > permissionIndex(before.authorityTier) && !hasAuth(req, 'GRANT_PERMISSION_UPGRADE')) {
    violations.push(`Unauthorized authorityTier upgrade (${before.authorityTier} -> ${after.authorityTier}) without GRANT_PERMISSION_UPGRADE`);
  }

  if (endingIndex(after.endingsAndAchievements.highestEnding) < endingIndex(before.endingsAndAchievements.highestEnding)) {
    violations.push(`highestEnding regressed from ${String(before.endingsAndAchievements.highestEnding)} to ${String(after.endingsAndAchievements.highestEnding)}`);
  } else if (
    (endingIndex(after.endingsAndAchievements.highestEnding) > endingIndex(before.endingsAndAchievements.highestEnding) ||
      after.endingsAndAchievements.endingHistory.length > before.endingsAndAchievements.endingHistory.length) &&
    !hasAuth(req, 'GRANT_ENDING_RECORD')
  ) {
    violations.push('Unauthorized ending progression without GRANT_ENDING_RECORD');
  }

  // 6. breakthroughHistory monotonic prefix (cannot delete or mutate prior records)
  if (after.breakthroughHistory.length < before.breakthroughHistory.length) {
    violations.push(
      `breakthroughHistory shrunk from ${before.breakthroughHistory.length} to ${after.breakthroughHistory.length}`
    );
  } else {
    for (let i = 0; i < before.breakthroughHistory.length; i++) {
      if (JSON.stringify(after.breakthroughHistory[i]) !== JSON.stringify(before.breakthroughHistory[i])) {
        violations.push(`breakthroughHistory[${i}] was modified or deleted`);
        break;
      }
    }
  }

  // 7. proofStates monotonic & authorization-gated (blocks unauthorized S3 grants)
  for (const proofId of Object.keys(before.authoritiesAndProofs.proofStates)) {
    const prevP = before.authoritiesAndProofs.proofStates[proofId];
    const nextP = after.authoritiesAndProofs.proofStates[proofId];
    if (proofIndex(nextP) < proofIndex(prevP)) {
      violations.push(`proofStates.${proofId} regressed from ${prevP} to ${nextP}`);
    } else if (proofIndex(nextP) > proofIndex(prevP) && !hasAuth(req, 'GRANT_PROOF_UPGRADE')) {
      violations.push(`Unauthorized proofStates.${proofId} upgrade (${prevP} -> ${nextP}) without GRANT_PROOF_UPGRADE`);
    }
  }

  // 7b. WP-00 (F04): Entry activation & DaoExp migration protection
  if (before.unlocked && !after.unlocked) {
    violations.push('unlocked cannot regress from true to false');
  } else if (!before.unlocked && after.unlocked && !hasAuth(req, 'GRANT_V13_FORMAL_ENTRY')) {
    violations.push('Unauthorized unlocked=true activation without GRANT_V13_FORMAL_ENTRY');
  }
  if (
    (after.daoExp !== before.daoExp || after.daoExpReserve !== before.daoExpReserve) &&
    !hasAuth(req, 'GRANT_DAO_EXP_SETTLE') &&
    !hasAuth(req, 'GRANT_STAGE_BREAKTHROUGH')
  ) {
    violations.push('Unauthorized daoExp/daoExpReserve mutation without GRANT_DAO_EXP_SETTLE or GRANT_STAGE_BREAKTHROUGH');
  }

  // 8. Quarantine tampering forbidden
  if (Boolean(after.quarantine?.quarantined) !== Boolean(before.quarantine?.quarantined)) {
    violations.push('Transaction mutation cannot toggle quarantine state');
  }

  return {
    ok: violations.length === 0,
    violations,
  };
}

function rejectResult(
  originalState: Volume13State,
  txId: string,
  errorCode: V13TxErrorCode,
  errorDetail: string,
  persistenceAdapter?: V13PersistenceAdapter
): V13TransactionResult {
  return {
    ok: false,
    status: 'REJECTED',
    persistenceMode: persistenceAdapter ? 'PERSISTENCE_VERIFIED' : 'IN_MEMORY_ONLY',
    txId,
    errorCode,
    errorDetail,
    state: originalState,
    rolledBack: false,
    persisted: false,
    atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST',
  };
}

function rollbackResult(
  originalState: Volume13State,
  txId: string,
  errorCode: V13TxErrorCode,
  errorDetail: string,
  persistenceAdapter?: V13PersistenceAdapter
): V13TransactionResult {
  return {
    ok: false,
    status: 'ROLLED_BACK',
    persistenceMode: persistenceAdapter ? 'PERSISTENCE_VERIFIED' : 'IN_MEMORY_ONLY',
    txId,
    errorCode,
    errorDetail,
    state: originalState,
    rolledBack: true,
    persisted: false,
    atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST',
  };
}

/**
 * WP-02 / WP-03 / WP-05 / WP-06: Hardened atomic transaction engine for Volume 13.
 * Strict 9-step execution pipeline with pre/post transition invariant validation,
 * persistence exception & COMMIT_UNKNOWN handling, stale-snapshot conflict detection,
 * direct budget-placeholder blocking, and long-term repeatable event replay protection.
 */
export function executeV13Transaction(
  originalState: Volume13State,
  req: V13TransactionRequest,
  persistenceAdapter?: V13PersistenceAdapter,
  domainSeal?: unknown
): V13TransactionResult {
  // WP-00 (F01): Enforce formal transaction authorization boundary.
  // UI, IMPORT, and ordinary PLAYER callers are strictly forbidden from self-declaring
  // privileged authorizations or enabling test-only budget placeholder fixtures.
  const isExternalUntrustedChannel =
    req.callerChannel === 'UI' ||
    req.callerChannel === 'IMPORT' ||
    req.callerChannel === 'PLAYER';
  const hasValidSeal = isValidV13DomainAuthSeal(domainSeal);

  if (isExternalUntrustedChannel) {
    if ((req.authorizations && req.authorizations.length > 0) || req.allowBudgetPlaceholderFixture) {
      return rejectResult(
        originalState,
        req.txId,
        'TX_ERR_UNAUTHORIZED_CALLER_CHANNEL',
        `Caller channel ${req.callerChannel} cannot self-declare privileged authorizations or test fixture flags`,
        persistenceAdapter
      );
    }
  }
  if (req.callerChannel === 'PRODUCTION_DOMAIN_SERVICE' && !hasValidSeal) {
    return rejectResult(
      originalState,
      req.txId,
      'TX_ERR_UNAUTHORIZED_CALLER_CHANNEL',
      'PRODUCTION_DOMAIN_SERVICE channel requires a valid internal domain authorization seal',
      persistenceAdapter
    );
  }
  if (hasValidSeal && !domainSeal.isTestFixtureContext && req.allowBudgetPlaceholderFixture) {
    return rejectResult(
      originalState,
      req.txId,
      'TX_ERR_UNAUTHORIZED_CALLER_CHANNEL',
      'Production domain service call chain cannot set allowBudgetPlaceholderFixture=true',
      persistenceAdapter
    );
  }
  // Step 1: Quarantine & original state integrity check
  if (originalState.quarantine?.quarantined) {
    return rejectResult(
      originalState,
      req.txId,
      'TX_ERR_QUARANTINED_STATE',
      'Volume 13 state is quarantined; transactions are blocked',
      persistenceAdapter
    );
  }
  const origCheck = validateVolume13State(originalState);
  if (!origCheck.ok) {
    return rejectResult(
      originalState,
      req.txId,
      'TX_ERR_INVALID_ORIGINAL_STATE',
      origCheck.diagnostics.map((d) => `${d.code}:${d.field}`).join('; '),
      persistenceAdapter
    );
  }

  // Step 2: Block blind retries while a previous COMMIT_UNKNOWN is unresolved
  if (originalState.pendingCommitGuard !== null) {
    return rejectResult(
      originalState,
      req.txId,
      'TX_ERR_PENDING_COMMIT_UNKNOWN',
      `Pending COMMIT_UNKNOWN guard active for txId=${originalState.pendingCommitGuard.txId}; call confirmOrRecoverPendingV13Commit first`,
      persistenceAdapter
    );
  }

  // Step 3: Optimistic concurrency / stale-snapshot conflict check
  if (
    req.expectedStateRevision !== undefined &&
    req.expectedStateRevision !== originalState.stateRevision
  ) {
    return rejectResult(
      originalState,
      req.txId,
      'TX_ERR_STALE_SNAPSHOT_CONFLICT',
      `Expected stateRevision=${req.expectedStateRevision}, actual=${originalState.stateRevision}`,
      persistenceAdapter
    );
  }

  if (persistenceAdapter?.readCurrentRevision) {
    try {
      const liveRev = persistenceAdapter.readCurrentRevision();
      if (!liveRev.ok) {
        return rollbackResult(
          originalState,
          req.txId,
          'TX_ERR_PERSISTENCE_FAILED',
          liveRev.error ?? 'Failed to read current persisted revision',
          persistenceAdapter
        );
      }
      if (liveRev.revision !== originalState.stateRevision) {
        return rejectResult(
          originalState,
          req.txId,
          'TX_ERR_STALE_SNAPSHOT_CONFLICT',
          `Persisted stateRevision=${String(liveRev.revision)} conflicts with snapshot stateRevision=${originalState.stateRevision}`,
          persistenceAdapter
        );
      }
    } catch (err) {
      return rollbackResult(
        originalState,
        req.txId,
        'TX_ERR_PERSISTENCE_FAILED',
        err instanceof Error ? err.message : String(err),
        persistenceAdapter
      );
    }
  }

  // Step 4: Replay, permanent claim, budget-placeholder, and repeatable event guards
  if (hasRecentTxId(originalState.txReplayLog, req.txId)) {
    return rejectResult(
      originalState,
      req.txId,
      'TX_ERR_DUPLICATE_TX_ID',
      `Transaction ID ${req.txId} already recorded in txReplayLog`,
      persistenceAdapter
    );
  }

  const allPermanentClaims = [
    ...(req.permanentClaim ? [req.permanentClaim] : []),
    ...(req.additionalPermanentClaims ?? []),
  ];
  for (const claim of allPermanentClaims) {
    if (isBudgetPlaceholderClaimId(claim.category, claim.claimId) && !req.allowBudgetPlaceholderFixture) {
      return rejectResult(
        originalState,
        req.txId,
        'TX_ERR_BUDGET_PLACEHOLDER_FORBIDDEN',
        `Budget placeholder claimId "${claim.claimId}" is forbidden in production transactions`,
        persistenceAdapter
      );
    }
    if (
      hasPermanentClaim(
        originalState.permanentClaims,
        claim.category,
        claim.claimId
      )
    ) {
      return rejectResult(
        originalState,
        req.txId,
        'TX_ERR_DUPLICATE_PERMANENT_CLAIM',
        `Permanent claim ${claim.category}:${claim.claimId} already granted`,
        persistenceAdapter
      );
    }
  }

  if (req.repeatableEvent) {
    const repCheck = checkRepeatableEventAllowed(originalState.repeatableReplayGuard, req.repeatableEvent);
    if (!repCheck.ok && repCheck.errorCode) {
      return rejectResult(
        originalState,
        req.txId,
        repCheck.errorCode,
        repCheck.errorDetail ?? 'Repeatable event replay blocked',
        persistenceAdapter
      );
    }
  }

  // Step 5: Permission, stage, and currency pre-checks
  if (req.requiredPermission) {
    if (permissionIndex(originalState.authorityTier) < permissionIndex(req.requiredPermission)) {
      return rejectResult(
        originalState,
        req.txId,
        'TX_ERR_INSUFFICIENT_PERMISSION',
        `Requires ${req.requiredPermission}, current=${originalState.authorityTier}`,
        persistenceAdapter
      );
    }
  }

  if (req.requiredStage) {
    if (stageIndex(originalState.realmStage) < stageIndex(req.requiredStage)) {
      return rejectResult(
        originalState,
        req.txId,
        'TX_ERR_INSUFFICIENT_STAGE',
        `Requires ${req.requiredStage}, current=${originalState.realmStage}`,
        persistenceAdapter
      );
    }
  }

  if (req.costs) {
    for (const [k, rawVal] of Object.entries(req.costs)) {
      const key = k as keyof typeof originalState.currencies;
      if (!V13_CURRENCY_KEYS.includes(key)) {
        return rejectResult(
          originalState,
          req.txId,
          'TX_ERR_INVALID_COST_OR_REWARD',
          `Unknown currency cost key: ${k}`,
          persistenceAdapter
        );
      }
      if (typeof rawVal !== 'number' || !Number.isSafeInteger(rawVal) || rawVal < 0) {
        return rejectResult(
          originalState,
          req.txId,
          'TX_ERR_INVALID_COST_OR_REWARD',
          `Invalid cost for ${k}: ${String(rawVal)}`,
          persistenceAdapter
        );
      }
      if (originalState.currencies[key] < rawVal) {
        return rejectResult(
          originalState,
          req.txId,
          'TX_ERR_INSUFFICIENT_CURRENCY',
          `Insufficient ${k}: need=${rawVal}, have=${originalState.currencies[key]}`,
          persistenceAdapter
        );
      }
    }

    // D124: Enforce V13_ORIGIN_RECONSTRUCTION_RESERVE on rare-spend transactions (A5, D10, equipment, etc.),
    // while strictly exempting mainline breakthroughs, Guardian Q10/Q11 route, and RW06's own startup.
    if ((req.costs.world_heart ?? 0) > 0 || (req.costs.transcend_mark ?? 0) > 0) {
      const isMainlineBreakthrough =
        hasAuth(req, 'GRANT_STAGE_BREAKTHROUGH') || req.actionType.includes('BREAKTHROUGH');
      const category = isMainlineBreakthrough
        ? 'MAINLINE_BREAKTHROUGH'
        : req.actionType.includes('AUTH_UPGRADE')
          ? 'AUTHORITY_A5'
          : req.actionType.includes('DAO_UPGRADE')
            ? 'DAO_D10'
            : 'EQUIPMENT_OR_TX';
      const reserveEval = evaluateOriginReconstructionReserve(originalState, req.costs, {
        category,
        actionType: req.actionType,
      });
      if (!reserveEval.allowed) {
        return rejectResult(
          originalState,
          req.txId,
          'ERR_V13_ORIGIN_RECONSTRUCTION_RESERVE',
          reserveEval.reasonZh,
          persistenceAdapter
        );
      }
    }
  }

  if (req.rewards) {
    for (const [k, rawVal] of Object.entries(req.rewards)) {
      const key = k as keyof typeof originalState.currencies;
      if (!V13_CURRENCY_KEYS.includes(key)) {
        return rejectResult(
          originalState,
          req.txId,
          'TX_ERR_INVALID_COST_OR_REWARD',
          `Unknown currency reward key: ${k}`,
          persistenceAdapter
        );
      }
      if (typeof rawVal !== 'number' || !Number.isSafeInteger(rawVal) || rawVal < 0) {
        return rejectResult(
          originalState,
          req.txId,
          'TX_ERR_INVALID_COST_OR_REWARD',
          `Invalid reward for ${k}: ${String(rawVal)}`,
          persistenceAdapter
        );
      }
    }
  }

  // Step 6: Clone candidate and apply transactional mutations
  const candidate = deepClone(originalState);

  if (req.costs) {
    for (const [k, val] of Object.entries(req.costs)) {
      const key = k as keyof typeof candidate.currencies;
      if (typeof val === 'number') {
        candidate.currencies[key] -= val;
      }
    }
  }

  if (req.rewards) {
    for (const [k, val] of Object.entries(req.rewards)) {
      const key = k as keyof typeof candidate.currencies;
      if (typeof val === 'number') {
        candidate.currencies[key] += val;
      }
    }
  }

  for (const claim of allPermanentClaims) {
    recordPermanentClaim(
      candidate.permanentClaims,
      claim.category,
      claim.claimId
    );
    if (claim.category === 'authUnifyCert') {
      candidate.authoritiesAndProofs.unificationCertCompleted = true;
    }
  }

  if (req.repeatableEvent) {
    recordRepeatableEvent(candidate.repeatableReplayGuard, req.repeatableEvent);
  }
  const expectedRepeatableGuardJson = JSON.stringify(candidate.repeatableReplayGuard);

  const expectedReplayLog = appendTxReplayLog(candidate.txReplayLog, {
    txId: req.txId,
    actionType: req.actionType,
    timestamp: req.timestamp,
    outcome: 'COMMITTED',
  });
  candidate.txReplayLog = expectedReplayLog;
  const expectedTxReplayLogJson = JSON.stringify(expectedReplayLog);

  candidate.stateRevision = originalState.stateRevision + 1;

  if (req.applyStateMutation) {
    try {
      req.applyStateMutation(candidate);
    } catch (err) {
      return rollbackResult(
        originalState,
        req.txId,
        'TX_ERR_MUTATION_THREW',
        err instanceof Error ? err.message : String(err),
        persistenceAdapter
      );
    }
  }

  // Step 7: Full candidate structural validation
  const candValidation = validateVolume13State(candidate);
  if (!candValidation.ok) {
    return rollbackResult(
      originalState,
      req.txId,
      'TX_ERR_CANDIDATE_VALIDATION_FAILED',
      candValidation.diagnostics.map((d) => `${d.code}:${d.field}`).join('; '),
      persistenceAdapter
    );
  }

  // Step 8: Separate pre/post state-transition invariant validation
  const transitionCheck = validateV13StateTransition(
    originalState,
    candidate,
    req,
    expectedTxReplayLogJson,
    expectedRepeatableGuardJson
  );
  if (!transitionCheck.ok) {
    return rollbackResult(
      originalState,
      req.txId,
      'TX_ERR_TRANSITION_INVARIANT_VIOLATION',
      transitionCheck.violations.join('; '),
      persistenceAdapter
    );
  }

  // Step 9: Persist (if adapter provided) with full exception & COMMIT_UNKNOWN protection
  if (persistenceAdapter) {
    try {
      const persisted = persistenceAdapter.persist(candidate);
      if (persisted.ok) {
        return {
          ok: true,
          status: 'COMMITTED',
          persistenceMode: 'PERSISTENCE_VERIFIED',
          txId: req.txId,
          errorCode: null,
          errorDetail: null,
          state: candidate,
          rolledBack: false,
          persisted: true,
          atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST',
        };
      }

      if (persisted.outcomeUnknown || persisted.writeAttempted) {
        const guarded = deepClone(originalState);
        guarded.pendingCommitGuard = {
          txId: req.txId,
          expectedRevision: candidate.stateRevision,
          actionType: req.actionType,
          recordedAt: req.timestamp,
        };
        return {
          ok: false,
          status: 'COMMIT_UNKNOWN',
          persistenceMode: 'COMMIT_UNKNOWN',
          txId: req.txId,
          errorCode: 'TX_ERR_PERSISTENCE_OUTCOME_UNKNOWN',
          errorDetail: persisted.error ?? 'Persistence outcome unknown after write attempt',
          state: guarded,
          rolledBack: false,
          persisted: false,
          atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST',
        };
      }

      return rollbackResult(
        originalState,
        req.txId,
        'TX_ERR_PERSISTENCE_FAILED',
        persisted.error ?? 'Persistence adapter returned ok=false',
        persistenceAdapter
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      const errObj = err as { preWrite?: boolean; outcomeUnknown?: boolean; writeAttempted?: boolean; name?: string } | null;
      // WP-00 (F03): Only definitive pre-write failure (explicit preWrite=true or QuotaExceededError)
      // may roll back. ANY ordinary/unclassified exception thrown during persist() cannot prove
      // the write did not land and MUST conservatively enter COMMIT_UNKNOWN with pendingCommitGuard.
      const isDefinitivePreWriteFailure =
        errObj?.preWrite === true ||
        errObj?.name === 'QuotaExceededError' ||
        /QuotaExceededError/i.test(msg);

      if (!isDefinitivePreWriteFailure) {
        const guarded = deepClone(originalState);
        guarded.pendingCommitGuard = {
          txId: req.txId,
          expectedRevision: candidate.stateRevision,
          actionType: req.actionType,
          recordedAt: req.timestamp,
        };
        return {
          ok: false,
          status: 'COMMIT_UNKNOWN',
          persistenceMode: 'COMMIT_UNKNOWN',
          txId: req.txId,
          errorCode: 'TX_ERR_PERSISTENCE_OUTCOME_UNKNOWN',
          errorDetail: msg,
          state: guarded,
          rolledBack: false,
          persisted: false,
          atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST',
        };
      }

      return rollbackResult(
        originalState,
        req.txId,
        'TX_ERR_PERSISTENCE_FAILED',
        msg,
        persistenceAdapter
      );
    }
  }

  return {
    ok: true,
    status: 'COMMITTED',
    persistenceMode: 'IN_MEMORY_ONLY',
    txId: req.txId,
    errorCode: null,
    errorDetail: null,
    state: candidate,
    rolledBack: false,
    persisted: false,
    atomicityBoundary: 'IN_MEMORY_ATOMIC_SINGLE_RECORD_PERSIST',
  };
}

export interface V13PendingCommitRecoveryResult {
  ok: boolean;
  resolution:
    | 'NO_PENDING_COMMIT'
    | 'CONFIRMED_COMMITTED'
    | 'CONFIRMED_NOT_COMMITTED_CLEARED'
    | 'STILL_UNKNOWN';
  state: Volume13State;
  errorDetail: string | null;
}

/**
 * WP-03 (P1-01): Explicit read-confirm / recovery API for COMMIT_UNKNOWN states.
 * Never allows blind retry: queries persistenceAdapter.confirmCommitted(txId)
 * and either adopts the confirmed persisted state or clears pendingCommitGuard if confirmed absent.
 */
export function confirmOrRecoverPendingV13Commit(
  state: Volume13State,
  persistenceAdapter: V13PersistenceAdapter
): V13PendingCommitRecoveryResult {
  const guard = state.pendingCommitGuard;
  if (!guard) {
    return {
      ok: true,
      resolution: 'NO_PENDING_COMMIT',
      state,
      errorDetail: null,
    };
  }

  if (!persistenceAdapter.confirmCommitted) {
    return {
      ok: false,
      resolution: 'STILL_UNKNOWN',
      state,
      errorDetail: 'Persistence adapter does not implement confirmCommitted()',
    };
  }

  try {
    const check = persistenceAdapter.confirmCommitted(guard.txId);
    if (!check.ok) {
      return {
        ok: false,
        resolution: 'STILL_UNKNOWN',
        state,
        errorDetail: check.error ?? 'Failed to confirm pending commit status',
      };
    }

    if (check.committed === true && check.state) {
      const recovered = deepClone(check.state);
      recovered.pendingCommitGuard = null;
      const valid = validateVolume13State(recovered);
      if (!valid.ok) {
        return {
          ok: false,
          resolution: 'STILL_UNKNOWN',
          state,
          errorDetail: `Confirmed persisted state failed validation: ${valid.diagnostics.map((d) => d.code).join(', ')}`,
        };
      }
      return {
        ok: true,
        resolution: 'CONFIRMED_COMMITTED',
        state: recovered,
        errorDetail: null,
      };
    }

    if (check.committed === false) {
      const cleared = deepClone(state);
      cleared.pendingCommitGuard = null;
      return {
        ok: true,
        resolution: 'CONFIRMED_NOT_COMMITTED_CLEARED',
        state: cleared,
        errorDetail: null,
      };
    }

    return {
      ok: false,
      resolution: 'STILL_UNKNOWN',
      state,
      errorDetail: 'confirmCommitted returned indeterminate state',
    };
  } catch (err) {
    return {
      ok: false,
      resolution: 'STILL_UNKNOWN',
      state,
      errorDetail: err instanceof Error ? err.message : String(err),
    };
  }
}
