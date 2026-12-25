import type { GameState } from '../../../types';
import {
  type Volume13State,
  type V13DomainLevel,
  type V13FormalPaymentLedgerEntry,
  type V13PersistenceAdapter,
} from '../../types';
import {
  isOfficialV13DomainId,
  type V13OfficialDomainId,
  type V13DomainCombatHook,
  type V13DomainCombatModifier,
} from '../../combat/domainHook';
import {
  V13_THREE_TRANSCEND_DOMAINS,
} from './domainRegistry';
import type { V13All9Cost } from '../../economy/authority02FrozenRegistry';
import { executeV13Atomic9ResourcePayment } from '../../economy/atomicPaymentService';

export interface V13DomainUpgradeResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly domainId: string;
  readonly previousLevel: V13DomainLevel;
  readonly newLevel: V13DomainLevel;
  readonly paidAll9?: V13All9Cost | null;
  readonly hostCopperAfter?: number | null;
  readonly ledgerEntry?: V13FormalPaymentLedgerEntry | null;
  readonly state: Volume13State;
}

/**
 * WP-06 / WP-03 (AUTHORITY-02): Formal domain unlock (L0->L1) and upgrade (L1->L5) through unified 9-resource atomic payment.
 * Strictly limited to the 3 official domains (DOM-01, DOM-02, DOM-03).
 */
export function upgradeTranscendDomain(
  state: Volume13State,
  domainId: string,
  opts: {
    txId: string;
    timestamp?: number;
    hostState?: GameState;
    persistenceAdapter?: V13PersistenceAdapter;
    saveSlotId?: string;
  }
): V13DomainUpgradeResult {
  const prevLv: V13DomainLevel = state.domainsState.domainLevels[domainId] ?? 0;
  const fail = (errorCode: string): V13DomainUpgradeResult => ({
    ok: false,
    errorCode,
    domainId,
    previousLevel: prevLv,
    newLevel: prevLv,
    paidAll9: null,
    hostCopperAfter: opts.hostState ? opts.hostState.copper : null,
    ledgerEntry: null,
    state,
  });

  if (!state.unlocked) return fail('ERR_V13_NOT_UNLOCKED');
  if (state.realmStage !== 'T12') return fail('ERR_DOMAIN_REQUIRES_T12');
  if (!isOfficialV13DomainId(domainId)) return fail('ERR_DOMAIN_ONLY_THREE_OFFICIAL_ALLOWED');
  if (state.txReplayLog.some((e) => e.txId === opts.txId)) return fail('ERR_DUPLICATE_TX_ID');
  if (prevLv >= 5) return fail('ERR_DOMAIN_ALREADY_MAX_L5');

  const nextLv = (prevLv + 1) as 1 | 2 | 3 | 4 | 5;
  const ts = opts.timestamp ?? Date.now();
  const payRes = executeV13Atomic9ResourcePayment(state, {
    transactionId: opts.txId,
    actionId: `DOMAIN_UPGRADE_${domainId}_L${nextLv}`,
    productionConfigId: `DOMAIN:${domainId}:L${nextLv}`,
    fromLevel: prevLv,
    targetLevel: nextLv,
    timestampMs: ts,
    callChain: 'domainService.upgradeTranscendDomain',
    saveSlotId: opts.saveSlotId,
    reserveCategory: 'TRANSCEND_DOMAIN',
    hostState: opts.hostState,
    persistenceAdapter: opts.persistenceAdapter,
    applyGrowthMutation: (draft) => {
      draft.domainsState.domainLevels[domainId] = nextLv;
    },
  });

  if (!payRes.ok) {
    const mappedErr =
      payRes.errorCode === 'TX_ERR_INSUFFICIENT_CURRENCY'
        ? 'ERR_INSUFFICIENT_DOMAIN_CURRENCY'
        : payRes.errorCode ?? 'ERR_DOMAIN_UPGRADE_FAILED';
    return fail(mappedErr);
  }

  return {
    ok: true,
    domainId,
    previousLevel: prevLv,
    newLevel: nextLv,
    paidAll9: payRes.costAll9,
    hostCopperAfter: payRes.hostCopperAfter,
    ledgerEntry: payRes.ledgerEntry,
    state: payRes.state,
  };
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
