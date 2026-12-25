/**
 * Stage XIII-IMPL-3 WP-14: 36 Techniques (incl. 6 World-Exclusive inside 36) & 27 Skills Runtime Service.
 * - Strictly 36 techniques (9 Daos x 4, 6 world-exclusive included inside 36 — NOT 42).
 * - Strictly 27 skills (9 Daos x 3, singleAuthorityTrigger = true).
 * - Bounded CDR (<= 0.45) and zero infinite recursion.
 */

import type { GameState } from '../../types';
import {
  V13_FROZEN_SKILLS,
  V13_FROZEN_TECHNIQUES,
  type V13FrozenSkillSpec,
  type V13FrozenTechniqueSpec,
} from './data/frozenCombatData';
import type {
  V13FormalPaymentLedgerEntry,
  V13PersistenceAdapter,
  Volume13State,
} from '../types';
import { V13_COMBAT_CONSTANTS, type V13CombatTechniqueSkillContribution } from './types';
import {
  V13_A02_SKILL_LEVEL_COSTS,
  V13_A02_TECHNIQUE_LEVEL_COSTS,
  sumV13All9Costs,
  type V13All9Cost,
} from '../economy/authority02FrozenRegistry';
import { executeV13Atomic9ResourcePayment } from '../economy/atomicPaymentService';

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

export const V13_COMBAT_PROGRESSION_AUTHORITY_VERSION = 'XIII-COMBAT-PROGRESSION-AUTHORITY-01' as const;

/**
 * D198-A1 (XIII-COMBAT-PROGRESSION-AUTHORITY-01):
 * Formal 5-level technique combat effect scale (L0..L5).
 * Applies to all 36 techniques (incl. 6 world-exclusive TECH-04/08/12/16/20/24).
 */
export const V13_TECHNIQUE_LEVEL_EFFECT_SCALE: readonly [
  0,
  0.3,
  0.5,
  0.7,
  0.85,
  1.0,
] = Object.freeze([0, 0.30, 0.50, 0.70, 0.85, 1.00] as const);

/**
 * D198-A2 (XIII-COMBAT-PROGRESSION-AUTHORITY-01):
 * Formal 10-level skill combat effect scale (L0..L10).
 * Applies to all 27 skills (SK-01..SK-27).
 */
export const V13_SKILL_LEVEL_EFFECT_SCALE: readonly [
  0,
  0.2,
  0.3,
  0.4,
  0.5,
  0.6,
  0.7,
  0.78,
  0.86,
  0.93,
  1.0,
] = Object.freeze([0, 0.20, 0.30, 0.40, 0.50, 0.60, 0.70, 0.78, 0.86, 0.93, 1.00] as const);

/**
 * D198-B (XIII-COMBAT-PROGRESSION-AUTHORITY-01):
 * Explicit skill category bonus table (invalid `'core'` branch removed; `'secret'` stays 0.025,
 * `'ultimate'` preserves pre-reconciliation max-level 0.06; unknown categories fail closed).
 */
export const V13_SKILL_CATEGORY_BONUS: Readonly<Record<'basic' | 'secret' | 'ultimate', number>> = Object.freeze({
  basic: 0.025,
  secret: 0.025,
  ultimate: 0.06,
} as const);

export interface V13TechniqueSkillLevelContext {
  readonly techniqueLevels?: Readonly<Record<string, number>>;
  readonly skillLevels?: Readonly<Record<string, number>>;
}

export function getV13TechniqueEffectScale(level: unknown): number {
  if (typeof level !== 'number' || !Number.isSafeInteger(level) || level < 0 || level > 5) {
    return 0;
  }
  return V13_TECHNIQUE_LEVEL_EFFECT_SCALE[level] ?? 0;
}

export function getV13SkillEffectScale(level: unknown): number {
  if (typeof level !== 'number' || !Number.isSafeInteger(level) || level < 0 || level > 10) {
    return 0;
  }
  return V13_SKILL_LEVEL_EFFECT_SCALE[level] ?? 0;
}

