import { EXPLORATION_NODE_MAP, EXPLORATION_NODES } from '../data/explorationData';
import {
  VOLUME11_KEY_EVENTS,
  XI_ALL_CLUE_COMPARES,
  XI_COORDINATE_RESULT_ID,
  XI_M17_MAP_ID,
  XI_PROJECTION_BOSS_ID,
} from '../data/aboveHeavensSystemsData';
import { ITEMS } from '../data/items';
import { MAPS, MONSTERS, NPCS } from '../data/maps';
import { ACHIEVEMENTS, PETS, QUESTS, SECTS, TECHNIQUES } from '../data/techniques';
import {
  CombatLogEntry,
  GameState,
  MapDefinition,
  MapUnlockBranchCondition,
  MonsterDefinition,
  PetInstance,
  PetXpMigrationRecord,
  QuestDefinition,
} from '../types';
import { addItemToInventory, createUid, getItemCount } from './inventorySystem';
import { getDisplayMap, isModEnabled, isTechniqueActive } from './modSystem';
import { countXiCivilizationsAtLeastTier, isSafePlainObject } from './aboveHeavensSystem';
import {
  checkGlobalStateMutationAllowed,
  checkV12OperationAuthority,
  ensureVolume12State,
  grantUniqueV12Relic,
  settleV12QuestRewards,
  syncVolume12Progress,
} from './volume12System';
import {
  VOLUME12_C03_RUNTIME_NEW_NODES,
  VOLUME12_C03_RUNTIME_SIDE_QUESTS,
  VOLUME12_C03_SIDE_QUEST_MAP,
  getV12C03RuntimeNodeDef,
  getV12C03RuntimeSideQuestDef,
  grantUniqueV12C03Relic,
  tryTriggerV12C03RewardSettlement,
} from './volume12Content03System';
import {
  VOLUME12_C04_RUNTIME_NEW_NODES,
  VOLUME12_C04_RUNTIME_SIDE_QUESTS,
  VOLUME12_C04_SIDE_QUEST_MAP,
  VOLUME12_C04_VALID_PREP_FLAG_SET,
  getV12C04RuntimeSideQuestDef,
  grantUniqueV12C04Relic,
  tryTriggerV12C04RewardSettlement,
} from './volume12Content04System';
import {
  addPetXp,
  comparePetXp,
  CURRENT_PET_XP_FORMAT_VERSION,
  deserializePetXp,
  deserializePetXpDetailed,
  EXACT_PET_XP_SPAN_LIMIT,
  formatPetXpCompact,
  getPetCumulativeXpBigInt,
  getPetCumulativeXpBigIntByBigIntLevel,
  getPetLevelFromTotalXpBigInt,
  getPetXpAnomalyLog,
  getPetXpBigInt,
  getPetXpProgressBigInt,
  inspectPetLevelDomain,
  MAX_COMPUTABLE_PET_LEVEL,
  MAX_PET_XP_BIGINT,
  MAX_SAFE_COMPUTABLE_PET_LEVEL,
  PET_XP_SCHEME_B_PARAMS,
  PetLevelDomainOverflowError,
  PetXpPersistenceOverflowError,
  PetXpRewardResolution,
  PetXpRewardRuleType,
  PetXpRewardSourceType,
  recordPetXpAnomaly,
  resolvePetXpReward,
  serializePetXp,
  setPetXpBigInt,
  solvePetLevelUpBigInt,
  subtractPetXp,
  toPetXpMigrationRecord,
  validatePetOwnedLevelsPersistence,
  validatePetXpPersistence,
  xpBetweenPetLevelsBigInt,
  xpForPetLevelBigInt,
} from './petXpSystem';
import { syncAllWorldLore } from './characterAppearanceSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { computeBatchPlayerLevelUp } from './skillSystem';
import { computeDerivedStats, getUnlockedTechniqueSlots, grantUnspentAttrPoints } from './statsSystem';

export {
  addPetXp,
  comparePetXp,
  CURRENT_PET_XP_FORMAT_VERSION,
  deserializePetXp,
  deserializePetXpDetailed,
  EXACT_PET_XP_SPAN_LIMIT,
  formatPetXpCompact,
  getPetCumulativeXpBigInt,
  getPetCumulativeXpBigIntByBigIntLevel,
  getPetLevelFromTotalXpBigInt,
  getPetXpAnomalyLog,
  getPetXpBigInt,
  getPetXpProgressBigInt,
  inspectPetLevelDomain,
  MAX_COMPUTABLE_PET_LEVEL,
  MAX_PET_XP_BIGINT,
  MAX_SAFE_COMPUTABLE_PET_LEVEL,
  PET_XP_SCHEME_B_PARAMS,
  PetLevelDomainOverflowError,
  PetXpPersistenceOverflowError,
  resolvePetXpReward,
  serializePetXp,
  setPetXpBigInt,
  solvePetLevelUpBigInt,
  subtractPetXp,
  validatePetOwnedLevelsPersistence,
  validatePetXpPersistence,
  xpBetweenPetLevelsBigInt,
  xpForPetLevelBigInt,
};
export type { PetXpRewardResolution, PetXpRewardRuleType, PetXpRewardSourceType };

export function appendLog(
  state: GameState,
  category: CombatLogEntry['category'],
  message: string,
  highlight?: CombatLogEntry['highlight'],
  now?: number
): void {
  const pickTs = (candidate: unknown): number | null =>
    typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0 ? candidate : null;
  const ts =
    pickTs(now) ??
    pickTs(state.volume12?.v12CorruptionLastSettledAt) ??
    pickTs(state.offlineMeta?.lastSettledAt) ??
    pickTs(state.lastSavedAt) ??
    pickTs(state.createdAt) ??
    Date.now();
  state.logs.unshift({
    id: createUid('log', ts),
    timestamp: ts,
    category,
    message,
    highlight,
  });
  if (state.logs.length > 80) {
    state.logs.length = 80;
  }
}

export function grantPlayerXp(state: GameState, amount: number): number {
  if (!checkGlobalStateMutationAllowed(state, '发放角色经验').allowed) {
    return 0;
  }
  if (typeof amount !== 'number' || !Number.isFinite(amount) || amount <= 0) return 0;
  const { nextLevel, nextXp, levelsGained } = computeBatchPlayerLevelUp(
    state.level,
    state.xp,
    amount
  );
  state.level = nextLevel;
  state.xp = nextXp;
  if (levelsGained > 0) {
    grantUnspentAttrPoints(state, levelsGained * 3);
    const stats = computeDerivedStats(state);
    state.currentHp = stats.maxHp;
    state.currentQi = stats.maxQi;
    appendLog(
      state,
      'system',
      `角色升级至 Lv.${state.level}！获得 ${levelsGained * 3} 点自由属性，气血真气已恢复。`,
      'gold'
    );
    catchUpOwnedPetsToPlayerLevel(state);
  }
  return levelsGained;
}

export interface MapQuestUnlockDiagnostic {
  mapId: string;
  completeQuestId: string;
  questFound: boolean;
  questTitle?: string;
  status: 'satisfied' | 'missing_quest_definition' | 'quest_not_claimed';
}

const warnedMissingMapCompleteQuestIds = new Set<string>();

function diagnoseSingleQuestRequirement(
  state: GameState,
  mapId: string,
  completeQuestId: string | undefined,
  questsRegistry: readonly QuestDefinition[] = QUESTS
): MapQuestUnlockDiagnostic | null {
  if (!completeQuestId) return null;

  const reqQuestDef = questsRegistry.find((q) => q.id === completeQuestId);
  if (!reqQuestDef) {
    return {
      mapId,
      completeQuestId,
      questFound: false,
      status: 'missing_quest_definition',
    };
  }

  const claimed = state.quests[completeQuestId]?.status === 'claimed';
  return {
    mapId,
    completeQuestId,
    questFound: true,
    questTitle: reqQuestDef.title,
    status: claimed ? 'satisfied' : 'quest_not_claimed',
  };
}

function isSingleMapQuestConditionSatisfied(
  state: GameState,
  mapId: string,
  completeQuestId: string | undefined,
  questsRegistry: readonly QuestDefinition[] = QUESTS
): boolean {
  if (!completeQuestId) return true;
  const questDiag = diagnoseSingleQuestRequirement(state, mapId, completeQuestId, questsRegistry);
  if (questDiag?.status === 'missing_quest_definition') {
    const warnKey = `${mapId}:${completeQuestId}`;
    if (!warnedMissingMapCompleteQuestIds.has(warnKey)) {
      warnedMissingMapCompleteQuestIds.add(warnKey);
      console.warn(
        `[syncUnlockedMaps] Map "${mapId}" references missing completeQuestId "${completeQuestId}"; keeping condition locked (fail-closed).`
      );
    }
    return false;
  }
  return questDiag?.status === 'satisfied';
}

function evaluateMapBranchCondition(
  state: GameState,
  mapId: string,
  branch: MapUnlockBranchCondition,
  modActive: boolean,
  completedNodes: readonly string[],
  plotFlags: readonly string[]
): boolean {
  const prereqMapsOk = (branch.prereqMapIds ?? []).every((prereqId) => {
    const prerequisite = MAPS[prereqId];
    if (prerequisite?.modId && !modActive) return true;
    return state.unlockedMaps.includes(prereqId);
  });
  const realmOk = (branch.minRealmIndex ?? 0) <= state.realmIndex;
  const bossOk = !branch.defeatBossId || state.defeatedBosses.includes(branch.defeatBossId);
  const immortalOk = !branch.requireImmortal || state.stage === 'immortal';
  const eraOk =
    !branch.requiredEraId ||
    (state.lore?.unlockedEras ?? ['mortal_jianghu']).includes(branch.requiredEraId);
  const flagsOk =
    !branch.requiredPlotFlags || branch.requiredPlotFlags.every((f) => plotFlags.includes(f));

  let explorationOk = true;
  if (branch.requiredExplorationMapId) {
    if (!modActive) {
      explorationOk = false;
    } else {
      const reqMainNodes = Object.values(EXPLORATION_NODE_MAP).filter(
        (n) => n.mapId === branch.requiredExplorationMapId && n.category === 'main'
      );
      if (reqMainNodes.length > 0) {
        explorationOk = reqMainNodes.every((n) => completedNodes.includes(n.id));
      }
    }
  }

  const questOk = isSingleMapQuestConditionSatisfied(state, mapId, branch.completeQuestId);

  return (
    prereqMapsOk &&
    realmOk &&
    bossOk &&
    immortalOk &&
    eraOk &&
    flagsOk &&
    explorationOk &&
    questOk
  );
}

