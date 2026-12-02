import { REALMS } from '../data/realms';
import { SKILL_LIST } from '../data/skills';
import { BossCategory, GameState, SkillId, SkillProgress } from '../types';
import {
  createInitialBossCategoryKills,
  migrateBossCategoryKillsFromCodex,
} from './bossCategorySystem';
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
export const SAVE_BACKUP_STORAGE_KEY = 'wudao_changshenglu_save_backup_v1';
export const SAVE_PRE_RECOVERY_BACKUP_KEY = 'wudao_changshenglu_save_pre_recovery_v1';
export const SAVE_RESET_TX_KEY = 'wudao_changshenglu_reset_tx_v1';
export const SAVE_RESET_BACKUP_ARCHIVE_KEY = 'wudao_changshenglu_reset_backup_archive_v1';
export const CURRENT_SAVE_VERSION = 2;

export type ResetTransactionMode = 'normal_reset' | 'abandon_corrupted' | 'start_new';

export interface SaveResetTransactionRecord {
  txId: string;
  mode: ResetTransactionMode;
  phase: 'SNAPSHOT_READY' | 'PRIMARY_WRITTEN';
  startedAt: number;
  targetSaveId: string;
  hadPrevPrimary: boolean;
  hadPrevBackup: boolean;
  prevPrimaryWasValid: boolean;
}

export type ProtectedResetResult =
  | {
      ok: true;
      state: GameState;
      updatedLastSavedAt: number;
      txId: string;
      preservedCorruptedSnapshot: boolean;
    }
  | {
      ok: false;
      reason: string;
      rolledBack: boolean;
      oldSavePreserved: boolean;
    };

export type SaveLoadStatus =
  | 'NOT_CHECKED'
  | 'LOADING'
  | 'VALID'
  | 'NEW_INITIALIZED'
  | 'MISSING'
  | 'CORRUPTED'
  | 'DECRYPT_FAILED'
  | 'UNSUPPORTED_VERSION'
  | 'MIGRATION_FAILED'
  | 'RECOVERY_REQUIRED';

export interface SaveBackupInspection {
  exists: boolean;
  valid: boolean;
  status: SaveLoadStatus;
  rawPayload: string | null;
  state?: GameState;
  reason?: string;
  sourceKey?: string;
}

export interface SaveLoadInspectionResult {
  status: SaveLoadStatus;
  state: GameState | null;
  elapsedSec: number;
  rawDataPresent: boolean;
  rawPayload: string | null;
  detectedVersion: number | null;
  errorReason: string | null;
  backup: SaveBackupInspection;
  interruptedResetTx?: SaveResetTransactionRecord | null;
}

export interface SaveWriteGuardContext {
  loadStatus: SaveLoadStatus;
  expectedSaveId: string | null;
  isSandboxMode: boolean;
  gameStateInitialized?: boolean;
  allowSaveIdChange?: boolean;
}

export type GuardedSaveResult =
  | { ok: true; updatedLastSavedAt: number; backupUpdated: boolean }
  | { ok: false; reason: string; blockedByGuard: boolean };

export type RecoverBackupResult =
  | { ok: true; state: GameState; elapsedSec: number; message: string }
  | { ok: false; reason: string };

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
    bossCategoryKills: createInitialBossCategoryKills(),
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

