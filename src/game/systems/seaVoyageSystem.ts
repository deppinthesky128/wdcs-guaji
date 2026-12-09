import { ITEMS } from '../data/items';
import {
  DAM_STORM_STAGES,
  DARK_EROSION_RESEARCH_STAGES,
  GUIDING_PALACES,
  SEA_CHAPTERS,
  SEA_ROUTE_NODES,
  SEA_SHOP_ITEMS,
  SEA_SOVEREIGN_BOUNDARIES,
  SEA_TRIALS,
  SEA_VOYAGE_EVENTS,
  SEA_VOYAGER_ARCHIVES,
  WORLD_FRAGMENT_ANOMALIES,
} from '../data/seaOfRealmsSystemsData';
import {
  VOLUME9_ITEMS,
  VOLUME9_MAP_CHAIN,
  VOLUME9_MAPS,
  VOLUME9_MONSTERS,
  VOLUME9_NPCS,
  VOLUME9_PUZZLES,
  VOLUME9_TECHNIQUES,
} from '../data/seaOfRealmsWorldData';
import { TALENT_LIST } from '../data/talentsData';
import {
  GameState,
  SeaChapterId,
  SeaOfRealmsState,
  SeaRouteLayer,
  SeaVoyagePrepOptions,
} from '../types';
import {
  appendSeaVoyageLog,
  applyDarkErosion,
  cloneSeaOfRealmsState,
  createInitialSeaOfRealmsState,
  DARK_PURIFY_METHODS,
  ensureSeaOfRealmsState,
  getDarkErosionTierInfo,
} from './darkErosionSystem';
import { stopActivityIfLeavingCombatMap } from './combatSystem';
import { AuraPressureEncounter } from './historicalClueSystem';
import { addItemToInventory, getItemCount, removeItemFromInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { acceptQuest, appendLog, syncQuestProgress, syncUnlockedMaps } from './questSystem';
import { computeDerivedStats } from './statsSystem';
import {
  evaluateOldSystemRevitalization,
  getRealmSeaCapabilities,
} from './worldLawAnomalySystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

export { createInitialSeaOfRealmsState, cloneSeaOfRealmsState, ensureSeaOfRealmsState };

// =========================================================================
// 1. Voyage Boat Crafting & 5-Tier Upgrade Spec (Facility — NOT Equipment Slot!)
// =========================================================================

export interface BoatUpgradeTierSpec {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  voyageRange: number; // 1..5
  maxStability: number;
  spatialAdapt: number;
  darkWard: number;
  storageCap: number;
  arrayInscriptionLevel: number;
  requiredItems: { itemId: string; count: number }[];
  description: string;
}

export const BOAT_UPGRADE_TIERS: BoatUpgradeTierSpec[] = [
  {
    level: 1,
    title: '一阶 · 初海玄铁渡舟',
    voyageRange: 1,
    maxStability: 100,
    spatialAdapt: 25,
    darkWard: 20,
    storageCap: 12,
    arrayInscriptionLevel: 1,
    requiredItems: [
      { itemId: 'mat_v9_sunken_gold', count: 2 },
      { itemId: 'item_v9_boat_repair_kit', count: 1 },
    ],
    description: '以玄铁、铁木与界海沉金建成基础跨海渡舟，开启初始航道航渡权限。',
  },
  {
    level: 2,
    title: '二阶 · 碎空星纹渡舟',
    voyageRange: 2,
    maxStability: 130,
    spatialAdapt: 45,
    darkWard: 36,
    storageCap: 18,
    arrayInscriptionLevel: 2,
    requiredItems: [
      { itemId: 'mat_v9_sunken_gold', count: 3 },
      { itemId: 'mat_v9_space_shard', count: 2 },
    ],
    description: '铭刻浅层空间星纹，解锁岁月回环、浮陆与枯法三大浅层世界碎片航程。',
  },
  {
    level: 3,
    title: '三阶 · 万界承道渡舟',
    voyageRange: 3,
    maxStability: 165,
    spatialAdapt: 65,
    darkWard: 54,
    storageCap: 24,
    arrayInscriptionLevel: 3,
    requiredItems: [
      { itemId: 'mat_v9_time_shard', count: 2 },
      { itemId: 'mat_v9_world_origin_shard', count: 2 },
      { itemId: 'item_v9_boat_repair_kit', count: 1 },
    ],
    description: '融入世界本源碎片与时光稳固阵，解锁万灵遗园、镜海遗墟与寂灭战场中层航程。',
  },
  {
    level: 4,
    title: '四阶 · 古殿青铜引渡舟',
    voyageRange: 4,
    maxStability: 200,
    spatialAdapt: 82,
    darkWard: 74,
    storageCap: 32,
    arrayInscriptionLevel: 4,
    requiredItems: [
      { itemId: 'mat_v9_palace_remnant', count: 3 },
      { itemId: 'mat_v9_ancient_law_crystal', count: 2 },
    ],
    description: '以接引古殿青铜残材覆甲，可深入接引古殿群与高危黑暗潮汐海域。',
  },
  {
    level: 5,
    title: '五阶 · 望坝御风玄金舟',
    voyageRange: 5,
    maxStability: 240,
    spatialAdapt: 96,
    darkWard: 92,
    storageCap: 40,
    arrayInscriptionLevel: 5,
    requiredItems: [
      { itemId: 'mat_v9_palace_remnant', count: 3 },
      { itemId: 'mat_v9_world_origin_shard', count: 3 },
      { itemId: 'mat_v9_dark_crystal', count: 2 },
    ],
    description: '巅峰级外围远航渡舟，支持抵达堤坝前沿远眺域并在禁忌风暴外围安全撤离（严禁越过堤坝）。',
  },
];

const LAYER_ORDER: Record<SeaRouteLayer, number> = {
  prep: 1,
  shallow: 2,
  mid: 3,
  deep: 4,
  dam_frontier: 5,
};

function unlockV9MapSafely(state: GameState, mapId: string): void {
  if (!VOLUME9_MAPS[mapId]) return;
  if (!state.unlockedMaps.includes(mapId)) {
    state.unlockedMaps.push(mapId);
  }
  if (state.exploration && !state.exploration.discoveredMaps.includes(mapId)) {
    state.exploration.discoveredMaps.push(mapId);
  }
}

function grantTitleIfNew(state: GameState, title: string): void {
  if (!state.combatBuild) return;
  if (!state.combatBuild.unlockedTitles.includes(title)) {
    state.combatBuild.unlockedTitles.push(title);
  }
}

// =========================================================================
// 2. Entry Gate & Chapter Progression
// =========================================================================

export function checkSeaOfRealmsEntry(state: GameState): {
  eligible: boolean;
  reasons: string[];
} {
  const reasons: string[] = [];
  if (!isModEnabled(state, 'perfect_zhetian')) {
    reasons.push('需先启用《完美世界 × 遮天》独立 Mod。');
  }
  if (state.realmIndex < 23) {
    reasons.push('需先突破至【金仙】及以上境界，方可承受界海初潮法则。');
  }
  const hasCoords =
    Boolean(state.lore?.plotFlags?.includes('flag_v9_sea_of_realms_coords')) ||
    Boolean(state.immortalDomain?.seaOfRealmsCoordsDiscovered);
  if (!hasCoords) {
    reasons.push('需先完成第八卷长生古路前段勘测，取得界海初步坐标（flag_v9_sea_of_realms_coords）。');
  }
  return { eligible: reasons.length === 0, reasons };
}

export function enterSeaOfRealms(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入界海', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const gate = checkSeaOfRealmsEntry(state);
  if (!gate.eligible) {
    return { ok: false, message: gate.reasons.join(' ') };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    sea.enteredAt = now;
    sea.currentChapter = 1;
    sea.currentRouteNodeId = 'route_v9_harbor';
    sea.routes['route_v9_harbor'] = {
      status: 'stabilized',
      discoveredAt: now,
      exploredCount: 1,
      anchorStabilized: true,
    };
    sea.routes['route_v9_channel'] = {
      status: 'discovered',
      discoveredAt: now,
      exploredCount: 0,
      anchorStabilized: false,
    };
  }
  unlockV9MapSafely(state, 'v9_sea_harbor_prep');
  unlockV9MapSafely(state, 'v9_sea_initial_channel');
  grantPlotFlag(state, 'flag_v9_ch1_harbor_ready');
  if (!sea.completedChapters.includes(1)) sea.completedChapters.push(1);
  acceptQuest(state, 'q_v9_main_1_first_voyage', { bypassPrereqs: true });
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = '【第九卷 · 界海万界沉浮开启】你循长生古路尽头星标抵达【远航渡口筹备港】，造舟坞、航路星图与旧系统补给体系全面就绪！';
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'voyage', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, message: msg };
}