export function diagnoseMapQuestUnlockCondition(
  state: GameState,
  map: Pick<MapDefinition, 'id' | 'unlockCondition'>,
  questsRegistry: readonly QuestDefinition[] = QUESTS
): MapQuestUnlockDiagnostic | null {
  return diagnoseSingleQuestRequirement(
    state,
    map.id,
    map.unlockCondition.completeQuestId,
    questsRegistry
  );
}

export function auditMapCompleteQuestReferences(
  mapsRegistry: Record<string, MapDefinition> = MAPS,
  questsRegistry: readonly QuestDefinition[] = QUESTS
): Array<{
  mapId: string;
  completeQuestId: string;
  reason: 'missing_quest_definition' | 'vanilla_map_references_mod_quest';
}> {
  const questMap = new Map(questsRegistry.map((q) => [q.id, q]));
  const issues: Array<{
    mapId: string;
    completeQuestId: string;
    reason: 'missing_quest_definition' | 'vanilla_map_references_mod_quest';
  }> = [];
  for (const map of Object.values(mapsRegistry)) {
    const questIdsToAudit: string[] = [];
    if (map.unlockCondition.completeQuestId) {
      questIdsToAudit.push(map.unlockCondition.completeQuestId);
    }
    for (const branch of map.unlockCondition.anyOfConditions ?? []) {
      if (branch.completeQuestId) {
        questIdsToAudit.push(branch.completeQuestId);
      }
    }
    for (const reqQuestId of questIdsToAudit) {
      const questDef = questMap.get(reqQuestId);
      if (!questDef) {
        issues.push({
          mapId: map.id,
          completeQuestId: reqQuestId,
          reason: 'missing_quest_definition',
        });
      } else if (!map.modId && questDef.modId) {
        issues.push({
          mapId: map.id,
          completeQuestId: reqQuestId,
          reason: 'vanilla_map_references_mod_quest',
        });
      }
    }
  }
  return issues;
}

export function syncUnlockedMaps(state: GameState): void {
  if (!checkGlobalStateMutationAllowed(state, '同步已解锁地图').allowed) {
    return;
  }
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const completedNodes = state.exploration?.completedNodes ?? [];
  const plotFlags = state.lore?.plotFlags ?? [];

  let unlockedAny = false;
  let unlockedTotal = false;
  do {
    unlockedAny = false;
    for (const map of Object.values(MAPS)) {
      if (map.modId && !modActive) continue;
      if (state.unlockedMaps.includes(map.id)) continue;
      const cond = map.unlockCondition;
      // Explicit map-chain prerequisites are authoritative progression gates.
      // Without this check, maps that rely on prereqMapIds (e.g. Great Wilderness)
      // could unlock from realm level alone and bypass the intended world route.
      const prereqMapsOk = (map.prereqMapIds ?? []).every((mapId) => {
        const prerequisite = MAPS[mapId];
        // A Mod-only overlay map must not block the vanilla route when the Mod is disabled.
        if (prerequisite?.modId && !modActive) return true;
        return state.unlockedMaps.includes(mapId);
      });
      const realmOk = (cond.minRealmIndex ?? 0) <= state.realmIndex;
      const bossOk = !cond.defeatBossId || state.defeatedBosses.includes(cond.defeatBossId);
      const immortalOk = !cond.requireImmortal || state.stage === 'immortal';
      const eraOk =
        !modActive ||
        !cond.requiredEraId ||
        (state.lore?.unlockedEras ?? ['mortal_jianghu']).includes(cond.requiredEraId);
      const flagsOk =
        !modActive ||
        !cond.requiredPlotFlags ||
        cond.requiredPlotFlags.every((f) => plotFlags.includes(f));

      let explorationOk = true;
      if (modActive && cond.requiredExplorationMapId) {
        const reqMapId = cond.requiredExplorationMapId;
        const reqMainNodes = Object.values(EXPLORATION_NODE_MAP).filter(
          (n) => n.mapId === reqMapId && n.category === 'main'
        );
        if (reqMainNodes.length > 0) {
          explorationOk = reqMainNodes.every((n) => completedNodes.includes(n.id));
        }
      }

      const questOk = isSingleMapQuestConditionSatisfied(state, map.id, cond.completeQuestId);
      const anyOfOk =
        !cond.anyOfConditions ||
        cond.anyOfConditions.length === 0 ||
        cond.anyOfConditions.some((branch) =>
          evaluateMapBranchCondition(state, map.id, branch, modActive, completedNodes, plotFlags)
        );

      if (
        prereqMapsOk &&
        realmOk &&
        bossOk &&
        immortalOk &&
        eraOk &&
        flagsOk &&
        explorationOk &&
        questOk &&
        anyOfOk
      ) {
        state.unlockedMaps.push(map.id);
        if (state.exploration && !state.exploration.discoveredMaps.includes(map.id)) {
          state.exploration.discoveredMaps.push(map.id);
        }
        const displayMap = getDisplayMap(state, map.id);
        appendLog(state, 'system', `已解锁新区域：【${displayMap.name}】！`, 'jade');
        unlockedAny = true;
        unlockedTotal = true;
      }
    }
  } while (unlockedAny);

  if (unlockedTotal) {
    autoOfferMainQuests(state);
  }
}

export function checkAndGrantAchievements(state: GameState): void {
  if (!checkGlobalStateMutationAllowed(state, '结算成就奖励').allowed) {
    return;
  }
  const tryUnlock = (achId: string, cond: boolean) => {
    if (!cond || state.achievements.includes(achId)) return;
    const def = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!def) return;
    state.achievements.push(achId);
    state.copper += def.rewardCopper;
    grantUnspentAttrPoints(state, def.rewardAttrPoints);
    appendLog(
      state,
      'system',
      `达成成就【${def.title}】！奖励 ${def.rewardCopper} 铜钱与 ${def.rewardAttrPoints} 属性点。`,
      'gold'
    );
  };

  tryUnlock('ach_first_blood', state.statsTracker.totalKills >= 1);
  tryUnlock('ach_hunter_50', state.statsTracker.totalKills >= 50);
  tryUnlock('ach_craftsman', state.statsTracker.totalCrafted >= 10);
  tryUnlock('ach_first_breakthrough', state.statsTracker.totalBreakthroughs >= 1);
  tryUnlock('ach_bone_realm', state.realmIndex >= 4);
  tryUnlock('ach_immortal_ascend', state.stage === 'immortal');
}

export function checkAndGrantPets(state: GameState): void {
  if (!checkGlobalStateMutationAllowed(state, '收服灵兽').allowed) {
    return;
  }
  const grantPet = (petId: string, cond: boolean) => {
    if (!cond || state.pets.owned[petId]) return;
    const def = PETS[petId];
    if (!def) return;
    const newPet: PetInstance = { id: petId, level: 1, xp: 0n, stageTier: 1 };
    setPetXpBigInt(newPet, 0n);
    state.pets.owned[petId] = newPet;
    if (!state.codex.pets.includes(petId)) state.codex.pets.push(petId);
    if (!state.pets.activePetId || !state.pets.owned[state.pets.activePetId]) {
      setActivePet(state, petId);
    }
    appendLog(state, 'loot', `机缘已至！收服伙伴/灵兽【${def.name}】！`, 'rare');
  };

  const bambooKills = Object.entries(state.codex.monsters)
    .filter(([mId]) => MONSTERS[mId]?.mapId === 'bamboo_forest')
    .reduce((s, [, c]) => s + c, 0);

  grantPet('pet_bamboo_hound', bambooKills >= 15);
  grantPet('pet_iron_ape', state.defeatedBosses.includes('mine_guardian'));
  grantPet('pet_flame_qilin', state.defeatedBosses.includes('crimson_demon_lord'));
}

export const LEGACY_FROZEN_PET_LEVEL_CAP = 99;

export function getPlayerPetMaxLevel(state: Pick<GameState, 'level'> | null | undefined): number {
  const raw = state?.level;
  if (typeof raw !== 'number' || !Number.isFinite(raw) || raw < 1) return 1;
  const floored = Math.floor(raw);
  if (floored > MAX_COMPUTABLE_PET_LEVEL) {
    recordPetXpAnomaly(
      'getPlayerPetMaxLevel',
      String(raw),
      'level_domain_overflow',
      'player_level_exceeds_max_safe_domain',
      String(MAX_COMPUTABLE_PET_LEVEL)
    );
    return MAX_COMPUTABLE_PET_LEVEL;
  }
  return floored;
}

/**
 * Scheme B single-level pet XP requirement (`level` -> `level + 1`).
 * Delegates directly to `xpForPetLevelBigInt` (zero fixed 99 clamp).
 */
export function xpForPetLevel(level: number): number {
  const exact = xpForPetLevelBigInt(level);
  return exact > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(exact);
}

export interface PetCatchUpDetail {
  petId: string;
  fromLevel: number;
  toLevel: number;
  levelsGained: number;
}

export interface PetCatchUpResult {
  playerCap: number;
  petsUpdated: number;
  totalLevelsGained: number;
  details: PetCatchUpDetail[];
}

/**
 * Checks ALL owned pets against final `state.level` cap, settling any accumulated/historical
 * overflow XP cleanly via batch BigInt binary search. Strictly idempotent; never grants new kill XP.
 */
