import { ITEMS } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from '../data/skills';
import { TALENTS } from '../data/talentsData';
import { QUESTS, TECHNIQUES } from '../data/techniques';
import { LEGEND_CHARACTERS, LEGEND_CHARACTER_MAP } from '../data/worldLore';
import { formatCompactCn } from '../format';
import {
  CharacterSideQuestEntry,
  GameState,
  ModPackId,
  ModPackSaveBucket,
  QuestStateEntry,
  TalentProgress,
  WorldLoreState,
} from '../types';
import {
  getCharacterRevealStage,
  getStageContentForLevel,
  syncCharacterReveals,
  VisibleCharacterProfile,
  getVisibleCodexCharacters,
} from './characterRevealSystem';
import { evaluateEncounterGate } from './encounterConditionSystem';
import { createInitialExplorationState } from './explorationSystem';
import { AuraPressureEncounter, discoverHistoricalClue } from './historicalClueSystem';
import { addItemToInventory } from './inventorySystem';
import {
  createDefaultEnabledMods,
  getDisplayMap,
  getDisplayMonster,
  getModToggleLockStatus,
  isModEnabled,
  isTechniqueActive,
  MOD_PACKS,
  MOD_TOGGLE_REALM_LOCK_CONFIG,
} from './modSystem';
import { grantPlotFlag, syncPlotMilestones } from './plotProgressSystem';
import { evaluatePowerGap, PowerGapEvaluation } from './powerTierSystem';
import { acceptQuest, appendLog, syncQuestProgress, syncUnlockedMaps } from './questSystem';
import { computeDerivedStats, getUnlockedTechniqueSlots, grantUnspentAttrPoints } from './statsSystem';
import { ensureTalentsState } from './talentsSystem';
import { cloneTenFiendsState, syncTenFiendsProgress } from './tenFiendsSystem';
import { syncUnlockedEras } from './timelineUnlockSystem';
import { cloneVirtualGodRealmState, syncVirtualGodZones } from './virtualGodRealmSystem';
import { cloneUpperRealmState, syncUpperRealmProgress } from './upperRealmSystem';
import { cloneNineHeavensState, syncNineHeavensProgress } from './nineHeavensSystem';
import { cloneExoticRealmState, syncExoticRealmProgress } from './exoticRealmSystem';
import { cloneBorderWarState, syncBorderWarProgress } from './borderWarSystem';
import { cloneImmortalDomainState, syncImmortalDomainProgress } from './immortalDomainSystem';
import { cloneSeaOfRealmsState, syncSeaOfRealmsProgress } from './seaVoyageSystem';
import {
  cloneUltimateAncientLandState,
  syncUltimateAncientLandProgress,
} from './ultimateAncientLandSystem';
import {
  cloneAboveHeavensState,
  CURRENT_MOD_SCHEMA_VERSION,
  migrateModSaveBucket,
} from './modSaveMigration';
import {
  checkGlobalStateMutationAllowed,
  cloneVolume12State,
  getDeterministicStateNow,
  hasVerifiedV12ClearOriginElixirCrafted,
  hasVerifiedV12ClearOriginElixirCraftedFromParts,
  isValidNowTimestamp,
  sanitizeV12AncestorVictoryEvents,
  sanitizeV12ResearchTransactions,
  syncVolume12Progress,
} from './volume12System';

export function createInitialWorldLoreState(): WorldLoreState {
  return {
    unlockedEras: ['mortal_jianghu'],
    discoveredClues: [],
    acceptedClues: [],
    plotFlags: [],
    characterStages: {
      char_lin_chief: 4,
    },
    characterSideQuests: {},
    completedProjections: [],
    claimedInheritances: [],
    triggeredPressureEvents: [],
  };
}

/**
 * Snapshots Mod-specific state into state.modSaves[modId] so base save & mod save stay separated.
 */
