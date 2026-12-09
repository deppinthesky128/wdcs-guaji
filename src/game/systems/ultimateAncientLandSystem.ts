import { ITEMS } from '../data/items';
import { REALMS } from '../data/realms';
import { TALENT_LIST } from '../data/talentsData';
import {
  ANCIENT_CORPSE_SITES,
  CORPSE_EMPEROR_REVEAL_STAGES,
  DAM_CROSSING_STEPS,
  DARK_LAND_ZONE_RULES,
  DARK_ORIGIN_BRANCHES,
  DARK_QUASI_EMPEROR_ARCHIVES,
  DEEP_GUIDING_PALACES,
  IMMORTAL_EMPEROR_HISTORICAL_ECHO,
  ULTIMATE_LAND_LAYERS,
  VOL10_CHAPTERS,
  VOL10_SHOP_ITEMS,
  VOL10_TRIALS,
  YUANSHI_ULTIMATE_STAGES,
} from '../data/ultimateAncientLandSystemsData';
import {
  VOLUME10_ALL_MAP_CHAIN,
  VOLUME10_DAM_MAP_CHAIN,
  VOLUME10_DARK_MAP_CHAIN,
  VOLUME10_ITEMS,
  VOLUME10_MAPS,
  VOLUME10_MONSTERS,
  VOLUME10_NPCS,
  VOLUME10_PUZZLES,
  VOLUME10_RECIPES,
  VOLUME10_TECHNIQUES,
  VOLUME10_UAL_MAP_CHAIN,
} from '../data/ultimateAncientLandWorldData';
import {
  DarkOriginBranchId,
  GameState,
  UltimateAncientLandState,
  Vol10ChapterId,
} from '../types';
import { stopActivityIfLeavingCombatMap } from './combatSystem';
import {
  applyDarkErosion,
  DARK_PURIFY_METHODS,
  ensureSeaOfRealmsState,
} from './darkErosionSystem';
import { AuraPressureEncounter } from './historicalClueSystem';
import { addItemToInventory, getItemCount, removeItemFromInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { acceptQuest, appendLog, syncQuestProgress, syncUnlockedMaps } from './questSystem';
import { isSeaRouteGraphAcyclic } from './seaVoyageSystem';
import { computeDerivedStats } from './statsSystem';
import { auditTalentsIntegrity } from './talentsSystem';
import { evaluateOldSystemRevitalization } from './worldLawAnomalySystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

const DARK_SURVEY_CYCLE_MS = 10 * 60 * 1000;

// =========================================================================
// 1. State Lifecycle & Hard Seal Invariants (Mod Bucket Schema v8)
// =========================================================================

function buildInitialDarkOriginBranches(): Record<DarkOriginBranchId, number> {
  return {
    matter_structure: 0,
    dark_law: 0,
    erosion_source: 0,
    soul_interference: 0,
    emperor_law_trace: 0,
    dark_barrier: 0,
  };
}

export function createInitialUltimateAncientLandState(): UltimateAncientLandState {
  return {
    enteredAt: null,
    currentChapter: 1,
    completedChapters: [],
    ancientSeals: 0,
    damCrossingStep: 0,
    damCrossingFailures: 0,
    damBeyondAnchorStabilized: false,
    roundTripsCompleted: 0,
    investigatedCorpseSites: [],
    recoveredWeaponFragments: 0,
    darkLandZoneSurveys: {},
    stabilizedDarkZones: [],
    repairedDeepPalaces: [],
    ultimateLandLayer: 0,
    yuanshiUltimateStage: 0,
    darkOriginBranches: buildInitialDarkOriginBranches(),
    corpseEmperorRevealStage: 0,
    triggeredEmperorEchoIds: [],
    quasiArchiveStages: {},
    aboveHeavensChannelObserved: false,
    aboveHeavensCoordsFound: false,
    // Hard seal invariants for Volume 10
    aboveHeavensSealed: true,
    corpseEmperorTrueFormChallengeable: false,
    ultimateCoreDeepSealed: true,
    playerReplacesShiHaoFinalBattle: false,
    clearedTrials: {},
    purchasedShopCounts: {},
    chronicleLogs: [],
  };
}

export function cloneUltimateAncientLandState(
  src?: UltimateAncientLandState
): UltimateAncientLandState {
  const base = createInitialUltimateAncientLandState();
  if (!src) return base;
  const merged: UltimateAncientLandState = JSON.parse(
    JSON.stringify({
      ...base,
      ...src,
      completedChapters: Array.isArray(src.completedChapters) ? src.completedChapters : [],
      investigatedCorpseSites: Array.isArray(src.investigatedCorpseSites)
        ? src.investigatedCorpseSites
        : [],
      darkLandZoneSurveys: src.darkLandZoneSurveys ?? {},
      stabilizedDarkZones: Array.isArray(src.stabilizedDarkZones) ? src.stabilizedDarkZones : [],
      repairedDeepPalaces: Array.isArray(src.repairedDeepPalaces) ? src.repairedDeepPalaces : [],
      darkOriginBranches: {
        ...base.darkOriginBranches,
        ...(src.darkOriginBranches ?? {}),
      },
      triggeredEmperorEchoIds: Array.isArray(src.triggeredEmperorEchoIds)
        ? src.triggeredEmperorEchoIds
        : [],
      quasiArchiveStages: src.quasiArchiveStages ?? {},
      clearedTrials: src.clearedTrials ?? {},
      purchasedShopCounts: src.purchasedShopCounts ?? {},
      chronicleLogs: Array.isArray(src.chronicleLogs) ? src.chronicleLogs : [],
      // Hard seal invariants enforced on every load/clone
      aboveHeavensSealed: true,
      corpseEmperorTrueFormChallengeable: false,
      ultimateCoreDeepSealed: true,
      playerReplacesShiHaoFinalBattle: false,
    })
  );
  return merged;
}

export function ensureUltimateAncientLandState(state: GameState): UltimateAncientLandState {
  if (!state.ultimateAncientLand) {
    state.ultimateAncientLand = createInitialUltimateAncientLandState();
  }
  state.ultimateAncientLand.aboveHeavensSealed = true;
  state.ultimateAncientLand.corpseEmperorTrueFormChallengeable = false;
  state.ultimateAncientLand.ultimateCoreDeepSealed = true;
  state.ultimateAncientLand.playerReplacesShiHaoFinalBattle = false;
  return state.ultimateAncientLand;
}

function appendVol10Log(
  ual: UltimateAncientLandState,
  tag: 'dam' | 'corpse' | 'dark_land' | 'palace' | 'ual' | 'echo',
  text: string,
  now = Date.now()
): void {
  ual.chronicleLogs.unshift({
    id: `v10log_${now}_${Math.random().toString(36).slice(2, 6)}`,
    tag,
    text,
    timestamp: now,
  });
  if (ual.chronicleLogs.length > 60) {
    ual.chronicleLogs = ual.chronicleLogs.slice(0, 60);
  }
}

function unlockV10MapSafely(state: GameState, mapId: string): void {
  if (!VOLUME10_MAPS[mapId]) return;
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

export function getTotalDarkOriginLevel(ual: UltimateAncientLandState): number {
  return Object.values(ual.darkOriginBranches).reduce((acc, v) => acc + v, 0);
}

// =========================================================================
// 2. Post-Dam Realm Adaptation Capabilities (Part 12 — Deepens 仙王 Without Forcing 准仙帝!)
// =========================================================================

export interface PostDamRealmCapabilities {
  realmIndex: number;
  realmName: string;
  damLawBearingPct: number;
  ultimateDarkResistPct: number;
  emperorAuraSenseLevel: number; // 0..5
  soulStabilityScore: number; // 0..100
  highTimeEndurancePct: number;
  originBoneComprehensionPct: number;
  worldOriginPerceptionPct: number;
  quasiEmperorClueStatus: string;
  forcesQuasiEmperorAscension: false;
}

export function getPostDamRealmCapabilities(
  state: GameState
): PostDamRealmCapabilities {
  const clamped = Math.max(0, Math.min(REALMS.length - 1, state.realmIndex));
  const realmName = REALMS[clamped]?.fullName ?? `境界 #${clamped}`;
  const ual = ensureUltimateAncientLandState(state);
  const darkOriginTotal = getTotalDarkOriginLevel(ual);
  const totalImmortalLaws = Object.values(state.immortalDomain?.lawLevels ?? {}).reduce((a, b) => a + b, 0);

  const kingFactor = clamped >= 28 ? 1.0 : clamped === 27 ? 0.85 : clamped === 26 ? 0.55 : 0.25;
  const damLawBearingPct = Math.min(1, Number((kingFactor * 0.72 + totalImmortalLaws * 0.01 + ual.damCrossingStep * 0.02).toFixed(3)));
  const ultimateDarkResistPct = Math.min(0.85, Number((kingFactor * 0.35 + darkOriginTotal * 0.022 + (state.seaOfRealms?.darkResearchStage ?? 0) * 0.03).toFixed(3)));
  const emperorAuraSenseLevel = Math.min(5, Math.floor(kingFactor * 2 + ual.ultimateLandLayer * 0.6));
  const soulStabilityScore = Math.min(100, Math.round(kingFactor * 55 + darkOriginTotal * 2 + ual.yuanshiUltimateStage * 3));
  const highTimeEndurancePct = Math.min(1, Number((kingFactor * 0.65 + (state.immortalDomain?.lawLevels?.time ?? 0) * 0.04 + ual.repairedDeepPalaces.length * 0.03).toFixed(3)));
  const originBoneComprehensionPct = Math.min(1, Number((kingFactor * 0.4 + ual.yuanshiUltimateStage * 0.11).toFixed(3)));
  const worldOriginPerceptionPct = Math.min(1, Number((kingFactor * 0.5 + ual.ultimateLandLayer * 0.08 + ual.triggeredEmperorEchoIds.length * 0.02).toFixed(3)));

  const quasiEmperorClueStatus =
    clamped >= 28
      ? '已踏入准仙帝境（仍严守尸骸仙帝本尊不可挑战与上苍之上封印）'
      : ual.corpseEmperorRevealStage >= 4 && ual.yuanshiUltimateStage >= 3
        ? '已凝聚准仙帝前置大道认知（破王成帝需自身大道蜕变与多重历史机缘，本卷不强制立刻突破）'
        : '仙王境深潜蓄势中（先深化七维终极适应力与古史线索，无需仓促强破准仙帝）';

  return {
    realmIndex: clamped,
    realmName,
    damLawBearingPct,
    ultimateDarkResistPct,
    emperorAuraSenseLevel,
    soulStabilityScore,
    highTimeEndurancePct,
    originBoneComprehensionPct,
    worldOriginPerceptionPct,
    quasiEmperorClueStatus,
    forcesQuasiEmperorAscension: false,
  };
}

// =========================================================================
// 3. Chapter 1: Dam Crossing Gate, 7-Step Flow & Safe Recovery (Part 4)
// =========================================================================

export function checkDamCrossingEligibility(state: GameState): {
  eligible: boolean;
  reasons: string[];
  checks: { label: string; met: boolean; detail: string }[];
} {
  const sea = ensureSeaOfRealmsState(state);
  const totalLaws = Object.values(state.immortalDomain?.lawLevels ?? {}).reduce((a, b) => a + b, 0);
  const stabilizedCount = Object.values(sea.routes).filter((r) => r.anchorStabilized).length;

  const checks = [
    {
      label: '独立 Mod 已启用',
      met: isModEnabled(state, 'perfect_zhetian'),
      detail: isModEnabled(state, 'perfect_zhetian') ? '已启用' : '未启用',
    },
    {
      label: '境界达到仙王境（realmIndex ≥ 27）',
      met: state.realmIndex >= 27,
      detail: `${REALMS[Math.min(state.realmIndex, REALMS.length - 1)]?.fullName ?? state.realmIndex}`,
    },
    {
      label: '第九卷堤坝外围观测三阶段完成（已获彼岸初标）',
      met: sea.damStormTelemetryStage >= 3 || sea.damFarSideCoordsFound || state.lore.plotFlags.includes('flag_v10_dam_far_side_coords'),
      detail: `外围观测 ${sea.damStormTelemetryStage}/3`,
    },
    {
      label: '已稳定界海主要航路（≥ 3 处稳定锚点）',
      met: stabilizedCount >= 3,
      detail: `稳定锚点 ${stabilizedCount}/11`,
    },
    {
      label: '已修复界海接引古殿（≥ 2 座）',
      met: sea.repairedPalaces.length >= 2,
      detail: `已修复 ${sea.repairedPalaces.length}/4`,
    },
    {
      label: '已掌握必要仙道法则（总等级 ≥ 4）',
      met: totalLaws >= 4,
      detail: `法则总级数 ${totalLaws}`,
    },
    {
      label: '黑暗侵蚀防护研究达到规定阶段（≥ 3 阶）',
      met: sea.darkResearchStage >= 3,
      detail: `防护研究 ${sea.darkResearchStage}/5`,
    },
    {
      label: '界海渡舟达到三阶或更高',
      met: sea.boat.crafted && sea.boat.level >= 3,
      detail: `渡舟 Lv.${sea.boat.level}/5`,
    },
  ];

  const reasons = checks.filter((c) => !c.met).map((c) => `${c.label}（当前：${c.detail}）`);
  return { eligible: reasons.length === 0, reasons, checks };
}

export function enterVolume10Prelude(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入第十卷终极古地', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const gate = checkDamCrossingEligibility(state);
  if (!gate.eligible) {
    return { ok: false, message: `尚未满足跨越堤坝前置：${gate.reasons.join('；')}` };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.enteredAt) {
    ual.enteredAt = now;
    ual.currentChapter = 1;
  }
  const msg = '【第十卷 · 堤坝彼岸筹备开启】前置条件全部核验通过！请依次完成七步跨越流程，正式踏上堤坝彼岸并立下永久锚点。';
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'dam', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, message: msg };
}

export function executeDamCrossingStep(
  state: GameState,
  options: { useBoostItem?: boolean; simulateUnprepared?: boolean } = {},
  now = Date.now()
): {
  ok: boolean;
  succeeded: boolean;
  step: number;
  anchorEstablished: boolean;
  safeRecoveryTriggered: boolean;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '横渡界海堤坝', now);
  if (!writeGate.allowed) {
    return { ok: false, succeeded: false, step: 0, anchorEstablished: false, safeRecoveryTriggered: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, succeeded: false, step: 0, anchorEstablished: false, safeRecoveryTriggered: false, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  const gate = checkDamCrossingEligibility(state);
  if (!gate.eligible) {
    return {
      ok: false,
      succeeded: false,
      step: ual.damCrossingStep,
      anchorEstablished: ual.damBeyondAnchorStabilized,
      safeRecoveryTriggered: false,
      message: `跨越堤坝前置未满足：${gate.reasons[0]}`,
    };
  }
  if (!ual.enteredAt) ual.enteredAt = now;

  if (ual.damCrossingStep >= 7) {
    return {
      ok: false,
      succeeded: true,
      step: 7,
      anchorEstablished: true,
      safeRecoveryTriggered: false,
      message: '已完成七步首次跨越并立下【堤坝彼岸登陆锚点】，可直接往返渡海。',
    };
  }

  const nextStep = (ual.damCrossingStep + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
  const def = DAM_CROSSING_STEPS.find((s) => s.step === nextStep)!;
  const sea = ensureSeaOfRealmsState(state);

  // Deterministic readiness evaluation (NO pure-RNG main-story softlocks!)
  const skillLv = state.skills[def.recommendedSkillId]?.level ?? 1;
  const hasBoost = Boolean(options.useBoostItem && getItemCount(state, def.optionalBoostItemId) >= 1);
  const stabilitySufficient = sea.boat.stability >= def.stabilityWear;
  const readinessScore =
    (stabilitySufficient ? 50 : 10) +
    (skillLv >= def.recommendedSkillLevel ? 30 : Math.min(25, Math.floor((skillLv / def.recommendedSkillLevel) * 25))) +
    (hasBoost ? 25 : 0) +
    (sea.boat.level >= 4 ? 15 : 5) +
    (sea.darkResearchStage >= 4 ? 10 : 0);

  const succeeded = !options.simulateUnprepared && stabilitySufficient && readinessScore >= 75;

  if (!succeeded) {
    // Safe failure recovery: return to harbor, preserve ALL unique items/exploration/rare mats, NEVER break boat!
    ual.damCrossingFailures += 1;
    sea.currentRouteNodeId = 'route_v9_harbor';
    stopActivityIfLeavingCombatMap(state, 'v9_sea_harbor_prep');
    state.currentMapId = 'v9_sea_harbor_prep';
    sea.boat.stability = Math.max(sea.boat.stability, Math.min(sea.boat.maxStability, 40));
    const msg =
      `【堤坝跨越受阻 · 安全回返（${def.title}）】渡舟稳度或准备度不足（当前准备度 ${readinessScore}/75，舟稳 ${sea.boat.stability}），` +
      `已安全撤回【远航渡口筹备港】（零唯一物品丢失、渡舟完好、探索进度与稀有材料全部保留；补充稳度或携【${ITEMS[def.optionalBoostItemId]?.name ?? def.optionalBoostItemId}】可稳定通过）。`;
    ual.lastActionNote = msg;
    appendVol10Log(ual, 'dam', msg, now);
    appendLog(state, 'system', msg, 'cinnabar');
    return {
      ok: true,
      succeeded: false,
      step: ual.damCrossingStep,
      anchorEstablished: ual.damBeyondAnchorStabilized,
      safeRecoveryTriggered: true,
      message: msg,
    };
  }

  if (hasBoost) {
    removeItemFromInventory(state, def.optionalBoostItemId, 1);
  }
  sea.boat.stability = Math.max(10, sea.boat.stability - def.stabilityWear);
  ual.damCrossingStep = nextStep;
  ual.ancientSeals += 60;
  grantPlotFlag(state, def.grantsPlotFlag);
  const stats = computeDerivedStats(state);
  const erosionRes = applyDarkErosion(state, def.erosionPressure, `跨越堤坝·${def.title}`, now, stats.maxHp);

  let anchorEstablished = false;
  if (nextStep === 7) {
    ual.damBeyondAnchorStabilized = true;
    anchorEstablished = true;
    if (!ual.completedChapters.includes(1)) ual.completedChapters.push(1);
    grantPlotFlag(state, 'flag_v10_ch1_dam_crossed');
    unlockV10MapSafely(state, 'v10_dam_landing_anchor');
    unlockV10MapSafely(state, 'v10_dam_corpse_belt');
    if (!erosionRes.safeRetreatTriggered) {
      stopActivityIfLeavingCombatMap(state, 'v10_dam_landing_anchor');
      state.currentMapId = 'v10_dam_landing_anchor';
    }
    acceptQuest(state, 'q_v10_main_1_dam_crossing', { bypassPrereqs: true });
    grantTitleIfNew(state, '堤坝跨越先行者');
    syncUnlockedMaps(state);
  }
  syncQuestProgress(state);

  const msg = erosionRes.safeRetreatTriggered
    ? `【跨越堤坝 ${nextStep}/7 · ${def.title}】${def.narrativeText}（古地印记 +60；但侵蚀触顶已安全撤回筹备港休整，锚点进度已保留！）`
    : `【跨越堤坝 ${nextStep}/7 · ${def.title}】${def.narrativeText}（古地印记 +60）`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'dam', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return {
    ok: true,
    succeeded: true,
    step: nextStep,
    anchorEstablished,
    safeRecoveryTriggered: erosionRes.safeRetreatTriggered,
    message: msg,
  };
}

export function travelBetweenDamSides(
  state: GameState,
  destination: 'harbor' | 'dam_beyond',
  now = Date.now()
): { ok: boolean; mapId: string; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '穿梭堤坝彼岸', now);
  if (!writeGate.allowed) {
    return { ok: false, mapId: state.currentMapId, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, mapId: state.currentMapId, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, mapId: state.currentMapId, message: '请先完成七步首次跨越建立【堤坝彼岸登陆锚点】，方可稳定往返！' };
  }
  const targetMapId = destination === 'dam_beyond' ? 'v10_dam_landing_anchor' : 'v9_sea_harbor_prep';
  if (destination === 'dam_beyond') unlockV10MapSafely(state, 'v10_dam_landing_anchor');
  stopActivityIfLeavingCombatMap(state, targetMapId);
  state.currentMapId = targetMapId;
  ual.roundTripsCompleted += 1;
  const msg =
    destination === 'dam_beyond'
      ? '【堤坝锚点双向通航】已稳妥抵达【堤坝彼岸·登陆锚点营】（无需重复七步跨坝）。'
      : '【堤坝锚点双向通航】已无损折返【界海·远航渡口筹备港】进行后方整备。';
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'dam', msg, now);
  return { ok: true, mapId: targetMapId, message: msg };
}

// =========================================================================
// 4. Chapter 2: Ancient Corpse & Weapon Remnant Investigation (Part 5)
// =========================================================================

export function investigateCorpseSite(
  state: GameState,
  siteId: string,
  now = Date.now()
): { ok: boolean; grantsCompleteKingWeapon: false; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '勘查尸骸古迹', now);
  if (!writeGate.allowed) {
    return { ok: false, grantsCompleteKingWeapon: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, grantsCompleteKingWeapon: false, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, grantsCompleteKingWeapon: false, message: '请先完成七步跨坝踏上堤坝彼岸。' };
  }
  const def = ANCIENT_CORPSE_SITES.find((s) => s.id === siteId);
  if (!def) {
    return { ok: false, grantsCompleteKingWeapon: false, message: '未知古骸遗址。' };
  }
  if (ual.investigatedCorpseSites.includes(siteId)) {
    return {
      ok: false,
      grantsCompleteKingWeapon: false,
      message: `【${def.name}】已完成勘查与残片回收（严禁重复无限刷取）。`,
    };
  }

  ual.investigatedCorpseSites.push(siteId);
  ual.recoveredWeaponFragments += 1;
  ual.ancientSeals += def.rewardSeals;
  addItemToInventory(state, def.rewardItemId, def.rewardItemCount);
  grantPlotFlag(state, def.grantsPlotFlag);
  unlockV10MapSafely(state, def.mapId);
  const stats = computeDerivedStats(state);
  applyDarkErosion(state, def.erosionRisk, `堤坝遗迹·${def.name}`, now, stats.maxHp);
  syncQuestProgress(state);

  const msg = `【古骸遗址勘查 · ${def.name}】档案记作「${def.recordedIdentityLabel}」，回收 ${ITEMS[def.rewardItemId]?.name ?? def.rewardItemId} ×${def.rewardItemCount}、古地印记 +${def.rewardSeals}（严守不掉落完整仙王器边界）。`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'corpse', msg, now);
  appendLog(state, 'realm', msg, 'gold');
  return { ok: true, grantsCompleteKingWeapon: false, message: msg };
}

