import {
  ANLAN_REVEAL_STAGES,
  EXOTIC_ARTIFACT_SECRET_STAGES,
  EXOTIC_CLAN_ARCHIVES,
  EXOTIC_DUAL_ROUTE_OPS,
  EXOTIC_EXCHANGE_ITEMS,
  EXOTIC_IDENTITY_META,
  EXOTIC_MANIFESTATION_LAYERS,
  EXOTIC_SOCIAL_HIERARCHY,
  IMPERIAL_ARCHIVE_OUTER_DOSSIERS,
  ROYAL_ANCESTRAL_SITES,
  SKY_ABYSS_CROSSING_STEPS,
  YUTUO_REVEAL_STAGES,
} from '../data/exoticRealmSystemsData';
import {
  VOLUME6_MAP_CHAIN,
  VOLUME6_MAPS,
  VOLUME6_TECHNIQUES,
} from '../data/exoticRealmWorldData';
import { ITEMS } from '../data/items';
import {
  CombatStyleId,
  ExoticApproachMode,
  ExoticIdentityStatus,
  ExoticManifestationLayerId,
  ExoticRealmState,
  GameState,
} from '../types';
import { ensureCombatBuildState } from './combatBuildSystem';
import { stopActivityIfLeavingCombatMap } from './combatSystem';
import { AuraPressureEncounter } from './historicalClueSystem';
import {
  addItemToInventory,
  getItemCount,
  removeItemFromInventory,
} from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { acceptQuest, appendLog, syncQuestProgress, syncUnlockedMaps } from './questSystem';
import { computeDerivedStats } from './statsSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

// =========================================================================
// 1. State Lifecycle & Identity Status Helper
// =========================================================================

export function getIdentityStatusFromAlert(
  alertLevel: number,
  hasTemporaryPassSeal: boolean
): ExoticIdentityStatus {
  const clamped = Math.max(0, Math.min(100, Math.round(alertLevel)));
  if (clamped >= 80) return 'exposed';
  if (clamped >= 55) return 'high_risk';
  if (clamped >= 25) return 'suspected';
  return hasTemporaryPassSeal ? 'temporary_pass' : 'unknown';
}

export function createInitialExoticRealmState(): ExoticRealmState {
  return {
    enteredAt: null,
    skyAbyssStep: 0,
    channelStability: 10,
    stablePassageUnlocked: false,
    crossingsCompleted: 0,
    identityStatus: 'unknown',
    alertLevel: 0,
    hasTemporaryPassSeal: false,
    exoticMarks: 0,
    totalMarksEarned: 0,
    anlanRevealStage: 0,
    yutuoRevealStage: 0,
    observedKingImprints: [],
    royalAncestralSitesExplored: [],
    imperialArchiveDossiersExplored: [],
    artifactSecretStage: 0,
    opRecords: {},
    purchasedExchangeCounts: {},
    tenFiendExoticClues: [],
    volume7PreludeUnlocked: false,
  };
}

export function cloneExoticRealmState(src?: ExoticRealmState): ExoticRealmState {
  const base = createInitialExoticRealmState();
  if (!src) return base;
  const alertLevel =
    typeof src.alertLevel === 'number'
      ? Math.max(0, Math.min(100, Math.round(src.alertLevel)))
      : 0;
  const hasTemporaryPassSeal = Boolean(src.hasTemporaryPassSeal);
  return JSON.parse(
    JSON.stringify({
      ...base,
      ...src,
      channelStability:
        typeof src.channelStability === 'number'
          ? Math.max(0, Math.min(100, Math.round(src.channelStability)))
          : base.channelStability,
      alertLevel,
      hasTemporaryPassSeal,
      identityStatus: getIdentityStatusFromAlert(alertLevel, hasTemporaryPassSeal),
      observedKingImprints: Array.isArray(src.observedKingImprints)
        ? src.observedKingImprints
        : [],
      royalAncestralSitesExplored: Array.isArray(src.royalAncestralSitesExplored)
        ? src.royalAncestralSitesExplored
        : [],
      imperialArchiveDossiersExplored: Array.isArray(src.imperialArchiveDossiersExplored)
        ? src.imperialArchiveDossiersExplored
        : [],
      opRecords: src.opRecords ?? {},
      purchasedExchangeCounts: src.purchasedExchangeCounts ?? {},
      tenFiendExoticClues: Array.isArray(src.tenFiendExoticClues)
        ? src.tenFiendExoticClues
        : [],
    })
  );
}

export function ensureExoticRealmState(state: GameState): ExoticRealmState {
  if (!state.exoticRealm) {
    state.exoticRealm = createInitialExoticRealmState();
  }
  state.exoticRealm.identityStatus = getIdentityStatusFromAlert(
    state.exoticRealm.alertLevel,
    state.exoticRealm.hasTemporaryPassSeal
  );
  return state.exoticRealm;
}

function learnVolume6Technique(state: GameState, techId: string): boolean {
  if (!VOLUME6_TECHNIQUES[techId]) return false;
  if (!state.techniques[techId]) {
    state.techniques[techId] = {
      id: techId,
      level: 1,
      proficiency: 0,
      equipped: false,
    };
  }
  if (!state.codex.techniques.includes(techId)) {
    state.codex.techniques.push(techId);
  }
  return true;
}

function grantTitleIfNew(state: GameState, title?: string): void {
  if (!title) return;
  const build = ensureCombatBuildState(state);
  if (!build.unlockedTitles.includes(title)) {
    build.unlockedTitles.push(title);
  }
}

function unlockMapSafely(state: GameState, mapId: string): void {
  if (!VOLUME6_MAPS[mapId]) return;
  if (!state.unlockedMaps.includes(mapId)) {
    state.unlockedMaps.push(mapId);
  }
  if (state.exploration && !state.exploration.discoveredMaps.includes(mapId)) {
    state.exploration.discoveredMaps.push(mapId);
  }
}

// =========================================================================
// 2. Entry Check & Chapter 1: Crossing the Sky Abyss (跨越天渊)
// =========================================================================

export interface ExoticRealmEntryCheck {
  eligible: boolean;
  checks: { label: string; met: boolean; detail: string }[];
}

export function checkExoticRealmEntry(state: GameState): ExoticRealmEntryCheck {
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const flags = new Set(state.lore?.plotFlags ?? []);
  const realmOk = state.realmIndex >= 21;
  const vol5Ready =
    flags.has('flag_v6_exotic_realm_unlocked') ||
    flags.has('flag_v5_exotic_history_clue') ||
    Boolean(state.nineHeavens?.volume6GatewayUnlocked) ||
    Boolean(state.nineHeavens?.imperialPassQualified);

  const checks = [
    {
      label: '《完美世界 × 遮天》独立 Mod 已启用',
      met: modActive,
      detail: modActive ? '已启用' : '请先在系统设置中启用扩展 Mod',
    },
    {
      label: '修为境界达大乘期·中期及以上',
      met: realmOk,
      detail: realmOk ? '已达标' : '需突破至大乘期·中期（realmIndex ≥ 21）',
    },
    {
      label: '第五卷已抵达帝关并获取异域/天渊历史线索',
      met: vol5Ready,
      detail: vol5Ready
        ? '已具备跨越天渊探索前置资格'
        : '请先在第五卷取得帝关正式通行资格或探索原始帝城古史线索',
    },
  ];

  return {
    eligible: checks.every((c) => c.met),
    checks,
  };
}

