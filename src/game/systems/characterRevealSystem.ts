import { LEGEND_CHARACTERS, LEGEND_CHARACTER_MAP } from '../data/worldLore';
import {
  CharacterCodexGroup,
  CharacterRevealStage,
  CharacterStageContent,
  GameState,
  LegendCharacterDefinition,
} from '../types';
import { evaluateEncounterGate } from './encounterConditionSystem';
import { appendLog } from './questSystem';

export const CODEX_GROUP_META: Record<
  CharacterCodexGroup,
  { label: string; description: string; order: number }
> = {
  known: {
    label: '已知人物',
    description: '已正式结识或亲身交锋的江湖侠客、上古天骄与古史强者。',
    order: 1,
  },
  rumor: {
    label: '江湖传闻',
    description: '自茶馆酒肆、古教传言与大荒异闻中听来的神秘人物线索。',
    order: 2,
  },
  mystery: {
    label: '神秘线索',
    description: '尚未揭晓真实身份的奇异存在、遗迹痕迹与跨纪元谜团。',
    order: 3,
  },
  historical: {
    label: '历史投影与古史真相',
    description: '跨越时空长河显化的历史残影，以及终被勘破的万古传奇真容。',
    order: 4,
  },
  unknown_supreme: {
    label: '不可知晓的强者',
    description: '境界差距过于悬殊、仅一缕残威便令神识震颤的未知至高存在。',
    order: 5,
  },
};

export const REVEAL_STAGE_LABELS: Record<CharacterRevealStage, string> = {
  0: '未出现',
  1: '一阶 · 传闻',
  2: '二阶 · 遗迹痕迹',
  3: '三阶 · 历史投影',
  4: '四阶 · 正式登场',
  5: '五阶 · 真容揭示',
};

export function getCharacterRevealStage(
  state: GameState,
  characterId: string
): CharacterRevealStage {
  return state.lore.characterStages[characterId] ?? 0;
}

/**
 * Evaluates all characters against their stage unlock gates and advances reveal stages monotonically.
 * Characters whose first stage gate has NOT been met stay at stage 0 (completely hidden, zero spoilers).
 */
export function syncCharacterReveals(state: GameState): { characterId: string; newStage: CharacterRevealStage }[] {
  const updates: { characterId: string; newStage: CharacterRevealStage }[] = [];

  for (const char of LEGEND_CHARACTERS) {
    const prevStage: CharacterRevealStage = state.lore.characterStages[char.id] ?? 0;
    let highestUnlocked: CharacterRevealStage = prevStage;

    for (const stageDef of char.stages) {
      if (stageDef.stage <= highestUnlocked) continue;
      const check = evaluateEncounterGate(state, stageDef.unlockGate);
      if (check.passed) {
        highestUnlocked = stageDef.stage;
      }
    }

    if (highestUnlocked > prevStage) {
      state.lore.characterStages[char.id] = highestUnlocked;
      updates.push({ characterId: char.id, newStage: highestUnlocked });

      const activeStageDef = getStageContentForLevel(char, highestUnlocked);
      if (activeStageDef) {
        const logPrefix =
          prevStage === 0
            ? '古史异闻收录'
            : highestUnlocked === 5
            ? '万古真相大白'
            : '人物认知推进';
        appendLog(
          state,
          'quest',
          `${logPrefix}：【${activeStageDef.displayName}】（${REVEAL_STAGE_LABELS[highestUnlocked]}）`,
          highestUnlocked >= 4 ? 'gold' : 'rare'
        );
      }
    }
  }

  return updates;
}

export function getStageContentForLevel(
  char: LegendCharacterDefinition,
  stage: CharacterRevealStage
): CharacterStageContent | null {
  if (stage === 0) return null;
  let matched: CharacterStageContent | null = null;
  for (const s of char.stages) {
    if (s.stage <= stage) {
      matched = s;
    }
  }
  return matched;
}

export interface VisibleCharacterProfile {
  definition: LegendCharacterDefinition;
  currentStage: Exclude<CharacterRevealStage, 0>;
  maxStage: Exclude<CharacterRevealStage, 0>;
  stageContent: CharacterStageContent;
  hasFurtherMystery: boolean;
  projectionAvailable: boolean;
  projectionCompleted: boolean;
  inheritanceAvailable: boolean;
  inheritanceClaimed: boolean;
  inheritanceMissingReasons: string[];
}

/**
 * Returns ONLY characters that the player has actually encountered/heard of (stage >= 1).
 * Strictly enforces the anti-spoiler rule: Stage 0 characters NEVER appear in the Codex.
 */
export function getVisibleCodexCharacters(state: GameState): VisibleCharacterProfile[] {
  const list: VisibleCharacterProfile[] = [];

  for (const char of LEGEND_CHARACTERS) {
    const stage = getCharacterRevealStage(state, char.id);
    if (stage === 0) continue;

    const stageContent = getStageContentForLevel(char, stage);
    if (!stageContent) continue;

    const maxStage = char.stages[char.stages.length - 1].stage;
    const projectionCompleted = state.lore.completedProjections.includes(char.id);
    const projectionAvailable = Boolean(
      char.projectionTrial &&
        !projectionCompleted &&
        stage >= 3 &&
        state.realmIndex >= char.projectionTrial.minRealmIndex
    );

    const inheritanceClaimed = state.lore.claimedInheritances.includes(char.id);
    let inheritanceAvailable = false;
    let inheritanceMissingReasons: string[] = [];

    if (char.inheritance && !inheritanceClaimed && stage >= 3) {
      const gateRes = evaluateEncounterGate(state, char.inheritance.unlockGate);
      inheritanceAvailable = gateRes.passed;
      inheritanceMissingReasons = gateRes.missingReasons;
    }

    list.push({
      definition: char,
      currentStage: stage,
      maxStage,
      stageContent,
      hasFurtherMystery: stage < maxStage,
      projectionAvailable,
      projectionCompleted,
      inheritanceAvailable,
      inheritanceClaimed,
      inheritanceMissingReasons,
    });
  }

  return list;
}

export function getVisibleCharacterById(
  state: GameState,
  characterId: string
): VisibleCharacterProfile | null {
  const char = LEGEND_CHARACTER_MAP[characterId];
  if (!char) return null;
  const stage = getCharacterRevealStage(state, char.id);
  if (stage === 0) return null;
  return getVisibleCodexCharacters(state).find((c) => c.definition.id === characterId) ?? null;
}
