import { MONSTERS } from '../data/maps';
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
import { sanitizeV12EquipmentEnhanceLevels } from './volume12EquipmentStrengtheningSystem';
import { reconcileV12C06SaveNormalization } from './volume12Content06State';
import { migrateVolume13Namespace } from '../volume13/migration/migrator';
import { cloneTalentsState, createInitialTalentsState } from './talentsSystem';
import {
  clonePersistedDaoTree,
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
  checkGlobalSaveWriteAccess,
  cloneVolume12State,
  ensureV12BadEndingAuthorityNormalized,
  getDeterministicStateNow,
  hasVerifiedV12ClearOriginElixirCraftedFromParts,
  isV12Map,
  isValidNowTimestamp,
  resolveV12AuthoritativeEndingState,
  sanitizeV12AncestorVictoryEvents,
  syncVolume12Progress,
  validateV12BadEndingEvidence,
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
  terminalLock: string;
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
  terminalLock: 'wdcs_v12_terminal_lock_legacy_single',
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
    terminalLock: `wdcs_v12_terminal_lock_${slotId}`,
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
  badEndingLocked?: boolean;
  v12Touched?: boolean;
  v12CorruptionWatermark?: number;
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
  | 'TERMINAL_LOCKED_WITH_STATE'
  | 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE'
  | 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
  | 'CORRUPTED_UNRECOVERABLE'
  | 'NEW_INITIALIZED'
  | 'MISSING'
  | 'CORRUPTED'
  | 'DECRYPT_FAILED'
  | 'UNSUPPORTED_VERSION'
  | 'MIGRATION_FAILED'
  | 'RECOVERY_REQUIRED';

export interface V12TerminalLockRecord {
  lockVersion: 1;
  saveId: string;
  namespaceId: string;
  slotId?: SaveSlotId;
  ending: 'corruption_ending';
  badEndingEvidence: NonNullable<NonNullable<GameState['volume12']>['badEndingEvidence']>;
  badEndingLockedReason: string;
  triggeredAt: number;
  triggerMapId: string | null;
  recordedAt: number;
  playerName?: string;
  realmIndex?: number;
}

export interface SlotBadEndingProtectionResult {
  namespaceId: string;
  slotId?: SaveSlotId;
  badEndingDetected: boolean;
  conflictDetected: boolean;
  hasV12Risk: boolean;
  canInPlaceRecover: boolean;
  canRecoverToEmptySlot: boolean;
  canResetOrOverwriteInPlace: boolean;
  canAbandonCorrupted: boolean;
  canImportOverwrite: boolean;
  canRestoreSandboxInPlace: boolean;
  blockingSaveId: string | null;
  blockingReason: string | null;
  authoritativeBadEndingSource: string | null;
  terminalLockRecord: V12TerminalLockRecord | null;
  badEndingEvidence: NonNullable<NonNullable<GameState['volume12']>['badEndingEvidence']> | null;
  badEndingLockedReason: string | null;
  diagnosticPayload: string;
  scannedCopies: {
    copy: string;
    present: boolean;
    valid: boolean;
    hasBadEnding: boolean;
    hasConflict: boolean;
    hasV12Touch: boolean;
    saveId: string | null;
    reason?: string;
  }[];
}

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
  terminalLockRecord?: V12TerminalLockRecord | null;
  canInPlaceRecover?: boolean;
  canRecoverToEmptySlot?: boolean;
  hasV12Risk?: boolean;
  diagnosticPayload?: string;
  protection?: SlotBadEndingProtectionResult;
}

export type LoadSaveSlotResult =
  | {
      ok: true;
      kind: 'PLAYABLE';
      state: GameState;
      elapsedSec: number;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: true;
      kind: 'TERMINAL_LOCKED_WITH_STATE';
      state: GameState;
      elapsedSec: 0;
      terminalPersisted: boolean;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: false;
      kind: 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE';
      status: 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE';
      reason: string;
      terminalLockRecord: V12TerminalLockRecord;
      canExportDiagnosticEvidence: true;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: false;
      kind: 'RECOVERY_REQUIRED';
      status: 'RECOVERY_REQUIRED';
      reason: string;
      canInPlaceRecover: boolean;
      canRecoverToEmptySlot: boolean;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: false;
      kind: 'CORRUPTED_UNRECOVERABLE';
      status: SaveLoadStatus;
      reason: string;
      hasV12Risk: boolean;
      inspection: SaveLoadInspectionResult;
    }
  | {
      ok: false;
      kind: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE';
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE';
      reason: string;
      state?: GameState | null;
      diagnosticPayload: string;
      inspection: SaveLoadInspectionResult;
    };

export interface SaveWriteGuardContext {
  loadStatus: SaveLoadStatus;
  expectedSaveId: string | null;
  isSandboxMode: boolean;
  now: number;
  gameStateInitialized?: boolean;
  allowSaveIdChange?: boolean;
  slotId?: SaveSlotId;
  capturedSession?: ActiveSlotSessionContext | null;
  enforceActiveSession?: boolean;
}

export type GuardedSaveResult =
  | {
      ok: true;
      updatedLastSavedAt: number;
      backupUpdated: boolean;
      terminalLockPersisted?: boolean;
      primaryPersisted?: boolean;
      fallbackUsed?: 'primary';
      terminalLockError?: string;
    }
  | {
      ok: false;
      reason: string;
      blockedByGuard: boolean;
      terminalLockPersisted?: boolean;
      primaryPersisted?: boolean;
    };

export type RecoverBackupResult =
  | { ok: true; state: GameState; elapsedSec: number; message: string }
  | { ok: false; reason: string; canRecoverToEmptySlot?: boolean };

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

