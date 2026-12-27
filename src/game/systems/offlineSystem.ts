import { V11_SAFE_HUB_MAP_ID, XI_PROJECTION_BOSS_ID } from '../data/aboveHeavensSystemsData';
import { BOSS_CATEGORY_TO_MARROW_ID } from '../data/ascensionGearChainData';
import { ITEMS } from '../data/items';
import { MAPS, MONSTERS } from '../data/maps';
import { CRAFTING_RECIPES, GATHERING_ACTIONS, SKILLS } from '../data/skills';
import { TALENTS } from '../data/talentsData';
import { TECHNIQUES } from '../data/techniques';
import {
  GameState,
  GatheringAction,
  OfflineReport,
  SkillId,
  V12GatherCompletionCredential,
} from '../types';
import { recordBossCategoryKill, resolveBossCategory } from './bossCategorySystem';
import { recordCharacterSideQuestKill, syncAllWorldLore } from './characterAppearanceSystem';
import { ensureCombatBuildState, getActiveSkillsForStrategy } from './combatBuildSystem';
import {
  checkBossAvailability,
  getEffectiveRespawnSec,
  resolveCombatDefeatRetreatTarget,
} from './combatSystem';
import { clearV12C05CombatRuntime } from './volume12C05CombatMech';
import { clearV12C06CombatRuntime } from './volume12C06CombatMech';
import { isV12C06EntityId } from '../data/volume12Content06FrozenData';
import { settleV12C05CombatVictoryRewards } from './volume12Content05System';
import { settleV12C06PurificationIdleCycles } from './volume12Content06System';
import {
  abortCopperCoffinInFlightSession,
  isCopperCoffinBossTarget,
  isLegacyCopperCoffinTarget,
  sanitizeLegacyCopperCoffinActivity,
  V12_C06_COPPER_COFFIN_ONLINE_ONLY_REASON,
  V12_C06_COPPER_COFFIN_UNAVAILABLE_REASON,
} from './volume12Content06State';
import { getElementCombatMultiplier } from './elementSystem';
import { computeDaoOfflineModifiers, hasDaoKeystone } from './daoTreeSystem';
import { tickExplorationTimers } from './explorationSystem';
import {
  addItemToInventory,
  areSlotsCompatibleForInPlaceUpgrade,
  ConsumedEquippedSlotRecord,
  findEquippedSlotByItemId,
  getCraftingAvailableItemCount,
  getItemCount,
  isNonStackableEquipmentId,
  placeCraftedEquipmentInSlot,
  removeItemFromInventory,
} from './inventorySystem';
import { getDisplayMonster, isModEnabled } from './modSystem';
import {
  getDropPityKey,
  getDropPityThreshold,
  getEffectiveDropChance,
} from './pityAndSupplySystem';
import {
  appendLog,
  autoOfferMainQuests,
  checkAndGrantAchievements,
  checkAndGrantPets,
  grantActivePetXpFromKill,
  grantPlayerXp,
  notifyQuestEvent,
  syncQuestProgress,
  syncUnlockedMaps,
} from './questSystem';
import {
  addMasteryXp,
  addSkillXp,
  getEffectiveGatheringXpMult,
  getGatheringSkillBonuses,
  getImmortalBranchXpPerSec,
  getMasteryBonuses,
  getWeaponSkillId,
} from './skillSystem';
import { computeDerivedStats } from './statsSystem';
import { syncLeaderboardPeakCombatPower } from './leaderboardSystem';
import { advanceTalentsComprehensionOnKill, grantTalentFromDrop } from './talentsSystem';
import { getKunpengActiveBonuses, syncTenFiendsProgress } from './tenFiendsSystem';
import { refreshVirtualGodFatigue } from './virtualGodRealmSystem';
import { recordV11CombatVictory } from './aboveHeavensSystem';
import {
  computeExpectedActiveSkillMult,
  computeV11WeirdDamageMultiplier,
  getV11CorruptionDamageTakenMult,
} from './v11CombatBalance';
import {
  isMultiPhaseMonster,
  simulateOfflineMultiPhaseBossEncounter,
} from './bossPhaseEngine';
import { isV12C03CombatMechMonster } from './volume12C03CombatMech';
import { clearV12C04CombatRuntime, isV12C04CombatMechMonster } from './volume12C04CombatMech';
import { evaluateV12C03RevivalEffectiveParams } from './volume12Content03System';
import { grantPlotFlag } from './plotProgressSystem';
import {
  computeTimeToCriticalRetreat,
  computeV11CorruptionRatePerSec,
  isV11HazardMap,
  isV11Map,
  settleV11CorruptionExposure,
} from './v11CorruptionSystem';
import {
  isV12OnlineOnlyEndgameTarget,
  VOLUME12_ALTAR_FINAL_MAP_ID,
} from '../data/volume12WorldData';
import {
  advanceAltarBreakWindow,
  checkGlobalSaveWriteAccess,
  checkV12GatheringAccess,
  checkV12OperationAuthority,
  checkV12RecipeAuthority,
  evaluateV12CombatMechFactor,
  isOfficialV12GatheringAction,
  isV12Map,
  isValidNowTimestamp,
  MAX_V12_OFFLINE_GATHER_COMPLETIONS,
  prepareV12GatherResonancePlan,
  PreparedV12GatherResonancePlan,
  recordV12CombatVictory,
  resolveUnifiedOfflineWindow,
  runWithV12OfflineSettlementContext,
  sanitizeV12GatherResonanceLastSettledAt,
  sanitizeV12GatherResonanceProgress,
  sanitizeV12WindowLastTickAt,
  settleV12CorruptionExposure,
  syncVolume12Progress,
  UnifiedOfflineWindowResult,
  V12_WINDOW_MAX_CREDIBLE_CLOCK_MS,
  validateV12GatherSettlePermissions,
} from './volume12System';

export const MAX_OFFLINE_SECONDS = 24 * 60 * 60; // 24 hours cap

const issuedOfflineV12GatherCredentials = new WeakMap<
  V12GatherCompletionCredential,
  {
    readonly plan: PreparedV12GatherResonancePlan;
    consumed: boolean;
  }
>();

