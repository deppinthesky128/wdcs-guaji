import { ITEMS, RARITY_META } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { CRAFTING_RECIPES, GATHERING_ACTIONS, SKILLS } from '../data/skills';
import {
  GameState,
  GatheringAction,
  V12GatherCompletionCredential,
} from '../types';
import { isMultiPhaseMonster } from './bossPhaseEngine';
import { tickCombat } from './combatSystem';
import { clearV12C03CombatRuntime } from './volume12C03CombatMech';
import { clearV12C04CombatRuntime } from './volume12C04CombatMech';
import { clearV12C06CombatRuntime } from './volume12C06CombatMech';
import {
  settleV12C06PurificationIdleCycles,
  stopV12C06PurificationIdle,
} from './volume12Content06System';
import { tickExplorationTimers } from './explorationSystem';
import {
  addItemToInventory,
  areSlotsCompatibleForInPlaceUpgrade,
  consumeCraftingIngredients,
  getItemCount,
  hasCraftingIngredients,
  placeCraftedEquipmentInSlot,
} from './inventorySystem';
import { isModEnabled } from './modSystem';
import { syncLeaderboardPeakCombatPower } from './leaderboardSystem';
import { appendLog, checkAndGrantAchievements, notifyQuestEvent } from './questSystem';
import {
  addMasteryXp,
  addSkillXp,
  getEffectiveGatheringXpMult,
  getGatheringSkillBonuses,
  getImmortalBranchXpPerSec,
  getMasteryBonuses,
} from './skillSystem';
import { computeDerivedStats } from './statsSystem';
import { isV11Map, settleV11CorruptionExposure } from './v11CorruptionSystem';
import { VOLUME12_ALTAR_FINAL_MAP_ID } from '../data/volume12WorldData';
import {
  advanceAltarBreakWindow,
  checkGlobalSaveWriteAccess,
  checkV12GatheringAccess,
  checkV12RecipeAuthority,
  isOfficialV12GatheringAction,
  isV12Map,
  isValidNowTimestamp,
  prepareV12GatherResonancePlan,
  PreparedV12GatherResonancePlan,
  sanitizeV12GatherOnlineLastTickAt,
  sanitizeV12GatherResonanceLastSettledAt,
  sanitizeV12GatherResonanceProgress,
  settleV12CorruptionExposure,
  V12_WINDOW_MAX_CREDIBLE_CLOCK_MS,
  validateV12GatherSettlePermissions,
} from './volume12System';

export interface TickEvents {
  playerHit: boolean;
  monsterHit: boolean;
  killed: boolean;
  gathered: boolean;
  crafted: boolean;
  terminalTriggered: boolean;
  terminalTransitionedThisTick: boolean;
}

function getEngineStateNow(state: GameState): number {
  const candidates = [
    state.lastSavedAt,
    state.createdAt,
    state.volume12?.v12CorruptionLastSettledAt,
    state.volume12?.enteredAt,
  ];
  let best = 0;
  for (const c of candidates) {
    if (isValidNowTimestamp(c) && c > best) best = c;
  }
  return best > 0 ? best : 1_700_000_000_000;
}

function makeIdleTickEvents(state?: GameState, terminalTriggeredOverride?: boolean): TickEvents {
  const defaultLocked = Boolean(
    state?.volume12?.endingLocked && state?.volume12?.endingReached !== 'shatter_origin'
  );
  return {
    playerHit: false,
    monsterHit: false,
    killed: false,
    gathered: false,
    crafted: false,
    terminalTriggered: terminalTriggeredOverride ?? defaultLocked,
    terminalTransitionedThisTick: false,
  };
}

function isActiveBossCombat(state: GameState): boolean {
  if (state.combat.bossPhaseState) return true;
  if (state.activity.type !== 'combat') return false;
  if (state.activity.targetTier === 'boss') return true;
  const monId = state.combat.activeMonsterId ?? state.activity.monsterId;
  const mon = monId ? MONSTERS[monId] : undefined;
  return Boolean(mon && (mon.tier === 'boss' || isMultiPhaseMonster(mon)));
}

function clearBossCombatPhaseResidue(state: GameState): void {
  if (isActiveBossCombat(state)) {
    state.combat.bossPhaseState = undefined;
    clearV12C03CombatRuntime(state);
    clearV12C04CombatRuntime(state);
    state.combat.monsterHp = 0;
    state.combat.monsterMaxHp = 0;
    state.combat.respawnTimer = 0;
  }
}

export function startGatheringActivity(
  state: GameState,
  actionId: string,
  now?: number
): { ok: boolean; reason?: string } {
  const effectiveNow = now !== undefined ? now : getEngineStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '开始采集');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const action = GATHERING_ACTIONS.find((a) => a.id === actionId);
  if (!action) return { ok: false, reason: '采集项目不存在。' };
  if (action.modId && !isModEnabled(state, action.modId)) {
    return { ok: false, reason: '该采集点属于未启用的 Mod 扩展包。' };
  }
  const reqMap = action.reqMapId ? MAPS[action.reqMapId] : undefined;
  if (
    reqMap?.restrictedReference ||
    reqMap?.zoneType === 'restricted_reference' ||
    MAPS[state.currentMapId]?.restrictedReference ||
    MAPS[state.currentMapId]?.zoneType === 'restricted_reference'
  ) {
    return { ok: false, reason: '受限参照区域严禁任何常规采集或挂机产出。' };
  }
  const v12GatherCheck = checkV12GatheringAccess(state, action);
  if (!v12GatherCheck.ok) {
    return { ok: false, reason: v12GatherCheck.reason };
  }
  const skillLvl = state.skills[action.skillId]?.level ?? 1;
  if (skillLvl < action.reqLevel) {
    return {
      ok: false,
      reason: `需要【${SKILLS[action.skillId].name}】达到 Lv.${action.reqLevel} 方可采集。`,
    };
  }
  if (state.activity.type === 'combat' || state.combat.bossPhaseState) {
    clearBossCombatPhaseResidue(state);
    state.combat.activeMonsterId = null;
  }
  if (state.activity.type === 'exploration') delete state.exploration?.activeTimers?.[state.activity.nodeId];
  if (state.activity.type === 'c06_purification_idle') {
    stopV12C06PurificationIdle(state, effectiveNow);
  }
  state.activity = {
    type: 'gathering',
    actionId: action.id,
    skillId: action.skillId,
    progressSec: 0,
  };
  appendLog(state, 'skill', `开始【${SKILLS[action.skillId].name}】：${action.name}。`);
  return { ok: true };
}