export function enterExoticRealmPrelude(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入异域前哨', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const check = checkExoticRealmEntry(state);
  if (!check.eligible) {
    const missing = check.checks.find((c) => !c.met);
    return { ok: false, message: `尚未满足第六卷开启条件：${missing?.detail ?? '条件不足'}` };
  }

  const er = ensureExoticRealmState(state);
  if (!er.enteredAt) {
    er.enteredAt = now;
  }
  grantPlotFlag(state, 'flag_v6_entered');

  // Only unlock Sky Abyss Rift first — Exotic Border MUST be earned via 7-step crossing!
  unlockMapSafely(state, 'v6_sky_abyss_rift');

  if (!state.quests['q_v6_main_1_sky_abyss']) {
    acceptQuest(state, 'q_v6_main_1_sky_abyss', { bypassPrereqs: true });
  }

  syncExoticRealmProgress(state);
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg =
    '第六卷《异域·不朽王族》序幕开启！【天渊·跨界古裂隙】已开放勘察——请依次完成跨越天渊七步跨界筹备，切勿盲目横渡。';
  er.lastActionNote = msg;
  appendLog(state, 'realm', msg, 'rare');
  return { ok: true, message: msg };
}

export interface SkyAbyssMetrics {
  channelStability: number;
  spatialInstability: number;
  lawPressurePct: number;
  auraInterferencePct: number;
  crossingCopperCost: number;
  twoWayReady: boolean;
  stabilityTierLabel: string;
}

export function getSkyAbyssMetrics(state: GameState): SkyAbyssMetrics {
  const er = ensureExoticRealmState(state);
  const stability = Math.max(0, Math.min(100, er.channelStability));
  const spatialInstability = Math.max(5, 100 - stability);
  const lawPressurePct = Math.max(4, Math.round(spatialInstability * 0.45));
  const auraInterferencePct = Math.max(3, Math.round(spatialInstability * 0.35));
  const crossingCopperCost = Math.max(100000, spatialInstability * 18000);
  const stabilityTierLabel =
    stability >= 80
      ? '稳定星桥（低法则压迫）'
      : stability >= 50
        ? '可控暗道（中等空间波动）'
        : '剧烈乱流（高法则压迫）';
  return {
    channelStability: stability,
    spatialInstability,
    lawPressurePct,
    auraInterferencePct,
    crossingCopperCost,
    twoWayReady: er.stablePassageUnlocked,
    stabilityTierLabel,
  };
}

/**
 * Advances Chapter 1 Sky Abyss 7-step cross-border expedition strictly in order (1 -> 7).
 * NEVER lets the player cross by clicking a single button without investigation, puzzle & preparation.
 */
