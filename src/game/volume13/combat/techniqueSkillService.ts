/**
 * Stage XIII-IMPL-3 WP-14: 36 Techniques (incl. 6 World-Exclusive inside 36) & 27 Skills Runtime Service.
 * - Strictly 36 techniques (9 Daos x 4, 6 world-exclusive included inside 36 — NOT 42).
 * - Strictly 27 skills (9 Daos x 3, singleAuthorityTrigger = true).
 * - Bounded CDR (<= 0.45) and zero infinite recursion.
 */

import {
  V13_FROZEN_SKILLS,
  V13_FROZEN_TECHNIQUES,
  type V13FrozenSkillSpec,
  type V13FrozenTechniqueSpec,
} from './data/frozenCombatData';
import type { Volume13State } from '../types';
import { V13_COMBAT_CONSTANTS, type V13CombatTechniqueSkillContribution } from './types';

export const V13_TECHNIQUE_MAP: Readonly<Record<string, V13FrozenTechniqueSpec>> = Object.freeze(
  Object.fromEntries(V13_FROZEN_TECHNIQUES.map((t) => [t.id, t]))
);

export const V13_SKILL_MAP: Readonly<Record<string, V13FrozenSkillSpec>> = Object.freeze(
  Object.fromEntries(V13_FROZEN_SKILLS.map((s) => [s.id, s]))
);

export function getV13TechniqueAndSkillCounts() {
  const worldExclusive = V13_FROZEN_TECHNIQUES.filter((t) => t.worldExclusiveSource !== null);
  const includedIn36 = V13_FROZEN_TECHNIQUES.filter((t) => t.includedIn36Budget);
  const singleAuthSkills = V13_FROZEN_SKILLS.filter((s) => s.singleAuthorityTrigger);
  return {
    totalTechniques: V13_FROZEN_TECHNIQUES.length,
    worldExclusiveTechniqueCount: worldExclusive.length,
    includedIn36BudgetCount: includedIn36.length,
    totalSkills: V13_FROZEN_SKILLS.length,
    singleAuthorityTriggerSkillCount: singleAuthSkills.length,
  };
}

export function evaluateV13TechniqueSkillContribution(
  learnedTechniqueIds: readonly string[],
  equippedSkillIds: readonly string[],
  primaryDaoId?: string
): V13CombatTechniqueSkillContribution {
  const uniqTech = Array.from(new Set(learnedTechniqueIds)).filter((id) => Boolean(V13_TECHNIQUE_MAP[id]));
  const uniqSkill = Array.from(new Set(equippedSkillIds)).filter((id) => Boolean(V13_SKILL_MAP[id]));

  let passiveAdd = 0;
  let cdrAdd = 0;
  let survivalAdd = 0;

  for (const tid of uniqTech) {
    const t = V13_TECHNIQUE_MAP[tid];
    const daoAffinity = primaryDaoId && t.daoId === primaryDaoId ? 1.25 : 1.0;
    const tierBonus = t.tier === 'C4' ? 0.035 : t.tier === 'C3' ? 0.026 : t.tier === 'C2' ? 0.02 : 0.014;
    passiveAdd += tierBonus * daoAffinity;
    if (t.daoId === 'DAO-04' || t.daoId === 'DAO-09') cdrAdd += 0.015;
    if (t.daoId === 'DAO-02' || t.daoId === 'DAO-07') survivalAdd += 0.02;
  }

  let activeSkillAdd = 0;
  let counterWinAdd = 0;
  for (const sid of uniqSkill) {
    const s = V13_SKILL_MAP[sid];
    const daoAffinity = primaryDaoId && s.daoId === primaryDaoId ? 1.2 : 1.0;
    const catBonus = s.category === 'ultimate' ? 0.06 : s.category === 'core' ? 0.04 : 0.025;
    activeSkillAdd += catBonus * daoAffinity;
    if (s.daoId === 'DAO-06' || s.daoId === 'DAO-08') counterWinAdd += 0.04;
    if (s.daoId === 'DAO-04') cdrAdd += 0.02;
  }

  return {
    passiveMultiplier: Number((1 + Math.min(1.15, passiveAdd)).toFixed(4)),
    activeSkillDpsMultiplier: Number((1 + Math.min(0.85, activeSkillAdd)).toFixed(4)),
    cdrBonusPct: Number(Math.min(V13_COMBAT_CONSTANTS.MAX_CDR_RATIO, cdrAdd).toFixed(4)),
    survivalBonusPct: Number(Math.min(0.35, survivalAdd).toFixed(4)),
    counterWindowBonusPct: Number(Math.min(0.35, counterWinAdd).toFixed(4)),
  };
}

export function masterV13Technique(
  state: Volume13State,
  techniqueId: string
): { ok: boolean; errorCode?: string; paidDaoOrigin: number; state: Volume13State } {
  const spec = V13_TECHNIQUE_MAP[techniqueId];
  if (!spec) {
    return { ok: false, errorCode: 'ERR_TECHNIQUE_NOT_FOUND', paidDaoOrigin: 0, state };
  }
  const cost = spec.fullMasteryDaoOriginCost;
  if (state.currencies.dao_origin < cost) {
    return { ok: false, errorCode: 'ERR_INSUFFICIENT_DAO_ORIGIN', paidDaoOrigin: 0, state };
  }
  return {
    ok: true,
    paidDaoOrigin: cost,
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        dao_origin: state.currencies.dao_origin - cost,
      },
    },
  };
}

export function upgradeV13Skill(
  state: Volume13State,
  skillId: string
): { ok: boolean; errorCode?: string; paidDaoOrigin: number; state: Volume13State } {
  const spec = V13_SKILL_MAP[skillId];
  if (!spec) {
    return { ok: false, errorCode: 'ERR_SKILL_NOT_FOUND', paidDaoOrigin: 0, state };
  }
  const cost = spec.maxDaoOriginCost;
  if (state.currencies.dao_origin < cost) {
    return { ok: false, errorCode: 'ERR_INSUFFICIENT_DAO_ORIGIN', paidDaoOrigin: 0, state };
  }
  return {
    ok: true,
    paidDaoOrigin: cost,
    state: {
      ...state,
      currencies: {
        ...state.currencies,
        dao_origin: state.currencies.dao_origin - cost,
      },
    },
  };
}