interface OfflineGatherBatchInternalResult {
  valid: boolean;
  settled: boolean;
  action?: GatheringAction;
  completions: number;
  totalOut: number;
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

function commitOfflineV12GatherPlanAtomic(
  state: GameState,
  action: GatheringAction,
  params: {
    completions: number;
    offlineBatchId: string;
    batchEndAt: number;
    now: number;
  }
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
  const plan = prepareV12GatherResonancePlan(state, action, {
    source: 'offline',
    verifiedCompletions: params.completions,
    offlineBatchId: params.offlineBatchId,
    batchEndAt: params.batchEndAt,
    now: params.now,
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
    source: 'offline',
    offlineBatchId: plan.offlineBatchId,
    verifiedCompletions: plan.verifiedCompletions,
    issuedAt: plan.issuedAt,
    consumed: false,
  });
  issuedOfflineV12GatherCredentials.set(credential, { plan, consumed: false });

  const reg = issuedOfflineV12GatherCredentials.get(credential);
  if (
    !reg ||
    reg.consumed ||
    credential.consumed ||
    reg.plan.credentialId !== credential.credentialId ||
    state.saveId?.trim() !== reg.plan.saveId ||
    (typeof state.version === 'number' ? state.version : 0) !== reg.plan.saveVersion ||
    !validateV12GatherSettlePermissions(state, action, params.now).ok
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

function executeOfflineGatheringBatchInternal(
  state: GameState,
  options: {
    now: number;
    win: UnifiedOfflineWindowResult;
    maxGatherSec?: number;
  }
): OfflineGatherBatchInternalResult {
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
    !options.win ||
    !isValidNowTimestamp(options.now) ||
    options.now > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
  ) {
    return {
      valid: false,
      settled: false,
      completions: 0,
      totalOut: 0,
      resonanceBonus: emptyResonance,
    };
  }
  if (!checkGlobalSaveWriteAccess(state, options.now, '离线采集结算').allowed) {
    return {
      valid: false,
      settled: false,
      completions: 0,
      totalOut: 0,
      resonanceBonus: emptyResonance,
    };
  }
  if (state.activity?.type !== 'gathering') {
    return {
      valid: false,
      settled: false,
      completions: 0,
      totalOut: 0,
      resonanceBonus: emptyResonance,
    };
  }

  const gatherActivity = state.activity;
  const currentActionId = gatherActivity.actionId;
  const action = GATHERING_ACTIONS.find(
    (a) => a.id === currentActionId && a.skillId === gatherActivity.skillId
  );
  const gatherTargetMap = MAPS[action?.reqMapId ?? state.currentMapId];
  const gatherMapIdCheck = action?.reqMapId ?? state.currentMapId;
  const v12GatherAuth =
    !!action &&
    checkV12GatheringAccess(state, action).ok &&
    (!isV12Map(gatherMapIdCheck) ||
      !isModEnabled(state, 'perfect_zhetian') ||
      checkV12OperationAuthority(state, 'map_travel', gatherMapIdCheck, options.now).ok);
  if (
    !action ||
    !v12GatherAuth ||
    (action.modId && !isModEnabled(state, action.modId)) ||
    gatherTargetMap?.restrictedReference ||
    gatherTargetMap?.zoneType === 'restricted_reference'
  ) {
    return {
      valid: false,
      settled: false,
      completions: 0,
      totalOut: 0,
      resonanceBonus: emptyResonance,
    };
  }

  let effectiveGatherSec = options.win.durationSec;
  if (typeof options.maxGatherSec === 'number' && Number.isFinite(options.maxGatherSec)) {
    effectiveGatherSec = Math.max(0, Math.min(effectiveGatherSec, Math.floor(options.maxGatherSec)));
  }

  const isOfficialV12Action = isOfficialV12GatheringAction(action);
  let effectiveBatchStart = options.win.effectiveStart;
  if (isOfficialV12Action) {
    const v12GatherWatermark = sanitizeV12GatherResonanceLastSettledAt(
      state.volume12?.v12GatherResonanceLastSettledAt
    );
    effectiveBatchStart = Math.max(options.win.effectiveStart, v12GatherWatermark);
    const unconsumedV12Sec = Math.max(0, Math.floor((options.now - effectiveBatchStart) / 1000));
    effectiveGatherSec = Math.min(effectiveGatherSec, unconsumedV12Sec);
  }

  const masteryLvl = state.mastery[action.id]?.level ?? 1;
  const mBonus = getMasteryBonuses(masteryLvl);
  const gBonus = getGatheringSkillBonuses(state.skills[action.skillId]?.level ?? 1);
  const effectiveDur = Math.max(
    0.6,
    action.durationSec / (mBonus.speedMult * (1 + gBonus.speedBonusPct))
  );
  const completions = Math.min(
    MAX_V12_OFFLINE_GATHER_COMPLETIONS,
    Math.floor(effectiveGatherSec / effectiveDur)
  );
  if (completions <= 0 || !Number.isSafeInteger(completions)) {
    return {
      valid: true,
      settled: false,
      action,
      completions: 0,
      totalOut: 0,
      mBonus,
      gBonus,
      resonanceBonus: emptyResonance,
    };
  }

  const avgQty = (action.outputQty[0] + action.outputQty[1]) / 2;
  const totalOut = Math.max(
    1,
    Math.round(completions * avgQty * (1 + gBonus.yieldBonusPct) * (1 + mBonus.doubleYieldChance))
  );
  if (!Number.isSafeInteger(totalOut) || totalOut <= 0) {
    return {
      valid: true,
      settled: false,
      action,
      completions: 0,
      totalOut: 0,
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

  const rollbackFullBatch = () => {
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

  const beforeMainQty = getItemCount(state, action.outputItemId);
  const mainAdded = addItemToInventory(state, action.outputItemId, totalOut);
  const afterMainQty = getItemCount(state, action.outputItemId);
  if (
    !mainAdded ||
    !Number.isSafeInteger(beforeMainQty) ||
    !Number.isSafeInteger(afterMainQty) ||
    afterMainQty !== beforeMainQty + totalOut
  ) {
    rollbackFullBatch();
    return {
      valid: true,
      settled: false,
      action,
      completions: 0,
      totalOut: 0,
      mBonus,
      gBonus,
      resonanceBonus: emptyResonance,
    };
  }

  let resonanceBonus = emptyResonance;
  if (validateV12GatherSettlePermissions(state, action, options.now).ok) {
    const offlineBatchId = `v12_off_gather_${state.saveId}_${effectiveBatchStart}_${Math.floor(options.now)}_${action.id}`;
    const res = commitOfflineV12GatherPlanAtomic(state, action, {
      completions,
      offlineBatchId,
      batchEndAt: options.now,
      now: options.now,
    });
    if (!res.ok) {
      rollbackFullBatch();
      return {
        valid: true,
        settled: false,
        action,
        completions: 0,
        totalOut: 0,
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
    settled: true,
    action,
    completions,
    totalOut,
    mBonus,
    gBonus,
    resonanceBonus,
  };
}

/**
 * Statistical offline progress simulation (fast O(1) math, never runs 50k frame ticks).
 * Prevents infinite death loops by calculating survival time and retreating safely if needed.
 */
export function calculateAndApplyOfflineProgress(
  state: GameState,
  elapsedSecondsRaw: number,
  options: {
    now: number;
    windowStartAt?: number;
    rng?: () => number;
  }
): OfflineReport | null {
  return runWithV12OfflineSettlementContext(state, () =>
    calculateAndApplyOfflineProgressInternal(state, elapsedSecondsRaw, options)
  );
}

function calculateAndApplyOfflineProgressInternal(
  state: GameState,
  elapsedSecondsRaw: number,
  options: {
    now: number;
    windowStartAt?: number;
    rng?: () => number;
  }
): OfflineReport | null {
  if (
    !options ||
    !isValidNowTimestamp(options.now) ||
    options.now > V12_WINDOW_MAX_CREDIBLE_CLOCK_MS
  ) {
    return null;
  }
  const settlementNow = options.now;
  const writeGate = checkGlobalSaveWriteAccess(state, settlementNow, '离线历练结算');
  if (!writeGate.allowed) {
    return null;
  }
  const rng = options.rng ?? Math.random;
  if (!Number.isFinite(elapsedSecondsRaw) || elapsedSecondsRaw <= 0) {
    return null;
  }

  const win = resolveUnifiedOfflineWindow(state, elapsedSecondsRaw, {
    now: settlementNow,
    windowStartAt: options.windowStartAt,
  });
  if (!win) {
    return null;
  }
  const { effectiveStart, durationSec, cappedAt24h } = win;

  const initialMapId = state.currentMapId;
  let v12ExposureMapId = initialMapId;
  let v12ExposureSec = durationSec;

  const stats = computeDerivedStats(state);

  const skillBefore: Record<string, number> = {};
  (Object.keys(state.skills) as SkillId[]).forEach((k) => {
    skillBefore[k] = state.skills[k].level;
  });

  const itemTotals: Record<string, number> = {};
  const recordItem = (itemId: string, qty: number) => {
    itemTotals[itemId] = (itemTotals[itemId] ?? 0) + qty;
  };

  let kills = 0;
  let xpGained = 0;
  let cultivationGained = 0;
  let copperGained = 0;
  let spiritStonesGained = 0;
  let retreatedSafely = false;
  let retreatReason: string | undefined;
  let retreatMapName: string | undefined;
  let v11CorruptionSummary: OfflineReport['v11CorruptionSummary'];
  let activitySummary = '静坐吐纳';

  const v11StartCorruption = state.aboveHeavens?.v11Corruption ?? 0;
  const modActiveV11 = isModEnabled(state, 'perfect_zhetian') && Boolean(state.aboveHeavens?.enteredAt);
  const onV11SafeHub = modActiveV11 && isV11Map(initialMapId) && !isV11HazardMap(initialMapId);

  if (state.activity.type === 'cultivating' || state.activity.type === 'idle') {
    const rawCultMode = state.activity.type === 'cultivating' ? (state.activity.mode as string | undefined) : undefined;
    const isQiBranchMode = rawCultMode === 'qiBreathingTrain' || rawCultMode === 'qiBreathing';
    const isFiveElemBranchMode = rawCultMode === 'fiveElementsTrain' || rawCultMode === 'fiveElements';
    if (
      state.activity.type === 'cultivating' &&
      (isQiBranchMode || isFiveElemBranchMode)
    ) {
      const targetSkill = isQiBranchMode ? 'qiBreathing' : 'fiveElements';
      activitySummary = `仙道专修：${SKILLS[targetSkill].name}（240h精通）`;
      cultivationGained = Math.floor(stats.cultivationRate * 0.65 * durationSec);
      state.cultivationXp += cultivationGained;
      state.skills[targetSkill] = addSkillXp(
        state.skills[targetSkill],
        getImmortalBranchXpPerSec() * durationSec,
        targetSkill
      ).next;
    } else {
      const modeMult = state.activity.type === 'cultivating' ? 1.35 : 0.45;
      activitySummary =
        state.activity.type === 'cultivating' ? '闭关打坐修炼' : '闲暇调息（基础修为增长）';
      cultivationGained = Math.floor(stats.cultivationRate * modeMult * durationSec);
      state.cultivationXp += cultivationGained;

      const iqXp = Math.floor(durationSec * 0.4 * stats.skillXpMult);
      state.skills.internalQi = addSkillXp(state.skills.internalQi, iqXp, 'internalQi').next;
      if (state.stage === 'immortal') {
        state.skills.qiBreathing = addSkillXp(state.skills.qiBreathing, iqXp, 'qiBreathing').next;
      }
    }
    state.currentHp = stats.maxHp;
    state.currentQi = stats.maxQi;
    if (onV11SafeHub) {
      const rec = settleV11CorruptionExposure(state, durationSec, state.currentMapId);
      v11CorruptionSummary = {
        start: rec.startCorruption,
        end: rec.endCorruption,
        tierLabel: rec.tierLabel,
        triggeredCriticalRetreat: false,
      };
    } else if (modActiveV11 && isV11HazardMap(state.currentMapId)) {
      const exp = settleV11CorruptionExposure(state, durationSec, state.currentMapId, {
        sourceLabel: '离线静修滞留上苍外域',
      });
      v11CorruptionSummary = {
        start: exp.startCorruption,
        end: exp.endCorruption,
        tierLabel: exp.tierLabel,
        triggeredCriticalRetreat: exp.triggeredCriticalRetreat,
      };
      if (exp.triggeredCriticalRetreat) {
        retreatedSafely = true;
        retreatReason = exp.retreatMessage;
        retreatMapName = '上苍·白玉锚界台';
      }
    }
  } else if (state.activity.type === 'gathering') {
    const gatherActivity = state.activity;
    const currentActionId = gatherActivity.actionId;
    const action = GATHERING_ACTIONS.find(
      (a) => a.id === currentActionId && a.skillId === gatherActivity.skillId
    );
    const gatherTargetMap = MAPS[action?.reqMapId ?? state.currentMapId];
    const gatherMapIdCheck = action?.reqMapId ?? state.currentMapId;
    const v12GatherAuth =
      !!action &&
      checkV12GatheringAccess(state, action).ok &&
      (!isV12Map(gatherMapIdCheck) ||
        !isModEnabled(state, 'perfect_zhetian') ||
        checkV12OperationAuthority(state, 'map_travel', gatherMapIdCheck).ok);
    if (
      action &&
      v12GatherAuth &&
      (!action.modId || isModEnabled(state, action.modId)) &&
      !gatherTargetMap?.restrictedReference &&
      gatherTargetMap?.zoneType !== 'restricted_reference'
    ) {
      activitySummary = `${SKILLS[action.skillId].name}：${action.name}`;
      let effectiveGatherSec = durationSec;
      const gatherMapId = action.reqMapId ?? initialMapId;
      if (modActiveV11 && isV11HazardMap(gatherMapId)) {
        const ratePerSec = computeV11CorruptionRatePerSec(state, gatherMapId);
        const timeToRetreat = computeTimeToCriticalRetreat(v11StartCorruption, ratePerSec);
        effectiveGatherSec = Math.max(0, Math.min(durationSec, Math.floor(timeToRetreat + 1e-9)));
      }
      v12ExposureMapId = gatherMapId;
      v12ExposureSec = effectiveGatherSec;

      const batchRes = executeOfflineGatheringBatchInternal(state, {
        now: settlementNow,
        win,
        maxGatherSec: effectiveGatherSec,
      });

      if (modActiveV11 && isV11HazardMap(gatherMapId)) {
        const exp = settleV11CorruptionExposure(state, durationSec, gatherMapId, {
          sourceLabel: `离线采集·${action.name}`,
        });
        v11CorruptionSummary = {
          start: exp.startCorruption,
          end: exp.endCorruption,
          tierLabel: exp.tierLabel,
          triggeredCriticalRetreat: exp.triggeredCriticalRetreat,
        };
        if (exp.triggeredCriticalRetreat) {
          retreatedSafely = true;
          retreatReason = exp.retreatMessage;
          retreatMapName = MAPS[V11_SAFE_HUB_MAP_ID]?.name ?? '上苍·白玉锚界台';
        }
      }

      if (batchRes.settled && batchRes.completions > 0) {
        const completions = batchRes.completions;
        const totalOut = batchRes.totalOut;
        const mBonus = batchRes.mBonus!;
        const gBonus = batchRes.gBonus!;

        recordItem(action.outputItemId, totalOut);
        notifyQuestEvent(state, { type: 'gather', itemId: action.outputItemId, count: totalOut });

        if (
          batchRes.resonanceBonus.triggered &&
          batchRes.resonanceBonus.itemId &&
          batchRes.resonanceBonus.bonusCount > 0
        ) {
          recordItem(batchRes.resonanceBonus.itemId, batchRes.resonanceBonus.bonusCount);
          notifyQuestEvent(state, {
            type: 'gather',
            itemId: batchRes.resonanceBonus.itemId,
            count: batchRes.resonanceBonus.bonusCount,
          });
        }

        let rareAddedOffline = 0;
        if (action.rareDrop) {
          const rareCount = Math.floor(
            completions * (action.rareDrop.chance + mBonus.rareDropBonus + gBonus.rareDropBonusPct)
          );
          if (rareCount > 0 && addItemToInventory(state, action.rareDrop.itemId, rareCount)) {
            rareAddedOffline = rareCount;
            recordItem(action.rareDrop.itemId, rareCount);
            notifyQuestEvent(state, {
              type: 'gather',
              itemId: action.rareDrop.itemId,
              count: rareCount,
            });
          }
        }

        const currentGatherLvl = state.skills[action.skillId]?.level ?? 1;
        const effectiveGatherXpMult = getEffectiveGatheringXpMult(stats.skillXpMult, currentGatherLvl);
        const totalSkillXp = Math.floor(completions * action.xpGain * effectiveGatherXpMult);
        state.skills[action.skillId] = addSkillXp(
          state.skills[action.skillId],
          totalSkillXp,
          action.skillId
        ).next;
        state.mastery[action.id] = addMasteryXp(
          state.mastery[action.id],
          completions * action.masteryXpGain
        ).next;
        state.statsTracker.totalGathered += completions;

        if (isOfficialV12GatheringAction(action) && state.volume12) {
          const prevLedger = state.volume12.v12GatherLedger ?? {
            totalV12Gathers: 0,
            mainOutputs: {},
            byproducts: {},
            rareDrops: {},
          };
          prevLedger.totalV12Gathers = (prevLedger.totalV12Gathers ?? 0) + completions;
          prevLedger.mainOutputs[action.outputItemId] =
            (prevLedger.mainOutputs[action.outputItemId] ?? 0) + totalOut;
          if (
            batchRes.resonanceBonus.triggered &&
            batchRes.resonanceBonus.itemId &&
            batchRes.resonanceBonus.bonusCount > 0
          ) {
            prevLedger.byproducts[batchRes.resonanceBonus.itemId] =
              (prevLedger.byproducts[batchRes.resonanceBonus.itemId] ?? 0) +
              batchRes.resonanceBonus.bonusCount;
          }
          if (rareAddedOffline > 0 && action.rareDrop) {
            prevLedger.rareDrops[action.rareDrop.itemId] =
              (prevLedger.rareDrops[action.rareDrop.itemId] ?? 0) + rareAddedOffline;
          }
          state.volume12.v12GatherLedger = prevLedger;
        }
      }
    }
  } else if (state.activity.type === 'crafting') {
    const currentRecipeId = state.activity.recipeId;
    const recipe = CRAFTING_RECIPES.find((r) => r.id === currentRecipeId);
    const craftSkillLvl = recipe ? (state.skills[recipe.skillId]?.level ?? 1) : 1;
    if (
      recipe &&
      (!recipe.modId || isModEnabled(state, recipe.modId)) &&
      craftSkillLvl >= recipe.reqLevel &&
      checkV12RecipeAuthority(state, recipe).ok
    ) {
      activitySummary = `${SKILLS[recipe.skillId].name}：制作${recipe.name}`;
      const masteryLvl = state.mastery[recipe.id]?.level ?? 1;
      const mBonus = getMasteryBonuses(masteryLvl);
      const effectiveDur = Math.max(0.8, recipe.durationSec / mBonus.speedMult);
      const maxByTime = Math.floor(durationSec / effectiveDur);

      // Compute max craftable from ingredients (non-stackable equipment is never reduced by preserveResourceChance)
      const effectivePreserve = 1 - mBonus.preserveResourceChance;
      let maxByMat = maxByTime;
      for (const ing of recipe.ingredients) {
        const isEquip = isNonStackableEquipmentId(ing.itemId);
        const owned = getCraftingAvailableItemCount(state, ing.itemId).total;
        const perCraft = isEquip ? ing.count : Math.max(0.5, ing.count * effectivePreserve);
        maxByMat = Math.min(maxByMat, Math.floor(owned / perCraft));
      }
      const crafts = Math.max(0, Math.min(maxByTime, maxByMat));

      if (crafts > 0) {
        const consumedEquippedSlots: ConsumedEquippedSlotRecord[] = [];
        for (const ing of recipe.ingredients) {
          const isEquip = isNonStackableEquipmentId(ing.itemId);
          if (!isEquip) {
            const toConsume = Math.min(
              getItemCount(state, ing.itemId),
              Math.max(1, Math.round(crafts * ing.count * effectivePreserve))
            );
            removeItemFromInventory(state, ing.itemId, toConsume);
            continue;
          }

          let remaining = crafts * ing.count;
          const inBag = getItemCount(state, ing.itemId);
          const fromBag = Math.min(inBag, remaining);
          if (fromBag > 0) {
            removeItemFromInventory(state, ing.itemId, fromBag);
            remaining -= fromBag;
          }
          while (remaining > 0) {
            const eqSlot = findEquippedSlotByItemId(state, ing.itemId);
            if (!eqSlot) break;
            const eqEntry = state.equipment[eqSlot];
            consumedEquippedSlots.push({
              slot: eqSlot,
              locked: Boolean(eqEntry?.locked),
            });
            delete state.equipment[eqSlot];
            remaining -= 1;
          }
        }
        const totalOut = crafts * recipe.outputQty;
        const outDef = ITEMS[recipe.outputItemId];
        if (outDef?.stackable) {
          addItemToInventory(state, recipe.outputItemId, totalOut);
        } else {
          let remainingOut = totalOut;
          if (outDef?.category === 'equipment' && outDef.slot && consumedEquippedSlots.length > 0) {
            for (const ce of consumedEquippedSlots) {
              if (remainingOut <= 0) break;
              if (!areSlotsCompatibleForInPlaceUpgrade(ce.slot, outDef.slot)) continue;
              const crafted = addItemToInventory(state, recipe.outputItemId, 1, {
                upgradeChance: mBonus.rarityUpgradeChance,
                rng,
              });
              if (crafted) {
                placeCraftedEquipmentInSlot(state, crafted, ce.slot, ce.locked);
                notifyQuestEvent(state, { type: 'equip', slot: ce.slot });
                remainingOut -= 1;
              }
            }
          }
          // Cap non-stackable equipment batch generation to 12 pieces to avoid flooding bag; auto-sell excess
          const keepCount = Math.min(12, Math.max(0, remainingOut));
          if (keepCount > 0) {
            addItemToInventory(state, recipe.outputItemId, keepCount, {
              upgradeChance: mBonus.rarityUpgradeChance,
              rng,
            });
          }
          if (remainingOut > keepCount && outDef) {
            const extraCopper = (remainingOut - keepCount) * outDef.sellPrice;
            state.copper += extraCopper;
            copperGained += extraCopper;
          }
        }
        recordItem(recipe.outputItemId, totalOut);
        notifyQuestEvent(state, {
          type: 'craft',
          skillId: recipe.skillId,
          itemId: recipe.outputItemId,
          count: crafts,
        });

        const totalSkillXp = Math.floor(crafts * recipe.xpGain * stats.skillXpMult);
        state.skills[recipe.skillId] = addSkillXp(
          state.skills[recipe.skillId],
          totalSkillXp,
          recipe.skillId
        ).next;
        state.mastery[recipe.id] = addMasteryXp(
          state.mastery[recipe.id],
          crafts * recipe.masteryXpGain
        ).next;
        state.statsTracker.totalCrafted += crafts;
      }
    }
  } else if (state.activity.type === 'combat') {
    const combatActivity = state.activity;
    const monster = getDisplayMonster(state, combatActivity.monsterId) ?? MONSTERS[combatActivity.monsterId];
    let stoppedLegacyCopperCoffin = false;
    if (
      isCopperCoffinBossTarget(combatActivity.mapId, combatActivity.monsterId) ||
      isCopperCoffinBossTarget(undefined, state.combat?.activeMonsterId)
    ) {
      const stopRes = abortCopperCoffinInFlightSession(state, V12_C06_COPPER_COFFIN_ONLINE_ONLY_REASON);
      if (stopRes.stopped) {
        stoppedLegacyCopperCoffin = true;
        kills = 0;
        retreatedSafely = true;
        retreatReason = V12_C06_COPPER_COFFIN_ONLINE_ONLY_REASON;
        activitySummary =
          '【三世铜棺之主】为在线专属四档终极试炼，已安全中止离线活动并释放活动槽，未结算任何奖励';
      }
    } else if (
      isLegacyCopperCoffinTarget(combatActivity.mapId, combatActivity.monsterId, monster?.mapId) ||
      isLegacyCopperCoffinTarget(undefined, state.combat?.activeMonsterId, undefined)
    ) {
      const stopRes = sanitizeLegacyCopperCoffinActivity(state);
      if (stopRes.stopped) {
        stoppedLegacyCopperCoffin = true;
        kills = 0;
        retreatedSafely = true;
        retreatReason = V12_C06_COPPER_COFFIN_UNAVAILABLE_REASON;
        activitySummary = '【三世铜棺之主】属于 C06 铜棺系统（尚未开放），已安全中止旧铜棺离线活动且未结算奖励';
      }
    }
    const mapDef = MAPS[combatActivity.mapId];
    const mapUnlocked = Boolean(mapDef && state.unlockedMaps.includes(combatActivity.mapId));
    const bossCheck = monster ? checkBossAvailability(state, monster, options.now) : { available: false };

    const isC06OnlineOnlyCombat =
      Boolean(monster && (monster.isV12C06Entity || isV12C06EntityId(monster.id))) ||
      isV12C06EntityId(combatActivity.monsterId) ||
      Boolean(state.combat?.activeMonsterId && isV12C06EntityId(state.combat.activeMonsterId));
    const isEndgameOnlineOnly =
      isV12OnlineOnlyEndgameTarget(
        combatActivity.mapId,
        combatActivity.monsterId,
        monster?.mapId
      ) || isV12OnlineOnlyEndgameTarget(undefined, state.combat?.activeMonsterId, undefined);
    const activeAltarFinalLocked =
      isEndgameOnlineOnly ||
      (combatActivity.mapId === VOLUME12_ALTAR_FINAL_MAP_ID &&
        Boolean(state.volume12?.altarFinalBattle?.active));
    const v12CombatAuth =
      isModEnabled(state, 'perfect_zhetian') &&
      (isV12Map(combatActivity.mapId) || Boolean(monster?.isV12PlateauEntity)) &&
      monster
        ? checkV12OperationAuthority(state, 'map_travel', combatActivity.mapId, options.now).ok &&
          checkV12OperationAuthority(state, 'boss_combat', monster.id, options.now).ok
        : true;
    if (
      state.activity.type === 'combat' &&
      monster &&
      mapUnlocked &&
      !isC06OnlineOnlyCombat &&
      !isEndgameOnlineOnly &&
      !activeAltarFinalLocked &&
      v12CombatAuth &&
      !mapDef?.restrictedReference &&
      mapDef?.zoneType !== 'restricted_reference' &&
      !monster.isProjectionOnly &&
      monster.id !== XI_PROJECTION_BOSS_ID &&
      (!monster.modId || isModEnabled(state, monster.modId)) &&
      (!mapDef?.modId || isModEnabled(state, mapDef.modId)) &&
      bossCheck.available
    ) {
      activitySummary = `自动挂机讨伐：${monster.name}`;
      let fightDuration = 1;
      let combatActualExposureSec = durationSec;
      v12ExposureMapId = combatActivity.mapId;
      const effRespawnSec = getEffectiveRespawnSec(monster);
      let isSingleClearTarget =
        combatActivity.autoContinue === false ||
        effRespawnSec >= 60;
      let retreatedByV11Corruption = false;

      if (
        isMultiPhaseMonster(monster) ||
        (monster.tier === 'boss' && (isV12C03CombatMechMonster(monster.id) || isV12C04CombatMechMonster(monster.id)))
      ) {
        // Shared Online/Offline Full Boss & C03/C04 Mechanism Simulation
        isSingleClearTarget = true;
        const sim = simulateOfflineMultiPhaseBossEncounter(state, monster, stats, durationSec, settlementNow, rng);
        fightDuration = Math.max(1, sim.elapsedSec);
        combatActualExposureSec = Math.max(0, Math.min(durationSec, sim.elapsedSec));
        if (sim.won) {
          kills = 1;
          activitySummary = `离线多阶段首领讨伐胜利：${monster.name}（历经 ${sim.phasesTriggered} 阶段）`;
        } else if (sim.retreatedByCorruption) {
          kills = 0;
          retreatedSafely = true;
          retreatedByV11Corruption = true;
          retreatReason = sim.retreatMessage;
          retreatMapName = MAPS[V11_SAFE_HUB_MAP_ID]?.name ?? '上苍·白玉锚界台';
          v12ExposureSec = combatActualExposureSec;
        } else {
          kills = 0;
          retreatedSafely = true;
          v12ExposureSec = combatActualExposureSec;
          const retreatTarget = resolveCombatDefeatRetreatTarget(state, combatActivity.mapId);
          retreatReason = `离线挑战多阶段首领【${monster.name}】未能击破防线，已自动安全撤回【${retreatTarget.mapName}】休整。`;
          retreatMapName = retreatTarget.mapName;
        }
        if (modActiveV11 && isV11Map(combatActivity.mapId)) {
          const endCorr = state.aboveHeavens?.v11Corruption ?? v11StartCorruption;
          v11CorruptionSummary = {
            start: v11StartCorruption,
            end: endCorr,
            tierLabel: endCorr >= 80 ? '失衡' : endCorr >= 60 ? '深染' : endCorr >= 40 ? '侵染' : endCorr >= 20 ? '微染' : '清明',
            triggeredCriticalRetreat: retreatedByV11Corruption,
          };
        }
      } else {
        let effectiveCombatSec = durationSec;
        if (modActiveV11 && isV11HazardMap(combatActivity.mapId)) {
          const ratePerSec = computeV11CorruptionRatePerSec(state, combatActivity.mapId);
          const timeToRetreat = computeTimeToCriticalRetreat(v11StartCorruption, ratePerSec);
          effectiveCombatSec = Math.max(0, Math.min(durationSec, Math.floor(timeToRetreat + 1e-9)));
        }

        const v11WeirdMult = computeV11WeirdDamageMultiplier(stats.v11WeirdDmgBonus ?? 0, monster);
        const v11CorruptMult = monster.isV11WeirdEntity ? (stats.v11CorruptionPenaltyMult ?? 1) : 1;
        const v12Mech = evaluateV12CombatMechFactor(state, monster);
        const canAutoCast = monster.isV11WeirdEntity || state.settings.autoCastSkills;
        const expectedSkillMult = canAutoCast ? computeExpectedActiveSkillMult(state, stats) : 1.0;
        const v11DmgTakenMult = getV11CorruptionDamageTakenMult(
          state,
          monster,
          combatActivity.mapId
        );
        const hasDao = stats.daoKeystones !== undefined;
        const daoOff = hasDao ? computeDaoOfflineModifiers(stats) : null;
        const effectiveDefFactor =
          Math.max(0.15, 1 - stats.armorPen) * (daoOff ? daoOff.defFactorMult : 1);
        const effectiveMonsterDef = Math.max(0, monster.def * effectiveDefFactor);
        const rawCritRed = Math.max(0, Math.min(0.95, monster.critDmgReduction ?? 0));
        const critReduction = hasDao ? rawCritRed * (1 - (stats.daoIgnoreCritRed ?? 0)) : rawCritRed;
        const effectiveCritBonus = Math.max(0, stats.critDmg - 1) * (1 - critReduction);
        const weaponDef = state.equipment.weapon ? ITEMS[state.equipment.weapon.itemId] : undefined;
        const attackElement = weaponDef?.baseStats?.element;
        const defaultElCalc = getElementCombatMultiplier(attackElement, monster.element);
        const elementPenFactor =
          stats.activeStyleId === 'five_elements' ? Math.max(0.1, 1 - stats.elementPen) : 1;
        const hasSwordQiDouble = hasDao && hasDaoKeystone(stats, 'sword_qi_can_crit_double');
        const hasSwordQi =
          stats.swordQiDmg > 0 &&
          (stats.activeStyleId === 'sword' || weaponDef?.weaponType === 'sword' || hasSwordQiDouble);
        const comboBonusCoeff =
          stats.activeStyleId === 'sword' || stats.kunpengStage >= 4 ? 0.48 : 0.35;
        const executeWeight = 0.35 + (hasDao ? stats.daoExecuteThreshold ?? 0 : 0);
        const styleOffenseMult =
          (1 + stats.comboRate * comboBonusCoeff) *
          (1 + stats.executeDmg * executeWeight) *
          (1 + stats.waterAdaptBonus);
        const hasNoCrit = hasDao && hasDaoKeystone(stats, 'body_no_crit_30hp_reflect');
        const effectiveCritRate = hasNoCrit
          ? 0
          : stats.activeStyleId === 'five_elements'
            ? Math.min(0.9, stats.critRate + stats.spellCrit * 0.6)
            : stats.critRate;
        const normalCritExpect = 1 + effectiveCritRate * effectiveCritBonus;
        const critExpect =
          !hasNoCrit && daoOff?.critExpectOverride
            ? daoOff.critExpectOverride(normalCritExpect)
            : normalCritExpect;
        const playerInterval = Math.max(0.35, 1 / Math.max(0.3, stats.attackSpeed));
        const effectiveHit = Math.max(0.55, Math.min(0.98, stats.hitRate - monster.dodgeRate * 0.6));

        const computeSwingExpectedDamage = (
          atkSkillMult: number,
          skillElement?: typeof attackElement
        ): number => {
          const effElement = skillElement ?? attackElement;
          const elCalc =
            effElement === attackElement
              ? defaultElCalc
              : getElementCombatMultiplier(effElement, monster.element);
          const elementFlat = effElement ? (stats.elementDmg[effElement] ?? 0) : 0;
          const physicalPart = Math.max(
            1,
            stats.atk * v11CorruptMult * atkSkillMult - effectiveMonsterDef * 0.65
          );
          const elementalPart = Math.max(
            0,
            elementFlat *
              (stats.activeStyleId === 'five_elements' ? 1.15 : 0.65) *
              atkSkillMult -
              monster.def * 0.15 * elementPenFactor
          );
          const swordQiPart = hasSwordQi
            ? stats.swordQiDmg *
              (atkSkillMult > 1.05 ? 1.2 : 1.0) *
              (hasSwordQiDouble ? 1 + effectiveCritRate : 1)
            : 0;
          const resonanceMult =
            stats.activeStyleId === 'five_elements' && elCalc.relation === 'overcome' ? 1.18 : 1.0;
          const baseMitigatedPerHit =
            ((physicalPart + elementalPart) * v11WeirdMult + swordQiPart * v11WeirdMult) *
            resonanceMult *
            v12Mech.offenseMult;
          const coreSwing =
            baseMitigatedPerHit *
            elCalc.multiplier *
            critExpect *
            effectiveHit *
            styleOffenseMult *
            (daoOff ? daoOff.swingMult : 1);
          const extraFlat = daoOff ? daoOff.extraFlatPerHit(monster.hp) * effectiveHit : 0;
          return coreSwing + extraFlat;
        };

        const playerDpsSteady = computeSwingExpectedDamage(expectedSkillMult) / playerInterval;
        const rawIgnoreDef = Math.max(0, Math.min(0.95, monster.ignoreDefRate ?? 0));
        const effPlayerDef = Math.max(
          0,
          stats.def * (1 - (hasDao ? rawIgnoreDef * (1 - (stats.daoIgnoreEnemyPen ?? 0)) : rawIgnoreDef))
        );
        const rawIgnoreDodge = Math.max(0, Math.min(0.95, monster.ignoreDodgeRate ?? 0));
        const effPlayerDodge = Math.max(
          0,
          stats.dodgeRate *
            (1 - (hasDao ? rawIgnoreDodge * (1 - (stats.daoIgnoreEnemyTrueHit ?? 0)) : rawIgnoreDodge))
        );
        const dodgeCap = hasDao ? Math.min(0.92, Math.max(0.75, stats.dodgeRate)) : 0.75;
        const dodgeChance = Math.max(
          0.03,
          Math.min(dodgeCap, effPlayerDodge - (monster.hitRate - 0.85) * 0.5)
        );
        const monsterDefCoeff = monster.isV11WeirdEntity ? 0.72 : 0.65;
        const resRatio = monster.element ? Math.min(0.45, stats.elementRes[monster.element] ?? 0) : 0;
        const mitCap = hasDao && stats.dmgReduction > 0.55 ? Math.min(0.85, stats.dmgReduction + 0.23) : 0.78;
        const totalMitigation = Math.min(
          mitCap,
          resRatio + stats.dmgReduction + stats.waterAdaptBonus * 0.4
        );
        const monsterInterval = Math.max(0.5, 1 / Math.max(0.3, monster.attackSpeed));
        const effectiveMonsterRate = 1 / monsterInterval;
        const rawSingleHit =
          Math.max(1, monster.atk - effPlayerDef * monsterDefCoeff) *
          (1 - totalMitigation) *
          v11DmgTakenMult *
          v12Mech.defenseTakenMult;
        const cappedSingleHit = daoOff ? Math.min(rawSingleHit, daoOff.monsterHitCap) : rawSingleHit;
        const singleMonsterExpectedHit =
          cappedSingleHit * (1 - dodgeChance) * (daoOff ? daoOff.monsterHitTakenMult : 1);
        const monsterDpsSteady = singleMonsterExpectedHit * effectiveMonsterRate;
        const counterPerMonsterSwing =
          (stats.counterDmg > 0
            ? (stats.def * 0.9 + stats.atk * 0.35) * stats.counterDmg * (1 - dodgeChance)
            : 0) + (daoOff ? daoOff.extraPerMonsterSwing(dodgeChance) : 0);
        const counterDpsSteady = counterPerMonsterSwing * effectiveMonsterRate;
        const respawnGap = effRespawnSec > 0 ? Math.max(0.8, effRespawnSec) : 0.8;

        // Track healing consumables cleanly without pre-death resurrection (never auto-consume V12 purification pills)
        const healItems = state.inventory
          .filter(
            (i) =>
              i.itemId !== 'pill_v12_clear_origin_elixir' &&
              i.itemId !== 'pill_v12_pure_lotus_dew' &&
              (ITEMS[i.itemId]?.consumeEffect?.healHp ?? 0) > 0
          )
          .map((i) => ({
            itemId: i.itemId,
            qty: i.quantity,
            heal: ITEMS[i.itemId].consumeEffect!.healHp!,
          }));
        const simHealRemaining = healItems.map((h) => ({ ...h }));
        const healUsedById: Record<string, number> = {};
        const healThreshold =
          state.combatBuild?.strategy?.healThreshold ?? state.settings.autoEatThreshold ?? 0.5;

        const strategy = ensureCombatBuildState(state).strategy;
        const skillRules = getActiveSkillsForStrategy(state);
        const kpBonus = getKunpengActiveBonuses(state);

        let simHp = state.currentHp;
        let simQi = state.currentQi;
        const simCooldowns: Record<string, number> = {};

        const trySimAutoHeal = () => {
          if (simHp <= 0 || simHp > stats.maxHp * healThreshold) return;
          for (const h of simHealRemaining) {
            if (h.qty <= 0) continue;
            while (h.qty > 0 && simHp <= stats.maxHp * healThreshold && simHp < stats.maxHp) {
              h.qty -= 1;
              healUsedById[h.itemId] = (healUsedById[h.itemId] ?? 0) + 1;
              simHp = Math.min(stats.maxHp, simHp + h.heal);
            }
            if (simHp > stats.maxHp * healThreshold) break;
          }
        };

        const decayCooldownsAndRegenQi = (dt: number) => {
          if (dt <= 0) return;
          for (const id of Object.keys(simCooldowns)) {
            if (simCooldowns[id] > 0) {
              simCooldowns[id] = Math.max(0, simCooldowns[id] - dt);
            }
          }
          simQi = Math.min(stats.maxQi, simQi + stats.qiRegen * dt);
          if (daoOff && daoOff.hpRegenPerSec > 0 && simHp > 0) {
            simHp = Math.min(stats.maxHp, simHp + daoOff.hpRegenPerSec * dt);
          }
        };

        const pickSimActiveSkill = (monsterHp: number) => {
          if (!canAutoCast) return null;
          const qiRatio = stats.maxQi > 0 ? simQi / stats.maxQi : 0;
          if (qiRatio < strategy.stopSkillBelowQiPct) return null;
          const hpRatio = stats.maxHp > 0 ? simHp / stats.maxHp : 1;
          const enemyHpRatio = monster.hp > 0 ? monsterHp / monster.hp : 1;
          for (const rule of skillRules) {
            if (!rule.enabled) continue;
            const def = TECHNIQUES[rule.techniqueId];
            if (!def || !def.activeSkill) continue;
            if ((simCooldowns[rule.techniqueId] ?? 0) > 1e-9) continue;
            if (simQi < def.activeSkill.qiCost) continue;
            let ok = true;
            switch (rule.condition) {
              case 'always':
                ok = true;
                break;
              case 'boss_or_elite':
                ok = monster.tier === 'boss' || monster.tier === 'elite';
                break;
              case 'enemy_low_hp':
                ok = enemyHpRatio <= 0.35;
                break;
              case 'player_low_hp':
                ok = hpRatio <= 0.6;
                break;
              case 'qi_above_50':
                ok = qiRatio >= 0.5;
                break;
            }
            if (ok) return { techniqueId: rule.techniqueId, def };
          }
          return null;
        };

        const c03RevivalCfg = evaluateV12C03RevivalEffectiveParams(state, monster.id);
        const runDiscreteEncounter = (
          timeBudgetSec: number
        ): { won: boolean; died: boolean; elapsed: number; dmgTaken: number } => {
          let elapsed = 0;
          let monsterHp = monster.hp;
          let revivesLeft = c03RevivalCfg ? c03RevivalCfg.effectiveMaxRevivals : 0;
          const reviveHealAmt = c03RevivalCfg
            ? Math.max(1, Math.min(monster.hp, Math.round(monster.hp * c03RevivalCfg.effectiveHealRatio)))
            : 0;
          const recondenseSec = c03RevivalCfg ? c03RevivalCfg.recondenseSec : 0;
          let nextPlayerAtk = playerInterval;
          let nextMonsterAtk = monsterInterval;
          let dmgTaken = 0;
          let events = 0;
          const MAX_EVENTS = 2000;

          const tryHandleLethalRevival = (): 'revived' | 'final_kill' => {
            if (revivesLeft <= 0) return 'final_kill';
            revivesLeft -= 1;
            monsterHp = reviveHealAmt;
            if (recondenseSec > 0) {
              const wait = Math.min(recondenseSec, Math.max(0, timeBudgetSec - elapsed));
              elapsed += wait;
              nextPlayerAtk += wait;
              nextMonsterAtk += wait;
              decayCooldownsAndRegenQi(wait);
            }
            return 'revived';
          };

          while (monsterHp > 0 && simHp > 0 && events < MAX_EVENTS) {
            const nextT = Math.min(nextPlayerAtk, nextMonsterAtk);
            if (nextT > timeBudgetSec + 1e-9) {
              elapsed = timeBudgetSec;
              break;
            }
            const dt = nextT - elapsed;
            elapsed = nextT;
            decayCooldownsAndRegenQi(dt);

            // Exact tie-break alignment with online tickCombat: player acts first
            if (nextPlayerAtk <= nextMonsterAtk + 1e-9) {
              nextPlayerAtk += playerInterval;
              const chosen = pickSimActiveSkill(monsterHp);
              let atkSkillMult = 1.0;
              let skillEl: typeof attackElement | undefined;
              if (chosen && chosen.def.activeSkill) {
                const active = chosen.def.activeSkill;
                const tp = state.techniques[chosen.techniqueId];
                const tpLevel = tp?.level ?? 1;
                const isKunpengSkill =
                  chosen.techniqueId === 'tech_kunpeng_swift_step' ||
                  chosen.techniqueId === 'tech_kunpeng_yinyang_wing' ||
                  chosen.techniqueId === 'tech_kunpeng_art';
                const kpMult = isKunpengSkill ? 1 + kpBonus.kunpengSkillMult : 1;
                simQi -= active.qiCost;
                simCooldowns[chosen.techniqueId] = active.cooldownSec;
                atkSkillMult =
                  active.dmgMultiplier * (1 + Math.max(0, tpLevel - 1) * 0.04) * kpMult;
                skillEl = active.element;
                if (active.healRatio && active.healRatio > 0 && simHp < stats.maxHp) {
                  simHp = Math.min(stats.maxHp, simHp + Math.round(stats.maxHp * active.healRatio));
                }
              }
              monsterHp -= computeSwingExpectedDamage(atkSkillMult, skillEl);
              if (monsterHp <= 0) {
                if (tryHandleLethalRevival() === 'final_kill') {
                  return { won: true, died: false, elapsed, dmgTaken };
                }
                if (elapsed >= timeBudgetSec - 1e-9) break;
              }
            } else {
              nextMonsterAtk += monsterInterval;
              simHp = Math.max(0, simHp - singleMonsterExpectedHit);
              dmgTaken += singleMonsterExpectedHit;
              if (simHp <= 0) {
                return { won: false, died: true, elapsed, dmgTaken };
              }
              trySimAutoHeal();
              if (counterPerMonsterSwing > 0) {
                monsterHp -= counterPerMonsterSwing;
                if (monsterHp <= 0) {
                  if (tryHandleLethalRevival() === 'final_kill') {
                    return { won: true, died: false, elapsed, dmgTaken };
                  }
                  if (elapsed >= timeBudgetSec - 1e-9) break;
                }
              }
            }
            events++;
          }

          if (monsterHp <= 0 && revivesLeft <= 0) {
            return { won: true, died: false, elapsed, dmgTaken };
          }
          if (simHp <= 0) {
            return { won: false, died: true, elapsed, dmgTaken };
          }
          if (events >= MAX_EVENTS) {
            const remBudget = Math.max(0, timeBudgetSec - elapsed);
            const remEffDps = Math.max(1, playerDpsSteady + counterDpsSteady);
            const remReviveRecondenseSec = revivesLeft * recondenseSec;
            const remHpPool = monsterHp + revivesLeft * reviveHealAmt;
            const remFightNeed = remHpPool / remEffDps + remReviveRecondenseSec;
            const remPotPool = simHealRemaining.reduce((s, h) => s + h.qty * h.heal, 0);
            const remSurvPool = simHp + remPotPool;

            if (remFightNeed <= remBudget) {
              const remCombatOnlyNeed = remHpPool / remEffDps;
              const remDmg = monsterDpsSteady * remCombatOnlyNeed;
              if (remDmg >= remSurvPool && monsterDpsSteady > 0) {
                const deathOffset = remSurvPool / monsterDpsSteady;
                simHp = 0;
                return {
                  won: false,
                  died: true,
                  elapsed: elapsed + deathOffset,
                  dmgTaken: dmgTaken + remSurvPool,
                };
              }
              let netNeed = Math.max(0, remDmg - Math.max(0, simHp - stats.maxHp * 0.3));
              simHp = Math.max(1, simHp - Math.max(0, remDmg - netNeed));
              for (const h of simHealRemaining) {
                if (netNeed <= 0 || h.qty <= 0) continue;
                const used = Math.min(h.qty, Math.ceil(netNeed / h.heal));
                h.qty -= used;
                healUsedById[h.itemId] = (healUsedById[h.itemId] ?? 0) + used;
                netNeed -= used * h.heal;
              }
              return {
                won: true,
                died: false,
                elapsed: elapsed + remFightNeed,
                dmgTaken: dmgTaken + remDmg,
              };
            } else {
              const remDmg = monsterDpsSteady * Math.max(0, remBudget - remReviveRecondenseSec);
              if (remDmg >= remSurvPool && monsterDpsSteady > 0) {
                const deathOffset = remSurvPool / monsterDpsSteady;
                simHp = 0;
                return {
                  won: false,
                  died: true,
                  elapsed: elapsed + deathOffset,
                  dmgTaken: dmgTaken + remSurvPool,
                };
              }
              return { won: false, died: false, elapsed: timeBudgetSec, dmgTaken: dmgTaken + remDmg };
            }
          }

          return { won: false, died: false, elapsed, dmgTaken };
        };

        let timeUsed = 0;
        let actualExposureSec = durationSec;
        const passiveRegenPerKill = stats.maxHp * 0.04;
        const MAX_DISCRETE_KILLS = 30;
        const recentKills: { fightSec: number; dmgTaken: number }[] = [];

        while (effectiveCombatSec - timeUsed > 1e-6 && recentKills.length < MAX_DISCRETE_KILLS) {
          if (kills > 0) {
            if (timeUsed + respawnGap > effectiveCombatSec + 1e-9) break;
            timeUsed += respawnGap;
            decayCooldownsAndRegenQi(respawnGap);
            if (simHp < stats.maxHp) {
              simHp = Math.min(stats.maxHp, simHp + passiveRegenPerKill);
            }
          }

          const res = runDiscreteEncounter(effectiveCombatSec - timeUsed);
          timeUsed += res.elapsed;

          if (res.won) {
            kills += 1;
            recentKills.push({ fightSec: res.elapsed, dmgTaken: res.dmgTaken });
            if (isSingleClearTarget) {
              fightDuration = Math.max(playerInterval, res.elapsed);
              break;
            }
          } else {
            if (res.died) {
              retreatedSafely = true;
              actualExposureSec = Math.max(0, Math.min(effectiveCombatSec, timeUsed));
            }
            break;
          }
        }

        if (recentKills.length > 0 && !isSingleClearTarget) {
          fightDuration = Math.max(
            playerInterval,
            recentKills.reduce((s, r) => s + r.fightSec, 0) / recentKills.length
          );
        }

        // Fast bounded O(1) steady-state projection beyond MAX_DISCRETE_KILLS for long multi-hour grinds
        if (
          !isSingleClearTarget &&
          !retreatedSafely &&
          recentKills.length === MAX_DISCRETE_KILLS &&
          effectiveCombatSec - timeUsed > respawnGap
        ) {
          const tailWindow = recentKills.slice(-5);
          const steadyFightSec =
            tailWindow.reduce((s, r) => s + r.fightSec, 0) / tailWindow.length;
          const steadyDmgPerKill =
            tailWindow.reduce((s, r) => s + r.dmgTaken, 0) / tailWindow.length;
          const steadyCycleSec = steadyFightSec + respawnGap;
          const remTime = effectiveCombatSec - timeUsed;
          const maxRemByTime = Math.floor(remTime / steadyCycleSec);
          const steadyNetDrain = Math.max(0, steadyDmgPerKill - passiveRegenPerKill);
          const remPotionPool = simHealRemaining.reduce((s, h) => s + h.qty * h.heal, 0);
          const survPool = simHp + remPotionPool;

          let maxRemBySurv = maxRemByTime;
          if (steadyNetDrain > 0) {
            maxRemBySurv = Math.floor(survPool / steadyNetDrain);
            const partialInTail =
              monsterDpsSteady * Math.min(steadyFightSec, remTime - maxRemBySurv * steadyCycleSec);
            if (maxRemBySurv < maxRemByTime || (maxRemByTime === 0 && partialInTail >= survPool)) {
              retreatedSafely = true;
            }
          }

          const projKills = Math.max(0, Math.min(maxRemByTime, maxRemBySurv));
          kills += projKills;

          if (projKills > 0 && steadyNetDrain > 0) {
            let remHealNeeded = Math.max(
              0,
              projKills * steadyNetDrain - Math.max(0, simHp - stats.maxHp * 0.3)
            );
            for (const h of simHealRemaining) {
              if (remHealNeeded <= 0 || h.qty <= 0) continue;
              const used = Math.min(h.qty, Math.ceil(remHealNeeded / h.heal));
              h.qty -= used;
              healUsedById[h.itemId] = (healUsedById[h.itemId] ?? 0) + used;
              remHealNeeded -= used * h.heal;
            }
          }

          if (retreatedSafely && steadyNetDrain > 0) {
            const remSurvAfter = Math.max(0, survPool - projKills * steadyNetDrain);
            const partialSec =
              monsterDpsSteady > 0 ? Math.min(steadyFightSec, remSurvAfter / monsterDpsSteady) : 0;
            actualExposureSec = Math.max(
              0,
              Math.min(effectiveCombatSec, timeUsed + projKills * steadyCycleSec + partialSec)
            );
          }
        }

        for (const [itemId, usedQty] of Object.entries(healUsedById)) {
          if (usedQty > 0) {
            removeItemFromInventory(state, itemId, usedQty);
          }
        }

        // Apply V11 ambient corruption exposure after computing truncated kills
        if (modActiveV11 && isV11HazardMap(combatActivity.mapId)) {
          const exp = settleV11CorruptionExposure(state, actualExposureSec, combatActivity.mapId, {
            sourceLabel: `离线挂机·${monster.name}`,
          });
          v11CorruptionSummary = {
            start: exp.startCorruption,
            end: exp.endCorruption,
            tierLabel: exp.tierLabel,
            triggeredCriticalRetreat: exp.triggeredCriticalRetreat,
          };
          if (exp.triggeredCriticalRetreat) {
            retreatedSafely = true;
            retreatedByV11Corruption = true;
            retreatReason = exp.retreatMessage;
            retreatMapName = MAPS[V11_SAFE_HUB_MAP_ID]?.name ?? '上苍·白玉锚界台';
          }
        }
        combatActualExposureSec = actualExposureSec;
        v12ExposureSec = retreatedSafely ? combatActualExposureSec : durationSec;
      }

      if (kills > 0) {
        const avgCopper = (monster.copperReward[0] + monster.copperReward[1]) / 2;
        copperGained = Math.round(kills * avgCopper);
        xpGained = kills * monster.xpReward;
        cultivationGained = kills * monster.cultivationReward;

        state.copper += copperGained;
        state.cultivationXp += cultivationGained;
        grantPlayerXp(state, xpGained);
        grantActivePetXpFromKill(state, monster, monster.xpReward, kills);
        state.statsTracker.totalKills += kills;
        if (!monster.excludeFromTrueBodyCodex) {
          state.codex.monsters[monster.id] = (state.codex.monsters[monster.id] ?? 0) + kills;
        }

        const wasFirstOfflineBossDefeat = monster.tier === 'boss' && !state.defeatedBosses.includes(monster.id);
        if (wasFirstOfflineBossDefeat) {
          state.defeatedBosses.push(monster.id);
          appendLog(state, 'realm', `离线首胜首领【${monster.name}】！破境试炼记录已铭刻。`, 'gold');
        }
        if (monster.onDefeatPlotFlags && monster.onDefeatPlotFlags.length > 0) {
          for (const fl of monster.onDefeatPlotFlags) {
            grantPlotFlag(state, fl);
          }
        }
        if (monster.isV11WeirdEntity) {
          recordV11CombatVictory(state, monster.id, kills);
        }

        if (effRespawnSec > 0) {
          if (!state.bossRespawns) state.bossRespawns = {};
          state.bossRespawns[monster.id] = options.now + effRespawnSec * 1000;
        }

        recordBossCategoryKill(state, monster, kills);

        if (monster.spiritStoneChance) {
          spiritStonesGained = Math.floor(kills * monster.spiritStoneChance);
          state.spiritRoot.spiritStones += spiritStonesGained;
        }

        // Statistical drops with Stage 7 drop rate scaling + persistent pity guarantee (unless noPity)
        if (!state.pityCounters) state.pityCounters = {};
        for (const d of monster.drops) {
          const def = ITEMS[d.itemId];
          if (!def) continue;
          const effChance = getEffectiveDropChance(d, def);
          const expectedProcs = Math.floor(kills * effChance);
          const fractional = kills * effChance - expectedProcs;
          const statProcs = expectedProcs + (rng() < fractional ? 1 : 0);

          let totalProcs = statProcs;
          if (!d.noPity) {
            const pityKey = getDropPityKey(monster.id, d.itemId);
            const threshold = getDropPityThreshold(monster, d);
            const priorFails = state.pityCounters[pityKey] ?? 0;
            const pityProcs = Math.floor((priorFails + kills) / threshold);
            totalProcs = Math.max(statProcs, pityProcs);
            if (totalProcs > 0) {
              state.pityCounters[pityKey] =
                statProcs > pityProcs ? 0 : (priorFails + kills) % threshold;
            } else {
              state.pityCounters[pityKey] = priorFails + kills;
            }
          }

          if (totalProcs <= 0) continue;

          const avgQty = (d.minQty + d.maxQty) / 2;
          const totalQty = Math.max(1, Math.round(totalProcs * avgQty));

          if (def.stackable) {
            if (addItemToInventory(state, d.itemId, totalQty)) {
              recordItem(d.itemId, totalQty);
            }
          } else {
            const keep = Math.min(6, totalQty);
            if (addItemToInventory(state, d.itemId, keep, { rng })) {
              recordItem(d.itemId, keep);
            }
            if (totalQty > keep) {
              const autoSold = (totalQty - keep) * def.sellPrice;
              state.copper += autoSold;
              copperGained += autoSold;
            }
          }
        }

        if (isModEnabled(state, 'perfect_zhetian')) {
          const bossCategory = resolveBossCategory(monster);
          const marrowId = bossCategory ? BOSS_CATEGORY_TO_MARROW_ID[bossCategory] : undefined;
          if (marrowId && ITEMS[marrowId]) {
            if (addItemToInventory(state, marrowId, kills)) {
              recordItem(marrowId, kills);
            }
          }
        }

        // Offline rare boss talent drops (parity with online 50x rarity scaling)
        if (monster.talentDrops && monster.talentDrops.length > 0) {
          for (const td of monster.talentDrops) {
            const tDef = TALENTS[td.talentId];
            if (!tDef) continue;
            if (tDef.modId && !isModEnabled(state, tDef.modId)) continue;
            const perKillChance = Math.min(1, td.chance / 50);
            const aggregateChance = 1 - Math.pow(1 - perKillChance, kills);
            if (rng() < aggregateChance) {
              const granted = grantTalentFromDrop(state, td.talentId);
              if (granted.granted) {
                appendLog(
                  state,
                  'realm',
                  `离线机缘！击败【${monster.name}】领悟绝世神通：${granted.message ?? td.talentId}`,
                  'rare'
                );
              }
            }
          }
        }

        // Offline passive talent comprehension advancement
        const talentUps = advanceTalentsComprehensionOnKill(
          state,
          monster.tier === 'boss' || monster.tier === 'elite',
          kills
        );
        for (const msg of talentUps) {
          appendLog(state, 'realm', msg, 'rare');
        }

        // Combat skill XP
        const weaponDef = state.equipment.weapon ? ITEMS[state.equipment.weapon.itemId] : undefined;
        const wpnSkill = getWeaponSkillId(weaponDef?.weaponType);
        const swings = Math.max(kills, Math.round(kills * fightDuration * stats.attackSpeed));
        const combatSkillXp = Math.floor(swings * (3 + monster.level * 0.6) * stats.skillXpMult);
        state.skills[wpnSkill] = addSkillXp(state.skills[wpnSkill], combatSkillXp).next;
        state.skills.defense = addSkillXp(state.skills.defense, Math.floor(combatSkillXp * 0.45)).next;
        state.skills.internalQi = addSkillXp(state.skills.internalQi, Math.floor(combatSkillXp * 0.3)).next;

        if (
          monster.isV12PlateauEntity &&
          kills > 0 &&
          !isV12OnlineOnlyEndgameTarget(combatActivity.mapId, monster.id, monster.mapId)
        ) {
          const offTs = options.now;
          for (let k = 0; k < Math.min(kills, 10); k++) {
            const offEvtId = `v12_kill_offline_${monster.id}_${offTs}_${state.statsTracker.totalKills}_${k}`;
            recordV12CombatVictory(state, monster.id, offTs, {
              victoryEventId: offEvtId,
              victorySource: 'offline_combat',
            });
            const c05OffRewards = settleV12C05CombatVictoryRewards(state, monster, {
              now: offTs,
              wasFirstDefeat: wasFirstOfflineBossDefeat && k === 0,
              eventId: offEvtId,
              source: 'offline_combat',
            });
            for (const l of c05OffRewards.logs) appendLog(state, 'realm', l, 'gold');
          }
        }
        recordCharacterSideQuestKill(state, monster.id, monster.mapId, kills);
        notifyQuestEvent(state, {
          type: 'kill',
          monsterId: monster.id,
          mapId: monster.mapId,
          count: kills,
        });
      }

      if (retreatedSafely) {
        state.activity = { type: 'idle' };
        state.combat.activeMonsterId = null;
        state.combat.bossPhaseState = undefined;
        clearV12C04CombatRuntime(state);
        clearV12C05CombatRuntime(state);
        if (!retreatedByV11Corruption) {
          const retreatTarget = resolveCombatDefeatRetreatTarget(state, combatActivity.mapId);
          if (retreatTarget.isV11SafeHub && !state.unlockedMaps.includes(retreatTarget.mapId)) {
            state.unlockedMaps.push(retreatTarget.mapId);
          }
          state.currentMapId = retreatTarget.mapId;
          retreatMapName = retreatMapName ?? retreatTarget.mapName;
          retreatReason =
            retreatReason ??
            `离线迎战【${monster.name}】气血耗尽，已自动安全撤回【${retreatTarget.mapName}】休整。`;
          state.currentHp = Math.max(1, Math.round(stats.maxHp * 0.4));
        } else {
          state.currentHp = stats.maxHp;
        }
      } else {
        state.currentHp = stats.maxHp;
        if (kills > 0 && isSingleClearTarget) {
          state.activity = { type: 'idle' };
          state.combat.activeMonsterId = null;
          state.combat.bossPhaseState = undefined;
          clearV12C04CombatRuntime(state);
        clearV12C05CombatRuntime(state);
        }
      }
    } else {
      state.activity = { type: 'idle' };
      state.combat.activeMonsterId = null;
      state.combat.monsterHp = 0;
      state.combat.monsterMaxHp = 0;
      state.combat.respawnTimer = 0;
      state.combat.bossPhaseState = undefined;
      clearV12C04CombatRuntime(state);
        clearV12C05CombatRuntime(state);
        clearV12C06CombatRuntime(state);
      state.combat.daoRuntime = undefined;
      activitySummary = stoppedLegacyCopperCoffin
        ? activitySummary
        : isC06OnlineOnlyCombat && monster
          ? `目标【${monster.name}】属于 C06 净世在线征战目标（离线不可代打，离线成长请使用净世挂机），已自动转为静坐调息`
          : isEndgameOnlineOnly && monster
            ? `目标【${monster.name}】属于【XII-24】在线终局战斗（处于锁定或冷却状态，离线不可代打），已自动转为静坐调息`
            : monster
              ? `目标【${monster.name}】处于锁定或冷却状态，已自动转为静坐调息`
              : '原战斗目标已失效，已自动转为静坐调息';
    }
  } else if (state.activity.type === 'c06_purification_idle') {
    const c06IdleRes = settleV12C06PurificationIdleCycles(state, {
      now: settlementNow,
      source: 'offline',
      maxSeconds: MAX_OFFLINE_SECONDS,
    });
    if (c06IdleRes.settled) {
      activitySummary = c06IdleRes.message;
      if (c06IdleRes.materialsGranted > 0 && c06IdleRes.materialItemId) {
        itemTotals[c06IdleRes.materialItemId] =
          (itemTotals[c06IdleRes.materialItemId] ?? 0) + c06IdleRes.materialsGranted;
      }
    } else {
      activitySummary = c06IdleRes.message || '净世挂机离线时长不足 60 秒，暂未结算新周期';
    }
  }

  state.statsTracker.totalPlaySeconds += durationSec;
  tickExplorationTimers(state, durationSec, { settledVia: 'offline', now: settlementNow });
  const v12PrevWatermark =
    typeof state.volume12?.v12CorruptionLastSettledAt === 'number' &&
    Number.isFinite(state.volume12.v12CorruptionLastSettledAt) &&
    state.volume12.v12CorruptionLastSettledAt > 0
      ? state.volume12.v12CorruptionLastSettledAt
      : 0;
  const v12UnconsumedSec =
    v12PrevWatermark > 0
      ? Math.min(
          v12ExposureSec,
          Math.max(0, (settlementNow - Math.max(effectiveStart, v12PrevWatermark)) / 1000)
        )
      : v12ExposureSec;
  if (
    isModEnabled(state, 'perfect_zhetian') &&
    Boolean(state.volume12?.enteredAt) &&
    isV12Map(v12ExposureMapId) &&
    v12UnconsumedSec > 0
  ) {
    settleV12CorruptionExposure(state, v12UnconsumedSec, v12ExposureMapId, {
      isOffline: true,
      now: settlementNow,
    });
  }
  const sanitizedWinWatermark = state.volume12?.altarFinalBattle
    ? sanitizeV12WindowLastTickAt(state.volume12.altarFinalBattle.windowLastTickAt, {
        now: settlementNow,
        strictNowCeiling: true,
      })
    : null;
  if (state.volume12?.altarFinalBattle && sanitizedWinWatermark === null) {
    state.volume12.altarFinalBattle.windowLastTickAt = null;
  }
  const v12WinPrevWatermark = sanitizedWinWatermark ?? 0;
  const v12UnconsumedWindowSec =
    v12WinPrevWatermark > 0
      ? Math.min(
          durationSec,
          Math.max(0, (settlementNow - Math.max(effectiveStart, v12WinPrevWatermark)) / 1000)
        )
      : durationSec;
  if (
    isModEnabled(state, 'perfect_zhetian') &&
    Boolean(state.volume12?.enteredAt) &&
    v12ExposureMapId === VOLUME12_ALTAR_FINAL_MAP_ID &&
    state.volume12?.altarFinalBattle?.active &&
    v12UnconsumedWindowSec > 0
  ) {
    advanceAltarBreakWindow(state, v12UnconsumedWindowSec, {
      now: settlementNow,
      isOffline: true,
      source: 'offline_sim',
      inActiveBattleOverride: true,
    });
  }
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  autoOfferMainQuests(state);
  if (isModEnabled(state, 'perfect_zhetian')) {
    syncAllWorldLore(state);
    syncTenFiendsProgress(state);
    syncVolume12Progress(state, { now: settlementNow, settledVia: 'offline' });
    refreshVirtualGodFatigue(state);
  }
  checkAndGrantPets(state);
  checkAndGrantAchievements(state);
  syncLeaderboardPeakCombatPower(state, undefined, settlementNow);

  const skillChanges: OfflineReport['skillChanges'] = [];
  (Object.keys(state.skills) as SkillId[]).forEach((k) => {
    if (state.skills[k].level > (skillBefore[k] ?? 1)) {
      skillChanges.push({
        skillId: k,
        fromLevel: skillBefore[k] ?? 1,
        toLevel: state.skills[k].level,
      });
    }
  });

  const itemsGained = Object.entries(itemTotals).map(([itemId, count]) => ({ itemId, count }));
  const prevMetaAt =
    typeof state.offlineMeta?.lastSettledAt === 'number' &&
    Number.isFinite(state.offlineMeta.lastSettledAt)
      ? state.offlineMeta.lastSettledAt
      : 0;
  state.offlineMeta = {
    lastSettledAt: Math.max(prevMetaAt, settlementNow),
    lastDurationSec: durationSec,
    lastActivitySummary: activitySummary,
  };
  appendLog(
    state,
    'system',
    `离线历练结算完成（${formatDuration(durationSec)}）：${activitySummary}。`,
    'gold'
  );

  return {
    durationSec,
    cappedAt24h,
    activitySummary,
    kills,
    xpGained,
    cultivationGained,
    copperGained,
    spiritStonesGained,
    itemsGained,
    skillChanges,
    retreatedSafely,
    retreatReason,
    retreatMapName,
    v11CorruptionSummary,
    offlineBoundaryNote:
      '离线仅结算已解锁区域的战斗（含上苍多阶段首领与侵蚀安全撤离）、采集、制作、打坐与技能经验；新地图探索、核心谜题、古迹调查、NPC剧情对话与传承试炼均完整保留供在线亲历。',
  };
}

export function formatDuration(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${h}小时${m}分`;
  if (m > 0) return `${m}分${sec}秒`;
  return `${sec}秒`;
}