export function advanceSkyAbyssStep(
  state: GameState
): { ok: boolean; step: number; message: string; unlockedExoticBorder?: boolean } {
  const writeGate = checkGlobalStateMutationAllowed(state, '横渡天渊');
  if (!writeGate.allowed) {
    return { ok: false, step: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, step: 0, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const er = ensureExoticRealmState(state);
  if (!er.enteredAt) {
    return { ok: false, step: 0, message: '请先开启第六卷《异域·不朽王族》天渊勘察。' };
  }
  if (er.skyAbyssStep >= 7) {
    return {
      ok: true,
      step: 7,
      message: '跨越天渊七步工序已全部圆满完成，两界稳定双向通道畅通无阻！',
    };
  }

  const nextNum = (er.skyAbyssStep + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
  const stepDef = SKY_ABYSS_CROSSING_STEPS.find((s) => s.step === nextNum);
  if (!stepDef) {
    return { ok: false, step: er.skyAbyssStep, message: '未找到下一天渊步骤定义。' };
  }

  // Validate required puzzles
  for (const puzId of stepDef.requiredPuzzles ?? []) {
    if (!state.exploration?.puzzles?.[puzId]?.solved) {
      return {
        ok: false,
        step: er.skyAbyssStep,
        message: `步骤【${stepDef.title}】需先在【古迹探索 · 天渊·跨界古裂隙】破解多阶段谜题【天渊古裂隙 · 古代封印阵纹三阶解析】！`,
      };
    }
  }

  // Validate required items
  for (const req of stepDef.requiredItems ?? []) {
    const owned = getItemCount(state, req.itemId);
    if (owned < req.count) {
      const name = ITEMS[req.itemId]?.name ?? req.itemId;
      return {
        ok: false,
        step: er.skyAbyssStep,
        message: `步骤【${stepDef.title}】缺少材料：【${name}】×${req.count}（当前 ${owned}，可通过天渊采掘/战斗/解谜/司徒星澜商铺稳定获取）。`,
      };
    }
  }

  // Consume required items
  for (const req of stepDef.requiredItems ?? []) {
    removeItemFromInventory(state, req.itemId, req.count);
  }

  er.skyAbyssStep = nextNum;
  er.channelStability = Math.min(100, er.channelStability + stepDef.stabilityGain);
  grantPlotFlag(state, stepDef.grantsPlotFlag);
  state.cultivationXp += 35000000 + nextNum * 12000000;
  er.exoticMarks += 20;
  er.totalMarksEarned += 20;

  if (nextNum === 6) {
    er.hasTemporaryPassSeal = true;
    er.identityStatus = getIdentityStatusFromAlert(er.alertLevel, true);
  }

  let unlockedExoticBorder = false;
  if (nextNum === 7) {
    er.stablePassageUnlocked = true;
    er.crossingsCompleted += 1;
    unlockedExoticBorder = true;

    // Unlock Chapter 2 & Chapter 3 outer maps — while preserving 100% of Volumes 1-5 maps!
    for (const mapId of [
      'v6_exotic_border_wastes',
      'v6_vassal_settlement',
      'v6_exotic_ancient_battlefield',
      'v6_immortal_vein_mountains',
      'v6_royal_outer_domain',
    ]) {
      unlockMapSafely(state, mapId);
    }

    if (!state.quests['q_v6_main_2_exotic_society'] && state.quests['q_v6_main_1_sky_abyss']?.status === 'claimed') {
      acceptQuest(state, 'q_v6_main_2_exotic_society', { bypassPrereqs: true });
    }
  }

  syncExoticRealmProgress(state);
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = `完成跨越天渊【${stepDef.title}】！通道稳定度 ${er.channelStability}%：${stepDef.narrativeText}`;
  er.lastActionNote = msg;
  appendLog(state, 'realm', msg, nextNum === 7 ? 'rare' : 'gold');
  return { ok: true, step: nextNum, message: msg, unlockedExoticBorder };
}

export function stabilizeSkyAbyssChannel(
  state: GameState
): { ok: boolean; channelStability: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '稳固天渊通道');
  if (!writeGate.allowed) {
    return { ok: false, channelStability: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, channelStability: 0, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const er = ensureExoticRealmState(state);
  if (!er.enteredAt) {
    return { ok: false, channelStability: er.channelStability, message: '请先开启第六卷天渊探索。' };
  }
  if (er.channelStability >= 100) {
    return { ok: true, channelStability: 100, message: '跨界通道稳定度已达 100%，空间乱流处于最低水平。' };
  }

  let usedLabel = '';
  let gain = 0;
  if (getItemCount(state, 'item_v6_channel_stabilizer') >= 1) {
    removeItemFromInventory(state, 'item_v6_channel_stabilizer', 1);
    usedLabel = '跨界通道稳固盘 ×1';
    gain = 28;
  } else if (getItemCount(state, 'mat_v6_barrier_crystal') >= 1) {
    removeItemFromInventory(state, 'mat_v6_barrier_crystal', 1);
    usedLabel = '界壁残晶 ×1';
    gain = 14;
  } else {
    return {
      ok: false,
      channelStability: er.channelStability,
      message: '稳固通道需消耗【跨界通道稳固盘 ×1】或【界壁残晶 ×1】。',
    };
  }

  er.channelStability = Math.min(100, er.channelStability + gain);
  const msg = `注入【${usedLabel}】稳固天渊暗道，通道稳定度提升至 ${er.channelStability}%！`;
  er.lastActionNote = msg;
  appendLog(state, 'skill', msg, 'jade');
  return { ok: true, channelStability: er.channelStability, message: msg };
}

/**
 * Two-way crossing between Nine Heavens (Imperial Pass) and Exotic Realm (Border / Vassal Hub).
 * Preserves ALL Volumes 1-5 maps and NEVER softlocks even when copper is low!
 */
export function travelAcrossSkyAbyss(
  state: GameState,
  destination: 'nine_heavens' | 'exotic_border' | 'vassal_settlement'
): { ok: boolean; targetMapId: string; message: string; costPaid: number } {
  const writeGate = checkGlobalStateMutationAllowed(state, '穿越天渊传送');
  if (!writeGate.allowed) {
    return { ok: false, targetMapId: state.currentMapId, message: writeGate.reason ?? '当前存档已进入全局只读状态。', costPaid: 0 };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, targetMapId: state.currentMapId, message: '请先启用《完美世界 × 遮天》独立 Mod。', costPaid: 0 };
  }
  const er = ensureExoticRealmState(state);
  if (!er.stablePassageUnlocked) {
    return {
      ok: false,
      targetMapId: state.currentMapId,
      message: '天渊双向跨界通道尚未打通！请先完成跨越天渊全部七步工序。',
      costPaid: 0,
    };
  }

  const metrics = getSkyAbyssMetrics(state);
  let targetMapId = 'v6_exotic_border_wastes';
  if (destination === 'nine_heavens') {
    targetMapId = state.unlockedMaps.includes('v5_imperial_pass_citadel')
      ? 'v5_imperial_pass_citadel'
      : 'v6_sky_abyss_rift';
  } else if (destination === 'vassal_settlement') {
    targetMapId = 'v6_vassal_settlement';
    unlockMapSafely(state, 'v6_vassal_settlement');
  } else {
    targetMapId = 'v6_exotic_border_wastes';
    unlockMapSafely(state, 'v6_exotic_border_wastes');
  }

  // Pay crossing maintenance cost if affordable; emergency free passage guarantees ZERO softlock!
  let costPaid = 0;
  let emergencyNote = '';
  if (state.copper >= metrics.crossingCopperCost) {
    state.copper -= metrics.crossingCopperCost;
    costPaid = metrics.crossingCopperCost;
  } else {
    emergencyNote = '（铜钱不足，司徒星澜启动帝关应急星辉免耗放行，绝不滞留异域）';
  }

  er.channelStability = Math.max(40, er.channelStability - 3);
  er.crossingsCompleted += 1;
  stopActivityIfLeavingCombatMap(state, targetMapId);
  state.currentMapId = targetMapId;

  const destLabel =
    destination === 'nine_heavens'
      ? '九天十地·帝关（回归本界，前五卷全部地图完整可访问）'
      : destination === 'vassal_settlement'
        ? '异域·黑砂集（附庸族群安全聚落）'
        : '异域·边境荒原';

  const msg = `穿行天渊星辉光桥，顺利抵达【${destLabel}】！当前通道稳定度 ${er.channelStability}%，法则压力 ${metrics.lawPressurePct}%。${emergencyNote}`;
  er.lastActionNote = msg;
  appendLog(state, 'realm', msg, 'jade');
  return { ok: true, targetMapId, message: msg, costPaid };
}

// =========================================================================
// 3. Identity & Alert System + Dual-Route Gameplay (Stealth vs Frontal)
// =========================================================================

export function reduceExoticAlert(
  state: GameState,
  method: 'retreat_sky_abyss' | 'hide_vassal_settlement' | 'vassal_commission'
): { ok: boolean; alertLevel: number; identityStatus: ExoticIdentityStatus; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '平抑异域警戒值');
  if (!writeGate.allowed) {
    return { ok: false, alertLevel: state.exoticRealm?.alertLevel ?? 0, identityStatus: 'unknown', message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      alertLevel: 0,
      identityStatus: 'unknown',
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
    };
  }
  const er = ensureExoticRealmState(state);
  if (!er.stablePassageUnlocked) {
    return {
      ok: false,
      alertLevel: er.alertLevel,
      identityStatus: er.identityStatus,
      message: '尚未跨越天渊踏入异域，当前无需降警戒。',
    };
  }

  let delta = 0;
  let detail = '';
  if (method === 'retreat_sky_abyss') {
    delta = -35;
    stopActivityIfLeavingCombatMap(state, 'v6_sky_abyss_rift');
    state.currentMapId = 'v6_sky_abyss_rift';
    detail = '暂避天渊跨界古裂隙避开异域巡卫追查，警戒值大幅下降 35 点！';
  } else if (method === 'hide_vassal_settlement') {
    delta = -28;
    stopActivityIfLeavingCombatMap(state, 'v6_vassal_settlement');
    state.currentMapId = 'v6_vassal_settlement';
    const stats = computeDerivedStats(state);
    state.currentHp = stats.maxHp;
    state.currentQi = stats.maxQi;
    detail = '潜藏于黑砂集避风暗巷客栈调息易容，气血真气全复且警戒值下降 28 点！';
  } else {
    if (er.alertLevel <= 0) {
      return {
        ok: false,
        alertLevel: 0,
        identityStatus: er.identityStatus,
        message: '当前异域警戒已清零，无需再借附庸委托洗淡怀疑。',
      };
    }
    delta = -22;
    er.exoticMarks += 30;
    er.totalMarksEarned += 30;
    state.cultivationXp += 22000000;
    detail = '承接黑砂角族附庸行会护矿委托，借附庸商队信誉洗淡怀疑：警戒值 -22，获异域印记 +30！';
  }

  er.alertLevel = Math.max(0, Math.min(100, er.alertLevel + delta));
  er.identityStatus = getIdentityStatusFromAlert(er.alertLevel, er.hasTemporaryPassSeal);

  const meta = EXOTIC_IDENTITY_META[er.identityStatus];
  const msg = `${detail} 当前警戒 ${er.alertLevel}/100（${meta.label}）。`;
  er.lastActionNote = msg;
  appendLog(state, 'quest', msg, 'jade');
  return {
    ok: true,
    alertLevel: er.alertLevel,
    identityStatus: er.identityStatus,
    message: msg,
  };
}

/**
 * Executes a Dual-Route Exotic Realm Operation in either 'stealth' or 'frontal' mode.
 * - All 5 Combat Styles (sword/blade/body/agility/five_elements) have fair winning ratios.
 * - High alert restricts high-stealth ops, NEVER locking mainline (frontal + alert reduction always open).
 * - Failure safely retreats to Black Sand Market with zero softlock!
 */
export function runExoticDualRouteOperation(
  state: GameState,
  opId: string,
  mode: ExoticApproachMode,
  now = Date.now()
): {
  ok: boolean;
  won: boolean;
  message: string;
  alertLevel: number;
  identityStatus: ExoticIdentityStatus;
  marksGained: number;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '执行异域潜行/强袭', now);
  if (!writeGate.allowed) {
    return { ok: false, won: false, alertLevel: state.exoticRealm?.alertLevel ?? 0, identityStatus: 'unknown', marksGained: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      won: false,
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
      alertLevel: 0,
      identityStatus: 'unknown',
      marksGained: 0,
    };
  }
  const er = ensureExoticRealmState(state);
  if (!er.stablePassageUnlocked) {
    return {
      ok: false,
      won: false,
      message: '需先完成跨越天渊七步工序踏入异域后方可执行异域双路线行动！',
      alertLevel: er.alertLevel,
      identityStatus: er.identityStatus,
      marksGained: 0,
    };
  }
  const op = EXOTIC_DUAL_ROUTE_OPS.find((o) => o.id === opId);
  if (!op) {
    return {
      ok: false,
      won: false,
      message: '未找到对应的异域双路线行动。',
      alertLevel: er.alertLevel,
      identityStatus: er.identityStatus,
      marksGained: 0,
    };
  }

  // Map gating for deeper Chapter 3/4 ops
  if (op.mapId === 'v6_royal_ancestral_ruins' && !state.unlockedMaps.includes('v6_royal_ancestral_ruins')) {
    return {
      ok: false,
      won: false,
      message: '请先在【王族外围疆域】完成潜入或试炼取得王族祖地资格！',
      alertLevel: er.alertLevel,
      identityStatus: er.identityStatus,
      marksGained: 0,
    };
  }
  if (op.mapId === 'v6_imperial_archive_outer' && !state.unlockedMaps.includes('v6_imperial_archive_outer')) {
    return {
      ok: false,
      won: false,
      message: '请先在【王族祖地遗迹】找到王族历史档案解锁帝族历史封存区（外围）！',
      alertLevel: er.alertLevel,
      identityStatus: er.identityStatus,
      marksGained: 0,
    };
  }

  // Alert-based stealth restriction (NEVER locks mainline: frontal or alert reduction always works!)
  if (mode === 'stealth' && er.alertLevel >= op.maxAlertForStealth) {
    return {
      ok: false,
      won: false,
      message: `当前异域警戒值高达 ${er.alertLevel}/100（超过此行动隐秘潜入上限 ${op.maxAlertForStealth}），潜入路线暂受盘查限制！您可随时前往黑砂集潜藏/撤回天渊/完成附庸委托降低警戒，或直接采用【正面路线】强行突破！`,
      alertLevel: er.alertLevel,
      identityStatus: er.identityStatus,
      marksGained: 0,
    };
  }

  const stats = computeDerivedStats(state);
  const styleId: CombatStyleId = stats.activeStyleId;
  const favoredList = mode === 'stealth' ? op.stealthFavoredStyles : op.frontalFavoredStyles;

  // All 5 Combat Styles remain viable on both routes!
  const styleMult = favoredList.includes(styleId) ? 1.18 : 1.08;
  const realmMult = state.realmIndex >= op.recommendedRealmIndex ? 1.1 : 0.9;
  const routeContextMult =
    mode === 'stealth'
      ? (er.hasTemporaryPassSeal ? 1.12 : 0.96) * (er.alertLevel < 30 ? 1.08 : 1.0)
      : (er.channelStability >= 65 ? 1.08 : 1.0);

  const effectivePower = stats.combatPower * styleMult * realmMult * routeContextMult;
  const powerRatio = effectivePower / Math.max(1, op.recommendedPower);
  const threshold = mode === 'stealth' ? 0.66 : 0.72;
  const won = powerRatio >= threshold;

  const prev = er.opRecords[opId];
  const isFirstClear = !prev || prev.clears === 0;

  if (!won) {
    // SAFE RETREAT: Restores HP >= 60%, retreats to Vassal Settlement, zero mainline lock!
    state.currentHp = Math.max(Math.round(stats.maxHp * 0.6), Math.min(stats.maxHp, state.currentHp));
    stopActivityIfLeavingCombatMap(state, 'v6_vassal_settlement');
    state.currentMapId = 'v6_vassal_settlement';
    const failAlert = mode === 'stealth' ? 5 : 10;
    er.alertLevel = Math.min(100, er.alertLevel + failAlert);
    er.identityStatus = getIdentityStatusFromAlert(er.alertLevel, er.hasTemporaryPassSeal);
    er.opRecords[opId] = {
      opId,
      clears: prev?.clears ?? 0,
      stealthClears: prev?.stealthClears ?? 0,
      frontalClears: prev?.frontalClears ?? 0,
      failures: (prev?.failures ?? 0) + 1,
      lastMode: mode,
      lastOutcome: 'retreat',
      lastRunAt: now,
    };
    const safetyNote =
      '【安全撤离保障】已有序退回黑砂集整备，未损失装备与主线进度！可尝试切换另一路线、服用抗压丹或提升战力后再试。';
    const msg = `${mode === 'stealth' ? '潜入路线' : '正面路线'}执行【${op.name}】受阻撤退（警戒 +${failAlert}）。${safetyNote}`;
    er.lastOpReport = {
      opId,
      opName: op.name,
      mode,
      won: false,
      alertDelta: failAlert,
      marksGained: 0,
      narrative: msg,
      safetyNote,
      timestamp: now,
    };
    er.lastActionNote = msg;
    appendLog(state, 'combat', msg, 'cinnabar');
    return {
      ok: true,
      won: false,
      message: msg,
      alertLevel: er.alertLevel,
      identityStatus: er.identityStatus,
      marksGained: 0,
    };
  }

  // Victory!
  const alertDelta = mode === 'stealth' ? op.stealthAlertDelta : op.frontalAlertDelta;
  er.alertLevel = Math.min(100, er.alertLevel + alertDelta);
  er.identityStatus = getIdentityStatusFromAlert(er.alertLevel, er.hasTemporaryPassSeal);

  const marksGained = isFirstClear
    ? op.rewards.exoticMarks
    : Math.max(20, Math.round(op.rewards.exoticMarks * 0.45));
  er.exoticMarks += marksGained;
  er.totalMarksEarned += marksGained;
  state.cultivationXp += isFirstClear
    ? op.rewards.cultivationXp
    : Math.round(op.rewards.cultivationXp * 0.35);

  for (const it of op.rewards.items) {
    addItemToInventory(state, it.itemId, it.count);
  }
  if (op.rewards.plotFlag) {
    grantPlotFlag(state, op.rewards.plotFlag);
    if (op.rewards.plotFlag === 'flag_v6_royal_domain_qualified') {
      unlockMapSafely(state, 'v6_royal_ancestral_ruins');
    }
    if (op.rewards.plotFlag === 'flag_v6_royal_archive_found') {
      unlockMapSafely(state, 'v6_imperial_archive_outer');
    }
  }

  er.opRecords[opId] = {
    opId,
    clears: (prev?.clears ?? 0) + 1,
    stealthClears: (prev?.stealthClears ?? 0) + (mode === 'stealth' ? 1 : 0),
    frontalClears: (prev?.frontalClears ?? 0) + (mode === 'frontal' ? 1 : 0),
    failures: prev?.failures ?? 0,
    lastMode: mode,
    lastOutcome: 'success',
    lastRunAt: now,
  };

  syncExoticRealmProgress(state);
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const routeLabel = mode === 'stealth' ? '潜入路线' : '正面路线';
  const msg = `以【${routeLabel}】圆满完成【${op.name}】！获异域印记 +${marksGained}，警戒值 +${alertDelta}（当前 ${er.alertLevel}/100 · ${EXOTIC_IDENTITY_META[er.identityStatus].label}）。`;
  er.lastOpReport = {
    opId,
    opName: op.name,
    mode,
    won: true,
    alertDelta,
    marksGained,
    narrative: msg,
    timestamp: now,
  };
  er.lastActionNote = msg;
  appendLog(state, 'combat', msg, 'gold');
  return {
    ok: true,
    won: true,
    message: msg,
    alertLevel: er.alertLevel,
    identityStatus: er.identityStatus,
    marksGained,
  };
}

// =========================================================================
// 4. Royal Ancestral Ruins & Imperial Archive Outer Exploration
//    Strictly preserves Ten Fiends seal & Imperial Core lock!
// =========================================================================

export function exploreRoyalAncestralSite(
  state: GameState,
  siteId: string
): { ok: boolean; message: string; tenFiendClueRecorded?: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '探查王族祖地');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const er = ensureExoticRealmState(state);
  const flags = new Set(state.lore?.plotFlags ?? []);
  if (
    !state.unlockedMaps.includes('v6_royal_ancestral_ruins') &&
    !flags.has('flag_v6_royal_domain_qualified')
  ) {
    return {
      ok: false,
      message: '尚未取得王族祖地遗迹进入资格：请先在【王族外围疆域】完成潜入或试炼！',
    };
  }
  const site = ROYAL_ANCESTRAL_SITES.find((s) => s.id === siteId);
  if (!site) return { ok: false, message: '未找到对应的王族祖地遗址点。' };

  const first = !er.royalAncestralSitesExplored.includes(siteId);
  if (first) {
    er.royalAncestralSitesExplored.push(siteId);
    er.exoticMarks += site.rewardMarks;
    er.totalMarksEarned += site.rewardMarks;
    state.cultivationXp += 68000000;
  }
  grantPlotFlag(state, site.grantsPlotFlag);

  let tenFiendClueRecorded: string | undefined;
  if ('grantsTenFiendClue' in site && site.grantsTenFiendClue) {
    tenFiendClueRecorded = site.grantsTenFiendClue;
    if (!er.tenFiendExoticClues.includes(site.grantsTenFiendClue)) {
      er.tenFiendExoticClues.push(site.grantsTenFiendClue);
    }
  }

  if (site.grantsPlotFlag === 'flag_v6_royal_archive_found') {
    unlockMapSafely(state, 'v6_imperial_archive_outer');
  }

  syncExoticRealmProgress(state);
  syncUnlockedMaps(state);
  syncQuestProgress(state);

  const msg = `考据王族祖地【${site.name}】完成！${
    tenFiendClueRecorded
      ? '已归档异域视角太古十凶古史线索（鲲鹏第五阶与其余九凶完整传承仍严格封存）。'
      : '仅取得王族外围历史残篇，绝不提前发放不朽王完整传承。'
  }`;
  er.lastActionNote = msg;
  appendLog(state, 'quest', msg, 'jade');
  return { ok: true, message: msg, tenFiendClueRecorded };
}

