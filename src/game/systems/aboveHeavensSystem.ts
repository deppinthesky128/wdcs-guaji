import {
  XI_ALL_ANOMALIES,
  XI_ALL_CLUE_COMPARES,
  XI_CH1_ANOMALIES,
  XI_CH1_CLUE_COMPARES,
  XI_CH5_ENDGAME_PREREQUISITES,
  XI_COORDINATE_RESULT_ID,
  XI_CROSS_MAP_CHAINS,
  XI_ERA_RELIC_BY_ITEM_ID,
  XI_ERA_RELICS_META,
  XI_M17_MAP_ID,
  XI_PROJECTION_BOSS_ID,
  XI_SPECIAL_EXPLORATIONS,
  VOLUME11_COLLECTION_ACHIEVEMENTS,
  V11_CORRUPTION_CRITICAL_THRESHOLD,
  V11_FINAL_BOSS_ID,
  V11_HIDDEN_BOSS_ID,
  V11_REGION_PURIFICATIONS,
  V11_SAFE_HUB_MAP_ID,
  V11_SEAL_STAGES,
  V11_SHOP_ITEMS,
  V11_SOURCE_NODES,
  V11_SOURCE_REFINEMENT_PATHS,
  XiClueCompareId,
} from '../data/aboveHeavensSystemsData';
import {
  VOLUME11_FORMAL_MAP_IDS,
  VOLUME11_MAIN_MAP_CHAIN,
  VOLUME11_MAPS,
} from '../data/aboveHeavensWorldData';
import { ITEMS } from '../data/items';
import { MONSTERS } from '../data/maps';
import {
  AboveHeavensLogEntry,
  AboveHeavensState,
  GameState,
  V11SourceRefinementId,
  XiAnomalyStrategy,
  XiCivilizationKey,
  XiEraRelicRecord,
} from '../types';
import { addItemToInventory, getItemCount, removeItemFromInventory } from './inventorySystem';
import {
  backfillV11CollectionsFromLegacyData,
  cloneAboveHeavensState,
  computeV11UnlockedCollectionAchievementIds,
  createDefaultAboveHeavensState,
  createDefaultXiCivilizationProgress,
} from './modSaveMigration';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { acceptQuest, appendLog, syncQuestProgress, syncUnlockedMaps } from './questSystem';
import { computeEffectiveV11WeirdDmgBonus } from './v11CombatBalance';
import {
  getV11CorruptionResistance,
  getV11CorruptionTierInfo,
  isV11HazardMap,
} from './v11CorruptionSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

export { cloneAboveHeavensState, createDefaultAboveHeavensState };

export function ensureAboveHeavensState(state: GameState): AboveHeavensState {
  if (!state.aboveHeavens) {
    state.aboveHeavens = createDefaultAboveHeavensState();
  }
  return state.aboveHeavens;
}

function pushV11Log(
  state: GameState,
  category: AboveHeavensLogEntry['category'],
  message: string,
  now = Date.now(),
  highlight: 'gold' | 'jade' | 'rare' | 'cinnabar' = 'jade'
): void {
  const ah = ensureAboveHeavensState(state);
  ah.lastActionNote = message;
  ah.logs.unshift({
    id: `v11_${now}_${Math.random().toString(36).slice(2, 6)}`,
    timestamp: now,
    category,
    message,
  });
  if (ah.logs.length > 60) ah.logs.length = 60;
  appendLog(state, 'system', message, highlight);
}

export interface AboveHeavensEntryEligibility {
  eligible: boolean;
  modEnabled: boolean;
  realmOk: boolean;
  coordsFlagOk: boolean;
  reason?: string;
}

/**
 * Volume 11 Entry Gate:
 * - Requires Mod enabled (perfect_zhetian)
 * - Requires Immortal King realm (realmIndex >= 27)
 * - Requires V10 coordinate handoff flag (flag_v11_above_heavens_coords)
 * - Strictly NEVER mutates V9/V10 aboveHeavensSealed === true historical flags!
 */
export function checkAboveHeavensEntryEligibility(state: GameState): AboveHeavensEntryEligibility {
  const modEnabled = isModEnabled(state, 'perfect_zhetian');
  const realmOk = state.realmIndex >= 27 && state.stage === 'immortal';
  const coordsFlagOk = (state.lore?.plotFlags ?? []).includes('flag_v11_above_heavens_coords');

  if (!modEnabled) {
    return { eligible: false, modEnabled, realmOk, coordsFlagOk, reason: '请先在扩展管理中启用《完美遮天》Mod。' };
  }
  if (!realmOk) {
    return { eligible: false, modEnabled, realmOk, coordsFlagOk, reason: '踏入上苍之上外沿通道需达到【仙王境】（第 28 境 / 索引 27）。' };
  }
  if (!coordsFlagOk) {
    return {
      eligible: false,
      modEnabled,
      realmOk,
      coordsFlagOk,
      reason: '需先在第十卷【终极古地】封存上苍通道坐标（flag_v11_above_heavens_coords）。',
    };
  }
  return { eligible: true, modEnabled, realmOk, coordsFlagOk };
}

export function enterAboveHeavens(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入第十一卷上苍之上', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const check = checkAboveHeavensEntryEligibility(state);
  if (!check.eligible) {
    return { ok: false, message: check.reason ?? '尚未满足第十一卷开启条件。' };
  }

  const ah = ensureAboveHeavensState(state);
  if (!ah.enteredAt) {
    ah.enteredAt = now;
    ah.currentChapter = 1;
    ah.lastCorruptionSettledAt = now;
    ah.v11SourceEssence += 60;
    addItemToInventory(state, 'pill_v11_clear_source_dew', 2);
  }

  grantPlotFlag(state, 'flag_v11_entered_above_heavens');
  for (const mapId of [V11_SAFE_HUB_MAP_ID, 'xi_m01_ember_wasteland']) {
    if (!state.unlockedMaps.includes(mapId)) {
      state.unlockedMaps.push(mapId);
    }
    if (state.exploration && !state.exploration.discoveredMaps.includes(mapId)) {
      state.exploration.discoveredMaps.push(mapId);
    }
  }

  if (!state.quests.q_v11_ch1_01_enter_ember) {
    acceptQuest(state, 'q_v11_ch1_01_enter_ember', { bypassPrereqs: true });
  }

  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg =
    '【第十一卷·上苍之上开启】循终极古地封存坐标，你稳步踏上【上苍·白玉锚界台】与【XI-M01 余烬荒原】，获赠清源净心露 ×2 与 60 上苍源质！';
  pushV11Log(state, 'portal', msg, now, 'gold');
  return { ok: true, message: msg };
}

export function refineV11Source(
  state: GameState,
  pathId: V11SourceRefinementId,
  now = Date.now()
): { ok: boolean; level: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '提炼V11本源道韵', now);
  if (!writeGate.allowed) {
    return { ok: false, level: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return { ok: false, level: 0, message: '请先开启第十一卷【上苍之上】通道。' };
  }
  const ah = state.aboveHeavens;
  const def = V11_SOURCE_REFINEMENT_PATHS.find((p) => p.id === pathId);
  if (!def) {
    return { ok: false, level: 0, message: '未知的源质淬炼路线。' };
  }

  const currentLv = ah.v11SourceRefinement[pathId] ?? 0;
  if (currentLv >= def.maxLevel) {
    return { ok: false, level: currentLv, message: `【${def.name}】已淬炼至圆满（Lv.${def.maxLevel}）。` };
  }

  const nextLv = currentLv + 1;
  const essenceCost = def.costEssencePerLevel * nextLv;
  const itemCost = def.costPerLevel;

  if (ah.v11SourceEssence < essenceCost) {
    return {
      ok: false,
      level: currentLv,
      message: `上苍源质不足（需 ${essenceCost}，当前 ${ah.v11SourceEssence}）。`,
    };
  }
  const have = getItemCount(state, def.costItemId);
  if (have < itemCost) {
    return {
      ok: false,
      level: currentLv,
      message: `缺少【${ITEMS[def.costItemId]?.name ?? def.costItemId}】（${have}/${itemCost}）。`,
    };
  }

  ah.v11SourceEssence -= essenceCost;
  removeItemFromInventory(state, def.costItemId, itemCost);
  ah.v11SourceRefinement[pathId] = nextLv;

  const msg = `【源质淬炼】${def.name} 提升至 Lv.${nextLv}/${def.maxLevel}，上苍抗蚀与破诡真意显著精进！`;
  pushV11Log(state, 'refinement', msg, now, 'jade');
  return { ok: true, level: nextLv, message: msg };
}

