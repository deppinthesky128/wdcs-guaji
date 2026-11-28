import { getRealmByIndex } from '../data/realms';
import { TALENT_LIST, TALENT_TIER_META, TALENTS } from '../data/talentsData';
import type {
  GameState,
  TalentBonuses,
  TalentDefinition,
  TalentProgress,
  TalentsState,
  TalentTier,
} from '../types';
import { isModEnabled } from './modSystem';

export function createInitialTalentsState(): TalentsState {
  return { entries: {} };
}

export function cloneTalentsState(talents: TalentsState): TalentsState {
  const entries: Record<string, TalentProgress> = {};
  for (const [id, entry] of Object.entries(talents?.entries ?? {})) {
    entries[id] = { ...entry };
  }
  return { entries };
}

export function ensureTalentsState(state: GameState): void {
  if (!state.talents || !state.talents.entries) {
    state.talents = createInitialTalentsState();
  }
}

export function isTalentVisible(state: GameState, talent: TalentDefinition): boolean {
  if (!talent.modId) return true;
  return isModEnabled(state, talent.modId);
}

export function getVisibleTalents(state: GameState): TalentDefinition[] {
  return TALENT_LIST.filter((t) => isTalentVisible(state, t));
}

export function isTalentOwned(state: GameState, talentId: string): boolean {
  ensureTalentsState(state);
  return Boolean(state.talents.entries[talentId]?.unlocked);
}

export function getTalentProgress(state: GameState, talentId: string): TalentProgress | null {
  ensureTalentsState(state);
  return state.talents.entries[talentId] ?? null;
}

export function canUnlockTalent(
  state: GameState,
  talentId: string
): { canUnlock: boolean; reasons: string[] } {
  ensureTalentsState(state);
  const def = TALENTS[talentId];
  if (!def) return { canUnlock: false, reasons: ['未找到该天赋神通'] };
  if (!isTalentVisible(state, def)) {
    return { canUnlock: false, reasons: ['所属扩展 Mod 未启用'] };
  }
  if (state.talents.entries[talentId]?.unlocked) {
    return { canUnlock: false, reasons: ['已觉醒此神通（不可重复获取）'] };
  }
  if (def.obtainMode === 'boss_drop') {
    return { canUnlock: false, reasons: [`仅限击败特定强敌掉落：${def.unlockSource}`] };
  }
  const reasons: string[] = [];
  if (def.minRealmIndex !== undefined && state.realmIndex < def.minRealmIndex) {
    reasons.push(`需达到【${getRealmByIndex(def.minRealmIndex).fullName}】`);
  }
  if (def.prereqTalentId) {
    const preDef = TALENTS[def.prereqTalentId];
    const preProg = state.talents.entries[def.prereqTalentId];
    const reqComp = def.prereqComprehension ?? 100;
    if (!preProg?.unlocked) {
      reasons.push(`需先觉醒前置神通【${preDef?.name ?? def.prereqTalentId}】`);
    } else if (preProg.comprehension < reqComp) {
      reasons.push(
        `需【${preDef?.name ?? def.prereqTalentId}】感悟度达 ${reqComp}%（当前 ${Math.floor(preProg.comprehension)}%）`
      );
    }
  }
  return { canUnlock: reasons.length === 0, reasons };
}

export function unlockTalent(
  state: GameState,
  talentId: string
): { ok: boolean; message: string } {
  const check = canUnlockTalent(state, talentId);
  if (!check.canUnlock) {
    return { ok: false, message: check.reasons[0] ?? '尚未满足觉醒条件' };
  }
  const def = TALENTS[talentId];
  state.talents.entries[talentId] = {
    id: talentId,
    unlocked: true,
    active: true,
    comprehension: def.tier === 'UEX' ? 100 : 10,
    unlockedAt: Date.now(),
  };
  return {
    ok: true,
    message: `觉醒【${def.tier} · ${def.name}】！${def.effectSummary}`,
  };
}

/**
 * Grant a talent directly from a Boss drop (respects unique/no-duplicate semantics).
 */
export function grantTalentFromDrop(
  state: GameState,
  talentId: string
): { granted: boolean; message?: string } {
  ensureTalentsState(state);
  const def = TALENTS[talentId];
  if (!def || !isTalentVisible(state, def)) return { granted: false };
  if (state.talents.entries[talentId]?.unlocked) {
    // Already owned — unique talents cannot be duplicated; boost comprehension slightly if < 100
    if (state.talents.entries[talentId].comprehension < 100) {
      state.talents.entries[talentId].comprehension = Math.min(
        100,
        state.talents.entries[talentId].comprehension + 25
      );
    }
    return { granted: false };
  }
  state.talents.entries[talentId] = {
    id: talentId,
    unlocked: true,
    active: true,
    comprehension: def.tier === 'UEX' ? 100 : 25,
    unlockedAt: Date.now(),
  };
  return {
    granted: true,
    message: `逆天机缘！领悟掉落神通【${def.tier} · ${def.name}】！`,
  };
}