export function craftOrUpgradeVoyageBoat(
  state: GameState,
  now = Date.now()
): { ok: boolean; level: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '建造/升级界海渡舟', now);
  if (!writeGate.allowed) {
    return { ok: false, level: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, level: 0, message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return { ok: false, level: 0, message: '请先开启第九卷界海远航。' };
  }
  const nextLv = sea.boat.level + 1;
  const spec = BOAT_UPGRADE_TIERS.find((t) => t.level === nextLv);
  if (!spec) {
    return { ok: false, level: sea.boat.level, message: '【界海渡舟】已升至五阶满级（望坝御风玄金舟）。' };
  }

  for (const req of spec.requiredItems) {
    const have = getItemCount(state, req.itemId);
    if (have < req.count) {
      const name = ITEMS[req.itemId]?.name ?? req.itemId;
      return {
        ok: false,
        level: sea.boat.level,
        message: `升级【${spec.title}】需 ${name} ×${req.count}（当前 ${have}）。`,
      };
    }
  }
  for (const req of spec.requiredItems) {
    removeItemFromInventory(state, req.itemId, req.count);
  }

  const oldSynergy = evaluateOldSystemRevitalization(state);
  sea.boat.crafted = true;
  sea.boat.isEquipmentSlotItem = false;
  sea.boat.level = spec.level;
  sea.boat.voyageRange = spec.voyageRange;
  sea.boat.maxStability = spec.maxStability + oldSynergy.voyageStabilityBonus;
  sea.boat.stability = sea.boat.maxStability;
  sea.boat.spatialAdapt = spec.spatialAdapt;
  sea.boat.darkWard = spec.darkWard;
  sea.boat.storageCap = spec.storageCap;
  sea.boat.arrayInscriptionLevel = spec.arrayInscriptionLevel;

  const verb = spec.level === 1 ? '建成' : '升级至';
  const msg = `【界海渡舟${verb}${spec.title}】航程 ${spec.voyageRange}/5 · 稳度上限 ${sea.boat.maxStability}（含旧系统反哺 +${oldSynergy.voyageStabilityBonus}）· 抗黑暗 ${spec.darkWard}%（专属跨海设施，绝不占用装备栏）。`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'voyage', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, level: sea.boat.level, message: msg };
}

export function repairVoyageBoat(
  state: GameState,
  mode: 'kit' | 'harbor_copper' = 'kit',
  now = Date.now()
): { ok: boolean; stability: number; maxStability: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '修缮界海渡舟', now);
  if (!writeGate.allowed) {
    return { ok: false, stability: 0, maxStability: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stability: 0, maxStability: 0, message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.boat.crafted) {
    return { ok: false, stability: 0, maxStability: 0, message: '尚未建造【界海渡舟】。' };
  }
  if (sea.boat.stability >= sea.boat.maxStability) {
    return {
      ok: false,
      stability: sea.boat.stability,
      maxStability: sea.boat.maxStability,
      message: '渡舟龙骨与阵纹完好无损，无需修补。',
    };
  }

  if (mode === 'kit') {
    if (getItemCount(state, 'item_v9_boat_repair_kit') < 1) {
      return {
        ok: false,
        stability: sea.boat.stability,
        maxStability: sea.boat.maxStability,
        message: '缺少【渡舟阵纹修补套件 ×1】，可在锻造工坊以玄铁+铁木+沉金打造，或使用筹备港灵钱修补。',
      };
    }
    removeItemFromInventory(state, 'item_v9_boat_repair_kit', 1);
    sea.boat.stability = sea.boat.maxStability;
  } else {
    const cost = Math.min(state.copper, 5000);
    state.copper -= cost;
    sea.boat.stability = sea.boat.maxStability;
  }

  const msg = `【渡舟修补完成】稳度已恢复至满值 ${sea.boat.stability}/${sea.boat.maxStability}。`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'voyage', msg, now);
  return {
    ok: true,
    stability: sea.boat.stability,
    maxStability: sea.boat.maxStability,
    message: msg,
  };
}

export function advanceSeaChapter(
  state: GameState,
  now = Date.now()
): { ok: boolean; chapter: SeaChapterId; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进界海章节', now);
  if (!writeGate.allowed) {
    return { ok: false, chapter: 1, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, chapter: 1, message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return { ok: false, chapter: 1, message: '请先开启第九卷界海远航。' };
  }
  if (sea.currentChapter >= 6) {
    return { ok: false, chapter: 6, message: '已推进至第九卷终章《堤坝远征》。' };
  }
  const nextCh = (sea.currentChapter + 1) as SeaChapterId;
  const chDef = SEA_CHAPTERS.find((c) => c.chapter === nextCh);
  if (!chDef) {
    return { ok: false, chapter: sea.currentChapter, message: '章节定义缺失。' };
  }

  if (nextCh === 2 && !sea.boat.crafted) {
    return { ok: false, chapter: sea.currentChapter, message: '推进第二章《初渡界海》前请先建造一阶【界海渡舟】。' };
  }
  if (nextCh === 3 && (sea.routes['route_v9_channel']?.exploredCount ?? 0) < 1) {
    return { ok: false, chapter: sea.currentChapter, message: '推进第三章《万界残影》前请先完成首次【初始航道】航渡。' };
  }
  if (nextCh === 4 && sea.fragmentState.completedFragments.length < 2) {
    return { ok: false, chapter: sea.currentChapter, message: '推进第四章《接引古殿》前请先完成至少 2 方破碎世界碎片勘测。' };
  }
  if (nextCh === 5 && sea.repairedPalaces.length < 2) {
    return { ok: false, chapter: sea.currentChapter, message: '推进第五章《黑暗潮汐》前请先修复至少 2 座接引古殿。' };
  }
  if (nextCh === 6 && (sea.darkResearchStage < 2 || state.realmIndex < 26)) {
    return { ok: false, chapter: sea.currentChapter, message: '推进第六章《堤坝远征》需黑暗防护研究 ≥ 2 阶且境界 ≥ 仙尊。' };
  }

  sea.currentChapter = nextCh;
  if (!sea.completedChapters.includes(nextCh)) sea.completedChapters.push(nextCh);
  grantPlotFlag(state, chDef.grantsPlotFlag);

  for (const rId of chDef.unlocksRouteIds) {
    const node = SEA_ROUTE_NODES.find((n) => n.id === rId);
    if (!node) continue;
    const rt = sea.routes[rId];
    if (rt && rt.status === 'unknown') {
      rt.status = node.defaultHighRisk ? 'high_risk' : 'discovered';
      rt.discoveredAt = now;
    }
    unlockV9MapSafely(state, node.mapId);
  }

  if (nextCh === 4) acceptQuest(state, 'q_v9_main_2_guiding_palace', { bypassPrereqs: true });
  if (nextCh === 6) acceptQuest(state, 'q_v9_main_3_dam_overlook', { bypassPrereqs: true });
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = `【第九卷第 ${nextCh} 章 · ${chDef.title}】${chDef.narrativeText}`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'voyage', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, chapter: nextCh, message: msg };
}