export function catchUpOwnedPetsToPlayerLevel(state: GameState): PetCatchUpResult {
  if (!checkGlobalStateMutationAllowed(state, '灵兽等级追赶').allowed) {
    return {
      playerCap: getPlayerPetMaxLevel(state),
      petsUpdated: 0,
      totalLevelsGained: 0,
      details: [],
    };
  }
  const playerCap = getPlayerPetMaxLevel(state);
  const owned = state.pets?.owned;
  if (!owned || typeof owned !== 'object') {
    return { playerCap, petsUpdated: 0, totalLevelsGained: 0, details: [] };
  }

  const details: PetCatchUpDetail[] = [];
  let totalLevelsGained = 0;

  for (const [key, pet] of Object.entries(owned)) {
    if (
      !pet ||
      typeof pet !== 'object' ||
      typeof pet.id !== 'string' ||
      pet.id !== key ||
      !Object.prototype.hasOwnProperty.call(PETS, key)
    ) {
      continue;
    }

    const curLevel =
      typeof pet.level === 'number' && Number.isFinite(pet.level) && pet.level >= 1
        ? Math.floor(pet.level)
        : 1;
    pet.level = curLevel;
    const curXp = getPetXpBigInt(pet);
    setPetXpBigInt(pet, curXp);

    if (curLevel >= playerCap) {
      continue;
    }

    const solved = solvePetLevelUpBigInt(curLevel, curXp, 0n, playerCap);
    if (solved.verified && solved.levelsGained > 0) {
      pet.level = solved.nextLevel;
      setPetXpBigInt(pet, solved.nextXp);
      totalLevelsGained += solved.levelsGained;
      details.push({
        petId: key,
        fromLevel: curLevel,
        toLevel: solved.nextLevel,
        levelsGained: solved.levelsGained,
      });
      const def = PETS[key];
      if (def) {
        appendLog(
          state,
          'loot',
          `伴随人物突破，灵兽【${def.name}】吸收历史沉淀跃升至 Lv.${pet.level}！`,
          'rare'
        );
      }
    }
  }

  return {
    playerCap,
    petsUpdated: details.length,
    totalLevelsGained,
    details,
  };
}

export function normalizePetsState(state: GameState): void {
  if (!state.pets || typeof state.pets !== 'object' || Array.isArray(state.pets)) {
    state.pets = {
      activePetId: null,
      owned: {},
    };
    state.petXpFormatVersion = CURRENT_PET_XP_FORMAT_VERSION;
    return;
  }
  if (!state.pets.owned || typeof state.pets.owned !== 'object' || Array.isArray(state.pets.owned)) {
    state.pets.owned = {};
  }

  const playerDomainOverflow =
    typeof state.level === 'number' && Number.isFinite(state.level) && state.level > MAX_COMPUTABLE_PET_LEVEL;
  const playerCap = getPlayerPetMaxLevel(state);
  const prevFormatVersion =
    typeof state.petXpFormatVersion === 'number' && Number.isFinite(state.petXpFormatVersion)
      ? state.petXpFormatVersion
      : 0;
  const migrationRecords: PetXpMigrationRecord[] = [];
  let hadAnyMigrationOrAnomaly = playerDomainOverflow;

  for (const [key, rawPet] of Object.entries(state.pets.owned)) {
    if (!rawPet || typeof rawPet !== 'object' || Array.isArray(rawPet)) {
      delete state.pets.owned[key];
      continue;
    }
    if (
      typeof rawPet.id !== 'string' ||
      rawPet.id !== key ||
      !Object.prototype.hasOwnProperty.call(PETS, key)
    ) {
      delete state.pets.owned[key];
      continue;
    }

    const levelCheck = inspectPetLevelDomain(rawPet.level, `normalizePetsState:${key}`, true);
    const hasDomainOverflow = levelCheck.overflow;
    if (!levelCheck.ok) {
      hadAnyMigrationOrAnomaly = true;
    }
    const rawLevel = levelCheck.level;

    const rawXpUnknown = (rawPet as { xp?: unknown }).xp;
    const xpDetail = deserializePetXpDetailed(rawXpUnknown);
    let migRec = toPetXpMigrationRecord(key, xpDetail);
    if (xpDetail.migrated || Boolean(xpDetail.warning)) {
      hadAnyMigrationOrAnomaly = true;
    }
    if (xpDetail.warning) {
      deserializePetXp(rawXpUnknown);
    }

    const stageTier =
      typeof rawPet.stageTier === 'number' && Number.isFinite(rawPet.stageTier)
        ? Math.max(1, Math.floor(rawPet.stageTier))
        : 1;

    let finalLevel = rawLevel;
    let finalXp = xpDetail.xp;

    if (hasDomainOverflow) {
      // Conserve historical XP even when raw pet.level exceeded Number.MAX_SAFE_INTEGER using arbitrary BigInt level evaluation
      const rawLevelBig = BigInt(Math.floor(rawPet.level));
      const rawCum = getPetCumulativeXpBigIntByBigIntLevel(rawLevelBig);
      const capCum = getPetCumulativeXpBigInt(playerCap);
      const refundXp = rawCum > capCum ? rawCum - capCum : 0n;
      const mergedXp = finalXp + refundXp;
      finalLevel = playerCap;
      hadAnyMigrationOrAnomaly = true;
      if (mergedXp > MAX_PET_XP_BIGINT) {
        finalXp = MAX_PET_XP_BIGINT;
        recordPetXpAnomaly(
          'normalizePetsState',
          `${key}:lv${rawLevelBig.toString(10)}->cap${playerCap}:xp=${mergedXp.toString(10)}`,
          'level_domain_overflow',
          'pet_level_domain_overflow_clamped',
          MAX_PET_XP_BIGINT.toString(10)
        );
      } else {
        finalXp = mergedXp;
        recordPetXpAnomaly(
          'normalizePetsState',
          `${key}:lv${rawLevelBig.toString(10)}->cap${playerCap}:refund=${refundXp.toString(10)}`,
          'level_domain_overflow',
          'pet_level_exceeded_max_safe_domain',
          String(MAX_COMPUTABLE_PET_LEVEL)
        );
      }
      migRec = {
        ...migRec,
        migrated: true,
        strategy: 'level_domain_overflow',
        migratedDecimal: finalXp.toString(10),
        warning: 'pet_level_exceeded_max_safe_domain',
      };
    } else if (rawLevel > playerCap) {
      // Conserve total historical XP when reconciling a pet whose saved level exceeded player level
      const refundXp = xpBetweenPetLevelsBigInt(playerCap, rawLevel);
      const mergedXp = finalXp + refundXp;
      finalLevel = playerCap;
      hadAnyMigrationOrAnomaly = true;
      if (mergedXp > MAX_PET_XP_BIGINT) {
        finalXp = MAX_PET_XP_BIGINT;
        recordPetXpAnomaly(
          'normalizePetsState',
          `${key}:lv${rawLevel}->cap${playerCap}:xp=${mergedXp.toString(10)}`,
          'level_cap_reconciled',
          'pet_level_exceeded_player_level_reconciled_clamped',
          MAX_PET_XP_BIGINT.toString(10)
        );
      } else {
        finalXp = mergedXp;
        recordPetXpAnomaly(
          'normalizePetsState',
          `${key}:lv${rawLevel}->cap${playerCap}:refund=${refundXp.toString(10)}`,
          'level_cap_reconciled',
          'pet_level_exceeded_player_level_reconciled'
        );
      }
      migRec = {
        ...migRec,
        migrated: true,
        strategy: 'level_cap_reconciled',
        migratedDecimal: finalXp.toString(10),
        warning: 'pet_level_exceeded_player_level_reconciled',
      };
    } else if (finalLevel < playerCap) {
      // Settle any accumulated unspent XP upward via batch BigInt solver up to playerCap
      const solved = solvePetLevelUpBigInt(finalLevel, finalXp, 0n, playerCap);
      if (solved.verified && solved.levelsGained > 0) {
        finalLevel = solved.nextLevel;
        finalXp = solved.nextXp;
      }
    }
    // Note: When finalLevel === playerCap (including Lv.99 or >=1e9), all remaining/overflow XP is preserved intact!

    migrationRecords.push(migRec);

    const normalizedPet: PetInstance = {
      id: key,
      level: finalLevel,
      xp: 0n,
      stageTier,
    };
    setPetXpBigInt(normalizedPet, finalXp);
    state.pets.owned[key] = normalizedPet;
  }

  const activePetId = state.pets.activePetId;
  if (
    activePetId !== null &&
    (typeof activePetId !== 'string' ||
      activePetId.length === 0 ||
      !Object.prototype.hasOwnProperty.call(state.pets.owned, activePetId) ||
      state.pets.owned[activePetId].id !== activePetId ||
      !Object.prototype.hasOwnProperty.call(PETS, activePetId))
  ) {
    state.pets.activePetId = null;
  }

  if (prevFormatVersion !== CURRENT_PET_XP_FORMAT_VERSION) {
    state.petXpFormatVersion = CURRENT_PET_XP_FORMAT_VERSION;
  }
  if (
    (prevFormatVersion !== CURRENT_PET_XP_FORMAT_VERSION || hadAnyMigrationOrAnomaly) &&
    migrationRecords.length > 0
  ) {
    state.petXpMigrationSummary = {
      formatVersion: CURRENT_PET_XP_FORMAT_VERSION,
      migratedCount: migrationRecords.filter((r) => r.migrated).length,
      safeIntegerCount: migrationRecords.filter((r) => r.strategy === 'safe_integer_number').length,
      unsafeNumberCount: migrationRecords.filter(
        (r) => r.strategy === 'unsafe_number_legacy_precision_lost'
      ).length,
      confirmedPrecisionLossCount: migrationRecords.filter((r) => r.legacyPrecisionLost).length,
      unknownProvenanceCount: migrationRecords.filter(
        (r) => r.precisionProvenance === 'unknown_source_scientific'
      ).length,
      precisionRiskCount: migrationRecords.filter((r) => r.precisionRisk).length,
      invalidCount: migrationRecords.filter((r) => r.strategy === 'invalid_reset_zero').length,
      alreadyDecimalCount: migrationRecords.filter(
        (r) => r.strategy === 'decimal_string' || r.strategy === 'already_bigint'
      ).length,
      records: migrationRecords,
    };
  }
}