export function snapshotModSaveBucket(
  state: GameState,
  modId: ModPackId,
  now?: number
): ModPackSaveBucket {
  const resolvedNow =
    now !== undefined && isValidNowTimestamp(now) ? now : getDeterministicStateNow(state);
  const modQuestIds = new Set(QUESTS.filter((q) => q.modId === modId).map((q) => q.id));
  const modQuests: Record<string, QuestStateEntry> = {};
  for (const [qid, qp] of Object.entries(state.quests)) {
    if (modQuestIds.has(qid)) {
      modQuests[qid] = JSON.parse(JSON.stringify(qp));
    }
  }
  const modTalents: Record<string, TalentProgress> = {};
  ensureTalentsState(state);
  for (const [tid, tp] of Object.entries(state.talents.entries)) {
    if (TALENTS[tid]?.modId === modId) {
      modTalents[tid] = { ...tp };
    }
  }
  const modBossRespawns: Record<string, number> = {};
  for (const [mid, until] of Object.entries(state.bossRespawns ?? {})) {
    if (MONSTERS[mid]?.modId === modId) {
      modBossRespawns[mid] = until;
    }
  }
  const modPityCounters: Record<string, number> = {};
  for (const [key, count] of Object.entries(state.pityCounters ?? {})) {
    const monsterId = key.split(':')[0];
    if (MONSTERS[monsterId]?.modId === modId) {
      modPityCounters[key] = count;
    }
  }
  const unlockedModMaps = (state.unlockedMaps ?? []).filter((mId) => MAPS[mId]?.modId === modId);
  const currentModCodexItems = (state.codex?.items ?? []).filter(
    (itemId) => ITEMS[itemId]?.modId === modId
  );
  const existingModCodexItems = Array.isArray(state.modSaves?.[modId]?.modCodexItems)
    ? state.modSaves[modId]!.modCodexItems!.filter((itemId) => ITEMS[itemId]?.modId === modId)
    : [];
  const modCodexItems = isModEnabled(state, modId)
    ? Array.from(new Set(currentModCodexItems))
    : Array.from(new Set([...existingModCodexItems, ...currentModCodexItems]));

  const bucket: ModPackSaveBucket = {
    modId,
    modVersion: MOD_PACKS[modId].version,
    schemaVersion: CURRENT_MOD_SCHEMA_VERSION,
    savedAt: resolvedNow,
    updatedAt: resolvedNow,
    lore: JSON.parse(JSON.stringify(state.lore ?? createInitialWorldLoreState())),
    exploration: JSON.parse(JSON.stringify(state.exploration ?? createInitialExplorationState())),
    tenFiends: cloneTenFiendsState(state.tenFiends),
    virtualGodRealm: cloneVirtualGodRealmState(state.virtualGodRealm),
    upperRealm: cloneUpperRealmState(state.upperRealm),
    nineHeavens: cloneNineHeavensState(state.nineHeavens),
    exoticRealm: cloneExoticRealmState(state.exoticRealm),
    borderWar: cloneBorderWarState(state.borderWar),
    immortalDomain: cloneImmortalDomainState(state.immortalDomain),
    seaOfRealms: cloneSeaOfRealmsState(state.seaOfRealms),
    ultimateAncientLand: cloneUltimateAncientLandState(state.ultimateAncientLand),
    aboveHeavens: state.aboveHeavens ? cloneAboveHeavensState(state.aboveHeavens) : undefined,
    volume12: state.volume12
      ? cloneVolume12State(state.volume12, {
          saveId: state.saveId,
          now: resolvedNow,
          plotFlags: state.lore?.plotFlags,
          defeatedBosses: state.defeatedBosses,
          completedNodes: state.exploration?.completedNodes,
          solvedPuzzleIds: Object.entries(state.exploration?.puzzles ?? {})
            .filter(([, rec]) => Boolean(rec?.solved))
            .map(([pId]) => pId),
          claimedQuestIds: Object.entries(state.quests ?? {})
            .filter(([, q]) => q?.status === 'claimed' || q?.status === 'completed')
            .map(([qId]) => qId),
          codexMonsterKills: state.codex?.monsters,
          codexItems: Array.from(new Set([...(state.codex?.items ?? []), ...modCodexItems])),
          researchTransactions: state.v12ResearchTransactions,
          hasExplicitResearchTransactions: Array.isArray(state.v12ResearchTransactions),
          ancestorVictoryEvents: state.v12AncestorVictoryEvents,
          hasExplicitAncestorVictoryEvents: Array.isArray(state.v12AncestorVictoryEvents),
          clearOriginElixirCraftedVerified: hasVerifiedV12ClearOriginElixirCrafted(state),
          realmIndex: state.realmIndex,
        })
      : undefined,
    v12ResearchTransactions: sanitizeV12ResearchTransactions(state.v12ResearchTransactions),
    v12AncestorVictoryEvents: sanitizeV12AncestorVictoryEvents(state.v12AncestorVictoryEvents),
    modQuests,
    pityCounters: modPityCounters,
    modTalents,
    modBossRespawns,
    unlockedModMaps,
    modCodexItems,
    lastActiveMapId: state.currentMapId,
  };
  if (!state.modSaves) state.modSaves = {};
  state.modSaves[modId] = bucket;
  return bucket;
}

/**
 * Master synchronization hook called after breakthroughs, boss kills, and save loads.
 */
export function syncAllWorldLore(state: GameState): void {
  if (!checkGlobalStateMutationAllowed(state, '同步纪元古史进度').allowed) {
    return;
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    syncUnlockedMaps(state);
    return;
  }
  syncPlotMilestones(state);
  syncUnlockedMaps(state);
  syncUnlockedEras(state);
  syncCharacterReveals(state);
  syncTenFiendsProgress(state);
  syncVirtualGodZones(state);
  syncUpperRealmProgress(state);
  syncNineHeavensProgress(state);
  syncExoticRealmProgress(state);
  syncBorderWarProgress(state);
  syncImmortalDomainProgress(state);
  syncSeaOfRealmsProgress(state);
  syncUltimateAncientLandProgress(state);
  syncVolume12Progress(state);
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  snapshotModSaveBucket(state, 'perfect_zhetian');
}