export function resolveV13SkillCategoryBonus(category: string): number {
  if (category === 'basic' || category === 'secret' || category === 'ultimate') {
    return V13_SKILL_CATEGORY_BONUS[category];
  }
  throw new Error(`ERR_V13_UNKNOWN_SKILL_CATEGORY: Unknown skill category "${String(category)}"`);
}

export function evaluateV13TechniqueSkillContribution(
  learnedTechniqueIds: readonly string[],
  equippedSkillIds: readonly string[],
  primaryDaoId?: string,
  levelContext?: V13TechniqueSkillLevelContext
): V13CombatTechniqueSkillContribution {
  const uniqTech = Array.from(new Set(learnedTechniqueIds)).filter((id) => Boolean(V13_TECHNIQUE_MAP[id]));
  const uniqSkill = Array.from(new Set(equippedSkillIds)).filter((id) => Boolean(V13_SKILL_MAP[id]));
  const techLevels = levelContext?.techniqueLevels;
  const skillLevels = levelContext?.skillLevels;

  let passiveAdd = 0;
  let cdrAdd = 0;
  let survivalAdd = 0;

  for (const tid of uniqTech) {
    const t = V13_TECHNIQUE_MAP[tid];
    // D198-A3: Missing or invalid level MUST yield 0 scale (NEVER silently grant max level)
    const rawLv = techLevels ? techLevels[tid] : 0;
    const scale = getV13TechniqueEffectScale(rawLv);
    if (scale <= 0) continue;
    const daoAffinity = primaryDaoId && t.daoId === primaryDaoId ? 1.25 : 1.0;
    const tierBonus = t.tier === 'C4' ? 0.035 : t.tier === 'C3' ? 0.026 : t.tier === 'C2' ? 0.02 : 0.014;
    passiveAdd += tierBonus * daoAffinity * scale;
    if (t.daoId === 'DAO-04' || t.daoId === 'DAO-09') cdrAdd += 0.015 * scale;
    if (t.daoId === 'DAO-02' || t.daoId === 'DAO-07') survivalAdd += 0.02 * scale;
  }

  let activeSkillAdd = 0;
  let counterWinAdd = 0;
  for (const sid of uniqSkill) {
    const s = V13_SKILL_MAP[sid];
    const catBonus = resolveV13SkillCategoryBonus(s.category);
    const rawLv = skillLevels ? skillLevels[sid] : 0;
    const scale = getV13SkillEffectScale(rawLv);
    if (scale <= 0) continue;
    const daoAffinity = primaryDaoId && s.daoId === primaryDaoId ? 1.2 : 1.0;
    activeSkillAdd += catBonus * daoAffinity * scale;
    if (s.daoId === 'DAO-06' || s.daoId === 'DAO-08') counterWinAdd += 0.04 * scale;
    if (s.daoId === 'DAO-04') cdrAdd += 0.02 * scale;
  }

  return {
    passiveMultiplier: Number((1 + Math.min(1.15, passiveAdd)).toFixed(4)),
    activeSkillDpsMultiplier: Number((1 + Math.min(0.85, activeSkillAdd)).toFixed(4)),
    cdrBonusPct: Number(Math.min(V13_COMBAT_CONSTANTS.MAX_CDR_RATIO, cdrAdd).toFixed(4)),
    survivalBonusPct: Number(Math.min(0.35, survivalAdd).toFixed(4)),
    counterWindowBonusPct: Number(Math.min(0.35, counterWinAdd).toFixed(4)),
  };
}

/**
 * D198-A3: Trusted state entry point reading `state.techniquesAndSkills.techniqueLevels` & `skillLevels`.
 */
export function evaluateV13TechniqueSkillContributionFromState(
  state: Volume13State,
  equippedSkillIds: readonly string[],
  primaryDaoId?: string
): V13CombatTechniqueSkillContribution {
  const techLevels = state.techniquesAndSkills?.techniqueLevels ?? {};
  const skillLevels = state.techniquesAndSkills?.skillLevels ?? {};
  const learnedTechIds = Object.keys(techLevels).filter((id) => getV13TechniqueEffectScale(techLevels[id]) > 0);
  return evaluateV13TechniqueSkillContribution(learnedTechIds, equippedSkillIds, primaryDaoId, {
    techniqueLevels: techLevels,
    skillLevels,
  });
}

