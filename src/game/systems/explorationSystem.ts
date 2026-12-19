import {
  EXPLORATION_NODE_MAP,
  EXPLORATION_NODES,
  EXPLORATION_PUZZLES,
  getMapExplorationNodes,
  VOLUME1_MAP_CHAIN,
  VOLUME2_MAP_CHAIN,
  VOLUME3_EIGHT_REGIONS_CHAIN,
  VOLUME4_PROVINCE_CHAIN,
  VOLUME4_XIANGU_RUINS_CHAIN,
  VOLUME5_ALL_MAP_CHAIN,
  VOLUME6_MAP_CHAIN,
  VOLUME7_MAP_CHAIN,
  VOLUME8_ALL_MAP_CHAIN,
  VOLUME8_BURIAL_MAP_CHAIN,
  VOLUME8_IMMORTAL_MAP_CHAIN,
  VOLUME9_MAP_CHAIN,
  VOLUME10_ALL_MAP_CHAIN,
  VOLUME11_ALL_MAP_CHAIN,
} from '../data/explorationData';
import {
  V11_REGION_PURIFICATIONS,
  V11_SEAL_STAGES,
  V11_SOURCE_NODES,
  XI_ALL_ANOMALIES,
  XI_ALL_CLUE_COMPARES,
  XI_ALL_FACILITIES,
  XI_M17_MAP_ID,
} from '../data/aboveHeavensSystemsData';
import { MAPS, MONSTERS, NPCS } from '../data/maps';
import { QUESTS } from '../data/techniques';
import { KUNPENG_AGILITY_TRIAL_WAVES } from '../data/volume2Data';
import { HISTORICAL_CLUE_MAP } from '../data/worldLore';
import {
  ExplorationNodeDefinition,
  ExplorationState,
  GameState,
  MapExplorationStatusCode,
  PuzzleDefinition,
  PuzzleProgressEntry,
  SkillId,
} from '../types';
import {
  ensureAboveHeavensState,
  grantUniqueV11EraRelic,
  syncXiCh1ExplorationSideEffects,
} from './aboveHeavensSystem';
import { syncAllWorldLore } from './characterAppearanceSystem';
import {
  addItemToInventory,
  getItemCount,
  removeItemFromInventory,
} from './inventorySystem';
import { getDisplayItem, getDisplayMap, getDisplayMonster, isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { appendLog, notifyQuestEvent, syncUnlockedMaps } from './questSystem';
import { computeDerivedStats, computeV11UnamplifiedStatsForExplore } from './statsSystem';
import { syncTenFiendsProgress } from './tenFiendsSystem';
import { syncUpperRealmProgress } from './upperRealmSystem';
import {
  checkGlobalStateMutationAllowed,
  isValidNowTimestamp,
  V12_WINDOW_MAX_CREDIBLE_CLOCK_MS,
  isV12OfflineSettlementInProgress,
  checkV12OperationAuthority,
  ensureVolume12State,
  getV12ExplorationSpeedMultiplier,
  settleV12ExplorationRewards,
  syncVolume12Progress,
} from './volume12System';
import {
  VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS,
  VOLUME12_C03_NODE_MAP,
  VOLUME12_C03_PUZZLE_MAP,
  VOLUME12_C03_RUNTIME_NEW_NODES,
  getV12C03HiddenEventByNodeId,
  getV12C03MapRuntimeNewNodeDefs,
  getV12C03MapRuntimePuzzleDefs,
  getV12C03NodeConfig,
  getV12C03RuntimeNodeDef,
  getV12C03RuntimePuzzleDef,
  isV12C03NodeActivatedInImplA,
  isV12C03StageActivatedInBuild,
  tryTriggerV12C03RewardSettlement,
} from './volume12Content03System';
import {
  VOLUME12_C04_NODE_MAP,
  VOLUME12_C04_PUZZLE_MAP,
  VOLUME12_C04_RUNTIME_NEW_NODES,
  VOLUME12_C04_VALID_PREP_FLAG_SET,
  getV12C04HiddenEventByNodeId,
  getV12C04MapRuntimeNewNodeDefs,
  getV12C04MapRuntimePuzzleDefs,
  getV12C04NodeConfig,
  getV12C04PuzzleGrantFlags,
  getV12C04RuntimeNodeDef,
  getV12C04RuntimePuzzleDef,
  isV12C04StageActivatedInBuild,
  tryTriggerV12C04RewardSettlement,
} from './volume12Content04System';
import {
  getV12C05MapRuntimePuzzleDefs,
  getV12C05MapRuntimeNewNodeDefs,
  getV12C05NodeConfig,
  getV12C05PuzzleConfig,
  getV12C05RepeatNodeConfig,
  getV12C05RuntimeNodeDef,
  getV12C05RuntimePuzzleDef,
  settleV12C05NodeFirstCompletion,
  settleV12C05RepeatCompletion,
  submitV12C05PuzzleAttempt,
} from './volume12Content05System';
import {
  getV12C06MapRuntimeNewNodeDefs,
  getV12C06MapRuntimePuzzles,
  getV12C06RuntimeNodeDef,
  getV12C06RuntimePuzzleDef,
} from './volume12Content06System';
import { recordRegionalClear } from './virtualGodRealmSystem';

export function resolveExplorationNode(nodeId: string): ExplorationNodeDefinition | undefined {
  return (
    EXPLORATION_NODE_MAP[nodeId] ??
    getV12C03RuntimeNodeDef(nodeId) ??
    getV12C04RuntimeNodeDef(nodeId) ??
    getV12C05RuntimeNodeDef(nodeId) ??
    getV12C06RuntimeNodeDef(nodeId) ??
    undefined
  );
}

export function resolveExplorationPuzzle(puzzleId: string): PuzzleDefinition | undefined {
  return (
    EXPLORATION_PUZZLES[puzzleId] ??
    getV12C03RuntimePuzzleDef(puzzleId) ??
    getV12C04RuntimePuzzleDef(puzzleId) ??
    getV12C05RuntimePuzzleDef(puzzleId) ??
    getV12C06RuntimePuzzleDef(puzzleId) ??
    undefined
  );
}

export function resolveLinkedNodeForPuzzle(puzzleId: string): ExplorationNodeDefinition | undefined {
  const direct =
    EXPLORATION_NODES.find((n) => n.puzzleId === puzzleId) ??
    VOLUME12_C03_RUNTIME_NEW_NODES.find((n) => n.puzzleId === puzzleId) ??
    VOLUME12_C04_RUNTIME_NEW_NODES.find((n) => n.puzzleId === puzzleId);
  if (direct) return direct;
  const c04Puz = VOLUME12_C04_PUZZLE_MAP[puzzleId];
  return c04Puz ? resolveExplorationNode(c04Puz.hostNodeId) : undefined;
}

export function getEffectiveMapExplorationNodes(mapId: string): ExplorationNodeDefinition[] {
  const base = getMapExplorationNodes(mapId);
  const c03 = getV12C03MapRuntimeNewNodeDefs(mapId);
  const c04 = getV12C04MapRuntimeNewNodeDefs(mapId);
  const c05 = getV12C05MapRuntimeNewNodeDefs(mapId);
  const c06 = getV12C06MapRuntimeNewNodeDefs(mapId);
  if (c03.length === 0 && c04.length === 0 && c05.length === 0 && c06.length === 0) return base;
  return [...base, ...c03, ...c04, ...c05, ...c06];
}

export function getEffectiveMapPuzzles(mapId: string): PuzzleDefinition[] {
  const base = Object.values(EXPLORATION_PUZZLES).filter((p) => p.mapId === mapId);
  const c03 = getV12C03MapRuntimePuzzleDefs(mapId);
  const c04 = getV12C04MapRuntimePuzzleDefs(mapId);
  const c05 = getV12C05MapRuntimePuzzleDefs(mapId);
  const c06 = getV12C06MapRuntimePuzzles(mapId);
  if (c03.length === 0 && c04.length === 0 && c05.length === 0 && c06.length === 0) return base;
  return [...base, ...c03, ...c04, ...c05, ...c06];
}

export type PlotFlagDestination =
  | { type: 'chronicle'; subTab: 'codex' | 'eras' | 'clues'; label: string }
  | { type: 'exploration_map'; mapId: string; label: string }
  | { type: 'quests'; questId?: string; label: string }
  | { type: 'aboveHeavens'; subTab?: string; label: string }
  | { type: 'map'; mapId?: string; label: string }
  | { type: 'combat'; mapId: string; monsterId?: string; label: string };

export interface PlotFlagRequirementInfo {
  flagId: string;
  description: string;
  destination: PlotFlagDestination;
}

const QUEST_BY_ID = Object.fromEntries(QUESTS.map((q) => [q.id, q]));

const STATIC_PLOT_FLAG_INFOS: Record<string, { description: string; destination: PlotFlagDestination }> = {
  flag_v2_trial1_agility_cleared: {
    description: '需先在【北海鲲鹏巢】九万里道台完成第一关身法试炼',
    destination: { type: 'exploration_map', mapId: 'kunpeng_trial_sanctum', label: '前往 · 鲲鹏试炼台' },
  },
  flag_v4_upper_realm_entered: {
    description: '需先跨越下界壁垒并在【第四卷 · 三千道州】完成上界接引初入',
    destination: { type: 'quests', label: '前往 · 任务' },
  },
  flag_v11_above_heavens_coords: {
    description: '需先完成第十卷终章主线获取上苍坐标并开启【上苍之上】通路',
    destination: { type: 'quests', label: '前往 · 任务' },
  },
  flag_v11_entered_above_heavens: {
    description: '需先在【上苍之上】总览面板正式踏入上苍之上外沿',
    destination: { type: 'aboveHeavens', label: '前往 · 上苍之上' },
  },
};

export function resolvePlotFlagInfo(flagId: string): PlotFlagRequirementInfo {
  const compareDef = XI_ALL_CLUE_COMPARES.find((c) => c.grantsPlotFlag === flagId);
  if (compareDef) {
    return {
      flagId,
      description: `需在【古史人物 → 历史伏笔 · 上苍史录】完成「${compareDef.title}」考证`,
      destination: { type: 'chronicle', subTab: 'clues', label: '前往 · 上苍史录' },
    };
  }

  const providerNode = EXPLORATION_NODES.find(
    (n) => n.mapId !== XI_M17_MAP_ID && n.rewards?.plotFlags?.includes(flagId)
  );
  if (providerNode) {
    const mapName = MAPS[providerNode.mapId]?.name ?? providerNode.mapId;
    return {
      flagId,
      description: `需先完成【${mapName}】探索节点【${providerNode.title}】`,
      destination: {
        type: 'exploration_map',
        mapId: providerNode.mapId,
        label: `前往 · ${mapName}`,
      },
    };
  }

  const anomalyDef = XI_ALL_ANOMALIES.find(
    (a) =>
      a.grantsPlotFlagOnHandle === flagId ||
      a.grantsPlotFlagOnObserve === flagId ||
      a.grantsPlotFlagOnIdentify === flagId
  );
  if (anomalyDef) {
    const mapName = MAPS[anomalyDef.mapId]?.name ?? anomalyDef.mapId;
    return {
      flagId,
      description: `需在【上苍之上】处置或观测【${mapName}】异常「${anomalyDef.title}」`,
      destination: { type: 'aboveHeavens', label: '前往 · 上苍之上' },
    };
  }

  const facilityDef = XI_ALL_FACILITIES.find((f) => f.grantsPlotFlag === flagId);
  if (facilityDef) {
    const mapName = MAPS[facilityDef.mapId]?.name ?? facilityDef.mapId;
    return {
      flagId,
      description: `需在【上苍之上】修复或记录【${mapName}】遗迹设施「${facilityDef.name}」`,
      destination: { type: 'aboveHeavens', label: '前往 · 上苍之上' },
    };
  }

  const regionDef = V11_REGION_PURIFICATIONS.find((r) => r.grantsPlotFlagAt100 === flagId);
  if (regionDef) {
    return {
      flagId,
      description: `需在【上苍之上】将【${regionDef.regionName}】区域净化进度推进至 100%`,
      destination: { type: 'aboveHeavens', label: '前往 · 上苍之上' },
    };
  }

  const sourceNodeDef = V11_SOURCE_NODES.find((sn) => sn.grantsPlotFlag === flagId);
  if (sourceNodeDef) {
    return {
      flagId,
      description: `需在【上苍之上】点亮源质脉络节点「${sourceNodeDef.title}」`,
      destination: { type: 'aboveHeavens', label: '前往 · 上苍之上' },
    };
  }

  const sealStageDef = V11_SEAL_STAGES.find((st) => st.grantsPlotFlag === flagId);
  if (sealStageDef) {
    return {
      flagId,
      description: `需在【上苍之上】完成封源净坛阶段「${sealStageDef.title}」`,
      destination: { type: 'aboveHeavens', label: '前往 · 上苍之上' },
    };
  }

  const clueDef = Object.values(HISTORICAL_CLUE_MAP).find(
    (c) => c.grantsPlotFlag === flagId || c.id === flagId
  );
  if (clueDef) {
    const mapName = MAPS[clueDef.mapId]?.name ?? clueDef.mapId;
    return {
      flagId,
      description: `需在【古史人物 → 历史伏笔】或【${mapName}】探查线索「${clueDef.title}」`,
      destination: { type: 'chronicle', subTab: 'clues', label: '前往 · 上苍史录' },
    };
  }

  const questDef = QUESTS.find((q) => q.rewards?.plotFlags?.includes(flagId));
  if (questDef) {
    return {
      flagId,
      description: `需先完成任务【${questDef.title}】`,
      destination: { type: 'quests', questId: questDef.id, label: '前往 · 任务' },
    };
  }

  const staticInfo = STATIC_PLOT_FLAG_INFOS[flagId];
  if (staticInfo) {
    return {
      flagId,
      description: staticInfo.description,
      destination: staticInfo.destination,
    };
  }

  if (flagId.startsWith('flag_xi_') || flagId.startsWith('flag_v11_')) {
    return {
      flagId,
      description: '需先完成【上苍之上】前置任务与区域净化进度',
      destination: { type: 'aboveHeavens', label: '前往 · 上苍之上' },
    };
  }

  return {
    flagId,
    description: '需先完成对应篇章前置主线探索与剧情任务',
    destination: { type: 'quests', label: '前往 · 任务' },
  };
}

export function describePlotFlagRequirement(flagId: string): string {
  return resolvePlotFlagInfo(flagId).description;
}

export function resolvePlotFlagDestination(flagId: string): PlotFlagDestination {
  return resolvePlotFlagInfo(flagId).destination;
}

export function resolveNodeFirstPrereqDestination(
  state: GameState,
  node: ExplorationNodeDefinition
): PlotFlagDestination | null {
  const exp = ensureExplorationState(state);

  if (node.category === 'hidden') {
    const rev = isHiddenNodeRevealed(state, node);
    if (!rev.revealed) {
      if (node.requireMapABComplete !== false && !isMapABComplete(state, node.mapId)) {
        if (node.mapId !== XI_M17_MAP_ID) {
          const mapName = getDisplayMap(state, node.mapId).name;
          return { type: 'exploration_map', mapId: node.mapId, label: `前往 · ${mapName}` };
        }
      }
      if (
        node.requiredHiddenChainNodeId &&
        !exp.completedNodes.includes(node.requiredHiddenChainNodeId)
      ) {
        const prev = resolveExplorationNode(node.requiredHiddenChainNodeId);
        if (prev && prev.mapId !== XI_M17_MAP_ID) {
          const mapName = getDisplayMap(state, prev.mapId).name;
          return { type: 'exploration_map', mapId: prev.mapId, label: `前往 · ${mapName}` };
        }
      }
    }
  }

  for (const flag of node.requiredFlags ?? []) {
    if (!(state.lore?.plotFlags ?? []).includes(flag)) {
      return resolvePlotFlagDestination(flag);
    }
  }

  for (const depId of node.requiredNodes ?? []) {
    if (!exp.completedNodes.includes(depId)) {
      const depDef = resolveExplorationNode(depId);
      if (depDef && depDef.mapId !== XI_M17_MAP_ID) {
        const mapName = getDisplayMap(state, depDef.mapId).name;
        return { type: 'exploration_map', mapId: depDef.mapId, label: `前往 · ${mapName}` };
      }
      return { type: 'quests', label: '前往 · 任务' };
    }
  }

  for (const reqQid of node.requiredQuestsClaimed ?? []) {
    if (state.quests?.[reqQid]?.status !== 'claimed') {
      return { type: 'quests', questId: reqQid, label: '前往 · 任务' };
    }
  }

  if (node.requiredMapExploration) {
    const { mapId, minMapExplorationPct, minNormalExplorationRounds } = node.requiredMapExploration;
    if (typeof minMapExplorationPct === 'number') {
      const pct = exp.secretRealmProgress?.[mapId] ?? 0;
      if (!Number.isFinite(pct) || pct < minMapExplorationPct) {
        if (mapId !== XI_M17_MAP_ID) {
          const mapName = getDisplayMap(state, mapId).name;
          return { type: 'exploration_map', mapId, label: `前往 · ${mapName}` };
        }
      }
    }
    if (typeof minNormalExplorationRounds === 'number') {
      return { type: 'aboveHeavens', label: '前往 · 上苍之上' };
    }
  }

  if (
    node.requiredDefeatedBossId &&
    !state.defeatedBosses.includes(node.requiredDefeatedBossId)
  ) {
    const bossMapId = MONSTERS[node.requiredDefeatedBossId]?.mapId ?? node.mapId;
    if (bossMapId && bossMapId !== XI_M17_MAP_ID) {
      return {
        type: 'combat',
        mapId: bossMapId,
        monsterId: node.requiredDefeatedBossId,
        label: '前往战斗',
      };
    }
  }

  if (node.requiredKills && !node.repeatable) {
    const kills = state.codex.monsters[node.requiredKills.monsterId] ?? 0;
    const bossCleared =
      node.requiredKills.count === 1 &&
      state.defeatedBosses.includes(node.requiredKills.monsterId);
    const effectiveKills = bossCleared ? Math.max(kills, 1) : kills;
    if (effectiveKills < node.requiredKills.count && node.mapId !== XI_M17_MAP_ID) {
      return {
        type: 'combat',
        mapId: node.mapId,
        monsterId: node.requiredKills.monsterId,
        label: '前往战斗',
      };
    }
  }

  if (node.requireOnMap && state.currentMapId !== node.mapId && node.mapId !== XI_M17_MAP_ID) {
    const mapName = getDisplayMap(state, node.mapId).name;
    return { type: 'map', mapId: node.mapId, label: `前往 · ${mapName}` };
  }

  return null;
}

export function createInitialExplorationState(): ExplorationState {
  return {
    discoveredMaps: ['crimson_mountain'],
    completedNodes: [],
    puzzles: {},
    collectedClueNotes: [],
    secretRealmProgress: {},
    secretRealmEncounters: {},
    activeTimers: {},
    activeRepeatableRuns: {},
    repeatableCooldowns: {},
    npcDialogueTokens: [],
  };
}

export function ensureExplorationState(state: GameState): ExplorationState {
  if (!state.exploration) {
    state.exploration = createInitialExplorationState();
  }
  if (!state.exploration.activeTimers) state.exploration.activeTimers = {};
  if (!state.exploration.activeRepeatableRuns) state.exploration.activeRepeatableRuns = {};
  if (!state.exploration.repeatableCooldowns) state.exploration.repeatableCooldowns = {};
  if (!state.exploration.npcDialogueTokens) state.exploration.npcDialogueTokens = [];
  return state.exploration;
}

export function formatCountdownMmSs(seconds: number): string {
  const s = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function formatObservationDuration(seconds: number): string {
  if (seconds < 60) return `${Math.max(1, Math.round(seconds))}秒`;
  return `${Math.round(seconds / 60)}分钟`;
}

export function getPuzzleProgress(state: GameState, puzzleId: string): PuzzleProgressEntry {
  const exp = ensureExplorationState(state);
  if (!exp.puzzles[puzzleId]) {
    exp.puzzles[puzzleId] = {
      puzzleId,
      solved: false,
      currentStage: 0,
      attempts: 0,
      hintsUnlocked: 0,
      perfectClear: false,
    };
  }
  return exp.puzzles[puzzleId];
}

/**
 * Checks whether ALL A-class (main) AND B-class (side) exploration nodes on `mapId` are completed.
 * Used as the strict entry gate for C-class hidden encounters on that map.
 */
export function isMapABComplete(state: GameState, mapId: string): boolean {
  const exp = ensureExplorationState(state);
  const abNodes = getMapExplorationNodes(mapId).filter(
    (n) => n.category === 'main' || n.category === 'side'
  );
  if (abNodes.length === 0) return true;
  return abNodes.every((n) => exp.completedNodes.includes(n.id));
}

/**
 * Checks whether a C-class hidden node's entry should be revealed to the player.
 * Rule:
 * 1) Current map's A + B exploration nodes MUST ALL be completed first.
 * 2) If linked to a previous map's hidden node (`requiredHiddenChainNodeId`), that prior hidden node MUST also be completed.
 */
export function isHiddenNodeRevealed(
  state: GameState,
  node: ExplorationNodeDefinition
): { revealed: boolean; lockReason?: string } {
  if (node.category !== 'hidden') return { revealed: true };
  const exp = ensureExplorationState(state);
  if (exp.completedNodes.includes(node.id)) return { revealed: true };

  if (node.requireMapABComplete === false && /^node_v12_m0[123]_/.test(node.id) && node.requiredFlags?.some(f => !state.lore.plotFlags.includes(f))) {
    return { revealed: false, lockReason: '尚未发现此处魂流的异动，请先完成本图主线调查。' };
  }
  if (
    node.requireMapABComplete === false &&
    (getV12C03HiddenEventByNodeId(node.id) || getV12C04HiddenEventByNodeId(node.id))
  ) {
    const missingDep = (node.requiredNodes ?? []).some((nid) => !exp.completedNodes.includes(nid));
    const missingFlag = (node.requiredFlags ?? []).some((f) => !(state.lore?.plotFlags ?? []).includes(f));
    const missingBoss =
      Boolean(node.requiredDefeatedBossId) &&
      !state.defeatedBosses.includes(node.requiredDefeatedBossId!);
    if (missingDep || missingFlag || missingBoss) {
      return {
        revealed: false,
        lockReason: '隐藏奇遇触发条件未满足：需先完成前置探索、战果与线索印记。',
      };
    }
    return { revealed: true };
  }
  if (node.requireMapABComplete !== false && !isMapABComplete(state, node.mapId)) {
    const mapName = getDisplayMap(state, node.mapId).name;
    return {
      revealed: false,
      lockReason: `需先完成【${mapName}】全部 A 类主线与 B 类支线探索，方可感应本区隐藏机缘入口`,
    };
  }
  if (node.requiredHiddenChainNodeId && !exp.completedNodes.includes(node.requiredHiddenChainNodeId)) {
    const prevNode = resolveExplorationNode(node.requiredHiddenChainNodeId);
    return {
      revealed: false,
      lockReason: `隐藏链联动未触发：需先完成前置隐藏奇遇【${prevNode?.title ?? node.requiredHiddenChainNodeId}】`,
    };
  }
  return { revealed: true };
}

export function isNodePrereqMet(
  state: GameState,
  node: ExplorationNodeDefinition,
  options?: {
    ignoreItemsAndKills?: boolean;
    ignoreItems?: boolean;
    ignoreKills?: boolean;
    ignoreOnMap?: boolean;
  }
): { ok: boolean; missingReasons: string[] } {
  const exp = ensureExplorationState(state);
  const missingReasons: string[] = [];
  if (
    !isV12C03StageActivatedInBuild('IMPL-C') &&
    VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(node.id)
  ) {
    missingReasons.push('该原初 L2 持续产出节点将于 IMPL-C 阶段统一开放，当前保持未激活。');
  }
  if (node.requiredQuestStarted && !state.quests[node.requiredQuestStarted]) {
    missingReasons.push('需先接取关联任务。');
  }

  if (node.category === 'hidden') {
    const rev = isHiddenNodeRevealed(state, node);
    if (!rev.revealed && rev.lockReason) {
      missingReasons.push(rev.lockReason);
    }
  }
  if (node.mapId.startsWith('xii_') && isModEnabled(state, 'perfect_zhetian')) {
    const auth = checkV12OperationAuthority(state, 'exploration_node', node.id);
    if (!auth.ok && auth.reason) {
      missingReasons.push(auth.reason);
    }
  }

  if (node.minRealmIndex && state.realmIndex < node.minRealmIndex) {
    missingReasons.push(`需要境界序号 ≥ ${node.minRealmIndex}`);
  }
  for (const flag of node.requiredFlags ?? []) {
    if (!(state.lore?.plotFlags ?? []).includes(flag)) {
      missingReasons.push(describePlotFlagRequirement(flag));
    }
  }
  for (const depId of node.requiredNodes ?? []) {
    if (!exp.completedNodes.includes(depId)) {
      const depDef = resolveExplorationNode(depId);
      missingReasons.push(`需先完成前置探索：【${depDef?.title ?? depId}】`);
    }
  }
  if (
    node.puzzleId &&
    ((VOLUME12_C03_PUZZLE_MAP[node.puzzleId] && !VOLUME12_C03_NODE_MAP[node.id]?.legacy) ||
      (VOLUME12_C04_PUZZLE_MAP[node.puzzleId] && !VOLUME12_C04_NODE_MAP[node.id]?.isLegacyPreserved))
  ) {
    const puz = resolveExplorationPuzzle(node.puzzleId);
    const pProg = exp.puzzles[node.puzzleId];
    const allStageFlagsMet =
      puz?.stages.every((s) => !s.stageFlag || (state.lore?.plotFlags ?? []).includes(s.stageFlag)) ?? true;
    if (!pProg?.solved || !allStageFlagsMet) {
      missingReasons.push(`请先破解关联机关：【${puz?.title ?? node.puzzleId}】`);
    }
  }
  for (const reqQid of node.requiredQuestsClaimed ?? []) {
    if (state.quests?.[reqQid]?.status !== 'claimed') {
      const qDef = QUEST_BY_ID[reqQid];
      missingReasons.push(
        qDef ? `需先完成并领取前置任务【${qDef.title}】奖励` : '需先完成并领取前置主线任务奖励'
      );
    }
  }
  if (node.requiredMapExploration) {
    const { mapId, minMapExplorationPct, minNormalExplorationRounds } = node.requiredMapExploration;
    const mapName = getDisplayMap(state, mapId).name;
    if (typeof minMapExplorationPct === 'number') {
      const pct = exp.secretRealmProgress?.[mapId] ?? 0;
      if (!Number.isFinite(pct) || pct < minMapExplorationPct) {
        missingReasons.push(
          `需将【${mapName}】探索度提升至 ${minMapExplorationPct}% 以上（当前 ${Math.floor(pct * 100) / 100}%）`
        );
      }
    }
    if (typeof minNormalExplorationRounds === 'number') {
      const rounds = isModEnabled(state, 'perfect_zhetian')
        ? (state.aboveHeavens?.xiNormalExplorationRounds?.[mapId] ?? 0)
        : 0;
      if (!Number.isFinite(rounds) || rounds < minNormalExplorationRounds) {
        missingReasons.push(
          `需在【${mapName}】完成至少 ${minNormalExplorationRounds} 轮有效常规探索（当前 ${Math.max(0, Math.floor(rounds))}/${minNormalExplorationRounds} 轮）`
        );
      }
    }
  }

  const skipKillsAndBoss = Boolean(options?.ignoreItemsAndKills || options?.ignoreKills);
  const skipItems = Boolean(options?.ignoreItemsAndKills || options?.ignoreItems);

  if (!skipKillsAndBoss) {
    if (
      node.requiredDefeatedBossId &&
      !state.defeatedBosses.includes(node.requiredDefeatedBossId)
    ) {
      const mobName =
        getDisplayMonster(state, node.requiredDefeatedBossId)?.name ??
        MONSTERS[node.requiredDefeatedBossId]?.name ??
        node.requiredDefeatedBossId;
      missingReasons.push(`需先在授权战斗中击败【${mobName}】`);
    }
    // Non-repeatable kill gates check codex / defeatedBosses
    if (node.requiredKills && !node.repeatable) {
      const kills = state.codex.monsters[node.requiredKills.monsterId] ?? 0;
      const bossCleared =
        node.requiredKills.count === 1 &&
        state.defeatedBosses.includes(node.requiredKills.monsterId);
      const effectiveKills = bossCleared ? Math.max(kills, 1) : kills;
      if (effectiveKills < node.requiredKills.count) {
        const mobName =
          getDisplayMonster(state, node.requiredKills.monsterId)?.name ??
          MONSTERS[node.requiredKills.monsterId]?.name ??
          node.requiredKills.monsterId;
        missingReasons.push(
          `需击败【${mobName}】（进度 ${effectiveKills}/${node.requiredKills.count}）`
        );
      }
    }
  }

  if (!skipItems) {
    for (const reqIt of node.requiredItems ?? []) {
      const owned = getItemCount(state, reqIt.itemId);
      if (owned < reqIt.count) {
        const itemName = getDisplayItem(state, reqIt.itemId)?.name ?? reqIt.itemId;
        missingReasons.push(`缺少道具【${itemName}】（${owned}/${reqIt.count}）`);
      }
    }
  }

  if (!options?.ignoreOnMap && node.requireOnMap && state.currentMapId !== node.mapId) {
    const mapName = getDisplayMap(state, node.mapId).name;
    missingReasons.push(`请先切换并前往地图【${mapName}】`);
  }

  return { ok: missingReasons.length === 0, missingReasons };
}

export function isMapMainExplorationComplete(state: GameState, mapId: string): boolean {
  const exp = ensureExplorationState(state);
  const mainNodes = getMapExplorationNodes(mapId).filter((n) => n.category === 'main');
  if (mainNodes.length === 0) return true;
  return mainNodes.every((n) => exp.completedNodes.includes(n.id));
}

export interface MapExplorationSummary {
  mapId: string;
  mapName: string;
  zoneType: string;
  statusCode: MapExplorationStatusCode;
  statusLabel: string;
  mainDone: number;
  mainTotal: number;
  sideDone: number;
  sideTotal: number;
  hiddenDone: number;
  hiddenTotal: number;
  repeatableTotal: number;
  puzzlesSolved: number;
  puzzlesTotal: number;
  secretRealmProgress: number;
  missingMainItems: string[];
  abComplete: boolean;
  nextMapId?: string;
}

const STATUS_LABELS: Record<MapExplorationStatusCode, string> = {
  undiscovered: '尚未发现',
  discovered: '已发现',
  exploring: '正在探索',
  missing_clues: '核心线索未齐',
  missing_events: '核心事件未完成',
  main_completed: '已完成主线探索',
  fully_explored: '完全探索',
  hidden_pending: '隐藏内容待发现',
};

export function getMapExplorationStatus(
  state: GameState,
  mapId: string
): MapExplorationSummary {
  const exp = ensureExplorationState(state);
  const dMap = getDisplayMap(state, mapId);
  const nodes = isModEnabled(state, 'perfect_zhetian')
    ? getEffectiveMapExplorationNodes(mapId)
    : getMapExplorationNodes(mapId);
  const mainNodes = nodes.filter((n) => n.category === 'main');
  const sideNodes = nodes.filter((n) => n.category === 'side');
  const hiddenNodes = nodes.filter((n) => n.category === 'hidden');
  const repeatableNodes = nodes.filter((n) => n.category === 'repeatable');

  const mainDone = mainNodes.filter((n) => exp.completedNodes.includes(n.id)).length;
  const sideDone = sideNodes.filter((n) => exp.completedNodes.includes(n.id)).length;
  const hiddenDone = hiddenNodes.filter((n) => exp.completedNodes.includes(n.id)).length;

  const mapPuzzles = isModEnabled(state, 'perfect_zhetian')
    ? getEffectiveMapPuzzles(mapId)
    : Object.values(EXPLORATION_PUZZLES).filter((p) => p.mapId === mapId);
  const puzzlesSolved = mapPuzzles.filter((p) => exp.puzzles[p.id]?.solved).length;

  const missingMainItems = mainNodes
    .filter((n) => !exp.completedNodes.includes(n.id))
    .map((n) => n.title);

  const isUnlockedOrDiscovered =
    state.unlockedMaps.includes(mapId) || exp.discoveredMaps.includes(mapId);

  let statusCode: MapExplorationStatusCode = 'undiscovered';
  if (!isUnlockedOrDiscovered) {
    statusCode = 'undiscovered';
  } else if (mainNodes.length === 0) {
    if (sideNodes.length === 0 && hiddenNodes.length === 0) {
      statusCode = 'discovered';
    } else if (hiddenNodes.length > 0 && hiddenDone < hiddenNodes.length && sideDone === sideNodes.length) {
      statusCode = 'hidden_pending';
    } else if (sideDone === sideNodes.length && hiddenDone === hiddenNodes.length) {
      statusCode = 'fully_explored';
    } else if (sideDone === 0 && hiddenDone === 0) {
      statusCode = 'discovered';
    } else {
      statusCode = 'exploring';
    }
  } else if (mainDone === mainNodes.length) {
    if (hiddenNodes.length > 0 && hiddenDone < hiddenNodes.length) {
      statusCode = 'hidden_pending';
    } else if (sideDone === sideNodes.length && hiddenDone === hiddenNodes.length) {
      statusCode = 'fully_explored';
    } else {
      statusCode = 'main_completed';
    }
  } else if (mainDone === 0 && sideDone === 0 && hiddenDone === 0) {
    statusCode = 'discovered';
  } else {
    const hasUnsolvedMainPuzzle = mainNodes.some(
      (n) => n.puzzleId && !exp.puzzles[n.puzzleId]?.solved
    );
    statusCode = hasUnsolvedMainPuzzle ? 'missing_clues' : 'missing_events';
  }

  const orderedChains: string[][] = [
    VOLUME1_MAP_CHAIN,
    VOLUME2_MAP_CHAIN,
    VOLUME3_EIGHT_REGIONS_CHAIN,
    VOLUME4_PROVINCE_CHAIN,
    VOLUME4_XIANGU_RUINS_CHAIN,
    VOLUME5_ALL_MAP_CHAIN,
    VOLUME6_MAP_CHAIN,
    VOLUME7_MAP_CHAIN,
    VOLUME8_ALL_MAP_CHAIN,
    VOLUME9_MAP_CHAIN,
    VOLUME10_ALL_MAP_CHAIN,
    VOLUME11_ALL_MAP_CHAIN,
  ];
  let nextMapId: string | undefined;
  for (let cIdx = 0; cIdx < orderedChains.length; cIdx += 1) {
    const chain = orderedChains[cIdx];
    const mIdx = chain.indexOf(mapId);
    if (mIdx >= 0) {
      if (mIdx + 1 < chain.length) {
        nextMapId = chain[mIdx + 1];
      } else if (cIdx + 1 < orderedChains.length) {
        nextMapId = orderedChains[cIdx + 1][0];
      }
      break;
    }
  }

  return {
    mapId,
    mapName: dMap.name,
    zoneType: dMap.zoneType ?? dMap.type,
    statusCode,
    statusLabel: STATUS_LABELS[statusCode],
    mainDone,
    mainTotal: mainNodes.length,
    sideDone,
    sideTotal: sideNodes.length,
    hiddenDone,
    hiddenTotal: hiddenNodes.length,
    repeatableTotal: repeatableNodes.length,
    puzzlesSolved,
    puzzlesTotal: mapPuzzles.length,
    secretRealmProgress: exp.secretRealmProgress[mapId] ?? 0,
    missingMainItems,
    abComplete: mainDone === mainNodes.length && sideDone === sideNodes.length,
    nextMapId,
  };
}

function grantExplorationRewards(
  state: GameState,
  rewards: ExplorationNodeDefinition['rewards'],
  sourceNodeId = 'exploration_node',
  rng: () => number = Math.random
): string[] {
  const parts: string[] = [];
  if (rewards.copper) {
    state.copper += rewards.copper;
    parts.push(`铜钱 +${rewards.copper}`);
  }
  if (rewards.spiritStones) {
    state.spiritRoot.spiritStones += rewards.spiritStones;
    parts.push(`灵石 +${rewards.spiritStones}`);
  }
  if (rewards.cultivationXp) {
    state.cultivationXp += rewards.cultivationXp;
    parts.push(`修为 +${rewards.cultivationXp}`);
  }
  const srcNode = resolveExplorationNode(sourceNodeId);
  const srcPuzzle = resolveExplorationPuzzle(sourceNodeId);
  const rewardMapId = srcNode?.mapId ?? srcPuzzle?.mapId;
  const isV12ExploreTarget = Boolean(rewardMapId?.startsWith('xii_'));
  const isRepeatableSrc = Boolean(srcNode?.repeatable || srcNode?.category === 'repeatable');
  const skipStatBonus = Boolean(srcNode?.skipV12StatSnapshotBonus);
  if (
    !isRepeatableSrc &&
    !skipStatBonus &&
    rewards.randomStatBonusPct &&
    rewards.randomStatBonusPct > 0 &&
    isModEnabled(state, 'perfect_zhetian')
  ) {
    const currentStats = isV12ExploreTarget
      ? computeDerivedStats(state)
      : computeV11UnamplifiedStatsForExplore(state);
    const pool: readonly ('atk' | 'def' | 'maxHp')[] = ['atk', 'def', 'maxHp'];
    const rawRoll = rng();
    const safeRoll =
      typeof rawRoll === 'number' && Number.isFinite(rawRoll)
        ? Math.min(0.999999999, Math.max(0, rawRoll))
        : 0;
    const statKey = pool[Math.floor(safeRoll * pool.length)] ?? 'atk';
    const currentVal = currentStats[statKey];
    const delta = Math.max(
      1,
      Math.round(
        (Number.isFinite(currentVal) && currentVal > 0 ? currentVal : 0) * rewards.randomStatBonusPct
      )
    );
    if (isV12ExploreTarget) {
      const v12 = ensureVolume12State(state);
      if (!v12.v12ExploreStatBonuses) {
        v12.v12ExploreStatBonuses = { atk: 0, def: 0, maxHp: 0 };
      }
      v12.v12ExploreStatBonuses[statKey] = Math.floor(v12.v12ExploreStatBonuses[statKey] ?? 0) + delta;
    } else {
      const ah = ensureAboveHeavensState(state);
      if (!ah.xiExploreStatBonuses) {
        ah.xiExploreStatBonuses = { atk: 0, def: 0, maxHp: 0 };
      }
      ah.xiExploreStatBonuses[statKey] = Math.floor(ah.xiExploreStatBonuses[statKey] ?? 0) + delta;
    }
    const statLabel =
      statKey === 'atk' ? '攻击力(ATK)' : statKey === 'def' ? '防御力(DEF)' : '气血上限(HP)';
    parts.push(
      `永久${statLabel} +${delta}（当前面板 +${Math.round(rewards.randomStatBonusPct * 100)}%）`
    );
  }
  for (const it of rewards.items ?? []) {
    if (it.itemId.startsWith('relic_xi_')) {
      const res = grantUniqueV11EraRelic(state, it.itemId, sourceNodeId);
      if (res.granted) {
        const dItem = getDisplayItem(state, it.itemId);
        parts.push(`${dItem?.name ?? it.itemId}×1`);
      }
      continue;
    }
    addItemToInventory(state, it.itemId, it.count);
    const dItem = getDisplayItem(state, it.itemId);
    parts.push(`${dItem?.name ?? it.itemId}×${it.count}`);
  }
  for (const flag of rewards.plotFlags ?? []) {
    grantPlotFlag(state, flag);
  }
  for (const clueId of rewards.clueIds ?? []) {
    if (!state.lore.discoveredClues.includes(clueId)) {
      state.lore.discoveredClues.push(clueId);
      const clueDef = HISTORICAL_CLUE_MAP[clueId];
      if (clueDef?.grantsPlotFlag) {
        grantPlotFlag(state, clueDef.grantsPlotFlag);
      }
      parts.push(`线索【${clueDef?.title ?? clueId}】`);
    }
  }
  return parts;
}

function consumeRequiredItemsIfNeeded(
  state: GameState,
  node: ExplorationNodeDefinition
): { ok: boolean; missingText?: string } {
  for (const req of node.requiredItems ?? []) {
    const owned = getItemCount(state, req.itemId);
    if (owned < req.count) {
      const name = getDisplayItem(state, req.itemId)?.name ?? req.itemId;
      return { ok: false, missingText: `缺少道具【${name}】（${owned}/${req.count}）` };
    }
  }
  for (const req of node.requiredItems ?? []) {
    if (req.consume) {
      removeItemFromInventory(state, req.itemId, req.count);
    }
  }
  return { ok: true };
}

function finalizeNodeCompletion(
  state: GameState,
  node: ExplorationNodeDefinition,
  options?: {
    skipItemConsume?: boolean;
    rng?: () => number;
    settledVia?: 'online' | 'offline';
    now?: number;
  }
): { ok: boolean; message: string } {
  if (
    !isV12C03StageActivatedInBuild('IMPL-C') &&
    VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(node.id)
  ) {
    return { ok: false, message: '该持续产出节点将于 IMPL-C 阶段开放，当前保持未激活。' };
  }
  const exp = ensureExplorationState(state);
  const alreadyDone = exp.completedNodes.includes(node.id);
  if (alreadyDone && !node.repeatable) {
    return { ok: false, message: '该探索事件已完成，记录已收入探索日志。' };
  }

  const stages = node.puzzleId && resolveExplorationPuzzle(node.puzzleId)?.stages;
  if (node.puzzleId && stages && stages.some(s => s.stageFlag) &&
      (!exp.puzzles[node.puzzleId]?.solved || exp.puzzles[node.puzzleId].currentStage !== stages.length ||
       stages.some(s => s.stageFlag && !state.lore.plotFlags.includes(s.stageFlag)))) {
    return { ok: false, message: '请按顺序完成全部机关。' };
  }
  // Timed repeats have a separate, restricted payout path. Patrol/NPC calls cannot claim them.
  if (node.repeatRewards) return { ok: false, message: '请完成定时探索。' };
  if (!options?.skipItemConsume) {
    const consumeRes = consumeRequiredItemsIfNeeded(state, node);
    if (!consumeRes.ok) {
      return { ok: false, message: consumeRes.missingText ?? '道具不足。' };
    }
  }

  if (!alreadyDone) {
    exp.completedNodes.push(node.id);
  }
  if (!exp.discoveredMaps.includes(node.mapId)) {
    exp.discoveredMaps.push(node.mapId);
  }

  const c03Node = getV12C03NodeConfig(node.id);
  const isC03NewNode = Boolean(c03Node && !c03Node.legacy);
  const implCActive = isV12C03StageActivatedInBuild('IMPL-C');
  const alreadySettledC03 =
    isC03NewNode && Boolean(state.volume12?.c03SettledSources?.[node.id]?.normalSettled);
  const c04Node = getV12C04NodeConfig(node.id);
  const isC04NewNode = Boolean(c04Node && !c04Node.isLegacyPreserved);
  const implC04Active = isV12C04StageActivatedInBuild('IMPL-C');
  const alreadySettledC04 =
    isC04NewNode &&
    Boolean(
      c04Node?.settlementSourceId &&
        state.volume12?.c04SettledSources?.[c04Node.settlementSourceId]?.normalSettled
    );
  const rewardParts =
    alreadySettledC03 || alreadySettledC04
      ? []
      : grantExplorationRewards(
          state,
          node.rewards,
          node.id,
          options?.rng ?? Math.random
        );
  if (isC03NewNode && c03Node) {
    const c03Res = tryTriggerV12C03RewardSettlement(state, node.id, {
      commit: true,
      payRewards: false,
      markL2Settled: implCActive && !alreadySettledC03,
      now: options?.now ?? Date.now(),
    });
    if (c03Res.pendingL2Qty && c03Res.pendingL2Qty > 0) {
      rewardParts.push(`原初L2样本×${c03Res.pendingL2Qty}（待IMPL-C领取）`);
    }
    const v12 = ensureVolume12State(state);
    if (!v12.c03CompletedNodes) v12.c03CompletedNodes = [];
    if (!v12.c03CompletedNodes.includes(node.id)) v12.c03CompletedNodes.push(node.id);
    const he = c03Node.type === 'hidden' ? getV12C03HiddenEventByNodeId(node.id) : null;
    if (he) {
      if (!v12.c03HiddenEventsCompleted) v12.c03HiddenEventsCompleted = [];
      if (!v12.c03HiddenEventsCompleted.includes(he.eventId)) {
        v12.c03HiddenEventsCompleted.push(he.eventId);
      }
    }
    const prepFlag = c03Node.mechanismPrep?.flag ?? he?.mechanismPrep?.flag;
    if (prepFlag) {
      if (!v12.c03PrepFlags) v12.c03PrepFlags = [];
      if (!v12.c03PrepFlags.includes(prepFlag)) v12.c03PrepFlags.push(prepFlag);
    }
  }
  if (isC04NewNode && c04Node) {
    const c04Res = tryTriggerV12C04RewardSettlement(state, c04Node.settlementSourceId, {
      commit: true,
      payRewards: false,
      markL2Settled: implC04Active && !alreadySettledC04,
      now: options?.now ?? Date.now(),
    });
    if (c04Res.pendingL2Qty && c04Res.pendingL2Qty > 0) {
      rewardParts.push(`原初L2样本×${c04Res.pendingL2Qty}（待IMPL-C领取）`);
    }
    const v12 = ensureVolume12State(state);
    if (implC04Active) {
      v12.primordialResearch.l2HighDensitySamples = getItemCount(
        state,
        'mat_v12_primordial_l2_sample'
      );
    }
    if (!v12.c04CompletedNodes) v12.c04CompletedNodes = [];
    if (!v12.c04CompletedNodes.includes(node.id)) v12.c04CompletedNodes.push(node.id);
    const he = c04Node.nodeType === 'hidden' ? getV12C04HiddenEventByNodeId(node.id) : null;
    if (he) {
      if (!v12.c04HiddenEventsCompleted) v12.c04HiddenEventsCompleted = [];
      if (!v12.c04HiddenEventsCompleted.includes(he.eventId)) {
        v12.c04HiddenEventsCompleted.push(he.eventId);
      }
    }
  }
  const c05Node = getV12C05NodeConfig(node.id);
  if (c05Node && isModEnabled(state, 'perfect_zhetian')) {
    const c05Settle = settleV12C05NodeFirstCompletion(state, node.id, {
      now: options?.now ?? Date.now(),
    });
    if (c05Settle.created && c05Node.firstRewardAttrPoints > 0) {
      rewardParts.push(`本源属性点 ×${c05Node.firstRewardAttrPoints}（待领取权益）`);
    }
  }
  if (node.mapId.startsWith('xii_') && isModEnabled(state, 'perfect_zhetian')) {
    const settledVia = options?.settledVia ?? 'online';
    rewardParts.push(
      ...settleV12ExplorationRewards(state, node.id, {
        now: options?.now,
        settledVia,
      })
    );
    syncVolume12Progress(state, {
      now: options?.now,
      settledVia,
    });
  }

  const mapDef = MAPS[node.mapId];
  const tracksRealmProgress =
    mapDef &&
    (mapDef.zoneType === 'secret_realm' ||
      mapDef.zoneType === 'historical_trial' ||
      node.mapId.startsWith('xi_m'));
  if (tracksRealmProgress) {
    const nonRepeatableNodes = getMapExplorationNodes(node.mapId).filter(
      (n) => !n.repeatable && n.category !== 'repeatable'
    );
    const hasMainNodes = nonRepeatableNodes.some((n) => n.category === 'main');
    const step =
      node.category === 'main' || (!hasMainNodes && node.category === 'side') ? 20 : 10;
    const doneNonRep = nonRepeatableNodes.filter((n) => exp.completedNodes.includes(n.id)).length;
    const normalizedPct =
      nonRepeatableNodes.length > 0
        ? Math.min(100, Math.round((doneNonRep / nonRepeatableNodes.length) * 100))
        : 100;
    const cur = exp.secretRealmProgress[node.mapId] ?? 0;
    exp.secretRealmProgress[node.mapId] = Math.min(
      100,
      Math.max(normalizedPct, cur + step)
    );
  }

  const XI_MAP_60_MILESTONES: Record<string, { itemId: string; flag: string }> = {
    xi_m01_ember_wasteland: {
      itemId: 'relic_xi_dv01_ash_patrol_lamp',
      flag: 'flag_xi_relic_dv01_acquired',
    },
    xi_m02_crimson_coast: {
      itemId: 'relic_xi_dv02_crimson_tide_pearl',
      flag: 'flag_xi_relic_dv02_acquired',
    },
    xi_m03_ancient_palace_ruins: {
      itemId: 'relic_xi_dv03_rune_shard',
      flag: 'flag_xi_relic_dv03_acquired',
    },
    xi_m04_fractured_stone_plain: {
      itemId: 'relic_xi_dv04_spatial_rift_nail',
      flag: 'flag_xi_relic_dv04_acquired',
    },
    xi_m05_lost_sky_city: {
      itemId: 'relic_xi_dv05_artisan_seal',
      flag: 'flag_xi_relic_dv05_acquired',
    },
    xi_m06_wordless_stele_forest: {
      itemId: 'relic_xi_dv06_stele_shadow_album',
      flag: 'flag_xi_relic_dv06_acquired',
    },
    xi_m07_myriad_laws_ruins: {
      itemId: 'relic_xi_dv07_myriad_laws_ring',
      flag: 'flag_xi_relic_dv07_acquired',
    },
    xi_m08_silent_destruction_mts: {
      itemId: 'relic_xi_dv08_silent_life_seed',
      flag: 'flag_xi_relic_dv08_acquired',
    },
    xi_m09_ancient_altar: {
      itemId: 'relic_xi_dv09_five_altar_key',
      flag: 'flag_xi_relic_dv09_acquired',
    },
    xi_m10_broken_heaven_battlefield: {
      itemId: 'relic_xi_dv10_broken_heaven_record',
      flag: 'flag_xi_relic_dv10_acquired',
    },
    xi_m11_black_mist_border: {
      itemId: 'relic_xi_dv11_black_mist_needle',
      flag: 'flag_xi_relic_dv11_acquired',
    },
    xi_m12_myriad_bones_plain: {
      itemId: 'relic_xi_dv12_myriad_bones_archive',
      flag: 'flag_xi_relic_dv12_acquired',
    },
    xi_m13_eternal_silence_valley: {
      itemId: 'relic_xi_dv13_silence_echo_core',
      flag: 'flag_xi_relic_dv13_acquired',
    },
    xi_m14_beyond_shore_wilds: {
      itemId: 'relic_xi_dv14_beyond_astrolabe',
      flag: 'flag_xi_relic_dv14_acquired',
    },
    xi_m15_endless_ferry: {
      itemId: 'relic_xi_dv15_endless_ferry_lamp',
      flag: 'flag_xi_relic_dv15_acquired',
    },
    xi_m16_source_echo_land: {
      itemId: 'relic_xi_dv16_source_echo_instrument',
      flag: 'flag_xi_relic_dv16_acquired',
    },
  };
  const milestone = XI_MAP_60_MILESTONES[node.mapId];
  if (
    milestone &&
    (exp.secretRealmProgress[node.mapId] ?? 0) >= 60 &&
    !state.lore.plotFlags.includes(milestone.flag)
  ) {
    grantPlotFlag(state, milestone.flag);
    const grantRes = grantUniqueV11EraRelic(
      state,
      milestone.itemId,
      `milestone_${node.mapId}`
    );
    if (grantRes.granted) {
      const disp = getDisplayItem(state, milestone.itemId);
      rewardParts.push(`${disp?.name ?? milestone.itemId}×1`);
    }
  }

  syncXiCh1ExplorationSideEffects(state, node.id);

  if (VOLUME3_EIGHT_REGIONS_CHAIN.includes(node.mapId) && node.category === 'main' && node.actionType === 'combat_clear') {
    recordRegionalClear(state, node.mapId);
  }

  notifyQuestEvent(state, { type: 'explore', nodeId: node.id });
  const tfEvents = syncTenFiendsProgress(state);
  for (const ev of tfEvents) {
    appendLog(state, 'realm', ev, 'rare');
  }
  syncUnlockedMaps(state);
  syncUpperRealmProgress(state);
  if (isModEnabled(state, 'perfect_zhetian')) {
    syncAllWorldLore(state);
  }

  const msg = `探索完成【${node.title}】！${rewardParts.length > 0 ? `获得：${rewardParts.join('、')}` : ''}`;
  appendLog(state, 'quest', msg, node.category === 'hidden' ? 'rare' : 'jade');
  return { ok: true, message: msg };
}

// =========================================================================
// NPC Dialogue & Landmark Interaction Actions (WorldMapView Integration)
// =========================================================================

export interface NpcExplorationActionItem {
  key: string;
  nodeId: string;
  kind: 'grant_item' | 'complete_dialogue' | 'start_timer' | 'sparring_combat' | 'handin_items' | 'open_puzzle';
  title: string;
  buttonLabel: string;
  description: string;
  disabled?: boolean;
  disabledReason?: string;
  monsterId?: string;
  puzzleId?: string;
  timerRemainingSec?: number;
  timerDurationSec?: number;
}

export function getNpcExplorationActions(
  state: GameState,
  npcId: string
): NpcExplorationActionItem[] {
  if (!isModEnabled(state, 'perfect_zhetian')) return [];
  const exp = ensureExplorationState(state);
  const actions: NpcExplorationActionItem[] = [];

  for (const node of EXPLORATION_NODES) {
    const done = exp.completedNodes.includes(node.id);
    if (done) continue;

    // 1. Prerequisite item-granting NPC dialogue (e.g., 老族长赠予「古柳祭香·清露」)
    const grantCfg = node.npcDialogue?.grantItemBeforeComplete;
    if (grantCfg && grantCfg.giverNpcId === npcId) {
      const basePre = isNodePrereqMet(state, node, {
        ignoreItemsAndKills: true,
        ignoreOnMap: true,
      });
      const alreadyHas = getItemCount(state, grantCfg.itemId) >= grantCfg.count;
      if (basePre.ok && !alreadyHas) {
        actions.push({
          key: `grant_${node.id}`,
          nodeId: node.id,
          kind: 'grant_item',
          title: `古迹筹备 · ${node.title}`,
          buttonLabel: grantCfg.giverButtonLabel,
          description: grantCfg.giverDialogue,
        });
      }
    }

    if (node.targetNpcId !== npcId) continue;

    // Check hidden reveal gate first
    if (node.category === 'hidden') {
      const rev = isHiddenNodeRevealed(state, node);
      if (!rev.revealed) continue;
    }

    const basePre = isNodePrereqMet(state, node, {
      ignoreItemsAndKills: true,
      ignoreOnMap: true,
    });
    if (!basePre.ok) continue;

    if (node.actionType === 'npc_dialogue' || node.actionType === 'npc_item_ritual') {
      const fullPre = isNodePrereqMet(state, node, { ignoreOnMap: true });
      actions.push({
        key: `dlg_${node.id}`,
        nodeId: node.id,
        kind: 'complete_dialogue',
        title: node.title,
        buttonLabel: node.npcDialogue?.buttonLabel ?? '触发剧情对话',
        description: node.npcDialogue?.speakerLine ?? node.summary,
        disabled: !fullPre.ok,
        disabledReason: fullPre.missingReasons[0],
      });
    } else if (node.actionType === 'gather_handin') {
      const fullPre = isNodePrereqMet(state, node, { ignoreOnMap: true });
      actions.push({
        key: `handin_${node.id}`,
        nodeId: node.id,
        kind: 'handin_items',
        title: node.title,
        buttonLabel: node.npcDialogue?.buttonLabel ?? '交付收集道具',
        description: fullPre.ok
          ? (node.npcDialogue?.speakerLine ?? node.summary)
          : node.summary,
        disabled: !fullPre.ok,
        disabledReason: fullPre.missingReasons[0],
      });
    } else if (node.actionType === 'timed_observation') {
      const activeTimer = exp.activeTimers?.[node.id];
      const dur = node.observationDurationSec ?? 600;
      const rem = activeTimer ? Math.max(0, activeTimer.durationSec - activeTimer.elapsedSec) : dur;
      actions.push({
        key: `timer_${node.id}`,
        nodeId: node.id,
        kind: 'start_timer',
        title: node.title,
        buttonLabel: activeTimer
          ? `观摩进行中（剩余 ${formatCountdownMmSs(rem)}）`
          : `开始洗礼观摩（需 ${formatObservationDuration(dur)}，到期自动完成）`,
        description: node.summary,
        disabled: Boolean(activeTimer),
        timerRemainingSec: activeTimer ? rem : undefined,
        timerDurationSec: dur,
      });
    } else if (node.actionType === 'sparring_combat' && node.requiredKills) {
      const mobId = node.requiredKills.monsterId;
      const defeated =
        (state.codex.monsters[mobId] ?? 0) >= node.requiredKills.count ||
        state.defeatedBosses.includes(mobId);
      actions.push({
        key: `spar_${node.id}`,
        nodeId: node.id,
        kind: defeated ? 'complete_dialogue' : 'sparring_combat',
        title: node.title,
        buttonLabel: defeated
          ? '切磋胜出 · 领取少年石昊赠礼'
          : '发起演武切磋（极难 · 战力超赤焰妖王十倍）',
        description: defeated
          ? '你已在演武切磋中击败少年石昊，可向其领取支线奖励！'
          : node.summary,
        monsterId: mobId,
      });
    } else if (node.puzzleId) {
      actions.push({
        key: `puz_${node.id}`,
        nodeId: node.id,
        kind: 'open_puzzle',
        title: node.title,
        buttonLabel: '展开隐藏古印解谜',
        description: node.summary,
        puzzleId: node.puzzleId,
      });
    }
  }

  return actions;
}

export function interactNpcForExploration(
  state: GameState,
  npcId: string,
  nodeId: string,
  kind: 'grant_item' | 'complete_dialogue' | 'handin_items'
): { ok: boolean; message: string; dialogueText?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, 'NPC探索交互');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》Mod 扩展包。' };
  }
  const node = resolveExplorationNode(nodeId);
  const npc = NPCS[npcId];
  if (!node || !npc) return { ok: false, message: '目标节点或 NPC 不存在。' };
  if (node.mapId.startsWith('xii_')) {
    const auth = checkV12OperationAuthority(state, 'exploration_node', nodeId);
    if (!auth.ok) {
      return { ok: false, message: auth.reason ?? `权限不足：该人物交互需要 ${auth.requiredLevel}。` };
    }
  }

  if (!state.unlockedMaps.includes(npc.mapId)) {
    return { ok: false, message: '尚未解锁该 NPC 所在地图。' };
  }
  // Ensure player has switched to the map
  if (state.currentMapId !== npc.mapId) {
    const mapName = getDisplayMap(state, npc.mapId).name;
    return { ok: false, message: `请先在世界舆图中切换至【${mapName}】再与【${npc.name}】对话。` };
  }

  const exp = ensureExplorationState(state);

  if (kind === 'grant_item') {
    const grantCfg = node.npcDialogue?.grantItemBeforeComplete;
    if (!grantCfg || grantCfg.giverNpcId !== npcId) {
      return { ok: false, message: '该 NPC 暂无可领取的特殊调查道具。' };
    }
    const basePre = isNodePrereqMet(state, node, { ignoreItemsAndKills: true });
    if (!basePre.ok) {
      return { ok: false, message: basePre.missingReasons[0] ?? '前置条件尚未满足。' };
    }
    if (getItemCount(state, grantCfg.itemId) >= grantCfg.count) {
      const itemName = getDisplayItem(state, grantCfg.itemId)?.name ?? grantCfg.itemId;
      return { ok: false, message: `行囊中已有【${itemName}】，请前往目标地点触发特殊对话。` };
    }
    addItemToInventory(state, grantCfg.itemId, grantCfg.count);
    const token = `granted:${node.id}:${grantCfg.itemId}`;
    if (!exp.npcDialogueTokens!.includes(token)) {
      exp.npcDialogueTokens!.push(token);
    }
    const itemName = getDisplayItem(state, grantCfg.itemId)?.name ?? grantCfg.itemId;
    const msg = `与【${npc.name}】对话获得特殊道具：【${itemName}】×${grantCfg.count}！`;
    appendLog(state, 'quest', msg, 'gold');
    return { ok: true, message: msg, dialogueText: grantCfg.giverDialogue };
  }

  // complete_dialogue / handin_items
  if (node.targetNpcId !== npcId) {
    return { ok: false, message: '请前往对应的目标人物处触发对话。' };
  }
  const pre = isNodePrereqMet(state, node);
  if (!pre.ok) {
    return { ok: false, message: pre.missingReasons[0] ?? '尚未满足完成条件。' };
  }
  const fin = finalizeNodeCompletion(state, node);
  if (!fin.ok) return fin;
  return {
    ok: true,
    message: fin.message,
    dialogueText: node.npcDialogue?.speakerLine ?? node.narrative,
  };
}

