import {
  computePassiveTitleBonus,
  getTitleDefinition,
  TITLE_CATALOG,
  TitleDefinition,
  TitleStatBonus,
} from '../data/titlesData';
import { GameState } from '../types';
import { ensureCombatBuildState } from './combatBuildSystem';
import {
  isV12C03StageActivatedInBuild,
  syncV12C03CollectionTitles,
} from './volume12Content03System';
import { syncV12C04CollectionTitles } from './volume12Content04System';
import { checkGlobalStateMutationAllowed } from './volume12System';

export interface TitleBonusSummary {
  ownedTitles: string[];
  activeTitle: string | null;
  equipped: Required<TitleStatBonus>;
  passive: Required<TitleStatBonus>;
  total: Required<TitleStatBonus>;
}

function createZeroBonus(): Required<TitleStatBonus> {
  return {
    atkPct: 0,
    defPct: 0,
    maxHpPct: 0,
    maxQiPct: 0,
    critRate: 0,
    critDmg: 0,
    dodgeRate: 0,
    cultivationRatePct: 0,
  };
}

function addInto(target: Required<TitleStatBonus>, src: TitleStatBonus): void {
  target.atkPct += src.atkPct ?? 0;
  target.defPct += src.defPct ?? 0;
  target.maxHpPct += src.maxHpPct ?? 0;
  target.maxQiPct += src.maxQiPct ?? 0;
  target.critRate += src.critRate ?? 0;
  target.critDmg += src.critDmg ?? 0;
  target.dodgeRate += src.dodgeRate ?? 0;
  target.cultivationRatePct += src.cultivationRatePct ?? 0;
}

/**
 * Ensures any previously earned / active title is stored cleanly in `unlockedTitles`
 * without duplicates (idempotent, safe for legacy saves).
 */
export function syncUnlockedTitles(state: GameState): string[] {
  if (!checkGlobalStateMutationAllowed(state, '同步已解锁称号').allowed) {
    return [...(state.combatBuild?.unlockedTitles ?? [])];
  }
  syncV12C03CollectionTitles(state);
  syncV12C04CollectionTitles(state);
  const cb = ensureCombatBuildState(state);
  const seen = new Set<string>();
  const deduped: string[] = [];

  for (const t of cb.unlockedTitles) {
    if (typeof t === 'string' && t.trim() && !seen.has(t)) {
      seen.add(t);
      deduped.push(t);
    }
  }
  if (cb.activeTitle && typeof cb.activeTitle === 'string' && !seen.has(cb.activeTitle)) {
    seen.add(cb.activeTitle);
    deduped.push(cb.activeTitle);
  }
  cb.unlockedTitles = deduped;
  return deduped;
}

/**
 * Equips an unlocked title (or clears equipped title when passed null).
 */
export function equipTitle(
  state: GameState,
  titleName: string | null
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '佩戴/卸下称号');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const owned = syncUnlockedTitles(state);
  const cb = ensureCombatBuildState(state);

  if (titleName === null) {
    cb.activeTitle = null;
    return { ok: true, message: '已卸下当前佩戴的称号（已入库称号的 1/4 额外属性仍持续生效）。' };
  }
  if (!owned.includes(titleName)) {
    return { ok: false, message: `尚未获得称号【${titleName}】，无法佩戴。` };
  }
  cb.activeTitle = titleName;
  return { ok: true, message: `已佩戴称号【${titleName}】，佩戴属性已生效！` };
}

/**
 * Pure read-only calculation of all title stat bonuses:
 * - Every owned title in library grants its passive bonus = 1/4 (25%) of equipped stats directly to character panel.
 * - The currently equipped title additionally grants 100% of its equipped stats.
 */
export function computeTitleStatBonuses(state: GameState): TitleBonusSummary {
  const cb = state.combatBuild;
  const seen = new Set<string>();
  const ownedTitles: string[] = [];

  for (const t of cb?.unlockedTitles ?? []) {
    if (typeof t === 'string' && t.trim() && !seen.has(t)) {
      seen.add(t);
      ownedTitles.push(t);
    }
  }
  const activeTitle =
    cb?.activeTitle && typeof cb.activeTitle === 'string' ? cb.activeTitle : null;
  if (activeTitle && !seen.has(activeTitle)) {
    seen.add(activeTitle);
    ownedTitles.push(activeTitle);
  }

  const equipped = createZeroBonus();
  const passive = createZeroBonus();

  for (const titleName of ownedTitles) {
    const def = getTitleDefinition(titleName);
    addInto(passive, computePassiveTitleBonus(def.equippedBonuses));
  }
  if (activeTitle) {
    const def = getTitleDefinition(activeTitle);
    addInto(equipped, def.equippedBonuses);
  }

  const total = createZeroBonus();
  addInto(total, passive);
  addInto(total, equipped);

  return {
    ownedTitles,
    activeTitle,
    equipped,
    passive,
    total,
  };
}

export function getTitleLibraryEntries(state: GameState): Array<{
  def: TitleDefinition;
  passiveBonuses: TitleStatBonus;
  owned: boolean;
  equipped: boolean;
}> {
  const summary = computeTitleStatBonuses(state);
  const ownedSet = new Set(summary.ownedTitles);
  const allNames = new Set<string>([...summary.ownedTitles, ...Object.keys(TITLE_CATALOG)]);

  return [...allNames]
    .map((name) => {
      const def = getTitleDefinition(name);
      return {
        def,
        passiveBonuses: computePassiveTitleBonus(def.equippedBonuses),
        owned: ownedSet.has(name),
        equipped: summary.activeTitle === name,
      };
    })
    .filter(
      (entry) =>
        entry.owned ||
        !entry.def.pendingActivationStage ||
        isV12C03StageActivatedInBuild(entry.def.pendingActivationStage)
    )
    .sort((a, b) => {
      if (a.equipped !== b.equipped) return a.equipped ? -1 : 1;
      if (a.owned !== b.owned) return a.owned ? -1 : 1;
      return 0;
    });
}
