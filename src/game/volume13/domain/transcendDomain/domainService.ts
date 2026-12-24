import {
  V13_TX_REPLAY_LOG_LIMIT,
  type Volume13State,
  type V13DomainLevel,
} from '../../types';
import {
  isOfficialV13DomainId,
  type V13OfficialDomainId,
  type V13DomainCombatHook,
  type V13DomainCombatModifier,
} from '../../combat/domainHook';
import {
  V13_THREE_TRANSCEND_DOMAINS,
  V13_DOMAIN_UPGRADE_COSTS,
} from './domainRegistry';
import { evaluateOriginReconstructionReserve } from '../worldReconstruction/originReserveService';

export interface V13DomainUpgradeResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly domainId: string;
  readonly previousLevel: V13DomainLevel;
  readonly newLevel: V13DomainLevel;
  readonly state: Volume13State;
}

/**
 * WP-06: Formal domain unlock (L0->L1) and upgrade (L1->L5) through unified economy & txReplayLog.
 * Strictly limited to the 3 official domains (DOM-01, DOM-02, DOM-03).
 */
export function upgradeTranscendDomain(
  state: Volume13State,
  domainId: string,
  opts: { txId: string; timestamp?: number }
): V13DomainUpgradeResult {
  const prevLv: V13DomainLevel = state.domainsState.domainLevels[domainId] ?? 0;
  const fail = (errorCode: string): V13DomainUpgradeResult => ({
    ok: false,
    errorCode,
    domainId,
    previousLevel: prevLv,
    newLevel: prevLv,
    state,
  });

  if (!state.unlocked) return fail('ERR_V13_NOT_UNLOCKED');
  if (state.realmStage !== 'T12') return fail('ERR_DOMAIN_REQUIRES_T12');
  if (!isOfficialV13DomainId(domainId)) return fail('ERR_DOMAIN_ONLY_THREE_OFFICIAL_ALLOWED');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return fail('ERR_DUPLICATE_TX_ID');
  if (prevLv >= 5) return fail('ERR_DOMAIN_ALREADY_MAX_L5');

  const nextLv = (prevLv + 1) as 1 | 2 | 3 | 4 | 5;
  const cost = V13_DOMAIN_UPGRADE_COSTS.find((c) => c.targetLevel === nextLv)!;
  if (
    state.currencies.dao_origin < cost.daoOrigin ||
    state.currencies.void_essence < cost.voidEssence ||
    state.currencies.world_heart < cost.worldHeart ||
    state.currencies.transcend_mark < cost.transcendMark
  ) {
    return fail('ERR_INSUFFICIENT_DOMAIN_CURRENCY');
  }

  const reserveEval = evaluateOriginReconstructionReserve(
    state,
    { world_heart: cost.worldHeart, transcend_mark: cost.transcendMark },
    { category: 'TRANSCEND_DOMAIN', actionType: `DOMAIN_UPGRADE_${domainId}_L${nextLv}` }
  );
  if (!reserveEval.allowed) {
    return fail(reserveEval.errorCode!);
  }

  const ts = opts.timestamp ?? Date.now();
  const nextState: Volume13State = {
    ...state,
    stateRevision: state.stateRevision + 1,
    currencies: {
      ...state.currencies,
      dao_origin: state.currencies.dao_origin - cost.daoOrigin,
      void_essence: state.currencies.void_essence - cost.voidEssence,
      world_heart: state.currencies.world_heart - cost.worldHeart,
      transcend_mark: state.currencies.transcend_mark - cost.transcendMark,
    },
    domainsState: {
      ...state.domainsState,
      domainLevels: {
        ...state.domainsState.domainLevels,
        [domainId]: nextLv,
      },
    },
    txReplayLog: [
      ...state.txReplayLog,
      { txId: opts.txId, actionType: `DOMAIN_UPGRADE_${domainId}_L${nextLv}`, timestamp: ts, outcome: 'COMMITTED' as const },
    ].slice(-V13_TX_REPLAY_LOG_LIMIT),
  };

  return { ok: true, domainId, previousLevel: prevLv, newLevel: nextLv, state: nextState };
}