// =========================================================================
// Timed Observation / Ritual System (e.g. 10-min 青铜药鼎洗礼观摩)
// =========================================================================

// Same wall-clock bounds as engine.ts. Do not expose the gathering budget or accept a caller clock.
function readTrustedV12OnlineWallClockNowMs(): number {
  const rawNow = Date.now();
  if (!isValidNowTimestamp(rawNow) || rawNow > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS) {
    return 0;
  }
  return Math.floor(rawNow);
}

function onAuthorizedNodeMap(state: GameState, node: ExplorationNodeDefinition) {
  return state.currentMapId === node.mapId && state.unlockedMaps.includes(node.mapId) &&
    checkV12OperationAuthority(state, 'map_travel', node.mapId).ok;
}

// Only the configured copper and channel materials can leave this settlement.
const repeatItems = new Set([
  'mat_v12_soul_sand',
  'mat_v12_burial_iron',
  'mat_v12_star_vein_gold',
  'mat_v12_primordial_l1_fragment',
  'mat_v12_primordial_l2_sample',
  'mat_v12_grey_fog_wood',
  'herb_v12_soul_calming_grass',
  'mat_v12_fiend_bone_shard',
  'mat_v12_core_black_gold',
  'pill_v12_clear_origin_elixir',
  'pill_v12_pure_lotus_dew',
]);