// =========================================================================
// 3. Connected Sea Voyage Embarkation & Repeatable Stabilized Fast-Travel
// =========================================================================

export function prepareAndEmbarkVoyage(
  state: GameState,
  targetRouteId: string,
  prep: SeaVoyagePrepOptions = {
    useVoyageRation: false,
    usePurifyPill: false,
    useArrayStabilize: true,
    assistantId: 'harbor_navigator',
  },
  now = Date.now()
): {
  ok: boolean;
  targetRouteId: string;
  eventTriggeredId?: string;
  safeRetreatTriggered: boolean;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '筹备并出航界海', now);
  if (!writeGate.allowed) {
    return { ok: false, targetRouteId, safeRetreatTriggered: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, targetRouteId, safeRetreatTriggered: false, message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return { ok: false, targetRouteId, safeRetreatTriggered: false, message: '请先开启第九卷界海远航。' };
  }
  if (!sea.boat.crafted) {
    return { ok: false, targetRouteId, safeRetreatTriggered: false, message: '请先在筹备港建造【界海渡舟】后再启航。' };
  }

  const target = SEA_ROUTE_NODES.find((n) => n.id === targetRouteId);
  if (!target) {
    return { ok: false, targetRouteId, safeRetreatTriggered: false, message: '未知界海航路节点。' };
  }

  // Realm capability check (Principle 1!)
  const caps = getRealmSeaCapabilities(state.realmIndex);
  if (state.realmIndex < target.requiredRealmIndex || caps.maxLayerIndex < LAYER_ORDER[target.layer]) {
    return {
      ok: false,
      targetRouteId,
      safeRetreatTriggered: false,
      message: `境界承载力不足！前往【${target.name}】需境界索引 ≥ ${target.requiredRealmIndex}（当前 ${caps.realmName}）。`,
    };
  }
  if (sea.boat.voyageRange < target.requiredBoatRange) {
    return {
      ok: false,
      targetRouteId,
      safeRetreatTriggered: false,
      message: `渡舟航程不足！前往【${target.name}】需渡舟等级 ≥ ${target.requiredBoatRange} 阶（当前 ${sea.boat.level} 阶）。`,
    };
  }

  // Connectivity check: target must either be harbor, already discovered/explored/stabilized, or have an explored/stabilized entryFrom
  const currentEntry = sea.routes[targetRouteId];
  const hasConnectedPrerequisite =
    target.entryFrom.length === 0 ||
    target.entryFrom.some((prevId) => {
      const prev = sea.routes[prevId];
      return prev && (prev.status === 'explored' || prev.status === 'stabilized');
    });

  if (!hasConnectedPrerequisite && currentEntry?.status === 'unknown') {
    return {
      ok: false,
      targetRouteId,
      safeRetreatTriggered: false,
      message: `航路尚未联通！请先探索前置航道节点后再向【${target.name}】启航。`,
    };
  }

  // Apply voyage prep items & old-system revitalization (verify stability BEFORE consuming items!)
  const oldSynergy = evaluateOldSystemRevitalization(state);
  let stabilityDiscount = caps.stabilityDiscountPct;
  let erosionDiscount = oldSynergy.erosionResistBonusPct;
  const prepNotes: string[] = [];

  const canUseRation = Boolean(prep.useVoyageRation && getItemCount(state, 'food_v9_voyage_ration') >= 1);
  const canUsePurifyPill = Boolean(prep.usePurifyPill && getItemCount(state, 'pill_v9_dark_purify_pill') >= 1);

  if (canUseRation) {
    stabilityDiscount += 0.25;
    prepNotes.push('携【界海定心灵鱼羹】稳度损耗 -25%');
  }
  if (canUsePurifyPill) {
    erosionDiscount += 0.35;
    prepNotes.push('服【清明祛暗净心丹】侵蚀增幅 -35%');
  }
  if (prep.useArrayStabilize) {
    stabilityDiscount += Math.min(0.18, sea.boat.arrayInscriptionLevel * 0.035);
    prepNotes.push('开启渡舟护阵校准');
  }
  if (prep.assistantId !== 'none') {
    stabilityDiscount += 0.05;
    prepNotes.push('随行航道向导协助');
  }

  const effectiveStabilityCost = Math.max(
    0,
    Math.round(target.voyageStabilityCost * Math.max(0.25, 1 - stabilityDiscount))
  );
  if (sea.boat.stability < effectiveStabilityCost) {
    return {
      ok: false,
      targetRouteId,
      safeRetreatTriggered: false,
      message: `渡舟稳度不足（需 ${effectiveStabilityCost}，当前 ${sea.boat.stability}/${sea.boat.maxStability}），请先使用【渡舟阵纹修补套件】或筹备港修补！`,
    };
  }

  // Only consume prep consumables once embarkation is guaranteed to succeed
  if (canUseRation) {
    removeItemFromInventory(state, 'food_v9_voyage_ration', 1);
  }
  if (canUsePurifyPill) {
    removeItemFromInventory(state, 'pill_v9_dark_purify_pill', 1);
  }

  // Execute voyage
  sea.boat.stability = Math.max(0, sea.boat.stability - effectiveStabilityCost);
  sea.currentRouteNodeId = targetRouteId;
  unlockV9MapSafely(state, target.mapId);
  stopActivityIfLeavingCombatMap(state, target.mapId);
  state.currentMapId = target.mapId;

  const rt = sea.routes[targetRouteId];
  rt.discoveredAt = rt.discoveredAt ?? now;
  rt.exploredCount += 1;
  if (targetRouteId === 'route_v9_harbor' || targetRouteId === 'route_v9_channel' || rt.exploredCount >= 2) {
    rt.anchorStabilized = true;
    rt.status = 'stabilized';
  } else if (rt.status !== 'stabilized') {
    rt.status = target.defaultHighRisk ? 'high_risk' : 'explored';
  }
  if (!sea.boat.recordedCoords.includes(target.coordId)) {
    sea.boat.recordedCoords.push(target.coordId);
  }

  // Auto-discover outgoing connected routes on the star chart!
  for (const nextId of target.exitsTo) {
    const nextNode = SEA_ROUTE_NODES.find((n) => n.id === nextId);
    const nextRt = sea.routes[nextId];
    if (nextNode && nextRt && nextRt.status === 'unknown') {
      nextRt.status = nextNode.defaultHighRisk ? 'high_risk' : 'discovered';
      nextRt.discoveredAt = now;
    }
  }

  // First channel crossing grants Chapter 2 plot flag automatically for smooth pacing
  if (targetRouteId === 'route_v9_channel') {
    grantPlotFlag(state, 'flag_v9_ch2_first_voyage');
    if (sea.currentChapter < 2) {
      sea.currentChapter = 2;
      if (!sea.completedChapters.includes(2)) sea.completedChapters.push(2);
    }
  }

  // Trigger at most ONE persistent un-triggered voyage event for this layer (anti-refresh-exploit!)
  let eventTriggeredId: string | undefined;
  let eventExtraErosion = 0;
  let eventText = '';
  const pendingEvent = SEA_VOYAGE_EVENTS.find(
    (ev) => ev.layer === target.layer && !sea.triggeredEventIds.includes(ev.id)
  );
  if (pendingEvent) {
    sea.triggeredEventIds.push(pendingEvent.id);
    eventTriggeredId = pendingEvent.id;
    sea.boat.stability = Math.max(0, Math.min(sea.boat.maxStability, sea.boat.stability + pendingEvent.stabilityDelta));
    eventExtraErosion = pendingEvent.erosionDelta;
    sea.voyageMarks += pendingEvent.rewardMarks;
    addItemToInventory(state, pendingEvent.rewardItemId, pendingEvent.rewardItemCount);
    eventText = ` 途中遭遇持久事件【${pendingEvent.title}】：${pendingEvent.narrative}（获印记 +${pendingEvent.rewardMarks}）`;
  }

  // Apply Dark Erosion (may trigger automatic safe retreat if critical >= 80!)
  const rawErosion = Math.max(
    0,
    Math.round((target.baseErosionGain + eventExtraErosion) * Math.max(0.25, 1 - erosionDiscount))
  );
  const stats = computeDerivedStats(state);
  const erosionRes = applyDarkErosion(state, rawErosion, target.name, now, stats.maxHp);

  if (erosionRes.safeRetreatTriggered) {
    return {
      ok: true,
      targetRouteId,
      eventTriggeredId,
      safeRetreatTriggered: true,
      message: erosionRes.retreatMessage ?? erosionRes.message,
    };
  }

  const msg =
    `【界海航渡 · 抵达「${target.name}」】坐标 ${target.coordId} · 舟稳消耗 ${effectiveStabilityCost}（剩余 ${sea.boat.stability}/${sea.boat.maxStability}）` +
    (prepNotes.length > 0 ? ` · ${prepNotes.join('，')}` : '') +
    (rawErosion > 0 ? ` · 侵蚀 +${erosionRes.appliedGain}` : '') +
    eventText;

  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'voyage', msg, now);
  appendLog(state, 'realm', msg, 'gold');
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  return {
    ok: true,
    targetRouteId,
    eventTriggeredId,
    safeRetreatTriggered: false,
    message: msg,
  };
}