/**
 * Hot-toggles an expansion Mod Pack on/off with full save separation:
 * - Disabling snapshots all Mod progress (lore, exploration, puzzles, Mod quests, pityCounters)
 *   into state.modSaves[modId], NEVER deletes Mod items, cleanly stops any active Mod map/combat/
 *   gathering/crafting timers, and clamps HP/Qi to vanilla stats.
 * - Re-enabling restores the exact Mod bucket and resumes seamlessly without duplicate triggers.
 */
export function toggleModPack(
  state: GameState,
  modId: ModPackId,
  enabled: boolean,
  options?: { bypassRealmLock?: boolean; now?: number }
): { ok: boolean; message: string } {
  const resolvedNow =
    options?.now !== undefined && isValidNowTimestamp(options.now)
      ? options.now
      : getDeterministicStateNow(state);
  const writeGate = checkGlobalStateMutationAllowed(state, '切换 Mod 扩展包', resolvedNow);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const def = MOD_PACKS[modId];
  if (!def) {
    return { ok: false, message: '未找到对应的 Mod 扩展包。' };
  }

  if (!options?.bypassRealmLock) {
    const lockStatus = getModToggleLockStatus(state, modId, enabled);
    if (lockStatus.locked) {
      return {
        ok: false,
        message: lockStatus.reason ?? '当前境界已超越真仙，Mod 状态已永久冻结，不可切换。',
      };
    }
  }

  if (!state.settings.enabledMods) {
    state.settings.enabledMods = createDefaultEnabledMods();
  }
  if (!state.modConfig) {
    state.modConfig = {
      installedMods: {
        perfect_zhetian: {
          enabled: false,
          version: def.version,
          lastToggledAt: resolvedNow,
          realmFreeze: { status: 'unfrozen' },
        },
      },
    };
  }
  if (!state.modSaves) {
    state.modSaves = {};
  }

  const existingFreeze = state.modConfig.installedMods[modId]?.realmFreeze;
  const shouldBeRealmFrozen =
    MOD_TOGGLE_REALM_LOCK_CONFIG.enabled &&
    typeof state.realmIndex === 'number' &&
    Number.isFinite(state.realmIndex) &&
    state.realmIndex > MOD_TOGGLE_REALM_LOCK_CONFIG.lockAfterRealmIndex;
  const nextFreeze =
    options?.bypassRealmLock &&
    ((existingFreeze &&
      (existingFreeze.status === 'frozen_enabled' || existingFreeze.status === 'frozen_disabled')) ||
      shouldBeRealmFrozen)
      ? {
          ...(existingFreeze ?? {}),
          status: enabled ? ('frozen_enabled' as const) : ('frozen_disabled' as const),
          frozenAtRealmIndex: existingFreeze?.frozenAtRealmIndex ?? state.realmIndex,
          frozenAtTimestamp: existingFreeze?.frozenAtTimestamp ?? resolvedNow,
        }
      : existingFreeze;

  const prevEnabled = Boolean(state.settings.enabledMods[modId]);
  if (prevEnabled === enabled) {
    if (options?.bypassRealmLock && nextFreeze) {
      state.modConfig.installedMods[modId] = {
        ...state.modConfig.installedMods[modId],
        enabled,
        version: def.version,
        schemaVersion: CURRENT_MOD_SCHEMA_VERSION,
        lastToggledAt: resolvedNow,
        realmFreeze: nextFreeze,
      };
    }
    return { ok: true, message: `【${def.name}】当前已处于${enabled ? '启用' : '停用'}状态。` };
  }

  if (!enabled) {
    // 1. Snapshot all Mod progress before disabling
    snapshotModSaveBucket(state, modId, resolvedNow);

    // 2. Flip Mod flags OFF
    state.settings.enabledMods[modId] = false;
    state.modConfig.installedMods[modId] = {
      enabled: false,
      version: def.version,
      schemaVersion: CURRENT_MOD_SCHEMA_VERSION,
      lastToggledAt: resolvedNow,
      ...(nextFreeze ? { realmFreeze: nextFreeze } : {}),
    };
    delete state.aboveHeavens;
    delete state.volume12;
    delete state.v12ResearchTransactions;
    delete state.v12AncestorVictoryEvents;

    // 3. Sanitize Mod-only active map / quests / pityCounters / combat / gathering / crafting timers
    const curMap = MAPS[state.currentMapId];
    if (curMap?.modId === modId) {
      state.currentMapId = 'novice_village';
    }
    state.unlockedMaps = state.unlockedMaps.filter(
      (mId) =>
        MAPS[mId]?.modId !== modId &&
        !(
          modId === 'perfect_zhetian' &&
          mId === 'endgame_beyond_jidao_domain' &&
          !(state.defeatedBosses ?? []).includes('end_jidao_10')
        )
    );
    if (state.codex && Array.isArray(state.codex.items)) {
      state.codex.items = state.codex.items.filter((itemId) => ITEMS[itemId]?.modId !== modId);
    }

    const modQuestIds = new Set(QUESTS.filter((q) => q.modId === modId).map((q) => q.id));
    for (const qid of Object.keys(state.quests)) {
      if (modQuestIds.has(qid)) {
        delete state.quests[qid];
      }
    }
    if (state.pityCounters) {
      for (const key of Object.keys(state.pityCounters)) {
        const monsterId = key.split(':')[0];
        if (MONSTERS[monsterId]?.modId === modId) {
          delete state.pityCounters[key];
        }
      }
    }

    let stoppedModActivity = false;
    if (state.activity.type === 'combat') {
      const mDef = MONSTERS[state.activity.monsterId];
      const mapDef = MAPS[state.activity.mapId];
      if (mDef?.modId === modId || mapDef?.modId === modId) {
        state.activity = { type: 'idle' };
        state.combat.activeMonsterId = null;
        state.combat.playerAttackTimer = 0;
        state.combat.monsterAttackTimer = 0;
        state.combat.respawnTimer = 0;
        state.combat.bossPhaseState = undefined;
        stoppedModActivity = true;
      }
    } else if (state.activity.type === 'gathering') {
      const gatherActionId = state.activity.actionId;
      const act = GATHERING_ACTIONS.find((a) => a.id === gatherActionId);
      if (act?.modId === modId) {
        state.activity = { type: 'idle' };
        stoppedModActivity = true;
      }
    } else if (state.activity.type === 'crafting') {
      const craftRecipeId = state.activity.recipeId;
      const rec = CRAFTING_RECIPES.find((r) => r.id === craftRecipeId);
      if (rec?.modId === modId) {
        state.activity = { type: 'idle' };
        stoppedModActivity = true;
      }
    }

    // Clamp HP/Qi cleanly after Mod passive technique bonuses deactivate
    const vanillaStats = computeDerivedStats(state);
    state.currentHp = Math.min(state.currentHp, vanillaStats.maxHp);
    state.currentQi = Math.min(state.currentQi, vanillaStats.maxQi);
    state.lastSavedAt = resolvedNow;
    syncUnlockedMaps(state);

    const msg = `已停用 Mod 扩展包：【${def.name}】${stoppedModActivity ? '（已安全中止扩展挂机活动）' : ''}，已切回纯净原版。所有 Mod 物品、探索、解谜与人物进度均已安全封存！`;
    appendLog(state, 'system', msg, 'jade');
    return { ok: true, message: msg };
  }

  // Enabling Mod Pack: restore prior bucket if present
  state.settings.enabledMods[modId] = true;
  state.modConfig.installedMods[modId] = {
    enabled: true,
    version: def.version,
    schemaVersion: CURRENT_MOD_SCHEMA_VERSION,
    lastToggledAt: resolvedNow,
    ...(nextFreeze ? { realmFreeze: nextFreeze } : {}),
  };

  const rawBucket = state.modSaves[modId];
  const bucket = rawBucket
    ? migrateModSaveBucket(rawBucket, {
        saveId: state.saveId,
        now: resolvedNow,
        defeatedBosses: state.defeatedBosses,
        codexMonsterKills: state.codex?.monsters,
        codexItems: state.codex?.items,
        clearOriginElixirCraftedVerified: hasVerifiedV12ClearOriginElixirCrafted(state),
        realmIndex: state.realmIndex,
      })
    : undefined;
  if (bucket) {
    state.modSaves[modId] = bucket;
    state.lore = JSON.parse(JSON.stringify(bucket.lore));
    state.exploration = JSON.parse(JSON.stringify(bucket.exploration));
    if (bucket.tenFiends) {
      state.tenFiends = cloneTenFiendsState(bucket.tenFiends);
    }
    if (bucket.virtualGodRealm) {
      state.virtualGodRealm = cloneVirtualGodRealmState(bucket.virtualGodRealm);
    }
    if (bucket.upperRealm) {
      state.upperRealm = cloneUpperRealmState(bucket.upperRealm);
    }
    if (bucket.nineHeavens) {
      state.nineHeavens = cloneNineHeavensState(bucket.nineHeavens);
    }
    if (bucket.exoticRealm) {
      state.exoticRealm = cloneExoticRealmState(bucket.exoticRealm);
    }
    if (bucket.borderWar) {
      state.borderWar = cloneBorderWarState(bucket.borderWar);
    }
    if (bucket.immortalDomain) {
      state.immortalDomain = cloneImmortalDomainState(bucket.immortalDomain);
    }
    if (bucket.seaOfRealms) {
      state.seaOfRealms = cloneSeaOfRealmsState(bucket.seaOfRealms);
    }
    if (bucket.ultimateAncientLand) {
      state.ultimateAncientLand = cloneUltimateAncientLandState(bucket.ultimateAncientLand);
    }
    state.aboveHeavens = cloneAboveHeavensState(bucket.aboveHeavens);
    state.v12ResearchTransactions = sanitizeV12ResearchTransactions(
      bucket.v12ResearchTransactions
    );
    state.v12AncestorVictoryEvents = sanitizeV12AncestorVictoryEvents(
      bucket.v12AncestorVictoryEvents
    );
    if (bucket.volume12) {
      const combinedCodexItems = Array.from(
        new Set([...(state.codex?.items ?? []), ...(bucket.modCodexItems ?? [])])
      );
      state.volume12 = cloneVolume12State(bucket.volume12, {
        saveId: state.saveId,
        now: resolvedNow,
        plotFlags: bucket.lore?.plotFlags,
        defeatedBosses: state.defeatedBosses,
        completedNodes: bucket.exploration?.completedNodes,
        solvedPuzzleIds: Object.entries(bucket.exploration?.puzzles ?? {})
          .filter(([, rec]) => Boolean(rec?.solved))
          .map(([pId]) => pId),
        claimedQuestIds: Object.entries(bucket.modQuests ?? {})
          .filter(([, q]) => q?.status === 'claimed' || q?.status === 'completed')
          .map(([qId]) => qId),
        codexMonsterKills: state.codex?.monsters,
        codexItems: combinedCodexItems,
        researchTransactions: state.v12ResearchTransactions,
        hasExplicitResearchTransactions: Array.isArray(bucket.v12ResearchTransactions),
        ancestorVictoryEvents: state.v12AncestorVictoryEvents,
        hasExplicitAncestorVictoryEvents: Array.isArray(bucket.v12AncestorVictoryEvents),
        clearOriginElixirCraftedVerified: hasVerifiedV12ClearOriginElixirCrafted(state),
        realmIndex: state.realmIndex,
      });
    }
    if (!state.pityCounters) state.pityCounters = {};
    for (const [key, count] of Object.entries(bucket.pityCounters ?? {})) {
      const monsterId = key.split(':')[0];
      if (MONSTERS[monsterId]?.modId === modId) {
        state.pityCounters[key] = count;
      }
    }
    for (const [qid, qp] of Object.entries(bucket.modQuests ?? {})) {
      state.quests[qid] = JSON.parse(JSON.stringify(qp));
    }
    if (bucket.modTalents) {
      ensureTalentsState(state);
      for (const [tid, tp] of Object.entries(bucket.modTalents)) {
        state.talents.entries[tid] = { ...tp };
      }
    }
    if (bucket.modBossRespawns) {
      state.bossRespawns = { ...(state.bossRespawns ?? {}), ...bucket.modBossRespawns };
    }
    if (bucket.unlockedModMaps) {
      for (const mId of bucket.unlockedModMaps) {
        if (MAPS[mId]?.modId === modId && !state.unlockedMaps.includes(mId)) {
          state.unlockedMaps.push(mId);
        }
      }
    }
    if (Array.isArray(bucket.modCodexItems) && bucket.modCodexItems.length > 0) {
      if (!state.codex) {
        state.codex = { monsters: {}, items: [], techniques: [], pets: [] };
      }
      const baseItems = Array.isArray(state.codex.items) ? state.codex.items : [];
      const validModItems = bucket.modCodexItems.filter((itemId) => ITEMS[itemId]?.modId === modId);
      state.codex.items = Array.from(new Set([...baseItems, ...validModItems]));
    }
  } else {
    if (!state.exploration) {
      state.exploration = createInitialExplorationState();
    }
    state.aboveHeavens = cloneAboveHeavensState(state.aboveHeavens);
  }

  // Auto-accept Prologue quest once if not already accepted/claimed
  if (!state.quests['q_mod_v1_0_relic']) {
    acceptQuest(state, 'q_mod_v1_0_relic', { bypassPrereqs: true });
  }

  state.lastSavedAt = resolvedNow;
  syncAllWorldLore(state);

  const msg = bucket
    ? `已重新启用 Mod 扩展包：【${def.name}】，原有古史人物、第一卷探索、解谜与保底进度已完整恢复！`
    : `已启用 Mod 扩展包：【${def.name}】，第一卷《石村与大荒》古迹探索、古史人物与纪元星图已生效！`;
  appendLog(state, 'system', msg, 'rare');
  return { ok: true, message: msg };
}

