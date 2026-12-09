import { ITEMS } from '../data/items';
import { HISTORICAL_CLUES, HISTORICAL_CLUE_MAP, LEGEND_CHARACTER_MAP } from '../data/worldLore';
import { formatCompactCn } from '../format';
import { BaseAttributes, GameState, HistoricalClueDefinition } from '../types';
import { syncCharacterReveals } from './characterRevealSystem';
import { addItemToInventory } from './inventorySystem';
import { getDisplayMap, isModEnabled } from './modSystem';
import { grantPlotFlag, syncPlotMilestones } from './plotProgressSystem';
import { evaluatePowerGap } from './powerTierSystem';
import { appendLog, syncUnlockedMaps } from './questSystem';
import { syncUnlockedEras } from './timelineUnlockSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

export interface AuraPressureEncounter {
  characterId: string;
  locationLabel: string;
  warningHeadline: string;
  lines: string[];
  playerTier: number;
  targetTier: number;
}

export interface ClueFortuneReward {
  type: 'attribute' | 'material' | 'equipment' | 'cultivation';
  label: string;
  detail: string;
}

export interface ClueDiscoveryResult {
  ok: boolean;
  alreadyDiscovered?: boolean;
  reason?: string;
  clue?: HistoricalClueDefinition;
  fortune?: ClueFortuneReward;
  pressureEncounter?: AuraPressureEncounter;
}

const ATTR_KEYS: (keyof BaseAttributes)[] = [
  'strength',
  'constitution',
  'agility',
  'boneRoot',
  'comprehension',
];
const ATTR_LABELS: Record<keyof BaseAttributes, string> = {
  strength: '力量',
  constitution: '体质',
  agility: '身法',
  boneRoot: '根骨',
  comprehension: '悟性',
};

function rollClueFortune(
  state: GameState,
  clue: HistoricalClueDefinition,
  rng: () => number
): ClueFortuneReward {
  const roll = rng();
  const tier = Math.max(1, clue.minRealmIndex);

  if (roll < 0.28) {
    const key = ATTR_KEYS[Math.floor(rng() * ATTR_KEYS.length) % ATTR_KEYS.length];
    const gain = Math.max(2, Math.floor(2 + tier * 0.6));
    state.baseAttributes[key] += gain;
    return {
      type: 'attribute',
      label: '大道洗礼 · 先天属性精进',
      detail: `永久${ATTR_LABELS[key]} +${gain}`,
    };
  }

  if (roll < 0.56) {
    const pool =
      tier >= 22
        ? ['mat_xiangu_essence', 'mat_exotic_blood', 'mat_daluo_immortal_herb', 'mat_immortal_spirit_koi']
        : tier >= 15
          ? ['mat_void_star_sand', 'mat_spirit_ironwood_core', 'mat_mahayana_dew_lotus', 'mat_tribulation_beast_marrow']
          : tier >= 10
            ? ['herb_fire_lotus', 'mat_primordial_blood', 'ore_spirit_jade', 'mat_demon_core']
            : ['mat_wilderness_bone', 'herb_ginseng', 'ore_xuan_iron', 'mat_beast_hide'];
    const valid = pool.filter((id) => Boolean(ITEMS[id]));
    const pickId =
      valid.length > 0
        ? valid[Math.floor(rng() * valid.length) % valid.length]
        : 'herb_ginseng';
    const qty = Math.max(1, Math.min(5, Math.floor(1 + tier / 6)));
    addItemToInventory(state, pickId, qty);
    return {
      type: 'material',
      label: '古迹遗珍 · 稀有灵材',
      detail: `获得【${ITEMS[pickId]?.name ?? pickId}】×${qty}`,
    };
  }

  if (roll < 0.8) {
    const eqPool = Object.values(ITEMS).filter(
      (it) =>
        it.category === 'equipment' &&
        (!it.modId || isModEnabled(state, it.modId)) &&
        (it.reqLevel ?? 1) <= Math.max(15, state.level + 12) &&
        (it.reqLevel ?? 1) >= Math.max(1, state.level - 20)
    );
    if (eqPool.length > 0) {
      const picked = eqPool[Math.floor(rng() * eqPool.length) % eqPool.length];
      addItemToInventory(state, picked.id, 1, { upgradeChance: 0.4, rng });
      return {
        type: 'equipment',
        label: '古碑藏锋 · 失落装备',
        detail: `获得装备【${picked.name}】×1`,
      };
    }
  }

  const bonusCult = Math.max(500, Math.floor(clue.rewardCultivationXp * 0.65));
  const bonusStones = Math.max(5, Math.floor(tier * 1.5));
  state.cultivationXp += bonusCult;
  state.spiritRoot.spiritStones += bonusStones;
  return {
    type: 'cultivation',
    label: '残碑顿悟 · 额外修为机缘',
    detail: `额外修为 +${formatCompactCn(bonusCult)}、灵石 +${bonusStones}`,
  };
}