export function fastTravelStabilizedRoute(
  state: GameState,
  targetRouteId: string,
  now = Date.now()
): { ok: boolean; targetRouteId: string; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '界海稳固航道快传', now);
  if (!writeGate.allowed) {
    return { ok: false, targetRouteId, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, targetRouteId, message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  const target = SEA_ROUTE_NODES.find((n) => n.id === targetRouteId);
  const rt = sea.routes[targetRouteId];
  if (!target || !rt || !rt.anchorStabilized) {
    return {
      ok: false,
      targetRouteId,
      message: '该节点尚未建立稳定锚点（完成首次航渡重复稳固或修复对应接引古殿后，即可零损耗自由往返）。',
    };
  }

  sea.currentRouteNodeId = targetRouteId;
  unlockV9MapSafely(state, target.mapId);
  stopActivityIfLeavingCombatMap(state, target.mapId);
  state.currentMapId = target.mapId;
  const msg = `【稳定锚点跃迁】已无损快速抵达【${target.name}】（${target.coordId}，无需重复解谜或消耗渡舟稳度）。`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'voyage', msg, now);
  return { ok: true, targetRouteId, message: msg };
}

// =========================================================================
// 4. Four Ancient Guiding Palaces Restoration (Old-System Forging/Artifact/Alchemy!)
// =========================================================================

export function repairGuidingPalace(
  state: GameState,
  palaceId: string,
  now = Date.now()
): { ok: boolean; palaceId: string; stabilizedRoutes: string[]; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '修复接引古殿', now);
  if (!writeGate.allowed) {
    return { ok: false, palaceId, stabilizedRoutes: [], message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, palaceId, stabilizedRoutes: [], message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return { ok: false, palaceId, stabilizedRoutes: [], message: '请先开启第九卷界海远航。' };
  }
  const def = GUIDING_PALACES.find((p) => p.id === palaceId);
  if (!def) {
    return { ok: false, palaceId, stabilizedRoutes: [], message: '未知接引古殿。' };
  }
  if (sea.repairedPalaces.includes(palaceId)) {
    return {
      ok: false,
      palaceId,
      stabilizedRoutes: def.stabilizesRouteIds,
      message: `【${def.name}】已完成修复并持续点亮跨海锚点。`,
    };
  }

  const skillLv = state.skills?.[def.requiredMinSkillLevel.skillId]?.level ?? 1;
  if (skillLv < def.requiredMinSkillLevel.level) {
    return {
      ok: false,
      palaceId,
      stabilizedRoutes: [],
      message: `修复【${def.name}】需技能 ${def.requiredMinSkillLevel.skillId} ≥ Lv.${def.requiredMinSkillLevel.level}（当前 Lv.${skillLv}）。`,
    };
  }

  for (const req of def.requiredItems) {
    const have = getItemCount(state, req.itemId);
    if (have < req.count) {
      const name = ITEMS[req.itemId]?.name ?? req.itemId;
      return {
        ok: false,
        palaceId,
        stabilizedRoutes: [],
        message: `修复【${def.name}】需 ${name} ×${req.count}（当前 ${have}）。`,
      };
    }
  }
  for (const req of def.requiredItems) {
    removeItemFromInventory(state, req.itemId, req.count);
  }

  sea.repairedPalaces.push(palaceId);
  sea.voyageMarks += def.rewardMarks;
  grantPlotFlag(state, def.grantsPlotFlag);

  for (const rId of def.stabilizesRouteIds) {
    const rt = sea.routes[rId];
    const node = SEA_ROUTE_NODES.find((n) => n.id === rId);
    if (rt && node) {
      rt.anchorStabilized = true;
      rt.status = 'stabilized';
      rt.discoveredAt = rt.discoveredAt ?? now;
      unlockV9MapSafely(state, node.mapId);
    }
  }

  if (sea.repairedPalaces.length >= 2) {
    grantPlotFlag(state, 'flag_v9_ch4_palaces_restored');
  }
  if (sea.repairedPalaces.length >= 4) {
    grantTitleIfNew(state, '接引古殿修复者');
  }

  const taintNote = def.darkPurifyNeeded ? '已先涤净殿内黑雾再稳固阵眼，' : '';
  const msg = `【接引古殿修复 · ${def.name}】${taintNote}永久稳固 ${def.stabilizesRouteIds.length} 条跨海航路锚点！获远航印记 +${def.rewardMarks}。`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'palace', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  return {
    ok: true,
    palaceId,
    stabilizedRoutes: def.stabilizesRouteIds,
    message: msg,
  };
}

// =========================================================================
// 5. Six Sea Trials (All 5 Styles Viable + Safe Failure Retreat!)
// =========================================================================

