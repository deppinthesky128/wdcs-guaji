import { SKILL_LIST } from '../data/skills';
import { GameState, SkillId, SkillProgress } from '../types';
import { addItemToInventory } from './inventorySystem';
import { acceptQuest, appendLog } from './questSystem';
import { computeDerivedStats } from './statsSystem';

export const SAVE_STORAGE_KEY = 'wudao_changshenglu_save_v1';
export const CURRENT_SAVE_VERSION = 1;

export function createInitialGameState(playerName = '无名少侠', now = Date.now()): GameState {
  const skills = {} as Record<SkillId, SkillProgress>;
  for (const sk of SKILL_LIST) {
    skills[sk.id] = { level: 1, xp: 0 };
  }

  const state: GameState = {
    version: CURRENT_SAVE_VERSION,
    createdAt: now,
    lastSavedAt: now,
    playerName: playerName.trim() || '无名少侠',
    stage: 'mortal',
    level: 1,
    xp: 0,
    copper: 120,
    realmIndex: 0,
    cultivationXp: 0,
    unspentAttrPoints: 5,
    baseAttributes: {
      strength: 5,
      constitution: 5,
      agility: 5,
      boneRoot: 5,
      comprehension: 5,
    },
    currentHp: 170,
    currentQi: 70,
    currentMapId: 'novice_village',
    unlockedMaps: ['novice_village', 'bamboo_forest'],
    defeatedBosses: [],
    spiritRoot: {
      awakened: false,
      roots: [],
      spiritQi: 0,
      maxSpiritQi: 0,
      spiritStones: 0,
    },
    skills,
    mastery: {},
    equipment: {},
    inventory: [],
    techniques: {
      tech_basic_qi: { id: 'tech_basic_qi', level: 1, proficiency: 0, equipped: true },
      tech_basic_fist: { id: 'tech_basic_fist', level: 1, proficiency: 0, equipped: true },
    },
    quests: {},
    sect: {
      sectId: null,
      contribution: 0,
      dailyTasksDone: 0,
    },
    pets: {
      owned: {},
      activePetId: null,
    },
    codex: {
      monsters: {},
      items: [],
      techniques: ['tech_basic_qi', 'tech_basic_fist'],
      pets: [],
    },
    achievements: [],
    statsTracker: {
      totalKills: 0,
      totalGathered: 0,
      totalCrafted: 0,
      totalBreakthroughs: 0,
      totalPlaySeconds: 0,
    },
    activity: { type: 'idle' },
    combat: {
      activeMonsterId: null,
      monsterHp: 0,
      monsterMaxHp: 0,
      playerAttackTimer: 0,
      monsterAttackTimer: 0,
      respawnTimer: 0,
      skillCooldowns: {},
      lastPlayerHitAt: 0,
      lastMonsterHitAt: 0,
      lastDamageText: '',
      sessionKills: 0,
      sessionXp: 0,
      sessionCopper: 0,
    },
    settings: {
      autoEatThreshold: 0.5,
      autoPotionItemId: 'auto',
      autoCastSkills: true,
      autoSellCommon: false,
      rareDropAlert: true,
      soundEnabled: true,
    },
    logs: [],
  };

  // Starter kit gifted by village chief
  addItemToInventory(state, 'eq_bamboo_sword', 1, { rarityOverride: 'common' });
  addItemToInventory(state, 'eq_cloth_robe', 1, { rarityOverride: 'common' });
  addItemToInventory(state, 'food_roast_meat', 6);
  addItemToInventory(state, 'potion_minor_heal', 3);

  // Accept initial quests
  acceptQuest(state, 'q_main_1_first_weapon');
  acceptQuest(state, 'q_side_gather_craft');

  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;

  appendLog(
    state,
    'system',
    `踏入青溪新手村，【${state.playerName}】的武道长生之路正式开启！行囊中已有村长赠予的青竹剑与干粮。`,
    'gold'
  );

  return state;
}

export function saveGameToStorage(state: GameState): boolean {
  try {
    const toSave: GameState = {
      ...state,
      lastSavedAt: Date.now(),
    };
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(toSave));
    return true;
  } catch {
    return false;
  }
}

export function hasSavedGame(): boolean {
  try {
    return Boolean(localStorage.getItem(SAVE_STORAGE_KEY));
  } catch {
    return false;
  }
}

export function loadGameFromStorage(): { state: GameState; elapsedSec: number } | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = parseSaveJson(raw);
    if (!parsed) return null;
    const elapsedSec = Math.max(0, (Date.now() - (parsed.lastSavedAt || Date.now())) / 1000);
    // Update lastSavedAt immediately so offline rewards cannot be claimed twice on rapid refresh
    parsed.lastSavedAt = Date.now();
    return { state: parsed, elapsedSec };
  } catch {
    return null;
  }
}

export function clearSavedGame(): void {
  try {
    localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function exportSaveJson(state: GameState): string {
  return JSON.stringify({ ...state, lastSavedAt: Date.now() }, null, 2);
}

export function parseSaveJson(raw: string): GameState | null {
  try {
    const data = JSON.parse(raw);
    if (
      !data ||
      typeof data !== 'object' ||
      typeof data.playerName !== 'string' ||
      typeof data.realmIndex !== 'number' ||
      !data.skills ||
      !data.baseAttributes
    ) {
      return null;
    }

    // Merge with fresh defaults to ensure forward compatibility with newly added skills/fields
    const fallback = createInitialGameState(data.playerName);
    const merged: GameState = {
      ...fallback,
      ...data,
      baseAttributes: { ...fallback.baseAttributes, ...data.baseAttributes },
      spiritRoot: { ...fallback.spiritRoot, ...data.spiritRoot },
      skills: { ...fallback.skills, ...data.skills },
      settings: { ...fallback.settings, ...data.settings },
      statsTracker: { ...fallback.statsTracker, ...data.statsTracker },
      combat: { ...fallback.combat, ...data.combat },
      codex: { ...fallback.codex, ...data.codex },
      sect: { ...fallback.sect, ...data.sect },
      pets: { ...fallback.pets, ...data.pets },
    };
    return merged;
  } catch {
    return null;
  }
}