export function setActivePet(
  state: GameState,
  petId: string | null
): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '切换出战灵兽');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  normalizePetsState(state);
  if (petId === null) {
    state.pets.activePetId = null;
    return { ok: true };
  }
  if (typeof petId !== 'string' || !petId) {
    return { ok: false, reason: '无效的灵兽编号，无法出战' };
  }
  const pet = state.pets.owned[petId];
  const def = PETS[petId];
  if (!pet || !def || pet.id !== petId) {
    return { ok: false, reason: `尚未收服灵兽【${def?.name ?? petId}】，无法出战` };
  }
  state.pets.activePetId = petId;
  if (!state.codex.pets.includes(petId)) {
    state.codex.pets.push(petId);
  }
  return { ok: true };
}

export interface GrantPetXpFromKillResult {
  petId: string | null;
  xpGained: number;
  xpGainedBigInt: bigint;
  levelsGained: number;
  resolution?: PetXpRewardResolution;
  blockedReason?: string;
}

/**
 * Single unified kill pet XP settlement entry point shared by online combat & offline simulation.
 * - Grants XP ONLY to valid active deployed pet (`state.pets.activePetId`).
 * - Resolves per-kill reward via `resolvePetXpReward` (prioritizing `monster.petXpReward` decimal string).
 * - Preserves existing XP & level fail-closed if reward or accumulated sum would exceed MAX_PET_XP_BIGINT.
 */
export function grantActivePetXpFromKill(
  state: GameState,
  monster: Pick<MonsterDefinition, 'id' | 'xpReward' | 'petXpReward'> | null | undefined,
  playerXpReward?: number | bigint | string,
  killCount = 1
): GrantPetXpFromKillResult {
  const writeGate = checkGlobalStateMutationAllowed(state, '结算灵兽经验');
  if (!writeGate.allowed) {
    return {
      petId: null,
      xpGained: 0,
      xpGainedBigInt: 0n,
      levelsGained: 0,
      blockedReason: writeGate.status,
    };
  }
  const activeId = state.pets?.activePetId;
  if (typeof activeId !== 'string' || activeId.length === 0) {
    return { petId: null, xpGained: 0, xpGainedBigInt: 0n, levelsGained: 0, blockedReason: 'no_active_pet' };
  }
  if (
    !state.pets?.owned ||
    !Object.prototype.hasOwnProperty.call(state.pets.owned, activeId) ||
    !Object.prototype.hasOwnProperty.call(PETS, activeId)
  ) {
    return { petId: null, xpGained: 0, xpGainedBigInt: 0n, levelsGained: 0, blockedReason: 'invalid_active_pet' };
  }
  const pet = state.pets.owned[activeId];
  const def = PETS[activeId];
  if (!pet || typeof pet !== 'object' || pet.id !== activeId || !def) {
    return { petId: null, xpGained: 0, xpGainedBigInt: 0n, levelsGained: 0, blockedReason: 'mismatched_pet_entry' };
  }

  if (
    typeof killCount !== 'number' ||
    !Number.isFinite(killCount) ||
    !Number.isInteger(killCount) ||
    killCount <= 0 ||
    killCount > Number.MAX_SAFE_INTEGER
  ) {
    if (typeof killCount !== 'number' || !Number.isFinite(killCount) || killCount < 0 || !Number.isInteger(killCount)) {
      recordPetXpAnomaly(
        'grantActivePetXpFromKill',
        `killCount=${String(killCount)}`,
        'invalid_reset_zero',
        'invalid_kill_count_rejected'
      );
    }
    return { petId: activeId, xpGained: 0, xpGainedBigInt: 0n, levelsGained: 0, blockedReason: 'invalid_kill_count' };
  }

  const resolution = resolvePetXpReward(monster, playerXpReward);
  if (!resolution.ok) {
    return {
      petId: activeId,
      xpGained: 0,
      xpGainedBigInt: 0n,
      levelsGained: 0,
      resolution,
      blockedReason: resolution.warning ?? 'reward_resolution_rejected',
    };
  }
  if (resolution.perKillXp <= 0n) {
    return { petId: activeId, xpGained: 0, xpGainedBigInt: 0n, levelsGained: 0, resolution };
  }

  const playerCap = getPlayerPetMaxLevel(state);

  if (!Number.isFinite(pet.level) || pet.level < 1) pet.level = 1;
  else pet.level = Math.floor(pet.level);
  let curXp = getPetXpBigInt(pet);
  if (pet.level > playerCap) {
    const refundXp = xpBetweenPetLevelsBigInt(playerCap, pet.level);
    curXp += refundXp;
    pet.level = playerCap;
    recordPetXpAnomaly(
      'grantActivePetXpFromKill',
      `${activeId}:lv>${playerCap}`,
      'level_cap_reconciled',
      'pet_level_exceeded_player_level_reconciled'
    );
  }
  if (!Number.isFinite(pet.stageTier) || pet.stageTier < 1) pet.stageTier = 1;
  else pet.stageTier = Math.floor(pet.stageTier);

  const totalAddBigInt = resolution.perKillXp * BigInt(killCount);
  if (totalAddBigInt > MAX_PET_XP_BIGINT || curXp + totalAddBigInt > MAX_PET_XP_BIGINT) {
    const rawOverflowStr = (curXp + totalAddBigInt).toString(10);
    recordPetXpAnomaly(
      'grantActivePetXpFromKill',
      `${activeId}:add=${totalAddBigInt.toString(10)}:sum=${rawOverflowStr}`,
      'pet_xp_reward_overflow_rejected',
      'pet_xp_reward_batch_exceeds_max_pet_xp',
      MAX_PET_XP_BIGINT.toString(10)
    );
    // Preserve existing (pet.level, curXp) intact without silent truncation or wrong level push
    setPetXpBigInt(pet, curXp);
    return {
      petId: activeId,
      xpGained: 0,
      xpGainedBigInt: 0n,
      levelsGained: 0,
      resolution: {
        ...resolution,
        ok: false,
        ruleType: 'overflow_rejected',
        overflowRejected: true,
        warning: 'pet_xp_reward_batch_exceeds_max_pet_xp',
      },
      blockedReason: 'pet_xp_reward_batch_exceeds_max_pet_xp',
    };
  }

  // Batch BigInt solve up to playerCap; any excess at/above playerCap (or safe fallback on bound exceeded) stays in pet.xp!
  const solved = solvePetLevelUpBigInt(pet.level, curXp, totalAddBigInt, playerCap);
  if (solved.verified) {
    pet.level = solved.nextLevel;
    setPetXpBigInt(pet, solved.nextXp);
  } else {
    setPetXpBigInt(pet, curXp + totalAddBigInt);
  }

  if (solved.verified && solved.levelsGained > 0) {
    appendLog(
      state,
      'loot',
      `出战灵兽【${def.name}】吸收战意突破至 Lv.${pet.level}！`,
      'rare'
    );
  }

  const totalAddCompat =
    totalAddBigInt > BigInt(Number.MAX_SAFE_INTEGER) ? Number.MAX_SAFE_INTEGER : Number(totalAddBigInt);
  return {
    petId: activeId,
    xpGained: totalAddCompat,
    xpGainedBigInt: totalAddBigInt,
    levelsGained: solved.verified ? solved.levelsGained : 0,
    resolution,
  };
}

/**
 * Backward-compatible wrapper preserved for historical numeric XP callers;
 * delegates directly to unified `grantActivePetXpFromKill` with no special monster override.
 */
export function grantActivePetXp(
  state: GameState,
  monsterXpPerKill: number,
  kills = 1
): { petId: string | null; xpGained: number; xpGainedBigInt: bigint; levelsGained: number } {
  if (!checkGlobalStateMutationAllowed(state, '发放灵兽经验').allowed) {
    return {
      petId: null,
      xpGained: 0,
      xpGainedBigInt: 0n,
      levelsGained: 0,
    };
  }
  const res = grantActivePetXpFromKill(state, null, monsterXpPerKill, kills);
  return {
    petId: res.petId,
    xpGained: res.xpGained,
    xpGainedBigInt: res.xpGainedBigInt,
    levelsGained: res.levelsGained,
  };
}

function parseXiCivTierRequirement(
  req: unknown
): { minCivs: number; minTier: 1 | 2 } | null {
  if (!isSafePlainObject(req)) return null;
  try {
    const keys = Reflect.ownKeys(req);
    if (keys.length !== 2) return null;
    for (const key of keys) {
      if (key !== 'minCivs' && key !== 'minTier') return null;
    }
    if (!Object.prototype.hasOwnProperty.call(req, 'minCivs')) return null;
    if (!Object.prototype.hasOwnProperty.call(req, 'minTier')) return null;

    const minCivs = req.minCivs;
    const minTier = req.minTier;
    if (
      typeof minCivs !== 'number' ||
      !Number.isInteger(minCivs) ||
      minCivs < 1 ||
      minCivs > 5
    ) {
      return null;
    }
    if (minTier !== 1 && minTier !== 2) {
      return null;
    }
    return { minCivs, minTier };
  } catch {
    return null;
  }
}

/**
 * L3a: Validates QuestDefinition.requiredCivTierCount with strict whitelist & fail-closed checks.
 * Note: Strict field whitelist (`minCivs`, `minTier`) applies ONLY to this config object.
 */
export function isValidXiCivTierRequirement(
  req: unknown
): req is { minCivs: number; minTier: 1 | 2 } {
  return parseXiCivTierRequirement(req) !== null;
}

export function formatXiCivTierRequirementHint(minCivs: number, minTier: 1 | 2): string {
  const tierLabel = minTier === 2 ? '二阶' : '一阶';
  const conditionText = minTier === 2 ? '已解锁且研究点≥60' : '已解锁且研究点≥0';
  return `至少${minCivs}个文明达到${tierLabel}（${conditionText}）`;
}

export function resolveQuestDef(questId: string): QuestDefinition | undefined {
  return (
    QUESTS.find((q) => q.id === questId) ??
    getV12C03RuntimeSideQuestDef(questId) ??
    getV12C04RuntimeSideQuestDef(questId) ??
    undefined
  );
}