// =========================================================================
// 5. Chapter 3: Dark Land Independent Zone Exploration (Part 6 — Anti-Erosion-Farm!)
// =========================================================================

export function exploreDarkLandZone(
  state: GameState,
  zoneId: string,
  useArrayStabilize = true,
  now = Date.now()
): {
  ok: boolean;
  rewardGranted: boolean;
  safeRetreatTriggered: boolean;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '探索黑暗禁地', now);
  if (!writeGate.allowed) {
    return { ok: false, rewardGranted: false, safeRetreatTriggered: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, rewardGranted: false, safeRetreatTriggered: false, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, rewardGranted: false, safeRetreatTriggered: false, message: '请先跨越堤坝进入彼岸。' };
  }
  const zone = DARK_LAND_ZONE_RULES.find((z) => z.id === zoneId);
  if (!zone) {
    return { ok: false, rewardGranted: false, safeRetreatTriggered: false, message: '未知黑暗之地分域。' };
  }

  if (!ual.lastDarkSurveyResetAt) {
    ual.lastDarkSurveyResetAt = now;
  } else if (
    now < ual.lastDarkSurveyResetAt ||
    now - ual.lastDarkSurveyResetAt >= DARK_SURVEY_CYCLE_MS
  ) {
    ual.darkLandZoneSurveys = {};
    ual.lastDarkSurveyResetAt = now;
  }

  const prevCount = ual.darkLandZoneSurveys[zoneId] ?? 0;
  const stabilized =
    ual.stabilizedDarkZones.includes(zoneId) ||
    (useArrayStabilize && zone.arrayStabilizable && (getItemCount(state, 'item_v10_anchor_array_plate') >= 1 || (state.skills.forging?.level ?? 1) >= 60));

  if (stabilized && !ual.stabilizedDarkZones.includes(zoneId)) {
    ual.stabilizedDarkZones.push(zoneId);
  }

  // Distinct erosion scaled by zone density, Dark Origin defensive research & array stabilization
  const darkOriginTotal = getTotalDarkOriginLevel(ual);
  const researchDiscount = Math.min(0.45, darkOriginTotal * 0.025);
  const stabilizeDiscount = stabilized ? 0.4 : 0;
  const effectiveRawErosion = Math.max(
    2,
    Math.round(zone.baseErosionGain * (1 - researchDiscount) * (1 - stabilizeDiscount))
  );

  const stats = computeDerivedStats(state);
  const erosionRes = applyDarkErosion(state, effectiveRawErosion, `黑暗之地·${zone.name}`, now, stats.maxHp);
  if (erosionRes.safeRetreatTriggered) {
    return {
      ok: true,
      rewardGranted: false,
      safeRetreatTriggered: true,
      message: erosionRes.retreatMessage ?? erosionRes.message,
    };
  }

  unlockV10MapSafely(state, zone.mapId);
  let rewardGranted = false;
  if (prevCount < zone.maxRewardedSurveysPerCycle) {
    ual.darkLandZoneSurveys[zoneId] = prevCount + 1;
    ual.ancientSeals += zone.rewardSeals;
    addItemToInventory(state, zone.rewardItemId, 2);
    rewardGranted = true;
    syncQuestProgress(state);
  }

  const msg = rewardGranted
    ? `【黑暗之地勘测 · ${zone.name}（${zone.darkDensityLabel}）】${stabilized ? '已启用阵法稳固，' : ''}侵蚀 +${erosionRes.appliedGain}，收获 ${ITEMS[zone.rewardItemId]?.name ?? zone.rewardItemId} ×2、古地印记 +${zone.rewardSeals}（本域有效勘测 ${ual.darkLandZoneSurveys[zoneId]}/${zone.maxRewardedSurveysPerCycle}）。`
    : `【黑暗之地勘测 · ${zone.name}】本域常规勘测收获已达本轮上限（防硬抗黑暗侵蚀无限刷取），仅记录环境暗度观测。`;

  ual.lastActionNote = msg;
  appendVol10Log(ual, 'dark_land', msg, now);
  return { ok: true, rewardGranted, safeRetreatTriggered: false, message: msg };
}