export function runSeaTrial(
  state: GameState,
  trialId: string,
  now = Date.now()
): {
  ok: boolean;
  won: boolean;
  trialId: string;
  styleUsed: string;
  safeRetreat: boolean;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '挑战界海试炼', now);
  if (!writeGate.allowed) {
    return { ok: false, won: false, trialId, styleUsed: 'standard', safeRetreat: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, won: false, trialId, styleUsed: 'sword', safeRetreat: false, message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return { ok: false, won: false, trialId, styleUsed: 'sword', safeRetreat: false, message: '请先开启第九卷界海远航。' };
  }
  const trial = SEA_TRIALS.find((t) => t.id === trialId);
  if (!trial) {
    return { ok: false, won: false, trialId, styleUsed: 'sword', safeRetreat: false, message: '未知界海试炼。' };
  }

  const stats = computeDerivedStats(state);
  const activeStyle = state.combatBuild?.activeStyleId ?? 'sword';
  const oldSynergy = evaluateOldSystemRevitalization(state);
  const styleBonus = trial.favoredStyles.includes(activeStyle) ? 1.15 : 1.05; // All 5 styles viable!
  const effectivePower = stats.combatPower * styleBonus * (1 + oldSynergy.anomalyPowerBonusPct);
  const realmBonusFactor = state.realmIndex >= trial.recommendedRealmIndex ? 1.12 : 0.85;
  const won = effectivePower * realmBonusFactor >= trial.recommendedPower * 0.72;

  if (!won) {
    // Safe defeat retreat: back to Harbor, HP >= 65%, ZERO unique item loss!
    sea.currentRouteNodeId = 'route_v9_harbor';
    stopActivityIfLeavingCombatMap(state, 'v9_sea_harbor_prep');
    state.currentMapId = 'v9_sea_harbor_prep';
    state.currentHp = Math.max(state.currentHp, Math.floor(stats.maxHp * 0.65));
    sea.totalSafeRetreats += 1;
    const msg = `【界海试炼安全撤离 · ${trial.name}】当前有效战力略逊一筹，渡舟已安全撤回【远航渡口筹备港】（气血保留 ≥ 65%、零唯一物品损毁，可强化渡舟/装备/功法后再战）。`;
    sea.lastActionNote = msg;
    appendSeaVoyageLog(sea, 'voyage', msg, now);
    appendLog(state, 'combat', msg, 'cinnabar');
    return { ok: true, won: false, trialId, styleUsed: activeStyle, safeRetreat: true, message: msg };
  }

  sea.clearedTrials[trialId] = (sea.clearedTrials[trialId] ?? 0) + 1;
  sea.voyageMarks += trial.rewards.voyageMarks;
  state.cultivationXp += trial.rewards.cultivationXp;
  for (const it of trial.rewards.items) {
    addItemToInventory(state, it.itemId, it.count);
  }
  if (trial.rewards.plotFlag) {
    grantPlotFlag(state, trial.rewards.plotFlag);
  }
  const erosionRes = applyDarkErosion(state, trial.erosionRisk, trial.name, now, stats.maxHp);
  syncQuestProgress(state);

  const msg = `【界海试炼捷报 · ${trial.name}】以「${activeStyle}」流派清剿成功！获远航印记 +${trial.rewards.voyageMarks}，黑暗侵蚀 +${erosionRes.appliedGain}。`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'voyage', msg, now);
  appendLog(state, 'combat', msg, 'rare');
  return {
    ok: true,
    won: true,
    trialId,
    styleUsed: activeStyle,
    safeRetreat: erosionRes.safeRetreatTriggered,
    message: msg,
  };
}

// =========================================================================
// 6. Strictly Non-Challengeable Sovereign Boundaries (Corpse Emperor SEALED!)
// =========================================================================

export function observeSeaSovereignBoundary(
  state: GameState,
  boundaryId: 'v9_fallen_king_ruin' | 'v9_dam_footprints_echo' | 'v9_dark_origin_sealed_omen',
  now = Date.now()
): {
  ok: boolean;
  challengeable: false;
  revealsCorpseEmperorIdentity: false;
  pressureEncounter: AuraPressureEncounter;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '观摩界海巨头遗痕', now);
  if (!writeGate.allowed) {
    const def = SEA_SOVEREIGN_BOUNDARIES[boundaryId];
    return { ok: false, challengeable: false, revealsCorpseEmperorIdentity: false, pressureEncounter: { characterId: def.id, locationLabel: VOLUME9_MAPS[def.locationMapId]?.name ?? '界海深处', warningHeadline: def.badge, lines: [writeGate.reason ?? '当前存档已进入全局只读状态。'], playerTier: Math.min(5, Math.max(1, Math.floor(state.realmIndex / 5))), targetTier: 6 }, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const def = SEA_SOVEREIGN_BOUNDARIES[boundaryId];
  const sea = ensureSeaOfRealmsState(state);
  if (isModEnabled(state, 'perfect_zhetian') && sea.enteredAt) {
    if (!sea.observedBoundaries.includes(boundaryId)) {
      sea.observedBoundaries.push(boundaryId);
      sea.voyageMarks += 60;
    }
    grantPlotFlag(state, def.grantsPlotFlag);
    const msg = `【至高境界威压边界 · ${def.sovereignLabel}】${def.canonBoundaryNote}`;
    sea.lastActionNote = msg;
    appendSeaVoyageLog(sea, 'dam', msg, now);
    appendLog(state, 'realm', msg, 'rare');
  }

  const pressureEncounter: AuraPressureEncounter = {
    characterId: def.id,
    locationLabel: VOLUME9_MAPS[def.locationMapId]?.name ?? '界海深处',
    warningHeadline: def.badge,
    lines: [...def.narrativeLines, `【原著边界声明】${def.canonBoundaryNote}`],
    playerTier: Math.min(5, Math.max(1, Math.floor(state.realmIndex / 5))),
    targetTier: 6,
  };

  return {
    ok: true,
    challengeable: false,
    revealsCorpseEmperorIdentity: false,
    pressureEncounter,
    message: `已完成远观记录：${def.sovereignLabel}（严格禁止挑战真身、禁止揭穿尸骸仙帝身份）。`,
  };
}

// =========================================================================
// 7. Dam Frontier Outer Dark Law Storm Protocol (Dam Far-Side 100% SEALED!)
// =========================================================================

export function runDamStormOuterEvent(
  state: GameState,
  now = Date.now()
): {
  ok: boolean;
  stage: number;
  damFarSideCoordsFound: boolean;
  damFarSideSealed: true;
  ultimateAncientLandSealed: true;
  aboveHeavensSealed: true;
  corpseEmperorIdentityLocked: true;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '探索堤坝外风暴', now);
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, damFarSideCoordsFound: false, damFarSideSealed: true, ultimateAncientLandSealed: true, aboveHeavensSealed: true, corpseEmperorIdentityLocked: true, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const sealedResult = (ok: boolean, stage: number, coordsFound: boolean, message: string) => ({
    ok,
    stage,
    damFarSideCoordsFound: coordsFound,
    damFarSideSealed: true as const,
    ultimateAncientLandSealed: true as const,
    aboveHeavensSealed: true as const,
    corpseEmperorIdentityLocked: true as const,
    message,
  });

  if (!isModEnabled(state, 'perfect_zhetian')) {
    return sealedResult(false, 0, false, '请先启用 Mod。');
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return sealedResult(false, 0, false, '请先开启第九卷界海远航。');
  }
  const caps = getRealmSeaCapabilities(state.realmIndex);
  if (!caps.canSurveyDamFrontier) {
    return sealedResult(
      false,
      sea.damStormTelemetryStage,
      sea.damFarSideCoordsFound,
      '需突破至【仙王】及以上境界（realmIndex ≥ 27），方可承受堤坝前沿禁忌风暴外围观测！'
    );
  }

  const nextStage = sea.damStormTelemetryStage + 1;
  const stageDef = DAM_STORM_STAGES.find((s) => s.stage === nextStage);
  if (!stageDef) {
    return sealedResult(
      false,
      sea.damStormTelemetryStage,
      sea.damFarSideCoordsFound,
      '堤坝前沿三阶段外围风暴观测已圆满完成（堤坝彼岸、终极古地、上苍之上与尸骸仙帝严格保持封印，静待后续篇章）。'
    );
  }

  if (sea.boat.level < stageDef.requiredBoatLevel) {
    return sealedResult(
      false,
      sea.damStormTelemetryStage,
      sea.damFarSideCoordsFound,
      `执行【${stageDef.title}】需渡舟 ≥ ${stageDef.requiredBoatLevel} 阶（当前 ${sea.boat.level} 阶）。`
    );
  }
  if (sea.darkResearchStage < stageDef.requiredResearchStage) {
    return sealedResult(
      false,
      sea.damStormTelemetryStage,
      sea.damFarSideCoordsFound,
      `执行【${stageDef.title}】需黑暗防护研究 ≥ ${stageDef.requiredResearchStage} 阶（当前 ${sea.darkResearchStage} 阶）。`
    );
  }
  if (sea.boat.stability < stageDef.stabilityCost) {
    return sealedResult(
      false,
      sea.damStormTelemetryStage,
      sea.damFarSideCoordsFound,
      `渡舟稳度不足（需 ${stageDef.stabilityCost}，当前 ${sea.boat.stability}），请先修补渡舟。`
    );
  }

  sea.boat.stability = Math.max(0, sea.boat.stability - stageDef.stabilityCost);
  sea.damStormTelemetryStage = stageDef.stage;
  sea.damOverlookSurveyed = true;
  sea.voyageMarks += stageDef.rewardMarks;
  grantPlotFlag(state, stageDef.grantsPlotFlag);
  unlockV9MapSafely(state, 'v9_dam_frontier_overlook');

  const stats = computeDerivedStats(state);
  const erosionRes = applyDarkErosion(state, stageDef.erosionGain, `堤坝前沿·${stageDef.title}`, now, stats.maxHp);

  if (stageDef.stage === 3) {
    // Backfill intermediate chapters 2..5 so plot flags, routes, maps, and chapter quests stay consistent
    for (const ch of SEA_CHAPTERS) {
      if (ch.chapter >= 2 && ch.chapter <= 5) {
        if (!sea.completedChapters.includes(ch.chapter)) sea.completedChapters.push(ch.chapter);
        grantPlotFlag(state, ch.grantsPlotFlag);
        for (const rId of ch.unlocksRouteIds) {
          const node = SEA_ROUTE_NODES.find((n) => n.id === rId);
          if (!node) continue;
          const rt = sea.routes[rId];
          if (rt && rt.status === 'unknown') {
            rt.status = node.defaultHighRisk ? 'high_risk' : 'discovered';
            rt.discoveredAt = now;
          }
          unlockV9MapSafely(state, node.mapId);
        }
      }
    }
    if (!state.quests['q_v9_main_2_guiding_palace']) {
      acceptQuest(state, 'q_v9_main_2_guiding_palace', { bypassPrereqs: true });
    }
    if (!state.quests['q_v9_main_3_dam_overlook']) {
      acceptQuest(state, 'q_v9_main_3_dam_overlook', { bypassPrereqs: true });
    }
    sea.damFarSideCoordsFound = true;
    grantPlotFlag(state, 'flag_v10_dam_far_side_coords');
    grantPlotFlag(state, 'flag_v9_ch6_dam_overlooked');
    if (!sea.completedChapters.includes(6)) sea.completedChapters.push(6);
    sea.currentChapter = 6;
    grantTitleIfNew(state, '堤坝远眺见证者');
    syncUnlockedMaps(state);
  }
  syncQuestProgress(state);

  const msg =
    `【堤坝前沿风暴观测 ${stageDef.stage}/3 · ${stageDef.title}】${stageDef.summary}` +
    `（印记 +${stageDef.rewardMarks}，侵蚀 +${erosionRes.appliedGain}；堤坝彼岸/终极古地/上苍之上/尸骸仙帝严格封印）。`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'dam', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return sealedResult(true, sea.damStormTelemetryStage, sea.damFarSideCoordsFound, msg);
}