export function startCraftingActivity(
  state: GameState,
  recipeId: string,
  now?: number
): { ok: boolean; reason?: string } {
  const effectiveNow = now !== undefined ? now : getEngineStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '开始炼制');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  const recipe = CRAFTING_RECIPES.find((r) => r.id === recipeId);
  if (!recipe) return { ok: false, reason: '配方不存在。' };
  if (recipe.modId && !isModEnabled(state, recipe.modId)) {
    return { ok: false, reason: '该配方属于未启用的 Mod 扩展包。' };
  }
  const skillDef = SKILLS[recipe.skillId];
  if (skillDef?.stage === 'immortal' && state.stage !== 'immortal') {
    return {
      ok: false,
      reason: '需先破武入道踏入修仙阶段，方可动用灵火进行仙道炼制。',
    };
  }
  const v12RecipeCheck = checkV12RecipeAuthority(state, recipe);
  if (!v12RecipeCheck.ok) {
    return { ok: false, reason: v12RecipeCheck.reason };
  }
  const skillLvl = state.skills[recipe.skillId]?.level ?? 1;
  if (skillLvl < recipe.reqLevel) {
    return {
      ok: false,
      reason: `需要【${skillDef.name}】达到 Lv.${recipe.reqLevel} 方可制作。`,
    };
  }
  const ingCheck = hasCraftingIngredients(state, recipe);
  if (!ingCheck.ok && ingCheck.missingIngredient) {
    const ing = ingCheck.missingIngredient;
    return {
      ok: false,
      reason: `材料不足：缺少【${ITEMS[ing.itemId]?.name ?? ing.itemId}】×${ing.count}。`,
    };
  }
  if (state.activity.type === 'combat' || state.combat.bossPhaseState) {
    clearBossCombatPhaseResidue(state);
    state.combat.activeMonsterId = null;
  }
  if (state.activity.type === 'exploration') delete state.exploration?.activeTimers?.[state.activity.nodeId];
  if (state.activity.type === 'c06_purification_idle') {
    stopV12C06PurificationIdle(state, effectiveNow);
  }
  state.activity = {
    type: 'crafting',
    recipeId: recipe.id,
    skillId: recipe.skillId,
    progressSec: 0,
  };
  appendLog(state, 'skill', `开炉【${SKILLS[recipe.skillId].name}】：制作 ${recipe.name}。`);
  return { ok: true };
}

export function startCultivatingActivity(state: GameState, now?: number): void {
  const effectiveNow = now !== undefined ? now : getEngineStateNow(state);
  if (!checkGlobalSaveWriteAccess(state, effectiveNow, '闭关修炼').allowed) {
    return;
  }
  if (state.activity.type === 'combat' || state.combat.bossPhaseState) {
    clearBossCombatPhaseResidue(state);
    state.combat.activeMonsterId = null;
  }
  if (state.activity.type === 'exploration') delete state.exploration?.activeTimers?.[state.activity.nodeId];
  if (state.activity.type === 'c06_purification_idle') {
    stopV12C06PurificationIdle(state, effectiveNow);
  }
  state.activity = {
    type: 'cultivating',
    mode: state.stage === 'immortal' ? 'spiritAbsorption' : 'mortalMeditation',
  };
  appendLog(
    state,
    'realm',
    state.stage === 'immortal'
      ? '盘膝运转灵根，开始吸纳天地灵气闭关修炼。'
      : '收敛心神，运转周天内功，开始打坐修炼。',
    'jade'
  );
}

export function startImmortalBranchTraining(
  state: GameState,
  mode: 'qiBreathingTrain' | 'fiveElementsTrain',
  now?: number
): { ok: boolean; reason?: string } {
  const effectiveNow = now !== undefined ? now : getEngineStateNow(state);
  const writeGate = checkGlobalSaveWriteAccess(state, effectiveNow, '仙道专修');
  if (!writeGate.allowed) {
    return { ok: false, reason: writeGate.reason };
  }
  if (state.stage !== 'immortal') {
    return { ok: false, reason: '需先破武入道踏入修仙阶段，方可挂机修炼仙道秘法。' };
  }
  if (state.activity.type === 'combat' || state.combat.bossPhaseState) {
    clearBossCombatPhaseResidue(state);
    state.combat.activeMonsterId = null;
  }
  if (state.activity.type === 'exploration') delete state.exploration?.activeTimers?.[state.activity.nodeId];
  if (state.activity.type === 'c06_purification_idle') {
    stopV12C06PurificationIdle(state, effectiveNow);
  }
  state.activity = { type: 'cultivating', mode };
  const label = mode === 'qiBreathingTrain' ? '灵气吐纳' : '五行修炼';
  appendLog(
    state,
    'realm',
    `进入仙道专修闭关：【${label}】（1×速从 Lv.1 沉淀至 Lv.99 满级需耗时约 240 小时）。`,
    'jade'
  );
  return { ok: true };
}