export function getQuestAcceptLockHint(state: GameState, q: QuestDefinition): string {
  let hasCivReq = false;
  let rawCivReq: unknown;
  try {
    if ('requiredCivTierCount' in q) {
      rawCivReq = q.requiredCivTierCount;
      hasCivReq = rawCivReq !== undefined;
    }
  } catch {
    return '文明门槛配置异常，暂不可接取';
  }

  let parsedCivReq: { minCivs: number; minTier: 1 | 2 } | null = null;
  if (hasCivReq) {
    parsedCivReq = parseXiCivTierRequirement(rawCivReq);
    if (!parsedCivReq) {
      return '文明门槛配置异常，暂不可接取';
    }
  }

  const hasClaimedAllPrereqs =
    (!q.prereqQuestId || state.quests[q.prereqQuestId]?.status === 'claimed') &&
    (!q.prereqQuestIds || q.prereqQuestIds.every((pid) => state.quests[pid]?.status === 'claimed'));
  if (!hasClaimedAllPrereqs) {
    return '需先完成并领取前置任务奖励';
  }
  if ((q.reqRealmIndex ?? 0) > state.realmIndex) {
    return '需提升境界后可接取';
  }
  if (q.requiredMapId && !state.unlockedMaps.includes(q.requiredMapId)) {
    return '需先解锁对应地图后可接取';
  }
  const hasAllPlotFlags =
    !q.requiredPlotFlags ||
    q.requiredPlotFlags.every((fl) => (state.lore?.plotFlags ?? []).includes(fl));
  if (!hasAllPlotFlags) {
    return '需先触发前置关键剧情标记';
  }
  const c03SqLock = VOLUME12_C03_SIDE_QUEST_MAP[q.id];
  if (c03SqLock) {
    const completed = state.exploration?.completedNodes ?? [];
    const missingNode = c03SqLock.acceptConditions.requiredNodes.find((nid) => !completed.includes(nid));
    if (missingNode) {
      const nodeDef = EXPLORATION_NODE_MAP[missingNode] ?? getV12C03RuntimeNodeDef(missingNode);
      return `需先完成前置探索：【${nodeDef?.title ?? missingNode}】`;
    }
  }
  const expGate = q.requiredMapExploration;
  if (expGate) {
    if (
      typeof expGate.minMapExplorationPct === 'number' &&
      (state.exploration?.secretRealmProgress?.[expGate.mapId] ?? 0) < expGate.minMapExplorationPct
    ) {
      return `需将该地图探索度提升至 ${expGate.minMapExplorationPct}% 后可接取`;
    }
    if (
      typeof expGate.minNormalExplorationRounds === 'number' &&
      (!isModEnabled(state, 'perfect_zhetian') ||
        (state.aboveHeavens?.xiNormalExplorationRounds?.[expGate.mapId] ?? 0) <
          expGate.minNormalExplorationRounds)
    ) {
      return `需先完成至少 ${expGate.minNormalExplorationRounds} 轮有效常规探索`;
    }
  }
  if (parsedCivReq) {
    const matched = isModEnabled(state, 'perfect_zhetian')
      ? countXiCivilizationsAtLeastTier(state, parsedCivReq.minTier)
      : 0;
    if (!isModEnabled(state, 'perfect_zhetian') || matched < parsedCivReq.minCivs) {
      return formatXiCivTierRequirementHint(parsedCivReq.minCivs, parsedCivReq.minTier);
    }
  }
  if (q.modId && !isModEnabled(state, q.modId)) {
    return '需先启用对应 Mod 扩展包后可接取';
  }
  if (q.giverNpcId) {
    const giverMapId = NPCS[q.giverNpcId]?.mapId;
    if (giverMapId && !state.unlockedMaps.includes(giverMapId)) {
      return '需先解锁对应地图后可接取';
    }
  }
  if (q.id.startsWith('q_v12_') && isModEnabled(state, 'perfect_zhetian')) {
    const auth = checkV12OperationAuthority(state, 'quest', q.id);
    if (!auth.ok) {
      return auth.reason ?? `权限不足：接取该任务需要 ${auth.requiredLevel}`;
    }
  }
  return '';
}

export function canAcceptQuest(state: GameState, questId: string): boolean {
  const q = resolveQuestDef(questId);
  if (!q) return false;
  if (q.modId && !isModEnabled(state, q.modId)) return false;
  if (q.id.startsWith('q_v12_') && !checkV12OperationAuthority(state, 'quest', q.id).ok) {
    return false;
  }
  if (state.quests[q.id]) return false;
  if (q.prereqQuestId && state.quests[q.prereqQuestId]?.status !== 'claimed') {
    return false;
  }
  if (q.prereqQuestIds && q.prereqQuestIds.some((pid) => state.quests[pid]?.status !== 'claimed')) {
    return false;
  }
  if (q.requiredPlotFlags && q.requiredPlotFlags.length > 0) {
    const plotFlags = state.lore?.plotFlags ?? [];
    if (q.requiredPlotFlags.some((flag) => !plotFlags.includes(flag))) {
      return false;
    }
  }
  const c03Sq = VOLUME12_C03_SIDE_QUEST_MAP[q.id];
  if (c03Sq) {
    const completed = state.exploration?.completedNodes ?? [];
    if (c03Sq.acceptConditions.requiredNodes.some((nid) => !completed.includes(nid))) {
      return false;
    }
  }
  if ((q.reqRealmIndex ?? 0) > state.realmIndex) return false;
  if (q.requiredMapId && !state.unlockedMaps.includes(q.requiredMapId)) {
    return false;
  }
  if (q.requiredMapExploration) {
    const { mapId, minMapExplorationPct, minNormalExplorationRounds } = q.requiredMapExploration;
    if (typeof minMapExplorationPct === 'number') {
      const pct = state.exploration?.secretRealmProgress?.[mapId] ?? 0;
      if (!Number.isFinite(pct) || pct < minMapExplorationPct) {
        return false;
      }
    }
    if (typeof minNormalExplorationRounds === 'number') {
      if (!isModEnabled(state, 'perfect_zhetian')) return false;
      const rounds = state.aboveHeavens?.xiNormalExplorationRounds?.[mapId] ?? 0;
      if (!Number.isFinite(rounds) || rounds < minNormalExplorationRounds) {
        return false;
      }
    }
  }
  let hasCivReq = false;
  let rawCivReq: unknown;
  try {
    if ('requiredCivTierCount' in q) {
      rawCivReq = q.requiredCivTierCount;
      hasCivReq = rawCivReq !== undefined;
    }
  } catch {
    return false;
  }
  if (hasCivReq) {
    const parsedCivReq = parseXiCivTierRequirement(rawCivReq);
    if (!parsedCivReq) return false;
    if (!isModEnabled(state, 'perfect_zhetian')) return false;
    const matched = countXiCivilizationsAtLeastTier(state, parsedCivReq.minTier);
    if (matched < parsedCivReq.minCivs) {
      return false;
    }
  }
  if (q.giverNpcId) {
    const giverMapId = NPCS[q.giverNpcId]?.mapId;
    if (giverMapId && !state.unlockedMaps.includes(giverMapId)) {
      return false;
    }
  }
  return true;
}

export function getAvailableQuests(state: GameState): QuestDefinition[] {
  const pool =
    isModEnabled(state, 'perfect_zhetian') &&
    (Boolean(state.volume12?.enteredAt) || state.realmIndex >= 29)
      ? [...QUESTS, ...VOLUME12_C03_RUNTIME_SIDE_QUESTS, ...VOLUME12_C04_RUNTIME_SIDE_QUESTS]
      : QUESTS;
  return pool.filter((q) => canAcceptQuest(state, q.id));
}

export function autoOfferMainQuests(state: GameState): number {
  if (!checkGlobalStateMutationAllowed(state, '自动接取主线任务').allowed) {
    return 0;
  }
  const nextAvailable = getAvailableQuests(state).filter(
    (q) => q.type === 'main' || q.type === 'breakthrough'
  );
  let offered = 0;
  for (const nq of nextAvailable) {
    if (acceptQuest(state, nq.id)) {
      offered += 1;
    }
  }
  return offered;
}

export function acceptQuest(
  state: GameState,
  questId: string,
  options?: { bypassPrereqs?: boolean }
): boolean {
  if (!checkGlobalStateMutationAllowed(state, '接取任务').allowed) {
    return false;
  }
  const def = resolveQuestDef(questId);
  if (!def || state.quests[questId]) return false;
  if (def.modId && !isModEnabled(state, def.modId)) return false;
  if (!options?.bypassPrereqs && !canAcceptQuest(state, questId)) return false;
  state.quests[questId] = {
    questId,
    status: 'active',
    progress: def.objectives.map(() => 0),
  };
  if (VOLUME12_C03_SIDE_QUEST_MAP[questId] && isModEnabled(state, 'perfect_zhetian')) {
    const v12 = ensureVolume12State(state);
    if (!v12.c03SideQuests) v12.c03SideQuests = {};
    v12.c03SideQuests[questId] = {
      status: 'active',
      acceptedAt: Date.now(),
    };
  }
  if (VOLUME12_C04_SIDE_QUEST_MAP[questId] && isModEnabled(state, 'perfect_zhetian')) {
    const v12 = ensureVolume12State(state);
    if (!v12.c04SideQuests) v12.c04SideQuests = {};
    v12.c04SideQuests[questId] = {
      status: 'active',
      acceptedAt: Date.now(),
    };
  }
  syncQuestProgress(state);
  appendLog(state, 'quest', `已接取任务：【${def.title}】`, 'jade');
  return true;
}

export interface NpcQuestTalkActionItem {
  questId: string;
  questTitle: string;
  targetName: string;
  current: number;
  required: number;
}