function settleTimedRepeat(state: GameState, node: ExplorationNodeDefinition, completedAt: number) {
  const implCActive = isV12C03StageActivatedInBuild('IMPL-C');
  if (!implCActive && VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(node.id)) return false;
  const exp = ensureExplorationState(state);
  const cd = exp.repeatableCooldowns!;
  const c04Node = getV12C04NodeConfig(node.id);
  const alreadySettledC04First = Boolean(
    c04Node && state.volume12?.c04SettledSources?.[c04Node.settlementSourceId]?.normalSettled
  );
  const first = !exp.completedNodes.includes(node.id) && !alreadySettledC04First;
  const rewards = first ? node.rewards : node.repeatRewards!;
  if (!completedAt || !(completedAt >= (cd[node.id] ?? 0)) || !Number.isFinite(node.cooldownSec) ||
      !(node.cooldownSec! > 0) || !Number.isSafeInteger(rewards.copper) || rewards.copper! < 0) return false;
  const draft = { ...state, inventory: structuredClone(state.inventory),
    codex: { ...state.codex, items: [...state.codex.items] } };
  for (const item of rewards.items ?? []) {
    if (!repeatItems.has(item.itemId)) return false;
    if (item.itemId === 'mat_v12_primordial_l2_sample' && !implCActive) return false;
    if ('chance' in item && item.chance !== undefined && Math.random() >= item.chance) continue;
    const n = item.count;
    const qty = Array.isArray(n) ? n[0] + Math.floor(Math.random() * (n[1] - n[0] + 1)) : n;
    if (!addItemToInventory(draft, item.itemId, qty)) return false;
  }
  state.inventory = draft.inventory;
  state.codex.items = draft.codex.items;
  state.copper += rewards.copper!;
  if ('plotFlags' in rewards && Array.isArray(rewards.plotFlags)) {
    for (const flag of rewards.plotFlags) {
      grantPlotFlag(state, flag);
    }
  }
  if (!exp.completedNodes.includes(node.id)) exp.completedNodes.push(node.id);
  if (!exp.discoveredMaps.includes(node.mapId)) exp.discoveredMaps.push(node.mapId);
  cd[node.id] = completedAt + node.cooldownSec! * 1000;
  if (getV12C03NodeConfig(node.id) && isModEnabled(state, 'perfect_zhetian')) {
    const v12 = ensureVolume12State(state);
    if (!v12.c03CompletedNodes) v12.c03CompletedNodes = [];
    if (first && !v12.c03CompletedNodes.includes(node.id)) {
      v12.c03CompletedNodes.push(node.id);
    }
    if (!v12.c03RepeatCooldowns) v12.c03RepeatCooldowns = {};
    v12.c03RepeatCooldowns[node.id] = cd[node.id];
    v12.primordialResearch.l2HighDensitySamples = getItemCount(state, 'mat_v12_primordial_l2_sample');
    if (first) {
      tryTriggerV12C03RewardSettlement(state, node.id, {
        commit: true,
        payRewards: false,
        markL2Settled: implCActive,
        now: completedAt,
      });
    }
  }
  if (c04Node && isModEnabled(state, 'perfect_zhetian')) {
    const v12 = ensureVolume12State(state);
    if (!v12.c04CompletedNodes) v12.c04CompletedNodes = [];
    if (!v12.c04CompletedNodes.includes(node.id)) {
      v12.c04CompletedNodes.push(node.id);
    }
    if (!v12.c04RepeatCooldowns) v12.c04RepeatCooldowns = {};
    v12.c04RepeatCooldowns[node.id] = cd[node.id];
    if (first) {
      tryTriggerV12C04RewardSettlement(state, c04Node.settlementSourceId, {
        commit: true,
        payRewards: false,
        markL2Settled: true,
        now: completedAt,
      });
    }
  }
  if (getV12C05RepeatNodeConfig(node.id) && isModEnabled(state, 'perfect_zhetian')) {
    settleV12C05RepeatCompletion(state, node.id, completedAt);
  }
  notifyQuestEvent(state, { type: 'explore', nodeId: node.id });
  syncUnlockedMaps(state);
  appendLog(state, 'quest', '探索完成【' + node.title + '】', 'jade');
  return true;
}