export function stopActivity(state: GameState, now?: number): void {
  const effectiveNow = now !== undefined ? now : getEngineStateNow(state);
  if (!checkGlobalSaveWriteAccess(state, effectiveNow, '变更挂机状态').allowed) {
    return;
  }
  if (state.activity.type === 'exploration') delete state.exploration?.activeTimers?.[state.activity.nodeId];
  if (state.activity.type === 'c06_purification_idle') {
    stopV12C06PurificationIdle(state, effectiveNow);
  }
  const wasBossCombat = isActiveBossCombat(state);
  state.activity = { type: 'idle' };
  state.combat.activeMonsterId = null;
  if (wasBossCombat) {
    state.combat.bossPhaseState = undefined;
    clearV12C03CombatRuntime(state);
    clearV12C04CombatRuntime(state);
    clearV12C06CombatRuntime(state);
    state.combat.monsterHp = 0;
    state.combat.monsterMaxHp = 0;
    state.combat.respawnTimer = 0;
  }
}

export const GAME_SPEED_OPTIONS = [1, 2, 5, 10] as const;

function readTrustedV12OnlineWallClockNowMs(): number {
  const rawNow = Date.now();
  if (!isValidNowTimestamp(rawNow) || rawNow > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS) {
    return 0;
  }
  return Math.floor(rawNow);
}

interface TrustedV12OnlineGatherContext {
  readonly trustedWallNowMs: number;
  readonly totalBudgetSec: number;
  remainingBudgetSec: number;
  consumedBudgetSec: number;
  readonly gatherFloorMs: number;
}

const advanceGameOnlineGatherContextByState = new WeakMap<
  GameState,
  TrustedV12OnlineGatherContext
>();

const issuedOnlineV12GatherCredentials = new WeakMap<
  V12GatherCompletionCredential,
  {
    readonly plan: PreparedV12GatherResonancePlan;
    consumed: boolean;
  }
>();

function commitOnlineV12GatherPlanAtomic(
  state: GameState,
  action: GatheringAction
): {
  ok: boolean;
  triggered: boolean;
  bonusCount: number;
  itemId: string | null;
  prevProgress: number;
  nextProgress: number;
} {
  const prevProgress = sanitizeV12GatherResonanceProgress(
    state.volume12?.v12GatherResonanceProgress
  );
  const noop = {
    ok: false,
    triggered: false,
    bonusCount: 0,
    itemId: null,
    prevProgress,
    nextProgress: prevProgress,
  };
  const ctx = advanceGameOnlineGatherContextByState.get(state);
  if (
    !ctx ||
    !isValidNowTimestamp(ctx.trustedWallNowMs) ||
    ctx.trustedWallNowMs > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS ||
    !Number.isFinite(ctx.gatherFloorMs) ||
    ctx.gatherFloorMs <= 0 ||
    !Number.isFinite(ctx.totalBudgetSec) ||
    ctx.totalBudgetSec <= 0 ||
    !Number.isFinite(ctx.consumedBudgetSec) ||
    ctx.consumedBudgetSec <= 0
  ) {
    return noop;
  }
  const trustedNow = ctx.trustedWallNowMs;
  const plan = prepareV12GatherResonancePlan(state, action, {
    source: 'online',
    verifiedCompletions: 1,
    offlineBatchId: null,
    batchEndAt: null,
    now: trustedNow,
  });
  if (!plan) {
    return noop;
  }

  const credential: V12GatherCompletionCredential = Object.freeze({
    credentialId: plan.credentialId,
    saveId: plan.saveId,
    saveVersion: plan.saveVersion,
    modId: 'perfect_zhetian',
    modEnabled: true,
    actionId: plan.actionId,
    actionModId: plan.actionModId,
    mapId: plan.mapId,
    outputItemId: plan.outputItemId,
    source: 'online',
    offlineBatchId: null,
    verifiedCompletions: 1,
    issuedAt: plan.issuedAt,
    consumed: false,
  });
  issuedOnlineV12GatherCredentials.set(credential, { plan, consumed: false });

  const reg = issuedOnlineV12GatherCredentials.get(credential);
  if (
    !reg ||
    reg.consumed ||
    credential.consumed ||
    reg.plan.credentialId !== credential.credentialId ||
    state.saveId?.trim() !== reg.plan.saveId ||
    (typeof state.version === 'number' ? state.version : 0) !== reg.plan.saveVersion ||
    !validateV12GatherSettlePermissions(state, action, trustedNow).ok
  ) {
    return noop;
  }

  const v12 = state.volume12!;
  const beforeQty = getItemCount(state, reg.plan.bonusItemId);
  if (
    !Number.isSafeInteger(beforeQty) ||
    beforeQty < 0 ||
    reg.plan.bonusCount > Number.MAX_SAFE_INTEGER - beforeQty
  ) {
    return noop;
  }
  if (reg.plan.bonusCount > 0) {
    const added = addItemToInventory(state, reg.plan.bonusItemId, reg.plan.bonusCount);
    const afterQty = getItemCount(state, reg.plan.bonusItemId);
    if (!added || !Number.isSafeInteger(afterQty) || afterQty !== beforeQty + reg.plan.bonusCount) {
      return noop;
    }
  }

  v12.v12GatherResonanceProgress = reg.plan.nextProgress;
  reg.consumed = true;
  v12.v12GatherResonanceNextSeq = Math.max(reg.plan.prevNextSeq, reg.plan.seq);
  v12.v12GatherResonanceLastSettledSeq = Math.max(reg.plan.prevLastSettledSeq, reg.plan.seq);
  if (reg.plan.watermarkAdvance <= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS) {
    v12.v12GatherResonanceLastSettledAt = Math.max(
      reg.plan.prevLastSettledAt,
      reg.plan.watermarkAdvance
    );
  }
  v12.v12GatherResonanceSettledIds = [...reg.plan.nextSettledIds];

  return {
    ok: true,
    triggered: reg.plan.bonusCount > 0,
    bonusCount: reg.plan.bonusCount,
    itemId: reg.plan.bonusCount > 0 ? reg.plan.bonusItemId : null,
    prevProgress: reg.plan.prevProgress,
    nextProgress: reg.plan.nextProgress,
  };
}

