import { HISTORICAL_CLUES, HISTORICAL_CLUE_MAP, LEGEND_CHARACTER_MAP } from '../data/worldLore';
import { GameState, HistoricalClueDefinition } from '../types';
import { syncCharacterReveals } from './characterRevealSystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag, syncPlotMilestones } from './plotProgressSystem';
import { evaluatePowerGap } from './powerTierSystem';
import { appendLog, syncUnlockedMaps } from './questSystem';
import { syncUnlockedEras } from './timelineUnlockSystem';

export interface AuraPressureEncounter {
  characterId: string;
  locationLabel: string;
  warningHeadline: string;
  lines: string[];
  playerTier: number;
  targetTier: number;
}

export interface ClueDiscoveryResult {
  ok: boolean;
  alreadyDiscovered?: boolean;
  reason?: string;
  clue?: HistoricalClueDefinition;
  pressureEncounter?: AuraPressureEncounter;
}

export function getMapClues(state: GameState, mapId: string): {
  clue: HistoricalClueDefinition;
  discovered: boolean;
  canExplore: boolean;
}[] {
  if (!isModEnabled(state, 'perfect_zhetian')) return [];
  return HISTORICAL_CLUES.filter((c) => c.mapId === mapId).map((clue) => {
    const discovered = state.lore.discoveredClues.includes(clue.id);
    const mapUnlocked = state.unlockedMaps.includes(clue.mapId);
    const eraUnlocked = state.lore.unlockedEras.includes(clue.eraId);
    const realmOk = state.realmIndex >= clue.minRealmIndex;
    return {
      clue,
      discovered,
      canExplore: !discovered && mapUnlocked && eraUnlocked && realmOk,
    };
  });
}

export function getAvailableVisibleClues(state: GameState): {
  clue: HistoricalClueDefinition;
  discovered: boolean;
  canExplore: boolean;
}[] {
  if (!isModEnabled(state, 'perfect_zhetian')) return [];
  return HISTORICAL_CLUES.filter((c) => {
    if (state.lore.discoveredClues.includes(c.id)) return true;
    // Anti-spoiler: only display clues in unlocked maps & unlocked eras
    return state.unlockedMaps.includes(c.mapId) && state.lore.unlockedEras.includes(c.eraId);
  }).map((clue) => {
    const discovered = state.lore.discoveredClues.includes(clue.id);
    const canExplore = !discovered && state.realmIndex >= clue.minRealmIndex;
    return { clue, discovered, canExplore };
  });
}

export function discoverHistoricalClue(
  state: GameState,
  clueId: string
): ClueDiscoveryResult {
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, reason: '请先在【系统设置】中启用《完美世界 × 遮天》Mod 扩展包。' };
  }
  const clue = HISTORICAL_CLUE_MAP[clueId];
  if (!clue) return { ok: false, reason: '未找到该处历史伏笔。' };

  if (state.lore.discoveredClues.includes(clue.id)) {
    // Allow re-experiencing aura pressure scene if underpowered
    if (clue.pressureCharacterId) {
      const target = LEGEND_CHARACTER_MAP[clue.pressureCharacterId];
      if (target) {
        const gap = evaluatePowerGap(state, target.powerTier);
        if (gap.suppressed && target.auraPressureScene) {
          return {
            ok: true,
            alreadyDiscovered: true,
            clue,
            pressureEncounter: {
              characterId: target.id,
              locationLabel: target.auraPressureScene.locationLabel,
              warningHeadline: '警告：发现无法识别的生命气息',
              lines: target.auraPressureScene.lines,
              playerTier: gap.playerTier,
              targetTier: gap.targetTier,
            },
          };
        }
      }
    }
    return { ok: false, alreadyDiscovered: true, reason: '此处异象线索已经勘察铭记。' };
  }

  if (!state.unlockedMaps.includes(clue.mapId)) {
    return { ok: false, reason: '尚未解锁该线索所在区域。' };
  }
  if (!state.lore.unlockedEras.includes(clue.eraId)) {
    return { ok: false, reason: '尚未开启对应纪元星图。' };
  }
  if (state.realmIndex < clue.minRealmIndex) {
    return { ok: false, reason: '当前境界尚浅，难以感应此处残留的古史道韵。' };
  }

  state.lore.discoveredClues.push(clue.id);
  state.cultivationXp += clue.rewardCultivationXp;
  if (clue.grantsPlotFlag) {
    grantPlotFlag(state, clue.grantsPlotFlag);
  }

  let pressureEncounter: AuraPressureEncounter | undefined;
  if (clue.pressureCharacterId) {
    const target = LEGEND_CHARACTER_MAP[clue.pressureCharacterId];
    if (target) {
      const gap = evaluatePowerGap(state, target.powerTier);
      if (gap.suppressed && target.auraPressureScene) {
        if (!state.lore.triggeredPressureEvents.includes(target.id)) {
          state.lore.triggeredPressureEvents.push(target.id);
        }
        pressureEncounter = {
          characterId: target.id,
          locationLabel: target.auraPressureScene.locationLabel,
          warningHeadline: '警告：发现无法识别的生命气息',
          lines: target.auraPressureScene.lines,
          playerTier: gap.playerTier,
          targetTier: gap.targetTier,
        };
      }
    }
  }

  appendLog(
    state,
    'quest',
    `勘破历史伏笔【${clue.title}】！修为感悟 +${clue.rewardCultivationXp}。`,
    pressureEncounter ? 'cinnabar' : 'rare'
  );

  // Sync plot -> eras -> character reveals -> maps
  syncPlotMilestones(state);
  syncUnlockedEras(state);
  syncCharacterReveals(state);
  syncUnlockedMaps(state);

  return {
    ok: true,
    clue,
    pressureEncounter,
  };
}