export function purifyV11Region(
  state: GameState,
  mapId: string,
  now = Date.now()
): { ok: boolean; progress: number; unlockedMapId?: string; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '净化V11地域', now);
  if (!writeGate.allowed) {
    return { ok: false, progress: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return { ok: false, progress: 0, message: '请先开启第十一卷【上苍之上】通道。' };
  }
  const ah = state.aboveHeavens;
  const def = V11_REGION_PURIFICATIONS.find((r) => r.mapId === mapId);
  if (!def) {
    return { ok: false, progress: 0, message: '该区域不属于九域净化序列。' };
  }
  if (!state.unlockedMaps.includes(mapId)) {
    return { ok: false, progress: 0, message: `【${def.regionName}】尚未解锁，请先净化前置区域。` };
  }

  const current = ah.v11RegionPurification[mapId] ?? 0;
  if (current >= 100) {
    return { ok: false, progress: 100, message: `【${def.regionName}】已完成 100% 区域净化。` };
  }

  const have = getItemCount(state, def.costItemId);
  if (have < def.costPerStep) {
    return {
      ok: false,
      progress: current,
      message: `缺少【${ITEMS[def.costItemId]?.name ?? def.costItemId}】（${have}/${def.costPerStep}）。`,
    };
  }

  removeItemFromInventory(state, def.costItemId, def.costPerStep);
  const nextProgress = Math.min(100, current + def.stepGain);
  ah.v11RegionPurification[mapId] = nextProgress;
  ah.v11SourceEssence += def.rewardEssencePerStep;

  let unlockedMapId: string | undefined;
  if (nextProgress >= 100) {
    grantPlotFlag(state, def.grantsPlotFlagAt100);
    if (def.unlocksNextMapId && !state.unlockedMaps.includes(def.unlocksNextMapId)) {
      state.unlockedMaps.push(def.unlocksNextMapId);
      if (state.exploration && !state.exploration.discoveredMaps.includes(def.unlocksNextMapId)) {
        state.exploration.discoveredMaps.push(def.unlocksNextMapId);
      }
      unlockedMapId = def.unlocksNextMapId;
    }
    syncUnlockedMaps(state);
    syncQuestProgress(state);
  }

  const nextName = unlockedMapId ? VOLUME11_MAPS[unlockedMapId]?.name ?? unlockedMapId : '';
  const msg =
    nextProgress >= 100
      ? `【区域净化圆满】${def.regionName} 净化至 100%（环境系数 M 下降 45%，+${def.rewardEssencePerStep} 源质）` +
        (unlockedMapId ? `，已打通下一域【${nextName}】！` : '！')
      : `【区域净化】${def.regionName} 进度提升至 ${nextProgress}%（+${def.rewardEssencePerStep} 上苍源质）。`;
  pushV11Log(state, 'purification', msg, now, nextProgress >= 100 ? 'gold' : 'jade');
  return { ok: true, progress: nextProgress, unlockedMapId, message: msg };
}

export function discoverV11SourceNode(
  state: GameState,
  nodeId: string,
  now = Date.now()
): { ok: boolean; unlockedHiddenGap?: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '探索V11本源节点', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return { ok: false, message: '请先开启第十一卷【上苍之上】通道。' };
  }
  const ah = state.aboveHeavens;
  const def = V11_SOURCE_NODES.find((n) => n.id === nodeId);
  if (!def) {
    return { ok: false, message: '未知的源质节点。' };
  }
  if (ah.v11DiscoveredSourceNodes.includes(nodeId)) {
    return { ok: false, message: `源质节点【${def.title}】已勘察完毕。` };
  }
  if (!state.unlockedMaps.includes(def.mapId)) {
    return { ok: false, message: `请先解锁【${VOLUME11_MAPS[def.mapId]?.name ?? def.mapId}】。` };
  }
  const purPct = ah.v11RegionPurification[def.mapId] ?? 0;
  if (purPct < def.requiredPurificationMin) {
    return {
      ok: false,
      message: `需先将【${VOLUME11_MAPS[def.mapId]?.name ?? def.mapId}】净化至 ${def.requiredPurificationMin}%（当前 ${purPct}%）。`,
    };
  }

  ah.v11DiscoveredSourceNodes.push(nodeId);
  ah.v11SourceEssence += def.rewardEssence;
  addItemToInventory(state, def.rewardItemId, def.rewardItemCount);
  grantPlotFlag(state, def.grantsPlotFlag);

  let allThreeCluesDone = false;
  const flags = state.lore?.plotFlags ?? [];
  if (
    flags.includes('flag_v11_gap_clue_1') &&
    flags.includes('flag_v11_gap_clue_2') &&
    flags.includes('flag_v11_gap_clue_3')
  ) {
    allThreeCluesDone = true;
  }

  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg =
    `【源质节点勘察】发现【${def.title}】！获 +${def.rewardEssence} 上苍源质与【${ITEMS[def.rewardItemId]?.name ?? def.rewardItemId}】×${def.rewardItemCount}。` +
    (allThreeCluesDone ? ' 三枚时空偏移坐标已集齐，源头回响之地的空间校准已完成！' : '');
  pushV11Log(state, 'node', msg, now, allThreeCluesDone ? 'rare' : 'gold');
  return { ok: true, unlockedHiddenGap: false, message: msg };
}

export function observeM17Periphery(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '观测M17外围异常', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return { ok: false, message: '请先开启第十一卷【上苍之上】通道。' };
  }
  if (!state.unlockedMaps.includes(XI_M17_MAP_ID)) {
    return { ok: false, message: '需先完成第五篇阶段六【不可越过的边界】方可进行终极禁区外围观测。' };
  }
  const ah = ensureAboveHeavensState(state);
  ah.observedM17Peripheral = true;
  ah.canonUltimateTrueBodiesUntouched = true;
  grantPlotFlag(state, 'flag_xi_m17_periphery_observed');
  const msg =
    '【XI-M17 受限参照观测】已完成终极禁区外围只读边界确认：深处核心与原著至高真身依旧维持绝对封印（aboveHeavensSealed / ultimateCoreDeepSealed 保持开启）。';
  pushV11Log(state, 'seal', msg, now, 'rare');
  return { ok: true, message: msg };
}

function appendXiClueRevisionInternal(
  ah: AboveHeavensState,
  clueId: string,
  stageCode: string,
  note: string,
  confidence: string,
  source?: string,
  now = Date.now()
): void {
  if (!ah.xiClueRevisions) ah.xiClueRevisions = {};
  if (!ah.xiClueRevisions[clueId]) ah.xiClueRevisions[clueId] = [];
  const existing = ah.xiClueRevisions[clueId];
  if (existing.some((r) => r.stageCode === stageCode && r.note === note)) return;
  existing.push({ stageCode, note, confidence, source, recordedAt: now });
}

export function reviseCh1HistoricalClue(
  state: GameState,
  clueId: string,
  revision: { stageCode: string; note: string; confidence: string; source?: string },
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '修正V11历史线索', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return { ok: false, message: '请先开启第十一卷【上苍之上】通道。' };
  }
  if (!state.lore.discoveredClues.includes(clueId)) {
    return { ok: false, message: '尚未发现该条永久历史记录，无法追加修订。' };
  }
  const ah = ensureAboveHeavensState(state);
  appendXiClueRevisionInternal(
    ah,
    clueId,
    revision.stageCode,
    revision.note,
    revision.confidence,
    revision.source,
    now
  );
  const msg = `【上苍史录修订】已在保留全部原始证据的前提下，追加【${revision.stageCode}】考证注记。`;
  pushV11Log(state, 'node', msg, now, 'jade');
  return { ok: true, message: msg };
}

function ensureXiCivilizationProgressMap(ah: AboveHeavensState) {
  if (!ah.xiCivilizationProgress) {
    ah.xiCivilizationProgress = createDefaultXiCivilizationProgress();
  }
  return ah.xiCivilizationProgress;
}

export const XI_CIV_TIER2_RESEARCH_POINTS = 60;

export const XI_FORMAL_CIVILIZATION_KEYS: readonly XiCivilizationKey[] = [
  'forging',
  'formation',
  'cultivation',
  'life',
  'observation',
] as const;

/**
 * Shared safe plain-object check:
 * - Rejects null, primitives, arrays, and non-plain prototypes (Date/Map/Set/class instances).
 * - Accepts Object.prototype and Object.create(null).
 * - Wraps prototype inspection in try/catch to guard against throwing Proxy traps.
 */
export function isSafePlainObject(value: unknown): value is Record<string, unknown> {
  try {
    if (value === null || typeof value !== 'object') return false;
    if (Array.isArray(value)) return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
  } catch {
    return false;
  }
}

/**
 * L1: Pure single-civilization tier derivation (0 | 1 | 2).
 * - Does NOT inspect GameState or Mod enabled state.
 * - Does NOT mutate, initialize, or backfill input objects.
 * - Allows extra unknown properties on valid entries; safely reads only indexUnlocked & researchPoints.
 */
export function resolveXiCivilizationTier(entry: unknown): 0 | 1 | 2 {
  if (!isSafePlainObject(entry)) return 0;
  try {
    const indexUnlocked = entry.indexUnlocked;
    if (indexUnlocked !== true) return 0;
    const researchPoints = entry.researchPoints;
    if (
      typeof researchPoints !== 'number' ||
      !Number.isFinite(researchPoints) ||
      researchPoints < 0
    ) {
      return 0;
    }
    return researchPoints >= XI_CIV_TIER2_RESEARCH_POINTS ? 2 : 1;
  } catch {
    return 0;
  }
}

/**
 * L2: Counts how many of the 5 formal civilizations reach at least `minTier` (1 or 2).
 * - Returns 0 when Mod is OFF, container is missing/invalid, `minTier` is not 1|2, or property read throws.
 * - Iterates strictly once per formal key; ignores unknown extra keys; invalid single entries count as 0.
 * - Does NOT create, mutate, or repair any save state.
 */