export function startTimedExploration(
  state: GameState,
  nodeId: string,
  now = Date.now()
): { ok: boolean; message: string; durationSec?: number } {
  if (resolveExplorationNode(nodeId)?.repeatRewards) now = readTrustedV12OnlineWallClockNowMs();
  const writeGate = checkGlobalStateMutationAllowed(state, '开启探索观摩', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》Mod 扩展包。' };
  }
  if (!isV12C03NodeActivatedInImplA(nodeId) && VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(nodeId)) {
    return { ok: false, message: '该原初 L2 持续产出节点将于 IMPL-C 阶段统一开放，当前不可启动。' };
  }
  const node = resolveExplorationNode(nodeId);
  if (!node || !node.observationDurationSec) {
    return { ok: false, message: '该探索节点不支持计时观摩。' };
  }
  if (node.mapId.startsWith('xii_')) {
    const auth = checkV12OperationAuthority(state, 'exploration_node', nodeId);
    if (!auth.ok) {
      return { ok: false, message: auth.reason ?? `权限不足：开启该探索观摩需要 ${auth.requiredLevel}。` };
    }
  }
  const exp = ensureExplorationState(state);
  const soulSurvey = node.requireOnMap && /^node_v12_m0[123]_/.test(node.id);
  if (soulSurvey && (!onAuthorizedNodeMap(state, node) || state.activity.type !== 'idle' ||
      Object.keys(exp.activeTimers!).length || isV12OfflineSettlementInProgress(state))) {
    return { ok: false, message: '请在所属地图空闲时开始调查。' };
  }
  if (node.repeatRewards) {
    if (!node.repeatable || !onAuthorizedNodeMap(state, node) || !now ||
        !(now >= (exp.repeatableCooldowns![nodeId] ?? 0)) || state.activity.type !== 'idle' ||
        Object.keys(exp.activeTimers!).length > 0 || isV12OfflineSettlementInProgress(state)) {
      return { ok: false, message: '请在所属地图空闲且冷却结束后探索。' };
    }
  } else if (state.activity.type === 'exploration') {
    return { ok: false, message: '已有探索正在进行。' };
  } else if (exp.completedNodes.includes(nodeId)) {
    return { ok: false, message: '该观摩任务已经完成。' };
  }
  if (exp.activeTimers![nodeId]) {
    const t = exp.activeTimers![nodeId];
    const rem = Math.max(0, t.durationSec - t.elapsedSec);
    return {
      ok: false,
      message: `【${node.title}】正在进行中，剩余 ${formatCountdownMmSs(rem)}，到期后将自动完成。`,
    };
  }

  const pre = isNodePrereqMet(state, node);
  if (!pre.ok) {
    return { ok: false, message: pre.missingReasons[0] ?? '前置条件未满足。' };
  }

  // Consume required items upfront so player cannot double-spend them mid-ritual
  const consumeRes = consumeRequiredItemsIfNeeded(state, node);
  if (!consumeRes.ok) {
    return { ok: false, message: consumeRes.missingText ?? '所需材料不足。' };
  }

  if (node.repeatRewards || soulSurvey || getV12C03NodeConfig(nodeId) || getV12C04NodeConfig(nodeId) || getV12C05NodeConfig(nodeId)) {
    state.activity = { type: 'exploration', nodeId, mapId: node.mapId };
  }
  exp.activeTimers![nodeId] = {
    nodeId,
    startedAt: now,
    durationSec: node.observationDurationSec,
    elapsedSec: 0,
  };

  const durLabel = formatObservationDuration(node.observationDurationSec);
  const msg = `已开始【${node.title}】，需静心耗时 ${durLabel}，结束后将自动完成并发放奖励！`;
  appendLog(state, 'quest', msg, 'jade');
  return { ok: true, message: msg, durationSec: node.observationDurationSec };
}