export function exploreImperialArchiveOuter(
  state: GameState,
  dossierId: string
): { ok: boolean; message: string; imperialCoreLocked: true } {
  const writeGate = checkGlobalStateMutationAllowed(state, '查阅帝族外档');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。', imperialCoreLocked: true };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。', imperialCoreLocked: true };
  }
  const er = ensureExoticRealmState(state);
  const flags = new Set(state.lore?.plotFlags ?? []);
  if (
    !state.unlockedMaps.includes('v6_imperial_archive_outer') &&
    !flags.has('flag_v6_royal_archive_found')
  ) {
    return {
      ok: false,
      message: '尚未解锁【帝族历史封存区（外围）】：请先在王族祖地遗迹查获王族历史档案！',
      imperialCoreLocked: true,
    };
  }
  const dossier = IMPERIAL_ARCHIVE_OUTER_DOSSIERS.find((d) => d.id === dossierId);
  if (!dossier) {
    return { ok: false, message: '未找到对应的帝族外围史档。', imperialCoreLocked: true };
  }

  const first = !er.imperialArchiveDossiersExplored.includes(dossierId);
  if (first) {
    er.imperialArchiveDossiersExplored.push(dossierId);
    er.exoticMarks += dossier.rewardMarks;
    er.totalMarksEarned += dossier.rewardMarks;
    state.cultivationXp += 88000000;
  }
  grantPlotFlag(state, dossier.grantsPlotFlag);

  syncExoticRealmProgress(state);
  syncQuestProgress(state);

  const msg = `勘察帝族外围史档【${dossier.name}】完成！（帝族核心祖庭与不朽之王本尊本卷严格封锁，留待第七卷）`;
  er.lastActionNote = msg;
  appendLog(state, 'realm', msg, 'gold');
  return { ok: true, message: msg, imperialCoreLocked: true };
}