function getStorageOrNull(): Storage | null {
  try {
    if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) return null;
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

interface ParsedSaveDetailed {
  ok: true;
  state: GameState;
  detectedVersion: number;
}

interface ParsedSaveError {
  ok: false;
  status: Extract<SaveLoadStatus, 'CORRUPTED' | 'DECRYPT_FAILED' | 'UNSUPPORTED_VERSION' | 'MIGRATION_FAILED'>;
  detectedVersion: number | null;
  reason: string;
}

function parsePlainSaveJsonDetailed(raw: string): ParsedSaveDetailed | ParsedSaveError {
  let data: Record<string, unknown>;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        ok: false,
        status: 'CORRUPTED',
        detectedVersion: null,
        reason: '存档根节点不是有效对象。',
      };
    }
    data = parsed as Record<string, unknown>;
  } catch {
    return {
      ok: false,
      status: 'CORRUPTED',
      detectedVersion: null,
      reason: '存档 JSON 解析失败，数据可能被截断或损坏。',
    };
  }

  const rawVersion = data.version;
  let detectedVersion = 1;
  if (rawVersion !== undefined) {
    if (typeof rawVersion !== 'number' || !Number.isFinite(rawVersion) || rawVersion < 0) {
      return {
        ok: false,
        status: 'CORRUPTED',
        detectedVersion: null,
        reason: '存档版本号非法，拒绝覆盖读取。',
      };
    }
    detectedVersion = Math.floor(rawVersion);
    if (detectedVersion > CURRENT_SAVE_VERSION) {
      return {
        ok: false,
        status: 'UNSUPPORTED_VERSION',
        detectedVersion,
        reason: `当前程序仅支持 v${CURRENT_SAVE_VERSION} 及以下存档，检测到高版本 v${detectedVersion} 存档，已锁定保护原始数据。`,
      };
    }
  }

  if (
    typeof data.playerName !== 'string' ||
    data.playerName.trim().length === 0 ||
    typeof data.realmIndex !== 'number' ||
    !Number.isFinite(data.realmIndex) ||
    !Number.isInteger(data.realmIndex) ||
    data.realmIndex < 0 ||
    data.realmIndex >= REALMS.length ||
    !data.skills ||
    typeof data.skills !== 'object' ||
    Array.isArray(data.skills) ||
    !data.baseAttributes ||
    typeof data.baseAttributes !== 'object' ||
    Array.isArray(data.baseAttributes)
  ) {
    return {
      ok: false,
      status: 'CORRUPTED',
      detectedVersion,
      reason: '存档缺少必要核心字段或境界索引超出合法范围（0–29）。',
    };
  }

  try {
    // Merge with fresh defaults to ensure forward compatibility with v1 -> v2 & future Mod versions
    const fallback = createInitialGameState(data.playerName);
    const preservedLastSavedAt =
      typeof data.lastSavedAt === 'number' && Number.isFinite(data.lastSavedAt) && data.lastSavedAt >= 0
        ? data.lastSavedAt
        : fallback.lastSavedAt;
    const rawLore = data.lore as GameState['lore'] | undefined;
    const rawSettings = data.settings as Partial<GameState['settings']> | undefined;
    const hasLegacyLoreProgress = Boolean(
      (Array.isArray(rawLore?.discoveredClues) && rawLore.discoveredClues.length > 0) ||
        (Array.isArray(rawLore?.unlockedEras) && rawLore.unlockedEras.length > 1) ||
        (Array.isArray(rawLore?.claimedInheritances) && rawLore.claimedInheritances.length > 0)
    );
    const mergedEnabledMods = {
      ...createDefaultEnabledMods(),
      ...(hasLegacyLoreProgress && !rawSettings?.enabledMods ? { perfect_zhetian: true } : {}),
      ...(rawSettings?.enabledMods ?? {}),
    };

    const rawPets = data.pets as GameState['pets'] | undefined;
    const rawModConfig = data.modConfig as GameState['modConfig'] | undefined;
    const rawCombatBuild = data.combatBuild as GameState['combatBuild'] | undefined;
    const rawExploration = data.exploration as GameState['exploration'] | undefined;
    const rawCodex =
      data.codex && typeof data.codex === 'object' && !Array.isArray(data.codex)
        ? (data.codex as Partial<GameState['codex']>)
        : {};
    const sanitizedCodexMonsters =
      rawCodex.monsters &&
      typeof rawCodex.monsters === 'object' &&
      !Array.isArray(rawCodex.monsters)
        ? rawCodex.monsters
        : {};

    const merged: GameState = {
      ...fallback,
      ...(data as Partial<GameState>),
      saveId: typeof data.saveId === 'string' && data.saveId ? data.saveId : fallback.saveId,
      version: CURRENT_SAVE_VERSION,
      lastSavedAt: preservedLastSavedAt,
      baseAttributes: { ...fallback.baseAttributes, ...(data.baseAttributes as GameState['baseAttributes']) },
      spiritRoot: { ...fallback.spiritRoot, ...(data.spiritRoot as Partial<GameState['spiritRoot']>) },
      skills: { ...fallback.skills, ...(data.skills as Partial<GameState['skills']>) },
      settings: {
        ...fallback.settings,
        ...(rawSettings ?? {}),
        gameSpeed: ([1, 2, 5, 10].includes(rawSettings?.gameSpeed as number)
          ? rawSettings?.gameSpeed
          : 1) as 1 | 2 | 5 | 10,
        enabledMods: mergedEnabledMods,
      },
      statsTracker: { ...fallback.statsTracker, ...(data.statsTracker as Partial<GameState['statsTracker']>) },
      combat: { ...fallback.combat, ...(data.combat as Partial<GameState['combat']>) },
      codex: {
        ...fallback.codex,
        ...rawCodex,
        monsters: { ...sanitizedCodexMonsters },
        items: Array.isArray(rawCodex.items) ? rawCodex.items : fallback.codex.items,
        techniques: Array.isArray(rawCodex.techniques)
          ? rawCodex.techniques
          : fallback.codex.techniques,
        pets: Array.isArray(rawCodex.pets) ? rawCodex.pets : fallback.codex.pets,
      },
      sect: { ...fallback.sect, ...(data.sect as Partial<GameState['sect']>) },
      pets:
        rawPets && typeof rawPets === 'object' && !Array.isArray(rawPets)
          ? {
              owned: { ...(rawPets.owned ?? {}) },
              activePetId: rawPets.activePetId ?? null,
            }
          : rawPets !== undefined
            ? rawPets
            : { ...fallback.pets },
      petXpFormatVersion:
        typeof data.petXpFormatVersion === 'number' ? data.petXpFormatVersion : 0,
      ...(data.petXpMigrationSummary ? { petXpMigrationSummary: data.petXpMigrationSummary as GameState['petXpMigrationSummary'] } : {}),
      lore: {
        ...fallback.lore,
        ...(rawLore ?? {}),
        unlockedEras:
          Array.isArray(rawLore?.unlockedEras) && rawLore.unlockedEras.length > 0
            ? rawLore.unlockedEras
            : fallback.lore.unlockedEras,
        discoveredClues: Array.isArray(rawLore?.discoveredClues) ? rawLore.discoveredClues : [],
        acceptedClues: Array.isArray(rawLore?.acceptedClues) ? rawLore.acceptedClues : [],
        plotFlags: Array.isArray(rawLore?.plotFlags) ? rawLore.plotFlags : [],
        characterStages: {
          ...fallback.lore.characterStages,
          ...(rawLore?.characterStages ?? {}),
        },
        characterSideQuests: { ...(rawLore?.characterSideQuests ?? {}) },
        completedProjections: Array.isArray(rawLore?.completedProjections)
          ? rawLore.completedProjections
          : [],
        claimedInheritances: Array.isArray(rawLore?.claimedInheritances)
          ? rawLore.claimedInheritances
          : [],
        triggeredPressureEvents: Array.isArray(rawLore?.triggeredPressureEvents)
          ? rawLore.triggeredPressureEvents
          : [],
      },
      exploration: {
        ...fallback.exploration,
        ...(rawExploration ?? {}),
        discoveredMaps: Array.isArray(rawExploration?.discoveredMaps)
          ? rawExploration.discoveredMaps
          : fallback.exploration.discoveredMaps,
        completedNodes: Array.isArray(rawExploration?.completedNodes)
          ? rawExploration.completedNodes
          : [],
        puzzles: { ...(rawExploration?.puzzles ?? {}) },
        collectedClueNotes: Array.isArray(rawExploration?.collectedClueNotes)
          ? rawExploration.collectedClueNotes
          : [],
        secretRealmProgress: { ...(rawExploration?.secretRealmProgress ?? {}) },
        secretRealmEncounters: { ...(rawExploration?.secretRealmEncounters ?? {}) },
        activeTimers: { ...(rawExploration?.activeTimers ?? {}) },
        activeRepeatableRuns: { ...(rawExploration?.activeRepeatableRuns ?? {}) },
        repeatableCooldowns: { ...(rawExploration?.repeatableCooldowns ?? {}) },
        npcDialogueTokens: Array.isArray(rawExploration?.npcDialogueTokens)
          ? rawExploration.npcDialogueTokens
          : [],
        kunpengAgilityTrial: rawExploration?.kunpengAgilityTrial
          ? { ...rawExploration.kunpengAgilityTrial }
          : undefined,
      },
      tenFiends: cloneTenFiendsState(data.tenFiends as GameState['tenFiends']),
      virtualGodRealm: cloneVirtualGodRealmState(data.virtualGodRealm as GameState['virtualGodRealm']),
      upperRealm: cloneUpperRealmState(data.upperRealm as GameState['upperRealm']),
      nineHeavens: cloneNineHeavensState(data.nineHeavens as GameState['nineHeavens']),
      exoticRealm: cloneExoticRealmState(data.exoticRealm as GameState['exoticRealm']),
      borderWar: cloneBorderWarState(data.borderWar as GameState['borderWar']),
      immortalDomain: cloneImmortalDomainState(data.immortalDomain as GameState['immortalDomain']),
      seaOfRealms: cloneSeaOfRealmsState(data.seaOfRealms as GameState['seaOfRealms']),
      ultimateAncientLand: cloneUltimateAncientLandState(data.ultimateAncientLand as GameState['ultimateAncientLand']),
      aboveHeavens: mergedEnabledMods.perfect_zhetian
        ? cloneAboveHeavensState(data.aboveHeavens as GameState['aboveHeavens'])
        : undefined,
      combatBuild: rawCombatBuild
        ? {
            ...fallback.combatBuild,
            ...rawCombatBuild,
            strategy: {
              ...fallback.combatBuild.strategy,
              ...(rawCombatBuild.strategy ?? {}),
              skillOrder: Array.isArray(rawCombatBuild.strategy?.skillOrder)
                ? rawCombatBuild.strategy.skillOrder
                : fallback.combatBuild.strategy.skillOrder,
            },
            presets:
              Array.isArray(rawCombatBuild.presets) && rawCombatBuild.presets.length > 0
                ? rawCombatBuild.presets
                : fallback.combatBuild.presets,
            activeBuffs: Array.isArray(rawCombatBuild.activeBuffs)
              ? rawCombatBuild.activeBuffs
              : [],
            unlockedTitles: Array.isArray(rawCombatBuild.unlockedTitles)
              ? rawCombatBuild.unlockedTitles
              : [],
            activeTitle: rawCombatBuild.activeTitle ?? null,
          }
        : createInitialCombatBuildState(),
      talents: cloneTalentsState(data.talents as GameState['talents']),
      daoTree: normalizeDaoTreeState(data.daoTree as GameState['daoTree'], data.realmIndex),
      beyondDaoBonuses: {
        ...fallback.beyondDaoBonuses,
        ...(data.beyondDaoBonuses as Partial<GameState['beyondDaoBonuses']>),
      },
      bossRespawns: { ...((data.bossRespawns as Record<string, number>) ?? {}) },
      bossCategoryKills: migrateBossCategoryKillsFromCodex(
        data.bossCategoryKills as Partial<Record<BossCategory, unknown>> | undefined,
        sanitizedCodexMonsters
      ),
      pityCounters: { ...((data.pityCounters as Record<string, number>) ?? {}) },
      modConfig: {
        installedMods: {
          perfect_zhetian: {
            enabled: Boolean(mergedEnabledMods.perfect_zhetian),
            version: MOD_PACKS.perfect_zhetian.version,
            schemaVersion:
              rawModConfig?.installedMods?.perfect_zhetian?.schemaVersion ??
              CURRENT_MOD_SCHEMA_VERSION,
            lastToggledAt:
              rawModConfig?.installedMods?.perfect_zhetian?.lastToggledAt ?? Date.now(),
            ...(rawModConfig?.installedMods?.perfect_zhetian?.realmFreeze
              ? { realmFreeze: rawModConfig.installedMods.perfect_zhetian.realmFreeze }
              : {}),
          },
        },
      },
      modSaves: { ...((data.modSaves as GameState['modSaves']) ?? {}) },
      redeemedCdks: Array.isArray(data.redeemedCdks) ? (data.redeemedCdks as string[]) : [],
      devModeUnlocked: Boolean(data.devModeUnlocked),
      offlineMeta: {
        ...fallback.offlineMeta,
        ...(data.offlineMeta as Partial<GameState['offlineMeta']>),
      },
      autoSaveMeta: {
        ...fallback.autoSaveMeta,
        ...(data.autoSaveMeta as Partial<GameState['autoSaveMeta']>),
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

    return { ok: true, state: merged, detectedVersion };
  } catch (err) {
    return {
      ok: false,
      status: detectedVersion < CURRENT_SAVE_VERSION ? 'MIGRATION_FAILED' : 'CORRUPTED',
      detectedVersion,
      reason: err instanceof Error ? `存档迁移或规范化失败：${err.message}` : '存档迁移或规范化失败。',
    };
  }
}

export function inspectRawSavePayload(raw: string | null): ParsedSaveDetailed | ParsedSaveError | { ok: false; status: 'MISSING'; detectedVersion: null; reason: string } {
  if (raw === null || raw === undefined) {
    return { ok: false, status: 'MISSING', detectedVersion: null, reason: '本地未检测到存档。' };
  }
  if (typeof raw !== 'string') {
    return { ok: false, status: 'CORRUPTED', detectedVersion: null, reason: '存档读取数据类型异常。' };
  }
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, status: 'CORRUPTED', detectedVersion: null, reason: '存档数据为空字符串，可能已截断损坏。' };
  }
  if (isEncryptedSaveToken(trimmed)) {
    const dec = decryptSavePayload(trimmed);
    if (!dec.ok) {
      const isUnsupportedVer = dec.reason.includes('不支持的加密存档版本');
      return {
        ok: false,
        status: isUnsupportedVer ? 'UNSUPPORTED_VERSION' : 'DECRYPT_FAILED',
        detectedVersion: null,
        reason: dec.reason,
      };
    }
    return parsePlainSaveJsonDetailed(dec.plainJson);
  }
  return parsePlainSaveJsonDetailed(trimmed);
}