// =========================================================================
// 8. Voyager Archives & Non-King/Non-Emperor Sea Exchange Shop
// =========================================================================

export function advanceSeaArchive(
  state: GameState,
  archiveId: string,
  now = Date.now()
): { ok: boolean; stage: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '查阅界海航海档案', now);
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return { ok: false, stage: 0, message: '请先开启第九卷界海远航。' };
  }
  const def = SEA_VOYAGER_ARCHIVES.find((a) => a.id === archiveId);
  if (!def) {
    return { ok: false, stage: 0, message: '未知远航者档案。' };
  }
  const curr = sea.archiveStages[archiveId] ?? 0;
  const next = def.stages.find((s) => s.stage === curr + 1);
  if (!next) {
    return { ok: false, stage: curr, message: `【${def.title}】三段古史档案已全部归档。` };
  }

  sea.archiveStages[archiveId] = next.stage;
  sea.voyageMarks += next.rewardMarks;
  state.cultivationXp += next.rewardXp;
  grantPlotFlag(state, next.grantsPlotFlag);

  const msg = `【远航档案 ${next.stage}/3 · ${def.title} — ${next.heading}】${next.recordText}`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'voyage', msg, now);
  appendLog(state, 'realm', msg, 'gold');
  return { ok: true, stage: next.stage, message: msg };
}

export function purchaseSeaShopItem(
  state: GameState,
  shopItemId: string,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '购买界海港口物资', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return { ok: false, message: '请先开启第九卷界海远航。' };
  }
  const item = SEA_SHOP_ITEMS.find((s) => s.id === shopItemId);
  if (!item) {
    return { ok: false, message: '未知兑换项。' };
  }
  const bought = sea.purchasedShopCounts[shopItemId] ?? 0;
  if (item.maxPurchases && bought >= item.maxPurchases) {
    return { ok: false, message: `【${item.name}】已达限购上限。` };
  }
  if (sea.voyageMarks < item.costMarks) {
    return { ok: false, message: `界海远航印记不足（需 ${item.costMarks}，当前 ${sea.voyageMarks}）。` };
  }

  sea.voyageMarks -= item.costMarks;
  sea.purchasedShopCounts[shopItemId] = bought + 1;

  if (item.rewardItemId && item.rewardItemCount) {
    addItemToInventory(state, item.rewardItemId, item.rewardItemCount);
  }
  if (item.rewardTechniqueId && !state.techniques[item.rewardTechniqueId]) {
    state.techniques[item.rewardTechniqueId] = {
      id: item.rewardTechniqueId,
      level: 1,
      proficiency: 0,
      equipped: false,
    };
    if (!state.codex.techniques.includes(item.rewardTechniqueId)) {
      state.codex.techniques.push(item.rewardTechniqueId);
    }
  }
  if (item.rewardTitle) {
    grantTitleIfNew(state, item.rewardTitle);
  }

  const msg = `【界海印记兑换】消耗 ${item.costMarks} 远航印记，获得【${item.name}】！`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'voyage', msg, now);
  appendLog(state, 'system', msg, 'jade');
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

// =========================================================================
// 9. Passive Stat Bonuses (100% Zeroed When Mod OFF!)
// =========================================================================

export interface SeaOfRealmsStatBonuses {
  atkPct: number;
  defPct: number;
  hpPct: number;
  cultivationPct: number;
  erosionPenaltyActive: boolean;
}