export function toggleTalentActive(
  state: GameState,
  talentId: string
): { ok: boolean; active: boolean; message: string } {
  ensureTalentsState(state);
  const entry = state.talents.entries[talentId];
  const def = TALENTS[talentId];
  if (!entry?.unlocked || !def) {
    return { ok: false, active: false, message: '尚未觉醒该神通' };
  }
  entry.active = !entry.active;
  return {
    ok: true,
    active: entry.active,
    message: `${entry.active ? '已催动' : '已收敛'}神通【${def.name}】`,
  };
}

/**
 * Spend cultivation XP to comprehend/deepen an owned talent (0..100%).
 * Required to climb the 13-step 他化自在 chain cleanly.
 */
export function comprehendTalent(
  state: GameState,
  talentId: string,
  amountPct = 20
): { ok: boolean; message: string; comprehension?: number } {
  ensureTalentsState(state);
  const entry = state.talents.entries[talentId];
  const def = TALENTS[talentId];
  if (!entry?.unlocked || !def) {
    return { ok: false, message: '尚未觉醒该神通' };
  }
  if (entry.comprehension >= 100) {
    return { ok: false, message: `【${def.name}】感悟已臻圆满（100%）` };
  }
  const tierIdx = Object.keys(TALENT_TIER_META).indexOf(def.tier);
  const xpCost = Math.max(500, Math.floor(800 * Math.pow(3.2, Math.max(0, tierIdx))));
  if (state.cultivationXp < xpCost) {
    return { ok: false, message: `参悟需要修为 ${xpCost.toLocaleString()}，当前不足` };
  }
  state.cultivationXp -= xpCost;
  entry.comprehension = Math.min(100, Math.round((entry.comprehension + amountPct) * 10) / 10);
  return {
    ok: true,
    comprehension: entry.comprehension,
    message: `参悟【${def.name}】感悟度提升至 ${Math.floor(entry.comprehension)}%`,
  };
}

/**
 * Passive comprehension trickle from combat kills for all currently active visible talents.
 */
export function advanceTalentsComprehensionOnKill(
  state: GameState,
  isBossOrElite: boolean
): string[] {
  ensureTalentsState(state);
  const messages: string[] = [];
  const mult = isBossOrElite ? 2.0 : 1.0;
  for (const [id, entry] of Object.entries(state.talents.entries)) {
    if (!entry.unlocked || !entry.active || entry.comprehension >= 100) continue;
    const def = TALENTS[id];
    if (!def || !isTalentVisible(state, def)) continue;
    const gain = (TALENT_TIER_META[def.tier]?.compreGainPerKill ?? 2) * mult;
    entry.comprehension = Math.min(100, Math.round((entry.comprehension + gain) * 10) / 10);
    if (entry.comprehension >= 100) {
      messages.push(`神通【${def.tier} · ${def.name}】感悟度已臻圆满（100%），可演化更高阶神通！`);
    }
  }
  return messages;
}

/**
 * Aggregate multiplicative/percentage bonuses from all active visible talents.
 * Note: UEX talents grant full listed bonuses immediately (100% power);
 * lower tiers scale from 60% (at 0% comprehension) to 100% (at 100% comprehension).
 */
export function getTalentStatBonuses(state: GameState): Required<TalentBonuses> {
  ensureTalentsState(state);
  const total: Required<TalentBonuses> = {
    atkPct: 0,
    maxHpPct: 0,
    hitRatePct: 0,
    skillXpMultPct: 0,
    defPct: 0,
    maxQiPct: 0,
    critDmgPct: 0,
    cultivationRatePct: 0,
    spiritSensePct: 0,
    dodgeRatePct: 0,
    critRateFlat: 0,
  };

  for (const [id, entry] of Object.entries(state.talents.entries)) {
    if (!entry.unlocked || !entry.active) continue;
    const def = TALENTS[id];
    if (!def || !isTalentVisible(state, def)) continue;
    const scale = def.tier === 'UEX' ? 1 : 0.6 + 0.4 * Math.min(1, Math.max(0, entry.comprehension / 100));
    const b = def.bonuses;
    total.atkPct += (b.atkPct ?? 0) * scale;
    total.maxHpPct += (b.maxHpPct ?? 0) * scale;
    total.hitRatePct += (b.hitRatePct ?? 0) * scale;
    total.skillXpMultPct += (b.skillXpMultPct ?? 0) * scale;
    total.defPct += (b.defPct ?? 0) * scale;
    total.maxQiPct += (b.maxQiPct ?? 0) * scale;
    total.critDmgPct += (b.critDmgPct ?? 0) * scale;
    total.cultivationRatePct += (b.cultivationRatePct ?? 0) * scale;
    total.spiritSensePct += (b.spiritSensePct ?? 0) * scale;
    total.dodgeRatePct += (b.dodgeRatePct ?? 0) * scale;
    total.critRateFlat += (b.critRateFlat ?? 0) * scale;
  }
  return total;
}

export function countOwnedTalentsByTier(state: GameState, tier: TalentTier): number {
  ensureTalentsState(state);
  let count = 0;
  for (const [id, entry] of Object.entries(state.talents.entries)) {
    if (!entry.unlocked) continue;
    const def = TALENTS[id];
    if (!def || !isTalentVisible(state, def)) continue;
    if (def.tier === tier) count += 1;
  }
  return count;
}