export const V13_TECHNIQUE_MAX_LEVEL = 5 as const;
export const V13_SKILL_MAX_LEVEL = 10 as const;

export interface V13TechniqueSkillUpgradeOptions {
  readonly txId?: string;
  readonly timestampMs?: number;
  readonly hostState?: GameState;
  readonly persistenceAdapter?: V13PersistenceAdapter;
  readonly saveSlotId?: string;
  readonly expectedStateRevision?: number;
}

export interface V13TechniqueLevelUpgradeResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly errorDetail?: string;
  readonly techniqueId: string;
  readonly previousLevel: number;
  readonly newLevel: number;
  readonly paidDaoOrigin: number;
  readonly paidAll9: V13All9Cost | null;
  readonly hostCopperAfter: number | null;
  readonly ledgerEntry: V13FormalPaymentLedgerEntry | null;
  readonly state: Volume13State;
}

export interface V13SkillLevelUpgradeResult {
  readonly ok: boolean;
  readonly errorCode?: string;
  readonly errorDetail?: string;
  readonly skillId: string;
  readonly previousLevel: number;
  readonly newLevel: number;
  readonly paidDaoOrigin: number;
  readonly paidAll9: V13All9Cost | null;
  readonly hostCopperAfter: number | null;
  readonly ledgerEntry: V13FormalPaymentLedgerEntry | null;
  readonly state: Volume13State;
}

export function getV13TechniqueLevel(state: Volume13State, techniqueId: string): number {
  const raw = state.techniquesAndSkills?.techniqueLevels?.[techniqueId] ?? 0;
  return Number.isSafeInteger(raw) ? Math.max(0, Math.min(V13_TECHNIQUE_MAX_LEVEL, raw)) : 0;
}

export function getV13SkillLevel(state: Volume13State, skillId: string): number {
  const raw = state.techniquesAndSkills?.skillLevels?.[skillId] ?? 0;
  return Number.isSafeInteger(raw) ? Math.max(0, Math.min(V13_SKILL_MAX_LEVEL, raw)) : 0;
}

export function getV13TechniqueNextLevelCost(state: Volume13State, techniqueId: string): V13All9Cost | null {
  const cur = getV13TechniqueLevel(state, techniqueId);
  if (cur >= V13_TECHNIQUE_MAX_LEVEL) return null;
  return V13_A02_TECHNIQUE_LEVEL_COSTS[techniqueId]?.[cur + 1] ?? null;
}

export function getV13SkillNextLevelCost(state: Volume13State, skillId: string): V13All9Cost | null {
  const cur = getV13SkillLevel(state, skillId);
  if (cur >= V13_SKILL_MAX_LEVEL) return null;
  return V13_A02_SKILL_LEVEL_COSTS[skillId]?.[cur + 1] ?? null;
}

/**
 * WP-04 (RISK-01): Upgrade a V13 technique by 1 level (L0->L1..L4->L5) using exact AUTHORITY-02 9-resource cost.
 */