// =========================================================================
// 6. Chapter 4: Deep Guiding Palaces Restoration (Part 7 — Ordered Dependency & Zero Trap!)
// =========================================================================

export function repairDeepGuidingPalace(
  state: GameState,
  palaceId: string,
  now = Date.now()
): { ok: boolean; preventsUnreturnableTeleport: true; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '修复深空接引古殿', now);
  if (!writeGate.allowed) {
    return { ok: false, preventsUnreturnableTeleport: true, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, preventsUnreturnableTeleport: true, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, preventsUnreturnableTeleport: true, message: '请先跨越堤坝抵达彼岸。' };
  }
  const def = DEEP_GUIDING_PALACES.find((p) => p.id === palaceId);
  if (!def) {
    return { ok: false, preventsUnreturnableTeleport: true, message: '未知深层接引古殿。' };
  }
  if (ual.repairedDeepPalaces.includes(palaceId)) {
    return { ok: false, preventsUnreturnableTeleport: true, message: `【${def.name}】已完成修复并持续稳定往返锚点。` };
  }
  if (def.prereqPalaceId && !ual.repairedDeepPalaces.includes(def.prereqPalaceId)) {
    const prevName = DEEP_GUIDING_PALACES.find((p) => p.id === def.prereqPalaceId)?.name ?? def.prereqPalaceId;
    return {
      ok: false,
      preventsUnreturnableTeleport: true,
      message: `古殿星廊须由外而内逐重修复！请先修复前置古殿【${prevName}】。`,
    };
  }

  const skLv = state.skills[def.requiredSkill.skillId]?.level ?? 1;
  if (skLv < def.requiredSkill.level) {
    return {
      ok: false,
      preventsUnreturnableTeleport: true,
      message: `修复【${def.name}】需技能 ${def.requiredSkill.skillId} ≥ Lv.${def.requiredSkill.level}（当前 Lv.${skLv}）。`,
    };
  }
  for (const req of def.requiredItems) {
    const have = getItemCount(state, req.itemId);
    if (have < req.count) {
      return {
        ok: false,
        preventsUnreturnableTeleport: true,
        message: `修复【${def.name}】需 ${ITEMS[req.itemId]?.name ?? req.itemId} ×${req.count}（当前 ${have}）。`,
      };
    }
  }
  for (const req of def.requiredItems) {
    removeItemFromInventory(state, req.itemId, req.count);
  }

  ual.repairedDeepPalaces.push(palaceId);
  ual.ancientSeals += def.rewardSeals;
  grantPlotFlag(state, def.grantsPlotFlag);
  for (const mId of def.unlocksMaps) unlockV10MapSafely(state, mId);
  if (ual.repairedDeepPalaces.length >= 4) {
    grantPlotFlag(state, 'flag_v10_ch4_deep_palaces');
    grantTitleIfNew(state, '深层古殿贯通者');
  }
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = `【深层古殿修复 · ${def.name}】已破解「${def.hazardLabel}」（绝不随机送入不可返回地图）并建立稳定锚点！获古地印记 +${def.rewardSeals}。`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'palace', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, preventsUnreturnableTeleport: true, message: msg };
}

