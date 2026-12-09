import { ITEMS } from '../data/items';
import { DARK_EROSION_RESEARCH_STAGES, SEA_ROUTE_NODES } from '../data/seaOfRealmsSystemsData';
import {
  DarkErosionTier,
  DarkPurifyMethod,
  GameState,
  SeaOfRealmsState,
  SeaRouteRuntimeEntry,
} from '../types';
import { stopActivityIfLeavingCombatMap } from './combatSystem';
import { getItemCount, removeItemFromInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { appendLog, syncQuestProgress } from './questSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

// =========================================================================
// 1. Sea of Realms State Lifecycle & Seal Invariants (Mod Bucket Schema v7)
// =========================================================================

function buildInitialRoutes(): Record<string, SeaRouteRuntimeEntry> {
  const routes: Record<string, SeaRouteRuntimeEntry> = {};
  for (const node of SEA_ROUTE_NODES) {
    routes[node.id] = {
      status: node.id === 'route_v9_harbor' ? 'stabilized' : node.defaultHighRisk ? 'unknown' : 'unknown',
      discoveredAt: null,
      exploredCount: 0,
      anchorStabilized: node.id === 'route_v9_harbor',
    };
  }
  return routes;
}

export function createInitialSeaOfRealmsState(): SeaOfRealmsState {
  return {
    enteredAt: null,
    currentChapter: 1,
    completedChapters: [],
    currentRouteNodeId: 'route_v9_harbor',
    voyageMarks: 0,
    boat: {
      crafted: false,
      isEquipmentSlotItem: false,
      level: 0,
      stability: 0,
      maxStability: 0,
      spatialAdapt: 0,
      darkWard: 0,
      storageCap: 0,
      arrayInscriptionLevel: 0,
      voyageRange: 1,
      recordedCoords: ['COORD-V9-00-PREP'],
    },
    routes: buildInitialRoutes(),
    triggeredEventIds: [],
    fragmentState: {
      timeLoopEra: 'ancient',
      timeLoopVisitedEras: [],
      floatingAnchorsCalibrated: 0,
      witheredLawStyleAdapted: null,
      myriadGardenPhase: 'sprout',
      myriadGardenHarvestedPhases: [],
      mirrorRealmFlipped: false,
      mirrorClueFound: false,
      mirrorSealOpened: false,
      oblivionEchoesSurveyed: 0,
      completedFragments: [],
    },
    repairedPalaces: [],
    darkErosion: 0,
    maxErosionExperienced: 0,
    darkResearchStage: 0,
    totalSafeRetreats: 0,
    damOverlookSurveyed: false,
    damStormTelemetryStage: 0,
    damFarSideCoordsFound: false,
    // Hard seal invariants for Volume 9
    damFarSideSealed: true,
    ultimateAncientLandSealed: true,
    aboveHeavensSealed: true,
    corpseEmperorIdentityLocked: true,
    observedBoundaries: [],
    archiveStages: {},
    clearedTrials: {},
    purchasedShopCounts: {},
    voyageLogs: [],
  };
}

export function cloneSeaOfRealmsState(src?: SeaOfRealmsState): SeaOfRealmsState {
  const base = createInitialSeaOfRealmsState();
  if (!src) return base;
  const mergedRoutes: Record<string, SeaRouteRuntimeEntry> = { ...base.routes };
  if (src.routes) {
    for (const [k, v] of Object.entries(src.routes)) {
      if (mergedRoutes[k]) {
        mergedRoutes[k] = { ...mergedRoutes[k], ...v };
      }
    }
  }
  const merged: SeaOfRealmsState = JSON.parse(
    JSON.stringify({
      ...base,
      ...src,
      boat: {
        ...base.boat,
        ...(src.boat ?? {}),
        isEquipmentSlotItem: false,
        recordedCoords: Array.isArray(src.boat?.recordedCoords)
          ? src.boat.recordedCoords
          : base.boat.recordedCoords,
      },
      routes: mergedRoutes,
      completedChapters: Array.isArray(src.completedChapters) ? src.completedChapters : [],
      triggeredEventIds: Array.isArray(src.triggeredEventIds) ? src.triggeredEventIds : [],
      fragmentState: {
        ...base.fragmentState,
        ...(src.fragmentState ?? {}),
        timeLoopVisitedEras: Array.isArray(src.fragmentState?.timeLoopVisitedEras)
          ? src.fragmentState.timeLoopVisitedEras
          : [],
        myriadGardenHarvestedPhases: Array.isArray(src.fragmentState?.myriadGardenHarvestedPhases)
          ? src.fragmentState.myriadGardenHarvestedPhases
          : [],
        completedFragments: Array.isArray(src.fragmentState?.completedFragments)
          ? src.fragmentState.completedFragments
          : [],
      },
      repairedPalaces: Array.isArray(src.repairedPalaces) ? src.repairedPalaces : [],
      observedBoundaries: Array.isArray(src.observedBoundaries) ? src.observedBoundaries : [],
      archiveStages: src.archiveStages ?? {},
      clearedTrials: src.clearedTrials ?? {},
      purchasedShopCounts: src.purchasedShopCounts ?? {},
      voyageLogs: Array.isArray(src.voyageLogs) ? src.voyageLogs : [],
      // Hard seal invariants enforced on every load/clone
      damFarSideSealed: true,
      ultimateAncientLandSealed: true,
      aboveHeavensSealed: true,
      corpseEmperorIdentityLocked: true,
    })
  );
  return merged;
}

export function ensureSeaOfRealmsState(state: GameState): SeaOfRealmsState {
  if (!state.seaOfRealms) {
    state.seaOfRealms = createInitialSeaOfRealmsState();
  }
  state.seaOfRealms.boat.isEquipmentSlotItem = false;
  state.seaOfRealms.damFarSideSealed = true;
  state.seaOfRealms.ultimateAncientLandSealed = true;
  state.seaOfRealms.aboveHeavensSealed = true;
  state.seaOfRealms.corpseEmperorIdentityLocked = true;
  return state.seaOfRealms;
}

export function appendSeaVoyageLog(
  sea: SeaOfRealmsState,
  tag: 'voyage' | 'fragment' | 'palace' | 'erosion' | 'dam',
  text: string,
  now = Date.now()
): void {
  sea.voyageLogs.unshift({
    id: `v9log_${now}_${Math.random().toString(36).slice(2, 6)}`,
    tag,
    text,
    timestamp: now,
  });
  if (sea.voyageLogs.length > 60) {
    sea.voyageLogs = sea.voyageLogs.slice(0, 60);
  }
}

// =========================================================================
// 2. Five-Tier Dark Erosion Classification & Multi-Source Resistance
// =========================================================================

export interface DarkErosionTierInfo {
  tier: DarkErosionTier;
  label: string;
  rangeLabel: string;
  combatPenaltyPct: number;
  cultivationPenaltyPct: number;
  clueSensitivityBonus: boolean;
  summary: string;
}

export const DARK_EROSION_TIERS: Record<DarkErosionTier, DarkErosionTierInfo> = {
  stable: {
    tier: 'stable',
    label: '清明稳定',
    rangeLabel: '0–19',
    combatPenaltyPct: 0,
    cultivationPenaltyPct: 0,
    clueSensitivityBonus: false,
    summary: '元神清明，不受黑暗气息干扰，航渡与战力完全稳定。',
  },
  mild: {
    tier: 'mild',
    label: '轻度侵蚀',
    rangeLabel: '20–39',
    combatPenaltyPct: 0,
    cultivationPenaltyPct: 0.02,
    clueSensitivityBonus: true,
    summary: '略感寒意侵袭，但反而更容易察觉黑暗潮汐与寂灭战场中的隐秘线索。',
  },
  moderate: {
    tier: 'moderate',
    label: '中度侵蚀',
    rangeLabel: '40–59',
    combatPenaltyPct: 0.05,
    cultivationPenaltyPct: 0.06,
    clueSensitivityBonus: true,
    summary: '黑暗法则开始扰动气海与护舟阵纹，建议择机服用净心丹或借古殿锚点净化。',
  },
  severe: {
    tier: 'severe',
    label: '重度侵蚀',
    rangeLabel: '60–79',
    combatPenaltyPct: 0.1,
    cultivationPenaltyPct: 0.12,
    clueSensitivityBonus: true,
    summary: '神识已逼近警戒阈值！继续深入极易触发自动安全撤离机制。',
  },
  critical: {
    tier: 'critical',
    label: '临界险境（自动撤离）',
    rangeLabel: '80–100',
    combatPenaltyPct: 0.15,
    cultivationPenaltyPct: 0.18,
    clueSensitivityBonus: false,
    summary: '侵蚀突破 80 临界线！渡舟与归航灯塔将自动安全撤回筹备港，绝不永久损坏角色。',
  },
};

export function getDarkErosionTier(value: number): DarkErosionTier {
  if (value >= 80) return 'critical';
  if (value >= 60) return 'severe';
  if (value >= 40) return 'moderate';
  if (value >= 20) return 'mild';
  return 'stable';
}

export function getDarkErosionTierInfo(value: number): DarkErosionTierInfo {
  return DARK_EROSION_TIERS[getDarkErosionTier(value)];
}

export interface DarkErosionResistanceBreakdown {
  totalResistPct: number;
  realmBonus: number;
  boatWardBonus: number;
  researchBonus: number;
  immortalLawBonus: number;
  burialImprintBonus: number;
  alchemySkillBonus: number;
}

export function getDarkErosionResistance(state: GameState): DarkErosionResistanceBreakdown {
  const sea = ensureSeaOfRealmsState(state);
  const realmBonus =
    state.realmIndex >= 27
      ? 0.2
      : state.realmIndex >= 26
        ? 0.16
        : state.realmIndex >= 25
          ? 0.12
          : state.realmIndex >= 24
            ? 0.08
            : state.realmIndex >= 23
              ? 0.05
              : 0.02;

  const boatWardBonus = Math.min(0.22, (sea.boat.darkWard / 100) * 0.22);
  const researchDef = DARK_EROSION_RESEARCH_STAGES.find((s) => s.stage === sea.darkResearchStage);
  const researchBonus = researchDef ? researchDef.darkResistBonusPct * 0.65 : 0; // up to 0.26
  const lifeDeathLawLv = state.immortalDomain?.lawLevels?.life_death ?? 0;
  const immortalLawBonus = Math.min(0.08, lifeDeathLawLv * 0.016);
  const activeBurialCount = state.immortalDomain?.activeBurialImprints?.length ?? 0;
  const burialImprintBonus = Math.min(0.08, activeBurialCount * 0.04);
  const alchemyLv = Math.max(state.skills?.alchemy?.level ?? 1, state.skills?.pillRefining?.level ?? 1);
  const alchemySkillBonus = Math.min(0.06, Math.floor(alchemyLv / 20) * 0.012);
  const vol10DarkOriginTotal = Object.values(state.ultimateAncientLand?.darkOriginBranches ?? {}).reduce(
    (s, lv) => s + lv,
    0
  );
  const vol10DarkOriginBonus = Math.min(0.08, vol10DarkOriginTotal * 0.006);

  const totalResistPct = Math.min(
    0.78,
    realmBonus +
      boatWardBonus +
      researchBonus +
      immortalLawBonus +
      burialImprintBonus +
      alchemySkillBonus +
      vol10DarkOriginBonus
  );

  return {
    totalResistPct,
    realmBonus,
    boatWardBonus,
    researchBonus,
    immortalLawBonus,
    burialImprintBonus,
    alchemySkillBonus,
  };
}

// =========================================================================
// 3. Apply Dark Erosion & Critical Automatic Safe Retreat (Zero Permanent Damage!)
// =========================================================================

export interface DarkErosionApplyResult {
  appliedGain: number;
  newErosion: number;
  tier: DarkErosionTier;
  safeRetreatTriggered: boolean;
  retreatMessage?: string;
  message: string;
}

export function applyDarkErosion(
  state: GameState,
  rawGain: number,
  sourceLabel: string,
  now = Date.now(),
  safeMaxHp?: number
): DarkErosionApplyResult {
  const sea = ensureSeaOfRealmsState(state);
  const writeGate = checkGlobalStateMutationAllowed(state, '累计黑暗侵蚀', now);
  if (!writeGate.allowed) {
    return {
      appliedGain: 0,
      newErosion: sea.darkErosion,
      tier: getDarkErosionTier(sea.darkErosion),
      safeRetreatTriggered: false,
      message: writeGate.reason ?? '当前存档已进入全局只读状态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian') || rawGain <= 0) {
    return {
      appliedGain: 0,
      newErosion: sea.darkErosion,
      tier: getDarkErosionTier(sea.darkErosion),
      safeRetreatTriggered: false,
      message: '未产生黑暗侵蚀变化。',
    };
  }

  const resist = getDarkErosionResistance(state);
  const appliedGain = Math.max(1, Math.round(rawGain * (1 - resist.totalResistPct)));
  const rawAfter = Math.min(100, sea.darkErosion + appliedGain);
  sea.darkErosion = rawAfter;
  sea.maxErosionExperienced = Math.max(sea.maxErosionExperienced, rawAfter);

  if (sea.darkErosion >= 80) {
    // Critical threshold -> Automatic Safe Retreat to Harbor!
    // ZERO permanent stat loss, ZERO unique item loss, preserves all exploration progress!
    sea.currentRouteNodeId = 'route_v9_harbor';
    stopActivityIfLeavingCombatMap(state, 'v9_sea_harbor_prep');
    state.currentMapId = 'v9_sea_harbor_prep';
    sea.darkErosion = 35; // Stabilized after emergency harbor triage
    sea.totalSafeRetreats += 1;
    const minSafeHp = Math.max(1, Math.floor((safeMaxHp ?? Math.max(state.currentHp, 1000)) * 0.65));
    if (state.currentHp < minSafeHp) {
      state.currentHp = minSafeHp;
    }
    const retreatMessage =
      `【黑暗侵蚀临界 · 自动安全撤离】在「${sourceLabel}」侵蚀达到 ${rawAfter}/100！` +
      `归航灯塔与渡舟护阵自动将你护送回【远航渡口筹备港】，经紧急稳神后侵蚀降至 35/100（零永久属性损毁、零唯一物品丢失、全部探索进度完整保留）。`;
    sea.lastActionNote = retreatMessage;
    appendSeaVoyageLog(sea, 'erosion', retreatMessage, now);
    appendLog(state, 'system', retreatMessage, 'cinnabar');
    return {
      appliedGain,
      newErosion: sea.darkErosion,
      tier: getDarkErosionTier(sea.darkErosion),
      safeRetreatTriggered: true,
      retreatMessage,
      message: retreatMessage,
    };
  }

  const tier = getDarkErosionTier(sea.darkErosion);
  const tierInfo = DARK_EROSION_TIERS[tier];
  const msg = `【黑暗侵蚀 +${appliedGain}】来自「${sourceLabel}」（抗性减免 ${Math.round(resist.totalResistPct * 100)}%），当前侵蚀 ${sea.darkErosion}/100（${tierInfo.label}）。`;
  appendSeaVoyageLog(sea, 'erosion', msg, now);
  return {
    appliedGain,
    newErosion: sea.darkErosion,
    tier,
    safeRetreatTriggered: false,
    message: msg,
  };
}

// =========================================================================
// 4. Seven Reliable Dark Erosion Purification Channels (Never Single-Rare-Item Locked!)
// =========================================================================

export interface DarkPurifyMethodMeta {
  id: DarkPurifyMethod;
  name: string;
  reduceAmount: number;
  costSummary: string;
  description: string;
}

export const DARK_PURIFY_METHODS: DarkPurifyMethodMeta[] = [
  {
    id: 'purify_pill',
    name: '丹药净化（清明祛暗净心丹）',
    reduceAmount: 45,
    costSummary: '消耗 清明祛暗净心丹 ×1',
    description: '炼丹/仙丹炼制核心产出，一键大幅涤净黑暗侵蚀。',
  },
  {
    id: 'array_formation',
    name: '渡舟护阵净化',
    reduceAmount: 25,
    costSummary: '渡舟已建成（消耗 1,500 灵钱维持阵石）',
    description: '运转渡舟玄铁青金护阵，驱散周身黑暗雾霭。',
  },
  {
    id: 'immortal_law',
    name: '仙道法则涤荡',
    reduceAmount: 22,
    costSummary: '参悟任意仙道法则 ≥ 2 级（或境界 ≥ 太乙金仙）',
    description: '以第八卷仙道法则（尤其生死/生命法则）镇压暗潮。',
  },
  {
    id: 'life_resource',
    name: '生活灵膳/灵药调理',
    reduceAmount: 30,
    costSummary: '消耗 法则宝膳 / 定心灵鱼羹 / 不死药碎叶 ×1 或 人参 ×2',
    description: '旧系统烹饪、钓鱼与采药成果直接用于界海净化。',
  },
  {
    id: 'burial_imprint',
    name: '葬土生死印记平衡',
    reduceAmount: 24,
    costSummary: '已铭刻任意葬土生死印记',
    description: '借葬土以死养生的独特法理中和界海黑暗气息。',
  },
  {
    id: 'safe_anchor',
    name: '接引古殿/稳定锚点调息',
    reduceAmount: 28,
    costSummary: '存在任意已稳定航路锚点（筹备港始终可用）',
    description: '依托已修复的古殿锚点或稳定星标缓缓清除侵蚀。',
  },
  {
    id: 'harbor_npc',
    name: '筹备港祛暗药师·清灵净化',
    reduceAmount: 50,
    costSummary: '位于筹备港或返回渡口调息（消耗 2,000 灵钱）',
    description: '由远航渡口筹备港祛暗药师亲自施针清灵，兜底无忧。',
  },
];

export function purifyDarkErosion(
  state: GameState,
  method: DarkPurifyMethod,
  now = Date.now()
): {
  ok: boolean;
  method: DarkPurifyMethod;
  reducedBy: number;
  remainingErosion: number;
  tier: DarkErosionTier;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '净化黑暗侵蚀', now);
  if (!writeGate.allowed) {
    const sea = ensureSeaOfRealmsState(state);
    return {
      ok: false,
      method,
      reducedBy: 0,
      remainingErosion: sea.darkErosion,
      tier: getDarkErosionTier(sea.darkErosion),
      message: writeGate.reason ?? '当前存档已进入全局只读状态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      method,
      reducedBy: 0,
      remainingErosion: 0,
      tier: 'stable',
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
    };
  }
  const sea = ensureSeaOfRealmsState(state);
  const meta = DARK_PURIFY_METHODS.find((m) => m.id === method);
  if (!meta) {
    return {
      ok: false,
      method,
      reducedBy: 0,
      remainingErosion: sea.darkErosion,
      tier: getDarkErosionTier(sea.darkErosion),
      message: '未知净化途径。',
    };
  }
  if (sea.darkErosion <= 0) {
    return {
      ok: false,
      method,
      reducedBy: 0,
      remainingErosion: 0,
      tier: 'stable',
      message: '当前元神清明（黑暗侵蚀 0/100），无需净化。',
    };
  }

  let costDesc = '';
  if (method === 'purify_pill') {
    if (getItemCount(state, 'pill_v9_dark_purify_pill') >= 1) {
      removeItemFromInventory(state, 'pill_v9_dark_purify_pill', 1);
      costDesc = '消耗 清明祛暗净心丹 ×1';
    } else if (getItemCount(state, 'pill_v10_soul_ward_elixir') >= 1) {
      removeItemFromInventory(state, 'pill_v10_soul_ward_elixir', 1);
      costDesc = '消耗 彼岸镇魂护神丹 ×1';
    } else if (getItemCount(state, 'pill_v10_law_calm_pill') >= 1) {
      removeItemFromInventory(state, 'pill_v10_law_calm_pill', 1);
      costDesc = '消耗 古地平法清灵丹 ×1';
    } else {
      return {
        ok: false,
        method,
        reducedBy: 0,
        remainingErosion: sea.darkErosion,
        tier: getDarkErosionTier(sea.darkErosion),
        message: '背包中缺少【清明祛暗净心丹 / 彼岸镇魂护神丹 / 古地平法清灵丹 ×1】，可改用其他 6 种净化渠道或在工坊炼制。',
      };
    }
  } else if (method === 'array_formation') {
    if (!sea.boat.crafted) {
      return {
        ok: false,
        method,
        reducedBy: 0,
        remainingErosion: sea.darkErosion,
        tier: getDarkErosionTier(sea.darkErosion),
        message: '需先建成【界海渡舟】方可启动护阵净化。',
      };
    }
    const fee = Math.min(state.copper, 1500);
    state.copper -= fee;
    costDesc = fee > 0 ? `耗费 ${fee} 灵钱催动护舟阵纹` : '催动护舟阵纹';
  } else if (method === 'immortal_law') {
    const totalLawLevels = Object.values(state.immortalDomain?.lawLevels ?? {}).reduce((a, b) => a + b, 0);
    if (totalLawLevels < 2 && state.realmIndex < 24) {
      return {
        ok: false,
        method,
        reducedBy: 0,
        remainingErosion: sea.darkErosion,
        tier: getDarkErosionTier(sea.darkErosion),
        message: '需参悟仙道法则总级数 ≥ 2 级（或境界达到太乙金仙）方能以法则涤暗。',
      };
    }
    costDesc = '运转仙道法则清辉';
  } else if (method === 'life_resource') {
    if (getItemCount(state, 'food_v10_dark_resist_feast') >= 1) {
      removeItemFromInventory(state, 'food_v10_dark_resist_feast', 1);
      costDesc = '食用 黑暗之地镇魄仙宴 ×1';
    } else if (getItemCount(state, 'food_v10_dam_soul_broth') >= 1) {
      removeItemFromInventory(state, 'food_v10_dam_soul_broth', 1);
      costDesc = '食用 堤坝镇魂灵鱼汤 ×1';
    } else if (getItemCount(state, 'food_v9_law_adapt_feast') >= 1) {
      removeItemFromInventory(state, 'food_v9_law_adapt_feast', 1);
      costDesc = '食用 法则适应宝膳 ×1';
    } else if (getItemCount(state, 'food_v9_voyage_ration') >= 1) {
      removeItemFromInventory(state, 'food_v9_voyage_ration', 1);
      costDesc = '食用 界海定心灵鱼羹 ×1';
    } else if (getItemCount(state, 'herb_immortal_medicine') >= 1) {
      removeItemFromInventory(state, 'herb_immortal_medicine', 1);
      costDesc = '服用 不死药碎叶 ×1';
    } else if (getItemCount(state, 'herb_ginseng') >= 2) {
      removeItemFromInventory(state, 'herb_ginseng', 2);
      costDesc = '服用 千年人参 ×2';
    } else {
      return {
        ok: false,
        method,
        reducedBy: 0,
        remainingErosion: sea.darkErosion,
        tier: getDarkErosionTier(sea.darkErosion),
        message: '需持有 彼岸/界海灵膳 / 不死药碎叶 ×1 或 人参 ×2。',
      };
    }
  } else if (method === 'burial_imprint') {
    if ((state.immortalDomain?.unlockedBurialImprints?.length ?? 0) < 1) {
      return {
        ok: false,
        method,
        reducedBy: 0,
        remainingErosion: sea.darkErosion,
        tier: getDarkErosionTier(sea.darkErosion),
        message: '需先在第八卷葬土铭刻至少 1 枚生死印记，方可借葬土法理中和黑雾。',
      };
    }
    costDesc = '引动葬土生死印记平衡';
  } else if (method === 'safe_anchor') {
    const hasStable = Object.values(sea.routes).some((r) => r.anchorStabilized);
    if (!hasStable) {
      return {
        ok: false,
        method,
        reducedBy: 0,
        remainingErosion: sea.darkErosion,
        tier: getDarkErosionTier(sea.darkErosion),
        message: '尚未建立稳定锚点。',
      };
    }
    costDesc = '借稳定古殿锚点调息';
  } else if (method === 'harbor_npc') {
    const fee = Math.min(state.copper, 2000);
    state.copper -= fee;
    sea.currentRouteNodeId = 'route_v9_harbor';
    stopActivityIfLeavingCombatMap(state, 'v9_sea_harbor_prep');
    state.currentMapId = 'v9_sea_harbor_prep';
    costDesc = '筹备港祛暗药师清灵调理';
  }

  const before = sea.darkErosion;
  sea.darkErosion = Math.max(0, sea.darkErosion - meta.reduceAmount);
  const reducedBy = before - sea.darkErosion;
  const tier = getDarkErosionTier(sea.darkErosion);
  const msg = `【${meta.name}】${costDesc}，黑暗侵蚀降低 ${reducedBy} 点（${before} → ${sea.darkErosion}/100 · ${DARK_EROSION_TIERS[tier].label}）。`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'erosion', msg, now);
  appendLog(state, 'system', msg, 'jade');

  return {
    ok: true,
    method,
    reducedBy,
    remainingErosion: sea.darkErosion,
    tier,
    message: msg,
  };
}