export function countXiCivilizationsAtLeastTier(state: GameState, minTier: number): number {
  try {
    if (!state || typeof state !== 'object') return 0;
    if (!isModEnabled(state, 'perfect_zhetian')) return 0;
    if (minTier !== 1 && minTier !== 2) return 0;
    const ah = state.aboveHeavens as unknown;
    if (!isSafePlainObject(ah)) return 0;
    const progress = ah.xiCivilizationProgress;
    if (!isSafePlainObject(progress)) return 0;

    let count = 0;
    for (const key of XI_FORMAL_CIVILIZATION_KEYS) {
      let entry: unknown;
      try {
        entry = progress[key];
      } catch {
        entry = undefined;
      }
      if (resolveXiCivilizationTier(entry) >= minTier) {
        count += 1;
      }
    }
    return count;
  } catch {
    return 0;
  }
}

function recordXiCivilizationProgressInternal(
  ah: AboveHeavensState,
  civKey: XiCivilizationKey,
  pointsDelta: number,
  nodeId: string,
  unlockIndex = true
): void {
  const civs = ensureXiCivilizationProgressMap(ah);
  const entry = civs[civKey];
  if (unlockIndex) entry.indexUnlocked = true;
  if (!entry.discoveredNodeIds.includes(nodeId)) {
    entry.discoveredNodeIds.push(nodeId);
    entry.researchPoints = Math.max(0, entry.researchPoints + pointsDelta);
  }
}

export function compareXiHistoricalClues(
  state: GameState,
  compareId: XiClueCompareId,
  now = Date.now()
): { ok: boolean; message: string } {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return { ok: false, message: '请先开启第十一卷【上苍之上】通道。' };
  }
  const def = XI_ALL_CLUE_COMPARES.find((c) => c.id === compareId);
  if (!def) {
    return { ok: false, message: '未知的历史考证拼合项目。' };
  }
  const missing = def.requiredClueIds.filter((cid) => !state.lore.discoveredClues.includes(cid));
  if (missing.length > 0) {
    return {
      ok: false,
      message: `尚缺所需永久历史记录（${def.requiredClueIds.length - missing.length}/${def.requiredClueIds.length}），请先完成对应区域勘测。`,
    };
  }
  const ah = ensureAboveHeavensState(state);
  if (!ah.xiVerifiedClueCompares) ah.xiVerifiedClueCompares = [];
  if (!ah.xiVerifiedClueCompares.includes(def.id)) {
    ah.xiVerifiedClueCompares.push(def.id);
  }
  for (const cid of def.revisionClueIds) {
    appendXiClueRevisionInternal(ah, cid, def.stageCode, def.revisionNote, def.confidence, def.id, now);
  }
  ah.canonUltimateTrueBodiesUntouched = true;
  grantPlotFlag(state, def.grantsPlotFlag);
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  const msg = `【上苍史录 · ${def.title}】${def.revisionNote}`;
  pushV11Log(state, 'node', msg, now, 'gold');
  return { ok: true, message: msg };
}

export function compareCh1HistoricalClues(
  state: GameState,
  compareId: XiClueCompareId,
  now = Date.now()
): { ok: boolean; message: string } {
  return compareXiHistoricalClues(state, compareId, now);
}

export function advanceXiAnomalyObservation(
  state: GameState,
  anomalyId: string,
  action: 'observe' | 'identify' | 'investigate' | { strategy: XiAnomalyStrategy },
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进V11异常观测', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return { ok: false, message: '请先开启第十一卷【上苍之上】通道。' };
  }
  const def = XI_ALL_ANOMALIES.find((a) => a.id === anomalyId);
  if (!def) {
    return { ok: false, message: '未找到指定异常观测条目。' };
  }
  if (!state.unlockedMaps.includes(def.mapId)) {
    return { ok: false, message: `请先解锁【${VOLUME11_MAPS[def.mapId]?.name ?? def.mapId}】。` };
  }

  const ah = ensureAboveHeavensState(state);
  if (!ah.xiAnomalyRecords) ah.xiAnomalyRecords = {};
  const current = ah.xiAnomalyRecords[def.id] ?? {
    anomalyId: def.id,
    anomalyType: def.anomalyType,
    mapId: def.mapId,
    tierReached: 1 as const,
    routeMode: def.routeMode,
    updatedAt: now,
  };

  if (typeof action === 'string') {
    const nextTier: 1 | 2 | 3 =
      action === 'observe'
        ? Math.max(current.tierReached, 1) as 1 | 2 | 3
        : action === 'identify'
          ? Math.max(current.tierReached, 2) as 1 | 2 | 3
          : 3;
    ah.xiAnomalyRecords[def.id] = {
      ...current,
      tierReached: nextTier,
      updatedAt: now,
    };
    if (nextTier >= 1 && def.grantsPlotFlagOnObserve) {
      grantPlotFlag(state, def.grantsPlotFlagOnObserve);
    }
    if (nextTier >= 2 && def.grantsPlotFlagOnIdentify) {
      grantPlotFlag(state, def.grantsPlotFlagOnIdentify);
    }
    syncUnlockedMaps(state);
    syncQuestProgress(state);
    const tierMsg =
      action === 'observe'
        ? def.observationSummary
        : action === 'identify'
          ? def.identificationSummary
          : def.investigationSummary;
    const msg = `【诡异观测 · ${def.title}】${tierMsg}`;
    pushV11Log(state, 'node', msg, now, 'jade');
    return { ok: true, message: msg };
  }

  const { strategy } = action;
  if (!def.allowedStrategies.includes(strategy)) {
    return { ok: false, message: '当前异常不适用该处理策略。' };
  }
  if (
    (strategy === 'seal' || strategy === 'suppress') &&
    def.optionalSealSuppressCost &&
    current.handlingStrategy !== strategy
  ) {
    const have = getItemCount(state, def.optionalSealSuppressCost.itemId);
    if (have < def.optionalSealSuppressCost.count) {
      return {
        ok: false,
        message: `采用「封存/压制」需消耗【${ITEMS[def.optionalSealSuppressCost.itemId]?.name ?? def.optionalSealSuppressCost.itemId}】×${def.optionalSealSuppressCost.count}（当前 ${have}），亦可选择「研究」或「绕行」（0 消耗）。`,
      };
    }
    removeItemFromInventory(
      state,
      def.optionalSealSuppressCost.itemId,
      def.optionalSealSuppressCost.count
    );
  }

  const nextTier = Math.max(current.tierReached, 2) as 1 | 2 | 3;
  ah.xiAnomalyRecords[def.id] = {
    ...current,
    tierReached: nextTier,
    handlingStrategy: strategy,
    updatedAt: now,
  };
  if (def.grantsPlotFlagOnObserve) {
    grantPlotFlag(state, def.grantsPlotFlagOnObserve);
  }
  if (nextTier >= 2 && def.grantsPlotFlagOnIdentify) {
    grantPlotFlag(state, def.grantsPlotFlagOnIdentify);
  }
  if (def.grantsPlotFlagOnHandle) {
    grantPlotFlag(state, def.grantsPlotFlagOnHandle);
  }
  syncQuestProgress(state);
  const labelMap: Record<XiAnomalyStrategy, string> = {
    purify: '净化',
    seal: '封存',
    suppress: '压制',
    study: '研究',
    bypass: '绕行',
  };
  const msg = `【诡异观测 · ${def.title}】已执行「${labelMap[strategy]}」处置并留档（原始历史认知保持独立未篡改）。`;
  pushV11Log(state, 'node', msg, now, 'gold');
  return { ok: true, message: msg };
}

export function syncV11CollectionAchievements(
  state: GameState,
  now = Date.now()
): string[] {
  if (!checkGlobalStateMutationAllowed(state, '同步V11收集成就', now).allowed) { return []; }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens) return [];
  const ah = state.aboveHeavens;
  const before = new Set(ah.xiCollectionAchievements ?? []);
  const next = computeV11UnlockedCollectionAchievementIds(ah);
  ah.xiCollectionAchievements = next;
  const newlyUnlocked: string[] = [];
  for (const achId of next) {
    if (!before.has(achId)) {
      newlyUnlocked.push(achId);
      const def = VOLUME11_COLLECTION_ACHIEVEMENTS.find((a) => a.id === achId);
      if (def) {
        pushV11Log(state, 'node', `【上苍收藏成就达成】${def.title}（${def.conditionText}）`, now, 'gold');
      }
    }
  }
  return newlyUnlocked;
}

export function grantUniqueV11EraRelic(
  state: GameState,
  itemId: string,
  sourceId: string,
  now = Date.now()
): { granted: boolean; recorded: boolean; record?: XiEraRelicRecord } {
  if (!checkGlobalStateMutationAllowed(state, '授予V11纪元遗宝', now).allowed) { return { granted: false, recorded: false }; }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { granted: false, recorded: false };
  }
  const meta = XI_ERA_RELIC_BY_ITEM_ID[itemId];
  if (!meta) {
    return { granted: false, recorded: false };
  }
  const ah = ensureAboveHeavensState(state);
  if (!ah.xiEraRelics) ah.xiEraRelics = {};

  const alreadyRecorded = Boolean(ah.xiEraRelics[itemId]);
  if (!alreadyRecorded) {
    ah.xiEraRelics[itemId] = {
      itemId: meta.itemId,
      code: meta.code,
      category: meta.category,
      acquiredAt: now,
      sourceId,
    };
  }

  let granted = false;
  if (
    !alreadyRecorded &&
    getItemCount(state, itemId) === 0 &&
    !state.codex.items.includes(itemId) &&
    !state.modSaves?.perfect_zhetian?.modCodexItems?.includes(itemId)
  ) {
    addItemToInventory(state, itemId, 1);
    granted = true;
  } else if (!state.codex.items.includes(itemId)) {
    state.codex.items.push(itemId);
  }

  syncV11CollectionAchievements(state, now);
  return { granted, recorded: !alreadyRecorded, record: ah.xiEraRelics[itemId] };
}