export interface MapCharacterAppearance {
  profile: VisibleCharacterProfile;
  powerGap: PowerGapEvaluation;
  isPrimaryHere: boolean;
}

/**
 * Returns ONLY revealed characters (stage >= 1) associated with a specific map.
 * Stage-0 future legends never leak onto early maps. Returns [] when Mod is disabled.
 */
export function getMapAppearingCharacters(
  state: GameState,
  mapId: string
): MapCharacterAppearance[] {
  if (!isModEnabled(state, 'perfect_zhetian')) return [];
  const visible = getVisibleCodexCharacters(state);
  return visible
    .filter(
      (profile) =>
        profile.definition.primaryMapId === mapId ||
        profile.definition.relatedMapIds.includes(mapId)
    )
    .map((profile) => ({
      profile,
      powerGap: evaluatePowerGap(state, profile.definition.powerTier),
      isPrimaryHere: profile.definition.primaryMapId === mapId,
    }));
}

export interface CharacterInteractionResult {
  ok: boolean;
  type: 'dialogue' | 'aura_pressure' | 'caution' | 'error';
  title: string;
  message: string;
  pressureEncounter?: AuraPressureEncounter;
}

/**
 * Handles player attempting to sense, probe, or visit a revealed character.
 * If the power tier gap is overwhelming, triggers an immersive Aura Pressure forced retreat
 * and prevents inspecting true stats or attacking.
 */