export function createInitialGameState(
  playerName: string,
  options: { now: number }
): GameState {
  if (!options || !isValidNowTimestamp(options.now)) {
    throw new TypeError('createInitialGameState: invalid_now_timestamp');
  }
  const now = options.now;
  const safeName =
    typeof playerName === 'string' && playerName.trim().length > 0
      ? playerName.trim()
      : '无名少侠';
  const skills = {} as Record<SkillId, SkillProgress>;
  for (const sk of SKILL_LIST) {
    skills[sk.id] = { level: 1, xp: 0 };
  }

  const state: GameState = {
    saveId: createUniqueSaveId(),
    version: CURRENT_SAVE_VERSION,
    createdAt: now,
    lastSavedAt: now,
    playerName: safeName,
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
  status: Extract<
    SaveLoadStatus,
    | 'CORRUPTED'
    | 'DECRYPT_FAILED'
    | 'UNSUPPORTED_VERSION'
    | 'MIGRATION_FAILED'
    | 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
  >;
  detectedVersion: number | null;
  reason: string;
}

function parsePlainSaveJsonDetailed(
  raw: string,
  now: number
): ParsedSaveDetailed | ParsedSaveError {
  if (!isValidNowTimestamp(now)) {
    return {
      ok: false,
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      detectedVersion: null,
      reason: '解析存档时传入了非法时间参数，已拒绝读取。',
    };
  }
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
    const fallback = createInitialGameState(data.playerName, { now });
    const resolvedSaveId =
      typeof data.saveId === 'string' && data.saveId ? data.saveId : fallback.saveId;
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
              saveId: resolvedSaveId,
              now,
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
              clearOriginElixirCraftedVerified: hasVerifiedV12ClearOriginElixirCraftedFromParts(
                data.mastery,
                (data.skills as Record<string, { level?: unknown }> | undefined)?.pillRefining?.level,
                (data.statsTracker as { totalCrafted?: unknown } | undefined)?.totalCrafted
              ),
              realmIndex:
                typeof data.realmIndex === 'number' && Number.isFinite(data.realmIndex)
                  ? data.realmIndex
                  : fallback.realmIndex,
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
      ...(Object.prototype.hasOwnProperty.call(data, 'daoTree') && data.daoTree !== undefined
        ? { daoTree: clonePersistedDaoTree(data.daoTree) }
        : {}),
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
              rawModConfig?.installedMods?.perfect_zhetian?.lastToggledAt ?? now,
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

    if (Array.isArray(merged.inventory)) {
      merged.inventory = merged.inventory.filter(item => !item?.itemId?.startsWith?.('relic_xii_'));
    }

    // Decision 3A: Reset ephemeral multi-phase Boss runtime state on fresh load to prevent mid-invulnerability lock
    const active = merged.combat.activeMonsterId && MONSTERS[merged.combat.activeMonsterId];
    if (active && active.phases?.some(p => p.periodicHeal || p.playerOutputDebuff)) {
      // A fresh phase clock must not inherit a depleted shield or a post-revival HP pool.
      merged.combat.monsterHp = merged.combat.monsterMaxHp = active.hp;
      merged.combat.playerAttackTimer = merged.combat.monsterAttackTimer = 0;
    }
    merged.combat.bossPhaseState = undefined;
    merged.combat.daoRuntime = undefined;

    sanitizePlayerAttributes(merged);
    sanitizeV12EquipmentEnhanceLevels(merged);
    normalizePetsState(merged);
    ensureCombatBuildState(merged);

    if (!merged.volume12 && !merged.modSaves?.perfect_zhetian?.volume12 && data.volume12) {
      const clonedDisabledV12 = cloneVolume12State(data.volume12 as GameState['volume12'], {
        saveId: merged.saveId,
        now,
        plotFlags: Array.isArray(rawLore?.plotFlags) ? rawLore.plotFlags : [],
        defeatedBosses: Array.isArray(data.defeatedBosses) ? (data.defeatedBosses as string[]) : [],
      });
      if (
        clonedDisabledV12.endingReached !== 'shatter_origin' &&
        (clonedDisabledV12.endingLocked ||
          clonedDisabledV12.authorityConflictReason !== null ||
          clonedDisabledV12.badEndingEvidence !== null ||
          clonedDisabledV12.v12Corruption >= 100)
      ) {
        merged.volume12 = clonedDisabledV12;
      }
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

    // R3-A/B/C/D: Resolve authoritative V12 bad-ending state BEFORE any progression/derived syncs.
    const v12Authority = ensureV12BadEndingAuthorityNormalized(merged, now);
    if (v12Authority.isGlobalReadOnly) {
      // R3-R1: Preserve persisted daoTree verbatim (including missing/legacy shapes)
      // without recalculating realm points, pruning nodes, or rebuilding presets.
      if (!Object.prototype.hasOwnProperty.call(data, 'daoTree') || data.daoTree === undefined) {
        delete merged.daoTree;
      } else {
        merged.daoTree = clonePersistedDaoTree(data.daoTree);
      }
    } else {
      merged.daoTree = normalizeDaoTreeState(data.daoTree as GameState['daoTree'], data.realmIndex);
      syncUnlockedTitles(merged);
      normalizeModRealmFreezeState(merged);
      migrateGameStateModSchema(merged, now);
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
        syncVolume12Progress(merged, now);
      } else {
        syncUnlockedMaps(merged);
      }

      ensureV12BadEndingAuthorityNormalized(merged, now);
      syncLeaderboardPeakCombatPower(merged, undefined, now);
    }

    // CONTENT-06 IMPL-0: Normalize state.volume12.c06 (with live beyondDaoBonuses & bossRespawns)
    // and safely stop any in-progress legacy Copper Coffin activity BEFORE any offline settlement.
    reconcileV12C06SaveNormalization(merged, now);

    // Stage XIII-IMPL-0: Optional Volume 13 namespace migration & permanent-field protection.
    // Legacy saves lacking `volume13` stay completely untouched (`merged.volume13 === undefined`).
    if (Object.prototype.hasOwnProperty.call(data, 'volume13') && data.volume13 !== undefined) {
      const v13Mig = migrateVolume13Namespace(data.volume13);
      if (v13Mig.status === 'QUARANTINED_CORRUPT_OR_UNSUPPORTED') {
        const isUnsupportedVer = v13Mig.diagnostics.some(
          (d) => d.code === 'ERR_V13_UNSUPPORTED_SCHEMA_VERSION'
        );
        return {
          ok: false,
          status: isUnsupportedVer ? 'UNSUPPORTED_VERSION' : 'CORRUPTED',
          detectedVersion,
          reason: `第十三卷存档数据保护拦截（已保留原始数据，阻断覆盖）：${v13Mig.diagnostics.map((d) => d.code).join(', ')}`,
        };
      }
      if (v13Mig.state) {
        merged.volume13 = v13Mig.state;
      }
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

export function inspectRawSavePayload(
  raw: string | null,
  now: number
): ParsedSaveDetailed | ParsedSaveError | { ok: false; status: 'MISSING'; detectedVersion: null; reason: string } {
  if (!isValidNowTimestamp(now)) {
    return {
      ok: false,
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      detectedVersion: null,
      reason: '解析存档时传入了非法时间参数，已拒绝读取。',
    };
  }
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
    return parsePlainSaveJsonDetailed(dec.plainJson, now);
  }
  return parsePlainSaveJsonDetailed(trimmed, now);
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

function inspectSaveBackupWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  now: number
): SaveBackupInspection {
  if (!isValidNowTimestamp(now)) {
    return {
      exists: false,
      valid: false,
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      rawPayload: null,
      reason: '备份检查时钟参数非法。',
    };
  }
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
      const inspected = inspectRawSavePayload(rawCandidate, now);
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

export function inspectSaveBackup(now: number): SaveBackupInspection {
  return inspectSaveBackupWithKeys(LEGACY_SINGLE_SAVE_KEYS, now);
}

export function inspectSaveSlotBackup(slotId: SaveSlotId, now: number): SaveBackupInspection {
  return inspectSaveBackupWithKeys(getSlotStorageKeys(slotId), now);
}

function readTerminalLockWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  now: number
):
  | { exists: false }
  | { exists: true; valid: true; record: V12TerminalLockRecord }
  | { exists: true; valid: false; reason: string; raw: string } {
  const storage = getStorageOrNull();
  if (!storage) return { exists: false };
  try {
    const raw = storage.getItem(keys.terminalLock);
    if (raw === null) return { exists: false };
    const parsed = JSON.parse(raw) as Partial<V12TerminalLockRecord> | null;
    if (
      !parsed ||
      typeof parsed !== 'object' ||
      parsed.lockVersion !== 1 ||
      typeof parsed.saveId !== 'string' ||
      !parsed.saveId.trim() ||
      parsed.ending !== 'corruption_ending' ||
      !isValidNowTimestamp(parsed.recordedAt)
    ) {
      return { exists: true, valid: false, reason: 'terminal_lock_schema_invalid', raw };
    }
    const evCheck = validateV12BadEndingEvidence(parsed.badEndingEvidence, parsed.saveId, now);
    if (!evCheck.valid || !evCheck.normalizedEvidence) {
      return {
        exists: true,
        valid: false,
        reason: `terminal_lock_evidence_invalid:${evCheck.reason ?? 'unknown'}`,
        raw,
      };
    }
    return {
      exists: true,
      valid: true,
      record: {
        ...(parsed as V12TerminalLockRecord),
        badEndingEvidence: evCheck.normalizedEvidence,
      },
    };
  } catch (err) {
    return {
      exists: true,
      valid: false,
      reason: err instanceof Error ? err.message : 'terminal_lock_parse_failed',
      raw: '',
    };
  }
}

export function readSlotTerminalLock(slotId: SaveSlotId, now: number) {
  return readTerminalLockWithKeys(getSlotStorageKeys(slotId), now);
}

function writeTerminalLockWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  state: GameState,
  now: number
): { ok: true; record: V12TerminalLockRecord } | { ok: false; reason: string } {
  if (!isValidNowTimestamp(now)) {
    return { ok: false, reason: 'invalid_now_timestamp' };
  }
  const storage = getStorageOrNull();
  if (!storage) {
    return { ok: false, reason: 'localStorage_unavailable' };
  }
  const norm = ensureV12BadEndingAuthorityNormalized(structuredClone(state), now);
  if (
    !norm.lockedByBadEnding ||
    norm.status !== 'TERMINAL_LOCKED' ||
    !norm.resolution.badEndingEvidence
  ) {
    return { ok: false, reason: 'state_has_no_authoritative_bad_ending_evidence' };
  }
  const ev = norm.resolution.badEndingEvidence;
  const record: V12TerminalLockRecord = {
    lockVersion: 1,
    saveId: state.saveId,
    namespaceId: keys.namespaceId,
    ...(keys.slotId ? { slotId: keys.slotId } : {}),
    ending: 'corruption_ending',
    badEndingEvidence: ev,
    badEndingLockedReason: norm.resolution.badEndingLockedReason ?? ev.reason,
    triggeredAt: ev.triggeredAt,
    triggerMapId: ev.triggerMapId,
    recordedAt: now,
    playerName: state.playerName,
    realmIndex: state.realmIndex,
  };
  try {
    const serialized = JSON.stringify(record);
    storage.setItem(keys.terminalLock, serialized);
    if (storage.getItem(keys.terminalLock) !== serialized) {
      return { ok: false, reason: 'terminal_lock_readback_mismatch' };
    }
    return { ok: true, record };
  } catch (err) {
    return {
      ok: false,
      reason: err instanceof Error ? err.message : 'terminal_lock_write_failed',
    };
  }
}

export function writeSlotTerminalLock(
  slotId: SaveSlotId,
  state: GameState,
  now: number
): { ok: true; record: V12TerminalLockRecord } | { ok: false; reason: string } {
  if (!isValidSaveSlotId(slotId)) {
    return { ok: false, reason: 'invalid_slot_id' };
  }
  return writeTerminalLockWithKeys(getSlotStorageKeys(slotId), state, now);
}

function didStateTouchV12(state: GameState): boolean {
  const v12 = state.volume12;
  const modOn = isModEnabled(state, 'perfect_zhetian');
  return Boolean(
    isV12Map(state.currentMapId) ||
      (v12 &&
        ((typeof v12.enteredAt === 'number' && v12.enteredAt > 0) ||
          (typeof v12.v12Corruption === 'number' && v12.v12Corruption > 0) ||
          v12.endingLocked ||
          v12.endingReached !== 'none' ||
          Boolean(v12.badEndingEvidence))) ||
      (modOn && (state.realmIndex ?? 0) >= 29)
  );
}

function extractSandboxCandidatePayload(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed) as {
        kind?: unknown;
        payload?: unknown;
      } | null;
      if (
        parsed &&
        typeof parsed === 'object' &&
        parsed.kind === 'wdcs_dev_sandbox_backup' &&
        typeof parsed.payload === 'string'
      ) {
        return parsed.payload;
      }
    } catch {
      return raw;
    }
  }
  return raw;
}

function applyAuthoritativeBadEndingOverlay(
  target: GameState,
  record: V12TerminalLockRecord,
  now: number
): GameState {
  const next = structuredClone(target);
  if (!next.settings.enabledMods) {
    next.settings.enabledMods = createDefaultEnabledMods();
  }
  next.settings.enabledMods.perfect_zhetian = true;
  if (!next.volume12) {
    next.volume12 = cloneVolume12State(undefined, { saveId: next.saveId, now });
  }
  next.volume12.endingReached = 'corruption_ending';
  next.volume12.endingLocked = true;
  next.volume12.badEndingLockedReason = record.badEndingLockedReason;
  next.volume12.badEndingEvidence = structuredClone(record.badEndingEvidence);
  const hist = Array.isArray(next.volume12.endingHistory)
    ? [...next.volume12.endingHistory]
    : [];
  if (!hist.includes('corruption_ending')) {
    hist.push('corruption_ending');
  }
  next.volume12.endingHistory = hist;
  next.volume12.authorityConflictReason = null;
  if (!next.lore.plotFlags.includes('flag_v12_ending_corruption')) {
    next.lore.plotFlags.push('flag_v12_ending_corruption');
  }
  next.activity = { type: 'idle' };
  return next;
}

function inspectBadEndingProtectionWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  now: number
): SlotBadEndingProtectionResult {
  const storage = getStorageOrNull();
  const scannedCopies: SlotBadEndingProtectionResult['scannedCopies'] = [];
  let badEndingDetected = false;
  let conflictDetected = false;
  let hasV12Risk = false;
  let blockingSaveId: string | null = null;
  let blockingReason: string | null = null;
  let authoritativeBadEndingSource: string | null = null;
  let terminalLockRecord: V12TerminalLockRecord | null = null;
  let badEndingEvidence: SlotBadEndingProtectionResult['badEndingEvidence'] = null;
  let badEndingLockedReason: string | null = null;

  if (!isValidNowTimestamp(now)) {
    const diagnosticPayload = JSON.stringify(
      { error: 'invalid_now_timestamp', namespaceId: keys.namespaceId, slotId: keys.slotId },
      null,
      2
    );
    return {
      namespaceId: keys.namespaceId,
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
      badEndingDetected: false,
      conflictDetected: true,
      hasV12Risk: true,
      canInPlaceRecover: false,
      canRecoverToEmptySlot: false,
      canResetOrOverwriteInPlace: false,
      canAbandonCorrupted: false,
      canImportOverwrite: false,
      canRestoreSandboxInPlace: false,
      blockingSaveId: null,
      blockingReason: 'invalid_now_timestamp',
      authoritativeBadEndingSource: null,
      terminalLockRecord: null,
      badEndingEvidence: null,
      badEndingLockedReason: null,
      diagnosticPayload,
      scannedCopies,
    };
  }

  const tl = readTerminalLockWithKeys(keys, now);
  if (tl.exists) {
    if (tl.valid) {
      badEndingDetected = true;
      hasV12Risk = true;
      terminalLockRecord = tl.record;
      blockingSaveId = tl.record.saveId;
      blockingReason = tl.record.badEndingLockedReason;
      authoritativeBadEndingSource = 'terminalLock';
      badEndingEvidence = tl.record.badEndingEvidence;
      badEndingLockedReason = tl.record.badEndingLockedReason;
      scannedCopies.push({
        copy: 'terminalLock',
        present: true,
        valid: true,
        hasBadEnding: true,
        hasConflict: false,
        hasV12Touch: true,
        saveId: tl.record.saveId,
      });
    } else {
      conflictDetected = true;
      hasV12Risk = true;
      blockingReason = blockingReason ?? tl.reason;
      scannedCopies.push({
        copy: 'terminalLock',
        present: true,
        valid: false,
        hasBadEnding: false,
        hasConflict: true,
        hasV12Touch: true,
        saveId: null,
        reason: tl.reason,
      });
    }
  } else {
    scannedCopies.push({
      copy: 'terminalLock',
      present: false,
      valid: false,
      hasBadEnding: false,
      hasConflict: false,
      hasV12Touch: false,
      saveId: null,
    });
  }

  const copySpecs: Array<{ label: string; key: string | undefined; isSandbox?: boolean }> = [
    { label: 'primary', key: keys.primary },
    { label: 'backup', key: keys.backup },
    { label: 'preRecovery', key: keys.preRecovery },
    { label: 'resetBackupArchive', key: keys.resetBackupArchive },
    { label: 'devSandboxBackup', key: keys.devSandboxBackup, isSandbox: true },
  ];

  const parsedByLabel = new Map<string, { state: GameState; auth: ReturnType<typeof ensureV12BadEndingAuthorityNormalized> }>();
  for (const spec of copySpecs) {
    if (!storage || !spec.key) {
      scannedCopies.push({
        copy: spec.label,
        present: false,
        valid: false,
        hasBadEnding: false,
        hasConflict: false,
        hasV12Touch: false,
        saveId: null,
      });
      continue;
    }
    let raw: string | null = null;
    try {
      raw = storage.getItem(spec.key);
    } catch {
      raw = null;
    }
    if (raw === null) {
      scannedCopies.push({
        copy: spec.label,
        present: false,
        valid: false,
        hasBadEnding: false,
        hasConflict: false,
        hasV12Touch: false,
        saveId: null,
      });
      continue;
    }
    const payloadToInspect = spec.isSandbox ? extractSandboxCandidatePayload(raw) : raw;
    const insp = inspectRawSavePayload(payloadToInspect, now);
    if (!insp.ok) {
      const isConflict = insp.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE';
      if (isConflict) {
        conflictDetected = true;
        hasV12Risk = true;
        blockingReason = blockingReason ?? insp.reason;
      }
      scannedCopies.push({
        copy: spec.label,
        present: true,
        valid: false,
        hasBadEnding: false,
        hasConflict: isConflict,
        hasV12Touch: isConflict,
        saveId: null,
        reason: insp.reason,
      });
      continue;
    }

    const auth = ensureV12BadEndingAuthorityNormalized(insp.state, now);
    const hasBad = auth.lockedByBadEnding && auth.status === 'TERMINAL_LOCKED';
    const hasConf = auth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE';
    const v12Touch = didStateTouchV12(insp.state);
    if (v12Touch) hasV12Risk = true;
    if (hasBad) {
      badEndingDetected = true;
      blockingSaveId = blockingSaveId ?? insp.state.saveId;
      authoritativeBadEndingSource = authoritativeBadEndingSource ?? spec.label;
      if (!badEndingEvidence && insp.state.volume12?.badEndingEvidence) {
        badEndingEvidence = insp.state.volume12.badEndingEvidence;
      }
      if (!badEndingLockedReason) {
        badEndingLockedReason =
          auth.resolution.badEndingLockedReason ??
          auth.isolationReason ??
          insp.state.volume12?.badEndingLockedReason ??
          '侵蚀堕化不可逆终局锁';
      }
      if (!terminalLockRecord && insp.state.volume12?.badEndingEvidence) {
        terminalLockRecord = {
          lockVersion: 1,
          saveId: insp.state.saveId,
          namespaceId: keys.namespaceId,
          ...(keys.slotId ? { slotId: keys.slotId } : {}),
          ending: 'corruption_ending',
          badEndingEvidence: insp.state.volume12.badEndingEvidence,
          badEndingLockedReason:
            insp.state.volume12.badEndingLockedReason ??
            insp.state.volume12.badEndingEvidence.reason,
          triggeredAt: insp.state.volume12.badEndingEvidence.triggeredAt,
          triggerMapId: insp.state.volume12.badEndingEvidence.triggerMapId,
          recordedAt: now,
          playerName: insp.state.playerName,
          realmIndex: insp.state.realmIndex,
        };
      }
    }
    if (hasConf) {
      conflictDetected = true;
      blockingSaveId = blockingSaveId ?? insp.state.saveId;
      blockingReason = blockingReason ?? auth.isolationReason ?? 'evidence_conflict_or_unverifiable';
    }
    parsedByLabel.set(spec.label, { state: insp.state, auth });
    scannedCopies.push({
      copy: spec.label,
      present: true,
      valid: true,
      hasBadEnding: hasBad,
      hasConflict: hasConf,
      hasV12Touch: v12Touch,
      saveId: insp.state.saveId,
    });
  }

  // Check interruptedResetTx & SaveSlotMeta
  let existingSlotMeta: SaveSlotMeta | null = null;
  if (storage && keys.slotId) {
    const idx = readSaveSlotsIndex(storage);
    existingSlotMeta = idx?.slots?.[keys.slotId] ?? null;
    if (existingSlotMeta) {
      if (existingSlotMeta.badEndingLocked) {
        badEndingDetected = true;
        hasV12Risk = true;
        blockingSaveId = blockingSaveId ?? existingSlotMeta.saveId;
        blockingReason = blockingReason ?? 'slot_meta_bad_ending_locked';
      }
      if (
        existingSlotMeta.v12Touched ||
        (existingSlotMeta.v12CorruptionWatermark ?? 0) > 0 ||
        (existingSlotMeta.realmIndex ?? 0) >= 29
      ) {
        hasV12Risk = true;
      }
    }
  }
  const interruptedTx = storage ? parseResetTransactionRecordWithKeys(storage, keys) : null;
  if (interruptedTx && blockingSaveId === null) {
    // preserve interruptedTx awareness without forcing lock unless backup/preRecovery had bad ending
  }

  // Detect same-saveId disagreement between valid true ending and valid bad ending
  for (const [lbl, entry] of parsedByLabel.entries()) {
    if (
      entry.auth.resolution.shatterOriginVerified &&
      badEndingDetected &&
      (!blockingSaveId || blockingSaveId === entry.state.saveId)
    ) {
      conflictDetected = true;
      blockingReason = blockingReason ?? `cross_copy_true_vs_bad_conflict:${lbl}`;
    }
  }

  const primaryParsed = parsedByLabel.get('primary');
  const backupParsed = parsedByLabel.get('backup');
  const preRecoveryParsed = parsedByLabel.get('preRecovery');
  const backupScan = scannedCopies.find((c) => c.copy === 'backup');
  const primaryScan = scannedCopies.find((c) => c.copy === 'primary');

  const primaryDamagedOrMissing = !primaryParsed;
  const hasValidBackup = Boolean(backupParsed && !backupScan?.hasBadEnding && !backupScan?.hasConflict);

  const canInPlaceRecover =
    !badEndingDetected &&
    !conflictDetected &&
    !hasV12Risk &&
    Boolean(backupParsed || preRecoveryParsed);

  const canRecoverToEmptySlot =
    !badEndingDetected &&
    !conflictDetected &&
    hasValidBackup &&
    primaryDamagedOrMissing;

  const canResetOrOverwriteInPlace = !badEndingDetected && !conflictDetected;
  const canImportOverwrite = !badEndingDetected && !conflictDetected;
  const canRestoreSandboxInPlace = !badEndingDetected && !conflictDetected;
  const canAbandonCorrupted =
    !badEndingDetected &&
    !conflictDetected &&
    Boolean(primaryScan?.present ? !primaryScan.valid : true) &&
    !hasV12Risk;

  const diagnosticPayload = JSON.stringify(
    {
      namespaceId: keys.namespaceId,
      slotId: keys.slotId ?? null,
      checkedAt: now,
      badEndingDetected,
      conflictDetected,
      hasV12Risk,
      blockingSaveId,
      blockingReason,
      authoritativeBadEndingSource,
      terminalLockRecord,
      badEndingEvidence,
      scannedCopies,
    },
    null,
    2
  );

  return {
    namespaceId: keys.namespaceId,
    ...(keys.slotId ? { slotId: keys.slotId } : {}),
    badEndingDetected,
    conflictDetected,
    hasV12Risk,
    canInPlaceRecover,
    canRecoverToEmptySlot,
    canResetOrOverwriteInPlace,
    canAbandonCorrupted,
    canImportOverwrite,
    canRestoreSandboxInPlace,
    blockingSaveId,
    blockingReason,
    authoritativeBadEndingSource,
    terminalLockRecord,
    badEndingEvidence,
    badEndingLockedReason,
    diagnosticPayload,
    scannedCopies,
  };
}

export function inspectSlotBadEndingProtection(
  slotId: SaveSlotId,
  now: number
): SlotBadEndingProtectionResult {
  if (!isValidSaveSlotId(slotId)) {
    return {
      namespaceId: String(slotId),
      badEndingDetected: false,
      conflictDetected: true,
      hasV12Risk: true,
      canInPlaceRecover: false,
      canRecoverToEmptySlot: false,
      canResetOrOverwriteInPlace: false,
      canAbandonCorrupted: false,
      canImportOverwrite: false,
      canRestoreSandboxInPlace: false,
      blockingSaveId: null,
      blockingReason: 'invalid_slot_id',
      authoritativeBadEndingSource: null,
      terminalLockRecord: null,
      badEndingEvidence: null,
      badEndingLockedReason: null,
      diagnosticPayload: JSON.stringify({ error: 'invalid_slot_id', slotId }, null, 2),
      scannedCopies: [],
    };
  }
  return inspectBadEndingProtectionWithKeys(getSlotStorageKeys(slotId), now);
}

function createRawSaveBackupWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  now: number,
  rawOverride?: string
): { ok: true } | { ok: false; reason: string } {
  if (!isValidNowTimestamp(now)) {
    return { ok: false, reason: 'invalid_now_timestamp' };
  }
  const storage = getStorageOrNull();
  if (!storage) return { ok: false, reason: 'localStorage_unavailable' };
  try {
    const raw = rawOverride ?? storage.getItem(keys.primary);
    const inspected = inspectRawSavePayload(raw, now);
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
  now: number,
  rawOverride?: string
): { ok: true } | { ok: false; reason: string } {
  return createRawSaveBackupWithKeys(LEGACY_SINGLE_SAVE_KEYS, now, rawOverride);
}

export function createSlotRawSaveBackup(
  slotId: SaveSlotId,
  now: number,
  rawOverride?: string
): { ok: true } | { ok: false; reason: string } {
  return createRawSaveBackupWithKeys(getSlotStorageKeys(slotId), now, rawOverride);
}

function inspectAndLoadSaveWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  now: number
): SaveLoadInspectionResult {
  if (!isValidNowTimestamp(now)) {
    return {
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      state: null,
      elapsedSec: 0,
      rawDataPresent: false,
      rawPayload: null,
      detectedVersion: null,
      errorReason: '系统时钟参数非法，拒绝加载存档。',
      backup: {
        exists: false,
        valid: false,
        status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
        rawPayload: null,
      },
      interruptedResetTx: null,
      canInPlaceRecover: false,
      canRecoverToEmptySlot: false,
      hasV12Risk: true,
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
    };
  }
  const backup = inspectSaveBackupWithKeys(keys, now);
  const protection = inspectBadEndingProtectionWithKeys(keys, now);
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
      protection,
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
    };
  }

  const interruptedResetTx = parseResetTransactionRecordWithKeys(storage, keys);

  let raw: string | null = null;
  try {
    raw = storage.getItem(keys.primary);
  } catch (err) {
    return {
      status: protection.conflictDetected
        ? 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
        : 'CORRUPTED',
      state: null,
      elapsedSec: 0,
      rawDataPresent: false,
      rawPayload: null,
      detectedVersion: null,
      errorReason: err instanceof Error ? err.message : 'storage_read_failed',
      backup,
      interruptedResetTx,
      protection,
      terminalLockRecord: protection.terminalLockRecord,
      canInPlaceRecover: false,
      canRecoverToEmptySlot: protection.canRecoverToEmptySlot,
      hasV12Risk: protection.hasV12Risk,
      diagnosticPayload: protection.diagnosticPayload,
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
    };
  }

  if (raw === null) {
    if (protection.conflictDetected) {
      return {
        status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
        state: backup.valid && backup.state ? backup.state : null,
        elapsedSec: 0,
        rawDataPresent: false,
        rawPayload: null,
        detectedVersion: null,
        errorReason:
          protection.blockingReason ??
          '槽位副本或终局锁证据存在冲突，已隔离为全局只读状态。',
        backup,
        interruptedResetTx,
        protection,
        terminalLockRecord: protection.terminalLockRecord,
        canInPlaceRecover: false,
        canRecoverToEmptySlot: false,
        hasV12Risk: true,
        diagnosticPayload: protection.diagnosticPayload,
        ...(keys.slotId ? { slotId: keys.slotId } : {}),
      };
    }
    if (protection.badEndingDetected) {
      const candidateState =
        backup.valid &&
        backup.state &&
        (!protection.blockingSaveId || backup.state.saveId === protection.blockingSaveId)
          ? backup.state
          : null;
      if (candidateState && protection.terminalLockRecord) {
        const overlaid = applyAuthoritativeBadEndingOverlay(
          candidateState,
          protection.terminalLockRecord,
          now
        );
        return {
          status: 'TERMINAL_LOCKED_WITH_STATE',
          state: overlaid,
          elapsedSec: 0,
          rawDataPresent: false,
          rawPayload: null,
          detectedVersion: overlaid.version ?? null,
          errorReason: protection.badEndingLockedReason,
          backup,
          interruptedResetTx,
          protection,
          terminalLockRecord: protection.terminalLockRecord,
          canInPlaceRecover: false,
          canRecoverToEmptySlot: false,
          hasV12Risk: true,
          diagnosticPayload: protection.diagnosticPayload,
          ...(keys.slotId ? { slotId: keys.slotId } : {}),
        };
      }
      if (protection.terminalLockRecord) {
        return {
          status: 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE',
          state: null,
          elapsedSec: 0,
          rawDataPresent: false,
          rawPayload: null,
          detectedVersion: null,
          errorReason:
            protection.badEndingLockedReason ??
            '原存档正文缺失或已损坏，但坏结局终局锁仍然有效。',
          backup,
          interruptedResetTx,
          protection,
          terminalLockRecord: protection.terminalLockRecord,
          canInPlaceRecover: false,
          canRecoverToEmptySlot: false,
          hasV12Risk: true,
          diagnosticPayload: protection.diagnosticPayload,
          ...(keys.slotId ? { slotId: keys.slotId } : {}),
        };
      }
    }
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
        protection,
        canInPlaceRecover: protection.canInPlaceRecover,
        canRecoverToEmptySlot: protection.canRecoverToEmptySlot,
        hasV12Risk: protection.hasV12Risk,
        diagnosticPayload: protection.diagnosticPayload,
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
        protection,
        canInPlaceRecover: false,
        canRecoverToEmptySlot: false,
        hasV12Risk: protection.hasV12Risk,
        diagnosticPayload: protection.diagnosticPayload,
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
      protection,
      canInPlaceRecover: false,
      canRecoverToEmptySlot: false,
      hasV12Risk: false,
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
    };
  }

  const inspected = inspectRawSavePayload(raw, now);
  if (!inspected.ok) {
    if (protection.conflictDetected || inspected.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
      return {
        status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
        state: null,
        elapsedSec: 0,
        rawDataPresent: true,
        rawPayload: raw,
        detectedVersion: inspected.detectedVersion,
        errorReason: protection.blockingReason ?? inspected.reason,
        backup,
        interruptedResetTx,
        protection,
        terminalLockRecord: protection.terminalLockRecord,
        canInPlaceRecover: false,
        canRecoverToEmptySlot: false,
        hasV12Risk: true,
        diagnosticPayload: protection.diagnosticPayload,
        ...(keys.slotId ? { slotId: keys.slotId } : {}),
      };
    }
    if (protection.badEndingDetected) {
      const candidateState =
        backup.valid &&
        backup.state &&
        (!protection.blockingSaveId || backup.state.saveId === protection.blockingSaveId)
          ? backup.state
          : null;
      if (candidateState && protection.terminalLockRecord) {
        const overlaid = applyAuthoritativeBadEndingOverlay(
          candidateState,
          protection.terminalLockRecord,
          now
        );
        return {
          status: 'TERMINAL_LOCKED_WITH_STATE',
          state: overlaid,
          elapsedSec: 0,
          rawDataPresent: true,
          rawPayload: raw,
          detectedVersion: overlaid.version ?? null,
          errorReason: protection.badEndingLockedReason,
          backup,
          interruptedResetTx,
          protection,
          terminalLockRecord: protection.terminalLockRecord,
          canInPlaceRecover: false,
          canRecoverToEmptySlot: false,
          hasV12Risk: true,
          diagnosticPayload: protection.diagnosticPayload,
          ...(keys.slotId ? { slotId: keys.slotId } : {}),
        };
      }
      if (protection.terminalLockRecord) {
        return {
          status: 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE',
          state: null,
          elapsedSec: 0,
          rawDataPresent: true,
          rawPayload: raw,
          detectedVersion: inspected.detectedVersion,
          errorReason:
            protection.badEndingLockedReason ??
            '原存档正文已损坏/不可恢复，但终局锁仍然有效。',
          backup,
          interruptedResetTx,
          protection,
          terminalLockRecord: protection.terminalLockRecord,
          canInPlaceRecover: false,
          canRecoverToEmptySlot: false,
          hasV12Risk: true,
          diagnosticPayload: protection.diagnosticPayload,
          ...(keys.slotId ? { slotId: keys.slotId } : {}),
        };
      }
    }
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
      protection,
      canInPlaceRecover: protection.canInPlaceRecover,
      canRecoverToEmptySlot: protection.canRecoverToEmptySlot,
      hasV12Risk: protection.hasV12Risk,
      diagnosticPayload: protection.diagnosticPayload,
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
    };
  }

  let parsed = inspected.state;
  const primaryAuth = ensureV12BadEndingAuthorityNormalized(parsed, now);
  if (protection.conflictDetected || primaryAuth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
    return {
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      state: parsed,
      elapsedSec: 0,
      rawDataPresent: true,
      rawPayload: raw,
      detectedVersion: inspected.detectedVersion,
      errorReason:
        primaryAuth.isolationReason ??
        protection.blockingReason ??
        '第十二卷终局证据存在冲突或不可验证，已进入全局只读隔离态。',
      backup,
      interruptedResetTx,
      protection,
      terminalLockRecord: protection.terminalLockRecord,
      canInPlaceRecover: false,
      canRecoverToEmptySlot: false,
      hasV12Risk: true,
      diagnosticPayload: protection.diagnosticPayload,
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
    };
  }

  // OR-elevation: if same-saveId sibling copy or terminalLock holds a valid bad ending, re-impose it read-only
  if (
    !(primaryAuth.lockedByBadEnding && primaryAuth.status === 'TERMINAL_LOCKED') &&
    protection.badEndingDetected &&
    protection.terminalLockRecord &&
    (!protection.blockingSaveId || protection.blockingSaveId === parsed.saveId)
  ) {
    parsed = applyAuthoritativeBadEndingOverlay(parsed, protection.terminalLockRecord, now);
  }

  const finalAuth = ensureV12BadEndingAuthorityNormalized(parsed, now);
  if (finalAuth.lockedByBadEnding && finalAuth.status === 'TERMINAL_LOCKED') {
    return {
      status: 'TERMINAL_LOCKED_WITH_STATE',
      state: parsed,
      elapsedSec: 0,
      rawDataPresent: true,
      rawPayload: raw,
      detectedVersion: inspected.detectedVersion,
      errorReason:
        finalAuth.resolution.badEndingLockedReason ??
        finalAuth.isolationReason ??
        protection.badEndingLockedReason ??
        '已锁定侵蚀堕化全局只读终局态。',
      backup,
      interruptedResetTx,
      protection,
      terminalLockRecord: protection.terminalLockRecord,
      canInPlaceRecover: false,
      canRecoverToEmptySlot: false,
      hasV12Risk: true,
      diagnosticPayload: protection.diagnosticPayload,
      ...(keys.slotId ? { slotId: keys.slotId } : {}),
    };
  }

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
    protection,
    canInPlaceRecover: false,
    canRecoverToEmptySlot: false,
    hasV12Risk: protection.hasV12Risk,
    ...(keys.slotId ? { slotId: keys.slotId } : {}),
  };
}

/**
 * Stage 18.6-B0 / B0-R2: Strictly read-only save inspection and loading.
 * - NEVER modifies lastSavedAt.
 * - NEVER writes or overwrites localStorage.
 * - Distinguishes MISSING / CORRUPTED / DECRYPT_FAILED / UNSUPPORTED_VERSION / MIGRATION_FAILED / RECOVERY_REQUIRED
 *   as well as TERMINAL_LOCKED_WITH_STATE / TERMINAL_LOCKED_NO_RECOVERABLE_STATE / EVIDENCE_CONFLICT_OR_UNVERIFIABLE.
 * - Detects unfinished reset transactions without mutating storage.
 */
export function inspectAndLoadSaveFromStorage(now: number): SaveLoadInspectionResult {
  return inspectAndLoadSaveWithKeys(LEGACY_SINGLE_SAVE_KEYS, now);
}