// =========================================================================
// 5. Anlan & Yutuo 6-Stage Progressive Reveals + Observe-Only Supreme Pressure
//    STRICT INVARIANT: NO combat panel, NO challenge button, NO attack, NO farming!
// =========================================================================

export function advanceImmortalKingReveal(
  state: GameState,
  king: 'anlan' | 'yutuo'
): {
  ok: boolean;
  stage: number;
  message: string;
  challengeable: false;
  manifestationLayer?: ExoticManifestationLayerId;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进不朽之王显化认知');
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。', challengeable: false };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, message: '请先启用《完美世界 × 遮天》独立 Mod。', challengeable: false };
  }
  const er = ensureExoticRealmState(state);
  const stages = king === 'anlan' ? ANLAN_REVEAL_STAGES : YUTUO_REVEAL_STAGES;
  const kingName = king === 'anlan' ? '安澜' : '俞陀';
  const currentStage = king === 'anlan' ? er.anlanRevealStage : er.yutuoRevealStage;

  if (currentStage >= 6) {
    return {
      ok: true,
      stage: 6,
      message: `不朽之王【${kingName}】六阶段身份考据已圆满归档！本尊实力远超本卷境界，严禁挑战。`,
      challengeable: false,
      manifestationLayer: 'true_sovereign',
    };
  }

  const nextNum = (currentStage + 1) as 1 | 2 | 3 | 4 | 5 | 6;
  const def = stages.find((s) => s.stage === nextNum);
  if (!def) {
    return { ok: false, stage: currentStage, message: '未找到下一阶段揭示数据。', challengeable: false };
  }

  const flags = new Set(state.lore?.plotFlags ?? []);
  for (const reqFlag of def.requiredPlotFlags ?? []) {
    if (!flags.has(reqFlag)) {
      return {
        ok: false,
        stage: currentStage,
        message: `推进【${kingName} · ${def.title}】需先完成「${def.sourceLabel}」对应探索或考据！`,
        challengeable: false,
      };
    }
  }

  if (king === 'anlan') {
    er.anlanRevealStage = nextNum;
  } else {
    er.yutuoRevealStage = nextNum;
  }

  grantPlotFlag(state, def.grantsPlotFlag);
  state.cultivationXp += 42000000 + nextNum * 15000000;
  er.exoticMarks += 25;
  er.totalMarksEarned += 25;

  syncExoticRealmProgress(state);
  syncQuestProgress(state);

  const msg = `【${kingName}身份揭示 ${nextNum}/6 · ${def.title}】（层级：${def.manifestationLabel}）${def.narrativeText}`;
  er.lastActionNote = msg;
  appendLog(state, 'realm', msg, 'rare');
  return {
    ok: true,
    stage: nextNum,
    message: msg,
    challengeable: false,
    manifestationLayer: def.manifestationLayer,
  };
}

