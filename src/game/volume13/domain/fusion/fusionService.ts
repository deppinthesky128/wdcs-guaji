/**
 * WP-06: Executable Research Engine for all 36 Basic Fusions & 12 Advanced Fusions.
 */

import type { GameState } from '../../../types';
import {
  V13_PERMISSION_LEVELS,
  type V13FusionResearchTier,
  type V13PersistenceAdapter,
  type Volume13State,
} from '../../types';
import { executeV13Transaction } from '../../transactions/txEngine';
import { mintV13DomainAuthSeal } from '../authorityToken';
import {
  makeCanonicalDaoPairKey,
  V13_ADVANCED_FUSION_MAP,
  V13_BASIC_FUSION_BY_PAIR,
  V13_BASIC_FUSION_MAP,
} from './fusionRegistry';
import {
  V13_A02_ADVANCED_FUSION_COSTS,
  V13_A02_BASIC_FUSION_COSTS,
  V13_FORMAL_ECONOMIC_AUTHORITY_VERSION,
} from '../../economy/authority02FrozenRegistry';
import {
  V13_FORMAL_PAYMENT_LEDGER_LIMIT,
  isValidV13HostStateForPayment,
} from '../../economy/atomicPaymentService';

export interface V13FusionOpResult {
  ok: boolean;
  errorCode: string | null;
  errorDetail: string | null;
  fusionId: string | null;
  state: Volume13State;
}