export function interactWithCharacter(
  state: GameState,
  characterId: string
): CharacterInteractionResult {
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, type: 'error', title: '扩展未启用', message: '请先在设置中启用对应 Mod 扩展包。' };
  }
  const char = LEGEND_CHARACTER_MAP[characterId];
  if (!char) {
    return { ok: false, type: 'error', title: '无效目标', message: '未找到此人物记录。' };
  }

  const stage = getCharacterRevealStage(state, characterId);
  if (stage === 0) {
    return { ok: false, type: 'error', title: '尚未结缘', message: '你尚不知晓此人的存在。' };
  }

  const stageContent = getStageContentForLevel(char, stage);
  const gap = evaluatePowerGap(state, char.powerTier);

  if (gap.suppressed) {
    if (!state.lore.triggeredPressureEvents.includes(char.id)) {
      state.lore.triggeredPressureEvents.push(char.id);
    }
    const scene = char.auraPressureScene ?? {
      locationLabel: '未知区域 · 太古遗迹深处',
      lines: [
        '前方古老石殿中，似乎有一道身影盘坐于虚空。',
        '你的神识正在剧烈震颤……',
        '对方甚至没有看你一眼，你的护体真气便已经开始自行溃散。',
        '【境界差距过大，无法探查】',
        '你选择了暂时退去。',
      ],
    };

    if (scene.rewardClueId && !state.lore.discoveredClues.includes(scene.rewardClueId)) {
      discoverHistoricalClue(state, scene.rewardClueId);
    }

    appendLog(
      state,
      'system',
      `试图探查【${stageContent?.displayName ?? '未知强者'}】时遭无上威压震退！境界差距过大，已自行退避。`,
      'cinnabar'
    );

    return {
      ok: true,
      type: 'aura_pressure',
      title: scene.locationLabel,
      message: '境界差距过大，无法探查，被迫暂退。',
      pressureEncounter: {
        characterId: char.id,
        locationLabel: scene.locationLabel,
        warningHeadline: '警告：发现无法识别的生命气息',
        lines: scene.lines,
        playerTier: gap.playerTier,
        targetTier: gap.targetTier,
      },
    };
  }

  if (gap.pressureLevel === 'caution') {
    appendLog(
      state,
      'system',
      `远观【${stageContent?.displayName ?? char.trueName}】，对方气机深沉如渊，尚需进一步提升境界方能论道交锋。`,
      'gold'
    );
    return {
      ok: true,
      type: 'caution',
      title: stageContent?.displayName ?? char.trueName,
      message: gap.warningText ?? '对方实力远超你当前境界，暂且不宜轻举妄动。',
    };
  }

  const dialogueMsg =
    stageContent?.summary ??
    `你与【${stageContent?.displayName ?? char.trueName}】交流片刻，对天地大道又多了一分体悟。`;
  appendLog(
    state,
    'quest',
    `拜访/探查【${stageContent?.displayName ?? char.trueName}】：${dialogueMsg}`,
    'jade'
  );
  return {
    ok: true,
    type: 'dialogue',
    title: stageContent?.displayName ?? char.trueName,
    message: dialogueMsg,
  };
}