interface OnlineGatherStepInternalResult {
  valid: boolean;
  completed: boolean;
  action?: GatheringAction;
  finalQty: number;
  isDouble: boolean;
  mBonus?: ReturnType<typeof getMasteryBonuses>;
  gBonus?: ReturnType<typeof getGatheringSkillBonuses>;
  resonanceBonus: {
    triggered: boolean;
    bonusCount: number;
    itemId: string | null;
    prevProgress: number;
    nextProgress: number;
  };
}

function executeOnlineGatheringStepInternal(
  state: GameState,
  dt: number,
  options: {
    now: number;
    rng?: () => number;
  }
): OnlineGatherStepInternalResult {
  const prevProgress = sanitizeV12GatherResonanceProgress(
    state.volume12?.v12GatherResonanceProgress
  );
  const emptyResonance: {
    triggered: boolean;
    bonusCount: number;
    itemId: string | null;
    prevProgress: number;
    nextProgress: number;
  } = {
    triggered: false,
    bonusCount: 0,
    itemId: null,
    prevProgress,
    nextProgress: prevProgress,
  };
  if (
    !options ||
    !isValidNowTimestamp(options.now) ||
    options.now > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS ||
    typeof dt !== 'number' ||
    !Number.isFinite(dt) ||
    dt <= 0
  ) {
    return {
      valid: false,
      completed: false,
      finalQty: 0,
      isDouble: false,
      resonanceBonus: emptyResonance,
    };
  }
  if (!checkGlobalSaveWriteAccess(state, options.now, '在线采集结算').allowed) {
    return {
      valid: false,
      completed: false,
      finalQty: 0,
      isDouble: false,
      resonanceBonus: emptyResonance,
    };
  }
  if (state.activity?.type !== 'gathering') {
    return {
      valid: false,
      completed: false,
      finalQty: 0,
      isDouble: false,
      resonanceBonus: emptyResonance,
    };
  }
  const activity = state.activity;
  const action = GATHERING_ACTIONS.find(
    (a) => a.id === activity.actionId && a.skillId === activity.skillId
  );
  const reqMap = action?.reqMapId ? MAPS[action.reqMapId] : undefined;
  const curMap = MAPS[state.currentMapId];
  const skillLvl = action ? (state.skills[action.skillId]?.level ?? 1) : 0;
  if (
    !action ||
    (action.modId && !isModEnabled(state, action.modId)) ||
    reqMap?.restrictedReference ||
    reqMap?.zoneType === 'restricted_reference' ||
    curMap?.restrictedReference ||
    curMap?.zoneType === 'restricted_reference' ||
    !checkV12GatheringAccess(state, action).ok ||
    skillLvl < action.reqLevel
  ) {
    return {
      valid: false,
      completed: false,
      finalQty: 0,
      isDouble: false,
      resonanceBonus: emptyResonance,
    };
  }

  const isV12Official = isOfficialV12GatheringAction(action);
  const authCtx = isV12Official ? advanceGameOnlineGatherContextByState.get(state) : undefined;
  if (isV12Official && !authCtx) {
    return {
      valid: false,
      completed: false,
      finalQty: 0,
      isDouble: false,
      resonanceBonus: emptyResonance,
    };
  }
  if (
    isV12Official &&
    authCtx &&
    isValidNowTimestamp(authCtx.trustedWallNowMs) &&
    authCtx.trustedWallNowMs <= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS &&
    !checkGlobalSaveWriteAccess(state, authCtx.trustedWallNowMs, '在线采集结算').allowed
  ) {
    return {
      valid: false,
      completed: false,
      finalQty: 0,
      isDouble: false,
      resonanceBonus: emptyResonance,
    };
  }

  const masteryLvl = state.mastery[action.id]?.level ?? 1;
  const mBonus = getMasteryBonuses(masteryLvl);
  const gBonus = getGatheringSkillBonuses(skillLvl);
  const effectiveDuration = Math.max(
    0.6,
    action.durationSec / (mBonus.speedMult * (1 + gBonus.speedBonusPct))
  );

  let effectiveDt = dt;
  if (isV12Official && authCtx) {
    effectiveDt = Math.max(0, Math.min(dt, authCtx.remainingBudgetSec));
    if (effectiveDt <= 0) {
      return {
        valid: true,
        completed: false,
        action,
        finalQty: 0,
        isDouble: false,
        mBonus,
        gBonus,
        resonanceBonus: emptyResonance,
      };
    }
    authCtx.remainingBudgetSec = Math.max(0, authCtx.remainingBudgetSec - effectiveDt);
    authCtx.consumedBudgetSec += effectiveDt;
    if (state.volume12) {
      const prevGatherAt = sanitizeV12GatherOnlineLastTickAt(
        state.volume12.v12GatherOnlineLastTickAt
      );
      state.volume12.v12GatherOnlineLastTickAt = Math.max(
        prevGatherAt,
        authCtx.trustedWallNowMs
      );
    }
  }

  const curProgressSec =
    typeof activity.progressSec === 'number' &&
    Number.isFinite(activity.progressSec) &&
    activity.progressSec >= 0
      ? activity.progressSec
      : 0;
  const nextProgressSec = curProgressSec + effectiveDt;
  activity.progressSec = nextProgressSec;

  if (nextProgressSec < effectiveDuration) {
    return {
      valid: true,
      completed: false,
      action,
      finalQty: 0,
      isDouble: false,
      mBonus,
      gBonus,
      resonanceBonus: emptyResonance,
    };
  }

  const rng = options.rng ?? Math.random;
  const baseQty = Math.floor(
    action.outputQty[0] + rng() * (action.outputQty[1] - action.outputQty[0] + 1)
  );
  const scaledQty = Math.max(1, Math.round(baseQty * (1 + gBonus.yieldBonusPct)));
  const isDouble = rng() < mBonus.doubleYieldChance;
  const finalQty = isDouble ? scaledQty * 2 : scaledQty;
  if (!Number.isSafeInteger(finalQty) || finalQty <= 0) {
    return {
      valid: true,
      completed: false,
      action,
      finalQty: 0,
      isDouble: false,
      mBonus,
      gBonus,
      resonanceBonus: emptyResonance,
    };
  }

  const inventorySnapshot = state.inventory.map((entry) => ({
    ...entry,
    ...(entry.affixes ? { affixes: entry.affixes.map((af) => ({ ...af })) } : {}),
  }));
  const prevCodexItems = Array.isArray(state.codex?.items) ? [...state.codex.items] : undefined;
  const prevV12 = state.volume12
    ? {
        progress: state.volume12.v12GatherResonanceProgress,
        settledIds: Array.isArray(state.volume12.v12GatherResonanceSettledIds)
          ? [...state.volume12.v12GatherResonanceSettledIds]
          : undefined,
        nextSeq: state.volume12.v12GatherResonanceNextSeq,
        lastSettledSeq: state.volume12.v12GatherResonanceLastSettledSeq,
        lastSettledAt: state.volume12.v12GatherResonanceLastSettledAt,
      }
    : null;

  const rollbackFullCycle = () => {
    activity.progressSec = curProgressSec;
    state.inventory = inventorySnapshot;
    if (prevCodexItems && state.codex) {
      state.codex.items = prevCodexItems;
    }
    if (state.volume12 && prevV12) {
      state.volume12.v12GatherResonanceProgress = prevV12.progress;
      state.volume12.v12GatherResonanceSettledIds = prevV12.settledIds;
      state.volume12.v12GatherResonanceNextSeq = prevV12.nextSeq;
      state.volume12.v12GatherResonanceLastSettledSeq = prevV12.lastSettledSeq;
      state.volume12.v12GatherResonanceLastSettledAt = prevV12.lastSettledAt;
    }
  };

  activity.progressSec = nextProgressSec - effectiveDuration;
  const beforeMainQty = getItemCount(state, action.outputItemId);
  const mainAdded = addItemToInventory(state, action.outputItemId, finalQty);
  const afterMainQty = getItemCount(state, action.outputItemId);
  if (
    !mainAdded ||
    !Number.isSafeInteger(beforeMainQty) ||
    !Number.isSafeInteger(afterMainQty) ||
    afterMainQty !== beforeMainQty + finalQty
  ) {
    rollbackFullCycle();
    return {
      valid: true,
      completed: false,
      action,
      finalQty: 0,
      isDouble: false,
      mBonus,
      gBonus,
      resonanceBonus: emptyResonance,
    };
  }

  let resonanceBonus = emptyResonance;
  const settleCheckNow = authCtx ? authCtx.trustedWallNowMs : options.now;
  if (validateV12GatherSettlePermissions(state, action, settleCheckNow).ok) {
    const res = commitOnlineV12GatherPlanAtomic(state, action);
    if (!res.ok) {
      rollbackFullCycle();
      return {
        valid: true,
        completed: false,
        action,
        finalQty: 0,
        isDouble: false,
        mBonus,
        gBonus,
        resonanceBonus: emptyResonance,
      };
    }
    resonanceBonus = {
      triggered: res.triggered,
      bonusCount: res.bonusCount,
      itemId: res.itemId,
      prevProgress: res.prevProgress,
      nextProgress: res.nextProgress,
    };
  }

  return {
    valid: true,
    completed: true,
    action,
    finalQty,
    isDouble,
    mBonus,
    gBonus,
    resonanceBonus,
  };
}