export function inspectSaveSlot(slotId: SaveSlotId, now: number): SaveLoadInspectionResult {
  return inspectAndLoadSaveWithKeys(getSlotStorageKeys(slotId), now);
}

function recoverSaveFromBackupWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  now: number
): RecoverBackupResult {
  if (!isValidNowTimestamp(now)) {
    return { ok: false, reason: '系统时钟参数非法，已拒绝执行备份恢复。' };
  }
  const storage = getStorageOrNull();
  if (!storage) {
    return { ok: false, reason: '本地存储不可用，无法执行备份恢复。' };
  }

  const protection = inspectBadEndingProtectionWithKeys(keys, now);
  if (protection.badEndingDetected || protection.conflictDetected) {
    return {
      ok: false,
      reason:
        protection.blockingReason ??
        '当前槽位存在第十二卷坏结局终局锁或证据冲突，禁止同槽恢复解锁。',
      canRecoverToEmptySlot: false,
    };
  }
  if (!protection.canInPlaceRecover) {
    const backupCheck = inspectSaveBackupWithKeys(keys, now);
    if (!backupCheck.exists || !backupCheck.valid) {
      return {
        ok: false,
        reason: backupCheck.exists
          ? `备份校验失败（${backupCheck.reason ?? backupCheck.status}），已终止恢复，原始数据未受破坏。`
          : '未找到可用的本地备份。',
        canRecoverToEmptySlot: false,
      };
    }
    return {
      ok: false,
      reason:
        '该槽位涉及第十二卷进度，无法证明原损坏存档未触发坏结局，禁止同槽覆盖恢复；可恢复到其他完全空槽位。',
      canRecoverToEmptySlot: protection.canRecoverToEmptySlot,
    };
  }

  const backup = inspectSaveBackupWithKeys(keys, now);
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
    const reinspected = inspectRawSavePayload(readback, now);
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

export function recoverSaveFromBackup(now: number): RecoverBackupResult {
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

export type TrySaveGameResult =
  | {
      ok: true;
      updatedLastSavedAt: number;
      backupUpdated: boolean;
      terminalLockPersisted?: boolean;
      primaryPersisted?: boolean;
      fallbackUsed?: 'primary';
      terminalLockError?: string;
    }
  | {
      ok: false;
      reason: string;
      terminalLockPersisted?: boolean;
      primaryPersisted?: boolean;
    };

function trySaveGameWithKeys(
  keys: Readonly<SaveKeyNamespace>,
  state: GameState,
  options: {
    allowOverwriteAbnormal?: boolean;
    allowTerminalTransitionPersist?: boolean;
    now: number;
  }
): TrySaveGameResult {
  if (!options || !isValidNowTimestamp(options.now)) {
    setNamespaceFailureReason(keys.namespaceId, 'invalid_now_timestamp');
    return { ok: false, reason: 'invalid_now_timestamp' };
  }
  const now = options.now;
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

  let isTerminalSave = false;
  let terminalLockPersisted = false;
  let terminalLockError: string | null = null;

  const formatTerminalPrimaryFailure = (primaryReason: string): TrySaveGameResult => {
    if (!isTerminalSave) {
      setNamespaceFailureReason(keys.namespaceId, primaryReason);
      return { ok: false, reason: primaryReason };
    }
    const composed = terminalLockPersisted
      ? `primary_persist_failed_while_terminal_lock_preserved:${primaryReason}`
      : `terminal_lock_and_primary_persist_failed:lock=${terminalLockError ?? 'unknown'};primary=${primaryReason}`;
    setNamespaceFailureReason(keys.namespaceId, composed);
    return {
      ok: false,
      reason: composed,
      terminalLockPersisted,
      primaryPersisted: false,
    };
  };

  try {
    const nextSaveCount = (state.autoSaveMeta?.saveCount ?? 0) + 1;
    const toSave: GameState = structuredClone(state);
    // Stage XIII-IMPL-0: Block unsafe writeback if Volume 13 namespace is quarantined
    if (toSave.volume13?.quarantine?.blockUnsafeWriteback) {
      const reason = `v13_quarantined_refused_save:${toSave.volume13.quarantine.reason ?? 'unknown'}`;
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason };
    }
    if (isModEnabled(toSave, 'perfect_zhetian')) {
      snapshotModSaveBucket(toSave, 'perfect_zhetian', now);
    }
    toSave.version = CURRENT_SAVE_VERSION;
    toSave.lastSavedAt = now;
    toSave.autoSaveMeta = {
      lastAutoSavedAt: now,
      saveCount: nextSaveCount,
      lastResult: 'ok',
    };

    const nextAuth = ensureV12BadEndingAuthorityNormalized(toSave, now);
    if (nextAuth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
      const reason = `evidence_conflict_refused_save:${nextAuth.isolationReason ?? 'unknown'}`;
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason };
    }

    const protection = inspectBadEndingProtectionWithKeys(keys, now);
    if (protection.conflictDetected) {
      const reason = `existing_slot_conflict_refused_save:${protection.blockingReason ?? 'unknown'}`;
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason };
    }
    if (protection.badEndingDetected) {
      const sameBadEndingSave =
        (!protection.blockingSaveId || protection.blockingSaveId === toSave.saveId) &&
        nextAuth.lockedByBadEnding &&
        nextAuth.status === 'TERMINAL_LOCKED' &&
        Boolean(options.allowTerminalTransitionPersist);
      if (!sameBadEndingSave) {
        const reason = 'existing_slot_bad_ending_terminal_locked';
        setNamespaceFailureReason(keys.namespaceId, reason);
        return { ok: false, reason };
      }
    }

    isTerminalSave = nextAuth.lockedByBadEnding && nextAuth.status === 'TERMINAL_LOCKED';
    if (isTerminalSave) {
      // Priority 1: attempt dedicated terminalLock key first, but NEVER skip primary fallback if terminalLock write fails.
      const lockWriteRes = writeTerminalLockWithKeys(keys, toSave, now);
      terminalLockPersisted = lockWriteRes.ok;
      terminalLockError = lockWriteRes.ok ? null : lockWriteRes.reason;
    }

    const plainJson = serializeGameStateToJson(toSave);
    const nextPayload = encryptSavePayload(plainJson);

    // Verify generated payload is cleanly reversible before touching storage
    const selfCheck = inspectRawSavePayload(nextPayload, now);
    if (!selfCheck.ok) {
      return formatTerminalPrimaryFailure(`save_self_check_failed:${selfCheck.reason}`);
    }

    const prevRaw = storage.getItem(keys.primary);
    let backupUpdated = false;
    if (prevRaw !== null) {
      const prevInsp = inspectRawSavePayload(prevRaw, now);
      if (!prevInsp.ok && !options.allowOverwriteAbnormal) {
        return formatTerminalPrimaryFailure(
          `existing_save_${prevInsp.status.toLowerCase()}_refused_overwrite`
        );
      }
      if (prevInsp.ok && prevRaw !== nextPayload) {
        // Safe write protocol: persist rolling backup of prior valid save BEFORE overwriting primary
        try {
          storage.setItem(keys.backup, prevRaw);
          if (storage.getItem(keys.backup) !== prevRaw) {
            return formatTerminalPrimaryFailure('backup_readback_verification_failed');
          }
          backupUpdated = true;
        } catch (bakErr) {
          const reason =
            bakErr instanceof Error
              ? `backup_write_failed_aborted_primary_overwrite:${bakErr.message}`
              : 'backup_write_failed_aborted_primary_overwrite';
          return formatTerminalPrimaryFailure(reason);
        }
      }
    }

    const rollbackPrimary = () => {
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
    };

    storage.setItem(keys.primary, nextPayload);
    const readback = storage.getItem(keys.primary);
    if (readback !== nextPayload) {
      rollbackPrimary();
      return formatTerminalPrimaryFailure('primary_save_readback_verification_failed');
    }

    if (isTerminalSave) {
      // Re-run full decode + authoritative ending verification on primary readback before accepting terminal persistence
      const postPrimaryInsp = inspectRawSavePayload(readback, now);
      const postPrimaryAuth = postPrimaryInsp.ok
        ? ensureV12BadEndingAuthorityNormalized(structuredClone(postPrimaryInsp.state), now)
        : null;
      if (
        !postPrimaryInsp.ok ||
        postPrimaryInsp.state.saveId !== toSave.saveId ||
        !postPrimaryAuth ||
        !postPrimaryAuth.lockedByBadEnding ||
        postPrimaryAuth.status !== 'TERMINAL_LOCKED'
      ) {
        rollbackPrimary();
        return formatTerminalPrimaryFailure(
          postPrimaryInsp.ok
            ? 'primary_readback_authoritative_terminal_verification_failed'
            : `primary_readback_decode_failed:${postPrimaryInsp.reason}`
        );
      }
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
    if (isTerminalSave) {
      if (terminalLockPersisted) {
        return {
          ok: true,
          updatedLastSavedAt: now,
          backupUpdated,
          terminalLockPersisted: true,
          primaryPersisted: true,
        };
      }
      return {
        ok: true,
        updatedLastSavedAt: now,
        backupUpdated,
        terminalLockPersisted: false,
        primaryPersisted: true,
        fallbackUsed: 'primary',
        terminalLockError: terminalLockError ?? 'terminal_lock_write_failed',
      };
    }
    return { ok: true, updatedLastSavedAt: now, backupUpdated };
  } catch (err) {
    const reason =
      err instanceof PetXpPersistenceOverflowError
        ? err.message
        : err instanceof Error
          ? err.message
          : 'storage_write_failed';
    return formatTerminalPrimaryFailure(reason);
  }
}