/**
 * Completes a character's Historical Projection trial (requires Stage >= 3 and minRealmIndex).
 */
export function completeCharacterProjection(
  state: GameState,
  characterId: string
): { ok: boolean; reason?: string; message?: string } {
  const char = LEGEND_CHARACTER_MAP[characterId];
  if (!char?.projectionTrial) {
    return { ok: false, reason: '该人物暂无历史投影试炼。' };
  }
  const stage = getCharacterRevealStage(state, characterId);
  if (stage < 3) {
    return { ok: false, reason: '尚未触发该人物的历史投影阶段。' };
  }
  if (state.lore.completedProjections.includes(characterId)) {
    return { ok: false, reason: '已完成此项历史投影试炼。' };
  }
  if (state.realmIndex < char.projectionTrial.minRealmIndex) {
    return { ok: false, reason: '当前境界尚不足以承受投影试炼威压。' };
  }

  state.lore.completedProjections.push(characterId);
  state.cultivationXp += char.projectionTrial.rewardCultivationXp;
  if (char.projectionTrial.rewardSpiritStones) {
    state.spiritRoot.spiritStones += char.projectionTrial.rewardSpiritStones;
  }
  grantPlotFlag(state, char.projectionTrial.rewardPlotFlag);

  appendLog(
    state,
    'realm',
    `通过历史投影试炼【${char.projectionTrial.title}】！修为暴涨，对古史秘辛的感悟更进一步。`,
    'gold'
  );

  syncAllWorldLore(state);
  return { ok: true, message: `试炼圆满！【${char.projectionTrial.title}】已铭刻于古史。` };
}

/**
 * Claims a character's full ancient inheritance (requires ALL dual-gate conditions: realm + era + maps + clues + boss + projection).
 */