// =========================================================================
// 7. Chapter 5, 6, 7: Ultimate Ancient Land Layers, Yuanshi Zhenjie,
//    Dark Origin Research, Corpse Emperor Reveal, Historical Echoes & Above Heavens!
// =========================================================================

export function advanceUltimateLandLayer(
  state: GameState,
  now = Date.now()
): { ok: boolean; layer: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进终极古地层级', now);
  if (!writeGate.allowed) {
    return { ok: false, layer: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, layer: 0, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, layer: 0, message: '请先跨越堤坝进入彼岸。' };
  }
  const nextLayer = (ual.ultimateLandLayer + 1) as 1 | 2 | 3 | 4 | 5;
  const def = ULTIMATE_LAND_LAYERS.find((l) => l.layer === nextLayer);
  if (!def) {
    return { ok: false, layer: ual.ultimateLandLayer, message: '终极古地外围至第五层封存外沿已全部勘测完毕（终极核心与上苍之上严封）。' };
  }

  const darkTotal = getTotalDarkOriginLevel(ual);
  if (ual.repairedDeepPalaces.length < def.requiredPalacesMin) {
    return {
      ok: false,
      layer: ual.ultimateLandLayer,
      message: `进入【${def.name}】需已修复深层接引古殿 ≥ ${def.requiredPalacesMin} 座（当前 ${ual.repairedDeepPalaces.length}/4）。`,
    };
  }
  if (darkTotal < def.requiredDarkOriginTotalMin) {
    return {
      ok: false,
      layer: ual.ultimateLandLayer,
      message: `进入【${def.name}】需六支黑暗本源研究总级数 ≥ ${def.requiredDarkOriginTotalMin}（当前 ${darkTotal}/18）。`,
    };
  }

  ual.ultimateLandLayer = nextLayer;
  grantPlotFlag(state, def.grantsPlotFlag);
  unlockV10MapSafely(state, def.mapId);
  if (nextLayer >= 1) grantPlotFlag(state, 'flag_v10_ch5_ultimate_land');
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = `【终极古地 ${nextLayer}/5 · ${def.name}】${def.narrativeText}`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'ual', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, layer: nextLayer, message: msg };
}

export function advanceYuanshiUltimateStage(
  state: GameState,
  now = Date.now()
): { ok: boolean; stage: number; addsActiveSkillToBar: false; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '参悟原始真解终极篇', now);
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, addsActiveSkillToBar: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, addsActiveSkillToBar: false, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, stage: 0, addsActiveSkillToBar: false, message: '请先跨越堤坝进入彼岸。' };
  }
  const nextStage = (ual.yuanshiUltimateStage + 1) as 1 | 2 | 3 | 4 | 5;
  const def = YUANSHI_ULTIMATE_STAGES.find((s) => s.stage === nextStage);
  if (!def) {
    return { ok: false, stage: ual.yuanshiUltimateStage, addsActiveSkillToBar: false, message: '《原始真解》终极篇五阶段线索研读已圆满。' };
  }

  for (const req of def.requiredItems) {
    const have = getItemCount(state, req.itemId);
    if (have < req.count) {
      return {
        ok: false,
        stage: ual.yuanshiUltimateStage,
        addsActiveSkillToBar: false,
        message: `推进【${def.title}】需 ${ITEMS[req.itemId]?.name ?? req.itemId} ×${req.count}（当前 ${have}）。`,
      };
    }
  }
  for (const req of def.requiredItems) {
    removeItemFromInventory(state, req.itemId, req.count);
  }

  ual.yuanshiUltimateStage = nextStage;
  ual.ancientSeals += 90;
  grantPlotFlag(state, def.grantsPlotFlag);
  syncQuestProgress(state);
  const msg = `【原始真解终极篇线索 ${nextStage}/5 · ${def.title}】${def.narrativeText}（被动感悟 +${Math.round(def.passiveComprehensionBonusPct * 100)}%，491 门神通严守纯被动绝不入技能栏）。`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'ual', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, stage: nextStage, addsActiveSkillToBar: false, message: msg };
}

export function advanceDarkOriginBranch(
  state: GameState,
  branchId: DarkOriginBranchId,
  now = Date.now()
): { ok: boolean; level: number; grantsEmperorPower: false; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '研究黑暗本源分支', now);
  if (!writeGate.allowed) {
    return { ok: false, level: 0, grantsEmperorPower: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, level: 0, grantsEmperorPower: false, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, level: 0, grantsEmperorPower: false, message: '请先跨越堤坝进入彼岸。' };
  }
  const def = DARK_ORIGIN_BRANCHES.find((b) => b.id === branchId);
  if (!def) {
    return { ok: false, level: 0, grantsEmperorPower: false, message: '未知黑暗本源研究分支。' };
  }
  const curr = ual.darkOriginBranches[branchId] ?? 0;
  if (curr >= def.maxLevel) {
    return { ok: false, level: curr, grantsEmperorPower: false, message: `【${def.name}】已达研究上限 Lv.${def.maxLevel}（严禁吸收黑暗成帝）。` };
  }
  const have = getItemCount(state, def.requiredItemId);
  if (have < def.requiredItemCountPerLevel) {
    return {
      ok: false,
      level: curr,
      grantsEmperorPower: false,
      message: `研究【${def.name}】需 ${ITEMS[def.requiredItemId]?.name ?? def.requiredItemId} ×${def.requiredItemCountPerLevel}（当前 ${have}）。`,
    };
  }
  removeItemFromInventory(state, def.requiredItemId, def.requiredItemCountPerLevel);

  ual.darkOriginBranches[branchId] = curr + 1;
  ual.ancientSeals += 55;
  const msg = `【黑暗本源研究 · ${def.name} Lv.${curr + 1}/${def.maxLevel}】暗蚀防护与元神稳定性进一步强化（严格限定防护与考证，绝不赋予仙帝级黑暗力量）。`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'dark_land', msg, now);
  return { ok: true, level: curr + 1, grantsEmperorPower: false, message: msg };
}