export function upgradeV13TechniqueLevel(
  state: Volume13State,
  techniqueId: string,
  opts: V13TechniqueSkillUpgradeOptions = {}
): V13TechniqueLevelUpgradeResult {
  const spec = V13_TECHNIQUE_MAP[techniqueId];
  const curLv = getV13TechniqueLevel(state, techniqueId);
  const fail = (errorCode: string, errorDetail?: string): V13TechniqueLevelUpgradeResult => ({
    ok: false,
    errorCode,
    errorDetail,
    techniqueId,
    previousLevel: curLv,
    newLevel: curLv,
    paidDaoOrigin: 0,
    paidAll9: null,
    hostCopperAfter: opts.hostState ? opts.hostState.copper : null,
    ledgerEntry: null,
    state,
  });

  if (!spec) return fail('ERR_TECHNIQUE_NOT_FOUND', `Unknown technique ${techniqueId}`);
  if (curLv >= V13_TECHNIQUE_MAX_LEVEL) {
    return fail('ERR_TECHNIQUE_ALREADY_MAX_L5', `Technique ${techniqueId} already at L5`);
  }
  const nextLv = curLv + 1;
  const txId = opts.txId ?? `tx_tech_${techniqueId}_L${nextLv}_${state.stateRevision}_${opts.timestampMs ?? 0}`;
  const payRes = executeV13Atomic9ResourcePayment(state, {
    transactionId: txId,
    actionId: `TECHNIQUE_UPGRADE_${techniqueId}_L${nextLv}`,
    productionConfigId: `TECHNIQUE:${techniqueId}:L${nextLv}`,
    fromLevel: curLv,
    targetLevel: nextLv,
    timestampMs: opts.timestampMs ?? Date.now(),
    callChain: 'techniqueSkillService.upgradeV13TechniqueLevel',
    saveSlotId: opts.saveSlotId,
    reserveCategory: 'EQUIPMENT_OR_TX',
    expectedStateRevision: opts.expectedStateRevision,
    hostState: opts.hostState,
    persistenceAdapter: opts.persistenceAdapter,
    applyGrowthMutation: (draft) => {
      if (!draft.techniquesAndSkills) {
        draft.techniquesAndSkills = {
          techniqueLevels: {},
          skillLevels: {},
          learnedTechniqueIds: [],
          unlockedSkillIds: [],
        };
      }
      if (!draft.techniquesAndSkills.techniqueLevels) draft.techniquesAndSkills.techniqueLevels = {};
      if (!draft.techniquesAndSkills.learnedTechniqueIds) draft.techniquesAndSkills.learnedTechniqueIds = [];
      draft.techniquesAndSkills.techniqueLevels[techniqueId] = nextLv;
      if (!draft.techniquesAndSkills.learnedTechniqueIds.includes(techniqueId)) {
        draft.techniquesAndSkills.learnedTechniqueIds.push(techniqueId);
      }
    },
  });

  if (!payRes.ok) {
    return fail(payRes.errorCode ?? 'ERR_TECHNIQUE_UPGRADE_FAILED', payRes.errorDetail ?? undefined);
  }
  return {
    ok: true,
    techniqueId,
    previousLevel: curLv,
    newLevel: nextLv,
    paidDaoOrigin: payRes.costAll9?.dao_origin ?? 0,
    paidAll9: payRes.costAll9,
    hostCopperAfter: payRes.hostCopperAfter,
    ledgerEntry: payRes.ledgerEntry,
    state: payRes.state,
  };
}

/**
 * WP-04 (RISK-01): Atomic multi-level technique upgrade (curLevel -> targetLevel <= 5),
 * validating every intermediate level and deducting the exact sum of AUTHORITY-02 9-resource costs.
 */