export function cancelTimedExploration(
  state: GameState,
  nodeId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '取消探索观摩');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const exp = ensureExplorationState(state);
  const active = exp.activeTimers?.[nodeId];
  if (!active) {
    return { ok: false, message: '当前没有可取消的计时探索。' };
  }
  delete exp.activeTimers![nodeId];
  if (state.activity.type === 'exploration' && state.activity.nodeId === nodeId) {
    state.activity = { type: 'idle' };
  }
  const node = resolveExplorationNode(nodeId);
  return {
    ok: true,
    message: `已取消探索【${node?.title ?? nodeId}】，未发放奖励且未进入冷却。`,
  };
}

/**
 * Advances all active timed exploration rituals (called from tickGame & offline settlement).
 * Auto-completes any ritual whose elapsedSec >= durationSec!
 */
export function tickExplorationTimers(
  state: GameState,
  dt: number,
  options?: { settledVia?: 'online' | 'offline'; now?: number }
): string[] {
  if (!checkGlobalStateMutationAllowed(state, '推进探索计时').allowed) {
    return [];
  }
  if (!isModEnabled(state, 'perfect_zhetian') || !Number.isFinite(dt) || dt <= 0) return [];
  const exp = ensureExplorationState(state);
  const timers = exp.activeTimers ?? {};
  const completedIds: string[] = [];

  for (const [nodeId, entry] of Object.entries(timers)) {
    const node = resolveExplorationNode(nodeId);
    if (
      !isV12C03StageActivatedInBuild('IMPL-C') &&
      VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(nodeId)
    ) {
      delete timers[nodeId];
      if (state.activity.type === 'exploration' && state.activity.nodeId === nodeId) {
        state.activity = { type: 'idle' };
      }
      continue;
    }
    if (node?.repeatRewards) {
      const owns = state.activity.type === 'exploration' && state.activity.nodeId === nodeId;
      const cancel = () => {
        delete timers[nodeId];
        if (owns) state.activity = { type: 'idle' };
      };
      const wall = readTrustedV12OnlineWallClockNowMs();
      const offline = isV12OfflineSettlementInProgress(state);
      const now = offline ? Math.min(wall, options?.now ?? 0) : wall;
      if (!owns || !onAuthorizedNodeMap(state, node) || !isNodePrereqMet(state, node).ok ||
          !Number.isFinite(dt) || !now || !(entry.startedAt > 0 && entry.startedAt <= now) ||
          !(entry.startedAt >= (exp.repeatableCooldowns![nodeId] ?? 0)) ||
          entry.durationSec !== node.observationDurationSec || !(entry.elapsedSec >= 0 && entry.elapsedSec < entry.durationSec)) {
        cancel();
        continue;
      }
      const speed = getV12ExplorationSpeedMultiplier(state, node);
      const remaining = (entry.durationSec - entry.elapsedSec) / speed;
      if (dt + 1e-9 < remaining) {
        entry.elapsedSec += dt * speed;
        continue;
      }
      const completedAt = offline ? Math.max(entry.startedAt, now - Math.floor(Math.max(0, dt - remaining) * 1000)) : now;
      cancel();
      if (settleTimedRepeat(state, node, completedAt)) completedIds.push(nodeId);
      continue;
    }
    if (node?.requireOnMap && /^node_v12_m0[123]_/.test(node.id)) {
      const owns = state.activity.type === 'exploration' && state.activity.nodeId === nodeId;
      if (!owns || !onAuthorizedNodeMap(state,node) || !isNodePrereqMet(state,node).ok ||
          exp.completedNodes.includes(nodeId)) {
        if (owns) state.activity = { type: 'idle' };
        delete timers[nodeId];
        continue;
      }
    }
    if (!node || exp.completedNodes.includes(nodeId)) {
      delete timers[nodeId];
      continue;
    }
    if (node.mapId.startsWith('xii_')) {
      const auth = checkV12OperationAuthority(state, 'exploration_node', nodeId);
      const prereq = isNodePrereqMet(state, node, {
        ignoreItems: true,
        ignoreOnMap: true,
      });
      if (!auth.ok || !prereq.ok) {
        delete timers[nodeId];
        continue;
      }
    }
    const speedMult = node.mapId.startsWith('xii_')
      ? getV12ExplorationSpeedMultiplier(state, node)
      : 1;
    entry.elapsedSec += dt * speedMult;
    if (entry.elapsedSec >= entry.durationSec) {
      delete timers[nodeId];
      if (state.activity.type === 'exploration' && state.activity.nodeId === nodeId) state.activity = { type: 'idle' };
      // Items were already consumed when starting the timed ritual
      const fin = finalizeNodeCompletion(state, node, {
        skipItemConsume: true,
        settledVia: options?.settledVia,
        now: options?.now,
      });
      if (fin.ok) {
        completedIds.push(nodeId);
      }
    }
  }
  return completedIds;
}

// =========================================================================
// Repeatable Patrol System (Fresh Kill Target + 30~60 Min Cooldown)
// =========================================================================

export interface RepeatableStatusInfo {
  phase: 'locked' | 'cooldown' | 'ready' | 'in_progress' | 'claimable';
  cooldownRemainingSec: number;
  currentRoundKills: number;
  requiredKills: number;
  monsterId?: string;
  monsterName?: string;
  lockReason?: string;
}

export function getRepeatableNodeStatus(
  state: GameState,
  nodeId: string,
  now = Date.now()
): RepeatableStatusInfo {
  const node = resolveExplorationNode(nodeId);
  if (!node) {
    return { phase: 'locked', cooldownRemainingSec: 0, currentRoundKills: 0, requiredKills: 0 };
  }
  const exp = ensureExplorationState(state);
  const pre = isNodePrereqMet(state, node, { ignoreItemsAndKills: true, ignoreOnMap: true });
  const monsterId = node.requiredKills?.monsterId;
  const requiredKills = node.requiredKills?.count ?? 0;
  const monsterName = monsterId
    ? (getDisplayMonster(state, monsterId)?.name ?? MONSTERS[monsterId]?.name ?? monsterId)
    : undefined;

  if (!pre.ok) {
    return {
      phase: 'locked',
      cooldownRemainingSec: 0,
      currentRoundKills: 0,
      requiredKills,
      monsterId,
      monsterName,
      lockReason: pre.missingReasons[0],
    };
  }

  const activeRun = exp.activeRepeatableRuns?.[nodeId];
  if (activeRun) {
    const nowKills = state.codex.monsters[activeRun.monsterId] ?? 0;
    const gained = Math.max(0, nowKills - activeRun.startKills);
    return {
      phase: gained >= activeRun.requiredKills ? 'claimable' : 'in_progress',
      cooldownRemainingSec: 0,
      currentRoundKills: Math.min(activeRun.requiredKills, gained),
      requiredKills: activeRun.requiredKills,
      monsterId: activeRun.monsterId,
      monsterName,
    };
  }

  const cdEnd = exp.repeatableCooldowns?.[nodeId] ?? 0;
  if (cdEnd > now) {
    return {
      phase: 'cooldown',
      cooldownRemainingSec: Math.ceil((cdEnd - now) / 1000),
      currentRoundKills: 0,
      requiredKills,
      monsterId,
      monsterName,
    };
  }

  return {
    phase: 'ready',
    cooldownRemainingSec: 0,
    currentRoundKills: 0,
    requiredKills,
    monsterId,
    monsterName,
  };
}