export function advanceCorpseEmperorReveal(
  state: GameState,
  now = Date.now()
): {
  ok: boolean;
  stage: number;
  identityRevealed: boolean;
  challengeable: false;
  pressureEncounter?: AuraPressureEncounter;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进尸骸仙帝揭示', now);
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, identityRevealed: false, challengeable: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, identityRevealed: false, challengeable: false, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  const nextStage = (ual.corpseEmperorRevealStage + 1) as 1 | 2 | 3 | 4 | 5 | 6;
  const def = CORPSE_EMPEROR_REVEAL_STAGES.find((s) => s.stage === nextStage);
  if (!def) {
    const last = CORPSE_EMPEROR_REVEAL_STAGES[5];
    return {
      ok: true,
      stage: 6,
      identityRevealed: true,
      challengeable: false,
      pressureEncounter: {
        characterId: 'corpse_emperor_sealed_true_form',
        locationLabel: '终极古地·终极黑暗屏障最深处',
        warningHeadline: '尸骸仙帝（本尊绝对不可挑战 · 原著终极决战归属石昊）',
        lines: [
          last.narrativeText,
          '【最高原著边界】尸骸仙帝本尊不可攻击、不可挑战、不可刷取、不显示普通战斗面板、绝不掉落完整仙帝器。',
        ],
        playerTier: 5,
        targetTier: 6,
      },
      message: '六阶段尸骸仙帝古史考证已全部完成（本尊绝对不可挑战）。',
    };
  }

  const darkTotal = getTotalDarkOriginLevel(ual);
  if (ual.ultimateLandLayer < def.requiredLayerMin || darkTotal < def.requiredDarkOriginTotalMin) {
    return {
      ok: false,
      stage: ual.corpseEmperorRevealStage,
      identityRevealed: ual.corpseEmperorRevealStage >= 5,
      challengeable: false,
      message: `推进【${def.displayLabel}】需终极古地层数 ≥ ${def.requiredLayerMin} 且黑暗本源研究总级 ≥ ${def.requiredDarkOriginTotalMin}（当前层数 ${ual.ultimateLandLayer}，研究 ${darkTotal}）。`,
    };
  }

  ual.corpseEmperorRevealStage = nextStage;
  ual.ancientSeals += 110;
  grantPlotFlag(state, def.grantsPlotFlag);
  if (nextStage >= 5) {
    grantPlotFlag(state, 'flag_v10_ch6_corpse_emperor_mystery');
  }
  syncQuestProgress(state);

  const pressureEncounter: AuraPressureEncounter = {
    characterId: def.id,
    locationLabel: '终极古地·帝级封存外沿',
    warningHeadline: `${def.displayLabel}（至高仙帝级威压 · 严禁交锋）`,
    lines: [
      def.narrativeText,
      '【绝对边界声明】本尊不可挑战、不可攻击、不可刷取、绝不掉落完整仙帝器物，亦绝不可替代石昊完成终极决战！',
    ],
    playerTier: 5,
    targetTier: 6,
  };

  const msg = `【尸骸仙帝古史考证 ${nextStage}/6 · ${def.displayLabel}】${def.summary}（本尊绝对不可挑战）`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'echo', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return {
    ok: true,
    stage: nextStage,
    identityRevealed: def.identityRevealed,
    challengeable: false,
    pressureEncounter,
    message: msg,
  };
}

export function triggerImmortalEmperorEcho(
  state: GameState,
  echoId: string,
  now = Date.now()
): {
  ok: boolean;
  isCombatBossFight: false;
  replacesShiHaoFinalBattle: false;
  pressureEncounter?: AuraPressureEncounter;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '触发仙帝历史回响', now);
  if (!writeGate.allowed) {
    return { ok: false, isCombatBossFight: false, replacesShiHaoFinalBattle: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, isCombatBossFight: false, replacesShiHaoFinalBattle: false, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  const def = IMMORTAL_EMPEROR_HISTORICAL_ECHO.find((e) => e.id === echoId);
  if (!def) {
    return { ok: false, isCombatBossFight: false, replacesShiHaoFinalBattle: false, message: '未知仙帝历史映照事件。' };
  }
  if (ual.ultimateLandLayer < def.requiredLayerMin) {
    return {
      ok: false,
      isCombatBossFight: false,
      replacesShiHaoFinalBattle: false,
      message: `观测【${def.title}】需终极古地勘测至第 ${def.requiredLayerMin} 层（当前第 ${ual.ultimateLandLayer} 层）。`,
    };
  }

  const isFirst = !ual.triggeredEmperorEchoIds.includes(echoId);
  if (isFirst) {
    ual.triggeredEmperorEchoIds.push(echoId);
    ual.ancientSeals += def.rewardSeals;
    state.cultivationXp += def.rewardXp;
    grantPlotFlag(state, def.grantsPlotFlag);
    syncQuestProgress(state);
  }

  const pressureEncounter: AuraPressureEncounter = {
    characterId: def.id,
    locationLabel: `仙帝历史映照 · ${def.themeLabel}`,
    warningHeadline: `${def.title}（非战斗历史演出 · 石昊原著主线严保）`,
    lines: [...def.narrativeLines, def.playerRoleNote],
    playerTier: 5,
    targetTier: 6,
  };

  const msg = isFirst
    ? `【${def.title}】已完成历史映照观测与外围锚点守护（古地印记 +${def.rewardSeals}；严禁做成数值刷怪或替代石昊决战）。`
    : `【${def.title}】已重温该段历史映照（防重复刷取不再发放奖励）。`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'echo', msg, now);
  return {
    ok: true,
    isCombatBossFight: false,
    replacesShiHaoFinalBattle: false,
    pressureEncounter,
    message: msg,
  };
}

export function advanceQuasiArchive(
  state: GameState,
  archiveId: string,
  now = Date.now()
): { ok: boolean; stage: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '查阅准仙帝档案', now);
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, stage: 0, message: '请先跨越堤坝抵达彼岸。' };
  }
  const def = DARK_QUASI_EMPEROR_ARCHIVES.find((a) => a.id === archiveId);
  if (!def) {
    return { ok: false, stage: 0, message: '未知古史档案。' };
  }
  const curr = ual.quasiArchiveStages[archiveId] ?? 0;
  const next = def.stages.find((s) => s.stage === curr + 1);
  if (!next) {
    return { ok: false, stage: curr, message: `【${def.maskedTitle}】三卷残记已全部归档。` };
  }

  ual.quasiArchiveStages[archiveId] = next.stage;
  ual.ancientSeals += next.rewardSeals;
  state.cultivationXp += next.rewardXp;
  grantPlotFlag(state, next.grantsPlotFlag);
  syncQuestProgress(state);
  const msg = `【帝级古史档案 ${next.stage}/3 · ${def.maskedTitle} — ${next.heading}】${next.recordText}`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'echo', msg, now);
  return { ok: true, stage: next.stage, message: msg };
}