export function trySaveGameToStorage(
  state: GameState,
  options: { allowOverwriteAbnormal?: boolean; slotId?: SaveSlotId; now: number }
): TrySaveGameResult {
  if (!options || !isValidNowTimestamp(options.now)) {
    return { ok: false, reason: 'invalid_now_timestamp' };
  }
  if (options.slotId) {
    return trySaveGameToSlot(options.slotId, state, {
      allowOverwriteAbnormal: options.allowOverwriteAbnormal,
      now: options.now,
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
    now: number;
    prevalidatedState?: GameState;
    requireIndexCommitOnSuccess?: boolean;
  }
): ProtectedResetResult {
  if (!options || !isValidNowTimestamp(options.now)) {
    return {
      ok: false,
      reason: 'invalid_now_timestamp',
      rolledBack: false,
      oldSavePreserved: true,
    };
  }
  const now = options.now;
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

  const protection = inspectBadEndingProtectionWithKeys(keys, now);
  if (protection.badEndingDetected || protection.conflictDetected) {
    return {
      ok: false,
      reason:
        protection.blockingReason ??
        'slot_protected_by_bad_ending_or_conflict',
      rolledBack: false,
      oldSavePreserved: true,
    };
  }
  if (options.mode === 'abandon_corrupted' && !protection.canAbandonCorrupted) {
    return {
      ok: false,
      reason: 'slot_has_v12_risk_abandon_corrupted_blocked',
      rolledBack: false,
      oldSavePreserved: true,
    };
  }

  const txId = `reset_tx_${now.toString(36)}`;
  activeResetTxByNamespace.set(keys.namespaceId, txId);

  try {
    const fresh = options.prevalidatedState
      ? structuredClone(options.prevalidatedState)
      : createInitialGameState(options.newPlayerName, { now });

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

    const freshAuth = ensureV12BadEndingAuthorityNormalized(fresh, now);
    if (freshAuth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
      return {
        ok: false,
        reason: `incoming_state_evidence_conflict:${freshAuth.isolationReason ?? 'unknown'}`,
        rolledBack: false,
        oldSavePreserved: true,
      };
    }

    let nextPayload: string;
    try {
      const toSave: GameState = structuredClone(fresh);
      const preserveLockedModBucket =
        freshAuth.isGlobalReadOnly && Boolean(toSave.modSaves?.perfect_zhetian?.volume12);
      if (isModEnabled(toSave, 'perfect_zhetian') && !preserveLockedModBucket) {
        snapshotModSaveBucket(toSave, 'perfect_zhetian', now);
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

    const preCheck = inspectRawSavePayload(nextPayload, now);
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
    const prevPrimaryValid = prevPrimary !== null ? inspectRawSavePayload(prevPrimary, now).ok : false;
    const prevBackupValid = prevBackup !== null ? inspectRawSavePayload(prevBackup, now).ok : false;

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

      const verified = inspectRawSavePayload(readback, now);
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

      // If imported/reset state itself contains valid bad ending, write terminalLock too
      if (freshAuth.lockedByBadEnding && freshAuth.status === 'TERMINAL_LOCKED') {
        const lockRes = writeTerminalLockWithKeys(keys, verified.state, now);
        if (!lockRes.ok) {
          const rolledBack = rollbackAll();
          return {
            ok: false,
            reason: `terminal_lock_write_failed:${lockRes.reason}`,
            rolledBack,
            oldSavePreserved: rolledBack || prevPrimaryValid || prevBackupValid,
          };
        }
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
        const indexStatus: SaveLoadStatus =
          freshAuth.lockedByBadEnding && freshAuth.status === 'TERMINAL_LOCKED'
            ? 'TERMINAL_LOCKED_WITH_STATE'
            : 'VALID';
        const indexRes = syncSingleSlotInIndex(
          storage,
          keys.slotId,
          {
            state: verified.state,
            storageHealth: indexStatus,
            lastActiveSlotId: keys.slotId,
            lastPlayedAt: now,
          },
          now
        );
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
  now: number;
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
  if (!context || !isValidNowTimestamp(context.now)) {
    const reason = 'guard_blocked_invalid_now_timestamp';
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
  }
  const now = context.now;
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

  // Evaluate incoming state's V12 terminal authority BEFORE checking loadStatus so first-time
  // or retried terminal transitions can persist while routine auto-saves on locked states stay blocked.
  const stateAuth = ensureV12BadEndingAuthorityNormalized(state, now);
  if (stateAuth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
    const reason = `guard_blocked_evidence_conflict:${stateAuth.isolationReason ?? 'unknown'}`;
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
  }

  const protection = inspectBadEndingProtectionWithKeys(keys, now);
  if (protection.conflictDetected) {
    const reason = `guard_blocked_existing_slot_conflict:${protection.blockingReason ?? 'unknown'}`;
    setNamespaceFailureReason(keys.namespaceId, reason);
    return { ok: false, reason, blockedByGuard: true };
  }

  let allowTerminalTransitionPersist = false;
  if (stateAuth.lockedByBadEnding && stateAuth.status === 'TERMINAL_LOCKED') {
    // Allow first-time terminal persist OR persisting when disk hasn't recorded terminal state yet
    const alreadyPersistedSameSave =
      protection.badEndingDetected &&
      (!protection.blockingSaveId || protection.blockingSaveId === state.saveId);
    if (alreadyPersistedSameSave && context.loadStatus === 'TERMINAL_LOCKED_WITH_STATE') {
      const reason = 'guard_blocked_terminal_locked_read_only';
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason, blockedByGuard: true };
    }
    if (
      context.loadStatus !== 'VALID' &&
      context.loadStatus !== 'NEW_INITIALIZED' &&
      context.loadStatus !== 'TERMINAL_LOCKED_WITH_STATE'
    ) {
      const reason = `guard_blocked_abnormal_save_status:${context.loadStatus}`;
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason, blockedByGuard: true };
    }
    allowTerminalTransitionPersist = true;
  } else {
    if (protection.badEndingDetected) {
      const reason = 'guard_blocked_existing_slot_terminal_locked';
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason, blockedByGuard: true };
    }
    if (context.loadStatus !== 'VALID' && context.loadStatus !== 'NEW_INITIALIZED') {
      const reason = `guard_blocked_abnormal_save_status:${context.loadStatus}`;
      setNamespaceFailureReason(keys.namespaceId, reason);
      return { ok: false, reason, blockedByGuard: true };
    }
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

  const res = trySaveGameWithKeys(keys, state, {
    allowOverwriteAbnormal: context.allowSaveIdChange,
    allowTerminalTransitionPersist,
    now,
  });
  if (!res.ok) {
    return {
      ok: false,
      reason: res.reason,
      blockedByGuard: false,
      ...(res.terminalLockPersisted !== undefined ? { terminalLockPersisted: res.terminalLockPersisted } : {}),
      ...(res.primaryPersisted !== undefined ? { primaryPersisted: res.primaryPersisted } : {}),
    };
  }
  return {
    ok: true,
    updatedLastSavedAt: res.updatedLastSavedAt,
    backupUpdated: res.backupUpdated,
    ...(res.terminalLockPersisted !== undefined ? { terminalLockPersisted: res.terminalLockPersisted } : {}),
    ...(res.primaryPersisted !== undefined ? { primaryPersisted: res.primaryPersisted } : {}),
    ...(res.fallbackUsed ? { fallbackUsed: res.fallbackUsed } : {}),
    ...(res.terminalLockError ? { terminalLockError: res.terminalLockError } : {}),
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

export function saveGameToStorage(state: GameState, now: number): boolean {
  return trySaveGameToStorage(state, { now }).ok;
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

export function loadGameFromStorage(
  now: number
): { state: GameState; elapsedSec: number } | null {
  try {
    if (!isValidNowTimestamp(now)) return null;
    const res = inspectAndLoadSaveFromStorage(now);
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

  if (
    (inspection.status === 'VALID' || inspection.status === 'TERMINAL_LOCKED_WITH_STATE') &&
    inspection.state
  ) {
    const st = inspection.state;
    const v12Touch = didStateTouchV12(st);
    const v12Water = Math.max(
      existingMeta?.v12CorruptionWatermark ?? 0,
      typeof st.volume12?.v12Corruption === 'number' && Number.isFinite(st.volume12.v12Corruption)
        ? st.volume12.v12Corruption
        : 0
    );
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
      storageHealth: inspection.status,
      migrationStatus,
      badEndingLocked: inspection.status === 'TERMINAL_LOCKED_WITH_STATE' || Boolean(existingMeta?.badEndingLocked),
      v12Touched: v12Touch || Boolean(existingMeta?.v12Touched),
      v12CorruptionWatermark: v12Water,
    };
  }

  if (inspection.status === 'MISSING') {
    return createEmptySlotMeta(slotId, migrationStatus);
  }

  // Abnormal or RECOVERY_REQUIRED or TERMINAL_LOCKED_NO_RECOVERABLE_STATE or EVIDENCE_CONFLICT_OR_UNVERIFIABLE: NEVER treat as empty!
  const backupSt = inspection.backup.state ?? inspection.state ?? undefined;
  const tlRec = inspection.terminalLockRecord;
  return {
    slotId,
    slotIndex,
    occupied: true,
    saveId: tlRec?.saveId ?? backupSt?.saveId ?? existingMeta?.saveId ?? null,
    createdAt: backupSt?.createdAt ?? existingMeta?.createdAt ?? null,
    lastSavedAt: backupSt?.lastSavedAt ?? existingMeta?.lastSavedAt ?? null,
    lastPlayedAt: existingMeta?.lastPlayedAt ?? null,
    saveVersion: inspection.detectedVersion ?? backupSt?.version ?? existingMeta?.saveVersion ?? null,
    displayName: tlRec?.playerName ?? backupSt?.playerName ?? existingMeta?.displayName ?? null,
    realmIndex: tlRec?.realmIndex ?? backupSt?.realmIndex ?? existingMeta?.realmIndex ?? null,
    playerLevel: backupSt?.level ?? existingMeta?.playerLevel ?? null,
    storageHealth: inspection.status,
    migrationStatus,
    badEndingLocked:
      Boolean(inspection.protection?.badEndingDetected) ||
      inspection.status === 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE' ||
      Boolean(existingMeta?.badEndingLocked),
    v12Touched:
      Boolean(inspection.hasV12Risk) ||
      Boolean(inspection.protection?.hasV12Risk) ||
      Boolean(existingMeta?.v12Touched),
    v12CorruptionWatermark: existingMeta?.v12CorruptionWatermark ?? 0,
  };
}

function buildReconciledIndexFromStorage(
  storage: Storage,
  existingIndex: SaveSlotsIndexRecord | null,
  now: number,
  overrides?: {
    legacyMigration?: SaveSlotsIndexRecord['legacyMigration'];
    lastActiveSlotId?: SaveSlotId | null;
    slotMetaPatches?: Partial<Record<SaveSlotId, Partial<SaveSlotMeta>>>;
  }
): SaveSlotsIndexRecord {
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
  },
  now: number
): { ok: true } | { ok: false; reason: string } {
  const existing = readSaveSlotsIndex(storage);
  const insp = inspectAndLoadSaveWithKeys(getSlotStorageKeys(slotId), now);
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
    updatedMeta.storageHealth = patch.storageHealth ?? insp.status;
    updatedMeta.badEndingLocked =
      updatedMeta.badEndingLocked ||
      patch.storageHealth === 'TERMINAL_LOCKED_WITH_STATE' ||
      (patch.state.volume12?.endingReached === 'corruption_ending' &&
        Boolean(patch.state.volume12?.endingLocked));
    updatedMeta.v12Touched = updatedMeta.v12Touched || didStateTouchV12(patch.state);
    if (
      typeof patch.state.volume12?.v12Corruption === 'number' &&
      Number.isFinite(patch.state.volume12.v12Corruption)
    ) {
      updatedMeta.v12CorruptionWatermark = Math.max(
        updatedMeta.v12CorruptionWatermark ?? 0,
        patch.state.volume12.v12Corruption
      );
    }
  }
  if (patch.lastPlayedAt !== undefined) {
    updatedMeta.lastPlayedAt = patch.lastPlayedAt;
  }

  const nextIndex = buildReconciledIndexFromStorage(storage, existing, now, {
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
    storage.getItem(keys.resetTx) !== null ||
    storage.getItem(keys.terminalLock) !== null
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
    s1Keys.terminalLock,
    LEGACY_MIGRATION_TX_KEY,
  ]) {
    try {
      storage.removeItem(k);
    } catch {
      // ignore cleanup error
    }
  }
}

export function migrateLegacySingleSaveToSlot1(now: number): {
  ok: boolean;
  migrated: boolean;
  status: LegacyMigrationOverallStatus;
  errorReason: string | null;
} {
  if (!isValidNowTimestamp(now)) {
    return {
      ok: false,
      migrated: false,
      status: 'failed',
      errorReason: 'invalid_now_timestamp',
    };
  }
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

    // 1) Strict idempotency FIRST: once index committed completed_*, stale LEGACY_MIGRATION_TX_KEY must NEVER roll back or re-migrate slot_1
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
        const s1BakInsp = inspectSaveBackupWithKeys(s1Keys, now);
        if (
          pendingTx.sourceKind === 'valid_primary' &&
          (s1Insp.status === 'VALID' || s1Insp.status === 'TERMINAL_LOCKED_WITH_STATE') &&
          s1Insp.state &&
          s1Insp.state.saveId === pendingTx.targetSaveId &&
          s1BakInsp.valid
        ) {
          // Migration payload & backup already verified; finish committing index & clear tx
          const reconciled = buildReconciledIndexFromStorage(storage, existingIndex, now, {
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
        // Identity guard: never wipe slot_1 if it already holds a valid or terminal-locked save with a distinct saveId
        if (
          (s1Insp.status === 'VALID' || s1Insp.status === 'TERMINAL_LOCKED_WITH_STATE') &&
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
        s1Insp.status === 'VALID' || s1Insp.status === 'TERMINAL_LOCKED_WITH_STATE'
          ? 'completed_migrated'
          : 'completed_abnormal';
      const reconciled = buildReconciledIndexFromStorage(storage, existingIndex, now, {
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
            migrationStatus:
              s1Insp.status === 'VALID' || s1Insp.status === 'TERMINAL_LOCKED_WITH_STATE'
                ? 'migrated'
                : 'migrated_abnormal',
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
    const legacyTerminalLock = storage.getItem(LEGACY_SINGLE_SAVE_KEYS.terminalLock);

    const hasAnyLegacy =
      legacyPrimary !== null ||
      legacyBackup !== null ||
      legacyPreRecovery !== null ||
      legacyResetArchive !== null ||
      legacyResetTx !== null ||
      legacyTerminalLock !== null;

    if (!hasAnyLegacy) {
      const emptyIndex = buildReconciledIndexFromStorage(storage, existingIndex, now, {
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

    // Case A: Valid or terminally-locked legacy save -> migrate cleanly to slot_1 preserving bad ending locks
    if (
      (legacyInspection.status === 'VALID' ||
        legacyInspection.status === 'TERMINAL_LOCKED_WITH_STATE') &&
      legacyInspection.state
    ) {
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
        snapshotModSaveBucket(migratedState, 'perfect_zhetian', now);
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

      const selfCheck = inspectRawSavePayload(slot1PrimaryPayload, now);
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

      const txId = `mig_tx_${now.toString(36)}`;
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
        const primaryReinsp = inspectRawSavePayload(primaryReadback, now);
        if (!primaryReinsp.ok || primaryReinsp.state.saveId !== migratedState.saveId) {
          rollbackSlot1MigrationArtifacts(storage);
          return {
            ok: false,
            migrated: false,
            status: 'failed',
            errorReason: 'migration_slot1_primary_verify_failed',
          };
        }

        if (legacyInspection.status === 'TERMINAL_LOCKED_WITH_STATE') {
          const lockRes = writeTerminalLockWithKeys(s1Keys, migratedState, now);
          if (!lockRes.ok) {
            rollbackSlot1MigrationArtifacts(storage);
            return {
              ok: false,
              migrated: false,
              status: 'failed',
              errorReason: `migration_terminal_lock_failed:${lockRes.reason}`,
            };
          }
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

        const nextIndex = buildReconciledIndexFromStorage(storage, existingIndex, now, {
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

    // Case B: Abnormal / RECOVERY_REQUIRED / CONFLICT legacy save -> copy raw artifacts verbatim to slot_1 and lock slot_1
    const txId = `mig_tx_${now.toString(36)}`;
    const txAbn: LegacyMigrationTransactionRecord = {
      txId,
      phase: 'STARTED',
      startedAt: now,
      targetSlotId: 'slot_1',
      targetSaveId: legacyInspection.backup.state?.saveId ?? legacyInspection.terminalLockRecord?.saveId ?? null,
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
        [s1Keys.terminalLock, legacyTerminalLock],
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

      const abnIndex = buildReconciledIndexFromStorage(storage, existingIndex, now, {
        lastActiveSlotId: 'slot_1',
        legacyMigration: {
          status: 'completed_abnormal',
          startedAt: now,
          completedAt: now,
          sourceKey: SAVE_STORAGE_KEY,
          migratedSlotId: 'slot_1',
          migratedSaveId:
            legacyInspection.backup.state?.saveId ??
            legacyInspection.terminalLockRecord?.saveId ??
            null,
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

export function listSaveSlots(now: number): SaveSlotInspectionEntry[] {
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

export function initializeSaveSlotSystem(now: number): SaveSlotSystemInitResult {
  if (!isValidNowTimestamp(now)) {
    const slots = listSaveSlots(now);
    return {
      ok: false,
      migratedFromLegacy: false,
      legacyMigrationStatus: 'failed',
      migrationError: 'invalid_now_timestamp',
      slots,
      lastActiveSlotId: null,
    };
  }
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
  now: number
): LoadSaveSlotResult {
  if (!isValidNowTimestamp(now)) {
    const fallbackInsp = inspectAndLoadSaveWithKeys(getSlotStorageKeys('slot_1'), now);
    return {
      ok: false,
      kind: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      reason: '系统时钟参数非法，已拒绝加载存档槽位。',
      diagnosticPayload: JSON.stringify({ error: 'invalid_now_timestamp', slotId }, null, 2),
      inspection: fallbackInsp,
    };
  }
  if (!isValidSaveSlotId(slotId)) {
    const fallbackInsp = inspectAndLoadSaveWithKeys(getSlotStorageKeys('slot_1'), now);
    return {
      ok: false,
      kind: 'CORRUPTED_UNRECOVERABLE',
      status: 'CORRUPTED',
      reason: 'invalid_slot_id',
      hasV12Risk: false,
      inspection: fallbackInsp,
    };
  }
  const inspection = inspectSaveSlot(slotId, now);

  if (inspection.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE') {
    return {
      ok: false,
      kind: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      status: 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE',
      reason:
        inspection.errorReason ??
        '槽位终局证据存在冲突或不可验证，已隔离为全局只读状态。',
      state: inspection.state,
      diagnosticPayload:
        inspection.diagnosticPayload ??
        inspection.protection?.diagnosticPayload ??
        JSON.stringify({ status: inspection.status, slotId, error: inspection.errorReason }, null, 2),
      inspection,
    };
  }

  if (inspection.status === 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE') {
    return {
      ok: false,
      kind: 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE',
      status: 'TERMINAL_LOCKED_NO_RECOVERABLE_STATE',
      reason:
        inspection.errorReason ??
        '原存档正文缺失或已损坏，但坏结局终局锁仍然有效，禁止恢复或重置该槽位。',
      terminalLockRecord: inspection.terminalLockRecord!,
      canExportDiagnosticEvidence: true,
      inspection,
    };
  }

  if (inspection.status === 'TERMINAL_LOCKED_WITH_STATE' && inspection.state) {
    const storage = getStorageOrNull();
    if (storage) {
      try {
        syncSingleSlotInIndex(
          storage,
          slotId,
          {
            state: inspection.state,
            storageHealth: 'TERMINAL_LOCKED_WITH_STATE',
            lastActiveSlotId: slotId,
            lastPlayedAt: now,
          },
          now
        );
      } catch {
        // non-fatal
      }
    }
    return {
      ok: true,
      kind: 'TERMINAL_LOCKED_WITH_STATE',
      state: inspection.state,
      elapsedSec: 0,
      terminalPersisted: true,
      inspection,
    };
  }

  if (inspection.status === 'RECOVERY_REQUIRED') {
    return {
      ok: false,
      kind: 'RECOVERY_REQUIRED',
      status: 'RECOVERY_REQUIRED',
      reason: inspection.errorReason ?? '主存档已缺失，请先从备份恢复。',
      canInPlaceRecover: Boolean(inspection.canInPlaceRecover),
      canRecoverToEmptySlot: Boolean(inspection.canRecoverToEmptySlot),
      inspection,
    };
  }

  if (inspection.status !== 'VALID' || !inspection.state) {
    return {
      ok: false,
      kind: 'CORRUPTED_UNRECOVERABLE',
      status: inspection.status,
      reason:
        inspection.status === 'MISSING'
          ? '该存档槽位为空槽位，请先新建存档。'
          : (inspection.errorReason ?? `存档状态异常：${inspection.status}`),
      hasV12Risk: Boolean(inspection.hasV12Risk),
      inspection,
    };
  }

  const storage = getStorageOrNull();
  if (storage) {
    try {
      syncSingleSlotInIndex(
        storage,
        slotId,
        {
          state: inspection.state,
          storageHealth: 'VALID',
          lastActiveSlotId: slotId,
          lastPlayedAt: now,
        },
        now
      );
    } catch {
      // non-fatal index refresh on load
    }
  }
  return {
    ok: true,
    kind: 'PLAYABLE',
    state: inspection.state,
    elapsedSec: inspection.elapsedSec,
    inspection,
  };
}

export function createNewSaveInSlot(
  slotId: SaveSlotId,
  options: { playerName: string; now: number }
): ProtectedResetResult {
  if (!isValidSaveSlotId(slotId)) {
    return {
      ok: false,
      reason: 'invalid_slot_id',
      rolledBack: false,
      oldSavePreserved: true,
    };
  }
  if (!options || !isValidNowTimestamp(options.now)) {
    return {
      ok: false,
      reason: 'invalid_now_timestamp',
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
  const current = inspectSaveSlot(slotId, options.now);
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
        current.status === 'VALID' || current.status === 'TERMINAL_LOCKED_WITH_STATE'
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
  options: {
    allowOverwriteAbnormal?: boolean;
    allowTerminalTransitionPersist?: boolean;
    now: number;
  }
): TrySaveGameResult {
  if (!isValidSaveSlotId(slotId)) {
    return { ok: false, reason: 'invalid_slot_id' };
  }
  if (!options || !isValidNowTimestamp(options.now)) {
    return { ok: false, reason: 'invalid_now_timestamp' };
  }
  const keys = getSlotStorageKeys(slotId);
  const res = trySaveGameWithKeys(keys, state, options);
  if (res.ok) {
    const storage = getStorageOrNull();
    if (storage) {
      try {
        const savedAuth = ensureV12BadEndingAuthorityNormalized(structuredClone(state), options.now);
        syncSingleSlotInIndex(
          storage,
          slotId,
          {
            state: { ...state, lastSavedAt: res.updatedLastSavedAt },
            storageHealth:
              savedAuth.lockedByBadEnding && savedAuth.status === 'TERMINAL_LOCKED'
                ? 'TERMINAL_LOCKED_WITH_STATE'
                : 'VALID',
            lastActiveSlotId: slotId,
          },
          options.now
        );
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
  if (!context || !isValidNowTimestamp(context.now)) {
    return { ok: false, reason: 'guard_blocked_invalid_now_timestamp', blockedByGuard: true };
  }
  const keys = getSlotStorageKeys(slotId);
  const res = guardedSaveGameWithKeys(keys, state, { ...context, slotId });
  if (res.ok) {
    const storage = getStorageOrNull();
    if (storage) {
      try {
        const savedAuth = ensureV12BadEndingAuthorityNormalized(structuredClone(state), context.now);
        syncSingleSlotInIndex(
          storage,
          slotId,
          {
            state: { ...state, lastSavedAt: res.updatedLastSavedAt },
            storageHealth:
              savedAuth.lockedByBadEnding && savedAuth.status === 'TERMINAL_LOCKED'
                ? 'TERMINAL_LOCKED_WITH_STATE'
                : 'VALID',
            lastActiveSlotId: slotId,
          },
          context.now
        );
      } catch {
        // non-fatal
      }
    }
  }
  return res;
}

export function recoverSaveSlotFromBackup(
  slotId: SaveSlotId,
  now: number
): RecoverBackupResult {
  if (!isValidSaveSlotId(slotId)) {
    return { ok: false, reason: '无效的存档槽位标识。' };
  }
  if (!isValidNowTimestamp(now)) {
    return { ok: false, reason: '系统时钟参数非法，已拒绝执行槽位恢复。' };
  }
  const res = recoverSaveFromBackupWithKeys(getSlotStorageKeys(slotId), now);
  if (res.ok) {
    const storage = getStorageOrNull();
    if (storage) {
      try {
        syncSingleSlotInIndex(
          storage,
          slotId,
          {
            state: res.state,
            storageHealth: 'VALID',
            lastActiveSlotId: slotId,
          },
          now
        );
      } catch {
        // non-fatal
      }
    }
  }
  return res;
}

export function recoverSaveSlotBackupIntoEmptySlot(
  srcSlotId: SaveSlotId,
  targetEmptySlotId: SaveSlotId,
  now: number
):
  | { ok: true; state: GameState; targetSlotId: SaveSlotId; message: string }
  | { ok: false; reason: string } {
  if (!isValidSaveSlotId(srcSlotId) || !isValidSaveSlotId(targetEmptySlotId)) {
    return { ok: false, reason: '无效的源槽位或目标槽位标识。' };
  }
  if (srcSlotId === targetEmptySlotId) {
    return { ok: false, reason: '禁止在原损坏槽位执行“空槽位恢复”，请选择一个完全空的独立槽位。' };
  }
  if (!isValidNowTimestamp(now)) {
    return { ok: false, reason: '系统时钟参数非法，已拒绝执行空槽位备份恢复。' };
  }
  const storage = getStorageOrNull();
  if (!storage) {
    return { ok: false, reason: '本地存储不可用。' };
  }

  const srcProtection = inspectSlotBadEndingProtection(srcSlotId, now);
  if (srcProtection.badEndingDetected || srcProtection.conflictDetected) {
    return {
      ok: false,
      reason:
        srcProtection.blockingReason ??
        '源槽位存在第十二卷坏结局终局锁或证据冲突，禁止恢复。',
    };
  }
  const srcBackup = inspectSaveSlotBackup(srcSlotId, now);
  if (!srcBackup.exists || !srcBackup.valid || !srcBackup.state) {
    return { ok: false, reason: '源槽位不存在完整有效的备份可供恢复。' };
  }
  const backupAuth = ensureV12BadEndingAuthorityNormalized(structuredClone(srcBackup.state), now);
  if (
    (backupAuth.lockedByBadEnding && backupAuth.status === 'TERMINAL_LOCKED') ||
    backupAuth.status === 'EVIDENCE_CONFLICT_OR_UNVERIFIABLE'
  ) {
    return { ok: false, reason: '源槽位备份本身含坏结局或冲突证据，禁止恢复。' };
  }

  const targetInsp = inspectSaveSlot(targetEmptySlotId, now);
  if (
    targetInsp.status !== 'MISSING' ||
    targetInsp.rawDataPresent ||
    targetInsp.backup.exists ||
    targetInsp.interruptedResetTx ||
    hasAnySlotStorageArtifacts(storage, targetEmptySlotId)
  ) {
    return { ok: false, reason: `目标槽位 ${targetEmptySlotId} 非空，仅允许恢复至完全空槽位。` };
  }

  const recoveredState = structuredClone(srcBackup.state);
  recoveredState.saveId = createUniqueSaveId();
  recoveredState.lastSavedAt = now;

  const txRes = performProtectedResetTransactionWithKeys(
    getSlotStorageKeys(targetEmptySlotId),
    {
      newPlayerName: recoveredState.playerName,
      mode: 'start_new',
      now,
      prevalidatedState: recoveredState,
      requireIndexCommitOnSuccess: true,
    }
  );
  if (!txRes.ok) {
    return { ok: false, reason: `写入目标空槽位失败：${txRes.reason}` };
  }
  return {
    ok: true,
    state: txRes.state,
    targetSlotId: targetEmptySlotId,
    message: `已将原槽位干净备份作为独立新档恢复至槽位 ${getSaveSlotIndex(targetEmptySlotId)}，原槽位数据保留未动。`,
  };
}

export function performProtectedSlotResetTransaction(
  slotId: SaveSlotId,
  options: {
    newPlayerName: string;
    mode: ResetTransactionMode;
    now: number;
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
  if (!options || !isValidNowTimestamp(options.now)) {
    return {
      ok: false,
      reason: 'invalid_now_timestamp',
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
  options: {
    confirmOverwrite?: boolean;
    expectedExistingSaveId?: string | null;
    now: number;
  }
):
  | { ok: true; state: GameState; updatedLastSavedAt: number; reassignedSaveId: boolean }
  | { ok: false; reason: string } {
  if (!isValidSaveSlotId(slotId)) {
    return { ok: false, reason: '目标存档槽位无效。' };
  }
  if (!options || !isValidNowTimestamp(options.now)) {
    return { ok: false, reason: '系统时钟参数非法，已拒绝导入存档。' };
  }
  const now = options.now;
  const imp = importEncryptedSave(raw, now);
  if (!imp.ok) {
    return { ok: false, reason: imp.reason };
  }

  const protection = inspectSlotBadEndingProtection(slotId, now);
  if (protection.badEndingDetected || protection.conflictDetected) {
    return {
      ok: false,
      reason:
        protection.blockingReason ??
        '当前槽位已锁入坏结局或处于证据冲突隔离态，禁止导入覆盖该槽位；可导入到其他空槽位或正常槽位。',
    };
  }

  const currentSlot = inspectSaveSlot(slotId, now);
  const isOccupied =
    currentSlot.status !== 'MISSING' ||
    currentSlot.rawDataPresent ||
    currentSlot.backup.exists ||
    Boolean(currentSlot.interruptedResetTx);

  if (isOccupied && !options.confirmOverwrite) {
    return {
      ok: false,
      reason: '目标槽位已有存档数据，必须二次确认后方可导入覆盖。',
    };
  }
  if (
    currentSlot.status === 'VALID' &&
    currentSlot.state &&
    options.expectedExistingSaveId &&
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
  const allSlots = listSaveSlots(now);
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

  if (mode === 'abandon_corrupted' && !protection.canAbandonCorrupted) {
    return {
      ok: false,
      reason: '目标异常槽位存在第十二卷风险或终局锁，禁止通过覆盖/放弃清理导入该槽位。',
    };
  }

  const txRes = performProtectedResetTransactionWithKeys(getSlotStorageKeys(slotId), {
    newPlayerName: importedState.playerName,
    mode,
    now,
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
export function exportEncryptedSave(state: GameState, now: number): string {
  if (!isValidNowTimestamp(now)) {
    throw new TypeError('exportEncryptedSave: invalid_now_timestamp');
  }
  const check = validatePetXpPersistence(state.pets?.owned, 'exportEncryptedSave');
  if (!check.ok) {
    throw new PetXpPersistenceOverflowError(
      check.overflowPets[0]?.rawRepresentation ?? 'unknown',
      undefined,
      'exportEncryptedSave'
    );
  }
  const cloned = structuredClone(state);
  const exportAuth = ensureV12BadEndingAuthorityNormalized(structuredClone(cloned), now);
  if (exportAuth.isGlobalReadOnly) {
    // R3-D: Locked save export is strictly read-only — do not mutate lastSavedAt or modSaves bucket.
    const plainJson = serializeGameStateToJson(cloned);
    return encryptSavePayload(plainJson);
  }
  if (isModEnabled(cloned, 'perfect_zhetian')) {
    snapshotModSaveBucket(cloned, 'perfect_zhetian', now);
  }
  const plainJson = serializeGameStateToJson({
    ...cloned,
    version: CURRENT_SAVE_VERSION,
    lastSavedAt: now,
  });
  return encryptSavePayload(plainJson);
}

export function exportEncryptedSaveDetailed(
  state: GameState,
  now: number
): { ok: true; token: string } | { ok: false; reason: string } {
  try {
    return { ok: true, token: exportEncryptedSave(state, now) };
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
export function exportSaveJson(state: GameState, now: number): string {
  return exportEncryptedSave(state, now);
}

/**
 * Strictly imports an encrypted WDCS1 save token from user input.
 * Rejects plaintext JSON and any tampered/corrupted ciphertext.
 */
export function importEncryptedSave(
  raw: string,
  now: number
): { ok: true; state: GameState } | { ok: false; reason: string } {
  if (!isValidNowTimestamp(now)) {
    return { ok: false, reason: '系统时钟参数非法，已拒绝导入存档。' };
  }
  const dec = decryptSavePayload(raw);
  if (!dec.ok) {
    return dec;
  }
  const detailed = parsePlainSaveJsonDetailed(dec.plainJson, now);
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
export function parseSaveJson(raw: string, now: number): GameState | null {
  if (!isValidNowTimestamp(now)) return null;
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (isEncryptedSaveToken(trimmed)) {
    const dec = decryptSavePayload(trimmed);
    if (!dec.ok) return null;
    const res = parsePlainSaveJsonDetailed(dec.plainJson, now);
    return res.ok ? res.state : null;
  }
  const res = parsePlainSaveJsonDetailed(trimmed, now);
  return res.ok ? res.state : null;
}

function parsePlainSaveJson(raw: string, now: number): GameState | null {
  if (!isValidNowTimestamp(now)) return null;
  const res = parsePlainSaveJsonDetailed(raw, now);
  return res.ok ? res.state : null;
}
