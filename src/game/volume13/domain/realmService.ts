import type { GameState } from '../../types';
import {
  V13_PERMISSION_LEVELS,
  V13_REALM_STAGES,
  type V13PersistenceAdapter,
  type V13RealmStage,
  type V13TxAuthorizationGrant,
  type Volume13State,
} from '../types';
import { V13Registry } from '../registry';
import { executeV13Transaction } from '../transactions/txEngine';
import { validateVolume13State } from '../validation/validator';
import type { V13HostPersistenceAdapter } from '../adapters/productionPersistence';
import {
  isValidV13TestFixtureSeal,
  mintV13DomainAuthSeal,
  type V13TestFixtureSeal,
} from './authorityToken';
import {
  V13_PRE_T12_MAX_DAO_FRUIT,
  V13_STAGE_CONFIG_MAP,
  V13_T12_BREAKTHROUGH_DAO_FRUIT_GRANT,
  validateV13BreakthroughPrerequisites,
} from './realmConfig';

export interface V13BreakthroughRequest {
  targetStage: V13RealmStage;
  txId: string;
  timestamp: number;
  /**
   * WP-02 (P0-02): Full-host atomic persistence adapter (persists complete GameState
   * containing BOTH host copper and volume13 in one atomic record).
   */
  hostPersistenceAdapter?: V13HostPersistenceAdapter;
  /**
   * Legacy V13-only persistence adapter — strictly REJECTED when copperFee > 0
   * to prevent cross-namespace split-brain!
   */
  persistenceAdapter?: V13PersistenceAdapter;
  /** Plain boolean flag is explicitly REJECTED; use Symbol-sealed testFixtureSeal in tests */
  isTestFixtureContext?: boolean;
  testFixtureSeal?: V13TestFixtureSeal;
}

export interface V13BreakthroughResult {
  ok: boolean;
  status: 'COMMITTED' | 'REJECTED' | 'ROLLED_BACK' | 'COMMIT_UNKNOWN';
  errorCode: string | null;
  errorDetail: string | null;
  volume13State: Volume13State | undefined;
  copperDeducted: number;
  rolledBack: boolean;
  persistedHostAtomic: boolean;
}

/**
 * WP-02 (P0-02) + WP-03 (P1-01) + WP-09:
 * Full-host atomic realm breakthrough transaction (T00 -> T01 -> ... -> T12).
 * 10-step atomic pipeline:
 * 1. Validate original complete GameState & volume13.
 * 2. Validate ALL business prerequisites (sequential stage, Q permission, DaoExp, DaoFruit,
 *    T01..T12 map/investigation/trial/post-stage/RB23 vouchers, V13 currencies, host copper, T12 extras).
 * 3. Enforce full-host atomic persistence when persisting copper-bearing breakthroughs.
 * 4. Build an independent deep-cloned candidate GameState.
 * 5. Execute V13 material/realm/permission/proof/fruit/history mutations AND host copper deduction
 *    inside the SAME candidate GameState (without mutating live hostState).
 * 6. Validate the complete candidate GameState (finite non-negative copper + validateVolume13State).
 * 7. Check host storage stateRevision conflict before write.
 * 8. Persist the complete candidate GameState in ONE single atomic write.
 * 9. On post-write exception/mismatch, enter COMMIT_UNKNOWN with pendingCommitGuard on original
 *    state without advancing live hostState (recoverable on reload via confirmOrRecoverPendingHostCommit).
 * 10. Commit live hostState.copper and hostState.volume13 ONLY after atomic host persistence succeeds.
 */