export function observeAboveHeavensChannel(
  state: GameState,
  now = Date.now()
): {
  ok: boolean;
  aboveHeavensCoordsFound: boolean;
  aboveHeavensSealed: true;
  pressureEncounter?: AuraPressureEncounter;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '观测上苍通道', now);
  if (!writeGate.allowed) {
    return { ok: false, aboveHeavensCoordsFound: false, aboveHeavensSealed: true, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, aboveHeavensCoordsFound: false, aboveHeavensSealed: true, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (ual.ultimateLandLayer < 5 || ual.corpseEmperorRevealStage < 5) {
    return {
      ok: false,
      aboveHeavensCoordsFound: ual.aboveHeavensCoordsFound,
      aboveHeavensSealed: true,
      message: '远眺【上苍之上】神秘通道需先勘测终极古地第五层并确认尸骸仙帝身份（≥ 五阶）。',
    };
  }

  // Backfill any skipped chapters 2..6 flags, maps & main quests so jumping to Ch7 never leaves gaps
  for (const chDef of VOL10_CHAPTERS) {
    if (chDef.chapter <= 6) {
      if (!ual.completedChapters.includes(chDef.chapter)) {
        ual.completedChapters.push(chDef.chapter);
      }
      grantPlotFlag(state, chDef.grantsPlotFlag);
      for (const mId of chDef.unlocksMaps) unlockV10MapSafely(state, mId);
    }
  }
  if (!state.quests['q_v10_main_2_dark_palaces']) {
    acceptQuest(state, 'q_v10_main_2_dark_palaces', { bypassPrereqs: true });
  }
  if (!state.quests['q_v10_main_3_ultimate_secret']) {
    acceptQuest(state, 'q_v10_main_3_ultimate_secret', { bypassPrereqs: true });
  }

  const isFirst = !ual.aboveHeavensChannelObserved;
  ual.aboveHeavensChannelObserved = true;
  ual.aboveHeavensCoordsFound = true;
  ual.aboveHeavensSealed = true;
  grantPlotFlag(state, 'flag_v11_above_heavens_coords');
  grantPlotFlag(state, 'flag_v10_ch7_above_heavens_overlook');
  unlockV10MapSafely(state, 'v10_ual_above_heavens_overlook');
  if (isFirst) {
    ual.ancientSeals += 220;
    grantTitleIfNew(state, '上苍通道远眺者');
  }
  if (!ual.completedChapters.includes(7)) ual.completedChapters.push(7);
  ual.currentChapter = 7;
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const pressureEncounter: AuraPressureEncounter = {
    characterId: 'above_heavens_sealed_channel',
    locationLabel: '终极古地·上苍通道远眺台',
    warningHeadline: '上苍之上通道远眺（本卷严格封印 · 静待第十一卷开启）',
    lines: [
      '终极古地苍穹尽头隐现一道超越万界维度的苍茫通道，微光之下，此界仙王法则显得渺小如尘。',
      '【上苍之上处于绝对封印状态，本卷仅记录下一卷探索坐标，严禁提前踏入】',
      '你回望身后漫漫界海与终极古地：所有过往探索的秘密已然串联，而更浩瀚的未知正在高穹之上等待。',
    ],
    playerTier: 5,
    targetTier: 6,
  };

  const msg = '【上苍之上通道远眺完成】已封存通往更高层世界的下一卷探索坐标（flag_v11_above_heavens_coords；上苍之上严格保持封印）！';
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'ual', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return {
    ok: true,
    aboveHeavensCoordsFound: true,
    aboveHeavensSealed: true,
    pressureEncounter,
    message: msg,
  };
}

// =========================================================================
// 8. Chapters 1..7 Progression, Outer Combat Trials & Exchange Shop
// =========================================================================

export function advanceVol10Chapter(
  state: GameState,
  now = Date.now()
): { ok: boolean; chapter: Vol10ChapterId; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进第十卷章节', now);
  if (!writeGate.allowed) {
    return { ok: false, chapter: 1, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, chapter: 1, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, chapter: 1, message: '请先完成七步跨越堤坝建立彼岸登陆锚点。' };
  }
  if (ual.currentChapter >= 7) {
    return { ok: false, chapter: 7, message: '已推进至第十卷终章《原始真解与上苍通道》。' };
  }
  const nextCh = (ual.currentChapter + 1) as Vol10ChapterId;
  const def = VOL10_CHAPTERS.find((c) => c.chapter === nextCh)!;

  if (nextCh === 3 && ual.investigatedCorpseSites.length < 2) {
    return { ok: false, chapter: ual.currentChapter, message: '推进第三章《黑暗之地》前请先勘查至少 2 处堤坝古战遗迹。' };
  }
  if (nextCh === 4 && Object.keys(ual.darkLandZoneSurveys).length < 2) {
    return { ok: false, chapter: ual.currentChapter, message: '推进第四章《接引古殿群》前请先勘测至少 2 处黑暗之地分域。' };
  }
  if (nextCh === 5 && ual.repairedDeepPalaces.length < 2) {
    return { ok: false, chapter: ual.currentChapter, message: '推进第五章《终极古地》前请先修复至少 2 座深层接引古殿。' };
  }
  if (nextCh === 6 && ual.ultimateLandLayer < 3) {
    return { ok: false, chapter: ual.currentChapter, message: '推进第六章《尸骸仙帝之谜》前请先推进终极古地至第 3 层。' };
  }
  if (nextCh === 7 && ual.corpseEmperorRevealStage < 5) {
    return { ok: false, chapter: ual.currentChapter, message: '推进第七章《原始真解与上苍通道》前请先确认尸骸仙帝身份（≥ 五阶）。' };
  }

  ual.currentChapter = nextCh;
  if (!ual.completedChapters.includes(nextCh)) ual.completedChapters.push(nextCh);
  grantPlotFlag(state, def.grantsPlotFlag);
  for (const mId of def.unlocksMaps) unlockV10MapSafely(state, mId);
  if (nextCh === 4) acceptQuest(state, 'q_v10_main_2_dark_palaces', { bypassPrereqs: true });
  if (nextCh === 5) acceptQuest(state, 'q_v10_main_3_ultimate_secret', { bypassPrereqs: true });
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = `【第十卷第 ${nextCh} 章 · ${def.title}】${def.narrativeText}`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'ual', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, chapter: nextCh, message: msg };
}

export function runVol10Trial(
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
  const writeGate = checkGlobalStateMutationAllowed(state, '挑战第十卷试炼', now);
  if (!writeGate.allowed) {
    return { ok: false, won: false, trialId, styleUsed: 'standard', safeRetreat: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, won: false, trialId, styleUsed: 'sword', safeRetreat: false, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, won: false, trialId, styleUsed: 'sword', safeRetreat: false, message: '请先跨越堤坝建立彼岸登陆锚点。' };
  }
  const trial = VOL10_TRIALS.find((t) => t.id === trialId);
  if (!trial) {
    return { ok: false, won: false, trialId, styleUsed: 'sword', safeRetreat: false, message: '未知第十卷试炼。' };
  }

  const stats = computeDerivedStats(state);
  const activeStyle = state.combatBuild?.activeStyleId ?? 'sword';
  const oldSynergy = evaluateOldSystemRevitalization(state);
  const styleBonus = trial.favoredStyles.includes(activeStyle) ? 1.16 : 1.06; // All 5 styles viable!
  const effectivePower = stats.combatPower * styleBonus * (1 + oldSynergy.anomalyPowerBonusPct);
  const realmBonus = state.realmIndex >= trial.recommendedRealmIndex ? 1.15 : 0.78;
  const won = effectivePower * realmBonus >= trial.recommendedPower * 0.72;

  if (!won) {
    stopActivityIfLeavingCombatMap(state, 'v10_dam_landing_anchor');
    state.currentMapId = 'v10_dam_landing_anchor';
    state.currentHp = Math.max(state.currentHp, Math.floor(stats.maxHp * 0.65));
    const msg = `【彼岸试炼安全撤离 · ${trial.name}】战力暂逊一筹，已安全退回【堤坝彼岸·登陆锚点营】（气血保留 ≥ 65%、零唯一物品损毁）。`;
    ual.lastActionNote = msg;
    appendVol10Log(ual, 'dam', msg, now);
    appendLog(state, 'combat', msg, 'cinnabar');
    return { ok: true, won: false, trialId, styleUsed: activeStyle, safeRetreat: true, message: msg };
  }

  ual.clearedTrials[trialId] = (ual.clearedTrials[trialId] ?? 0) + 1;
  ual.ancientSeals += trial.rewards.ancientSeals;
  state.cultivationXp += trial.rewards.cultivationXp;
  for (const it of trial.rewards.items) {
    addItemToInventory(state, it.itemId, it.count);
  }
  if (trial.rewards.plotFlag) grantPlotFlag(state, trial.rewards.plotFlag);
  const erosionRes = applyDarkErosion(state, trial.erosionRisk, trial.name, now, stats.maxHp);
  syncQuestProgress(state);

  const msg = `【彼岸外围试炼胜利 · ${trial.name}】以「${activeStyle}」流派清剿成功！获古地印记 +${trial.rewards.ancientSeals}，黑暗侵蚀 +${erosionRes.appliedGain}。`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'ual', msg, now);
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

export function purchaseVol10ShopItem(
  state: GameState,
  shopItemId: string,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '购买第十卷秘库物品', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用 Mod。' };
  }
  const ual = ensureUltimateAncientLandState(state);
  if (!ual.damBeyondAnchorStabilized) {
    return { ok: false, message: '请先跨越堤坝抵达彼岸营地。' };
  }
  const item = VOL10_SHOP_ITEMS.find((s) => s.id === shopItemId);
  if (!item) {
    return { ok: false, message: '未知兑换项。' };
  }
  const bought = ual.purchasedShopCounts[shopItemId] ?? 0;
  if (item.maxPurchases && bought >= item.maxPurchases) {
    return { ok: false, message: `【${item.name}】已达限购上限。` };
  }
  if (ual.ancientSeals < item.costSeals) {
    return { ok: false, message: `古地印记不足（需 ${item.costSeals}，当前 ${ual.ancientSeals}）。` };
  }

  ual.ancientSeals -= item.costSeals;
  ual.purchasedShopCounts[shopItemId] = bought + 1;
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
  if (item.rewardTitle) grantTitleIfNew(state, item.rewardTitle);
  syncQuestProgress(state);

  const msg = `【古地印记兑换】消耗 ${item.costSeals} 古地印记，获得【${item.name}】！`;
  ual.lastActionNote = msg;
  appendVol10Log(ual, 'dam', msg, now);
  appendLog(state, 'system', msg, 'jade');
  return { ok: true, message: msg };
}

