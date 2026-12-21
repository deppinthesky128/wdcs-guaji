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
import { mintV13DomainAuthSeal } from './authorityToken';
import {
  V13_PRE_T12_MAX_DAO_FRUIT,
  V13_STAGE_CONFIG_MAP,
  V13_T12_BREAKTHROUGH_DAO_FRUIT_GRANT,
} from './realmConfig';

export interface V13BreakthroughRequest {
  targetStage: V13RealmStage;
  txId: string;
  timestamp: number;
  persistenceAdapter?: V13PersistenceAdapter;
  /** Optional explicit test-fixture flag for T12/RB23 contract verification (never used by UI/players) */
  isTestFixtureContext?: boolean;
}

export interface V13BreakthroughResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  volume13State: Volume13State | undefined;
  copperDeducted: number;
  rolledBack: boolean;
}

/**
 * WP-02 & WP-09: Formal T00 -> T12 sequential atomic breakthrough service.
 * - Zero stage skipping (strictly currentIndex + 1).
 * - Zero random failure rate.
 * - Failure/cancellation deducts ZERO V13 resources and ZERO host copper.
 * - Enforces cross-namespace atomicity between V13 currencies and hostState.copper.
 * - T12 atomically verifies T11 + Q10 + DaoExp + 285 DaoFruit + 7/7 proofs S2 + 7/7 authorities A4
 *   + C_AUTH_UNIFY_CERT + RB23 victory + resources + copper, and atomically grants:
 *   T12 + Q11 + DaoFruit(+15 -> 300) + 7/7 proofs S3 + breakthroughHistory + permanent voucher.
 * - NEVER grants Q12, FB01 first clear, or true ending!
 */
export function executeV13Breakthrough(
  hostState: GameState,
  req: V13BreakthroughRequest
): V13BreakthroughResult {
  const v13 = hostState.volume13;
  if (!v13 || v13.unlocked !== true) {
    return {
      ok: false,
      errorCode: 'ERR_V13_NOT_UNLOCKED',
      errorDetail: 'Volume 13 is not unlocked',
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
    };
  }

  const curIdx = V13_REALM_STAGES.indexOf(v13.realmStage);
  const tgtIdx = V13_REALM_STAGES.indexOf(req.targetStage);
  if (tgtIdx !== curIdx + 1) {
    return {
      ok: false,
      errorCode: 'ERR_V13_STAGE_SKIP_OR_INVALID',
      errorDetail: `Strict sequential breakthrough required: current=${v13.realmStage}, requested=${req.targetStage}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
    };
  }

  const cfg = V13_STAGE_CONFIG_MAP[req.targetStage];

  // 1. Permission prerequisite
  if (
    V13_PERMISSION_LEVELS.indexOf(v13.authorityTier) <
    V13_PERMISSION_LEVELS.indexOf(cfg.requiredPermission)
  ) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INSUFFICIENT_PERMISSION',
      errorDetail: `Breakthrough to ${cfg.stage} requires ${cfg.requiredPermission}, current=${v13.authorityTier}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
    };
  }

  // 2. DaoExp prerequisite (active pool + legal overflow reserve)
  const reqExp = BigInt(cfg.daoExpRequired);
  const curPool = BigInt(v13.daoExp);
  const curReserve = BigInt(v13.daoExpReserve);
  if (curPool + curReserve < reqExp) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INSUFFICIENT_DAO_EXP',
      errorDetail: `Breakthrough to ${cfg.stage} requires daoExp=${reqExp.toString()}, have=${(curPool + curReserve).toString()}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
    };
  }

  // 3. DaoFruit prerequisite
  if (v13.daoFruit < cfg.daoFruitRequired) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INSUFFICIENT_DAO_FRUIT',
      errorDetail: `Breakthrough to ${cfg.stage} requires daoFruit=${cfg.daoFruitRequired}, have=${v13.daoFruit}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
    };
  }

  // 4. Host copper pre-check BEFORE touching V13 currencies (cross-namespace atomicity!)
  const hostCopper = typeof hostState.copper === 'number' && Number.isFinite(hostState.copper) ? hostState.copper : 0;
  if (hostCopper < cfg.copperFee) {
    return {
      ok: false,
      errorCode: 'ERR_V13_INSUFFICIENT_COPPER',
      errorDetail: `Breakthrough to ${cfg.stage} requires copper=${cfg.copperFee}, have=${hostCopper}`,
      volume13State: v13,
      copperDeducted: 0,
      rolledBack: false,
    };
  }

  // 5. WP-09: T12 extra frozen prerequisites
  const isT12 = cfg.stage === 'T12';
  if (isT12) {
    if (v13.daoFruit < V13_PRE_T12_MAX_DAO_FRUIT) {
      return {
        ok: false,
        errorCode: 'ERR_V13_T12_REQUIRES_285_DAO_FRUIT',
        errorDetail: `T12 requires daoFruit >= 285, have=${v13.daoFruit}`,
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: false,
      };
    }
    const allProofsS2 = V13Registry.proofs.every(
      (p) => v13.authoritiesAndProofs.proofStates[p.id] === 'S2'
    );
    if (!allProofsS2) {
      return {
        ok: false,
        errorCode: 'ERR_V13_T12_REQUIRES_7_PROOFS_S2',
        errorDetail: 'T12 requires all 7 proofs at state S2',
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: false,
      };
    }
    const allAuthA4 = V13Registry.authorities.every(
      (a) => (v13.authoritiesAndProofs.authorityLevels[a.id] ?? 0) >= 4
    );
    if (!allAuthA4) {
      return {
        ok: false,
        errorCode: 'ERR_V13_T12_REQUIRES_7_AUTHORITIES_A4',
        errorDetail: 'T12 requires all 7 authorities at level >= A4',
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: false,
      };
    }
    if (!v13.permanentClaims.authUnifyCert || !v13.authoritiesAndProofs.unificationCertCompleted) {
      return {
        ok: false,
        errorCode: 'ERR_V13_T12_REQUIRES_AUTH_UNIFY_CERT',
        errorDetail: 'T12 requires C_AUTH_UNIFY_CERT completion',
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: false,
      };
    }
    if (!v13.permanentClaims.bossFirstClear.includes('RB23')) {
      return {
        ok: false,
        errorCode: 'ERR_V13_T12_REQUIRES_RB23_CLEAR',
        errorDetail: 'T12 requires verified RB23 victory & unification qualification',
        volume13State: v13,
        copperDeducted: 0,
        rolledBack: false,
      };
    }
  }

  // 6. Compute post-breakthrough DaoExp + reserve rollover (zero exp discarded!)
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

  const seal = mintV13DomainAuthSeal('realmService', cfg.txEventId, Boolean(req.isTestFixtureContext));

  const txRes = executeV13Transaction(
    v13,
    {
      txId: req.txId,
      actionType: `V13_BREAKTHROUGH:${cfg.stage}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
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
      rolledBack: txRes.rolledBack,
    };
  }

  // Commit cross-namespace copper deduction ONLY after V13 atomic transaction succeeded
  hostState.copper = hostCopper - cfg.copperFee;
  hostState.volume13 = txRes.state;

  return {
    ok: true,
    errorCode: null,
    errorDetail: null,
    volume13State: txRes.state,
    copperDeducted: cfg.copperFee,
    rolledBack: false,
  };
}
