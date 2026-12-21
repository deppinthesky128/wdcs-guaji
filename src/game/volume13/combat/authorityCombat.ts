/**
 * Stage XIII-IMPL-3 WP-05: Seven Transcendence Authorities Combat Engine.
 * - Connects frozen A2/A3/A4/A5 levels and D17 6 official auto-authority policies to combat.
 * - A5 derivatives strictly require post-T12 realmStage === 'T12' and level === 5.
 * - Countering active rule windows refunds +10 Transcendence Spirit and opens counter-expose window.
 */

import { V13_AUTHORITY_MAP, V13_SEVEN_AUTHORITIES } from '../domain/authority/authorityRegistry';
import {
  castV13AuthorityInChallenge,
  selectV13OfficialAutoAuthorityCast,
  type V13AuthorityChallengeInstance,
  type V13OfficialAutoAuthorityStrategyId,
} from '../domain/authority/combatContract';
import type { V13AuthorityLevel, V13RealmStage } from '../types';

export interface V13AuthorityCombatCastResult {
  readonly ok: boolean;
  readonly authorityId: string;
  readonly level: V13AuthorityLevel;
  readonly spiritSpent: number;
  readonly spiritRefunded: number;
  readonly cdAppliedSec: number;
  readonly counteredWindow: boolean;
  readonly mRuleBonus: number;
  readonly burstDmgRatio: number;
  readonly shieldPct: number;
  readonly a5DerivativeActive: boolean;
  readonly a5DerivativeEffect: string | null;
  readonly errorCode?: string;
}

export function executeV13AuthorityCombatCast(
  inst: V13AuthorityChallengeInstance,
  authorityId: string,
  authorityLevel: V13AuthorityLevel,
  realmStage: V13RealmStage,
  cdrPct = 0
): V13AuthorityCombatCastResult {
  const def = V13_AUTHORITY_MAP[authorityId];
  if (!def) {
    return {
      ok: false,
      authorityId,
      level: authorityLevel,
      spiritSpent: 0,
      spiritRefunded: 0,
      cdAppliedSec: 0,
      counteredWindow: false,
      mRuleBonus: 0,
      burstDmgRatio: 0,
      shieldPct: 0,
      a5DerivativeActive: false,
      a5DerivativeEffect: null,
      errorCode: 'ERR_AUTHORITY_NOT_FOUND',
    };
  }
  const cast = castV13AuthorityInChallenge(inst, { authorityId, authorityLevel });
  if (!cast.ok) {
    return {
      ok: false,
      authorityId,
      level: authorityLevel,
      spiritSpent: 0,
      spiritRefunded: 0,
      cdAppliedSec: 0,
      counteredWindow: false,
      mRuleBonus: 0,
      burstDmgRatio: 0,
      shieldPct: 0,
      a5DerivativeActive: false,
      a5DerivativeEffect: null,
      errorCode: cast.errorCode ?? undefined,
    };
  }

  // A3+ reduces CD by 10%, A4+ by 15%, plus bounded combat CDR
  const levelCdFactor = authorityLevel >= 4 ? 0.85 : authorityLevel >= 3 ? 0.9 : 1.0;
  const boundedCdr = Math.max(0, Math.min(0.45, cdrPct));
  const finalCd = Math.max(6, Math.round(def.cdSec * levelCdFactor * (1 - boundedCdr) * 10) / 10);
  inst.cooldownsSec[authorityId] = finalCd;

  const a5DerivativeActive = authorityLevel === 5 && realmStage === 'T12';
  const tierPower = authorityLevel === 2 ? 1.0 : authorityLevel === 3 ? 1.18 : authorityLevel === 4 ? 1.35 : 1.5;

  const mRuleBonus = ((cast.counteredWindowId !== null) ? 0.35 : 0.12) * tierPower + (a5DerivativeActive ? 0.12 : 0);
  const burstDmgRatio = (authorityId === 'AUTH-01' || authorityId === 'AUTH-05' || authorityId === 'AUTH-07' ? 1.8 : 1.15) * tierPower;
  const shieldPct = (authorityId === 'AUTH-03' || authorityId === 'AUTH-04' || authorityId === 'AUTH-06' ? 0.22 : 0.08) * tierPower;

  return {
    ok: true,
    authorityId,
    level: authorityLevel,
    spiritSpent: def.spiritCost,
    spiritRefunded: cast.counteredWindowId !== null ? 10 : 0,
    cdAppliedSec: finalCd,
    counteredWindow: (cast.counteredWindowId !== null),
    mRuleBonus: Number(mRuleBonus.toFixed(4)),
    burstDmgRatio: Number(burstDmgRatio.toFixed(4)),
    shieldPct: Number(shieldPct.toFixed(4)),
    a5DerivativeActive,
    a5DerivativeEffect: a5DerivativeActive ? def.a5DerivationDesc : null,
  };
}

export function stepV13AutoAuthorityCombat(
  inst: V13AuthorityChallengeInstance,
  authorityLevels: Readonly<Record<string, V13AuthorityLevel>>,
  realmStage: V13RealmStage,
  strategyId: V13OfficialAutoAuthorityStrategyId,
  opts?: { upcomingKeyWindowInSec?: number; customOrder?: readonly string[]; cdrPct?: number }
): V13AuthorityCombatCastResult | null {
  const chosen = selectV13OfficialAutoAuthorityCast(inst, authorityLevels, strategyId, opts);
  if (!chosen) return null;
  const lv = (authorityLevels[chosen] ?? 0) as V13AuthorityLevel;
  return executeV13AuthorityCombatCast(inst, chosen, lv, realmStage, opts?.cdrPct ?? 0);
}

export function getAllSevenAuthorityCombatSpecs() {
  return V13_SEVEN_AUTHORITIES.map((a) => ({
    authorityId: a.authorityId,
    name: a.name,
    activeSkill: a.activeSkill,
    counterTarget: a.counterTarget,
    spiritCost: a.spiritCost,
    cdSec: a.cdSec,
    a5PostT12Only: true as const,
    a5DerivationDesc: a.a5DerivationDesc,
  }));
}