/**
 * Strictly non-combat supreme pressure observation for Anlan & Yutuo imprints / murals / reflections.
 * Returns challengeable: false, attackable: false, farmable: false, showCombatPanel: false, lockedUntilVolume7: true.
 */
export function observeImmortalKingImprint(
  state: GameState,
  king: 'anlan' | 'yutuo'
): {
  ok: boolean;
  challengeable: false;
  attackable: false;
  farmable: false;
  showCombatPanel: false;
  lockedUntilVolume7: true;
  manifestationLayer: ExoticManifestationLayerId;
  message: string;
  pressureEncounter?: AuraPressureEncounter;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '观摩不朽之王烙印');
  if (!writeGate.allowed) {
    return { ok: false, challengeable: false, attackable: false, farmable: false, showCombatPanel: false, lockedUntilVolume7: true, manifestationLayer: 'historical_reflection', message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      challengeable: false,
      attackable: false,
      farmable: false,
      showCombatPanel: false,
      lockedUntilVolume7: true,
      manifestationLayer: 'historical_reflection',
      message: '请先启用《完美世界 × 遮天》独立 Mod。',
    };
  }

  const er = ensureExoticRealmState(state);
  const currentStage = king === 'anlan' ? er.anlanRevealStage : er.yutuoRevealStage;
  const manifestationLayer: ExoticManifestationLayerId =
    currentStage >= 5
      ? 'historical_reflection'
      : currentStage >= 4
        ? 'law_fragment'
        : 'remnant_will';

  const imprintId = `v6_imprint_${king}_${manifestationLayer}`;
  if (!er.observedKingImprints.includes(imprintId)) {
    er.observedKingImprints.push(imprintId);
  }

  const isAnlan = king === 'anlan';
  const encounter: AuraPressureEncounter = isAnlan
    ? {
        characterId: 'char_anlan',
        locationLabel: '异域古战场矛痕 / 帝族外围史廊（仅观历史映照 · 严禁交战）',
        warningHeadline: '不朽之王威压 · 安澜（安澜之矛 · 不朽盾）',
        lines: [
          '你远远凝视着古碑与历史映照中那道一手持黄金古矛、一手托不朽古盾的盖世身影。',
          '即便这只是跨越万古的一缕历史映照与残余法则碎片，浩荡王威仍令四周灵气彻底凝固！',
          '【实力层级警示】安澜乃异域绝巅不朽之王，与普通王族后裔天壤之别。',
          '【本卷规则】仅可静心观察与归档古史——不弹出战斗面板，无挑战按钮，严禁主动攻击与挂机刷取！',
        ],
        playerTier: Math.min(4, Math.max(1, Math.floor(state.realmIndex / 6))) as 1 | 2 | 3 | 4,
        targetTier: 6,
      }
    : {
        characterId: 'char_yutuo',
        locationLabel: '王族祖地古画 / 帝族外围史廊（仅观历史映照 · 严禁交战）',
        warningHeadline: '不朽之王威压 · 俞陀（炼仙壶）',
        lines: [
          '混沌紫雾自古老壁画与历史映照深处弥漫，一只仿佛能炼化诸天星河的古壶虚影静悬其上。',
          '仅仅感应到那一丝属于俞陀的岁月残念，便觉道心如临万丈深渊，连举步都极为艰难！',
          '【实力层级警示】俞陀乃与安澜并肩镇压纪元的不朽之王，绝非本卷可抗衡之敌。',
          '【本卷规则】仅限观史与记录档案——不弹出战斗面板，无挑战按钮，留待第七卷《异域·不朽之王与全面战争》！',
        ],
        playerTier: Math.min(4, Math.max(1, Math.floor(state.realmIndex / 6))) as 1 | 2 | 3 | 4,
        targetTier: 6,
      };

  const msg = isAnlan
    ? '远观不朽之王【安澜】历史映照（安澜之矛 · 不朽盾）：王威倾天，本卷仅限观察与归档，严禁挑战或挂机刷取（锁定至第七卷）。'
    : '远观不朽之王【俞陀】历史映照（炼仙壶）：古威浩瀚，本卷仅限观察与归档，严禁挑战或挂机刷取（锁定至第七卷）。';

  er.lastActionNote = msg;
  appendLog(state, 'system', msg, 'cinnabar');

  return {
    ok: true,
    challengeable: false,
    attackable: false,
    farmable: false,
    showCombatPanel: false,
    lockedUntilVolume7: true,
    manifestationLayer,
    message: msg,
    pressureEncounter: encounter,
  };
}

