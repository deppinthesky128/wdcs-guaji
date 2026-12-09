import { MAPS, MONSTERS } from '../data/maps';
import { CRAFTING_RECIPES, GATHERING_ACTIONS } from '../data/skills';
import { CombatStyleId, GameState } from '../types';
import { setActiveCombatStyle } from './combatBuildSystem';
import { autoEquipBestGear } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { calculateAndApplyOfflineProgress } from './offlineSystem';
import { auditMaterialSupplyChain } from './pityAndSupplySystem';
import { computeDerivedStats } from './statsSystem';

export type IdleSimDurationPreset =
  | '1h_online'
  | '4h_online'
  | '8h_offline'
  | '24h_offline'
  | 'multi_72h';

export type PlayerArchetypeId = 'A' | 'B' | 'C' | 'D' | 'E';

export interface PlayerArchetypeSpec {
  id: PlayerArchetypeId;
  name: string;
  description: string;
}

export const PLAYER_ARCHETYPES: Record<PlayerArchetypeId, PlayerArchetypeSpec> = {
  A: {
    id: 'A',
    name: '模型 A · 纯战斗挂机型',
    description: '长时间挂机刷怪获取修为、铜钱、装备与材料掉落，检验纯战斗路线是否存在卡关或背包爆仓。',
  },
  B: {
    id: 'B',
    name: '模型 B · 战斗+生活均衡型',
    description: '交替执行自动战斗、采集与工坊炼丹/锻造，检验资源循环、消耗与制作产出平衡。',
  },
  C: {
    id: 'C',
    name: '模型 C · 探索与剧情优先型',
    description: '侧重在线探索与解谜推进，离线仅做保底修炼/采集，检验离线绝不跳过探索与主线解谜。',
  },
  D: {
    id: 'D',
    name: '模型 D · 技能与熟练度成长型',
    description: '以生活技能专精、打坐与功法修炼为主，检验技能成长速度与跨阶材料供需健康度。',
  },
  E: {
    id: 'E',
    name: '模型 E · 多流派配装策略型',
    description: '动态切换五大战斗流派并执行流派一键配装与增益丹策略，检验流派收益差异与长线稳定性。',
  },
};

export const IDLE_DURATION_PRESETS: {
  id: IdleSimDurationPreset;
  label: string;
  totalSec: number;
  sessions: number[];
  isOffline: boolean;
}[] = [
  { id: '1h_online', label: '1 小时在线模拟', totalSec: 3600, sessions: [3600], isOffline: false },
  { id: '4h_online', label: '4 小时在线模拟', totalSec: 14400, sessions: [7200, 7200], isOffline: false },
  { id: '8h_offline', label: '8 小时离线结算', totalSec: 28800, sessions: [28800], isOffline: true },
  { id: '24h_offline', label: '24 小时离线结算', totalSec: 86400, sessions: [86400], isOffline: true },
  { id: 'multi_72h', label: '多日跨周期（72 小时 / 3×24h）', totalSec: 259200, sessions: [86400, 86400, 86400], isOffline: true },
];

export interface IdleSimulationReport {
  durationPreset: IdleSimDurationPreset;
  durationLabel: string;
  totalSimulatedSec: number;
  archetype: PlayerArchetypeId;
  archetypeName: string;
  killsGained: number;
  copperStart: number;
  copperEnd: number;
  copperGained: number;
  copperInflationRatio: number;
  cultivationStart: number;
  cultivationEnd: number;
  cultivationGained: number;
  levelStart: number;
  levelEnd: number;
  skillLevelsGained: number;
  combatPowerStart: number;
  combatPowerEnd: number;
  bagSlotsStart: number;
  bagSlotsEnd: number;
  itemsDroppedCount: number;
  retreatedCount: number;
  numericHealthy: boolean;
  offlineSkippedExploration: boolean;
  unreachableMaterialCount: number;
  canAdvanceMainline: boolean;
  warnings: string[];
  summaryNote: string;
}