export function claimCharacterInheritance(
  state: GameState,
  characterId: string
): { ok: boolean; reason?: string; message?: string } {
  const char = LEGEND_CHARACTER_MAP[characterId];
  if (!char?.inheritance) {
    return { ok: false, reason: '该人物暂无完整古史传承可领取。' };
  }
  if (state.lore.claimedInheritances.includes(characterId)) {
    return { ok: false, reason: '已习得此完整传承。' };
  }

  const gate = evaluateEncounterGate(state, char.inheritance.unlockGate);
  if (!gate.passed) {
    return { ok: false, reason: gate.missingReasons[0] ?? '传承条件尚未圆满。' };
  }

  state.lore.claimedInheritances.push(characterId);
  const rewardParts: string[] = [];

  if (char.inheritance.techniqueId && TECHNIQUES[char.inheritance.techniqueId]) {
    const techId = char.inheritance.techniqueId;
    if (!state.techniques[techId]) {
      const maxSlots = getUnlockedTechniqueSlots(state.realmIndex);
      const equippedCount = Object.values(state.techniques).filter(
        (t) => t.equipped && isTechniqueActive(state, t.id)
      ).length;
      state.techniques[techId] = {
        id: techId,
        level: 1,
        proficiency: 0,
        equipped: equippedCount < maxSlots,
      };
      if (!state.codex.techniques.includes(techId)) {
        state.codex.techniques.push(techId);
      }
    }
    rewardParts.push(`习得绝世功法【${TECHNIQUES[techId].name}】`);
  }

  if (char.inheritance.rewardItemId && ITEMS[char.inheritance.rewardItemId]) {
    addItemToInventory(state, char.inheritance.rewardItemId, 1);
    rewardParts.push(`获得【${ITEMS[char.inheritance.rewardItemId].name}】`);
  }

  if (char.inheritance.rewardCultivationXp) {
    state.cultivationXp += char.inheritance.rewardCultivationXp;
    rewardParts.push('获赐无上修为灌顶');
  }

  const summary = `承接【${char.inheritance.title}】：${rewardParts.join('，')}！`;
  appendLog(state, 'realm', summary, 'rare');
  syncAllWorldLore(state);

  return { ok: true, message: summary };
}

export function getTotalLegendCount(): number {
  return LEGEND_CHARACTERS.length;
}

/**
 * Stage 7: Visiting a revealed Legend Character on their map generates an interactive
 * monster-hunting side quest tied to the map/realm.
 */
export function startCharacterVisitQuest(
  state: GameState,
  characterId: string,
  _rng: () => number = Math.random
): { ok: boolean; message: string; quest?: CharacterSideQuestEntry; redirectMapId?: string } {
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先在设置中启用《完美世界 × 遮天》Mod 扩展包。' };
  }
  const char = LEGEND_CHARACTER_MAP[characterId];
  if (!char) return { ok: false, message: '未找到此古史人物。' };
  const stage = getCharacterRevealStage(state, characterId);
  if (stage === 0) return { ok: false, message: '尚未结缘，无法拜访此人。' };

  if (!state.unlockedMaps.includes(char.primaryMapId)) {
    const targetMapName = getDisplayMap(state, char.primaryMapId).name;
    return {
      ok: false,
      redirectMapId: char.primaryMapId,
      message: `尚未解锁【${targetMapName}】，请先解锁该区域后再前往实地拜访！`,
    };
  }

  if (state.currentMapId !== char.primaryMapId) {
    const targetMapName = getDisplayMap(state, char.primaryMapId).name;
    return {
      ok: false,
      redirectMapId: char.primaryMapId,
      message: `请先前往【${targetMapName}】地图实地拜访该人物，方可接取其委托支线！`,
    };
  }

  const gap = evaluatePowerGap(state, char.powerTier);
  if (gap.suppressed) {
    return {
      ok: false,
      message: '对方境界威压深不可测，当前尚不足以承接其试炼委托，请提升境界后再来拜访。',
    };
  }

  if (!state.lore.characterSideQuests) state.lore.characterSideQuests = {};
  const existing = state.lore.characterSideQuests[characterId];
  if (existing && (existing.status === 'active' || existing.status === 'completed')) {
    return {
      ok: true,
      quest: existing,
      message: `已接取支线【${existing.title}】，当前击杀进度 ${existing.currentKills}/${existing.requiredKills}。`,
    };
  }
  if (existing && existing.status === 'claimed') {
    return {
      ok: false,
      quest: existing,
      message: `你已完成【${existing.title}】并领取过该人物的拜访赠礼。`,
    };
  }

  const SAFE_ZONE_ADJACENT_ADVENTURE: Record<string, string[]> = {
    novice_village: ['bamboo_forest'],
    qingfeng_town: ['crimson_mountain'],
    stone_village: ['great_wilderness'],
  };

  const primaryMap = MAPS[char.primaryMapId];
  const candidateAdventureMaps =
    primaryMap?.type === 'adventure'
      ? [char.primaryMapId]
      : [
          ...char.relatedMapIds,
          ...(SAFE_ZONE_ADJACENT_ADVENTURE[char.primaryMapId] ?? []),
        ].filter(
          (mId, idx, arr) =>
            arr.indexOf(mId) === idx &&
            MAPS[mId]?.type === 'adventure' &&
            state.unlockedMaps.includes(mId)
        );

  let chosenMonster = undefined;
  for (const mId of candidateAdventureMaps) {
    const m = Object.values(MONSTERS).find(
      (mob) =>
        mob.mapId === mId &&
        mob.tier === 'normal' &&
        (!mob.modId || isModEnabled(state, mob.modId))
    );
    if (m) {
      chosenMonster = m;
      break;
    }
  }
  if (!chosenMonster) {
    return {
      ok: false,
      message: '当前人物关联的周边试炼冒险地图尚未解锁，请先推进主线并解锁对应区域后再来接取委托！',
    };
  }

  const stageContent = getStageContentForLevel(char, stage);
  const displayName = stageContent?.displayName ?? char.trueName;
  const mobName = getDisplayMonster(state, chosenMonster.id)?.name ?? chosenMonster.name;
  const mapName = getDisplayMap(state, chosenMonster.mapId).name;
  const requiredKills = 999;
  const tierFactor = Math.max(1, state.realmIndex + 1);

  const quest: CharacterSideQuestEntry = {
    id: `csq_${characterId}`,
    characterId,
    title: `${displayName}的试炼委托`,
    description: `${displayName}托付你前往【${mapName}】，清剿 ${requiredKills} 只【${mobName}】以磨砺杀伐道心，完成后返回交付领奖。`,
    targetMapId: chosenMonster.mapId,
    targetMonsterId: chosenMonster.id,
    targetMonsterName: mobName,
    requiredKills,
    currentKills: 0,
    rewardCopper: Math.floor(1200 * tierFactor * 1.4),
    rewardCultivationXp: Math.floor(3500 * Math.pow(1.45, Math.min(tierFactor, 20))),
    rewardSpiritStones: Math.max(5, tierFactor * 3),
    rewardAttrPoints: Math.max(2, Math.floor(tierFactor * 0.6)),
    status: 'active',
  };

  state.lore.characterSideQuests[characterId] = quest;
  const msg = `拜访【${displayName}】触发人物支线【${quest.title}】：需前往【${mapName}】击败 ${requiredKills} 只【${mobName}】！`;
  appendLog(state, 'quest', msg, 'gold');
  return { ok: true, message: msg, quest };
}

