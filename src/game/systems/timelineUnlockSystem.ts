import { WORLD_ERAS } from '../data/worldLore';
import { GameState, WorldEraDefinition, WorldEraId } from '../types';
import { evaluateEncounterGate } from './encounterConditionSystem';
import { appendLog } from './questSystem';

export function isEraUnlocked(state: GameState, eraId: WorldEraId): boolean {
  return state.lore.unlockedEras.includes(eraId);
}

/**
 * Evaluates and unlocks World Eras strictly in progressive order.
 * Shrouding the Heavens (`zhetian_beidou`) can NEVER unlock before Chaotic Ancient (`luan_gu_sea_of_realms`)
 * and its historical clues + trial boss are completed.
 */
export function syncUnlockedEras(state: GameState): WorldEraId[] {
  const newlyUnlocked: WorldEraId[] = [];
  if (!state.lore.unlockedEras.includes('mortal_jianghu')) {
    state.lore.unlockedEras.push('mortal_jianghu');
  }

  for (const era of WORLD_ERAS) {
    if (state.lore.unlockedEras.includes(era.id)) continue;
    const check = evaluateEncounterGate(state, era.unlockGate);
    if (check.passed) {
      state.lore.unlockedEras.push(era.id);
      newlyUnlocked.push(era.id);
      appendLog(
        state,
        'realm',
        `天地界壁震荡！新纪元星图开启：【${era.name}】——${era.subtitle}！`,
        'rare'
      );
    }
  }
  return newlyUnlocked;
}

export interface VisibleEraEntry {
  era: WorldEraDefinition;
  unlocked: boolean;
  isNextFrontier: boolean;
  missingReasons: string[];
}

/**
 * Anti-spoiler era view: shows unlocked eras plus at most ONE immediate next frontier era
 * (still veiled without spoiling later eras).
 */
export function getVisibleEras(state: GameState): VisibleEraEntry[] {
  const result: VisibleEraEntry[] = [];
  let shownOneLocked = false;

  for (const era of WORLD_ERAS) {
    const unlocked = state.lore.unlockedEras.includes(era.id);
    if (unlocked) {
      result.push({
        era,
        unlocked: true,
        isNextFrontier: false,
        missingReasons: [],
      });
    } else if (!shownOneLocked) {
      shownOneLocked = true;
      const check = evaluateEncounterGate(state, era.unlockGate);
      result.push({
        era,
        unlocked: false,
        isNextFrontier: true,
        missingReasons: check.missingReasons,
      });
    }
  }

  return result;
}