export function startRepeatablePatrol(
  state: GameState,
  nodeId: string,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '接取巡查任务', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用 Mod 扩展包。' };
  }
  const node = resolveExplorationNode(nodeId);
  if (!node || !node.repeatable || !node.requiredKills) {
    return { ok: false, message: '该节点不支持可重复巡查任务。' };
  }
  const status = getRepeatableNodeStatus(state, nodeId, now);
  if (status.phase === 'locked') {
    return { ok: false, message: status.lockReason ?? '前置条件未满足。' };
  }
  if (status.phase === 'cooldown') {
    return {
      ok: false,
      message: `【${node.title}】冷却中，还需等待 ${formatCountdownMmSs(status.cooldownRemainingSec)}。`,
    };
  }
  if (status.phase === 'in_progress' || status.phase === 'claimable') {
    return {
      ok: false,
      message: `本轮巡查已接取（击杀进度 ${status.currentRoundKills}/${status.requiredKills}）。`,
    };
  }

  const exp = ensureExplorationState(state);
  const startKills = state.codex.monsters[node.requiredKills.monsterId] ?? 0;
  exp.activeRepeatableRuns![nodeId] = {
    nodeId,
    monsterId: node.requiredKills.monsterId,
    startKills,
    requiredKills: node.requiredKills.count,
    startedAt: now,
  };

  const msg = `已接取【${node.title}】：请前往击败 ${node.requiredKills.count} 只【${status.monsterName}】后交付领奖！`;
  appendLog(state, 'quest', msg, 'jade');
  return { ok: true, message: msg };
}

function recordValidXiNormalExplorationRound(state: GameState, mapId: string): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  if (!mapId.startsWith('xi_m')) return;
  const ah = ensureAboveHeavensState(state);
  if (!ah.xiNormalExplorationRounds) ah.xiNormalExplorationRounds = {};
  ah.xiNormalExplorationRounds[mapId] = (ah.xiNormalExplorationRounds[mapId] ?? 0) + 1;
}

export function claimRepeatablePatrol(
  state: GameState,
  nodeId: string,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '领取巡查奖励', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用 Mod 扩展包。' };
  }
  const node = resolveExplorationNode(nodeId);
  if (!node || !node.repeatable) return { ok: false, message: '节点不存在。' };
  const status = getRepeatableNodeStatus(state, nodeId, now);
  if (status.phase === 'cooldown') {
    return {
      ok: false,
      message: `【${node.title}】正在冷却中，剩余 ${formatCountdownMmSs(status.cooldownRemainingSec)}。`,
    };
  }
  if (status.phase === 'ready') {
    return { ok: false, message: '请先接取本轮巡查任务，再前往击杀目标怪物！' };
  }
  if (status.phase !== 'claimable') {
    return {
      ok: false,
      message: `击杀进度不足：需击败【${status.monsterName}】（${status.currentRoundKills}/${status.requiredKills}）。`,
    };
  }

  const fin = finalizeNodeCompletion(state, node);
  if (!fin.ok) return fin;

  const exp = ensureExplorationState(state);
  delete exp.activeRepeatableRuns![nodeId];
  const cdSec = node.cooldownSec ?? 1800;
  exp.repeatableCooldowns![nodeId] = now + cdSec * 1000;
  if (node.category !== 'hidden') {
    recordValidXiNormalExplorationRound(state, node.mapId);
  }

  const mins = Math.round(cdSec / 60);
  return {
    ok: true,
    message: `${fin.message}（下次可接取冷却：${mins} 分钟）`,
  };
}

// =========================================================================
// Unified Node Action Dispatcher (No More Shallow Blind One-Clicks!)
// =========================================================================

export interface InvestigateNodeResult {
  ok: boolean;
  message: string;
  needsPuzzleId?: string;
  redirectToMapId?: string;
  redirectNpcId?: string;
  redirectCombat?: { mapId: string; monsterId: string };
  redirectSkillId?: SkillId;
}

export function investigateExplorationNode(
  state: GameState,
  nodeId: string,
  now = Date.now(),
  rng: () => number = Math.random,
  reply?: string
): InvestigateNodeResult {
  const writeGate = checkGlobalStateMutationAllowed(state, '探查探索节点', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先在系统设置中启用《完美世界 × 遮天》Mod 扩展包。' };
  }
  const node = resolveExplorationNode(nodeId);
  if (!node) return { ok: false, message: '未找到该探索节点。' };
  if (
    !isV12C03StageActivatedInBuild('IMPL-C') &&
    VOLUME12_C03_DELAYED_L2_CONTINUOUS_NODE_IDS.has(nodeId)
  ) {
    return {
      ok: false,
      message: '该原初 L2 持续产出节点将于 IMPL-C 阶段统一开放，当前保持未激活。',
    };
  }
  if (node.mapId.startsWith('xii_')) {
    const auth = checkV12OperationAuthority(state, 'exploration_node', nodeId);
    if (!auth.ok) {
      return { ok: false, message: auth.reason ?? `权限不足：调查该节点需要 ${auth.requiredLevel}。` };
    }
  }

  const exp = ensureExplorationState(state);
  const alreadyDone = exp.completedNodes.includes(nodeId);
  if (alreadyDone && !node.repeatable) {
    return { ok: false, message: '该探索事件已完成，记录已收入探索日志。' };
  }

  if (node.encounterReplies) {
    if (!reply || !Object.hasOwn(node.encounterReplies, reply) || !onAuthorizedNodeMap(state,node) ||
        !isNodePrereqMet(state,node).ok || isV12OfflineSettlementInProgress(state)) {
      return { ok: false, message: '请在异动出现后亲赴现场选择回应。' };
    }
    const res = finalizeNodeCompletion(state, node, { now, rng });
    if (!res.ok) return res;
    const line = node.encounterReplies[reply];
    appendLog(state, 'quest', line, 'jade');
    return { ok: true, message: line + ' ' + res.message };
  }
  if (node.repeatRewards) return startTimedExploration(state, nodeId);
  // 1. Repeatable patrol flow (accept -> defeat monsters -> claim -> 30~60m cooldown)
  if (node.actionType === 'repeatable_patrol' || node.repeatable) {
    const rStatus = getRepeatableNodeStatus(state, nodeId, now);
    if (rStatus.phase === 'locked') {
      return { ok: false, message: rStatus.lockReason ?? '前置条件未满足。' };
    }
    if (rStatus.phase === 'cooldown') {
      return {
        ok: false,
        message: `【${node.title}】冷却中，剩余 ${formatCountdownMmSs(rStatus.cooldownRemainingSec)}。`,
      };
    }
    if (rStatus.phase === 'ready') {
      return startRepeatablePatrol(state, nodeId, now);
    }
    if (rStatus.phase === 'in_progress') {
      return {
        ok: false,
        redirectCombat: rStatus.monsterId
          ? { mapId: node.mapId, monsterId: rStatus.monsterId }
          : undefined,
        message: `巡查进行中：请前往击败【${rStatus.monsterName}】（${rStatus.currentRoundKills}/${rStatus.requiredKills}）。`,
      };
    }
    return claimRepeatablePatrol(state, nodeId, now);
  }

  // 2. Hidden node reveal gate (must complete all A + B on map + prior hidden chain!)
  if (node.category === 'hidden') {
    const rev = isHiddenNodeRevealed(state, node);
    if (!rev.revealed) {
      return { ok: false, message: rev.lockReason ?? '尚未满足隐藏机缘显现条件。' };
    }
  }

  // 3. NPC Dialogue & Special Item Ritual nodes MUST be completed on the map by talking to NPC!
  if (node.actionType === 'npc_dialogue' || node.actionType === 'npc_item_ritual') {
    const basePre = isNodePrereqMet(state, node, { ignoreItemsAndKills: true, ignoreOnMap: true });
    if (!basePre.ok) {
      return { ok: false, message: basePre.missingReasons[0] ?? '前置条件尚未满足。' };
    }
    const grantCfg = node.npcDialogue?.grantItemBeforeComplete;
    const needsGrantFirst =
      grantCfg && getItemCount(state, grantCfg.itemId) < grantCfg.count;
    const npcId = needsGrantFirst ? grantCfg.giverNpcId : node.targetNpcId;
    const npcName = npcId ? (NPCS[npcId]?.name ?? npcId) : '对应人物';
    const mapName = getDisplayMap(state, node.mapId).name;
    return {
      ok: false,
      redirectToMapId: node.mapId,
      redirectNpcId: npcId,
      message: needsGrantFirst
        ? `请切换至【${mapName}】地图，与【${npcName}】对话领取特殊调查道具！`
        : `请切换至【${mapName}】地图，点击【${npcName}】触发剧情对话完成本探索！`,
    };
  }

  // 4. Sparring Combat node (e.g. 少年石昊 10x boss power)
  if (node.actionType === 'sparring_combat' && node.requiredKills) {
    const basePre = isNodePrereqMet(state, node, { ignoreItemsAndKills: true, ignoreOnMap: true });
    if (!basePre.ok) {
      return { ok: false, message: basePre.missingReasons[0] ?? '前置条件尚未满足。' };
    }
    const killPre = isNodePrereqMet(state, node, { ignoreOnMap: true });
    if (!killPre.ok) {
      return {
        ok: false,
        redirectToMapId: node.mapId,
        redirectNpcId: node.targetNpcId,
        redirectCombat: { mapId: node.mapId, monsterId: node.requiredKills.monsterId },
        message: `${killPre.missingReasons[0]}，请前往【${getDisplayMap(state, node.mapId).name}】找到对手迎战！`,
      };
    }
    return finalizeNodeCompletion(state, node, { rng });
  }

  // 5. Gather & Hand-in node (e.g. 石林虎整备猎具)
  if (node.actionType === 'gather_handin') {
    const basePre = isNodePrereqMet(state, node, { ignoreItemsAndKills: true, ignoreOnMap: true });
    if (!basePre.ok) {
      return { ok: false, message: basePre.missingReasons[0] ?? '前置条件尚未满足。' };
    }
    const itemPre = isNodePrereqMet(state, node, { ignoreOnMap: true });
    if (!itemPre.ok) {
      return {
        ok: false,
        redirectSkillId: node.suggestedSkillId,
        message: `${itemPre.missingReasons[0]}，请先前往【生活采集】收集所需材料！`,
      };
    }
    if (node.targetNpcId) {
      if (node.id === 'node_gw_side_herb_valley' && state.currentMapId === node.mapId) {
        return finalizeNodeCompletion(state, node, { rng });
      }
      const npcName = NPCS[node.targetNpcId]?.name ?? node.targetNpcId;
      const mapName = getDisplayMap(state, node.mapId).name;
      return {
        ok: false,
        redirectToMapId: node.mapId,
        redirectNpcId: node.targetNpcId,
        message: `材料已集齐！请前往【${mapName}】交付给【${npcName}】完成支线！`,
      };
    }
    return finalizeNodeCompletion(state, node, { rng });
  }

  // 6. Timed Observation Ritual node (e.g. 10-min 青铜药鼎洗礼观摩)
  if (node.actionType === 'timed_observation' && node.observationDurationSec) {
    if (
      node.puzzleId &&
      (VOLUME12_C03_PUZZLE_MAP[node.puzzleId] || VOLUME12_C04_PUZZLE_MAP[node.puzzleId])
    ) {
      const puz = resolveExplorationPuzzle(node.puzzleId);
      const prog = getPuzzleProgress(state, node.puzzleId);
      if (puz) {
        for (const note of puz.clueNotes) {
          if (!exp.collectedClueNotes.includes(note)) {
            exp.collectedClueNotes.push(note);
          }
        }
      }
      if (!prog.solved) {
        return {
          ok: false,
          needsPuzzleId: node.puzzleId,
          message: `请先前往【${puz?.title ?? node.puzzleId}】破解全部阶段机关，再开启限时观摩。`,
        };
      }
    }
    const activeTimer = exp.activeTimers?.[nodeId];
    if (activeTimer) {
      const rem = Math.max(0, activeTimer.durationSec - activeTimer.elapsedSec);
      return {
        ok: false,
        message: `【${node.title}】观摩进行中，剩余 ${formatCountdownMmSs(rem)}，结束后自动完成！`,
      };
    }
    if (node.requireOnMap && state.currentMapId !== node.mapId) {
      const mapName = getDisplayMap(state, node.mapId).name;
      return {
        ok: false,
        redirectToMapId: node.mapId,
        redirectNpcId: node.targetNpcId,
        message: `请先前往【${mapName}】地图访问目标地点开启计时观摩！`,
      };
    }
    return startTimedExploration(state, nodeId, now);
  }

  // 7. Standard prerequisite / combat / item / puzzle check
  const prereqIgnoreMap = isNodePrereqMet(state, node, { ignoreOnMap: true });
  const prereq = isNodePrereqMet(state, node);
  if (!prereq.ok) {
    if (!prereqIgnoreMap.ok && node.requiredKills) {
      return {
        ok: false,
        redirectCombat: { mapId: node.mapId, monsterId: node.requiredKills.monsterId },
        message: prereq.missingReasons[0] ?? '尚未满足前置条件。',
      };
    }
    if (prereqIgnoreMap.ok && node.requireOnMap && state.currentMapId !== node.mapId) {
      return {
        ok: false,
        redirectToMapId: node.mapId,
        redirectNpcId: node.targetNpcId,
        message: prereq.missingReasons[0] ?? '请先切换并前往目标地图。',
      };
    }
    return { ok: false, message: prereq.missingReasons[0] ?? '前置条件尚未满足。' };
  }

  if (node.puzzleId) {
    const puz = resolveExplorationPuzzle(node.puzzleId);
    const prog = getPuzzleProgress(state, node.puzzleId);
    if (puz) {
      for (const note of puz.clueNotes) {
        if (!exp.collectedClueNotes.includes(note)) {
          exp.collectedClueNotes.push(note);
        }
      }
    }
    if (!prog.solved) {
      return {
        ok: false,
        needsPuzzleId: node.puzzleId,
        message: `已搜集相关线索！请先在下方解开谜题【${puz?.title ?? node.puzzleId}】以完成此节点。`,
      };
    }
  }

  return finalizeNodeCompletion(state, node, { rng });
}

/**
 * Unlocks a progressive hint tier (1 -> 2 -> 3) for a puzzle.
 * Using hints ONLY disables the optional perfect-clear copper bonus; never blocks main progression.
 */
export function revealPuzzleHint(
  state: GameState,
  puzzleId: string,
  tier: 1 | 2 | 3
): { ok: boolean; hintText?: string; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '开启谜题提示');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档处于全局只读终局态。' };
  }
  const puz = resolveExplorationPuzzle(puzzleId);
  if (!puz) return { ok: false, message: '谜题不存在。' };
  const prog = getPuzzleProgress(state, puzzleId);
  if (tier > prog.hintsUnlocked) {
    prog.hintsUnlocked = tier;
  }
  const hintText = puz.hints[tier - 1];
  return { ok: true, hintText, message: `已开启第 ${tier} 级提示。` };
}

function checkStageSolution(
  mode: PuzzleDefinition['stages'][number]['mode'],
  selectedIds: string[],
  solution: string[]
): boolean {
  if (selectedIds.length !== solution.length) return false;
  if (mode === 'sequence') {
    return solution.every((id, idx) => selectedIds[idx] === id);
  }
  const a = [...selectedIds].sort();
  const b = [...solution].sort();
  return a.every((v, idx) => v === b[idx]);
}

/**
 * Submits an attempt for the current stage of a puzzle.
 * - Retry-safe: wrong attempts NEVER destroy mechanisms or lock progression.
 * - Enforces linked node's hidden/item/kill prerequisites before solving hidden puzzles.
 */