export function recordCharacterSideQuestKill(
  state: GameState,
  monsterId: string,
  mapId: string,
  count = 1
): void {
  const quests = state.lore?.characterSideQuests;
  if (!quests || count <= 0) return;
  for (const q of Object.values(quests)) {
    if (q.status !== 'active') continue;
    if (q.targetMonsterId === monsterId || (q.targetMonsterId === '*' && q.targetMapId === mapId)) {
      const prev = q.currentKills;
      q.currentKills = Math.min(q.requiredKills, q.currentKills + count);
      if (q.currentKills >= q.requiredKills) {
        q.status = 'completed';
      }
      if (prev < q.requiredKills && q.currentKills >= q.requiredKills) {
        const char = LEGEND_CHARACTER_MAP[q.characterId];
        const mapName = char ? getDisplayMap(state, char.primaryMapId).name : '对应地图';
        appendLog(
          state,
          'quest',
          `人物支线【${q.title}】击杀目标已达成（${q.currentKills}/${q.requiredKills}）！请前往【${mapName}】交付领奖。`,
          'gold'
        );
      }
    }
  }
}

export function claimCharacterVisitQuest(
  state: GameState,
  characterId: string
): { ok: boolean; message: string } {
  const quests = state.lore?.characterSideQuests;
  const q = quests?.[characterId];
  if (!q) return { ok: false, message: '尚未接取该人物的拜访支线。' };
  if (q.status === 'claimed') return { ok: false, message: '该人物支线奖励已经领取。' };
  if (q.currentKills < q.requiredKills) {
    return {
      ok: false,
      message: `击杀进度尚未完成：需击败【${q.targetMonsterName}】（${q.currentKills}/${q.requiredKills}）。`,
    };
  }
  const char = LEGEND_CHARACTER_MAP[characterId];
  if (char && state.currentMapId !== char.primaryMapId) {
    const mapName = getDisplayMap(state, char.primaryMapId).name;
    return {
      ok: false,
      message: `请返回【${mapName}】地图向该人物交付支线并领取奖励！`,
    };
  }

  q.status = 'claimed';
  state.copper += q.rewardCopper;
  state.cultivationXp += q.rewardCultivationXp;
  state.spiritRoot.spiritStones += q.rewardSpiritStones;
  if (q.rewardAttrPoints > 0) {
    grantUnspentAttrPoints(state, q.rewardAttrPoints);
  }
  const msg = `完成人物支线【${q.title}】！获得铜钱 +${formatCompactCn(q.rewardCopper)}、修为 +${formatCompactCn(q.rewardCultivationXp)}、灵石 +${q.rewardSpiritStones}、属性点 +${q.rewardAttrPoints}！`;
  appendLog(state, 'quest', msg, 'rare');
  return { ok: true, message: msg };
}