export function executeV13Breakthrough(
  hostState: GameState,
  req: V13BreakthroughRequest
): V13BreakthroughResult {
  const v13 = hostState.volume13;
  if (!v13 || v13.unlocked !== true) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_V13_NOT_UNLOCKED',
      errorDetail: 'Volume 13 is not unlocked',
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
      persistedHostAtomic: false,
    };
  }

  if (v13.pendingCommitGuard) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'TX_ERR_PENDING_COMMIT_UNKNOWN',
      errorDetail: `Pending COMMIT_UNKNOWN transaction ${v13.pendingCommitGuard.txId} must be confirmed or recovered before new breakthroughs`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
      persistedHostAtomic: false,
    };
  }

  const curIdx = V13_REALM_STAGES.indexOf(v13.realmStage);
  const tgtIdx = V13_REALM_STAGES.indexOf(req.targetStage);
  if (tgtIdx !== curIdx + 1 || req.targetStage === 'T00') {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_V13_STAGE_SKIP_OR_INVALID',
      errorDetail: `Strict sequential breakthrough required: current=${v13.realmStage}, requested=${req.targetStage}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
      persistedHostAtomic: false,
    };
  }

  const cfg = V13_STAGE_CONFIG_MAP[req.targetStage];

  // WP-02: Forbid V13-only persistence adapter when host copper is deducted
  if (req.persistenceAdapter && !req.hostPersistenceAdapter && cfg.copperFee > 0) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_V13_HOST_ATOMIC_PERSISTENCE_REQUIRED',
      errorDetail:
        'Breakthrough deducts host copper and MUST use hostPersistenceAdapter (full-host atomic persistence); V13-only persistenceAdapter is forbidden',
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
      persistedHostAtomic: false,
    };
  }

  // WP-03 (P1-01): Validate map completion, core investigation, chapter trial, T04 post-stage & T12 vouchers
  const prereqCheck = validateV13BreakthroughPrerequisites(v13, req.targetStage, {
    testFixtureSeal: req.testFixtureSeal,
    isTestFixtureContext: req.isTestFixtureContext,
  });
  if (!prereqCheck.ok) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: prereqCheck.errorCode,
      errorDetail: prereqCheck.errorDetail,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
      persistedHostAtomic: false,
    };
  }

  // 1. Permission prerequisite
  if (
    V13_PERMISSION_LEVELS.indexOf(v13.authorityTier) <
    V13_PERMISSION_LEVELS.indexOf(cfg.requiredPermission)
  ) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_V13_INSUFFICIENT_PERMISSION',
      errorDetail: `Breakthrough to ${cfg.stage} requires ${cfg.requiredPermission}, current=${v13.authorityTier}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
      persistedHostAtomic: false,
    };
  }

  // 2. DaoExp prerequisite
  const reqExp = BigInt(cfg.daoExpRequired);
  const curPool = BigInt(v13.daoExp);
  const curReserve = BigInt(v13.daoExpReserve);
  if (curPool + curReserve < reqExp) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_V13_INSUFFICIENT_DAO_EXP',
      errorDetail: `Breakthrough to ${cfg.stage} requires daoExp=${reqExp.toString()}, have=${(curPool + curReserve).toString()}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
      persistedHostAtomic: false,
    };
  }

  // 3. DaoFruit prerequisite
  if (v13.daoFruit < cfg.daoFruitRequired) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_V13_INSUFFICIENT_DAO_FRUIT',
      errorDetail: `Breakthrough to ${cfg.stage} requires daoFruit=${cfg.daoFruitRequired}, have=${v13.daoFruit}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
      persistedHostAtomic: false,
    };
  }

  // 4. Host copper check
  const hostCopper =
    typeof hostState.copper === 'number' && Number.isFinite(hostState.copper) ? hostState.copper : 0;
  if (hostCopper < cfg.copperFee) {
    return {
      ok: false,
      status: 'REJECTED',
      errorCode: 'ERR_V13_INSUFFICIENT_COPPER',
      errorDetail: `Breakthrough to ${cfg.stage} requires copper=${cfg.copperFee}, have=${hostCopper}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
      persistedHostAtomic: false,
    };
  }

  // 5. T12 extra frozen prerequisites (7/7 proofs S2, 7/7 authorities A4, 285 DaoFruit, C_AUTH_UNIFY_CERT, RB23)
  const isT12 = cfg.stage === 'T12';
  if (isT12) {
    if (v13.daoFruit < V13_PRE_T12_MAX_DAO_FRUIT) {
      return {
        ok: false,
        status: 'REJECTED',
        errorCode: 'ERR_V13_T12_REQUIRES_285_DAO_FRUIT',
        errorDetail: `T12 requires daoFruit >= 285, have=${v13.daoFruit}`,
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: false,
        persistedHostAtomic: false,
      };
    }
    const allProofsS2 = V13Registry.proofs.every(
      (p) => v13.authoritiesAndProofs.proofStates[p.id] === 'S2'
    );
    if (!allProofsS2) {
      return {
        ok: false,
        status: 'REJECTED',
        errorCode: 'ERR_V13_T12_REQUIRES_7_PROOFS_S2',
        errorDetail: 'T12 requires all 7 proofs (P01..P07) at state S2',
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: false,
        persistedHostAtomic: false,
      };
    }
    const allAuthA4 = V13Registry.authorities.every(
      (a) => (v13.authoritiesAndProofs.authorityLevels[a.id] ?? 0) >= 4
    );
    if (!allAuthA4) {
      return {
        ok: false,
        status: 'REJECTED',
        errorCode: 'ERR_V13_T12_REQUIRES_7_AUTHORITIES_A4',
        errorDetail: 'T12 requires all 7 authorities at level >= A4',
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: false,
        persistedHostAtomic: false,
      };
    }
  }

  // 6. Compute post-breakthrough DaoExp + reserve rollover
  const remainingTotalExp = curPool + curReserve - reqExp;
  let nextPool = 0n;
  let nextReserve = 0n;
  if (isT12) {
    nextPool = 0n;
    nextReserve = remainingTotalExp;
  } else {
    const afterNextStage = V13_REALM_STAGES[tgtIdx + 1];
    const nextStageCap = BigInt(V13_STAGE_CONFIG_MAP[afterNextStage].daoExpRequired);
    if (remainingTotalExp <= nextStageCap) {
      nextPool = remainingTotalExp;
      nextReserve = 0n;
    } else {
      nextPool = nextStageCap;
      nextReserve = remainingTotalExp - nextStageCap;
    }
  }

  const grants: V13TxAuthorizationGrant[] = isT12
    ? [
        'GRANT_STAGE_BREAKTHROUGH',
        'GRANT_PERMISSION_UPGRADE',
        'GRANT_DAO_FRUIT_ADVANCE',
        'GRANT_PROOF_UPGRADE',
      ]
    : ['GRANT_STAGE_BREAKTHROUGH'];

  const hasValidSeal = isValidV13TestFixtureSeal(req.testFixtureSeal);
  const seal = mintV13DomainAuthSeal('realmService', cfg.txEventId, hasValidSeal);

  // Step 3-5: Build independent complete candidate GameState (NO live mutation yet!)
  const candidateHost = structuredClone(hostState);
  const txRes = executeV13Transaction(
    candidateHost.volume13!,
    {
      txId: req.txId,
      actionType: `V13_BREAKTHROUGH:${cfg.stage}`,
      timestamp: req.timestamp,
      callerChannel: hasValidSeal ? 'TEST_FIXTURE' : 'PRODUCTION_DOMAIN_SERVICE',
      requiredPermission: cfg.requiredPermission,
      costs: cfg.costs,
      permanentClaim: {
        category: 'breakthroughReward',
        claimId: cfg.stage,
      },
      authorizations: grants,
      applyStateMutation: (draft) => {
        draft.realmStage = cfg.stage;
        draft.daoExp = nextPool.toString();
        draft.daoExpReserve = nextReserve.toString();
        const permAtBt = isT12 ? 'Q11' : draft.authorityTier;
        if (isT12) {
          draft.authorityTier = 'Q11';
          draft.daoFruit = Math.min(300, draft.daoFruit + V13_T12_BREAKTHROUGH_DAO_FRUIT_GRANT);
          for (const p of V13Registry.proofs) {
            draft.authoritiesAndProofs.proofStates[p.id] = 'S3';
          }
        }
        draft.breakthroughHistory.push({
          stage: cfg.stage,
          txId: req.txId,
          atTimestamp: req.timestamp,
          permissionAtBreakthrough: permAtBt,
        });
      },
    },
    undefined, // Never persist V13-only! Complete candidateHost is persisted atomically below.
    seal
  );

  if (!txRes.ok) {
    return {
      ok: false,
      status: txRes.status,
      errorCode: txRes.errorCode,
      errorDetail: txRes.errorDetail,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: txRes.rolledBack,
      persistedHostAtomic: false,
    };
  }

  // Apply host copper deduction into the SAME candidate GameState
  candidateHost.copper = hostCopper - cfg.copperFee;
  candidateHost.volume13 = txRes.state;

  // Step 6: Validate complete candidate GameState before persistence
  if (!Number.isFinite(candidateHost.copper) || candidateHost.copper < 0) {
    return {
      ok: false,
      status: 'ROLLED_BACK',
      errorCode: 'ERR_V13_CANDIDATE_HOST_COPPER_INVALID',
      errorDetail: `Invalid candidate host copper after deduction: ${String(candidateHost.copper)}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: true,
      persistedHostAtomic: false,
    };
  }
  const v13Validation = validateVolume13State(candidateHost.volume13);
  if (!v13Validation.ok) {
    return {
      ok: false,
      status: 'ROLLED_BACK',
      errorCode: 'TX_ERR_CANDIDATE_VALIDATION_FAILED',
      errorDetail: `Candidate V13 validation failed: ${v13Validation.diagnostics.map((d) => d.code).join(',')}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: true,
      persistedHostAtomic: false,
    };
  }

  // Step 7-9: Persist complete candidateHost atomically when hostPersistenceAdapter is provided
  if (req.hostPersistenceAdapter) {
    const revRead = req.hostPersistenceAdapter.readCurrentRevision();
    if (!revRead.ok) {
      return {
        ok: false,
        status: 'ROLLED_BACK',
        errorCode: 'TX_ERR_PERSISTENCE_FAILED',
        errorDetail: revRead.error ?? 'Failed to read current host stateRevision',
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: true,
        persistedHostAtomic: false,
      };
    }
    const persistedRev = revRead.revision ?? 0;
    if (persistedRev !== v13.stateRevision) {
      return {
        ok: false,
        status: 'REJECTED',
        errorCode: 'TX_ERR_STALE_SNAPSHOT_CONFLICT',
        errorDetail: `Host stateRevision conflict: memory=${v13.stateRevision}, persisted=${persistedRev}`,
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: true,
        persistedHostAtomic: false,
      };
    }

    const persistRes = req.hostPersistenceAdapter.persistHostState(candidateHost);
    if (!persistRes.ok) {
      if (persistRes.outcomeUnknown || persistRes.writeAttempted) {
        // Post-write ambiguous failure -> mark COMMIT_UNKNOWN without advancing copper/stage!
        v13.pendingCommitGuard = {
          txId: req.txId,
          expectedRevision: candidateHost.volume13.stateRevision,
          actionType: `V13_BREAKTHROUGH:${cfg.stage}`,
          recordedAt: req.timestamp,
        };
        return {
          ok: false,
          status: 'COMMIT_UNKNOWN',
          errorCode: 'TX_ERR_PERSISTENCE_OUTCOME_UNKNOWN',
          errorDetail: persistRes.error ?? 'Ambiguous post-write host persistence failure; reload/recovery required',
          volume13State: v13,
          copperDeducted: 0,
          rolledBack: false,
          persistedHostAtomic: false,
        };
      }
      // Clean pre-write failure -> full rollback, zero mutation!
      return {
        ok: false,
        status: 'ROLLED_BACK',
        errorCode: 'TX_ERR_PERSISTENCE_FAILED',
        errorDetail: persistRes.error ?? 'Pre-write host persistence failed',
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: true,
        persistedHostAtomic: false,
      };
    }
  }

  // Step 10: Commit authoritative in-memory GameState ONLY after full-host persistence succeeded
  hostState.copper = candidateHost.copper;
  hostState.volume13 = candidateHost.volume13;

  return {
    ok: true,
    status: 'COMMITTED',
    errorCode: null,
    errorDetail: null,
    volume13State: hostState.volume13,
    copperDeducted: cfg.copperFee,
    rolledBack: false,
    persistedHostAtomic: Boolean(req.hostPersistenceAdapter),
  };
}