// =========================================================================
// 6. Chapter 4: Exotic Ancient Artifacts & Historical Secrets (7-Stage Chain)
// =========================================================================

export function advanceExoticArtifactSecretStage(
  state: GameState
): { ok: boolean; stage: number; message: string; volume7PreludeUnlocked?: boolean } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进异域秘器解析');
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const er = ensureExoticRealmState(state);
  if (!er.stablePassageUnlocked) {
    return { ok: false, stage: 0, message: '需先完成跨越天渊七步工序踏入异域。' };
  }
  if (er.artifactSecretStage >= 7) {
    return {
      ok: true,
      stage: 7,
      message: '第四章【异域古器与历史秘密】七阶段考据已全部完成，第七卷前奏资格已正式开启！',
      volume7PreludeUnlocked: true,
    };
  }

  const nextNum = (er.artifactSecretStage + 1) as 1 | 2 | 3 | 4 | 5 | 6 | 7;
  const stageDef = EXOTIC_ARTIFACT_SECRET_STAGES.find((s) => s.stage === nextNum);
  if (!stageDef) {
    return { ok: false, stage: er.artifactSecretStage, message: '未找到下一古器秘史阶段。' };
  }

  const flags = new Set(state.lore?.plotFlags ?? []);
  for (const reqFlag of stageDef.requiredPlotFlags ?? []) {
    if (!flags.has(reqFlag)) {
      return {
        ok: false,
        stage: er.artifactSecretStage,
        message: `推进【${stageDef.title}】尚未满足前置条件：请先完成「${stageDef.sourceLabel}」对应探索与考据（如双王身份确认或外围史档调查）。`,
      };
    }
  }
  for (const puzId of stageDef.requiredPuzzles ?? []) {
    if (!state.exploration?.puzzles?.[puzId]?.solved) {
      return {
        ok: false,
        stage: er.artifactSecretStage,
        message: `需先在【古迹探索 · 帝族历史封存区（外围）】破解多阶段谜题【帝族历史封存区 · 起源残碑多阶段拼接解谜】！`,
      };
    }
  }

  er.artifactSecretStage = nextNum;
  grantPlotFlag(state, stageDef.grantsPlotFlag);
  state.cultivationXp += 55000000 + nextNum * 20000000;
  er.exoticMarks += 35;
  er.totalMarksEarned += 35;

  let volume7PreludeUnlocked = false;
  if (nextNum === 7) {
    er.volume7PreludeUnlocked = true;
    volume7PreludeUnlocked = true;
    grantPlotFlag(state, 'flag_v7_exotic_war_prelude');
    grantTitleIfNew(state, '跨渊考史者');
  }

  syncExoticRealmProgress(state);
  syncQuestProgress(state);

  const msg = `异域古器秘史推进至【${stageDef.title}】：${stageDef.narrativeText}`;
  er.lastActionNote = msg;
  appendLog(state, 'realm', msg, nextNum === 7 ? 'rare' : 'gold');
  return { ok: true, stage: nextNum, message: msg, volume7PreludeUnlocked };
}

// =========================================================================
// 7. Exotic Vassal Exchange Shop (ZERO Immortal King Full Artifacts!)
// =========================================================================

export function purchaseExoticExchangeItem(
  state: GameState,
  shopItemId: string
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '兑换异域战利品');
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const er = ensureExoticRealmState(state);
  if (!er.enteredAt) {
    return { ok: false, message: '请先开启第六卷。' };
  }
  const item = EXOTIC_EXCHANGE_ITEMS.find((i) => i.id === shopItemId);
  if (!item) return { ok: false, message: '未找到对应的异域兑换商品。' };

  const bought = er.purchasedExchangeCounts[shopItemId] ?? 0;
  if (item.maxPurchases !== undefined && bought >= item.maxPurchases) {
    return { ok: false, message: `【${item.name}】已达兑换上限（${bought}/${item.maxPurchases}）。` };
  }
  if (er.exoticMarks < item.costMarks) {
    return {
      ok: false,
      message: `异域印记不足：需要 ${item.costMarks}，当前 ${er.exoticMarks}。`,
    };
  }

  er.exoticMarks -= item.costMarks;
  er.purchasedExchangeCounts[shopItemId] = bought + 1;

  if (item.rewardItemId) {
    addItemToInventory(state, item.rewardItemId, item.rewardCount ?? 1);
  }
  if (item.rewardTechniqueId) {
    learnVolume6Technique(state, item.rewardTechniqueId);
  }
  if (item.rewardTitle) {
    grantTitleIfNew(state, item.rewardTitle);
  }

  const msg = `消耗 ${item.costMarks} 异域印记，成功兑换【${item.name}】！`;
  er.lastActionNote = msg;
  appendLog(state, 'loot', msg, 'gold');
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

// =========================================================================
// 8. Passive Mod Bonus, Completion Checklist & Progress Sync
// =========================================================================

export function evaluateExoticRealmBonuses(state: GameState): {
  atkPct: number;
  defPct: number;
  maxHpPct: number;
} {
  if (!isModEnabled(state, 'perfect_zhetian') || !state.exoticRealm?.enteredAt) {
    return { atkPct: 0, defPct: 0, maxHpPct: 0 };
  }
  const er = state.exoticRealm;
  const clearedOps = Object.values(er.opRecords).filter((r) => r.clears > 0).length;
  const revealBonus = (er.anlanRevealStage + er.yutuoRevealStage) * 0.005;
  return {
    atkPct: Number(((er.stablePassageUnlocked ? 0.03 : 0) + clearedOps * 0.012 + revealBonus).toFixed(3)),
    defPct: Number(((er.stablePassageUnlocked ? 0.03 : 0) + er.artifactSecretStage * 0.01).toFixed(3)),
    maxHpPct: Number(((er.stablePassageUnlocked ? 0.04 : 0) + er.royalAncestralSitesExplored.length * 0.015).toFixed(3)),
  };
}