export function getMapClues(state: GameState, mapId: string): {
  clue: HistoricalClueDefinition;
  discovered: boolean;
  accepted: boolean;
  canExplore: boolean;
}[] {
  if (!isModEnabled(state, 'perfect_zhetian')) return [];
  const acceptedList = state.lore.acceptedClues ?? [];
  return HISTORICAL_CLUES.filter((c) => c.mapId === mapId).map((clue) => {
    const discovered = state.lore.discoveredClues.includes(clue.id);
    const accepted = acceptedList.includes(clue.id);
    const mapUnlocked = state.unlockedMaps.includes(clue.mapId);
    const eraUnlocked = state.lore.unlockedEras.includes(clue.eraId);
    const realmOk = state.realmIndex >= clue.minRealmIndex;
    return {
      clue,
      discovered,
      accepted,
      canExplore: !discovered && mapUnlocked && eraUnlocked && realmOk,
    };
  });
}

export function getAvailableVisibleClues(state: GameState): {
  clue: HistoricalClueDefinition;
  discovered: boolean;
  accepted: boolean;
  canExplore: boolean;
}[] {
  if (!isModEnabled(state, 'perfect_zhetian')) return [];
  const acceptedList = state.lore.acceptedClues ?? [];
  return HISTORICAL_CLUES.filter((c) => {
    if (state.lore.discoveredClues.includes(c.id)) return true;
    // Anti-spoiler: only display clues in unlocked maps & unlocked eras
    return state.unlockedMaps.includes(c.mapId) && state.lore.unlockedEras.includes(c.eraId);
  }).map((clue) => {
    const discovered = state.lore.discoveredClues.includes(clue.id);
    const accepted = acceptedList.includes(clue.id);
    const canExplore = !discovered && state.realmIndex >= clue.minRealmIndex;
    return { clue, discovered, accepted, canExplore };
  });
}

export function acceptHistoricalClue(
  state: GameState,
  clueId: string
): { ok: boolean; reason?: string; mapId?: string; message?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '接取古史线索');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, reason: '请先在【系统设置】中启用《完美世界 × 遮天》Mod 扩展包。' };
  }
  const clue = HISTORICAL_CLUE_MAP[clueId];
  if (!clue) return { ok: false, reason: '未找到该处历史伏笔。' };
  if (state.lore.discoveredClues.includes(clue.id)) {
    return { ok: false, reason: '此处异象线索已经勘察铭记。' };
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
  if (!state.lore.acceptedClues) state.lore.acceptedClues = [];
  if (!state.lore.acceptedClues.includes(clue.id)) {
    state.lore.acceptedClues.push(clue.id);
  }
  const mapName = getDisplayMap(state, clue.mapId).name;
  const msg = `已接取异象探查【${clue.title}】！请前往【${mapName}】地图实地交互勘察以触发随机机缘。`;
  appendLog(state, 'quest', msg, 'jade');
  return { ok: true, mapId: clue.mapId, message: msg };
}

export function investigateAcceptedClueOnMap(
  state: GameState,
  clueId: string,
  rng: () => number = Math.random
): ClueDiscoveryResult {
  const writeGate = checkGlobalStateMutationAllowed(state, '勘察古史异象');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const clue = HISTORICAL_CLUE_MAP[clueId];
  if (!clue) return { ok: false, reason: '未找到该处历史伏笔。' };
  if (state.currentMapId !== clue.mapId) {
    const mapName = getDisplayMap(state, clue.mapId).name;
    return { ok: false, reason: `请先切换并抵达【${mapName}】地图后再实地勘察此异象！` };
  }
  return discoverHistoricalClue(state, clueId, rng, true);
}

export function discoverHistoricalClue(
  state: GameState,
  clueId: string,
  rng: () => number = Math.random,
  grantFortune = false
): ClueDiscoveryResult {
  const writeGate = checkGlobalStateMutationAllowed(state, '发掘历史线索');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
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
  if (state.lore.acceptedClues) {
    state.lore.acceptedClues = state.lore.acceptedClues.filter((id) => id !== clue.id);
  }
  state.cultivationXp += clue.rewardCultivationXp;
  if (clue.grantsPlotFlag) {
    grantPlotFlag(state, clue.grantsPlotFlag);
  }

  const fortune = grantFortune ? rollClueFortune(state, clue, rng) : undefined;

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

  const fortunePart = fortune ? `，并触发随机机缘【${fortune.label}】：${fortune.detail}` : '';
  appendLog(
    state,
    'quest',
    `实地勘破异象【${clue.title}】！修为 +${formatCompactCn(clue.rewardCultivationXp)}${fortunePart}！`,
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
    fortune,
    pressureEncounter,
  };
}