function createSeededRng(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function pickSafeCombatTarget(state: GameState): { mapId: string; monsterId: string } | null {
  const modOn = isModEnabled(state, 'perfect_zhetian');
  const stats = computeDerivedStats(state);
  const candidates = Object.values(MONSTERS).filter((m) => {
    if (m.modId && !modOn) return false;
    if (!state.unlockedMaps.includes(m.mapId)) return false;
    if (m.tier === 'treasure') return false;
    return true;
  });
  if (candidates.length === 0) return null;
  // Choose strongest monster the player can safely farm (power <= 0.72 * playerCombatPower)
  const scored = candidates
    .map((m) => ({
      m,
      estPower: m.atk * 4.2 + m.def * 3.1 + m.hp * 0.16,
    }))
    .sort((a, b) => b.estPower - a.estPower);
  const safe = scored.find((x) => x.estPower <= stats.combatPower * 0.78) ?? scored[scored.length - 1];
  return { mapId: safe.m.mapId, monsterId: safe.m.id };
}

function pickSafeGatheringAction(state: GameState): { actionId: string; skillId: GameState['activity'] extends never ? never : any } | null {
  const modOn = isModEnabled(state, 'perfect_zhetian');
  const unlocked = GATHERING_ACTIONS.filter((a) => {
    if (a.modId && !modOn) return false;
    if (a.reqMapId && !state.unlockedMaps.includes(a.reqMapId)) return false;
    return (state.skills[a.skillId]?.level ?? 1) >= a.reqLevel;
  });
  if (unlocked.length === 0) return null;
  const best = unlocked[unlocked.length - 1];
  return { actionId: best.id, skillId: best.skillId };
}

function pickSafeCraftingRecipe(state: GameState): { recipeId: string; skillId: any } | null {
  const modOn = isModEnabled(state, 'perfect_zhetian');
  const valid = CRAFTING_RECIPES.filter((r) => {
    if (r.modId && !modOn) return false;
    if ((state.skills[r.skillId]?.level ?? 1) < r.reqLevel) return false;
    return r.ingredients.every((ing) => {
      const owned = state.inventory
        .filter((it) => it.itemId === ing.itemId)
        .reduce((s, it) => s + it.quantity, 0);
      return owned >= ing.count;
    });
  });
  if (valid.length === 0) return null;
  return { recipeId: valid[0].id, skillId: valid[0].skillId };
}

function getTotalSkillLevels(state: GameState): number {
  return Object.values(state.skills).reduce((sum, s) => sum + (s?.level ?? 1), 0);
}

/**
 * Runs a non-destructive long-term online/offline idle simulation on a deep clone of `baseState`.
 * Never mutates the live player save.
 */
export function runLongTermIdleSimulation(
  baseState: GameState,
  durationPreset: IdleSimDurationPreset,
  archetype: PlayerArchetypeId
): IdleSimulationReport {
  const preset =
    IDLE_DURATION_PRESETS.find((p) => p.id === durationPreset) ?? IDLE_DURATION_PRESETS[2];
  const archSpec = PLAYER_ARCHETYPES[archetype];
  const sim: GameState = structuredClone(baseState);
  const rng = createSeededRng(10007 + archetype.charCodeAt(0) * 97 + preset.totalSec);

  const startStats = computeDerivedStats(sim);
  sim.currentHp = startStats.maxHp;
  sim.currentQi = startStats.maxQi;
  const copperStart = sim.copper;
  const cultivationStart = sim.cultivationXp;
  const levelStart = sim.level;
  const skillStart = getTotalSkillLevels(sim);
  const bagSlotsStart = sim.inventory.length;
  const completedNodesBefore = [...(sim.exploration?.completedNodes ?? [])];
  const solvedPuzzlesBefore = Object.values(sim.exploration?.puzzles ?? {}).filter((p) => p.solved).length;

  let killsGained = 0;
  let itemsDroppedCount = 0;
  let retreatedCount = 0;
  let simNow = Number.isFinite(sim.lastSavedAt) && sim.lastSavedAt > 0 ? sim.lastSavedAt : 1_700_000_000_000;

  const stylesCycle: CombatStyleId[] = ['sword', 'blade', 'body', 'agility', 'five_elements'];

  preset.sessions.forEach((sessionSec, sessionIdx) => {
    const nextSimNow = (sec: number) => {
      simNow += Math.max(1000, Math.round(sec * 1000));
      return simNow;
    };
    if (archetype === 'A') {
      const target = pickSafeCombatTarget(sim);
      if (target) {
        sim.currentMapId = target.mapId;
        sim.activity = {
          type: 'combat',
          mapId: target.mapId,
          monsterId: target.monsterId,
          targetTier: MONSTERS[target.monsterId]?.tier ?? 'normal',
          autoContinue: true,
        };
      }
      const rep = calculateAndApplyOfflineProgress(sim, sessionSec, { now: nextSimNow(sessionSec), rng });
      if (rep) {
        killsGained += rep.kills;
        itemsDroppedCount += rep.itemsGained.reduce((s, i) => s + i.count, 0);
        if (rep.retreatedSafely) retreatedCount += 1;
      }
      autoEquipBestGear(sim);
    } else if (archetype === 'B') {
      // Split session: 45% combat, 35% gathering, 20% crafting
      const target = pickSafeCombatTarget(sim);
      if (target) {
        sim.currentMapId = target.mapId;
        sim.activity = {
          type: 'combat',
          mapId: target.mapId,
          monsterId: target.monsterId,
          targetTier: MONSTERS[target.monsterId]?.tier ?? 'normal',
          autoContinue: true,
        };
        const d1 = Math.floor(sessionSec * 0.45);
        const r1 = calculateAndApplyOfflineProgress(sim, d1, { now: nextSimNow(d1), rng });
        if (r1) {
          killsGained += r1.kills;
          itemsDroppedCount += r1.itemsGained.reduce((s, i) => s + i.count, 0);
          if (r1.retreatedSafely) retreatedCount += 1;
        }
      }
      const gAct = pickSafeGatheringAction(sim);
      if (gAct) {
        sim.activity = {
          type: 'gathering',
          actionId: gAct.actionId,
          skillId: gAct.skillId,
          progressSec: 0,
        };
        const d2 = Math.floor(sessionSec * 0.35);
        const r2 = calculateAndApplyOfflineProgress(sim, d2, { now: nextSimNow(d2), rng });
        if (r2) itemsDroppedCount += r2.itemsGained.reduce((s, i) => s + i.count, 0);
      }
      const cRec = pickSafeCraftingRecipe(sim);
      const d3 = Math.floor(sessionSec * 0.2);
      if (cRec) {
        sim.activity = {
          type: 'crafting',
          recipeId: cRec.recipeId,
          skillId: cRec.skillId,
          progressSec: 0,
        };
        const r3 = calculateAndApplyOfflineProgress(sim, d3, { now: nextSimNow(d3), rng });
        if (r3) itemsDroppedCount += r3.itemsGained.reduce((s, i) => s + i.count, 0);
      } else {
        sim.activity = { type: 'cultivating', mode: sim.stage === 'immortal' ? 'spiritAbsorption' : 'mortalMeditation' };
        calculateAndApplyOfflineProgress(sim, d3, { now: nextSimNow(d3), rng });
      }
      autoEquipBestGear(sim);
    } else if (archetype === 'C') {
      // Exploration-focused player: offline only cultivates or gathers, verifying exploration is NEVER auto-skipped
      sim.activity = {
        type: 'cultivating',
        mode: sim.stage === 'immortal' ? 'spiritAbsorption' : 'mortalMeditation',
      };
      const rep = calculateAndApplyOfflineProgress(sim, sessionSec, { now: nextSimNow(sessionSec), rng });
      if (rep) {
        itemsDroppedCount += rep.itemsGained.reduce((s, i) => s + i.count, 0);
      }
    } else if (archetype === 'D') {
      // Skill mastery focused: 60% gathering + 40% cultivating
      const gAct = pickSafeGatheringAction(sim);
      if (gAct) {
        sim.activity = {
          type: 'gathering',
          actionId: gAct.actionId,
          skillId: gAct.skillId,
          progressSec: 0,
        };
        const d1 = Math.floor(sessionSec * 0.6);
        const r1 = calculateAndApplyOfflineProgress(sim, d1, { now: nextSimNow(d1), rng });
        if (r1) itemsDroppedCount += r1.itemsGained.reduce((s, i) => s + i.count, 0);
      }
      sim.activity = {
        type: 'cultivating',
        mode: sim.stage === 'immortal' ? 'spiritAbsorption' : 'mortalMeditation',
      };
      const d2 = Math.floor(sessionSec * 0.4);
      calculateAndApplyOfflineProgress(sim, d2, { now: nextSimNow(d2), rng });
    } else {
      // Archetype E: Multi-style build rotation + style-weighted auto-equip + combat
      const styleId = stylesCycle[sessionIdx % stylesCycle.length];
      setActiveCombatStyle(sim, styleId);
      autoEquipBestGear(sim, styleId);
      const target = pickSafeCombatTarget(sim);
      if (target) {
        sim.currentMapId = target.mapId;
        sim.activity = {
          type: 'combat',
          mapId: target.mapId,
          monsterId: target.monsterId,
          targetTier: MONSTERS[target.monsterId]?.tier ?? 'normal',
          autoContinue: true,
        };
      }
      const rep = calculateAndApplyOfflineProgress(sim, sessionSec, { now: nextSimNow(sessionSec), rng });
      if (rep) {
        killsGained += rep.kills;
        itemsDroppedCount += rep.itemsGained.reduce((s, i) => s + i.count, 0);
        if (rep.retreatedSafely) retreatedCount += 1;
      }
    }
  });

  const endStats = computeDerivedStats(sim);
  const copperGained = Math.max(0, sim.copper - copperStart);
  const cultivationGained = Math.max(0, sim.cultivationXp - cultivationStart);
  const copperInflationRatio = Number(
    (sim.copper / Math.max(1000, copperStart)).toFixed(2)
  );
  const skillLevelsGained = Math.max(0, getTotalSkillLevels(sim) - skillStart);

  const numericHealthy =
    Number.isFinite(sim.copper) &&
    Number.isFinite(sim.cultivationXp) &&
    Number.isFinite(endStats.combatPower) &&
    Number.isFinite(endStats.maxHp) &&
    sim.copper >= 0 &&
    sim.cultivationXp >= 0;

  // Verify offline settlement NEVER auto-completed any new non-timer exploration node or puzzle
  const completedNodesAfter = sim.exploration?.completedNodes ?? [];
  const solvedPuzzlesAfter = Object.values(sim.exploration?.puzzles ?? {}).filter((p) => p.solved).length;
  const activeTimersBefore = new Set(Object.keys(baseState.exploration?.activeTimers ?? {}));
  const newlyCompletedNonTimer = completedNodesAfter.filter(
    (id) => !completedNodesBefore.includes(id) && !activeTimersBefore.has(id)
  );
  const offlineSkippedExploration =
    newlyCompletedNonTimer.length > 0 || solvedPuzzlesAfter > solvedPuzzlesBefore;

  const supplyAudit = auditMaterialSupplyChain(sim);
  const unreachableMaterialCount = supplyAudit.filter(
    (e) => e.status === 'unreachable_error'
  ).length;

  const warnings: string[] = [];
  if (!numericHealthy) warnings.push('检测到数值溢出或 NaN 异常');
  if (offlineSkippedExploration) warnings.push('离线结算意外跳过了探索节点或谜题！');
  if (unreachableMaterialCount > 0) warnings.push(`存在 ${unreachableMaterialCount} 项无来源材料`);
  if (sim.inventory.length > 180) warnings.push(`行囊物品格子数偏多（${sim.inventory.length}格），建议开启一键出售/分解`);
  if (retreatedCount > 0) warnings.push(`模拟中触发了 ${retreatedCount} 次安全撤退（说明目标怪物强度高于当前战力）`);

  const canAdvanceMainline =
    numericHealthy && !offlineSkippedExploration && unreachableMaterialCount === 0;

  const summaryNote =
    warnings.length === 0
      ? `${archSpec.name}在${preset.label}下运行健康：数值无溢出、探索边界完整保留、材料链路通畅。`
      : `${archSpec.name}发现 ${warnings.length} 条需关注提示：${warnings[0]}`;

  return {
    durationPreset,
    durationLabel: preset.label,
    totalSimulatedSec: preset.totalSec,
    archetype,
    archetypeName: archSpec.name,
    killsGained,
    copperStart,
    copperEnd: sim.copper,
    copperGained,
    copperInflationRatio,
    cultivationStart,
    cultivationEnd: sim.cultivationXp,
    cultivationGained,
    levelStart,
    levelEnd: sim.level,
    skillLevelsGained,
    combatPowerStart: startStats.combatPower,
    combatPowerEnd: endStats.combatPower,
    bagSlotsStart,
    bagSlotsEnd: sim.inventory.length,
    itemsDroppedCount,
    retreatedCount,
    numericHealthy,
    offlineSkippedExploration,
    unreachableMaterialCount,
    canAdvanceMainline,
    warnings,
    summaryNote,
  };
}

export function runAllArchetypeSimulations(
  baseState: GameState,
  durationPreset: IdleSimDurationPreset
): IdleSimulationReport[] {
  const archetypes: PlayerArchetypeId[] = ['A', 'B', 'C', 'D', 'E'];
  return archetypes.map((arch) => runLongTermIdleSimulation(baseState, durationPreset, arch));
}

export function getMapNameSafe(mapId: string): string {
  return MAPS[mapId]?.name ?? mapId;
}