export function syncV11EraRelicsFromInventoryAndCodex(
  state: GameState,
  now = Date.now()
): void {
  if (!checkGlobalStateMutationAllowed(state, '同步V11纪元遗宝', now).allowed) { return; }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens) return;
  const ah = state.aboveHeavens;
  const knownIds = new Set<string>([
    ...(state.codex?.items ?? []),
    ...state.inventory.map((it) => it.itemId),
    ...(state.modSaves?.perfect_zhetian?.modCodexItems ?? []),
  ]);
  backfillV11CollectionsFromLegacyData(
    ah,
    knownIds,
    state.exploration?.completedNodes ?? [],
    state.lore?.plotFlags ?? [],
    now
  );
  syncV11CollectionAchievements(state, now);
}

export interface XiEraRelicCollectionSummary {
  ancientOwned: number;
  ancientTotal: number;
  treasureOwned: number;
  treasureTotal: number;
  divineOwned: number;
  divineTotal: number;
  totalOwned: number;
  totalCount: number;
  chainsCompleted: number;
  chainsTotal: number;
  specialExplorationsDone: number;
  specialExplorationsTotal: number;
  unlockedAchievements: string[];
}

export function getXiEraRelicCollectionSummary(
  state: GameState
): XiEraRelicCollectionSummary {
  const chainsTotal = XI_CROSS_MAP_CHAINS.length;
  const specialExplorationsTotal = XI_SPECIAL_EXPLORATIONS.length;
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens) {
    return {
      ancientOwned: 0,
      ancientTotal: 6,
      treasureOwned: 0,
      treasureTotal: 12,
      divineOwned: 0,
      divineTotal: 36,
      totalOwned: 0,
      totalCount: 54,
      chainsCompleted: 0,
      chainsTotal,
      specialExplorationsDone: 0,
      specialExplorationsTotal,
      unlockedAchievements: [],
    };
  }
  const ah = state.aboveHeavens;
  const owned = new Set(Object.keys(ah.xiEraRelics ?? {}));
  let ancientOwned = 0;
  let treasureOwned = 0;
  let divineOwned = 0;
  for (const meta of XI_ERA_RELICS_META) {
    if (!owned.has(meta.itemId)) continue;
    if (meta.category === 'ancient') ancientOwned += 1;
    else if (meta.category === 'treasure') treasureOwned += 1;
    else if (meta.category === 'divine') divineOwned += 1;
  }
  const chainsCompleted = XI_CROSS_MAP_CHAINS.filter((c) =>
    Boolean(ah.xiCrossMapChains?.[c.chainId]?.firstCompletedAt || state.lore.plotFlags.includes(c.flagId))
  ).length;
  const completedNodes = state.exploration?.completedNodes ?? [];
  const specialExplorationsDone = XI_SPECIAL_EXPLORATIONS.filter((sp) =>
    sp.specialNodeIds.every((nid) => completedNodes.includes(nid))
  ).length;

  return {
    ancientOwned,
    ancientTotal: 6,
    treasureOwned,
    treasureTotal: 12,
    divineOwned,
    divineTotal: 36,
    totalOwned: ancientOwned + treasureOwned + divineOwned,
    totalCount: XI_ERA_RELICS_META.length,
    chainsCompleted,
    chainsTotal,
    specialExplorationsDone,
    specialExplorationsTotal,
    unlockedAchievements: [...(ah.xiCollectionAchievements ?? [])],
  };
}

function syncXiCrossMapChainsInternal(
  state: GameState,
  triggerNodeId: string,
  now = Date.now()
): void {
  const ah = ensureAboveHeavensState(state);
  if (!ah.xiCrossMapChains) ah.xiCrossMapChains = {};
  const completed = state.exploration?.completedNodes ?? [];

  for (const chain of XI_CROSS_MAP_CHAINS) {
    const completedStations = chain.stationNodeIds.filter((nid) => completed.includes(nid));
    const existing = ah.xiCrossMapChains[chain.chainId];
    const alreadyFirstDone = Boolean(existing?.firstCompletedAt);
    const allStationsDone = completedStations.length === chain.stationNodeIds.length;

    if (completedStations.length > 0 || existing) {
      ah.xiCrossMapChains[chain.chainId] = {
        chainId: chain.chainId,
        completedStations: Array.from(
          new Set([...(existing?.completedStations ?? []), ...completedStations])
        ),
        firstCompletedAt: existing?.firstCompletedAt,
        repeatClears: existing?.repeatClears ?? 0,
      };
    }

    if (allStationsDone && !alreadyFirstDone) {
      ah.xiCrossMapChains[chain.chainId].firstCompletedAt = now;
      if (!state.lore.plotFlags.includes(chain.flagId)) {
        grantPlotFlag(state, chain.flagId);
      }
      grantUniqueV11EraRelic(state, chain.rewardRelicId, chain.chainId, now);
      if (chain.rewardClueId && !state.lore.discoveredClues.includes(chain.rewardClueId)) {
        state.lore.discoveredClues.push(chain.rewardClueId);
      }
      if (chain.rewardCivKey && chain.rewardCivPoints) {
        recordXiCivilizationProgressInternal(
          ah,
          chain.rewardCivKey,
          chain.rewardCivPoints,
          chain.chainId,
          true
        );
      }
      pushV11Log(
        state,
        'node',
        `【跨图探索链完成 · ${chain.code}】贯通《${chain.title}》（${chain.routeLabel}），已授予唯一纪元藏品并归档！`,
        now,
        'gold'
      );
    } else if (alreadyFirstDone && chain.stationNodeIds.includes(triggerNodeId)) {
      ah.xiCrossMapChains[chain.chainId].repeatClears += 1;
      addItemToInventory(state, chain.repeatRewardItemId, 1);
    }
  }
}