export function getNpcQuestTalkActions(
  state: GameState,
  npcId: string
): NpcQuestTalkActionItem[] {
  const npc = NPCS[npcId];
  if (!npc) return [];
  if (npc.modId && !isModEnabled(state, npc.modId)) return [];

  const actions: NpcQuestTalkActionItem[] = [];
  const allQuests = isModEnabled(state, 'perfect_zhetian')
    ? [...QUESTS, ...VOLUME12_C03_RUNTIME_SIDE_QUESTS, ...VOLUME12_C04_RUNTIME_SIDE_QUESTS]
    : QUESTS;
  for (const q of allQuests) {
    if (q.modId && !isModEnabled(state, q.modId)) continue;
    const entry = state.quests[q.id];
    if (!entry || entry.status !== 'active') continue;
    const talkIdx = q.objectives.findIndex(
      (obj, idx) =>
        obj.type === 'talk' && obj.targetId === npcId && (entry.progress[idx] ?? 0) < obj.required
    );
    if (talkIdx < 0) continue;
    const obj = q.objectives[talkIdx];
    actions.push({
      questId: q.id,
      questTitle: q.title,
      targetName: obj.targetName,
      current: entry.progress[talkIdx] ?? 0,
      required: obj.required,
    });
  }
  return actions;
}

export function interactNpcForQuest(
  state: GameState,
  npcId: string,
  questId: string
): { ok: boolean; advanced: boolean; message: string; dialogueText?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, 'NPC任务交谈');
  if (!writeGate.allowed) {
    return {
      ok: false,
      advanced: false,
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
    };
  }
  const npc = NPCS[npcId];
  if (!npc) {
    return { ok: false, advanced: false, message: '目标人物不存在。' };
  }
  if (npc.modId && !isModEnabled(state, npc.modId)) {
    return { ok: false, advanced: false, message: '请先启用对应的 Mod 扩展包。' };
  }
  if (!state.unlockedMaps.includes(npc.mapId)) {
    const mapName = getDisplayMap(state, npc.mapId).name;
    return { ok: false, advanced: false, message: `尚未解锁【${mapName}】，无法与【${npc.name}】交谈。` };
  }
  if (state.currentMapId !== npc.mapId) {
    const mapName = getDisplayMap(state, npc.mapId).name;
    return {
      ok: false,
      advanced: false,
      message: `请先前往【${mapName}】地图，再与【${npc.name}】进行任务交谈。`,
    };
  }

  const def = resolveQuestDef(questId);
  if (!def) {
    return { ok: false, advanced: false, message: '指定任务不存在。' };
  }
  if (def.modId && !isModEnabled(state, def.modId)) {
    return { ok: false, advanced: false, message: '该任务所属 Mod 扩展包尚未启用。' };
  }
  if (def.id.startsWith('q_v12_')) {
    const auth = checkV12OperationAuthority(state, 'quest', def.id);
    if (!auth.ok) {
      return {
        ok: false,
        advanced: false,
        message: auth.reason ?? `权限不足：推进该任务交互需要 ${auth.requiredLevel}。`,
      };
    }
  }

  const entry = state.quests[questId];
  if (!entry || entry.status !== 'active') {
    return { ok: false, advanced: false, message: '该任务当前未处于进行中状态。' };
  }

  const hasRemainingTalk = def.objectives.some(
    (obj, idx) =>
      obj.type === 'talk' && obj.targetId === npcId && (entry.progress[idx] ?? 0) < obj.required
  );
  if (!hasRemainingTalk) {
    return {
      ok: false,
      advanced: false,
      message: `任务【${def.title}】当前无需继续与【${npc.name}】交谈。`,
    };
  }

  notifyQuestEvent(state, { type: 'talk', npcId, questId });
  if (questId === 'q_v11_ch1_01_enter_ember' && npcId === 'npc_v11_ning_wei') {
    if (!state.lore.discoveredClues.includes('clue_xi_m01_ember_cataclysm')) {
      state.lore.discoveredClues.push('clue_xi_m01_ember_cataclysm');
    }
    grantPlotFlag(state, 'flag_xi_clue_m01_ember');
  } else if (
    (questId === 'q_v11_ch2_01_lost_sky_city' || questId === 'q_v11_ch2_02_civilization_division') &&
    npcId === 'npc_v11_ning_wei' &&
    state.aboveHeavens
  ) {
    if (!state.aboveHeavens.xiCivilizationProgress) {
      state.aboveHeavens.xiCivilizationProgress = {
        forging: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
        formation: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
        cultivation: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
        life: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
        observation: { indexUnlocked: false, researchPoints: 0, discoveredNodeIds: [] },
      };
    }
    for (const key of ['forging', 'formation', 'cultivation', 'life', 'observation'] as const) {
      state.aboveHeavens.xiCivilizationProgress[key].indexUnlocked = true;
    }
    if (questId === 'q_v11_ch2_02_civilization_division') {
      grantPlotFlag(state, 'flag_xi_ch2_five_civ_index_open');
    }
  }
  const stageDialogue = def.stageDialogues?.find((d) => d.npcId === npcId);
  const msg = `已与【${npc.name}】完成任务交谈（${def.title}）。`;
  appendLog(state, 'quest', msg, 'jade');
  return {
    ok: true,
    advanced: true,
    message: msg,
    dialogueText: stageDialogue ? stageDialogue.lines.join('\n') : npc.greeting,
  };
}

export function notifyQuestEvent(
  state: GameState,
  event:
    | { type: 'kill'; monsterId: string; mapId: string; count?: number }
    | { type: 'gather'; itemId: string; count: number }
    | { type: 'craft'; skillId: string; itemId: string; count: number }
    | { type: 'equip'; slot: string }
    | { type: 'realm'; realmIndex: number }
    | { type: 'talk'; npcId: string; questId?: string }
    | { type: 'explore'; nodeId: string }
    | { type: 'puzzle'; puzzleId: string }
): void {
  if (!checkGlobalStateMutationAllowed(state, '推进任务事件').allowed) {
    return;
  }
  const questPool = isModEnabled(state, 'perfect_zhetian')
    ? [...QUESTS, ...VOLUME12_C03_RUNTIME_SIDE_QUESTS, ...VOLUME12_C04_RUNTIME_SIDE_QUESTS]
    : QUESTS;
  for (const q of questPool) {
    if (q.modId && !isModEnabled(state, q.modId)) continue;
    if (event.type === 'talk' && event.questId && q.id !== event.questId) continue;
    const entry = state.quests[q.id];
    if (!entry || entry.status !== 'active') continue;

    q.objectives.forEach((obj, idx) => {
      if (entry.progress[idx] >= obj.required) return;

      if (event.type === 'kill') {
        const inc = Math.max(1, Math.floor(event.count ?? 1));
        if (obj.type === 'kill') {
          if (
            obj.targetId === event.monsterId ||
            (obj.targetId === 'any_bamboo' && event.mapId === 'bamboo_forest')
          ) {
            entry.progress[idx] = Math.min(obj.required, entry.progress[idx] + inc);
          }
        } else if (obj.type === 'boss' && obj.targetId === event.monsterId) {
          entry.progress[idx] = Math.min(obj.required, entry.progress[idx] + inc);
        }
      } else if (event.type === 'gather' && obj.type === 'gather') {
        if (obj.targetId === event.itemId) {
          entry.progress[idx] = Math.min(obj.required, entry.progress[idx] + event.count);
        }
      } else if (event.type === 'craft' && obj.type === 'craft') {
        if (
          obj.targetId === event.itemId ||
          (obj.targetId === 'any_forging' && event.skillId === 'forging')
        ) {
          entry.progress[idx] = Math.min(obj.required, entry.progress[idx] + event.count);
        }
      } else if (event.type === 'equip' && obj.type === 'equip') {
        if (obj.targetId === event.slot) {
          entry.progress[idx] = Math.min(obj.required, 1);
        }
      } else if (event.type === 'realm' && obj.type === 'realm') {
        if (event.realmIndex >= Number(obj.targetId)) {
          entry.progress[idx] = obj.required;
        }
      } else if (event.type === 'talk' && obj.type === 'talk') {
        if (obj.targetId === event.npcId) {
          entry.progress[idx] = Math.min(obj.required, entry.progress[idx] + 1);
        }
      } else if (event.type === 'explore' && obj.type === 'explore') {
        if (obj.targetId === event.nodeId) {
          entry.progress[idx] = obj.required;
        }
      } else if (event.type === 'puzzle' && obj.type === 'puzzle') {
        if (obj.targetId === event.puzzleId) {
          entry.progress[idx] = obj.required;
        }
      }
    });

    if (q.objectives.every((obj, idx) => entry.progress[idx] >= obj.required)) {
      entry.status = 'completed';
      if (VOLUME12_C03_SIDE_QUEST_MAP[q.id] && isModEnabled(state, 'perfect_zhetian')) {
        const v12 = ensureVolume12State(state);
        if (!v12.c03SideQuests) v12.c03SideQuests = {};
        const prev = v12.c03SideQuests[q.id];
        v12.c03SideQuests[q.id] = {
          status: 'completed',
          acceptedAt: prev?.acceptedAt ?? Date.now(),
          completedAt: prev?.completedAt ?? Date.now(),
        };
      }
      if (VOLUME12_C04_SIDE_QUEST_MAP[q.id] && isModEnabled(state, 'perfect_zhetian')) {
        const v12 = ensureVolume12State(state);
        if (!v12.c04SideQuests) v12.c04SideQuests = {};
        const prev = v12.c04SideQuests[q.id];
        v12.c04SideQuests[q.id] = {
          status: 'completed',
          acceptedAt: prev?.acceptedAt ?? Date.now(),
          completedAt: prev?.completedAt ?? Date.now(),
        };
      }
      appendLog(state, 'quest', `任务达成：【${q.title}】，可前往领取奖励！`, 'gold');
    }
  }
}