export function submitPuzzleAttempt(
  state: GameState,
  puzzleId: string,
  selectedIds: string[],
  rng: () => number = Math.random
): {
  ok: boolean;
  solved: boolean;
  stageAdvanced: boolean;
  perfectClear: boolean;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '解谜推演');
  if (!writeGate.allowed) {
    return {
      ok: false,
      solved: false,
      stageAdvanced: false,
      perfectClear: false,
      message: writeGate.reason ?? '当前存档处于全局只读终局态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      solved: false,
      stageAdvanced: false,
      perfectClear: false,
      message: '请先启用 Mod 扩展包。',
    };
  }
  const puz = resolveExplorationPuzzle(puzzleId);
  if (!puz) {
    return { ok: false, solved: false, stageAdvanced: false, perfectClear: false, message: '谜题不存在。' };
  }
  if (isModEnabled(state, 'perfect_zhetian') && getV12C05PuzzleConfig(puzzleId)) {
    const pick = Array.isArray(selectedIds) ? String(selectedIds[0] ?? '') : '';
    return submitV12C05PuzzleAttempt(state, puzzleId, pick);
  }
  if (puz.mapId.startsWith('xii_')) {
    const auth = checkV12OperationAuthority(state, 'puzzle', puzzleId);
    if (!auth.ok) {
      return {
        ok: false,
        solved: false,
        stageAdvanced: false,
        perfectClear: false,
        message: auth.reason ?? `权限不足：破解该谜题需要 ${auth.requiredLevel}。`,
      };
    }
  }

  const c03Puz = VOLUME12_C03_PUZZLE_MAP[puzzleId];
  const c04Puz = VOLUME12_C04_PUZZLE_MAP[puzzleId];
  const linkedNode = resolveLinkedNodeForPuzzle(puzzleId);
  const staged = puz.stages.some(s => s.stageFlag);
  if (c03Puz) {
    const expNow = ensureExplorationState(state);
    const onMap = state.currentMapId === c03Puz.mapId && state.unlockedMaps.includes(c03Puz.mapId);
    const missingNode = c03Puz.requiredNodes.find((nid) => !expNow.completedNodes.includes(nid));
    const missingFlag = c03Puz.requiredFlags.find((f) => !(state.lore?.plotFlags ?? []).includes(f));
    if (isV12OfflineSettlementInProgress(state) || !onMap) {
      return { ok: false, solved: false, stageAdvanced: false, perfectClear: false, message: '请亲赴机关所在地图并保持在线状态下主动解谜。' };
    }
    if (missingNode) {
      const depDef = resolveExplorationNode(missingNode);
      return {
        ok: false,
        solved: false,
        stageAdvanced: false,
        perfectClear: false,
        message: `前置证据未齐：需先完成【${depDef?.title ?? missingNode}】。`,
      };
    }
    if (missingFlag) {
      return {
        ok: false,
        solved: false,
        stageAdvanced: false,
        perfectClear: false,
        message: describePlotFlagRequirement(missingFlag),
      };
    }
    if (
      c03Puz.rewardPolicy.mode === 'merged_into_host_node' &&
      linkedNode &&
      expNow.completedNodes.includes(linkedNode.id)
    ) {
      return {
        ok: false,
        solved: false,
        stageAdvanced: false,
        perfectClear: false,
        message: '宿主探索节点已完成，关联机关已收敛。',
      };
    }
  } else if (c04Puz) {
    const expNow = ensureExplorationState(state);
    const onMap = state.currentMapId === c04Puz.mapId && state.unlockedMaps.includes(c04Puz.mapId);
    if (isV12OfflineSettlementInProgress(state) || !onMap) {
      return { ok: false, solved: false, stageAdvanced: false, perfectClear: false, message: '请亲赴机关所在地图并保持在线状态下主动解谜。' };
    }
    if (c04Puz.requiredNodeId && !expNow.completedNodes.includes(c04Puz.requiredNodeId)) {
      const depDef = resolveExplorationNode(c04Puz.requiredNodeId);
      return {
        ok: false,
        solved: false,
        stageAdvanced: false,
        perfectClear: false,
        message: `前置证据未齐：需先完成【${depDef?.title ?? c04Puz.requiredNodeId}】。`,
      };
    }
    if (
      !c04Puz.preservesLegacyHostReward &&
      c04Puz.rewardMode === 'merged_with_host_node' &&
      linkedNode &&
      expNow.completedNodes.includes(linkedNode.id)
    ) {
      return {
        ok: false,
        solved: false,
        stageAdvanced: false,
        perfectClear: false,
        message: '宿主探索节点已完成，关联机关已收敛。',
      };
    }
  } else {
    if ((staged || linkedNode?.requiredQuestStarted) && (isV12OfflineSettlementInProgress(state) || !linkedNode || linkedNode.mapId !== puz.mapId ||
        !onAuthorizedNodeMap(state, linkedNode) || !isNodePrereqMet(state, linkedNode).ok ||
        (staged && state.exploration?.completedNodes.includes(linkedNode.id)))) {
      return { ok: false, solved: false, stageAdvanced: false, perfectClear: false, message: '请在机关所在地满足前置后主动解谜。' };
    }
    if (linkedNode) {
      if (linkedNode.category === 'hidden') {
        const pre = isNodePrereqMet(state, linkedNode, { ignoreOnMap: true });
        if (!pre.ok) {
          return {
            ok: false,
            solved: false,
            stageAdvanced: false,
            perfectClear: false,
            message: pre.missingReasons[0] ?? '尚未满足隐藏谜题的前置条件。',
          };
        }
      } else {
        if (linkedNode.minRealmIndex && state.realmIndex < linkedNode.minRealmIndex) {
          return {
            ok: false,
            solved: false,
            stageAdvanced: false,
            perfectClear: false,
            message: `需要境界序号 ≥ ${linkedNode.minRealmIndex} 方可破解此谜题。`,
          };
        }
        for (const flag of linkedNode.requiredFlags ?? []) {
          if (!(state.lore?.plotFlags ?? []).includes(flag)) {
            return {
              ok: false,
              solved: false,
              stageAdvanced: false,
              perfectClear: false,
              message: describePlotFlagRequirement(flag),
            };
          }
        }
        for (const reqIt of linkedNode.requiredItems ?? []) {
          const owned = getItemCount(state, reqIt.itemId);
          if (owned < reqIt.count) {
            const itemName = getDisplayItem(state, reqIt.itemId)?.name ?? reqIt.itemId;
            return {
              ok: false,
              solved: false,
              stageAdvanced: false,
              perfectClear: false,
              message: `缺少道具【${itemName}】（${owned}/${reqIt.count}）`,
            };
          }
        }
      }
    }
  }

  const exp = ensureExplorationState(state);
  for (const note of puz.clueNotes) {
    if (!exp.collectedClueNotes.includes(note)) {
      exp.collectedClueNotes.push(note);
    }
  }

  const prog = getPuzzleProgress(state, puzzleId);
  if (prog.solved) {
    return {
      ok: true,
      solved: true,
      stageAdvanced: false,
      perfectClear: prog.perfectClear,
      message: '该谜题已经破解，无需重复作答。',
    };
  }

  if (staged && (!Number.isInteger(prog.currentStage) || prog.currentStage < 0 || prog.currentStage >= puz.stages.length ||
      puz.stages.some((s, i) => s.stageFlag && state.lore.plotFlags.includes(s.stageFlag) !== (i < prog.currentStage)))) {
    return { ok: false, solved: false, stageAdvanced: false, perfectClear: false, message: '机关进度与已解阶段不符。' };
  }
  const stageIdx = Math.min(prog.currentStage, puz.stages.length - 1);
  const stage = puz.stages[stageIdx];
  prog.attempts += 1;

  const correct = checkStageSolution(stage.mode, selectedIds, stage.solution);
  if (!correct) {
    return {
      ok: false,
      solved: false,
      stageAdvanced: false,
      perfectClear: false,
      message: stage.wrongFeedback ?? '古纹轻轻震颤后复归原位（机关完好无损）。请结合线索记录或开启分级提示后重新尝试！',
    };
  }

  if (stage.stageFlag) grantPlotFlag(state, stage.stageFlag);
  // Stage succeeded
  if (stageIdx + 1 < puz.stages.length) {
    prog.currentStage = stageIdx + 1;
    if (c03Puz && isModEnabled(state, 'perfect_zhetian')) {
      const v12 = ensureVolume12State(state);
      if (!v12.c03PuzzleProgress) v12.c03PuzzleProgress = {};
      v12.c03PuzzleProgress[puzzleId] = {
        completedStages: Array.from({ length: prog.currentStage }, (_, i) => i + 1),
        cleared: false,
      };
    }
    if (c04Puz && isModEnabled(state, 'perfect_zhetian')) {
      const v12 = ensureVolume12State(state);
      if (!v12.c04PuzzleProgress) v12.c04PuzzleProgress = {};
      v12.c04PuzzleProgress[puzzleId] = {
        completedStages: Array.from({ length: prog.currentStage }, (_, i) => i + 1),
        cleared: false,
      };
      const unlockedFlags = getV12C04PuzzleGrantFlags(puzzleId, prog.currentStage);
      for (const fl of unlockedFlags) {
        grantPlotFlag(state, fl);
        if (VOLUME12_C04_VALID_PREP_FLAG_SET.has(fl)) {
          if (!v12.c04PrepFlags) v12.c04PrepFlags = [];
          if (!v12.c04PrepFlags.includes(fl)) v12.c04PrepFlags.push(fl);
        }
      }
    }
    const baseMsg = `【${puz.title}】第 ${stageIdx + 1}/${puz.stages.length} 阶段破解成功！已开启下一阶段阵局。`;
    const msg = stage.successFeedback ? `${baseMsg} ${stage.successFeedback}` : baseMsg;
    appendLog(state, 'quest', msg, 'jade');
    return {
      ok: true,
      solved: false,
      stageAdvanced: true,
      perfectClear: false,
      message: msg,
    };
  }

  // Final stage solved!
  prog.solved = true;
  prog.currentStage = puz.stages.length;
  prog.perfectClear = prog.hintsUnlocked === 0;

  let rewardParts: string[] = [];
  if (c03Puz) {
    grantPlotFlag(state, c03Puz.completionFlag);
    if (isModEnabled(state, 'perfect_zhetian')) {
      const v12 = ensureVolume12State(state);
      if (!v12.c03PuzzleProgress) v12.c03PuzzleProgress = {};
      v12.c03PuzzleProgress[puzzleId] = {
        completedStages: Array.from({ length: puz.stages.length }, (_, i) => i + 1),
        cleared: true,
        clearedAt: Date.now(),
      };
      if (c03Puz.optionalPrepMitigation?.flag) {
        grantPlotFlag(state, c03Puz.optionalPrepMitigation.flag);
        if (!v12.c03PrepFlags) v12.c03PrepFlags = [];
        if (!v12.c03PrepFlags.includes(c03Puz.optionalPrepMitigation.flag)) {
          v12.c03PrepFlags.push(c03Puz.optionalPrepMitigation.flag);
        }
      }
      if (c03Puz.rewardPolicy.mode === 'standalone') {
        const settleRes = tryTriggerV12C03RewardSettlement(state, puzzleId, {
          commit: true,
          payRewards: true,
        });
        if (settleRes.ok) {
          rewardParts.push(settleRes.reason);
        }
      }
      syncVolume12Progress(state);
    }
  } else if (c04Puz) {
    grantPlotFlag(state, c04Puz.completionFlag);
    if (isModEnabled(state, 'perfect_zhetian')) {
      const v12 = ensureVolume12State(state);
      if (!v12.c04PuzzleProgress) v12.c04PuzzleProgress = {};
      v12.c04PuzzleProgress[puzzleId] = {
        completedStages: Array.from({ length: puz.stages.length }, (_, i) => i + 1),
        cleared: true,
        clearedAt: Date.now(),
      };
      const unlockedFlags = getV12C04PuzzleGrantFlags(puzzleId, puz.stages.length);
      for (const fl of unlockedFlags) {
        grantPlotFlag(state, fl);
        if (VOLUME12_C04_VALID_PREP_FLAG_SET.has(fl)) {
          if (!v12.c04PrepFlags) v12.c04PrepFlags = [];
          if (!v12.c04PrepFlags.includes(fl)) v12.c04PrepFlags.push(fl);
        }
      }
      if (c04Puz.rewardMode === 'independent' && c04Puz.settlementSourceId) {
        const settleRes = tryTriggerV12C04RewardSettlement(state, c04Puz.settlementSourceId, {
          commit: true,
          payRewards: true,
        });
        if (settleRes.ok) {
          rewardParts.push(settleRes.reason);
        }
      }
      syncVolume12Progress(state);
    }
  } else {
    // New staged arrays share one reward source with their linked node.
    rewardParts = staged ? [] : grantExplorationRewards(state, puz.rewards, puzzleId, rng);
    if (puz.mapId.startsWith('xii_') && isModEnabled(state, 'perfect_zhetian')) {
      rewardParts.push(...settleV12ExplorationRewards(state, puzzleId));
      syncVolume12Progress(state);
    }
    if (!staged && prog.perfectClear && puz.rewards.perfectBonusCopper) {
      state.copper += puz.rewards.perfectBonusCopper;
      rewardParts.push(`无提示完美解谜额外铜钱 +${puz.rewards.perfectBonusCopper}`);
    }
  }

  notifyQuestEvent(state, { type: 'puzzle', puzzleId });

  // Auto-complete non-timed linked exploration node if its prereqs are met
  if (!c03Puz && !c04Puz && linkedNode && !exp.completedNodes.includes(linkedNode.id)) {
    const pre = isNodePrereqMet(state, linkedNode, { ignoreOnMap: true });
    if (pre.ok) {
      finalizeNodeCompletion(state, linkedNode, { rng });
    }
  }

  const tfEvents = syncTenFiendsProgress(state);
  for (const ev of tfEvents) {
    appendLog(state, 'realm', ev, 'rare');
  }
  syncUnlockedMaps(state);
  if (isModEnabled(state, 'perfect_zhetian')) {
    syncAllWorldLore(state);
  }

  const msg = `成功破解【${puz.title}】${prog.perfectClear ? '（无提示完美解谜！）' : ''}！${stage.successFeedback ? `${stage.successFeedback} ` : ''}${rewardParts.length > 0 ? `获得：${rewardParts.join('、')}` : ''}`;
  appendLog(state, 'quest', msg, 'gold');

  return {
    ok: true,
    solved: true,
    stageAdvanced: false,
    perfectClear: prog.perfectClear,
    message: msg,
  };
}

/**
 * Repeatable Secret Realm / Trial Encounter action for baiduan_mountain & kunpeng_nest.
 * Now protected by a 30-minute cooldown (1800s) after each encounter to prevent infinite click farming.
 */