/**
 * Advances the simulation at 1X / 2X / 5X / 10X speed by subdividing into
 * accurate <= 0.2s sub-steps so high-speed combat, gathering, crafting, and
 * cooldowns never skip actions or tunnel.
 */
export function advanceGame(
  state: GameState,
  rawDt: number,
  options: {
    now: number;
    speedMultiplier?: number;
    rng?: () => number;
    timeMode?: 'wall_clock' | 'simulated';
  }
): TickEvents {
  if (
    !options ||
    !isValidNowTimestamp(options.now) ||
    options.now > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
  ) {
    return makeIdleTickEvents(state);
  }
  const writeGate = checkGlobalSaveWriteAccess(state, options.now, '引擎步进');
  if (!writeGate.allowed) {
    return makeIdleTickEvents(state, true);
  }

  const safeRawDt = typeof rawDt === 'number' && Number.isFinite(rawDt) ? rawDt : 0;
  const speedMultiplier =
    typeof options.speedMultiplier === 'number' && Number.isFinite(options.speedMultiplier)
      ? options.speedMultiplier
      : 1;
  const rng = options.rng ?? Math.random;
  const clampedRealDt = Math.max(0, Math.min(safeRawDt, 0.5));
  const safeSpeed = Math.max(1, Math.min(10, speedMultiplier));
  let remaining = clampedRealDt * safeSpeed;
  const maxStep = 0.2;

  let remainingV12BudgetSec = remaining;
  if (options.timeMode !== 'simulated') {
    const v12LastAt = state.volume12?.v12CorruptionLastSettledAt;
    if (typeof v12LastAt === 'number' && Number.isFinite(v12LastAt)) {
      if (options.now <= v12LastAt) {
        remainingV12BudgetSec = 0;
      } else {
        remainingV12BudgetSec = Math.min(
          remaining,
          ((options.now - v12LastAt) / 1000) * safeSpeed
        );
      }
    }
  }

  // Independent authoritative V12 online gathering budget:
  // ALWAYS derived strictly from engine-internal trusted wall clock (Date.now())
  // & persisted watermarks; caller options.now / timeMode NEVER affect V12 gathering budget.
  // Only invoked when the current activity is an official V12 gathering action so
  // non-gathering deterministic simulation systems never touch Date.now().
  const gatherAct = state.activity?.type === 'gathering' ? state.activity : null;
  const activeGatherAction = gatherAct
    ? GATHERING_ACTIONS.find(
        (a) => a.id === gatherAct.actionId && a.skillId === gatherAct.skillId
      )
    : undefined;
  const isV12OfficialGatheringActive = isOfficialV12GatheringAction(activeGatherAction);

  if (isV12OfficialGatheringActive) {
    const trustedV12GatherWallNowMs = readTrustedV12OnlineWallClockNowMs();
    let trustedV12GatherBudgetSec = 0;
    const prevGatherOnlineAt = sanitizeV12GatherOnlineLastTickAt(
      state.volume12?.v12GatherOnlineLastTickAt
    );
    const settledAtFloor = sanitizeV12GatherResonanceLastSettledAt(
      state.volume12?.v12GatherResonanceLastSettledAt
    );
    const prevOfflineMetaAt =
      typeof state.offlineMeta?.lastSettledAt === 'number' &&
      Number.isFinite(state.offlineMeta.lastSettledAt) &&
      state.offlineMeta.lastSettledAt > 0 &&
      state.offlineMeta.lastSettledAt <= V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
        ? Math.floor(state.offlineMeta.lastSettledAt)
        : 0;
    const gatherFloor = Math.max(prevGatherOnlineAt, settledAtFloor, prevOfflineMetaAt);
    if (trustedV12GatherWallNowMs <= 0) {
      trustedV12GatherBudgetSec = 0;
    } else if (gatherFloor <= 0) {
      trustedV12GatherBudgetSec = 0;
      if (state.volume12) {
        state.volume12.v12GatherOnlineLastTickAt = trustedV12GatherWallNowMs;
      }
    } else if (trustedV12GatherWallNowMs <= gatherFloor) {
      trustedV12GatherBudgetSec = 0;
    } else {
      trustedV12GatherBudgetSec = Math.min(
        remaining,
        ((trustedV12GatherWallNowMs - gatherFloor) / 1000) * safeSpeed
      );
    }

    advanceGameOnlineGatherContextByState.set(state, {
      trustedWallNowMs: trustedV12GatherWallNowMs,
      totalBudgetSec: trustedV12GatherBudgetSec,
      remainingBudgetSec: trustedV12GatherBudgetSec,
      consumedBudgetSec: 0,
      gatherFloorMs: gatherFloor,
    });
  } else {
    advanceGameOnlineGatherContextByState.delete(state);
  }

  const agg: TickEvents = makeIdleTickEvents(state, false);
  try {
    while (remaining > 0.0001) {
      const step = Math.min(remaining, maxStep);
      remaining -= step;
      const stepV12Budget =
        remainingV12BudgetSec > 0 ? Math.min(step, remainingV12BudgetSec) : 0;
      remainingV12BudgetSec = Math.max(0, remainingV12BudgetSec - stepV12Budget);
      const ev = tickGame(state, step, {
        now: options.now,
        rng,
        timeMode: options.timeMode,
        _v12FrameBudgetSec: stepV12Budget,
      });
      if (ev.playerHit) agg.playerHit = true;
      if (ev.monsterHit) agg.monsterHit = true;
      if (ev.killed) agg.killed = true;
      if (ev.gathered) agg.gathered = true;
      if (ev.crafted) agg.crafted = true;
      if (ev.terminalTriggered) {
        agg.terminalTriggered = true;
        if (ev.terminalTransitionedThisTick) {
          agg.terminalTransitionedThisTick = true;
        }
        break;
      }
    }
  } finally {
    advanceGameOnlineGatherContextByState.delete(state);
  }

  if (!agg.terminalTriggered && safeSpeed > 1 && state.bossRespawns) {
    const extraMs = (safeSpeed - 1) * clampedRealDt * 1000;
    const nowMs = options.now;
    for (const [mid, untilMs] of Object.entries(state.bossRespawns)) {
      if (untilMs > nowMs) {
        const nextUntil = untilMs - extraMs;
        if (nextUntil <= nowMs) {
          delete state.bossRespawns[mid];
        } else {
          state.bossRespawns[mid] = nextUntil;
        }
      }
    }
  }

  return agg;
}