function parseResetTransactionRecord(storage: Storage): SaveResetTransactionRecord | null {
  try {
    const rawTx = storage.getItem(SAVE_RESET_TX_KEY);
    if (!rawTx) return null;
    const parsed = JSON.parse(rawTx) as Partial<SaveResetTransactionRecord> | null;
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.txId === 'string' &&
      typeof parsed.targetSaveId === 'string' &&
      (parsed.mode === 'normal_reset' ||
        parsed.mode === 'abandon_corrupted' ||
        parsed.mode === 'start_new') &&
      (parsed.phase === 'SNAPSHOT_READY' || parsed.phase === 'PRIMARY_WRITTEN')
    ) {
      return parsed as SaveResetTransactionRecord;
    }
    return null;
  } catch {
    return null;
  }
}

export function getFullPreRecoveryRawPayload(): string | null {
  try {
    const storage = getStorageOrNull();
    if (!storage) return null;
    return storage.getItem(SAVE_PRE_RECOVERY_BACKUP_KEY);
  } catch {
    return null;
  }
}

export function inspectSaveBackup(): SaveBackupInspection {
  const storage = getStorageOrNull();
  if (!storage) {
    return { exists: false, valid: false, status: 'MISSING', rawPayload: null };
  }
  try {
    const interruptedTx = parseResetTransactionRecord(storage);
    const candidateKeys = interruptedTx
      ? [
          SAVE_BACKUP_STORAGE_KEY,
          SAVE_RESET_BACKUP_ARCHIVE_KEY,
          SAVE_PRE_RECOVERY_BACKUP_KEY,
        ]
      : [SAVE_BACKUP_STORAGE_KEY];

    let firstExisting: SaveBackupInspection | null = null;
    for (const key of candidateKeys) {
      const rawCandidate = storage.getItem(key);
      if (rawCandidate === null) continue;
      const inspected = inspectRawSavePayload(rawCandidate);
      if (inspected.ok) {
        return {
          exists: true,
          valid: true,
          status: 'VALID',
          rawPayload: rawCandidate,
          state: inspected.state,
          sourceKey: key,
        };
      }
      if (!firstExisting) {
        firstExisting = {
          exists: true,
          valid: false,
          status: inspected.status,
          rawPayload: rawCandidate,
          reason: inspected.reason,
          sourceKey: key,
        };
      }
    }

    return firstExisting ?? { exists: false, valid: false, status: 'MISSING', rawPayload: null };
  } catch (err) {
    return {
      exists: false,
      valid: false,
      status: 'CORRUPTED',
      rawPayload: null,
      reason: err instanceof Error ? err.message : 'backup_inspection_failed',
    };
  }
}