export interface Volume6CompletionItem {
  id: string;
  label: string;
  done: boolean;
  detail: string;
}

export function getVolume6CompletionChecklist(state: GameState): {
  items: Volume6CompletionItem[];
  completedCount: number;
  totalCount: number;
  allDone: boolean;
  nextVolumeLabel: string;
} {
  const er = ensureExoticRealmState(state);
  const flags = new Set(state.lore?.plotFlags ?? []);
  const clearedOps = Object.values(er.opRecords).filter((r) => r.clears > 0).length;
  const usedStealth = Object.values(er.opRecords).some((r) => r.stealthClears > 0);
  const usedFrontal = Object.values(er.opRecords).some((r) => r.frontalClears > 0);

  const items: Volume6CompletionItem[] = [
    {
      id: 'v6_c1_sky_abyss',
      label: '1. 完成跨越天渊七步跨界工序并打通双向通路',
      done: er.skyAbyssStep >= 7 && er.stablePassageUnlocked,
      detail: `天渊工序 ${er.skyAbyssStep}/7 · 通道稳定度 ${er.channelStability}%`,
    },
    {
      id: 'v6_c2_exotic_maps',
      label: '2. 解锁异域边境、黑砂集与灵脉山脉等核心地图',
      done: ['v6_exotic_border_wastes', 'v6_vassal_settlement', 'v6_exotic_ancient_battlefield', 'v6_immortal_vein_mountains'].every(
        (m) => state.unlockedMaps.includes(m)
      ),
      detail: `已解锁第六卷地图 ${VOLUME6_MAP_CHAIN.filter((m) => state.unlockedMaps.includes(m)).length}/${VOLUME6_MAP_CHAIN.length}`,
    },
    {
      id: 'v6_c3_vassal_society',
      label: '3. 走访黑砂集并厘清异域六大社会阶层',
      done: flags.has('flag_v6_vassal_lore_collected'),
      detail: flags.has('flag_v6_vassal_lore_collected') ? '已归档六阶社会结构' : '待于黑砂集拜访阿史那老史官',
    },
    {
      id: 'v6_c4_battlefield_puzzle',
      label: '4. 破解异域仙古遗战原多阶段历史解谜',
      done: flags.has('flag_v6_battlefield_puzzle_solved') || Boolean(state.exploration?.puzzles?.puz_v6_battlefield_history?.solved),
      detail: flags.has('flag_v6_battlefield_puzzle_solved') ? '已破译双界战史' : '待于遗战原拼碑解谜',
    },
    {
      id: 'v6_c5_dual_route',
      label: '5. 体验潜入或正面双路线异域行动',
      done: clearedOps >= 2,
      detail: `已完成 ${clearedOps}/${EXOTIC_DUAL_ROUTE_OPS.length} 项（潜入:${usedStealth ? '已用' : '未用'} / 正面:${usedFrontal ? '已用' : '未用'}）`,
    },
    {
      id: 'v6_c6_royal_ancestral',
      label: '6. 探索王族祖地遗迹并归档十凶异域线索',
      done: er.royalAncestralSitesExplored.length >= 2 && flags.has('flag_v6_royal_archive_found'),
      detail: `祖地遗址 ${er.royalAncestralSitesExplored.length}/${ROYAL_ANCESTRAL_SITES.length} · 十凶线索 ${er.tenFiendExoticClues.length}`,
    },
    {
      id: 'v6_c7_imperial_outer',
      label: '7. 勘察帝族历史封存区外围（严守核心禁线）',
      done: er.imperialArchiveDossiersExplored.length >= 2 && flags.has('flag_v6_imperial_statue_observed'),
      detail: `外围史档 ${er.imperialArchiveDossiersExplored.length}/${IMPERIAL_ARCHIVE_OUTER_DOSSIERS.length}（核心严封）`,
    },
    {
      id: 'v6_c8_anlan_reveal',
      label: '8. 完成安澜六阶段身份揭示与威压观摩（严禁挑战）',
      done: er.anlanRevealStage >= 6,
      detail: `安澜揭示 ${er.anlanRevealStage}/6`,
    },
    {
      id: 'v6_c9_yutuo_reveal',
      label: '9. 完成俞陀六阶段身份揭示与威压观摩（严禁挑战）',
      done: er.yutuoRevealStage >= 6,
      detail: `俞陀揭示 ${er.yutuoRevealStage}/6`,
    },
    {
      id: 'v6_c10_artifact_secrets',
      label: '10. 完成异域古器秘史七阶段并开启第七卷前奏',
      done: er.artifactSecretStage >= 7 && er.volume7PreludeUnlocked,
      detail: `古器秘史 ${er.artifactSecretStage}/7 · 第七卷前奏${er.volume7PreludeUnlocked ? '已开启' : '待解锁'}`,
    },
  ];

  const completedCount = items.filter((i) => i.done).length;
  return {
    items,
    completedCount,
    totalCount: items.length,
    allDone: completedCount === items.length,
    nextVolumeLabel: '第七卷：《异域·不朽之王与全面战争》（前奏已定，待后续篇章开启）',
  };
}

export function syncExoticRealmProgress(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const er = ensureExoticRealmState(state);
  if (!er.enteredAt) return;

  const flags = new Set(state.lore?.plotFlags ?? []);
  if (flags.has('flag_v6_royal_domain_qualified')) {
    unlockMapSafely(state, 'v6_royal_ancestral_ruins');
  }
  if (flags.has('flag_v6_royal_archive_found')) {
    unlockMapSafely(state, 'v6_imperial_archive_outer');
  }
  if (flags.has('flag_v7_exotic_war_prelude') && !er.volume7PreludeUnlocked) {
    er.volume7PreludeUnlocked = true;
  }

  er.identityStatus = getIdentityStatusFromAlert(er.alertLevel, er.hasTemporaryPassSeal);
}

export {
  ANLAN_REVEAL_STAGES,
  EXOTIC_ARTIFACT_SECRET_STAGES,
  EXOTIC_CLAN_ARCHIVES,
  EXOTIC_DUAL_ROUTE_OPS,
  EXOTIC_EXCHANGE_ITEMS,
  EXOTIC_IDENTITY_META,
  EXOTIC_MANIFESTATION_LAYERS,
  EXOTIC_SOCIAL_HIERARCHY,
  IMPERIAL_ARCHIVE_OUTER_DOSSIERS,
  ROYAL_ANCESTRAL_SITES,
  SKY_ABYSS_CROSSING_STEPS,
  VOLUME6_MAP_CHAIN,
  YUTUO_REVEAL_STAGES,
};
