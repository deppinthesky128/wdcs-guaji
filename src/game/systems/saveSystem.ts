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
  cloneVolume12State,
  sanitizeV12AncestorVictoryEvents,
  syncVolume12Progress,
} from './volume12System';
import {
  decryptSavePayload,
  encryptSavePayload,
  isEncryptedSaveToken,
  SAVE_CIPHER_PREFIX,
} from './saveCrypto';
import { syncLeaderboardPeakCombatPower } from './leaderboardSystem';

export { SAVE_CIPHER_PREFIX, isEncryptedSaveToken };

export const SAVE_STORAGE_KEY = 'wudao_changshenglu_save_v1';
export const SAVE_BACKUP_STORAGE_KEY = 'wudao_changshenglu_save_backup_v1';
export const SAVE_PRE_RECOVERY_BACKUP_KEY = 'wudao_changshenglu_save_pre_recovery_v1';
export const SAVE_RESET_TX_KEY = 'wudao_changshenglu_reset_tx_v1';
export const SAVE_RESET_BACKUP_ARCHIVE_KEY = 'wudao_changshenglu_reset_backup_archive_v1';
export const CURRENT_SAVE_VERSION = 2;

export const MAX_SAVE_SLOTS = 6;
export type SaveSlotIndex = 1 | 2 | 3 | 4 | 5 | 6;
export type SaveSlotId = 'slot_1' | 'slot_2' | 'slot_3' | 'slot_4' | 'slot_5' | 'slot_6';
export const SAVE_SLOT_IDS: readonly SaveSlotId[] = [
  'slot_1',
  'slot_2',
  'slot_3',
  'slot_4',
  'slot_5',
  'slot_6',
] as const;

export const SAVE_SLOTS_INDEX_KEY = 'wdcs_save_slots_index_v1';
export const LEGACY_MIGRATION_TX_KEY = 'wdcs_legacy_migration_tx_v1';

export interface SaveKeyNamespace {
  namespaceId: string;
  slotId?: SaveSlotId;
  primary: string;
  backup: string;
  preRecovery: string;
  resetTx: string;
  resetBackupArchive: string;
  devSandboxBackup?: string;
}

export interface SlotStorageKeyNamespace extends SaveKeyNamespace {
  slotId: SaveSlotId;
  devSandboxBackup: string;
}

const LEGACY_SINGLE_SAVE_KEYS: Readonly<SaveKeyNamespace> = Object.freeze({
  namespaceId: 'legacy_single',
  primary: SAVE_STORAGE_KEY,
  backup: SAVE_BACKUP_STORAGE_KEY,
  preRecovery: SAVE_PRE_RECOVERY_BACKUP_KEY,
  resetTx: SAVE_RESET_TX_KEY,
  resetBackupArchive: SAVE_RESET_BACKUP_ARCHIVE_KEY,
});

function buildSlotKeys(slotId: SaveSlotId): Readonly<SlotStorageKeyNamespace> {
  return Object.freeze({
    namespaceId: slotId,
    slotId,
    primary: `wdcs_save_${slotId}`,
    backup: `wdcs_save_backup_${slotId}`,
    preRecovery: `wdcs_save_pre_recovery_${slotId}`,
    resetTx: `wdcs_save_reset_tx_${slotId}`,
    resetBackupArchive: `wdcs_save_reset_backup_archive_${slotId}`,
    devSandboxBackup: `wdcs_dev_sandbox_backup_${slotId}`,
  });
}

const SLOT_STORAGE_KEYS_MAP: Readonly<Record<SaveSlotId, Readonly<SlotStorageKeyNamespace>>> = Object.freeze({
  slot_1: buildSlotKeys('slot_1'),
  slot_2: buildSlotKeys('slot_2'),
  slot_3: buildSlotKeys('slot_3'),
  slot_4: buildSlotKeys('slot_4'),
  slot_5: buildSlotKeys('slot_5'),
  slot_6: buildSlotKeys('slot_6'),
});

export function isValidSaveSlotId(value: unknown): value is SaveSlotId {
  return typeof value === 'string' && (SAVE_SLOT_IDS as readonly string[]).includes(value);
}

export function getSaveSlotIndex(slotId: SaveSlotId): SaveSlotIndex {
  const idx = SAVE_SLOT_IDS.indexOf(slotId);
  if (idx < 0) {
    throw new Error(`Invalid save slot id: ${String(slotId)}`);
  }
  return (idx + 1) as SaveSlotIndex;
}

export function getSlotStorageKeys(slotId: SaveSlotId): Readonly<SlotStorageKeyNamespace> {
  if (!isValidSaveSlotId(slotId)) {
    throw new Error(`Invalid save slot id: ${String(slotId)}`);
  }
  return SLOT_STORAGE_KEYS_MAP[slotId];
}

export type SlotMigrationStatus =
  | 'none'
  | 'not_needed'
  | 'in_progress'
  | 'migrated'
  | 'migrated_abnormal'
  | 'failed';

export type LegacyMigrationOverallStatus =
  | 'pending'
  | 'in_progress'
  | 'completed_migrated'
  | 'completed_empty'
  | 'completed_abnormal'
  | 'failed';

export interface SaveSlotMeta {
  slotId: SaveSlotId;
  slotIndex: SaveSlotIndex;
  occupied: boolean;
  saveId: string | null;
  createdAt: number | null;
  lastSavedAt: number | null;
  lastPlayedAt: number | null;
  saveVersion: number | null;
  displayName: string | null;
  realmIndex: number | null;
  playerLevel: number | null;
  storageHealth: SaveLoadStatus;
  migrationStatus: SlotMigrationStatus;
}

export interface SaveSlotsIndexRecord {
  indexVersion: 1;
  updatedAt: number;
  lastActiveSlotId: SaveSlotId | null;
  legacyMigration: {
    status: LegacyMigrationOverallStatus;
    startedAt?: number;
    completedAt?: number;
    sourceKey?: string;
    migratedSlotId?: 'slot_1';
    migratedSaveId?: string | null;
    lastError?: string | null;
  };
  slots: Record<SaveSlotId, SaveSlotMeta>;
}

export interface LegacyMigrationTransactionRecord {
  txId: string;
  phase: 'STARTED' | 'SLOT1_PRIMARY_WRITTEN' | 'SLOT1_BACKUP_WRITTEN';
  startedAt: number;
  targetSlotId: 'slot_1';
  targetSaveId: string | null;
  sourceKind: 'valid_primary' | 'abnormal_or_recovery' | 'empty';
  hadPreExistingSlot1: boolean;
}

export interface ActiveSlotSessionContext {
  slotId: SaveSlotId;
  expectedSaveId: string;
  sessionEpoch: number;
}

export type ResetTransactionMode = 'normal_reset' | 'abandon_corrupted' | 'start_new';

export interface SaveResetTransactionRecord {
  txId: string;
  mode: ResetTransactionMode;
  phase: 'SNAPSHOT_READY' | 'PRIMARY_WRITTEN';
  startedAt: number;
  targetSaveId: string;
  slotId?: SaveSlotId;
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
      slotId?: SaveSlotId;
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
  slotId?: SaveSlotId;
}

export interface SaveWriteGuardContext {
  loadStatus: SaveLoadStatus;
  expectedSaveId: string | null;
  isSandboxMode: boolean;
  gameStateInitialized?: boolean;
  allowSaveIdChange?: boolean;
  slotId?: SaveSlotId;
  capturedSession?: ActiveSlotSessionContext | null;
  enforceActiveSession?: boolean;
}

export type GuardedSaveResult =
  | { ok: true; updatedLastSavedAt: number; backupUpdated: boolean }
  | { ok: false; reason: string; blockedByGuard: boolean };

export type RecoverBackupResult =
  | { ok: true; state: GameState; elapsedSec: number; message: string }
  | { ok: false; reason: string };

export interface SaveSlotInspectionEntry {
  slotId: SaveSlotId;
  slotIndex: SaveSlotIndex;
  meta: SaveSlotMeta;
  inspection: SaveLoadInspectionResult;
}

export interface SaveSlotSystemInitResult {
  ok: boolean;
  migratedFromLegacy: boolean;
  legacyMigrationStatus: LegacyMigrationOverallStatus;
  migrationError: string | null;
  slots: SaveSlotInspectionEntry[];
  lastActiveSlotId: SaveSlotId | null;
}

export function createUniqueSaveId(): string {
  try {
    if (typeof globalThis.crypto !== 'undefined') {
      if (typeof globalThis.crypto.randomUUID === 'function') {
        return `save_${globalThis.crypto.randomUUID().replace(/-/g, '')}`;
      }
      if (typeof globalThis.crypto.getRandomValues === 'function') {
        const buf = new Uint8Array(8);
        globalThis.crypto.getRandomValues(buf);
        const hex = Array.from(buf, (b) => b.toString(16).padStart(2, '0')).join('');
        return `${createUid('save')}_${hex}`;
      }
    }
  } catch {
    // fallback below
  }
  return `${createUid('save')}_${Math.floor(Math.random() * 1e9).toString(36)}`;
}