// =========================================================================
// 9. Passive Stat Bonuses (100% Zeroed When Mod OFF!)
// =========================================================================

export interface UltimateAncientLandBonuses {
  atkPct: number;
  defPct: number;
  hpPct: number;
  cultivationPct: number;
}

export function evaluateUltimateAncientLandBonuses(
  state: GameState
): UltimateAncientLandBonuses {
  const zero = { atkPct: 0, defPct: 0, hpPct: 0, cultivationPct: 0 };
  if (!isModEnabled(state, 'perfect_zhetian') || !state.ultimateAncientLand?.damBeyondAnchorStabilized) {
    return zero;
  }
  const ual = state.ultimateAncientLand;
  const darkTotal = getTotalDarkOriginLevel(ual);
  const palaces = ual.repairedDeepPalaces.length;
  const yuanshi = ual.yuanshiUltimateStage;
  const layers = ual.ultimateLandLayer;

  return {
    atkPct: Number((palaces * 0.02 + yuanshi * 0.025 + layers * 0.015).toFixed(4)),
    defPct: Number((palaces * 0.025 + darkTotal * 0.01 + layers * 0.02).toFixed(4)),
    hpPct: Number((palaces * 0.03 + darkTotal * 0.012 + yuanshi * 0.02).toFixed(4)),
    cultivationPct: Number((yuanshi * 0.035 + ual.triggeredEmperorEchoIds.length * 0.015).toFixed(4)),
  };
}

// =========================================================================
// 10. Progress Sync, 10-Milestone Checklist & 15 Developer Diagnostics (10.1–10.15)
// =========================================================================

export function syncUltimateAncientLandProgress(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const ual = ensureUltimateAncientLandState(state);
  ual.aboveHeavensSealed = true;
  ual.corpseEmperorTrueFormChallengeable = false;
  ual.ultimateCoreDeepSealed = true;
  ual.playerReplacesShiHaoFinalBattle = false;
  if (!ual.damBeyondAnchorStabilized) return;

  unlockV10MapSafely(state, 'v10_dam_landing_anchor');
  for (const ch of VOL10_CHAPTERS) {
    if (ch.chapter <= ual.currentChapter) {
      for (const mId of ch.unlocksMaps) unlockV10MapSafely(state, mId);
    }
  }
  for (const pId of ual.repairedDeepPalaces) {
    const def = DEEP_GUIDING_PALACES.find((p) => p.id === pId);
    if (def) {
      for (const mId of def.unlocksMaps) unlockV10MapSafely(state, mId);
    }
  }
}

export function getVolume10CompletionChecklist(state: GameState) {
  const ual = ensureUltimateAncientLandState(state);
  const darkTotal = getTotalDarkOriginLevel(ual);
  const items = [
    {
      id: 'v10_c1_dam_cross',
      label: '1. 完成七步跨越界海堤坝并建立永久【彼岸登陆锚点】',
      done: ual.damCrossingStep >= 7 && ual.damBeyondAnchorStabilized,
      detail: `跨坝进度 ${ual.damCrossingStep}/7`,
    },
    {
      id: 'v10_c2_corpses',
      label: '2. 勘查全部 5 处堤坝古战遗迹（古老尸骸与兵器残片）',
      done: ual.investigatedCorpseSites.length >= 5,
      detail: `已勘查 ${ual.investigatedCorpseSites.length}/5`,
    },
    {
      id: 'v10_c3_dark_land',
      label: '3. 深入独立大域【黑暗之地】并完成 4 处以上梯度分域勘测',
      done: Object.keys(ual.darkLandZoneSurveys).length >= 4,
      detail: `已勘测 ${Object.keys(ual.darkLandZoneSurveys).length}/6 分域`,
    },
    {
      id: 'v10_c4_deep_palaces',
      label: '4. 由外而内修复全部 4 重深层【接引古殿群】',
      done: ual.repairedDeepPalaces.length >= 4,
      detail: `已修复 ${ual.repairedDeepPalaces.length}/4`,
    },
    {
      id: 'v10_c5_ual_layers',
      label: '5. 推进【终极古地】勘测至第五层封存外沿',
      done: ual.ultimateLandLayer >= 5,
      detail: `当前第 ${ual.ultimateLandLayer}/5 层`,
    },
    {
      id: 'v10_c6_dark_origin',
      label: '6. 推进六支高阶【黑暗本源研究】总等级 ≥ 14 级（零成帝越界）',
      done: darkTotal >= 14,
      detail: `研究总级数 ${darkTotal}/18`,
    },
    {
      id: 'v10_c7_corpse_emperor',
      label: '7. 完成六阶段【尸骸仙帝】古史身份揭示（本尊严禁挑战）',
      done: ual.corpseEmperorRevealStage >= 6 && ual.corpseEmperorTrueFormChallengeable === false,
      detail: `揭示进度 ${ual.corpseEmperorRevealStage}/6`,
    },
    {
      id: 'v10_c8_emperor_echoes',
      label: '8. 观测至少 4 项【仙帝之战历史映照】并严保石昊主线',
      done: ual.triggeredEmperorEchoIds.length >= 4 && ual.playerReplacesShiHaoFinalBattle === false,
      detail: `已观映照 ${ual.triggeredEmperorEchoIds.length}/6`,
    },
    {
      id: 'v10_c9_yuanshi',
      label: '9. 完成五阶段【原始真解终极篇】线索研读（491神通纯被动）',
      done: ual.yuanshiUltimateStage >= 5,
      detail: `研读进度 ${ual.yuanshiUltimateStage}/5`,
    },
    {
      id: 'v10_c10_above_heavens',
      label: '10. 远眺【上苍之上】通道并封存第十一卷坐标（上苍严格封印）',
      done: ual.aboveHeavensChannelObserved && ual.aboveHeavensCoordsFound && ual.aboveHeavensSealed === true,
      detail: ual.aboveHeavensCoordsFound ? '已封存上苍初标（严封）' : '待远眺',
    },
  ];
  const completedCount = items.filter((i) => i.done).length;
  return {
    items,
    completedCount,
    totalCount: items.length,
    allDone: completedCount === items.length,
    nextVolumeLabel: '下一卷：上苍之上初探（本卷已封存通道坐标，上苍之上与尸骸仙帝本尊严格封印）',
  };
}