export function triggerSecretRealmEncounter(
  state: GameState,
  mapId: string,
  rng: () => number = Math.random,
  now = Date.now()
): { ok: boolean; title: string; message: string; progress: number; cooldownRemainingSec?: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '秘境探索', now);
  if (!writeGate.allowed) {
    return {
      ok: false,
      title: '终局只读',
      message: writeGate.reason ?? '当前存档已进入全局只读状态。',
      progress: 0,
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, title: '未启用扩展', message: '请先启用 Mod 扩展包。', progress: 0 };
  }
  if (!state.unlockedMaps.includes(mapId)) {
    return { ok: false, title: '区域未解锁', message: '请先解锁该秘境后再展开探索。', progress: 0 };
  }
  const exp = ensureExplorationState(state);
  const cdKey = `secret_realm:${mapId}`;
  const cdEnd = exp.repeatableCooldowns?.[cdKey] ?? 0;
  if (cdEnd > now) {
    const rem = Math.ceil((cdEnd - now) / 1000);
    return {
      ok: false,
      title: '秘境冷却中',
      message: `秘境灵机尚未恢复，请等待 ${formatCountdownMmSs(rem)} 后再探查。`,
      progress: exp.secretRealmProgress[mapId] ?? 0,
      cooldownRemainingSec: rem,
    };
  }

  const prev = exp.secretRealmProgress[mapId] ?? 0;
  const gain = 15;
  const next = Math.min(100, prev + gain);
  exp.secretRealmProgress[mapId] = next;
  exp.secretRealmEncounters[mapId] = (exp.secretRealmEncounters[mapId] ?? 0) + 1;
  exp.repeatableCooldowns![cdKey] = now + 1800 * 1000; // 30-min cooldown

  const roll = rng();
  if (mapId === 'baiduan_mountain') {
    if (roll < 0.4) {
      addItemToInventory(state, 'herb_baiduan_elixir', 2);
      state.cultivationXp += 180000;
      const msg = '在断山古药园深处采得【赤血宝药】×2，修为 +18万！（30分钟冷却）';
      appendLog(state, 'loot', `【百断山机缘】${msg}`, 'jade');
      return { ok: true, title: '古药园遗株', message: msg, progress: next };
    }
    if (roll < 0.75) {
      addItemToInventory(state, 'ore_immortal_gold', 1);
      state.copper += 28000;
      const msg = '于残破洞府掘出【九天仙金】×1 与 28,000 铜钱！（30分钟冷却）';
      appendLog(state, 'loot', `【百断山机缘】${msg}`, 'gold');
      return { ok: true, title: '残殿仙金矿脉', message: msg, progress: next };
    }
    addItemToInventory(state, 'herb_immortal_medicine', 1);
    state.spiritRoot.spiritStones += 35;
    const msg = '偶遇下界天骄切磋遗落的古匣，获得【不死药碎叶】×1 与灵石 +35！（30分钟冷却）';
    appendLog(state, 'loot', `【百断山奇遇】${msg}`, 'rare');
    return { ok: true, title: '天骄遗匣奇遇', message: msg, progress: next };
  }

  // kunpeng_nest & Volume 2 Kunpeng layers
  if (
    mapId === 'kunpeng_outer_nest' ||
    mapId === 'kunpeng_outer_hall' ||
    mapId === 'kunpeng_core_zone' ||
    mapId === 'kunpeng_trial_sanctum'
  ) {
    if (roll < 0.5) {
      addItemToInventory(state, 'mat_kunpeng_essence', 2);
      state.cultivationXp += 1600000;
      const msg = '在鲲鹏古阵潮汐缝隙收取【鲲鹏源晶】×2、修为 +160万！（30分钟冷却）';
      appendLog(state, 'loot', `【北海鲲鹏巢奇遇】${msg}`, 'rare');
      return { ok: true, title: '鲲鹏源晶脉动', message: msg, progress: next };
    }
    addItemToInventory(state, 'item_kunpeng_feather', 2);
    addItemToInventory(state, 'pill_kunpeng_gale', 1);
    state.copper += 150000;
    const msg = '于太古羽台拾获【鲲鹏残羽】×2、【扶摇极速丹】×1、铜钱 +150,000！（30分钟冷却）';
    appendLog(state, 'loot', `【北海鲲鹏巢奇遇】${msg}`, 'gold');
    return { ok: true, title: '黑金羽台馈赠', message: msg, progress: next };
  }

  // Volume 11 Above Heavens
  if (VOLUME11_ALL_MAP_CHAIN.includes(mapId)) {
    recordValidXiNormalExplorationRound(state, mapId);
    const pick = roll < 0.5 ? 'mat_v11_pure_jade_ash' : 'mat_v11_sky_gold_grain';
    addItemToInventory(state, pick, 2);
    state.cultivationXp += 1.2e15;
    const itemName = getDisplayItem(state, pick)?.name ?? pick;
    const msg = `在上苍外沿残阵间拾获【${itemName}】×2、修为 +1200兆！（30分钟冷却）`;
    appendLog(state, 'loot', `【上苍外沿奇遇】${msg}`, 'rare');
    return { ok: true, title: '白玉净火遗蕴', message: msg, progress: next };
  }

  // Volume 10 Ultimate Ancient Land
  if (VOLUME10_ALL_MAP_CHAIN.includes(mapId)) {
    const pick = roll < 0.5 ? 'mat_v10_dam_stone_anchor' : 'mat_v10_origin_stone_shard';
    addItemToInventory(state, pick, 2);
    state.cultivationXp += 680000000;
    const itemName = getDisplayItem(state, pick)?.name ?? pick;
    const msg = `在终极古地外缘残碑间收获【${itemName}】×2、修为 +6.8亿！（30分钟冷却）`;
    appendLog(state, 'loot', `【终极古地奇遇】${msg}`, 'rare');
    return { ok: true, title: '堤坝彼岸残痕', message: msg, progress: next };
  }

  // Volume 9 Sea of Realms
  if (VOLUME9_MAP_CHAIN.includes(mapId)) {
    const pick = roll < 0.5 ? 'mat_v9_sea_boundary_crystal' : 'mat_v9_star_compass_shard';
    addItemToInventory(state, pick, 2);
    state.cultivationXp += 420000000;
    const itemName = getDisplayItem(state, pick)?.name ?? pick;
    const msg = `于界海残界浪涛中打捞【${itemName}】×2、修为 +4.2亿！（30分钟冷却）`;
    appendLog(state, 'loot', `【界海秘境奇遇】${msg}`, 'rare');
    return { ok: true, title: '残界星澜遗珍', message: msg, progress: next };
  }

  // Volume 8 Burial Ground
  if (VOLUME8_BURIAL_MAP_CHAIN.includes(mapId)) {
    const pick = roll < 0.5 ? 'mat_v8_myriad_earth' : 'mat_v8_burial_bone_jade';
    addItemToInventory(state, pick, 2);
    state.cultivationXp += 260000000;
    const itemName = getDisplayItem(state, pick)?.name ?? pick;
    const msg = `在古葬秘境墨金矿脉拾得【${itemName}】×2、修为 +2.6亿！（30分钟冷却）`;
    appendLog(state, 'loot', `【葬土秘境奇遇】${msg}`, 'rare');
    return { ok: true, title: '葬土枯荣遗珍', message: msg, progress: next };
  }

  // Volume 8 Immortal Domain & Longevity Road
  if (VOLUME8_IMMORTAL_MAP_CHAIN.includes(mapId) || VOLUME8_ALL_MAP_CHAIN.includes(mapId)) {
    const pick = roll < 0.5 ? 'mat_v8_immortal_spirit_jade' : 'mat_v8_ancient_immortal_gold';
    addItemToInventory(state, pick, 2);
    state.cultivationXp += 260000000;
    const itemName = getDisplayItem(state, pick)?.name ?? pick;
    const msg = `于仙域古殿青金光雨中收取【${itemName}】×2、修为 +2.6亿！（30分钟冷却）`;
    appendLog(state, 'loot', `【仙域秘境奇遇】${msg}`, 'rare');
    return { ok: true, title: '青金仙辉馈赠', message: msg, progress: next };
  }

  // Volume 7 Border War
  if (VOLUME7_MAP_CHAIN.includes(mapId)) {
    const pick = roll < 0.5 ? 'mat_v7_war_relic_shard' : 'mat_v7_barrier_mending_jade';
    addItemToInventory(state, pick, 2);
    state.cultivationXp += 150000000;
    const itemName = getDisplayItem(state, pick)?.name ?? pick;
    const msg = `在边荒战壕遗迹回收【${itemName}】×2、修为 +1.5亿！（30分钟冷却）`;
    appendLog(state, 'loot', `【边荒大战奇遇】${msg}`, 'gold');
    return { ok: true, title: '边荒战阵遗物', message: msg, progress: next };
  }

  // Volume 6 Exotic Realm
  if (VOLUME6_MAP_CHAIN.includes(mapId)) {
    const pick = roll < 0.5 ? 'mat_v6_exotic_dark_gold' : 'mat_v6_law_fragment';
    addItemToInventory(state, pick, 2);
    state.cultivationXp += 95000000;
    const itemName = getDisplayItem(state, pick)?.name ?? pick;
    const msg = `于异域古迹暗纹缝隙取得【${itemName}】×2、修为 +9500万！（30分钟冷却）`;
    appendLog(state, 'loot', `【异域秘境奇遇】${msg}`, 'rare');
    return { ok: true, title: '异域古道暗金', message: msg, progress: next };
  }

  // Volume 5 Nine Heavens Borderland
  if (VOLUME5_ALL_MAP_CHAIN.includes(mapId)) {
    const pick = roll < 0.5 ? 'mat_v5_imperial_pass_iron' : 'mat_v5_border_blood_jade';
    addItemToInventory(state, pick, 2);
    state.cultivationXp += 42000000;
    const itemName = getDisplayItem(state, pick)?.name ?? pick;
    const msg = `在帝关边荒古垒寻获【${itemName}】×2、修为 +4200万！（30分钟冷却）`;
    appendLog(state, 'loot', `【九天十地奇遇】${msg}`, 'gold');
    return { ok: true, title: '帝关古垒遗晶', message: msg, progress: next };
  }

  // Volume 4 Three Thousand Provinces & Xiangu Ruins
  if (VOLUME4_PROVINCE_CHAIN.includes(mapId) || VOLUME4_XIANGU_RUINS_CHAIN.includes(mapId)) {
    const pick = roll < 0.5 ? 'mat_xiangu_essence' : 'mat_void_star_sand';
    addItemToInventory(state, pick, 2);
    state.cultivationXp += 14000000;
    const itemName = getDisplayItem(state, pick)?.name ?? pick;
    const msg = `于三千道州仙古遗地采获【${itemName}】×2、修为 +1400万！（30分钟冷却）`;
    appendLog(state, 'loot', `【三千道州奇遇】${msg}`, 'jade');
    return { ok: true, title: '仙古道韵残晶', message: msg, progress: next };
  }

  // kunpeng_nest
  addItemToInventory(state, 'item_kunpeng_feather', 1);
  state.cultivationXp += 650000;
  state.copper += 60000;
  const msg = '在北海阴阳潮汐间拾获【鲲鹏残羽】×1、铜钱 +60,000、修为 +65万！（30分钟冷却）';
  appendLog(state, 'loot', `【鲲鹏巢探索】${msg}`, 'rare');
  return { ok: true, title: '阴阳潮汐残羽', message: msg, progress: next };
}

// =========================================================================
// Volume 2 Layer 5 Part 1: Kunpeng Agility & Evasion 5-Wave Tactical Trial
// =========================================================================

export function startKunpengAgilityTrial(state: GameState): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '鲲鹏身法试炼');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》Mod 扩展包。' };
  }
  const flags = new Set(state.lore?.plotFlags ?? []);
  if (!flags.has('flag_v2_core_qualified')) {
    return { ok: false, message: '需先完成第四层【鲲鹏巢核心区域】并赢得传承试炼资格。' };
  }
  const exp = ensureExplorationState(state);
  if (exp.completedNodes.includes('node_v2_kpt_trial_1_agility')) {
    return { ok: false, message: '第一关「身法试炼」已经通关！' };
  }

  const stats = computeDerivedStats(state);
  const agilityBonus = stats.activeStyleId === 'agility' ? 15 : 0;
  const startIntegrity = Math.min(
    120,
    100 + agilityBonus + Math.round((stats.dodgeRate - 0.1) * 40)
  );

  exp.kunpengAgilityTrial = {
    started: true,
    currentWave: 0,
    integrity: Math.max(85, startIntegrity),
    cleared: false,
    attempts: (exp.kunpengAgilityTrial?.attempts ?? 0) + 1,
    lastLog: '已踏上九万里身法道台！请审慎观察每重风浪前兆，择机闪避反掠。',
  };

  return {
    ok: true,
    message: `身法试炼开启（初始道台稳定度 ${exp.kunpengAgilityTrial.integrity}），准备迎接第 1/5 重风浪！`,
  };
}

export function submitKunpengAgilityWave(
  state: GameState,
  optionId: string
): { ok: boolean; cleared: boolean; failed: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '提交鲲鹏身法试炼波次');
  if (!writeGate.allowed) {
    return {
      ok: false,
      cleared: false,
      failed: false,
      message: writeGate.reason ?? '当前存档已进入全局只读状态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, cleared: false, failed: false, message: '请先启用 Mod 扩展包。' };
  }
  const exp = ensureExplorationState(state);
  if (!exp.kunpengAgilityTrial || !exp.kunpengAgilityTrial.started) {
    const startRes = startKunpengAgilityTrial(state);
    if (!startRes.ok) {
      return { ok: false, cleared: false, failed: false, message: startRes.message };
    }
  }

  const trial = exp.kunpengAgilityTrial!;
  if (trial.cleared) {
    return { ok: true, cleared: true, failed: false, message: '第一关「身法试炼」已经通关！' };
  }

  const wave = KUNPENG_AGILITY_TRIAL_WAVES[trial.currentWave];
  if (!wave) {
    return { ok: false, cleared: false, failed: false, message: '试炼波次异常，请重新开启。' };
  }
  const opt = wave.options.find((o) => o.id === optionId);
  if (!opt) {
    return { ok: false, cleared: false, failed: false, message: '无效的应对动作。' };
  }

  const stats = computeDerivedStats(state);
  // Dodge, moveSpeed & agility style soften non-optimal chip damage without letting brute force ignore mechanics
  const evasionMitigation = Math.min(
    0.45,
    stats.dodgeRate * 0.65 +
      Math.max(0, stats.moveSpeed - 100) * 0.004 +
      (stats.activeStyleId === 'agility' ? 0.14 : 0)
  );

  let dmg = 0;
  let note = '';
  if (opt.isOptimal) {
    dmg = 0;
    note = `【${wave.title}】身法妙至毫巅！你以「${opt.label}」零伤破阵！`;
  } else if (opt.isSafeFallback) {
    dmg = Math.max(8, Math.round(24 * (1 - evasionMitigation)));
    note = `【${wave.title}】你选择「${opt.label}」勉强稳住身形，道台稳定度 -${dmg}。`;
  } else {
    dmg = Math.max(32, Math.round(52 * (1 - evasionMitigation * 0.5)));
    note = `【${wave.title}】应对失策！「${opt.label}」遭风浪重创，道台稳定度 -${dmg}！`;
  }

  trial.integrity = Math.max(0, trial.integrity - dmg);
  trial.lastLog = note;

  if (trial.integrity <= 0) {
    trial.started = false;
    trial.currentWave = 0;
    const failMsg = `${note} 道台稳定度耗尽，已安全送回起点（可随时无损重试，建议切换身法流或佩戴高闪避/移速装备）。`;
    appendLog(state, 'quest', failMsg, 'cinnabar');
    return { ok: false, cleared: false, failed: true, message: failMsg };
  }

  // Advance wave
  if (trial.currentWave + 1 < KUNPENG_AGILITY_TRIAL_WAVES.length) {
    trial.currentWave += 1;
    return {
      ok: true,
      cleared: false,
      failed: false,
      message: `${note}（剩余稳定度 ${trial.integrity}，进入第 ${trial.currentWave + 1}/5 重）`,
    };
  }

  // Cleared all 5 waves!
  trial.cleared = true;
  trial.started = false;
  grantPlotFlag(state, 'flag_v2_trial1_agility_cleared');
  const node = EXPLORATION_NODE_MAP['node_v2_kpt_trial_1_agility'];
  if (node && !exp.completedNodes.includes(node.id)) {
    finalizeNodeCompletion(state, node);
  }
  const winMsg = `${note} 恭喜完美闯过五重风浪，正式通过第一关【身法试炼】！第二关「力量试炼」已开启！`;
  appendLog(state, 'realm', winMsg, 'gold');
  return { ok: true, cleared: true, failed: false, message: winMsg };
}
