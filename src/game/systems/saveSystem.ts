import { SKILL_LIST } from '../data/skills';
import { GameState, SkillId, SkillProgress } from '../types';
import {
  createInitialWorldLoreState,
  snapshotModSaveBucket,
  syncAllWorldLore,
} from './characterAppearanceSystem';
import { createInitialCombatBuildState, ensureCombatBuildState } from './combatBuildSystem';
import { createInitialExplorationState } from './explorationSystem';
import { addItemToInventory, createUid } from './inventorySystem';
import {
  createDefaultEnabledMods,
  isModEnabled,
  MOD_PACKS,
  normalizeModRealmFreezeState,
} from './modSystem';
import {
  CURRENT_PET_XP_FORMAT_VERSION,
  PetXpPersistenceOverflowError,
  serializePetXp,
  validatePetOwnedLevelsPersistence,
  validatePetXpPersistence,
} from './petXpSystem';
import { acceptQuest, appendLog, normalizePetsState, syncUnlockedMaps } from './questSystem';
import { computeDerivedStats, sanitizePlayerAttributes } from './statsSystem';
import { cloneTalentsState, createInitialTalentsState } from './talentsSystem';
import {
  createInitialDaoTreeState,
  ensureDaoTreePresets,
  normalizeDaoTreeState,
  syncDaoTreePointsForRealm,
} from './daoTreeSystem';
import { syncUnlockedTitles } from './titlesSystem';
import {
  cloneTenFiendsState,
  createInitialTenFiendsState,
  syncTenFiendsProgress,
} from './tenFiendsSystem';
import {
  cloneVirtualGodRealmState,
  createInitialVirtualGodRealmState,
} from './virtualGodRealmSystem';
import {
  cloneUpperRealmState,
  createInitialUpperRealmState,
} from './upperRealmSystem';
import {
  cloneNineHeavensState,
  createInitialNineHeavensState,
  syncNineHeavensProgress,
} from './nineHeavensSystem';
import {
  cloneExoticRealmState,
  createInitialExoticRealmState,
  syncExoticRealmProgress,
} from './exoticRealmSystem';
import {
  cloneBorderWarState,
  createInitialBorderWarState,
  syncBorderWarProgress,
} from './borderWarSystem';
import {
  cloneImmortalDomainState,
  createInitialImmortalDomainState,
  syncImmortalDomainProgress,
} from './immortalDomainSystem';
import {
  cloneSeaOfRealmsState,
  createInitialSeaOfRealmsState,
  syncSeaOfRealmsProgress,
} from './seaVoyageSystem';
import {
  cloneUltimateAncientLandState,
  createInitialUltimateAncientLandState,
  syncUltimateAncientLandProgress,
} from './ultimateAncientLandSystem';
import {
  cloneAboveHeavensState,
  CURRENT_MOD_SCHEMA_VERSION,
  migrateGameStateModSchema,
} from './modSaveMigration';
import {
  decryptSavePayload,
  encryptSavePayload,
  isEncryptedSaveToken,
  SAVE_CIPHER_PREFIX,
} from './saveCrypto';

export { SAVE_CIPHER_PREFIX, isEncryptedSaveToken };

export const SAVE_STORAGE_KEY = 'wudao_changshenglu_save_v1';
export const CURRENT_SAVE_VERSION = 2;