export function upgradeV13TechniqueBatch(
  state: Volume13State,
  techniqueId: string,
  targetLevel: number,
  opts: V13TechniqueSkillUpgradeOptions = {}
): V13TechniqueLevelUpgradeResult {
  const spec = V13_TECHNIQUE_MAP[techniqueId];
  const curLv = getV13TechniqueLevel(state, techniqueId);
  const fail = (errorCode: string, errorDetail?: string): V13TechniqueLevelUpgradeResult => ({
    ok: false,
    errorCode,
    errorDetail,
    techniqueId,
    previousLevel: curLv,
    newLevel: curLv,
    paidDaoOrigin: 0,
    paidAll9: null,
    hostCopperAfter: opts.hostState ? opts.hostState.copper : null,
    ledgerEntry: null,
    state,
  });

  if (!spec) return fail('ERR_TECHNIQUE_NOT_FOUND', `Unknown technique ${techniqueId}`);
  if (!Number.isSafeInteger(targetLevel) || targetLevel <= curLv || targetLevel > V13_TECHNIQUE_MAX_LEVEL) {
    return fail(
      'ERR_TECHNIQUE_INVALID_TARGET_LEVEL',
      `Invalid targetLevel=${targetLevel} for ${techniqueId} (current=${curLv}, max=${V13_TECHNIQUE_MAX_LEVEL})`
    );
  }
  const batchConfigIds: string[] = [];
  const perLevelCosts: V13All9Cost[] = [];
  for (let lv = curLv + 1; lv <= targetLevel; lv++) {
    const c = V13_A02_TECHNIQUE_LEVEL_COSTS[techniqueId]?.[lv];
    if (!c) return fail('ERR_V13_MISSING_FORMAL_COST_CONFIG', `Missing cost for ${techniqueId}:L${lv}`);
    batchConfigIds.push(`TECHNIQUE:${techniqueId}:L${lv}`);
    perLevelCosts.push(c);
  }
  const batchCost = sumV13All9Costs(perLevelCosts);
  const txId = opts.txId ?? `tx_tech_batch_${techniqueId}_L${curLv}_L${targetLevel}_${state.stateRevision}_${opts.timestampMs ?? 0}`;
  const payRes = executeV13Atomic9ResourcePayment(state, {
    transactionId: txId,
    actionId: `TECHNIQUE_BATCH_${techniqueId}_L${curLv}_TO_L${targetLevel}`,
    productionConfigId: `TECHNIQUE:${techniqueId}:L${targetLevel}`,
    batchConfigIds,
    expectedCostAssertionAll9: batchCost,
    fromLevel: curLv,
    targetLevel,
    timestampMs: opts.timestampMs ?? Date.now(),
    callChain: 'techniqueSkillService.upgradeV13TechniqueBatch',
    saveSlotId: opts.saveSlotId,
    reserveCategory: 'EQUIPMENT_OR_TX',
    expectedStateRevision: opts.expectedStateRevision,
    hostState: opts.hostState,
    persistenceAdapter: opts.persistenceAdapter,
    applyGrowthMutation: (draft) => {
      if (!draft.techniquesAndSkills) {
        draft.techniquesAndSkills = {
          techniqueLevels: {},
          skillLevels: {},
          learnedTechniqueIds: [],
          unlockedSkillIds: [],
        };
      }
      if (!draft.techniquesAndSkills.techniqueLevels) draft.techniquesAndSkills.techniqueLevels = {};
      if (!draft.techniquesAndSkills.learnedTechniqueIds) draft.techniquesAndSkills.learnedTechniqueIds = [];
      draft.techniquesAndSkills.techniqueLevels[techniqueId] = targetLevel;
      if (!draft.techniquesAndSkills.learnedTechniqueIds.includes(techniqueId)) {
        draft.techniquesAndSkills.learnedTechniqueIds.push(techniqueId);
      }
    },
  });

  if (!payRes.ok) {
    return fail(payRes.errorCode ?? 'ERR_TECHNIQUE_BATCH_FAILED', payRes.errorDetail ?? undefined);
  }
  return {
    ok: true,
    techniqueId,
    previousLevel: curLv,
    newLevel: targetLevel,
    paidDaoOrigin: payRes.costAll9?.dao_origin ?? 0,
    paidAll9: payRes.costAll9,
    hostCopperAfter: payRes.hostCopperAfter,
    ledgerEntry: payRes.ledgerEntry,
    state: payRes.state,
  };
}

/**
 * WP-04 (RISK-01): Upgrade a V13 skill by 1 level (L0->L1..L9->L10) using exact AUTHORITY-02 9-resource cost.
 */