export function createInitialGameState(playerName = '无名少侠', now = Date.now()): GameState {
  const skills = {} as Record<SkillId, SkillProgress>;
  for (const sk of SKILL_LIST) {
    skills[sk.id] = { level: 1, xp: 0 };
  }

  const state: GameState = {
    saveId: createUniqueSaveId(),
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
    v12ResearchTransactions: [],
    v12AncestorVictoryEvents: [],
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
    offlineDemoUnlocked: false,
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
  state.leaderboard = {
    peakCombatPower: stats.combatPower,
  };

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
      volume12:
        mergedEnabledMods.perfect_zhetian && data.volume12
          ? cloneVolume12State(data.volume12 as GameState['volume12'], {
              plotFlags: Array.isArray(rawLore?.plotFlags) ? rawLore.plotFlags : [],
              defeatedBosses: Array.isArray(data.defeatedBosses)
                ? (data.defeatedBosses as string[])
                : [],
              completedNodes: Array.isArray(rawExploration?.completedNodes)
                ? (rawExploration.completedNodes as string[])
                : [],
              solvedPuzzleIds:
                rawExploration?.puzzles && typeof rawExploration.puzzles === 'object'
                  ? Object.entries(rawExploration.puzzles)
                      .filter(([, rec]) => Boolean((rec as { solved?: boolean } | null)?.solved))
                      .map(([pId]) => pId)
                  : [],
              claimedQuestIds:
                data.quests && typeof data.quests === 'object'
                  ? Object.entries(data.quests as Record<string, { status?: string }>)
                      .filter(([, q]) => q?.status === 'claimed' || q?.status === 'completed')
                      .map(([qId]) => qId)
                  : [],
              codexMonsterKills:
                data.codex &&
                typeof data.codex === 'object' &&
                (data.codex as { monsters?: Record<string, number> }).monsters
                  ? (data.codex as { monsters: Record<string, number> }).monsters
                  : undefined,
              codexItems: Array.isArray(rawCodex.items) ? rawCodex.items : fallback.codex.items,
              researchTransactions: Array.isArray(data.v12ResearchTransactions)
                ? (data.v12ResearchTransactions as GameState['v12ResearchTransactions'])
                : [],
              hasExplicitResearchTransactions: Array.isArray(data.v12ResearchTransactions),
              ancestorVictoryEvents: Array.isArray(data.v12AncestorVictoryEvents)
                ? (data.v12AncestorVictoryEvents as GameState['v12AncestorVictoryEvents'])
                : undefined,
              hasExplicitAncestorVictoryEvents: Array.isArray(data.v12AncestorVictoryEvents),
            })
          : undefined,
      v12ResearchTransactions: mergedEnabledMods.perfect_zhetian
        ? (Array.isArray(data.v12ResearchTransactions)
            ? data.v12ResearchTransactions
            : []) as GameState['v12ResearchTransactions']
        : [],
      v12AncestorVictoryEvents: mergedEnabledMods.perfect_zhetian
        ? Array.isArray(data.v12AncestorVictoryEvents)
          ? sanitizeV12AncestorVictoryEvents(data.v12AncestorVictoryEvents)
          : undefined
        : [],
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
      offlineDemoUnlocked: Boolean(data.offlineDemoUnlocked),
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
      syncVolume12Progress(merged);
    } else {
      syncUnlockedMaps(merged);
    }

    const rawLeaderboard = (data as { leaderboard?: Partial<GameState['leaderboard']> }).leaderboard;
    const savedDisplayName =
      typeof rawLeaderboard?.displayName === 'string' && rawLeaderboard.displayName.trim()
        ? rawLeaderboard.displayName.trim()
        : undefined;
    const savedPeak =
      typeof rawLeaderboard?.peakCombatPower === 'number' &&
      Number.isFinite(rawLeaderboard.peakCombatPower) &&
      rawLeaderboard.peakCombatPower > 0
        ? rawLeaderboard.peakCombatPower
        : 0;
    const savedLastSubmitted =
      typeof rawLeaderboard?.lastSubmittedAt === 'number' &&
      Number.isFinite(rawLeaderboard.lastSubmittedAt) &&
      rawLeaderboard.lastSubmittedAt > 0
        ? rawLeaderboard.lastSubmittedAt
        : undefined;
    merged.leaderboard = {
      ...(savedDisplayName ? { displayName: savedDisplayName } : {}),
      peakCombatPower: savedPeak,
      ...(savedLastSubmitted !== undefined ? { lastSubmittedAt: savedLastSubmitted } : {}),
    };
    syncLeaderboardPeakCombatPower(merged);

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

function parseResetTransactionRecordWithKeys(
  storage: Storage,
  keys: Readonly<SaveKeyNamespace>
): SaveResetTransactionRecord | null {
  try {
    const rawTx = storage.getItem(keys.resetTx);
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

export function getFullPreRecoveryRawPayload(slotId?: SaveSlotId): string | null {
  try {
    const storage = getStorageOrNull();
    if (!storage) return null;
    const keys = slotId ? getSlotStorageKeys(slotId) : LEGACY_SINGLE_SAVE_KEYS;
    return storage.getItem(keys.preRecovery);
  } catch {
    return null;
  }
}

function inspectSaveBackupWithKeys(keys: Readonly<SaveKeyNamespace>): SaveBackupInspection {
  const storage = getStorageOrNull();
  if (!storage) {
    return { exists: false, valid: false, status: 'MISSING', rawPayload: null };
  }
  try {
    const interruptedTx = parseResetTransactionRecordWithKeys(storage, keys);
    const candidateKeys = interruptedTx
      ? [keys.backup, keys.resetBackupArchive, keys.preRecovery]
      : [keys.backup];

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

export function inspectSaveBackup(): SaveBackupInspection {
  return inspectSaveBackupWithKeys(LEGACY_SINGLE_SAVE_KEYS);
}

export function inspectSaveSlotBackup(slotId: SaveSlotId): SaveBackupInspection {
  return inspectSaveBackupWithKeys(getSlotStorageKeys(slotId));
}

function createRawSaveBackupWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  rawOverride?: string
): { ok: true } | { ok: false; reason: string } {
  const storage = getStorageOrNull();
  if (!storage) return { ok: false, reason: 'localStorage_unavailable' };
  try {
    const raw = rawOverride ?? storage.getItem(keys.primary);
    const inspected = inspectRawSavePayload(raw);
    if (!inspected.ok || typeof raw !== 'string') {
      return { ok: false, reason: inspected.ok ? 'invalid_raw' : inspected.reason };
    }
    storage.setItem(keys.backup, raw);
    const readback = storage.getItem(keys.backup);
    if (readback !== raw) {
      return { ok: false, reason: 'backup_readback_verification_failed' };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, reason: err instanceof Error ? err.message : 'backup_write_failed' };
  }
}

export function createRawSaveBackup(
  rawOverride?: string
): { ok: true } | { ok: false; reason: string } {
  return createRawSaveBackupWithKeys(LEGACY_SINGLE_SAVE_KEYS, rawOverride);
}

export function createSlotRawSaveBackup(
  slotId: SaveSlotId,
  rawOverride?: string
): { ok: true } | { ok: false; reason: string } {
  return createRawSaveBackupWithKeys(getSlotStorageKeys(slotId), rawOverride);
}

function inspectAndLoadSaveWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  now = Date.now()
): SaveLoadInspectionResult {
  const backup = inspectSaveBackupWithKeys(keys);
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
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
    };
  }

  const interruptedResetTx = parseResetTransactionRecordWithKeys(storage, keys);

  let raw: string | null = null;
  try {
    raw = storage.getItem(keys.primary);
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
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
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
        ...(keys.slotId ? { slotId: keys.slotId } : {}),
      };
    }
    if (interruptedResetTx || backup.exists || storage.getItem(keys.preRecovery) !== null) {
      return {
        status: 'CORRUPTED',
        state: null,
        elapsedSec: 0,
        rawDataPresent: false,
        rawPayload: null,
        detectedVersion: null,
        errorReason: interruptedResetTx
          ? `检测到未完成的重置事务（阶段：${interruptedResetTx.phase}）且可用备份缺失/异常。`
          : '主存档缺失且本地备份数据异常，已锁定防止覆盖。',
        backup,
        interruptedResetTx,
        ...(keys.slotId ? { slotId: keys.slotId } : {}),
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
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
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
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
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
    ...(keys.slotId ? { slotId: keys.slotId } : {}),
  };
}

/**
 * Stage 18.6-B0 / B0-R2: Strictly read-only save inspection and loading.
 * - NEVER modifies lastSavedAt.
 * - NEVER writes or overwrites localStorage.
 * - Distinguishes MISSING / CORRUPTED / DECRYPT_FAILED / UNSUPPORTED_VERSION / MIGRATION_FAILED / RECOVERY_REQUIRED.
 * - Detects unfinished reset transactions without mutating storage.
 */
export function inspectAndLoadSaveFromStorage(now = Date.now()): SaveLoadInspectionResult {
  return inspectAndLoadSaveWithKeys(LEGACY_SINGLE_SAVE_KEYS, now);
}

export function inspectSaveSlot(slotId: SaveSlotId, now = Date.now()): SaveLoadInspectionResult {
  return inspectAndLoadSaveWithKeys(getSlotStorageKeys(slotId), now);
}

function recoverSaveFromBackupWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  now = Date.now()
): RecoverBackupResult {
  const storage = getStorageOrNull();
  if (!storage) {
    return { ok: false, reason: '本地存储不可用，无法执行备份恢复。' };
  }

  const backup = inspectSaveBackupWithKeys(keys);
  if (!backup.exists || !backup.valid || !backup.rawPayload || !backup.state) {
    return {
      ok: false,
      reason: backup.exists
        ? `备份校验失败（${backup.reason ?? backup.status}），已终止恢复，原始数据未受破坏。`
        : '未找到可用的本地备份。',
    };
  }

  const prevPrimary = storage.getItem(keys.primary);
  const rollbackPrimary = () => {
    try {
      if (prevPrimary !== null) {
        if (storage.getItem(keys.primary) !== prevPrimary) {
          storage.setItem(keys.primary, prevPrimary);
        }
      } else {
        storage.removeItem(keys.primary);
      }
    } catch {
      // ignore rollback error
    }
  };

  if (backup.sourceKey !== keys.preRecovery) {
    try {
      if (prevPrimary !== null && prevPrimary !== backup.rawPayload) {
        storage.setItem(keys.preRecovery, prevPrimary);
      }
    } catch {
      // Non-fatal: even if pre-recovery snapshot cannot be stored (e.g. tight quota), do not destroy backup
    }
  }

  try {
    storage.setItem(keys.primary, backup.rawPayload);
    const readback = storage.getItem(keys.primary);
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
      if (storage.getItem(keys.resetTx) !== null) {
        storage.removeItem(keys.resetTx);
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

export function recoverSaveFromBackup(now = Date.now()): RecoverBackupResult {
  return recoverSaveFromBackupWithKeys(LEGACY_SINGLE_SAVE_KEYS, now);
}

const lastSaveFailureReasonByNamespace = new Map<string, string | null>();
const activeResetTxByNamespace = new Map<string, string>();
let legacyMigrationInProgress = false;
let activeSlotSession: ActiveSlotSessionContext | null = null;

function setNamespaceFailureReason(namespaceId: string, reason: string | null): void {
  lastSaveFailureReason = reason;
  lastSaveFailureReasonByNamespace.set(namespaceId, reason);
}

export function getSlotLastSaveFailureReason(slotId: SaveSlotId): string | null {
  return lastSaveFailureReasonByNamespace.get(slotId) ?? null;
}

export function setActiveSlotSession(session: ActiveSlotSessionContext | null): void {
  activeSlotSession = session ? { ...session } : null;
}

export function getActiveSlotSession(): ActiveSlotSessionContext | null {
  return activeSlotSession ? { ...activeSlotSession } : null;
}

function trySaveGameWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  state: GameState,
  options?: { allowOverwriteAbnormal?: boolean; now?: number }
): { ok: true; updatedLastSavedAt: number; backupUpdated: boolean } | { ok: false; reason: string } {
  const storage = getStorageOrNull();
  if (!storage) {
    setNamespaceFailureReason(keys.namespaceId, 'localStorage_unavailable');
    return { ok: false, reason: 'localStorage_unavailable' };
  }

  const check = validatePetXpPersistence(state.pets?.owned, 'saveGameToStorage');
  if (!check.ok) {
    const reason = check.overflowPets[0]?.reason ?? 'pet_xp_exceeds_max_persistence_rejected';
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason };
  }
  const levelCheck = validatePetOwnedLevelsPersistence(state.pets?.owned, 'saveGameToStorage');
  if (!levelCheck.ok) {
    const reason = levelCheck.invalidPets[0]?.reason ?? 'pet_level_exceeds_max_safe_domain';
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason };
  }

  try {
    const now = options?.now ?? Date.now();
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
      const reason = `save_self_check_failed:${selfCheck.reason}`;
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason };
    }

    const prevRaw = storage.getItem(keys.primary);
    let backupUpdated = false;
    if (prevRaw !== null) {
      const prevInsp = inspectRawSavePayload(prevRaw);
      if (!prevInsp.ok && !options?.allowOverwriteAbnormal) {
        const reason = `existing_save_${prevInsp.status.toLowerCase()}_refused_overwrite`;
        setNamespaceFailureReason(keys.namespaceId, reason);
        return { ok: false, reason };
      }
      if (prevInsp.ok && prevRaw !== nextPayload) {
        // Safe write protocol: persist rolling backup of prior valid save BEFORE overwriting primary
        try {
          storage.setItem(keys.backup, prevRaw);
          if (storage.getItem(keys.backup) !== prevRaw) {
            setNamespaceFailureReason(keys.namespaceId, 'backup_readback_verification_failed');
            return { ok: false, reason: 'backup_readback_verification_failed' };
          }
          backupUpdated = true;
        } catch (bakErr) {
          const reason =
            bakErr instanceof Error
              ? `backup_write_failed_aborted_primary_overwrite:${bakErr.message}`
              : 'backup_write_failed_aborted_primary_overwrite';
          setNamespaceFailureReason(keys.namespaceId, reason);
          return { ok: false, reason };
        }
      }
    }

    storage.setItem(keys.primary, nextPayload);
    const readback = storage.getItem(keys.primary);
    if (readback !== nextPayload) {
      if (prevRaw !== null) {
        try {
          storage.setItem(keys.primary, prevRaw);
        } catch {
          // ignore rollback error
        }
      } else {
        try {
          storage.removeItem(keys.primary);
        } catch {
          // ignore rollback error
        }
      }
      setNamespaceFailureReason(keys.namespaceId, 'primary_save_readback_verification_failed');
      return { ok: false, reason: 'primary_save_readback_verification_failed' };
    }

    // Create initial backup copy AFTER primary key is established on first save
    if (prevRaw === null) {
      try {
        storage.setItem(keys.backup, nextPayload);
        backupUpdated = storage.getItem(keys.backup) === nextPayload;
      } catch {
        // Non-fatal on brand-new save if secondary backup hits tight quota; primary is already verified
      }
    }

    // Clear stale committed reset tx journal if present after verified formal save
    try {
      if (storage.getItem(keys.resetTx) !== null) {
        storage.removeItem(keys.resetTx);
      }
    } catch {
      // non-fatal
    }

    setNamespaceFailureReason(keys.namespaceId, null);
    return { ok: true, updatedLastSavedAt: now, backupUpdated };
  } catch (err) {
    const reason =
      err instanceof PetXpPersistenceOverflowError
        ? err.message
        : err instanceof Error
          ? err.message
          : 'storage_write_failed';
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason };
  }
}