export function createRawSaveBackup(
  rawOverride?: string
): { ok: true } | { ok: false; reason: string } {
  const storage = getStorageOrNull();
  if (!storage) return { ok: false, reason: 'localStorage_unavailable' };
  try {
    const raw = rawOverride ?? storage.getItem(SAVE_STORAGE_KEY);
    const inspected = inspectRawSavePayload(raw);
    if (!inspected.ok || typeof raw !== 'string') {
      return { ok: false, reason: inspected.ok ? 'invalid_raw' : inspected.reason };
    }
    storage.setItem(SAVE_BACKUP_STORAGE_KEY, raw);
    const readback = storage.getItem(SAVE_BACKUP_STORAGE_KEY);
    if (readback !== raw) {
      return { ok: false, reason: 'backup_readback_verification_failed' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'backup_write_failed' };
  }
}

/**
 * Stage 18.6-B0 / B0-R2: Strictly read-only save inspection and loading.
 * - NEVER modifies lastSavedAt.
 * - NEVER writes or overwrites localStorage.
 * - Distinguishes MISSING / CORRUPTED / DECRYPT_FAILED / UNSUPPORTED_VERSION / MIGRATION_FAILED / RECOVERY_REQUIRED.
 * - Detects unfinished reset transactions without mutating storage.
 */
export function inspectAndLoadSaveFromStorage(now = Date.now()): SaveLoadInspectionResult {
  const backup = inspectSaveBackup();
  const storage = getStorageOrNull();
  if (!storage) {
    return {
      status: 'MISSING',
      state: null,
      elapsedSec: 0,
      rawDataPresent: false,
      rawPayload: null,
      detectedVersion: null,
      errorReason: null,
      backup,
      interruptedResetTx: null,
    };
  }

  const interruptedResetTx = parseResetTransactionRecord(storage);

  let raw: string | null = null;
  try {
    raw = storage.getItem(SAVE_STORAGE_KEY);
  } catch (err) {
    return {
      status: 'CORRUPTED',
      state: null,
      elapsedSec: 0,
      rawDataPresent: false,
      rawPayload: null,
      detectedVersion: null,
      errorReason: err instanceof Error ? err.message : 'storage_read_failed',
      backup,
      interruptedResetTx,
    };
  }

  if (raw === null) {
    if (backup.exists && backup.valid) {
      return {
        status: 'RECOVERY_REQUIRED',
        state: null,
        elapsedSec: 0,
        rawDataPresent: false,
        rawPayload: null,
        detectedVersion: null,
        errorReason: interruptedResetTx
          ? `检测到上次重开/重置事务中断（阶段：${interruptedResetTx.phase}），主存档缺失但保护快照完好可供恢复。`
          : '主存档已缺失，但检测到完整有效的原始备份可供恢复。',
        backup,
        interruptedResetTx,
      };
    }
    return {
      status: 'MISSING',
      state: null,
      elapsedSec: 0,
      rawDataPresent: false,
      rawPayload: null,
      detectedVersion: null,
      errorReason: null,
      backup,
      interruptedResetTx,
    };
  }

  const inspected = inspectRawSavePayload(raw);
  if (!inspected.ok) {
    return {
      status: inspected.status === 'MISSING' ? 'CORRUPTED' : inspected.status,
      state: null,
      elapsedSec: 0,
      rawDataPresent: true,
      rawPayload: raw,
      detectedVersion: inspected.detectedVersion,
      errorReason: interruptedResetTx
        ? `检测到未完成的重置事务且当前主存档异常：${inspected.reason}`
        : inspected.reason,
      backup,
      interruptedResetTx,
    };
  }

  const parsed = inspected.state;
  const elapsedSec =
    typeof parsed.lastSavedAt === 'number' && Number.isFinite(parsed.lastSavedAt) && parsed.lastSavedAt > 0
      ? Math.max(0, (now - parsed.lastSavedAt) / 1000)
      : 0;

  return {
    status: 'VALID',
    state: parsed,
    elapsedSec,
    rawDataPresent: true,
    rawPayload: raw,
    detectedVersion: inspected.detectedVersion,
    errorReason: null,
    backup,
    interruptedResetTx,
  };
}

export function recoverSaveFromBackup(now = Date.now()): RecoverBackupResult {
  const storage = getStorageOrNull();
  if (!storage) {
    return { ok: false, reason: '本地存储不可用，无法执行备份恢复。' };
  }

  const backup = inspectSaveBackup();
  if (!backup.exists || !backup.valid || !backup.rawPayload || !backup.state) {
    return {
      ok: false,
      reason: backup.exists
        ? `备份校验失败（${backup.reason ?? backup.status}），已终止恢复，原始数据未受破坏。`
        : '未找到可用的本地备份。',
    };
  }

  const prevPrimary = storage.getItem(SAVE_STORAGE_KEY);
  const rollbackPrimary = () => {
    try {
      if (prevPrimary !== null) {
        if (storage.getItem(SAVE_STORAGE_KEY) !== prevPrimary) {
          storage.setItem(SAVE_STORAGE_KEY, prevPrimary);
        }
      } else {
        storage.removeItem(SAVE_STORAGE_KEY);
      }
    } catch {
      // ignore rollback error
    }
  };

  if (backup.sourceKey !== SAVE_PRE_RECOVERY_BACKUP_KEY) {
    try {
      if (prevPrimary !== null && prevPrimary !== backup.rawPayload) {
        storage.setItem(SAVE_PRE_RECOVERY_BACKUP_KEY, prevPrimary);
      }
    } catch {
      // Non-fatal: even if pre-recovery snapshot cannot be stored (e.g. tight quota), do not destroy backup
    }
  }

  try {
    storage.setItem(SAVE_STORAGE_KEY, backup.rawPayload);
    const readback = storage.getItem(SAVE_STORAGE_KEY);
    if (readback !== backup.rawPayload) {
      rollbackPrimary();
      return { ok: false, reason: '恢复写入后回读校验不一致，已尝试回滚，请导出备份以防丢失。' };
    }
    const reinspected = inspectRawSavePayload(readback);
    if (!reinspected.ok) {
      rollbackPrimary();
      return { ok: false, reason: `恢复后校验异常：${reinspected.reason}` };
    }
    // Clear any stale interrupted reset tx journal once verified save is restored cleanly
    try {
      if (storage.getItem(SAVE_RESET_TX_KEY) !== null) {
        storage.removeItem(SAVE_RESET_TX_KEY);
      }
    } catch {
      // non-fatal cleanup
    }
    const elapsedSec =
      typeof reinspected.state.lastSavedAt === 'number' &&
      Number.isFinite(reinspected.state.lastSavedAt) &&
      reinspected.state.lastSavedAt > 0
        ? Math.max(0, (now - reinspected.state.lastSavedAt) / 1000)
        : 0;
    return {
      ok: true,
      state: reinspected.state,
      elapsedSec,
      message: `已成功从备份恢复【${reinspected.state.playerName}】的完整存档。`,
    };
  } catch (err) {
    rollbackPrimary();
    return {
      ok: false,
      reason: err instanceof Error ? `恢复写入失败：${err.message}` : '恢复写入失败。',
    };
  }
}

export function trySaveGameToStorage(
  state: GameState,
  options?: { allowOverwriteAbnormal?: boolean }
): { ok: true; updatedLastSavedAt: number; backupUpdated: boolean } | { ok: false; reason: string } {
  const storage = getStorageOrNull();
  if (!storage) {
    lastSaveFailureReason = 'localStorage_unavailable';
    return { ok: false, reason: lastSaveFailureReason };
  }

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
    const plainJson = serializeGameStateToJson(toSave);
    const nextPayload = encryptSavePayload(plainJson);

    // Verify generated payload is cleanly reversible before touching storage
    const selfCheck = inspectRawSavePayload(nextPayload);
    if (!selfCheck.ok) {
      lastSaveFailureReason = `save_self_check_failed:${selfCheck.reason}`;
      return { ok: false, reason: lastSaveFailureReason };
    }

    const prevRaw = storage.getItem(SAVE_STORAGE_KEY);
    let backupUpdated = false;
    if (prevRaw !== null) {
      const prevInsp = inspectRawSavePayload(prevRaw);
      if (!prevInsp.ok && !options?.allowOverwriteAbnormal) {
        lastSaveFailureReason = `existing_save_${prevInsp.status.toLowerCase()}_refused_overwrite`;
        return { ok: false, reason: lastSaveFailureReason };
      }
      if (prevInsp.ok && prevRaw !== nextPayload) {
        // Safe write protocol: persist rolling backup of prior valid save BEFORE overwriting primary
        try {
          storage.setItem(SAVE_BACKUP_STORAGE_KEY, prevRaw);
          if (storage.getItem(SAVE_BACKUP_STORAGE_KEY) !== prevRaw) {
            lastSaveFailureReason = 'backup_readback_verification_failed';
            return { ok: false, reason: lastSaveFailureReason };
          }
          backupUpdated = true;
        } catch (bakErr) {
          lastSaveFailureReason =
            bakErr instanceof Error
              ? `backup_write_failed_aborted_primary_overwrite:${bakErr.message}`
              : 'backup_write_failed_aborted_primary_overwrite';
          return { ok: false, reason: lastSaveFailureReason };
        }
      }
    }

    storage.setItem(SAVE_STORAGE_KEY, nextPayload);
    const readback = storage.getItem(SAVE_STORAGE_KEY);
    if (readback !== nextPayload) {
      if (prevRaw !== null) {
        try {
          storage.setItem(SAVE_STORAGE_KEY, prevRaw);
        } catch {
          // ignore rollback error
        }
      } else {
        try {
          storage.removeItem(SAVE_STORAGE_KEY);
        } catch {
          // ignore rollback error
        }
      }
      lastSaveFailureReason = 'primary_save_readback_verification_failed';
      return { ok: false, reason: lastSaveFailureReason };
    }

    // Create initial backup copy AFTER primary key is established on first save
    if (prevRaw === null) {
      try {
        storage.setItem(SAVE_BACKUP_STORAGE_KEY, nextPayload);
        backupUpdated = storage.getItem(SAVE_BACKUP_STORAGE_KEY) === nextPayload;
      } catch {
        // Non-fatal on brand-new save if secondary backup hits tight quota; primary is already verified
      }
    }

    // Clear stale committed reset tx journal if present after verified formal save
    try {
      if (storage.getItem(SAVE_RESET_TX_KEY) !== null) {
        storage.removeItem(SAVE_RESET_TX_KEY);
      }
    } catch {
      // non-fatal
    }

    lastSaveFailureReason = null;
    return { ok: true, updatedLastSavedAt: now, backupUpdated };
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

let activeResetTxId: string | null = null;

export function isSaveResetTransactionInProgress(): boolean {
  return activeResetTxId !== null;
}

/**
 * Stage 18.6-B0-R2 (R2-01): Protect-before-replace reset/new-game transaction.
 * Note on platform limits: browser localStorage does NOT support native multi-key ACID transactions.
 * Data safety is enforced by:
 * 1) Constructing & verifying the new save payload entirely in memory before touching any key.
 * 2) Writing & readback-verifying full snapshots of existing primary (including corrupted raw)
 *    and existing backup BEFORE replacing primary.
 * 3) Writing a transaction journal (SAVE_RESET_TX_KEY) before primary replacement so startup can
 *    detect an interrupted mid-transaction refresh and recover from the snapshot.
 * 4) Rolling back primary if primary write, readback, or post-write inspection fails.
 * 5) Only updating/cleaning rolling backup keys AFTER the new primary is verified readable.
 */
export function performProtectedResetTransaction(options: {
  newPlayerName: string;
  mode: ResetTransactionMode;
  now?: number;
}): ProtectedResetResult {
  if (activeResetTxId !== null) {
    return {
      ok: false,
      reason: 'reset_transaction_already_in_progress',
      rolledBack: false,
      oldSavePreserved: true,
    };
  }

  const storage = getStorageOrNull();
  if (!storage) {
    return {
      ok: false,
      reason: 'localStorage_unavailable',
      rolledBack: false,
      oldSavePreserved: true,
    };
  }

  const txId = createUid('reset_tx');
  activeResetTxId = txId;

  try {
    const now = options.now ?? Date.now();
    const fresh = createInitialGameState(options.newPlayerName, now);

    const petXpCheck = validatePetXpPersistence(fresh.pets?.owned, 'performProtectedResetTransaction');
    if (!petXpCheck.ok) {
      return {
        ok: false,
        reason: petXpCheck.overflowPets[0]?.reason ?? 'pet_xp_validation_failed',
        rolledBack: false,
        oldSavePreserved: true,
      };
    }
    const petLvCheck = validatePetOwnedLevelsPersistence(
      fresh.pets?.owned,
      'performProtectedResetTransaction'
    );
    if (!petLvCheck.ok) {
      return {
        ok: false,
        reason: petLvCheck.invalidPets[0]?.reason ?? 'pet_level_validation_failed',
        rolledBack: false,
        oldSavePreserved: true,
      };
    }

    let nextPayload: string;
    try {
      const toSave: GameState = structuredClone(fresh);
      toSave.version = CURRENT_SAVE_VERSION;
      toSave.lastSavedAt = now;
      toSave.autoSaveMeta = {
        lastAutoSavedAt: now,
        saveCount: 1,
        lastResult: 'ok',
      };
      const plainJson = serializeGameStateToJson(toSave);
      nextPayload = encryptSavePayload(plainJson);
    } catch (serErr) {
      return {
        ok: false,
        reason: serErr instanceof Error ? `new_save_serialize_failed:${serErr.message}` : 'new_save_serialize_failed',
        rolledBack: false,
        oldSavePreserved: true,
      };
    }

    const preCheck = inspectRawSavePayload(nextPayload);
    if (
      !preCheck.ok ||
      preCheck.state.saveId !== fresh.saveId ||
      preCheck.state.playerName !== fresh.playerName
    ) {
      return {
        ok: false,
        reason: preCheck.ok ? 'new_save_identity_self_check_failed' : `new_save_self_check_failed:${preCheck.reason}`,
        rolledBack: false,
        oldSavePreserved: true,
      };
    }

    // Read existing primary & backup BEFORE writing anything
    const prevPrimary = storage.getItem(SAVE_STORAGE_KEY);
    const prevBackup = storage.getItem(SAVE_BACKUP_STORAGE_KEY);
    const prevPrimaryValid = prevPrimary !== null ? inspectRawSavePayload(prevPrimary).ok : false;
    const prevBackupValid = prevBackup !== null ? inspectRawSavePayload(prevBackup).ok : false;

    // Step 1: Stage full pre-reset snapshots with strict readback verification
    if (prevPrimary !== null) {
      try {
        storage.setItem(SAVE_PRE_RECOVERY_BACKUP_KEY, prevPrimary);
        if (storage.getItem(SAVE_PRE_RECOVERY_BACKUP_KEY) !== prevPrimary) {
          return {
            ok: false,
            reason: 'pre_reset_primary_snapshot_readback_mismatch',
            rolledBack: false,
            oldSavePreserved: true,
          };
        }
      } catch (snapErr) {
        return {
          ok: false,
          reason:
            snapErr instanceof Error
              ? `pre_reset_primary_snapshot_failed:${snapErr.message}`
              : 'pre_reset_primary_snapshot_failed',
          rolledBack: false,
          oldSavePreserved: true,
        };
      }
    }

    if (prevBackup !== null) {
      try {
        storage.setItem(SAVE_RESET_BACKUP_ARCHIVE_KEY, prevBackup);
        if (storage.getItem(SAVE_RESET_BACKUP_ARCHIVE_KEY) !== prevBackup) {
          return {
            ok: false,
            reason: 'pre_reset_backup_archive_readback_mismatch',
            rolledBack: false,
            oldSavePreserved: true,
          };
        }
      } catch (bakSnapErr) {
        return {
          ok: false,
          reason:
            bakSnapErr instanceof Error
              ? `pre_reset_backup_archive_failed:${bakSnapErr.message}`
              : 'pre_reset_backup_archive_failed',
          rolledBack: false,
          oldSavePreserved: true,
        };
      }
    }

    // Step 2: Record pending transaction journal before primary replacement
    const txRecord: SaveResetTransactionRecord = {
      txId,
      mode: options.mode,
      phase: 'SNAPSHOT_READY',
      startedAt: now,
      targetSaveId: fresh.saveId,
      hadPrevPrimary: prevPrimary !== null,
      hadPrevBackup: prevBackup !== null,
      prevPrimaryWasValid: prevPrimaryValid,
    };
    const serializedTx = JSON.stringify(txRecord);
    try {
      storage.setItem(SAVE_RESET_TX_KEY, serializedTx);
      if (storage.getItem(SAVE_RESET_TX_KEY) !== serializedTx) {
        storage.removeItem(SAVE_RESET_TX_KEY);
        return {
          ok: false,
          reason: 'reset_tx_journal_readback_mismatch',
          rolledBack: false,
          oldSavePreserved: true,
        };
      }
    } catch (txErr) {
      return {
        ok: false,
        reason:
          txErr instanceof Error
            ? `reset_tx_journal_write_failed:${txErr.message}`
            : 'reset_tx_journal_write_failed',
        rolledBack: false,
        oldSavePreserved: true,
      };
    }

    // Helper to roll back primary save safely if replacement fails
    const rollbackPrimary = (): boolean => {
      try {
        if (prevPrimary !== null) {
          storage.setItem(SAVE_STORAGE_KEY, prevPrimary);
          return storage.getItem(SAVE_STORAGE_KEY) === prevPrimary;
        }
        storage.removeItem(SAVE_STORAGE_KEY);
        return storage.getItem(SAVE_STORAGE_KEY) === null;
      } catch {
        return false;
      }
    };

    // Step 3: Write new primary & enforce readback + full schema/identity verification
    try {
      storage.setItem(SAVE_STORAGE_KEY, nextPayload);
      const readback = storage.getItem(SAVE_STORAGE_KEY);
      if (readback !== nextPayload) {
        const rolledBack = rollbackPrimary();
        if (rolledBack) {
          try {
            storage.removeItem(SAVE_RESET_TX_KEY);
          } catch {
            // keep tx for startup visibility if cleanup fails
          }
        }
        return {
          ok: false,
          reason: 'new_primary_save_readback_mismatch',
          rolledBack,
          oldSavePreserved: rolledBack || prevPrimaryValid || prevBackupValid,
        };
      }

      const verified = inspectRawSavePayload(readback);
      if (
        !verified.ok ||
        verified.state.saveId !== fresh.saveId ||
        verified.state.playerName !== fresh.playerName ||
        verified.state.realmIndex !== fresh.realmIndex
      ) {
        const rolledBack = rollbackPrimary();
        if (rolledBack) {
          try {
            storage.removeItem(SAVE_RESET_TX_KEY);
          } catch {
            // ignore
          }
        }
        return {
          ok: false,
          reason: verified.ok
            ? 'new_primary_post_write_identity_mismatch'
            : `new_primary_post_write_invalid:${verified.reason}`,
          rolledBack,
          oldSavePreserved: rolledBack || prevPrimaryValid || prevBackupValid,
        };
      }

      // Step 4: New primary is verified! Mark PRIMARY_WRITTEN then reconcile backups
      try {
        storage.setItem(
          SAVE_RESET_TX_KEY,
          JSON.stringify({ ...txRecord, phase: 'PRIMARY_WRITTEN' } satisfies SaveResetTransactionRecord)
        );
      } catch {
        // non-fatal; primary is already verified
      }

      if (options.mode === 'abandon_corrupted') {
        // Preserve full corrupted raw snapshot in SAVE_PRE_RECOVERY_BACKUP_KEY AND preserve prior valid backup archive if valid
        if (prevBackupValid && prevBackup !== null) {
          // Only update rolling backup if archive holds the recoverable copy, or keep archive intact
          try {
            storage.setItem(SAVE_BACKUP_STORAGE_KEY, nextPayload);
          } catch {
            // non-fatal
          }
        } else {
          try {
            storage.setItem(SAVE_BACKUP_STORAGE_KEY, nextPayload);
          } catch {
            // non-fatal
          }
        }
      } else {
        try {
          storage.setItem(SAVE_BACKUP_STORAGE_KEY, nextPayload);
        } catch {
          // non-fatal: next formal save populates rolling backup
        }
        try {
          storage.removeItem(SAVE_RESET_BACKUP_ARCHIVE_KEY);
          storage.removeItem(SAVE_PRE_RECOVERY_BACKUP_KEY);
        } catch {
          // non-fatal cleanup
        }
      }

      try {
        storage.removeItem(SAVE_RESET_TX_KEY);
      } catch {
        // non-fatal cleanup
      }

      lastSaveFailureReason = null;
      return {
        ok: true,
        state: verified.state,
        updatedLastSavedAt: verified.state.lastSavedAt,
        txId,
        preservedCorruptedSnapshot: options.mode === 'abandon_corrupted' && prevPrimary !== null,
      };
    } catch (writeErr) {
      const rolledBack = rollbackPrimary();
      if (rolledBack) {
        try {
          storage.removeItem(SAVE_RESET_TX_KEY);
        } catch {
          // ignore
        }
      }
      return {
        ok: false,
        reason:
          writeErr instanceof Error
            ? `new_primary_save_write_failed:${writeErr.message}`
            : 'new_primary_save_write_failed',
        rolledBack,
        oldSavePreserved: rolledBack || prevPrimaryValid || prevBackupValid,
      };
    }
  } finally {
    activeResetTxId = null;
  }
}

export function guardedSaveGameToStorage(
  state: GameState,
  context: SaveWriteGuardContext
): GuardedSaveResult {
  if (activeResetTxId !== null) {
    lastSaveFailureReason = 'guard_blocked_reset_transaction_in_progress';
    return { ok: false, reason: lastSaveFailureReason, blockedByGuard: true };
  }
  if (context.isSandboxMode) {
    lastSaveFailureReason = 'guard_blocked_sandbox_mode';
    return { ok: false, reason: lastSaveFailureReason, blockedByGuard: true };
  }
  if (context.loadStatus === 'NOT_CHECKED' || context.loadStatus === 'LOADING') {
    lastSaveFailureReason = `guard_blocked_load_not_ready:${context.loadStatus}`;
    return { ok: false, reason: lastSaveFailureReason, blockedByGuard: true };
  }
  if (context.loadStatus !== 'VALID' && context.loadStatus !== 'NEW_INITIALIZED') {
    lastSaveFailureReason = `guard_blocked_abnormal_save_status:${context.loadStatus}`;
    return { ok: false, reason: lastSaveFailureReason, blockedByGuard: true };
  }
  if (context.gameStateInitialized === false) {
    lastSaveFailureReason = 'guard_blocked_gamestate_uninitialized';
    return { ok: false, reason: lastSaveFailureReason, blockedByGuard: true };
  }
  if (
    !state ||
    typeof state !== 'object' ||
    typeof state.saveId !== 'string' ||
    !state.saveId.trim() ||
    typeof state.playerName !== 'string' ||
    !state.playerName.trim() ||
    typeof state.realmIndex !== 'number' ||
    !Number.isFinite(state.realmIndex) ||
    !state.skills ||
    !state.baseAttributes
  ) {
    lastSaveFailureReason = 'guard_blocked_invalid_gamestate_shape';
    return { ok: false, reason: lastSaveFailureReason, blockedByGuard: true };
  }
  // R2-03 (R1-ISSUE-04): Fail-closed expectedSaveId validation
  if (!context.allowSaveIdChange) {
    if (typeof context.expectedSaveId !== 'string' || !context.expectedSaveId.trim()) {
      lastSaveFailureReason = 'guard_blocked_missing_expected_save_id';
      return { ok: false, reason: lastSaveFailureReason, blockedByGuard: true };
    }
    if (state.saveId !== context.expectedSaveId) {
      lastSaveFailureReason = `guard_blocked_save_id_mismatch:${state.saveId}!=${context.expectedSaveId}`;
      return { ok: false, reason: lastSaveFailureReason, blockedByGuard: true };
    }
  }

  const res = trySaveGameToStorage(state, { allowOverwriteAbnormal: context.allowSaveIdChange });
  if (!res.ok) {
    return { ok: false, reason: res.reason, blockedByGuard: false };
  }
  return {
    ok: true,
    updatedLastSavedAt: res.updatedLastSavedAt,
    backupUpdated: res.backupUpdated,
  };
}

export function saveGameToStorage(state: GameState): boolean {
  return trySaveGameToStorage(state).ok;
}

export function hasSavedGame(): boolean {
  try {
    const storage = getStorageOrNull();
    if (!storage) return false;
    return storage.getItem(SAVE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

export function loadGameFromStorage(): { state: GameState; elapsedSec: number } | null {
  try {
    const res = inspectAndLoadSaveFromStorage(Date.now());
    if (res.status !== 'VALID' || !res.state) return null;
    return { state: res.state, elapsedSec: res.elapsedSec };
  } catch {
    return null;
  }
}

export function clearSavedGame(options?: { includeBackup?: boolean }): void {
  try {
    const storage = getStorageOrNull();
    if (!storage) return;
    storage.removeItem(SAVE_STORAGE_KEY);
    if (options?.includeBackup) {
      storage.removeItem(SAVE_BACKUP_STORAGE_KEY);
      storage.removeItem(SAVE_PRE_RECOVERY_BACKUP_KEY);
      storage.removeItem(SAVE_RESET_BACKUP_ARCHIVE_KEY);
      storage.removeItem(SAVE_RESET_TX_KEY);
    }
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
  const detailed = parsePlainSaveJsonDetailed(dec.plainJson);
  if (!detailed.ok) {
    return { ok: false, reason: detailed.reason };
  }
  return { ok: true, state: detailed.state };
}

/**
 * Parses either an authenticated WDCS1 encrypted save token OR a legacy plaintext JSON
 * (used for internal migration of pre-encryption localStorage saves and compatibility tests).
 * Note: Any tampered WDCS1 token or unsupported higher version is strictly rejected (returns null).
 */
export function parseSaveJson(raw: string): GameState | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isEncryptedSaveToken(trimmed)) {
    const dec = decryptSavePayload(trimmed);
    if (!dec.ok) return null;
    const res = parsePlainSaveJsonDetailed(dec.plainJson);
    return res.ok ? res.state : null;
  }
  const res = parsePlainSaveJsonDetailed(trimmed);
  return res.ok ? res.state : null;
}

function parsePlainSaveJson(raw: string): GameState | null {
  const res = parsePlainSaveJsonDetailed(raw);
  return res.ok ? res.state : null;
}