/**
 * Pure simulation tick (mutates a cloned draft or live state in place).
 * Clamps dt to avoid tunneling spikes.
 */
export function tickGame(
  state: GameState,
  rawDt: number,
  options: {
    now: number;
    rng?: () => number;
    timeMode?: 'wall_clock' | 'simulated';
    _v12FrameBudgetSec?: number;
  }
): TickEvents {
  if (
    !options ||
    !isValidNowTimestamp(options.now) ||
    options.now > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
  ) {
    return makeIdleTickEvents(state);
  }
  const writeGate = checkGlobalSaveWriteAccess(state, options.now, '单帧模拟');
  if (!writeGate.allowed) {
    return makeIdleTickEvents(state, true);
  }

  const rng = options.rng ?? Math.random;
  const safeRawDt = typeof rawDt === 'number' && Number.isFinite(rawDt) ? rawDt : 0;
  const dt = Math.max(0, Math.min(safeRawDt, 1.0));
  const events: TickEvents = makeIdleTickEvents(state, false);
  if (dt <= 0) return events;

  // Volume 12: Online corruption exposure settled FIRST; wall-clock dedup skips already-settled offline window.
  if (isModEnabled(state, 'perfect_zhetian') && isV12Map(state.currentMapId)) {
    let v12Dt = dt;
    if (options._v12FrameBudgetSec !== undefined) {
      v12Dt = Math.max(0, Math.min(dt, options._v12FrameBudgetSec));
    } else if (options.timeMode !== 'simulated') {
      const v12LastAt = state.volume12?.v12CorruptionLastSettledAt;
      if (typeof v12LastAt === 'number' && Number.isFinite(v12LastAt)) {
        v12Dt =
          options.now <= v12LastAt
            ? 0
            : Math.max(0, Math.min(dt, (options.now - v12LastAt) / 1000));
      }
    }
    if (v12Dt > 0) {
      const v12Res = settleV12CorruptionExposure(state, v12Dt, state.currentMapId, {
        isOffline: false,
        now: options.now,
        timeMode: options.timeMode,
      });
      if (v12Res.terminalTriggered) {
        events.terminalTriggered = true;
        events.terminalTransitionedThisTick = v12Res.terminalTransitioned;
        return events;
      }
    }
  }

  state.statsTracker.totalPlaySeconds += dt;
  tickExplorationTimers(state, dt, { settledVia: 'online', now: options.now });

  // Volume 11: Unified deterministic corruption exposure (T = simulation dt * gameSpeed)
  if (isModEnabled(state, 'perfect_zhetian') && isV11Map(state.currentMapId)) {
    const expRes = settleV11CorruptionExposure(state, dt, state.currentMapId);
    if (expRes.triggeredCriticalRetreat) {
      return events;
    }
  }

  const stats = computeDerivedStats(state);
  syncLeaderboardPeakCombatPower(state, stats.combatPower, options.now);

  // Out-of-combat passive regeneration & non-combat XII-24 break-window countdown
  if (state.activity.type !== 'combat') {
    state.currentHp = Math.min(stats.maxHp, state.currentHp + stats.maxHp * 0.06 * dt);
    state.currentQi = Math.min(stats.maxQi, state.currentQi + stats.maxQi * 0.08 * dt);
    if (
      state.currentMapId === VOLUME12_ALTAR_FINAL_MAP_ID &&
      state.volume12?.altarFinalBattle?.active
    ) {
      advanceAltarBreakWindow(state, dt, {
        now: options.now,
        source: 'online_tick',
      });
    }
  }

  if (state.activity.type === 'combat') {
    const cRes = tickCombat(state, dt, rng, options.now);
    events.playerHit = cRes.playerHit;
    events.monsterHit = cRes.monsterHit;
    events.killed = cRes.killed;
    if (cRes.killed) {
      syncLeaderboardPeakCombatPower(state, undefined, options.now);
    }
    return events;
  }

  if (state.activity.type === 'cultivating') {
    if (state.activity.mode === 'qiBreathingTrain' || state.activity.mode === 'fiveElementsTrain') {
      const targetSkill = state.activity.mode === 'qiBreathingTrain' ? 'qiBreathing' : 'fiveElements';
      state.cultivationXp += stats.cultivationRate * 0.65 * dt;
      // Exact 240h Lv.1 -> Lv.99 rate at 1x speed (not inflated by skillXpMult)
      const branchXp = getImmortalBranchXpPerSec() * dt;
      const skRes = addSkillXp(state.skills[targetSkill], branchXp, targetSkill);
      state.skills[targetSkill] = skRes.next;
      if (skRes.levelsGained > 0) {
        appendLog(
          state,
          'skill',
          `仙道专修精进！【${SKILLS[targetSkill].name}】提升至 Lv.${skRes.next.level}！`,
          'gold'
        );
      }
      state.spiritRoot.spiritQi = Math.min(
        state.spiritRoot.maxSpiritQi,
        state.spiritRoot.spiritQi + 10 * dt
      );
      return events;
    }

    const rate = stats.cultivationRate * 1.35;
    state.cultivationXp += rate * dt;

    // Slowly train internalQi & qiBreathing while meditating
    const iqGain = (1.6 + stats.attributes.comprehension * 0.08) * dt * stats.skillXpMult;
    state.skills.internalQi = addSkillXp(state.skills.internalQi, iqGain, 'internalQi').next;
    if (state.stage === 'immortal') {
      state.skills.qiBreathing = addSkillXp(state.skills.qiBreathing, iqGain * 1.2, 'qiBreathing').next;
      state.spiritRoot.spiritQi = Math.min(
        state.spiritRoot.maxSpiritQi,
        state.spiritRoot.spiritQi + 8 * dt
      );
    }
    return events;
  }

  if (state.activity.type === 'gathering') {
    const stepRes = executeOnlineGatheringStepInternal(state, dt, {
      now: options.now,
      rng,
    });
    if (!stepRes.valid || !stepRes.action) {
      state.activity = { type: 'idle' };
      return events;
    }
    if (!stepRes.completed) {
      return events;
    }

    const action = stepRes.action;
    const mBonus = stepRes.mBonus!;
    const gBonus = stepRes.gBonus!;
    const finalQty = stepRes.finalQty;
    const isDouble = stepRes.isDouble;
    events.gathered = true;

    notifyQuestEvent(state, { type: 'gather', itemId: action.outputItemId, count: finalQty });

    let resonanceMsg = '';
    if (
      stepRes.resonanceBonus.triggered &&
      stepRes.resonanceBonus.itemId &&
      stepRes.resonanceBonus.bonusCount > 0
    ) {
      notifyQuestEvent(state, {
        type: 'gather',
        itemId: stepRes.resonanceBonus.itemId,
        count: stepRes.resonanceBonus.bonusCount,
      });
      resonanceMsg = `，【玄渊析矿印】共鸣析出【${ITEMS[stepRes.resonanceBonus.itemId]?.name}】×${stepRes.resonanceBonus.bonusCount}！`;
    }

    let rareMsg = '';
    let rareAddedQty = 0;
    if (
      action.rareDrop &&
      rng() < action.rareDrop.chance + mBonus.rareDropBonus + gBonus.rareDropBonusPct
    ) {
      if (addItemToInventory(state, action.rareDrop.itemId, 1)) {
        rareAddedQty = 1;
        notifyQuestEvent(state, { type: 'gather', itemId: action.rareDrop.itemId, count: 1 });
        rareMsg = `，额外发现稀有材料【${ITEMS[action.rareDrop.itemId]?.name}】！`;
      }
    }

    const currentSkillLvl = state.skills[action.skillId]?.level ?? 1;
    const effGatherMult = getEffectiveGatheringXpMult(stats.skillXpMult, currentSkillLvl);
    const xpGain = Math.round(action.xpGain * effGatherMult);
    const skRes = addSkillXp(state.skills[action.skillId], xpGain, action.skillId);
    state.skills[action.skillId] = skRes.next;
    const mRes = addMasteryXp(state.mastery[action.id], action.masteryXpGain);
    state.mastery[action.id] = mRes.next;
    state.statsTracker.totalGathered += 1;

    if (isOfficialV12GatheringAction(action) && state.volume12) {
      const prevLedger = state.volume12.v12GatherLedger ?? {
        totalV12Gathers: 0,
        mainOutputs: {},
        byproducts: {},
        rareDrops: {},
      };
      prevLedger.totalV12Gathers = (prevLedger.totalV12Gathers ?? 0) + 1;
      prevLedger.mainOutputs[action.outputItemId] =
        (prevLedger.mainOutputs[action.outputItemId] ?? 0) + finalQty;
      if (
        stepRes.resonanceBonus.triggered &&
        stepRes.resonanceBonus.itemId &&
        stepRes.resonanceBonus.bonusCount > 0
      ) {
        prevLedger.byproducts[stepRes.resonanceBonus.itemId] =
          (prevLedger.byproducts[stepRes.resonanceBonus.itemId] ?? 0) +
          stepRes.resonanceBonus.bonusCount;
      }
      if (rareAddedQty > 0 && action.rareDrop) {
        prevLedger.rareDrops[action.rareDrop.itemId] =
          (prevLedger.rareDrops[action.rareDrop.itemId] ?? 0) + rareAddedQty;
      }
      state.volume12.v12GatherLedger = prevLedger;
    }

    appendLog(
      state,
      'skill',
      `${action.name}完成：获得【${ITEMS[action.outputItemId]?.name}】×${finalQty}${isDouble ? '(双倍)' : ''}${resonanceMsg}${rareMsg}`,
      skRes.levelsGained > 0 ? 'gold' : undefined
    );
    if (skRes.levelsGained > 0) {
      appendLog(
        state,
        'skill',
        `【${SKILLS[action.skillId].name}】提升至 Lv.${skRes.next.level}！`,
        'gold'
      );
    }
    return events;
  }

  if (state.activity.type === 'crafting') {
    const currentRecipeId = state.activity.recipeId;
    const recipe = CRAFTING_RECIPES.find((r) => r.id === currentRecipeId);
    if (!recipe || !checkV12RecipeAuthority(state, recipe).ok) {
      state.activity = { type: 'idle' };
      return events;
    }
    // Check ingredients before ticking completion (bag + equipped non-stackable equipment)
    if (!hasCraftingIngredients(state, recipe).ok) {
      appendLog(state, 'system', `材料耗尽，停止制作【${recipe.name}】。`);
      state.activity = { type: 'idle' };
      return events;
    }

    const masteryLvl = state.mastery[recipe.id]?.level ?? 1;
    const mBonus = getMasteryBonuses(masteryLvl);
    const effectiveDuration = Math.max(0.8, recipe.durationSec / mBonus.speedMult);
    state.activity.progressSec += dt;

    if (state.activity.progressSec >= effectiveDuration) {
      state.activity.progressSec -= effectiveDuration;
      events.crafted = true;

      const preserved = rng() < mBonus.preserveResourceChance;
      const { consumedEquippedSlots } = consumeCraftingIngredients(state, recipe, preserved);

      const outDef = ITEMS[recipe.outputItemId];
      const bonusQty =
        outDef?.stackable && rng() < mBonus.doubleYieldChance ? 1 : 0;
      const outQty = recipe.outputQty + bonusQty;
      const added = addItemToInventory(state, recipe.outputItemId, outQty, {
        upgradeChance: mBonus.rarityUpgradeChance,
        rng,
      });

      let inPlaceUpgraded = false;
      if (added && outDef?.category === 'equipment' && outDef.slot && consumedEquippedSlots.length > 0) {
        const matched = consumedEquippedSlots.find((rec) =>
          areSlotsCompatibleForInPlaceUpgrade(rec.slot, outDef.slot!)
        );
        if (matched) {
          placeCraftedEquipmentInSlot(state, added, matched.slot, matched.locked);
          notifyQuestEvent(state, { type: 'equip', slot: matched.slot });
          inPlaceUpgraded = true;
        }
      }

      const xpGain = Math.round(recipe.xpGain * stats.skillXpMult);
      const skRes = addSkillXp(state.skills[recipe.skillId], xpGain, recipe.skillId);
      state.skills[recipe.skillId] = skRes.next;
      const mRes = addMasteryXp(state.mastery[recipe.id], recipe.masteryXpGain);
      state.mastery[recipe.id] = mRes.next;
      state.statsTracker.totalCrafted += 1;

      notifyQuestEvent(state, {
        type: 'craft',
        skillId: recipe.skillId,
        itemId: recipe.outputItemId,
        count: 1,
      });
      checkAndGrantAchievements(state);

      const rarityPrefix =
        added && outDef?.category === 'equipment'
          ? `[${RARITY_META[added.rarity].name}]`
          : '';
      const equipTag = inPlaceUpgraded ? '（原地进阶已自动换装）' : '';
      appendLog(
        state,
        'loot',
        `制作成功：获得 ${rarityPrefix}【${outDef?.name}】×${outQty}${preserved ? '（精通省料）' : ''}${equipTag}！`,
        added && ['fine', 'rare', 'epic', 'legendary', 'artifact', 'immortal', 'primordial'].includes(added.rarity)
          ? 'rare'
          : 'jade'
      );
      if (skRes.levelsGained > 0) {
        appendLog(
          state,
          'skill',
          `【${SKILLS[recipe.skillId].name}】提升至 Lv.${skRes.next.level}！`,
          'gold'
        );
      }

      // Auto-stop if materials for next craft are insufficient
      if (!hasCraftingIngredients(state, recipe).ok) {
        state.activity = { type: 'idle' };
        appendLog(state, 'system', `材料已用尽，【${recipe.name}】制作队列完成。`);
      }
    }
    return events;
  }

  if (state.activity.type === 'c06_purification_idle') {
    const idleRes = settleV12C06PurificationIdleCycles(state, {
      now: options.now,
      source: 'online',
    });
    if (idleRes.settled) {
      appendLog(state, 'realm', idleRes.message, 'jade');
    }
    return events;
  }

  return events;
}