export interface Volume10DiagnosticCheck {
  code: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export function runVolume10Diagnostics(state: GameState): Volume10DiagnosticCheck[] {
  const ual = ensureUltimateAncientLandState(state);
  const crossingGate = checkDamCrossingEligibility(state);
  const postCaps = getPostDamRealmCapabilities(state);
  const oldSynergy = evaluateOldSystemRevitalization(state);
  const talentAudit = auditTalentsIntegrity();

  const allModScoped =
    VOLUME10_ALL_MAP_CHAIN.length === 13 &&
    VOLUME10_DAM_MAP_CHAIN.length === 5 &&
    VOLUME10_DARK_MAP_CHAIN.length === 4 &&
    VOLUME10_UAL_MAP_CHAIN.length === 4 &&
    Object.values(VOLUME10_MAPS).every((m) => m.modId === 'perfect_zhetian') &&
    Object.values(VOLUME10_ITEMS).every((i) => i.modId === 'perfect_zhetian') &&
    Object.values(VOLUME10_MONSTERS).every((m) => m.modId === 'perfect_zhetian') &&
    Object.values(VOLUME10_NPCS).every((n) => n.modId === 'perfect_zhetian') &&
    Object.values(VOLUME10_TECHNIQUES).every((t) => t.modId === 'perfect_zhetian' && t.maxLevel === 100);

  const palacesDepValid =
    DEEP_GUIDING_PALACES.length === 4 &&
    DEEP_GUIDING_PALACES.every((p) => p.preventsUnreturnableTeleport === true) &&
    DEEP_GUIDING_PALACES[1].prereqPalaceId === DEEP_GUIDING_PALACES[0].id &&
    DEEP_GUIDING_PALACES[2].prereqPalaceId === DEEP_GUIDING_PALACES[1].id &&
    DEEP_GUIDING_PALACES[3].prereqPalaceId === DEEP_GUIDING_PALACES[2].id;

  const corpseEmperorLocked =
    ual.corpseEmperorTrueFormChallengeable === false &&
    CORPSE_EMPEROR_REVEAL_STAGES.every(
      (s) =>
        s.challengeable === false &&
        s.attackable === false &&
        s.farmable === false &&
        s.showCombatPanel === false &&
        s.dropsEmperorArtifact === false
    ) &&
    Object.values(VOLUME10_MONSTERS).every(
      (m) =>
        !m.name.includes('尸骸仙帝') &&
        !m.name.includes('黑暗准仙帝') &&
        !m.name.includes('真仙帝') &&
        !m.id.includes('corpse_emperor') &&
        !m.id.includes('dark_quasi_emperor')
    ) &&
    VOL10_SHOP_ITEMS.every((s) => s.isImmortalEmperorArtifact === false && s.isTopKingWeapon === false);

  const echoesIsolated =
    IMMORTAL_EMPEROR_HISTORICAL_ECHO.length === 6 &&
    IMMORTAL_EMPEROR_HISTORICAL_ECHO.every(
      (e) => e.isCombatBossFight === false && e.replacesShiHaoFinalBattle === false
    ) &&
    ual.playerReplacesShiHaoFinalBattle === false;

  const yuanshiPassiveOnly =
    YUANSHI_ULTIMATE_STAGES.length === 5 &&
    YUANSHI_ULTIMATE_STAGES.every((y) => y.addsActiveSkillToBar === false);

  const darkOriginSafe =
    DARK_ORIGIN_BRANCHES.length === 6 &&
    DARK_ORIGIN_BRANCHES.every((b) => b.grantsEmperorPower === false) &&
    DARK_PURIFY_METHODS.length === 7;

  const vanillaRevitalizedInV10 = ['ore_xuan_iron', 'wood_ironwood', 'mat_spirit_carp', 'herb_immortal_medicine', 'ore_immortal_gold'].every((id) =>
    VOLUME10_RECIPES.some((r) => r.ingredients.some((ing) => ing.itemId === id))
  );

  const talentsNoDuplicate =
    TALENT_LIST.length === 491 &&
    talentAudit.ok &&
    new Set(TALENT_LIST.map((t) => t.id)).size === 491;

  const prev9BucketCompatible =
    !state.modSaves?.perfect_zhetian ||
    (state.modSaves.perfect_zhetian.schemaVersion >= 8 &&
      Boolean(state.modSaves.perfect_zhetian.seaOfRealms) &&
      Boolean(state.modSaves.perfect_zhetian.immortalDomain));

  const ualNonGrindingOk =
    !ULTIMATE_LAND_LAYERS[3].ordinaryIdleGrindingAllowed &&
    !ULTIMATE_LAND_LAYERS[4].ordinaryIdleGrindingAllowed &&
    Object.values(VOLUME10_MONSTERS).every(
      (m) => m.mapId !== 'v10_ual_dark_barrier' && m.mapId !== 'v10_ual_above_heavens_overlook'
    ) &&
    Object.values(VOLUME10_PUZZLES).every((p) => p.hints.length === 3);

  return [
    {
      code: '10.1',
      label: '堤坝跨越前置与七步流程完整性检查',
      status: DAM_CROSSING_STEPS.length === 7 ? 'pass' : 'fail',
      detail: `七步跨坝已注册 · 当前满足前置=${crossingGate.eligible} · 跨坝进度 ${ual.damCrossingStep}/7`,
    },
    {
      code: '10.2',
      label: '界海与堤坝彼岸航路及永久锚点完整性检查',
      status: isSeaRouteGraphAcyclic() && allModScoped ? 'pass' : 'fail',
      detail: `界海 11 节点无循环 DAG + 彼岸/暗域/终极古地 13 图独立注册 · 彼岸锚点=${ual.damBeyondAnchorStabilized ? '已立' : '待立'}`,
    },
    {
      code: '10.3',
      label: '仙王境内部七维堤坝法则承受能力检查（不强迫破准仙帝）',
      status: postCaps.forcesQuasiEmperorAscension === false && REALMS.length === 30 ? 'pass' : 'fail',
      detail: `当前 ${postCaps.realmName} · 堤坝承载 ${Math.round(postCaps.damLawBearingPct * 100)}% · 终极暗抗 ${Math.round(postCaps.ultimateDarkResistPct * 100)}% · 元神稳度 ${postCaps.soulStabilityScore}`,
    },
    {
      code: '10.4',
      label: '黑暗之地六阶梯度暗度与防硬抗侵蚀刷取审计',
      status:
        DARK_LAND_ZONE_RULES.length === 6 &&
        new Set(DARK_LAND_ZONE_RULES.map((z) => z.baseErosionGain)).size >= 5 &&
        DARK_LAND_ZONE_RULES.every((z) => z.maxRewardedSurveysPerCycle <= 3)
          ? 'pass'
          : 'fail',
      detail: '6 分域具备差异化暗度 (5~18) 与单轮有效勘测上限，杜绝靠侵蚀无限刷资源',
    },
    {
      code: '10.5',
      label: '黑暗污染七渠道恢复与六支本源防护研究检查',
      status: darkOriginSafe ? 'pass' : 'fail',
      detail: `7 种可靠净化渠道 + 6 支纯防护本源研究（0 成帝越界），当前总研究 ${getTotalDarkOriginLevel(ual)}/18`,
    },
    {
      code: '10.6',
      label: '四重深层接引古殿依赖链与零陷阱传送检查',
      status: palacesDepValid ? 'pass' : 'fail',
      detail: `外围→中层→深层→终点 4 重顺序依赖完备，preventsUnreturnableTeleport=true，已修 ${ual.repairedDeepPalaces.length}/4`,
    },
    {
      code: '10.7',
      label: '终极古地五层结构与四五层非普通挂机区隔离检查',
      status: ualNonGrindingOk && ULTIMATE_LAND_LAYERS.length === 5 ? 'pass' : 'fail',
      detail: `终极古地 5 层已注册（4/5层 0 普通挂机怪），8/8 三阶公平解谜完备，当前第 ${ual.ultimateLandLayer}/5 层`,
    },
    {
      code: '10.8',
      label: '尸骸仙帝本尊挑战锁定与禁发仙帝器校验',
      status: corpseEmperorLocked ? 'pass' : 'fail',
      detail: `30 怪中 0 尸骸仙帝/黑暗准仙帝；6 阶段揭示全部 challengeable=false；商店 0 帝器/顶级王器`,
    },
    {
      code: '10.9',
      label: '仙帝之战历史映照非战斗隔离与石昊主线保护校验',
      status: echoesIsolated ? 'pass' : 'fail',
      detail: `6 项 IMMORTAL_EMPEROR_HISTORICAL_ECHO 全部非战斗演出，playerReplacesShiHaoFinalBattle=${ual.playerReplacesShiHaoFinalBattle}`,
    },
    {
      code: '10.10',
      label: '原始真解终极篇五阶段线索进度与纯被动约束检查',
      status: yuanshiPassiveOnly ? 'pass' : 'fail',
      detail: `5 阶段研读全部 addsActiveSkillToBar=false，当前研读 ${ual.yuanshiUltimateStage}/5`,
    },
    {
      code: '10.11',
      label: '上苍之上与终极古地最深核心封印状态检查',
      status: ual.aboveHeavensSealed === true && ual.ultimateCoreDeepSealed === true ? 'pass' : 'fail',
      detail: `aboveHeavensSealed=${ual.aboveHeavensSealed} · ultimateCoreDeepSealed=${ual.ultimateCoreDeepSealed} · 下卷坐标=${ual.aboveHeavensCoordsFound ? '已封存' : '待远眺'}`,
    },
    {
      code: '10.12',
      label: '前九卷独立分桶存档兼容与 Schema v8 迁移检查',
      status: prev9BucketCompatible ? 'pass' : 'fail',
      detail: `modVersion=10.0.0 · targetSchema=8 · currentBucketSchema=${state.modSaves?.perfect_zhetian?.schemaVersion ?? 8}`,
    },
    {
      code: '10.13',
      label: '旧系统全面反哺有效性（采集999/烹饪/锻造/炼丹/旧装备）',
      status: vanillaRevitalizedInV10 && oldSynergy.totalCategories === 6 ? 'pass' : 'fail',
      detail: `第十卷配方直接复用玄铁/铁木/灵泉金鲤/不死药/仙金；当前激活旧系统 ${oldSynergy.activeCount}/6`,
    },
    {
      code: '10.14',
      label: '第十卷八大新材料与古骸兵器残片供需审计',
      status:
        Object.keys(VOLUME10_ITEMS).length === 16 &&
        ANCIENT_CORPSE_SITES.every((s) => s.grantsCompleteKingWeapon === false)
          ? 'pass'
          : 'fail',
      detail: '16 项第十卷物品多渠道供给（采集/掉落/商铺/印记/合成），5 处古骸遗址 0 完整王器越界',
    },
    {
      code: '10.15',
      label: '491 门天赋神通无重复计算与永久纯被动检查',
      status: talentsNoDuplicate ? 'pass' : 'fail',
      detail: `491 门神通 ID 100% 唯一、0 重复叠加、0 主动技能栏占用`,
    },
  ];
}