export interface V13DomainSwitchResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly activeDomainId: V13OfficialDomainId | null;
  readonly state: Volume13State;
}

/**
 * WP-06 & WP-07: Switch active domain (at most 1 active; strictly forbidden during active combat).
 */
export function switchActiveTranscendDomain(
  state: Volume13State,
  targetDomainId: V13OfficialDomainId | null,
  ctx: { inActiveCombat: boolean }
): V13DomainSwitchResult {
  const cur = (state.domainsState.activeDomainId as V13OfficialDomainId | null) ?? null;
  const fail = (errorCode: string): V13DomainSwitchResult => ({
    ok: false,
    errorCode,
    activeDomainId: cur,
    state,
  });

  if (!state.unlocked) return fail('ERR_V13_NOT_UNLOCKED');
  if (ctx.inActiveCombat) return fail('ERR_DOMAIN_SWITCH_IN_COMBAT_BLOCKED');

  if (targetDomainId === null) {
    return {
      ok: true,
      activeDomainId: null,
      state: {
        ...state,
        stateRevision: state.stateRevision + 1,
        domainsState: { ...state.domainsState, activeDomainId: null },
      },
    };
  }

  if (!isOfficialV13DomainId(targetDomainId)) return fail('ERR_DOMAIN_ONLY_THREE_OFFICIAL_ALLOWED');
  const lv = state.domainsState.domainLevels[targetDomainId] ?? 0;
  if (lv < 1) return fail('ERR_DOMAIN_NOT_UNLOCKED');
  if (cur === targetDomainId) return fail('ERR_DOMAIN_ALREADY_ACTIVE');

  return {
    ok: true,
    activeDomainId: targetDomainId,
    state: {
      ...state,
      stateRevision: state.stateRevision + 1,
      domainsState: { ...state.domainsState, activeDomainId: targetDomainId },
    },
  };
}

/**
 * WP-07: Production DomainCombatHook replacing IMPL-3 no-op.
 * Strictly reads state.domainsState (never accepts caller-supplied arbitrary multipliers),
 * returns neutral 1.0x when V13 is inactive, realm < T12, or domain level === 0, and guards NaN/Infinity.
 */
export const V13_PRODUCTION_DOMAIN_COMBAT_HOOK: V13DomainCombatHook = Object.freeze({
  hookVersion: 'impl4-production-domain-hook-v1',
  evaluateDomainCombatModifier(
    state: Volume13State,
    _context: { elapsedSec: number; inBossEncounter: boolean }
  ): V13DomainCombatModifier {
    const neutral: V13DomainCombatModifier = Object.freeze({
      domainId: null,
      active: false,
      damageMultiplier: 1.0,
      mitigationMultiplier: 1.0,
      ruleAdaptBonus: 0,
      source: 'IMPL4_DOMAIN_RUNTIME',
    });

    if (!state || !state.unlocked || state.realmStage !== 'T12') {
      return neutral;
    }
    const activeId = state.domainsState?.activeDomainId;
    if (!activeId || !isOfficialV13DomainId(activeId)) {
      return neutral;
    }
    const rawLv = state.domainsState.domainLevels?.[activeId] ?? 0;
    const lv = (Number.isFinite(rawLv) ? Math.max(0, Math.min(5, Math.floor(rawLv))) : 0) as V13DomainLevel;
    if (lv < 1) {
      return neutral;
    }
    const def = V13_THREE_TRANSCEND_DOMAINS.find((d) => d.domainId === activeId);
    if (!def) return neutral;
    const eff = def.levelEffects[lv];

    return Object.freeze({
      domainId: activeId,
      active: true,
      damageMultiplier: Number.isFinite(eff.damageMultiplier) ? eff.damageMultiplier : 1.0,
      mitigationMultiplier: Number.isFinite(eff.mitigationMultiplier) ? eff.mitigationMultiplier : 1.0,
      ruleAdaptBonus: Number.isFinite(eff.ruleAdaptBonus) ? eff.ruleAdaptBonus : 0,
      source: 'IMPL4_DOMAIN_RUNTIME',
    });
  },
});