export function syncXiCh1ExplorationSideEffects(
  state: GameState,
  nodeId: string,
  now = Date.now()
): void {
  if (!checkGlobalStateMutationAllowed(state, '同步V11探索副作用', now).allowed) { return; }
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const ah = ensureAboveHeavensState(state);
  if (!ah.xiAnomalyRecords) ah.xiAnomalyRecords = {};
  if (!ah.xiFacilityRestorations) ah.xiFacilityRestorations = {};
  ensureXiCivilizationProgressMap(ah);

  // Chapter 1 side effects
  if (nodeId === 'node_xi_m01_env_anomaly') {
    const prev = ah.xiAnomalyRecords.anom_xi_m01_ash_stagnation;
    ah.xiAnomalyRecords.anom_xi_m01_ash_stagnation = {
      anomalyId: 'anom_xi_m01_ash_stagnation',
      anomalyType: 'environment',
      mapId: 'xi_m01_ember_wasteland',
      tierReached: Math.max(prev?.tierReached ?? 1, 2) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m02_env_echo') {
    const prev = ah.xiAnomalyRecords.anom_xi_m02_crimson_tide;
    ah.xiAnomalyRecords.anom_xi_m02_crimson_tide = {
      anomalyId: 'anom_xi_m02_crimson_tide',
      anomalyType: 'environment',
      mapId: 'xi_m02_crimson_coast',
      tierReached: 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m02_spatial_glimpse') {
    const prev = ah.xiAnomalyRecords.anom_xi_m02_remote_refraction;
    ah.xiAnomalyRecords.anom_xi_m02_remote_refraction = {
      anomalyId: 'anom_xi_m02_remote_refraction',
      anomalyType: 'spatial',
      mapId: 'xi_m02_crimson_coast',
      tierReached: 3,
      routeMode: 'm02_remote',
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_m04_spatial_anomaly',
      'Ch1-03·路径B',
      '【Ch1-03 路径 B 远距初测】于 XI-M02 血色海岸远望裂空台测绘海天空间折光，已合法取得空间异常初步证据。',
      '中（远距初测）',
      'node_xi_m02_spatial_glimpse',
      now
    );
  } else if (nodeId === 'node_xi_m04_spatial_rift') {
    const prev = ah.xiAnomalyRecords.anom_xi_m04_floating_rift;
    ah.xiAnomalyRecords.anom_xi_m04_floating_rift = {
      anomalyId: 'anom_xi_m04_floating_rift',
      anomalyType: 'spatial',
      mapId: 'xi_m04_fractured_stone_plain',
      tierReached: 3,
      routeMode: 'm04_field',
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_m04_spatial_anomaly',
      'Ch1-03·M04详录',
      '【M04 实地详录修订】亲赴 XI-M04 断界石原浮石裂隙近距查验，确认界壁尺规呈无声折断相，可信度由初测升至实地详录。',
      '高（实地详录）',
      'node_xi_m04_spatial_rift',
      now
    );
  } else if (nodeId === 'node_xi_m03_initial_restore') {
    ah.xiFacilityRestorations.xi_fac_m03_pulse_astrolabe = {
      facilityId: 'xi_fac_m03_pulse_astrolabe',
      mapId: 'xi_m03_ancient_palace_ruins',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m03_stable_reading') {
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_m03_palace_dilu',
      'Ch1-06',
      '【Ch1-06 稳定读数注记】测脉铜仪连续校准后指针稳指西北远方，解算得到「失落天城外围坐标」（仅示大型古都所在，未提前揭露五文明全貌）。',
      '高（设施读数已锁定）',
      'node_xi_m03_stable_reading',
      now
    );
  }

  // Chapter 2 side effects
  if (nodeId === 'node_xi_m05_five_traces_scan') {
    for (const key of ['forging', 'formation', 'cultivation', 'life', 'observation'] as const) {
      recordXiCivilizationProgressInternal(ah, key, 20, nodeId, true);
    }
  } else if (nodeId === 'node_xi_m05_artisan_array_audit') {
    recordXiCivilizationProgressInternal(ah, 'forging', 25, nodeId, true);
    recordXiCivilizationProgressInternal(ah, 'formation', 25, nodeId, true);
    ah.xiFacilityRestorations.xi_fac_m05_array_stabilizer = {
      facilityId: 'xi_fac_m05_array_stabilizer',
      mapId: 'xi_m05_lost_sky_city',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m05_cultivation_life_obs_audit') {
    recordXiCivilizationProgressInternal(ah, 'cultivation', 15, nodeId, true);
    recordXiCivilizationProgressInternal(ah, 'life', 15, nodeId, true);
    recordXiCivilizationProgressInternal(ah, 'observation', 15, nodeId, true);
  } else if (nodeId === 'node_xi_m05_anom_stagnant_forge') {
    const prev = ah.xiAnomalyRecords.anom_xi_m05_stagnant_forge;
    ah.xiAnomalyRecords.anom_xi_m05_stagnant_forge = {
      anomalyId: 'anom_xi_m05_stagnant_forge',
      anomalyType: 'sealing',
      mapId: 'xi_m05_lost_sky_city',
      tierReached: Math.max(prev?.tierReached ?? 1, 1) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m06_nonverbal_records') {
    recordXiCivilizationProgressInternal(ah, 'observation', 25, nodeId, true);
    ah.xiFacilityRestorations.xi_fac_m06_stele_calibrator = {
      facilityId: 'xi_fac_m06_stele_calibrator',
      mapId: 'xi_m06_wordless_stele_forest',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m06_anom_blank_echo') {
    const prev = ah.xiAnomalyRecords.anom_xi_m06_blank_echo;
    ah.xiAnomalyRecords.anom_xi_m06_blank_echo = {
      anomalyId: 'anom_xi_m06_blank_echo',
      anomalyType: 'historical',
      mapId: 'xi_m06_wordless_stele_forest',
      tierReached: Math.max(prev?.tierReached ?? 1, 2) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m05_alt_cultivation_archive') {
    recordXiCivilizationProgressInternal(ah, 'cultivation', 20, nodeId, true);
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_ch2_cultivation_path',
      'Ch2-04·M05保底',
      '【Ch2-04 演武残卷馆简录】已在失落天城残卷馆完成修行文明简录验证，无须强制进入 M07 即可合法推进主线。',
      '中（天城残卷简录）',
      nodeId,
      now
    );
  } else if (nodeId === 'node_xi_m07_martial_ruins_field') {
    recordXiCivilizationProgressInternal(ah, 'cultivation', 40, nodeId, true);
    ah.xiFacilityRestorations.xi_fac_m07_martial_projection = {
      facilityId: 'xi_fac_m07_martial_projection',
      mapId: 'xi_m07_myriad_laws_ruins',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_ch2_cultivation_path',
      'Ch2-04·M07详录',
      '【M07 万法遗墟实地详录】亲赴万法演武古台录存修行文明演化详档（原始简录与前证保持完整未删）。',
      '高（M07实地详录）',
      nodeId,
      now
    );
  } else if (nodeId === 'node_xi_m06_alt_life_stele') {
    recordXiCivilizationProgressInternal(ah, 'life', 20, nodeId, true);
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_ch2_life_path',
      'Ch2-04·M06保底',
      '【Ch2-04 碑林枯荣残刻简录】已在无字碑林完成生命文明生态残刻验证，无须强制进入 M08 即可合法推进主线。',
      '中（碑林枯荣简录）',
      nodeId,
      now
    );
  } else if (nodeId === 'node_xi_m08_life_valley_field') {
    recordXiCivilizationProgressInternal(ah, 'life', 40, nodeId, true);
    ah.xiFacilityRestorations.xi_fac_m08_life_conservatory = {
      facilityId: 'xi_fac_m08_life_conservatory',
      mapId: 'xi_m08_silent_destruction_mts',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_ch2_life_path',
      'Ch2-04·M08详录',
      '【M08 寂灭山脉实地详录】深入寂灭山脉生命旧所温养古槽取得详实生态维持记录（保留原证）。',
      '高（M08实地详录）',
      nodeId,
      now
    );
  } else if (nodeId === 'node_xi_m08_anom_wither_bloom') {
    const prev = ah.xiAnomalyRecords.anom_xi_m08_wither_bloom;
    ah.xiAnomalyRecords.anom_xi_m08_wither_bloom = {
      anomalyId: 'anom_xi_m08_wither_bloom',
      anomalyType: 'biological',
      mapId: 'xi_m08_silent_destruction_mts',
      tierReached: Math.max(prev?.tierReached ?? 1, 2) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m05_hearth_restore') {
    ah.xiFacilityRestorations.xi_fac_m05_artisan_hearth = {
      facilityId: 'xi_fac_m05_artisan_hearth',
      mapId: 'xi_m05_lost_sky_city',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
    recordXiCivilizationProgressInternal(ah, 'forging', 30, nodeId, true);
  } else if (nodeId === 'node_xi_m09_hidden_outer_record') {
    ah.xiFacilityRestorations.xi_fac_m09_five_altar_hub = {
      facilityId: 'xi_fac_m09_five_altar_hub',
      mapId: 'xi_m09_ancient_altar',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
    recordXiCivilizationProgressInternal(ah, 'formation', 25, nodeId, true);
    recordXiCivilizationProgressInternal(ah, 'observation', 25, nodeId, true);
  } else if (nodeId === 'node_xi_m09_anom_altar_resonance') {
    const prev = ah.xiAnomalyRecords.anom_xi_m09_altar_resonance;
    ah.xiAnomalyRecords.anom_xi_m09_altar_resonance = {
      anomalyId: 'anom_xi_m09_altar_resonance',
      anomalyType: 'causal',
      mapId: 'xi_m09_ancient_altar',
      tierReached: 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  }

  // Chapter 3 side effects
  if (nodeId === 'node_xi_m10_alt_dark_trench') {
    const prev = ah.xiAnomalyRecords.anom_xi_m10_dark_trench;
    ah.xiAnomalyRecords.anom_xi_m10_dark_trench = {
      anomalyId: 'anom_xi_m10_dark_trench',
      anomalyType: 'environment',
      mapId: 'xi_m10_broken_heaven_battlefield',
      tierReached: Math.max(prev?.tierReached ?? 1, 1) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_ch3_dark_erosion',
      'Ch3-03·M10保底',
      '【Ch3-03 焦黑阵壕初证】已在断天古战场阵壕采得黑暗侵蚀样本，无须强制进入 M11 即可合法推进主线（原始记录保留不变）。',
      '中（M10战场初证）',
      nodeId,
      now
    );
  } else if (nodeId === 'node_xi_m11_black_mist_field') {
    ah.xiFacilityRestorations.xi_fac_m11_mist_monitor = {
      facilityId: 'xi_fac_m11_mist_monitor',
      mapId: 'xi_m11_black_mist_border',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_ch3_dark_erosion',
      'Ch3-03·M11详录',
      '【M11 黑雾边境实地详录】亲赴黑雾边境旧哨观测桩取得黑雾浓度与非黑暗折光边界详档（原证与M10初证并置保留）。',
      '高（M11实地详录）',
      nodeId,
      now
    );
  } else if (nodeId === 'node_xi_m11_anom_black_mist') {
    const prev = ah.xiAnomalyRecords.anom_xi_m11_black_mist_surge;
    ah.xiAnomalyRecords.anom_xi_m11_black_mist_surge = {
      anomalyId: 'anom_xi_m11_black_mist_surge',
      anomalyType: 'environment',
      mapId: 'xi_m11_black_mist_border',
      tierReached: Math.max(prev?.tierReached ?? 1, 2) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m10_anom_non_dark_rift') {
    const prev = ah.xiAnomalyRecords.anom_xi_m10_pre_war_rift;
    ah.xiAnomalyRecords.anom_xi_m10_pre_war_rift = {
      anomalyId: 'anom_xi_m10_pre_war_rift',
      anomalyType: 'spatial',
      mapId: 'xi_m10_broken_heaven_battlefield',
      tierReached: Math.max(prev?.tierReached ?? 1, 1) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m10_alt_weapon_mound') {
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_ch3_war_remains',
      'Ch3-04·M10保底',
      '【Ch3-04 古兵冢初证】已在断天古战场古兵冢完成三类断代初步归档，无须强制进入 M12 即可推进主线（原证不删）。',
      '中（M10战场初证）',
      nodeId,
      now
    );
  } else if (nodeId === 'node_xi_m12_bone_plain_field') {
    ah.xiFacilityRestorations.xi_fac_m12_bone_archive_rack = {
      facilityId: 'xi_fac_m12_bone_archive_rack',
      mapId: 'xi_m12_myriad_bones_plain',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_ch3_war_remains',
      'Ch3-04·M12详录',
      '【M12 万骨战原实地详录】实地查验万骨战原氧化层与苍帝/羽帝外围史迹，确认下层残片年代早于已知黑暗战争（保留原证）。',
      '高（M12实地详录）',
      nodeId,
      now
    );
  } else if (nodeId === 'node_xi_m12_anom_war_remnant') {
    const prev = ah.xiAnomalyRecords.anom_xi_m12_war_remnant_echo;
    ah.xiAnomalyRecords.anom_xi_m12_war_remnant_echo = {
      anomalyId: 'anom_xi_m12_war_remnant_echo',
      anomalyType: 'historical',
      mapId: 'xi_m12_myriad_bones_plain',
      tierReached: Math.max(prev?.tierReached ?? 1, 2) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m10_archive_beacon_restore') {
    ah.xiFacilityRestorations.xi_fac_m10_war_calibrator = {
      facilityId: 'xi_fac_m10_war_calibrator',
      mapId: 'xi_m10_broken_heaven_battlefield',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m13_anom_deep_silence') {
    const prev = ah.xiAnomalyRecords.anom_xi_m13_unclassified_silence;
    ah.xiAnomalyRecords.anom_xi_m13_unclassified_silence = {
      anomalyId: 'anom_xi_m13_unclassified_silence',
      anomalyType: 'causal',
      mapId: 'xi_m13_eternal_silence_valley',
      tierReached: 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m13_echo_relay_study') {
    ah.xiFacilityRestorations.xi_fac_m13_silence_recorder = {
      facilityId: 'xi_fac_m13_silence_recorder',
      mapId: 'xi_m13_eternal_silence_valley',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  }

  // Chapter 4 side effects (P2-D)
  if (nodeId === 'node_xi_m14_triple_obs_site') {
    const prev = ah.xiAnomalyRecords.anom_xi_m14_layered_echo;
    ah.xiAnomalyRecords.anom_xi_m14_layered_echo = {
      anomalyId: 'anom_xi_m14_layered_echo',
      anomalyType: 'historical',
      mapId: 'xi_m14_beyond_shore_wilds',
      tierReached: Math.max(prev?.tierReached ?? 1, 1) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (
    nodeId === 'node_xi_m14_cross_region_archive' ||
    nodeId === 'node_xi_m14_anomaly_mirror_ridge'
  ) {
    const prev = ah.xiAnomalyRecords.anom_xi_m14_spatial_resonance;
    ah.xiAnomalyRecords.anom_xi_m14_spatial_resonance = {
      anomalyId: 'anom_xi_m14_spatial_resonance',
      anomalyType: 'spatial',
      mapId: 'xi_m14_beyond_shore_wilds',
      tierReached: Math.max(prev?.tierReached ?? 1, 1) as 1 | 2 | 3,
      routeMode: nodeId === 'node_xi_m14_anomaly_mirror_ridge' ? 'm14_mirror_ridge' : 'm14_archive',
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
    const isMirrorRidge = nodeId === 'node_xi_m14_anomaly_mirror_ridge';
    appendXiClueRevisionInternal(
      ah,
      'clue_xi_m14_cross_region_anomalies',
      isMirrorRidge ? 'Ch4-03·映照石脊' : 'Ch4-03·比对台',
      isMirrorRidge
        ? '【M14 映照石脊等效采集修订】于彼岸映照石脊采得空间波纹样本并与 M06/M12/M13 并置比对，维持『相似但因果未定』界线（保留全部原证）。'
        : '【M14 跨区比对台初录修订】已于彼岸跨区比对台调取 M06/M12/M13/M14 四域波形样本，严守『相似不等于同源』准则（保留全部原证）。',
      isMirrorRidge ? '高（双节点交叉采录）' : '中（比对台初录）',
      nodeId,
      now
    );
  } else if (nodeId === 'node_xi_m14_outer_obs_restore') {
    ah.xiFacilityRestorations.xi_fac_m14_triple_obs_array = {
      facilityId: 'xi_fac_m14_triple_obs_array',
      mapId: 'xi_m14_beyond_shore_wilds',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m15_ferry_ruins') {
    const prev = ah.xiAnomalyRecords.anom_xi_m15_ferry_drift;
    ah.xiAnomalyRecords.anom_xi_m15_ferry_drift = {
      anomalyId: 'anom_xi_m15_ferry_drift',
      anomalyType: 'environment',
      mapId: 'xi_m15_endless_ferry',
      tierReached: Math.max(prev?.tierReached ?? 1, 1) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m15_ferry_archive_dock_entry') {
    ah.xiFacilityRestorations.xi_fac_m15_ferry_archive_dock = {
      facilityId: 'xi_fac_m15_ferry_archive_dock',
      mapId: 'xi_m15_endless_ferry',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m15_ferry_relay_restore') {
    ah.xiFacilityRestorations.xi_fac_m15_ferry_relay_spire = {
      facilityId: 'xi_fac_m15_ferry_relay_spire',
      mapId: 'xi_m15_endless_ferry',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
    const prev = ah.xiAnomalyRecords.anom_xi_m15_chronicle_interference;
    ah.xiAnomalyRecords.anom_xi_m15_chronicle_interference = {
      anomalyId: 'anom_xi_m15_chronicle_interference',
      anomalyType: 'causal',
      mapId: 'xi_m15_endless_ferry',
      tierReached: Math.max(prev?.tierReached ?? 2, 2) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  }

  // Chapter 5 side effects (P2-E)
  if (nodeId === 'node_xi_m16_five_band_anomaly_matrix') {
    const prev = ah.xiAnomalyRecords.anom_xi_m16_source_resonance;
    ah.xiAnomalyRecords.anom_xi_m16_source_resonance = {
      anomalyId: 'anom_xi_m16_source_resonance',
      anomalyType: 'spatial',
      mapId: 'xi_m16_source_echo_land',
      tierReached: Math.max(prev?.tierReached ?? 1, 1) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m16_restore_main_array') {
    ah.xiFacilityRestorations.xi_fac_m16_obs_main_array = {
      facilityId: 'xi_fac_m16_obs_main_array',
      mapId: 'xi_m16_source_echo_land',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m16_restore_history_core') {
    ah.xiFacilityRestorations.xi_fac_m16_history_record_core = {
      facilityId: 'xi_fac_m16_history_record_core',
      mapId: 'xi_m16_source_echo_land',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m16_restore_echo_calibrator') {
    ah.xiFacilityRestorations.xi_fac_m16_echo_calibrator = {
      facilityId: 'xi_fac_m16_echo_calibrator',
      mapId: 'xi_m16_source_echo_land',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m16_restore_archive_aggregator') {
    ah.xiFacilityRestorations.xi_fac_m16_archive_aggregator = {
      facilityId: 'xi_fac_m16_archive_aggregator',
      mapId: 'xi_m16_source_echo_land',
      stage: 1,
      maxStage: 1,
      restoredAt: now,
    };
  } else if (nodeId === 'node_xi_m16_interrupted_logs') {
    const prev = ah.xiAnomalyRecords.anom_xi_m16_broken_record_gap;
    ah.xiAnomalyRecords.anom_xi_m16_broken_record_gap = {
      anomalyId: 'anom_xi_m16_broken_record_gap',
      anomalyType: 'historical',
      mapId: 'xi_m16_source_echo_land',
      tierReached: Math.max(prev?.tierReached ?? 1, 1) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m16_boundary_audit_pillar') {
    const prev = ah.xiAnomalyRecords.anom_xi_m16_boundary_interference;
    ah.xiAnomalyRecords.anom_xi_m16_boundary_interference = {
      anomalyId: 'anom_xi_m16_boundary_interference',
      anomalyType: 'sealing',
      mapId: 'xi_m16_source_echo_land',
      tierReached: Math.max(prev?.tierReached ?? 1, 1) as 1 | 2 | 3,
      handlingStrategy: prev?.handlingStrategy,
      updatedAt: now,
    };
  } else if (nodeId === 'node_xi_m16_manifest_plateau_coords') {
    if (!ah.xiCoordinateManifestation && state.defeatedBosses.includes(XI_PROJECTION_BOSS_ID)) {
      ah.xiCoordinateManifestation = {
        resultId: XI_COORDINATE_RESULT_ID,
        manifestedAt: now,
        questId: 'q_v11_ch5_08_source_coordinates',
        nodeId: 'node_xi_m16_manifest_plateau_coords',
        projectionDefeated: true,
      };
    }
  }
  syncXiCrossMapChainsInternal(state, nodeId, now);
  syncV11EraRelicsFromInventoryAndCodex(state, now);
  syncXiCh5EndgamePrerequisites(state);
}

export interface XiEndgamePrerequisiteStatus {
  semanticKey: (typeof XI_CH5_ENDGAME_PREREQUISITES)[number]['semanticKey'];
  label: string;
  sourcePlotFlag: string;
  producingStage: string;
  producingQuestId: string;
  satisfied: boolean;
}

export function syncXiCh5EndgamePrerequisites(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens) return;
  const flags = state.lore?.plotFlags ?? [];
  const ah = state.aboveHeavens;
  ah.xiEndgamePrerequisites = {
    historyTotalReview: flags.includes('flag_xi_prep_history_audit'),
    crossRegionAnomalyComparison: flags.includes('flag_xi_prep_anomaly_matrix'),
    ancientObservationSystemRestored: flags.includes('flag_xi_prep_facility_restored'),
    sourceInvestigationConclusion: flags.includes('flag_xi_prep_source_conclusion'),
  };
}

export function getXiEndgamePrerequisiteStatuses(
  state: GameState
): XiEndgamePrerequisiteStatus[] {
  const flags = state.lore?.plotFlags ?? [];
  return XI_CH5_ENDGAME_PREREQUISITES.map((def) => ({
    semanticKey: def.semanticKey,
    label: def.label,
    sourcePlotFlag: def.sourcePlotFlag,
    producingStage: def.producingStage,
    producingQuestId: def.producingQuestId,
    satisfied: flags.includes(def.sourcePlotFlag),
  }));
}

export function canChallengeXiNamelessProjection(state: GameState): {
  ok: boolean;
  reason?: string;
  missingPrerequisites: string[];
} {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return {
      ok: false,
      reason: '请先开启《完美遮天》Mod 与第十一卷【上苍之上】通道。',
      missingPrerequisites: XI_CH5_ENDGAME_PREREQUISITES.map((p) => p.label),
    };
  }
  if (!state.unlockedMaps.includes('xi_m16_source_echo_land')) {
    return {
      ok: false,
      reason: '尚未解锁【XI-M16 源头回响之地】。',
      missingPrerequisites: XI_CH5_ENDGAME_PREREQUISITES.map((p) => p.label),
    };
  }
  const prereqStatuses = getXiEndgamePrerequisiteStatuses(state);
  const missingPrerequisites = prereqStatuses.filter((p) => !p.satisfied).map((p) => p.label);
  if (missingPrerequisites.length > 0) {
    return {
      ok: false,
      reason: `终局投影四项前置未齐备（尚缺：${missingPrerequisites.join('、')}）。`,
      missingPrerequisites,
    };
  }
  const flags = state.lore?.plotFlags ?? [];
  const ch507Claimed = state.quests['q_v11_ch5_07_plateau_echo']?.status === 'claimed';
  if (!ch507Claimed || !flags.includes('flag_xi_e15_projection_descended')) {
    return {
      ok: false,
      reason: '请先完成并领取【Ch5-07 高原回响】任务（在线启动观测体系并降临投影）。',
      missingPrerequisites: [],
    };
  }
  const ch508Status = state.quests['q_v11_ch5_08_source_coordinates']?.status;
  if (ch508Status !== 'active') {
    return {
      ok: false,
      reason: '仅可在接取【Ch5-08 源头的坐标】期间在线发起终局投影挑战。',
      missingPrerequisites: [],
    };
  }
  return { ok: true, missingPrerequisites: [] };
}

export function advanceV11SealStage(
  state: GameState,
  stage: number,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进V11封印阶段', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return { ok: false, message: '请先开启第十一卷【上苍之上】通道。' };
  }
  const ah = state.aboveHeavens;
  const def = V11_SEAL_STAGES.find((s) => s.stage === stage);
  if (!def) {
    return { ok: false, message: '未知的局部封印阶段。' };
  }
  if (ah.v11CompletedSealStages.includes(stage)) {
    return { ok: false, message: `【${def.title}】已完成。` };
  }
  const expectedNext = ah.v11CompletedSealStages.length + 1;
  if (stage !== expectedNext) {
    return { ok: false, message: `封源大阵须循序推进，请先完成第 ${expectedNext} 重局部封印。` };
  }

  const purifiedCount = V11_REGION_PURIFICATIONS.filter(
    (r) => (ah.v11RegionPurification[r.mapId] ?? 0) >= 100
  ).length;
  if (purifiedCount < def.requiredPurifiedRegionsMin) {
    return {
      ok: false,
      message: `需至少完成 ${def.requiredPurifiedRegionsMin} 处上苍区域 100% 净化（当前 ${purifiedCount}/9）。`,
    };
  }
  if (ah.v11DiscoveredSourceNodes.length < def.requiredNodesMin) {
    return {
      ok: false,
      message: `需至少勘察 ${def.requiredNodesMin} 处上苍源质节点（当前 ${ah.v11DiscoveredSourceNodes.length}/9）。`,
    };
  }
  if (def.requiredDefeatedBossId && !state.defeatedBosses.includes(def.requiredDefeatedBossId)) {
    const bossName = MONSTERS[def.requiredDefeatedBossId]?.name ?? def.requiredDefeatedBossId;
    return {
      ok: false,
      message: `需先击败多阶段首领【${bossName}】方可推进此重局部封印。`,
    };
  }
  for (const req of def.costItems) {
    const have = getItemCount(state, req.itemId);
    if (have < req.count) {
      return {
        ok: false,
        message: `缺少封源材料【${ITEMS[req.itemId]?.name ?? req.itemId}】（${have}/${req.count}）。`,
      };
    }
  }

  for (const req of def.costItems) {
    removeItemFromInventory(state, req.itemId, req.count);
  }
  ah.v11CompletedSealStages.push(stage);
  ah.v11SourceEssence += def.rewardEssence;
  ah.currentChapter = Math.max(ah.currentChapter, stage);
  if (!ah.completedChapters.includes(stage)) {
    ah.completedChapters.push(stage);
  }
  // Explicitly preserve canon boundary invariant
  ah.canonUltimateTrueBodiesUntouched = true;
  grantPlotFlag(state, def.grantsPlotFlag);
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = `${def.narrative}（获 +${def.rewardEssence} 上苍源质）`;
  pushV11Log(state, 'seal', msg, now, 'gold');
  return { ok: true, message: msg };
}

export function purchaseV11ShopItem(
  state: GameState,
  shopItemId: string,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '购买V11商店物品', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return { ok: false, message: '请先开启第十一卷【上苍之上】通道。' };
  }
  const ah = state.aboveHeavens;
  const def = V11_SHOP_ITEMS.find((i) => i.id === shopItemId);
  if (!def) {
    return { ok: false, message: '未找到该上苍兑换项。' };
  }
  const bought = ah.v11PurchasedShopCounts[shopItemId] ?? 0;
  if (def.maxPurchases !== undefined && bought >= def.maxPurchases) {
    return { ok: false, message: `【${def.name}】已达限购次数（${bought}/${def.maxPurchases}）。` };
  }
  if (ah.v11SourceEssence < def.costEssence) {
    return {
      ok: false,
      message: `上苍源质不足（需 ${def.costEssence}，当前 ${ah.v11SourceEssence}）。`,
    };
  }

  ah.v11SourceEssence -= def.costEssence;
  ah.v11PurchasedShopCounts[shopItemId] = bought + 1;
  addItemToInventory(state, def.rewardItemId, def.rewardCount);

  const msg = `【上苍兑换】消耗 ${def.costEssence} 源质兑换【${def.name}】！`;
  pushV11Log(state, 'portal', msg, now, 'gold');
  return { ok: true, message: msg };
}

export function recordV11CombatVictory(
  state: GameState,
  monsterId: string,
  kills = 1,
  now = Date.now()
): void {
  if (!checkGlobalStateMutationAllowed(state, '记录V11战斗胜利', now).allowed) { return; }
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) return;
  const monster = MONSTERS[monsterId];
  if (!monster || !monster.isV11WeirdEntity) return;
  const ah = state.aboveHeavens;
  const perKillEssence = monster.tier === 'boss' ? 60 : monster.tier === 'elite' ? 18 : 8;
  ah.v11SourceEssence += perKillEssence * Math.max(1, Math.floor(kills));

  if (monsterId === V11_HIDDEN_BOSS_ID && !ah.v11ClearedHiddenGap) {
    ah.v11ClearedHiddenGap = true;
    pushV11Log(
      state,
      'seal',
      '【隐藏极限达成】你成功击溃 5000T 隐藏首领【无始无终·源隙古影】，留名无始无终之隙！',
      now,
      'rare'
    );
  }
  if (monsterId === XI_PROJECTION_BOSS_ID) {
    ah.xiNamelessProjectionDefeated = true;
    ah.canonUltimateTrueBodiesUntouched = true;
    pushV11Log(
      state,
      'seal',
      '【终局投影击退】你成功击退【高原始祖·无名投影】（非始祖本体），现可前往 M16 封存诡异高原坐标！',
      now,
      'gold'
    );
  }
}

export interface AboveHeavensPassiveBonuses {
  atkPct: number;
  defPct: number;
  hpPct: number;
  /** Capped effective V11 weird-damage bonus (0..0.90) applied in combat */
  weirdDmgBonus: number;
  /** Uncapped raw additive V11 weird-damage bonus before diminishing cap (for audit/telemetry) */
  rawWeirdDmgBonus: number;
  v11CorruptionResist: number;
  v11CorruptionPenaltyMult: number;
}

/**
 * Evaluates Volume 11 combat & anti-corruption bonuses.
 * STRICT ISOLATION: 100% zeroed (penaltyMult = 1.0) when Mod OFF or V11 not entered.
 */
export function evaluateAboveHeavensBonuses(state: GameState): AboveHeavensPassiveBonuses {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.aboveHeavens?.enteredAt) {
    return {
      atkPct: 0,
      defPct: 0,
      hpPct: 0,
      weirdDmgBonus: 0,
      rawWeirdDmgBonus: 0,
      v11CorruptionResist: 0,
      v11CorruptionPenaltyMult: 1.0,
    };
  }

  const ah = state.aboveHeavens;
  let atkPct = 0;
  let defPct = 0;
  let hpPct = 0;
  let rawWeirdDmgBonus = 0;

  for (const path of V11_SOURCE_REFINEMENT_PATHS) {
    const lv = Math.max(0, Math.min(path.maxLevel, ah.v11SourceRefinement[path.id] ?? 0));
    if (lv <= 0) continue;
    atkPct += lv * path.atkPctPerLv;
    defPct += lv * path.defPctPerLv;
    hpPct += lv * path.hpPctPerLv;
    rawWeirdDmgBonus += lv * path.weirdDmgPctPerLv;
  }

  const sealCount = Math.min(5, ah.v11CompletedSealStages.length);
  atkPct += sealCount * 0.025;
  defPct += sealCount * 0.025;
  hpPct += sealCount * 0.03;
  rawWeirdDmgBonus += sealCount * 0.03;

  for (const eq of Object.values(state.equipment)) {
    if (!eq) continue;
    const def = ITEMS[eq.itemId];
    if (!def?.v11Bonuses) continue;
    if (def.modId && !isModEnabled(state, def.modId)) continue;
    if (def.v11Bonuses.weirdDmgPct) rawWeirdDmgBonus += def.v11Bonuses.weirdDmgPct;
    if (def.v11Bonuses.sourceAffinityPct) {
      atkPct += def.v11Bonuses.sourceAffinityPct * 0.5;
      defPct += def.v11Bonuses.sourceAffinityPct * 0.5;
    }
  }

  const weirdDmgBonus = computeEffectiveV11WeirdDmgBonus(rawWeirdDmgBonus);
  const v11CorruptionResist = getV11CorruptionResistance(state);
  const v11CorruptionPenaltyMult = isV11HazardMap(state.currentMapId)
    ? getV11CorruptionTierInfo(ah.v11Corruption).combatMult
    : 1.0;

  return {
    atkPct: Number(atkPct.toFixed(4)),
    defPct: Number(defPct.toFixed(4)),
    hpPct: Number(hpPct.toFixed(4)),
    weirdDmgBonus,
    rawWeirdDmgBonus: Number(rawWeirdDmgBonus.toFixed(4)),
    v11CorruptionResist,
    v11CorruptionPenaltyMult,
  };
}

export interface Volume11ChecklistItem {
  id: string;
  label: string;
  done: boolean;
  detail: string;
}

export function getVolume11CompletionChecklist(state: GameState): Volume11ChecklistItem[] {
  const ah = state.aboveHeavens;
  const purifiedCount = V11_REGION_PURIFICATIONS.filter(
    (r) => (ah?.v11RegionPurification[r.mapId] ?? 0) >= 100
  ).length;
  const totalRefLv = V11_SOURCE_REFINEMENT_PATHS.reduce(
    (s, p) => s + (ah?.v11SourceRefinement[p.id] ?? 0),
    0
  );
  const nodesDone = ah?.v11DiscoveredSourceNodes.length ?? 0;
  const sealsDone = ah?.v11CompletedSealStages.length ?? 0;

  return [
    {
      id: 'v11_entry',
      label: '开启白玉锚界台（第十一卷入口）',
      done: Boolean(ah?.enteredAt),
      detail: ah?.enteredAt ? '已开启' : '待达成仙王境 + V10 上苍坐标',
    },
    {
      id: 'v11_purify_9',
      label: '完成九域区域净化（9/9）',
      done: purifiedCount >= 9,
      detail: `${purifiedCount} / 9 域已 100% 净化`,
    },
    {
      id: 'v11_nodes_9',
      label: '勘察九大上苍源质节点',
      done: nodesDone >= 9,
      detail: `${nodesDone} / 9 处已勘察`,
    },
    {
      id: 'v11_refinement',
      label: '源质淬炼累计达到 Lv.15',
      done: totalRefLv >= 15,
      detail: `当前总淬炼 Lv.${totalRefLv} / 50`,
    },
    {
      id: 'v11_final_boss',
      label: '击退原创终局首领【源头映照之灵】',
      done: state.defeatedBosses.includes(V11_FINAL_BOSS_ID),
      detail: state.defeatedBosses.includes(V11_FINAL_BOSS_ID) ? '已镇压' : '4 阶段 · 1000T HP',
    },
    {
      id: 'v11_seal_5',
      label: '完成五重局部封源终章（5/5）',
      done: sealsDone >= 5,
      detail: `${sealsDone} / 5 重已完成`,
    },
    {
      id: 'v11_hidden_gap',
      label: '【可选隐藏】挑战【无始无终·源隙古影】（5000T）',
      done: Boolean(ah?.v11ClearedHiddenGap),
      detail: ah?.v11ClearedHiddenGap ? '已达成极限荣誉' : '独立挑战，不卡主线',
    },
  ];
}

export interface Volume11DiagnosticCheck {
  id: string;
  label: string;
  passed: boolean;
  detail: string;
}

export function runVolume11Diagnostics(state: GameState): Volume11DiagnosticCheck[] {
  const modOn = isModEnabled(state, 'perfect_zhetian');
  const ah = state.aboveHeavens;
  const mainMapsRegistered =
    Boolean(VOLUME11_MAPS[V11_SAFE_HUB_MAP_ID]) &&
    VOLUME11_FORMAL_MAP_IDS.length === 16 &&
    VOLUME11_MAIN_MAP_CHAIN.every((id) => Boolean(VOLUME11_MAPS[id]));
  const m17Map = VOLUME11_MAPS[XI_M17_MAP_ID];
  const m17RestrictedValid = Boolean(
    m17Map && m17Map.restrictedReference === true && m17Map.zoneType === 'restricted_reference'
  );
  const finalBoss = MONSTERS[V11_FINAL_BOSS_ID];
  const hiddenBoss = MONSTERS[V11_HIDDEN_BOSS_ID];
  const mistPuppet = MONSTERS.v11_mob_mist_puppet;
  const reflectionEcho = MONSTERS.v11_mob_reflection_echo;
  const v9SealedPreserved = !state.seaOfRealms || state.seaOfRealms.aboveHeavensSealed === true;
  const v10SealedPreserved =
    !state.ultimateAncientLand || state.ultimateAncientLand.aboveHeavensSealed === true;
  const resist = getV11CorruptionResistance(state);

  return [
    {
      id: 'v11_diag_maps',
      label: 'V11 地图拓扑完整性（16 正式图 + XI-M17 受限参照区）',
      passed: mainMapsRegistered && m17RestrictedValid,
      detail: `${VOLUME11_FORMAL_MAP_IDS.length} 正式可玩图 + XI-M17 受限参照区已注册`,
    },
    {
      id: 'v11_diag_monster_scale',
      label: 'V11 数值锚定（未受 2x/5x/10x 膨胀）',
      passed:
        mistPuppet?.hp === 5e12 &&
        reflectionEcho?.hp === 280e12 &&
        finalBoss?.hp === 1000e12 &&
        hiddenBoss?.hp === 5000e12,
      detail: `雾傀=${(mistPuppet?.hp ?? 0) / 1e12}T · 畸灵=${(reflectionEcho?.hp ?? 0) / 1e12}T · 终局=${(finalBoss?.hp ?? 0) / 1e12}T · 隐藏=${(hiddenBoss?.hp ?? 0) / 1e12}T`,
    },
    {
      id: 'v11_diag_phases',
      label: '多阶段首领阶段定义（4 位多阶段 Boss）',
      passed:
        (MONSTERS.v11_boss_ashen_ferryman?.phases?.length ?? 0) === 2 &&
        (MONSTERS.v11_boss_mirror_warden?.phases?.length ?? 0) === 3 &&
        (MONSTERS.v11_boss_corridor_herald?.phases?.length ?? 0) === 3 &&
        (finalBoss?.phases?.length ?? 0) === 4 &&
        (hiddenBoss?.phases?.length ?? 0) === 4,
      detail: '摆渡灵(2) / 镜狱使(3) / 守望者(3) / 映照之灵(4) / 源隙古影(4)',
    },
    {
      id: 'v11_diag_seal_invariants',
      label: 'V9/V10 历史封印不变量（aboveHeavensSealed === true）',
      passed: v9SealedPreserved && v10SealedPreserved,
      detail: `V9=${String(v9SealedPreserved)} · V10=${String(v10SealedPreserved)}`,
    },
    {
      id: 'v11_diag_canon_boundary',
      label: '原著红线守护（局部封印原创首领，不触至高真身）',
      passed: !ah || ah.canonUltimateTrueBodiesUntouched === true,
      detail: 'canonUltimateTrueBodiesUntouched === true',
    },
    {
      id: 'v11_diag_corruption_cap',
      label: '上苍侵蚀抗性封顶（<= 50%）与临界线 80',
      passed: resist <= 0.5 && V11_CORRUPTION_CRITICAL_THRESHOLD === 80,
      detail: `当前抗蚀 ${(resist * 100).toFixed(1)}% / 50.0% · 临界线 80`,
    },
    {
      id: 'v11_diag_mod_isolation',
      label: 'Mod 隔离状态',
      passed: modOn ? Boolean(ah) : evaluateAboveHeavensBonuses(state).atkPct === 0,
      detail: modOn ? `Mod 已启用（Schema v${state.modConfig.installedMods.perfect_zhetian?.schemaVersion ?? '?'}）` : 'Mod 关闭，V11 增益全归零',
    },
  ];
}