export function trySaveGameToStorage(
  state: GameState,
  options?: { allowOverwriteAbnormal?: boolean; slotId?: SaveSlotId }
): { ok: true; updatedLastSavedAt: number; backupUpdated: boolean } | { ok: false; reason: string } {
  if (options?.slotId) {
    return trySaveGameToSlot(options.slotId, state, {
      allowOverwriteAbnormal: options.allowOverwriteAbnormal,
    });
  }
  return trySaveGameWithKeys(LEGACY_SINGLE_SAVE_KEYS, state, options);
}

export function isSaveResetTransactionInProgress(slotId?: SaveSlotId): boolean {
  if (slotId) {
    return activeResetTxByNamespace.has(slotId);
  }
  return activeResetTxByNamespace.size > 0;
}

function performProtectedResetTransactionWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  options: {
    newPlayerName: string;
    mode: ResetTransactionMode;
    now?: number;
    prevalidatedState?: GameState;
    requireIndexCommitOnSuccess?: boolean;
  }
): ProtectedResetResult {
  if (activeResetTxByNamespace.has(keys.namespaceId)) {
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
  activeResetTxByNamespace.set(keys.namespaceId, txId);

  try {
    const now = options.now ?? Date.now();
    const fresh = options.prevalidatedState
      ? structuredClone(options.prevalidatedState)
      : createInitialGameState(options.newPlayerName, now);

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
      if (isModEnabled(toSave, 'perfect_zhetian')) {
        snapshotModSaveBucket(toSave, 'perfect_zhetian');
      }
      toSave.version = CURRENT_SAVE_VERSION;
      toSave.lastSavedAt = now;
      toSave.autoSaveMeta = {
        lastAutoSavedAt: now,
        saveCount: Math.max(1, (toSave.autoSaveMeta?.saveCount ?? 0) + (options.prevalidatedState ? 1 : 0)),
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
    const prevPrimary = storage.getItem(keys.primary);
    const prevBackup = storage.getItem(keys.backup);
    const prevPrimaryValid = prevPrimary !== null ? inspectRawSavePayload(prevPrimary).ok : false;
    const prevBackupValid = prevBackup !== null ? inspectRawSavePayload(prevBackup).ok : false;

    // Step 1: Stage full pre-reset snapshots with strict readback verification
    if (prevPrimary !== null) {
      try {
        storage.setItem(keys.preRecovery, prevPrimary);
        if (storage.getItem(keys.preRecovery) !== prevPrimary) {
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
        storage.setItem(keys.resetBackupArchive, prevBackup);
        if (storage.getItem(keys.resetBackupArchive) !== prevBackup) {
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
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
      hadPrevPrimary: prevPrimary !== null,
      hadPrevBackup: prevBackup !== null,
      prevPrimaryWasValid: prevPrimaryValid,
    };
    const serializedTx = JSON.stringify(txRecord);
    try {
      storage.setItem(keys.resetTx, serializedTx);
      if (storage.getItem(keys.resetTx) !== serializedTx) {
        storage.removeItem(keys.resetTx);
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

    // Helper to roll back primary & backup safely if replacement fails
    const rollbackAll = (): boolean => {
      try {
        let ok = true;
        if (prevPrimary !== null) {
          storage.setItem(keys.primary, prevPrimary);
          ok = ok && storage.getItem(keys.primary) === prevPrimary;
        } else {
          storage.removeItem(keys.primary);
          ok = ok && storage.getItem(keys.primary) === null;
        }
        if (prevBackup !== null) {
          storage.setItem(keys.backup, prevBackup);
          ok = ok && storage.getItem(keys.backup) === prevBackup;
        } else if (options.mode === 'start_new') {
          storage.removeItem(keys.backup);
        }
        return ok;
      } catch {
        return false;
      }
    };

    // Step 3: Write new primary & enforce readback + full schema/identity verification
    try {
      storage.setItem(keys.primary, nextPayload);
      const readback = storage.getItem(keys.primary);
      if (readback !== nextPayload) {
        const rolledBack = rollbackAll();
        if (rolledBack) {
          try {
            storage.removeItem(keys.resetTx);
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
        const rolledBack = rollbackAll();
        if (rolledBack) {
          try {
            storage.removeItem(keys.resetTx);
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
          keys.resetTx,
          JSON.stringify({ ...txRecord, phase: 'PRIMARY_WRITTEN' } satisfies SaveResetTransactionRecord)
        );
      } catch {
        // non-fatal; primary is already verified
      }

      if (options.mode === 'start_new') {
        try {
          storage.setItem(keys.backup, nextPayload);
          if (storage.getItem(keys.backup) !== nextPayload) {
            const rolledBack = rollbackAll();
            if (rolledBack) {
              try {
                storage.removeItem(keys.resetTx);
              } catch {
                // ignore
              }
            }
            return {
              ok: false,
              reason: 'new_slot_backup_readback_mismatch',
              rolledBack,
              oldSavePreserved: rolledBack,
            };
          }
        } catch (bakErr) {
          const rolledBack = rollbackAll();
          if (rolledBack) {
            try {
              storage.removeItem(keys.resetTx);
            } catch {
              // ignore
            }
          }
          return {
            ok: false,
            reason:
              bakErr instanceof Error
                ? `new_slot_backup_write_failed:${bakErr.message}`
                : 'new_slot_backup_write_failed',
            rolledBack,
            oldSavePreserved: rolledBack,
          };
        }
      } else if (options.mode === 'abandon_corrupted') {
        try {
          storage.setItem(keys.backup, nextPayload);
        } catch {
          // non-fatal
        }
      } else {
        try {
          storage.setItem(keys.backup, nextPayload);
        } catch {
          // non-fatal: next formal save populates rolling backup
        }
        try {
          storage.removeItem(keys.resetBackupArchive);
          storage.removeItem(keys.preRecovery);
        } catch {
          // non-fatal cleanup
        }
      }

      // Step 5: If slot-scoped, commit slot index before clearing resetTx (mandatory for start_new)
      if (keys.slotId) {
        const indexRes = syncSingleSlotInIndex(storage, keys.slotId, {
          state: verified.state,
          storageHealth: 'VALID',
          lastActiveSlotId: keys.slotId,
          lastPlayedAt: now,
        });
        if (!indexRes.ok && options.requireIndexCommitOnSuccess) {
          const rolledBack = rollbackAll();
          if (rolledBack) {
            try {
              storage.removeItem(keys.resetTx);
            } catch {
              // ignore
            }
          }
          return {
            ok: false,
            reason: `slot_index_update_failed:${indexRes.reason}`,
            rolledBack,
            oldSavePreserved: rolledBack || prevPrimaryValid || prevBackupValid,
          };
        }
      }

      try {
        storage.removeItem(keys.resetTx);
      } catch {
        // non-fatal cleanup
      }

      setNamespaceFailureReason(keys.namespaceId, null);
      return {
        ok: true,
        state: verified.state,
        updatedLastSavedAt: verified.state.lastSavedAt,
        txId,
        preservedCorruptedSnapshot: options.mode === 'abandon_corrupted' && prevPrimary !== null,
        ...(keys.slotId ? { slotId: keys.slotId } : {}),
      };
    } catch (writeErr) {
      const rolledBack = rollbackAll();
      if (rolledBack) {
        try {
          storage.removeItem(keys.resetTx);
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
    activeResetTxByNamespace.delete(keys.namespaceId);
  }
}

export function performProtectedResetTransaction(options: {
  newPlayerName: string;
  mode: ResetTransactionMode;
  now?: number;
  slotId?: SaveSlotId;
}): ProtectedResetResult {
  if (options.slotId) {
    return performProtectedSlotResetTransaction(options.slotId, options);
  }
  return performProtectedResetTransactionWithKeys(LEGACY_SINGLE_SAVE_KEYS, options);
}

function guardedSaveGameWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  state: GameState,
  context: SaveWriteGuardContext
): GuardedSaveResult {
  if (legacyMigrationInProgress) {
    const reason = 'guard_blocked_legacy_migration_in_progress';
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
  }
  if (activeResetTxByNamespace.has(keys.namespaceId)) {
    const reason = 'guard_blocked_reset_transaction_in_progress';
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
  }
  if (context.isSandboxMode) {
    const reason = 'guard_blocked_sandbox_mode';
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
  }
  if (context.loadStatus === 'NOT_CHECKED' || context.loadStatus === 'LOADING') {
    const reason = `guard_blocked_load_not_ready:${context.loadStatus}`;
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
  }
  if (context.loadStatus !== 'VALID' && context.loadStatus !== 'NEW_INITIALIZED') {
    const reason = `guard_blocked_abnormal_save_status:${context.loadStatus}`;
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
  }
  if (context.gameStateInitialized === false) {
    const reason = 'guard_blocked_gamestate_uninitialized';
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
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
    const reason = 'guard_blocked_invalid_gamestate_shape';
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
  }

  // Slot session concurrency fence (prevents delayed/stale callbacks from writing across slots)
  if (keys.slotId) {
    if (context.slotId && context.slotId !== keys.slotId) {
      const reason = `guard_blocked_slot_id_mismatch:${context.slotId}!=${keys.slotId}`;
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason, blockedByGuard: true };
    }
    if (context.capturedSession) {
      if (context.capturedSession.slotId !== keys.slotId) {
        const reason = `guard_blocked_captured_slot_mismatch:${context.capturedSession.slotId}!=${keys.slotId}`;
        setNamespaceFailureReason(keys.namespaceId, reason);
        return { ok: false, reason, blockedByGuard: true };
      }
      if (!context.allowSaveIdChange && context.capturedSession.expectedSaveId !== state.saveId) {
        const reason = `guard_blocked_captured_save_id_mismatch:${state.saveId}!=${context.capturedSession.expectedSaveId}`;
        setNamespaceFailureReason(keys.namespaceId, reason);
        return { ok: false, reason, blockedByGuard: true };
      }
    }
    if (context.enforceActiveSession || (activeSlotSession !== null && context.capturedSession)) {
      if (!activeSlotSession) {
        const reason = 'guard_blocked_no_active_slot_session';
        setNamespaceFailureReason(keys.namespaceId, reason);
        return { ok: false, reason, blockedByGuard: true };
      }
      if (activeSlotSession.slotId !== keys.slotId) {
        const reason = `guard_blocked_active_slot_mismatch:${activeSlotSession.slotId}!=${keys.slotId}`;
        setNamespaceFailureReason(keys.namespaceId, reason);
        return { ok: false, reason, blockedByGuard: true };
      }
      if (
        context.capturedSession &&
        context.capturedSession.sessionEpoch !== activeSlotSession.sessionEpoch
      ) {
        const reason = `guard_blocked_stale_session_epoch:${context.capturedSession.sessionEpoch}!=${activeSlotSession.sessionEpoch}`;
        setNamespaceFailureReason(keys.namespaceId, reason);
        return { ok: false, reason, blockedByGuard: true };
      }
      if (!context.allowSaveIdChange && activeSlotSession.expectedSaveId !== state.saveId) {
        const reason = `guard_blocked_active_session_save_id_mismatch:${state.saveId}!=${activeSlotSession.expectedSaveId}`;
        setNamespaceFailureReason(keys.namespaceId, reason);
        return { ok: false, reason, blockedByGuard: true };
      }
    }
  }

  // R2-03 (R1-ISSUE-04): Fail-closed expectedSaveId validation
  if (!context.allowSaveIdChange) {
    if (typeof context.expectedSaveId !== 'string' || !context.expectedSaveId.trim()) {
      const reason = 'guard_blocked_missing_expected_save_id';
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason, blockedByGuard: true };
    }
    if (state.saveId !== context.expectedSaveId) {
      const reason = `guard_blocked_save_id_mismatch:${state.saveId}!=${context.expectedSaveId}`;
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason, blockedByGuard: true };
    }
  }

  const res = trySaveGameWithKeys(keys, state, { allowOverwriteAbnormal: context.allowSaveIdChange });
  if (!res.ok) {
    return { ok: false, reason: res.reason, blockedByGuard: false };
  }
  return {
    ok: true,
    updatedLastSavedAt: res.updatedLastSavedAt,
    backupUpdated: res.backupUpdated,
  };
}

export function guardedSaveGameToStorage(
  state: GameState,
  context: SaveWriteGuardContext
): GuardedSaveResult {
  if (context.slotId) {
    return guardedSaveGameToSlot(context.slotId, state, context);
  }
  return guardedSaveGameWithKeys(LEGACY_SINGLE_SAVE_KEYS, state, context);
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

// =========================================================================
// Stage 18.8: Six-Slot Save Architecture & Legacy Migration Engine
// =========================================================================

function createEmptySlotMeta(
  slotId: SaveSlotId,
  migrationStatus: SlotMigrationStatus = 'not_needed'
): SaveSlotMeta {
  return {
    slotId,
    slotIndex: getSaveSlotIndex(slotId),
    occupied: false,
    saveId: null,
    createdAt: null,
    lastSavedAt: null,
    lastPlayedAt: null,
    saveVersion: null,
    displayName: null,
    realmIndex: null,
    playerLevel: null,
    storageHealth: 'MISSING',
    migrationStatus,
  };
}

function readSaveSlotsIndex(storage: Storage): SaveSlotsIndexRecord | null {
  try {
    const raw = storage.getItem(SAVE_SLOTS_INDEX_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SaveSlotsIndexRecord> | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.indexVersion !== 1 ||
      !parsed.slots ||
      typeof parsed.slots !== 'object' ||
      !parsed.legacyMigration ||
      typeof parsed.legacyMigration !== 'object'
    ) {
      return null;
    }
    return parsed as SaveSlotsIndexRecord;
  } catch {
    return null;
  }
}

function writeSaveSlotsIndex(
  storage: Storage,
  record: SaveSlotsIndexRecord
): { ok: true } | { ok: false; reason: string } {
  try {
    const serialized = JSON.stringify(record);
    storage.setItem(SAVE_SLOTS_INDEX_KEY, serialized);
    if (storage.getItem(SAVE_SLOTS_INDEX_KEY) !== serialized) {
      return { ok: false, reason: 'slot_index_readback_mismatch' };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'slot_index_write_failed',
    };
  }
}

function buildSlotMetaFromInspection(
  slotId: SaveSlotId,
  inspection: SaveLoadInspectionResult,
  existingMeta?: SaveSlotMeta | null
): SaveSlotMeta {
  const slotIndex = getSaveSlotIndex(slotId);
  const migrationStatus: SlotMigrationStatus =
    existingMeta?.migrationStatus ?? (slotId === 'slot_1' ? 'none' : 'not_needed');

  if (inspection.status === 'VALID' && inspection.state) {
    const st = inspection.state;
    return {
      slotId,
      slotIndex,
      occupied: true,
      saveId: st.saveId,
      createdAt: st.createdAt ?? null,
      lastSavedAt: st.lastSavedAt ?? null,
      lastPlayedAt: existingMeta?.lastPlayedAt ?? st.lastSavedAt ?? null,
      saveVersion: st.version ?? CURRENT_SAVE_VERSION,
      displayName: st.playerName,
      realmIndex: st.realmIndex,
      playerLevel: st.level,
      storageHealth: 'VALID',
      migrationStatus,
    };
  }

  if (inspection.status === 'MISSING') {
    return createEmptySlotMeta(slotId, migrationStatus);
  }

  // Abnormal or RECOVERY_REQUIRED: NEVER treat as empty!
  const backupSt = inspection.backup.state;
  return {
    slotId,
    slotIndex,
    occupied: true,
    saveId: backupSt?.saveId ?? existingMeta?.saveId ?? null,
    createdAt: backupSt?.createdAt ?? existingMeta?.createdAt ?? null,
    lastSavedAt: backupSt?.lastSavedAt ?? existingMeta?.lastSavedAt ?? null,
    lastPlayedAt: existingMeta?.lastPlayedAt ?? null,
    saveVersion: inspection.detectedVersion ?? backupSt?.version ?? existingMeta?.saveVersion ?? null,
    displayName: backupSt?.playerName ?? existingMeta?.displayName ?? null,
    realmIndex: backupSt?.realmIndex ?? existingMeta?.realmIndex ?? null,
    playerLevel: backupSt?.level ?? existingMeta?.playerLevel ?? null,
    storageHealth: inspection.status,
    migrationStatus,
  };
}

function buildReconciledIndexFromStorage(
  storage: Storage,
  existingIndex: SaveSlotsIndexRecord | null,
  overrides?: {
    legacyMigration?: SaveSlotsIndexRecord['legacyMigration'];
    lastActiveSlotId?: SaveSlotId | null;
    slotMetaPatches?: Partial<Record<SaveSlotId, Partial<SaveSlotMeta>>>;
  }
): SaveSlotsIndexRecord {
  const now = Date.now();
  const slots = {} as Record<SaveSlotId, SaveSlotMeta>;
  for (const slotId of SAVE_SLOT_IDS) {
    const insp = inspectAndLoadSaveWithKeys(getSlotStorageKeys(slotId), now);
    const existingMeta = existingIndex?.slots?.[slotId] ?? null;
    const baseMeta = buildSlotMetaFromInspection(slotId, insp, existingMeta);
    const patch = overrides?.slotMetaPatches?.[slotId];
    slots[slotId] = patch ? { ...baseMeta, ...patch } : baseMeta;
  }

  return {
    indexVersion: 1,
    updatedAt: now,
    lastActiveSlotId:
      overrides?.lastActiveSlotId !== undefined
        ? overrides.lastActiveSlotId
        : (existingIndex?.lastActiveSlotId ?? null),
    legacyMigration: overrides?.legacyMigration ??
      existingIndex?.legacyMigration ?? {
        status: 'pending',
      },
    slots,
  };
}

function syncSingleSlotInIndex(
  storage: Storage,
  slotId: SaveSlotId,
  patch: {
    state?: GameState;
    storageHealth?: SaveLoadStatus;
    lastActiveSlotId?: SaveSlotId | null;
    lastPlayedAt?: number;
  }
): { ok: true } | { ok: false; reason: string } {
  const existing = readSaveSlotsIndex(storage);
  const insp = inspectAndLoadSaveWithKeys(getSlotStorageKeys(slotId));
  const updatedMeta = buildSlotMetaFromInspection(
    slotId,
    insp,
    existing?.slots?.[slotId] ?? null
  );
  if (patch.state) {
    updatedMeta.occupied = true;
    updatedMeta.saveId = patch.state.saveId;
    updatedMeta.createdAt = patch.state.createdAt;
    updatedMeta.lastSavedAt = patch.state.lastSavedAt;
    updatedMeta.saveVersion = patch.state.version;
    updatedMeta.displayName = patch.state.playerName;
    updatedMeta.realmIndex = patch.state.realmIndex;
    updatedMeta.playerLevel = patch.state.level;
    updatedMeta.storageHealth = patch.storageHealth ?? 'VALID';
  }
  if (patch.lastPlayedAt !== undefined) {
    updatedMeta.lastPlayedAt = patch.lastPlayedAt;
  }

  const nextIndex = buildReconciledIndexFromStorage(storage, existing, {
    lastActiveSlotId:
      patch.lastActiveSlotId !== undefined
        ? patch.lastActiveSlotId
        : (existing?.lastActiveSlotId ?? null),
    slotMetaPatches: {
      [slotId]: updatedMeta,
    },
  });

  return writeSaveSlotsIndex(storage, nextIndex);
}

function hasAnySlotStorageArtifacts(storage: Storage, slotId: SaveSlotId): boolean {
  const keys = getSlotStorageKeys(slotId);
  return (
    storage.getItem(keys.primary) !== null ||
    storage.getItem(keys.backup) !== null ||
    storage.getItem(keys.preRecovery) !== null ||
    storage.getItem(keys.resetBackupArchive) !== null ||
    storage.getItem(keys.resetTx) !== null
  );
}

function parseLegacyMigrationTx(storage: Storage): LegacyMigrationTransactionRecord | null {
  try {
    const raw = storage.getItem(LEGACY_MIGRATION_TX_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LegacyMigrationTransactionRecord> | null;
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.txId === 'string' &&
      parsed.targetSlotId === 'slot_1' &&
      (parsed.phase === 'STARTED' ||
        parsed.phase === 'SLOT1_PRIMARY_WRITTEN' ||
        parsed.phase === 'SLOT1_BACKUP_WRITTEN')
    ) {
      return parsed as LegacyMigrationTransactionRecord;
    }
    return null;
  } catch {
    return null;
  }
}

function rollbackSlot1MigrationArtifacts(storage: Storage): void {
  const s1Keys = getSlotStorageKeys('slot_1');
  for (const k of [
    s1Keys.primary,
    s1Keys.backup,
    s1Keys.preRecovery,
    s1Keys.resetBackupArchive,
    s1Keys.resetTx,
    LEGACY_MIGRATION_TX_KEY,
  ]) {
    try {
      storage.removeItem(k);
    } catch {
      // ignore cleanup error
    }
  }
}

export function migrateLegacySingleSaveToSlot1(now = Date.now()): {
  ok: boolean;
  migrated: boolean;
  status: LegacyMigrationOverallStatus;
  errorReason: string | null;
} {
  if (legacyMigrationInProgress) {
    return {
      ok: false,
      migrated: false,
      status: 'in_progress',
      errorReason: 'legacy_migration_already_in_progress',
    };
  }
  const storage = getStorageOrNull();
  if (!storage) {
    return {
      ok: false,
      migrated: false,
      status: 'failed',
      errorReason: 'localStorage_unavailable',
    };
  }

  legacyMigrationInProgress = true;
  try {
    const existingIndex = readSaveSlotsIndex(storage);
    const pendingTx = parseLegacyMigrationTx(storage);

    // 1) Strict idempotency FIRST: once index committed completed_*, stale LEGACY_MIGRATION_TX_KEY (e.g. if removeItem failed) must NEVER roll back or re-migrate slot_1
    const doneStatuses: ReadonlySet<LegacyMigrationOverallStatus> = new Set([
      'completed_migrated',
      'completed_empty',
      'completed_abnormal',
    ]);
    if (existingIndex && doneStatuses.has(existingIndex.legacyMigration.status)) {
      if (pendingTx) {
        try {
          storage.removeItem(LEGACY_MIGRATION_TX_KEY);
        } catch {
          // non-fatal cleanup; completed status in index remains authoritative
        }
      }
      return {
        ok: true,
        migrated: false,
        status: existingIndex.legacyMigration.status,
        errorReason: null,
      };
    }

    // 2) Recover interrupted legacy migration transaction before starting new migration
    if (pendingTx) {
      const s1Keys = getSlotStorageKeys('slot_1');
      if (!pendingTx.hadPreExistingSlot1) {
        const s1Insp = inspectAndLoadSaveWithKeys(s1Keys, now);
        const s1BakInsp = inspectSaveBackupWithKeys(s1Keys);
        if (
          pendingTx.sourceKind === 'valid_primary' &&
          s1Insp.status === 'VALID' &&
          s1Insp.state &&
          s1Insp.state.saveId === pendingTx.targetSaveId &&
          s1BakInsp.valid
        ) {
          // Migration payload & backup already verified; finish committing index & clear tx
          const reconciled = buildReconciledIndexFromStorage(storage, existingIndex, {
            lastActiveSlotId: 'slot_1',
            legacyMigration: {
              status: 'completed_migrated',
              startedAt: pendingTx.startedAt,
              completedAt: now,
              sourceKey: SAVE_STORAGE_KEY,
              migratedSlotId: 'slot_1',
              migratedSaveId: s1Insp.state.saveId,
              lastError: null,
            },
            slotMetaPatches: {
              slot_1: { migrationStatus: 'migrated' },
            },
          });
          const idxRes = writeSaveSlotsIndex(storage, reconciled);
          if (!idxRes.ok) {
            return {
              ok: false,
              migrated: false,
              status: 'failed',
              errorReason: idxRes.reason,
            };
          }
          try {
            storage.removeItem(LEGACY_MIGRATION_TX_KEY);
          } catch {
            // non-fatal
          }
          return {
            ok: true,
            migrated: true,
            status: 'completed_migrated',
            errorReason: null,
          };
        }
        // Identity guard: never wipe slot_1 if it already holds a valid save with a distinct saveId
        if (
          s1Insp.status === 'VALID' &&
          s1Insp.state &&
          pendingTx.targetSaveId &&
          s1Insp.state.saveId !== pendingTx.targetSaveId
        ) {
          try {
            storage.removeItem(LEGACY_MIGRATION_TX_KEY);
          } catch {
            // non-fatal cleanup; step 3 will reconcile index without overwriting slot_1
          }
        } else {
          // Incomplete or unverified partial migration -> roll back partial slot_1 artifacts cleanly (legacy keys untouched!)
          rollbackSlot1MigrationArtifacts(storage);
        }
      } else {
        try {
          storage.removeItem(LEGACY_MIGRATION_TX_KEY);
        } catch {
          // ignore
        }
      }
    }

    // 3) Safety guard: if index was lost/corrupted AFTER slot_1 already has real progress, reconstruct index without overwriting slot_1
    if (hasAnySlotStorageArtifacts(storage, 'slot_1')) {
      const s1Insp = inspectSaveSlot('slot_1', now);
      const inferredStatus: LegacyMigrationOverallStatus =
        s1Insp.status === 'VALID' ? 'completed_migrated' : 'completed_abnormal';
      const reconciled = buildReconciledIndexFromStorage(storage, existingIndex, {
        lastActiveSlotId: existingIndex?.lastActiveSlotId ?? 'slot_1',
        legacyMigration: {
          status: inferredStatus,
          completedAt: now,
          sourceKey: SAVE_STORAGE_KEY,
          migratedSlotId: 'slot_1',
          migratedSaveId: s1Insp.state?.saveId ?? s1Insp.backup.state?.saveId ?? null,
          lastError: null,
        },
        slotMetaPatches: {
          slot_1: {
            migrationStatus: s1Insp.status === 'VALID' ? 'migrated' : 'migrated_abnormal',
          },
        },
      });
      const idxRes = writeSaveSlotsIndex(storage, reconciled);
      return {
        ok: idxRes.ok,
        migrated: false,
        status: idxRes.ok ? inferredStatus : 'failed',
        errorReason: idxRes.ok ? null : idxRes.reason,
      };
    }

    // 4) Inspect legacy single-save keys strictly read-only
    const legacyPrimary = storage.getItem(SAVE_STORAGE_KEY);
    const legacyBackup = storage.getItem(SAVE_BACKUP_STORAGE_KEY);
    const legacyPreRecovery = storage.getItem(SAVE_PRE_RECOVERY_BACKUP_KEY);
    const legacyResetArchive = storage.getItem(SAVE_RESET_BACKUP_ARCHIVE_KEY);
    const legacyResetTx = storage.getItem(SAVE_RESET_TX_KEY);

    const hasAnyLegacy =
      legacyPrimary !== null ||
      legacyBackup !== null ||
      legacyPreRecovery !== null ||
      legacyResetArchive !== null ||
      legacyResetTx !== null;

    if (!hasAnyLegacy) {
      const emptyIndex = buildReconciledIndexFromStorage(storage, existingIndex, {
        lastActiveSlotId: null,
        legacyMigration: {
          status: 'completed_empty',
          completedAt: now,
          lastError: null,
        },
      });
      const idxRes = writeSaveSlotsIndex(storage, emptyIndex);
      if (!idxRes.ok) {
        return {
          ok: false,
          migrated: false,
          status: 'failed',
          errorReason: idxRes.reason,
        };
      }
      return {
        ok: true,
        migrated: false,
        status: 'completed_empty',
        errorReason: null,
      };
    }

    const legacyInspection = inspectAndLoadSaveWithKeys(LEGACY_SINGLE_SAVE_KEYS, now);
    const s1Keys = getSlotStorageKeys('slot_1');

    // Case A: Valid legacy save (WDCS1, plaintext JSON, or v1) -> migrate cleanly to slot_1
    if (legacyInspection.status === 'VALID' && legacyInspection.state) {
      const migratedState = structuredClone(legacyInspection.state);
      const petXpCheck = validatePetXpPersistence(migratedState.pets?.owned, 'migrateLegacySingleSave');
      if (!petXpCheck.ok) {
        return {
          ok: false,
          migrated: false,
          status: 'failed',
          errorReason: petXpCheck.overflowPets[0]?.reason ?? 'migration_pet_xp_overflow',
        };
      }
      const petLvCheck = validatePetOwnedLevelsPersistence(
        migratedState.pets?.owned,
        'migrateLegacySingleSave'
      );
      if (!petLvCheck.ok) {
        return {
          ok: false,
          migrated: false,
          status: 'failed',
          errorReason: petLvCheck.invalidPets[0]?.reason ?? 'migration_pet_level_overflow',
        };
      }

      if (isModEnabled(migratedState, 'perfect_zhetian')) {
        snapshotModSaveBucket(migratedState, 'perfect_zhetian');
      }
      migratedState.version = CURRENT_SAVE_VERSION;

      let slot1PrimaryPayload: string;
      try {
        // Preserve exact saveId, lastSavedAt, createdAt, offlineMeta & all gameplay data
        const plainJson = serializeGameStateToJson(migratedState);
        slot1PrimaryPayload = encryptSavePayload(plainJson);
      } catch (serErr) {
        return {
          ok: false,
          migrated: false,
          status: 'failed',
          errorReason:
            serErr instanceof Error ? `migration_serialize_failed:${serErr.message}` : 'migration_serialize_failed',
        };
      }

      const selfCheck = inspectRawSavePayload(slot1PrimaryPayload);
      if (
        !selfCheck.ok ||
        selfCheck.state.saveId !== migratedState.saveId ||
        selfCheck.state.playerName !== migratedState.playerName ||
        selfCheck.state.lastSavedAt !== migratedState.lastSavedAt
      ) {
        return {
          ok: false,
          migrated: false,
          status: 'failed',
          errorReason: selfCheck.ok ? 'migration_self_check_identity_mismatch' : selfCheck.reason,
        };
      }

      const txId = createUid('mig_tx');
      const txBase: LegacyMigrationTransactionRecord = {
        txId,
        phase: 'STARTED',
        startedAt: now,
        targetSlotId: 'slot_1',
        targetSaveId: migratedState.saveId,
        sourceKind: 'valid_primary',
        hadPreExistingSlot1: false,
      };

      try {
        const txStr = JSON.stringify(txBase);
        storage.setItem(LEGACY_MIGRATION_TX_KEY, txStr);
        if (storage.getItem(LEGACY_MIGRATION_TX_KEY) !== txStr) {
          rollbackSlot1MigrationArtifacts(storage);
          return {
            ok: false,
            migrated: false,
            status: 'failed',
            errorReason: 'migration_tx_readback_mismatch',
          };
        }

        storage.setItem(s1Keys.primary, slot1PrimaryPayload);
        const primaryReadback = storage.getItem(s1Keys.primary);
        if (primaryReadback !== slot1PrimaryPayload) {
          rollbackSlot1MigrationArtifacts(storage);
          return {
            ok: false,
            migrated: false,
            status: 'failed',
            errorReason: 'migration_slot1_primary_readback_mismatch',
          };
        }
        const primaryReinsp = inspectRawSavePayload(primaryReadback);
        if (!primaryReinsp.ok || primaryReinsp.state.saveId !== migratedState.saveId) {
          rollbackSlot1MigrationArtifacts(storage);
          return {
            ok: false,
            migrated: false,
            status: 'failed',
            errorReason: 'migration_slot1_primary_verify_failed',
          };
        }

        storage.setItem(
          LEGACY_MIGRATION_TX_KEY,
          JSON.stringify({ ...txBase, phase: 'SLOT1_PRIMARY_WRITTEN' } satisfies LegacyMigrationTransactionRecord)
        );

        storage.setItem(s1Keys.backup, slot1PrimaryPayload);
        const backupReadback = storage.getItem(s1Keys.backup);
        if (backupReadback !== slot1PrimaryPayload) {
          rollbackSlot1MigrationArtifacts(storage);
          return {
            ok: false,
            migrated: false,
            status: 'failed',
            errorReason: 'migration_slot1_backup_readback_mismatch',
          };
        }

        storage.setItem(
          LEGACY_MIGRATION_TX_KEY,
          JSON.stringify({ ...txBase, phase: 'SLOT1_BACKUP_WRITTEN' } satisfies LegacyMigrationTransactionRecord)
        );

        const nextIndex = buildReconciledIndexFromStorage(storage, existingIndex, {
          lastActiveSlotId: 'slot_1',
          legacyMigration: {
            status: 'completed_migrated',
            startedAt: now,
            completedAt: now,
            sourceKey: SAVE_STORAGE_KEY,
            migratedSlotId: 'slot_1',
            migratedSaveId: migratedState.saveId,
            lastError: null,
          },
          slotMetaPatches: {
            slot_1: { migrationStatus: 'migrated' },
          },
        });
        const idxRes = writeSaveSlotsIndex(storage, nextIndex);
        if (!idxRes.ok) {
          rollbackSlot1MigrationArtifacts(storage);
          return {
            ok: false,
            migrated: false,
            status: 'failed',
            errorReason: idxRes.reason,
          };
        }

        try {
          storage.removeItem(LEGACY_MIGRATION_TX_KEY);
        } catch {
          // non-fatal cleanup
        }

        return {
          ok: true,
          migrated: true,
          status: 'completed_migrated',
          errorReason: null,
        };
      } catch (err) {
        rollbackSlot1MigrationArtifacts(storage);
        return {
          ok: false,
          migrated: false,
          status: 'failed',
          errorReason: err instanceof Error ? err.message : 'migration_write_failed',
        };
      }
    }

    // Case B: Abnormal / RECOVERY_REQUIRED legacy save -> copy raw artifacts verbatim to slot_1 and lock slot_1
    const txId = createUid('mig_tx');
    const txAbn: LegacyMigrationTransactionRecord = {
      txId,
      phase: 'STARTED',
      startedAt: now,
      targetSlotId: 'slot_1',
      targetSaveId: legacyInspection.backup.state?.saveId ?? null,
      sourceKind: 'abnormal_or_recovery',
      hadPreExistingSlot1: false,
    };

    try {
      const txStr = JSON.stringify(txAbn);
      storage.setItem(LEGACY_MIGRATION_TX_KEY, txStr);
      if (storage.getItem(LEGACY_MIGRATION_TX_KEY) !== txStr) {
        rollbackSlot1MigrationArtifacts(storage);
        return {
          ok: false,
          migrated: false,
          status: 'failed',
          errorReason: 'migration_abnormal_tx_readback_mismatch',
        };
      }

      const copyPairs: Array<[string, string | null]> = [
        [s1Keys.primary, legacyPrimary],
        [s1Keys.backup, legacyBackup],
        [s1Keys.preRecovery, legacyPreRecovery],
        [s1Keys.resetBackupArchive, legacyResetArchive],
        [s1Keys.resetTx, legacyResetTx],
      ];

      for (const [targetKey, rawVal] of copyPairs) {
        if (rawVal === null) continue;
        storage.setItem(targetKey, rawVal);
        if (storage.getItem(targetKey) !== rawVal) {
          rollbackSlot1MigrationArtifacts(storage);
          return {
            ok: false,
            migrated: false,
            status: 'failed',
            errorReason: `migration_abnormal_readback_mismatch:${targetKey}`,
          };
        }
      }

      const abnIndex = buildReconciledIndexFromStorage(storage, existingIndex, {
        lastActiveSlotId: 'slot_1',
        legacyMigration: {
          status: 'completed_abnormal',
          startedAt: now,
          completedAt: now,
          sourceKey: SAVE_STORAGE_KEY,
          migratedSlotId: 'slot_1',
          migratedSaveId: legacyInspection.backup.state?.saveId ?? null,
          lastError: legacyInspection.errorReason,
        },
        slotMetaPatches: {
          slot_1: { migrationStatus: 'migrated_abnormal' },
        },
      });
      const idxRes = writeSaveSlotsIndex(storage, abnIndex);
      if (!idxRes.ok) {
        rollbackSlot1MigrationArtifacts(storage);
        return {
          ok: false,
          migrated: false,
          status: 'failed',
          errorReason: idxRes.reason,
        };
      }

      try {
        storage.removeItem(LEGACY_MIGRATION_TX_KEY);
      } catch {
        // non-fatal
      }

      return {
        ok: true,
        migrated: true,
        status: 'completed_abnormal',
        errorReason: legacyInspection.errorReason,
      };
    } catch (err) {
      rollbackSlot1MigrationArtifacts(storage);
      return {
        ok: false,
        migrated: false,
        status: 'failed',
        errorReason: err instanceof Error ? err.message : 'migration_abnormal_write_failed',
      };
    }
  } finally {
    legacyMigrationInProgress = false;
  }
}

export function listSaveSlots(now = Date.now()): SaveSlotInspectionEntry[] {
  const storage = getStorageOrNull();
  const index = storage ? readSaveSlotsIndex(storage) : null;
  return SAVE_SLOT_IDS.map((slotId) => {
    const inspection = inspectSaveSlot(slotId, now);
    const meta = buildSlotMetaFromInspection(slotId, inspection, index?.slots?.[slotId] ?? null);
    return {
      slotId,
      slotIndex: getSaveSlotIndex(slotId),
      meta,
      inspection,
    };
  });
}

export function initializeSaveSlotSystem(now = Date.now()): SaveSlotSystemInitResult {
  const mig = migrateLegacySingleSaveToSlot1(now);
  const storage = getStorageOrNull();
  const index = storage ? readSaveSlotsIndex(storage) : null;
  const slots = listSaveSlots(now);
  return {
    ok: mig.ok,
    migratedFromLegacy: mig.migrated,
    legacyMigrationStatus: mig.status,
    migrationError: mig.errorReason,
    slots,
    lastActiveSlotId: index?.lastActiveSlotId ?? null,
  };
}

export function loadSaveSlot(
  slotId: SaveSlotId,
  now = Date.now()
):
  | { ok: true; state: GameState; elapsedSec: number; inspection: SaveLoadInspectionResult }
  | { ok: false; reason: string; inspection: SaveLoadInspectionResult } {
  if (!isValidSaveSlotId(slotId)) {
    const fallbackInsp = inspectAndLoadSaveWithKeys(getSlotStorageKeys('slot_1'), now);
    return { ok: false, reason: 'invalid_slot_id', inspection: fallbackInsp };
  }
  const inspection = inspectSaveSlot(slotId, now);
  if (inspection.status !== 'VALID' || !inspection.state) {
    return {
      ok: false,
      reason:
        inspection.status === 'MISSING'
          ? '该存档槽位为空槽位，请先新建存档。'
          : (inspection.errorReason ?? `存档状态异常：${inspection.status}`),
      inspection,
    };
  }
  const storage = getStorageOrNull();
  if (storage) {
    try {
      syncSingleSlotInIndex(storage, slotId, {
        state: inspection.state,
        storageHealth: 'VALID',
        lastActiveSlotId: slotId,
        lastPlayedAt: now,
      });
    } catch {
      // non-fatal index refresh on load
    }
  }
  return {
    ok: true,
    state: inspection.state,
    elapsedSec: inspection.elapsedSec,
    inspection,
  };
}

export function createNewSaveInSlot(
  slotId: SaveSlotId,
  options: { playerName: string; now?: number }
): ProtectedResetResult {
  if (!isValidSaveSlotId(slotId)) {
    return {
      ok: false,
      reason: 'invalid_slot_id',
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
  const current = inspectSaveSlot(slotId, options.now ?? Date.now());
  if (
    current.status !== 'MISSING' ||
    current.rawDataPresent ||
    current.backup.exists ||
    current.interruptedResetTx ||
    hasAnySlotStorageArtifacts(storage, slotId)
  ) {
    return {
      ok: false,
      reason:
        current.status === 'VALID'
          ? 'target_slot_already_occupied'
          : `target_slot_not_empty_abnormal:${current.status}`,
      rolledBack: false,
      oldSavePreserved: true,
    };
  }

  return performProtectedResetTransactionWithKeys(getSlotStorageKeys(slotId), {
    newPlayerName: options.playerName,
    mode: 'start_new',
    now: options.now,
    requireIndexCommitOnSuccess: true,
  });
}

export function trySaveGameToSlot(
  slotId: SaveSlotId,
  state: GameState,
  options?: { allowOverwriteAbnormal?: boolean; now?: number }
): { ok: true; updatedLastSavedAt: number; backupUpdated: boolean } | { ok: false; reason: string } {
  if (!isValidSaveSlotId(slotId)) {
    return { ok: false, reason: 'invalid_slot_id' };
  }
  const keys = getSlotStorageKeys(slotId);
  const res = trySaveGameWithKeys(keys, state, options);
  if (res.ok) {
    const storage = getStorageOrNull();
    if (storage) {
      try {
        syncSingleSlotInIndex(storage, slotId, {
          state: { ...state, lastSavedAt: res.updatedLastSavedAt },
          storageHealth: 'VALID',
          lastActiveSlotId: slotId,
        });
      } catch {
        // non-fatal index refresh after primary + backup already verified
      }
    }
  }
  return res;
}

export function guardedSaveGameToSlot(
  slotId: SaveSlotId,
  state: GameState,
  context: SaveWriteGuardContext
): GuardedSaveResult {
  if (!isValidSaveSlotId(slotId)) {
    return { ok: false, reason: 'guard_blocked_invalid_slot_id', blockedByGuard: true };
  }
  const keys = getSlotStorageKeys(slotId);
  const res = guardedSaveGameWithKeys(keys, state, { ...context, slotId });
  if (res.ok) {
    const storage = getStorageOrNull();
    if (storage) {
      try {
        syncSingleSlotInIndex(storage, slotId, {
          state: { ...state, lastSavedAt: res.updatedLastSavedAt },
          storageHealth: 'VALID',
          lastActiveSlotId: slotId,
        });
      } catch {
        // non-fatal
      }
    }
  }
  return res;
}

export function recoverSaveSlotFromBackup(
  slotId: SaveSlotId,
  now = Date.now()
): RecoverBackupResult {
  if (!isValidSaveSlotId(slotId)) {
    return { ok: false, reason: '无效的存档槽位标识。' };
  }
  const res = recoverSaveFromBackupWithKeys(getSlotStorageKeys(slotId), now);
  if (res.ok) {
    const storage = getStorageOrNull();
    if (storage) {
      try {
        syncSingleSlotInIndex(storage, slotId, {
          state: res.state,
          storageHealth: 'VALID',
          lastActiveSlotId: slotId,
        });
      } catch {
        // non-fatal
      }
    }
  }
  return res;
}

export function performProtectedSlotResetTransaction(
  slotId: SaveSlotId,
  options: {
    newPlayerName: string;
    mode: ResetTransactionMode;
    now?: number;
  }
): ProtectedResetResult {
  if (!isValidSaveSlotId(slotId)) {
    return {
      ok: false,
      reason: 'invalid_slot_id',
      rolledBack: false,
      oldSavePreserved: true,
    };
  }
  if (options.mode === 'start_new') {
    return createNewSaveInSlot(slotId, {
      playerName: options.newPlayerName,
      now: options.now,
    });
  }
  return performProtectedResetTransactionWithKeys(getSlotStorageKeys(slotId), {
    newPlayerName: options.newPlayerName,
    mode: options.mode,
    now: options.now,
    requireIndexCommitOnSuccess: false,
  });
}

export function importEncryptedSaveIntoSlot(
  slotId: SaveSlotId,
  raw: string,
  options?: {
    confirmOverwrite?: boolean;
    expectedExistingSaveId?: string | null;
    now?: number;
  }
):
  | { ok: true; state: GameState; updatedLastSavedAt: number; reassignedSaveId: boolean }
  | { ok: false; reason: string } {
  if (!isValidSaveSlotId(slotId)) {
    return { ok: false, reason: '目标存档槽位无效。' };
  }
  const imp = importEncryptedSave(raw);
  if (!imp.ok) {
    return { ok: false, reason: imp.reason };
  }

  const currentSlot = inspectSaveSlot(slotId, options?.now ?? Date.now());
  const isOccupied =
    currentSlot.status !== 'MISSING' ||
    currentSlot.rawDataPresent ||
    currentSlot.backup.exists ||
    Boolean(currentSlot.interruptedResetTx);

  if (isOccupied && !options?.confirmOverwrite) {
    return {
      ok: false,
      reason: '目标槽位已有存档数据，必须二次确认后方可导入覆盖。',
    };
  }
  if (
    currentSlot.status === 'VALID' &&
    currentSlot.state &&
    options?.expectedExistingSaveId &&
    currentSlot.state.saveId !== options.expectedExistingSaveId
  ) {
    return {
      ok: false,
      reason: `目标槽位身份校验失败（当前 saveId=${currentSlot.state.saveId}）。`,
    };
  }

  // Ensure imported save never shares a saveId with another occupied slot
  const importedState = structuredClone(imp.state);
  let reassignedSaveId = false;
  const allSlots = listSaveSlots(options?.now ?? Date.now());
  const conflictingSlot = allSlots.find(
    (entry) =>
      entry.slotId !== slotId &&
      (entry.inspection.state?.saveId === importedState.saveId ||
        entry.meta.saveId === importedState.saveId)
  );
  if (conflictingSlot) {
    importedState.saveId = createUniqueSaveId();
    reassignedSaveId = true;
  }

  const mode: ResetTransactionMode =
    currentSlot.status === 'MISSING'
      ? 'start_new'
      : currentSlot.status === 'VALID'
        ? 'normal_reset'
        : 'abandon_corrupted';

  const txRes = performProtectedResetTransactionWithKeys(getSlotStorageKeys(slotId), {
    newPlayerName: importedState.playerName,
    mode,
    now: options?.now,
    prevalidatedState: importedState,
    requireIndexCommitOnSuccess: mode === 'start_new',
  });
  if (!txRes.ok) {
    return { ok: false, reason: `导入验证通过但受保护写入失败：${txRes.reason}` };
  }
  return {
    ok: true,
    state: txRes.state,
    updatedLastSavedAt: txRes.updatedLastSavedAt,
    reassignedSaveId,
  };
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