export function syncQuestProgress(state: GameState): void {
  if (!checkGlobalStateMutationAllowed(state, '同步任务进度').allowed) {
    return;
  }
  const completedNodes = state.exploration?.completedNodes ?? [];
  const puzzles = state.exploration?.puzzles ?? {};
  const questPool = isModEnabled(state, 'perfect_zhetian')
    ? [...QUESTS, ...VOLUME12_C03_RUNTIME_SIDE_QUESTS, ...VOLUME12_C04_RUNTIME_SIDE_QUESTS]
    : QUESTS;
  for (const q of questPool) {
    if (q.modId && !isModEnabled(state, q.modId)) continue;
    const entry = state.quests[q.id];
    if (!entry || entry.status !== 'active') continue;
    q.objectives.forEach((obj, idx) => {
      if (obj.type === 'equip' && state.equipment[obj.targetId as keyof typeof state.equipment]) {
        entry.progress[idx] = obj.required;
      }
      if (obj.type === 'realm' && state.realmIndex >= Number(obj.targetId)) {
        entry.progress[idx] = obj.required;
      }
      if (obj.type === 'boss' && state.defeatedBosses.includes(obj.targetId)) {
        entry.progress[idx] = obj.required;
      }
      if (obj.type === 'gather') {
        const owned = getItemCount(state, obj.targetId);
        if (owned > 0) {
          entry.progress[idx] = Math.max(entry.progress[idx], Math.min(obj.required, owned));
        }
      }
      if (obj.type === 'explore' && completedNodes.includes(obj.targetId)) {
        entry.progress[idx] = obj.required;
      }
      if (obj.type === 'puzzle' && puzzles[obj.targetId]?.solved) {
        entry.progress[idx] = obj.required;
      }
      if (obj.type === 'plot_flag' && (state.lore?.plotFlags ?? []).includes(obj.targetId)) {
        entry.progress[idx] = obj.required;
      }
    });
    if (q.objectives.every((obj, idx) => entry.progress[idx] >= obj.required)) {
      entry.status = 'completed';
      if (VOLUME12_C03_SIDE_QUEST_MAP[q.id] && isModEnabled(state, 'perfect_zhetian')) {
        const v12 = ensureVolume12State(state);
        if (!v12.c03SideQuests) v12.c03SideQuests = {};
        const prev = v12.c03SideQuests[q.id];
        v12.c03SideQuests[q.id] = {
          status: 'completed',
          acceptedAt: prev?.acceptedAt ?? Date.now(),
          completedAt: prev?.completedAt ?? Date.now(),
        };
      }
      if (VOLUME12_C04_SIDE_QUEST_MAP[q.id] && isModEnabled(state, 'perfect_zhetian')) {
        const v12 = ensureVolume12State(state);
        if (!v12.c04SideQuests) v12.c04SideQuests = {};
        const prev = v12.c04SideQuests[q.id];
        v12.c04SideQuests[q.id] = {
          status: 'completed',
          acceptedAt: prev?.acceptedAt ?? Date.now(),
          completedAt: prev?.completedAt ?? Date.now(),
        };
      }
    }
  }
}

export function claimQuestReward(
  state: GameState,
  questId: string
): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '领取任务奖励');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const def = resolveQuestDef(questId);
  const entry = state.quests[questId];
  if (!def || !entry || entry.status !== 'completed') {
    return { ok: false, reason: '任务尚未完成。' };
  }
  if (def.modId && !isModEnabled(state, def.modId)) {
    return { ok: false, reason: '该任务所属 Mod 扩展包尚未启用，无法领取奖励。' };
  }
  if (def.id.startsWith('q_v12_')) {
    const auth = checkV12OperationAuthority(state, 'quest', def.id);
    if (!auth.ok) {
      return { ok: false, reason: auth.reason ?? `权限不足：结算该任务需要 ${auth.requiredLevel}。` };
    }
  }
  const c03Sq = VOLUME12_C03_SIDE_QUEST_MAP[def.id];
  if (c03Sq) {
    const settleCheck = tryTriggerV12C03RewardSettlement(state, def.id, {
      commit: true,
      payRewards: false,
    });
    if (!settleCheck.ok) {
      return { ok: false, reason: settleCheck.reason };
    }
  }
  const c04Sq = VOLUME12_C04_SIDE_QUEST_MAP[def.id];
  if (c04Sq) {
    const settleCheck = tryTriggerV12C04RewardSettlement(state, c04Sq.settlementSourceId, {
      commit: true,
      payRewards: false,
    });
    if (!settleCheck.ok) {
      return { ok: false, reason: settleCheck.reason };
    }
  }

  entry.status = 'claimed';
  const r = def.rewards;
  if (r.copper) state.copper += r.copper;
  if (r.xp) grantPlayerXp(state, r.xp);
  if (r.cultivationXp) state.cultivationXp += r.cultivationXp;
  if (r.spiritStones) state.spiritRoot.spiritStones += r.spiritStones;
  if (r.contribution && state.sect.sectId) state.sect.contribution += r.contribution;
  if (r.items) {
    for (const it of r.items) {
      addItemToInventory(state, it.itemId, it.count);
    }
  }
  if (r.plotFlags) {
    for (const flag of r.plotFlags) {
      grantPlotFlag(state, flag);
    }
  }
  if (r.techniqueId && !state.techniques[r.techniqueId] && TECHNIQUES[r.techniqueId]) {
    const equippedCount = Object.values(state.techniques).filter(
      (t) => t.equipped && isTechniqueActive(state, t.id)
    ).length;
    const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
    state.techniques[r.techniqueId] = {
      id: r.techniqueId,
      level: 1,
      proficiency: 0,
      equipped: equippedCount < maxSlots,
    };
    if (!state.codex.techniques.includes(r.techniqueId)) {
      state.codex.techniques.push(r.techniqueId);
    }
  }

  appendLog(state, 'quest', `领取任务奖励：【${def.title}】完成！`, 'gold');
  if (def.modId === 'perfect_zhetian' && state.aboveHeavens) {
    const plotFlags = state.lore?.plotFlags ?? [];
    const keySet = new Set(state.aboveHeavens.xiKeyEvents ?? []);
    for (const ev of VOLUME11_KEY_EVENTS) {
      if (plotFlags.includes(ev.plotFlag) || ev.linkedQuestId === def.id) {
        keySet.add(ev.id);
      }
    }
    state.aboveHeavens.xiKeyEvents = Array.from(keySet);
    if (typeof def.chapter === 'number' && def.chapter > state.aboveHeavens.currentChapter) {
      state.aboveHeavens.currentChapter = def.chapter;
    }
    if (plotFlags.includes('flag_xi_ch1_complete') && !state.aboveHeavens.completedChapters.includes(1)) {
      state.aboveHeavens.completedChapters.push(1);
    }
    if (plotFlags.includes('flag_xi_ch2_complete') && !state.aboveHeavens.completedChapters.includes(2)) {
      state.aboveHeavens.completedChapters.push(2);
    }
    if (plotFlags.includes('flag_xi_ch3_complete') && !state.aboveHeavens.completedChapters.includes(3)) {
      state.aboveHeavens.completedChapters.push(3);
    }
    if (plotFlags.includes('flag_xi_ch4_complete') && !state.aboveHeavens.completedChapters.includes(4)) {
      state.aboveHeavens.completedChapters.push(4);
    }
    if (plotFlags.includes('flag_v11_volume_completed') && !state.aboveHeavens.completedChapters.includes(5)) {
      state.aboveHeavens.completedChapters.push(5);
    }
    if (def.chapter === 5) {
      state.aboveHeavens.xiEndgamePrerequisites = {
        historyTotalReview: plotFlags.includes('flag_xi_prep_history_audit'),
        crossRegionAnomalyComparison: plotFlags.includes('flag_xi_prep_anomaly_matrix'),
        ancientObservationSystemRestored: plotFlags.includes('flag_xi_prep_facility_restored'),
        sourceInvestigationConclusion: plotFlags.includes('flag_xi_prep_source_conclusion'),
      };
      if (
        def.id === 'q_v11_ch5_08_source_coordinates' &&
        !state.aboveHeavens.xiCoordinateManifestation &&
        state.defeatedBosses.includes(XI_PROJECTION_BOSS_ID)
      ) {
        state.aboveHeavens.xiCoordinateManifestation = {
          resultId: XI_COORDINATE_RESULT_ID,
          manifestedAt: Date.now(),
          questId: 'q_v11_ch5_08_source_coordinates',
          nodeId: 'node_xi_m16_manifest_plateau_coords',
          projectionDefeated: true,
        };
      }
    }
    state.aboveHeavens.canonUltimateTrueBodiesUntouched = true;
  }
  if (r.plotFlags && r.plotFlags.length > 0 && isModEnabled(state, 'perfect_zhetian')) {
    syncAllWorldLore(state);
  }
  if (def.id.startsWith('q_v12_') && isModEnabled(state, 'perfect_zhetian')) {
    if (c03Sq) {
      const v12 = ensureVolume12State(state);
      if (!v12.c03SideQuests) v12.c03SideQuests = {};
      const prev = v12.c03SideQuests[def.id];
      const now = Date.now();
      v12.c03SideQuests[def.id] = {
        status: 'claimed',
        acceptedAt: prev?.acceptedAt ?? now,
        completedAt: prev?.completedAt ?? now,
        claimedAt: now,
        pendingRelicId: c03Sq.rewards.relicId,
      };
      grantUniqueV12C03Relic(state, def.id, now);
    } else if (c04Sq) {
      const v12 = ensureVolume12State(state);
      if (!v12.c04SideQuests) v12.c04SideQuests = {};
      const prev = v12.c04SideQuests[def.id];
      const now = Date.now();
      v12.c04SideQuests[def.id] = {
        status: 'claimed',
        acceptedAt: prev?.acceptedAt ?? now,
        completedAt: prev?.completedAt ?? now,
        claimedAt: now,
        pendingRelicId: c04Sq.rewards.relicId,
      };
      if (VOLUME12_C04_VALID_PREP_FLAG_SET.has(c04Sq.rewards.completionFlag)) {
        if (!v12.c04PrepFlags) v12.c04PrepFlags = [];
        if (!v12.c04PrepFlags.includes(c04Sq.rewards.completionFlag)) {
          v12.c04PrepFlags.push(c04Sq.rewards.completionFlag);
        }
      }
      grantUniqueV12C04Relic(state, def.id, now);
    } else if (def.type === 'side' && def.id.startsWith('q_v12_side_')) {
      grantUniqueV12Relic(state, def.id, Date.now());
    }
    settleV12QuestRewards(state, def.id);
    syncVolume12Progress(state);
  }
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  // Auto-offer next main / breakthrough quests if available
  autoOfferMainQuests(state);
  return { ok: true };
}