export function upgradeV13SkillLevel(
  state: Volume13State,
  skillId: string,
  opts: V13TechniqueSkillUpgradeOptions = {}
): V13SkillLevelUpgradeResult {
  const spec = V13_SKILL_MAP[skillId];
  const curLv = getV13SkillLevel(state, skillId);
  const fail = (errorCode: string, errorDetail?: string): V13SkillLevelUpgradeResult => ({
    ok: false,
    errorCode,
    errorDetail,
    skillId,
    previousLevel: curLv,
    newLevel: curLv,
    paidDaoOrigin: 0,
    paidAll9: null,
    hostCopperAfter: opts.hostState ? opts.hostState.copper : null,
    ledgerEntry: null,
    state,
  });

  if (!spec) return fail('ERR_SKILL_NOT_FOUND', `Unknown skill ${skillId}`);
  if (curLv >= V13_SKILL_MAX_LEVEL) {
    return fail('ERR_SKILL_ALREADY_MAX_L10', `Skill ${skillId} already at L10`);
  }
  const nextLv = curLv + 1;
  const txId = opts.txId ?? `tx_skill_${skillId}_L${nextLv}_${state.stateRevision}_${opts.timestampMs ?? 0}`;
  const payRes = executeV13Atomic9ResourcePayment(state, {
    transactionId: txId,
    actionId: `SKILL_UPGRADE_${skillId}_L${nextLv}`,
    productionConfigId: `SKILL:${skillId}:L${nextLv}`,
    fromLevel: curLv,
    targetLevel: nextLv,
    timestampMs: opts.timestampMs ?? Date.now(),
    callChain: 'techniqueSkillService.upgradeV13SkillLevel',
    saveSlotId: opts.saveSlotId,
    reserveCategory: 'EQUIPMENT_OR_TX',
    expectedStateRevision: opts.expectedStateRevision,
    hostState: opts.hostState,
    persistenceAdapter: opts.persistenceAdapter,
    applyGrowthMutation: (draft) => {
      if (!draft.techniquesAndSkills) {
        draft.techniquesAndSkills = {
          techniqueLevels: {},
          skillLevels: {},
          learnedTechniqueIds: [],
          unlockedSkillIds: [],
        };
      }
      if (!draft.techniquesAndSkills.skillLevels) draft.techniquesAndSkills.skillLevels = {};
      if (!draft.techniquesAndSkills.unlockedSkillIds) draft.techniquesAndSkills.unlockedSkillIds = [];
      draft.techniquesAndSkills.skillLevels[skillId] = nextLv;
      if (!draft.techniquesAndSkills.unlockedSkillIds.includes(skillId)) {
        draft.techniquesAndSkills.unlockedSkillIds.push(skillId);
      }
    },
  });

  if (!payRes.ok) {
    return fail(payRes.errorCode ?? 'ERR_SKILL_UPGRADE_FAILED', payRes.errorDetail ?? undefined);
  }
  return {
    ok: true,
    skillId,
    previousLevel: curLv,
    newLevel: nextLv,
    paidDaoOrigin: payRes.costAll9?.dao_origin ?? 0,
    paidAll9: payRes.costAll9,
    hostCopperAfter: payRes.hostCopperAfter,
    ledgerEntry: payRes.ledgerEntry,
    state: payRes.state,
  };
}

/**
 * WP-04 (RISK-01): Atomic multi-level skill upgrade (curLevel -> targetLevel <= 10),
 * validating every intermediate level and deducting the exact sum of AUTHORITY-02 9-resource costs.
 */