// =========================================================================
// 5. Five-Stage Dark Erosion Research (Defense & Study ONLY — Never Dark Emperor Power!)
// =========================================================================

export function advanceDarkResearchStage(
  state: GameState,
  now = Date.now()
): {
  ok: boolean;
  stage: number;
  grantsDarkEmperorPower: false;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进暗黑研究', now);
  if (!writeGate.allowed) {
    return {
      ok: false,
      stage: state.seaOfRealms?.darkResearchStage ?? 0,
      grantsDarkEmperorPower: false,
      message: writeGate.reason ?? '当前存档已进入全局只读状态。',
    };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, grantsDarkEmperorPower: false, message: '请先启用 Mod。' };
  }
  const sea = ensureSeaOfRealmsState(state);
  if (!sea.enteredAt) {
    return { ok: false, stage: sea.darkResearchStage, grantsDarkEmperorPower: false, message: '请先开启第九卷界海远航。' };
  }
  const nextStage = sea.darkResearchStage + 1;
  const def = DARK_EROSION_RESEARCH_STAGES.find((s) => s.stage === nextStage);
  if (!def) {
    return {
      ok: false,
      stage: sea.darkResearchStage,
      grantsDarkEmperorPower: false,
      message: '黑暗侵蚀防护研究已达五阶圆满（严格限定于防护与线索追索，绝不获取黑暗帝力）。',
    };
  }
  if (sea.maxErosionExperienced < def.requiredMinErosionExperienced) {
    return {
      ok: false,
      stage: sea.darkResearchStage,
      grantsDarkEmperorPower: false,
      message: `需累计经历至少 ${def.requiredMinErosionExperienced} 点黑暗侵蚀观测记录（当前峰值 ${sea.maxErosionExperienced}）。`,
    };
  }
  for (const req of def.requiredItems) {
    const have = getItemCount(state, req.itemId);
    if (have < req.count) {
      const name = ITEMS[req.itemId]?.name ?? req.itemId;
      return {
        ok: false,
        stage: sea.darkResearchStage,
        grantsDarkEmperorPower: false,
        message: `推进【${def.title}】需 ${name} ×${req.count}（当前 ${have}）。`,
      };
    }
  }
  for (const req of def.requiredItems) {
    removeItemFromInventory(state, req.itemId, req.count);
  }

  sea.darkResearchStage = def.stage;
  grantPlotFlag(state, def.grantsPlotFlag);
  syncQuestProgress(state);
  const msg = `【黑暗防护研究 ${def.stage}/5 · ${def.title}】${def.summary}（侵蚀研究抗性提升至 ${Math.round(def.darkResistBonusPct * 100)}%，严守绝不获取黑暗帝力边界）。`;
  sea.lastActionNote = msg;
  appendSeaVoyageLog(sea, 'erosion', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return {
    ok: true,
    stage: sea.darkResearchStage,
    grantsDarkEmperorPower: false,
    message: msg,
  };
}