export function discoverAndResearchBasicFusion(
  state: Volume13State,
  req: {
    daoA: string;
    daoB: string;
    targetTier: 1 | 2 | 3; // 1=初悟(D3), 2=精通(D5), 3=圆满(D8)
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): V13FusionOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', fusionId: null, state };
  }
  if (req.daoA === req.daoB) {
    return {
      ok: false,
      errorCode: 'ERR_V13_SELF_FUSION_FORBIDDEN',
      errorDetail: `Self-fusion (${req.daoA}+${req.daoB}) is strictly prohibited`,
      fusionId: null,
      state,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q6')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_FUSION_PERMISSION_NOT_MET',
      errorDetail: `Fusion research requires permission >= Q6, current=${state.authorityTier}`,
      fusionId: null,
      state,
    };
  }

  const pairKey = makeCanonicalDaoPairKey(req.daoA, req.daoB);
  const def = V13_BASIC_FUSION_BY_PAIR[pairKey];
  if (!def) {
    return {
      ok: false,
      errorCode: 'ERR_V13_UNKNOWN_FUSION_PAIR',
      errorDetail: `No registered basic fusion for unordered pair ${pairKey}`,
      fusionId: null,
      state,
    };
  }

  const curTier = (state.daosAndFusions.basicFusionLevels?.[def.fusionId] ?? 0) as V13FusionResearchTier;
  if (req.targetTier <= curTier) {
    return {
      ok: false,
      errorCode: 'ERR_V13_FUSION_ALREADY_RESEARCHED',
      errorDetail: `Basic fusion ${def.fusionId} is already at tier ${curTier}`,
      fusionId: def.fusionId,
      state,
    };
  }
  if (req.targetTier !== curTier + 1) {
    return {
      ok: false,
      errorCode: 'ERR_V13_FUSION_TIER_SKIP_FORBIDDEN',
      errorDetail: `Basic fusion ${def.fusionId} must advance sequentially from tier ${curTier} to ${curTier + 1}`,
      fusionId: def.fusionId,
      state,
    };
  }

  const minDaoLv = def.tierMinDaoLevels[req.targetTier];
  const lvA = state.daosAndFusions.daoLevels[def.daoA] ?? 0;
  const lvB = state.daosAndFusions.daoLevels[def.daoB] ?? 0;
  if (lvA < minDaoLv || lvB < minDaoLv) {
    return {
      ok: false,
      errorCode: 'ERR_V13_FUSION_DAO_LEVEL_NOT_MET',
      errorDetail: `Tier ${req.targetTier} of ${def.fusionId} requires ${def.daoA} & ${def.daoB} >= D${minDaoLv} (got D${lvA}, D${lvB})`,
      fusionId: def.fusionId,
      state,
    };
  }

  const costs = def.tierCosts[req.targetTier];
  const formalAll9 = V13_A02_BASIC_FUSION_COSTS[def.fusionId]?.[req.targetTier];
  const copperCost = formalAll9?.copper ?? 0;
  if (copperCost > 0) {
    if (!req.hostState || !isValidV13HostStateForPayment(req.hostState)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_HOST_STATE_REQUIRED_FOR_COPPER_PAYMENT',
        errorDetail: `Basic fusion ${def.fusionId}:T${req.targetTier} requires genuine hostState to validate and deduct copper=${copperCost}`,
        fusionId: def.fusionId,
        state,
      };
    }
    if (req.hostState.copper < copperCost) {
      return {
        ok: false,
        errorCode: 'ERR_V13_INSUFFICIENT_COPPER',
        errorDetail: `Basic fusion ${def.fusionId}:T${req.targetTier} requires host copper=${copperCost}, have=${req.hostState.copper}`,
        fusionId: def.fusionId,
        state,
      };
    }
  }
  const copperBefore = req.hostState ? req.hostState.copper : 0;
  const copperAfter = req.hostState ? copperBefore - copperCost : 0;
  const authSeal = mintV13DomainAuthSeal('fusionService', `V13_BASIC_FUSION:${def.fusionId}:T${req.targetTier}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_BASIC_FUSION:${def.fusionId}:T${req.targetTier}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_FUSION_RESEARCH'],
      costs,
      permanentClaim: {
        category: 'questOneTime',
        claimId: `BASIC_FUSION:${def.fusionId}:T${req.targetTier}`,
      },
      applyStateMutation: (draft) => {
        if (!draft.daosAndFusions.basicFusionLevels) draft.daosAndFusions.basicFusionLevels = {};
        draft.daosAndFusions.basicFusionLevels[def.fusionId] = req.targetTier;
        if (!draft.daosAndFusions.unlockedBasicFusions.includes(def.fusionId)) {
          draft.daosAndFusions.unlockedBasicFusions.push(def.fusionId);
        }
        draft.economicAuthorityVersion = V13_FORMAL_ECONOMIC_AUTHORITY_VERSION;
        const ledger = draft.economicPaymentLedger ?? [];
        ledger.push({
          transactionId: req.txId,
          timestampMs: req.timestamp,
          saveSlotId: 'active',
          actionId: `V13_BASIC_FUSION:${def.fusionId}:T${req.targetTier}`,
          productionConfigId: `BASIC_FUSION:${def.fusionId}:T${req.targetTier}`,
          fromLevel: curTier,
          targetLevel: req.targetTier,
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
          callChain: 'fusionService.discoverAndResearchBasicFusion',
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

  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    fusionId: def.fusionId,
    state: txRes.state,
  };
}

export function researchAdvancedFusion(
  state: Volume13State,
  req: {
    advancedFusionId: string;
    txId: string;
    timestamp: number;
    persistenceAdapter?: V13PersistenceAdapter;
    hostState?: GameState;
  }
): V13FusionOpResult {
  if (!state.unlocked) {
    return { ok: false, errorCode: 'ERR_V13_NOT_UNLOCKED', errorDetail: 'Volume 13 is not unlocked', fusionId: null, state };
  }
  const def = V13_ADVANCED_FUSION_MAP[req.advancedFusionId];
  if (!def) {
    return {
      ok: false,
      errorCode: 'ERR_V13_UNKNOWN_ADVANCED_FUSION',
      errorDetail: `Unknown advanced fusion ${req.advancedFusionId}`,
      fusionId: null,
      state,
    };
  }
  if (state.daosAndFusions.unlockedAdvancedFusions.includes(def.fusionId)) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ADVANCED_FUSION_ALREADY_UNLOCKED',
      errorDetail: `Advanced fusion ${def.fusionId} is already researched`,
      fusionId: def.fusionId,
      state,
    };
  }
  if (V13_PERMISSION_LEVELS.indexOf(state.authorityTier) < V13_PERMISSION_LEVELS.indexOf('Q7')) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ADVANCED_FUSION_PERMISSION_NOT_MET',
      errorDetail: `Advanced fusion ${def.fusionId} requires permission >= Q7, current=${state.authorityTier}`,
      fusionId: def.fusionId,
      state,
    };
  }
  if (def.requiresT12 && state.realmStage !== 'T12') {
    return {
      ok: false,
      errorCode: 'ERR_V13_ADVANCED_FUSION_REQUIRES_T12',
      errorDetail: `Advanced fusion ${def.fusionId} is T12-only`,
      fusionId: def.fusionId,
      state,
    };
  }

  const base = V13_BASIC_FUSION_MAP[def.derivedFromBasicFusionId];
  const baseTier = state.daosAndFusions.basicFusionLevels?.[def.derivedFromBasicFusionId] ?? 0;
  if (!base || baseTier < def.requiredBasicTier) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ADVANCED_FUSION_BASE_PREREQ_NOT_MET',
      errorDetail: `Advanced fusion ${def.fusionId} requires ${def.derivedFromBasicFusionId} at tier ${def.requiredBasicTier} (current=${baseTier})`,
      fusionId: def.fusionId,
      state,
    };
  }

  const lvA = state.daosAndFusions.daoLevels[def.daoA] ?? 0;
  const lvB = state.daosAndFusions.daoLevels[def.daoB] ?? 0;
  if (lvA < def.unlockDaoLevel || lvB < def.unlockDaoLevel) {
    return {
      ok: false,
      errorCode: 'ERR_V13_ADVANCED_FUSION_DAO_LEVEL_NOT_MET',
      errorDetail: `Advanced fusion ${def.fusionId} requires ${def.daoA} & ${def.daoB} >= D${def.unlockDaoLevel}`,
      fusionId: def.fusionId,
      state,
    };
  }

  const formalAll9 = V13_A02_ADVANCED_FUSION_COSTS[def.fusionId];
  const copperCost = formalAll9?.copper ?? 0;
  if (copperCost > 0) {
    if (!req.hostState || !isValidV13HostStateForPayment(req.hostState)) {
      return {
        ok: false,
        errorCode: 'ERR_V13_HOST_STATE_REQUIRED_FOR_COPPER_PAYMENT',
        errorDetail: `Advanced fusion ${def.fusionId} requires genuine hostState to validate and deduct copper=${copperCost}`,
        fusionId: def.fusionId,
        state,
      };
    }
    if (req.hostState.copper < copperCost) {
      return {
        ok: false,
        errorCode: 'ERR_V13_INSUFFICIENT_COPPER',
        errorDetail: `Advanced fusion ${def.fusionId} requires host copper=${copperCost}, have=${req.hostState.copper}`,
        fusionId: def.fusionId,
        state,
      };
    }
  }
  const copperBefore = req.hostState ? req.hostState.copper : 0;
  const copperAfter = req.hostState ? copperBefore - copperCost : 0;
  const authSeal = mintV13DomainAuthSeal('fusionService', `V13_ADV_FUSION:${def.fusionId}`, false);
  const txRes = executeV13Transaction(
    state,
    {
      txId: req.txId,
      actionType: `V13_ADV_FUSION:${def.fusionId}`,
      timestamp: req.timestamp,
      callerChannel: 'PRODUCTION_DOMAIN_SERVICE',
      authorizations: ['GRANT_FUSION_RESEARCH'],
      costs: def.cost,
      permanentClaim: {
        category: 'questOneTime',
        claimId: `ADV_FUSION:${def.fusionId}`,
      },
      applyStateMutation: (draft) => {
        if (!draft.daosAndFusions.unlockedAdvancedFusions.includes(def.fusionId)) {
          draft.daosAndFusions.unlockedAdvancedFusions.push(def.fusionId);
        }
        draft.economicAuthorityVersion = V13_FORMAL_ECONOMIC_AUTHORITY_VERSION;
        const ledger = draft.economicPaymentLedger ?? [];
        ledger.push({
          transactionId: req.txId,
          timestampMs: req.timestamp,
          saveSlotId: 'active',
          actionId: `V13_ADV_FUSION:${def.fusionId}`,
          productionConfigId: `ADV_FUSION:${def.fusionId}`,
          fromLevel: 0,
          targetLevel: 1,
          costAll9: formalAll9 ?? {
            dao_origin: def.cost.dao_origin ?? 0,
            primal_source: def.cost.primal_source ?? 0,
            time_crystal: def.cost.time_crystal ?? 0,
            karma_shard: def.cost.karma_shard ?? 0,
            void_essence: def.cost.void_essence ?? 0,
            true_self_mark: def.cost.true_self_mark ?? 0,
            world_heart: def.cost.world_heart ?? 0,
            transcend_mark: def.cost.transcend_mark ?? 0,
            copper: copperCost,
          },
          balanceBefore: { ...state.currencies, copper: copperBefore },
          balanceAfter: { ...draft.currencies, copper: copperAfter },
          stateRevision: draft.stateRevision,
          callChain: 'fusionService.researchAdvancedFusion',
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

  return {
    ok: txRes.ok,
    errorCode: txRes.errorCode,
    errorDetail: txRes.errorDetail,
    fusionId: def.fusionId,
    state: txRes.state,
  };
}
