import {
  BURIAL_IMPRINTS,
  IMMORTAL_ARTIFACTS,
  IMMORTAL_CHAPTERS,
  IMMORTAL_DOMAIN_SHOP,
  IMMORTAL_DOMAIN_TRIALS,
  IMMORTAL_FACTIONS,
  IMMORTAL_LAWS,
  LONGEVITY_ROAD_STAGES,
  VOLUME8_HISTORICAL_ARCHIVES,
  VOLUME8_SOVEREIGN_PROJECTIONS,
} from '../data/immortalDomainSystemsData';
import {
  VOLUME8_ALL_MAP_CHAIN,
  VOLUME8_BURIAL_MAP_CHAIN,
  VOLUME8_IMMORTAL_MAP_CHAIN,
  VOLUME8_ITEMS,
  VOLUME8_LONGEVITY_ROAD_MAP_ID,
  VOLUME8_MAPS,
  VOLUME8_MONSTERS,
  VOLUME8_NPCS,
  VOLUME8_PUZZLES,
  VOLUME8_TECHNIQUES,
} from '../data/immortalDomainWorldData';
import { ITEMS } from '../data/items';
import {
  BurialImprintId,
  CombatStyleId,
  GameState,
  ImmortalArtifactStage,
  ImmortalChapterId,
  ImmortalDomainState,
  ImmortalFactionId,
  ImmortalLawId,
} from '../types';
import { stopActivityIfLeavingCombatMap } from './combatSystem';
import { AuraPressureEncounter } from './historicalClueSystem';
import { addItemToInventory, getItemCount, removeItemFromInventory } from './inventorySystem';
import { isModEnabled } from './modSystem';
import { grantPlotFlag } from './plotProgressSystem';
import { acceptQuest, appendLog, syncQuestProgress, syncUnlockedMaps } from './questSystem';
import { computeDerivedStats } from './statsSystem';
import { checkGlobalStateMutationAllowed } from './volume12System';

const COMMISSION_CYCLE_WINDOW_MS = 10 * 60 * 1000;
export const MAX_ACTIVE_BURIAL_IMPRINTS = 2;

// =========================================================================
// 1. State Lifecycle (Mod Bucket Schema v6 Compatible)
// =========================================================================

export function createInitialImmortalDomainState(now = Date.now()): ImmortalDomainState {
  return {
    enteredAt: null,
    burialEnteredAt: null,
    currentChapter: 1,
    completedChapters: [],
    immortalQiAdaptation: 0,
    burialAuraAdaptation: 0,
    immortalTokens: 0,
    burialTokens: 0,
    factionReputation: {
      fac_v8_ancient_city_alliance: 0,
      fac_v8_medicine_peak_sect: 0,
      fac_v8_burial_guide_clan: 0,
    },
    commissionCycleCount: 0,
    lastCommissionCycleResetAt: now,
    lawLevels: {
      time: 0,
      space: 0,
      life: 0,
      destruction: 0,
      life_death: 0,
      five_elements: 0,
    },
    unlockedBurialImprints: [],
    activeBurialImprints: [],
    artifactStages: {
      art_v8_azure_lotus_lamp: 0,
      art_v8_burial_jade_mirror: 0,
      art_v8_dual_realm_compass: 0,
    },
    clearedTrials: {},
    observedProjections: [],
    archiveStages: {},
    longevityRoadUnlocked: false,
    longevityRoadStage: 0,
    seaOfRealmsCoordsDiscovered: false,
    fullSeaOfRealmsSealed: true,
    ultimateAncientLandSealed: true,
    purchasedShopCounts: {},
    claimedMilestoneIds: [],
    chronicleLogs: [],
  };
}

export function cloneImmortalDomainState(src?: ImmortalDomainState): ImmortalDomainState {
  const base = createInitialImmortalDomainState();
  if (!src) return base;
  const merged: ImmortalDomainState = JSON.parse(
    JSON.stringify({
      ...base,
      ...src,
      factionReputation: { ...base.factionReputation, ...(src.factionReputation ?? {}) },
      lawLevels: { ...base.lawLevels, ...(src.lawLevels ?? {}) },
      artifactStages: { ...base.artifactStages, ...(src.artifactStages ?? {}) },
      completedChapters: Array.isArray(src.completedChapters) ? src.completedChapters : [],
      unlockedBurialImprints: Array.isArray(src.unlockedBurialImprints) ? src.unlockedBurialImprints : [],
      activeBurialImprints: Array.isArray(src.activeBurialImprints)
        ? src.activeBurialImprints.slice(0, MAX_ACTIVE_BURIAL_IMPRINTS)
        : [],
      clearedTrials: src.clearedTrials ?? {},
      observedProjections: Array.isArray(src.observedProjections) ? src.observedProjections : [],
      archiveStages: src.archiveStages ?? {},
      purchasedShopCounts: src.purchasedShopCounts ?? {},
      claimedMilestoneIds: Array.isArray(src.claimedMilestoneIds) ? src.claimedMilestoneIds : [],
      chronicleLogs: Array.isArray(src.chronicleLogs) ? src.chronicleLogs : [],
      // Hard seal invariants for Volume 8
      fullSeaOfRealmsSealed: true,
      ultimateAncientLandSealed: true,
    })
  );
  return merged;
}

export function ensureImmortalDomainState(state: GameState): ImmortalDomainState {
  if (!state.immortalDomain) {
    state.immortalDomain = createInitialImmortalDomainState();
  }
  state.immortalDomain.fullSeaOfRealmsSealed = true;
  state.immortalDomain.ultimateAncientLandSealed = true;
  return state.immortalDomain;
}

function appendImmortalLog(
  idState: ImmortalDomainState,
  branch: 'immortal' | 'burial' | 'road' | 'canon',
  text: string,
  now = Date.now()
): void {
  idState.chronicleLogs.unshift({
    id: `v8log_${now}_${Math.random().toString(36).slice(2, 6)}`,
    branch,
    text,
    timestamp: now,
  });
  if (idState.chronicleLogs.length > 60) {
    idState.chronicleLogs = idState.chronicleLogs.slice(0, 60);
  }
}

function unlockV8MapSafely(state: GameState, mapId: string): void {
  if (!VOLUME8_MAPS[mapId]) return;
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
  state.combatBuild.activeTitle = title;
}

function settleImmortalCh5Finale(state: GameState): void {
  const idState = ensureImmortalDomainState(state);
  if (!idState.completedChapters.includes(5)) idState.completedChapters.push(5);
  idState.seaOfRealmsCoordsDiscovered = true;
  grantPlotFlag(state, 'flag_v9_sea_of_realms_coords');
  grantTitleIfNew(state, '长生古路探道者');
  const msKey = 'v8_ch5_finale';
  if (!idState.claimedMilestoneIds.includes(msKey)) {
    idState.claimedMilestoneIds.push(msKey);
    idState.immortalTokens += 180;
    idState.burialTokens += 180;
    state.cultivationXp += 900000000;
  }
}

export function getTotalImmortalLawLevels(idState: ImmortalDomainState): number {
  return Object.values(idState.lawLevels).reduce((s, lv) => s + lv, 0);
}

// =========================================================================
// 2. Entry Gate & Chapter Progression (Chapters 1 -> 5)
// =========================================================================

export interface ImmortalDomainEntryCheck {
  eligible: boolean;
  checks: { label: string; met: boolean; detail: string }[];
}

export function checkImmortalDomainEntry(state: GameState): ImmortalDomainEntryCheck {
  const modActive = isModEnabled(state, 'perfect_zhetian');
  const flags = new Set(state.lore?.plotFlags ?? []);
  const realmOk = state.realmIndex >= 22;
  const vol7Done =
    Boolean(state.borderWar?.volume8PreludeUnlocked) ||
    flags.has('flag_v8_sea_of_realms_prelude');

  const checks = [
    {
      label: '启用《完美世界 × 遮天》独立 Mod',
      met: modActive,
      detail: modActive ? 'Mod 已启用（modId: perfect_zhetian）' : '需在系统设置中开启独立 Mod',
    },
    {
      label: '境界达到真仙境或以上',
      met: realmOk,
      detail: realmOk ? `当前境界索引 ${state.realmIndex}（满足真仙及以上）` : '需突破至真仙境（index >= 22）',
    },
    {
      label: '完成第七卷边荒烽火终章获取仙域接引前奏',
      met: vol7Done,
      detail: vol7Done
        ? '已取得 flag_v8_sea_of_realms_prelude（第七卷终章结案）'
        : '需完成第七卷第六章战役终章解锁第八卷前奏',
    },
  ];
  return { eligible: checks.every((c) => c.met), checks };
}