export function createInitialGameState(playerName = '无名少侠', now = Date.now()): GameState {
  const skills = {} as Record<SkillId, SkillProgress>;
  for (const sk of SKILL_LIST) {
    skills[sk.id] = { level: 1, xp: 0 };
  }

  const state: GameState = {
    saveId: createUid('save'),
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
    petXpFormatVersion: CURRENT_PET_XP_FORMAT_VERSION,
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
    lore: createInitialWorldLoreState(),
    exploration: createInitialExplorationState(),
    tenFiends: createInitialTenFiendsState(),
    virtualGodRealm: createInitialVirtualGodRealmState(now),
    upperRealm: createInitialUpperRealmState(),
    nineHeavens: createInitialNineHeavensState(now),
    exoticRealm: createInitialExoticRealmState(),
    borderWar: createInitialBorderWarState(now),
    immortalDomain: createInitialImmortalDomainState(now),
    seaOfRealms: createInitialSeaOfRealmsState(),
    ultimateAncientLand: createInitialUltimateAncientLandState(),
    combatBuild: createInitialCombatBuildState(),
    talents: createInitialTalentsState(),
    daoTree: createInitialDaoTreeState(0),
    beyondDaoBonuses: {
      atkPct: 0,
      defPct: 0,
      maxHpPct: 0,
      maxQiPct: 0,
      critDmgPct: 0,
      hitRatePct: 0,
      dodgeRatePct: 0,
    },
    bossRespawns: {},
    bossCategoryKills: {
      xianzun: 0,
      xianwang: 0,
      quasidi: 0,
      xiandi: 0,
      jidao: 0,
      beyond_jidao: 0,
    },
    pityCounters: {},
    modConfig: {
      installedMods: {
        perfect_zhetian: {
          enabled: false,
          version: MOD_PACKS.perfect_zhetian.version,
          schemaVersion: CURRENT_MOD_SCHEMA_VERSION,
          lastToggledAt: now,
          realmFreeze: { status: 'unfrozen' },
        },
      },
    },
    modSaves: {},
    redeemedCdks: [],
    devModeUnlocked: false,
    offlineMeta: {
      lastSettledAt: 0,
      lastDurationSec: 0,
      lastActivitySummary: '尚未触发离线结算',
    },
    autoSaveMeta: {
      lastAutoSavedAt: now,
      saveCount: 0,
      lastResult: 'ok',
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
      gameSpeed: 1,
      enabledMods: createDefaultEnabledMods(),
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

let lastSaveFailureReason: string | null = null;

export function getLastSaveFailureReason(): string | null {
  return lastSaveFailureReason;
}

export function serializeGameStateToJson(state: GameState): string {
  const serializedOwned: Record<string, unknown> = {};
  for (const [key, pet] of Object.entries(state.pets?.owned ?? {})) {
    if (!pet || typeof pet !== 'object') continue;
    serializedOwned[key] = {
      ...pet,
      xp: serializePetXp((pet as { xp?: unknown }).xp),
    };
  }
  const payload = {
    ...state,
    petXpFormatVersion: CURRENT_PET_XP_FORMAT_VERSION,
    pets: {
      ...(state.pets ?? { activePetId: null, owned: {} }),
      owned: serializedOwned,
    },
  };
  return JSON.stringify(payload, (_k, v) => (typeof v === 'bigint' ? v.toString(10) : v));
}

export function trySaveGameToStorage(
  state: GameState
): { ok: true } | { ok: false; reason: string } {
  const check = validatePetXpPersistence(state.pets?.owned, 'saveGameToStorage');
  if (!check.ok) {
    lastSaveFailureReason = check.overflowPets[0]?.reason ?? 'pet_xp_exceeds_max_persistence_rejected';
    return { ok: false, reason: lastSaveFailureReason };
  }
  const levelCheck = validatePetOwnedLevelsPersistence(state.pets?.owned, 'saveGameToStorage');
  if (!levelCheck.ok) {
    lastSaveFailureReason = levelCheck.invalidPets[0]?.reason ?? 'pet_level_exceeds_max_safe_domain';
    return { ok: false, reason: lastSaveFailureReason };
  }
  try {
    const now = Date.now();
    const nextSaveCount = (state.autoSaveMeta?.saveCount ?? 0) + 1;
    const toSave: GameState = structuredClone(state);
    if (isModEnabled(toSave, 'perfect_zhetian')) {
      snapshotModSaveBucket(toSave, 'perfect_zhetian');
    }
    toSave.version = CURRENT_SAVE_VERSION;
    toSave.lastSavedAt = now;
    toSave.autoSaveMeta = {
      lastAutoSavedAt: now,
      saveCount: nextSaveCount,
      lastResult: 'ok',
    };
    localStorage.setItem(SAVE_STORAGE_KEY, encryptSavePayload(serializeGameStateToJson(toSave)));
    lastSaveFailureReason = null;
    return { ok: true };
  } catch (err) {
    lastSaveFailureReason =
      err instanceof PetXpPersistenceOverflowError
        ? err.message
        : err instanceof Error
          ? err.message
          : 'storage_write_failed';
    return { ok: false, reason: lastSaveFailureReason };
  }
}

export function saveGameToStorage(state: GameState): boolean {
  return trySaveGameToStorage(state).ok;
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
    const now = Date.now();
    const elapsedSec = Math.max(0, (now - (parsed.lastSavedAt || now)) / 1000);
    // Persist updated lastSavedAt immediately (in encrypted WDCS1 format) so offline rewards cannot be settled twice on rapid reload
    parsed.lastSavedAt = now;
    try {
      localStorage.setItem(SAVE_STORAGE_KEY, encryptSavePayload(serializeGameStateToJson(parsed)));
    } catch {
      // ignore write error
    }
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

/**
 * Exports the game state as a tamper-evident encrypted WDCS1 save token.
 * Any modification to the token breaks HMAC-SHA256 verification on import.
 * Refuses to silently truncate pet XP exceeding MAX_PET_XP_BIGINT (throws PetXpPersistenceOverflowError).
 */
export function exportEncryptedSave(state: GameState): string {
  const check = validatePetXpPersistence(state.pets?.owned, 'exportEncryptedSave');
  if (!check.ok) {
    throw new PetXpPersistenceOverflowError(
      check.overflowPets[0]?.rawRepresentation ?? 'unknown',
      undefined,
      'exportEncryptedSave'
    );
  }
  if (isModEnabled(state, 'perfect_zhetian')) {
    snapshotModSaveBucket(state, 'perfect_zhetian');
  }
  const plainJson = serializeGameStateToJson({
    ...state,
    version: CURRENT_SAVE_VERSION,
    lastSavedAt: Date.now(),
  });
  return encryptSavePayload(plainJson);
}

export function exportEncryptedSaveDetailed(
  state: GameState
): { ok: true; token: string } | { ok: false; reason: string } {
  try {
    return { ok: true, token: exportEncryptedSave(state) };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'export_failed',
    };
  }
}

/**
 * Primary export function (returns authenticated encrypted WDCS1 token).
 */
export function exportSaveJson(state: GameState): string {
  return exportEncryptedSave(state);
}

/**
 * Strictly imports an encrypted WDCS1 save token from user input.
 * Rejects plaintext JSON and any tampered/corrupted ciphertext.
 */
export function importEncryptedSave(
  raw: string
): { ok: true; state: GameState } | { ok: false; reason: string } {
  const dec = decryptSavePayload(raw);
  if (!dec.ok) {
    return dec;
  }
  const parsed = parsePlainSaveJson(dec.plainJson);
  if (!parsed) {
    return { ok: false, reason: '存档结构校验失败，缺少必要字段，拒绝导入。' };
  }
  return { ok: true, state: parsed };
}

/**
 * Parses either an authenticated WDCS1 encrypted save token OR a legacy plaintext JSON
 * (used for internal migration of pre-encryption localStorage saves and compatibility tests).
 * Note: Any tampered WDCS1 token is strictly rejected (returns null).
 */
export function parseSaveJson(raw: string): GameState | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isEncryptedSaveToken(trimmed)) {
    const dec = decryptSavePayload(trimmed);
    if (!dec.ok) return null;
    return parsePlainSaveJson(dec.plainJson);
  }
  return parsePlainSaveJson(trimmed);
}

function parsePlainSaveJson(raw: string): GameState | null {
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

    // Merge with fresh defaults to ensure forward compatibility with v1 -> v2 & future Mod versions
    const fallback = createInitialGameState(data.playerName);
    const hasLegacyLoreProgress = Boolean(
      (Array.isArray(data.lore?.discoveredClues) && data.lore.discoveredClues.length > 0) ||
        (Array.isArray(data.lore?.unlockedEras) && data.lore.unlockedEras.length > 1) ||
        (Array.isArray(data.lore?.claimedInheritances) && data.lore.claimedInheritances.length > 0)
    );
    const mergedEnabledMods = {
      ...createDefaultEnabledMods(),
      ...(hasLegacyLoreProgress && !data.settings?.enabledMods ? { perfect_zhetian: true } : {}),
      ...(data.settings?.enabledMods ?? {}),
    };

    const merged: GameState = {
      ...fallback,
      ...data,
      saveId: typeof data.saveId === 'string' && data.saveId ? data.saveId : fallback.saveId,
      version: CURRENT_SAVE_VERSION,
      baseAttributes: { ...fallback.baseAttributes, ...data.baseAttributes },
      spiritRoot: { ...fallback.spiritRoot, ...data.spiritRoot },
      skills: { ...fallback.skills, ...data.skills },
      settings: {
        ...fallback.settings,
        ...data.settings,
        gameSpeed: ([1, 2, 5, 10].includes(data.settings?.gameSpeed)
          ? data.settings.gameSpeed
          : 1) as 1 | 2 | 5 | 10,
        enabledMods: mergedEnabledMods,
      },
      statsTracker: { ...fallback.statsTracker, ...data.statsTracker },
      combat: { ...fallback.combat, ...data.combat },
      codex: { ...fallback.codex, ...data.codex },
      sect: { ...fallback.sect, ...data.sect },
      pets:
        data.pets && typeof data.pets === 'object' && !Array.isArray(data.pets)
          ? {
              owned: { ...(data.pets.owned ?? {}) },
              activePetId: data.pets.activePetId ?? null,
            }
          : data.pets !== undefined
            ? (data.pets as GameState['pets'])
            : { ...fallback.pets },
      petXpFormatVersion:
        typeof data.petXpFormatVersion === 'number' ? data.petXpFormatVersion : 0,
      ...(data.petXpMigrationSummary ? { petXpMigrationSummary: data.petXpMigrationSummary } : {}),
      lore: {
        ...fallback.lore,
        ...(data.lore ?? {}),
        unlockedEras:
          Array.isArray(data.lore?.unlockedEras) && data.lore.unlockedEras.length > 0
            ? data.lore.unlockedEras
            : fallback.lore.unlockedEras,
        discoveredClues: Array.isArray(data.lore?.discoveredClues) ? data.lore.discoveredClues : [],
        acceptedClues: Array.isArray(data.lore?.acceptedClues) ? data.lore.acceptedClues : [],
        plotFlags: Array.isArray(data.lore?.plotFlags) ? data.lore.plotFlags : [],
        characterStages: {
          ...fallback.lore.characterStages,
          ...(data.lore?.characterStages ?? {}),
        },
        characterSideQuests: { ...(data.lore?.characterSideQuests ?? {}) },
        completedProjections: Array.isArray(data.lore?.completedProjections)
          ? data.lore.completedProjections
          : [],
        claimedInheritances: Array.isArray(data.lore?.claimedInheritances)
          ? data.lore.claimedInheritances
          : [],
        triggeredPressureEvents: Array.isArray(data.lore?.triggeredPressureEvents)
          ? data.lore.triggeredPressureEvents
          : [],
      },
      exploration: {
        ...fallback.exploration,
        ...(data.exploration ?? {}),
        discoveredMaps: Array.isArray(data.exploration?.discoveredMaps)
          ? data.exploration.discoveredMaps
          : fallback.exploration.discoveredMaps,
        completedNodes: Array.isArray(data.exploration?.completedNodes)
          ? data.exploration.completedNodes
          : [],
        puzzles: { ...(data.exploration?.puzzles ?? {}) },
        collectedClueNotes: Array.isArray(data.exploration?.collectedClueNotes)
          ? data.exploration.collectedClueNotes
          : [],
        secretRealmProgress: { ...(data.exploration?.secretRealmProgress ?? {}) },
        secretRealmEncounters: { ...(data.exploration?.secretRealmEncounters ?? {}) },
        activeTimers: { ...(data.exploration?.activeTimers ?? {}) },
        activeRepeatableRuns: { ...(data.exploration?.activeRepeatableRuns ?? {}) },
        repeatableCooldowns: { ...(data.exploration?.repeatableCooldowns ?? {}) },
        npcDialogueTokens: Array.isArray(data.exploration?.npcDialogueTokens)
          ? data.exploration.npcDialogueTokens
          : [],
        kunpengAgilityTrial: data.exploration?.kunpengAgilityTrial
          ? { ...data.exploration.kunpengAgilityTrial }
          : undefined,
      },
      tenFiends: cloneTenFiendsState(data.tenFiends),
      virtualGodRealm: cloneVirtualGodRealmState(data.virtualGodRealm),
      upperRealm: cloneUpperRealmState(data.upperRealm),
      nineHeavens: cloneNineHeavensState(data.nineHeavens),
      exoticRealm: cloneExoticRealmState(data.exoticRealm),
      borderWar: cloneBorderWarState(data.borderWar),
      immortalDomain: cloneImmortalDomainState(data.immortalDomain),
      seaOfRealms: cloneSeaOfRealmsState(data.seaOfRealms),
      ultimateAncientLand: cloneUltimateAncientLandState(data.ultimateAncientLand),
      aboveHeavens: mergedEnabledMods.perfect_zhetian
        ? cloneAboveHeavensState(data.aboveHeavens)
        : undefined,
      combatBuild: data.combatBuild
        ? {
            ...fallback.combatBuild,
            ...data.combatBuild,
            strategy: {
              ...fallback.combatBuild.strategy,
              ...(data.combatBuild.strategy ?? {}),
              skillOrder: Array.isArray(data.combatBuild.strategy?.skillOrder)
                ? data.combatBuild.strategy.skillOrder
                : fallback.combatBuild.strategy.skillOrder,
            },
            presets:
              Array.isArray(data.combatBuild.presets) && data.combatBuild.presets.length > 0
                ? data.combatBuild.presets
                : fallback.combatBuild.presets,
            activeBuffs: Array.isArray(data.combatBuild.activeBuffs)
              ? data.combatBuild.activeBuffs
              : [],
            unlockedTitles: Array.isArray(data.combatBuild.unlockedTitles)
              ? data.combatBuild.unlockedTitles
              : [],
            activeTitle: data.combatBuild.activeTitle ?? null,
          }
        : createInitialCombatBuildState(),
      talents: cloneTalentsState(data.talents),
      daoTree: normalizeDaoTreeState(data.daoTree, data.realmIndex),
      beyondDaoBonuses: {
        ...fallback.beyondDaoBonuses,
        ...(data.beyondDaoBonuses ?? {}),
      },
      bossRespawns: { ...(data.bossRespawns ?? {}) },
      bossCategoryKills: {
        ...fallback.bossCategoryKills,
        ...(data.bossCategoryKills ?? {}),
      },
      pityCounters: { ...(data.pityCounters ?? {}) },
      modConfig: {
        installedMods: {
          perfect_zhetian: {
            enabled: Boolean(mergedEnabledMods.perfect_zhetian),
            version: MOD_PACKS.perfect_zhetian.version,
            schemaVersion:
              data.modConfig?.installedMods?.perfect_zhetian?.schemaVersion ??
              CURRENT_MOD_SCHEMA_VERSION,
            lastToggledAt:
              data.modConfig?.installedMods?.perfect_zhetian?.lastToggledAt ?? Date.now(),
            ...(data.modConfig?.installedMods?.perfect_zhetian?.realmFreeze
              ? { realmFreeze: data.modConfig.installedMods.perfect_zhetian.realmFreeze }
              : {}),
          },
        },
      },
      modSaves: { ...(data.modSaves ?? {}) },
      redeemedCdks: Array.isArray(data.redeemedCdks) ? data.redeemedCdks : [],
      devModeUnlocked: Boolean(data.devModeUnlocked),
      offlineMeta: {
        ...fallback.offlineMeta,
        ...(data.offlineMeta ?? {}),
      },
      autoSaveMeta: {
        ...fallback.autoSaveMeta,
        ...(data.autoSaveMeta ?? {}),
      },
    };

    // Decision 3A: Reset ephemeral multi-phase Boss runtime state on fresh load to prevent mid-invulnerability lock
    merged.combat.bossPhaseState = undefined;
    merged.combat.daoRuntime = undefined;

    sanitizePlayerAttributes(merged);
    normalizePetsState(merged);
    ensureCombatBuildState(merged);
    syncUnlockedTitles(merged);
    normalizeModRealmFreezeState(merged);
    migrateGameStateModSchema(merged);
    syncDaoTreePointsForRealm(merged);
    ensureDaoTreePresets(merged);

    if (isModEnabled(merged, 'perfect_zhetian')) {
      syncAllWorldLore(merged);
      syncTenFiendsProgress(merged);
      syncNineHeavensProgress(merged);
      syncExoticRealmProgress(merged);
      syncBorderWarProgress(merged);
      syncImmortalDomainProgress(merged);
      syncSeaOfRealmsProgress(merged);
      syncUltimateAncientLandProgress(merged);
    } else {
      syncUnlockedMaps(merged);
    }
    return merged;
  } catch {
    return null;
  }
}