export interface QuestDestination {
  tab:
    | 'equipment'
    | 'combat'
    | 'skills'
    | 'crafting'
    | 'cultivation'
    | 'map'
    | 'exploration'
    | 'aboveHeavens'
    | 'volume12'
    | 'chronicle';
  mapId?: string;
  npcId?: string;
  chronicleSubTab?: 'codex' | 'eras' | 'clues';
  mapLocked?: boolean;
  label: string;
  toast?: string;
}

export type QuestNavigationTarget = QuestDestination;

export function resolveQuestDestination(
  state: GameState,
  questId: string
): QuestDestination | null {
  const def = resolveQuestDef(questId);
  if (!def || def.objectives.length === 0) return null;

  const entry = state.quests[questId];
  const nextIdx = def.objectives.findIndex(
    (obj, idx) => (entry?.progress[idx] ?? 0) < obj.required
  );
  const obj = def.objectives[nextIdx >= 0 ? nextIdx : 0];

  switch (obj.type) {
    case 'equip':
      return { tab: 'equipment', label: '角色装备' };
    case 'gather':
      return { tab: 'skills', label: '生活采集' };
    case 'craft':
      return { tab: 'crafting', label: '工坊制作' };
    case 'realm':
      return { tab: 'cultivation', label: '境界修炼' };
    case 'talk': {
      const npc = NPCS[obj.targetId];
      const targetMapId = npc?.mapId;
      const targetMap = targetMapId ? getDisplayMap(state, targetMapId) : undefined;
      if (targetMapId && state.unlockedMaps.includes(targetMapId)) {
        return {
          tab: 'map',
          mapId: targetMapId,
          npcId: npc?.id,
          mapLocked: false,
          label: targetMap ? `前往交谈 · ${targetMap.name}` : '前往交谈',
        };
      }
      return {
        tab: 'map',
        mapId: targetMapId,
        npcId: npc?.id,
        mapLocked: true,
        label: '世界地图',
        toast: targetMap
          ? `目标区域【${targetMap.name}】尚未解锁，请先解锁后再前往与【${npc?.name ?? obj.targetId}】交谈。`
          : '请前往世界地图查看目标人物所在区域。',
      };
    }
    case 'explore':
    case 'puzzle': {
      const targetNode =
        EXPLORATION_NODES.find((n) => n.id === obj.targetId || n.puzzleId === obj.targetId) ??
        VOLUME12_C03_RUNTIME_NEW_NODES.find(
          (n) => n.id === obj.targetId || n.puzzleId === obj.targetId
        ) ??
        VOLUME12_C04_RUNTIME_NEW_NODES.find(
          (n) => n.id === obj.targetId || n.puzzleId === obj.targetId
        );
      if (targetNode) {
        return {
          tab: 'exploration',
          mapId: targetNode.mapId,
          mapLocked: !state.unlockedMaps.includes(targetNode.mapId),
          label: `古迹探索 · ${getDisplayMap(state, targetNode.mapId).name}`,
        };
      }
      if (def.requiredMapId) {
        return {
          tab: 'exploration',
          mapId: def.requiredMapId,
          mapLocked: !state.unlockedMaps.includes(def.requiredMapId),
          label: `古迹探索 · ${getDisplayMap(state, def.requiredMapId).name}`,
        };
      }
      return { tab: 'exploration', label: '古迹探索' };
    }
    case 'plot_flag': {
      const compareDef = XI_ALL_CLUE_COMPARES.find((c) => c.grantsPlotFlag === obj.targetId);
      if (compareDef) {
        return {
          tab: 'chronicle',
          chronicleSubTab: 'clues',
          label: '上苍史录',
        };
      }
      if (def.id.startsWith('q_v11_')) {
        const matchedNode = EXPLORATION_NODES.find(
          (n) => n.mapId !== XI_M17_MAP_ID && n.rewards?.plotFlags?.includes(obj.targetId)
        );
        if (matchedNode) {
          return {
            tab: 'exploration',
            mapId: matchedNode.mapId,
            mapLocked: !state.unlockedMaps.includes(matchedNode.mapId),
            label: `古迹探索 · ${getDisplayMap(state, matchedNode.mapId).name}`,
          };
        }
        return { tab: 'aboveHeavens', label: '上苍之上' };
      }
      return { tab: 'exploration', label: '古迹探索' };
    }
    case 'kill':
    case 'boss': {
      if (obj.targetId === XI_PROJECTION_BOSS_ID) {
        return {
          tab: 'aboveHeavens',
          mapId: 'xi_m16_source_echo_land',
          mapLocked: !state.unlockedMaps.includes('xi_m16_source_echo_land'),
          label: '终局投影挑战 · 上苍之上',
        };
      }
      const targetMapId =
        obj.targetId === 'any_bamboo'
          ? 'bamboo_forest'
          : MONSTERS[obj.targetId]?.mapId;
      const targetMap = targetMapId ? getDisplayMap(state, targetMapId) : undefined;

      if (targetMapId && state.unlockedMaps.includes(targetMapId)) {
        return {
          tab: 'combat',
          mapId: targetMapId,
          mapLocked: false,
          label: targetMap ? `挂机战斗 · ${targetMap.name}` : '挂机战斗',
        };
      }
      return {
        tab: 'map',
        mapId: targetMapId,
        mapLocked: true,
        label: '世界地图',
        toast: targetMap
          ? `目标区域【${targetMap.name}】尚未解锁，请先提升境界后再前往挑战。`
          : '请前往世界地图查看目标区域解锁条件。',
      };
    }
    default:
      return { tab: 'combat', label: '挂机战斗' };
  }
}

export const resolveQuestNavigation = resolveQuestDestination;

export function buyFromNpcShop(
  state: GameState,
  npcId: string,
  itemId: string,
  qty = 1
): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '商铺购买');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const npc = NPCS[npcId];
  const entry = npc?.shopItems?.find((s) => s.itemId === itemId);
  if (!npc || !entry) return { ok: false, reason: '商铺暂无此货物。' };

  const totalCost = entry.price * Math.max(1, qty);
  if (entry.currency === 'copper') {
    if (state.copper < totalCost) return { ok: false, reason: '铜钱不足。' };
    state.copper -= totalCost;
  } else if (entry.currency === 'spiritStones') {
    if (state.spiritRoot.spiritStones < totalCost) return { ok: false, reason: '灵石不足。' };
    state.spiritRoot.spiritStones -= totalCost;
  } else {
    if (state.sect.contribution < totalCost) return { ok: false, reason: '宗门贡献不足。' };
    state.sect.contribution -= totalCost;
  }

  addItemToInventory(state, itemId, qty);
  syncQuestProgress(state);
  appendLog(
    state,
    'system',
    `从 ${npc.name} 处购入【${ITEMS[itemId]?.name ?? itemId}】×${qty}。`
  );
  return { ok: true };
}

export function restAtSafeZone(state: GameState): void {
  if (!checkGlobalStateMutationAllowed(state, '安全区调息').allowed) {
    return;
  }
  const stats = computeDerivedStats(state);
  state.currentHp = stats.maxHp;
  state.currentQi = stats.maxQi;
  appendLog(state, 'system', '在安全区调息静养片刻，气血与内力已完全恢复。', 'jade');
}

export function joinSect(state: GameState, sectId: string): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '拜入宗门');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const sect = SECTS[sectId];
  if (!sect) return { ok: false, reason: '宗门不存在。' };
  if (state.realmIndex < sect.reqRealmIndex) {
    return { ok: false, reason: '当前境界未达入门要求。' };
  }
  if (sect.stage === 'immortal' && state.stage !== 'immortal') {
    return { ok: false, reason: '唯破武入道觉醒灵根者，方可拜入仙门。' };
  }

  state.sect = {
    sectId,
    contribution: state.sect.sectId === sectId ? state.sect.contribution : 20,
    dailyTasksDone: 0,
  };
  appendLog(state, 'system', `正式拜入【${sect.name}】，获赐初始宗门贡献 20 点！`, 'gold');
  return { ok: true };
}

export function doSectContributionTask(state: GameState): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '宗门差事');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  if (!state.sect.sectId || !SECTS[state.sect.sectId]) {
    return { ok: false, reason: '尚未加入任何宗门。' };
  }
  const costCopper = 60 + state.realmIndex * 25;
  if (state.copper < costCopper) {
    return { ok: false, reason: `筹办宗门杂务需要 ${costCopper} 铜钱。` };
  }
  state.copper -= costCopper;
  const gain = 25 + state.realmIndex * 5;
  state.sect.contribution += gain;
  state.sect.dailyTasksDone += 1;
  state.cultivationXp += 40 + state.realmIndex * 20;
  appendLog(
    state,
    'system',
    `完成【${SECTS[state.sect.sectId].name}】宗门差事，获得 ${gain} 点贡献与修为历练。`,
    'jade'
  );
  return { ok: true };
}

export function buyFromSectShop(
  state: GameState,
  itemId: string
): { ok: boolean; reason?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '宗门藏宝阁兑换');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const sect = state.sect.sectId ? SECTS[state.sect.sectId] : undefined;
  if (!sect) return { ok: false, reason: '尚未加入宗门。' };
  const entry = sect.shopItems.find((s) => s.itemId === itemId);
  if (!entry) return { ok: false, reason: '藏宝阁无此物品。' };

  let rankIdx = 0;
  sect.ranks.forEach((r, idx) => {
    if (state.sect.contribution >= r.minContribution) rankIdx = idx;
  });
  if (rankIdx < entry.reqRank) {
    return { ok: false, reason: `需晋升至【${sect.ranks[entry.reqRank].name}】方可兑换。` };
  }
  if (state.sect.contribution < entry.cost) {
    return { ok: false, reason: '宗门贡献不足。' };
  }

  state.sect.contribution -= entry.cost;
  addItemToInventory(state, itemId, 1);
  syncQuestProgress(state);
  appendLog(
    state,
    'loot',
    `以 ${entry.cost} 贡献兑换【${ITEMS[itemId]?.name ?? itemId}】！`,
    'gold'
  );
  return { ok: true };
}
