import { ITEMS } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from '../data/skills';
import { QUESTS, TECHNIQUES } from '../data/techniques';
import { LEGEND_CHARACTERS, LEGEND_CHARACTER_MAP } from '../data/worldLore';
import { GameState, ModPackId, ModPackSaveBucket, QuestStateEntry, WorldLoreState } from '../types';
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
import { createDefaultEnabledMods, isModEnabled, MOD_PACKS } from './modSystem';
import { grantPlotFlag, syncPlotMilestones } from './plotProgressSystem';
import { evaluatePowerGap, PowerGapEvaluation } from './powerTierSystem';
import { acceptQuest, appendLog, syncQuestProgress, syncUnlockedMaps } from './questSystem';
import { computeDerivedStats, getUnlockedTechniqueSlots } from './statsSystem';
import { cloneTenFiendsState, syncTenFiendsProgress } from './tenFiendsSystem';
import { syncUnlockedEras } from './timelineUnlockSystem';

export function createInitialWorldLoreState(): WorldLoreState {
  return {
    unlockedEras: ['mortal_jianghu'],
    discoveredClues: [],
    plotFlags: [],
    characterStages: {
      char_lin_chief: 4,
    },
    completedProjections: [],
    claimedInheritances: [],
    triggeredPressureEvents: [],
  };
}

/**
 * Snapshots Mod-specific state into state.modSaves[modId] so base save & mod save stay separated.
 */
export function snapshotModSaveBucket(state: GameState, modId: ModPackId): ModPackSaveBucket {
  const modQuestIds = new Set(QUESTS.filter((q) => q.modId === modId).map((q) => q.id));
  const modQuests: Record<string, QuestStateEntry> = {};
  for (const [qid, qp] of Object.entries(state.quests)) {
    if (modQuestIds.has(qid)) {
      modQuests[qid] = JSON.parse(JSON.stringify(qp));
    }
  }
  const bucket: ModPackSaveBucket = {
    modId,
    modVersion: MOD_PACKS[modId].version,
    schemaVersion: 2,
    savedAt: Date.now(),
    updatedAt: Date.now(),
    lore: JSON.parse(JSON.stringify(state.lore ?? createInitialWorldLoreState())),
    exploration: JSON.parse(JSON.stringify(state.exploration ?? createInitialExplorationState())),
    tenFiends: cloneTenFiendsState(state.tenFiends),
    modQuests,
    pityCounters: { ...(state.pityCounters ?? {}) },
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
  if (!isModEnabled(state, 'perfect_zhetian')) {
    syncUnlockedMaps(state);
    return;
  }
  syncPlotMilestones(state);
  syncUnlockedEras(state);
  syncCharacterReveals(state);
  syncTenFiendsProgress(state);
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
  enabled: boolean
): { ok: boolean; message: string } {
  const def = MOD_PACKS[modId];
  if (!def) {
    return { ok: false, message: '未找到对应的 Mod 扩展包。' };
  }

  if (!state.settings.enabledMods) {
    state.settings.enabledMods = createDefaultEnabledMods();
  }
  if (!state.modConfig) {
    state.modConfig = {
      installedMods: {
        perfect_zhetian: { enabled: false, version: def.version, lastToggledAt: Date.now() },
      },
    };
  }
  if (!state.modSaves) {
    state.modSaves = {};
  }

  const prevEnabled = Boolean(state.settings.enabledMods[modId]);
  if (prevEnabled === enabled) {
    return { ok: true, message: `【${def.name}】当前已处于${enabled ? '启用' : '停用'}状态。` };
  }

  if (!enabled) {
    // 1. Snapshot all Mod progress before disabling
    snapshotModSaveBucket(state, modId);

    // 2. Flip Mod flags OFF
    state.settings.enabledMods[modId] = false;
    state.modConfig.installedMods[modId] = {
      enabled: false,
      version: def.version,
      lastToggledAt: Date.now(),
    };

    // 3. Sanitize Mod-only active map / combat / gathering / crafting timers
    const curMap = MAPS[state.currentMapId];
    if (curMap?.modId === modId) {
      state.currentMapId = 'novice_village';
    }
    state.unlockedMaps = state.unlockedMaps.filter((mId) => MAPS[mId]?.modId !== modId);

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
    state.lastSavedAt = Date.now();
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
    lastToggledAt: Date.now(),
  };

  const bucket = state.modSaves[modId];
  if (bucket) {
    state.lore = JSON.parse(JSON.stringify(bucket.lore));
    state.exploration = JSON.parse(JSON.stringify(bucket.exploration));
    if (bucket.tenFiends) {
      state.tenFiends = cloneTenFiendsState(bucket.tenFiends);
    }
    state.pityCounters = { ...(state.pityCounters ?? {}), ...(bucket.pityCounters ?? {}) };
    for (const [qid, qp] of Object.entries(bucket.modQuests ?? {})) {
      state.quests[qid] = JSON.parse(JSON.stringify(qp));
    }
  } else if (!state.exploration) {
    state.exploration = createInitialExplorationState();
  }

  // Auto-accept Prologue quest once if not already accepted/claimed
  if (!state.quests['q_mod_v1_0_relic']) {
    acceptQuest(state, 'q_mod_v1_0_relic');
  }

  state.lastSavedAt = Date.now();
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
      const equippedCount = Object.values(state.techniques).filter((t) => t.equipped).length;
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