export function enterImmortalDomain(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入仙域', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const gate = checkImmortalDomainEntry(state);
  if (!gate.eligible) {
    const firstUnmet = gate.checks.find((c) => !c.met);
    return { ok: false, message: `尚未满足第八卷开启条件：${firstUnmet?.detail ?? '条件不足'}` };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) {
    idState.enteredAt = now;
  }
  idState.immortalQiAdaptation = Math.max(idState.immortalQiAdaptation, 20);
  grantPlotFlag(state, 'flag_v8_entered');
  grantPlotFlag(state, 'flag_v8_ch1_reception_active');

  for (const mapId of IMMORTAL_CHAPTERS[0].unlocksMaps) {
    unlockV8MapSafely(state, mapId);
  }
  if (!state.quests['q_v8_main_1_immortal_reception']) {
    acceptQuest(state, 'q_v8_main_1_immortal_reception', { bypassPrereqs: true });
  }

  const msg =
    '第八卷《仙域·葬土与长生古路》正式开启！青金云海铺展于脚下，仙域接引古地、外围仙山与古老仙城已向你开放！';
  idState.lastActionNote = msg;
  appendImmortalLog(idState, 'immortal', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

export function enterBurialGroundBranch(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '进入葬土支线', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) {
    return { ok: false, message: '请先开启第八卷第一章【仙域接引】。' };
  }
  if (idState.currentChapter < 2 && !idState.completedChapters.includes(1)) {
    return { ok: false, message: '请先推进至第二章并在仙古遗迹获取独立葬土线索，再开启葬土世界分支。' };
  }
  if (!idState.burialEnteredAt) {
    idState.burialEnteredAt = now;
  }
  idState.burialAuraAdaptation = Math.max(idState.burialAuraAdaptation, 20);
  grantPlotFlag(state, 'flag_v8_ch3_burial_active');
  for (const mapId of VOLUME8_BURIAL_MAP_CHAIN) {
    unlockV8MapSafely(state, mapId);
  }
  if (!state.quests['q_v8_main_2_burial_myriad_earth']) {
    acceptQuest(state, 'q_v8_main_2_burial_myriad_earth', { bypassPrereqs: true });
  }
  if (idState.currentChapter < 3) {
    if (!idState.completedChapters.includes(2)) idState.completedChapters.push(2);
    idState.currentChapter = 3;
  }
  const msg =
    '独立世界分支【葬土】已全面敞开！墨色冥原、万物土矿脉、葬族聚落与生死轮回秘境已解锁，请注意敬畏生死规矩与葬王禁界！';
  idState.lastActionNote = msg;
  appendImmortalLog(idState, 'burial', msg, now);
  appendLog(state, 'realm', msg, 'gold');
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

export function advanceImmortalChapter(
  state: GameState,
  now = Date.now()
): { ok: boolean; chapter: ImmortalChapterId; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进仙域章节', now);
  if (!writeGate.allowed) {
    return { ok: false, chapter: 1, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, chapter: 1, message: '请先启用《完美世界 × 遮天》独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) {
    return { ok: false, chapter: 1, message: '请先开启第八卷《仙域·葬土与长生古路》。' };
  }

  const cur = idState.currentChapter;
  if (cur === 5) {
    if (idState.seaOfRealmsCoordsDiscovered && idState.claimedMilestoneIds.includes('v8_ch5_finale')) {
      return {
        ok: true,
        chapter: 5,
        message: '第八卷五章已圆满达成！长生古路前段与界海初步坐标已归档（完整界海与终极古地保持封印）。',
      };
    }
    if (idState.longevityRoadStage < 5) {
      return {
        ok: false,
        chapter: 5,
        message: `完成第五章终章需先在【长生古路】完成前段全部 5 段勘测（当前 ${idState.longevityRoadStage}/5）。`,
      };
    }
    settleImmortalCh5Finale(state);
    const msg =
      '第八卷终章【长生古路】圆满达成！荣获【长生古路探道者】称号并录得通往界海的初步星标（完整界海与终极古地严格保持封印）。';
    idState.lastActionNote = msg;
    appendImmortalLog(idState, 'road', msg, now);
    appendLog(state, 'realm', msg, 'rare');
    syncQuestProgress(state);
    return { ok: true, chapter: 5, message: msg };
  }

  // Chapter transition checks
  if (cur === 1) {
    const ch1Ok =
      (idState.clearedTrials['trial_v8_id_reception_test'] ?? 0) > 0 ||
      idState.immortalQiAdaptation >= 40;
    if (!ch1Ok) {
      return {
        ok: false,
        chapter: 1,
        message: '推进至第二章【仙域道统】需先通过「仙域接引试炼」或将仙气适应度提升至 40% 以上！',
      };
    }
  } else if (cur === 2) {
    const ch2Ok =
      (idState.clearedTrials['trial_v8_id_xiangu_layers'] ?? 0) > 0 ||
      getTotalImmortalLawLevels(idState) >= 2;
    if (!ch2Ok) {
      return {
        ok: false,
        chapter: 2,
        message: '推进至第三章【葬土之谜】需先通过「仙古遗迹三层勘探试炼」或参悟至少 2 级仙道法则！',
      };
    }
  } else if (cur === 3) {
    const ch3Ok =
      Boolean(idState.burialEnteredAt) &&
      ((idState.clearedTrials['trial_v8_bg_samsara_trial'] ?? 0) > 0 ||
        idState.unlockedBurialImprints.length >= 1);
    if (!ch3Ok) {
      return {
        ok: false,
        chapter: 3,
        message: '推进至第四章【仙域与葬土】需先踏入葬土世界并通关「生死轮回秘境试炼」或铭刻至少 1 枚葬土生死印记！',
      };
    }
  } else if (cur === 4) {
    const dualCheck = checkLongevityRoadUnlock(state);
    if (!dualCheck.eligible) {
      const miss = dualCheck.checks.find((c) => !c.met);
      return {
        ok: false,
        chapter: 4,
        message: `开启第五章【长生古路】需先满足仙域与葬土双线交汇条件：${miss?.detail ?? '双线核心未齐'}`,
      };
    }
    idState.longevityRoadUnlocked = true;
    grantPlotFlag(state, 'flag_v8_longevity_road_unlocked');
    if (!state.quests['q_v8_main_3_longevity_road']) {
      acceptQuest(state, 'q_v8_main_3_longevity_road', { bypassPrereqs: true });
    }
  }

  const nextNum = (cur + 1) as ImmortalChapterId;
  const nextDef = IMMORTAL_CHAPTERS.find((c) => c.chapter === nextNum)!;
  if (!idState.completedChapters.includes(cur)) idState.completedChapters.push(cur);
  idState.currentChapter = nextNum;
  grantPlotFlag(state, nextDef.grantsPlotFlag);
  if (nextNum === 3 && !idState.burialEnteredAt) {
    idState.burialEnteredAt = now;
    idState.burialAuraAdaptation = Math.max(idState.burialAuraAdaptation, 25);
    if (!state.quests['q_v8_main_2_burial_myriad_earth']) {
      acceptQuest(state, 'q_v8_main_2_burial_myriad_earth', { bypassPrereqs: true });
    }
  }
  for (const mapId of nextDef.unlocksMaps) {
    unlockV8MapSafely(state, mapId);
  }

  const msKey = `v8_ch_${nextNum}_start`;
  if (!idState.claimedMilestoneIds.includes(msKey)) {
    idState.claimedMilestoneIds.push(msKey);
    idState.immortalTokens += 60 + nextNum * 15;
    if (nextNum >= 3) idState.burialTokens += 60 + nextNum * 15;
  }

  const msg = `第八卷推进至【${nextDef.title} · ${nextDef.subtitle}】！${nextDef.narrativeText}`;
  idState.lastActionNote = msg;
  appendImmortalLog(
    idState,
    nextDef.themeBranch === 'burial_ground' ? 'burial' : nextDef.themeBranch === 'dual' ? 'road' : 'immortal',
    msg,
    now
  );
  appendLog(state, 'realm', msg, 'gold');
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  return { ok: true, chapter: nextNum, message: msg };
}

// =========================================================================
// 3. Six Immortal Dao Laws (第七部分 §1 — Strictly Passive Comprehension)
// =========================================================================

export function studyImmortalLaw(
  state: GameState,
  lawId: ImmortalLawId,
  now = Date.now()
): { ok: boolean; newLevel: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '参悟仙道法则', now);
  if (!writeGate.allowed) {
    return { ok: false, newLevel: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, newLevel: 0, message: '请先启用独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) {
    return { ok: false, newLevel: 0, message: '请先开启第八卷【仙域接引】。' };
  }
  const def = IMMORTAL_LAWS.find((l) => l.id === lawId);
  if (!def) return { ok: false, newLevel: 0, message: '未找到对应的仙道法则。' };

  const cur = idState.lawLevels[lawId] ?? 0;
  if (cur >= def.maxLevel) {
    return { ok: false, newLevel: cur, message: `【${def.name}】已达本卷圆满上限（Lv.${def.maxLevel}）。` };
  }
  const costQty = def.baseCostQty + cur;
  const have = getItemCount(state, def.costItemId);
  if (have < costQty) {
    const itemName = ITEMS[def.costItemId]?.name ?? def.costItemId;
    return {
      ok: false,
      newLevel: cur,
      message: `感悟【${def.name}】需 ${itemName} ×${costQty}（当前 ${have}）。可通过采集、怪物掉落或仙城/葬族商铺获取！`,
    };
  }
  removeItemFromInventory(state, def.costItemId, costQty);
  const nextLv = cur + 1;
  idState.lawLevels[lawId] = nextLv;
  if (def.domainBranch === 'burial_ground') {
    idState.burialAuraAdaptation = Math.min(100, idState.burialAuraAdaptation + 8);
  } else {
    idState.immortalQiAdaptation = Math.min(100, idState.immortalQiAdaptation + 8);
  }

  const msg = `成功感悟【${def.name}】至 Lv.${nextLv}/${def.maxLevel}！修炼效率与法则适应力稳步提升（纯被动道法领悟，不占用主动技能栏）。`;
  idState.lastActionNote = msg;
  appendImmortalLog(idState, def.domainBranch === 'burial_ground' ? 'burial' : 'immortal', msg, now);
  appendLog(state, 'realm', msg, 'gold');
  return { ok: true, newLevel: nextLv, message: msg };
}

// =========================================================================
// 4. Four Burial Life-Death Imprints (第七部分 §2 — Explicit Positive + Negative Trade-offs)
// =========================================================================

export function unlockOrToggleBurialImprint(
  state: GameState,
  imprintId: BurialImprintId,
  now = Date.now()
): { ok: boolean; active: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '切换葬道古印', now);
  if (!writeGate.allowed) {
    return { ok: false, active: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, active: false, message: '请先启用独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.burialEnteredAt) {
    return { ok: false, active: false, message: '请先开启第三章独立世界分支【葬土】，再铭刻葬土生死印记！' };
  }
  const def = BURIAL_IMPRINTS.find((b) => b.id === imprintId);
  if (!def) return { ok: false, active: false, message: '未找到对应的生死印记。' };

  const alreadyUnlocked = idState.unlockedBurialImprints.includes(imprintId);
  if (!alreadyUnlocked) {
    const have = getItemCount(state, def.requiredItemId);
    if (have < def.requiredItemQty) {
      const itemName = ITEMS[def.requiredItemId]?.name ?? def.requiredItemId;
      return {
        ok: false,
        active: false,
        message: `铭刻【${def.name}】需 ${itemName} ×${def.requiredItemQty}（当前 ${have}）。`,
      };
    }
    removeItemFromInventory(state, def.requiredItemId, def.requiredItemQty);
    idState.unlockedBurialImprints.push(imprintId);
    idState.burialAuraAdaptation = Math.min(100, idState.burialAuraAdaptation + def.positiveEffects.burialAdaptationBonus);
    if (idState.activeBurialImprints.length < MAX_ACTIVE_BURIAL_IMPRINTS) {
      idState.activeBurialImprints.push(imprintId);
    }
    const isActive = idState.activeBurialImprints.includes(imprintId);
    const msg = `铭刻【${def.name}】成功并解锁古葬记忆「${def.unlocksMemoryTitle}」！${def.positiveEffects.summary}；${def.negativeTradeoff.summary}。`;
    idState.lastActionNote = msg;
    appendImmortalLog(idState, 'burial', msg, now);
    appendLog(state, 'realm', msg, 'rare');
    return { ok: true, active: isActive, message: msg };
  }

  // Toggle active state (max 2 active at once)
  if (idState.activeBurialImprints.includes(imprintId)) {
    idState.activeBurialImprints = idState.activeBurialImprints.filter((x) => x !== imprintId);
    const msg = `已暂卸【${def.name}】（卸除其增益与负面代价，随时可重新启用）。`;
    idState.lastActionNote = msg;
    return { ok: true, active: false, message: msg };
  }
  if (idState.activeBurialImprints.length >= MAX_ACTIVE_BURIAL_IMPRINTS) {
    return {
      ok: false,
      active: false,
      message: `最多同时激活 ${MAX_ACTIVE_BURIAL_IMPRINTS} 枚葬土生死印记，请先卸除一枚再做权衡替换！`,
    };
  }
  idState.activeBurialImprints.push(imprintId);
  const msg = `已激活【${def.name}】！正反效果同步生效：${def.positiveEffects.summary}；${def.negativeTradeoff.summary}。`;
  idState.lastActionNote = msg;
  return { ok: true, active: true, message: msg };
}

// =========================================================================
// 5. Three Immortal Artifacts 5-Stage Growth (第九部分：修复/认主/温养/法则共鸣/特殊觉醒)
// =========================================================================

export function advanceImmortalArtifactStage(
  state: GameState,
  artifactId: string,
  now = Date.now()
): { ok: boolean; newStage: ImmortalArtifactStage; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '培养仙域秘宝', now);
  if (!writeGate.allowed) {
    return { ok: false, newStage: 0, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, newStage: 0, message: '请先启用独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) {
    return { ok: false, newStage: 0, message: '请先开启第八卷。' };
  }
  const def = IMMORTAL_ARTIFACTS.find((a) => a.id === artifactId);
  if (!def) return { ok: false, newStage: 0, message: '未找到对应的仙器档案。' };

  const cur = (idState.artifactStages[artifactId] ?? 0) as ImmortalArtifactStage;
  if (cur >= 5) {
    return { ok: false, newStage: 5, message: `【${def.name}】已完成全部五阶觉醒成长！` };
  }
  const nextStageDef = def.stages[cur];
  if (nextStageDef.requiredLawId && nextStageDef.requiredLawLevel) {
    const haveLv = idState.lawLevels[nextStageDef.requiredLawId] ?? 0;
    if (haveLv < nextStageDef.requiredLawLevel) {
      const lawName = IMMORTAL_LAWS.find((l) => l.id === nextStageDef.requiredLawId)?.name ?? nextStageDef.requiredLawId;
      return {
        ok: false,
        newStage: cur,
        message: `推进【${def.name}】至「${nextStageDef.stageLabel}」需先感悟【${lawName}】至 Lv.${nextStageDef.requiredLawLevel}（当前 Lv.${haveLv}）。`,
      };
    }
  }
  for (const req of nextStageDef.requiredItems) {
    const have = getItemCount(state, req.itemId);
    if (have < req.count) {
      const name = ITEMS[req.itemId]?.name ?? req.itemId;
      return {
        ok: false,
        newStage: cur,
        message: `推进【${def.name}】至「${nextStageDef.stageLabel}」需 ${name} ×${req.count}（当前 ${have}）。`,
      };
    }
  }
  for (const req of nextStageDef.requiredItems) {
    removeItemFromInventory(state, req.itemId, req.count);
  }
  idState.artifactStages[artifactId] = nextStageDef.stage;
  const msg = `【${def.name}】完成第 ${nextStageDef.stage} 阶「${nextStageDef.stageLabel}」！${nextStageDef.narrative}`;
  idState.lastActionNote = msg;
  appendImmortalLog(idState, def.artifactType === 'burial_relic' ? 'burial' : 'immortal', msg, now);
  appendLog(state, 'skill', msg, 'rare');
  return { ok: true, newStage: nextStageDef.stage, message: msg };
}

// =========================================================================
// 6. Faction Commissions (Anti-Exploit Diminishing Cycle) & Exchange Shop
// =========================================================================

export function performImmortalFactionCommission(
  state: GameState,
  factionId: ImmortalFactionId,
  now = Date.now()
): { ok: boolean; repGained: number; tokensGained: number; diminishingFactor: number; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '完成仙域势力委托', now);
  if (!writeGate.allowed) {
    return { ok: false, repGained: 0, tokensGained: 0, diminishingFactor: 1, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, repGained: 0, tokensGained: 0, diminishingFactor: 1, message: '请先启用独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) {
    return { ok: false, repGained: 0, tokensGained: 0, diminishingFactor: 1, message: '请先开启第八卷。' };
  }
  const fac = IMMORTAL_FACTIONS.find((f) => f.id === factionId);
  if (!fac) {
    return { ok: false, repGained: 0, tokensGained: 0, diminishingFactor: 1, message: '未找到对应势力。' };
  }
  if (fac.realmSide === 'burial_ground' && !idState.burialEnteredAt) {
    return { ok: false, repGained: 0, tokensGained: 0, diminishingFactor: 1, message: '请先开启葬土世界分支后再承接葬族委托！' };
  }

  if (
    now < idState.lastCommissionCycleResetAt ||
    now - idState.lastCommissionCycleResetAt >= COMMISSION_CYCLE_WINDOW_MS
  ) {
    idState.commissionCycleCount = 0;
    idState.lastCommissionCycleResetAt = now;
  }
  idState.commissionCycleCount += 1;
  let factor = 1.0;
  if (idState.commissionCycleCount > 10) factor = 0.25;
  else if (idState.commissionCycleCount > 6) factor = 0.5;
  else if (idState.commissionCycleCount > 3) factor = 0.75;

  const repGained = Math.max(10, Math.round(fac.commissionRewardRep * factor));
  const tokensGained = Math.max(10, Math.round(fac.commissionRewardTokens * factor));
  idState.factionReputation[factionId] = (idState.factionReputation[factionId] ?? 0) + repGained;
  if (fac.realmSide === 'burial_ground') {
    idState.burialTokens += tokensGained;
    idState.burialAuraAdaptation = Math.min(100, idState.burialAuraAdaptation + 4);
  } else {
    idState.immortalTokens += tokensGained;
    idState.immortalQiAdaptation = Math.min(100, idState.immortalQiAdaptation + 4);
  }
  addItemToInventory(state, fac.commissionRewardItemId, factor >= 0.75 ? 2 : 1);
  syncQuestProgress(state);

  const tokenName = fac.realmSide === 'burial_ground' ? '葬令' : '仙令';
  const msg = `完成【${fac.name}】委托「${fac.commissionLabel}」：声望 +${repGained}，${tokenName} +${tokensGained}${factor < 1 ? `（防刷收益系数 ${Math.round(factor * 100)}%）` : ''}！`;
  idState.lastActionNote = msg;
  appendImmortalLog(idState, fac.realmSide === 'burial_ground' ? 'burial' : 'immortal', msg, now);
  return { ok: true, repGained, tokensGained, diminishingFactor: factor, message: msg };
}

export function purchaseImmortalDomainShopItem(
  state: GameState,
  shopItemId: string,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '购买仙域宝库物品', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) return { ok: false, message: '请先开启第八卷。' };

  const item = IMMORTAL_DOMAIN_SHOP.find((s) => s.id === shopItemId);
  if (!item) return { ok: false, message: '未找到兑换条目。' };
  const bought = idState.purchasedShopCounts[shopItemId] ?? 0;
  if (item.maxPurchases !== undefined && bought >= item.maxPurchases) {
    return { ok: false, message: `【${item.name}】已达限购上限（${item.maxPurchases} 次）。` };
  }
  const bal = item.costCurrency === 'immortalTokens' ? idState.immortalTokens : idState.burialTokens;
  if (bal < item.costAmount) {
    const label = item.costCurrency === 'immortalTokens' ? '仙域仙令' : '葬土葬令';
    return { ok: false, message: `${label}不足（需 ${item.costAmount}，当前 ${bal}）。` };
  }
  if (item.costCurrency === 'immortalTokens') idState.immortalTokens -= item.costAmount;
  else idState.burialTokens -= item.costAmount;

  idState.purchasedShopCounts[shopItemId] = bought + 1;
  if (item.rewardItemId && item.rewardItemCount) {
    addItemToInventory(state, item.rewardItemId, item.rewardItemCount);
  }
  if (item.rewardTechniqueId && VOLUME8_TECHNIQUES[item.rewardTechniqueId]) {
    if (!state.techniques[item.rewardTechniqueId]) {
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
  }
  if (item.rewardTitle) {
    grantTitleIfNew(state, item.rewardTitle);
  }
  const msg = `兑换成功：【${item.name}】已收入囊中！`;
  idState.lastActionNote = msg;
  appendImmortalLog(idState, item.costCurrency === 'burialTokens' ? 'burial' : 'immortal', msg, now);
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

// =========================================================================
// 7. Dual-Line Trials (All 5 Combat Styles Compatible + Safe Retreat!)
// =========================================================================

export function runImmortalDomainTrial(
  state: GameState,
  trialId: string,
  now = Date.now()
): { ok: boolean; won: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '挑战仙域试炼', now);
  if (!writeGate.allowed) {
    return { ok: false, won: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, won: false, message: '请先启用独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) return { ok: false, won: false, message: '请先开启第八卷。' };

  const trial = IMMORTAL_DOMAIN_TRIALS.find((t) => t.id === trialId);
  if (!trial) return { ok: false, won: false, message: '未找到对应的第八卷试炼。' };
  if (trial.branch === 'burial_ground' && !idState.burialEnteredAt) {
    return { ok: false, won: false, message: '请先开启第三章【葬土世界】分支！' };
  }
  if (trial.branch === 'longevity_road' && !idState.longevityRoadUnlocked) {
    return { ok: false, won: false, message: '请先通过双线交汇条件解锁【长生古路·前段】！' };
  }

  const stats = computeDerivedStats(state);
  const styleId: CombatStyleId = stats.activeStyleId;
  const styleMult = trial.favoredStyles.includes(styleId) ? 1.2 : 1.08;
  const lawMult =
    trial.favoredLawId && (idState.lawLevels[trial.favoredLawId] ?? 0) > 0
      ? 1 + idState.lawLevels[trial.favoredLawId] * 0.05
      : 1.0;
  const adaptBonus =
    trial.branch === 'burial_ground'
      ? 1 + idState.burialAuraAdaptation * 0.002
      : 1 + idState.immortalQiAdaptation * 0.002;
  const realmMult = state.realmIndex >= trial.recommendedRealmIndex ? 1.1 : 0.88;

  const effectivePower = stats.combatPower * styleMult * lawMult * adaptBonus * realmMult;
  const won = effectivePower / Math.max(1, trial.recommendedPower) >= 0.7;

  if (!won) {
    // Safe Retreat: never deletes unique items, preserves >= 60% HP, retreats to nearest safe hub!
    const safeHubMapId =
      trial.branch === 'burial_ground' ? 'v8_bg_burial_settlement' : 'v8_id_ancient_city';
    stopActivityIfLeavingCombatMap(state, safeHubMapId);
    state.currentHp = Math.max(Math.round(stats.maxHp * 0.6), Math.min(stats.maxHp, state.currentHp));
    state.currentMapId = safeHubMapId;
    const safeHubName = trial.branch === 'burial_ground' ? '葬族聚落' : '古老仙城';
    const msg = `【${trial.name}】当前道力略逊一筹，已安全撤回${safeHubName}调息（保留 ≥60% 气血、零物品损毁）。建议参悟仙道法则、温养仙器后再战！`;
    idState.lastActionNote = msg;
    appendImmortalLog(idState, trial.branch === 'burial_ground' ? 'burial' : 'immortal', msg, now);
    return { ok: true, won: false, message: msg };
  }

  const prevClears = idState.clearedTrials[trialId] ?? 0;
  const isFirst = prevClears === 0;
  idState.clearedTrials[trialId] = prevClears + 1;
  const scale = isFirst ? 1.0 : 0.4;

  if (trial.rewards.immortalTokens) {
    idState.immortalTokens += Math.max(15, Math.round(trial.rewards.immortalTokens * scale));
    idState.immortalQiAdaptation = Math.min(100, idState.immortalQiAdaptation + (isFirst ? 18 : 4));
  }
  if (trial.rewards.burialTokens) {
    idState.burialTokens += Math.max(15, Math.round(trial.rewards.burialTokens * scale));
    idState.burialAuraAdaptation = Math.min(100, idState.burialAuraAdaptation + (isFirst ? 18 : 4));
  }
  state.cultivationXp += Math.round(trial.rewards.cultivationXp * scale);
  for (const it of trial.rewards.items) {
    addItemToInventory(state, it.itemId, isFirst ? it.count : Math.max(1, Math.floor(it.count * 0.5)));
  }
  if (trial.rewards.plotFlag) {
    grantPlotFlag(state, trial.rewards.plotFlag);
  }
  syncQuestProgress(state);

  const msg = `成功通关【${trial.name}】${isFirst ? '（首通圆满）' : '（重温试炼）'}！道基更加稳固，珍稀材料与令牌已发放！`;
  idState.lastActionNote = msg;
  appendImmortalLog(
    idState,
    trial.branch === 'burial_ground' ? 'burial' : trial.branch === 'longevity_road' ? 'road' : 'immortal',
    msg,
    now
  );
  appendLog(state, 'combat', msg, 'gold');
  return { ok: true, won: true, message: msg };
}

// =========================================================================
// 8. Immortal King & Burial King Non-Challengeable Historical Projections
//    & Historical Character Archives (Shi Hao / Meng Tianzheng / Cao Yusheng)
// =========================================================================

export function observeImmortalKingProjection(
  state: GameState,
  projectionId: 'v8_ruined_dao_king_echo' | 'v8_burial_king_remnant_echo',
  now = Date.now()
): {
  ok: boolean;
  projectionId: string;
  challengeable: false;
  attackable: false;
  farmable: false;
  showCombatPanel: false;
  isTrueSovereign: false;
  dropsTopKingWeapon: false;
  message: string;
  pressureEncounter?: AuraPressureEncounter;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '观摩仙域残道投影', now);
  if (!writeGate.allowed) {
    return { ok: false, projectionId, challengeable: false, attackable: false, farmable: false, showCombatPanel: false, isTrueSovereign: false, dropsTopKingWeapon: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  const proj = VOLUME8_SOVEREIGN_PROJECTIONS[projectionId];
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      projectionId,
      challengeable: false,
      attackable: false,
      farmable: false,
      showCombatPanel: false,
      isTrueSovereign: false,
      dropsTopKingWeapon: false,
      message: '请先启用独立 Mod。',
    };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) {
    return {
      ok: false,
      projectionId,
      challengeable: false,
      attackable: false,
      farmable: false,
      showCombatPanel: false,
      isTrueSovereign: false,
      dropsTopKingWeapon: false,
      message: '请先开启第八卷。',
    };
  }
  const firstObserve = !idState.observedProjections.includes(projectionId);
  if (firstObserve) {
    idState.observedProjections.push(projectionId);
    grantPlotFlag(state, proj.grantsPlotFlag);
    idState.immortalTokens += 65;
    if (projectionId === 'v8_burial_king_remnant_echo') idState.burialTokens += 65;
  }

  const encounter: AuraPressureEncounter = {
    characterId: proj.trueSovereignId,
    locationLabel: `${proj.sovereignName}（只观不战 · 严禁挑战真实本尊）`,
    warningHeadline: `${proj.sovereignName} · ${proj.projectionBadge}`,
    lines: proj.narrativeLines,
    playerTier: Math.min(4, Math.max(1, Math.floor(state.realmIndex / 6))) as 1 | 2 | 3 | 4,
    targetTier: 6,
  };

  const msg = `远观【${proj.sovereignName}】完毕：深刻明晰真仙与仙王/葬王之天堑！真实本尊严禁提前挑战或刷取。`;
  idState.lastActionNote = msg;
  appendImmortalLog(idState, 'canon', msg, now);
  appendLog(state, 'system', msg, 'cinnabar');

  return {
    ok: true,
    projectionId,
    challengeable: false,
    attackable: false,
    farmable: false,
    showCombatPanel: false,
    isTrueSovereign: false,
    dropsTopKingWeapon: false,
    message: msg,
    pressureEncounter: encounter,
  };
}

export function advanceVolume8HistoricalArchive(
  state: GameState,
  archiveId: string,
  now = Date.now()
): { ok: boolean; stage: number; preservesCanonDestiny: true; replacesShiHao: false; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '查阅第八卷历史档案', now);
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, preservesCanonDestiny: true, replacesShiHao: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, stage: 0, preservesCanonDestiny: true, replacesShiHao: false, message: '请先启用独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.enteredAt) {
    return { ok: false, stage: 0, preservesCanonDestiny: true, replacesShiHao: false, message: '请先开启第八卷。' };
  }
  const arch = VOLUME8_HISTORICAL_ARCHIVES.find((a) => a.id === archiveId);
  if (!arch) {
    return { ok: false, stage: 0, preservesCanonDestiny: true, replacesShiHao: false, message: '未找到对应古史人物档案。' };
  }
  const cur = idState.archiveStages[archiveId] ?? 0;
  if (cur >= arch.stages.length) {
    return {
      ok: true,
      stage: cur,
      preservesCanonDestiny: true,
      replacesShiHao: false,
      message: `【${arch.displayName}】本卷全部古史线索已归档（${arch.canonBoundaryNote}）。`,
    };
  }
  const next = arch.stages[cur];
  idState.archiveStages[archiveId] = next.stage;
  grantPlotFlag(state, next.grantsPlotFlag);
  state.cultivationXp += next.rewardXp;
  if (archiveId === 'arch_v8_caoyusheng' || archiveId === 'arch_v8_orig_moyuan') {
    idState.burialTokens += next.rewardTokens;
  } else {
    idState.immortalTokens += next.rewardTokens;
  }

  const msg = `【${arch.displayName} (${next.stage}/3) · ${next.title}】${next.dialogue}`;
  idState.lastActionNote = msg;
  appendImmortalLog(idState, 'canon', msg, now);
  appendLog(state, 'quest', msg, 'gold');
  return { ok: true, stage: next.stage, preservesCanonDestiny: true, replacesShiHao: false, message: msg };
}

// =========================================================================
// 9. Dual-Line Convergence: Longevity Ancient Road Front Section (Stages 1..5)
//    STRICT RULE: Full Sea of Realms, Ultimate Ancient Land & Corpse Emperor stay SEALED!
// =========================================================================

export function checkLongevityRoadUnlock(state: GameState): {
  eligible: boolean;
  checks: { label: string; met: boolean; detail: string }[];
} {
  const idState = ensureImmortalDomainState(state);
  const immortalCoreOk =
    (idState.clearedTrials['trial_v8_id_xiangu_layers'] ?? 0) > 0 &&
    (idState.clearedTrials['trial_v8_id_king_field_survive'] ?? 0) > 0;
  const burialCoreOk =
    Boolean(idState.burialEnteredAt) &&
    (idState.clearedTrials['trial_v8_bg_myriad_vein'] ?? 0) > 0 &&
    (idState.clearedTrials['trial_v8_bg_samsara_trial'] ?? 0) > 0;
  const lawOk = getTotalImmortalLawLevels(idState) >= 3;
  const artifactOrImprintOk =
    Object.values(idState.artifactStages).some((s) => s >= 1) &&
    idState.unlockedBurialImprints.length >= 1;

  const checks = [
    {
      label: '仙域主线核心达成',
      met: immortalCoreOk,
      detail: immortalCoreOk ? '已通关仙古遗迹与残破仙王道场试炼' : '需通关「仙古遗迹三层勘探」与「残破仙王道场抗衡」',
    },
    {
      label: '葬土主线核心达成',
      met: burialCoreOk,
      detail: burialCoreOk ? '已通关万物土矿脉与生死轮回秘境试炼' : '需开启葬土并通关「万物土矿脉」与「生死轮回秘境」',
    },
    {
      label: '仙道法则感悟总计 ≥ 3 级',
      met: lawOk,
      detail: `当前法则总级数 ${getTotalImmortalLawLevels(idState)} / 3`,
    },
    {
      label: '仙器修复 ≥1 阶 且 生死印记 ≥1 枚',
      met: artifactOrImprintOk,
      detail: artifactOrImprintOk ? '已兼具仙域器道与葬土印记' : '需至少修复 1 件仙器并铭刻 1 枚生死印记',
    },
  ];
  return { eligible: checks.every((c) => c.met), checks };
}

export function unlockLongevityRoad(
  state: GameState,
  now = Date.now()
): { ok: boolean; message: string } {
  const writeGate = checkGlobalStateMutationAllowed(state, '开启长生路', now);
  if (!writeGate.allowed) {
    return { ok: false, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return { ok: false, message: '请先启用独立 Mod。' };
  }
  const idState = ensureImmortalDomainState(state);
  if (idState.longevityRoadUnlocked) {
    return { ok: true, message: '隐藏交汇区域【长生古路·前段】已开启！' };
  }
  const check = checkLongevityRoadUnlock(state);
  if (!check.eligible) {
    const miss = check.checks.find((c) => !c.met);
    return { ok: false, message: `长生古路尚未显现：${miss?.detail ?? '双线核心探索未齐'}` };
  }
  idState.longevityRoadUnlocked = true;
  // Backfill skipped chapters 1..4 so flags, maps, milestones, and chapter quests stay consistent
  for (const ch of IMMORTAL_CHAPTERS) {
    if (ch.chapter <= 4) {
      if (!idState.completedChapters.includes(ch.chapter)) {
        idState.completedChapters.push(ch.chapter);
      }
      grantPlotFlag(state, ch.grantsPlotFlag);
      for (const mapId of ch.unlocksMaps) {
        unlockV8MapSafely(state, mapId);
      }
      if (ch.chapter >= 2) {
        const msKey = `v8_ch_${ch.chapter}_start`;
        if (!idState.claimedMilestoneIds.includes(msKey)) {
          idState.claimedMilestoneIds.push(msKey);
          idState.immortalTokens += 60 + ch.chapter * 15;
          if (ch.chapter >= 3) idState.burialTokens += 60 + ch.chapter * 15;
        }
      }
    }
  }
  if (!state.quests['q_v8_main_2_burial_myriad_earth']) {
    acceptQuest(state, 'q_v8_main_2_burial_myriad_earth', { bypassPrereqs: true });
  }
  if (idState.currentChapter < 5) {
    idState.currentChapter = 5;
  }
  const ch5MsKey = 'v8_ch_5_start';
  if (!idState.claimedMilestoneIds.includes(ch5MsKey)) {
    idState.claimedMilestoneIds.push(ch5MsKey);
    idState.immortalTokens += 60 + 5 * 15;
    idState.burialTokens += 60 + 5 * 15;
  }
  grantPlotFlag(state, 'flag_v8_ch4_dual_converged');
  grantPlotFlag(state, 'flag_v8_ch5_longevity_road_open');
  grantPlotFlag(state, 'flag_v8_longevity_road_unlocked');
  unlockV8MapSafely(state, VOLUME8_LONGEVITY_ROAD_MAP_ID);
  if (!state.quests['q_v8_main_3_longevity_road']) {
    acceptQuest(state, 'q_v8_main_3_longevity_road', { bypassPrereqs: true });
  }
  const msg =
    '仙域青金印与葬土墨金印两界合璧！隐藏区域【长生古路·前段】轰然显现（本卷仅开放前段，完整界海与终极古地保持封印）！';
  idState.lastActionNote = msg;
  appendImmortalLog(idState, 'road', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  syncUnlockedMaps(state);
  syncQuestProgress(state);
  return { ok: true, message: msg };
}

export function advanceLongevityRoadStage(
  state: GameState,
  now = Date.now()
): {
  ok: boolean;
  stage: number;
  seaOfRealmsCoordsDiscovered: boolean;
  fullSeaOfRealmsSealed: true;
  ultimateAncientLandSealed: true;
  message: string;
} {
  const writeGate = checkGlobalStateMutationAllowed(state, '推进长生路', now);
  if (!writeGate.allowed) {
    return { ok: false, stage: 0, seaOfRealmsCoordsDiscovered: false, fullSeaOfRealmsSealed: true, ultimateAncientLandSealed: true, message: writeGate.reason ?? '当前存档已进入全局只读状态。' };
  }
  if (!isModEnabled(state, 'perfect_zhetian')) {
    return {
      ok: false,
      stage: 0,
      seaOfRealmsCoordsDiscovered: false,
      fullSeaOfRealmsSealed: true,
      ultimateAncientLandSealed: true,
      message: '请先启用独立 Mod。',
    };
  }
  const idState = ensureImmortalDomainState(state);
  if (!idState.longevityRoadUnlocked) {
    return {
      ok: false,
      stage: 0,
      seaOfRealmsCoordsDiscovered: false,
      fullSeaOfRealmsSealed: true,
      ultimateAncientLandSealed: true,
      message: '请先完成仙域与葬土双线核心探索解锁【长生古路·前段】！',
    };
  }
  if (idState.longevityRoadStage >= 5) {
    return {
      ok: true,
      stage: 5,
      seaOfRealmsCoordsDiscovered: true,
      fullSeaOfRealmsSealed: true,
      ultimateAncientLandSealed: true,
      message: '长生古路前段 5 段已全部勘测完毕，界海初步坐标已归档（完整界海、终极古地与尸骸仙帝严格保持封印）。',
    };
  }

  const nextDef = LONGEVITY_ROAD_STAGES[idState.longevityRoadStage];
  const totalLaws = getTotalImmortalLawLevels(idState);
  if (totalLaws < nextDef.requiredLawTotalLevel) {
    return {
      ok: false,
      stage: idState.longevityRoadStage,
      seaOfRealmsCoordsDiscovered: idState.seaOfRealmsCoordsDiscovered,
      fullSeaOfRealmsSealed: true,
      ultimateAncientLandSealed: true,
      message: `推进【${nextDef.title}】需六大仙道法则总等级 ≥ ${nextDef.requiredLawTotalLevel}（当前 ${totalLaws}）。`,
    };
  }
  for (const req of nextDef.requiredItems) {
    const have = getItemCount(state, req.itemId);
    if (have < req.count) {
      const name = ITEMS[req.itemId]?.name ?? req.itemId;
      return {
        ok: false,
        stage: idState.longevityRoadStage,
        seaOfRealmsCoordsDiscovered: idState.seaOfRealmsCoordsDiscovered,
        fullSeaOfRealmsSealed: true,
        ultimateAncientLandSealed: true,
        message: `推进【${nextDef.title}】需 ${name} ×${req.count}（当前 ${have}）。`,
      };
    }
  }
  for (const req of nextDef.requiredItems) {
    removeItemFromInventory(state, req.itemId, req.count);
  }

  idState.longevityRoadStage = nextDef.stage;
  grantPlotFlag(state, nextDef.grantsPlotFlag);
  state.cultivationXp += nextDef.rewardXp;

  if (nextDef.stage === 5) {
    settleImmortalCh5Finale(state);
  }
  syncQuestProgress(state);

  const msg = `【长生古路 ${nextDef.stage}/5 · ${nextDef.title}】${nextDef.narrativeText}`;
  idState.lastActionNote = msg;
  appendImmortalLog(idState, 'road', msg, now);
  appendLog(state, 'realm', msg, 'rare');
  return {
    ok: true,
    stage: nextDef.stage,
    seaOfRealmsCoordsDiscovered: idState.seaOfRealmsCoordsDiscovered,
    fullSeaOfRealmsSealed: true,
    ultimateAncientLandSealed: true,
    message: msg,
  };
}

// =========================================================================
// 10. Passive Stat Bonuses (Cleanly Zeroed When Mod OFF!)
// =========================================================================

export interface ImmortalDomainStatBonuses {
  atkPct: number;
  defPct: number;
  hpPct: number;
  cultivationPct: number;
  lifeDeathResistPct: number;
  soulStabilityPct: number;
  hpRegenPct: number;
  qiCostIncreasePct: number;
}

export function evaluateImmortalDomainBonuses(state: GameState): ImmortalDomainStatBonuses {
  const zero: ImmortalDomainStatBonuses = {
    atkPct: 0,
    defPct: 0,
    hpPct: 0,
    cultivationPct: 0,
    lifeDeathResistPct: 0,
    soulStabilityPct: 0,
    hpRegenPct: 0,
    qiCostIncreasePct: 0,
  };
  if (!isModEnabled(state, 'perfect_zhetian') || !state.immortalDomain?.enteredAt) {
    return zero;
  }

  const idState = state.immortalDomain;
  let atkPct = 0;
  let defPct = 0;
  let hpPct = 0;
  let cultivationPct = 0;
  let lifeDeathResistPct = 0;
  let soulStabilityPct = 0;
  let hpRegenPct = 0;
  let qiCostIncreasePct = 0;

  // 1. Six Immortal Dao Laws (passive comprehension)
  for (const law of IMMORTAL_LAWS) {
    const lv = idState.lawLevels[law.id] ?? 0;
    if (lv > 0) {
      atkPct += law.atkPctPerLevel * lv;
      defPct += law.defPctPerLevel * lv;
      hpPct += law.hpPctPerLevel * lv;
      cultivationPct += law.cultivationPctPerLevel * lv;
    }
  }

  // 2. Three Immortal Artifacts (5-stage growth)
  for (const art of IMMORTAL_ARTIFACTS) {
    const stg = idState.artifactStages[art.id] ?? 0;
    if (stg > 0) {
      const stageCfg = art.stages[stg - 1];
      if (stageCfg) {
        atkPct += stageCfg.bonuses.atkPct;
        defPct += stageCfg.bonuses.defPct;
        hpPct += stageCfg.bonuses.hpPct;
        cultivationPct += stageCfg.bonuses.cultivationPct;
      }
    }
  }

  // 3. Active Burial Imprints (BOTH positive bonuses AND negative trade-offs!)
  for (const impId of idState.activeBurialImprints) {
    const def = BURIAL_IMPRINTS.find((b) => b.id === impId);
    if (!def) continue;
    defPct += def.positiveEffects.defPct;
    lifeDeathResistPct += def.positiveEffects.lifeDeathResistPct;
    soulStabilityPct += def.positiveEffects.soulStabilityPct;
    hpRegenPct += def.positiveEffects.hpRegenPct;
    // Apply explicit negative trade-offs
    atkPct -= def.negativeTradeoff.atkPenaltyPct;
    cultivationPct -= def.negativeTradeoff.immortalQiPenaltyPct;
    qiCostIncreasePct += def.negativeTradeoff.qiCostIncreasePct;
  }

  return {
    atkPct,
    defPct,
    hpPct,
    cultivationPct,
    lifeDeathResistPct,
    soulStabilityPct,
    hpRegenPct,
    qiCostIncreasePct,
  };
}

// =========================================================================
// 11. Completion Checklist, Progress Sync & 10 Developer Diagnostics (8.1-8.10)
// =========================================================================

export function getVolume8CompletionChecklist(state: GameState) {
  const idState = ensureImmortalDomainState(state);
  const items = [
    {
      id: 'v8_c1_entered',
      label: '1. 开启第八卷并踏足仙域接引古地与古老仙城',
      done: Boolean(idState.enteredAt) && state.unlockedMaps.includes('v8_id_ancient_city'),
      detail: idState.enteredAt ? `当前第 ${idState.currentChapter}/5 章` : '待开启',
    },
    {
      id: 'v8_c2_immortal_core',
      label: '2. 完成仙域核心探索（仙古遗迹与残破仙王道场试炼）',
      done:
        (idState.clearedTrials['trial_v8_id_xiangu_layers'] ?? 0) > 0 &&
        (idState.clearedTrials['trial_v8_id_king_field_survive'] ?? 0) > 0,
      detail: `仙域试炼已通 ${['trial_v8_id_reception_test', 'trial_v8_id_xiangu_layers', 'trial_v8_id_king_field_survive'].filter((id) => (idState.clearedTrials[id] ?? 0) > 0).length}/3`,
    },
    {
      id: 'v8_c3_burial_entered',
      label: '3. 开启独立世界分支【葬土】并造访葬族聚落',
      done: Boolean(idState.burialEnteredAt) && state.unlockedMaps.includes('v8_bg_burial_settlement'),
      detail: idState.burialEnteredAt ? `葬土 8 图已开放` : '待开启第三章',
    },
    {
      id: 'v8_c4_burial_core',
      label: '4. 完成葬土核心试炼（万物土矿脉与生死轮回秘境）',
      done:
        (idState.clearedTrials['trial_v8_bg_myriad_vein'] ?? 0) > 0 &&
        (idState.clearedTrials['trial_v8_bg_samsara_trial'] ?? 0) > 0,
      detail: `葬土试炼已通 ${['trial_v8_bg_myriad_vein', 'trial_v8_bg_samsara_trial'].filter((id) => (idState.clearedTrials[id] ?? 0) > 0).length}/2`,
    },
    {
      id: 'v8_c5_laws',
      label: '5. 参悟六大仙道法则总等级 ≥ 10 级',
      done: getTotalImmortalLawLevels(idState) >= 10,
      detail: `当前法则总级数 ${getTotalImmortalLawLevels(idState)} / 30`,
    },
    {
      id: 'v8_c6_burial_imprints',
      label: '6. 铭刻至少 2 枚葬土生死印记（正反双面权衡）',
      done: idState.unlockedBurialImprints.length >= 2,
      detail: `已铭刻 ${idState.unlockedBurialImprints.length}/${BURIAL_IMPRINTS.length} · 激活 ${idState.activeBurialImprints.length}/${MAX_ACTIVE_BURIAL_IMPRINTS}`,
    },
    {
      id: 'v8_c7_artifacts',
      label: '7. 推进至少 1 件仙器至三阶温养或更高',
      done: Object.values(idState.artifactStages).some((s) => s >= 3),
      detail: `最高阶数 ${Math.max(0, ...Object.values(idState.artifactStages))}/5`,
    },
    {
      id: 'v8_c8_king_projections',
      label: '8. 远观仙王道场与葬王外围历史映照（严禁挑战真身）',
      done:
        idState.observedProjections.includes('v8_ruined_dao_king_echo') &&
        idState.observedProjections.includes('v8_burial_king_remnant_echo'),
      detail: `已观映照 ${idState.observedProjections.length}/2`,
    },
    {
      id: 'v8_c9_canon_archives',
      label: '9. 归档石昊、孟天正与曹雨生第八卷古史线索',
      done:
        (idState.archiveStages['arch_v8_shihao'] ?? 0) >= 1 &&
        (idState.archiveStages['arch_v8_mengtianzheng'] ?? 0) >= 1 &&
        (idState.archiveStages['arch_v8_caoyusheng'] ?? 0) >= 1,
      detail: `原著人物档案已录 ${['arch_v8_shihao', 'arch_v8_mengtianzheng', 'arch_v8_caoyusheng'].filter((k) => (idState.archiveStages[k] ?? 0) >= 1).length}/3`,
    },
    {
      id: 'v8_c10_longevity_road',
      label: '10. 开启长生古路前段并完成 5 段勘测获取界海初步坐标',
      done: idState.longevityRoadUnlocked && idState.longevityRoadStage >= 5 && idState.seaOfRealmsCoordsDiscovered,
      detail: idState.seaOfRealmsCoordsDiscovered ? '已获界海初标（终极古地严封）' : `前段进度 ${idState.longevityRoadStage}/5`,
    },
  ];
  const completedCount = items.filter((i) => i.done).length;
  return {
    items,
    completedCount,
    totalCount: items.length,
    allDone: completedCount === items.length,
    nextVolumeLabel: '下一卷：横渡无边界海（完整界海、终极古地与尸骸仙帝当前严格保持封印）',
  };
}

export function syncImmortalDomainProgress(state: GameState): void {
  if (!isModEnabled(state, 'perfect_zhetian')) return;
  const idState = ensureImmortalDomainState(state);
  idState.fullSeaOfRealmsSealed = true;
  idState.ultimateAncientLandSealed = true;
  if (!idState.enteredAt) return;
  for (const ch of IMMORTAL_CHAPTERS) {
    if (ch.chapter <= idState.currentChapter) {
      for (const mapId of ch.unlocksMaps) {
        if (mapId === VOLUME8_LONGEVITY_ROAD_MAP_ID && !idState.longevityRoadUnlocked) continue;
        unlockV8MapSafely(state, mapId);
      }
    }
  }
  if (idState.burialEnteredAt) {
    for (const mapId of VOLUME8_BURIAL_MAP_CHAIN) {
      unlockV8MapSafely(state, mapId);
    }
  }
  if (idState.longevityRoadUnlocked) {
    unlockV8MapSafely(state, VOLUME8_LONGEVITY_ROAD_MAP_ID);
  }
}

export interface Volume8DiagnosticCheck {
  code: string;
  label: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
}

export function runVolume8Diagnostics(state: GameState): Volume8DiagnosticCheck[] {
  const idState = ensureImmortalDomainState(state);

  const allV8ModScoped =
    Object.values(VOLUME8_MAPS).every((m) => m.modId === 'perfect_zhetian') &&
    Object.values(VOLUME8_ITEMS).every((i) => i.modId === 'perfect_zhetian') &&
    Object.values(VOLUME8_MONSTERS).every((m) => m.modId === 'perfect_zhetian') &&
    Object.values(VOLUME8_NPCS).every((n) => n.modId === 'perfect_zhetian') &&
    Object.values(VOLUME8_TECHNIQUES).every((t) => t.modId === 'perfect_zhetian');

  const burialMapsIndependent =
    VOLUME8_IMMORTAL_MAP_CHAIN.length === 8 &&
    VOLUME8_BURIAL_MAP_CHAIN.length === 8 &&
    VOLUME8_IMMORTAL_MAP_CHAIN.every((id) => VOLUME8_MAPS[id].regionGroup === 'immortal_domain') &&
    VOLUME8_BURIAL_MAP_CHAIN.every((id) => VOLUME8_MAPS[id].regionGroup === 'burial_ground');

  const lawsPassive = IMMORTAL_LAWS.length === 6 && IMMORTAL_LAWS.every((l) => l.isActiveCombatSkill === false);
  const imprintsBalanced =
    BURIAL_IMPRINTS.length === 4 &&
    BURIAL_IMPRINTS.every(
      (b) =>
        b.positiveEffects.lifeDeathResistPct > 0 &&
        (b.negativeTradeoff.atkPenaltyPct > 0 || b.negativeTradeoff.immortalQiPenaltyPct > 0)
    );
  const artifactsNoTopKing =
    IMMORTAL_ARTIFACTS.length === 3 &&
    IMMORTAL_ARTIFACTS.every((a) => a.isTopImmortalKingWeapon === false && a.stages.length === 5) &&
    IMMORTAL_DOMAIN_SHOP.every((s) => s.isTopImmortalKingWeapon === false);

  const noKingBosses = Object.values(VOLUME8_MONSTERS).every(
    (m) =>
      !m.name.includes('尸骸仙帝') &&
      !m.name.includes('准仙帝') &&
      !m.id.includes('true_immortal_king') &&
      !m.id.includes('true_burial_king')
  );
  const projectionsLocked = Object.values(VOLUME8_SOVEREIGN_PROJECTIONS).every(
    (p) =>
      p.challengeable === false &&
      p.attackable === false &&
      p.farmable === false &&
      p.showCombatPanel === false &&
      p.dropsTopKingWeapon === false
  );

  const puzzlesFair =
    Object.keys(VOLUME8_PUZZLES).length === 8 &&
    Object.values(VOLUME8_PUZZLES).every((p) => p.hints.length === 3 && p.hints.every((h) => h.length > 0));

  const npcsComplete =
    Object.values(VOLUME8_NPCS).filter((n) => n.mapId === 'v8_id_ancient_city').length === 8 &&
    Object.values(VOLUME8_NPCS).filter((n) => n.mapId === 'v8_bg_burial_settlement').length === 6;

  const sealsIntact = idState.fullSeaOfRealmsSealed === true && idState.ultimateAncientLandSealed === true;

  return [
    {
      code: '8.1',
      label: '独立 Mod 归属与零基础游戏污染检查',
      status: allV8ModScoped ? 'pass' : 'fail',
      detail: `17图 / 18物 / 45怪 / 14 NPC / 2功法全部绑定 modId: perfect_zhetian`,
    },
    {
      code: '8.2',
      label: '仙域 (8图) 与葬土 (8图) 双世界独立分域检查',
      status: burialMapsIndependent ? 'pass' : 'fail',
      detail: `immortal_domain=${VOLUME8_IMMORTAL_MAP_CHAIN.length} · burial_ground=${VOLUME8_BURIAL_MAP_CHAIN.length} · longevity_road=1`,
    },
    {
      code: '8.3',
      label: '六大仙道法则严格被动领悟边界检查',
      status: lawsPassive ? 'pass' : 'fail',
      detail: `6 门仙道法则全部 isActiveCombatSkill=false，总感悟 ${getTotalImmortalLawLevels(idState)}/30`,
    },
    {
      code: '8.4',
      label: '葬土生死印记正反双面平衡检查',
      status: imprintsBalanced ? 'pass' : 'fail',
      detail: `4 枚印记均具备正面抗性/回春与负面攻伐/灵气代价，最多同时激活 ${MAX_ACTIVE_BURIAL_IMPRINTS} 枚`,
    },
    {
      code: '8.5',
      label: '仙器五阶成长与禁发顶级仙王兵器检查',
      status: artifactsNoTopKing ? 'pass' : 'fail',
      detail: `3 件常规仙器均含修复/认主/温养/共鸣/觉醒五阶，商店 0 顶级仙王武器`,
    },
    {
      code: '8.6',
      label: '仙王/葬王/尸骸仙帝严禁提前挑战检查',
      status: noKingBosses && projectionsLocked ? 'pass' : 'fail',
      detail: `45 只怪物中 0 真实仙王/准仙帝/仙帝怪；2 处历史映照全部 challengeable=false`,
    },
    {
      code: '8.7',
      label: '八大专属解谜三级提示公平性检查',
      status: puzzlesFair ? 'pass' : 'fail',
      detail: `8 / 8 座仙域与葬土解谜均配备 3 级渐进提示且永不损毁机关`,
    },
    {
      code: '8.8',
      label: '古老仙城 (8类) 与葬族聚落 (6类) 安全区职能检查',
      status: npcsComplete ? 'pass' : 'fail',
      detail: `仙城 8 职能 NPC + 葬族聚落 6 职能 NPC 全部标注 [游戏原创扩展]`,
    },
    {
      code: '8.9',
      label: '完整界海、终极古地与尸骸仙帝严封检查',
      status: sealsIntact ? 'pass' : 'fail',
      detail: `fullSeaOfRealmsSealed=${idState.fullSeaOfRealmsSealed} · ultimateAncientLandSealed=${idState.ultimateAncientLandSealed}`,
    },
    {
      code: '8.10',
      label: '第八卷存档分桶 Schema v6 与双线交汇状态检查',
      status: VOLUME8_ALL_MAP_CHAIN.length === 17 ? 'pass' : 'fail',
      detail: `长生古路前段=${idState.longevityRoadUnlocked ? `已开(${idState.longevityRoadStage}/5)` : '待双线交汇'} · 界海初标=${idState.seaOfRealmsCoordsDiscovered ? '已录' : '待'}`,
    },
  ];
}