export function evaluateSeaOfRealmsBonuses(state: GameState): SeaOfRealmsStatBonuses {
  const zero: SeaOfRealmsStatBonuses = {
    atkPct: 0,
    defPct: 0,
    hpPct: 0,
    cultivationPct: 0,
    erosionPenaltyActive: false,
  };
  if (!isModEnabled(state, 'perfect_zhetian') || !state.seaOfRealms?.enteredAt) {
    return zero;
  }

  const sea = state.seaOfRealms;
  const boatLv = sea.boat.level;
  const completedFrags = sea.fragmentState.completedFragments.length;
  const repairedPalaces = sea.repairedPalaces.length;
  const darkResearch = sea.darkResearchStage;
  const oldSynergy = evaluateOldSystemRevitalization(state);

  let atkPct = boatLv * 0.025 + completedFrags * 0.015 + repairedPalaces * 0.02 + oldSynergy.anomalyPowerBonusPct * 0.25;
  let defPct = boatLv * 0.03 + completedFrags * 0.015 + repairedPalaces * 0.025 + darkResearch * 0.02;
  let hpPct = boatLv * 0.03 + repairedPalaces * 0.03 + darkResearch * 0.02;
  let cultivationPct = boatLv * 0.02 + completedFrags * 0.02 + repairedPalaces * 0.025;

  const erosionInfo = getDarkErosionTierInfo(sea.darkErosion);
  const erosionPenaltyActive = erosionInfo.combatPenaltyPct > 0 || erosionInfo.cultivationPenaltyPct > 0;
  atkPct -= erosionInfo.combatPenaltyPct;
  defPct -= erosionInfo.combatPenaltyPct * 0.5;
  cultivationPct -= erosionInfo.cultivationPenaltyPct;

  return {
    atkPct,
    defPct,
    hpPct,
    cultivationPct,
    erosionPenaltyActive,
  };
}

// =========================================================================
// 10. Progress Sync, 10-Milestone Checklist & 12 Developer Diagnostics (9.1–9.12)
// =========================================================================

export function syncSeaOfRealmsProgress(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const sea = ensureSeaOfRealmsState(state);
  sea.boat.isEquipmentSlotItem = false;
  sea.damFarSideSealed = true;
  sea.ultimateAncientLandSealed = true;
  sea.aboveHeavensSealed = true;
  sea.corpseEmperorIdentityLocked = true;
  if (!sea.enteredAt) return;

  unlockV9MapSafely(state, 'v9_sea_harbor_prep');
  unlockV9MapSafely(state, 'v9_sea_initial_channel');
  for (const ch of SEA_CHAPTERS) {
    if (ch.chapter <= sea.currentChapter) {
      for (const rId of ch.unlocksRouteIds) {
        const node = SEA_ROUTE_NODES.find((n) => n.id === rId);
        if (node) unlockV9MapSafely(state, node.mapId);
      }
    }
  }
  for (const [rId, entry] of Object.entries(sea.routes)) {
    if (entry.status !== 'unknown') {
      const node = SEA_ROUTE_NODES.find((n) => n.id === rId);
      if (node) unlockV9MapSafely(state, node.mapId);
    }
  }
}

export function getVolume9CompletionChecklist(state: GameState) {
  const sea = ensureSeaOfRealmsState(state);
  const oldSynergy = evaluateOldSystemRevitalization(state);
  const items = [
    {
      id: 'v9_c1_harbor',
      label: '1. 开启第九卷并抵达【远航渡口筹备港】',
      done: Boolean(sea.enteredAt) && state.unlockedMaps.includes('v9_sea_harbor_prep'),
      detail: sea.enteredAt ? `当前第 ${sea.currentChapter}/6 章` : '待开启',
    },
    {
      id: 'v9_c2_boat',
      label: '2. 建成并升级【界海渡舟】至三阶或更高（非装备栏设施）',
      done: sea.boat.crafted && sea.boat.level >= 3 && sea.boat.isEquipmentSlotItem === false,
      detail: sea.boat.crafted ? `Lv.${sea.boat.level}/5 · 航程 ${sea.boat.voyageRange}` : '未建造',
    },
    {
      id: 'v9_c3_first_voyage',
      label: '3. 完成首次界海航渡并建立可重复往返的稳定锚点',
      done: (sea.routes['route_v9_channel']?.anchorStabilized ?? false) && (sea.routes['route_v9_channel']?.exploredCount ?? 0) >= 1,
      detail: `稳定锚点 ${Object.values(sea.routes).filter((r) => r.anchorStabilized).length}/${SEA_ROUTE_NODES.length}`,
    },
    {
      id: 'v9_c4_fragments',
      label: '4. 勘测全部 6 方破碎世界碎片独立局部法则',
      done: sea.fragmentState.completedFragments.length >= 6,
      detail: `已完成 ${sea.fragmentState.completedFragments.length}/6`,
    },
    {
      id: 'v9_c5_palaces',
      label: '5. 修复全部 4 座古代【接引古殿】并重续跨海锚点网',
      done: sea.repairedPalaces.length >= 4,
      detail: `已修复 ${sea.repairedPalaces.length}/4`,
    },
    {
      id: 'v9_c6_dark_research',
      label: '6. 推进黑暗侵蚀防护研究至四阶以上（零黑暗帝力越界）',
      done: sea.darkResearchStage >= 4,
      detail: `研究进度 ${sea.darkResearchStage}/5 · 当前侵蚀 ${sea.darkErosion}/100`,
    },
    {
      id: 'v9_c7_old_systems',
      label: '7. 激活至少 4 项旧系统反哺（采集/烹饪/锻造/炼丹/旧装备/神通）',
      done: oldSynergy.activeCount >= 4,
      detail: `已激活 ${oldSynergy.activeCount}/${oldSynergy.totalCategories}`,
    },
    {
      id: 'v9_c8_trials',
      label: '8. 通过至少 4 场界海核心战斗试炼',
      done: Object.keys(sea.clearedTrials).length >= 4,
      detail: `已通关 ${Object.keys(sea.clearedTrials).length}/${SEA_TRIALS.length}`,
    },
    {
      id: 'v9_c9_boundaries',
      label: '9. 远观全部 3 处至高威压边界（绝不挑战真身/绝不剧透尸骸仙帝）',
      done: sea.observedBoundaries.length >= 3,
      detail: `已远观 ${sea.observedBoundaries.length}/3`,
    },
    {
      id: 'v9_c10_dam_overlook',
      label: '10. 完成堤坝前沿三阶段禁忌风暴观测并封存后续坐标',
      done: sea.damOverlookSurveyed && sea.damStormTelemetryStage >= 3 && sea.damFarSideCoordsFound && sea.damFarSideSealed,
      detail: sea.damFarSideCoordsFound ? '已望见堤坝并封存坐标（彼岸严封）' : `风暴观测 ${sea.damStormTelemetryStage}/3`,
    },
  ];
  const completedCount = items.filter((i) => i.done).length;
  return {
    items,
    completedCount,
    totalCount: items.length,
    allDone: completedCount === items.length,
    nextVolumeLabel: '下一卷：堤坝彼岸与终极古地前瞻（本卷严格维持堤坝彼岸、终极古地、上苍之上与尸骸仙帝封印）',
  };
}

/** Kahn's algorithm to verify Sea of Realms route graph has ZERO cycles */
export function isSeaRouteGraphAcyclic(): boolean {
  const inDegree: Record<string, number> = {};
  for (const n of SEA_ROUTE_NODES) inDegree[n.id] = 0;
  for (const n of SEA_ROUTE_NODES) {
    for (const nextId of n.exitsTo) {
      if (nextId in inDegree) inDegree[nextId] += 1;
    }
  }
  const queue = Object.keys(inDegree).filter((id) => inDegree[id] === 0);
  let visited = 0;
  while (queue.length > 0) {
    const curr = queue.shift()!;
    visited += 1;
    const node = SEA_ROUTE_NODES.find((n) => n.id === curr);
    if (!node) continue;
    for (const nextId of node.exitsTo) {
      if (nextId in inDegree) {
        inDegree[nextId] -= 1;
        if (inDegree[nextId] === 0) queue.push(nextId);
      }
    }
  }
  return visited === SEA_ROUTE_NODES.length;
}