export function upgradeV13SkillBatch(
  state: Volume13State,
  skillId: string,
  targetLevel: number,
  opts: V13TechniqueSkillUpgradeOptions = {}
): V13SkillLevelUpgradeResult {
  const spec = V13_SKILL_MAP[skillId];
  const curLv = getV13SkillLevel(state, skillId);
  const fail = (errorCode: string, errorDetail?: string): V13SkillLevelUpgradeResult => ({
    ok: false,
    errorCode,
    errorDetail,
    skillId,
    previousLevel: curLv,
    newLevel: curLv,
    paidDaoOrigin: 0,
    paidAll9: null,
    hostCopperAfter: opts.hostState ? opts.hostState.copper : null,
    ledgerEntry: null,
    state,
  });

  if (!spec) return fail('ERR_SKILL_NOT_FOUND', `Unknown skill ${skillId}`);
  if (!Number.isSafeInteger(targetLevel) || targetLevel <= curLv || targetLevel > V13_SKILL_MAX_LEVEL) {
    return fail(
      'ERR_SKILL_INVALID_TARGET_LEVEL',
      `Invalid targetLevel=${targetLevel} for ${skillId} (current=${curLv}, max=${V13_SKILL_MAX_LEVEL})`
    );
  }
  const batchConfigIds: string[] = [];
  const perLevelCosts: V13All9Cost[] = [];
  for (let lv = curLv + 1; lv <= targetLevel; lv++) {
    const c = V13_A02_SKILL_LEVEL_COSTS[skillId]?.[lv];
    if (!c) return fail('ERR_V13_MISSING_FORMAL_COST_CONFIG', `Missing cost for ${skillId}:L${lv}`);
    batchConfigIds.push(`SKILL:${skillId}:L${lv}`);
    perLevelCosts.push(c);
  }
  const batchCost = sumV13All9Costs(perLevelCosts);
  const txId = opts.txId ?? `tx_skill_batch_${skillId}_L${curLv}_L${targetLevel}_${state.stateRevision}_${opts.timestampMs ?? 0}`;
  const payRes = executeV13Atomic9ResourcePayment(state, {
    transactionId: txId,
    actionId: `SKILL_BATCH_${skillId}_L${curLv}_TO_L${targetLevel}`,
    productionConfigId: `SKILL:${skillId}:L${targetLevel}`,
    batchConfigIds,
    expectedCostAssertionAll9: batchCost,
    fromLevel: curLv,
    targetLevel,
    timestampMs: opts.timestampMs ?? Date.now(),
    callChain: 'techniqueSkillService.upgradeV13SkillBatch',
    saveSlotId: opts.saveSlotId,
    reserveCategory: 'EQUIPMENT_OR_TX',
    expectedStateRevision: opts.expectedStateRevision,
    hostState: opts.hostState,
    persistenceAdapter: opts.persistenceAdapter,
    applyGrowthMutation: (draft) => {
      if (!draft.techniquesAndSkills) {
        draft.techniquesAndSkills = {
          techniqueLevels: {},
          skillLevels: {},
          learnedTechniqueIds: [],
          unlockedSkillIds: [],
        };
      }
      if (!draft.techniquesAndSkills.skillLevels) draft.techniquesAndSkills.skillLevels = {};
      if (!draft.techniquesAndSkills.unlockedSkillIds) draft.techniquesAndSkills.unlockedSkillIds = [];
      draft.techniquesAndSkills.skillLevels[skillId] = targetLevel;
      if (!draft.techniquesAndSkills.unlockedSkillIds.includes(skillId)) {
        draft.techniquesAndSkills.unlockedSkillIds.push(skillId);
      }
    },
  });

  if (!payRes.ok) {
    return fail(payRes.errorCode ?? 'ERR_SKILL_BATCH_FAILED', payRes.errorDetail ?? undefined);
  }
  return {
    ok: true,
    skillId,
    previousLevel: curLv,
    newLevel: targetLevel,
    paidDaoOrigin: payRes.costAll9?.dao_origin ?? 0,
    paidAll9: payRes.costAll9,
    hostCopperAfter: payRes.hostCopperAfter,
    ledgerEntry: payRes.ledgerEntry,
    state: payRes.state,
  };
}

export function masterV13Technique(
  state: Volume13State,
  techniqueId: string,
  opts: V13TechniqueSkillUpgradeOptions = {}
): { ok: boolean; errorCode?: string; paidDaoOrigin: number; paidAll9?: V13All9Cost | null; state: Volume13State } {
  const res = upgradeV13TechniqueBatch(state, techniqueId, V13_TECHNIQUE_MAX_LEVEL, opts);
  return {
    ok: res.ok,
    errorCode: res.errorCode === 'TX_ERR_INSUFFICIENT_CURRENCY' ? 'ERR_INSUFFICIENT_DAO_ORIGIN' : res.errorCode,
    paidDaoOrigin: res.paidDaoOrigin,
    paidAll9: res.paidAll9,
    state: res.state,
  };
}

export function upgradeV13Skill(
  state: Volume13State,
  skillId: string,
  opts: V13TechniqueSkillUpgradeOptions = {}
): { ok: boolean; errorCode?: string; paidDaoOrigin: number; paidAll9?: V13All9Cost | null; state: Volume13State } {
  const res = upgradeV13SkillBatch(state, skillId, V13_SKILL_MAX_LEVEL, opts);
  return {
    ok: res.ok,
    errorCode: res.errorCode === 'TX_ERR_INSUFFICIENT_CURRENCY' ? 'ERR_INSUFFICIENT_DAO_ORIGIN' : res.errorCode,
    paidDaoOrigin: res.paidDaoOrigin,
    paidAll9: res.paidAll9,
    state: res.state,
  };
}