export interface Volume9DiagnosticCheck {
  code: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export function runVolume9Diagnostics(state: GameState): Volume9DiagnosticCheck[] {
  const sea = ensureSeaOfRealmsState(state);
  const oldSynergy = evaluateOldSystemRevitalization(state);

  const acyclicRoutes = isSeaRouteGraphAcyclic() && SEA_ROUTE_NODES.length === 11;
  const allFragmentsRegistered =
    WORLD_FRAGMENT_ANOMALIES.length === 6 &&
    WORLD_FRAGMENT_ANOMALIES.every((f) => Boolean(VOLUME9_MAPS[f.mapId]) && f.modId === 'perfect_zhetian');

  const localRulesIsolated =
    WORLD_FRAGMENT_ANOMALIES.every((f) => f.localScopeNote.length > 0 && f.localScopeNote.includes('仅')) &&
    VOLUME9_PUZZLES &&
    Object.values(VOLUME9_PUZZLES).every((p) => p.hints.length === 3);

  const allModScoped =
    VOLUME9_MAP_CHAIN.length === 11 &&
    Object.values(VOLUME9_MAPS).every((m) => m.modId === 'perfect_zhetian') &&
    Object.values(VOLUME9_ITEMS).every((i) => i.modId === 'perfect_zhetian') &&
    Object.values(VOLUME9_MONSTERS).every((m) => m.modId === 'perfect_zhetian') &&
    Object.values(VOLUME9_NPCS).every((n) => n.modId === 'perfect_zhetian') &&
    Object.values(VOLUME9_TECHNIQUES).every((t) => t.modId === 'perfect_zhetian');

  const erosionChannelsValid =
    DARK_PURIFY_METHODS.length === 7 &&
    DARK_EROSION_RESEARCH_STAGES.length === 5 &&
    DARK_EROSION_RESEARCH_STAGES.every((s) => s.grantsDarkEmperorPower === false);

  const palacesValid =
    GUIDING_PALACES.length === 4 &&
    GUIDING_PALACES.every((p) => p.requiredItems.length >= 2 && p.stabilizesRouteIds.length >= 2);

  const offlineBoundaryValid =
    !('offlineAutoVoyage' in sea) && sea.boat.isEquipmentSlotItem === false;

  const noSovereignMonsters =
    Object.values(VOLUME9_MONSTERS).every(
      (m) =>
        !m.name.includes('尸骸仙帝') &&
        !m.name.includes('准仙帝') &&
        !m.name.includes('真仙王') &&
        !m.id.includes('corpse_emperor') &&
        !m.id.includes('true_king')
    ) &&
    Object.values(SEA_SOVEREIGN_BOUNDARIES).every(
      (b) =>
        b.challengeable === false &&
        b.attackable === false &&
        b.farmable === false &&
        b.showCombatPanel === false &&
        b.dropsEmperorWeapon === false &&
        b.revealsCorpseEmperorIdentity === false
    ) &&
    SEA_SHOP_ITEMS.every((s) => s.isTopKingWeapon === false && s.isEmperorWeapon === false);

  const sealsLocked =
    sea.damFarSideSealed === true &&
    sea.ultimateAncientLandSealed === true &&
    sea.aboveHeavensSealed === true &&
    sea.corpseEmperorIdentityLocked === true;

  const talentsStrictlyPassive =
    TALENT_LIST.length === 491 &&
    TALENT_LIST.every((t) => !('activeSkill' in t) && !('cooldownSec' in t) && !('equippable' in t));

  const bucketSchemaOk =
    !state.modSaves?.perfect_zhetian || state.modSaves.perfect_zhetian.schemaVersion >= 7;

  return [
    {
      code: '9.1',
      label: '界海航路状态与无循环 DAG 拓扑检查',
      status: acyclicRoutes ? 'pass' : 'fail',
      detail: `11 节点连通无循环 DAG · 已稳固锚点 ${Object.values(sea.routes).filter((r) => r.anchorStabilized).length}/11`,
    },
    {
      code: '9.2',
      label: '六大破碎世界碎片注册完整性检查',
      status: allFragmentsRegistered ? 'pass' : 'fail',
      detail: `6/6 独立碎片已注册（岁月回环/浮陆/枯法/万灵遗园/镜海/寂灭），已勘 ${sea.fragmentState.completedFragments.length}/6`,
    },
    {
      code: '9.3',
      label: '独立局部世界法则隔离与三阶公平解谜检查',
      status: localRulesIsolated ? 'pass' : 'fail',
      detail: '所有碎片法则严格限定局部生效，绝不修改全局真实时间/离线计时；8/8 解谜均具 3 级提示',
    },
    {
      code: '9.4',
      label: '第九卷独立 Mod 边界与多渠道材料供给审计',
      status: allModScoped ? 'pass' : 'fail',
      detail: '11图 / 16物 / 30怪 / 6港NPC / 2功法 100% 绑定 modId: perfect_zhetian',
    },
    {
      code: '9.5',
      label: '黑暗侵蚀七渠道净化、研究边界与临界自动撤离校验',
      status: erosionChannelsValid ? 'pass' : 'fail',
      detail: `7 种可靠净化途径 · 5 阶纯防护研究（0 黑暗帝力）· 当前侵蚀 ${sea.darkErosion}/100 · 安全撤离 ${sea.totalSafeRetreats} 次`,
    },
    {
      code: '9.6',
      label: '四大接引古殿修复链路与旧工坊技能复用检查',
      status: palacesValid ? 'pass' : 'fail',
      detail: `4/4 古殿接入锻造/炼器/仙丹修复链路，已修复 ${sea.repairedPalaces.length}/4`,
    },
    {
      code: '9.7',
      label: '离线航渡边界与渡舟非装备栏设施校验',
      status: offlineBoundaryValid ? 'pass' : 'fail',
      detail: `严禁离线自动首渡/修复古殿/越过堤坝；渡舟 isEquipmentSlotItem=${sea.boat.isEquipmentSlotItem}`,
    },
    {
      code: '9.8',
      label: '仙王/准仙帝/尸骸仙帝不可挑战与禁发帝器校验',
      status: noSovereignMonsters ? 'pass' : 'fail',
      detail: '30 只怪物中 0 真仙王/准仙帝/尸骸仙帝；3 处威压边界全部 challengeable=false，商店 0 帝器',
    },
    {
      code: '9.9',
      label: '堤坝彼岸、终极古地、上苍之上与尸骸仙帝封印检查',
      status: sealsLocked ? 'pass' : 'fail',
      detail: `damFarSideSealed=${sea.damFarSideSealed} · ultimateAncientLandSealed=${sea.ultimateAncientLandSealed} · aboveHeavensSealed=${sea.aboveHeavensSealed} · corpseEmperorIdentityLocked=${sea.corpseEmperorIdentityLocked}`,
    },
    {
      code: '9.10',
      label: '旧系统全面反哺检查（999采集/烹饪/锻造/炼丹/旧装备/神通）',
      status: oldSynergy.totalCategories === 6 ? 'pass' : 'fail',
      detail: `6 大反哺维度完整接入，当前存档已激活 ${oldSynergy.activeCount}/6（稳度+${oldSynergy.voyageStabilityBonus}，法则增幅+${Math.round(oldSynergy.anomalyPowerBonusPct * 100)}%）`,
    },
    {
      code: '9.11',
      label: 'Mod 存档分桶 Schema v7 迁移与热切换兼容检查',
      status: bucketSchemaOk ? 'pass' : 'fail',
      detail: `modVersion=9.0.0 · targetSchema=7 · currentBucketSchema=${state.modSaves?.perfect_zhetian?.schemaVersion ?? 7}`,
    },
    {
      code: '9.12',
      label: '491 门天赋神通永久纯被动机制完整性检查',
      status: talentsStrictlyPassive ? 'pass' : 'fail',
      detail: `${TALENT_LIST.length} 门神通 100% 纯被动（0 主动技能栏/0 冷却/0 装备占用）`,
    },
  ];
}
